import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "./theme";
import { clamp, Count, ease, Hair, Mono, Rise } from "./kit";
import { FACTS, GATE_COPY, GUARDS, HIGHLIGHTS } from "./gate-data";

// 竖屏 1080x1920 的版心常量
const L = 80;
const R = 1000;
const W = R - L;

/* ------------------------------------------------------------------ 01 HOOK */
// 抖音前 3 秒钩子:一个"推"按钮按下 → 红灯
export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const press = interpolate(f, [20, 32], [0, 1], clamp);   // 按钮按下去
  const redOn = interpolate(f, [34, 42], [0, 1], clamp);   // 红灯闪
  const shake = interpolate(f, [42, 70], [0, 1], clamp);
  const shakeX = shake ? Math.sin(f * 0.9) * 8 * shake : 0;
  const shakeY = shake ? Math.cos(f * 1.2) * 4 * shake : 0;

  // 滚动的守卫,暗示"被拦了 109 道"
  const spin = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"[Math.floor(f / 3) % 10];
  const tickStart = 44;

  return (
    <AbsoluteFill style={{ transform: `translate(${shakeX}px, ${shakeY}px)` }}>
      {/* 按钮 */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 720,
          transform: `translateX(-50%) translateY(${press * 14}px)`,
          width: 440,
          height: 440,
          borderRadius: 220,
          background: `radial-gradient(circle at 40% 35%, ${redOn ? "#ff5a3c" : "#6a6254"}, ${redOn ? "#c42810" : "#2e2921"})`,
          boxShadow: redOn
            ? "0 0 120px 40px rgba(224,96,63,.75), 0 0 30px 6px rgba(224,96,63,1) inset"
            : "0 30px 80px rgba(0,0,0,.55), 0 0 30px 6px rgba(0,0,0,.4) inset",
          border: "2px solid rgba(239,232,219,.18)",
          fontFamily: F.serif,
          fontWeight: 700,
          fontSize: 72,
          color: C.paper,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          letterSpacing: "-0.02em",
        }}
      >
        {redOn ? "BLOCKED" : "PUSH"}
      </div>

      {/* 脉冲环 */}
      {[0, 1, 2].map((i) => {
        const t = (f - (redOn > 0.5 ? 44 + i * 10 : 999)) % 36;
        const p = interpolate(t, [0, 28], [0, 1], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: 720,
              transform: `translateX(-50%)`,
              width: 440 + p * 260,
              height: 440 + p * 260,
              borderRadius: 220 + p * 130,
              border: `2px solid rgba(224,96,63,${0.55 * (1 - p)})`,
              pointerEvents: "none",
            }}
          />
        );
      })}

      {/* 钩子文案 */}
      <div style={{ position: "absolute", left: L, right: R, top: 1280 }}>
        <Rise text={GATE_COPY.hook} delay={56} stagger={2} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 72, color: C.ink, lineHeight: 1.35 }} />
        <Rise text={GATE_COPY.hook2} delay={70} stagger={2} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 72, color: C.accent, lineHeight: 1.35 }} />
      </div>

      {/* 底部:滚动的检查行 */}
      <div style={{ position: "absolute", left: L, right: R, top: 1520, fontFamily: F.mono, fontSize: 22, color: C.muted }}>
        {GUARDS.slice(0, 6).map((g, i) => {
          const o = interpolate(f, [tickStart + i * 4, tickStart + i * 4 + 10], [0, 1], clamp);
          return (
            <div key={g} style={{ opacity: o, lineHeight: "42px" }}>
              <span style={{ color: C.accent }}>{spin}</span>&nbsp;&nbsp;check_{g} &nbsp;…
            </div>
          );
        })}
      </div>

      <Mono style={{ position: "absolute", left: L, top: 160, color: C.accent, fontSize: 22 }}>
        ● {GATE_COPY.hookTag}
      </Mono>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 02 WALL */
