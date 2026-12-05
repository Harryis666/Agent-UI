"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import {
  BookOpenIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  CodeIcon,
  CreditCardIcon,
  DatabaseIcon,
  ExternalLinkIcon,
  GitMergeIcon,
  LogOutIcon,
  MailIcon,
  PaletteIcon,
  PlugIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  UploadCloudIcon,
  UserRoundIcon,
  WrenchIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { useThemeConfig, type ColorMode, type SpacingDensity, type ThemeSkin } from "@/registry/hooks/use-theme-config"
import { cn } from "@/registry/lib/utils"
import { Dither } from "@/registry/motion/backgrounds/dither"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/registry/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui/select"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"
import { Switch } from "@/registry/ui/switch"

type SettingsPage =
  | "general"
  | "profile"
  | "appearance"
  | "billing"
  | "rules"
  | "tools"
  | "storage"
  | "desktop"
  | "plugins"
  | "developer"
  | "skills"
  | "git"

const NAV: Array<{ label: string; items: Array<{ id: SettingsPage; label: string; icon: LucideIcon }> }> = [
  {
    label: "设置",
    items: [
      { id: "general", label: "通用", icon: SettingsIcon },
      { id: "profile", label: "资料", icon: UserRoundIcon },
      { id: "appearance", label: "外观", icon: PaletteIcon },
      { id: "billing", label: "账单", icon: CreditCardIcon },
      { id: "rules", label: "规则与工作流", icon: GitMergeIcon },
      { id: "tools", label: "工具", icon: WrenchIcon },
      { id: "storage", label: "存储", icon: DatabaseIcon },
    ],
  },
  {
    label: "桌面应用",
    items: [
      { id: "desktop", label: "通用", icon: SettingsIcon },
      { id: "plugins", label: "插件", icon: PlugIcon },
      { id: "developer", label: "开发者", icon: CodeIcon },
    ],
  },
  {
    label: "定制",
    items: [
      { id: "skills", label: "技能", icon: BookOpenIcon },
      { id: "git", label: "Git", icon: GitMergeIcon },
    ],
  },
]

const TITLES: Record<SettingsPage, string> = {
  general: "通用",
  profile: "资料",
  appearance: "外观",
  billing: "账单",
  rules: "规则与工作流",
  tools: "工具",
  storage: "存储",
  desktop: "桌面应用",
  plugins: "插件",
  developer: "开发者",
  skills: "技能",
  git: "Git",
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="ps-[var(--card-padding)] text-xs font-medium text-muted-foreground">{children}</p>
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="flex w-full flex-col rounded-2xl bg-muted ps-[var(--card-padding)]">{children}</div>
}

function Row({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border/80 py-3 pe-[var(--card-padding)] last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm text-foreground">{label}</p>
        {description && <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function SavableField({
  label,
  initial,
  icon,
  onSaved,
}: {
  label: string
  initial: string
  icon?: LucideIcon
  onSaved?: () => void
}) {
  const [value, setValue] = React.useState(initial)
  const committed = React.useRef(initial)
  const Icon = icon
  return (
    <div className="flex h-8 w-52 items-center gap-1.5 rounded-lg border bg-background px-2 shadow-xs">
      {Icon && <Icon className="size-3.5 shrink-0 text-muted-foreground" />}
      <input
        aria-label={label}
        value={value}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
        }}
        onBlur={() => {
          if (value !== committed.current) {
            committed.current = value
            onSaved?.()
          }
        }}
      />
    </div>
  )
}

function PlanCard() {
  const { shouldAnimate } = useMotionConfig()
  return (
    <div className="relative overflow-hidden rounded-2xl bg-muted">
      <div className="absolute inset-y-0 right-0 w-72 max-w-[55%]">
        <Dither
          waveToken="--glow"
          backgroundToken="--muted"
          ditherMode="bayer"
          colorNum={4}
          pixelSize={2}
          waveSpeed={0.05}
          waveFrequency={3}
          waveAmplitude={0.3}
          mouseEffect="erase"
          mouseRadius={0.3}
          disableAnimation={!shouldAnimate}
          enableMouseInteraction={shouldAnimate}
          className="absolute inset-0"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to right, var(--muted) 0%, color-mix(in oklab, var(--muted) 40%, transparent) 46%, transparent 100%)",
          }}
        />
      </div>
      <div className="relative z-10 flex flex-col gap-3 p-[var(--card-padding)]">
        <Badge variant="secondary">当前方案</Badge>
        <div>
          <p className="text-xl font-medium tracking-tight">Ultra ¥149/月</p>
          <p className="mt-1 text-xs text-muted-foreground">用量是普通方案的 7 倍。</p>
        </div>
        <Button type="button" variant="secondary" size="sm" className="w-fit">
          升级到 Max
        </Button>
      </div>
    </div>
  )
}

