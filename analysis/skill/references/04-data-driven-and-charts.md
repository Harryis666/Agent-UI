# 04 — 数据驱动表格与图表：从契约到交互

> 本文只依据本地 `apps/v4` 只读源码，覆盖 Tasks、Dashboard 01、Chart 原语与 Area/Bar/Line/Pie 示例。
> 标记为 **【官方】** 的内容可由链接源码直接核验；**【迁移建议】** 是面向自研组件库的工程改造，不冒充官方 API。
> 当前源码使用 TanStack Table v9、Recharts 3.8.0、Zod 3 与 dnd-kit，版本入口见 [package.json L29–38、L52–57、L95–107](../../../_references/shadcn-v4/apps/v4/package.json)。

## 一、先建立正确的分层心智

数据驱动不是“把 JSON 塞进组件”，而是让数据契约、配置字典、交互视图各自变化且保持单向依赖：

| 层 | 负责什么 | 不应该负责什么 | 官方落点 |
| :--- | :--- | :--- | :--- |
| Schema 契约层 | 校验外部数据、推导领域类型 | 图标、文案、CSS | `data/schema.ts` |
| 配置字典层 | 枚举值到标签、图标、列行为的映射 | 请求数据、持有表格状态 | `data/data.tsx`、`columns.tsx` |
| 视图交互层 | 表格状态、渲染、命令与反馈 | 隐式猜测原始数据形状 | `data-table*.tsx` |

**【官方】** Tasks 页面在服务端读取 JSON，经 `z.array(taskSchema).parse(tasks)` 后才把结果交给客户端表格，见 [page.tsx 导出 TaskPage/getTasks L18–29、L63](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/page.tsx>)。
这意味着 Zod 是信任边界，不只是类型注解；非法外部数据在进入视图前即失败。

```ts
// 官方契约的等价精简：schema.ts L5–13
export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  label: z.string(),
  priority: z.string(),
})
export type Task = z.infer<typeof taskSchema>
```

源码链接：[schema.ts 导出 taskSchema/Task](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/data/schema.ts>)。
**【迁移建议】** 生产环境把 `status/label/priority` 收窄为 `z.enum` 或字面量联合；当前官方示例仅声明 `z.string()`，未知枚举虽能通过解析，却会在对应单元格渲染 `null`。
字典可驱动校验，但要避免运行时数组与 Zod 静态类型脱节；最稳妥的是先定义 `as const` 值元组，再由它生成字典和 Schema。

### 1.1 配置字典：一个值同时服务单元格与筛选器

**【官方】** `labels/statuses/priorities` 统一使用 `value` 作为数据键、`label` 作为显示文案，后两者还携带 Lucide `icon`，见 [data.tsx 导出三组字典 L12–71](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/data/data.tsx>)。

```tsx
// 官方模式的精简表达，不是另一套 API
const statuses = [
  { value: "backlog", label: "Backlog", icon: HelpCircle },
  { value: "done", label: "Done", icon: CheckCircle },
] satisfies ReadonlyArray<{
  value: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}>
```

`columns.tsx` 用 `value` 找回配置并渲染 Badge/图标；Toolbar 把同一份数组传给 FacetedFilter；`seed.ts` 也复用字典生成开发数据。
因此改文案或图标只动字典，改筛选行为只动列定义，改原始数据契约才动 Schema。
开发数据生成链见 [seed.ts L5–18](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/data/seed.ts>)；它是写 JSON 的脚本，不是页面运行时依赖。

### 1.2 Tasks 的完整依赖流

```text
tasks.json
  → page.tsx::getTasks()                 服务端 I/O + Zod 数组校验
  → Task[]                               z.infer 领域类型
  → columns.tsx::columnHelper.columns    类型化列、字典映射、过滤函数
  → DataTable::useTable({ features })    创建表实例并接管交互状态
  → Toolbar / Table / Pagination         同一个 table 实例的投影
  → RowActions                           再次 parse row.original，读取当前行
```

关键边界如下：

1. **数据流**：页面只传 `data={tasks}` 与 `columns={columns}`，不把每一行 JSX 预先拼好，见 [page.tsx L63](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/page.tsx>)。
2. **列流**：`createColumnHelper<TasksTableFeatures, Task>()` 同时锁定特性集与行类型；`accessor` 对应真实字段，`display` 对应选择和操作列，见 [columns.tsx L14–18、L119–123](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/columns.tsx>)。
3. **实例流**：Toolbar、Pagination、ViewOptions 都接收同一 `table`，不另建筛选副本，见 [data-table.tsx L66–114](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table.tsx>)。
4. **行操作**：`DataTableRowActions` 对 `row.original` 再执行 `taskSchema.parse`，随后以 `task.label` 控制单选菜单，见 [data-table-row-actions.tsx L29–67](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-row-actions.tsx>)。
5. **事实边界**：Add Task、Edit、Delete 等菜单在示例中没有持久化回调；不能把“菜单存在”误读成 CRUD 已完成。

