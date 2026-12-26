"""The music and the sounds of the scene in which he meets the Toll, as one mono mp3.

    python scripts/levels/meets/sound/toll.py

All of it is made here, with a few finished effects of the arena under the heaviest blows.
Its seconds are read out of src/levels/meets/stairwell.ts, and its cuts out of stairwell-fall.ts, so that they are those of the picture.
Needs python with numpy, and ffmpeg. The same script gives the same sound.
"""

import os
import re
import subprocess

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "../../../.."))
EFFECTS = os.path.join(ROOT, "scripts/arena/sound/effects")
with open(os.path.join(ROOT, "src/levels/meets/stairwell.ts"), encoding="utf8") as file:
    PLAN = file.read()


def second(name):
    """A second of HOUR, or several."""
    found = re.search(rf"\b{name}: (\[[^\]]*\]|[\d.]+)", PLAN)[1]
    return [float(v) for v in found.strip("[]").split(",")] if found[0] == "[" else float(found)


STOPS, SLIPS, BREAKS, RIPS = (second(name) for name in ("stops", "slips", "breaks", "rips"))
STONE, COG, HUSH, LANDS, MEETS, DARES = (second(name) for name in ("stone", "cog", "hush", "lands", "meets", "dares"))
FIST, STANDS, CRACKS, KINDLES, WAKES, PEALS, ENDS = (second(name) for name in ("fist", "stands", "cracks", "kindles", "wakes", "peals", "lasts"))
FALLS = float(re.search(r"FALLS = ([\d.]+)", PLAN)[1])
with open(os.path.join(ROOT, "scripts/levels/meets/stairwell-fall.ts"), encoding="utf8") as file:
    CUTS = re.search(r"export const CUT = \{([^}]*)\}", file.read())[1]
# The cuts at which the place of the ear changes.
SKY, RIDE, GLASS, FACE, MOUTH, LOW = (float(re.search(rf"\b{name}: ([\d.]+)", CUTS)[1]) for name in ("sky", "ride", "shade", "face", "mouth", "still"))
# Its mouth has swallowed the light, and with it every sound.
DARK = FALLS - 0.05
LONG = ENDS + 0.7
N = int(LONG * SR)
rng = np.random.default_rng(1200)
D = 36.71


def T(d):
    return np.arange(int(d * SR)) / SR


def curve(d, *points):
    return np.interp(T(d), [p[0] for p in points], [p[1] for p in points])


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


def dies(d, tau, attack=0.001):
    t = T(d)
    return np.minimum(1, t / attack) * np.exp(-t / tau)


def band(x, low, high, soft=0.3):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(x) / (1 + (low / f) ** (2 / soft)) / (1 + (f / high) ** (2 / soft)), len(x))


def noise(d):
    return rng.normal(size=int(d * SR))


