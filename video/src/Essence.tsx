import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

/* ─────────────────────────────────────────────────────────────
   Claude 风格的精炼短片：奶油纸底、墨色衬线标题、朱砂橙点缀。
   内容全部来自 myaiwebdev.com：数字、痛点、流水线、工厂、合作方式。
   ───────────────────────────────────────────────────────────── */

const T = {
  bg: "#F0EEE6",
  paper: "#FAF9F5",
  ink: "#191919",
  muted: "#6B6862",
  faint: "#A5A199",
  line: "#DFDCD3",
  accent: "#D97757",
  accentSoft: "#F5E5DE",
  ok: "#6E8B62",
};

const F = {
  serif: '"Noto Serif SC", "Songti SC", serif',
  mono: '"JetBrains Mono", "Noto Serif SC", monospace',
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 0.61, 0.36, 1);

function rv(f: number, start: number, dur = 22, dist = 26) {
  const p = interpolate(f, [start, start + dur], [0, 1], { ...clamp, easing: ease });
  return {
    opacity: p,
    transform: `translateY(${(1 - p) * dist}px)`,
    filter: `blur(${(1 - p) * 4}px)`,
  } as React.CSSProperties;
}

const SceneFade: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 12, dur - 14, dur], [0, 1, 1, 0], clamp);
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

const Page: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill
    style={{
      background: T.bg,
      padding: "104px 140px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      ...style,
    }}
  >
    {children}
  </AbsoluteFill>
);

const Kicker: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      fontFamily: F.mono,
      fontSize: 15,
      letterSpacing: "0.18em",
      color: T.faint,
      textTransform: "uppercase",
      ...style,
    }}
  >
    {children}
  </div>
);

/** 逐字升起，Claude 式的柔和入场 */
const Rise: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, stagger = 1.6, style }) => {
  const f = useCurrentFrame();
  return (
    <span style={{ display: "inline-block", whiteSpace: "pre-wrap", ...style }}>
      {Array.from(text).map((ch, i) => {
        const s = rv(f, delay + i * stagger, 26, 18);
        return (
          <span key={i} style={{ display: "inline-block", whiteSpace: "pre", ...s }}>
            {ch}
          </span>
        );
      })}
    </span>
  );
};

/** 细线从左向右画出 */
const Rule: React.FC<{ at: number; width?: number; color?: string; style?: React.CSSProperties }> = ({
  at,
  width = 100,
  color = T.line,
  style,
}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 32], [0, 1], { ...clamp, easing: ease });
  return (
    <div style={{ height: 1, background: color, width: `${p * width}%`, ...style }} />
  );
};

const Grain: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.05, mixBlendMode: "multiply" }}>
    <Img src={staticFile("grain.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  </AbsoluteFill>
);

/* ── 01 开场 ───────────────────────────────────────────────── */
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Page style={{ justifyContent: "center" }}>
      <div style={rv(f, 6, 26)}>
        <Kicker>成都 / 远程 · AI 研发系统架构师</Kicker>
      </div>
      <div style={{ marginTop: 34, fontFamily: F.serif, color: T.ink, fontWeight: 700, fontSize: 104, lineHeight: 1.22, letterSpacing: "-0.01em" }}>
        <div>
          <Rise text="让 AI 写代码，" delay={14} stagger={2} />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <Rise text="而且" delay={40} stagger={2} />
          <span style={{ position: "relative", display: "inline-block" }}>
            <div
              style={{
                position: "absolute",
                left: 2,
                right: 2,
                bottom: 4,
                height: 14,
                background: T.accentSoft,
                opacity: 0.95,
                transformOrigin: "left center",
                transform: `scaleX(${interpolate(f, [62, 92], [0, 1], { ...clamp, easing: ease })})`,
              }}
            />
            <span style={{ position: "relative", zIndex: 1 }}>
              <Rise text="不失控" delay={48} stagger={2.4} />
            </span>
          </span>
          <Rise text="。" delay={60} stagger={2} />
        </div>
      </div>
      <div style={{ marginTop: 30, ...rv(f, 74, 26), fontFamily: F.serif, fontSize: 30, color: T.muted, maxWidth: 900, lineHeight: 1.6 }}>
        我为中小企业构建 AI 辅助的定制系统。
      </div>
      <div style={{ position: "absolute", left: 140, bottom: 84, ...rv(f, 92, 24) }}>
        <Kicker style={{ color: T.faint }}>↓ 一座自动化代码开发工厂</Kicker>
      </div>
    </Page>
  );
};

