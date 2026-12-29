"""The tune of the Music Box card, a plugin for build-effects.py.

Owns:
  - music-box.mp3         (the card: its last chord falls as the 5 s end, and rings out)
  - music-box-waltz.mp3   (The Last Waltz: a phrase more, its last chord falls at 7 s)

A real music box all through: one phrase of a Flow Music (Lyria 4) performance and,
in place of the phrase's own last note, the chord on which the whole piece ends.
Run directly to rebuild and measure them:
    python scripts/arena/sound/musicbox.py
"""

import importlib.util
import os
import sys

import numpy as np

NEW_CLIPS = {
    "music_box": (
        "d856f38c-1039-4746-8d02-6b601eb6bc0c",
        "Solo antique wind-up music box, one instrument only: a small brass cylinder plucks a steel comb. A simple, generic, "
        "sweet lullaby waltz in C major, 3/4 time, exactly 108 BPM, single bright tinkling notes with a sparse low note on each "
        "downbeat. Close and dry, clear pluck on every note. Starts at once on the first beat, the same steady tempo and level "
        "throughout, no intro, no slowing down, no fade. No other instruments, no pads, no strings, no piano, no drums, no "
        "voices, no background ambience.",
    ),
}
NAMES = ("music-box", "music-box-waltz")

# Two semitones up: from C major to D major, the key of his other golden sounds. It is that much faster as well.
PITCH = 2 ** (2 / 12)
# Seconds of the clip. The phrase comes home at 10.85, where the last chord of the piece takes over.
HOME, LAST = 10.85, 91.965
STARTS = (5.445, 3.229)
RINGS = 1.7


def register(api):
    for key, (clip_id, _prompt) in NEW_CLIPS.items():
        api.CLIPS[key] = clip_id
    SR = api.SR

    def cut(at, dur):
        """As it was played, without the level of its own that `span` gives every cut."""
        x = api.lp(api.raw("music_box")[int(at * SR) :][: int(dur * PITCH * SR) + 8], 19000 / PITCH, 2)
        return np.interp(np.arange(int(dur * SR)) * PITCH, np.arange(len(x)), x)

    def tune(start):
        over = 0.03
        plays = (HOME - start) / PITCH
        phrase = cut(start, plays + over)
        phrase[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
        phrase *= api.out_fade(len(phrase), over)
        last = cut(LAST, RINGS)
        k = int(over * SR)
        last[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
        # As loud as the notes before it, and gone at the end.
        level = lambda y: np.sqrt(np.mean(y[: int(0.9 * SR)] ** 2))
        last *= level(phrase[-int(0.95 * SR) :]) / level(last) * api.curve(RINGS, (0, 1), (0.5, 1), (RINGS, 0.12)) * api.out_fade(len(last), 1.0)
        return api.mix(plays + RINGS, (1, phrase), (1, last, plays))

    @api.effect("music-box", -17, 1, 160)
    def music_box(i, rng):
        return tune(STARTS[0])

    @api.effect("music-box-waltz", -17, 1, 160)
    def music_box_waltz(i, rng):
        return tune(STARTS[1])


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location("build_effects", os.path.join(here, "build-effects.py"))
    api = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(api)
    register(api)
    os.makedirs(api.OUT, exist_ok=True)
    if "--check" not in sys.argv:
        for name in NAMES:
            api.write(name)
    text, bad = api.table(NAMES)
    print(text)
    print("outside the limits:", ", ".join(bad) or "none")
    sys.exit(1 if bad else 0)
