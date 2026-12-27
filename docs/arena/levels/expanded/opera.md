# The Hushed Opera, three times as long

Every room is an instrument, and it strikes whoever stands in it. First the house plays him, then he plays the house, then it plays without a sound and upside down. 1295 m instead of 421 (3.08 times), 16 parts, 55 beats, 18 kinds of nightmares. The newcomer is the **Lustre**, a chandelier with six legs.

![Blueprint](opera.svg)

The blueprint shows what was built. The old rooms stand where they stood; three detours are new, and each comes back to where the short way broke:

1. **Down.** The great chandelier falls, bursts the wall of the balcony, and the far edge is out of reach. Behind the boxes, through salon, lamp room and mirror hall, down to the canal, by barge and ferry under the house, up through the musicians' pit and the stalls. The wreck lifts him to the edge that was too far.
2. **Behind.** The curtain to the organ stays shut, and a mirror is a door. Library, dummy shop, a sea of boards with its ship, the noise machines, over the roof of the thunder room, the scenery store, up a golden stair onto the ballroom's ceiling.
3. **Above.** The flight to the stage is gone. Up through the inside of the organ, around the rim of the dome, over the paint bridge and the bridge of ropes, and down on the counterweight of the great curtain, which goes up beside him.

## Parts

| Part | from | what is there | landmark, seen from the entrance |
| --- | --- | --- | --- |
| 1 Overture | 0 m | metronomes, horns over the horseshoe stair | the chandelier on its knot |
| 2 The String Gallery | 85 | harps, the great chandelier falls, box corridor, cold supper | gilt arch; the silver swan |
| 3 The Rehearsal | 174 | the first Lustre, alone; mirrors that turn on every third tick | four lamps let down; the clock over the way out |
| 4 The Drowned House | 261 | barge, island with a Well-Crawler among painted wells, ferry under three locks | painted moon at the canal's end |
| 5 The Stalls | 354 | jaws out of the music stands, the audience claps in waves, the crown | the wreck, the stage behind it |
| 6 Under the Stage | 449 | fugue, sacks, the lift, thunder | kept |
| 7 The Masquerade | 536 | mirrors, the turning floor | kept |
| 8 The Library | 604 | an Ear-Horn, stacks that run on rails, coats that laugh | open score on a brass eagle; giant shears |
| 9 The Sea of Boards | 683 | waves, a fight on a tipping ship, noise machines, boards that leap over the thunder | ship, moon lamp; thunder iron |
| 10 The Scenery Store | 775 | champion: the Ear-Horn of the house (guard 0.65) under two weights | golden sun; pillar of bulbs |
| 11 The Ballroom Overhead | 861 | one beam in which alone they can be hurt fully, then dark with three Lustres | gilt arch, the dancing floor turning overhead |
| 12 The Great Organ | 947 | kept, more hands | kept |
| 13 The Full Orchestra | 1010 | three lines at once, then the stair inside the organ | row of gilt pipes |
| 14 The Dome | 1095 | angels that are Stare-Walls, trumpets, ribs to hide behind | star lamp, forty angels |
| 15 The Flies | 1171 | backcloths as walls, the bridge of ropes, the counterweight | half-painted sky |
| 16 The Last Aria | 1260 | Silent Scream, unchanged | the rose |

## Pictures

No concept picture could be painted; their texts in `opera-concepts.json` were the brief, and photographs were held against them: `opera-built-crown.jpg`, `opera-built-sea.jpg`, `opera-built-over.jpg`, `opera-built-lamps.jpg`; all sixteen parts in play: `opera-built-parts.jpg`. What was taken and what is different stands under `"pictures"` in `opera.json`.

## What differs from the plan

