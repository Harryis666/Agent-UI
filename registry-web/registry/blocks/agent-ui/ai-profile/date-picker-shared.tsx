"use client";

import { useEffect, useState, useContext } from "react";
import {
  Button as RACButton,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarStateContext,
  RangeCalendarStateContext,
  useLocale,
} from "react-aria-components";
import type { CalendarCellRenderProps } from "react-aria-components";
import {
  CalendarDate,
  endOfWeek,
  getLocalTimeZone,
  isSameDay,
  startOfWeek,
} from "@internationalized/date";
import { cn } from "@/registry/lib/utils";

/**
 * 日期选择器家族的共享积木。原模板中 DateRangePicker / DatePicker 共用同一套
 * 月份面板、日期格与日期 chip，这里保留全部导出形态，但把 BoardUI 私有样式
 * 类全部替换为 shadcn 语义 token。
 */

/** 月份导航箭头（16×16，2px 圆头描边），RTL 下自动镜像。 */
export function ChevronLeft16({ className }: { className?: string }) {
  return (
    <svg
      data-slot="chevron-left"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      className={cn("rtl:rotate-180", className)}
      aria-hidden
    >
      <path
        d="M9 4L5.70711 7.29289C5.31658 7.68342 5.31658 8.31658 5.70711 8.70711L9 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChevronRight16({ className }: { className?: string }) {
  return (
    <svg
      data-slot="chevron-right"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      className={cn("rtl:rotate-180", className)}
      aria-hidden
    >
      <path
        d="M7 4L10.2929 7.29289C10.6834 7.68342 10.6834 8.31658 10.2929 8.70711L7 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function formatTriggerDate(date: CalendarDate, locale?: string) {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date.toDate(getLocalTimeZone()));
}

export function formatChipDate(date: CalendarDate) {
  return `${String(date.day).padStart(2, "0")}/${String(date.month).padStart(2, "0")}/${date.year}`;
}

/** 解析 chip 的 DD/MM/YYYY 文本；非法日期返回 null。 */
export function parseChipDate(text: string): CalendarDate | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return new CalendarDate(year, month, day);
}

export function DayCell(props: CalendarCellRenderProps & { isRange: boolean; showToday?: boolean }) {
  const { locale } = useLocale();
  const {
    date,
    formattedDate,
    isSelected,
    isSelectionStart,
    isSelectionEnd,
    isHovered,
    isFocusVisible,
    isDisabled,
    isUnavailable,
    isToday,
    isOutsideMonth,
    isRange,
    showToday = false,
  } = props;

  if (isOutsideMonth) {
    return <div data-slot="day-cell-outside" className="size-8" />;
  }

  const isWeekStart = isSameDay(date, startOfWeek(date, locale));
  const isWeekEnd = isSameDay(date, endOfWeek(date, locale));
  const isSingleDay = isRange ? isSelectionStart && isSelectionEnd : isSelected;
  const isEdge = isRange ? isSelectionStart || isSelectionEnd : isSelected;
  const extendStart = isRange && isSelected && !isSelectionStart && !isWeekStart;
  const extendEnd = isRange && isSelected && !isSelectionEnd && !isWeekEnd;

  return (
    <div data-slot="day-cell" className="relative size-8">
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 bg-primary/15 transition-[opacity,border-radius] duration-100 ease-out motion-reduce:transition-none",
          isSelectionStart ? "start-1/2" : extendStart ? "-start-1.5" : "start-0",
          isSelectionEnd ? "end-1/2" : extendEnd ? "-end-1.5" : "end-0",
          !isSelectionStart && isWeekStart && "rounded-s-lg",
          !isSelectionEnd && isWeekEnd && "rounded-e-lg",
          isSelected && !isSingleDay ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        className={cn(
          "relative flex size-8 items-center justify-center rounded-lg outline-none",
          !isSelected && isHovered && "bg-muted",
          "transition-colors duration-100 ease-out motion-reduce:transition-none",
          isFocusVisible && "ring-2 ring-inset ring-ring",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 bg-primary transition-[opacity,border-radius] duration-100 ease-out motion-reduce:transition-none",
            isSingleDay && "rounded-lg",
            isSelectionStart && !isSingleDay && "rounded-s-lg",
            isSelectionEnd && !isSingleDay && "rounded-e-lg",
            isEdge ? "opacity-100" : "opacity-0",
          )}
        />
        <span
          className={cn(
            "relative text-sm",
            isEdge ? "text-primary-foreground" : "text-foreground",
            (isDisabled || isUnavailable) && "text-muted-foreground",
            isUnavailable && "line-through",
          )}
        >
          {formattedDate}
        </span>
        {showToday && isToday ? (
          <span
            aria-hidden
            className={cn(
              "absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full",
              isEdge ? "bg-primary-foreground" : "bg-primary",
            )}
          />
        ) : null}
      </div>
    </div>
  );
}

export function MonthPanel({
  offset,
  showPrev,
  showNext,
  bare = false,
  hideHeader = false,
  showToday = false,
  className,
}: {
  offset: number;
  showPrev?: boolean;
  showNext?: boolean;
  bare?: boolean;
  hideHeader?: boolean;
  showToday?: boolean;
  className?: string;
}) {
  const { locale } = useLocale();
  const rangeState = useContext(RangeCalendarStateContext);
  const singleState = useContext(CalendarStateContext);
  const state = rangeState ?? singleState;
  const isRange = rangeState != null;
  const panelDate = state ? state.visibleRange.start.add({ months: offset }) : null;
  const title = panelDate
    ? new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(
        panelDate.toDate(getLocalTimeZone()),
      )
    : "";
  const latinWeekdays = /^\p{Script=Latin}/u.test(
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(2024, 0, 7)),
  );

  return (
    <div
      data-slot="month-panel"
      className={cn(
        bare
          ? "w-[296px] shrink-0"
          : "w-[326px] shrink-0 rounded-2xl border border-border bg-background p-[15px] shadow-sm",
        className,
      )}
    >
      <div className="flex flex-col gap-5">
        {!hideHeader && (
          <div className="flex items-center justify-between">
            {showPrev ? (
              <RACButton
                slot="previous"
                className="flex size-4 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
              >
                <ChevronLeft16 />
              </RACButton>
            ) : (
              <span className="size-4" aria-hidden />
            )}
            <span className="flex-1 text-center text-sm font-medium text-foreground">{title}</span>
            {showNext ? (
              <RACButton
                slot="next"
                className="flex size-4 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
              >
                <ChevronRight16 />
              </RACButton>
            ) : (
              <span className="size-4" aria-hidden />
            )}
          </div>
        )}
        <CalendarGrid
          offset={{ months: offset }}
          weekdayStyle={latinWeekdays ? "short" : "narrow"}
          className="-m-3 self-start border-separate outline-none"
          style={{ borderSpacing: "12px 12px" }}
        >
          <CalendarGridHeader>
            {(day) => (
              <CalendarHeaderCell className="size-6 pb-0 text-center text-sm text-muted-foreground">
                {latinWeekdays ? day.slice(0, 2) : day}
              </CalendarHeaderCell>
            )}
          </CalendarGridHeader>
          <CalendarGridBody>
            {(date) => (
              <CalendarCell date={date} className="p-0 outline-none">
                {(cellProps) => <DayCell {...cellProps} isRange={isRange} showToday={showToday} />}
              </CalendarCell>
            )}
          </CalendarGridBody>
        </CalendarGrid>
      </div>
    </div>
  );
}

