# The Shuttered House, three nights

The house breathes, eight seconds long, and it is making a bed ready for him.

![Blueprint: map, heights, tension and beats](shuttered.svg)

The blueprint shows what is built: 3,120 m in three nights, 26 parts, none longer than 150 m. Before: 1,086 m. Every old room is still there, in its old order.

## The idea

Four seconds in, one held, three out. Each night uses the same breath for something else.

1. **The breath moves things** (0 to 1,048 m). A corridor that comes back with one door too many, an attic in the rain, a wallpaper gallery, a drying hall, rooms to let. Bales, ropes, screens, sheets, a mangle and eight doors go with it. It ends at a table laid for one.
2. **The breath takes the light** (1,048 to 2,030 m). A palm house whose panes ring and fall, a dark room, a chapel of keys, the ward, his own first step once more, an operating theatre, the baths, the ward upside down, and a small iron lung that shows what the great one will do. It ends among cradles that stand still.
3. **The breath is looking for him** (2,030 to 3,120 m). The old deep rooms, all of them, with two new rounds between them. Out of the foundry: a throat that drags him back, a bedroom that drifts, beds over a black hall that he only reaches with the breath at his back, the great lung. Then the breath stops, and goes on close behind him. Out of the dry well: the landing is barred, and three night bells have to ring before the lift comes. It ends above the bed, and somebody is in it again.

The red lamp over the Kept Bed is the landmark of the whole house, at the bottom of the shaft. Besides it every part has one of its own.

## The concept pictures

They were not painted. The three texts (`shuttered-concepts.json`) were held against the game with cameras of our own.

| | Taken | Different |
|---|---|---|
| The eighth door | The corridor uphill with seven doors, the lamp at its end, one door that stands on feet | |
| The full house | A round pit, benches full of stone people with amber tickets, the table, one great swinging lamp with a cold cone, those who stood up outside the light, the passage of jars beyond | No tall nurse behind the table; the benches are less steep |
| The ossuary | Beds heaped to the vault on both sides of a lane, each heap on one wire with an amber knot, the way out under one of them | The heaps stand apart, so that he can walk round them |

## The parts

26 parts, 91 beats, 27 kinds of nightmares, 345 arrivals.

| | Part | Metre | Gift | Known by |
|---|---|---|---|---|
| 1 | The Bricked Vestibule | 0 | | Moonlight through nailed shutters |
| 2 | The Same Corridor | 136 | | The door too many |
| 3 | The Attic in the Rain | 285 | yes | A slanting roof, rain in tin tubs |
| 4 | The Doll's House | 416 | | A paper sky, the small house under a tent |
| 5 | The Wallpaper Gallery | 546 | | The optician's eye, as wide as a carriage |
| 6 | The Dressmaker's Bill | 660 | yes | The coat in his size; the gate that glows |
| 7 | The Drying Hall | 766 | | White windows, rows of sheets, the mangle |
| 8 | Rooms to Let | 904 | | The sign with a dead letter; eight doors |
| 9 | The Conservatory | 1,048 | yes | Palms under glass; the red dark room |
| 10 | The Chapel of Keys | 1,192 | | A gold keyhole; doors standing alone; violet confessionals |
| 11 | The Curtain Ward | 1,325 | | Brass horns that listen |
| 12 | The Vestibule, Again | 1,454 | | The first room, wet; from the gallery the bed is empty |
| 13 | The Operating Theatre | 1,566 | yes | One swinging lamp; then yellow jars, white tubs |
| 14 | The Bath House | 1,713 | | The blue plunge, copper rings, the green drain |
| 15 | The Ward, the Wrong Way Round | 1,815 | | Beds on the ceiling, lamps on the floor |
| 16 | The Vapour Dome | 1,890 | | A turquoise dome with stars; yellow coats |
| 17 | The Flue Foundry | 2,030 | yes | Fire below the broken rim |
| 18 | The Sunken Chapel | 2,092 | | Red lancets, hills of wax |
| 19 | The Six Flues | 2,221 | | Channels of hot iron, a full ladle; then the ribbed red throat and a blue bedroom that drifts |
| 20 | The Iron Lung | 2,345 | | White beds on chains over black; the brass engine with its red mouth |
| 21 | The Shaft Lift | 2,472 | yes | A yard of ash under a round window; the foundry cold; a tower of folded sheets |
| 22 | The Dry Well | 2,621 | | A tree of bottles; an alley of bed ends; the first bell in a blue chimney |
| 23 | The Forty Sleepers | 2,726 | | Forty red beds on green; a red and white roundabout with the second bell |
| 24 | The Third Bell | 2,810 | | Hills of ivory beds; a black and gold hall and a bell as large as he is |
| 25 | The Twenty Doors | 2,944 | | Red light through bars; the bearers' tunnel; yellow doors on a red wall |
| 26 | The Kept Bed | 3,077 | yes | The red lamp; the Sleeper |

