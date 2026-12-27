# Progress: rooftops

- 02:57 Rules (step 2) are written and joined: `src/levels/places/rooftops.ts` imports `rooftops-kit`, `-way`, `-wind`, `-heights` (turn 2), `-under` (turn 3). `tsc` clean. Plan and way tests of `levels.test` pass.
- Step 3 is under way: the machine gets from part 0 to the hut of part 8; from there on it is being mended, part by part.
- `src/levels/places/rooftops-probe.test.ts` and `rooftops-probe-help.ts` are temporary (they log what the machine does) and go when step 3 is done.
- Open: `rooftops.test.ts` has old part numbers; tests for new rules; the whole new picture (step 4: `scripts/levels/places/rooftops-*.ts` still shows only the old stretches, the new floors are bare); plan and blueprint; page `rooftops.md`.
- Pictures are not painted: `rooftops-concepts.json` is the brief.
- 03:05 The machine wins the whole level (about 500 s, 629 m); it is still too easy for it (0 retries, 1 to 9 are asked for). Being hardened: mixtures, `HARDENS` in `rooftops.ts`.
- To do for the coordinator: film the Weathercock held by a wall, on a brink and going over an edge, and report what looks wrong (its files are not to be mended here).
- 03:20 Tests: `rooftops.test.ts` brought up to date, new `rooftops-heights.test.ts` and `rooftops-under.test.ts`, all pass. `requests-rooftops.md`: the machine is not beaten once in seeds 1 and 2 (as in the other levels). Dovecote: only its holes keep the wind off now.
- Next: step 4, the picture.
- 03:35 Step 3 done but for the threshold of the request: seeds 1 to 5 win, 520 to 580 s, nobody stuck. `foyer` doors shut behind him in the cinema.
- Step 4 begins: new picture files `scripts/levels/places/rooftops-heights.ts`, `-under.ts` (what stands still), `-heights-moves.ts`, `-under-moves.ts`; they are joined to `rooftops-parts.ts`/`-moves.ts` only once they compile.
- 03:36 PAUSED (limit). Joined and working: all the rules, and the old picture. The new stretches are still bare in the game.
- Half done: four picture files are written and compile, but NOTHING JOINED IMPORTS THEM and nobody has seen them in a picture: `scripts/levels/places/rooftops-heights.ts`, `rooftops-under.ts` (what stands still), `rooftops-heights-moves.ts`, `rooftops-under-moves.ts` (what moves; `Tools` and `Moves` in the former say what they are given).
- Next step, in one edit once it compiles:
  - `rooftops-parts.ts`: call `heights(yard, perches)` and `under(yard, level, rawSlab)`; build the loft's floor and house only to x 31.7; put what stands at its eastern edge (parapet `loft-east`, pots, creeper, ferns, line posts) into a mesh `east` of its own, told from (33.35, 2.6, 62.6), and give it out in `Built`; do not bake parapets with an `id`; move the far houses (2,104), (-20,96), (52,132), (-27,62) and the washing ropes (34,145)-(48,134), (-23,58.6)-(-4.7,48.6) out of the way; add the new chimneys to `shades`.
  - `rooftops-moves.ts`: build `Tools`, call both moves' `show`, `happen`, `forget`; drop `showCrane`; draw `tipping` only while it is not in `off`; `showWind` by `wind.place` and `wind.way`; the `hero.z` conditions by beat or metres; the eastern washing and pigeons only while `loft-east` stands; `draws: ["sack", "brake", "reel", "jet", "bricks", "rim"]`.
  - `rooftops.ts`: bounds [-42, 128, -30, 206], storeys `{ from: -10, each: 20.6, count: 2 }`. `rooftops.test.ts` (picture): limit 650,000; count the triangles.
