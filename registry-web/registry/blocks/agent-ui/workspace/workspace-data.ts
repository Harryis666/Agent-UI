/**
 * Agent 工作台的示例数据。文案与数字都是本库自己的样本，
 * 组件只消费这些类型，不写死业务句子。
 */

export interface WorkspaceAgent {
  id: string
  name: string
  role: string
  /** 1–5，对应主题 chart token */
  tone: 1 | 2 | 3 | 4 | 5
}

export type WorkspaceChatId =
  | "quarterly"
  | "feedback"
  | "reminders"
  | "leads"
  | "agenda"

export interface WorkspaceChatPreview {
  id: WorkspaceChatId
  title: string
  agentId: string
}

export interface WorkspaceApp {
  id: string
  name: string
  summary: string
  tag: "核心" | "工作区"
  initial: string
  tone: 1 | 2 | 3 | 4 | 5
}

export interface WorkspaceQuickAction {
  id: string
  label: string
  prompt: string
}

export type WorkspaceScreen =
  | "home"
  | "dashboard"
  | "inbox"
  | "messages"
  | "emails"
  | "meetings"
  | "tasks"
  | "notes"
  | "boards"
  | "leads"
  | "customers"
  | "quotes"
  | "contracts"
  | "network"
  | "helpdesk"
  | "documents"
  | "workflows"
  | "invoices"
  | "balances"
  | "apps"
  | "memory"
  | "settings"

export type SectionScreen = Exclude<
  WorkspaceScreen,
  "home" | "dashboard" | "memory" | "settings" | "apps"
>

export type NavIconName =
  | "bot"
  | "dashboard"
  | "inbox"
  | "messages"
  | "mail"
  | "calendar"
  | "tasks"
  | "notes"
  | "board"
  | "target"
  | "building"
  | "file"
  | "signature"
  | "network"
  | "life"
  | "folder"
  | "workflow"
  | "receipt"
  | "wallet"
  | "blocks"
  | "palette"
  | "settings"
  | "more"

export interface NavLink {
  screen: WorkspaceScreen
  label: string
  icon: NavIconName
  count?: number
}

export interface NavGroup {
  id: string
  label?: string
  items: NavLink[]
}

export interface SectionRow {
  title: string
  meta: string
}

export interface SectionCopy {
  title: string
  blurb: string
  rows: SectionRow[]
}

export interface MemoryNote {
  id: string
  title: string
  detail: string
}

export interface DashboardPoint {
  month: string
  collected: number
  invoiced: number
}

export interface DashboardSlice {
  label: string
  value: number
}

export interface FunnelStep {
  label: string
  count: number
  carried: string
}

export interface DashboardKpi {
  id: string
  label: string
  value: number
  prefix?: string
  note: string
  alertNote?: string
  spark: number[]
}

export interface PlanSlice {
  label: string
  value: number
}

export interface ActivityItem {
  id: string
  title: string
  meta: string
}

export interface DashboardData {
  kpis: DashboardKpi[]
  series: DashboardPoint[]
  contracts: DashboardSlice[]
  funnel: FunnelStep[]
  sources: DashboardSlice[]
  plans: PlanSlice[]
  activity: ActivityItem[]
}

export type DashboardTab =
  | "overview"
  | "revenue"
  | "renewals"
  | "pipeline"
  | "support"
  | "relationships"

export const DASHBOARD_TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: "overview", label: "总览" },
  { id: "revenue", label: "收入" },
  { id: "renewals", label: "续约" },
  { id: "pipeline", label: "管道" },
  { id: "support", label: "支持" },
  { id: "relationships", label: "关系" },
]

export const DEFAULT_AGENTS: WorkspaceAgent[] = [
  { id: "atlas", name: "Atlas", role: "总控", tone: 1 },
  { id: "nova", name: "Nova", role: "研究", tone: 2 },
  { id: "quinn", name: "Quinn", role: "撰写", tone: 3 },
  { id: "rhea", name: "Rhea", role: "复核", tone: 4 },
  { id: "sol", name: "Sol", role: "排程", tone: 5 },
]

