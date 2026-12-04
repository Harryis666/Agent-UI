"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";
import { cn } from "@/registry/lib/utils";
import { Badge } from "@/registry/ui/badge";
import { useCountUp } from "@/registry/hooks/use-count-up";
import {
  TOKENS_SERIES,
} from "@/registry/blocks/agent-ui/ai-profile/ai-profile-data";

import { useId, useMemo, useState } from "react";
import { Area, Bar, ComposedChart, Line, ResponsiveContainer, Tooltip } from "recharts";
import { MotionConfig, motion, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** 日索引 → "Jun 20" 形式；序列默认 Jun 14 → Jul 13。 */
function dateLabelFor(day: number) {
  const d = new Date(Date.UTC(2026, 5, 14 + day));
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

const TOTAL_TOKENS = 667.7;

/** 悬浮点标记：零用量日走灰色，其余走主题 chart token。 */
function PulsingDot(props: { cx?: number; cy?: number; payload?: { value?: number } }) {
  const localize = useTemplateCopy();
  const reducedMotion = useReducedMotion();
  const { cx: x, cy: y, payload } = props;
  if (x == null || y == null) return null;
  const color = payload?.value === 0 ? "var(--muted-foreground)" : "var(--chart-2)";
  return localize((
    <g>
      {!reducedMotion ? (
        <circle cx={x} cy={y} r={5} fill={color} opacity={0.3}>
          <animate attributeName="r" values="5;13" dur="1.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.35;0" dur="1.4s" repeatCount="indefinite" />
        </circle>
      ) : null}
      <circle
        cx={x}
        cy={y}
        r={5}
        fill={color}
        stroke="var(--secondary)"
        strokeWidth={3}
      />
    </g>
  ));
}

/** 实线段上的点跳过零值日（与虚线段共享边界点，那里只显示灰点）。 */
function SolidDot(props: { cx?: number; cy?: number; payload?: { value?: number } }) {
  const localize = useTemplateCopy();
  if (props.payload?.value === 0) return null;
  return localize(<PulsingDot {...props} />);
}

/**
 * 把序列切成实线/虚线交替段：虚线只画零值平台，实线覆盖其间（含两侧边界零
 * 点，使下降与回升仍然可见）。
 */
function buildSegments(series: { value: number }[]) {
  const segments: { key: string; dashed: boolean; from: number; to: number }[] = [];
  let i = 0;
  while (i < series.length) {
    const zero = series[i].value === 0;
    let end = i;
    while (end + 1 < series.length && (series[end + 1].value === 0) === zero) end++;
    if (zero) {
      segments.push({ key: `idle-${i}`, dashed: true, from: i, to: end });
    } else {
      segments.push({
        key: `run-${i}`,
        dashed: false,
        from: Math.max(0, i - 1),
        to: Math.min(series.length - 1, end + 1),
      });
    }
    i = end + 1;
  }

  const data = series.map((point, index) => {
    const row: Record<string, number | null> & { value: number } = { ...point };
    for (const seg of segments) {
      row[seg.key] = index >= seg.from && index <= seg.to ? point.value : null;
    }
    return row;
  });

  return { segments, data };
}

export type TokenPoint = { value: number; label?: string };

export interface TokensChartCardProps {
  title?: string;
  className?: string;
  series?: TokenPoint[];
  total?: number;
  change?: string;
  variant?: "area" | "bar";
  startLabel?: string;
  endLabel?: string;
  plotHeight?: number;
  labelForDay?: (day: number) => string;
}

/**
 * Token 趋势图：主题 chart token 折线 + 渐变面积；零用量区间用灰色虚线。
 * 悬浮时标题与数字随当日值滚动，空序列有占位，所有动效尊重 reduced-motion。
 */
export function TokensChartCard({
  title = "Tokens",
  className,
  series = TOKENS_SERIES,
  total = TOTAL_TOKENS,
  change = "+9.4%",
  variant = "area",
  startLabel = "Jun 14",
  endLabel = "Today",
  plotHeight = 200,
  labelForDay = dateLabelFor,
}: TokensChartCardProps) {
  const localize = useTemplateCopy();
  const reducedMotion = useReducedMotion();
  const gradientId = useId();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const { segments, data } = useMemo(() => buildSegments(series), [series]);

  const hovering = activeIndex !== null && activeIndex < series.length;
  const targetValue = hovering ? series[activeIndex].value : total;
  const label = hovering
    ? (series[activeIndex].label ?? labelForDay(activeIndex))
    : title;
  // 按十分位滚动，让小数点后的 ".7" 也参与动画
  const display = useCountUp(Math.round(targetValue * 10)) / 10;

  return localize((
    <MotionConfig reducedMotion="user">
      <section
        data-slot="tokens-chart-card"
        className={cn(
          "flex w-full flex-col rounded-2xl border border-border bg-secondary py-3",
          className,
        )}
      >
        <div className="relative z-10 -mb-8 flex w-full px-4 pt-1">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="truncate text-sm whitespace-nowrap text-muted-foreground">{label}</p>
            <div className="flex min-w-0 items-center gap-2">
              <motion.p
                key={String(activeIndex)}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2, ease: EASE }}
                className="truncate text-xl font-medium whitespace-nowrap text-foreground tabular-nums"
              >
                {display.toFixed(1)}M tokens
              </motion.p>
              {change ? (
                <Badge variant="secondary" className="bg-primary/15 text-primary">
                  {change}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        {series.length === 0 ? (
          <div
            data-slot="tokens-chart-empty"
            className="flex w-full items-center justify-center text-sm text-muted-foreground"
            style={{ height: plotHeight }}
          >
            No token data
          </div>
        ) : (
          <motion.div
            data-slot="tokens-chart-plot"
            className="w-full"
            style={{
              height: plotHeight,
              clipPath: reducedMotion ? undefined : "inset(0 0 0 0)",
            }}
            initial={reducedMotion ? false : { clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            transition={{ duration: reducedMotion ? 0 : 0.7, ease: EASE }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data}
                margin={{ top: 27, right: 0, bottom: 2, left: 0 }}
                onMouseMove={(state) => {
                  const index = Number(state?.activeTooltipIndex);
                  if (state?.isTooltipActive && Number.isInteger(index)) {
                    setActiveIndex(index);
                  } else {
                    setActiveIndex(null);
                  }
                }}
                onMouseLeave={() => setActiveIndex(null)}
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Tooltip
                  content={() => null}
                  cursor={{
                    stroke: "var(--muted-foreground)",
                    strokeWidth: 1,
                    strokeDasharray: "4 4",
                  }}
                />
                {variant === "bar" ? (
                  <Bar
                    dataKey="value"
                    fill="var(--chart-1)"
                    activeBar={{ fill: "var(--chart-2)" }}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={16}
                    isAnimationActive={false}
                  />
                ) : (
                  <Area
                    type="linear"
                    dataKey="value"
                    stroke="none"
                    fill={`url(#${gradientId})`}
                    isAnimationActive={false}
                  />
                )}
                {variant === "area" && segments.map((seg) => (
                  <Line
                    key={seg.key}
                    type="linear"
                    dataKey={seg.key}
                    stroke={seg.dashed ? "var(--muted-foreground)" : "var(--chart-2)"}
                    strokeWidth={2}
                    strokeDasharray={seg.dashed ? "5 5" : undefined}
                    dot={false}
                    activeDot={seg.dashed ? <PulsingDot /> : <SolidDot />}
                    isAnimationActive={false}
                  />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        <div className="mt-2 flex w-full items-start justify-between px-4 text-[11px] leading-[15px] font-medium tracking-[0.2px] whitespace-nowrap text-muted-foreground">
          <p className="truncate">{startLabel}</p>
          <p className="truncate">{endLabel}</p>
        </div>
      </section>
    </MotionConfig>
  ));
}
