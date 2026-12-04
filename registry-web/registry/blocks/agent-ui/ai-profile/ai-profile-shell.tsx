"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";
import { cn } from "@/registry/lib/utils";
import { useDirection } from "@/registry/ui/direction";
import { IconButton } from "@/registry/ui/icon-button";
import { AgentsChartCard } from "@/registry/blocks/agent-ui/ai-profile/agents-chart-card";
import { AiProfileCard } from "@/registry/blocks/agent-ui/ai-profile/ai-profile-card";
import { TokensChartCard } from "@/registry/blocks/agent-ui/ai-profile/tokens-chart-card";
import { DashboardSidebar } from "@/registry/blocks/agent-ui/ai-profile/dashboard-sidebar";

import { useState } from "react";
import type { CSSProperties } from "react";
import { Menu } from "lucide-react";
import { MotionConfig, motion, useReducedMotion } from "motion/react";

/**
 * AI Profile 页面外壳：左侧悬浮导航（移动端抽屉），中间 680px 单列依次放置
 * 资料卡、agent 柱状图与 token 折线图。全部数据由子块 Props 提供。
 */
export interface AIProfileShellProps {
  /** 固定高度预览形态（画廊 iframe 用）。 */
  contained?: boolean;
  /** contained 形态下的预览高度。 */
  previewHeight?: string;
  className?: string;
}

export function AIProfileShell({
  contained = false,
  previewHeight = "600px",
  className,
}: AIProfileShellProps = {}) {
  const localize = useTemplateCopy();
  const direction = useDirection();
  const reducedMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);

  const duration = reducedMotion ? 0 : 0.325;
  const ease = [0.42, 0, 0.58, 1] as const;

  return localize((
    <MotionConfig reducedMotion="user">
      <div
        data-slot="ai-profile-shell"
        style={{ "--template-preview-height": previewHeight } as CSSProperties}
        className={cn(
          "relative flex w-full bg-background max-lg:overflow-hidden",
          contained && "overflow-hidden",
          contained ? "h-[var(--template-preview-height)]" : "h-dvh lg:h-auto lg:min-h-screen",
          className,
        )}
      >
        {/* 桌面侧栏（在文档流中） */}
        <div
          className={cn(
            "sticky top-3 z-10 hidden shrink-0 py-0 ps-3 lg:block",
            contained
              ? "h-[calc(var(--template-preview-height)-24px)]"
              : "h-[calc(100vh-24px)]",
          )}
        >
          <DashboardSidebar selected="profile" />
        </div>

        {/* 移动侧栏：内容揭示时留在页面下层 */}
        <div
          className={cn(
            "start-0 z-10 flex w-[272px] py-3 ps-[6px] lg:hidden",
            contained
              ? "absolute top-0 h-[var(--template-preview-height)]"
              : "fixed inset-y-0",
          )}
          aria-hidden={!mobileOpen}
        >
          <motion.div
            initial={false}
            animate={{ scale: mobileOpen ? 1 : 0.94, opacity: mobileOpen ? 1 : 0 }}
            transition={{ duration, ease }}
            className={cn(
              "h-full w-[260px] origin-left rtl:origin-right will-change-transform",
              mobileOpen ? "pointer-events-auto" : "pointer-events-none",
            )}
          >
            <DashboardSidebar
              mobile
              flat
              selected="profile"
              onClose={() => setMobileOpen(false)}
            />
          </motion.div>
        </div>

        <motion.main
          initial={false}
          animate={{
            x: mobileOpen ? (direction === "rtl" ? -272 : 272) : 0,
            borderRadius: mobileOpen ? 32 : 0,
          }}
          transition={{ duration, ease }}
          className={cn(
            "relative z-20 flex min-w-0 flex-1 justify-center overflow-x-hidden overflow-y-auto bg-background p-3 will-change-transform sm:p-6 lg:z-0 lg:!transform-none lg:!rounded-none",
            !contained && "lg:overflow-visible",
          )}
        >
          <motion.button
            type="button"
            aria-label="Close navigation"
            tabIndex={mobileOpen ? 0 : -1}
            onClick={() => setMobileOpen(false)}
            initial={false}
            animate={{ opacity: mobileOpen ? 1 : 0 }}
            transition={{ duration, ease }}
            className={cn(
              "absolute inset-0 z-50 cursor-pointer rounded-[inherit] bg-foreground/10 dark:bg-foreground/5 lg:hidden",
              mobileOpen ? "pointer-events-auto" : "pointer-events-none",
            )}
          />
          <div className="flex w-full max-w-[680px] flex-col items-center gap-4">
            <div className="relative w-full">
              <IconButton
                icon={<Menu size={20} aria-hidden />}
                size="medium"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                className="absolute top-3 start-3 z-10 rounded-full lg:hidden"
              />
              <AiProfileCard />
            </div>
            <AgentsChartCard />
            <TokensChartCard />
          </div>
        </motion.main>
      </div>
    </MotionConfig>
  ));
}

/** 兼容上游模板的原导出名。 */
export const AiProfileShell = AIProfileShell;

export default AIProfileShell;
