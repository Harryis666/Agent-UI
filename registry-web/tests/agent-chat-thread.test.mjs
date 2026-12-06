import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

// Exercise the published TSX and its actual registry dependencies without Next or a build.
const require = createRequire(import.meta.url)
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/registry/')) {
      const base = fileURLToPath(new URL('../' + specifier.slice(2), import.meta.url))
      const path = ['.tsx', '.ts'].map(ext => base + ext).find(existsSync)
      if (path) return { url: pathToFileURL(path).href, shortCircuit: true }
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.includes('/registry/') && /\.tsx?$/.test(url)) {
      const source = ts.transpileModule(readFileSync(new URL(url), 'utf8'), { compilerOptions: {
        module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
      } }).outputText
      return { source, format: 'commonjs', shortCircuit: true }
    }
    return next(url, context)
  },
})
const { AgentChatThread } = require('../registry/blocks/agent-ui/agent-chat-thread.tsx')
const render = (props) => renderToStaticMarkup(React.createElement(AgentChatThread, props))
const message = (id, role, parts) => ({ id, role, parts })

test('both roles show attachments and escaped disclosure details, independently of thread errors', () => {
  const parts = [
    { type: 'attachment', files: [{ id: 'pic', kind: 'image', name: 'diagram.png', meta: 'image/png' }] },
    { type: 'context-injection', source: 'project', form: 'note', summary: 'Loaded note', details: ['<unsafe>'] },
  ]
  const html = render({ messages: [message('1','user',parts), message('2','assistant',parts)], errorBanner: 'connection lost' })
  for (const text of ['diagram.png','Loaded note','&lt;unsafe&gt;']) assert.equal(html.split(text).length - 1, 2)
  assert.match(html, /role="alert"[^>]*>connection lost/)
})

test('both kinds of approval require a real approval id and a decision handler', () => {
  for (const approvalId of [undefined, '  ', 'approval-42']) {
    for (const onToolDecision of [undefined, () => {}]) {
      const parts = [
        { id: 'call', type: 'tool-call', toolName: 'test', status: 'approval-requested', approvalId },
        { id: 'lit', type: 'literature-tool', meta: { variant: 'search', status: 'waiting_approval', title: 'lookup', approvalId } },
      ]
      const html = render({ messages: [message('1', 'assistant', parts)], onToolDecision })
      assert.match(html, /等待审批/)
      for (const label of ['允许一次', '允许执行']) {
        assert.equal(html.includes(label), Boolean(approvalId?.trim() && onToolDecision))
      }
    }
  }
})

test('library callbacks do not enable external hit navigation', () => {
  const meta = { variant: 'search', status: 'completed', title: 'lookup', hits: [
    { paperId: 'internal', title: 'Library record' }, { sourceId: 'external', title: 'External hit' },
  ] }
  const html = render({ messages: [message('1','assistant',[{ id: 'lit', type: 'literature-tool', meta, defaultOpen: true }])], onSelectPaper: () => {} })
  assert.match(html, /<button[^>]+>Library record<\/button>/)
  assert.match(html, /<p[^>]+>External hit<\/p>/)
})

test('prepending restores the visible row, not total height or the previous bottom', () => {
  const before = [message('first', 'assistant', []), message('visible', 'user', [])]
  const after = [message('older', 'user', []), ...before]
  // Take the actual snapshot boundary out of the rendered tree to drive the two
  // React commit phases with deterministic geometry (SSR has no layout engine).
  let boundary
  function visit(element) {
    if (!React.isValidElement(element)) return
    if (element.type?.prototype?.getSnapshotBeforeUpdate) boundary = element.type
    React.Children.forEach(element.props.children, visit)
  }
  function Probe() { visit(AgentChatThread({ messages: before })); return null }
  renderToStaticMarkup(React.createElement(Probe))
  let documentTop = 190
  let notified = false
  const row = { getBoundingClientRect: () => ({ top: documentTop - viewport.scrollTop, bottom: documentTop + 70 - viewport.scrollTop }) }
  const viewport = {
    scrollTop: 200,
    getBoundingClientRect: () => ({ top: 0 }),
    querySelectorAll: () => [{ getBoundingClientRect: () => ({ bottom: -10 }) }, row],
    contains: node => node === row,
    dispatchEvent: () => { notified = true },
  }
  const instance = new boundary({ messages: after, viewportRef: { current: viewport } })
  const snapshot = instance.getSnapshotBeforeUpdate({ messages: before })
  documentTop += 470
  instance.componentDidUpdate(null, null, snapshot)
  assert.equal(row.getBoundingClientRect().top, -10)
  assert.ok(notified)
  assert.equal(instance.getSnapshotBeforeUpdate({ messages: after }), null)
  assert.equal(instance.getSnapshotBeforeUpdate({ messages: [message('other', 'user', [])] }), null)
})

test('history control appears only when the host can load, and disables while loading', () => {
  const props = { messages: [], hasMoreBefore: true }
  assert.doesNotMatch(render(props), /加载更早的消息/)
  assert.match(render({ ...props, onLoadBefore() {} }), /加载更早的消息/)
  assert.match(render({ ...props, onLoadBefore() {}, loadingBefore: true }), /<button[^>]*disabled[^>]*>正在加载历史消息/)
})

test('markdown accepts mixed qualified and bare anchor ids without inherited dictionary keys', () => {
  const { MarkdownView } = require('../registry/ui/markdown-view.tsx')
  const citations = Object.fromEntries(['a','b'].map((id,i) => [id, { id, index: i+1, paperTitle: id, state: 'located' }]))
  const html = renderToStaticMarkup(React.createElement(MarkdownView, { source: '[[cite:werden:anchor/a, b, constructor]]', citations }))
  assert.equal(html.match(/data-state-verification="located"/g)?.length, 2)
  assert.match(html, /citation-badge-pending/)
})

test('empty dock has no pretend voice control', () => {
  const { ResearchMiniComposer } = require('../registry/blocks/agent-ui/research-workbench/research-mini-composer.tsx')
  const html = renderToStaticMarkup(React.createElement(ResearchMiniComposer, {threadOpen:false, onToggleThread() {}}))
  assert.doesNotMatch(html, /research-mini-mic|语音输入/)
})
