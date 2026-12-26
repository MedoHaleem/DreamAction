"""The music and the sounds of the scene in which he meets the Empty Chair, as one mono mp3.

    python scripts/levels/meets/sound/chair.py

All of it is made here from noise, strings and a few finished effects of the arena.
Its seconds are those of CHAIR in src/levels/meets/street.ts: change both together.
Needs python with numpy, and ffmpeg. The same script gives the same sound.
"""

import os
import subprocess

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
EFFECTS = os.path.normpath(os.path.join(HERE, "../../../arena/sound/effects"))

LEAVES, NEAR, EMPTY, SEAT, BOOTS, TOUCHES, EYES, HOLDS, WAKES = 1.55, 3.55, 4.75, 6.4, 7.5, 8.02, 8.36, 9.32, 9.92
DRIVES = (10.36, 10.66, 10.98, 11.2, 11.42)
STANDS, LANDS, FOLDS, LOOKS, SITS, NAME, SPRINGS, BACK, ENDS = 11.64, 12.0, 12.92, 13.2, 13.46, 13.5, 15.06, 15.46, 15.8
SINKS = SEAT + 0.34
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


def bow(f, d=None, voices=5, bright=2200):
    """A few strings on one note, or on a gliding one."""
    f = np.full(int(d * SR), float(f)) if d else f
    y = np.zeros(len(f))
    for k in range(voices):
        shake = 1 + 0.004 * np.sin(2 * np.pi * (4.6 + 0.5 * k) * np.arange(len(f)) / SR + k) + 0.003 * (k - voices / 2)
        y += 2 * ((np.cumsum(f * shake) / SR + rng.uniform()) % 1) - 1
    return unit(band(y, 60, bright))


def reed(f, d):
    """The accordion of a coffee house, from across a square."""
    t = T(d)
    y = sum(np.tanh(2.5 * np.sin(2 * np.pi * f * r * t)) for r in (1, 1.007, 2.003))
    return unit(band(y, 200, 2400)) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.09)


def decays(d, by, attack=0.001):
    t = T(d)
    return np.minimum(1, t / attack) * np.exp(-t / by)


def drum(f, d=0.9, by=0.2):
    return tone(f * (1 + 1.6 * np.exp(-T(d) / 0.028))) * decays(d, by)


def wood(f, d=0.35, by=0.045):
    """A knock on hollow wood."""
    return unit(sum(g * tone(f * r, d) * decays(d, by / r**0.6) for r, g in ((1, 1), (2.31, 0.7), (3.87, 0.5), (5.6, 0.3))) + 0.5 * band(rng.normal(size=int(d * SR)), 500, 5000) * decays(d, 0.006))


def loaded(name, pitch=1.0):
    run = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(EFFECTS, name + ".mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    x = np.frombuffer(run.stdout, np.float32).astype(float)
    return unit(np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x))


out, wet = np.zeros(N), np.zeros(N)


def lay(at, gain, x, room=0.0):
    a = int(at * SR)
    x = x[: max(0, N - a)] * gain
    out[a : a + len(x)] += x
    wet[a : a + len(x)] += x * room


def fit(at, gain, x, *points, room=0.0):
    """Laid down at `at`, under an envelope in seconds of the scene."""
    lay(at, gain, x * np.interp(at + np.arange(len(x)) / SR, [p[0] for p in points], [p[1] for p in points]), room)


def swish(d, low, high):
    """One stroke of a dry brush: hairs that catch on the canvas."""
    hairs = 0.55 + 0.45 * np.interp(T(d), np.linspace(0, d, int(d * 90) + 2), rng.uniform(0, 1, int(d * 90) + 2))
    return swept(d, ((0, low), (d * 0.6, high), (d, low * 1.3)), 1.1) * hairs * np.sin(np.pi * (T(d) / d) ** 0.7) ** 1.3


# A square at night: wind, and a slow waltz from the coffee house, in D minor.
fit(0, 0.10, swept(EMPTY, ((0, 300), (1.4, 420), (3.4, 1100), (4.7, 2400)), 1.7), (0, 0.3), (0.5, 0.7), (LEAVES, 0.8), (NEAR, 1.5), (4.55, 3.0), (EMPTY - 0.02, 0))
WALTZ = ((0.12, 440), (0.6, 698.5), (0.98, 659.3), (1.3, 587.3))
for at, f in WALTZ:
    lay(at, 0.12, reed(f, 0.42), 0.5)
