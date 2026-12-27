# Stairwell: progress (27 Dec, stopped shortly after 03:40 for the limit)

**Joined and safe**: `src/levels/places/stairwell.ts` with `-plan`, `-way`, `-behind-plan`, `-under-plan`, `-gates`, `-beat`, `-rules`, `-behind-rules`, `-under-rules`, `-pilot`. `tsc` has nothing about them, the page opens and plays the level grey. In `scripts/levels/places/` only one import in `stairwell-ways.ts` was changed (`S`, `way` now come from `stairwell-way`).

## Done
- Plan, blueprint. Rules of all 14 parts: 672 m, 11 kinds; every beat of the plan is in, none was dropped.
- Headroom under the dial looked at grey (parts 10 and 11, counted from 0): roomy, nothing needs to go lower. The lift door is clear of the stair, so there is no arch any more.
- The Sandglass alone now stands behind a clock lost in the sand, which races while its sand runs (`stays`, `raises: false`).
- Harder: more in each fight and second waves, `CLOSER` in `stairwell-rules.ts` (whoever comes later comes out 5 m from him), `HARDENS` (a guard of 0.8 down to 0.65, never on Sandglasses or in the beat `rises`, because a guard keeps somebody from being called again).

## Half done
- **`levels.test` does not pass yet.** Its first three tests do. In the last run of the pilots (`fair`): seed 1 needed 1 retry and then got **stuck** in part 11, seed 3 needed 1 and won in 653 s; seeds 2 and `good` 3 were not played again after the last change (before it: both won with 0 retries, and seed 2 needs at least 1).
- The stuck place: beat `unhook`, he at (-4.9, -41, -10.3), the last Winder at (-13.5, -41, -8.9) before the lift, the skirt of the quick stair between them. Along the way they are at opposite ends of the ring. Next step: a rule in `pilotUnder` that goes round by way of the ring, or that sector of the wheel closed off.
- `stairwell.test.ts`: 11 tests, 9 passed in the last run. The other two were mended since and not run again (the sand, the long hand).

## Next, in this order
1. The stuck place, then both tests until they pass.
2. The picture: **nothing of the new stretches is drawn**, and the torn stair, the lift door and the flights are still drawn as in the old level. New files beside the old ones: `scripts/levels/places/stairwell-{chimes,foundry,glasses,loft,ledge,under,escapement}.ts`, joined in one edit. Light needs wider bounds (x -24 to 62, z -50 to 26, y -43 to 15.5) with storeys of some 1.6 m. The texts in `stairwell-concepts.json` are the brief.
3. Films from every new part, two rounds. The Sandglass has to be looked at there as well.
4. Beats and rules 1 to 10 one by one, `stairwell.md`, and the plan as built (guard 0.65, the lift door at heading -120, a wider balcony in the wind).

Tools for measuring, in the scratch folder `C:/Users/Medo/AppData/Local/Temp/claude/s/336026679574/scratchpad/play`: `node bundle.mjs`, then `min.mjs fair 1,2` (health lost by part), `one.mjs <part> fair 1,2,3`, `trace.mjs`, `static.mjs`.

## The picture is joined
All new places are drawn and joined: `stairwell-mason` (straight walls), `-chimes`, `-foundry`, `-glasses`, `-loft` (with the parade), `-ledge` (outside, backward dial), `-under`, `-escapement` (with the lift), and `-beyond` (bars, flights, moods, sounds). 454,000 triangles still. The page opens.
Next: film every part, mend, second round; tune `fair` up a little; then stairwell.json, blueprint, stairwell.md.

## Finished, 27 December 06:05 (this replaces everything above that says open or next)
- All 14 parts are drawn and filmed. Mended after the films: windows at the height of the ledge, shadow strips (also the one that stood in the door), wind strokes, light under the dial and in the escapement, a bracket in the way of the lift, red light for the Overwound.
- `stairwell.md`, `stairwell.json` (as built, with `pictures` and `differs`) and the blueprint are up to date.
- `stairwell.test.ts` 11 of 11, the count test, and `levels.test` without `PLAY` pass; both `tsc` have nothing about the stairwell. (After that one heart under the dial was moved; `stairwell.test.ts`, `PLAY=all` and both `tsc` ran again since.)
- **Open**: Five hard beats in a row from the chimes to the sinking sand; the rest in the neck is short. The glass bulbs look like cages. No person has played it.

## Weak spots mended (27 December 2026)
- **Five hard beats without a rest**: mended. A quiet gallery (beat `outside`, 16 m, a heart, a shelf of small hourglasses) leads round the first glass; its door opens after nine seconds. The neck stays shut ahead for six seconds. The hours walk by (`numerals`) with one Metronome less. The level is 687 m long.
- **Glass like cages**: mended. Clear panes (`clearGlass` in `stairwell-glass.ts`) with streaks, windows and lamps on them; four slender wooden rods instead of the ribs. Filmed from the gallery, from inside and in the neck.
- **Shadow of the bell**: mended. A black bell with yoke and feet on the glass, a quarter of the round ahead of him and upright for him; it steps on every beat, on which the claws fall. Looked at from the gallery under the dial. In the escapement the camera looks level, so there one sees it only by looking up. The shadow under the Toll's leap was clear already and is as it was.
- **How hard**: the rests alone brought the fair machine from 0.77 to 0.23 tries more (seeds 1 to 13). Made up for by who comes together and when, not by `HARDENS`, which is as it was (0.75, 0.7, 0.75 in parts 11 to 13). More, or sooner, in the fights with a rest after them: the wheel, the sinking and the rising sand, the parade, the Overwound, the chains, the gusts. The Metronome is back in the hours. One late Metronome less in each of the shadows, the escapement and between the hands, where a beginner ran into a wall.
- **Tried and taken back**: a Wheezer and a second Winder late in the hours. The fair machine took it, but beginners fell there 119 times in 18 runs, which the two beginners of `PLAY=all` would hardly have shown.
- **Found on the way, both mended and tested**: (1) old: when one blow felled the Overwound from above half his health, those who hurry him never came and the way stayed shut for good. (2) from the new gallery: at the edge of the sunken sand he counted as standing on the gallery overhead, and the machine did not find the neck.
- **Measured**: `PLAY=all` passes, `stairwell.test.ts` 13 of 13. Eighteen runs each: fair 1.7 (at most 3 in one part), good 1.9 (at most 5, in one run; the limit is 3), new 5.7 (at most 8).
- **Open**: no person has played it.
