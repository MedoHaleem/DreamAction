"""Ballistic dark-fantasy firearms and heavy oiled-iron gun mechanics.

Plug-in module for `scripts/arena/sound/build-effects.py` owning:
  - Lamplighter revolver: shot-1..4
  - Crescent double-barrel blunderbuss shotgun: crescent-shot-1..3
  - Telescope heavy anti-materiel piercing rifle: telescope-shot-1..3
  - Heavy iron/steel gun mechanics: empty, weapon-switch, reload,
    crescent-reload, telescope-reload

Run standalone to rebuild and verify only these 15 files:
    python scripts/arena/sound/guns_ballistic.py
"""

import importlib.util
import os
import sys

import numpy as np

# Fresh Lyria 4 raw foley recordings generated via `fmusic generate --direct --instrumental --format wav`.
# Format: key -> (clip_uuid, exact_prompt). Only verified dry/isolated hits are sliced; zero music bleed.
NEW_CLIPS = {
    "gun_revolver": (
        "95ccb64f-8e75-48a4-856c-fa81ca997549",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry studio foley of isolated black-powder percussion blasts and heavy antique iron flintlock pistol blanks firing one shot at a time: razor-sharp explosive muzzle crack, hard iron hammer snap, dense gritty gunpowder bark, visceral low chest punch, short dry dark chamber decay. Two seconds of complete silence between every single isolated blast.",
    ),
    "gun_shotgun": (
        "709b5007-b709-44c3-9685-9550cf4ff979",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry foley of isolated double-barrel black-powder blunderbuss and heavy theatrical coach cannon blasts fired one at a time: monstrous wide tearing gunpowder explosion, roaring shockwave, massive sub-bass chest slam, gravelly powder roar and short dark decay. Three seconds of complete silence between every single isolated blast.",
    ),
    "gun_blast_layer": (
        "8433945a-9cab-4932-9e86-76491ecc925a",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry theatrical sound effects of isolated pyrotechnic mortar thumps, close dry thunderclaps, leather bullwhip cracks, heavy iron anvil slams, and enormous dampened bass drum cannon thumps: raw broadband explosive transients and deep sub-bass air-pressure slams, each single hit completely isolated with two seconds of total silence between hits.",
    ),
    "gun_powder_bark": (
        "676e54f6-03c8-4568-8cdc-8f960fcbe5d4",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry studio sound effects of isolated theatrical stage cannon squibs, dry close thunderclaps, thick hardwood planks snapping sharply in half, leather bullwhip cracks, and heavy dampened snare rimshots: razor-sharp dry transient crack, gritty mid-range acoustic bark, dense air burst, and short tight decay. Two seconds of complete silence between every single isolated hit.",
    ),
    "gun_cannon_tail": (
        "d96b7c38-37fb-4c87-99a9-8c6aa952596e",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no drums, no orchestra, no horns. Isolated single theatrical black-powder field cannon and antique big-bore flintlock blanks recorded outdoors against a stone courtyard wall: sudden razor-sharp supersonic whip-crack transient followed immediately by a roaring explosive low pressure blast and a natural dry stone-wall slapback echo decaying into total silence. Four seconds of complete silence between every single isolated blast.",
    ),
    "gun_iron_mech": (
        "e8503f16-f520-476f-ad6a-c99bf4b2b7da",
        "Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash, no horns, no drums. Dry close-miked studio foley of heavy oiled iron and steel mechanical hardware: a heavy cast-iron door bolt lifted, slid back along steel rails, and rammed firmly shut; a heavy steel padlock shackle snapping closed; a thick iron hinge clacking open and slamming shut; small heavy steel cylinders dropping into hollow iron tubes with metallic clinks; a dry iron ratchet pawl clicking and hammer snapping shut. Each single dry mechanical clack isolated with two seconds of total silence between events.",
    ),
}

OWN_PREFIXES = (
    "shot",
    "crescent-shot",
    "telescope-shot",
    "empty",
    "weapon-switch",
    "reload",
    "crescent-reload",
    "telescope-reload",
)


