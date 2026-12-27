# Building the levels: for whoever builds a creature or a level

The plan is in [BLUEPRINT.md](BLUEPRINT.md): read its first two chapters and the one of your level. This page says how the code works. Many builders share this one checkout, so **write only the files that are yours**.

## Who owns what

| You build | Your files, and no others |
|---|---|
| creature `<n>` | `src/levels/foes/<n>.ts` (rules), `src/levels/foes/<n>-shapes.ts` (written by the test, never by hand), `scripts/levels/creatures/<n>.ts` (body, acts, effects; more files beside it as `<n>-….ts`), `docs/campaign/reference/views/nightmare-<n>/parts.json` |
| level `<l>` | `src/levels/places/<l>.ts` (rules; more as `<l>-….ts`), `scripts/levels/places/<l>.ts` (picture; more as `<l>-….ts`) |

Everything else in `src/levels/` and `scripts/levels/` is the shared engine, and `src/arena/`, `scripts/arena/`, `src/ui/` belong to others: import freely, change nothing. When the engine has a fault or lacks something you cannot do without, write it into `<requests folder>/<your name>.md` (the folder is in your task), with file, line and the change you want, work around it, and name it in your answer.

House rules: no commits, no installs, no `npx` (call `node node_modules/…`), no gflow (the painter runs by itself; one job at a time), delete nothing that you did not make. Photographs and trials go to your own scratch folder. Run **one** heavy command at a time (browser, vitest, tsc) and keep each to about a minute: up to fourteen builders share the computer. Never end a process that is not yours. If somebody else's file is broken for a moment, wait a minute and try again.
Code style: like the files around it. TypeScript strict, 2 spaces, no abbreviations that need explaining, a comment only where the code cannot say why. No unused variables (`tsc` refuses them).

## The world

60 steps a second (`STEP`). Metres, radians. Headings run from +z towards +x: `x += sin(h)`, `z += cos(h)`. A creature looks along its own +z and **its left is +x**. y is up; the banisher's y is the floor under him.
He: radius 0.32, 1.8 m tall, 100 health, runs 4.8 m/s, aims at 2.6, a dive of 1.5 s (safe for the first 0.52 s), then 0.9 s before the next, so no attack may need two dodges within 2.4 s, a leap 0.7 s. Weapons: Lamplighter 6 shots of 10, Crescent 2 × 9 × 6 (near), Telescope 45 (pierces); a weak spot doubles. So an enemy of 60 health falls to 3 good hits or 6 poor ones.
Colours are a language: **gold** is his, **ember red `#ff4a22`** hurts, **amber `#ffb02e`** is where to shoot. Nothing else glows in these.

Read `src/levels/world.ts` whole: it holds all types and helpers (`hurt`, `shove`, `throwBolt`, `aimAt`, `lob`, `leadOn`, `layZone`, `strikeUp`, `blow`, `ahead`, `passes`, `chance`, `pathAt` …). Randomness only through `chance(w)`. Then:
- `minds.ts`: `plainMind` (come, warn, lunge, rest, stagger) and its pieces `gapTo`, `mayAttack`, `face`, `wayTo`, `go`, `hover`. `foes/old.ts` shows four uses, one with two attacks (`pursuer`).
- `boss.ts`: `bossMind(w, foe, dt)`, `bossTakes`, `bossDoing`, `bossDanger`, `bossOwn`: what all bosses share. A boss's file is mainly its `BossPlan`: six attacks with `seconds`, `warn`, `near`, `far`, `from`, `weight`, `step`. The plan stands in the kind, as `boss.plan`, and a second form may have one of its own in its bar. In a kind: `starts: (_, foe, own) => void (foe.own = bossOwn(own))`, `think: bossMind`, `takes: bossTakes`, `doing: bossDoing`, `danger: bossDanger`: they find the plan of the form he is in. Extend `BossOwn` for more. Every attack calls `blow(w, foe, at)` when it strikes.
- What a boss may have besides, all in `boss.ts` and `bars.ts`:
  - **Pieces** that break off: `BossPlan.pieces` names them with their health, `bossOwn(own, pieces)` fills them, and `volumes` returns a ball with `weak: true, piece: "<name>"` for each while `hasPiece(foe, name)`. Half of what a piece takes goes through to the boss (`gives`), what is too much for it is lost. As it breaks, `snaps` says what the boss loses with it, and he is dazed for 1.6 s. Bones called `piece-<name>` or `piece-<name>-…` vanish with it.
  - **The level's own danger**: `press(w, foe, points, seconds)` costs him always the same, never the last blow, and dazes him. While he is dazed or falters (`mood` is `stagger`), his weak spot has to lie open.
  - **Two bars, two forms, two places**: `boss.bars` lists them; the first says what `tune.health` and `marks` say, the second may have a `tune` of its own. As the first is empty the flag `BROKEN` is raised, nothing can hurt him, and he plays `breaks` (`BossPlan.breaks` moves him). The beat of the first arena has `until: { flag: BROKEN }`, then comes one that leads to the second arena, and the beat there says where he comes again: `turns: { x, y, z }`. He plays `shows` for 1.4 s, and `own.form` is 1. Ask `kindOf`, `planOf`, `barOf`, `tuneOf` and `isBetween` for what holds now, never `FOES[foe.who]` or `tune.health`. In a trial he turns by himself after 3 s.
