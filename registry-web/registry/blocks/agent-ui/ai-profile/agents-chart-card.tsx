"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";
import { cn } from "@/registry/lib/utils";
import { useCountUp } from "@/registry/hooks/use-count-up";
import { WeekRangePill } from "@/registry/blocks/agent-ui/ai-profile/week-range-pill";
import {
  AGENTS_TRACK_HEIGHT,
  AGENTS_ZERO_BAR,
  agentBarsFor,
  agentCountFor,
  MONTH_NAMES,
} from "@/registry/blocks/agent-ui/ai-profile/ai-profile-data";

import { useState } from "react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";

/** 约 5px 柱高 = 1 个 agent（设计稿 158px 最高柱 = 32 agents）。 */
const agentsFor = (height: number) => (height === 0 ? 0 : Math.max(1, Math.round(height / 5)));

const EASE = [0.22, 1, 0.36, 1] as const;

export interface AgentsChartCardProps {
  /** 非受控初始月份，默认 11（December，设计稿取值）。 */
  defaultMonth?: number;
  /** 受控月份。 */
  month?: number;
  onMonthChange?: (month: number) => void;
  /** 覆盖默认的 30 天柱高数据。 */
  bars?: number[];
  /** 覆盖默认的 agent 总数。 */
  total?: number;
  startLabel?: string;
  endLabel?: string;
  className?: string;
}

/**
 * 30 天 agent 柱状图：鼠标悬停某根柱子时，标题切换为日期、数字滚动到当日
 * agent 数；离开后恢复整月总数。所有颜色均取主题 token。
 */
export function AgentsChartCard({
  defaultMonth = 11,
  month,
  onMonthChange,
  bars: barsProp,
  total,
  startLabel = "Jun 14",
  endLabel = "Today",
  className,
}: AgentsChartCardProps) {
  const localize = useTemplateCopy();
  const reducedMotion = useReducedMotion();
  const [internalMonth, setInternalMonth] = useState(defaultMonth);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeMonth = month ?? internalMonth;
  const bars = barsProp ?? agentBarsFor(activeMonth);
  const monthTotal = total ?? agentCountFor(activeMonth);

  const changeMonth = (next: number) => {
    if (month === undefined) setInternalMonth(next);
    setActiveIndex(null);
    onMonthChange?.(next);
  };

  const hovering = activeIndex !== null && activeIndex < bars.length;
  const targetValue = hovering ? agentsFor(bars[activeIndex]) : monthTotal;
  const label = hovering
    ? `${(MONTH_NAMES[activeMonth] ?? "Month").slice(0, 3)} ${activeIndex + 1}`
    : "Agents";
  const display = useCountUp(targetValue);

  return localize((
    <MotionConfig reducedMotion="user">
      <section
        data-slot="agents-chart-card"
        className={cn(
          "relative flex w-full flex-col gap-2.5 rounded-2xl border border-border bg-secondary px-2.5 py-3",
          className,
        )}
      >
        <div className="flex w-full px-1.5 pt-1">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="w-full truncate text-sm text-muted-foreground">{label}</p>
            <motion.p
              key={`${activeMonth}:${activeIndex}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, ease: EASE }}
              className="truncate text-xl font-medium whitespace-nowrap text-foreground tabular-nums"
            >
              {display} agents
            </motion.p>
          </div>
        </div>

        <WeekRangePill
          label={MONTH_NAMES[activeMonth] ?? "Month"}
          onPrev={() => changeMonth((activeMonth + 11) % 12)}
          onNext={() => changeMonth((activeMonth + 1) % 12)}
          className="absolute top-4 end-4 w-[128px]"
        />

        <div
          data-slot="agents-chart-track"
          className="flex w-full items-end gap-[7px]"
          style={{ height: AGENTS_TRACK_HEIGHT }}
          onMouseLeave={() => setActiveIndex(null)}
        >
          {bars.length === 0 ? (
            <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
              No agent activity
            </div>
          ) : (
            bars.map((height, day) => {
              const barHeight = height === 0 ? AGENTS_ZERO_BAR : height;
              const active = day === activeIndex;
              return (
                <div
                  key={`${activeMonth}:${day}`}
                  onMouseEnter={() => setActiveIndex(day)}
                  className="flex h-full min-w-0 flex-1 items-end rounded-sm"
                >
                  <motion.div
                    className="w-full rounded-sm"
                    style={{
                      height: barHeight,
                      transformOrigin: "bottom",
                      backgroundColor:
                        height === 0
                          ? active ? "var(--muted-foreground)" : "var(--muted)"
                          : active ? "var(--chart-2)" : "var(--chart-1)",
                    }}
                    initial={{ scaleY: reducedMotion ? 1 : 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.5,
                      delay: reducedMotion ? 0 : day * 0.022,
                      ease: EASE,
                    }}
                  />
                </div>
              );
            })
          )}
        </div>

        <div className="flex w-full items-start justify-between px-1.5 text-[11px] leading-[15px] font-medium tracking-[0.2px] whitespace-nowrap text-muted-foreground">
          <p className="truncate">{startLabel}</p>
          <p className="truncate">{endLabel}</p>
        </div>
      </section>
    </MotionConfig>
  ));
}
