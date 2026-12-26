"""The sound of the Kept Bed: both of its scenes from beginning to end, and what it cries, breathes and cracks in the fight.

    python scripts/levels/meets/sound/sleeper.py

It is cut out of ten recordings made with fmusic, which are in assets/music-raw/sleeper (tracks.json says how each was asked for).
The seconds are read out of src/levels/meets/shuttered.ts, so that they are those of the picture.
Needs python with numpy, and ffmpeg. The same script gives the same sound.
"""

import glob
import os
import re
import subprocess

import numpy as np

SR = 44100
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../.."))
RAW = os.path.join(ROOT, "assets/music-raw/sleeper")
EFFECTS = os.path.join(ROOT, "scripts/arena/sound/effects")
with open(os.path.join(ROOT, "src/levels/meets/shuttered.ts"), encoding="utf8") as file:
    PLAN = file.read()
rng = np.random.default_rng(909)


def plan(name):
    """The seconds of KEPT or SLEPT."""
    body = re.sub(r"/\*.*?\*/", "", re.search(rf"export const {name} = \{{(.*?)\n\}} as const", PLAN, re.S)[1], flags=re.S)
    found = re.findall(r"(\w+): (\[[^\]]*\]|[\d.]+)", body)
    return {key: [float(v) for v in value.strip("[]").split(",")] if value[0] == "[" else float(value) for key, value in found}


KEPT, SLEPT = plan("KEPT"), plan("SLEPT")
tapes = {}


def tape(name):
    if name not in tapes:
        [path] = glob.glob(os.path.join(RAW, name, "*.wav"))
        run = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
        tapes[name] = np.frombuffer(run.stdout, np.float32).reshape(-1, 2).astype(float)
    return tapes[name]


def T(d):
    return np.arange(int(d * SR)) / SR


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


def fades(x, rise=0.01, fall=0.05):
    t = np.arange(len(x)) / SR
    return x * np.clip(np.minimum(t / rise, (len(x) / SR - t) / fall), 0, 1)[:, None]