- `ground.ts`: floors, walls, movers. `play.ts`: one step of everything. `hits.ts`: what a shot meets.
- `blows.ts`: what any blow of his does to a nightmare: a shot, a burst, a card, a trap of the level. `deal(w, foe, "slam", { points, way, push })` is the only way to hurt one, and the table `BLOWS` says for each blow whom it staggers, pushes, breaks and fells. A new blow is a new line there.
- `src/arena` holds what the levels share with the arena: `banisher.ts` (how he runs, dives and loads), `cards.ts`, `weapons.ts`, `kinds.ts`, `place.ts`, `marionette-acts.ts`. The arena's own fight (`fight.ts`, `spells.ts`, `marionette.ts`) is not for the levels, and a test looks after that.

What the engine does by itself: walking, walls, edges, pushing apart, falling, cards, bolts, zones, beats, parts, health at each part, starting again. A `think` only sets `mood`, `vx`, `vz` (and `vy` when it flies).

## A creature

Pictures of it: `docs/campaign/reference/views/nightmare-<n>/{front,side,back,three-quarter}.jpg`; its words and height in `creatures.json`; boards of its movements in `boards/<n>-1.png` and so on, as soon as they are painted (what is not there yet is not needed: go on). Follow the skill `.claude/skills/model-3d/SKILL.md` (load it with the Skill tool, `model-3d`, or read the file): numbers from the flat views into `parts.json` (centimetres), blockout, one part at a time, measured with `python scripts/compare-views.py`, assembly checks. Two of its steps are settled differently here: nobody is there to say yes to the list, so the views decide, and the critic comes from outside. Pictures that contradict each other (a side view that repeats the front) are settled by `creatures.json` and by what can stand and move; write each case under `settled`.

