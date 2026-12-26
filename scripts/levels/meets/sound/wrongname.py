"""The music and the sounds of the scene in which he meets the Wrong Name, as one mono mp3.

    python scripts/levels/meets/sound/wrongname.py

A bell on a counter, tubes that go out, drawers, paper, and a figure of three voices that winds up like the swarm. All of it
is made here, with a few finished effects of the arena mixed in.
Its seconds are those of CALL in src/levels/meets/pharmacy.ts and of TYPES in pharmacy-name.ts: change them together.
Needs python with numpy, and ffmpeg. The same script gives the same sound.
"""

import os
import subprocess

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
EFFECTS = os.path.normpath(os.path.join(HERE, "../../../arena/sound/effects"))

RINGS, LAMPS, DRAWERS = (0.45, 1.2), (0.5, 2.0), (2.25, 2.5, 2.72)
ABOVE, FACE, BELOW, STOPS, STILL = 4.25, 5.2, 6.05, 7.25, 7.5
LIES, STRUCK, BURSTS, CLENCH = 8.66, 8.94, 9.4, 10.15
# Feet, trunk, shoulders, arms, head.
STACKS, BOTTLE, TURNS, FACES = (10.36, 10.65, 10.88, 11.07, 11.24), 10.98, 11.34, 11.58
REARS, UP, SLAMS, LEANS, FISTS, OVER = 11.82, 12.14, 12.44, 13.0, (13.12, 13.3), 13.72
BACK, LANDS, ENDS = 14.72, 15.02, 15.7
HERS, EACH, CROSSED, WRONG, RIGHT, KEY = OVER - 0.12, 0.04, OVER + 0.22, OVER + 0.36, OVER + 0.56, 0.04
NAME = "THE WRONG NAME"
LONG = ENDS + 0.7
N = int(LONG * SR)
rng = np.random.default_rng(1893)


def T(d):
    return np.arange(int(d * SR)) / SR


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


def noise(d):
    return rng.normal(size=int(d * SR))


def band(x, low, high, soft=0.25):
    """Keeps what lies between two frequencies, with soft edges."""
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(x) / (1 + (low / f) ** (2 / soft)) / (1 + (f / high) ** (2 / soft)), len(x))


def swept(d, points, wide=1.2):
    """Noise through a filter that moves: `points` are seconds and hertz."""
    x, size, hop = rng.normal(size=int(d * SR) + 4096), 2048, 512
    y, window, f = np.zeros(len(x)), np.hanning(size), np.fft.rfftfreq(size, 1 / SR) + 1
    for a in range(0, len(x) - size, hop):
        middle = np.exp(np.interp(a / SR, [p[0] for p in points], np.log([p[1] for p in points])))
        y[a : a + size] += window * np.fft.irfft(np.fft.rfft(x[a : a + size] * window) * np.exp(-((np.log2(f / middle) / wide) ** 2) * 3), size)
    return unit(y[: int(d * SR)])


def tone(f, d):
    return np.sin(2 * np.pi * np.cumsum(np.full(int(d * SR), 1.0) * f) / SR)


def saw(f, d, phase=0.0):
    return 2 * ((np.cumsum(np.full(int(d * SR), 1.0) * f) / SR + phase) % 1) - 1


def decay(d, half, rise=0.001):
    t = T(d)
    return np.minimum(1, t / rise) * np.exp(-t * 0.693 / half) * np.minimum(1, (d - t) / 0.01)


