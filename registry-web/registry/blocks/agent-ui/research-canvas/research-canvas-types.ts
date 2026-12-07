import type { CanvasAdvisorSuggestion } from "@/registry/ui/canvas-advisor-popover"
import type {
  CanvasArtifactKind,
  CanvasArtifactStatus,
} from "@/registry/ui/canvas-artifact-node"
import type { CanvasTopicRule } from "@/registry/ui/canvas-context-wing"
import type {
  CanvasProposalKind,
  CanvasProposalState,
} from "@/registry/ui/canvas-proposal-card"
import type { CanvasQuestionStatus } from "@/registry/ui/canvas-question-node"
import type {
  CanvasDisplayMode,
} from "@/registry/ui/canvas-viewport-hud"

export type ResearchCanvasEdgeKind =
  | "derives"
  | "evidences"
  | "tests"
  | "questions"
  | "synthesizes"

export interface ResearchQuestionVersion {
  id: string
  version: string
  timestampLabel: string
  statement: string
  evolutionReason: string
  what: string
  why: string
  howToVerify: string
  evidenceIds: string[]
  /** 从该版本直接派生出的下游问题 ID 或产出 ID */
  spawnedIds: string[]
}

export interface ResearchQuestionNodeData {
  id: string
  title: string
  status: CanvasQuestionStatus
  agentLabel?: string
  progressSummary: string
  /** 当前最新版本号由 versions 最后一项决定 */
  versions: ResearchQuestionVersion[]
  /** 关联的独立协作支撑/产物节点 ID 列表（N:M） */
  linkedArtifactIds: string[]
  /** 上游科学问题 ID（宏观骨架连线与演进轨道左翼） */
  upstreamQuestionIds: string[]
  /** 宏观画布中由 Agent 维护的锁定坐标 */
  x: number
  y: number
}

export interface ResearchArtifactNodeData {
  id: string
  kind: CanvasArtifactKind
  title: string
  status: CanvasArtifactStatus
  summary: string
  /** 该协作节点关联的科学问题 ID（支持多对多） */
  questionIds: string[]
  /** 当 kind="deliverable" 时，记录其框选溯源的源节点 ID（问题或支撑节点） */
  sourceNodeIds?: string[]
  /** 右侧工作台详情正文段落 */
  detailParagraphs: string[]
  /** 可回溯出处标签 */
  citations?: string[]
  /** 宏观完全展开态下的默认锁定坐标 */
  x: number
  y: number
}

export interface ResearchCanvasEdgeData {
  id: string
  source: string
  target: string
  kind: ResearchCanvasEdgeKind
}

export interface ResearchTopicContext {
  id: string
  title: string
  overview: string
  minutes: string[]
  rules: CanvasTopicRule[]
}

export type DrawerModuleId = "surveys" | "papers" | "experiments" | "deliverables"

export interface DrawerPaperRecord {
  id: string
  title: string
  authors: string
  venue: string
  year: number
  parsed: boolean
  summary: string
}

export interface DrawerTabItem {
  id: string
  moduleId: DrawerModuleId
  title: string
  subtitle?: string
  paragraphs: string[]
  citations?: string[]
  /** 若该页签对应一个整体模块抽屉，可展示条目清单 */
  artifactKindFilter?: CanvasArtifactKind
  isPaperLibrary?: boolean
}

export interface CanvasProposalItem {
  id: string
  kind: CanvasProposalKind
  title: string
  summary: string
  highlights: string[]
  state: CanvasProposalState
  /** 针对哪个问题演进，或由哪些节点合成 */
  targetQuestionId?: string
  sourceNodeIds?: string[]
  /** 采纳后写入的新版本表述 / 新下游问题标题 / 新产出标题 */
  payloadTitle: string
  payloadDetail: string
}

export interface EphemeralChatMessage {
  id: string
  role: "user" | "assistant"
  text: string
  proposalId?: string
}

export interface ResearchQuestionCanvasProps {
  /** 课题上下文（左翼概览、纪要与自动注入规矩） */
  topic?: ResearchTopicContext
  /** 科学问题节点列表 */
  questions?: ResearchQuestionNodeData[]
  /** 独立协作支撑与产物节点列表（绝不包含原始未加工 PDF） */
  artifacts?: ResearchArtifactNodeData[]
  /** 节点间有向关系边 */
  edges?: ResearchCanvasEdgeData[]
  /** 论文库原始文献（仅位于右侧工作台“论文库”模块，绝不上画布） */
  papers?: DrawerPaperRecord[]
  /** 顶部小准总秘书态势诊断与建议 */
  advisorDiagnosis?: string
  advisorSuggestions?: CanvasAdvisorSuggestion[]
  /** 初始显示档位：默认“完全展开”，可在设置或 HUD 切至“问题骨架” */
  defaultDisplayMode?: CanvasDisplayMode
  /** 受控显示档位 */
  displayMode?: CanvasDisplayMode
  onDisplayModeChange?: (mode: CanvasDisplayMode) => void
  /** 是否渲染顶部双视图外框壳（[对话 | 画布] + 画布态专属小准总秘书）；嵌入已有顶栏时可设为 false */
  showShellHeader?: boolean
  /** 初始视图（仅当 showShellHeader=true 时生效） */
  defaultShellView?: "dialogue" | "canvas"
  /** 是否默认展开左翼课题规矩（默认展开，可随时收起为细耳标） */
  defaultWingCollapsed?: boolean
  /** 点击节点在外部打开详情的回调 */
  onOpenArtifactExternal?: (artifactId: string) => void
  className?: string
}
