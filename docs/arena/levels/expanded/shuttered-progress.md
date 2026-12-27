# The Shuttered House: how far it is

**Joined and running** (what the game loads): the old house, 1,086 m, 6 parts, 24 beats. Its plan is now in three files that hold what
one held before: `shuttered-base.ts` (heights, shapes, walls round a room), `shuttered-way.ts` (the path and its marks `S`) and
`shuttered-plan.ts`. Nothing about play has changed yet; its 8 own tests pass.

**Lying beside it, imported by nothing yet**: `shuttered-corridor.ts`, `shuttered-attic.ts`, `shuttered-laundry.ts`, `shuttered-letting.ts`
(floors, walls, movers, leaps and numbers of night 1).

**Half finished**: night 1 is built in a full copy of `src` and `scripts`, so that the joined files stay as they are:
`C:/Users/Medo/AppData/Local/Temp/claude/s/336026679574/scratchpad/work` (its `node_modules` is a link to the real one: never delete that
folder recursively). Only when tests and `tsc` are clean there do the files come over, those that others import last.

| Step | State |
| --- | --- |
| Night 1: way, openings in the old walls | written in the copy |
| Night 1: rules (`shuttered-night-1-rules.ts`, `shuttered-marks.ts`) | written in the copy, not played yet |
| Night 1: beats and parts (`shuttered-night-1.ts`) | being written |
| Night 1: grey play, own tests | open |
| Night 1: picture | open |
| Night 1: joined | open |
| Night 2, night 3 | open; the plan is in `shuttered.json` |

**Known**: `levels.test.ts` fails for this house until night 3 is joined (length, seconds, parts). The old house also gets stuck in it with
seed 1 in the Wax Chapel: a mourner flies below the chapel stair, where nobody sees it. The new rule `strays` brings such a one back.

**Pictures**: no concept art comes tonight. The three texts in `shuttered-concepts.json` are the brief; `bridge-tube.jpg` and
`pharmacy-great-scales.jpg` show the standard: warm pools round the lamps, a lit way out in the distance, ember only for threats.

**03:05** Night 1 grey: way, doors, rules, beats and parts hold together in the copy (`tsc` clean, 14 own tests pass, 8 old ones among them).
The house is 1,727 m there: night 1 (1,046 m) and the old rest. The fair machine wins seeds 1 and 2 in about 1,200 s. Two doors were added to
the plan so that nobody can run past a fight and then find nothing ahead: one after the telephone, one after the rope loft. Next: the picture.

**03:20** Night 1 picture: models for all rooms (`scripts/levels/places/shuttered-doors.ts`) and the upstairs (`shuttered-upstairs.ts`) written in the copy; washing rooms, rooms to let and what moves still open.

**The Doorway is finished** (rules in the opening comment of `src/levels/foes/doorway.ts`; its files are not mine: what looks wrong goes to the
coordinator). Used so far: `sleeps` (the eighth door), `stays` + `waits` + `letIn` (the landing, on each inhale). Night 2 wants `turns` ("Two"),
night 2 or 3 `hollow` (the bell behind three doors). At most 3 guests at once and 5 in all for each, fewer in a group. To look at in the film of
each use: do shots at a shut door look and sound as if they bounce off, does the open moment invite him, do `sleeps`, `stays`, `waits`, `turns`
and `hollow` look right? None of these has been seen in a level before.

**03:30** Night 1 picture stands in the copy: 240,000 triangles before the last additions, first round of photographs looked at, second under way.
**When a night is joined**: only `shuttered*` files go from the copy into the checkout, never `scripts/levels/page.ts` or anything else of others
(`pull.sh` beside the copy fetches theirs). Then run `node scripts/campaign-smoke.mjs`; with the old house it passed at 03:20. If setting or boss
no longer fit `docs/campaign/STORY.md`, tell the coordinator and leave that file alone.

## 03:40 Night 1 is joined (safe stop for the limit)

