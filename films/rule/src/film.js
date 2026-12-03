'use strict';
// 立规矩 / THE RULE — AI 工厂 第 4 集. A 60 s vertical film rendered frame by frame.
// renderFrame(t, frame) draws the frame at time t (seconds). Everything is deterministic.
// Beat grid: 120 BPM, one beat = 0.5 s, one bar = 2 s. The score (music.py) uses the same cue times.
// Brand: night is ink-navy #0A1424, the one highlight is gold #F0A829, Cap is the official image, never redrawn.

const W = 1080, H = 1920, FPS = 30, DURATION = 60;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const COL = {
  bg: '#0A1424', navy: '#1E3A5F', navy2: '#2E5C9E', gold: '#F0A829', goldDeep: '#845C0F', paper: '#F4F5F8',
  ink: '#F4F5F8', mute: '#8C9AB0', red: '#E5484D', green: '#3BE08E', bubble: '#12233B', bubble2: '#1A2C46',
};
const SERIF = '"Noto Serif SC", serif';
const SANS = '"Noto Sans SC", sans-serif';
const MONO = '"JetBrains Mono", "Noto Sans SC", monospace';
const SLAB = '"Roboto Slab", "Noto Serif SC", serif';

// ------------------------------------------------------------------ math
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const eOut = t => 1 - Math.pow(1 - t, 3);
const eIn = t => t * t * t;
const eIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const win = (T, t0, t1, fin = 0.25, fout = 0.3) => smooth(t0, t0 + fin, T) * (1 - smooth(t1, t1 + fout, T));
function rnd(i) {
  let x = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
const rnd2 = (a, b) => rnd(Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const GOLD = [240, 168, 41], INK = [244, 245, 248], RED = [229, 72, 77], NAVY2 = [46, 92, 158], MUTE = [140, 154, 176];
const fmt = n => Math.round(n).toLocaleString('en-US');


// ------------------------------------------------------------------ data (measured in the company repository, 2026-12-03)
// The incident ledger on the development branch (commit 366ec978): 1,075 incident records; 428 of them carry a
// "recurrence_of" pointing at an earlier record (the template's meaning: shares the same root cause).
// The rules: 18 written (RULE-001..018), 13 in force, 9 of those have a machine check that runs on every push or
// in the pre-merge lint. The case: within a day of the 2026-10-06 release the owner saw two pages that each built
// their own copy of something the shared component library already had (a table with no standard frame, a search
// result list with no height cap). Both earlier fixes patched only that one page. The report went up at 20:06:58Z;
// the rule (RULE-016) and its pre-push check merged at 20:45:34Z — 39 minutes. The check keeps the existing
// 46 occurrences on a baseline and only refuses new ones.
const N_ALL = 1075, N_REPEAT = 428;
const GCOLS = 43, GROWS = 25; // 43 × 25 = 1,075
// which 1,075 dots are the 428 repeats: a fixed, seeded pick (the order on screen is illustrative)
const REPEAT = (() => {
  const idx = [...Array(N_ALL).keys()].sort((a, b) => rnd(a * 7 + 3) - rnd(b * 7 + 3)).slice(0, N_REPEAT);
  const s = new Uint8Array(N_ALL); idx.forEach(i => { s[i] = 1; }); return s;
})();
const TICKETS = [ // [number, what happened (plain words), lands at] — real incident records, numbers only
  ['BUG-798', '表格直接放在页面上，没装标准外框', 5.0],
  ['BUG-810', '搜索结果自己做了个列表，没有高度上限', 6.0],
];
const CHIPS = [['找到了', 8.5], ['修好了', 9.0], ['这一处没事了', 9.5]];
const ROOT = '有现成的标准件不用，又自己做了一份';
const REASONS = [ // [tag, line, mono?] — ③ the machine half; card 3 is the check's own output, verbatim (package name elided)
  ['推送前 · PRE-PUSH', '每次推送代码，先过这道检查。', false],
  ['查什么 · WHAT', '页面有没有不用标准件、自己再做一份。', false],
  ['原话 · GUARD OUTPUT', 'FAIL: 1 un-baselined or grown violation(s)', true],
  ['老账 · BASELINE', '已有的 46 处先登记，只拦新增的。', false],
];
const R_AT = [32.5, 33.5, 34.5, 35.5]; // each card pops on a beat; its key line underlines half a beat later
const THIRD = [ // ④ [time, who catches it, gold?]
  [37.25, '第 1 次 · 人发现，修一处', false],
  [37.5, '第 2 次 · 人发现，修一处', false],
  [37.75, '第 3 次 · 推送前，机器拦下', true],
];
const STEPS = [ // [t0, t1, number, title, english, caption, gold-from index, what Cap says]
  [26.0, 29.0, '①', '记下来', 'WRITE IT DOWN', '两张单子，查到同一个根上。', 9, '两次了，同一个坑。'],
  [29.0, 32.0, '②', '立规矩', 'MAKE IT A RULE', '错两次，就立一条规矩。', 4, '写成一条规矩。'],
  [32.0, 37.0, '③', '交给机器', 'HAND IT TO THE MACHINE', '推送之前，机器先查。', 4, '推送前，它替我盯着。'],
  [37.0, 40.0, '④', '第三次', 'THE THIRD TIME', '示意：同样的错，到不了线上。', 3, '这回，它进不来。'],
];
const NUMBERS = [ // [t, value, label, sub]
  [40.0, 1075, '张事故单，一张张记在案', '1,075 INCIDENT RECORDS · 2026-12-03'],
  [41.5, 428, '张，是旧错重犯', 'SAME ROOT CAUSE AS AN EARLIER ONE · 40%'],
  [43.0, 9, '条规矩，交给了机器把关', '18 WRITTEN · 13 IN FORCE · 9 MACHINE-CHECKED'],
];
// Every string the film draws, so ready() can load each glyph before frame one.
const STR = {
  s1: ['情景演绎 · DRAMATIZATION', '周一 10:00', '老板', '这个错，上回不是改了？', '改了！下次一定注意。', '已读', '老', '我'],
  s2: ['上线后一天内', '情景重现 · 依据真实事故单', '事故单', ...TICKETS.flatMap(t => [t[0], t[1]]), '一天，两处'],
  s3: ['每次都修好了：', ...CHIPS.map(c => c[0]), '✓', '然后，同一个坑', '又来了。', 'FIXED. FIXED. FIXED. AND AGAIN.'],
  s4: ['1,075 张事故单。', '跟旧错同一个根的，有——', '428', '张', '1,075 INCIDENT RECORDS', 'HOW MANY SHARE AN OLD ROOT CAUSE?',
    '428 OF THEM · 40%'],
  s5: ['不是新错。是旧错重犯。', 'FOUR IN TEN ARE REPEATS.', '旧错重犯 428', '事故单 1,075', '修好一处，', '不等于堵住这个坑。',
    'A FIX IS NOT A RULE.'],
  s6: ['ONCE IS AN ACCIDENT · 错两次，立规矩', '立规矩', 'THE RULE', '出过两次的错，', '不再交给记性：', '交给机器。',
    'HAND IT TO THE MACHINE.'],
  s7: [...STEPS.flatMap(s => [s[2], s[3], s[4], s[5], s[7]]), 'Cap', '事故台账 LEDGER', '同一个根', ROOT, '错两次', '规则 RULE',
    '有现成的标准件，', '就用标准件。', 'RULE-016', '立于', '2026-10-07', '来自', '一天内的 2 处', '从报告到规矩加检查：', '39 分钟',
    ...REASONS.flatMap(r => [r[0], r[1]]), 'RULE-016: use the … component when one exists.', '推送前 · 示意', ...THIRD.map(r => r[1]),
    '拦下', '不靠记性 →', '✗'],
  s8: [...NUMBERS.flatMap(n => [fmt(n[1]), n[2], n[3]]), '「下次一定注意」，不算数。'],
  s9: ['错一次，', '是意外。', '错两次，', '是没立规矩。', 'ONCE IS AN ACCIDENT. TWICE IS A MISSING RULE.', '记下来 · 立规矩 · 交给机器'],
  s10: ['AI 工厂 · 第 4 集', '立规矩', 'THE RULE', '你的公司，也可以让 AI 记住每一个坑。', '机器做工，人做主。',
    '关注我 · 下一集《发车》', 'AI 工厂 第 4 集', '这个错，上回不是改了？', '错两次，是没立规矩', '1,075 张事故单，428 张是旧错重犯'],
};

// ------------------------------------------------------------------ text
const wCache = new Map();
function charWidths(str, font) {
  const key = font + '|' + str;
  if (wCache.has(key)) return wCache.get(key);
  ctx.save(); ctx.font = font; ctx.letterSpacing = '0px';
  const ws = [...str].map(c => ctx.measureText(c).width);
  ctx.restore();
  wCache.set(key, ws);
  return ws;
}
// Per-character reveal: each glyph rises, sharpens and fades in, staggered.
function say(T, str, x, y, o) {
  const t0 = o.t0, t1 = o.t1 ?? 1e9, fout = o.fout ?? 0.3;
  if (T < t0 || T > t1 + fout) return;
  const chars = [...str], ws = charWidths(str, o.font), track = o.track ?? 0;
  const total = ws.reduce((a, b) => a + b, 0) + track * (chars.length - 1);
  let cx = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
  const outA = 1 - smooth(t1, t1 + fout, T);
  const stagger = o.stagger ?? 0.04, dur = o.dur ?? 0.45, blur = o.blur ?? 10, rise = o.rise ?? 22;
  const base = ctx.globalAlpha;
  ctx.save();
  ctx.font = o.font;
  ctx.textBaseline = 'alphabetic';
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur ?? 30; }
  chars.forEach((ch, i) => {
    const p = clamp((T - t0 - i * stagger) / dur);
    if (p > 0) {
      const e = eOut(p);
      ctx.globalAlpha = base * clamp(e * outA * (o.alpha ?? 1));
      ctx.filter = blur > 0 && e < 0.995 ? `blur(${((1 - e) * blur).toFixed(2)}px)` : 'none';
      ctx.fillStyle = o.colorAt ? o.colorAt(i, ch) : (o.color ?? COL.ink);
      const dy = (1 - e) * rise;
      const sc = o.pop ? lerp(o.pop, 1, eBack(p)) : 1;
      if (sc !== 1) {
        ctx.save(); ctx.translate(cx + ws[i] / 2, y + dy); ctx.scale(sc, sc);
        ctx.fillText(ch, -ws[i] / 2, 0); ctx.restore();
      } else ctx.fillText(ch, cx, y + dy);
    }
    cx += ws[i] + track;
  });
  ctx.restore();
}
// English sub-line that "decodes" in: scrambled glyphs resolve left to right.
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+-/<>';
function sub(T, str, y, t0, t1, o = {}) {
  if (T < t0 || T > t1 + 0.3) return;
  const rate = o.rate ?? 60, n = Math.floor((T - t0) * rate), fr = Math.floor(T * 30);
  let out = '';
  for (let i = 0; i < str.length && i < n; i++) {
    out += i < n - 5 || str[i] === ' ' ? str[i] : GLYPHS[Math.floor(rnd2(i, fr) * GLYPHS.length)];
  }
  const size = o.size ?? 22, track = o.track ?? 5;
  ctx.save();
  ctx.font = `${o.weight ?? 500} ${size}px ${MONO}`;
  const cw = ctx.measureText('M').width;
  const total = str.length * (cw + track) - track;
  ctx.letterSpacing = `${track}px`;
  ctx.textAlign = 'left';
  ctx.fillStyle = o.color ?? COL.ink;
  ctx.globalAlpha *= (o.alpha ?? 0.5) * (1 - smooth(t1, t1 + 0.3, T));
  const x0 = o.align === 'left' ? (o.x ?? 0) : (o.x ?? W / 2) - total / 2;
  ctx.fillText(out, x0, y);
  ctx.restore();
}
function text(str, x, y, font, color, o = {}) {
  ctx.save();
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = o.base ?? 'alphabetic';
  ctx.letterSpacing = `${o.track ?? 0}px`;
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur ?? 30; }
  ctx.fillText(str, x, y);
  ctx.restore();
}
function textW(str, font, track = 0) {
  ctx.save(); ctx.font = font; ctx.letterSpacing = `${track}px`;
  const w = ctx.measureText(str).width; ctx.restore(); return w;
}

