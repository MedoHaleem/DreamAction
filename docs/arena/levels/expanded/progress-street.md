# Erased Street: where the build stands

**Done**
- Blueprint accepted (`street.json`, `street.svg`, `street-concepts.json`).
- Read: the task, the level tests, `play.ts`, `pilot.ts`, `minds.ts`, `ground.ts`, `blows.ts`, the street's own rules.

**Half finished**
- Nothing. No source file of the game has been changed yet.

**Open, in this order**
1. The colourless state (`src/levels/places/street-pale.ts`) with a test; its request for the shared page in `requests-street.md`.
2. Plan and rules of the west loop (dyers' yard, rubbed-out house, turpentine), then of the school.
3. Joining them to the level; tests brought up to date; the machine plays it.
4. The picture of every new place, two rounds of photographs each.
5. Beats and rules 1 to 10 gone through; `street.json` and the blueprint as built; `street.md`.

**To keep in mind for the Kite** (from its builder): the peg stands aside or behind something low, 2 m from walls, but the fight leads him into the circle. From outside he can shoot it down safely at half damage, so what he needs lies inside the circle. Nothing else to be read on the floor at the same moment as its warning strip.

**Step 1 done**: `street-pale.ts` with `street-pale.test.ts` (6 tests pass), not joined to anything. Hounds, Teeth and Clack-Dummy stop where they lost him and turn their heads; a shot tells them where he is. The request for the pencil look is in `requests-street.md`.

**How the joined files are changed over**: `street.ts` (rules) and `scripts/…/street.ts` (picture) stay as they are. The new level is built as `street-next.ts` out of `street-common.ts`, `street-town.ts` (the old stretches), `street-west*.ts`, `street-square.ts`, `street-school*.ts`, `street-yard.ts`, `street-beats.ts`, `street-pilot.ts`; at the end `street.ts` only passes it on.

**Step 2, half finished** (nothing joined): plans `street-west-plan.ts`, `street-school-plan.ts`, the way `street-way.ts` with its test (ground everywhere, no wall in it); rules `street-common.ts`, `street-town.ts` (cut out of `street.ts` by a script), `street-west.ts`, `street-square.ts`, `street-school.ts`, `street-yard.ts`. Next: `street-beats.ts`, `street-pilot.ts`, `street-next.ts`, then the machine.
**The pencil look is made** by the coordinator and the other session: my scenery only has to give `pale(w)`, 0 to 1. Still owed: photographs of him at 0, 0.5 and 1 in the school's white light and in the dark yard, whether he stands out from a white wall, and whether hands and face look alive.

**Step 3, half finished** (still nothing joined): `street-beats.ts`, `street-pilot.ts`, `street-next.ts` and `street-next.test.ts` stand, `tsc` is clean, and the machine wins the whole level in 480 to 750 s. Open: enough danger for a fair player (one new try at least), helps for the machine on the stair of the house, then old tests to the new parts.

**Safe stop, 27 December about 03:40.** Joined, and what the page loads: still the old level (`street.ts` in both folders, untouched). Of the joined files only `street-plan.ts` (more exports) and `street-white.ts` (a second line, `sleeps`) were changed; the old tests pass after it.

*Done*: all rules, beats, gifts and the machine's helps of the long level, in `street-next.ts` (14 parts, 38 beats). Stuck places mended: the stair of the rubbed-out house, the lime door, the bridge's first slab.

*Measured last* (`SKILL=fair SEEDS=1,2 node node_modules/vitest/vitest.mjs run --silent=false --reporter=verbose src/levels/places/street-next`): won with every seed, 575 to 699 s; fair seeds 1, 2, 5, 7, 12 and good 3 without a new try, fair 9 with one (chair).

*Half done*: step 3. `levels.test.ts` wants at least one new try of the fair pilot with seeds 1 and 2; the long level is still too easy for that. Tried so far: more health (`STANDS`), boss at half damage (`BOSS_GUARD`), shorter rests (`HURRIES`), five hearts fewer, more of them at once. None was enough. `PALE.shots` (0.4) and "Everybody out" are not finally tuned.

*Next*: 1. that difficulty, by what the beats do and not by health alone. 2. Tests for lime, pails, turpentine, the sweeper's warning, map, pencil, leads; old tests to the new part numbers (square 2, alley 7, yard 8). 3. The picture: nothing of the new places is drawn yet (dyers' yard, house, white square, school inside, roof, leads); `pale(w)`, larger bounds, his photographs at 0, 0.5 and 1. 4. Join both `street.ts` in one edit. 5. Rules 1 to 10, `street.json` with pictures, blueprint, `street.md`.

**Joined, 27 December, early morning.** Both `street.ts` now pass on the long level (14 parts). `LEVEL=street levels.test` passes, both `tsc` are clean, every part has been filmed once. New picture files: `street-rooms`, `street-west-set`, `street-west-show`, `street-school-set`, `street-school-show`, `street-grown`.

*Open*: second rounds of the picture, his photographs without colour, `PLAY=all`, tests for the new rules, old tests to the new part numbers, `street.json` and blueprint as built, `street.md`; `street-trace.test.ts` goes at the end.

**06:25.** Second round of the picture done: windows, pipes and lamps on the walls behind the houses (`street-walls.ts`); the road under everything has a hole over the dyers' yard, which had hidden the vats from the ramp; the drawn stair is lit paper. New tests in `street-rules.test.ts`; they found that a cloth dipped by a hook never lay down (mended). Whoever is cut off from him for seven seconds gets up again near him (`seek` in `street-near.ts`). Blueprint and `street.json` as built, `street.md` written.
*Open*: the last measurement with `PLAY=all`, the picture `street-parts.jpg`.

**08:45, finished.** `PLAY=all` with the final rules: fair 2.2, good 1, new 3, never stuck; 34 of 34 tests of the street pass.
What was found on the way: `left: n` alone also holds at the first moment, so second waves came with the first (`inWaves` in `street-beats.ts` cures it; other levels that use `left` without `after` may have the same). Arrivals were set behind the yard gate, because one can see through its bars (`isOpen` in `street-near.ts` now asks for solid things). He could run back through the first door of the row (it falls shut now). In the boss's entrance painted walls of the new places stood in the white (`lateInk` in `street-canvas.ts`).
The lamp of the coffee house hangs on a mast (`street-lamp.ts`). Part 13 begins with a free view, and the Kite of part 6 comes 2.6 s later.
*Open*: see "What is missing" in `street.md`.
