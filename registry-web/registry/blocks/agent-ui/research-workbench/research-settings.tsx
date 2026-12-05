"use client"

import * as React from "react"

import { Button } from "@/registry/ui/button"

import type {
  ResearchColorMode,
  ResearchDensity,
  ResearchSettingsProps,
  ResearchSkin,
} from "./research-types"

interface Option<T extends string> {
  value: T
  label: string
  hint: string
}

const SKIN_OPTIONS: Option<ResearchSkin>[] = [
  { value: "studio", label: "Studio", hint: "高对比的旗舰工作台" },
  { value: "caffeine", label: "Caffeine", hint: "暖咖纸感，适合长文阅读" },
  { value: "mono", label: "Mono", hint: "等宽扁平，极客终端" },
]

const COLOR_MODE_OPTIONS: Option<ResearchColorMode>[] = [
  { value: "light", label: "浅色", hint: "明亮的工作台" },
  { value: "dark", label: "深色", hint: "低亮度，夜间更舒服" },
]

const DENSITY_OPTIONS: Option<ResearchDensity>[] = [
  { value: "compact", label: "紧凑", hint: "一屏放更多内容" },
  { value: "default", label: "标准", hint: "默认间距" },
  { value: "comfortable", label: "舒展", hint: "更松的留白" },
]

function OptionGroup<T extends string>({
  title,
  description,
  options,
  value,
  onChange,
}: {
  title: string
  description: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}) {
  const titleId = React.useId()
  return (
    <section
      data-slot="research-settings-group"
      className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id={titleId} className="truncate text-sm font-medium">
          {title}
        </h2>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div
        role="group"
        aria-labelledby={titleId}
        className="flex min-w-0 flex-wrap gap-2"
      >
        {options.map((option) => {
          const selected = option.value === value
          return (
            <Button
              key={option.value}
              type="button"
              variant={selected ? "default" : "outline"}
              aria-pressed={selected}
              title={option.hint}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </Button>
          )
        })}
      </div>
      <p
        className="truncate text-xs text-muted-foreground"
        aria-live="polite"
      >
        {options.find((option) => option.value === value)?.hint}
      </p>
    </section>
  )
}

function ResearchSettings({
  skin,
  colorMode,
  density,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
}: ResearchSettingsProps) {
  return (
    <section
      data-slot="research-settings"
      aria-label="设置"
      className="@container/settings flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-y-auto bg-background text-foreground"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">设置</h1>
          <p className="text-sm text-muted-foreground">
            这些选项只作用在科研工作台内部，不会改动 DSH 宿主的外观。
          </p>
        </div>
        <OptionGroup
          title="皮肤"
          description="选择工作台的整体配色风格。"
          options={SKIN_OPTIONS}
          value={skin}
          onChange={onSkinChange}
        />
        <OptionGroup
          title="明暗"
          description="在浅色与深色之间切换。"
          options={COLOR_MODE_OPTIONS}
          value={colorMode}
          onChange={onColorModeChange}
        />
        <OptionGroup
          title="密度"
          description="调整间距的疏密。"
          options={DENSITY_OPTIONS}
          value={density}
          onChange={onDensityChange}
        />
      </div>
    </section>
  )
}

export { ResearchSettings }
