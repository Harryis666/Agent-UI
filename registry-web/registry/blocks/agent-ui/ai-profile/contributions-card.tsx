"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";
import { cn } from "@/registry/lib/utils";
import { Badge } from "@/registry/ui/badge";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/registry/ui/tooltip";
import { resolveTone } from "@/registry/ui/chart-card";

import { useState } from "react";
import type { CSSProperties } from "react";
import { Button as AriaButton } from "react-aria-components";

/** 贡献热力图：确定性的哈希散点 + 主题 chart token 色阶 + 每格 tooltip。 */
export const ACCENTS = [
  "emerald", "green", "teal", "cyan", "blue", "indigo", "violet", "rose", "amber",
] as const;
export type Accent = (typeof ACCENTS)[number];

export const CONTRIBUTIONS_STATS = [
  { value: "9B", label: "Lifetime tokens" },
  { value: "562.7M", label: "Peak tokens" },
  { value: "12h 54m", label: "Longest task" },
  { value: "62 days", label: "Top streak" },
];

export const CONTRIBUTIONS_TOTAL = 958;
export const CONTRIBUTIONS_CHANGE = "+14.8%";

const GRID_COLUMNS = 37;
const GRID_ROWS = 7;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 把上游的 accent 家族映射到本库 chart-1..5 token。 */
const ACCENT_TONE: Record<Accent, number> = {
  emerald: 1,
  green: 1,
  teal: 2,
  cyan: 2,
  blue: 3,
  indigo: 4,
  violet: 5,
  rose: 4,
  amber: 3,
};