## 二、企业级 DataTable：七项能力加行选择

### 2.1 v9 特性注册是能力入口

**【官方】** 当前源码不是旧版常见的 `useReactTable + getCoreRowModel` 写法，而是 `useTable + tableFeatures`。
未注册特性会被 tree-shake；`TasksTableFeatures = typeof features` 再作为 `ColumnDef/Column/ReactTable/Row` 的首个泛型，见 [data-table-features.ts L19–39](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-features.ts>)。

```ts
// 官方注册表的精简版；业务代码应保留所需 row model 与类型导出
export const features = tableFeatures({
  columnFacetingFeature,
  columnFilteringFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
})
export type TasksTableFeatures = typeof features
```

**【迁移建议】** 不要从旧教程机械复制 v8 API；自研 Block 应锁定实际依赖版本，并把特性集类型贯穿所有子组件。
若迁移到服务端排序/筛选/分页，应明确哪些客户端 row model 仍保留，避免同一份数据被两端重复处理。

### 2.2 状态所有权：先看谁调用 set，再看谁读取

| 能力 | 唯一事实源 | 写入入口 | 读取/派生 | 官方源码 |
| :--- | :--- | :--- | :--- | :--- |
| 排序 Sort | `DataTable.sorting` | `column.toggleSorting` | 表头箭头、sorted row model | [列头 L41–60](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-column-header.tsx>) |
| 搜索 Search | `columnFilters` 中 `title` 项 | `titleColumn.setFilterValue` | filtered row model | [Toolbar L26–33](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-toolbar.tsx>) |
| 多选过滤 Filter | `columnFilters` 中 status/priority 项 | `column.setFilterValue(string[] \| undefined)` | 自定义 `filterFn` | [columns L89–91、L115–117](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/columns.tsx>) |
| 分面 Facet | 当前表模型派生 | 不单独 set | `getFacetedUniqueValues()` 计数 | [FacetedFilter L41–42、L122–125](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-faceted-filter.tsx>) |
| 分页 Pagination | 表实例内部状态 | `setPageSize/previousPage/nextPage/setPageIndex` | `table.state.pagination` | [Pagination L36–55、L58–97](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-pagination.tsx>) |
| 列可见性 | `DataTable.columnVisibility` | `column.toggleVisibility` | `row.getVisibleCells()` | [ViewOptions L38–55](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-view-options.tsx>) |
| 行选择 | `DataTable.rowSelection` | `row.toggleSelected/toggleAllPageRowsSelected` | 选中数、`data-state` | [columns L18–40](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/columns.tsx>) |
| 行操作 | 当前 `row.original` | 示例仅展示菜单 | Zod 解析后的 `task` | [RowActions L29–67](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-row-actions.tsx>) |

核心受控接线只有一组：React  owns 状态，Table owns 派生模型，子组件 owns 事件入口。

```tsx
// 对应 data-table.tsx L35–64；pagination 此处由 initialState 非受控管理
const [rowSelection, setRowSelection] = React.useState({})
const [columnVisibility, setColumnVisibility] =
  React.useState<ColumnVisibilityState>({})
const [columnFilters, setColumnFilters] =
  React.useState<ColumnFiltersState>([])
const [sorting, setSorting] = React.useState<SortingState>([])
const table = useTable({
  features,
  data,
  columns,
  state: { sorting, columnVisibility, rowSelection, columnFilters },
  initialState: { pagination: { pageIndex: 0, pageSize: 25 } },
  enableRowSelection: true,
  onRowSelectionChange: setRowSelection,
  onSortingChange: setSorting,
  onColumnFiltersChange: setColumnFilters,
  onColumnVisibilityChange: setColumnVisibility,
})
```

注意：Tasks 的分页没有放入 React `state`，也没有 `onPaginationChange`；Dashboard 则把分页也显式受控，两者不能混述。
搜索仅针对 `title` 列，并非全局搜索；源码也未注册一个独立的 global-filter 输入框。

### 2.3 七项能力的代码级要点

