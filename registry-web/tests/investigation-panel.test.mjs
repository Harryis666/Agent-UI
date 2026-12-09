import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import { researchContributionViews } from '../registry/blocks/agent-ui/research-workbench/research-types.ts'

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
const { InvestigationPanel } = require('../registry/blocks/agent-ui/investigation-panel.tsx')
const items = [{ id: 'a', title: 'First <record>', metadata: '12 events', pinned: true }]
const noop = () => {}
const props = { title: 'Investigate', query: 'parent query', items, onQueryChange: noop, onSelect: noop }
const render = extra => renderToStaticMarkup(React.createElement(InvestigationPanel, { ...props, ...extra }))

test('scope keys keep contributed views distinct from built-ins and discard invalid duplicates', () => {
  const entries = [{ id: 'import' }, { id: '  ' }, { id: 'profile' }, { id: 'import' }, { id: 'constructor' }]
  const views = researchContributionViews(entries)
  assert.deepEqual([...views.keys()], ['contribution:import', 'contribution:profile', 'contribution:constructor'])
  assert.equal(views.get('contribution:import'), entries[0])
  assert.equal(views.has('profile'), false)
  assert.equal(researchContributionViews(undefined).size, 0)
})

test('panel forwards action intents and never changes the controlled state itself', () => {
  const intents = []
  function Probe() {
    const tree = InvestigationPanel({
      ...props,
      selectedId: 'a',
      onQueryChange: value => intents.push(['query', value]),
      onSelect: id => intents.push(['select', id]),
      onPinnedChange: (id, value) => intents.push(['pin', id, value]),
      onDelete: id => intents.push(['delete', id]),
      onExport: () => intents.push(['export']),
    })
    function visit(element) {
      if (!React.isValidElement(element)) return
      const { onClick, onChange, value, children } = element.props
      if (onClick) onClick()
      if (onChange) {
        assert.equal(value, props.query)
        onChange({ currentTarget: { value: 'next' } })
      }
      React.Children.forEach(children, visit)
    }
    visit(tree)
    return null
  }
  renderToStaticMarkup(React.createElement(Probe))
  assert.deepEqual(intents, [['export'], ['query', 'next'], ['select', 'a'], ['pin', 'a', false], ['delete', 'a']])
  assert.equal(items[0].pinned, true)
})

test('panel distinguishes loading, empty, and error; controls and caller slots are conditional', () => {
  assert.match(render({ loading: true }), /role="status"/)
  assert.doesNotMatch(render({ loading: true }), /12 events/)
  assert.match(render({ error: 'Load failed', loading: true }), /role="alert"[^>]*>Load failed/)
  assert.match(render({ items: [], empty: 'Refine the query' }), /没有匹配的记录.*Refine the query/)
  assert.doesNotMatch(render(), /aria-pressed=|caller confirmation|anonymous export|caller details/)
  const ready = render({
    selectedId: 'a', details: 'caller details', filters: 'caller filter', pagination: 'caller paging',
    onPinnedChange: noop, onDelete: noop, onExport: noop, exportLabel: 'anonymous export', confirmation: 'caller confirmation',
  })
  for (const text of ['aria-pressed="true"', 'aria-current="true"', 'First &lt;record&gt;', 'caller details', 'caller filter', 'caller paging', 'caller confirmation', 'anonymous export']) {
    assert.ok(ready.includes(text), text)
  }
})
