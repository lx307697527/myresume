"""夜班 / NIGHT SHIFT — original score + sound design, synthesized from nothing but numpy/scipy.

120 BPM, D minor, ending on D major. Every cue time below matches film.js.
Output: score.wav (48 kHz, stereo, float32). Loudness is normalized later by ffmpeg.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
DUR = 61.0
N = int(SR * DUR)
rng = np.random.default_rng(20261129)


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
# Events go into "segments" so hard cuts (11.5 s, 12 s, 25 s, 48 s) can choke the reverb tails too.
SEG_EDGES = [0.0, 11.5, 12.0, 25.0, 47.97, 99.0]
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
    (0, 'D0'), (4, 'Dm'), (14, 'Bb'), (16, 'F'), (18, 'C'), (20, 'Dm'), (22, 'Bb'), (24, 'Gm'), (26, 'Dm'),
    (28, 'Bb'), (30, 'C'), (32, 'F'), (34, 'C'), (36, 'Dm'), (38, 'Bb'), (40, 'F'), (42, 'C'), (44, 'Dm'),
    (46, 'A'), (48, 'Dm'), (50, 'Bb'), (52, 'F'), (53, 'C'), (54, 'Bb'), (55, 'C'), (56, 'D'), (99, None)]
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


# ----------------------------------------------------------------------------- arrangement
kicks = []


def K(t, g=0.95, **kw):
    kicks.append((t, g))
    place(kick(**kw), t, g, bus='drums')


# ACT I — 0–4: room tone, low drone, clock
room = lp(noise(12.0), 400) * 0.025 + bp(noise(12.0), 2000, 7000) * 0.002
room *= np.clip(ta(12.0) / 2.0, 0, 1)
place(fade(room, 0.5, 0.05), 0.0, 1.0, bus='fx', seg=0)
dr_t = ta(11.5)
drone = (np.sin(2 * np.pi * mtof(26) * dr_t) * 0.5 + np.sin(2 * np.pi * mtof(38) * dr_t) * 0.25 +
         lp(saw(mtof(38), dr_t), 300) * 0.15) * np.clip(dr_t / 3.0, 0, 1)
place(fade(drone, 0.5, 0.05), 0.0, 0.2, bus='music', rev=0.2, seg=0)
place(boom(48, 30, 3.0, 1.4), 0.0, 0.25, bus='drums', rev=0.3)
for i in range(16):
    place(tick(4200, tau=0.0025), 0.2 + i / 34, 0.06, pan=-0.2 + i * 0.025, bus='fx')
for t in (1.0, 2.0, 3.0):
    place(tick(2400, d=0.12, tau=0.006), t, 0.28, pan=0.1, rev=0.25, bus='fx')
for t in (0.5, 1.5, 2.5, 3.5):
    place(tick(1600, d=0.12, tau=0.006), t, 0.16, pan=-0.1, rev=0.25, bus='fx')
place(whoosh(0.8, True), 3.2, 0.08, bus='fx')

# ACT I — 4–12: the lamp, the line, the press
place(clunk(), 4.0, 0.9, rev=0.55, bus='fx')
for t, a in [(4.05, .5), (4.11, .6), (4.16, .4), (4.24, .7)]:
    place(crackle(), t, a * 0.3, pan=0.1, bus='fx')
hum_t = ta(7.5)
hum_env = np.ones_like(hum_t)
for t0, t1, v in [(0.0, 0.05, 1), (0.05, 0.11, 0.15), (0.11, 0.16, 0.9), (0.16, 0.24, 0.05)]:
    hum_env[int(t0 * SR):int(t1 * SR)] = v
hum_env *= np.where(hum_t > 7.5 - 0.0, 1, 1) * np.interp(hum_t, [0, 7.5, 7.7], [1, 1, 0.4])
place(fade(hum(7.5) * hum_env, 0.002, 0.02), 4.0, 0.035, pan=0.0, bus='fx')
HITS = [4.5 + 0.5 * k for k in range(14)]
for k, h in enumerate(HITS):
    if k >= 1:
        place(whirr(0.19), h - 0.25, 0.22, pan=-0.3, bus='fx')
    if h < 8.0:
        place(chk(), h, 0.42, pan=0.05, rev=0.15, bus='fx')
    else:
        place(stamp(), h, 0.62, rev=0.22, bus='fx')
for t in frange(4.0, 11.5, 0.25):  # dark D pedal, 8ths, swelling
    if (t * 4) % 2 == 0:
        g = 0.18 + 0.12 * (t - 4) / 7.5
        place(bass_note(38, 0.24, 300 + 60 * (t - 4)), t, g, bus='bass')
for t in frange(6.0, 11.5, 0.125):
    acc = 1.0 if (t * 8) % 2 else 0.55
    place(hat(), t, 0.045 * acc * (0.5 + 0.5 * (t - 6) / 5.5), pan=0.3, bus='drums')
for t in (8.0, 9.0, 10.0, 11.0):
    K(t, 0.55, decay=0.25)
for i, t in enumerate(frange(8.0, 11.5, 0.125)):
    notes = ARP['Dm']
    m = notes[ARP_PAT[i % 8]]
    place(lp(pluck(mtof(m), 0.4), 1200 + 900 * (t - 8)), t, 0.05 + 0.06 * (t - 8) / 3.5, pan=0.35 * np.sin(i), rev=0.3, bus='music')
place(riser(1.5, 300, 7000, (110, 880)), 10.0, 0.22, bus='fx')
place(whine(0.5), 11.5, 0.16, bus='fx', seg=1)

# ACT II — 12: the drop
place(kick(f0=210, f1=36, pd=0.06, decay=0.7, click=0.8, drive=2.4, d=2.0), 12.0, 1.0, bus='drums')
kicks.append((12.0, 1.0))
place(boom(60, 26, 3.5, 1.3), 12.0, 0.9, bus='drums', rev=0.2)
place(braam([26, 38, 45, 50, 57]), 12.0, 0.85, bus='music', rev=0.45)
place(crash(3.0), 12.0, 0.22, rev=0.5, bus='drums')
for i in range(22):  # data bleeps behind the scrolling log
    t = 12.25 + jsrnd(i * 97) * 3.2
    place(blip(1800 + 2200 * jsrnd(i * 89), 0.05), t, 0.035, pan=jsrnd(i * 83) * 1.6 - 0.8, bus='fx')
place(whoosh(0.45, True), 15.55, 0.14, bus='fx')


def groove(t0, t1, clap_on=True, hats=True, open_hats=True, arp=True, bass=True, kick_on=True, arp_gain=0.085, bass_cut=900, energy=1.0):
    for t in frange(t0, t1, 0.125):
        rel = (t - 12.0) % 2.0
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


groove(12.0, 16.0)
groove(16.0, 20.0, clap_on=False, open_hats=False, energy=0.72, arp_gain=0.1)
groove(20.0, 24.0, energy=0.85)
pads(12.0, 16.0, 1.0)
pads(16.0, 24.0, 0.7)

# ACT III — stations: bells as each AI lights up
for t, m in zip([17.0, 18.0, 19.0, 20.0, 21.0], [74, 77, 81, 84, 86]):
    place(bell(mtof(m), 2.5), t, 0.16, pan=-0.2, rev=0.45, bus='music')
place(svf_sweep(noise(0.7), 300, 5000, 0.5) * np.sin(np.pi * ta(0.7) / 0.7) ** 2, 16.0, 0.07, bus='fx')
place(boom(70, 40, 1.2, 0.4), 23.0, 0.35, bus='fx', rev=0.3)
place(whoosh(0.5, False), 23.5, 0.16, bus='fx')

# ACT IV — the gate
groove(24.0, 25.0, clap_on=False, arp=False, open_hats=False, kick_on=False)
K(24.0, 0.6)
K(24.5, 0.5)
pads(24.0, 25.0, 0.8, 900)
place(whoosh(0.35, False), 24.0, 0.18, bus='fx')
place(kick(f0=120, f1=60, decay=0.1, d=0.3), 24.35, 0.35, bus='fx')
place(scanner(0.65), 24.35, 0.06, bus='fx')
for j in range(15):
    place(tick(5200, tau=0.002), 24.35 + j * 0.045, 0.05, pan=0.4, bus='fx')
place(buzzer(), 25.0, 0.36, bus='fx', rev=0.2)
place(stamp(), 25.0, 0.8, rev=0.35, bus='fx')
place(boom(70, 30, 1.5, 0.5), 25.0, 0.6, bus='drums')
place(whoosh(0.4, True), 25.55, 0.2, bus='fx')
# 26–28: once — write it down
for t in (26.0, 27.0):
    place(kick(f0=120, f1=38, decay=0.45, d=1.2), t, 0.9, bus='drums', rev=0.15)
    place(boom(50, 30, 2.0, 0.7), t, 0.45, bus='drums')
    kicks.append((t, 0.9))
place(clap(tail=0.3), 26.5, 0.32, rev=0.5, bus='drums')
place(clap(tail=0.3), 27.5, 0.32, rev=0.5, bus='drums')
pads(26.0, 28.0, 0.9, 700)
for t in frange(26.0, 28.0, 0.25):
    place(bass_note(38 if t < 27.5 else 41, 0.24, 400), t, 0.24, bus='bass')
for i in range(150):
    ts = 26.0 + jsrnd(i * 41) * 1.65
    tf = ts + 0.45 + jsrnd(i * 43) * 0.25
    if tf < 28.0:
        x = 120 + jsrnd(i * 47) * 840
        place(tick(2600 + 2400 * jsrnd(i * 53), tau=0.0025), tf, 0.045, pan=(x - 540) / 540 * 0.8, bus='fx')
# 28–30: twice — make it a rule
place(anvil(), 28.0, 0.75, rev=0.6, bus='fx')
place(boom(62, 28, 3.0, 1.0), 28.0, 0.8, bus='drums')
place(braam([34, 46, 53, 58], d=2.0, cutoff=700), 28.0, 0.45, bus='music', rev=0.4)
place(crash(2.5), 28.0, 0.15, rev=0.4, bus='drums')
kicks.append((28.0, 1.0))
for i in range(12):
    place(blip(mtof(86 + (i % 5) * 2), 0.06), 28.05 + i * 0.07, 0.03, pan=0.3, bus='fx')
groove(28.0, 30.0, clap_on=True)
pads(28.0, 30.0, 0.9)
# 30–32: fix it, run it again
place(whoosh(0.35, False), 30.0, 0.16, bus='fx')
place(kick(f0=120, f1=60, decay=0.1, d=0.3), 30.35, 0.35, bus='fx')
groove(30.0, 31.0, clap_on=False, arp=False, open_hats=False)
pads(30.0, 32.0, 0.8, 1200)
place(scanner(0.65, 1200, 260), 30.35, 0.06, bus='fx')
for j in range(16):
    place(tick(5600, tau=0.002), 30.35 + j * 0.04, 0.05, pan=0.4, bus='fx')
for i, m in enumerate([84, 88, 91, 96]):
    place(bell(mtof(m), 2.2, ratio=2.0, idx=1.5, tau=0.7), 31.0 + i * 0.06, 0.13, pan=-0.3 + i * 0.2, rev=0.5, bus='music')
place(chk(), 31.0, 0.3, bus='fx')
groove(31.0, 32.0)
place(whoosh(0.4, False), 31.45, 0.18, bus='fx')
place(riser(0.6, 800, 8000, (300, 900)), 31.4, 0.12, bus='fx')

# ACT V — 32–38: the daily rhythm
groove(32.0, 35.0, clap_on=False, open_hats=False, energy=0.75)
groove(35.0, 38.0, energy=0.85)
pads(32.0, 38.0, 0.8)
for base in (32.12, 35.0):
    for i in range(4):
        for dt in (0.0, 0.16):
            place(flap(), base + i * 0.07 + dt, 0.3, pan=-0.45 + i * 0.3, rev=0.15, bus='fx')
for t, ms in [(35.0, (79, 84)), (35.28, (79, 84))]:
    for m in ms:
        place(bell(mtof(m), 2.4, ratio=1.0, idx=2.0, tau=1.0), t, 0.11, rev=0.5, bus='music')

# ACT VI — 38–48: the numbers, the grid, the build
groove(38.0, 47.0)
pads(38.0, 47.9, 1.0)
for t in (38.0, 39.0, 40.0, 41.0):
    place(boom(70, 32, 1.4, 0.4), t, 0.5, bus='drums')
    place(crash(1.2), t, 0.08, bus='drums', rev=0.2)
    for j in range(12):
        place(blip(900 + 90 * j, 0.03), t + 0.55 * (j / 12) ** 2, 0.03, pan=0.2, bus='fx')
for i in range(12):
    m = [74, 76, 77, 79, 81, 82, 84, 86, 88, 89, 91, 93][i]
    place(pluck(mtof(m), 0.5, decay=0.2), 42.25 + i * 0.22, 0.09, pan=-0.5 + (i % 3) * 0.5, rev=0.35, bus='music')
for t in frange(47.0, 47.97, 0.25):
    place(bass_note(33, 0.24, 1400), t, 0.34, bus='bass')
roll = frange(46.0, 47.0, 0.25) + frange(47.0, 47.5, 0.125) + frange(47.5, 47.94, 0.0625)
for t in roll:
    place(snare(), t, 0.12 + 0.3 * (t - 46.0) / 2.0, pan=0.05, rev=0.2, bus='drums')
place(riser(2.97, 250, 11000, (120, 1500)), 45.0, 0.32, bus='fx')

# ACT VII — 48–54: silence, then the human
place(piano(62, 0.5), 48.15, 0.42, rev=0.55, bus='music')
place(piano(57, 0.45), 48.15, 0.22, rev=0.55, bus='music')
place(piano(65, 0.4), 49.0, 0.25, rev=0.55, bus='music')
pads(48.5, 50.0, 0.22, 900)
for m in (46, 62, 65, 70):
    place(piano(m, 0.45), 50.0, 0.22, rev=0.55, bus='music')
pads(50.0, 52.0, 0.5, 900)
place(gavel(), 50.9, 0.85, rev=0.5, bus='fx')
place(boom(58, 28, 2.5, 0.9), 50.9, 0.85, bus='drums')
place(piano(26, 0.8), 50.9, 0.4, rev=0.4, bus='music')
place(piano(38, 0.8), 50.9, 0.35, rev=0.4, bus='music')
for m in (29, 60, 65, 69):
    place(piano(m, 0.6), 52.0, 0.28, rev=0.55, bus='music')
for m in (36, 64, 67, 72):
    place(piano(m, 0.55), 53.0, 0.24, rev=0.55, bus='music')
pads(52.0, 54.0, 0.75, 1300)
for t in (52.0, 53.0):
    place(kick(f0=110, f1=40, decay=0.3), t, 0.45, bus='drums')

# ACT VIII — 54–60: the call, the D major ending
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
for i, t in enumerate(frange(54.0, 59.5, 0.25)):
    name = chord_at(t + 1e-6)
    m = ARP[name][ARP_PAT[i % 8]]
    g = 0.06 * (1 - max(0, t - 57.0) / 2.5)
    place(pluck(mtof(m), 0.5, decay=0.3), t, g, pan=0.4 * np.sin(i * 0.9), rev=0.45, bus='music')
for t in frange(57.0, 60.0, 0.5):
    place(tick(1600, d=0.12, tau=0.006), t, 0.12 * (1 - (t - 57.0) / 3.5), rev=0.3, bus='fx')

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
