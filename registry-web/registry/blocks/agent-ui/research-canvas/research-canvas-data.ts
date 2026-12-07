import type { CanvasAdvisorSuggestion } from "@/registry/ui/canvas-advisor-popover"

import type {
  DrawerPaperRecord,
  ResearchArtifactNodeData,
  ResearchCanvasEdgeData,
  ResearchQuestionNodeData,
  ResearchTopicContext,
} from "./research-canvas-types"

export const DEMO_TOPIC_CONTEXT: ResearchTopicContext = {
  id: "topic-waverider-edge",
  title: "临近空间乘波体前缘钝化与气动热平衡",
  overview:
    "探索 Ma=6~8 工况下非均匀前缘钝化半径分布，在驻点热流低于材料耐受极限的同时把升阻比损失控制在 6% 以内。",
  minutes: [
    "12-03 组会：确认以 3mm 均匀钝化为对比基线，不再纠结锐前缘理想解。",
    "12-05 推进：优先核对三篇文献对前缘等效半径的定义差异。",
  ],
  rules: [
    {
      id: "rule-anchor",
      text: "每条结论必须回溯原文页码与实验工况，无出处不写进报告。",
      active: true,
    },
    {
      id: "rule-baseline",
      text: "仿真对照统一锁定 Ma=6、H=30km、攻角 0°~4° 网格收敛基线。",
      active: true,
    },
    {
      id: "rule-no-pdf-node",
      text: "原始论文只收进右侧论文库；画布仅承载经过人机协作提炼的结论与产出。",
      active: true,
    },
  ],
}