The body: `scripts/arena/creatures/rig.ts` explains `Creature`, `Rig` (`turn`, `move`, `size`, `reach`, `point`), `loft`, `ring`, `facet`, `smooth`, `lerp`. Worked examples: `scripts/arena/creatures/pursuer.ts` (two legs, heavy), `teeth.ts` (small, quick), `marionette.ts` or `clock.ts` (bosses). Look at how they are built before you begin.
- Meshes with `PaintMesh` (`src/ui/campaign/town/mesh.ts`): `box`, `turnedBox`, `lathe`, `bar`, `wire`, `quad`, `tri`, `twoSided`. Each `Look` gets a `skin` that fits (`wood`, `plaster`, `stone` …) and, where strokes would be too coarse for a small or round part, `map: FINE_STROKES`. Big clear flat facets, a strong silhouette, two or three values of light and dark in each colour, and wear where it belongs: at arm's length and at 15 m it must read as the thing in the picture.
- At most 7,000 triangles for an enemy and 16,000 for a boss. Weak spot in a part with `lit: "weak"`, danger in one with `lit: "threat"`.
- Every joint that bends needs its own bone, with its origin **at the joint**. No gaps at bent joints: overlap, or give the joint a ball or a collar.
- `acts`: an enemy needs `idle`, a gait, `rise`, `windup`, its strikes, `rest` or `kneel`, `flinch`, `stagger`, `death`; a second attack needs its own windup and strike. A boss needs `idle`, `walk`, `rise`, `stagger`, `death` and one act for each of its six attacks, called as in the blueprint and exactly as long as the attack's `seconds`. `doing` may name only acts that exist.
- `export const loose = /arm|cloth/;` names bones that a shot does not meet as a body.
- **Movement** is what the player judges. An attack has four phases: gather (the opposite way first, slower), a held moment that can be read as a silhouette, the blow (0.08 to 0.2 s, on the very frame at which the rules hurt), and the weight that runs on and settles. Hips lead, chest and head follow a beat later, hands and cloth last. Feet that stand do not slide: move them by `moment.way` over the length of a stride, and plant them during attacks. Mass has consequences: heavy things sink before they rise, and overshoot when they stop. The idle breathes and has one habit of its own. No act may begin or end with a jump: blending covers 0.12 s only.
- `export const finish: Finish = { … }` gives a night terror its last coat (`scripts/levels/creatures/finish.ts`): facets that flow into one another, dark hollows, worn edges. `rim` and `wear` make dark things pale: for black cloth, iron or dark wood keep `rim` below 0.2.
- `scripts/levels/creatures/motion.ts` holds what makes a movement soft: `flow` (one curve through all keys), `ease`, `swing` (what hangs follows late and swings out), `late`, `drift`, `stride`. `Rig.reach` turns a limb over when it bends past a right angle or is stretched out nearly straight: ease off the last tenth of its length, or solve the limb yourself (`cloche-legs.ts`, `formalin-rig.ts`).
- `effects` (optional, `Effects` in `scripts/levels/things.ts`): what it throws and lays on the floor in its own look (list the kinds in `draws`), and its sounds in `happen` (return `true` when nothing else should answer). Models once with `kit.thing(mesh, most)`; sparks and beams with `kit.quick`. Zones must show their real outline in ember while they warn, and fill as time runs out. Names of sounds are the files in `scripts/arena/sound/effects`; a `pace` of 0.5 to 1.6 makes new ones of old ones. Sounds that belong to seconds of an act go into a table of `Cues`, and `createActs` (`scripts/levels/cues.ts`) plays each once; ask `passes(second)` of what it answers for sparks and all else that comes once.
- What a body must know beside its act (where its feet stand in the fight, how it is bent) it says itself: `export const tells = (foe, w, k) => …`, and its `pose` finds that in `moment.own`; in the workshop there is none. No body looks into the world by itself. A boss that comes down on him from above says `export const leaps = true`, and the camera makes room.
- Fair: at least 0.6 s of warning, 0.7 for a boss, readable from the movement alone; after each attack an opening. A blow hurts where it is seen: `reach` equals what the arm covers in the picture. Damage 8 to 14 for enemies, 12 to 22 for bosses.

Tools:
```
node scripts/levels-views.mjs <folder> <n> flat                                  front, side, back at one scale, for compare-views.py
node scripts/levels-views.mjs <folder> <n> sheet --acts=windup,lunge --steps=6   a movement as a strip of pictures; more options at the top of the file
node scripts/levels-views.mjs <folder> <n> check                                 parts that come loose or sink into the ground
WRITE_SHAPES=<n> node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/shapes       after every change of the model or an act
FOE=<n> node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/shapes scripts/levels/creatures.test
MOTION=<n> node node_modules/vitest/vitest.mjs run --config scripts/levels/vite.config.ts scripts/levels/motion --reporter=verbose       jolts in m/s, act by act and from act to act, and how far standing feet slide
node scripts/levels-film.mjs <file.jpg> trial:<n> --count=12 --every=0.5 [--count-of=2] [--only=<attack>]     it fights him, in the game's own picture
node node_modules/typescript/bin/tsc -p scripts/levels/tsconfig.json             then mind only the lines about your files
```
Look at every picture you make with the Read tool, close up. A picture that nobody looked at proves nothing.

Done: both tests pass; `compare-views.py pair` is within 3% of the height in front, side and back, or each place left has a line under `settled`; every act has been looked at as a sheet; a trial film shows it fighting; `tsc` has nothing about your files.

## A level

Rules, `src/levels/places/<l>.ts`: a `Level`. The way (`path`, corners only, always on a floor or over a leap), `floors`, `walls`, `movers`, `leaps`, `gifts`, `beats` (one per row of the blueprint, `idea` in its words), and `rules` for what only this level does (`create` makes `w.own`, `step` runs in every step before anybody moves: set `w.movers[name].now`, `w.hero.slowed`, `hurt`, `shove`, `layZone`, `w.flags`, `w.off`). Tell the picture about one-time events with `w.events.push({ kind: "own", what: "…", … })`. `pilot` helps the playing machine where walking on and fighting is not enough: it must play by the same rules as a person and see only what a person sees.
- A beat ends when its nightmares are gone, or as `until` says. Gates are named walls that `first` and `then` add and remove; whatever closes behind him must be seen closing, and the way on must be shown.
- A fall must have a floor above it to return to; `open: true` only on edges that may throw him off.
- Nightmares arrive on floors, at least 4 m from him, inside what he sees or with a sound, and with space to move. They find their way only straight: give fights open ground, or walls that one slides along. `own` of an arrival is passed to its rules: which creature understands what is in the blueprint and in its file.
- Creatures are built at the same time as you: their tune and minds change under your hands. Build with what is there; a later round tunes the lengths.

