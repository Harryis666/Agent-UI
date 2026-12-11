"use client"

import * as React from "react"
import {
  ResearchAgentHub,
  type HubAgent,
  type HubAction,
  type HubCreation,
  type HubDraft,
  type HubPendingRun,
  type HubPlugin,
  type HubRun,
  type HubRuntime,
  type HubSkill,
} from "@/registry/blocks/agent-ui/research-workbench/research-agent-hub"
import {
  ResearchOffice,
  type OfficeAgent,
  type OfficeManifest,
} from "@/registry/blocks/agent-ui/research-workbench/research-office"
import {
  ResearchRunLog,
  type ResearchRunLogEvent,
} from "@/registry/blocks/agent-ui/research-workbench/research-run-log"

const runtimes: HubRuntime[] = [
  { id: "dsh-native", label: "DSH 原生会话", available: true },
  {
    id: "claude-code",
    label: "Claude Code CLI",
    available: false,
    reason: "未检测到本机登录态",
  },
  {
    id: "codex",
    label: "Codex CLI",
    available: false,
    reason: "未安装本地可执行文件",
  },
]

const skills: HubSkill[] = [
  {
    id: "research-lookup",
    label: "research-lookup",
    description: "检索 OpenAlex、Crossref 与 arXiv 公开文献并汇总题录。",
    category: "文献",
    tags: ["检索", "search"],
  },
  {
    id: "citation-audit",
    label: "citation-audit",
    description: "将每条学术论点与原文页码、版面块锚点逐条核对。",
    category: "文献",
    tags: ["引用", "出处"],
  },
  {
    id: "unit-check",
    label: "unit-check",
    description: "核对气动与传热公式中的物理量单位与量纲。",
    category: "物理",
    dependencies: ["pint"],
    missingDependencies: ["pint"],
  },
]

const plugins: HubPlugin[] = [
  {
    id: "werden-literature",
    label: "werden-literature",
    description: "多源文献检索、MinerU/PDF.js 解析与出处审计",
    kind: "plugin",
    status: "ready",
  },
  {
    id: "local-rag",
    label: "local-rag",
    description: "本地全文与向量混合索引检索",
    kind: "mcp",
    status: "missing-key",
  },
  {
    id: "experiment-index",
    label: "experiment-index",
    description: "CFD 算例与风洞工况归档连接器",
    kind: "mcp",
    status: "offline",
  },
]

const literature: HubAgent = {
  id: "werden-literature",
  name: "文献情报",
  role: "多源文献检索与出处审计",
  kind: "builtin",
  runtime: "dsh-native",
  prompt:
    "你是严谨的文献情报专家。每条学术结论都要回溯到具体文献及原文页码，分别标注直接证据、摘要级线索与待核实推论。",
  skills: ["research-lookup", "citation-audit"],
  plugins: ["werden-literature", "local-rag"],
  permissions: { "werden-literature": "allow", "local-rag": "ask" },
  revision: 4,
  tone: 2,
  status: "running",
  stats: { tokens: 334000, tasks: 49, demo: true },
}

const blank: HubAgent = {
  id: "",
  name: "",
  role: "",
  kind: "custom",
  runtime: "dsh-native",
  prompt: "",
  skills: [],
  plugins: [],
  permissions: {},
  revision: 1,
}