def load(name, pace=1.0):
    """A finished effect; a pace below 1 makes it deeper and longer."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(EFFECTS, name + ".mp3"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    return unit(np.interp(np.arange(0, len(x) - 1, pace), np.arange(len(x)), x))


def lay(bus, x, at, g=1.0):
    a = int(at * SR)
    x = x[: max(0, len(bus) - a)]
    bus[a : a + len(x)] += g * x


def shape(*points):
    return np.interp(np.arange(N) / SR, [p[0] for p in points], [p[1] for p in points])


# ---------- What sounds


def ding(d=1.8, pace=1.0, bright=1.0):
    """The bell on the counter: a small brass bowl, its parts a little out of tune with each other."""
    parts = ((2350, 1, 0.42), (2362, 0.7, 0.4), (4870, 0.55 * bright, 0.2), (6480, 0.4 * bright, 0.12), (8900, 0.28 * bright, 0.07), (1175, 0.25, 0.3))
    x = sum(g * tone(f * pace, d) * decay(d, half / pace**0.8, 0.0006) for f, g, half in parts)
    lay(x, unit(band(noise(0.02), 2500, 9000)) * decay(0.02, 0.003, 0.0003), 0, 0.7)
    return unit(x)


def knock(f, d=0.16, hollow=0.5):
    """A box or a drawer that comes home: card and wood, with a little air inside."""
    x = tone(f * (1 + 0.5 * np.exp(-T(d) * 60)), d) * decay(d, 0.03) + hollow * unit(band(noise(d), f * 2, f * 7)) * decay(d, 0.012, 0.0005)
    return unit(x + 0.35 * tone(f * 2.7, d) * decay(d, 0.014))


def slides(d=0.13, high=1.0):
    """A small drawer: wood that rubs, and the stop."""
    rub = swept(d, ((0, 700 * high), (d, 1900 * high)), 0.9) * np.linspace(0.3, 1, int(d * SR))
    return np.concatenate([0.4 * rub, knock(230 * high, 0.14)])


def paper(d=0.3, high=1.0):
    """One slip in the air: it flaps."""
    t = T(d)
    beats = np.abs(np.sin(2 * np.pi * (rng.uniform(9, 16) * t + 3 * t * t) + rng.uniform(0, 6))) ** 3
    return unit(band(noise(d), 1500 * high, 6500 * high) * beats * np.sin(np.pi * t / d) ** 0.8)


def boom(d=1.4, low=38):
    return unit(tone(low + 70 * np.exp(-T(d) * 16), d) * decay(d, 0.24, 0.002) + 0.35 * band(noise(d), 40, 300) * decay(d, 0.09))


def pluck(f, d=0.5, half=0.1):
    return unit(sum(tone(f * k * (1 + 0.0004 * k * k), d) * decay(d, half / k**0.7) / k for k in range(1, 6)))


def horns(notes, d, dark=1400):
    x = sum(saw(f * r, d, rng.uniform()) for f in notes for r in (0.9965, 1, 1.0045))
    return unit(np.tanh(1.6 * band(unit(x), 45, dark)))


def key(i, his=False):
    """A typewriter: the lever, and the letter that strikes the paper."""
    x = np.zeros(int(0.11 * SR))
    lay(x, unit(band(noise(0.05), 1700, 7500)) * decay(0.05, 0.005, 0.0004), 0)
    lay(x, knock(330 + 40 * (i % 3) - (90 if his else 0), 0.05), 0, 0.9)
    lay(x, unit(band(noise(0.03), 3000, 9000)) * decay(0.03, 0.004), 0.03, 0.3)
    return unit(x)


def scratch(d, low):
    return unit(band(noise(d), low, 7000) * (0.6 + 0.4 * tone(95, d))) * np.interp(T(d) / d, (0, 0.12, 0.75, 1), (0, 1, 0.8, 0))


def hall(x, d=1.7, wet=0.25, seed=5):
    """The round hall under the glass answers."""
    tail = band(np.random.default_rng(seed).normal(size=int(d * SR)) * np.exp(-T(d) * 5.2 / d), 180, 5200)
    tail[: int(0.012 * SR)] = 0
    size = len(x) + len(tail)
    return x + wet * np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(tail / np.sqrt((tail**2).sum()), size), size)[: len(x)]


# ---------- Until everything stops


def before():
    bus = np.zeros(N)
    # The tubes hum, and lose a voice with every one that goes out.
    d = LAMPS[1] + 0.1
    hum = np.tanh(2 * tone(100, d)) + 0.5 * tone(200, d) + 0.25 * tone(1200, d) * (0.6 + 0.4 * tone(100, d))
    lay(bus, unit(hum) * np.interp(T(d), (0, 0.3, LAMPS[0], LAMPS[1], d), (0.3, 0.5, 0.5, 0.12, 0)), 0, 0.2)
    for i, at in enumerate(RINGS):
        lay(bus, ding(), at, 0.62 + 0.3 * i)
    for i, at in enumerate(np.linspace(*LAMPS, 7)):
        lay(bus, knock(150 - 8 * i, 0.2, 0.9), at, 0.5 + 0.07 * i)
        lay(bus, unit(band(noise(0.05), 2500, 9000)) * decay(0.05, 0.006), at - 0.03, 0.2)
        lay(bus, tone(np.geomspace(420 - 30 * i, 60, int(0.3 * SR)), 0.3) * decay(0.3, 0.07), at, 0.25)
    lay(bus, boom(1.2, 34), LAMPS[1], 0.7)
    # Drawers: one, one more, and hundreds that run round the hall, as in `waveAt`.
    # The first has been creeping open for a while.
    d = 0.34
    lay(bus, load("boss-creak-2", 1.4)[: int(d * SR)] * np.linspace(0.3, 1, int(d * SR)), DRAWERS[0] - d, 0.3)
    lay(bus, slides(0.13), DRAWERS[0] - 0.02, 0.6)
    lay(bus, slides(0.13, 1.25), DRAWERS[1] - 0.02, 0.6)
    for i in range(170):
        at = DRAWERS[2] + 1.55 * (i / 169) ** 0.7 + rng.uniform(0, 0.12)
        near = np.exp(-(((at - (ABOVE - 0.15)) / 0.4) ** 2))
        lay(bus, slides(0.05, rng.uniform(0.75, 1.7)), at, (0.09 + 0.17 * near) * rng.uniform(0.6, 1))
    # Paper: more and more of it, until it is one wind.
    for _ in range(330):
        at = DRAWERS[1] + 0.1 + (STOPS - DRAWERS[1] - 0.3) * rng.uniform() ** 0.75
        lay(bus, paper(rng.uniform(0.16, 0.4), rng.uniform(0.7, 1.5)), at, 0.075 * rng.uniform(0.4, 1) * np.interp(at, (2.5, 4, 5.5, 7.2), (0.8, 1, 1.2, 1.6)))
    d = STOPS - DRAWERS[2]
    t = T(d) + DRAWERS[2]
    wind = swept(d, ((0, 300), (0.9, 900), (2.2, 600), (3.3, 1100), (d, 2600)))
    gusts = 0.72 + 0.28 * np.sin(2 * np.pi * np.cumsum(np.interp(t, (2.7, 5.5, STOPS), (0.7, 1.6, 5))) / SR)
    lay(bus, wind * gusts * np.interp(t, (2.7, 4.1, 5.2, STOPS), (0, 0.6, 0.6, 1)), DRAWERS[2], 0.34)
    # The figure of the swarm: three voices a third of a turn apart, that wind up faster and never arrive.
    scale = 82.41 * 2 ** (np.array((0, 3, 7, 10, 12, 15, 19, 22)) / 12)
    at, i = ABOVE, 0
    while at < STOPS - 0.02:
        u = (at - ABOVE) / (STOPS - ABOVE)
        for voice in range(3):
            step = (i + voice * 8) % 24
            f = scale[step % 8] * 2 ** (step // 8 + 1)
            lay(bus, pluck(f, 0.45, 0.07 + 0.05 * (1 - u)), at, (0.1 + 0.16 * u) * np.sin(np.pi * (step + 0.5) / 24))
        i += 1
        at += np.interp(u, (0, 0.6, 1), (0.15, 0.095, 0.05))
    # Below it the low strings, and one line that climbs as the camera looks up.
    d = STOPS - LAMPS[1]
    lay(bus, horns((41.2, 82.4, 123.5), d, 420) * np.interp(T(d) + LAMPS[1], (2.0, 2.8, 4.2, 6.1, STOPS), (0, 0.35, 0.5, 0.75, 1)), LAMPS[1], 0.3)
    d = STOPS - FACE
    u = T(d) / d
    climb = horns((164.8 * 2 ** (19 / 12 * u**1.8), 247 * 2 ** (17 / 12 * u**1.8)), d, 2600) * (0.7 + 0.3 * tone(np.linspace(6, 15, len(u)), d))
    lay(bus, climb * u**1.4, FACE, 0.42)
    for at, g in ((ABOVE, 0.6), (FACE, 0.45), (BELOW, 0.6)):
        lay(bus, boom(1.0, 41), at, g)
    # It grows to the last moment, and stops all at once.
    return hall(bus, wet=0.22) * shape((0, 1), (ABOVE, 0.85), (FACE, 1), (STOPS - 0.012, 1.9), (STOPS + 0.02, 0.06), (STOPS + 0.35, 0), (LONG, 0))


# ---------- The breath that is held


def held():
    bus = np.zeros(N)
    lay(bus, knock(90, 0.12, 0.9), STOPS, 0.35)
    # Nothing but one thin note, as after a loud noise, and one slip that comes down.
    d = BURSTS - STOPS
    lay(bus, tone(3951, d) * np.interp(T(d), (0, 0.3, 1.2, d), (0, 1, 0.6, 0.2)), STOPS, 0.012)
    # The one that falls has a voice: five notes down, as far off as a music box.
    for i, f in enumerate((1976, 1480, 1319, 988, 740)):
        lay(bus, pluck(f, 0.9, 0.22), STILL + 0.06 + 0.23 * i, 0.075)
    for at, g in ((7.62, 0.5), (7.9, 0.6), (8.18, 0.7), (8.42, 0.8)):
        lay(bus, paper(0.24, 0.8), at, 0.1 * g)
    lay(bus, unit(band(noise(0.05), 900, 5000)) * decay(0.05, 0.008), LIES, 0.2)
    lay(bus, scratch(0.16, 1400), STRUCK, 0.42)
    # The pile shivers: something draws breath.
    d = BURSTS - STRUCK - 0.05
    breath = swept(d, ((0, 200), (d, 1800)), 1.4) * (T(d) / d) ** 2.5 + 0.7 * tone(np.geomspace(35, 75, int(d * SR)), d) * (T(d) / d) ** 2
    lay(bus, unit(breath) * np.minimum(1, (d - T(d)) / 0.012), STRUCK + 0.05, 0.4)
    return hall(bus, wet=0.3)


# ---------- He comes


def after():
    bus = np.zeros(N)
    # The swarm closes: one long pull inwards, round and round, faster and faster.
    lay(bus, boom(1.2, 40), BURSTS, 0.7)
    lay(bus, load("boss-rise", 0.8)[: int((CLENCH - BURSTS) * SR)], BURSTS, 0.4)
    d = CLENCH - BURSTS
    u = T(d) / d
    turns = 0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(3 + 15 * u**2) / SR)
    lay(bus, swept(d, ((0, 260), (d * 0.6, 900), (d, 4200)), 1.3) * turns * u**1.4, BURSTS, 0.85)
    lay(bus, horns((82.4 * 2 ** (u**2), 123.5 * 2 ** (u**2), 174.6 * 2 ** (u**2)), d, 2400) * u**1.5, BURSTS, 0.5)
    # A fist.
    lay(bus, load("collapse-burst", 0.75), CLENCH, 0.5)
    lay(bus, boom(1.8, 33), CLENCH, 1)
    lay(bus, unit(band(noise(0.7), 200, 6000)) * decay(0.7, 0.07), CLENCH, 0.5)
    # E minor, then a step up with every blow, B with its fifth raised under the arm, and E minor again with the whole weight.
    chords = ((SLAMS, 0.62, (41.2, 20.6, 82.4, 164.8), 0.6), (FISTS[1], 1.45, (32.7, 65.4, 98, 130.8, 155.6), 0.5), (LANDS, 1.2, (41.2, 82.4, 123.5, 196), 0.42))
    for at, d, notes, much in chords:
        lay(bus, horns(notes, d, 1700) * np.interp(T(d), (0, 0.02, d * 0.5, d), (0, 1, 0.6, 0)), at, much)
    # Five blows, each sooner and higher than the last: card, wood, and a horn on top of it.
    for i, at in enumerate(STACKS):
        root = 41.2 * 2 ** ((0, 3, 5, 7, 12)[i] / 12)
        lay(bus, swept(0.2, ((0, 500), (0.2, 3000))) * np.linspace(0, 1, int(0.2 * SR)) ** 2, at - 0.2, 0.3)
        lay(bus, boom(0.5, 46 + 4 * i), at, 0.62 + 0.07 * i)
        lay(bus, horns((root, root * 2, root * 3, root * 4), 0.3, 1500 + 300 * i) * np.interp(T(0.3), (0, 0.01, 0.12, 0.3), (0, 1, 0.5, 0)), at, 0.42 + 0.05 * i)
        for k in range(3):
            lay(bus, knock(92 * 2 ** (i / 6) * (1 + 0.35 * k), 0.24, 0.8), at - 0.03 * k, 0.6 - 0.14 * k)
    lay(bus, load("stone-1", 0.8), STACKS[4], 0.55)
    # Under it all the paper drops dead: a dry rain on the floor, that is soon over.
    for _ in range(150):
        lay(bus, unit(band(noise(0.03), 700, 4200)) * decay(0.03, 0.005), STACKS[4] + 0.2 + 0.75 * rng.beta(2.2, 2.6), 0.13 * rng.uniform(0.4, 1))
    # The bottle, with pills in it.
    lay(bus, unit(sum(g * tone(f, 0.5) * decay(0.5, half) for f, g, half in ((1720, 1, 0.06), (2910, 0.7, 0.04), (4630, 0.5, 0.03)))), BOTTLE, 0.3)
    for _ in range(14):
        lay(bus, unit(band(noise(0.02), 2500, 8000)) * decay(0.02, 0.003), BOTTLE + 0.02 + rng.exponential(0.09), 0.16)
    # The head turns round, card on card, and stops with a knock.
    d = FACES - TURNS + 0.06
    lay(bus, load("boss-creak-1", 1.1)[: int(d * SR)], TURNS - 0.06, 0.6)
    lay(bus, knock(120, 0.2, 0.9), FACES, 0.55)
    # The arm goes up. Nothing, for a moment. Then the bell is struck as nobody has struck it before.
    d = UP - REARS
    lay(bus, load("boss-creak-2", 0.9)[: int(d * SR)] * np.linspace(1, 0.3, int(d * SR)), REARS, 0.55)
    lay(bus, horns((61.7, 92.5, 123.5 * 2 ** (T(d) / d * 7 / 12)), d, 1500) * np.interp(T(d) / d, (0, 0.8, 1), (0.2, 1, 0)), REARS, 0.42)
    d = 0.15
    lay(bus, swept(d, ((0, 700), (d, 3200)), 1.3) * (T(d) / d) ** 1.6, SLAMS - d, 0.55)
    lay(bus, load("boss-land", 0.9), SLAMS, 0.6)
    lay(bus, boom(1.8, 31), SLAMS, 0.95)
    for pace, d, g in ((1, 1.6, 0.6), (0.5, 1.8, 0.5), (0.25, 2.4, 0.75), (0.126, 2.4, 0.5)):
        lay(bus, ding(d, pace, 1.4 if pace < 1 else 1), SLAMS, g)
    # Its ring runs out through all the paper.
    d = 0.75
    lay(bus, swept(d, ((0, 5200), (d, 1100)), 1.1) * np.sin(np.pi * np.sqrt(T(d) / d)) * (0.7 + 0.3 * tone(23, d)), SLAMS + 0.03, 0.34)
    # The hall shakes: iron and wood, and grit that comes down from the glass.
    d = 0.55
    lay(bus, unit(band(noise(d), 45, 260) * (0.6 + 0.4 * tone(17, d))) * decay(d, 0.16, 0.02), SLAMS + 0.04, 0.5)
    for _ in range(46):
        since = rng.exponential(0.14)
        lay(bus, knock(rng.uniform(150, 300), 0.08, 0.8), SLAMS + 0.04 + min(since, 0.5), 0.14 * np.exp(-since * 3))
    # A fist to his left, a fist to his right.
    for i, at in enumerate(FISTS):
        lay(bus, swept(0.12, ((0, 400), (0.12, 1800))) * np.linspace(0, 1, int(0.12 * SR)) ** 2, at - 0.12, 0.35)
        lay(bus, load("boss-land", 1.05 - 0.15 * i), at, 0.5)
        lay(bus, boom(1.1, 42 - 5 * i), at, 0.85)
    # It bends down over him: card creaks, and a low voice of horns sinks by a tone.
    d = BACK - FISTS[1]
    lay(bus, load("boss-creak-1", 0.7)[: int(d * SR)], FISTS[1] + 0.08, 0.4)
    sinks = 2 ** (-2 / 12 * (T(d) / d) ** 2)
    lay(bus, horns((41.2 * sinks, 82.4 * sinks, 87.3), d, 700) * np.interp(T(d), (0, 0.3, d - 0.1, d), (0, 0.8, 1, 0)), FISTS[1], 0.34)
    # The box opens beneath the name, tooth after tooth, and there is a voice in it, too low to be one.
    d = 0.3
    lay(bus, load("boss-creak-2", 0.6)[: int(d * SR)], OVER - 0.12, 0.6)
    for i in range(7):
        lay(bus, knock(520 + 60 * (i % 3), 0.05, 0.3), OVER - 0.05 + 0.028 * i, 0.2)
    d = BACK - OVER
    growl = np.tanh(3 * band(saw(36.7, d) + saw(38.9, d, 0.3), 60, 520)) * (0.6 + 0.4 * tone(13.5, d))
    lay(bus, unit(growl) * np.interp(T(d), (0, 0.12, d - 0.06, d), (0, 1, 0.75, 0)), OVER, 0.26)
    # His bottle beats like a heart: these are the seconds of `pulseAt` in pharmacy-dark.ts.
    for beat in (0, 0.62):
        for late, g in ((0, 0.75), (0.186, 0.45)):
            lay(bus, unit(tone(48 + 30 * np.exp(-T(0.22) * 40), 0.22) * decay(0.22, 0.05, 0.004)), OVER + beat + late, g)
    # The label: her name, its last letter crossed out, and a wrong one struck over it, with the bell of the machine.
    for i in range(6):
        lay(bus, key(i), HERS + i * EACH, 0.5)
    lay(bus, scratch(0.12, 1200), CROSSED, 0.5)
    lay(bus, key(1, True), WRONG, 0.95)
    lay(bus, ding(0.9), WRONG + 0.02, 0.26)
    for i, letter in enumerate(NAME):
        if letter != " ":
            lay(bus, key(i, True), RIGHT + i * KEY, 0.62)
    # He falls from above, beyond the counter, on both feet; everything that is loose jumps.
    d = LANDS - BACK
    lay(bus, swept(d, ((0, 1500), (d, 260)), 1.2) * (T(d) / d) ** 1.4, BACK, 0.5)
    lay(bus, unit(band(noise(0.5), 40, 220)) * decay(0.5, 0.13, 0.01), LANDS, 0.45)
    for _ in range(40):
        since = rng.exponential(0.09)
        lay(bus, knock(rng.uniform(140, 320), 0.09, 0.8), LANDS + 0.02 + min(since, 0.4), 0.17 * np.exp(-since * 3))
    # And then lamp after lamp comes on, and every drawer under it falls shut.
    for i, at in enumerate(np.linspace(LANDS + 0.1, ENDS - 0.16, 9)):
        lay(bus, unit(band(noise(0.05), 1500, 8000)) * decay(0.05, 0.007), at, 0.24)
        lay(bus, knock(150 + 9 * i, 0.12, 0.9), at + 0.02, 0.26)
    for _ in range(90):
        lay(bus, knock(rng.uniform(170, 330), 0.1, 0.8), LANDS + 0.12 + (ENDS - LANDS - 0.28) * rng.uniform(), 0.11)
    lay(bus, load("boss-land", 0.7), LANDS, 0.8)
    lay(bus, boom(1.4, 31), LANDS, 1.05)
    return hall(bus, wet=0.24, seed=6) * shape((0, 1), (ENDS, 1), (LONG - 0.02, 0), (LONG, 0))


if __name__ == "__main__":
    x = 0.8 * before() + 0.9 * held() + 0.82 * after()
    # Loud things are pressed a little, so that the quiet ones are still heard.
    x = np.tanh(0.95 * x) * 0.64
    out = os.path.join(EFFECTS, "meet-wrongname.mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "160k", out], input=x.astype(np.float32).tobytes(), check=True)
    print(f"{out}: {LONG:.2f} s, peak {np.abs(x).max():.2f}")