// ------------------------------------------------------------------ fx
const grains = [0, 1, 2, 3].map(s => {
  const g = document.createElement('canvas'); g.width = 570; g.height = 990;
  const gx = g.getContext('2d'), im = gx.createImageData(570, 990);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = 128 + (rnd(i * 7 + s * 1000003) - 0.5) * 255;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  gx.putImageData(im, 0, 0);
  return g;
});
const IMPACTS = [ // camera shake [time, amplitude px, decay s]
  [4.0, 10, 0.12], [5.0, 8, 0.12], [6.0, 8, 0.12], [7.0, 26, 0.25], [8.5, 3, 0.08], [9.0, 3, 0.08], [9.5, 4, 0.08],
  [10.0, 10, 0.12], [12.0, 30, 0.32], [14.5, 22, 0.28], [18.0, 8, 0.15], [20.0, 16, 0.25], [22.5, 6, 0.12],
  [25.0, 18, 0.25], [28.0, 16, 0.2], [30.0, 12, 0.18], [38.0, 14, 0.2], [40.0, 8, 0.12], [41.5, 8, 0.12], [43.0, 8, 0.12],
  [51.0, 12, 0.2], [51.5, 16, 0.25],
];
const FLASHES = [ // [time, rgb, peak alpha, decay s]
  [4.0, INK, 0.10, 0.1], [7.0, RED, 0.22, 0.18], [12.0, [255, 250, 240], 1.0, 0.16], [14.5, GOLD, 0.24, 0.22],
  [20.0, GOLD, 0.12, 0.25], [25.0, GOLD, 0.22, 0.22], [28.0, RED, 0.10, 0.15], [30.0, GOLD, 0.10, 0.15],
  [38.0, GOLD, 0.16, 0.2], [51.5, GOLD, 0.14, 0.22],
];
function shake(T) {
  let x = 0, y = 0;
  for (const [t, a, d] of IMPACTS) {
    if (T < t || T > t + d * 6) continue;
    const k = a * Math.exp(-(T - t) / d), f = Math.floor(T * 60);
    x += (rnd2(f, t * 100) - 0.5) * 2 * k; y += (rnd2(f + 7, t * 100) - 0.5) * 2 * k;
  }
  return [x, y];
}
function post(T, frame) {
  for (const [t, c, a, d] of FLASHES) {
    if (T < t || T > t + d * 6) continue;
    ctx.fillStyle = rgba(c, a * Math.exp(-(T - t) / d));
    ctx.fillRect(0, 0, W, H);
  }
  // build to white before the cut at 48 s
  const w = smooth(47.2, 47.97, T) * (T < 48 ? 1 : 0);
  if (w > 0) { ctx.fillStyle = `rgba(255,250,238,${w * 0.9})`; ctx.fillRect(0, 0, W, H); }
  const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.24, W / 2, H * 0.5, H * 0.8);
  g.addColorStop(0, 'rgba(3,7,14,0)'); g.addColorStop(1, 'rgba(3,7,14,0.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.1;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(grains[frame % 4], -Math.floor(rnd(frame) * 60), -Math.floor(rnd(frame + 99) * 60), 1140, 1980);
  ctx.restore();
  const end = smooth(59.0, 59.95, T);
  if (end > 0) { ctx.fillStyle = `rgba(0,0,0,${end})`; ctx.fillRect(0, 0, W, H); }
}
function backdrop(T, k = 1, warm = 0) {
  // ink-navy night with a faint gold haze where the light is
  const g = ctx.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.45, H * 0.75);
  g.addColorStop(0, `rgba(${Math.round(30 + 40 * warm)},${Math.round(52 + 22 * warm)},${Math.round(88 - 20 * warm)},${0.9 * k})`);
  g.addColorStop(1, 'rgba(10,20,36,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function dotGrid(alpha, step = 60) {
  if (alpha <= 0) return;
  ctx.save(); ctx.fillStyle = rgba(INK, 0.06 * alpha);
  for (let y = 30; y < H; y += step) for (let x = 30; x < W; x += step) ctx.fillRect(x - 1, y - 1, 2, 2);
  ctx.restore();
}

