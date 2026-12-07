import type {
  ResearchFigureTaxonomy,
  ResearchGlossaryTerm,
  ResearchMaterial,
  ResearchMaterialViewMode,
  ResearchPaperType,
} from "./research-types"

export const MATERIAL_VIEW_MODES: readonly {
  key: ResearchMaterialViewMode
  label: string
}[] = [
  { key: "overview", label: "扫主图" },
  { key: "benchmark", label: "扫结果基准图" },
  { key: "custom", label: "自定义扫图" },
  { key: "compare", label: "对比看图" },
]

export const PAPER_TYPE_OPTIONS: readonly {
  key: "all" | ResearchPaperType
  label: string
}[] = [
  { key: "all", label: "全部论文类型" },
  { key: "survey", label: "综述论文" },
  { key: "method", label: "方法论文" },
  { key: "benchmark", label: "基准评测" },
  { key: "system", label: "系统实现" },
  { key: "other", label: "其他论文" },
]

export const FIGURE_TAXONOMY_OPTIONS: readonly {
  key: ResearchFigureTaxonomy
  label: string
}[] = [
  { key: "architecture", label: "架构主图" },
  { key: "result_table", label: "结果基准表" },
  { key: "benchmark_bar", label: "定量基准图" },
  { key: "ablation_curve", label: "消融曲线图" },
  { key: "qualitative", label: "定性可视化" },
  { key: "method_table", label: "方法对照表" },
  { key: "evolution_timeline", label: "发展脉络图" },
  { key: "taxonomy_tree", label: "分类体系图" },
  { key: "hardware_setup", label: "硬件实物图" },
  { key: "dataset_sample", label: "数据集示例" },
  { key: "other", label: "其他类型" },
]

export function paperTypeLabel(paperType: ResearchPaperType | undefined): string {
  const found = PAPER_TYPE_OPTIONS.find((opt) => opt.key === paperType)
  return found ? found.label : "方法论文"
}

export function figureTaxonomyLabel(
  taxonomy: ResearchFigureTaxonomy | undefined,
  kind: ResearchMaterial["kind"]
): string {
  if (taxonomy !== undefined) {
    const found = FIGURE_TAXONOMY_OPTIONS.find((opt) => opt.key === taxonomy)
    if (found) return found.label
  }
  if (kind === "table") return "结果基准表"
  if (kind === "method") return "其他类型"
  return "架构主图"
}

const OVERVIEW_TAXONOMIES: ReadonlySet<ResearchFigureTaxonomy> = new Set([
  "architecture",
  "evolution_timeline",
  "taxonomy_tree",
  "hardware_setup",
])

const BENCHMARK_TAXONOMIES: ReadonlySet<ResearchFigureTaxonomy> = new Set([
  "result_table",
  "benchmark_bar",
  "ablation_curve",
  "qualitative",
])

export function inferMaterialTaxonomy(
  material: ResearchMaterial
): ResearchFigureTaxonomy {
  if (material.figureTaxonomy !== undefined) return material.figureTaxonomy
  if (material.kind === "table") return "result_table"
  if (material.kind === "method") return "other"
  return "architecture"
}

export function matchesMaterialViewMode(
  material: ResearchMaterial,
  mode: ResearchMaterialViewMode,
  includeSurveyFigures: boolean
): boolean {
  const taxonomy = inferMaterialTaxonomy(material)
  if (mode === "overview") {
    if (!includeSurveyFigures && material.paperType === "survey") return false
    return OVERVIEW_TAXONOMIES.has(taxonomy)
  }
  if (mode === "benchmark") {
    return material.kind === "table" || BENCHMARK_TAXONOMIES.has(taxonomy)
  }
  return true
}

export function baiduBaikeUrl(term: string): string {
  return `https://baike.baidu.com/item/${encodeURIComponent(term.trim())}`
}

export interface GlossaryTextSegment {
  text: string
  term?: ResearchGlossaryTerm
}

function isWordBoundaryChar(ch: string | undefined): boolean {
  if (ch === undefined || ch === "") return true
  return !/[A-Za-z0-9_-]/.test(ch)
}

