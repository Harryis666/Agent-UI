"use client";

import type { ReactNode } from "react";
import { cn } from "@/registry/lib/utils";

/**
 * 图表卡片的轻量共享资产（registry:ui）。为 block 层提供图表取色与卡片外壳，
 * 使 blocks 无需互相依赖即可复用同一套 token 化配色。
 */

export type ChartTone = { color: string; activeColor: string };

/** 仅使用主题 chart-1..5 token，亮暗主题自动切换。 */
const TONE_ORDER = [1, 2, 3, 4, 5] as const;

export const CHART_TONES: ChartTone[] = TONE_ORDER.map((n) => ({
  color: `var(--chart-${n})`,
  activeColor: `var(--chart-${n})`,
}));

/** 显式颜色优先，否则按索引循环图表 token。 */
export function resolveTone(index: number, color?: string, activeColor?: string): ChartTone {
  if (color) {
    return {
      color,
      activeColor: activeColor ?? `color-mix(in oklab, ${color} 82%, var(--foreground))`,
    };
  }
  return (
    CHART_TONES[((index % CHART_TONES.length) + CHART_TONES.length) % CHART_TONES.length] ?? {
      color: "var(--chart-1)",
      activeColor: "var(--chart-1)",
    }
  );
}

export function ChartCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      data-slot="chart-card"
      className={cn(
        "flex h-full w-full min-w-0 flex-col gap-4 rounded-lg bg-secondary p-4",
        className,
      )}
    >
      {children}
    </section>
  );
}