function GeneralPage() {
  const [note, setNote] = React.useState({ critical: true, system: false, sound: false, dispatch: false })
  return (
    <div className="flex flex-col gap-[var(--grid-gap)]">
      <PlanCard />
      <Card>
        <Row label="用量上限" description="你的用量是高级版的 7 倍">
          <Button type="button" variant="secondary" size="sm">
            管理上限
          </Button>
        </Row>
      </Card>
      <div className="flex flex-col gap-2">
        <SectionLabel>拉取请求</SectionLabel>
        <Card>
          <Row label="审查来源" description="选择用哪一家做代码审查">
            <Select defaultValue="github">
              <SelectTrigger size="sm" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="github">GitHub</SelectItem>
                <SelectItem value="gitlab">GitLab</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="打开位置" description="拉取请求链接在哪里打开">
            <Select defaultValue="inside">
              <SelectTrigger size="sm" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inside">应用内</SelectItem>
                <SelectItem value="browser">浏览器</SelectItem>
              </SelectContent>
            </Select>
          </Row>
        </Card>
      </div>
      <div className="flex flex-col gap-2">
        <SectionLabel>通知</SectionLabel>
        <Card>
          {(
            [
              ["critical", "关键请求", "需要你做决定时通知"],
              ["system", "系统通知", "智能体做完一件事时提示"],
              ["sound", "完成音效", "任务结束时响一声"],
              ["dispatch", "手机推送", "有新消息时推到手机"],
            ] as const
          ).map(([key, label, description]) => (
            <Row key={key} label={label} description={description}>
              <Switch
                checked={note[key]}
                onCheckedChange={(checked) => setNote((current) => ({ ...current, [key]: checked }))}
                aria-label={label}
              />
            </Row>
          ))}
        </Card>
      </div>
    </div>
  )
}

function ProfilePage({ onSaved }: { onSaved: () => void }) {
  const [pub, setPub] = React.useState(true)
  return (
    <div className="flex flex-col gap-[var(--grid-gap)]">
      <Card>
        <Row label="邮箱">
          <SavableField label="邮箱" initial="hi@mertcan.works" icon={MailIcon} onSaved={onSaved} />
        </Row>
        <Row label="名">
          <SavableField label="名" initial="Mertcan" onSaved={onSaved} />
        </Row>
        <Row label="姓">
          <SavableField label="姓" initial="Esmergül" onSaved={onSaved} />
        </Row>
        <Row label="生日">
          <button
            type="button"
            className="flex h-8 w-52 items-center gap-2 rounded-lg border bg-background px-2 text-sm shadow-xs"
          >
            <CalendarIcon className="size-3.5 text-muted-foreground" />
            28 July 1997
          </button>
        </Row>
      </Card>
      <Card>
        <Row label="账号">
          <Button type="button" variant="secondary" size="sm">
            <ExternalLinkIcon />
            管理
          </Button>
        </Row>
        <Row label="公开资料" description="打开后，任何人都能看到你的资料页">
          <Switch checked={pub} onCheckedChange={setPub} aria-label="公开资料" />
        </Row>
        <Row label="设备标识">
          <span className="inline-flex h-8 w-52 items-center truncate rounded-lg bg-background/70 px-2 font-mono text-xs text-muted-foreground">
            593e2611-b9e3-44e2-1289
          </span>
        </Row>
        <Row label="从所有设备退出">
          <Button type="button" variant="secondary" size="sm">
            <LogOutIcon />
            退出
          </Button>
        </Row>
      </Card>
    </div>
  )
}

