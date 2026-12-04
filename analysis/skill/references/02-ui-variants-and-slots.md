# 02 — UI 原子层：变体、data-slot 与智能体原语

> 本文只依据本地 `registry/new-york-v4/ui`、`registry/bases/radix/ui` 与 `examples/radix` 源码。**【官方】** 表示可沿链接核验，**【建议】** 表示自研 Registry 的迁移方式，不冒充上游 API。

## 一、React 19 `ref`、Slot 与 `data-slot` 是三件不同的事

### 1.1 `ref` 作为 prop：函数组件不再需要 `forwardRef`

**【官方】** 新版组件直接写 `function Button({ className, ...props }: React.ComponentProps<"button">)`，再把 `...props` 展开到原生节点，见 [`button.tsx` L40–61](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/button.tsx)。React 19 中 `ref` 已经是普通 prop，因此无需 `React.forwardRef`；`ComponentProps<"button">` 同时保留 `ref`、事件与 ARIA 类型。

```tsx
// 【官方模式】React 19；不要为了旧习惯再包一层 forwardRef。
function Primitive({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="primitive" className={cn("base", className)} {...props} />
}
```

**反例**：自研层再写 `forwardRef`，会把 React 19 的 ref-as-prop 与旧类型混用；更糟的是忘记把 `ref` 传给真实 DOM，父级滚动、焦点与测量全部失效。

### 1.2 Slot 是“换宿主”，不是 ref 机制

**【官方】** Button 的 `asChild` 选择 `Slot.Root` 或 `"button"`，见 [`button.tsx` L44–60](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/button.tsx)。它解决的是"Button 的视觉与行为要落到 `<a>` 或其他合法宿主"，而 React 19 `ref` 解决的是"父组件拿到真实节点"。两者可同时存在，但不能互相替代。

```tsx
<Button asChild>
  <a href="/docs">文档</a>
</Button>
```

此时 `data-slot="button"`、`data-variant`、`data-size` 与 `className` 落到链接宿主；浏览器仍得到可导航的 `<a>`，而不是嵌套 `<button><a>`。

### 1.3 `data-slot` 是组件契约，不是调试标记

**【官方】** 官方给每个结构节点稳定命名：`button`、`field-label`、`input-group-addon`、`item-content`、`empty-icon` 等。它承担三项职责：

1. 父组件可在不增加 className 的情况下识别子结构；
2. 样式表可用 `**:data-[slot=...]` 调整后代；
3. 组合组件可用 `has-data-[slot=...]` 改变自身布局。

命名有两点容易踩坑：

- **组件名 ≠ slot 名**。`EmptyMedia` 的 slot 是 `empty-icon`（见 [`empty.tsx` L52](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/empty.tsx)），不是 `empty-media`；按组件名写选择器会落空。
- **slot 可以被有意复用**。`FieldTitle` 与 `FieldLabel` 都输出 `data-slot="field-label"`（见 [`field.tsx` L99、L113](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/field.tsx)），这样标题与标签共享同一套布局规则。

`data-slot` 不应承载业务状态。业务状态继续使用 `data-state`、`data-variant`、`data-size`、`data-align`、`data-icon` 等正交属性。

### 1.4 条件选择器：五个变体，五种方向

**【官方】** 四类条件选择器在本地源码中的真实用例：

| 写法 | 含义 | 本地实例 |
| :--- | :--- | :--- |
| `has-data-[slot=x]` | 当前元素的后代存在 slot | `CardHeader` 的 `has-data-[slot=card-action]:grid-cols-[1fr_auto]` |
| `in-data-[slot=x]` | 当前元素位于某祖先 slot 内 | `Calendar` 的 `in-data-[slot=card-content]:bg-transparent`；Button 的 `in-data-[slot=button-group]:rounded-md` |
| `group-has-data-[slot=x]/name` | 具名父组的后代存在 slot | `CommandItem` 的 `group-has-data-[slot=command-shortcut]/command-item:hidden` |
| `group-data-[<attr>=x]/name` | 具名父组自身处于某属性值 | `MessageFooter` 的 `group-data-[align=end]/message:justify-end` |
| `data-[slot=x]:...` | 当前元素自身是 slot | `Field` 的 `*:data-[slot=field-label]:flex-auto` |

