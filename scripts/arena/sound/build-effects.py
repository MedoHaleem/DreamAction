"""Rebuilds every sound effect of the arena: single hits cut out of Flow Music
performances, layered with synthesis, written as mono mp3 into effects/.

    python scripts/arena/sound/build-effects.py            all effects
    python scripts/arena/sound/build-effects.py shot fall   only names that start so
    python scripts/arena/sound/build-effects.py --check     only measure what is there

The raw performances are big and stay out of git. They are looked for in the
folder ARENA_SOUND_RAW (or dream-arena-sound-raw in the temp folder) and fetched
by clip id with `fmusic clips download` when they are missing.
Needs python with numpy, and ffmpeg. The same raw files give the same effects.
"""

import glob
import os
import re
import subprocess
import sys
import tempfile
import zlib

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "effects")
RAW = os.environ.get("ARENA_SOUND_RAW") or os.path.join(tempfile.gettempdir(), "dream-arena-sound-raw")

CLIPS = {
    "drums": "4688f449-a0d4-46b3-8962-044d8a635d08",
    "punch": "0ed0afb5-47cb-4689-8a16-abe55d1444f9",
    "metal": "a9f4f089-9f99-4344-b877-23b2032d90d3",
    "crack": "6ebdf4b5-2000-4ab9-8b75-4dea3705d95f",
    "growl": "d2747ebb-7dae-43da-8908-d64699837994",
    "clock": "a8d3c9bc-4706-4c97-a06b-d200c09469c6",
    "bell": "57084b9f-a2ba-4ecf-8ebb-ff0ec244a9d9",
    "glass": "34c80d87-88a0-41da-9d05-1d3691435db3",
    "whoosh": "0bbfebb8-a333-49ec-9a20-d8f06c175fd1",
    "phone": "6ba24344-614d-456c-867a-15504374b2e2",
    "ringer": "5431d45a-4d66-4dcb-ade7-bd5eab42434b",
    "choir": "de2579fd-4455-4e88-90bc-9439f8b930a2",
    "strings": "fd1eaea2-26c3-4204-ab00-9411b95ff24e",
    "boulder": "b03c8d47-ae1c-4c05-855d-c49dfd2106fa",
    "gold": "fb63264f-3736-443a-96e5-b77a6bba2454",
    "bolt": "d5b1a538-1732-411d-b09e-8d5b6ab266de",
    "creak": "ff440428-09f9-46b2-b8a4-6069d6671189",
    "wires": "f536d914-5658-44c8-a462-5e64e74ebc61",
    "clatter": "5e1c3bd7-15c0-4982-9e47-ed8fce26a247",
    "crash": "3df87540-a392-488a-b622-69b976e88eb2",
    "ratchet": "6ad2ddf7-e890-4425-ba67-be7989033352",
    "snaps": "4092e767-0abd-407f-a82b-77d02e0ed691",
    "knell": "57318b96-8447-41f9-876f-43492231ce34",
    "ostinato": "178b207c-4402-4db9-9205-88a29e0188b5",
    "box": "9bd4853b-3293-4eaa-a164-1a596c46cfb2",
    "hold": "869e3586-b93a-443f-b6d6-0835c7d1d0e5",
    "doom": "be5af4c6-a9d1-4840-9641-956f93497427",
    "final": "e462a47d-a41c-4e68-b665-5fbdee43ea7e",
}

# ---------------------------------------------------------------- raw material

_raw = {}


def decode(path, channels=2):
    """An audio file as mono floats at 44.1 kHz; say how many channels it has,
    because ffmpeg turns mono down by 3 dB when it has to make stereo of it."""
    run = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", str(channels), "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(run.stdout, np.float32).reshape(-1, channels).mean(1).astype(float)


def raw(name):
    if name not in _raw:
        found = glob.glob(os.path.join(RAW, "**", f"*_{CLIPS[name][:8]}.wav"), recursive=True)
        if not found:
            os.makedirs(RAW, exist_ok=True)
            subprocess.run(["fmusic", "clips", "download", CLIPS[name], "--format", "wav", "-o", RAW], check=True)
            found = glob.glob(os.path.join(RAW, "**", f"*_{CLIPS[name][:8]}.wav"), recursive=True)
        _raw[name] = decode(found[0])
    return _raw[name]


def span(name, at, dur, pitch=1.0):
    """A stretch of a performance, played faster or slower, at peak 1."""
    x = raw(name)
    a = int(at * SR)
    x = x[a : a + int(dur * pitch * SR) + 8]
    if pitch > 1:
        x = lp(x, 19000 / pitch, 2)
    y = np.interp(np.arange(int(dur * SR)) * pitch, np.arange(len(x)), x)
    return y / (abs(y).max() + 1e-9)


def glide(name, at, speed):
    """A held chord played along a speed curve, so that its pitch rises or falls."""
    x = raw(name)[int(at * SR) :][: int(speed.sum()) + 8]
    if speed.max() > 1:
        x = lp(x, 19000 / speed.max(), 2)
    return unit(np.interp(np.cumsum(speed), np.arange(len(x)), x))


def hit(name, at, dur, pitch=1.0):
    """One hit near `at`, cut half a millisecond before its attack."""
    x = raw(name)
    a = int((at - 0.012) * SR)
    near = abs(x[a : a + int(0.07 * SR)])
    start = a + int(np.argmax(near > 0.2 * near.max()))
    y = span(name, max(0, start / SR - 0.0005), dur, pitch)
    n = min(22, len(y))
    y[:n] *= np.linspace(0, 1, n)
    return y * out_fade(len(y), min(0.25, dur * 0.4))


# ------------------------------------------------------------------- synthesis


def T(dur):
    return np.arange(int(dur * SR)) / SR


def out_fade(n, dur):
    """1 and then a cosine down to 0 over the last `dur` seconds."""
    e = np.ones(n)
    k = min(n, int(dur * SR))
    e[n - k :] = 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, k))
    return e


def curve(dur, *points):
    """Straight lines through (second, value) points."""
    return np.interp(T(dur), [p[0] for p in points], [p[1] for p in points])


def decay(dur, tau, attack=0.0005):
    t = T(dur)
    return np.minimum(1, t / attack) * np.exp(-t / tau)


def tone(freq):
    """A sine that follows a frequency curve."""
    return np.sin(2 * np.pi * np.cumsum(freq) / SR)


def drop(dur, high, low, over):
    """A sine falling from high to low in `over` seconds, evenly to the ear."""
    k = np.minimum(1, T(dur) / over)
    return tone(high * (low / high) ** k)


def biquad(x, b0, b1, b2, a1, a2):
    y = np.empty(len(x))
    z1 = z2 = 0.0
    for i, v in enumerate(x.tolist()):
        o = b0 * v + z1
        z1 = b1 * v - a1 * o + z2
        z2 = b2 * v - a2 * o
        y[i] = o
    return y


def _pass(x, f, order, high, q=0.7071):
    w = 2 * np.pi * min(f, SR * 0.45) / SR
    al, c = np.sin(w) / (2 * q), np.cos(w)
    a0 = 1 + al
    for _ in range(order):
        if high:
            x = biquad(x, (1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - al) / a0)
        else:
            x = biquad(x, (1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - al) / a0)
    return x


def lp(x, f, order=1):
    return _pass(x, f, order, False)


def hp(x, f, order=1):
    return _pass(x, f, order, True)


def bp(x, low, high, order=1):
    return lp(hp(x, low, order), high, order)


def sweep(x, freq, q=1.2):
    """A band that moves along a frequency curve (state variable filter)."""
    g = np.tan(np.pi * np.clip(freq, 20, 16000) / SR).tolist()
    y = np.empty(len(x))
    k = 1 / q
    s1 = s2 = 0.0
    for i, v in enumerate(x.tolist()):
        gi = g[i]
        band = (s1 + gi * (v - s2)) / (1 + gi * (gi + k))
        low = s2 + gi * band
        s1 = 2 * band - s1
        s2 = 2 * low - s2
        y[i] = band
    return y


def unit(x):
    return x / (abs(x).max() + 1e-9)


def sat(x, drive):
    """Warm overload: rounds the peaks and adds harmonics above a low tone."""
    return np.tanh(drive * x) / np.tanh(drive)


def small(x, drive=6, low=170, high=1100):
    """What a small speaker can still play of a low sound: only its harmonics."""
    y = unit(x)
    return unit(bp(np.tanh(drive * y) + 0.5 * np.tanh(drive * y) ** 2, low, high, 2))


def lift(x, f, gain):
    """More of what lies above f, so that a deep sound also hits on a small speaker."""
    return x + gain * hp(x, f)


def mix(dur, *layers):
    """Layers are (gain, sound) or (gain, sound, start)."""
    y = np.zeros(int(dur * SR))
    for layer in layers:
        a = int(layer[2] * SR) if len(layer) > 2 else 0
        s = layer[1][: len(y) - a]
        y[a : a + len(s)] += layer[0] * s
    return y


def along(x, other):
    """x, turned over when it would cancel the other layer."""
    n = min(len(x), len(other), int(0.08 * SR))
    return x if np.dot(x[:n], other[:n]) >= 0 else -x


GLASS = ((1, 1, 1), (2.32, 0.6, 0.7), (4.25, 0.35, 0.45), (6.63, 0.18, 0.3))
GONG = ((1, 0.7, 1), (1.51, 0.5, 0.8), (2.0, 1, 0.8), (2.74, 0.8, 0.6), (3.76, 0.6, 0.45), (5.1, 0.4, 0.3))


def ring(dur, f, tau, partials=GLASS):
    """Struck glass or metal: every partial dies at its own speed."""
    t = T(dur)
    y = np.zeros(len(t))
    for ratio, gain, life in partials:
        if f * ratio < 15000:
            for side in (-1, 1):
                y += gain * np.sin(2 * np.pi * (f * ratio + side * 1.7) * t) * np.exp(-t / (tau * life))
    return unit(y * np.minimum(1, t / 0.0006))


def sparkle(rng, dur, count, first, last, low=2600, high=7200, tau=0.12):
    """Grains of glass scattered in time: falling starlight."""
    y = np.zeros(int(dur * SR))
    for at in np.sort(rng.uniform(first, last, count)):
        left = dur - at
        g = ring(left, np.exp(rng.uniform(np.log(low), np.log(high))), tau * rng.uniform(0.5, 1.4), GLASS[:2])
        a = int(at * SR)
        y[a : a + len(g)] += rng.uniform(0.3, 1) * g[: len(y) - a]
    return unit(y)


def rubble(rng, dur, count, first, last, low=350, high=2400):
    """Little stones: short knocks of filtered noise."""
    y = np.zeros(int(dur * SR))
    for at in rng.uniform(first, last, count):
        d = 0.03
        f = np.exp(rng.uniform(np.log(low), np.log(high)))
        g = tone(np.full(int(d * SR), f)) * 0.5 + 0.5 * bp(rng.normal(size=int(d * SR)), f * 0.7, f * 1.6)
        a = int(at * SR)
        g = (g * decay(d, rng.uniform(0.002, 0.007), 0.0003))[: len(y) - a]
        y[a : a + len(g)] += rng.uniform(0.2, 1) ** 2 * g
    return unit(y)


def noise(rng, dur):
    return rng.normal(size=int(dur * SR)) * 0.35


# --------------------------------------------------------------------- effects

EFFECTS = {}


def effect(name, loud, count=1, rate=128, top=-1.6):
    """Registers a sound. `loud` is its loudest 400 ms in LUFS, `rate` in kbit/s,
    `top` the highest peak in dB before the mp3, which adds up to 1.5 dB to a hard crack."""

    def add(make):
        for i in range(count):
            EFFECTS[f"{name}-{i + 1}" if count > 1 else name] = (make, i, loud, rate, 10 ** (top / 20))
        return make

    return add


@effect("shot", -12.5, 4, 192)
def shot(i, rng):
    dur = 0.4
    pitch = (1.0, 0.955, 1.04, 0.98)[i]
    # Crack: 2 to 6 kHz, gone within 15 ms.
    rim = hit("crack", (3.14, 19.34, 7.94, 17.54)[i], 0.05, pitch)
    crack = 0.65 * unit(bp(noise(rng, 0.05), 2000, 6000, 2)) + 0.7 * unit(bp(rim, 1800, 6500, 2))
    crack = crack * decay(0.05, (0.0040, 0.0036, 0.0044, 0.0038)[i], 0.0002)
    # It has the first 4 ms almost to itself, or the low layers would swallow it.
    # Punch: a drum hit held to 150 to 400 Hz and a short falling tone.
    slap = hit("punch", (3.77, 11.77, 65.52, 26.27)[i], 0.2, pitch)
    punch = drop(0.2, 390 * pitch, 165 * pitch, 0.06) * decay(0.2, 0.045, 0.006)
    slap = along(unit(bp(slap, 150, 420, 2)) * decay(0.2, 0.05, 0.005), punch)
    # Body: the thump, 120 to 45 Hz, with the skin of a big drum on top.
    body = drop(0.3, 122 * pitch, 45 * pitch, 0.15) * curve(0.3, (0, 0), (0.007, 1), (0.05, 0.95), (0.13, 0.55), (0.2, 0.14), (0.3, 0))
    skin = hit("drums", (27.39, 10.14, 47.96, 29.96)[i], 0.25, 1.1 * pitch)
    skin = along(unit(lp(skin, 190, 2)) * decay(0.25, 0.06, 0.006), body)
    dry = mix(dur, (1.5, crack), (0.95, punch), (0.7, slap), (0.62, body), (0.25, skin), (0.55, small(body) * decay(0.3, 0.07)))
    # One overload for all of it glues the layers; the square adds even harmonics.
    dry = sat(dry + 0.16 * dry * abs(dry) + 0.08 * dry**2, 1.9)
    # The overload flattens the attack: lift the first moments again.
    dry *= 1 + 0.75 * np.exp(-T(dur) / 0.014)
    # Tail: dark air and a trace of starlight.
    dark = unit(bp(noise(rng, dur), 140, 850)) * decay(dur, 0.075, 0.02)
    star = sparkle(rng, dur, 7, 0.015, 0.11, 3000, 6800, 0.07)
    return mix(dur, (1, dry), (1.0, crack), (0.075, dark), (0.022, star)) * out_fade(int(dur * SR), 0.16)


@effect("hit", -20, 3)
def hit_cloth(i, rng):
    dur = 0.2
    p = (1, 0.92, 1.09)[i]
    thud = lp(hit("punch", (8.01, 24.01, 13.27)[i], dur, 1.25 * p), 700, 2)
    slap = lp(hit("punch", (26.27, 57.52, 81.52)[i], 0.12, 0.85 * p), 1300)
    cloth = bp(noise(rng, 0.09), 450, 1900) * decay(0.09, 0.014, 0.001)
    return sat(mix(dur, (0.9, unit(thud) * decay(dur, 0.05)), (0.5, slap), (0.7, unit(cloth))), 1.4)


@effect("weak", -16.5, 2)
def weak(i, rng):
    dur = 0.75
    f = (1975, 2217)[i]
    glint = hit("glass", 59.36, dur, (2.5, 2.8)[i])
    bright = 0.8 * ring(dur, f, 0.2) + 0.4 * ring(dur, f * 1.498, 0.16) + 0.25 * unit(hp(glint, 1200)) * decay(dur, 0.2)
    snap = bp(noise(rng, 0.02), 2500, 8000) * decay(0.02, 0.003, 0.0002)
    return mix(dur, (0.8, sat(hit_cloth(i, rng), 1.8)), (0.5, bright), (0.35, unit(snap)), (0.12, sparkle(rng, dur, 9, 0.04, 0.3)))


@effect("fall", -15.5, 2)
def fall(i, rng):
    dur = 1.4
    p = (1, 0.9)[i]
    boom = lp(hit("drums", (29.96, 50.53)[i], 1.0, 0.8 * p), 420)
    sub = drop(0.7, 95 * p, 38 * p, 0.35) * decay(0.7, 0.2, 0.002)
    breath = sweep(noise(rng, dur), curve(dur, (0, 1500), (0.25, 900), (dur, 260)), 0.9)
    breath *= curve(dur, (0, 0.1), (0.09, 1), (0.35, 0.5), (0.9, 0.08), (dur, 0))
    low = sat(mix(dur, (0.8, boom), (0.7, along(sub, boom))), 1.6) * decay(dur, 0.35)
    burst = bp(noise(rng, 0.12), 700, 5000) * decay(0.12, 0.02)
    gold = sparkle(rng, dur, 34, 0.03, 0.85, 1900, 7000, 0.16)
    chord = sum(ring(dur, f * (1, 1.122)[i], 0.35) for f in (1174.7, 1480, 1760, 2349.3))
    return mix(dur, (0.7, low), (0.3, small(low, 4) * decay(dur, 0.12)), (0.55, unit(breath)), (0.4, unit(burst)), (0.45, gold), (0.2, unit(chord), 0.03))


@effect("stone", -21, 2)
def stone(i, rng):
    dur = 0.42
    p = (1, 1.18)[i]
    knock = sum(tone(np.full(int(0.06 * SR), f * p)) * decay(0.06, 0.006) for f in (870, 1640, 2710, 4100))
    chip = bp(noise(rng, 0.05), 1500, 8000) * decay(0.05, 0.007, 0.0002)
    wood = hit("growl", (57.99, 53.99)[i], 0.08, 1.5 * p)
    t = T(dur)
    way = curve(dur, (0, 3900 * p), (0.1, 3000 * p), (dur, 1450 * p)) * (1 + 0.012 * np.sin(2 * np.pi * 38 * t))
    whine = (tone(way) + 0.4 * tone(way * 1.51) + 1.1 * unit(sweep(noise(rng, dur), way, 14))) * curve(dur, (0, 0), (0.012, 1), (0.1, 0.55), (0.3, 0.1), (dur, 0))
    return mix(dur, (0.7, unit(knock)), (0.6, unit(chip)), (0.4, wood), (0.2, unit(whine)), (0.25, rubble(rng, dur, 9, 0.03, 0.22, 900, 3800)))


def click(rng, f, dur=0.06, tau=0.004):
    """A small piece of metal snapping shut."""
    y = sum(g * tone(np.full(int(dur * SR), f * r)) * decay(dur, tau * l, 0.0002) for r, g, l in ((1, 1, 1.6), (1.73, 0.8, 1), (2.9, 0.6, 0.7)))
    return unit(y + 0.8 * bp(noise(rng, dur), f, f * 4) * decay(dur, tau * 0.5, 0.0002))


