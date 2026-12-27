# The Endless Pharmacy, three times as long

He has the number, but not the prescription; then the prescription, but not the medicine. One rule, three times: **the shelves move.** First as they like, and he waits. Then it is he who moves them, and he seeks. At last they move only when he does not look, like those who wait there, and he collects.

![Blueprint](pharmacy.svg)

The plan is [pharmacy.json](pharmacy.json); `node scripts/level-blueprint.mjs pharmacy` draws it again. Only one of three concept pictures was painted; the other two were held against their text in [pharmacy-concepts.json](pharmacy-concepts.json). What each gave stands in the plan under `pictures`.

![The great scales](pharmacy-great-scales.jpg)

## The parts

722 m, 42 beats, 14 kinds of nightmares with the boss.

| | Part | From | What is new there | Who comes |
|---|---|---|---|---|
| 1 | Street door | 0 m | as it was | nobody |
| 2 | Waiting hall | 18 m | higher, with a gallery he cannot reach yet | Queuers |
| 3 | Long aisle | 52 m | a grille asks for his prescription; a shelf beside it rolls away | Blister |
| 4 | Rolling stacks | 106 m | a hand wheel sends the gap elsewhere and crushes who is in it; two stairs on rails | Queuers, Clack-Dummies, Blister, Phoropter |
| 5 | Tube hall | 182 m | valves fire capsules across the hall; a slide full of pills | Ear-Horn, Mouth-Bellows, Queuers, Clack-Dummy |
| 6 | Laboratory | 222 m | the first **Pestle**, alone; bottles that drip in rows; nine bell jars | Pestle, Silver-Cloches, Blister, Clack-Dummy |
| 7 | Great scales | 268 m | a shot at the catch throws over whoever stands on the pan | Champion: a Pestle of three puffs; Blisters, Cloche, Clack-Dummy |
| 8 | Behind the windows | 309 m | the staff's passage; the hall by night, and all of them face him | Whisper-Grille, Queuers, Clack-Dummy |
| 9 | Shelf tops | 403 m | over the hall and the aisle, a leap, shelves that part under his feet | Blisters, Stare-Walls, Phoropter |
| 10 | Conveyor store | 477 m | as it was; its far gate is frozen | Phoropter, Formalin, Queuers, Clack-Dummy, Blister |
| 11 | Glass house | 527 m | amber taps let it rain powder and puddles away; poppies that make him slow; a loft of bundles | Pestle, Formalin, Blisters, Clack-Dummy, Attic-Swaddler, Queuers |
| 12 | Watched shelves | 599 m | shelves that open only behind his back | Queuers, Night-Nurse |
| 13 | Cold room | 635 m | reached through a duct of ice; a Pestle in the dark | Queuers, Night-Nurse, Pestle, Clack-Dummy |
| 14 | Round counter | 677 m | he rings the bell himself | The Wrong Name |

The landmark is the green cross over the round hall. A small one like it blinks over the shop. He sees the great one through a window in the roof of the store, through the long window at the end of the shelf tops, from the glass house and the poppies, and through the dome, where it has stopped blinking.

## Where it differs from the plan

- The pump and the capsules are shots along a line, not bodies that roll through the hall.
- The crowd in the turned hall steps nearer when he looks away, but on a leash: the lane never shuts.
- The way up is the tall shelf that falls, as planned; it is 7.7 m long and comes to lie against the stump of a ramp, which spans the rest.
- One catch in the middle of the beam serves both pans. The pans lie on the floor.
- The cloches run under the tables.
- Before the boss nothing is locked: he looks as long as he likes, and rings.
- Doors shut behind him once he is through. Whoever has lost him for seven seconds comes out near him, in his sight, so that no beat stays open.
- In the two windows inside the house the cross is a trick: it is drawn small and close, on the line from his eye to where it stands. Over the shelf tops it hangs lower than the real one, or the roof would hide it.
- Mariam's window is no picture in the haze: it is a house outside the panes, straight ahead on the way in, and the haze drifts before it.

## The rules of [EXPANSION.md](../EXPANSION.md)

1. More places, not larger ones: held; the archive (26 m) and the glass house (20 by 22 m) are the largest new ones, and full of things to go round. 2. Three turns on one idea: held. 3. A detour: twice, round the grille and round the ice. 4. Known places changed: the hall by night, the aisle from above. 5. One landmark: held.
6. No two beats share an idea: held. 7. The champion stands 1.56 times an ordinary Pestle (`guard` 0.64). 8. Fight places have two ways round and cover: held, except **the shelf tops**, which are two boards with a gap, and **the duct**, where nobody fights. 9. Fourteen parts, the longest 94 m; one begins before the champion, one before the boss; every second one is plain from the third on. New kinds are met by themselves first: the Pestle, the Ear-Horn, the Phoropter on its ledge. 10. Tucked-away gifts: the niche of the upper stair, the old ramp behind the frozen gate, the pots in the glass house.

## How hard

`guard` of ordinary nightmares falls from 0.9 in the stacks to 0.75 from the watched shelves on; the boss has 0.6.

`PLAY=all LEVEL=pharmacy` passes (nine runs, 27 December, 11:34, after the weak spots were mended): all won, none stuck.

| | Won in | Tries more | Where |
|---|---|---|---|
| fair, 5 runs | 575 to 734 s | 1, 1, 2, 2, 1 (average 1.4) | laboratory 4, stacks 1, scales 1, glass house 1 |
| good, 2 runs | 586 and 628 s | 0, 1 | glass house 1 |
| new, 2 runs | 735 and 842 s | 2, 1 | round counter 1, laboratory 1, scales 1 |

So it lies at the easy end of what is asked (fair 1 to 9). The watched shelves cost the machine next to nothing, for it never stares; whoever does has the goods thrown at him (10 points a time). How a person fares nobody knows yet.

## What the picture is made of

`pharmacy-rooms` (walls, rails, lamps for all of it), `pharmacy-seek` (archive, ladders, tubes, slide), `pharmacy-works` (laboratory, jars, scales, passage), `pharmacy-heights` (gallery, boards), `pharmacy-grows` (glass house, poppies, loft, windows to the cross), `pharmacy-ice` (watched shelves, duct); what moves is in `pharmacy-long-things` and `pharmacy-long-moves`. 547,000 triangles stand still.