The Doorway stands in six fights: alone in the corridor (part 2), among doors that slam (part 8), among doors without walls (part 10), beside the great lung (part 20), three in a ring round the second bell (part 23), and under the third bell (part 24).

Rules are in `src/levels/places/shuttered*.ts`: `-way` is the way, `-corridor`, `-attic`, `-laundry`, `-letting`, `-keys`, `-bath`, `-lung`, `-bells` the new rooms, `-plan` the old ones, `-night-1`, `-night-2` and `-night-3` the fights, their `-rules` what the breath does, `-furniture` what stands where. The picture is in `scripts/levels/places/shuttered*.ts`: `-shell` colours of rooms, `-landmarks` and `-deep` what each part is known by, `-lung-rooms` and `-bells-rooms` the rooms of night 3, `-furnished` the furniture.

## What differs from the plan

- **Nothing old was taken away.** The plan for night 3 let the way pass where old rooms are. Instead it goes through all of them and leaves twice for a round of its own.
- **Left out of night 3**, because the length was reached and they were the thinnest: the stair in the water (`wet-stair`), the hour behind (`an-hour-behind`), hot wax on the steps (`wax-tide`), straps from the ceiling (`strap-room`), the full wells (`wells-full`). The hung beds are one beat with the leap on the breath. The candles that light again behind him (`candles-back`) are there, without the chair.
- **Small on the floor, larger to the eye**: the way over the heap lies between banks of mattresses now, and side tunnels with more stretchers open off the bearers' passage (two stretchers for each breath, the third lane stays free).
- **Two walls that fall behind him**: at the ramp into the foundry (`ramp-gate`) and at the linen stair (`linen-bars`). A machine that ran back there during a fight stood still for good.
- **Two doors more**, out of the dark room and out of the cold plunge: without them one could walk past the fight and be shut out from it.
- **A glass wall** beside the palm house, so that nobody slips round it into the ward.
- **Whoever is left behind a shut gate** comes up again on his side of it, after 4 s.
- **The fights** begin their second wave sooner than planned, and most have one nightmare more from the other side: the machine lost nothing in the first version.
- **Furniture in groups** divides the rooms into two ways round (`shuttered-furniture.ts`); a test keeps it out of the path.

- **More nightmares than planned in most fights**: a second wave from the other side and often a third (380 arrivals; 345 since the evening of 27 December, when the late ones that only repeated a kind were taken out). Without them the machine was through in 1,780 s and lost nothing.
- **The quiet after the lung lasts 16 s by the clock**, wherever he walks: only then does somebody come, from behind.

## What the machine measured

The nine plays of `PLAY=all`, whole house:

| | Tries more | Most in one part | Seconds | Stuck |
|---|---|---|---|---|
| fair 1 | 6 | 2 | 2,391 | never |
| fair 2 | 2 | 1 | 1,982 | never |
| fair 3 | 4 | 1 | 2,112 | never |
| fair 4 | 7 | 1 | 2,445 | never |
| fair 5 | 5 | 2 | 2,246 | never |
| good 1 | 2 | 1 | 1,999 | never |
| good 3 | 0 | 0 | 2,307 | never |
| new 1 | 4 | 3 | 2,443 | never |
| new 2 | 2 | 1 | 2,830 | never |

These are the numbers of the evening of 27 December, with 345 arrivals. With 380 the fair ones took 6, 4, 3, 13 and 4. Twelve fair plays (seeds 1 to 12) took 4.4 on average, the old house 4.0; the quickest lasted 1,982 s.

Asked for: fair 1 to 18 on average and at most 5 in one part, good at most 8 and 3, new at most 32 and 9; more than 1,846 s, and less than 3,900 unless new.

**How it was measured** in the morning, with 380 arrivals: in a private copy whose `src/levels/ground.ts` has the quicker sums from `requests-shuttered.md`. There the test passes in 655 s. With the shared
`ground.ts` as it is now one play takes up to 392 s, and nine do not fit into the 900 s that the test allows. The quicker sums change no result: fair 1, fair 2 and good 3 were played whole in both, and end alike to the last digit. Without `PLAY=all` the test passes with the shared `ground.ts` too (three plays, 557 s).

A chance remains: small changes shift every later fight. While the fights were being tuned, versions much like this one cost a beginner 8 tries in one part, and once 26 in the chapel. The margins above are those of these nine plays, not a promise. On the evening of 27 December one play of The Six Flues in forty took 10 more tries, and one whole play took 6 there: three fights lie between two checkpoints, and the machine had no gift that heals.

The house has 758,320 triangles (900,000 are allowed) and 2,211 lights.