export const DEMO_QUESTIONS: ResearchQuestionNodeData[] = [
  {
    id: "q1",
    title: "乘波体前缘钝化导致升阻比急剧衰减的主导激波机制是什么？",
    status: "done",
    agentLabel: "文献分身",
    progressSummary: "已完成 3 篇高引论文口径对齐，定位脱体弓形激波溢流是核心诱因。",
    linkedArtifactIds: ["art-survey-1", "art-deliv-1"],
    upstreamQuestionIds: [],
    x: 240,
    y: 160,
    versions: [
      {
        id: "q1-v1",
        version: "v1",
        timestampLabel: "11-28",
        statement: "前缘钝化后乘波体升阻比会掉多少？",
        evolutionReason: "课题冷启动在对话中提出初始宽泛问题",
        what: "评估钝化后升阻比整体降幅。",
        why: "锐前缘热流不可承受，必须工程化钝化。",
        howToVerify: "汇总近五年典型乘波体钝化气动数据。",
        evidenceIds: [],
        spawnedIds: [],
      },
      {
        id: "q1-v2",
        version: "v2",
        timestampLabel: "12-02",
        statement: "乘波体前缘钝化导致升阻比急剧衰减的主导激波机制是什么？",
        evolutionReason: "对比 3 篇文献发现半径定义不一，问题从“掉多少”收敛为“脱体激波溢流机制”",
        what: "量化前缘脱体距离与下表面高压溢流对升阻比退化的各自贡献。",
        why: "只有拆分激波溢流与波阻增量，才能针对性提出局部修型策略。",
        howToVerify: "统一无量纲钝化半径 R/L 后重绘三篇文献的 L/D 衰减曲线。",
        evidenceIds: ["art-survey-1"],
        spawnedIds: ["q2", "art-deliv-1"],
      },
    ],
  },
  {
    id: "q2",
    title: "非均匀展向钝化分布能否在控制驻点热流的同时保住乘波体下表面高压？",
    status: "running",
    agentLabel: "实验分身",
    progressSummary: "展向渐变半径方案已把 L/D 损失从 11.4% 压到 5.8%，正跑 Ma=8 鲁棒性对照。",
    linkedArtifactIds: ["art-survey-1", "art-exp-1", "art-hyp-1", "art-deliv-1"],
    upstreamQuestionIds: ["q1"],
    x: 610,
    y: 160,
    versions: [
      {
        id: "q2-v1",
        version: "v1",
        timestampLabel: "12-01",
        statement: "能不能换一种更耐高温的前缘材料，从而直接减小钝化半径？",
        evolutionReason: "初期假设通过材料升级绕开气动损失",
        what: "考察 C/SiC 复合材料极限允许的最小均匀钝化半径。",
        why: "半径越小气动退化越少。",
        howToVerify: "调研高超声速热防护材料许用热流密度。",
        evidenceIds: ["art-survey-1"],
        spawnedIds: [],
      },
      {
        id: "q2-v2",
        version: "v2",
        timestampLabel: "12-03",
        statement: "采用变半径钝化（头部大、翼梢小）能否降低激波溢流？",
        evolutionReason: "文献调研指出单纯靠材料仍需 R≥2.5mm，转向气动几何修型思路",
        what: "沿前缘展向分段调整钝化半径，抑制主压升区溢流。",
        why: "驻点热流极值集中在驻点与前缘根部，中后段并不需要同等大半径。",
        howToVerify: "构造 3 组展向分段几何开展 Ma=6 数值仿真对照。",
        evidenceIds: ["art-survey-1", "art-hyp-1"],
        spawnedIds: ["q3"],
      },
      {
        id: "q2-v3",
        version: "v3",
        timestampLabel: "12-05",
        statement: "非均匀展向钝化分布能否在控制驻点热流的同时保住乘波体下表面高压？",
        evolutionReason: "Ma=6 风洞数值对照显示连续渐变曲线优于分段折线，明确聚焦下表面高压封存",
        what: "建立展向连续变曲率钝化规律 R(z)，在峰值热流 ≤ 1.8 MW/m² 约束下最大化下表面压力积分。",
        why: "分段折线在过渡处诱发二次横流分离，连续光滑分布同时兼顾热流与升阻比。",
        howToVerify: "在 Ma=6 与 Ma=8 两组工况下验证压力云图封存率与热流峰值帕累托前沿。",
        evidenceIds: ["art-exp-1", "art-hyp-1"],
        spawnedIds: ["q4", "art-deliv-1"],
      },
    ],
  },
  {
    id: "q3",
    title: "变半径过渡区的三次横流涡是否会诱发边界层提前转捩？",
    status: "attention",
    agentLabel: "选题分身",
    progressSummary: "在 v2 分段方案仿真中发现局部摩擦系数抬升，需决定是否补做转捩模型校验。",
    linkedArtifactIds: ["art-exp-1"],
    upstreamQuestionIds: ["q2"],
    x: 980,
    y: 95,
    versions: [
      {
        id: "q3-v1",
        version: "v1",
        timestampLabel: "12-04",
        statement: "变半径过渡区的三次横流涡是否会诱发边界层提前转捩？",
        evolutionReason: "由 Q2-v2 仿真残差与壁面剪应力异常直接派生",
        what: "排查半径曲率梯度区是否触发横流不稳定性并放大下游热流。",
        why: "若引发提前转捩，局部热流可能反超均匀钝化基线。",
        howToVerify: "对比层流与 γ-Reθ 转捩模型在过渡段的 Stanton 数分布。",
        evidenceIds: ["art-exp-1"],
        spawnedIds: [],
      },
    ],
  },
  {
    id: "q4",
    title: "在非设计点（Ma=8 与有攻角状态）下渐变钝化构型的气动热鲁棒边界在哪里？",
    status: "idle",
    agentLabel: "实验分身",
    progressSummary: "已完成工况矩阵设计，待 Q2-v3 Ma=6 帕累托曲线定稿后批量提交。",
    linkedArtifactIds: ["art-exp-1", "art-deliv-1"],
    upstreamQuestionIds: ["q2"],
    x: 980,
    y: 255,
    versions: [
      {
        id: "q4-v1",
        version: "v1",
        timestampLabel: "12-05",
        statement: "在非设计点（Ma=8 与有攻角状态）下渐变钝化构型的气动热鲁棒边界在哪里？",
        evolutionReason: "由 Q2-v3 帕累托阶段性结论派生，验证宽速域工程可用性",
        what: "刻画 Ma=5~8、攻角 -2°~6° 包线内的升阻比与峰值热流退化边界。",
        why: "临近空间飞行器需跨速域巡航，单点最优不足以支撑投稿结论。",
        howToVerify: "运行拉丁超立方 12 组工况并绘制响应面置信区间。",
        evidenceIds: ["art-exp-1"],
        spawnedIds: [],
      },
    ],
  },
]

