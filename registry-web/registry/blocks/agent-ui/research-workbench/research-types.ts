import type { ReactNode } from "react"

/** 科研工作台的数据模型。字段说明见 Werden-Science 的 research-workbench-contract。 */

export type ResearchScreen =
  | "home"
  | "stream"
  | "canvas"
  | "library"
  | "capabilities"
  | "settings"
  | "profile"
  | "dossier"
  | "onboarding"

export type ResearchSkin = "studio" | "caffeine" | "mono"
export type ResearchColorMode = "light" | "dark"
export type ResearchDensity = "compact" | "default" | "comfortable"
export type ResearchAgentKind = "auto" | "specialist" | "custom"
export type ResearchNodeKind =
  | "survey"
  | "idea"
  | "experiment"
  | "manuscript"
  | "patent"
  | "deck"
export type ResearchNodeState = "idle" | "running" | "attention" | "done" | "failed"
export type ResearchEdgeKind =
  | "derives"
  | "evidences"
  | "tests"
  | "questions"
  | "inspires"
  | "cites"
export type CapabilitySlot = "core" | "cabin" | "wing" | "hardpoint"
export type CapabilityKind = "persona" | "skill" | "mcp" | "prompt"
export type Readiness = "ready" | "missing" | "failed"

export interface ResearchAgent {
  id: string
  name: string
  role: string
  kind: ResearchAgentKind
  description: string
}

export interface ResearchSession {
  id: string
  title: string
  updatedLabel: string
}

export interface ResearchNode {
  id: string
  topicId: string
  title: string
  kind: ResearchNodeKind
  state: ResearchNodeState
  sessionCount: number
  sessions: ResearchSession[]
}

export interface ResearchTopic {
  id: string
  title: string
  summary: string
  nodes: ResearchNode[]
}

export interface ResearchEdge {
  id: string
  source: string
  target: string
  kind: ResearchEdgeKind
}

export interface ResearchQuickAction {
  id: string
  label: string
  prompt: string
}

export interface ResearchInspiration {
  id: string
  title: string
  summary: string
  topicId: string
}

export interface ResearchDetailTab {
  id: string
  kind: "survey" | "paper" | "material" | "idea"
  title: string
  sourceLabel: string
  paragraphs: string[]
}

export interface ResearchArtifact {
  id: string
  kind: string
  title: string
  summary: string
  tabId: string
}

export interface ResearchMaterial {
  id: string
  title: string
  kind: "figure" | "table" | "method"
  caption: string
  topicId: string
}

export interface ResearchRetrieval {
  mode: "keyword" | "semantic" | "image"
  degraded: boolean
  reason?: string
}

export interface CapabilityModule {
  id: string
  slot: CapabilitySlot
  kind: CapabilityKind
  title: string
  summary: string
}

export interface ReadinessCheck {
  id: string
  label: string
  status: Readiness
  detail: string
}

export interface ResearchGraphNode {
  id: string
  topicId: string
  title: string
  kind: ResearchNodeKind | "topic"
  state: ResearchNodeState
  sessionCount: number
  x: number
  y: number
}

export interface ResearchSidebarProps {
  collapsed: boolean
  topics: ResearchTopic[]
  activeTopicId?: string
  screen: ResearchScreen
  userName: string
  onScreenChange: (screen: ResearchScreen) => void
  onTopicChange: (topicId: string) => void
  onOpenSession: (sessionId: string) => void
  onExit: () => void
  className?: string
}

export interface ResearchTopbarProps {
  agents: ResearchAgent[]
  activeAgentId: string
  onActiveAgentChange: (agent: ResearchAgent) => void
  screen: ResearchScreen
  showViewPill: boolean
  detailOpen: boolean
  detailMode: "side" | "full"
  onScreenChange: (screen: ResearchScreen) => void
  onDetailOpenChange: (open: boolean) => void
  onDetailModeChange: (mode: "side" | "full") => void
  onOpenNavigation?: () => void
  className?: string
}

