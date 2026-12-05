"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { GraphCanvas } from "@/registry/ui/graph-canvas"

import type { ResearchCanvasViewProps } from "./research-types"

function ResearchCanvasView({
  topics,
  edges,
  graphNodes,
  scope,
  activeTopicId,
  onScopeChange,
  onOpenNode,
  onStartConversation,
  className,
}: ResearchCanvasViewProps) {
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const nodes = React.useMemo(
    () =>
      scope === "global"
        ? graphNodes.filter((node) => node.kind === "topic")
        : graphNodes.filter(
            (node) => node.topicId === activeTopicId && node.kind !== "topic"
          ),
    [graphNodes, scope, activeTopicId]
  )

  const visibleEdges = React.useMemo(() => {
    if (scope === "global") return []
    const ids = new Set(nodes.map((node) => node.id))
    return edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target))
  }, [edges, nodes, scope])

  const activeTopic = topics.find((topic) => topic.id === activeTopicId)

  return (
    <div
      data-slot="research-canvas-view"
      data-scope={scope}
      className={cn("relative size-full min-h-0 overflow-hidden", className)}
    >
      <GraphCanvas
        nodes={nodes}
        edges={visibleEdges}
        scope={scope}
        onSelect={setSelectedId}
        onOpen={onOpenNode}
        emptyAction={
          <Button type="button" onClick={onStartConversation}>
            开始第一轮对话
          </Button>
        }
        {...(selectedId !== null ? { selectedId } : {})}
      />
      <div
        data-slot="research-canvas-scope"
        className="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-2"
      >
        <div
          role="group"
          aria-label="画布范围"
          className="flex items-center gap-1 rounded-lg border bg-background/80 p-1 backdrop-blur"
        >
          <Button
            type="button"
            size="sm"
            variant={scope === "global" ? "secondary" : "ghost"}
            aria-pressed={scope === "global"}
            onClick={() => onScopeChange("global")}
          >
            多课题总览
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scope === "topic" ? "secondary" : "ghost"}
            aria-pressed={scope === "topic"}
            onClick={() => onScopeChange("topic")}
          >
            单课题画布
          </Button>
        </div>
        {scope === "topic" && activeTopic ? (
          <span className="truncate rounded-lg border bg-background/80 px-2.5 py-1.5 text-sm text-muted-foreground backdrop-blur">
            {activeTopic.title}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export { ResearchCanvasView }
