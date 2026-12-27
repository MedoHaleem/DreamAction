# The Loose Rooftops, three times as long

![One moment of each part](rooftops-parts.jpg)

**The idea.** Everything hangs over nothing. First the gap lies before him: planks, lines, wind. Then it lies beside him, high up round the outside of things, where wind and arrow say who falls. Then it opens under him: a house turns over, a hole walks, and the last piece of the way comes to him on a hook.

**The blueprint**: [rooftops.svg](rooftops.svg), drawn from [rooftops.json](rooftops.json). 629 m (it was 209), 14 parts, 14 kinds of nightmares, the boss among them. Every old floor keeps its place.

**Landmark.** The water tower under the red moon: small over the first sheets, larger from the ridge, in the newsreel, close by behind the hole in the way, below him from the crane yard, where its hatch begins to follow him, and then it turns round.

## The parts

| | Part | Metre | Seen from its entrance | What changes the whole picture |
|---|---|---|---|---|
| 1 | Laundry roof | 0 | Sheets on lines, the tower small behind them | One of nine sheets has eyes |
| 2 | Dish roof | 37 | A turning dish and its red cone | The plank falls into place |
| 3 | Pigeon loft | 78 | The loft with its shut doors | The third gust throws the aerial down as a bridge |
| 4 | Hanging garden | 96 | Flower horns, and the dovecote behind them | He climbs round the outside of the tower |
| 5 | Ridge roof | 155 | Two chimneys and the back of the billboard | The Weathercock runs over the edge |
| 6 | Billboard and cinema | 192 | Two eyes ringed with bulbs, then the screen | The screen grows eyes, falls, and is the way down |
| 7 | The wind turns | 255 | The loft again, the great cock on it | The rim breaks, the doors burst, hundreds of pigeons |
| 8 | Clothes line crossing | 269 | Drifting roofs under washing | A roof casts off with him; the house falls away |
| 9 | The house that turns over | 355 | The hut, and the slab on the crane | It turns over with him inside |
| 10 | Hanging cellars | 395 | A laid table that hangs from above | Houses swing under his landing |
| 11 | Gallery of doors | 463 | Doors in frames on a red carpet | Four of them walk; the scales lift him 15 m |
| 12 | Crane yard | 526 | The amber brake, the slab on the hook | Bricks fall; the crane carries him past the tower |
| 13 | Last slab | 614 | The drawbridge under the red moon | The floor tips to where most of them stand |
| 14 | Water tower | 624 | The Cistern | It turns round, and its roof loses its edges |

**The Weathercock**: alone on the ridge, twice in the cinema with sheets, as champion on the loft, among others in the cellar, three times in the yard, and as the heavy guest of the last slab.

**The champion** is a great Weathercock on the roof he knows, with the wind from the other side and the eastern wall gone (`guard` 0.65). It breaks a piece off the rim wherever its run ends there.

## The concept pictures

They were not painted. Their texts in [rooftops-concepts.json](rooftops-concepts.json) were the brief, and a photograph from the same place was held against each. What was taken and what differs stands under `pictures` in the plan.

## What differs from the first plan

The list is under `differs` in the plan. What matters most: the ballast hangs on his own side of the scales; the turning house is seen from inside its hut, and the sky stays; the brake drops bricks; later nightmares come up five metres from him; the gift of three is offered at the gallery and at the last slab, not in the yard and at the tower.

## EXPANSION's rules

| Rule | Holds? |
|---|---|
| 1 More places, not larger | Yes: fights 9 to 17 m across |
| 2 Three turns on one idea | Yes: before him to 97 m, beside him to 266 m, under him to the end |
| 3 A detour | Yes: the loft's doors stay shut, and the way goes round over garden, dovecote and cinema; the last slab is missing, and the way goes under and over |
| 4 A known place comes back changed | Yes, twice: the loft with the wind turned, the house on its head |
| 5 One landmark | Yes, from six places |
| 6 No idea twice, nothing longer than 48 m, a rest after each peak | Ideas and lengths yes. The rest between the cellar and the gallery: pantry 4 s, the hanging houses, and seven seconds of knocking before the doors walk |
| 7 A champion in the middle | Yes, at 256 of 629 m |
| 8 Every fight has a safe step, two ways round, an exit in sight | Built to it and judged by eye, not measured. The last slab has no cover, on purpose |
| 9 Parts to go on from | Yes: 14, six gifts. Every second part is plain, down to the last |
| 10 Tucked-away gifts | Yes: star on the crown of the dovecote, star in the corner of the pantry, heart on the core behind slabs that break |

Hearts for the last third (from 419 m on): at 415, 463, 508, 546, 580 and 622 m. At most 48 m lie between two of them; `rooftops-under.test.ts` holds them under 51.

## What the machine measured

`PLAY=all LEVEL=rooftops` passes (27 December, after the harder fights of parts 4 to 9): nine whole runs, all won, none stuck.

| Machine | Tries more, run by run | Average | Asked for |
|---|---|---|---|
| fair | 0, 1, 3, 0, 2 | 1.2 | 1 to 9 |
| good | 1, 1 | 1 | at most 4 |
| new | 2, 1 | 1.5 | at most 16 |

Five nights say little: one night differs from the next by about 1.8 tries. So the level was measured on nights that nobody had tuned on (seeds 201 to 230): fair 1.73 tries more on average (2.00 and 1.47 in two times fifteen), at most 3 in one part; good 1.2, at most 2 in a part; new 2.3, at most 3 (ten nights each).

Where the fair machine begins anew, thirty nights together: cinema 14, crossing 10, garden 10, crane yard 8, house that turns over 5, gallery 4, last slab and tower 1. Before that day nearly all of it was the gallery and the yard. More nightmares alone did not make it harder; what did was who comes while the others are still there: a second horn, someone from behind, a second dish.

The still scenery has 571,000 triangles (650,000 are allowed). A test walks round each of four shut gates and finds no way past.

Places where it stood still, found and mended: behind the front row of the cinema, behind the stub on the third hanging house, before a nightmare hidden by the hut, and the champion felled from more than half its health in one go. The last one would have stopped a person as well; a test keeps it.

## What nobody knows yet

How a person fares, above all on the dovecote's stair, on the hanging houses and with up to nine at once. A Weathercock that runs into something low sways as if on a brink, in the middle of a floor: the rows of the cinema are higher now, so that its arrow sticks in them.

**After the handover (06:48), before the gallery came in turns**: with nine at once in the gallery one fair machine of eighteen needed 12 tries there; now at most eight are there at once. Fourteen fair runs: 1.1 tries more on average, at most 5 in the gallery; four beginners 0 to 3. Seven at once would make it too easy (0.6). A Weathercock stopped by something low now ends its run instead of swaying.