function ThemeTile({
  title,
  selected,
  tone,
  onClick,
}: {
  title: string
  selected: boolean
  tone: "light" | "dark" | "split"
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex flex-col gap-2 rounded-xl border p-2 text-left",
        selected ? "border-primary ring-2 ring-primary/30" : "border-border"
      )}
    >
      <span
        className="flex h-16 overflow-hidden rounded-lg border border-border"
        style={{ background: tone === "dark" ? "oklch(0.22 0.01 270)" : "oklch(0.98 0.002 95)" }}
      >
        <span
          className="w-5"
          style={{ background: tone === "dark" ? "oklch(0.16 0.01 270)" : "oklch(0.94 0.004 95)" }}
        />
        <span className="flex flex-1 flex-col gap-1 p-1.5">
          <span
            className="h-1.5 w-8 rounded-full"
            style={{ background: tone === "dark" ? "oklch(0.92 0 0)" : "oklch(0.28 0 0)" }}
          />
          <span
            className="h-1.5 w-12 rounded-full"
            style={{ background: tone === "dark" ? "oklch(0.92 0 0 / 45%)" : "oklch(0.28 0 0 / 28%)" }}
          />
          <span
            className="mt-auto h-4 rounded-md"
            style={{ background: tone === "split" ? "oklch(0.2 0 0)" : tone === "dark" ? "oklch(0.92 0 0 / 12%)" : "oklch(0.94 0.004 95)" }}
          />
        </span>
      </span>
      <span className="px-1 text-xs font-medium">{title}</span>
    </button>
  )
}

function AppearancePage() {
  const { mode, setMode, skin, setSkin, density, setDensity } = useThemeConfig()
  const [motion, setMotion] = React.useState(false)
  const tone = mode === "dark" ? "dark" : skin === "mono" ? "split" : "light"
  return (
    <div className="@container/main flex flex-col gap-[var(--grid-gap)]">
      <div className="grid grid-cols-3 gap-3">
        <ThemeTile title="浅色" tone="light" selected={mode === "light" && skin !== "mono"} onClick={() => { setMode("light"); setSkin("studio") }} />
        <ThemeTile title="深色" tone="dark" selected={mode === "dark"} onClick={() => setMode("dark")} />
        <ThemeTile title="等宽" tone="split" selected={skin === "mono"} onClick={() => setSkin("mono")} />
      </div>
      <div className="flex flex-col gap-2">
        <SectionLabel>界面</SectionLabel>
        <Card>
          <Row label="皮肤">
            <Select value={skin} onValueChange={(value) => setSkin(value as ThemeSkin)}>
              <SelectTrigger size="sm" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="studio">Studio</SelectItem>
                <SelectItem value="caffeine">Caffeine</SelectItem>
                <SelectItem value="mono">Mono</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="密度">
            <div className="w-44">
              <SegmentedControl
                selectedKeys={[density]}
                onSelectionChange={(keys) => {
                  const next = [...keys][0]
                  if (next === "compact" || next === "default" || next === "comfortable") {
                    setDensity(next as SpacingDensity)
                  }
                }}
              >
                <SegmentedControlItem id="compact">紧</SegmentedControlItem>
                <SegmentedControlItem id="default">标准</SegmentedControlItem>
                <SegmentedControlItem id="comfortable">松</SegmentedControlItem>
              </SegmentedControl>
            </div>
          </Row>
          <Row label="减少动效" description="关掉缩放和淡入">
            <Switch checked={motion} onCheckedChange={setMotion} aria-label="减少动效" />
          </Row>
        </Card>
      </div>
      <p className="sr-only">当前是{tone === "dark" ? "深色" : "浅色"}，模式 {mode as ColorMode}</p>
    </div>
  )
}

const SERVERS = [
  { id: "figma", name: "Figma", initial: "F", ok: true, summary: "26 个工具已启用", tools: ["读取画板", "导出变量", "截图"] },
  { id: "astro", name: "astro", initial: "A", ok: false, summary: "连接失败", tools: [] },
  { id: "vercel", name: "Vercel", initial: "V", ok: true, summary: "30 个工具已启用", tools: ["部署列表", "构建日志"] },
]

