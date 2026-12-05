"use client"

import * as React from "react"
import {
  BlocksIcon,
  ChevronRightIcon,
  CircleUserRoundIcon,
  CompassIcon,
  FolderKanbanIcon,
  LibraryBigIcon,
  LogOutIcon,
  SettingsIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"
import { Empty, EmptyDescription } from "@/registry/ui/empty"

import type {
  ResearchNode,
  ResearchNodeState,
  ResearchScreen,
  ResearchSidebarProps,
  ResearchTopic,
} from "./research-types"

interface NavEntry {
  screen: ResearchScreen
  label: string
  icon: LucideIcon
}

const MAIN_ENTRIES: NavEntry[] = [
  { screen: "home", label: "课题", icon: FolderKanbanIcon },
  { screen: "library", label: "论文库与素材走廊", icon: LibraryBigIcon },
  { screen: "capabilities", label: "科研能力图", icon: BlocksIcon },
]

const FOOTER_ENTRIES: NavEntry[] = [
  { screen: "profile", label: "个人画像", icon: CircleUserRoundIcon },
  { screen: "onboarding", label: "引导", icon: CompassIcon },
  { screen: "settings", label: "设置", icon: SettingsIcon },
]

const TOPIC_SCREENS: ResearchScreen[] = ["home", "stream", "canvas"]

function stateLabel(state: ResearchNodeState): string {
  switch (state) {
    case "idle":
      return "空闲"
    case "running":
      return "运行中"
    case "attention":
      return "需要处理"
    case "done":
      return "已完成"
    case "failed":
      return "失败"
    default: {
      const unreachable: never = state
      return unreachable
    }
  }
}

function stateDotClass(state: ResearchNodeState): string {
  switch (state) {
    case "idle":
      return "bg-muted-foreground/40"
    case "running":
      return "bg-info animate-pulse motion-reduce:animate-none"
    case "attention":
      return "bg-warning"
    case "done":
      return "bg-success"
    case "failed":
      return "bg-destructive"
    default: {
      const unreachable: never = state
      return unreachable
    }
  }
}

const rowClass =
  "flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"

const selectedRowClass = "bg-sidebar-accent font-medium text-sidebar-accent-foreground"

function isTopicScreen(screen: ResearchScreen): boolean {
  return TOPIC_SCREENS.includes(screen)
}

function NavButton({
  entry,
  active,
  collapsed,
  subtitle,
  onSelect,
}: {
  entry: NavEntry
  active: boolean
  collapsed: boolean
  subtitle?: string | undefined
  onSelect: (screen: ResearchScreen) => void
}) {
  const Icon = entry.icon
  return (
    <button
      type="button"
      aria-label={entry.label}
      aria-current={active ? "page" : undefined}
      title={entry.label}
      data-slot="research-sidebar-item"
      data-active={active ? "" : undefined}
      onClick={() => onSelect(entry.screen)}
      className={cn(
        rowClass,
        "w-full flex-none py-2",
        collapsed && "justify-center px-0",
        active && selectedRowClass
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {collapsed ? null : (
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{entry.label}</span>
          {subtitle ? (
            <span className="truncate text-xs font-normal text-muted-foreground">
              {subtitle}
            </span>
          ) : null}
        </span>
      )}
    </button>
  )
}

function NodeBranch({
  node,
  onOpenSession,
}: {
  node: ResearchNode
  onOpenSession: (sessionId: string) => void
}) {
  const hasSessions = node.sessions.length > 0
  const label = stateLabel(node.state)
  return (
    <Collapsible
      defaultOpen={hasSessions && node.state === "running"}
      data-slot="research-sidebar-node"
    >
      <div className="flex min-w-0 items-center gap-1">
        {hasSessions ? (
          <CollapsibleTrigger asChild>
            <button
              type="button"
              aria-label={`展开或收起节点 ${node.title} 的会话`}
              className="group flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-sidebar-accent focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50"
            >
              <ChevronRightIcon
                aria-hidden
                className="size-3.5 transition-transform group-data-[state=open]:rotate-90 motion-reduce:transition-none"
              />
            </button>
          </CollapsibleTrigger>
        ) : (
          <span aria-hidden className="size-6 shrink-0" />
        )}
        <span
          role="img"
          aria-label={label}
          title={label}
          className={cn("size-2 shrink-0 rounded-full", stateDotClass(node.state))}
        />
        <span className="min-w-0 flex-1 truncate py-1 text-sm text-sidebar-foreground">
          {node.title}
        </span>
      </div>
      {hasSessions ? (
        <CollapsibleContent>
          <ul className="ml-9 flex flex-col gap-0.5 border-l pl-2">
            {node.sessions.map((session) => (
              <li key={session.id} className="list-none">
                <button
                  type="button"
                  title={session.title}
                  data-slot="research-sidebar-session"
                  onClick={() => onOpenSession(session.id)}
                  className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
                >
                  <span className="min-w-0 truncate">{session.title}</span>
                  <span className="shrink-0">{session.updatedLabel}</span>
                </button>
              </li>
            ))}
          </ul>
        </CollapsibleContent>
      ) : null}
    </Collapsible>
  )
}

function TopicBranch({
  topic,
  active,
  onTopicChange,
  onOpenSession,
}: {
  topic: ResearchTopic
  active: boolean
  onTopicChange: (topicId: string) => void
  onOpenSession: (sessionId: string) => void
}) {
  return (
    <Collapsible defaultOpen={active} data-slot="research-sidebar-topic">
      <div className="flex min-w-0 items-center gap-1">
        <CollapsibleTrigger asChild>
          <button
            type="button"
            aria-label={`展开或收起课题 ${topic.title}`}
            className="group flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-sidebar-accent focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50"
          >
            <ChevronRightIcon
              aria-hidden
              className="size-3.5 transition-transform group-data-[state=open]:rotate-90 motion-reduce:transition-none"
            />
          </button>
        </CollapsibleTrigger>
        <button
          type="button"
          title={topic.title}
          aria-current={active ? "true" : undefined}
          data-active={active ? "" : undefined}
          onClick={() => onTopicChange(topic.id)}
          className={cn(rowClass, active && selectedRowClass)}
        >
          <span className="min-w-0 truncate">{topic.title}</span>
        </button>
      </div>
      <CollapsibleContent>
        <div className="ml-3 flex flex-col gap-0.5 border-l pl-2">
          {topic.nodes.length === 0 ? (
            <Empty className="gap-1 p-2 md:p-2">
              <EmptyDescription className="text-xs">
                这个课题还没有节点
              </EmptyDescription>
            </Empty>
          ) : (
            topic.nodes.map((node) => (
              <NodeBranch
                key={node.id}
                node={node}
                onOpenSession={onOpenSession}
              />
            ))
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function ResearchSidebar({
  collapsed,
  topics,
  activeTopicId,
  screen,
  userName,
  onScreenChange,
  onTopicChange,
  onOpenSession,
  onExit,
  className,
}: ResearchSidebarProps) {
  const activeTopic = topics.find((topic) => topic.id === activeTopicId)

  return (
    <nav
      data-slot="research-sidebar"
      data-collapsed={collapsed ? "" : undefined}
      aria-label="科研工作台导航"
      className={cn(
        "flex h-full min-h-0 w-full min-w-0 flex-col bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2",
          collapsed && "items-center"
        )}
      >
        {MAIN_ENTRIES.map((entry) => {
          const isTopicEntry = entry.screen === "home"
          const active = isTopicEntry
            ? isTopicScreen(screen)
            : entry.screen === screen
          return (
            <React.Fragment key={entry.screen}>
              <NavButton
                entry={entry}
                active={active}
                collapsed={collapsed}
                subtitle={isTopicEntry ? activeTopic?.title : undefined}
                onSelect={onScreenChange}
              />
              {isTopicEntry && !collapsed ? (
                <div
                  data-slot="research-sidebar-tree"
                  className="mb-1 flex flex-col gap-0.5"
                >
                  {topics.length === 0 ? (
                    <Empty className="gap-1 p-3 md:p-3">
                      <EmptyDescription className="text-xs">
                        还没有课题
                      </EmptyDescription>
                    </Empty>
                  ) : (
                    topics.map((topic) => (
                      <TopicBranch
                        key={topic.id}
                        topic={topic}
                        active={topic.id === activeTopicId}
                        onTopicChange={onTopicChange}
                        onOpenSession={onOpenSession}
                      />
                    ))
                  )}
                </div>
              ) : null}
            </React.Fragment>
          )
        })}
      </div>

      <div
        data-slot="research-sidebar-footer"
        className={cn(
          "flex flex-col gap-1 p-2",
          collapsed && "items-center"
        )}
      >
        {FOOTER_ENTRIES.map((entry) => (
          <NavButton
            key={entry.screen}
            entry={entry}
            active={entry.screen === screen}
            collapsed={collapsed}
            subtitle={entry.screen === "profile" ? userName : undefined}
            onSelect={onScreenChange}
          />
        ))}
        <button
          type="button"
          aria-label="返回 DSH"
          title="返回 DSH"
          data-slot="research-sidebar-exit"
          onClick={onExit}
          className={cn(
            rowClass,
            "w-full flex-none py-2",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOutIcon aria-hidden className="size-4 shrink-0" />
          {collapsed ? null : <span className="truncate">返回 DSH</span>}
        </button>
      </div>
    </nav>
  )
}

export { ResearchSidebar }
