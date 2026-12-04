import fs from "node:fs"
import path from "node:path"

const reportsDir = path.resolve("analysis/reports")
const skillRefsDir = path.resolve("analysis/skill/references")

fs.mkdirSync(skillRefsDir, { recursive: true })

const files = fs
  .readdirSync(reportsDir)
  .filter((f) => f.endsWith(".md"))
  .sort()

for (const file of files) {
  const raw = fs.readFileSync(path.join(reportsDir, file), "utf8")
  // analysis/reports/*.md 位于深度 2 (../../_references)
  // analysis/skill/references/*.md 位于深度 3 (../../../_references)
  const adjusted = raw
    .replaceAll("../../_references/", "../../../_references/")
    .replaceAll("../scripts/", "../../scripts/")
  fs.writeFileSync(path.join(skillRefsDir, file), adjusted, "utf8")
}

console.log(`[sync-skill] Synced ${files.length} reference manuals to analysis/skill/references/:`, files.join(", "))