// ------------------------------------------------------------------ Cap (official image, never redrawn)
const CAP = new Image();
CAP.src = 'cap.webp'; // 365×700, copied byte for byte from the staff app's Ask Cap button
const CAP_RATIO = 365 / 700;
// The five Capsule-assistant moods. Every move is the whole body, pivoting on the feet.
function capPose(T, mood, t0 = 0) {
  const p = { dy: 0, rot: 0, sx: 1, sy: 1 };
  if (mood === 'idle') p.dy = -0.03 * (0.5 - 0.5 * Math.cos(2 * Math.PI * (T - t0) / 3.2));
  else if (mood === 'think') p.rot = 3 * Math.sin(2 * Math.PI * (T - t0) / 1.6) * smooth(t0, t0 + 0.3, T);
  else if (mood === 'sorry') p.rot = -6 * eOut(inv(t0, t0 + 0.4, T));
  else if (mood === 'hop' || mood === 'wave') {
    const u = T - t0;
    if (u < 0.12) { const k = eOut(u / 0.12); p.sy = 1 - 0.1 * k; p.sx = 1 + 0.05 * k; }
    else if (u < 0.5) {
      const v = (u - 0.12) / 0.38; p.dy = -0.16 * Math.sin(Math.PI * v); p.sy = lerp(1.04, 1, v); p.sx = lerp(0.98, 1, v);
    } else if (u < 0.66) { const k = Math.sin(Math.PI * (u - 0.5) / 0.16); p.sy = 1 - 0.06 * k; p.sx = 1 + 0.03 * k; }
    if (mood === 'wave' && u > 0.5 && u < 1.5) p.rot = 5 * Math.sin(2 * Math.PI * (u - 0.5) / 0.5) * (1 - (u - 0.5));
    if (u > 0.66 && mood === 'hop') p.dy = -0.03 * (0.5 - 0.5 * Math.cos(2 * Math.PI * (u - 0.66) / 3.2));
  }
  return p;
}
function drawCap(x, foot, h, pose, alpha = 1, glow = 0) {
  if (alpha <= 0 || !CAP.complete) return;
  const w = h * CAP_RATIO;
  ctx.save();
  ctx.globalAlpha = alpha;
  // floor shadow, shrinks as Cap lifts off
  const lift = clamp(-pose.dy * 6);
  ctx.fillStyle = `rgba(0,0,0,${0.45 * (1 - 0.5 * lift)})`;
  ctx.beginPath(); ctx.ellipse(x, foot + 4, w * 0.42 * (1 - 0.3 * lift), h * 0.03, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(x, foot + pose.dy * h);
  ctx.rotate(pose.rot * Math.PI / 180);
  ctx.scale(pose.sx, pose.sy);
  if (glow) { ctx.shadowColor = rgba(GOLD, 0.55); ctx.shadowBlur = glow; }
  ctx.drawImage(CAP, -w / 2, -h, w, h);
  ctx.restore();
}
// Brand speech bubble: ink-navy, white text, speaker's name in gold.
function speech(T, t0, t1, who, line, x, y, o = {}) {
  const a = win(T, t0, t1, 0.18, 0.25);
  if (a <= 0) return;
  const font = `500 ${o.size ?? 38}px ${SANS}`, nameFont = `700 24px ${MONO}`;
  const tw = textW(line, font), bw = tw + 64, bh = (o.size ?? 38) + 92;
  const p = eBack(clamp((T - t0) / 0.3));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y + bh / 2); ctx.scale(lerp(0.85, 1, p), lerp(0.85, 1, p)); ctx.translate(-x, -(y + bh / 2));
  ctx.fillStyle = o.fill ?? COL.bubble; ctx.strokeStyle = rgba(GOLD, 0.35); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 26); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + bh - 40); ctx.lineTo(x - 22, y + bh - 8); ctx.lineTo(x + 34, y + bh - 18); ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save(); ctx.globalAlpha = a;
  text(who, x + 32, y + 42, nameFont, COL.gold, { align: 'left', track: 3 });
  const n = Math.floor(clamp((T - t0 - 0.1) * 18, 0, [...line].length));
  text([...line].slice(0, n).join(''), x + 32, y + 42 + (o.size ?? 38) + 18, font, COL.ink, { align: 'left' });
  ctx.restore();
}

// ------------------------------------------------------------------ chat pieces (S1, S3)
function avatar(x, y, r, label, ring, fill) {
  ctx.save();
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ring; ctx.lineWidth = 3; ctx.stroke();
  if (label) text(label, x, y + r * 0.36, `700 ${Math.round(r * 0.95)}px ${SERIF}`, ring);
  ctx.restore();
}
function chatBubble(T, t0, str, side, y, o = {}) {
  if (T < t0) return;
  const p = clamp((T - t0) / 0.32), e = eBack(p), a = clamp(p * 3) * (o.alpha ?? 1);
  const font = `500 ${o.size ?? 54}px ${SANS}`;
  const n = o.typed ? Math.floor(clamp((T - t0) * 14, 1, [...str].length)) : [...str].length;
  const shown = [...str].slice(0, n).join('');
  const full = textW(str, font), bw = full + 72, bh = (o.size ?? 54) + 58;
  const ar = o.ar ?? 44, ax = side === 'L' ? 90 + ar : W - 150 - ar + 44, bx = side === 'L' ? ax + ar + 26 : ax - ar - 26 - bw;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(side === 'L' ? bx : bx + bw, y + bh / 2);
  ctx.rotate((o.rot ?? 0) * Math.PI / 180);
  ctx.scale(lerp(0.6, 1, e), lerp(0.6, 1, e));
  ctx.translate(-(side === 'L' ? bx : bx + bw), -(y + bh / 2));
  avatar(ax, y + bh / 2, ar, o.who ?? '', o.ring ?? rgba(MUTE, 0.8), o.avFill ?? '#1B2A40');
  ctx.fillStyle = o.fill ?? COL.bubble2;
  ctx.beginPath(); ctx.roundRect(bx, y, bw, bh, 28); ctx.fill();
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = 2; ctx.stroke(); }
  text(shown, bx + 36, y + bh / 2 + (o.size ?? 54) * 0.36, font, o.color ?? COL.ink, { align: 'left' });
  ctx.restore();
}

