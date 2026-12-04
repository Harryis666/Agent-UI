# 05 — 动效融合、Token 化改造与动效预算生产规范

> 适用范围：`registry-web/registry/motion/**`、其 Hooks 与组合 Blocks。本文是建议实现，不冒充 shadcn/ui 或 React Bits 官方源码；所有目标路径均指自研工程。

## 一、事实边界与架构红线

本次只读核验确认：[`registry/directory.json`](../../../_references/shadcn-v4/apps/v4/registry/directory.json) 收录 `@react-bits`，端点模板为 `https://reactbits.dev/r/{name}.json`；本地 `_references/react-bits/` **不存在**，因此下文组件名均为待核验的**选型规范**，不是本地扫描结果，也未断言远端当前内容。复制前必须核对端点、版本、许可证与源码，禁止把候选名写成“已扫描组件”。

结构、Token 和注册表依据为本地 [`card.tsx`](../../../_references/shadcn-v4/apps/v4/registry/new-york-v4/ui/card.tsx)、[`registry.json`](../../../_references/shadcn-v4/apps/v4/registry.json)、[`registry/config.ts`](../../../_references/shadcn-v4/apps/v4/registry/config.ts) 与 [`lib/registry.ts`](../../../_references/shadcn-v4/apps/v4/lib/registry.ts)。`data-slot` 与原生 `ref` 对齐官方结构；OKLCH 基础色由主题提供，光效只混色，不复制主题色值。

```text
blocks/* ──▶ motion/* ──▶ ui/* ──▶ themes / hooks / lib
                   └────▶ hooks / lib
```

- `ui/*` 永远不得导入 `motion`、`gsap`、`ogl`、`three`；普通 CSS 状态过渡不属于重型动效依赖。
- `motion/*` 可包裹 `ui/*`，不得让 `ui/*` 反向感知动效；Block 之间不得互导，共享能力下沉到 Hook 或 `motion/*`。
- 注册名只能是 `fx-*`、基础 UI 标准名、`theme-*`、`block-*`；例如 `fx-spotlight-card`，不得另起 `motion-card`。
- 每个入库件同时过四维：Token 纯净、v4 结构与容器响应式、性能与无障碍兜底、边界状态完备；重型背景另过懒加载门禁。
- 动效只增强表达，不承载唯一信息；删除动效后，内容、焦点、操作、加载/空/错误状态仍完整。

## 二、外部动效分层收编清单（选型规范）

下表是收编顺序而非扫描清单。优先级 P0 表示先做，P1 表示有场景再做；同名候选只保留一个自研实现，禁止把多个上游原样堆进 Registry。

| 分层 | 上游候选（安装前核验真实名称与实现） | 自研注册名 | 决策与改造重点 |
| :--- | :--- | :--- | :--- |
| text | React Bits `SplitText` / Motion Primitives 文本效果 | `fx-split-text` | P1；仅 Marketing，SSR 输出完整文本，拆分 span 必须 `aria-hidden` |
| text | React Bits `BlurText` / Magic UI 同类文字显现 | `fx-blur-text` | P1；禁用逐字无限循环，reduced-motion 直接显示全文 |
| text | React Bits `CountUp` / Magic UI `NumberTicker` | `fx-count-up` | P0；Dashboard 可用，格式化与动画分离，屏幕阅读器读最终值 |
| text | 纯 CSS 高光文字候选 | `fx-shiny-text` | P1；不用 JS 循环，禁止高对比闪烁与持续自动扫光 |
| surfaces | React Bits `SpotlightCard` / Magic UI 光斑卡片 | `fx-spotlight-card` | P0；采用本文模板，只改 CSS 变量，不在 pointermove 中 setState |
| surfaces | React Bits `StarBorder` / Magic UI `BorderBeam` | `fx-star-border` | P1；只动装饰层，保留 `focus-visible` 环，同屏最多一个流动边框 |
| surfaces | React Bits `TiltedCard` 等倾斜候选 | `fx-tilt-card` | P1；最大倾角 4°，触屏/键盘/减弱动态时关闭，不透视缩放正文 |
| surfaces | React Bits `Magnet` 等吸附候选 | `fx-magnet` | P2 默认暂缓；不得移动点击热区，不得用于表单和主要导航 |
| backgrounds | React Bits `Aurora` / Magic UI 同类背景 | `fx-aurora-bg` | P0；WebGL 独立 chunk、Token 取色、静态回退、离屏暂停 |
| backgrounds | React Bits `Particles` / Magic UI `Particles` | `fx-particles-bg` | P1；粒子数按面积与质量档限额，禁止每粒子一个 React 节点 |
| backgrounds | React Bits `Silk` 等着色器候选 | `fx-silk-bg` | P2 暂缓；与 Aurora 不共存，必须证明品牌收益大于 GPU 成本 |
| backgrounds | 任何 Shader、Three.js、OGL 组合候选 | 不直接入库 | 先完成上下文丢失、资源释放、DPR/帧率降级，再分配独立 `fx-*` 名 |