for at, f in ((0.12, 146.8), (0.6, 220), (0.98, 220), (1.3, 146.8)):
    lay(at, 0.09, reed(f, 0.24), 0.5)
# Its last note is drawn out of the air with the paint, down and down.
d = EMPTY - LEAVES
falls = curve(d, (0, 587.3), (0.5, 580), (1.8, 392), (d, 98))
fit(LEAVES, 0.20, bow(falls, bright=2600), (LEAVES, 0), (LEAVES + 0.4, 0.5), (NEAR, 0.9), (4.5, 1.1), (EMPTY - 0.03, 0), room=0.3)
fit(LEAVES, 0.17, bow(falls * 0.749, bright=1800), (2.2, 0), (NEAR, 0.8), (4.5, 1), (EMPTY - 0.03, 0), room=0.3)
climbs = curve(d, (0, 73.4), (2, 82), (d, 146.8))
fit(LEAVES, 0.26, bow(climbs, bright=600), (LEAVES, 0), (2.6, 0.5), (NEAR, 0.9), (4.55, 1.1), (EMPTY - 0.03, 0))
lay(LEAVES, 0.5, drum(55, 1.1, 0.26), 0.4)
lay(NEAR, 0.34, drum(62, 0.8, 0.2), 0.3)
# Each stroke that comes off the world is heard, and they come faster.
at = LEAVES
while at < EMPTY - 0.4:
    u = (at - LEAVES + 0.3) / (EMPTY - LEAVES - 0.1)
    d = rng.uniform(0.22, 0.42)
    low = rng.uniform(500, 1500) * (1 + u)
    lay(at, (0.07 + 0.13 * u) * rng.uniform(0.6, 1), swish(d, low, low * rng.uniform(2, 4)), 0.15)
    at += rng.uniform(0.5, 1) * (0.24 - 0.19 * u**0.8)

# White. After so much there is only one thin tone, which was perhaps there before.
fit(EMPTY, 0.030, tone(1760, HOLDS - EMPTY + 1.05) + 0.6 * tone(1767, HOLDS - EMPTY + 1.05), (EMPTY, 0), (EMPTY + 0.5, 0.6), (SEAT, 0.8), (HOLDS, 0.9), (DRIVES[0] - 0.1, 1.5), (DRIVES[0] - 0.06, 0), room=0.4)
# A brush draws a long shadow, slowly; under it one low string.
d = SEAT - EMPTY - 0.4
fit(EMPTY + 0.35, 0.10, swept(d, ((0, 700), (d, 1500)), 1.2) * (0.6 + 0.4 * np.abs(tone(7, d))), (EMPTY + 0.35, 0), (EMPTY + 0.6, 0.8), (SEAT - 0.25, 1), (SEAT - 0.08, 0))
fit(EMPTY + 0.6, 0.13, bow(73.4, 5.4, bright=420), (EMPTY + 0.6, 0), (SEAT, 0.45), (SINKS, 0.7), (HOLDS, 0.9), (DRIVES[0] - 0.12, 1.2), (DRIVES[0] - 0.07, 0), room=0.3)
# Somebody sits down: straw, old wood, and a small weight.
for k in range(46):
    since = rng.exponential(0.11) if k < 34 else 0.42 + rng.exponential(0.1)
    lay(SINKS - 0.04 + since, rng.uniform(0.04, 0.16), band(rng.normal(size=int(0.02 * SR)), rng.uniform(900, 2500), 7000) * decays(0.02, rng.uniform(0.001, 0.005)) * 0.6, 0.3)
