# The Hushed Opera: how far it is (27 Dec, finished)

**Joined since 05:58**, rules and picture: 1295 m, 16 parts, 51 beats. The page about it is `opera.md`, the plan as built `opera.json` with `opera.svg`.

- `PLAY=all LEVEL=opera` passes, 4 of 4: fair 5 2 0 6 1 tries more, good 0 1, new 3 1, never stuck. The opera's own 58 tests pass.
- Every part, the boss's entrance and the second form filmed. Landmarks on the landing and the quay, the rose glows, parts 5 and 8 begin with a free view.
- The old level lies in `C:/Users/Medo/AppData/Local/Temp/claude/s/336026679574/scratchpad/opera/old` (temporary) and in git.

**Open**: what stands under "What is weak" in `opera.md`.

## Weak spots mended (27 December 2026)

- **The Great Organ** (`opera-programme.ts`): it was the hardest part. On the first terrace the second organ and its horn wait until at most one of the first two is left (`left: 1` in "pipes"). 40 plays of the part alone: fair 1.50 tries more, worst 8, became 0.17, worst 1; new 2.05, worst 13, became 0.30, worst 3. Its neighbours stand at 0.0 to 0.2.
- **The Lustre behind the mirrors** (`opera-below-play.ts`): it was there, 14 s out of sight at the longest, 87 times over 5 s in 36 plays. The mirrors now stop open towards him and the Lustre changes to his aisle. Longest 3.0 s, never over 5 s in 120 plays.
- **The Lustre's light** (`lustre-room.ts`, `lustre-effects.ts`): it throws a pool on the floor and light on the walls near it, more when it gathers.
- **Four stretches without a beat**: `prompters` (heads lean out of their niches and whisper as he passes), `undertow` (a Well-Crawler and a harp: something has swum after the ferry and climbs out behind him), `encore` (the golden stair plays a tune under his feet, a lamp for each note), `all-stops` (every pipe of the tower opens at once, and he stands between two). 55 beats. The blueprint still names one stretch, 61 m on the ferry: its three locks fall there. `undertow` was tried earlier on, but then the well rose before him and not behind.
- **The outer stair, the rose, the ceilings**: a court with arches, nine muses and a fountain below the stair (`opera-court.ts`); a wreath of glass around the rose, 22 m across instead of 13; ceilings over the rooms of the detours (`opera-ceilings.ts`). All seen in pictures. 637,510 triangles, 876 lamps.
- **Three traps found on the way**: under the tipped deck of the ship and under its gangways (a person could get in too: low walls now, 0 of 120 plays stuck), and one where only the machine stood still (`opera-pilot.ts`).
- **Harder again, in many parts** (`opera-programme.ts`): with the organ eased a fair machine lost about 1.2 tries more. 21 fights changed in who comes together and when (horns with drums, masks or clackers; a new `pace`, the seconds from one line to the next). No nightmare was changed. 45 fair plays with seeds that nothing was tuned on (501 to 515, 601 to 630): 2.2 on average, at most 6 in a play and 3 in a part, lost in 12 of 16 parts, 11 of 99 in the Great Organ. Good 1.6, new 7.0 (eight plays each). 161 arrivals instead of 154, 18,168 health.
- **One more trap for a person too** (`opera-below-play.ts`): a Well-Crawler of `undertow` stayed on the landing when he had gone up to the stalls, and the beat never ended. After 4 s it climbs up behind him; test in `opera-rooms.test.ts`.
- **Where only the machine stood still** (`opera-pilot.ts`): the mast of the crown (walking and aiming), the pillars of "The last lamps" and the foot of its stair, the scenery of the store, a table of the cold supper.
- `PLAY=all` passes: fair 1 0 3 3 0, good 1 2, new 1 2, never stuck, at most 2 in one part.
- **Open**: the five seeds of the test give fair 1.4, near the least of 1 that it allows, though many seeds give 2.2. The sentence "the last of the eight by its length and its tries" in `levels.test.ts` is true only of the length now. No person has played it by hand.