// 109 道守卫的墙 —— 逐个 PASS
export const Wall: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cols = 3;
  const rows = Math.ceil(GUARDS.length / cols);
  const cellW = W / cols;
  const cellH = 36;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: L, top: 180 }}>
        <Rise text={GATE_COPY.wallH} delay={2} stagger={3} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 84, color: C.ink, lineHeight: 1.25 }} />
        <Rise text={GATE_COPY.wallH2} delay={16} stagger={3} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 84, color: C.accent, lineHeight: 1.25 }} />
        <Mono style={{ marginTop: 22, opacity: interpolate(f, [20, 30], [0, 1], clamp) }}>{GATE_COPY.wallTag}</Mono>
      </div>

      {/* 大数字 */}
      <div style={{ position: "absolute", left: L, top: 480, fontFamily: F.serif, fontWeight: 700, fontSize: 380, color: C.accent, lineHeight: 1, letterSpacing: "-0.03em" }}>
        <Count to={FACTS.guards} start={10} dur={70} />
      </div>
      <div style={{ position: "absolute", left: L, top: 860, fontFamily: F.serif, fontSize: 48, color: C.muted }}>道机器守卫</div>

      {/* 墙 */}
      <div
        style={{
          position: "absolute",
          left: L,
          right: R,
          top: 980,
          height: rows * cellH + 40,
          borderTop: `1px solid ${C.line2}`,
          paddingTop: 18,
          fontFamily: F.mono,
          fontSize: 18,
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          columnGap: 24,
        }}
      >
        {GUARDS.map((g, i) => {
          const appear = 24 + i * 1.3;
          const pass = appear + 18 + ((i * 7) % 11);
          const o = interpolate(f, [appear, appear + 6], [0, 1], clamp);
          const ok = f >= pass;
          const spin = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"[Math.floor(f / 2) % 10];
          return (
            <div
              key={g}
              style={{
                opacity: o,
                display: "flex",
                justifyContent: "space-between",
                lineHeight: `${cellH}px`,
                borderBottom: `1px solid ${C.line}`,
                color: ok ? C.muted : C.faint,
                overflow: "hidden",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>check_{g}</span>
              <span style={{ color: ok ? C.ok : C.faint, width: 72, textAlign: "right", flexShrink: 0 }}>
                {ok ? "PASS" : `${spin} RUN`}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 03 NUMBERS */
// 986 → 18 → 109 的漏斗
export const Numbers: React.FC = () => {
  const f = useCurrentFrame();
  const items = [
    { n: FACTS.incidents, label: "次事故", color: C.ink,    size: 220 },
    { n: FACTS.rules,     label: "条规则", color: C.accent, size: 220 },
    { n: FACTS.guards,    label: "道守卫", color: C.accent, size: 220 },
  ];
  const arrStart = [70, 140];
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: L, top: 200 }}>
        <Rise text={GATE_COPY.numH + FACTS.days + GATE_COPY.numDays + " :"} delay={2} stagger={2} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 78, color: C.ink, lineHeight: 1.3 }} />
      </div>

      {/* 三列 */}
      <div
        style={{
          position: "absolute",
          left: L,
          right: R,
          top: 520,
          display: "flex",
          flexDirection: "column",
          gap: 110,
        }}
      >
        {items.map((it, i) => {
          const start = 10 + i * 70;
          const o = interpolate(f, [start, start + 18], [0, 1], clamp);
          const down = interpolate(f, [start, start + 18], [-20, 0], clamp);
          return (
            <div key={it.label} style={{ opacity: o, transform: `translateY(${down}px)`, display: "flex", alignItems: "baseline", gap: 30 }}>
              <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: it.size, color: it.color, lineHeight: 1 }}>
                <Count to={it.n} start={start + 6} dur={60} />
              </div>
              <div style={{ fontFamily: F.serif, fontSize: 46, color: C.muted }}>{it.label}</div>
            </div>
          );
        })}
      </div>

      {/* 箭头 */}
      {arrStart.map((a, i) => {
        const arrow = spring({ frame: f - a, fps, config: { damping: 12, stiffness: 140 } });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: L + 10,
              top: 760 + i * 190,
              fontFamily: F.mono,
              fontSize: 70,
              color: C.accent,
              opacity: Math.min(1, arrow * 1.4),
              transform: `translateY(${(1 - arrow) * -14}px)`,
            }}
          >
            ↓
          </div>
        );
      })}

      <div style={{ position: "absolute", left: L, right: R, top: 1420 }}>
        <Hair start={220} w="100%" color={C.accent} />
        <Mono style={{ marginTop: 20, opacity: interpolate(f, [220, 235], [0, 1], clamp) }}>
          INCIDENT → RULE → GUARD · 闭环每周自动跑一次
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 04 FAIL */
// 一条具体的 FAIL: dependency_direction
export const Fail: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hi = HIGHLIGHTS[0];

  const verdictIn = spring({ frame: f - 6, fps, config: { damping: 10, stiffness: 200 } });
  const reasonIn = interpolate(f, [22, 38], [0, 1], clamp);
  const fixIn = interpolate(f, [70, 90], [0, 1], clamp);
  const rerunStart = 160;
  const rerunComplete = (frame: number) => frame >= rerunStart + 50;
  const rerunOn = f >= rerunStart;
  const rerunSpin = rerunOn && !rerunComplete(f) ? "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"[Math.floor(f / 2) % 10] : "";
  const rerunOk = rerunComplete(f);

  return (
    <AbsoluteFill>
      {/* 顶部 */}
      <div style={{ position: "absolute", left: L, right: R, top: 180 }}>
        <Rise text={GATE_COPY.failH1} delay={2} stagger={2} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 78, color: C.ink, lineHeight: 1.3 }} />
        <Rise text={GATE_COPY.failH2} delay={14} stagger={2} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 78, color: C.accent, lineHeight: 1.3 }} />
      </div>

      {/* 判决书卡 */}
      <div
        style={{
          position: "absolute",
          left: L,
          right: R,
          top: 520,
          background: C.panel,
          border: `1px solid ${C.line2}`,
          borderRadius: 6,
          padding: "60px 70px",
          transform: `translateY(${(1 - verdictIn) * 20}px) scale(${0.96 + verdictIn * 0.04})`,
          opacity: verdictIn,
          boxShadow: "0 40px 100px rgba(0,0,0,.45)",
        }}
      >
        {/* VERDICT */}
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 62,
              fontWeight: 700,
              color: "#e0603f",
              letterSpacing: "0.1em",
              textShadow: "0 0 30px rgba(224,96,63,.5)",
            }}
          >
            {GATE_COPY.failVerdict}
          </div>
          <div style={{ flex: 1, height: 1, background: C.line2 }} />
          <Mono>{GATE_COPY.failTag}</Mono>
        </div>

        <div style={{ height: 2, background: C.line, margin: "32px 0" }} />

        {/* REASON */}
        <div style={{ opacity: reasonIn, transform: `translateY(${(1 - reasonIn) * 14}px)` }}>
          <Mono style={{ color: C.accent }}>● BLOCKING CHECK</Mono>
          <div style={{ fontFamily: F.mono, fontSize: 34, color: C.ink, marginTop: 18 }}>check_{hi.name}</div>
          <div style={{ fontFamily: F.serif, fontSize: 38, color: C.ink, marginTop: 10 }}>{hi.zh} · {hi.fail}</div>
        </div>

        {/* FIX */}
        <div style={{ marginTop: 60, opacity: fixIn, transform: `translateY(${(1 - fixIn) * 14}px)` }}>
          <Mono style={{ color: C.ok }}>✓ PROPOSED FIX</Mono>
          <div style={{ fontFamily: F.mono, fontSize: 28, color: C.paper, marginTop: 18, background: "#0a0906", padding: "20px 24px", borderRadius: 4 }}>
            $ {GATE_COPY.failFix}
          </div>
        </div>

        {/* RERUN */}
        <div style={{ marginTop: 50, fontFamily: F.mono, fontSize: 26, color: rerunOk ? C.ok : C.muted, opacity: rerunOn ? 1 : 0 }}>
          {rerunOk ? "✓ " : rerunSpin + " "}
          {GATE_COPY.failReRun}
        </div>
      </div>

      {/* 数字 */}
      <div style={{ position: "absolute", left: L, top: 1520, display: "flex", gap: 60, alignItems: "baseline" }}>
        <div>
          <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 120, color: C.accent, lineHeight: 1 }}>
            <Count to={FACTS.guards} start={220} dur={50} />
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.muted, letterSpacing: "0.14em", marginTop: 6 }}>GUARDS · ALWAYS ON</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 05 MANIFESTO */
export const Manifesto: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punch = spring({ frame: f - 10, fps, config: { damping: 11, stiffness: 150 } });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: L, right: R, top: 260 }}>
        <Rise text={GATE_COPY.manifesto1} delay={2} stagger={3} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 96, color: C.ink, lineHeight: 1.25 }} />
        <Rise text={GATE_COPY.manifesto2} delay={20} stagger={3} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 96, color: C.accent, lineHeight: 1.25 }} />
        <Mono style={{ marginTop: 34, opacity: interpolate(f, [40, 56], [0, 1], clamp) }}>{GATE_COPY.manifestoTag}</Mono>
      </div>

      {/* 印章 */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 780,
          transform: `translateX(-50%) scale(${0.9 + punch * 0.1})`,
          opacity: Math.min(1, punch * 1.5),
          width: 420,
          height: 420,
          borderRadius: 210,
          border: `6px solid ${C.accent}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 0 60px rgba(224,96,63,.25), inset 0 0 60px rgba(224,96,63,.1)`,
          background: "rgba(224,96,63,.04)",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 110, color: C.accent, lineHeight: 1 }}>守</div>
          <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 110, color: C.accent, lineHeight: 1, marginTop: -10 }}>门</div>
        </div>
      </div>

      {/* 方法 */}
      <div style={{ position: "absolute", left: L, right: R, top: 1320 }}>
        <Mono style={{ fontSize: 22, color: C.muted, opacity: interpolate(f, [90, 104], [0, 1], clamp) }}>{GATE_COPY.methodH}</Mono>
        {[GATE_COPY.method1, GATE_COPY.method2, GATE_COPY.method3].map((line, i) => {
          const start = 100 + i * 28;
          const s = interpolate(f, [start, start + 16], [0, 1], clamp);
          return (
            <div key={line} style={{ opacity: s, transform: `translateY(${(1 - s) * 14}px)`, fontFamily: F.serif, fontSize: 46, color: C.ink, marginTop: 16 }}>
              <span style={{ color: C.accent, fontFamily: F.mono, marginRight: 14 }}>{["①", "②", "③"][i]}</span>{line}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 06 SIGNATURE */
export const Signature: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stamp = spring({ frame: f - 12, fps, config: { damping: 10, stiffness: 160 } });
  return (
    <AbsoluteFill>
      {/* 片名卡 */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 360,
          transform: `translateX(-50%) scale(${1.4 - 0.4 * stamp}) rotate(${(1 - stamp) * -6}deg)`,
          opacity: Math.min(1, stamp * 1.4),
          width: 520,
          height: 520,
          borderRadius: 24,
          background: "linear-gradient(160deg, #e0603f, #b4432a)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 40px 120px rgba(0,0,0,.5)",
        }}
      >
        <div style={{ position: "absolute", inset: 14, border: `3px solid ${C.paper}`, borderRadius: 14, opacity: 0.85 }} />
        <span style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 64, color: C.paper, letterSpacing: "0.3em" }}>AI 工厂</span>
        <span style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 200, color: C.paper, marginTop: 6, lineHeight: 1 }}>质检门</span>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.paper, opacity: 0.85, marginTop: 10, letterSpacing: "0.2em" }}>EPISODE · 03</span>
      </div>

      {/* 金句 */}
      <div style={{ position: "absolute", left: L, right: R, top: 980, textAlign: "center" }}>
        <Rise text={GATE_COPY.endTag} delay={50} stagger={2} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 58, color: C.ink, lineHeight: 1.4 }} />
      </div>

      <div style={{ position: "absolute", left: L, right: R, top: 1200 }}>
        <Hair start={70} w="100%" color={C.accent} />
      </div>

      {/* 落款 */}
      <div style={{ position: "absolute", left: L, right: R, top: 1270, textAlign: "center" }}>
        <Rise text={GATE_COPY.endName} delay={80} stagger={3} style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 84, color: C.ink, lineHeight: 1 }} />
        <Mono style={{ marginTop: 24, fontSize: 22, opacity: interpolate(f, [100, 116], [0, 1], clamp) }}>{GATE_COPY.endSub}</Mono>
        <div style={{ marginTop: 40, fontFamily: F.serif, fontSize: 36, color: C.muted, opacity: interpolate(f, [120, 136], [0, 1], clamp) }}>
          {GATE_COPY.endRole}
        </div>
        <div style={{ marginTop: 20, fontFamily: F.mono, fontSize: 32, color: C.accent, opacity: interpolate(f, [140, 156], [0, 1], clamp) }}>
          {GATE_COPY.endUrl}
        </div>
      </div>
    </AbsoluteFill>
  );
};