收编执行顺序：锁定上游提交与许可证 → 在临时分支运行原组件 → 记录 npm/Registry 依赖和渲染语义 → 删硬编码颜色与演示文案 → 接 Hooks → 补静态/空/错误态 → 做亮暗与减弱动态测试 → 最后登记 `registry.json`。严禁从 `_references/` 建立运行时 import 或 Tailwind 扫描路径。

## 三、标准化改造模板：`fx-spotlight-card`

建议目标：`registry-web/registry/motion/surfaces/spotlight-card.tsx`。示例无动画 npm 包；`use-motion-config` 负责统一降级，装饰层用 `color-mix` 从 `--primary` 混色，`--fx-spotlight-strength` 可由亮/暗主题覆盖。

```tsx
"use client"

import type { ComponentProps, PointerEvent as ReactPointerEvent } from "react"
import { cn } from "@/lib/utils"
import { useMotionConfig } from "@/hooks/use-motion-config"

export function SpotlightCard({
  className,
  children,
  onPointerMove,
  ref: forwardedRef,
  ...props
}: ComponentProps<"div">) {
  const { ref, reducedMotion } = useMotionConfig<HTMLDivElement>(forwardedRef)

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    onPointerMove?.(event)
    if (event.defaultPrevented || reducedMotion || event.pointerType === "touch") return
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty("--fx-x", `${event.clientX - box.left}px`)
    event.currentTarget.style.setProperty("--fx-y", `${event.clientY - box.top}px`)
  }

  return (
    <div
      {...props}
      ref={ref}
      data-slot="fx-spotlight-card"
      onPointerMove={handlePointerMove}
      className={cn("group relative isolate overflow-hidden rounded-xl border bg-card text-card-foreground", className)}
    >
      <div
        aria-hidden="true"
        data-slot="fx-spotlight-card-glow"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:hidden"
        style={{ background: "radial-gradient(circle at var(--fx-x, 50%) var(--fx-y, 50%), color-mix(in oklab, var(--glow, var(--primary)) var(--fx-spotlight-strength, 16%), transparent 68%))" }}
      />
      <div data-slot="fx-spotlight-card-content" className="relative z-10">{children}</div>
    </div>
  )
}
```

生产约束：卡片不得包裹出嵌套交互元素；`children` 保持语义 DOM。光斑不是焦点指示器，原有 `focus-visible:ring-*` 不得移除。长内容由 Block 的 `line-clamp`/`truncate` 处理；空/加载态由 `Empty`/`Skeleton` 处理，不靠光效遮掩。主题只改变 Token，不写 `.dark` 专属固定色。

## 四、`use-token-rgb`：OKLCH 实时归一化为 WebGL RGB

建议目标：`registry-web/registry/hooks/use-token-rgb.ts`。Canvas 的 2D 栅格化让浏览器完成 OKLCH 到 sRGB 的解析与色域映射；返回 `[r,g,b]` 均为 `0..1`。输入必须是完整 CSS 颜色 Token（如 `--primary: oklch(...)`），不支持旧式裸三通道。SSR 返回 `null`，调用方保持静态帧。

