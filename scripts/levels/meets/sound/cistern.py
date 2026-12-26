"""The music and the sounds of the scene in which he meets the Cistern, as one mono mp3.

    python scripts/levels/meets/sound/cistern.py

All of it is made here from water, pipes, horns and a few finished effects of the arena.
Its seconds are those of CISTERN_MEETS in src/levels/meets/rooftops.ts: change both together.
Needs python with numpy, and ffmpeg. The same script gives the same sound.
"""

import os
import subprocess

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
EFFECTS = os.path.normpath(os.path.join(HERE, "../../../arena/sound/effects"))

FIRST, DROPS, HAT = 0.95, (1.6, 2.2), 3.1
BEATS = (4.2, 4.95, 5.55, 6)
HANGS, LIFTS, MIRROR, SEES, WAKES = 6.45, 7.2, 7.85, 8.4, 8.9
FEET = (9.12, 9.45, 9.75, 10.05)
MOON, TOP, STAMPS, ROARS, STAYS, FACE, NAME, FINDS, ENDS = 10.4, 11.15, 12.4, 12.68, 12.9, 13.5, 13.75, 14.1, 15.4
LONG = ENDS + 0.7
N = int(LONG * SR)
rng = np.random.default_rng(1889)


def T(d):
    return np.arange(int(d * SR)) / SR


def curve(d, *points):
    return np.interp(T(d), [p[0] for p in points], [p[1] for p in points])


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


def band(x, low, high, soft=0.25):
    """Keeps what lies between two frequencies, with soft edges."""
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    keep = 1 / (1 + (low / f) ** (2 / soft)) / (1 + (f / high) ** (2 / soft))
    return np.fft.irfft(np.fft.rfft(x) * keep, len(x))


def swept(d, points, wide=1.5):
    """Noise through a filter that moves: `points` are seconds and hertz."""
    x, size, hop = rng.normal(size=int(d * SR) + 4096), 2048, 512
    y, window = np.zeros(len(x)), np.hanning(size)
    f = np.fft.rfftfreq(size, 1 / SR) + 1
    for a in range(0, len(x) - size, hop):
        middle = np.exp(np.interp(a / SR, [p[0] for p in points], np.log([p[1] for p in points])))
        y[a : a + size] += window * np.fft.irfft(np.fft.rfft(x[a : a + size] * window) * np.exp(-((np.log2(f / middle) / wide) ** 2) * 3), size)
    return unit(y[: int(d * SR)])


def tone(f, d=None):
    f = np.full(int(d * SR), float(f)) if d else f
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def saws(f, d=None, voices=5, bright=2200, low=60, loose=0.004):
    """Strings or horns: a few that never quite agree, on one note or a gliding one."""
    f = np.full(int(d * SR), float(f)) if d else f
    y = np.zeros(len(f))
    for k in range(voices):
        shake = 1 + loose * np.sin(2 * np.pi * (4.3 + 0.6 * k) * np.arange(len(f)) / SR + k) + 0.003 * (k - voices / 2)
        y += 2 * ((np.cumsum(f * shake) / SR + rng.uniform()) % 1) - 1
    return unit(band(y, low, bright))


def decays(d, by, attack=0.001):
    t = T(d)
    return np.minimum(1, t / attack) * np.exp(-t / by)


def drum(f, d=0.9, by=0.2):
    return tone(f * (1 + 1.6 * np.exp(-T(d) / 0.028))) * decays(d, by)


def plink(f, d=0.45, by=0.05):
    """A drop into water: the air under it closes, so that its note runs up."""
    t = T(d)
    first = tone(f * (1 + 0.9 * (1 - np.exp(-t / 0.045)))) * decays(d, by, 0.002)
    second = np.roll(tone(f * 1.52 * (1 + 0.5 * (1 - np.exp(-t / 0.03)))) * decays(d, by * 0.7, 0.002), int(0.055 * SR))
    tick = band(rng.normal(size=len(t)), 2500, 9000) * decays(d, 0.003, 0.0003)
    return unit(first + 0.45 * second + 0.10 * tick)