export function tokenizeTextWithGlossary(
  source: string,
  terms: readonly ResearchGlossaryTerm[]
): GlossaryTextSegment[] {
  if (!source || terms.length === 0) return [{ text: source }]
  const candidates: { needle: string; lower: string; term: ResearchGlossaryTerm }[] = []
  for (const term of terms) {
    const rawKeys = [term.canonicalTerm, ...(term.aliases ?? [])]
    for (const raw of rawKeys) {
      const clean = raw.trim()
      if (clean.length >= 2) {
        candidates.push({ needle: clean, lower: clean.toLowerCase(), term })
      }
    }
  }
  candidates.sort((a, b) => b.needle.length - a.needle.length)
  if (candidates.length === 0) return [{ text: source }]

  const lowerSource = source.toLowerCase()
  const segments: GlossaryTextSegment[] = []
  let cursor = 0
  let plainStart = 0

  while (cursor < source.length) {
    let matched: { len: number; term: ResearchGlossaryTerm } | undefined
    for (const cand of candidates) {
      if (!lowerSource.startsWith(cand.lower, cursor)) continue
      const prevChar = cursor > 0 ? source[cursor - 1] : undefined
      const nextChar = source[cursor + cand.needle.length]
      const asciiTerm = /^[A-Za-z0-9]/.test(cand.needle)
      if (asciiTerm && (!isWordBoundaryChar(prevChar) || !isWordBoundaryChar(nextChar))) {
        continue
      }
      matched = { len: cand.needle.length, term: cand.term }
      break
    }
    if (matched !== undefined) {
      if (cursor > plainStart) {
        segments.push({ text: source.slice(plainStart, cursor) })
      }
      segments.push({
        text: source.slice(cursor, cursor + matched.len),
        term: matched.term,
      })
      cursor += matched.len
      plainStart = cursor
    } else {
      cursor += 1
    }
  }
  if (plainStart < source.length) {
    segments.push({ text: source.slice(plainStart) })
  }
  return segments
}

export function buildFallbackGlossaryTerm(
  rawTerm: string,
  material?: ResearchMaterial
): ResearchGlossaryTerm {
  const canonical = rawTerm.trim()
  const abbrHit = material?.tableNotes?.abbreviations?.find(
    (item) => item.abbr.toLowerCase() === canonical.toLowerCase()
  )
  if (abbrHit !== undefined) {
    return {
      termKey: canonical.toLowerCase(),
      canonicalTerm: canonical,
      zhShortTitle: abbrHit.expansionZh ?? abbrHit.expansionEn,
      zhExplanation: `${canonical} 全称为 ${abbrHit.expansionEn}${abbrHit.expansionZh ? `（${abbrHit.expansionZh}）` : ""}，提取自当前表格底部表注缩写定义。`,
      sourceType: "table_notes",
      baiduUrl: baiduBaikeUrl(abbrHit.expansionEn),
      ...(material?.paperTitle !== undefined ? { sourcePaperTitle: material.paperTitle } : {}),
    }
  }
  return {
    termKey: canonical.toLowerCase(),
    canonicalTerm: canonical,
    zhShortTitle: `${canonical}（论文语境词条）`,
    zhExplanation: `结合《${material?.paperTitle ?? "当前论文"}》图注与多模态上下文整理：${canonical} 为该图表涉及的关键专业概念，可进一步跳转百度百科核对通用定义。`,
    sourceType: "paper_context",
    baiduUrl: baiduBaikeUrl(canonical),
    ...(material?.paperTitle !== undefined ? { sourcePaperTitle: material.paperTitle } : {}),
  }
}

export function buildCompareAiPrompt(materials: readonly ResearchMaterial[]): string {
  const header = `请横向对比以下 ${materials.length} 幅科研图表，梳理方法机制差异、指标升降得失与潜在研究空白：`
  const rows = materials.map((item, index) => {
    const label = item.summaryTagZh ?? item.title
    const cap = item.captionZh ?? item.caption
    return `${index + 1}. 【${label}】(${item.paperTitle ?? "未命名论文"}${item.page !== undefined ? ` P.${item.page}` : ""})：${cap}`
  })
  return [header, ...rows].join("\n")
}