```tsx
"use client"

import { useEffect, useState } from "react"

export type Rgb = [number, number, number]

export function useTokenRgb(token: string): Rgb | null {
  const [rgb, setRgb] = useState<Rgb | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext("2d", { willReadFrequently: true })
    if (!context) return
    let frame = 0

    function readColor() {
      frame = 0
      const name = token.startsWith("--") ? token : `--${token}`
      const value = getComputedStyle(root).getPropertyValue(name).trim()
      if (!value || !CSS.supports("color", value)) return
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = value
      context.fillRect(0, 0, 1, 1)
      const pixel = context.getImageData(0, 0, 1, 1).data
      if (pixel[3] === 0) return // Canvas 未接受该颜色时不把透明黑送入 shader。
      const next: Rgb = [pixel[0] / 255, pixel[1] / 255, pixel[2] / 255]
      setRgb(previous => previous?.every((channel, i) => channel === next[i]) ? previous : next)
    }

    function scheduleRead() {
      if (!frame) frame = requestAnimationFrame(readColor)
    }

    // attributes:true 同时覆盖 html 的 class/style/data-theme 及其他属性变化。
    const observer = new MutationObserver(scheduleRead)
    observer.observe(root, { attributes: true })
    const scheme = window.matchMedia("(prefers-color-scheme: dark)")
    scheme.addEventListener("change", scheduleRead)
    scheduleRead()
    return () => {
      observer.disconnect()
      scheme.removeEventListener("change", scheduleRead)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [token])

  return rgb
}
```

Shader 仅在值非空且 `allowWebGL` 时更新 uniform；不得将 OKLCH 的三个数直接当 RGB。浏览器不支持 Canvas 2D 或颜色解析失败时保留静态 fallback。监听只作用于 `<html>` 属性并合帧，避免全局 DOM 子树观察；卸载后不得再触发状态更新。

## 五、`use-motion-config`：统一可见性、减弱动态与硬件降级

建议目标：`registry-web/registry/hooks/use-motion-config.ts`。`ref` 是 React 19 可透传的 callback ref；`shouldAnimate` 控制 CSS/rAF，`allowWebGL` 额外排除低档设备与省流模式。初始值偏保守，确保 SSR/首次水合输出静态内容。

```tsx
"use client"

import { useCallback, useEffect, useState, type Ref, type RefCallback } from "react"

type Quality = "low" | "medium" | "high"
type NavigatorHints = Navigator & {
  deviceMemory?: number
  connection?: {
    saveData?: boolean
    addEventListener?: (type: "change", listener: () => void) => void
    removeEventListener?: (type: "change", listener: () => void) => void
  }
}

export interface MotionState<T extends Element> {
  ref: RefCallback<T>
  reducedMotion: boolean
  isIntersecting: boolean
  isDocumentVisible: boolean
  shouldAnimate: boolean
  allowWebGL: boolean
  quality: Quality
  saveData: boolean
  fps: 15 | 30 | 60
  dprCap: 1 | 1.5 | 2
}

export function useMotionConfig<T extends Element>(externalRef?: Ref<T>): MotionState<T> {
  const [node, setNode] = useState<T | null>(null)
  const [reducedMotion, setReducedMotion] = useState(true)
  const [isIntersecting, setIntersecting] = useState(false)
  const [isDocumentVisible, setDocumentVisible] = useState(true)
  const [quality, setQuality] = useState<Quality>("low")
  const [saveData, setSaveData] = useState(false)
  const ref = useCallback<RefCallback<T>>(value => {
    setNode(value)
    if (typeof externalRef === "function") externalRef(value)
    else if (externalRef) externalRef.current = value
  }, [externalRef])

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    const coarse = window.matchMedia("(pointer: coarse)")
    const nav = navigator as NavigatorHints
    function syncEnvironment() {
      const cores = nav.hardwareConcurrency || 4
      const memory = nav.deviceMemory ?? 8
      setReducedMotion(reduced.matches)
      setSaveData(Boolean(nav.connection?.saveData))
      setQuality(cores <= 2 || memory <= 2 ? "low" : coarse.matches || cores <= 4 || memory <= 4 ? "medium" : "high")
    }
    syncEnvironment()
    reduced.addEventListener("change", syncEnvironment)
    coarse.addEventListener("change", syncEnvironment)
    nav.connection?.addEventListener?.("change", syncEnvironment)
    return () => {
      reduced.removeEventListener("change", syncEnvironment)
      coarse.removeEventListener("change", syncEnvironment)
      nav.connection?.removeEventListener?.("change", syncEnvironment)
    }
  }, [])

  useEffect(() => {
    if (!node) return
    if (!("IntersectionObserver" in window)) { setIntersecting(true); return }
    const observer = new IntersectionObserver(([entry]) => setIntersecting(entry.isIntersecting), {
      rootMargin: "160px 0px", threshold: 0.01,
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])

  useEffect(() => {
    const syncVisibility = () => setDocumentVisible(document.visibilityState === "visible")
    syncVisibility()
    document.addEventListener("visibilitychange", syncVisibility)
    return () => document.removeEventListener("visibilitychange", syncVisibility)
  }, [])

  const shouldAnimate = !reducedMotion && isIntersecting && isDocumentVisible
  const fps = quality === "high" ? 60 : quality === "medium" ? 30 : 15
  const dprCap = quality === "high" ? 2 : quality === "medium" ? 1.5 : 1
  return {
    ref, reducedMotion, isIntersecting, isDocumentVisible, shouldAnimate, quality, saveData, fps, dprCap,
    allowWebGL: shouldAnimate && quality !== "low" && !saveData,
  }
}
```

