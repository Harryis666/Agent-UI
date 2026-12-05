"use client"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import type {
  CapabilityKind,
  CapabilityModule,
  CapabilitySlot,
  ResearchCapabilitiesProps,
} from "./research-types"

const WRITE_BACK_NOTE = "演示，尚未写回预设"

function kindLabel(kind: CapabilityKind): string {
  switch (kind) {
    case "persona":
      return "人格"
    case "skill":
      return "Skill"
    case "mcp":
      return "MCP"
    case "prompt":
      return "提示词"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function slotLabel(slot: CapabilitySlot): string {
  switch (slot) {
    case "core":
      return "核心"
    case "cabin":
      return "舱段"
    case "wing":
      return "机翼"
    case "hardpoint":
      return "挂架"
    default: {
      const unreachable: never = slot
      return unreachable
    }
  }
}

interface ModuleButtonProps {
  module: CapabilityModule
  selected: boolean
  onSelect: (moduleId: string) => void
}

function ModuleButton({ module, selected, onSelect }: ModuleButtonProps) {
  return (
    <button
      type="button"
      data-slot="research-capabilities-module"
      data-slot-kind={module.slot}
      aria-pressed={selected}
      onClick={() => onSelect(module.id)}
      className={cn(
        "flex w-full min-w-0 flex-col gap-0.5 border p-2.5 text-left shadow-xs transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none",
        module.slot === "core" ? "rounded-2xl" : "rounded-lg",
        selected
          ? "border-primary bg-primary/15 text-foreground"
          : "bg-card text-card-foreground hover:bg-accent hover:text-accent-foreground"
      )}
    >
      <span className="truncate text-xs text-muted-foreground">
        {kindLabel(module.kind)}
      </span>
      <span title={module.title} className="truncate text-sm font-medium">
        {module.title}
      </span>
    </button>
  )
}

interface SlotGroupProps {
  label: string
  modules: CapabilityModule[]
  selectedId: string | undefined
  onSelect: (moduleId: string) => void
  className?: string
}

function SlotGroup({
  label,
  modules,
  selectedId,
  onSelect,
  className,
}: SlotGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="research-capabilities-slot"
      className={cn("flex min-w-0 flex-col gap-2", className)}
    >
      <span className="truncate text-center text-xs font-medium text-muted-foreground">
        {label}
      </span>
      {modules.length === 0 ? (
        <div className="rounded-lg border border-dashed p-2.5 text-center text-xs text-muted-foreground">
          空位
        </div>
      ) : (
        modules.map((module) => (
          <ModuleButton
            key={module.id}
            module={module}
            selected={module.id === selectedId}
            onSelect={onSelect}
          />
        ))
      )}
    </div>
  )
}

export function ResearchCapabilities({
  modules,
  selectedId,
  onSelect,
  className,
}: ResearchCapabilitiesProps) {
  const bySlot = (slot: CapabilitySlot) =>
    modules.filter((module) => module.slot === slot)
  const selected = modules.find((module) => module.id === selectedId)

  return (
    <div
      data-slot="research-capabilities"
      className={cn(
        "@container/capabilities flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background text-foreground",
        className
      )}
    >
      <div className="flex min-w-0 items-center border-b px-4 py-2">
        <h2 className="truncate text-sm font-medium">科研能力图</h2>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-4">
        {modules.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>还没有能力模块</EmptyTitle>
              <EmptyDescription>
                人格、Skill 和 MCP 装配好后，会在这里拼成一张图。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex min-w-0 flex-col gap-4 @3xl/capabilities:flex-row @3xl/capabilities:items-start">
            <div
              data-slot="research-capabilities-diagram"
              className="flex min-w-0 flex-1 flex-col items-stretch"
            >
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1.2fr)_auto_minmax(0,1fr)] items-center">
                <SlotGroup
                  label={slotLabel("cabin")}
                  modules={bySlot("cabin")}
                  selectedId={selectedId}
                  onSelect={onSelect}
                />
                <span aria-hidden className="h-px w-4 bg-border" />
                <SlotGroup
                  label={slotLabel("core")}
                  modules={bySlot("core")}
                  selectedId={selectedId}
                  onSelect={onSelect}
                />
                <span aria-hidden className="h-px w-4 bg-border" />
                <SlotGroup
                  label={slotLabel("wing")}
                  modules={bySlot("wing")}
                  selectedId={selectedId}
                  onSelect={onSelect}
                />
              </div>
              <span aria-hidden className="mx-auto h-5 w-px bg-border" />
              <SlotGroup
                label={slotLabel("hardpoint")}
                modules={bySlot("hardpoint")}
                selectedId={selectedId}
                onSelect={onSelect}
                className="mx-auto w-full max-w-md"
              />
            </div>

            <aside
              data-slot="research-capabilities-detail"
              aria-live="polite"
              className="flex w-full min-w-0 flex-col gap-2 rounded-lg border bg-card p-4 text-card-foreground @3xl/capabilities:w-72 @3xl/capabilities:shrink-0"
            >
              {selected ? (
                <>
                  <span className="truncate text-xs text-muted-foreground">
                    {slotLabel(selected.slot)} · {kindLabel(selected.kind)}
                  </span>
                  <h3
                    title={selected.title}
                    className="truncate text-base font-semibold"
                  >
                    {selected.title}
                  </h3>
                  <p className="text-sm/relaxed break-words text-muted-foreground">
                    {selected.summary}
                  </p>
                  <p className="rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground">
                    {WRITE_BACK_NOTE}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  点一个模块，查看它的说明。
                </p>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
