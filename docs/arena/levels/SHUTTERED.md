# The Shuttered House: blueprint

Level 9. Down through a boarding house without windows, to the bed that breathes for it.

![Plan of the house, storey by storey, seen from above](page/shuttered-plan.svg)

Gold is the way and what opens for him, amber what he shoots, red where soot comes down, pale blue who comes up where. The coordinates are in [`shuttered-plan.ts`](../../../src/levels/places/shuttered-plan.ts), and the plan above was drawn from them. What the house does is in [`shuttered-rules.ts`](../../../src/levels/places/shuttered-rules.ts), its breath in [`breath.ts`](../../../src/levels/breath.ts), and the boss in [`sleeper.ts`](../../../src/levels/foes/sleeper.ts) and [`sleeper-under.ts`](../../../src/levels/foes/sleeper-under.ts).

## The idea

- **The goal is seen early and reached late.** From the railing at metre 18 he looks down on a bed 22 m below. He stands before it at metre 250, having gone round the shaft twice.
- **The house breathes, every 8 seconds.** Four in, one held, three out. The breath is shown as scenery, then moves his cover, then hurts, then is his weapon, and at last the boss breathes with it.
- **Everything faces inward.** One square shaft with cut corners runs through all six storeys. Every gallery opens on to it, every ramp runs along it, and the street is never seen.
- **Bone below, ink above.** Floors and walls are pale stone and limewash up to 2.5 m. Above that everything drops into Prussian ink. In the dark the moon still falls straight down the shaft, so the floor can always be read.
- **Three colours mean something.** Ember is danger, amber is a target, gold is his own way. Nothing else wears them.

## The breath

| Second | | What it does |
|---|---|---|
| 0 to 4 | Inhale | Dust and cloth are drawn to the shaft, screens glide over, open flues pull |
| 4 to 5 | Held | Nothing moves, nothing sounds |
| 4.75 | Warning | Strips of floor glow ember where soot will come down |
| 5 | Warning | The flames lean over |
| 5 to 8 | Exhale | Screens glide back |
| 5.85 | | Soot for 1.1 s; the lamps are out for 1.4 s in the ward and on the lift |

It runs on the dream's own clock, so Lucid Sight slows it as well.

## The way

| | Metre | Height | Beat | What it asks of him | Over when |
|---|---|---|---|---|---|
| 1 | 0 | 0 | `first-breath` | Nothing: see the shaft, and the bed in it | metre 18 |
| | 18 | 0 | `upside-down` | Learn the amber vial on one nurse | all down |
| 2 | 54 | −4.2 | `peeling` | Learn the peephole; two piers at 45° for the Mirror | all down |
| | 62 | −4.2 | `sliding-screens` | Shoot two weights past iron screens that glide | both weights and all enemies down |
| 3 | 106 | −9.6 | `lamp-out` | Stand by a lamp under glass when it breathes out | metre 119 |
| | 119 | −9.6 | `unlatched` | Fight on through the dark | all down |
| 4 | 156 | −15.4 | `ash-ledge` | Leap two gaps between two gusts | metre 174 |
| | 179 | −15.4 | `inhale-trap` | Open flues, and let them take the nurses | two bites and all down |
| 5 | 201 | −15.4 | `oculus-quiet` | Nothing: folded linen, and glass in the floor | metre 231 |
| | 235 | −15.4 → −22 | `shaft-descent` | Hold a platform of 9 by 9 m for 18 s | the lift has landed |
| | 245 | −22 | `threshold` | Shoot down three layers of cloth, then the bar | all shot, all down |
| 6 | 250 | −22 | `kept-bed` | The boss, first bar | its bar is empty |
| | 263 | −22 → −26.2 | `grate-collapse` | Follow it down the spillway: a heart and a star | metre 267 |
| | 267 | −26.2 | `what-slept-under` | The boss, second bar | it has fallen |

A star lies on the matron's catwalk, 2 m above the ward. The leap up to it is the only one that is not on the way.

## Measures

| | |
|---|---|
| Shaft | 22 by 22 m, corners cut by 3.5 m, open from +7 to −22 |
| Ways | Ramps 4.5 m wide and 15 m long, galleries 8 to 8.5 m deep, the broken rim 3.4 m |
| Leaps | Two gaps of 3.6 m, and the one up to the catwalk |
| Screens | 1.6 m wide, 1.95 m high, 3.2 m from end to end |
| Soot | 1.1 s of warning, 11 to him and a push of 5 m/s to the railing, 32 to them. None within 1.7 m of a lamp under glass |
| Flues | Open for two breaths, reach 11 m, pull them at 4.8 m/s and him at 1.8, 44 at the grate, once a breath |
| Dark | Nurses are a quarter faster in it |
| Courtyard | 22 by 22 m; four stone curbs 1.15 m high; four dampers, one use each, 110 to the bed and 2.2 s of daze |
| Cistern | 24 by 24 m, 6.6 m high, four brick piers at 45° |

## The boss

