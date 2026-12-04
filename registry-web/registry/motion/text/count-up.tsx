"use client"

import * as React from "react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"

export interface CountUpProps extends React.ComponentProps<"span"> {
  value: number
  from?: number
  /** 动画时长（毫秒），遵循 Agent/Dashboard 动效预算默认 350ms */
  durationMs?: number
  decimals?: number
  prefix?: string
  suffix?: string
}

export function CountUp({
  value,
  from = 0,
  durationMs = 350,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
  ref: forwardedRef,
  ...props
}: CountUpProps) {
  const { ref, shouldAnimate } = useMotionConfig<HTMLSpanElement>(forwardedRef)
  const [display, setDisplay] = React.useState<number>(
    shouldAnimate ? from : value
  )

  React.useEffect(() => {
    if (!shouldAnimate) {
      setDisplay(value)
      return
    }
    let raf = 0
    const start = performance.now()
    const delta = value - from

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / Math.max(1, durationMs))
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(from + delta * eased)
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick)
      }
    }

    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [value, from, durationMs, shouldAnimate])

  const formatted = React.useMemo(() => {
    return `${prefix}${display.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`
  }, [display, decimals, prefix, suffix])

  const finalLabel = `${prefix}${value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${suffix}`

  return (
    <span
      {...props}
      ref={ref}
      data-slot="fx-count-up"
      aria-label={finalLabel}
      className={cn("tabular-nums", className)}
    >
      <span aria-hidden="true">{formatted}</span>
    </span>
  )
}
