# Task: build the expanded level

You designed it; now it is built: rules first, played grey by the machine, then the picture. `docs/arena/levels/BUILDING.md` ("Who owns what", "The world", "A level") holds, except where this page says otherwise.

**Your files, and no others**: `src/levels/places/<l>*.ts`, `scripts/levels/places/<l>*.ts`, `docs/arena/levels/expanded/<l>.json`, and at the end your chapter of the documentation (step 6). In `src/levels/meets/<l>.ts` and `scripts/levels/meets/<l>*.ts` you may only shift coordinates when the boss's place has moved. Shared files (`world.ts`, `play.ts`, `minds.ts`, `pilot.ts`, `page.ts`, `mood.ts`, creatures of others …) are not yours: write what you need into `docs/arena/levels/expanded/requests-<l>.md` with file, line and the change, work around it, and name it in your answer. New stretches go into files of their own (`<l>-<stretch>.ts` in both folders), not into the big old ones; a file has at most some 500 lines.

1. **The concept art.** (Only `train`, `bridge` and `pharmacy-great-scales` are painted: the painting service has refused more, and nobody asks it again tonight. Where a picture is missing, its text in `<l>-concepts.json` is the brief: near, middle, far, light, colours, what pulls the eye on. Set a camera of your own in the finished place where the picture would have been taken, photograph it, and hold it against the text line by line.) Look at `docs/arena/levels/expanded/<l>-*.jpg` (yours). Write under `"pictures"` in the plan, in one or two sentences each, what you take from it and what it gets wrong. Change the plan where a picture has a better idea than you had, and draw the blueprint again.
2. **Rules.** Path, floors, walls, movers, leaps, gifts, parts (with `plain`), beats, and what only this level does. Two kinds in one place that nobody can read are worse than one: follow EXPANSION's rules on mixtures. The newcomer's rules may still change under your hands: read the opening comment of `src/levels/foes/<newcomer>.ts` for what its `own` understands.
3. **Grey, played by the machine**: `LEVEL=<l> node node_modules/vitest/vitest.mjs run src/levels/levels.test` until all of it passes (length, parts, kinds, tries, time), together with the level's own tests in `src/levels/places/<l>*.test.ts`, which you bring up to date: what they protected stays protected. Give the level's new rules a test. The pilot must play by a person's rules; when it is stuck, first ask whether a person would be as well.
4. **The picture.** Every new place as far worked out as the old ones, with their kits: nothing bare, nothing copied as a whole room. Light in warm islands, the way on brighter than what is not the way, the landmark in sight where the plan says so. At most 650,000 triangles in the still mesh. Then look: `node scripts/levels-film.mjs` from every new part, with his own camera and with cameras of your own, beside the concept art. Mend, look again. At least two rounds for every new place.
5. **What the plan asked for, against what is there.** Go through your beats one by one, and through EXPANSION's rules 1 to 10, and say of each whether it holds.
6. **Words**: `docs/arena/levels/expanded/<l>.md` (one page: the idea, the blueprint `<l>.svg`, the concept pictures, a table of the parts, what differs from the plan, what the machine measured). Update the plan so that the blueprint shows what was built.

Done when: the level's tests pass, `tsc -p scripts/levels/tsconfig.json` and `tsc --noEmit` have nothing about your files, every new part has been looked at in the game's picture, and the page is written.

House rules: no commits, no installs, no gflow, no other agents, delete nothing that is not yours, never end a process that is not yours. Up to twelve builders share this computer: one heavy command at a time, each about a minute, photographs into a scratch folder of your own below the system's temporary folder. A file of somebody else's that is broken for a moment: wait a minute, try again.

Answer with at most 20 lines: what is there now, length, parts, beats, kinds, what the machine measured (seconds, tries for each part), triangles, requests, and honestly what is weak or not done.

**A place that is walked twice**: `w.s` stays right (it only looks 14 m about where he was), and nightmares out of sight look 40 m about it. Whatever is told by x, y, z alone is not: rules, doors, light, sound, air. Tell these by the beat or by metres along the way, and in your own `alongPath` calls pass the metres you expect as the third argument. Nightmares left behind by the first visit must be gone at the second.

**Train and Shuttered House**: another session plays both levels again and again until further notice (`node scripts/campaign-smoke.mjs`). They have to start at every moment: build the new stretches in files of their own and join them to the level only once they hold together and `tsc` is clean. Keep the texts `about` in `opera.ts` and `pharmacy.ts` as they are. Keep level names, bosses and settings: the campaign's story describes them.

**The page must open at every moment, for everybody.** All levels and nightmares are one bundle: one missing file or one import without an export in your level, and nobody can photograph or play anything, the other session included. So this goes for every level, not only for train and shuttered: `src/levels/places/<l>.ts` and `scripts/levels/places/<l>.ts` go on importing the last state that worked. Build new or changed files under new names that nothing joined imports yet (`<l>-next.ts` and the like; your tests import them directly), write a file before the one that imports it, and change over in one single edit once `tsc` has nothing about your files. If you find your level broken now, mend that before anything else.

**Progress.** Keep `progress-<l>.md` beside this page: what is done, what is open, what stands half finished, which files are joined. A few lines after each step. All builders may be paused at any time by a limit, and go on later.

## Since 03:25

