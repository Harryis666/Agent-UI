export const PAPER_PIPELINE = [
  { id: "metadata_complete", label: "元数据" },
  { id: "pdf_acquired", label: "PDF" },
  { id: "md_converted", label: "全文 MD" },
  { id: "wiki_created", label: "Wiki 页" },
] as const

export type PaperPipelineStage = (typeof PAPER_PIPELINE)[number]["id"]

export interface PaperPipelineStep {
  id: PaperPipelineStage
  label: string
  done: boolean
  current: boolean
}

export const PAPER_DETAIL_PANES = [
  { id: "journal", title: "期刊与指标" },
  { id: "info", title: "信息" },
  { id: "abstract", title: "摘要" },
  { id: "references", title: "引用" },
  { id: "citedby", title: "施引" },
  { id: "graph", title: "引用图" },
  { id: "paths", title: "路径" },
  { id: "notes", title: "笔记" },
  { id: "attachments", title: "附件" },
  { id: "related", title: "相关" },
  { id: "tags", title: "标签" },
] as const

export type PaperDetailPaneId = (typeof PAPER_DETAIL_PANES)[number]["id"]

export interface PaperJournal {
  name: string
  abbrev: string
  issn: string
  coverUrl: string
  citedBy: number | null
  sjr: string
  impactFactor: string
  cas: string
  jcr: string
  chineseGrade: string
  country: string
}

export interface PaperField {
  key: string
  label: string
  value: string
  mono?: boolean
  href?: string
  editable?: boolean
}

export interface PaperCitationEdge {
  id: string
  title: string
  year: string
  authors: string
  venue: string
  citedCount: number
  identifier: string
  paperId: string
}

export interface PaperNote {
  id: string
  title: string
  content: string
}

export interface PaperAttachment {
  id: string
  name: string
  mime: string
  sizeLabel: string
  kind: "pdf" | "file"
  openable: boolean
  reason: string
}

export interface PaperRelatedItem {
  id: string
  title: string
  year: string
}

export interface PaperTag {
  id: string
  label: string
}

export interface PaperDetailData {
  id: string
  title: string
  creators: string[]
  year: string
  stage: PaperPipelineStage
  hasPdf: boolean
  hasWiki: boolean
  journal: PaperJournal
  fields: PaperField[]
  abstract: string
  references: PaperCitationEdge[]
  citedBy: PaperCitationEdge[]
  notes: PaperNote[]
  attachments: PaperAttachment[]
  related: PaperRelatedItem[]
  tags: PaperTag[]
  paths: string[]
  citation: string
  bibtex: string
  ris: string
  excerpt: string[]
}

export type PaperActionResult = void | string | Promise<void | string>

export type PaperCommit = (
  recipe: (paper: PaperDetailData) => PaperDetailData,
  notify?: () => PaperActionResult,
) => Promise<string>

const BLANK_JOURNAL: PaperJournal = {
  name: "",
  abbrev: "",
  issn: "",
  coverUrl: "",
  citedBy: null,
  sjr: "",
  impactFactor: "",
  cas: "",
  jcr: "",
  chineseGrade: "",
  country: "",
}

export function emptyPaperDetail(input: {
  id: string
  title: string
  creators: string[]
  year: string
}): PaperDetailData {
  return {
    id: input.id,
    title: input.title,
    creators: input.creators,
    year: input.year,
    stage: "metadata_complete",
    hasPdf: false,
    hasWiki: false,
    journal: { ...BLANK_JOURNAL },
    fields: input.year === "" ? [] : [{ key: "date", label: "日期", value: input.year }],
    abstract: "",
    references: [],
    citedBy: [],
    notes: [],
    attachments: [],
    related: [],
    tags: [],
    paths: [],
    citation: "",
    bibtex: "",
    ris: "",
    excerpt: [],
  }
}

export function paperPipelineSteps(
  stage: PaperPipelineStage,
  hasPdf: boolean,
  hasWiki: boolean,
): PaperPipelineStep[] {
  const stageIndex = PAPER_PIPELINE.findIndex((step) => step.id === stage)
  const steps: PaperPipelineStep[] = PAPER_PIPELINE.map((step, index) => ({
    id: step.id,
    label: step.label,
    done:
      index === 0 ||
      stageIndex >= index ||
      (step.id === "pdf_acquired" && hasPdf) ||
      (step.id === "wiki_created" && hasWiki),
    current: false,
  }))
  const currentIndex = steps.findIndex((step) => !step.done)
  const current = steps[currentIndex]
  if (currentIndex >= 0 && current !== undefined) {
    steps[currentIndex] = { ...current, current: true }
  }
  return steps
}

export function paperSignature(paper: PaperDetailData | null): string {
  if (paper === null) return ""
  return JSON.stringify(paper)
}

export function splitTags(text: string): string[] {
  return text
    .split(/[,;，；\n]+/)
    .map((part) => part.trim())
    .filter((part) => part !== "")
}

export function noteTitle(content: string): string {
  const line = content.split(/\r?\n/).find((item) => item.trim() !== "")
  return (line ?? "").trim().slice(0, 120)
}

function fieldValue(paper: PaperDetailData, key: string): string {
  return paper.fields.find((field) => field.key === key)?.value.trim() ?? ""
}

