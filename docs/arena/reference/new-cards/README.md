# Six new cards

Painted with gflow on 29 December 2026 (`batch.py` holds the words), and built the same day, each with an awakened form. The numbers in use are `SPELLS` and `UPGRADED_SPELLS` in `src/arena/cards.ts`, and the rules are `src/levels/new-cards.ts`.

Each new card costs the same as one of the first six and takes over its key, so the hand stays at six cards. The player chooses among the cards of a key before a night begins and with every awakening, for free. An awakening stays with its card. The separate arena page keeps the first six.

Six more, built after these, are the third card on each key: [second/](second/README.md).

| Card | Key | Cost | Instead of | Fills the gap |
| --- | --- | --- | --- | --- |
| Sleepwalker | Q | 1 star | Lucid Sight | a decoy |
| Moonstep | C | 1 star | Stand Tall | moving far at once |
| Golden Thread | E | 2 stars | Embrace | one shot that counts for a group |
| Dreamcatcher | G | 2 stars | Weighted Blanket | turning shots back |
| Leave the Light On | F | 3 stars | Guardian Angel | holding a place |
| Counting Sheep | V | 3 stars | Collapse | clearing a lane |

## Sleepwalker

![Sleepwalker](sleepwalker.jpg)

- **Does:** a golden double walks ahead at 2 m/s for 5 s or until it has taken 60 damage. Nightmares within 12 m go for it. It ends in a burst: 20 damage within 3 m.
- **Use:** play it when surrounded, step aside, and shoot the backs they turn. Good for the Pursuer, whose back is his weak side.
- **Limit:** firing within 3 m of a nightmare draws that one back. Bosses are fooled for 1.5 s only.
- **Awakened:** Company of Sleepers: two doubles part ways for 7 s, 90 health each, and burst for 36 within 4 m. Shots no longer give him away.

## Moonstep

![Moonstep](moonstep.jpg)

- **Does:** he steps through a crescent moon to where he looks, up to 10 m away, and nothing hurts him on the way. Whoever stands on the line takes 22 damage and staggers.
- **Use:** line up two or three nightmares and go through them, or get out of a corner. Then turn round and shoot while they stagger.
- **Limit:** he needs a floor in plain sight. It must not cross a gate or a gap that a level uses to hold him.
- **Awakened:** Full Moon: 13 m, 36 damage, and a landing burst of 24 within 4 m. For 4.5 s the moon behind him stays open: played again, it takes him back for free.

## Golden Thread

![Golden Thread](thread.jpg)

- **Does:** sews up to 4 nightmares within 13 m together for 6 s. Half of what one of them takes, the others take too.
- **Use:** look at the middle of a group, play it, then hit the easiest weak spot with the Telescope.
- **Limit:** needs two targets. Shared damage fills no Lucidity, and a boss takes a quarter instead of half.
- **Awakened:** Woven Fate: up to 7 within 16 m for 9 s, sharing 65%. When one falls, a jolt of 24 runs through the rest.

## Dreamcatcher

![Dreamcatcher](dreamcatcher.jpg)

- **Does:** a web 3 m wide hangs before him for 5 s and turns with him. Bolts and rings that meet it fly back as gold: 15 damage each, 10 at most.
- **Use:** face whoever shoots from afar and walk at them. He can shoot through it.
- **Limit:** covers the front only, and stops neither claws nor charges.
- **Awakened:** Web of Dawn: 4.6 m wide for 8 s, 24 bolts at 24 damage, and it hurls back whoever walks into it.

## Leave the Light On

![Leave the Light On](lamp.jpg)

- **Does:** a street lamp grows where he looks and stands for 10 s. Its beam turns once in 2.5 s and reaches 8 m: 14 damage a pass, and weak spots it touches stay open for 2 s.
- **Use:** plant it where they come in, reload at its foot, and shoot the amber cracks just after the beam has passed.
- **Limit:** it cannot be moved, and walls stop the beam.
- **Awakened:** Every Light On: 12 s, two beams of 11 m at 18 damage. Within 3.5 m of it he heals 3 a second.

## Counting Sheep

![Counting Sheep](sheep.jpg)

- **Does:** seven cloud sheep leap one after another along a lane 3 m wide and 16 m long, in 2.4 s. Each does 12 damage and pushes; whoever three of them hit falls asleep for 3 s, until he is hurt.
- **Use:** play it down a corridor, a train roof or a bridge, where nobody can step aside. The first shot at a sleeper does double damage.
- **Limit:** a straight line that cannot be turned. Bosses are pushed by none and do not sleep.
- **Awakened:** The Endless Flock: a ram for 45 damage, then 12 sheep in a lane 4.2 m wide and 22 m long. Two hits bring sleep, for 5 s.
