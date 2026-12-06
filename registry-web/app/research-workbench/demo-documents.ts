import {
  TEXT_PAGE_LINES,
  filePath,
  type DocumentBytes,
  type DocumentFileStat,
  type DocumentPreviewReader,
  type DocumentTextPage,
} from "@/registry/blocks/agent-ui/research-workbench/document-source"
import { sampleWorkbookBytes } from "@/registry/blocks/agent-ui/research-workbench/xlsx-read"

interface DemoDoc {
  path: string
  directory?: boolean
  binary?: boolean
  text?: string
  bytes?: Uint8Array
  missingFonts?: string[]
  version: string
}

function pdfBytes(label: string): Uint8Array {
  const stream = `BT /F1 18 Tf 48 340 Td (${label}) Tj ET`
  const objects = [
    "1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n",
    "2 0 obj<< /Type /Pages /Count 1 /Kids [3 0 R] >>endobj\n",
    "3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 560] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R >> >> >>endobj\n",
    `4 0 obj<< /Length ${stream.length} >>stream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj\n",
  ]
  let body = "%PDF-1.4\n"
  const offsets = [0]
  for (const object of objects) {
    offsets.push(body.length)
    body += object
  }
  const xrefAt = body.length
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let index = 1; index < offsets.length; index += 1) {
    xref += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`
  }
  const trailer = `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`
  return new TextEncoder().encode(body + xref + trailer)
}