export function buildCitationLine(paper: PaperDetailData): string {
  const explicit = paper.citation.trim()
  if (explicit !== "") return explicit
  const names = paper.creators.map((name) => name.trim()).filter((name) => name !== "")
  const authorPart =
    names.length === 0 ? "" : names.length > 3 ? `${names.slice(0, 3).join(", ")}, 等` : names.join(", ")
  const year = paper.year.trim().slice(0, 4)
  const volume = fieldValue(paper, "volume")
  const issue = fieldValue(paper, "issue")
  const pages = fieldValue(paper, "pages")
  const title = paper.title.trim()
  const container = paper.journal.name.trim() || fieldValue(paper, "publication")
  const doi = fieldValue(paper, "doi")
  const parts: string[] = []
  if (authorPart !== "") parts.push(authorPart)
  if (year !== "") parts.push(`（${year}）`)
  if (title !== "") parts.push(`${title}.`)
  if (container !== "") parts.push(`${container},`)
  if (volume !== "") {
    parts.push(`${volume}${issue !== "" ? `(${issue})` : ""}${pages !== "" ? `: ${pages}` : ""}.`)
  } else if (pages !== "") {
    parts.push(`${pages}.`)
  }
  if (doi !== "") parts.push(`DOI: ${doi}`)
  return parts.join(" ").trim()
}

export const FEATURED_PAPER_DETAIL: PaperDetailData = {
  id: "paper-narrow-drawer",
  title: "窄栏里的文献详情：容器宽度如何改变精读路径",
  creators: ["周衡", "苏晚晴"],
  year: "2024",
  stage: "md_converted",
  hasPdf: true,
  hasWiki: false,
  journal: {
    name: "人机交互学报",
    abbrev: "HCI",
    issn: "2096-0148",
    coverUrl: "",
    citedBy: 18,
    sjr: "1.240",
    impactFactor: "3.50",
    cas: "2 区",
    jcr: "Q2",
    chineseGrade: "",
    country: "中国",
  },
  fields: [
    { key: "item_type", label: "条目类型", value: "期刊文章" },
    { key: "publication", label: "出版物", value: "人机交互学报", editable: true },
    { key: "date", label: "日期", value: "2024" },
    { key: "volume", label: "卷次", value: "12" },
    { key: "issue", label: "期号", value: "4" },
    { key: "pages", label: "页码", value: "88-104" },
    {
      key: "doi",
      label: "DOI",
      value: "10.5555/narrow-drawer",
      mono: true,
      editable: true,
      href: "https://doi.org/10.5555/narrow-drawer",
    },
    { key: "language", label: "语言", value: "中文" },
    {
      key: "url",
      label: "URL",
      value: "https://example.com/narrow-drawer",
      mono: true,
      editable: true,
      href: "https://example.com/narrow-drawer",
    },
  ],
  abstract:
    "把论文详情从常驻右栏改成贴右缘的抽屉之后，左侧列表仍要能滚动。本文记录窄栏宽度下，指标、摘要和引用列表如何换行，以及 Esc 与外部点击如何收起详情而不压暗主界面。",
  references: [
    {
      id: "ref-containers",
      title: "容器查询下的阅读宽度",
      year: "2022",
      authors: "林知夏",
      venue: "界面与文献",
      citedCount: 42,
      identifier: "10.5555/containers",
      paperId: "paper-containers",
    },
    {
      id: "ref-external",
      title: "一种不进入论文库的外部条目",
      year: "2018",
      authors: "Doe, A.",
      venue: "预印本",
      citedCount: 0,
      identifier: "10.5555/external-only",
      paperId: "",
    },
  ],
  citedBy: [
    {
      id: "cite-follow",
      title: "窄栏精读的后续实验",
      year: "2025",
      authors: "赵澄",
      venue: "人机交互学报",
      citedCount: 3,
      identifier: "10.5555/follow-up",
      paperId: "",
    },
  ],
  notes: [
    {
      id: "note-rail",
      title: "窄栏里先看指标",
      content: "详情抽屉不压暗左侧列表。滚轮应继续滚动论文列表，而不是被透明点击层吃掉。",
    },
  ],
  attachments: [
    {
      id: "att-pdf",
      name: "zhou-2024-narrow-drawer.pdf",
      mime: "application/pdf",
      sizeLabel: "1.8 MB",
      kind: "pdf",
      openable: true,
      reason: "",
    },
    {
      id: "att-md",
      name: "reviewer-response.md",
      mime: "text/markdown",
      sizeLabel: "12 KB",
      kind: "file",
      openable: false,
      reason: "没有本地路径",
    },
  ],
  related: [
    { id: "paper-containers", title: "容器查询下的阅读宽度", year: "2022" },
  ],
  tags: [
    { id: "窄栏", label: "窄栏" },
    { id: "文献详情", label: "文献详情" },
  ],
  paths: ["本文 → 容器查询与窄栏阅读", "本文 → 阅读效率实验 → Wiki 页"],
  citation:
    "周衡, 苏晚晴 （2024） 窄栏里的文献详情：容器宽度如何改变精读路径. 人机交互学报, 12(4): 88-104. DOI: 10.5555/narrow-drawer",
  bibtex: `@article{zhou2024narrow,
  title={窄栏里的文献详情：容器宽度如何改变精读路径},
  author={周衡 and 苏晚晴},
  journal={人机交互学报},
  year={2024},
  volume={12},
  number={4},
  pages={88--104},
  doi={10.5555/narrow-drawer}
}`,
  ris: `TY  - JOUR
TI  - 窄栏里的文献详情：容器宽度如何改变精读路径
AU  - 周衡
AU  - 苏晚晴
JO  - 人机交互学报
PY  - 2024
VL  - 12
IS  - 4
SP  - 88
EP  - 104
DO  - 10.5555/narrow-drawer
ER  -`,
  excerpt: [
    "详情不再常驻右栏，而是从右侧贴边弹出。",
    "遮罩是透明的，主界面保持可见。",
    "第一次点击只收起抽屉，不会穿透到列表。",
    "滚轮交给左侧同一点下的滚动容器。",
    "四步管线停在全文 Markdown，Wiki 页仍未生成。",
    "引文弹层打开时，Esc 先关掉弹层。",
  ],
}
