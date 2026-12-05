"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { PortalContainerProvider } from "@/registry/ui/portal-container"

import {
  DEMO_AGENTS,
  DEMO_CHECKS,
  DEMO_DOSSIER_HEADLINE,
  DEMO_DOSSIER_INTERESTS,
  DEMO_EDGES,
  DEMO_GRAPH_NODES,
  DEMO_INSPIRATIONS,
  DEMO_MATERIALS,
  DEMO_MODULES,
  DEMO_QUICK_ACTIONS,
  DEMO_RETRIEVAL,
  DEMO_TOPICS,
  DEMO_USER_NAME,
  DEMO_USER_ROLE,
} from "./research-data"
import { ResearchCanvasView } from "./research-canvas-view"
import { ResearchCapabilities } from "./research-capabilities"
import { ResearchDetail } from "./research-detail"
import { ResearchDock } from "./research-dock"
import { ResearchDossier } from "./research-dossier"
import { ResearchHome } from "./research-home"
import { ResearchLibrary } from "./research-library"
import { ResearchOnboarding } from "./research-onboarding"
import { ResearchProfile } from "./research-profile"
import { ResearchSettings } from "./research-settings"
import { ResearchSidebar } from "./research-sidebar"
import { ResearchTopbar } from "./research-topbar"
import type {
  ResearchAgent,
  ResearchDetailTab,
  ResearchNodeKind,
  ResearchScreen,
  ResearchWorkbenchProps,
} from "./research-types"

function useHeld<T>(controlled: T | undefined, initial: T) {
  const [internal, setInternal] = React.useState(initial)
  const value = controlled !== undefined ? controlled : internal
  const set = React.useCallback(
    (next: T) => {
      if (controlled === undefined) setInternal(next)
    },
    [controlled]
  )
  return [value, set] as const
}

function useNarrow(node: HTMLElement | null) {
  const [narrow, setNarrow] = React.useState(false)
  React.useEffect(() => {
    if (node === null) return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      setNarrow(width < 768)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])
  return narrow
}

