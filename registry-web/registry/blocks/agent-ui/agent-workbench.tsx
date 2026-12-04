"use client"

import * as React from "react"
import {
  BotIcon,
  CheckCircle2Icon,
  Code2Icon,
  FileCode2Icon,
  FolderGit2Icon,
  HistoryIcon,
  LayersIcon,
  PanelRightCloseIcon,
  PanelRightOpenIcon,
  PlusIcon,
  ShieldAlertIcon,
  TerminalIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { AgentThinking } from "@/registry/motion/text/agent-thinking"
import { Avatar, AvatarFallback } from "@/registry/ui/avatar"
import { Badge } from "@/registry/ui/badge"
import { Bubble, BubbleContent } from "@/registry/ui/bubble"
import { Button } from "@/registry/ui/button"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/registry/ui/code-block"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from "@/registry/ui/input-group"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/registry/ui/item"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
} from "@/registry/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@/registry/ui/message-scroller"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/registry/ui/resizable"
import { Separator } from "@/registry/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/registry/ui/sidebar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/ui/tabs"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/registry/ui/trace"

export interface WorkbenchSessionItem {
  id: string
  title: string
  active?: boolean
}

export interface WorkbenchTraceStep {
  id: string
  title: string
  duration: string
  detail?: string
  status?: "running" | "error" | "pending"
}

export interface AgentWorkbenchProps {
  workspaceName?: string
  sessions?: WorkbenchSessionItem[]
  userPrompt?: string
  traceSteps?: WorkbenchTraceStep[]
  assistantReply?: string
  pendingToolApproval?: {
    command: string
    reason: string
  } | null
  artifactCode?: {
    filename: string
    lines: Array<{
      text: string
      variant?: "default" | "added" | "removed" | "highlighted"
    }>
  }
  terminalOutput?: string
  defaultRightPaneOpen?: boolean
  className?: string
}

const DEFAULT_SESSIONS: WorkbenchSessionItem[] = [
  { id: "s1", title: "重构支付网关状态机与单测", active: true },
  { id: "s2", title: "审查 OKLCH 暗色对比度门禁" },
  { id: "s3", title: "接入 MCP 数据库只读查询工具" },
]

const DEFAULT_STEPS: WorkbenchTraceStep[] = [
  {
    id: "t1",
    title: "扫描工作区路由与鉴权中间件依赖图",
    duration: "0.8s",
    detail: "已定位 src/auth/session.ts 与 3 处过期 Token 刷新分支。",
  },
  {
    id: "t2",
    title: "生成无锁并发刷新补丁并通过类型检查",
    duration: "1.4s",
    detail: "使用共享 Promise 单飞队列消除并发 401 竞态条件。",
  },
]

const DEFAULT_DIFF_LINES: NonNullable<
  AgentWorkbenchProps["artifactCode"]
>["lines"] = [
  { text: "export async function refreshAccessToken(token: string) {" },
  {
    text: "  return fetch('/api/auth/refresh', { method: 'POST' })",
    variant: "removed",
  },
  {
    text: "  if (!inflightRefresh) {",
    variant: "added",
  },
  {
    text: "    inflightRefresh = requestRefresh(token).finally(() => {",
    variant: "added",
  },
  { text: "      inflightRefresh = null", variant: "added" },
  { text: "    })", variant: "added" },
  { text: "  }", variant: "added" },
  { text: "  return inflightRefresh", variant: "highlighted" },
  { text: "}" },
]

