'use strict';
// 质检门 / THE GATE — AI 工厂 第 3 集. A 60 s vertical film rendered frame by frame.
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


// ------------------------------------------------------------------ data (measured in the company repository, 2026-12-02)
// A real incident, read from its record: the staff app's quote list fetched 200 quotes, then every line of all 200 in
// one read with no limit. The server answers at most 1,000 rows (the replay on the test site: rows 0–999 of 2,853),
// silently. 145 of the 200 quotes got no lines at all and their Total printed 0 — "no error, no spinner, no blank,
// just a confident 0". The rule that came out of it (RULE-013) was born from 5 incident records.
// The gate today: 131 check scripts, 120 wired into the pre-push hook / pull-request CI / after-merge jobs;
// 63 of the 131 name a real incident record in their own docstring.
const N_QUOTES = 200, N_ZERO = 145, N_ROWS = 2853, N_READ = 1000;
const CHECK_ROWS = [ // [what the check looks at (plain words), passes?] — real checks, described, never by file name
  ['代码格式', true], ['依赖方向', true], ['数据库语法', true], ['测试没被偷改', true], ['改了代码，说明也跟着改', true],
  ['钱的合计，只在服务器算', false],
];
const SCAN_AT = [26.5, 26.75, 27.0, 27.25, 27.5, 28.0];      // each row is judged on the 8th-note grid; the block lands on 28
const RESCAN_AT = [37.25, 37.25, 37.5, 37.5, 37.75, 37.75]; // ④ the fixed change, two rows per half beat
const REASONS = [ // [tag, line, mono?] — the reason card; line 4 is the guard's own output, verbatim
  ['哪一行 · WHERE', '第 2 行：页面自己把金额加了一遍。', false],
  ['为什么 · WHY', '读取会悄悄截断，加出来的会变少。', false],
  ['怎么修 · FIX', '改读服务器算好的那一个数。', false],
  ['原话 · GUARD OUTPUT', 'RULE-013: read that surface (or add it)', true],
];
const R_AT = [32.5, 33.5, 34.5, 35.5]; // each card pops on a beat; its key line underlines half a beat later
const CHIPS = [['不报错', 8.5], ['不转圈', 9.0], ['不留空', 9.5]];
const STEPS = [ // [t0, t1, number, title, english, caption, gold-from index, what Cap says]
  [26.0, 29.0, '①', '一道道过', 'ONE CHECK AT A TIME', '门上，有一百多道检查。', 99, '我一道一道查。'],
  [29.0, 32.0, '②', '哪条规矩', 'WHICH RULE', '拦下，先说是哪条规矩。', 5, '抱歉，这次不能过。'],
  [32.0, 37.0, '③', '缺什么 · 怎么修', "WHAT'S WRONG · HOW TO FIX", '再说哪里不对、怎么修。', 7, '照着改就行。'],
  [37.0, 40.0, '④', '再过一遍', 'RUN IT AGAIN', '改完，从头再过一遍。', 99, '这回，过了。'],
];
const NUMBERS = [ // [t, big, label, sub]
  [40.0, '120', '道自动检查，守在门上', '131 WRITTEN · 120 WIRED IN · 2026-12-02'],
  [41.5, '63', '道，写明是哪次事故换来的', 'EACH ONE NAMES A REAL INCIDENT'],
  [43.0, '5', '张事故单，换来那条金额规矩', 'RULE-013 · BORN FROM 5 INCIDENTS'],
];
// Every string the film draws, so ready() can load each glyph before frame one.
const STR = {
  s1: ['情景演绎 · DRAMATIZATION', '周四 18:00', '老板', '报价列表，改好了吗？', '改好了，没问题！', '已读', '老', '我'],
  s2: ['第二天', '情景重现 · 依据真实事故单', '报价列表 QUOTES', '合计', '报价', '0', '合计全是 0'],
  s3: ['页面一切正常：', ...CHIPS.map(c => c[0]), '✓', '就是一个理直气壮的', '0。', 'NO ERROR. NO SPINNER. NO BLANK. JUST 0.'],
  s4: ['一页，200 张报价。', '合计显示 0 的，有——', '145', '张', '200 QUOTES ON ONE PAGE', 'HOW MANY SHOWED A TOTAL OF 0?',
    '145 OF THEM'],
  s5: ['不是真 0。是明细没读全。', 'READS STOP AT 1,000 ROWS. SILENTLY.', '读回 1,000 行', '明细共 2,853 行', '看起来没问题，',
    '才是最大的问题。', 'LOOKING FINE IS THE PROBLEM.'],
  s6: ['BEFORE IT SHIPS · 出厂前最后一道门', '质检门', 'THE GATE', '它不看像不像对，', '只要一样东西：', '证据。', 'PROOF.'],
  s7: [...STEPS.flatMap(s => [s[2], s[3], s[4], s[5], s[7]]), 'Cap', '质检门 GATE · 示意', ...CHECK_ROWS.map(r => r[0]),
    '……还有一百多道', '拦下 · 1 处不合格', '规则 RULE', '钱的合计，', '只在服务器算一次。', 'RULE-013', '立于', '2026-09-14',
    '来自', '5 张事故单', ...REASONS.flatMap(r => [r[0], r[1]]), 'instead of adding rows here.', '通过', '上线 →', '✗'],
  s8: [...NUMBERS.flatMap(n => [n[1], n[2], n[3]]), '「看起来没问题」，不算数。'],
  s9: ['说不出理由的拦，', '叫刁难。', '拦下，要说清理由。', 'NO REASON, NO BLOCK.', '哪条规矩 · 缺什么 · 怎么修'],
  s10: ['AI 工厂 · 第 3 集', '质检门', 'THE GATE', '你的公司，也可以有一道 AI 质检门。', '机器做工，人做主。',
    '关注我 · 下一集《立规矩》', 'AI 工厂 第 3 集', '改好了，没问题？', '看起来没问题，才是最大的问题', '200 张报价，145 张合计显示 0'],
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
  [4.0, 10, 0.12], [7.0, 26, 0.25], [8.5, 3, 0.08], [9.0, 3, 0.08], [9.5, 4, 0.08], [10.0, 8, 0.12],
  [12.0, 30, 0.32], [14.5, 22, 0.28], [18.0, 8, 0.15], [20.0, 16, 0.25], [22.5, 6, 0.12], [25.0, 18, 0.25],
  [28.0, 16, 0.2], [30.0, 12, 0.18], [38.0, 14, 0.2], [40.0, 8, 0.12], [41.5, 8, 0.12], [43.0, 8, 0.12], [51.0, 16, 0.25],
];
const FLASHES = [ // [time, rgb, peak alpha, decay s]
  [4.0, INK, 0.10, 0.1], [7.0, RED, 0.22, 0.18], [12.0, [255, 250, 240], 1.0, 0.16], [14.5, GOLD, 0.24, 0.22],
  [20.0, GOLD, 0.12, 0.25], [25.0, GOLD, 0.22, 0.22], [28.0, RED, 0.10, 0.15], [30.0, GOLD, 0.10, 0.15],
  [38.0, GOLD, 0.16, 0.2], [51.0, GOLD, 0.14, 0.22],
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

// ------------------------------------------------------------------ S1 0–4: "no problem!"
function s1(T) {
  backdrop(T, 0.6);
  dotGrid(0.6);
  const z = lerp(1, 1.04, eIO(inv(0, 4, T)));
  ctx.save(); ctx.translate(W / 2, 900); ctx.scale(z, z); ctx.translate(-W / 2, -900);
  sub(T, '情景演绎 · DRAMATIZATION', 380, 0.0, 3.85, { rate: 400, size: 20, track: 4, alpha: 0.45 });
  text('周四 18:00', W / 2, 490, `500 40px ${MONO}`, COL.gold, { track: 6, alpha: (1 - smooth(3.85, 3.95, T)) * 0.9 });
  text('老板', 236, 830, `700 30px ${MONO}`, COL.gold, { align: 'left', track: 3 });
  chatBubble(T, -0.12, '报价列表，改好了吗？', 'L', 850, { typed: true, size: 62, ar: 60, who: '老', ring: COL.gold, avFill: '#1E3A5F' });
  text('已读', 236, 1026, `400 24px ${SANS}`, COL.mute, { align: 'left', alpha: smooth(1.4, 1.6, T) * 0.8 });
  chatBubble(T, 2.0, '改好了，没问题！', 'R', 1100, { size: 70, ar: 60, who: '我', fill: COL.navy2, ring: rgba(INK, 0.7), avFill: '#2A3B55' });
  ctx.restore();
}

// ------------------------------------------------------------------ S2 4–8: the next day, the quote list
const TABLE = { x: 150, y: 640, w: 780, rows: 8, rh: 78 };
function quoteTable(T, a, t0) {
  const { x, y, w, rows, rh } = TABLE, h = 110 + rows * rh;
  ctx.save(); ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = COL.paper; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#DDE2EA'; ctx.beginPath(); ctx.roundRect(x, y, w, 90, [18, 18, 0, 0]); ctx.fill();
  text('报价列表 QUOTES', x + 40, y + 58, `700 30px ${MONO}`, '#4A5872', { align: 'left', track: 2 });
  text('合计', x + w - 50, y + 58, `700 30px ${SANS}`, '#4A5872', { align: 'right' });
  for (let i = 0; i < rows; i++) {
    const p = eOut(clamp((T - t0 - i * 0.07) / 0.25));
    if (p <= 0) continue;
    const ry = y + 110 + i * rh;
    ctx.globalAlpha = a * p;
    text('报价', x + 40, ry + 44, `500 30px ${SANS}`, '#5A6782', { align: 'left' });
    ctx.fillStyle = '#C9D0DB'; ctx.fillRect(x + 120, ry + 24, 120 + 140 * rnd(i * 5 + 1), 20);
    // newest first: the newest quotes are the ones that read 0 (the oldest lines filled the 1,000-row budget first)
    if (i < 6) text('0', x + w - 50, ry + 47, `800 40px ${MONO}`, '#1B2A40', { align: 'right' });
    else { ctx.fillStyle = '#AEB8C8'; ctx.fillRect(x + w - 50 - 150, ry + 26, 150, 22); }
    ctx.fillStyle = '#E4E8EF'; ctx.fillRect(x + 40, ry + rh - 8, w - 80, 2);
  }
  ctx.restore();
}
function s2(T) {
  backdrop(T, 0.5);
  dotGrid(0.4);
  const out = 1 - smooth(7.75, 8.05, T);
  say(T, '第二天', W / 2, 400, { t0: 4.0, t1: 7.7, font: `900 92px ${SERIF}`, track: 24, stagger: 0.06, color: COL.ink });
  sub(T, '情景重现 · 依据真实事故单', 480, 4.2, 7.7, { size: 20, track: 4, alpha: 0.45 });
  if (T >= 5.0) {
    const p = eOut(inv(5.0, 5.5, T));
    ctx.save(); ctx.translate(0, (1 - p) * 700);
    quoteTable(T, out, 5.25);
    ctx.restore();
  }
  if (T >= 7.0) {
    const p = clamp((T - 7.0) / 0.09), s = lerp(2.4, 1, eIn(p));
    ctx.save(); ctx.globalAlpha = clamp(p * 2) * out;
    ctx.translate(540, 1040); ctx.rotate(-10 * Math.PI / 180); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,240,240,0.94)'; ctx.beginPath(); ctx.roundRect(-330, -96, 660, 192, 22); ctx.fill();
    ctx.strokeStyle = COL.red; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(-310, -88, 620, 176, 20); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-294, -72, 588, 144, 14); ctx.stroke();
    text('合计全是 0', 0, 36, `900 100px ${SERIF}`, COL.red, { track: 8 });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S3 8–12: everything looks fine
function s3(T) {
  const dark = smooth(11.45, 11.55, T);
  backdrop(T, 0.5 * (1 - dark));
  dotGrid(0.4 * (1 - dark));
  if (T < 11.5) {
    const fade = 1 - smooth(11.3, 11.48, T);
    say(T, '页面一切正常：', W / 2, 470, { t0: 8.0, t1: 11.3, fout: 0.15, font: `700 66px ${SERIF}`, track: 4 });
    CHIPS.forEach(([s, t0], i) => {
      if (T < t0) return;
      const p = eBack(clamp((T - t0) / 0.3)), y = 640 + i * 130;
      ctx.save(); ctx.globalAlpha = clamp((T - t0) / 0.1) * fade;
      ctx.translate(W / 2, y); ctx.scale(lerp(0.6, 1, p), lerp(0.6, 1, p));
      ctx.fillStyle = 'rgba(59,224,142,0.12)'; ctx.strokeStyle = rgba([59, 224, 142], 0.7); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-210, -50, 420, 100, 50); ctx.fill(); ctx.stroke();
      text('✓', -130, 20, `700 52px ${SANS}`, COL.green);
      text(s, 40, 20, `700 54px ${SANS}`, COL.ink, { track: 6 });
      ctx.restore();
    });
    say(T, '就是一个理直气壮的', W / 2, 1110, { t0: 10.0, t1: 11.3, fout: 0.15, font: `700 60px ${SERIF}`, stagger: 0.03 });
    if (T >= 10.0) {
      const p = clamp((T - 10.0) / 0.1), s = lerp(2.0, 1, eOut(p));
      ctx.save(); ctx.globalAlpha = clamp(p * 2) * fade;
      ctx.translate(W / 2, 1330); ctx.scale(s, s);
      text('0。', 40, 0, `900 220px ${SERIF}`, COL.gold, { glow: rgba(GOLD, 0.55), glowBlur: 50 });
      ctx.restore();
    }
    sub(T, 'NO ERROR. NO SPINNER. NO BLANK. JUST 0.', 1420, 10.2, 11.3, { size: 19 });
  }
  if (T >= 11.5) { // the silence before the drop: one gold point waits in the dark
    const k = smooth(11.5, 11.9, T);
    ctx.save(); ctx.shadowColor = COL.gold; ctx.shadowBlur = 40 * k;
    ctx.fillStyle = rgba(GOLD, k); ctx.beginPath(); ctx.arc(W / 2, 840, 6 + 6 * k, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S4–S5 12–22: 200 quotes, 145 read as 0
const GCOLS = 20, GROWS = 10, GSTEP = 40, GX0 = W / 2 - (GCOLS - 1) * GSTEP / 2, GY0 = 660;
function grid(T) {
  const cx = W / 2, cy = GY0 + (GROWS - 1) * GSTEP / 2;
  const gone = smooth(18.0, 18.5, T);
  if (gone >= 1) return;
  for (let i = 0; i < N_QUOTES; i++) {
    const c = i % GCOLS, r = Math.floor(i / GCOLS), x = GX0 + c * GSTEP, y = GY0 + r * GSTEP;
    const d = Math.hypot(x - cx, y - cy) / 420;
    const p = eOut(clamp((T - 12.0 - d * 0.55) / 0.35));
    if (p <= 0) continue;
    const zero = i < N_ZERO; // newest first, as on the page
    const z = smooth(14.5 + 0.004 * i, 14.62 + 0.004 * i, T);
    ctx.save();
    ctx.globalAlpha = p * (1 - gone);
    if (zero && z > 0) { // goes hollow: a total of 0
      ctx.strokeStyle = rgba(INK, lerp(0.5, 0.45, z)); ctx.lineWidth = 2;
      ctx.fillStyle = rgba(INK, 0.5 * (1 - z));
      ctx.beginPath(); ctx.arc(x, y, 11 * lerp(0.3, 1, p), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      const g = zero ? 0 : smooth(14.5, 14.62, T);
      ctx.fillStyle = g > 0 ? rgba(GOLD, lerp(0.5, 1, g)) : rgba(INK, 0.5);
      if (g > 0) { ctx.shadowColor = COL.gold; ctx.shadowBlur = 16 * g; }
      ctx.beginPath(); ctx.arc(x, y, 11 * lerp(0.3, 1, p), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
function readBar(T) { // 16–18: 2,853 rows of lines, 1,000 come back
  const a = win(T, 16.0, 17.85, 0.2, 0.2);
  if (a <= 0) return;
  const x = 150, y = 1150, w = 780, h = 56, f = N_READ / N_ROWS * eOut(inv(16.1, 16.9, T));
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = COL.gold; ctx.shadowColor = COL.gold; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(1, w * f), h, 12); ctx.fill(); ctx.shadowBlur = 0;
  text('读回 1,000 行', x, y + h + 56, `700 36px ${SANS}`, COL.gold, { align: 'left', alpha: smooth(16.9, 17.1, T) });
  text('明细共 2,853 行', x + w, y + h + 56, `500 36px ${SANS}`, COL.ink, { align: 'right', alpha: smooth(16.2, 16.4, T) * 0.85 });
  ctx.restore();
}
function s45(T) {
  backdrop(T, 0.7, T > 14.5 ? 0.6 : 0);
  dotGrid(0.3);
  grid(T);
  say(T, '一页，200 张报价。', W / 2, 440, { t0: 12.25, t1: 13.35, fout: 0.15, font: `700 66px ${SERIF}`, track: 2,
    colorAt: (i, ch) => ('200'.includes(ch) ? COL.gold : COL.ink) });
  sub(T, '200 QUOTES ON ONE PAGE', 510, 12.4, 13.35, { size: 20 });
  say(T, '合计显示 0 的，有——', W / 2, 440, { t0: 13.5, t1: 15.8, font: `700 66px ${SERIF}`, track: 2 });
  sub(T, 'HOW MANY SHOWED A TOTAL OF 0?', 510, 13.6, 14.4, { size: 20 });
  sub(T, '145 OF THEM', 510, 14.6, 15.8, { size: 22, color: COL.gold, alpha: 0.8 });
  if (T >= 14.5 && T < 16.4) { // the big 145
    const p = clamp((T - 14.5) / 0.12), s = lerp(1.8, 1, eOut(p)), a = clamp(p * 2) * (1 - smooth(15.95, 16.3, T));
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(W / 2, 1000); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(10,20,36,0.78)'; ctx.beginPath(); ctx.ellipse(0, -90, 420, 230, 0, 0, Math.PI * 2); ctx.fill();
    text('145', -60, 40, `800 300px ${MONO}`, COL.gold, { glow: rgba(GOLD, 0.6), glowBlur: 60 });
    text('张', 250, 30, `900 110px ${SERIF}`, COL.ink);
    ctx.restore();
  }
  say(T, '不是真 0。是明细没读全。', W / 2, 440, { t0: 16.05, t1: 17.8, fout: 0.25, font: `700 62px ${SERIF}`, stagger: 0.035,
    colorAt: i => (i >= 6 ? COL.gold : COL.ink) });
  sub(T, 'READS STOP AT 1,000 ROWS. SILENTLY.', 510, 16.2, 17.8, { size: 20 });
  readBar(T);
  say(T, '看起来没问题，', W / 2, 900, { t0: 18.05, t1: 21.6, font: `900 104px ${SERIF}`, track: 8, stagger: 0.07,
    alpha: T > 20 ? lerp(1, 0.55, smooth(20, 20.3, T)) : 1 });
  say(T, '才是最大的问题。', W / 2, 1090, { t0: 20.0, t1: 21.6, font: `900 112px ${SERIF}`, track: 6, stagger: 0.05, pop: 1.5,
    color: COL.gold, glow: rgba(GOLD, 0.5), glowBlur: 40 });
  sub(T, 'LOOKING FINE IS THE PROBLEM.', 1190, 20.3, 21.6, { size: 20, color: COL.gold, alpha: 0.7 });
}

// ------------------------------------------------------------------ S6 22–26: enter Cap, the gate
function spotlight(x, y, k) {
  if (k <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 20, x, y, 620);
  g.addColorStop(0, rgba(GOLD, 0.22 * k)); g.addColorStop(0.5, rgba(GOLD, 0.06 * k)); g.addColorStop(1, 'rgba(240,168,41,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function gateFrame(x, y, w, h, a) { // two gold posts and a lintel behind Cap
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
  sub(T, 'BEFORE IT SHIPS · 出厂前最后一道门', 300, 22.0, 24.8, { size: 24, color: COL.gold, alpha: 0.9 });
  say(T, '质检门', W / 2, 470, { t0: 22.05, t1: 24.8, fout: 0.2, font: `900 150px ${SERIF}`, track: 30, stagger: 0.08 });
  text('THE GATE', W / 2, 550, `700 44px ${SLAB}`, COL.gold, { track: 14, alpha: win(T, 22.3, 24.8, 0.3, 0.2) });
  say(T, '它不看像不像对，', W / 2, 690, { t0: 23.0, t1: 24.8, fout: 0.2, font: `700 60px ${SERIF}` });
  say(T, '只要一样东西：', W / 2, 780, { t0: 24.0, t1: 24.8, fout: 0.2, font: `700 60px ${SERIF}` });
  if (T >= 25.0) { // 证据。
    const p = clamp((T - 25.0) / 0.1), s = lerp(2.2, 1, eOut(p));
    ctx.save(); ctx.globalAlpha = clamp(p * 2) * (1 - smooth(25.75, 26.0, T));
    ctx.translate(W / 2, 640); ctx.scale(s, s);
    text('证据。', 50, 0, `900 250px ${SERIF}`, COL.gold, { glow: rgba(GOLD, 0.6), glowBlur: 70 });
    ctx.restore();
    sub(T, 'PROOF.', 760, 25.1, 25.75, { size: 26, color: COL.gold, alpha: 0.8 });
  }
  const foot = 1460, h = 540;
  spotlight(W / 2, 1180, smooth(22.2, 22.8, T));
  gateFrame(W / 2, foot + 10, 560, 720, smooth(22.4, 22.9, T) * 0.9);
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
// The gate's check list. `at` = when each row is judged; `failLast` = the last row fails (the block)
function checkList(T, a, at, failLast) {
  panel(CARD.x, CARD.y, CARD.w, CARD.h, a);
  ctx.save(); ctx.globalAlpha = a;
  text('质检门 GATE · 示意', CARD.x + 44, CARD.y + 66, `700 28px ${MONO}`, COL.mute, { align: 'left', track: 3 });
  CHECK_ROWS.forEach(([label], i) => {
    const y = CARD.y + 110 + i * 80, t = at[i], judged = T >= t, fail = failLast && i === CHECK_ROWS.length - 1;
    const p = eOut(clamp((T - at[0] + 0.45 - i * 0.05) / 0.3));
    ctx.globalAlpha = a * p;
    const hot = !judged && T >= (i ? at[i - 1] : at[0] - 0.25);
    ctx.fillStyle = judged && fail ? rgba(RED, 0.22) : hot ? rgba(GOLD, 0.16) : 'rgba(255,255,255,0.04)';
    ctx.beginPath(); ctx.roundRect(CARD.x + 30, y, CARD.w - 60, 64, 12); ctx.fill();
    if (judged && fail) { ctx.strokeStyle = COL.red; ctx.lineWidth = 3; ctx.stroke(); }
    text(label, CARD.x + 60, y + 44, `500 32px ${SANS}`, judged && fail ? '#FF8A8E' : COL.ink, { align: 'left' });
    if (judged) {
      const q = eBack(clamp((T - t) / 0.2));
      ctx.save(); ctx.translate(CARD.x + CARD.w - 72, y + 32); ctx.scale(q, q);
      text(fail ? '✗' : '✓', 0, 16, `700 44px ${SANS}`, fail ? COL.red : COL.green);
      ctx.restore();
    }
  });
  ctx.globalAlpha = a * smooth(at[0] - 0.2, at[0], T) * 0.7;
  text('……还有一百多道', CARD.x + 60, CARD.y + 110 + 6 * 80 + 40, `500 28px ${SANS}`, COL.mute, { align: 'left' });
  ctx.restore();
}
function stepCheck(T) { // ① 26–29
  const a = win(T, 26.0, 28.85, 0.25, 0.2);
  if (a <= 0) return;
  checkList(T, a, SCAN_AT, true);
  if (T >= 28.0) {
    const p = eBack(clamp((T - 28.0) / 0.3));
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(W / 2, CARD.y + CARD.h - 60); ctx.scale(lerp(0.6, 1, p), lerp(0.6, 1, p));
    ctx.fillStyle = COL.red; ctx.beginPath(); ctx.roundRect(-250, -40, 500, 80, 40); ctx.fill();
    text('拦下 · 1 处不合格', 0, 13, `700 36px ${SANS}`, COL.paper);
    ctx.restore();
  }
}
function stepRule(T) { // ② 29–32
  const a = win(T, 29.0, 31.9, 0.2, 0.25);
  if (a <= 0) return;
  panel(CARD.x, CARD.y, CARD.w, CARD.h, a, { fill: 'rgba(244,245,248,0.96)', stroke: 'rgba(0,0,0,0)' });
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = COL.navy; ctx.beginPath(); ctx.roundRect(CARD.x, CARD.y, CARD.w, 100, [24, 24, 0, 0]); ctx.fill();
  text('规则 RULE', CARD.x + 44, CARD.y + 63, `700 28px ${MONO}`, COL.gold, { align: 'left', track: 3 });
  ctx.restore();
  stampBox(T, 30.0, 'RULE-013', W / 2, CARD.y + 220, { size: 88, alpha: a, color: '#C7850F' });
  say(T, '钱的合计，', W / 2, CARD.y + 380, { t0: 30.2, t1: 31.9, fout: 0.25, font: `700 56px ${SERIF}`, color: COL.bg, blur: 6, alpha: a });
  say(T, '只在服务器算一次。', W / 2, CARD.y + 460, { t0: 30.45, t1: 31.9, fout: 0.25, font: `700 56px ${SERIF}`, color: COL.bg, blur: 6,
    alpha: a });
  [['立于', '2026-09-14'], ['来自', '5 张事故单']].forEach(([k, v], i) => {
    const t0 = 31.0 + i * 0.25, p = eOut(clamp((T - t0) / 0.3));
    if (p <= 0) return;
    const y = CARD.y + 580 + i * 64;
    ctx.save(); ctx.globalAlpha = a * p; ctx.translate((1 - p) * 30, 0);
    text(k, CARD.x + 70, y, `500 34px ${SANS}`, '#5A6782', { align: 'left' });
    text(v, CARD.x + 170, y, `700 34px ${i ? SANS : MONO}`, i === 1 ? '#C7850F' : COL.bg, { align: 'left' });
    ctx.restore();
  });
}
function reasonCard(T, i, y) { // ③ one line of the reason; its key line underlines half a beat later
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
  if (mono) {
    text(line, 32, 98, `500 25px ${MONO}`, COL.ink, { align: 'left' });
    text('instead of adding rows here.', 32, 136, `500 25px ${MONO}`, COL.gold, { align: 'left' });
  } else text(line, 32, 116, `500 38px ${SANS}`, COL.ink, { align: 'left' });
  if (u > 0) {
    const w = (mono ? textW('instead of adding rows here.', `500 25px ${MONO}`) : textW(line, `500 38px ${SANS}`)) * eOut(u);
    ctx.fillStyle = COL.gold; ctx.fillRect(32, mono ? 146 : 134, w, 4);
  }
  ctx.restore();
}
function stepPass(T) { // ④ 37–40
  const a = win(T, 37.0, 39.9, 0.2, 0.2);
  if (a <= 0) return;
  checkList(T, a, RESCAN_AT, false);
  stampBox(T, 38.0, '通过', CARD.x + CARD.w - 200, CARD.y + 630, { family: SERIF, weight: 900, size: 110, track: 16, rot: -8 });
  if (T >= 39.0) {
    const q = eBack(clamp((T - 39.0) / 0.3));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 1226); ctx.scale(lerp(0.5, 1, q), lerp(0.5, 1, q));
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.roundRect(-150, -44, 300, 88, 44); ctx.fill();
    text('上线 →', 0, 16, `900 44px ${SERIF}`, COL.bg, { track: 6 });
    ctx.restore();
  }
}
function s7(T) {
  backdrop(T, 0.7, 0.25);
  dotGrid(0.45);
  STEPS.forEach(s => stepHeader(T, s));
  stepCheck(T);
  stepRule(T);
  if (T >= 32.0) {
    const a = 1 - smooth(37.4, 37.6, T);
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; REASONS.forEach((_, i) => reasonCard(T, i, 480 + i * 186)); ctx.restore(); }
  }
  stepPass(T);
  // Cap at the bottom left: think while scanning, sorry at the block, hop when it passes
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
  NUMBERS.forEach(([t0, big, label, en], i) => {
    if (T < t0) return;
    const y = 560 + i * 340, p = eOut(clamp((T - t0) / 0.4)), a = clamp((T - t0) / 0.15) * out;
    const n = parseInt(big, 10), shown = String(Math.round(n * eOut(clamp((T - t0) / 0.45))));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - p) * 40);
    text(shown, 200, y, `800 170px ${MONO}`, COL.gold, { align: 'left', glow: rgba(GOLD, 0.4), glowBlur: 30 });
    ctx.restore();
    say(T, label, 210, y + 76, { t0: t0 + 0.1, t1: 45.8, font: `700 50px ${SERIF}`, align: 'left', stagger: 0.03 });
    sub(T, en, y + 124, t0 + 0.2, 45.8, { size: 18, align: 'left', x: 212, alpha: 0.45 });
  });
  if (T >= 46.0) { // 46–48: the summary line, pushed in to white
    const z = lerp(1, 1.12, eIn(inv(46.0, 47.97, T)));
    ctx.save(); ctx.translate(W / 2, 900); ctx.scale(z, z); ctx.translate(-W / 2, -900);
    say(T, '「看起来没问题」，不算数。', W / 2, 920, { t0: 46.0, font: `900 68px ${SERIF}`, stagger: 0.05,
      colorAt: i => (i >= 10 ? COL.gold : COL.ink) });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ S9 48–54: the line
function s9(T) {
  ctx.fillStyle = '#05090F'; ctx.fillRect(-40, -40, W + 80, H + 80);
  spotlight(W / 2, 900, smooth(50.9, 51.4, T) * 0.7);
  say(T, '说不出理由的拦，', W / 2, 820, { t0: 48.2, t1: 50.6, fout: 0.3, font: `700 68px ${SERIF}`, stagger: 0.06 });
  say(T, '叫刁难。', W / 2, 980, { t0: 49.2, t1: 50.6, fout: 0.3, font: `900 120px ${SERIF}`, stagger: 0.09, track: 10,
    colorAt: (i, ch) => ('刁难'.includes(ch) ? COL.gold : COL.ink) });
  say(T, '拦下，要说清理由。', W / 2, 900, { t0: 51.0, t1: 53.85, fout: 0.15, font: `900 100px ${SERIF}`, stagger: 0.05,
    pop: 1.4, color: COL.gold, glow: rgba(GOLD, 0.5), glowBlur: 40, track: 4 });
  sub(T, 'NO REASON, NO BLOCK.', 990, 51.2, 53.85, { size: 22, color: COL.gold, alpha: 0.7 });
  say(T, '哪条规矩 · 缺什么 · 怎么修', W / 2, 1110, { t0: 52.5, t1: 53.85, fout: 0.15, font: `700 54px ${SERIF}`, stagger: 0.04 });
}

// ------------------------------------------------------------------ S10 54–60: title, Cap waves
function s10(T) {
  backdrop(T, 0.9, 0.5);
  dotGrid(0.5);
  spotlight(W / 2, 1250, 0.9);
  sub(T, 'AI 工厂 · 第 3 集', 290, 54.0, 60, { size: 26, color: COL.gold, alpha: 0.9 });
  say(T, '质检门', W / 2 + 15, 500, { t0: 54.05, font: `900 190px ${SERIF}`, track: 30, stagger: 0.09,
    glow: rgba(GOLD, 0.35), glowBlur: 40 });
  text('THE GATE', W / 2, 590, `700 48px ${SLAB}`, COL.gold, { track: 16, alpha: smooth(54.4, 54.8, T) });
  say(T, '你的公司，也可以有一道 AI 质检门。', W / 2, 720, { t0: 54.8, font: `500 44px ${SANS}`, stagger: 0.03 });
  say(T, '机器做工，人做主。', W / 2, 810, { t0: 55.6, font: `700 48px ${SERIF}`, color: COL.gold, stagger: 0.05, track: 6 });
  if (T >= 56.4) {
    const a = smooth(56.4, 56.8, T), f = `500 34px ${SANS}`, s = '关注我 · 下一集《立规矩》', w = textW(s, f) + 70;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = rgba(GOLD, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 860, w, 70, 35); ctx.stroke();
    text(s, W / 2, 907, f, COL.ink);
    ctx.restore();
  }
  const foot = 1480, h = 440;
  gateFrame(W / 2, foot + 10, 480, 600, smooth(54.0, 54.4, T) * 0.6);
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
// Cover (封面): Cap at the gate + the hook. Key text stays inside the centered 3:4 crop (y 240–1680).
function renderCover() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  backdrop(56, 1, 0.5); dotGrid(0.5); spotlight(W / 2, 1330, 1);
  text('AI 工厂 第 3 集', W / 2, 320, `500 32px ${MONO}`, COL.gold, { track: 8 });
  text('质检门', W / 2 + 18, 560, `900 230px ${SERIF}`, COL.ink, { track: 36, glow: rgba(GOLD, 0.45), glowBlur: 60 });
  text('改好了，没问题？', W / 2, 720, `900 72px ${SERIF}`, COL.ink);
  text('看起来没问题，才是最大的问题', W / 2, 820, `900 62px ${SERIF}`, COL.gold);
  text('200 张报价，145 张合计显示 0', W / 2, 900, `500 36px ${SANS}`, 'rgba(244,245,248,0.8)');
  gateFrame(W / 2, 1610, 600, 640, 0.75);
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
