/**
 * AI Profile 复合块的确定性 mock 数据。
 *
 * 全部数据均为常量或纯函数，无 Math.random / Date.now，保证 SSR 与客户端
 * 首帧一致。所有展示组件都通过 Props 接收这些数据（默认值来自本文件），
 * 可在外部替换为真实接口返回值。
 */

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** 柱状图轨道高 206px；设计稿中最高柱为 158px。 */
export const AGENTS_TRACK_HEIGHT = 206;
export const AGENTS_MAX_BAR = 158;
/** 零活跃日渲染 4px 的灰色短柱。 */
export const AGENTS_ZERO_BAR = 4;

/** 12 月的柱子高度直接取自设计稿，30 根 —— 每天一根，0 表示当天无 agent。 */
const DECEMBER_BARS = [
  73, 141, 118, 0, 118, 18, 0, 0, 0, 95,
  0, 158, 78, 45, 0, 45, 135, 88, 0, 0,
  107, 21, 45, 105, 87, 66, 19, 128, 98, 34,
];

/** 小型 bit-mixing 哈希，与贡献热力图同一套配方。 */
function hash(a: number, b: number) {
  let h = a * 374761393 + b * 668265263;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** 返回某月 30 根日柱高度（px）；12 月为设计稿原值。 */
export function agentBarsFor(month: number): number[] {
  if (month === 11) return DECEMBER_BARS;
  return Array.from({ length: 30 }, (_, day) => {
    const seed = hash(month + 1, day + 7);
    if (seed % 4 === 0) return 0;
    return 18 + (seed % (AGENTS_MAX_BAR - 18));
  });
}

/** 每月的 agent 总数；12 月与设计稿的 “32 agents” 一致。 */
export function agentCountFor(month: number): number {
  if (month === 11) return 32;
  return 22 + (hash(month + 3, 17) % 27);
}

/**
 * Token 折线：30 天日用量（百万），从 Jun 14 起。
 * 刻意做成有间歇的突发型序列 —— 早期会话衰减、长空档、孤立尖峰、月末大推。
 */
export const TOKENS_SERIES = [
  34.2, 28.6, 6.1, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 31.4, 4.8, 2.2, 1.1, 5.6, 1.4, 0.8, 42.1,
  51.8, 48.3, 33.6, 9.2, 3.4, 18.7, 25.3, 37.9, 30.2, 24.6,
].map((value, i) => ({ day: i, value }));

/** 个人资料卡片的默认文案与数据。 */
export const AI_PROFILE = {
  name: "Mertcan Esmergül",
  handle: "@sitenley",
  initials: "M",
  badge: "PRO",
  contributionsLabel: "Contributions this year",
  contributionsTotal: 7462,
  change: "+14.8%",
  activityLabel: "Activity",
  /** 不提供封面图时，卡片改用主题 token 渐变作为封面。 */
  coverSrc: "",
} as const;

export const AI_PROFILE_STATS: { value: string; label: string }[] = [
  { value: "9B", label: "Lifetime tokens" },
  { value: "562.7M", label: "Peak tokens" },
  { value: "12h 54m", label: "Longest task" },
  { value: "62 days", label: "Top streak" },
];

/** 贡献热力图的默认列数（资料卡 38 列，dashboard 卡片 37 列）。 */
export const AI_PROFILE_CONTRIBUTION_COLUMNS = 38;
