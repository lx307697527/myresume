// 第三集《质检门》文案与数字。
// 数字口径与 data.ts 完全一致:实测 AllyOS 仓库(2026-11-13 快照)。
import { FACTS, GUARDS } from "./data";

export const GATE_CHAPTERS = [
  { id: "01", name: "HOOK",      from: 0,   dur: 150 },   // 0–5s   钩子
  { id: "02", name: "WALL",      from: 150, dur: 270 },   // 5–14s  109 道墙
  { id: "03", name: "NUMBERS",   from: 420, dur: 300 },   // 14–24s 事故→规则→守卫
  { id: "04", name: "FAIL",      from: 720, dur: 270 },   // 24–33s 一次真实被拦
  { id: "05", name: "MANIFESTO", from: 990, dur: 240 },   // 33–41s 金句
  { id: "06", name: "SIGNATURE", from: 1230, dur: 330 },  // 41–52s 落款
];
export const GATE_TOTAL = 1560; // 52s 全片

// 从 109 道守卫里挑 6 条最能戳老板的 —— 具体、有后果、不是空话
export const HIGHLIGHTS = [
  { name: "dependency_direction",   zh: "依赖方向",      fail: "底层模块反向依赖上层" },
  { name: "spec_id_unique",        zh: "规格编号唯一",  fail: "同一 FEAT 被重复分配" },
  { name: "view_security_invoker", zh: "视图安全调用者",fail: "RLS 视图未带调用者" },
  { name: "entry_bundle_budget",   zh: "入口包体积",    fail: "超出 400KB 预算" },
  { name: "fk_indexed",            zh: "外键索引",      fail: "缺索引,列表卡 2s+" },
  { name: "constant_time_compare", zh: "常量时间比较",  fail: "密码串用 == 比" },
];

export const GATE_COPY = {
  hook: "你以为没问题的那次推送,",
  hook2: "机器替你拦了多少次?",
  hookTag: "PRE-PUSH · FAIL-CLOSED",

  wallH: "109 道检查,",
  wallH2: "每推一次,全跑。",
  wallTag: "ONE PUSH → 109 CHECKS → ALL GREEN",

  numH: "过去",
  numDays: "天",
  numI1: "次事故",
  numI2: "条规则",
  numI3: "道机器守卫",
  numArrow: "→ 沉淀 → 变成",

  failH1: "不是不让你推,",
  failH2: "是不让你带着错推。",
  failTag: "WHY IT BLOCKED · SPEC · FIX · VERIFY",
  failVerdict: "BLOCKED",
  failReason: "dependency_direction · 底层模块反向引用了上层",
  failFix: "fix: 把调用抽到 shared layer",
  failReRun: "RERUN CHECK —— ALL GREEN ✓",

  manifesto1: "规则写进机器,",
  manifesto2: "而不是写进记忆。",
  manifestoTag: "ENGINEERING THAT SCALES",
  methodH: "今天学一个 AI 团队的做法:",
  method1: "错一次,记事故。",
  method2: "错两次,立规矩。",
  method3: "然后让机器替你盯。",

  endTitle: "质检门",
  endSub: "THE GATE THAT NEVER GETS TIRED",
  endName: "晨星·路西法",
  endTag: "错两次,立规矩。让 AI 替你把关。",
  endRole: "AI 研发系统架构师 · ALLYOS",
  endUrl: "myaiwebdev.com",
};

export { FACTS, GUARDS };