export const DEMO_ARTIFACTS: ResearchArtifactNodeData[] = [
  {
    id: "art-survey-1",
    kind: "survey",
    title: "三篇典型钝化乘波体文献口径对齐调研",
    status: "ready",
    summary: "统一无量纲半径 R/L 后，发现高压溢流贡献了 68% 的升阻比损失。",
    questionIds: ["q1", "q2"],
    detailParagraphs: [
      "对比分析 2022–2025 年三篇代表性高超声速乘波体钝化论文发现：文献 A 使用局部前缘曲率半径，而文献 B/C 采用等效圆投影半径，导致直接相减误差高达 22%。",
      "按统一无量纲口径 R/L 重新归一化后，当 R/L 超过 0.0045 时，脱体弓形激波引发的下表面高压溢流成为升阻比骤降的主导因素（占比约 68%），波阻本身仅占 32%。",
    ],
    citations: [
      "Zhang et al., AIAA J. 2024, p.4 Fig.6（块级锚点）",
      "Liu & Chen, Aerosp. Sci. Technol. 2023, p.9 Table 2（页级锚点）",
    ],
    x: 240,
    y: 445,
  },
  {
    id: "art-hyp-1",
    kind: "hypothesis",
    title: "驻点-翼梢连续变曲率钝化构型构想",
    status: "ready",
    summary: "头部维持 3.0mm 控热、展向平滑收敛至 1.1mm 封存高压，规避折线分离。",
    questionIds: ["q2"],
    detailParagraphs: [
      "核心直觉：峰值气动热集中在驻点与前缘前 20% 展向区域，而下表面升力积分主要来自中后段压缩面。",
      "若用三次样条曲线构造 R(z) 从 3.0mm 平滑过渡到 1.1mm，既满足热防护红线，又避免了分段折线引起的局部横流涡。",
    ],
    citations: ["推导自 Q1-v2 激波溢流分解结论"],
    x: 520,
    y: 445,
  },
  {
    id: "art-exp-1",
    kind: "experiment",
    title: "Ma=6 渐变钝化 vs 均匀基线 CFD 对照结论",
    status: "running",
    summary: "峰值热流持平（1.74 MW/m²），升阻比损失由 11.4% 降至 5.8%。",
    questionIds: ["q2", "q3", "q4"],
    detailParagraphs: [
      "在 Ma=6、H=30km、α=2° 网格无关解下，3mm 均匀钝化基线升阻比相较锐前缘下降 11.4%；采用连续变曲率 R(z) 后，升阻比降幅收敛至 5.8%，峰值热流 1.74 MW/m² 满足 ≤ 1.8 MW/m² 约束。",
      "同步观测到中段曲率拐点附近壁面摩擦系数出现 4% 局部抬升，已自动标记并派生 Q3 进行转捩敏感性核查。",
    ],
    citations: ["CFD 算例组 #M6-Rvar-04 · 收敛残差 < 1e-6"],
    x: 800,
    y: 445,
  },
  {
    id: "art-deliv-1",
    kind: "deliverable",
    title: "阶段组会汇报 · 前缘非均匀钝化机制与初验",
    status: "ready",
    summary: "汇总 Q1 机理、Q2-v3 帕累托进展与 Q4 下一步工况矩阵（12 页结构化大纲）。",
    questionIds: ["q1", "q2", "q4"],
    sourceNodeIds: ["q1", "q2", "art-survey-1", "art-exp-1"],
    detailParagraphs: [
      "由 Q1、Q2 及「口径对齐调研」「Ma=6 CFD 对照」4 个协作节点框选合成，面向 12-06 课题组例会。",
      "结构覆盖：1）前缘钝化文献口径陷阱与溢流机理；2）连续变曲率 R(z) 构型提出；3）Ma=6 对比数据与 5.8% 损失控制；4）过渡区转捩风险（Q3）与 Ma=8 鲁棒验证计划（Q4）。",
    ],
    citations: ["溯源 4 个画布协作节点 · 冻结快照 12-05"],
    x: 1080,
    y: 445,
  },
]

