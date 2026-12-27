# The Shuttered House: blueprint

Level 9 (expanded ×4 grand finale). Down through a boarding house without windows, to the bed that breathes for it.

![Plan of the house, storey by storey, seen from above](page/shuttered-plan.svg)

Gold is the way and what opens for him, amber what he shoots, red where soot comes down, pale blue who comes up where. Coordinates are in [`shuttered-plan.ts`](../../../src/levels/places/shuttered-plan.ts), level beats in [`shuttered.ts`](../../../src/levels/places/shuttered.ts), level rules in [`shuttered-rules.ts`](../../../src/levels/places/shuttered-rules.ts), breath timing in [`breath.ts`](../../../src/levels/breath.ts), boss scenes in [`meets/shuttered.ts`](../../../src/levels/meets/shuttered.ts), and the boss in [`sleeper.ts`](../../../src/levels/foes/sleeper.ts) and [`sleeper-under.ts`](../../../src/levels/foes/sleeper-under.ts).

## Scale (×4 expansion)

| Metric | ×1 original | ×4 grand finale |
|---|---|---|
| Path length (`LONG`) | 275 m | **1,086.0 m** (3.95×) |
| Total descent | 26.2 m | **48.0 m** (`Y.top = 0` → `Y.cistern = -48.0`) |
| Elevations | 6 levels | **11 elevations** (including catwalk, chapel, foundry, linen, well) |
| Central shaft | 22 × 22 m (3.5 m cuts) | **32 × 32 m** (5.0 m cuts, `z = 20..52`, roof `+8.0`) |
| Parts / beats | 6 parts / 14 beats | **6 parts / 24 beats** |
| Night Terrors | 2 | **All 20** |
| Gifts | 1 heart, 1 star (+ catwalk star) | **12 gifts** (6 hearts, 6 stars) |
| Target pilot window | 165–300 s | **300–1,100 s** (`most: 1800`) |

## The idea

- **The goal is seen early and reached late.** From the top gallery railing at `[0, Y.top + 1.7, SOUTH - 0.5]` (`z = 19.5`, metre 65) the sightline down the octagonal shaft hits the Kept Bed 42 m below. He stands before it at metre 1,042.6.
- **The house breathes, every 8 seconds.** Four in, one held, three out. The breath is shown as scenery, moves the iron screens, brings down soot and dark, pulls foes into the foundry flues, and finally feeds the boss fight.
- **Everything faces inward.** One 32 × 32 m octagonal shaft runs through every storey (`SOUTH = 20`, `NORTH = 52`). Every gallery opens onto it, ramps run along its flanks, and the street is never seen.
- **Bone below, ink above.** Floors and walls are pale stone and limewash below Prussian ink above; moonlight drops straight down the shaft so the floor stays readable in the dark.
- **Three colours mean something.** Ember is danger, amber is a target, gold is his own way. Nothing else wears them.

## The breath

| Second | | What it does |
|---|---|---|
| 0 to 4 | Inhale | Dust and cloth draw toward the shaft, screens glide over, open flues pull |
| 4 to 5 | Held | Nothing moves, nothing sounds |
| 4.75 | Warning | Strips of floor glow ember where soot will come down |
| 5 | Warning | The flames lean over |
| 5 to 8 | Exhale | Screens glide back |
| 5.85 | | Soot for 1.1 s; lamps go out for 1.6 s in the Curtain Ward, Sunken Wax Chapel, and on the lift (Part 4 blackout begins when boarding the lift) |

It runs on the dream's own clock, so Lucid Sight slows it as well.

## Elevations (`Y`)

| Key | Height (m) | Area |
|---|---|---|
| `top` | 0.0 | Bricked Vestibule, East Parlour, Portrait Rotunda, West Shutter Cloister |
| `paper` | −6.5 | NW Optician's Parlour, North Wallpaper Gallery, Dressmaker's Workroom, NE Banquet Pantry |
| `catwalk` | −11.0 | Matron's Catwalk above the Curtain Ward (holds a tucked star) |
| `ward` | −13.5 | East Specimen Conservatory, Grand Curtain Ward, West Rocking Nursery |
| `flue` | −21.5 | Broken North Ash Rim (3 gaps of 3.6 m) |
| `chapel` | −25.5 | Sunken Wax Chapel Nave |
| `foundry` | −28.5 | Great Flue Foundry (6 roaring brick flues along `x = 42`) |
| `linen` | −32.0 | Quiet Linen Vault & 3.6 m Glass Oculus Bay |
| `well` | −34.0 | Sunken Dry Well Courtyard & Lift Waiting Landing |
| `court` | −42.0 | Great Courtyard, 6 curbs, 6 dampers, grate |
| `cistern` | −48.0 | Flooded Sub-Cistern (36 × 36 m, 7.0 m high) |

