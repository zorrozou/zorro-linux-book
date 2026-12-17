"""汴水一程 | original, through-scored music for 清明上河图.

Usage: python score.py 0 <ten chapter changes in seconds> <end time>
Writes strings.wav at 32 kHz stereo, unmastered, ready for dialogue.
Python 3.10+, NumPy, SciPy and SoundFile. All timbres are synthesized here.

Edition matched to the spoken master. Rebuild from an empty working directory:
    python score.py 0 80.436 158.132 238.136 354.867 474.419 550.274 615.088 694.375 817.631 908.28 924.05

Only the market uses the suona. The repeated note at the very beginning
and the final answer are hooves. The oarsmen and the crowd are formant
synthesis, without sampled voices or intelligible speech. In arrange(),
internal action marks are fractions of the corresponding scene duration.
Recheck them whenever timing changes within a chapter.
"""

import math
import sys
from itertools import pairwise

import numpy as np
import soundfile as sf
from scipy import signal

SR = 32000
TAU = 2 * math.pi
sin = np.sin


def curve(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def time(d):
    return np.arange(max(1, round(d * SR)), dtype="f") / SR


def noise(t, lo, hi):
    filt = signal.butter(2, (lo, hi), "bandpass", fs=SR, output="sos")
    a = signal.sosfilt(filt, rng.standard_normal(t.size, dtype="f"))
    return (a / (np.std(a) + 0.0001)).astype("f")


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def put(at, a, level, pan=0):
    k = round(at * SR)
    m, n = max(-k, 0), min(len(a), len(tape) - k)
    if n <= m:
        return
    theta = (1 + pan) * math.pi / 4
    a = a[m:n]
    tape[k + m : k + n, 0] += (level * math.cos(theta)) * a
    tape[k + m : k + n, 1] += (level * math.sin(theta)) * a


def phase(f, semitones):
    return (np.cumsum(np.exp2(semitones / 12), dtype="d") * (TAU * f / SR)).astype("f")


def pluck(at, n, level, pan, kind="lute", bend=0, let=None):
    # Body and strings have separate decay rates. Sanxian has a short
    # skin-resonance while the qin strings continue to sing after the attack.
    qin, zheng = kind == "qin", kind == "zheng"
    f = hz(n + rng.normal(0, 0.019))
    d = min(5.5, (3.5 if qin else 3.0 if zheng else 1.1) * (260 / f) ** 0.27)
    if let is not None:
        d = min(d, let + 0.085)
    t = time(d)
    finger = rng.uniform(0.134, 0.19) if qin else rng.uniform(0.056, 0.102)
    drift = 0.148 * np.exp(-t * 22) + 0.038 * curve((t - 0.14) * 4) * sin(TAU * rng.uniform(4, 6.1) * t)
    if bend:
        drift += bend * (1 - curve((t - 0.05) / min(0.25, d * 0.32)))
    p = phase(f, drift)
    a = np.zeros_like(t)
    for k in range(1, min(21, int(8400 / f) + 1)):
        u = k * f
        body = 0.55 + 0.64 * np.exp(-(((u - 346) / 111) ** 2))
        body += (0.22 if qin else 0.83) * np.exp(-(((u - 1060) / 293) ** 2))
        body += (0.20 if qin else 0.47) * np.exp(-(((u - 2200) / 410) ** 2))
        amp = body * math.sin(k * finger * math.pi) / (math.sin(finger * math.pi) * k ** (1.48 if qin else 1.12))
        dur = (3.7 if qin else 2.7 if zheng else 1.15) * min(1.5, (260 / f) ** 0.27)
        damp = (4.5 + 0.74 * (k - 1) ** 1.44) / dur
        cut = min(len(t), round(6.7 * SR / damp))
        tk = t[:cut]
        u = p[:cut] * (k * (1 + 0.000048 * k * k))
        a[:cut] += amp * (sin(u + rng.uniform(-1.6, 1.6)) + 0.17 * sin(u * 0.9987 + 0.32)) * np.exp(-tk * damp)
    click = noise(t, 600, 6300)
    a += (0.082 if qin else 0.173) * np.exp(-t * 115) * click
    if not qin and not zheng:
        a += 0.37 * np.exp(-t * 48) * sin(TAU * 369 * t) + 0.29 * np.exp(-t * 27) * sin(TAU * 716 * t)
    a *= (1 - np.exp(-t * (500 if qin else 1700))) * curve((d - t) * 16)
    put(at, a, level * (230 / f) ** 0.14, pan)


def solo(at, n, d, v, pan, kind, approach=0, turn=False, release=False):
    # Relative pitch is in semitones. The 'turn' is a quick upper-neighbour
    # finger trill, distinct from the player's slower pressure vibrato.
    su = kind == "suona"
    di = kind == "dizi"
    hu = kind == "huqin"
    f = hz(n + rng.normal(0, 0.016 if not hu else 0.031))
    end = min(d * 0.26, 0.065 if su else 0.14)
    t = time(d + end)
    onset = min((0.022 if su else 0.045 if di else 0.092 if hu else 0.113), d * 0.28)
    breath = curve(t / onset) * curve((d + end - t) / min((d + end) * 0.49, end * 1.8))
    air = noise(t, 7, 46)
    speed = rng.uniform(4.95, 5.9) if su or hu else rng.uniform(4.5, 5.4)
    vibrato = sin(TAU * (speed * t + 0.084 * sin(4.2 * t) + rng.random()))
    depth = (0.265 if su else 0.274 if hu else 0.079 if di else 0.064) * rng.uniform(0.85, 1.12)
    pitch = depth * vibrato * curve((t - d * 0.08) / min(0.32, d * 0.46))
    pitch += (0.012 if su else 0.023 if hu else 0.008) * air
    pitch -= (0.42 if su else 0.17) * np.exp(-t * 46)
    pitch += approach * (1 - curve((t - onset * 0.37) / min(d * 0.3, 0.092 if su else 0.18)))
    if su and d > 0.51 and not turn and release:
        # A quick dip at the very end of a double-reed call.
        pitch -= 1.9 * (curve((t - d + 0.14) * 70) - curve((t - d + 0.09) * 72))
    if turn:
        k = min(d * 0.4, 0.19)
        pitch += 1.96 * (curve((t - k) * 86) - curve((t - k - 0.051) * 79))
    if release:
        pitch -= (1.4 if su else 0.62) * curve((t - d + end * 0.88) / (end * 1.85))
    p = phase(f, pitch)
    env = breath * (1 + 0.036 * vibrato + 0.037 * sin(13 * t) + 0.012 * air)
    hiss = noise(t, 930 if hu else 1320, 7100)
    if su or hu:
        # Smooth spectral envelope fixed in Hz across the range of the reed.
        # Pressure changes the amount of rasp without changing pitch.
        core, edge = np.zeros_like(t), np.zeros_like(t)
        for i in range(1, min(24, round(11100 / f))):
            x = f * i
            if su:
                scale = (
                    0.35
                    + 1.35 * math.exp(-(((x - 1300) / 640) ** 2))
                    + 1.48 * math.exp(-(((x - 2350) / 619) ** 2))
                    + 1.01 * math.exp(-(((x - 3470) / 770) ** 2))
                ) / i**0.72
                scale *= 1 if i % 2 else 0.63
            else:
                scale = (
                    0.43
                    + 0.33 * math.exp(-(((x - 525) / 167) ** 2))
                    + 0.42 * math.exp(-(((x - 1260) / 362) ** 2))
                    + 0.91 * math.exp(-(((x - 2510) / 931) ** 2))
                ) / i**0.922
            target = core if i < (3 if su else 4) else edge
            target += scale * sin(i * p + (0.43 if su else 1.23) * math.sin(i * 2.08) + 0.064 * air)
        a = core + (0.19 + 0.77 * env) * edge
        a += (0.096 if su else 0.048) * hiss * (0.66 + 0.26 * core + 1.15 * np.exp(-t * 48))
        if hu:
            a *= 1 + 0.13 * sin(TAU * 0.94 * t) + 0.06 * vibrato
            a += 0.049 * hiss * np.exp(-t * 11)
        a /= 1.31 if su else 1.063
    else:
        a = sin(p) + (0.32 if di else 0.177) * sin(2 * p + 0.38)
        a += (0.24 if di else 0.064) * sin(3 * p + 0.71) + (0.128 if di else 0.019) * sin(4 * p)
        if di:
            a += 0.086 * env * sin(5 * p + 0.43) * (1 + 0.27 * air)
        a += (0.051 if di else 0.073) * hiss * (0.58 + 0.32 * sin(p) + np.exp(-t * 24))
    put(at, a * env, v * (384 / f) ** 0.27, pan)


def strings(at, n, d, v, pan):
    # Bow changes need not coincide across the desk.
    for side in (-1, 1):
        f = hz(n + side * rng.uniform(0.023, 0.088))
        t = time(d + 0.71)
        drift = sin(TAU * t * rng.uniform(4, 5.2) + rng.random())
        p = phase(f, drift * 0.062 + 0.011 * noise(t, 2, 13))
        env = curve(t / min(0.96, d * 0.43)) * curve((d + 0.71 - t) / 1.05)
        a = sin(p) + 0.39 * sin(2 * p) + 0.24 * sin(3 * p + 0.2) + 0.095 * sin(4 * p) + 0.077 * sin(5 * p)
        put(at + rng.uniform(-0.07, 0.07), a * env * (0.94 + 0.05 * drift), v * 0.62, pan + side * 0.19)


def drum(at, v, pan, pitch=87):
    f = pitch * rng.uniform(0.976, 1.024)
    t = time(min(1.45, 98 / f))
    p = TAU * f * (t + 0.0067 * (1 - np.exp(-t * 36)))
    a = np.zeros_like(t)
    for ratio, gain, decay in [
        (1, 1, 5.3),
        (1.51, 0.44, 8),
        (2.08, 0.38, 12),
        (2.42, 0.24, 15),
        (3.37, 0.18, 22),
        (5.11, 0.092, 30),
    ]:
        a += gain * np.exp(-t * decay * (f / 80) ** 0.61) * sin(ratio * p)
    a += 0.17 * noise(t, 2200, 6600) * np.exp(-t * 128) + 0.26 * noise(t, 270, 921) * np.exp(-t * 42)
    put(at, a * (1 - np.exp(-t * 1150)) * curve((t[-1] - t) * 19), v * 1.24, pan)


def wood(at, v, pan, low=False):
    t = time(0.195)
    f = (592 if low else 976) * rng.uniform(0.968, 1.027)
    a = sin(TAU * f * t) + 0.68 * sin(TAU * 1.55 * f * t) + 0.49 * sin(TAU * 2.77 * f * t)
    a += 0.54 * noise(t, 880, 7400) * np.exp(-t * 119)
    put(at, a * np.exp(-t * (50 if low else 74)) * curve(t * 1640), v * 1.13, pan)


def metal(at, v, pan, kind="gong", n=74):
    gong = kind in ("gong", "small")
    cym = kind == "cym"
    t = time(4.5 if gong else 1.09 if cym else 2.5)
    a = np.zeros_like(t)
    if gong:
        f = 173 if kind == "gong" else 461
        u = t + (0.0037 if kind == "gong" else -0.019) * (1 - np.exp(-t * 8.1))
        for i, r in enumerate(
            [1, 1.016, 1.476, 1.92, 2.33, 2.82, 3.155, 3.49, 4.667, 5.105, 7.01, 8.31, 10.91, 13.14]
        ):
            a += (
                (1 / (1 + 0.18 * i))
                * np.exp(-t * (1.68 + r * 0.31))
                * sin(TAU * (r * f) * u + rng.uniform(-2, 2))
            )
        a += noise(t, 630, 5700) * np.exp(-t * 6.7) * 0.31
        a *= curve(t / (0.026 if kind == "gong" else 0.008))
    elif cym:
        a = noise(t, 3400, 12800)
        for i in range(39):
            a += 0.25 * sin(TAU * rng.uniform(1830, 9900) * t)
        a *= curve(t / 0.0015) * np.exp(-t * 7.1)
    else:
        for ratio, amp in [(1, 1), (1.014, 0.68), (2.561, 0.42), (3.925, 0.32), (5.274, 0.24), (7.09, 0.15)]:
            a += amp * np.exp(-t * (2.53 + ratio * 1.5)) * sin(TAU * hz(n) * ratio * t)
        a *= curve(t / 0.0028)
    put(at, a * curve((t[-1] - t) * 7), v * 1.1, pan)


def sparrows(at, pan, f):
    # Two short answering chirps. Timing and pitch always differ.
    for k in range(3):
        d = rng.uniform(0.078, 0.156)
        t = time(d)
        hz0 = f * rng.uniform(0.8, 1.12)
        a = sin(TAU * (hz0 * (t + t * t * 0.43 / d - t * t * t * 0.33 / (d * d)) + 0.63 * sin(84 * t)))
        put(at, a * curve(t / 0.021) * curve((d - t) / 0.043), 0.014 / (1 + k * 0.38), pan)
        at += d + rng.uniform(0.09, 0.16)


def air(at, length, v, river=False):
    # No sampled loops. Soft changes in the river, with shorter splashes
    # crossing the stereo field between strokes of the scull.
    for p in (-1, 1):
        t = time(length)
        wind = noise(t, 116, 650)
        bright = noise(t, 890, 4380)
        swell = 1 + 0.32 * sin(2.07 * t) + 0.18 * sin(4.27 * t + p * 1.6)
        env = curve(t / 3.1) * curve((length - t) / 3.6) * (1 + 0.25 * sin(0.55 * t + p * 1.6))
        put(at, (wind * 0.73 + bright * (0.61 if river else 0.23)) * env * swell, v, 0.74 * p)
    if river:
        k = 1.8
        while k < length - 2.4:
            t = time(2.1)
            p = rng.uniform(-0.48, 0.48)
            a = noise(t, 360, 1850) + 0.68 * noise(t, 2200, 6100)
            a *= curve(t / 0.222) * np.exp(-t * 2.8) * (0.72 + 0.33 * sin(17 * t) + 0.17 * sin(45 * t))
            put(at + k, a, v * 2.8, p)
            k += rng.uniform(2.12, 4.69)


# Scale degrees relative to D. Lowercase pitches are below 1.
scale = dict(
    zip("abcdefg123456789XZY", [50, 52, 54, 55, 57, 59, 61, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81])
)
# Open fifths, added sixths and neighbour tones. Low, fifth, inner, top.
accord = {
    "D": (38, 45, 50, 54, 57),
    "A": (33, 40, 45, 52, 59),
    "G": (31, 38, 47, 50, 57),
    "B": (35, 42, 50, 54, 57),
    "E": (40, 47, 52, 55, 62),
    "F": (42, 49, 54, 57, 64),
    "C": (36, 43, 48, 52, 55),
    "H": (43, 50, 55, 59, 62),
    "I": (45, 52, 57, 62, 64),
}

# Each pair of bars is a breath. Each group of eight characters is a bar,
# split into eighths. A period holds the previous note and _ leaves space.
# Material returns through the suite with changes of metre, register and reply.
# HEARTH
dawn = [
    "DD  _...e..1 2..3....",
    "GA  5..3..2. 1...e...",
    "BG  _...f.1. 2..1..f.",
    "AD  e..b..e. 1.....__",
    "DG  e.1.2.3. 5.....3.",
    "EI  6..5..3. 2..1..2.",
    "BG  3...2.1. f...1.2.",
    "AD  3.2..1.e 1.......",
    "DI  _...1..3 2..._...",
    "GD  f..1..2. 1.....__",
]
# PACKHORSES
spring = [
    "GD  e.1.21f. e...1.2.",
    "BI  3..5.6.. 5..32.1.",
    "GD  6.53.2.. 3...5.3.",
    "AD  2..1f.e. 1..._..e",
    "GH  f.1.235. 6..5.3..",
    "DF  5.31.2.. 3..2.35.",
    "BE  6.53.21. 2..1.f..",
    "AD  e.b.e.f. 1....__.",
    "DA  1..2.35. 2..e..f.",
    "HD  1.2.6.5. 3..1_.2.",
    "GA  3.5.6..5 3.2..1.e",
    "AD  2.1.f..e 1.....__",
]
# THE LANDING
inn = [
    "DE  _1.2.35. 6.5..3.2",
    "ID  _.3.2.1. 5...3...",
    "HB  6.8..6.5 3.2..1..",
    "IA  _e.f.1.3 2..._...",
    "GB  f.1.2.3. 1.f.1...",
    "EI  2..3.5.. 6.5.3.2.",
    "GD  1.f.1..2 3..1..e.",
    "AD  f.1.2..e 1...._..",
    "HB  1.6..5.3 2.1.f..e",
    "GD  f.1..2.3 1..e....",
    "BA  f..1..23 2.e.b..e",
    "DD  1..e..f. 1.......",
]
# Towrope. The low call and answering phrase exchange sides.
haulers = [
    "BD  b..e.f.. 1..f.e..",
    "GB  f.e.b..a b..._...",
    "EB  b.f.e..b a...b..e",
    "FB  c..b..a. b..._..b",
    "BD  f...1.2. 3.21.f..",
    "GA  1..f..e. 2..1f.e.",
    "EB  f.e.b..e 1..f..e.",
    "FB  c.b.a..e b..._...",
    "BH  3..5..6. 8..6.5..",
    "DE  3.2.1..3 2..1.f..",
    "BG  f.1..2.3 2.1.f..e",
    "EF  b...c..e c....__.",
]
# The bridge. The last pair suspends the pulse.
bridge = [
    "BB  f..3.2.. 1.f..e.b",
    "GF  f.1.2..3 2.c..e..",
    "BE  f..1..2. 3..2..1.",
    "FB  c..e.c.b f..._...",
    "BG  _3.5.68. 6.8.6.5.",
    "DF  3.21.2.3 5.32..e.",
    "EB  2.2.3.5. 6..5.3..",
    "GF  f.12.3.. 2.3.5.6.",
    "BG  6.68.6.5 3.53.2.1",
    "EH  2.35.6.8 9.86.53.",
    "BA  3.56.8.9 X.9.8.6.",
    "AA  5...2... e.._____",
]
# Relief
bridge_out = [
    "DG  1...2..3 5....3.2",
    "ID  2..1..e. 1.......",
    "GH  6..5.3.. 1...2.1.",
    "AD  f.1..2.e 1...._..",
]
# Vendors' calls
shops = [
    "DH  _5.3.216 ..5.3.2.",
    "ID  2.35.3.2 1..._..e",
    "GB  f1.2.35. 6.53.2.1",
    "EA  2.1.f..1 2...5...",
    "DB  3.56.8.6 5.32.1.3",
    "GH  6..8.9.. 8..6.5..",
    "ID  2.35.3.2 1..e.1.2",
    "AD  3.2.1.f. 1..._...",
    "HD  6.53.21. 3.5.3.2.",
    "BA  f.1.3..2 5..3..e.",
    "GA  f..1.23. 2.1.f..e",
    "DD  1.1..1.. 1.....__",
]
# Wheels. Accents in 3 + 3 + 2
road = [
    "ID  e..1..2. 3..5..3.",
    "GH  1..2..3. 2..f..1.",
    "DB  3.2..1.e f.1..2.3",
    "AD  2.1..f.e 1...._..",
    "DA  e.12..3. 5.32..e.",
    "GH  f.12..3. 6.53..1.",
    "BE  3.21.f.e 2..1..f.",
    "ID  e..2..f. 1...._..",
    "DE  1..3..5. 6..8..6.",
    "GF  5..3..2. 3..1..e.",
    "GA  f..1..3. 2..f..e.",
    "DD  1...3.2. 1..._...",
]
# At the gate
gate = [
    "EG  b.e.f..1 2...1.f.",
    "DA  e.b.a..b e...._..",
    "GH  f.1.2..3 5....3.2",
    "BE  1..f..e. b..._...",
    "BH  f...1..2 3.56..5.",
    "DE  3..2..1. 2...f.e.",
    "BI  1..3..5. 6..5.3..",
    "AD  2.1..f.e 1..._...",
    "GH  1...6..5 3..2..1.",
    "BI  3.2.1..e 2..5..6.",
    "GA  8.6..5.3 2..1..f.",
    "AD  e.12..3. 1...._..",
]
# Market song. Short double reed calls and bamboo flute answers.
fair = [
    "DD  e.12.3.5 3..2.1..",
    "GA  f1.2.35. 6.53.2..",
    "DG  5.56.85. 6.53.2.1",
    "AD  2.3.5..2 1..._...",
    "HI  _6.5.38. 6.53.2.5",
    "DB  3.56.8.. 9.86.5..",
    "GA  6.53.2.1 2.1f.e..",
    "DD  1.23.21e 1..3..5.",
    "DG  5.35.6.8 6..5.3.2",
    "ID  2.35.65. 3..1..e.",
    "HB  6.88.6.5 3.21.f..",
    "AD  e.12.35. 1..._...",
    "GH  1.2.3.5. 6..8..6.",
    "DF  5.31.23. 5...3.2.",
    "BI  6.53.21. 2..1..f.",
    "ID  e.21.f.e 1..1..1.",
    "HG  6.88.9.8 6..5.3.2",
    "DI  3.56.8.9 X.98.6.5",
    "GA  6..5.3.1 2.3.5.2.",
    "DD  1.1..1.. 1..._...",
]
# Return
home = [
    "BG  6..5..3. 2..1..f.",
    "DA  3..1..e. 2...._..",
    "HD  6.8.6..5 3.2..1.e",
    "GD  f.1..2.3 1..._...",
    "GB  1..f..e. 3..2..1.",
    "EI  2..3..5. 6..5..3.",
    "DG  3..2..1. f...1..2",
    "AD  3..2.1.e 1...._..",
    "DG  e...1.2. 3..5..3.",
    "ID  2...1..e 1.......",
]
coda = ["GD  e...1.2. 3..2..1.", "DD  e..1..2. 1......."]


def spill(at, v):
    # Hollow splash followed by several tiny resonant, rising bubbles.
    t = time(2.06)
    wash = 0.47 * noise(t, 188, 820) + noise(t, 1280, 7410)
    put(at, wash * curve(t / 0.12) * np.exp(-t * 2.98) * (0.69 + 0.19 * sin(29 * t)), v, 0.21)
    for j in range(106):
        k = rng.exponential(0.26)
        f = rng.uniform(360, 1650) + 370 * k
        t = time(109 / f)
        b = sin(TAU * f * t * (1 + 1.02 * t)) * curve(t / 0.0031) * np.exp(-f * t * 0.086)
        put(at + k, b, v * 0.81 * np.exp(-2.5 * k), rng.uniform(0.02, 0.39))


def mouth(d, f, envs):
    t = time(d)
    contour, v1, v2 = envs
    pos = t / d
    drift = np.interp(pos, np.linspace(0, 1, len(contour)), contour)
    u = phase(f, drift + noise(t, 8, 55) * 0.063 + 0.19 * sin(TAU * 5 * t))
    glob = np.zeros_like(t)
    for k in range(1, round(5160 / f)):
        glob += np.exp(-k * 0.038) * sin(k * u + 0.19 * k)
    glob /= 0.087 + np.std(glob)
    glob += noise(t, 160, 4490) * 0.14
    mouth = np.zeros_like(t)
    shape = curve((pos - 0.23) / 0.42)
    for fac, formants in zip([1 - shape, shape], [v1, v2]):
        for fr, weight, bw in zip(formants, [1, 0.58, 0.36, 0.22], [96, 117, 186, 233]):
            b, a = signal.iirpeak(fr, fr / bw, fs=SR)
            mouth += weight * fac * signal.lfilter(b, a, glob)
    env = curve(t / 0.034) * curve((d - t) / 0.146)
    puff = noise(t, 350, 2600) * (np.exp(-t * 19) * 0.22 + 0.06)
    return ((mouth / np.std(mouth) + puff) * env * 0.74).astype("f")


def heave(at, v, n, pan, lead=False):
    A = np.array([745, 1188, 2489, 3360])
    E = np.array([481, 1877, 2431, 3210])
    O = np.array([471, 893, 2312, 3080])
    for j in range(n):
        shift = rng.uniform(0.918, 1.092)
        d = rng.uniform(0.556, 0.73) if lead else rng.uniform(0.355, 0.478)
        if lead:
            contour = ([-3.7, 1.6, 2.7, 2.3, 2.2, 2.1, 0.3, -2.2, -4.3], A * shift, E * shift)
        else:
            contour = ([-0.8, 2.2, 2, 1.4, -0.8, -3.5, -4.9], E * shift, O * shift)
        a = mouth(d, rng.uniform(152, 194) if lead else rng.uniform(143, 171), contour)
        put(at + rng.uniform(-0.04, 0.04), a, v / math.sqrt(n), pan + rng.uniform(-0.18, 0.18))


def murmur(start, length, v):
    # Independent syllables with varying vocal tract lengths and gliding F0.
    # No recognizable words. Keep the corner of the crowd nearest us sparse.
    vowels = np.array(
        [
            [745, 1188, 2489, 3360],
            [481, 1877, 2431, 3210],
            [341, 2240, 2790, 3480],
            [471, 893, 2312, 3080],
            [500, 1508, 2351, 3240],
        ]
    )
    for j in range(11):
        f = [112, 136, 176, 221, 160, 123, 151, 176, 138, 269, 157][j]
        shift = rng.uniform(0.928, 1.111)
        pan = rng.uniform(-0.88, 0.84)
        at = rng.uniform(0.0, 1.4)
        while at < length - 1:
            spoken = rng.integers(4, 11)
            level = v * rng.uniform(0.71, 1.28)
            for k in range(spoken):
                d = rng.uniform(0.109, 0.303)
                if at + d > length:
                    break
                choice = rng.choice(len(vowels), 2)
                path = (rng.uniform(-3, 3, 4), vowels[choice[0]] * shift, vowels[choice[1]] * shift)
                a = mouth(d, f * rng.uniform(0.91, 1.09), path)
                a = signal.sosfilt(signal.butter(2, 1390, fs=SR, output="sos"), a)
                fade = min(1, at / 2, (length - at - 0.38) / 1.78)
                put(start + at, a, level * max(0, fade), pan)
                at += d * rng.uniform(0.79, 0.951)
            at += rng.uniform(0.38, 1.58)


def hoof(at, v, pan):
    # Hollow clop followed by the softer thud of the weight coming down.
    t = time(0.228)
    f = rng.uniform(354, 473)
    beat = sin(TAU * t * f) + 0.74 * sin(TAU * t * f * 1.703) + 0.38 * sin(TAU * t * f * 2.316)
    beat += 0.18 * noise(t, 700, 3000)
    put(at, beat * curve(t / 0.0015) * np.exp(-t * 56), v, pan)
    f = rng.uniform(118, 163)
    a = sin(TAU * t * f) + 0.64 * sin(TAU * t * f * 1.49) + 0.16 * noise(t, 110, 1120)
    put(at + 0.018, a * curve(t / 0.009) * np.exp(-t * 29), v * 0.8, pan)


def caravan(start, dur, v, pace, pan=0.67, returning=False):
    # A walking animal alternates fore and hind feet. A second set of hooves
    # lags as the line passes us, each with an independent stride length.
    for j in range(1 if dur < 15 else 2):
        step = pace * (1 + 0.072 * j)
        t = j * 1.71
        while t < dur - 0.6:
            u = t / dur
            env = curve((t + 1) / min(6, dur * 0.4)) * curve((dur - t) / min(5, dur * 0.37))
            if returning:
                env = (0.74 - 0.61 * u) * curve((dur - t) * 0.41)
            g = v * env * (1 - j * 0.62)
            p = (1 - 2 * u) * pan + 0.04 * j
            for z, accent in zip([0, 0.156, 0.505, 0.687], [1, 0.51, 0.76, 0.33]):
                hoof(start + t + step * z + rng.uniform(-0.019, 0.019), g * accent * rng.uniform(0.74, 1.11), p)
            if j == 0 and rng.uniform() < 0.43:
                metal(start + t + 0.29, g * 0.084, p, "bell", 83 if u < 0.52 else 81)
                metal(start + t + 0.458 + 0.021 * sin(t * 5), g * 0.053, p, "bell", 86)
            t += step + rng.normal(0, 0.029)


def variations(rows, n):
    # Repeat an interior response, not the cadence. Keep the first and last
    # couplets. A long scene alternates new instrumental colours on the answer.
    m = len(rows)
    if n < m:
        head = min(n - 1, max(1, n // 2))
        return rows[:head] + rows[m - n + head :] if n > 1 else rows[-1:]
    pool = rows[2:-2] or rows
    extra = n - m
    repeat = [pool[(i + 4) % len(pool)] for i in range(extra)]
    return rows[: m - 4] + repeat + rows[m - 4 :] if extra else rows


def spans(s, e, n, motion):
    # Continuous flex in the tactus, with a breath before the cadence.
    weights = np.interp((np.arange(n) + 0.5) / n, np.linspace(0, 1, len(motion)), 1 / np.array(motion))
    times = s + (e - s) * np.cumsum(np.r_[0, weights]) / np.sum(weights)
    return pairwise(times)


def beat_pattern(at, q, sec, i, j, u, lev, last):
    def when(x):
        return at + x * q + rng.uniform(-0.015, 0.015)

    e = lev * (0.83 if j else 1)
    if sec == 3:
        # A heave across two beats and a lighter answer.
        for k in [0, 2]:
            drum(when(k), e * (0.167 if not k else 0.117), -0.25, 81)
            if u > 0.25:
                drum(when(k + 0.68), e * 0.086, 0.21, 136)
        wood(when(1.44), e * 0.066, 0.46, True)
        if j:
            wood(when(3.46), e * 0.063, -0.35)
    elif sec == 4:
        if last:
            if not j:
                drum(when(0), 0.23, -0.21, 72)
                metal(when(0.06), 0.063, 0.32, "gong")
            return
        if u < 0.39:
            seq = [(0, 0.15, 81), (1.56, 0.083, 93), (2, 0.097, 87), (3.56, 0.056, 124)]
        elif u < 0.75:
            seq = [
                (0, 0.18, 76),
                (0.75, 0.065, 102),
                (1.5, 0.11, 86),
                (2, 0.113, 78),
                (2.75, 0.076, 113),
                (3.5, 0.105, 98),
            ]
        else:
            seq = [
                (0, 0.22, 72),
                (0.5, 0.096, 128),
                (1, 0.106, 85),
                (1.5, 0.117, 93),
                (2, 0.164, 71),
                (2.5, 0.109, 125),
                (3, 0.124, 82),
                (3.5, 0.12, 112),
            ]
        for k, g, p in seq:
            drum(when(k), g * e * 1.23, -0.31 if p < 90 else 0.24, p)
        if j and u > 0.32:
            for k in range(7):
                drum(when(3 + k * 0.14), e * (0.031 + 0.009 * k), 0.37, 146)
        if not j and i % 3 == 2:
            metal(when(0.02), e * 0.043, 0.27, "gong")
    elif sec in (5, 6, 8):
        big = sec == 8
        beats = (0, 1.5, 3) if sec == 6 else (0, 2, 3.5)
        for k in beats:
            drum(when(k), e * (0.145 if k == 0 else 0.09), -0.24, 88 if not k else 148)
        if big or i % 3 != 0:
            for k in [1, 2.5, 3.5] if j else [1, 2.5, 3]:
                wood(when(k), e * (0.129 if k == 1 else 0.086), 0.39, k == 1)
        if big and not j and i % 2 == 0:
            metal(when(0.012), e * 0.104, -0.12, "small" if i % 4 == 2 else "gong")
            metal(when(0.04), e * 0.048, 0.42, "cym")
        if j and (i % 4 == 2 or (big and i % 2 == 0)):
            metal(when(2.45), e * 0.048, 0.27, "small")
            wood(when(2.89), e * 0.116, -0.32)
            metal(when(3.46), e * 0.039, -0.4, "cym")
        if big and (i % 4 in (0, 1)):
            for off in [0.46, 2.74, 3.26] if j else [0.78, 1.31, 1.78, 2.53]:
                drum(when(off), e * 0.066, 0.234, 179)
        if j and big and i % 4 == 3:
            for k in range(5):
                drum(when(3.16 + 0.16 * k), e * (0.035 + 0.012 * k), 0.25, 161)
    elif sec == 7:
        drum(when(0), e * 0.125, -0.15, 74)
        wood(when(1.47), e * 0.073, 0.32, True)
        if u > 0.55:
            drum(when(2.52), e * 0.093, 0.18, 103)
        if not j and i % 2 == 0:
            metal(when(1.32), e * 0.046, -0.46, "bell", 69)
            metal(when(1.55), e * 0.027, -0.41, "bell", 76)


def accompaniment(at, q, ch, sec, i, j, u, lev, last, empty):
    if empty or (sec == 4 and last):
        return
    busy = sec in (5, 6, 8)
    calm = sec in (0, 9, 10)
    # Plucked pedal with varying subdivisions. The sanxian and small lute
    # exchange an offbeat rather than doubling the melody.
    root, fifth, _, colour, _ = accord[ch]
    pluck(at, root, lev * (0.178 if calm else 0.213), -0.05, "qin")
    if calm:
        notes = [[(2.3, 1)], [(1.5, 1), (2.56, 3)], [(0.54, 1), (1.57, 2), (3, 3)]][(i + j) % 3]
        if sec == 0 and i < 2:
            notes = notes[:1] if j else []
    elif sec == 1:
        notes = [(0.51, 1), (1.56, 2), (2, 1), (3.41, 3)] if j else [(1, 1), (1.52, 3), (2.6, 2)]
    elif sec == 2:
        notes = [(0.62, 1), (1.31, 2), (2.65, 3), (3.32, 4)] if j else [(0.66, 2), (1.32, 3), (2.3, 1)]
    elif sec == 4:
        notes = [(k / 2, 1 + (k % 2)) for k in range(1, 8) if u > 0.54 or k % 2 == 0]
    elif sec == 6:
        notes = [(0.5, 1), (1, 3), (1.5, 1), (2.5, 2), (3, 4)]
    elif sec == 7:
        notes = [(0.72, 1), (1.45, 3), (2, 1), (3.2, 4)] if j else [(1.48, 1), (2.48, 3), (3, 2)]
    elif busy:
        notes = [(0.48, 3), (1.48, 2), (2, 1), (2.48, 3), (3.47, 4)]
    else:
        notes = [(1.48, 2), (2, 1), (2.64, 3)] if j else [(0.68, 1), (2, 2), (3.42, 3)]
    for k, index in notes:
        when = at + q * k + rng.uniform(-0.022, 0.022)
        kind = "zheng" if calm or sec == 2 else "lute"
        pluck(when, accord[ch][index], lev * (0.108 if index <= 2 else 0.081), 0.37, kind)
        if busy and index >= 3 and i % 3 != 1:
            pluck(when + 0.022, accord[ch][2] + 12, 0.04 * lev, 0.51, "lute")
    # Pipa sweeps are used as punctuation.
    if sec in (1, 2, 5, 6, 8) and (j + i) % 4 == 1:
        for k, pitch in enumerate(accord[ch][1:]):
            pluck(at + q * 2.95 + 0.023 * k, pitch + 12, lev * 0.061, -0.48, "lute")
    held = sec in (3, 4, 7, 9) or (i + j) % 3 == 1 or (busy and (i % 4 in (1, 2)))
    if held and sec != 10 and (sec != 0 or i > 1):
        strings(at - 0.19, root + 12, q * 3.8, 0.071 * lev, -0.11)
        if not busy:
            strings(at - 0.12, fifth + 12, q * 3.74, 0.047 * lev, 0.15)
        if sec == 4 and 0.48 < u < 0.96:
            strings(at - 0.04, colour + 12, q * 3.51, 0.058 * lev, 0.09)
    if sec == 3 and j and i % 2:
        # Low call from the haulers, answered by bowed strings across the river.
        solo(at + q * 0.76, fifth + 12, q * 0.58, 0.089 * lev, -0.43, "huqin", -1.2)
        solo(at + q * 1.6, root + 12, q * 1.32, 0.114 * lev, -0.43, "huqin", 0.71, False, True)


def lead(at, q, phrase, instrument, sec, i, u, lev, last):
    events = [(k, c) for k, c in enumerate(phrase) if c != "."] + [(16, "_")]
    prev = None
    for (k, c), (k2, after) in pairwise(events):
        if c == "_":
            prev = None
            continue
        n = scale[c]
        su = instrument == "suona"
        reed = instrument in ("suona", "xiao", "huqin", "dizi")
        # Keep continuous register across an octave in a single musical breath.
        if instrument == "huqin" and min(scale[v] for v in phrase if v in scale) >= 69:
            n -= 12
        if instrument == "xiao" and sec == 9 and i < 3:
            n -= 12
        if su and max(scale[v] for v in phrase if v in scale) <= 74:
            n += 12
        onset = k / 2
        if k % 2 and sec in (1, 2, 7):
            onset += 0.075 if sec != 2 else 0.115
        start = at + q * onset + rng.uniform(-0.015, 0.015)
        span = q * (k2 - k) / 2
        volume = lev * rng.uniform(0.91, 1.036) * (1.07 if not k % 4 else 0.943)
        scoop = 0
        if prev and abs(n - prev) <= 4 and span > 0.52 and (i + k) % 3 != 1:
            scoop = (prev - n) * (0.9 if su else 0.75)
        elif (prev is None or k % 8 == 0) and span > 0.62 and (su or i % 2):
            scoop = -1.43
        if reed:
            pan = {"xiao": 0.09, "huqin": -0.21, "dizi": 0.24, "suona": -0.14}[instrument]
            amp = {"xiao": 0.145, "huqin": 0.158, "dizi": 0.133, "suona": 0.105}[instrument]
            turn = (su or instrument == "dizi") and span > 0.48 and (i + k) % 3 == 0
            release = k2 == 16 or after == "_"
            length = min(3.54, span * (0.79 if release else 0.938))
            if su and span < 0.48:
                length = span * 0.77
            solo(start, n, length, volume * amp, pan, instrument, scoop, turn, release)
            if k % 8 == 0 or (k % 4 == 0 and i % 3 == 0):
                pluck(
                    start + 0.012,
                    n - (12 if n > 71 else 0),
                    volume * 0.113,
                    -0.43,
                    "lute" if sec in (5, 6, 8) else "zheng",
                )
            if su and (i % 4 == 1 or u > 0.86):
                # A second player answers slightly lower and farther away.
                solo(start + 0.032, n - 12, length * 0.91, volume * 0.066, 0.39, "huqin", scoop * 0.55)
        else:
            pan = -0.33 if instrument == "lute" else -0.18
            pluck(
                start, n, volume * (0.216 if sec in (5, 6, 8) else 0.249), pan, instrument, scoop, let=span + 0.79
            )
            if k % 8 == 0 and i % 3 == 1:
                pluck(start + 0.053, n + 12, volume * 0.065, 0.27, "zheng")
            if instrument == "lute" and span > 0.85 and (k + i) % 3 == 0:
                for count in range(int(span * 9) - 1):
                    pluck(start + 0.094 * (count + 1), n, volume * 0.069, pan, "lute", let=0.26)
        prev = n


SEQ = [
    # cue, BPM, relative tempo contour, dynamic contour, lead rotation
    (dawn, 55, [0.86, 1, 0.98, 1.06], [0.72, 0.83, 0.91, 0.78], "qin xiao xiao qin zheng xiao qin qin"),
    (spring, 77, [0.94, 1.07, 1.03, 0.95], [0.8, 1, 0.96, 0.86], "zheng dizi dizi lute lute xiao dizi zheng"),
    (inn, 67, [1.04, 0.98, 0.97, 1.02], [0.91, 0.84, 0.88, 0.93], "lute lute xiao zheng huqin huqin zheng xiao"),
    (
        haulers,
        80,
        [0.92, 0.98, 1.05, 1],
        [0.87, 0.94, 1.01, 0.93],
        "huqin lute huqin huqin zheng lute huqin lute",
    ),
    (
        bridge,
        96,
        [0.82, 0.86, 1, 1.18, 1.26],
        [0.83, 0.9, 0.99, 1.12, 1.15],
        "lute huqin huqin lute zheng huqin huqin lute",
    ),
    (shops, 98, [0.94, 1.07, 1, 0.97], [0.88, 1, 0.95, 0.86], "lute dizi dizi zheng lute huqin lute dizi"),
    (road, 93, [0.98, 1, 0.97, 1.04], [0.87, 0.96, 1, 0.91], "lute zheng huqin huqin dizi lute lute dizi"),
    (gate, 80, [0.92, 0.93, 1, 1.11], [0.83, 0.93, 0.95, 1], "huqin huqin lute lute xiao huqin dizi zheng"),
    (
        fair,
        112,
        [0.92, 1, 1.04, 1.10, 1.01],
        [0.93, 1, 1, 0.95, 1.05],
        "dizi lute zheng huqin lute dizi zheng lute",
    ),
    (home, 66, [1.12, 1, 0.96, 0.83], [0.95, 0.84, 0.76, 0.73], "huqin huqin zheng xiao qin qin xiao zheng"),
    (coda, 51, [1, 0.77], [0.81, 0.72], "xiao qin"),
    (bridge_out, 74, [1, 0.95], [0.92, 0.87], "dizi xiao zheng dizi"),
]


def section(index, start, stop, pairs=None, anchor=None):
    material, bpm, pace, loudness, instruments = SEQ[index]
    instruments = instruments.split()
    count = pairs or max(2, round((stop - start) * bpm / 480))
    name = "05 · bridge" if index == 11 else f"{index + 1:02}"
    print(f"{name}  {start:7.3f} – {stop:7.3f}    {count * 2} bars", flush=True)
    intervals = list(spans(start, stop, count, pace))
    # If a cue falls inside this span, place an actual downbeat in the gap.
    # Phrase durations on each side stretch gently to meet it.
    pivot = 0
    if anchor:
        pivot = min(range(1, count), key=lambda n: abs(intervals[n][0] - anchor))
        mid = intervals[pivot][0]
        intervals = [tuple(np.interp([a, b], [start, mid, stop], [start, anchor, stop])) for a, b in intervals]
    for i, ((t, end), row) in enumerate(zip(intervals, variations(material, count))):
        ch, left, right = row.split()
        q = (end - t) / 8
        u = i / (count - 1)
        level = np.interp(u, np.linspace(0, 1, len(loudness)), loudness)
        inst = instruments[i % len(instruments)]
        last = i == count - 1
        if index == 4 and last:
            inst = "huqin"
        if index == 8:
            if i in (0, 1, pivot, pivot + 1, count - 4, count - 3, count - 2):
                inst = "suona"
            if i == pivot - 1:
                left, right = "3.56.8.6", "5.32____"
            if i == pivot:
                left, right, ch = "5.56.85.", "6.53.2.1", "DG"
            if i == pivot + 1:
                left, right, ch = "2.3.5..2", "1..._...", "AD"
            if i == pivot or i == count - 4:
                metal(t + 0.018, 0.053, 0.25, "small")
                metal(t + 0.048, 0.023, -0.34, "cym")
            if i == pivot - 1:
                for m in range(4):
                    wood(t + q * (5.4 + 0.126 * m), 0.051 + m * 0.015, -0.22)
        if index == 4 and u > 0.68 and not last:
            strings(t, accord[ch[0]][1], q * 7, 0.110, -0.13)
            for k in range(13):
                drum(t + q * (4.82 + 0.243 * k), 0.015 + 0.007 * k, 0.28, 132)
        if index == 3 and i in (pivot - 1, pivot, pivot + 1):
            # Subdue the other instruments round the oarsmen's response.
            level *= 0.71
            inst = "qin"
            if i != pivot + 1:
                heave(t + 0.02, 0.053, 1, -0.46, True)
                heave(t + q * 2, 0.069, 5, 0.26)
                heave(t + q * 4, 0.052, 3, 0.36)
        if index == 6 and u > 0.84:
            level *= 0.68
        if index == 5 and u > 0.72:
            level *= 0.72
        if index == 9 and i >= count - 2:
            inst = "xiao" if not last else "qin"
        if index == 10 and last:
            for k, n in enumerate((38, 45, 50, 54, 57, 62, 69)):
                pluck(t + 0.096 * k, n, 0.153 if k < 6 else 0.055, 0.07, "qin")
            return
        for j in range(2):
            at = t + 4 * j * q
            rest = (
                index == 10 and j or (index == 0 and i == 0 and j == 0) or (index == 8 and i == pivot - 1 and j)
            )
            accompaniment(at, q, ch[j], index, i, j, u, level, last, rest)
            if not rest and not (index in (5, 6) and u > 0.8):
                beat_pattern(at, q, index, i, j, u, level, last)
        lead(t, q, left + right, inst, index, i, u, level, last)


def arrange(times):
    global rng
    for k, (s, e) in enumerate(pairwise(times)):
        rng = np.random.default_rng(114000 + k)
        d = e - s
        if k == 0:
            air(s, d, 0.0068)
            caravan(0.19, 7.1, 0.171, 1.28)
            caravan(s + d * 0.27, min(17, d * 0.24), 0.155, 1.24)
            sparrows(s + d * 0.46, -0.63, 2470)
            sparrows(s + d * 0.52, 0.54, 1990)
            s += min(1.85, d * 0.09)
        if k == 1:
            caravan(s + d * 0.4, d * 0.51, 0.126, 0.916)
            sparrows(s + 3, 0.31, 2070)
        if k == 2:
            air(s + d * 0.44, d * 0.59, 0.009, True)
        if k == 3:
            air(s, d, 0.011, True)
            spill(s + d * 0.949, 0.077)  # 倒水，348.9 s
            section(k, s, e - d * 0.056, anchor=s + d * 0.534)
            continue
        if k == 4:
            air(s, d, 0.0126, True)
            tension = s + d * 0.245
            crisis = s + d * 0.632  # shoulder-to-shoulder at the poles, 430.4 s
            section(11, s, tension)
            section(k, tension, crisis)
            metal(crisis + 0.085, 0.108, 0.22, "gong")
            heave(crisis - 1.1, 0.063, 4, -0.23)
            # The vessel remains at the brink. The musical release goes to
            # the bridge deck, not a depicted passage under the arch.
            murmur(crisis, 12, 0.0085)
            section(11, crisis + 0.33, e)
            continue
        if k == 5:
            air(s, d * 0.475, 0.0073, True)
            murmur(s + 0.1, 10, 0.008)
        if k == 6:
            caravan(s + 1, d * 0.46, 0.134, 0.863)
        if k == 7:
            caravan(s + d * 0.27, d * 0.51, 0.126, 1.16)
        if k == 8:
            cue = s + d * 0.434  # after 借过, before the next voice cue at 754.46 s
            murmur(s, 11, 0.0087)
            murmur(cue - 8, 18, 0.011)
            murmur(cue + 21, 11, 0.0082)
            metal(e - 0.41, 0.071, 0.17, "gong")
            section(k, s, e, anchor=cue)
            continue
        if k == 9:
            air(s + d * 0.5, d * 0.64, 0.0065)
            murmur(s + d * 0.63, 13, 0.0055)
            spill(s + d * 0.53, 0.049)
            heave(s + d * 0.718, 0.045, 1, 0.35, True)
            heave(s + d * 0.734, 0.054, 3, -0.36)
            e -= d * 0.039
        if k == 10:
            caravan(s + 0.46, d - 0.46, 0.194, 1.29, returning=True)
            section(k, s, e, pairs=2)
            continue
        section(k, s, e)


def room(a):
    # Early reflections followed by diffuse, high-damped decay.
    for c in range(2):
        t = time(2.9)
        ir = noise(t, 110, 4870) * np.exp(-3.14 * t) * curve((t - 0.013) / 0.056)
        ir *= 0.42 / np.linalg.norm(ir)
        for when, level in [(17, 0.086), (34, 0.059), (52, 0.068), (74, 0.047), (107, 0.039), (131, 0.038)]:
            ir[round((when + rng.uniform(-4.8, 4.8)) * 0.001 * SR)] += level
        a[:, c] += signal.oaconvolve(a[:, c], ir)[: len(a)]
        a[:, c] = signal.sosfilt(signal.butter(2, 41, "highpass", fs=SR, output="sos"), a[:, c])
    a[-3 * SR :] *= curve(np.linspace(1, 0, 3 * SR))[:, None]
    return 0.966 * np.tanh(a * 1.21)


def render(times):
    global tape, rng
    if len(times) != 12 or times[0] != 0 or not np.all(np.isfinite(times)) or np.any(np.diff(times) < 5):
        raise ValueError("Pass 11 increasing chapter starts beginning at zero and an end time in seconds")
    tape = np.zeros((round(times[-1] * SR), 2), dtype="f")
    arrange(times)
    rng = np.random.default_rng(114100)
    sf.write("strings.wav", room(tape), SR, "PCM_24")


if __name__ == "__main__":
    render([float(s) for s in sys.argv[1:]])
