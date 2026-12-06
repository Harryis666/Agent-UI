"use client"

import * as React from "react"
import {
  CatalogImportPreview,
  type CatalogImportLicenseReview,
  type CatalogImportRepoFields,
} from "@/registry/blocks/agent-ui/research-workbench/catalog-import-preview"
import type { CatalogImportPlan } from "@/registry/lib/catalog-import-plan"

const SAMPLE_PLAN_ITEMS: CatalogImportPlan["items"] = [
  {
    id: "skill-evidence-check",
    kind: "skill",
    name: "文献页码与公式复核",
    sourcePath: "skills/evidence-check/SKILL.md",
    change: "update",
    before: "记录论文 DOI 与第一作者。",
    after: "记录论文 DOI、解析版次（parseVersion）及原文页码/版面块锚点。",
    warnings: [],
  },
  {
    id: "agent-cfd-reviewer",
    kind: "agent",
    name: "高超声速网格审查员",
    sourcePath: "agents/cfd-reviewer.md",
    change: "add",
    after: "检查激波装配网格壁面首层 y+ 与热流收敛残差。",
    warnings: ["依赖本地 pint 量纲库，缺失时自动降级为纯文本公式审阅。"],
  },
  {
    id: "agent-unmapped-shell",
    kind: "agent",
    name: "未受限脚本执行器",
    sourcePath: "agents/raw-shell.md",
    change: "blocked",
    warnings: ["声明了未映射的宿主机任意写权限，已被导入门禁拦截。"],
  },
]

export function ImportDemo() {
  const [source, setSource] = React.useState("OpenScience-Aero/skills-catalog")
  const [repoFields, setRepoFields] = React.useState<CatalogImportRepoFields>({
    root: "/tmp/refs/openscience-skills",
    revision: "a4c91e8d3f207b6c1e9d04a8f5b2c71e39d08a4f",
    paths: "skills/evidence-check/SKILL.md\nagents/cfd-reviewer.md",
  })
  const [reviewer, setReviewer] = React.useState("陈予安")
  const [reviews, setReviews] = React.useState<
    Record<string, CatalogImportLicenseReview>
  >({
    "skill-evidence-check": {
      license: "MIT",
      evidence: "仓库根目录 LICENSE 声明 MIT，无附加传染性条款",
      reviewed: true,
    },
    "agent-cfd-reviewer": {
      license: "Apache-2.0",
      evidence: "见 agents/cfd-reviewer.md 文件头 SPDX-License-Identifier",
      reviewed: true,
    },
  })
  const [plan, setPlan] = React.useState<CatalogImportPlan | null>({
    id: "plan-openscience-01",
    source: "OpenScience-Aero/skills-catalog",
    commit: "a4c91e8d · 已锁定快照",
    license: "MIT / Apache-2.0",
    items: SAMPLE_PLAN_ITEMS,
  })
  const [selection, setSelection] = React.useState<string[]>([
    "skill-evidence-check",
    "agent-cfd-reviewer",
  ])
  const [message, setMessage] = React.useState(
    "已加载外部能力快照预览：请逐项核对来源提交号、SPDX 许可证与转化差异后再确认入库。"
  )

  return (
    <CatalogImportPreview
      source={source}
      plan={plan}
      selectedIds={selection}
      repoFields={repoFields}
      onRepoFieldChange={(key, value) =>
        setRepoFields((prev) => ({ ...prev, [key]: value }))
      }
      reviewer={reviewer}
      onReviewerChange={setReviewer}
      reviews={reviews}
      onReviewChange={(itemId, patch) =>
        setReviews((prev) => ({
          ...prev,
          [itemId]: {
            license: prev[itemId]?.license ?? "MIT",
            evidence: prev[itemId]?.evidence ?? "",
            reviewed: prev[itemId]?.reviewed ?? false,
            ...patch,
          },
        }))
      }
      message={message}
      onSourceChange={(value) => {
        setSource(value)
        setPlan(null)
        setSelection([])
      }}
      onSelectionChange={setSelection}
      onPreview={(value) => {
        setSelection(["skill-evidence-check", "agent-cfd-reviewer"])
        setMessage("快照解析完成：已拦截 1 项越权条目，其余 2 项可勾选入库。")
        setPlan({
          id: "plan-openscience-01",
          source: value,
          commit: `${repoFields.revision.slice(0, 8) || "local"} · 已锁定快照`,
          license: "MIT / Apache-2.0",
          items: SAMPLE_PLAN_ITEMS,
        })
      }}
      onConfirm={(_, ids) => {
        setMessage(`已完成许可证签署并导入 ${ids.length} 项能力至本地数据仓。`)
        setPlan(null)
        setSelection([])
      }}
    />
  )
}
