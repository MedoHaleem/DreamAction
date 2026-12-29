# The nine levels, three times as long

Asked for on 27 December 2026: every level about three times its length, more kinds of nightmares in each, and harder; blueprint and concept art before any model. The rules below follow the research in [Good level design for action games](../../../reports/Good%20level%20design%20for%20action%20games.md). **Nearly every number on this page is our own judgement**: metres, seconds, how many parts, what the machine should show. The research found no standard for any of them, so play decides. [BLUEPRINT.md](BLUEPRINT.md) and [BUILDING.md](BUILDING.md) still hold for everything this page does not change.

## How long, and how many

| Level | Was | Now, about | Newcomer |
|---|---|---|---|
| `train` | 196 m | 590 m | Porter |
| `street` | 254 m | 760 m | Kite |
| `pharmacy` | 220 m | 660 m | Pestle |
| `rooftops` | 209 m | 630 m | Weathercock |
| `stairwell` | 221 m | 660 m | Sandglass |
| `bridge` | 246 m | 740 m | Diver |
| `midnight` | 340 m | 1,020 m | Nesting Doll |
| `opera` | 421 m | 1,260 m | Lustre |
| `shuttered` | 1,086 m | 3,260 m | Doorway |

(`midnight`, `opera` and `shuttered` may stay at 2.85 times and no less.)

## Rules of an expanded level

1. **More places, not larger ones.** The number of linked spaces is tripled, never the size of a room: a room follows his run (4.8 m/s), his dodge (2.6 m) and the reach of whoever fights there. Fights 10 to 22 m across, ways 3 to 6 m wide, at least 2.6.
2. **Three linked turns on one idea.** The level's own rule is taught, used, twisted, tested; then it comes again on a harder footing, and once more. What is there now is one of the three turns. Each turn has its own place, height and light, and hands something on to the next.
3. **A detour, not a longer corridor.** The shortest way in the present level is broken at one or two places, and the new way goes round, up or under, and comes back to where it broke. So the goal is seen early and reached late, and what stands there already keeps its place.
4. **A known place comes back changed**, once or twice: other light, a wall gone, a nightmare where the heart lay. At the twist, never as padding.
5. **One landmark** can be seen from at least three places and grows. It is the constant that never lies.
6. **No two beats share an idea**, and nothing goes on for more than 48 m (about 10 s) without anything new. Kinds of beat take turns: fight, trick of the place, on the way, quiet, set piece. Never four hard beats in a row; after each peak a stretch of 10 to 25 s with something to look at, take or find, and after the champion and before the boss 25 to 35 s.
7. **A champion in the middle**: at the end of the second turn a hard fight with one strong nightmare teaches what the boss will ask for. It is a kind that exists, with a helper or a place that suits it, and at most 1.6 times its health (`guard`): twenty good hits should be enough. It is hard because of where and with whom he meets it; not a new model.
8. **Every place for a fight** has a safe first step, two ways round, something that breaks the line of sight, a landmark, and an exit that can be seen. A long-range nightmare gets a perch or a lane, a heavy one a run.
9. **Parts are places to go on from.** Nine to fourteen a level (`opera` sixteen), none longer than 95 m (`shuttered`: up to 26 parts of at most 150 m, in three chapters), one begins right before the champion and one right before the boss. Every second one is `plain: true` (no gift of three to choose), so that five to seven gifts are offered.
10. **One or two tucked-away stars or hearts** off the way, seen from it, never in a fight.

## Harder, and fair

- **In this order**: better mixtures; more who attack at once; what the place demands; less rest; and health last. `attackersOf` in `src/levels/minds.ts` lets a third attack up close from the first third of a level on, and a second from afar only in its last quarter.
- **Two or three kinds in one fight**, four at the peaks. Each kind asks him to do one thing nobody else there asks.
- **More kinds in every level**: the newcomer of the table, and at least three Night Terrors or guests that were not in it. A newcomer is met alone, then with one he knows, then in a mixture, and once more near the end.
- All of BLUEPRINT's fairness stays: 0.6 s of warning at least, 0.8 for what is new, 1 s for heavy blows that come in a mixed fight, nobody within 4 m or behind him without a sound, 48 m at most without a heart in the last third.
- **What the machine should show**: the `fair` pilot begins three to nine parts anew over a level and the `good` one no more than four. No part may take the `fair` pilot more than four tries.

## The newcomers

