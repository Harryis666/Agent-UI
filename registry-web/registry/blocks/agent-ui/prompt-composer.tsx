"use client"

import * as React from "react"
import {
  ArrowUpIcon,
  FileTextIcon,
  GlobeIcon,
  PaperclipIcon,
  SparklesIcon,
  SquareIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import {
  Attachment,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/registry/ui/attachment"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/registry/ui/input-group"
import { Kbd } from "@/registry/ui/kbd"

export interface ComposerAttachmentItem {
  id: string
  name: string
  meta: string
}

export interface PromptComposerProps {
  value: string
  onValueChange: (value: string) => void
  onSubmit?: (value: string) => void
  onStop?: () => void
  status?: "idle" | "streaming"
  placeholder?: string
  modelName?: string
  webSearchEnabled?: boolean
  onToggleWebSearch?: () => void
  attachments?: ComposerAttachmentItem[]
  onRemoveAttachment?: (id: string) => void
  onAddAttachment?: () => void
  className?: string
}

export function PromptComposer({
  value,
  onValueChange,
  onSubmit,
  onStop,
  status = "idle",
  placeholder = "输入任务指令，按 Enter 发送，Shift + Enter 换行…",
  modelName = "Claude 4.5 Sonnet",
  webSearchEnabled = true,
  onToggleWebSearch,
  attachments = [],
  onRemoveAttachment,
  onAddAttachment,
  className,
}: PromptComposerProps) {
  const isStreaming = status === "streaming"
  const canSend = value.trim().length > 0 && !isStreaming

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (canSend) onSubmit?.(value.trim())
    }
  }

  return (
    <div
      data-slot="block-prompt-composer"
      className={cn("flex w-full flex-col gap-2", className)}
    >
      {attachments.length > 0 && (
        <AttachmentGroup className="px-0.5">
          {attachments.map((file) => (
            <Attachment key={file.id} size="sm">
              <AttachmentMedia>
                <FileTextIcon />
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle className="max-w-40 truncate">
                  {file.name}
                </AttachmentTitle>
                <AttachmentDescription>{file.meta}</AttachmentDescription>
              </AttachmentContent>
              {onRemoveAttachment && (
                <AttachmentActions>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`移除附件 ${file.name}`}
                    onClick={() => onRemoveAttachment(file.id)}
                  >
                    <XIcon />
                  </Button>
                </AttachmentActions>
              )}
            </Attachment>
          ))}
        </AttachmentGroup>
      )}

      <InputGroup className="rounded-2xl bg-card shadow-xs transition-shadow focus-within:ring-2 focus-within:ring-ring/30">
        <InputGroupTextarea
          rows={2}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-h-14 resize-none text-sm leading-relaxed"
        />
        <InputGroupAddon
          align="block-end"
          className="flex w-full items-center justify-between gap-2 border-t border-border/50 pt-2"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <InputGroupButton
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="添加附件"
              onClick={onAddAttachment}
            >
              <PaperclipIcon />
            </InputGroupButton>

            <InputGroupButton
              type="button"
              variant={webSearchEnabled ? "secondary" : "ghost"}
              size="xs"
              onClick={onToggleWebSearch}
              className={cn(
                webSearchEnabled && "bg-glow/12 text-foreground hover:bg-glow/20"
              )}
            >
              <GlobeIcon />
              <span>联网检索</span>
            </InputGroupButton>

            <Badge variant="outline" className="gap-1 font-normal">
              <SparklesIcon className="size-3 text-glow" />
              <span className="truncate">{modelName}</span>
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
              <Kbd>↵</Kbd> 发送
            </span>
            {isStreaming ? (
              <Button
                type="button"
                variant="destructive"
                size="icon-sm"
                className="rounded-xl"
                aria-label="停止生成"
                onClick={onStop}
              >
                <SquareIcon className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="button"
                size="icon-sm"
                disabled={!canSend}
                className="rounded-xl"
                aria-label="发送消息"
                onClick={() => canSend && onSubmit?.(value.trim())}
              >
                <ArrowUpIcon />
              </Button>
            )}
          </div>
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}