## The way (6 parts, 24 beats)

| Part | Metre | Height | Beat | What it asks of him | Over when |
|---|---|---|---|---|---|
| 0: The Bricked Vestibule | 0.0 | 0.0 | `first-breath` | See the shaft and the bed below | metre 65.0 (`rail`) |
| | 65.0 | 0.0 | `upside-down` | Two warders and a hanging eyewall at the railing | all down |
| | 85.2 | 0.0 | `knock-inside` | Latchjaws and clackers ambush the rotunda crossing | all down |
| | 123.6 | 0.0 | `cloak-gallery` | Locket, warders, and latchjaw guard `gate-1` | all down (removes `gate-1`) |
| 1: The Wallpaper Gallery | 195.5 → 203.5 | −6.5 | `peeling-parlour` | Phoropters and eyewalls across 3 angled brick piers | all down |
| | 279.7 | −6.5 | `sliding-screens` | Shoot 3 transom weights behind 3 gliding iron screens | flag `transoms-latched` |
| | 309.7 | −6.5 | `velvet-hem` | Crones, stitcher, and locket in the Dressmaker's Workroom | all down |
| | 367.7 | −6.5 | `cold-banquet` | Cloches, earhorns, and clacker bar `fire-gate` | all down (removes `fire-gate`) |
| 2: The Curtain Ward | 428.1 → 432.1 | −13.5 | `glass-preserves` | Formalin jars, warders, and phoropter in the conservatory | all down |
| | 494.1 | −13.5 | `lamp-out` | Cross 4 soot strips between 6 glass-bell hoods during dark exhales | metre 508.6 (`unlatched`) |
| | 508.6 | −13.5 | `unlatched-ward` | Warders, tucked, clackers, and phoropter among 8 cots | all down |
| | 536.6 | −13.5 | `hush-nursery` | Rockers, swaddlers, and crone guard `gate-3` | all down (removes `gate-3`) |
| 3: The Flue Foundry | 615.0 → 621.8 | −21.5 | `ash-ledge` | Leap 3 gaps of 3.6 m past disguised sootlings and eyewalls | metre 655.8 (`over`) |
| | 676.8 | −25.5 | `melted-nave` | Tallow figures, confessors, and a mourner in the Wax Chapel | all down |
| | 805.8 | −28.5 | `great-flues` | Open 6 brick flues on `x = 42` to pull in foes | flag `flues-fed-4` |
| | 843.6 | −28.5 | `foundry-gauntlet` | Mixed gauntlet guarding `gate-4` | all down (removes `gate-4`) |
| 4: The Shaft Lift | 893.7 | −32.0 | `oculus-quiet` | Folded linen and the 3.6 m glass oculus over the bed | metre 945.2 (`well`) |
| | 945.2 | −34.0 | `dry-well-court` | Wellwalkers, rocker, cloches, tallow, and locket | all down |
| | 998.2 | −34.0 | `twenty-doors-choir` | Mourner, confessor, phoropter, and stitcher before the lift | all down |
| | 1,019.2 | −34.0 → −42.0 | `shaft-descent` | Hold the 12 × 12 m lift for 28 s against 8 staggered Night Terrors (`most: 6`; landing deals 35 shockwave damage to remaining lift foes) | flag `lift-down` |
| | 1,040.0 | −42.0 | `mourning-threshold` | Cut 6 layers of mourning cloth and the iron bar past 4 staggered wardens (`most: 4`) | flag `seal-cut` (removes `curtain`) |
| 5: The Kept Bed | 1,042.6 | −42.0 | `kept-bed` | Boss Form 1 with 6 curbs and 6 wall dampers | flag `BROKEN` |
| | — | −42.0 → −48.0 | `grate-collapse` | Descend the spillway chute into the Sub-Cistern | metre 1,072.0 (`under`) |
| | 1,072.0 | −48.0 | `what-slept-under` | Boss Form 2 among 6 angled brick piers | boss fallen |

