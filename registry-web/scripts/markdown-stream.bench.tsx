// Browser entry. See markdown-stream.bench.mjs for the runner.
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { MarkdownView } from '../registry/ui/markdown-view'

const root = createRoot(document.getElementById('root')!)
const section = '## 证据链\n\n' + '原文与结论应分开核查。'.repeat(10) + ' 参见 $x^2$ 与 **复测结论**。\n\n|项目|值|\n|---|---|\n|距离|20|\n\n```js\nconst distance = 20\n```\n\n'
const sections = Number(new URL(location.href).searchParams.get('sections') || 64)
const prefix = section.repeat(sections)
const samples: number[] = []
for (let i = 0; i < 36; i++) {
  const start = performance.now()
  flushSync(() => root.render(<MarkdownView source={prefix + '最后一个流式段落。'.repeat(i+1)} />))
  document.getElementById('root')!.getBoundingClientRect()
  if (i >= 6) samples.push(performance.now() - start)
}
samples.sort((a,b) => a-b)
if (document.querySelectorAll('table').length !== 64 || document.querySelectorAll('.katex').length !== 64) throw Error(`incomplete markdown render: tables=${document.querySelectorAll('table').length}, math=${document.querySelectorAll('[data-slot="math-tex"]').length}, katex=${document.querySelectorAll('.katex').length}`)
document.body.textContent = JSON.stringify({ chars: prefix.length, samples: samples.length, medianMs: samples[15], p95Ms: samples[28], browser: navigator.userAgent })
