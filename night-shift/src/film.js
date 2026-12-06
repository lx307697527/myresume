'use strict';
// 夜班 / NIGHT SHIFT — a 60 s vertical film rendered frame by frame.
// renderFrame(t, frame) draws the frame at time t (seconds). Everything is deterministic.
// Beat grid: 120 BPM, one bar = 2 s. The score (music.py) uses the same cue times.

const W = 1080, H = 1920, FPS = 30, DURATION = 60;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const COL = {
  bg: '#07070A', ink: '#F2ECE2', amber: '#FFA62E', hot: '#FFD9A0', ember: '#E8611A',
  red: '#FF3B30', green: '#3BE08E',
};
const SERIF = '"Noto Serif SC", serif';
const SANS = '"Noto Sans SC", sans-serif';
const MONO = '"JetBrains Mono", "Noto Sans SC", monospace';

// ------------------------------------------------------------------ math
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const eOut = t => 1 - Math.pow(1 - t, 3);
const eIn = t => t * t * t;
const eIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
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
const shade = (c, k) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
const AMBER = [255, 166, 46], INK = [242, 236, 226], RED = [255, 59, 48], GREEN = [59, 224, 142], HOT = [255, 217, 160];
const fmt = n => Math.round(n).toLocaleString('en-US');

// ------------------------------------------------------------------ data (all from the repository)
const STAMPS = ['FEAT-1246', 'BUG-1150', 'FEAT-1249', 'FEAT-1254', 'BUG-1161', 'FEAT-1259', 'FEAT-1267',
  'BUG-1166', 'FEAT-1274', 'FEAT-1280', 'BUG-1172', 'FEAT-1289', 'FEAT-1301', 'FEAT-1291'];
const LOG = [
  'refactor(ui): one icon module for the staff app\'s shared SVG paths [FEAT-1291]',
  'feat(portal): let the client upload a filled agreement copy [FEAT-1256]',
  'fix(sample): re-check waiting labels by tracking [BUG-1150]',
  'feat(comms): show who owes client replies in the Message Centre [FEAT-1249]',
  'fix(production): preserve feed job status and verify nested read [FEAT-1280]',
  'every write goes through a governed function · audit + event ✓',
  'fix(harness): repair core.hooksPath when a subagent creates a worktree [BUG-1166]',
  'feat(scripts): check RPC calls against SQL signatures [FEAT-1303]',
  'fix(release-train): a withdrawal pulls a PR merged after it too [FEAT-1251]',
  'refactor(shared): one home for logic portal and allyos each copied [FEAT-1277]',
  'fix(portal): no card session before a method is picked [BUG-1157]',
  '✓ guard chain 56/56 · pre-push green',
  'feat(platform): post a release summary to #announcements [FEAT-1237]',
  'chore(guards): bring the portal under the shared-component guards [FEAT-1289]',
  'fix(sample): a new SKU joining a carried-over row passes the check [FEAT-1268]',
  'fix(ci): give the typecheck guard\'s tsc CI\'s heap however it starts [BUG-1172]',
  'feat(crm): retire a nine-argument legacy write path [FEAT-1298]',
  'fix(comms): let forwarded calls connect on phones that screen callers [BUG-1161]',
  'feat(process): reviewer re-runs design read/write surface searches [FEAT-1274]',
  'merge pull request #9376 · FEAT-1291 · 03:23',
  'fix(guards): let the guard self-tests pass on Windows [BUG-1164]',
  'feat(sample): buy a flavor-sample label without the phone [FEAT-1267]',
  'fix(sales): stop the tier dialog pointing at a disabled Save [BUG-1142]',
  'fix(migration): drop dead legacy loaders [BUG-1174]',
  'feat(crm): video invite never says "join" the booking page [FEAT-1259]',
  'row-level security on every client table ✓',
];
const STATIONS = [
  ['接单员', '认领需求，编号归档', 'INTAKE'],
  ['产品经理', '把需求问到底，再动手', 'PRODUCT MANAGER'],
  ['工程师', '写代码', 'ENGINEER'],
  ['测试员', '守着五千多个测试文件', 'TEST RUNNER'],
  ['审查员', '逐行挑错', 'REVIEWER'],
];
const CHECKS = ['check_sql_lint', 'check_serial_reads', 'check_rpc_call_signatures', 'check_comment_budget',
  'check_guard_liveness', 'check_map_budget', 'check_colocated_tests', 'check_typecheck_coverage',
  'check_outbox_idempotency_evidence', 'check_invoker_callee_grants', 'check_staff_page_layouts',
  'check_test_amendments', 'check_incident_status', 'check_migration_prefix_claims', 'check_entry_bundle_budget',
  'check_people_writer_register', 'check_audit_log_order_tiebreak', 'check_live_doc_script_refs'];
const RULES = [
  ['RULE-001', 'toolchain-consistency'], ['RULE-002', 'guards-fail-closed'], ['RULE-003', 'cross-schema-dml'],
  ['RULE-004', 'mirror-parity'], ['RULE-005', 'migration-file-naming'], ['RULE-006', 'hermetic-fixtures'],
  ['RULE-007', 'producers-prove-their-output'], ['RULE-009', 'secret-runner-binding'],
  ['RULE-010', 'user-visible-text-english'], ['RULE-014', 'one-fact-one-writer'],
  ['RULE-016', 'shared-components-first'], ['RULE-017', 'dependency-direction'],
];
const NUMBERS = [
  [136, '天，从零开始', 'DAYS SINCE LINE ONE'],
  [22236, '次代码提交', 'COMMITS'],
  [4855, '张工单完工', 'WORK ORDERS MERGED'],
  [1635, '次数据库升级', 'DATABASE MIGRATIONS'],
];
const MODULES = [
  ['客户', 'CRM'], ['报价', 'QUOTES'], ['打样', 'SAMPLES'], ['订单', 'ORDERS'], ['生产', 'PRODUCTION'],
  ['采购', 'PURCHASING'], ['账单', 'BILLING'], ['营销', 'MARKETING'], ['招聘', 'HIRING'],
  ['排期', 'SCHEDULING'], ['消息', 'MESSAGES'], ['客户门户', 'PORTAL'],
];

