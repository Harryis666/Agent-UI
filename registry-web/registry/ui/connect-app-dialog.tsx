"use client"

import * as React from "react"
import { CheckIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Switch } from "@/registry/ui/switch"

const STEPS = ["登录", "权限", "智能体"] as const

const AGENTS = [
  { id: "atlas", name: "Atlas", detail: "总控" },
  { id: "nova", name: "Nova", detail: "研究" },
  { id: "quinn", name: "Quinn", detail: "撰写" },
]

export interface ConnectAppDialogProps {
  appName?: string
  blurb?: string
  className?: string
}

export function ConnectAppDialog({
  appName = "Ledger",
  blurb = "把收款和逾期账单同步进工作台。",
  className,
}: ConnectAppDialogProps) {
  const [open, setOpen] = React.useState(true)
  const [step, setStep] = React.useState(0)
  const [account, setAccount] = React.useState("mina@harbor.studio")
  const [history, setHistory] = React.useState(true)
  const [write, setWrite] = React.useState(false)
  const [allowed, setAllowed] = React.useState<string[]>(["atlas", "quinn"])
  const [connected, setConnected] = React.useState(false)

  function reset() {
    setStep(0)
    setConnected(false)
    setOpen(true)
  }

  return (
    <div
      data-slot="connect-app-dialog"
      className={cn(
        "relative flex min-h-[480px] w-full items-center justify-center overflow-hidden rounded-2xl border bg-muted/30 p-4",
        className
      )}
    >
      {open ? (
        <div
          role="dialog"
          aria-labelledby="connect-app-title"
          className="flex w-full max-w-md flex-col gap-4 rounded-2xl border bg-card p-5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground tabular-nums">
              {step + 1} / {STEPS.length}
            </p>
            <div className="flex gap-1">
              {STEPS.map((label, index) => (
                <span
                  key={label}
                  className={cn(
                    "h-1 w-8 rounded-full",
                    index <= step ? "bg-primary" : "bg-muted"
                  )}
                />
              ))}
            </div>
          </div>
          <div>
            <h2 id="connect-app-title" className="text-lg font-semibold">
              连接 {appName}
            </h2>
            <p className="text-sm text-muted-foreground">{blurb}</p>
          </div>

          {step === 0 ? (
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">用哪个账号登录</span>
              <input
                value={account}
                onChange={(event) => setAccount(event.target.value)}
                className="h-9 rounded-md border bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          ) : null}

          {step === 1 ? (
            <div className="flex flex-col gap-3">
              <Row
                title="导入最近 90 天"
                body="把历史账单带进工作台。"
                checked={history}
                onChange={setHistory}
              />
              <Row
                title="允许写回"
                body="智能体可以在对方系统里建记录。"
                checked={write}
                onChange={setWrite}
              />
            </div>
          ) : null}

          {step === 2 ? (
            <ul className="flex flex-col gap-2">
              {AGENTS.map((agent) => {
                const on = allowed.includes(agent.id)
                return (
                  <li key={agent.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setAllowed((prev) =>
                          on ? prev.filter((id) => id !== agent.id) : [...prev, agent.id]
                        )
                      }
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left",
                        on && "border-ring bg-accent"
                      )}
                    >
                      <span>
                        <span className="block text-sm font-medium">{agent.name}</span>
                        <span className="block text-xs text-muted-foreground">{agent.detail}</span>
                      </span>
                      {on ? <CheckIcon className="size-4" /> : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {connected ? (
            <p className="text-sm text-success">{appName} 已连接，{allowed.length} 个智能体可以使用。</p>
          ) : null}

          <div className="flex justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              取消
            </Button>
            {step < 2 ? (
              <Button size="sm" onClick={() => setStep((value) => value + 1)}>
                继续
              </Button>
            ) : (
              <Button size="sm" onClick={() => setConnected(true)}>
                完成连接
              </Button>
            )}
          </div>
        </div>
      ) : (
        <Button onClick={reset}>再次连接 {appName}</Button>
      )}
    </div>
  )
}

function Row({
  title,
  body,
  checked,
  onChange,
}: {
  title: string
  body: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{body}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  )
}