注意最后两行的区别：`group-data-` 读的是**父组自己**的属性，`group-has-data-` 读的是**父组后代**的 slot。前者用于状态对齐，后者用于结构自适应。

以 Field 为例，responsive 方向在 `@md/field-group` 时才切为横排，见 [`field.tsx` L48–62](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/field.tsx)。这不是视口断点，而是 FieldGroup 的命名容器宽度。

### 1.5 优先级与冲突规则

`data-*` 变体只增加条件，不会自动提高业务可读性。迁移时遵守：

```text
组件基础类 < cva variant < data-state 条件 < 具名 group 条件 < 外部 className
```

最后一项不是 CSS 优先级保证，而是 `cn()` 合并后的类顺序约定。若外部类仍被击败，检查是否存在 `!important`、更高 specificity 的 `**:data-*`，或组件把基础类写在 `className` 之后。

## 二、Button：6 种主次变体、8 档尺寸

### 2.1 先纠正一个常见口误

官方当前 Button 不是“8 种 variant”，而是 **6 种 variant + 8 种 size**。完整定义见 [`button.tsx` L6–37](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/button.tsx)。

| variant | 视觉职责 | 使用铁律 |
| :--- | :--- | :--- |
| `default` | 页面唯一主动作 | 同一操作区最多一个 |
| `destructive` | 删除、撤销、危险确认 | 必须配明确后果文案 |
| `outline` | 次要动作、筛选、取消 | 不与 default 抢主视觉 |
| `secondary` | 同一区域第二动作 | 可与 default 并列 |
| `ghost` | 工具栏、图标、重复动作 | 不用于关键提交 |
| `link` | 导航或弱动作 | 不伪装成按钮提交 |

**【官方】** 两个 base 的 variant/size 矩阵完全一致（6 + 8，`defaultVariants` 同为 `variant=default, size=default`），差异在类的落点：`new-york-v4/ui/button.tsx` 写 Tailwind 字面值；`bases/radix/ui/button.tsx` 只写 `cn-button-variant-*` / `cn-button-size-*` 令牌，真类在 [`registry/styles/style-vega.css` L146–203](../../../_references/shadcn-v4/apps/v4/registry/styles/style-vega.css) 等 8 份样式表里。

- radix base 的基础串还多了 `group/button` 与 `select-none`，new-york-v4 没有；
- 样式层带 `in-data-[slot=button-group]:rounded-md`（5 处），只在 CSS 里，`button.tsx` 不可见。

**【官方】** `destructive` 有两套事实：`new-york-v4` 用 `bg-destructive text-white dark:bg-destructive/60`（固定色），同样问题也出现在 [`badge.tsx` L15](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/badge.tsx)；radix base 的样式层已修正为 `bg-destructive/10 text-destructive`（全语义色）。

**【建议】** "零固定色"红线应分层表述：`text-white` 是 **new-york-v4 的问题**，样式层已修掉；遮罩（`bg-black/*`）与滑块（`bg-white`）属于可接受例外，只许留在 overlay / thumb 两类组件，不得扩散。固定色全量普查与例外清单见 01 §2.3，本节不重复。若从 new-york-v4 起步，把 `text-white` 换成语义前景；若直接用 radix base + 样式层则无需再改，但注意 destructive 变成"淡底 + 语义前景"，与"实心红底"视觉不同，验收截图不能混用。

### 2.2 8 档尺寸全表

**【官方】** 下表是 `new-york-v4` 的字面值，与样式层 `cn-button-size-*` 的 padding/圆角都不同（样式层 `default`/`lg` 均为 `px-2.5` 且无 `py-2`；`sm` 的 gap 是 1 而非 1.5；小档位圆角有 `min(var(--radius-md),8px/10px)` 封顶）。四档逐项对照与 8 套风格矩阵由 01 §4.2 统一给出，本表只作组件层落点参考，不要把两套数值混抄。

