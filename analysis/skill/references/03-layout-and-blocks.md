# 03 — 复合块套路：@container 容器响应式、Sidebar / Dashboard 骨架公式

> 本文只依据本地 `_references/shadcn-v4/apps/v4` 源码。**【官方】** = 可沿链接逐行核验，**【建议】** = 自研 Registry 迁移方式，不冒充上游 API。上游引用统一为相对本文件的 `../../../_references/shadcn-v4/apps/v4/...`。Blocks 双轨存在于 `registry/bases/radix/blocks/` 与 `registry/new-york-v4/blocks/`，本文只解剖 **radix 底座**。

---

## 一、 `@container` 命名容器公式：复合块的第一性原理

### 1.1 为什么用容器查询而非视口断点

**【官方】** `dashboard-01` 的 KPI 网格写 `@xl/main:grid-cols-2 @5xl/main:grid-cols-4` 而非 `md:/xl:`，见 [`section-cards.tsx` L16](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/section-cards.tsx)。视口断点回答"浏览器多宽"，容器断点回答"我被给了多宽"——同一张 KPI 卡既出现在全宽主区，也会进 320px 侧栏抽屉或 iframe 预览。对自研层更关键：`registry-web/app/view/[name]/page.tsx` 的 iframe 缩放验证与 `playground` 的 CLI 验收都在远小于真实视口的盒子里渲染，用 `md:` 写的块会**永久误判为移动端**，验收失真。

### 1.2 三段式链路与三条硬规则

**【官方】** 命名容器始终是「声明 → 命名 → 消费」三段：祖先写 `@container/main`（[`page.tsx` L27](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/page.tsx)）→ 后代写 `@xl/main:grid-cols-2` → 组件再套自己的 `@container/card` 供 `@[250px]/card:text-3xl` 消费。三条硬规则：

1. `@container/name` 必须挂在**真实决定子元素可用宽度**的祖先上；挂在 `fixed` / `contents` 元素上等于没挂。
2. 容器名用 `/` 分隔而非 `:`；写成 `@container-main` 不会创建命名容器。
3. 命名容器**只对后代生效**；`@xl/main:` 写在 `@container/main` 同一元素上无效，必须下沉一层。

### 1.3 本地源码真实存在的全部容器名与断点

**【官方】** 全量扫描 `registry/bases/radix/`、`app/`、`examples/radix/` 后，命名容器 **6 个**、断点 **8 种**：

| 容器名 | 声明位置 | 消费断点 | 语义定位 |
| :--- | :--- | :--- | :--- |
| `/main` | [`dashboard-01/page.tsx` L27](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/page.tsx) | `@xl/main` · `@4xl/main` · `@5xl/main` | 整页主内容区（已扣 sidebar 与 header） |
| `/card` | [`section-cards.tsx` L17](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/section-cards.tsx) · [`chart-area-interactive.tsx` L168](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/chart-area-interactive.tsx) | `@[250px]/card` · `@[540px]/card` · `@[767px]/card` | 单卡可用宽度 |
| `/card-header` | [`card.tsx` L24](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/card.tsx)（原语内置） | 使用方自定义 | CardHeader 两栏自适应 |
| `/field-group` | [`field.tsx` L40](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/field.tsx)（原语内置） | `@md/field-group` · `@2xl/field-group` | 表单组竖排切横排 |
| `/preview` | [`sera/article-directory/index.tsx`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(styles)/sera/article-directory/index.tsx>)（7 处） | 使用方自定义 | 官网风格预览画布 |
| `/field` | 仅见于 cva 文档，实际未消费 | — | 预留 |

**关键结论**：容器名按**语义层级**而非组件名划分（`/main` 属页面、`/card` 属卡片、`/field-group` 属表单组）。`card-header` 与 `field-group` 由原语自带，业务方无需重复声明——这是 v4 相对 v3 最实用的隐性升级。

### 1.4 任意像素断点与反例

**【官方】** 三处非预设断点：`@[250px]/card:text-3xl`（KPI 数字升档）、`@[540px]/card:block|hidden`（图表副标题长短互换）、`@[767px]/card:flex|hidden`（ToggleGroup 与 Select 互换），均在 [`chart-area-interactive.tsx` L172–191](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/chart-area-interactive.tsx)。`767px` 的"差一像素"是刻意卡在 `max-width: 767px`，让容器在 768px 整点切换、与视口 `md` 语义对齐。**【建议】** 自研层约定：预设断点用 `@sm/@md/@xl/@4xl`，业务阈值用 `@[Npx]/name` 并写进 JSDoc，防止后续被"优化"成整数。

**四条反例**：① `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4`（视口断点，卡片在窄容器仍四列、数字被挤压换行）；② `@container-main`（容器名拼错，不创建命名容器，`@xl/main` 永不命中）；③ `@container/card @[250px]/card:text-3xl` 写同一元素（Tailwind 不对自身求值）；④ `<TabsList className="hidden @4xl/main:flex" />` 只藏不补（必须配一个 `@4xl/main:hidden` 的 `Select`）。最后一条正是官方 [`data-table.tsx` L445 与 L460](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/data-table.tsx) 成对出现的写法：**容器查询切换的两种形态必须功能等价**。

---

## 二、 `dashboard-01` App Shell 骨架公式

### 2.1 六层嵌套骨架（40 行定义完整后台壳）

