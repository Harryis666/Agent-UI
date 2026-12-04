import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const targetDir = path.resolve("_references/shadcn-v4")

console.log("[fetch-v4] Cleaning target directory:", targetDir)
fs.rmSync(targetDir, { recursive: true, force: true })
fs.mkdirSync(targetDir, { recursive: true })

console.log("[fetch-v4] Streaming shadcn-ui/ui (apps/v4) from GitHub CDN...")
const cmd =
  "curl.exe -fSL https://codeload.github.com/shadcn-ui/ui/tar.gz/refs/heads/main | tar.exe -xz --strip-components=1 -C _references/shadcn-v4 --exclude=ui-main/apps/v4/public ui-main/apps/v4"

const res = spawnSync("cmd.exe", ["/d", "/s", "/c", cmd], {
  stdio: "inherit",
})

if (res.status !== 0) {
  console.error("[fetch-v4] Failed with exit code:", res.status)
  process.exit(res.status ?? 1)
}

const v4Path = path.join(targetDir, "apps", "v4")
const entries = fs.readdirSync(v4Path)
console.log("[fetch-v4] Successfully extracted apps/v4:", entries.join(", "))