| size | 高度/宽度 | 横向 padding | 图标规则 | 适用 |
| :--- | :--- | :--- | :--- | :--- |
| `default` | `h-9` | `px-4`，有 SVG 时 `px-3` | 默认 `size-4` | 常规表单 |
| `xs` | `h-6` | `px-2`，有 SVG 时 `px-1.5` | `size-3` | 密集表格、标签操作 |
| `sm` | `h-8` | `px-3`，有 SVG 时 `px-2.5` | 默认 | 工具栏、卡片动作 |
| `lg` | `h-10` | `px-6`，有 SVG 时 `px-4` | 默认 | 营销 CTA |
| `icon` | `size-9` | 无 | 默认 | 常规图标按钮 |
| `icon-xs` | `size-6` | 无 | `size-3` | 代码块复制、关闭 |
| `icon-sm` | `size-8` | 无 | 默认 | Sidebar trigger |
| `icon-lg` | `size-10` | 无 | 默认 | 大型浮层、触控 |

尺寸选择不是"越小越精致"：`xs/icon-xs` 只用于高频且有文字或 `sr-only` 名称的辅助操作；移动端主操作优先 `default` 或 `lg`。

### 2.3 图标存在时的自适应

**【官方】** `new-york-v4` 的图标自适应分两层，位置不同：

```text
cva 基础类：[&_svg:not([class*='size-'])]:size-4
size=default：has-[>svg]:px-3   ← 只属于 default 档，不是基础类
```

含义是：SVG 未显式指定 `size-*` 时给默认尺寸；**仅 `default` 档**在直接子级出现 SVG 时减少 padding。`xs/sm/lg` 各自带自己的 `has-[>svg]:px-*`，`icon-*` 完全不带。

**【官方】** radix base 换了模型：padding 由显式的 `data-icon` 属性驱动（`has-data-[icon=inline-start]:pl-2` / `has-data-[icon=inline-end]:pr-2`），需要调用方在图标上写 `data-icon="inline-start"`。

**【建议】** 迁移时二选一，不要两套并存：跟 `new-york-v4` 就用 `has-[>svg]`；跟 radix base 就统一补 `data-icon`。**陷阱**：把 new-york-v4 调用点切到 `cn-button-*` 而不补 `data-icon`，图标内边距会**静默丢失且不报错**——类名仍在、构建通过，只有视觉回归能发现。

### 2.4 正反例

```tsx
// ✅ 一个主动作、一个次动作；图标按钮有可读名称。
<div className="flex gap-2">
  <Button type="submit">保存更改</Button>
  <Button type="button" variant="outline">取消</Button>
  <Button type="button" variant="ghost" size="icon-sm" aria-label="更多操作">
    <MoreHorizontal />
  </Button>
</div>
```

```tsx
// ❌ 三个 default 争夺主次；图标按钮没有可访问名称；删除没有后果说明。
<div>
  <Button>保存</Button>
  <Button>取消</Button>
  <Button>删除</Button>
  <Button size="icon"><Trash /></Button>
</div>
```

## 三、五个 v4 粘合剂组件

### 3.1 Field：表单语义与响应式方向