function ToolsPage() {
  const [scope, setScope] = React.useState("home")
  const [open, setOpen] = React.useState<string | null>("figma")
  const [auth, setAuth] = React.useState(true)
  const scopes = [
    ["home", "Home"],
    ["board", "本仓库"],
    ["cloud", "Cloud"],
  ] as const
  return (
    <div className="flex flex-col gap-[var(--grid-gap)]">
      <div className="flex flex-wrap gap-1">
        {scopes.map(([id, label]) => (
          <Button key={id} type="button" size="sm" variant={scope === id ? "secondary" : "ghost"} onClick={() => setScope(id)}>
            {label}
          </Button>
        ))}
      </div>
      <Card>
        <Row label="需要登录" description="调用工具前先确认身份">
          <Switch checked={auth} onCheckedChange={setAuth} aria-label="需要登录" />
        </Row>
      </Card>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <SectionLabel>{scope === "home" ? "个人服务器" : "项目服务器"}</SectionLabel>
          <Button type="button" size="sm" variant="outline">
            <PlusIcon />
            添加
          </Button>
        </div>
        <div className="flex flex-col gap-2">
          {SERVERS.map((server) => (
            <div key={server.id} className="rounded-2xl bg-muted px-3">
              <button
                type="button"
                className="flex w-full items-center gap-3 py-3 text-left"
                onClick={() => setOpen((current) => (current === server.id ? null : server.id))}
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-background text-sm font-medium">
                  {server.initial}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm">
                    {server.name}
                    <span className={cn("size-1.5 rounded-full", server.ok ? "bg-success" : "bg-destructive")} />
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{server.summary}</span>
                </span>
                <ChevronDownIcon className={cn("size-4 text-muted-foreground", open === server.id && "rotate-180")} />
              </button>
              {open === server.id && server.tools.length > 0 && (
                <ul className="mb-3 flex flex-col gap-1 border-t pt-2">
                  {server.tools.map((tool) => (
                    <li key={tool} className="px-11 text-xs text-muted-foreground">
                      {tool}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const FILES = [
  { name: "方案-北岸.pdf", kind: "文档", size: "2.4 MB", date: "5月 11日" },
  { name: "用量-六月.xlsx", kind: "表格", size: "860 KB", date: "6月 2日" },
  { name: "演示.mp4", kind: "视频", size: "18 MB", date: "4月 19日" },
]

function StoragePage() {
  const [query, setQuery] = React.useState("")
  const [progress, setProgress] = React.useState<number | null>(null)
  const shown = FILES.filter((file) => file.name.includes(query.trim()))
  function upload() {
    setProgress(8)
    const timer = window.setInterval(() => {
      setProgress((value) => {
        if (value == null) return value
        if (value >= 100) {
          window.clearInterval(timer)
          window.setTimeout(() => setProgress(null), 600)
          return 100
        }
        return value + 14
      })
    }, 180)
  }
  return (
    <div className="flex flex-col gap-[var(--grid-gap)]">
      <button
        type="button"
        onClick={upload}
        className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-muted text-sm"
      >
        <span className="flex size-10 items-center justify-center rounded-full bg-background">
          <UploadCloudIcon className="size-5 text-muted-foreground" />
        </span>
        {progress == null ? (
          <>
            <span>拖进来，或点击选择</span>
            <span className="text-xs text-muted-foreground">PDF、JPG、PNG 或 XLSX，最大 8 MB</span>
          </>
        ) : (
          <span className="tabular-nums">{progress >= 100 ? "上传完成" : `正在上传 ${progress}%`}</span>
        )}
      </button>
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索文件" aria-label="搜索文件" />
      </InputGroup>
      <div className="overflow-hidden rounded-2xl border">
        {shown.map((file) => (
          <div key={file.name} className="flex items-center gap-3 border-b px-3 py-2.5 text-sm last:border-b-0">
            <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-xs">{file.kind.slice(0, 1)}</span>
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="text-xs text-muted-foreground">{file.date}</span>
            <span className="w-16 text-right text-xs text-muted-foreground tabular-nums">{file.size}</span>
          </div>
        ))}
        {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">没有匹配的文件。</p>}
      </div>
    </div>
  )
}

function SimpleSwitches({
  rows,
}: {
  rows: Array<[string, string, boolean]>
}) {
  const [state, setState] = React.useState(() => Object.fromEntries(rows.map(([key, , on]) => [key, on])))
  return (
    <Card>
      {rows.map(([key, label]) => (
        <Row key={key} label={label}>
          <Switch
            checked={Boolean(state[key])}
            onCheckedChange={(checked) => setState((current) => ({ ...current, [key]: checked }))}
            aria-label={label}
          />
        </Row>
      ))}
    </Card>
  )
}

function PageBody({ page, onSaved }: { page: SettingsPage; onSaved: () => void }) {
  switch (page) {
    case "general":
      return <GeneralPage />
    case "profile":
      return <ProfilePage onSaved={onSaved} />
    case "appearance":
      return <AppearancePage />
    case "billing":
      return (
        <div className="flex flex-col gap-[var(--grid-gap)]">
          <PlanCard />
          <Card>
            <Row label="席位"><span className="text-sm tabular-nums">4 / 8</span></Row>
            <Row label="本周期额度"><span className="text-sm tabular-nums">已用 62%</span></Row>
            <Row label="付款方式"><span className="text-sm">Visa ·· 4242</span></Row>
            <Row label="下次扣款"><span className="text-sm tabular-nums">2026-12-28</span></Row>
          </Card>
        </div>
      )
    case "rules":
      return (
        <div className="flex flex-col gap-2">
          <SectionLabel>始终生效</SectionLabel>
          <Card>
            <Row label="先给结论" description="长回答的第一句就是结论">
              <Switch defaultChecked aria-label="先给结论" />
            </Row>
            <Row label="不改未点名的文件" description="只动任务里写到的路径">
              <Switch defaultChecked aria-label="不改未点名的文件" />
            </Row>
          </Card>
        </div>
      )
    case "tools":
      return <ToolsPage />
    case "storage":
      return <StoragePage />
    case "desktop":
      return <SimpleSwitches rows={[["login", "登录时打开", true], ["menu", "在菜单栏显示", true], ["update", "自动检查更新", false]]} />
    case "plugins":
      return <SimpleSwitches rows={[["docs", "文档", true], ["sheet", "表格", false], ["video", "视频", true]]} />
    case "developer":
      return (
        <Card>
          <Row label="本地接口" description="127.0.0.1:7331">
            <Switch defaultChecked aria-label="本地接口" />
          </Row>
          <Row label="日志级别">
            <Select defaultValue="info">
              <SelectTrigger size="sm" className="w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="info">信息</SelectItem>
                <SelectItem value="debug">调试</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="访问令牌">
            <Button type="button" size="sm" variant="outline" onClick={onSaved}>轮换</Button>
          </Row>
        </Card>
      )
    case "skills":
      return (
        <Card>
          {["收编组件", "写评估", "看仓库"].map((name) => (
            <Row key={name} label={name} description="内置">
              <Switch defaultChecked aria-label={name} />
            </Row>
          ))}
        </Card>
      )
    case "git":
      return <SimpleSwitches rows={[["commit", "自动提交", false], ["sign", "提交签名", true], ["trailer", "附上共同作者", true]]} />
    default: {
      const unreachable: never = page
      return unreachable
    }
  }
}

export function SettingsModal({
  open = true,
  onOpenChange,
  embedded = false,
  className,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  embedded?: boolean
  className?: string
}) {
  const { shouldAnimate } = useMotionConfig()
  const [page, setPage] = React.useState<SettingsPage>("general")
  const [saved, setSaved] = React.useState(false)
  const panelRef = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<number | null>(null)

  function flashSaved() {
    setSaved(true)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(false), shouldAnimate ? 1800 : 700)
  }

  React.useEffect(() => {
    if (!open || embedded) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange?.(false)
    }
    document.addEventListener("keydown", onKey)
    panelRef.current?.focus()
    return () => document.removeEventListener("keydown", onKey)
  }, [embedded, onOpenChange, open])

  if (!open && !embedded) return null

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={embedded ? undefined : true}
      aria-label="设置"
      tabIndex={-1}
      data-slot="settings-modal"
      className={cn(
        "relative flex h-[38rem] max-h-full w-full max-w-5xl overflow-hidden rounded-2xl border bg-background shadow-lg outline-none",
        className
      )}
    >
      <nav aria-label="设置分区" className="flex w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r bg-muted/70 p-3">
        {NAV.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <span className="px-2 pt-1 text-xs text-muted-foreground">{group.label}</span>
            {group.items.map((item) => {
              const Icon = item.icon
              const selected = page === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  onClick={() => setPage(item.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2 py-2 text-left text-sm",
                    selected ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:bg-background/60"
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-[var(--card-padding)] pt-[var(--card-padding)] pb-3">
          <h2 className="text-lg font-medium">{TITLES[page]}</h2>
          {!embedded && (
            <Button type="button" variant="secondary" size="icon-xs" aria-label="关闭设置" onClick={() => onOpenChange?.(false)}>
              <XIcon />
            </Button>
          )}
        </div>
        <div key={page} className="min-h-0 flex-1 overflow-y-auto px-[var(--card-padding)] pb-[var(--card-padding)]">
          <PageBody page={page} onSaved={flashSaved} />
        </div>
      </div>
      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none absolute bottom-0 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-sm shadow-md",
          saved ? "translate-y-1/2 opacity-100" : "translate-y-[calc(50%+12px)] opacity-0",
          shouldAnimate && "transition-all duration-200"
        )}
      >
        <CheckIcon className="size-4 text-success" />
        已保存
      </div>
    </div>
  )

  if (embedded) return panel
  if (typeof document === "undefined") return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" aria-label="关闭设置" className="absolute inset-0 bg-foreground/40" onClick={() => onOpenChange?.(false)} />
      {panel}
    </div>,
    document.body
  )
}