// ------------------------------------------------------------------ S1 0–4: "won't happen again!"
function s1(T) {
  backdrop(T, 0.6);
  dotGrid(0.6);
  const z = lerp(1, 1.04, eIO(inv(0, 4, T)));
  ctx.save(); ctx.translate(W / 2, 900); ctx.scale(z, z); ctx.translate(-W / 2, -900);
  sub(T, '情景演绎 · DRAMATIZATION', 380, 0.0, 3.85, { rate: 400, size: 20, track: 4, alpha: 0.45 });
  text('周一 10:00', W / 2, 490, `500 40px ${MONO}`, COL.gold, { track: 6, alpha: (1 - smooth(3.85, 3.95, T)) * 0.9 });
  text('老板', 236, 830, `700 30px ${MONO}`, COL.gold, { align: 'left', track: 3 });
  chatBubble(T, -0.12, '这个错，上回不是改了？', 'L', 850, { typed: true, size: 54, ar: 60, who: '老', ring: COL.gold, avFill: '#1E3A5F' });
  text('已读', 236, 1018, `400 24px ${SANS}`, COL.mute, { align: 'left', alpha: smooth(1.4, 1.6, T) * 0.8 });
  chatBubble(T, 2.0, '改了！下次一定注意。', 'R', 1100, { size: 60, ar: 60, who: '我', fill: COL.navy2, ring: rgba(INK, 0.7), avFill: '#2A3B55' });
  ctx.restore();
}

// ------------------------------------------------------------------ S2 4–8: two real tickets, one day
function ticket(x, y, w, num, line, a, stamped) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16;
  ctx.fillStyle = COL.paper; ctx.beginPath(); ctx.roundRect(x, y, w, 200, 18); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = stamped ? '#F6D9DA' : '#DDE2EA'; ctx.beginPath(); ctx.roundRect(x, y, w, 70, [18, 18, 0, 0]); ctx.fill();
  text('事故单', x + 36, y + 47, `700 30px ${SANS}`, '#4A5872', { align: 'left' });
  text(num, x + w - 36, y + 47, `700 30px ${MONO}`, '#4A5872', { align: 'right', track: 2 });
  text(line, x + 36, y + 146, `700 38px ${SANS}`, '#1B2A40', { align: 'left' });
  ctx.restore();
}
function s2(T) {
  backdrop(T, 0.5);
  dotGrid(0.4);
  const out = 1 - smooth(7.75, 8.05, T);
  say(T, '上线后一天内', W / 2, 400, { t0: 4.0, t1: 7.7, font: `900 84px ${SERIF}`, track: 16, stagger: 0.06 });
  sub(T, '情景重现 · 依据真实事故单', 480, 4.2, 7.7, { size: 20, track: 4, alpha: 0.45 });
  TICKETS.forEach(([num, line, t0], i) => {
    if (T < t0 - 0.25) return;
    const p = eOut(inv(t0 - 0.25, t0, T));
    ctx.save(); ctx.translate((1 - p) * (i ? 900 : -900), 0); ctx.rotate((i ? 1.2 : -1.2) * Math.PI / 180 * p);
    ticket(140, 640 + i * 260, 780, num, line, out, T >= 7.0);
    ctx.restore();
  });
  if (T >= 7.0) {
    const p = clamp((T - 7.0) / 0.09), s = lerp(2.4, 1, eIn(p));
    ctx.save(); ctx.globalAlpha = clamp(p * 2) * out;
    ctx.translate(540, 1300); ctx.rotate(-8 * Math.PI / 180); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,240,240,0.94)'; ctx.beginPath(); ctx.roundRect(-300, -96, 600, 192, 22); ctx.fill();
    ctx.strokeStyle = COL.red; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(-280, -88, 560, 176, 20); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-264, -72, 528, 144, 14); ctx.stroke();
    text('一天，两处', 0, 36, `900 100px ${SERIF}`, COL.red, { track: 8 });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S3 8–12: fixed, fixed, fixed — and again