**【官方】** [`field.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/field.tsx) 不是"带 label 的 div"，而是字段结构系统。导出包括 `FieldSet/FieldLegend/FieldGroup/Field/FieldContent/FieldLabel/FieldTitle/FieldDescription/FieldError/FieldSeparator`，见 [L213–224](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/field.tsx)。

关键机制：`Field` 用 `role="group"` + `data-orientation`；`FieldGroup` 自带 `@container/field-group`，`responsive` 只在 `@md/field-group` 切横排；`FieldLegend` 有 `legend`/`label` 两种 variant 区分真 `<legend>` 与普通标签；`FieldError` 去重后单错误显示文本、多错误显示列表并用 `role="alert"`；`FieldLabel` 内嵌 Field 时自动变整行纵向；`FieldSeparator` 用 `data-content` 标记是否带文字。

**【官方】** `FieldLabel` 的选中态在样式层存在按 base 分裂的覆盖差异：`bases/radix` 类串是 `cn-field-label`，`bases/aria` 是 `cn-field-label cn-field-label-aria`（见 [radix L101](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/field.tsx)、[aria L101](../../../_references/shadcn-v4/apps/v4/registry/bases/aria/ui/field.tsx)）；样式层 `.cn-field-label` 用 `has-data-checked:`（24 次），`.cn-field-label-aria` 用 `has-data-selected:`（24 次），`has-data-[state=checked]:` 在 8 份样式表里 **0 次**。Radix 的 `data-state` 约定可由同 base `attachment.tsx` L38、`sidebar.tsx` L210 佐证，`new-york-v4/ui/field.tsx` L121 则以内联规则补齐。**证据边界：** Base/Aria 包装层未显式写出选中属性，其命中属于底层包约定推定；ui-sdk 包装层仅透传 `@ui-sdk/react/checkbox`，本地约定未知。

**【建议】** Radix 的静态覆盖缺口已确认；实际是否变色仍需真实 DOM 与视觉回归验证。自研应显式补 `has-data-[state=checked]:`，并对四个 base 分别测试 checkbox/radio 选中态——类名与构建通过都不能证明选择器命中。选择器清单见 01 §2.3。

```tsx
// ✅ label、description、error 共享语义结构。
<FieldGroup>
  <Field>
    <FieldLabel htmlFor="email">邮箱</FieldLabel>
    <Input id="email" aria-describedby="email-help email-error" />
    <FieldDescription id="email-help">用于接收回执。</FieldDescription>
    <FieldError id="email-error" errors={errors.email} />
  </Field>
</FieldGroup>
```

```tsx
// ❌ 视觉上像字段，语义上只有裸 div；错误不播报，id 不关联。
<div className="grid gap-2">
  <span>邮箱</span>
  <Input />
  <span className="text-red-500">格式错误</span>
</div>
```

### 3.2 InputGroup：输入宿主与附加内容

**【官方】** [`input-group.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/input-group.tsx) 的 `InputGroup` 是 `role="group"`，内部可放 `InputGroupInput/Textarea`、`Addon`、`Button`、`Text`。Addon 有四个方向：`inline-start/end` 与 `block-start/end`。

Addon 点击非按钮区域时会聚焦同一组内的 `input`，见 [L44–63](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/input-group.tsx)。这让前缀货币、域名、后缀清除按钮成为真正的一体化控件。

```tsx
// ✅ 一个焦点面，附加内容不抢输入语义。
<InputGroup>
  <InputGroupAddon><Search /></InputGroupAddon>
  <InputGroupInput aria-label="搜索任务" />
  <InputGroupAddon align="inline-end">
    <InputGroupButton size="icon-xs" aria-label="清除"><X /></InputGroupButton>
  </InputGroupAddon>
</InputGroup>
```

```tsx
// ❌ 手拼边框导致 focus ring 断裂；按钮与输入没有 group 关系。
<div className="flex rounded-md border">
  <Search />
  <input />
  <button><X /></button>
</div>
```

### 3.3 ButtonGroup：成组动作而非间距按钮

**【官方】** [`button-group.tsx` L7–37](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/button-group.tsx) 通过 `orientation` 去掉相邻边与圆角，并用 `*:focus-visible:z-10` 避免焦点环被邻居裁掉；`ButtonGroup` 自身是 `role="group"`，`ButtonGroupSeparator` 提供可感知的分隔。

```tsx
// ✅ 工具组有整体边界，分隔线可访问。
<ButtonGroup aria-label="文本格式">
  <Button variant="outline" size="icon-sm" aria-label="粗体"><Bold /></Button>
  <ButtonGroupSeparator />
  <Button variant="outline" size="icon-sm" aria-label="斜体"><Italic /></Button>
</ButtonGroup>
```

```tsx
// ❌ 仅靠 gap，视觉上不是一组，焦点环也可能相互覆盖。
<div className="flex gap-0.5"><Button /><Button /></div>
```

### 3.4 Item：列表行的媒体、内容、动作

