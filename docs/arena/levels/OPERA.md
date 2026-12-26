# The Hushed Opera: blueprint

Level 8. Once around a stage on which nobody sings, and at last on to it.

![Plan of the house, seen from above](page/opera-plan.svg)

![Twelve places along the way](page/opera-tour.jpg)

The coordinates are in [`opera-plan.ts`](../../../src/levels/places/opera-plan.ts), and the plan above was drawn from them. What the house does is in [`opera.ts`](../../../src/levels/places/opera.ts); how it looks is in `scripts/levels/places/opera*.ts`.

## The idea

- **The goal is seen early and reached late.** From the balcony he looks down on the stage at metre 85. He stands on it at metre 400, having gone around it once, always bearing left after the balcony.
- **Every room is an instrument.** It has one trick of its own. The trick is shown before it hurts, then used with enemies, then turned: what strikes him strikes them as well.
- **Height tells the act.** Up to 6 m into the gilt, down to −5 m into the works, level for the dance, up again to 5 m before the organ, and down on to the stage.
- **Colour tells the place.** Crimson and gold, midnight blue, umber, rose and ivory, violet and brass, then dark cloth. Ember always means danger, amber a target, gold his own way.
- **Loud, then quiet.** Each part ends with a stretch without enemies. The longest is in the wings, right before the singer.

## The programme

| | Metre | Place | Height | What it asks of him |
|---|---|---|---|---|
| 1 Tempo | 13 | Foyer, box office | 0 | Use cover; shoot an amber weight, then an amber knot |
| 2 Breath | 44 | Horseshoe stair | 0 → 3 | Climb between the notes of a horn |
| 3 Duet | 69 | Landing | 3 | Reach the soloist behind a row |
| 4 Strings | 92 | Balcony | 6 | Step out of the harps' reach |
| 5 The chandelier | 104 | Balcony | 6 | Leap where the floor has gone |
| 6 Downbeat | 115 | Balcony, bend | 6 | Lead harps across the red keys |
| 7 Fugue | 124 | Balcony, last bend | 6 | Find the open place between two keys |
| 8 Roll | 143 | Rope deck | 6 | Let the sacks have the drums |
| 9 Crossbeat | 169 | Lift | 6 → −5 | Hold a platform of 11 by 12 m for 21 s |
| 10 Countertime | 189 | Under the stage | −5 | Fight across two lanes of iron thunder |
| 11 Mask | 225 | Wardrobe | 0 | Break the line of sight between costumes |
| 12 Unmasked | 251 | Ballroom | 0 | Fight on a floor that turns |
| 13 Canon | 251 | Ballroom | 0 | Use scenery that rises, as it turns the other way |
| 14 Pipes | 292 | First terrace | 0 | Stand between rows of breath |
| 15 Fortissimo | 322 | Second terrace | 2.5 | Drop the weight on the back row |
| 16 Tutti | 352 | Third terrace | 5 | All seven instruments in three lines |
| 17 Wings | 373 | Stair, wing | 5 → 0 | Nothing: breathe |
| 18 Silent Scream | 402 | Stage | 0 | The boss, unchanged |

## Measures

| | |
|---|---|
| Ways | Balcony 9 m wide, stairs 5 to 9 m, doors 6 to 10 m |
| Leap | The piece that falls spans 10° of the balcony, 4.6 m along its middle |
| Red keys | 1.45 s of warning, 12 to him, 38 to them; flying instruments escape |
| Sacks | One swing in 4.4 s, 10 to him, 32 to them; more than 1.5 m free at both sides |
| Thunder | One ball a lane every 8 s, 1.1 s of warning, 14 to him, 42 to them; over 5 m free between the lanes |
| Breath | 1.3 s of warning, 11 to him, 30 to them |
| Ballroom | The middle turns at 0.17, then −0.23 radians a second |
| Amber knots | Five; what falls does 70 to 130 to whoever is under it, and nothing to him |

## What has changed

Before, the level was one straight runway of 350 m through nine halls, with one trick: red keys.

**Route**

1. The way winds once around the stage instead of running straight at it.
2. It climbs and sinks between 6 m and −5 m; it was flat.
3. A horseshoe stair with two arms, so that he chooses a side.
4. A curved balcony from which he sees the goal long before he reaches it.
5. A rope deck behind the gilt.
6. A lift that carries a fight down under the stage.
7. A room under the stage, with a low ceiling after the open house.
8. A wardrobe, small and full of cover.
9. A round ballroom, the widest room.
10. Three terraces, joined by stairs that change sides.
11. A quiet wing before the boss. He now enters her stage from the side.

**Play**

12. The great chandelier falls and takes a piece of the balcony with it.
13. The two leaps over the pit have become one, over that hole.
14. Red keys follow the bend of the balcony, along it or across it.
15. Sacks of sand swing across the rope deck.
16. Iron thunder rolls through two troughs in the floor.
17. The floor of the ballroom turns, one way and then the other.
18. Three painted flats rise out of it and turn with it, as cover.
19. The organ breathes across its terraces in rows.
20. Five things hang on amber knots, and fall when he shoots them.
21. All of these hurt the nightmares too, so the house can be used as a weapon.
22. Fifteen numbers instead of nine halls, each closed by its own curtain until its last note.
23. Enemies arrive in lines, the next one when the last is nearly down.
24. Rails of costumes and the box office give cover.
25. Fifteen hearts and stars, most of them off the straight line.

**Models**, the first six measured off painted views

26. The great chandelier, and small ones like it.
27. The box office with its striped awning.
28. The marble singer without a face.
29. The capstan of the ropes.
30. The costume rails.
31. The dressing table with its bulbs.
32. Golden harps two storeys tall along the balcony.
33. Three tiers of boxes, the stalls, and a pit with stands and basses.
34. The organ: a front of silver, giants of bronze, trumpets, and a desk with stops.
35. The machines for wind and thunder, and a painted moon that has set.
36. The floor of the ballroom, with notes, a compass, and the steps of dancers.

**Mood**

37. Six palettes, one for each part, that fade into one another.
38. A masked audience that turns its faces after him, and to the stage for the boss.
39. A keyboard before the stair that sounds under his feet.
40. The balcony is a keyboard as well, and the last stairs are octaves.
41. Petals in the house, confetti in the ballroom, sheets of music before the organ.
42. Curtains in the cloth of their part, with a golden hem.
43. A plan of the house over the prompter's desk, with his way on it in red.

## Kept

The boss, the scene of their meeting, the enemies and the music are as they were. The stage keeps its place, x −15 to 15 and z 327 to 363, because that scene is told in those metres.