def register(api):
    """Merge fresh ballistic raw clips into `api.CLIPS` and register all 15 effects."""
    for name, (clip_id, _prompt) in NEW_CLIPS.items():
        api.CLIPS[name] = clip_id

    SR = api.SR
    T = api.T
    along = api.along
    bp = api.bp
    click = api.click
    curve = api.curve
    decay = api.decay
    drop = api.drop
    hit = api.hit
    hp = api.hp
    knock = api.knock
    leather = api.leather
    lift = api.lift
    lp = api.lp
    mix = api.mix
    noise = api.noise
    out_fade = api.out_fade
    sat = api.sat
    slide = api.slide
    small = api.small
    sweep = api.sweep
    unit = api.unit

    def grit_sat(x, drive=2.0, asym=0.14):
        """Asymmetric warm-gritty overdrive that glues black-powder transients and adds bite."""
        return sat(x + 0.18 * x * abs(x) + asym * (x**2), drive)

    def steel_shell_seat(rng, dur=0.12, p=1.0):
        """Heavy brass cartridge sliding and seating firmly into an oiled steel chamber (zero melody/chime)."""
        t = T(dur)
        # Tightly damped inharmonic brass-rim-on-steel micro-clink (tau 3-9ms: cold metal, never bell-like).
        rim = (
            0.75 * np.sin(2 * np.pi * 1580 * p * t) * np.exp(-t / 0.0085)
            + 0.65 * np.sin(2 * np.pi * 2790 * p * t) * np.exp(-t / 0.0055)
            + 0.50 * np.sin(2 * np.pi * 4380 * p * t) * np.exp(-t / 0.0038)
            + 0.30 * np.sin(2 * np.pi * 6450 * p * t) * np.exp(-t / 0.0025)
        ) * np.minimum(1, t / 0.0003)
        # Real cold steel snap from gun_revolver mechanical rack, high-passed tight.
        rack_t = 46.55 if p >= 1.0 else 62.50
        steel = unit(bp(hit("gun_revolver", rack_t, dur, 1.32 * p), 1400, 7800, 2)) * decay(dur, 0.011, 0.0002)
        scrape = unit(bp(noise(rng, dur), 1800, 6800, 2)) * decay(dur, 0.007, 0.0002)
        return unit(0.95 * steel + 0.42 * unit(rim) + 0.55 * scrape)

    def oiled_rail(rng, dur, f0, f1):
        """Heavy oiled steel bolt/breech friction slide with coarse grain."""
        s = slide(rng, dur, f0, f1)
        rasp = bp(noise(rng, dur), min(f0, f1) * 0.7, max(f0, f1) * 1.25) * curve(
            dur, (0, 0), (dur * 0.16, 0.9), (dur * 0.84, 1.0), (dur, 0)
        )
        return unit(0.68 * s + 0.50 * unit(rasp))

    # ------------------------------------------------------------ 1. Lamplighter Revolver

    @api.effect("shot", -11.5, 4, 192, -3.7)
    def shot(i, rng):
        # Heavy occult black-powder revolver: fires every 0.24s base / 0.13s upgraded.
        # Tight e90 (<= 200ms) so rapid fire stays lethal, snappy, and never muddy.
        dur = (0.44, 0.46, 0.43, 0.45)[i]
        pitch = (1.00, 0.955, 1.045, 0.975)[i]

        # 1) Razor dry muzzle crack + supersonic whip + cold cast-iron hammer bite (0..22ms).
        cap_t = (5.99, 24.35, 41.85, 17.41)[i]
        whip_t = (1.13, 5.41, 9.64, 13.87)[i]
        cock_t = (46.55, 62.50, 46.55, 62.50)[i]

        cap = unit(bp(hit("gun_powder_bark", cap_t, 0.09, 1.04 * pitch), 1150, 8200, 2)) * decay(0.09, 0.014, 0.00018)
        whip = unit(bp(hit("gun_blast_layer", whip_t, 0.08, 1.08 * pitch), 1500, 7400, 2)) * decay(0.08, 0.0095, 0.00018)
        breech = unit(bp(hit("gun_revolver", cock_t, 0.055, 1.15 * pitch), 1300, 7200, 2)) * decay(0.055, 0.009, 0.0002)
        air_snap = unit(bp(noise(rng, 0.045), 1800, 7200, 2)) * decay(0.045, 0.007, 0.00018)
        crack = unit(mix(0.09, (1.05, cap), (0.85, whip), (0.62, breech), (0.48, air_snap)))

        # 2) Gritty black-powder mid-range barrel bark (220..2400 Hz) — consistent across all 4 takes.
        rev_t = (1.67, 3.67, 5.67, 1.67)[i]
        rev_p = (1.02, 0.96, 1.06, 0.93)[i]
        bark_t = (15.18, 33.60, 51.09, 15.18)[i]
        bark_p = (1.06, 1.00, 1.08, 0.93)[i]

        rev_body = unit(bp(hit("gun_revolver", rev_t, 0.25, rev_p), 170, 2400, 2)) * decay(0.25, 0.055, 0.0015)
        powder = unit(bp(hit("gun_powder_bark", bark_t, 0.23, bark_p), 240, 2800, 2)) * decay(0.23, 0.044, 0.0012)
        gas_bark = unit(
            sweep(noise(rng, 0.17), curve(0.17, (0, 2800 * pitch), (0.028, 1080), (0.17, 290)), 0.8)
        ) * decay(0.17, 0.028, 0.0008)
        bark = unit(mix(0.25, (1.0, rev_body), (0.95, along(powder, rev_body)), (0.62, gas_bark)))

        # 3) Visceral chest thump (42..190 Hz): real acoustic cannon slam + phase-locked sub anchor.
        thump_t = (0.08, 4.32, 8.59, 12.82)[i]
        thump_raw = unit(lp(hit("gun_blast_layer", thump_t, 0.30, 1.10 * pitch), 235, 2)) * decay(0.30, 0.064, 0.002)
        rev_low = unit(lp(hit("gun_revolver", rev_t, 0.27, rev_p), 215, 2)) * decay(0.27, 0.060, 0.002)
        sub_anchor = drop(0.22, 95 * pitch, 43 * pitch, 0.095) * curve(
            0.22, (0, 0), (0.004, 1.0), (0.042, 0.90), (0.11, 0.38), (0.18, 0.08), (0.22, 0)
        )
        body = unit(mix(0.30, (1.00, thump_raw), (0.76, along(rev_low, thump_raw)), (0.62, along(sub_anchor, thump_raw))))

        # 4) Short gritty dark chamber tail (authentic stone-room decay without bloating e90).
        sg_t = (11.05, 28.51, 19.61, 11.05)[i]
        chamber = unit(bp(hit("gun_shotgun", sg_t, dur, 1.12 * pitch), 125, 1250, 2)) * curve(
            dur, (0, 0), (0.015, 0.65), (0.060, 1.0), (0.16, 0.34), (0.29, 0.09), (dur, 0)
        )
        smoke = unit(bp(noise(rng, dur), 150, 920, 2)) * decay(dur, 0.072, 0.014)

        dry = mix(
            dur,
            (1.28, crack),
            (1.16, bark, 0.001),
            (1.12, body, 0.002),
            (0.65, small(body, 6, 185, 1300) * decay(0.30, 0.064), 0.002),
        )
        dry = lift(grit_sat(dry, 2.15, 0.13), 270, 0.82)
        dry *= 1.0 + 0.62 * np.exp(-T(dur) / 0.012)

        y = mix(dur, (1.0, dry), (0.58, crack), (0.26, chamber), (0.08, smoke))
        # Soft transient ceiling before MP3 encoding so razor cracks never overshoot -1.0 dB.
        return sat(y, 1.35) * out_fade(int(dur * SR), 0.16)

    # ------------------------------------------------------ 2. Crescent Double-Barrel Shotgun

    @api.effect("crescent-shot", -10.1, 3, 192, -3.2)
    def crescent_shot(i, rng):
        # Monstrous double-barrel black-powder blunderbuss / coach shotgun, 9 pellets, fires every 0.38s.
        dur = (0.66, 0.69, 0.65)[i]
        pitch = (1.00, 0.93, 1.05)[i]
        b2_delay = (0.009, 0.011, 0.008)[i]

        # 1) Twin-barrel staggered ragged muzzle blasts (Barrel 1 @ 0ms, Barrel 2 @ ~9-11ms).
        sg_t = (11.05, 19.61, 28.51)[i]
        whip_t = (1.13, 9.64, 18.10)[i]
        snap1_t = (5.99, 24.35, 41.85)[i]
        snap2_t = (17.41, 35.77, 53.26)[i]

        sg_raw = hit("gun_shotgun", sg_t, dur, 0.96 * pitch)
        sg_mid = unit(bp(sg_raw, 175, 3000, 2)) * decay(dur, 0.140, 0.001)
        sg_low = unit(lp(sg_raw, 210, 2)) * decay(dur, 0.165, 0.0015)

        crack1 = unit(
            mix(
                0.10,
                (1.0, unit(bp(hit("gun_powder_bark", snap1_t, 0.10, 0.98 * pitch), 900, 8000, 2)) * decay(0.10, 0.015, 0.00015)),
                (0.85, unit(bp(hit("gun_blast_layer", whip_t, 0.09, 0.95 * pitch), 1200, 7200, 2)) * decay(0.09, 0.012, 0.00015)),
            )
        )
        crack2 = unit(
            mix(
                0.11,
                (1.0, unit(bp(hit("gun_powder_bark", snap2_t, 0.11, 0.90 * pitch), 720, 6500, 2)) * decay(0.11, 0.019, 0.0002)),
                (0.78, unit(bp(noise(rng, 0.095), 850, 5400, 2)) * decay(0.095, 0.015, 0.0002)),
            )
        )
        twin_crack = unit(mix(0.13, (1.0, crack1), (0.90, crack2, b2_delay)))

        # 2) Violent tearing powder roar & iron breech shudder (wide 9-pellet shockwave).
        bark_t = (15.18, 33.60, 51.09)[i]
        slam_t = (1.66, 10.95, 20.24)[i]
        powder_roar = unit(bp(hit("gun_powder_bark", bark_t, 0.40, 0.87 * pitch), 150, 2500, 2)) * decay(0.40, 0.092, 0.0015)
        iron_kick = unit(bp(hit("gun_iron_mech", slam_t, 0.18, 0.94 * pitch), 190, 1350, 2)) * decay(0.18, 0.034, 0.001)
        blast_wave = unit(
            sweep(noise(rng, 0.44), curve(0.44, (0, 2500 * pitch), (0.048, 880), (0.21, 360), (0.44, 170)), 0.65)
        ) * decay(0.44, 0.078, 0.0015)

        # 3) Devastating chest slam (35..185 Hz) — reinforced on take 2 for rock-solid cohesion across all 3 takes.
        thump_t = (4.32, 12.82, 21.29)[i]
        low_boost = (1.0, 1.18, 1.02)[i]
        mortar = unit(lp(hit("gun_blast_layer", thump_t, 0.50, 0.94 * pitch), 195, 2)) * decay(0.50, 0.130, 0.002)
        sub_slam = drop(0.44, 106 * pitch, 35 * pitch, 0.18) * curve(
            0.44, (0, 0), (0.005, 1.0), (0.080, 0.92), (0.20, 0.46), (0.33, 0.14), (0.44, 0)
        )
        low = unit(
            mix(
                0.52,
                (0.95 * low_boost, sg_low[: int(0.52 * SR)]),
                (1.00 * low_boost, along(mortar, sg_low)),
                (0.68, along(sub_slam, sg_low)),
            )
        )

        # 4) Dark gravelly gunpowder bloom & smoke tail.
        tail_t = (5.96, 49.16, 53.96)[i]
        hall_roar = unit(bp(hit("gun_cannon_tail", tail_t, dur, 1.02 * pitch), 90, 1300, 2)) * curve(
            dur, (0, 0), (0.03, 0.72), (0.12, 1.0), (0.34, 0.38), (0.52, 0.11), (dur, 0)
        )
        gravel_air = unit(bp(noise(rng, dur), 120, 820, 2)) * decay(dur, 0.140, 0.02)

        dry = mix(
            dur,
            (1.22, twin_crack),
            (1.14, sg_mid),
            (1.02, along(powder_roar, sg_mid), b2_delay * 0.5),
            (0.78, blast_wave, 0.002),
            (0.50, iron_kick),
            (1.16, low, 0.002),
            (0.78, small(low, 6, 175, 1150) * decay(0.52, 0.108), 0.002),
        )
        dry = lift(grit_sat(dry, 2.35, 0.14), 240, 1.10)
        dry *= 1.0 + 0.58 * np.exp(-T(dur) / 0.016)

        y = mix(dur, (1.0, dry), (0.56, twin_crack), (0.46, hall_roar), (0.18, gravel_air))
        return sat(y, 1.3) * out_fade(int(dur * SR), 0.25)

    # ---------------------------------------------------- 3. Telescope Anti-Materiel Rifle

    @api.effect("telescope-shot", -9.5, 3, 192, -4.3)
    def telescope_shot(i, rng):
        # Heavy anti-materiel brass piercing rifle: deafening supersonic whip-crack,
        # cannon-grade low kick, and natural dark gothic hall slapback tail (zero metallic bell ring!).
        dur = (1.22, 1.26, 1.21)[i]
        pitch = (1.00, 0.94, 1.04)[i]

        # 1) Deafening supersonic whip-crack & steel breech bolt recoil snap (0..26ms).
        whip_t = (5.41, 13.87, 22.34)[i]
        cap_t = (24.35, 41.85, 5.99)[i]
        cock_t = (46.55, 62.50, 46.55)[i]

        whip1 = unit(bp(hit("gun_blast_layer", whip_t, 0.10, 1.15 * pitch), 1700, 8800, 2)) * decay(0.10, 0.010, 0.00014)
        cap = unit(bp(hit("gun_powder_bark", cap_t, 0.09, 1.06 * pitch), 1350, 8200, 2)) * decay(0.09, 0.012, 0.00014)
        air_tear = unit(bp(noise(rng, 0.07), 2200, 8600, 2)) * decay(0.07, 0.007, 0.00014)
        breech_snap = unit(bp(hit("gun_revolver", cock_t, 0.05, 1.08 * pitch), 1200, 5600, 2)) * decay(0.05, 0.008, 0.00015)
        supersonic = sat(unit(mix(0.12, (1.18, whip1), (0.98, cap), (0.78, air_tear), (0.55, breech_snap), (0.68, whip1, 0.011))), 1.5)

        # 2) Piercing high-pressure muzzle bark + colossal cannon kick (30..2400 Hz).
        can_t = (49.16, 97.16, 5.96)[i]
        sg_t = (19.61, 11.05, 28.51)[i]
        thump_t = (8.59, 17.06, 0.08)[i]

        can_raw = hit("gun_cannon_tail", can_t, dur, 0.98 * pitch)
        can_low = unit(lp(can_raw, 220, 2)) * decay(dur, 0.28, 0.0015)
        sg_bark = unit(bp(hit("gun_shotgun", sg_t, 0.45, 1.04 * pitch), 200, 2800, 2)) * decay(0.45, 0.105, 0.001)
        mortar = unit(lp(hit("gun_blast_layer", thump_t, 0.65, 0.88 * pitch), 185, 2)) * decay(0.65, 0.165, 0.002)
        sub_kick = drop(0.68, 102 * pitch, 31 * pitch, 0.25) * curve(
            0.68, (0, 0), (0.005, 1.0), (0.10, 0.94), (0.25, 0.50), (0.45, 0.14), (0.68, 0)
        )
        low = unit(mix(0.72, (1.0, can_low[: int(0.72 * SR)]), (0.92, along(mortar, can_low)), (0.74, along(sub_kick, can_low))))

        # 3) Dark gothic stone-hall slapback & thunderous low rolling tail (100ms..1.25s).
        hall_boom = unit(bp(can_raw, 75, 1550, 2)) * curve(
            dur, (0, 0), (0.04, 0.62), (0.14, 1.0), (0.44, 0.68), (0.80, 0.28), (dur, 0)
        )
        slap_src = unit(bp(hit("gun_powder_bark", (17.41, 35.77, 53.26)[i], 0.22, 0.88 * pitch), 380, 2600, 2)) * decay(
            0.22, 0.048, 0.004
        )
        slap_air = unit(bp(noise(rng, 0.24), 350, 2200, 2)) * decay(0.24, 0.055, 0.006)
        slap_unit = unit(0.65 * slap_src + 0.55 * slap_air[: len(slap_src)])
        slaps = sum(
            mix(dur, (g, lp(slap_unit, f, 2), at))
            for g, f, at in (
                (0.88, 2400, 0.145),
                (0.64, 1650, 0.275),
                (0.44, 1100, 0.455),
                (0.26, 750, 0.680),
            )
        )

        dry = mix(
            dur,
            (1.48, supersonic),
            (1.10, sg_bark, 0.001),
            (1.14, low, 0.002),
            (0.85, small(low, 6, 170, 1200) * decay(0.72, 0.135), 0.002),
        )
        dry = lift(grit_sat(dry, 2.35, 0.14), 250, 1.45)
        dry *= 1.0 + 0.68 * np.exp(-T(dur) / 0.014)

        y = mix(dur, (1.0, dry), (0.82, supersonic), (0.78, hall_boom), (0.38, unit(slaps)))
        return sat(y, 1.3) * out_fade(int(dur * SR), 0.45)

    # --------------------------------------------------------- 4. Heavy Oiled-Iron Mechanics

    @api.effect("empty", -23.0)
    def empty(i, rng):
        # Cold cast-iron trigger sear break + dry oiled-steel hammer strike on empty iron cylinder.
        dur = 0.15
        sear = unit(bp(hit("bolt", 12.06, 0.06, 1.42), 1100, 7200, 2)) * decay(0.06, 0.007, 0.00018)
        hammer = unit(bp(hit("gun_revolver", 46.55, 0.09, 1.24), 1000, 7800, 2)) * decay(0.09, 0.014, 0.00018)
        pin = unit(bp(hit("bolt", 31.67, 0.06, 1.38), 1400, 7200, 2)) * decay(0.06, 0.009, 0.00018)
        frame = knock(175, 0.08)
        y = mix(
            dur,
            (0.95, sear),
            (0.48, click(rng, 2400, 0.035, 0.0022), 0.001),
            (1.00, hammer, 0.026),
            (0.75, pin, 0.028),
            (0.38, frame, 0.028),
        )
        return sat(y, 1.4) * out_fade(int(dur * SR), 0.035)

    @api.effect("weapon-switch", -22.8)
    def weapon_switch(i, rng):
        # Heavy leather coat draw + oiled steel clasp + solid iron weapon grip & hammer-check.
        dur = 0.38
        draw = leather(rng, 0.14)
        clasp = unit(bp(hit("bolt", 12.06, 0.11, 1.28), 750, 6200, 2)) * decay(0.11, 0.020, 0.00025)
        swing = unit(sweep(noise(rng, 0.20), curve(0.20, (0, 360), (0.10, 1150), (0.20, 520)), 0.9)) * curve(
            0.20, (0, 0), (0.10, 1.0), (0.20, 0)
        )
        cock = unit(bp(hit("gun_revolver", 62.50, 0.13, 0.98), 650, 6800, 2)) * decay(0.13, 0.032, 0.00025)
        grip = unit(bp(hit("bolt", 24.88, 0.12, 0.98), 400, 4600, 2)) * decay(0.12, 0.026, 0.00025)
        y = mix(
            dur,
            (0.42, draw),
            (0.55, clasp, 0.045),
            (0.38, knock(170, 0.10), 0.048),
            (0.32, swing, 0.095),
            (0.38, leather(rng, 0.11), 0.195),
            (0.85, cock, 0.235),
            (0.58, grip, 0.242),
            (0.48, knock(145, 0.12), 0.244),
        )
        return sat(y, 1.35) * out_fade(int(dur * SR), 0.045)

    @api.effect("reload", -21.5)
    def reload(i, rng):
        # Lamplighter heavy oiled-iron revolver reload: ZERO glass chimes, ZERO woody tocks!
        # Leather grip -> steel thumb-latch & cylinder swing open -> 6 cold brass shells seated -> steel ratchet spin -> heavy iron slam shut.
        dur = 1.12
        y = np.zeros(int(dur * SR))

        # 0.00s: Leather grip + 0.085s steel thumb-latch + 0.145s heavy iron cylinder swings open.
        latch = unit(bp(hit("bolt", 12.06, 0.09, 1.32), 850, 6800, 2)) * decay(0.09, 0.015, 0.0002)
        swing_open = unit(bp(hit("gun_revolver", 46.55, 0.16, 0.92), 550, 6800, 2)) * decay(0.16, 0.038, 0.00025)
        iron_open = unit(lp(hit("gun_iron_mech", 1.66, 0.15, 1.12), 950, 2)) * decay(0.15, 0.032, 0.0005)
        y += mix(
            dur,
            (0.24, leather(rng, 0.14)),
            (0.58, latch, 0.082),
            (0.75, swing_open, 0.142),
            (0.42, iron_open, 0.146),
            (0.45, knock(165, 0.10), 0.148),
        )

        # 0.29s..0.71s: Six cold heavy brass cartridges seated into oiled steel chambers (pure crisp steel-on-brass, zero melody).
        shell_times = (0.292, 0.375, 0.460, 0.544, 0.626, 0.708)
        pitches = (0.94, 1.03, 0.97, 1.06, 0.92, 1.02)
        bolt_src = (12.06, 31.67, 12.06, 31.67, 12.06, 31.67)
        for n, (at, p, bt) in enumerate(zip(shell_times, pitches, bolt_src)):
            seat = steel_shell_seat(rng, 0.085, p)
            snick = unit(bp(hit("bolt", bt, 0.055, 1.35 * p), 1100, 7200, 2)) * decay(0.055, 0.009, 0.0002)
            thud = knock(235 * p, 0.055)
            g = 0.46 + 0.04 * (n % 3)
            y += mix(dur, (g, seat, at), (0.38, snick, at + 0.003), (0.22, thud, at + 0.004))

        # 0.795s..0.89s: Crisp oiled-steel cylinder ratchet spin (5 metallic steel pawl ticks).
        for k, dt in enumerate((0.0, 0.022, 0.043, 0.065, 0.087)):
            pawl = unit(bp(hit("gun_revolver", 62.50, 0.032, 1.55 + 0.05 * k), 1600, 8200, 2)) * decay(0.032, 0.0045, 0.00018)
            y += mix(dur, (0.42, pawl, 0.795 + dt))

        # 0.945s: Heavy cast-iron cylinder slammed shut & locked into frame.
        shut_rack = unit(bp(hit("gun_revolver", 62.50, 0.16, 0.94), 500, 6800, 2)) * decay(0.16, 0.036, 0.0002)
        shut_slam = unit(lp(hit("gun_iron_mech", 10.95, 0.17, 1.02), 1150, 2)) * decay(0.17, 0.040, 0.0004)
        shut_lock = unit(bp(hit("bolt", 31.67, 0.13, 1.12), 750, 6800, 2)) * decay(0.13, 0.024, 0.0002)
        y += mix(
            dur,
            (1.00, shut_rack, 0.945),
            (0.75, shut_slam, 0.948),
            (0.78, shut_lock, 0.954),
            (0.62, knock(135, 0.14), 0.950),
            (0.38, click(rng, 2100, 0.045, 0.0028), 0.970),
        )
        return sat(y, 1.38) * out_fade(int(dur * SR), 0.05)

    @api.effect("crescent-reload", -21.5)
    def crescent_reload(i, rng):
        # Heavy break-action twin-barrel shotgun reload: steel top-lever -> heavy barrels break open -> 2 chunky shells seated -> brutal iron slam shut.
        dur = 1.30
        latch = unit(bp(hit("bolt", 12.06, 0.12, 1.24), 750, 6400, 2)) * decay(0.12, 0.022, 0.0002)
        hinge = unit(bp(hit("gun_revolver", 46.55, 0.20, 0.84), 400, 5800, 2)) * decay(0.20, 0.050, 0.0003)
        hinge_slam = unit(lp(hit("gun_iron_mech", 1.66, 0.22, 0.90), 850, 2)) * decay(0.22, 0.052, 0.0005)
        hinge_bolt = unit(bp(hit("bolt", 24.88, 0.22, 0.80), 320, 4200, 2)) * decay(0.22, 0.052, 0.0004)

        y = mix(
            dur,
            (0.22, leather(rng, 0.14)),
            (0.58, latch, 0.068),
            (0.76, hinge, 0.168),
            (0.58, hinge_slam, 0.172),
            (0.55, hinge_bolt, 0.174),
            (0.55, knock(135, 0.14), 0.172),
            (0.22, oiled_rail(rng, 0.11, 800, 1800), 0.245),
        )

        # Two heavy gauge brass-rimmed shells pushed home into twin steel breeches.
        for at, p, bt in ((0.50, 0.92, 12.06), (0.75, 1.02, 31.67)):
            snick = unit(bp(hit("bolt", bt, 0.08, 1.18 * p), 850, 6400, 2)) * decay(0.08, 0.015, 0.0002)
            seat = mix(0.15, (0.85, steel_shell_seat(rng, 0.12, p)), (0.72, snick), (0.55, knock(210 * p, 0.09)))
            y += mix(dur, (0.24, oiled_rail(rng, 0.095, 1000, 2200), at - 0.082), (0.78, unit(seat), at))

        # Heavy twin steel barrels slammed violently shut & locked.
        shut_slam = unit(lp(hit("gun_iron_mech", 10.95, 0.20, 0.88), 1150, 2)) * decay(0.20, 0.050, 0.0004)
        shut_rack = unit(bp(hit("gun_revolver", 62.50, 0.17, 0.86), 450, 6600, 2)) * decay(0.17, 0.040, 0.0002)
        shut_bolt = unit(bp(hit("bolt", 31.67, 0.16, 0.90), 550, 6000, 2)) * decay(0.16, 0.034, 0.0003)
        y += mix(
            dur,
            (0.20, oiled_rail(rng, 0.095, 1550, 700), 1.025),
            (0.92, shut_slam, 1.115),
            (0.95, shut_rack, 1.118),
            (0.80, shut_bolt, 1.122),
            (0.80, knock(120, 0.16), 1.118),
            (0.45, click(rng, 1900, 0.05, 0.003), 1.140),
        )
        return sat(y, 1.4) * out_fade(int(dur * SR), 0.05)

    @api.effect("telescope-reload", -21.5)
    def telescope_reload(i, rng):
        # Massive anti-materiel brass breech bolt-action reload:
        # heavy steel bolt lifted -> racked back -> giant brass shell seated -> bolt rammed home -> iron lug locked.
        dur = 1.28
        up = unit(bp(hit("bolt", 12.06, 0.13, 1.12), 700, 6200, 2)) * decay(0.13, 0.025, 0.0002)
        up_rack = unit(bp(hit("gun_revolver", 46.55, 0.10, 1.16), 950, 6800, 2)) * decay(0.10, 0.018, 0.0002)
        back_rack = unit(bp(hit("gun_revolver", 46.55, 0.19, 0.86), 450, 6400, 2)) * decay(0.19, 0.044, 0.00025)
        back_bolt = unit(bp(hit("bolt", 24.88, 0.19, 0.92), 420, 5000, 2)) * decay(0.19, 0.044, 0.0003)
        seat_bolt = unit(bp(hit("bolt", 31.67, 0.10, 1.06), 750, 6000, 2)) * decay(0.10, 0.020, 0.0002)
        seat = unit(mix(0.16, (0.88, steel_shell_seat(rng, 0.13, 0.86)), (0.75, seat_bolt), (0.60, knock(185, 0.10))))
        home_slam = unit(lp(hit("gun_iron_mech", 20.24, 0.21, 0.92), 1100, 2)) * decay(0.21, 0.050, 0.0004)
        home_bolt = unit(bp(hit("bolt", 40.95, 0.20, 0.84), 400, 5400, 2)) * decay(0.20, 0.046, 0.0003)
        lock_rack = unit(bp(hit("gun_revolver", 62.50, 0.15, 1.00), 600, 6800, 2)) * decay(0.15, 0.030, 0.0002)
        lock_bolt = unit(bp(hit("bolt", 31.67, 0.14, 1.16), 750, 6400, 2)) * decay(0.14, 0.024, 0.0002)

        y = mix(
            dur,
            (0.20, leather(rng, 0.13)),
            (0.60, up, 0.068),
            (0.48, up_rack, 0.072),
            (0.32, oiled_rail(rng, 0.13, 850, 2250), 0.175),
            (0.84, back_rack, 0.305),
            (0.65, back_bolt, 0.310),
            (0.52, knock(150, 0.12), 0.310),
            (0.22, oiled_rail(rng, 0.13, 1450, 2650), 0.485),
            (0.80, seat, 0.620),
            (0.32, oiled_rail(rng, 0.14, 2200, 920), 0.785),
            (0.88, home_slam, 0.925),
            (0.84, home_bolt, 0.928),
            (0.75, knock(128, 0.16), 0.928),
            (0.88, lock_rack, 1.095),
            (0.75, lock_bolt, 1.100),
            (0.42, click(rng, 1850, 0.05, 0.0028), 1.116),
        )
        return sat(y, 1.4) * out_fade(int(dur * SR), 0.05)


def _load_build_effects():
    here = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(here, "build-effects.py")
    spec = importlib.util.spec_from_file_location("build_effects", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _owns(name):
    return any(name == p or name.startswith(p + "-") for p in OWN_PREFIXES)


if __name__ == "__main__":
    api = _load_build_effects()
    register(api)
    names = [n for n in api.EFFECTS if _owns(n)]
    os.makedirs(api.OUT, exist_ok=True)
    if "--check" not in sys.argv:
        for name in names:
            api.write(name)
    text, bad = api.table(names)
    # Enforce stricter revolver e90 <= 200ms in addition to build-effects.py limits.
    for name in names:
        if name.startswith("shot-"):
            m = api.measure(name)
            if m["e90"] > 200 and name not in bad:
                bad.append(f"{name}(e90={m['e90']:.0f}ms>200ms)")
    print(text)
    print("outside the limits:", ", ".join(bad) or "none")
    sys.exit(1 if bad else 0)
