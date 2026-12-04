"use client"

import type { ComponentProps, PointerEvent as ReactPointerEvent } from "react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"

export interface SpotlightCardProps extends ComponentProps<"div"> {
  /** 光斑强度百分比，默认 16% */
  strength?: string
}

export function SpotlightCard({
  className,
  children,
  strength,
  onPointerMove,
  ref: forwardedRef,
  style,
  ...props
}: SpotlightCardProps) {
  const { ref, reducedMotion } = useMotionConfig<HTMLDivElement>(forwardedRef)

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    onPointerMove?.(event)
    if (
      event.defaultPrevented ||
      reducedMotion ||
      event.pointerType === "touch"
    ) {
      return
    }
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty(
      "--fx-x",
      `${event.clientX - box.left}px`
    )
    event.currentTarget.style.setProperty(
      "--fx-y",
      `${event.clientY - box.top}px`
    )
  }

  return (
    <div
      {...props}
      ref={ref}
      data-slot="fx-spotlight-card"
      onPointerMove={handlePointerMove}
      style={
        {
          ...(strength ? { "--fx-spotlight-strength": strength } : undefined),
          ...style,
        } as React.CSSProperties
      }
      className={cn(
        "group relative isolate overflow-hidden rounded-xl border bg-card p-[var(--card-padding)] text-card-foreground shadow-xs transition-colors",
        className
      )}
    >
      <div
        aria-hidden="true"
        data-slot="fx-spotlight-card-glow"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:hidden"
        style={{
          background:
            "radial-gradient(380px circle at var(--fx-x, 50%) var(--fx-y, 50%), color-mix(in oklab, var(--glow, var(--primary)) var(--fx-spotlight-strength, 16%), transparent 70%), transparent 100%)",
        }}
      />
      <div data-slot="fx-spotlight-card-content" className="relative z-10">
        {children}
      </div>
    </div>
  )
}
