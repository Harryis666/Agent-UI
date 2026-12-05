"use client"

import * as React from "react"
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Steps } from "@/registry/ui/steps"

type Indicator = "numbers" | "dots" | "bars"
export function Step({
  children,
}: {
  children?: React.ReactNode
  title?: string
  description?: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <div data-slot="stepper-step" className="min-w-0">
      {children}
    </div>
  )
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function stepNodes(children: React.ReactNode) {
  return React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<{
    title?: string
    icon?: React.ReactNode
    children?: React.ReactNode
  }>[]
}

export function Stepper({
  children,
  step,
  initialStep = 1,
  onStepChange,
  onFinalStepCompleted,
  indicator = "dots",
  linear = false,
  disableStepIndicators = false,
  showFooter = true,
  backButtonText = "Back",
  nextButtonText = "Continue",
  completeButtonText = "Complete",
  backButtonProps,
  nextButtonProps,
  completedContent,
  transition = "slide",
  className,
  ref,
}: {
  children?: React.ReactNode
  step?: number
  initialStep?: number
  onStepChange?: (step: number) => void
  onFinalStepCompleted?: () => void
  indicator?: Indicator
  linear?: boolean
  disableStepIndicators?: boolean
  showFooter?: boolean
  backButtonText?: string
  nextButtonText?: string
  completeButtonText?: string
  backButtonProps?: { disabled?: boolean; onClick?: React.MouseEventHandler<HTMLButtonElement> }
  nextButtonProps?: { disabled?: boolean; onClick?: React.MouseEventHandler<HTMLButtonElement> }
  completedContent?: React.ReactNode
  transition?: "slide" | "fade" | "none"
  className?: string
  ref?: React.Ref<HTMLDivElement>
}) {
  const { ref: rootRef, shouldAnimate } = useMotionConfig<HTMLDivElement>(ref)
  const steps = stepNodes(children)
  const total = steps.length
  const controlled = typeof step === "number"
  const [internal, setInternal] = React.useState(initialStep)
  const current = clamp(Math.round(controlled ? step : internal), 1, Math.max(total, 1) + 1)
  const completed = total > 0 && current > total
  const [reached, setReached] = React.useState(current)
  const [direction, setDirection] = React.useState<1 | -1>(1)
  const previous = React.useRef(current)

  React.useEffect(() => {
    if (current > reached) setReached(current)
  }, [current, reached])

  React.useEffect(() => {
    if (current === previous.current) return
    setDirection(current > previous.current ? 1 : -1)
    previous.current = current
  }, [current])

  function go(target: number) {
    if (total === 0) return
    const next = clamp(Math.round(target), 1, total + 1)
    if (next === current) return
    if (!controlled) setInternal(next)
    if (next > total) onFinalStepCompleted?.()
    else onStepChange?.(next)
    if (next > total && controlled) onStepChange?.(next)
  }

  function canJump(number: number) {
    if (disableStepIndicators || number === current || completed) return false
    if (linear && number > Math.min(reached, total)) return false
    return true
  }

  const shown = completed ? null : steps[current - 1]
  const motion =
    transition === "none" || !shouldAnimate
      ? ""
        : transition === "fade"
          ? "animate-in fade-in duration-300"
          : direction > 0
          ? "animate-in fade-in slide-in-from-right-4 duration-300"
          : "animate-in fade-in slide-in-from-left-4 duration-300"

  return (
    <div
      ref={rootRef}
      data-slot="stepper"
      data-indicator={indicator}
      data-completed={completed ? "" : undefined}
      className={cn("flex w-full min-w-0 flex-col gap-4", className)}
      onKeyDown={(event) => {
        const target = event.target instanceof HTMLElement ? event.target : null
        const tag = target?.tagName ?? ""
        if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return
        if (event.key === "ArrowRight") {
          event.preventDefault()
          if (!nextButtonProps?.disabled) go(current + 1)
        } else if (event.key === "ArrowLeft") {
          event.preventDefault()
          go(current - 1)
        }
      }}
    >
      <Steps
        type={indicator === "numbers" ? "default" : "dot"}
        variant={indicator === "bars" ? "filled" : "outlined"}
        current={completed ? total : current - 1}
        onChange={(index) => {
          const number = index + 1
          if (canJump(number)) go(number)
        }}
        items={steps.map((entry) => ({
          title: entry.props.title,
          icon: entry.props.icon,
          disabled: disableStepIndicators,
        }))}
      />
      <div data-slot="stepper-content" className="min-w-0">
        {completed ? (
          completedContent
        ) : (
          <div key={current} className={motion}>
            {shown}
          </div>
        )}
      </div>
      {showFooter && !completed && (
        <div data-slot="stepper-footer" className="flex items-center justify-between gap-3">
          <div className={current <= 1 ? "invisible" : undefined}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={backButtonProps?.disabled || current <= 1}
              onClick={(event) => {
                backButtonProps?.onClick?.(event)
                if (!event.defaultPrevented) go(current - 1)
              }}
            >
              <ChevronLeftIcon />
              {backButtonText}
            </Button>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={nextButtonProps?.disabled}
            onClick={(event) => {
              nextButtonProps?.onClick?.(event)
              if (!event.defaultPrevented) go(current + 1)
            }}
          >
            {current === total ? completeButtonText : nextButtonText}
            {current === total ? <CheckIcon /> : <ChevronRightIcon />}
          </Button>
        </div>
      )}
    </div>
  )
}
