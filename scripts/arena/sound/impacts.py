"""Dark-fantasy bullet impact sound effects plugin for build-effects.py.

Owns:
  - hit-1..4.mp3           (bullet tearing into nightmare flesh/hide/carapace)
  - weak-1..3.mp3          (critical weak-spot bone/obsidian-core shatter)
  - stone-1..3.mp3         (heavy caliber slug smashing granite/masonry + real ricochet zip)
  - armor-deflect-1..2.mp3 (heavy round glancing off thick dark iron armor plate)

Run directly to rebuild only these effects and verify all meter limits:
    python scripts/arena/sound/impacts.py
"""

import importlib.util
import os
import sys

import numpy as np

NEW_CLIPS = {
    "imp_flesh": (
        "6b7226c5-1f7a-458d-b7af-48cd1a1e61ae",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, "
        "no reverb wash. Close-miked studio percussion and foley: single heavy impacts on a thick wet leather "
        "punching bag, dense wet clay slabs struck hard with a heavy wooden mallet, crisp wet leather slaps, and "
        "sharp dry hardwood stick snaps, each isolated hit alone with two seconds of total silence between hits. "
        "Deep heavy thump with sharp crisp snap attack. Dry close-miked studio recording.",
    ),
    "imp_stone": (
        "601a7c07-3c37-44cc-bb8d-f96d1eccac69",
        "Dry close-miked studio foley sound effects: heavy iron hammer smashing hard granite boulder and concrete "
        "masonry block, explosive dry rock crack and heavy mineral crunch followed by sharp pebbles, gravel, and "
        "stone chips clattering and tumbling. Sparse isolated single stone impacts separated by two seconds of "
        "silence. Completely dry acoustics, zero reverb, atonal, no music, no rhythm, no beat, no melody, no vocals.",
    ),
    "imp_shatter": (
        "e2d72187-0ac4-476b-9601-9130ddd1380f",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, "
        "no drums, no reverb wash. Close-miked studio foley: one heavy iron hammer smashing a thick dark stoneware "
        "ceramic pot, dry hollow oak branches, and thick obsidian slate slab on a wooden table, single violent "
        "brittle crack and deep heavy crunch followed by dark sharp shards clattering, each single smash alone "
        "with two seconds of total silence between hits. Dry close-miked studio recording.",
    ),
    "imp_iron": (
        "88f1240c-4e3e-4133-b0a5-0a93e129d0f0",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, "
        "no drums, no reverb wash. Close-miked studio foley: one heavy steel bolt striking a thick cast-iron "
        "plate and blacksmith anvil at a sharp glancing angle, harsh iron-on-iron clang, stinging metallic ring, "
        "sharp steel scrape and metallic ricochet twang, each single strike alone with two seconds of total silence "
        "between strikes. Dry close-miked studio recording.",
    ),
    "imp_ricochet": (
        "65ec613e-e94d-46f9-aa71-1e75d71b2866",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, "
        "no drums, no percussion, no reverb wash. Close-miked studio foley: single glancing steel bolt and heavy "
        "iron chisel strikes against a thick cast-iron armor plate and blacksmith anvil, sharp harsh metallic "
        "clang, high stinging dissonant steel scrape, and fast taut steel ricochet zip twang. Six separate "
        "isolated single metallic strikes, each followed by three seconds of total silence. Dry close-miked "
        "studio recording.",
    ),
}

OWN_PREFIXES = ("hit", "weak", "stone", "armor-deflect")


