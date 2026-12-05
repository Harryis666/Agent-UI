"use client"

import {
  MaximizeIcon,
  MenuIcon,
  MinimizeIcon,
  PanelRightOpenIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { AgentSwitcher } from "@/registry/ui/agent-switcher"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"

import type { ResearchTopbarProps } from "./research-types"

interface DetailAction {
  label: string
  icon: LucideIcon
  run: () => void
}

function ResearchTopbar({
  agents,
  activeAgentId,
  onActiveAgentChange,
  screen,
  showViewPill,
  detailOpen,
  detailMode,
  onScreenChange,
  onDetailOpenChange,
  onDetailModeChange,
  onOpenNavigation,
  className,
}: ResearchTopbarProps) {
  const detailAction: DetailAction = !detailOpen
    ? {
        label: "打开详情",
        icon: PanelRightOpenIcon,
        run: () => onDetailOpenChange(true),
      }
    : detailMode === "side"
      ? {
          label: "详情全宽",
          icon: MaximizeIcon,
          run: () => onDetailModeChange("full"),
        }
      : {
          label: "详情并排",
          icon: MinimizeIcon,
          run: () => onDetailModeChange("side"),
        }
  const DetailIcon = detailAction.icon

  return (
    <header
      data-slot="research-topbar"
      className={cn(
        "@container/topbar grid h-12 w-full min-w-0 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 bg-sidebar px-3 text-sidebar-foreground",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-1">
        {onOpenNavigation ? (
          <button
            type="button"
            aria-label="打开导航"
            title="打开导航"
            data-slot="research-topbar-navigation"
            onClick={onOpenNavigation}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
          >
            <MenuIcon aria-hidden className="size-4" />
          </button>
        ) : null}
        <AgentSwitcher
          agents={agents}
          activeAgentId={activeAgentId}
          onActiveAgentChange={onActiveAgentChange}
        />
      </div>

      <div className="flex justify-center">
        {showViewPill ? (
          <SegmentedControl
            aria-label="切换对话流与研究画布"
            selectedKeys={[screen === "canvas" ? "canvas" : "stream"]}
            onSelectionChange={(keys) => {
              if (keys.has("canvas")) onScreenChange("canvas")
              else if (keys.has("stream")) onScreenChange("stream")
            }}
            className="w-auto"
          >
            <SegmentedControlItem id="stream" className="px-4">
              对话
            </SegmentedControlItem>
            <SegmentedControlItem id="canvas" className="px-4">
              画布
            </SegmentedControlItem>
          </SegmentedControl>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center justify-end">
        <button
          type="button"
          aria-label={detailAction.label}
          title={detailAction.label}
          data-slot="research-topbar-detail"
          data-detail-open={detailOpen ? "" : undefined}
          data-detail-mode={detailMode}
          onClick={detailAction.run}
          className="inline-flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
        >
          <DetailIcon aria-hidden className="size-4 shrink-0" />
          <span className="hidden truncate @lg/topbar:inline">
            {detailAction.label}
          </span>
        </button>
      </div>
    </header>
  )
}

export { ResearchTopbar }
