"""Arcane & heavy ordnance weapons (Nightlight, Toy Cannon, Mirror) plus their
reloads and weapon-specific impact/resonance effects.

Plug-in module for `scripts/arena/sound/build-effects.py`. Can be imported via
`register(api)` or run directly to build and verify only these 18 `.mp3` files.
"""

import importlib.util
import os
import sys

import numpy as np

NEW_CLIPS = {
    "ord_cannon": (
        "0d2a6400-f926-47ce-9c32-5b59fffbee1f",
        "Dry close-miked studio foley sound effects only, isolated single heavy theatrical black-powder mortar blasts, deep cast-bronze cannon boom impacts, tight concussive firework thumps, and cascading stone gravel debris hits, with two full seconds of complete silence between each single hit, no music, no melody, no chords, no rhythm, no beat, no singing, no reverb wash",
    ),
    "ord_blast": (
        "4748ad71-7368-4bdd-988d-1de12096dc73",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Single giant theatrical thunder-drum and cast-bronze cauldron impacts struck once with full force, paired with dry bullwhip cracks, wooden slapstick snaps, heavy blacksmith bellows air bursts and falling gravel stones; each single dry sound alone with two seconds of total silence between them.",
    ),
    "ord_shatter": (
        "6de00f8b-33ae-4f11-a52b-d32d1a75eb3f",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Heavy thick plate glass, black obsidian stone and ceramic tiles smashed violently on a steel anvil, sharp brittle shattering cracks, razor glass shards spraying and heavy blade ricochet whips off stone, each single impact alone with two seconds of total silence between impacts. Dry, close, violent.",
    ),
    "ord_gears": (
        "455afd6f-7fc1-4498-87ee-abc67c5c7f4e",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Heavy antique iron machinery close to the microphone: a thick cast-iron furnace door unlatching and slamming shut, heavy solid brass shells thudding into an iron chamber, a coarse iron gear winch ratcheting tightly and locking with a heavy iron pawl, heavy steel iris plates sliding shut, each single mechanical sound alone with two seconds of total silence between them.",
    ),
    "ord_eldritch": (
        "ed1783ae-639f-4286-829d-4923db826453",
        "Dry close-miked studio foley sound effects only, isolated single sharp high-voltage electrical spark cracks, snapped thick steel bridge cables, dark low bowed scrap-iron groans, and ominous heavy dark bronze anvil resonances, with two full seconds of complete silence between each sound, no music, no melody, no chords, no rhythm, no beat, no singing, no reverb wash",
    ),
    "ord_anvil": (
        "5f6583a3-4141-46a1-89ef-f8728b1ffb91",
        "Dry close-miked studio foley sound effects only, isolated single sharp high-voltage electrical spark cracks, snapped thick steel bridge cables, dark low bowed scrap-iron groans, and ominous heavy dark bronze anvil resonances, with two full seconds of complete silence between each sound, no music, no melody, no chords, no rhythm, no beat, no singing, no reverb wash",
    ),
}

OWN_PREFIXES = (
    "nightlight-shot",
    "nightlight-reload",
    "toy-shot",
    "toy-burst",
    "cluster-pop",
    "toy-reload",
    "mirror-shot",
    "mirror-bounce",
    "mirror-reload",
    "constellation-arc",
)


def _owns(name):
    return any(name == p or name.startswith(p + "-") for p in OWN_PREFIXES)