- `scripts/levels/page.ts` plays steps without a picture about twenty times faster (flag `unseen`): film more, wait less. Whoever works in a private copy fetches this file and never copies an old one back.
- Keep its campaign parts: `openDream`, `dream`, the upgrades.
- Not ours: `src/game/campaign`, `src/ui/campaign`, `scripts/campaign*`, `scripts/levels/campaign.ts`, `docs/campaign/STORY.md`. When a level's setting or boss no longer fits the story, say so in the report.

## Learned from the first night of the Shuttered House

- Moving things (`thing`): two-sided cloth with both sides in one plane shows as blue stripes, or plain blue. Set the sides about 2 cm apart and give the whole cloth one normal.
- A nightmare left hanging or hiding behind him keeps a beat from ending, and he is stuck. Bring such ones back to him, or take them away once their beat is over.

## Learned from the Night Train

- When you move a place, search all picture files for fixed coordinates (smoke, fire light, clouds, cameras): neither types nor tests notice them.
- Where a shader hides or shifts a part of the still mesh, no piece may reach across that border, or its triangles stretch into a big plain wall. End it about 0.1 m before.
- Film every part early, with his own camera: both faults showed only there.
- Work in the temp folder is one clean-up away from gone: at every stop leave a copy in the project (`train-unjoined.tar.gz` is one; delete it once the train is joined).

## Learned from the pharmacy and the street

- Where two stretches run side by side behind one wall, `w.s` jumps through it (14 m window), starts beats too early or traps the machine. Hold `w.s` in `rules.step` at least 14 m before the door until he is through.
- A gate added by `first` can shut with him on the wrong side. A door left open from the first visit lets him out on the second. A walker that falls off a high floor keeps its beat open for ever: fell it.
- More foes barely raise the danger (`attackersOf` limits who attacks at once) and more health mostly makes fights longer.
- Which seed costs a try changes with any small thing: measure five or six seeds. A whole run may take over 30 s on a busy machine: give such tests a limit of their own.

## Learned from the rooftops

- In places walked twice, a rule told by x or z alone fires on the wrong visit. Tell it by beat or by metres.
- `view.prop` rewrites all its corners on every move: call `put` only when something has changed. `kit.quick` has 512 boxes per picture for everybody.

## Learned from the Clock Tower

- More nightmares alone hardly cost anything, because they are shot on their way. Later arrivals that come out 5 m from him, in sight, before and behind him by turns, do (`closer` in `stairwell-rules.ts`; BLUEPRINT's fairness holds: nobody within 4 m, nobody behind him without a sound).
- `w.s` can also stay behind when he runs back through an open door: bars that fall shut behind him cure it. Moving walls that pass through a room's wall are `off` while they are in it.
- Any `guard` other than 1 stops the Sandglass from calling that nightmare back.

## Learned from the opera and the bridge

- What brought tries in the opera: the next line joins when 3 or 4 are left, shorter rests late in the level, fewer hearts and stars, more of the same kinds. More kinds were not needed.
- Nightmares get pushed through a closed curtain or wander behind a building and hold a beat open: limit where those of a beat may go, or bring them back (`holdBack` in `opera-next.ts`, `staysOut` on the bridge). A hanging Stare-Wall behind a rib never wakes.
- Where the way passes over itself, correct `w.s` by hand.
- With `guard` near 0.6 an ordinary Diver outlasts the champion: 0.8 to 0.85.

## Learned from Midnight

- Every table or `w.part < n` in the picture files that goes by part number breaks when parts are added: the page opened, and crashed from part 6 on. Types and level tests do not see it. After joining, film one moment of every part.
- Walk round each shut gate in a test (`midnight-gates.test.ts`): two could be passed at the side.
- What made it hard enough: second waves that overlap the first, and `guard` falling from 0.9 to 0.65 with depth. Stronger traps hardly changed the tries.

## Difficulty, decided (27 December, 05:00)

Read "How hard it is" in `EXPANSION.md`. The shared part is done; do not add your own rule for harder blows. In your level:

- Judge by `PLAY=all LEVEL=<level>` only (own time limit, some minutes; run it seldom, and never the whole suite).
- `guard` of ordinary nightmares stays at 0.75 or more (the Clock Tower goes to 0.65 between its walls, measured): below that, fights only get longer and beginners get stuck. (A champion 0.65 as before.)
- Too easy: later arrivals nearer and from two sides, a second wave that overlaps the first, shorter rests, fewer hearts. In that order.
- Never stuck comes before hard: a place where any machine stands still is a fault of the level.

## The time that is left (written 05:50)

**Lifted at 06:45** for street, opera and shuttered: the plan is used up more slowly than feared. The order below still holds.

All work on the levels ends at about **07:30** tonight; nothing goes on after it. So:

- By **06:45** everything that can be played and seen is joined in the checkout, even if it is plain. A plain floor that he can see is worth more than a beautiful one that nobody imports.
- First floors, walls and what warns him in every new stretch; then one landmark per part; then the rest.
- From 07:10 on nothing new: last films of every part, tests, `<level>.md`, progress file with an honest list of what is missing.

## Learned from the finished train

- Moving a boss can break its entrance scene without any test noticing (two shots looked straight into a new carriage): film it with `node scripts/levels-meet.mjs`.
- Furniture that rolls or falls can shut him in for good: test every row of it.