1. **排序**：不可排序列直接返回标题；可排序列用 DropdownMenu 提供 Asc/Desc/Hide，图标由 `column.getIsSorted()` 决定，见 [DataTableColumnHeader L27–67](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-column-header.tsx>)。
2. **搜索**：Input 的值始终从 `getFilterValue()` 读取，空值回退 `""`，因此 Reset 后输入框同步清空；它不是另一个本地 `query` 状态。
3. **过滤**：状态和优先级使用 `value.includes(row.getValue(id))`，所以过滤器传数组；清空空数组时写 `undefined` 而不是 `[]`，见 [FacetedFilter L96–106](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-faceted-filter.tsx>)。
4. **分面**：`selectedValues` 是当前 filter 的 Set 投影；选项计数来自 `facets.get(option.value)`，不是前端另算全量 JSON。
5. **分页**：页大小选项为 10/20/25/30/40/50；首末页按钮在窄屏隐藏，所有图标按钮都有 `sr-only` 文本，见 [Pagination L45–50、L61–96](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table-pagination.tsx>)。
6. **列可见性**：只列出存在 `accessorFn` 且 `getCanHide()` 的列；select/id 通过 `enableHiding:false` 锁定，display actions 天然不进入该列表。
7. **行操作**：菜单含 Edit/Copy/Favorite/Labels/Delete；触发器有 `sr-only Open menu`， destructive 只表达视觉语义，不自动执行删除。
8. **附加行选择**：表头 Checkbox 支持 `indeterminate`，且“全选”准确调用 `toggleAllPageRowsSelected`，不是无条件选择所有过滤结果。

渲染端只遍历 `table.getRowModel().rows` 与 `row.getVisibleCells()`，用 `table.FlexRender` 执行列定义；空结果使用跨越 `columns.length` 的单元格显示 `No results.`，见 [data-table.tsx L71–109](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/tasks/components/data-table.tsx>)。
**【迁移建议】** 空态文案可换成自研 `Empty`，但必须保留正确的 `colSpan`、表格语义以及“无原始数据”和“筛选无结果”的区别。

## 三、Dashboard：拖拽排序与 Master–Detail 抽屉

### 3.1 拖拽不是视觉特效，而是数据重排

**【官方依赖】** Dashboard 使用 `@dnd-kit/core` 的 DndContext/三类 Sensor、`@dnd-kit/modifiers` 的纵向限制、`@dnd-kit/sortable` 的 arrayMove/SortableContext/useSortable，以及 `@dnd-kit/utilities` 的 CSS Transform，见 [data-table.tsx 导入 L4–22](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)。

```tsx
// 官方 handleDragEnd 的语义等价精简
const [data, setData] = React.useState(() => initialData)
const dataIds = React.useMemo<UniqueIdentifier[]>(
  () => data.map(({ id }) => id),
  [data]
)
function handleDragEnd({ active, over }: DragEndEvent) {
  if (active && over && active.id !== over.id) {
    setData((current) => {
      const oldIndex = dataIds.indexOf(active.id)
      const newIndex = dataIds.indexOf(over.id)
      return arrayMove(current, oldIndex, newIndex)
    })
  }
}
```

接线关系不可缺：

- `DndContext` 使用 `closestCenter`、`restrictToVerticalAxis`、Mouse/Touch/Keyboard sensors 与稳定 `useId`，见 [data-table.tsx L375–380、L497–503](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)。
- `DragHandle` 与 `DraggableRow` 对同一业务 `row.original.id` 调用 `useSortable`；手柄展开 attributes/listeners，行设置 ref、transform、transition，见 [L140–158、L329–356](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)。
- Table 配置 `getRowId:(row)=>row.id.toString()`，让选择状态、React key 与排序 ID 都有稳定业务锚点，见 [L387–405](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)。
- `SortableContext items={dataIds}` 配合 `verticalListSortingStrategy`；拖动中通过 `data-dragging` 提升层级并降低透明度，见 [L339–347、L521–529](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)。

**【迁移建议】** 官方把 `initialData` 复制进本地 state，后续同名 prop 更新不会自动覆盖本地顺序；生产环境应明确服务端顺序与本地乐观顺序谁是事实源。
拖拽持久化应提交业务 ID 与目标位置，失败时回滚并重新拉取；同时定义“排序列激活时能否拖拽”和跨页拖拽规则。
官方 `dataIds` 来自全量 data，而可见行来自分页模型；迁移时不要未经验证就宣称支持跨页拖动，可先把拖放域限定到当前页并持久化页内顺序。

### 3.2 Master–Detail：行标题就是详情入口

