"use client"

import * as React from "react"
import {
  BellIcon,
  CircleHelpIcon,
  LogOutIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  UserRoundIcon,
} from "lucide-react"

import { useThemeConfig } from "@/registry/hooks/use-theme-config"
import { cn } from "@/registry/lib/utils"

const STATUSES = [
  { id: "online", label: "在线", dot: "bg-success" },
  { id: "away", label: "离开", dot: "bg-warning" },
  { id: "busy", label: "勿扰", dot: "bg-destructive" },
] as const

type StatusId = (typeof STATUSES)[number]["id"]

export function UserMenu({
  name = "Mina Chen",
  email = "mina@harbor.studio",
  className,
  onNavigate,
}: {
  name?: string
  email?: string
  className?: string
  onNavigate?: (target: "profile" | "notifications" | "settings" | "help") => void
}) {
  const theme = useThemeConfig()
  const [status, setStatus] = React.useState<StatusId>("online")
  const [notice, setNotice] = React.useState<string | null>(null)
  const current = STATUSES.find((item) => item.id === status) ?? STATUSES[0]

  const actions = [
    { id: "profile" as const, label: "资料", icon: UserRoundIcon, note: "打开个人资料" },
    { id: "notifications" as const, label: "通知", icon: BellIcon, note: "打开通知设置" },
    { id: "settings" as const, label: "设置", icon: SettingsIcon, note: "打开设置" },
    { id: "help" as const, label: "帮助", icon: CircleHelpIcon, note: "打开帮助" },
  ]

  return (
    <div
      data-slot="user-menu"
      className={cn("w-full max-w-xs rounded-2xl border bg-card p-2", className)}
    >
      <div className="flex items-center gap-2 px-2 py-2">
        <span className="relative flex size-8 items-center justify-center rounded-full bg-secondary text-sm font-medium">
          {name.slice(0, 1)}
          <span className={cn("absolute right-0 bottom-0 size-2 rounded-full ring-2 ring-card", current.dot)} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{name}</span>
          <span className="block truncate text-xs text-muted-foreground">{email}</span>
        </span>
      </div>
      <div className="flex gap-1 px-1 py-1">
        {STATUSES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={status === item.id}
            onClick={() => setStatus(item.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2 py-1 text-xs",
              status === item.id ? "bg-accent" : "hover:bg-muted"
            )}
          >
            <span className={cn("size-1.5 rounded-full", item.dot)} />
            {item.label}
          </button>
        ))}
      </div>
      <ul className="mt-1 flex flex-col">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <li key={action.label}>
              <button
                type="button"
                onClick={() => {
                setNotice(action.note)
                onNavigate?.(action.id)
              }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted"
              >
                <Icon className="size-4 text-muted-foreground" />
                {action.label}
              </button>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={() => theme.setMode(theme.mode === "dark" ? "light" : "dark")}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted"
          >
            {theme.mode === "dark" ? (
              <SunIcon className="size-4 text-muted-foreground" />
            ) : (
              <MoonIcon className="size-4 text-muted-foreground" />
            )}
            {theme.mode === "dark" ? "浅色模式" : "深色模式"}
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => setNotice("已退出这次预览里的会话")}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-destructive hover:bg-muted"
          >
            <LogOutIcon className="size-4" />
            退出
          </button>
        </li>
      </ul>
      {notice ? <p className="px-2 py-2 text-xs text-muted-foreground">{notice}</p> : null}
    </div>
  )
}
