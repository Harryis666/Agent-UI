"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";
import { cn } from "@/registry/lib/utils";
import {
  ChevronLeft16,
  ChevronRight16,
} from "@/registry/blocks/agent-ui/ai-profile/date-picker-shared";

import { useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";

const NAV_BUTTON = cn(
  "flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground outline-none",
  "transition-[background-color,opacity] duration-150 ease-out hover:bg-muted",
  "focus-visible:ring-2 focus-visible:ring-ring",
  "disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent motion-reduce:transition-none",
);

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * 切换时旧值上浮淡出、新值从下方 5px 升入；两段文字共存约 220ms，由行框裁切，
 * 读起来像计数器跳字而不是交叉淡入。reduced-motion 下直接静态替换。
 */
function AnimatedLabel({ label }: { label: string }) {
  const localize = useTemplateCopy();
  const [current, setCurrent] = useState(label);
  const [previous, setPrevious] = useState<string | null>(null);

  useEffect(() => {
    if (label !== current) {
      setPrevious(current);
      setCurrent(label);
    }
  }, [label, current]);

  useEffect(() => {
    if (previous === null) return;
    const t = setTimeout(() => setPrevious(null), 240);
    return () => clearTimeout(t);
  }, [previous]);

  return localize((
    <MotionConfig reducedMotion="user">
      <span className="relative flex-1 overflow-hidden text-center text-sm font-medium whitespace-nowrap text-foreground">
        <span className="invisible">{current}</span>
        {previous !== null && (
          <motion.span
            key={`out-${previous}`}
            aria-hidden
            className="absolute inset-0 flex items-center justify-center"
            initial={{ y: 0, opacity: 1 }}
            animate={{ y: -5, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            {previous}
          </motion.span>
        )}
        <motion.span
          key={`in-${current}`}
          className="absolute inset-0 flex items-center justify-center"
          initial={previous !== null ? { y: 5, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {current}
        </motion.span>
      </span>
    </MotionConfig>
  ));
}

export interface WeekRangePillProps {
  label: string;
  onPrev?: () => void;
  onNext?: () => void;
  /** 到范围末端时禁用箭头。 */
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  /** 覆盖默认 151px 最小宽度（例如更窄的月份切换器）。 */
  className?: string;
}

/**
 * 151×32 的月份/周切换胶囊。传入 onPrev/onNext 时箭头成为真实按钮并播放
 * 滚动数字；不传时是静态展示胶囊。
 */
export function WeekRangePill({
  label,
  onPrev,
  onNext,
  prevDisabled,
  nextDisabled,
  className,
}: WeekRangePillProps) {
  const localize = useTemplateCopy();
  const interactive = !!(onPrev || onNext);

  return localize((
    <div
      data-slot="week-range-pill"
      className={cn(
        "flex h-8 min-w-[151px] shrink-0 items-center justify-between gap-1 rounded-lg border border-input bg-background px-1 py-1 shadow-sm",
        className,
      )}
    >
      {interactive ? (
        <button type="button" aria-label="Previous" onClick={onPrev} disabled={prevDisabled} className={NAV_BUTTON}>
          <ChevronLeft16 />
        </button>
      ) : (
        <span className="flex size-4 shrink-0 items-center justify-center text-muted-foreground" aria-hidden>
          <ChevronLeft16 />
        </span>
      )}
      {interactive ? (
        <AnimatedLabel label={label} />
      ) : (
        <span className="flex-1 truncate text-center text-sm font-medium whitespace-nowrap text-foreground">
          {label}
        </span>
      )}
      {interactive ? (
        <button type="button" aria-label="Next" onClick={onNext} disabled={nextDisabled} className={NAV_BUTTON}>
          <ChevronRight16 />
        </button>
      ) : (
        <span className="flex size-4 shrink-0 items-center justify-center text-muted-foreground" aria-hidden>
          <ChevronRight16 />
        </span>
      )}
    </div>
  ));
}