**【官方】** [`item.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/item.tsx) 提供 `ItemGroup(role=list)`、`Item(variant default/outline/muted，size default/sm/xs)`、`ItemMedia(default/icon/image)`、`ItemContent/Title/Description/Actions/Header/Footer` 与 `ItemSeparator`。标题默认 `line-clamp-1`，描述默认 `line-clamp-2`；`Item` 支持 `asChild`，可直接换成 `<a>` 做成可点击行。

```tsx
// ✅ 稳定 slot 让样式层可按媒体与动作自适应。
<ItemGroup>
  <Item variant="outline">
    <ItemMedia variant="icon"><FileText /></ItemMedia>
    <ItemContent>
      <ItemTitle>季度报告.pdf</ItemTitle>
      <ItemDescription>2.4 MB · 3 分钟前</ItemDescription>
    </ItemContent>
    <ItemActions><Button size="icon-xs" aria-label="下载"><Download /></Button></ItemActions>
  </Item>
</ItemGroup>
```

```tsx
// ❌ 组件内部写死 flex 组合，其他 Block 无法复用；长文本撑破行。
<div className="flex items-center"><FileText /><div><b>季度报告.pdf</b><p>...</p></div></div>
```

### 3.5 Empty：空态是结构，不是一句文案

**【官方】** [`empty.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/empty.tsx) 导出 `Empty/Header/Media/Title/Description/Content`；`EmptyMedia` 有 `default/icon` 两种变体。根节点负责居中、`min-w-0` 与 `text-balance`，Header/Content 限制 `max-w-sm`。

```tsx
// ✅ 空态说明原因并提供下一步。
<Empty>
  <EmptyHeader>
    <EmptyMedia variant="icon"><Inbox /></EmptyMedia>
    <EmptyTitle>暂无任务</EmptyTitle>
    <EmptyDescription>创建第一个任务后，它会出现在这里。</EmptyDescription>
  </EmptyHeader>
  <EmptyContent><Button>创建任务</Button></EmptyContent>
</Empty>
```

```tsx
// ❌ 只有图标与“暂无数据”，用户不知道为何为空、可以做什么。
<div className="text-center"><Inbox />暂无数据</div>
```

## 四、智能体专属原语

### 4.1 Message 与 Bubble：布局层和内容层分离

**【官方】** [`message.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/message.tsx) 负责整条消息的排列：`MessageGroup`、`Message(align start/end)`、`MessageAvatar`、`MessageContent/Header/Footer`。`align=end` 通过 `flex-row-reverse` 改变整行方向，Footer 再读取 `group-data-[align=end]/message` 决定对齐。

**【官方】** `Message` 自身只输出 `data-slot` 与 `data-align`；`data-role` 是 Block 层自己加的（见 [`tool-chat.tsx` L156](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/preview-03/cards/tool-chat.tsx)），不是原语契约。

**【官方】** [`bubble.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/bubble.tsx) 负责气泡内容，导出 `BubbleGroup/Bubble/BubbleContent/BubbleReactions`；`Bubble` 有 7 种 variant：`default/secondary/muted/tinted/outline/ghost/destructive`，`BubbleReactions` 用 `side(top/bottom)` + `align(start/end)` 定位。

```text
MessageGroup
└─ Message[align]                 ← 原语只给 data-align
   ├─ MessageAvatar
   └─ MessageContent
      ├─ Bubble[variant, align]
      │  └─ BubbleContent
      ├─ Trace
      └─ CodeBlock
```

不要用 `Bubble` 代替 `Message`：前者没有角色、头像、整行反转与 Footer 语义；也不要给每段文本都套 Bubble，工具轨迹与代码应使用各自原语。

### 4.2 Trace：过程可见，但不抢占结果

**【官方】** [`trace.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/trace.tsx) 定义 `Trace/TraceLine/TraceIcon/TraceTitle/TraceDescription/TraceCollapsible*`。`TraceLine` 支持 `running/error/pending`：

- `running` 给标题 shimmer；
- `error` 使用 destructive；
- `pending` 降低透明度；
- `TraceTitle` 自带 `truncate` 与 `motion-reduce:shimmer-none`；
- `TraceDescription` 使用 `tabular-nums`。

**【官方】** `TraceCollapsible` 的类型很严格：只有传 `open` 时才必须同时传 `onOpenChange`，见 [L87–110](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/trace.tsx)。这避免"受控值存在但没有更新入口"的半受控状态。

### 4.3 CodeBlock：复制、滚动与行级差异

**【官方】** [`code-block.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/code-block.tsx) 提供 Header/Title/Actions/CopyButton/Content/Line/Footer；根节点有 `variant(default/destructive)` 与 `size(default/sm)`。核心细节：