export function AgentWorkbench({
  workspaceName = "Agent Studio Pro",
  sessions = DEFAULT_SESSIONS,
  userPrompt = "帮我排查登录态偶发并发刷新失效的问题，给出最小修复 Diff 并在沙盒跑一遍单测。",
  traceSteps = DEFAULT_STEPS,
  assistantReply = "已定位到根因：多个并行请求同时收到 `401` 时各自发起了独立的刷新请求，导致后到达的旧 Refresh Token 被服务端判定重放失效。已在右侧生成单飞队列（Singleflight）修复补丁，确认后即可在隔离沙盒执行回归测试。",
  pendingToolApproval = {
    command: "pnpm vitest run src/auth/session.test.ts",
    reason: "申请在只读沙盒中执行鉴权回归单测套件（预计耗时 2s）",
  },
  artifactCode = {
    filename: "src/auth/session.ts",
    lines: DEFAULT_DIFF_LINES,
  },
  terminalOutput = "$ pnpm tsc --noEmit\n✓ No TypeScript errors found (412ms)\n\n$ pnpm vitest run src/auth/session.test.ts\n ✓ src/auth/session.test.ts (6 tests) 184ms\n   ✓ deduplicates 5 concurrent 401 refresh calls into 1 network request\n   ✓ clears inflight lock cleanly after rejection",
  defaultRightPaneOpen = true,
  className,
}: AgentWorkbenchProps) {
  const [rightOpen, setRightOpen] = React.useState(defaultRightPaneOpen)
  const [approvalState, setApprovalState] = React.useState<
    "approval-requested" | "approved" | "denied"
  >("approval-requested")
  const [draft, setDraft] = React.useState("")

  return (
    <div
      data-slot="block-agent-workbench"
      className={cn(
        "relative h-[640px] w-full transform-gpu overflow-hidden rounded-2xl border bg-sidebar shadow-xs",
        className
      )}
    >
      {/* 非全屏嵌入时必须加 min-h-0 覆盖 SidebarProvider 默认 min-h-svh (03 分册红线 4) */}
      <SidebarProvider
        className="h-full min-h-0"
        style={
          {
            "--sidebar-width": "14.5rem",
            "--header-height": "2.75rem",
          } as React.CSSProperties
        }
      >
        {/* 左栏：会话导航栏 */}
        <Sidebar variant="inset" collapsible="icon" className="h-full">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" tooltip={workspaceName}>
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <LayersIcon className="size-4" />
                  </div>
                  <div className="grid flex-1 text-left text-xs leading-tight">
                    <span className="truncate font-semibold">
                      {workspaceName}
                    </span>
                    <span className="truncate text-muted-foreground">
                      智能体研发工作区
                    </span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="flex items-center justify-between">
                <span>历史任务流</span>
                <PlusIcon className="size-3.5 cursor-pointer text-muted-foreground hover:text-foreground" />
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {sessions.map((s) => (
                    <SidebarMenuItem key={s.id}>
                      <SidebarMenuButton isActive={s.active} tooltip={s.title}>
                        <HistoryIcon className="size-4" />
                        <span className="truncate">{s.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="仓库分支 main">
                  <FolderGit2Icon className="size-4 text-muted-foreground" />
                  <span className="truncate font-mono text-xs">
                    main · 已同步
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        {/* 中栏 + 右栏：可拖拽弹性分屏主画布 */}
        <SidebarInset className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
          <ResizablePanelGroup orientation="horizontal" className="h-full min-h-0">
            {/* 中栏：对话与思考链流 (@container/chat) */}
            <ResizablePanel defaultSize={rightOpen ? 54 : 100} minSize={38}>
              <div className="@container/chat flex h-full min-h-0 flex-col">
                <header className="flex h-(--header-height) shrink-0 items-center justify-between border-b px-3">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <SidebarTrigger className="-ml-1" />
                    <Separator
                      orientation="vertical"
                      className="mx-1 data-[orientation=vertical]:h-4"
                    />
                    <span className="truncate text-xs font-medium">
                      {sessions.find((s) => s.active)?.title ?? workspaceName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="secondary"
                      className="hidden bg-success/15 text-success @md/chat:inline-flex"
                    >
                      沙盒就绪
                    </Badge>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => setRightOpen((v) => !v)}
                    >
                      {rightOpen ? (
                        <PanelRightCloseIcon />
                      ) : (
                        <PanelRightOpenIcon />
                      )}
                      <span className="hidden @sm/chat:inline">
                        {rightOpen ? "收起工作台" : "展开工作台"}
                      </span>
                    </Button>
                  </div>
                </header>

                {/* 独立滚动消息区 */}
                <MessageScroller className="flex-1">
                  <MessageScrollerViewport className="px-4 py-5">
                    <MessageScrollerContent className="mx-auto w-full max-w-[var(--measure-prose)]">
                      {/* 用户消息 */}
                      <MessageScrollerItem>
                        <Message align="end">
                          <MessageContent>
                            <Bubble variant="secondary">
                              <BubbleContent>{userPrompt}</BubbleContent>
                            </Bubble>
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>

                      {/* 智能体回复：思考链 Trace + 工具审批 Item (独立于 Trace 之外) + 正文 */}
                      <MessageScrollerItem>
                        <Message align="start">
                          <MessageAvatar className="self-start">
                            <Avatar className="size-7">
                              <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                                <BotIcon className="size-3.5" />
                              </AvatarFallback>
                            </Avatar>
                          </MessageAvatar>
                          <MessageContent>
                            <MessageHeader className="px-0">
                              DeepAgent · 架构师模式
                            </MessageHeader>

                            {/* 官方 Trace 原语：可折叠多步推理轨迹 */}
                            <Trace>
                              <TraceCollapsible defaultOpen>
                                <TraceCollapsibleTrigger>
                                  <TraceLine>
                                    <TraceIcon>
                                      <CheckCircle2Icon className="text-success" />
                                    </TraceIcon>
                                    <TraceTitle>
                                      已完成 {traceSteps.length} 步代码诊断
                                    </TraceTitle>
                                    <TraceDescription>2.2s</TraceDescription>
                                  </TraceLine>
                                </TraceCollapsibleTrigger>
                                <TraceCollapsibleContent className="flex flex-col gap-2">
                                  {traceSteps.map((step) => (
                                    <div
                                      key={step.id}
                                      className="flex flex-col gap-0.5"
                                    >
                                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-foreground/85">
                                        <span className="truncate">
                                          {step.title}
                                        </span>
                                        <span className="font-mono text-muted-foreground tabular-nums">
                                          {step.duration}
                                        </span>
                                      </div>
                                      {step.detail && (
                                        <p className="text-xs text-muted-foreground">
                                          {step.detail}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </TraceCollapsibleContent>
                              </TraceCollapsible>
                            </Trace>

                            <div className="prose-cjk text-sm text-foreground">
                              {assistantReply}
                            </div>

                            {/* 工具调用安全规范 (02 分册 §5.1)：待人工审批时独立于 Trace 之外渲染 Item */}
                            {pendingToolApproval &&
                              approvalState === "approval-requested" && (
                                <Item
                                  variant="outline"
                                  size="sm"
                                  className="border-warning/40 bg-warning/8"
                                >
                                  <ItemMedia variant="icon">
                                    <ShieldAlertIcon className="text-warning" />
                                  </ItemMedia>
                                  <ItemContent>
                                    <ItemTitle className="font-mono text-xs">
                                      {pendingToolApproval.command}
                                    </ItemTitle>
                                    <ItemDescription>
                                      {pendingToolApproval.reason}
                                    </ItemDescription>
                                  </ItemContent>
                                  <ItemActions>
                                    <Button
                                      variant="outline"
                                      size="xs"
                                      onClick={() => setApprovalState("denied")}
                                    >
                                      拒绝
                                    </Button>
                                    <Button
                                      size="xs"
                                      onClick={() =>
                                        setApprovalState("approved")
                                      }
                                    >
                                      批准执行
                                    </Button>
                                  </ItemActions>
                                </Item>
                              )}

                            {approvalState === "approved" && (
                              <div className="rounded-xl border border-border/60 bg-muted/40 px-3 py-2">
                                <AgentThinking
                                  variant="wave"
                                  tone="accent"
                                  label="正在沙盒运行回归单测并汇总覆盖率"
                                />
                              </div>
                            )}

                            {approvalState === "denied" && (
                              <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground">
                                <span>已取消命令执行，等待补充指令。</span>
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  onClick={() =>
                                    setApprovalState("approval-requested")
                                  }
                                >
                                  重新发起
                                </Button>
                              </div>
                            )}
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    </MessageScrollerContent>
                  </MessageScrollerViewport>
                  <MessageScrollerButton direction="end" />
                </MessageScroller>

                {/* 底部紧凑输入栏 */}
                <div className="shrink-0 border-t border-border/50 p-3">
                  <div className="mx-auto w-full max-w-[var(--measure-prose)]">
                    <InputGroup className="rounded-xl bg-card">
                      <InputGroupTextarea
                        rows={1}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="继续追问或补充修改要求…"
                        className="min-h-9 resize-none text-sm"
                      />
                      <InputGroupAddon align="inline-end">
                        <Button
                          size="xs"
                          disabled={!draft.trim()}
                          onClick={() => setDraft("")}
                        >
                          发送
                        </Button>
                      </InputGroupAddon>
                    </InputGroup>
                  </div>
                </div>
              </div>
            </ResizablePanel>

            {/* 右栏：Artifact Diff 与局部 data-theme="mono" 极客终端面板 */}
            {rightOpen && (
              <>
                <ResizableHandle withHandle />
                <ResizablePanel defaultSize={46} minSize={30}>
                  <Tabs
                    defaultValue="diff"
                    className="@container/panel flex h-full min-h-0 flex-col bg-card/40"
                  >
                    <div className="flex h-(--header-height) shrink-0 items-center justify-between border-b px-3">
                      <TabsList className="h-7">
                        <TabsTrigger value="diff" className="gap-1 px-2.5 text-xs">
                          <FileCode2Icon className="size-3.5" />
                          <span>代码补丁</span>
                        </TabsTrigger>
                        <TabsTrigger
                          value="terminal"
                          className="gap-1 px-2.5 text-xs"
                        >
                          <TerminalIcon className="size-3.5" />
                          <span>沙盒终端 (Mono)</span>
                        </TabsTrigger>
                      </TabsList>
                      <Badge variant="outline" className="font-mono text-xs">
                        +6 −1
                      </Badge>
                    </div>

                    <TabsContent
                      value="diff"
                      className="mt-0 flex-1 min-h-0 overflow-y-auto p-3"
                    >
                      {artifactCode && (
                        <CodeBlock size="sm">
                          <CodeBlockHeader>
                            <CodeBlockTitle>
                              <Code2Icon />
                              {artifactCode.filename}
                            </CodeBlockTitle>
                            <CodeBlockActions>
                              <CodeBlockCopyButton
                                value={artifactCode.lines
                                  .map((l) => l.text)
                                  .join("\n")}
                              />
                            </CodeBlockActions>
                          </CodeBlockHeader>
                          <CodeBlockContent lineNumbers>
                            {artifactCode.lines.map((line, idx) => (
                              <CodeBlockLine
                                key={idx}
                                variant={line.variant ?? "default"}
                              >
                                {line.text}
                              </CodeBlockLine>
                            ))}
                          </CodeBlockContent>
                        </CodeBlock>
                      )}
                    </TabsContent>

                    {/* 局部作用域挂载 data-theme="mono"：零阴影全等宽终端风！ */}
                    <TabsContent
                      value="terminal"
                      data-theme="mono"
                      className="mt-0 flex-1 min-h-0 overflow-y-auto bg-background p-3 text-foreground"
                    >
                      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                        <span>局部作用域: data-theme=&quot;mono&quot;</span>
                        <Badge variant="secondary">exit 0</Badge>
                      </div>
                      <CodeBlock size="sm">
                        <CodeBlockHeader>
                          <CodeBlockTitle>
                            <TerminalIcon />
                            pwsh · sandbox-runner
                          </CodeBlockTitle>
                          <CodeBlockActions>
                            <CodeBlockCopyButton value={terminalOutput} />
                          </CodeBlockActions>
                        </CodeBlockHeader>
                        <CodeBlockContent wrap>
                          {terminalOutput}
                        </CodeBlockContent>
                      </CodeBlock>
                    </TabsContent>
                  </Tabs>
                </ResizablePanel>
              </>
            )}
          </ResizablePanelGroup>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}
