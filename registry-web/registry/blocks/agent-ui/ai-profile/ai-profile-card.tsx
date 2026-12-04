"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";
import { cn } from "@/registry/lib/utils";
import { Badge } from "@/registry/ui/badge";
import { Button } from "@/registry/ui/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control";
import { useCountUp } from "@/registry/hooks/use-count-up";
import {
  ContributionsGrid,
} from "@/registry/blocks/agent-ui/ai-profile/contributions-card";
import {
  AI_PROFILE,
  AI_PROFILE_CONTRIBUTION_COLUMNS,
  AI_PROFILE_STATS,
} from "@/registry/blocks/agent-ui/ai-profile/ai-profile-data";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Pencil, Share2 } from "lucide-react";

/** 轻量 Counter：用 Badge 承接上游 <Counter color="neutral"> 的调用形态。 */
function Counter({
  children,
  color = "neutral",
}: {
  children: ReactNode;
  color?: "neutral" | "purple";
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-5 rounded-full px-1.5 text-[10px] font-semibold tracking-wide",
        color === "purple" && "text-primary",
      )}
    >
      {children}
    </Badge>
  );
}

export interface AiProfileCardProps {
  name?: string;
  handle?: string;
  initials?: string;
  badge?: string;
  coverSrc?: string;
  stats?: { value: string; label: string }[];
  contributionsTotal?: number;
  change?: string;
  contributionColumns?: number;
  onShare?: () => void;
  onEdit?: () => void;
  className?: string;
}

/**
 * 个人资料卡片：封面 + 头像 + 分享/编辑 + 年度贡献 + 4 项统计 + 活跃热力图。
 * 所有文案与数值都来自 Props（默认值取自 ai-profile-data.ts）。
 */
export function AiProfileCard({
  name = AI_PROFILE.name,
  handle = AI_PROFILE.handle,
  initials = AI_PROFILE.initials,
  badge = AI_PROFILE.badge,
  coverSrc = AI_PROFILE.coverSrc,
  stats = AI_PROFILE_STATS,
  contributionsTotal = AI_PROFILE.contributionsTotal,
  change = AI_PROFILE.change,
  contributionColumns = AI_PROFILE_CONTRIBUTION_COLUMNS,
  onShare,
  onEdit,
  className,
}: AiProfileCardProps) {
  const localize = useTemplateCopy();
  const [period, setPeriod] = useState("weekly");

  // 首帧从 0 滚到目标值：useCountUp 以传入值为起点，故先渲染 0 再切换。
  const [target, setTarget] = useState(0);
  useEffect(() => setTarget(contributionsTotal), [contributionsTotal]);
  const contributions = useCountUp(target, 1600);

  return localize((
    <section
      data-slot="ai-profile-card"
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-border bg-background",
        className,
      )}
    >
      {/* 封面：未提供图片时用主题 token 渐变，避免依赖不存在的静态资源 */}
      <div className="absolute inset-x-0 top-0 h-[165px] overflow-hidden rounded-t-2xl">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverSrc} alt="" className="size-full object-cover object-[50%_45%]" />
        ) : (
          <div
            aria-hidden
            className="size-full"
            style={{
              background:
                "linear-gradient(135deg, color-mix(in oklab, var(--chart-2) 38%, var(--background)), color-mix(in oklab, var(--chart-1) 18%, var(--background)))",
            }}
          />
        )}
      </div>

      <div className="relative flex w-full flex-col gap-[15px] px-4 pt-[124px] pb-4">
        <span
          aria-hidden
          className="flex size-20 items-center justify-center rounded-full border border-border bg-muted text-3xl font-medium text-muted-foreground"
        >
          {initials.slice(0, 2)}
        </span>

        <div className="relative flex w-full items-start gap-[15px]">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate text-xl font-medium text-foreground">{name}</p>
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="truncate text-sm font-medium text-muted-foreground">{handle}</p>
              {badge ? <Counter color="neutral">{badge}</Counter> : null}
            </div>
          </div>
          <div className="absolute -top-[34px] end-1 flex items-center justify-end gap-2.5">
            <Button variant="secondary" size="sm" onClick={onShare} className="cursor-pointer">
              <Share2 size={16} aria-hidden />
              Share
            </Button>
            <Button variant="secondary" size="sm" onClick={onEdit} className="cursor-pointer">
              <Pencil size={16} aria-hidden />
              Edit
            </Button>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <p className="truncate text-sm text-muted-foreground">Contributions this year</p>
            <div className="flex min-w-0 items-center gap-2">
              <p className="truncate text-2xl font-medium whitespace-nowrap text-foreground tabular-nums">
                ${contributions.toLocaleString("en-US")}
              </p>
              {change ? (
                <Badge variant="secondary" className="bg-primary/15 text-primary">
                  {change}
                </Badge>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-stretch">
            {stats.length === 0 ? (
              <p className="col-span-2 py-3 text-sm text-muted-foreground">No stats yet</p>
            ) : (
              stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex min-w-0 flex-col items-start rounded-lg bg-secondary p-2.5 sm:flex-1"
                >
                  <p className="w-full truncate text-sm font-medium text-foreground">{stat.value}</p>
                  <p className="w-full truncate text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))
            )}
          </div>

          <div className="flex w-full items-center justify-between gap-2 pt-1.5 ps-0.5">
            <p className="truncate text-xs text-muted-foreground">Activity</p>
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

          <div className="flex w-full overflow-x-auto sm:overflow-visible">
            <ContributionsGrid
              key={period}
              columns={contributionColumns}
              animateIn
              className="w-max sm:w-full"
            />
          </div>
        </div>
      </div>
    </section>
  ));
}
