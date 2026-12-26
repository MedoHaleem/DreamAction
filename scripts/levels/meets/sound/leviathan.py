"""The music and the sounds of the scene in which he meets the Leviathan, as one mono mp3.

    python scripts/levels/meets/sound/leviathan.py

All of it is made here from water, strings, horns and a few finished effects of the arena.
Its seconds are those of RIVER in src/levels/meets/bridge.ts: change both together.
Needs python with numpy, and ffmpeg. The same script gives the same sound.
"""

import os
import subprocess

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
EFFECTS = os.path.normpath(os.path.join(HERE, "../../../arena/sound/effects"))

HUSH, LAMPS, EBB, FACE, BELOW, OPENS, BREATH = 0.75, 1.4, 2.75, 4.4, 5.75, 6.5, 7.7
OUT, DUCKS, WAKES = (1.6, 1.88, 2.14, 2.36), 5.25, 7.62
WAVE, STRIKES, COILS, HEAD, BREAKS = 9.3, 9.72, (9.95, 10.22, 10.48), 10.8, 10.88
WHOLE, FLASH, DIMS, EYES, GASPS, ROARS = 11.7, 11.95, 12.95, 13.05, 13.4, 13.76
NAME, YIELDS, STANDS, ENDS = 14.2, 14.95, 15.45, 15.8
LONG = ENDS + 0.7
N = int(LONG * SR)
rng = np.random.default_rng(1888)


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


def song(d, *points, rough=1.6, bright=1500):
    """The voice of something very long under water: a deep note that slides, with its hollow overtones."""
    f = np.exp(np.interp(T(d), [p[0] for p in points], np.log([p[1] for p in points])))
    f = f * (1 + 0.012 * np.sin(2 * np.pi * 5.1 * T(d)))
    y = sum(g * tone(f * r) for r, g in ((1, 1), (2, 0.55), (3, 0.5), (5, 0.28), (7, 0.16)))
    return unit(band(np.tanh(rough * y), 30, bright))


def glass(f, d=0.5, by=0.09):
    """The glass of a lamp that cools too fast."""
    t = T(d)
    return unit(sum(g * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (by * k)) for r, g, k in ((1, 1, 1), (2.32, 0.5, 0.6), (4.25, 0.3, 0.4))) * np.minimum(1, t / 0.0006))