d = 0.5
creak = np.tanh(3 * tone(curve(d, (0, 190), (0.2, 250), (0.34, 215), (d, 170)) * (1 + 0.12 * tone(37, d)))) * (tone(curve(d, (0, 26), (d, 11))) > 0.3)
fit(SINKS - 0.02, 0.16, unit(band(creak, 350, 2600)), (SINKS, 0), (SINKS + 0.06, 1), (SINKS + 0.3, 0.5), (SINKS + 0.46, 0), room=0.35)
lay(SINKS, 0.34, drum(68, 0.5, 0.11), 0.3)
# Nobody breathes out.
fit(SINKS + 0.1, 0.13, swept(0.8, ((0, 1500), (0.3, 1050), (0.8, 420)), 0.9), (SINKS + 0.1, 0), (SINKS + 0.24, 1), (SINKS + 0.85, 0), room=0.3)
# A hand of shadow comes to his boots, closes, and pulls his own shadow from under him. His heart is heard.
d = TOUCHES - BOOTS
fit(BOOTS, 0.16, swept(d, ((0, 500), (d, 1900)), 1.0) * (0.55 + 0.45 * np.abs(tone(11, d))), (BOOTS, 0.1), (TOUCHES - 0.08, 1), (TOUCHES, 0))
for k in range(5):
    lay(TOUCHES - 0.04 + 0.014 * k, 0.17 + 0.03 * k, wood(190 - 14 * k, 0.2, 0.025), 0.5)
lay(TOUCHES, 0.34, drum(60, 0.4, 0.07), 0.3)
# His soles scrape over the canvas, as he is jerked forward and slides back.
fit(TOUCHES + 0.01, 0.15, swept(0.3, ((0, 2400), (0.3, 900)), 1.0), (TOUCHES, 0.6), (TOUCHES + 0.05, 1), (TOUCHES + 0.3, 0))
fit(TOUCHES + 0.03, 0.30, swept(0.34, ((0, 2600), (0.3, 420), (0.34, 400)), 1.0), (TOUCHES + 0.03, 0.1), (TOUCHES + 0.26, 1), (TOUCHES + 0.34, 0), room=0.2)
lay(EYES, 0.22, drum(58, 0.5, 0.1), 0.4)
lay(TOUCHES, 0.10, bow(155.6, 0.95, bright=900) * np.sin(np.pi * T(0.95) / 0.95), 0.4)
for at, g in ((EYES + 0.16, 0.8), (EYES + 0.36, 0.5), (EYES + 0.72, 0.9), (EYES + 0.9, 0.55), (HOLDS + 0.12, 1), (HOLDS + 0.3, 0.6)):
    lay(at, 0.34 * g, drum(48, 0.4, 0.075))
# The shadow slides back to the chair, and climbs up behind it like ink.
fit(WAKES - 0.06, 0.24, swept(0.3, ((0, 420), (0.3, 2100)), 0.9), (WAKES - 0.06, 0), (WAKES + 0.2, 1), (WAKES + 0.24, 0))
fit(WAKES + 0.14, 0.20, swept(0.36, ((0, 500), (0.36, 3000)), 0.8) * (0.6 + 0.4 * np.abs(tone(31, 0.36))), (WAKES + 0.14, 0.2), (WAKES + 0.4, 1), (DRIVES[0] - 0.05, 0))
# What sat there stands up: a groan that climbs out of the ground, and the chair chatters before it.
d = DRIVES[0] - WAKES - 0.03
fit(WAKES, 0.42, bow(curve(d, (0, 41.2), (d, 110)), bright=900), (WAKES, 0), (WAKES + 0.2, 0.5), (DRIVES[0] - 0.06, 1), (DRIVES[0] - 0.035, 0), room=0.3)
fit(WAKES, 0.26, swept(d, ((0, 180), (d, 1300)), 1.4), (WAKES, 0), (DRIVES[0] - 0.06, 1), (DRIVES[0] - 0.035, 0))
at, gap = WAKES + 0.04, 0.09
while at < DRIVES[0] - 0.05:
    lay(at, 0.05 + 0.2 * (at - WAKES), wood(rng.uniform(560, 760), 0.08, 0.012), 0.25)
    at, gap = at + gap, max(0.024, gap * 0.86)