export const DEFAULT_CHATS: WorkspaceChatPreview[] = [
  { id: "quarterly", title: "整理本季销售简报", agentId: "atlas" },
  { id: "feedback", title: "归纳客户反馈里的重复问题", agentId: "nova" },
  { id: "reminders", title: "为即将到期的合同草拟提醒", agentId: "quinn" },
  { id: "leads", title: "标出上周新进来的高意向线索", agentId: "rhea" },
  { id: "agenda", title: "生成本周同步会的议程", agentId: "sol" },
]

export const DEFAULT_APPS: WorkspaceApp[] = [
  {
    id: "ledger",
    name: "Ledger",
    summary: "把收款、账单和逾期从账本同步进工作区，方便对账。",
    tag: "核心",
    initial: "L",
    tone: 1,
  },
  {
    id: "relay",
    name: "Relay",
    summary: "把团队消息收成一条时间线，并让智能体引用其中的决定。",
    tag: "核心",
    initial: "R",
    tone: 2,
  },
  {
    id: "caldera",
    name: "Caldera",
    summary: "读取日历空档，用来安排回访和续约谈话。",
    tag: "工作区",
    initial: "C",
    tone: 3,
  },
  {
    id: "folio",
    name: "Folio",
    summary: "把方案、纪要和合同草稿集中到客户档案旁边。",
    tag: "工作区",
    initial: "F",
    tone: 4,
  },
  {
    id: "grid",
    name: "Grid",
    summary: "把表格里的管道和预测交给智能体做核对。",
    tag: "核心",
    initial: "G",
    tone: 5,
  },
]

export const DEFAULT_QUICK_ACTIONS: WorkspaceQuickAction[] = [
  {
    id: "message",
    label: "写一条内部消息",
    prompt: "给客户负责人写一条内部消息，说明这份续约还差什么材料。",
  },
  {
    id: "summary",
    label: "概括合同",
    prompt: "概括当前生效合同的期限、席位、金额和下一次续约日期。",
  },
  {
    id: "email",
    label: "起草客户邮件",
    prompt: "起草一封跟进邮件，语气克制，提醒尚未结清的账单。",
  },
  {
    id: "note",
    label: "记下通话",
    prompt: "把今天通话里的决定、负责人和下一步写成一条内部笔记。",
  },
]

export const DEFAULT_MEMORIES: MemoryNote[] = [
  {
    id: "m1",
    title: "续约谈话放在周四下午",
    detail: "对方希望先看使用数据，再谈席位。",
  },
  {
    id: "m2",
    title: "账单异议只走邮件",
    detail: "财务不接受即时消息里的金额确认。",
  },
  {
    id: "m3",
    title: "新线索优先看网站表单",
    detail: "活动名单噪声大，先不要自动建档。",
  },
]

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "primary",
    items: [
      { screen: "home", label: "智能体", icon: "bot" },
      { screen: "dashboard", label: "仪表盘", icon: "dashboard" },
      { screen: "inbox", label: "收件箱", icon: "inbox", count: 12 },
      { screen: "messages", label: "消息", icon: "messages", count: 7 },
    ],
  },
  {
    id: "space",
    label: "我的空间",
    items: [
      { screen: "emails", label: "邮件", icon: "mail", count: 4 },
      { screen: "meetings", label: "会议", icon: "calendar" },
      { screen: "tasks", label: "任务", icon: "tasks", count: 9 },
      { screen: "notes", label: "笔记", icon: "notes" },
      { screen: "boards", label: "白板", icon: "board" },
    ],
  },
  {
    id: "company",
    label: "公司",
    items: [
      { screen: "leads", label: "线索", icon: "target", count: 6 },
      { screen: "customers", label: "客户", icon: "building" },
      { screen: "quotes", label: "报价", icon: "file" },
      { screen: "contracts", label: "合同", icon: "signature" },
      { screen: "network", label: "关系网", icon: "network" },
      { screen: "helpdesk", label: "服务台", icon: "life" },
      { screen: "documents", label: "文档", icon: "folder" },
      { screen: "workflows", label: "工作流", icon: "workflow" },
    ],
  },
  {
    id: "finance",
    label: "财务",
    items: [
      { screen: "invoices", label: "发票", icon: "receipt", count: 5 },
      { screen: "balances", label: "余额", icon: "wallet" },
    ],
  },
]

