import type * as React from "react"
import type { PreviewBoothProps } from "@/app/_components/gallery-shell"

export type SingleComponentCategory =
  | "agent"
  | "motion"
  | "form-glue"
  | "feedback-display"
  | "nav-overlay"

export const SINGLE_CATEGORY_LABELS: Record<SingleComponentCategory, string> = {
  agent: "智能体与对话",
  motion: "动效原语 (fx-*)",
  "form-glue": "表单与粘合剂",
  "feedback-display": "展示与状态反馈",
  "nav-overlay": "导航与浮层容器",
}

export interface SingleComponentItem {
  id: string
  /** 中文主标题，如 "通知"、"思考指示器" */
  title: string
  /** 注册表标识名，如 "alert"、"fx-agent-thinking" */
  registryName: string
  category: SingleComponentCategory
  sourceOrigin: "official-v4" | "custom-fx"
  sourcePath: string
  /** 参考图左下角的一句话精炼功能说明 */
  description: string
  keywords: string
  usageSnippet: string
  render: () => React.ReactNode
}

export interface ShowcaseEntry extends Omit<PreviewBoothProps, "children"> {
  group: string
  navTitle: string
  badge?: string
  keywords: string
  render: () => React.ReactNode
}
