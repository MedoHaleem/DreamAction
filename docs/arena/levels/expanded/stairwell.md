# The Clock Tower, three times as long

Level 5. Everything in the tower moves on one beat, and he has to learn to move on it as well.

![Blueprint: map, heights, tension and beats](stairwell.svg)

## The idea

The level says one thing three times: wait for the beat, then go.

1. **Keep the beat.** Down the shaft that was there before: the pendulum, the steps that come out of the wall, forty clocks, two wheels.
2. **Where the beat is made.** At the balcony the stair is gone, so he goes behind the wall: a tune of eight tubes, molten brass by turns, hours on a chain, two glasses in which the floor sinks and rises. Here he meets the Sandglass, which hurries others. Then he is back on the third wheel, which now runs the other way, in red light.
3. **It hurries.** The clock stops once, and then makes up for lost time: four beats in three seconds. The last stair has broken, so he goes round the outside in the wind, down on the long hand of a second dial, and in under the glass that he has seen since the attic. There he stops the wheel that ticks.

The dial is the landmark: a coin from the attic, a plate from the gear bridge, a floor from the hanging stair, then its flames from below, and at the end he stands on it.

## The concept pictures

None of the three could be painted. Their texts are in `stairwell-concepts.json`; the places were held against them with cameras of our own.

| | Taken | Different |
|---|---|---|
| The glasses | A round room under brass ribs, pale rippled sand, an old plank, dim gears, the second bulb behind, half-buried creatures, round brass doors with warm light | Clear panes with streaks and windows on them, held by four slender rods. A lost clock stands before the servant |
| The hand | The backward dial with bars for numerals, the cradle on chains, little doors over orange light, the ledge above, the glowing door at the foot, river and town | The wind is thin pale strokes, no great swirls; the moon is not low on the left |
| The escapement | The brass ring with saw teeth around the pit, the rocking anchor, claws with a red edge, amber pins, the stair along the wall, the glass ceiling with its wreath, the lit lift | The anchor is pale iron, not black; few sparks. The shadow of the bell on the glass is black and steps on the beat, a quarter of the round ahead of him |

## The parts

687 m, 3.1 times as long as before; 14 parts, 33 beats, 11 kinds of nightmares.

| | Part | Metre | Gift | New in it |
|---|---|---|---|---|
| 1 | Attic door | 0 | yes | |
| 2 | Broken stair | 32 | | |
| 3 | Wall of clocks | 63 | yes | A clock that has walked off its wall |
| 4 | Gear bridge | 95 | | |
| 5 | Behind the wall | 152 | yes | The tune of eight; the foundry; hours on a chain |
| 6 | The two glasses | 229 | | A gallery round the outside of the glass; the Sandglass; sand that sinks, sand that rises |
| 7 | Weights and figures | 295 | yes | Lead weights; the noon parade |
| 8 | The third wheel | 350 | | The Overwound (the champion) |
| 9 | Hanging stair | 385 | yes | The clock stands still, then hurries |
| 10 | The ledge | 413 | | Gusts; birds in the wind; the long hand |
| 11 | Under the dial | 489 | yes | Bars of shadow; the little sister |
| 12 | The escapement | 578 | | The claws; three amber pins |
| 13 | The dial | 639 | yes | The last lift |
| 14 | Twelve | 674 | | The Toll |

Three stars are tucked away: behind a tube in the chime room, on a beam of the loft, and in a dark corner under the dial. In the last third the next heart is never further than 48 m.

Rules are in `src/levels/places/stairwell*.ts`: `-way` is the way, `-behind-*` what lies behind the wall, `-under-*` what lies outside and below, `-gates` the bars, `-beat` the clock, `-pilot` what the machine knows. The picture is in `scripts/levels/places/stairwell*.ts`, one file a place; `-beyond` joins them, with their light and sounds.

## What differs from the plan

- **The cradle** swings on 7.5 m, not on 6.5, so that it clears the ledge and the door.
- **The ledge** is broad where he fights in the wind; on a narrow one he was only blown off.
- **The lost clock** stands before the first Sandglass, as cover.
- **The claws** strike the wheel and the rim beside it; else one could wait them out.
- **Fifteen bars** shut the fights in, and fall behind him where the way doubles back. Two of them only hold him for a rest, of nine and of six seconds.
- **The way into the glass** goes round it first, over a gallery on the wall of the hall.
- **The door to the last lift** is clear of the quick stair, so it needs no arch.
- **The fights** have more in them, and most a second wave. Ordinary nightmares feel 0.8 to 0.65 of a shot from the gear bridge on (0.75, 0.7 and 0.75 in the three parts before the Toll), the Overwound 0.65 (planned 0.5).

## Held against the rules

They were checked one by one against EXPANSION.md. Most hold. These do not, or only just:

- **Rule 6** (nothing for more than 48 m without anything new): holds, with the noon parade at 46 m as the longest.
- **Rule 6, never four hard beats in a row**: holds since 27 December. Chimes, foundry and hours, then the quiet gallery; the Sandglass and the sinking sand, then the quiet neck; then the rising sand.
- **Rule 6, rest**: the gallery (nine seconds, 16 m, a heart) and the neck (six seconds, a heart) keep the next door shut for so long.
- **How hard**: too easy for the fair machine; see below.

## What the machine measured

**As it is now** (27 December, afternoon): `PLAY=all` passes. Eighteen runs of each machine, tries more with upgrades: fair 1.7 on average, at most 3 in one part; good 1.9, at most 5 (one run; the others at most 3); new 5.7, at most 8. Never stuck. What follows is from before.

Tries more than one a part, with upgrades, 27 December about 06:00. The five fair runs are from `PLAY=all LEVEL=stairwell`, the others from the same pilots started one by one, just before one heart under the dial was moved 9 m on.

| Machine | Tries more | Seconds |
|---|---|---|
| fair, seeds 1 to 5 | 1, 0, 0, 0, 1 | 562 to 724 |
| good, seeds 1 and 3 | 0, 1 | 758, 596 |
| new, seeds 1 to 4 | 0, 1, 0, 2 | 704 to 925 |

It never got stuck, and no part took more than one try more. **`PLAY=all` still fails, at its lower limit**: a fair machine should need one try more on average and needs 0.4. An earlier state, measured by the coordinator, gave 1 for the fair one, but 15 tries more for one beginner, with walls in parts 11 and 13. Since then ordinary nightmares feel at least 0.75 of a shot, and the walls are gone. Later arrivals a quarter sooner, second waves that begin with two more still standing, and one heart less gave 0.4 as well, so they were taken back. **Settled at 06:12**: 0.65 between the walls, 0.75 and 0.7 at them; ten runs gave 1 on average for the fair one, at most 5 in one part for beginners, never stuck.

Still scenery: 454,230 triangles.

A person has not played it yet.
