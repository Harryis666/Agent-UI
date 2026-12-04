# 01 — 视觉令牌、8 套风格与高密度排版规范

> 事实来源仅限本地只读源码 [`app/globals.css`](../../../_references/shadcn-v4/apps/v4/app/globals.css)、[`registry/themes.ts`](../../../_references/shadcn-v4/apps/v4/registry/themes.ts)、[`registry/config.ts`](../../../_references/shadcn-v4/apps/v4/registry/config.ts)、[`registry/base-colors.ts`](../../../_references/shadcn-v4/apps/v4/registry/base-colors.ts)、[`registry/fonts.ts`](../../../_references/shadcn-v4/apps/v4/registry/fonts.ts) 与 `registry/styles/style-*.css`。文中 **【官方】** 可由链接直接核验，**【建议】** 是 `registry-web` 的迁移规范，不冒充上游实现。

## 一、先分清三层：主题、风格、运行时映射

很多 AI 生成的主题之所以“颜色对了、气质还是错的”，是因为把 `theme` 与 `style` 当成同一件事。官方实际把它们拆成三层：

| 层 | 负责什么 | 典型资产 | 不负责什么 |
| :--- | :--- | :--- | :--- |
| Theme | 语义色、图表色、亮暗值 | `neutral`、`blue`、`taupe` 等 | 控件高度、圆角细节、字号密度 |
| Base Color | 可作为中性底色的 Theme 子集 | `neutral/stone/zinc/mauve/olive/mist/taupe` | 组件几何形态 |
| Style | 同一语义色上的形状、密度、阴影与动效 | `vega/nova/maia/lyra/mira/luma/rhea/sera` | 品牌主色与明暗色值 |

**【官方】** `THEMES` 共 24 项（`themes.ts` 中 `name` 出现 24 次）；7 个基础色由 [`base-colors.ts`](../../../_references/shadcn-v4/apps/v4/registry/base-colors.ts) 用 `THEMES.filter(...)` 从主题列表中筛出，不是另一套颜色表。8 个风格名定义在 [`styles.tsx`](../../../_references/shadcn-v4/apps/v4/registry/styles.tsx)，4 个组件基座定义在 [`bases.ts`](../../../_references/shadcn-v4/apps/v4/registry/bases.ts)。配置层再把 `base + style + theme + chartColor + font + radius` 组合成设计系统，见 [`config.ts` 的 `designSystemConfigSchema`](../../../_references/shadcn-v4/apps/v4/registry/config.ts)（L92–140）。

```text
DesignSystemConfig
  ├─ base: base | aria | radix | ui-sdk
  ├─ style: 8 套几何/密度预设
  ├─ iconLibrary: 图标库（独立于风格）
  ├─ baseColor: 7 个中性底色（默认 neutral）
  ├─ theme: 24 个语义色主题
  ├─ chartColor: 可选，继承 theme 名，独立覆盖 chart-1..5
  ├─ font / fontHeading: body 与 heading 字体（heading 默认 inherit）
  ├─ radius: default | none | small | medium | large
  └─ menuAccent / menuColor / rtl / pointer / item / template
```

这解释了两个常见现象：

1. 换 `blue` 主题不会自动把按钮改成“蓝色背景”；`blue` 仍需通过 `primary` 等语义令牌参与组件着色。
2. 换 `lyra` 或 `sera` 会显著改变圆角、字号、阴影和控件高度，但不应改变主题的语义色。

### 1.1 主题合并不是覆盖整张表

**【官方】** [`buildRegistryTheme`](../../../_references/shadcn-v4/apps/v4/registry/config.ts)（L843–905）按固定顺序做四步变换：

1. **L853–862**：展开 `baseColor.cssVars` 与 `theme.cssVars`，后者覆盖前者，light/dark 各一份。
2. **L864–874**：若配置了 `chartColor`，仅用它覆盖 `chart-1` 到 `chart-5`，其余令牌不动。
3. **L876–884**：`menuAccent="bold"` 把 `accent` 与 `accent-foreground` 映射到 primary 组合（`sidebar-accent` 的同类映射在源码中已被注释掉）。
4. **L888–893**：`radius` 非 `default` 时，用 `RADII` 的值覆盖 `lightVars.radius`——**只写 light，不写 dark**。

因此迁移主题时不要把“主题对象”理解为一个不可拆的 JSON：

```ts
// 【建议】自研主题构建器保持同样的合并顺序，并补上官方缺失的 dark radius。
const light = { ...baseColor.cssVars?.light, ...theme.cssVars?.light }
const dark = { ...baseColor.cssVars?.dark, ...theme.cssVars?.dark }
for (const index of [1, 2, 3, 4, 5] as const) {
  light[`chart-${index}`] = chartTheme.cssVars?.light?.[`chart-${index}`]
  dark[`chart-${index}`] = chartTheme.cssVars?.dark?.[`chart-${index}`]
}
```

