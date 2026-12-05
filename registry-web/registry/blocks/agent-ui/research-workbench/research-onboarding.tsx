"use client"

import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleXIcon,
  ClipboardListIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/ui/empty"

import type { Readiness, ResearchOnboardingProps } from "./research-types"

interface ReadinessView {
  label: string
  icon: LucideIcon
  iconClass: string
  badgeClass: string
}

function readinessView(status: Readiness): ReadinessView {
  switch (status) {
    case "ready":
      return {
        label: "已就绪",
        icon: CircleCheckIcon,
        iconClass: "text-success",
        badgeClass: "bg-success/15 text-success",
      }
    case "missing":
      return {
        label: "未配置",
        icon: CircleAlertIcon,
        iconClass: "text-warning",
        badgeClass: "bg-warning/15 text-warning",
      }
    case "failed":
      return {
        label: "不可用",
        icon: CircleXIcon,
        iconClass: "text-destructive",
        badgeClass: "bg-destructive/10 text-destructive",
      }
    default: {
      const unreachable: never = status
      return unreachable
    }
  }
}

function ResearchOnboarding({ checks, onClose }: ResearchOnboardingProps) {
  const readyCount = checks.filter((check) => check.status === "ready").length

  return (
    <section
      data-slot="research-onboarding"
      aria-label="引导"
      className="@container/onboarding flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-y-auto bg-background text-foreground"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-8">
        <div className="flex min-w-0 items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="truncate text-xl font-semibold tracking-tight">
              开始之前
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              环境清单：{readyCount} / {checks.length} 项已就绪
            </p>
          </div>
          <Button type="button" variant="outline" onClick={onClose}>
            关闭引导
          </Button>
        </div>

        {checks.length === 0 ? (
          <Empty className="border p-4 md:p-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardListIcon />
              </EmptyMedia>
              <EmptyTitle className="text-base">没有需要检查的项</EmptyTitle>
              <EmptyDescription>
                环境清单为空，暂时没有需要配置的内容。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {checks.map((check) => {
              const view = readinessView(check.status)
              const Icon = view.icon
              return (
                <li
                  key={check.id}
                  data-slot="research-onboarding-check"
                  data-status={check.status}
                  className="flex min-w-0 items-start gap-3 rounded-xl border bg-card p-4 text-card-foreground"
                >
                  <Icon
                    aria-hidden
                    className={cn("mt-0.5 size-5 shrink-0", view.iconClass)}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {check.label}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-xs",
                          view.badgeClass
                        )}
                      >
                        {view.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {check.detail}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export { ResearchOnboarding }
