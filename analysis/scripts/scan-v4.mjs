import fs from "node:fs"
import path from "node:path"

const WORKSPACE_ROOT = process.cwd()
const V4_ROOT = path.join(WORKSPACE_ROOT, "_references/shadcn-v4/apps/v4")
const OUT_FILE = path.join(WORKSPACE_ROOT, "analysis/reports/00-catalog-index.md")

function rel(absPath) {
  return path.relative(WORKSPACE_ROOT, absPath).replace(/\\/g, "/")
}

function readSafe(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : ""
}

function listFiles(dirPath, extFilter = null) {
  if (!fs.existsSync(dirPath)) return []
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((e) => e.isFile() && (!extFilter || extFilter.some((ext) => e.name.endsWith(ext))))
    .map((e) => path.join(dirPath, e.name))
    .sort((a, b) => path.basename(a).localeCompare(path.basename(b)))
}

function walkFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return []
  const results = []
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name)
    if (entry.isDirectory()) {
      results.push(...walkFiles(full))
    } else {
      results.push(full)
    }
  }
  return results.sort((a, b) => a.localeCompare(b))
}

/** 提取 export { A, B } 或 export function A */
function parseExports(code) {
  const exported = new Set()
  const blockRegex = /export\s*\{([^}]+)\}/g
  let m
  while ((m = blockRegex.exec(code)) !== null) {
    const items = m[1]
      .split(",")
      .map((s) => s.replace(/\btype\s+/g, "").trim())
      .filter(Boolean)
      .map((s) => {
        const parts = s.split(/\s+as\s+/)
        return (parts[1] || parts[0]).trim()
      })
    for (const item of items) {
      if (item && !item.startsWith("//")) exported.add(item)
    }
  }
  const fnRegex = /export\s+(?:default\s+)?function\s+([A-Za-z0-9_]+)/g
  while ((m = fnRegex.exec(code)) !== null) {
    exported.add(m[1])
  }
  const constRegex = /export\s+const\s+([A-Za-z0-9_]+)/g
  while ((m = constRegex.exec(code)) !== null) {
    exported.add(m[1])
  }
  return [...exported]
}

/** 提取 data-slot="..." */
function parseDataSlots(code) {
  const slots = new Set()
  const regex = /data-slot=["']([^"']+)["']/g
  let m
  while ((m = regex.exec(code)) !== null) {
    slots.add(m[1])
  }
  return [...slots]
}