- Content 是 `pre[tabIndex=0][dir=ltr]`，键盘可聚焦滚动；
- `wrap` 切换预格式与断词；
- `lineNumbers/startLine` 用 CSS counter 生成行号；
- Line 支持 `default/added/removed/highlighted`；
- 空行保留 `"\n"`，复制选择不会吞掉空白行；
- CopyButton 2 秒后复位，并有 `aria-live="polite"`。

**【建议】** 流式终端输出应只更新新增行，避免每次把整段字符串重新拆行；这也是 05 分册"流式不重排整段消息"的实现基础。

### 4.4 Questionnaire：多步提问是受控原语

**【官方】** [`questionnaire.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/ui/questionnaire.tsx) 基于 `@shadcn/react/questionnaire`，包装 Root/Progress/Item/Title/Description/Choices/Choice/Input/Error/Actions 与 Previous/Skip/Next/Submit。Choice 的真实 input 透明覆盖整行，视觉 indicator 使用 `group-data-checked` 与 `group-data-[type=radio|checkbox]`。

**【建议】** 生产接入必须保留：键盘选择、disabled、invalid、progress、错误播报与提交状态。不要把 Questionnaire 简化成普通 radio group；其价值正是"问题步骤 + 选项 + 导航 + 校验"的完整语义。

## 五、三个组合范式

### 5.1 Tool Approval：审批是提示，不是活动轨迹

**【官方】** [`tool-approval.tsx`](../../../_references/shadcn-v4/apps/v4/examples/radix/tool-approval.tsx) 用 `useChat` 与 `addToolApprovalResponse` 驱动。关键判断在 [L120–164](../../../_references/shadcn-v4/apps/v4/examples/radix/tool-approval.tsx)：`approval-requested` 状态渲染 `Item + Deny/Approve`，并明确放在 `Trace` 外；批准或拒绝后才进入 `TraceLine` 显示 Running/Ran/Denied。

```tsx
// 结构示意，非源码原文：审批在 Trace 之外，批准/拒绝后才落入 TraceLine。
if (part.state === "approval-requested") {
  return <ApprovalItem part={part} onRespond={addToolApprovalResponse} />
}
return <Trace><TraceLine status={running ? "running" : undefined}>…</TraceLine></Trace>
```

**【建议】** 这是安全语义：需要人决策的动作不能被 shimmer 或"正在执行"视觉误导。审批按钮必须使用真实 `part.approval.id`，拒绝后不能触发工具。

### 5.2 Terminal Demo：工具状态与数据流分离

**【官方】** [`terminal-demo.tsx`](../../../_references/shadcn-v4/apps/v4/examples/radix/terminal-demo.tsx) 把 `tool-runCommand` 作为状态骨架，把 `data-terminal` 作为增量输出。`getOutput` 按 `toolCallId` 找数据 part；`CommandRow` 根据 streaming、tool state 与 exit code 计算 running/failed；内容放进可折叠 Trace 与 `CodeBlockContent wrap`。

```text
tool part：命令、状态、exitCode
data part：按 toolCallId 增量 stdout
Trace：过程标题与折叠
CodeBlock：可滚动终端文本
```

**【建议】** 不要把 stdout 塞进 tool output 后每次全量覆盖；那会丢失"工具状态"和"流式数据"两个独立事实源。

### 5.3 Preview 03：原子原语组成完整对话 Block

**【官方】** [`preview-03/index.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/preview-03/index.tsx) 并列展示 Simple/Group/Reasoning/Files 四类聊天（`cards/` 下另有 `sources-chat.tsx`、`tool-chat.tsx` 未被 index 引用）；[`tool-chat.tsx`](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/preview-03/cards/tool-chat.tsx) 组合 Card、MessageScroller、Message、PartText/Reasoning/Tool 与 PromptInput。

完整依赖流：