**【官方】** [`dashboard-01/page.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/page.tsx) 全文 40 行，定义全部层级：① `SidebarProvider`（注入 `--sidebar-width` / `--sidebar-width-icon`）→ ② `<AppSidebar variant="inset" />`（**与主区是并列兄弟**，不是主区子元素）→ ③ `SidebarInset`（`variant="inset"` 的视觉载体）→ ④ `SiteHeader`（独立消费 `--header-height`）→ ⑤ `<div className="@container/main flex flex-1 flex-col gap-2">`（命名容器层）→ ⑥ `<div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">`（间距层）内放 `SectionCards` / `ChartAreaInteractive`（外加 `px-4 lg:px-6`）/ `DataTable`。

**六层不可合并**：① 是 `useSidebar()` 的唯一来源与宽度换算基础；③ 承载 inset 圆角；④ 与 sidebar 折叠联动；⑤ 让 ⑥ 之下全部用容器断点；⑥ 的存在是为了**视口断点管间距、容器断点管列数**，职责分离。

### 2.2 CSS 变量注入：三种写法的语义差异

**【官方】** [`page.tsx` L18–19](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/page.tsx) 用 `calc(var(--spacing) * 72)`；[`sidebar-04/page.tsx` L19](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-04/page.tsx) 用 `"19rem"`；[`sidebar-09/page.tsx` L19](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-09/page.tsx) 用 `"350px"`。语义分别是：跟随 Tailwind 间距刻度（**推荐**，主题改 `--spacing` 时同步缩放）、跟随根字号（密度档位可控）、绝对值（仅锁死像素时用）。`SidebarProvider` 默认值 `SIDEBAR_WIDTH = "16rem"` / `SIDEBAR_WIDTH_ICON = "3rem"`（[`sidebar.tsx` L29–31](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/sidebar.tsx)），在 L134–136 注入且用户 `style` 覆盖在后，页面级覆写生效。

### 2.3 Sidebar 四段式与 nav 组件分工

**【官方】** [`app-sidebar.tsx` L249–284](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/app-sidebar.tsx) 是固定四段：`SidebarHeader`（品牌区）/ `SidebarContent`（`NavMain` + `NavDocuments` + `NavSecondary className="mt-auto"`）/ `SidebarFooter`（`NavUser`）/ `SidebarRail`。`mt-auto` 是次级导航贴底的唯一手段（`SidebarContent` 为 `flex flex-col`，见 [`sidebar.tsx` L380](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/sidebar.tsx)）。

| 组件 | 数据形态 | 关键实现 | 源码 |
| :--- | :--- | :--- | :--- |
| `NavMain` | `{title,url,icon?}[]` | 顶部 primary 强调按钮（Quick Create）+ 图标按钮 `group-data-[collapsible=icon]:opacity-0` | [`nav-main.tsx` L26–54](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-main.tsx) |
| `NavDocuments` | `{name,url,icon}[]` | 整组 `group-data-[collapsible=icon]:hidden`；每项 `SidebarMenuAction showOnHover` + DropdownMenu | [`nav-documents.tsx` L33–97](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-documents.tsx) |
| `NavSecondary` | `{title,url,icon}[]` | 纯列表，透传 `ComponentPropsWithoutRef<typeof SidebarGroup>` 以接收 `className` | [`nav-secondary.tsx` L13–23](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-secondary.tsx) |
| `NavUser` | `{name,email,avatar}` | `size="lg"` + `grayscale` 头像 + 双行 `truncate` + `w-(--radix-dropdown-menu-trigger-width) min-w-56` | [`nav-user.tsx` L41–70](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-user.tsx) |

**移动端浮层方向三处统一**：`side={isMobile ? "bottom" : "right"}` + `align={isMobile ? "end" : "start"}`（[`nav-documents.tsx` L62–63](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-documents.tsx)、[`nav-user.tsx` L67–68](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-user.tsx)）。**【建议】** 自研 `block-app-sidebar` 抽成 `const menuPlacement = isMobile ? {side:"bottom",align:"end"} : {side:"right",align:"start"}`，避免 4 处复制漂移。

### 2.4 SiteHeader 与折叠联动、SectionCards 双重容器

**【官方】** [`site-header.tsx` L7](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/site-header.tsx)：`flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)`。`group-has-data-` 读的是 `SidebarProvider` 根节点（`data-slot="sidebar-wrapper"` + `group/sidebar-wrapper`，[`sidebar.tsx` L139–142](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/sidebar.tsx)）后代的 `data-collapsible`。此处两种状态高度相同是刻意占位；真正做高度变化的是 [`sidebar-07/page.tsx` L24](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-07/page.tsx)（`h-16 → h-12`）。`transition-[width,height]` 而非 `transition-all`：**只对会变的属性开过渡**。

**【官方】** [`section-cards.tsx` L16](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/section-cards.tsx) 的类名串 `grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card` 一行内含三种高阶技巧：① `*:data-[slot=card]:` 批量后代选择器——4 张卡不重复写渐变（要求 Card 稳定输出 `data-slot="card"`，[`card.tsx` L12](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/card.tsx)）；② `from-primary/5` 半透明 Token，零硬编码颜色，亮暗自动适配；③ `dark:*:data-[slot=card]:bg-card` 在暗色下取消渐变，避免暗底叠 primary 产生脏色。卡内再套 `@container/card`（L17），`CardTitle` 在 `@[250px]/card` 升档（L20）。**外层 `/main` 决定列数、内层 `/card` 决定字号的"双容器"结构，是 v4 高密度卡片的通用范式。** Footer 统一 `flex-col items-start gap-1.5 text-sm` + 首行 `line-clamp-1 flex gap-2 font-medium`。

### 2.5 ChartAreaInteractive：容器驱动的控件形态互换

**【官方】** [`chart-area-interactive.tsx` L177–208](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/chart-area-interactive.tsx) 是"同一状态、两种控件"的教科书：宽容器用 `<ToggleGroup type="single" value={timeRange} onValueChange={setTimeRange} variant="outline" className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex">`（分段按钮），窄容器用 `<SelectTrigger size="sm" aria-label="Select a value" className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden">`（下拉）。

**单一状态源**（`timeRange` 由 `useState` 持有，两控件均受控），切换容器宽度不丢状态；两个 `**:` 深度选择器保证长选项在 `w-40` 内截断。另有 JS 侧移动端降级（L144–151：`useIsMobile()` 为真时强制 `7d`）。**【建议】** 这种"用 JS 读视口再改状态"与容器查询理念冲突，自研层应让默认区间由数据量自适应，JS 只保留 `useIsMobile` 用于浮层方向。`ChartConfig` 两项均 `color: "var(--primary)"`（L129–141），靠 `stackId="a"` 与不同 `stopOpacity` 区分层次（L218–241）——**同色 + 不同透明度堆叠**是高密度图表最克制的做法。

### 2.6 DataTable：容器切换 + TanStack v9 features + dnd-kit

**【官方】** [`data-table.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/data-table.tsx) 四件值得单独吸收的事：

1. **视图切换器容器双形态**（L439–468）：`Select` 用 `flex w-fit @4xl/main:hidden`，`TabsList` 用 `hidden … @4xl/main:flex`，且 TabsList 挂 `**:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:bg-muted-foreground/30 **:data-[slot=badge]:px-1` 一次性把内部 Badge 改成圆形计数胶囊。
2. **TanStack v9 features 声明式摇树**（L100–113）：`tableFeatures({ columnFilteringFeature, columnVisibilityFeature, rowPaginationFeature, rowSelectionFeature, rowSortingFeature, filteredRowModel, paginatedRowModel, sortedRowModel })` —— 源码注释明确"anything you don't register is tree-shaken out"。列定义用 `createColumnHelper<typeof features, z.infer<typeof schema>>()`，行数据用 **zod schema** 声明（L115–123）而非 `interface`，可直接复用于运行时校验。
3. **拖拽行三件套**（L344–366）：`useSortable` → `TableRow` 上挂 `data-dragging={isDragging}` + `ref={setNodeRef}` + `style={{transform, transition}}`，样式写 `relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:opacity-80`——**拖拽态用 data 属性驱动样式**而非条件 className。
4. **粘性表头与空态**：`TableHeader className="sticky top-0 z-10 bg-muted"`（L542）；表体 `**:data-[slot=table-cell]:first:w-8`（L557）把首列拖拽手柄锁 2rem；空态 `TableCell colSpan={columns.length} className="h-24 text-center"`（L569–574）。

### 2.7 数据层与视图层分离

**【官方】** 表格数据来自同目录 [`data.json`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/data.json)，`page.tsx` 直接 `import data from "./data.json"` 传给 `<DataTable data={data} />`；侧栏数据则内联在 `app-sidebar.tsx` 顶部 `const data = {…}`。**【建议】** 自研 `block-data-table-pro` 应把内联 `const data` 全部提升为 `data/*.ts` 并导出 `interface`，让 Props 成为唯一数据入口——这是 `AGENTS.md` 铁律 1"不在组件内部写死业务文案"的落地方式。

---

## 三、 `sidebar-01 ~ sidebar-16` 全量选型表

### 3.1 十六种侧边栏选型矩阵

**【官方】** 下表全部来自各 block 的 `page.tsx` 与 `components/app-sidebar.tsx` 实测（radix 底座路径，`new-york-v4` 同名目录结构一致）：

| Block | 官方描述 | `variant` | `collapsible` | `side` | 结构特征 | 适用场景 | 源码 |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| **sidebar-01** | navigation grouped by section | `sidebar` | `offcanvas` | `left` | `VersionSwitcher` + `SearchForm` 在 Header；`navMain.map` **每项生成一个 `SidebarGroup`**；末尾 `SidebarRail` | 文档站 / 多分区知识库 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-01) |
| **sidebar-02** | collapsible sections | `sidebar` | `offcanvas` | `left` | 每组 `Collapsible` 包裹，`SidebarGroupLabel asChild` 作 Trigger；`SidebarContent gap-0`；箭头 `group-data-[state=open]/collapsible:rotate-90` | 分组多且需整体收起 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-02) |
| **sidebar-03** | submenus | `sidebar` | `offcanvas` | `left` | 无 icon 纯文字；`SidebarMenuSub` + `SidebarMenuSubButton asChild isActive` **静态展开不折叠** | 层级浅、需一眼看全 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-03) |
| **sidebar-04** | floating sidebar with submenus | **`floating`** | `offcanvas` | `left` | 同 03 结构 + 浮岛视觉；页面注入 `--sidebar-width: 19rem`；**无 `SidebarRail`** | 追求呼吸感的现代 SaaS | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-04) |
| **sidebar-05** | collapsible submenus | `sidebar` | `offcanvas` | `left` | `Collapsible` + `SidebarMenuSub`；**Plus/Minus 双图标互斥**（`group-data-[state=open]/collapsible:hidden` 与 `group-data-[state=closed]/collapsible:hidden`）；`defaultOpen={index === 1}` | 需明确"可展开"暗示 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-05) |
| **sidebar-06** | submenus as dropdowns | `sidebar` | `offcanvas` | `left` | 每项 `DropdownMenuTrigger asChild` 包 `SidebarMenuButton`；Footer 放 `SidebarOptInForm`（Card + SidebarInput 订阅卡） | 层级深但空间紧；含营销位 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-06) |
| **sidebar-07** | collapses to icons | `sidebar` | **`icon`** | `left` | Header `TeamSwitcher`；`NavMain` 用 `Collapsible asChild`；`NavProjects` 整组 `group-data-[collapsible=icon]:hidden`；**header 高度联动 `h-16 → h-12`** | 高频切换的开发者工具 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-07) |
| **sidebar-08** | inset sidebar with secondary nav | **`inset`** | `offcanvas` | `left` | 与 07 同构但 `variant="inset"`；`NavSecondary className="mt-auto"` 沉底 | 主流 SaaS 后台默认款 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-08) |
| **sidebar-09** | collapsible nested sidebars | `sidebar` | `icon`（外层） | `left` | **双 `Sidebar` 嵌套**：内层 `collapsible="none"` 固定图标宽，第二层 `hidden flex-1 md:flex` 详情列表；`--sidebar-width: 350px` | 邮件 / IM / 工单三栏 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-09) |
| **sidebar-10** | sidebar in a popover | `sidebar` | `offcanvas` | `left` | `border-r-0`；Header 放 `TeamSwitcher` + `NavMain`；Content 放 `NavFavorites`/`NavWorkspaces`/`NavSecondary`；**`NavActions` 在主区 header 右上角用 `Popover` 内嵌 `Sidebar collapsible="none"`** | Notion 式页面操作面板 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-10) |
| **sidebar-11** | collapsible file tree | `sidebar` | `offcanvas` | `left` | 递归 `Tree`（`type TreeItem = string \| TreeItem[]`）；`Changes` 组用 `SidebarMenuBadge` 显示状态；**无 Header/Footer** | IDE / 文件管理器 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-11) |
| **sidebar-12** | sidebar with a calendar | `sidebar` | `offcanvas` | `left` | Header 固定 `h-16 border-b border-sidebar-border` 放 `NavUser`；Content = `DatePicker` + `SidebarSeparator mx-0` + `Calendars`；Footer "New Calendar" | 日程 / 预约类产品 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-12) |
| **sidebar-13** | sidebar in a dialog | — | **`none`** | — | **无 AppSidebar**：`SettingsDialog` 内 `SidebarProvider items-start` + `Sidebar collapsible="none" hidden md:flex` + `main h-[480px]`；`DialogContent p-0 overflow-hidden` | 设置面板 / 模态内导航 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-13) |
| **sidebar-14** | sidebar on the right | `sidebar` | `offcanvas` | **`right`** | `AppSidebar` 放在 `SidebarInset` **之后**；`SidebarTrigger className="-mr-1 ml-auto rotate-180"` | 目录 / 检视器 / 详情面板 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-14) |
| **sidebar-15** | left and right sidebar | `sidebar` | `offcanvas` + `none` | `left` + `right` | `SidebarLeft`（`border-r-0`）+ `SidebarInset` + `SidebarRight`（`collapsible="none" sticky top-0 hidden h-svh border-l lg:flex`） | 项目管理 + 日历双栏 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-15) |
| **sidebar-16** | sticky site header | `sidebar` | `offcanvas` | `left` | **header 在 `SidebarProvider` 之上**：`SidebarProvider flex flex-col` → `SiteHeader` → `div.flex-1` → `AppSidebar` + `SidebarInset`；侧栏 `top-(--header-height) h-[calc(100svh-var(--header-height))]!` | 营销型后台 / 需全局搜索 | [`dir`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-16) |

### 3.2 三条正交配置轴与五个微套路

**【官方】** [`sidebar.tsx` L147–160](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/sidebar.tsx) 签名给出三个正交维度，16 个 block 只是其组合：`side: "left"|"right"`、`variant: "sidebar"|"floating"|"inset"`、`collapsible: "offcanvas"|"icon"|"none"`。`collapsible` 三态宽度行为（L220–236）：`offcanvas` → `w-0`（整条滑出，`left-[calc(var(--sidebar-width)*-1)]`）；`icon` → `w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]`（floating/inset）或 `w-(--sidebar-width-icon)`；`none` → 不折叠保持 `w-(--sidebar-width)`。`variant` 差异：`floating` 给容器加 `p-2` 且折叠宽度多算 2px（L235）；`inset` 依赖 Provider 根节点 `has-data-[variant=inset]:bg-sidebar`（L142）。

**① 整组在 icon 折叠态隐藏** —— 官方统一 `className="group-data-[collapsible=icon]:hidden"`，见 [`nav-documents.tsx` L33](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-documents.tsx)、[`sidebar-07/nav-projects.tsx` L31](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-07/components/nav-projects.tsx)。**必须挂在 `SidebarGroup` 上而非每个 item**，否则折叠态留空隙。
**② 悬停显现行内操作** —— `SidebarMenuAction showOnHover` + `aria-expanded:bg-muted` / `data-[state=open]:bg-accent`（[`nav-documents.tsx` L46–48](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-documents.tsx)）。
**③ 图标随折叠淡出** —— [`nav-main.tsx` L42](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/nav-main.tsx) 的 `size-8 group-data-[collapsible=icon]:opacity-0`：用 `opacity-0` 而非 `hidden`，**保留占位避免布局抖动**。
**④ 搜索框绝对定位图标** —— [`sidebar-01/search-form.tsx` L22–32](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-01/components/search-form.tsx)：`SidebarGroupContent relative` + `SidebarInput pl-8` + 图标 `pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none`（`pointer-events-none` + `select-none` 双保险）。
**⑤ 图标库无关占位符** —— 所有 block 图标都是 `<IconPlaceholder lucide="…" tabler="…" hugeicons="…" phosphor="…" remixicon="…" />`（[`app-sidebar.tsx` L31–37](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/app-sidebar.tsx)），源码在 [`app/(app)/(create)/components/icon-placeholder.tsx`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(create)/components/icon-placeholder.tsx>)，经 `tsconfig.json` 别名 `@/app/(create)/*` → `./app/(app)/(create)/*` 解析。**这是官方为"同一份 registry payload 适配 5 套图标库"设计的机制**；自研若锁死一套可直接具名 import，但须保留 `className="size-4"` 尺寸约定。

### 3.3 sidebar-09 嵌套双栏与 sidebar-16 header 外置

**【官方】** [`sidebar-09/app-sidebar.tsx` L193–272](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-09/components/app-sidebar.tsx) 是 16 个里最复杂的：外层 `<Sidebar collapsible="icon" className="overflow-hidden *:data-[sidebar=sidebar]:flex-row">` 内嵌两个 `collapsible="none"` 的 Sidebar——① 图标栏 `className="w-[calc(var(--sidebar-width-icon)+1px)]! border-r"`（放 `NavMain` + `NavUser`），② 详情栏 `className="hidden flex-1 md:flex"`（`SidebarHeader gap-3.5 border-b p-4` 内放 `SidebarInput`，`SidebarContent` 内 `mails.map` 渲染 `border-b p-4 … last:border-b-0` 的邮件行）。

三个必须照抄的细节：`*:data-[sidebar=sidebar]:flex-row` 用 `*:` 批量把内部两个 Sidebar 从纵向改横向（嵌套成立前提）；`w-[calc(var(--sidebar-width-icon)+1px)]!` 用 `!` 覆盖 `collapsible="none"` 的 `w-(--sidebar-width)` 并把 1px 边框算进宽度；点击图标栏时主动 `setOpen(true)` 让详情栏可见，配 `isActive={activeItem?.title === item.title}`。**【建议】** 智能体工作台"会话列表 + 消息流"三栏可直接复用，把 `mails` 换成 `sessions`。

**【官方】** [`sidebar-16/page.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-16/page.tsx) 把 header 提到 Provider 之上：`<div className="[--header-height:calc(--spacing(14))]">` → `<SidebarProvider className="flex flex-col">`（改 Provider 默认横向 flex 为纵向）→ `<SiteHeader />`（`sticky top-0 z-50`，全宽）→ `<div className="flex flex-1">` 内并列 `AppSidebar` 与 `SidebarInset`。[`sidebar-16/app-sidebar.tsx` L219–220](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-16/components/app-sidebar.tsx) 的 `top-(--header-height) h-[calc(100svh-var(--header-height))]!` 是"侧栏在固定 header 下方滚动"的标准解法；用 `100svh` 而非 `100vh`，移动端地址栏伸缩时不跳动。[`site-header.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/sidebar-16/components/site-header.tsx) 用 `useSidebar().toggleSidebar` 驱动 `Button variant="ghost" size="icon"` 而**不是** `SidebarTrigger`（header 在 Provider 内但 sidebar 在其下方，需显式控制），配 `Breadcrumb hidden sm:block` + `SearchForm w-full sm:ml-auto sm:w-auto` 完成窄屏收纳。

---

## 四、 `login-01 ~ login-05` 认证页矩阵

### 4.1 五种布局对照与粘合剂组装

**【官方】** 五个 block 的差异**全部在 `page.tsx` 外层容器**，`login-form.tsx` 决定内容：

| Block | 外层容器 | 品牌位 | 表单载体 | 社交登录 | 源码 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **login-01** | `flex min-h-svh w-full items-center justify-center p-6 md:p-10` + `max-w-sm` | 无 | `Card` | 1 个（Google 文字按钮） | [`page`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-01/page.tsx) · [`form`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-01/components/login-form.tsx) |
| **login-02** | `grid min-h-svh lg:grid-cols-2` 左表单右封面图 | 左上 `md:justify-start` | 裸 `<form>` + `max-w-xs` | 1 个（GitHub 带 SVG） | [`page`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-02/page.tsx) · [`form`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-02/components/login-form.tsx) |
| **login-03** | `flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10` | 顶部居中 `self-center` | `Card`（`CardHeader text-center`） | 2 个（Apple+Google）**置顶** | [`page`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-03/page.tsx) · [`form`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-03/components/login-form.tsx) |
| **login-04** | `bg-muted` + `max-w-sm md:max-w-4xl`（**窄屏窄、宽屏宽**） | 无 | `Card overflow-hidden p-0` 内 `CardContent grid p-0 md:grid-cols-2` | 3 个 icon-only（`grid-cols-3` + `sr-only`） | [`page`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-04/page.tsx) · [`form`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-04/components/login-form.tsx) |
| **login-05** | `bg-background` + `max-w-sm` + `gap-6` | 表单内顶部居中（`sr-only` 品牌名） | 裸 `<form>`（**无 Card**） | 2 个（`grid gap-4 sm:grid-cols-2`） | [`page`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-05/page.tsx) · [`form`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-05/components/login-form.tsx) |

**【官方】** 五个 form 全部用 `Field` / `FieldGroup` / `FieldLabel` / `FieldDescription` / `FieldSeparator`，**没有一个用裸 `div` + `Label`**。以 [`login-01/login-form.tsx` L30–63](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-01/components/login-form.tsx) 为最小骨架：`<form><FieldGroup>`（`@container/field-group`，纵向 gap 由原语负责）→ 三个 `<Field>`（`role="group" data-slot="field"`）：第一个是 `FieldLabel` + `Input type="email"`；第二个用**唯一允许的裸 `div`**（`flex items-center`）把 `FieldLabel` 与 `ml-auto` 的「Forgot your password?」链接放同行，再接 `Input type="password"`；第三个同一 `Field` 内放 `Button type="submit"` + `Button variant="outline"` + `FieldDescription text-center`。

**`Field` 的 `vertical` 变体自带 `*:w-full`**（[`field.tsx` L49](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/field.tsx)），所以同一 `Field` 里两个 Button 自动各占满一行——这是 v4 粘合剂原语"消除简陋拼凑感"最直观的例证。完整可运行骨架见 §7.3。

### 4.2 三个易忽略细节与选型建议

**① `FieldSeparator` 底色穿透** —— [`login-03` L68](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-03/components/login-form.tsx) 与 [`login-04` L88](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-04/components/login-form.tsx) 都写 `<FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">`。分隔线文字块默认用页面底色，嵌在 Card 里会露白。**凡把 `FieldSeparator` 放进 Card/Sheet/Dialog，都必须补这一句。**
**② 封面图暗色降级** —— [`login-02/page.tsx` L41](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-02/page.tsx) 与 [`login-04` L122](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/login-04/components/login-form.tsx) 统一 `className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"`：任意亮色占位图在暗色主题下自动退成低调背景，**零额外图片资源**。**【建议】** 有资源时用 `<picture>` + `prefers-color-scheme` 双图，此写法作兜底。
**③ 宽窄双宽度的 login-04** —— `max-w-sm md:max-w-4xl` 是 5 个里唯一"窄屏窄、宽屏宽"，配 `CardContent grid p-0 md:grid-cols-2` 让封面图只在宽屏出现（`hidden bg-muted md:block`）。**同一个 Card 承担两种形态**，比写两个组件省。

**选型**：克制后台 / 智能体工作台 → `login-01` 或 `login-05`（最轻）；有品牌预算的 To C → `login-02`（左右分栏）或 `login-04`（Card 内分栏）；企业 SSO 多 provider → `login-03`（社交置顶 + `FieldSeparator`）。**【建议】** 自研只需一个 `block-auth-card`，用 Props 控制 `variant: "card"|"bare"` 与 `layout: "single"|"split"`，把 5 个 block 合并为 1 个数据驱动 Block，避免 5 份重复代码。

---

## 五、 `playground`：配置与 UI 分离的整页范本

### 5.1 三层文件分层与类型设计

**【官方】** [`app/(app)/examples/playground/`](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/playground>) 12 个文件严格三层：`page.tsx`（纯布局编排，无业务状态）/ `data/models.ts` + `data/presets.ts`（类型 + 数据）/ `components/*.tsx`（9 个数据驱动控件）。[`data/models.ts`](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/playground/data/models.ts>) L1–11 的类型设计值得照抄：`export const types = ["GPT-3","Codex"] as const` → `export type ModelType = (typeof types)[number]` → `export interface Model<Type = string> { id; name; description; strengths?; type: Type }` → `export const models: Model<ModelType>[]`。`as const` 数组 → 索引类型 → 泛型接口，是"枚举不重复定义"的最小成本写法。**`playground/page.tsx` 里没有一行硬编码模型名或预设名。**

### 5.2 移动端整页降级 + 主次栏 order 换位

**【官方】** [`playground/page.tsx`](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/playground/page.tsx>) L45–56 是少见的降级手法：`<div className="md:hidden">` 内放亮/暗两张静态截图（`block dark:hidden` / `hidden dark:block`），真实交互界面写在 `<div className="hidden flex-1 flex-col md:flex">`。**窄屏给静态图比硬塞一个不可用的响应式版本更诚实。** **【建议】** 智能体工作台在 `<768px` 可同法退化为"请在桌面端使用"。

主次栏用 `grid` + `order` 换位（L76–78）：`<div className="grid flex-1 items-stretch gap-6 md:grid-cols-[1fr_200px]">`，参数面板写 `hidden flex-col gap-6 sm:flex md:order-2`（DOM 在前利于 Tab 顺序先过参数，视觉在右），主编辑区写 `flex flex-1 flex-col *:data-[slot=tab-content]:flex-1 md:order-1`。`md:grid-cols-[1fr_200px]` 直接写任意值列宽；`*:data-[slot=tab-content]:flex-1` 让每个 TabContent 撑满剩余高度。

### 5.3 HoverCard 解释型控件公式

**【官方】** [`temperature-selector.tsx`](<../../../_references/shadcn-v4/apps/v4/app/(app)/examples/playground/components/temperature-selector.tsx>) 展示"参数名 + 数值 + 解释气泡"三段式：`<HoverCard openDelay={200}>` → `HoverCardTrigger asChild` 包住**整个控件区**（Label + Slider，命中面积远大于只挂 Label）→ `HoverCardContent align="start" className="w-[260px] text-sm" side="left"`。数值用 `w-12 rounded-md border border-transparent px-2 py-0.5 text-right text-sm text-muted-foreground hover:border-border`：**固定宽 + 右对齐 + 悬停才显边框**，静态无框更干净（建议再补 `tabular-nums`）。`side="left"` 因参数面板在右侧，气泡向左展开不遮主区。**【建议】** 自研 `block-agent-composer` 的模型参数区可复用此三段式，把 `Temperature/TopP/MaxLength` 做成 `ParamSpec[]` 数据驱动（`{key,label,min,max,step,defaultValue,help}`），而非 3 个近乎相同的组件文件。

---

## 六、 官网 16 张卡片：微观套路与高密度混搭

### 6.1 十六张卡片速查

**【官方】** [`app/(app)/(root)/cards/`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards>) 共 16 张业务卡（另有 `index.tsx` 栅格编排与 `skeleton/` 孪生目录）。**注意：这些卡片 import 自 `@/styles/base-rhea/ui/*`，该目录在本地稀疏检出中不存在（`styles/` 下只有 `README.md`），故本文只依据卡片文件自身可核验的组合与类名，不对其底层 UI 实现下断言。**

| 卡片 | 原子组件组合 | 微观套路 | 源码 |
| :--- | :--- | :--- | :--- |
| **account-access** | `card` `field` `input` `item` `button` | 密码 label 行 `flex items-center justify-between` + `Forgot?` 用 `text-xs tracking-wider uppercase`；Footer 用 `Item variant="muted" render={<a/>}` 做危险区入口 | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/account-access.tsx>) |
| **analytics-card** | `card` `badge` `button` | **纯 SVG 迷你面积图**：`viewBox="0 0 100 86"` + `preserveAspectRatio="none"` + `vectorEffect="non-scaling-stroke"` + `text-chart-1`；`Card size="sm"` + `data-[size=sm]:pb-0` | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/analytics-card.tsx>) |
| **claimable-balance** | `card` `badge` `item` `separator` | **金额计算提到模块顶层**（`netRoyalties - processingFee`）+ `formatCurrency` 统一 `tabular-nums`；`CardContent flex flex-1 flex-col justify-end` 让明细贴底 | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/claimable-balance.tsx>) |
| **contribution-history** | `card` `item` `badge` `button` | **纯 div 柱状图**：`flex h-[200px] items-end gap-3` + 每柱 `flex-1` + `style={{height: \`${amount/max*100}%\`}}` + `min-h-2`；柱色用 `data-[index=N]:bg-chart-N` 而非条件 className | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/contribution-history.tsx>) |
| **dividend-income** | `card` `item` `button` | 每行内嵌 4 根季度迷你柱（`hidden h-8 w-24 items-end gap-1 md:flex`），每柱独立归一化；`CardAction` 放 `size="icon-sm"` 关闭按钮 + `aria-label` | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/dividend-income.tsx>) |
| **empty-distribute-track** | `card` `empty` `button` | **最短的完整空态**：`Card > CardContent > Empty p-4 > EmptyMedia variant="icon" + EmptyHeader + EmptyContent` | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/empty-distribute-track.tsx>) |
| **new-milestone** | `card` `field` `input` `button` | 双字段并排：`div.grid.grid-cols-2.gap-3` 内两个 `Field`；Footer 双按钮 `flex-col gap-2` 各 `w-full` | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/new-milestone.tsx>) |
| **notification-settings** | `card` `field` `checkbox` `button` | **`Field orientation="horizontal"` + `FieldContent`** 做勾选项列表；数据驱动 `NOTIFICATIONS` 数组含 `defaultChecked` | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/notification-settings.tsx>) |
| **payments** | `card` `breadcrumb` `dropdown-menu` `item` `button` | **Breadcrumb 中间节点塞 DropdownMenu**（`DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost"/>}`）；每行 `Item render={<a href="#"/>}` 变可点击链接 | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/payments.tsx>) |
| **payout-threshold** | `card` `field` `progress` `select` `textarea` `button` | **Progress 无障碍三件套**：`aria-labelledby` + `aria-valuetext="$2,500 of $10,000"`；数值 `text-2xl font-semibold tabular-nums` 与 label `items-baseline` 对齐 | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/payout-threshold.tsx>) |
| **power-usage** | `card` `separator` | 柱状图 + `Separator` + `grid-cols-2` 双指标；柱 `min-h-2 rounded-t`（只圆顶部） | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/power-usage.tsx>) |
| **qr-connect** | `card` | **纯 SVG 二维码**：`qrCells` 字符串数组 → `viewBox="0 0 21 21"` + `shapeRendering="crispEdges"` + `rounded-xl border bg-white p-4`；`CardHeader text-center` 标题在图下 | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/qr-connect.tsx>) |
| **savings-targets** | `card` `item` `progress` | `Item role="listitem" variant="muted" className="flex-col items-stretch"` + `ItemContent gap-3` + `ItemFooter` 左右对齐；`Progress aria-label` | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/savings-targets.tsx>) |
| **sidebar-nav** | `card` `sidebar` | **`SidebarProvider min-h-0` + `Sidebar collapsible="none" bg-transparent` 塞进 Card**，抽 `SidebarSection` 复用；`xl:col-start-N xl:row-start-N` 精确排位 | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/sidebar-nav.tsx>) |
| **transfer-funds** | `card` `field` `input-group` `item` `select` `separator` `button` | **`InputGroupAddon > InputGroupText` 做货币前缀**（`$`）；`Select items={…}` 传数据数组；费用明细用 `Item` + 三段 `Separator` | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/transfer-funds.tsx>) |
| **ui-elements** | `alert-dialog` `badge` `button` `button-group` `card` `checkbox` `dropdown-menu` `field` `input-group` `radio-group` `switch` `tabs` `textarea` | **单卡塞 14 个原语**；`style-sera:` 变体前缀切换文案；`hidden 4xl:flex` / `flex 4xl:hidden` 做超宽屏渐进增强 | [`src`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/ui-elements.tsx>) |

### 6.2 六条高频微观套路

**① `tabular-nums` 是所有数字的强制约定** —— 出现于 `analytics`（`text-4xl tabular-nums`）、`claimable-balance`（3 处金额）、`payout-threshold`、`savings-targets`、`power-usage`、`transfer-funds`。**任何会变化的数字都必须加**，否则宽度跳变。
**② `data-[index=N]:bg-chart-N` 代替条件 className** —— [`contribution-history.tsx` L46–49](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/contribution-history.tsx>) 的 `<div data-index={index} className="min-h-2 rounded-lg data-[index=0]:bg-chart-1 data-[index=1]:bg-chart-2 …" />` 比三元链更短且天然支持 CSS 变量主题。**这是 `data-*` 作为"样式输入"的正确用法**（区别于 `data-slot` 的"结构契约"）。
**③ 归一化高度公式** —— 所有迷你柱图都是 `height: ${(value / Math.max(...values)) * 100}%`，配外层 `flex items-end` 与 `min-h-2` 兜底（[`contribution-history.tsx` L31、L50](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/contribution-history.tsx>)、[`power-usage.tsx` L25、L41](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/power-usage.tsx>)、[`dividend-income.tsx` L92–94](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/dividend-income.tsx>)）。**不引入 Recharts 就能做出可用迷你图，是自研 `block-kpi-grid` 的首选方案。**
**④ `Item` 三段式** —— `Item variant="muted"` + `ItemMedia variant="icon"` + `ItemContent`（`ItemTitle` + `ItemDescription line-clamp-1`）+ 尾随 `ArrowRight01Icon className="size-4 shrink-0 text-muted-foreground"`。**`shrink-0` 是尾随图标不被压缩的关键**（[`payments.tsx` L100–104](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/payments.tsx>)）。
**⑤ 关闭按钮统一规格** —— `dividend-income` / `payout-threshold` / `transfer-funds` 三张卡的 `CardAction` 内容完全相同：`<Button variant="ghost" size="icon-sm" className="bg-muted" aria-label="Dismiss xxx">`。`ghost` + `bg-muted` 组合出"无边框但有底色"的轻量按钮，`aria-label` 必须写。
**⑥ 骨架孪生目录** —— `cards/skeleton/` 下 16 个同名文件与正式卡一一对应，[`skeleton/analytics-card.tsx`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/skeleton/analytics-card.tsx>) 展示"同结构替换"原则：外框 `Card size="sm"` 与 `data-[size=sm]:pb-0` 完全一致，`CardTitle`/`CardDescription`/`CardAction` 换成 `Skeleton h-5 w-24 rounded-md` 等，SVG 图换成 `Skeleton aspect-[1/0.35]`——**`aspect-[1/0.35]` 与正式卡片 SVG 的 `aspect-[1/0.35]` 完全一致，骨架与实内容零布局位移（CLS=0）**。这是四维准入标准第 4 条"加载骨架态"的最佳实现参考。

### 6.3 `index.tsx` 栅格编排与 `sidebar-nav` 内嵌 Sidebar

**【官方】** [`cards/index.tsx`](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/index.tsx>) L84–117 用 CSS 变量驱动瀑布流：外层 `[--gap:--spacing(8)]` + `gap-(--gap)`（响应式改一处：`lg:[--gap:--spacing(6)]`、`min-[1900px]:[--gap:--spacing(10)]!`）；内层 `grid gap-(--gap) **:data-[slot=card]:w-full min-[1400px]:grid-cols-4! min-[1900px]:grid-cols-5! md:max-w-3xl md:grid-cols-2 lg:max-w-none lg:grid-cols-3 xl:max-w-[1600px] 2xl:max-w-[1900px]`；**每列是独立 `flex flex-col gap-(--gap)`** —— 真正瀑布流靠"多列各自堆叠"而非 CSS `columns`（后者打乱顺序）。`**:data-[slot=card]:w-full` 保证栅格内卡片一律满宽；`min-[1400px]:grid-cols-4!` 用任意像素断点 + `!` 覆盖前面所有列数声明。另有 `CardsSkeletonRails`（L35–78）在 ≥2200px 时于两侧渲染半透明骨架"延伸墙"，用 `[--rail-column:20rem]` + `[--rail-width:calc(var(--rail-column)*2+var(--gap))]` 算宽度、`left-[calc(50%-950px-var(--rail-width)-var(--gap))]` 定位，**纯装饰用 `aria-hidden="true"` + `pointer-events-none` 排除出无障碍树与交互层**。

**【官方】** [`cards/sidebar-nav.tsx` L40–65](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/sidebar-nav.tsx>) 抽出可复用容器，四个必须照抄的点：① `SidebarProvider className="min-h-0"` 抵消 Provider 默认 `min-h-svh`（[`sidebar.tsx` L141](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/sidebar.tsx)），否则卡片被撑到整屏高；② `collapsible="none"`（卡内不需要折叠）；③ `bg-transparent`（去 sidebar 底色，继承 Card 背景）；④ 外层 `Card rounded-3xl py-0 overflow-hidden`（圆角由 Card 给，内部不参与裁剪）。四个 section 用 `xl:col-start-N xl:row-start-N` 显式排位，实现"视觉顺序与 DOM 顺序解耦"。

---

## 七、 可迁移 TSX 骨架（自研 Registry 直接可用）

### 7.1 `block-app-sidebar-shell.tsx`

```tsx
"use client"
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger } from "@/registry/ui/sidebar"
import { Separator } from "@/registry/ui/separator"
import { cn } from "@/registry/lib/utils"

export interface NavItem { title: string; url: string; icon?: React.ReactNode }
export interface AppSidebarShellProps extends React.ComponentProps<typeof SidebarProvider> {
  brand: React.ReactNode; navMain: NavItem[]; navSecondary?: NavItem[]
  footer?: React.ReactNode; header?: React.ReactNode; children: React.ReactNode
  sidebarWidth?: string; headerHeight?: string
}

export function AppSidebarShell({ brand, navMain, navSecondary, footer, header, children, className,
  sidebarWidth = "calc(var(--spacing) * 72)", headerHeight = "calc(var(--spacing) * 12)",
  style, ...props
}: AppSidebarShellProps) {
  const renderItem = (item: NavItem) => (
    <SidebarMenuItem key={item.title}>
      <SidebarMenuButton asChild tooltip={item.title}>
        <a href={item.url}>{item.icon}<span>{item.title}</span></a>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
  return (
    <SidebarProvider className={cn(className)}
      // 必须解构 style 并与宽度变量合并：若把 style 留在 {...props} 里，它排在后面会整段覆盖宽度变量
      style={{ ...style, "--sidebar-width": sidebarWidth, "--header-height": headerHeight } as React.CSSProperties}
      {...props}>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader><SidebarMenu><SidebarMenuItem>
          <SidebarMenuButton asChild className="data-[slot=sidebar-menu-button]:p-1.5!">{brand}</SidebarMenuButton>
        </SidebarMenuItem></SidebarMenu></SidebarHeader>
        <SidebarContent>
          <nav className="flex flex-col gap-2">{navMain.map(renderItem)}</nav>
          {navSecondary && <nav className="mt-auto flex flex-col gap-2">{navSecondary.map(renderItem)}</nav>}
        </SidebarContent>
        {footer && <SidebarFooter>{footer}</SidebarFooter>}
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear">
          <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
            {header}
          </div>
        </header>
        {/* 命名容器层：所有子内容用 @xl/main、@4xl/main 等容器断点 */}
        <div className="@container/main flex flex-1 flex-col gap-2">
          <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
```

### 7.2 `block-kpi-grid.tsx`（双容器 + 归一化迷你柱）

```tsx
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/ui/card"
import { Badge } from "@/registry/ui/badge"
import { cn } from "@/registry/lib/utils"

export interface KpiItem {
  label: string; value: string                      // 已格式化，组件不做货币转换
  delta?: { text: string; trend: "up" | "down"; icon?: React.ReactNode }
  note?: string; trendPoints?: number[]             // 超长 note 被 line-clamp-1 截断
}

export function KpiGrid({ items, className }: { items: KpiItem[]; className?: string }) {
  return (
    <div className={cn(
      "grid grid-cols-1 gap-4 px-4 lg:px-6",
      "*:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card",
      "*:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card",
      "@xl/main:grid-cols-2 @5xl/main:grid-cols-4",          // ① 外层 /main 决定列数
      className)}>
      {items.map((item) => (
        <Card key={item.label} className="@container/card">      {/* ② 内层 /card 决定字号 */}
          <CardHeader>
            <CardDescription>{item.label}</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{item.value}</CardTitle>
            {item.delta && <CardAction><Badge variant="outline">{item.delta.icon}{item.delta.text}</Badge></CardAction>}
          </CardHeader>
          {item.trendPoints && <MiniBars points={item.trendPoints} />}
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="line-clamp-1 flex gap-2 font-medium">{item.note}</div>
            <div className="text-muted-foreground">…</div>
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}

function MiniBars({ points }: { points: number[] }) {
  if (!points.length) return null; const max = Math.max(...points, 1)
  return (
    <div className="flex h-24 w-full items-end gap-2 px-6" role="img" aria-label="Trend">
      {points.map((v, i) => (
        <div key={i} data-index={i} className="min-h-2 flex-1 rounded-t bg-chart-2 data-[index=0]:bg-chart-1"
          style={{ height: `${(v / max) * 100}%` }} />
      ))}
    </div>
  )
}
```

### 7.3 `block-auth-card.tsx`（合并 5 个 login block）

```tsx
import { useId } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/registry/ui/field"
import { Input } from "@/registry/ui/input"
import { Button } from "@/registry/ui/button"
import { cn } from "@/registry/lib/utils"

export interface AuthCardProps {
  title: string; description: string
  variant?: "card" | "bare"                          // "card"=login-01/03；"bare"=login-02/05
  providers?: { label: string; icon: React.ReactNode; onClick?: () => void }[]
  providerPosition?: "top" | "bottom"                // "top"=login-03 社交置顶
  footer?: React.ReactNode; className?: string
}

export function AuthCard({ title, description, variant = "card", providers = [],
  providerPosition = "bottom", footer, className }: AuthCardProps) {
  const emailId = useId(), passwordId = useId()
  const body = (
    <form><FieldGroup>
      {variant !== "card" && (
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-balance text-muted-foreground">{description}</p>
        </div>
      )}
      {providerPosition === "top" && <ProviderBlock providers={providers} />}
      <Field>
        <FieldLabel htmlFor={emailId}>Email</FieldLabel>
        <Input id={emailId} type="email" placeholder="m@example.com" required />
      </Field>
      <Field>
        <div className="flex items-center">
          <FieldLabel htmlFor={passwordId}>Password</FieldLabel>
          <a href="#" className="ml-auto text-sm underline-offset-4 hover:underline">Forgot?</a>
        </div>
        <Input id={passwordId} type="password" required />
      </Field>
      <Field><Button type="submit">Login</Button></Field>
      {providerPosition === "bottom" && (<>
        {/* 放进 Card 时必须让分隔文字块取 card 底色，否则露白 */}
        <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">Or continue with</FieldSeparator>
        <ProviderBlock providers={providers} />
      </>)}
      <FieldDescription className="text-center">Don&apos;t have an account? <a href="#">Sign up</a></FieldDescription>
    </FieldGroup></form>
  )
  if (variant === "bare") return <div className={cn("flex flex-col gap-6", className)}>{body}{footer}</div>
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{body}</CardContent>
      </Card>
      {footer}
    </div>
  )
}

function ProviderBlock({ providers }: { providers: NonNullable<AuthCardProps["providers"]> }) {
  if (!providers.length) return null
  const iconOnly = providers.length > 2                 // >2 个走 icon-only（login-04 风格）
  return (
    <Field className={cn(iconOnly && "grid grid-cols-3 gap-4")}>
      {providers.map((p) => (
        <Button key={p.label} variant="outline" type="button" onClick={p.onClick}>
          {p.icon}{iconOnly ? <span className="sr-only">{p.label}</span> : p.label}
        </Button>
      ))}
    </Field>
  )
}
```

### 7.4 迁移检查清单（对照 `AGENTS.md` 四维准入）

| 检查项 | 通过标准 |
| :--- | :--- |
| 容器响应式 | 复合块外层有 `@container/<语义名>`；内层用 `@<size>/<name>:`；两种形态切换功能等价 |
| Token 纯净 | 无 `#hex` / `rgba()` / 固定色相类；半透明统一 `bg-primary/15` 或 `color-mix` |
| 数字排版 | 所有可变数字带 `tabular-nums` |
| 文本兜底 | 可能超长的标题/描述有 `truncate` 或 `line-clamp-N` |
| 空态 / 骨架 | 有 `Empty` 占位与 `Skeleton` 孪生（骨架与实内容同 `aspect-*`，CLS=0） |
| 无障碍 | icon-only 按钮有 `aria-label`；纯装饰 SVG 有 `role="img"`+`aria-label` 或 `aria-hidden`；`Progress` 有 `aria-labelledby`+`aria-valuetext` |
| 动效预算 | `blocks/dashboard/*` 与 `blocks/agent-ui/*` 禁用 `backgrounds/*` 与文字分割动画（见 `05-motion-guidelines.md`） |
| 数据驱动 | 无内联业务文案常量；文案与列表全部来自类型化 Props 或 `data/*.ts` |

---

## 八、 红线与反例速查

1. **不要把 `@container` 声明写在 `position: fixed` / `display: contents` 元素上** —— 不建立包含块，命名容器失效。
2. **不要用容器查询只藏不补** —— `@4xl/main:hidden` 必须配 `@4xl/main:flex` 的等价控件（正例 [`data-table.tsx` L445/L460](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/dashboard-01/components/data-table.tsx)）。
3. **不要在 `SidebarGroup` 之外写 `group-data-[collapsible=icon]:hidden`** —— 逐项隐藏会留空隙，整组隐藏才干净。
4. **不要给 `SidebarProvider` 内的非全屏容器忘记 `min-h-0`** —— 默认 `min-h-svh` 会把 Card / Dialog 撑到整屏（正例 [`cards/sidebar-nav.tsx` L51](<../../../_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/sidebar-nav.tsx>)）。
5. **不要在 Card 内用 `FieldSeparator` 却忘了 `*:data-[slot=field-separator-content]:bg-card`** —— 分隔文字会露白。
6. **不要用 `transition-all` 做 sidebar 折叠过渡** —— 官方统一 `transition-[width,height]` / `transition-[left,right,width]`。
7. **不要在图标库未确定时直接具名 import** —— 上游用 `IconPlaceholder` 五库并存；自研若锁死一套，须在 Registry 文档写明。
8. **不要在窄屏硬塞复杂工作台** —— `playground` 的 `md:hidden` 静态截图降级是官方认可的诚实做法。
9. **不要把官网 `cards/*` 的 `@/styles/base-rhea/ui/*` 当作可核验来源** —— 该目录不在本地检出内，仅可参考卡片自身的组合与类名。
10. **不要修改 `_references/` 下任何文件** —— 只读隔离是 `AGENTS.md` 第一条红线。