@effect("empty", -26)
def empty(i, rng):
    wood = hit("growl", 57.99, 0.06, 1.7)
    return mix(0.13, (0.8, click(rng, 2100)), (0.35, wood), (0.35, click(rng, 1350), 0.038), (0.2, lp(click(rng, 420, 0.06, 0.008), 900), 0.038))


@effect("reload", -23)
def reload(i, rng):
    dur = 1.12
    y = np.zeros(int(dur * SR))
    # A hand on leather from the very start, so that the file does not begin in silence.
    grip = bp(noise(rng, 0.14), 500, 2600) * curve(0.14, (0, 0), (0.003, 0.6), (0.03, 0.35), (0.09, 0.8), (0.14, 0))
    spin = np.zeros(int(0.16 * SR))
    for at in (0, 0.03, 0.056, 0.08, 0.102, 0.122):
        c = click(rng, 3300, 0.03, 0.0018)
        a = int(at * SR)
        spin[a : a + len(c)] += c[: len(spin) - a]
    thunk = lp(hit("ringer", 7.39, 0.12, 1.5), 900)
    y += mix(dur, (0.16, unit(grip)), (0.8, click(rng, 1250, 0.08, 0.008), 0.12), (0.35, thunk, 0.12), (0.12, spin, 0.79))
    for n in range(6):
        note = 2637 * 2 ** ((0, 2, 4, 7, 9, 12)[n] / 12)
        at = 0.27 + n * 0.088
        y += mix(dur, (0.22 + 0.02 * n, ring(0.2, note, 0.045), at), (0.16, click(rng, 2600, 0.03, 0.0015), at))
    shut = hit("crack", 5.26, 0.1, 1.15)
    y += mix(dur, (1.0, click(rng, 1050, 0.1, 0.01), 0.95), (0.6, shut, 0.95), (0.6, thunk, 0.952), (0.4, click(rng, 1900), 0.968))
    return y * out_fade(len(y), 0.05)


@effect("dodge", -21)
def dodge(i, rng):
    dur = 0.28
    t = T(dur)
    air = sweep(noise(rng, dur), curve(dur, (0, 500), (0.1, 1900), (dur, 420)), 1.0)
    flap = 1 + 0.45 * np.sin(2 * np.pi * (31 * t + 0.25)) * np.exp(-t / 0.2)
    real = span("whoosh", 1.42, dur, 2.6)
    return (unit(air) + 0.5 * hp(real, 200)) * flap * curve(dur, (0, 0), (0.003, 0.14), (0.085, 1), (0.16, 0.5), (dur, 0))


@effect("hurt", -15, 2)
def hurt(i, rng):
    dur = 0.6
    p = (1, 0.88)[i]
    blow = hit("punch", (52.02, 80.02)[i], 0.5, 0.85 * p)
    flesh = lp(hit("crack", (4.04, 8.84)[i], 0.2, 0.75 * p), 1500)
    sub = drop(0.4, 105 * p, 40, 0.2) * decay(0.4, 0.11, 0.002)
    ear = tone(np.full(int(dur * SR), 660 * p)) * curve(dur, (0, 0), (0.05, 1), (dur, 0))
    air = lp(noise(rng, dur), 900) * decay(dur, 0.09, 0.004)
    y = sat(mix(dur, (0.9, blow), (0.6, flesh), (0.6, along(sub, blow)), (0.3, unit(air))), 2.4)
    return mix(dur, (0.8, y), (0.7, small(y, 4) * decay(dur, 0.12)), (0.03, ear)) * out_fade(int(dur * SR), 0.25)


@effect("windup", -18)
def windup(i, rng):
    dur = 0.6
    up = np.linspace(0, 1, int(dur * SR))
    f = 95 * 2 ** (1.9 * up**1.4)
    # Two rough tones a tritone apart, trembling faster and faster.
    voice = np.tanh(3 * tone(f)) + 0.7 * np.tanh(3 * tone(f * 1.414))
    shake = 0.6 + 0.4 * tone(9 + 22 * up)
    hiss = sweep(noise(rng, dur), 400 * 2 ** (3.2 * up), 2.2)
    beast = span("growl", 47.5, dur, 1.2)
    grow = curve(dur, (0, 0), (0.003, 0.13), (0.3, 0.42), (0.55, 1), (0.585, 1), (dur, 0))
    return sat((0.4 * lp(voice, 2200) * shake + 0.5 * unit(hiss) + 0.35 * beast) * grow, 1.5)


@effect("slash", -17)
def slash(i, rng):
    dur = 0.3
    y = np.zeros(int(dur * SR))
    # Four claws, one just behind the other.
    for n in range(4):
        d = 0.21
        air = sweep(noise(rng, d), curve(d, (0, 900 + 250 * n), (0.07, 3600 + 500 * n), (d, 800)), 2.4)
        rag = 0.45 + 0.55 * (lp(noise(rng, d), 70 + 20 * n) > 0)
        y += mix(dur, (0.8, unit(air * lp(rag, 400) * curve(d, (0, 0), (0.003, 0.2), (0.055, 1), (0.11, 0.45), (d, 0))), 0.022 * n))
    low = sweep(noise(rng, dur), curve(dur, (0, 250), (0.1, 700), (dur, 180)), 1.2) * curve(dur, (0, 0), (0.08, 1), (dur, 0))
    return sat(unit(y) + 0.6 * unit(low), 1.6)


@effect("rise", -18.5)
def rise(i, rng):
    dur = 1.0
    env = curve(dur, (0, 0), (0.003, 0.15), (0.45, 0.6), (0.72, 1), (0.82, 0.6), (dur, 0))
    ground = lp(noise(rng, dur), 130, 2)
    beast = lp(span("growl", 2.2, dur, 0.8), 900)
    moan = np.tanh(2 * tone(curve(dur, (0, 48), (0.75, 98), (dur, 88))))
    breath = sweep(noise(rng, dur), curve(dur, (0, 220), (0.75, 1300), (dur, 600)), 1.5)
    stones = rubble(rng, dur, 46, 0.02, 0.85)
    return sat(mix(dur, (0.6, unit(ground)), (0.5, beast), (0.35, moan), (0.7, unit(breath))) * env + 0.6 * stones * (0.35 + 0.65 * env), 1.4) * out_fade(int(dur * SR), 0.15)


@effect("step", -30, 4)
def step(i, rng):
    dur = 0.17
    p = (1, 0.93, 1.06, 0.97)[i]
    toe = (0.052, 0.058, 0.047, 0.055)[i]
    heel = lp(hit("punch", (4.77, 12.77, 89.27, 91.27)[i], dur, 1.7 * p), 600)
    sole = tone(np.full(int(0.05 * SR), 640 * p)) * decay(0.05, 0.005)
    grit = bp(noise(rng, 0.07), 900, 4200) * decay(0.07, 0.01, 0.0005)
    return mix(dur, (0.6, heel * decay(dur, 0.03)), (0.4, sole), (0.55, unit(grit)), (0.25, unit(grit[::-1]) * out_fade(len(grit), 0.02), toe))


@effect("phone-ring", -18)
def phone_ring(i, rng):
    dur = 0.9
    src = np.zeros(int(1.3 * SR))
    gongs = [0.7 * ring(0.5, f, 0.14, GONG) + 0.5 * hp(hit(*b), 700) for f, b in ((1050, ("ringer", 8.64, 0.5, 1.0)), (1290, ("phone", 43.87, 0.5, 0.8)))]
    for n in range(26):
        a = int((n / 21 + rng.uniform(0, 0.003)) * SR)
        g = gongs[n % 2][: max(0, len(src) - a)]
        src[a : a + len(g)] += g * rng.uniform(0.8, 1)
    # The tape it plays from speeds up and staggers.
    t = T(dur)
    speed = 0.78 + 0.5 * (t / dur) ** 1.3 + 0.05 * np.sin(2 * np.pi * 6.5 * t)
    y = np.interp(np.cumsum(speed), np.arange(len(src)), src)
    body = bp(y, 250, 900)
    return sat(0.8 * unit(y) + 0.35 * unit(body), 1.8) * curve(dur, (0, 0.7), (0.6, 1), (0.8, 1), (dur, 0))


@effect("phone-blast", -13)
def phone_blast(i, rng):
    dur = 1.3
    boom = hit("drums", 2.89, 1.0, 0.95)
    sub = drop(0.8, 140, 36, 0.4) * decay(0.8, 0.22, 0.002)
    bells = ring(dur, 740, 0.35, GONG) + ring(dur, 1046, 0.3, GONG)
    tremble = 0.65 + 0.35 * np.sin(2 * np.pi * 21 * T(dur))
    wave = sweep(noise(rng, dur), curve(dur, (0, 4200), (0.25, 1500), (dur, 220)), 1.6) * curve(dur, (0, 0.3), (0.05, 1), (0.5, 0.3), (dur, 0))
    slam = hit("phone", 81.87, 0.3, 0.8)
    return sat(mix(dur, (0.7, boom), (0.7, along(sub, boom)), (0.4, unit(bells) * tremble), (0.55, unit(wave)), (0.3, slam)), 2.0) * out_fade(int(dur * SR), 0.5)


CLACKS = (57.99, 53.99, 66.24, 107.62, 107.87, 58.49)


def tooth(rng, n, p=1.0):
    bone = hit("growl", CLACKS[n % 6], 0.07, 1.5 * p)
    return unit(hp(bone, 500) * decay(0.07, 0.016, 0.0002) + 0.6 * click(rng, 1500 * p, 0.07, 0.0035))


@effect("teeth-chatter", -21)
def teeth_chatter(i, rng):
    dur = 0.6
    y = np.zeros(int(dur * SR))
    at = 0.0
    n = 0
    while at < 0.52:
        y += mix(dur, (rng.uniform(0.55, 1), tooth(rng, n, rng.uniform(0.85, 1.2)), at), (0.25, tooth(rng, n + 3, 1.5), at + 0.009))
        at += rng.uniform(0.026, 0.05)
        n += 1
    return y


@effect("teeth-bite", -16)
def teeth_bite(i, rng):
    dur = 0.4
    jaw = lp(hit("punch", 24.77, 0.3, 0.8), 1500)
    thump = drop(0.25, 150, 55, 0.12) * decay(0.25, 0.06, 0.001)
    y = mix(dur, (0.8, tooth(rng, 0, 0.75)), (0.6, tooth(rng, 2, 0.95), 0.007), (0.5, tooth(rng, 3, 0.6), 0.016), (0.7, jaw), (0.6, thump))
    crunch = rubble(rng, dur, 26, 0.01, 0.17, 900, 4200)
    return sat(y + 0.4 * crunch, 2.0)


@effect("pursuer-step", -17, 2)
def pursuer_step(i, rng):
    dur = 0.8
    p = (0.72, 0.66)[i]
    foot = lp(hit("drums", (16.03, 36.71)[i], dur, p), 500)
    sub = drop(0.5, 75, 34, 0.25) * decay(0.5, 0.14, 0.002)
    weight = lp(hit("metal", (13.65, 31.65)[i], 0.6, 0.8 * p), 900)
    low = mix(dur, (0.8, foot * decay(dur, 0.25)), (0.6, along(sub, foot)))
    return sat(mix(dur, (0.8, low), (0.7, small(low) * decay(dur, 0.16)), (0.35, weight), (0.35, rubble(rng, dur, 26, 0.02, 0.45, 250, 1800))), 1.8) * out_fade(int(dur * SR), 0.35)


@effect("pursuer-charge", -13.5)
def pursuer_charge(i, rng):
    dur = 1.0
    t = T(dur)
    beast = span("growl", 84, dur, 0.62) + 0.7 * span("growl", 93, dur, 0.45)
    f = curve(dur, (0, 55), (0.35, 92), (0.75, 84), (dur, 50)) * (1 + 0.03 * lp(rng.normal(size=len(t)) * 6, 25))
    chest = np.tanh(4 * tone(f)) + 0.6 * np.tanh(4 * tone(f * 1.335))
    rasp = sweep(noise(rng, dur), curve(dur, (0, 350), (0.35, 1300), (dur, 380)), 1.4)
    rattle = 0.55 + 0.45 * np.sign(tone(curve(dur, (0, 24), (0.4, 38), (dur, 22))))
    y = 0.5 * unit(beast) + 0.4 * lp(chest, 1600) * lp(rattle, 250) + 0.4 * small(chest, 3, 250, 1500) * lp(rattle, 250) + 0.9 * unit(rasp) * lp(rattle, 300)
    return sat(y * curve(dur, (0, 0), (0.003, 0.3), (0.28, 1), (0.7, 0.85), (dur, 0)), 2.4)


@effect("pursuer-slam", -9.5, rate=160)
def pursuer_slam(i, rng):
    dur = 1.9
    big = hit("drums", 2.89, 1.7, 0.72)
    wall = lp(hit("metal", 91.56, 1.2, 0.7), 1400)
    crackle = hit("crack", 4.04, 0.4, 0.7)
    sub = drop(1.2, 92, 27, 0.6) * decay(1.2, 0.36, 0.002)
    dust = lp(noise(rng, dur), 700) * curve(dur, (0, 0), (0.04, 1), (0.5, 0.35), (dur, 0))
    y = sat(mix(dur, (0.9, big), (0.5, along(wall, big)), (0.7, crackle), (0.9, along(sub, big))), 3.0)
    return sat(mix(dur, (0.8, y), (0.8, small(y, 4) * decay(dur, 0.3)), (0.3, unit(dust)), (0.4, rubble(rng, dur, 90, 0.05, 1.1, 250, 2600))), 1.3) * out_fade(int(dur * SR), 0.8)


@effect("clock-tick", -20)
def clock_tick(i, rng):
    dur = 0.3
    gear = hit("clock", 86.72, 0.26, 0.9)
    wood = hit("growl", 60.74, 0.15, 0.7)
    low = drop(0.2, 210, 110, 0.05) * decay(0.2, 0.025)
    return sat(mix(dur, (0.8, click(rng, 1150, 0.12, 0.009)), (0.5, gear * decay(0.26, 0.05)), (0.5, wood), (0.5, low), (0.3, click(rng, 2300), 0.03)), 1.4)


@effect("clock-bell", -12.5)
def clock_bell(i, rng):
    dur = 3.2
    toll = hit("bell", 0.74, dur, 0.92)
    strike = ring(dur, 233, 0.9, GONG)
    knock = click(rng, 700, 0.1, 0.008)
    sub = tone(np.full(int(dur * SR), 58.3)) * decay(dur, 0.8, 0.004)
    return sat(mix(dur, (0.9, toll), (0.3, strike), (0.3, knock), (0.25, sub)), 1.6) * out_fade(int(dur * SR), 1.6)


@effect("clock-scythe", -13.5)
def clock_scythe(i, rng):
    dur = 1.0
    t = T(dur)
    pass_by = curve(dur, (0, 0), (0.004, 0.09), (0.25, 0.3), (0.47, 1), (0.56, 0.85), (0.75, 0.25), (dur, 0))
    way = curve(dur, (0, 180), (0.47, 1500), (0.6, 900), (dur, 160))
    air = unit(sweep(noise(rng, dur), way, 1.3)) + 0.6 * unit(sweep(noise(rng, dur), way * 3.1, 2.5))
    real = span("whoosh", 0.75, dur, 1.4)
    low = np.tanh(2 * tone(curve(dur, (0, 70), (0.5, 105), (dur, 48))))
    edge = tone(curve(dur, (0, 2500), (0.5, 2350), (dur, 1900))) + 0.6 * tone(curve(dur, (0, 3730), (0.5, 3510), (dur, 2830)))
    return sat((0.6 * unit(air) + 0.5 * unit(hp(real, 160)) + 0.22 * low + 0.07 * edge) * pass_by, 2.0)


@effect("clock-heart", -16)
def clock_heart(i, rng):
    dur = 0.8

    def beat(p):
        skin = lp(hit("punch", 16.0, 0.3, 0.75 * p), 260, 2)
        y = sat(0.7 * unit(skin) + 0.7 * along(drop(0.3, 88 * p, 42 * p, 0.12) * decay(0.3, 0.075, 0.003), skin), 2.6)
        return y + 0.6 * small(y, 4, 160, 700)

    return mix(dur, (1, beat(1.0)), (0.75, beat(1.18), 0.27), (0.12, click(rng, 900, 0.06, 0.006)), (0.08, click(rng, 1100, 0.06, 0.006), 0.27)) * out_fade(int(dur * SR), 0.2)


@effect("over", -11, rate=160)
def over(i, rng):
    dur = 3.0
    big = hit("drums", 40.25, 1.8, 0.7)
    toll = hit("bell", 0.74, dur, 0.6)
    sub = drop(2.0, 98, 29, 1.3) * decay(2.0, 0.6, 0.002)
    dying = sum(tone(curve(dur, (0, f), (dur, f * 0.7))) for f in (146.8, 174.6, 207.7)) * curve(dur, (0, 0), (0.15, 1), (dur, 0))
    air = sweep(noise(rng, dur), curve(dur, (0, 1200), (dur, 120)), 1.2) * decay(dur, 0.7, 0.03)
    return sat(mix(dur, (0.9, big), (0.6, along(toll, big)), (0.7, along(sub, big)), (0.12, unit(dying)), (0.2, unit(air))), 2.0) * out_fade(int(dur * SR), 1.6)


# The two other weapons.