`header` 列不直接输出字符串，而是 `<TableCellViewer item={row.original}/>`，见 [columns 定义 L192–198](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)。
每个 Viewer 自己持有一个 Drawer：标题按钮是 Trigger，内容区同时组织图表与编辑表单，属于“主列表 → 行详情”的就地联动。

```tsx
// 官方 TableCellViewer 的结构精简，L659–718
function TableCellViewer({ item }: { item: z.infer<typeof schema> }) {
  const isMobile = useIsMobile()
  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant="link">{item.header}</Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader><DrawerTitle>{item.header}</DrawerTitle></DrawerHeader>
        {!isMobile && <RowTrendChart />}
        <RowEditForm item={item} />
      </DrawerContent>
    </Drawer>
  )
}
```

这里的 `RowTrendChart/RowEditForm` 仅是为压缩官方 JSX 而命名的结构占位，不是上游新增导出。
真实实现直接在 Viewer 内写 AreaChart 与 form，见 [data-table.tsx L659–815](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)。

必须看清四个事实：

1. `useIsMobile` 以 768px 为断点，初始未检测时返回 false，见 [use-mobile.ts L3–18](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/hooks/use-mobile.ts)。
2. 手机从底部抽屉、桌面从右侧抽屉；手机不渲染趋势图，而不是仅 CSS 隐藏。
3. 示例图表数据是 Viewer 外共享的静态 `chartData`，并非按当前 item 请求；表单使用 `defaultValue`，Submit 没有真实保存处理器。
4. 因此官方交付的是交互骨架，不是已接后端的数据编辑闭环。

**【迁移建议】** 若详情需要 URL 分享、跨行切换或列表联动，把 `selectedId/open` 提升到父级；Drawer 内按 ID 请求并校验 detail，表单改受控提交，成功后同时失效列表与详情缓存。
列表只传稳定 ID 和摘要，详情单独取数，可避免把大对象塞入每个列单元格；加载、失败、空详情应在抽屉内部闭环。

## 四、ChartConfig：零硬编码色相的动态配色链

### 4.1 类型约束与运行时生成

`ChartConfig` 的每项支持 `label/icon`，颜色二选一：`color` 或按 light/dark 定义的 `theme`；类型定义见 [chart.tsx L8–23](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/chart.tsx)。

```tsx
// 可迁移配置：color 走语义 Token，theme 演示官方支持的亮暗分色
const chartConfig = {
  desktop: {
    label: "桌面端",
    color: "var(--chart-1)",
  },
  mobile: {
    label: "移动端",
    theme: {
      light: "var(--chart-2)",
      dark: "var(--chart-3)",
    },
  },
} satisfies ChartConfig
```

运行链如下：

```text
ChartContainer(config)
  → React Context 保存 config，useId 生成 chartId
  → data-chart={chartId} 限定样式作用域
  → ChartStyle 遍历 config 与 THEMES
  → 生成 --color-desktop / --color-mobile
  → Recharts 的 fill/stroke 使用 var(--color-*) 消费
  → Tooltip/Legend 再从同一 config 查 label/icon
```

`ChartContainer` 同时包 `ChartContext.Provider`、`ChartStyle` 和 `ResponsiveContainer`，默认 `initialDimension={width:320,height:200}`，见 [chart.tsx L11、L41–80](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/chart.tsx)。
`ChartStyle` 分别生成根作用域与 `.dark` 作用域规则，只处理声明了 `color/theme` 的项；无颜色配置时返回 null，见 [L83–114](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/chart.tsx)。

### 4.2 Tooltip、Legend 与数据键如何对齐

- `ChartTooltip` 是 Recharts Tooltip 的直接别名；`ChartTooltipContent` 从 Context 读配置，支持 dot/line/dashed、hideLabel、hideIndicator、formatter、labelFormatter、nameKey、labelKey，见 [chart.tsx L116–145](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/chart.tsx)。
- 默认数值用 `toLocaleString()` 且带 `tabular-nums`；系列名优先 `itemConfig.label`，颜色优先显式 color、payload.fill、item.color，见 [L199–260](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/chart.tsx)。
- `getPayloadConfigFromPayload` 会从 payload 或其嵌套 payload 的字符串字段解析配置键，这是 Pie 的 `nameKey="browser"` 能找回 Chrome/Safari 配置的关键，见 [L329–364](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/chart.tsx)。
- `ChartLegendContent` 同样读 config，渲染图标或色块及标签；Area Legend 官方接入见 [chart-area-legend.tsx L72–93](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/chart-area-legend.tsx)。
- 只写 `visitors:{label:"Visitors"}` 的项不生成颜色，但可作为 Tooltip 的数值标签；Pie 示例正是这样分离“度量名”和“分类色”。