const initialAgents: HubAgent[] = [
  literature,
  {
    ...blank,
    id: "werden-supervisor",
    name: "小准 · 课题总控",
    role: "跨课题统筹派活与证据汇总",
    kind: "builtin",
    prompt: "统筹拆解用户研究问题，按需派发给文献、实验与写作分身，并在回合末尾校验出处锚点。",
    skills: ["citation-audit"],
    plugins: ["werden-literature"],
    permissions: { "werden-literature": "allow" },
    revision: 2,
    tone: 1,
    status: "idle",
  },
  {
    ...blank,
    id: "werden-math",
    name: "数学研究分身",
    role: "数学推演、反例构造与形式化证明总控",
    kind: "builtin",
    parentId: "werden-supervisor",
    prompt: "统筹数学问题的推演、反例与形式化证明，并把开放探索和独立复核派给下属分身。",
    revision: 1,
    tone: 3,
    status: "idle",
  },
  {
    ...blank,
    id: "werden-math-explorer",
    name: "数学证明探索者",
    role: "开放方向探索、白板沉淀与草图构造",
    kind: "builtin",
    parentId: "werden-math",
    prompt: "在数学研究分身名下探索开放方向，把活路和死胡同都留在白板上。",
    revision: 1,
    tone: 3,
    status: "idle",
  },
  {
    ...blank,
    id: "werden-math-referee",
    name: "数学独立审稿人",
    role: "逐行逻辑复核与两轮淘汰裁决",
    kind: "builtin",
    parentId: "werden-math",
    prompt: "独立复核证明草稿，两轮淘汰站不住的步骤，不替探索者改写结论。",
    revision: 1,
    tone: 1,
    status: "idle",
  },
  {
    ...blank,
    id: "werden-design",
    name: "实验设计",
    role: "对照矩阵与量纲核验",
    kind: "builtin",
    prompt: "设计可复现的数值与风洞对照实验，明确自变量、边界条件与证伪判据。",
    skills: ["unit-check"],
    revision: 2,
    tone: 3,
    status: "waiting_approval",
  },
  {
    ...blank,
    id: "codex-lab",
    name: "Codex 算例助手",
    role: "外部网格与后处理脚本",
    kind: "external",
    runtime: "codex",
    prompt: "在受控沙盒内编写参数化前缘半径生成与热流曲线拟合脚本。",
    permissionsMapped: false,
    tone: 4,
    status: "idle",
  },
  {
    ...blank,
    id: "aero-notes",
    name: "气动读书笔记",
    role: "整理课题组周报与公式卡片",
    kind: "custom",
    prompt: "将精读后的论文整理为统一符号表的中文读书卡片，保留全部页码锚点。",
    skills: ["citation-audit"],
    tone: 5,
    status: "idle",
  },
]

const runs: HubRun[] = [
  {
    id: "run-survey-01",
    date: "12/06",
    title: "乘波体前缘热流与升阻比权衡文献调研",
    action: "conversation",
  },
  {
    id: "run-audit-02",
    date: "12/05",
    title: "核对 3 篇高超声速论文页级锚点",
    action: "log",
  },
]

const OFFICE_MANIFEST: OfficeManifest = {
  width: 720,
  height: 440,
  desks: [
    { id: "desk-1", x: 18, y: 26, agentId: "werden-supervisor" },
    { id: "desk-2", x: 50, y: 26, agentId: "werden-literature" },
    { id: "desk-3", x: 82, y: 26, agentId: "werden-design" },
    { id: "desk-4", x: 18, y: 60, agentId: "codex-lab" },
    { id: "desk-5", x: 50, y: 60, agentId: "aero-notes" },
    { id: "desk-6", x: 82, y: 60 },
  ],
  restArea: { x: 50, y: 88 },
}

const DEMO_LOG_EVENTS: ResearchRunLogEvent[] = [
  {
    at: "10:42:08",
    stream: "stdout",
    toolName: "werden_lit_search",
    text: "检索 \"waverider blunted leading edge aerothermal L/D\" → OpenAlex 8 篇，arXiv 4 篇（Semantic Scholar 429 已显式降级）。",
  },
  {
    at: "10:42:12",
    stream: "stdout",
    toolName: "werden_paper_parse",
    text: "MinerU 版面精排完成：Anderson_2024_JSR.pdf（共 12 页，生成 38 处坐标级锚点）。",
  },
  {
    at: "10:42:16",
    stream: "stdout",
    toolName: "werden_evidence_audit",
    text: "综述草稿审计通过：3 / 3 条核心结论均绑定 verified 锚点。",
  },
]

