#!/usr/bin/env node
/**
 * audit-component.mjs — 自研组件库入库准入 CLI 静态门禁检测器
 *
 * 用法：
 *   node .agents/skills/component-ingestor/scripts/audit-component.mjs <file-or-dir...> [--strict] [--json]
 *
 * 八大检测维度：
 *   1. TOKEN-COMPAT    拦截未在 globals.css 注册的私造/上游野生 CSS 变量
 *   2. COLOR-PURITY    拦截硬编码 #hex、rgb/hsl(...) 及固定色相 Tailwind 类 (如 bg-blue-500)
 *   3. RADIUS-SCALE    拦截脱离 --radius 缩放的魔术像素圆角 (如 rounded-[18px])
 *   4. SPACING-GRID    拦截破坏 data-density 动态缩放的死像素间距 (如 p-[13px], gap-[19px])
 *   5. OVERFLOW-WIDTH  预警无 max-w-full 兜底的大尺寸死像素宽度与全局视口网格断点
 *   6. TYPO-CJK        拦截无回退内联字体、预警 <12px 中文墨团字号与缺失 tabular-nums
 *   7. ARCH-DEPS       拦截私有垃圾依赖、跨层反向引用、遗留 forwardRef、缺失 data-slot 与未隔离 fixed
 *   8. MOTION-BUDGET   检查动效降级 (useMotionConfig / motion-reduce) 与高频指针事件同步 setState
 */

import fs from "node:fs"
import path from "node:path"

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, "../../../..")
const GLOBALS_CSS_PATH = path.join(WORKSPACE_ROOT, "registry-web/app/globals.css")

function loadAllowedCssTokens() {
  const allowed = new Set([
    // 标准基础与动态计算前缀白名单由前缀规则额外放行 (--radix-*, --sidebar-*, --chart-*)
    "--radius",
    "--spacing",
    "--layout-gutter",
    "--card-padding",
    "--grid-gap",
    "--measure-prose",
    "--leading-ui",
    "--leading-prose",
    "--leading-heading",
  ])

  if (fs.existsSync(GLOBALS_CSS_PATH)) {
    const css = fs.readFileSync(GLOBALS_CSS_PATH, "utf8")
    for (const m of css.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
      allowed.add(m[1])
    }
  }
  return allowed
}

const ALLOWED_CSS_TOKENS = loadAllowedCssTokens()
const ALLOWED_PREFIXES = ["--radix-", "--tw-"]

/** 将注释替换为空白但保留原始换行符，保证行号 100% 精确 */
function stripCommentsPreserveLines(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/.*$/gm, (match, prefix) => prefix + " ".repeat(match.length - prefix.length))
}

function getLineCol(text, index) {
  const upTo = text.slice(0, index)
  const lines = upTo.split("\n")
  return {
    line: lines.length,
    col: lines[lines.length - 1].length + 1,
  }
}

function walkTargets(inputs) {
  const files = []
  for (const raw of inputs) {
    const abs = path.resolve(raw)
    if (!fs.existsSync(abs)) {
      console.error(`[audit] 路径不存在: ${raw}`)
      process.exit(2)
    }
    const stat = fs.statSync(abs)
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === ".next") continue
        files.push(...walkTargets([path.join(abs, entry.name)]))
      }
    } else if (/\.(tsx|ts|css)$/.test(abs) && !abs.endsWith(".d.ts")) {
      files.push(abs)
    }
  }
  return [...new Set(files)].sort()
}

const HUE_SUGGESTIONS = {
  green: "success (如 bg-success/15 text-success)",
  emerald: "success (如 bg-success/15 text-success)",
  teal: "success 或 info",
  amber: "warning (如 bg-warning/15 text-warning)",
  yellow: "warning (如 bg-warning/15 text-warning)",
  orange: "warning",
  red: "destructive (如 bg-destructive/10 text-destructive)",
  rose: "destructive",
  blue: "info 或 glow (动效微光用 bg-glow/15)",
  sky: "info",
  cyan: "info",
  indigo: "glow 或 primary",
  violet: "glow 或 primary",
  purple: "glow 或 primary",
  fuchsia: "glow",
  pink: "glow",
  zinc: "muted / secondary / border / accent",
  slate: "muted / secondary / border / accent",
  gray: "muted / secondary / border / accent",
  neutral: "muted / secondary / border / accent",
  stone: "muted / secondary / border / accent",
}

function auditFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8")
  const clean = stripCommentsPreserveLines(raw)
  const relPath = path.relative(WORKSPACE_ROOT, filePath).replace(/\\/g, "/")
  const ext = path.extname(filePath)
  const isTsx = ext === ".tsx"
  const isUiLayer = relPath.includes("registry/ui/")
  const isMotionLayer = relPath.includes("registry/motion/")
  const isBlockLayer = relPath.includes("registry/blocks/")
  const isOverlayComponent = /(?:dialog|sheet|drawer|popover|tooltip)\.tsx$/.test(
    relPath
  )
  // Third-party brand marks keep the owner's inks. Those fills are the logo,
  // not theme chrome, so a dark surface must not repaint Gemini's blue or
  // Doubao's three colours into currentColor.
  const isBrandArtwork = relPath === "registry-web/registry/ui/model-providers.ts"

  const issues = []
  const push = (severity, rule, index, matchText, message, fix) => {
    const { line, col } = getLineCol(raw, index)
    issues.push({
      file: relPath,
      line,
      col,
      severity,
      rule,
      snippet: matchText.trim().slice(0, 60),
      message,
      fix,
    })
  }

  // 收集当前文件内自声明的局部 CSS 自定义属性（如 "--fx-x": ..., setProperty("--fx-x", ...), --local-foo:）
  const localDefinedVars = new Set()
  for (const m of clean.matchAll(/["'](--[a-zA-Z0-9_-]+)["']\s*:/g)) {
    localDefinedVars.add(m[1])
  }
  for (const m of clean.matchAll(/setProperty\(\s*["'](--[a-zA-Z0-9_-]+)["']/g)) {
    localDefinedVars.add(m[1])
  }
  if (ext === ".css") {
    for (const m of clean.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
      localDefinedVars.add(m[1])
    }
  }

  // 1. [TOKEN-COMPAT] 检查野生未注册 CSS 变量
  for (const m of clean.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) {
    const varName = m[1]
    const isAllowed =
      ALLOWED_CSS_TOKENS.has(varName) ||
      localDefinedVars.has(varName) ||
      ALLOWED_PREFIXES.some((p) => varName.startsWith(p))
    if (!isAllowed) {
      push(
        "ERROR",
        "TOKEN-COMPAT",
        m.index,
        m[0],
        `使用了未在 globals.css 注册的外部/私造变量 "${varName}"，会导致 Studio/Caffeine/Mono 三皮肤切换失灵`,
        `映射为标准语义令牌（如 var(--foreground)、var(--muted-foreground)、var(--glow)、var(--border)）`
      )
    }
  }

  // 2. [COLOR-PURITY] 硬编码十六进制、rgb/hsl 与固定色相 Tailwind 类
  // Brand artwork is exempt: see isBrandArtwork above.
  if (!isBrandArtwork) for (const m of clean.matchAll(
    /(?<![\w(&#/])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g
  )) {
    // 排除 href="#..." 或 id 锚点字符串（如 `#${item.id}`）
    const before = clean.slice(Math.max(0, m.index - 12), m.index)
    if (/href\s*=\s*["']$|url\($/.test(before)) continue
    push(
      "ERROR",
      "COLOR-PURITY",
      m.index,
      m[0],
      `禁止硬编码十六进制色值 "${m[0]}"`,
      `改用语义 CSS 变量或 color-mix(in oklab, var(--primary) ..., transparent)`
    )
  }

  if (!isBrandArtwork) for (const m of clean.matchAll(/\b(?:rgba?|hsla?)\s*\([^)]+\)/g)) {
    push(
      "ERROR",
      "COLOR-PURITY",
      m.index,
      m[0],
      `禁止硬编码 "${m[0]}" 颜色函数`,
      `改用 bg-primary/15 或 color-mix(in oklab, var(--glow, var(--primary)) 16%, transparent)`
    )
  }

  const hueRegex =
    /\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(\d{2,3})(?:\/\d+)?\b/g
  if (!isBrandArtwork) for (const m of clean.matchAll(hueRegex)) {
    const hue = m[1]
    push(
      "ERROR",
      "COLOR-PURITY",
      m.index,
      m[0],
      `禁止使用固定色相 Tailwind 类 "${m[0]}"`,
      `建议替换为语义令牌：${HUE_SUGGESTIONS[hue] || "primary / muted"}`
    )
  }

  if (!isBrandArtwork) for (const m of clean.matchAll(
    /\b(?:bg|text|border)-(?:white|black)(?:\/\d+)?\b/g
  )) {
    const cls = m[0]
    if (isOverlayComponent && /^bg-black\/\d+$/.test(cls)) continue
    push(
      isOverlayComponent ? "WARN" : "ERROR",
      "COLOR-PURITY",
      m.index,
      cls,
      `避免直接写死黑白类 "${cls}"（破坏亮暗反转与暖咖主题质感）`,
      `文字用 text-foreground / text-primary-foreground，表面用 bg-background / bg-card`
    )
  }

  // 3. [RADIUS-SCALE] 魔术像素圆角拦截 (允许 <=2px 的微像素点阵如 rounded-[1px])
  for (const m of clean.matchAll(
    /\brounded(?:-[trblse]{1,2})?-\[(\d+(?:\.\d+)?)px\]/g
  )) {
    const px = Number.parseFloat(m[1])
    if (px > 2) {
      push(
        "ERROR",
        "RADIUS-SCALE",
        m.index,
        m[0],
        `魔术像素圆角 "${m[0]}" 脱离了主题 --radius 体系（切换 Mono 硬朗皮肤时会穿帮）`,
        `改用跟随主题自动缩放的 rounded-sm / rounded-md / rounded-lg / rounded-xl / rounded-2xl`
      )
    }
  }

  for (const m of clean.matchAll(/borderRadius\s*:\s*["']?\d+/g)) {
    push(
      "ERROR",
      "RADIUS-SCALE",
      m.index,
      m[0],
      `禁止内联写死 borderRadius 像素值`,
      `改用 Tailwind 语义圆角类或 calc(var(--radius) * ...)`
    )
  }

  // 4. [SPACING-GRID] 死像素间距拦截（破坏 data-density 三档动态缩放）
  for (const m of clean.matchAll(
    /\b(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[(-?\d+(?:\.\d+)?)px\]/g
  )) {
    push(
      "ERROR",
      "SPACING-GRID",
      m.index,
      m[0],
      `写死像素间距 "${m[0]}" 会使顶栏“紧凑/标准/舒展”动态密度缩放失效`,
      `换算为 Tailwind 4px 栅格刻度（如 p-3 / gap-2.5）或使用 p-[var(--card-padding)]`
    )
  }

  // 5. [OVERFLOW-WIDTH] 大固定像素宽度与全局视口网格断点预警
  for (const m of clean.matchAll(/\b(?:w|min-w)-\[(\d+)px\]/g)) {
    const px = Number.parseInt(m[1], 10)
    if (px >= 360) {
      push(
        "WARN",
        "OVERFLOW-WIDTH",
        m.index,
        m[0],
        `固定大宽度 "${m[0]}" 在 375px 手机或分屏侧栏内极易横向溢出`,
        `改用 w-full max-w-[${px}px] 配合 @container 容器查询`
      )
    }
  }

  if (isBlockLayer) {
    for (const m of clean.matchAll(/\b(?:sm|md|lg|xl|2xl):grid-cols-\d+\b/g)) {
      push(
        "WARN",
        "CONTAINER-QUERY",
        m.index,
        m[0],
        `复合块内使用了全局视口断点 "${m[0]}"，在分屏面板展开时会误判宽度`,
        `外层声明 @container/main，内层改用 @xl/main:grid-cols-2 等容器断点`
      )
    }
  }

  // 6. [TYPO-CJK] 中文排版字号底线、字体回退与等宽数字
  for (const m of clean.matchAll(/\btext-\[(\d+(?:\.\d+)?)px\]/g)) {
    const px = Number.parseFloat(m[1])
    if (px < 12) {
      push(
        "WARN",
        "TYPO-CJK",
        m.index,
        m[0],
        `超小字号 "${m[0]}" (<12px) 用于中文时易糊成墨团，仅允许纯英文大写徽标或快捷键使用`,
        `含中文的辅助文案请至少使用 text-xs (12px / 0.75rem)`
      )
    }
  }

  for (const m of clean.matchAll(/fontFamily\s*:\s*["']([^"']+)["']/g)) {
    if (!m[1].includes("var(--font-")) {
      push(
        "ERROR",
        "TYPO-CJK",
        m.index,
        m[0],
        `禁止内联写死无中文黑体回退的 fontFamily`,
        `使用 font-sans / font-mono 类或 var(--font-ui-sans)`
      )
    }
  }

  if (
    isTsx &&
    /\.toFixed\(|\.toLocaleString\(/.test(clean) &&
    !/tabular-nums/.test(clean)
  ) {
    push(
      "WARN",
      "TYPO-CJK",
      0,
      "tabular-nums",
      `检测到数值/秒表格式化逻辑，但组件未添加 "tabular-nums" 等宽数字类`,
      `在数值容器 className 中加入 "tabular-nums" 防止数字变化时左右抖动`
    )
  }

  // 7. [ARCH-DEPS] 架构边界、私有依赖、forwardRef 与 data-slot
  const bannedImports = [
    ["@/utils/cx", "改用标准 @/registry/lib/utils 中的 cn"],
    ["template-copy", "移除上游文档站专用的演示复制包装器"],
    ["framer-motion", "如确需物理动画，在 motion/* 层统一使用新版 motion/react"],
    ["_references/", "严禁在运行时代码中直接引用只读参考库 _references/"],
  ]
  for (const [needle, hint] of bannedImports) {
    const idx = clean.indexOf(needle)
    if (idx !== -1) {
      push(
        "ERROR",
        "ARCH-DEPS",
        idx,
        needle,
        `检测到不兼容的上游私有或违规导入 "${needle}"`,
        hint
      )
    }
  }

  if (isUiLayer) {
    for (const m of clean.matchAll(
      /from\s+["'](motion(?:\/[^"']+)?|framer-motion|gsap|ogl|three)["']/g
    )) {
      push(
        "ERROR",
        "ARCH-DEPS",
        m.index,
        m[0],
        `违反单向依赖铁律：registry/ui/* 基础骨架层严禁引入动画/WebGL 运行时 "${m[1]}"`,
        `将该组件移入 registry/motion/* 并以 fx-* 命名注册`
      )
    }
  }

  if (isBlockLayer) {
    for (const m of clean.matchAll(/from\s+["']@\/registry\/blocks\/[^"']+["']/g)) {
      push(
        "ERROR",
        "ARCH-DEPS",
        m.index,
        m[0],
        `违反铁律：Block 之间严禁互相导入 (${m[0]})`,
        `将共享子部件下沉至 registry/ui/* 或 registry/motion/*`
      )
    }
  }

  for (const m of clean.matchAll(/\bforwardRef\s*[<(]/g)) {
    push(
      "ERROR",
      "ARCH-DEPS",
      m.index,
      m[0],
      `检测到已废弃的 React.forwardRef 写法`,
      `升级为 React 19 原生函数参数 ref prop (React.ComponentProps<"div">)`
    )
  }

  if (
    isTsx &&
    (isUiLayer || isMotionLayer || isBlockLayer || !relPath.startsWith("registry-web/app/")) &&
    !/data-slot=/.test(clean)
  ) {
    push(
      "ERROR",
      "ARCH-DEPS",
      0,
      "data-slot",
      `组件缺少根级 data-slot="..." 结构契约标记`,
      `在根元素添加语义化 data-slot（如 data-slot="fx-xxx" 或 data-slot="block-xxx"）`
    )
  }

  if (isTsx && !isOverlayComponent && !relPath.endsWith("sidebar.tsx")) {
    for (const m of clean.matchAll(/\bfixed\b/g)) {
      // 仅匹配 className 字符串附近的 fixed
      const around = clean.slice(Math.max(0, m.index - 40), m.index + 40)
      if (/inset-|top-|left-|bottom-|right-|z-/.test(around)) {
        push(
          "WARN",
          "ARCH-DEPS",
          m.index,
          "fixed",
          `组件使用了 position: fixed，嵌入走廊卡片或分屏面板时可能飞出父容器`,
          `如非全屏模态框，建议改用 absolute 或确保外层容器声明 transform-gpu 建立包含块`
        )
      }
    }
  }

  // 8. [MOTION-BUDGET] 动效无障碍兜底与指针重绘检查
  const hasDynamicLoop =
    /requestAnimationFrame|setInterval|@keyframes/.test(clean) || isMotionLayer
  if (
    isTsx &&
    hasDynamicLoop &&
    !/useMotionConfig|prefers-reduced-motion|motion-reduce:/.test(clean)
  ) {
    push(
      "ERROR",
      "MOTION-BUDGET",
      0,
      "reduced-motion",
      `动效/循环定时器组件未接入 prefers-reduced-motion 无障碍降级`,
      `接入 useMotionConfig() 钩子或添加 motion-reduce:animate-none / motion-reduce:hidden`
    )
  }

  for (const m of clean.matchAll(
    /on(?:Mouse|Pointer)Move\s*=\s*\{([^}]{1,260})\}/g
  )) {
    if (/\bset[A-Z][a-zA-Z0-9_]*\s*\(/.test(m[1])) {
      push(
        "ERROR",
        "MOTION-BUDGET",
        m.index,
        m[0].slice(0, 50),
        `禁止在 onMouseMove/onPointerMove 中直接调用 React setState 触发整树重渲染`,
        `改用 currentTarget.style.setProperty("--fx-x", ...) 直接驱动 CSS 变量`
      )
    }
  }

  return issues
}

// ==================== CLI 入口 ====================
const args = process.argv.slice(2)
const strict = args.includes("--strict")
const jsonMode = args.includes("--json")
const targetArgs = args.filter((a) => !a.startsWith("--"))

if (targetArgs.length === 0) {
  console.error(
    "用法: node .agents/skills/component-ingestor/scripts/audit-component.mjs <file-or-dir...> [--strict] [--json]"
  )
  process.exit(2)
}

const files = walkTargets(targetArgs)
const allIssues = files.flatMap(auditFile)
const errors = allIssues.filter((i) => i.severity === "ERROR")
const warns = allIssues.filter((i) => i.severity === "WARN")

if (jsonMode) {
  console.log(
    JSON.stringify(
      {
        checkedFiles: files.length,
        errorCount: errors.length,
        warnCount: warns.length,
        passed: errors.length === 0,
        issues: allIssues,
      },
      null,
      2
    )
  )
} else {
  console.log(
    `\n🔍 [Component Audit] 共扫描 ${files.length} 个文件 | ❌ ${errors.length} 个 ERROR | ⚠️  ${warns.length} 个 WARN`
  )
  console.log("─".repeat(78))
  if (allIssues.length === 0) {
    console.log("✅ 全部通过四维准入门禁！未发现野生变量、硬编码色值、失控圆角或架构违规。\n")
  } else {
    for (const item of allIssues) {
      const icon = item.severity === "ERROR" ? "❌ ERROR" : "⚠️  WARN "
      console.log(
        `${icon} [${item.rule}] ${item.file}:${item.line}:${item.col}  (${item.snippet})`
      )
      console.log(`   原因: ${item.message}`)
      console.log(`   修复: ${item.fix}\n`)
    }
  }
}

if (strict && errors.length > 0) {
  process.exit(1)
}
