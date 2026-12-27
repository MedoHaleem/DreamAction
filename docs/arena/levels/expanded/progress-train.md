# The Night Train: progress

Workshop: a private copy of the project in `C:/Users/Medo/AppData/Local/Temp/claude/s/336026679574/scratchpad/train/box` (train files there are ahead of the checkout; `node ../sync.mjs` fetches everybody else's). Nothing is joined yet: the checkout still has the old train, whole.

- 02:55 Rules (step 2) are written in the workshop: `src/levels/places/train-{line,kit,run,cars,twin,fire,crane,beats,pilot}.ts`, `train.ts`, `train-plan.ts` (SHIFT), `src/levels/meets/train.ts`. The machine plays all 13 parts to the end, 515 to 650 s, no stuck place.
- 02:58 Concept pictures looked at.
- Open: harder (no retries yet), own tests, picture, films, page, joining.
- 03:12 In the workshop `levels.test` passes for the new train: 588 m, 13 parts, 35 beats; fair 641 s and 670 s with one try more each (part 11, Last class), good 528 s with none. Next: own tests, then the picture.
- 03:25 `train.test.ts`: 13 tests of the new rules pass in the workshop. Next: the picture.
- 04:00 Picture in the workshop: still models written (`scripts/levels/places/train-{dark,ablaze,burnt,first,light}.ts`, 395,000 triangles in all, limit 650,000). Next: what moves (`train-beside.ts`, changes in `train-moving.ts`), then films.
- Fetched the new shared `scripts/levels/page.ts` (with gunman, things, people-view, people-shaders) into the workshop; it is never copied back. After joining: `node scripts/campaign-smoke.mjs`, and compare setting and boss with docs/campaign/STORY.md (tell the coordinator, do not change it).
- Picture in the workshop: what moves is written too (`train-beside.ts`, `train-ahead.ts`, `train-hangs.ts`, `train-loosen.ts`, `train-tools.ts`, `train-wagon.ts`), `scripts/levels/meets/train-*.ts` shifted by 88. tsc has nothing about the train; still mesh 402,000 triangles; first film of the dark twin is good. Next: films of every part, mend, then join.
- 03:35 PAUSE. **Nothing of the new train is joined**: the checkout still has the old six-part train; its tsc is clean, and the page opens and the train plays there (two pictures from part 1).
  - Where the new one lies: `C:/Users/Medo/AppData/Local/Temp/claude/s/336026679574/scratchpad/train/box` (a private copy; a cleanup of the temporary folder would lose it). Pictures: `../pics`. `node ../sync.mjs` fetches newer shared files, never the other way.
  - Done there: rules (levels.test and 13 own tests passed before the picture was begun, not run again since); all new places and what moves; the Stoker's scene shifted by 88 but not looked at yet. tsc has nothing about the train. About 402,000 triangles before the last changes.
  - Looked at once, by his camera: parts 3-7, 10, 12 and the start of 13. Good at first sight: dark roof, mail car, sleeper, mourning van, burnt carriage, first class, open wagon, station, burning roof, crane, tanks.
  - Mended but not looked at again: the engine's red clouds stood in the burning half (smoke, fire light and clouds of `train-night.ts` had not been shifted); flames, steam and charred edges made finer; counterweight hung higher; legs of the crane slimmer.
  - Next: (1) second round of pictures: saloon, deck, leaning car, last deck, steam, flames, landing; first round for parts 1, 2, 8, 9, 11, the crew car and the Stoker's scene; the Porter from close by. (2) levels.test, train.test, triangles again. (3) `"pictures"` in the plan, redraw. (4) join in one go, new files first, `train.ts` last; then levels.test and `node scripts/campaign-smoke.mjs`. (5) beats and rules 1-10 one by one, `train.md`, STORY.md against the level.
- 05:29 JOINED: the new train is in the checkout (rules, picture, shifted Stoker scene). Part 8 mended (a table that shut him in). Next: a picture of every part from here, campaign-smoke, plan redrawn, train.md.
- 05:45 Every part filmed from the checkout, campaign-smoke passed, plan redrawn, train.md written. The Stoker was a wall for one beginner (14 tries): he now feels 92 % of a shot instead of 80; the nine runs are being measured again. Then: put the numbers into train.md, delete train-unjoined.tar.gz, report.
- 05:56 DONE. Joined, 19 tests pass, nine runs measured (fair 1.2 tries more, good 0, new 3.5), campaign-smoke passed, every part filmed from the checkout, plan redrawn, train.md written, train-unjoined.tar.gz deleted. Open: rests after the Head Porter are short; a person has to play it.

## Weak spots mended (27 December 2026)

1. **The last third is harder, with a rest before it and before the Stoker.** From the open wagon on nightmares feel 72 % of a shot (76 before). The river lasts 11 s (6), the car where he sleeps 20 s (14). Measured: 13 to 17 s without a fight before the last third (9 to 12), 25 to 31 s before the Stoker (21 to 24). A fair machine loses about 370 health there instead of about 190.
2. **Fewer Conductors and Porters.** A Sootling helps the Head Porter, a Rocker comes in the curve, and a Bell-Shroud stands on the turntable. Conductor 5 fights (7), Porter 3 (4); the Head Porter is still the one champion and feels 58 % (63), because his new helper is weaker.
3. **The black picture in part 7** was the camera outside the folds of leather between rooms and salon (z 82.5 to 84): the rules have no side walls there. `scripts/levels/places/train-keeps.ts` keeps the camera in at all six gangways. Filmed again at the same place: no black picture.
4. **The Stoker is softer on beginners.** The ring of his fist was about half of what they lost. He now waits 1.6 s longer between two attacks while the player has less than 45 health, and 0.3 s less otherwise. Beginners at the boss alone, 40 runs each with two sets of gifts: 0.60 tries more (1.20) and 0.23 (0.38). Fair: 71 health lost (66), so not easier.

Whole level: fair 1.9 tries more over 14 runs (0 to 6; 1.2 over 6 runs before), good 0.7 over 3, new 2.3 over 6; no part over 4. `PLAY=all` failed once on the way (fair 0.6, less than the 1 that is asked for) and passes since the last third is harder. Campaign-smoke passes.

Open: only 7 or 8 s of rest after the Head Porter, as before. The leaning car stays the hardest place. No person has played it.
