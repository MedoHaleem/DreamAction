"""Procedural mono soundtrack for the second-stage Stoker cutscene ("The Uncoupled Engine").

    python scripts/levels/meets/sound/stoker-second.py

Reads exact beat seconds from `UNCOUPLED` in `src/levels/meets/train.ts` and writes
`scripts/arena/sound/effects/meet-stoker-second.mp3`. Needs python with numpy and ffmpeg.
"""

import os
import re
import subprocess

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "../../../.."))
EFFECTS = os.path.join(ROOT, "scripts/arena/sound/effects")

with open(os.path.join(ROOT, "src/levels/meets/train.ts"), encoding="utf-8") as file:
    table = file.read().split("UNCOUPLED = {")[1].split("} as const")[0]
S = {name: float(val) for name, val in re.findall(r"(\w+):\s*([\d.]+)", table)}

TREMOR = S["tremor"]
SPLIT = S["split"]
CRACKS = S["cracks"]
BURSTS = S["bursts"]
WINGS = S["wings"]
LOCKS = S["locks"]
HIM = S["him"]
CORE = S["core"]
ORBS = S["orbs"]
IGNITE = S["ignite"]
WHEELS = S["wheels"]
SLAMS = S["slams"]
WEAPONS = S["weapons"]
HALBERD = S["halberd"]
FLAIL = S["flail"]
ROARS = S["roars"]
BLASTS = S["blasts"]
NAMES = S["names"]
AIMS = S["aims"]
ENDS = S["ends"]

LONG = ENDS + 0.85
N = int(LONG * SR)
rng = np.random.default_rng(2026)
out = np.zeros(N)


def T(d):
    return np.arange(max(1, int(d * SR))) / SR


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


def fall(d, tau, attack=0.0008):
    t = T(d)
    return np.minimum(1, t / attack) * np.exp(-t / tau) * np.minimum(1, (d - t) / 0.02)


def band(x, low, high, steep=4):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(x) / (1 + (low / f) ** steep) / (1 + (f / high) ** steep), len(x))


def noise(d, low, high):
    return unit(band(rng.normal(size=max(1, int(d * SR))), low, high))


def swept(d, points, wide=1.2):
    n = max(1, int(d * SR))
    x, size, hop = rng.normal(size=n + 4096), 2048, 512
    y, window, f = np.zeros(len(x)), np.hanning(size), np.fft.rfftfreq(size, 1 / SR) + 1
    for a in range(0, len(x) - size, hop):
        middle = np.exp(np.interp(a / SR, [p[0] for p in points], np.log([p[1] for p in points])))
        y[a : a + size] += window * np.fft.irfft(np.fft.rfft(x[a : a + size] * window) * np.exp(-3 * (np.log2(f / middle) / wide) ** 2), size)
    return unit(y[:n])


def tone(f):
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def saw(f, top=16):
    turn = 2 * np.pi * np.cumsum(f) / SR
    return sum(np.sin(turn * k + k * k) / k for k in range(1, top + 1))


def iron(d, f, tau, seed):
    own, y = np.random.default_rng(seed), np.zeros(max(1, int(d * SR)))
    t = T(d)
    for k, ratio in enumerate((1, 1.58, 2.34, 2.91, 3.88, 5.21, 6.84, 8.42)):
        if f * ratio < 12000:
            y += np.sin(2 * np.pi * f * ratio * own.uniform(0.985, 1.015) * t + own.uniform(0, 6)) * np.exp(-t / (tau / (1 + 0.42 * k))) / (1 + 0.24 * k)
    return unit(y * fall(d, 99))


def thud(d, high, low, tau):
    t = T(d)
    x = tone(low + (high - low) * np.exp(-t / 0.042)) * fall(d, tau, 0.0018)
    return unit(x + 0.38 * band(np.tanh(5 * x), 140, 950) + 0.32 * noise(d, 75, 950) * fall(d, tau / 3.8))


def effect(name, pace=1.0):
    path = os.path.join(EFFECTS, name + ".mp3")
    if not os.path.exists(path):
        return np.zeros(int(0.5 * SR))
    run = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    x = np.frombuffer(run.stdout, np.float32).astype(float)
    return unit(np.interp(np.arange(0, len(x) - 1, pace), np.arange(len(x)), x))


