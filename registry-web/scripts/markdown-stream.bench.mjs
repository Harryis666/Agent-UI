// CHROME_BIN=/path/to/chrome ESBUILD_BIN=/path/to/esbuild node scripts/markdown-stream.bench.mjs
// Real headless Chromium, production React, 30 append commits after 6 warmups.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
const tmp = mkdtempSync(join(tmpdir(), 'markdown-bench-'))
try {
  const bundle = join(tmp, 'bundle.js')
  execFileSync(process.env.ESBUILD_BIN || 'esbuild', ['scripts/markdown-stream.bench.tsx','--bundle','--format=esm','--jsx=automatic','--minify','--define:process.env.NODE_ENV="production"',`--outfile=${bundle}`], { cwd: fileURLToPath(new URL('../', import.meta.url)) })
  writeFileSync(join(tmp,'index.html'), '<!doctype html><meta charset=utf-8><script>window.onerror=(m)=>document.body.textContent=String(m)</script><div id=root></div><script type=module src="bundle.js"></script>')
  const html = execFileSync(process.env.CHROME_BIN || 'chrome', ['--headless','--disable-gpu','--allow-file-access-from-files',`--user-data-dir=${join(tmp,'profile')}`,'--dump-dom',pathToFileURL(join(tmp,'index.html')).href + '?sections=64'], { encoding: 'utf8', timeout: 90000, maxBuffer: 16e6, stdio:['ignore','pipe','ignore'] })
  const json = html.match(/<body>(\{.*?\})<\/body>/s)?.[1]
  if (!json) throw Error(`No finished browser measurement: ${html.slice(-1200)}`)
  console.log(JSON.parse(json))
} finally { rmSync(tmp,{ recursive:true,force:true,maxRetries:5 }) }
