"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"

export interface SurveyTypeOption {
  id: string
  name: string
  en: string
  description: string
  requirement: string
}

export const SURVEY_TYPE_OPTIONS: SurveyTypeOption[] = [
  {
    id: "map",
    name: "领域地图",
    en: "Survey map",
    description: "把一个领域的来龙去脉铺开，主干和分支都在图上。",
    requirement: "时间跨度与分支都要覆盖全",
  },
  {
    id: "focus",
    name: "小方向",
    en: "Narrow focus",
    description: "扎进一个具体问题，把最近这一小段的进展尽量收全。",
    requirement: "近期进展几乎不落下",
  },
]

export function SurveyTypeCard({
  options = SURVEY_TYPE_OPTIONS,
  value,
  onChange,
  className,
}: {
  options?: SurveyTypeOption[]
  value?: string
  onChange?: (id: string) => void
  className?: string
}) {
  const [internal, setInternal] = React.useState("")
  const selected = value ?? internal

  return (
    <div data-slot="survey-type-card" className={cn("@container/main flex flex-col gap-3", className)}>
      <div>
        <h3 className="text-lg font-medium">这次想做哪种调研？</h3>
        <p className="mt-1 text-sm text-muted-foreground">两种收法不一样。这一步必选。</p>
      </div>
      <div className="grid gap-3 @xl/main:grid-cols-2" role="radiogroup" aria-label="调研类型">
        {options.map((option) => {
          const on = selected === option.id
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={on}
              className={cn(
                "flex flex-col gap-2 rounded-lg border bg-background p-4 text-left",
                on && "border-primary bg-primary/5"
              )}
              onClick={() => {
                if (value === undefined) setInternal(option.id)
                onChange?.(option.id)
              }}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{option.name}</span>
                <span className="text-xs text-muted-foreground">{option.en}</span>
              </span>
              <span className="text-sm text-muted-foreground">{option.description}</span>
              <span className="text-xs">{option.requirement}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