def lay(at, x, gain=1.0, *points):
    a = int(at * SR)
    if a < 0:
        a, x = 0, x[-a:]
    x = x[: max(0, N - a)]
    if len(x) == 0:
        return
    if points:
        x = x * np.interp(a / SR + np.arange(len(x)) / SR, [p[0] for p in points], [p[1] for p in points])
    out[a : a + len(x)] += gain * x


# ---------- Runaway locomotive pulse & continuous furnace rumble ----------
pace = lambda t: float(np.interp(t, (0, SPLIT, BURSTS, HIM, CORE, WHEELS, SLAMS, WEAPONS, ROARS, ENDS), (0.38, 0.33, 0.27, 0.32, 0.44, 0.24, 0.29, 0.31, 0.25, 0.30)))
loud = lambda t: float(np.interp(t, (0, SPLIT, BURSTS, WINGS, HIM, CORE, IGNITE, WHEELS, SLAMS, WEAPONS, ROARS, BLASTS, ENDS), (0.45, 0.72, 1.0, 0.85, 0.65, 0.32, 0.75, 0.95, 1.0, 0.8, 0.5, 1.0, 0.55)))
knock = unit(0.82 * iron(0.18, 240, 0.032, 11) + thud(0.18, 145, 58, 0.045))
at = 0.08
while at < LONG - 0.35:
    if not (BLASTS - 0.32 < at < BLASTS + 0.08):
        lay(at, knock, 0.32 * loud(at))
        lay(at + pace(at) * 0.28, knock, 0.22 * loud(at))
        # Urgent low brass/cello ostinato in D Phrygian (D - Eb - A - G#)
        if WINGS < at < CORE or WHEELS < at < ROARS - 0.15:
            step = int(at * 3.1) % 4
            semi = (0, 1, 7, 6)[step]
            f = 73.4 * (2 ** (semi / 12))
            d = pace(at) * 0.85
            lay(at, band(saw(np.full(int(d * SR), f)) + 0.7 * saw(np.full(int(d * SR), f * 1.498)), 65, 1750) * fall(d, 0.12, 0.008), 0.20 * loud(at))
    at += pace(at)

lay(0, noise(LONG, 36, 190), 0.16, (0, 0.7), (BURSTS, 1.4), (CORE, 0.55), (SLAMS, 1.3), (BLASTS, 1.5), (ENDS, 0.8), (LONG, 0))

# ---------- 0.0-2.95s: Boiler shell straining, splitting vertically, and blowing open ----------
lay(TREMOR, thud(1.1, 110, 34, 0.28), 0.7)
lay(TREMOR, swept(SPLIT - TREMOR + 0.2, ((0, 240), (SPLIT - TREMOR, 1400)), 0.9), 0.28, (TREMOR, 0), (SPLIT, 1), (SPLIT + 0.15, 0))

# Rivets popping and iron seam tearing apart
for k, when in enumerate((SPLIT + 0.06, CRACKS, CRACKS + 0.22, CRACKS + 0.40)):
    lay(when, iron(0.65, 420 + 95 * k, 0.16, 20 + k) + 0.6 * noise(0.65, 1200, 7200) * fall(0.65, 0.014), 0.45 + 0.06 * k)
    lay(when, thud(0.45, 165, 52, 0.08), 0.42)

d = BURSTS - SPLIT
groan = band(saw(np.interp(T(d), (0, d), (58, 134)) * (1 + 0.06 * np.sin(2 * np.pi * 27 * T(d))), 38), 140, 2600)
lay(SPLIT, unit(groan), 0.36, (SPLIT, 0.2), (BURSTS - 0.04, 1.0), (BURSTS, 0))

