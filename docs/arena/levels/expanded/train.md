# The Night Train, three times as long

Level 1. The train will not wait, and a second one without a lamp robs it of the way.

![Blueprint: map, heights, tension and beats](train.svg)

## The idea

What sticks out of a train at full speed is hit. The level says this three times, each time on a harder footing.

1. **His own train, by lamplight.** Signal arms sweep the roof, one lane after the other. Then a dark twin comes up beside him, and its hook takes the van over which the way went on.
2. **Back through the dark twin.** The same carriages in the wrong order and without light: mail, sleepers, mourning. Through the first door again he comes home, and his own carriage has burnt out meanwhile. Under the roof that he ran over he reaches the place where the way broke off.
3. **Too fast, and on fire.** The station rushes past once more. The twin comes back burning, low bridges sweep every lane at once, and on the jib of a crane it is he who sticks out.

The engine's fire at the head of the train is the landmark: small from the first roof, along the whole side of the train from the burnt stairs, large from the last deck of the twin, and then he stands before it.

## The concept pictures

| | Taken | What it gets wrong |
|---|---|---|
| ![The dark twin](train-dark-twin.jpg) | A warm roof beside a dark one, each on a line of its own, a mast with a lamp between them, the red fire far ahead | The lines bend; here they run side by side. The brake van hangs in the gap; here the hook sets it down beside the dark roof |
| ![The burnt carriage](train-burnt-carriage.jpg) | Charred ribs under the open sky, embers along the walls, a free run down the middle, a bright doorway as the exit | The Porter throws a case. Here he only rams |
| ![The crane](train-crane.jpg) | The riveted table, the jib with its rungs, a mast struck in sparks, black tanks with amber wheels | The jib points up. Here it slopes down to the tanks, and a counterweight goes round behind it |

## The parts

588 m, 3 times as long as before; 13 parts, 35 beats (24 of them new), 14 kinds of nightmares.

| | Part | Metre | Gift | New in it |
|---|---|---|---|---|
| 1 | Platform | 0 | | |
| 2 | Passenger carriage | 33 | yes | |
| 3 | Roof run | 68 | | The other train steals the van |
| 4 | The dark train | 119 | yes | The Conductor across the gap; the Porter; the mail hook |
| 5 | Night sleeper | 168 | | Curtains; the emergency cord; the Bell-Shroud among coffins |
| 6 | Burnt carriage | 218 | yes | The Head Porter |
| 7 | First class | 258 | | One door too many; hatches from below |
| 8 | Dining carriage | 315 | yes | |
| 9 | Goods wagon | 346 | | |
| 10 | Open wagon | 370 | yes | The station again; the burning saloon; wheels on an amber pin |
| 11 | Leaning car | 433 | | A floor that leans; the car that nobody pulls |
| 12 | Burning roofs | 477 | yes | Low bridges; the crane turns; the jib; steam on the tanks |
| 13 | Engine | 570 | | |

Two stars are tucked away: behind the wire of the parcel cage, and out on the buffer of the last deck. In the last third the next heart is never further than 48 m.

Coordinates are in `train-plan.ts` and `train-line.ts`, what happens in `train-beats.ts`, how in `train-run.ts`, `train-twin.ts`, `train-fire.ts` and `train-crane.ts` (all in `src/levels/places/`). The picture is in `scripts/levels/places/train*.ts`.

## What differs from the plan

- **The twin does not drift nearer and further.** Masts stand between the lines every 78 m, and a lamp over each leap is gold while the next one is far enough away. The same masts strike the jib. One rule instead of two.
- **The ramp to the roof** comes down only when the fight below it is over, so nobody runs out of it.
- **The leaning car** leans with its floor only; its roof is flat, and casks roll across in lanes.
- **The holes in the burning roof** have a step, so that he gets out again.
- **The crane** turns by four jerks, not evenly: each has its warning. Its jib stays lifted until it has come round.
- **The Head Porter** throws nothing and has a Sootling and three trunks as helpers.
- **The smoke** burns whoever stands in it, but does not catch fire.
- **Later arrivals come out some 5 m from him**, before him and behind him by turns (`train-near.ts`).
- **While he meets the Stoker**, two shots look at him from where the crew car stands, and leave it out of the picture.

## The ten rules of an expanded level

| Rule | Holds | |
|---|---|---|
| 1 More places, not larger ones | mostly | Twelve new places. A train is 8 m wide, less than the 10 m asked for |
| 2 Three turns on one idea | yes | |
| 3 A detour | yes | The way breaks at 100 m and is whole again at 300 m |
| 4 A known place comes back changed | yes | Van and passenger carriage burnt; the station rebuilt |
| 5 One landmark | yes | |
| 6 No idea twice, and rests | in part | See below |
| 7 A champion in the middle | yes | The Head Porter; he feels 58 % of a shot |
| 8 Fights with two ways round | mostly | Narrow in first class and between the bunks |
| 9 Parts | yes | The longest is 94 m |
| 10 Tucked-away gifts | yes | Two |

**The rests.** The machine, which never stops to look, has 25 to 31 s before the Stoker (asked: 25 to 35), 13 to 17 s before the last third, and only 7 or 8 s after the Head Porter. A person will take longer there, for a view along the whole train and a star lie on the way, but nobody has measured that.

## What the machine measured

Nine runs over the whole level, all of them won and none stuck (`PLAY=all LEVEL=train`, 27 December, before the weak spots were mended; the numbers since then are in `progress-train.md`):

| Machine | Runs | Seconds | Tries more, average | Where |
|---|---|---|---|---|
| fair | 5 | 548 to 665 | 1.2 (0 to 3) | Burnt carriage 3, leaning car 2, open wagon 1 |
| good | 2 | 598 and 614 | 0 | |
| new | 2 | 673 and 791 | 3.5 (2 and 5) | Leaning car 4, open wagon 2, engine 1 |

It fells 86 to 109 nightmares. The still picture has about 404,000 triangles (650,000 are allowed).

## Known weaknesses

- One run says little: over fourteen fair runs the tries more lie between 0 and 6.
- The Stoker is touchy for beginners: small changes moved one run from 1 try to 14. A heart now lies on the tender, he feels 92 % of a shot, and he waits longer between two attacks while the player is nearly out.
- Nobody has played it but the machine.
- The Porter fights three times and the Conductor five times.
- `train-moving.ts` and `train-cars.ts` are longer than the 500 lines a file should have. They were before.
- Sayed says in the campaign that he looked for the brake and there is none. In the dark twin an emergency cord slows the train for a moment. It never stops it, but the two rub against each other.
