"use client"

import * as React from "react"

import {
  AgentChatThread,
  type AgentThreadMessage,
} from "@/registry/blocks/agent-ui/agent-chat-thread"
import { ComposerPanel } from "@/registry/blocks/agent-ui/composer-panel"
import type { ToolCallDecision } from "@/registry/ui/tool-call-card"
import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"

import {
  DEMO_DETAIL_TABS,
  DEMO_LINK_PAPER,
} from "@/registry/blocks/agent-ui/research-workbench/research-data"
import { ResearchWorkbench } from "@/registry/blocks/agent-ui/research-workbench/research-workbench"
import type { ResearchDetailTab } from "@/registry/blocks/agent-ui/research-workbench/research-types"

const DEMO_MESSAGES: AgentThreadMessage[] = [
  {
    id: "marker-1",
    role: "marker",
    markerLabel: "演示记录",
    parts: [],
  },
  {
    id: "user-1",
    role: "user",
    parts: [{ type: "text", text: "前缘钝化之后，升阻比掉了多少？请标出处。" }],
  },
  {
    id: "assistant-1",
    role: "assistant",
    authorLabel: "文献分身 · 演示",
    metricsLabel: "演示 · 未接通模型",
    parts: [
      {
        type: "reasoning",
        id: "reason-1",
        status: "done",
        duration: "0.4s",
        text: "先看热流，再看升阻比。两篇文献对半径的定义不一致，不能直接相减。",
      },
      {
        type: "task-list",
        id: "tasks-1",
        tasks: [
          {
            title: "对上三篇文献的前缘定义",
            steps: [
              { label: "热流曲线只覆盖锐前缘", query: "leading edge" },
              { label: "半径增大后升阻比下降" },
            ],
          },
        ],
      },
      {
        type: "tool-call",
        id: "tool-1",
        toolName: "paper_read",
        title: "打开第 4 页",
        status: "approval-requested",
        command: "paper_read --page 4",
      },
      {
        type: "text",
        text: "半径增大后升阻比下降。具体掉多少，要回到 [原文第 4 页](" + DEMO_LINK_PAPER + ")。",
      },
      {
        type: "artifact",
        artifact: {
          id: "artifact-survey",
          kind: "调研报告",
          title: "乘波体前缘文献调研",
          summary: "三篇文献，半径定义还没对齐。",
          tabId: "tab-survey",
        },
      },
    ],
  },
]

function tabForHref(href: string): ResearchDetailTab | undefined {
  const id = href.split("/").pop()
  return DEMO_DETAIL_TABS.find((tab) => tab.id === id)
}

export function ResearchWorkbenchDemo({ className }: { className?: string }) {
  const { shouldAnimate } = useMotionConfig()
  const [draft, setDraft] = React.useState("")
  const [status, setStatus] = React.useState<"idle" | "streaming">("idle")
  const [messages, setMessages] = React.useState(DEMO_MESSAGES)
  const [tabs, setTabs] = React.useState<ResearchDetailTab[]>([])
  const [activeTabId, setActiveTabId] = React.useState<string | undefined>(undefined)
  const [detailOpen, setDetailOpen] = React.useState(false)
  const timers = React.useRef<number[]>([])

  React.useEffect(() => {
    const pending = timers.current
    return () => {
      for (const id of pending) window.clearTimeout(id)
    }
  }, [])

  function openTab(tab: ResearchDetailTab) {
    setTabs((current) => (current.some((item) => item.id === tab.id) ? current : [...current, tab]))
    setActiveTabId(tab.id)
    setDetailOpen(true)
  }

  function openHref(href: string) {
    const tab = tabForHref(href)
    if (tab !== undefined) openTab(tab)
  }

  function settle(id: string, text: string) {
    setMessages((current) =>
      current.map((message) =>
        message.id === id
          ? {
              ...message,
              streaming: false,
              metricsLabel: "演示 · 未接通模型",
              parts: [
                ...message.parts.filter((part) => part.type !== "text"),
                { type: "text", text },
              ],
            }
          : message
      )
    )
    setStatus("idle")
  }

  function send(text: string) {
    const trimmed = text.trim()
    if (trimmed.length === 0 || status === "streaming") return
    const replyId = `reply-${messages.length}`
    setMessages((current) => [
      ...current,
      { id: `user-${current.length}`, role: "user", parts: [{ type: "text", text: trimmed }] },
      {
        id: replyId,
        role: "assistant",
        authorLabel: "小准 · 演示",
        streaming: true,
        parts: [
          {
            type: "reasoning",
            id: `${replyId}-reason`,
            status: "streaming",
            text: "这是一条演示回复，没有发给模型。",
          },
        ],
      },
    ])
    setDraft("")
    setStatus("streaming")
    const finish = () => settle(replyId, `演示回复：${trimmed.slice(0, 42)}。对话尚未接通 DSH 会话。`)
    if (!shouldAnimate) {
      finish()
      return
    }
    const timer = window.setTimeout(finish, 700)
    timers.current.push(timer)
  }

  function onToolDecision(messageId: string, toolCallId: string, decision: ToolCallDecision) {
    setMessages((current) =>
      current.map((message) => {
        if (message.id !== messageId) return message
        return {
          ...message,
          parts: message.parts.map((part) => {
            if (part.type !== "tool-call" || part.id !== toolCallId) return part
            return {
              ...part,
              status: decision === "deny" ? "denied" : "completed",
              exitCode: decision === "deny" ? 1 : 0,
              terminalOutput: decision === "deny" ? "已拒绝" : "演示：没有真的打开论文。",
            }
          }),
        }
      })
    )
  }

  return (
    <ResearchWorkbench
      {...(className !== undefined ? { className } : {})}
      demo
      composer={
        <ComposerPanel
          value={draft}
          onValueChange={setDraft}
          status={status}
          placeholder="问问小准。这是演示，不会发给模型。"
          onSubmit={(payload) => send(payload.text)}
          onStop={() => setStatus("idle")}
        />
      }
      thread={
        <AgentChatThread
          messages={messages}
          onToolDecision={onToolDecision}
          onOpenArtifact={(artifact) => {
            const tab = DEMO_DETAIL_TABS.find((item) => item.id === artifact.tabId)
            if (tab !== undefined) openTab(tab)
          }}
          onActivateLink={openHref}
          className="h-full"
        />
      }
      detailOpen={detailOpen}
      onDetailOpenChange={setDetailOpen}
      detailTabs={tabs}
      onDetailTabsChange={setTabs}
      {...(activeTabId !== undefined ? { activeDetailTabId: activeTabId } : {})}
      onActiveDetailTabChange={setActiveTabId}
      onQuickPrompt={setDraft}
      onExit={() => undefined}
    />
  )
}

export function ResearchWorkbenchDemoFrame({ className }: { className?: string }) {
  return (
    <div className={cn("h-svh bg-background", className)}>
      <ResearchWorkbenchDemo className="h-full rounded-none border-0" />
    </div>
  )
}
