"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import {
  BookOpenIcon,
  CheckIcon,
  CodeIcon,
  CreditCardIcon,
  DatabaseIcon,
  GitMergeIcon,
  PaletteIcon,
  PlugIcon,
  SettingsIcon,
  StoreIcon,
  UserRoundIcon,
  WrenchIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import {
  DENSITY_PRESETS,
  THEME_PRESETS,
  useThemeConfig,
} from "@/registry/hooks/use-theme-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Input } from "@/registry/ui/input"
import { Progress } from "@/registry/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui/select"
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
      { id: "rules", label: "规则", icon: StoreIcon },
      { id: "tools", label: "工具", icon: WrenchIcon },
      { id: "storage", label: "存储", icon: DatabaseIcon },
    ],
  },
  {
    label: "桌面",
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
  rules: "规则",
  tools: "工具",
  storage: "存储",
  desktop: "桌面",
  plugins: "插件",
  developer: "开发者",
  skills: "技能",
  git: "Git",
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col rounded-xl bg-muted ps-3">{children}</div>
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
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border py-2.5 pe-2.5 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}

function Value({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-8 max-w-52 items-center truncate rounded-md bg-background px-2 text-sm">
      {children}
    </span>
  )
}

export function SettingsModal({
  open = true,
  onOpenChange,
  embedded = false,
  className,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** 画在容器里，不盖住整页。走廊预览用这个。 */
  embedded?: boolean
  className?: string
}) {
  const { shouldAnimate } = useMotionConfig()
  const { skin, setSkin, mode, setMode, density, setDensity } = useThemeConfig()
  const [page, setPage] = React.useState<SettingsPage>("general")
  const [name, setName] = React.useState("Mina Chen")
  const [email, setEmail] = React.useState("mina@harbor.studio")
  const [language, setLanguage] = React.useState("zh")
  const [saved, setSaved] = React.useState(false)
  const [plugins, setPlugins] = React.useState<Record<string, boolean>>({
    ledger: true,
    relay: false,
    folio: true,
  })
  const [flags, setFlags] = React.useState({
    analytics: true,
    autocomplete: true,
    web: false,
    shortcut: true,
    sign: false,
  })
  const panelRef = React.useRef<HTMLDivElement>(null)

  function flashSaved() {
    setSaved(true)
    window.setTimeout(() => setSaved(false), shouldAnimate ? 1600 : 900)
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

  const body = (
    <>
      {page === "general" && (
        <div className="flex flex-col gap-4">
          <Card>
            <Row label="界面语言" description="菜单和设置用这一种">
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-36" size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="zh">中文</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </Row>
            <Row label="发送分析" description="只记功能使用，不记对话正文">
              <Switch
                checked={flags.analytics}
                onCheckedChange={(checked) => setFlags((current) => ({ ...current, analytics: checked }))}
              />
            </Row>
          </Card>
        </div>
      )}
      {page === "profile" && (
        <div className="flex flex-col gap-3">
          <label className="grid gap-1 text-sm">
            名字
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={flashSaved}
            />
          </label>
          <label className="grid gap-1 text-sm">
            邮箱
            <Input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={flashSaved}
            />
          </label>
        </div>
      )}
      {page === "appearance" && (
        <Card>
          <Row label="皮肤">
            <Select value={skin} onValueChange={(value) => setSkin(value as typeof skin)}>
              <SelectTrigger className="w-36" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEME_PRESETS.map((preset) => (
                  <SelectItem key={preset.value} value={preset.value}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          <Row label="外观">
            <Select value={mode} onValueChange={(value) => setMode(value as typeof mode)}>
              <SelectTrigger className="w-36" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">浅色</SelectItem>
                <SelectItem value="dark">深色</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="密度">
            <Select value={density} onValueChange={(value) => setDensity(value as typeof density)}>
              <SelectTrigger className="w-36" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DENSITY_PRESETS.map((preset) => (
                  <SelectItem key={preset.value} value={preset.value}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
        </Card>
      )}
      {page === "billing" && (
        <Card>
          <Row label="当前方案">
            <Value>工作室</Value>
          </Row>
          <Row label="席位">
            <Value>4 / 8</Value>
          </Row>
          <Row label="下次账单">
            <Value>2026-12-28</Value>
          </Row>
        </Card>
      )}
      {page === "rules" && (
        <Card>
          {[
            ["回答先给结论", "长答案先写一句结论"],
            ["不改未点名的文件", "只动任务里写到的路径"],
          ].map(([label, description]) => (
            <Row key={label} label={label} description={description}>
              <Switch defaultChecked />
            </Row>
          ))}
        </Card>
      )}
      {page === "tools" && (
        <Card>
          <Row label="补全" description="在输入时给出下一项">
            <Switch
              checked={flags.autocomplete}
              onCheckedChange={(checked) => setFlags((current) => ({ ...current, autocomplete: checked }))}
            />
          </Row>
          <Row label="联网检索">
            <Switch
              checked={flags.web}
              onCheckedChange={(checked) => setFlags((current) => ({ ...current, web: checked }))}
            />
          </Row>
        </Card>
      )}
      {page === "storage" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between text-sm">
            <span>已用 6.4 GB</span>
            <span className="text-xs text-muted-foreground tabular-nums">共 20 GB</span>
          </div>
          <Progress value={32} />
          <Card>
            <Row label="对话附件">
              <Value>2.1 GB</Value>
            </Row>
            <Row label="工作区缓存">
              <Value>4.3 GB</Value>
            </Row>
          </Card>
        </div>
      )}
      {page === "desktop" && (
        <Card>
          <Row label="全局快捷键" description="从任何窗口唤起">
            <Switch
              checked={flags.shortcut}
              onCheckedChange={(checked) => setFlags((current) => ({ ...current, shortcut: checked }))}
            />
          </Row>
        </Card>
      )}
      {page === "plugins" && (
        <Card>
          {[
            ["ledger", "Ledger", "财务"],
            ["relay", "Relay", "协作"],
            ["folio", "Folio", "文档"],
          ].map(([id, label, description]) => (
            <Row key={id} label={label} description={description}>
              <Switch
                checked={plugins[id]}
                onCheckedChange={(checked) => setPlugins((current) => ({ ...current, [id]: checked }))}
              />
            </Row>
          ))}
        </Card>
      )}
      {page === "developer" && (
        <Card>
          <Row label="设备标识">
            <Value>harbor-7f3a</Value>
          </Row>
          <Row label="接口令牌">
            <Button type="button" size="sm" variant="outline" onClick={flashSaved}>
              轮换
            </Button>
          </Row>
        </Card>
      )}
      {page === "skills" && (
        <Card>
          {["收编组件", "写评估", "看仓库"].map((label) => (
            <Row key={label} label={label}>
              <Value>已启用</Value>
            </Row>
          ))}
        </Card>
      )}
      {page === "git" && (
        <Card>
          <Row label="提交前签名">
            <Switch
              checked={flags.sign}
              onCheckedChange={(checked) => setFlags((current) => ({ ...current, sign: checked }))}
            />
          </Row>
          <Row label="默认远程">
            <Value>origin</Value>
          </Row>
        </Card>
      )}
    </>
  )

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal={embedded ? undefined : true}
      aria-label="设置"
      tabIndex={-1}
      data-slot="settings-modal"
      className={cn(
        "relative flex h-[36rem] max-h-full w-full max-w-4xl overflow-hidden rounded-2xl border bg-background shadow-sm outline-none",
        className
      )}
    >
      <nav aria-label="设置分区" className="flex w-44 shrink-0 flex-col gap-4 overflow-y-auto border-r bg-muted/60 p-2.5">
        {NAV.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <span className="px-2 text-xs text-muted-foreground">{group.label}</span>
            {group.items.map((item) => {
              const Icon = item.icon
              const selected = item.id === page
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2 py-2 text-left text-sm",
                    selected ? "bg-background text-foreground" : "text-muted-foreground hover:bg-background/70"
                  )}
                  onClick={() => setPage(item.id)}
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
        <div className="flex items-center justify-between px-6 pt-6 pb-3">
          <h2 className="text-lg font-medium">{TITLES[page]}</h2>
          {!embedded && (
            <Button type="button" size="icon-sm" variant="ghost" aria-label="关闭设置" onClick={() => onOpenChange?.(false)}>
              <XIcon />
            </Button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">{body}</div>
      </div>
      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border bg-background px-2.5 py-1 text-sm shadow-sm",
          saved ? "opacity-100" : "opacity-0",
          shouldAnimate && "transition-opacity"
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