**The Kept Bed**, 4.8 m, 1100 points. Its body feels 0.4 of a shot. Three brass latches of 220 hold the straps: each that breaks dazes it for 1.6 s, narrows its pull by 14° to each side and widens the gap before its heart.

| Attack | Metres | Warning | What it does | Answer |
|---|---|---|---|---|
| `stomp` | 0 to 6.5 | 0.95 s | A post comes down: 18, then a ring along the floor: 14 | Step out, then dodge the ring |
| `gasp` | 3 to 15 | 1.15 s, bites at 3.2 | Only on the inhale: draws him in at 3 m/s, 20 before its bars | Behind a curb, or beside the cone |
| `slats` | 5.5 to 20 | 1.05 s | Four bars side by side, 1.8 m apart, 15 each | One step aside |

**What Slept Under**, 2.7 m, 1050 points. Its body feels 0.45. Two porcelain shoulders of 200: once one is gone, it slides after each leap and lies open for 2 s.

| Attack | Metres | Warning | What it does | Answer |
|---|---|---|---|---|
| `pounce` | 3 to 18 | 0.85 s of guttering, then 1.4 s of dark, then 0.75 s of crouching | Leaps 7.5 m: 19 | Follow the amber streak, dodge aside |
| `scissor` | 0 to 5.5 | 0.8 s, and 0.75 s again | Both arms close: 16, then one is thrust out: 15 | Back, then aside |
| `lullaby` | 4 to 22, from half its bar | 1.25 s | 16, and his cards are bound for 3 s | Behind a pier, or hit the lantern: 1.5 times, and it stops |

## Measured by the machine that plays

| Pilot | Whole level | Parts | Boss | Health lost |
|---|---|---|---|---|
| fair, seed 1 | 218 s | 11 31 32 36 40 68 | 61 s | 54 |
| fair, seed 2 | 194 s | 11 23 30 24 38 68 | 61 s | 0 |
| good, seed 3 | 191 s | 11 26 27 31 34 62 | 55 s | 54 |

No part had to be begun again. Every level has to lie between 165 and 300 s.

## Where this differs from the brief

| Brief | Here | Why |
|---|---|---|
| 232 m, bed fought at metre 208 | 275 m, metre 250 | Two full rounds of a shaft this wide are longer. The seconds still fit |
| Bed seen at metre 12 | Metre 18, at the railing | Before that the gallery's own floor hides it |
| Octagon | Square with cut corners | Ramps stay straight, and foes can follow on them |
| Glass floor straight above the bed | A bay beside the lift, with the bed diagonally below | The lift needs the space over the middle |
| Bed in the middle of the shaft | 4 m behind it | The lift lands in front of it |
| `peeling` and `sliding-screens` over with their target | Also when all enemies are down | Otherwise the gate opened after 3 s and the lesson was skipped |
| `upside-down` nurse and wall numbers | As in the code already | Both kinds serve other levels too |
| `shaft-descent` over after 18 s | Over when the lift has landed, 18 s after he steps on | Nobody is left behind on the landing |

## Open

- **Two enemies of its own.** Every other level brings two kinds that live nowhere else. This one brings none: the brief uses `warder` and `eyewall`, which are terrors of the night. `levels.test.ts` would need an exception.
- **Music.** There are no `shuttered_calm`, `_fight` and `_boss` loops yet.
- **The meeting scene** of 15.2 s, with the shutters that slam floor by floor, is not built.
- **Pictures of the Kept Bed.** The painter refused after the views of the second form. Until they exist, its sizes come from the brief alone.

## As built, 2026-12-26

The code is not in the project yet: it lies beside this page as `shuttered-house.patch`. Another boss of this name (`sleeper*.ts`) lies in `scripts/levels/creatures`; ours has files of its own (`shuttered-sleeper*.ts`), so the patch goes in beside it.

- **House:** 114,612 triangles, 494 lights. The brief's 260-270 thousand are not needed for anything that is in it.
- **Added to the plan while building:** four cots in the ward (0.62 high, they stand in the way) and thin posts for the lamps under glass.
- **Boss:** 15,960 triangles for both forms, of 16,000. Frame, body and limbs follow the other session's model; the head in its pillow case, all movements and the rules are ours. Sheet, sleeper, back, head and hands are sculpted as one skin each and then thinned out (`lighten.ts`).
- **Where it is hit:** the shoulders of the second form at 0.43 to the side, 2.08 up and 0.49 ahead, where their buckles are drawn. Its back sinks with the lantern as it crouches.
- **Changed after the terrors of the night were reworked:** the first pier of the wallpaper gallery stands 0.5 m further from the way, because the camera looked out of it once.
- **Sizes:** `views/nightmare-sleeper-under/parts.json` is measured on two pictures. `views/nightmare-sleeper/parts.json` comes from the brief alone, as nothing could be painted.
- **Left out:** the scene in which one meets it, music of its own (it borrows the clock tower's), wallpaper that swells, transoms that click shut, and two kinds of nightmare of its own.
