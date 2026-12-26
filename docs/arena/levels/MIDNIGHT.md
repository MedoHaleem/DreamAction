# The Puppet Causeway: blueprint

Level 7. A great S through a toy theatre that hangs in the night, always in sight of the Great Clock, and on to its face at midnight.

![Plan of the level, seen from above](page/midnight-plan.svg)

![Twelve places along the way](page/midnight-tour.jpg)

The coordinates are in [`midnight-plan.ts`](../../../src/levels/places/midnight-plan.ts), and the plan above was drawn from them. What the toys do is in [`midnight.ts`](../../../src/levels/places/midnight.ts); how they look is in `scripts/levels/places/midnight*.ts`.

## The idea

- **He is the size of a toy.** The bridge is a tape measure, the reels are as tall as he is, the steps are books. Whoever plays with all this is never seen: only the crosses that the strings hang from, high above.
- **The goal is seen early and reached late.** The curtain rises at metre 31 and shows the Great Clock. The way then swings east, back west, over the void and round once more before it leads to the clock. The hand on the dial moves from eight towards twelve as he goes.
- **Every room is one toy.** It is seen still, then it moves, then he fights beside it. What strikes him strikes the nightmares as well, and harder.
- **Height tells the journey.** Up from 0 to 6 m on foot, to almost 9 m on the hand, and down over the dominoes to the arena.
- **Loud, then quiet.** The still carousel, the ride on the hand and the fall of the dominoes have no enemies.
- **Colour tells the place.** Crimson and midnight blue, tape yellow, mint and cream, honey wood, paper blue, rose, violet and bone, then stone. Ember always means danger, gold his own way.

## The programme

| | Metre | Place | Height | What it asks of him |
|---|---|---|---|---|
| 1 Wings | 0 | Among the hung puppets | 0 | Nothing: walk, and be looked at |
| 2 Limelight | 16 | Stage | 0 | Shoot them while they stand in the light |
| 3 Curtain | 31 | Arch and runway | 0 | Nothing: the curtain rises on the clock |
| 4 Pendulums | 37 | Tape measure | 0 → 3 | Wait for the swing, then go; let Teeth run into it |
| 5 Duel | 81 | Terrace | 3 | A Winder, while cuckoos fly out of two clock houses |
| 6 Boxes | 98 | Bench | 3 | Leave the red lanes; draw them in |
| 7 Rehearsal | 98 | Bench | 3 | Two Winders between masks and boxes |
| 8 Shadows | 126 | Paper gallery | 3 | Read who waits behind the paper, and tear it |
| 9 Still ring | 155 | Steps, carousel | 3 → 6 | Nothing: a heart and a star inside the ring |
| 10 Gallop | 177 | Carousel | 6 | Fight inside the track or outside it |
| 11 The hand | 190 | Over the void | 6 → 3 | Nothing: ride past the clock |
| 12 Quay | 257 | Domino box | 3 | Clear a small floor |
| 13 Dominoes | 263 | Ten stones | 3 → 0 | Follow them as they fall; Teeth come in single file |
| 14 Bell hall | 298 | Under the bells | 0 | Cross the widest pendulum |
| 15 Curtain call | 298 | Under the bells | 0 | The limelight once more, against Teeth, a Phone and a Winder |
| 16 Midnight | 326 | The clock face | 0 | The scene and the boss, unchanged |

## Measures

| | |
|---|---|
| Length | 340 m; a simulated player takes about four minutes |
| Ways | Tape 6.8 m wide, gallery 9 m, steps 6 m, dominoes 3.5 m, beside a paper screen more than 2.6 m |
| Pendulums | One swing in 3.3 s on the tape and 4.1 s in the hall; 10 and 12 to him, 18 to them |
| Boxes | Three, one blow each in 7.2 s, 2.4 s apart; 1.35 s of warning, 10 to him, 34 to them |
| Limelight | A round of 2.3 m; every shot at whoever stands in it counts twice |
| Paper | Three volleys tear a screen |
| Horses | Six; 1.6 s to get going, 10 to him, 30 to them; more than 2.6 m free inside the track and outside it |
| The hand | 14 s from pier to quay |
| Dominoes | The first lies 1.3 s after the push, then one every 0.34 s |

## What has changed

Before, the level was one straight causeway to the clock, with pendulums, wing flats and leaps on it.

**Route**

1. The way is a great S; it was a straight line.
2. It climbs to 6 m, flies at almost 9 m and comes down again; it was flat.
3. He wakes in the wings, among the puppets, and comes on to the stage from the side.
4. A curtain hides the clock until the first fight is won.
5. The bridge bends a quarter of a circle while it climbs.
6. A terrace for a duel, with a view back over the bridge.
7. A workbench, the widest room, closed by shelves on three sides.
8. A gallery that he crosses in a zigzag between screens.
9. Steps of ten books.
10. A round carousel with an inside and an outside.
11. A ride over the void in place of the leaps.
12. A quay, and a bridge that is not there until it falls.
13. He enters the bell hall from the side; it was the end of the straight line.

**Play**

14. A limelight in which every shot counts twice.
15. Pendulums that hang across a bend, each a beat behind the last, and strike nightmares too.
16. Teeth that run down the bridge into them.
17. Doors of two clock houses that fly open for the cuckoos.
18. Boxes that crank, warn with a red lane and punch along the bench.
19. Paper screens on which the shadows of those behind them can be seen.
20. The same screens tear, and with them the cover.
21. Horses that wake and ride down whoever stands on their track.
22. A wooden hand that waits until he stands on it.
23. Ten dominoes, of which he pushes the first.
24. Eighteen beats, each with one idea, and three stretches of quiet.
25. Eleven hearts and stars, most of them off the straight line; two lie inside the ring of the horses.
26. Four portcullises that hold a fight until it is over, besides the one of the arena.

**Models**, the first four after painted views

27. The carousel horses, in two coats, on twisted poles.
28. The jack-in-the-box with its crank, spring and glove.
29. The limelight on its stand, which follows its round.
30. The jointed hand on its strings.
31. Puppets in five dresses, with hats and heads of their own.
32. The theatre: arch, twisted columns, swags, footlights, paper waves, a ship and a moon.
33. The tape measure, with its marks, numbers and two brass cases.
34. The cuckoo houses.
35. The bench: shelves full of heads, houses, blocks and books, a desk lamp as tall as a tower, reels, pencils, scissors, buttons.
36. Paper lanterns, folded birds and a paper town along the gallery.
37. The carousel itself: striped roof, a brim with lamps, mirrors, and the works of a music box.
38. The dominoes, on turned columns.
39. The night around it: wheels, clouds, stars, toy houses, and the crosses of whoever plays.

**Mood**

40. Five palettes, one for each part before midnight, that fade into one another.
41. The hung puppets turn their heads after him.
42. The carousel plays a tune that wakes and runs down with it.
43. Each domino sounds higher than the last.
44. Dust in the theatre, stars over the bridges, paper round the carousel.
45. The clock strikes once while he rides past it on the hand.

## Kept

The Great Clock, the midnight scene, the Marionette, the arena, the enemies and the music are as they were. The bells, the columns of the hall and its great pendulum keep their places, because the cameras of the scene look between them: between z −30 and the clock nothing that stands still may rise within 4 m of the middle. The painted masks on the flats are kept as well; the flats stand elsewhere.

## Open

The cuckoo houses were built without a painted reference, since the picture service refused that request. The sizes of the horse and the hand were read from pixels, because their views touch the edge of the picture. Each `parts.json` under `docs/campaign/reference/views/midnight-*` says what differs from its view.
