"use client"

import * as React from "react"

import {
  GalleryShell,
  PreviewBooth,
  SingleComponentCard,
  SingleComponentInspectorSheet,
  type CorridorView,
} from "@/app/_components/gallery-shell"
import {
  COMPOUND_BLOCK_ENTRIES,
  SINGLE_CATEGORY_LABELS,
  SINGLE_COMPONENT_ITEMS,
  tokensTypographyDemo,
  type SingleComponentCategory,
  type SingleComponentItem,
} from "@/app/_demos"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"

import { GALLERY_STATS } from "@/app/_lib/gallery-index"

const TOTAL_REGISTRY_ASSETS = GALLERY_STATS.registry.total

const CATEGORY_ORDER: Array<"all" | SingleComponentCategory> = [
  "all",
  "agent",
  "motion",
  "form-glue",
  "feedback-display",
  "nav-overlay",
]

export default function GalleryHomePage() {
  const [activeView, setActiveView] = React.useState<CorridorView>("singles")
  const [activeCategory, setActiveCategory] = React.useState<
    "all" | SingleComponentCategory
  >("all")
  const [query, setQuery] = React.useState("")
  const [inspectingItem, setInspectingItem] =
    React.useState<SingleComponentItem | null>(null)

  const q = query.trim().toLowerCase()

  // 分类计数（受搜索词联动）
  const searchedSingles = React.useMemo(() => {
    if (!q) return SINGLE_COMPONENT_ITEMS
    return SINGLE_COMPONENT_ITEMS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.registryName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    )
  }, [q])

  const visibleSingles = React.useMemo(() => {
    if (activeCategory === "all") return searchedSingles
    return searchedSingles.filter((item) => item.category === activeCategory)
  }, [searchedSingles, activeCategory])

  const categoryCounts = React.useMemo(() => {
    const counts: Record<"all" | SingleComponentCategory, number> = {
      all: searchedSingles.length,
      agent: 0,
      motion: 0,
      "form-glue": 0,
      "feedback-display": 0,
      "nav-overlay": 0,
    }
    for (const item of searchedSingles) {
      counts[item.category] += 1
    }
    return counts
  }, [searchedSingles])

  const visibleCompounds = React.useMemo(() => {
    if (!q) return COMPOUND_BLOCK_ENTRIES
    return COMPOUND_BLOCK_ENTRIES.filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.navTitle.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.keywords.toLowerCase().includes(q) ||
        (entry.registryName ?? "").toLowerCase().includes(q)
    )
  }, [q])

  const subToolbar =
    activeView === "singles" ? (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="单一组件领域筛选"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORY_ORDER.map((cat) => {
            const label =
              cat === "all" ? "全部组件" : SINGLE_CATEGORY_LABELS[cat]
            const count = categoryCounts[cat]
            const selected = activeCategory === cat
            return (
              <Button
                key={cat}
                role="tab"
                aria-selected={selected}
                variant={selected ? "secondary" : "ghost"}
                size="xs"
                onClick={() => setActiveCategory(cat)}
                className="rounded-full px-3"
              >
                <span>{label}</span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {count}
                </span>
              </Button>
            )
          })}
        </div>

        <span className="hidden text-xs text-muted-foreground xl:inline">
          卡片内组件均可直接点击交互 · 点击标题或右上角图标查看源码与 CLI 安装命令
        </span>
      </div>
    ) : activeView === "compounds" ? (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {COMPOUND_BLOCK_ENTRIES.map((entry) => (
            <Button
              key={entry.id}
              variant="ghost"
              size="xs"
              asChild
              className="rounded-full px-3 text-muted-foreground hover:text-foreground"
            >
              <a href={`#${entry.id}`}>{entry.navTitle}</a>
            </Button>
          ))}
        </div>
        <span className="hidden text-xs text-muted-foreground lg:inline">
          支持右上角切换 100% / 560px 分屏 / 375px 手机视口，验证 @container 容器自适应
        </span>
      </div>
    ) : undefined

  return (
    <>
      <GalleryShell
        activeView={activeView}
        onViewChange={setActiveView}
        singleCount={SINGLE_COMPONENT_ITEMS.length}
        compoundCount={COMPOUND_BLOCK_ENTRIES.length}
        totalRegistryCount={TOTAL_REGISTRY_ASSETS}
        searchQuery={query}
        onSearchChange={(next) => {
          setQuery(next)
          if (next.trim() && activeCategory !== "all") {
            setActiveCategory("all")
          }
        }}
        subToolbar={subToolbar}
      >
        {/* 视图 ①：单一组件走廊（一行四列卡片墙） */}
        {activeView === "singles" &&
          (visibleSingles.length === 0 ? (
            <Empty className="rounded-3xl border py-16">
              <EmptyHeader>
                <EmptyTitle>未找到匹配的单一组件</EmptyTitle>
                <EmptyDescription>
                  尝试搜索 &quot;通知&quot;、&quot;步进&quot;、&quot;trace&quot;、&quot;thinking&quot;、&quot;popover&quot; 或清空筛选条件。
                </EmptyDescription>
              </EmptyHeader>
              {visibleCompounds.length > 0 && (
                <EmptyContent>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveView("compounds")}
                  >
                    在「组合组件」中找到 {visibleCompounds.length} 个匹配项 →
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleSingles.map((item) => (
                <SingleComponentCard
                  key={item.id}
                  item={item}
                  onInspect={setInspectingItem}
                />
              ))}
            </div>
          ))}

        {/* 视图 ②：组合组件走廊（全宽多视口大展位） */}
        {activeView === "compounds" &&
          (visibleCompounds.length === 0 ? (
            <Empty className="rounded-3xl border py-16">
              <EmptyHeader>
                <EmptyTitle>未找到匹配的组合组件</EmptyTitle>
                <EmptyDescription>
                  尝试搜索 &quot;workbench&quot;、&quot;composer&quot;、&quot;审批&quot; 或切换到「单一组件」走廊。
                </EmptyDescription>
              </EmptyHeader>
              {searchedSingles.length > 0 && (
                <EmptyContent>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveView("singles")}
                  >
                    在「单一组件」中找到 {searchedSingles.length} 个匹配项 →
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <div className="flex flex-col gap-6">
              {visibleCompounds.map((entry) => (
                <PreviewBooth
                  key={entry.id}
                  id={entry.id}
                  title={entry.title}
                  registryName={entry.registryName}
                  sourceOrigin={entry.sourceOrigin}
                  sourcePath={entry.sourcePath}
                  description={entry.description}
                  usageSnippet={entry.usageSnippet}
                >
                  {entry.render()}
                </PreviewBooth>
              ))}
            </div>
          ))}

        {/* 视图 ③：L0 视觉令牌与中文混排底座 */}
        {activeView === "tokens" && (
          <PreviewBooth
            id={tokensTypographyDemo.id}
            title={tokensTypographyDemo.title}
            registryName={tokensTypographyDemo.registryName}
            sourceOrigin={tokensTypographyDemo.sourceOrigin}
            sourcePath={tokensTypographyDemo.sourcePath}
            description={tokensTypographyDemo.description}
            usageSnippet={tokensTypographyDemo.usageSnippet}
          >
            {tokensTypographyDemo.render()}
          </PreviewBooth>
        )}
      </GalleryShell>

      {/* 单一组件点击弹出的代码与 CLI 安装抽屉 */}
      <SingleComponentInspectorSheet
        item={inspectingItem}
        onClose={() => setInspectingItem(null)}
      />
    </>
  )
}
