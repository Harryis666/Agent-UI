"use client"

import * as React from "react"
import {
  BoxSelectIcon,
  LayersIcon,
  MaximizeIcon,
  MinusIcon,
  NetworkIcon,
  PlusIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export type CanvasDisplayMode = "expanded" | "skeleton"

export interface CanvasViewportHudProps extends React.ComponentProps<"div"> {
  /** 当前缩放百分比（如 100） */
  zoomPercent: number
  /** 画布显示模式：完全展开 vs 问题骨架 */
  displayMode?: CanvasDisplayMode
  onDisplayModeChange?: (mode: CanvasDisplayMode) => void
  /** 是否处于虚线框选模式 */
  boxSelectActive?: boolean
  onBoxSelectActiveChange?: (active: boolean) => void
  onZoomIn?: () => void
  onZoomOut?: () => void
  onFit?: () => void
}

/**
 * 画布视口控制条（CanvasViewportHud）。
 * 集成了“完全展开 / 问题骨架”双档显示模式切换、虚线框选开关与缩放复位控制，
 * 全部采用语义令牌与等宽数字，适配三套皮肤与紧凑密度。
 */
function CanvasViewportHud({
  zoomPercent,
  displayMode,
  onDisplayModeChange,
  boxSelectActive = false,
  onBoxSelectActiveChange,
  onZoomIn,
  onZoomOut,
  onFit,
  className,
  ...props
}: CanvasViewportHudProps) {
  return (
    <div
      role="toolbar"
      aria-label="画布视口与显示模式控制"
      data-slot="canvas-viewport-hud"
      className={cn(
        "flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background/90 p-1 text-foreground shadow-sm backdrop-blur-md",
        className
      )}
      {...props}
    >
      {displayMode !== undefined && onDisplayModeChange ? (
        <div
          role="radiogroup"
          aria-label="画布显示档位"
          className="inline-flex items-center rounded-lg bg-muted p-0.5"
        >
          <button
            type="button"
            role="radio"
            aria-checked={displayMode === "expanded"}
            onClick={() => onDisplayModeChange("expanded")}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
              displayMode === "expanded"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayersIcon aria-hidden="true" className="size-3.5 shrink-0" />
            完全展开
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={displayMode === "skeleton"}
            onClick={() => onDisplayModeChange("skeleton")}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
              displayMode === "skeleton"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <NetworkIcon aria-hidden="true" className="size-3.5 shrink-0" />
            问题骨架
          </button>
        </div>
      ) : null}

      {onBoxSelectActiveChange ? (
        <Button
          type="button"
          variant={boxSelectActive ? "secondary" : "ghost"}
          size="xs"
          aria-pressed={boxSelectActive}
          title="开启虚线框选多个节点以合成产出或临时对话"
          onClick={() => onBoxSelectActiveChange(!boxSelectActive)}
        >
          <BoxSelectIcon aria-hidden="true" />
          框选
        </Button>
      ) : null}

      <div className="flex items-center gap-0.5">
        {onZoomOut ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="缩小画布"
            title="缩小"
            onClick={onZoomOut}
          >
            <MinusIcon aria-hidden="true" />
          </Button>
        ) : null}
        <span className="min-w-10 text-center text-xs text-muted-foreground tabular-nums">
          {zoomPercent}%
        </span>
        {onZoomIn ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="放大画布"
            title="放大"
            onClick={onZoomIn}
          >
            <PlusIcon aria-hidden="true" />
          </Button>
        ) : null}
        {onFit ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="复位画布视图"
            title="复位视图"
            onClick={onFit}
          >
            <MaximizeIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export { CanvasViewportHud }
