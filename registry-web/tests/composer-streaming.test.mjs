import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
const require = createRequire(import.meta.url)
registerHooks({ resolve(specifier, context, next) { if (specifier.startsWith('@/registry/')) { const base=fileURLToPath(new URL('../'+specifier.slice(2),import.meta.url)); const p=['.tsx','.ts'].map(e=>base+e).find(existsSync); if(p)return {url:pathToFileURL(p).href,shortCircuit:true} } return next(specifier,context) }, load(url,context,next) { if(url.includes('/registry/')&&/\.tsx?$/.test(url)){ return {source:ts.transpileModule(readFileSync(new URL(url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,format:'commonjs',shortCircuit:true} } return next(url,context) } })
const { ComposerPanel } = require('../registry/blocks/agent-ui/composer-panel.tsx')
const render = props => renderToStaticMarkup(React.createElement(ComposerPanel, { defaultValue:'queue this', ...props }))
test('streaming can opt into submit while retaining stop control', () => {
  const normal = render({ status:'streaming', onStop(){} })
  assert.match(normal, /停止生成/)
  assert.doesNotMatch(normal, /aria-label="发送消息"/)
  const steering = render({ status:'streaming', allowSubmitWhileStreaming:true, onStop(){} })
  assert.match(steering, /aria-label="发送消息"/)
  assert.match(steering, /停止生成/)
})
test('streaming defaults to the existing send lock', () => {
  assert.doesNotMatch(render({ status:'streaming' }), /aria-label="发送消息"/)
})