@effect("crescent-shot", -10.8, 2, 192, -3)
def crescent_shot(i, rng):
    dur = 0.6
    pitch = (1.0, 0.9)[i]
    # Two barrels, the second a few milliseconds behind: a wide, ragged crack.
    snap = unit(bp(noise(rng, 0.08), 1300, 6000)) * decay(0.08, 0.008, 0.0002)
    crack = mix(0.1, (0.9, snap), (0.7, snap, 0.009))
    # The blast: a burst of air as broad as the cone of light.
    blast = sweep(noise(rng, 0.35), curve(0.35, (0, 1900 * pitch), (0.06, 800), (0.35, 260)), 0.6) * decay(0.35, 0.045, 0.002)
    punch = drop(0.3, 330 * pitch, 120 * pitch, 0.08) * decay(0.3, 0.065, 0.003)
    body = drop(0.5, 112 * pitch, 38 * pitch, 0.2) * curve(0.5, (0, 0), (0.005, 1), (0.1, 0.9), (0.2, 0.5), (0.33, 0.13), (0.5, 0))
    skin = hit("drums", (10.14, 29.96)[i], 0.45, 0.95 * pitch)
    skin = along(unit(lp(skin, 260, 2)) * decay(0.45, 0.1, 0.003), body)
    crate = hit("punch", (11.77, 26.27)[i], 0.25, 0.8 * pitch) * decay(0.25, 0.06)
    dry = mix(dur, (1.1, crack), (0.75, unit(blast)), (0.75, punch), (0.85, body), (0.4, skin), (0.45, along(crate, punch)), (0.7, small(body, 6, 170, 900) * decay(0.5, 0.1)))
    dry = lift(sat(dry + 0.16 * dry * abs(dry), 2.3), 240, 1.1)
    dry *= 1 + 0.6 * np.exp(-T(dur) / 0.016)
    dark = unit(bp(noise(rng, dur), 120, 700)) * decay(dur, 0.15, 0.03)
    star = sparkle(rng, dur, 18, 0.02, 0.3, 2400, 6400, 0.09)
    return mix(dur, (1, dry), (0.6, crack), (0.3, dark), (0.08, star)) * out_fade(int(dur * SR), 0.28)


@effect("telescope-shot", -10.2, 2, 192, -3)
def telescope_shot(i, rng):
    dur = 1.15
    pitch = (1.0, 0.93)[i]
    # The hardest crack of the three: a steel strike under white noise, and the air splitting after it.
    white = unit(bp(noise(rng, 0.06), 1800, 6500, 2)) * decay(0.06, 0.0055, 0.0001)
    steel = unit(hp(hit("bolt", (24.88, 31.67)[i], 0.08, 1.2 * pitch), 900)) * decay(0.08, 0.012, 0.0002)
    crack = mix(0.09, (1, white), (0.6, steel), (0.55, white, 0.014))
    punch = drop(0.3, 420 * pitch, 140 * pitch, 0.07) * decay(0.3, 0.055, 0.004)
    body = drop(0.7, 108 * pitch, 34 * pitch, 0.26) * curve(0.7, (0, 0), (0.006, 1), (0.12, 0.95), (0.25, 0.5), (0.45, 0.13), (0.7, 0))
    skin = hit("drums", (27.39, 47.96)[i], 0.6, 0.85 * pitch)
    skin = along(unit(lp(skin, 220, 2)) * decay(0.6, 0.13, 0.004), body)
    dry = mix(dur, (1.4, crack), (0.95, punch), (0.95, body), (0.4, skin), (0.8, small(body, 6, 170, 1000) * decay(0.7, 0.1)))
    dry = lift(sat(dry + 0.16 * dry * abs(dry), 2.3), 240, 1.7)
    dry *= 1 + 0.7 * np.exp(-T(dur) / 0.015)
    # The echo: a real boom that dies slowly, and the crack thrown back from far walls, darker each time.
    boom = unit(bp(hit("bolt", (49.39, 3.07)[i], dur, pitch), 110, 1500)) * curve(dur, (0, 0), (0.05, 0.6), (0.2, 1), (dur, 0.45))
    slap = unit(bp(noise(rng, 0.3), 500, 2600)) * decay(0.3, 0.05, 0.006)
    walls = sum(mix(dur, (g, lp(slap, f), at)) for g, f, at in ((0.8, 3200, 0.17), (0.6, 2000, 0.31), (0.42, 1300, 0.5), (0.28, 900, 0.72)))
    star = sparkle(rng, dur, 16, 0.05, 0.7, 2800, 6800, 0.14)
    return mix(dur, (1, dry), (0.9, crack), (0.8, boom), (0.5, unit(walls)), (0.06, star)) * out_fade(int(dur * SR), 0.5)


def slide(rng, dur, low, high):
    """Steel drawn over oiled steel."""
    way = np.linspace(low, high, int(dur * SR))
    grain = 0.7 + 0.3 * tone(np.full(len(way), 95.0))
    return unit(sweep(noise(rng, dur), way, 2.5) * grain * curve(dur, (0, 0), (dur * 0.2, 0.7), (dur * 0.85, 1), (dur, 0)))


def leather(rng, dur=0.14):
    """A hand closing on a grip."""
    return unit(bp(noise(rng, dur), 500, 2600) * curve(dur, (0, 0), (0.003, 0.6), (dur * 0.25, 0.35), (dur * 0.65, 0.8), (dur, 0)))


def knock(low, dur=0.12):
    """The weight of a heavy part coming to rest."""
    return drop(dur, low * 1.6, low, 0.03) * decay(dur, 0.022, 0.0008)


@effect("crescent-reload", -22)
def crescent_reload(i, rng):
    dur = 1.3
    latch = hit("bolt", 12.06, 0.16, 1.25)
    hinge = lp(hit("bolt", 24.88, 0.25, 0.8), 3500)
    shut = hit("bolt", 31.67, 0.18, 0.85)
    y = mix(dur, (0.16, leather(rng)), (0.35, latch, 0.07), (0.6, hinge, 0.17), (0.5, knock(150), 0.17), (0.1, slide(rng, 0.1, 900, 1700), 0.24))
    # Two shells: each slips in and stops with a hollow brass note, the second a tone higher.
    for at, f in ((0.52, 1174.7), (0.77, 1318.5)):
        stop = mix(0.2, (0.6, click(rng, 1500, 0.08, 0.007)), (0.35, ring(0.2, f, 0.05)), (0.5, knock(260)))
        y += mix(dur, (0.13, slide(rng, 0.09, 1100, 2300), at - 0.08), (0.6, stop, at))
    y += mix(dur, (0.12, slide(rng, 0.09, 1500, 800), 1.03), (1.0, shut, 1.12), (0.8, knock(135, 0.16), 1.12), (0.4, click(rng, 1900), 1.137))
    return sat(y, 1.3) * out_fade(int(dur * SR), 0.05)


@effect("telescope-reload", -22)
def telescope_reload(i, rng):
    dur = 1.25
    up = hit("bolt", 12.06, 0.16, 1.1)
    back = hit("bolt", 24.88, 0.22, 0.95)
    home = hit("bolt", 40.95, 0.22, 0.85)
    lock = hit("bolt", 31.67, 0.15, 1.15)
    seat = mix(0.25, (0.5, click(rng, 1300, 0.08, 0.008)), (0.4, ring(0.25, 880, 0.07)), (0.5, knock(230)))
    return sat(
        mix(
            dur,
            (0.14, leather(rng)),
            (0.5, up, 0.07),
            (0.2, slide(rng, 0.13, 900, 2300), 0.18),
            (0.75, back, 0.31),
            (0.45, knock(170), 0.31),
            (0.12, slide(rng, 0.13, 1700, 2900), 0.49),
            (0.65, seat, 0.62),
            (0.22, slide(rng, 0.14, 2300, 1000), 0.79),
            (0.9, home, 0.93),
            (0.7, knock(140, 0.16), 0.93),
            (0.75, lock, 1.09),
            (0.4, click(rng, 1700), 1.105),
        ),
        1.3,
    ) * out_fade(int(dur * SR), 0.05)


@effect("weapon-switch", -24)
def weapon_switch(i, rng):
    dur = 0.36
    # One slides into the leather, the other comes up and is gripped.
    swing = sweep(noise(rng, 0.2), curve(0.2, (0, 500), (0.1, 1500), (0.2, 700)), 1.0) * curve(0.2, (0, 0), (0.1, 1), (0.2, 0))
    clasp = hit("bolt", 12.06, 0.12, 1.4)
    grip = hit("bolt", 24.88, 0.12, 1.1)
    return mix(dur, (0.5, leather(rng, 0.13)), (0.3, clasp, 0.05), (0.4, knock(190), 0.052), (0.35, unit(swing), 0.1), (0.4, leather(rng, 0.1), 0.2), (0.55, grip, 0.25), (0.45, knock(230), 0.25))


# The three cards. All of them, and the held chords they are cut from, are in D major.


def card(rng, dur, f=1174.7):
    """A card turned over in the fingers, and it answers."""
    flick = bp(noise(rng, 0.03), 1800, 7000) * decay(0.03, 0.005, 0.0004)
    return mix(dur, (0.5, unit(flick)), (0.5, ring(dur, f, 0.12)), (0.25, ring(dur, f * 1.498, 0.1), 0.03))


@effect("angel-call", -15)
def angel_call(i, rng):
    dur = 0.95
    up = np.linspace(0, 1, int(dur * SR))
    # The choir climbs an octave while the air comes down on it.
    speed = 2 ** (up**1.5)
    voices = unit(hp(glide("choir", 122.1, speed), 260)) + 0.55 * unit(hp(glide("choir", 122.4, speed * 1.498), 500))
    tree = hp(span("gold", 23.9, dur, 1.6), 1800)
    air = sweep(noise(rng, dur), curve(dur, (0, 6500), (0.45, 3600), (dur, 420)), 1.1)
    low = tone(curve(dur, (0, 210), (dur, 62))) * up**2
    swell = curve(dur, (0, 0.05), (0.3, 0.3), (0.7, 0.75), (0.9, 1), (dur, 0.9))
    stars = sparkle(rng, dur, 26, 0.05, 0.85, 2300, 7400, 0.09)
    y = mix(dur, (0.55, unit(voices) * swell), (0.75, unit(air) * swell**1.6), (0.3, low), (0.16, unit(tree) * swell), (0.22, stars * swell))
    return sat(y, 1.5) + 0.3 * card(rng, dur)


@effect("angel-land", -8.5, rate=192)
def angel_land(i, rng):
    dur = 1.8
    # The thump: a big drum and a falling tone, round, and driven until small speakers have it too.
    big = lp(hit("drums", 2.89, 1.2, 0.9), 900)
    sub = drop(dur, 118, 37, 0.32) * decay(dur, 0.27, 0.0015) * out_fade(int(dur * SR), 0.9)
    chest = drop(0.5, 260, 96, 0.13) * decay(0.5, 0.085, 0.001)
    low = sat(mix(dur, (0.8, big * decay(1.2, 0.3)), (1.0, along(sub, big)), (0.6, along(chest, big))), 2.6)
    # Stone: the first blow of a boulder, a hard crack, then what falls after it.
    slab = hit("boulder", 28.17, 0.6, 0.85)
    slab = unit(hp(slab, 180)) * decay(0.6, 0.12)
    snap = unit(bp(noise(rng, 0.09), 1100, 6000)) * decay(0.09, 0.014, 0.0002)
    cracks = mix(0.5, *((g, snap, at) for g, at in ((1, 0), (0.5, 0.031), (0.6, 0.074), (0.35, 0.13), (0.25, 0.21))))
    debris = rubble(rng, dur, 110, 0.06, 1.0, 350, 3600) * decay(dur, 0.45)
    dust = unit(lp(noise(rng, dur), 900)) * curve(dur, (0, 0), (0.05, 1), (0.4, 0.4), (dur, 0))
    blow = sat(mix(dur, (0.8, low), (0.85, small(low, 5, 170, 1200) * decay(dur, 0.2)), (0.6, slab), (0.7, cracks), (0.12, dust)), 1.8)
    blow = lift(blow, 260, 1.6)
    # Gold: bells and voices open up behind the blow, once it has let go of the ear.
    bloom = curve(dur, (0, 0), (0.05, 0.1), (0.24, 1), (0.6, 0.8), (1.2, 0.35), (dur, 0))
    bells = unit(hp(span("gold", 41.57, dur), 200)) + 0.5 * ring(dur, 587.3, 0.7, GONG) + 0.5 * ring(dur, 1174.7, 0.6)
    voices = unit(hp(span("choir", 121.2, dur, 2.0), 260)) + 0.5 * unit(hp(span("choir", 123.0, dur), 260))
    gold = 0.55 * unit(bells) + 0.55 * unit(voices) + 0.25 * sparkle(rng, dur, 40, 0.1, 1.3, 2300, 7400, 0.2)
    return mix(dur, (1, blow), (0.75, unit(gold) * bloom), (0.4, debris)) * out_fade(int(dur * SR), 0.7)


@effect("sight-in", -15.5)
def sight_in(i, rng):
    dur = 0.9
    # Time runs down like a tape; the rush is drawn in and swallowed at 0.42 s.
    speed = curve(dur, (0, 1.5), (0.12, 1.4), (0.5, 0.42), (dur, 0.3))
    tape = glide("gold", 41.6, speed) * curve(dur, (0, 0.5), (0.2, 1), (0.5, 0.45), (dur, 0))
    rush = sweep(noise(rng, dur), curve(dur, (0, 5200), (0.42, 500), (dur, 160)), 1.5)
    rush = unit(rush * curve(dur, (0, 0.12), (0.36, 1), (0.42, 0.9), (0.47, 0.06), (dur, 0)))
    sinks = tone(330 * 2 ** (-2.4 * np.minimum(1, T(dur) / 0.55) ** 0.8)) * curve(dur, (0, 0), (0.05, 0.6), (0.42, 1), (dur, 0))
    # The eye: glass that opens instead of being struck.
    lid = curve(dur, (0, 0), (0.3, 0), (0.5, 1), (0.62, 0.8), (dur, 0))
    eye = sum(g * tone(np.full(len(lid), f)) * (1 + 0.25 * tone(np.full(len(lid), b))) for f, g, b in EYE)
    return sat(mix(dur, (0.4, tape), (0.6, rush), (0.4, sinks), (0.42, unit(eye) * lid)), 1.5) + 0.25 * card(rng, dur, 1480)


# Pitch, gain and trembling of the glass tone that Lucid Sight opens and shuts.
EYE = ((1174.7, 1, 5.1), (1177.5, 0.7, 6.3), (1760, 0.6, 7.1), (2960, 0.3, 8.3), (4990, 0.12, 9.7))


@effect("sight-out", -16.5)
def sight_out(i, rng):
    dur = 0.6
    at = 0.52
    # The same way back, faster: glass shuts, the tape picks up, and the world is there again.
    speed = curve(dur, (0, 0.32), (0.2, 0.45), (at, 1.5), (dur, 1.5))
    tape = glide("gold", 41.6, speed) * curve(dur, (0, 0), (0.01, 0.3), (0.4, 0.9), (at, 1), (dur, 0))
    rush = sweep(noise(rng, dur), curve(dur, (0, 250), (0.25, 700), (at, 5200), (dur, 3000)), 1.5)
    rush = unit(rush * curve(dur, (0, 0.05), (0.2, 0.25), (at - 0.02, 1), (dur, 0)))
    climb = tone(62 * 2 ** (2.4 * np.minimum(1, T(dur) / at) ** 1.4)) * curve(dur, (0, 0), (0.05, 0.6), (at, 1), (dur, 0))
    lid = curve(dur, (0, 0), (0.004, 0.8), (0.1, 1), (0.34, 0), (dur, 0))
    eye = sum(g * tone(np.full(len(lid), f)) for f, g, _ in EYE)
    snap = bp(noise(rng, 0.06), 900, 5000) * decay(0.06, 0.008, 0.0003)
    return sat(mix(dur, (0.4, tape), (0.6, rush), (0.4, climb), (0.36, unit(eye) * lid), (0.5, unit(snap), at)), 1.5)


@effect("embrace-call", -18)
def embrace_call(i, rng):
    dur = 0.7
    # A fourth upwards, from A to D: strings, and voices that hum above them.
    speed = 0.749 * 2 ** (np.minimum(1, T(dur) / 0.42) ** 0.8 * 5 / 12)
    bows = lp(unit(hp(glide("strings", 57.4, speed), 130)), 3200)
    hum = lp(unit(hp(glide("choir", 122.6, speed * 2), 300)), 2400)
    glow = curve(dur, (0, 0), (0.01, 0.12), (0.4, 1), (0.52, 0.9), (dur, 0))
    stars = sparkle(rng, dur, 12, 0.08, 0.5, 1700, 4700, 0.12)
    return mix(dur, (0.6, unit(bows) * glow), (0.42, unit(hum) * glow), (0.09, stars), (0.16, lp(card(rng, dur, 880), 5000)))


@effect("embrace-close", -16.5)
def embrace_close(i, rng):
    dur = 0.6

    def beat(p):
        y = lp(hit("punch", 16.0, 0.3, 0.75 * p), 240, 2) * decay(0.3, 0.09, 0.006)
        y = sat(0.6 * unit(y) + 0.7 * along(drop(0.3, 92 * p, 48 * p, 0.12) * decay(0.3, 0.075, 0.006), y), 2.2)
        return y + 0.9 * small(y, 3, 150, 700) * decay(0.3, 0.07)

    # Two big soft arms: cloth and down, pressed together.
    down = lp(noise(rng, dur), 750, 2) * curve(dur, (0, 0), (0.025, 1), (0.09, 0.5), (0.25, 0.12), (dur, 0))
    cloth = bp(noise(rng, 0.25), 500, 1800) * curve(0.25, (0, 0), (0.03, 1), (0.25, 0))
    warm = lp(span("strings", 57.6, dur), 900, 2) * curve(dur, (0, 0), (0.06, 1), (0.3, 0.6), (dur, 0))
    return mix(dur, (0.8, beat(1.0)), (0.6, beat(1.12), 0.24), (0.55, unit(down)), (0.12, unit(cloth)), (0.28, unit(warm))) * out_fade(int(dur * SR), 0.18)