export const DEMO_CANVAS_EDGES: ResearchCanvasEdgeData[] = [
  { id: "e-q1-q2", source: "q1", target: "q2", kind: "derives" },
  { id: "e-q2-q3", source: "q2", target: "q3", kind: "questions" },
  { id: "e-q2-q4", source: "q2", target: "q4", kind: "derives" },
  { id: "e-s1-q1", source: "art-survey-1", target: "q1", kind: "evidences" },
  { id: "e-s1-q2", source: "art-survey-1", target: "q2", kind: "evidences" },
  { id: "e-h1-q2", source: "art-hyp-1", target: "q2", kind: "derives" },
  { id: "e-x1-q2", source: "art-exp-1", target: "q2", kind: "tests" },
  { id: "e-x1-q3", source: "art-exp-1", target: "q3", kind: "questions" },
  { id: "e-x1-q4", source: "art-exp-1", target: "q4", kind: "tests" },
  { id: "e-q2-d1", source: "q2", target: "art-deliv-1", kind: "synthesizes" },
  { id: "e-x1-d1", source: "art-exp-1", target: "art-deliv-1", kind: "synthesizes" },
]

export const DEMO_PAPERS: DrawerPaperRecord[] = [
  {
    id: "paper-1",
    title: "Blunt Leading-Edge Aerothermal Tradeoffs on Osculating-Cone Waveriders",
    authors: "Zhang, Y., Wang, H., & Li, K.",
    venue: "AIAA Journal",
    year: 2024,
    parsed: true,
    summary: "系统分解前缘钝化后高压溢流与波阻分量，提供 Ma=6 风洞验证曲线。",
  },
  {
    id: "paper-2",
    title: "Spanwise Variable Blunting for Hypersonic Waverider Performance Recovery",
    authors: "Liu, M., & Chen, Z.",
    venue: "Aerospace Science and Technology",
    year: 2023,
    parsed: true,
    summary: "提出沿展向分段变半径修型方法，但未讨论过渡段边界层横流转捩。",
  },
  {
    id: "paper-3",
    title: "Crossflow-Induced Transition near Curved Hypersonic Leading Edges",
    authors: "Sato, T., & Miller, R.",
    venue: "Journal of Fluid Mechanics",
    year: 2025,
    parsed: false,
    summary: "待解析：针对变曲率钝化前缘的横流不稳定性判据与实验观测。",
  },
]

export const DEMO_ADVISOR_DIAGNOSIS =
  "当前核心主线 Q2（非均匀展向钝化）已在 Ma=6 取得突破，但衍生出的 Q3（过渡区转捩风险）尚缺转捩模型验证，且论文库中 Sato 2025 尚未解析。"

export const DEMO_ADVISOR_SUGGESTIONS: CanvasAdvisorSuggestion[] = [
  {
    id: "sug-q2-v4",
    title: "围绕 Q2 开启临时对话，整理 v4 鲁棒性表述",
    detail: "将 Ma=6 初步结论与 Q3 转捩边界约束并入 Q2 下一版定义。",
  },
  {
    id: "sug-open-papers",
    title: "打开右侧论文库，核对 Sato 2025 横流转捩原文",
    detail: "原始文献不占画布节点，可在右侧工作台直接展开精读与解析。",
  },
  {
    id: "sug-synth-ppt",
    title: "框选 Q1 + Q2 + 实验结论，合成一份组会 PPT 产出",
    detail: "一键锁定当前已验证证据链，生成可溯源的阶段汇报 Object。",
  },
]
