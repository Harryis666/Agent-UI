"use client"

import {
  isValidElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react"
import {
  Bell,
  Download,
  Layers,
  MousePointer2,
  Palette,
  Rocket,
  Settings2,
  Type,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/registry/lib/utils"

/**
 * A vertical navigation whose active row is traced by a branching SVG line.
 *
 * Everything visual is derived from the geometry props below, so the same
 * component can be a 14px sidebar rail or a roomy 40px docs menu. Colours come
 * from theme tokens: `color`, `accentColor` and `lineColor` default to
 * `--foreground`, `--primary` and `--border`, which keeps the menu readable in
 * both light and dark themes without a single hard-coded hex value.
 *
 * The line is a SVG path animated with `stroke-dashoffset`, and sections fold
 * with a `grid-template-rows: 0fr → 1fr` transition. The floating marker is
 * positioned imperatively (offsetTop + ResizeObserver) because it must track
 * the exact head it marks while the layout is still settling — a React state
 * update here would lag a frame behind the fold animation.
 */

const PAD = 6
const MARK = 16

export type MenuIcon = ReactNode | LucideIcon

export interface MenuItem {
  label: string
  /** Leaf value; defaults to `label` when omitted. */
  value?: string
  icon?: MenuIcon
  /** When present the row becomes a collapsible group. */
  children?: MenuItem[]
}

export interface BranchedMenuProps {
  items?: MenuItem[]
  /** Section index or indices open on first render. */
  defaultOpen?: number | number[]
  defaultActive?: string
  onSelect?: (value: string, item: MenuItem) => void
  onToggle?: (index: number, isOpen: boolean) => void
  /** Text / rail colour. Defaults to the `foreground` token. */
  color?: string
  /** Active row, marker and line colour. Defaults to the `primary` token. */
  accentColor?: string
  /** Branch line colour. Defaults to the `border` token. */
  lineColor?: string
  width?: number
  rowHeight?: number
  indent?: number
  trunk?: number
  radius?: number
  lineWidth?: number
  fontSize?: number
  drawDuration?: number
  foldDuration?: number
  className?: string
  ref?: Ref<HTMLElement>
}

/** Sample data, kept as an exported constant so callers can spread or remix it. */
export const DEFAULT_ITEMS: MenuItem[] = [
  {
    label: "Getting started",
    children: [
      { value: "install", label: "Installation", icon: Download },
      { value: "quick", label: "Quick start", icon: Rocket },
      { value: "config", label: "Configuration", icon: Settings2 },
      { value: "theming", label: "Theming", icon: Palette },
    ],
  },
  {
    label: "Components",
    children: [
      { value: "buttons", label: "Buttons", icon: MousePointer2 },
      { value: "typography", label: "Typography", icon: Type },
      { value: "overlays", label: "Overlays", icon: Layers },
      { value: "toasts", label: "Toasts", icon: Bell },
    ],
  },
]

const toSet = (open: number | number[]) =>
  new Set(Array.isArray(open) ? open : open >= 0 ? [open] : [])

function isIconComponent(icon: MenuIcon): icon is LucideIcon {
  return (
    typeof icon === "function" ||
    (typeof icon === "object" && icon !== null && "$$typeof" in icon)
  )
}

/** Accepts a ready-made node or a lucide component type. */
function renderIcon(icon: MenuIcon) {
  if (isValidElement(icon)) return icon
  if (isIconComponent(icon)) {
    const Icon = icon
    return <Icon size={16} strokeWidth={1.8} aria-hidden />
  }
  return <>{icon as ReactNode}</>
}

export function BranchedMenu({
  items = DEFAULT_ITEMS,
  defaultOpen = 0,
  defaultActive = "",
  onSelect,
  onToggle,
  color = "var(--foreground)",
  accentColor = "var(--primary)",
  lineColor = "var(--border)",
  width = 240,
  rowHeight = 36,
  indent = 40,
  trunk = 14,
  radius = 10,
  lineWidth = 1.5,
  fontSize = 14,
  drawDuration = 400,
  foldDuration = 300,
  className,
  ref,
}: BranchedMenuProps) {
  const [open, setOpen] = useState(() => toSet(defaultOpen))
  const [active, setActive] = useState(() => {
    if (defaultActive) return defaultActive
    const first = items.find((it, i) => it.children && toSet(defaultOpen).has(i))
    return first?.children?.[0]?.value ?? ""
  })
  const navRef = useRef<HTMLElement | null>(null)
  // React 19 passes `ref` as a prop; merge it with the ref used by the
  // ResizeObserver so both point at the same <nav>.
  const setNavRef = useCallback(
    (node: HTMLElement | null) => {
      navRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )
  const heads = useRef<(HTMLButtonElement | null)[]>([])
  const markerRef = useRef<HTMLSpanElement>(null)
  const latest = useRef({ onSelect, onToggle })
  latest.current = { onSelect, onToggle }

  const activeSection = items.findIndex((it) =>
    it.children?.some((kid) => (kid.value ?? kid.label) === active),
  )
  const markerShown = activeSection >= 0 && open.has(activeSection)

  useLayoutEffect(() => {
    const place = (glide: boolean) => {
      const marker = markerRef.current
      const head = heads.current[activeSection]
      if (!marker) return
      const on = Boolean(markerShown && head)
      if (!glide) marker.style.transition = "none"
      if (on && head) {
        marker.style.top = `${head.offsetTop + (head.offsetHeight - MARK) / 2}px`
      }
      marker.toggleAttribute("data-on", on)
      if (!glide) {
        void marker.offsetHeight
        marker.style.transition = ""
      }
    }
    place(true)
    // The first ResizeObserver callback fires on observe; skip it so the
    // initial placement above is not immediately repeated without a glide.
    let first = true
    const ro = new ResizeObserver(() => {
      if (first) {
        first = false
        return
      }
      place(false)
    })
    if (navRef.current) ro.observe(navRef.current)
    return () => ro.disconnect()
  }, [activeSection, markerShown, items, fontSize, rowHeight])

  const select = (value: string, item: MenuItem) => {
    setActive(value)
    latest.current.onSelect?.(value, item)
  }
  const toggle = (index: number) => {
    setOpen((prev) => {
      const next = new Set(prev)
      const isOpen = !next.has(index)
      if (isOpen) next.add(index)
      else next.delete(index)
      latest.current.onToggle?.(index, isOpen)
      return next
    })
  }

  const r = Math.min(radius, rowHeight / 2 - 2)
  const endX = indent - 8
  const rowY = (k: number) => PAD + k * rowHeight + rowHeight / 2
  const branch = (k: number) =>
    `M ${trunk} ${rowY(k) - r} A ${r} ${r} 0 0 0 ${trunk + r} ${rowY(k)} H ${endX}`
  const reach = (k: number) =>
    `M ${trunk} 0 V ${rowY(k) - r} A ${r} ${r} 0 0 0 ${trunk + r} ${rowY(k)} H ${endX}`
  const length = (k: number) =>
    rowY(k) - r + (Math.PI * r) / 2 + (endX - trunk - r)

  return (
    <nav
      ref={setNavRef}
      data-slot="branched-menu"
      className={cn(
        "relative flex w-fit flex-col leading-[1.2]",
        "max-w-[min(var(--bm-w),100%)]",
        className,
      )}
      style={
        {
          fontFamily: "inherit",
          paddingLeft: `${trunk}px`,
          color: "var(--bm-ink)",
          fontSize: "var(--bm-font)",
          "--bm-w": `${width}px`,
          "--bm-ink": color,
          "--bm-accent": accentColor,
          "--bm-line": lineColor,
          "--bm-font": `${fontSize}px`,
          "--bm-row": `${rowHeight}px`,
          "--bm-indent": `${indent}px`,
          "--bm-line-w": lineWidth,
          "--bm-draw": `${drawDuration}ms`,
          "--bm-fold": `${foldDuration}ms`,
          "--bm-ease-out": "cubic-bezier(0.23, 1, 0.32, 1)",
          "--bm-muted": "color-mix(in oklab, var(--bm-ink) 55%, transparent)",
        } as CSSProperties
      }
    >
      {/* Decorative left rail: a line that fades out toward the bottom. */}
      <span
        aria-hidden
        data-slot="branched-menu-rail"
        className="pointer-events-none absolute bottom-0 left-0 top-2 w-0.5 rounded-sm"
        style={{
          background:
            "linear-gradient(to bottom, var(--bm-line) 0%, var(--bm-line) 55%, transparent 100%)",
        }}
      />
      <span
        ref={markerRef}
        aria-hidden
        data-slot="branched-menu-marker"
        className={cn(
          "absolute left-0 top-[-1px] z-[1] h-4 w-0.5 rounded-sm bg-[var(--bm-accent)] opacity-0",
          "data-[on]:opacity-100",
          "[transition:top_220ms_var(--bm-ease-out),opacity_150ms_ease]",
          "motion-reduce:[transition:opacity_150ms_ease]",
        )}
      />

      {items.map((item, i) => {
        const kids = item.children
        const isOpen = kids ? open.has(i) : false
        const leafValue = item.value ?? item.label
        const leafActive = !kids && leafValue === active
        const bodyH = kids ? PAD * 2 + kids.length * rowHeight : 0
        return (
          <div
            key={item.value ?? item.label}
            data-slot="branched-menu-section"
            data-open={isOpen ? "" : undefined}
            className="flex flex-col"
          >
            <button
              ref={(el) => {
                heads.current[i] = el
              }}
              type="button"
              data-slot="branched-menu-head"
              aria-expanded={kids ? isOpen : undefined}
              aria-current={leafActive ? "true" : undefined}
              data-active={leafActive ? "" : undefined}
              onClick={() => (kids ? toggle(i) : select(leafValue, item))}
              className={cn(
                "m-0 block border-0 bg-transparent py-[9px] text-left outline-none",
                "transition-colors duration-200 ease-out motion-reduce:transition-none",
                "[@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--bm-ink)]",
                "[-webkit-tap-highlight-color:transparent]",
                isOpen || leafActive ? "text-[var(--bm-ink)]" : "text-[var(--bm-muted)]",
              )}
              style={{
                fontFamily: "inherit",
                lineHeight: "inherit",
                fontSize: "calc(var(--bm-font) + 1px)",
                fontWeight: 500,
              }}
            >
              {item.label}
            </button>

            {kids ? (
              <div
                data-slot="branched-menu-body"
                className={cn(
                  "grid transition-[grid-template-rows] duration-[var(--bm-fold)] ease-[var(--bm-ease-out)] motion-reduce:transition-none",
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div data-slot="branched-menu-fold" className="min-h-0 overflow-hidden">
                  <div
                    data-slot="branched-menu-tree"
                    className="relative box-border py-1.5"
                    style={{ height: bodyH }}
                  >
                    <svg
                      aria-hidden
                      data-slot="branched-menu-lines"
                      className={cn(
                        "pointer-events-none absolute left-0 top-0 overflow-visible",
                        "transition-opacity duration-200 ease-out motion-reduce:transition-none",
                        isOpen
                          ? "opacity-100 delay-100 duration-[250ms]"
                          : "opacity-0",
                      )}
                      width={indent}
                      height={bodyH}
                    >
                      <path
                        className="fill-none stroke-[var(--bm-line)]"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ strokeWidth: "var(--bm-line-w)" }}
                        d={`M ${trunk} 0 V ${rowY(kids.length - 1) - r}`}
                      />
                      {kids.map((kid, k) => (
                        <path
                          key={kid.value ?? kid.label}
                          data-slot="branched-menu-branch"
                          className="fill-none stroke-[var(--bm-line)]"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{ strokeWidth: "var(--bm-line-w)" }}
                          d={branch(k)}
                        />
                      ))}
                      {kids.map((kid, k) => (
                        <path
                          key={kid.value ?? kid.label}
                          data-slot="branched-menu-reach"
                          className={cn(
                            "fill-none stroke-[var(--bm-accent)]",
                            "[transition:stroke-dashoffset_var(--bm-draw)_var(--bm-ease-out)]",
                            "motion-reduce:transition-none",
                          )}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{
                            strokeWidth: "var(--bm-line-w)",
                            strokeDasharray: length(k),
                            strokeDashoffset: (kid.value ?? kid.label) === active ? 0 : length(k),
                          }}
                          d={reach(k)}
                        />
                      ))}
                    </svg>

                    {kids.map((kid) => (
                      <button
                        key={kid.value ?? kid.label}
                        type="button"
                        data-slot="branched-menu-item"
                        aria-current={(kid.value ?? kid.label) === active ? "true" : undefined}
                        data-active={(kid.value ?? kid.label) === active ? "" : undefined}
                        tabIndex={isOpen ? 0 : -1}
                        onClick={() => select(kid.value ?? kid.label, kid)}
                        className={cn(
                          "m-0 flex w-full items-center gap-2 border-0 bg-transparent py-0 pr-0 text-left outline-none",
                          "box-border transition-colors duration-200 ease-out motion-reduce:transition-none",
                          "[@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--bm-ink)]",
                          "[-webkit-tap-highlight-color:transparent]",
                          "data-[active]:font-medium data-[active]:text-[var(--bm-accent)]",
                          (kid.value ?? kid.label) === active
                            ? "text-[var(--bm-accent)]"
                            : "text-[var(--bm-muted)]",
                        )}
                        style={{
                          fontFamily: "inherit",
                          lineHeight: "inherit",
                          height: "var(--bm-row)",
                          paddingLeft: "var(--bm-indent)",
                        }}
                      >
                        {kid.icon ? (
                          <span
                            aria-hidden
                            data-slot="branched-menu-icon"
                            className="inline-flex shrink-0"
                          >
                            {renderIcon(kid.icon)}
                          </span>
                        ) : null}
                        <span
                          data-slot="branched-menu-label"
                          className="min-w-0 truncate whitespace-nowrap"
                        >
                          {kid.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )
      })}
    </nav>
  )
}