@effect("embrace-burst", -15.5)
def embrace_burst(i, rng):
    dur = 1.4
    # No blow in it: everything opens within a tenth of a second and floats away.
    opens = curve(dur, (0, 0), (0.012, 0.25), (0.09, 1), (0.4, 0.75), (dur, 0))
    chord = lp(span("strings", 57.6, dur), 2600) + 0.6 * lp(unit(hp(span("choir", 122.1, dur, 2.0), 300)), 3800)
    bells = sum(g * ring(dur, f, 0.45) for f, g in ((587.3, 1), (740, 0.7), (880, 0.7), (1174.7, 0.5)))
    tree = hp(span("gold", 23.7, dur, 1.35), 1500) * curve(dur, (0, 0), (0.05, 1), (0.7, 0.7), (dur, 0))
    chimes = np.zeros(int(dur * SR))
    for n, up in enumerate((0, 4, 7, 12, 16, 19)):
        at = 0.05 + 0.07 * n
        chimes += mix(dur, (0.8 - 0.07 * n, ring(dur - at, 1174.7 * 2 ** (up / 12), 0.28), at))
    breath = sweep(noise(rng, dur), curve(dur, (0, 500), (0.25, 1900), (dur, 3200)), 0.8) * curve(dur, (0, 0), (0.08, 1), (0.5, 0.25), (dur, 0))
    soft = drop(0.6, 98, 73.4, 0.15) * decay(0.6, 0.14, 0.02)
    gold = sparkle(rng, dur, 44, 0.06, 1.1, 1900, 6800, 0.18)
    y = mix(dur, (0.5, unit(chord) * opens), (0.25, unit(bells) * np.minimum(1, T(dur) / 0.015)), (0.24, unit(chimes)), (0.12, unit(tree)), (0.14, unit(breath)), (0.28, along(soft, chord)), (0.2, gold))
    return y * out_fade(int(dur * SR), 0.6)


@effect("fizzle", -27)
def fizzle(i, rng):
    dur = 0.18
    # A spark that does not catch: a puff on paper and a tone that sinks at once.
    puff = sweep(noise(rng, dur), curve(dur, (0, 2300), (0.08, 700), (dur, 400)), 1.0) * decay(dur, 0.028, 0.002)
    sinks = lp(np.tanh(2 * drop(dur, 392, 247, 0.09)), 1400) * decay(dur, 0.035, 0.002)
    spit = rubble(rng, dur, 9, 0.005, 0.09, 1200, 3800)
    return mix(dur, (0.7, unit(puff)), (0.5, sinks), (0.25, spit)) * out_fade(int(dur * SR), 0.05)


# The boss: the Marionette. Wood, porcelain and steel strings; whatever has a pitch in it is in D minor.


def strain(rng, dur, rate, wood=((310, 1), (690, 0.8), (1350, 0.6), (2500, 0.35)), rough=0.25):
    """Rope or wood that sticks and slips under a load: a ragged train of tiny jerks, heard through a wooden body."""
    n = int(dur * SR)
    way = np.cumsum(rate * (1 + rough * unit(lp(rng.normal(size=n), 30)))) / SR
    jerks = np.zeros(n)
    at = np.where(np.diff(np.floor(way)) > 0)[0]
    jerks[at] = rng.uniform(0.35, 1, len(at))
    return unit(sum(g * unit(bp(jerks, f * 0.86, f * 1.16)) for f, g in wood))


def wire(dur, f, tau, bright=14, slack=0.0, tight=0.03):
    """A plucked steel string: stiff partials, sharp for a moment. `slack` lets it sink by so many octaves as it goes loose."""
    t = T(dur)
    bend = (1 + tight * np.exp(-t / 0.018)) * 2 ** (-slack * (1 - np.exp(-t / (0.35 * dur))))
    way = 2 * np.pi * np.cumsum(f * bend) / SR
    y = np.zeros(len(t))
    for n in range(1, bright + 1):
        r = n * np.sqrt(1 + 0.0006 * n * n)
        if f * r * (1 + tight) < 14000:
            y += np.sin(way * r + n) * np.exp(-t * (0.6 + 0.4 * n**0.8) / tau) / n**0.7
    return unit(y * np.minimum(1, t / 0.0004))


def limb(rng, f, dur=0.14):
    """A hollow wooden limb knocking against something hard."""
    y = sum(g * tone(np.full(int(dur * SR), f * r)) * decay(dur, tau, 0.0003) for r, g, tau in ((1, 1, 0.024), (2.57, 0.7, 0.013), (4.9, 0.4, 0.007)))
    return unit(y + 0.5 * unit(bp(noise(rng, dur), f, f * 6)) * decay(dur, 0.004, 0.0002))


def shard(rng, dur=0.16):
    """A piece of porcelain on stone."""
    f = np.exp(rng.uniform(np.log(1900), np.log(4300)))
    return ring(dur, f, rng.uniform(0.012, 0.035), ((1, 1, 1), (1.58, 0.7, 0.7), (2.24, 0.5, 0.5), (2.92, 0.3, 0.4)))


def limbs(rng, dur, times, low=170, high=520):
    """Knocks of wood at the given (second, loudness)."""
    y = np.zeros(int(dur * SR))
    for at, g in times:
        y += mix(dur, (g, limb(rng, np.exp(rng.uniform(np.log(low), np.log(high)))), at))
    return y


def shards(rng, dur, count, first, last):
    y = np.zeros(int(dur * SR))
    for at in rng.uniform(first, last, count):
        y += mix(dur, (rng.uniform(0.25, 1) ** 1.5 * (1 - 0.6 * (at - first) / (last - first)), shard(rng), at))
    return unit(y)


def snapped(rng, dur, f, take, p=1.0):
    """A great string tears: a crack, the end whips away, and the rest of it hums and goes slack."""
    crack = unit(bp(noise(rng, 0.05), 1500, 7000)) * decay(0.05, 0.006, 0.0002)
    real = hit("snaps", take, min(dur, 0.45), p)
    whip = sweep(noise(rng, 0.16), curve(0.16, (0, 5200), (0.16, 700)), 2.2) * decay(0.16, 0.035, 0.004)
    return mix(dur, (0.8, crack), (0.75, real), (0.7, wire(dur, f, 0.3 * dur, 12, 0.9)), (0.4, unit(whip)), (0.6, knock(f * 0.8, 0.12)))


def tine(dur, f, tau=0.5):
    """One tooth of a music box."""
    return unit(ring(dur, f, tau, ((1, 1, 1), (2.0, 0.22, 0.5), (6.27, 0.25, 0.1))) + 0.15 * ring(dur, f * 1.011, tau * 0.8, ((1, 1, 1),)))


def heavy_fall(rng, dur, p=1.0, tail=0.25):
    """The weight of the puppet meeting the floor: drum, falling tone, and the harmonics of both for small speakers."""
    big = lp(hit("drums", 2.89, min(dur, 1.2), 0.82 * p), 900)
    sub = drop(dur, 112 * p, 34 * p, 0.3) * decay(dur, tail, 0.0015)
    chest = drop(0.45, 235 * p, 88 * p, 0.12) * decay(0.45, 0.08, 0.001)
    low = sat(mix(dur, (0.8, big * decay(len(big) / SR, tail * 1.1)), (1.0, along(sub, big)), (0.6, along(chest, big))), 2.6)
    return mix(dur, (0.8, low), (0.85, small(low, 5, 170, 1100) * decay(dur, tail * 0.75)))


@effect("boss-rise", -13, rate=160)
def boss_rise(i, rng):
    dur, at = 3.0, 2.4
    n = int(dur * SR)
    # Strings under a load that comes down: slow, deep creaks, the wood of the cross, and a winch that pays them out.
    load = curve(dur, (0, 0.25), (0.5, 0.6), (1.6, 0.9), (2.25, 1), (at, 0.2), (dur, 0))
    ropes = strain(rng, dur, curve(dur, (0, 26), (0.7, 48), (1.3, 30), (2.3, 74), (dur, 30)), ((190, 1), (420, 0.9), (880, 0.6), (1700, 0.3)))
    groan = np.tanh(3 * tone(curve(dur, (0, 73), (1.2, 66), (at, 49), (dur, 46)))) * (0.6 + 0.4 * tone(np.full(n, 5.3)))
    hinge = np.zeros(n)
    for a, take, p in ((0.25, 24.62, 0.55), (0.95, 30.0, 0.5), (1.6, 31.2, 0.6)):
        hinge += mix(dur, (1, hp(span("creak", take, 0.62, p), 250) * curve(0.62, (0, 0), (0.08, 1), (0.45, 0.7), (0.62, 0)), a))
    winch = np.zeros(n)
    a = 0.0
    while a < at - 0.1:
        winch += mix(dur, (rng.uniform(0.6, 1), limb(rng, 900, 0.05), a))
        a += 0.17 - 0.03 * a
    # Far off, a music box that has lost its teeth: D, F, A, and it does not get back to D.
    box = np.zeros(n)
    for a, f in ((0.1, 1174.7), (0.52, 1396.9), (0.98, 1760), (1.3, 1661.2), (1.86, 1396.9)):
        box += mix(dur, (1, tine(dur - a, f * rng.uniform(0.985, 1.01), 0.45), a))
    far = lp(box, 3000) + 0.35 * mix(dur, (1, lp(box, 1800), 0.09)) + 0.2 * mix(dur, (1, lp(box, 1300), 0.21))
    before = (0.7 * ropes + 0.12 * lp(groan, 700) + 0.65 * unit(hinge) + 0.35 * winch) * load
    d = dur - at
    land = mix(d, (1, heavy_fall(rng, d, 1.0, 0.17)), (0.4, unit(hit("clatter", 5.71, d, 0.8))), (0.5, limbs(rng, d, ((0, 1), (0.05, 0.6), (0.13, 0.7), (0.21, 0.35), (0.31, 0.25)))), (0.2, rubble(rng, d, 24, 0.02, 0.4)))
    return mix(dur, (0.42, sat(before, 1.8)), (0.2, unit(far) * curve(dur, (0, 1), (at, 0.8), (dur, 0))), (0.85, lift(sat(land, 1.8), 260, 0.7), at)) * out_fade(n, 0.3)


@effect("boss-creak", -14.5, 3)
def boss_creak(i, rng):
    dur = 0.5
    p = (1.0, 0.86, 1.14)[i]
    # Wound up: every part of it climbs, and stops as if held.
    squeal = hp(span("creak", (24.62, 30.0, 31.2)[i], dur, 0.95 * p), 280)
    grain = strain(rng, dur, curve(dur, (0, 38 * p), (0.12, 60 * p), (0.42, 150 * p), (dur, 170 * p)), ((330 * p, 1), (720 * p, 1), (1450 * p, 0.8), (2900 * p, 0.5)))
    rope = np.tanh(3 * tone(curve(dur, (0, 104 * p), (0.42, 196 * p), (dur, 200 * p)))) * (0.55 + 0.45 * grain)
    ticks = limbs(rng, dur, ((0, 0.8), (0.11, 0.5), (0.21, 0.55), (0.29, 0.6), (0.36, 0.7), (0.42, 1)), 380 * p, 720 * p)
    grow = curve(dur, (0, 0.45), (0.05, 0.6), (0.3, 0.9), (0.42, 1), (0.47, 0.35), (dur, 0))
    return sat(hp((0.75 * unit(squeal) + 0.8 * grain + 0.2 * hp(lp(rope, 2400), 250)) * grow + 0.4 * ticks, 210), 2.2)


@effect("boss-sweep", -12.5)
def boss_sweep(i, rng):
    dur = 0.5
    # The arm is in front of him 0.15 s in.
    pass_by = curve(dur, (0, 0.06), (0.06, 0.35), (0.15, 1), (0.21, 0.8), (0.33, 0.25), (dur, 0))
    way = curve(dur, (0, 170), (0.15, 950), (0.24, 620), (dur, 150))
    air = unit(sweep(noise(rng, dur), way, 1.1)) + 0.5 * unit(sweep(noise(rng, dur), way * 2.9, 2.0))
    real = hp(span("whoosh", 1.0, dur, 1.1), 150)
    low = np.tanh(2 * tone(curve(dur, (0, 62), (0.15, 108), (dur, 46))))
    # Holes in the wood hum as it goes by, and the string behind it sings.
    hum = lp(np.tanh(2 * tone(curve(dur, (0, 150), (0.15, 236), (dur, 140)))), 900)
    joint = limbs(rng, dur, ((0, 1), (0.035, 0.5), (0.27, 0.35)), 240, 420)
    return sat((1.0 * unit(air) + 0.45 * unit(real) + 0.3 * low + 0.1 * hum) * pass_by + 0.22 * joint, 2.0)


@effect("boss-up", -14)
def boss_up(i, rng):
    dur = 0.7
    # All its strings are pulled at once, and it is gone upwards.
    yank = sum(mix(dur, (g, wire(dur, f, 0.22, 12, -0.8), a)) for f, g, a in ((146.8, 1, 0), (174.6, 0.8, 0.007), (220, 0.8, 0.013), (311.1, 0.5, 0.02)))
    crack = hit("snaps", 14.04, 0.3, 0.9)
    air = sweep(noise(rng, dur), curve(dur, (0, 260), (0.12, 900), (0.55, 3600), (dur, 4200)), 1.2) * curve(dur, (0, 0.2), (0.1, 1), (0.25, 0.8), (0.5, 0.25), (dur, 0))
    lifted = drop(dur, 60, 170, 0.3) * curve(dur, (0, 0), (0.01, 1), (0.12, 0.8), (0.35, 0.15), (dur, 0))
    loose = limbs(rng, dur, ((0.03, 0.8), (0.09, 0.7), (0.17, 0.5), (0.26, 0.35), (0.38, 0.2)), 260, 620)
    creak = strain(rng, 0.3, curve(0.3, (0, 60), (0.3, 190))) * curve(0.3, (0, 1), (0.3, 0))
    return sat(mix(dur, (0.55, unit(yank)), (0.45, crack), (0.85, unit(air)), (0.3, lifted), (0.35, loose), (0.35, creak)), 1.8) * out_fade(int(dur * SR), 0.3)


@effect("boss-land", -9, rate=192)
def boss_land(i, rng):
    dur = 1.6
    # The same weight as the angel's blow, but wood breaks in it instead of gold.
    low = heavy_fall(rng, dur, 0.96, 0.27) * out_fade(int(dur * SR), 0.8)
    timber = unit(hp(hit("clatter", 5.71, 0.9, 0.62), 130)) * decay(0.9, 0.16)
    plank = unit(hit("crash", 13.5, 0.4, 0.6)) + 0.7 * mix(0.4, (1, unit(hit("snaps", 16.16, 0.35, 0.55)), 0.024))
    slab = unit(hp(hit("boulder", 28.17, 0.6, 0.72), 160)) * decay(0.6, 0.13)
    snap = unit(bp(noise(rng, 0.09), 900, 5000)) * decay(0.09, 0.013, 0.0002)
    cracks = mix(0.5, *((g, snap, at) for g, at in ((1, 0), (0.6, 0.026), (0.45, 0.085), (0.35, 0.15), (0.2, 0.24))))
    knocks = limbs(rng, dur, ((0.004, 1), (0.05, 0.8), (0.1, 0.7), (0.18, 0.7), (0.27, 0.5), (0.36, 0.45), (0.5, 0.3), (0.62, 0.22), (0.8, 0.12)), 130, 380)
    dust = unit(lp(noise(rng, dur), 700)) * curve(dur, (0, 0), (0.04, 1), (0.4, 0.4), (dur, 0))
    blow = sat(mix(dur, (1.0, low), (0.6, timber), (0.55, unit(plank)), (0.5, slab), (0.6, cracks), (0.4, knocks), (0.14, dust)), 2.0)
    blow = lift(blow, 260, 1.3)
    loose = lp(wire(dur, 73.4, 0.5, 10, 0.3), 900) * curve(dur, (0, 0), (0.08, 0), (0.2, 1), (dur, 0))
    debris = rubble(rng, dur, 90, 0.06, 1.0, 260, 2300) * decay(dur, 0.4)
    return mix(dur, (1, blow), (0.35, debris), (0.12, loose), (0.1, shards(rng, dur, 14, 0.08, 0.7))) * out_fade(int(dur * SR), 0.6)


@effect("boss-hand", -13)
def boss_hand(i, rng):
    dur = 0.9
    n = int(dur * SR)
    # The joint gives way with a hollow pop; the hand is out at full length after 0.35 s, and its string stops it.
    pop = mix(0.3, (0.9, drop(0.2, 620, 170, 0.03) * decay(0.2, 0.03, 0.0004)), (0.7, limb(rng, 300, 0.2)), (0.6, hit("crash", 13.5, 0.25, 1.1)), (0.5, knock(120, 0.2)))
    reel = strain(rng, dur, curve(dur, (0, 70), (0.1, 210), (0.3, 150), (0.36, 60), (dur, 40)), ((900, 1), (1900, 1), (3600, 0.7)), 0.05) * curve(dur, (0, 0.2), (0.05, 1), (0.3, 0.8), (0.36, 0.1), (dur, 0))
    sing = (tone(curve(dur, (0, 420), (0.12, 980), (0.35, 700), (dur, 690))) + 0.5 * tone(curve(dur, (0, 845), (0.12, 1980), (0.35, 1410), (dur, 1390)))) * curve(dur, (0, 0), (0.06, 1), (0.34, 0.6), (0.38, 0), (dur, 0))
    air = sweep(noise(rng, dur), curve(dur, (0, 400), (0.12, 1700), (0.36, 700), (dur, 300)), 1.1) * curve(dur, (0, 0.1), (0.12, 1), (0.34, 0.4), (0.45, 0.05), (dur, 0))
    taut = mix(dur - 0.35, (0.8, wire(dur - 0.35, 220, 0.25, 14, 0, 0.08)), (0.5, wire(dur - 0.35, 233.1, 0.2)), (0.6, limb(rng, 420)), (0.3, hit("wires", 4.04, 0.4, 1.3)))
    return sat(mix(dur, (1.0, pop), (0.55, reel), (0.09, sing), (0.8, unit(air)), (0.55, taut, 0.35)), 1.8) * out_fade(n, 0.35)


@effect("boss-strings", -12.5, 2, 160)
def boss_strings(i, rng):
    dur = 0.5
    p = (1.0, 0.891)[i]
    # A row of them, one a few milliseconds after the other: D, A, E flat, G sharp, so that it hurts.
    row = np.zeros(int(dur * SR))
    for n, f in enumerate(((146.8, 220, 311.1, 415.3, 622.3, 880), (164.8, 233.1, 311.1, 440, 659.3, 932.3))[i]):
        row += mix(dur, (1 - 0.09 * n, wire(dur, f * p, 0.16, 16, 0, 0.05), 0.0045 * n + (0 if n == 0 else rng.uniform(0, 0.002))))
    real = hp(hit("wires", (2.70, 1.31)[i], dur, 1.5 * p), 200) * decay(dur, 0.14)
    crack = unit(bp(noise(rng, 0.05), 1700, 7500, 2)) * decay(0.05, 0.0065, 0.0002)
    crack = mix(0.09, (1, crack), (0.6, crack, 0.011), (0.45, crack, 0.027))
    stab = hit("snaps", (11.96, 17.23)[i], 0.3, 1.0)
    stone = drop(0.2, 210 * p, 82 * p, 0.05) * decay(0.2, 0.04, 0.0006)
    chips = rubble(rng, dur, 22, 0.01, 0.25, 900, 4200)
    dry = sat(mix(dur, (0.75, unit(row)), (0.4, real), (0.9, crack), (0.5, stab), (0.8, stone)), 2.0)
    return mix(dur, (1, dry), (0.4, crack), (0.22, chips)) * out_fade(int(dur * SR), 0.2)


