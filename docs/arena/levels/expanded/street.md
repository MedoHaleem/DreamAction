# The Erased Street, three times as long

![The fourteen parts](street-parts.jpg)

**The idea.** Things are rubbed out and painted. First the white takes things away from him: cover, a street, a bridge. Then he does it himself, among pails, lime and turpentine: he gives a house back and washes a floor away. At last it is he who is rubbed out: without colour, whoever hunts by colour does not see him, but his shots hardly count.

**The blueprint**: [street.svg](street.svg), drawn from [street.json](street.json). 795 m (it was 254), 14 parts, 38 beats, 13 kinds of nightmares and the boss among them. The old stretches and the boss's place keep their coordinates; the way breaks off at the bridge and at the gate of the yard, and comes back to both.

**Landmark.** The lamp of the coffee house, the one thing that is never erased. It hangs on a mast over the roof: small in the bare white at the start, before anything is painted; through the open gate; from the yard with only its chalk; over the last square.

## The parts

| | Part | Metre | What it brings | What changes the whole picture |
|---|---|---|---|---|
| 1 | The white | 0 | Bare canvas, a street painted before his feet | The first Blank wipes the lamp post away |
| 2 | Parked cars | 38 | Cover that is taken stroke by stroke | The white leaps ahead, and he runs |
| 3 | Small square | 97 | Hounds round the fountain, four pails | He paints the bridge, and one stroke takes it back |
| 4 | Behind the fronts | 131 | House fronts on laths, a limed court | They fall over him; he stands where the window lands |
| 5 | Dyers' yard | 164 | Twelve vats, the only light; hooks over them; the first Kite | Pails give a house back, piece by piece |
| 6 | Rubbed-out house | 254 | A ceiling of his own, a floor of wet paint | Turpentine washes the floor away, for good |
| 7 | White square | 347 | The square again, in pencil. **Champion** | A Blank is seen by its steps, until it wears paint |
| 8 | Laundry alley | 427 | Shadows on sheets | The sheets fall |
| 9 | School yard | 431 | Chalk dogs on leads | The gate opens on nothing but white |
| 10 | The school | 506 | A register, a sponge, forty desks, a laboratory | He loses his colour, and can choose to |
| 11 | Map room | 575 | A floor that is a map | Provinces fade and are gone; the river stays |
| 12 | School roof | 639 | Two Kites that cross; a stair in pencil | The stair is drawn before him and rubbed out behind him |
| 13 | Only the chalk | 708 | The yard again: gone but for its chalk | He walks on the leads of the dogs |
| 14 | Coffee house | 767 | Terrace, two cups, the Empty Chair | The white leaves him a round square |

**The champion** is a Blank on bare canvas (`guard` 0.65). Dark steps, a stroke's square in amber and a sound tell of each blow at least a second before it falls. Under a pail it wears the paint for eight seconds, and every shot counts in full.

**Without colour** he is drawn in pencil. Photographed at 0, 0.5 and 1 before the tall windows and in the darker class room: he stands out from white panes as well as from dark walls, by his outline and his folds. Seen from the front his face then has no features at all, only its outline. In the yard he always has his colour, so he never stands colourless on bare canvas.

## The concept pictures

They were not painted. Their texts in [street-concepts.json](street-concepts.json) were the brief. What was taken and what differs stands under `pictures` in the plan.

## What differs from the first plan

The list is under `differs` in the plan. What matters most: the part of the rubbed-out house begins on its first floor; two hearts instead of eleven, for each new part heals; from the vats on nearly every fight has a second wave, which comes out near him when few of the first are left.

## EXPANSION's rules

| Rule | Holds? |
|---|---|
| 1 More places, not larger | Yes |
| 2 Three turns on one idea | Yes: things are wiped (to 131 m), he wipes and paints (to 431 m), he is wiped (to the end) |
| 3 A detour | Yes, twice: from the bridge round behind the houses, from the gate through the school |
| 4 A known place comes back changed | Yes: the square in pencil, the yard with only its chalk |
| 5 One landmark | Yes, the lamp; houses hide it from the catwalk, from the school and from its roof |
| 6 No idea twice, nothing longer than 48 m | The longest without anything new is the way through the white square, `own`, about 43 m |
| 7 A champion in the middle | Yes, at 352 of 795 m |
| 8 Every fight has a safe step, two ways round, an exit in sight | Built to it and judged by eye, not measured |
| 9 Parts to go on from | Yes: 14, the longest 93 m |
| 10 Tucked-away gifts | Yes: behind the third front, behind the last desks |

## What the machine measured

`PLAY=all LEVEL=street`, with the final rules: every run won, never stuck.

| Player | Runs | Tries more | Seconds | Health lost |
|---|---|---|---|---|
| fair | 5 | 5, 2, 1, 2, 1 (2.2) | 621 to 701 | 494 to 974 |
| good | 2 | 1, 1 | 616 to 621 | 456 to 642 |
| new | 2 | 3, 3 | 726 to 766 | 1,131 to 1,167 |

No part took more than two tries in any run. Of the 19 tries more, 15 lie in parts 5 to 12 and four in the last part, all of those a beginner's. Eight runs without upgrades (`street-beats.test.ts`) are won too. Eight more beginners won as well, but before the last two small changes (arrival places chosen earlier, the door that falls shut). The still scenery has 404,574 triangles (650,000 are allowed).

## What is missing

- No person has played it. The machine aims well and never panics.
- Nine runs scatter. While it was tuned, small changes moved the fair average by one try either way.
- The three concept pictures were never painted, so the places were held against words only.
- "Everybody out" was a wall with seven nightmares at once and is measured with six.
- His face without colour has no eyes and no mouth. That is the shared painter of people, not this level's; whether it is wanted is open.
- Sounds were not listened to; they are the sounds that existed already.
- Three picture files are longer than 500 lines: `street-moving.ts`, `street-canvas.ts`, `street-houses.ts`.