/** 提取 cva variants 维度和枚举键 */
function parseCvaVariants(code) {
  const results = []
  const cvaIdx = code.indexOf("variants:")
  if (cvaIdx === -1) return results

  const variantsRegex = /variants\s*:\s*\{/g
  let m
  const seenKeys = new Map()

  while ((m = variantsRegex.exec(code)) !== null) {
    let pos = m.index + m[0].length
    let depth = 1
    let block = ""
    while (pos < code.length && depth > 0) {
      const ch = code[pos]
      if (ch === "{") depth++
      else if (ch === "}") depth--
      if (depth > 0) block += ch
      pos++
    }
    // 解析一级键 (如 variant, size, orientation) 及其内部二级键
    let p = 0
    while (p < block.length) {
      const keyMatch = /^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\s*:\s*\{/.exec(
        block.slice(p)
      )
      if (!keyMatch) {
        p++
        continue
      }
      const dimName = keyMatch[1] || keyMatch[2] || keyMatch[3]
      p += keyMatch[0].length
      let subDepth = 1
      let subBlock = ""
      while (p < block.length && subDepth > 0) {
        const ch = block[p]
        if (ch === "{") subDepth++
        else if (ch === "}") subDepth--
        if (subDepth > 0) subBlock += ch
        p++
      }
      const options = []
      const optRegex = /(?:^|\n)\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\s*:/g
      let om
      while ((om = optRegex.exec(subBlock)) !== null) {
        const opt = om[1] || om[2] || om[3]
        if (opt) options.push(opt)
      }
      if (options.length > 0) {
        const prev = seenKeys.get(dimName) || new Set()
        options.forEach((o) => prev.add(o))
        seenKeys.set(dimName, prev)
      }
    }
  }

  for (const [dim, opts] of seenKeys.entries()) {
    results.push(`${dim}: ${[...opts].join(" / ")}`)
  }
  return results
}

/** 提取某个卡片/示例文件引用了哪些 UI 组件 */
function parseImportedUiComponents(code) {
  const comps = new Set()
  const regex = /from\s+["']@\/(?:registry\/[^"']+\/ui|styles\/[^"']+\/ui)\/([^"']+)["']/g
  let m
  while ((m = regex.exec(code)) !== null) {
    comps.add(m[1])
  }
  return [...comps].sort()
}

/** 解析 _registry.ts 中的 blocks 元数据 */
function parseBlocksRegistryTs(filePath) {
  const code = readSafe(filePath)
  const items = []
  // 匹配顶层对象块
  const objStarts = []
  let depth = 0
  let inArray = false
  let start = -1

  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    if (!inArray && ch === "[") {
      // 找到 items 数组起点 (= [)
      const before = code.slice(Math.max(0, i - 30), i)
      if (/=\s*$/.test(before)) {
        inArray = true
        depth = 1
        continue
      }
    }
    if (inArray) {
      if (ch === "{") {
        if (depth === 1) start = i
        depth++
      } else if (ch === "}") {
        depth--
        if (depth === 1 && start !== -1) {
          objStarts.push(code.slice(start, i + 1))
          start = -1
        }
      } else if (ch === "[") {
        depth++
      } else if (ch === "]") {
        depth--
        if (depth === 0) break
      }
    }
  }

  for (const chunk of objStarts) {
    const name = /name:\s*["']([^"']+)["']/.exec(chunk)?.[1]
    if (!name) continue
    const title = /title:\s*["']([^"']+)["']/.exec(chunk)?.[1] || name
    const description = /description:\s*["']([^"']+)["']/.exec(chunk)?.[1] || ""
    const depsMatch = /registryDependencies:\s*\[([^\]]*)\]/.exec(chunk)
    const registryDependencies = depsMatch
      ? [...depsMatch[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1])
      : []
    const catMatch = /categories:\s*\[([^\]]*)\]/.exec(chunk)
    const categories = catMatch
      ? [...catMatch[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1])
      : []
    items.push({ name, title, description, registryDependencies, categories })
  }
  return items
}

// ==================== 1. 扫描多底座与样式矩阵 ====================
const basesDir = path.join(V4_ROOT, "registry/bases")
const baseNames = ["radix", "base", "aria", "ui-sdk"].filter((b) =>
  fs.existsSync(path.join(basesDir, b))
)

const baseStats = baseNames.map((b) => {
  const bDir = path.join(basesDir, b)
  return {
    base: b,
    uiCount: listFiles(path.join(bDir, "ui"), [".tsx", ".ts"]).filter(
      (f) => !path.basename(f).startsWith("_")
    ).length,
    blocksCount: fs.existsSync(path.join(bDir, "blocks"))
      ? fs
          .readdirSync(path.join(bDir, "blocks"), { withFileTypes: true })
          .filter((e) => e.isDirectory()).length
      : 0,
    examplesCount: listFiles(path.join(V4_ROOT, "examples", b), [".tsx"]).length,
    path: rel(bDir),
  }
})

const styleCssFiles = listFiles(path.join(V4_ROOT, "registry/styles"), [".css"])

// ==================== 2. 扫描 UI 原子组件 ====================
const radixUiDir = path.join(V4_ROOT, "registry/bases/radix/ui")
const baseUiDir = path.join(V4_ROOT, "registry/bases/base/ui")
const nyV4UiDir = path.join(V4_ROOT, "registry/new-york-v4/ui")
const radixExamplesFiles = listFiles(path.join(V4_ROOT, "examples/radix"), [".tsx"])

const allUiNames = new Set()
for (const dir of [radixUiDir, baseUiDir, nyV4UiDir]) {
  for (const f of listFiles(dir, [".tsx", ".ts"])) {
    const base = path.basename(f, path.extname(f))
    if (!base.startsWith("_")) allUiNames.add(base)
  }
}

