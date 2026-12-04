# 自研组件库主工程 (`registry-web/`)

## 已落地的 L0 视觉、中文排版与 Spacing 基础设施

- **多皮肤主题资产 (`registry/themes/`)**：
  - `theme-studio.json`：默认高对比旗舰工作台主题（精修自 Theme 2 `Two`，OLED 四阶深色 + 5 阶科技靛蓝图表 + `--glow` 靛蓝微光）
  - `theme-caffeine.json`：沉浸阅读与对话暖咖主题（精修自 `Caffeine`，统一暗色侧栏暖咖色温 + 5 阶琥珀咖啡图表色阶）
  - `theme-mono.json`：零阴影等宽极客终端主题（精修自 Theme 1 `One`，修复暗色白边 Bug + 5 阶冷银灰图表色阶 + 中文黑体回退）
- **全局样式与中英混排引擎 (`app/globals.css`)**：
  - 支持 `data-theme="studio | caffeine | mono"` 实时多皮肤切换与局部 DOM 嵌套作用域
  - 支持 `data-density="compact | default | comfortable"` 基于 Tailwind v4 `--spacing` 的三档动态间距密度缩放
  - 内置中英混排字体栈（Sans / Mono / Serif）、`text-autospace: normal` 原生盘古微距与中文分级行高（`--leading-ui` / `--leading-prose` / `--leading-heading`）
- **运行时状态切换钩子 (`registry/hooks/use-theme-config.ts`)**：
  - SSR 安全、跨组件同步并持久化 `skin`、`mode` 与 `density`

详见工作区根目录 `AGENTS.md`。

## 线上预览：GitHub Pages

仓库推送到 `main` 后，`.github/workflows/deploy-pages.yml` 会自动：

1. `pnpm install --frozen-lockfile` + `pnpm build`（`registry:build` 生成 `public/r/*.json`，随后 `next build` 静态导出到 `out/`）
2. 校验导出产物里带 `/Agent-UI/_next/` 前缀（确认 basePath 生效）
3. 上传 artifact 并通过 `actions/deploy-pages` 发布

- 走廊地址：<https://yangaeronautics.github.io/Agent-UI/>
- 注册表端点：`https://yangaeronautics.github.io/Agent-UI/r/<资产名>.json`
  - 例：`npx shadcn@latest add https://yangaeronautics.github.io/Agent-UI/r/button.json`

本地开发不受影响（`pnpm dev` 仍是 `http://localhost:3000`，安装命令也指向 localhost）。
两个部署期变量决定线上行为：

| 变量 | 作用 | 本地默认 |
| --- | --- | --- |
| `NEXT_PUBLIC_BASE_PATH` | Next 的 `basePath`，项目站点跑在 `/Agent-UI` 子路径 | 空（根路径） |
| `NEXT_PUBLIC_REGISTRY_BASE` | 走廊里展示的 `npx shadcn add` 命令的域名前缀 | `http://localhost:3000` |

手动复现一次线上构建：

```bash
cd registry-web
NEXT_PUBLIC_BASE_PATH=/Agent-UI NEXT_PUBLIC_REGISTRY_BASE=https://yangaeronautics.github.io/Agent-UI pnpm build
# 产物在 registry-web/out，任意静态服务器即可预览
npx serve out
```