/* ── 02 数字 ───────────────────────────────────────────────── */
const stats = [
  { n: 133, suffix: " 天", label: "连续运行", note: "从第一行迁移算起" },
  { n: 1280, suffix: " 个", label: "需求走完流水线", note: "FEAT 编号" },
  { n: 118, suffix: " 道", label: "自动检查", note: "推送前全绿才放行" },
  { n: 12, suffix: " 年", label: "前端架构", note: "带过 30+ 人团队" },
];

const Numbers: React.FC = () => {
  const f = useCurrentFrame();
  const fmt = (v: number) => v.toLocaleString("en-US");
  return (
    <Page>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={rv(f, 4)}>
          <Kicker>证据 · 不是形容词</Kicker>
        </div>
        <div style={{ ...rv(f, 10), fontFamily: F.mono, fontSize: 13, color: T.faint }}>2026-07-18 起</div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 44 }}>
        {stats.map((s, i) => {
          const start = 14 + i * 8;
          const p = interpolate(f, [start, start + 40], [0, 1], { ...clamp, easing: ease });
          const v = Math.round(s.n * p);
          return (
            <React.Fragment key={s.label}>
              {i > 0 && (
                <div
                  style={{
                    width: 1,
                    height: 176,
                    background: T.line,
                    opacity: p,
                    marginBottom: 8,
                  }}
                />
              )}
              <div style={{ ...rv(f, start, 26), flex: 1, paddingBottom: 6 + (i % 2) * 4 }}>
                <div style={{ fontFamily: F.serif, fontWeight: 700, color: T.ink, fontSize: 86, lineHeight: 1, letterSpacing: "-0.02em" }}>
                  {fmt(v)}
                  <span style={{ fontSize: 26, fontFamily: F.mono, color: T.accent, marginLeft: 4 }}>{s.suffix}</span>
                </div>
                <div style={{ marginTop: 16, fontFamily: F.serif, fontSize: 22, color: T.ink }}>{s.label}</div>
                <div style={{ marginTop: 6, fontFamily: F.mono, fontSize: 12.5, color: T.faint }}>{s.note}</div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <Rule at={40} width={100} style={{ marginTop: 56 }} />
      <div style={{ ...rv(f, 56), marginTop: 26, fontFamily: F.serif, fontSize: 38, color: T.muted, lineHeight: 1.5 }}>
        AllyOS 不是演示，是每天在跑的一门生意。
      </div>
    </Page>
  );
};

/* ── 03 痛点 ───────────────────────────────────────────────── */
const pains = [
  { ch: "猜", t: "它看不全，就开始猜", d: "仓库一大，模型读不完，只好凭印象改。" },
  { ch: "漏", t: "没人把关，错误直接上线", d: "AI 一天交几十个改动，人工逐行审查跟不上。" },
  { ch: "乱", t: "交付没有节奏", d: "随时合、随时发，出了问题说不清是哪一次。" },
];

const Pains: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Page>
      <div style={rv(f, 4)}>
        <Kicker>01 · 问题</Kicker>
      </div>
      <div style={{ marginTop: 26, fontFamily: F.serif, fontWeight: 700, color: T.ink, fontSize: 60, lineHeight: 1.3 }}>
        <Rise text="AI 写代码很快，" delay={10} stagger={1.6} />
        <br />
        <Rise text="难的是让它一直靠谱。" delay={34} stagger={1.6} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28, marginTop: 64 }}>
        {pains.map((p, i) => {
          const start = 56 + i * 14;
          return (
            <div
              key={p.ch}
              style={{
                ...rv(f, start, 28, 30),
                background: T.paper,
                border: `1px solid ${T.line}`,
                borderRadius: 14,
                padding: "38px 34px 34px",
                minHeight: 300,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div style={{ fontFamily: F.serif, fontSize: 74, fontWeight: 700, color: T.accent, lineHeight: 1 }}>{p.ch}</div>
              <div style={{ marginTop: 26, fontFamily: F.serif, fontSize: 25, fontWeight: 700, color: T.ink, lineHeight: 1.45 }}>{p.t}</div>
              <div style={{ marginTop: 12, fontFamily: F.serif, fontSize: 17.5, color: T.muted, lineHeight: 1.7 }}>{p.d}</div>
            </div>
          );
        })}
      </div>
    </Page>
  );
};

/* ── 04 流水线 ─────────────────────────────────────────────── */
const GATES = ["需求", "追问", "规格", "实现", "守卫", "集成", "上线"];

