"use client"

import * as React from "react"

import {
  AgentChatThread,
  type AgentMessagePart,
  type AgentThreadMessage,
  type ThreadDetail,
} from "@/registry/blocks/agent-ui/agent-chat-thread"
import { Button } from "@/registry/ui/button"

function user(id: string, text: string, extra: AgentMessagePart[] = []): AgentThreadMessage {
  return { id, role: "user", parts: [...extra, { type: "text", text }] }
}

function assistant(
  id: string,
  parts: AgentMessagePart[],
  fields: Partial<AgentThreadMessage> = {}
): AgentThreadMessage {
  return { id, role: "assistant", parts, ...fields }
}

const SKELETON_MESSAGES: AgentThreadMessage[] = [
  user("u-1", "先看一下连接池现在的超时配置。"),
  assistant(
    "a-1",
    [
      {
        type: "reasoning",
        id: "r-1",
        status: "done",
        text: "先确认一下这个仓库的结构。\n\nsession.ts 里的 createPool 只写了 max 和 idleTimeoutMillis。",
      },
      {
        type: "tool-call",
        id: "t-read-1",
        toolName: "read",
        status: "completed",
        filePath: "src/lib/session.ts",
        startLine: 16,
        readEndLine: 20,
        readExcerpt: "export const sessionPool = createPool({\n  max: 20,\n  idleTimeoutMillis: 30_000,\n})",
      },
      {
        type: "tool-call",
        id: "t-grep-1",
        toolName: "grep",
        status: "completed",
        searchQuery: "acquireTimeoutMillis",
        searchHits: [{ path: "src/lib/session.ts", line: 18, snippet: "idleTimeoutMillis: 30_000" }],
      },
      { type: "text", text: "当前池没有 `acquireTimeoutMillis`，取连接时可能一直等下去。" },
    ],
    { outcome: "worked", durationLabel: "42s", metricsLabel: "42s · 240 Tokens" }
  ),
  user("u-2", "补上获取超时，然后跑一下单测。", [
    {
      type: "attachment",
      files: [{ id: "f-spike", name: "error-spike.csv", meta: "64 KB · 告警采样", kind: "sheet" }],
    },
  ]),
  assistant(
    "a-2",
    [
      {
        type: "reasoning",
        id: "r-2",
        status: "done",
        text: "告警卡在 session 读取，不是下游查询。给池子加上 3 秒获取上限。",
      },
      {
        type: "tool-call",
        id: "t-edit-2",
        toolName: "edit",
        status: "completed",
        filePath: "src/lib/session.ts",
        diffLines: [
          { text: "  max: 20,", variant: "default" },
          { text: "  idleTimeoutMillis: 30_000,", variant: "removed" },
          { text: "  idleTimeoutMillis: 15_000,", variant: "added" },
          { text: "  acquireTimeoutMillis: 3_000,", variant: "added" },
        ],
      },
      {
        type: "tool-call",
        id: "t-bash-2",
        toolName: "bash",
        status: "completed",
        command: "pnpm test session-pool",
        terminalOutput: "✓ session-pool.test.ts (8 tests) 812ms",
        exitCode: 0,
        duration: "840ms",
      },
      { type: "text", text: "已加上 3 秒获取超时，8 项并发回归都过了。" },
      {
        type: "deliverables",
        id: "d-2",
        items: [
          { id: "del-patch", kind: "file", title: "session.ts", summary: "获取超时补丁" },
          { id: "del-log", kind: "note", title: "session-pool.test.ts", summary: "8 tests passed" },
        ],
      },
    ],
    { outcome: "worked", durationLabel: "1m 20s", metricsLabel: "1m 20s · 1,380 Tokens" }
  ),
  user("u-3", "再查一下业界怎么设这个超时。"),
  assistant(
    "a-3",
    [
      {
        type: "reasoning",
        id: "r-3",
        status: "done",
        text: "对照 Tarn.js 和内部规范，确认 3 秒是不是太紧。",
      },
      {
        type: "tool-call",
        id: "t-web-3",
        toolName: "web_search",
        status: "completed",
        webQuery: "pool acquire timeout",
        webResults: [
          { title: "Tarn.js Pool Timeout", url: "https://github.com/vincit/tarn.js", snippet: "acquireTimeoutMillis" },
        ],
      },
      {
        type: "tool-call",
        id: "t-fetch-3",
        toolName: "web_fetch",
        status: "completed",
        filePath: "docs/pool.md",
        webQuery: "docs/pool.md",
      },
      { type: "text", text: "3 秒和 Tarn 的默认建议一致，突发流量时足够失败降级。" },
    ],
    { outcome: "worked", durationLabel: "38s", metricsLabel: "38s · 610 Tokens" }
  ),
  user("u-4", "派一个文献调研，看连接池耗尽时怎么降级。"),
  assistant(
    "a-4",
    [
      {
        type: "reasoning",
        id: "r-4",
        status: "done",
        text: "这件事要交给小准自己的会话，父会话只留派活把手。",
      },
      {
        type: "tool-call",
        id: "t-subagent-4",
        toolName: "subagent",
        status: "completed",
        title: "小准",
        command: "subagent preset=literature task=pool-degrade",
        output: "sess-lit",
      },
      {
        type: "tool-call",
        id: "t-send-4",
        toolName: "send_message",
        status: "completed",
        title: "sess-lit",
        command: "send_message sess-lit",
      },
      { type: "text", text: "已经派给小准。它说了什么，要等它自己的消息回来，不会写进这次工具结果。" },
    ],
    { outcome: "worked", durationLabel: "2m 05s", metricsLabel: "2m 05s · 2,140 Tokens" }
  ),
  {
    id: "m-relay",
    role: "user",
    parts: [
      {
        type: "context-injection",
        kind: "agent-message",
        source: "agent-message",
        form: "relay",
        producer: "小准",
        senderSessionId: "sess-lit",
        summary: "超时后快速失败，比无限排队更稳。",
        details: ["这是小准自己选择发出的内容，不是工具 output。"],
      },
    ],
  },
  {
    id: "m-settled",
    role: "user",
    parts: [
      {
        type: "context-injection",
        kind: "subagent-settled",
        source: "subagent-settled",
        form: "notice",
        producer: "小准",
        senderSessionId: "sess-lit",
        stopReason: "end_turn",
        summary: "子代理已结束",
        details: ["管理器对结局的陈述，不是小准说过的话。"],
      },
    ],
  },
  user("u-5", "上下文有点长，压缩一下再继续。"),
  assistant(
    "a-5",
    [
      {
        type: "context-injection",
        kind: "session-reference",
        source: "session-reference",
        form: "recall",
        producer: "sess-main",
        summary: "引用了 2 个会话",
        details: ["sess-main · 连接池超时", "sess-lit · 降级文献"],
      },
      {
        type: "context-injection",
        kind: "agent-instructions",
        source: "agent-instructions",
        form: "instructions",
        producer: "AGENTS.md",
        summary: "工作区指令有更新",
        details: ["AGENTS.md · 单向依赖"],
      },
      {
        type: "context-injection",
        kind: "skill-invocation",
        source: "skill-invocation",
        form: "catalog",
        producer: "pool-timeout",
        summary: "技能目录已挂上",
        details: ["skill pool-timeout"],
      },
      {
        type: "notice",
        id: "n-5",
        kind: "compaction",
        title: "Context",
        summary: "compact · 已压缩 18 条历史",
        detail: "18 → 4",
      },
      { type: "text", text: "已压缩 18 条历史，后面的回合只保留超时结论和补丁。" },
    ],
    { outcome: "worked", durationLabel: "6s", metricsLabel: "6s · 90 Tokens" }
  ),
  user("u-6", "跑一遍全量测试。"),
  assistant(
    "a-6",
    [
      {
        type: "reasoning",
        id: "r-6",
        status: "done",
        text: "全量测试会写缓存。先看命令会不会碰到共享 fixture。",
      },
      {
        type: "tool-call",
        id: "t-bash-6",
        toolName: "bash",
        status: "error",
        command: "pnpm test",
        errorMessage: "ELIFECYCLE · Test suite failed to run",
        exitCode: 1,
      },
      { type: "text", text: "全量测试没有跑起来，fixture 锁被另一个进程占用。" },
    ],
    {
      outcome: "failed",
      error: { code: "ELIFECYCLE", message: "全量测试没有跑起来" },
      metricsLabel: "Failed",
    }
  ),
  user("u-7", "先停一下，我自己看锁。"),
  assistant(
    "a-7",
    [
      {
        type: "reasoning",
        id: "r-7",
        status: "done",
        text: "用户要求停下。不再申请执行命令。",
      },
      {
        type: "tool-call",
        id: "t-bash-7",
        toolName: "bash",
        status: "denied",
        command: "pnpm test --bail",
      },
      { type: "text", text: "已停下。工作区补丁还在，锁释放后可以再跑。" },
    ],
    { outcome: "stopped", metricsLabel: "Stopped" }
  ),
  user("u-8", "按 748px 窄列把这一串对话收成骨架，我要看完整一轮。"),
  assistant(
    "a-8",
    [
      {
        type: "context-injection",
        kind: "cron",
        source: "cron",
        form: "snapshot",
        producer: "nightly",
        summary: "定时快照：对话列宽度与行距",
        details: ["column 748px", "process gap 4px", "answer gap 12px"],
      },
      {
        type: "reasoning",
        id: "r-8a",
        status: "done",
        text: "先确认一下窄列里哪些行必须留下。\n\n回合头只留给历史，最新一轮保持平铺。思考和工具都收成 24px。",
      },
      {
        type: "task-list",
        id: "tasks-8",
        run: true,
        workingLabel: "正在铺开读取、搜索和编辑",
        tasks: [
          {
            title: "已量完对话列",
            runningTitle: "正在量对话列…",
            steps: [
              { label: "消息列居中", chips: [{ label: "748px" }] },
              { label: "滚动区两侧留白", chips: [{ label: "16px" }] },
              { label: "过程行距", query: "4px" },
              { label: "回答与过程分开", query: "12px" },
            ],
          },
          {
            title: "已归并过程类别",
            runningTitle: "正在归并过程类别…",
            steps: [
              { label: "读取会话列样式", chips: [{ label: "ChatView.module.css" }] },
              {
                label: "对照工具行",
                sources: [
                  { title: "ToolRow", domain: "ui-tool", kind: "code" },
                  { title: "Turn process", domain: "ui-chat", kind: "doc" },
                ],
              },
              { label: "思考行只留一行摘要" },
              { label: "交付物改成文件卡" },
            ],
          },
          {
            title: "已铺开最新回合",
            runningTitle: "正在铺开最新回合…",
            steps: [
              { label: "历史回合收成 Worked" },
              { label: "失败和中断保持展开" },
              { label: "右侧刻度轨对齐用户问题" },
              { label: "回到底部的圆形按钮留在右下" },
            ],
          },
        ],
      },
      {
        type: "tool-call",
        id: "t-read-8",
        toolName: "read",
        status: "running",
        filePath: "src/lib/session.ts",
        readExcerpt: "acquireTimeoutMillis: 3_000",
        input: { path: "src/lib/session.ts", offset: 16, limit: 20 },
        output: { text: "acquireTimeoutMillis: 3_000" },
      },
      {
        type: "tool-call",
        id: "t-grep-8",
        toolName: "grep",
        status: "completed",
        searchQuery: "max-w-[748px]",
        input: { pattern: "max-w-\\[748px\\]", path: "registry-web" },
        output: { matches: ["registry/blocks/agent-ui/agent-chat-thread.tsx"] },
      },
      {
        type: "tool-call",
        id: "t-glob-8",
        toolName: "glob",
        status: "completed",
        searchQuery: "registry/blocks/agent-ui/*.tsx",
      },
      {
        type: "tool-call",
        id: "t-bash-8",
        toolName: "bash",
        status: "completed",
        command: "pnpm test session-pool",
        terminalOutput: "✓ 8 tests",
        exitCode: 0,
      },
      {
        type: "tool-call",
        id: "t-edit-8",
        toolName: "edit",
        status: "completed",
        filePath: "packages/client/ui-chat/src/ChatView.module.css",
        diffLines: [
          { text: "max-width: 720px;", variant: "removed" },
          { text: "max-width: 748px;", variant: "added" },
        ],
      },
      {
        type: "tool-call",
        id: "t-web-8",
        toolName: "web_search",
        status: "completed",
        webQuery: "conversation column width",
        webResults: [
          { title: "Chat column rhythm", url: "https://example.com/chat-column", snippet: "748px centered column" },
          { title: "Tool row density", url: "https://example.com/tool-row", snippet: "24px disclosure" },
        ],
      },
      {
        type: "tool-call",
        id: "t-fetch-8",
        toolName: "web_fetch",
        status: "completed",
        webQuery: "https://example.com/chat-column",
      },
      {
        type: "tool-call",
        id: "t-ask-8",
        toolName: "ask_user_question",
        status: "completed",
        questions: [{ prompt: "列宽就按 748px？", options: ["748", "720"], answer: "748" }],
      },
      {
        type: "tool-call",
        id: "t-job-8",
        toolName: "job_output",
        status: "completed",
        command: "job session-pool",
        terminalOutput: "✓ tests/auth/session-pool.test.ts (8 tests) 812ms\nidle recycle ok",
      },
      {
        type: "tool-call",
        id: "t-lint-8",
        toolName: "lint_repo",
        status: "completed",
        input: { target: "src" },
        output: "ok",
      },
      {
        type: "tool-call",
        id: "t-write-8",
        toolName: "write",
        status: "completed",
        filePath: "registry-web/app/_demos/dsh-skeleton-thread.tsx",
      },
      {
        type: "reasoning",
        id: "r-8b",
        status: "done",
        text: "过程已经收进组头。答案留在组外，用 14/24 的正文。",
      },
      {
        type: "text",
        text: "窄列已经按这个骨架铺开。历史回合收成一行 `Worked`，这一轮保持平铺。",
      },
      {
        type: "text",
        text: "过程行是 24px：思考、弧形任务树、Read / Grep / Bash / Edit。答案在过程下面，间距拉开一档。",
      },
      {
        type: "text",
        text: "右侧刻度可以跳回任意一句用户问题。失败和中断的回合没有被收起来。",
      },
      {
        type: "deliverables",
        id: "d-8",
        items: [
          { id: "del-thread", kind: "file", title: "agent-chat-thread.tsx", summary: "748px 对话列" },
          { id: "del-rail", kind: "file", title: "turn-rail.tsx", summary: "28px 刻度轨" },
        ],
      },
    ],
    { outcome: "worked", durationLabel: "1m 04s", metricsLabel: "1m 04s · 3,420 Tokens" }
  ),
  {
    id: "m-wake",
    role: "user",
    parts: [
      {
        type: "context-injection",
        kind: "subagent-settled",
        source: "subagent-settled",
        form: "notice",
        waking: true,
        time: "11:33",
        stopReason: "completed",
        producer: "小准",
        senderSessionId: "sess-lit",
        summary: "子智能体已完成任务",
        details: [
          "已记录但未删条的质量提示（不作临床结论）",
          "",
          "- 适用条件照录未核验：5 条条件片段未在该组条件引文中逐字出现。",
          "- README.md 写明了 schema、读取约定与构建命令。",
        ],
      },
    ],
  },
]

