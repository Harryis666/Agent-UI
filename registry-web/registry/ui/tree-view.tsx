"use client"

import * as React from "react"
import {
  Button as AriaButton,
  Collection as TreeViewCollection,
  Tree as AriaTree,
  TreeItem as AriaTreeItem,
  TreeItemContent,
} from "react-aria-components"
import type { Key, TreeItemProps as AriaTreeItemProps, TreeProps as AriaTreeProps, TreeState } from "react-aria-components"
import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react"

import { MENU_ITEM_ACTIVE } from "@/registry/lib/menu-styles"
import { useDirection } from "@/registry/ui/direction"
import { cn } from "@/registry/lib/utils"

/**
 * Hierarchical tree. React Aria owns expansion, selection, typeahead and
 * keyboard navigation. Chevron rotation is CSS, and reduced motion drops it.
 */

type IconComponent = React.ComponentType<{
  className?: string
  "aria-hidden"?: boolean | "true" | "false"
}>

export interface TreeViewProps<T extends object> extends AriaTreeProps<T> {
  /** Medium rows are 36px; small rows are 32px. */
  size?: "sm" | "md"
  /** Draw trunks and curved branches beside nested rows. */
  showGuides?: boolean
  onKeyDownCapture?: React.KeyboardEventHandler<HTMLDivElement>
  ref?: React.Ref<HTMLDivElement>
}

export function TreeView<T extends object>({
  size = "md",
  showGuides = true,
  selectionMode = "single",
  renderEmptyState = () => "没有项目",
  className,
  onKeyDownCapture,
  ref,
  ...props
}: TreeViewProps<T>) {
  const direction = useDirection()

  return (
    <div
      className="contents"
      onKeyDownCapture={(event) => {
        onKeyDownCapture?.(event)
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.key !== (direction === "rtl" ? "ArrowLeft" : "ArrowRight")) return
        const row = event.target
        if (!(row instanceof HTMLElement) || row.getAttribute("role") !== "row" || row.getAttribute("aria-expanded") !== "true") {
          return
        }

        const level = Number(row.getAttribute("aria-level"))
        const tree = row.closest('[role="treegrid"], [role="tree"]')
        const rows = Array.from(tree?.querySelectorAll<HTMLElement>('[role="row"][data-key]') ?? []).filter(
          (item) => item.closest('[role="treegrid"], [role="tree"]') === tree
        )
        for (let index = rows.indexOf(row) + 1; index < rows.length; index += 1) {
          const child = rows[index]
          if (!child) break
          if (Number(child.getAttribute("aria-level")) <= level) break
          if (child.getAttribute("aria-disabled") !== "true") {
            event.preventDefault()
            event.stopPropagation()
            child.focus()
            return
          }
        }
      }}
    >
      <AriaTree
        {...props}
        ref={ref}
        data-slot="tree-view"
        selectionMode={selectionMode}
        data-size={size}
        data-show-guides={showGuides ? "true" : "false"}
        renderEmptyState={renderEmptyState}
        className={(state) =>
          cn(
            "group/tree-view flex w-full min-w-0 flex-col gap-0.5 rounded-xl border border-border bg-background p-2 text-foreground outline-none",
            "data-[empty]:px-4 data-[empty]:py-8 data-[empty]:text-center data-[empty]:text-sm data-[empty]:text-muted-foreground",
            "data-[focus-visible]:ring-2 data-[focus-visible]:ring-ring",
            typeof className === "function" ? className(state) : className
          )
        }
      />
    </div>
  )
}

export interface TreeViewItemProps<T extends object = object>
  extends Omit<AriaTreeItemProps<T>, "textValue" | "children" | "className" | "style"> {
  label: string
  textValue?: string
  /** Defaults to a folder for branches and a file for leaves. `null` hides it. */
  icon?: IconComponent | null
  expandedIcon?: IconComponent
  iconClassName?: string
  trailingContent?: React.ReactNode
  children?: React.ReactNode
  className?: AriaTreeItemProps<T>["className"]
  style?: AriaTreeItemProps<T>["style"]
  ref?: React.Ref<HTMLDivElement>
}

