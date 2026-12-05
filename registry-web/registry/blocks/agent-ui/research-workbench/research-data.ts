import type {
  CapabilityModule,
  ReadinessCheck,
  ResearchAgent,
  ResearchDetailTab,
  ResearchEdge,
  ResearchGraphNode,
  ResearchInspiration,
  ResearchMaterial,
  ResearchQuickAction,
  ResearchRetrieval,
  ResearchTopic,
} from "./research-types"

export const DEMO_USER_NAME = "陈予安"
export const DEMO_USER_ROLE = "一年级研究生"

export const DEMO_AGENTS: ResearchAgent[] = [
  {
    id: "xiaozhun",
    name: "小准 · 课题总控",
    role: "Auto",
    kind: "auto",
    description: "统筹派活。不确定找谁时，先跟小准说。",
  },
  {
    id: "literature",
    name: "文献分身",
    role: "文献情报",
    kind: "specialist",
    description: "检索、阅读和给结论标出处。",
  },
  {
    id: "writing",
    name: "写作分身",
    role: "论文写作",
    kind: "specialist",
    description: "把已经有出处的判断写成段落。",
  },
  {
    id: "custom-aero",
    name: "气动笔记",
    role: "自定义预设",
    kind: "custom",
    description: "你在能力图里改装过的预设。演示数据，尚未写回。",
  },
]

const surveySessions = [
  { id: "sess-survey-1", title: "乘波体前缘该不该钝化", updatedLabel: "昨天" },
]
const ideaSessions = [
  { id: "sess-idea-1", title: "钝化半径和热流的关系", updatedLabel: "今天 09:40" },
]
const experimentSessions = [
  {
    id: "sess-exp-1",
    title: "马赫 6 的三组工况",
    updatedLabel: "今天 11:05",
  },
  {
    id: "sess-exp-2",
    title: "对照：锐前缘",
    updatedLabel: "今天 11:20",
  },
]

export const DEMO_TOPICS: ResearchTopic[] = [
  {
    id: "topic-aero",
    title: "临近空间乘波体前缘",
    summary: "钝化能不能兼顾热防护和升阻比。",
    nodes: [
      {
        id: "node-survey",
        topicId: "topic-aero",
        title: "乘波体前缘文献调研",
        kind: "survey",
        state: "done",
        sessionCount: surveySessions.length,
        sessions: surveySessions,
      },
      {
        id: "node-idea",
        topicId: "topic-aero",
        title: "小半径钝化猜想",
        kind: "idea",
        state: "attention",
        sessionCount: ideaSessions.length,
        sessions: ideaSessions,
      },
      {
        id: "node-experiment",
        topicId: "topic-aero",
        title: "马赫 6 风洞对照",
        kind: "experiment",
        state: "running",
        sessionCount: experimentSessions.length,
        sessions: experimentSessions,
      },
    ],
  },
  {
    id: "topic-empty",
    title: "还没开始的课题",
    summary: "空画布，用来看起步引导。",
    nodes: [],
  },
]

export const DEMO_EDGES: ResearchEdge[] = [
  { id: "edge-derives", source: "node-survey", target: "node-idea", kind: "derives" },
  { id: "edge-evidences", source: "node-survey", target: "node-experiment", kind: "evidences" },
  { id: "edge-tests", source: "node-experiment", target: "node-idea", kind: "tests" },
  { id: "edge-questions", source: "node-idea", target: "node-survey", kind: "questions" },
  { id: "edge-inspires", source: "node-idea", target: "node-experiment", kind: "inspires" },
  { id: "edge-cites", source: "node-experiment", target: "node-survey", kind: "cites" },
]

export const DEMO_GRAPH_NODES: ResearchGraphNode[] = [
  {
    id: "topic-aero",
    topicId: "topic-aero",
    title: "临近空间乘波体前缘",
    kind: "topic",
    state: "running",
    sessionCount: 4,
    x: 120,
    y: 80,
  },
  {
    id: "topic-empty",
    topicId: "topic-empty",
    title: "还没开始的课题",
    kind: "topic",
    state: "idle",
    sessionCount: 0,
    x: 460,
    y: 80,
  },
  {
    id: "node-survey",
    topicId: "topic-aero",
    title: "乘波体前缘文献调研",
    kind: "survey",
    state: "done",
    sessionCount: 1,
    x: 80,
    y: 60,
  },
  {
    id: "node-idea",
    topicId: "topic-aero",
    title: "小半径钝化猜想",
    kind: "idea",
    state: "attention",
    sessionCount: 1,
    x: 320,
    y: 40,
  },
  {
    id: "node-experiment",
    topicId: "topic-aero",
    title: "马赫 6 风洞对照",
    kind: "experiment",
    state: "running",
    sessionCount: 2,
    x: 200,
    y: 220,
  },
]

