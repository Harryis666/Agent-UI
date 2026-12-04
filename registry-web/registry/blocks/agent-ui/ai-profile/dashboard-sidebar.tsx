"use client";

import { useTemplateCopy } from "@/registry/lib/template-copy";
import { cn } from "@/registry/lib/utils";
import { IconButton } from "@/registry/ui/icon-button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/registry/ui/sidebar";

import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bot,
  CircleUserRound,
  LayoutDashboard,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";

/**
 * AI Profile 的导航侧栏适配层。
 *
 * 上游 Pro 模板引用了本库不存在的 dashboard-sidebar；这里用本库
 * `@/registry/ui/sidebar` 组装一个等价的轻量侧栏，保持上游的调用形态：
 *   <DashboardSidebar selected="profile" />
 *   <DashboardSidebar mobile flat selected="profile" onClose={...} />
 * 全部条目由 `groups` / `items` Props 驱动，不在渲染里写死文案。
 */

export type DashboardNavItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  href?: string;
  badge?: string;
};

export type DashboardNavGroup = {
  label?: string;
  items: DashboardNavItem[];
};

export interface DashboardSidebarProps {
  /** 当前选中项 id。 */
  selected?: string;
  /** 扁平条目（与 groups 二选一， groups 优先）。 */
  items?: DashboardNavItem[];
  /** 分组条目。 */
  groups?: DashboardNavGroup[];
  /** 移动端抽屉形态：显示关闭按钮。 */
  mobile?: boolean;
  /** 无边框/无背景的扁平形态。 */
  flat?: boolean;
  onClose?: () => void;
  onSelect?: (id: string) => void;
  brand?: { name: string; subtitle?: string };
  className?: string;
}

export const DEFAULT_NAV_GROUPS: DashboardNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "profile", label: "AI Profile", icon: CircleUserRound },
      { id: "agents", label: "Agents", icon: Bot, badge: "32" },
      { id: "activity", label: "Activity", icon: Activity },
    ],
  },
  {
    label: "Preferences",
    items: [
      { id: "settings", label: "Settings", icon: Settings2 },
    ],
  },
];

export const DEFAULT_BRAND = { name: "Agent Studio", subtitle: "Workspace" };

export function DashboardSidebar({
  selected = "profile",
  items,
  groups,
  mobile = false,
  flat = false,
  onClose,
  onSelect,
  brand = DEFAULT_BRAND,
  className,
}: DashboardSidebarProps = {}) {
  const localize = useTemplateCopy();
  const resolvedGroups: DashboardNavGroup[] = groups ?? (items ? [{ items }] : DEFAULT_NAV_GROUPS);

  return localize((
    <SidebarProvider className={cn("h-full min-h-0 w-full", className)}>
      <Sidebar
        collapsible="none"
        className={cn(
          "h-full w-[260px] border-r border-border bg-background text-foreground",
          flat && "border-r-0 bg-transparent",
        )}
      >
        <SidebarHeader className={cn("flex-row items-center gap-3 px-4 py-4", flat && "px-2")}>
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <Sparkles size={18} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold text-foreground">{brand.name}</span>
            {brand.subtitle ? (
              <span className="truncate text-xs text-muted-foreground">{brand.subtitle}</span>
            ) : null}
          </span>
          {mobile && onClose ? (
            <IconButton
              icon={<X size={16} />}
              size="small"
              aria-label="Close navigation"
              onClick={onClose}
              className="ms-auto"
            />
          ) : null}
        </SidebarHeader>

        <SidebarContent>
          {resolvedGroups.map((group, groupIndex) => (
            <SidebarGroup key={group.label ?? `group-${groupIndex}`} className="px-2">
              {group.label ? (
                <SidebarGroupLabel className="px-2 text-xs text-muted-foreground">
                  {group.label}
                </SidebarGroupLabel>
              ) : null}
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.length === 0 ? (
                    <li className="px-2 py-2 text-xs text-muted-foreground">No items</li>
                  ) : (
                    group.items.map((item) => {
                      const Icon = item.icon ?? CircleUserRound;
                      const active = selected === item.id;
                      return (
                        <SidebarMenuItem key={item.id}>
                          <SidebarMenuButton
                            isActive={active}
                            tooltip={item.label}
                            onClick={() => onSelect?.(item.id)}
                            className="cursor-pointer"
                          >
                            <Icon size={16} aria-hidden />
                            <span className="truncate">{item.label}</span>
                          </SidebarMenuButton>
                          {item.badge ? (
                            <SidebarMenuBadge className="tabular-nums">{item.badge}</SidebarMenuBadge>
                          ) : null}
                        </SidebarMenuItem>
                      );
                    })
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter className="border-t border-border px-4 py-3">
          <span className="truncate text-xs text-muted-foreground">
            {brand.name} · AI workspace
          </span>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  ));
}

export default DashboardSidebar;