function s3(T) {
  const dark = smooth(11.45, 11.55, T);
  backdrop(T, 0.5 * (1 - dark));
  dotGrid(0.4 * (1 - dark));
  if (T < 11.5) {
    const fade = 1 - smooth(11.3, 11.48, T);
    say(T, '每次都修好了：', W / 2, 470, { t0: 8.0, t1: 11.3, fout: 0.15, font: `700 66px ${SERIF}`, track: 4 });
    CHIPS.forEach(([s, t0], i) => {
      if (T < t0) return;
      const p = eBack(clamp((T - t0) / 0.3)), y = 640 + i * 130;
      ctx.save(); ctx.globalAlpha = clamp((T - t0) / 0.1) * fade;
      ctx.translate(W / 2, y); ctx.scale(lerp(0.6, 1, p), lerp(0.6, 1, p));
      ctx.fillStyle = 'rgba(59,224,142,0.12)'; ctx.strokeStyle = rgba([59, 224, 142], 0.7); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-270, -50, 540, 100, 50); ctx.fill(); ctx.stroke();
      text('✓', -205, 20, `700 52px ${SANS}`, COL.green);
      text(s, 35, 20, `700 54px ${SANS}`, COL.ink, { track: 6 });
      ctx.restore();
    });
    say(T, '然后，同一个坑', W / 2, 1110, { t0: 10.0, t1: 11.3, fout: 0.15, font: `700 60px ${SERIF}`, stagger: 0.03 });
    if (T >= 10.0) {
      const p = clamp((T - 10.0) / 0.1), s = lerp(2.0, 1, eOut(p));
      ctx.save(); ctx.globalAlpha = clamp(p * 2) * fade;
      ctx.translate(W / 2, 1320); ctx.scale(s, s);
      text('又来了。', 30, 0, `900 190px ${SERIF}`, COL.gold, { glow: rgba(GOLD, 0.55), glowBlur: 50 });
      ctx.restore();
    }
    sub(T, 'FIXED. FIXED. FIXED. AND AGAIN.', 1420, 10.2, 11.3, { size: 19 });
  }
  if (T >= 11.5) { // the silence before the drop: one gold point waits in the dark
    const k = smooth(11.5, 11.9, T);
    ctx.save(); ctx.shadowColor = COL.gold; ctx.shadowBlur = 40 * k;
    ctx.fillStyle = rgba(GOLD, k); ctx.beginPath(); ctx.arc(W / 2, 840, 6 + 6 * k, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S4–S5 12–22: 1,075 records, 428 repeats
const GSTEP = 20, GX0 = W / 2 - (GCOLS - 1) * GSTEP / 2, GY0 = 620;
function grid(T) {
  const cx = W / 2, cy = GY0 + (GROWS - 1) * GSTEP / 2;
  const gone = smooth(18.0, 18.5, T);
  if (gone >= 1) return;
  for (let i = 0; i < N_ALL; i++) {
    const c = i % GCOLS, r = Math.floor(i / GCOLS), x = GX0 + c * GSTEP, y = GY0 + r * GSTEP;
    const d = Math.hypot(x - cx, y - cy) / 460;
    const p = eOut(clamp((T - 12.0 - d * 0.55) / 0.35));
    if (p <= 0) continue;
    const rep = REPEAT[i] === 1;
    const g = rep ? smooth(14.5 + 0.6 * rnd(i * 13 + 5) * 0.2, 14.62 + 0.6 * rnd(i * 13 + 5) * 0.2, T) : 0;
    const dim = rep ? 0 : smooth(14.5, 14.7, T);
    ctx.save();
    ctx.globalAlpha = p * (1 - gone);
    ctx.fillStyle = g > 0 ? rgba(GOLD, lerp(0.5, 1, g)) : rgba(INK, lerp(0.5, 0.22, dim));
    if (g > 0) { ctx.shadowColor = COL.gold; ctx.shadowBlur = 10 * g; }
    ctx.beginPath(); ctx.arc(x, y, 6.5 * lerp(0.3, 1, p), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
function shareBar(T) { // 16–18: 428 of 1,075
  const a = win(T, 16.0, 17.85, 0.2, 0.2);
  if (a <= 0) return;
  const x = 150, y = 1150, w = 780, h = 56, f = N_REPEAT / N_ALL * eOut(inv(16.1, 16.9, T));
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = COL.gold; ctx.shadowColor = COL.gold; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(1, w * f), h, 12); ctx.fill(); ctx.shadowBlur = 0;
  text('旧错重犯 428', x, y + h + 56, `700 36px ${SANS}`, COL.gold, { align: 'left', alpha: smooth(16.9, 17.1, T) });
  text('事故单 1,075', x + w, y + h + 56, `500 36px ${SANS}`, COL.ink, { align: 'right', alpha: smooth(16.2, 16.4, T) * 0.85 });
  ctx.restore();
}
function s45(T) {
  backdrop(T, 0.7, T > 14.5 ? 0.6 : 0);
  dotGrid(0.3);
  grid(T);
  say(T, '1,075 张事故单。', W / 2, 440, { t0: 12.25, t1: 13.35, fout: 0.15, font: `700 66px ${SERIF}`, track: 2,
    colorAt: (i, ch) => ('1,075'.includes(ch) ? COL.gold : COL.ink) });
  sub(T, '1,075 INCIDENT RECORDS', 510, 12.4, 13.35, { size: 20 });
  say(T, '跟旧错同一个根的，有——', W / 2, 440, { t0: 13.5, t1: 15.8, font: `700 62px ${SERIF}`, track: 2, stagger: 0.035 });
  sub(T, 'HOW MANY SHARE AN OLD ROOT CAUSE?', 510, 13.6, 14.4, { size: 20 });
  sub(T, '428 OF THEM · 40%', 510, 14.6, 15.8, { size: 22, color: COL.gold, alpha: 0.8 });
  if (T >= 14.5 && T < 16.4) { // the big 428
    const p = clamp((T - 14.5) / 0.12), s = lerp(1.8, 1, eOut(p)), a = clamp(p * 2) * (1 - smooth(15.95, 16.3, T));
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(W / 2, 1000); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(10,20,36,0.8)'; ctx.beginPath(); ctx.ellipse(0, -90, 420, 230, 0, 0, Math.PI * 2); ctx.fill();
    text('428', -60, 40, `800 300px ${MONO}`, COL.gold, { glow: rgba(GOLD, 0.6), glowBlur: 60 });
    text('张', 250, 30, `900 110px ${SERIF}`, COL.ink);
    ctx.restore();
  }
  say(T, '不是新错。是旧错重犯。', W / 2, 440, { t0: 16.05, t1: 17.8, fout: 0.25, font: `700 62px ${SERIF}`, stagger: 0.035,
    colorAt: i => (i >= 5 ? COL.gold : COL.ink) });
  sub(T, 'FOUR IN TEN ARE REPEATS.', 510, 16.2, 17.8, { size: 20 });
  shareBar(T);
  say(T, '修好一处，', W / 2, 900, { t0: 18.05, t1: 21.6, font: `900 104px ${SERIF}`, track: 8, stagger: 0.07,
    alpha: T > 20 ? lerp(1, 0.55, smooth(20, 20.3, T)) : 1 });
  say(T, '不等于堵住这个坑。', W / 2, 1090, { t0: 20.0, t1: 21.6, font: `900 100px ${SERIF}`, track: 4, stagger: 0.05, pop: 1.5,
    color: COL.gold, glow: rgba(GOLD, 0.5), glowBlur: 40 });
  sub(T, 'A FIX IS NOT A RULE.', 1190, 20.3, 21.6, { size: 20, color: COL.gold, alpha: 0.7 });
}

// ------------------------------------------------------------------ S6 22–26: enter Cap; hand it to the machine
function spotlight(x, y, k) {
  if (k <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 20, x, y, 620);
  g.addColorStop(0, rgba(GOLD, 0.22 * k)); g.addColorStop(0.5, rgba(GOLD, 0.06 * k)); g.addColorStop(1, 'rgba(240,168,41,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
// The series prop: two gold posts and a lintel behind Cap. In this episode it is the rule board, ruled with lines.
function frameProp(x, y, w, h, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = rgba(GOLD, 0.8); ctx.lineWidth = 6; ctx.shadowColor = COL.gold; ctx.shadowBlur = 24;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h); ctx.lineTo(x + w / 2, y - h); ctx.lineTo(x + w / 2, y);
  ctx.stroke();
  ctx.shadowBlur = 0; ctx.lineWidth = 2; ctx.strokeStyle = rgba(GOLD, 0.35);
  for (let i = 1; i < 6; i++) { const yy = y - h * i / 6; ctx.beginPath(); ctx.moveTo(x - w / 2 + 12, yy); ctx.lineTo(x - w / 2 + 34, yy); ctx.moveTo(x + w / 2 - 12, yy); ctx.lineTo(x + w / 2 - 34, yy); ctx.stroke(); }
  ctx.restore();
}
function s6(T) {
  backdrop(T, 0.8, 0.4);
  dotGrid(0.5);
  sub(T, 'ONCE IS AN ACCIDENT · 错两次，立规矩', 300, 22.0, 24.8, { size: 22, color: COL.gold, alpha: 0.9, track: 3 });
  say(T, '立规矩', W / 2, 470, { t0: 22.05, t1: 24.8, fout: 0.2, font: `900 150px ${SERIF}`, track: 30, stagger: 0.08 });
  text('THE RULE', W / 2, 550, `700 44px ${SLAB}`, COL.gold, { track: 14, alpha: win(T, 22.3, 24.8, 0.3, 0.2) });
  say(T, '出过两次的错，', W / 2, 690, { t0: 23.0, t1: 24.8, fout: 0.2, font: `700 60px ${SERIF}` });
  say(T, '不再交给记性：', W / 2, 780, { t0: 24.0, t1: 24.8, fout: 0.2, font: `700 60px ${SERIF}` });
  if (T >= 25.0) { // 交给机器。
    const p = clamp((T - 25.0) / 0.1), s = lerp(2.2, 1, eOut(p));
    ctx.save(); ctx.globalAlpha = clamp(p * 2) * (1 - smooth(25.75, 26.0, T));
    ctx.translate(W / 2, 640); ctx.scale(s, s);
    text('交给机器。', 40, 0, `900 190px ${SERIF}`, COL.gold, { glow: rgba(GOLD, 0.6), glowBlur: 70 });
    ctx.restore();
    sub(T, 'HAND IT TO THE MACHINE.', 760, 25.1, 25.75, { size: 24, color: COL.gold, alpha: 0.8 });
  }
  const foot = 1460, h = 540;
  spotlight(W / 2, 1180, smooth(22.2, 22.8, T));
  frameProp(W / 2, foot + 10, 560, 720, smooth(22.4, 22.9, T) * 0.9);
  if (T >= 22.0) {
    let pose, y = foot;
    if (T < 22.5) {
      const u = (T - 22.0) / 0.5;
      y = foot + (1 - eOut(u)) * 760; pose = { dy: -0.12 * Math.sin(Math.PI * u), rot: 0, sx: 0.97, sy: 1.05 };
    } else if (T < 25.0) pose = capPose(T, 'hop', 22.5);
    else pose = capPose(T, 'think', 25.0);
    drawCap(W / 2, y, h, pose, 1, 30 * smooth(25.0, 25.2, T));
  }
}

// ------------------------------------------------------------------ S7 26–40: the four moves
const CARD = { x: 150, y: 470, w: 780, h: 700 };
function panel(x, y, w, h, a, o = {}) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = o.fill ?? 'rgba(18,35,59,0.92)'; ctx.strokeStyle = o.stroke ?? rgba(GOLD, 0.3); ctx.lineWidth = o.lw ?? 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r ?? 24); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function stampBox(T, t0, str, x, y, o = {}) {
  if (T < t0) return;
  const p = clamp((T - t0) / 0.09), s = lerp(o.from ?? 2.2, 1, eIn(p));
  const font = `${o.weight ?? 800} ${o.size ?? 96}px ${o.family ?? MONO}`, tw = textW(str, font, o.track ?? 4);
  const c = o.color ?? COL.gold;
  ctx.save(); ctx.globalAlpha = clamp(p * 2) * (o.alpha ?? 1);
  ctx.translate(x, y); ctx.rotate((o.rot ?? -4) * Math.PI / 180); ctx.scale(s, s);
  if (o.bg) { ctx.fillStyle = o.bg; ctx.beginPath(); ctx.roundRect(-tw / 2 - 48, -(o.size ?? 96) * 0.88, tw + 96, (o.size ?? 96) * 1.46, 20); ctx.fill(); }
  ctx.strokeStyle = c; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-tw / 2 - 40, -(o.size ?? 96) * 0.8, tw + 80, (o.size ?? 96) * 1.3, 16); ctx.stroke();
  text(str, 0, (o.size ?? 96) * 0.3, font, c, { track: o.track ?? 4, glow: o.glow ?? rgba(GOLD, 0.4), glowBlur: 20 });
  ctx.restore();
}
function stepHeader(T, s) {
  const [t0, t1, num, title, en, caption, goldFrom] = s;
  const a = win(T, t0, t1 - 0.05, 0.2, 0.2);
  if (a <= 0) return;
  const k = eOut(clamp((T - t0) / 0.3));
  ctx.save(); ctx.globalAlpha = a;
  const chip = `${num} ${title}`, cf = `700 40px ${SERIF}`, cw = textW(chip, cf, 4) + 56;
  ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.roundRect(W / 2 - cw / 2 + (1 - k) * 40, 214, cw, 66, 33); ctx.fill();
  text(chip, W / 2 + (1 - k) * 40, 262, cf, COL.bg, { track: 4 });
  ctx.restore();
  sub(T, en, 318, t0 + 0.05, t1 - 0.05, { size: 20, color: COL.gold, alpha: 0.75 });
  say(T, caption, W / 2, 410, { t0: t0 + 0.1, t1: t1 - 0.1, fout: 0.2, font: `700 52px ${SERIF}`, stagger: 0.03,
    colorAt: i => (i >= goldFrom ? COL.gold : COL.ink) });
}
function stepLedger(T) { // ① 26–29: two tickets, one root
  const a = win(T, 26.0, 28.85, 0.25, 0.2);
  if (a <= 0) return;
  panel(CARD.x, CARD.y, CARD.w, CARD.h, a);
  ctx.save(); ctx.globalAlpha = a;
  text('事故台账 LEDGER', CARD.x + 44, CARD.y + 66, `700 28px ${MONO}`, COL.mute, { align: 'left', track: 3 });
  ctx.restore();
  TICKETS.forEach(([num, line], i) => {
    const t0 = 26.5 + i * 0.5, p = eBack(clamp((T - t0) / 0.3));
    if (T < t0) return;
    const y = CARD.y + 110 + i * 150;
    ctx.save(); ctx.globalAlpha = a * clamp((T - t0) / 0.1);
    ctx.translate(W / 2, y + 60); ctx.scale(lerp(0.7, 1, p), lerp(0.7, 1, p)); ctx.translate(-W / 2, -(y + 60));
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.strokeStyle = T >= 28.0 ? rgba(RED, 0.8) : rgba(INK, 0.15); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(CARD.x + 30, y, CARD.w - 60, 120, 14); ctx.fill(); ctx.stroke();
    text(num, CARD.x + 60, y + 46, `700 26px ${MONO}`, COL.gold, { align: 'left', track: 2 });
    text(line, CARD.x + 60, y + 94, `500 32px ${SANS}`, COL.ink, { align: 'left' });
    ctx.restore();
  });
  if (T >= 27.5) { // both tickets point at one root
    const k = eOut(clamp((T - 27.5) / 0.35)), ry = CARD.y + 470;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = rgba(GOLD, 0.8); ctx.lineWidth = 3;
    [CARD.y + 230, CARD.y + 380].forEach(y0 => {
      ctx.beginPath(); ctx.moveTo(CARD.x + CARD.w - 70, y0); ctx.lineTo(CARD.x + CARD.w - 70, lerp(y0, ry - 40, k)); ctx.stroke();
    });
    ctx.globalAlpha = a * k;
    ctx.fillStyle = rgba(GOLD, 0.14); ctx.beginPath(); ctx.roundRect(CARD.x + 30, ry - 40, CARD.w - 60, 140, 14); ctx.fill();
    text('同一个根', CARD.x + 60, ry + 6, `700 28px ${MONO}`, COL.gold, { align: 'left', track: 3 });
    text(ROOT, CARD.x + 60, ry + 64, `700 34px ${SANS}`, COL.gold, { align: 'left' });
    ctx.restore();
  }
  stampBox(T, 28.0, '错两次', W / 2, CARD.y + 630, { family: SERIF, weight: 900, size: 64, track: 6, rot: 8,
    color: COL.red, glow: rgba(RED, 0.4), alpha: a, bg: 'rgba(40,14,20,0.9)' });
}
function stepRule(T) { // ② 29–32
  const a = win(T, 29.0, 31.9, 0.2, 0.25);
  if (a <= 0) return;
  panel(CARD.x, CARD.y, CARD.w, CARD.h, a, { fill: 'rgba(244,245,248,0.96)', stroke: 'rgba(0,0,0,0)' });
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = COL.navy; ctx.beginPath(); ctx.roundRect(CARD.x, CARD.y, CARD.w, 100, [24, 24, 0, 0]); ctx.fill();
  text('规则 RULE', CARD.x + 44, CARD.y + 63, `700 28px ${MONO}`, COL.gold, { align: 'left', track: 3 });
  ctx.restore();
  stampBox(T, 30.0, 'RULE-016', W / 2, CARD.y + 220, { size: 88, alpha: a, color: '#C7850F' });
  say(T, '有现成的标准件，', W / 2, CARD.y + 380, { t0: 30.2, t1: 31.9, fout: 0.25, font: `700 56px ${SERIF}`, color: COL.bg, blur: 6, alpha: a });
  say(T, '就用标准件。', W / 2, CARD.y + 460, { t0: 30.45, t1: 31.9, fout: 0.25, font: `700 56px ${SERIF}`, color: COL.bg, blur: 6,
    alpha: a });
  [['立于', '2026-10-07'], ['来自', '一天内的 2 处']].forEach(([k, v], i) => {
    const t0 = 31.0 + i * 0.25, p = eOut(clamp((T - t0) / 0.3));
    if (p <= 0) return;
    const y = CARD.y + 580 + i * 64;
    ctx.save(); ctx.globalAlpha = a * p; ctx.translate((1 - p) * 30, 0);
    text(k, CARD.x + 70, y, `500 34px ${SANS}`, '#5A6782', { align: 'left' });
    text(v, CARD.x + 170, y, `700 34px ${i ? SANS : MONO}`, i === 1 ? '#C7850F' : COL.bg, { align: 'left' });
    ctx.restore();
  });
}
function reasonCard(T, i, y) { // ③ one card per beat; its key line underlines half a beat later
  const t0 = R_AT[i], [tag, line, mono] = REASONS[i];
  if (T < t0) return;
  const p = eBack(clamp((T - t0) / 0.3)), u = clamp((T - t0 - 0.5) / 0.25);
  const fly = eIn(clamp((T - 37.0 - i * 0.08) / 0.4)); // ④ the cards clear away
  if (fly >= 1) return;
  ctx.save();
  ctx.globalAlpha = clamp((T - t0) / 0.12) * (1 - fly);
  ctx.translate(CARD.x + CARD.w / 2, y + 85 - fly * 200); ctx.scale(lerp(0.7, 1, p), lerp(0.7, 1, p)); ctx.translate(-CARD.w / 2, -85);
  ctx.fillStyle = COL.bubble; ctx.strokeStyle = u > 0 ? rgba(GOLD, 0.7) : rgba(GOLD, 0.3); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(0, 0, CARD.w, 170, 22); ctx.fill(); ctx.stroke();
  text('Cap', 32, 46, `700 22px ${MONO}`, COL.gold, { align: 'left', track: 2 });
  text(tag, 100, 46, `500 22px ${MONO}`, COL.mute, { align: 'left', track: 1 });
  const gold = 'RULE-016: use the … component when one exists.';
  if (mono) {
    text(line, 32, 98, `500 25px ${MONO}`, '#FF8A8E', { align: 'left' });
    text(gold, 32, 136, `500 25px ${MONO}`, COL.gold, { align: 'left' });
  } else text(line, 32, 116, `500 38px ${SANS}`, COL.ink, { align: 'left' });
  if (u > 0) {
    const w = (mono ? textW(gold, `500 25px ${MONO}`) : textW(line, `500 38px ${SANS}`)) * eOut(u);
    ctx.fillStyle = COL.gold; ctx.fillRect(32, mono ? 146 : 134, w, 4);
  }
  ctx.restore();
}
function stepThird(T) { // ④ 37–40: the third time never reaches the line
  const a = win(T, 37.0, 39.9, 0.2, 0.2);
  if (a <= 0) return;
  panel(CARD.x, CARD.y, CARD.w, CARD.h, a);
  ctx.save(); ctx.globalAlpha = a;
  text('推送前 · 示意', CARD.x + 44, CARD.y + 66, `700 28px ${MONO}`, COL.mute, { align: 'left', track: 3 });
  THIRD.forEach(([t0, label, gold], i) => {
    if (T < t0) return;
    const p = eBack(clamp((T - t0) / 0.25)), y = CARD.y + 120 + i * 130;
    ctx.save(); ctx.globalAlpha = a * clamp((T - t0) / 0.1);
    ctx.translate(CARD.x + 40, y + 50); ctx.scale(lerp(0.8, 1, p), lerp(0.8, 1, p)); ctx.translate(-(CARD.x + 40), -(y + 50));
    ctx.fillStyle = gold ? rgba(GOLD, 0.16) : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(CARD.x + 30, y, CARD.w - 60, 100, 14); ctx.fill();
    if (gold) { ctx.strokeStyle = rgba(GOLD, 0.8); ctx.lineWidth = 3; ctx.stroke(); }
    text(label, CARD.x + 60, y + 64, `${gold ? 700 : 500} 36px ${SANS}`, gold ? COL.gold : rgba(INK, 0.75), { align: 'left' });
    ctx.restore();
  });
  ctx.restore();
  stampBox(T, 38.0, '拦下', CARD.x + CARD.w - 170, CARD.y + 580, { family: SERIF, weight: 900, size: 100, track: 16, rot: -8,
    alpha: a });
  if (T >= 39.0) {
    const q = eBack(clamp((T - 39.0) / 0.3));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 1226); ctx.scale(lerp(0.5, 1, q), lerp(0.5, 1, q));
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.roundRect(-190, -44, 380, 88, 44); ctx.fill();
    text('不靠记性 →', 0, 16, `900 44px ${SERIF}`, COL.bg, { track: 6 });
    ctx.restore();
  }
}
function s7(T) {
  backdrop(T, 0.7, 0.25);
  dotGrid(0.45);
  STEPS.forEach(s => stepHeader(T, s));
  stepLedger(T);
  stepRule(T);
  if (T >= 32.0) {
    const a = 1 - smooth(37.4, 37.6, T);
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; REASONS.forEach((_, i) => reasonCard(T, i, 480 + i * 186)); ctx.restore(); }
  }
  stepThird(T);
  // Cap at the bottom left: think over the ledger, sorry at "twice", idle while the rule is written, hop when it holds
  const foot = 1500, h = 300, x = 225;
  let pose;
  if (T < 28.0) pose = capPose(T, 'think', 25.0);
  else if (T < 29.5) pose = capPose(T, 'sorry', 28.0);
  else if (T >= 38.0) pose = capPose(T, 'hop', 38.0);
  else if (T >= 32.0 && T < 37.0) pose = capPose(T, 'think', 32.0);
  else pose = capPose(T, 'idle', 29.5);
  const enter = eOut(clamp((T - 26.0) / 0.4));
  drawCap(lerp(W / 2, x, enter), lerp(1460, foot, enter), lerp(540, h, enter), pose, 1 - smooth(39.7, 40.0, T));
  STEPS.forEach(([t0, t1, , , , , , line]) => speech(T, t0 + 0.4, t1 - 0.15, 'Cap', line, 370, 1290, { size: 38 }));
}

// ------------------------------------------------------------------ S8 40–48: the numbers
function s8(T) {
  backdrop(T, 0.8, 0.35);
  dotGrid(0.5);
  const out = 1 - smooth(45.8, 46.1, T);
  NUMBERS.forEach(([t0, n, label, en], i) => {
    if (T < t0) return;
    const y = 560 + i * 340, p = eOut(clamp((T - t0) / 0.4)), a = clamp((T - t0) / 0.15) * out;
    const shown = fmt(n * eOut(clamp((T - t0) / 0.45)));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - p) * 40);
    text(shown, 200, y, `800 170px ${MONO}`, COL.gold, { align: 'left', glow: rgba(GOLD, 0.4), glowBlur: 30 });
    ctx.restore();
    say(T, label, 210, y + 76, { t0: t0 + 0.1, t1: 45.8, font: `700 50px ${SERIF}`, align: 'left', stagger: 0.03 });
    sub(T, en, y + 124, t0 + 0.2, 45.8, { size: 18, align: 'left', x: 212, alpha: 0.45, track: 4 });
  });
  if (T >= 46.0) { // 46–48: the summary line, pushed in to white
    const z = lerp(1, 1.12, eIn(inv(46.0, 47.97, T)));
    ctx.save(); ctx.translate(W / 2, 900); ctx.scale(z, z); ctx.translate(-W / 2, -900);
    say(T, '「下次一定注意」，不算数。', W / 2, 920, { t0: 46.0, font: `900 60px ${SERIF}`, stagger: 0.05,
      colorAt: i => (i >= 9 ? COL.gold : COL.ink) });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S9 48–54: the line
function s9(T) {
  ctx.fillStyle = '#05090F'; ctx.fillRect(-40, -40, W + 80, H + 80);
  spotlight(W / 2, 900, smooth(50.9, 51.4, T) * 0.7);
  say(T, '错一次，', W / 2, 820, { t0: 48.2, t1: 50.6, fout: 0.3, font: `700 80px ${SERIF}`, stagger: 0.08 });
  say(T, '是意外。', W / 2, 980, { t0: 49.2, t1: 50.6, fout: 0.3, font: `900 110px ${SERIF}`, stagger: 0.09, track: 10 });
  say(T, '错两次，', W / 2, 820, { t0: 51.0, t1: 53.85, fout: 0.15, font: `900 100px ${SERIF}`, stagger: 0.05, track: 4 });
  say(T, '是没立规矩。', W / 2, 990, { t0: 51.5, t1: 53.85, fout: 0.15, font: `900 110px ${SERIF}`, stagger: 0.05,
    pop: 1.4, color: COL.gold, glow: rgba(GOLD, 0.5), glowBlur: 40, track: 4 });
  sub(T, 'ONCE IS AN ACCIDENT. TWICE IS A MISSING RULE.', 1080, 51.7, 53.85, { size: 20, color: COL.gold, alpha: 0.7, track: 3 });
  say(T, '记下来 · 立规矩 · 交给机器', W / 2, 1200, { t0: 52.5, t1: 53.85, fout: 0.15, font: `700 54px ${SERIF}`, stagger: 0.04 });
}

// ------------------------------------------------------------------ S10 54–60: title, Cap waves
function s10(T) {
  backdrop(T, 0.9, 0.5);
  dotGrid(0.5);
  spotlight(W / 2, 1250, 0.9);
  sub(T, 'AI 工厂 · 第 4 集', 290, 54.0, 60, { size: 26, color: COL.gold, alpha: 0.9 });
  say(T, '立规矩', W / 2 + 15, 500, { t0: 54.05, font: `900 190px ${SERIF}`, track: 30, stagger: 0.09,
    glow: rgba(GOLD, 0.35), glowBlur: 40 });
  text('THE RULE', W / 2, 590, `700 48px ${SLAB}`, COL.gold, { track: 16, alpha: smooth(54.4, 54.8, T) });
  say(T, '你的公司，也可以让 AI 记住每一个坑。', W / 2, 720, { t0: 54.8, font: `500 42px ${SANS}`, stagger: 0.03 });
  say(T, '机器做工，人做主。', W / 2, 810, { t0: 55.6, font: `700 48px ${SERIF}`, color: COL.gold, stagger: 0.05, track: 6 });
  if (T >= 56.4) {
    const a = smooth(56.4, 56.8, T), f = `500 34px ${SANS}`, s = '关注我 · 下一集《发车》', w = textW(s, f) + 70;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = rgba(GOLD, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 860, w, 70, 35); ctx.stroke();
    text(s, W / 2, 907, f, COL.ink);
    ctx.restore();
  }
  const foot = 1480, h = 440;
  frameProp(W / 2, foot + 10, 480, 520, smooth(54.0, 54.4, T) * 0.6);
  const pose = T < 54.5 ? capPose(T, 'idle', 54.0) : T < 57.5 ? capPose(T, 'wave', 54.5) : capPose(T, 'wave', 57.5);
  drawCap(W / 2, foot, h, pose, smooth(54.0, 54.3, T), 20);
}

// ------------------------------------------------------------------ main
function renderFrame(T, frame = Math.round(T * FPS), opts = {}) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  const [sx, sy] = shake(T);
  ctx.translate(sx, sy);
  if (T < 4.0) s1(T);
  else if (T < 8.0) s2(T);
  else if (T < 12.0) s3(T);
  else if (T < 22.0) s45(T);
  else if (T < 26.0) s6(T);
  else if (T < 40.0) s7(T);
  else if (T < 48.0) s8(T);
  else if (T < 54.0) s9(T);
  else s10(T);
  ctx.restore();
  if (!opts.noPost) post(T, frame);
}

