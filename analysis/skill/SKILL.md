---
name: my-shadcn-agent-ui
description: 自研 Shadcn UI v4 + 多皮肤主题 + 智能体与动效组件库设计规范。在开发智能体工作台、SaaS 后台、营销页面、封装复合区块（Block）或收编第三方组件（如 BoardUI、React Bits）前必须读取本技能，按需查阅 references/ 分册。
---

# 自研 Shadcn v4 智能体组件库主控规范（Progressive Disclosure）

禁止凭旧训练语料猜测组件 API、手搓裸 `div` 表单，或硬编码颜色/视口断点。请按当前任务场景按需读取 `references/` 下的对应精炼分册：

## 一、 分册按需读取路由表

| 当前开发任务 | 必读分册文件 | 核心解决的问题 |
| :--- | :--- | :--- |
| **查官方是否已有现成组件 / 查变体枚举** | [`references/00-catalog-index.md`](./references/00-catalog-index.md) | 65 个原子组件（含 8 个智能体原语 + 9 个粘合剂）、30 个区块、70 个图表的路径与 `cva` 速查 |
| **配颜色 / 调中文字体行高 / 调间距密度** | [`references/01-tokens-and-density.md`](./references/01-tokens-and-density.md) | OKLCH 纯色铁律、8 套官方几何风格对比、中文混排补丁与 WCAG 对比度门禁 |
| **写对话消息 / 思考链 / 工具审批 / 表单列表** | [`references/02-ui-variants-and-slots.md`](./references/02-ui-variants-and-slots.md) | React 19 `ref`、`has-data-[slot=...]` 自适应、`Field/InputGroup/Item/Empty` 及 `Message/Trace/CodeBlock` 组合范式 |
| **搭智能体三栏工作台 / Sidebar / 响应式卡片** | [`references/03-layout-and-blocks.md`](./references/03-layout-and-blocks.md) | 全屏锁高 `h-svh`、`Sidebar 01~16` 选型、`@container/main` + `@container/card` 双容器响应式公式 |
| **写复杂筛选表格 / 图表可视化 / 数据字典** | [`references/04-data-driven-and-charts.md`](./references/04-data-driven-and-charts.md) | Zod + 枚举字典三分离、TanStack Table v9 `tableFeatures`、`ChartConfig` 动态 `--color-*` 绑定 |
| **接入外部动效组件 / 控制页面动效克制** | [`references/05-motion-guidelines.md`](./references/05-motion-guidelines.md) | 零重绘聚光灯、`useTokenRgb` WebGL 取色桥接、`useMotionConfig` 离屏暂停与三大场景动效预算上限 |
| **做科研详情页 / 论文引用胶囊** | [`references/07-research-detail-and-citations.md`](./references/07-research-detail-and-citations.md) | 调研与论文详情的第一版结构，以及行级引用一点就滚到解析稿原文 |
| **做写论文界面** | [`references/08-manuscript-writing-surface.md`](./references/08-manuscript-writing-surface.md) | 故事线、选刊、写作三阶段。写作屏只有左侧章节和中间只读正文 |
| **做 Idea / 实验 / 图表 / 数据集页** | [`references/09-idea-experiment-chart-dataset.md`](./references/09-idea-experiment-chart-dataset.md) | Idea 两个子页签，实验三个子页签，图表和数据集各自一页 |

---

## 二、 全局六条硬核红线（所有代码必须遵守）

1. **优先复用官方 v4 原语，拒绝造重复轮子**：
   - 表单项必须用 `Field`；带前后缀或底部工具栏的输入框必须用 `InputGroup`（如 `align="block-end"`）；列表行用 `Item`；空状态用 `Empty`；
   - 智能体对话用 `Message + Bubble + MessageScroller`；思考过程与步骤树用 `Trace`；终端与代码 Diff 用 `CodeBlock`；工具审批态（`approval-requested`）独立于 `Trace` 之外用 `Item` 呈现。
2. **三皮肤 × 明暗 × 三密度令牌契约**：
   - 严禁硬编码 `#fff`、`#000`、`rgba(...)` 或 `bg-green-500` 等固定色相类；
   - 状态色统一消费语义扩展令牌：`success`、`warning`、`info`、`destructive`（如 `bg-success/15 text-success`）；
   - 动效微光统一优先读取 `var(--glow, var(--primary))`，确保在黑白极简皮肤（`studio` / `mono`）下依然呈现精致品牌光晕；
   - 代码沙盒或终端侧栏容器可直接局部挂载 `data-theme="mono"` 启用零阴影等宽终端皮肤。
3. **命名容器查询（`@container`）替代全局视口断点**：
   - 凡处于可折叠 Sidebar 或 `ResizablePanel` 分屏内的网格与卡片，一律使用 `@container/main`、`@container/card` 与 `@xl/main:grid-cols-2` 等容器断点，禁止死写 `md:grid-cols-4`。
4. **桌面级工作台布局锁高与中文排版**：
   - 智能体主界面外层锁死 `h-svh overflow-hidden`，内部滚动容器必须带 `flex-1 min-h-0`；
   - 对话正文与中文长文遵循最大阅读行宽 `--measure-prose`（`46rem`）与行高 `--leading-prose`（`1.72`），统计与计时数字一律加 `tabular-nums`，中文辅助字号不低于 `text-xs` (`12px`)。
5. **严格单向依赖**：
   - `blocks/* ──▶ motion/* ──▶ ui/* ──▶ themes / hooks / lib`；`ui/*` 零重型动画包依赖，任意两个 `block-*` 互不导入，对外只暴露类型化数据 Props。
6. **动效预算上限**：
   - 智能体工作台与 SaaS 后台**禁用**全屏 WebGL 背景与标题拆字动画；仅允许思考态微指示器（如点阵波浪 + 秒表）、KPI `fx-count-up` 及面板折叠过渡，且必须兼容 `prefers-reduced-motion`。

## 三、改完界面后跑设计系统 lint

在 `registry-web` 执行 `pnpm lint`。这是 `@shadcn/lint`，只检查 class 是否守住组件契约，不替代上面的分册。

- `shadcn/no-restyle` 盯住拥有外观的组件：`Button`、`IconButton`、`Badge`、`TabsTrigger`、`InputGroupButton`、`Item`、`SegmentedControlItem`。报错会给出可用的 variant / size，以及定义所在的 `registry/ui/*.tsx`。调用处可以写布局（margin、width、flex）和 `truncate` / `line-clamp-*`。Popover、Card、Sidebar、DropdownMenu 这类插槽不在此列。
- `shadcn/no-raw-colors` 是错误。禁止 `bg-blue-500` 这类色板类，改用 `app/globals.css` 的语义色（`primary`、`success`、`warning`、`info`、`destructive`、`glow`）。
- `shadcn/no-arbitrary-values` 与 `shadcn/no-unknown-classes` 是警告。任意像素会提示刻度上最接近的类；拼错、因而不会生成 CSS 的类会被点名。
- `registry/ui/**` 内部关闭 `no-restyle`，外观写在组件自己的 `cva` 里。`app/_demos/**` 是画廊，同样不跑 `no-restyle`。
- 当前警告基线是 180，写在 `package.json` 的 `--max-warnings`。修掉一条就把数字调低。不要调高，也不要为了过关去关规则。新的 `no-raw-colors` 会直接失败。