function surveyText(): string {
  const front = [
    "---",
    "title: 乘波体前缘钝化",
    "radius: 3.0",
    "note: |",
    "  峰值热流下降，升阻比也下降。",
    "---",
    "",
  ]
  const lines = Array.from({ length: 96 }, (_, index) => `第 ${index + 1} 行：半径 3.0 mm 时热流与升阻比的对照。`)
  lines[11] = "第 12 行：这里是对话引用会滚到的那一行。"
  return [...front, ...lines].join("\n")
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420" viewBox="0 0 960 420">
  <rect width="960" height="420" fill="#f5f5f4"/>
  <path d="M40 300 C 240 80, 520 80, 920 220" fill="none" stroke="#1c1917" stroke-width="8"/>
  <text x="48" y="64" font-size="28" fill="#1c1917" font-family="sans-serif">前缘示意图</text>
</svg>`

const html = `<!doctype html><html><head><link rel="stylesheet" href="heating.css"></head>
<body><h1>热流笔记</h1><p id="note">静态预览不会执行脚本。</p>
<script src="heating.js"></script></body></html>`

const css = "h1 { font-family: sans-serif; }"
const script = "document.getElementById('note').textContent = '脚本已在沙箱里运行。'"

const python = Array.from({ length: 24 }, (_, index) => {
  if (index === 11) return "    # 第 12 行：钝化半径超过 3 mm 后热流收益变缓"
  if (index === 0) return "def heat_flux(radius_mm: float) -> float:"
  return `    return radius_mm * ${index}`
}).join("\n")

function documents(): Map<string, DemoDoc> {
  const pdf = pdfBytes("Waverider heating note")
  const rows: DemoDoc[] = [
    { path: "topics", directory: true, version: "1" },
    { path: "topics/hypersonic-waverider", directory: true, version: "1" },
    { path: "library", directory: true, version: "1" },
    { path: "topics/hypersonic-waverider/survey-report.md", text: surveyText(), version: "1" },
    { path: "topics/hypersonic-waverider/experiment-matrix.md", text: "# 马赫 6 风洞对照工况矩阵\n\n对照锐前缘与两组钝化半径。\n", version: "1" },
    { path: "topics/hypersonic-waverider/leading-edge.py", text: python, version: "1" },
    { path: "topics/hypersonic-waverider/schematic.svg", text: svg, bytes: new TextEncoder().encode(svg), version: "1" },
    { path: "topics/hypersonic-waverider/heating.html", text: html, bytes: new TextEncoder().encode(html), version: "1" },
    { path: "topics/hypersonic-waverider/heating.css", text: css, bytes: new TextEncoder().encode(css), version: "1" },
    { path: "topics/hypersonic-waverider/heating.js", text: script, bytes: new TextEncoder().encode(script), version: "1" },
    { path: "topics/hypersonic-waverider/cases.csv", text: "工况,半径 mm,热流下降\n锐前缘,0,0\n钝化,1.5,22\n\"钝化,大半径\",3.0,41\n", version: "1" },
    { path: "topics/hypersonic-waverider/matrix.xlsx", bytes: sampleWorkbookBytes(), version: "1" },
    { path: "topics/hypersonic-waverider/legacy.xls", bytes: new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]), version: "1" },
    { path: "topics/hypersonic-waverider/brief.pdf", bytes: pdf, version: "1" },
    { path: "topics/hypersonic-waverider/slides.pptx", bytes: pdf, missingFonts: ["Source Han Serif"], version: "1" },
    { path: "topics/hypersonic-waverider/archive.bin", binary: true, bytes: new Uint8Array([0, 1, 2, 0]), version: "1" },
    { path: "library/papers/paper-heating/paper.json", text: "{ \"title\": \"Waverider leading-edge heating\" }\n", version: "1" },
  ]
  return new Map(rows.map((row) => [row.path, row]))
}

const library = documents()
const listeners = new Map<string, Set<(version: string) => void>>()
let surveyBumped = false

function pageOf(text: string, offset: number, version: string): DocumentTextPage {
  const lines = text.split("\n")
  const start = Math.max(0, offset - 1)
  const slice = lines.slice(start, start + TEXT_PAGE_LINES)
  return {
    offset,
    text: slice.join("\n"),
    eof: start + TEXT_PAGE_LINES >= lines.length,
    version,
  }
}

export function createDemoDocumentReader(): DocumentPreviewReader {
  return {
    stat(address, signal): Promise<DocumentFileStat> {
      if (signal.aborted) return Promise.reject(new DOMException("aborted", "AbortError"))
      const path = filePath(address)
      const doc = path === undefined ? undefined : library.get(path)
      if (doc === undefined) {
        return Promise.resolve({ version: "0", name: path?.split("/").pop() ?? "", path: path ?? "", kind: "missing" })
      }
      return Promise.resolve({
        version: doc.version,
        name: path?.split("/").pop() ?? path ?? "",
        path: path ?? "",
        kind: doc.directory ? "directory" : doc.binary ? "binary" : "file",
      })
    },
    readText(address, offset, signal): Promise<DocumentTextPage> {
      if (signal.aborted) return Promise.reject(new DOMException("aborted", "AbortError"))
      const path = filePath(address)
      const doc = path === undefined ? undefined : library.get(path)
      if (doc?.text === undefined) return Promise.reject(new Error("不是文本文件"))
      return Promise.resolve(pageOf(doc.text, offset, doc.version))
    },
    readBytes(address, signal): Promise<DocumentBytes> {
      if (signal.aborted) return Promise.reject(new DOMException("aborted", "AbortError"))
      const path = filePath(address)
      const doc = path === undefined ? undefined : library.get(path)
      const data = doc?.bytes ?? (doc?.text !== undefined ? new TextEncoder().encode(doc.text) : undefined)
      if (data === undefined || doc === undefined) return Promise.reject(new Error("没有字节"))
      return Promise.resolve({
        data,
        version: doc.version,
        ...(doc.missingFonts !== undefined ? { missingFonts: doc.missingFonts } : {}),
      })
    },
    watch(address, onVersion) {
      const path = filePath(address)
      if (path === undefined) return () => undefined
      const set = listeners.get(path) ?? new Set()
      set.add(onVersion)
      listeners.set(path, set)
      if (!surveyBumped && path.endsWith("survey-report.md")) {
        surveyBumped = true
        window.setTimeout(() => {
          const doc = library.get(path)
          if (doc === undefined) return
          doc.version = "2"
          doc.text = (doc.text ?? "").replace("第 1 行：", "第 1 行（已自动刷新）：")
          for (const listener of set) listener("2")
        }, 1200)
      }
      return () => set.delete(onVersion)
    },
  }
}
