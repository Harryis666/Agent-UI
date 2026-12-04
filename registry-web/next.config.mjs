/** @type {import('next').NextConfig} */
import { createRequire } from "node:module"
import path from "node:path"

const require = createRequire(import.meta.url)

/**
 * Next 15.5 通过 `createVendoredReactAliases` 把 `react` 别名到自带的
 * `next/dist/compiled/react`（next/dist/build/create-compiler-aliases.js 的
 * `react$` 项）。该副本是 React 19.1 时代构建，**不含 `Activity`**——
 * 而 `react-resizable-panels@4.x` 的 ESM 入口执行
 * `import * as React from "react"` 并读取 `React.Activity`（React 19.2+ API），
 * webpack 对 server 图做 ESM 静态分析时因此报：
 *
 *   Attempted import error: 'Activity' is not exported from 'react' (imported as 'qa')
 *
 * 该库自身已声明 `"use client"`，问题出在 Next 的 vendored React 版本落后。
 *
 * 关键：Next 把这些别名放在 **layer 级** `resolve.alias`（webpack-config.js
 * 的 createVendoredReactAliases 调用处），layer 级配置优先级高于顶层
 * `resolve.alias`，所以只改顶层无效——必须遍历 layers 逐层覆盖。
 *
 * 覆盖后指向 npm 安装的 React 19.3.1：它同时提供 `index.js` 与
 * `react.react-server.js` 两个入口，且两者都导出 `Activity`，
 * RSC 语义与客户端行为都保持不变。
 *
 * 注意：webpack alias 中带 `$` 的键是「精确匹配」，优先级高于不带 `$` 的
 * 前缀匹配，因此必须写成 `react$` 才能覆盖 Next 的 `react$`。
 */
const npmReactDir = path.dirname(require.resolve("react/package.json"))
const npmReactDomDir = path.dirname(require.resolve("react-dom/package.json"))

/** 把 react / react-dom 重新指向 npm 版本，覆盖 Next 的 vendored 副本。 */
function overrideReactAlias(alias) {
  if (!alias) return alias
  return {
    ...alias,
    "react$": npmReactDir,
    "react-dom$": npmReactDomDir,
  }
}

const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  webpack: (config, { isServer }) => {
    if (!isServer) return config

    // 顶层 resolve.alias
    config.resolve.alias = overrideReactAlias(config.resolve.alias)

    // layer 级 resolve.alias —— Next 的 vendored React 别名实际所在层
    for (const layer of config.layer ?? []) {
      layer.resolve = layer.resolve ?? {}
      layer.resolve.alias = overrideReactAlias(layer.resolve.alias)
    }

    return config
  },
}

export default nextConfig