const CHILD_MESSAGES: AgentThreadMessage[] = [
  {
    id: "c-in",
    role: "user",
    parts: [
      {
        type: "context-injection",
        kind: "agent-message",
        source: "agent-message",
        form: "relay",
        producer: "父会话",
        senderSessionId: "sess-main",
        summary: "检索连接池耗尽时的降级策略",
        details: ["source.kind = agent-message，form = relay"],
      },
    ],
  },
  assistant(
    "c-ai",
    [
      {
        type: "reasoning",
        id: "c-r",
        status: "done",
        text: "父会话只把任务递过来。文献和结论留在这条子会话里。",
      },
      {
        type: "tool-call",
        id: "c-web",
        toolName: "web_search",
        status: "completed",
        webQuery: "pool timeout fail fast",
        webResults: [
          { title: "Fail-fast pools", url: "https://example.com/pools", snippet: "acquire timeout" },
        ],
      },
      { type: "text", text: "超时后快速失败，比无限排队更稳。这句话由我自己发回父会话。" },
    ],
    { outcome: "worked", durationLabel: "1m 12s", metricsLabel: "1m 12s · 860 Tokens" }
  ),
]

export function skeletonCounts(messages: readonly AgentThreadMessage[]) {
  let text = 0
  let reasoning = 0
  let tools = 0
  let exchanges = 0
  for (const message of messages) {
    if (message.role === "user" || message.role === "assistant") exchanges += 1
    for (const part of message.parts) {
      if (part.type === "text") text += 1
      if (part.type === "reasoning") reasoning += 1
      if (part.type === "tool-call") tools += 1
    }
  }
  return { text, reasoning, tools, exchanges, total: text + reasoning + tools + exchanges }
}

