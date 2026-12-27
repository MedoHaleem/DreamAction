"""Synchronized Stage 3 boss intro cutscene score (`meet-nightwatch.mp3`) for "The Night Watch".

    python scripts/levels/meets/sound/nightwatch.py

Reads exact timestamps straight out of `src/levels/meets/nightwatch.ts` (`WATCH`), layers real acoustic
foley/screams/shutters/bones/iron from `assets/music-raw/sleeper/` with custom cathedral sub-bass,
crystalline amber Watch-Lantern bell ignition, taut chain groans, porcelain neck crack, and a towering
multi-layered bellows shriek -> writes `scripts/arena/sound/effects/meet-nightwatch.mp3`.
Deterministic (seeded RNG), requires numpy + ffmpeg.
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

with open(os.path.join(ROOT, "src/levels/meets/nightwatch.ts"), encoding="utf8") as f:
    PLAN = f.read()

rng = np.random.default_rng(3090)


def read_watch():
    body = re.sub(r"/\*.*?\*/", "", re.search(r"export const WATCH = \{(.*?)\n\} as const", PLAN, re.S)[1], flags=re.S)
    body = re.sub(r"//.*", "", body)
    found = re.findall(r"(\w+):\s*(\[[^\]]*\]|[\d.]+)", body)
    return {
        k: [float(v) for v in val.strip("[]").split(",")] if val.startswith("[") else float(val)
        for k, val in found
    }


WATCH = read_watch()
tapes = {}


def tape(name):
    if name not in tapes:
        matches = glob.glob(os.path.join(RAW, name, "*.wav"))
        if not matches:
            raise FileNotFoundError(f"Missing raw sleeper audio in {os.path.join(RAW, name)}")
        run = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", matches[0], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
            capture_output=True,
            check=True,
        )
        tapes[name] = np.frombuffer(run.stdout, np.float32).reshape(-1, 2).astype(float)
    return tapes[name]


def T(d):
    return np.arange(max(1, int(d * SR))) / SR


def unit(x):
    return x / (np.abs(x).max() + 1e-9)


def fades(x, rise=0.01, fall=0.05):
    t = np.arange(len(x)) / SR
    return x * np.clip(np.minimum(t / max(rise, 1e-4), (len(x) / SR - t) / max(fall, 1e-4)), 0, 1)[:, None]


def cut(name, a, b, pace=1.0, rise=0.01, fall=0.05):
    x = tape(name)[int(a * SR) : int(b * SR)]
    if pace != 1.0:
        at = np.arange(max(1, int(len(x) / pace) - 1)) * pace
        x = np.stack([np.interp(at, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    return fades(unit(x), rise, fall)


def struck(name, a, b, pace=1.0, fall=0.4):
    x = cut(name, a, b, pace, 0.0005, fall)
    loud = np.abs(x).max(1)
    first = int(np.argmax(loud > 0.45))
    return fades(x[max(0, first - int(0.004 * SR)) :], 0.002, fall)


def band(x, low, high, soft=0.3):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    shape = 1 / (1 + (low / f) ** (2 / soft)) / (1 + (f / high) ** (2 / soft))
    return np.fft.irfft(np.fft.rfft(x, axis=0) * shape[:, None], len(x), axis=0)


def noise(d):
    return rng.normal(size=(max(1, int(d * SR)), 2))


def hall(x, tau, dark, d):
    walls = band(noise(tau * 4.5), 85, dark) * (np.exp(-T(tau * 4.5) / tau) * np.minimum(1, T(tau * 4.5) / 0.03))[:, None]
    n = len(x) + len(walls)
    return unit(np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(walls, n, axis=0), n, axis=0)[: int(d * SR)])


def low_boom(d, high, deep, tau):
    t = T(d)
    f = high * (deep / high) ** np.minimum(1, t / 0.14)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau) * np.minimum(1, t / 0.002)
    y = np.stack([y, y], 1)
    return unit(np.tanh(2.3 * y) + 0.55 * band(np.tanh(4.8 * y), 140, 880))


def air(d, *points, wide=0.8):
    t, y = T(d), np.zeros((max(1, int(d * SR)), 2))
    middle = np.interp(t, [p[0] for p in points], np.log([p[1] for p in points]))
    gain = np.interp(t, [p[0] for p in points], [p[2] for p in points])
    src = noise(d)
    for f in np.geomspace(90, 9000, 24):
        y += band(src, f * 0.86, f * 1.16, 0.12) * np.exp(-(((np.log(f) - middle) / wide) ** 2))[:, None]
    return unit(y) * gain[:, None]


def drone(d, *notes):
    t, y = T(d), np.zeros((max(1, int(d * SR)), 2))
    for f in notes:
        for c in (0, 1):
            for off in (-0.23, 0.16, 0.39):
                y[:, c] += np.sin(
                    2 * np.pi * (f + off * (1 + 0.28 * c)) * t
                    + 3 * rng.uniform()
                    + 0.7 * np.sin(2 * np.pi * 0.15 * t + c)
                )
    return unit(np.tanh(1.8 * unit(y)))


def lantern_bell(d, base=523.25):
    """Eerie resonant brass-and-glass Watch-Lantern ignition toll (inharmonic tubular chime + warm sub-bloom)."""
    t = T(d)
    y = np.zeros((len(t), 2))
    partials = [(1.0, 1.0, 1.35), (2.01, 0.55, 0.95), (2.76, 0.42, 0.75), (4.07, 0.28, 0.45), (5.43, 0.18, 0.25)]
    for mult, amp, tau in partials:
        for c in (0, 1):
            det = 1.0 + (0.0022 if c == 1 else -0.0018) * mult
            y[:, c] += amp * np.sin(2 * np.pi * base * mult * det * t) * np.exp(-t / tau)
    y *= np.minimum(1, t / 0.006)[:, None]
    return unit(y)


class Scene:
    def __init__(self, ends):
        self.n = int((ends + 1.35) * SR)
        self.out = np.zeros((self.n, 2))
        self.ends = ends

    def lay(self, at, gain, x, pan=0.0, *points):
        a = int(round(at * SR))
        x = x[max(0, -a) : self.n - a]
        a = max(0, a)
        if len(x) == 0:
            return
        if points:
            x = x * np.interp((a + np.arange(len(x))) / SR, [p[0] for p in points], [p[1] for p in points])[:, None]
        self.out[a : a + len(x)] += gain * x * np.array([min(1, 1 - pan), min(1, 1 + pan)])

    def hush(self, a, b, left=0.0, quick=0.015, slow=0.018):
        t = np.arange(self.n) / SR
        self.out *= np.interp(t, (a - quick, a, b, b + slow), (1, left, left, 1))[:, None]

    def save(self, name, *loud):
        t = np.arange(self.n) / SR
        y = band(self.out, 26, 17500) * np.interp(t, (0, 0.05, self.ends - 0.9, self.ends + 1.30), (0, 1, 1, 0))[:, None]
        y *= np.interp(t, [p[0] for p in loud], [p[1] for p in loud])[:, None]
        x = np.clip(np.tanh(1.12 * y) * 0.94, -0.97, 0.97)
        out_path = os.path.join(EFFECTS, f"{name}.mp3")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-b:a", "192k", out_path],
            input=x.astype(np.float32).tobytes(),
            check=True,
        )
        print(f"{name}.mp3: {len(x) / SR:.2f} s, peak {np.abs(x).max():.2f}, rms {20 * np.log10(np.sqrt((x**2).mean()) + 1e-9):.1f} dB")


def build_nightwatch_score():
    W = WATCH
    s = Scene(W["ends"])

    # 1. Sealed shaft sub-drone & groaning overhead shutters (0..3.95 s)
    s.lay(0, 0.34, drone(W["hush"], 32.7, 49.0, 51.9, 98.0), 0, (0, 0.25), (1.4, 0.85), (3.9, 0.65), (W["hush"], 0.95))
    s.lay(W["groan"], 0.42, cut("iron", 1.0, 4.6, 0.68, 0.45, 0.8), -0.15)
    s.lay(0.1, 0.38, air(W["stages"], (0, 180, 0.15), (W["groan"], 260, 0.45), (W["stages"] - 0.06, 1100, 0.95), (W["stages"], 1100, 0)))

    # 2. Three colossal waves of skywell storm shutters blowing wide open (1.80, 2.50, 3.20 s)
    shatter_clips = [(0.0, 3.4, -0.45), (13.0, 16.4, 0.45), (26.6, 32.0, 0.0)]
    for k, at in enumerate(W["shatter"]):
        a, b, pan = shatter_clips[k]
        power = 0.52 + 0.22 * k
        slam = struck("shutters", a, b, 0.90 - 0.06 * k, 1.3)
        s.lay(at, power, band(slam, 45, 3800 + 2400 * k), pan)
        s.lay(at, 0.48 + 0.22 * k, low_boom(1.0, 130, 34, 0.16 + 0.08 * k), pan * 0.4)
        s.lay(at + 0.03, 0.28, air(0.75, (0, 2200, 0.95), (0.25, 900, 0.55), (0.75, 280, 0)), pan)
    # Deep cathedral shaft echo after the final north shutter exposes the full moon
    s.lay(W["shatter"][2], 0.36, hall(struck("shutters", 26.6, 28.4), 1.6, 2200, 4.2))
    s.lay(W["still"] - 0.15, 0.30, band(cut("siren", 20.0, 25.5, 0.92, 1.1, 1.4), 110, 1450), -0.30)

    # 3. Over-the-shoulder flooded sanctum stillness & eerie lullaby music-box motif (3.95..7.15 s)
    s.lay(W["still"], 0.34, hall(cut("hums", 0.5, 5.2, 0.88, 0.3, 0.6), 1.4, 2400, 5.5), 0.18)
    # Slow unsettling water drips across the mirror basin
    for at in (4.15, 4.78, 5.32, 6.05, 6.72):
        t_drop = T(0.15)
        drop = np.sin(2 * np.pi * np.cumsum(rng.uniform(950, 1480) * (1 + 1.5 * t_drop / 0.15)) / SR) * np.exp(-t_drop / 0.024)
        s.lay(at, 0.18, hall(np.stack([drop, drop], 1), 0.75, 4800, 2.0), rng.uniform(-0.65, 0.65))

    # 4. Puppet-finger bone clicks & bedframe iron scraping during stir (5.45..7.15 s)
    s.lay(W["stir"] + 0.38, 0.48, struck("bones", 36.0, 37.3, 1.05, 0.35), -0.45)
    s.lay(W["stir"] + 0.82, 0.54, struck("bones", 45.0, 46.3, 0.96, 0.38), 0.45)
    s.lay(W["stir"] + 1.20, 0.44, cut("iron", 30.0, 31.8, 0.65, 0.08, 0.55), -0.25)

    # 5. Deep vacuum bellows inhale (7.15..7.52 s) -> DEAD SILENCE (7.52..7.75 s)
    inh_dur = W["hush"] - W["gasp"] + 0.05
    s.lay(W["gasp"] - 0.05, 0.72, band(cut("breaths", 8.7, 10.7, 2.0 / max(inh_dur, 0.25), 0.08, 0.05), 100, 5800))
    s.lay(W["gasp"], 0.48, air(inh_dur, (0, 240, 0.15), (inh_dur * 0.8, 2200, 1.0), (inh_dur, 2200, 0)))
    # Sudden terrifying vacuum hush with faint high tinnitus sine right before Watch-Lantern ignition!
    s.hush(W["hush"], W["ignite"], 0.0, 0.015, 0.005)
    s.lay(W["hush"], 0.055, drone(W["ignite"] - W["hush"], 3322.0), 0, (W["hush"], 0.1), (W["ignite"] - 0.03, 1.0), (W["ignite"], 0))

    # 6. BLINDING WATCH-LANTERN IGNITION (7.75 s) + 62 deg PORCELAIN NECK SNAP (8.45 s)
    s.lay(W["ignite"], 0.92, low_boom(1.8, 165, 31, 0.42))
    s.lay(W["ignite"], 0.72, lantern_bell(3.4, 440.0), 0.0)
    s.lay(W["ignite"] + 0.02, 0.52, hall(lantern_bell(2.6, 659.25), 1.4, 5200, 4.5), 0.12)
    s.lay(W["ignite"], 0.55, struck("wakes", 60.0, 63.2, 0.78, 1.5))
    s.lay(W["ignite"] - 0.01, 0.46, air(0.65, (0, 1400, 1.0), (0.12, 3400, 0.85), (0.65, 420, 0)))

    # Rising tension string/dissonance from ignite into roar
    rise_span = W["roar"] - W["ignite"]
    s.lay(W["ignite"], 0.44, cut("meets", 160.0, 160.0 + rise_span * 1.05, 1.05, 0.5, 0.02), 0, (W["ignite"], 0.25), (W["hoist"], 0.75), (W["roar"], 1.0))

    # Sickening porcelain bone-crack on WATCH.snap = 8.45 s!
    s.lay(W["snap"], 0.92, struck("bones", 8.7, 10.6, 0.92, 0.45), 0.12)
    s.lay(W["snap"] + 0.05, 0.68, struck("bones", 52.0, 53.5, 1.15, 0.35), -0.18)
    s.lay(W["snap"], 0.56, low_boom(0.55, 190, 58, 0.08))

    # 7. Three ratcheting puppet-string ascensions hoisting to 5.8 m (9.40, 10.05, 10.65 s)
    hitch_bones = [(36.0, 37.6, -0.5), (45.0, 46.6, 0.5), (58.0, 59.8, 0.0)]
    for k, at in enumerate(W["hitches"]):
        a, b, pan = hitch_bones[k]
        s.lay(at, 0.78 + 0.08 * k, low_boom(0.85, 145, 38, 0.16), pan * 0.4)
        s.lay(at, 0.65, struck("bones", a, b, 0.84 - 0.04 * k, 0.5), pan)
        s.lay(at + 0.03, 0.46, cut("iron", 39.5 + k * 2.0, 41.2 + k * 2.0, 0.72, 0.02, 0.55), -pan)
        s.lay(at + 0.04, 0.36, band(struck("shutters", 33.5 + k * 6.8, 34.7 + k * 6.8, 1.35, 0.55), 240, 6200), pan)

    # 8. Pre-roar sharp vacuum gasp -> MONSTROUS 4-ARM BELLOWS ROAR (11.45 s)
    s.lay(W["roar"] - 0.38, 0.78, cut("screams", 27.6, 28.55, 2.5, 0.04, 0.02))
    s.hush(W["roar"] - 0.05, W["roar"], 0.0, 0.008, 0.002)

    s.lay(W["roar"], 0.98, low_boom(2.4, 175, 28, 0.65))
    s.lay(W["roar"], 0.92, np.tanh(1.95 * cut("screams", 28.95, 32.4, 0.96, 0.012, 1.3)), 0.12)
    s.lay(W["roar"], 0.78, np.tanh(2.15 * cut("screams", 13.3, 16.4, 0.62, 0.018, 1.9)), -0.15)
    s.lay(W["roar"] + 0.06, 0.48, hall(cut("wails", 15.0, 18.2, 0.82), 1.4, 4200, 5.2))
    s.lay(W["roar"] + 0.04, 0.44, struck("iron", 60.0, 64.0, 0.68, 2.0))
    s.lay(W["roar"], 0.52, air(1.8, (0, 2600, 1.0), (0.6, 1200, 0.75), (1.8, 220, 0)))

    # 9. Title Card Impact ("THE NIGHT WATCH" at 12.80 s) & Haunting Bell Tail
    s.lay(W["name"], 0.78, low_boom(2.4, 96, 27, 0.72))
    s.lay(W["name"], 0.58, struck("wakes", 66.0, 71.0, 0.82, 2.5))
    s.lay(W["name"] + 0.02, 0.44, hall(lantern_bell(2.8, 220.0), 1.6, 3600, 4.0), 0.0)
    s.lay(W["calms"], 0.24, band(cut("siren", 30.0, 33.8, 0.88, 0.7, 1.5), 115, 1350), 0.25)

    s.save(
        "meet-nightwatch",
        (0, 0.36),
        (W["stages"], 0.48),
        (W["shatter"][2], 0.56),
        (W["still"], 0.34),
        (W["stir"], 0.32),
        (W["gasp"], 0.38),
        (W["ignite"] - 0.02, 0.32),
        (W["ignite"], 0.68),
        (W["snap"], 0.62),
        (W["hoist"], 0.54),
        (W["roar"] - 0.06, 0.52),
        (W["roar"], 0.76),
        (W["name"], 0.66),
        (W["ends"], 0.44),
    )


if __name__ == "__main__":
    build_nightwatch_score()
