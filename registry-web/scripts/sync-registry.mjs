import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const registryDir = path.join(root, "registry")

function walk(dir) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out.sort()
}

function resolveRelativeModule(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec)
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ]
  return candidates.find((candidate) => {
    try {
      return fs.statSync(candidate).isFile()
    } catch {
      return false
    }
  })
}

function parseDeps(code, fromFile) {
  const npmDeps = new Set()
  const regDeps = new Set()
  const builtinIgnore = new Set([
    "react",
    "react-dom",
    "next/link",
    "next/image",
    "next/dynamic",
  ])

  for (const m of code.matchAll(/from\s+["']([^"']+)["']/g)) {
    const spec = m[1]
    if (spec.startsWith("@/registry/ui/")) {
      regDeps.add(spec.replace("@/registry/ui/", ""))
    } else if (spec.startsWith("@/registry/hooks/")) {
      regDeps.add(spec.replace("@/registry/hooks/", ""))
    } else if (spec.startsWith("@/registry/lib/")) {
      regDeps.add(spec.replace("@/registry/lib/", ""))
    } else if (spec.startsWith("@/registry/motion/")) {
      const base = path.basename(spec, path.extname(spec))
      regDeps.add(`fx-${base}`)
    } else if (spec.startsWith("@/registry/blocks/")) {
      // 同一复合块的内部拆分文件：以绝对路径互相引用，解析为 block-* 依赖，
      // 保证 shadcn add 主块时递归拉齐全部内部文件。
      const base = path.basename(spec, path.extname(spec))
      regDeps.add(base.startsWith("block-") ? base : `block-${base}`)
    } else if (fromFile && (spec.startsWith("./") || spec.startsWith("../"))) {
      const resolved = resolveRelativeModule(fromFile, spec)
      if (resolved) {
        const rel = path.relative(registryDir, resolved)
        const inBlocks =
          rel === "blocks" ||
          rel.startsWith(`blocks${path.sep}`) ||
          rel.startsWith("blocks/")
        if (inBlocks) {
          const base = path.basename(resolved, path.extname(resolved))
          regDeps.add(base.startsWith("block-") ? base : `block-${base}`)
        }
      }
    } else if (!spec.startsWith("@/") && !spec.startsWith(".") && !spec.startsWith("node:")) {
      if (!builtinIgnore.has(spec)) {
        // 提取包名 (@scope/pkg 或 pkg)
        const parts = spec.split("/")
        const pkgName = spec.startsWith("@") ? `${parts[0]}/${parts[1]}` : parts[0]
        npmDeps.add(pkgName)
      }
    }
  }
  return {
    dependencies: [...npmDeps].sort(),
    registryDependencies: [...regDeps].sort(),
  }
}

const items = []

// 1. Themes (registry/themes/*.json)
for (const file of walk(path.join(registryDir, "themes")).filter((f) =>
  f.endsWith(".json")
)) {
  const data = JSON.parse(fs.readFileSync(file, "utf8"))
  const { $schema, ...rest } = data
  items.push(rest)
}

// 2. Lib (registry/lib/*.ts)
for (const file of walk(path.join(registryDir, "lib")).filter((f) =>
  /\.(ts|tsx)$/.test(f)
)) {
  const name = path.basename(file, path.extname(file))
  const relPath = path.relative(root, file).replace(/\\/g, "/")
  const { dependencies, registryDependencies } = parseDeps(
    fs.readFileSync(file, "utf8"),
    file
  )
  items.push({
    name,
    type: "registry:lib",
    title: name,
    dependencies,
    registryDependencies: registryDependencies.filter((d) => d !== name),
    files: [{ path: relPath, type: "registry:lib" }],
  })
}