export const SECTION_CATALOG: Record<SectionScreen, SectionCopy> = {
  inbox: {
    title: "收件箱",
    blurb: "还没分拣的更新。点开一条不会离开工作台。",
    rows: [
      { title: "北岸实验室询问席位变更", meta: "今天 09:40 · 邮件" },
      { title: "合同草稿有一处未回复的批注", meta: "昨天 · 文档" },
      { title: "服务台把两张工单并到了同一客户", meta: "昨天 · 服务台" },
    ],
  },
  messages: {
    title: "消息",
    blurb: "团队内部的短对话，和客户邮件分开。",
    rows: [
      { title: "Owen：续约材料改到周四再发", meta: "2 小时前" },
      { title: "Priya：网站表单里有一条重复线索", meta: "昨天" },
    ],
  },
  emails: {
    title: "邮件",
    blurb: "对外邮件的样本列表。",
    rows: [
      { title: "关于未结账单的跟进", meta: "草稿 · Quinn" },
      { title: "本季使用情况说明", meta: "已发送 · Atlas" },
    ],
  },
  meetings: {
    title: "会议",
    blurb: "即将到来的谈话。",
    rows: [
      { title: "续约核对", meta: "周四 15:00 · 北岸实验室" },
      { title: "管道周会", meta: "周五 10:00 · 内部" },
    ],
  },
  tasks: {
    title: "任务",
    blurb: "还开着的下一步。",
    rows: [
      { title: "补上使用数据再约续约", meta: "周四前 · Mina" },
      { title: "核对两张逾期发票的负责人", meta: "今天 · Owen" },
    ],
  },
  notes: {
    title: "笔记",
    blurb: "通话和内部决定。",
    rows: [
      { title: "财务不接受即时消息里的金额", meta: "本周" },
      { title: "活动名单先不要自动建档", meta: "上周" },
    ],
  },
  boards: {
    title: "白板",
    blurb: "还没有打开的白板。可以从空白页开始。",
    rows: [],
  },
  leads: {
    title: "线索",
    blurb: "还在管道前段的机会。",
    rows: [
      { title: "海岸零售 · 网站表单", meta: "新进 · 意向高" },
      { title: "山脊物流 · 活动名单", meta: "待核对" },
    ],
  },
  customers: {
    title: "客户",
    blurb: "有生效合同的账户。",
    rows: [
      { title: "北岸实验室", meta: "38 席 · 11 月续约" },
      { title: "南湾制造", meta: "12 席 · 账上有逾期" },
    ],
  },
  quotes: {
    title: "报价",
    blurb: "还没签下去的方案。",
    rows: [{ title: "海岸零售 · 增长方案", meta: "草稿 · $48,000" }],
  },
  contracts: {
    title: "合同",
    blurb: "生效中的约定。",
    rows: [
      { title: "北岸实验室 · 年度", meta: "生效 · 11 月 18 日续约" },
      { title: "南湾制造 · 半年", meta: "生效 · 有一张逾期发票" },
    ],
  },
  network: {
    title: "关系网",
    blurb: "人和账户之间的样本关系。",
    rows: [
      { title: "Mina 认识北岸的采购", meta: "强" },
      { title: "Owen 三个月没联系南湾财务", meta: "变冷" },
    ],
  },
  helpdesk: {
    title: "服务台",
    blurb: "还开着的工单。",
    rows: [{ title: "导入失败：重复的外部编号", meta: "等待客户 · 中" }],
  },
  documents: {
    title: "文档",
    blurb: "挂在客户旁边的文件。",
    rows: [{ title: "北岸-使用说明.pdf", meta: "2.4 MB · 上周更新" }],
  },
  workflows: {
    title: "工作流",
    blurb: "样本自动化，不会在这里执行外部操作。",
    rows: [
      { title: "逾期 7 天时起草提醒", meta: "启用" },
      { title: "新线索进来时通知 Quinn", meta: "暂停" },
    ],
  },
  invoices: {
    title: "发票",
    blurb: "最近的账单。",
    rows: [
      { title: "INV-1842 · 南湾制造", meta: "逾期 · $6,400" },
      { title: "INV-1836 · 北岸实验室", meta: "已付 · $12,000" },
    ],
  },
  balances: {
    title: "余额",
    blurb: "还没收齐的金额，按样本账户汇总。",
    rows: [{ title: "未结清", meta: "$18,420 · 其中逾期 $6,400" }],
  },
}

