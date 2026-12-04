/**
 * 极简文案工具：替代上游 BoardUI 的 template-copy 基础设施。
 * - `t(key, fallback)` 按内置中英文文案表查 key，找不到回退到 fallback 或 key 本身。
 * - `useTemplateCopy()` 保留上游调用形态，返回恒等 localize 函数（本库不做运行时翻译）。
 */

import type { ReactNode } from "react";

const COPY: Record<string, string> = {
  "common.loading": "加载中…",
  "common.loading.en": "Loading…",
  "common.save": "保存",
  "common.cancel": "取消",
  "common.close": "关闭",
  "agent.name": "名称",
  "agent.label": "标签",
  "agent.description": "描述",
  "agent.language": "语言",
  "agent.voice": "语音",
  "agent.notifications": "通知",
  "agent.playback-speed": "播放速度",
};

export function t(key: string, fallback?: string): string {
  return COPY[key] ?? fallback ?? key;
}

/** 上游模板把 JSX 包在 localize(...) 里；本库直接原样返回。 */
export function useTemplateCopy(): (node: ReactNode) => ReactNode {
  return (node) => node;
}