const AGENT_UI_SET = new Set([
  "attachment",
  "bubble",
  "code-block",
  "marker",
  "message",
  "message-scroller",
  "questionnaire",
  "reasoning",
  "task",
  "terminal",
  "test-results",
  "tool",
  "trace",
])

const V4_GLUE_SET = new Set([
  "button-group",
  "direction",
  "empty",
  "field",
  "input-group",
  "item",
  "kbd",
  "native-select",
  "spinner",
])

const LAYOUT_NAV_SET = new Set([
  "accordion",
  "alert-dialog",
  "aspect-ratio",
  "breadcrumb",
  "card",
  "carousel",
  "collapsible",
  "command",
  "context-menu",
  "dialog",
  "drawer",
  "dropdown-menu",
  "hover-card",
  "menubar",
  "navigation-menu",
  "pagination",
  "popover",
  "resizable",
  "scroll-area",
  "separator",
  "sheet",
  "sidebar",
  "tabs",
  "tooltip",
])

function categorizeUi(name) {
  if (AGENT_UI_SET.has(name)) return "agent"
  if (V4_GLUE_SET.has(name)) return "glue"
  if (LAYOUT_NAV_SET.has(name)) return "layout"
  return "form_data"
}

const uiCatalog = [...allUiNames].sort().map((name) => {
  const radixFile = path.join(radixUiDir, `${name}.tsx`)
  const baseFile = path.join(baseUiDir, `${name}.tsx`)
  const nyFile = path.join(nyV4UiDir, `${name}.tsx`)

  const hasRadix = fs.existsSync(radixFile)
  const hasBase = fs.existsSync(baseFile)
  const hasNy = fs.existsSync(nyFile)

  // 优先解析 new-york-v4 (保留完整内联 Tailwind cva) 或 radix/base
  const primaryFile = hasRadix ? radixFile : hasBase ? baseFile : nyFile
  const codePrimary = readSafe(primaryFile)
  const codeNy = readSafe(nyFile)

  const exportsList = parseExports(codePrimary)
  const slots = parseDataSlots(codePrimary)
  const variants =
    parseCvaVariants(codeNy).length > 0
      ? parseCvaVariants(codeNy)
      : parseCvaVariants(codePrimary)

  const demoCount = radixExamplesFiles.filter((f) => {
    const bn = path.basename(f, ".tsx")
    return bn === name || bn === `${name}-demo` || bn.startsWith(`${name}-`)
  }).length

    return {
      name,
      category: categorizeUi(name),
      hasRadix,
      hasBase,
      hasNy,
      primaryPath: rel(primaryFile),
      nyPath: hasNy ? rel(nyFile) : null,
      exportsList,
      slots,
      variants,
      demoCount,
    }
})

// ==================== 3. 扫描 Blocks ====================
const radixBlocksMeta = parseBlocksRegistryTs(
  path.join(V4_ROOT, "registry/bases/radix/blocks/_registry.ts")
)
const nyBlocksMeta = parseBlocksRegistryTs(
  path.join(V4_ROOT, "registry/new-york-v4/blocks/_registry.ts")
)

const blockMap = new Map()
for (const b of [...radixBlocksMeta, ...nyBlocksMeta]) {
  if (!blockMap.has(b.name)) {
    const radixBlockDir = path.join(V4_ROOT, "registry/bases/radix/blocks", b.name)
    const nyBlockDir = path.join(V4_ROOT, "registry/new-york-v4/blocks", b.name)
    const actualDir = fs.existsSync(radixBlockDir) ? radixBlockDir : nyBlockDir
    const subFiles = walkFiles(actualDir).map((f) =>
      path.relative(actualDir, f).replace(/\\/g, "/")
    )
    blockMap.set(b.name, {
      ...b,
      dirPath: rel(actualDir),
      nyDirPath: fs.existsSync(nyBlockDir) ? rel(nyBlockDir) : null,
      subFiles,
    })
  }
}
const allBlocks = [...blockMap.values()]

