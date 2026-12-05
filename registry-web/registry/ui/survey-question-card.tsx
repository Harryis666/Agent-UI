"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Textarea } from "@/registry/ui/textarea"

function tighten(text: string) {
  const line = text.replace(/\s+/g, " ").trim()
  if (!line) return ""
  return line.length > 72 ? `${line.slice(0, 72)}…` : line
}

export function SurveyQuestionCard({
  value,
  onChange,
  placeholder = "例：稀疏检索在小语料上还够用吗？",
  className,
}: {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  className?: string
}) {
  const [internal, setInternal] = React.useState("")
  const [suggest, setSuggest] = React.useState("")
  const text = value ?? internal

  function commit(next: string) {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }

  return (
    <div data-slot="survey-question-card" className={cn("flex flex-col gap-3", className)}>
      <div>
        <h3 className="text-lg font-medium">这次调研要回答什么问题？</h3>
        <p className="mt-1 text-sm text-muted-foreground">一句话就够。越具体，后面越不容易跑偏。</p>
      </div>
      <Textarea
        value={text}
        rows={4}
        aria-label="研究问题"
        placeholder={placeholder}
        onChange={(event) => {
          commit(event.target.value)
          setSuggest("")
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setSuggest(tighten(text))}>
          收成一句
        </Button>
        {suggest !== "" && (
          <>
            <span className="text-sm">{suggest}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                commit(suggest)
                setSuggest("")
              }}
            >
              用这句
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
