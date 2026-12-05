"use client"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import type {
  ResearchLibraryProps,
  ResearchMaterial,
  ResearchRetrieval,
} from "./research-types"

function materialKindLabel(kind: ResearchMaterial["kind"]): string {
  switch (kind) {
    case "figure":
      return "图"
    case "table":
      return "表"
    case "method":
      return "方法"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function retrievalModeLabel(mode: ResearchRetrieval["mode"]): string {
  switch (mode) {
    case "keyword":
      return "关键词检索"
    case "semantic":
      return "语义检索"
    case "image":
      return "图像检索"
    default: {
      const unreachable: never = mode
      return unreachable
    }
  }
}

export function ResearchLibrary({
  materials,
  retrieval,
  onOpenMaterial,
  className,
}: ResearchLibraryProps) {
  return (
    <div
      data-slot="research-library"
      className={cn(
        "@container/library flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background text-foreground",
        className
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-2 border-b px-4 py-2">
        <h2 className="truncate text-sm font-medium">素材走廊</h2>
        <span className="shrink-0 text-xs text-muted-foreground">
          {retrievalModeLabel(retrieval.mode)}
        </span>
      </div>

      {retrieval.degraded ? (
        <div
          role="status"
          data-slot="research-library-degraded"
          className="border-b bg-muted px-4 py-2 text-xs/relaxed text-muted-foreground"
        >
          {retrieval.reason ?? "检索已降级，当前结果可能不完整"}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {materials.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>还没有素材</EmptyTitle>
              <EmptyDescription>
                收藏的图、表和方法摘要会出现在这里。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul
            data-slot="research-library-wall"
            className="columns-1 gap-3 @md/library:columns-2 @3xl/library:columns-3"
          >
            {materials.map((material) => (
              <li key={material.id} className="mb-3 break-inside-avoid">
                <button
                  type="button"
                  data-slot="research-library-card"
                  data-kind={material.kind}
                  onClick={() => onOpenMaterial(material.id)}
                  className="flex w-full min-w-0 flex-col gap-2 rounded-lg border bg-card p-3 text-left text-card-foreground shadow-xs transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      data-slot="research-library-kind"
                      className="inline-flex shrink-0 items-center rounded-sm bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground"
                    >
                      {materialKindLabel(material.kind)}
                    </span>
                    <span
                      title={material.title}
                      className="min-w-0 flex-1 truncate text-sm font-medium"
                    >
                      {material.title}
                    </span>
                  </span>
                  <span className="line-clamp-4 text-xs/relaxed break-words text-muted-foreground">
                    {material.caption}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
