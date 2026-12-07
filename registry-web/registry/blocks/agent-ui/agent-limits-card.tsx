"use client"

import {
  AgentLimitsCard as LimitsCard,
  formatTokens,
  type AgentLimitsCardProps,
  type ContextGroup,
  type ContextSegment,
  type UsageLimit,
} from "@/registry/motion/surfaces/agent-limits-card"

export type { AgentLimitsCardProps, ContextGroup, ContextSegment, UsageLimit }
export { formatTokens }

export function AgentLimitsCard(props: AgentLimitsCardProps) {
  return (
    <div data-slot="block-agent-limits-card" className="contents">
      <LimitsCard {...props} />
    </div>
  )
}
