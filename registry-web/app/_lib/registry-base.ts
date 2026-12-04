/**
 * 注册表公开地址（用于走廊里展示、复制的 `npx shadcn add <url>` 安装命令）。
 *
 * 为什么需要它：走廊有两套运行环境——
 *   1. 本地 dev / 本地 `next build`：注册表端点在 http://localhost:3000/r/*.json
 *   2. GitHub Pages 线上预览：端点在 https://<owner>.github.io/<repo>/r/*.json
 * 若把 localhost 写死在组件里，线上复制出来的命令在别人机器上必然装不了。
 *
 * 取值来源：构建期注入的 `NEXT_PUBLIC_REGISTRY_BASE`。
 *   - 本地不设该变量 ⇒ 回退到 localhost:3000（与 `pnpm dev` 行为一致）
 *   - `.github/workflows/deploy-pages.yml` 部署时注入 Pages 站点地址
 * 该值不含尾随斜杠，拼接时统一补 `/r/`。
 */
const RAW_BASE =
  process.env.NEXT_PUBLIC_REGISTRY_BASE?.trim() || "http://localhost:3000"

export const REGISTRY_BASE_URL = RAW_BASE.replace(/\/+$/, "")