## All 20 Night Terrors

| # | Night Terror | Appears in beats |
|---|---|---|
| 1 | `warder` | `upside-down`, `cloak-gallery`, `sliding-screens`, `glass-preserves`, `lamp-out`, `unlatched-ward`, `great-flues`, `shaft-descent`, `mourning-threshold` |
| 2 | `eyewall` | `upside-down`, `peeling-parlour`, `sliding-screens`, `ash-ledge`, `shaft-descent`, `mourning-threshold` |
| 3 | `latchjaw` | `knock-inside`, `cloak-gallery`, `great-flues`, `mourning-threshold` |
| 4 | `clacker` | `knock-inside`, `cold-banquet`, `unlatched-ward`, `shaft-descent` |
| 5 | `locket` | `cloak-gallery`, `velvet-hem`, `dry-well-court` |
| 6 | `phoropter` | `peeling-parlour`, `glass-preserves`, `unlatched-ward`, `twenty-doors-choir` |
| 7 | `stitcher` | `sliding-screens`, `velvet-hem`, `twenty-doors-choir`, `shaft-descent` |
| 8 | `crone` | `velvet-hem`, `hush-nursery`, `shaft-descent` |
| 9 | `cloche` | `cold-banquet`, `dry-well-court` |
| 10 | `earhorn` | `cold-banquet`, `foundry-gauntlet` |
| 11 | `formalin` | `glass-preserves`, `foundry-gauntlet` |
| 12 | `tucked` | `lamp-out`, `unlatched-ward`, `shaft-descent` |
| 13 | `rocker` | `hush-nursery`, `dry-well-court` |
| 14 | `swaddler` | `hush-nursery`, `foundry-gauntlet` |
| 15 | `sootling` | `ash-ledge`, `great-flues`, `foundry-gauntlet` |
| 16 | `tallow` | `melted-nave`, `dry-well-court` |
| 17 | `confessor` | `melted-nave`, `twenty-doors-choir` |
| 18 | `mourner` | `melted-nave`, `twenty-doors-choir`, `shaft-descent` |
| 19 | `wheezer` | `great-flues`, `foundry-gauntlet`, `shaft-descent` |
| 20 | `wellwalker` | `dry-well-court`, `mourning-threshold` |

## Measures