def register(api):
    for key, (clip_id, _prompt) in NEW_CLIPS.items():
        api.CLIPS[key] = clip_id

    SR = api.SR

    def _lead_hit(name, at, dur, pitch=1.0):
        """Cut a single strike starting right on its attack, even when `at` is near 0."""
        if at < 0.02:
            y = api.span(name, at, dur, pitch)
            n = min(14, len(y))
            y[:n] *= np.linspace(0, 1, n)
            return y * api.out_fade(len(y), min(0.18, dur * 0.35))
        return api.hit(name, at, dur, pitch)

    def _glide_foley(name, at, dur, start_speed, end_speed, shape=1.35):
        """Pitch-bend a real foley strike along a smooth speed curve (zero sine oscillators)."""
        u = np.linspace(0.0, 1.0, int(dur * SR))
        speed = start_speed * (end_speed / start_speed) ** (u**shape)
        y = api.glide(name, at, speed)
        n = min(18, len(y))
        y[:n] *= np.linspace(0, 1, n)
        return y

    @api.effect("hit", -15.1, 4, 160, -2.6)
    def hit_flesh(i, rng):
        # Bullet tearing into nightmare flesh/hide/carapace:
        # razor entry tear/snap + wet heavy meaty thwack + cartilage crunch + punchy chest thud.
        # Mid-high entry tear is deliberately vivid so hits are FELT cleanly 25ms after loud gunfire.
        dur = (0.24, 0.26, 0.25, 0.27)[i]
        p = (1.0, 0.94, 1.06, 0.97)[i]

        # 1. Razor entry hide-puncture snap (0..18ms) cutting straight through gunfire tails.
        snap_raw = api.hit("imp_flesh", (19.013, 21.013, 35.013, 37.013)[i], 0.095, 1.12 * p)
        entry_crack = api.unit(api.bp(snap_raw, 1100, 7400, 2)) * api.decay(0.095, 0.011, 0.0002)
        tear_rip = api.unit(
            api.sweep(
                api.noise(rng, 0.06),
                api.curve(0.06, (0, 5200 * p), (0.014, 1750 * p), (0.06, 520 * p)),
                1.3,
            )
        ) * api.decay(0.06, 0.010, 0.00018)

        # 2. Wet heavy leathery/meaty impact slap (strong 250-1800 Hz meat presence).
        slap_raw = api.hit("imp_flesh", (5.513, 3.513, 37.513, 12.746)[i], 0.21, 1.24 * p)
        meat_mid = api.unit(api.bp(slap_raw, 220, 1950, 2)) * api.decay(0.21, 0.042, 0.0006)

        # Organic wet flesh-tear squelch swept down from real leather/clay foley.
        squelch_src = api.hit("imp_flesh", (10.017, 18.019, 26.017, 42.017)[i], 0.14, 1.42 * p)
        wet_squelch = api.unit(
            api.sweep(
                squelch_src,
                api.curve(0.14, (0, 2100 * p), (0.022, 740 * p), (0.14, 240 * p)),
                2.2,
            )
        ) * api.decay(0.14, 0.027, 0.0018)

        # Brutal hide/cartilage micro-crunch 5..8ms behind entry.
        crunch_raw = api.hit("imp_shatter", (5.241, 4.921, 5.832, 38.672)[i], 0.095, (0.80, 0.74, 0.86, 0.68)[i] * p)
        carapace = api.unit(api.bp(crunch_raw, 850, 4200, 2)) * api.decay(0.095, 0.018, 0.00035)

        # 3. Tight punchy body thump (70-230 Hz) + small-speaker chest harmonics.
        slam_raw = api.hit("imp_flesh", (10.017, 18.019, 26.017, 42.017)[i], dur, 0.98 * p)
        foley_low = api.unit(api.lp(slam_raw, 250, 2)) * api.decay(dur, 0.052, 0.001)
        sub_punch = api.drop(0.20, 155 * p, 54 * p, 0.08) * api.decay(0.20, 0.042, 0.001)
        body = api.unit(api.mix(dur, (0.72, foley_low), (0.62, api.along(sub_punch, foley_low))))

        core = api.mix(
            dur,
            (1.35, entry_crack),
            (0.62, tear_rip),
            (1.18, meat_mid, 0.0012),
            (0.75, wet_squelch, 0.0035),
            (0.62, carapace, (0.005, 0.007, 0.0045, 0.008)[i]),
            (0.84, body, 0.001),
            (0.68, api.small(body, 5.5, 200, 1200) * api.decay(dur, 0.052), 0.001),
        )
        y = api.sat(core + 0.16 * core * abs(core), 1.9)
        y *= 1.0 + 0.60 * np.exp(-api.T(dur) / 0.009)
        # Re-inject sharp entry rip & cartilage snap above saturation for unmistakable gunfire cut-through.
        y = api.mix(dur, (1.0, y), (0.52, entry_crack), (0.24, carapace, (0.005, 0.007, 0.0045, 0.008)[i]))
        return y * api.out_fade(len(y), 0.075)

    @api.effect("weak", -12.9, 3, 192, -2.7)
    def weak_shatter(i, rng):
        # Devastating critical weak-spot strike:
        # double-stage skull/bone/obsidian-core shatter + visceral sub-rupture +
        # dark guttural iron-mineral fracture + cascading jagged shards. Zero bells/sparkles.
        dur = (0.58, 0.62, 0.60)[i]
        p = (1.0, 0.93, 1.06)[i]

        # 1. Catastrophic opening crack (t=0) + violent secondary bone-split (13..18ms).
        crack_a = api.hit("imp_flesh", (19.013, 35.013, 21.013)[i], 0.12, 1.05 * p)
        crack_a = api.unit(api.bp(crack_a, 950, 7400, 2)) * api.decay(0.12, 0.014, 0.0002)

        split_stone = api.hit("imp_stone", (3.549, 11.549, 27.549)[i], 0.18, 1.16 * p)
        split_crack = api.unit(api.bp(split_stone, 800, 7000, 2)) * api.decay(0.18, 0.022, 0.00022)

        bone_break2 = api.hit("imp_shatter", (5.241, 38.672, 38.988)[i], 0.22, (0.72, 0.66, 0.76)[i] * p)
        bone_break2 = api.unit(api.bp(bone_break2, 560, 5200, 2)) * api.decay(0.22, 0.048, 0.00035)

        # 2. Massive visceral sub-thump & hollow core collapse.
        flesh_slam = api.hit("imp_flesh", (10.017, 26.017, 42.017)[i], 0.44, 0.79 * p)
        stone_thud = api.hit("imp_stone", (0.052, 8.049, 24.052)[i], 0.44, 0.90 * p)
        foley_sub = api.unit(0.65 * api.lp(flesh_slam, 250, 2) + 0.55 * api.lp(stone_thud, 230, 2))
        foley_sub *= api.decay(0.44, 0.125, 0.001)
        sub_drop = api.drop(0.44, 160 * p, 36 * p, 0.19) * api.decay(0.44, 0.12, 0.0012)
        chest_drop = api.drop(0.22, 340 * p, 90 * p, 0.075) * api.decay(0.22, 0.055, 0.001)
        low = api.unit(api.mix(0.44, (0.85, foley_sub), (0.76, api.along(sub_drop, foley_sub)), (0.52, chest_drop)))

        # 3. Dark obsidian/bone/stoneware rupture & jagged shard scatter (all 3 takes equally vicious).
        shatter_a = api.span("imp_shatter", (38.65, 38.94, 39.08)[i], 0.46, (0.70, 0.64, 0.75)[i] * p)
        shatter_a = api.unit(api.bp(shatter_a, 680, 5800, 2)) * api.curve(
            0.46, (0, 0.25), (0.008, 1.0), (0.15, 0.70), (0.34, 0.24), (0.46, 0.0)
        )
        # Take 2 adds early stoneware crush at 4.91s for distinct dark crunch texture alongside jagged shards.
        if i == 2:
            extra_crush = api.span("imp_shatter", 4.91, 0.36, 0.80 * p)
            extra_crush = api.unit(api.bp(extra_crush, 550, 4600, 2)) * api.decay(0.36, 0.11, 0.002)
            shatter_body = api.unit(api.mix(0.46, (0.85, shatter_a), (0.55, extra_crush)))
        else:
            shatter_body = shatter_a

        # Dark guttural iron-obsidian core fracture groan (dissonant dark metallic rupture, ZERO bell chime).
        iron_core = api.hit("imp_iron", 0.934, 0.44, (0.84, 0.76, 0.92)[i] * p)
        iron_core = api.sat(api.unit(api.bp(iron_core, 240, 2200, 2)), 2.4) * api.decay(0.44, 0.125, 0.0015)

        rupture_bite = _glide_foley("imp_ricochet", (1.79, 2.49, 3.25)[i], 0.26, 0.88 * p, 0.52 * p, 1.15)
        rupture_bite = api.unit(api.bp(rupture_bite, 850, 4400, 2)) * api.decay(0.26, 0.08, 0.002)

        # 4. Dry tumbling bone/obsidian fragments spraying into the tail.
        debris = api.span("imp_stone", (10.72, 27.03, 41.03)[i], 0.44, (0.95, 1.08, 0.88)[i] * p)
        debris = api.unit(api.bp(debris, 850, 6000, 2)) * api.curve(
            0.44, (0, 0.0), (0.024, 0.92), (0.18, 0.56), (0.36, 0.16), (0.44, 0.0)
        )

        # Wet tearing rupture blast behind the skull/core fracture.
        rupture_air = api.unit(
            api.sweep(
                api.noise(rng, 0.24),
                api.curve(0.24, (0, 3000 * p), (0.045, 920 * p), (0.24, 220 * p)),
                1.2,
            )
        ) * api.decay(0.24, 0.056, 0.001)

        core = api.mix(
            dur,
            (1.18, crack_a),
            (0.92, split_crack, 0.001),
            (1.05, low, 0.001),
            (0.72, api.small(low, 6.0, 175, 1180) * api.decay(0.44, 0.115), 0.001),
            (0.92, bone_break2, (0.015, 0.018, 0.013)[i]),
            (0.78, shatter_body, 0.020),
            (0.56, iron_core, 0.005),
            (0.44, rupture_bite, 0.011),
            (0.42, rupture_air, 0.004),
            (0.36, debris, 0.082),
        )
        y = api.sat(core + 0.16 * core * abs(core), 2.05)
        y *= 1.0 + 0.54 * np.exp(-api.T(dur) / 0.014)
        y = api.mix(dur, (1.0, y), (0.44, crack_a), (0.30, shatter_body, 0.020))
        return y * api.out_fade(len(y), 0.15)

    @api.effect("stone", -16.1, 3, 160, -2.7)
    def stone_impact(i, rng):
        # Heavy caliber lead/iron slug smashing solid granite/masonry:
        # explosive dry granite crack + solid mineral impact weight + cascading rock chips +
        # raw dark metallic ricochet zip bent from real iron foley (ZERO sine whistle!).
        dur = (0.43, 0.46, 0.42)[i]
        p = (1.0, 0.93, 1.08)[i]

        # 1. Explosive splitting granite blow (real foley with real low-mid rock mass & sharp crack).
        granite = api.hit("imp_stone", (3.549, 11.549, 27.549)[i], 0.28, 1.12 * p)
        rock_crack = api.unit(api.bp(granite, 650, 7600, 2)) * api.decay(0.28, 0.029, 0.0002)
        rock_body = api.unit(api.bp(granite, 85, 520, 2)) * api.decay(0.28, 0.048, 0.0008)

        # Second stone fracture transient for crisp bullet-vs-masonry punch.
        fracture2 = api.hit("imp_stone", (41.549, 49.551, 8.049)[i], 0.14, 1.28 * p)
        fracture2 = api.unit(api.hp(fracture2, 1100, 2)) * api.decay(0.14, 0.016, 0.00025)

        # Short pulverized stone-dust puff.
        grit_burst = api.unit(api.bp(api.noise(rng, 0.09), 1200, 5800, 2)) * api.decay(0.09, 0.013, 0.0002)

        # 2. Cascading rock chips, pebbles, and masonry debris from real gravel recordings.
        chips_a = api.span("imp_stone", (1.93, 9.93, 26.35)[i], 0.36, 1.15 * p)
        chips_a = api.unit(api.bp(chips_a, 700, 7200, 2)) * api.curve(
            0.36, (0, 0.0), (0.018, 1.0), (0.14, 0.65), (0.28, 0.22), (0.36, 0.0)
        )
        chips_b = api.span("imp_stone", (10.74, 27.05, 41.05)[i], 0.30, 1.05 * p)
        chips_b = api.unit(api.bp(chips_b, 950, 6800, 2)) * api.curve(
            0.30, (0, 0.0), (0.02, 0.85), (0.16, 0.42), (0.30, 0.0)
        )
        shard_grit = api.hit("imp_shatter", (38.672, 39.303, 5.241)[i], 0.16, 1.18 * p)
        shard_grit = api.unit(api.bp(shard_grit, 1400, 6500, 2)) * api.decay(0.16, 0.036, 0.001)

        # 3. Realistic raw dark metallic ricochet zip from pitch-glided real steel foley (NO sine wave!).
        rico_raw = _glide_foley("imp_ricochet", (1.32, 2.08, 2.95)[i], 0.25, (1.56, 1.44, 1.66)[i] * p, (0.78, 0.72, 0.84)[i] * p, 1.18)
        rico_zip = api.sat(api.unit(api.bp(rico_raw, 1300, 5600, 2)), 1.7) * api.curve(
            0.25, (0, 0.0), (0.010, 1.0), (0.075, 0.62), (0.17, 0.18), (0.25, 0.0)
        )

        core = api.mix(
            dur,
            (1.15, rock_crack),
            (0.72, fracture2, 0.003),
            (0.86, rock_body, 0.001),
            (0.46, api.small(rock_body, 4.5, 220, 1100) * api.decay(0.28, 0.045), 0.001),
            (0.46, grit_burst),
            (0.36, shard_grit, 0.016),
            (0.54, rico_zip, (0.016, 0.020, 0.014)[i]),
            (0.62, chips_a, 0.026),
            (0.42, chips_b, 0.088),
        )
        y = api.sat(core, 1.65)
        y *= 1.0 + 0.44 * np.exp(-api.T(dur) / 0.009)
        return y * api.out_fade(len(y), 0.10)

    @api.effect("armor-deflect", -14.1, 2, 160, -2.6)
    def armor_deflect(i, rng):
        # Heavy bullet glancing violently off thick dark iron armor plate:
        # brutal iron-on-iron impact clang + stinging lead/steel spark ricochet zip + gritty steel ring-down.
        dur = (0.45, 0.44)[i]
        p = (1.03, 0.90)[i]

        # 1. Clean single brutal cast-iron/steel glancing impact + ring-down (isolated hits in imp_ricochet).
        # Take 0: t=0.00s (clean until 0.70s), sharper glancing bite;
        # Take 1: t=4.16s (clean until end), heavier dark cast-iron armor clang.
        clang_main = _lead_hit("imp_ricochet", (0.0, 4.16)[i], dur, (1.06, 1.08)[i] * p)
        clang_attack = api.unit(api.hp(clang_main, 240, 1)) * api.curve(
            dur, (0, 1.0), (0.06, 0.80), (0.22, 0.35), (dur, 0.0)
        )

        # 2. Thick forged dark cast-iron armor plate body weight (avoids thin tinny clink).
        iron_plate = api.hit("imp_iron", 0.934, dur, (1.02, 0.92)[i] * p)
        iron_body = api.unit(api.bp(iron_plate, 110, 1150, 2)) * api.decay(dur, 0.115, 0.0005)
        iron_ring = api.unit(api.bp(iron_plate, 720, 3400, 2)) * api.decay(dur, 0.155, 0.0008)

        # 3. Razor glancing steel-bolt strike bite right at t=0.
        glance_hit = api.hit("imp_ricochet", (1.79, 2.49)[i], 0.15, (1.24, 1.14)[i] * p)
        glance_bite = api.unit(api.bp(glance_hit, 1500, 8600, 2)) * api.decay(0.15, 0.024, 0.00018)

        # 4. Stinging raw metallic lead-glance ricochet whine from fast-glided real steel foley!
        sting_src = _glide_foley("imp_ricochet", (3.25, 1.32)[i], 0.30, (1.68, 1.52)[i] * p, (0.84, 0.78)[i] * p, 1.12)
        sting_rico = api.sat(api.unit(api.bp(sting_src, 2100, 8200, 2)), 1.75) * api.curve(
            0.30, (0, 0.0), (0.006, 1.0), (0.075, 0.68), (0.19, 0.22), (0.30, 0.0)
        )

        # Hot metallic spark crackle burst right on glancing deflection.
        spark = api.unit(api.bp(api.noise(rng, 0.055), 3400, 11200, 2)) * api.decay(0.055, 0.0085, 0.00015)

        core = api.mix(
            dur,
            (1.08, clang_attack),
            (0.98, glance_bite),
            (0.82, iron_body, 0.0008),
            (0.50, api.small(iron_body, 4.5, 220, 1280) * api.decay(dur, 0.095), 0.0008),
            (0.56, iron_ring, 0.002),
            (0.86, sting_rico, 0.004),
            (0.52, spark),
        )
        y = api.sat(core + 0.13 * core * abs(core), 1.85)
        y *= 1.0 + 0.50 * np.exp(-api.T(dur) / 0.008)
        y = api.mix(dur, (1.0, y), (0.42, glance_bite), (0.32, sting_rico, 0.004), (0.28, spark))
        return y * api.out_fade(len(y), 0.12)


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location("build_effects", os.path.join(here, "build-effects.py"))
    api = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(api)
    register(api)

    names = [n for n in api.EFFECTS if any(n == p or n.startswith(p + "-") for p in OWN_PREFIXES)]
    os.makedirs(api.OUT, exist_ok=True)
    if "--check" not in sys.argv:
        for name in names:
            api.write(name)
    text, bad = api.table(names)
    print(text)
    for name in names:
        m = api.measure(name)
        if m["onset"] > 1.0 and name not in bad:
            bad.append(f"{name}(onset={m['onset']:.2f}ms>1ms)")
    print("outside the limits:", ", ".join(bad) or "none")
    sys.exit(1 if bad else 0)
