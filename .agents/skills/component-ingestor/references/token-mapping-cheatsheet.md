# 外部组件转化语义令牌与结构映射速查表

在将外部组件（BoardUI / React Bits / Magic UI / Aceternity / AI Elements 等）转化为自研库标准件时，统一按本表替换野生变量与固定样式。

---

## 一、 颜色与野生 CSS 变量映射表

| 外部常见野生写法 | 自研库标准替代写法 | 适配效果说明 |
| :--- | :--- | :--- |
| `#fff` / `bg-white` / `--color-bg-primary` | `bg-card` 或 `bg-background` | 亮色白/暖羊皮白，暗色自动升阶为深灰/深咖 |
| `#000` / `text-zinc-900` / `--color-text-primary` | `text-foreground` | 自动匹配三套皮肤正文最高可读对比度 |
| `text-zinc-500` / `--color-text-secondary` | `text-muted-foreground` | 标准次级说明色（已通过 WCAG AA 校验） |
| `text-zinc-400` / `--color-text-tertiary` | `text-muted-foreground/75` | 弱辅助提示（如时间戳、次要后缀） |
| `border-zinc-200 dark:border-zinc-800` | `border-border` 或 `border-border/60` | 暗色自动切换通透半透明白边 |
| `bg-blue-500` / `rgba(120,80,255,0.3)` 光晕 | `bg-glow/15` 或 `color-mix(in oklab, var(--glow, var(--primary)) 16%, transparent)` | Studio 靛蓝光 / Caffeine 暖金光 / Mono 冷银光 |
| WebGL / Canvas 着色器 `[r, g, b]` 颜色数组 | `const rgb = useTokenRgb("--glow")` | 实时光栅化解析 OKLCH 并监听多皮肤热切换 |
| `text-green-500` / `bg-emerald-500/10` | `bg-success/15 text-success border-success/30` | 统一成功态令牌 |
| `text-amber-500` / `bg-yellow-500/10` | `bg-warning/15 text-warning border-warning/30` | 统一待审批/警告态令牌 |
| `text-sky-500` / `bg-blue-500/10` (信息提示) | `bg-info/12 text-info border-info/25` | 统一运行/通知态令牌 |
| `text-red-500` / `bg-red-500/10` | `bg-destructive/10 text-destructive` | 统一危险/报错态令牌 |

---

## 二、 圆角、Spacing 与响应式归一化表

| 违规写法 | 标准归一化写法 | 原因 |
| :--- | :--- | :--- |
| `rounded-[6px]` / `rounded-[8px]` | `rounded-md` / `rounded-lg` | 随 `--radius` 在 `0.375rem ~ 0.625rem` 间联动 |
| `rounded-[12px]` / `rounded-[16px]` / `rounded-[20px]` | `rounded-xl` / `rounded-2xl` | 切 `Mono` 皮肤时自动收紧为利落工业倒角 |
| `p-[20px]` / `p-8` (卡片大留白) | `p-[var(--card-padding)]` 或 `p-4` / `p-5` | 随顶栏 `compact / default / comfortable` 动态缩放 |
| `gap-[16px]` (看板/Bento 网格) | `gap-[var(--grid-gap)]` 或 `gap-4` | 随全局密度档位联动 |
| `w-[480px]` (固定宽卡片) | `w-full max-w-[480px]` | 防止 375px 手机或分屏窄栏横向溢出 |
| `md:grid-cols-2 lg:grid-cols-4` (区块内网格) | 外层 `@container/main` + 内层 `@xl/main:grid-cols-2 @5xl/main:grid-cols-4` | 右侧分屏面板展开挤压宽度时自动优雅降列 |
| `text-[10px]` / `text-[11px]` (中文说明) | `text-xs` (`12px`) | 防止 Windows 低分屏下汉字笔画粘连成墨团 |
| `onMouseMove={(e) => setPos({x, y})}` | `e.currentTarget.style.setProperty("--fx-x", ...)` | 消除每帧 60 次 React 组件重渲染 |
