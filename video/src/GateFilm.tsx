import React, { useEffect, useState } from "react";
import { AbsoluteFill, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/noto-serif-sc/400.css";
import "@fontsource/noto-serif-sc/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import { C, F } from "./theme";
import { GATE_CHAPTERS, GATE_COPY, GATE_TOTAL } from "./gate-data";
import { Grain, SceneFade } from "./kit";
import { Fail, Hook, Manifesto, Numbers, Signature, Wall } from "./gate-scenes";

const ALL_TEXT = Array.from(
  new Set(
    Array.from(JSON.stringify({ GATE_COPY })) +
      "0123456789,·→※↓↑①②③✓●▍⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏:/"
  )
).join("");

const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const specs = ["400 40px 'Noto Serif SC'", "700 40px 'Noto Serif SC'", "400 40px 'JetBrains Mono'", "600 40px 'JetBrains Mono'"];
    const grain = new Image();
    grain.src = staticFile("grain.png");
    Promise.all([...specs.map((s) => document.fonts.load(s, ALL_TEXT)), grain.decode()])
      .then(() => document.fonts.ready)
      .then(() => continueRender(handle))
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
  }, [handle]);
};

const SCENES = [Hook, Wall, Numbers, Fail, Manifesto, Signature];

/** 竖屏版「控制台」:时间码 + 章节 + 抖音安全区标记 */
const GateChrome: React.FC = () => {
  const f = useCurrentFrame();
  const ch = [...GATE_CHAPTERS].reverse().find((c) => f >= c.from) ?? GATE_CHAPTERS[0];
  const sec = Math.floor(f / 30);
  const tc = `00:${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  const pad = (n: number) => String(n).padStart(2, "0");
  const TOTAL = GATE_TOTAL;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.9 }}>
      {/* 套准角标 */}
      {[
        { left: 24, top: 24, rot: 0 },
        { right: 24, top: 24, rot: 90 },
        { right: 24, bottom: 24, rot: 180 },
        { left: 24, bottom: 24, rot: 270 },
      ].map((p, i) => (
        <div key={i} style={{ position: "absolute", width: 22, height: 22, ...p, transform: `rotate(${p.rot}deg)` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 22, height: 1.5, background: C.faint }} />
          <div style={{ position: "absolute", left: 0, top: 0, width: 1.5, height: 22, background: C.faint }} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 56, top: 26, fontFamily: F.mono, fontSize: 14, color: C.faint, letterSpacing: "0.14em" }}>
        <span style={{ color: C.accent }}>●</span>&nbsp;&nbsp;ALLYOS · AI FACTORY · EP03
      </div>
      <div style={{ position: "absolute", right: 56, top: 26, fontFamily: F.mono, fontSize: 14, color: C.faint, fontVariantNumeric: "tabular-nums" }}>{tc}</div>
      <div style={{ position: "absolute", left: 56, right: 56, bottom: 32, height: 8 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 3, height: 1, background: C.line2 }} />
        <div style={{ position: "absolute", left: 0, top: 2, height: 3, width: `${(f / TOTAL) * 100}%`, background: C.accent }} />
        {GATE_CHAPTERS.map((c) => (
          <div
            key={c.id}
            style={{
              position: "absolute",
              left: `${(c.from / TOTAL) * 100}%`,
              top: 0,
              width: 1,
              height: 8,
              background: f >= c.from ? C.accent : C.faint,
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const GateFilm: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: F.serif }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(70% 40% at 82% 12%, rgba(224,96,63,.1), transparent 70%), radial-gradient(60% 50% at 10% 92%, rgba(239,232,219,.05), transparent 70%)`,
        }}
      />
      {GATE_CHAPTERS.map((c, i) => {
        const S = SCENES[i];
        return (
          <Sequence key={c.id} from={c.from} durationInFrames={c.dur} name={c.name}>
            <SceneFade dur={c.dur}>
              <S />
            </SceneFade>
          </Sequence>
        );
      })}
      <GateChrome />
      <Grain />
    </AbsoluteFill>
  );
};
