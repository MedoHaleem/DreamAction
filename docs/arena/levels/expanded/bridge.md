# The Storm Bridge, three times as long

One sign, three meanings: **when the river draws back, it will come.** Over the deck that means hide, on the river it means go, and under the river he turns the wheels himself and lets it go for good. The new ways lie in the crook of the old bridge and beneath it, round one lighthouse. The serpent comes closer each time: beside him, under him, round him, behind one pane, before him.

![Blueprint](bridge.svg)

The plan is [bridge.json](bridge.json); `node scripts/level-blueprint.mjs bridge` draws it again. What the three concept pictures gave and where they are wrong stands there under `pictures`.

| ![River bed](bridge-riverbed.jpg) | ![Gallery](bridge-gallery.jpg) | ![Tube](bridge-tube.jpg) |
|---|---|---|

## The parts

| | Part | From | What is new there | Who comes |
|---|---|---|---|---|
| 1 | Promenade | 0 m | as it was | Lamp-Eel |
| 2 | Stranded cars | 43 m | the last wave tears the left railing off | Crab, teeth, Lamp-Eel |
| 3 | Barges | 78 m | two decks that can be leaped between only while they are level; a third that the serpent presses under | Diver, first alone; Silver-Cloches |
| 4 | Ship graveyard | 153 m | the promenade from below; a steamer on her side whose cargo slides; ventilators, one of which listens | Eels, Divers, Well-Walkers, Ear-Horn |
| 5 | Bared river bed | 216 m | the river goes out for five seconds; two humps, and the serpent's back as a gate | Silver-Cloches in shells |
| 6 | Lighthouse | 266 m | a stair once round the tower that falls behind him | nobody: stones, and its coils |
| 7 | Gallery | 307 m | the beam blinds him and the champion, unless a post is between | Champion: a Diver with 288 health |
| 8 | Top of the girders | 325 m | the signalman's bridge; the wave from above | Telephones, Ear-Horn, Cloches |
| 9 | Broken gap | 378 m | the hanging girder carries him down | two Eels and a Telephone, then two on foot |
| 10 | Swing span | 422 m | a second Bellows, a Diver | Crabs, Bellows, Cloches, Diver |
| 11 | Tram stop | 452 m | lamps that go out when the river strikes the roof; a surge from wall to wall, and niches | Queuers, Bell-Shroud, Latchjaw, Divers |
| 12 | Three wheels | 523 m | the hall is flooded after each wheel; five panes and the eye | Divers, Well-Walkers, Cloches, Eel |
| 13 | Sunken deck | 616 m | laid bare again; Divers between the wrecks | Eels, Divers, Well-Walkers, Ear-Horn, Cloches, Crab |
| 14 | Far gate | 671 m | as it was | the Leviathan |

Known places that come back changed: the promenade from below (part 4), the road from above (part 8), the hut's yard with the river fallen (part 13). The lighthouse is seen from the promenade, the barges, the river bed, the pier and the landing.

## Where it differs from the plan

- The hanging girder lets go under his weight; he does not have to shoot a brake.
- The signalman's bridge runs straight along z 52 and has two platforms.
- The river does not only wet him on its bed: whoever is too late falls, and comes out on the hump behind him. A shoal of gravel was added before it, from which he sees the river go.
- The serpent's back on the tower's stair is a hurdle he leaps over by himself.
- Casks roll down the third barge. The cars below the girders have not moved closer together.
- The lamp turns by itself once the champion has fallen, and after nine seconds the way opens. Behind the gate the boss waits as long, so that the dark is seen.
- Part 9 begins on top of the girders, part 14 behind the jammed gate.
- What belongs to the drowned deck stops at the top of its slope: behind the hut nobody saw or heard it.
- No heart before the hanging girder, and only one before the jammed gate.
- A net closes the bow until its fight is over; without it he led it out onto the river bed.
- Second waves and Divers in most fights from part 4 on, which the plan did not have.

## The rules of [EXPANSION.md](../EXPANSION.md)

1. More places, not larger ones: held. 2. Three turns: held. 3. A detour: held (torn edge, drowned road). 4. Known places changed: three. 5. One landmark: held.
6. No two beats share an idea, nothing longer than 48 m without anything new: held. Between champion and boss lie calm stretches: the view from the gallery (9 s), the hut, the panes (about 30 m), the dark before the boss (9 s and the walk).
7. The champion has 1.6 times a Diver's health. 8. Fight places have two ways round and cover; the foot bridge has a second one since the painters' plank hangs beside its middle: lower, 1.2 m wide, behind a cloth, with a star on it. 9. The first Diver, Ear-Horn and pair under the lamps are met by themselves before others join. 10. Of the four old ones, teeth are in the waves, the intruder on the span, Telephones on the wire and in the gap: four beats.

## How hard

What presses him is in `src/levels/places/bridge-press.ts`: shots are worth 0.75 or more against everybody but the two Eels that light each other; from part 4 on whoever joins later comes out 5 m from him, to one side and the other by turns, and second waves join while 3 or 4 of the first still stand; rests grow shorter up to part 13. Whoever loses him for six seconds comes back into his sight, so that no beat stays open.

Nine machine runs with upgrades (27 December, 06:30, before the weak spots were mended; the numbers since then are in `progress-bridge.md`), all won, none stuck:

| Player | Runs | Tries more | Seconds |
|---|---|---|---|
| fair | 5 | 5, 0, 2, 5, 1: average 2.6 | 624 to 754 |
| good | 2 | 0, 0 | 620 and 639 |
| new | 2 | 2, 3 | 699 and 902 |

The hardest are the drowned deck and the turning span; no part takes more than 4 tries. **One run says little:** a small change moves the average of five between 0.4 and 3. With a little more haste, one beginner needed 22 tries, 10 of them on the drowned deck: do not raise `HASTE` again without playing beginners. How a person fares is not known.

## What the picture is made of

`bridge-ferries` (barges), `bridge-graveyard`, `bridge-riverbed`, `bridge-light` (tower and gallery), `bridge-heights`, `bridge-tube`, `bridge-hall`; what moves is in `bridge-far-moves` and `bridge-under-moves`. 376,000 triangles stand still. Light lies in three storeys (below -3.2 m, up to 6 m, above); on both stairs lamps light two of them.

## What is missing

- No person has played it. Everything about how hard it is comes from machine runs.
- The boss costs a fair machine about 50 health now, the lower end of what was asked for (45 to 70). Nearly all of it falls in the first form; the machine dodges almost everything of the second.
- `bridge-moves.ts` and `bridge-water-side.ts` have more than 500 lines, as they had before.