def splash(d, by, low=350, high=9000):
    """Much water at once: it bursts, and then falls back in pieces."""
    n = int(d * SR)
    rain = np.repeat(rng.uniform(0.15, 1, n // 700 + 1) ** 2, 700)[:n]
    return unit(band(rng.normal(size=n), low, high, 0.6) * (0.65 * decays(d, by, 0.004) + 0.5 * decays(d, by * 2.4, 0.09) * rain))


def loaded(name, pace=1.0):
    """An effect of the arena, slower and deeper below 1."""
    run = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(EFFECTS, name + ".mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    x = np.frombuffer(run.stdout, np.float32).astype(float)
    return unit(np.interp(np.arange(int(len(x) / pace)) * pace, np.arange(len(x)), x))


out, wet = np.zeros(N), np.zeros(N)


def lay(at, gain, x, room=0.25):
    """Puts a sound at its second, and `room` of it into the night over the river."""
    a = max(0, int(at * SR))
    x = x[: N - a]
    out[a : a + len(x)] += gain * x
    wet[a : a + len(x)] += gain * room * x


def fit(at, gain, x, *points, room=0.25):
    """The same with an envelope in seconds of the scene."""
    lay(at, gain, x * np.interp(at + np.arange(len(x)) / SR, [p[0] for p in points], [p[1] for p in points]), room)


# ---------- The storm lies down ----------

fit(0, 0.34, swept(1.6, ((0, 900), (0.4, 520), (1.5, 170)), 1.7), (0, 0.8), (0.12, 1), (HUSH - 0.1, 0.25), (HUSH + 0.15, 0.05), (1.5, 0))
fit(0, 0.14, band(rng.normal(size=int(0.9 * SR)), 2600, 9000), (0, 0.8), (0.4, 0.5), (HUSH - 0.02, 0.06), (HUSH, 0))
# What is left is a note so low that one feels it first.
for f, g in ((36.7, 1), (55, 0.5), (73.4, 0.6)):
    fit(0.3, 0.17 * g, np.tanh(1.6 * tone(f, BREATH - 0.3)), (0.3, 0), (1.4, 0.5), (2.75, 0.9), (4.2, 0.6), (5.2, 0.35), (BELOW, 0.5), (OPENS, 1), (BREATH - 0.1, 0.9), (BREATH, 0))
# Lamp after lamp: a breath, the glass, and a bowed note that goes a step down with each.
for k, at in enumerate((*OUT, DUCKS)):
    f = (587.3, 523.3, 466.2, 440, 293.7)[k]
    near = 0.7 + 0.12 * k
    lay(at, 0.26 * near, band(rng.normal(size=int(0.3 * SR)), 300, 2400) * decays(0.3, 0.05, 0.006) * 0.5, 0.5)
    lay(at, 0.20 * near, glass(f * 4), 0.9)
    lay(at, 0.52 * near, drum(49 - 2 * k, 0.8, 0.13), 0.5)
    d = 1.1 if k < 4 else 0.8
    lay(at, 0.17 * near, saws(f / 2, d, 4, 1500) * decays(d, 0.34, 0.03), 0.8)

# The one beside him does not go out: it only ducks, crackles, and wakes again.
for at in (DUCKS - 0.36, DUCKS - 0.27, DUCKS - 0.17, DUCKS - 0.08, WAKES, WAKES + 0.09, WAKES + 0.17, WAKES + 0.28):
    lay(at, 0.16, band(rng.normal(size=int(0.05 * SR)), 900, 6000) * decays(0.05, 0.01, 0.0006) * 0.5, 0.5)

# ---------- The river goes ----------

d = FACE - EBB + 0.25
fit(EBB, 0.50, swept(d, ((0, 1900), (0.5, 1200), (d, 220)), 1.5), (EBB, 0.2), (EBB + 0.35, 1), (3.7, 0.7), (FACE, 0.12), (FACE + 0.2, 0))
u = T(d) / d
for r, g in ((1, 1), (1.189, 0.8), (1.4983, 0.8), (2.0, 0.6)):
    fit(EBB, 0.17 * g, saws(293.7 * r * 2 ** (-1.0 * u**1.3), voices=5, bright=2100, low=80), (EBB, 0), (EBB + 0.25, 0.9), (3.9, 0.7), (FACE, 0), room=0.5)
# Pebbles run after it, and the boats sit down on their keels.
for at in np.sort(rng.uniform(EBB + 0.2, FACE + 0.1, 130)):
    lay(at, rng.uniform(0.02, 0.09), band(rng.normal(size=int(0.03 * SR)), 700, 3800) * decays(0.03, 0.005, 0.0004), 0.3)
for at, f in ((3.14, 82), (3.4, 60), (3.78, 70)):
    lay(at, 0.36, drum(f, 0.5, 0.08), 0.5)
    lay(at, 0.13, loaded("boss-creak-2", 0.8), 0.4)

# ---------- He listens. It goes by under him ----------

for at in (4.62, 5.02, 5.55):
    lay(at, 0.10, glass(1480 * (0.9 if at > 5.2 else 1), 0.3, 0.03), 0.9)
for at, g in ((4.7, 0.36), (4.88, 0.22), (5.45, 0.45), (5.63, 0.27), (6.12, 0.5), (6.3, 0.3), (7.05, 0.42), (7.23, 0.26)):
    lay(at, g, drum(42, 0.6, 0.1), 0.15)
fit(BELOW - 0.1, 0.40, song(1.9, (0, 73.4), (0.5, 55), (0.95, 92), (1.9, 41)), (BELOW - 0.1, 0), (BELOW + 0.25, 0.7), (OPENS, 1), (BREATH - 0.25, 0.6), (BREATH - 0.02, 0), room=0.7)
# Scale after scale along the piles, and the planks above it.
at, gap = BELOW, 0.10
while at < BREATH - 0.15:
    lay(at, rng.uniform(0.10, 0.2), band(rng.normal(size=int(0.09 * SR)), 240, 1700) * np.hanning(int(0.09 * SR)) * 0.5, 0.4)
    at += gap * rng.uniform(0.8, 1.25)
fit(BELOW, 0.26, loaded("boss-creak-1", 0.5), (BELOW, 1), (OPENS - 0.1, 0.8), (OPENS + 0.3, 0), room=0.5)
fit(OPENS + 0.35, 0.22, loaded("boss-creak-3", 0.55), (OPENS + 0.35, 1), (OPENS + 0.8, 0.6), (BREATH - 0.05, 0), room=0.5)
# Under him something draws breath, once.
fit(5.85, 0.42, swept(0.75, ((0, 140), (0.3, 420), (0.75, 120)), 1.1), (5.85, 0), (6.12, 1), (6.2, 0.35), (6.3, 0.8), (6.5, 0), room=0.5)
# The eye.
lay(OPENS, 0.75, drum(41, 1.0, 0.24), 0.5)
lay(OPENS, 0.35, band(rng.normal(size=int(0.12 * SR)), 500, 3200) * decays(0.12, 0.018, 0.002) * 0.5, 0.6)
for f, g in ((311.1, 1), (440, 0.8), (622.3, 0.8), (932.3, 0.5)):
    fit(OPENS, 0.11 * g, saws(f, BREATH - OPENS, 5, 4200, 200, 0.012), (OPENS, 0), (OPENS + 0.07, 1), (7.1, 0.6), (BREATH - 0.15, 0.7), (BREATH - 0.01, 0), room=0.6)

# ---------- Nothing; and the horizon ----------

d = STRIKES - BREATH
u = T(d) / d
fit(BREATH, 0.055, tone(1174.7, WAVE - BREATH) + 0.6 * tone(1244.5, WAVE - BREATH), (BREATH, 0), (8.5, 0.7), (WAVE - 0.1, 1), (WAVE, 0), room=0.6)
fit(BREATH, 0.75, swept(d, ((0, 90), (1.1, 170), (1.6, 520), (d, 1500)), 1.6), (BREATH, 0), (8.5, 0.05), (9.0, 0.22), (WAVE, 0.5), (STRIKES - 0.05, 1), (STRIKES - 0.03, 0.15), (STRIKES, 0), room=0.2)
fit(BREATH, 0.45, np.tanh(2 * tone(36.7 * 2 ** (0.6 * u**3))), (8.3, 0), (WAVE, 0.45), (STRIKES - 0.05, 1), (STRIKES - 0.02, 0), room=0.2)
d = STRIKES - WAVE
for r in (1, 1.189, 1.4142, 2):
    fit(WAVE, 0.18, saws(146.8 * r * 2 ** (0.5 * T(d) / d), voices=5, bright=3600), (WAVE, 0.2), (STRIKES - 0.05, 1), (STRIKES - 0.03, 0), room=0.4)

# ---------- It strikes, and comes over the landing three times ----------

slam, land, wood = loaded("pursuer-slam", 0.75), loaded("angel-land", 0.7), loaded("collapse-burst", 0.8)
lay(STRIKES, 1.15, drum(37, 1.6, 0.32), 0.45)
lay(STRIKES, 0.62, slam, 0.4)
lay(STRIKES, 0.85, splash(1.9, 0.22), 0.35)
for k, at in enumerate(COILS):
    g = (0.8, 0.88, 1.0)[k]
    fit(at - 0.2, 0.34 * g, swept(0.5, ((0, 350), (0.2, 1500), (0.5, 260)), 1.2), (at - 0.2, 0), (at, 1), (at + 0.28, 0), room=0.3)
    lay(at + 0.1, 0.95 * g, drum((47, 44, 40)[k], 1.0, 0.2), 0.4)
    lay(at + 0.1, 0.46 * g, splash(0.9, 0.11, 450), 0.35)
    lay(at + 0.1, 0.30 * g, land, 0.3)
    # The horns come over with it, each time from higher up.
    for r in (0.5, 1, 1.4983, 2, 2.378):
        lay(at, 0.17 * g, saws((146.8, 174.6, 207.7)[k] * r, 0.42, 5, 3200) * decays(0.42, 0.2, 0.012), 0.5)
fit(10.5, 0.40, loaded("boss-creak-1", 0.45), (10.5, 0.4), (HEAD, 1), (WHOLE - 0.1, 0.3), (WHOLE + 0.1, 0), room=0.6)

# ---------- Up, and up ----------

lay(BREAKS, 1.0, drum(39, 1.4, 0.28), 0.45)
lay(BREAKS, 0.85, splash(1.3, 0.24, 300), 0.4)
lay(BREAKS, 0.4, wood, 0.3)
d = WHOLE - BREAKS + 0.1
u = T(d) / d
for k, (r, g) in enumerate(((0.5, 1), (1, 1), (1.189, 0.7), (1.4983, 0.9), (2, 0.8), (2.378, 0.6), (3, 0.5))):
    x = saws(73.4 * 2 ** (np.floor(u * 3.999) * 3 / 12) * r, voices=6, bright=1200 + 2600 * (r > 0.9), low=34)
    fit(BREAKS, 0.25 * g, x, (BREAKS, 0.25), (11.25, 0.6), (WHOLE - 0.03, 1.1), (WHOLE + 0.04, 0.12), (WHOLE + 0.09, 0), room=0.5)
for k in range(4):
    lay(BREAKS + 0.205 * k, 0.55 + 0.1 * k, drum(55, 0.6, 0.12), 0.4)
fit(BREAKS, 0.22, swept(d, ((0, 1500), (d, 3000)), 1.7), (BREAKS, 0.3), (11.4, 0.8), (WHOLE, 0.7), (WHOLE + 0.06, 0), room=0.3)

# ---------- Lightning shows all of it ----------

# It stands as long as the light does: the whole chord, and then the thunder comes.
for at, g in ((FLASH, 1.0), (FLASH + 0.24, 0.5)):
    lay(at, 0.95 * g, band(rng.normal(size=int(0.5 * SR)), 700, 12000) * decays(0.5, 0.035, 0.0003) * 0.45, 0.6)
    lay(at + 0.01, 0.95 * g, drum(38, 1.4, 0.3), 0.5)
d = EYES - FLASH + 0.2
for f, g in ((36.7, 1), (73.4, 1), (110, 0.8), (146.8, 1), (207.7, 0.8), (293.7, 0.8), (349.2, 0.7), (440, 0.6), (587.3, 0.4)):
    fit(FLASH, 0.27 * g, saws(f, d, 6, 1100 + 3000 * (f > 100), 32), (FLASH, 0), (FLASH + 0.03, 1), (DIMS - 0.1, 0.75), (EYES - 0.02, 0.3), (EYES + 0.12, 0), room=0.6)
rolls = band(rng.normal(size=int(1.5 * SR)), 35, 240, 0.5) * (0.6 + 0.4 * np.repeat(rng.uniform(0, 1, 34), 1950)[: int(1.5 * SR)])
fit(FLASH + 0.05, 0.65, unit(rolls), (FLASH + 0.05, 1), (12.6, 0.6), (13.4, 0.12), (ROARS, 0), room=0.4)

# ---------- Eye to eye ----------

d = ROARS - EYES
fit(EYES, 0.30, unit(np.tanh(3 * saws(curve(d, (0, 55), (d, 41)), voices=3, bright=700, loose=0.02)) * (0.5 + 0.5 * tone(19, d))), (EYES, 0), (EYES + 0.15, 0.7), (ROARS - 0.16, 1), (ROARS - 0.06, 0), room=0.3)
for at in (13.12, 13.24, 13.31, 13.45, 13.52):
    lay(at, 0.12, glass(rng.uniform(900, 1500), 0.25, 0.025), 0.6)
fit(ROARS - 0.36, 0.24, swept(0.34, ((0, 300), (0.34, 1800)), 1.1), (ROARS - 0.36, 0), (ROARS - 0.08, 1), (ROARS - 0.035, 0), room=0.05)

# ---------- It roars ----------

d = 1.5
f = curve(d, (0, 55), (0.1, 118), (0.42, 104), (0.9, 74), (d, 44)) * (1 + 0.04 * np.sin(2 * np.pi * 23 * T(d)))
throat = np.tanh(5 * saws(f, voices=5, bright=6000, low=35, loose=0.02))
vowel = band(throat, 60, 380) + 1.3 * band(throat, 650, 1250) + 0.7 * band(throat, 2300, 3600)
fit(ROARS, 0.88, unit(vowel) * (0.78 + 0.22 * np.sign(tone(27, d))), (ROARS, 0), (ROARS + 0.035, 1), (NAME - 0.09, 0.95), (NAME - 0.01, 0.35), (NAME + 0.12, 0.85), (YIELDS - 0.1, 0.75), (YIELDS + 0.25, 0.25), (15.35, 0), room=0.6)
fit(ROARS, 0.38, song(d, (0, 220), (0.15, 466), (0.6, 392), (d, 147), rough=3, bright=4200), (ROARS, 0), (ROARS + 0.05, 1), (14.6, 0.6), (15.3, 0), room=0.6)
fit(ROARS, 0.46, swept(d, ((0, 700), (0.12, 3400), (d, 900)), 1.7), (ROARS, 0), (ROARS + 0.05, 1), (NAME - 0.09, 0.9), (NAME - 0.01, 0.3), (NAME + 0.12, 0.8), (YIELDS, 0.6), (15.4, 0), room=0.35)
lay(ROARS, 0.95, drum(40, 1.2, 0.26), 0.4)
# Its name comes up out of the water on the river's own chord.
NOTE = NAME + 0.12
lay(NAME, 0.85, drum(37, 1.3, 0.28), 0.45)
lay(NAME, 0.4, splash(1.2, 0.2, 500), 0.4)
d = LONG - NOTE
for f, g in ((36.7, 1), (73.4, 1), (110, 0.8), (146.8, 0.9), (174.6, 0.8), (220, 0.6), (293.7, 0.6), (349.2, 0.4)):
    fit(NOTE, 0.23 * g, saws(f, d, 6, 900 + 2200 * (f > 100), 32), (NOTE, 0), (NOTE + 0.05, 1), (15.0, 0.75), (ENDS, 0.3), (LONG - 0.05, 0), room=0.5)
# It draws back: a groan that sinks, the river that closes over its coils, and his weapon, that comes up.
fit(YIELDS - 0.1, 0.34, song(0.75, (0, 98), (0.3, 82), (0.75, 49)), (YIELDS - 0.1, 0), (YIELDS + 0.1, 1), (STANDS - 0.1, 0.5), (STANDS + 0.12, 0), room=0.6)
for at, g in ((14.7, 0.16), (YIELDS + 0.08, 0.24), (YIELDS + 0.3, 0.22)):
    lay(at, g, splash(0.8, 0.16, 250, 4200), 0.5)
lay(STANDS - 0.02, 0.42, drum(46, 0.7, 0.13), 0.4)
for at, f in ((14.84, 2350), (14.9, 1720)):
    lay(at, 0.2, glass(f, 0.12, 0.014), 0.3)
# One coil comes up beside it, and stays.
lay(STANDS + 0.08, 0.2, splash(0.7, 0.14, 250, 4200), 0.5)
# The lamps catch again.
for at in (15.0, 15.1, 15.24, 15.44, 15.6):
    lay(at, 0.12, band(rng.normal(size=int(0.12 * SR)), 300, 3000) * decays(0.12, 0.03, 0.004) * 0.5, 0.5)
# The rain falls again, and the storm takes its breath back.
fit(14.9, 0.16, swept(LONG - 14.9, ((0, 1400), (1.6, 800)), 1.8), (14.9, 0), (15.4, 1), (ENDS, 0.8), (LONG - 0.05, 0), room=0.2)
lay(ENDS - 0.05, 0.5, drum(44, 0.7, 0.14), 0.3)

# Over the river everything rings long; where the river holds its breath, nothing does.
t = T(2.6)
walls = band(rng.normal(size=len(t)) * np.exp(-t / 0.55), 120, 3200)
size = 1 << int(np.ceil(np.log2(N + len(walls))))
echo = np.fft.irfft(np.fft.rfft(wet, size) * np.fft.rfft(walls, size), size)[:N]
echo *= 0.32 * np.sqrt(np.mean(wet**2)) / np.sqrt(np.mean(echo**2))
hush = np.interp(np.arange(N) / SR, (0, BREATH - 0.01, BREATH + 0.15, 9.0, STRIKES - 0.05, STRIKES - 0.02, STRIKES, WHOLE, FLASH - 0.04, FLASH, EYES, ROARS - 0.2, ROARS - 0.04, ROARS, LONG), (1, 1, 0.1, 0.3, 0.5, 0.1, 1, 1, 0.15, 1, 0.7, 0.4, 0.1, 1, 1))
full = band(out + echo * hush, 30, 13000)
full = np.tanh(1.25 * full)
full *= np.interp(np.arange(N) / SR, (0, 0.05, LONG - 0.4, LONG - 0.01), (0, 1, 1, 0))
full = unit(full) * 0.56

made = os.path.join(EFFECTS, "meet-leviathan.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-b:a", "160k", made], input=full.astype(np.float32).tobytes(), check=True)
print(made)
