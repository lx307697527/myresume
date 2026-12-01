'use strict';
// 接单员 / THE INTAKE — AI 工厂 第 2 集. A 60 s vertical film rendered frame by frame.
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

// ------------------------------------------------------------------ data (measured in the company repository, 2026-12-01)
// 210 defect tickets were read one by one on 2026-11-27; 2 of them were the business changing its mind afterwards;
// 102 of them (yes + partly) trace back to an unclear requirement; weighted to all 1,043 tickets that is about 39%.
// The question bank that came out of it has 14 questions. 1,013 numbered feature spec folders exist today.
const N_READ = 210, N_CHANGED = 2, N_REQ = 102;
const BOARD = ['FEAT-1246', 'FEAT-1249', 'FEAT-1259', 'FEAT-1267', 'FEAT-1274', 'FEAT-1280'];
const QS = [ // [bank topic, question, recommended answer] — real question-bank topics, asked about a quote feature
  ['Q01 · 现有做法', 'Excel 里有的，新系统一样不能少？', '推荐：逐项对照，一样不少'],
  ['Q06 · 异常情况', '客户砍价、改数量，报价单怎么办？', '推荐：出新版本，旧版留底'],
  ['Q08 · 谁看谁改', '谁能看报价？谁能改价格？', '推荐：看和改，一起定到人'],
  ['Q07 · 出错时', '发送失败了，屏幕上说什么？', '推荐：写明原因和下一步'],
];
const Q_AT = [32.5, 33.5, 34.5, 35.5]; // each card pops on a beat; its answer is clicked half a bar later
const GRUMBLES = [
  ['老板又改需求了。', 0.18, 700, -3], ['又改了？', 0.80, 830, 2], ['上周不是这么说的……', 0.26, 980, -2],
  ['需求又变了', 0.74, 1120, 3], ['老板，又改需求了。', 0.42, 1290, -1],
];
const GRUMBLE_AT = [9.0, 9.5, 10.0, 10.5, 11.0];
const STEPS = [ // [t0, t1, number, title, english, caption, what Cap says]
  [26.0, 29.0, '①', '先查重', 'CHECK THE BOARD', '这活儿，是不是已经有人在做？', '我先查查。'],
  [29.0, 32.0, '②', '编个号', 'NUMBER IT', '一句话，变成一张有编号的工单。', '编号，归档。'],
  [32.0, 37.0, '③', '追问到底', 'ASK EVERYTHING', '每题带推荐答案，你只管点。', '我来问，你来点。'],
  [37.0, 40.0, '④', '写下来', 'WRITE IT DOWN', '答案写进档案，不靠记性。', '记下来了。'],
];
const NUMBERS = [ // [t, big, label, sub]
  [40.0, '14', '道必问题', 'FROM THE REWORK TICKETS, BACKWARDS'],
  [41.5, '约4成', '返工，和「没问清」有关', '1,043 DEFECT TICKETS · SAMPLED · WEIGHTED'],
  [43.0, '1,013', '份需求档案，张张有编号', 'NUMBERED SPECS · 2026-12-01'],
];
// Every string the film draws, so ready() can load each glyph before frame one.
const STR = {
  s1: ['情景演绎 · DRAMATIZATION', '周一 09:00', '老板', '做个报价功能。', '好的老板！', '已读', '老', '我'],
  s2: ['三天后', '72:00:00', '报价单 QUOTE', '不是我要的'],
  s3: ['然后，所有人都会说：', ...GRUMBLES.map(g => g[0])],
  s4: ['我们翻了 210 张返工单。', '真正因为「改主意」的——', '2', '张', '210 REWORK TICKETS, READ ONE BY ONE',
    'ONLY 2 WERE A CHANGE OF MIND'],
  s5: ['其中 102 张，和「没问清」有关。', '102 TRACE BACK TO A QUESTION NOBODY ASKED', '不是你变卦。', '是没人问你。'],
  s6: ['STATION 01 · 第 1 号 AI 工位', '接单员', 'THE INTAKE', '它不写代码，', '只做一件事：', '问。'],
  s7: [...STEPS.flatMap(s => s.slice(2)), 'Cap', '工单板 BOARD', ...BOARD, '没有重复 · 新需求 ✓', '“做个报价功能。”', 'FEAT-1274',
    '状态', '待追问', '开工', '问清楚之后', ...QS.flat(), '需求档案 SPEC', '问清楚了', '开工 →'],
  s8: [...NUMBERS.flatMap(n => [n[1], n[2], n[3]]), '从一句话，到一张问清楚的工单。'],
  s9: ['最贵的两个字，', '是「好的」。', '先问到底，再动手。', '机器来问，你来拍板。'],
  s10: ['AI 工厂 · 第 2 集', '接单员', 'THE INTAKE', '你的公司，也可以有一个 AI 接单员。', '机器做工，人做主。',
    '关注我 · 下一集《质检门》', '中小企业 AI 落地', '老板又改需求了？', '210 张返工单，改主意的只有 2 张',
    'AI 工厂 第 2 集', '不是你变卦，是没人问你'],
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
  [4.0, 10, 0.12], [7.0, 26, 0.25], [9.0, 3, 0.08], [9.5, 3, 0.08], [10.0, 4, 0.08], [10.5, 4, 0.08], [11.0, 6, 0.1],
  [12.0, 30, 0.32], [14.5, 22, 0.28], [20.0, 16, 0.25], [22.5, 6, 0.12], [25.0, 18, 0.25], [30.0, 12, 0.18],
  [38.0, 14, 0.2], [40.0, 8, 0.12], [41.5, 8, 0.12], [43.0, 8, 0.12], [51.0, 16, 0.25],
];
const FLASHES = [ // [time, rgb, peak alpha, decay s]
  [4.0, INK, 0.10, 0.1], [7.0, RED, 0.22, 0.18], [12.0, [255, 250, 240], 1.0, 0.16], [14.5, GOLD, 0.28, 0.22],
  [20.0, GOLD, 0.12, 0.25], [25.0, GOLD, 0.22, 0.22], [30.0, GOLD, 0.10, 0.15], [38.0, GOLD, 0.16, 0.2],
  [51.0, GOLD, 0.14, 0.22],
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

// ------------------------------------------------------------------ S1 0–4: one sentence
function s1(T) {
  backdrop(T, 0.6);
  dotGrid(0.6);
  const z = lerp(1, 1.04, eIO(inv(0, 4, T)));
  ctx.save(); ctx.translate(W / 2, 900); ctx.scale(z, z); ctx.translate(-W / 2, -900);
  sub(T, '情景演绎 · DRAMATIZATION', 380, 0.0, 3.85, { rate: 400, size: 20, track: 4, alpha: 0.45 });
  text('周一 09:00', W / 2, 490, `500 40px ${MONO}`, COL.gold, { track: 6, alpha: (1 - smooth(3.85, 3.95, T)) * 0.9 });
  {
    const a = 1;
    text('老板', 236, 830, `700 30px ${MONO}`, COL.gold, { align: 'left', track: 3, alpha: a });
  }
  chatBubble(T, -0.12, '做个报价功能。', 'L', 850, { typed: true, size: 76, ar: 60, who: '老', ring: COL.gold, avFill: '#1E3A5F' });
  text('已读', 236, 1040, `400 24px ${SANS}`, COL.mute, { align: 'left', alpha: smooth(1.4, 1.6, T) * 0.8 });
  chatBubble(T, 2.0, '好的老板！', 'R', 1100, { size: 76, ar: 60, who: '我', fill: COL.navy2, ring: rgba(INK, 0.7), avFill: '#2A3B55' });
  ctx.restore();
}

// ------------------------------------------------------------------ S2 4–8: three days later
function quoteDoc(x, y, w, h, rot, a) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot * Math.PI / 180); ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = COL.paper; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#DDE2EA'; ctx.fillRect(x, y, w, 90);
  text('报价单 QUOTE', x + 40, y + 58, `700 30px ${MONO}`, '#4A5872', { align: 'left', track: 2 });
  ctx.fillStyle = '#C9D0DB';
  for (let i = 0; i < 5; i++) {
    const ry = y + 150 + i * 74;
    ctx.fillRect(x + 40, ry, 120 + 60 * rnd(i * 5), 20);
    ctx.fillRect(x + w - 40 - 140, ry, 140, 20);
    ctx.fillStyle = '#E4E8EF'; ctx.fillRect(x + 40, ry + 44, w - 80, 2); ctx.fillStyle = '#C9D0DB';
  }
  ctx.fillStyle = '#AEB8C8'; ctx.fillRect(x + w - 300, y + h - 90, 260, 34);
  ctx.restore();
}
function s2(T) {
  backdrop(T, 0.5);
  dotGrid(0.4);
  const out = 1 - smooth(7.75, 8.05, T);
  say(T, '三天后', W / 2, 400, { t0: 4.0, t1: 7.7, font: `900 92px ${SERIF}`, track: 24, stagger: 0.06, color: COL.ink });
  const hrs = Math.floor(72 * eOut(inv(4.05, 5.0, T)));
  const mins = T < 5.0 ? Math.floor(rnd(Math.floor(T * 30)) * 60) : 0;
  text(`${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`, W / 2, 590, `800 120px ${MONO}`,
    T < 5.0 ? COL.ink : COL.gold, { track: 4, alpha: smooth(4.0, 4.1, T) * out * (T > 6 ? 0.45 : 1) });
  if (T >= 5.9) {
    const p = eOut(inv(5.9, 6.4, T));
    quoteDoc(190, lerp(1500, 740, p), 700, 640, lerp(6, -2, p), out);
  }
  if (T >= 7.0) {
    const p = clamp((T - 7.0) / 0.09), s = lerp(2.4, 1, eIn(p));
    ctx.save(); ctx.globalAlpha = clamp(p * 2) * out;
    ctx.translate(540, 1060); ctx.rotate(-12 * Math.PI / 180); ctx.scale(s, s);
    ctx.strokeStyle = COL.red; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(-300, -88, 600, 176, 20); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-284, -72, 568, 144, 14); ctx.stroke();
    text('不是我要的', 0, 36, `900 104px ${SERIF}`, COL.red, { track: 8 });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S3 8–12: "the boss changed it again"
function s3(T) {
  const dark = smooth(11.45, 11.55, T);
  backdrop(T, 0.5 * (1 - dark));
  dotGrid(0.4 * (1 - dark));
  if (T < 11.5) {
    say(T, '然后，所有人都会说：', W / 2, 460, { t0: 8.0, t1: 11.3, fout: 0.15, font: `700 62px ${SERIF}`, track: 4 });
    sub(T, 'AND THEN EVERYONE SAYS', 530, 8.2, 11.3, { size: 20 });
    GRUMBLES.forEach(([s, fx, y, rot], i) => {
      const side = fx < 0.5 ? 'L' : 'R';
      chatBubble(T, GRUMBLE_AT[i], s, side, y, { size: 56, ar: 48, rot, alpha: 1 - smooth(11.3, 11.48, T) });
    });
  }
  // the silence before the drop: one gold point waits in the dark
  if (T >= 11.5) {
    const k = smooth(11.5, 11.9, T);
    ctx.save(); ctx.shadowColor = COL.gold; ctx.shadowBlur = 40 * k;
    ctx.fillStyle = rgba(GOLD, k); ctx.beginPath(); ctx.arc(W / 2, 980, 6 + 6 * k, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S4–S5 12–22: 210 tickets, 2 changed minds
const GCOLS = 14, GROWS = 15, GSTEP = 52, GX0 = W / 2 - (GCOLS - 1) * GSTEP / 2, GY0 = 660;
const CHANGED = [96, 153];                      // the two changed-mind tickets
const REQSET = (() => {                          // 102 requirement-related tickets, the two included
  const s = new Set(CHANGED), order = [...Array(N_READ).keys()].sort((a, b) => rnd(a * 31 + 7) - rnd(b * 31 + 7));
  for (const i of order) { if (s.size >= N_REQ) break; s.add(i); }
  return s;
})();
function grid(T) {
  const appear = 12.0, cx = W / 2, cy = GY0 + (GROWS - 1) * GSTEP / 2;
  const gone = smooth(18.0, 18.6, T);
  if (gone >= 1) return;
  for (let i = 0; i < N_READ; i++) {
    const c = i % GCOLS, r = Math.floor(i / GCOLS);
    const x = GX0 + c * GSTEP, y = GY0 + r * GSTEP;
    const d = Math.hypot(x - cx, y - cy) / 520;
    const p = eOut(clamp((T - appear - d * 0.55) / 0.35));
    if (p <= 0) continue;
    const changed = CHANGED.includes(i), req = REQSET.has(i);
    let col = INK, a = 0.5, rad = 13;
    const dim = smooth(14.5, 14.7, T) * (1 - smooth(15.9, 16.3, T));
    if (changed) {
      const g = smooth(14.5, 14.62, T);
      col = g > 0 ? GOLD : INK; a = lerp(0.5, 1, g); rad = lerp(13, 19, g);
    } else {
      a = lerp(0.5, 0.1, dim);
      const lit = req ? smooth(16.0 + rnd(i) * 0.6, 16.25 + rnd(i) * 0.6, T) : 0;
      if (lit > 0) { a = lerp(a, 0.95, lit); col = INK; }
      else if (T > 16.0) a = lerp(a, 0.14, smooth(16.0, 16.4, T));
    }
    ctx.save();
    ctx.globalAlpha = a * p * (1 - gone);
    if (changed && T >= 14.5) { ctx.shadowColor = COL.gold; ctx.shadowBlur = 30; }
    ctx.fillStyle = rgba(col, 1);
    ctx.beginPath(); ctx.arc(x, y, rad * lerp(0.3, 1, p), 0, Math.PI * 2); ctx.fill();
    if (!changed && req && T > 16.0) {
      ctx.globalAlpha *= 0.9; ctx.strokeStyle = rgba(GOLD, 0.6); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, rad + 5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}
function s45(T) {
  backdrop(T, 0.7, T > 14.5 ? 0.6 : 0);
  dotGrid(0.3);
  grid(T);
  say(T, '我们翻了 210 张返工单。', W / 2, 440, { t0: 12.25, t1: 13.35, fout: 0.15, font: `700 64px ${SERIF}`, track: 2,
    colorAt: (i, ch) => ('210'.includes(ch) ? COL.gold : COL.ink) });
  sub(T, 'WE READ 210 REWORK TICKETS, ONE BY ONE', 510, 12.4, 13.35, { size: 20 });
  say(T, '真正因为「改主意」的——', W / 2, 440, { t0: 13.5, t1: 15.8, font: `700 64px ${SERIF}`, track: 2 });
  sub(T, 'HOW MANY WERE A CHANGE OF MIND?', 510, 13.6, 14.4, { size: 20 });
  sub(T, 'ONLY 2 WERE A CHANGE OF MIND', 510, 14.6, 15.8, { size: 20, color: COL.gold, alpha: 0.75 });
  // the big 2
  if (T >= 14.5 && T < 16.4) {
    const p = clamp((T - 14.5) / 0.12), s = lerp(1.8, 1, eOut(p)), a = clamp(p * 2) * (1 - smooth(15.95, 16.3, T));
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(W / 2, 1080); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(10,20,36,0.72)'; ctx.beginPath(); ctx.ellipse(0, -110, 330, 260, 0, 0, Math.PI * 2); ctx.fill();
    text('2', -40, 40, `900 420px ${SERIF}`, COL.gold, { glow: rgba(GOLD, 0.6), glowBlur: 60 });
    text('张', 130, 30, `900 110px ${SERIF}`, COL.ink);
    ctx.restore();
  }
  // S5 16–22
  say(T, '其中 102 张，和「没问清」有关。', W / 2, 440, { t0: 16.05, t1: 17.8, fout: 0.25, font: `700 60px ${SERIF}`,
    colorAt: (i, ch) => ('102'.includes(ch) ? COL.gold : COL.ink) });
  sub(T, '102 TRACE BACK TO A QUESTION NOBODY ASKED', 510, 16.2, 17.8, { size: 19 });
  say(T, '不是你变卦。', W / 2, 900, { t0: 18.05, t1: 21.6, font: `900 104px ${SERIF}`, track: 8, stagger: 0.07,
    alpha: T > 20 ? lerp(1, 0.55, smooth(20, 20.3, T)) : 1 });
  say(T, '是没人问你。', W / 2, 1090, { t0: 20.0, t1: 21.6, font: `900 128px ${SERIF}`, track: 8, stagger: 0.05, pop: 1.5,
    color: COL.gold, glow: rgba(GOLD, 0.5), glowBlur: 40 });
  sub(T, "YOU DIDN'T CHANGE YOUR MIND. NOBODY ASKED YOU.", 1190, 20.3, 21.6, { size: 19, color: COL.gold, alpha: 0.7 });
}

// ------------------------------------------------------------------ S6 22–26: enter Cap, the first AI station
function spotlight(x, y, k) {
  if (k <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 20, x, y, 620);
  g.addColorStop(0, rgba(GOLD, 0.22 * k)); g.addColorStop(0.5, rgba(GOLD, 0.06 * k)); g.addColorStop(1, 'rgba(240,168,41,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function s6(T) {
  backdrop(T, 0.8, 0.4);
  dotGrid(0.5);
  const titleOut = 1 - smooth(24.85, 25.1, T);
  sub(T, 'STATION 01 · 第 1 号 AI 工位', 300, 22.0, 24.8, { size: 24, color: COL.gold, alpha: 0.9 });
  say(T, '接单员', W / 2, 470, { t0: 22.05, t1: 24.8, fout: 0.2, font: `900 150px ${SERIF}`, track: 30, stagger: 0.08 });
  text('THE INTAKE', W / 2, 550, `700 44px ${SLAB}`, COL.gold, { track: 14, alpha: win(T, 22.3, 24.8, 0.3, 0.2) });
  say(T, '它不写代码，', W / 2, 690, { t0: 23.0, t1: 24.8, fout: 0.2, font: `700 60px ${SERIF}` });
  say(T, '只做一件事：', W / 2, 780, { t0: 24.0, t1: 24.8, fout: 0.2, font: `700 60px ${SERIF}` });
  // 25.0 — 问。
  if (T >= 25.0) {
    const p = clamp((T - 25.0) / 0.1), s = lerp(2.2, 1, eOut(p));
    ctx.save(); ctx.globalAlpha = clamp(p * 2) * (1 - smooth(25.75, 26.0, T));
    ctx.translate(W / 2, 640); ctx.scale(s, s);
    text('问。', 40, 0, `900 300px ${SERIF}`, COL.gold, { glow: rgba(GOLD, 0.6), glowBlur: 70, track: 0 });
    ctx.restore();
    sub(T, 'IT ASKS.', 760, 25.1, 25.75, { size: 26, color: COL.gold, alpha: 0.8 });
  }
  // Cap rises into the light and lands on the beat at 22.5
  const foot = 1460, h = 540;
  spotlight(W / 2, 1180, smooth(22.2, 22.8, T));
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
  ctx.save(); ctx.globalAlpha = clamp(p * 2) * (o.alpha ?? 1);
  ctx.translate(x, y); ctx.rotate((o.rot ?? -4) * Math.PI / 180); ctx.scale(s, s);
  ctx.strokeStyle = o.color ?? COL.gold; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-tw / 2 - 40, -(o.size ?? 96) * 0.8, tw + 80, (o.size ?? 96) * 1.3, 16); ctx.stroke();
  text(str, 0, (o.size ?? 96) * 0.3, font, o.color ?? COL.gold, { track: o.track ?? 4, glow: rgba(GOLD, 0.4), glowBlur: 20 });
  ctx.restore();
}
function stepHeader(T, s) {
  const [t0, t1, num, title, en, caption] = s;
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
    colorAt: (i, ch) => (s[2] === '③' && i >= 8 ? COL.gold : COL.ink) });
}
function stepBoard(T) { // ① 26–29
  const a = win(T, 26.0, 28.85, 0.25, 0.2);
  if (a <= 0) return;
  panel(CARD.x, CARD.y, CARD.w, CARD.h, a);
  ctx.save(); ctx.globalAlpha = a;
  text('工单板 BOARD', CARD.x + 44, CARD.y + 66, `700 28px ${MONO}`, COL.mute, { align: 'left', track: 3 });
  const scan = Math.floor(clamp((T - 26.3) / 1.6) * BOARD.length * 2) % (BOARD.length + 1);
  BOARD.forEach((id, i) => {
    const y = CARD.y + 130 + i * 84, p = eOut(clamp((T - 26.1 - i * 0.06) / 0.3));
    ctx.globalAlpha = a * p * (T > 28.0 ? lerp(1, 0.35, smooth(28.0, 28.2, T)) : 1);
    const hot = T >= 26.3 && T < 28.0 && i === scan;
    ctx.fillStyle = hot ? rgba(GOLD, 0.18) : 'rgba(255,255,255,0.04)';
    ctx.beginPath(); ctx.roundRect(CARD.x + 30, y, CARD.w - 60, 64, 12); ctx.fill();
    text(id, CARD.x + 60, y + 43, `700 30px ${MONO}`, hot ? COL.gold : COL.ink, { align: 'left' });
    ctx.fillStyle = rgba(MUTE, 0.35);
    ctx.fillRect(CARD.x + 290, y + 24, 140 + 230 * rnd(i * 13 + 3), 16);
    text(hot ? '≠' : '', CARD.x + CARD.w - 70, y + 44, `700 32px ${MONO}`, COL.gold);
  });
  ctx.restore();
  if (T >= 28.0) {
    const p = eBack(clamp((T - 28.0) / 0.3));
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(W / 2, CARD.y + CARD.h - 70); ctx.scale(lerp(0.6, 1, p), lerp(0.6, 1, p));
    ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.roundRect(-250, -40, 500, 80, 40); ctx.fill();
    text('没有重复 · 新需求 ✓', 0, 13, `700 36px ${SANS}`, COL.bg);
    ctx.restore();
  }
}
function stepNumber(T) { // ② 29–32
  const a = win(T, 29.0, 31.9, 0.2, 0.25);
  if (a <= 0) return;
  panel(CARD.x, CARD.y, CARD.w, CARD.h, a, { fill: 'rgba(244,245,248,0.96)', stroke: 'rgba(0,0,0,0)' });
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = COL.navy; ctx.beginPath(); ctx.roundRect(CARD.x, CARD.y, CARD.w, 100, [24, 24, 0, 0]); ctx.fill();
  text('工单 WORK ORDER', CARD.x + 44, CARD.y + 63, `700 28px ${MONO}`, COL.gold, { align: 'left', track: 3 });
  ctx.restore();
  say(T, '“做个报价功能。”', W / 2, CARD.y + 230, { t0: 29.3, t1: 31.9, fout: 0.25, font: `700 60px ${SERIF}`, color: COL.bg,
    blur: 6, alpha: a });
  stampBox(T, 30.0, 'FEAT-1274', W / 2, CARD.y + 410, { size: 92, alpha: a, color: '#C7850F' });
  [['状态', '待追问'], ['开工', '问清楚之后']].forEach(([k, v], i) => {
    const t0 = 31.0 + i * 0.25, p = eOut(clamp((T - t0) / 0.3));
    if (p <= 0) return;
    const y = CARD.y + 560 + i * 70;
    ctx.save(); ctx.globalAlpha = a * p; ctx.translate((1 - p) * 30, 0);
    text(k, CARD.x + 70, y, `500 36px ${SANS}`, '#5A6782', { align: 'left' });
    text(v, CARD.x + 200, y, `700 36px ${SANS}`, i === 0 ? '#C7850F' : COL.bg, { align: 'left' });
    ctx.restore();
  });
}
function qCard(T, i, y) { // ③ one question; recommended answer clicked half a bar later
  const t0 = Q_AT[i], [tag, q, ans] = QS[i];
  if (T < t0) return;
  const p = eBack(clamp((T - t0) / 0.3)), click = T >= t0 + 0.5, cp = clamp((T - t0 - 0.5) / 0.15);
  // ④ the cards fly into the folder
  const fly = eIn(clamp((T - 37.0 - i * 0.12) / 0.5));
  const fx = lerp(CARD.x, W / 2 - 120, fly), fy = lerp(y, 760, fly), fs = lerp(1, 0.3, fly);
  if (fly >= 1) return;
  ctx.save();
  ctx.globalAlpha = clamp((T - t0) / 0.12) * (1 - fly * fly);
  ctx.translate(fx + CARD.w / 2, fy + 85); ctx.scale(lerp(0.7, 1, p) * fs, lerp(0.7, 1, p) * fs); ctx.translate(-CARD.w / 2, -85);
  ctx.fillStyle = COL.bubble; ctx.strokeStyle = click ? rgba(GOLD, 0.7) : rgba(GOLD, 0.3); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(0, 0, CARD.w, 170, 22); ctx.fill(); ctx.stroke();
  text('Cap', 32, 40, `700 22px ${MONO}`, COL.gold, { align: 'left', track: 2 });
  text(tag, 100, 40, `500 22px ${MONO}`, COL.mute, { align: 'left', track: 1 });
  text(q, 32, 92, `500 38px ${SANS}`, COL.ink, { align: 'left' });
  const af = `700 28px ${SANS}`, aw = textW(ans, af) + 80;
  ctx.fillStyle = click ? rgba(GOLD, lerp(0.15, 1, cp)) : rgba(GOLD, 0.12);
  ctx.strokeStyle = COL.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(32, 112, aw, 44, 22); ctx.fill(); ctx.stroke();
  text((click ? '✓ ' : '') + ans, 32 + 26, 143, af, click && cp > 0.5 ? COL.bg : COL.gold, { align: 'left' });
  // the tap
  if (T >= t0 + 0.38 && T < t0 + 0.9) {
    const u = (T - t0 - 0.38) / 0.52, tx = 32 + aw - 60, ty = 134;
    ctx.globalAlpha *= 1 - u;
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tx, ty, 14 + 40 * eOut(u), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(tx, ty, 12 * (1 - u), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function stepFile(T) { // ④ 37–40
  const a = win(T, 37.0, 39.9, 0.3, 0.2);
  if (a <= 0) return;
  const cx = W / 2, cy = 800, p = eBack(clamp((T - 37.0) / 0.4));
  ctx.save(); ctx.globalAlpha = a;
  ctx.translate(cx, cy); ctx.scale(lerp(0.6, 1, p), lerp(0.6, 1, p));
  ctx.fillStyle = '#C7850F'; ctx.beginPath(); ctx.roundRect(-260, -200, 200, 60, [18, 18, 0, 0]); ctx.fill();
  ctx.fillStyle = COL.gold; ctx.beginPath(); ctx.roundRect(-260, -160, 520, 360, 22); ctx.fill();
  ctx.fillStyle = 'rgba(10,20,36,0.18)'; ctx.fillRect(-220, -100, 440, 4);
  text('需求档案 SPEC', 0, 40, `800 50px ${SANS}`, COL.bg, { track: 2 });
  ctx.restore();
  stampBox(T, 38.0, '问清楚了', cx, cy + 300, { family: SERIF, weight: 900, size: 88, track: 10, rot: -6 });
  if (T >= 39.0) {
    const q = eBack(clamp((T - 39.0) / 0.3));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, 1220); ctx.scale(lerp(0.5, 1, q), lerp(0.5, 1, q));
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.roundRect(-150, -44, 300, 88, 44); ctx.fill();
    text('开工 →', 0, 16, `900 44px ${SERIF}`, COL.bg, { track: 6 });
    ctx.restore();
  }
}
function s7(T) {
  backdrop(T, 0.7, 0.25);
  dotGrid(0.45);
  STEPS.forEach(s => stepHeader(T, s));
  stepBoard(T);
  stepNumber(T);
  if (T >= 32.0) {
    const a = 1 - smooth(39.6, 39.95, T);
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; QS.forEach((_, i) => qCard(T, i, 480 + i * 186)); ctx.restore(); }
  }
  stepFile(T);
  // Cap at the bottom left, saying one short line per move
  const foot = 1500, h = 300, x = 225;
  let pose;
  if (T < 26.4) pose = capPose(T, 'think', 25.0);
  else if (T >= 39.0) pose = capPose(T, 'hop', 39.0);
  else if (T >= 32.0 && T < 37.0) pose = capPose(T, 'think', 32.0);
  else if (T >= 28.0 && T < 29.0) pose = capPose(T, 'hop', 28.0);
  else pose = capPose(T, 'idle', 26.0);
  const enter = eOut(clamp((T - 26.0) / 0.4));
  drawCap(lerp(W / 2, x, enter), lerp(1460, foot, enter), lerp(540, h, enter), pose, 1 - smooth(39.7, 40.0, T));
  STEPS.forEach(([t0, t1, , , , , line]) => speech(T, t0 + 0.4, t1 - 0.15, 'Cap', line, 370, 1290, { size: 38 }));
}

// ------------------------------------------------------------------ S8 40–48: the numbers
function s8(T) {
  backdrop(T, 0.8, 0.35);
  dotGrid(0.5);
  const out = 1 - smooth(45.8, 46.1, T);
  NUMBERS.forEach(([t0, big, label, en], i) => {
    if (T < t0) return;
    const y = 560 + i * 340, p = eOut(clamp((T - t0) / 0.4)), a = clamp((T - t0) / 0.15) * out;
    let shown = big;
    if (big === '1,013') shown = fmt(1013 * eOut(clamp((T - t0) / 0.5)));
    else if (big === '14') shown = String(Math.round(14 * eOut(clamp((T - t0) / 0.4))));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - p) * 40);
    const bigFont = big === '约4成' ? `900 150px ${SERIF}` : `800 170px ${MONO}`;
    if (big === '约4成') {
      text('约', 210, y, `900 70px ${SERIF}`, COL.ink, { align: 'left' });
      text('4', 290, y, `800 170px ${MONO}`, COL.gold, { align: 'left', glow: rgba(GOLD, 0.4), glowBlur: 30 });
      text('成', 400, y, `900 90px ${SERIF}`, COL.gold, { align: 'left' });
    } else text(shown, 200, y, bigFont, COL.gold, { align: 'left', glow: rgba(GOLD, 0.4), glowBlur: 30 });
    ctx.restore();
    say(T, label, 210, y + 76, { t0: t0 + 0.1, t1: 45.8, font: `700 50px ${SERIF}`, align: 'left', stagger: 0.03 });
    sub(T, en, y + 124, t0 + 0.2, 45.8, { size: 18, align: 'left', x: 212, alpha: 0.45 });
  });
  // 46–48: the summary line, pushed in to white
  if (T >= 46.0) {
    const z = lerp(1, 1.12, eIn(inv(46.0, 47.97, T)));
    ctx.save(); ctx.translate(W / 2, 900); ctx.scale(z, z); ctx.translate(-W / 2, -900);
    say(T, '从一句话，到一张问清楚的工单。', W / 2, 920, { t0: 46.0, font: `900 62px ${SERIF}`, stagger: 0.05,
      colorAt: (i) => (i >= 8 ? COL.gold : COL.ink) });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S9 48–54: the line
function s9(T) {
  ctx.fillStyle = '#05090F'; ctx.fillRect(-40, -40, W + 80, H + 80);
  spotlight(W / 2, 900, smooth(50.9, 51.4, T) * 0.7);
  say(T, '最贵的两个字，', W / 2, 820, { t0: 48.2, t1: 50.6, fout: 0.3, font: `700 64px ${SERIF}`, stagger: 0.06 });
  say(T, '是「好的」。', W / 2, 970, { t0: 49.2, t1: 50.6, fout: 0.3, font: `900 104px ${SERIF}`, stagger: 0.08, track: 6,
    colorAt: (i, ch) => ('好的'.includes(ch) ? COL.gold : COL.ink) });
  say(T, '先问到底，再动手。', W / 2, 900, { t0: 51.0, t1: 53.85, fout: 0.15, font: `900 108px ${SERIF}`, stagger: 0.05,
    pop: 1.4, color: COL.gold, glow: rgba(GOLD, 0.5), glowBlur: 40, track: 4 });
  sub(T, 'ASK IT ALL. THEN BUILD.', 990, 51.2, 53.85, { size: 22, color: COL.gold, alpha: 0.7 });
  say(T, '机器来问，你来拍板。', W / 2, 1110, { t0: 52.5, t1: 53.85, fout: 0.15, font: `700 62px ${SERIF}`, stagger: 0.05 });
}

// ------------------------------------------------------------------ S10 54–60: title, Cap waves
function s10(T) {
  backdrop(T, 0.9, 0.5);
  dotGrid(0.5);
  spotlight(W / 2, 1250, 0.9);
  sub(T, 'AI 工厂 · 第 2 集', 290, 54.0, 60, { size: 26, color: COL.gold, alpha: 0.9 });
  say(T, '接单员', W / 2 + 15, 500, { t0: 54.05, font: `900 190px ${SERIF}`, track: 30, stagger: 0.09,
    glow: rgba(GOLD, 0.35), glowBlur: 40 });
  text('THE INTAKE', W / 2, 590, `700 48px ${SLAB}`, COL.gold, { track: 16, alpha: smooth(54.4, 54.8, T) });
  say(T, '你的公司，也可以有一个 AI 接单员。', W / 2, 720, { t0: 54.8, font: `500 44px ${SANS}`, stagger: 0.03 });
  say(T, '机器做工，人做主。', W / 2, 810, { t0: 55.6, font: `700 48px ${SERIF}`, color: COL.gold, stagger: 0.05, track: 6 });
  if (T >= 56.4) {
    const a = smooth(56.4, 56.8, T), f = `500 34px ${SANS}`, s = '关注我 · 下一集《质检门》', w = textW(s, f) + 70;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = rgba(GOLD, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 860, w, 70, 35); ctx.stroke();
    text(s, W / 2, 907, f, COL.ink);
    ctx.restore();
  }
  const foot = 1480, h = 440;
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
  const ascii = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+-/<>()[]{}.,:;\'"_=!?—·✓≠→ ';
  await Promise.all(specs.map(s => document.fonts.load(s, ALL_TEXT + ascii)));
  await document.fonts.ready;
  await CAP.decode();
  const missing = specs.filter(s => !document.fonts.check(s, ALL_TEXT));
  return { missing: missing, faces: [...document.fonts].filter(f => f.status === 'loaded').length };
}
// Cover (封面): Cap in the light + the hook. Key text stays inside the centered 3:4 crop (y 240–1680).
function renderCover() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  backdrop(56, 1, 0.5); dotGrid(0.5); spotlight(W / 2, 1330, 1);
  text('AI 工厂 第 2 集', W / 2, 320, `500 32px ${MONO}`, COL.gold, { track: 8 });
  text('接单员', W / 2 + 18, 560, `900 230px ${SERIF}`, COL.ink, { track: 36, glow: rgba(GOLD, 0.45), glowBlur: 60 });
  text('老板又改需求了？', W / 2, 720, `900 72px ${SERIF}`, COL.ink);
  text('不是你变卦，是没人问你', W / 2, 820, `900 66px ${SERIF}`, COL.gold);
  text('210 张返工单，改主意的只有 2 张', W / 2, 900, `500 36px ${SANS}`, 'rgba(244,245,248,0.8)');
  drawCap(W / 2, 1600, 600, { dy: 0, rot: 0, sx: 1, sy: 1 }, 1, 24);
  ctx.restore();
  post(56, 3);
}
window.renderCover = renderCover;
window.renderFrame = renderFrame;
window.filmReady = ready();
window.FILM = { W, H, FPS, DURATION };
const qs = new URLSearchParams(location.search);
if (qs.has('t')) window.filmReady.then(() => renderFrame(parseFloat(qs.get('t'))));