**【迁移建议】** `dataKey`、配置 key、`var(--color-key)` 必须三者一致；分类图还要让数据行的分类值与配置 key 一致。
不要把 hex 色直接写进 `fill/stroke`；允许覆盖时传语义 Token 或 `theme`，并把配置键限制为受控枚举，避免把不可信字符串拼入动态 CSS。
官方 Dashboard 把 desktop/mobile 都映射为 `var(--primary)`，这是该区块事实；需要区分系列时，应采用标准图表示例的 `var(--chart-1)`、`var(--chart-2)` 等不同 Token。

## 五、四大图表的可迁移骨架

以下代码保留官方 Recharts 组件与属性，省略重复 import 和演示 Footer；`data/config` 改由 Props 注入，避免把样例数据固化为 Block 内部事实。

### 5.1 Area：趋势量级与堆叠面积

官方基准见 [chart-area-default.tsx 导出 ChartAreaDefault L39–78](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/chart-area-default.tsx)。

```tsx
export function TrendArea({ data }: { data: TrendPoint[] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <AreaChart accessibilityLayer data={data} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Area
          dataKey="desktop"
          type="natural"
          fill="var(--color-desktop)"
          fillOpacity={0.4}
          stroke="var(--color-desktop)"
        />
      </AreaChart>
    </ChartContainer>
  )
}
```

多系列堆叠时给各 Area 相同 `stackId`；渐变应让 `stopColor="var(--color-*)"`，Dashboard 的 `fillDesktop/fillMobile` 即此模式，见 [chart-area-interactive.tsx L217–242、L272–285](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/chart-area-interactive.tsx)。
**【迁移建议】** 同页多图复用组件时为渐变 ID 加实例前缀，避免 SVG `url(#id)` 串图。

### 5.2 Bar：离散分类比较

官方基准见 [chart-bar-default.tsx 导出 ChartBarDefault L39–63](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/chart-bar-default.tsx)。

```tsx
export function CategoryBar({ data }: { data: TrendPoint[] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={10} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Bar dataKey="desktop" fill="var(--color-desktop)" radius={8} />
      </BarChart>
    </ChartContainer>
  )
}
```

柱图保留 `radius` 表达圆角，颜色仍走变量；分类过多时应优先处理标签密度和排序，而不是无限压缩柱宽。

### 5.3 Line：趋势方向与密集时间序列

官方基准见 [chart-line-default.tsx 导出 ChartLineDefault L39–76](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/chart-line-default.tsx)。

```tsx
export function TrendLine({ data }: { data: TrendPoint[] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <LineChart accessibilityLayer data={data} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Line
          dataKey="desktop"
          type="natural"
          stroke="var(--color-desktop)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ChartContainer>
  )
}
```

`dot={false}` 降低密集点视觉负担；需要逐点着色时，官方用 `Dot` 自定义渲染并让 `fill/stroke` 读取数据行的 `var(--color-browser)`，见 [chart-line-dots-colors.tsx L87–104](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/chart-line-dots-colors.tsx)。

### 5.4 Pie：组成比例与分类映射

官方基准见 [chart-pie-simple.tsx 导出 ChartPieSimple L57–76](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/chart-pie-simple.tsx)。

```tsx
export function BrowserPie({ data }: { data: BrowserPoint[] }) {
  return (
    <ChartContainer
      config={browserConfig}
      className="mx-auto aspect-square max-h-[250px] w-full"
    >
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Pie data={data} dataKey="visitors" nameKey="browser" />
      </PieChart>
    </ChartContainer>
  )
}
```

数据行需带 `fill:"var(--color-chrome)"` 等变量引用，`browserConfig` 则以 chrome/safari 等分类键映射 `--chart-1…5`；完整对应见 [chart-pie-simple.tsx L23–55](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/chart-pie-simple.tsx)。
**【迁移建议】** 分类色可集中生成，但不要把原始后端不可信值直接当 CSS 变量名；先映射到受控分类键，缺失分类提供 Other 与中性 Token。

## 六、响应式、空态与可访问性必须一起交付

### 6.1 响应式不是单纯缩放 SVG