@effect("boss-snare", -14)
def boss_snare(i, rng):
    dur = 0.5
    # Two quick turns of the noose, and it is let go 0.12 s in: a whip, and a string that runs out after it.
    turn = curve(dur, (0, 0.35), (0.03, 0.8), (0.055, 0.3), (0.085, 1), (0.11, 0.35), (0.14, 1), (0.22, 0.75), (0.4, 0.2), (dur, 0))
    air = sweep(noise(rng, dur), curve(dur, (0, 700), (0.03, 1500), (0.055, 750), (0.085, 1900), (0.11, 900), (0.15, 2900), (dur, 600)), 1.5)
    whip = mix(0.3, (0.8, hit("snaps", 15.12, 0.25, 1.25)), (0.6, unit(bp(noise(rng, 0.04), 1500, 6500)) * decay(0.04, 0.006, 0.0002)))
    runs = strain(rng, dur, curve(dur, (0, 60), (0.12, 90), (0.2, 240), (dur, 110)), ((700, 1), (1500, 1), (2800, 0.6)), 0.08) * curve(dur, (0, 0), (0.12, 0.2), (0.16, 1), (0.36, 0.5), (dur, 0))
    body = drop(dur, 190, 90, 0.3) * curve(dur, (0, 0.3), (0.12, 1), (0.25, 0.3), (dur, 0))
    return sat(mix(dur, (0.85, unit(air) * turn), (0.7, whip, 0.12), (0.45, runs), (0.16, body), (0.3, limb(rng, 330))), 1.8)


@effect("boss-snared", -14)
def boss_snared(i, rng):
    dur = 0.7
    # It closes: a zip up to 0.14 s, a thud on the chest, a string so tight that it creaks, and a breath that cannot get out.
    zip_ = sweep(noise(rng, 0.16), curve(0.16, (0, 600), (0.14, 3800), (0.16, 3800)), 2.4) * curve(0.16, (0, 0.2), (0.13, 1), (0.16, 0))
    thud = lp(hit("punch", 52.02, 0.35, 0.8), 700)
    low = drop(0.35, 130, 52, 0.12) * decay(0.35, 0.09, 0.001)
    taut = mix(0.56, (0.8, wire(0.56, 196, 0.35, 12, -0.35)), (0.6, wire(0.56, 207.7, 0.3, 12, -0.35)))
    load = strain(rng, 0.56, curve(0.56, (0, 50), (0.3, 130), (0.56, 160)), ((420, 1), (950, 1), (2100, 0.6))) * curve(0.56, (0, 0.6), (0.25, 1), (0.56, 0))
    throat = strain(rng, 0.4, curve(0.4, (0, 96), (0.12, 128), (0.4, 70)), ((520, 1), (1050, 0.7), (2350, 0.25)), 0.35)
    gasp = bp(noise(rng, 0.4), 480, 1300) * (0.4 + 0.6 * abs(throat)) * curve(0.4, (0, 0), (0.03, 1), (0.13, 0.7), (0.16, 0.05), (0.2, 0.55), (0.28, 0.1), (0.4, 0))
    return lift(sat(mix(dur, (0.6, unit(zip_)), (0.8, thud, 0.14), (0.7, along(low, thud), 0.14), (0.45, unit(taut), 0.14), (0.45, load, 0.14), (0.45, unit(gasp), 0.2), (0.3, limb(rng, 500))), 2.0), 260, 0.9) * out_fade(int(dur * SR), 0.2)


@effect("boss-free", -15.5)
def boss_free(i, rng):
    dur = 0.35
    # Fibres go one by one within 35 ms, then the ping: D and A, high and clear.
    rip = np.zeros(int(0.06 * SR))
    for a, g in ((0, 0.6), (0.009, 0.5), (0.017, 0.65), (0.024, 0.75), (0.03, 0.9), (0.035, 1)):
        rip += mix(0.06, (g, unit(bp(noise(rng, 0.02), 1300, 6500)) * decay(0.02, 0.0035, 0.0002), a))
    torn = hit("snaps", 13.03, 0.2, 1.35) * decay(0.2, 0.04)
    ping = mix(dur - 0.035, (1, ring(dur - 0.035, 1174.7, 0.16)), (0.8, ring(dur - 0.035, 1760, 0.14), 0.012), (0.55, ring(dur - 0.035, 2349.3, 0.12), 0.024))
    relief = sweep(noise(rng, dur), curve(dur, (0, 900), (0.12, 2600), (dur, 3400)), 1.0) * curve(dur, (0, 0), (0.04, 1), (0.15, 0.3), (dur, 0))
    return mix(dur, (0.6, rip), (0.45, torn, 0.035), (0.6, unit(ping), 0.035), (0.35, wire(0.2, 440, 0.05, 10, -0.6), 0.03), (0.16, unit(relief))) * out_fade(int(dur * SR), 0.14)


@effect("boss-whirl", -13.5, rate=160)
def boss_whirl(i, rng):
    dur, end = 2.4, 2.28
    n = int(dur * SR)
    # Turns a second: it winds up, holds, and the last knock ends it.
    speed = curve(dur, (0, 1.6), (0.5, 3.2), (1.5, 5.6), (2.15, 7.2), (dur, 7.2))
    way = np.cumsum(speed) / SR
    arms = 0.5 + 0.5 * np.cos(2 * np.pi * 2 * way)
    loud = curve(dur, (0, 0.3), (0.25, 0.65), (1.2, 0.85), (2.1, 1), (end, 0.9), (end + 0.05, 0.12), (dur, 0))
    air = unit(sweep(noise(rng, dur), (240 + 95 * speed) * (0.75 + 0.6 * arms), 1.2)) + 0.45 * unit(sweep(noise(rng, dur), (900 + 330 * speed) * (0.8 + 0.4 * arms), 2.0))
    real = hp(span("ratchet", 47.0, dur, 1.0), 300)
    low = np.tanh(2 * tone(38 + 7.5 * speed)) * (0.45 + 0.55 * arms)
    clicks = np.zeros(n)
    for k in np.arange(0, way[int(end * SR)], 1 / 7):
        a = np.searchsorted(way, k) / SR
        clicks += mix(dur, (rng.uniform(0.6, 1), limb(rng, rng.uniform(820, 1050), 0.045), a))
    knocks = limbs(rng, dur, [(np.searchsorted(way, k + rng.uniform(-0.04, 0.04) + 0.05) / SR, rng.uniform(0.45, 1)) for k in np.arange(0, way[int((end - 0.06) * SR)] - 0.1, 0.5)], 200, 520)
    last = mix(dur - end, (1, limb(rng, 210, dur - end)), (0.7, limb(rng, 480), 0.02), (0.6, knock(95, dur - end)))
    y = (0.8 * unit(air) * (0.35 + 0.65 * arms) + 0.2 * unit(real) + 0.17 * low + 0.4 * unit(clicks) + 0.45 * unit(knocks)) * loud
    return sat(mix(dur, (0.9, y), (0.8, last, end)), 1.8) * out_fade(n, 0.06)


@effect("boss-tangled", -13)
def boss_tangled(i, rng):
    dur = 1.0
    n = int(dur * SR)
    # It runs into the post, and its strings go round it four times, each turn shorter and higher.
    bump = mix(0.4, (0.8, lp(hit("crash", 12.65, 0.3, 1.2), 500)), (0.7, limb(rng, 190, 0.3)), (0.5, hit("clatter", 5.71, 0.35, 0.9)))
    y = mix(dur, (0.9, bump))
    for k, (a, f) in enumerate(((0.05, 146.8), (0.21, 174.6), (0.34, 220), (0.45, 311.1))):
        lash = sweep(noise(rng, 0.13), curve(0.13, (0, 700), (0.09, 2300 + 400 * k), (0.13, 1500)), 1.8) * curve(0.13, (0, 0), (0.09, 1), (0.13, 0))
        y += mix(dur, (0.35, unit(lash), a), (0.6 + 0.08 * k, wire(0.5, f, 0.16, 14, -0.12, 0.06), a + 0.09), (0.35, click(rng, 1500 + 200 * k), a + 0.09))
    creak = strain(rng, dur, curve(dur, (0, 40), (0.4, 45), (0.75, 150), (dur, 60)), ((350, 1), (800, 1), (1700, 0.7))) * curve(dur, (0, 0), (0.35, 0.15), (0.72, 1), (0.8, 0.5), (dur, 0))
    squeal = hp(span("creak", 30.6, 0.5, 0.8), 280) * curve(0.5, (0, 0), (0.25, 1), (0.5, 0))
    twang = mix(0.35, (1, wire(0.35, 110, 0.3, 14, 0.15, 0.08)), (0.6, wire(0.35, 155.6, 0.25, 14, 0.15), 0.006))
    return sat(y + mix(dur, (0.5, creak), (0.35, unit(squeal), 0.38), (0.6, unit(twang), 0.65)), 1.8) * out_fade(n, 0.3)


@effect("boss-slump", -13, rate=160)
def boss_slump(i, rng):
    dur, at = 1.1, 0.52
    # The strings go slack, arms and knees knock on the way down, and the body lies at 0.52 s.
    slack = mix(0.6, (1, wire(0.6, 110, 0.25, 9, 1.2)), (0.7, wire(0.6, 146.8, 0.2, 9, 1.3), 0.03))
    sag = strain(rng, 0.5, curve(0.5, (0, 90), (0.5, 28))) * curve(0.5, (0, 0.8), (0.4, 0.5), (0.5, 0))
    way = limbs(rng, dur, ((0.02, 0.5), (0.14, 0.55), (0.23, 0.6), (0.31, 0.75), (0.38, 0.6), (0.45, 0.85), (at, 1), (at + 0.06, 0.8), (at + 0.13, 0.6), (at + 0.21, 0.5), (at + 0.33, 0.25)), 150, 460)
    d = dur - at
    body = mix(d, (0.75, heavy_fall(rng, d, 1.25, 0.11)), (0.7, hit("clatter", 5.71, d, 0.85)))
    plates = shards(rng, dur, 22, at, at + 0.35)
    return lift(sat(mix(dur, (0.4, slack), (0.3, sag), (0.6, way), (0.85, body, at), (0.24, plates)), 1.8), 260, 0.7) * out_fade(int(dur * SR), 0.35)


@effect("boss-snap", -12, rate=160)
def boss_snap(i, rng):
    dur = 1.4
    n = int(dur * SR)
    y = np.zeros(n)
    # Four of them, the last the greatest; the whole puppet shudders after it.
    for a, f, g, take in ((0, 146.8, 0.85, 11.96), (0.21, 174.6, 0.8, 14.04), (0.37, 130.8, 0.9, 17.23), (0.68, 87.3, 1.15, 16.16)):
        y += mix(dur, (g, snapped(rng, min(0.6, dur - a), f, take, 0.9), a))
    blow = drop(0.6, 105, 40, 0.2) * decay(0.6, 0.12, 0.001)
    shiver = np.maximum(0, tone(curve(dur, (0, 17), (0.7, 17), (dur, 9))))
    shake = curve(dur, (0, 0), (0.7, 0), (0.78, 1), (1.1, 0.5), (dur, 0))
    rattle = limbs(rng, dur, [(a, rng.uniform(0.4, 1) * (1.4 - a)) for a in np.arange(0.74, 1.28, 0.052)], 210, 560)
    groan = np.tanh(3 * tone(curve(dur, (0, 70), (0.7, 70), (dur, 44)))) * (0.3 + 0.7 * shiver) * shake
    return sat(mix(dur, (0.8, y), (0.8, blow, 0.68), (0.55, small(blow) * decay(0.6, 0.12), 0.68), (0.5, rattle), (0.35, lp(groan, 900))), 2.0) * out_fade(n, 0.35)


@effect("boss-fall", -11.5, rate=160)
def boss_fall(i, rng):
    dur, at = 3.0, 1.2
    n = int(dur * SR)
    y = np.zeros(n)
    # One string after the other lets go, faster and faster, and at 1.2 s nothing holds it any more.
    for a, f, g, take in ((0, 196, 0.55, 13.03), (0.34, 174.6, 0.55, 15.12), (0.6, 146.8, 0.6, 11.96), (0.8, 130.8, 0.65, 18.24), (0.95, 110, 0.7, 17.23), (1.06, 98, 0.75, 16.16)):
        y += mix(dur, (g, snapped(rng, 0.5, f, take), a))
    sag = strain(rng, at, curve(at, (0, 35), (at, 120)), ((210, 1), (480, 0.9), (1050, 0.5))) * curve(at, (0, 0.3), (at - 0.05, 1), (at, 0))
    d = dur - at
    down = mix(d, (1.1, heavy_fall(rng, d, 0.96, 0.24)), (0.7, unit(hit("clatter", 5.71, 1.2, 0.7))), (0.45, unit(hit("clatter", 9.93, 1.0, 0.85)), 0.17), (0.4, hit("crash", 13.5, 0.4, 0.7)))
    knocks = limbs(rng, dur, [(at + a, g) for a, g in ((0, 1), (0.07, 0.8), (0.16, 0.9), (0.24, 0.6), (0.33, 0.7), (0.45, 0.45), (0.56, 0.35), (0.72, 0.2), (0.95, 0.1))], 130, 430)
    plates = shards(rng, dur, 40, at + 0.02, at + 0.8)
    crashes = lift(sat(mix(dur, (0.75, y), (0.3, sag), (1.0, down, at), (0.5, knocks), (0.28, plates)), 2.0), 260, 0.9)
    # The last tooth of the music box: D, alone.
    note = mix(dur, (1, tine(dur - 2.05, 1174.7, 0.55), 2.05), (0.4, ring(dur - 2.05, 587.3, 0.45, ((1, 1, 1),)), 2.05), (0.25, click(rng, 2400, 0.03, 0.002), 2.05))
    return mix(dur, (1, crashes * curve(dur, (0, 1), (1.7, 1), (2.2, 0.35), (dur, 0))), (0.34, note)) * out_fade(n, 0.5)


# The great clock and midnight. All of it in D minor, the key of the Marionette's waltz.

# The seconds of MIDNIGHT in src/arena/waves.ts: the strokes, the rush of the hands before them, and what follows.
STROKES = (1.5, 2.4, 3.2, 3.9, 4.5, 5, 5.42, 5.78, 6.1, 6.38, 6.62)
RUSHES, SLAMS, STOPS, HUSH, OPENS, STRINGS, RISES, LANDS, ENDS = 0.3, 1.4, 6.9, 7.0, 7.6, 7.9, 8.9, 11.3, 12.5


def cut(name, at, dur, pitch=1.0, fade=0.05):
    """A stretch that begins exactly at `at`, as loud as it was played, without a click at either end."""
    a = int(at * SR)
    x = raw(name)[a : a + int(dur * pitch * SR) + 8]
    if pitch > 1:
        x = lp(x, 19000 / pitch, 2)
    y = np.interp(np.arange(int(dur * SR)) * pitch, np.arange(len(x)), x)
    y[:44] *= np.linspace(0, 1, 44)
    return y * out_fade(len(y), min(fade, dur * 0.5))


def room(rng, x, dur, tau, dark):
    """The same sound from far away in a great space."""
    walls = lp(noise(rng, dur), dark, 2) * decay(dur, tau, 0.02)
    n = len(x) + len(walls)
    return unit(np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(walls, n), n)[: len(x)])


# Pitch over the prime, gain and life of a bell with a minor third, as old bells have it.
BRONZE = ((0.5, 0.3, 1.2), (1, 1, 1), (1.2, 0.7, 0.8), (1.5, 0.55, 0.6), (2, 0.9, 0.65), (2.4, 0.45, 0.5), (3, 0.45, 0.5), (4, 0.5, 0.6), (5.38, 0.35, 0.5), (6.8, 0.25, 0.4), (8.3, 0.2, 0.35), (10.9, 0.14, 0.25), (14.1, 0.1, 0.18))


def bronze(dur, f, tau, partials=BRONZE):
    t = T(dur)
    y = sum(g * (np.sin(2 * np.pi * f * r * t) + 0.35 * np.sin(2 * np.pi * (f * r * 1.004 + 0.3) * t)) * np.exp(-t / (tau * life)) for r, g, life in partials)
    return unit(y * np.minimum(1, t / 0.0015))


def hammer(rng, p=1.0):
    """Iron on bronze, over within 30 ms."""
    white = unit(bp(noise(rng, 0.09), 900 * p, 5200, 2)) * decay(0.09, 0.007, 0.0002)
    iron = unit(hp(hit("metal", 91.56, 0.09, 1.1 * p), 700)) * decay(0.09, 0.016, 0.0002)
    return unit(white + 0.7 * iron + 0.6 * click(rng, 620 * p, 0.09, 0.009))


@effect("hour", -17)
def hour(i, rng):
    dur = 3.5
    # Only octaves and fifths in this one: awe, no danger.
    pure = tuple((r, g, life) for r, g, life in BRONZE if r not in (1.2, 2.4, 5.38, 6.8))
    toll = mix(dur, (1, bronze(dur, 73.4, 1.0, pure)), (0.35, lp(cut("knell", 2.0872, 1.2, 0.951, 0.9), 500)))
    toll = unit(lp(toll, 1900))
    knock = lp(hammer(rng, 0.7), 1700)
    dry = mix(dur, (0.9, toll), (0.3, knock))
    far = room(rng, dry, 2.4, 0.75, 1500)
    # The gears catch, run down over a second, and one last tooth falls in.
    gears = np.zeros(int(dur * SR))
    at, gap = 0.3, 0.07
    while at < 1.5:
        gears += mix(dur, (rng.uniform(0.45, 0.8), click(rng, rng.uniform(1000, 1250), 0.08, 0.006), at), (0.3, limb(rng, 420, 0.08), at + 0.012))
        at += gap
        gap *= 1.16
    gears += mix(dur, (1.0, click(rng, 700, 0.12, 0.012), at + 0.05), (0.8, limb(rng, 260), at + 0.05))
    gears = lp(gears, 2600) + 0.25 * room(rng, gears, 0.8, 0.2, 1800)
    return mix(dur, (0.75, lift(dry, 280, 2.2)), (0.6, lift(far, 280, 1.5)), (0.17, gears)) * out_fade(int(dur * SR), 1.4)


