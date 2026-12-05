"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Field, FieldLabel } from "@/registry/ui/field"
import { Input } from "@/registry/ui/input"

export function SurveyReviewCard({
  typeLabel = "待选",
  question = "",
  papers = [],
  title,
  onTitleChange,
  placeholder,
  className,
}: {
  typeLabel?: string
  question?: string
  papers?: string[]
  title?: string
  onTitleChange?: (value: string) => void
  placeholder?: string
  className?: string
}) {
  const [internal, setInternal] = React.useState("")
  const text = title ?? internal
  const derived = question
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean)
  const hint = placeholder ?? (derived ? (derived.length > 42 ? `${derived.slice(0, 42)}…` : derived) : "留空则用研究问题做标题")

  return (
    <div data-slot="survey-review-card" className={cn("flex flex-col gap-3", className)}>
      <div>
        <h3 className="text-lg font-medium">确认后创建</h3>
        <p className="mt-1 text-sm text-muted-foreground">看一眼再创建。标题留空时，用研究问题的第一行。</p>
      </div>
      <dl className="grid gap-3 text-sm">
        <div className="grid gap-1">
          <dt className="text-xs text-muted-foreground">调研类型</dt>
          <dd>{typeLabel}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="text-xs text-muted-foreground">研究问题</dt>
          <dd>{question.trim() === "" ? "待补" : question.trim()}</dd>
        </div>
        <div className="grid gap-1">
          <dt className="text-xs text-muted-foreground">种子论文</dt>
          <dd>{papers.length === 0 ? "没有指定种子论文" : papers.join("、")}</dd>
        </div>
      </dl>
      <Field>
        <FieldLabel htmlFor="survey-review-title">标题</FieldLabel>
        <Input
          id="survey-review-title"
          value={text}
          placeholder={hint}
          onChange={(event) => {
            if (title === undefined) setInternal(event.target.value)
            onTitleChange?.(event.target.value)
          }}
        />
      </Field>
    </div>
  )
}