export interface ResearchHomeProps {
  userName: string
  agentName: string
  composer: ReactNode
  quickActions: ResearchQuickAction[]
  topics: ResearchTopic[]
  inspirations: ResearchInspiration[]
  onQuickPrompt: (prompt: string) => void
  onTopicChange: (topicId: string) => void
  className?: string
}

export interface ResearchOnboardingProps {
  checks: ReadinessCheck[]
  onClose: () => void
}

export interface ResearchSettingsProps {
  skin: ResearchSkin
  colorMode: ResearchColorMode
  density: ResearchDensity
  onSkinChange: (skin: ResearchSkin) => void
  onColorModeChange: (mode: ResearchColorMode) => void
  onDensityChange: (density: ResearchDensity) => void
}

export interface ResearchProfileProps {
  userName: string
  role: string
  topicCount: number
}

export interface ResearchDossierProps {
  headline: string
  interests: string[]
  topics: ResearchTopic[]
}

export interface ResearchCanvasViewProps {
  topics: ResearchTopic[]
  edges: ResearchEdge[]
  graphNodes: ResearchGraphNode[]
  scope: "global" | "topic"
  activeTopicId?: string
  onScopeChange: (scope: "global" | "topic") => void
  onOpenNode: (nodeId: string) => void
  onStartConversation: () => void
  className?: string
}

export interface ResearchDockProps {
  thread: ReactNode
  composer: ReactNode
  onExpand: () => void
  className?: string
}

export interface ResearchDetailProps {
  open: boolean
  mode: "side" | "full"
  width: number
  tabs: ResearchDetailTab[]
  activeTabId?: string
  onActiveTabChange: (tabId: string) => void
  onCloseTab: (tabId: string) => void
  onClose: () => void
  onModeChange: (mode: "side" | "full") => void
  onWidthChange: (width: number) => void
  className?: string
}

export interface ResearchLibraryProps {
  materials: ResearchMaterial[]
  retrieval: ResearchRetrieval
  onOpenMaterial: (materialId: string) => void
  className?: string
}

export interface ResearchCapabilitiesProps {
  modules: CapabilityModule[]
  selectedId?: string
  onSelect: (moduleId: string) => void
  className?: string
}

export interface ResearchWorkbenchProps {
  className?: string
  userName?: string
  demo?: boolean
  collapsed?: boolean
  agents?: ResearchAgent[]
  topics?: ResearchTopic[]
  edges?: ResearchEdge[]
  graphNodes?: ResearchGraphNode[]
  quickActions?: ResearchQuickAction[]
  inspirations?: ResearchInspiration[]
  materials?: ResearchMaterial[]
  retrieval?: ResearchRetrieval
  modules?: CapabilityModule[]
  checks?: ReadinessCheck[]
  dossierHeadline?: string
  dossierInterests?: string[]
  composer: ReactNode
  thread?: ReactNode
  screen?: ResearchScreen
  activeAgentId?: string
  activeTopicId?: string
  detailOpen?: boolean
  detailMode?: "side" | "full"
  detailWidth?: number
  detailTabs?: ResearchDetailTab[]
  activeDetailTabId?: string
  canvasScope?: "global" | "topic"
  skin?: ResearchSkin
  colorMode?: ResearchColorMode
  density?: ResearchDensity
  onScreenChange?: (screen: ResearchScreen) => void
  onActiveAgentChange?: (agent: ResearchAgent) => void
  onTopicChange?: (topicId: string) => void
  onOpenSession?: (sessionId: string) => void
  onDetailOpenChange?: (open: boolean) => void
  onDetailModeChange?: (mode: "side" | "full") => void
  onDetailWidthChange?: (width: number) => void
  onDetailTabsChange?: (tabs: ResearchDetailTab[]) => void
  onActiveDetailTabChange?: (tabId: string) => void
  onCanvasScopeChange?: (scope: "global" | "topic") => void
  onSkinChange?: (skin: ResearchSkin) => void
  onColorModeChange?: (mode: ResearchColorMode) => void
  onDensityChange?: (density: ResearchDensity) => void
  onExit?: () => void
  onQuickPrompt?: (prompt: string) => void
  sidebarHost?: HTMLElement | null
  stageHost?: HTMLElement | null
}
