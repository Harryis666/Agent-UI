"use client"

import * as React from "react"
import {
  PanelRightOpenIcon,
  SendHorizontalIcon,
  SparklesIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  CanvasAdvisorPopover,
  type CanvasAdvisorSuggestion,
} from "@/registry/ui/canvas-advisor-popover"
import { CanvasArtifactNode } from "@/registry/ui/canvas-artifact-node"
import { CanvasContextWing } from "@/registry/ui/canvas-context-wing"
import { CanvasQuestionNode } from "@/registry/ui/canvas-question-node"
import {
  CanvasSelectionBar,
  type CanvasSynthesisFormat,
} from "@/registry/ui/canvas-selection-bar"
import {
  CanvasViewportHud,
  type CanvasDisplayMode,
} from "@/registry/ui/canvas-viewport-hud"
import { PortalContainerProvider } from "@/registry/ui/portal-container"

import {
  DEMO_ADVISOR_DIAGNOSIS,
  DEMO_ADVISOR_SUGGESTIONS,
  DEMO_ARTIFACTS,
  DEMO_CANVAS_EDGES,
  DEMO_PAPERS,
  DEMO_QUESTIONS,
  DEMO_TOPIC_CONTEXT,
} from "./research-canvas-data"
import { ResearchCanvasDrawer } from "./research-canvas-drawer"
import { ResearchCanvasEphemeralChat } from "./research-canvas-ephemeral-chat"
import { ResearchCanvasTrack } from "./research-canvas-track"
import type {
  CanvasProposalItem,
  DrawerModuleId,
  DrawerTabItem,
  EphemeralChatMessage,
  ResearchArtifactNodeData,
  ResearchCanvasEdgeData,
  ResearchQuestionCanvasProps,
  ResearchQuestionNodeData,
  ResearchTopicContext,
} from "./research-canvas-types"

interface ViewState {
  x: number
  y: number
  k: number
}

interface MarqueeRect {
  startX: number
  startY: number
  currentX: number
  currentY: number
}

interface CanvasSnapshot {
  questions: ResearchQuestionNodeData[]
  artifacts: ResearchArtifactNodeData[]
  edges: ResearchCanvasEdgeData[]
}