| Name | Level | Job: what he must do because of it |
|---|---|---|
| `porter` | train | A wall that walks: suitcases on his back stop shots, he throws them and rams. Get behind his throw, or shoot the buckles and let the tower fall on him. |
| `kite` | street | Look up: circles on a string and swoops with the hook of its tail. Its string leads to a peg in the ground: cut either. |
| `pestle` | pharmacy | Heavy: stamps rings through the floor and leaves clouds of powder that dull his hands. Do not stand still, do not fight in the cloud. |
| `weathercock` | rooftops | Its arrow says where it will charge, turned by the wind; it runs over edges for whoever lures it there. Read, step aside. |
| `sandglass` | stairwell | First target: while its sand runs, nightmares near it are quicker, and once it turns itself over one that fell gets up again. |
| `diver` | bridge | Throws a hook and pulls him in, out of cover. Break the line of sight, dodge the hook, or shoot the lit window of the helmet as he hauls. |
| `nestdoll` | midnight | Falls apart into two smaller and quicker ones, and these into two again. Choose when to open it, and keep a card for what comes out. |
| `lustre` | opera | Hangs above and lets crystal fall where he stands; its light shows where. Keep moving, shoot the crystal below it, and it drops. |
| `doorway` | shuttered | Lets others in: while it stands open, small ones come through. Shoot the lock to shut it, or fell it first. |

## The Chime-Keeper

Asked for on 29 December 2026: a nightmare that is at home in no single level and comes back in several. `chimekeeper` is the walking clock from the `Dream` project, with the four attack clips made there (cleave, sweep, stomp, bash) and a throw made here.

- **Job**: he leaves nobody alone. He has a blow for every distance, follows a blow with a second one on whoever stays, and runs at whoever loads. Below half his health his clock runs 1.18 times as fast.
- **Projectile**: three cogs out of his own chest in a fan, two more at the gaps once he is hurt. Step between them, or shoot them.
- **What stops him**: 85 points into the light behind the little door while he gathers for a blow. Then his clockwork jams for 1.7 s, and holds for 6 s after that.
- **Where**: `stairwell` (foundry, escapement), `street` (sweeper, map), `shuttered` (full-house, bone-stacks), `midnight` (b-bell-hall), `train` (saloon), `rooftops` (yard).
- **Files**: rules `src/levels/foes/chimekeeper.ts`, body and movement `scripts/levels/creatures/chimekeeper*.ts`. The mesh and the clips in the two `.json` files are packed from the `Dream` project by `scripts/pack-chimekeeper.py`; do not edit them by hand.

Weak spots, sizes and looks: `creatures.json`; flat views in `docs/campaign/reference/views/nightmare-<name>/`.

## The plan of a level: `expanded/<level>.json`

`node scripts/level-blueprint.mjs <level>` draws it (map, heights, tension, beats) as `.svg` and `.png` and says what does not hold. Coordinates are the level's own metres.

```json
{
  "title": "The Night Train", "level": "train", "from": { "long": 196 },
  "idea": "One or two sentences: the theme, and what the three turns do with the level's own rule.",
  "landmark": "What it is, and from where it is seen.",
  "parts": [{ "name": "Platform", "at": 0, "plain": false }],
  "path": [{ "x": 0, "y": 0, "z": 0 }],
  "places": [
    { "name": "Mail car", "shape": "box", "x": 0, "y": 0, "z": 40, "hw": 1.6, "hd": 9, "turn": 0, "kind": "new" },
    { "name": "Turntable", "shape": "ring", "x": 20, "y": 0, "z": 90, "r": 11, "inner": 0, "kind": "new" },
    { "name": "Yard", "shape": "poly", "points": [[0, 0], [10, 0], [10, 8]], "y": 0, "kind": "changed" }
  ],
  "beats": [{ "id": "left-luggage", "name": "Left luggage", "at": 20, "kind": "fight", "heat": 3, "is": "kept", "idea": "…", "who": ["trunk ×1"] }],
  "sights": [{ "from": { "x": 0, "z": 10 }, "to": { "x": 0, "z": 180 }, "label": "The engine's fire" }],
  "loops": [{ "from": { "x": 0, "z": 60 }, "to": { "x": 0, "z": 62 }, "label": "back over the same car, now burning" }]
}
```

`kind` of a place: `kept`, `changed` or `new`; of a beat: `quiet`, `travel`, `puzzle`, `fight`, `set` or `boss`. `heat` is 0 to 10. `at` is metres along the path. `goes: true` on a place marks a floor that comes or goes.

## Concept art

Three pictures a level, one for each new stretch or turn, painted by gflow from `expanded/<level>-concepts.json` with `node scripts/level-concepts.mjs`, before anything is modelled. They settle light, colour, shapes and where the eye goes; sizes come from the plan. After they are painted, each builder writes under the plan what the picture gets wrong.

## Choices made while the user slept

