"""发车 / THE TRAIN — AI 工厂 第 5 集. Original score + sound design, synthesized from nothing but numpy/scipy.

120 BPM. 0–4 s a bright F-major office jingle (the cheerful "可能……有人改了点东西？"), then D minor; the last chord turns
D major, like episodes 1 and 2. Every cue time below matches film.js; every sound effect sits on the half-beat grid.
Instruments, harmony and mixer are copied from films/rule/src/music.py (itself from films/gate/ and films/intake/) (shared kit, not yet split out).
Output: score.wav (48 kHz, stereo, float32). Loudness is normalized later by ffmpeg.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
DUR = 61.0
N = int(SR * DUR)
rng = np.random.default_rng(20261203)


# ----------------------------------------------------------------------------- utilities
def ta(d):
    return np.arange(int(d * SR)) / SR


def noise(d):
    return rng.standard_normal(int(d * SR))


def _sos(kind, f, order=2):
    return signal.butter(order, f, btype=kind, fs=SR, output='sos')


def lp(x, f, order=2):
    return signal.sosfilt(_sos('low', f, order), x)


def hp(x, f, order=2):
    return signal.sosfilt(_sos('high', f, order), x)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(_sos('band', [lo, hi], order), x)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def fade(x, a=0.003, r=0.01):
    n = len(x)
    e = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return x * e


def saw(f, t, ph=0.0):
    return 2 * ((f * t + ph) % 1.0) - 1


# JS-identical hash so sounds land exactly where film.js draws things
def _imul(a, b):
    return ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF


def jsrnd(i):
    x = _imul((i & 0xFFFFFFFF) ^ 0x9E3779B9, 0x85EBCA6B)
    x ^= x >> 13
    x = _imul(x, 0xC2B2AE35)
    x ^= x >> 16
    return x / 4294967296


# ----------------------------------------------------------------------------- mixer
# Events go into "segments" so hard cuts can choke the reverb tails too.
SEG_EDGES = [0.0, 4.0, 11.5, 12.0, 47.97, 99.0]  # hard cuts: 4 s (tape stop), 11.5 s, 12 s, 48 s
BUSES = ['drums', 'bass', 'music', 'fx']
mix = {}  # (seg, bus) -> [L, R]
send = {}  # seg -> [L, R]


def seg_of(t):
    for i in range(len(SEG_EDGES) - 1):
        if SEG_EDGES[i] <= t < SEG_EDGES[i + 1]:
            return i
    return len(SEG_EDGES) - 2


def buf(seg, bus):
    if (seg, bus) not in mix:
        mix[(seg, bus)] = [np.zeros(N, np.float32), np.zeros(N, np.float32)]
    return mix[(seg, bus)]


def sbuf(seg):
    if seg not in send:
        send[seg] = [np.zeros(N, np.float32), np.zeros(N, np.float32)]
    return send[seg]


def place(sig, t, gain=1.0, pan=0.0, rev=0.0, bus='fx', seg=None):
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
    L, R = buf(seg, bus)
    L[i:i + n] += (l[:n] * gl).astype(np.float32)
    R[i:i + n] += (r[:n] * gr).astype(np.float32)
    if rev > 0:
        SL, SRr = sbuf(seg)
        SL[i:i + n] += (l[:n] * gl * rev).astype(np.float32)
        SRr[i:i + n] += (r[:n] * gr * rev).astype(np.float32)


# ----------------------------------------------------------------------------- instruments
def kick(f0=150, f1=44, pd=0.035, decay=0.32, click=0.35, drive=1.6, d=0.7):
    t = ta(d)
    f = f1 + (f0 - f1) * np.exp(-t / pd)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay)
    s += click * hp(noise(d), 2500) * np.exp(-t / 0.004)
    return np.tanh(drive * s) / np.tanh(drive)


def boom(f0=55, f1=28, d=2.5, decay=0.9):
    t = ta(d)
    f = f1 + (f0 - f1) * np.exp(-t / 0.25)
    return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay), 0.002, 0.2)


def clap(d=0.45, tail=0.13):
    x = np.zeros(int(d * SR))
    n = noise(d)
    for k, o in enumerate([0.0, 0.010, 0.021]):
        i = int(o * SR)
        tt = ta(d - o)
        e = np.zeros_like(x)
        e[i:i + len(tt)] = np.exp(-tt / (0.007 if k < 2 else tail))
        x += n * e
    return bp(x, 900, 6000) * 1.4


def snare(d=0.3):
    t = ta(d)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05)
    nz = bp(noise(d), 1500, 9000) * np.exp(-t / 0.09)
    return 0.5 * tone + nz


def hat(open_=False, d=None):
    d = d or (0.35 if open_ else 0.08)
    t = ta(d)
    return hp(noise(d), 7500, 4) * np.exp(-t / (0.12 if open_ else 0.022))


def tick(f=3200, d=0.06, tau=0.004):
    t = ta(d)
    return bp(noise(d), f * 0.7, min(f * 1.8, 20000)) * np.exp(-t / tau) + 0.35 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.008)


def chk(d=0.3):
    """light mechanical stamp"""
    t = ta(d)
    s = bp(noise(d), 1200, 6500) * np.exp(-t / 0.012) * 0.8
    for f, a, tau in [(612, 0.35, 0.05), (1530, 0.22, 0.04), (2870, 0.16, 0.03), (4120, 0.1, 0.02)]:
        s += a * np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    s += 0.7 * np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.035)
    return s


def stamp(d=0.7):
    """heavy press hit + air release"""
    t = ta(d)
    f = 48 + 70 * np.exp(-t / 0.03)
    s = 1.1 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.13)
    for f0, a, tau in [(310, 0.35, 0.28), (787, 0.25, 0.2), (1312, 0.2, 0.14), (2051, 0.14, 0.1), (3127, 0.1, 0.06)]:
        s += a * np.sin(2 * np.pi * f0 * t + f0) * np.exp(-t / tau)
    s += 0.9 * bp(noise(d), 300, 4000) * np.exp(-t / 0.015)
    hiss = hp(noise(d), 3000) * np.clip((t - 0.06) / 0.03, 0, 1) * np.exp(-np.clip(t - 0.06, 0, None) / 0.12) * 0.12
    return np.tanh(1.3 * (s + hiss))


def whirr(d=0.2):
    t = ta(d)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    motor = saw(118, t) * 0.25 + saw(236.5, t) * 0.1
    return (bp(noise(d), 180, 900) * 0.6 + lp(motor, 900)) * env


def clunk():
    t = ta(2.0)
    s = kick(f0=95, f1=38, pd=0.03, decay=0.22, click=0.6, drive=2.0, d=2.0)
    for f0, a, tau in [(176, 0.35, 0.35), (463, 0.18, 0.2), (1022, 0.1, 0.12)]:
        s += a * np.sin(2 * np.pi * f0 * t) * np.exp(-t / tau)
    return s


def hum(d):
    t = ta(d)
    s = sum(a * np.sin(2 * np.pi * 50 * k * t + k) for k, a in [(1, 1), (2, .6), (3, .35), (4, .25), (5, .15), (7, .08)])
    return s + 0.05 * bp(noise(d), 2000, 6000)


def crackle(d=0.04):
    t = ta(d)
    return hp(noise(d), 1500) * np.exp(-t / 0.008)


def svf_sweep(x, f_start, f_end, q=0.4):
    """time-varying band-pass (Chamberlin SVF), exponential cutoff sweep"""
    n = len(x)
    fc = f_start * (f_end / f_start) ** (np.arange(n) / max(1, n - 1))
    fcoef = 2 * np.sin(np.pi * np.clip(fc, 20, SR / 6) / SR)
    low = band = 0.0
    out = np.empty(n)
    for i in range(n):
        high = x[i] - low - q * band
        band += fcoef[i] * high
        low += fcoef[i] * band
        out[i] = band
    return out


def riser(d, f0=300, f1=9000, tone=(150, 1200)):
    t = ta(d)
    env = (t / d) ** 2.2
    nz = svf_sweep(noise(d), f0, f1) * 0.9
    sw = signal.chirp(t, tone[0], d, tone[1], method='logarithmic') * 0.25
    return fade((nz + sw) * env, 0.01, 0.005)


def whoosh(d=0.45, up=True):
    t = ta(d)
    env = np.sin(np.pi * t / d) ** 2
    return svf_sweep(noise(d), 400 if up else 4000, 4000 if up else 300, 0.6) * env


def whine(d=0.5):
    t = ta(d)
    f = 700 * (3.6 ** (t / d)) * (1 + 0.01 * np.sin(2 * np.pi * 9 * t))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d) ** 1.5
    return s + 0.3 * svf_sweep(noise(d), 1500, 9000, 0.3) * (t / d) ** 2


def braam(midis, d=2.6, cutoff=900):
    t = ta(d)
    L = np.zeros_like(t)
    R = np.zeros_like(t)
    for m in midis:
        for j, det in enumerate([-0.09, 0.0, 0.09]):
            s = saw(mtof(m) * 2 ** (det / 12), t, rng.random())
            L += s * (1.2 if j != 2 else 0.6)
            R += s * (1.2 if j != 0 else 0.6)
    env = np.exp(-t / 1.0) * np.clip(t / 0.01, 0, 1)
    L = lp(L, cutoff, 4) * env
    R = lp(R, cutoff, 4) * env
    return np.stack([np.tanh(L * 0.25), np.tanh(R * 0.25)])


def crash(d=3.0):
    t = ta(d)
    return lp(hp(noise(d), 400), 9000) * np.exp(-t / 0.7) * np.clip(t / 0.003, 0, 1)


def pluck(f, d=0.6, decay=0.28, bright=14):
    t = ta(d)
    s = np.zeros_like(t)
    for k in range(1, bright + 1):
        if f * k > 16000:
            break
        s += np.sin(2 * np.pi * f * k * t + 0.3 * k) / k * np.exp(-t * (1 / decay + 2.8 * k))
    return fade(s, 0.002, 0.05)


def bell(f, d=2.5, ratio=3.5, idx=3.2, tau=0.9):
    t = ta(d)
    I = idx * np.exp(-t / 0.35)
    s = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * ratio * t)) * np.exp(-t / tau)
    s += 0.3 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / (tau * 0.5))
    return fade(s, 0.001, 0.1)


def blip(f, d=0.09):
    t = ta(d)
    return fade(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.025), 0.001, 0.01)


def piano(m, vel=0.7, d=5.0):
    f = mtof(m)
    t = ta(d)
    B = 0.00035
    s = np.zeros_like(t)
    base_tau = 3.2 * (220 / max(f, 60)) ** 0.35
    for k in range(1, 16):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > 14000:
            break
        a = (1 / k ** 1.15) * (vel ** (0.4 * (k - 1)))
        tau = base_tau / (1 + 0.45 * (k - 1))
        for dc in (-0.6, 0.6):
            s += 0.5 * a * np.sin(2 * np.pi * fk * 2 ** (dc / 1200) * t) * np.exp(-t / tau)
    s += 0.15 * lp(noise(d), 2500) * np.exp(-t / 0.012) * vel
    return fade(s * vel, 0.002, 0.3)


def pad(midis, d, att=0.8, rel=1.2, cutoff=1600, detunes=(-0.13, -0.05, 0.0, 0.05, 0.13)):
    t = ta(d + rel)
    L = np.zeros_like(t)
    R = np.zeros_like(t)
    for m in midis:
        for j, det in enumerate(detunes):
            s = saw(mtof(m) * 2 ** (det / 12), t, rng.random())
            if j == 2:
                L += 0.7 * s
                R += 0.7 * s
            elif j % 2:
                L += s
            else:
                R += s
    env = np.clip(t / att, 0, 1) ** 1.5 * np.where(t < d, 1.0, np.exp(-(t - d) / (rel / 3)))
    return np.stack([hp(lp(L, cutoff, 4), 140) * env, hp(lp(R, cutoff, 4), 140) * env]) * 0.12


def bass_note(m, d=0.45, cutoff=700):
    t = ta(d)
    f = mtof(m)
    s = lp(saw(f, t) + 0.6 * saw(f * 1.004, t, 0.3), cutoff, 4) * 0.6 + 0.45 * np.sin(2 * np.pi * f * t)
    return fade(s * np.exp(-t / 0.45), 0.004, 0.04)


def buzzer(d=0.62):
    t = ta(d)
    s = np.sign(np.sin(2 * np.pi * 98 * t)) + np.sign(np.sin(2 * np.pi * 103.8 * t))
    gate = ((t % 0.25) < 0.18).astype(float)
    return lp(s, 2600, 4) * gate * 0.5


def anvil():
    t = ta(4.0)
    s = np.zeros_like(t)
    for r, a, tau in [(1, 1, 2.4), (2.76, .7, 1.7), (5.40, .5, 1.1), (8.93, .35, .7), (13.34, .25, .45), (19.8, .15, .25)]:
        s += a * np.sin(2 * np.pi * 174 * r * t + r) * np.exp(-t / tau)
    s += 0.8 * bp(noise(4.0), 800, 8000) * np.exp(-t / 0.01)
    return s * 0.45


def flap(d=0.08):
    t = ta(d)
    return hp(noise(d), 1800) * np.exp(-t / 0.004) * 0.8 + bp(noise(d), 350, 1300) * np.exp(-t / 0.018) * 0.6


def gavel():
    t = ta(1.5)
    s = bp(noise(1.5), 250, 1400) * np.exp(-t / 0.02) * 1.2
    s += 0.9 * np.sin(2 * np.pi * 172 * t) * np.exp(-t / 0.09) + 0.5 * np.sin(2 * np.pi * 431 * t) * np.exp(-t / 0.05)
    return s


def scanner(d, f_center=900, depth=220, rate=15 / (2 * np.pi)):
    t = ta(d)
    f = f_center + depth * np.sin(2 * np.pi * rate * t)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * t))
    return fade(s, 0.01, 0.02)


# ----------------------------------------------------------------------------- harmony
CHORDS = [  # (start, name)
    (0, 'F'), (2, 'C'), (4, 'D0'), (8, 'Dm'), (12, 'Dm'), (14, 'Bb'), (16, 'F'), (18, 'C'), (20, 'Bb'), (21, 'C'),
    (22, 'Dm'), (24, 'Bb'), (25, 'C'), (26, 'Dm'), (28, 'Bb'), (30, 'F'), (32, 'C'), (34, 'Dm'), (36, 'Bb'), (38, 'C'),
    (40, 'Dm'), (42, 'Bb'), (44, 'F'), (46, 'A'), (48, 'Dm'), (50, 'Bb'), (51, 'Gm'), (52, 'Bb'), (53, 'A'),
    (54, 'Bb'), (55, 'C'), (56, 'D'), (99, None)]
BASS = {'D0': 38, 'Dm': 38, 'Bb': 34, 'F': 41, 'C': 36, 'Gm': 31, 'A': 33, 'D': 38}
PADV = {'Dm': [50, 53, 57, 62], 'Bb': [53, 58, 62], 'F': [53, 57, 60, 65], 'C': [52, 55, 60, 64],
        'Gm': [55, 58, 62], 'A': [57, 61, 64], 'D': [50, 54, 57, 62, 66]}
ARP = {'Dm': [62, 65, 69, 74, 77], 'Bb': [58, 62, 65, 70, 74], 'F': [60, 65, 69, 72, 77], 'C': [60, 64, 67, 72, 76],
       'Gm': [62, 67, 70, 74, 79], 'A': [61, 64, 69, 73, 76], 'D': [62, 66, 69, 74, 78]}
ARP_PAT = [0, 1, 2, 3, 4, 3, 2, 1]


def chord_at(t):
    name = None
    for s, n in CHORDS:
        if t >= s:
            name = n
    return name


def frange(a, b, step):
    return [round(a + i * step, 6) for i in range(int(round((b - a) / step)))]


def pop(f=1320):
    """chat-message pop: two quick rising blips"""
    t = ta(0.12)
    s = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.clip(t / 0.03, 0, 1))) / SR) * np.exp(-t / 0.03)
    return fade(s, 0.001, 0.02)


def glide(f0, f1, d, tau=None):
    t = ta(d)
    f = f0 * (f1 / f0) ** (t / d)
    env = np.exp(-t / tau) if tau else np.ones_like(t)
    return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * env, 0.003, 0.02)


# ----------------------------------------------------------------------------- arrangement
kicks = []


def K(t, g=0.95, **kw):
    kicks.append((t, g))
    place(kick(**kw), t, g, bus='drums')


def groove(t0, t1, clap_on=True, hats=True, open_hats=True, arp=True, bass=True, kick_on=True, arp_gain=0.085, bass_cut=900, energy=1.0):
    for t in frange(t0, t1, 0.125):
        rel = t % 2.0
        beat = abs((t * 2) - round(t * 2)) < 1e-6
        if kick_on and beat and t != 12.0:
            K(t, 0.9 * energy)
        if clap_on and any(abs(rel - x) < 1e-6 for x in (0.5, 1.5)):
            place(clap(), t, 0.42 * energy, rev=0.25, bus='drums')
        if hats:
            off8 = abs((t * 4) - round(t * 4)) < 1e-6 and not beat
            if off8 and open_hats:
                place(hat(True), t, 0.07 * energy, pan=0.25, bus='drums')
            else:
                place(hat(), t, (0.065 if abs((t * 4) - round(t * 4)) < 1e-6 else 0.04) * energy, pan=0.3, bus='drums')
        name = chord_at(t + 1e-6)
        if bass and abs((t * 4) - round(t * 4)) < 1e-6 and name in BASS:
            m = BASS[name] + (12 if (t * 4) % 2 == 1 else 0)
            place(bass_note(m, 0.24, bass_cut), t, 0.27 * energy, bus='bass')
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
        if name in PADV:
            place(pad(PADV[name], e - s, att=0.3, rel=0.6, cutoff=cutoff), s, gain, rev=0.35, bus='music')


def hit(t, g=0.6, crash_g=0.1):
    place(boom(70, 32, 1.4, 0.4), t, g, bus='drums')
    if crash_g:
        place(crash(1.6), t, crash_g, bus='drums', rev=0.2)


# S1 0–4: the cheerful office jingle — "昨天好好的，今天怎么坏了？" "可能……有人改了点东西？"
JINGLE = [(0.0, 65), (0.25, 69), (0.5, 72), (0.75, 69), (1.0, 70), (1.25, 74), (1.5, 72), (1.75, 69),
          (2.0, 72), (2.25, 76), (2.5, 79), (2.75, 76), (3.0, 77), (3.25, 76), (3.5, 74)]
for t, m in JINGLE:
    place(pluck(mtof(m), 0.5, decay=0.22, bright=8), t, 0.11, pan=0.25 * np.sin(t * 3), rev=0.35, bus='music')
    place(blip(mtof(m + 12), 0.08), t, 0.025, pan=-0.2, bus='music')
for t, m in [(0.0, 41), (1.0, 41), (2.0, 36), (3.0, 36)]:
    place(bass_note(m, 0.4, 500), t, 0.22, bus='bass')
for t in frange(0.0, 3.5, 0.5):
    place(kick(f0=110, f1=50, decay=0.12, d=0.3, click=0.1), t, 0.28, bus='drums')
    place(hat(), t + 0.25, 0.035, pan=0.3, bus='drums')
pads(0.0, 4.0, 0.5, 1200)
place(pop(1320), 0.0, 0.22, pan=-0.35, rev=0.2, bus='fx')
for i in range(13):  # typing, one glyph per 1/14 s
    place(tick(3800, tau=0.002), 0.03 + i / 14, 0.07, pan=-0.35, bus='fx')
place(blip(1760, 0.12), 2.0, 0.18, pan=0.35, rev=0.3, bus='fx')
place(blip(2637, 0.15), 2.06, 0.14, pan=0.35, rev=0.3, bus='fx')
place(bell(mtof(84), 1.5, ratio=2.0, idx=1.2, tau=0.6), 2.0, 0.08, pan=0.35, rev=0.4, bus='music')
place(glide(700, 45, 0.32, 0.25), 3.66, 0.22, bus='fx')  # tape stop into the cut
place(whoosh(0.4, False), 3.6, 0.12, bus='fx')

# S2 4–8: changes go live whenever (dramatized) — two slips land on 5.0 and 6.0; 7.0 the stamp "哪一次？"
place(clunk(), 4.0, 0.85, rev=0.45, bus='fx', seg=1)
place(boom(52, 28, 3.0, 1.1), 4.0, 0.6, bus='drums')
for t in frange(5.0, 8.0, 0.5):
    place(tick(2400, d=0.12, tau=0.006), t, 0.22, pan=0.1, rev=0.25, bus='fx')
dr_t = ta(7.5)
drone = (np.sin(2 * np.pi * mtof(26) * dr_t) * 0.5 + lp(saw(mtof(38), dr_t), 300) * 0.18) * np.clip(dr_t / 1.5, 0, 1)
place(fade(drone, 0.05, 0.05), 4.0, 0.22, bus='music', rev=0.2, seg=1)
for t in frange(4.0, 11.5, 0.25):  # dark D pedal, 8ths, swelling
    if (t * 4) % 2 == 0:
        place(bass_note(38, 0.24, 300 + 60 * (t - 4)), t, 0.18 + 0.12 * (t - 4) / 7.5, bus='bass')
for t in frange(6.0, 11.5, 0.125):
    acc = 1.0 if (t * 8) % 2 else 0.55
    place(hat(), t, 0.045 * acc * (0.5 + 0.5 * (t - 6) / 5.5), pan=0.3, bus='drums')
for t in (5.0, 6.0):  # each slip slides in and lands on the beat
    place(whoosh(0.5, True), t - 0.25, 0.16, bus='fx')
    place(chk(), t, 0.24, pan=-0.2 if t == 5.0 else 0.2, bus='fx')
place(stamp(), 7.0, 0.85, rev=0.35, bus='fx')
place(buzzer(), 7.0, 0.3, rev=0.2, bus='fx')
place(boom(70, 30, 1.5, 0.5), 7.0, 0.7, bus='drums')
K(7.0, 0.8)

# S3 8–11.5: one line, tested, should be fine — three green chips, one per beat, then "说不清。" on 10.0
for t in (8.0, 8.5, 9.0, 9.5, 10.0, 10.5, 11.0):
    K(t, 0.5 if t < 9 else 0.62, decay=0.25)
for i, t in enumerate([8.5, 9.0, 9.5]):
    place(pop(1100 + 160 * i), t, 0.2, pan=-0.3 + 0.3 * i, rev=0.25, bus='fx')
    place(bell(mtof(79 + 3 * i), 0.8, ratio=2.0, idx=0.8, tau=0.3), t, 0.06, rev=0.35, bus='music')
place(chk(), 10.0, 0.3, bus='fx')
place(boom(70, 30, 1.2, 0.4), 10.0, 0.5, bus='drums')
for i, t in enumerate(frange(8.0, 11.5, 0.125)):
    m = ARP['Dm'][ARP_PAT[i % 8]]
    place(lp(pluck(mtof(m), 0.4), 1200 + 900 * (t - 8)), t, 0.05 + 0.06 * (t - 8) / 3.5, pan=0.35 * np.sin(i), rev=0.3, bus='music')
place(riser(1.5, 300, 7000, (110, 880)), 10.0, 0.22, bus='fx')
place(whine(0.5), 11.5, 0.16, bus='fx', seg=2)
place(bell(mtof(81), 0.6, ratio=2.0, idx=0.8, tau=0.3), 11.5, 0.05, bus='fx', seg=2)

# S4 12–16: the drop — 2,044 changes in 66 days; 14.5 — they rode 47 trains
place(fade(kick(f0=210, f1=36, pd=0.06, decay=0.7, click=0.25, drive=2.4, d=2.0), 0.004, 0.01), 12.0, 1.0, bus='drums')  # soft click: a hard step out of silence makes AAC overshoot
kicks.append((12.0, 1.0))
place(boom(60, 26, 3.5, 1.3), 12.0, 0.9, bus='drums', rev=0.2)
place(braam([26, 38, 45, 50, 57]), 12.0, 0.85, bus='music', rev=0.45)
place(crash(3.0), 12.0, 0.22, rev=0.5, bus='drums')
for i in range(30):  # dots popping in, a ripple out from the centre
    place(blip(1500 + 1800 * jsrnd(i * 97), 0.04), 12.05 + 0.75 * jsrnd(i * 89), 0.03, pan=jsrnd(i * 83) * 1.6 - 0.8, bus='fx')
groove(12.0, 14.5)
pads(12.0, 16.0, 0.9)
place(anvil(), 14.5, 0.55, rev=0.55, bus='fx')
place(boom(62, 28, 2.5, 0.9), 14.5, 0.8, bus='drums')
place(braam([34, 46, 53, 58], d=1.6, cutoff=800), 14.5, 0.4, bus='music', rev=0.4)
place(crash(2.0), 14.5, 0.14, rev=0.4, bus='drums')
kicks.append((14.5, 1.0))
groove(15.0, 16.0, energy=0.85)

# S5 16–22: 47 cars roll in along the track; "乱的不是改动，" 18; "是没有车次。" 20
for i, t in enumerate([16.0, 16.25, 16.5, 16.75]):
    place(blip(mtof(74 + 3 * i), 0.06), t, 0.05, pan=-0.3 + 0.2 * i, bus='fx')
place(glide(900, 180, 0.35, 0.3), 17.0, 0.12, rev=0.3, bus='fx')  # the last car pulls in
groove(16.0, 18.0, clap_on=False, open_hats=False, energy=0.72, arp_gain=0.1)
hit(18.0, 0.55, 0.06)
groove(18.0, 20.0, clap_on=False, energy=0.8, arp_gain=0.1)
place(riser(1.0, 500, 8000, (200, 1200)), 19.0, 0.14, bus='fx')
place(braam([22, 34, 41, 46, 53], d=2.0, cutoff=1000), 20.0, 0.6, bus='music', rev=0.45)
hit(20.0, 0.8, 0.18)
groove(20.0, 22.0, energy=1.0)
pads(16.0, 22.0, 0.75)
place(whoosh(0.5, False), 21.5, 0.16, bus='fx')

# S6 22–26: Cap lands on the beat at the platform gate; 25 — 准点发车。
place(whoosh(0.5, True), 22.0, 0.18, bus='fx')
place(kick(f0=130, f1=55, decay=0.15, d=0.4), 22.5, 0.55, bus='drums')
kicks.append((22.5, 0.6))
place(glide(500, 1400, 0.18, 0.12), 22.5, 0.08, rev=0.3, bus='fx')
for t in frange(22.5, 25.0, 0.25):
    name = chord_at(t + 1e-6)
    place(bass_note(BASS[name] + (12 if (t * 4) % 2 else 0), 0.24, 600), t, 0.22, bus='bass')
for t in (23.0, 24.0):
    K(t, 0.6)
    place(bell(mtof(74 if t == 23.0 else 77), 1.6, ratio=2.0, idx=1.4, tau=0.6), t, 0.1, rev=0.45, bus='music')
for t in frange(23.0, 25.0, 0.25):
    place(hat(), t, 0.04, pan=0.3, bus='drums')
pads(22.0, 25.0, 0.6, 1100)
place(riser(0.75, 600, 9000, (220, 1400)), 24.25, 0.16, bus='fx')
place(kick(f0=180, f1=38, pd=0.05, decay=0.6, click=0.7, drive=2.2, d=1.6), 25.0, 0.95, bus='drums')
kicks.append((25.0, 1.0))
place(boom(58, 28, 2.5, 0.9), 25.0, 0.85, bus='drums')
for m in (62, 69, 74, 81):
    place(bell(mtof(m), 2.4, ratio=2.0, idx=1.6, tau=0.9), 25.0, 0.08, rev=0.55, bus='music')
place(crash(2.2), 25.0, 0.16, rev=0.4, bus='drums')
pads(25.0, 26.0, 0.8)

# S7 26–40: freeze, check, stop any one, trace — each lands on a beat
groove(26.0, 32.0, energy=0.8, arp_gain=0.07)
for i, t in enumerate([26.5, 27.0]):  # ① the manifest fills in two waves
    place(pop(1100 + 200 * i), t, 0.18, pan=-0.3 + 0.6 * i, rev=0.2, bus='fx')
    place(bell(mtof(79 + 3 * i), 0.8, ratio=2.0, idx=0.8, tau=0.3), t, 0.06, rev=0.35, bus='music')
place(glide(400, 1200, 0.4, 0.3), 27.5, 0.08, rev=0.3, bus='fx')  # the manifest closes
place(tick(5200, tau=0.002), 27.5, 0.08, pan=0.3, bus='fx')
place(stamp(), 28.0, 0.7, rev=0.3, bus='fx')  # 13:13 定格
place(boom(66, 30, 1.4, 0.45), 28.0, 0.6, bus='drums')
for m_ in (74, 81):
    place(bell(mtof(m_), 1.2, ratio=2.0, idx=1.0, tau=0.4), 28.0, 0.06, rev=0.4, bus='music')
kicks.append((28.0, 0.8))
place(whoosh(0.4, True), 28.75, 0.14, bus='fx')  # ② the check card
place(stamp(), 30.0, 0.8, rev=0.3, bus='fx')
place(boom(70, 30, 1.4, 0.45), 30.0, 0.55, bus='drums')
for i, t in enumerate((30.25, 30.5, 30.75, 31.0, 31.25, 31.5)):  # one tick per check row
    place(chk(), t, 0.18, pan=-0.2, bus='fx')
    place(blip(mtof(79 + 2 * i), 0.06), t, 0.04, pan=-0.2, bus='fx')
groove(32.0, 37.0, clap_on=True, open_hats=False, energy=0.75, arp_gain=0.06)
for i, (t, m) in enumerate(zip([32.5, 33.5, 34.5, 35.5], [74, 77, 81, 86])):  # ③ each card pops, each key line underlines
    place(pop(1200 + 120 * i), t, 0.16, pan=-0.3, rev=0.2, bus='fx')
    place(bell(mtof(m), 1.4, ratio=3.0, idx=1.0, tau=0.5), t, 0.09, pan=-0.2, rev=0.45, bus='music')
    place(chk(), t + 0.5, 0.16, pan=0.3, bus='fx')
    place(blip(mtof(m + 12), 0.08), t + 0.5, 0.06, pan=0.3, bus='fx')
place(buzzer(0.35), 35.0, 0.16, rev=0.2, bus='fx')  # 下车 (illustration)
place(whoosh(0.4, False), 37.0, 0.14, bus='fx')  # ④ the cards clear away
for i, t in enumerate([37.25, 37.5, 37.75]):  # the three times, one per half beat
    place(tick(5200, tau=0.002), t, 0.08, pan=0.3, bus='fx')
    place(blip(mtof(81 + 4 * i), 0.07), t, 0.06, pan=0.3, bus='fx')
groove(37.0, 38.0, clap_on=False, arp=False, open_hats=False, energy=0.7)
place(stamp(), 38.0, 0.85, rev=0.35, bus='fx')  # 找到了
place(boom(62, 28, 2.0, 0.7), 38.0, 0.7, bus='drums')
kicks.append((38.0, 0.9))
groove(38.5, 40.0, energy=0.85)
for i, m in enumerate([74, 78, 81, 86]):  # 一查就有 — D major flash
    place(bell(mtof(m), 2.0, ratio=2.0, idx=1.4, tau=0.7), 39.0 + i * 0.05, 0.1, pan=-0.3 + i * 0.2, rev=0.5, bus='music')
place(glide(500, 1400, 0.18, 0.12), 39.0, 0.07, rev=0.3, bus='fx')
place(riser(0.6, 800, 8000, (300, 900)), 39.4, 0.12, bus='fx')
pads(26.0, 40.0, 0.7)

# S8 40–48: three numbers on three hits, then the build to white and the cut
groove(40.0, 46.0)
pads(40.0, 47.9, 0.95)
for t in (40.0, 41.5, 43.0):
    hit(t, 0.55, 0.1)
    for j in range(12):
        place(blip(900 + 90 * j, 0.03), t + 0.5 * (j / 12) ** 2, 0.03, pan=0.2, bus='fx')
groove(46.0, 47.0, clap_on=False, arp=False)
for t in frange(46.0, 47.97, 0.25):
    place(bass_note(33, 0.24, 1400), t, 0.34, bus='bass')
roll = frange(46.0, 47.0, 0.25) + frange(47.0, 47.5, 0.125) + frange(47.5, 47.94, 0.0625)
for t in roll:
    place(snare(), t, 0.12 + 0.3 * (t - 46.0) / 2.0, pan=0.05, rev=0.2, bus='drums')
place(riser(2.97, 250, 11000, (120, 1500)), 45.0, 0.32, bus='fx')

# S9 48–54: black; "上线，不是随手一推。"; 51 "是一趟" (gavel); 51.5 "有货单的车。"
place(piano(62, 0.5), 48.2, 0.3, rev=0.55, bus='music')
place(piano(57, 0.45), 48.2, 0.14, rev=0.55, bus='music')
for m in (58, 65):
    place(piano(m, 0.45), 49.2, 0.17, rev=0.55, bus='music')
pads(48.5, 51.0, 0.12, 800)
place(gavel(), 51.0, 0.85, rev=0.5, bus='fx')
place(boom(58, 28, 2.5, 0.9), 51.0, 0.85, bus='drums')
for m in (31, 43, 62, 67, 70):
    place(piano(m, 0.65), 51.0, 0.26, rev=0.5, bus='music')
place(boom(66, 30, 1.6, 0.5), 51.5, 0.5, bus='drums')  # 有货单的车。
kicks.append((51.5, 0.6))
for m in (74, 79, 82):
    place(bell(mtof(m), 2.0, ratio=2.0, idx=1.2, tau=0.7), 51.5, 0.07, rev=0.5, bus='music')
pads(51.0, 54.0, 0.6, 1100)
for m in (34, 62, 65, 70):
    place(piano(m, 0.55), 52.5, 0.24, rev=0.55, bus='music')
for m in (33, 61, 64, 69):
    place(piano(m, 0.55), 53.5, 0.24, rev=0.55, bus='music')
for t in (52.0, 52.5, 53.0, 53.5):
    place(kick(f0=110, f1=40, decay=0.3), t, 0.42 if t % 1 == 0 else 0.3, bus='drums')

# S10 54–60: title; Cap waves; D major
pads(54.0, 56.0, 0.9, 1500)
place(pad(PADV['D'], 4.0, att=0.2, rel=2.5, cutoff=2000), 56.0, 1.1, rev=0.5, bus='music')
for m in (34, 62, 65, 70):
    place(piano(m, 0.55), 54.0, 0.24, rev=0.55, bus='music')
for m in (36, 64, 67, 72):
    place(piano(m, 0.55), 55.0, 0.24, rev=0.55, bus='music')
for m in (26, 38, 57, 62, 66, 69, 74):
    place(piano(m, 0.7, d=6.0), 56.0, 0.27, rev=0.6, bus='music')
place(bell(mtof(86), 4.0, ratio=2.0, idx=1.2, tau=1.6), 56.0, 0.12, rev=0.6, bus='music')
place(boom(55, 30, 4.0, 1.4), 56.0, 0.6, bus='drums')
for t in (54.0, 55.0):
    place(kick(f0=110, f1=40, decay=0.3), t, 0.4, bus='drums')
for t in (54.5, 57.5):  # Cap waves
    place(glide(600, 1500, 0.16, 0.1), t, 0.06, rev=0.4, bus='fx')
    for i, m in enumerate([86, 90, 93]):
        place(blip(mtof(m), 0.1), t + 0.5 + i * 0.08, 0.05, pan=-0.3 + 0.3 * i, bus='fx')
place(pop(1320), 56.4, 0.12, rev=0.3, bus='fx')  # follow chip
for i, t in enumerate(frange(54.0, 59.5, 0.25)):
    name = chord_at(t + 1e-6)
    m = ARP[name][ARP_PAT[i % 8]]
    g = 0.06 * (1 - max(0, t - 57.0) / 2.5)
    place(pluck(mtof(m), 0.5, decay=0.3), t, g, pan=0.4 * np.sin(i * 0.9), rev=0.45, bus='music')

# ----------------------------------------------------------------------------- mixdown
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

# reverb impulse: stereo decaying noise, darker as it decays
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
    f = 0.006 if seg in (1, 2) else 0.03
    return np.clip((end - t_all) / f, 0, 1).astype(np.float32)


outL = np.zeros(N)
outR = np.zeros(N)
for seg in range(len(SEG_EDGES) - 1):
    g = seg_gate(seg)
    for bus in BUSES:
        if (seg, bus) not in mix:
            continue
        L, R = mix[(seg, bus)]
        if bus in ('bass', 'music'):
            L = L * DUCK
            R = R * DUCK
        if bus == 'bass':
            L = hp(L, 30)
            R = hp(R, 30)
        outL += L * g
        outR += R * g
    if seg in send:
        SL, SRr = send[seg]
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
master_fade = np.clip((60.6 - t_all) / 1.6, 0, 1)
outL *= master_fade * 0.89
outR *= master_fade * 0.89
wavfile.write('score.wav', SR, np.stack([outL, outR], axis=1).astype(np.float32))
print('kicks', len(kicks), 'segments', len(SEG_EDGES) - 1, 'peak in', round(float(peak), 3))