// ==================== 4. 扫描 Charts ====================
const chartsDir = path.join(V4_ROOT, "registry/new-york-v4/charts")
const chartFiles = listFiles(chartsDir, [".tsx"])
const chartGroups = new Map()
for (const cf of chartFiles) {
  const bn = path.basename(cf, ".tsx") // e.g. chart-area-interactive
  const parts = bn.split("-")
  const family = parts[1] ? parts[1].toUpperCase() : "OTHER"
  if (!chartGroups.has(family)) chartGroups.set(family, [])
  const exportsList = parseExports(readSafe(cf))
  chartGroups.get(family).push({
    name: bn,
    path: rel(cf),
    exportsList,
  })
}

// ==================== 5. 扫描整页 Examples 与首页 Showcase Cards ====================
const fullExamplesDir = path.join(V4_ROOT, "app/(app)/examples")
const fullExampleApps = fs.existsSync(fullExamplesDir)
  ? fs
      .readdirSync(fullExamplesDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => {
        const dir = path.join(fullExamplesDir, e.name)
        const files = walkFiles(dir)
        const importedUi = new Set()
        for (const f of files) {
          parseImportedUiComponents(readSafe(f)).forEach((c) => importedUi.add(c))
        }
        return {
          name: e.name,
          path: rel(dir),
          files: files.map((f) => path.relative(dir, f).replace(/\\/g, "/")),
          importedUi: [...importedUi].sort(),
        }
      })
  : []

const rootCardsDir = path.join(V4_ROOT, "app/(app)/(root)/cards")
const showcaseCards = listFiles(rootCardsDir, [".tsx"])
  .filter((f) => path.basename(f) !== "index.tsx")
  .map((f) => {
    const code = readSafe(f)
    return {
      name: path.basename(f, ".tsx"),
      path: rel(f),
      importedUi: parseImportedUiComponents(code),
    }
  })

// ==================== 6. 扫描官方社区注册表目录 directory.json ====================
const directoryJsonPath = path.join(V4_ROOT, "registry/directory.json")
let communityRegistries = []
let totalCommunityCount = 0
if (fs.existsSync(directoryJsonPath)) {
  const raw = JSON.parse(readSafe(directoryJsonPath))
  totalCommunityCount = raw.length
  const highlightKeywords = [
    "@react-bits",
    "@magicui",
    "@aceternity",
    "@motion-primitives",
    "@animate-ui",
    "@cult-ui",
    "@kokonutui",
    "@ai-elements",
    "@assistant-ui",
    "@prompt-kit",
    "@originui",
    "@shadcnblocks",
    "@tailark",
    "@kibo-ui",
    "@diceui",
  ]
  communityRegistries = raw.filter((item) =>
    highlightKeywords.includes(item.name.toLowerCase())
  )
}

const BLOCK_DESC_OVERRIDES = {
  preview: "官方主题工作台全组件密集预览矩阵 01（34 张跨场景卡片）",
  "preview-02": "多行业高密度业务卡片矩阵 02（金融、音乐目录、支付与设置共 35 张卡片）",
  "preview-03":
    "【智能体重点】AI 对话全场景区块套件（含 reasoning 思考链、tool 工具调用、sources 溯源、附件对话与 prompt-input）",
}
function renderUiTable(items) {
  const lines = [
    "| 组件名 | 核心导出 (Exports) | CVA 变体维度 (`variants`) | Demo 数 | 参考源码路径 |",
    "| :--- | :--- | :--- | :---: | :--- |",
  ]
  for (const item of items) {
    const expStr =
      item.exportsList.filter((e) => !e.endsWith("Variants")).slice(0, 6).join(", ") +
      (item.exportsList.length > 6 ? ` 等(${item.exportsList.length})` : "")
    const varStr = item.variants.length > 0 ? item.variants.map((v) => `\`${v}\``).join("<br>") : "—"
    let pathStr
    if (item.hasRadix && item.nyPath) {
      pathStr = `[\`radix\`](../../${item.primaryPath}) · [\`ny-v4\`](../../${item.nyPath})`
    } else if (!item.hasRadix && !item.hasBase && item.nyPath) {
      pathStr = `[\`ny-v4\`](../../${item.nyPath})`
    } else {
      pathStr = `[\`source\`](../../${item.primaryPath})`
    }
    lines.push(
      `| **\`${item.name}\`** | \`${expStr || item.name}\` | ${varStr} | ${item.demoCount} | ${pathStr} |`
    )
  }
  return lines.join("\n")
}

