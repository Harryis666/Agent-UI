"use client"

import * as React from "react"
import { CheckIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"

export interface ChoiceRowOption {
  id: string
  label: string
  description?: string
}

export function ChoiceRows({
  options,
  value,
  onChange,
  select = "single",
  labelledBy,
  className,
}: {
  options: ChoiceRowOption[]
  value?: string[]
  onChange?: (ids: string[]) => void
  select?: "single" | "multiple"
  labelledBy?: string
  className?: string
}) {
  const [internal, setInternal] = React.useState<string[]>([])
  const selected = value ?? internal

  function commit(next: string[]) {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }

  function pick(id: string) {
    if (select === "single") {
      commit(selected[0] === id ? [] : [id])
      return
    }
    commit(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
  }

  return (
    <div
      data-slot="choice-rows"
      data-select={select}
      role={select === "single" ? "radiogroup" : "group"}
      aria-labelledby={labelledBy}
      className={cn("flex flex-col gap-2", className)}
    >
      {options.map((option, index) => {
        const on = selected.includes(option.id)
        return (
          <button
            key={option.id}
            type="button"
            role={select === "single" ? "radio" : undefined}
            aria-checked={select === "single" ? on : undefined}
            aria-pressed={select === "multiple" ? on : undefined}
            className={cn(
              "flex items-start gap-3 rounded-lg border px-3 py-2 text-left",
              on && "border-primary bg-primary/5"
            )}
            onClick={() => pick(option.id)}
          >
            {select === "multiple" ? (
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border",
                  on && "border-primary bg-primary text-primary-foreground"
                )}
              >
                {on && <CheckIcon className="size-3" />}
              </span>
            ) : (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium tabular-nums">
                {index + 1}
              </span>
            )}
            <span className="min-w-0">
              <span className="block text-sm font-medium">{option.label}</span>
              {option.description && (
                <span className="block text-xs text-muted-foreground">{option.description}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