@effect("wave", -17)
def wave(i, rng):
    dur, at = 1.6, 0.86
    grow = curve(dur, (0, 0), (0.004, 0.06), (0.4, 0.3), (at - 0.03, 1), (at + 0.05, 0.45), (1.25, 0.1), (dur, 0))
    # A low D bowed at half its speed, with its octave, and a breath drawn in with it.
    bow = lp(cut("hold", 3.76, 1.36, 0.5, 0.3), 900)
    bow = mix(dur, (1, unit(bow)), (0.4, unit(lp(cut("hold", 37.9, 1.5, 1.0, 0.3), 160, 2))))
    rasp = np.tanh(2.5 * tone(np.full(int(dur * SR), 73.4))) + 0.8 * np.tanh(2.5 * tone(np.full(int(dur * SR), 110.3)))
    rasp = lp(rasp * (0.8 + 0.2 * tone(np.full(int(dur * SR), 11.0))), 900)
    breath = sweep(noise(rng, dur), curve(dur, (0, 350), (at, 1500), (dur, 380)), 1.3)
    wood = mix(0.5, (1, limb(rng, 196, 0.3)), (0.8, lp(hit("growl", 57.99, 0.2, 0.55), 1200)), (0.7, drop(0.4, 150, 73.4, 0.05) * decay(0.4, 0.09, 0.001)))
    knocks = mix(dur, (1, wood, at), (0.45, wood, at + 0.17))
    knocks += 0.3 * room(rng, knocks, 0.7, 0.18, 1400)
    return sat(mix(dur, (0.5, bow * grow), (0.28, unit(rasp) * grow), (0.5, unit(breath) * grow**1.3), (0.75, knocks)), 1.5) * out_fade(int(dur * SR), 0.35)


def stroke(rng, dur, low):
    """The bell of midnight, struck from very near: what the eleven and the twelfth have in common. `low` is how long its body stays."""
    # The raw one is a real D and A at this speed; the made one gives the pitch, the raw one the weight.
    big = lp(cut("knell", 2.0872, min(dur, 1.6), 0.951, 0.8), 900) * decay(min(dur, 1.6), low * 1.1, 0.001)
    body = bronze(dur, 73.4, low, BRONZE[1:6])
    dry = sat(mix(dur, (0.9, unit(big)), (0.9, along(body, big))), 2.2)
    return mix(dur, (0.9, dry), (0.55, small(dry, 4, 170, 1100) * decay(dur, low * 0.6)))


@effect("strike", -10, rate=192, top=-2.4)
def strike(i, rng):
    dur = 2.6
    body = stroke(rng, dur, 0.15)
    # The bronze above it hums on, quiet enough for the next stroke to stand clear of it.
    tail = bronze(dur, 146.8, 1.1, BRONZE[1:])
    shine = unit(hp(hit("bell", 0.74, dur, 1.265), 700)) * decay(dur, 0.3)
    blow = sat(mix(dur, (1.0, body), (0.9, hammer(rng))), 1.9)
    # The overload holds the body up; from 70 ms on it is let go, or the last strokes would run into one.
    blow = lift(blow, 260, 1.0) * np.exp(-np.maximum(0, T(dur) - 0.07) / 0.13)
    return mix(dur, (1, blow), (0.45, hammer(rng)), (0.2, tail), (0.12, shine)) * out_fade(int(dur * SR), 1.2)


@effect("twelve", -7.8, rate=192, top=-2.4)
def twelve(i, rng):
    dur = 5.0
    n = int(dur * SR)
    # The same bell, and under it one of twice the size.
    body = stroke(rng, dur, 0.42)
    under = lp(cut("knell", 2.0872, 3.0, 0.4755, 2.0), 500) * decay(3.0, 0.55, 0.001)
    sub = drop(dur, 104, 27, 0.9) * decay(dur, 0.6, 0.0015) * out_fade(n, 2.5)
    low = sat(mix(dur, (0.8, body), (0.5, along(unit(under), body)), (0.75, along(sub, body))), 2.4)
    slam = unit(hp(hit("metal", 91.56, 1.2, 0.6), 160)) * decay(1.2, 0.2)
    cracks = mix(0.5, *((g, hammer(rng, p), at) for g, p, at in ((1, 1, 0), (0.6, 0.8, 0.028), (0.5, 0.9, 0.083), (0.35, 0.7, 0.16))))
    blow = sat(mix(dur, (0.9, low), (0.6, small(low, 5, 170, 1100) * decay(dur, 0.3)), (0.45, slam), (0.8, cracks)), 1.9)
    blow = lift(blow, 260, 2.2) * (1 + 0.8 * np.exp(-T(dur) / 0.03))
    # Rings of metal burst open one after the other, each wider and higher, and sink again.
    rings = np.zeros(n)
    for k, (at, f) in enumerate(((0.05, 293.7), (0.11, 440), (0.18, 587.3), (0.26, 698.5), (0.35, 880), (0.45, 1174.7), (0.56, 1396.9), (0.68, 1760))):
        left = dur - at
        way = f * 2 ** (0.05 * np.exp(-T(left) / 0.12) - 0.02 * T(left) / left)
        voice = sum(g * tone(way * r) * np.exp(-T(left) / (1.1 * life)) for r, g, life in GONG[:5] if f * r < 11000)
        rings += mix(dur, (0.9**k, voice * np.minimum(1, T(left) / 0.035), at), (0.5, unit(hp(noise(rng, 0.2), 2500)) * decay(0.2, 0.04, 0.012), at))
    real = unit(hp(span("gold", 41.57, 3.0, 0.595), 250)) * curve(3.0, (0, 0), (0.12, 1), (1.2, 0.5), (3.0, 0))
    # The shock rolls away: air that sinks, and thunder answering further and further off.
    front = sweep(noise(rng, dur), curve(dur, (0, 2600), (0.25, 900), (1.6, 260), (dur, 90)), 0.8) * curve(dur, (0, 0), (0.05, 1), (0.5, 0.6), (2.2, 0.22), (dur, 0))
    thunder = np.zeros(n)
    for at, take, p, g, f in ((0.42, 29.96, 0.62, 0.9, 420), (0.78, 50.53, 0.58, 0.75, 330), (1.25, 16.03, 0.55, 0.6, 260), (1.85, 36.71, 0.5, 0.45, 210), (2.6, 2.89, 0.5, 0.3, 170)):
        thunder += mix(dur, (g, unit(lp(hit("drums", take, 1.6, p), f)), at))
    thunder = thunder + 0.6 * room(rng, thunder, 1.8, 0.5, 300)
    away = curve(dur, (0, 1), (2.0, 0.8), (dur, 0))
    return mix(dur, (1, blow), (0.5, unit(rings) * away), (0.32, real), (0.3, unit(front)), (0.32, unit(thunder) * away)) * out_fade(n, 2.2)


# Semitones the clockwork stands above D at each stroke; it ends on A, which wants to fall home and is not let.
CLIMB = (0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 7)


def clockwork(rng, dur):
    """The ostinato: sixteenths of the played one, laid anew on a grid of four between two strokes, so that it tightens with them."""
    y, tick, pluck = np.zeros(int(dur * SR)), np.zeros(int(dur * SR)), np.zeros(int(dur * SR))
    ends = (*STROKES[1:], STOPS)
    gear = hit("clock", 86.72, 0.12, 1.1)
    for k, (at, end) in enumerate(zip(STROKES, ends)):
        p = 2 ** (CLIMB[k] / 12)
        step = (end - at) / 4
        push = 0.62 + 0.38 * (k / 10) ** 1.2
        for j in range(4):
            a = at + j * step
            source = 19.222 + ((k % 8) * 4 + j) * 0.15
            long = min(step + 0.008, 0.146 / p)
            y += mix(dur, (push, cut("ostinato", source, long, p, 0.02), a))
            if k > 3:
                # The upper octave comes in behind it and grows.
                y += mix(dur, (0.1 * (k - 3), cut("ostinato", source, min(long, 0.07 / p), 2 * p, 0.015), a))
            f = 293.7 * p * 2 ** ((0, 7, 3, 12)[j] / 12) * (2 if k > 6 else 1)
            pluck += mix(dur, (push * (1 if j == 0 else 0.7), wire(min(0.3, step * 2), f, 0.09, 12, 0, 0.05), a), (0.4 * push, wire(min(0.3, step * 2), f / 2, 0.09, 12), a))
            tick += mix(dur, (push * (1, 0.55, 0.75, 0.55)[j], click(rng, (1150, 1500)[j % 2] * p, 0.06, 0.006), a), (0.5 * push, gear * decay(0.12, 0.025), a))
    return unit(hp(y, 95)), unit(pluck), unit(tick)


@effect("midnight", -13, rate=160)
def midnight(i, rng):
    dur = 14.1
    n = int(dur * SR)

    def fit(at, d, x, *points):
        """Lays x down at `at`, with an envelope in seconds of the scene."""
        env = np.interp(at + T(d), [p[0] for p in points], [p[1] for p in points])
        return mix(dur, (1, x[: len(env)] * env[: len(x)], at))

    # Wind, and one held low D that stays until the clockwork stops.
    wind = unit(sweep(noise(rng, 7.1), curve(7.1, (0, 260), (0.7, 520), (1.4, 340), (3, 600), (5, 420), (7.1, 900)), 1.6))
    wind = fit(0, 7.1, wind, (0, 0.25), (0.5, 0.8), (1.3, 1), (2, 0.6), (6.8, 0.7), (7.05, 0))
    low = unit(lp(cut("hold", 37.62, 2.8, 1.0, 0.7), 150, 2))
    hum = np.tanh(1.8 * tone(np.full(int(7 * SR), 73.4))) + 0.5 * tone(np.full(int(7 * SR), 36.7)) + 0.35 * np.tanh(2 * tone(np.full(int(7 * SR), 147.1)))
    hum = lp(hum * (0.85 + 0.15 * lp(rng.normal(size=int(7 * SR)) * 3, 6)), 420)
    held = fit(0, 2.8, low, (0, 0.3), (0.4, 1), (2, 0.7), (2.8, 0)) + 0.6 * fit(0, 7.0, unit(hum), (0, 0.25), (0.6, 0.6), (3, 0.5), (6.5, 1), (6.9, 0.9), (6.96, 0))

    # The hands: a ratchet that runs up to a whirr, air dragged round with it, and the stop at twelve.
    hands = np.zeros(n)
    at, gap = RUSHES, 0.085
    while at < SLAMS - 0.02:
        g = 0.35 + 0.65 * (at - RUSHES) / (SLAMS - RUSHES)
        hands += mix(dur, (g, click(rng, 1500 + 900 * (at - RUSHES), 0.04, 0.004), at), (0.6 * g, limb(rng, 520 + 260 * (at - RUSHES), 0.05), at))
        at += gap
        gap = max(0.017, gap * 0.915)
    whirl = sweep(noise(rng, 1.15), curve(1.15, (0, 300), (1.05, 2600), (1.15, 2900)), 1.8)
    whirl = fit(RUSHES - 0.05, 1.15, unit(whirl), (0.25, 0), (0.5, 0.2), (1.3, 1), (SLAMS - 0.004, 0.9), (SLAMS, 0))
    whine = fit(RUSHES, 1.1, lp(np.tanh(2 * tone(110 * 2 ** (2 * (T(1.1) / 1.1) ** 1.6))), 1600), (0.3, 0), (0.8, 0.3), (SLAMS - 0.004, 1), (SLAMS, 0))
    stop = mix(0.5, (0.8, unit(hp(hit("metal", 13.65, 0.4, 0.9), 150)) * decay(0.4, 0.07)), (0.7, click(rng, 480, 0.2, 0.02)), (0.6, knock(110, 0.2)), (0.6, limb(rng, 230, 0.2)), (0.4, hit("clock", 86.72, 0.26, 0.7)))

    works, pluck, ticks = clockwork(rng, 7.2)
    # A string section on one bow stroke that never ends, from D up to A two octaves higher.
    d = STOPS - 3.2
    climb = 146.8 * 2 ** (31 / 12 * (T(d) / d) ** 1.7)
    bows = sum(lp(2 * ((np.cumsum(climb * r) / SR + rng.uniform()) % 1) - 1, 2600) for r in (1, 1.004, 0.5015, 1.4983, 2.007))
    bows = hp(bows, 160) * (0.65 + 0.35 * tone(curve(d, (0, 9), (d, 17))))
    bows = fit(3.2, d, unit(bows), (3.2, 0), (4.5, 0.25), (6.2, 0.75), (6.86, 1), (STOPS, 0))

    # It holds its breath: one string on A, very high, and air drawn in.
    thin = unit(hp(cut("hold", 107.86, 0.9, 0.99, 0.1), 900))
    thin = fit(6.88, 0.9, thin, (6.88, 0), (7.02, 0.6), (7.5, 1), (7.585, 0.8), (7.6, 0))
    gasp = unit(sweep(noise(rng, 0.62), curve(0.62, (0, 500), (0.5, 1500), (0.62, 2100)), 1.1)) + 0.4 * unit(bp(noise(rng, 0.62), 2400, 5200))
    gasp = fit(6.98, 0.62, gasp, (6.98, 0), (7.1, 0.25), (7.45, 0.8), (7.57, 1), (7.6, 0))

    # It opens: choir, brass and drums on D minor. Their depth is left to the twelfth stroke.
    d = 2.2
    cry = hp(cut("doom", 0.7805, d, 1.0, 0.3), 105)
    horde = hp(cut("doom", 34.531, d, 1.0, 0.3), 130)
    burst = fit(OPENS, d, unit(cry), (7.6, 1), (8.6, 0.9), (8.95, 0.6), (9.6, 0.05), (9.8, 0)) + 0.55 * fit(OPENS, d, unit(horde), (7.6, 1), (8.8, 0.9), (9.3, 0))
    drums = np.zeros(n)
    for k, (at, g) in enumerate(((7.6, 1), (7.925, 0.6), (8.087, 0.45), (8.25, 0.85), (8.575, 0.7), (8.656, 0.5), (8.737, 0.6), (8.818, 0.7), (RISES, 1))):
        drums += mix(dur, (g, lift(unit(hp(hit("drums", (27.39, 10.14, 47.96, 29.96)[k % 4], 0.6, 1.05), 60)) * decay(0.6, 0.14), 300, 1.5), at))

    # Strings shoot past from the dark and pull tight, thicker and thicker, each on a note of D minor.
    shots = np.zeros(n)
    notes = 146.8 * 2 ** (np.array((0, 3, 7, 12, 15, 19, 24, 27, 31)) / 12)
    for k in range(46):
        u = k / 45
        at = STRINGS + (RISES - 0.05 - STRINGS) * u**0.8 + (rng.uniform(-0.008, 0.008) if k else 0)
        f = notes[min(8, int(rng.uniform(0, 4) + 5 * u))]
        fly = unit(sweep(noise(rng, 0.075), np.geomspace(700, rng.uniform(4000, 8000), int(0.075 * SR)), 3)) * np.linspace(0, 1, int(0.075 * SR)) ** 2
        g = 0.55 + 0.45 * u if k else 1.1
        shots += mix(dur, (0.8 * g, fly, max(STRINGS, at - 0.07)), (g, wire(0.35, f, 0.1, 14, -0.1, 0.09), at if k else STRINGS), (0.4 * g, unit(bp(noise(rng, 0.012), 1800, 7000)) * decay(0.012, 0.002, 0.0002), at if k else STRINGS))
    for at, take, p in ((STRINGS, 13.03, 1.3), (8.12, 15.12, 1.2), (8.36, 11.96, 1.35), (8.55, 14.04, 1.15), (8.7, 17.23, 1.25), (8.81, 13.03, 1.1)):
        shots += mix(dur, (0.8, hit("snaps", take, 0.3, p), at))
    taut = mix(0.9, *((g, wire(0.9, f, 0.32, 16, 0, 0.06), 0.002 * k) for k, (f, g) in enumerate(((73.4, 0.8), (110, 0.7), (146.8, 1), (220, 0.8), (293.7, 0.7), (349.2, 0.6), (440, 0.5)))), (0.8, hit("wires", 4.04, 0.8, 1.0)), (0.7, hit("snaps", 16.16, 0.4, 0.9)))

    # The weight comes down: the chord sinks with it, air and ropes run faster, and the music box is suddenly near.
    d = LANDS - RISES - 0.035
    u = T(d) / d
    sinks = lp(glide("doom", 0.95, 1.0 * 2 ** (-1.0 * u**1.3)), 1500)
    sinks = fit(RISES, d, hp(sinks, 90), (8.9, 0.5), (9.6, 0.55), (10.7, 0.8), (11.24, 1), (LANDS - 0.036, 0))
    mass = fit(RISES, d, lp(np.tanh(2.2 * tone(147 * 2 ** (-1.7 * u))), 700), (8.9, 0.1), (10, 0.45), (11.24, 1), (LANDS - 0.036, 0))
    rush = unit(sweep(noise(rng, d), 420 * 2 ** (2.3 * u**1.5), 1.4))
    rush = fit(RISES, d, rush, (8.9, 0.1), (10.2, 0.35), (11.24, 1), (LANDS - 0.036, 0))
    ropes = strain(rng, d, 34 + 150 * u**2, ((260, 1), (610, 1), (1400, 0.8), (2900, 0.5)))
    ropes = fit(RISES, d, ropes, (8.9, 0.6), (10, 0.6), (11.2, 1), (LANDS - 0.036, 0))
    # The played box runs too fast, staggers, and three times falls back on the same tooth.
    speed = (0.92 + 0.5 * u**1.6) * (1 + 0.035 * np.sin(2 * np.pi * 3.7 * T(d)))
    tune = hp(glide("box", 14.62, speed), 330)
    for a, back in ((0.62, 0.16), (1.24, 0.13), (1.78, 0.11)):
        s, w = int(a * SR), int(back * SR)
        for r in (0, 1):
            tune[s + r * w : s + (r + 1) * w] = tune[s - w : s] * np.minimum(1, np.minimum(np.arange(w), np.arange(w)[::-1]) / 60)
    near = u**1.4
    tune = unit(lp(tune, 1300)) * (1 - near) * 0.5 + unit(tune) * (0.12 + 0.88 * near)
    tune = fit(RISES, d, tune, (8.9, 0.35), (10, 0.6), (11.2, 1), (LANDS - 0.045, 0.9), (LANDS - 0.036, 0))

    # It lands. The deepest part belongs to boss-rise, which lands with it.
    d = 1.1
    hall = np.interp(T(d), (0, 0.12, 0.3, 0.5, 0.62, d), (1, 0.85, 0.35, 0.07, 0.015, 0))
    tutti = 1.0 * unit(cut("final", 56.0035, d, 1.0)) + 0.7 * unit(cut("final", 40.0035, d, 1.0)) + 0.5 * unit(cut("doom", 36.781, d, 1.0))
    crack = unit(bp(noise(rng, 0.09), 900, 5000)) * decay(0.09, 0.012, 0.0002)
    pound = lift(unit(hit("drums", 2.89, d, 1.1)), 260, 1.6) * decay(d, 0.16)
    land = lift(sat(mix(d, (0.9, unit(hp(tutti, 85)) * hall), (0.6, hp(pound, 70)), (0.45, crack)), 1.8), 260, 0.6)

    # A rest. Then one tooth on the waltz's third beat, and D on its first, where the fight's own music sets in.
    last = mix(1.6, (0.8, tine(1.6, 1174.7, 0.5)), (0.6, wire(1.6, 146.8, 0.5, 10)), (0.5, limb(rng, 210)))
    home = fit(ENDS, 1.6, lp(unit(cut("hold", 37.62, 1.6, 1.0, 0.7)), 200, 2), (ENDS, 0), (ENDS + 0.2, 1), (ENDS + 0.8, 0.6), (ENDS + 1.6, 0))

    return mix(
        dur,
        (0.16, wind),
        (0.2, held),
        (0.3, hands),
        (0.24, whirl),
        (0.07, whine),
        (0.62, stop, SLAMS),
        (0.85, works),
        (0.28, pluck),
        (0.36, ticks),
        (0.13, bows),
        (0.1, thin),
        (0.11, gasp),
        (0.8, sat(burst, 1.3)),
        (0.4, drums),
        (0.42, unit(shots)),
        (0.5, unit(taut), RISES),
        (0.42, sinks),
        (0.15, mass),
        (0.24, rush),
        (0.25, ropes),
        (0.62, tune),
        (0.8, land, LANDS),
        (0.18, tine(0.4, 1396.9, 0.2), ENDS - 0.3146),
        (0.05, limb(rng, 420), ENDS - 0.3146),
        (0.26, last, ENDS),
        (0.18, home),
    ) * out_fade(n, 0.6)


