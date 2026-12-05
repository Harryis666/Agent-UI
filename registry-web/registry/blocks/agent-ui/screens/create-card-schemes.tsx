"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { ChoiceRows } from "@/registry/ui/choice-rows"
import { IdeaFieldCard } from "@/registry/ui/idea-field-card"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"
import { Step, Stepper } from "@/registry/ui/stepper"
import { SurveyQuestionCard } from "@/registry/ui/survey-question-card"
import { SurveyReviewCard } from "@/registry/ui/survey-review-card"
import { paperLabel, SURVEY_PAPERS, SurveySeedsCard } from "@/registry/ui/survey-seeds-card"
import { SURVEY_TYPE_OPTIONS, SurveyTypeCard } from "@/registry/ui/survey-type-card"

type SchemeId = "deck" | "questionnaire" | "form"

interface SurveyDraft {
  mode: string
  question: string
  title: string
  papers: string[]
}

interface IdeaDraft {
  title: string
  body: string
  score: string
}

const TYPE_ROWS = SURVEY_TYPE_OPTIONS.map((option) => ({
  id: option.id,
  label: option.name,
  description: option.description,
}))

const PAPER_ROWS = SURVEY_PAPERS.map((paper) => ({
  id: paper.id,
  label: paper.title,
  description: paper.year,
}))

function typeLabel(id: string) {
  const found = SURVEY_TYPE_OPTIONS.find((option) => option.id === id)
  return found ? `${found.name} · ${found.requirement}` : "待选"
}

function scoreInvalid(score: string) {
  if (score.trim() === "") return false
  const value = Number(score)
  return !Number.isFinite(value) || value < 0 || value > 10
}

function DoneLine({ title, onAgain }: { title: string; onAgain: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm">{title}</p>
      <Button type="button" variant="link" size="sm" onClick={onAgain}>
        再看一遍
      </Button>
    </div>
  )
}

export function CreateCardSchemes({ className }: { className?: string }) {
  const [scheme, setScheme] = React.useState<SchemeId>("deck")
  const [survey, setSurvey] = React.useState<SurveyDraft>({
    mode: "",
    question: "",
    title: "",
    papers: [],
  })
  const [idea, setIdea] = React.useState<IdeaDraft>({ title: "", body: "", score: "" })
  const [deckStep, setDeckStep] = React.useState(1)
  const [askStep, setAskStep] = React.useState(1)
  const [formStep, setFormStep] = React.useState(1)

  const deckBlocked =
    (deckStep === 1 && survey.mode === "") ||
    (deckStep === 4 && (survey.mode === "" || survey.question.trim() === ""))
  const askBlocked = askStep === 1 && survey.mode === ""
  const formBlocked =
    (formStep === 1 && idea.title.trim() === "") || (formStep === 3 && scoreInvalid(idea.score))

  return (
    <div data-slot="create-card-schemes" className={cn("@container/main flex flex-col gap-4", className)}>
      <SegmentedControl
        selectedKeys={[scheme]}
        onSelectionChange={(keys) => {
          const next = [...keys][0]
          if (next === "deck" || next === "questionnaire" || next === "form") setScheme(next)
        }}
        aria-label="新建卡片方案"
      >
        <SegmentedControlItem id="deck">翻卡向导</SegmentedControlItem>
        <SegmentedControlItem id="questionnaire">问卷卡</SegmentedControlItem>
        <SegmentedControlItem id="form">短表单</SegmentedControlItem>
      </SegmentedControl>

      {scheme === "deck" && (
        <Stepper
          step={deckStep}
          onStepChange={setDeckStep}
          backButtonText="上一张"
          nextButtonText="下一张"
          completeButtonText="创建调研"
          nextButtonProps={{ disabled: deckBlocked }}
          completedContent={
            <DoneLine title="调研已创建。" onAgain={() => setDeckStep(1)} />
          }
        >
          <Step title="调研类型">
            <SurveyTypeCard
              value={survey.mode}
              onChange={(mode) => setSurvey((draft) => ({ ...draft, mode }))}
            />
          </Step>
          <Step title="研究问题">
            <SurveyQuestionCard
              value={survey.question}
              onChange={(question) => setSurvey((draft) => ({ ...draft, question }))}
            />
          </Step>
          <Step title="种子论文">
            <SurveySeedsCard
              value={survey.papers}
              onChange={(papers) => setSurvey((draft) => ({ ...draft, papers }))}
            />
          </Step>
          <Step title="复核">
            <SurveyReviewCard
              typeLabel={typeLabel(survey.mode)}
              question={survey.question}
              papers={survey.papers.map((id) => paperLabel(SURVEY_PAPERS, id))}
              title={survey.title}
              onTitleChange={(title) => setSurvey((draft) => ({ ...draft, title }))}
            />
          </Step>
        </Stepper>
      )}

      {scheme === "questionnaire" && (
        <Stepper
          step={askStep}
          onStepChange={setAskStep}
          backButtonText="上一题"
          nextButtonText="下一题"
          completeButtonText="完成"
          nextButtonProps={{ disabled: askBlocked }}
          completedContent={<DoneLine title="问题已答完。" onAgain={() => setAskStep(1)} />}
        >
          <Step title="调研类型">
            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-medium">这次想做哪种调研？</h3>
              <ChoiceRows
                select="single"
                options={TYPE_ROWS}
                value={survey.mode === "" ? [] : [survey.mode]}
                onChange={(ids) => {
                  const mode = ids[0] ?? ""
                  setSurvey((draft) => ({ ...draft, mode }))
                  if (mode !== "") setAskStep(2)
                }}
              />
            </div>
          </Step>
          <Step title="研究问题">
            <SurveyQuestionCard
              value={survey.question}
              onChange={(question) => setSurvey((draft) => ({ ...draft, question }))}
            />
          </Step>
          <Step title="种子论文">
            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-medium">从哪些论文出发？</h3>
              <ChoiceRows
                select="multiple"
                options={PAPER_ROWS}
                value={survey.papers}
                onChange={(papers) => setSurvey((draft) => ({ ...draft, papers }))}
              />
            </div>
          </Step>
        </Stepper>
      )}

      {scheme === "form" && (
        <Stepper
          step={formStep}
          onStepChange={setFormStep}
          backButtonText="上一项"
          nextButtonText="下一项"
          completeButtonText="创建 Idea"
          nextButtonProps={{ disabled: formBlocked }}
          completedContent={<DoneLine title={`Idea「${idea.title}」已创建。`} onAgain={() => setFormStep(1)} />}
        >
          <Step title="标题">
            <IdeaFieldCard
              field="title"
              value={idea.title}
              onChange={(title) => setIdea((draft) => ({ ...draft, title }))}
            />
          </Step>
          <Step title="想法">
            <IdeaFieldCard
              field="body"
              value={idea.body}
              onChange={(body) => setIdea((draft) => ({ ...draft, body }))}
            />
          </Step>
          <Step title="评分">
            <IdeaFieldCard
              field="score"
              value={idea.score}
              invalid={scoreInvalid(idea.score)}
              onChange={(score) => setIdea((draft) => ({ ...draft, score }))}
            />
          </Step>
        </Stepper>
      )}
    </div>
  )
}
