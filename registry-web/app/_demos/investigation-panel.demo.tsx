"use client"

import * as React from "react"

import { InvestigationPanel, type InvestigationItem } from "@/registry/blocks/agent-ui/investigation-panel"
import { Button } from "@/registry/ui/button"

const FIXTURES: InvestigationItem[] = [
  { id: "run-031", title: "整理引用候选", summary: "核对导入的条目是否附有页码和来源。", metadata: "RUN-031 · 8 条事件", pinned: true },
  { id: "run-027", title: "校验文件索引", summary: "确认引用文档仍可打开。", metadata: "RUN-027 · 3 条事件" },
  { id: "run-019", title: "导入试验记录", summary: "记录导入批次和字段映射。", metadata: "RUN-019 · 5 条事件" },
]

export function InvestigationPanelDemo() {
  const [allItems, setItems] = React.useState(FIXTURES)
  const [query, setQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string | undefined>(FIXTURES[0]?.id)
  const [deleteId, setDeleteId] = React.useState<string>()
  const [onlyPinned, setOnlyPinned] = React.useState(false)
  const selected = allItems.find((item) => item.id === selectedId)
  const pending = allItems.find((item) => item.id === deleteId)
  const visible = allItems.filter((item) =>
    (!onlyPinned || item.pinned) && `${item.title} ${item.summary ?? ""}`.includes(query.trim())
  )

  return (
    <InvestigationPanel
      title="调查记录"
      description="演示数据 · 检查一次操作留下的记录与事件。"
      query={query}
      onQueryChange={setQuery}
      items={visible}
      selectedId={selectedId}
      onSelect={setSelectedId}
      metrics={[
        { label: "全部记录", value: allItems.length },
        { label: "已置顶", value: allItems.filter((item) => item.pinned).length },
      ]}
      empty="试试换个关键词，或关闭仅看置顶。"
      filters={(
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyPinned} onChange={(event) => setOnlyPinned(event.currentTarget.checked)} />
          仅看置顶
        </label>
      )}
      details={selected ? (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground tabular-nums">{selected.metadata}</p>
          <h4 className="text-base font-semibold">{selected.title}</h4>
          <p className="text-sm text-muted-foreground">{selected.summary}</p>
          <details className="rounded-lg border border-border px-3 py-2 text-sm">
            <summary className="cursor-pointer font-medium">查看示例事件</summary>
            <p className="mt-2 text-muted-foreground">已创建记录；等待调用方附加详情。</p>
          </details>
        </div>
      ) : null}
      onPinnedChange={(id, pinned) => setItems((items) => items.map((item) => item.id === id ? { ...item, pinned } : item))}
      onDelete={setDeleteId}
      confirmation={pending ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 border-t border-border bg-muted p-4">
          <span className="flex-1 text-sm">从示例列表删除「{pending.title}」？</span>
          <Button type="button" variant="outline" size="sm" onClick={() => setDeleteId(undefined)}>取消</Button>
          <Button type="button" variant="destructive" size="sm" onClick={() => {
            setItems((items) => items.filter((item) => item.id !== pending.id))
            if (selectedId === pending.id) setSelectedId(undefined)
            setDeleteId(undefined)
          }}>确认删除</Button>
        </div>
      ) : null}
    />
  )
}