// Load every glyph and the Cap image before the first frame.
const ALL_TEXT = Object.values(STR).flat().join('');
async function ready() {
  const specs = [`600 40px ${SERIF}`, `700 40px ${SERIF}`, `900 40px ${SERIF}`, `400 40px ${SANS}`, `500 40px ${SANS}`,
    `700 40px ${SANS}`, `400 40px ${MONO}`, `500 40px ${MONO}`, `700 40px ${MONO}`, `800 40px ${MONO}`,
    `500 40px ${SLAB}`, `700 40px ${SLAB}`];
  const ascii = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+-/<>()[]{}.,:;\'"_=!?—·✓✗≠→ ';
  await Promise.all(specs.map(s => document.fonts.load(s, ALL_TEXT + ascii)));
  await document.fonts.ready;
  await CAP.decode();
  const missing = specs.filter(s => !document.fonts.check(s, ALL_TEXT));
  return { missing: missing, faces: [...document.fonts].filter(f => f.status === 'loaded').length };
}
// Cover (封面): Cap at the rule board + the hook. Key text stays inside the centered 3:4 crop (y 240–1680).
function renderCover() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  backdrop(56, 1, 0.5); dotGrid(0.5); spotlight(W / 2, 1330, 1);
  text('AI 工厂 第 4 集', W / 2, 320, `500 32px ${MONO}`, COL.gold, { track: 8 });
  text('立规矩', W / 2 + 18, 560, `900 230px ${SERIF}`, COL.ink, { track: 36, glow: rgba(GOLD, 0.45), glowBlur: 60 });
  text('这个错，上回不是改了？', W / 2, 720, `900 68px ${SERIF}`, COL.ink);
  text('错两次，是没立规矩', W / 2, 820, `900 66px ${SERIF}`, COL.gold);
  text('1,075 张事故单，428 张是旧错重犯', W / 2, 900, `500 36px ${SANS}`, 'rgba(244,245,248,0.8)');
  frameProp(W / 2, 1610, 600, 640, 0.75);
  drawCap(W / 2, 1600, 560, { dy: 0, rot: 0, sx: 1, sy: 1 }, 1, 24);
  ctx.restore();
  post(56, 3);
}
window.renderCover = renderCover;
window.renderFrame = renderFrame;
window.filmReady = ready();
window.FILM = { W, H, FPS, DURATION };
const qs = new URLSearchParams(location.search);
if (qs.has('t')) window.filmReady.then(() => renderFrame(parseFloat(qs.get('t'))));