function detailKindFor(kind: ResearchNodeKind | "topic"): ResearchDetailTab["kind"] {
  switch (kind) {
    case "survey":
      return "survey"
    case "idea":
      return "idea"
    case "experiment":
    case "manuscript":
    case "patent":
    case "deck":
    case "topic":
      return "material"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

export function ResearchWorkbench({
  className,
  userName = DEMO_USER_NAME,
  demo = true,
  collapsed = false,
  agents = DEMO_AGENTS,
  topics = DEMO_TOPICS,
  edges = DEMO_EDGES,
  graphNodes = DEMO_GRAPH_NODES,
  quickActions = DEMO_QUICK_ACTIONS,
  inspirations = DEMO_INSPIRATIONS,
  materials = DEMO_MATERIALS,
  retrieval = DEMO_RETRIEVAL,
  modules = DEMO_MODULES,
  checks = DEMO_CHECKS,
  dossierHeadline = DEMO_DOSSIER_HEADLINE,
  dossierInterests = DEMO_DOSSIER_INTERESTS,
  composer,
  thread,
  screen: screenProp,
  activeAgentId: agentProp,
  activeTopicId: topicProp,
  detailOpen: detailOpenProp,
  detailMode: detailModeProp,
  detailWidth: detailWidthProp,
  detailTabs: detailTabsProp,
  activeDetailTabId: activeDetailTabProp,
  canvasScope: canvasScopeProp,
  skin: skinProp,
  colorMode: colorModeProp,
  density: densityProp,
  onScreenChange,
  onActiveAgentChange,
  onTopicChange,
  onOpenSession,
  onDetailOpenChange,
  onDetailModeChange,
  onDetailWidthChange,
  onDetailTabsChange,
  onActiveDetailTabChange,
  onCanvasScopeChange,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
  onExit,
  onQuickPrompt,
  sidebarHost,
  stageHost,
}: ResearchWorkbenchProps) {
  const defaultAgentId = agents.find((agent) => agent.kind === "auto")?.id ?? agents[0]?.id ?? ""
  const [screen, setScreenState] = useHeld(screenProp, "home" as ResearchScreen)
  const [agentId, setAgentState] = useHeld(agentProp, defaultAgentId)
  const [topicId, setTopicState] = useHeld<string | undefined>(topicProp, undefined)
  const [detailOpen, setDetailOpenState] = useHeld(detailOpenProp, false)
  const [detailMode, setDetailModeState] = useHeld(detailModeProp, "side" as const)
  const [detailWidth, setDetailWidthState] = useHeld(detailWidthProp, 400)
  const [detailTabs, setDetailTabsState] = useHeld<ResearchDetailTab[]>(detailTabsProp, [])
  const [activeDetailTabId, setActiveDetailTabState] = useHeld<string | undefined>(activeDetailTabProp, undefined)
  const [canvasScope, setCanvasScopeState] = useHeld(canvasScopeProp, "topic" as const)
  const [skin, setSkinState] = useHeld(skinProp, "studio" as const)
  const [colorMode, setColorModeState] = useHeld(colorModeProp, "light" as const)
  const [density, setDensityState] = useHeld(densityProp, "default" as const)
  const [selectedModuleId, setSelectedModuleId] = React.useState<string | undefined>(undefined)
  const [navOpen, setNavOpen] = React.useState(false)
  const [portalEl, setPortalEl] = React.useState<HTMLElement | null>(null)
  const [stageEl, setStageEl] = React.useState<HTMLElement | null>(null)
  const narrow = useNarrow(stageEl)
  const split = sidebarHost !== undefined && sidebarHost !== null && stageHost !== undefined && stageHost !== null

  const agent = agents.find((item) => item.id === agentId) ?? agents[0]
  const detailVisible = detailOpen && (screen === "stream" || screen === "canvas")
  const showDock = screen === "canvas" || (detailVisible && detailMode === "full")
  const showPill = topicId !== undefined && (screen === "stream" || screen === "canvas")

  function setScreen(next: ResearchScreen) {
    if (next === "canvas" && detailMode === "full") setDetailMode("side")
    setScreenState(next)
    onScreenChange?.(next)
    setNavOpen(false)
  }

  function setAgent(next: ResearchAgent) {
    setAgentState(next.id)
    onActiveAgentChange?.(next)
  }

  function setTopic(next: string) {
    setTopicState(next)
    onTopicChange?.(next)
    setScreen("stream")
  }

  function setDetailOpen(next: boolean) {
    setDetailOpenState(next)
    onDetailOpenChange?.(next)
  }

  function setDetailMode(next: "side" | "full") {
    setDetailModeState(next)
    onDetailModeChange?.(next)
  }

  function setDetailWidth(next: number) {
    setDetailWidthState(next)
    onDetailWidthChange?.(next)
  }

  function setTabs(next: ResearchDetailTab[]) {
    setDetailTabsState(next)
    onDetailTabsChange?.(next)
  }

  function setActiveTab(next: string) {
    setActiveDetailTabState(next)
    onActiveDetailTabChange?.(next)
  }

  function openTab(tab: ResearchDetailTab) {
    const exists = detailTabs.some((item) => item.id === tab.id)
    if (!exists) setTabs([...detailTabs, tab])
    setActiveTab(tab.id)
    setDetailOpen(true)
  }

  function openNode(nodeId: string) {
    const node = graphNodes.find((item) => item.id === nodeId)
    openTab({
      id: `node-${nodeId}`,
      kind: detailKindFor(node?.kind ?? "idea"),
      title: node?.title ?? "节点",
      sourceLabel: "演示",
      paragraphs: ["这是演示页。节点上的会话还没有接到 DSH。"],
    })
  }

  function openMaterial(materialId: string) {
    const material = materials.find((item) => item.id === materialId)
    openTab({
      id: `material-${materialId}`,
      kind: "material",
      title: material?.title ?? "素材",
      sourceLabel: "演示素材",
      paragraphs: [material?.caption ?? "这是演示素材。"],
    })
  }

  const sidebar = (
    <ResearchSidebar
      collapsed={collapsed}
      topics={topics}
      {...(topicId !== undefined ? { activeTopicId: topicId } : {})}
      screen={screen}
      userName={userName}
      onScreenChange={setScreen}
      onTopicChange={setTopic}
      onOpenSession={(sessionId) => {
        onOpenSession?.(sessionId)
        setScreen("stream")
      }}
      onExit={() => onExit?.()}
    />
  )

  const stageBody = (() => {
    switch (screen) {
      case "home":
        return (
          <ResearchHome
            userName={userName}
            agentName={agent?.name ?? "小准"}
            composer={composer}
            quickActions={quickActions}
            topics={topics}
            inspirations={inspirations}
            onQuickPrompt={(prompt) => onQuickPrompt?.(prompt)}
            onTopicChange={setTopic}
          />
        )
      case "stream":
        return (
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-hidden">{thread ?? <p className="p-6 text-sm text-muted-foreground">还没有消息</p>}</div>
            {!showDock ? <div className="shrink-0 border-t p-3">{composer}</div> : null}
          </div>
        )
      case "canvas":
        return (
          <div className="h-full min-h-0" style={showDock ? { paddingBottom: "42%" } : undefined}>
            <ResearchCanvasView
              topics={topics}
              edges={edges}
              graphNodes={graphNodes}
              scope={canvasScope}
              {...(topicId !== undefined ? { activeTopicId: topicId } : {})}
              onScopeChange={(scope) => {
                setCanvasScopeState(scope)
                onCanvasScopeChange?.(scope)
              }}
              onOpenNode={openNode}
              onStartConversation={() => setScreen("stream")}
              className="h-full"
            />
          </div>
        )
      case "library":
        return <ResearchLibrary materials={materials} retrieval={retrieval} onOpenMaterial={openMaterial} className="h-full" />
      case "capabilities":
        return (
          <ResearchCapabilities
            modules={modules}
            {...(selectedModuleId !== undefined ? { selectedId: selectedModuleId } : {})}
            onSelect={setSelectedModuleId}
            className="h-full"
          />
        )
      case "settings":
        return (
          <ResearchSettings
            skin={skin}
            colorMode={colorMode}
            density={density}
            onSkinChange={(next) => {
              setSkinState(next)
              onSkinChange?.(next)
            }}
            onColorModeChange={(next) => {
              setColorModeState(next)
              onColorModeChange?.(next)
            }}
            onDensityChange={(next) => {
              setDensityState(next)
              onDensityChange?.(next)
            }}
          />
        )
      case "profile":
        return <ResearchProfile userName={userName} role={DEMO_USER_ROLE} topicCount={topics.length} />
      case "dossier":
        return <ResearchDossier headline={dossierHeadline} interests={dossierInterests} topics={topics} />
      case "onboarding":
        return <ResearchOnboarding checks={checks} onClose={() => setScreen(topicId !== undefined ? "stream" : "home")} />
      default: {
        const unreachable: never = screen
        return unreachable
      }
    }
  })()

  const frame = (extraClass: string) =>
    cn(
      "bg-background text-foreground",
      colorMode === "dark" && "dark",
      extraClass
    )

  const stage = (
    <div
      ref={setStageEl}
      data-werden-ui={split ? "" : undefined}
      data-theme={split ? skin : undefined}
      data-density={split ? density : undefined}
      data-slot={split ? "research-workbench" : undefined}
      className={frame("relative flex h-full min-h-0 min-w-0 flex-1 flex-col")}
      style={{ containerType: "size", containerName: "stage" }}
    >
      {demo ? (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b bg-muted/50 px-3 py-1.5 text-xs">
          <span>演示数据 · 对话尚未接通 DSH 会话</span>
          <Button type="button" variant="ghost" size="xs" onClick={() => onExit?.()}>
            返回 DSH 会话
          </Button>
        </div>
      ) : null}
      <ResearchTopbar
        agents={agents}
        activeAgentId={agent?.id ?? defaultAgentId}
        onActiveAgentChange={setAgent}
        screen={screen}
        showViewPill={showPill}
        detailOpen={detailOpen}
        detailMode={detailMode}
        onScreenChange={setScreen}
        onDetailOpenChange={setDetailOpen}
        onDetailModeChange={setDetailMode}
        {...(narrow && !split ? { onOpenNavigation: () => setNavOpen(true) } : {})}
      />
      <div className="relative flex min-h-0 flex-1">
        <div className={cn("min-h-0 min-w-0 flex-1", detailOpen && detailMode === "side" && "pr-0")}>{stageBody}</div>
        <ResearchDetail
          open={detailVisible}
          mode={detailMode}
          width={detailWidth}
          tabs={detailTabs}
          {...(activeDetailTabId !== undefined ? { activeTabId: activeDetailTabId } : {})}
          onActiveTabChange={setActiveTab}
          onCloseTab={(tabId) => {
            const next = detailTabs.filter((tab) => tab.id !== tabId)
            setTabs(next)
            const fallback = next[0]?.id
            if (fallback !== undefined) setActiveTab(fallback)
            if (next.length === 0) setDetailOpen(false)
          }}
          onClose={() => setDetailOpen(false)}
          onModeChange={setDetailMode}
          onWidthChange={setDetailWidth}
        />
        {showDock ? (
          <ResearchDock
            thread={thread ?? <p className="text-sm text-muted-foreground">还没有消息</p>}
            composer={composer}
            onExpand={() => {
              if (detailMode === "full") setDetailMode("side")
              setScreen("stream")
            }}
          />
        ) : null}
      </div>
      {navOpen && narrow && !split ? (
        <div className="absolute inset-0 z-30 flex bg-background">
          <div className="h-full w-72 max-w-[80%] border-r">{sidebar}</div>
          <button type="button" className="min-w-0 flex-1" aria-label="关闭导航" onClick={() => setNavOpen(false)} />
        </div>
      ) : null}
      <div ref={setPortalEl} data-werden-portal className="pointer-events-none absolute inset-0 z-40" />
    </div>
  )

  const themedSidebar = (
    <div data-werden-ui="" data-theme={skin} data-density={density} className={frame("h-full")}>
      {sidebar}
    </div>
  )

  if (split && sidebarHost && stageHost) {
    return (
      <PortalContainerProvider container={portalEl}>
        {createPortal(themedSidebar, sidebarHost)}
        {createPortal(stage, stageHost)}
      </PortalContainerProvider>
    )
  }

  return (
    <div
      data-slot="research-workbench"
      data-werden-ui=""
      data-theme={skin}
      data-density={density}
      className={frame(cn("flex h-[820px] w-full overflow-hidden rounded-2xl border", className))}
    >
      <PortalContainerProvider container={portalEl}>
        {narrow ? null : <div className="w-60 shrink-0 border-r">{sidebar}</div>}
        {stage}
      </PortalContainerProvider>
    </div>
  )
}
