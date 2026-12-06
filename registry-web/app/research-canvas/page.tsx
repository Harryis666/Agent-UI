"use client"

import Link from "next/link"
import { ArrowLeftIcon, MoonIcon, SunIcon } from "lucide-react"

import { ResearchQuestionCanvas } from "@/registry/blocks/agent-ui/research-canvas/research-question-canvas"
import {
  DENSITY_PRESETS,
  THEME_PRESETS,
  useThemeConfig,
} from "@/registry/hooks/use-theme-config"
import { Button } from "@/registry/ui/button"

export default function ResearchCanvasPreviewPage() {
  const { skin, setSkin, mode, toggleMode, density, setDensity } =
    useThemeConfig()

  return (
    <div className="flex h-svh flex-col bg-background text-foreground">
      <div className="flex h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-sidebar px-4 text-xs text-sidebar-foreground">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="xs" asChild>
            <Link href="/">
              <ArrowLeftIcon aria-hidden="true" />
              返回组件走廊
            </Link>
          </Button>
          <span className="font-semibold text-foreground">
            科研科学问题演进画布 · 全屏交互评审台
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="切换主题皮肤"
            className="inline-flex items-center rounded-lg bg-muted p-0.5"
          >
            {THEME_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                role="radio"
                aria-checked={skin === preset.value}
                onClick={() => setSkin(preset.value)}
                className={
                  skin === preset.value
                    ? "cursor-pointer rounded-md bg-background px-2.5 py-1 text-xs font-medium text-foreground shadow-2xs"
                    : "cursor-pointer rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                }
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div
            role="radiogroup"
            aria-label="切换间距密度"
            className="hidden items-center rounded-lg bg-muted p-0.5 sm:inline-flex"
          >
            {DENSITY_PRESETS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={density === item.value}
                onClick={() => setDensity(item.value)}
                className={
                  density === item.value
                    ? "cursor-pointer rounded-md bg-background px-2 py-1 text-xs font-medium text-foreground shadow-2xs"
                    : "cursor-pointer rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label={mode === "dark" ? "切换浅色模式" : "切换深色模式"}
            onClick={toggleMode}
          >
            {mode === "dark" ? (
              <SunIcon aria-hidden="true" />
            ) : (
              <MoonIcon aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 p-2">
        <ResearchQuestionCanvas className="h-full" />
      </div>
    </div>
  )
}