/** bit-mixing 哈希：避免线性种子产生肉眼可见的对角条纹。SSR 安全。 */
function hashCell(row: number, col: number) {
  let h = row * 374761393 + col * 668265263;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** 活跃度档位 0（无）→ 5（最多）。 */
function tierFor(row: number, col: number) {
  const seed = hashCell(row, col) % 20;
  if (seed < 6) return 0;
  if (seed < 11) return 1;
  if (seed < 15) return 2;
  if (seed < 18) return 3;
  if (seed < 19) return 4;
  return 5;
}

const COUNT_BANDS: [number, number][] = [
  [0, 0], [1, 4], [5, 9], [10, 15], [16, 24], [25, 40],
];

function countFor(row: number, col: number) {
  const [lo, hi] = COUNT_BANDS[tierFor(row, col)];
  if (hi === 0) return 0;
  return lo + ((hashCell(row, col) >>> 3) % (hi - lo + 1));
}

const YEAR = new Date().getFullYear();

function dateLabelFor(row: number, col: number, columns: number) {
  const cellIndex = col * GRID_ROWS + row;
  const dayOfYear = Math.round((cellIndex / (columns * GRID_ROWS - 1)) * 364);
  const d = new Date(Date.UTC(YEAR, 0, 1 + dayOfYear));
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function tooltipLabel(row: number, col: number, columns: number) {
  const count = countFor(row, col);
  const date = dateLabelFor(row, col, columns);
  if (count === 0) return `No contributions on ${date}`;
  return `${count} contribution${count === 1 ? "" : "s"} on ${date}`;
}

/** 字面量列类，保证 Tailwind 能扫描到（移动端固定 13px，sm 起弹性 1fr）。 */
const COLUMN_CLASSES: Record<number, string> = {
  22: "grid-cols-[repeat(22,minmax(0,1fr))]",
  37: "grid-cols-[repeat(37,13px)] sm:grid-cols-[repeat(37,minmax(0,1fr))]",
  38: "grid-cols-[repeat(38,13px)] sm:grid-cols-[repeat(38,minmax(0,1fr))]",
};

/** 从主题 token 派生 6 级色阶，零硬编码颜色。 */
function cellColors(accent: Accent): string[] {
  const base = resolveTone(ACCENT_TONE[accent]).color;
  return [
    "var(--muted)",
    `color-mix(in oklab, ${base} 28%, var(--muted))`,
    `color-mix(in oklab, ${base} 50%, var(--muted))`,
    `color-mix(in oklab, ${base} 72%, var(--muted))`,
    `color-mix(in oklab, ${base} 88%, var(--muted))`,
    base,
  ];
}

export interface ContributionsGridProps {
  columns?: number;
  accent?: Accent;
  /** 挂载时按散点顺序轻微弹入。 */
  animateIn?: boolean;
  className?: string;
}

export function ContributionsGrid({
  columns = GRID_COLUMNS,
  accent = "violet",
  animateIn = false,
  className,
}: ContributionsGridProps) {
  const localize = useTemplateCopy();
  const colors = cellColors(accent);

  if (columns <= 0) {
    return (
      <div
        data-slot="contributions-grid-empty"
        className={cn("py-8 text-center text-sm text-muted-foreground", className)}
      >
        No activity data
      </div>
    );
  }

  return localize((
    <TooltipProvider delayDuration={0}>
      <div
        data-slot="contributions-grid"
        className={cn(
          "grid gap-1",
          COLUMN_CLASSES[columns] ?? COLUMN_CLASSES[GRID_COLUMNS],
          className,
        )}
      >
        {Array.from({ length: GRID_ROWS }, (_, row) =>
          Array.from({ length: columns }, (_, col) => {
            const label = tooltipLabel(row, col, columns);
            const tier = tierFor(row, col);
            const pop = animateIn && tier > 0;
            const style: CSSProperties = {
              backgroundColor: colors[tier],
              animationDelay: pop ? `${(hashCell(row, col) >>> 7) % 800}ms` : undefined,
            };
            return (
              <Tooltip key={`${row}-${col}`}>
                <TooltipTrigger asChild>
                  <AriaButton
                    aria-label={label}
                    excludeFromTabOrder
                    className={cn(
                      "aspect-square w-full cursor-default rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      pop && "animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none",
                    )}
                    style={style}
                  />
                </TooltipTrigger>
                <TooltipContent side="top">{label}</TooltipContent>
              </Tooltip>
            );
          }),
        )}
      </div>
    </TooltipProvider>
  ));
}

export interface ContributionsCardProps {
  accent?: Accent;
  stats?: { value: string; label: string }[];
  total?: number;
  change?: string;
  className?: string;
}

export function ContributionsCard({
  accent = "violet",
  stats = CONTRIBUTIONS_STATS,
  total = CONTRIBUTIONS_TOTAL,
  change = CONTRIBUTIONS_CHANGE,
  className,
}: ContributionsCardProps) {
  const localize = useTemplateCopy();
  const [period, setPeriod] = useState("weekly");

  return localize((
    <section
      data-slot="contributions-card"
      className={cn(
        "flex h-auto min-w-0 flex-1 flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-secondary p-4 sm:h-[337px]",
        className,
      )}
    >
      <div className="flex w-full flex-col gap-0.5">
        <p className="w-full truncate text-sm text-muted-foreground">Contributions this year</p>
        <div className="flex w-full items-center gap-2">
          <p className="text-2xl font-medium whitespace-nowrap text-foreground tabular-nums">
            {total.toLocaleString("en-US")}
          </p>
          <Badge variant="secondary" className="bg-primary/15 text-primary">
            {change}
          </Badge>
        </div>
      </div>

      <div className="-mx-2 grid grid-cols-2 gap-2 sm:flex sm:items-stretch">
        {stats.length === 0 ? (
          <p className="col-span-2 px-2 py-3 text-sm text-muted-foreground">No stats yet</p>
        ) : (
          stats.map((stat) => (
            <div
              key={stat.label}
              className="flex min-w-0 flex-col items-start rounded-lg bg-background p-2.5 shadow-sm sm:flex-1"
            >
              <p className="w-full truncate text-sm font-medium text-foreground">{stat.value}</p>
              <p className="w-full truncate text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))
        )}
      </div>

      <div className="-mt-2 flex min-h-0 w-full flex-1 flex-col gap-1">
        <div className="flex w-full items-center justify-between gap-2">
          <p className="truncate text-sm text-muted-foreground">Activity</p>
          <SegmentedControl
            selectedKeys={[period]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) setPeriod(next);
            }}
            aria-label="Activity period"
            className="w-auto shrink-0"
          >
            <SegmentedControlItem id="weekly">Weekly</SegmentedControlItem>
            <SegmentedControlItem id="monthly">Monthly</SegmentedControlItem>
            <SegmentedControlItem id="yearly">Yearly</SegmentedControlItem>
          </SegmentedControl>
        </div>

        <div className="flex min-h-0 w-full flex-1 flex-col gap-1.5 overflow-x-auto sm:overflow-visible">
          <div className="flex w-max flex-col gap-1.5 sm:w-full">
            <ContributionsGrid columns={GRID_COLUMNS} accent={accent} />
            <div className="flex w-full justify-between text-xs text-muted-foreground">
              {MONTHS.map((month) => (
                <span key={month}>{month}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  ));
}
