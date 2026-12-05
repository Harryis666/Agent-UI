"use client"

import * as React from "react"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { FileUpload, formatFileSize } from "@/registry/ui/file-upload"

const COMPANIES = ["北岸实验室", "南湾制造", "海岸零售"]

export interface UploadDocumentsProps {
  className?: string
}

export function UploadDocuments({ className }: UploadDocumentsProps) {
  const [open, setOpen] = React.useState(true)
  const [files, setFiles] = React.useState<Array<{ name: string; size: string }>>([])
  const [company, setCompany] = React.useState(COMPANIES[0])
  const [note, setNote] = React.useState("")
  const [saved, setSaved] = React.useState<string | null>(null)

  return (
    <div
      data-slot="block-upload-documents"
      className={cn(
        "flex min-h-[460px] w-full items-center justify-center rounded-2xl border bg-muted/30 p-4",
        className
      )}
    >
      {open ? (
        <form
          className="flex w-full max-w-md flex-col gap-4 rounded-2xl border bg-card p-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (files.length === 0) return
            setSaved(`已把 ${files.length} 个文件归到${company}`)
            setFiles([])
            setNote("")
          }}
        >
          <div>
            <h2 className="text-lg font-semibold">上传文档</h2>
            <p className="text-sm text-muted-foreground">拖进来，或选一个客户归档。</p>
          </div>
          <FileUpload
            onUploadComplete={(file) => {
              setFiles((prev) => [
                ...prev,
                { name: file.name, size: formatFileSize(file.size) },
              ])
              setSaved(null)
            }}
          />
          {files.length > 0 ? (
            <ul className="flex flex-col gap-1 text-sm">
              {files.map((file) => (
                <li key={file.name} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {file.size}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">归到哪个客户</span>
            <select
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              className="h-9 rounded-md border bg-background px-2"
            >
              {COMPANIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">备注</span>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="例如：续约前的使用说明"
              className="h-9 rounded-md border bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          {saved ? <p className="text-sm text-success">{saved}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button type="submit" size="sm" disabled={files.length === 0}>
              归档
            </Button>
          </div>
        </form>
      ) : (
        <Button onClick={() => setOpen(true)}>上传文档</Button>
      )}
    </div>
  )
}