export const DEMO_QUICK_ACTIONS: ResearchQuickAction[] = [
  { id: "qa-survey", label: "开始一次文献调研", prompt: "帮我调研乘波体前缘钝化的热流与升阻比。" },
  { id: "qa-gap", label: "找这个猜想的缺口", prompt: "小半径钝化的文献里，还缺哪一类证据？" },
  { id: "qa-experiment", label: "列一组对照实验", prompt: "给马赫 6 的前缘对照列三组工况。" },
  { id: "qa-paragraph", label: "写一段带出处的话", prompt: "用已经读过的文献，写一段关于前缘钝化的话，每句都标出处。" },
]

export const DEMO_INSPIRATIONS: ResearchInspiration[] = [
  {
    id: "insp-waverider",
    title: "乘波体为什么怕热",
    summary: "一条从热流文献走到钝化猜想的示例。",
    topicId: "topic-aero",
  },
  {
    id: "insp-tunnel",
    title: "风洞里怎么对照",
    summary: "锐前缘和钝前缘各跑一组，看升阻比掉多少。",
    topicId: "topic-aero",
  },
  {
    id: "insp-empty",
    title: "从一张白纸开始",
    summary: "打开一个还没有节点的课题。",
    topicId: "topic-empty",
  },
]

export const DEMO_MATERIALS: ResearchMaterial[] = [
  { id: "mat-fig-1", title: "前缘热流云图", kind: "figure", caption: "马赫 6，钝化半径 2 mm。演示图。", topicId: "topic-aero" },
  { id: "mat-fig-2", title: "升阻比随半径变化", kind: "figure", caption: "半径增大后升阻比下降。演示图。", topicId: "topic-aero" },
  { id: "mat-table-1", title: "三组工况表", kind: "table", caption: "半径、马赫数、迎角。演示表。", topicId: "topic-aero" },
  { id: "mat-table-2", title: "文献热流对照", kind: "table", caption: "四篇文献的峰值热流。演示表。", topicId: "topic-aero" },
  { id: "mat-method-1", title: "风洞测热步骤", kind: "method", caption: "红外测温，采样 200 Hz。演示摘要。", topicId: "topic-aero" },
  { id: "mat-method-2", title: "网格加密准则", kind: "method", caption: "前缘附近第一层高度的取法。演示摘要。", topicId: "topic-aero" },
]

export const DEMO_RETRIEVAL: ResearchRetrieval = {
  mode: "keyword",
  degraded: true,
  reason: "语义检索不可用，当前是关键词结果",
}

export const DEMO_MODULES: CapabilityModule[] = [
  { id: "mod-core", slot: "core", kind: "persona", title: "小准", summary: "总控。决定把一件事交给哪一个分身。" },
  { id: "mod-cabin", slot: "cabin", kind: "persona", title: "文献人格", summary: "先找原文，再下判断。" },
  { id: "mod-wing", slot: "wing", kind: "persona", title: "写作人格", summary: "只写已经有出处的句子。" },
  { id: "mod-skill", slot: "hardpoint", kind: "skill", title: "出处审计", summary: "挂架上的一项技能。演示，尚未写回预设。" },
  { id: "mod-mcp", slot: "hardpoint", kind: "mcp", title: "本地论文库", summary: "挂架上的一个 MCP。演示，尚未连接。" },
]

export const DEMO_CHECKS: ReadinessCheck[] = [
  { id: "check-workspace", label: "数据目录", status: "ready", detail: "已选定一个本地目录，课题和论文都会放在这里。" },
  { id: "check-model", label: "模型凭据", status: "missing", detail: "还没有可用的模型密钥。对话目前是演示，不会真正发给模型。" },
  { id: "check-parse", label: "解析服务", status: "failed", detail: "解析服务没有响应。导入的 PDF 暂时不能变成可引用的段落。" },
]

export const DEMO_DETAIL_TABS: ResearchDetailTab[] = [
  {
    id: "tab-survey",
    kind: "survey",
    title: "乘波体前缘文献调研",
    sourceLabel: "演示报告 · 3 条出处",
    paragraphs: [
      "这是一份演示报告。它不是模型刚刚写出来的。",
      "已读文献把前缘钝化同时和热流下降、升阻比下降连在一起。半径怎么取，三篇文献不一致。",
      "下一轮要回到原文的图注，确认半径的定义是不是同一套。",
    ],
  },
  {
    id: "tab-paper",
    kind: "paper",
    title: "Waverider leading-edge heating",
    sourceLabel: "演示论文 · 第 4 页",
    paragraphs: [
      "这是论文详情的演示页。点击正文里的文献链接会打开这里。",
      "第 4 页的热流曲线只覆盖了锐前缘。钝化半径没有进实验矩阵。",
    ],
  },
]

export const DEMO_DOSSIER_HEADLINE = "在做临近空间飞行器的气动与热防护，想把每句判断都对回原文。"

export const DEMO_DOSSIER_INTERESTS = ["乘波体前缘", "热流测量", "带出处的写作"]

export const DEMO_LINK_SURVEY = "werden:survey/tab-survey"
export const DEMO_LINK_PAPER = "werden:paper/tab-paper"