# It leaps up twice where it stood, and strides three times towards him, on D, D, F, A flat and A.
for k, (at, f) in enumerate(zip(DRIVES, (73.4, 73.4, 87.3, 103.8, 110))):
    g = 0.7 + 0.075 * k
    lay(at, 0.80 * g, drum(50 - 2 * k, 0.7, 0.13), 0.4)
    lay(at, 0.55 * g, wood(128 - 8 * k, 0.4, 0.06), 0.5)
    lay(at, 0.30 * g, loaded("stone-1" if k % 2 else "stone-2", 0.8), 0.2)
    lay(at, 0.34 * g, bow(f, 0.34, 6, 1500) * decays(0.34, 0.16, 0.004), 0.3)
    lay(at, 0.34 * g, bow(f * 2.0, 0.34, 6, 2600) * decays(0.34, 0.12, 0.004), 0.3)
    lay(at + 0.02, 0.16, swish(0.3, 900, 3800), 0.2)
# Between the first two its legs stretch, wood that is bent; after the second the brown runs up it and it drinks the ink.
d = DRIVES[1] - DRIVES[0] - 0.04
bends = np.tanh(3 * tone(curve(d, (0, 150), (0.12, 330), (d, 520)) * (1 + 0.1 * tone(41, d)))) * (tone(curve(d, (0, 34), (d, 70))) > 0.1)
fit(DRIVES[0] + 0.04, 0.26, unit(band(bends, 300, 3400)), (DRIVES[0] + 0.04, 0.4), (DRIVES[1] - 0.06, 1), (DRIVES[1], 0), room=0.35)
for k in range(9):
    lay(DRIVES[0] + 0.05 + 0.026 * k, 0.12, wood(420 + 60 * k, 0.09, 0.012), 0.3)
fit(DRIVES[1] + 0.03, 0.26, swept(0.22, ((0, 3200), (0.22, 500)), 0.9), (DRIVES[1] + 0.03, 0.3), (DRIVES[1] + 0.16, 1), (DRIVES[2] - 0.01, 0))
# It is gone out of the picture. He is alone for the third part of a second, and something falls.
lay(DRIVES[4] + 0.04, 0.30, loaded("boss-creak-1", 0.72)[: int(0.22 * SR)] * np.linspace(1, 0, int(0.22 * SR)), 0.2)
d = LANDS - STANDS
fit(STANDS, 0.34, swept(d, ((0, 3400), (d, 300)), 0.9), (STANDS, 0.05), (STANDS + 0.12, 0.25), (LANDS - 0.03, 1), (LANDS - 0.012, 0))
fit(STANDS, 0.16, bow(curve(d, (0, 830), (d, 207)), bright=3000), (STANDS, 0.1), (LANDS - 0.03, 1), (LANDS - 0.012, 0))

# It lands, and the strings go round with the sky.
lay(LANDS, 1.05, drum(41, 1.5, 0.34), 0.5)
lay(LANDS, 0.55, wood(92, 0.6, 0.09), 0.6)
lay(LANDS, 0.42, loaded("boss-land", 0.92), 0.25)
lay(LANDS, 0.35, band(rng.normal(size=int(0.5 * SR)), 300, 6000) * decays(0.5, 0.07) * 0.4, 0.5)
d = LOOKS - LANDS + 0.5
for f, g in ((73.4, 1), (110, 0.8), (146.8, 1), (174.6, 0.9), (220, 0.8), (293.7, 0.8), (415.3, 0.5)):
    fit(LANDS, 0.19 * g, bow(f, d, 6, 2400), (LANDS, 1), (LANDS + 0.35, 0.75), (LOOKS, 0.5), (LANDS + d, 0), room=0.4)
whirl = 293.7 * 2 ** (np.array((0, 3, 7, 12, 15, 12, 7, 3, 1, 4, 8, 13, 16, 13, 8, 4)) / 12)
at, k = LANDS + 0.06, 0
while at < LOOKS + 0.35:
    g = 1 - 0.75 * max(0, at - LOOKS + 0.35) / 0.7
    lay(at, 0.20 * g, bow(whirl[k % 16], 0.12, 3, 4200) * decays(0.12, 0.06, 0.004), 0.45)
    at, k = at + 0.066, k + 1
fit(LANDS, 0.20, swept(ENDS - LANDS, ((0, 900), (0.5, 1900), (1.1, 700), (1.7, 1300), (3.7, 520)), 1.3), (LANDS, 0.5), (LANDS + 0.3, 1), (LOOKS, 0.5), (15, 0.45), (ENDS - 0.1, 0), room=0.2)

