"""质检门 / THE QUALITY GATE — AI 工厂 第 3 集.
Original score + sound design, synthesized from numpy/scipy.
复用接单员 music.py 的乐器/混音架构,写新的段落。
120 BPM, DUR = 52.5s。段落切点按 GateFilm.tsx 的章节边界:

  0– 5s  HOOK     —— 按下 → BLOCKED,红灯闪,警报
  5–14s  WALL     —— 109 道墙逐个亮起,稳定节拍
 14–24s  NUMBERS  —— 986→18→109 漏斗下行,三段落点
 24–33s  FAIL     —— judgement card 落下,真实案例被拦
 33–41s  MANIFESTO —— 金句,低八度 piano + pad
 41–52.5 SIGNATURE —— 落款,高潮 D major 收束

每个音效时间点对 gate-scenes.tsx 中关键画面事件。
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile
import sys
sys.path.insert(0, '/workspace/films/intake/src')
# 直接复用 intake 的整套乐器/混音函数(DRY RUN:路径固定)
# 但直接 import 太脆,这里重新 inline 一遍核心函数
import importlib.util
spec = importlib.util.spec_from_file_location("intake_music", "/workspace/films/intake/src/music.py")
intake = importlib.util.module_from_spec(spec)
spec.loader.exec_module(intake)

SR = intake.SR
rng = intake.rng
ta = intake.ta
noise = intake.noise
mtof = intake.mtof
fade = intake.fade
place = intake.place
kick = intake.kick
boom = intake.boom
clap = intake.clap
snare = intake.snare
hat = intake.hat
tick = intake.tick
chk = intake.chk
stamp = intake.stamp
buzzer = intake.buzzer
gavel = intake.gavel
bell = intake.bell
blip = intake.blip
piano = intake.piano
pad = intake.pad
bass_note = intake.bass_note
pluck = intake.pluck
hp = intake.hp
lp = intake.lp
bp = intake.bp
riser = intake.riser
whoosh = intake.whoosh
pop = intake.pop
glide = intake.glide
braam = intake.braam
crash = intake.crash
jsrnd = intake.jsrnd
seg_of = intake.seg_of
frange = intake.frange
SEG_EDGES = intake.SEG_EDGES
buf = intake.buf
sbuf = intake.sbuf
mix = intake.mix
send = intake.send


# ----------------------------------------------------------------------------- 重设全局到本片段时长
DUR = 52.5
N = int(SR * DUR)
# 清空旧 mix/send 字典
intake.mix.clear()
intake.send.clear()
# monkey-patch buf/sbuf 让它们用新 N
def _buf(seg, bus):
    key = (seg, bus)
    if key not in intake.mix:
        intake.mix[key] = [np.zeros(N, np.float32), np.zeros(N, np.float32)]
    return intake.mix[key]
def _sbuf(seg):
    if seg not in intake.send:
        intake.send[seg] = [np.zeros(N, np.float32), np.zeros(N, np.float32)]
    return intake.send[seg]
intake.buf = _buf
intake.sbuf = _sbuf
buf = _buf
sbuf = _sbuf
original_place = intake.place
def _place(sig, t, gain=1.0, pan=0.0, rev=0.0, bus='fx', seg=None):
    if seg is None:
        seg = seg_of(t)
    if sig.ndim == 1:
        l = r = sig
    else:
        l, r = sig
    i = int(round(t * SR))
    if i >= N:
        return
    n = min(len(l), N - i)
    gl = gain * np.cos((pan + 1) * np.pi / 4) * np.sqrt(2)
    gr = gain * np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
    L, R = intake.buf(seg, bus)
    L[i:i + n] += (l[:n] * gl).astype(np.float32)
    R[i:i + n] += (r[:n] * gr).astype(np.float32)
    if rev > 0:
        SL, SRr = intake.sbuf(seg)
        SL[i:i + n] += (l[:n] * gl * rev).astype(np.float32)
        SRr[i:i + n] += (r[:n] * gr * rev).astype(np.float32)
intake.place = _place
place = _place

# 重写 seg_of,用新的切点
SEG_EDGES = [0.0, 4.8, 14.0, 24.0, 33.0, 41.0, 52.8]  # 硬切点:每段落准章节边界
def seg_of_2(t):
    for i in range(len(SEG_EDGES) - 1):
        if SEG_EDGES[i] <= t < SEG_EDGES[i + 1]:
            return i
    return len(SEG_EDGES) - 2
intake.seg_of = seg_of_2
seg_of = seg_of_2


# ----------------------------------------------------------------------------- harmony
# 质检门全片 D 小调 → D 大调,从黑暗到明亮。
CHORDS = [
    (0,  None),       # 0–4.8 钩子:无和声,纯打击
    (4.8, "Dm"),      # 4.8 起墙
    (14,  "F"),       # 漏斗下行:F → Dm → Bb,每个数字落一个和弦
    (16,  "Dm"),
    (18,  "Bb"),
    (20,  "F"),
    (22,  "Dm"),
    (24,  "Dm"),      # judgement
    (30,  "Bb"),
    (33,  "Gm"),      # 金句低八度
    (36,  "F"),
    (38,  "Dm"),
    (41,  "Dm"),      # 落款起
    (44,  "D"),
    (47,  "B"),
    (49,  "D"),
]
BASS = {"Dm": 38, "Bb": 34, "F": 41, "C": 36, "Gm": 31, "A": 33, "D": 38, "B": 47}
PADV = {"Dm": [50, 53, 57, 62], "Bb": [53, 58, 62], "F": [53, 57, 60, 65],
        "Gm": [55, 58, 62], "D": [50, 54, 57, 62, 66], "B": [59, 62, 66, 71]}
ARP = {"Dm": [62, 65, 69, 74, 77], "Bb": [58, 62, 65, 70, 74], "F": [60, 65, 69, 72, 77],
       "Gm": [62, 67, 70, 74, 79], "D": [62, 66, 69, 74, 78], "B": [63, 67, 70, 74, 79]}
ARP_PAT = [0, 1, 2, 3, 4, 3, 2, 1]


def chord_at(t):
    name = None
    for s, n in CHORDS:
        if t >= s:
            name = n
    return name if name else None


def groove(t0, t1, clap_on=True, hats=True, open_hats=True, arp=True, bass=True, kick_on=True, arp_gain=0.085, bass_cut=900, energy=1.0):
    for t in frange(t0, t1, 0.125):
        rel = t % 2.0
        beat = abs((t * 2) - round(t * 2)) < 1e-6
        if kick_on and beat:
            place(kick(decay=0.22), t, 0.75 * energy, bus='drums')
        if clap_on and any(abs(rel - x) < 1e-6 for x in (0.5, 1.5)):
            place(clap(), t, 0.38 * energy, rev=0.22, bus='drums')
        if hats:
            off8 = abs((t * 4) - round(t * 4)) < 1e-6 and not beat
            if off8 and open_hats:
                place(hat(True), t, 0.06 * energy, pan=0.25, bus='drums')
            else:
                place(hat(), t, (0.055 if abs((t * 4) - round(t * 4)) < 1e-6 else 0.035) * energy, pan=0.3, bus='drums')
        name = chord_at(t + 1e-6)
        if bass and abs((t * 4) - round(t * 4)) < 1e-6 and name in BASS:
            m = BASS[name] + (12 if (t * 4) % 2 == 1 else 0)
            place(bass_note(m, 0.24, bass_cut), t, 0.22 * energy, bus='bass')
        if arp and name in ARP:
            i = int(round((t - t0) * 8))
            m = ARP[name][ARP_PAT[i % 8]]
            place(pluck(mtof(m), 0.45), t, arp_gain, pan=0.4 * np.sin(i * 0.9), rev=0.25, bus='music')


def pads(t0, t1, gain=1.0, cutoff=1600):
    edges = [s for s, _ in CHORDS if t0 <= s < t1]
    starts = sorted(set([t0] + edges))
    for i, s in enumerate(starts):
        e = starts[i + 1] if i + 1 < len(starts) else t1
        name = chord_at(s + 1e-6)
        if name and name in PADV:
            place(pad(PADV[name], e - s, att=0.3, rel=0.6, cutoff=cutoff), s, gain, rev=0.35, bus='music')


def hit(t, g=0.6, crash_g=0.1):
    place(boom(70, 32, 1.4, 0.4), t, g, bus='drums')
    if crash_g:
        place(crash(1.6), t, crash_g, bus='drums', rev=0.2)


kicks = []
def K(t, g=0.9, **kw):
    kicks.append((t, g))
    place(kick(**kw), t, g, bus='drums')


# ----------------------------------------------------------------------------- S1 0–4.8  HOOK
# 安静 → 按钮按下(2.2s) → BLOCKED 红灯(2.9s) → 警报(3.2s)
# 纯打击,无和声,营造"出事了"的紧张感
place(boom(45, 22, 2.5, 1.2), 0.0, 0.5, bus='drums')  # 开场一个深 boom
# 按钮按下(画面 2.2s = 帧 66)
place(clap(d=0.12, tail=0.04), 2.2, 0.7, rev=0.15, bus='drums')
place(whoosh(0.25, True), 2.2, 0.15, bus='fx')
# BLOCKED 红灯爆闪(2.9s = 帧 87) —— buzzer + boom
place(buzzer(d=0.9), 2.9, 0.65, rev=0.25, bus='fx')
place(boom(85, 30, 1.2, 0.8), 2.9, 0.9, bus='drums')
place(kick(f0=220, f1=40, pd=0.04, decay=0.8, click=0.9, drive=2.2, d=2.0), 2.9, 1.0, bus='drums')
place(braam([22, 34, 41, 46, 53], d=2.0, cutoff=900), 2.9, 0.55, bus='music', rev=0.4)
# 红灯闪两下(3.3, 3.7)
place(blip(1400, 0.14), 3.3, 0.18, pan=0.3, bus='fx')
place(blip(1800, 0.14), 3.7, 0.18, pan=-0.3, bus='fx')
place(glide(900, 200, 0.35, 0.3), 3.95, 0.22, bus='fx')  # 警报滑下去进 cut


# ----------------------------------------------------------------------------- S2 4.8–14.0  WALL
# 109 道墙逐个 PASS —— 每道守卫一个 tick + 一个 PASS blip
# 稳定 Dm groove,每 0.25s 一下 tick
pads(4.8, 14.0, 0.85, 1400)
for t in frange(4.8, 14.0, 0.5):
    K(t, 0.75)
    place(hat(), t + 0.25, 0.04, pan=0.3, bus='drums')
# wall 上每道守卫 PASS 的声音(用 jsrnd 种子让每次时间戳可复现)
for i in range(109):
    t_start = 5.5
    t_end = 13.0
    ti = t_start + jsrnd(i * 113) ** 0.55 * (t_end - t_start)  # 时间上先稀疏后密集
    place(tick(3200 + 60 * (i % 11), tau=0.002), ti, 0.07, pan=(jsrnd(i * 151) - 0.5) * 1.2, bus='fx')
    if jsrnd(i * 173) > 0.55:  # 大约一半带 PASS blip
        place(blip(1700 + 300 * jsrnd(i * 191), 0.05), ti + 0.04, 0.035, pan=(jsrnd(i * 193) - 0.5) * 1.4, bus='fx')
# 大数字 109 亮起(画面 6.2s = 帧 186)
place(riser(1.5, 400, 8000, (180, 1200)), 5.8, 0.28, bus='fx')
place(boom(70, 30, 2.0, 0.8), 6.2, 0.85, bus='drums')
place(crash(2.0), 6.2, 0.15, rev=0.4, bus='drums')
place(bell(mtof(74), 2.4, ratio=2.0, idx=1.4, tau=0.9), 6.2, 0.1, rev=0.55, bus='music')
# groove 稳定
groove(6.5, 14.0, energy=0.8, arp_gain=0.07, bass_cut=850)


# ----------------------------------------------------------------------------- S3 14.0–24.0  NUMBERS —— 986→18→109
# 三个数字依次落下,每段有一个 boom + 一段过渡
pads(14.0, 24.0, 0.85, 1500)

# 986 落下 (画面 15.8s = 帧 474)
place(whoosh(0.5, False), 15.4, 0.18, bus='fx')
hit(15.8, 0.8, 0.16)
place(piano(62, 0.7, d=3.0), 15.8, 0.2, rev=0.5, bus='music')
place(piano(57, 0.6, d=3.0), 15.8, 0.13, rev=0.5, bus='music')
for j in range(10):
    place(blip(800 + 100 * j, 0.03), 15.8 + 0.025 * j, 0.03, pan=0.2, bus='fx')
# 箭头 ↓ (画面 16.9s)
place(glide(600, 200, 0.3, 0.2), 16.9, 0.15, bus='fx')
place(boom(50, 24, 1.2, 0.5), 16.9, 0.4, bus='drums')

# 18 落下 (画面 18.4s = 帧 552)
place(whoosh(0.45, False), 18.0, 0.16, bus='fx')
hit(18.4, 0.7, 0.12)
place(piano(65, 0.7, d=3.0), 18.4, 0.2, rev=0.5, bus='music')
place(piano(60, 0.6, d=3.0), 18.4, 0.13, rev=0.5, bus='music')

# 箭头 ↓ (画面 19.6s)
place(glide(600, 200, 0.3, 0.2), 19.6, 0.15, bus='fx')
place(boom(50, 24, 1.2, 0.5), 19.6, 0.4, bus='drums')

# 109 落下 (画面 21.1s = 帧 633)
place(riser(1.3, 400, 9000, (180, 1200)), 20.6, 0.25, bus='fx')
hit(21.1, 1.0, 0.2)
place(piano(62, 0.85, d=4.5), 21.1, 0.22, rev=0.55, bus='music')
place(piano(50, 0.7, d=4.5), 21.1, 0.14, rev=0.55, bus='music')
place(piano(57, 0.6, d=4.5), 21.2, 0.12, rev=0.55, bus='music')
place(piano(65, 0.65, d=4.5), 21.3, 0.14, rev=0.55, bus='music')
place(bell(mtof(74), 3.0, ratio=2.0, idx=1.6, tau=1.1), 21.1, 0.12, rev=0.55, bus='music')

# 数字稳定后 groove 继续
groove(21.5, 24.0, energy=0.9, arp_gain=0.08)


# ----------------------------------------------------------------------------- S4 24.0–33.0  FAIL —— judgement card
# 低八度,严肃,judgement 砸下来(24.2s),proposed fix 提示(26.5),rerun 跑(29),全绿(31)
pads(24.0, 33.0, 0.55, 1200)
for t in frange(24.0, 33.0, 0.5):
    place(hat(), t, 0.035, pan=0.3, bus='drums')
place(boom(45, 22, 3.0, 1.5), 24.0, 0.7, bus='drums')  # 段落起

# judgement card 砸下来 (24.2s = 帧 726)
place(gavel(), 24.2, 0.85, rev=0.55, bus='fx')
place(boom(60, 28, 2.0, 0.8), 24.2, 0.9, bus='drums')
K(24.2, 0.95, f0=220, f1=38, pd=0.05, decay=0.6, click=0.8, drive=2.2)
place(braam([26, 38, 45], d=1.8, cutoff=700), 24.2, 0.5, bus='music', rev=0.4)
# BLOCKED 红字
place(buzzer(d=0.6), 24.8, 0.55, rev=0.3, bus='fx')
place(stamp(), 24.8, 0.7, rev=0.3, bus='fx')
# check_dependency_direction 出现(25.3s)
place(chk(), 25.3, 0.28, bus='fx')
place(tick(4800, tau=0.003), 25.5, 0.05, bus='fx')
# PROPOSED FIX 提示(26.5s)
place(whoosh(0.25, True), 26.3, 0.12, bus='fx')
place(blip(1600, 0.1), 26.5, 0.15, pan=0.3, rev=0.3, bus='fx')
place(bell(mtof(71), 1.5, ratio=2.0, idx=1.2, tau=0.6), 26.5, 0.08, rev=0.45, bus='music')
# 命令行打字声(27.0s ~ 28.5s)
for i in range(20):
    place(tick(3500, tau=0.002), 27.0 + i * 0.075, 0.05, pan=jsrnd(i * 223) * 0.8, bus='fx')
# rerun CHECK 跑 (29s ~ 30.7s)
for i in range(9):
    place(tick(3000 + 80 * i, tau=0.002), 29.0 + i * 0.18, 0.06, bus='fx')
    place(blip(1700 + 200 * i, 0.05), 29.0 + i * 0.18, 0.03, bus='fx')
# ALL GREEN ✓ (30.7s)
place(riser(0.6, 600, 9000, (220, 1400)), 30.1, 0.18, bus='fx')
place(boom(65, 28, 1.5, 0.7), 30.7, 0.7, bus='drums')
place(bell(mtof(74), 2.0, ratio=2.0, idx=1.4, tau=0.8), 30.7, 0.1, rev=0.5, bus='music')
# ✓ 点一下
place(pop(1600), 30.8, 0.22, rev=0.25, bus='fx')


# ----------------------------------------------------------------------------- S5 33.0–41.0  MANIFESTO —— 金句
# 低八度 piano,安静,金句砸在 33.8s / 34.9s / 37.2s / 38.8s
# 金句 33.8s "规则写进机器" / 34.9s "而不是写进记忆"
place(boom(40, 20, 2.5, 1.0), 33.0, 0.5, bus='drums')
place(riser(1.0, 300, 6000, (120, 800)), 32.2, 0.2, bus='fx')
pads(33.0, 41.0, 0.5, 1100)

place(piano(41, 0.55, d=5.0), 33.0, 0.22, rev=0.55, bus='music')  # F 低八度,安静入场
place(piano(46, 0.45, d=5.0), 33.0, 0.14, rev=0.55, bus='music')

# "规则写进机器" 金句砸落 (33.8s,画面帧≈1014)
place(glide(500, 200, 0.5, 0.4), 33.5, 0.15, bus='fx')
place(piano(50, 0.75, d=4.0), 33.8, 0.24, rev=0.55, bus='music')
place(piano(57, 0.55, d=4.0), 33.8, 0.16, rev=0.55, bus='music')
place(piano(62, 0.55, d=4.0), 33.8, 0.14, rev=0.55, bus='music')

# "而不是写进记忆" 金句砸落 (34.9s,画面帧≈1047)
place(glide(500, 200, 0.5, 0.4), 34.6, 0.15, bus='fx')
place(piano(49, 0.7, d=4.0), 34.9, 0.24, rev=0.55, bus='music')
place(piano(56, 0.55, d=4.0), 34.9, 0.16, rev=0.55, bus='music')
place(piano(64, 0.55, d=4.0), 34.9, 0.14, rev=0.55, bus='music')

# 印章 "守门" 砸下 (35.8s,画面帧≈1074)
place(stamp(), 35.8, 0.9, rev=0.35, bus='fx')
place(boom(55, 28, 1.5, 0.6), 35.8, 0.8, bus='drums')

# 方法 ①②③ 逐条弹出 (37.2, 38.0, 38.8)
for i, t in enumerate([37.2, 38.0, 38.8]):
    place(whoosh(0.2, True), t - 0.2, 0.1, bus='fx')
    place(blip(1400 + 300 * i, 0.1), t, 0.18, rev=0.3, pan=0.2, bus='fx')
    place(bell(mtof(69 + i * 3), 1.5, ratio=2.0, idx=1.2, tau=0.6), t, 0.08, rev=0.45, bus='music')


# ----------------------------------------------------------------------------- S6 41.0–52.8  SIGNATURE —— 落款 D major
# 画面帧:片名卡 stamp 落下 42.6s(帧 1278),金句 43.4s,落款 45.3s
pads(41.0, 52.8, 0.95, 1800)
place(pad(PADV["D"], 6.0, att=0.4, rel=3.0, cutoff=2200), 44.0, 1.2, rev=0.5, bus='music')
place(pad(PADV["B"], 3.0, att=0.3, rel=2.5, cutoff=2000), 47.0, 1.0, rev=0.5, bus='music')
place(pad(PADV["D"], 5.0, att=0.3, rel=3.5, cutoff=2200), 49.0, 1.1, rev=0.5, bus='music')

# groove
for t in frange(41.0, 52.5, 0.5):
    K(t, 0.75)
    place(clap(), t + 0.25, 0.3, rev=0.2, bus='drums')
    place(hat(), t + 0.125, 0.04, pan=0.3, bus='drums')
    place(hat(True), t + 0.375, 0.06, pan=0.25, bus='drums')
# bass walk
for t in frange(41.0, 52.5, 0.25):
    name = chord_at(t + 1e-6)
    if name and name in BASS:
        m = BASS[name] + (12 if (t * 4) % 2 == 1 else 0)
        place(bass_note(m, 0.28, 700), t, 0.24, bus='bass')

# title card 落下 (42.6s)
place(riser(1.2, 400, 10000, (180, 1400)), 41.4, 0.25, bus='fx')
place(kick(f0=180, f1=38, pd=0.05, decay=0.65, click=0.8, drive=2.2, d=1.8), 42.6, 1.0, bus='drums')
place(boom(65, 30, 3.0, 1.1), 42.6, 0.9, bus='drums')
place(crash(3.0), 42.6, 0.22, rev=0.5, bus='drums')
place(braam([38, 50, 57, 62, 66], d=2.2, cutoff=1000), 42.6, 0.75, bus='music', rev=0.45)
place(bell(mtof(86), 4.5, ratio=2.0, idx=1.6, tau=1.8), 42.6, 0.15, rev=0.6, bus='music')

# 名字出现 (45.3s)
place(bell(mtof(81), 2.5, ratio=2.0, idx=1.4, tau=1.0), 45.3, 0.12, rev=0.55, bus='music')
place(glide(600, 1500, 0.2, 0.12), 45.3, 0.08, rev=0.3, bus='fx')

# 高潮 bell
place(bell(mtof(89), 5.0, ratio=2.0, idx=1.6, tau=2.0), 48.0, 0.15, rev=0.6, bus='music')
place(bell(mtof(93), 5.0, ratio=2.0, idx=1.6, tau=2.0), 49.5, 0.13, rev=0.6, bus='music')

# 结尾 piano
for m in (26, 38, 50, 57, 62, 66):
    place(piano(m, 0.65, d=5.0), 48.0, 0.22, rev=0.6, bus='music')
for m in (38, 50, 62, 66, 69, 74):
    place(piano(m, 0.7, d=6.0), 49.5, 0.24, rev=0.6, bus='music')
place(boom(55, 30, 4.0, 1.2), 51.0, 0.55, bus='drums')


# ----------------------------------------------------------------------------- mixdown
# (复用 intake 的混音器结构)
t_all = np.arange(N) / SR

def duck_env(depth=0.55, rel=0.12):
    e = np.ones(N, np.float32)
    for tk, g in kicks:
        i0 = int(tk * SR)
        i1 = min(N, i0 + int(0.5 * SR))
        tt = (np.arange(i1 - i0) / SR)
        d = 1 - depth * min(1.0, g) * np.exp(-tt / rel) * np.clip(tt / 0.004, 0, 1)
        e[i0:i1] = np.minimum(e[i0:i1], d)
    return e

DUCK = duck_env()

ir_t = ta(3.2)
irL = noise(3.2) * np.exp(-ir_t / 0.42)
irR = noise(3.2) * np.exp(-ir_t / 0.42)
irL = 0.6 * lp(irL, 5000) + 0.4 * lp(irL, 1600)
irR = 0.6 * lp(irR, 5000) + 0.4 * lp(irR, 1600)
pre = int(0.022 * SR)
irL = np.concatenate([np.zeros(pre), irL])
irR = np.concatenate([np.zeros(pre), irR])
irL /= np.sqrt(np.sum(irL ** 2))
irR /= np.sqrt(np.sum(irR ** 2))

def seg_gate(seg):
    end = SEG_EDGES[seg + 1]
    if end >= DUR:
        return np.ones(N, np.float32)
    f = 0.006 if seg in (0, 4) else 0.03
    return np.clip((end - t_all) / f, 0, 1).astype(np.float32)

BUSES = ['drums', 'bass', 'music', 'fx']
outL = np.zeros(N)
outR = np.zeros(N)
for seg in range(len(SEG_EDGES) - 1):
    g = seg_gate(seg)
    for bus in BUSES:
        if (seg, bus) not in intake.mix:
            continue
        L, R = intake.mix[(seg, bus)]
        if bus in ('bass', 'music'):
            L = L * DUCK
            R = R * DUCK
        if bus == 'bass':
            L = hp(L, 30)
            R = hp(R, 30)
        outL += L * g
        outR += R * g
    if seg in intake.send:
        SL, SRr = intake.send[seg]
        wl = signal.fftconvolve(SL, irL)[:N] * 0.55
        wr = signal.fftconvolve(SRr, irR)[:N] * 0.55
        outL += wl * g
        outR += wr * g

outL = hp(outL, 22)
outR = hp(outR, 22)
peak = max(np.abs(outL).max(), np.abs(outR).max())
outL /= peak
outR /= peak
drive = 1.6
outL = np.tanh(drive * outL) / np.tanh(drive)
outR = np.tanh(drive * outR) / np.tanh(drive)
master_fade = np.clip((DUR + 0.2 - t_all) / 1.8, 0, 1)
outL *= master_fade * 0.89
outR *= master_fade * 0.89
wavfile.write('/workspace/video/out/score-gate.wav', SR, np.stack([outL, outR], axis=1).astype(np.float32))
print('kicks', len(kicks), 'segments', len(SEG_EDGES) - 1, 'peak in', round(float(peak), 3))
