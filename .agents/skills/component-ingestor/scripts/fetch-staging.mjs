#!/usr/bin/env node
/**
 * fetch-staging.mjs — 防污染第三方组件源码隔离拉取器
 *
 * 绝不在 registry-web 中盲跑第三方 CLI (防止篡改 globals.css 或塞入私有垃圾依赖)！
 * 支持直接拉取任意兼容 shadcn registry-item.json 协议的 URL 或命名空间简写：
 *
 * 用法示例：
 *   node .agents/skills/component-ingestor/scripts/fetch-staging.mjs @boardui/agent-thinking
 *   node .agents/skills/component-ingestor/scripts/fetch-staging.mjs https://reactbits.dev/r/SpotlightCard-TS-TW.json spotlight-card
 */

import { execFileSync, spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, "../../../..")
const COMPONENTS_JSON = path.join(WORKSPACE_ROOT, "registry-web/components.json")
const AUDIT_SCRIPT = path.join(import.meta.dirname, "audit-component.mjs")

const BUILTIN_REGISTRIES = {
  "@react-bits": "https://reactbits.dev/r/{name}.json",
  "@boardui": "https://boardui.com/r/{name}.json",
  "@magicui": "https://magicui.design/r/{name}.json",
  "@aceternity": "https://ui.aceternity.com/registry/{name}.json",
  "@ai-elements": "https://ai-sdk.dev/elements/api/registry/{name}.json",
  "@prompt-kit": "https://www.prompt-kit.com/c/{name}.json",
  "@animate-ui": "https://animate-ui.com/r/{name}.json",
}

function resolveSourceUrl(specifier) {
  if (fs.existsSync(specifier)) {
    const abs = path.resolve(specifier)
    const slug = path.basename(abs, path.extname(abs)).toLowerCase()
    return { localPath: abs, url: null, slug }
  }
  if (/^https?:\/\//.test(specifier)) {
    const slug = path
      .basename(new URL(specifier).pathname, ".json")
      .toLowerCase()
    return { localPath: null, url: specifier, slug }
  }

  let registries = { ...BUILTIN_REGISTRIES }
  if (fs.existsSync(COMPONENTS_JSON)) {
    const cfg = JSON.parse(fs.readFileSync(COMPONENTS_JSON, "utf8"))
    registries = { ...registries, ...(cfg.registries || {}) }
  }

  const m = /^(@[a-zA-Z0-9_-]+)\/(.+)$/.exec(specifier)
  if (!m) {
    throw new Error(
      `无法识别的组件源 "${specifier}"，请传入完整 JSON URL 或 @namespace/name（如 @boardui/agent-thinking）`
    )
  }
  const [, ns, itemName] = m
  const tpl = registries[ns]
  if (!tpl) {
    throw new Error(
      `未知命名空间 "${ns}"，支持: ${Object.keys(registries).join(", ")}`
    )
  }
  const url = (typeof tpl === "string" ? tpl : tpl.url).replace(
    "{name}",
    itemName
  )
  return { localPath: null, url, slug: itemName.toLowerCase() }
}

const [specifier, customSlug] = process.argv.slice(2)
if (!specifier) {
  console.error(
    "用法: node .agents/skills/component-ingestor/scripts/fetch-staging.mjs <@namespace/name | https://.../item.json> [slug]"
  )
  process.exit(2)
}

const { localPath, url, slug: autoSlug } = resolveSourceUrl(specifier)
const slug = customSlug || autoSlug
const outDir = path.join(WORKSPACE_ROOT, "_staging", slug)

fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

let rawText = ""
if (localPath) {
  console.log(`📥 [Staging Fetch] 正在从本地 JSON 清单隔离提取: ${localPath}`)
  rawText = fs.readFileSync(localPath, "utf8")
} else {
  console.log(`📥 [Staging Fetch] 正在隔离拉取 (含自动重试): ${url}`)
  rawText = execFileSync(
    "curl.exe",
    ["-fSL", "--retry", "3", "--retry-delay", "1", "--max-time", "25", url],
    {
      encoding: "utf8",
      maxBuffer: 15 * 1024 * 1024,
    }
  )
}

const payload = JSON.parse(rawText)
fs.writeFileSync(
  path.join(outDir, "upstream-manifest.json"),
  JSON.stringify(
    {
      sourceUrl: url,
      name: payload.name,
      type: payload.type,
      dependencies: payload.dependencies || [],
      devDependencies: payload.devDependencies || [],
      registryDependencies: payload.registryDependencies || [],
      cssVars: payload.cssVars || null,
      css: payload.css || null,
    },
    null,
    2
  ),
  "utf8"
)

const writtenFiles = []
for (const file of payload.files || []) {
  const safeRel = (file.target || file.path || `${slug}.tsx`).replace(
    /^\/+/,
    ""
  )
  const dest = path.join(outDir, safeRel)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, file.content || "", "utf8")
  writtenFiles.push(path.relative(WORKSPACE_ROOT, dest).replace(/\\/g, "/"))
}

console.log(`✅ 已隔离解压至 _staging/${slug}/ (${writtenFiles.length} 个源码文件):`)
for (const wf of writtenFiles) {
  console.log(`   - ${wf}`)
}
console.log(`   - _staging/${slug}/upstream-manifest.json (上游依赖与样式清单)`)

console.log(`\n🩺 自动触发初检扫描 (暴露待转化改造点):`)
spawnSync(process.execPath, [AUDIT_SCRIPT, outDir], { stdio: "inherit" })