| | |
|---|---|
| Shaft | 32 × 32 m (`half = 16`, `z = 20..52`), corners cut by 5.0 m, roof at `+8.0` |
| Shutters (`KEPT`) | 10 iron leaves × 2.6 m wide per side × 4 sides × 5 floors (200 leaves) |
| Ways | Ramps from `z = 26..48` (`out = 24`), gallery ceilings 4.6 m clear, North Ash Rim 5.6 m deep |
| Leaps | Three 3.6 m gaps (`-9.8..-6.2`, `-1.8..1.8`, `6.2..9.8`), plus the leap up to Matron's Catwalk (`Y.catwalk = -11.0`) |
| Screens & weights | 3 gliding iron screens (`2.0 m` wide, `2.0 m` high, `glide = 2.0 m`) at `z = 63.0`; 3 transom weights at `z = 65.8` |
| Soot | 9 strips (4 Curtain Ward, 3 Ash Rim, 2 outer Courtyard phase-2); 1.1 s warning; escalated ward damage **16** to hero (0 beside any of 6 glass-bell hoods) |
| Flues | 6 roaring brick flues along `x = FOUNDRY_X (42)` (`z = 21..46` step 5); escalated bite damage **52** (`FLUE.damage`) |
| Lift | 12 × 12 m (`half = 6`, `z = 26`), **28 s** descent from `Y.well (-34.0)` to `Y.court (-42.0)` against 8 staggered Night Terrors (`most: 6`); landing triggers a **35**-damage shockwave on remaining lift foes; Part 4 blackout begins when boarding the lift |
| Seal | 6 layers of mourning cloth + iron bar at `SEAL = (0, -40.45, 33.4)`, guarded by 4 staggered wardens (`most: 4`) |
| Courtyard | 32 × 32 m (`x = -16..16`, `z = 20..52`); 6 cylindrical stone curbs (`1.15 m` high); 6 dampers (`z = 36, 42, 48`, ±15.7), escalated boss damage **130** (`FLUE.boss`) |
| Cistern | 36 × 36 m (`x = -18..18`, `z = 58..94`), `7.0 m` high; 6 angled brick piers at `(±9, 68/76/84)` |
| Props & gifts | 18 angled brick piers, 10 linen carts (`1.10 m`), 8 ward cots (`0.62 m`), 6 glass-bell hoods, **14 iron gallery columns** (`Y.top` row at `x = [-12, -6, 6, 12]` leaves `x = 0` open for the top-railing reveal); **12 gifts** (6 hearts, 6 stars, including pre-lift Waiting Landing heart at `(0, -34, 18)` and Courtyard Entry Apron heart at `(-4.5, -42, 32.8)`) |
| Scaling | Tiered non-boss durability `TIER_GUARD = [1, 1, 0.87, 0.82, 0.82, 0.85]` |
| Boss scenes | `meeting.hero = (0, -42.0, 32.9)` (`BED.z - 7.6`); `second.hero = (0, -48.0, 62.7)` (`CISTERN.z0 + 4.7`); `BEHIND.z = 60.05` (`second.hero.z - 2.65`); `KEPT` / `SLEPT` timestamps unchanged to match the cut audio score |

## The boss (escalated ×4 stats)

Per the ×4 finale contract (~50% escalation over ×1 stats of 1,100 / 1,050 HP):

- **The Kept Bed** (`sleeper`, Form 1, at `BED = (0, -42.0, 40.5)`): **1,650 HP** (+50%), 3 brass latches holding the straps. Each courtyard damper takes **130** (`FLUE.boss`) once.
- **What Slept Under** (`sleeper`, Form 2, at `UNDER = (0, -48.0, 78.0)`): **1,550 HP** (+48%), 2 porcelain shoulders, quick across the 6 angled brick piers of the 36 × 36 m flooded sub-cistern.
- Attack shapes (`stomp`, `gasp`, `slats` in Form 1; `pounce`, `scissor`, `lullaby` in Form 2) retain their existing timings and dodges from `sleeper.ts` and `sleeper-under.ts`.

## Measured by the machine that plays

| Pilot | Whole level | Parts (0–5) | Retries | Falls | Health lost | Felled |
|---|---|---|---|---|---|---|
| fair, seed 1 | **893 s** | `95 119 131 197 161 190` | 4 | 0 | 879 | 122 |
| fair, seed 2 | **843 s** | `95 123 128 169 166 161` | 5 | 0 | 1,168 | 141 |
| good, seed 3 | **763 s** | `95 119 100 156 152 141` | 1 | 0 | 376 | 107 |

Measured via `LEVEL=shuttered,opera node node_modules/vitest/vitest.mjs run src/levels/levels.test.ts` (all 7 tests passed, 0 stuck, 0 falls; `opera` finished in 395 / 407 / 352 s).

## Verification status

- Geometry, plan, rules, boss escalation, and boss-scene parameterization are integrated and verified for ×4 coordinates (`shuttered-plan.ts`, `shuttered.ts`, `shuttered-rules.ts`, `sleeper.ts`, `sleeper-under.ts`, `meets/shuttered.ts`, `scripts/levels/meets/*`).
- `src/levels/places/shuttered.test.ts`: 8/8 passed.
- `src/levels/levels.test.ts` (`LEVEL=shuttered,opera`): 7/7 passed (`shuttered` window 300–1,100 s, `most: 1800`, timeout `120_000` ms).
- Still mesh: **135,228 triangles, 419 lights** (verified via `TELL=1 shuttered-count.test.ts`).
- `levels.test.ts` keeps strict 165–300 s checks on levels 1–7, compares `opera` against earlier levels 1–7 (excluding `shuttered`), and asserts `shuttered` exceeds 1,000 m with all 20 Night Terrors.
