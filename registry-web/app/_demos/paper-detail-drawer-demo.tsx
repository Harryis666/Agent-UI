"use client"

import * as React from "react"

import { PaperDetailDrawer } from "@/registry/blocks/agent-ui/paper-detail-drawer"
import {
  FEATURED_PAPER_DETAIL,
  emptyPaperDetail,
  type PaperAttachment,
  type PaperDetailData,
  type PaperNote,
} from "@/registry/blocks/agent-ui/paper-detail-model"
import { cn } from "@/registry/lib/utils"

const EXTRA = [
  ["paper-heatmap", "课题热力：一周阅读节奏", "2023"],
  ["paper-wiki", "从全文 Markdown 到 Wiki 页", "2021"],
  ["paper-citation", "施引边的缓存与截断", "2020"],
  ["paper-zotero", "题录字段与条目类型", "2017"],
  ["paper-serif", "衬线标题在窄栏里的行长", "2016"],
  ["paper-token", "语义色板切换时的指标对比度", "2024"],
  ["paper-esc", "Esc 先关弹层再关抽屉", "2022"],
  ["paper-wheel", "透明点击层把滚轮交还给列表", "2023"],
  ["paper-note", "阅读笔记的二次删除确认", "2019"],
  ["paper-tag", "标签粘贴时按逗号拆开", "2018"],
  ["paper-pdf", "没有全文时关联本地 PDF", "2021"],
  ["paper-path", "从种子论文走到 Wiki", "2020"],
] as const

function buildCatalog(): PaperDetailData[] {
  return [
    FEATURED_PAPER_DETAIL,
    emptyPaperDetail({
      id: "paper-containers",
      title: "容器查询下的阅读宽度",
      creators: ["林知夏"],
      year: "2022",
    }),
    emptyPaperDetail({
      id: "paper-failed",
      title: "读取失败示例",
      creators: ["系统"],
      year: "",
    }),
    ...EXTRA.map(([id, title, year]) =>
      emptyPaperDetail({ id, title, creators: ["文献库"], year }),
    ),
  ]
}

export function PaperDetailDrawerDemo() {
  const [papers, setPapers] = React.useState(buildCatalog)
  const [activeId, setActiveId] = React.useState(FEATURED_PAPER_DETAIL.id)
  const [open, setOpen] = React.useState(true)
  const [broken, setBroken] = React.useState(false)
  const [listNote, setListNote] = React.useState("")
  const active = papers.find((item) => item.id === activeId) ?? null

  const patch = React.useCallback(
    (recipe: (paper: PaperDetailData) => PaperDetailData) => {
      setPapers((current) => current.map((item) => (item.id === activeId ? recipe(item) : item)))
    },
    [activeId],
  )

  const openRow = (id: string) => {
    setActiveId(id)
    setBroken(id === "paper-failed")
    setOpen(true)
    setListNote("")
  }

  return (
    <div className="relative flex h-[720px] flex-col overflow-hidden rounded-xl border bg-background">
      <div className="shrink-0 border-b px-4 py-3">
        <p className="text-sm font-medium">论文列表</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          点击打开右侧详情。点抽屉外或按 Esc 收起。指针在左侧时，滚轮仍滚动这份列表。
        </p>
        {listNote !== "" ? (
          <p role="status" className="pt-1 text-xs text-muted-foreground">
            {listNote}
          </p>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ul>
          {papers.map((item) => {
            const selected = item.id === activeId && open
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full flex-col gap-1 border-b px-4 py-3 text-left hover:bg-muted",
                    selected && "bg-accent",
                  )}
                  onClick={() => openRow(item.id)}
                >
                  <span className="text-sm break-words">{item.title}</span>
                  <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">{item.id}</span>
                    <span className="tabular-nums">{item.year === "" ? "无年份" : item.year}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <PaperDetailDrawer
        open={open}
        onOpenChange={setOpen}
        paper={broken ? null : active}
        error={broken ? "文献库没有返回这条记录。" : ""}
        onRetry={() => setBroken(false)}
        onOpenPaper={(id) => {
          if (!papers.some((item) => item.id === id)) {
            setListNote("这篇引用不在当前列表里。")
            return
          }
          openRow(id)
        }}
        onOpenAttachment={(attachment) => setListNote(`预览里只记录打开请求：${attachment.name}`)}
        onImportCitations={(items) => `预览不写入文献库，已记录 ${items.length} 条。`}
        onTitleChange={(title) => {
          patch((paper) => ({ ...paper, title }))
        }}
        onCreatorsChange={(names) => {
          patch((paper) => ({ ...paper, creators: names }))
        }}
        onAbstractChange={(abstract) => {
          patch((paper) => ({ ...paper, abstract }))
        }}
        onFieldChange={(key, value) => {
          patch((paper) => ({
            ...paper,
            fields: paper.fields.map((field) => (field.key === key ? { ...field, value } : field)),
            journal: key === "publication" ? { ...paper.journal, name: value } : paper.journal,
          }))
        }}
        onSaveNote={(note: PaperNote) => {
          patch((paper) => ({
            ...paper,
            notes: paper.notes.some((item) => item.id === note.id)
              ? paper.notes.map((item) => (item.id === note.id ? note : item))
              : [note, ...paper.notes],
          }))
        }}
        onDeleteNote={(id) => {
          patch((paper) => ({ ...paper, notes: paper.notes.filter((item) => item.id !== id) }))
        }}
        onAddTag={(labels) => {
          patch((paper) => ({
            ...paper,
            tags: [
              ...paper.tags,
              ...labels
                .filter((label) => !paper.tags.some((tag) => tag.id === label))
                .map((label) => ({ id: label, label })),
            ],
          }))
        }}
        onRemoveTag={(id) => {
          patch((paper) => ({ ...paper, tags: paper.tags.filter((tag) => tag.id !== id) }))
        }}
        onAddRelated={(id) => {
          const found = papers.find((item) => item.id === id)
          if (found === undefined) return "没有这个条目"
          if (found.id === activeId) return "不能把论文关联到自己"
          patch((paper) =>
            paper.related.some((item) => item.id === id)
              ? paper
              : {
                  ...paper,
                  related: [...paper.related, { id: found.id, title: found.title, year: found.year }],
                },
          )
        }}
        onRemoveRelated={(id) => {
          patch((paper) => ({ ...paper, related: paper.related.filter((item) => item.id !== id) }))
        }}
        onAttachLocal={(path) => {
          if (!/\.pdf$/i.test(path)) return "请填写 PDF 文件的完整路径"
          const name = path.split(/[\\/]/).pop() || path
          const attachment: PaperAttachment = {
            id: `file-${name}`,
            name,
            mime: "application/pdf",
            sizeLabel: "",
            kind: "pdf",
            openable: true,
            reason: "",
          }
          patch((paper) => ({
            ...paper,
            hasPdf: true,
            attachments: paper.attachments.some((item) => item.name === name)
              ? paper.attachments
              : [attachment, ...paper.attachments],
          }))
        }}
      />
    </div>
  )
}
