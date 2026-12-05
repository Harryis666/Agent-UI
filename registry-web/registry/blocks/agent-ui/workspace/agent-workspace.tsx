"use client"

import * as React from "react"
import {
  BlocksIcon,
  BotIcon,
  Building2Icon,
  CalendarIcon,
  FileSignatureIcon,
  FileTextIcon,
  FolderIcon,
  GitBranchIcon,
  InboxIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  ListTodoIcon,
  MailIcon,
  MessagesSquareIcon,
  MoreHorizontalIcon,
  PaletteIcon,
  PanelLeftIcon,
  PresentationIcon,
  ReceiptIcon,
  SearchIcon,
  SettingsIcon,
  Share2Icon,
  StickyNoteIcon,
  TargetIcon,
  WalletIcon,
  WaypointsIcon,
  type LucideIcon,
} from "lucide-react"

import {
  DENSITY_PRESETS,
  THEME_PRESETS,
  useThemeConfig,
  type ColorMode,
} from "@/registry/hooks/use-theme-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Input } from "@/registry/ui/input"
import { Kbd } from "@/registry/ui/kbd"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/ui/popover"
import { ScrollArea } from "@/registry/ui/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/registry/ui/sheet"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
} from "@/registry/ui/sidebar"

import {
  DEFAULT_AGENTS,
  DEFAULT_APPS,
  DEFAULT_CHATS,
  DEFAULT_DASHBOARD,
  DEFAULT_MEMORIES,
  DEFAULT_QUICK_ACTIONS,
  NAV_GROUPS,
  sectionFor,
  type DashboardData,
  type MemoryNote,
  type NavIconName,
  type WorkspaceAgent,
  type WorkspaceApp,
  type WorkspaceChatPreview,
  type WorkspaceQuickAction,
  type WorkspaceScreen,
} from "./workspace-data"
import { WorkspaceDashboard } from "./workspace-dashboard"

const NAV_ICONS: Record<NavIconName, LucideIcon> = {
  bot: BotIcon,
  dashboard: LayoutDashboardIcon,
  inbox: InboxIcon,
  messages: MessagesSquareIcon,
  mail: MailIcon,
  calendar: CalendarIcon,
  tasks: ListTodoIcon,
  notes: StickyNoteIcon,
  board: PresentationIcon,
  target: TargetIcon,
  building: Building2Icon,
  file: FileTextIcon,
  signature: FileSignatureIcon,
  network: WaypointsIcon,
  life: LifeBuoyIcon,
  folder: FolderIcon,
  workflow: GitBranchIcon,
  receipt: ReceiptIcon,
  wallet: WalletIcon,
  blocks: BlocksIcon,
  palette: PaletteIcon,
  settings: SettingsIcon,
  more: MoreHorizontalIcon,
}

const TONE_FILL: Record<WorkspaceAgent["tone"], string> = {
  1: "fill-chart-1",
  2: "fill-chart-2",
  3: "fill-chart-3",
  4: "fill-chart-4",
  5: "fill-chart-5",
}

const TONE_SOFT: Record<WorkspaceAgent["tone"], string> = {
  1: "bg-chart-1/15 text-chart-1",
  2: "bg-chart-2/15 text-chart-2",
  3: "bg-chart-3/15 text-chart-3",
  4: "bg-chart-4/15 text-chart-4",
  5: "bg-chart-5/15 text-chart-5",
}

export interface AgentWorkspaceProps {
  className?: string
  userName?: string
  workspaceName?: string
  agents?: WorkspaceAgent[]
  chats?: WorkspaceChatPreview[]
  apps?: WorkspaceApp[]
  quickActions?: WorkspaceQuickAction[]
  dashboard?: DashboardData
  /** 旗舰输入舱。首页居中，对话打开后吸底。 */
  composer: React.ReactNode
  /** 旗舰对话流。打开一条会话后占据主区。 */
  thread?: React.ReactNode
  conversationTitle?: string | null
  followUps?: string[]
  activeAgentId?: string
  onActiveAgentChange?: (agent: WorkspaceAgent) => void
  onOpenChat?: (chatId: string) => void
  onQuickPrompt?: (prompt: string) => void
  onNewChat?: () => void
  onCloseConversation?: () => void
}