function downloadAgent(a: HubAgent) {
  const { prompt, ...metadata } = a
  const content = `---\n${JSON.stringify(metadata, null, 2)}\n---\n\n${prompt}\n`
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/markdown;charset=utf-8" })
  )
  const link = document.createElement("a")
  link.href = url
  link.download = `${a.id}.md`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function TeamHubDemo({
  activeView: controlledView,
  onActiveViewChange,
  hideHeader = false,
}: {
  activeView?: "team" | "office"
  onActiveViewChange?: (view: "team" | "office") => void
  hideHeader?: boolean
} = {}) {
  const [saved, setSaved] = React.useState(initialAgents)
  const [drafts, setDrafts] = React.useState<Record<string, Partial<HubDraft>>>({})
  const [selectedId, setSelectedId] = React.useState(literature.id)
  const [internalView, setInternalView] = React.useState<"team" | "office">("team")
  const activeView = controlledView ?? internalView
  const setActiveView = (next: "team" | "office") => {
    if (controlledView === undefined) setInternalView(next)
    onActiveViewChange?.(next)
  }
  const [pendingRuns, setPendingRuns] = React.useState<
    Array<HubPendingRun & { agentId: string }>
  >([
    {
      id: "run-cfd-check-09",
      agentId: "werden-design",
      status: "waiting_approval",
      summary: "申请调用 unit-check 核验来流马赫数 Ma=6 与壁温边界量纲一致性",
    },
  ])
  const [activeLogRunId, setActiveLogRunId] = React.useState<string | null>(null)
  const [inspector, setInspector] = React.useState<{
    title: string
    content: string
  } | null>(null)

  const agents = saved.map((a) => ({ ...a, ...drafts[a.id] }))

  const clearDraft = (id: string) =>
    setDrafts((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })

  const selectAgent = (id: string) => {
    setSelectedId(id)
  }

  const create = (data: HubCreation) => {
    const base = agents.find((a) => a.id === data.templateId) ?? blank
    const agent: HubAgent = {
      ...base,
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      name: data.name,
      role: data.role,
      runtime: data.runtime,
      kind: "custom",
      revision: 1,
      isModified: false,
      status: "idle",
      stats: undefined,
    }
    setSaved((prev) => [...prev, agent])
    selectAgent(agent.id)
  }

  const action = (act: HubAction, id: string) => {
    const a = agents.find((x) => x.id === id)
    if (!a) return
    switch (act) {
      case "clone":
        create({
          name: `${a.name} 副本`,
          role: a.role,
          runtime: a.runtime,
          templateId: id,
        })
        break
      case "export":
        downloadAgent(a)
        break
      case "delete":
        if (a.kind === "custom") {
          setSaved((prev) => prev.filter((x) => x.id !== id))
          clearDraft(id)
          selectAgent(literature.id)
        }
        break
      case "reset": {
        const base = initialAgents.find((x) => x.kind === "builtin" && x.id === id)
        if (base) {
          setSaved((prev) =>
            prev.map((x) =>
              x.id === id ? { ...base, revision: x.revision + 1 } : x
            )
          )
          clearDraft(id)
        }
        break
      }
      case "chat":
        setInspector({
          title: `${a.name} · 新建会话修订快照`,
          content: `当前绑定修订：v${a.revision}（老会话保持创建时快照不变）\n运行底座：${a.runtime}\n已挂载技能：${a.skills.join("、") || "无"}\n\n--- 系统提示词 ---\n${saved.find((x) => x.id === id)?.prompt ?? ""}`,
        })
        break
    }
  }

  const settlePendingRun = (runId: string, approved: boolean) => {
    setPendingRuns((prev) => prev.filter((r) => r.id !== runId))
    setSaved((prev) =>
      prev.map((a) =>
        a.id === "werden-design"
          ? { ...a, status: approved ? "running" : "idle" }
          : a
      )
    )
  }

  const officeAgents: OfficeAgent[] = agents.map((a) => ({
    id: a.id,
    name: a.name,
    runtime: a.runtime as OfficeAgent["runtime"],
    activity:
      a.status === "waiting_approval"
        ? "waiting_approval"
        : a.id === "werden-literature" && a.status === "running"
          ? "literature"
          : a.status === "running"
            ? "coding"
            : "idle",
    runId:
      a.id === "werden-design" && pendingRuns[0]
        ? pendingRuns[0].id
        : a.id === "werden-literature"
          ? "run-survey-01"
          : undefined,
    summary:
      a.id === "werden-literature"
        ? "正在提取 Anderson 2024 第 4 页前缘热流峰值表格"
        : a.id === "werden-design" && pendingRuns[0]
          ? pendingRuns[0].summary
          : undefined,
  }))

  const selectedAgent = agents.find((a) => a.id === selectedId)

  const assembledPreview = selectedAgent
    ? `[Preset: ${selectedAgent.id}@v${selectedAgent.revision}]\nruntime: ${selectedAgent.runtime}\nskills: [${selectedAgent.skills.join(", ")}]\n\n${selectedAgent.prompt}`
    : undefined

  return (
    <ResearchAgentHub
      agents={agents}
      selectedId={selectedId}
      onSelect={selectAgent}
      skills={skills}
      plugins={plugins}
      runtimes={runtimes}
      history={selectedId === literature.id ? runs : []}
      packs={[
        {
          id: "literature",
          label: "文献检索与出处审计",
          skills: ["research-lookup", "citation-audit"],
        },
        { id: "physics", label: "物理量纲核验", skills: ["unit-check"] },
      ]}
      saveState={drafts[selectedId] ? "dirty" : "clean"}
      activeView={activeView}
      onActiveViewChange={setActiveView}
      hideHeader={hideHeader}
      assembledPreview={assembledPreview}
      pendingRuns={pendingRuns.filter((r) => r.agentId === selectedId)}
      onApproveRun={(runId) => settlePendingRun(runId, true)}
      onAbortRun={(runId) => settlePendingRun(runId, false)}
      onReviewPermissions={(id) => {
        setSaved((prev) =>
          prev.map((a) => (a.id === id ? { ...a, permissionsMapped: true } : a))
        )
      }}
      inspectorTitle={inspector?.title}
      inspectorContent={inspector?.content}
      onCloseInspector={() => setInspector(null)}
      officeSlot={
        <div className="flex flex-col gap-4">
          <ResearchOffice
            agents={officeAgents}
            manifest={OFFICE_MANIFEST}
            selectedId={selectedId}
            onSelect={selectAgent}
            stats={{
              todayTokens: null,
              activeRuns: officeAgents.filter((a) => a.activity !== "idle").length,
              week: [
                { date: "周一", count: 3 },
                { date: "周二", count: 5 },
                { date: "周三", count: 2 },
                { date: "周四", count: 6 },
                { date: "周五", count: 4 },
                { date: "周六", count: 1 },
                { date: "今日", count: 3 },
              ],
            }}
            onOpenChat={(agentId) => action("chat", agentId)}
            onOpenLog={(runId) => setActiveLogRunId(runId)}
            onApprove={(runId) => settlePendingRun(runId, true)}
            onReject={(runId) => settlePendingRun(runId, false)}
          />
          {activeLogRunId ? (
            <ResearchRunLog
              runId={activeLogRunId}
              events={DEMO_LOG_EVENTS}
              onClose={() => setActiveLogRunId(null)}
              className="h-56"
            />
          ) : null}
        </div>
      }
      onChange={(id, patch) =>
        setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
      }
      onSave={(id) => {
        const patch = drafts[id]
        if (!patch) return
        setSaved((prev) =>
          prev.map((x) =>
            x.id === id
              ? { ...x, ...patch, revision: x.revision + 1, isModified: true }
              : x
          )
        )
        clearDraft(id)
      }}
      onCreate={create}
      onAction={action}
      onRun={(run) =>
        setInspector({
          title: `${run.title} · ${run.action === "log" ? "运行日志" : "会话记录"}`,
          content:
            run.action === "log"
              ? DEMO_LOG_EVENTS.map((e) => `[${e.at}] (${e.toolName}) ${e.text}`).join("\n")
              : "演示会话摘要：\n已完成 12 篇候选文献初筛，定位 3 篇核心文献前缘半径定义差异，并输出综述 v2。",
        })
      }
      onSkill={(id) => {
        const s = skills.find((x) => x.id === id)
        if (s) {
          setInspector({
            title: `${s.label} · SKILL.md`,
            content: `# ${s.label}\n\n${s.description}\n\n分类：${s.category}\n依赖项：${s.dependencies?.join("、") ?? "无外部依赖"}${s.missingDependencies?.length ? `\n缺失依赖：${s.missingDependencies.join("、")}（运行前需在虚拟环境安装）` : ""}`,
          })
        }
      }}
      onConfigure={(id) =>
        setInspector({
          title: `${id} · 连接凭据说明`,
          content: "该 MCP 连接器通过宿主 ctx.credentials.resolve 按次实时解析密钥，不在前端明文落盘。",
        })
      }
    />
  )
}