- Then: film every new part twice at least, the three concept texts, the Weathercock at a wall, on a brink and over an edge; steps 5 and 6; delete `src/levels/places/rooftops-probe.test.ts` and `rooftops-probe-help.ts`.
- 05:07 The written picture is JOINED (`rooftops-parts.ts`, `-moves.ts`, `-birds.ts`, `rooftops.ts`); being filmed and mended.
- 05:52 Filmed and mended (round 1): lamps on the dovecote's stair, the garden's soil, the billboard's face, the screen, the view at the hut, lanterns on the slab of the hook; the water tower turns its hatch after him from the crane yard on. Weathercock seen held, swaying and falling.
- Rules: later arrivals come up 5 m from him (`comeNear`), strayed ones are brought back after 6 s (`bringBack`), guards 0.75 or more, the champion's beat ends even if it falls in one go. Two ways to get stuck found and mended: the machine at the front row of the cinema, the champion felled from more than half its health.
- All work ends 07:30; from 07:10 only films, tests, `rooftops.md`. Probe files still to delete.
- 06:16 `PLAY=all LEVEL=rooftops` passes. What brought it: the gift of three moved from the gallery to the crane yard (one long run of health over cellar and gallery), more sheets, waves that overlap. `rooftops.md` is drafted (PARTS, MEASURED, KINDS, HEARTS still to fill). Next: films of every part, plan and blueprint, delete the probe files.
- 06:36 DONE. Every part filmed twice, page `rooftops.md`, plan and blueprint as built, probe files deleted, `PLAY=all LEVEL=rooftops` passed at 06:15 (rules unchanged since), gates tested (`rooftops-gates.test.ts`).
- Known and left: up to 83 m without a heart in the last third; gallery and cellars are both plain; a Weathercock that runs into something low sways in the middle of a floor (its own file).

## Weak spots mended (27 December 2026)

4. **Up to 83 m without a heart in the last third.** Hearts now lie in the pantry, the gallery, on the scaffold, in the yard, on the ride of the hook and before the tower. The longest stretch in that third is 48 m; a test keeps it under 51. The pantry's heart moved a little on, so the stretch before it, which is not in that third, is 14 m longer.
5. **Cellars and gallery both `plain`, with a short rest between.** The gallery offers the gift of three now. Before its fight there are seven calm seconds of its own ("Count the doors."): four doors knock one after the other, with light round them, then a fifth where none was. To keep every second part plain, the crane yard and the water tower lost their gifts and the last slab got one: six gifts in all. The last slab's gift opens on the hook, after the fight there, about a metre before he is down; the world stands still until he has chosen. It would look calmer after the landing, but the part's edge is also where he begins again, so it was left.
6. **The gallery was harsh.** The same eleven nightmares of the same kinds come, in three turns: the later ones wait until enough of the earlier are gone. Tries in the gallery: fair, 15 runs, 8 before and 2 now (at most 5 before, 1 now); new, 10 runs, 8 before and 3 now (at most 3 both times).

What it cost: more hearts and an easier gallery made the level too easy (0.2 tries for the fair machine, 1 is the least). For an hour nightmares from the cellars on felt a tenth less of each shot instead; that is taken back, `HARDENS` is what it was. **The earlier fights carry it now**, by who comes together and when, with kinds the level had already, at most nine at once, the last ones only when there is room (`left`):

- Garden: a second Earhorn behind him, two sheets, two more jaws, and all of it sooner.
- Cinema: a Rocker from behind, by the doors; one more sheet and two jaws at the end.
- Crossing: a second dish from the other corner, with a sheet and a jaw.
- The house on its head: a second Wellwalker on the other side of the hut, with a jaw and a sheet.
- Crane yard, a little easier: the third Weathercock waits until four are left.

Two places where the machine stood still, both older than this day: behind the flower horn in the corner of the garden, and down in the cinema while something still looked through the poster. A person walks round the one and back up from the other; the machine does so now too. So does it round the stub on the third hanging house.

Measured: `PLAY=all LEVEL=rooftops` passes, fair 0 1 3 0 2 (1.2), good 1 1, new 2 1. Tuned on seeds 101 to 130 (fair 1.77). On seeds 201 to 230, looked at once and after the choice: fair 2.00 and 1.47 (1.73 together), at most 3 in a part; good 1.2, at most 2; new 2.3, at most 3. The yard holds 8 of 52 tries, the gallery 4.

Tried and not taken: a second Rocker with four more on the crossing. It made the good machine fall up to 7 times there, since whoever clears the first ones fast gets the last ones all at once.

Open: `levels.test.ts` judges five nights, and with 1.75 on average five nights still fall under 1 about once in seven times. After a change to anything shared it may therefore fail by chance; fifteen nights would do so about once in twenty. Nobody has played these fights by hand yet.