并发建议由页面级 scheduler 执行：全页仅一个连续背景 rAF；短动画按优先级排队，低档设备只保留状态反馈，中档最多 4 个同时短动画，高档最多 8 个。`fps` 是上限而非必须跑满；无状态变化应停帧。硬件提示只是启发式，不得用于身份识别或持久化指纹。

## 六、Next.js WebGL 懒加载包装器

建议目标：`registry-web/registry/motion/backgrounds/aurora-bg.tsx`；真正实现放在同目录 `aurora-canvas.tsx`。`ssr:false` 必须位于 `"use client"` 边界；只有接近视口且允许 WebGL 时才渲染动态组件，从而延后执行 import。加载、静态、失败三种回退占同一容器，避免 CLS。

```tsx
"use client"

import dynamic from "next/dynamic"
import { Component, type ErrorInfo, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useMotionConfig } from "@/hooks/use-motion-config"

function AuroraFallback({ state }: { state: "static" | "loading" | "error" }) {
  return <div aria-hidden="true" data-slot="fx-aurora-fallback" data-state={state}
    className="absolute inset-0"
    style={{ background: "radial-gradient(ellipse at 50% 0%, color-mix(in oklab, var(--glow, var(--primary)) 14%, transparent), transparent 70%)" }} />
}

const AuroraCanvas = dynamic(
  () => import("./aurora-canvas").then(module => module.AuroraCanvas),
  { ssr: false, loading: () => <AuroraFallback state="loading" /> },
)

class FxBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; onError?: (error: Error) => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, _info: ErrorInfo) { this.props.onError?.(error) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export function AuroraBackground({ className, onError }: {
  className?: string
  onError?: (error: Error) => void
}) {
  const { ref, allowWebGL } = useMotionConfig<HTMLDivElement>()
  return (
    <div ref={ref} data-slot="fx-aurora-bg" className={cn("relative overflow-hidden", className)}>
      <FxBoundary fallback={<AuroraFallback state="error" />} onError={onError}>
        {allowWebGL ? <AuroraCanvas /> : <AuroraFallback state="static" />}
      </FxBoundary>
    </div>
  )
}
```

`aurora-canvas.tsx` 的强制契约：调用 `useTokenRgb("--primary")` 设置 uniform；按 `fps` 限帧、`dprCap` 限制 backing store；`ResizeObserver` 合帧调整尺寸；暂停时取消 rAF，卸载时断开 observer、释放 geometry/program/texture/renderer 并移除 canvas；监听 `webglcontextlost` 且阻止默认行为后展示 fallback，不无限重建上下文。背景 `aria-hidden`，不得截获指针事件。