- ChartContainer 默认 `aspect-video` 并由 ResponsiveContainer 填充；Dashboard 用 `aspect-auto h-[250px] w-full` 明确固定高度，见 [chart-area-interactive.tsx L211–216](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/chart-area-interactive.tsx)。
- Dashboard 时间范围由 `timeRange` 单状态同时驱动 ToggleGroup 和 Select；宽容器显示 ToggleGroup，窄容器显示 Select，见 [L177–209](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/chart-area-interactive.tsx)。
- 手机检测后默认切到 7 天，过滤以固定参考日期减 90/30/7 天，见 [L143–165](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/chart-area-interactive.tsx)。
- 两个范围控件使用 `@container/card` 和 `@…/card` 容器查询，不依赖页面整体断点；这使 Block 在 Sidebar 或分栏内仍能自适配。
- 坐标轴通过 `tickLine={false}`、`axisLine={false}`、`tickMargin/minTickGap` 控制密度；生产环境还应本地化日期和数字格式。

### 6.2 空、载、错三态

**【官方事实】** Tasks 和 Dashboard 都为零行提供 `No results.` 跨列行；所读四个基础图表示例没有封装请求空态、加载态或错误态。
**【迁移建议】** 在 ChartContainer 外分流，不要让空数组图假装成一张有数据的零值图：

```tsx
if (isLoading) return <Skeleton className="h-64 w-full" aria-label="加载图表" />
if (error) return <Empty description="图表加载失败，请重试" />
if (!data.length) return <Empty title="暂无数据" description="调整时间范围或筛选条件" />
return <TrendArea data={data} />
```

上面是状态分支示意，`Empty` 的实际项目 props 应按自研组件签名接入，不宣称这是上游现成封装。
表格筛选无结果时提供 Reset filters；初始无数据时提供创建入口；请求失败时保留重试，三者不要共用一句“暂无数据”。

### 6.3 可访问性底线

1. Area/Bar/Line 官方示例在图表根组件设置 `accessibilityLayer`；Pie 基础示例没有该属性，不能宣称所有图表自动具备同等键盘能力。
2. 图表必须配可读标题、时间范围与单位；关键数值提供文本摘要或数据表，颜色不能成为区分状态的唯一线索。
3. Tasks 的 Select all/Select row、分页图标按钮、Open menu 均有可读名称；迁移时不能因换图标而删除这些文本。
4. Dashboard 的行内 Input/Select 用唯一 ID 与 `sr-only` Label 关联；拖拽手柄也有 `Drag to reorder` 文本。
5. dnd-kit 注册了 KeyboardSensor，但仍需实测焦点可见性、键盘落点与屏幕阅读器反馈；关键排序最好提供非拖拽命令作为补充。
6. 官方 Dashboard 状态图标含 `fill-green-500 dark:fill-green-400`，见 [data-table.tsx L209–219](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)；按本工作区零固定色相红线，迁移时应改为状态 Token。

## 七、生产验收清单

- [ ] 外部 JSON/API 在信任边界经 Zod 校验，`z.infer` 类型贯穿数据、列和详情，不用 `any` 堵漏。
- [ ] 状态、标签、优先级及图标由同一配置字典供单元格和过滤器复用，未知枚举有显式兜底。
- [ ] TanStack Table 版本与 API 对齐；v9 的 features、row models 和 `TasksTableFeatures` 泛型完整接线。
- [ ] 搜索、过滤、排序、分面、分页、列显隐、行选择、行操作都只有明确状态所有者，无平行副本。
- [ ] 客户端与服务端排序/过滤/分页职责唯一；过滤或数据变化后的页码越界已处理。
- [ ] 行使用稳定业务 ID；选择、拖拽、详情、 mutation 不因数组位置变化而串行。
- [ ] 拖拽覆盖鼠标、触摸、键盘与持久化失败回滚，并明确分页和排序时的拖放规则。
- [ ] Drawer 的打开状态、详情请求、表单提交与列表刷新形成闭环，而非仅复制静态演示。
- [ ] 每个 ChartConfig key 与 dataKey/分类键一致，fill/stroke 只消费 `--color-*`，最终映射到语义 Token。
- [ ] Tooltip/Legend 的名称、单位、数字格式可读；同页渐变 ID 不冲突，亮暗主题均实测。
- [ ] Area/Bar/Line 保留 `accessibilityLayer`，图表另有文本摘要，关键信息不只靠颜色表达。
- [ ] 图表容器在窄屏与分栏中不溢出，表格空、载、错和筛选无结果状态分别可验收。
- [ ] 所有上游引用均可在本地只读源码中定位；建议代码没有被误标为官方导出或现成 CRUD。
