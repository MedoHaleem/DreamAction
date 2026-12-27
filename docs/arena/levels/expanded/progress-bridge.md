# The Storm Bridge: how far it is

- **Rules: built and joined** (`src/levels/places/bridge.ts`). 720 m, 14 parts. New stretches: `bridge-way` (the way and its named corners), `bridge-barges`, `bridge-ships`, `bridge-bed`, `bridge-tower`, `bridge-girders`, `bridge-tram`, `bridge-sluices`; `bridge-build` helps with boxes, `bridge-pilot` helps the machine. The parts have names now (`PART` in `bridge-plan`), no numbers.
- **The finished Diver** (180 health) is played with: champion 288, others at most 225. Eleven runs, none stuck.
- **The Ear-Horn behind the hut** (`under-water`): it stood on the top steps of the tram stair, behind the hut, 7 m from him, and neither saw the other. A person could walk round and shoot it, but nothing told him where it was. Now what belongs to the sunken deck stops at the top of the slope (`staysOut`). The pilot's rule for the hut was wrong as well (it pushed against the wall from outside).
- Open: a fair player still falls too seldom (0 or 1 time), tests of the new rules, the picture of every new stretch, the Diver filmed on the drawn gallery and barge, the pictures' notes in `bridge.json`, `requests-bridge.md`, the page `bridge.md`.
- **Picture: everything is drawn and joined** (05:18). `scripts/levels/places/`: `bridge-parts`, `-ferries`, `-graveyard`, `-riverbed`, `-coils`, `-light`, `-heights`, `-tube`, `-hall`; what moves is in `-far-moves` (river and lighthouse) and `-under-moves` (tube and sluices). Light lies in three storeys. The page opens; parts 2 to 8, 10 and 11 were filmed.
- `crab.test.ts` plays the hammer from `PART.sunken`, with 120 s of its own: 18 of 18 pass.
- **Difficulty** (`bridge-press.ts`): guards 0.75 or more, later arrivals 5 m from him, overlapping second waves, shorter rests, strays come back. Measured in `bridge.md`.
- **Tests**: `bridge-next.test.ts` (barge, river bed, tube, hall, strays, fair distance, six gates that cannot be walked round), `bridge-count.test.ts` (363,000 triangles).
- **Plan, blueprint, `bridge.md`**: as built.
- **Open**: a person has to play it; the list of small faults is in the last report.

## Weak spots mended (27 December 2026)

5. **The boss is harder.** First form 780 health (700) and shorter pauses; breath 24 (18), wave 20 (16), spit 14 (12). Second form: shorter pauses, flood every 9 s (14), rush 24 (19), tail 20 (15), flood 20 (16). Warnings are as long as before. Measured over 24 fights: fair loses 49 health without gifts (32) and 52 with six (48). Beginners lose 83 (53), with six gifts 118 (77); over 30 runs of the last part with six gifts they need 0.37 tries more (at worst 2), fair 0.03.
6. **The foot bridge has a second way:** the painters' plank between its platforms, about 1 m lower, 1.2 m wide, behind a cloth that hides him, with a star. `bridge-next.test.ts` walks it. The machine does not use it.
7. **The serpent behind the panes reads.** The lit water behind it had been built facing away and was never seen. It is turned round and brighter, and the serpent is smaller, with head, back and fins; it swims beside him with its head a little ahead (`bridge-passer.ts`).
8. **The lamp in the cage** has a foot, a brass socket, a bulb that is white only round its middle, a hat, six wires and two rings.
9. **Hall, tram stop, tube and passage** are petrol and green again: iron without rust, paler and smaller lamplight, a cold light between the lamps. The doors stay rusty as accents.
10. **The eye in the water** was filmed: it opened beside him, outside the picture. It now opens ahead of him, larger, with lids and an upright pupil. The pupil of the eye behind the last pane was broken as well and is mended.

Whole level: `PLAY=all` passes; fair 2.0 tries more over 6 runs (2.6 over 5 before), good 0.3 over 3, new 3.3 over 6; no part over 5. 376,000 triangles.

Open: the second form of the boss still costs a fair machine next to nothing. No person has played it.