## 七、`registry.json` 串联配置

以下是从 `registry-web/registry.json` 根目录解析的**建议片段**。字段与本地上游 [`registry.json`](../../../_references/shadcn-v4/apps/v4/registry.json) 和 `registryItemSchema` 的使用方式一致；[`lib/registry.ts`](../../../_references/shadcn-v4/apps/v4/lib/registry.ts) 证明 `target` 可控制安装路径。若不写 `target`，`registry:ui` 默认安装到 `components/ui`，会破坏本项目的 `motion/*` 分层。

```json
{
  "$schema": "https://ui.shadcn.com/schema/registry.json",
  "name": "custom-shadcn-motion",
  "homepage": "https://registry.example.internal",
  "items": [
    {
      "name": "use-token-rgb",
      "type": "registry:hook",
      "files": [{ "path": "registry/hooks/use-token-rgb.ts", "type": "registry:hook", "target": "hooks/use-token-rgb.ts" }]
    },
    {
      "name": "use-motion-config",
      "type": "registry:hook",
      "files": [{ "path": "registry/hooks/use-motion-config.ts", "type": "registry:hook", "target": "hooks/use-motion-config.ts" }]
    },
    {
      "name": "fx-spotlight-card",
      "type": "registry:ui",
      "registryDependencies": ["utils", "use-motion-config"],
      "files": [{ "path": "registry/motion/surfaces/spotlight-card.tsx", "type": "registry:ui", "target": "components/motion/surfaces/spotlight-card.tsx" }]
    },
    {
      "name": "fx-aurora-bg",
      "type": "registry:ui",
      "dependencies": ["ogl"],
      "registryDependencies": ["use-token-rgb", "use-motion-config"],
      "files": [
        { "path": "registry/motion/backgrounds/aurora-bg.tsx", "type": "registry:ui", "target": "components/motion/backgrounds/aurora-bg.tsx" },
        { "path": "registry/motion/backgrounds/aurora-canvas.tsx", "type": "registry:ui", "target": "components/motion/backgrounds/aurora-canvas.tsx" }
      ]
    },
    {
      "name": "theme-clean",
      "type": "registry:theme",
      "cssVars": {
        "light": { "--fx-spotlight-strength": "16%", "--fx-duration-fast": "120ms" },
        "dark": { "--fx-spotlight-strength": "24%", "--fx-duration-fast": "120ms" }
      }
    }
  ]
}
```

`dependencies` 只列 npm 包并锁版本；`registryDependencies` 串联同源资产，跨源才用完整 URL；`files` 同时声明源路径、类型与目标路径。`cssVars` 只能使用 schema 的 `theme`/`light`/`dark` 分组，不自创 `root`。基础色仍由主题资产唯一拥有，`fx-*` 不重复声明 `--primary`。构建后检查 `public/r/*.json`，再于干净沙盒 CLI 安装，确认 Hooks 先于组件可用且无路径扁平化。

## 八、三大场景量化动效预算矩阵

| 指标（同一视口，除非另注） | Marketing | Dashboard | Agent UI |
| :--- | :--- | :--- | :--- |
| 环境背景 / WebGL context（全页） | 1 / 1 | 0 / 0 | 0 / 0 |
| 分割/模糊文字动效 | 1 处，只播放一次 | 0 | 0 |
| KPI 数值滚动 | ≤2 个，≤600ms | ≤4 个，≤400ms | ≤2 个，≤300ms |
| 同时表面微交互 | ≤4 个 | ≤2 个 | ≤2 个 |
| 同时短动画（高/中/低档） | 8 / 4 / 1 | 4 / 2 / 1 | 4 / 2 / 1 |
| 连续 JS rAF | 1 个背景循环 | 0；仅数值更新时临时 1 个 | 0；光标用 CSS |
| 帧率与 DPR 上限 | 60fps / 2；移动 30fps / 1.5 | 30fps / 1.5 | 30fps / 1.5 |
| 交互反馈时长 | 120–240ms | 100–180ms | 100–160ms |
| 首屏动效初始 JS（gzip） | 文字+表面 ≤12KB；WebGL 异步 ≤45KB | ≤8KB | ≤8KB |
| 动效导致 CLS / INP | ≤0.02 / ≤200ms | ≤0.01 / ≤200ms | ≤0.01 / ≤200ms |
| 降低动态/省流 | 全部静态/禁 WebGL | 最终值直出/禁 WebGL | 状态直出/禁 WebGL |