const agentUiItems = uiCatalog.filter((i) => i.category === "agent")
const glueUiItems = uiCatalog.filter((i) => i.category === "glue")
const layoutUiItems = uiCatalog.filter((i) => i.category === "layout")
const formDataUiItems = uiCatalog.filter((i) => i.category === "form_data")

const md = `# 00 — shadcn/ui v4 全景源码目录与组件字典

> **自动生成说明**：本报告由 [\`analysis/scripts/scan-v4.mjs\`](../scripts/scan-v4.mjs) 直接扫描本地只读源码库 \`_references/shadcn-v4/apps/v4\` 生成，零幻觉保留全部真实相对路径、导出子组件与 \`cva\` 变体定义，供人类选型与 AI 智能体按需查阅。

---

## 一、 全景资产规模总览

| 资产维度 | 数量 | 核心源码目录（相对工作区根路径） | 架构定位说明 |
| :--- | :---: | :--- | :--- |
| **无头组件底座 (\`bases\`)** | **${baseStats.length} 套** | \`_references/shadcn-v4/apps/v4/registry/bases/\` | 同时支持 \`radix\`、\`base\` (Base UI)、\`aria\`、\`ui-sdk\` 四种底层无障碍原语 |
| **视觉风格预设 (\`styles\`)** | **${styleCssFiles.length} 套** | \`_references/shadcn-v4/apps/v4/registry/styles/\` | 官方多气质 Token 样式表（如 \`vega\`、\`nova\`、\`rhea\`、\`sera\` 等） |
| **🧱 基础 UI 原子组件** | **${uiCatalog.length} 个** | \`.../registry/bases/radix/ui/\` 及 \`.../new-york-v4/ui/\` | 含 **${agentUiItems.length} 个**最新智能体/对话原语 + **${glueUiItems.length} 个** v4 组合粘合剂原语 |
| **🏗️ 复合功能区块 (\`blocks\`)** | **${allBlocks.length} 个** | \`.../registry/bases/radix/blocks/\` 及 \`.../new-york-v4/blocks/\` | 覆盖完整后台骨架、16 种侧边栏、登录注册流与全组件预览矩阵 |
| **📊 数据可视化图表 (\`charts\`)** | **${chartFiles.length} 个** | \`_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/\` | 基于 Recharts + \`ChartConfig\` CSS 变量绑定的 7 大类图表 |
| **💻 整页标杆应用 (\`examples\`)** | **${fullExampleApps.length} 套** | \`_references/shadcn-v4/apps/v4/app/(app)/examples/\` | Dashboard / Tasks 表格 / AI Playground / 认证等完整页面级实现 |
| **✨ 官网首页精致卡片 (\`cards\`)** | **${showcaseCards.length} 张** | \`_references/shadcn-v4/apps/v4/app/(app)/(root)/cards/\` | 官网首屏高密度交互卡片源码（变体混搭与细节控最佳范本） |
| **🧪 细粒度组件变体示例** | **${radixExamplesFiles.length} 个** | \`_references/shadcn-v4/apps/v4/examples/radix/\` | 每个原子组件在不同尺寸、图标、禁用、表单、RTL 下的官方标准写法 |
| **🌐 官方收录社区生态源** | **${totalCommunityCount} 个** | \`_references/shadcn-v4/apps/v4/registry/directory.json\` | 官方认证的第三方 Registry 清单（含 \`@react-bits\`、\`@magicui\` 等） |

### 1.1 多底座 (\`bases\`) 与视觉风格 (\`styles\`) 速查

**四大底座矩阵**：
${baseStats
  .map(
    (b) =>
      `- **\`${b.base}\`**：UI 原子 **${b.uiCount}** 个 · Blocks **${b.blocksCount}** 个 · 变体示例 **${b.examplesCount}** 个（路径：\`${b.path}\`）`
  )
  .join("\n")}

**官方内置视觉风格 Token 表（设计系统拆解重点参考）**：
${styleCssFiles.map((f) => `- [\`${path.basename(f)}\`](../../${rel(f)}) (\`${rel(f)}\`)`).join("\n")}

