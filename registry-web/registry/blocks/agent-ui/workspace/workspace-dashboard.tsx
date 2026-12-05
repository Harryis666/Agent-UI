"use client"

import * as React from "react"
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/ui/popover"

import {
  DASHBOARD_TABS,
  DEFAULT_DASHBOARD,
  type DashboardData,
  type DashboardTab,
} from "./workspace-data"

const FILLS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const

type RangeId = "3M" | "6M" | "12M"
type CardId = "kpis" | "trend" | "status" | "funnel" | "source" | "plans" | "activity"

const CARD_LABEL: Record<CardId, string> = {
  kpis: "指标",
  trend: "收款与开票",
  status: "合同状态",
  funnel: "管道漏斗",
  source: "线索来源",
  plans: "方案占比",
  activity: "最近动态",
}

const RANGES: RangeId[] = ["3M", "6M", "12M"]

function sliceSeries(data: DashboardData, range: RangeId) {
  const size = range === "3M" ? 3 : range === "6M" ? 6 : data.series.length
  return data.series.slice(-size)
}

function money(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  })
}

function tooltipStyle(): React.CSSProperties {
  return {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius)",
    color: "var(--popover-foreground)",
    fontSize: 12,
  }
}

export interface WorkspaceDashboardProps {
  data?: DashboardData
  className?: string
}