const Pipeline: React.FC = () => {
  const f = useCurrentFrame();
  const W = 1640;
  const col = W / GATES.length;
  const moveStart = 96;
  const step = 20;
  const prog = interpolate(f, [moveStart, moveStart + step * (GATES.length - 1)], [0, GATES.length - 1], clamp);
  const x = (prog + 0.5) * col - 34;
  const atGate = Math.round(prog);
  const qcPassed = f > moveStart + step * 4 + 12;

  return (
    <Page>
      <div style={rv(f, 4)}>
        <Kicker>02 · 方案 · claude-dev-harness</Kicker>
      </div>
      <div style={{ marginTop: 24, fontFamily: F.serif, fontWeight: 700, color: T.ink, fontSize: 56, lineHeight: 1.32 }}>
        <Rise text="把研发流程，写成机器能执行的规则。" delay={10} stagger={1.2} />
      </div>

      <div style={{ position: "relative", width: W, marginTop: 76 }}>
        {/* 轨道 */}
        <div style={{ position: "absolute", top: 54, left: col / 2, right: col / 2, height: 1, background: T.line }} />
        <div
          style={{
            position: "absolute",
            top: 54,
            left: col / 2,
            height: 2,
            background: T.accent,
            width: interpolate(f, [moveStart, moveStart + step * 6], ["0%", `${((W - col) / W) * 100}%`], clamp),
            opacity: 0.9,
          }}
        />

        <div style={{ display: "flex", width: W }}>
          {GATES.map((g, i) => {
            const on = f > moveStart + i * step;
            const isQc = i === 4;
            return (
              <div key={g} style={{ width: col, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 99,
                    background: on ? (isQc ? (qcPassed ? T.ok : T.accent) : T.ink) : T.line,
                    border: `2px solid ${T.bg}`,
                    boxShadow: on ? `0 0 0 4px ${T.bg}` : "none",
                    transition: "none",
                    zIndex: 2,
                  }}
                />
                <div
                  style={{
                    marginTop: 18,
                    fontFamily: F.serif,
                    fontSize: 22,
                    color: on ? T.ink : T.faint,
                    fontWeight: isQc ? 700 : 500,
                  }}
                >
                  {g}
                </div>
                <div style={{ marginTop: 6, fontFamily: F.mono, fontSize: 11.5, color: T.faint }}>
                  0{i + 1}
                </div>
                {isQc && (
                  <div
                    style={{
                      marginTop: 12,
                      opacity: interpolate(f, [moveStart + 4 * step, moveStart + 4 * step + 8], [0, 1], clamp),
                      fontFamily: F.mono,
                      fontSize: 13,
                      padding: "5px 10px",
                      borderRadius: 999,
                      background: qcPassed ? "rgba(110,139,98,.14)" : T.accentSoft,
                      color: qcPassed ? T.ok : T.accent,
                    }}
                  >
                    {qcPassed ? "✓ 118 道全绿" : "✗ 缺测试，打回"}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 需求单包裹 */}
        <div
          style={{
            position: "absolute",
            top: -6,
            left: x,
            width: 68,
            height: 40,
            borderRadius: 8,
            background: T.ink,
            color: T.bg,
            fontFamily: F.mono,
            fontSize: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: f > moveStart - 10 ? 1 : 0,
            transform: `translateY(${Math.sin((f - moveStart) * 0.35) * 2}px)`,
          }}
        >
          需求单
        </div>

        <div style={{ marginTop: 58, fontFamily: F.mono, fontSize: 13, color: T.faint }}>
          当前：{GATES[Math.min(atGate, GATES.length - 1)]}
        </div>
      </div>

      <div style={{ marginTop: 64, ...rv(f, 150), fontFamily: F.serif, fontSize: 32, color: T.muted, lineHeight: 1.6 }}>
        人只做判断，流程和质检交给机器。
      </div>
    </Page>
  );
};

/* ── 05 终端 · 工厂在跑 ─────────────────────────────────────── */
const LINES = [
  ["task-intake", "认领 issue · 分配 FEAT 编号"],
  ["grill-with-docs", "7 个问题已裁决，写回规格"],
  ["orchestrator", "implementer / test-runner / reviewer"],
  ["pre-push", "118 道守卫 · 并行 · 全绿"],
  ["pull-request", "已开 · 已订阅 · 盯到合并"],
];

const Terminal: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Page>
      <div style={{ display: "flex", gap: 80, alignItems: "center", width: "100%" }}>
        <div style={{ flex: 1.05 }}>
          <div style={rv(f, 4)}>
            <Kicker>03 · 工厂</Kicker>
          </div>
          <div style={{ marginTop: 24, fontFamily: F.serif, fontWeight: 700, color: T.ink, fontSize: 64, lineHeight: 1.3 }}>
            <Rise text="需求进去，" delay={10} stagger={1.6} />
            <br />
            <Rise text="上线的代码出来。" delay={26} stagger={1.6} />
          </div>
          <div style={{ marginTop: 26, ...rv(f, 46), fontFamily: F.serif, fontSize: 24, color: T.muted, lineHeight: 1.75, maxWidth: 620 }}>
            像一座真的工厂：按规格、按工序、过质检。
            模型是里面最快的机器，下面七层厂房让它不出次品。
          </div>
          <div style={{ marginTop: 40, display: "flex", gap: 14, ...rv(f, 60) }}>
            {["25 个模块", "询盘 → 收款", "每天在跑"].map((t) => (
              <span
                key={t}
                style={{
                  fontFamily: F.mono,
                  fontSize: 13,
                  color: T.ink,
                  border: `1px solid ${T.line}`,
                  background: T.paper,
                  borderRadius: 999,
                  padding: "9px 16px",
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div
          style={{
            flex: 1,
            ...rv(f, 20, 30, 30),
            background: T.paper,
            border: `1px solid ${T.line}`,
            borderRadius: 16,
            padding: "0 0 22px",
            boxShadow: "0 30px 70px -40px rgba(25,25,25,.35)",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "14px 18px", borderBottom: `1px solid ${T.line}` }}>
            <i style={{ width: 9, height: 9, borderRadius: 99, background: "#E5B4A5", display: "block" }} />
            <i style={{ width: 9, height: 9, borderRadius: 99, background: "#E6D3B0", display: "block" }} />
            <i style={{ width: 9, height: 9, borderRadius: 99, background: "#C6D6BE", display: "block" }} />
            <span style={{ marginLeft: 8, fontFamily: F.mono, fontSize: 12, color: T.faint }}>claude · ally-os · develop</span>
          </div>
          <div style={{ padding: "18px 22px", fontFamily: F.mono, fontSize: 15.5, lineHeight: 2.05 }}>
            <div style={{ color: T.muted }}>
              <span style={{ color: T.accent }}>› </span>
              新需求：样品确认后，自动开出定金发票
            </div>
            {LINES.map(([k, v], i) => {
              const at = 40 + i * 16;
              return (
                <div key={k} style={{ ...rv(f, at, 18, 10), display: "flex", gap: 12, whiteSpace: "nowrap" }}>
                  <span style={{ color: T.ok }}>✓</span>
                  <span style={{ color: T.ink, width: 150, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>{k}</span>
                  <span style={{ color: T.muted }}>{v}</span>
                </div>
              );
            })}
            <div style={{ marginTop: 10, ...rv(f, 40 + LINES.length * 16), color: T.faint, fontSize: 13 }}>
              示意回放 · 最近 7 天 222 次提交合入
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
};

/* ── 06 合作方式 ───────────────────────────────────────────── */
const offers = [
  { no: "01", t: "全职架构师", d: "带团队把 AI 编程从个人提效，升级成团队流程。", tag: "成都 / 远程" },
  { no: "02", t: "买一座工厂", d: "工厂授权 · 装机交付 2–6 周 · 驻厂改进。", tag: "claude-dev-harness" },
  { no: "03", t: "0 → 1 AI 产品", d: "从需求定义到上线收费，做出来能卖。", tag: "TeacherCopilot 已盈利" },
];

const Offers: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Page>
      <div style={rv(f, 4)}>
        <Kicker>04 · 合作方式</Kicker>
      </div>
      <div style={{ marginTop: 24, fontFamily: F.serif, fontWeight: 700, color: T.ink, fontSize: 56 }}>
        <Rise text="三种方式，选最适合你的那种。" delay={10} stagger={1.2} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24, marginTop: 72 }}>
        {offers.map((o, i) => {
          const start = 34 + i * 14;
          return (
            <div
              key={o.no}
              style={{
                ...rv(f, start, 28, 26),
                padding: "34px 30px",
                borderTop: `2px solid ${i === 1 ? T.accent : T.ink}`,
                minHeight: 300,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 12.5, color: i === 1 ? T.accent : T.faint, letterSpacing: "0.12em" }}>
                {o.no}
                {i === 1 ? " · 推荐" : ""}
              </div>
              <div style={{ marginTop: 20, fontFamily: F.serif, fontSize: 34, fontWeight: 700, color: T.ink, lineHeight: 1.35 }}>{o.t}</div>
              <div style={{ marginTop: 14, fontFamily: F.serif, fontSize: 18, color: T.muted, lineHeight: 1.75 }}>{o.d}</div>
              <div style={{ marginTop: "auto", paddingTop: 22, fontFamily: F.mono, fontSize: 12.5, color: T.faint }}>{o.tag}</div>
            </div>
          );
        })}
      </div>
    </Page>
  );
};

/* ── 07 落款 ───────────────────────────────────────────────── */
const Outro: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Page style={{ justifyContent: "center", alignItems: "flex-start" }}>
      <div style={rv(f, 6)}>
        <Kicker>成都 / 远程</Kicker>
      </div>
      <div style={{ marginTop: 26, fontFamily: F.serif, fontWeight: 700, color: T.ink, fontSize: 92, lineHeight: 1.25 }}>
        <Rise text="想造一座" delay={14} stagger={2} />
        <br />
        <Rise text="自己的工厂？" delay={30} stagger={2} />
      </div>
      <div style={{ marginTop: 40, display: "flex", alignItems: "center", gap: 22, ...rv(f, 44) }}>
        <div
          style={{
            padding: "16px 30px",
            borderRadius: 999,
            background: T.ink,
            color: T.bg,
            fontFamily: F.serif,
            fontSize: 24,
          }}
        >
          预约 15 分钟
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: T.ink, letterSpacing: "0.02em" }}>myaiwebdev.com</div>
      </div>
      <div style={{ marginTop: 56, ...rv(f, 58), fontFamily: F.mono, fontSize: 13, color: T.faint, letterSpacing: "0.08em" }}>
        133 天连续运行 · 1,280 个需求 · 118 道守卫
      </div>
      <div style={{ marginTop: 14, ...rv(f, 66), fontFamily: F.serif, fontSize: 19, color: T.muted }}>
        晨星·路西法 · AI 研发系统架构师
      </div>
    </Page>
  );
};

/* ── 旁白（百度神经 TTS · 中文男声）─────────────────────────
   frames: 音频帧数（30fps）；lead: 场景内延迟几帧开口，给画面入场留空。
   想换配音：覆盖 public/audio/narration/sN.mp3 并更新这里的 frames 即可。 */
const VO = [
  { file: "audio/narration/s1.mp3", frames: 116, lead: 6 },
  { file: "audio/narration/s2.mp3", frames: 199, lead: 6 },
  { file: "audio/narration/s3.mp3", frames: 248, lead: 6 },
  { file: "audio/narration/s4.mp3", frames: 219, lead: 8 },
  { file: "audio/narration/s5.mp3", frames: 177, lead: 6 },
  { file: "audio/narration/s6.mp3", frames: 201, lead: 6 },
  { file: "audio/narration/s7.mp3", frames: 163, lead: 8 },
];

/* 单条旁白：入场 7 帧淡入、退场 9 帧淡出，切场景时不硬切。 */
const Voice: React.FC<{ file: string; frames: number }> = ({ file, frames }) => {
  const f = useCurrentFrame();
  const v = interpolate(f, [0, 7, Math.max(8, frames - 9), frames], [0, 1, 1, 0], clamp);
  return <Audio src={staticFile(file)} volume={v} />;
};

/* ── 合成 ──────────────────────────────────────────────────── */
const SCENES = [
  { C: Intro, dur: 135 },
  { C: Numbers, dur: 219 },
  { C: Pains, dur: 268 },
  { C: Pipeline, dur: 270 },
  { C: Terminal, dur: 210 },
  { C: Offers, dur: 221 },
  { C: Outro, dur: 187 },
];

export const ESSENCE_TOTAL = SCENES.reduce((a, s) => a + s.dur, 0);

export const Essence: React.FC = () => {
  let at = 0;
  return (
    <AbsoluteFill style={{ background: T.bg }}>
      {SCENES.map(({ C, dur }, i) => {
        const from = at;
        at += dur;
        const vo = VO[i];
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`scene-${i + 1}`}>
            <SceneFade dur={dur}>
              <C />
            </SceneFade>
            {vo && (
              <Sequence from={vo.lead} durationInFrames={vo.frames} name={`vo-${i + 1}`}>
                <Voice file={vo.file} frames={vo.frames} />
              </Sequence>
            )}
          </Sequence>
        );
      })}
      {/* BGM：温暖氛围 pad 垫底，首尾淡入淡出。替换 public/audio/bgm/pad.mp3 即可换曲。 */}
      <Audio
        src={staticFile("audio/bgm/pad.mp3")}
        volume={(f) =>
          interpolate(f, [0, 45, Math.max(46, ESSENCE_TOTAL - 50), ESSENCE_TOTAL], [0, 0.16, 0.16, 0], clamp)
        }
      />
      <Grain />
    </AbsoluteFill>
  );
};
