/**
 * 组件走廊展位总注册入口
 * ① 单一组件走廊（1 行 4 列卡片墙）：在 ./single-components.demo.tsx 追加 SingleComponentItem
 * ② 组合组件走廊（全宽多视口大展位）：在 ./agent-blocks.demo.tsx 追加 ShowcaseEntry
 * ③ 视觉令牌底座：在 ./tokens.demo.tsx 维护
 */
import { COMPOUND_BLOCK_ENTRIES } from "./agent-blocks.demo"
import { SINGLE_COMPONENT_ITEMS } from "./single-components.demo"
import { tokensTypographyDemo } from "./tokens.demo"
import {
  SINGLE_CATEGORY_LABELS,
  type ShowcaseEntry,
  type SingleComponentCategory,
  type SingleComponentItem,
} from "./types"

export {
  COMPOUND_BLOCK_ENTRIES,
  SINGLE_CATEGORY_LABELS,
  SINGLE_COMPONENT_ITEMS,
  tokensTypographyDemo,
  type ShowcaseEntry,
  type SingleComponentCategory,
  type SingleComponentItem,
}
