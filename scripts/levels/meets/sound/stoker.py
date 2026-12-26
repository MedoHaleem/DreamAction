"""The music and the sounds of the scene in which he meets the Stoker, as one mono mp3.

    python scripts/levels/meets/sound/stoker.py

The train plays it: wheels on their joints, a whistle, a fire that breathes. All of it is made here, with a few finished
effects of the arena in it. Its seconds are read out of FURNACE in src/levels/meets/train.ts.
Needs python with numpy, and ffmpeg. The same script and the same numpy give the same sound.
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
    table = file.read().split("FURNACE = {")[1].split("} as const")[0]
S = {name: [float(v) for v in re.findall(r"[\d.]+", value)] for name, value in re.findall(r"(\w+): (\[[^\]]*\]|[\d.]+)", table)}
SHUTS, WHISTLES, COUNTRY, SWALLOWS, BREATHES, EYES, FINDS, GRIPS, THUMB, OTHER, DRAWS, BURSTS, LOOMS, STOOD, OPENS, COMES, LANDS, OVER, FACES, ROARS, NAMES, ENDS = (
    S[k][0]
    for k in ("shuts", "whistles", "country", "swallows", "breathes", "eyes", "finds", "grips", "thumb", "other", "draws", "bursts", "looms", "stood", "opens", "comes", "lands", "over", "faces", "roars", "names", "ends")
)
LONG = ENDS + 0.8
N = int(LONG * SR)
rng = np.random.default_rng(1804)
out = np.zeros(N)


def T(d):
    return np.arange(int(d * SR)) / SR


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


def fall(d, tau, attack=0.0008):
    return np.minimum(1, T(d) / attack) * np.exp(-T(d) / tau) * np.minimum(1, (d - T(d)) / 0.02)


def band(x, low, high, steep=4):
    """Keeps what lies between two frequencies, with soft edges."""
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(x) / (1 + (low / f) ** steep) / (1 + (f / high) ** steep), len(x))


def noise(d, low, high):
    return unit(band(rng.normal(size=int(d * SR)), low, high))


def swept(d, points, wide=1.2):
    """Noise through a filter that moves: `points` are seconds and hertz."""
    x, size, hop = rng.normal(size=int(d * SR) + 4096), 2048, 512
    y, window, f = np.zeros(len(x)), np.hanning(size), np.fft.rfftfreq(size, 1 / SR) + 1
    for a in range(0, len(x) - size, hop):
        middle = np.exp(np.interp(a / SR, [p[0] for p in points], np.log([p[1] for p in points])))
        y[a : a + size] += window * np.fft.irfft(np.fft.rfft(x[a : a + size] * window) * np.exp(-3 * (np.log2(f / middle) / wide) ** 2), size)
    return unit(y[: int(d * SR)])


def tone(f):
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def saw(f, top=14):
    """A string or a horn: harmonics of a pitch that may move."""
    turn = 2 * np.pi * np.cumsum(f) / SR
    return sum(np.sin(turn * k + k * k) / k for k in range(1, top + 1))


def iron(d, f, tau, seed):
    """Struck iron: partials that belong to no chord, the high ones gone first."""
    own, y = np.random.default_rng(seed), np.zeros(int(d * SR))
    for k, ratio in enumerate((1, 1.63, 2.41, 2.87, 3.92, 5.13, 6.77, 8.31)):
        if f * ratio < 12000:
            y += np.sin(2 * np.pi * f * ratio * own.uniform(0.985, 1.015) * T(d) + own.uniform(0, 6)) * np.exp(-T(d) / (tau / (1 + 0.45 * k))) / (1 + 0.25 * k)
    return unit(y * fall(d, 99))


def thud(d, high, low, tau):
    """A weight coming down, with enough on top for a small speaker."""
    x = tone(low + (high - low) * np.exp(-T(d) / 0.045)) * fall(d, tau, 0.002)
    return unit(x + 0.35 * band(np.tanh(5 * x), 150, 900) + 0.3 * noise(d, 80, 900) * fall(d, tau / 4))


def effect(name, pace=1.0):
    run = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(EFFECTS, name + ".mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    x = np.frombuffer(run.stdout, np.float32).astype(float)
    return unit(np.interp(np.arange(0, len(x) - 1, pace), np.arange(len(x)), x))


def lay(at, x, gain=1.0, *points):
    """Lays a sound down at a second of the scene, under an envelope told in the same seconds."""
    a = int(at * SR)
    if a < 0:
        a, x = 0, x[-a:]
    x = x[: N - a]
    if points:
        x = x * np.interp(a / SR + np.arange(len(x)) / SR, [p[0] for p in points], [p[1] for p in points])
    out[a : a + len(x)] += gain * x


# ---------- The wheels: two knocks for each joint of the rails. They hurry, and in the held breath only they are left. ----------

pace = lambda t: float(np.interp(t, (0, WHISTLES, SWALLOWS, BREATHES, EYES, GRIPS, BURSTS, LOOMS, COMES, ENDS), (0.52, 0.44, 0.31, 0.42, 0.7, 0.9, 0.36, 0.62, 0.4, 0.48)))
loud = lambda t: float(np.interp(t, (0, WHISTLES, COUNTRY, SWALLOWS, BREATHES, EYES + 0.5, GRIPS, DRAWS, BURSTS, LOOMS, COMES, FACES, ROARS, ENDS), (0.4, 0.6, 0.9, 1, 0.55, 0.2, 0.2, 0.2, 1, 0.5, 0.8, 0.6, 0.6, 0.35)))
knock = unit(0.8 * iron(0.22, 210, 0.035, 5) + thud(0.22, 130, 62, 0.05))
at = 0.1
while at < LONG - 0.4:
    if not DRAWS + 0.1 < at < BURSTS + 0.15:
        lay(at, knock, 0.34 * loud(at))
        lay(at + pace(at) * 0.27, knock, 0.24 * loud(at))
        # Cellos on each joint: D, and the flat second that pulls at it.
        if WHISTLES < at < BREATHES or COMES - 0.1 < at < ROARS - 0.3:
            f = 73.4 * (2 ** (1 / 12) if int(at * 2.2) % 4 == 3 else 1)
            d = pace(at) * 0.9
            lay(at, band(saw(np.full(int(d * SR), f)) + saw(np.full(int(d * SR), f * 1.498)), 60, 1500) * fall(d, 0.13, 0.008), 0.2 * loud(at))
    at += pace(at)
lay(0, noise(LONG, 40, 170), 0.13, (0, 0.6), (SWALLOWS, 1.2), (BREATHES, 0.9), (EYES + 0.6, 0.25), (DRAWS, 0.2), (BURSTS, 1.4), (ENDS, 0.7), (LONG, 0))

# ---------- The doors, the whistle, the smoke ----------

lay(SHUTS - 0.36, swept(0.36, ((0, 300), (0.36, 1100)), 0.8), 0.22, (SHUTS - 0.36, 0), (SHUTS - 0.02, 1), (SHUTS, 0))
for f, gain, tau in ((98, 0.55, 0.7), (176, 0.35, 0.5), (415, 0.2, 0.3)):
    lay(SHUTS, iron(1.6, f, tau, int(f)), gain)
lay(SHUTS, thud(0.9, 140, 41, 0.2), 0.75)

d = SWALLOWS - WHISTLES + 0.5
slide = 1 - 0.13 * np.exp(-T(d) / 0.07) - 0.24 * np.clip((T(d) - (d - 0.95)) / 0.95, 0, 1) ** 1.5
shiver = 1 + 0.006 * np.sin(2 * np.pi * 6.3 * T(d))
# D minor with the sixth and a tritone: what a steam whistle would cry if it were afraid.
cry = sum(g * (tone(f * slide * shiver) + 0.35 * tone(2 * f * slide * shiver) + 0.15 * tone(3 * f * slide)) for f, g in ((293.7, 0.8), (349.2, 1), (440, 0.9), (493.9, 0.7), (587.3, 0.6)))
lay(WHISTLES - 0.03, unit(cry) + 0.35 * noise(d, 1200, 7000), 0.42, (WHISTLES - 0.03, 0), (WHISTLES + 0.04, 1), (COUNTRY - 0.06, 1), (COUNTRY + 0.04, 0.32), (SWALLOWS - 0.4, 0.22), (SWALLOWS + 0.4, 0))
# From high above: wind, a fuse that burns, and horns over the whole country.
d = SWALLOWS - COUNTRY
lay(COUNTRY, swept(d + 0.6, ((0, 1900), (0.5, 900), (d, 1500), (d + 0.6, 300)), 1.5), 0.3, (COUNTRY, 0), (COUNTRY + 0.1, 1), (SWALLOWS, 1), (SWALLOWS + 0.5, 0))
crackle = np.zeros(int(d * SR))
crackle[rng.integers(0, len(crackle), 90)] = rng.uniform(0.3, 1, 90)
lay(COUNTRY, unit(np.convolve(crackle, noise(0.02, 1500, 9000) * fall(0.02, 0.004))[: len(crackle)]), 0.12)
for k, (when, f) in enumerate(((0, 73.4), (0.46, 87.3), (0.92, 110), (1.38, 138.6))):
    long = d - when + 0.1
    for up, g in ((1, 1), (1.498, 0.7), (2, 0.8), (3, 0.35)):
        lay(COUNTRY + when, band(saw(np.full(int(long * SR), f * up * rng.uniform(0.997, 1.003)), 18), 70, 2200 + 500 * k) * np.minimum(1, T(long) / 0.05) * np.minimum(1, (long - T(long)) / 0.1) * np.exp(-T(long) / 0.9), (0.13 + 0.02 * k) * g)
lay(SWALLOWS - 0.02, thud(1.3, 90, 33, 0.4), 0.55)

# ---------- The breath of the fire: in, out, in, and then nothing ----------

for a, b, gain, inwards in ((SWALLOWS + 0.05, SWALLOWS + 0.6, 0.3, True), (SWALLOWS + 0.6, BREATHES - 0.05, 0.36, False), (BREATHES, EYES - 0.05, 0.42, True)):
    d = b - a
    breath = swept(d, ((0, 170), (d, 520)) if inwards else ((0, 460), (d, 110)), 1.1) + 0.5 * band(saw(np.linspace(38, 46, int(d * SR)) if inwards else np.linspace(47, 34, int(d * SR)), 16), 40, 420)
    lay(a, unit(breath) * np.sin(np.pi * (T(d) / d) ** (1.5 if inwards else 0.6)) ** 1.3, gain)
heart = thud(0.5, 75, 44, 0.09)
for when in (BREATHES + 0.2, EYES + 0.1, FINDS - 0.02):
    lay(when, heart, 0.36)
    lay(when + 0.17, heart, 0.22)
# Something wakes behind the iron: two high strings a half step apart, that slide together when it has found him.
d = GRIPS - EYES
near = np.interp(T(d), (0, FINDS - EYES, FINDS - EYES + 0.1, d), (622, 600, 556, 554))
lay(EYES, unit(tone(near) + tone(np.full(len(near), 587.3)) + 0.4 * tone(2 * near) + 0.3 * band(saw(np.full(len(near), 36.7), 20), 40, 500)), 0.2, (EYES, 0), (EYES + 0.8, 0.6), (FINDS, 0.8), (FINDS + 0.1, 1.2), (GRIPS - 0.05, 0.9), (GRIPS, 0))
lay(FINDS, iron(0.5, 880, 0.12, 33), 0.1)

# ---------- The hand ----------

for k, when in enumerate(S["fingers"]):
    lay(when, iron(0.6, 520 - 55 * k, 0.1, 40 + k) + 0.6 * noise(0.6, 900, 6000) * fall(0.6, 0.008), 0.42 + 0.05 * k)
    lay(when, thud(0.3, 170, 80, 0.05), 0.35)
for k, when in enumerate(S["taps"]):
    lay(when, iron(0.5, 690, 0.09, 47) + 0.7 * noise(0.5, 1200, 7000) * fall(0.5, 0.006), 0.26 + 0.1 * k)
lay(THUMB, iron(0.7, 260, 0.16, 45) + thud(0.7, 150, 60, 0.07), 0.5)
lay(OTHER, iron(1, 205, 0.3, 50) + thud(1, 160, 55, 0.12), 0.6)
d = BURSTS - OTHER
# Metal gives way in jerks, and all the air of the room goes into the fire.
groan = band(saw(np.interp(T(d), (0, d), (62, 118)) * (1 + 0.05 * np.sign(np.sin(2 * np.pi * 17 * T(d)))), 40), 180, 2400)
lay(OTHER, unit(groan), 0.34, (OTHER, 0.2), (BURSTS - 0.05, 1), (BURSTS - 0.03, 0))
lay(DRAWS, swept(BURSTS - DRAWS, ((0, 300), (BURSTS - DRAWS, 5200)), 1.3), 0.5, (DRAWS, 0), (BURSTS - 0.06, 1), (BURSTS - 0.035, 0))

# ---------- The burst ----------

lay(BURSTS, noise(0.12, 700, 9000) * fall(0.12, 0.02), 0.9)
lay(BURSTS, thud(2.2, 150, 29, 0.6), 1.15)
lay(BURSTS, swept(2.4, ((0, 2600), (0.25, 900), (1.2, 380), (2.4, 200)), 2.2), 0.85, (BURSTS, 1), (BURSTS + 0.35, 0.7), (LOOMS, 0.3), (LOOMS + 0.6, 0.1), (COMES, 0))
lay(BURSTS, effect("collapse-burst", 0.8), 0.45)
for f, g in ((73.4, 1), (110, 0.8), (146.8, 1), (174.6, 0.8), (220, 0.6), (311.1, 0.55)):
    d = 1.5
    lay(BURSTS, band(saw(np.full(int(d * SR), f * rng.uniform(0.997, 1.003)), 18), 90, 3200) * fall(d, 0.7, 0.012), 0.16 * g)
# One door goes by, over and over; the other strikes the side of the car.
d = 0.62
lay(BURSTS + 0.05, swept(d, ((0, 500), (0.34, 1500), (d, 300)), 0.7) * (0.55 + 0.45 * np.sin(2 * np.pi * 9 * T(d))) * np.sin(np.pi * T(d) / d), 0.5)
lay(BURSTS + 0.3, iron(1.4, 150, 0.45, 61), 0.5)
lay(BURSTS + 0.62, iron(1.0, 236, 0.25, 62), 0.22)

# ---------- He stands in the fire: everything falls away under one chord that only grows ----------

d = COMES - LOOMS + 0.1
haul = band(saw(np.interp(T(d), (0, 0.2, STOOD - LOOMS, d), (52, 60, 88, 73.4)) * (1 + 0.06 * np.sin(2 * np.pi * 23 * T(d))), 40), 90, 1700)
lay(LOOMS, unit(haul), 0.34, (LOOMS, 0), (LOOMS + 0.2, 1), (STOOD, 0.9), (STOOD + 0.12, 0))
lay(LOOMS + 0.1, iron(0.9, 171, 0.25, 70), 0.3)
lay(STOOD, iron(1.2, 98, 0.5, 71) + thud(1.2, 90, 36.7, 0.3), 0.6)
for f, g, waits in ((36.7, 0.9, 0), (73.4, 1, 0), (110, 0.8, 0), (146.8, 0.9, 0.1), (207.7, 0.6, 0.3), (293.7, 0.6, 0.5), (349.2, 0.45, 0.65)):
    lay(LOOMS, band(saw(np.full(int(d * SR), f * rng.uniform(0.997, 1.003)), 22), 40, 2600), 0.13 * g, (LOOMS + waits * 0.6, 0), (STOOD + waits, 0.75), (COMES - 0.08, 1.1), (COMES, 0))
# His eyes catch, and then the fire in his belly.
for when, f in ((OPENS, 1174.7), (OPENS + 0.22, 1174.7), (OPENS + 0.27, 440)):
    lay(when, iron(0.8, f, 0.2, int(f)) + 0.5 * noise(0.8, 1500, 7000) * fall(0.8, 0.05), 0.16)
lay(COMES - 0.3, swept(0.62, ((0, 260), (0.62, 1500)), 0.9), 0.26, (COMES - 0.3, 0), (LANDS - 0.02, 1), (LANDS, 0))

# ---------- He steps out ----------

for when, gain in ((LANDS, 1.15), (S["steps"][0], 0.66), (S["steps"][1], 0.72)):
    lay(when, thud(1.2, 120, 31, 0.28), gain)
    lay(when, iron(0.9, 118, 0.3, 80) + 0.5 * noise(0.9, 300, 2500) * fall(0.9, 0.06), 0.42 * gain)
    # The springs of the car.
    lay(when + 0.05, unit(band(saw(240 + 60 * np.sin(2 * np.pi * 2.1 * T(0.7)), 9), 200, 2600)) * fall(0.7, 0.2, 0.05), 0.1 * gain)
# Brass climbs with him, by half steps.
for when, long, semis in ((LANDS, 0.7, 0), (S["steps"][0], 0.38, 1), (S["steps"][1], 0.4, 3)):
    for f, g in ((73.4, 1), (110, 0.7), (146.8, 0.9)):
        lay(when, band(saw(np.full(int(long * SR), f * 2 ** (semis / 12)), 20), 70, 1700) * fall(long, 0.4, 0.03), 0.17 * g)
# The one who stands in his way brings up his weapon: the only bright note of the scene.
lay(S["steps"][0] + 0.42, iron(0.6, 1568, 0.14, 95), 0.13)
for f in (293.7, 440, 587.3):
    lay(OVER + 0.1, band(saw(np.full(int(0.8 * SR), f), 8), 200, 3000), 0.045, (OVER + 0.1, 0), (OVER + 0.6, 1), (FACES, 0))

# ---------- He draws breath, and roars with the fire of his belly ----------

d = ROARS - FACES
lay(FACES, swept(d, ((0, 240), (d, 3600)), 1.2), 0.5, (FACES, 0), (ROARS - 0.05, 1), (ROARS - 0.02, 0))
lay(ROARS, iron(1.4, 196, 0.4, 100) + noise(1.4, 700, 9000) * fall(1.4, 0.03), 0.6)
lay(ROARS, thud(1.8, 170, 33, 0.5), 1.1)
d = 1.35
throat = saw(np.interp(T(d), (0, 0.12, 0.5, d), (58, 96, 84, 41)) * (1 + 0.1 * np.sin(2 * np.pi * 31 * T(d)) + 0.05 * np.sin(2 * np.pi * 47 * T(d))), 45)
lay(ROARS, unit(band(np.tanh(1.6 * throat), 90, 2100)) * (1 + 0.3 * noise(d, 5, 40)), 0.62, (ROARS, 0), (ROARS + 0.06, 1), (ROARS + 0.6, 0.8), (ROARS + d, 0))
lay(ROARS, swept(1.5, ((0, 3000), (0.3, 1100), (1.5, 260)), 2), 0.62, (ROARS, 0.8), (ROARS + 0.1, 1), (ROARS + 0.7, 0.6), (ROARS + 1.4, 0))
# The name: D minor on an anvil, and the iron sings as it cools.
lay(NAMES, iron(1.9, 293.7, 0.6, 101), 0.5)
lay(NAMES, thud(1.2, 150, 36.7, 0.35), 0.6)
for f, g in ((36.7, 0.8), (73.4, 1), (110, 0.8), (146.8, 1), (174.6, 0.9), (220, 0.8), (293.7, 0.7), (349.2, 0.5)):
    d = LONG - NAMES
    lay(NAMES, band(saw(np.full(int(d * SR), f * rng.uniform(0.997, 1.003)), 20), 60, 3000) * np.minimum(1, T(d) / 0.012), 0.17 * g, (NAMES, 1), (NAMES + 0.5, 0.75), (ENDS - 0.3, 0.45), (LONG - 0.05, 0))
lay(NAMES + 0.05, swept(1.3, ((0, 4500), (0.4, 7000), (1.3, 3500)), 1.4), 0.14, (NAMES + 0.05, 0), (NAMES + 0.2, 1), (ENDS, 0))

# ---------- One room for all of it, and the file ----------

room = np.random.default_rng(3).normal(size=int(1.1 * SR)) * np.exp(-T(1.1) / 0.22)
wet = np.fft.irfft(np.fft.rfft(out, 2 * N) * np.fft.rfft(unit(band(room, 180, 3800)), 2 * N), 2 * N)[:N]
dry = band(out, 28, 15000)
x = dry + 0.16 * wet * np.abs(dry).max() / np.abs(wet).max()
# The burst may be loud, but what is quiet must be heard as well.
x = np.tanh(1.15 * x / np.quantile(np.abs(x), 0.999))
x *= np.minimum(1, np.minimum(np.arange(N) / (0.02 * SR), np.arange(N)[::-1] / (0.25 * SR)))
target = os.path.join(EFFECTS, "meet-stoker.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "160k", target], input=(0.76 * x / np.abs(x).max()).astype(np.float32).tobytes(), check=True)
print(target)