**验收重点**：同一页面允许 `theme=blue`、`chartColor=emerald`；但不允许组件直接读取 `--color-emerald-500` 绕过 `chart-*` 语义层。

## 二、OKLCH 令牌体系：纯色是默认值，不是全部事实

### 2.1 颜色表达方式

**【官方】** 主题的核心颜色使用 `oklch(L C H)`。以下取自 [`themes.ts` 的 neutral 亮色段 L10–27](../../../_references/shadcn-v4/apps/v4/registry/themes.ts)：

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
}
```

`L` 是感知明度，`C` 是彩度，`H` 是色相；相比 HSL，相同 `L` 在不同色相下感知亮度更接近，适合同时维护亮暗主题与对比度。代价是不能凭三个数字心算 sRGB，也不能把 `L` 当作 WCAG 相对亮度。

**【官方】** 同一套语义在两处源码并不完全一致，迁移时必须指明来源：[`globals.css` L111–153](../../../_references/shadcn-v4/apps/v4/app/globals.css) 的亮色 `foreground`/`primary`/`selection` 写成 `oklch(0% 0 0)`（L 用百分比），暗色 `accent` 为 `oklch(0.371 0 0)`；而 `themes.ts` neutral 用 `0.145` / `0.205`，暗色 `accent` 为 `0.269`。两套值不可混抄。

### 2.2 “纯色令牌”与透明度边界

本工作区宪章要求基础 Token 存纯色、半透明只在消费端派生。官方主题的大多数基础值确实是不带 alpha 的 `oklch(...)`；但必须如实记录三个例外：

- 暗色 `border` 为 `oklch(1 0 0 / 10%)`；
- 暗色 `input` 为 `oklch(1 0 0 / 15%)`；
- 暗色 `sidebar-border` 同为 `oklch(1 0 0 / 10%)`。

可分别在 [`themes.ts` 的 neutral 暗色段 L59–73](../../../_references/shadcn-v4/apps/v4/registry/themes.ts) 与 [`globals.css` L155–196](../../../_references/shadcn-v4/apps/v4/app/globals.css) 核验。

**【建议】** 自研 `theme-clean` 与 `theme-vivid` 采用更严格的规则，把“基础色”和“叠加层”彻底分开，避免一个带 alpha 的基础 Token 被二次混色后失去可预测性（这不是否定官方暗色边框）：

| Token 类型 | 允许值 | 透明度处理 |
| :--- | :--- | :--- |
| `background/foreground/card/popover` | 纯色 `oklch(L C H)` | 消费端用 `/80`、`color-mix` |
| `primary/secondary/muted/accent` | 纯色 `oklch(L C H)` | hover 用 `primary/90` |
| `border/input/ring/sidebar-border` | 纯色 `oklch(L C H)` | 暗色边框用 `border/10` 派生 |
| 图表色 `chart-1..5` | 纯色 `oklch(L C H)` | area fill 用 `fillOpacity` |
| 动效光斑 | 不新增基础色 | `color-mix(in oklab, var(--primary) 16%, transparent)` |

### 2.3 语义令牌分组

[`globals.css` L69–108](../../../_references/shadcn-v4/apps/v4/app/globals.css) 将 CSS 变量映射为 Tailwind 颜色工具，可按职责分为七组：

| 组 | Token | 用途 |
| :--- | :--- | :--- |
| 页面 | `background/foreground` | body 与全局正文 |
| 容器 | `card/popover` 及 foreground | 卡片、浮层、菜单 |
| 动作 | `primary/secondary/accent/destructive` | 主次动作、强调、危险动作 |
| 边界 | `border/input/ring` | 边框、输入边界、焦点环 |
| 数据 | `chart-1..5` | 图表系列 |
| 导航 | `sidebar-*`（8 个） | Sidebar 独立语义表面 |
| 内容 | `surface/code/code-highlight/code-number/selection-*` | 官网内容、代码块、选区 |

不要新增 `--blue-button`、`--card-shadow-blue` 这类按组件命名的颜色。组件只能消费语义 Token；若确需品牌色，先提升为 `primary` 或图表 Token，而不是让每个组件拥有私有色板。

**【官方】** 但“组件只用语义色”在官方并不成立，必须如实记录固定色例外——两层都有，且样式层比 `new-york-v4` 更多：

| 层 | 固定色 | 位置 |
| :--- | :--- | :--- |
| `new-york-v4/ui/*.tsx` | `bg-black/50` ×4 | sheet/drawer/dialog/alert-dialog 遮罩 |
| `new-york-v4/ui/*.tsx` | `text-white` ×2 | [`button.tsx`](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/button.tsx) 与 [`badge.tsx`](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/badge.tsx) 的 destructive 变体 |
| `new-york-v4/ui/*.tsx` | `bg-white` ×1 | [`slider.tsx`](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/slider.tsx) 滑块 |
| `styles/style-*.css` | `bg-black/{10,20,30,80}` ×48 | 全部 overlay 遮罩（`cn-*-overlay` 与 `-aria` 变体） |
| `styles/style-*.css` | `bg-white` ×7 | `.cn-slider-thumb`（除 sera 外每套一处） |
| `styles/style-*.css` | `ring-black/10` ×2 | 遮罩描边 |

关键差异：样式层的 `cn-button-variant-destructive` 是**纯语义**的（style-vega 为 `bg-destructive/10 text-destructive`），而 `new-york-v4` 的同名变体仍是 `bg-destructive text-white`。也就是说样式层修掉了 `new-york-v4` 的固定前景色问题。**【建议】** 自研以样式层为准，`text-white` 一律换成 `text-destructive-foreground` 或语义前景；遮罩与滑块的 `bg-black`/`bg-white` 属于可接受的例外，但必须集中在 overlay 与 thumb 两类组件，不得扩散。

**【官方】** 样式层存在三套选择器覆盖差异：`.cn-field-label` 用 `has-data-checked:`（24 处），`.cn-field-label-aria` 用 `has-data-selected:`（24 处），全层 `has-data-[state=checked]:` 为 **0 处**；`bases/radix/ui/field.tsx` L101 只挂 `cn-field-label`，`new-york-v4/ui/field.tsx` L121 则内联 `has-data-[state=checked]:`。Radix 的 `data-state` 约定可由同 base 的 `attachment.tsx` L38、`sidebar.tsx` L210 佐证，因此 **Radix 样式覆盖缺口是本地源码结论**。**证据边界：** Base/Aria 的 Checkbox 包装层未显式写出选中属性，其命中属于底层包约定推定；ui-sdk 仅透传 `@ui-sdk/react/checkbox`，本地未知。**【建议】** 自研补 `has-data-[state=checked]:`，并对四个 base 做真实 DOM 与视觉回归，不把推定写成已验证事实。

**【官方】** 类名跟随组件名、`data-slot` 不跟随：`EmptyMedia`（empty.tsx L45）输出 `data-slot="empty-icon"`（L52）却挂 `cn-empty-media*`；`FieldLabel`（L110）与 `FieldTitle`（L127）都输出 `data-slot="field-label"`，只能靠 `cn-field-label` / `cn-field-title` 区分。**【建议】** 样式层定义组件外观时用稳定的 `cn-*` 类；做结构自适应时仍可使用 `data-slot`，但不得假设 slot 名等于组件名。

### 2.4 亮暗不是简单反相

**【官方】** 以 `themes.ts` neutral 为准，亮暗关系不是 `L -> 1-L`：`background` 1→.145；`card` 1→.205（暗色卡片比页面更亮）；`primary` .205→.922（主按钮在暗色中反转）；`border` .922→`1 0 0 / 10%`（实色变叠加）；`destructive` 从 `oklch(0.577 0.245 27.325)` 变为 `oklch(0.704 0.191 22.216)`，明度、彩度、色相同时改变。所以迁移时必须成对检查 `--token` 与 `--token-foreground`，不能只替换 background——`foreground` 不是“比 background 深一点”的装饰，而是承担 4.5:1 正文对比度的正文色。

## 三、8 套风格差异：同一语义色上的八种几何人格

### 3.1 全局选型矩阵

**【官方】** 前五列数值均从各 `style-*.css` 的 `.cn-button`、`.cn-button-size-default`、`.cn-card`、`.cn-input`、`.cn-dialog-content` 提取；末列“适合场景”是 **【建议】**，不属于上游。

| 风格 | Button default | Card | Input | Dialog | 适合场景（建议） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Vega | `h-9 gap-1.5 px-2.5`，`rounded-md`，`text-sm` | `rounded-xl`，spacing 6，`shadow-xs` | `h-9 rounded-md px-2.5`，`shadow-xs` | `rounded-xl p-6 gap-6` | 通用 SaaS、稳妥后台 |
| Nova | `h-8 gap-1.5 px-2.5`，`rounded-lg`，`text-sm` | `rounded-xl`，spacing 4 | `h-8 rounded-lg px-2.5` | `rounded-xl p-4 gap-4` | 紧凑产品工具 |
| Maia | `h-9 gap-1.5 px-3`，`rounded-4xl`，`text-sm` | `rounded-2xl`，spacing 6 | `h-9 rounded-4xl px-3` | `rounded-4xl p-6 gap-6` | 柔和消费级产品 |
| Lyra | `h-8 gap-1.5 px-2.5`，`rounded-none`，`text-xs` | `rounded-none`，spacing 4，`text-xs/relaxed` | `h-8 rounded-none px-2.5`，`text-xs` | `rounded-none p-4 gap-4` | 高密度专业工具 |
| Mira | `h-7 gap-1 px-2`，`rounded-md`，`text-xs/relaxed` | `rounded-lg`，spacing 4，`text-xs/relaxed` | `h-7 rounded-md px-2`，`md:text-xs/relaxed` | `rounded-xl p-4 gap-4` | 极高密度监控台 |
| Luma | `h-9 gap-1.5 px-3`，`rounded-4xl`，`text-sm` | `rounded-4xl`，spacing 6，`shadow-md` | `h-9 rounded-3xl px-3` | `rounded-4xl p-6 gap-6`，`shadow-xl` | 品牌官网、营销页 |
| Rhea | `h-8 gap-1.5 px-3`，`rounded-2xl`，`text-sm` | `min(--radius-4xl,24px)`，spacing 5，`shadow-sm` | `h-8 rounded-2xl px-2.5` | `min(--radius-4xl,24px) p-6 gap-6`，`shadow-xl` | 现代 AI 产品 |
| Sera | `h-10 gap-1.5 px-6`，`rounded-none`，`text-xs uppercase tracking-widest` | 无圆角工具类，spacing 8，`shadow-sm` | `h-10`，`px-0`，仅 `border-b` | `rounded-none p-6 gap-6`，`shadow-md` | 编辑出版、奢侈品牌 |

源码入口：[Vega](../../../_references/shadcn-v4/apps/v4/registry/styles/style-vega.css)、[Nova](../../../_references/shadcn-v4/apps/v4/registry/styles/style-nova.css)、[Maia](../../../_references/shadcn-v4/apps/v4/registry/styles/style-maia.css)、[Lyra](../../../_references/shadcn-v4/apps/v4/registry/styles/style-lyra.css)、[Mira](../../../_references/shadcn-v4/apps/v4/registry/styles/style-mira.css)、[Luma](../../../_references/shadcn-v4/apps/v4/registry/styles/style-luma.css)、[Rhea](../../../_references/shadcn-v4/apps/v4/registry/styles/style-rhea.css)、[Sera](../../../_references/shadcn-v4/apps/v4/registry/styles/style-sera.css)。

### 3.2 Vega：克制的默认解

**【官方】** Vega 的按钮四档高度是 `h-6 / h-8 / h-9 / h-10`（xs/sm/default/lg），默认 `h-9`、`rounded-md`、`text-sm`（14px）；卡片为 `rounded-xl` 加 `shadow-xs`，输入与按钮同高。`xs`/`sm` 档用 `rounded-[min(var(--radius-md),8px)]` 与 `min(...,10px)` 给圆角加像素上限。按钮普遍用 `has-data-[icon=inline-start/end]` 在图标出现时才收缩内边距——密度不是靠缩小所有控件，而是靠“内容出现时才收缩”。

它适合作为 `theme-clean` 的几何起点，但不应直接复制全部 CSS；自研层仍应把 `cn-*` 类映射成稳定源码类。

### 3.3 Nova 与 Maia：同圆角家族，不同密度

**【官方】** Nova 默认按钮与输入均为 `h-8`，卡片 spacing 为 4；Maia 保持 `h-9`，卡片 spacing 为 6，并把圆角推到 `rounded-4xl`。两者不是简单的“紧凑/宽松”关系：Nova 只降高度、横向 padding 仍是 `px-2.5`（与 Vega 默认相同），Maia 则保留触控面积、只增强圆润感。

**【建议】** 选择判断：桌面端高频工具优先 Nova；面向大众、触控设备占比高时优先 Maia；不要在同一页面混用 Nova 按钮与 Maia 卡片，否则 32px 与 36px 高度会在同一行形成肉眼可见的错位。

### 3.4 Lyra 与 Mira：两种高密度

**【官方】** Lyra 用 `rounded-none`、`text-xs`、`h-8` 表达“专业仪器”气质；Mira 用 `h-7`、`rounded-md`、`gap-1`、`text-xs/relaxed` 进一步压缩，并把按钮内图标降到 `size-3.5`。Mira 的徽标降到 `text-[0.625rem]`（`h-5`、`px-2`），输入默认 `text-sm`、`md:text-xs/relaxed`。

**【建议】** 高密度不等于低可读性，迁移时必须守住三条底线：正文不低于项目规定的最小字号；控件点击热区不随视觉高度无限缩小，触屏至少通过伪元素扩展到 44px；数字列、计时器、金额统一 `tabular-nums`，避免压缩后数字宽度抖动。

### 3.5 Luma 与 Rhea：表现力圆角与像素封顶

**【官方】** Luma 的按钮、卡片、对话框分别使用 `rounded-4xl`、`rounded-4xl`、`rounded-4xl`，卡片 `shadow-md`、对话框 `shadow-xl`。Rhea 按钮用 `rounded-2xl`，卡片与对话框都用 `rounded-[min(var(--radius-4xl),24px)]`。

**【官方】** 像素封顶不是 Rhea 独有：Vega 用 `min(var(--radius-md),8px/10px)`、Nova 用 `min(var(--radius-md),10px/12px)`、Mira 用 `min(var(--radius-md),8px)`，都出现在小尺寸按钮上。Rhea 的特殊之处是它把封顶用在 `radius-4xl` 这一档，且同时覆盖卡片与对话框。

**【建议】** 圆角可以随主题缩放，但必须有像素上限。否则 `--radius` 较大时，卡片与对话框会变成胶囊，破坏内容层级。

### 3.6 Sera：编辑感来自字距与大写

**【官方】** Sera 的按钮四档是 `h-7 / h-9 / h-10 / h-11` 配 `px-3 / px-4 / px-6 / px-8`，是 8 套里唯一上到 `h-11` 的；默认档使用 `text-xs font-semibold uppercase tracking-widest`，内图标 `size-3.5`。卡片不写任何 `rounded-*` 工具类、spacing 为 8；输入 `h-10`、`px-0`，只有 `border-b`。它不是普通“直角主题”，而是把出版物的标题、眉题、规则线语言迁移到控件。

**【建议】** Sera 的风险也最明显：中文没有 uppercase 效果，`tracking-widest` 过度展开会让按钮文案显得松散。因此自研中文主题应把大写与宽字距限定在拉丁标签，并为中文提供独立字距 Token。

## 四、字号、间距与圆角的高精度规律

### 4.1 字号阶梯不是越细越好

**【官方】** 8 套风格的按钮正文集中在 `text-sm`（Vega/Nova/Maia/Luma/Rhea）与 `text-xs` / `text-xs/relaxed`（Lyra/Mira/Sera）。非常规值只有两处：`text-[0.625rem]`（Mira 徽标；Vega 的问卷标记也用它）与 `text-[0.8rem]`（仅 [`style-nova.css` L182](../../../_references/shadcn-v4/apps/v4/registry/styles/style-nova.css) 的 `sm` 档按钮）。

**【建议】** 自研只保留可解释的六档：

| Token | 推荐值 | 用途 |
| :--- | :--- | :--- |
| `text-micro` | `0.625rem/1rem` | 快捷键、角标、代码行号 |
| `text-xs` | `0.75rem/1rem` | Badge、辅助信息、表头 |
| `text-sm` | `0.875rem/1.25rem` | 控件正文、表格、说明 |
| `text-base` | `1rem/1.5rem` | 长文正文、输入正文 |
| `text-lg` | `1.125rem/1.75rem` | 卡片标题、区块标题 |
| `text-xl` | `1.25rem/1.75rem` | 页面标题 |

不要为了“精致”创造 13px、14.5px、15px 等无规律值。视觉层级应该来自字重、颜色、间距与容器，而不是连续微调字号。数字列另需 `tabular-nums`；代码块要关闭连字，避免 `->`、`!==` 被替换——官网已对代码设置 `font-variant-ligatures: none` 与 `font-feature-settings: "liga" 0, "calt" 0`，见 [`globals.css` L339–345](../../../_references/shadcn-v4/apps/v4/app/globals.css)，这两项应下沉到自研 `code-block` 与数据表格，而不是只留在官网页面。

### 4.2 控件高度与横向 padding 的配对

**【官方】** 下表只统计 `registry/styles/style-*.css` 的 `cn-button-size-*`，**不含** `new-york-v4/ui/button.tsx`——两者同名档位的 padding 并不相同（见下）。8 套风格四档尺寸汇总后，高度与内边距的对应关系是：

| 高度 | 出现过的 `px-*` | `gap-*` |
| :--- | :--- | :--- |
| `h-5` | `px-2` | `gap-1` |
| `h-6` | `px-2` / `px-2.5` | `gap-1` |
| `h-7` | `px-2` / `px-2.5` / `px-3` | `gap-1` |
| `h-8` | `px-2` / `px-2.5` / `px-3` | `gap-1` / `gap-1.5` |
| `h-9` | `px-2.5` / `px-3` / `px-4` | `gap-1.5` |
| `h-10` | `px-2.5` / `px-4` / `px-6` | `gap-1.5` |
| `h-11` | `px-8` | `gap-1.5` |

两条可复用的规律：`gap` 在 `h-8` 及以下多为 `1`、`h-9` 及以上统一 `1.5`；padding 是否随高度增长取决于风格——Vega 从 `h-8` 到 `h-10` 一直是 `px-2.5`，而 Maia/Luma/Rhea/Sera 逐档加宽。图标存在时 `has-data-[icon=...]` 会把单侧内边距再减少 0.5–2rem（如 Sera `px-6 → pl-4`）。

**【官方】** 样式层与 `new-york-v4` 的同名档位对照（高度一致，padding 与圆角分歧）：

| 档位 | `style-vega.css` | [`new-york-v4/ui/button.tsx`](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/button.tsx) |
| :--- | :--- | :--- |
| `xs` | `h-6 gap-1 rounded-[min(--radius-md,8px)] px-2 text-xs` | `h-6 gap-1 rounded-md px-2 text-xs` |
| `sm` | `h-8 gap-1 rounded-[min(--radius-md,10px)] px-2.5` | `h-8 gap-1.5 rounded-md px-3` |
| `default` | `h-9 gap-1.5 px-2.5` | `h-9 px-4 py-2` |
| `lg` | `h-10 gap-1.5 px-2.5` | `h-10 rounded-md px-6` |

图标内边距是两套不兼容的模型：样式层用 `has-data-[icon=inline-start]:pl-*` / `has-data-[icon=inline-end]:pr-*`，**要求调用方显式写 `data-icon` 属性**；`new-york-v4` 用 `has-[>svg]:px-*` 自动探测。**【建议】** 把 `new-york-v4` 调用点迁到 `cn-button-*` 时必须补 `data-icon`，否则图标内边距会静默丢失。

**【官方】** 样式层还有 `in-data-[slot=button-group]:rounded-md`（Vega 中出现 5 次），即 Button 在 ButtonGroup 内收圆角；该行为只存在于 CSS，`button.tsx` 里看不到。

**【建议】** 迁移组件时应把高度、padding、gap 作为一组设计，而不是单独覆盖 `h-*`。

### 4.3 间距步进

**【官方】** 官方 CSS 使用 `--spacing(n)` 与 Tailwind 0.25rem 基准。卡片 spacing 实际出现 `3 / 4 / 5 / 6 / 8` 五档（`[--card-spacing:--spacing(n)]`）；全量 `gap-*` 中 `gap-2`（401 次）、`gap-1`（169）、`gap-1.5`（138）、`gap-2.5`（79）、`gap-4`（62）、`gap-3`（59）为主，但 `gap-0.5`、`gap-3.5`、`gap-5`、`gap-7`、`gap-10` 都有真实使用。

**【建议】** 自研 Block 以 `1 / 1.5 / 2 / 3 / 4 / 6 / 8` 为主步进；`2.5`、`3.5`、`5`、`7`、`10` 必须在组件文档里写明语义（例如 Rhea 卡片 spacing 5 是刻意的中间档），否则回到相邻档位，避免 AI 随机产生“差不多”的间距。

### 4.4 圆角缩放公式与档位

[`globals.css` L62–68](../../../_references/shadcn-v4/apps/v4/app/globals.css) 定义：

```css
--radius-sm: calc(var(--radius) * 0.6);
--radius-md: calc(var(--radius) * 0.8);
--radius-lg: var(--radius);
--radius-xl: calc(var(--radius) * 1.4);
--radius-2xl: calc(var(--radius) * 1.8);
--radius-3xl: calc(var(--radius) * 2.2);
--radius-4xl: calc(var(--radius) * 2.6);
```

**【官方】** [`RADII`](../../../_references/shadcn-v4/apps/v4/registry/config.ts)（L80–86）共五档：`default`（空值）、`none`（`0`）、`small`（`0.45rem`）、`medium`（`0.625rem`）、`large`（`0.875rem`）。schema 的 `radius` 默认是 `"default"`，即**不做覆盖**；此时生效值来自主题自带的 `radius`（`themes.ts` neutral 为 `0.625rem`），兜底常量是 `DEFAULT_RADIUS_VALUE = "0.625rem"`（L16，用于 L912）。因此默认 `radius-4xl = 0.625rem × 2.6 = 1.625rem`，Rhea 再用 `min(...,24px)` 封顶。

**【建议】** 自研主题应同时提供像素上限，并补齐官方缺失的 dark 侧 radius：

```css
:root {
  --radius: 0.625rem;
  --radius-max: 1.5rem;
}
@theme inline {
  --radius-4xl: min(calc(var(--radius) * 2.6), var(--radius-max));
}
```

## 五、中文排版补丁模板

### 5.1 官方事实与中文缺口

**【官方】** 字体由 [`registry/fonts.ts`](../../../_references/shadcn-v4/apps/v4/registry/fonts.ts) 生成 `registry:font` 项：body 档的 CSS 变量取 `definition.registryVariable`，heading 档固定为 `--font-heading`，两者是独立列表。官网只在 `body` 设置 `font-synthesis-weight:none` 与 `text-rendering:optimizeLegibility`，见 [`globals.css` L213–217](../../../_references/shadcn-v4/apps/v4/app/globals.css)。这些规则对拉丁字体有效，但不足以处理中文的标点挤压、换行和行高。

### 5.2 可直接迁移的 CSS

**【建议】** 写入 `registry-web/app/globals.css`，放在主题变量之后、`@layer base` 之内或紧随其后的自有层：

```css
:root {
  --font-sans-cn: "Inter", "Noto Sans SC", "PingFang SC", "Microsoft YaHei",
    "Source Han Sans SC", system-ui, sans-serif;
  --font-heading-cn: "Inter", "Noto Sans SC", "PingFang SC", "Microsoft YaHei",
    system-ui, sans-serif;
  --leading-body-cn: 1.75;
  --leading-compact-cn: 1.5;
  --tracking-cjk-title: 0.01em;
}

@theme inline {
  --font-sans: var(--font-sans-cn);
  --font-heading: var(--font-heading-cn);
}

:lang(zh-CN) body,
body:lang(zh-CN) {
  font-family: var(--font-sans-cn);
  line-height: var(--leading-body-cn);
  line-break: strict;
  overflow-wrap: anywhere;
  text-rendering: optimizeLegibility;
}

:lang(zh-CN) :where(h1, h2, h3, h4) {
  line-height: 1.3;
  letter-spacing: var(--tracking-cjk-title);
}

:lang(zh-CN) :where(button, input, textarea, select) {
  line-height: var(--leading-compact-cn);
}

:lang(zh-CN) :where(code, kbd, pre) {
  font-family: var(--font-mono);
  line-break: normal;
  overflow-wrap: normal;
}

:lang(zh-CN) :where(td, th, [data-numeric]) {
  font-variant-numeric: tabular-nums;
}
```

不要改成全局 `letter-spacing`：中文正文通常不需要拉丁 UI 那种正字距，Sera 的 `tracking-widest` 更不适合直接覆盖中文。标题只给 `0.01em` 的轻微展开，正文保持 0，可避免“松散而廉价”的观感。

### 5.3 中文验收样张

每个主题至少用以下文本验收，而不是只看英文 Lorem：

```text
标题：智能体工作台：从问题到可验证结论
正文：系统会在执行命令前请求确认；拒绝后保留原始状态，不会自动重试。
混排：React 19、OKLCH、WebGL、4.5:1、¥12,480.50、2026-12-04
长词：supercalifragilisticexpialidocious与连续中文长句的换行测试
标点：“引号”、（括号）、《书名号》、——、……；：，。！？
```

必须检查：窄屏不出现单字孤行、代码不错误断词、数字列不抖动、按钮文字不溢出、200% 字号仍可操作。

## 六、tweakcn 选型到 WCAG 验收流程

### 6.1 选型不是复制 JSON

**【建议】** tweakcn 适合用来探索主题，但在进入 `registry-web/registry/themes/*.json` 前必须经过六道门：**导出**（保存 light/dark 全部语义 Token 与来源版本）→ **归一化**（基础色改成不带 alpha 的 `oklch(L C H)`，透明度移到消费端）→ **完整性**（检查所有 foreground 配对、sidebar、chart-1..5、radius）→ **对照**（与官方 8 套风格分别组合，确认主题没有偷偷绑定某套几何 CSS）→ **可访问性**（自动计算对比度，再做真实页面人工检查）→ **冻结**（记录 commit、导出时间、修改项与截图，生成可复现的主题 JSON）。

### 6.2 必测语义配对

| 前景 | 背景 | 最低比值 |
| :--- | :--- | :---: |
| `foreground` | `background` | 4.5:1 |
| `card-foreground` | `card` | 4.5:1 |
| `popover-foreground` | `popover` | 4.5:1 |
| `primary-foreground` | `primary` | 4.5:1 |
| `secondary-foreground` | `secondary` | 4.5:1 |
| `muted-foreground` | `background/card` | 4.5:1 |
| `accent-foreground` | `accent` | 4.5:1 |
| `sidebar-foreground` | `sidebar` | 4.5:1 |
| `ring` | 相邻背景 | 3:1 |
| 图表系列 | 图表背景 | 3:1，且不能只靠颜色区分 |

大号文字可按 WCAG 使用 3:1，但 UI 控件标签、表格正文和错误信息不要套用大字例外。

### 6.3 浏览器内解析与对比度脚本

OKLCH 不应手写转换成 sRGB。验收脚本让浏览器解析真实计算值，再用 WCAG 相对亮度公式计算：

```ts
type Rgb = [number, number, number]

function parseCssColor(value: string): Rgb | null {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context || !CSS.supports("color", value)) return null
  context.clearRect(0, 0, 1, 1)
  context.fillStyle = value
  context.fillRect(0, 0, 1, 1)
  const pixel = context.getImageData(0, 0, 1, 1).data
  return pixel[3] === 0 ? null : [pixel[0] / 255, pixel[1] / 255, pixel[2] / 255]
}

function luminance([r, g, b]: Rgb) {
  const linear = [r, g, b].map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

export function contrast(foreground: Rgb, background: Rgb) {
  const a = luminance(foreground)
  const b = luminance(background)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export function auditPair(fg: string, bg: string, root = document.documentElement) {
  const style = getComputedStyle(root)
  const f = parseCssColor(style.getPropertyValue(fg).trim())
  const b = parseCssColor(style.getPropertyValue(bg).trim())
  return f && b ? contrast(f, b) : null
}
```

脚本要分别在 `.dark` 与默认根节点执行，并等待主题切换完成后再读取；不能直接解析源码字符串，因为变量可能引用其他 Token 或 Tailwind 颜色。

### 6.4 抽样矩阵

自动测试至少覆盖 2 个主题 × 2 个明暗模式 × 10 个语义配对。再用真实页面补齐：Button 的六种 variant、Input 的 placeholder/disabled/invalid/focus ring、Badge、Table header、Sidebar active item、Tooltip/Dialog/Drawer/Popover、图表的 5 个系列与 Tooltip、官网首屏渐变上的正文与按钮。

自动比值通过仍不代表可读：还要检查色盲模拟、200% 缩放、低亮度屏幕与图片背景。

### 6.5 失败后的修复顺序

```text
先改 foreground/background 配对
  → 再改 muted/border 的明度
  → 再改 accent/ring 的彩度
  → 最后才改 primary 品牌色
```

不要为了让某个 Badge 通过而降低全局正文对比度。若品牌色在亮色背景上不足 4.5:1，应为该状态提供深色 foreground 或改变背景，而不是把正文颜色整体提亮。

## 七、两个自研主题的密度基线

### 7.1 `theme-clean`

面向 SaaS 后台与智能体工作台：几何参考 Vega/Nova，按钮 `h-8/h-9`、圆角 `md/lg`；卡片 spacing 4–6，页面主间距 6；控件正文与表格正文 `text-sm`，辅助信息 `text-xs`；阴影只用于浮层，卡片优先边框或 `ring-1`；图表使用 5 个可区分的语义色，不引入渐变背景。

### 7.2 `theme-vivid`

面向产品官网与营销着陆页：几何参考 Rhea/Luma，但最大圆角封顶 24px；允许 `shadow-md/shadow-xl` 与更大区块间距；标题可使用 heading 字体，正文仍保持 4.5:1；背景动效只能通过 `color-mix` 从语义 Token 派生；不改变 `ui/*` 的无障碍焦点环与键盘行为。

## 八、落地检查清单

- [ ] 主题、基础色、风格三层没有混为一个 JSON；`chartColor` 可独立覆盖图表色。
- [ ] 24 个主题与 7 个基础色的来源、数量和合并顺序已核验，未虚构不存在的 Token。
- [ ] 基础色全部是纯 `oklch(L C H)`；透明度只在消费端派生，暗色 border/input/sidebar-border 的官方例外已明确记录。
- [ ] 固定色例外（`bg-black/*` 遮罩、`bg-white` 滑块、`text-white`）已收敛到 overlay 与 thumb 两类组件，未扩散到其他组件。
- [ ] 所有语义 Token 都有 light/dark 值与对应 foreground，七个分组完整。
- [ ] 8 套风格的按钮、卡片、输入、对话框参数来自真实 CSS，没有把风格名称当颜色主题。
- [ ] 字号、控件高度、padding、gap、圆角遵循成组规律；最大圆角有像素上限，dark 侧 radius 已补齐。
- [ ] 数字使用 `tabular-nums`，代码关闭连字；中文与拉丁混排单独验收。
- [ ] 中文补丁覆盖字体栈、行高、严格换行、标题字距、代码例外与 200% 缩放。
- [ ] tweakcn 导出经过归一化、完整性、组合、对比度、真实页面与冻结六道门。
- [ ] 亮暗两套均完成 10 个语义配对自动检测，并覆盖按钮、输入、浮层、表格、图表与官网背景。
- [ ] `theme-clean` 与 `theme-vivid` 只改变语义与密度，不把业务文案或固定色相写进组件。
- [ ] 所有源码链接可从 `analysis/reports` 相对路径打开，`_references/` 未被修改或纳入运行时依赖。