export const DEFAULT_DASHBOARD: DashboardData = {
  kpis: [
    {
      id: "arr",
      label: "年度经常性收入",
      value: 1842000,
      prefix: "$",
      note: "38 份生效合同",
      spark: [12, 14, 13, 16, 18, 17, 21, 24],
    },
    {
      id: "collected",
      label: "本月已收",
      value: 22480,
      prefix: "$",
      note: "10 月入账 $86,400",
      spark: [8, 10, 9, 12, 11, 14, 13, 16],
    },
    {
      id: "customers",
      label: "客户",
      value: 46,
      note: "有生效合同",
      spark: [40, 41, 41, 43, 44, 44, 45, 46],
    },
    {
      id: "owed",
      label: "应收",
      value: 96750,
      prefix: "$",
      note: "未逾期 $78,330",
      alertNote: "$18,420 逾期",
      spark: [20, 18, 22, 19, 17, 16, 15, 14],
    },
  ],
  series: [
    { month: "11月", collected: 62, invoiced: 70 },
    { month: "12月", collected: 58, invoiced: 74 },
    { month: "1月", collected: 80, invoiced: 88 },
    { month: "2月", collected: 76, invoiced: 90 },
    { month: "3月", collected: 84, invoiced: 86 },
    { month: "4月", collected: 79, invoiced: 92 },
    { month: "5月", collected: 88, invoiced: 95 },
    { month: "6月", collected: 70, invoiced: 74 },
    { month: "7月", collected: 74, invoiced: 78 },
    { month: "8月", collected: 96, invoiced: 102 },
    { month: "9月", collected: 91, invoiced: 98 },
    { month: "10月", collected: 86, invoiced: 72 },
  ],
  contracts: [
    { label: "生效", value: 31 },
    { label: "即将到期", value: 6 },
    { label: "待签署", value: 8 },
    { label: "草稿", value: 4 },
    { label: "已结束", value: 1 },
  ],
  funnel: [
    { label: "新建", count: 64, carried: "" },
    { label: "已确认", count: 51, carried: "80% 继续" },
    { label: "方案", count: 40, carried: "78% 继续" },
    { label: "谈判", count: 28, carried: "70% 继续" },
    { label: "赢单", count: 22, carried: "79% 继续" },
  ],
  sources: [
    { label: "转介绍", value: 420 },
    { label: "活动", value: 260 },
    { label: "网站表单", value: 140 },
    { label: "其他", value: 80 },
  ],
  plans: [
    { label: "起步", value: 18 },
    { label: "成长", value: 42 },
    { label: "规模", value: 27 },
    { label: "企业", value: 13 },
  ],
  activity: [
    { id: "a1", title: "北岸实验室支付了 INV-1836", meta: "今天 08:12" },
    { id: "a2", title: "海岸零售提交了网站表单", meta: "昨天" },
    { id: "a3", title: "Quinn 保存了续约提醒草稿", meta: "昨天" },
    { id: "a4", title: "南湾制造的发票进入逾期", meta: "2 天前" },
  ],
}

export function sectionFor(screen: WorkspaceScreen): SectionCopy | null {
  if (
    screen === "home" ||
    screen === "dashboard" ||
    screen === "memory" ||
    screen === "settings" ||
    screen === "apps"
  ) {
    return null
  }
  return SECTION_CATALOG[screen]
}