export function TreeViewItem<T extends object = object>({
  label,
  textValue = label,
  icon,
  expandedIcon,
  iconClassName,
  trailingContent,
  children,
  className,
  style,
  ref,
  ...props
}: TreeViewItemProps<T>) {
  const direction = useDirection()

  return (
    <AriaTreeItem
      {...props}
      ref={ref}
      data-slot="tree-view-item"
      textValue={textValue}
      style={(state) => ({
        ...state.defaultStyle,
        paddingInlineStart: `calc(0.5rem + ${(state.level - 1)} * 1.25rem)`,
        ...(typeof style === "function" ? style(state) : style),
      })}
      className={(state) =>
        cn(
          "relative flex min-h-9 min-w-0 cursor-pointer items-center gap-2 rounded-lg pe-2 text-sm text-foreground outline-none",
          "transition-[background-color,color,box-shadow] duration-150 motion-reduce:transition-none",
          "group-data-[size=sm]/tree-view:min-h-8 group-data-[size=sm]/tree-view:text-xs",
          (state.isHovered || state.isPressed || state.isFocusVisible || state.isSelected) &&
            !state.isDisabled &&
            MENU_ITEM_ACTIVE,
          state.isFocusVisible && "ring-2 ring-ring ring-inset",
          state.isDisabled && "cursor-default text-muted-foreground",
          typeof className === "function" ? className(state) : className
        )
      }
    >
      <TreeItemContent>
        {({ hasChildItems, isExpanded, isDisabled, level, state, id }) => {
          const Icon =
            icon === null
              ? null
              : isExpanded && expandedIcon
                ? expandedIcon
                : (icon ?? (hasChildItems ? (isExpanded ? FolderOpenIcon : FolderIcon) : FileIcon))

          return (
            <>
              <TreeGuides
                state={state}
                id={id}
                level={level}
                expanded={hasChildItems && isExpanded}
                branchWidth={hasChildItems ? 12 : 16}
                direction={direction}
              />
              <span className="flex shrink-0 items-center gap-1">
                {hasChildItems ? (
                  <AriaButton
                    slot="chevron"
                    isDisabled={isDisabled}
                    className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground data-[focus-visible]:ring-2 data-[focus-visible]:ring-ring"
                  >
                    <ChevronRightIcon
                      aria-hidden
                      className={cn(
                        "size-4 opacity-70 transition-transform duration-150 motion-reduce:transition-none",
                        isExpanded ? "rotate-90" : direction === "rtl" && "rotate-180"
                      )}
                    />
                  </AriaButton>
                ) : (
                  <span aria-hidden className={cn("h-5 shrink-0", level > 1 ? "w-2" : "w-5")} />
                )}
                {Icon ? (
                  <Icon
                    aria-hidden
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground",
                      hasChildItems && "text-foreground",
                      iconClassName
                    )}
                  />
                ) : null}
              </span>
              <span className="min-w-0 flex-1 truncate text-start">
                <bdi>{label}</bdi>
              </span>
              {trailingContent != null ? (
                <span className="ms-auto shrink-0 text-xs text-muted-foreground">{trailingContent}</span>
              ) : null}
            </>
          )
        }}
      </TreeItemContent>
      {children}
    </AriaTreeItem>
  )
}

export { TreeViewCollection }

function TreeGuides({
  state,
  id,
  level,
  expanded,
  branchWidth,
  direction,
}: {
  state: TreeState<unknown>
  id: Key
  level: number
  expanded: boolean
  branchWidth: number
  direction: "ltr" | "rtl"
}) {
  const node = state.collection.getItem(id)
  if (!node) return null

  const continuingLevels: number[] = []
  let ancestor = node.parentKey != null ? state.collection.getItem(node.parentKey) : null
  let ancestorLevel = level - 1
  while (ancestor) {
    if (ancestor.type === "item") {
      if (ancestorLevel > 1 && ancestor.nextKey != null) continuingLevels.push(ancestorLevel - 2)
      ancestorLevel -= 1
    }
    ancestor = ancestor.parentKey != null ? state.collection.getItem(ancestor.parentKey) : null
  }

  const axis = (depth: number) => `calc(1.125rem + ${depth} * 1.25rem)`

  return (
    <span
      aria-hidden
      data-tree-view-guides
      className="pointer-events-none absolute inset-0 text-border group-data-[show-guides=false]/tree-view:hidden"
    >
      {continuingLevels.map((depth) => (
        <span
          key={depth}
          data-tree-view-trunk
          className="absolute -inset-y-px w-px bg-current"
          style={{ insetInlineStart: axis(depth) }}
        />
      ))}
      {level > 1 ? (
        <span
          data-tree-view-branch
          className="absolute -inset-y-px"
          style={{ insetInlineStart: axis(level - 2), width: branchWidth }}
        >
          <span className="absolute start-0 top-0 w-px bg-current" style={{ bottom: "calc(50% + 6px)" }} />
          <svg
            width={branchWidth}
            height="7"
            viewBox={`0 0 ${branchWidth} 7`}
            fill="none"
            className={cn("absolute start-0", direction === "rtl" && "-scale-x-100")}
            style={{ top: "calc(50% - 6px)" }}
          >
            <path d={`M0.5 0 Q0.5 6 6.5 6 H${branchWidth - 0.5}`} stroke="currentColor" strokeWidth="1" />
          </svg>
          {node.nextKey != null ? (
            <span
              data-tree-view-tail
              className="absolute start-0 bottom-0 w-px bg-current"
              style={{ top: "calc(50% - 6px)" }}
            />
          ) : null}
        </span>
      ) : null}
      {expanded ? (
        <span
          data-tree-view-bridge
          className="absolute -bottom-px w-px bg-current"
          style={{ insetInlineStart: axis(level - 1), top: "calc(50% + 8px)" }}
        />
      ) : null}
    </span>
  )
}