def register(api):
    for key, val in NEW_CLIPS.items():
        api.CLIPS[key] = val[0] if isinstance(val, tuple) else val

    # Remove stale registrations for prefixes whose take counts changed (e.g. 2 -> 4 or 2 -> 3).
    for existing in [k for k in list(api.EFFECTS) if _owns(k)]:
        del api.EFFECTS[existing]

    SR = api.SR
    T = api.T
    out_fade = api.out_fade
    curve = api.curve
    decay = api.decay
    tone = api.tone
    drop = api.drop
    lp = api.lp
    hp = api.hp
    bp = api.bp
    sweep = api.sweep
    unit = api.unit
    sat = api.sat
    small = api.small
    lift = api.lift
    mix = api.mix
    along = api.along
    rubble = api.rubble
    noise = api.noise
    click = api.click
    slide = api.slide
    leather = api.leather
    knock = api.knock
    limb = api.limb
    wire = api.wire
    hit = api.hit
    span = api.span

    def _window_span(clip, at, dur, pitch=1.0, fade_in=0.004, fade_out=0.04):
        y = span(clip, at, dur, pitch)
        ni = min(len(y), int(fade_in * SR))
        if ni > 1:
            y[:ni] *= np.linspace(0, 1, ni)
        return y * out_fade(len(y), min(fade_out, dur * 0.45))

    # -------------------------------------------------------------- Nightlight
    # Rapid-fire occult repeating iron carbine (0.075-0.09s cadence, 24-36 mag).
    # Crisp mechanical bolt-cycle + hot searing ember-crack + tight gritty thump.

    @api.effect("nightlight-shot", -12.5, 4, 192, -3.2)
    def nightlight_shot(i, rng):
        dur = 0.26
        p = (1.0, 0.965, 1.035, 0.985)[i]
        # Searing dry powder/ember crack (controlled above 5.2 kHz for 36-shot burst comfort).
        whip = hit("ord_blast", (13.17, 20.03, 13.17, 20.03)[i], 0.08, (1.12, 1.05, 1.15, 1.01)[i])
        whip = unit(bp(whip, 900, 4900, 2)) * decay(0.08, 0.0085, 0.0002)
        snap = unit(bp(noise(rng, 0.035), 1350, 4800, 2)) * decay(0.035, 0.0044, 0.00015)
        # Heavy oiled iron bolt-cycle strike + breech thwack (even spectral weight across 4 takes).
        bolt = hit("ord_anvil", (1.06, 3.14, 16.94, 19.14)[i], 0.13, (1.26, 1.19, 1.28, 1.22)[i])
        bolt = unit(bp(bolt, 360, 4100, 2)) * decay(0.13, 0.023, 0.0003)
        breech = hit("ord_anvil", (6.05, 22.05, 74.05, 90.05)[i], 0.15, (1.34, 1.26, 1.38, 1.29)[i])
        breech = unit(bp(breech, 150, 1850, 2)) * decay(0.15, 0.024, 0.0006)
        # Tight gritty chest punch & sub-thump (fast decay so 0.075s bursts stay razor-tight).
        punch = drop(0.095, 365 * p, 135 * p, 0.026) * decay(0.095, 0.019, 0.0006)
        body = drop(0.14, 160 * p, 54 * p, 0.055) * decay(0.14, 0.025, 0.0014)
        drum = hit("ord_blast", (26.88, 27.54, 40.70, 44.00)[i], 0.15, (1.40, 1.34, 1.44, 1.37)[i])
        drum = along(unit(lp(drum, 280, 2)) * decay(0.15, 0.026, 0.0012), body)
        # Hot scorching ember vent (gritty incandescent hiss, zero chime/sparkle).
        ember = unit(sweep(noise(rng, 0.13), curve(0.13, (0, 3400 * p), (0.035, 1650), (0.13, 640)), 1.2))
        ember *= decay(0.13, 0.025, 0.0012)
        # Quick mechanical bolt-reset clack tucked tightly behind the shot.
        reset_at = (0.044, 0.047, 0.043, 0.046)[i]
        reset = hit("ord_anvil", (69.06, 71.14, 84.94, 87.14)[i], 0.075, (1.54, 1.46, 1.58, 1.50)[i])
        reset = unit(bp(reset, 850, 4400, 2)) * decay(0.075, 0.013, 0.0003)

        dry = mix(
            dur,
            (1.18, whip),
            (0.95, snap),
            (0.86, bolt),
            (0.76, breech),
            (0.92, punch),
            (0.80, body),
            (0.48, drum),
            (0.68, small(body, 6, 180, 1250) * decay(0.14, 0.026)),
        )
        dry = lift(sat(dry + 0.15 * dry * abs(dry), 2.1), 280, 0.72)
        dry *= 1 + 0.62 * np.exp(-T(dur) / 0.010)
        return mix(
            dur,
            (1.0, dry),
            (0.50, whip),
            (0.32, ember, 0.002),
            (0.24, reset, reset_at),
        ) * out_fade(int(dur * SR), 0.095)

    @api.effect("nightlight-reload", -21.6, 1, 128, -2.0)
    def nightlight_reload(i, rng):
        dur = 1.32
        # Instant oiled leather & iron breech grip (onset <= 2 ms).
        grip = mix(0.14, (0.75, leather(rng, 0.13)), (0.50, unit(bp(hit("ord_anvil", 1.06, 0.08, 1.45), 600, 4200))))
        # Heavy brass lantern-cell latch pops open & breech swings.
        latch_open = mix(
            0.22,
            (0.95, unit(bp(hit("ord_anvil", 3.14, 0.15, 1.12), 280, 4800))),
            (0.65, unit(bp(hit("ord_gears", 1.85, 0.20, 1.15), 140, 2200)) * decay(0.20, 0.055)),
            (0.45, click(rng, 1380, 0.06, 0.005)),
        )
        # Spent hot brass cell vents soot and slides clear.
        vent = unit(bp(_window_span("ord_blast", 53.02, 0.24, 1.25, 0.012, 0.08), 380, 3200, 2))
        eject = mix(
            0.26,
            (0.75, vent),
            (0.55, slide(rng, 0.15, 1650, 780), 0.02),
            (0.42, unit(bp(hit("ord_anvil", 16.94, 0.12, 1.40), 500, 3800)), 0.11),
        )
        # Fresh heavy brass fuel-cell seats heavily into the iron breech.
        seat = mix(
            0.24,
            (0.95, unit(lp(hit("ord_gears", 19.85, 0.20, 1.32), 1400)) * decay(0.20, 0.052)),
            (0.80, unit(bp(hit("ord_anvil", 19.14, 0.15, 0.96), 240, 4200)), 0.014),
            (0.60, knock(150, 0.14)),
        )
        # Ominous dark low ember-ignition rumble (furnace catch — ZERO toy chimes!).
        ember_d = 0.45
        sub_ign = unit(lp(_window_span("ord_eldritch", 1.91, ember_d, 0.86, 0.035, 0.14), 300, 2))
        furnace = unit(bp(_window_span("ord_blast", 42.55, ember_d, 0.92, 0.025, 0.16), 200, 1750, 2))
        ember_whoosh = unit(sweep(noise(rng, ember_d), curve(ember_d, (0, 220), (0.14, 880), (0.30, 520), (ember_d, 190)), 1.0))
        ember_whoosh *= curve(ember_d, (0, 0), (0.06, 0.95), (0.24, 0.72), (ember_d, 0))
        hum = sat(tone(curve(ember_d, (0, 68.0), (0.14, 78.0), (ember_d, 64.0))) + 0.55 * tone(curve(ember_d, (0, 136.0), (0.14, 156.0), (ember_d, 128.0))), 2.2)
        hum = unit(lp(hum, 480, 2)) * curve(ember_d, (0, 0), (0.06, 0.95), (0.24, 1.0), (ember_d, 0))
        crackle = rubble(rng, ember_d, 16, 0.02, 0.36, 480, 2100)
        ignition = mix(
            ember_d,
            (0.82, sub_ign * curve(ember_d, (0, 0), (0.05, 1.0), (0.28, 0.82), (ember_d, 0))),
            (0.68, furnace * curve(ember_d, (0, 0), (0.04, 1.0), (0.26, 0.58), (ember_d, 0))),
            (0.55, ember_whoosh),
            (0.48, hum),
            (0.28, crackle),
        )
        # Heavy oiled iron breech slams shut & double-locks.
        shut = mix(
            0.24,
            (1.0, unit(bp(hit("ord_anvil", 6.05, 0.22, 1.04), 160, 4600))),
            (0.75, unit(lp(hit("ord_gears", 5.60, 0.20, 1.10), 1100)) * decay(0.20, 0.055)),
            (0.70, knock(128, 0.16)),
            (0.65, unit(bp(hit("ord_anvil", 71.14, 0.11, 1.38), 650, 5200)), 0.048),
        )
        y = mix(
            dur,
            (0.32, grip, 0.0),
            (0.24, slide(rng, 0.11, 880, 1950), 0.05),
            (0.88, latch_open, 0.14),
            (0.62, eject, 0.35),
            (0.88, seat, 0.62),
            (0.72, unit(ignition), 0.64),
            (0.24, slide(rng, 0.10, 1520, 740), 0.99),
            (1.00, shut, 1.08),
        )
        return sat(y, 1.35) * out_fade(int(dur * SR), 0.06)

    # -------------------------------------------------------------- Toy Cannon
    # Heavy dark-fantasy cast-bronze siege hand-cannon / black-powder mortar.
    # Cavernous bronze barrel thoomp + violent powder bark + heavy iron breech kick.

    @api.effect("toy-shot", -10.3, 3, 192, -3.1)
    def toy_shot(i, rng):
        dur = 0.66
        p = (1.0, 0.945, 0.90)[i]
        # Colossal black-powder mortar boom + cast-bronze cauldron thunder.
        cannon = hit("ord_cannon", (44.32, 46.98, 44.32)[i], 0.60, (1.02, 0.96, 0.90)[i])
        cauldron = hit("ord_blast", 2.89, 0.56, (1.04, 0.96, 0.89)[i])
        cauldron = along(unit(lp(cauldron, 820, 2)) * decay(0.56, 0.15, 0.001), cannon)
        # Violent tearing black-powder muzzle bark (punches hard above 250 Hz!).
        bark = hit("ord_blast", (13.17, 20.03, 13.17)[i], 0.16, (0.82, 0.77, 0.88)[i])
        bark = unit(bp(bark, 480, 5600, 2)) * decay(0.16, 0.022, 0.0002)
        rip = hit("ord_eldritch", (3.41, 13.91, 76.88)[i], 0.20, (0.84, 0.78, 0.90)[i])
        rip = unit(bp(rip, 320, 4800, 2)) * decay(0.20, 0.036, 0.0002)
        crack = unit(bp(noise(rng, 0.08), 800, 5600, 2)) * decay(0.08, 0.012, 0.00015)
        blast = unit(sweep(noise(rng, 0.44), curve(0.44, (0, 3200 * p), (0.06, 980), (0.20, 420), (0.44, 180)), 0.65))
        blast *= decay(0.44, 0.082, 0.001)
        # Cavernous cast-bronze barrel thoomp + chest-crushing sub drop.
        tube = drop(0.25, 256 * p, 80 * p, 0.064) * decay(0.25, 0.068, 0.0008)
        body = drop(0.50, 118 * p, 35 * p, 0.19) * curve(0.50, (0, 0), (0.004, 1.0), (0.085, 0.90), (0.21, 0.44), (0.36, 0.12), (0.50, 0))
        bronze_ring = hit("ord_anvil", (6.05, 22.05, 74.05)[i], 0.36, (0.76, 0.71, 0.67)[i])
        bronze_ring = unit(bp(bronze_ring, 210, 1650, 2)) * decay(0.36, 0.085, 0.001)
        # Heavy cast-iron breech recoil kick right behind muzzle blast.
        recoil = mix(
            0.25,
            (0.90, unit(bp(hit("ord_gears", (19.85, 23.60, 1.85)[i], 0.22, 0.96 * p), 140, 2800)) * decay(0.22, 0.065)),
            (0.88, unit(bp(hit("ord_anvil", (8.06, 24.06, 76.06)[i], 0.20, 0.88 * p), 280, 3800)) * decay(0.20, 0.052)),
        )

        low = sat(
            mix(
                dur,
                (0.82, cannon * decay(0.60, 0.16, 0.001)),
                (0.62, cauldron),
                (0.85, along(body, cannon)),
                (0.80, along(tube, cannon)),
            ),
            2.2,
        )
        dry = mix(
            dur,
            (0.95, low),
            (0.95, small(low, 6, 180, 1250) * decay(dur, 0.15)),
            (1.38, bark),
            (1.05, rip),
            (1.22, crack),
            (0.92, blast),
            (0.75, bronze_ring),
        )
        dry = lift(sat(dry + 0.18 * dry * abs(dry), 2.15), 250, 1.65)
        dry *= 1 + 0.65 * np.exp(-T(dur) / 0.015)
        smoke = unit(bp(noise(rng, dur), 180, 1100, 2)) * decay(dur, 0.16, 0.02)
        return mix(
            dur,
            (1.0, dry),
            (0.62, bark),
            (0.52, crack),
            (0.48, recoil, 0.014),
            (0.22, smoke),
        ) * out_fade(int(dur * SR), 0.24)

    # --------------------------------------------------------------- Toy Burst
    # SINGLE FILE required by mix-audio.py!
    # Cataclysmic dark-fantasy concussive mortar detonation + shrapnel & stone grit.

    @api.effect("toy-burst", -9.5, 1, 192, -2.8)
    def toy_burst(i, rng):
        dur = 0.98
        # Dual stacked black-powder mortar blasts + colossal thunder cauldron.
        boom_a = hit("ord_cannon", 46.98, 0.94, 0.92)
        boom_b = hit("ord_cannon", 44.32, 0.88, 0.84)
        cauldron = hit("ord_blast", 2.89, 0.86, 0.80)
        cauldron = along(unit(lp(cauldron, 800, 2)) * decay(0.86, 0.24, 0.001), boom_a)
        # Supersonic tearing detonation front + iron casing rupture.
        tear_snap = unit(hp(hit("ord_eldritch", 13.91, 0.28, 0.94), 260)) * decay(0.28, 0.055, 0.0002)
        whip_crack = unit(bp(hit("ord_blast", 20.03, 0.16, 0.74), 600, 5800, 2)) * decay(0.16, 0.022, 0.0002)
        casing_rip = unit(bp(hit("ord_shatter", 33.39, 0.22, 0.88), 750, 6200, 2)) * decay(0.22, 0.042, 0.0002)
        crack = unit(bp(noise(rng, 0.11), 850, 6000, 2)) * decay(0.11, 0.015, 0.00015)
        blast_wave = unit(sweep(noise(rng, 0.74), curve(0.74, (0, 3600), (0.075, 1020), (0.30, 380), (0.74, 150)), 0.65))
        blast_wave *= decay(0.74, 0.15, 0.0015)
        # Massive chest-rattling shockwave sub.
        chest = drop(0.32, 305, 86, 0.075) * decay(0.32, 0.068, 0.0008)
        sub = drop(0.72, 126, 30, 0.25) * decay(0.72, 0.20, 0.001)
        low = sat(
            mix(
                dur,
                (0.95, boom_a * decay(0.94, 0.26, 0.001)),
                (0.60, along(boom_b, boom_a) * decay(0.88, 0.23, 0.002), 0.009),
                (0.68, cauldron),
                (0.96, along(sub, boom_a)),
                (0.85, along(chest, boom_a)),
            ),
            2.45,
        )
        blow = mix(
            dur,
            (1.00, low),
            (0.92, small(low, 6, 175, 1200) * decay(dur, 0.20)),
            (1.08, tear_snap),
            (0.95, whip_crack),
            (0.82, casing_rip),
            (1.05, crack),
            (0.84, blast_wave),
        )
        blow = lift(sat(blow + 0.17 * blow * abs(blow), 2.05), 240, 1.50)
        blow *= 1 + 0.58 * np.exp(-T(dur) / 0.016)
        # Shrapnel & masonry devastation tail (ZERO chords, ZERO fairy twinkle!).
        shrapnel = unit(hp(hit("ord_shatter", 3.37, 0.72, 1.04), 480)) * decay(0.72, 0.19, 0.003)
        gravel = unit(bp(_window_span("ord_cannon", 8.92, 0.80, 1.04, 0.015, 0.25), 520, 5000, 2)) * decay(0.80, 0.26, 0.01)
        stones = rubble(rng, dur, 36, 0.018, 0.76, 380, 3000) * decay(dur, 0.28, 0.005)
        return mix(
            dur,
            (1.0, blow),
            (0.55, crack),
            (0.44, shrapnel, 0.012),
            (0.36, gravel, 0.060),
            (0.28, stones),
        ) * out_fade(int(dur * SR), 0.34)

    # ------------------------------------------------------------- Cluster Pop
    # NEW files replacing procedural WebAudio `cluster-pop`!
    # Tight, ferocious black-powder sub-munition explosions.

    @api.effect("cluster-pop", -12.2, 2, 192, -2.8)
    def cluster_pop(i, rng):
        dur = 0.46
        p = (1.0, 1.075)[i]
        # Tight black-powder detonation bark + violent grenade snap.
        whip = hit("ord_blast", (13.17, 20.03)[i], 0.13, (0.94, 1.04)[i])
        whip = unit(bp(whip, 700, 5800, 2)) * decay(0.13, 0.015, 0.0002)
        arc_snap = hit("ord_eldritch", (3.41, 76.88)[i], 0.18, (1.16, 1.06)[i])
        arc_snap = unit(hp(arc_snap, 260)) * decay(0.18, 0.032, 0.0002)
        crack = unit(bp(noise(rng, 0.06), 1100, 6000, 2)) * decay(0.06, 0.0078, 0.00015)
        # Tight concussive bomblet blast (snappier & higher punch than toy-burst).
        boom = hit("ord_cannon", (44.32, 46.98)[i], 0.36, (1.38, 1.50)[i])
        boom = unit(lp(boom, 1500, 2)) * decay(0.36, 0.072, 0.001)
        thud = hit("ord_blast", (26.88, 27.54)[i], 0.28, (1.22, 1.32)[i])
        thud = along(unit(lp(thud, 680, 2)) * decay(0.28, 0.060, 0.001), boom)
        punch = drop(0.14, 390 * p, 132 * p, 0.032) * decay(0.14, 0.028, 0.0005)
        sub = drop(0.24, 165 * p, 48 * p, 0.080) * decay(0.24, 0.050, 0.001)
        soot = unit(sweep(noise(rng, 0.30), curve(0.30, (0, 3200 * p), (0.055, 1020), (0.30, 280)), 0.8)) * decay(0.30, 0.052, 0.001)
        # Hot iron shrapnel snap (cuts through toy-burst tail cleanly).
        shrap = hit("ord_shatter", (33.39, 4.20)[i], 0.24, (1.20, 1.10)[i])
        shrap = unit(bp(shrap, 950, 6000, 2)) * decay(0.24, 0.055, 0.0015)
        grit = rubble(rng, dur, 16, 0.010, 0.28, 600, 3400) * decay(dur, 0.11, 0.003)

        low = sat(mix(dur, (0.82, boom), (0.60, thud), (0.88, along(sub, boom)), (0.85, punch)), 2.15)
        dry = mix(
            dur,
            (0.95, low),
            (0.86, small(low, 6, 185, 1250) * decay(dur, 0.085)),
            (1.30, whip),
            (0.92, arc_snap),
            (1.08, crack),
            (0.75, soot),
        )
        dry = lift(sat(dry + 0.16 * dry * abs(dry), 2.05), 250, 1.35)
        dry *= 1 + 0.58 * np.exp(-T(dur) / 0.012)
        return mix(dur, (1.0, dry), (0.50, crack), (0.42, shrap, 0.006), (0.26, grit)) * out_fade(int(dur * SR), 0.16)

    # -------------------------------------------------------------- Toy Reload
    # Heavy iron siege-mortar breech hatch, heavy iron/brass ordnance shells thudding
    # into chamber, coarse grinding heavy iron gear ratchet lock. ZERO springs/marbles!

    @api.effect("toy-reload", -21.6, 1, 128, -2.0)
    def toy_reload(i, rng):
        dur = 1.46
        # Instant gauntlet + iron latch pull at t=0 (onset <= 2 ms).
        grab = mix(0.14, (0.70, leather(rng, 0.12)), (0.60, unit(bp(hit("ord_anvil", 1.06, 0.09, 1.15), 350, 4200))))
        # Heavy cast-iron mortar breech hatch unlatches & swings open.
        hatch_open = mix(
            0.24,
            (0.95, unit(bp(hit("ord_gears", 1.85, 0.22, 0.94), 100, 2600)) * decay(0.22, 0.068)),
            (0.80, unit(bp(hit("ord_anvil", 6.05, 0.18, 0.90), 220, 3800)) * decay(0.18, 0.05)),
            (0.55, knock(135, 0.14)),
        )
        y = mix(dur, (0.34, grab, 0.0), (0.95, hatch_open, 0.07))
        # Three heavy solid brass/iron ordnance shells thudding heavily into bronze chamber.
        shell_specs = (
            (0.28, 16.94, 19.85, 0.82, 134),
            (0.45, 19.14, 23.60, 0.87, 148),
            (0.61, 69.06, 5.60, 0.93, 162),
        )
        for at, anvil_t, gear_t, pitch, kf in shell_specs:
            shell = mix(
                0.22,
                (1.00, unit(lp(hit("ord_gears", gear_t, 0.19, 1.06 * pitch), 1100)) * decay(0.19, 0.052)),
                (0.88, unit(bp(hit("ord_anvil", anvil_t, 0.16, pitch), 200, 3000)) * decay(0.16, 0.044), 0.007),
                (0.74, knock(kf, 0.13)),
            )
            y += mix(dur, (0.90, shell, at))
        # Heavy cast-iron hatch slams shut.
        hatch_shut = mix(
            0.24,
            (1.0, unit(lp(hit("ord_gears", 23.98, 0.22, 0.95), 1800)) * decay(0.22, 0.065)),
            (0.92, unit(bp(hit("ord_anvil", 8.06, 0.20, 0.84), 180, 3800))),
            (0.78, knock(110, 0.16)),
        )
        y += mix(dur, (1.00, hatch_shut, 0.77))
        # Coarse grinding heavy iron gear ratchet tightening (real iron gears front & center).
        ratch1 = unit(bp(_window_span("ord_gears", 3.16, 0.19, 1.02, 0.008, 0.04), 260, 4000, 2))
        ratch2 = unit(bp(_window_span("ord_gears", 21.25, 0.19, 1.08, 0.008, 0.04), 280, 4200, 2))
        y += mix(dur, (0.86, ratch1, 0.94), (0.92, ratch2, 1.11))
        for turn, start in enumerate((0.95, 1.12)):
            for k in range(4):
                at = start + k * 0.035
                y += mix(
                    dur,
                    (0.24 + 0.04 * turn, click(rng, 980 + 95 * k + 80 * turn, 0.028, 0.0026), at),
                    (0.26, limb(rng, 370 + 45 * turn, 0.040), at),
                )
        # Brutal heavy iron locking pawl slam.
        pawl = mix(
            0.18,
            (1.0, unit(bp(hit("ord_anvil", 22.05, 0.16, 0.94), 190, 4400))),
            (0.75, unit(bp(hit("ord_anvil", 84.94, 0.11, 1.20), 580, 4800)), 0.018),
            (0.72, knock(134, 0.14)),
        )
        y += mix(dur, (1.00, pawl, 1.28))
        return sat(y, 1.38) * out_fade(int(dur * SR), 0.06)

    # ------------------------------------------------------------- Mirror Shot
    # Dark gothic silver-obsidian prism rifle/lance.
    # Brutal razor-sharp high-voltage/blade crack + heavy grounding punch + dark
    # ominous shattered-obsidian/steel resonance. ZERO laser pew or fairy bells!

    @api.effect("mirror-shot", -11.5, 3, 192, -3.0)
    def mirror_shot(i, rng):
        dur = 0.54
        p = (1.0, 0.955, 1.045)[i]
        # Brutal razor obsidian fracture + high-voltage/blade discharge crack.
        fracture = hit("ord_shatter", (33.39, 33.61, 4.20)[i], 0.26, (1.06, 0.96, 1.12)[i])
        fracture = unit(bp(fracture, 800, 7400, 2)) * decay(0.26, 0.052, 0.0002)
        arc_crack = hit("ord_eldritch", (3.41, 13.91, 76.88)[i], 0.24, (1.12, 1.03, 0.96)[i])
        arc_crack = unit(hp(arc_crack, 340)) * decay(0.24, 0.042, 0.0002)
        razor = unit(bp(noise(rng, 0.045), 2000, 7600, 2)) * decay(0.045, 0.0058, 0.00012)
        # Tight heavy grounding firearm punch (balanced so obsidian/blade crack cuts fiercely!).
        punch_drum = hit("ord_blast", (26.88, 27.54, 40.70)[i], 0.30, (1.18, 1.10, 1.04)[i])
        punch_drum = unit(lp(punch_drum, 380, 2)) * decay(0.30, 0.068, 0.001)
        iron_kick = hit("ord_anvil", (6.05, 22.05, 74.05)[i], 0.24, (1.06, 0.98, 1.12)[i])
        iron_kick = unit(bp(iron_kick, 180, 2200, 2)) * decay(0.24, 0.052, 0.0006)
        punch = drop(0.14, 410 * p, 145 * p, 0.032) * decay(0.14, 0.028, 0.0005)
        body = drop(0.28, 158 * p, 52 * p, 0.095) * curve(0.28, (0, 0), (0.003, 1.0), (0.05, 0.82), (0.14, 0.30), (0.28, 0))
        # Dark ominous shattered-obsidian / cold-steel blade resonance tail (front & unmistakable!).
        shear = hit("ord_shatter", (16.05, 45.95, 17.65)[i], 0.48, (1.02, 1.06, 0.95)[i])
        shear = unit(bp(shear, 580, 6500, 2)) * decay(0.48, 0.145, 0.0015)
        icy_steel = hit("ord_eldritch", (6.67, 17.16, 69.64)[i], 0.40, (0.82, 0.77, 0.86)[i])
        icy_steel = unit(bp(icy_steel, 850, 5200, 2)) * decay(0.40, 0.115, 0.001)
        # Dark dissonant gothic obsidian-blade wire tension (D4 + G#4 tritone, raw metallic edge).
        gothic = unit(wire(0.44, 293.7 * p, 0.14, 12, 0.06) + 0.75 * wire(0.44, 415.3 * p, 0.11, 10, 0.06))
        gothic = unit(bp(sat(gothic, 2.2), 580, 4800, 2)) * decay(0.44, 0.12, 0.002)
        air_slash = unit(sweep(noise(rng, 0.36), curve(0.36, (0, 6200 * p), (0.06, 2400), (0.36, 820)), 1.9)) * decay(0.36, 0.078, 0.0015)

        low = sat(mix(dur, (0.76, body), (0.60, along(punch_drum, body)), (0.85, punch), (0.78, iron_kick)), 2.1)
        dry = mix(
            dur,
            (0.92, low),
            (0.88, small(low, 6, 180, 1250) * decay(dur, 0.085)),
            (1.45, fracture),
            (1.22, arc_crack),
            (1.08, razor),
        )
        dry = lift(sat(dry + 0.16 * dry * abs(dry), 2.0), 300, 1.55)
        dry *= 1 + 0.62 * np.exp(-T(dur) / 0.011)
        return mix(
            dur,
            (1.0, dry),
            (0.62, fracture),
            (0.55, razor),
            (0.82, shear, 0.004),
            (0.52, icy_steel, 0.003),
            (0.32, gothic, 0.007),
            (0.35, air_slash, 0.003),
        ) * out_fade(int(dur * SR), 0.19)

    # ----------------------------------------------------------- Mirror Bounce
    # SINGLE FILE required by mix-audio.py!
    # Violent dark crystalline/steel ricochet impact + sharp fracture whip + tight punch.

    @api.effect("mirror-bounce", -14.1, 1, 128, -2.8)
    def mirror_bounce(i, rng):
        dur = 0.38
        # Violent obsidian/tempered-glass fracture double-snap (darkened above 6.2 kHz).
        frac1 = unit(bp(hit("ord_shatter", 33.39, 0.24, 1.14), 850, 6200, 2)) * decay(0.24, 0.044, 0.0002)
        frac2 = unit(bp(hit("ord_shatter", 33.61, 0.20, 1.24), 1200, 6600, 2)) * decay(0.20, 0.034, 0.0002)
        # Sharp razor-steel ricochet whip (cold, mean — ZERO musical bell chime!).
        whip_steel = unit(bp(hit("ord_eldritch", 6.67, 0.30, 0.96), 800, 5400, 2)) * decay(0.30, 0.070, 0.0004)
        shear = unit(bp(hit("ord_shatter", 45.95, 0.34, 1.18), 850, 5800, 2)) * decay(0.34, 0.092, 0.0008)
        # Tight visceral strike punch so ricochet hits feel vicious.
        iron = unit(bp(hit("ord_anvil", 1.06, 0.14, 1.08), 200, 3200, 2)) * decay(0.14, 0.032, 0.0003)
        thump = drop(0.14, 240, 70, 0.045) * decay(0.14, 0.029, 0.0005)
        air_whip = unit(sweep(noise(rng, 0.24), curve(0.24, (0, 5800), (0.045, 2500), (0.24, 920)), 2.1)) * decay(0.24, 0.050, 0.001)
        snap = unit(bp(noise(rng, 0.025), 2200, 6800, 2)) * decay(0.025, 0.0034, 0.0001)

        dry = mix(
            dur,
            (1.18, frac1),
            (0.75, frac2, 0.006),
            (0.86, whip_steel),
            (0.78, iron),
            (0.82, thump),
            (0.58, small(thump, 5, 190, 1200) * decay(0.14, 0.03)),
            (0.72, snap),
        )
        dry = lift(sat(dry + 0.14 * dry * abs(dry), 1.9), 300, 0.85)
        return mix(dur, (1.0, dry), (0.62, shear, 0.004), (0.34, air_whip, 0.003)) * out_fade(int(dur * SR), 0.13)

    # ----------------------------------------------------------- Mirror Reload
    # Heavy brass iris blades folding/locking, heavy obsidian-silver prism seating
    # with dark ominous minor metallic resonance. ZERO bright D-major chime!

    @api.effect("mirror-reload", -21.6, 1, 128, -2.0)
    def mirror_reload(i, rng):
        dur = 1.24
        y = np.zeros(int(dur * SR))
        # Three heavy machined brass/steel iris shutters folding back (starts at t=0 -> onset <= 2 ms).
        vane_specs = (
            (0.00, 1.06, 1.26, 1150, 2100),
            (0.13, 3.14, 1.38, 1380, 2400),
            (0.26, 16.94, 1.50, 1620, 2750),
        )
        for at, anvil_t, pitch, f_lo, f_hi in vane_specs:
            vane = mix(
                0.14,
                (0.75, unit(bp(hit("ord_anvil", anvil_t, 0.10, pitch), 450, 5200))),
                (0.45, slide(rng, 0.095, f_lo, f_hi)),
                (0.32, unit(bp(_window_span("ord_shatter", 16.05, 0.09, 1.15 + 0.06 * pitch, 0.005, 0.03), 1400, 5600, 2)), 0.015),
            )
            y += mix(dur, (0.72, vane, at))
        # Heavy obsidian-silver prism seats into iron cradle + dark ominous minor steel resonance.
        res_d = 0.50
        dark_steel = unit(bp(_window_span("ord_shatter", 45.95, res_d, 0.74, 0.006, 0.18), 220, 2600, 2))
        # Dark minor / phrygian metallic prism hum (D3 + Eb3 + A3 — eerie gothic tension, NEVER major!).
        prism_hum = unit(
            wire(res_d, 146.8, 0.24, 9, 0.02)
            + 0.75 * wire(res_d, 155.6, 0.21, 8, 0.02)
            + 0.68 * wire(res_d, 220.0, 0.20, 9, 0.02)
        )
        prism_hum = unit(bp(sat(prism_hum, 1.9), 200, 2200, 2)) * curve(res_d, (0, 0), (0.02, 1.0), (0.30, 0.62), (res_d, 0))
        seat = mix(
            res_d,
            (0.95, unit(lp(hit("ord_gears", 19.85, 0.18, 1.24), 1300)) * decay(0.18, 0.048)),
            (0.76, unit(bp(hit("ord_shatter", 33.39, 0.14, 0.88), 900, 5200)) * decay(0.14, 0.028), 0.01),
            (0.65, knock(165, 0.12)),
            (0.72, dark_steel, 0.012),
            (0.64, prism_hum, 0.015),
        )
        # Iris blades shear shut back into alignment & lock rigidly.
        align = mix(
            0.20,
            (0.65, unit(bp(_window_span("ord_gears", 3.20, 0.18, 1.18, 0.01, 0.04), 500, 4400, 2))),
            (0.55, slide(rng, 0.17, 2500, 1150)),
            (0.35, unit(sweep(noise(rng, 0.17), curve(0.17, (0, 1300), (0.14, 3400), (0.17, 2400)), 2.5)) * curve(0.17, (0, 0), (0.11, 1.0), (0.17, 0))),
        )
        lock = mix(
            0.22,
            (1.0, unit(bp(hit("ord_anvil", 74.05, 0.18, 1.14), 220, 4800))),
            (0.75, knock(148, 0.14)),
            (0.60, unit(bp(hit("ord_eldritch", 17.16, 0.18, 0.84), 850, 5200)) * decay(0.18, 0.055), 0.012),
            (0.55, unit(bp(hit("ord_anvil", 87.14, 0.10, 1.44), 900, 5400)), 0.028),
        )
        y += mix(dur, (0.96, seat, 0.44), (0.52, align, 0.84), (1.0, lock, 1.02))
        return sat(y, 1.32) * out_fade(int(dur * SR), 0.06)

    # ------------------------------------------------------- Constellation Arc
    # SINGLE FILE — NEW file replacing procedural WebAudio `constellation-arc`!
    # Gritty dark-fantasy eldritch resonance rupture/arc chaining between targets.

    @api.effect("constellation-arc", -13.7, 1, 192, -2.8)
    def constellation_arc(i, rng):
        dur = 0.46
        # Violent sputtering high-voltage dimensional tear + eldritch arc whip.
        tear1 = unit(bp(hit("ord_eldritch", 66.38, 0.28, 1.24), 450, 7400, 2)) * decay(0.28, 0.058, 0.0002)
        tear2 = unit(bp(hit("ord_eldritch", 87.38, 0.24, 1.38), 1100, 7600, 2)) * decay(0.24, 0.048, 0.0002)
        # Rapid 4-burst electrical arc sputter (unmistakably electric/eldritch, NOT a gunshot or sine ping).
        sparks = np.zeros(int(0.15 * SR))
        for at, g, lo, hi in ((0.0, 1.0, 2400, 8200), (0.015, 0.85, 1900, 7400), (0.036, 0.72, 2600, 8400), (0.068, 0.55, 1600, 6800)):
            spk = unit(bp(noise(rng, 0.035), lo, hi, 2)) * decay(0.035, 0.0052, 0.0001)
            sparks += mix(0.15, (g, spk, at))
        # Tight eldritch rupture punch (not too sub-heavy so it never blurs with telescope-shot!).
        seismic = unit(lp(hit("ord_eldritch", 12.41, 0.26, 1.44), 420, 2)) * decay(0.26, 0.055, 0.0008)
        punch = drop(0.17, 235, 64, 0.055) * decay(0.17, 0.038, 0.0006)
        # Dark resonant eldritch arc rupture: shearing obsidian-metal + ominous dissonant tritone groan!
        rupture_ring = unit(bp(hit("ord_shatter", 45.95, 0.44, 0.92), 360, 5200, 2)) * decay(0.44, 0.14, 0.0015)
        cold_snap = unit(bp(hit("ord_eldritch", 69.64, 0.38, 0.74), 480, 4200, 2)) * decay(0.38, 0.11, 0.0015)
        groan = unit(
            wire(0.44, 146.8, 0.19, 14, 0.22)
            + 0.85 * wire(0.44, 207.7, 0.17, 14, 0.22)
            + 0.65 * wire(0.44, 293.7, 0.15, 12, 0.18)
            + 0.45 * wire(0.44, 415.3, 0.12, 10, 0.15)
        )
        groan = unit(bp(sat(groan, 2.6), 280, 4600, 2)) * decay(0.44, 0.135, 0.002)
        whip_air = unit(sweep(noise(rng, 0.34), curve(0.34, (0, 6200), (0.045, 2200), (0.14, 1100), (0.34, 420)), 1.8)) * decay(0.34, 0.080, 0.001)

        low = sat(mix(dur, (0.78, punch), (0.62, along(seismic, punch))), 2.0)
        dry = mix(
            dur,
            (0.88, low),
            (0.75, small(low, 6, 190, 1250) * decay(dur, 0.075)),
            (1.22, tear1),
            (0.95, tear2, 0.010),
            (1.15, unit(sparks)),
        )
        dry = lift(sat(dry + 0.16 * dry * abs(dry), 2.1), 300, 1.35)
        dry *= 1 + 0.48 * np.exp(-T(dur) / 0.011)
        return mix(
            dur,
            (1.0, dry),
            (0.55, unit(sparks)),
            (0.76, rupture_ring, 0.004),
            (0.48, cold_snap, 0.004),
            (0.68, groan, 0.005),
            (0.42, whip_air, 0.002),
        ) * out_fade(int(dur * SR), 0.17)


def _load_api():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build-effects.py")
    spec = importlib.util.spec_from_file_location("arena_build_effects", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


if __name__ == "__main__":
    api = _load_api()
    register(api)
    asked = [a for a in sys.argv[1:] if not a.startswith("--")]
    names = [n for n in api.EFFECTS if _owns(n) and (not asked or any(n.startswith(a) for a in asked))]
    os.makedirs(api.OUT, exist_ok=True)
    if "--check" not in sys.argv:
        for name in names:
            api.write(name)
    text, bad = api.table(names)
    for name in names:
        if name.startswith("nightlight-shot") and name not in bad:
            if api.measure(name)["e90"] > 110:
                bad.append(name)
    print(text)
    print("outside the limits:", ", ".join(bad) or "none")
    sys.exit(1 if bad else 0)