const QUESTION_CARD_W = 292
const QUESTION_CARD_H = 104
const QUESTION_EXPANDED_H = 496
const ARTIFACT_CARD_W = 252
const ARTIFACT_CARD_H = 156
const MIN_SCALE = 0.42
const MAX_SCALE = 1.65
const ZOOM_STEP = 1.18

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function edgeRelationLabel(kind: ResearchCanvasEdgeData["kind"]): string {
  switch (kind) {
    case "derives":
      return "演进"
    case "evidences":
      return "支撑"
    case "tests":
      return "验证"
    case "questions":
      return "质疑"
    case "synthesizes":
      return "合成"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function artifactKindLabel(kind: ResearchArtifactNodeData["kind"]): string {
  switch (kind) {
    case "survey":
      return "文献调研"
    case "experiment":
      return "实验结论"
    case "hypothesis":
      return "灵感假设"
    case "deliverable":
      return "产出 Object"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function moduleTabTemplate(moduleId: DrawerModuleId): DrawerTabItem {
  switch (moduleId) {
    case "surveys":
      return {
        id: "module-surveys",
        moduleId: "surveys",
        title: "文献调研",
        subtitle: "本课题全部已沉淀的调研与灵感假设",
        paragraphs: [],
        artifactKindFilter: "survey",
      }
    case "papers":
      return {
        id: "module-papers",
        moduleId: "papers",
        title: "论文库",
        paragraphs: [],
        isPaperLibrary: true,
      }
    case "experiments":
      return {
        id: "module-experiments",
        moduleId: "experiments",
        title: "实验与数据",
        subtitle: "本课题全部仿真与对照实验结论",
        paragraphs: [],
        artifactKindFilter: "experiment",
      }
    case "deliverables":
      return {
        id: "module-deliverables",
        moduleId: "deliverables",
        title: "产出工坊",
        subtitle: "由画布节点框选合成的结构化报告、PPT 与段落快照",
        paragraphs: [],
        artifactKindFilter: "deliverable",
      }
    default: {
      const unreachable: never = moduleId
      return unreachable
    }
  }
}

/**
 * 科研科学问题演进画布复合块（ResearchQuestionCanvas）。
 *
 * 核心产品能力：
 * 1. 双视图极简顶栏（[ 对话 | 画布 ]）：对话视图无顶部灵动岛；画布视图顶部中央配备小准总秘书浮层；
 * 2. 双显示档位：默认“完全展开”（问题骨架 + 独立协作节点，不含原始 PDF），可切换“问题骨架”（仅显骨架，点击问题展开三要素并从底部浮现关联节点）；
 * 3. 纵向演进轨道：点击“进入演进轨道”下钻至三栏视图，中央 ≥55% 展示自上而下虚线折叠历史版本与当前理解；
 * 4. 坐标防误触与半自动协作：用户自由平移缩放与虚线框选，坐标由 Agent 托管；选中节点开启独立刷新上下文临时对话，采纳幽灵态建议后写入画布并支持撤销；
 * 5. 右侧工作台抽屉：未点模块时顶部无 Tab，仅展示纵向大圆角模块入口；点选模块或节点后动态打开可关闭页签。
 */
function ResearchQuestionCanvas({
  topic: topicProp = DEMO_TOPIC_CONTEXT,
  questions: questionsProp = DEMO_QUESTIONS,
  artifacts: artifactsProp = DEMO_ARTIFACTS,
  edges: edgesProp = DEMO_CANVAS_EDGES,
  papers = DEMO_PAPERS,
  advisorDiagnosis = DEMO_ADVISOR_DIAGNOSIS,
  advisorSuggestions = DEMO_ADVISOR_SUGGESTIONS,
  defaultDisplayMode = "expanded",
  displayMode: displayModeProp,
  onDisplayModeChange,
  showShellHeader = true,
  defaultShellView = "canvas",
  defaultWingCollapsed = false,
  onOpenArtifactExternal,
  className,
}: ResearchQuestionCanvasProps) {
  const [portalEl, setPortalEl] = React.useState<HTMLElement | null>(null)
  const [shellView, setShellView] = React.useState<"dialogue" | "canvas">(
    defaultShellView
  )
  const [internalDisplayMode, setInternalDisplayMode] =
    React.useState<CanvasDisplayMode>(defaultDisplayMode)
  const displayMode = displayModeProp ?? internalDisplayMode

  const [topic, setTopic] = React.useState<ResearchTopicContext>(topicProp)
  const [questions, setQuestions] =
    React.useState<ResearchQuestionNodeData[]>(questionsProp)
  const [artifacts, setArtifacts] =
    React.useState<ResearchArtifactNodeData[]>(artifactsProp)
  const [edges, setEdges] = React.useState<ResearchCanvasEdgeData[]>(edgesProp)
  const [undoStack, setUndoStack] = React.useState<CanvasSnapshot[]>([])

  const [wingCollapsed, setWingCollapsed] = React.useState(defaultWingCollapsed)
  const [expandedQuestionId, setExpandedQuestionId] = React.useState<
    string | null
  >(null)
  const [trackQuestionId, setTrackQuestionId] = React.useState<string | null>(
    null
  )
  const [selectedIds, setSelectedIds] = React.useState<string[]>([])
  const [hoveredDeliverableId, setHoveredDeliverableId] = React.useState<
    string | null
  >(null)
  const [boxSelectActive, setBoxSelectActive] = React.useState(false)
  const [marquee, setMarquee] = React.useState<MarqueeRect | null>(null)

  // 临时对话状态（每次针对所选节点独立刷新）
  const [chatOpen, setChatOpen] = React.useState(false)
  const [chatNodeIds, setChatNodeIds] = React.useState<string[]>([])
  const [chatMessages, setChatMessages] = React.useState<EphemeralChatMessage[]>(
    []
  )
  const [proposals, setProposals] = React.useState<CanvasProposalItem[]>([])

  // 右侧工作台抽屉状态
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [drawerTabs, setDrawerTabs] = React.useState<DrawerTabItem[]>([])
  const [activeDrawerTabId, setActiveDrawerTabId] = React.useState<
    string | undefined
  >(undefined)

  // 纯净对话视图的冷启动演示流
  const [dialogueDraft, setDialogueDraft] = React.useState("")
  const [dialogueLog, setDialogueLog] = React.useState<
    { id: string; role: "user" | "assistant"; text: string }[]
  >([
    {
      id: "d-1",
      role: "user",
      text: "帮我调研一下临近空间乘波体前缘钝化后升阻比为什么掉得这么厉害，然后梳成科学问题放上画布。",
    },
    {
      id: "d-2",
      role: "assistant",
      text: "已完成冷启动拆解：共沉淀 4 个递进科学问题（Q1→Q2→Q3/Q4）及 4 个独立协作支撑/产出节点，原始 3 篇文献已归档进右侧论文库。随时切至「画布」展开全景或下钻演进轨道。",
    },
  ])

  // 画布平移与缩放
  const [viewportEl, setViewportEl] = React.useState<HTMLDivElement | null>(null)
  const layerRef = React.useRef<HTMLDivElement | null>(null)
  const viewRef = React.useRef<ViewState>({ x: 40, y: 24, k: 0.84 })
  const panRef = React.useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)
  const marqueeRef = React.useRef<{
    pointerId: number
    startX: number
    startY: number
  } | null>(null)
  const [zoomPercent, setZoomPercent] = React.useState(84)
  const [statusNotice, setStatusNotice] = React.useState("")

  function setDisplayMode(next: CanvasDisplayMode) {
    if (displayModeProp === undefined) setInternalDisplayMode(next)
    onDisplayModeChange?.(next)
  }

  const applyView = React.useCallback((next: ViewState, animate: boolean) => {
    viewRef.current = next
    const layer = layerRef.current
    if (layer) {
      layer.dataset.animate = animate ? "true" : "false"
      layer.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.k})`
    }
    setZoomPercent(Math.round(next.k * 100))
  }, [])

  const zoomAt = React.useCallback(
    (factor: number, anchor: { x: number; y: number }, animate: boolean) => {
      const current = viewRef.current
      const k = clamp(current.k * factor, MIN_SCALE, MAX_SCALE)
      if (k === current.k) return
      const worldX = (anchor.x - current.x) / current.k
      const worldY = (anchor.y - current.y) / current.k
      applyView(
        { x: anchor.x - worldX * k, y: anchor.y - worldY * k, k },
        animate
      )
    },
    [applyView]
  )

  // 骨架收纳模式下：点击某个科学问题后，从下方平滑浮现与其关联的独立节点（2 列宽绰防重叠排布，避让展开态问题卡）
  const expandedQuestion = React.useMemo(
    () => questions.find((q) => q.id === expandedQuestionId),
    [questions, expandedQuestionId]
  )

  const revealedArtifacts = React.useMemo(() => {
    if (displayMode !== "skeleton" || !expandedQuestion) return []
    const linked = artifacts.filter((art) =>
      expandedQuestion.linkedArtifactIds.includes(art.id)
    )
    const cols = Math.min(2, Math.max(1, linked.length))
    const colGap = ARTIFACT_CARD_W + 32
    const rowGap = ARTIFACT_CARD_H + 28
    const baseY = expandedQuestion.y + QUESTION_EXPANDED_H + 56
    return linked.map((art, index) => {
      const col = index % cols
      const row = Math.floor(index / cols)
      const rowCount = Math.min(cols, linked.length - row * cols)
      const startX = expandedQuestion.x - ((rowCount - 1) * colGap) / 2
      return {
        artifact: art,
        x: startX + col * colGap,
        y: baseY + row * rowGap,
      }
    })
  }, [displayMode, expandedQuestion, artifacts])

  const renderedArtifacts = React.useMemo(() => {
    if (displayMode === "expanded") {
      return artifacts.map((art) => ({
        artifact: art,
        x: art.x,
        y: art.y,
        revealed: false,
      }))
    }
    return revealedArtifacts.map((item) => ({
      artifact: item.artifact,
      x: item.x,
      y: item.y,
      revealed: true,
    }))
  }, [displayMode, artifacts, revealedArtifacts])

  const fitCanvas = React.useCallback(
    (animate: boolean) => {
      if (!viewportEl || questions.length === 0) return
      const rect = viewportEl.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const leftReserve = wingCollapsed ? 64 : 296
      const availW = Math.max(300, rect.width - leftReserve - 40)
      const availH = Math.max(240, rect.height - 120)

      const visiblePts = [
        ...questions.map((q) => ({
          x: q.x,
          y:
            q.id === expandedQuestionId
              ? q.y + (QUESTION_EXPANDED_H - QUESTION_CARD_H) / 2
              : q.y,
          w: QUESTION_CARD_W,
          h: q.id === expandedQuestionId ? QUESTION_EXPANDED_H : QUESTION_CARD_H,
        })),
        ...renderedArtifacts.map((item) => ({
          x: item.x,
          y: item.y,
          w: ARTIFACT_CARD_W,
          h: ARTIFACT_CARD_H,
        })),
      ]
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const p of visiblePts) {
        minX = Math.min(minX, p.x - p.w / 2)
        maxX = Math.max(maxX, p.x + p.w / 2)
        minY = Math.min(minY, p.y - p.h / 2)
        maxY = Math.max(maxY, p.y + p.h / 2)
      }
      const boundsW = Math.max(240, maxX - minX + 96)
      const boundsH = Math.max(240, maxY - minY + 96)
      const k = clamp(Math.min(availW / boundsW, availH / boundsH), MIN_SCALE, 0.92)
      const centerX = (minX + maxX) / 2
      const centerY = (minY + maxY) / 2
      applyView(
        {
          x: leftReserve + availW / 2 - centerX * k,
          y: 22 + availH / 2 - centerY * k,
          k,
        },
        animate
      )
    },
    [viewportEl, questions, renderedArtifacts, expandedQuestionId, wingCollapsed, applyView]
  )

  React.useLayoutEffect(() => {
    if (shellView === "canvas" && trackQuestionId === null) {
      fitCanvas(false)
    }
  }, [shellView, trackQuestionId, displayMode, expandedQuestionId, drawerOpen, wingCollapsed, viewportEl, fitCanvas])

  React.useEffect(() => {
    if (!viewportEl) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = viewportEl.getBoundingClientRect()
      const factor = Math.exp(-event.deltaY * 0.0014)
      zoomAt(
        factor,
        { x: event.clientX - rect.left, y: event.clientY - rect.top },
        false
      )
    }
    viewportEl.addEventListener("wheel", onWheel, { passive: false })
    return () => viewportEl.removeEventListener("wheel", onWheel)
  }, [viewportEl, zoomAt])

  // 当前所有可见节点坐标映射（用于 SVG 边与溯源虚线光环计算）
  const nodePositions = React.useMemo(() => {
    const map = new Map<string, { x: number; y: number; w: number; h: number }>()
    for (const q of questions) {
      const isExpanded = q.id === expandedQuestionId
      map.set(q.id, {
        x: q.x,
        y: isExpanded ? q.y + (QUESTION_EXPANDED_H - QUESTION_CARD_H) / 2 : q.y,
        w: QUESTION_CARD_W,
        h: isExpanded ? QUESTION_EXPANDED_H : QUESTION_CARD_H,
      })
    }
    for (const item of renderedArtifacts) {
      map.set(item.artifact.id, {
        x: item.x,
        y: item.y,
        w: ARTIFACT_CARD_W,
        h: ARTIFACT_CARD_H,
      })
    }
    return map
  }, [questions, renderedArtifacts, expandedQuestionId])

  const hoveredDeliverable = React.useMemo(
    () =>
      artifacts.find(
        (item) => item.id === hoveredDeliverableId && item.kind === "deliverable"
      ),
    [artifacts, hoveredDeliverableId]
  )

  const highlightedSourceSet = React.useMemo(() => {
    if (!hoveredDeliverable?.sourceNodeIds) return new Set<string>()
    return new Set([hoveredDeliverable.id, ...hoveredDeliverable.sourceNodeIds])
  }, [hoveredDeliverable])

  // 计算悬停产物时的虚线溯源包络框（Source Aura）
  const sourceAuraBox = React.useMemo(() => {
    if (highlightedSourceSet.size < 2) return null
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const id of highlightedSourceSet) {
      const box = nodePositions.get(id)
      if (!box) continue
      minX = Math.min(minX, box.x - box.w / 2)
      maxX = Math.max(maxX, box.x + box.w / 2)
      minY = Math.min(minY, box.y - box.h / 2)
      maxY = Math.max(maxY, box.y + box.h / 2)
    }
    if (!Number.isFinite(minX)) return null
    const padX = 26
    const padY = 28
    return {
      x: minX - padX,
      y: minY - padY,
      width: maxX - minX + padX * 2,
      height: maxY - minY + padY * 2,
    }
  }, [highlightedSourceSet, nodePositions])

  const visibleEdges = React.useMemo(() => {
    return edges.filter(
      (edge) => nodePositions.has(edge.source) && nodePositions.has(edge.target)
    )
  }, [edges, nodePositions])

  // 右侧抽屉交互
  function openDrawerTab(tab: DrawerTabItem) {
    setDrawerTabs((prev) => {
      if (prev.some((item) => item.id === tab.id)) return prev
      return [...prev, tab]
    })
    setActiveDrawerTabId(tab.id)
    setDrawerOpen(true)
  }

  function handleOpenModule(moduleId: DrawerModuleId) {
    openDrawerTab(moduleTabTemplate(moduleId))
  }

  function handleOpenArtifact(art: ResearchArtifactNodeData) {
    onOpenArtifactExternal?.(art.id)
    const moduleMap: Record<ResearchArtifactNodeData["kind"], DrawerModuleId> = {
      survey: "surveys",
      hypothesis: "surveys",
      experiment: "experiments",
      deliverable: "deliverables",
    }
    openDrawerTab({
      id: `art-tab-${art.id}`,
      moduleId: moduleMap[art.kind],
      title: art.title,
      subtitle: artifactKindLabel(art.kind),
      paragraphs: art.detailParagraphs,
      ...(art.citations !== undefined ? { citations: art.citations } : {}),
    })
  }

  function handleCloseDrawerTab(tabId: string) {
    setDrawerTabs((prev) => {
      const next = prev.filter((item) => item.id !== tabId)
      if (activeDrawerTabId === tabId) {
        setActiveDrawerTabId(next[next.length - 1]?.id)
      }
      return next
    })
  }

  // 临时对话交互（刷新上下文）
  function startEphemeralChat(ids: string[], initialPrompt?: string) {
    if (ids.length === 0) return
    setChatNodeIds(ids)
    setChatMessages([])
    setProposals([])
    setChatOpen(true)
    if (initialPrompt) {
      sendEphemeralMessage(initialPrompt, ids)
    }
  }

  function sendEphemeralMessage(text: string, overrideNodeIds?: string[]) {
    const targetIds = overrideNodeIds ?? chatNodeIds
    const userMsg: EphemeralChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: "user",
      text,
    }
    const targetQ =
      questions.find((q) => targetIds.includes(q.id)) ?? questions[0]
    const proposalId = `prop-${Date.now()}`

    const wantsSpawn = /下游|派生|新问题/.test(text)
    const wantsSynth = /合成|汇报|PPT|报告|段落/.test(text)

    let proposal: CanvasProposalItem
    let replyText: string

    if (wantsSynth) {
      proposal = {
        id: proposalId,
        kind: "synthesize-deliverable",
        title: "合成新产出 Object：阶段综合汇报快照",
        summary: `基于当前选中的 ${targetIds.length} 个节点与 ${topic.rules.filter((r) => r.active).length} 条启用铁律，生成可溯源的结构化交付物。`,
        highlights: [
          "保留每条核心结论的原文与算例出处锚点",
          "在画布悬停该产出时自动高亮全部源节点群",
        ],
        state: "pending",
        sourceNodeIds: targetIds,
        payloadTitle: `综合产出 · ${targetQ?.title.slice(0, 12) ?? "阶段总结"}汇报`,
        payloadDetail: `围绕「${text}」由 ${targetIds.length} 个选中节点整合生成。`,
      }
      replyText =
        "已整理好产出合成方案。确认后将以独立「产出 Object」节点写入画布，并自动绑定溯源源节点："
    } else if (wantsSpawn && targetQ) {
      proposal = {
        id: proposalId,
        kind: "spawn-question",
        title: `从 ${targetQ.id.toUpperCase()} 派生新下游科学问题`,
        summary: "基于所选上下文提炼出一条独立可验证的子问题，挂接在当前问题下游。",
        highlights: [
          "不覆盖原问题表述，保持清晰上下游演进关系",
          "默认附带当前启用的课题铁律与验证路径",
        ],
        state: "pending",
        targetQuestionId: targetQ.id,
        payloadTitle: `面向「${text.slice(0, 14)}」的变曲率热流边界敏感性验证是什么？`,
        payloadDetail: `由临时对话基于 ${targetQ.id.toUpperCase()} 派生，聚焦实验边界敏感性校验。`,
      }
      replyText =
        "建议将该思考独立成一条新的下游科学问题节点，避免稀释主问题焦点："
    } else if (targetQ) {
      const nextNum = targetQ.versions.length + 1
      proposal = {
        id: proposalId,
        kind: "refine-question",
        title: `迭代 ${targetQ.id.toUpperCase()} 表述至 v${nextNum}`,
        summary: "结合本次临时对话的评价与当前证据链，收窄边界条件并保留历史版本回溯。",
        highlights: [
          `原版本 ${targetQ.versions[targetQ.versions.length - 1]?.version ?? "v1"} 将自动收纳为虚线历史胶囊`,
          "已自动校验启用中的课题铁律约束",
        ],
        state: "pending",
        targetQuestionId: targetQ.id,
        payloadTitle: `${targetQ.title.replace(/[？?]$/, "")}（已纳入宽速域与转捩边界约束）？`,
        payloadDetail: `由临时对话指令「${text.slice(0, 28)}」触发版本迭代。`,
      }
      replyText = `已按已注入的 ${topic.rules.filter((r) => r.active).length} 条课题铁律重新打磨问题表述，你可以审阅后采纳：`
    } else {
      setChatMessages((prev) => [...prev, userMsg])
      return
    }

    const aiMsg: EphemeralChatMessage = {
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: "assistant",
      text: replyText,
      proposalId,
    }
    setProposals((prev) => [...prev, proposal])
    setChatMessages((prev) => [...prev, userMsg, aiMsg])
  }

  function pushUndoSnapshot() {
    setUndoStack((prev) => [
      ...prev.slice(-9),
      { questions, artifacts, edges },
    ])
  }

  function handleUndo() {
    const latest = undoStack[undoStack.length - 1]
    if (!latest) return
    setUndoStack((prev) => prev.slice(0, -1))
    setQuestions(latest.questions)
    setArtifacts(latest.artifacts)
    setEdges(latest.edges)
    setStatusNotice("已撤销上一步画布写入")
  }

  function handleAcceptProposal(proposalId: string) {
    const proposal = proposals.find((item) => item.id === proposalId)
    if (!proposal || proposal.state !== "pending") return

    pushUndoSnapshot()

    if (proposal.kind === "refine-question" && proposal.targetQuestionId) {
      setQuestions((prev) =>
        prev.map((q) => {
          if (q.id !== proposal.targetQuestionId) return q
          const last = q.versions[q.versions.length - 1]
          const nextNum = q.versions.length + 1
          return {
            ...q,
            title: proposal.payloadTitle,
            progressSummary: `已采纳 v${nextNum} 表述更新，待同步触发验证对照。`,
            versions: [
              ...q.versions,
              {
                id: `${q.id}-v${nextNum}`,
                version: `v${nextNum}`,
                timestampLabel: "刚刚",
                statement: proposal.payloadTitle,
                evolutionReason: proposal.payloadDetail,
                what: last?.what ?? proposal.payloadTitle,
                why: last?.why ?? "纳入最新实验与文献约束，提升科学可检验性。",
                howToVerify: last?.howToVerify ?? "按课题铁律补充对照组与出处回溯。",
                evidenceIds: last?.evidenceIds ?? [],
                spawnedIds: [],
              },
            ],
          }
        })
      )
      setStatusNotice(`已写入新版本：${proposal.title}`)
    } else if (proposal.kind === "spawn-question" && proposal.targetQuestionId) {
      const parent = questions.find((q) => q.id === proposal.targetQuestionId)
      const newId = `q${questions.length + 1}`
      const newQ: ResearchQuestionNodeData = {
        id: newId,
        title: proposal.payloadTitle,
        status: "idle",
        agentLabel: "选题分身",
        progressSummary: "刚由临时对话派生，等待开启文献或实验验证。",
        linkedArtifactIds: [],
        upstreamQuestionIds: [proposal.targetQuestionId],
        x: (parent?.x ?? 600) + 360,
        y: (parent?.y ?? 160) + 170,
        versions: [
          {
            id: `${newId}-v1`,
            version: "v1",
            timestampLabel: "刚刚",
            statement: proposal.payloadTitle,
            evolutionReason: proposal.payloadDetail,
            what: proposal.payloadTitle,
            why: "承接上游关键未解风险，独立拆解验证。",
            howToVerify: "设计针对性对照组并关联可回溯文献锚点。",
            evidenceIds: [],
            spawnedIds: [],
          },
        ],
      }
      setQuestions((prev) =>
        prev
          .map((q) => {
            if (q.id !== proposal.targetQuestionId) return q
            const versions = q.versions.map((v, idx) =>
              idx === q.versions.length - 1
                ? { ...v, spawnedIds: [...v.spawnedIds, newId] }
                : v
            )
            return { ...q, versions }
          })
          .concat(newQ)
      )
      setEdges((prev) => [
        ...prev,
        {
          id: `e-${proposal.targetQuestionId}-${newId}`,
          source: proposal.targetQuestionId!,
          target: newId,
          kind: "derives",
        },
      ])
      setStatusNotice(`已派生新问题节点 ${newId.toUpperCase()}`)
    } else if (proposal.kind === "synthesize-deliverable") {
      const sourceIds =
        proposal.sourceNodeIds && proposal.sourceNodeIds.length > 0
          ? proposal.sourceNodeIds
          : selectedIds
      const newArtId = `art-deliv-${artifacts.length + 1}`
      const linkedQIds = sourceIds.filter((id) =>
        questions.some((q) => q.id === id)
      )
      const newArtifact: ResearchArtifactNodeData = {
        id: newArtId,
        kind: "deliverable",
        title: proposal.payloadTitle,
        status: "ready",
        summary: proposal.payloadDetail,
        questionIds: linkedQIds.length > 0 ? linkedQIds : [questions[0]?.id ?? "q1"],
        sourceNodeIds: sourceIds,
        detailParagraphs: [
          proposal.payloadDetail,
          `本产出由画布选区（共 ${sourceIds.length} 个节点）合成，悬停该节点可在画布上直接点亮溯源源节点群。`,
        ],
        citations: [`溯源 ${sourceIds.length} 个画布节点 · 刚刚生成`],
        x: 1080,
        y: 410 + (artifacts.filter((a) => a.kind === "deliverable").length) * 140,
      }
      setArtifacts((prev) => [...prev, newArtifact])
      setQuestions((prev) =>
        prev.map((q) =>
          newArtifact.questionIds.includes(q.id)
            ? { ...q, linkedArtifactIds: [...q.linkedArtifactIds, newArtId] }
            : q
        )
      )
      setEdges((prev) => [
        ...prev,
        ...sourceIds.slice(0, 2).map((src) => ({
          id: `e-${src}-${newArtId}`,
          source: src,
          target: newArtId,
          kind: "synthesizes" as const,
        })),
      ])
      setStatusNotice(`已合成产出 Object：${newArtifact.title}`)
    }

    setProposals((prev) =>
      prev.map((item) =>
        item.id === proposalId ? { ...item, state: "accepted" } : item
      )
    )
  }

  function handleDismissProposal(proposalId: string) {
    setProposals((prev) =>
      prev.map((item) =>
        item.id === proposalId ? { ...item, state: "dismissed" } : item
      )
    )
  }

  function handleSynthesizeSelection(format: CanvasSynthesisFormat) {
    if (selectedIds.length === 0) return
    const formatNames: Record<CanvasSynthesisFormat, string> = {
      report: "调研报告",
      slides: "组会 PPT",
      manuscript: "论文段落",
    }
    startEphemeralChat(
      selectedIds,
      `请将选中的 ${selectedIds.length} 个节点合成为一份可溯源的${formatNames[format]}`
    )
  }

  function handleAdvisorSuggestion(suggestion: CanvasAdvisorSuggestion) {
    if (suggestion.id === "sug-open-papers") {
      handleOpenModule("papers")
      return
    }
    if (suggestion.id === "sug-synth-ppt") {
      const ids = ["q1", "q2", "art-exp-1"].filter(
        (id) =>
          questions.some((q) => q.id === id) ||
          artifacts.some((a) => a.id === id)
      )
      setSelectedIds(ids)
      startEphemeralChat(ids, "请将选中的核心问题与实验结论合成一份组会 PPT 产出")
      return
    }
    const targetId = questions[1]?.id ?? questions[0]?.id
    if (targetId) {
      setSelectedIds([targetId])
      startEphemeralChat([targetId], suggestion.title)
    }
  }

  // 视口指针交互：平移 OR 虚线框选（节点坐标锁定，防止用户误拖破坏图拓扑）
  function handleViewportPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    if (
      event.target instanceof Element &&
      event.target.closest("button, article, aside, input, form, [role='toolbar']")
    ) {
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)

    if (boxSelectActive || event.shiftKey) {
      const rect = event.currentTarget.getBoundingClientRect()
      const sx = event.clientX - rect.left
      const sy = event.clientY - rect.top
      marqueeRef.current = { pointerId: event.pointerId, startX: sx, startY: sy }
      setMarquee({ startX: sx, startY: sy, currentX: sx, currentY: sy })
      return
    }

    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: viewRef.current.x,
      originY: viewRef.current.y,
    }
    event.currentTarget.dataset.panning = "true"
  }

  function handleViewportPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const m = marqueeRef.current
    if (m && m.pointerId === event.pointerId) {
      const rect = event.currentTarget.getBoundingClientRect()
      setMarquee({
        startX: m.startX,
        startY: m.startY,
        currentX: event.clientX - rect.left,
        currentY: event.clientY - rect.top,
      })
      return
    }

    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId) return
    applyView(
      {
        x: pan.originX + event.clientX - pan.startX,
        y: pan.originY + event.clientY - pan.startY,
        k: viewRef.current.k,
      },
      false
    )
  }

  function finishViewportPointer(event: React.PointerEvent<HTMLDivElement>) {
    const m = marqueeRef.current
    if (m && m.pointerId === event.pointerId) {
      marqueeRef.current = null
      const rect = event.currentTarget.getBoundingClientRect()
      const endX = event.clientX - rect.left
      const endY = event.clientY - rect.top
      const left = Math.min(m.startX, endX)
      const right = Math.max(m.startX, endX)
      const top = Math.min(m.startY, endY)
      const bottom = Math.max(m.startY, endY)
      setMarquee(null)

      if (right - left > 12 || bottom - top > 12) {
        const view = viewRef.current
        const wLeft = (left - view.x) / view.k
        const wRight = (right - view.x) / view.k
        const wTop = (top - view.y) / view.k
        const wBottom = (bottom - view.y) / view.k
        const hitIds: string[] = []
        for (const [id, box] of nodePositions.entries()) {
          const overlaps =
            box.x + box.w / 2 >= wLeft &&
            box.x - box.w / 2 <= wRight &&
            box.y + box.h / 2 >= wTop &&
            box.y - box.h / 2 <= wBottom
          if (overlaps) hitIds.push(id)
        }
        setSelectedIds(hitIds)
        setBoxSelectActive(false)
      }
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      return
    }

    const pan = panRef.current
    if (!pan || pan.pointerId !== event.pointerId) return
    panRef.current = null
    delete event.currentTarget.dataset.panning
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function toggleNodeSelection(id: string, additive: boolean) {
    setSelectedIds((prev) => {
      if (additive) {
        return prev.includes(id)
          ? prev.filter((item) => item !== id)
          : [...prev, id]
      }
      return [id]
    })
  }

  const selectionItems = React.useMemo(() => {
    const out: { id: string; title: string; kindLabel: string }[] = []
    for (const id of selectedIds) {
      const q = questions.find((item) => item.id === id)
      if (q) {
        out.push({ id: q.id, title: q.title, kindLabel: "问题" })
        continue
      }
      const art = artifacts.find((item) => item.id === id)
      if (art) {
        out.push({
          id: art.id,
          title: art.title,
          kindLabel: artifactKindLabel(art.kind),
        })
      }
    }
    return out
  }, [selectedIds, questions, artifacts])

  const chatContextNodes = React.useMemo(() => {
    const out: { id: string; title: string; kindLabel: string }[] = []
    for (const id of chatNodeIds) {
      const q = questions.find((item) => item.id === id)
      if (q) {
        out.push({ id: q.id, title: q.title, kindLabel: "问题" })
        continue
      }
      const art = artifacts.find((item) => item.id === id)
      if (art) {
        out.push({
          id: art.id,
          title: art.title,
          kindLabel: artifactKindLabel(art.kind),
        })
      }
    }
    return out
  }, [chatNodeIds, questions, artifacts])

  const trackQuestion = React.useMemo(
    () =>
      trackQuestionId !== null
        ? questions.find((q) => q.id === trackQuestionId)
        : undefined,
    [questions, trackQuestionId]
  )

  const runningSubagentCount = React.useMemo(
    () =>
      questions.filter((q) => q.status === "running").length +
      artifacts.filter((a) => a.status === "running").length,
    [questions, artifacts]
  )

  const activeRuleCount = React.useMemo(
    () => topic.rules.filter((rule) => rule.active).length,
    [topic.rules]
  )

  function handleContainerKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      if (undoStack.length > 0) {
        event.preventDefault()
        handleUndo()
      }
    } else if (event.key === "Escape") {
      if (chatOpen) setChatOpen(false)
      else if (boxSelectActive) setBoxSelectActive(false)
      else if (selectedIds.length > 0) setSelectedIds([])
    }
  }

  function handleDialogueSubmit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = dialogueDraft.trim()
    if (!trimmed) return
    setDialogueLog((prev) => [
      ...prev,
      { id: `du-${prev.length}`, role: "user", text: trimmed },
      {
        id: `da-${prev.length}`,
        role: "assistant",
        text: `收到「${trimmed.slice(0, 28)}」。你可以继续在纯净对话中构思冷启动问题，或切回「画布」审阅节点拓扑与演进轨道。`,
      },
    ])
    setDialogueDraft("")
  }

  const effectiveView = showShellHeader ? shellView : "canvas"

  return (
    <PortalContainerProvider container={portalEl}>
      <div
        data-slot="block-research-question-canvas"
        data-view={effectiveView}
        data-display-mode={displayMode}
        onKeyDown={handleContainerKeyDown}
        className={cn(
          "@container/canvas relative flex h-full min-h-96 w-full flex-col overflow-hidden rounded-2xl border border-border bg-background text-foreground",
          className
        )}
      >
        {/* 顶栏（仅双视图胶囊：[ 对话 | 画布 ]；对话态无小准浮层，画布态中央提供小准总秘书） */}
        {showShellHeader ? (
          <header
            data-slot="research-question-canvas-header"
            className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-border/70 bg-sidebar px-3.5 text-sidebar-foreground"
          >
            <div className="flex min-w-0 items-center gap-2">
              <div
                role="radiogroup"
                aria-label="切换对话与画布视图"
                className="inline-flex items-center rounded-full border border-border bg-background p-0.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={effectiveView === "dialogue"}
                  onClick={() => setShellView("dialogue")}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center rounded-full px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    effectiveView === "dialogue"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  对话
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={effectiveView === "canvas"}
                  onClick={() => setShellView("canvas")}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center rounded-full px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    effectiveView === "canvas"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  画布
                </button>
              </div>
              <span className="hidden truncate text-xs text-muted-foreground @2xl/canvas:inline">
                {topic.title}
              </span>
            </div>

            {/* 顶部中央：仅在画布视图显示小准总秘书（对话视图严格留空） */}
            <div className="flex items-center justify-center">
              {effectiveView === "canvas" ? (
                <CanvasAdvisorPopover
                  runningSubagentCount={runningSubagentCount}
                  diagnosis={advisorDiagnosis}
                  suggestions={advisorSuggestions}
                  onPickSuggestion={handleAdvisorSuggestion}
                  onAsk={(questionText) => {
                    const fallbackId =
                      selectedIds[0] ?? questions[1]?.id ?? questions[0]?.id
                    if (fallbackId) {
                      startEphemeralChat([fallbackId], questionText)
                    }
                  }}
                />
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-1.5">
              {statusNotice ? (
                <span
                  role="status"
                  aria-live="polite"
                  className="hidden max-w-44 truncate rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground @3xl/canvas:inline"
                >
                  {statusNotice}
                </span>
              ) : null}
              {!drawerOpen ? (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setDrawerOpen(true)}
                >
                  <PanelRightOpenIcon aria-hidden="true" />
                  工作台
                </Button>
              ) : null}
            </div>
          </header>
        ) : null}

        {/* 主体区域：左侧主视图（纯净对话 或 科学问题画布/演进轨道）+ 右侧抽屉 */}
        <div className="relative flex min-h-0 flex-1 flex-row overflow-hidden">
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            {effectiveView === "dialogue" ? (
              /* 视图一：纯净对话（无任何顶部小准灵动岛，承载课题冷启动与自然探讨） */
              <div
                data-slot="research-question-dialogue-view"
                className="flex min-h-0 flex-1 flex-col bg-background"
              >
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
                  <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <SparklesIcon
                          aria-hidden="true"
                          className="size-3.5 text-glow"
                        />
                        纯净对话模式 · 适合课题冷启动与开放式头脑风暴
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() => setShellView("canvas")}
                      >
                        切至科学问题画布
                      </Button>
                    </div>
                    {dialogueLog.map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          "flex flex-col gap-1",
                          item.role === "user" ? "items-end" : "items-start"
                        )}
                      >
                        <div
                          className={cn(
                            "max-w-xl rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                            item.role === "user"
                              ? "bg-secondary text-secondary-foreground"
                              : "border border-border bg-card text-card-foreground"
                          )}
                        >
                          {item.text}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <form
                  onSubmit={handleDialogueSubmit}
                  className="mx-auto flex w-full max-w-2xl shrink-0 items-center gap-2 px-4 pb-4"
                >
                  <input
                    type="text"
                    aria-label="输入科研对话内容"
                    value={dialogueDraft}
                    onChange={(event) => setDialogueDraft(event.target.value)}
                    placeholder="在对话中自然聊出你的科学问题与假设..."
                    className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    aria-label="发送对话"
                    disabled={!dialogueDraft.trim()}
                  >
                    <SendHorizontalIcon aria-hidden="true" />
                  </Button>
                </form>
              </div>
            ) : trackQuestion ? (
              /* 视图二-B：纵向科学问题演进轨道（点击问题下钻） */
              <ResearchCanvasTrack
                question={trackQuestion}
                allQuestions={questions}
                allArtifacts={artifacts}
                onBackToMacro={() => setTrackQuestionId(null)}
                onSelectQuestion={(nextId) => setTrackQuestionId(nextId)}
                onOpenArtifact={handleOpenArtifact}
                onStartEphemeralChat={(ids) => startEphemeralChat(ids)}
              />
            ) : (
              /* 视图二-A：宏观科学问题画布（完全展开 / 问题骨架双档） */
              <div className="relative min-h-0 flex-1 overflow-hidden bg-background">
                {/* 极淡点阵纸面底纹（取 --border 语义令牌） */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-75"
                  style={{
                    backgroundImage:
                      "radial-gradient(var(--border) 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                />

                {/* 可平移、缩放、虚线框选的画布视口 */}
                <div
                  ref={setViewportEl}
                  data-slot="research-question-canvas-viewport"
                  onPointerDown={handleViewportPointerDown}
                  onPointerMove={handleViewportPointerMove}
                  onPointerUp={finishViewportPointer}
                  onPointerCancel={finishViewportPointer}
                  className={cn(
                    "absolute inset-0 touch-none select-none",
                    boxSelectActive
                      ? "cursor-crosshair"
                      : "cursor-grab data-[panning=true]:cursor-grabbing"
                  )}
                >
                  <div
                    ref={layerRef}
                    data-slot="research-question-canvas-layer"
                    data-animate="false"
                    className="absolute top-0 left-0 origin-top-left will-change-transform data-[animate=true]:transition-transform data-[animate=true]:duration-200 motion-reduce:transition-none"
                  >
                    {/* SVG 连线与产物溯源光环层 */}
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 size-px overflow-visible"
                    >
                      {sourceAuraBox ? (
                        <rect
                          data-slot="deliverable-source-aura"
                          x={sourceAuraBox.x}
                          y={sourceAuraBox.y}
                          width={sourceAuraBox.width}
                          height={sourceAuraBox.height}
                          rx={20}
                          strokeWidth={1.5}
                          strokeDasharray="6 4"
                          className="fill-glow/10 stroke-glow"
                        />
                      ) : null}

                      {visibleEdges.map((edge) => {
                        const src = nodePositions.get(edge.source)
                        const tgt = nodePositions.get(edge.target)
                        if (!src || !tgt) return null
                        const isAuraEdge =
                          highlightedSourceSet.has(edge.source) &&
                          highlightedSourceSet.has(edge.target)
                        const midX = (src.x + tgt.x) / 2
                        const path = `M ${src.x} ${src.y} Q ${midX} ${src.y} ${tgt.x} ${tgt.y}`
                        return (
                          <g key={edge.id} data-edge-kind={edge.kind}>
                            <path
                              d={path}
                              fill="none"
                              strokeWidth={isAuraEdge ? 2 : 1.5}
                              strokeDasharray={
                                edge.kind === "synthesizes" ? "5 4" : undefined
                              }
                              className={cn(
                                isAuraEdge
                                  ? "stroke-glow"
                                  : "stroke-muted-foreground/45"
                              )}
                            />
                            <text
                              x={0.25 * src.x + 0.5 * midX + 0.25 * tgt.x}
                              y={0.25 * src.y + 0.5 * src.y + 0.25 * tgt.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              paintOrder="stroke"
                              strokeWidth={4}
                              strokeLinejoin="round"
                              className="fill-muted-foreground stroke-background text-xs"
                            >
                              {edgeRelationLabel(edge.kind)}
                            </text>
                          </g>
                        )
                      })}
                    </svg>

                    {/* 科学问题节点层 */}
                    {questions.map((q) => {
                      const latest = q.versions[q.versions.length - 1]
                      const isExpanded = expandedQuestionId === q.id
                      const linkedArts = artifacts.filter((art) =>
                        q.linkedArtifactIds.includes(art.id)
                      )
                      const stats = {
                        surveys: linkedArts.filter(
                          (a) => a.kind === "survey" || a.kind === "hypothesis"
                        ).length,
                        experiments: linkedArts.filter(
                          (a) => a.kind === "experiment"
                        ).length,
                        deliverables: linkedArts.filter(
                          (a) => a.kind === "deliverable"
                        ).length,
                      }
                      return (
                        <div
                          key={q.id}
                          style={{
                            left: q.x - QUESTION_CARD_W / 2,
                            top: q.y - QUESTION_CARD_H / 2,
                            width: QUESTION_CARD_W,
                          }}
                          className={cn(
                            "absolute",
                            isExpanded ? "z-20" : "z-10"
                          )}
                          onDoubleClick={() => setTrackQuestionId(q.id)}
                        >
                          <CanvasQuestionNode
                            title={q.title}
                            versionLabel={latest?.version ?? "v1"}
                            status={q.status}
                            {...(q.agentLabel !== undefined
                              ? { agentLabel: q.agentLabel }
                              : {})}
                            expanded={isExpanded}
                            selected={selectedIds.includes(q.id)}
                            highlighted={highlightedSourceSet.has(q.id)}
                            {...(latest?.what !== undefined
                              ? { what: latest.what }
                              : {})}
                            {...(latest?.why !== undefined
                              ? { why: latest.why }
                              : {})}
                            {...(latest?.howToVerify !== undefined
                              ? { howToVerify: latest.howToVerify }
                              : {})}
                            progressSummary={q.progressSummary}
                            stats={stats}
                            onToggleExpand={() => {
                              setExpandedQuestionId((prev) =>
                                prev === q.id ? null : q.id
                              )
                              toggleNodeSelection(q.id, false)
                            }}
                            onOpenTrack={() => setTrackQuestionId(q.id)}
                            onStartChat={() => startEphemeralChat([q.id])}
                          />
                        </div>
                      )
                    })}

                    {/* 独立协作支撑与产物节点层（完全展开态全显；问题骨架态仅浮现当前点击问题的关联节点） */}
                    {renderedArtifacts.map(({ artifact, x, y, revealed }) => (
                      <div
                        key={artifact.id}
                        style={{
                          left: x - ARTIFACT_CARD_W / 2,
                          top: y - ARTIFACT_CARD_H / 2,
                          width: ARTIFACT_CARD_W,
                        }}
                        className="absolute z-10"
                      >
                        <CanvasArtifactNode
                          title={artifact.title}
                          kind={artifact.kind}
                          status={artifact.status}
                          summary={artifact.summary}
                          linkedQuestionCount={artifact.questionIds.length}
                          {...(artifact.sourceNodeIds !== undefined
                            ? { sourceCount: artifact.sourceNodeIds.length }
                            : {})}
                          selected={selectedIds.includes(artifact.id)}
                          highlighted={highlightedSourceSet.has(artifact.id)}
                          revealed={revealed}
                          onHighlightSourcesChange={(active) =>
                            setHoveredDeliverableId(active ? artifact.id : null)
                          }
                          onClick={(event) => {
                            if (event.shiftKey) {
                              toggleNodeSelection(artifact.id, true)
                              return
                            }
                            toggleNodeSelection(artifact.id, false)
                            handleOpenArtifact(artifact)
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  {/* 虚线框选实时矩形 */}
                  {marquee ? (
                    <div
                      aria-hidden="true"
                      style={{
                        left: Math.min(marquee.startX, marquee.currentX),
                        top: Math.min(marquee.startY, marquee.currentY),
                        width: Math.abs(marquee.currentX - marquee.startX),
                        height: Math.abs(marquee.currentY - marquee.startY),
                      }}
                      className="pointer-events-none absolute z-30 rounded-lg border border-dashed border-glow bg-glow/10"
                    />
                  ) : null}
                </div>

                {/* 左翼：课题概览、纪要与自动注入规矩（可折叠为细耳标） */}
                <div className="pointer-events-none absolute top-3 bottom-16 left-3 z-20 flex max-w-xs items-start">
                  <div className="pointer-events-auto max-h-full overflow-y-auto">
                    <CanvasContextWing
                      topicTitle={topic.title}
                      overview={topic.overview}
                      minutes={topic.minutes}
                      rules={topic.rules}
                      collapsed={wingCollapsed}
                      onCollapsedChange={setWingCollapsed}
                      onToggleRule={(ruleId) =>
                        setTopic((prev) => ({
                          ...prev,
                          rules: prev.rules.map((r) =>
                            r.id === ruleId ? { ...r, active: !r.active } : r
                          ),
                        }))
                      }
                      onAddRule={(text) =>
                        setTopic((prev) => ({
                          ...prev,
                          rules: [
                            ...prev.rules,
                            { id: `rule-${Date.now()}`, text, active: true },
                          ],
                        }))
                      }
                    />
                  </div>
                </div>

                {/* 底部居中选区胶囊操作条（避让右下角视口 HUD，绝不遮挡碰撞） */}
                <div className="pointer-events-none absolute inset-x-4 bottom-14 z-20 flex justify-center">
                  <div className="pointer-events-auto max-w-full">
                    <CanvasSelectionBar
                      items={selectionItems}
                      canUndo={undoStack.length > 0}
                      onRemoveItem={(id) =>
                        setSelectedIds((prev) =>
                          prev.filter((item) => item !== id)
                        )
                      }
                      onClear={() => setSelectedIds([])}
                      onStartEphemeralChat={() =>
                        startEphemeralChat(selectedIds)
                      }
                      onSynthesize={handleSynthesizeSelection}
                      onUndo={handleUndo}
                    />
                  </div>
                </div>

                {/* 右下角视口控制条（完全展开/问题骨架切换 + 框选开关 + 缩放复位） */}
                <div className="absolute right-3 bottom-3 z-20">
                  <CanvasViewportHud
                    zoomPercent={zoomPercent}
                    displayMode={displayMode}
                    onDisplayModeChange={(mode) => {
                      setDisplayMode(mode)
                      if (mode === "skeleton" && expandedQuestionId === null) {
                        setStatusNotice("问题骨架模式：点击任意问题展开并浮现关联节点")
                      }
                    }}
                    boxSelectActive={boxSelectActive}
                    onBoxSelectActiveChange={setBoxSelectActive}
                    onZoomOut={() => {
                      if (!viewportEl) return
                      const rect = viewportEl.getBoundingClientRect()
                      zoomAt(
                        1 / ZOOM_STEP,
                        { x: rect.width / 2, y: rect.height / 2 },
                        true
                      )
                    }}
                    onZoomIn={() => {
                      if (!viewportEl) return
                      const rect = viewportEl.getBoundingClientRect()
                      zoomAt(
                        ZOOM_STEP,
                        { x: rect.width / 2, y: rect.height / 2 },
                        true
                      )
                    }}
                    onFit={() => fitCanvas(true)}
                  />
                </div>
              </div>
            )}

            {/* 节点级刷新上下文临时对话浮层（宏观画布与演进轨道均可唤起） */}
            <ResearchCanvasEphemeralChat
              open={chatOpen}
              contextNodes={chatContextNodes}
              activeRuleCount={activeRuleCount}
              messages={chatMessages}
              proposals={proposals}
              onSend={(text) => sendEphemeralMessage(text)}
              onAcceptProposal={handleAcceptProposal}
              onDismissProposal={handleDismissProposal}
              onClose={() => setChatOpen(false)}
            />
          </div>

          {/* 右侧科研工作台抽屉：未点模块时顶部无 Tab，仅展示纵向大圆角长条模块入口 */}
          <ResearchCanvasDrawer
            open={drawerOpen}
            tabs={drawerTabs}
            {...(activeDrawerTabId !== undefined
              ? { activeTabId: activeDrawerTabId }
              : {})}
            artifacts={artifacts}
            papers={papers}
            onOpenModule={handleOpenModule}
            onOpenArtifact={handleOpenArtifact}
            onActiveTabChange={setActiveDrawerTabId}
            onCloseTab={handleCloseDrawerTab}
            onCloseDrawer={() => setDrawerOpen(false)}
          />
        </div>

        {/* 域内浮层挂点：嵌入 DSH 宿主时不污染 document.body */}
        <div
          ref={setPortalEl}
          data-werden-portal=""
          className="pointer-events-none absolute inset-0 z-40"
        />
      </div>
    </PortalContainerProvider>
  )
}

export { ResearchQuestionCanvas }