export function WorkspaceDashboard({
  data = DEFAULT_DASHBOARD,
  className,
}: WorkspaceDashboardProps) {
  const { ref, reducedMotion } = useMotionConfig<HTMLElement>()
  const [tab, setTab] = React.useState<DashboardTab>("overview")
  const [range, setRange] = React.useState<RangeId>("12M")
  const [editing, setEditing] = React.useState(false)
  const [hidden, setHidden] = React.useState<CardId[]>([])
  const [ledgerOpen, setLedgerOpen] = React.useState(false)

  const series = sliceSeries(data, range)
  const contractTotal = data.contracts.reduce((sum, item) => sum + item.value, 0)
  const sourceTotal = data.sources.reduce((sum, item) => sum + item.value, 0)
  const funnelMax = Math.max(1, ...data.funnel.map((step) => step.count))
  const planMax = Math.max(1, ...data.plans.map((plan) => plan.value))
  const visible = (id: CardId) => !hidden.includes(id)

  function toggleCard(id: CardId) {
    setHidden((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const showPipeline = tab === "overview" || tab === "pipeline"
  const showRevenue = tab === "overview" || tab === "revenue"
  const showSupport = tab === "overview" || tab === "support"
  const showRelationships = tab === "overview" || tab === "relationships"
  const anyVisible =
    (visible("kpis") && tab === "overview") ||
    (visible("trend") && showRevenue) ||
    (visible("status") && (tab === "overview" || tab === "renewals")) ||
    (visible("funnel") && showPipeline) ||
    (visible("source") && showPipeline) ||
    (visible("plans") && showRevenue) ||
    (visible("activity") && (showSupport || showRelationships))

  return (
    <section
      ref={ref}
      data-slot="workspace-dashboard"
      className={cn(
        "flex flex-col gap-4 p-4 tabular-nums @container/stage",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {DASHBOARD_TABS.map((item) => (
            <Button
              key={item.id}
              variant={tab === item.id ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={editing ? "secondary" : "outline"}
            size="sm"
            onClick={() => setEditing((value) => !value)}
          >
            {editing ? "完成编辑" : "编辑卡片"}
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button size="sm">添加卡片</Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-2">
              <p className="px-2 py-1 text-xs text-muted-foreground">
                隐藏的卡片可以放回来
              </p>
              <ul className="flex flex-col">
                {(Object.keys(CARD_LABEL) as CardId[]).map((id) => (
                  <li key={id}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleCard(id)}
                    >
                      {hidden.includes(id) ? "显示" : "隐藏"} · {CARD_LABEL[id]}
                    </Button>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {!anyVisible ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>看板上没有卡片</EmptyTitle>
            <EmptyDescription>用「添加卡片」把指标放回来。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      {tab === "overview" && visible("kpis") ? (
        <div className="grid grid-cols-1 gap-3 @xl/stage:grid-cols-2 @5xl/stage:grid-cols-4">
          {data.kpis.map((kpi) => (
            <article
              key={kpi.id}
              className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-xs text-muted-foreground">{kpi.label}</p>
                {editing ? (
                  <Button variant="ghost" size="xs" onClick={() => toggleCard("kpis")}>
                    隐藏
                  </Button>
                ) : null}
              </div>
              <p className="text-2xl font-semibold text-foreground">
                <CountUp value={kpi.value} prefix={kpi.prefix ?? ""} />
              </p>
              <p className="truncate text-xs text-muted-foreground">{kpi.note}</p>
              {kpi.alertNote ? (
                <p className="truncate text-xs text-destructive">{kpi.alertNote}</p>
              ) : null}
              <div className="h-9 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={kpi.spark.map((value, index) => ({ index, value }))}>
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="var(--chart-2)"
                      strokeWidth={1.5}
                      dot={false}
                      isAnimationActive={!reducedMotion}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {showRevenue && visible("trend") ? (
        <article className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">收款与开票</h3>
            <div className="flex items-center gap-1">
              {RANGES.map((item) => (
                <Button
                  key={item}
                  variant={range === item ? "secondary" : "ghost"}
                  size="xs"
                  onClick={() => setRange(item)}
                >
                  {item}
                </Button>
              ))}
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setLedgerOpen((value) => !value)}
              >
                流水
              </Button>
              {editing ? (
                <Button variant="ghost" size="xs" onClick={() => toggleCard("trend")}>
                  隐藏
                </Button>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-chart-2" />
              已收
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-chart-1" />
              已开票
            </span>
          </div>
          <div className="h-52 w-full min-w-0">
            {series.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>这个区间没有数据</EmptyTitle>
                  <EmptyDescription>换一个时间范围看看。</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(value: number) => `$${value}k`}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle()}
                    formatter={(value) => {
                      const amount = typeof value === "number" ? value : Number(value ?? 0)
                      return money(amount * 1000)
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="collected"
                    name="已收"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={!reducedMotion}
                  />
                  <Line
                    type="monotone"
                    dataKey="invoiced"
                    name="已开票"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={!reducedMotion}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
          {ledgerOpen ? (
            <ul className="flex flex-col divide-y divide-border text-sm">
              {data.activity.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 truncate">{item.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{item.meta}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      ) : null}

      <div className="grid grid-cols-1 gap-3 @4xl/stage:grid-cols-2">
        {(tab === "overview" || tab === "renewals") && visible("status") ? (
          <DonutCard
            title="合同状态"
            centerLabel="合同"
            centerValue={String(contractTotal)}
            slices={data.contracts}
            total={contractTotal}
            reducedMotion={reducedMotion}
            editing={editing}
            onHide={() => toggleCard("status")}
            valueLabel={(value, total) =>
              `${value} · ${total === 0 ? "0%" : Math.round((value / total) * 100) + "%"}`
            }
          />
        ) : null}
        {showPipeline && visible("source") ? (
          <DonutCard
            title="线索来源"
            centerLabel="进行中"
            centerValue={money(sourceTotal * 1000).replace(".00", "")}
            slices={data.sources}
            total={sourceTotal}
            reducedMotion={reducedMotion}
            editing={editing}
            onHide={() => toggleCard("source")}
            valueLabel={(value, total) =>
              `${money(value * 1000)} · ${total === 0 ? "0%" : Math.round((value / total) * 100) + "%"}`
            }
          />
        ) : null}
        {showPipeline && visible("funnel") ? (
          <article className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">管道漏斗</h3>
              {editing ? (
                <Button variant="ghost" size="xs" onClick={() => toggleCard("funnel")}>
                  隐藏
                </Button>
              ) : null}
            </div>
            <ul className="flex flex-col gap-2">
              {data.funnel.map((step) => (
                <li key={step.label} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-2">
                  <span className="truncate text-xs text-muted-foreground">{step.label}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-chart-1"
                      style={{ width: `${Math.round((step.count / funnelMax) * 100)}%` }}
                    />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {step.count}
                    {step.carried ? ` · ${step.carried}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ) : null}
        {showRevenue && visible("plans") ? (
          <article className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">方案占比</h3>
              {editing ? (
                <Button variant="ghost" size="xs" onClick={() => toggleCard("plans")}>
                  隐藏
                </Button>
              ) : null}
            </div>
            <ul className="flex flex-col gap-2">
              {data.plans.map((plan, index) => (
                <li key={plan.label} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-2">
                  <span className="truncate text-xs text-muted-foreground">{plan.label}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.round((plan.value / planMax) * 100)}%`,
                        background: FILLS[index % FILLS.length],
                      }}
                    />
                  </span>
                  <span className="text-xs text-muted-foreground">{plan.value}%</span>
                </li>
              ))}
            </ul>
          </article>
        ) : null}
      </div>

      {(showSupport || showRelationships) && tab !== "overview" && visible("activity") ? (
        <article className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <h3 className="text-sm font-medium">
            {tab === "relationships" ? "关系变动" : "最近动态"}
          </h3>
          <ul className="flex flex-col divide-y divide-border text-sm">
            {data.activity.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate">{item.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{item.meta}</span>
              </li>
            ))}
          </ul>
        </article>
      ) : null}

      {tab === "overview" && visible("activity") ? (
        <article className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">最近动态</h3>
            {editing ? (
              <Button variant="ghost" size="xs" onClick={() => toggleCard("activity")}>
                隐藏
              </Button>
            ) : null}
          </div>
          <ul className="flex flex-col divide-y divide-border text-sm">
            {data.activity.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate">{item.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{item.meta}</span>
              </li>
            ))}
          </ul>
        </article>
      ) : null}
    </section>
  )
}

function DonutCard({
  title,
  centerLabel,
  centerValue,
  slices,
  total,
  reducedMotion,
  editing,
  onHide,
  valueLabel,
}: {
  title: string
  centerLabel: string
  centerValue: string
  slices: Array<{ label: string; value: number }>
  total: number
  reducedMotion: boolean
  editing: boolean
  onHide: () => void
  valueLabel: (value: number, total: number) => string
}) {
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        {editing ? (
          <Button variant="ghost" size="xs" onClick={onHide}>
            隐藏
          </Button>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative h-40 w-40 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="label"
                innerRadius={48}
                outerRadius={68}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={!reducedMotion}
              >
                {slices.map((slice, index) => (
                  <Cell key={slice.label} fill={FILLS[index % FILLS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={tooltipStyle()}
                formatter={(value) => {
                  const amount = typeof value === "number" ? value : Number(value ?? 0)
                  return valueLabel(amount, total)
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-semibold text-foreground">{centerValue}</span>
            <span className="text-xs text-muted-foreground">{centerLabel}</span>
          </div>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5 text-xs">
          {slices.map((slice, index) => (
            <li key={slice.label} className="flex items-center justify-between gap-3">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: FILLS[index % FILLS.length] }}
                />
                <span className="truncate">{slice.label}</span>
              </span>
              <span className="shrink-0 text-foreground">{valueLabel(slice.value, total)}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