# Boiler blowout explosion at BURSTS
lay(BURSTS, noise(0.16, 650, 9500) * fall(0.16, 0.028), 0.95)
lay(BURSTS, thud(1.9, 175, 28, 0.55), 1.2)
lay(BURSTS, swept(1.9, ((0, 3200), (0.28, 1100), (1.9, 260)), 2.0), 0.85, (BURSTS, 1), (WINGS, 0.55), (HIM, 0))
lay(BURSTS, effect("collapse-burst", 0.78), 0.48)
for f, g in ((73.4, 1.0), (110, 0.8), (146.8, 0.95), (155.6, 0.75), (220, 0.65), (311.1, 0.55)):
    lay(BURSTS, band(saw(np.full(int(1.4 * SR), f * rng.uniform(0.997, 1.003)), 18), 80, 3200) * fall(1.4, 0.55, 0.012), 0.15 * g)

# ---------- 2.95-5.55s: Boiler-drum wings locking open & Banisher in golden updraft ----------
lay(WINGS, swept(LOCKS - WINGS + 0.25, ((0, 380), (0.55, 1950), (0.85, 620)), 1.0), 0.46)
lay(LOCKS, iron(1.3, 128, 0.42, 41), 0.85)
lay(LOCKS, thud(0.95, 140, 38, 0.22), 0.85)
lay(LOCKS + 0.08, swept(0.9, ((0, 2800), (0.9, 950)), 1.3), 0.38, (LOCKS, 0), (LOCKS + 0.1, 1), (HIM + 0.3, 0))

d = CORE - HIM
lay(HIM, swept(d + 0.3, ((0, 620), (d * 0.5, 1650), (d, 820)), 1.4), 0.42, (HIM, 0.2), (HIM + 0.25, 1), (CORE, 0.7), (CORE + 0.25, 0))
for f, g in ((146.8, 0.7), (220, 0.6), (293.7, 0.65), (311.1, 0.5)):
    lay(HIM, band(saw(np.full(int((d + 0.2) * SR), f), 14), 100, 2200), 0.10 * g, (HIM, 0), (HIM + 0.35, 1), (CORE, 0.2), (CORE + 0.15, 0))

# ---------- 5.55-7.15s: Macro on amber core & twin brass governor orbs spinning awake ----------
d = WHEELS - CORE
spin_f = np.interp(T(d), (0, ORBS - CORE, IGNITE - CORE, d), (210, 480, 740, 880))
lay(CORE, unit(tone(spin_f) + 0.45 * tone(spin_f * 1.498) + 0.3 * tone(spin_f * 2.0)), 0.24, (CORE, 0), (ORBS, 0.85), (IGNITE, 1.15), (WHEELS - 0.04, 0.9), (WHEELS, 0))
lay(ORBS, iron(0.65, 784, 0.22, 51), 0.36)
lay(ORBS + 0.14, iron(0.65, 880, 0.22, 52), 0.36)
lay(IGNITE, thud(0.85, 130, 42, 0.24) + 0.55 * noise(0.85, 1100, 6200) * fall(0.85, 0.09), 0.75)

# ---------- 7.15-8.60s: Driving-wheel legs spinning & slamming onto tender steel ----------
d = SLAMS - WHEELS + 0.12
lay(WHEELS, swept(d, ((0, 260), (d * 0.7, 1900), (d, 2600)), 0.9), 0.42, (WHEELS, 0.2), (SLAMS, 1), (SLAMS + 0.1, 0))
for k in range(5):
    lay(WHEELS + k * 0.11, iron(0.16, 360 + 45 * k, 0.04, 60 + k), 0.26)
lay(SLAMS, thud(1.35, 160, 29, 0.35), 1.15)
lay(SLAMS, iron(1.1, 112, 0.36, 68) + 0.5 * noise(1.1, 400, 3200) * fall(1.1, 0.05), 0.55)

# ---------- 8.60-10.30s: Clinker-hook halberd whip & coupling-head flail chain drop ----------
lay(WEAPONS, iron(0.65, 293.7, 0.2, 72), 0.3)
lay(HALBERD - 0.16, swept(0.32, ((0, 520), (0.2, 2400), (0.32, 900)), 0.8), 0.48)
lay(HALBERD, iron(0.95, 587.3, 0.32, 74), 0.65)
lay(HALBERD, thud(0.55, 140, 48, 0.12), 0.65)
# Six heavy chain links rattling into place, then flail thud
for k in range(6):
    lay(FLAIL - 0.18 + k * 0.042, iron(0.24, 640 + (k % 3) * 145, 0.06, 80 + k), 0.26 + 0.03 * k)