> **源码阅读双轨提示**：
> - 想看**多风格抽象结构与最新新增组件（如智能体 Trace/Tool/Message 组件）**：读 \`registry/bases/radix/ui/*.tsx\` + \`registry/styles/style-*.css\`；
> - 想看**直接内联展开的纯正 Tailwind v4 类名与 \`cva\` 写法**：优先读 \`registry/new-york-v4/ui/*.tsx\`。下表已同时为你挂载双轨路径链接。

---

## 二、 🧱 基础 UI 原子组件全量字典（共 ${uiCatalog.length} 个）

### 2.1 智能体与对话专属原语（Agentic & Chat UI —— 共 ${agentUiItems.length} 个）
> **重磅发现**：最新版 \`shadcn/ui v4\` 已原生内置面向 AI 智能体开发的思考链（Trace）、工具调用审批（Tool）、终端输出（Terminal）、对话气泡与附件原语（主要配套 \`rhea\` 风格与 \`examples/radix/trace-*.tsx\`、\`tool-*.tsx\` 示例），可直接作为我们自建组件库 \`blocks/agent-ui/\` 的上游黄金蓝本！

${renderUiTable(agentUiItems)}

### 2.2 v4 组合粘合剂原语（消除“AI 简陋拼凑感”的 ${glueUiItems.length} 个关键组件）
> 普通 AI 生成界面简陋的头号原因就是漏掉了这组 v4 新增粘合剂组件（例如用裸 \`div\` 拼表单而不是用 \`Field\`，用零散输入框拼按钮而不是用 \`InputGroup\` / \`ButtonGroup\`，无数据时写一行干瘪文字而不是用 \`Empty\`）。

${renderUiTable(glueUiItems)}

### 2.3 布局、导航与浮层容器（共 ${layoutUiItems.length} 个）

${renderUiTable(layoutUiItems)}

### 2.4 表单控件、数据展示与反馈组件（共 ${formDataUiItems.length} 个）

${renderUiTable(formDataUiItems)}

---

## 三、 🏗️ 复合功能块全表（Blocks —— 共 ${allBlocks.length} 个）

| 区块名称 (\`name\`) | 用途与结构说明 | 内部源码文件组成 | 组合调用的原子组件 (\`registryDependencies\`) | 目录路径 |
| :--- | :--- | :--- | :--- | :--- |
${allBlocks
  .map((b) => {
    const desc = BLOCK_DESC_OVERRIDES[b.name] || b.description || b.title
    const filesStr = b.subFiles.map((sf) => `\`${sf}\``).join(", ")
    const depsStr =
      b.registryDependencies.slice(0, 8).map((d) => `\`${d}\``).join(", ") +
      (b.registryDependencies.length > 8 ? ` 等(${b.registryDependencies.length})` : "")
    const linkStr = b.nyDirPath
      ? `[\`radix\`](../../${b.dirPath}) · [\`ny-v4\`](../../${b.nyDirPath})`
      : `[\`dir\`](../../${b.dirPath})`
    return `| **\`${b.name}\`** | ${desc} | ${filesStr} | ${depsStr || "—"} | ${linkStr} |`
  })
  .join("\n")}

---

## 四、 📊 数据可视化图表组件全集（Charts —— 共 ${chartFiles.length} 个）

全部位于 \`_references/shadcn-v4/apps/v4/registry/new-york-v4/charts/\`，统一采用 \`ChartContainer\` + \`ChartConfig\` 映射 \`--chart-1 ~ --chart-5\` 语义色，完美兼容亮暗主题切换。

${[...chartGroups.entries()]
  .map(([family, list]) => {
    const itemsMd = list
      .map((c) => `[\`${c.name}\`](../../${c.path})`)
      .join(" · ")
    return `### 4.${family} 图表组（${list.length} 个）\n${itemsMd}\n`
  })
  .join("\n")}

---

## 五、 💻 整页标杆应用与官网首屏高定卡片

### 5.1 整页级标杆应用（\`app/(app)/examples/\` —— 架构与数据驱动拆解必读）