- Dropped: the beats `house-lights`, `prompter`, `grating` and `letters` (the letters are to be seen, nothing happens with them), the Stare-Walls' tallow, the painted door in the backcloths.
- Nobody comes out of the numbered doors behind the boxes. That pays off in part 15, where a Latch-Jaw stands between the backcloths.
- One part more than planned: the third terrace is a part of its own, or one attempt was too long.
- One stretch still brings no new beat for more than 48 m, by the count of the blueprint: the ferry (61 m), over which its three locks fall. The other long ones have a small beat each since the evening of 27 December: `prompters`, `undertow`, `encore`, `all-stops`.
- The rooms of the detours have ceilings now (`opera-ceilings.ts`); the stage, the outer stair, the rim of the dome and the terraces stay open to the sky.

## What the machine measured (`PLAY=all LEVEL=opera`, upgrades on)

| Player | tries more, run by run | most in one part | seconds |
| --- | --- | --- | --- |
| fair | 1, 0, 3, 3, 0 (1.4 on average) | 2 | 919 to 1113 |
| good | 1, 2 | 1 | 1010 and 1093 |
| new | 1, 2 | 1 | 1060 and 1195 |

Five plays say little here, for one play takes anything from 0 to 6 tries. 45 fair plays with seeds that nothing was tuned on (501 to 515, 601 to 630) took 2.2 tries more on average, at most 6 in one play and 3 in one part. Eight good ones took 1.6 (at most 5), eight new ones 7.0 (at most 17). The five seeds of the test lie on the easy side: its 1.4 is not far above the 1 that it asks for at least.

Where the 99 tries of the 45 fair plays were lost: The String Gallery 21, Under the Stage 13, The Ballroom Overhead 13, The Great Organ 11, The Dome 9, The Sea of Boards 8, The Masquerade 6, The Flies 6, four other parts 12; none in The Rehearsal, The Library, The Scenery Store and The Last Aria. This comes from who arrives together and when (`pace` and `left` in `opera-programme.ts`): horns together with drums, masks or clackers, and lines that follow closer upon one another. No nightmare was changed for it.

Never stuck in those 61 plays, no falls in the nine. Four places where only the machine stood still are mended in `opera-pilot.ts`: the mast of the crown, the pillars of "The last lamps", the painted scenery of the store, a table of the cold supper.

Beyond that parts 2 to 15 were each played 24 times by themselves (The Sea of Boards 90 times), looking only for places to get stuck. Two of those plays, both in "The last lamps", ran out of a patience of 45 s while the last Lustre was still being fought; with the 90 s of `levels.test` 26 further plays of that part all came through.

`levels.test` passes. The opera has 18,168 health in all, another level 17,547: the coordinator decided that 85 % of the largest is enough for the finale, because more health only makes fights longer.

Traps found by playing and mended: behind a crate on the island (he and the nightmares could never reach one another), behind the painted scenes of the store, beside the ship and under its tipped deck and gangways, on the landing of the ferry (a Well-Crawler stayed below when he had already gone up to the stalls; it comes up after him now), and for the machine alone when it fled down from the stalls while the audience claps.

About 638,000 triangles in the still mesh (650,000 allowed), 876 lamps (one near a border counts in both storeys), in four storeys of light whose borders lie right below the floors.

## What is weak

- A person has not played any of this yet.
- The five seeds of `levels.test` are easier (1.4) than the opera is over many (2.2). Whatever makes it easier still may fall under the 1 that the test asks for.
- The second form has no scene of its own, as in the old opera: the curtain falls and the stage sinks within the fight.

## Files

Rules: `src/levels/places/opera.ts`, `-plan`, `-goals`, `-programme` (beats and parts), `-tools`, `-draft`, `-thunder`, `-pilot`, and `-below`, `-beyond`, `-above`, each with `-play`. Tests: `opera.test.ts`, `opera-rooms.test.ts`, `opera-gates.test.ts`. Picture: `scripts/levels/places/opera-below`, `-beyond`, `-above`, each with `-moves`; `opera-ground` draws the floors from the plan, `opera-dress` the walls, `opera-ceilings` what lies over the rooms, `opera-court` what lies below the outer stair. The light that a Lustre throws into the room: `scripts/levels/creatures/lustre-room.ts`.