lay(FLAIL + 0.08, thud(0.75, 130, 40, 0.16) + 0.45 * iron(0.75, 196, 0.22, 89), 0.65)

# ---------- 10.30-14.80s: Overpressure locomotive whistle-roar + forged iron title card ----------
d = BLASTS - ROARS
lay(ROARS, swept(d, ((0, 280), (d, 4400)), 1.1), 0.58, (ROARS, 0), (BLASTS - 0.04, 1.0), (BLASTS - 0.01, 0))

# Massive steam-whistle + furnace overpressure roar at BLASTS
lay(BLASTS, iron(1.5, 196, 0.45, 92) + noise(1.5, 800, 9500) * fall(1.5, 0.04), 0.68)
lay(BLASTS, thud(1.9, 185, 30, 0.52), 1.2)
rd = 1.65
slide = 1 - 0.08 * np.exp(-T(rd) / 0.06) - 0.18 * np.clip((T(rd) - (rd - 0.65)) / 0.65, 0, 1) ** 1.4
shiver = 1 + 0.008 * np.sin(2 * np.pi * 8.5 * T(rd))
whistle = sum(g * (tone(f * slide * shiver) + 0.4 * tone(2 * f * slide * shiver)) for f, g in ((293.7, 0.9), (311.1, 0.85), (440, 1.0), (587.3, 0.75), (622.3, 0.55)))
throat = saw(np.interp(T(rd), (0, 0.14, 0.65, rd), (62, 108, 92, 46)) * (1 + 0.09 * np.sin(2 * np.pi * 34 * T(rd))), 42)
lay(BLASTS, unit(0.55 * unit(whistle) + 0.65 * unit(band(np.tanh(1.7 * throat), 85, 2400))), 0.68, (BLASTS, 0), (BLASTS + 0.05, 1), (BLASTS + 0.85, 0.82), (BLASTS + rd, 0))
lay(BLASTS, swept(1.6, ((0, 3400), (0.35, 1200), (1.6, 280)), 2.0), 0.62, (BLASTS, 0.8), (BLASTS + 0.1, 1), (BLASTS + 1.5, 0))

# Forged iron title anvil strike at NAMES + heroic brass swell into combat
lay(NAMES, iron(2.1, 293.7, 0.68, 101), 0.55)
lay(NAMES, thud(1.3, 165, 36.7, 0.36), 0.72)
for f, g in ((36.7, 0.85), (73.4, 1.0), (110, 0.85), (146.8, 1.0), (155.6, 0.75), (220, 0.85), (293.7, 0.72), (440, 0.48)):
    d = LONG - NAMES
    lay(NAMES, band(saw(np.full(int(d * SR), f * rng.uniform(0.997, 1.003)), 22), 55, 3200) * np.minimum(1, T(d) / 0.012), 0.16 * g, (NAMES, 1), (NAMES + 0.6, 0.78), (ENDS - 0.35, 0.48), (LONG - 0.06, 0))
# Banisher snaps weapon up to meet it
lay(AIMS, iron(0.55, 1568, 0.15, 112), 0.16)

# ---------- Shared room & master ----------
room = np.random.default_rng(7).normal(size=int(1.0 * SR)) * np.exp(-T(1.0) / 0.21)
wet = np.fft.irfft(np.fft.rfft(out, 2 * N) * np.fft.rfft(unit(band(room, 180, 3800)), 2 * N), 2 * N)[:N]
dry = band(out, 28, 15000)
x = dry + 0.16 * wet * np.abs(dry).max() / (np.abs(wet).max() + 1e-9)
x = np.tanh(1.15 * x / (np.quantile(np.abs(x), 0.999) + 1e-9))
x *= np.minimum(1, np.minimum(np.arange(N) / (0.02 * SR), np.arange(N)[::-1] / (0.25 * SR)))

target = os.path.join(EFFECTS, "meet-stoker-second.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "160k", target], input=(0.76 * x / (np.abs(x).max() + 1e-9)).astype(np.float32).tobytes(), check=True)
print(target)
