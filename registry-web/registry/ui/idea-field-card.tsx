"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/ui/field"
import { Input } from "@/registry/ui/input"
import { Textarea } from "@/registry/ui/textarea"

export type IdeaFieldName = "title" | "body" | "score"

export function IdeaFieldCard({
  field,
  value,
  onChange,
  invalid = false,
  className,
}: {
  field: IdeaFieldName
  value?: string
  onChange?: (value: string) => void
  invalid?: boolean
  className?: string
}) {
  const [internal, setInternal] = React.useState("")
  const text = value ?? internal

  function commit(next: string) {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }

  return (
    <div data-slot="idea-field-card" data-field={field} className={cn("flex flex-col gap-3", className)}>
      {field === "title" && (
        <Field>
          <FieldLabel htmlFor="idea-field-title">标题</FieldLabel>
          <Input
            id="idea-field-title"
            value={text}
            aria-required
            placeholder="一句话说清要做什么"
            onChange={(event) => commit(event.target.value)}
          />
        </Field>
      )}
      {field === "body" && (
        <Field>
          <FieldLabel htmlFor="idea-field-body">粗糙想法</FieldLabel>
          <Textarea
            id="idea-field-body"
            rows={4}
            value={text}
            placeholder="观察到什么、想验证什么、卡在哪"
            onChange={(event) => commit(event.target.value)}
          />
          <FieldDescription>能写多粗写多粗。</FieldDescription>
        </Field>
      )}
      {field === "score" && (
        <Field data-invalid={invalid || undefined}>
          <FieldLabel htmlFor="idea-field-score">评分</FieldLabel>
          <Input
            id="idea-field-score"
            inputMode="decimal"
            value={text}
            placeholder="0–10，可留空"
            aria-invalid={invalid || undefined}
            onChange={(event) => commit(event.target.value)}
          />
          {invalid && <FieldError>评分要在 0 到 10 之间。</FieldError>}
        </Field>
      )}
    </div>
  )
}