/** 可编辑的 DD/MM/YYYY 日期 chip：输入时保留草稿，失焦或回车时提交。 */
export function DateChipInput({
  date,
  label,
  onCommit,
}: {
  date: CalendarDate;
  label: string;
  onCommit: (date: CalendarDate) => void;
}) {
  const formatted = formatChipDate(date);
  const [text, setText] = useState(formatted);

  useEffect(() => {
    setText(formatted);
  }, [formatted]);

  const commit = () => {
    const parsed = parseChipDate(text);
    if (parsed) onCommit(parsed);
    else setText(formatted);
  };

  return (
    <input
      data-slot="date-chip-input"
      type="text"
      dir="ltr"
      inputMode="numeric"
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setText(formatted);
      }}
      aria-label={label}
      className="w-[104px] rounded-lg border border-input bg-background px-2 py-2 text-sm text-foreground shadow-sm outline-none transition-colors duration-100 ease-out focus-visible:border-ring motion-reduce:transition-none"
    />
  );
}

/** 两种 picker 共用的触发按钮外观。 */
export const triggerButtonClassName = cn(
  "inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-input bg-background p-2 shadow-sm outline-none",
  "transition-[background-color,border-color,box-shadow] duration-150 ease-out motion-reduce:transition-none",
  "hover:bg-accent hover:border-ring",
  "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-60 disabled:shadow-none",
);

/** 两种 picker 共用的弹出层外观。 */
export const popoverClassName = cn(
  "z-50 origin-top rounded-2xl border border-border bg-secondary shadow-lg",
  "transition duration-150 ease-out motion-reduce:transition-none",
  "data-[entering]:opacity-0 data-[entering]:scale-95 data-[entering]:blur-[2px]",
  "data-[exiting]:opacity-0 data-[exiting]:scale-95 data-[exiting]:blur-[2px]",
);