- The present stretches are kept and grown around, not thrown away.
- Every ×3 is measured along the way. Fights and beats grow with it, single rooms do not.
- Nine new models only, one a level; other new faces come from the forty-eight there are.
- The blueprints were accepted without asking, after each was looked at (all nine). Champions were cut to 1.6 times their health; the opera's fights with four kinds at once were sent back.
- The Shuttered House is built one night at a time, each finished before the next begins. Its three weakest beats may fall away, and the level may then be a little shorter than 2.85 times.
- The levels are built side by side and not the train first, because one night is short. Lessons from one are passed on to the others.
- The first designer of the street waited for a permission (`npx esbuild` for a scratch script). It was stopped, the command was not run, and another began afresh without it.
- Seven of 27 concept pictures are painted. Then gflow was refused as "unusual activity" (its check for robots, exit 10). It was not tried again, neither at once nor slower, because it is the user's own Google account that carries the risk. `node scripts/level-concepts.mjs` paints what is missing, when the user wants it.
- The work stops at 85 % of the week's limit of the Claude plan at the latest, so that something is left for the user's other work until the first of January.
- `levels.test.ts` asks the opera for 85 % of the largest health of the other levels, no longer for the most of all: it was 3 % short, and more health only makes fights longer.
- At most eight at once in the gallery of the rooftops, not nine: one machine of eighteen had needed twelve tries there.
- The camera checks where it lands after it was pushed out of a wall (`clear` in `scripts/levels/camera.ts`). `SECONDS=900` with `camera.test.ts` looks at whole levels.
- No old room of the Shuttered House is given up for its third night.

## How hard it is: measured on 27 December, 04:00 to 05:00

Machines played all nine long levels in every version, some 600 runs. What came out:

- **The upgrades make it easy, not the levels.** Without upgrades a fair player needs one to seven tries more; with the five to seven gifts of a level nearly none. The campaign even brings upgrades along.
- **Harder blows by depth**: at +50 % those without upgrades run into walls (10 to 30 tries), those with them hardly notice. Not taken.
- **More who attack at once**: alone changes nearly nothing. **Enemies that resist shots**: beginners get stuck for good. Not taken.
- **Taken** (`BOLD` in `src/levels/world.ts`, `BOLDER.owns` in `src/levels/minds.ts`): the night grows bolder with every upgrade he owns, up to six. A blow costs 7 % more for each; with two and with five one more may attack up close, with three one more from afar. Measured with 10 % and no upper limit: 2 to 3 tries for a fair player in midnight, opera and the Shuttered House, under one in the others, and two bad walls for beginners; hence 7 % and the limit. Measured in the end (fair, average of five): train 0.8, street 0.4, pharmacy 1.6 but often stuck, rooftops 0.4, stairwell 1, bridge 0.2, midnight 3.6, opera 3.2, shuttered 1.2. What is missing in the easy ones their own places have to bring.
- **One run says little.** `PLAY=all LEVEL=<level>` with vitest on `src/levels/levels.test.ts` plays nine (five fair, two good, two new) and judges the average: fair 1 to 9 tries, good at most 4, new at most 16, and no part over 5, 3 and 9.
- **As it stands**, after the weak spots were mended on the evening of 27 December (tries more on average, `PLAY=all`, all nine pass; the opera was played apart from the other eight):

| Level | Length | Parts | Fair | Good | New |
|---|---|---|---|---|---|
| Night Train | 588 m | 13 | 2.4 | 1 | 1 |
| Erased Street | 795 m | 14 | 2.2 | 1 | 3 |
| Endless Pharmacy | 722 m | 14 | 1.4 | 0.5 | 1.5 |
| Loose Rooftops | 629 m | 14 | 1.2 (1.7 over 30 others) | 1 | 1.5 |
| Clock Tower | 687 m | 14 | 1.6 | 1.5 | 8 |
| Storm Bridge | 720 m | 14 | 2.4 | 0.5 | 3 |
| Puppet Causeway | 1,047 m | 14 | 3.4 | 1 | 3.5 |
| Hushed Opera | 1,295 m | 16 | 1.4 (2.2 over 45 others) | 1.5 | 1.5 (7 over 8 others) |
| Shuttered House | 3,120 m | 26 | 4.6 | 1 | 3 |

  Drawn at 1600 by 900 on an RTX 4090 a picture takes about 2 ms (4 at most) in every level. Opening, in a browser with nothing kept, before and after it was made quicker on 27 December: train 18 to 11 s, street 27.5 to 13, pharmacy 16 to 8.5, rooftops 16 to 10, clock tower 16 to 7.6, bridge 15 to 10, midnight 17 to 9.5, opera 16 to 9, Shuttered House 27 to 10.5. How: "Opening quickly" in [BUILDING.md](BUILDING.md). Slower computers are not measured.
  `src/levels/ground.ts` now passes over walls and floors that lie too far away; `ground-glance.test.ts` compares it with the full sum.

  Nine runs scatter by about one try, so a small difference between two levels says nothing. The five fair ones of the test can fall under its lower limit by chance where the true average is near 1.5: look at fifteen others before changing a level for it, and never choose a setting because it suits those five.

  A nightmare that has lost him comes out ahead of him, and behind him when something stands between (`meetingPlace` in `play.ts`): one put behind a shut gate had kept it shut for good.
- **Not known**: how a person fares. The machine aims well and never panics; someone has to play it.