| 示例应用 | 目录路径 | 内部文件结构（数据层与视图层分离示范） | 组合使用的核心 UI 组件 |
| :--- | :--- | :--- | :--- |
${fullExampleApps
  .map((app) => {
    const filesMd = app.files.slice(0, 10).map((f) => `\`${f}\``).join(", ") +
      (app.files.length > 10 ? ` 等(${app.files.length}个文件)` : "")
    const uiMd = app.importedUi.map((u) => `\`${u}\``).join(", ")
    return `| **\`${app.name}\`** | [\`${app.path}\`](../../${app.path}) | ${filesMd} | ${uiMd || "见子模块"} |`
  })
  .join("\n")}

### 5.2 官网首屏高密度展示卡（\`app/(app)/(root)/cards/\` —— 共 ${showcaseCards.length} 张）
> 你在官网首页看到的那一面极具精致感的交互墙，每一张卡片都是高密度变体混搭的教科书：

| 卡片文件名 | 源码路径 | 混搭组合的原子组件清单 |
| :--- | :--- | :--- |
${showcaseCards
  .map((card) => {
    const uiMd = card.importedUi.map((u) => `\`${u}\``).join(", ")
    return `| **\`${card.name}\`** | [\`${card.path}\`](../../${card.path}) | ${uiMd || "原生排版组合"} |`
  })
  .join("\n")}

---

## 六、 🌐 官方目录收录的高表现力动效与智能体注册表精选

从 [\`registry/directory.json\`](../../_references/shadcn-v4/apps/v4/registry/directory.json)（共收录 **${totalCommunityCount}** 个社区注册表）中筛选出的核心上游灵感与动效源，均支持同款 \`components.json\` 命名空间协议，可按 \`AGENTS.md\` 四维准入标准挑选吸收进我们的自研组件库：

| 命名空间 | 分发端点模板 (\`url\`) | 定位与特色说明 |
| :--- | :--- | :--- |
${communityRegistries
  .map(
    (r) =>
      `| **\`${r.name}\`** | \`${r.url}\` | ${(r.description || "").replace(/\|/g, "\\|").replace(/\n/g, " ")} |`
  )
  .join("\n")}

---

## 七、 下一步深度拆解路由指引（对应 \`analysis/reports/01~05\`）

拿到本全景路径字典后，后续分册拆解可直接按图索骥：
1. **\`01-tokens-and-density.md\`**：精读 \`registry/styles/style-*.css\` 与 \`app/globals.css\`，提取官方多套预设的字号比例、圆角公式与 OKLCH 对比度设计；
2. **\`02-ui-variants-and-slots.md\`**：重点解剖 **2.1 智能体专属原语**（\`trace\` / \`tool\` / \`message\`）与 **2.2 v4 粘合剂原语**（\`field\` / \`input-group\` / \`item\` / \`empty\`）的 \`data-slot\` 父子自适应机制；
3. **\`03-layout-and-blocks.md\`**：解剖 \`dashboard-01\`、\`sidebar-07\` 与首屏 \`cards/*\` 的 \`@container\` 容器响应式及高密度变体混搭公式；
4. **\`04-data-driven-and-charts.md\`**：解剖 \`app/(app)/examples/tasks\` 的配置与 UI 分离架构及 \`charts/*\` 的 \`ChartConfig\` 主题映射；
5. **\`05-motion-guidelines.md\`**：结合上方 \`@react-bits\` 等动效源，制定 CSS Token 化改造模板与智能体/营销双场景动效预算规范。
`

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true })
fs.writeFileSync(OUT_FILE, md, "utf8")

console.log("[scan-v4] Generated:", rel(OUT_FILE))
console.log(
  `[scan-v4] Summary -> Bases: ${baseStats.length}, Styles: ${styleCssFiles.length}, UI: ${uiCatalog.length} (Agent: ${agentUiItems.length}, Glue: ${glueUiItems.length}), Blocks: ${allBlocks.length}, Charts: ${chartFiles.length}, FullExamples: ${fullExampleApps.length}, RootCards: ${showcaseCards.length}, CommunityRegistries: ${totalCommunityCount}`
)
