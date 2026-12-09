import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
const require = createRequire(import.meta.url)
registerHooks({ resolve(specifier, context, next) { if (specifier.startsWith('@/registry/')) { const base=fileURLToPath(new URL('../'+specifier.slice(2),import.meta.url)); const p=['.tsx','.ts'].map(e=>base+e).find(existsSync); if(p)return {url:pathToFileURL(p).href,shortCircuit:true} } if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL && !/\.[a-z]+$/i.test(specifier)) { const base=fileURLToPath(new URL(specifier,context.parentURL)); const p=['.tsx','.ts'].map(e=>base+e).find(existsSync); if(p)return {url:pathToFileURL(p).href,shortCircuit:true} } return next(specifier,context) }, load(url,context,next) { if(url.includes('/registry/')&&/\.tsx?$/.test(url)){ return {source:ts.transpileModule(readFileSync(new URL(url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,format:'commonjs',shortCircuit:true} } return next(url,context) } })
const { ComposerPanel, composerKnowledgeLabel } = require('../registry/blocks/agent-ui/composer-panel.tsx')
const { ModelSettings } = require('../registry/blocks/agent-ui/research-workbench/model-settings.tsx')
const { canRequeueCondensing } = require('../registry/blocks/agent-ui/research-workbench/ingest-queue.tsx')

test('the composer chip reports all four states honestly', () => {
  const base = { enabled: true, followsDefault: true }
  assert.equal(composerKnowledgeLabel({ ...base, state: 'on', insightCount: 12 }), '领域知识 · 开（12 洞察）')
  assert.equal(composerKnowledgeLabel({ ...base, state: 'off', enabled: false }), '领域知识 · 关')
  assert.equal(composerKnowledgeLabel({ ...base, state: 'pending', progress: { done: 3, total: 10 } }), '领域知识 · 抽取中 (3/10)')
  assert.equal(composerKnowledgeLabel({ ...base, state: 'pending' }), '领域知识 · 待抽取')
  assert.equal(composerKnowledgeLabel({ ...base, state: 'unavailable' }), '领域知识 · 未就绪')
})

test('the composer shows the chip only when the host supplies knowledge data', () => {
  const without = renderToStaticMarkup(React.createElement(ComposerPanel, {}))
  assert.doesNotMatch(without, /领域知识/)
  const withChip = renderToStaticMarkup(React.createElement(ComposerPanel, { knowledge: { state: 'unavailable', enabled: true, followsDefault: true } }))
  assert.match(withChip, /data-knowledge-state="unavailable"/)
  assert.match(withChip, /领域知识 · 未就绪/)
})

test('the knowledge card stays hidden without data and shows unknown states instead of guessing', () => {
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(ModelSettings, { data: {} })), /领域知识与强弱模型/)
  const unknown = renderToStaticMarkup(React.createElement(ModelSettings, { data: { knowledge: {} } }))
  assert.match(unknown, /领域知识与强弱模型/)
  assert.match(unknown, /状态未知/)
  assert.doesNotMatch(unknown, /补抽历史论文/)
  assert.match(unknown, /启用领域知识的利弊/)
})

test('the knowledge card lists catalog models, keeps an off-catalog pick and offers efforts', () => {
  const html = renderToStaticMarkup(React.createElement(ModelSettings, { data: { knowledge: {
    autoExtract: false, defaultInChat: true, pendingPapers: 4,
    strongModel: { provider: 'p', model: 'pro', reasoningEffort: 'high' },
    weakModel: { provider: 'gone', model: 'old' },
    models: [{ id: 'k', label: 'P · Pro', provider: 'p', model: 'pro', efforts: [{ id: 'high', label: '高' }] }],
    onChange() {}, onRequeue() {},
  } } }))
  assert.match(html, /待抽取论文 4 篇/)
  assert.match(html, /补抽历史论文/)
  assert.match(html, /P · Pro/)
  assert.match(html, /gone · old（不在当前目录）/)
  assert.match(html, /aria-label="强模型推理等级"/)
  assert.doesNotMatch(html, /aria-label="弱模型推理等级"/)
  assert.match(html, /跟随宿主（自动最低推理档）/)
})

test('only settled papers with skipped or degraded knowledge can be re-extracted', () => {
  const job = { sourceId: 's', title: 't', parseDone: true, deriveDone: true, embedDone: true }
  assert.equal(canRequeueCondensing({ ...job, stage: 'ready', condenseStatus: 'degraded' }), true)
  assert.equal(canRequeueCondensing({ ...job, stage: 'degraded', condenseStatus: 'skipped' }), true)
  assert.equal(canRequeueCondensing({ ...job, stage: 'ready', condenseStatus: 'done' }), false)
  assert.equal(canRequeueCondensing({ ...job, stage: 'condensing', condenseStatus: 'pending' }), false)
  assert.equal(canRequeueCondensing({ ...job, stage: 'ready' }), false)
})