def pipe(f, d, by):
    """An iron pipe that is knocked at."""
    t = T(d)
    return unit(sum(g * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t / (by * k)) for r, g, k in ((1, 1, 1), (2.32, 0.8, 0.7), (4.18, 0.6, 0.45), (6.6, 0.4, 0.3), (9.4, 0.25, 0.2))) * np.minimum(1, t / 0.0008))


def loaded(name, pace=1.0):
    """An effect of the arena, slower and deeper below 1."""
    run = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(EFFECTS, name + ".mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    x = np.frombuffer(run.stdout, np.float32).astype(float)
    return unit(np.interp(np.arange(int(len(x) / pace)) * pace, np.arange(len(x)), x))


out, wet = np.zeros(N), np.zeros(N)


def lay(at, gain, x, room=0.25):
    """Puts a sound at its second, and `room` of it into the tank that everything rings in."""
    a = max(0, int(at * SR))
    x = x[: N - a]
    out[a : a + len(x)] += gain * x
    wet[a : a + len(x)] += gain * room * x


def fit(at, gain, x, *points, room=0.25):
    """The same with an envelope in seconds of the scene."""
    lay(at, gain, x * np.interp(at + np.arange(len(x)) / SR, [p[0] for p in points], [p[1] for p in points]), room)


# ---------- A roof at night, and one drop ----------

fit(0, 0.10, swept(HANGS, ((0, 380), (2, 620), (4, 420), (7, 900)), 1.2), (0, 0.4), (1, 1), (4.4, 0.7), (6.3, 1), (HANGS, 0))
for f, g in ((36.7, 0.8), (73.4, 1), (110, 0.35)):
    fit(0.4, 0.16 * g, np.tanh(1.8 * tone(f, HANGS - 0.4)), (0.4, 0), (2, 0.6), (4.4, 0.8), (6.35, 1.2), (HANGS - 0.01, 0))
lay(FIRST, 0.42, plink(880), 0.9)
# Its two lids: iron that nobody has moved for years, and then nothing.
lay(FIRST + 0.08, 0.10, loaded("boss-creak-1", 1.6)[: int(0.3 * SR)] * np.hanning(int(0.3 * SR)), 0.5)
lay(FIRST + 0.38, 0.22, pipe(116.5, 0.9, 0.16), 0.8)
# The drops into the puddle are the beat of a heart, before anyone knows whose.
for k, at in enumerate(DROPS):
    lay(at, 0.62, plink((784, 698.5)[k], 0.6, 0.06), 0.9)
    lay(at, 0.30 + 0.08 * k, drum(46, 0.6, 0.11), 0.3)
    lay(at + 0.19, 0.18 + 0.05 * k, drum(40, 0.5, 0.09), 0.3)
# On the brim of his hat: felt, not water. Then more of them, and the pipes of all the roofs knock back.
lay(HAT, 0.95, band(rng.normal(size=int(0.2 * SR)), 180, 1300) * decays(0.2, 0.022), 0.3)
lay(HAT, 0.6, drum(120, 0.2, 0.035), 0.2)
for k in range(26):
    u = k / 25
    lay(HAT + 0.18 + 0.9 * u**0.75, 0.10 + 0.14 * u, plink(rng.uniform(600, 1500), 0.3, 0.035), 0.8)
for at, f, g in ((3.42, 196, 0.12), (3.52, 185, 0.10), (3.76, 147, 0.17), (3.85, 139, 0.14), (4.02, 110, 0.22)):
    lay(at, g, pipe(f, 1.4, 0.35), 0.8)

# ---------- The heart of the roof ----------

for k, at in enumerate(BEATS):
    g = (0.62, 0.72, 0.82, 0.95)[k]
    lay(at, g, drum(44, 0.9, 0.17), 0.35)
    lay(at, 0.35 * g, band(np.tanh(3 * drum(88, 0.4, 0.07)), 90, 700), 0.4)
    lay(at + 0.17, 0.6 * g, drum(38, 0.7, 0.12), 0.3)
    lay(at, 0.20 * g, pipe((73.4, 77.8, 82.4, 87.3)[k], 1.6, 0.5), 0.9)
    lay(at, 0.25, plink(520, 0.5, 0.06), 0.8)
# All its water runs one way, and the strings climb with it.
fit(4.1, 0.26, swept(HANGS - 4.1, ((0, 700), (1.1, 1300), (2.3, 3400)), 1.1), (4.1, 0), (4.9, 0.45), (6.35, 1), (HANGS - 0.01, 0))
d = HANGS - 3.7
u = T(d) / d
for r, g in ((1, 1), (1.4983, 0.6), (2.12, 0.8), (3.0, 0.4)):
    fit(3.7, 0.17 * g, saws(146.8 * r * 2 ** (1.0 * u**2.2), bright=3200, low=130), (3.7, 0), (4.7, 0.3), (6, 0.9), (HANGS - 0.012, 1.1), (HANGS - 0.004, 0), room=0.3)

# ---------- It hangs. It goes up again ----------

fit(HANGS + 0.05, 0.075, tone(2349, 1.3) + 0.5 * tone(2356, 1.3) + 0.25 * tone(4699, 1.3), (HANGS + 0.05, 0), (HANGS + 0.5, 0.7), (LIFTS, 1), (LIFTS + 0.3, 0), room=0.6)
lay(HANGS + 0.45, 0.10, drum(40, 0.6, 0.1), 0.2)
for k in range(34):
    # The same drops played backwards, faster and higher.
    u = k / 33
    x = plink(500 * 2 ** (1.9 * u), 0.26, 0.05)[::-1]
    lay(LIFTS - 0.02 + (MIRROR - LIFTS - 0.12) * u**0.7, 0.12 + 0.22 * u, x, 0.7)
fit(LIFTS, 0.22, swept(MIRROR - LIFTS, ((0, 400), (0.6, 4200)), 1.0), (LIFTS, 0), (MIRROR - 0.02, 1), (MIRROR, 0), room=0.4)
# In the water it gets up without a sound of the world: a chord from below the surface, played towards its beginning.
d = WAKES - MIRROR
for f, g in ((73.4, 1), (110, 0.8), (155.6, 0.9), (220, 0.6), (311.1, 0.5)):
    x = band(saws(f * 2 ** (np.linspace(-0.16, 0, int(d * SR))), voices=6, bright=700), 50, 620)
    fit(MIRROR, 0.34 * g, unit(x), (MIRROR, 0.45), (MIRROR + 0.1, 0.3), (WAKES - 0.12, 1), (WAKES - 0.06, 0), room=0.5)
lay(MIRROR, 0.4, drum(36.7, 1, 0.25), 0.5)
lay(SEES, 0.16, pipe(1174.7, 0.8, 0.12), 0.9)

# ---------- Out of the roof ----------

groan = curve(1.3, (0, 52), (0.4, 61), (0.8, 49), (1.3, 78))
fit(WAKES, 0.42, unit(band(np.tanh(4 * saws(groan, voices=3, bright=900, loose=0.03)), 45, 1500)), (WAKES, 0), (WAKES + 0.05, 1), (FEET[3], 0.7), (MOON + 0.1, 0), room=0.5)
fit(WAKES, 0.16, loaded("boss-creak-1", 0.55), (WAKES, 1), (MOON, 0.7), (MOON + 0.4, 0), room=0.4)
stone, land = loaded("stone-1", 0.7), loaded("boss-land", 0.95)
for k, at in enumerate(FEET):
    g = (0.8, 0.85, 0.92, 1.0)[k]
    lay(at, 0.95 * g, drum((49, 46, 43, 38)[k], 1.0, 0.2), 0.4)
    lay(at, 0.42 * g, stone, 0.35)
    lay(at, 0.30 * g, land, 0.25)
    lay(at, 0.42 * g, band(rng.normal(size=int(0.4 * SR)), 250, 5200) * decays(0.4, 0.045) * 0.35, 0.4)
    # Horns stamp with it, a step higher each time.
    for r in (1, 1.5, 2, 2.4):
        lay(at, 0.15 * g, saws((73.4, 77.8, 87.3, 98)[k] * r, 0.26, 4, 2600) * decays(0.26, 0.12, 0.006), 0.5)
    for _ in range(9):
        lay(at + rng.uniform(0.08, 0.5), rng.uniform(0.03, 0.10), pipe(rng.uniform(500, 1900), 0.12, 0.02), 0.4)

# ---------- Before the moon ----------

d = STAMPS - MOON
u = np.minimum(1, T(d) / (TOP - MOON))
for f, g in ((36.7, 1), (73.4, 1), (110, 0.8), (146.8, 1), (174.6, 0.9), (220, 0.8), (293.7, 0.7), (349.2, 0.45)):
    x = saws(f * 2 ** (np.round(u * 2.99 - 0.5).clip(0, 2) * np.array(1.0) / 12), voices=6, bright=900 + 1900 * (f > 100), low=32)
    fit(MOON, 0.30 * g, x, (MOON, 0.9), (MOON + 0.3, 0.85), (TOP, 1.05), (TOP + 0.55, 0.8), (STAMPS - 0.14, 0.25), (STAMPS - 0.03, 0), room=0.45)
for at, g in ((MOON, 0.8), (MOON + 0.24, 0.4), (MOON + 0.45, 0.5), (MOON + 0.6, 0.6), (TOP, 0.95), (TOP + 0.62, 0.35)):
    lay(at, g, drum(55, 0.8, 0.16), 0.4)
fit(MOON, 0.24, swept(d, ((0, 700), (1.0, 1500), (1.7, 2400)), 1.6), (MOON, 0.3), (TOP, 0.9), (STAMPS - 0.05, 0.2), (STAMPS - 0.02, 0), room=0.3)
# Its lids fly open, and the chord stands.
lay(TOP - 0.03, 0.42, pipe(174.6, 1.6, 0.4), 0.7)
lay(TOP - 0.03, 0.30, pipe(261, 1.2, 0.25), 0.7)
# It falls forward: a breath of nothing, and both feet.
fit(STAMPS - 0.3, 0.25, swept(0.3, ((0, 2200), (0.3, 300)), 0.9), (STAMPS - 0.3, 0), (STAMPS - 0.05, 1), (STAMPS - 0.005, 0), room=0.1)
lay(STAMPS, 1.25, drum(36, 1.6, 0.32), 0.45)
lay(STAMPS, 0.62, loaded("collapse-burst", 0.8), 0.3)
lay(STAMPS, 0.50, land, 0.3)
lay(STAMPS, 0.55, stone, 0.3)
fit(STAMPS, 0.55, swept(1.3, ((0, 5200), (0.2, 2600), (1.3, 700)), 1.7), (STAMPS, 1), (STAMPS + 0.15, 0.6), (STAMPS + 1.2, 0), room=0.4)

# ---------- Its voice ----------

d = FACE - ROARS + 0.12
f = curve(d, (0, 48), (0.09, 92), (0.4, 84), (0.8, 58), (d, 44)) * (1 + 0.035 * np.sin(2 * np.pi * 27 * T(d)))
throat = np.tanh(5 * saws(f, voices=4, bright=5200, low=35, loose=0.02))
vowel = band(throat, 60, 420) + 1.2 * band(throat, 520, 950) + 0.6 * band(throat, 1900, 2900)
fit(ROARS, 0.75, unit(vowel) * (0.75 + 0.25 * np.sign(tone(31, d))), (ROARS, 0), (ROARS + 0.05, 1), (FACE - 0.25, 0.85), (FACE + 0.08, 0), room=0.6)
fit(ROARS, 0.40, swept(d, ((0, 900), (0.15, 3600), (d, 2200)), 1.5), (ROARS, 0), (ROARS + 0.06, 1), (FACE - 0.05, 0.6), (FACE + 0.1, 0), room=0.35)
for r in (1, 1.0595, 1.4142, 2.1):
    fit(ROARS, 0.16, saws(293.7 * r, d, 4, 4200), (ROARS, 0), (ROARS + 0.05, 1), (FACE - 0.1, 0.7), (FACE, 0), room=0.4)

# The wave goes over him, and he is still there.
fit(STAYS, 0.42, swept(0.6, ((0, 1500), (0.12, 3000), (0.6, 500)), 1.5), (STAYS, 0.4), (STAYS + 0.1, 1), (STAYS + 0.6, 0), room=0.2)

# ---------- It bends down to him, and its name fills up ----------

lay(FACE, 0.55, pipe(138.6, 1.6, 0.4), 0.8)
lay(FACE, 0.60, drum(44, 0.9, 0.18), 0.4)
d = LONG - FACE
for f, g in ((36.7, 1), (73.4, 1), (110, 0.6), (155.6, 0.45), (174.6, 0.5)):
    fit(FACE, 0.20 * g, saws(f, d, 5, 1100, 32), (FACE, 0), (NAME, 0.4), (FINDS, 1), (14.8, 0.7), (ENDS, 0.35), (LONG - 0.05, 0), room=0.4)
for k in range(24):
    # Water runs into the letters.
    u = k / 23
    lay(NAME + 0.05 + 0.55 * u, 0.14 + 0.10 * u, plink(260 * 2 ** (1.3 * u) * rng.uniform(0.94, 1.06), 0.2, 0.03), 0.5)
# It has found him.
lay(FINDS, 0.75, drum(49, 1, 0.22), 0.4)
for f in (146.8, 220, 293.7, 349.2):
    lay(FINDS, 0.13, saws(f, 0.9, 5, 3000) * decays(0.9, 0.3, 0.006), 0.6)
for k, at in enumerate((FINDS + 0.45, FINDS + 0.9)):
    lay(at, 0.45, drum(44, 0.7, 0.14), 0.3)
    lay(at + 0.15, 0.27, drum(38, 0.6, 0.1), 0.3)
lay(ENDS - 0.06, 0.4, plink(587.3, 0.6, 0.08), 0.9)

# Everything rings in the same iron tank; nothing does where the drops hang.
t = T(2.2)
walls = band(rng.normal(size=len(t)) * np.exp(-t / 0.42), 140, 3800)
size = 1 << int(np.ceil(np.log2(N + len(walls))))
echo = np.fft.irfft(np.fft.rfft(wet, size) * np.fft.rfft(walls, size), size)[:N]
echo *= 0.34 * np.sqrt(np.mean(wet**2)) / np.sqrt(np.mean(echo**2))
hush = np.interp(np.arange(N) / SR, (0, HANGS - 0.005, HANGS + 0.10, LIFTS, WAKES - 0.1, WAKES - 0.03, WAKES, STAMPS - 0.12, STAMPS - 0.02, STAMPS, LONG), (1, 1, 0.12, 0.5, 1, 0.1, 1, 0.8, 0.15, 1, 1))
full = band(out + echo * hush, 30, 13000)
full = np.tanh(1.35 * full)
full *= np.interp(np.arange(N) / SR, (0, 0.05, LONG - 0.4, LONG - 0.01), (0, 1, 1, 0))
full = unit(full) * 0.6

made = os.path.join(EFFECTS, "meet-cistern.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-b:a", "160k", made], input=full.astype(np.float32).tobytes(), check=True)
print(made)