# It folds itself down out of its own height: old wood gives, joint after joint, and it sits.
lay(FOLDS + 0.04, 0.40, loaded("boss-creak-1", 0.8)[: int(0.5 * SR)] * np.linspace(1, 0.2, int(0.5 * SR)), 0.3)
fit(FOLDS + 0.06, 0.22, bow(curve(SITS - FOLDS, (0, 220), (SITS - FOLDS, 73.4)), bright=1500), (FOLDS + 0.06, 0), (FOLDS + 0.3, 1), (SITS, 0.1), room=0.3)
for k in range(8):
    lay(FOLDS + 0.12 + 0.052 * k, 0.16 + 0.015 * k, wood(330 - 24 * k, 0.16, 0.024), 0.35)
lay(SITS - 0.02, 0.42, drum(50, 0.7, 0.13), 0.35)
# It leans down to him. What looks at him has no voice: a chord sinks, and air goes in where a face should be.
d = LONG - LOOKS
lean = curve(d, (0, 1), (0.9, 0.944), (d, 0.944))
for f, g in ((77.8, 1), (116.5, 0.7), (155.6, 0.8), (164.8, 0.5)):
    fit(LOOKS, 0.17 * g, bow(f * lean, bright=1100), (LOOKS, 0), (LOOKS + 0.3, 0.8), (14.9, 0.9), (ENDS - 0.1, 0.35), (LONG - 0.05, 0), room=0.35)
lay(LOOKS + 0.05, 0.26, loaded("boss-creak-2", 0.62), 0.4)
fit(LOOKS + 0.2, 0.17, swept(1.0, ((0, 380), (0.9, 1500), (1, 1500)), 0.7), (LOOKS + 0.2, 0), (LOOKS + 0.95, 1), (LOOKS + 1.15, 0), room=0.3)
# Its name is written with one stroke, and the waltz comes back, low and wrong.
lay(NAME - 0.1, 0.34, swish(0.85, 700, 2600), 0.25)
lay(NAME, 0.42, drum(52, 0.9, 0.2), 0.4)
for at, f in ((NAME + 0.02, 220), (NAME + 0.42, 349.2), (NAME + 0.74, 329.6), (NAME + 1.02, 277.2)):
    lay(at, 0.20, wood(f, 0.7, 0.16), 0.6)
    lay(at, 0.12, bow(f, 0.5, 4, 1800) * decays(0.5, 0.22, 0.02), 0.5)
# His weapon comes up; it springs back and stands.
lay(SPRINGS, 0.26, swish(0.42, 500, 2400), 0.2)
lay(SPRINGS + 0.12, 0.14, wood(1250, 0.08, 0.01), 0.3)
lay(BACK, 0.55, drum(52, 0.8, 0.17), 0.35)
lay(BACK, 0.34, wood(118, 0.4, 0.06), 0.5)

# The same room for all: a square between high houses. In the white it is a very empty one.
t = T(1.7)
walls = band(rng.normal(size=len(t)) * np.exp(-t / 0.34), 180, 4200)
size = 1 << int(np.ceil(np.log2(N + len(walls))))
echo = np.fft.irfft(np.fft.rfft(wet, size) * np.fft.rfft(walls, size), size)[:N]
echo *= 0.3 * np.sqrt(np.mean(wet**2)) / np.sqrt(np.mean(echo**2))
# As the paint is gone there is no echo of it left, and none before the first leg comes down.
hush = np.interp(np.arange(N) / SR, (0, EMPTY - 0.02, EMPTY + 0.12, EMPTY + 0.4, DRIVES[0] - 0.1, DRIVES[0] - 0.03, DRIVES[0], LONG), (1, 1, 0.12, 1, 1, 0.1, 1, 1))
full = band(out + echo * hush, 32, 13000)
full = np.tanh(1.55 * full)
full *= np.interp(np.arange(N) / SR, (0, 0.05, LONG - 0.35, LONG - 0.01), (0, 1, 1, 0))
full = unit(full) * 0.89

made = os.path.join(EFFECTS, "meet-chair.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-b:a", "160k", made], input=full.astype(np.float32).tobytes(), check=True)
print(made)
