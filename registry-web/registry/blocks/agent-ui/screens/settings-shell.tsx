"use client"

import * as React from "react"
import { BellIcon, BotIcon, SlidersHorizontalIcon, UserRoundIcon } from "lucide-react"

import {
  DENSITY_PRESETS,
  THEME_PRESETS,
  useThemeConfig,
} from "@/registry/hooks/use-theme-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Input } from "@/registry/ui/input"
import { Switch } from "@/registry/ui/switch"

type SettingsTab = "profile" | "appearance" | "notifications" | "usage" | "agents"

const TABS: Array<{ id: SettingsTab; label: string; group: string }> = [
  { id: "profile", label: "资料", group: "我的" },
  { id: "appearance", label: "外观", group: "我的" },
  { id: "notifications", label: "通知", group: "我的" },
  { id: "usage", label: "用量", group: "功能" },
  { id: "agents", label: "智能体", group: "功能" },
]

const USAGE_DAYS = [40, 80, 20, 60, 90, 30, 70, 55, 85, 15, 65, 75]
const USAGE_AGENTS = [
  { name: "Atlas", value: 56 },
  { name: "Nova", value: 22 },
  { name: "Quinn", value: 14 },
  { name: "Rhea", value: 8 },
]

export function SettingsShell({ className }: { className?: string }) {
  const theme = useThemeConfig()
  const [tab, setTab] = React.useState<SettingsTab>("agents")
  const [name, setName] = React.useState("Mina Chen")
  const [mail, setMail] = React.useState(true)
  const [agents, setAgents] = React.useState([
    { id: "atlas", name: "Atlas", detail: "总控 · 默认", on: true, locked: true },
    { id: "nova", name: "Nova", detail: "研究 · 深度", on: true, locked: false },
    { id: "quinn", name: "Quinn", detail: "撰写 · 均衡", on: false, locked: false },
  ])
  const [openAgent, setOpenAgent] = React.useState("atlas")
  const [tone, setTone] = React.useState("简洁")
  const [instructions, setInstructions] = React.useState("先看记录，再写回复。邮件保持短。")
  const [scopes, setScopes] = React.useState(["客户", "合同"])

  return (
    <div
      data-slot="block-settings-shell"
      className={cn(
        "@container/settings flex h-[560px] w-full overflow-hidden rounded-2xl border bg-background",
        className
      )}
    >
      <nav className="hidden w-52 shrink-0 flex-col gap-4 border-r p-3 @xl/settings:flex">
        <p className="px-2 text-sm font-semibold">设置</p>
        {["我的", "功能"].map((group) => (
          <div key={group} className="flex flex-col gap-1">
            <p className="px-2 text-xs text-muted-foreground">{group}</p>
            {TABS.filter((item) => item.group === group).map((item) => (
              <Button
                key={item.id}
                variant={tab === item.id ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex gap-1 overflow-x-auto border-b p-2 @xl/settings:hidden">
          {TABS.map((item) => (
            <Button
              key={item.id}
              variant={tab === item.id ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {tab === "profile" ? (
            <section className="mx-auto flex max-w-xl flex-col gap-4">
              <Header icon={<UserRoundIcon />} title="资料" body="工作台里怎么称呼你。" />
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">姓名</span>
                <Input value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <p className="text-sm text-muted-foreground">当前显示为 {name}。</p>
            </section>
          ) : null}
          {tab === "appearance" ? (
            <section className="mx-auto flex max-w-xl flex-col gap-4">
              <Header icon={<SlidersHorizontalIcon />} title="外观" body="改动会立刻作用到整个走廊。" />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={theme.mode === "light" ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => theme.setMode("light")}
                >
                  浅色
                </Button>
                <Button
                  variant={theme.mode === "dark" ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => theme.setMode("dark")}
                >
                  深色
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {THEME_PRESETS.map((preset) => (
                  <Button
                    key={preset.value}
                    variant={theme.skin === preset.value ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => theme.setSkin(preset.value)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {DENSITY_PRESETS.map((preset) => (
                  <Button
                    key={preset.value}
                    variant={theme.density === preset.value ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => theme.setDensity(preset.value)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </section>
          ) : null}
          {tab === "notifications" ? (
            <section className="mx-auto flex max-w-xl flex-col gap-4">
              <Header icon={<BellIcon />} title="通知" body="样本开关，不会发出真实通知。" />
              <div className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
                <div>
                  <p className="text-sm font-medium">邮件摘要</p>
                  <p className="text-xs text-muted-foreground">每个工作日早上寄一封。</p>
                </div>
                <Switch checked={mail} onCheckedChange={setMail} aria-label="邮件摘要" />
              </div>
            </section>
          ) : null}
          {tab === "usage" ? (
            <section className="mx-auto flex max-w-xl flex-col gap-4">
              <Header icon={<BotIcon />} title="用量" body="本月智能体、摘要和流程用掉的额度。样本数字。" />
              <div className="grid grid-cols-3 gap-2">
                {[
                  ["已用", "13,360", "含在 20,000 里"],
                  ["剩余", "6,640", "还剩 33%"],
                  ["预计", "15,339", "按当前速度"],
                ].map(([label, value, hint]) => (
                  <div key={label} className="rounded-xl border px-3 py-2">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-lg font-semibold tabular-nums">{value}</p>
                    <p className="text-xs text-muted-foreground">{hint}</p>
                  </div>
                ))}
              </div>
              <div className="flex h-24 items-end gap-1">
                {USAGE_DAYS.map((height, index) => (
                  <span
                    key={index}
                    className="flex-1 rounded-sm bg-chart-1"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
              <ul className="flex flex-col gap-2">
                {USAGE_AGENTS.map((agent) => (
                  <li key={agent.name} className="grid grid-cols-[4rem_1fr_auto] items-center gap-2 text-sm">
                    <span>{agent.name}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-chart-2" style={{ width: `${agent.value}%` }} />
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">{agent.value}%</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {tab === "agents" ? (
            <section className="mx-auto flex max-w-xl flex-col gap-3">
              <Header icon={<BotIcon />} title="智能体" body="展开后改模型、语气、说明和可读范围。默认智能体不能关掉。" />
              {agents.map((agent) => {
                const open = openAgent === agent.id
                return (
                  <div key={agent.id} className="rounded-xl border">
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <button type="button" className="min-w-0 text-left" onClick={() => setOpenAgent(agent.id)}>
                        <p className="truncate text-sm font-medium">{agent.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{agent.detail}</p>
                      </button>
                      <Switch
                        checked={agent.on}
                        disabled={agent.locked}
                        aria-label={`${agent.name} 开关`}
                        onCheckedChange={(on) =>
                          setAgents((prev) =>
                            prev.map((item) => (item.id === agent.id ? { ...item, on } : item))
                          )
                        }
                      />
                    </div>
                    {open ? (
                      <div className="flex flex-col gap-3 border-t px-4 py-3">
                        <label className="flex flex-col gap-1 text-sm">
                          <span className="text-muted-foreground">模型</span>
                          <select className="h-9 rounded-md border bg-background px-2" defaultValue="auto">
                            <option value="auto">自动（按任务选）</option>
                            <option value="fast">快速</option>
                            <option value="deep">深度</option>
                          </select>
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {["友好", "简洁", "正式"].map((item) => (
                            <Button
                              key={item}
                              variant={tone === item ? "secondary" : "ghost"}
                              size="sm"
                              onClick={() => setTone(item)}
                            >
                              {item}
                            </Button>
                          ))}
                        </div>
                        <label className="flex flex-col gap-1 text-sm">
                          <span className="text-muted-foreground">说明</span>
                          <textarea
                            value={instructions}
                            onChange={(event) => setInstructions(event.target.value)}
                            rows={3}
                            className="rounded-md border bg-background px-3 py-2 text-sm outline-none"
                          />
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {["客户", "合同", "账单", "消息"].map((scope) => {
                            const on = scopes.includes(scope)
                            return (
                              <Button
                                key={scope}
                                variant={on ? "secondary" : "outline"}
                                size="sm"
                                onClick={() =>
                                  setScopes((prev) =>
                                    on ? prev.filter((item) => item !== scope) : [...prev, scope]
                                  )
                                }
                              >
                                {scope}
                              </Button>
                            )
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function Header({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode
  title: string
  body: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-foreground">
        {icon}
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <p className="text-sm text-muted-foreground">{body}</p>
    </div>
  )
}