# The three new weapons (Nightlight, Toy Cannon, Mirror) and three new spells
# (Stand, Blanket, Collapse). Pure synthesis in the arena's D-centered palette.

BULB = ((1, 1.0, 1.0), (2.02, 0.48, 0.65), (3.41, 0.22, 0.42), (5.12, 0.08, 0.24))


def bulb_chime(dur, f, tau=0.14):
    """Warm blown-glass chime: glowing partials without harsh high-end bite."""
    return ring(dur, f, tau, BULB)


def spring_twang(dur, f_start, f_end, tau=0.075):
    """Coiled brass toy spring: elastic pitch bend with tactile metallic wobble."""
    t = T(dur)
    f = f_end + (f_start - f_end) * np.exp(-t / 0.022)
    f = f * (1 + 0.065 * np.sin(2 * np.pi * 38 * t) * np.exp(-t / 0.055))
    y = np.zeros(len(t))
    for ratio, gain, life in ((1.0, 1.0, 1.0), (2.15, 0.52, 0.68), (3.62, 0.24, 0.45)):
        y += gain * tone(f * ratio) * np.exp(-t / (tau * life))
    return unit(bp(y, 160, 3400)) * np.minimum(1, t / 0.0008)


def brass_tone(dur, f, bright=7, attack=0.045):
    """Warm heroic brass horn voice with opening harmonic flare."""
    t = T(dur)
    flare = np.minimum(1, t / attack)
    y = np.zeros(len(t))
    for n in range(1, bright + 1):
        if f * n < 12000:
            w = (1.0 / (n**0.85)) * (flare ** (0.35 + 0.3 * n))
            y += w * (np.sin(2 * np.pi * f * n * t) + 0.35 * np.sin(2 * np.pi * (f * n * 1.003 + 0.4) * t))
    return unit(lp(np.tanh(1.6 * unit(y)), 3600))


def harp_pluck(dur, f, tau=0.45):
    """Warm woven-harp string: mellow finger attack and fast upper-partial decay."""
    t = T(dur)
    y = np.zeros(len(t))
    for n in range(1, 8):
        if f * n < 11000:
            w = 1.0 / (n**1.15)
            d = tau / (1 + 0.55 * (n - 1))
            y += w * (np.sin(2 * np.pi * f * n * t) + 0.3 * np.sin(2 * np.pi * (f * n * 1.0025) * t)) * np.exp(-t / d)
    return unit(lp(y, 4800) * np.minimum(1, t / 0.0022))


def pad_chord(dur, freqs, cutoff=2100):
    """Warm chorused sanctuary pad built from softly detuned harmonic pairs."""
    t = T(dur)
    y = np.zeros(len(t))
    for k, f in enumerate(freqs):
        for side, det in ((-1, 0.9965), (0, 1.0), (1, 1.0038)):
            ph = 0.7 * k + 1.1 * side
            y += (np.sin(2 * np.pi * f * det * t + ph) + 0.32 * np.sin(4 * np.pi * f * det * t + ph) + 0.1 * np.sin(6 * np.pi * f * det * t))
    return unit(lp(y, cutoff, 2))


@effect("nightlight-shot", -14.0, 2, 192, -2.4)
def nightlight_shot(i, rng):
    dur = 0.24
    pitch = (1.0, 1.045)[i]
    # Crisp glass-shutter transient, gentle above 5.5 kHz so 24-shot bursts stay non-fatiguing.
    snap = unit(bp(noise(rng, 0.03), 1800, 5200, 2)) * decay(0.03, 0.0032, 0.00015)
    tick = click(rng, 2250 * pitch, 0.028, 0.0022)
    punch = drop(0.11, 430 * pitch, 145 * pitch, 0.03) * decay(0.11, 0.025, 0.0012)
    body = drop(0.15, 162 * pitch, 70 * pitch, 0.065) * decay(0.15, 0.032, 0.002)
    chime_f = (1174.7, 1318.5)[i]
    chime = lp(0.8 * bulb_chime(0.21, chime_f, 0.052) + 0.42 * bulb_chime(0.21, chime_f * 1.498, 0.038), 6000)
    star = sparkle(rng, dur, 5, 0.012, 0.095, 2500, 5400, 0.038)
    dry = mix(dur, (1.15, snap), (0.65, tick), (0.95, punch), (0.68, body), (0.55, small(body, 5, 180, 1100) * decay(0.15, 0.035)))
    dry = sat(dry + 0.12 * dry * abs(dry), 1.6)
    dry *= 1 + 0.55 * np.exp(-T(dur) / 0.011)
    return mix(dur, (1.0, dry), (0.68, chime), (0.16, star)) * out_fade(int(dur * SR), 0.09)


@effect("nightlight-reload", -22.0)
def nightlight_reload(i, rng):
    dur = 1.35
    # Cap unlatches, spent bulb slips clear, warm new bulb drops in and glows, brass cap clicks shut.
    open_cap = mix(0.18, (0.85, click(rng, 1480, 0.08, 0.007)), (0.45, ring(0.16, 660, 0.045, GONG[:3])), (0.45, knock(185, 0.11)))
    old_bulb = mix(0.16, (0.4, slide(rng, 0.11, 1850, 1050)), (0.45, bulb_chime(0.14, 987.8, 0.034), 0.03))
    glow_notes = ((0.0, 587.3, 0.8), (0.018, 740.0, 0.72), (0.036, 880.0, 0.7), (0.056, 1174.7, 0.65))
    drop_in = np.zeros(int(0.45 * SR))
    for at, f, g in glow_notes:
        drop_in += mix(0.45, (g, bulb_chime(0.45 - at, f, 0.12), at))
    hum = (tone(np.full(int(0.38 * SR), 293.7)) + 0.45 * tone(np.full(int(0.38 * SR), 587.3))) * curve(0.38, (0, 0), (0.08, 0.7), (0.24, 1.0), (0.38, 0))
    snug = mix(
        0.22,
        (0.95, click(rng, 1180, 0.09, 0.008)),
        (0.75, knock(135, 0.15)),
        (0.5, click(rng, 2180, 0.045, 0.003), 0.022),
        (0.32, bulb_chime(0.19, 1760.0, 0.045), 0.012),
    )
    y = mix(
        dur,
        (0.18, leather(rng, 0.14)),
        (0.16, slide(rng, 0.13, 950, 2150), 0.08),
        (0.78, open_cap, 0.21),
        (0.42, old_bulb, 0.42),
        (0.55, click(rng, 2550, 0.05, 0.003), 0.66),
        (0.58, unit(drop_in), 0.665),
        (0.12, unit(hum), 0.68),
        (0.12, sparkle(rng, 0.45, 6, 0.04, 0.32, 2400, 5600, 0.07), 0.67),
        (0.16, slide(rng, 0.1, 1550, 860), 1.05),
        (0.92, snug, 1.14),
    )
    return sat(y, 1.25) * out_fade(int(dur * SR), 0.06)


@effect("toy-shot", -11.5, 2, 192, -2.6)
def toy_shot(i, rng):
    dur = 0.48
    pitch = (1.0, 0.94)[i]
    # Hollow brass pop: fast air-cork transient, cylindrical brass cavity, punchy low thump.
    pop_air = unit(bp(noise(rng, 0.06), 850, 4400, 2)) * decay(0.06, 0.007, 0.00018)
    tube = drop(0.16, 375 * pitch, 118 * pitch, 0.036) * decay(0.16, 0.044, 0.0008)
    brass = ring(0.22, 275 * pitch, 0.04, ((1, 1.0, 1.0), (1.82, 0.55, 0.65), (2.94, 0.3, 0.4)))
    body = drop(0.28, 136 * pitch, 48 * pitch, 0.11) * decay(0.28, 0.06, 0.0025)
    # Recoil spring-twang and bright glass star-marble launch.
    twang = spring_twang(0.27, 195 * pitch, 285 * pitch, 0.078)
    zip_ = unit(sweep(noise(rng, 0.24), curve(0.24, (0, 1100), (0.075, 3900 * pitch), (0.24, 1300)), 2.2)) * decay(0.24, 0.055, 0.005)
    marble = ring(0.28, (1480.0, 1318.5)[i], 0.068, GLASS[:3])
    star = sparkle(rng, dur, 9, 0.02, 0.22, 2700, 6600, 0.065)
    dry = mix(dur, (1.2, pop_air), (1.0, tube), (0.55, brass), (0.85, body), (0.65, small(body, 6, 170, 1000) * decay(0.28, 0.065)))
    dry = lift(sat(dry + 0.14 * dry * abs(dry), 2.0), 240, 0.9)
    dry *= 1 + 0.6 * np.exp(-T(dur) / 0.014)
    return mix(dur, (1.0, dry), (0.5, pop_air), (0.52, twang, 0.008), (0.3, zip_, 0.01), (0.42, marble, 0.008), (0.16, star)) * out_fade(int(dur * SR), 0.16)


@effect("toy-burst", -10.5, 1, 192, -2.6)
def toy_burst(i, rng):
    dur = 0.85
    # Concussive warm low thump with star-marble shatter and twinkling sparkle.
    crack = unit(bp(noise(rng, 0.07), 1200, 5800, 2)) * decay(0.07, 0.009, 0.00018)
    chest = drop(0.26, 320, 102, 0.07) * decay(0.26, 0.058, 0.001)
    sub = drop(0.5, 134, 37, 0.19) * decay(0.5, 0.12, 0.001)
    splash = unit(sweep(noise(rng, 0.44), curve(0.44, (0, 2700), (0.09, 960), (0.44, 240)), 0.85)) * decay(0.44, 0.075, 0.002)
    low = sat(mix(dur, (0.95, sub), (0.8, chest)), 2.3)
    blow = lift(sat(mix(dur, (1.0, low), (0.75, small(low, 5, 170, 1100) * decay(dur, 0.13)), (0.95, crack), (0.65, splash)), 1.9), 240, 1.2)
    chord = unit(sum(ring(0.65, f, 0.2) for f in (880.0, 1174.7, 1480.0, 1760.0)))
    twinkle = sparkle(rng, dur, 32, 0.015, 0.62, 2200, 7400, 0.13)
    pops = rubble(rng, dur, 15, 0.01, 0.3, 1500, 4800)
    return mix(dur, (1.0, blow), (0.45, crack), (0.28, chord, 0.012), (0.36, twinkle), (0.18, pops)) * out_fade(int(dur * SR), 0.3)


@effect("toy-reload", -22.0)
def toy_reload(i, rng):
    dur = 1.45
    hatch_open = mix(0.16, (0.85, click(rng, 1350, 0.08, 0.007)), (0.5, knock(210, 0.1)), (0.25, spring_twang(0.12, 310, 420, 0.025), 0.012))
    hatch_shut = mix(0.16, (0.95, click(rng, 1100, 0.08, 0.008)), (0.7, knock(165, 0.12)))
    y = mix(dur, (0.18, leather(rng, 0.12)), (0.78, hatch_open, 0.07), (0.85, hatch_shut, 0.66))
    # Three star-marbles drop into the brass hopper.
    for at, f in ((0.26, 1174.7), (0.40, 1480.0), (0.53, 1760.0)):
        clink = mix(0.18, (0.65, ring(0.18, f, 0.042, GLASS[:3])), (0.55, click(rng, 2900, 0.032, 0.002)), (0.38, knock(320, 0.07)))
        y += mix(dur, (0.62, clink, at))
    # Three rhythmic clockwork ratchet wind-up turns, each tighter and brighter than the last.
    for turn, start in enumerate((0.78, 0.96, 1.14)):
        for k in range(6):
            at = start + k * 0.022
            y += mix(
                dur,
                (0.48 + 0.05 * turn, click(rng, 2050 + 170 * k + 140 * turn, 0.026, 0.0018), at),
                (0.28, limb(rng, 720 + 85 * turn, 0.036), at),
            )
    pawl = mix(0.15, (0.9, click(rng, 1580, 0.07, 0.006)), (0.55, knock(180, 0.09)), (0.35, spring_twang(0.13, 330, 460, 0.032), 0.008))
    y += mix(dur, (0.88, pawl, 1.3))
    return sat(y, 1.3) * out_fade(int(dur * SR), 0.05)


@effect("mirror-shot", -13.5, 2, 192, -2.6)
def mirror_shot(i, rng):
    dur = 0.52
    pitch = (1.0, 1.059)[i]
    # Crystalline silver-glass ignition snap + focused prism beam ping + grounding punch.
    glint = unit(bp(noise(rng, 0.035), 2400, 7600, 2)) * decay(0.035, 0.004, 0.00012)
    beam = drop(0.18, 1760 * pitch, 587.3 * pitch, 0.03) * decay(0.18, 0.04, 0.0005)
    body = drop(0.28, 178 * pitch, 62 * pitch, 0.09) * decay(0.28, 0.056, 0.002)
    ping = lp(ring(0.26, 2349.3 * pitch, 0.06, GLASS), 7600)
    shimmer = lp(unit(sum(g * ring(dur, f * pitch, 0.16, GLASS[:3]) for f, g in ((587.3, 0.8), (1174.7, 1.0), (1760.0, 0.72), (2349.3, 0.5), (2960.0, 0.25)))), 7800)
    air = unit(sweep(noise(rng, dur), curve(dur, (0, 5000), (0.09, 3200), (dur, 1600)), 2.8)) * decay(dur, 0.11, 0.004)
    star = sparkle(rng, dur, 14, 0.015, 0.3, 3000, 7200, 0.085)
    dry = mix(dur, (1.05, glint), (0.8, beam), (1.1, body), (0.75, small(body, 5, 170, 1100) * decay(0.28, 0.06)), (0.7, ping))
    dry = lift(sat(dry + 0.1 * dry * abs(dry), 1.6), 300, 0.75)
    return mix(dur, (1.0, dry), (0.45, glint), (0.42, shimmer, 0.005), (0.18, air, 0.006), (0.14, star)) * out_fade(int(dur * SR), 0.2)


@effect("mirror-bounce", -17.5, 1, 128, -2.4)
def mirror_bounce(i, rng):
    dur = 0.34
    # Crisp high-pitched musical glass ricochet ping.
    tick = unit(bp(noise(rng, 0.02), 3000, 8800, 2)) * decay(0.02, 0.0024, 0.0001)
    glint_f = curve(0.28, (0, 1760.0), (0.016, 2349.3), (0.14, 2349.3), (0.28, 2295.0))
    ricochet = tone(glint_f) * decay(0.28, 0.075, 0.0004)
    crystal = 0.35 * ring(dur, 1174.7, 0.1, GLASS[:3]) + 0.9 * ring(dur, 2349.3, 0.095, GLASS) + 0.42 * ring(dur, 3520.0, 0.065, GLASS[:2])
    star = sparkle(rng, dur, 6, 0.01, 0.15, 3400, 7800, 0.055)
    return mix(dur, (0.75, tick), (0.55, click(rng, 3400, 0.025, 0.002)), (0.65, ricochet), (0.85, unit(crystal)), (0.18, star)) * out_fade(int(dur * SR), 0.12)