def cut(name, a, b, pace=1.0, rise=0.01, fall=0.05, back=False):
    """From second a to second b of a recording; a pace below 1 makes it longer and deeper."""
    x = tape(name)[int(a * SR) : int(b * SR)]
    if pace != 1:
        at = np.arange(int(len(x) / pace) - 1) * pace
        x = np.stack([np.interp(at, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    return fades(unit(x[::-1] if back else x), rise, fall)


def struck(name, a, b, pace=1.0, fall=0.4):
    """The same, beginning exactly with its blow."""
    x = cut(name, a, b, pace, 0.0005, fall)
    loud = np.abs(x).max(1)
    first = int(np.argmax(loud > 0.45))
    return fades(x[max(0, first - int(0.004 * SR)) :], 0.002, fall)


def band(x, low, high, soft=0.3):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    shape = 1 / (1 + (low / f) ** (2 / soft)) / (1 + (f / high) ** (2 / soft))
    return np.fft.irfft(np.fft.rfft(x, axis=0) * shape[:, None], len(x), axis=0)


def noise(d):
    return rng.normal(size=(int(d * SR), 2))


def hall(x, tau, dark, d):
    """The same, far away in an empty house."""
    walls = band(noise(tau * 5), 90, dark) * (np.exp(-T(tau * 5) / tau) * np.minimum(1, T(tau * 5) / 0.03))[:, None]
    n = len(x) + len(walls)
    return unit(np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(walls, n, axis=0), n, axis=0)[: int(d * SR)])


def low(d, high, deep, tau):
    """A blow that is felt more than heard; small speakers know it by what lies above it."""
    t = T(d)
    f = high * (deep / high) ** np.minimum(1, t / 0.14)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau) * np.minimum(1, t / 0.002)
    y = np.stack([y, y], 1)
    return unit(np.tanh(2.2 * y) + 0.5 * band(np.tanh(5 * y), 150, 900))


def air(d, *points, wide=0.8):
    """Air that moves: points are seconds, hertz and loudness."""
    t, y = T(d), np.zeros((int(d * SR), 2))
    middle = np.interp(t, [p[0] for p in points], np.log([p[1] for p in points]))
    gain = np.interp(t, [p[0] for p in points], [p[2] for p in points])
    source = noise(d)
    for f in np.geomspace(90, 9000, 26):
        y += band(source, f * 0.86, f * 1.16, 0.12) * np.exp(-(((np.log(f) - middle) / wide) ** 2))[:, None]
    return unit(y) * gain[:, None]


def drone(d, *notes):
    t, y = T(d), np.zeros((int(d * SR), 2))
    for f in notes:
        for c in (0, 1):
            for off in (-0.21, 0.17, 0.4):
                y[:, c] += np.sin(2 * np.pi * (f + off * (1 + 0.3 * c)) * t + 3 * rng.uniform() + 0.8 * np.sin(2 * np.pi * 0.13 * t + c))
    return unit(np.tanh(1.7 * unit(y)))


class Scene:
    def __init__(self, ends):
        self.n = int((ends + 1.4) * SR)
        self.out, self.ends = np.zeros((self.n, 2)), ends

    def lay(self, at, gain, x, pan=0.0, *points):
        """`points` are seconds of the scene and loudness."""
        a = int(round(at * SR))
        x = x[max(0, -a) : self.n - a]
        a = max(0, a)
        if points:
            x = x * np.interp((a + np.arange(len(x))) / SR, [p[0] for p in points], [p[1] for p in points])[:, None]
        self.out[a : a + len(x)] += gain * x * np.array([min(1, 1 - pan), min(1, 1 + pan)])

    def hush(self, a, b, left=0.0, quick=0.012, slow=0.02):
        """Nothing at all from a to b, except what comes after this."""
        t = np.arange(self.n) / SR
        self.out *= np.interp(t, (a - quick, a, b, b + slow), (1, left, left, 1))[:, None]

    def save(self, name, *loud):
        """`loud`: how much of it is heard, in seconds of the scene. What is quiet makes the cry a cry."""
        t = np.arange(self.n) / SR
        y = band(self.out, 26, 17000) * np.interp(t, (0, 0.05, self.ends - 1.2, self.ends + 1.35), (0, 1, 1, 0))[:, None]
        y *= np.interp(t, [p[0] for p in loud], [p[1] for p in loud])[:, None]
        write(name, np.tanh(1.1 * y) * 0.95, 192)


def write(name, x, rate=128, mono=False):
    x = np.clip(x, -0.97, 0.97)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", *(["-ac", "1"] if mono else []), "-b:a", f"{rate}k", os.path.join(EFFECTS, f"{name}.mp3")], input=x.astype(np.float32).tobytes(), check=True)
    print(f"{name}: {len(x) / SR:.2f} s, peak {np.abs(x).max():.2f}, mean {20 * np.log10(np.sqrt((x**2).mean()) + 1e-9):.1f} dB")


def heart(scene, start, ends, first, last, gain):
    """Two knocks and a pause, faster and faster."""
    at = start
    while at < ends:
        k = (at - start) / (ends - start)
        scene.lay(at, gain * (0.6 + 0.4 * k), low(0.4, 78, 40, 0.07))
        scene.lay(at + 0.17, gain * 0.65 * (0.6 + 0.4 * k), low(0.35, 66, 36, 0.06))
        at += first + (last - first) * k


def kept():
    K = KEPT
    s = Scene(K["ends"])
    # The house breathes in, and does not breathe out.
    s.lay(0, 0.3, drone(K["stops"], 36.7, 55, 58.3), 0, (0, 0.2), (1.5, 0.9), (4.3, 0.5), (K["stops"], 0.7))
    s.lay(0, 0.42, air(K["cut"], (0, 200, 0.1), (K["hush"], 300, 0.4), (K["cut"] - 0.05, 1500, 1), (K["cut"], 1500, 0)))
    s.lay(0.2, 0.25, cut("iron", 1, 5, 0.7, 0.6, 1.2))
    # Five floors of iron shutters, each nearer than the last.
    for k, at in enumerate(K["slams"]):
        near = k / 4
        slam = struck("shutters", (0, 6, 13, 19.8, 26.6)[k], (3.4, 9.4, 16.4, 23.2, 32.6)[k], 0.92 - 0.05 * k, 1.4)
        s.lay(at, 0.3 + 0.55 * near, band(slam, 40, 1500 + 7000 * near), (-0.4, 0.45, -0.3, 0.3, 0)[k])
        s.lay(at, 0.25 + 0.5 * near, low(0.9, 120, 38, 0.12 + 0.12 * near))
    s.lay(K["slams"][4], 0.32, hall(struck("shutters", 26.6, 28.5), 1.5, 1800, 4.5))
    # A siren, a long way off, for people who are not there any more; and a cradle song that has been wound too often.
    s.lay(K["slams"][4] + 0.35, 0.3, band(cut("siren", 20, 26, 0.94, 1.6, 1.5), 120, 1500), -0.35)
    s.lay(K["room"] - 0.1, 0.38, cut("meets", 0.2, 4.2, 0.86, 0.05, 0.02), 0.25, (4.2, 0.6), (6.5, 1), (K["stops"], 1))
    # It sleeps. It stops.
    s.lay(K["sheet"] - 0.35, 0.55, band(cut("breaths", 8.7, 10.7, 1.3, 0.25, 0.3), 90, 5200))
    s.hush(K["stops"], K["sits"], 0.0)
    s.lay(K["stops"], 0.05, drone(K["sits"] - K["stops"], 3520), 0, (K["stops"], 0), (K["sits"] - 0.05, 1), (K["sits"], 0))
    # Somebody sits up.
    s.lay(K["sits"], 0.85, low(1.4, 150, 33, 0.35))
    s.lay(K["sits"], 0.62, struck("bones", 8.7, 11, 0.8, 0.8))
    s.lay(K["sits"], 0.55, struck("wakes", 60, 63, 0.75, 1.6))
    s.lay(K["sits"] - 0.02, 0.4, air(0.5, (0, 900, 0), (0.05, 2600, 1), (0.5, 500, 0)))
    heart(s, K["kindles"], K["screams"] - 0.35, 0.85, 0.36, 0.75)
    rise = K["screams"] - K["kindles"]
    s.lay(K["kindles"], 0.5, cut("meets", 160, 160 + rise * 1.1, 1.1, 1.0, 0.02), 0, (K["kindles"], 0.15), (K["stands"], 0.7), (K["screams"], 1))
    s.lay(K["kindles"], 0.3, cut("bones", 17, 17 + rise * 0.75, 0.75, 0.2, 0.05), -0.2)
    for k, at in enumerate(K["stilts"]):
        side = (-0.5, 0.5, -0.3, 0.3)[k]
        s.lay(at, 0.8, low(0.7, 140, 42, 0.13), side * 0.4)
        s.lay(at, 0.5, struck("bones", (36, 45, 52, 58)[k], (37.6, 46.6, 53.6, 59.6)[k], 0.8, 0.5), side)
        s.lay(at, 0.34, band(struck("shutters", (33.5, 40.3, 47.3, 54.2)[k], (34.6, 41.4, 48.4, 55.3)[k], 1.5, 0.6), 200, 6000), side)
    s.lay(K["stands"] - 0.1, 0.45, cut("iron", 30, 32.6, 0.62, 0.2, 0.8))
    # It breathes in, and all the air of the shaft goes with it.
    draw = K["screams"] - K["towers"]
    s.lay(K["towers"], 0.75, cut("screams", 27.6, 28.6, 1.45, 0.05, 0.02))
    s.lay(K["towers"], 0.5, air(draw, (0, 260, 0.1), (draw - 0.09, 2600, 1), (draw - 0.08, 2600, 0), (draw, 2600, 0)))
    s.hush(K["screams"] - 0.08, K["screams"], 0.0, 0.01, 0.002)
    # One voice as it was recorded, the same an octave down, and somebody else far behind both.
    s.lay(K["screams"], 0.95, low(2.2, 160, 30, 0.6))
    s.lay(K["screams"], 0.85, np.tanh(1.8 * cut("screams", 28.95, 32.6, 1.0, 0.015, 1.4)), 0.1)
    s.lay(K["screams"], 0.7, np.tanh(2.2 * cut("screams", 20, 23.2, 0.58, 0.02, 2.2)), -0.15)
    s.lay(K["screams"] + 0.05, 0.4, hall(cut("wails", 15, 18, 0.8), 1.3, 3800, 5.5))
    s.lay(K["screams"], 0.35, struck("iron", 60, 64, 0.7, 2))
    s.lay(K["name"], 0.5, struck("wakes", 66, 71, 0.85, 2.5))
    s.lay(K["name"], 0.7, low(2, 90, 29, 0.6))
    s.lay(K["calms"], 0.22, band(cut("siren", 30, 34, 0.9, 0.8, 1.5), 120, 1400), 0.3)
    s.save("meet-kept", (0, 0.3), (1.5, 0.42), (K["slams"][0], 0.34), (K["slams"][4], 0.42), (K["room"] + 0.4, 0.26), (K["sheet"], 0.22), (K["sits"] - 0.01, 0.25), (K["sits"], 0.55), (K["floor"], 0.3), (K["stands"], 0.36), (K["screams"] - 0.05, 0.4), (K["screams"], 0.5), (K["ends"], 0.42))


def slept():
    K = SLEPT
    s = Scene(K["ends"])
    s.lay(0, 0.26, drone(K["out"], 32.7, 49, 51.9), 0, (0, 0.4), (4.4, 0.7), (K["out"], 1))
    s.lay(K["gate"], 0.9, struck("shutters", 33.5, 37, 0.9, 1.6))
    s.lay(K["gate"], 0.8, low(1, 120, 36, 0.22))
    s.lay(K["gate"] + 0.02, 0.35, hall(struck("shutters", 40.3, 42), 1.8, 1500, 5))
    # Water falls from the vault.
    for at in (1.15, 1.75, 2.9, 3.55, 4.1, 5.4, 6.7, 8.1, 9.7):
        t = T(0.16)
        drop = np.sin(2 * np.pi * np.cumsum(rng.uniform(900, 1500) * (1 + 1.6 * t / 0.16)) / SR) * np.exp(-t / 0.025)
        s.lay(at, 0.16, hall(np.stack([drop, drop], 1), 0.8, 5000, 2.4), rng.uniform(-0.7, 0.7))
    # Somebody hums for a child, under a bed, under a house.
    song = cut("hums", 0.4, 6.2, 0.9, 0.2, 0.05)
    s.lay(K["hums"], 0.34, hall(song, 1.6, 2400, 9), 0, (K["hums"], 1), (K["out"], 1))
    s.lay(K["hums"], 0.24, band(song, 150, 2600), 0.1)
    for k, at in enumerate(K["lays"]):
        side = (-0.45, 0.45)[k]
        s.lay(at - 0.42, 0.3, air(0.44, (0, 2400, 0.1), (0.35, 4200, 0.9), (0.44, 3000, 0), wide=0.35), side)
        s.lay(at, 0.62, low(0.5, 130, 46, 0.09), side * 0.5)
        s.lay(at, 0.55, struck("bones", (52, 58)[k], (53.4, 59.4)[k], 0.9, 0.5), side)
    s.lay(K["pulls"], 0.5, cut("bones", 1, 2.6, 0.8, 0.03, 0.6))
    s.lay(K["pulls"], 0.5, cut("iron", 40, 41.4, 0.55, 0.05, 0.9))
    s.lay(K["pulls"], 0.6, low(0.9, 100, 34, 0.2))
    # The light goes out, and the song with it.
    s.hush(K["out"], K["kindles"], 0.0, 0.03)
    s.lay(K["out"], 0.3, air(0.35, (0, 2200, 1), (0.35, 350, 0)))
    # In the dark it goes on, close to his ear.
    dark = K["kindles"] - K["out"]
    s.lay(K["out"] + 0.28, 0.42, band(cut("hums", 9.2, 9.2 + 0.72 * (dark - 0.3), 0.72, 0.25, 0.02), 110, 4200), 0.75)
    s.lay(K["out"] + 0.5, 0.5, band(cut("breaths", 28.7, 30.3, 1.9, 0.1, 0.2), 140, 7000), 0.8)
    s.lay(K["kindles"], 0.22, air(0.4, (0, 3500, 1), (0.06, 1800, 0.6), (0.4, 900, 0)), 0.3)
    s.lay(K["kindles"], 0.6, low(1.6, 70, 31, 0.5))
    tense = K["lunges"] - K["kindles"]
    s.lay(K["kindles"], 0.5, cut("wakes", 22, 22 + tense, 1.0, 0.5, 0.01), 0, (K["kindles"], 0.3), (K["face"], 0.6), (K["lunges"], 1))
    s.lay(K["kindles"], 0.12, drone(tense, 1864, 1975), 0, (K["kindles"], 0), (K["face"], 0.5), (K["lunges"], 1))
    s.lay(K["leans"], 0.36, cut("bones", 20, 21, 0.9, 0.1, 0.4), 0.4)
    s.lay(K["leans"] + 0.35, 0.3, band(cut("breaths", 5, 6.2, 1.2, 0.2, 0.4), 200, 6000), 0.6)
    heart(s, K["kindles"] + 0.3, K["cracks"][0] - 0.1, 0.7, 0.5, 0.5)
    for k, at in enumerate(K["cracks"]):
        s.lay(at, 0.75 + 0.1 * k, struck("bones", (36, 45, 9)[k], (37.2, 46.2, 10.2)[k], 1.05 - 0.12 * k, 0.35))
        s.lay(at, 0.3 + 0.12 * k, low(0.3, 190, 70, 0.05))
    s.lay(K["lunges"], 1.0, np.tanh(2.5 * cut("screams", 4.1, 4.75, 1.0, 0.004, 0.02)))
    s.lay(K["lunges"], 0.9, low(0.5, 170, 40, 0.2))
    # Black, and nothing but his own ears.
    s.hush(K["lunges"] + 0.17, K["rears"], 0.0, 0.006, 0.01)
    s.lay(K["lunges"] + 0.17, 0.045, drone(0.7, 3136))
    draw = K["shrieks"] - K["rears"]
    s.lay(K["rears"], 0.8, cut("screams", 19.2, 19.9, 0.7 / (draw - 0.03), 0.02, 0.02))
    s.lay(K["rears"], 0.45, cut("bones", 2, 2.33, 1.0, 0.01, 0.05))
    s.hush(K["shrieks"] - 0.03, K["shrieks"], 0.0, 0.006, 0.002)
    s.lay(K["shrieks"], 0.95, low(2, 170, 31, 0.5))
    s.lay(K["shrieks"], 0.92, np.tanh(1.9 * cut("screams", 13.3, 16.3, 0.95, 0.01, 1.2)), -0.1)
    s.lay(K["shrieks"], 0.6, np.tanh(2 * cut("screams", 29, 32, 0.66, 0.02, 2)), 0.2)
    s.lay(K["shrieks"] + 0.1, 0.45, hall(cut("wails", 27, 30.6, 1.1), 1.2, 4200, 5))
    s.lay(K["shrieks"] + 0.12, 0.5, struck("shutters", 47.3, 50, 1.25, 1.2), -0.4)
    s.lay(K["name"], 0.48, struck("wakes", 80, 85, 0.9, 2.5))
    s.lay(K["name"], 0.6, low(2, 86, 28, 0.6))
    s.lay(K["falls"], 0.8, low(0.9, 130, 40, 0.16))
    s.lay(K["falls"], 0.5, struck("bones", 58, 60, 0.85, 0.7))
    s.lay(K["falls"] + 0.5, 0.26, band(cut("hums", 23, 25.2, 0.8, 0.3, 0.8), 130, 2400), 0.3)
    s.save("meet-slept", (0, 0.45), (1.5, 0.3), (2.5, 0.2), (K["hands"], 0.2), (K["pulls"], 0.3), (K["him"], 0.2), (K["out"], 0.24), (K["kindles"] - 0.01, 0.26), (K["kindles"], 0.36), (K["face"], 0.26), (K["lunges"] - 0.01, 0.34), (K["lunges"], 0.62), (K["rears"], 0.42), (K["shrieks"], 0.5), (K["ends"], 0.42))


def fight():
    """Its voice in the fight. Each name with several takes is played by chance."""

    def one(name, x, dirt=1.0):
        x = unit(np.tanh(dirt * unit(x)))
        # All about as loud as each other.
        write(name, x * min(0.92, 0.17 / np.sqrt((x**2).mean())), 112, True)

    for k, (a, b, pace) in enumerate(((13.3, 15.6, 0.86), (20, 22.7, 0.8), (29, 31.6, 0.84)), 1):
        # Out of the house as well, or it would sound like a microphone.
        x = cut("screams", a, b, pace, 0.01, 0.7)
        one(f"sleeper-scream-{k}", x + 0.45 * hall(x, 0.7, 3200, len(x) / SR), 2)
    for k, (a, b) in enumerate(((39.2, 40.3), (41.6, 42.8), (44.4, 45.6)), 1):
        one(f"sleeper-cry-{k}", cut("screams", a, b, 0.9, 0.01, 0.35), 1.8)
    one("sleeper-wail", cut("wails", 21.9, 25.2, 0.82, 0.05, 1.2), 1.5)
    one("sleeper-gasp", cut("screams", 27.6, 28.6, 0.72, 0.1, 0.12), 1.6)
    for k, (a, b) in enumerate(((36, 37.4), (45, 46.4), (52, 53.4)), 1):
        one(f"sleeper-bones-{k}", struck("bones", a, b, 0.9, 0.5), 1.3)
    one("sleeper-crackle", cut("bones", 18, 19.7, 0.85, 0.03, 0.6), 1.3)
    one("sleeper-iron-1", cut("iron", 30, 31.4, 0.62, 0.05, 0.9), 1.4)
    one("sleeper-iron-2", cut("iron", 40, 41.4, 0.6, 0.05, 0.9), 1.4)
    one("sleeper-slam", struck("shutters", 33.5, 35.4, 1.05, 1.1), 1.4)
    one("sleeper-hum", cut("hums", 9.1, 12.4, 0.88, 0.2, 0.6))


if __name__ == "__main__":
    kept()
    slept()
    fight()