function AgentMark({
  tone,
  className,
}: {
  tone: WorkspaceAgent["tone"]
  className?: string
}) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      {Array.from({ length: 8 }, (_, index) => (
        <ellipse
          key={index}
          cx="16"
          cy="7.5"
          rx="2.1"
          ry="5.2"
          className={TONE_FILL[tone]}
          transform={`rotate(${index * 45} 16 16)`}
        />
      ))}
    </svg>
  )
}

function greetingWord(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return "早上好"
  if (hour < 18) return "下午好"
  return "晚上好"
}

export function AgentWorkspace({
  className,
  userName = "Mina",
  workspaceName = "港湾工作室",
  agents = DEFAULT_AGENTS,
  chats = DEFAULT_CHATS,
  apps = DEFAULT_APPS,
  quickActions = DEFAULT_QUICK_ACTIONS,
  dashboard = DEFAULT_DASHBOARD,
  composer,
  thread,
  conversationTitle = null,
  followUps = [],
  activeAgentId,
  onActiveAgentChange,
  onOpenChat,
  onQuickPrompt,
  onNewChat,
  onCloseConversation,
}: AgentWorkspaceProps) {
  const { mode, setMode, skin, setSkin, density, setDensity } = useThemeConfig()
  const [screen, setScreen] = React.useState<WorkspaceScreen>("home")
  const [query, setQuery] = React.useState("")
  const [navOpen, setNavOpen] = React.useState(false)
  const [agentList, setAgentList] = React.useState(agents)
  const [internalAgentId, setInternalAgentId] = React.useState(
    activeAgentId ?? agents[0]?.id ?? "atlas"
  )
  const [displayName, setDisplayName] = React.useState(userName)
  const [hello, setHello] = React.useState("你好")
  const [memories, setMemories] = React.useState<MemoryNote[]>(DEFAULT_MEMORIES)
  const [memoryDraft, setMemoryDraft] = React.useState("")
  const [connected, setConnected] = React.useState<Record<string, boolean>>({})
  const [showApps, setShowApps] = React.useState(true)
  const [shareState, setShareState] = React.useState<"idle" | "copied">("idle")
  const [newAgentName, setNewAgentName] = React.useState("")

  const agentId = activeAgentId ?? internalAgentId
  const activeAgent =
    agentList.find((item) => item.id === agentId) ?? agentList[0] ?? DEFAULT_AGENTS[0]

  React.useEffect(() => {
    setHello(greetingWord(new Date()))
  }, [])

  function selectAgent(next: WorkspaceAgent) {
    setInternalAgentId(next.id)
    onActiveAgentChange?.(next)
  }

  function openChat(chatId: string) {
    setScreen("home")
    onOpenChat?.(chatId)
  }

  function go(next: WorkspaceScreen) {
    setScreen(next)
    setNavOpen(false)
  }

  const filteredGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      item.label.toLowerCase().includes(query.trim().toLowerCase())
    ),
  })).filter((group) => group.items.length > 0)

  const conversationOpen = screen === "home" && Boolean(conversationTitle)

  return (
    <div
      data-slot="block-agent-workspace"
      className={cn(
        "@container/workspace relative flex h-[820px] w-full overflow-hidden rounded-2xl border bg-background",
        className
      )}
    >
      <SidebarProvider
        className="h-full min-h-0"
        style={{ "--sidebar-width": "15rem" } as React.CSSProperties}
      >
        <Sidebar
          collapsible="none"
          className="hidden h-full border-r border-sidebar-border @3xl/workspace:flex"
        >
          <NavBody
            workspaceName={workspaceName}
            query={query}
            onQueryChange={setQuery}
            groups={filteredGroups}
            screen={screen}
            onNavigate={go}
            mode={mode}
            onMode={setMode}
            skin={skin}
            onSkin={setSkin}
            density={density}
            onDensity={setDensity}
            displayName={displayName}
            onOpenSettings={() => go("settings")}
          />
        </Sidebar>
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
          <header className="flex flex-col gap-2 border-b px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="@3xl/workspace:hidden">
                <Sheet open={navOpen} onOpenChange={setNavOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="打开导航">
                      <PanelLeftIcon />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-72 p-0">
                    <SheetHeader className="sr-only">
                      <SheetTitle>导航</SheetTitle>
                    </SheetHeader>
                    <NavBody
                      workspaceName={workspaceName}
                      query={query}
                      onQueryChange={setQuery}
                      groups={filteredGroups}
                      screen={screen}
                      onNavigate={go}
                      mode={mode}
                      onMode={setMode}
                      skin={skin}
                      onSkin={setSkin}
                      density={density}
                      onDensity={setDensity}
                      displayName={displayName}
                      onOpenSettings={() => go("settings")}
                    />
                  </SheetContent>
                </Sheet>
                </div>
                <AgentMark tone={activeAgent.tone} className="size-6" />
                <p className="truncate text-sm font-medium">
                  {screenTitle(screen, activeAgent.name)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      快速对话
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 p-2">
                    <p className="px-2 py-1 text-xs text-muted-foreground">最近的对话</p>
                    <ul className="flex flex-col">
                      {chats.map((chat) => (
                        <li key={chat.id}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openChat(chat.id)}
                          >
                            <span className="truncate">{chat.title}</span>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </PopoverContent>
                </Popover>
                <Button variant="ghost" size="sm" onClick={() => go("memory")}>
                  记忆
                </Button>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="分享">
                      <Share2Icon />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 space-y-2">
                    <p className="text-sm font-medium">分享这间工作台</p>
                    <p className="text-xs text-muted-foreground">
                      示例链接只存在于这次预览里。
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        void navigator.clipboard?.writeText(
                          "https://harbor.example/workspace/atlas"
                        )
                        setShareState("copied")
                      }}
                    >
                      {shareState === "copied" ? "已复制链接" : "复制链接"}
                    </Button>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            {screen === "home" ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                  {agentList.map((agent) => (
                    <Button
                      key={agent.id}
                      variant={agent.id === activeAgent.id ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => selectAgent(agent)}
                    >
                      <AgentMark tone={agent.tone} className="size-4" />
                      {agent.name}
                    </Button>
                  ))}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="sm">
                        添加
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 space-y-2">
                      <p className="text-sm font-medium">新的智能体</p>
                      <Input
                        value={newAgentName}
                        placeholder="名字"
                        onChange={(event) => setNewAgentName(event.target.value)}
                      />
                      <Button
                        size="sm"
                        disabled={newAgentName.trim().length === 0}
                        onClick={() => {
                          const name = newAgentName.trim()
                          const next: WorkspaceAgent = {
                            id: `agent-${agentList.length + 1}`,
                            name,
                            role: "自定义",
                            tone: ((agentList.length % 5) + 1) as WorkspaceAgent["tone"],
                          }
                          setAgentList((prev) => [...prev, next])
                          setNewAgentName("")
                          selectAgent(next)
                        }}
                      >
                        加入标签
                      </Button>
                    </PopoverContent>
                  </Popover>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setScreen("home")
                    onNewChat?.()
                  }}
                >
                  从空白开始
                </Button>
              </div>
            ) : null}
          </header>

          {conversationOpen ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
                <p className="min-w-0 truncate text-sm font-medium">{conversationTitle}</p>
                <Button variant="ghost" size="sm" onClick={onCloseConversation}>
                  关闭
                </Button>
              </div>
              <div className="min-h-0 flex-1">{thread}</div>
              <div className="shrink-0 border-t px-3 py-3">
                {followUps.length > 0 ? (
                  <div className="mx-auto mb-2 flex w-full max-w-3xl flex-wrap gap-1.5">
                    {followUps.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="rounded-full border bg-card px-3 py-1 text-xs text-foreground hover:bg-accent"
                        onClick={() => onQuickPrompt?.(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="mx-auto w-full max-w-3xl">{composer}</div>
              </div>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <Main
                screen={screen}
                hello={hello}
                displayName={displayName}
                activeAgent={activeAgent}
                composer={composer}
                quickActions={quickActions}
                chats={chats}
                apps={showApps ? apps : []}
                connected={connected}
                onQuickPrompt={onQuickPrompt}
                onOpenChat={openChat}
                onToggleApp={(id) =>
                  setConnected((prev) => ({ ...prev, [id]: !prev[id] }))
                }
                dashboard={dashboard}
                memories={memories}
                memoryDraft={memoryDraft}
                onMemoryDraft={setMemoryDraft}
                onAddMemory={() => {
                  const title = memoryDraft.trim()
                  if (!title) return
                  setMemories((prev) => [
                    { id: `mem-${prev.length + 1}`, title, detail: "刚刚记下" },
                    ...prev,
                  ])
                  setMemoryDraft("")
                }}
                onRemoveMemory={(id) =>
                  setMemories((prev) => prev.filter((item) => item.id !== id))
                }
                onDisplayName={setDisplayName}
                showApps={showApps}
                onShowApps={setShowApps}
                mode={mode}
                onMode={setMode}
              />
            </div>
          )}
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}

function screenTitle(screen: WorkspaceScreen, agentName: string) {
  switch (screen) {
    case "home":
      return `智能体 / 问问 ${agentName}`
    case "dashboard":
      return "仪表盘"
    case "memory":
      return "记忆"
    case "settings":
      return "设置"
    case "apps":
      return "应用库"
    case "inbox":
    case "messages":
    case "emails":
    case "meetings":
    case "tasks":
    case "notes":
    case "boards":
    case "leads":
    case "customers":
    case "quotes":
    case "contracts":
    case "network":
    case "helpdesk":
    case "documents":
    case "workflows":
    case "invoices":
    case "balances":
      return sectionFor(screen)?.title ?? "工作台"
    default: {
      const unreachable: never = screen
      return unreachable
    }
  }
}

function Main(props: {
  screen: WorkspaceScreen
  hello: string
  displayName: string
  activeAgent: WorkspaceAgent
  composer: React.ReactNode
  quickActions: WorkspaceQuickAction[]
  chats: WorkspaceChatPreview[]
  apps: WorkspaceApp[]
  connected: Record<string, boolean>
  onQuickPrompt?: (prompt: string) => void
  onOpenChat: (chatId: string) => void
  onToggleApp: (id: string) => void
  dashboard: DashboardData
  memories: MemoryNote[]
  memoryDraft: string
  onMemoryDraft: (value: string) => void
  onAddMemory: () => void
  onRemoveMemory: (id: string) => void
  onDisplayName: (value: string) => void
  showApps: boolean
  onShowApps: (value: boolean) => void
  mode: ColorMode
  onMode: (mode: ColorMode) => void
}) {
  const { screen } = props
  switch (screen) {
    case "home":
      return (
        <HomeStage
          hello={props.hello}
          displayName={props.displayName}
          agent={props.activeAgent}
          composer={props.composer}
          quickActions={props.quickActions}
          chats={props.chats}
          apps={props.apps}
          connected={props.connected}
          onQuickPrompt={props.onQuickPrompt}
          onOpenChat={props.onOpenChat}
          onToggleApp={props.onToggleApp}
        />
      )
    case "dashboard":
      return <WorkspaceDashboard data={props.dashboard} />
    case "apps":
      return (
        <AppGrid
          apps={DEFAULT_APPS}
          connected={props.connected}
          onToggleApp={props.onToggleApp}
        />
      )
    case "memory":
      return (
        <MemoryStage
          memories={props.memories}
          draft={props.memoryDraft}
          onDraft={props.onMemoryDraft}
          onAdd={props.onAddMemory}
          onRemove={props.onRemoveMemory}
        />
      )
    case "settings":
      return (
        <SettingsStage
          name={props.displayName}
          onName={props.onDisplayName}
          showApps={props.showApps}
          onShowApps={props.onShowApps}
          mode={props.mode}
          onMode={props.onMode}
        />
      )
    case "inbox":
    case "messages":
    case "emails":
    case "meetings":
    case "tasks":
    case "notes":
    case "boards":
    case "leads":
    case "customers":
    case "quotes":
    case "contracts":
    case "network":
    case "helpdesk":
    case "documents":
    case "workflows":
    case "invoices":
    case "balances":
      return <SectionStage screen={screen} />
    default: {
      const unreachable: never = screen
      return unreachable
    }
  }
}

function HomeStage({
  hello,
  displayName,
  agent,
  composer,
  quickActions,
  chats,
  apps,
  connected,
  onQuickPrompt,
  onOpenChat,
  onToggleApp,
}: {
  hello: string
  displayName: string
  agent: WorkspaceAgent
  composer: React.ReactNode
  quickActions: WorkspaceQuickAction[]
  chats: WorkspaceChatPreview[]
  apps: WorkspaceApp[]
  connected: Record<string, boolean>
  onQuickPrompt?: (prompt: string) => void
  onOpenChat: (chatId: string) => void
  onToggleApp: (id: string) => void
}) {
  return (
    <div className="@container/stage flex flex-col gap-8 px-4 py-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 text-center">
        <AgentMark tone={agent.tone} />
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            {hello}，{displayName}
          </h2>
          <p className="text-sm text-muted-foreground">
            我是 {agent.name}，今天想从哪里开始？
          </p>
        </div>
        <div className="w-full text-left">{composer}</div>
        <div className="flex flex-wrap justify-center gap-2">
          {quickActions.map((action) => (
            <button
              key={action.id}
              type="button"
              className="rounded-full border bg-card px-3 py-1.5 text-xs text-foreground hover:bg-accent"
              onClick={() => onQuickPrompt?.(action.prompt)}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-3">
        <h3 className="text-sm font-medium text-foreground">最近的对话</h3>
        {chats.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>还没有对话</EmptyTitle>
              <EmptyDescription>从上面的输入舱开始一轮。</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-3 @xl/stage:grid-cols-2 @5xl/stage:grid-cols-5">
            {chats.map((chat) => {
              const owner =
                DEFAULT_AGENTS.find((item) => item.id === chat.agentId) ?? agent
              return (
                <li key={chat.id}>
                  <button
                    type="button"
                    className="flex h-full w-full flex-col gap-2 rounded-xl border bg-card p-3 text-left hover:bg-accent/40"
                    onClick={() => onOpenChat(chat.id)}
                  >
                    <AgentMark tone={owner.tone} className="size-5" />
                    <span className="line-clamp-2 text-sm text-foreground">{chat.title}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {apps.length > 0 ? (
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-3">
          <h3 className="text-sm font-medium text-foreground">建议连接的应用</h3>
          <AppGrid apps={apps} connected={connected} onToggleApp={onToggleApp} compact />
        </section>
      ) : null}
    </div>
  )
}

function AppGrid({
  apps,
  connected,
  onToggleApp,
  compact = false,
}: {
  apps: WorkspaceApp[]
  connected: Record<string, boolean>
  onToggleApp: (id: string) => void
  compact?: boolean
}) {
  return (
    <div className={cn("@container/apps", compact ? "" : "p-4")}>
    <ul
      className={cn(
        "grid grid-cols-1 gap-3",
        compact
          ? "@xl/stage:grid-cols-2 @5xl/stage:grid-cols-5"
          : "@xl/apps:grid-cols-2 @4xl/apps:grid-cols-3"
      )}
    >
      {apps.map((app) => {
        const on = Boolean(connected[app.id])
        return (
          <li key={app.id} className="min-w-0 rounded-xl border bg-card p-3">
            <div className="flex items-start justify-between gap-2">
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-sm font-semibold",
                  TONE_SOFT[app.tone]
                )}
              >
                {app.initial}
              </span>
              <span className="text-xs text-muted-foreground">{app.tag}</span>
            </div>
            <p className="mt-2 truncate text-sm font-medium">{app.name}</p>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{app.summary}</p>
            <div className="mt-3">
              <Button
                variant={on ? "secondary" : "outline"}
                size="sm"
                onClick={() => onToggleApp(app.id)}
              >
                {on ? "已连接" : "连接"}
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
    </div>
  )
}

function SectionStage({ screen }: { screen: WorkspaceScreen }) {
  const copy = sectionFor(screen)
  if (!copy) return null
  if (copy.rows.length === 0) {
    return (
      <Empty className="m-6">
        <EmptyHeader>
          <EmptyTitle>{copy.title}是空的</EmptyTitle>
          <EmptyDescription>{copy.blurb}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-6">
      <h2 className="text-lg font-semibold">{copy.title}</h2>
      <p className="text-sm text-muted-foreground">{copy.blurb}</p>
      <ul className="flex flex-col divide-y divide-border rounded-xl border bg-card">
        {copy.rows.map((row) => (
          <li key={row.title} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0 truncate text-sm">{row.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{row.meta}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MemoryStage({
  memories,
  draft,
  onDraft,
  onAdd,
  onRemove,
}: {
  memories: MemoryNote[]
  draft: string
  onDraft: (value: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-6">
      <div>
        <h2 className="text-lg font-semibold">记忆</h2>
        <p className="text-sm text-muted-foreground">
          {memories.length === 0
            ? "Atlas 还没有记住任何事。"
            : `Atlas 记住了 ${memories.length} 件事。`}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={draft}
          placeholder="记下一件下次要带上的事"
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onAdd()
          }}
        />
        <Button size="sm" disabled={draft.trim().length === 0} onClick={onAdd}>
          记住
        </Button>
      </div>
      {memories.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>记忆是空的</EmptyTitle>
            <EmptyDescription>写下一条，智能体在后续对话里会带上它。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {memories.map((note) => (
            <li
              key={note.id}
              className="flex items-start justify-between gap-3 rounded-xl border bg-card px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{note.title}</p>
                <p className="text-xs text-muted-foreground">{note.detail}</p>
              </div>
              <Button variant="ghost" size="xs" onClick={() => onRemove(note.id)}>
                忘记
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SettingsStage({
  name,
  onName,
  showApps,
  onShowApps,
  mode,
  onMode,
}: {
  name: string
  onName: (value: string) => void
  showApps: boolean
  onShowApps: (value: boolean) => void
  mode: ColorMode
  onMode: (mode: ColorMode) => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-6">
      <h2 className="text-lg font-semibold">设置</h2>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground">怎么称呼你</span>
        <Input value={name} onChange={(event) => onName(event.target.value)} />
      </label>
      <div className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
        <div>
          <p className="text-sm font-medium">首页显示建议应用</p>
          <p className="text-xs text-muted-foreground">关掉后只保留对话和输入舱。</p>
        </div>
        <Button
          variant={showApps ? "secondary" : "outline"}
          size="sm"
          onClick={() => onShowApps(!showApps)}
        >
          {showApps ? "开" : "关"}
        </Button>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
        <p className="text-sm font-medium">外观</p>
        <div className="flex gap-1">
          <Button
            variant={mode === "light" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => onMode("light")}
          >
            浅色
          </Button>
          <Button
            variant={mode === "dark" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => onMode("dark")}
          >
            深色
          </Button>
        </div>
      </div>
    </div>
  )
}

function NavBody({
  workspaceName,
  query,
  onQueryChange,
  groups,
  screen,
  onNavigate,
  mode,
  onMode,
  skin,
  onSkin,
  density,
  onDensity,
  displayName,
  onOpenSettings,
}: {
  workspaceName: string
  query: string
  onQueryChange: (value: string) => void
  groups: typeof NAV_GROUPS
  screen: WorkspaceScreen
  onNavigate: (screen: WorkspaceScreen) => void
  mode: ColorMode
  onMode: (mode: ColorMode) => void
  skin: string
  onSkin: (skin: "studio" | "caffeine" | "mono") => void
  density: string
  onDensity: (density: "compact" | "default" | "comfortable") => void
  displayName: string
  onOpenSettings: () => void
}) {
  return (
    <>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
                港
              </span>
              <span className="truncate font-medium">{workspaceName}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="flex items-center gap-2">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <SidebarInput
              value={query}
              placeholder="搜索"
              aria-label="搜索导航"
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </div>
          <Kbd>K</Kbd>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <ScrollArea className="h-full">
          {groups.length === 0 ? (
            <p className="px-4 py-6 text-xs text-muted-foreground">没有匹配的导航</p>
          ) : (
            groups.map((group) => (
              <SidebarGroup key={group.id}>
                {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const Icon = NAV_ICONS[item.icon]
                      return (
                        <SidebarMenuItem key={item.screen}>
                          <SidebarMenuButton
                            size="sm"
                            isActive={screen === item.screen}
                            onClick={() => onNavigate(item.screen)}
                          >
                            <Icon />
                            <span>{item.label}</span>
                          </SidebarMenuButton>
                          {typeof item.count === "number" ? (
                            <SidebarMenuBadge>{item.count}</SidebarMenuBadge>
                          ) : null}
                        </SidebarMenuItem>
                      )
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))
          )}
          <SidebarSeparator />
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="sm" isActive={screen === "apps"} onClick={() => onNavigate("apps")}>
                  <BlocksIcon />
                  <span>应用库</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Popover>
                  <PopoverTrigger asChild>
                    <SidebarMenuButton size="sm">
                      <PaletteIcon />
                      <span>主题</span>
                    </SidebarMenuButton>
                  </PopoverTrigger>
                  <PopoverContent side="right" className="w-64 space-y-3">
                    <div className="flex gap-1">
                      <Button
                        variant={mode === "light" ? "secondary" : "ghost"}
                        size="sm"
                        onClick={() => onMode("light")}
                      >
                        浅色
                      </Button>
                      <Button
                        variant={mode === "dark" ? "secondary" : "ghost"}
                        size="sm"
                        onClick={() => onMode("dark")}
                      >
                        深色
                      </Button>
                    </div>
                    <ul className="flex flex-col gap-1">
                      {THEME_PRESETS.map((preset) => (
                        <li key={preset.value}>
                          <Button
                            variant={skin === preset.value ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() => onSkin(preset.value)}
                          >
                            {preset.label}
                          </Button>
                        </li>
                      ))}
                    </ul>
                    <div className="flex gap-1">
                      {DENSITY_PRESETS.map((preset) => (
                        <Button
                          key={preset.value}
                          variant={density === preset.value ? "secondary" : "ghost"}
                          size="xs"
                          onClick={() => onDensity(preset.value)}
                        >
                          {preset.label}
                        </Button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton size="sm" isActive={screen === "settings"} onClick={onOpenSettings}>
                  <SettingsIcon />
                  <span>设置</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Popover>
                  <PopoverTrigger asChild>
                    <SidebarMenuButton size="sm">
                      <MoreHorizontalIcon />
                      <span>更多</span>
                    </SidebarMenuButton>
                  </PopoverTrigger>
                  <PopoverContent side="right" className="w-48 p-1">
                    <Button variant="ghost" size="sm" onClick={() => onNavigate("workflows")}>
                      工作流
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onNavigate("documents")}>
                      文档
                    </Button>
                  </PopoverContent>
                </Popover>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" onClick={onOpenSettings}>
              <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-medium">
                {displayName.slice(0, 1)}
              </span>
              <span className="truncate">{displayName}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </>
  )
}
