"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface QuestionOption {
  id: string
  label: string
}

export interface QuestionItem {
  id: string
  prompt: string
  options: readonly QuestionOption[]
  multiple?: boolean
  allowCustom?: boolean
}

export interface QuestionAnswer {
  questionId: string
  optionIds: string[]
  customText?: string
  skipped: boolean
}

export interface QuestionPanelProps {
  questions: readonly QuestionItem[]
  onSubmit?: (answers: QuestionAnswer[]) => void
  onDismiss?: () => void
  className?: string
}

interface DraftAnswer {
  optionIds: string[]
  customText: string
  skipped: boolean
}

function emptyDraft(): DraftAnswer {
  return { optionIds: [], customText: "", skipped: false }
}

export function QuestionPanel({
  questions,
  onSubmit,
  onDismiss,
  className,
}: QuestionPanelProps) {
  const [drafts, setDrafts] = React.useState<Record<string, DraftAnswer>>({})

  function draftFor(id: string): DraftAnswer {
    return drafts[id] ?? emptyDraft()
  }

  function update(id: string, patch: Partial<DraftAnswer>) {
    setDrafts((current) => {
      const previous = current[id] ?? emptyDraft()
      return { ...current, [id]: { ...previous, ...patch, skipped: patch.skipped ?? false } }
    })
  }

  function toggleOption(question: QuestionItem, optionId: string) {
    const current = draftFor(question.id)
    const selected = current.optionIds.includes(optionId)
    const optionIds = question.multiple
      ? selected
        ? current.optionIds.filter((id) => id !== optionId)
        : [...current.optionIds, optionId]
      : selected
        ? []
        : [optionId]
    update(question.id, { optionIds })
  }

  function submit() {
    onSubmit?.(
      questions.map((question) => {
        const draft = draftFor(question.id)
        return {
          questionId: question.id,
          optionIds: draft.skipped ? [] : draft.optionIds,
          ...(draft.customText.trim() && !draft.skipped
            ? { customText: draft.customText.trim() }
            : {}),
          skipped: draft.skipped,
        }
      })
    )
  }

  return (
    <form
      data-slot="question-panel"
      className={cn(
        "flex w-full min-w-0 flex-col gap-3 rounded-2xl border bg-card p-3 text-card-foreground",
        className
      )}
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <p className="text-sm font-medium">需要你确认</p>
      {questions.map((question, index) => {
        const draft = draftFor(question.id)
        return (
          <fieldset
            key={question.id}
            disabled={draft.skipped}
            className="min-w-0 space-y-1.5 rounded-xl border bg-background/60 p-2.5"
          >
            <legend className="px-1 text-xs font-medium break-words">
              {index + 1}. {question.prompt}
            </legend>
            <div className="flex flex-col gap-1">
              {question.options.map((option) => {
                const checked = draft.optionIds.includes(option.id)
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs",
                      checked && "bg-accent text-accent-foreground"
                    )}
                  >
                    <input
                      type={question.multiple ? "checkbox" : "radio"}
                      name={question.id}
                      checked={checked}
                      onChange={() => toggleOption(question, option.id)}
                      className="size-3.5 shrink-0 accent-primary"
                    />
                    <span className="min-w-0 break-words">{option.label}</span>
                  </label>
                )
              })}
            </div>
            {question.allowCustom ? (
              <input
                value={draft.customText}
                onChange={(event) => update(question.id, { customText: event.target.value })}
                placeholder="其他回答"
                className="w-full rounded-lg border bg-background px-2 py-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            ) : null}
            <button
              type="button"
              className="cursor-pointer text-xs text-muted-foreground underline-offset-2 hover:underline"
              onClick={() =>
                setDrafts((current) => ({
                  ...current,
                  [question.id]: { ...emptyDraft(), skipped: !draft.skipped },
                }))
              }
            >
              {draft.skipped ? "取消跳过" : "跳过此题"}
            </button>
          </fieldset>
        )
      })}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {onDismiss ? (
          <Button type="button" variant="ghost" size="xs" onClick={onDismiss}>
            关闭
          </Button>
        ) : null}
        <Button type="submit" size="xs">
          提交回答
        </Button>
      </div>
    </form>
  )
}