def swept(d, points, wide=1.3):
    """Noise through a band that moves: `points` are seconds and hertz."""
    size, hop = 2048, 512
    x = rng.normal(size=int(d * SR) + 2 * size)
    y, window = np.zeros(len(x)), np.hanning(size)
    f = np.fft.rfftfreq(size, 1 / SR) + 1
    for a in range(0, len(x) - size, hop):
        middle = np.exp(np.interp(a / SR, [p[0] for p in points], np.log([p[1] for p in points])))
        y[a : a + size] += window * np.fft.irfft(np.fft.rfft(x[a : a + size] * window) * np.exp(-((np.log2(f / middle) / wide) ** 2) * 3), size)
    return unit(y[size // 2 : size // 2 + int(d * SR)])


def tone(f, d=None):
    f = np.full(int(d * SR), float(f)) if d else f
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def bows(f, d=None, voices=6, bright=1800):
    """A few low strings on one note, or on a gliding one."""
    f = np.full(int(d * SR), float(f)) if d else f
    y = np.zeros(len(f))
    for k in range(voices):
        shake = 1 + 0.003 * np.sin(2 * np.pi * (4.3 + 0.6 * k) * np.arange(len(f)) / SR + k) + 0.003 * (k - voices / 2)
        y += 2 * ((np.cumsum(f * shake) / SR + rng.uniform()) % 1) - 1
    return unit(band(y, 50, bright))


# Pitch over the prime, gain and life. The Toll is cracked: its tierce is minor, and every tone of it beats.
BRONZE = ((0.5, 0.55, 1.5), (1, 1, 1.2), (1.19, 0.75, 0.9), (1.5, 0.5, 0.7), (2, 0.95, 0.7), (2.51, 0.4, 0.5), (3.01, 0.4, 0.45), (4.1, 0.4, 0.4), (5.4, 0.3, 0.3), (6.9, 0.22, 0.24), (8.6, 0.16, 0.18), (11.2, 0.1, 0.12))


def bronze(d, f, tau, attack=0.0012, bend=None):
    t = T(d)
    y = np.zeros(len(t))
    for ratio, gain, life in BRONZE:
        for side in (-1, 1):
            way = f * ratio * (1 + side * 0.0016) + side * 0.7
            y += gain * tone((bend if bend is not None else 1) * np.full(len(t), way)) * np.exp(-t / (tau * life))
    return unit(y * np.minimum(1, t / attack))


def iron(d, f, tau):
    """A struck piece of iron, thin and wrong."""
    t = T(d)
    y = sum(g * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t / (tau * g)) for r, g in ((1, 1), (1.58, 0.8), (2.24, 0.75), (2.92, 0.6), (4.16, 0.45), (5.43, 0.35)))
    return unit(y * np.minimum(1, t / 0.0004) + 0.7 * band(noise(d), 1500, 7000) / 3 * np.exp(-t / 0.006))


def thud(d, high, low, tau):
    k = np.minimum(1, T(d) / 0.14)
    skin = band(noise(d), 60, 420) * np.exp(-T(d) / 0.03)
    y = tone(high * (low / high) ** k) * dies(d, tau, 0.002) + 0.5 * unit(skin)
    # Small speakers know a low sound only by what lies above it.
    return unit(np.tanh(2.2 * y) + 0.5 * band(np.tanh(5 * y), 150, 900))


def crumbs(d, count, first, last, low, high, tau=0.006):
    """Grains in time: grit, splinters, shards."""
    y = np.zeros(int(d * SR))
    for at in rng.uniform(first, last, count):
        g = iron(0.12, np.exp(rng.uniform(np.log(low), np.log(high))), tau * rng.uniform(0.5, 1.6)) * rng.uniform(0.15, 1) ** 2
        a = int(at * SR)
        y[a : a + len(g)] += g[: len(y) - a]
    return unit(y)


def played(name):
    run = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(EFFECTS, f"{name}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return unit(np.frombuffer(run.stdout, np.float32).astype(float))


def hall(x, tau, dark, d=None):
    """The same in the whole height of the tower."""
    walls = band(noise(tau * 5), 90, dark) * np.exp(-T(tau * 5) / tau) * np.minimum(1, T(tau * 5) / 0.03)
    n = len(x) + len(walls)
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(walls, n), n)[: int(d * SR) if d else len(x)]
    return unit(y)


out = np.zeros(N)
far = np.zeros(N)


def lay(at, gain, x, echo=0.0):
    a = int(round(at * SR))
    x = x[: N - a]
    out[a : a + len(x)] += gain * x
    far[a : a + len(x)] += gain * echo * x


def over(a, b, *points):
    """An envelope from second a to second b, in seconds of the scene."""
    return np.interp(a + T(b - a), [p[0] for p in points], [p[1] for p in points])


# ---- every clock of the tower goes, nearly together; and then none.
BEAT = 0.48
for k in range(4):
    at = STOPS - (4 - k) * BEAT
    if at < 0:
        continue
    for voice, (f, late, g) in enumerate(((980, 0, 0.5), (640, 0.012, 0.42), (1450, 0.03, 0.2), (2100, 0.05, 0.12))):
        lay(max(0, at) + late, g * (1, 0.8)[k % 2], iron(0.2, f * (1, 0.84)[k % 2], 0.012), 0.5)
        if voice == 0:
            lay(max(0, at), 0.45, thud(0.25, 120, 62, 0.05), 0.4)
# The pendulum goes over him from side to side; the second time it is cut off over his hat.
for back, loud in ((0.6, 0.55), (0, 0.85)):
    d = 0.34 + min(0.26, back)
    lay(STOPS - back - 0.34, loud, swept(d, ((0, 170), (0.34, 720), (d + 0.01, 260)), 1.5) * np.interp(T(d), (0, 0.33, max(d, 0.341)), (0, 1, 0 if back else 1)) ** 1.4, 0.4)
drone = bows(D * 2, STOPS, 5, 520) * over(0, STOPS, (0, 0.3), (0.8, 0.75), (STOPS - 0.01, 1), (STOPS, 0))
lay(0, 0.3, drone, 0.3)
# The hands fall into their last tooth.
lay(STOPS, 0.85, iron(0.5, 410, 0.05), 0.9)
lay(STOPS, 0.8, thud(0.6, 130, 44, 0.12), 0.9)
lay(STOPS + 0.05, 0.3, iron(0.25, 760, 0.02), 0.6)
# Silence has a sound of its own, high and thin; far up something gives way a little.
thin = (tone(1760, SKY - STOPS) + 0.6 * tone(1763.5, SKY - STOPS)) * over(STOPS, SKY, (STOPS, 0), (2, 0.6), (SKY - 0.02, 1), (SKY, 0))
lay(STOPS, 0.045, thin)


def groan(d, low, high, rough=26):
    """Iron under a load: it sticks and slips."""
    t = T(d)
    f = curve(d, (0, low), (d * 0.6, high), (d, high * 0.9)) * (1 + 0.02 * np.sin(2 * np.pi * 7 * t))
    teeth = np.maximum(0, np.sin(2 * np.pi * np.cumsum(curve(d, (0, rough), (d, rough * 1.7))) / SR)) ** 5
    return unit(band(np.tanh(3 * tone(f)) * (0.25 + teeth) + 0.4 * band(noise(d), 500, 2400) * teeth, 110, 3200)) * np.sin(np.pi * T(d) / d) ** 0.6


lay(2.3, 0.13, hall(groan(0.6, 150, 190), 0.8, 1500), 1)

# ---- up in the open. Wind, the load on the chain, and two slips.
lay(SKY, 0.32, swept(RIDE - SKY, ((0, 420), (0.9, 620), (1.0, 500), (1.9, 1500))) * over(SKY, RIDE, (SKY, 0.6), (BREAKS, 0.8), (BREAKS + 0.1, 0.5), (RIDE - 0.01, 1), (RIDE, 0.2)))
lay(SKY, 0.4, bows(D * 2 * 2 ** (np.interp(T(BREAKS - SKY), (0, 0.24, 0.9), (0, 1, 3)) / 12), None, 7, 900) * over(SKY, BREAKS, (SKY, 0.3), (BREAKS - 0.02, 1), (BREAKS, 0)), 0.3)
lay(SKY, 0.4, groan(BREAKS - SKY, 130, 230, 30), 0.3)
for k, at in enumerate(SLIPS):
    for i in range(6):
        lay(at + 0.024 * i, 0.32 + 0.04 * i, iron(0.2, rng.uniform(700, 1500), 0.014), 0.2)
    lay(at + 0.15, 0.8 + 0.1 * k, iron(0.7, 235 - 18 * k, 0.12), 0.5)
    lay(at + 0.15, 0.85, thud(0.5, 120, 46, 0.11), 0.4)
    lay(at + 0.15, 0.32 + 0.1 * k, bronze(0.8, D * 4, 0.5), 0.3)
# The last link: a crack like a shot, and after it nothing under one's feet.
lay(BREAKS, 1.7, iron(0.9, 890, 0.05), 0.6)
lay(BREAKS, 0.75, thud(0.4, 210, 70, 0.06), 0.4)
lay(BREAKS, 1.5, unit(band(noise(0.12), 900, 8000)) * dies(0.12, 0.011, 0.0003), 0.7)
lay(BREAKS + 0.02, 0.4, crumbs(0.8, 26, 0, 0.6, 600, 2600, 0.02), 0.4)
sinks = 2 ** (-2.1 * (T(RIDE - BREAKS) / (RIDE - BREAKS)) ** 1.3)
lay(BREAKS, 0.95, bows(D * 8 * sinks, None, 8, 1700) * over(BREAKS, RIDE, (BREAKS, 0), (BREAKS + 0.12, 0.2), (RIDE - 0.02, 1), (RIDE, 0.6)), 0.3)

# ---- beside it down the shaft. It hums as it falls; every landing goes past like a door.
d = GLASS - RIDE
lay(RIDE, 0.5, swept(d, ((0, 900), (0.8, 2600), (d, 1500)), 1.8) * over(RIDE, GLASS, (RIDE, 0.6), (RIPS, 1), (GLASS - 0.1, 0.7), (GLASS, 0)))
lay(RIDE, 0.5, bronze(d, D * 3, 3, 0.05, 2 ** (-0.5 * T(d) / d)) * over(RIDE, GLASS, (RIDE, 0.7), (RIPS, 1), (GLASS, 0.1)), 0.2)
lay(RIDE, 0.42, bows(D * 3 * 2 ** (-0.7 * T(d) / d), None, 8, 1300) * (0.75 + 0.25 * tone(13, d)) * over(RIDE, GLASS, (RIDE, 0.8), (GLASS - 0.05, 1), (GLASS, 0)))
for k, at in enumerate(np.arange(RIDE + 0.1, GLASS - 0.1, 0.15)):
    lay(at, 0.24, swept(0.14, ((0, 500), (0.07, 1700), (0.14, 420))) * np.sin(np.pi * T(0.14) / 0.14) ** 2)
lay(RIPS, 1.1, iron(1.1, 176, 0.24), 0.7)
lay(RIPS, 1.0, thud(0.7, 150, 40, 0.16), 0.6)
lay(RIPS, 0.55, unit(band(noise(0.5), 600, 6000)) * dies(0.5, 0.06), 0.5)
lay(RIPS + 0.02, 0.5, crumbs(0.7, 34, 0, 0.55, 700, 3600, 0.018), 0.4)

# ---- down on the glass. The same fall from far below: dull, and it grows.
d = HUSH - GLASS
lay(GLASS, 0.5, band(swept(d, ((0, 130), (d * 0.7, 300), (d, 210)), 1.6), 40, 700) * over(GLASS, HUSH, (GLASS, 0.3), (FACE, 1), (HUSH - 0.25, 0.7), (HUSH, 0)))
lay(GLASS, 0.5, bows(D * 2 * 2 ** (np.interp(T(d), (0, 1.3, d), (0, 1, 1)) / 12), None, 7, 480) * over(GLASS, HUSH, (GLASS, 0.3), (FACE, 0.9), (HUSH - 0.3, 0.8), (HUSH, 0)))
for at, g in ((STONE, 0.95), (6.62, 0.6)):
    lay(at, g, thud(0.45, 190, 64, 0.075), 0.5)
    lay(at, 0.45 * g, crumbs(0.4, 14, 0, 0.3, 350, 1700, 0.008), 0.3)
# The cog hops once, and then turns on its rim, faster and faster.
lay(COG, 0.75, iron(0.8, 610, 0.13), 0.5)
at, gap = COG + 0.46, 0.13
while at < HUSH - 0.1:
    lay(at, 0.34 * (1 - (at - COG) / 1.4), iron(0.2, 640 + 60 * (at - COG), 0.03), 0.4)
    at, gap = at + gap, max(0.035, gap * 0.82)
lay(FACE, 0.2, crumbs(0.7, 22, 0, 0.62, 1800, 6000, 0.008), 0.4)

# ---- held breath. His heart, one thin string; and very far up a whistle that sinks.
for at, g in ((HUSH + 0.06, 0.45), (HUSH + 0.22, 0.32), (HUSH + 0.56, 0.45)):
    lay(at, g, thud(0.3, 74, 42, 0.06))
lay(HUSH, 0.05, (tone(1864.7, MOUTH - HUSH) + 0.7 * tone(1869, MOUTH - HUSH)) * over(HUSH, MOUTH, (HUSH, 0), (HUSH + 0.15, 1), (MOUTH, 1)))
d = DARK - HUSH - 0.2
k = T(d) / d
lay(HUSH + 0.2, 0.42, band(tone(2300 * 2 ** (-3.4 * k**1.8)) + 0.4 * tone(2310 * 2 ** (-3.4 * k**1.8)), 90, 5000) * k**2.6)
lay(HUSH + 0.2, 0.75, swept(d, ((0, 2400), (0.5, 1500), (d, 380)), 1.8) * k**3.2)
lay(HUSH + 0.2, 0.75, bows(D * 2 * 2 ** (0.9 * k**2), None, 8, 1500) * k**3)
lay(HUSH + 0.2, 0.55, bronze(d, D * 4, 9, 0.2, 2 ** (0.35 - 0.7 * k)) * k**3.4)
# Its mouth is over everything: black, and not a sound.
out[int(DARK * SR) : int((DARK + 0.02) * SR)] *= np.linspace(1, 0, int((DARK + 0.02) * SR) - int(DARK * SR))
out[int((DARK + 0.02) * SR) : int(LANDS * SR)] = 0

# ---- it strikes the hour.
d = LONG - LANDS
lay(LANDS, 1.25, bronze(d, D * 2, 1.5), 0.5)
lay(LANDS, 0.7, bronze(1.6, D * 4 * 1.004, 0.5), 0.4)
lay(LANDS, 1.35, thud(1.6, 170, 30, 0.42), 0.4)
lay(LANDS, 0.9, unit(band(noise(0.4), 500, 9000)) * dies(0.4, 0.028, 0.0003), 0.7)
lay(LANDS, 0.75, crumbs(1.4, 150, 0, 0.7, 1500, 7500, 0.035), 0.4)
lay(LANDS, 0.7, played("boss-land"), 0.3)
lay(LANDS, 0.5, played("collapse-burst"), 0.2)
# The ring comes to him, goes through him, and is gone up the walls.
a = LANDS + 0.25
b = MEETS + 0.75
lay(a, 1.5, swept(b - a, ((0, 260), (MEETS - a, 1700), (b - a, 320)), 1.5) * over(a, b, (a, 0), (MEETS - 0.12, 0.55), (MEETS, 1), (MEETS + 0.12, 0.6), (b, 0)) * (0.8 + 0.2 * tone(27, b - a)))
lay(MEETS, 0.95, bronze(0.9, D * 4, 0.25, 0.02))
for i in range(5):
    lay(MEETS + 0.05 + 0.085 * i, 0.3 * 0.75**i, unit(band(noise(0.07), 250, 1700)) * np.sin(np.pi * T(0.07) / 0.07))

# ---- Is it dead? The hum of the bronze runs out, a little glass falls, and he takes one step.
d = FIST - LOW
hum = sum(g * tone(D * r, d) for r, g in ((2, 1), (2.02, 0.8), (4, 0.45), (4.03, 0.4), (4.76, 0.3)))
lay(LOW, 0.3, unit(hum) * over(LOW, FIST, (LOW, 0), (LOW + 0.06, 0.8), (DARES - 0.05, 0.22), (FIST - 0.45, 0.1), (FIST, 0)))
lay(LOW, 0.1, crumbs(0.8, 9, 0, 0.7, 2600, 7000, 0.03), 0.8)
for at, g in ((DARES + 0.12, 0.42), (DARES + 0.42, 0.55)):
    lay(at, g, thud(0.18, 150, 80, 0.028), 0.9)
    lay(at + 0.004, 0.3 * g, iron(0.12, 1250, 0.012), 0.9)
# An arm breaks out of it, and its fist comes down.
lay(FIST - 0.36, 0.75, unit(band(noise(0.35), 220, 3000)) * dies(0.35, 0.05), 0.5)
lay(FIST - 0.36, 0.55, groan(0.34, 90, 170, 40), 0.4)
lay(FIST - 0.34, 0.35, crumbs(0.5, 26, 0, 0.35, 350, 1700, 0.01), 0.4)
for at, g, f in ((FIST, 1.25, 4), (FIST + 0.42, 0.7, 4.24)):
    lay(at, 1.1 * g, thud(0.8, 150, 34, 0.2), 0.5)
    lay(at, 0.55 * g, played("pursuer-slam"), 0.3)
    lay(at, 0.55 * g, crumbs(0.8, 44, 0, 0.45, 1400, 6500, 0.03), 0.4)
    lay(at, 0.4 * g, bronze(0.9, D * f, 0.4), 0.3)
# It gets up in one heave: stone on stone, and the strings climb with it.
a, b = FIST + 0.5, STANDS
lay(a, 0.6, groan(b - a, 60, 130, 19), 0.4)
lay(a, 0.4, band(noise(b - a), 90, 900) / 3 * (0.4 + 0.6 * np.maximum(0, tone(11, b - a))) * np.sin(np.pi * T(b - a) / (b - a)), 0.4)
# And the fire behind the glass draws breath under its rim.
lay(a, 0.5, swept(b - a + 0.2, ((0, 200), (b - a, 950), (b - a + 0.2, 500)), 1.5) * np.interp(T(b - a + 0.2), (0, b - a, b - a + 0.2), (0, 1, 0)), 0.3)
climb = np.interp(T(PEALS - a), (0, b - a, WAKES - a, PEALS - a), (0, 5, 6, 6))
for r, g in ((2, 0.34), (3, 0.24), (4, 0.2)):
    lay(a, g, bows(D * r * 2 ** (climb / 12), None, 7, 1100) * over(a, PEALS, (a, 0.1), (b, 0.9), (CRACKS - 0.01, 0.8), (CRACKS, 0), (KINDLES, 0.12), (WAKES, 0.6), (PEALS - 0.14, 1), (PEALS - 0.12, 0)), 0.2)
lay(STANDS, 0.95, thud(0.8, 120, 36, 0.18), 0.5)
# The crack: bronze that tears, and for a moment nothing else.
lay(CRACKS, 1.6, unit(band(noise(0.1), 700, 8000)) * dies(0.1, 0.012, 0.0003), 0.7)
lay(CRACKS, 1.1, iron(0.7, 330, 0.09), 0.6)
lay(CRACKS + 0.03, 0.4, unit(band(noise(0.16), 400, 5000)) * dies(0.16, 0.03), 0.5)
# Light comes up in it like fire that catches; then its eyes, and the clapper goes back.
lay(KINDLES, 0.42, swept(0.5, ((0, 240), (0.2, 1000), (0.5, 420)), 1.4) * dies(0.5, 0.2, 0.1), 0.3)
lay(WAKES, 0.8, thud(0.4, 96, 48, 0.09), 0.4)
lay(WAKES, 0.4, bows(D * 4.24, 0.3, 6, 2200) * dies(0.3, 0.09, 0.01), 0.3)
lay(PEALS - 0.24, 0.4, swept(0.24, ((0, 300), (0.24, 1200))) * T(0.24) / 0.24)

# ---- the hour, with everything on D minor; and all clocks go again.
d = LONG - PEALS
lay(PEALS, 1.3, bronze(d, D * 4, 1.1), 0.5)
lay(PEALS, 0.9, bronze(d, D * 2, 1.6), 0.4)
lay(PEALS, 1.0, thud(1.2, 150, 36, 0.3), 0.4)
lay(PEALS, 0.6, unit(band(noise(0.2), 900, 7000)) * dies(0.2, 0.014, 0.0003), 0.6)
shiver = 0.7 + 0.3 * tone(14, d)
for semis, g in ((0, 0.42), (7, 0.32), (12, 0.34), (15, 0.32), (19, 0.24), (24, 0.18)):
    lay(PEALS, g, bows(D * 2 * 2 ** (semis / 12), d, 7, 2400) * shiver * over(PEALS, LONG, (PEALS, 0), (PEALS + 0.03, 1), (PEALS + 0.7, 0.55), (ENDS, 0.16), (LONG, 0)), 0.3)
for k in range(4):
    at = PEALS + 0.42 + k * BEAT * 0.75
    if at < ENDS + 0.3:
        for f, late in ((980, 0), (640, 0.012), (1450, 0.03)):
            lay(at + late, 0.24 * (1, 0.8)[k % 2] * (1 - 0.15 * k), iron(0.2, f * (1, 0.84)[k % 2], 0.012), 0.5)

# ---- The tower answers. In the black, and up in the open, it does not.
wet = hall(far, 0.55, 2600)
wet *= np.interp(np.arange(N) / SR, (0, SKY - 0.01, SKY, BREAKS, RIDE, HUSH, MOUTH, DARK, DARK + 0.03, LANDS - 0.001, LANDS, LONG), (1, 1, 0.35, 0.35, 0.9, 0.6, 0.6, 0.4, 0, 0, 1, 1))
rms = lambda x: np.sqrt(np.mean(x**2))
y = out + 0.42 * wet * rms(out) / rms(wet)
# Glue: what is loud presses the rest down, and the peaks are rounded.
y = np.tanh(1.25 * y / np.percentile(np.abs(y), 99.7))
y = band(y, 26, 15500)
y[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
tail = int(0.55 * SR)
y[-tail:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, tail))
y = unit(y) * 10 ** (-1.7 / 20)
target = os.path.join(EFFECTS, "meet-toll.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "160k", "-map_metadata", "-1", target], input=y.astype(np.float32).tobytes(), check=True)
print(f"{target}: {LONG:.2f} s")