```text
Card
├─ CardHeader / CardTitle / CardDescription / CardAction
├─ CardContent
│  └─ MessageScrollerProvider
│     └─ MessageScroller
│        ├─ Viewport → Content → Item → Message → MessageContent → Part*
│        └─ MessageScrollerButton
├─ Marker(role=status) + MarkerIcon(Spinner) + MarkerContent
└─ CardFooter
   └─ PromptInput
      └─ FieldGroup → InputGroup → Textarea + Addon(block-end) + Send/Stop
```

**【官方】** `PromptInput` 的发送与停止按钮由 `status` 互斥控制，见 [`prompt-input.tsx` L51–53、L188–221](../../../_references/shadcn-v4/apps/v4/registry/bases/radix/blocks/preview-03/components/prompt-input.tsx)。**【建议】** 这是可复用的 Block 边界：输入、状态、消息列表和 part 渲染各自独立，不在单个组件里写死业务文案。

## 六、自研组合代码骨架

```tsx
// 【建议】registry-web/registry/blocks/agent-ui/tool-trace.tsx
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Message, MessageContent } from "@/components/ui/message"
import { Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace"

export type ToolState = "approval-requested" | "running" | "done" | "denied" | "error"

export function ToolTrace({ state, title, description, children, onApprove, onDeny }: {
  state: ToolState
  title: string
  description?: string
  children?: ReactNode
  onApprove?: () => void
  onDeny?: () => void
}) {
  if (state === "approval-requested") {
    return (
      <Item variant="outline" size="sm">
        <ItemMedia variant="icon"><Terminal /></ItemMedia>
        <ItemContent>
          <ItemTitle>{title}</ItemTitle>
          {description ? <ItemDescription>{description}</ItemDescription> : null}
        </ItemContent>
        <ItemActions>
          <Button variant="outline" size="sm" onClick={onDeny}>拒绝</Button>
          <Button size="sm" onClick={onApprove}>批准</Button>
        </ItemActions>
      </Item>
    )
  }
  return (
    <Message>
      <MessageContent>
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine status={state === "running" ? "running" : state === "error" ? "error" : undefined}>
              <TraceIcon><Terminal /></TraceIcon>
              <TraceTitle>{title}</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>{children}</TraceCollapsibleContent>
        </TraceCollapsible>
      </MessageContent>
    </Message>
  )
}
```

## 七、准入检查清单

- [ ] 函数组件使用 React 19 `ref` prop，没有重复 `forwardRef`；Slot 只用于宿主替换。
- [ ] 每个稳定结构节点有 `data-slot`，业务状态不放进 slot 名称。
- [ ] `has-data`、`in-data`、`group-data` 的祖先/后代关系正确，没有把状态选择器当结构选择器。
- [ ] Button 使用 6 种 variant 与 8 档 size；同一区域只有一个 default，图标按钮有可读名称；图标 padding 只用 `has-[>svg]` 或 `data-icon` 其中一套。
- [ ] destructive 使用语义前景（new-york-v4 的 `text-white` 需替换；样式层已修正）；固定色例外只许留在 overlay / thumb，危险动作有后果说明与确认路径。
- [ ] Field 的 label/description/error 有 id 与 ARIA 关联，错误可播报；响应式方向基于命名容器；Radix 补齐 `has-data-[state=checked]:`，并对四个 base 做真实 DOM 与视觉回归，不以静态类名推断命中。
- [ ] InputGroup 只有一个输入宿主，Addon 聚焦逻辑不抢按钮点击；ButtonGroup 保留焦点层级。
- [ ] Item 的标题/描述具备截断，Empty 同时提供原因与下一步。
- [ ] Message 与 Bubble 分工明确；Trace 的 running/error/pending 状态与真实工具状态一致。
- [ ] CodeBlock 支持键盘滚动、复制反馈、行号/换行/差异行，流式更新不重排整段。
- [ ] Questionnaire 保留原语键盘、disabled、invalid、progress、error 与提交语义。
- [ ] Tool Approval 在 Trace 外展示审批，拒绝不执行；Terminal 的 tool state 与 data stream 分离。
- [ ] Block 只组装 `ui/*` 与 Hooks，不互导、不写死业务文案；所有上游链接可本地打开。