@effect("mirror-reload", -22.0)
def mirror_reload(i, rng):
    dur = 1.20
    y = mix(dur, (0.18, leather(rng, 0.11)))
    # Brass mirror-vanes fold in three crisp mechanical-iris steps.
    for k, at in enumerate((0.04, 0.14, 0.24)):
        vane = mix(
            0.14,
            (0.4, slide(rng, 0.1, 1400 + 300 * k, 2500 + 300 * k)),
            (0.75, click(rng, 1700 + 240 * k, 0.045, 0.004), 0.055),
            (0.32, ring(0.12, 1174.7 * (1 + 0.12 * k), 0.032, GLASS[:2]), 0.055),
        )
        y += mix(dur, (0.62, vane, at))
    # Crystalline prism seats cleanly into the brass cradle with a D-major shimmer.
    seat = mix(
        0.46,
        (0.65, click(rng, 2800, 0.04, 0.0025)),
        (0.45, knock(235, 0.09)),
        (0.75, ring(0.46, 1174.7, 0.15, GLASS)),
        (0.6, ring(0.44, 1480.0, 0.13, GLASS), 0.02),
        (0.55, ring(0.42, 1760.0, 0.12, GLASS), 0.04),
    )
    # Vanes unfold back into alignment and snap into a clean optical focus lock.
    align = unit(sweep(noise(rng, 0.18), curve(0.18, (0, 1800), (0.16, 4800), (0.18, 4200)), 3.0)) * curve(0.18, (0, 0), (0.12, 1), (0.18, 0))
    lock = mix(0.2, (0.95, click(rng, 2250, 0.06, 0.005)), (0.75, knock(170, 0.11)), (0.52, ring(0.19, 2349.3, 0.06, GLASS[:2]), 0.008))
    y += mix(dur, (0.78, seat, 0.48), (0.24, slide(rng, 0.16, 2600, 1250), 0.85), (0.14, align, 0.85), (0.95, lock, 1.0))
    return sat(y, 1.25) * out_fade(int(dur * SR), 0.05)


@effect("stand-cast", -11.0, 1, 192, -2.6)
def stand_cast(i, rng):
    dur = 1.35
    # Heroic radial shockwave thump right behind the card snap.
    snap = unit(bp(noise(rng, 0.075), 1100, 5600, 2)) * decay(0.075, 0.01, 0.0002)
    sub = drop(0.68, 132, 41, 0.24) * decay(0.68, 0.19, 0.0015)
    chest = drop(0.32, 293.7, 108, 0.085) * decay(0.32, 0.072, 0.001)
    wave_air = unit(sweep(noise(rng, 0.85), curve(0.85, (0, 2400), (0.14, 880), (0.85, 210)), 0.9)) * curve(0.85, (0, 0), (0.025, 1), (0.32, 0.42), (0.85, 0))
    low = sat(mix(dur, (1.0, sub, 0.022), (0.75, chest, 0.022)), 2.4)
    blow = lift(sat(mix(dur, (0.95, low), (0.8, small(low, 5, 170, 1100) * decay(dur, 0.18)), (0.8, snap, 0.022), (0.55, wave_air, 0.022)), 1.8), 260, 1.25)
    # Bold golden D-major brass chord and luminous major temple bell.
    d = dur - 0.02
    brass = unit(sum(g * brass_tone(d, f, 7, 0.05) for f, g in ((146.8, 0.9), (220.0, 0.75), (293.7, 1.0), (370.0, 0.65), (440.0, 0.75), (587.3, 0.6))))
    brass *= curve(d, (0, 0), (0.045, 0.85), (0.16, 1.0), (0.55, 0.75), (d, 0))
    pure_bell = tuple((r, g, life) for r, g, life in BRONZE if r not in (1.2, 2.4, 5.38, 6.8))
    bells = 0.75 * bronze(d, 293.7, 0.55, pure_bell) + 0.55 * ring(d, 587.3, 0.48, GONG) + 0.4 * ring(d, 1174.7, 0.36, GLASS)
    stars = sparkle(rng, dur, 26, 0.05, 0.95, 2200, 6800, 0.14)
    return mix(dur, (0.55, card(rng, 0.45, 1174.7)), (1.0, blow), (0.62, brass, 0.02), (0.5, unit(bells), 0.022), (0.2, stars)) * out_fade(int(dur * SR), 0.45)


@effect("blanket-cast", -15.5, 1, 160, -2.0)
def blanket_cast(i, rng):
    dur = 1.65
    # Deep grounding anchor hum in warm D major.
    t = T(dur)
    breathe = 0.88 + 0.12 * np.sin(2 * np.pi * 3.1 * t)
    anchor = lp(np.tanh(1.6 * (0.9 * tone(np.full(len(t), 73.42)) + 0.55 * tone(np.full(len(t), 110.0)) + 0.45 * tone(np.full(len(t), 146.83)))), 360, 2)
    anchor = unit(anchor) * breathe * curve(dur, (0, 0), (0.08, 0.75), (0.35, 1.0), (1.05, 0.8), (dur, 0))
    settle = drop(0.45, 96, 56, 0.18) * decay(0.45, 0.14, 0.015)
    fabric = unit(lp(noise(rng, 0.55), 720, 2)) * curve(0.55, (0, 0), (0.07, 1.0), (0.28, 0.42), (0.55, 0))
    # Woven D-major-9 harp arpeggio and enveloping sanctuary pad swell.
    harp = np.zeros(int(dur * SR))
    for k, f in enumerate((293.7, 440.0, 587.3, 659.3, 740.0, 880.0, 1174.7)):
        at = 0.045 + 0.065 * k
        harp += mix(dur, (0.75 + 0.04 * k, harp_pluck(dur - at, f, 0.48), at))
    harp = unit(harp) + 0.35 * room(rng, harp, 0.7, 0.22, 1800)
    pad = pad_chord(dur, (293.7, 370.0, 440.0, 587.3, 659.3), 2100) * curve(dur, (0, 0), (0.32, 1.0), (0.95, 0.82), (dur, 0))
    stars = sparkle(rng, dur, 16, 0.14, 1.25, 1800, 4800, 0.18)
    return mix(
        dur,
        (0.42, lp(card(rng, 0.45, 880.0), 5200)),
        (0.58, anchor),
        (0.32, small(anchor, 3, 150, 700) * curve(dur, (0, 0), (0.2, 1), (1.0, 0.7), (dur, 0))),
        (0.32, settle, 0.02),
        (0.24, fabric, 0.02),
        (0.68, unit(harp)),
        (0.58, pad),
        (0.2, stars),
    ) * out_fade(int(dur * SR), 0.52)


@effect("blanket-end", -18.5, 1, 128, -2.0)
def blanket_end(i, rng):
    dur = 1.05
    # Soft fabric lift right at t=0, followed by gentle descending warm chimes fading into stillness.
    lift_air = unit(sweep(noise(rng, 0.55), curve(0.55, (0, 420), (0.22, 1450), (0.55, 2200)), 0.9)) * curve(0.55, (0, 0), (0.004, 0.3), (0.14, 1.0), (0.38, 0.32), (0.55, 0))
    chimes = np.zeros(int(dur * SR))
    for at, f, g in ((0.005, 880.0, 0.85), (0.11, 740.0, 0.8), (0.22, 659.3, 0.72), (0.34, 587.3, 0.9), (0.35, 1174.7, 0.38)):
        chimes += mix(dur, (g, lp(0.7 * bulb_chime(dur - at, f, 0.22) + 0.35 * tine(dur - at, f, 0.24), 4800), at))
    tail = pad_chord(dur, (146.8, 293.7, 440.0, 587.3), 1600) * curve(dur, (0, 0), (0.004, 0.42), (0.16, 0.85), (0.58, 0.28), (dur, 0))
    stars = sparkle(rng, dur, 10, 0.08, 0.72, 1900, 4600, 0.16)
    return mix(dur, (0.38, lift_air), (0.8, unit(chimes)), (0.45, tail), (0.14, stars)) * out_fade(int(dur * SR), 0.4)


@effect("collapse-cast", -14.0, 1, 160, -2.0)
def collapse_cast(i, rng):
    dur = 2.20
    t = T(dur)
    u = t / dur
    # Deep descending gravity-rift well with accelerating vortex pulse over 2.2 s.
    throb = 0.68 + 0.32 * tone(3.0 + 11.0 * (u**1.6))
    well_f = 112.0 * (2 ** (-1.42 * (u**0.85)))
    well = lp(np.tanh(2.4 * (tone(well_f) + 0.55 * tone(well_f * 1.5))), 520, 2) * throb
    grow = curve(dur, (0, 0.08), (0.15, 0.32), (1.1, 0.68), (1.95, 1.0), (2.14, 1.0), (dur, 0.05))
    # Dual counter-sweeping gravity-vortex air currents.
    down_air = unit(sweep(noise(rng, dur), 1900 * (2 ** (-2.75 * (u**0.9))), 1.5)) * throb
    up_air = unit(sweep(noise(rng, dur), 360 * (2 ** (3.2 * (u**1.4))), 2.1)) * (0.65 + 0.35 * tone(2.5 + 9.0 * (u**1.5)))
    # Rising suspended D-minor tension chord bending upward toward singularity rupture.
    bend = 2 ** ((7 / 12) * (u**1.8))
    tension = unit(sum(g * lp(np.tanh(1.5 * tone(f * bend)), 2800) for f, g in ((146.8, 0.7), (293.7, 0.9), (349.2, 0.8), (440.0, 0.75), (554.4, 0.5))))
    tension *= curve(dur, (0, 0), (0.25, 0.22), (1.4, 0.68), (2.12, 1.0), (dur, 0))
    # Accelerating inward crystalline dream-stone pings tightening toward t = 2.15 s.
    orbit = np.zeros(len(t))
    for k in range(18):
        uk = (k / 17) ** 0.72
        at = 0.14 + 1.96 * uk
        f = 1174.7 * (2 ** (1.25 * uk)) * rng.uniform(0.96, 1.04)
        orbit += mix(dur, (0.35 + 0.65 * uk, ring(min(0.28, dur - at), f, 0.065, GLASS[:2]), at))
    y = mix(
        dur,
        (0.45, card(rng, 0.45, 1318.5)),
        (0.75, unit(well) * grow),
        (0.45, small(well, 4, 160, 900) * grow),
        (0.55, down_air * grow),
        (0.42, up_air * (grow**1.35)),
        (0.46, tension),
        (0.4, unit(orbit)),
    )
    return sat(y, 1.5) * out_fade(len(t), 0.08)


@effect("collapse-burst", -9.5, 1, 192, -2.8)
def collapse_burst(i, rng):
    dur, at = 1.65, 0.098
    # Tight vacuum pinch (0..90 ms), micro-breath, then resonant starlit implosion boom.
    pinch_d = 0.09
    pinch_air = unit(sweep(noise(rng, pinch_d), curve(pinch_d, (0, 2800), (0.082, 260), (pinch_d, 180)), 2.2)) * curve(pinch_d, (0, 0), (0.0025, 0.42), (0.072, 1.0), (0.087, 0.1), (pinch_d, 0))
    pinch_tone = tone(curve(pinch_d, (0, 920), (0.082, 155), (pinch_d, 95))) * curve(pinch_d, (0, 0), (0.0025, 0.35), (0.07, 1.0), (pinch_d, 0))
    pinch = sat(0.75 * pinch_air + 0.55 * pinch_tone, 1.5)
    # Implosion shockwave boom at `at`.
    d = dur - at
    snap = unit(bp(noise(rng, 0.075), 1150, 6200, 2)) * decay(0.075, 0.011, 0.00018)
    cracks = mix(0.18, (1.0, snap), (0.62, snap, 0.019), (0.38, snap, 0.046))
    sub = drop(1.15, 140, 29, 0.38) * decay(1.15, 0.31, 0.001)
    chest = drop(0.4, 345, 86, 0.09) * decay(0.4, 0.082, 0.001)
    low = sat(mix(d, (1.0, sub), (0.78, chest)), 2.5)
    blast = unit(sweep(noise(rng, 1.15), curve(1.15, (0, 3200), (0.16, 840), (1.15, 155)), 0.9)) * decay(1.15, 0.22, 0.002)
    blow = lift(sat(mix(d, (0.95, low), (0.8, small(low, 5, 170, 1200) * decay(d, 0.22)), (0.9, cracks), (0.6, blast)), 1.9), 260, 1.45)
    # Resonant starlit bell bloom and glass-dust scatter.
    bloom_env = curve(d, (0, 0), (0.04, 0.16), (0.2, 1.0), (0.72, 0.52), (d, 0))
    star_bell = 0.7 * bronze(d, 146.8, 0.68, GONG) + 0.55 * ring(d, 587.3, 0.55, GLASS) + 0.45 * ring(d, 880.0, 0.45, GLASS) + 0.4 * ring(d, 1174.7, 0.4, GLASS)
    dust = sparkle(rng, dur, 48, at + 0.015, 1.42, 2200, 7800, 0.18)
    glass_bits = shards(rng, dur, 22, at + 0.015, 0.92)
    stones = rubble(rng, dur, 26, at + 0.015, 0.7, 480, 2600)
    return mix(
        dur,
        (0.48, pinch),
        (1.0, blow, at),
        (0.42, unit(star_bell) * bloom_env, at + 0.01),
        (0.42, dust),
        (0.3, glass_bits),
        (0.2, stones),
    ) * out_fade(int(dur * SR), 0.55)


# ------------------------------------------------------- loudness and the files


def k_weight(f):
    """Power response of the BS.1770 ear filter."""
    z = np.exp(-2j * np.pi * f / SR)
    k = np.tan(np.pi * 1681.974 / SR)
    vh, q = 10 ** (3.99984 / 20), 0.70718
    vb = vh**0.4996667
    n = (vh + vb * k / q + k * k) + 2 * (k * k - vh) * z + (vh - vb * k / q + k * k) * z**2
    d = (1 + k / q + k * k) + 2 * (k * k - 1) * z + (1 - k / q + k * k) * z**2
    k, q = np.tan(np.pi * 38.1355 / SR), 0.50033
    m = 1 - 2 * z + z**2
    e = 1 + 2 * (k * k - 1) / (1 + k / q + k * k) * z + (1 - k / q + k * k) / (1 + k / q + k * k) * z**2
    return abs(n / d * m / e) ** 2


def loudness(x):
    """The loudest 400 ms in LUFS, silence around the sound counted as such."""
    n = len(x) + SR
    y = np.fft.irfft(np.fft.rfft(x, n) * np.sqrt(k_weight(np.fft.rfftfreq(n, 1 / SR))), n)
    c = np.concatenate(([0], np.cumsum(y**2)))
    w = int(0.4 * SR)
    return -0.691 + 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-12)


def master(x, loud, ceiling):
    x = hp(x, 24)
    # No offset at the ends: a very slow correction and a short fade.
    x = x - x.mean() * out_fade(len(x), 0.05)
    x[:9] *= np.linspace(0, 1, 9)
    x = x * out_fade(len(x), min(0.03, len(x) / SR * 0.2))
    x[-1] = 0
    x = unit(x)
    low, high = -40.0, 40.0
    for _ in range(18):
        gain = (low + high) / 2
        y = x * 10 ** (gain / 20)
        # Only what stands above the ceiling is rounded, from 70% of it on.
        a = abs(y)
        knee = 0.7 * ceiling
        over_ = a > knee
        y[over_] = np.sign(y[over_]) * (knee + (ceiling - knee) * np.tanh((a[over_] - knee) / (ceiling - knee)))
        y -= y.mean() * out_fade(len(y), 0.05)
        low, high = (gain, high) if loudness(y) < loud else (low, gain)
    return y


def write(name):
    make, i, loud, rate, ceiling = EFFECTS[name]
    # The name seeds the chance, so one effect can change without the others.
    y = master(make(i, np.random.default_rng(zlib.crc32(name.encode()))), loud, ceiling)
    path = os.path.join(OUT, f"{name}.mp3")
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", f"{rate}k",
         "-write_xing", "1", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", path],
        input=y.astype(np.float32).tobytes(),
        check=True,
    )  # fmt: skip


def measure(name):
    """Numbers of the decoded mp3, the loudness by ffmpeg's own meter."""
    path = os.path.join(OUT, f"{name}.mp3")
    x = decode(path, 1)
    a = abs(x)
    c = np.cumsum(x**2)
    meter = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "adelay=1000,apad=pad_dur=1,ebur128=framelog=verbose", "-v", "verbose", "-f", "null", "-"],
        capture_output=True,
        text=True,
    ).stderr
    spec = abs(np.fft.rfft(x)) ** 2
    thin = hp(np.concatenate((x, np.zeros(SR))), 250, 2)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return {
        "name": name,
        "dur": len(x) / SR,
        "peak": 20 * np.log10(a.max()),
        "loud": max(float(v) for v in re.findall(r"M:\s*(-?[\d.]+)", meter)),
        "small": loudness(thin),
        "onset": np.argmax(a > a.max() * 0.01) * 1000 / SR,
        "e90": np.searchsorted(c, 0.9 * c[-1]) * 1000 / SR,
        "dc": abs(x.mean()),
        "end": 20 * np.log10(a[-44:].max() + 1e-9),
        "bands": [100 * spec[(f >= lo) & (f < hi)].sum() / spec.sum() for lo, hi in ((0, 150), (150, 400), (400, 2000), (2000, 6000), (6000, 22050))],
        "kb": os.path.getsize(path) / 1024,
    }


def table(names):
    rows = [
        "| File | Length s | Peak dB | Loudest 400 ms LUFS | The same above 250 Hz | Onset ms | 90% of energy by ms | DC | Last ms dB | Energy % <150 / 150-400 / 400-2k / 2-6k / >6k | kB |",
        "|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    bad = []
    for name in names:
        m = measure(name)
        bands = " / ".join(f"{b:.0f}" for b in m["bands"])
        rows.append(f"| {name} | {m['dur']:.2f} | {m['peak']:.1f} | {m['loud']:.1f} | {m['small']:.1f} | {m['onset']:.1f} | {m['e90']:.0f} | {m['dc']:.4f} | {m['end']:.0f} | {bands} | {m['kb']:.0f} |")
        if m["peak"] > -1 or m["onset"] > 5 or m["dc"] > 0.002 or m["end"] > -50 or (name.startswith("shot") and m["e90"] > 240):
            bad.append(name)
    return "\n".join(rows), bad


if __name__ == "__main__":
    asked = [a for a in sys.argv[1:] if not a.startswith("--")]
    names = [n for n in EFFECTS if not asked or any(n.startswith(a) for a in asked)]
    os.makedirs(OUT, exist_ok=True)
    if "--check" not in sys.argv:
        for name in names:
            write(name)
    text, bad = table(names)
    print(text)
    print("outside the limits:", ", ".join(bad) or "none")
    sys.exit(1 if bad else 0)