预算是上限不是配额：没有表达收益就不加。Dashboard 与 Agent UI 禁止 Shader、逐字标题和磁吸；流式输出只更新新增文本，不反复重排整段消息。任何场景每秒闪烁不得超过 3 次；连续环境运动不得遮挡正文或降低对比度。

## 九、性能、无障碍与验收测试

- **渲染性能**：连续动画只改 `transform`/`opacity` 或 GPU uniform；禁止动画化 `width/top/box-shadow`，禁止 pointermove 触发 React 渲染。离开视口、页面隐藏和卸载都取消 rAF。
- **资源性能**：WebGL chunk 不出现在 Dashboard/Agent 初始包；路由往返 20 次后 canvas、监听器、GPU 资源数量回落；禁止多个背景各自建立 render loop。
- **无障碍**：正文对比度 ≥4.5:1，大字与焦点指示 ≥3:1；键盘可完成全部操作；屏幕阅读器读完整标题/最终数值，不读装饰 span；减弱动态下无隐藏正文。
- **Hook 单测**：模拟 `matchMedia`、IO、`visibilityState`、核数/内存/省流；验证状态组合、ref 转发与全部清理。真实浏览器中将 OKLCH Token 从亮色改为暗色并修改 `html.class/style/data-theme`，断言 RGB 在 `0..1` 且发生更新。
- **Playwright**：覆盖 light/dark、`reducedMotion:"reduce"`、触屏、离线/动态 import 失败、WebGL context lost、滚动离屏和后台标签；断言无 hydration error、静态 fallback 不空白、同尺寸不位移。
- **性能追踪**：4× CPU 降速移动档录制首屏与交互，动画帧 p95 ≤34ms、桌面 p95 ≤20ms；不得出现动效导致的 >50ms 长任务，LCP ≤2.5s。
- **视觉与语义回归**：亮/暗/减弱动态各存截图；覆盖 200% 文本缩放、长文案、空/加载/错误态；axe 无严重问题，焦点顺序与 DOM 顺序一致。
- **分发验收**：运行 `pnpm registry:build`，从 `playground` 干净安装每个 `fx-*`；扫描依赖图确保 `registry/ui/**` 无动效包，并验证卸载后无 console 错误。

## 十、入库门禁清单（全部满足才可合并）

- [ ] 来源、版本、许可证和收编分层已记录；未把选型候选伪称本地扫描结果，未修改或运行时引用 `_references/`。
- [ ] 依赖符合 `blocks → motion → ui → themes/hooks/lib`；Block 不互导，`ui/*` 无 `motion/gsap/ogl/three`，注册名符合 `fx-*` 等约定。
- [ ] 无硬编码十六进制、固定色相类或自造 `rgba` 光色；亮/暗主题仅消费语义 Token，混色使用 `color-mix`。
- [ ] React 19 `ref`、`data-slot`、容器响应式和 `tabular-nums`（数值场景）齐备；长文、空、加载、错误状态均有静态语义 UI。
- [ ] `prefers-reduced-motion`、视口暂停、后台暂停、清理监听完整；WebGL 具备 `ssr:false`、静态/加载/失败回退、DPR/帧率/硬件降级及上下文释放。
- [ ] 三场景数量、时长、rAF、bundle、CLS/INP 均在预算内；无 >3 次/秒闪烁，键盘、读屏与对比度验收通过。
- [ ] Registry 的 `files/target/dependencies/registryDependencies/cssVars` 经 schema 与构建验证；沙盒 CLI 安装、预览、卸载重进和性能测试全部通过。