// 3. Hooks (registry/hooks/*.ts)
for (const file of walk(path.join(registryDir, "hooks")).filter((f) =>
  /\.(ts|tsx)$/.test(f)
)) {
  const name = path.basename(file, path.extname(file))
  const relPath = path.relative(root, file).replace(/\\/g, "/")
  const { dependencies, registryDependencies } = parseDeps(
    fs.readFileSync(file, "utf8"),
    file
  )
  items.push({
    name,
    type: "registry:hook",
    title: name,
    dependencies,
    registryDependencies: registryDependencies.filter((d) => d !== name),
    files: [{ path: relPath, type: "registry:hook" }],
  })
}

// 4. Official & Purified UI Primitives (registry/ui/*.tsx)
for (const file of walk(path.join(registryDir, "ui")).filter((f) =>
  /\.(ts|tsx)$/.test(f)
)) {
  const name = path.basename(file, path.extname(file))
  const relPath = path.relative(root, file).replace(/\\/g, "/")
  const { dependencies, registryDependencies } = parseDeps(
    fs.readFileSync(file, "utf8"),
    file
  )
  items.push({
    name,
    type: "registry:ui",
    title: name,
    dependencies,
    registryDependencies: registryDependencies.filter((d) => d !== name),
    files: [{ path: relPath, type: "registry:ui" }],
  })
}

function readOptionalMeta(componentFile) {
  const metaFile = componentFile.replace(/\.(ts|tsx)$/, ".meta.json")
  if (!fs.existsSync(metaFile)) return {}
  return JSON.parse(fs.readFileSync(metaFile, "utf8"))
}

// 5. Motion Primitives (registry/motion/**/*.tsx -> fx-*)
for (const file of walk(path.join(registryDir, "motion")).filter((f) =>
  /\.(ts|tsx)$/.test(f)
)) {
  const rawName = path.basename(file, path.extname(file))
  const name = rawName.startsWith("fx-") ? rawName : `fx-${rawName}`
  const relPath = path.relative(root, file).replace(/\\/g, "/")
  const subRel = path.relative(path.join(registryDir, "motion"), file).replace(/\\/g, "/")
  const { dependencies, registryDependencies } = parseDeps(
    fs.readFileSync(file, "utf8"),
    file
  )
  const extraMeta = readOptionalMeta(file)
  items.push({
    name,
    type: "registry:ui",
    title: extraMeta.title || name,
    ...(extraMeta.description ? { description: extraMeta.description } : {}),
    ...(extraMeta.css ? { css: extraMeta.css } : {}),
    dependencies,
    registryDependencies: registryDependencies.filter((d) => d !== name),
    files: [
      {
        path: relPath,
        type: "registry:ui",
        target: `components/motion/${subRel}`,
      },
    ],
  })
}

// 6. Compound Blocks (registry/blocks/**/*.tsx -> block-*)
for (const file of walk(path.join(registryDir, "blocks")).filter((f) =>
  /\.(ts|tsx)$/.test(f)
)) {
  const rawName = path.basename(file, path.extname(file))
  const name = rawName.startsWith("block-") ? rawName : `block-${rawName}`
  const relPath = path.relative(root, file).replace(/\\/g, "/")
  const subRel = path.relative(path.join(registryDir, "blocks"), file).replace(/\\/g, "/")
  const { dependencies, registryDependencies } = parseDeps(
    fs.readFileSync(file, "utf8"),
    file
  )
  const extraMeta = readOptionalMeta(file)
  items.push({
    name,
    type: "registry:block",
    title: extraMeta.title || name,
    ...(extraMeta.description ? { description: extraMeta.description } : {}),
    ...(extraMeta.css ? { css: extraMeta.css } : {}),
    dependencies,
    registryDependencies: registryDependencies.filter((d) => d !== name),
    files: [
      {
        path: relPath,
        type: "registry:block",
        target: `components/blocks/${subRel}`,
      },
    ],
  })
}

const registryManifest = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "my-agent-ui",
  homepage: "http://localhost:3000",
  items,
}

fs.writeFileSync(
  path.join(root, "registry.json"),
  JSON.stringify(registryManifest, null, 2) + "\n",
  "utf8"
)

console.log(`[sync-registry] Generated registry.json with ${items.length} items.`)