**Joined in the checkout**: all of `src/levels/places/shuttered*.ts` and `scripts/levels/places/shuttered*.ts` (26 files), changed over in one step.
The house is now night 1 (new, 1,046 m) and the rest of the old house: 1,727 m, 12 parts. What was there before lies in `<scratch>/before-033227`.
**Checked in the checkout after joining**: my 15 tests pass, both `tsc` runs say nothing about my files, `campaign-smoke` passes in 54 s
(it plays only the last part of a dream and the boss). 248,542 triangles, 711 lights.
**Checked in the copy, same files**: fair seed 1 won in 1,247 s with 3 more tries, fair seed 2 in 1,104 s with 1, good seed 3 in 1,022 s with 0;
never stuck, 0 falls. The tries were all in the old Shaft Lift and Kept Bed (the boss), none in night 1. The runs differ from the ones before the
Doorway was finished (one more try in the Dressmaker's Bill then).
**Fails until nights 2 and 3 are there**: `LEVEL=shuttered … levels.test`, two tests: length (1,727 of 3,095 m) and seconds (1,247 of 1,846).
They stop at the first thing that is wrong, so what they ask after that (parts of at most 150 m, for one) is not known to pass.

**Half done, night 1**: a last look at the two mends made after the last photographs (sky at the ends of the missing floor in the attic, thinner
glow on the gate) and at the doors in the Doorway's blue; bells, handles, coats and wet portraits have not been looked at in play.
**Private copy**: `C:/Users/Medo/AppData/Local/Temp/claude/s/336026679574/scratchpad/work`; `../pull.sh` fetches what others changed,
`../join.sh` brings my files over and keeps what was there. `shuttered-dbg.test.ts` in it is only for measuring and stays there.

**Next step**: 1. that last look at night 1. 2. split the old parts that are longer than 150 m. 3. night 2 (1,046 to 2,007 m), whole, in the copy:
rules, grey play, picture, join. 4. night 3. 5. `"pictures"` in the plan, blueprint, `shuttered.md`.
**The Doorway, seen in play**: on the landing (`stays`, `waits`) it opens, teeth come out, it reads well. In the eighth door (`sleeps`) it wakes,
backs up and knocks, but fell after about 16 s without a guest in any of the photographs (one every 2 s): look whether it ever opens there.

## 05:25 Night 1 mended after the notes, and joined

**Joined**: a landmark and a colour of its own in each part of night 1 (`shuttered-landmarks.ts`), furniture in groups that he walks round
(`shuttered-furniture.ts` where, `shuttered-furnished.ts` how it looks), wall papers and floors per room (`shuttered-shell.ts`). On a sheet of small
pictures parts 1 to 10 can now be told apart; the old rooms from the ash rim down to the wells cannot yet: they get theirs with nights 2 and 3.
The old parts are split: 17 parts, none longer than 150 m.
**Stuck places**: whoever ran back round a corner lost his place on the way (`w.s`), and then neither machine nor nightmares knew where to go
(`the-mangle`); `finds` in `shuttered-rules.ts` looks for him again. In `let-in` the house slams the eighth door too once nobody else is left.
**The Doorway with `sleeps`** does open and let its guests in; it only fell too soon. It now has a guard of 0.75.
**Checked after joining**: 17 own tests, `tsc`, `campaign-smoke`. `PLAY=all` runs next.

## 05:57 Night 2 joined

**Joined**: the whole second night (1,048 to 2,009 m): palm house, dark room, chapel of keys, hall of locks, confession row, robing room, listening gallery,
the ward, the vestibule again, north gallery, operating theatre, jars, tubs, cold plunge, needle bath, great drain, the ward the wrong way round, the night
nurse, the vapour dome, boots. The house is now 2,501 m in 23 parts: night 1, night 2, and the old rooms from the ash rim down to the boss.
Where: `shuttered-keys.ts`, `shuttered-bath.ts` (rooms), `shuttered-night-2.ts` (beats), `shuttered-night-2-rules.ts`, `shuttered-night-2.test.ts`;
the picture in `shuttered-keys-rooms.ts`, `shuttered-bath-rooms.ts`, `shuttered-night-2-moves.ts`.
**Checked after joining**: 26 own tests, both `tsc`, `campaign-smoke`. From part 9 on: fair 1 and 2, good 1, new 1 won, never stuck, 1 0 0 1 tries more.

## 06:40 The rooms below, the fights, and what night 3 needs

**Joined at 06:18**: a landmark, a colour and a light of its own for every old room from the ash rim down to the lift (`scripts/levels/places/shuttered-deep.ts`),
denser fights. One moment of each of the 23 parts was photographed from the checkout: every row can be told from the others.
**Joined at 06:38**: ten more nightmares in fights that cost nothing, three hearts fewer, and a mend: who ran back out of the chapel to the storey above was looked
for on the wrong storey (`finds` in `shuttered-rules.ts`), and one run (new 1) stood still there. It has a test now.

**Night 3 is not begun in code.** Its plan stands in `shuttered.json` as it was (from `wet-stair` on, 2,007 to 3,173 m), the pictures in `shuttered-concepts.json` (`ossuary`). It needs:
1. The rooms: `shuttered-<name>.ts` in the way of `shuttered-bath.ts`, a `Stretch`, spread into `shuttered-plan.ts`. The plan lets it pass where the old
   rooms are now, so decide first which of them stay; their pictures are in `flue`, `linen` of `shuttered-rooms.ts` and in `shuttered-deep.ts`.
2. The way and its marks in `shuttered-way.ts` between `ramp3` and `yard`, beats like `shuttered-night-2.ts`, rules like `shuttered-night-2-rules.ts`.
   The boss and his place stay as they are.
3. The breath that looks for him, the leap on the breath, the great lung (the small one in the dome teaches it), the quiet of 28 s before the boss.
4. Then `LEVEL=shuttered` in `levels.test.ts` can pass: length (2,502 of 3,095 m) and seconds (some runs are quicker than 1,846) fail until then.
**Also open**: `"pictures"` in the plan; the blueprint shows the plan, not what was built (two doors and a glass wall more, furniture, no night 3); the tall nurse behind the table in the theatre.

## 06:52 Night 2 is finished and joined; waiting for an answer before night 3

**Checked in the checkout**: 27 own tests, both `tsc`, `campaign-smoke`; whole house played by nine machines: all won, never stuck, tries more
fair 2 0 4 2 2, good 0 1, new 4 2, at most 3 in one part. `LEVEL=shuttered` in `levels.test.ts` fails on length and on seconds only as far as it gets (it stops at the first fault).
`shuttered.md` is written, `"pictures"` is in the plan. The deadline is lifted: night 3 comes next, when the coordinator says so.

## 08:55 Night 3 is joined

**Joined**: the third night (2,030 to 3,120 m) with every old deep room in its old order, and two new rounds between them. New files: `shuttered-lung.ts`, `shuttered-bells.ts`
(rooms), `shuttered-night-3.ts` (beats), `shuttered-night-3-rules.ts`, `shuttered-night-3.test.ts`; the picture in `shuttered-lung-rooms.ts`, `shuttered-bells-rooms.ts`,
`shuttered-night-3-moves.ts`. The whole house: 3,120 m, 26 parts, 88 beats, 27 kinds, 380 arrivals.
**Checked in the checkout**: 35 own tests, both `tsc`, `campaign-smoke`; two moments of every part photographed before the last small changes (candles in the chapel, warmer light in the ossuary:
those were photographed in the copy, same files); the boss's entrance filmed (`levels-meet.mjs`), as it was.
**Checked in the private copy**: `PLAY=all LEVEL=shuttered` passes, with the quicker `ground.ts` that `requests-shuttered.md` asks for. With the shared one nine plays do not fit into 900 s.
`LEVEL=shuttered` without `PLAY=all` passes in the checkout as it is (557 s).
**Open**: that request, for whoever owns `ground.ts`. Left out of the plan: see `shuttered.md`.

## Weak spots mended (27 December 2026)

- **The Dry Well**: it was there. Four arrivals fewer, at most five at a time in the court (`shuttered.ts`), the confessor of the first bell 2 s later. The part alone, fair: 0.90 tries more, worst 6 in 30 plays, became 0.33, worst 4 in 40.
- **Three stretches without a beat** (they were 75, 65 and 60 m): `empty-chair` (a wheelchair rolls by itself), `standing-sheet` (a sheet stands upright and falls as he comes), `six-doors-below` (six fire doors are thrown open one after the other below him, each with a jump of red light). 91 beats. The blueprint still names twelve stretches of 49 to 58 m.
- **The mattress hill and the bearers' tunnel** (`shuttered-bells-rooms.ts`): banks of mattresses on both sides of the way over the heap, and side tunnels with stretchers and name plates. The floor is as it was; the two banks stand in the rules as walls (`BANKS` in `shuttered-bells.ts`). Seen in pictures. 758,320 triangles.
- **Arrivals**: 380 became 345 (9 % fewer): late ones that brought no new kind. The first cut to 339 made the house 1.7 tries easier, so seven heavy ones came back, and one more `tucked` left "The Ward, the Wrong Way Round", where a good machine took up to 4 tries before and after the cut (now worst 2 in 60 plays).
- **Traps found on the way**: the general rule for the lost (`play.ts`) puts whoever has lost him five metres further along the way, even behind a gate that is still shut; then he waited up to 90 s at the gate with nobody to shoot. The house now fetches them back after 4 s (`strays` in `shuttered-night-1-rules.ts`, with a test). Three more held only the machine: it fled past the steam cocks, it stood in a corner of the last bell's hall, it stood too far from the flue wheels.
- `PLAY=all` passes in eleven to sixteen minutes, now with the shared `ground.ts`: fair 6 2 4 7 5, good 2 0, new 4 2, never stuck. Over twelve fair seeds 4.4 on average, the old house 4.0. `campaign-smoke` passes.
- Tried and dropped: letting late arrivals come sooner. It made the house hardly harder, but a flawless play lasted only 1,835 s, and the test asks for 1,846.
- **Open**: one play of The Six Flues in forty took 10 more tries (before: worst 2; the average is the same, 0.45 and 0.42). No person has played it by hand.