Picture, `scripts/levels/places/<l>.ts`: a `Place`. `build` returns one `PaintMesh` for all that stands still, the `lamps` (`Glim`) and `shades` that light it, `bounds`, and `storeys` where floors lie above one another; `create` draws all that moves: movers, named floors and walls that come and go, scenery that passes, weather. `mood` and `sky` give it its own night (see `scripts/levels/mood.ts`). `scripts/levels/greybox.ts` draws the bare rules (`?grey` in the address, `--grey` for the film): what is drawn must lie where the rules have it, to 5 cm for whatever one stands on, hides behind or bumps into. `keeps` names walls that only the camera must stay out of, `giants` how much further it steps back before a boss here (all else about the camera is in `scripts/levels/camera.ts`), and `looks` a thing the camera turns to by itself while the mouse is still.
- Goal: the two pictures `<l>-play.png` and `<l>-map.png`. Same colours, same light, same shapes, each part recognisable by itself. Composition: in every part something large stands far ahead on the way and pulls him on. Things have the detail of the town (`src/ui/campaign/town/*.ts`: look at how houses, furniture and lamps are made there, and use its kits where they fit) and are never bare boxes: frames, mouldings, sills, bolts, cloth, clutter that tells who lived here.
- Light: warm islands in a cool night, darker where a fight is not. The banisher and nightmares must stand out against the ground: no clutter in the lanes, floors calm and middle in value.
- `PaintMesh`: every vertex has a paint id; `rounds` hold 200 at most and are not kept in a level, so round and small things get `map: FINE_STROKES`. `Skin.water` is not drawn: make water of your own (a moving thing or quads). At most 350,000 triangles in the still mesh; nothing that he can never see.
- Things that repeat (masts that pass, boxes on a belt, pigeons) are a `kit.thing(mesh, most)` put many times.

Tools:
```
LEVEL=<l> node node_modules/vitest/vitest.mjs run src/levels/levels                       plan, floors under the way, length, never stuck
node scripts/levels-film.mjs <file.jpg> <l> --part=2 --count=12 --every=3 [--grey]          the machine plays, a picture every 3 s
node scripts/levels-film.mjs <file.jpg> <l> --part=0 --shots='[{"eye":[0,3,-4],"at":[0,1,6],"fov":60}]'     your own cameras
node node_modules/typescript/bin/tsc -p scripts/levels/tsconfig.json                      then mind only the lines about your files
```
Parts of `--part` and `?part=` count from 0. Look at every picture with the Read tool, beside the concept.

Done: the level test passes; every beat of the blueprint is there and does what it says; every part has been looked at from his own camera and beside the concept; what is drawn and what the rules know agree; `tsc` has nothing about your files.

## Opening quickly

A level opens in 8 to 13 seconds in a browser that has nothing kept, and in about half of that the next time. Most of that is shaders.

- Windows compiles every shader twice: side by side when it is made, and then again, one after another, when it is first drawn, because each paints two pictures at once. A usual one costs 70 ms, one with much noise in it a second or more.
- The page begins on them while the level is still being built (`view.rehearse`, `soon` in `page.ts`). The spells come later, behind the title (`view.rest`).
- A shader that takes long goes into `early` of its place, so that it is begun first; see `heavyOnes` in `street-canvas.ts`.
- One text for things that differ little: a uniform, or a number in the geometry, and not a second shader. Creatures all share theirs.
- Functions are written out at every call, and loops of a known length at every turn. Call noise from one place, in a loop whose length is told by a uniform; see `ask` and `brush` in `street-canvas.ts`.
- Whatever is drawn in numbers and has none yet is readied with a stand-in triangle, so that it does not halt the picture when the first one comes.
- Pictures that the processor paints: what depends on the column only is worked out once for each column. Names of places in a `Map` are numbers and not text (`cornerKey`).
