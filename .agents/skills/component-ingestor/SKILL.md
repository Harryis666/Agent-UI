---
name: component-ingestor
description: 外部第三方组件（如 BoardUI、React Bits、Magic UI、Aceternity UI、AI Elements、Prompt-Kit、GitHub 代码片段）收编、清洗、Token 化改造与入库准入专用技能。当用户给出 CLI 命令（如 npx xxx add yyy）、组件链接或源码要求集成、转化、规范化或检测组件兼容性时必须激活本技能。
---

# 组件收编与标准化转化流水线 (`component-ingestor`)

严禁在 `registry-web/` 中直接盲跑未知的第三方 CLI（如 `npx boardui add`），以防篡改 `globals.css`、覆盖 `components.json` 或混入野生变量与私有胶水包。任何外部组件入库前**必须严格走完以下六步流水线并通过 CLI 门禁零 Error 校验**。

---

## Step 0：前置查重与分层定级

1. 先检查 [`registry-web/registry.json`](../../../registry-web/registry.json) 与 [`analysis/reports/00-catalog-index.md`](../../../analysis/reports/00-catalog-index.md)：
   - 若 `shadcn/ui v4` 官方已有完全同质的原语，优先复用或在其之上做薄组合，不重复造轮子；
   - 若属于互补增强（如微动效指示器、高表现力容器、复合业务块），按单向依赖铁律确定落位目录与注册名前缀：
     - 纯无障碍交互骨架（零动画库依赖）➔ `registry-web/registry/ui/<name>.tsx`（原名注册）
     - 表现力与微动效原语 ➔ `registry-web/registry/motion/{text|surfaces|backgrounds}/<name>.tsx`（注册名强制 `fx-<name>`）
     - 场景化数据驱动复合块 ➔ `registry-web/registry/blocks/{agent-ui|dashboard|marketing}/<name>.tsx`（注册名强制 `block-<name>`）

---

## Step 1：防污染隔离拉取与初检扫描

- 若用户提供了兼容 Shadcn Registry 的命令或地址（如 `npx boardui@latest add agent-thinking` 或 `@react-bits/SpotlightCard-TS-TW`），使用隔离拉取器下载到 `_staging/`（脚本会自动触发初检）：
  ```bash
  node .agents/skills/component-ingestor/scripts/fetch-staging.mjs @boardui/agent-thinking
  ```
- 若用户直接贴了源码或本地文件，将其先存入 `_staging/<slug>/<slug>.tsx`，手动执行初检暴露病灶：
  ```bash
  node .agents/skills/component-ingestor/scripts/audit-component.mjs _staging/<slug>
  ```

---

## Step 2：外科手术式标准化改造

对照初检报错与 [`references/token-mapping-cheatsheet.md`](./references/token-mapping-cheatsheet.md) 完成以下改造：

1. **剥离上游私有依赖**：
   - 将 `cx` / `clsx` 自定义包装统一替换为 `import { cn } from "@/registry/lib/utils"`；
   - 删除文档站专用的演示钩子（如 `useTemplateCopy`）；内部引用统一指向 `@/registry/ui/*` 与 `@/registry/hooks/*`。
2. **三皮肤语义 Token 洗礼（零野生变量、零硬编码颜色）**：
   - 消灭所有未在 `globals.css` 注册的野生变量（如 `--color-text-secondary`、`--bui-*`）、`#hex`、`rgba(...)` 与固定色相类（`bg-blue-500`、`text-zinc-400`）；
   - 状态色统一使用 `success / warning / info / destructive`（如 `bg-success/15 text-success`）；
   - **动效光斑/高光色**统一读取 `var(--glow, var(--primary))`（确保在黑白极简皮肤 `Studio` 与 `Mono` 下依然呈现靛蓝/冷银高光，在 `Caffeine` 下呈现暖琥珀光）；
   - 若为 WebGL / Canvas 着色器，必须通过 `useTokenRgb("--glow")` 动态获取 `[0..1, 0..1, 0..1]` 浮点颜色以支持亮暗与多皮肤实时热切换。
3. **圆角、4px 动态 Spacing 与容器响应式对齐**：
   - 将 `rounded-[18px]` 等魔术圆角替换为跟随 `--radius` 缩放的 `rounded-md / rounded-lg / rounded-xl / rounded-2xl`（保证 `Mono` 硬朗皮肤与 `Studio` 圆润皮肤自动同步）；
   - 将 `p-[14px]`、`gap-[18px]` 等死像素间距换算为 Tailwind 4px 栅格刻度（如 `p-3.5`、`gap-4`）或 `p-[var(--card-padding)]`，保证顶栏**“紧凑/标准/舒展”动态密度缩放**完全生效；
   - 复合布局网格优先使用 `@container` 容器查询（如 `@xl/main:grid-cols-2`），避免写死大于 `360px` 的固定宽度撑破分屏窄栏。
4. **中文排版、v4 插槽与动效预算兜底**：
   - 升级 `forwardRef` 为 React 19 原生 `ref` prop，根节点必须添加 `data-slot="<语义名>"`；
   - 秒表、计数、金额、百分比统一添加 `tabular-nums`，中文辅助文案字号不低于 `text-xs` (`12px`)；
   - 所有动效与定时器必须接入 `useMotionConfig`（支持离屏暂停与 `prefers-reduced-motion` 静态回退），指针跟随光效禁止在 `onPointerMove` 内调用 React `setState`；
   - 若组件附带自定义 `@keyframes`，统一归口追加至 `registry-web/app/globals.css` 底部的关键帧专区（加上 `@media (prefers-reduced-motion: reduce)` 降级），并可在组件同目录建 `<name>.meta.json` 声明 `"css"` 字段以便 CLI 分发自动注入。

---

## Step 3：严格 CLI 门禁复检与注册表编译（硬性通关线！）

将改造后的代码写入 `registry-web/registry/...` 目标位置后，**必须依次执行以下 3 条命令且全部零报错通过**：

```bash
# 1. 静态规范门禁（--strict 模式下存在任何 ERROR 将非零退出，必须修到 0 ERROR！）
node .agents/skills/component-ingestor/scripts/audit-component.mjs registry-web/registry/<目标文件路径> --strict

# 2. TypeScript 全量类型校验
pnpm --dir registry-web typecheck

# 3. 自动更新 registry.json 并编译生成 public/r/<name>.json
pnpm --dir registry-web registry:build
```

---

## Step 4：按类型挂载至本地双视图组件走廊

根据组件层级，在 `registry-web/app/_demos/` 中分流挂载（资产总数由 `app/page.tsx` 从 `registry.json` 自动同步）：
- **单一原子或微动效原语（`ui/*`、`motion/*`）**：在 [`registry-web/app/_demos/single-components.demo.tsx`](../../../registry-web/app/_demos/single-components.demo.tsx) 的 `SINGLE_COMPONENT_ITEMS` 中追加 `SingleComponentItem` 条目（上部为干净无套娃的实时交互微舞台，左下角为中文名 + 一句话说明，自动呈现在「**单一组件**」一行四列卡片墙中，并支持点击弹出源码/CLI 抽屉）。
- **复合功能块或多组件组合（`blocks/*`）**：在 [`registry-web/app/_demos/agent-blocks.demo.tsx`](../../../registry-web/app/_demos/agent-blocks.demo.tsx) 的 `COMPOUND_BLOCK_ENTRIES` 中追加 `ShowcaseEntry` 条目（自动呈现在「**组合组件**」全宽三视口 `100% / 560px / 375px` 大展位中，支持验证 `@container` 容器自适应）。