export function DshSkeletonThread() {
  const [detail, setDetail] = React.useState<ThreadDetail>("standard")
  const [diving, setDiving] = React.useState(false)
  const [lane, setLane] = React.useState<"parent" | "child">("parent")
  const messages = lane === "parent" ? SKELETON_MESSAGES : CHILD_MESSAGES
  const counts = skeletonCounts(messages)

  return (
    <div className="flex h-[760px] flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {counts.total} 项 · 文本 {counts.text} · 思维链 {counts.reasoning} · 工具 {counts.tools} · 往来 {counts.exchanges}
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant={lane === "parent" ? "secondary" : "outline"}
            onClick={() => setLane("parent")}
          >
            父会话
          </Button>
          <Button
            type="button"
            size="xs"
            variant={lane === "child" ? "secondary" : "outline"}
            onClick={() => setLane("child")}
          >
            子会话
          </Button>
          {(["standard", "detailed", "verbose"] as const).map((mode) => (
            <Button
              key={mode}
              type="button"
              size="xs"
              variant={detail === mode ? "secondary" : "outline"}
              onClick={() => setDetail(mode)}
            >
              {mode}
            </Button>
          ))}
          <Button
            type="button"
            size="xs"
            variant={diving ? "secondary" : "outline"}
            onClick={() => setDiving((current) => !current)}
          >
            深潜
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-3xl border bg-background">
        <AgentChatThread
          messages={messages}
          detail={detail}
          pendingLabel={diving ? "正在分析请求" : null}
        />
      </div>
    </div>
  )
}