// ------------------------------------------------------------------ text
const wCache = new Map();
function charWidths(str, font) {
  const key = font + '|' + str;
  if (wCache.has(key)) return wCache.get(key);
  ctx.font = font;
  const ws = [...str].map(c => ctx.measureText(c).width);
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
  const stagger = o.stagger ?? 0.045, dur = o.dur ?? 0.5, blur = o.blur ?? 10, rise = o.rise ?? 22;
  ctx.save();
  ctx.font = o.font;
  ctx.textBaseline = 'alphabetic';
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur ?? 30; }
  chars.forEach((ch, i) => {
    const p = clamp((T - t0 - i * stagger) / dur);
    if (p > 0) {
      const e = eOut(p);
      ctx.globalAlpha = clamp(e * outA * (o.alpha ?? 1));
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
  ctx.globalAlpha = (o.alpha ?? 0.5) * (1 - smooth(t1, t1 + 0.3, T));
  const x0 = o.align === 'left' ? (o.x ?? 0) : (o.x ?? W / 2) - total / 2;
  ctx.fillText(out, x0, y);
  ctx.restore();
}
function mono(T, str, x, y, t0, t1, o = {}) {
  if (T < t0 || T > t1 + 0.3) return;
  const n = o.instant ? str.length : Math.floor((T - t0) * (o.rate ?? 30));
  ctx.save();
  ctx.font = `${o.weight ?? 500} ${o.size ?? 24}px ${MONO}`;
  ctx.letterSpacing = `${o.track ?? 0}px`;
  ctx.textAlign = o.align ?? 'center';
  ctx.fillStyle = o.color ?? COL.ink;
  ctx.globalAlpha = (o.alpha ?? 1) * (1 - smooth(t1, t1 + 0.3, T));
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur ?? 20; }
  ctx.fillText(str.slice(0, n), x, y);
  ctx.restore();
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
  [4.0, 6, 0.12], [8.5, 3, 0.08], [9.0, 3, 0.08], [9.5, 3, 0.08], [10.0, 3, 0.08], [10.5, 3, 0.08], [11.0, 4, 0.1],
  [12.0, 34, 0.35], [25.0, 16, 0.25], [28.0, 22, 0.3], [31.0, 6, 0.15], [38.0, 8, 0.12], [39.0, 8, 0.12],
  [40.0, 8, 0.12], [41.0, 8, 0.12], [50.9, 18, 0.25],
];
const FLASHES = [ // [time, rgb, peak alpha, decay s]
  [4.0, HOT, 0.10, 0.25], [12.0, [255, 250, 240], 1.0, 0.16], [25.0, RED, 0.2, 0.18], [28.0, AMBER, 0.45, 0.25],
  [31.0, GREEN, 0.20, 0.25], [47.85, [255, 250, 240], 0.0, 0.1], [50.9, HOT, 0.18, 0.2],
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
  const w = smooth(47.3, 47.97, T) * (T < 48 ? 1 : 0);
  if (w > 0) { ctx.fillStyle = `rgba(255,248,236,${w * 0.85})`; ctx.fillRect(0, 0, W, H); }
  const g = ctx.createRadialGradient(W / 2, H * 0.47, H * 0.22, W / 2, H * 0.5, H * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.78)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.11;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(grains[frame % 4], -Math.floor(rnd(frame) * 60), -Math.floor(rnd(frame + 99) * 60), 1140, 1980);
  ctx.restore();
  // fade to black at the very end
  const end = smooth(59.0, 59.95, T);
  if (end > 0) { ctx.fillStyle = `rgba(0,0,0,${end})`; ctx.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------------ shapes
function capsuleH(x, y, L, r, light, label, o = {}) {
  // horizontal two-tone capsule: amber cap on the left, ivory body on the right
  const left = x - L / 2, seam = x + L * 0.07;
  const k = clamp(light);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(left, y - r, L, 2 * r, r);
  const gb = ctx.createLinearGradient(0, y - r, 0, y + r);
  gb.addColorStop(0, shade([250, 244, 232], 0.1 + 0.92 * k));
  gb.addColorStop(1, shade([170, 160, 146], 0.1 + 0.92 * k));
  ctx.fillStyle = gb; ctx.fill();
  ctx.clip();
  const gc = ctx.createLinearGradient(0, y - r, 0, y + r);
  gc.addColorStop(0, shade([255, 176, 70], 0.08 + 0.95 * k));
  gc.addColorStop(1, shade([170, 80, 20], 0.08 + 0.95 * k));
  ctx.fillStyle = gc; ctx.fillRect(left - 2, y - r - 2, seam - left + 2, 2 * r + 4);
  ctx.fillStyle = `rgba(0,0,0,${0.35})`; ctx.fillRect(seam - 1.5, y - r, 3, 2 * r);
  ctx.fillStyle = `rgba(255,255,255,${0.32 * k})`;
  ctx.beginPath(); ctx.roundRect(left + r * 0.6, y - r * 0.72, L - r * 1.2, r * 0.32, r * 0.16); ctx.fill();
  if (label) {
    ctx.font = `700 ${Math.round(r * 0.4)}px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(48,34,22,${0.85 * clamp(k * 1.4)})`;
    ctx.fillText(label, (seam + x + L / 2) / 2 - r * 0.12, y + r * 0.08);
  }
  ctx.restore();
  if (o.seamGlow) {
    ctx.save();
    ctx.shadowColor = COL.hot; ctx.shadowBlur = 40 * o.seamGlow;
    ctx.fillStyle = rgba([255, 240, 210], clamp(o.seamGlow));
    ctx.fillRect(seam - 2 - 3 * o.seamGlow, y - r - 4, 4 + 6 * o.seamGlow, 2 * r + 8);
    ctx.restore();
  }
}
function capsuleV(x, y, L, r, alpha = 1, glow = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glow) { ctx.shadowColor = COL.amber; ctx.shadowBlur = glow; }
  ctx.beginPath(); ctx.roundRect(x - r, y - L / 2, 2 * r, L, r);
  ctx.fillStyle = '#EFE7DA'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  ctx.fillStyle = COL.amber; ctx.fillRect(x - r - 2, y - L / 2 - 2, 2 * r + 4, L * 0.47 + 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - r, y - L / 2 + L * 0.47 - 1, 2 * r, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.roundRect(x - r * 0.7, y - L / 2 + r * 0.6, r * 0.3, L - r * 1.2, r * 0.15); ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ ACT I–II: the dark factory (0–12 s)
const HITS = STAMPS.map((_, k) => 4.5 + 0.5 * k);               // press hits capsule k at HITS[k]
function beltSteps(T) {                                          // capsule k sits under the press at HITS[k]
  let s = 0;
  for (let k = 1; k < HITS.length; k++) s += eIO(inv(HITS[k] - 0.25, HITS[k] - 0.06, T));
  return s;
}
function pressDrop(T) {
  let d = 0;
  for (const h of HITS) {
    if (T >= h - 0.07 && T < h) d = Math.max(d, eIn(inv(h - 0.07, h, T)));
    else if (T >= h && T < h + 0.03) d = 1;
    else if (T >= h + 0.03 && T < h + 0.22) d = Math.max(d, 1 - eOut(inv(h + 0.03, h + 0.22, T)));
  }
  return d;
}
function lampI(T) {
  if (T < 4.0) return 0;
  const f = [[4.0, 1], [4.05, 0.15], [4.11, 0.9], [4.16, 0.05], [4.24, 1]];
  let v = 1;
  for (const [t, a] of f) if (T >= t) v = a;
  if (T >= 11.5) v *= lerp(1, 0.4, smooth(11.5, 11.7, T));
  return v;
}
const lit = (x, y, I) => I * Math.exp(-Math.pow((x - 540) / 420, 2)) * (y > 200 ? 1 : 0.3);
const BELT_Y = 1180, CAP_Y = 1146, CAP_L = 190, CAP_R = 34, SPACING = 270, ZOOM_AY = 1200;

function factory(T, frame) {
  const I = lampI(T);
  const amb = 0.035 + 0.025 * smooth(0, 2.5, T);
  const z = eIO(inv(8.0, 9.4, T));
  const s = lerp(1, 2.25, z), ay = lerp(1130, ZOOM_AY, z);
  ctx.save();
  ctx.translate(540, ay); ctx.scale(s, s); ctx.translate(-540, -1130);

  // --- backdrop line work, lit by the lamp
  ctx.lineWidth = 2;
  const line = (x1, y1, x2, y2, base = 0.07) => {
    const L = lit((x1 + x2) / 2, (y1 + y2) / 2, I);
    ctx.strokeStyle = `rgba(214,200,178,${base + amb + 0.32 * L})`;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  for (let x = 0; x <= W; x += 135) line(x, 380, x, 1420, 0.015);
  line(-200, 1420, 1280, 1420, 0.08);
  for (const y of [600, 622]) line(-200, y, 1280, y, 0.05);
  for (let x = 20; x < W; x += 90) line(x, 600, x, 680, 0.03);
  for (const y of [462, 500]) { line(-200, y, 1280, y, 0.05); }
  for (let x = 60; x < W; x += 200) { line(x, 452, x, 510, 0.05); line(x + 14, 452, x + 14, 510, 0.05); }
  // left tank
  ctx.strokeStyle = `rgba(214,200,178,${0.06 + amb + 0.2 * lit(130, 1000, I)})`;
  ctx.beginPath(); ctx.moveTo(40, 1420); ctx.lineTo(40, 800); ctx.quadraticCurveTo(135, 690, 230, 800);
  ctx.lineTo(230, 1420); ctx.stroke();
  for (const y of [900, 1100, 1300]) line(40, y, 230, y, 0.04);
  ctx.strokeRect(118, 960, 34, 90);
  // right cabinet with the one light that is on all night
  ctx.strokeStyle = `rgba(214,200,178,${0.07 + amb + 0.2 * lit(930, 1100, I)})`;
  ctx.strokeRect(830, 860, 210, 560);
  ctx.strokeRect(855, 925, 160, 120);
  for (let i = 0; i < 6; i++) ctx.strokeRect(855 + (i % 3) * 56, 1090 + Math.floor(i / 3) * 56, 40, 40);
  // the cabinet's little screen: tiny scrolling lines (the AI never sleeps)
  ctx.save();
  ctx.beginPath(); ctx.rect(857, 927, 156, 116); ctx.clip();
  ctx.fillStyle = 'rgba(255,166,46,0.06)'; ctx.fillRect(857, 927, 156, 116);
  for (let i = 0; i < 14; i++) {
    const yy = 935 + ((i * 11 - T * 26) % 154 + 154) % 154;
    const w = 30 + rnd(i * 13 + Math.floor((T * 26 + i * 11) / 154)) * 110;
    ctx.fillStyle = `rgba(255,166,46,${0.35 + 0.3 * rnd(i)})`;
    ctx.fillRect(864, yy, w, 3);
  }
  ctx.restore();
  const led = (T % 0.5) < 0.12 ? 1 : 0.25;
  ctx.save(); ctx.shadowColor = COL.amber; ctx.shadowBlur = 24 * led;
  ctx.fillStyle = rgba(AMBER, led); ctx.beginPath(); ctx.arc(1012, 896, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const sg = ctx.createRadialGradient(935, 985, 10, 935, 985, 260);
  sg.addColorStop(0, 'rgba(255,166,46,0.10)'); sg.addColorStop(1, 'rgba(255,166,46,0)');
  ctx.fillStyle = sg; ctx.fillRect(650, 700, 430, 600);

  // --- lamp
  ctx.strokeStyle = 'rgba(200,190,170,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(540, -400); ctx.lineTo(540, 150); ctx.stroke();
  ctx.fillStyle = shade([60, 58, 56], 0.6 + 0.8 * I);
  ctx.beginPath(); ctx.moveTo(522, 150); ctx.lineTo(558, 150); ctx.lineTo(612, 212); ctx.lineTo(468, 212); ctx.closePath(); ctx.fill();
  if (I > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cone = ctx.createLinearGradient(0, 212, 0, 1430);
    cone.addColorStop(0, `rgba(255,170,60,${0.30 * I})`);
    cone.addColorStop(1, `rgba(255,150,40,${0.05 * I})`);
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(478, 212); ctx.lineTo(602, 212); ctx.lineTo(540 + 600, 1430); ctx.lineTo(540 - 600, 1430); ctx.closePath(); ctx.fill();
    const pool = ctx.createRadialGradient(540, 1250, 20, 540, 1250, 640);
    pool.addColorStop(0, `rgba(255,170,70,${0.22 * I})`); pool.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = pool; ctx.fillRect(-200, 700, 1480, 900);
    const bulb = ctx.createRadialGradient(540, 214, 2, 540, 214, 120);
    bulb.addColorStop(0, `rgba(255,236,200,${I})`); bulb.addColorStop(0.2, `rgba(255,190,90,${0.5 * I})`); bulb.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = bulb; ctx.fillRect(400, 90, 280, 260);
    ctx.restore();
  }

  // --- conveyor
  const S = beltSteps(T), off = S * SPACING;
  const bl = 0.12 + 0.9 * lit(540, BELT_Y, I) + amb;
  ctx.fillStyle = shade([44, 42, 46], bl); ctx.fillRect(-300, BELT_Y, 1680, 14);
  ctx.fillStyle = shade([26, 25, 28], bl); ctx.fillRect(-300, BELT_Y + 14, 1680, 30);
  ctx.strokeStyle = `rgba(0,0,0,0.5)`; ctx.lineWidth = 2;
  for (let x = -300 + (off % 36); x < 1380; x += 36) { ctx.beginPath(); ctx.moveTo(x, BELT_Y + 2); ctx.lineTo(x, BELT_Y + 12); ctx.stroke(); }
  for (let x = -280; x < 1380; x += 72) {
    const a = off / 13;
    ctx.strokeStyle = `rgba(214,200,178,${0.08 + 0.35 * lit(x, BELT_Y, I)})`;
    ctx.beginPath(); ctx.arc(x, BELT_Y + 29, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 10 * Math.cos(a), BELT_Y + 29 - 10 * Math.sin(a)); ctx.lineTo(x + 10 * Math.cos(a), BELT_Y + 29 + 10 * Math.sin(a)); ctx.stroke();
  }
  for (const x of [150, 930]) { line(x, BELT_Y + 44, x, 1420, 0.06); line(x - 40, 1420, x, BELT_Y + 44, 0.03); }

  // --- capsules
  const kMin = Math.floor(S) - 3, kMax = Math.ceil(S) + 3;
  for (let k = kMin; k <= kMax; k++) {
    const x = 540 + (S - k) * SPACING;
    if (x < -250 || x > 1330) continue;
    const L = clamp(amb * 2.2 + lit(x, CAP_Y, I));
    ctx.fillStyle = `rgba(0,0,0,${0.5 * I})`;
    ctx.beginPath(); ctx.ellipse(x, BELT_Y + 1, CAP_L * 0.45, 5, 0, 0, Math.PI * 2); ctx.fill();
    const label = k >= 0 && k < STAMPS.length && T >= HITS[k] ? STAMPS[k] : null;
    const isLast = k === STAMPS.length - 1;
    let seamGlow = 0, jx = 0;
    if (isLast && T >= 11.5) {
      seamGlow = smooth(11.5, 11.98, T);
      jx = (rnd(frame) - 0.5) * 4 * seamGlow;
    }
    if (T >= 12.0 && isLast) continue;
    capsuleH(x + jx, CAP_Y, CAP_L, CAP_R, L, label, { seamGlow });
    // stamp flash
    if (k >= 0 && k < HITS.length && T >= HITS[k] && T < HITS[k] + 0.12) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const fl = 1 - (T - HITS[k]) / 0.12;
      const g = ctx.createRadialGradient(x, CAP_Y - CAP_R, 2, x, CAP_Y - CAP_R, 90);
      g.addColorStop(0, `rgba(255,220,160,${0.7 * fl})`); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 100, CAP_Y - CAP_R - 100, 200, 200);
      ctx.restore();
    }
  }

  // --- stamping press
  const d = pressDrop(T);
  const pl = 0.18 + 0.9 * lit(540, 950, I) + amb;
  ctx.fillStyle = shade([58, 58, 64], pl); ctx.fillRect(400, 872, 280, 30);
  ctx.fillStyle = shade([40, 40, 46], pl); ctx.fillRect(486, 902, 108, 112);
  ctx.strokeStyle = shade([120, 116, 110], pl); ctx.lineWidth = 2; ctx.strokeRect(486, 902, 108, 112);
  ctx.fillStyle = rgba(AMBER, 0.75 * clamp(pl)); ctx.fillRect(496, 940, 88, 6);
  const headY = 1014 + lerp(30, 64, d);
  ctx.fillStyle = shade([150, 150, 158], pl); ctx.fillRect(531, 1014, 18, headY - 1014);
  ctx.fillStyle = shade([92, 92, 100], pl); ctx.fillRect(476, headY, 128, 36);
  ctx.fillStyle = shade([30, 30, 34], pl); ctx.fillRect(476, headY + 30, 128, 6);
  for (const x of [400, 680]) { line(x + (x < 500 ? 10 : -10), 902, x + (x < 500 ? 10 : -10), BELT_Y, 0.05); }

  // --- dust in the light
  if (I > 0) {
    for (let i = 0; i < 90; i++) {
      const px = 540 + (rnd(i * 3) - 0.5) * 1000 + Math.sin(T * 0.4 + i) * 24;
      const py = 230 + ((rnd(i * 3 + 1) * 1200 + T * (8 + rnd(i) * 14)) % 1200);
      const a = lit(px, py, I) * (0.25 + 0.5 * Math.sin(T * 2 + i * 1.7) ** 2) * clamp((py - 212) / ((Math.abs(px - 540) + 60) * 2));
      if (a < 0.02) continue;
      ctx.fillStyle = `rgba(255,220,170,${a})`;
      ctx.beginPath(); ctx.arc(px, py, 1 + rnd(i * 5) * 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // focus pull before the reveal: darken everything except the last capsule
  if (T >= 11.45 && T < 12.0) {
    const a = smooth(11.45, 11.65, T) * 0.72;
    ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H);
    const x = 540 + (S - (STAMPS.length - 1)) * SPACING;
    ctx.save(); ctx.translate(540, ay); ctx.scale(s, s); ctx.translate(-540, -1130);
    const g = smooth(11.5, 11.98, T);
    capsuleH(x + (rnd(frame) - 0.5) * 5 * g, CAP_Y, CAP_L, CAP_R, 0.55, STAMPS[STAMPS.length - 1], { seamGlow: g });
    ctx.restore();
  }
}

function actOneText(T) {
  // 0–4: the timestamp and the dark floor
  const sec = 7 + (T >= 1 ? 1 : 0) + (T >= 2 ? 1 : 0) + (T >= 3 ? 1 : 0);
  mono(T, '2026.11.29 · SUN', W / 2, 760, 0.2, 3.7, { size: 26, color: COL.amber, alpha: 0.75, track: 6, rate: 34 });
  if (T >= 0.45 && T < 4.0) {
    const a = smooth(0.45, 0.75, T) * (1 - smooth(3.7, 4.0, T));
    ctx.save();
    ctx.font = `200 132px ${MONO}`; ctx.textAlign = 'center'; ctx.fillStyle = rgba(INK, 0.92 * a);
    ctx.shadowColor = 'rgba(255,200,140,0.35)'; ctx.shadowBlur = 18;
    ctx.fillText(`03:23:${String(sec).padStart(2, '0')}`, W / 2, 920);
    ctx.restore();
  }
  say(T, '周日凌晨，车间的灯是灭的。', W / 2, 1075, { t0: 1.2, t1: 3.65, font: `600 60px ${SERIF}`, stagger: 0.06, track: 4 });
  sub(T, 'SUNDAY, 3:23 AM. THE FACTORY FLOOR IS DARK.', 1140, 1.6, 3.65, { size: 20, alpha: 0.45 });
  // 4–8
  say(T, '但有一条生产线，', W / 2, 330, { t0: 4.55, t1: 7.7, font: `900 80px ${SERIF}`, stagger: 0.05, track: 4 });
  say(T, '从没停过。', W / 2, 445, { t0: 5.3, t1: 7.7, font: `900 80px ${SERIF}`, stagger: 0.07, track: 6, colorAt: (i) => (i < 4 ? COL.ink : COL.amber) });
  sub(T, 'BUT ONE LINE NEVER STOPS.', 510, 5.6, 7.7);
  // 8–11.5
  say(T, '它生产的，', W / 2, 330, { t0: 8.8, t1: 11.35, font: `900 80px ${SERIF}`, stagger: 0.06, track: 4, fout: 0.12 });
  say(T, '不是胶囊——', W / 2, 445, { t0: 9.6, t1: 11.35, font: `900 80px ${SERIF}`, stagger: 0.07, track: 4, fout: 0.12 });
  sub(T, 'WHAT IT MAKES ISN\'T CAPSULES—', 510, 9.9, 11.35);
}

// ------------------------------------------------------------------ ACT II: the reveal (12–16 s)
function burst(T, frame) {
  const tau = T - 12;
  const cx = 540, cy = ZOOM_AY + (CAP_Y - 1130) * 2.25, L = CAP_L * 2.25, r = CAP_R * 2.25;
  // code log scrolling behind everything
  const scroll = 4300 * (1 - Math.exp(-tau * 0.95)) + 170 * tau;
  const la = smooth(12.0, 12.35, T) * (1 - smooth(15.55, 15.95, T));
  ctx.save();
  ctx.font = `400 22px ${MONO}`; ctx.textAlign = 'left';
  const i0 = Math.max(0, Math.floor((scroll - 1960) / 40)), i1 = i0 + 52;
  for (let i = i0; i < i1; i++) {
    const y = 1960 + i * 40 - scroll;
    if (y < -20 || y > H + 20) continue;
    const msg = LOG[i % LOG.length];
    const hash = (rnd(i * 31) * 0xfffffff | 0).toString(16).padStart(7, '0').slice(0, 7);
    const hl = i % 7 === 3;
    ctx.fillStyle = hl ? rgba(AMBER, 0.55 * la) : rgba(INK, 0.2 * la);
    ctx.fillText(`${hash}  ${msg}`, 46, y);
  }
  ctx.restore();
  // dark band so the title reads
  const band = ctx.createLinearGradient(0, 640, 0, 1320);
  band.addColorStop(0, 'rgba(7,7,10,0)'); band.addColorStop(0.3, 'rgba(7,7,10,0.86)');
  band.addColorStop(0.7, 'rgba(7,7,10,0.86)'); band.addColorStop(1, 'rgba(7,7,10,0)');
  ctx.fillStyle = band; ctx.fillRect(0, 640, W, 680);

  // shockwave + sparks
  if (tau < 1.0) {
    const p = tau / 0.9;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(AMBER, clamp(1 - p) * 0.9); ctx.lineWidth = 40 * clamp(1 - p) + 1;
    ctx.beginPath(); ctx.arc(cx, cy, 2100 * eOut(clamp(p)), 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 70; i++) {
      const ang = rnd(i * 17) * Math.PI * 2, sp = 700 + rnd(i * 19) * 1900, life = 0.5 + rnd(i * 23) * 0.5;
      if (tau > life) continue;
      const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
      const x = cx + vx * tau, y = cy + vy * tau + 900 * tau * tau;
      const a = 1 - tau / life;
      ctx.strokeStyle = `rgba(255,${200 + Math.floor(rnd(i) * 55)},150,${a})`; ctx.lineWidth = 2 + rnd(i * 3) * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - vx * 0.03, y - (vy + 1800 * tau) * 0.03); ctx.stroke();
    }
    ctx.restore();
  }
  // capsule halves fly apart
  if (tau < 1.1) {
    const halves = [
      { side: -1, vx: -1500, vy: -1100, w: -5.5 },
      { side: 1, vx: 1400, vy: 500, w: 4.2 },
    ];
    for (const hv of halves) {
      for (let tr = 2; tr >= 0; tr--) {
        const tt = Math.max(0, tau - tr * 0.018);
        const x = cx + hv.side * L * 0.22 + hv.vx * tt, y = cy + hv.vy * tt + 1500 * tt * tt;
        ctx.save();
        ctx.globalAlpha = (1 - smooth(0.6, 1.05, tau)) * (tr === 0 ? 1 : 0.25);
        ctx.translate(x, y); ctx.rotate(hv.w * tt);
        ctx.beginPath();
        if (hv.side < 0) ctx.roundRect(-L * 0.28, -r, L * 0.56, 2 * r, [r, 0, 0, r]);
        else ctx.roundRect(-L * 0.28, -r, L * 0.56, 2 * r, [0, r, r, 0]);
        const g = ctx.createLinearGradient(0, -r, 0, r);
        if (hv.side < 0) { g.addColorStop(0, '#FFB24A'); g.addColorStop(1, '#A4501A'); }
        else { g.addColorStop(0, '#FAF3E6'); g.addColorStop(1, '#A69C8E'); }
        ctx.fillStyle = g; ctx.fill();
        ctx.fillStyle = 'rgba(255,240,210,0.9)';
        ctx.fillRect(hv.side < 0 ? L * 0.28 - 6 : -L * 0.28, -r, 6, 2 * r);
        ctx.restore();
      }
    }
  }
  // the title
  const tp = clamp(tau / 0.45);
  const sc = lerp(1.14, 1, eOut(tp));
  const ta = 1 - smooth(15.5, 15.9, T);
  ctx.save();
  ctx.translate(W / 2, 940); ctx.scale(sc, sc);
  ctx.font = `900 214px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const txt = '是软件。';
  if (tau < 0.32) {
    const g = 1 - tau / 0.32, f = Math.floor(T * 60);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,40,40,${0.8 * g})`; ctx.fillText(txt, -14 * g + (rnd(f) - 0.5) * 20 * g, 0);
    ctx.fillStyle = `rgba(40,220,255,${0.8 * g})`; ctx.fillText(txt, 14 * g, (rnd(f + 3) - 0.5) * 10 * g);
    ctx.globalCompositeOperation = 'source-over';
    for (let b = 0; b < 5; b++) {
      const by = -200 + rnd(f * 5 + b) * 240, bh = 10 + rnd(f * 7 + b) * 40, dx = (rnd(f * 11 + b) - 0.5) * 120 * g;
      ctx.save(); ctx.beginPath(); ctx.rect(-600, by, 1200, bh); ctx.clip();
      ctx.fillStyle = COL.ink; ctx.fillText(txt, dx, 0); ctx.restore();
    }
  }
  ctx.globalAlpha = ta;
  ctx.shadowColor = `rgba(255,170,60,${0.6 * (1 - tp * 0.6)})`; ctx.shadowBlur = 60;
  ctx.fillStyle = COL.ink; ctx.fillText(txt, 0, 0);
  ctx.restore();
  sub(T, 'IT MAKES SOFTWARE.', 1040, 12.35, 15.5, { size: 24, track: 10, alpha: 0.6 });
  say(T, '凌晨 3:23，它刚完成第 9376 号工单。', W / 2, 1230, {
    t0: 13.4, t1: 15.5, font: `600 40px ${SERIF}`, stagger: 0.035, track: 2,
    colorAt: (i) => (i >= 14 && i <= 17 ? COL.amber : COL.ink), alpha: 0.9,
  });
}

// ------------------------------------------------------------------ ACT III: five AI stations (16–24 s)
const NODE_Y = [650, 830, 1010, 1190, 1370], LINE_X = 170, GATE_Y = 1490;
const ACT = [17.0, 18.0, 19.0, 20.0, 21.0];
function dotGrid(alpha) {
  ctx.fillStyle = `rgba(242,236,226,${alpha})`;
  for (let y = 27; y < H; y += 54) for (let x = 27; x < W; x += 54) ctx.fillRect(x - 1, y - 1, 2, 2);
}
function stations(T) {
  const out = 1 - smooth(23.45, 23.95, T);
  ctx.save(); ctx.globalAlpha = out;
  dotGrid(0.06);
  ctx.restore();
  say(T, '流水线上，', W / 2, 300, { t0: 16.05, t1: 23.5, font: `900 82px ${SERIF}`, stagger: 0.05, track: 4, fout: 0.4 });
  say(T, '五个 AI 工位。', W / 2, 410, {
    t0: 16.45, t1: 23.5, font: `900 82px ${SERIF}`, stagger: 0.05, track: 4, fout: 0.4,
    colorAt: (i) => (i === 3 || i === 4 ? COL.amber : COL.ink),
  });
  sub(T, 'FIVE STATIONS. EVERY ONE OF THEM AN AI.', 478, 16.8, 23.5, { size: 20 });

  // pipeline spine
  const grow = eOut(inv(16.0, 16.7, T));
  ctx.save(); ctx.globalAlpha = out;
  ctx.strokeStyle = 'rgba(242,236,226,0.16)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(LINE_X, 560); ctx.lineTo(LINE_X, lerp(560, GATE_Y, grow)); ctx.stroke();
  // capsule position along the spine
  let cy = 560;
  const stops = [[16.6, 560], [17.0, NODE_Y[0]], [18.0, NODE_Y[1]], [19.0, NODE_Y[2]], [20.0, NODE_Y[3]], [21.0, NODE_Y[4]], [23.0, GATE_Y]];
  for (let i = 1; i < stops.length; i++) {
    const [ta, ya] = stops[i - 1], [tb, yb] = stops[i];
    const mv = i === stops.length - 1 ? 0.6 : 0.4;
    if (T >= ta) cy = lerp(ya, yb, eIO(inv(tb - mv, tb, T)));
  }
  if (T >= 16.6) {
    ctx.strokeStyle = COL.amber; ctx.lineWidth = 3;
    ctx.shadowColor = COL.amber; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(LINE_X, 560); ctx.lineTo(LINE_X, cy); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // nodes
  STATIONS.forEach(([role, desc, en], i) => {
    const ny = NODE_Y[i], ta = ACT[i], on = T >= ta;
    const p = inv(ta, ta + 0.35, T);
    // row sweep
    if (T >= ta && T < ta + 0.5) {
      const sx = lerp(LINE_X, 1080, eOut(inv(ta, ta + 0.5, T)));
      const g = ctx.createLinearGradient(sx - 260, 0, sx, 0);
      g.addColorStop(0, 'rgba(255,166,46,0)'); g.addColorStop(1, 'rgba(255,166,46,0.16)');
      ctx.fillStyle = g; ctx.fillRect(sx - 260, ny - 62, 260, 124);
    }
    // ring pulse
    if (T >= ta && T < ta + 0.7) {
      const q = (T - ta) / 0.7;
      ctx.strokeStyle = rgba(AMBER, 0.9 * (1 - q)); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(LINE_X, ny, 16 + 70 * eOut(q), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(LINE_X, ny, 15, 0, Math.PI * 2);
    ctx.fillStyle = on ? COL.amber : COL.bg; ctx.fill();
    ctx.strokeStyle = on ? COL.amber : 'rgba(242,236,226,0.35)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.globalAlpha = out * win(T, 16.2 + i * 0.08, 23.5, 0.4, 0.4);
    ctx.font = `700 22px ${MONO}`; ctx.textAlign = 'right';
    ctx.fillStyle = on ? COL.amber : 'rgba(242,236,226,0.35)';
    ctx.fillText(String(i + 1).padStart(2, '0'), 132, ny + 8);
    ctx.font = `500 18px ${MONO}`; ctx.letterSpacing = '3px';
    ctx.fillStyle = `rgba(242,236,226,${on ? 0.45 : 0.15})`;
    ctx.fillText(en, 1010, ny + 8);
    ctx.letterSpacing = '0px';
    ctx.textAlign = 'left';
    ctx.font = `700 56px ${SERIF}`;
    ctx.fillStyle = `rgba(242,236,226,${lerp(0.16, 1, eOut(p))})`;
    ctx.fillText(role, 228 + (1 - eOut(p)) * 14 * (on ? 1 : 0), ny + 18);
    ctx.globalAlpha = 1;
    ctx.restore(); ctx.save(); ctx.globalAlpha = out;
    say(T, desc, 230, ny + 66, { t0: ta + 0.12, t1: 23.5, font: `400 30px ${SANS}`, align: 'left', stagger: 0.03, dur: 0.3, blur: 0, rise: 8, alpha: 0.62 });
  });
  // the gate waiting at the bottom
  const ga = win(T, 21.6, 23.5, 0.4, 0.4);
  if (ga > 0) {
    const pulse = T >= 23.0 ? 1 - clamp((T - 23.0) / 0.5) : 0;
    ctx.globalAlpha = out * ga;
    ctx.strokeStyle = rgba(AMBER, 0.6 + 0.4 * pulse); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(LINE_X - 40, GATE_Y - 40); ctx.lineTo(LINE_X - 40, GATE_Y + 30);
    ctx.moveTo(LINE_X + 40, GATE_Y - 40); ctx.lineTo(LINE_X + 40, GATE_Y + 30); ctx.stroke();
    ctx.font = `700 44px ${SERIF}`; ctx.textAlign = 'left'; ctx.fillStyle = COL.ink;
    ctx.fillText('质检门', 230, GATE_Y + 14);
    ctx.font = `500 18px ${MONO}`; ctx.letterSpacing = '3px'; ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(242,236,226,0.45)'; ctx.fillText('QUALITY GATE', 1010, GATE_Y + 8);
    ctx.letterSpacing = '0px';
  }
  ctx.globalAlpha = out;
  if (T >= 16.6) capsuleV(LINE_X, cy, 64, 15, 1, 22);
  ctx.restore();
}

// ------------------------------------------------------------------ ACT IV: the gate, mistakes become rules (24–32 s)
function gate(T, frame) {
  const GX1 = 300, GX2 = 780, GY1 = 680, GY2 = 1300, GC = 990;
  const fail = T >= 25.0 && T < 26.0, pass = T >= 31.0 && T < 32.0;
  const state = fail ? RED : pass ? GREEN : AMBER;
  const show = win(T, 24.0, 31.9, 0.05, 0.1);
  dotGrid(0.04);
  // header copy
  say(T, '出厂前，', W / 2, 300, { t0: 24.05, t1: 24.95, font: `900 80px ${SERIF}`, stagger: 0.04, fout: 0.05 });
  say(T, '先过一百多道质检。', W / 2, 410, { t0: 24.2, t1: 24.95, font: `900 80px ${SERIF}`, stagger: 0.035, fout: 0.05, colorAt: i => (i >= 2 && i <= 4 ? COL.amber : COL.ink) });
  sub(T, '100+ AUTOMATED CHECKS BEFORE ANYTHING SHIPS.', 478, 24.3, 24.95, { size: 19 });
  say(T, '不合格？', W / 2, 300, { t0: 25.0, t1: 25.9, font: `900 80px ${SERIF}`, stagger: 0.03, blur: 0, fout: 0.08, color: COL.red });
  say(T, '打回，重做。', W / 2, 410, { t0: 25.12, t1: 25.9, font: `900 80px ${SERIF}`, stagger: 0.03, blur: 0, fout: 0.08 });
  sub(T, 'FAIL? BACK TO THE LINE.', 478, 25.1, 25.9);
  say(T, '错一次，', W / 2, 300, { t0: 26.0, t1: 27.9, font: `900 80px ${SERIF}`, stagger: 0.06, fout: 0.08 });
  say(T, '记一笔。', W / 2, 410, { t0: 26.35, t1: 27.9, font: `900 80px ${SERIF}`, stagger: 0.06, fout: 0.08, colorAt: i => (i >= 1 && i <= 2 ? COL.red : COL.ink) });
  sub(T, 'MAKE A MISTAKE ONCE — WRITE IT DOWN.', 478, 26.5, 27.9, { size: 20 });
  say(T, '错两次，', W / 2, 300, { t0: 28.0, t1: 29.9, font: `900 80px ${SERIF}`, stagger: 0.06, fout: 0.08 });
  say(T, '立规矩。', W / 2, 410, { t0: 28.3, t1: 29.9, font: `900 80px ${SERIF}`, stagger: 0.06, fout: 0.08, colorAt: i => (i >= 1 && i <= 2 ? COL.amber : COL.ink) });
  sub(T, 'MAKE IT TWICE — IT BECOMES A RULE.', 478, 28.4, 29.9, { size: 20 });
  say(T, '改好，', W / 2, 300, { t0: 30.0, t1: 31.85, font: `900 80px ${SERIF}`, stagger: 0.06, fout: 0.1 });
  say(T, '再过一次。', W / 2, 410, { t0: 30.25, t1: 31.85, font: `900 80px ${SERIF}`, stagger: 0.06, fout: 0.1 });
  sub(T, 'FIX IT. RUN IT AGAIN.', 478, 30.4, 31.85);

  const gateVis = win(T, 24.0, 25.95, 0.1, 0.15) + win(T, 30.0, 31.85, 0.15, 0.12);
  if (gateVis > 0) {
    ctx.save(); ctx.globalAlpha = gateVis;
    for (const gx of [GX1, GX2]) {
      ctx.fillStyle = '#17171C'; ctx.beginPath(); ctx.roundRect(gx - 9, GY1, 18, GY2 - GY1, 9); ctx.fill();
      for (let y = GY1 + 20; y < GY2 - 10; y += 28) {
        const lv = 0.25 + 0.75 * (fail || pass ? 1 : (Math.sin(T * 8 - y * 0.02) * 0.5 + 0.5));
        ctx.fillStyle = rgba(state, lv);
        ctx.shadowColor = rgba(state, 1); ctx.shadowBlur = fail || pass ? 16 : 6;
        ctx.beginPath(); ctx.arc(gx, y, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
    }
    // capsule
    let cy = GC, cx = 540;
    if (T < 26) {
      cy = T < 24.35 ? lerp(-250, GC, eOut(inv(24.0, 24.35, T))) : T < 25.55 ? GC : lerp(GC, -350, eIn(inv(25.55, 25.95, T)));
      if (fail) cx += Math.sin(T * 90) * 14 * Math.exp(-(T - 25.0) / 0.18);
    } else {
      cy = T < 30.35 ? lerp(-250, GC, eOut(inv(30.0, 30.35, T))) : T < 31.45 ? GC : lerp(GC, 2300, eIn(inv(31.45, 31.85, T)));
    }
    capsuleV(cx, cy, 250, 58, 1, 40);
    // scanning beam
    const scanning = (T >= 24.35 && T < 25.0) || (T >= 30.35 && T < 31.0);
    if (scanning) {
      const by = GC + Math.sin((T - 24.35) * 15) * 300;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, by - 70, 0, by + 4);
      g.addColorStop(0, 'rgba(255,166,46,0)'); g.addColorStop(1, 'rgba(255,166,46,0.35)');
      ctx.fillStyle = g; ctx.fillRect(GX1, by - 70, GX2 - GX1, 74);
      ctx.fillStyle = 'rgba(255,220,160,0.95)'; ctx.fillRect(GX1, by, GX2 - GX1, 3);
      ctx.restore();
    }
    if (fail || pass) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const k = Math.exp(-(T - (fail ? 25.0 : 31.0)) / 0.5);
      ctx.fillStyle = rgba(state, 0.18 * k); ctx.fillRect(GX1, GY1, GX2 - GX1, GY2 - GY1);
      ctx.restore();
    }
    // stamp
    if (T >= 25.0 && T < 25.95 || T >= 31.0 && T < 31.85) {
      const t0 = fail ? 25.0 : 31.0, p = clamp((T - t0) / 0.16);
      const sc = lerp(2.4, 1, eOut(p));
      ctx.save();
      ctx.translate(540, GC); ctx.rotate(fail ? -0.16 : 0.12); ctx.scale(sc, sc);
      ctx.globalAlpha = gateVis * clamp(p * 3) * (1 - smooth(fail ? 25.5 : 31.4, fail ? 25.6 : 31.5, T));
      ctx.strokeStyle = rgba(state, 1); ctx.lineWidth = 10;
      ctx.beginPath(); ctx.roundRect(-190, -95, 380, 170, 14); ctx.stroke();
      ctx.font = `900 112px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillStyle = rgba(state, 1);
      ctx.fillText(fail ? '打回' : '通过', 0, 34);
      ctx.restore();
    }
    // ticker of real guard names
    let tick = null;
    if (T >= 24.35 && T < 25.0) { const n = Math.floor((T - 24.35) / 0.045); tick = [`✓ ${CHECKS[n % CHECKS.length]}`, `${String(Math.min(86, 12 + n * 6)).padStart(3, ' ')} / 124`, GREEN]; }
    else if (T >= 25.0 && T < 26.0) tick = ['✗ check_dependency_direction', ' 87 / 124', RED];
    else if (T >= 30.35 && T < 31.0) { const n = Math.floor((T - 30.35) / 0.04); tick = [`✓ ${CHECKS[(n + 5) % CHECKS.length]}`, `${String(Math.min(123, 10 + n * 7)).padStart(3, ' ')} / 124`, GREEN]; }
    else if (T >= 31.0 && T < 32.0) tick = ['✓ all checks passed', '124 / 124', GREEN];
    if (tick) {
      ctx.font = `500 24px ${MONO}`; ctx.textAlign = 'left'; ctx.fillStyle = rgba(tick[2], 0.95);
      ctx.fillText(tick[0], 150, 1390);
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(242,236,226,0.6)'; ctx.fillText(tick[1], 930, 1390);
      ctx.fillStyle = 'rgba(242,236,226,0.12)'; ctx.fillRect(150, 1410, 780, 2);
    }
    ctx.restore();
  }

  // 26–30: incidents fall into the ledger, then forge into rules
  if (T >= 26.0 && T < 30.0) {
    const LEDGER = 1080;
    const ledgerA = win(T, 26.0, 29.9, 0.2, 0.1);
    const forged = smooth(28.0, 28.3, T);
    // falling incident tokens
    if (T < 28.15) {
      ctx.save(); ctx.font = `500 21px ${MONO}`; ctx.textAlign = 'center';
      for (let i = 0; i < 150; i++) {
        const ts = 26.0 + rnd(i * 41) * 1.65, tf = ts + 0.45 + rnd(i * 43) * 0.25;
        if (T < ts) continue;
        const x = 120 + rnd(i * 47) * 840;
        const p = clamp((T - ts) / (tf - ts));
        const y = lerp(520, LEDGER - 10, p * p);
        const a = (T < tf ? 1 : 0) * (1 - smooth(28.0, 28.15, T));
        if (a <= 0) continue;
        const id = 1 + Math.floor(rnd(i * 53) * 1176);
        ctx.fillStyle = rgba(RED, 0.75 * a);
        ctx.fillText(`BUG-${String(id).padStart(4, '0')}`, x, y);
      }
      ctx.restore();
    }
    // the ledger line
    ctx.save(); ctx.globalAlpha = ledgerA;
    const lc = forged > 0 ? AMBER : RED;
    ctx.shadowColor = rgba(lc, 1); ctx.shadowBlur = 20 + 30 * forged;
    ctx.fillStyle = rgba(lc, 0.9); ctx.fillRect(140, LEDGER, 800, 4);
    ctx.restore();
    // counters
    const cBug = Math.min(1052, 1052 * eOut(inv(26.15, 27.75, T)));
    ctx.save(); ctx.textAlign = 'center';
    let a = ledgerA * (1 - forged);
    ctx.globalAlpha = a; ctx.font = `800 150px ${MONO}`; ctx.fillStyle = COL.ink;
    ctx.fillText(fmt(cBug), W / 2, 1270);
    ctx.font = `500 22px ${MONO}`; ctx.letterSpacing = '6px'; ctx.fillStyle = rgba(RED, 0.9);
    ctx.fillText('INCIDENTS LOGGED · 故障记录', W / 2, 1330);
    ctx.letterSpacing = '0px';
    a = ledgerA * forged;
    ctx.globalAlpha = a; ctx.font = `800 150px ${MONO}`; ctx.fillStyle = COL.amber;
    ctx.shadowColor = COL.amber; ctx.shadowBlur = 30;
    ctx.fillText('18', W / 2, 1270);
    ctx.shadowBlur = 0;
    ctx.font = `500 22px ${MONO}`; ctx.letterSpacing = '6px'; ctx.fillStyle = rgba(INK, 0.8);
    ctx.fillText('RULES DISTILLED · 条规矩', W / 2, 1330);
    ctx.restore();
    // forged rule list
    if (T >= 28.0) {
      ctx.save(); ctx.font = `500 25px ${MONO}`; ctx.textAlign = 'left';
      RULES.forEach(([id, slug], i) => {
        const t0 = 28.05 + i * 0.07, p = clamp((T - t0) / 0.25);
        if (p <= 0) return;
        const y = 548 + i * 40;
        const hot = Math.exp(-(T - t0) / 0.2);
        const isHit = id === 'RULE-017';
        ctx.globalAlpha = eOut(p) * ledgerA;
        ctx.fillStyle = rgba(AMBER, 1); ctx.fillText(id, 230, y);
        ctx.fillStyle = isHit ? rgba(HOT, 1) : rgba(INK, 0.55 + 0.45 * hot);
        ctx.fillText(slug, 400, y);
        if (isHit) { ctx.fillStyle = rgba(AMBER, 0.12); ctx.fillRect(214, y - 28, 680, 38); }
      });
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------------ ACT V: the daily rhythm (32–38 s)
function flipCard(x, y, w, h, from, to, tf, T) {
  const r = 14, mid = y + h / 2;
  const p1 = clamp((T - tf) / 0.16), p2 = clamp((T - tf - 0.16) / 0.16);
  const half = (digit, top, scaleY = 1, dark = 0) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, top ? y : mid, w, h / 2); ctx.clip();
    ctx.translate(0, mid); ctx.scale(1, top ? scaleY : scaleY); ctx.translate(0, -mid);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#1E1E24'); g.addColorStop(0.5, '#141418'); g.addColorStop(1, '#101013');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
    ctx.font = `800 ${Math.round(h * 0.78)}px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = COL.ink; ctx.fillText(digit, x + w / 2, mid + h * 0.03);
    if (dark > 0) { ctx.fillStyle = `rgba(0,0,0,${dark})`; ctx.fillRect(x, y, w, h); }
    ctx.restore();
  };
  if (T < tf) { half(from, true); half(from, false); }
  else if (p1 < 1) { half(to, true); half(from, false); half(from, true, 1 - p1, p1 * 0.6); }
  else if (p2 < 1) { half(to, true); half(from, false); half(to, false, p2, (1 - p2) * 0.6); }
  else { half(to, true); half(to, false); }
  ctx.fillStyle = '#050506'; ctx.fillRect(x, mid - 2, w, 4);
  ctx.fillStyle = '#2A2A31'; ctx.fillRect(x - 4, mid - 10, 6, 20); ctx.fillRect(x + w - 2, mid - 10, 6, 20);
}
function clock(T) {
  dotGrid(0.035);
  const cw = 196, ch = 286, gap = 18, colon = 64, total = cw * 4 + gap * 2 + colon;
  const x0 = (W - total) / 2, y0 = 760;
  const xs = [x0, x0 + cw + gap, x0 + 2 * cw + gap + colon, x0 + 3 * cw + 2 * gap + colon];
  const A = '0323', B = '1111', C = '1500';
  const enter = eOut(inv(32.0, 32.25, T));
  ctx.save(); ctx.globalAlpha = enter * (1 - smooth(37.7, 37.95, T));
  ctx.translate(0, (1 - enter) * 40);
  for (let i = 0; i < 4; i++) {
    const t1 = 32.12 + i * 0.07, t2 = 35.0 + i * 0.07;
    if (T < t2) flipCard(xs[i], y0, cw, ch, A[i], B[i], t1, T);
    else flipCard(xs[i], y0, cw, ch, B[i], C[i], t2, T);
  }
  const blink = (T % 1) < 0.5 ? 1 : 0.35;
  ctx.fillStyle = rgba(AMBER, blink);
  for (const yy of [y0 + ch * 0.34, y0 + ch * 0.66]) { ctx.beginPath(); ctx.arc(x0 + 2 * cw + gap + colon / 2, yy, 10, 0, Math.PI * 2); ctx.fill(); }
  // 24h rail
  const rx0 = 140, rx1 = 940, ry = 610;
  ctx.strokeStyle = 'rgba(242,236,226,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(rx0, ry); ctx.lineTo(rx1, ry); ctx.stroke();
  ctx.font = `500 18px ${MONO}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(242,236,226,0.4)';
  for (let h = 0; h <= 24; h++) {
    const x = lerp(rx0, rx1, h / 24);
    ctx.fillStyle = 'rgba(242,236,226,0.3)'; ctx.fillRect(x - 1, ry - (h % 6 ? 6 : 12), 2, h % 6 ? 6 : 12);
    if (h % 6 === 0) { ctx.fillStyle = 'rgba(242,236,226,0.4)'; ctx.fillText(String(h).padStart(2, '0'), x, ry + 36); }
  }
  const hx = h => lerp(rx0, rx1, h / 24);
  for (const [h, lab, t] of [[11 + 11 / 60, '封箱 FREEZE', 32.4], [15, '上线 SHIP', 35.4]]) {
    const a = smooth(t, t + 0.3, T);
    ctx.fillStyle = rgba(AMBER, a); ctx.beginPath(); ctx.arc(hx(h), ry, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = `500 18px ${MONO}`; ctx.fillStyle = rgba(AMBER, 0.85 * a); ctx.fillText(lab, hx(h), ry - 26);
  }
  let nh = 3 + 23 / 60;
  if (T >= 32.0) nh = lerp(nh, 11 + 11 / 60, eIO(inv(32.0, 32.45, T)));
  if (T >= 35.0) nh = lerp(11 + 11 / 60, 15, eIO(inv(35.0, 35.45, T)));
  ctx.fillStyle = COL.hot; ctx.shadowColor = COL.amber; ctx.shadowBlur = 16;
  ctx.fillRect(hx(nh) - 2, ry - 22, 4, 44);
  ctx.restore();

  say(T, '每天 11:11，封箱。', W / 2, 1190, { t0: 32.35, t1: 34.9, font: `900 72px ${SERIF}`, stagger: 0.04, fout: 0.08, colorAt: i => (i >= 3 && i <= 7 ? COL.amber : COL.ink) });
  sub(T, 'EVERY DAY AT 11:11, THE LINE FREEZES.', 1255, 32.5, 34.9, { size: 20 });
  say(T, '15:00，准时上线。', W / 2, 1190, { t0: 35.15, t1: 37.7, font: `900 72px ${SERIF}`, stagger: 0.04, fout: 0.25, colorAt: i => (i <= 4 ? COL.amber : COL.ink) });
  sub(T, '15:00 — IT SHIPS. ON TIME.', 1255, 35.3, 37.7, { size: 20 });
  say(T, '周末，也一样。', W / 2, 1370, { t0: 36.3, t1: 37.7, font: `600 46px ${SERIF}`, stagger: 0.06, fout: 0.25, alpha: 0.75 });
}

// ------------------------------------------------------------------ ACT VI: what it built (38–48 s)
function numbers(T) {
  dotGrid(0.035);
  NUMBERS.forEach(([n, label, en], i) => {
    const t0 = 38.0 + i, t1 = t0 + 0.93;
    if (T < t0 || T > t1 + 0.12) return;
    const enter = eOut(clamp((T - t0) / 0.22)), leave = eIn(clamp((T - t1) / 0.12));
    const y = 930 + (1 - enter) * 70 - leave * 70;
    const a = enter * (1 - leave);
    const v = n * eExpo(clamp((T - t0) / 0.55));
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.font = `800 ${n > 9999 ? 200 : 230}px ${MONO}`; ctx.fillStyle = COL.ink;
    ctx.shadowColor = 'rgba(255,166,46,0.45)'; ctx.shadowBlur = 40;
    ctx.fillText(fmt(v), W / 2, y);
    ctx.shadowBlur = 0;
    ctx.font = `700 60px ${SERIF}`; ctx.fillStyle = COL.amber;
    ctx.fillText(label, W / 2, y + 120);
    ctx.font = `500 22px ${MONO}`; ctx.letterSpacing = '8px'; ctx.fillStyle = 'rgba(242,236,226,0.5)';
    ctx.fillText(en, W / 2, y + 175);
    ctx.letterSpacing = '0px';
    ctx.font = `500 20px ${MONO}`; ctx.fillStyle = 'rgba(242,236,226,0.4)';
    ctx.fillText(`0${i + 1} / 04`, W / 2, 560);
    ctx.restore();
  });
  // progress hairline
  if (T >= 38 && T < 42) {
    ctx.fillStyle = 'rgba(242,236,226,0.12)'; ctx.fillRect(240, 600, 600, 2);
    ctx.fillStyle = COL.amber; ctx.fillRect(240, 600, 600 * inv(38, 42, T), 2);
  }
  // the grid of what it built
  if (T >= 42.0 && T < 48.0) {
    const cw = 290, ch = 150, gx = 16, gy = 16, x0 = (W - (3 * cw + 2 * gx)) / 2, y0 = 540;
    const dim = lerp(1, 0.18, smooth(45.0, 45.4, T));
    say(T, '它造出来的：', W / 2, 430, { t0: 42.0, t1: 44.9, font: `900 72px ${SERIF}`, stagger: 0.05, fout: 0.2 });
    sub(T, 'WHAT THE LINE BUILT', 480, 42.15, 44.9, { size: 20 });
    MODULES.forEach(([zh, en], i) => {
      const t0 = 42.25 + i * 0.22, p = clamp((T - t0) / 0.2);
      if (p <= 0) return;
      const x = x0 + (i % 3) * (cw + gx), y = y0 + Math.floor(i / 3) * (ch + gy);
      const hot = Math.exp(-(T - t0) / 0.3);
      ctx.save(); ctx.globalAlpha = eOut(p) * dim;
      ctx.fillStyle = rgba(AMBER, 0.05 + 0.25 * hot); ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = rgba(AMBER, 0.35 + 0.65 * hot); ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
      ctx.textAlign = 'center';
      ctx.font = `700 ${zh.length > 2 ? 46 : 54}px ${SERIF}`; ctx.fillStyle = COL.ink;
      ctx.fillText(zh, x + cw / 2, y + 86);
      ctx.font = `500 15px ${MONO}`; ctx.letterSpacing = '3px'; ctx.fillStyle = 'rgba(242,236,226,0.45)';
      ctx.fillText(en, x + cw / 2, y + 124);
      ctx.restore();
    });
    // summary over the dimmed grid
    const bandA = smooth(45.0, 45.4, T);
    const band = ctx.createLinearGradient(0, 720, 0, 1120);
    band.addColorStop(0, 'rgba(7,7,10,0)'); band.addColorStop(0.25, `rgba(7,7,10,${0.9 * bandA})`);
    band.addColorStop(0.75, `rgba(7,7,10,${0.9 * bandA})`); band.addColorStop(1, 'rgba(7,7,10,0)');
    ctx.fillStyle = band; ctx.fillRect(0, 720, W, 400);
    const zoom = 1 + 0.06 * eIn(inv(45.2, 48.0, T));
    ctx.save(); ctx.translate(W / 2, 900); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -900);
    say(T, '一家工厂的整套业务系统，', W / 2, 870, { t0: 45.15, t1: 48.5, font: `900 74px ${SERIF}`, stagger: 0.04 });
    say(T, '就这样，一单一单造出来。', W / 2, 985, { t0: 45.7, t1: 48.5, font: `900 74px ${SERIF}`, stagger: 0.04, colorAt: i => (i >= 4 && i <= 7 ? COL.amber : COL.ink) });
    sub(T, 'A WHOLE OPERATING SYSTEM. ONE ORDER AT A TIME.', 1060, 46.2, 48.5, { size: 19 });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ ACT VII: the human (48–54 s)
function human(T) {
  if (T < 50.0) {
    say(T, '那，人呢？', W / 2, 950, { t0: 48.15, t1: 49.7, font: `900 124px ${SERIF}`, stagger: 0.13, dur: 0.7, blur: 16, track: 6, fout: 0.25 });
    sub(T, 'AND THE HUMANS?', 1040, 48.8, 49.7, { size: 22, track: 10 });
  } else if (T < 52.0) {
    say(T, '人只做一件事——', W / 2, 800, { t0: 50.0, t1: 51.8, font: `600 62px ${SERIF}`, stagger: 0.05, fout: 0.18, alpha: 0.85 });
    say(T, '拍板。', W / 2, 1090, { t0: 50.9, t1: 51.8, font: `900 240px ${SERIF}`, stagger: 0.05, dur: 0.14, blur: 0, rise: 0, pop: 1.6, glow: 'rgba(255,166,46,0.55)', glowBlur: 50, fout: 0.18 });
    sub(T, 'THEY MAKE THE CALL.', 1180, 51.0, 51.8, { size: 22, track: 10 });
  } else {
    const g = ctx.createRadialGradient(W / 2, 940, 20, W / 2, 940, 700);
    const a = win(T, 52.0, 53.7, 0.8, 0.3);
    g.addColorStop(0, `rgba(255,150,50,${0.16 * a})`); g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 200, W, 1500);
    say(T, '机器做工，', W / 2, 880, { t0: 52.0, t1: 53.75, font: `900 124px ${SERIF}`, stagger: 0.08, dur: 0.55, track: 8, fout: 0.25 });
    say(T, '人做主。', W / 2, 1050, { t0: 52.5, t1: 53.75, font: `900 124px ${SERIF}`, stagger: 0.09, dur: 0.55, track: 8, fout: 0.25, colorAt: i => (i >= 1 && i <= 2 ? COL.amber : COL.ink), glow: 'rgba(255,166,46,0.3)' });
    sub(T, 'MACHINES DO THE WORK. PEOPLE DECIDE.', 1135, 52.8, 53.75, { size: 21, track: 6 });
  }
}

// ------------------------------------------------------------------ ACT VIII: the call to action (54–60 s)
function finale(T, frame) {
  const m = eOut(inv(54.2, 54.8, T));
  ctx.save(); ctx.globalAlpha = m;
  capsuleH(W / 2, 400, 150, 28, 1, null);
  ctx.restore();
  say(T, '夜班', W / 2, 545, { t0: 54.3, font: `900 76px ${SERIF}`, stagger: 0.1, track: 24 });
  sub(T, 'NIGHT SHIFT', 600, 54.5, 99, { size: 20, track: 14, alpha: 0.55 });
  say(T, '你的工厂，', W / 2, 800, { t0: 54.7, font: `900 86px ${SERIF}`, stagger: 0.06, track: 4 });
  say(T, '也可以有一个夜班。', W / 2, 915, { t0: 55.1, font: `900 86px ${SERIF}`, stagger: 0.05, track: 4, colorAt: i => (i >= 6 && i <= 7 ? COL.amber : COL.ink) });
  const dl = eOut(inv(55.7, 56.3, T));
  ctx.fillStyle = COL.amber; ctx.fillRect(W / 2 - 300 * dl, 990, 600 * dl, 3);
  say(T, '中小企业 AI 落地 · 自建 AI 工厂', W / 2, 1065, { t0: 56.0, font: `500 36px ${SANS}`, stagger: 0.02, blur: 0, rise: 10, alpha: 0.7 });
  say(T, '关注我，下一集拆解第一个 AI 工位', W / 2, 1135, { t0: 56.5, font: `700 38px ${SANS}`, stagger: 0.02, blur: 0, rise: 10, colorAt: i => (i <= 2 ? COL.amber : COL.ink) });
  // the cabinet LED from the first shot, still blinking
  if (T >= 57.0) {
    const led = (T % 0.5) < 0.12 ? 1 : 0.25;
    ctx.save(); ctx.shadowColor = COL.amber; ctx.shadowBlur = 24 * led;
    ctx.fillStyle = rgba(AMBER, led * smooth(57.0, 57.3, T));
    ctx.beginPath(); ctx.arc(W / 2, 1250, 7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}

// ------------------------------------------------------------------ main
function renderFrame(T, frame = Math.round(T * FPS), opts = {}) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
  const [sx, sy] = shake(T);
  ctx.translate(sx, sy);
  if (T < 12.0) { factory(T, frame); if (!opts.noText) actOneText(T); }
  else if (T < 16.0) burst(T, frame);
  else if (T < 24.0) stations(T);
  else if (T < 32.0) gate(T, frame);
  else if (T < 38.0) clock(T);
  else if (T < 48.0) numbers(T);
  else if (T < 54.0) human(T);
  else finale(T, frame);
  ctx.restore();
  if (!opts.noPost) post(T, frame);
}

// Load every glyph the film uses before the first frame.
const ALL_TEXT = [
  '2026.11.29 · SUN 03:23:0789 周日凌晨，车间的灯是灭的。但有一条生产线，从没停过。它生产的，不是胶囊——是软件。',
  '凌晨 3:23，它刚完成第 9376 号工单。流水线上，五个 AI 工位。质检门',
  STATIONS.flat().join(''), '出厂前，先过一百多道质检。不合格？打回，重做。错一次，记一笔。错两次，立规矩。改好，再过一次。通过',
  '故障记录 条规矩 每天 11:11，封箱。15:00，准时上线。周末，也一样。封箱 FREEZE 上线 SHIP',
  NUMBERS.map(n => n[1]).join(''), MODULES.map(m => m[0]).join(''), '它造出来的：一家工厂的整套业务系统，就这样，一单一单造出来。',
  '那，人呢？人只做一件事——拍板。机器做工，人做主。夜班 你的工厂，也可以有一个夜班。',
  '中小企业 AI 落地 · 自建 AI 工厂 关注我，下一集拆解第一个 AI 工位 ✓✗',
  '凌晨三点，车间熄灯 AI 生产线没停过 一家保健品工厂 · 136 天 · 4,855 张工单',
].join('');
async function ready() {
  const specs = [`600 40px ${SERIF}`, `700 40px ${SERIF}`, `900 40px ${SERIF}`, `400 40px ${SANS}`, `500 40px ${SANS}`,
    `700 40px ${SANS}`, `200 40px ${MONO}`, `400 40px ${MONO}`, `500 40px ${MONO}`, `700 40px ${MONO}`, `800 40px ${MONO}`];
  const ascii = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+-/<>()[]{}.,:;\'"_=!?—·✓✗ ';
  await Promise.all(specs.map(s => document.fonts.load(s, ALL_TEXT + ascii)));
  await document.fonts.ready;
  const missing = specs.filter(s => !document.fonts.check(s, ALL_TEXT));
  return { missing, faces: [...document.fonts].filter(f => f.status === 'loaded').length };
}
// Cover (封面): lit factory + title. Key text stays inside the centered 3:4 crop (y 240–1680).
function renderCover() {
  renderFrame(6.92, 207, { noText: true, noPost: true });
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(7,7,10,0.92)'); g.addColorStop(0.42, 'rgba(7,7,10,0.55)');
  g.addColorStop(0.62, 'rgba(7,7,10,0.15)'); g.addColorStop(1, 'rgba(7,7,10,0.7)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `500 30px ${MONO}`; ctx.letterSpacing = '8px'; ctx.fillStyle = rgba(AMBER, 0.9);
  ctx.fillText('SUN 03:23 AM', W / 2, 330);
  ctx.letterSpacing = '40px';
  ctx.font = `900 250px ${SERIF}`; ctx.fillStyle = COL.ink;
  ctx.shadowColor = 'rgba(255,166,46,0.5)'; ctx.shadowBlur = 60;
  ctx.fillText('夜班', W / 2 + 20, 600);
  ctx.shadowBlur = 0; ctx.letterSpacing = '0px';
  ctx.font = `900 64px ${SERIF}`; ctx.fillStyle = COL.ink;
  ctx.fillText('凌晨三点，车间熄灯', W / 2, 730);
  ctx.fillStyle = COL.amber;
  ctx.fillText('AI 生产线没停过', W / 2, 820);
  ctx.font = `500 30px ${SANS}`; ctx.fillStyle = 'rgba(242,236,226,0.8)';
  ctx.fillText('一家保健品工厂 · 136 天 · 4,855 张工单', W / 2, 1590);
  ctx.restore();
  post(6.92, 3);
}
window.renderCover = renderCover;
window.renderFrame = renderFrame;
window.filmReady = ready();
window.FILM = { W, H, FPS, DURATION };
const qs = new URLSearchParams(location.search);
if (qs.has('t')) window.filmReady.then(() => renderFrame(parseFloat(qs.get('t'))));
