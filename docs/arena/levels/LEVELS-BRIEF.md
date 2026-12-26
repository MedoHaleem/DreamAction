# Dream Action: level and boss design brief

For designers and agents from outside the project. It assumes that you have never seen the game or its code.
State of the code: 26 December 2026, on top of commit `cdf8b79`. That day all eight levels and bosses were reworked after two outside reports; the rework is **not committed yet**. Pictures and plans in `page/` still show the levels as they were before it.

**How to read it.** Chapters 1 to 4 are the rules that every proposal has to keep to. Chapter 5 describes the eight levels, chapter 6 the enemies, chapter 7 the bosses. Chapter 8 has the measurements, chapter 9 says where improvement is wanted, and chapter 10 says how to propose or build a change.

**How sure each statement is**

| Mark | Meaning |
|---|---|
| no mark | Read from the code. Where the older design documents say something else, the code is right. |
| *measured* | From a simulated player, not from people |
| *reading* | An interpretation by the author of this brief. Nobody has decided it. |

**The largest gap in what we know:** as far as the project notes say, the owner has not yet played these levels, the boss scenes or the rework of all eight bosses. Every statement about pace and difficulty comes from a simulated player. Nothing here proves that something is fun.

---

## 1. The game in one page

- **What it is.** A third-person action game in the browser: TypeScript, three.js, painted look. One player character, the **banisher** ("he" in the code and here), fights through eight dreams. Each dream is one level with a boss at its end.
- **What he does.** Runs, dives, leaps at marked places, shoots six weapons and plays six cards paid with stars. Stars come from hitting, and weak spots give more.
- **Tone.** A melancholic, painted night. Ordinary things turn wrong: luggage bites, a water tower stands up, a dress with no singer sings. Eerie, sometimes dryly funny, never gory. Hints are one short, dry sentence ("Eight sheets were hung out tonight. Count them.").
- **What a level is.** One place with **one rule of its own** (a train that runs, a street that is erased, a clock that beats once a second). Everything in the level uses that rule in a new role: scenery first, then cover, danger, weapon, and at last the boss.
- **Quality asked for.** The owner wants professional, AAA-grade level design: no straight corridors, every room its own idea, nothing that drags, bosses that look beautiful and finished.

Order of play: Night Train → Erased Street → Endless Pharmacy → Loose Rooftops → Clock Tower → Storm Bridge → Puppet Causeway → Hushed Opera.

---

## 2. The player: what every design has to fit

### Body and movement

| | |
|---|---|
| Size | radius 0.32 m, 1.8 m tall |
| Health | 100 |
| Speed | run 4.8 m/s, sprint 6.8, while aiming 2.6 |
| Dive (dodge) | 1.5 s in all, **safe for the first 0.52 s**, then 0.9 s before the next. So he can dodge once in 2.4 s. |
| Slow motion in a dive | Optional, time at 40%. Costs half of a bar that refills at 0.045 a second, and by 0.22 for each kill (0.38 for a heavy one). |
| After a hit | 0.6 s in which nothing hurts him |
| Leap | Only at marked golden edges, 3 to 4.5 m, 0.7 s |
| Fall | Costs 15 health and puts him back. It never ends the level. Drops of more than 5 m hurt. |
| Failure | He starts the current part again, and keeps his upgrades |

### Weapons

| Weapon | Shots | Damage | Reload, s | Weak spot | For |
|---|---|---|---|---|---|
| Lamplighter | 6 | 10 | 1.1 | × 2 | Exact, at any distance |
| Crescent | 2 | 9 × 6 | 1.3 | × 1.5 | Close up: fades from 4.5 to 12 m, breaks attacks |
| Telescope | 1 | 45 | 1.25 | × 2 | Far; goes through all in line |
| Nightlight | 24 | 4 | 1.35 | × 1.75 | Rapid; fades from 7 to 16 m |
| Favorite Toy | 4 | 22 | 1.45 | × 1.5 | Bursts, 2.6 m |
| Mirror | 5 | 16 | 1.2 | × 2.25 | Bounces twice. A bounced shot counts as coming from where it bounced, so it can reach a weak back. |

### Cards

He holds at most 3 stars. Damage fills them (0.012 a point, 0.015 on a weak spot, at most 0.8 a shot).

| Card | Stars | Effect |
|---|---|---|
| Lucid Sight | 1 | 5 s with the world at 22% speed |
| Stand Tall | 1 | Pushes back all within 6.5 m, 18 damage |
| Embrace | 2 | Removes one enemy within 9 m, +15 health |
| Weighted Blanket | 2 | 6 s at half damage, +10 health, slows enemies |
| Guardian Angel | 3 | 60 damage to its target, 30 to all within 5 m |
| Collapse | 3 | Pulls all within 5.5 m together, 48 damage |

### Upgrades

Between two parts he chooses one of three offered upgrades. There are twelve: one for each weapon and each card.

- **Weapons.** Twin Lamplighters (12 shots, flares on weak hits), Eclipse Barrels (4 shots, pierce near by), Astral Rail-Lance (65 damage, arcs), Meteor Shower (36 shots, every fourth a volley), Clockwork Supernova (30 damage, 4.4 m, cluster bombs), Kaleidoscope Sovereign (5 bounces).
- **Cards.** Sight 9 s at 14%; Stand Tall 9.5 m, twice; Embrace +30 health and a burst; Blanket 9 s at 65% less; Angel 80 damage with chain lightning; Collapse 8.5 m, 72 damage and an aftershock.

He passes five borders between parts, so **he meets a boss with up to five upgrades**. The first table of chapter 8 is without any, the second compares bosses with none and with five.

### What a part gives

A new part gives 40 health, 1 star and a full slow-motion bar. A heart on the way gives 30 health, a star 1.

---

## 3. How a level is built

```
Level
├─ 6 parts        name, metre where it begins, one line of text; a part is also the checkpoint
├─ path           corners of the way through, always on a floor
├─ floors, walls  boxes, posts, rings; each may have a name (so it can appear or vanish) or a mover
├─ movers         things that carry floors and walls: lifts, wheels, drifting roofs
├─ leaps, gifts   golden edges; hearts and stars
├─ beats          the programme, see below
├─ rules          what only this level does, 60 times a second
├─ meeting        the 10 to 16 s scene in which he meets the boss
└─ pilot          help for the simulated player where walking and fighting is not enough
```

A **beat** is one idea. It has:

- `at` (a metre on the path) and/or `after` (another beat) for its start;
- `comes`: who arrives, where, after how many seconds, or once only so many are left;
- `most`: how many of them may be there at once (5 if not said);
- `until`: how it ends. All of its enemies are down, a number of seconds, a metre reached, or an event of the level;
- `first` and `then`: named walls and floors that come or go, which is how gates work;
- `idea` (one sentence, unique in the level) and `says` (the hint on screen).

**Who may attack.** At most 2 in close combat and 1 from afar at the same time, however many are there. Beside a boss, 1 of each. An enemy that finds no way to him for 9 s comes out again elsewhere. Enemies walk straight and slide along walls: **there is no pathfinding**, so fights need open ground.

**Automatic tests** hold every level to this: exactly 6 parts; unique beats and ideas; exactly two newer enemy kinds and one boss (the opera has six kinds; midnight has the Tin Hussar of its own and borrows the Cuckoo); the whole path on floors; simulated players never get stuck and win in 165 to 300 s (opera 300 to 720 s); the opera is the longest and heaviest.

---

## 4. Design rules

### Rhythm and teaching

1. A level takes 3 to 5 minutes. The boss takes 45 to 75 s of it, any other part at most 45 s. Something new at least every 12 s.
2. **One idea to a beat, and never the same idea twice.**
3. Teach in this order: the enemy alone, then with the level's danger, then with the other enemy. The boss asks for all of it.
4. The level's own rule plays another role in each part.
5. One quiet place with a view, after part 3 or so, of 10 s at most.
6. The four old enemies (Intruder, Teeth, Phone, Pursuer) are guests: in at most four beats, never alone, at most three at once. The rooftops' last stand goes beyond this.
7. The first dream teaches. Its teaching rules stay simple.

### Fairness

8. Warnings last at least 0.6 s, for bosses 0.7 s, and can be read from the movement alone. (Old Teeth warn 0.4 s.)
9. No enemy appears within 4 m of him, or behind him without a sound first.
10. No attack may need two dives within 2.4 s.
11. Damage is 8 to 14 for enemies, 12 to 22 for bosses. A blow reaches exactly as far as the picture shows.
12. After every attack there is an opening.
13. What the level does to him it does to enemies as well, and harder. Luring them into it is always worth it.

### Space

14. Ways at least 2.6 m wide (planks 1.4), fights at least 8 × 8 m, boss places at least 20 m across.
15. Whatever closes behind him must be seen closing. The way on must be shown.
16. In every part something large stands far ahead and pulls him on. Best is a goal that is seen early and reached late.
17. No clutter in the lanes. Floors are calm and of middle brightness, so that figures stand out.

### Colour is a language

| Colour | Means | |
|---|---|---|
| Gold | his own, or where to go | |
| Ember red `#ff4a22` | this hurts, or is about to | shows its true outline and fills as time runs out |
| Amber `#ffb02e` | shoot here | |

Nothing else may glow in these three.

### Movement of enemies

Every attack has four phases: **gather** (slowly, the opposite way first), **a held moment** that reads as a silhouette, **the blow** (0.08 to 0.2 s, on the very frame at which the rules hurt), and **weight that settles**. Hips lead, chest and head follow, hands and cloth come last. Feet that stand do not slide.

### Budgets

| | |
|---|---|
| Enemy | 7,000 triangles |
| Boss | 16,000 triangles. Silent Scream is the exception: her test allows 75,000. |
| All still scenery of a level | 350,000 triangles |
| Already full | street 346,811 and rooftops 346,863: new detail there has to replace something |
| Little room | opera 327,386, pharmacy 306,860 |
| Room left | midnight 228,034, clock tower 209,884, bridge 196,637, train 178,969 |
| Drawn against rules | within 5 cm for whatever one stands on, hides behind or bumps into |

---

## 5. The eight levels

**How to read the tables.** Parts count from 1 here (the tools count from 0). "Starts" is the metre on the path. In "Who comes", times count from the start of the beat, and "≤2 left" means that it waits until so few are left. "Fair, s" is how long the beat lasts for the simulated player of middle skill (*measured*, mean of six runs). Beats can overlap.

Routes are `x,z,height` in metres. Facing +z, **left is +x**: on a plan seen from above with +z at the top, x runs to the left.

"Nominal health" adds up the figures of chapter 6. Several levels make some enemies tougher in certain beats so that their trick is seen before they fall; this is noted for each level.

### 5.1 The Night Train (`train`)

![The Night Train: in the game](page/train-game-1.jpg)

![The Night Train: concept painting of the whole level; the plan in the code differs in detail](page/train-map.jpg)

196 m · height 0 to 3.6 m · 11 beats · 3 leaps · 3 hearts, 3 stars · nominal enemy health 3690
Cast: 7 trunk, 4 conductor, 1 intruder, 2 teeth, 1 stoker

**Idea.** He boards a train that is leaving, and goes forward through it and over its roofs to the engine. The train stands still in the code, and the world runs past.
**Own rule.** Speed: whatever is not fixed slides, sweeps or falls behind.

1. **Platform** from 0 m, *“The last train is already leaving.”*
2. **Passenger carriage** from 33 m, *“All seats are free tonight.”*
3. **Roof run** from 68 m, *“The way forward is over the top.”*
4. **Dining carriage** from 123 m, *“Somebody has laid the tables.”*
5. **Goods wagon** from 154 m, *“Fresh air, for a moment.”*
6. **Engine** from 178 m, *“He has never once slowed down.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **platform** | 0 m | – | event “aboard” | 8 | The train will not wait: along a platform that crumbles behind him, into the last open door. *“It does not wait for anybody.”* |
| 1 | **luggage** | 9 m | trunk | all down | 10 | Left luggage: among trunks that stand about, one opens its lid. |
| 2 | **tickets** | 34 m | conductor | all down | 16 | Tickets, please: a narrow aisle, tickets along it, and benches as cover. *“Tickets, please.”* |
| 2 | **tunnel** | 44 m, after tickets | 2 trunk (1.1 s; 5 s), intruder (2.4 s) | all down | 14 | Tunnel: the lights go out for six seconds, and only what glows can be seen. *“Tunnel!”* |
| 3 | **arms** | 68 m | – | 91 m reached | 11 | Signal arms: they sweep one of three lanes, and a red light shows which. *“Red light: another lane.”* |
| 3 | **hatches** | 91 m, after arms | conductor | all down | 18 | Hatch to hatch: the Conductor comes out where he will, and the arms hit him too. *“The signals ask nobody for a ticket.”* |
| 3 | **gap** | after hatches | – | 123 m reached | 11 | Two gaps out of step: onto the brake van when it swings through the middle, and off it when it swings to the left. *“Two leaps. Wait for the gold lamp, both times.”* |
| 4 | **curve** | 130 m | 2 trunk (1 later: 5 s), conductor (9 s, ≤1 left) | all down | 26 | The curve: whatever is loose slides across every five seconds, and crushes. *“Hold on to something that does not move.”* |
| 5 | **quiet** | 154 m | – | event “seen” | 7 | Quiet: doors open on both sides, the river and the town below. |
| 5 | **uncoupled** | 168 m, after quiet | 2 trunk (1 later: 13 s), 2 teeth (2.8 s; 3.4 s), conductor (8 s) | event “pin-held” | 18 | The wagon is uncoupled: its floor falls away board by board while he holds the forward door. *“Hold the front door until its three lamps are lit.”* |
| 6 | **stoker** | 181 m | stoker | all down | 80 | The Stoker, on the tender; signals pass over it that hit only whoever is tall. *“Mind your head. He will not.”* |

**Dangers of the place**

| | Warning | To him | To them |
|---|---|---|---|
| Signal arms over one of three lanes, every 1.9 then 1.45 s on the run, 4.6 s in a fight | 1.5 s, red light | 14 | 30 |
| High arms in the boss fight, every 11 s | 3.4 s | pass over him | 90 to the Stoker, and he is dazed for 2.2 s |
| Gusts over the open tender, in the last phase, every 6 s | 0.9 s | push at 1.2 m/s | – |
| Sliding tables and luggage in the curve, every 5 s | 1 s | 12 | 22 |
| Tunnel | – | 6 s of darkness | – |
| Platform and goods wagon | cracks first | the floor falls away | falls too |

**Tougher here.** The Conductor has 330 health in *tickets*, 380 in *hatches*, 160 in *curve*, 180 in *uncoupled* (230 by itself).
**Two leaps.** The gap has a brake van in it that swings out of step: once on to it, once off.
**Boss.** The Stoker, on the tender. Coal heaps are cover, and the high arms are a weapon for whoever keeps him standing. In his last third the walls of the tender fall outwards.

Route: `-6.8,0,0 → -6.8,17.5,0 → -1.2,17.5,0 → 0,19.9,0 → 0,55,0 → 0,60.5,3.6 → 0,118,3.6 → 0,123.5,0 → 0,188,0`

### 5.2 The Erased Street (`street`)

![The Erased Street: in the game](page/street-game-1.jpg)

![The Erased Street: concept painting of the whole level; the plan in the code differs in detail](page/street-map.jpg)

254 m · height -1.4 to 1.4 m · 11 beats · 0 leaps · 1 hearts, 3 stars · nominal enemy health 2900
Cast: 6 blank, 2 hound, 1 phone, 1 chair; the level also calls hound and intruder

**Idea.** A street that paints itself ahead of him and is erased behind him.
**Own rule.** The white: bare canvas that follows, takes cover away, and heals the Blank.

1. **The white** from 0 m, *“Nobody has painted this yet.”*
2. **Parked cars** from 38 m, *“Nobody comes back for these.”*
3. **Small square** from 97 m, *“The fountain has been dry for years.”*
4. **Laundry alley** from 128 m, *“Monday is washing day.”*
5. **School yard** from 154 m, *“The bell has rung. Nobody went in.”*
6. **Coffee house** from 226 m, *“One lamp is still lit.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **drawn** | 0 m | – | event “street” | 8 | The street paints itself, a few metres ahead of his feet. *“Walk. The street will follow.”* |
| 1 | **faceless** | 19 m, after drawn | blank | all down | 7 | The first Blank steps out of the canvas and wipes the lamp post beside it away. *“It has no face, and wants none near.”* |
| 2 | **cover** | 41 m | 2 blank (1 later: 0.8 s) | all down | 16 | Every stroke of a brush takes a piece of the car he stands behind. *“Nothing here lasts.”* |
| 2 | **run** | after cover | – | 91 m reached | 8 | The white leaps ahead: through rows of cars, with gaps that change sides. *“Run.”* |
| 3 | **dogs** | 100 m, after run | 2 hound (1 later: 0.8 s) | all down | 23 | Two Hounds circle and only come from behind; the fountain keeps his back free. *“Keep something at your back.”* |
| 3 | **paint** | after dogs | – | event “paved” | 19 | Four hanging buckets hold the paint for the bridge that leads out. *“There is still paint in the buckets.”* |
| 4 | **sheets** | 130 m, after paint | blank | event “hung” | 14 | Shadows on the washing show who comes, and a shot tears a sheet down. *“Someone is hanging behind the washing.”* |
| 5 | **quiet** | 155 m, after sheets | – | 180 m reached | 8 | Quiet: chalk drawings that move a little, and an old man on a chair. |
| 5 | **chalk** | after quiet | phone | event “yard” | 22 | Drawn dogs step out of the ground when he crosses their leads. *“Mind their leads.”* |
| 6 | **terrace** | 227 m, after chalk | 2 blank (1 later: 0.8 s) | event “dusk” | 20 | The white on both sides leaves eight metres between the tables. *“It is coming in from the sides.”* |
| 6 | **chair** | 244 m, after terrace | chair | all down | 85 | The Empty Chair, on a round square that the white makes smaller. *“Somebody kept this seat for you.”* |

**Dangers of the place**

| | |
|---|---|
| The white | Starts 8.5 m behind him, creeps at 1.2 m/s, follows at 3.4, runs at 4.4 in the chase. Costs 6 health a second inside it. It waits at a border until a fight is won. |
| Brushes | Each stroke of a Blank takes one piece of a car, table or lamp out of the world |
| Terrace | The white closes from 7 to 4 m on both sides |
| Round square | 12.2 m in radius, 9 m from the last phase of the boss on |
| Buckets of paint | Four over the small square paint the bridge that leads out. Three over the round square, in the last phase: each gives an island of 3.5 m for 12 s, and marks the sitter if the Chair stands within 5 m |

**Tougher here.** Blanks have 200 to 275 health instead of 120, Hounds 70 to 125 instead of 25, the last Intruder behind the sheets 250, the Phone 55.
**Height.** The fountain stands in a sunken basin; a laundry stair leads to a drop behind the washing; a stoop in the school yard is drawn step by step ahead of him.
**Boss.** The Empty Chair, on a round square that the white makes smaller.

Route: `0,0,0 → 0,34,0 → 11.7,53.4,0 → 16.1,55.3,0 → 15.8,63.4,0 → 23.4,66,0 → 23.1,74.1,0 → 28.8,78.1,0 → 31.4,88.2,-1.4 → 45.3,109.2,0 → 37.4,135.4,0 → 46.9,134.3,0 → 47.2,143.7,1.4 → 50.1,149.6,0 → 32.1,157.5,0 → 47.7,158.6,0 → 43.4,164.9,0 → 60.4,187.4,0`

### 5.3 The Endless Pharmacy (`pharmacy`)

![The Endless Pharmacy: in the game](page/pharmacy-game-1.jpg)

![The Endless Pharmacy: concept painting of the whole level; the plan in the code differs in detail](page/pharmacy-map.jpg)

220 m · height -3.8 to 0 m · 13 beats · 0 leaps · 4 hearts, 5 stars · nominal enemy health 3940
Cast: 12 queuer, 3 blister, 2 teeth, 1 phone, 1 wrongname; the level also calls blister

**Idea.** He only wants Mariam's tablets. The back wall of the small shop slides away, and it never ends. The only level with a ceiling.
**Own rule.** Shelves, belts and drawers move. Looking matters: Queuers are stone while he looks.

1. **Street door** from 0 m, *“Open day and night, says the door. It means it.”*
2. **Waiting hall** from 18 m, *“Some have been here since spring.”*
3. **Long aisle** from 52 m, *“Third shelf on the left, they said.”*
4. **Conveyor store** from 100 m, *“Every box is on its way to someone else.”*
5. **Cold room** from 145 m, *“Keep below five degrees.”*
6. **Round counter** from 175 m, *“Name, please.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **the bell over the door** | 0 m | – | event “back wall” | 8 | He enters the small shop from the street, and the back wall slides away, and the one behind it, and the one behind that: it is endless. *“Only a moment. Only her tablets.”* |
| 2 | **take a number** | 21 m, after the bell over the door | 3 queuer (2 later: 2.2 s; 7 s, ≤1 left) | all down | 14 | Rows of still figures in line. They move only when he does not look. *“Please take a number.”* |
| 2 | **now serving** | 37 m, after take a number | 3 queuer (2.9 s) | event “boards shorted” | 23 | The board over the hall calls a number; those with it all turn their heads to him at once, and more get up until its three relays are shorted. *“Now serving: 47.”* |
| 3 | **under the shelves** | 54 m | blister | event “nothing under the shelves” | 15 | Something runs in the gap below the shelves; lines of light show where it will come out. *“Something is on the wrong shelf.”* |
| 3 | **the aisle narrows** | 68 m, after under the shelves | – | 100 m reached | 14 | Shelves slide together behind him and open in front of him; drawers shoot out after a rattle. *“Keep the aisle clear, please.”* |
| 4 | **against the belt** | 102 m | 2 blister (1 later: 6 s, ≤1 left), 2 teeth (4 s; 5.2 s) | all down | 23 | Two belts carry him sideways and back; boxes come along them, as cover that travels. *“This side up.”* |
| 4 | **the press** | 125 m, after against the belt | 3 queuer (2.2 s; 6.4 s; 9 s, ≤0 left) | event “stamped” | 11 | A stamp comes down every 4 s; it wants two of the nightmares, lured under it, before it lets him by. *“Hands off while it is stamping.”* |
| 5 | **quiet, and cold** | 146 m | – | event “her drawer” | 8 | Blue light, breath in the air, one drawer with Mariam's name. *“For Mariam. To be collected.”* |
| 5 | **the light fails** | 159 m, after quiet, and cold | 3 queuer (1 later: 3.7 s), phone (4 s) | all down | 11 | The room blinks: dark for 1 s in every 3, and Queuers cover ground in the dark. *“The light will be seen to.”* |
| 6 | **the wall of drawers** | 182 m | – | event “all drawers shut” | 24 | A ring of drawers opens in turn, and Blisters come out of the open one, unless he shoots its knob. *“Please shut the drawers.”* |
| 6 | **the wrong name** | after the wall of drawers | wrongname (2.3 s) | event “boss-stage-1-broken” | 39 | The Wrong Name, in the round hall, with the counter as cover until it breaks. *“That is not the name we have here.”* |
| 6 | **cold-collapse** | after the wrong name | – | event “in the cellar” | 6 | The counter falls in with all that lay on it; the way goes down after it, past what was put aside, and a shutter falls behind him. *“Keep below five degrees. Do not misplace.”* |
| 6 | **unclaimed-dose** | after cold-collapse | – | all down | 37 | The Unclaimed Dose: without its boxes it is thin and quick, and in the dark only its bottle is seen. *“This one was never collected.”* |

**Dangers of the place**

| | Warning | To him |
|---|---|---|
| Drawers that shoot out in the narrow aisle | 0.7 s rattle | 9 |
| The press, every 4 s | 1 s | 20. An enemy under it falls at once. |
| Belts | – | carry him sideways and back, and bring boxes as cover |
| Failing light | flickers | 1 s of darkness in every 3, in which Queuers move |
| Wall of drawers | rattles | Blisters crawl out unless the knob is shot |
| Light of the cellar, second arena | buzzes for 0.85 s | dark for 1 s in every 5, and the boss runs |

**Goals.** Three relays short the boards that call more Queuers; the press lets him by once it has stamped two.
**Height.** A desk 2 m up beside the second belt, a cold room lower than the store, a cellar at −3.8 m.
**Tougher here.** Shots at Queuers count 0.32 to 0.6, so each stands like 100 to 190 health. Blisters are easier than their figure: shots count 1.3 to 2 times.
**Boss, in two arenas.** The Wrong Name, in the round hall. The counter is cover until it breaks. A drawer comes up behind the boss now and then: shoot its knob and it is driven into its back for 85, and dazes it for 2 s (four times at most). When its bar is empty the counter falls in, and he goes down after it into a cellar of 22 × 22 m with four pillars and two belts (2.5 m/s). There waits the Unclaimed Dose.

Route: `0,-7,0 → 1.4,18,0 → 0,138.4,0 → 2.2,145.8,-1 → 0,147.3,-1 → 0,178,0 → 0,191,-3.8 → 0,210.5,-3.8`

### 5.4 The Loose Rooftops (`rooftops`)

![The Loose Rooftops: in the game](page/rooftops-game-1.jpg)

![The Loose Rooftops: concept painting of the whole level; the plan in the code differs in detail](page/rooftops-map.jpg)

209 m · height 0 to 4.4 m · 11 beats · 10 leaps · 2 hearts, 3 stars · nominal enemy health 4780
Cast: 7 washing, 3 dish, 9 teeth, 1 intruder, 1 cistern

**Idea.** Roofs that hang over nothing under a red moon, and a water tower that has been watching.
**Own rule.** The gap: planks bend, roofs drift, wind blows towards the edge, slabs break, one floor tips.

1. **Laundry roof** from 0 m, *“Nobody hung this out to dry.”*
2. **Dish roof** from 37 m, *“Something up here has very good reception.”*
3. **Pigeon loft** from 78 m, *“Even the pigeons stay indoors tonight.”*
4. **Clothes line crossing** from 97 m, *“Every roof goes its own way.”*
5. **Bare pillars** from 153 m, *“Nobody ever finished this house.”*
6. **Water tower** from 204 m, *“It has held its breath for years.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **sheet** | 0 m | washing | all down | 8 | A sheet is not a sheet: one of nine on the lines has two hollow eyes. *“Eight sheets were hung out tonight. Count them.”* |
| 1 | **lines** | 20 m, after sheet | 2 washing (1 later: 1.6 s) | all down | 13 | Along the lines: they are its road, and shot down from one it is slow on foot. *“The lines are its road.”* |
| 2 | **head** | 38 m | dish | all down | 17 | It turns its head: a red cone sweeps the roof, and chimneys and tanks throw shadows in it. *“Chimneys keep secrets. Stay behind them.”* |
| 2 | **plank** | 51 m, after head | dish | all down | 13 | The plank: nine metres without cover, and the dish on the far side can see it. *“Wait until it looks away. Or make it.”* |
| 3 | **wind** | 79 m | 3 teeth (2.6 s; 4.6 s; 4.9 s), intruder (8.4 s) | event “loft-opens” | 11 | The wind: gusts push towards the open edge, and laundry and pigeons show them first. *“The laundry feels the wind before you do.”* |
| 3 | **quiet** | after wind | – | 6 s | 6 | Quiet: the loft opens and hundreds of pigeons fly against the moon. |
| 4 | **drift** | 100 m, after wind | – | event “docked” | 13 | Drifting roofs: three small ones float past one another, and he leaps when they are near. *“They always come back. Leap when they do.”* |
| 4 | **washing-day** | after drift | dish, 2 washing (1.4 s; 4 s) | all down | 18 | It throws the washing: a dish holds him in its beam while Washing comes along the lines. *“One looks for you. The others fetch you.”* |
| 5 | **falls** | 154 m | – | 185 m reached | 7 | The house falls away under him: each slab breaks off two seconds after he steps on it. *“Do not stop.”* |
| 5 | **stand** | 192 m, after falls | 2 washing (1 later: 5 s), 6 teeth (2 s; 6.5 s; 10.5 s) | 15 s | 15 | Hold the balance: for a quarter of a minute one last slab tips towards wherever most of them stand, and whoever is pushed near its edge is gone. *“Hold the balance. Push them off.”* |
| 6 | **cistern** | 207 m | cistern | all down | 70 | The Cistern, on a great flat roof that loses its edges, with the red moon behind it. *“The water tower turns round.”* |

**Dangers of the place**

| | |
|---|---|
| Wind | Every 5 s: laundry shows it at 2.8 s, the gust at 3.8 s pushes at 3.7 m/s towards the open edge. Three gusts open the loft. Light enemies are blown off. |
| Drifting roofs | One round in 10 s; the leap is there while they are near |
| Slabs | Break 2 s after he steps on them, come back after 6.5 s |
| Tipping slab, 9 × 9 m | Leans towards the side with more weight; he weighs 1, a Teeth 0.85, a Washing 0.6 |
| Last roof | Loses one edge at 66, 50 and 33% of the boss. With the third the whole house leans by 6°: water and puddles run downhill |

**A trick for the Mirror.** A chimney clad in tin sends a shot back into the weak back of the far dish. Nothing says so on screen.
**Boss.** The Cistern, on a flat roof that gets smaller and then leans.

Route: `2,-2,0 → 0,3,0 → 0,25,0.4 → 4.6,43.6,0.9 → 8.4,47.5,0.9 → 26.5,49,1.4 → 26,74.5,3.2 → 28.3,76.8,3.2 → 26,79.4,3.2 → 26,103.5,3.2 → 21,114,3.3 → 21,134.2,3.6 → 25.2,134.2,3.6 → 25.2,145.6,3.4 → 13.7,145.6,3.6 → 13.7,168.4,4.4`

### 5.5 The Clock Tower (`stairwell`)

![The Clock Tower: in the game](page/stairwell-game-1.jpg)

![The Clock Tower: concept painting of the whole level; the plan in the code differs in detail](page/stairwell-map.jpg)

221 m · height -22 to 0 m · 11 beats · 3 leaps · 3 hearts, 2 stars · nominal enemy health 3730
Cast: 11 cuckoo, 4 winder, 1 phone, 2 teeth, 1 bell

**Idea.** Down the inside of a great clock, around an open shaft, on to its glass dial just before midnight.
**Own rule.** One beat a second. Everything in the tower moves on it.

1. **Attic door** from 0 m, *“The only way out is down.”*
2. **Broken stair** from 32 m, *“Nobody has mended it for a hundred years.”*
3. **Wall of clocks** from 63 m, *“Forty clocks, and all of them are right.”*
4. **Gear bridge** from 95 m, *“The works have no use for a floor.”*
5. **Hanging stair** from 152 m, *“It hangs on three chains.”*
6. **The dial** from 180 m, *“It is almost twelve.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **down** | 0 m | – | 22 m reached | 7 | Down: out of the attic and around an endless shaft on a narrow ledge, while the pendulum swings up out of the depth beside him. |
| 1 | **cuckoo** | 22 m | 2 cuckoo (≤0 left; 4 s, ≤0 left) | all down | 10 | Cuckoo: on the stroke twelve little doors open, and only one of them holds something with a beak. *“Twelve doors, and one of them is lived in.”* |
| 2 | **pendulum** | 32 m | – | 52 m reached | 6 | The pendulum: the stair is broken, and it swings through the gap every four seconds. Leap behind it. *“It comes back every four seconds.”* |
| 2 | **winder** | 52 m | winder | all down | 10 | It winds down: the first Winder fights fast and then slower and slower, until he stops and winds himself up. *“Somebody has wound him up.”* |
| 3 | **clocks** | 80 m | 4 cuckoo (when the level calls it) | event “clocks-silenced” | 21 | Every clock strikes at once: at each full round of the hand all throw out their birds, until the twelve with hearts of amber that lead them are shot silent. *“Twelve of them lead the others.”* |
| 4 | **gears** | 95 m | – | event “on-wheel” | 16 | Teeth of brass: two great wheels turn into each other; he rides on the rim and changes from one to the other. *“Step on, and let it carry you.”* |
| 4 | **wheel** | after gears | 2 winder (1 later: 4 s) | all down | 26 | Fight on a wheel: the floor turns under everybody, and cover comes round with it. *“They were not wound at the same time.”* |
| 5 | **quiet** | 152 m | – | 167 m reached | 9 | Quiet: the stair hangs in front of the open louvres: the river, the town, midnight not yet. *“Not midnight yet.”* |
| 5 | **chains** | 167 m | 5 cuckoo (4 later: 3 s; 5 s; 8 s; 10 s), phone (4 s) | 15 s | 15 | Chains: fifteen beats until the hatch is down, on a stair that sways like the pendulum, and each chain that a Cuckoo cuts lowers one side. *“Keep them off the chains until the hatch is down.”* |
| 6 | **hands** | 204 m | winder, 2 teeth (6 s; 10 s) | all down | 12 | Between the hands: on the glass dial the two hands sweep around at knee height: dodge through. *“Mind the hands.”* |
| 6 | **toll** | after hands | bell (2 s) | all down | 77 | The Toll: the hands stand still for it, and move on once at each mark. *“It has come to strike the hour.”* |

**Dangers of the place**

| | |
|---|---|
| Pendulum | Crosses the gap in the stair, there and back in 4 s; 14 to him, 30 to them |
| Wall of forty clocks | Every 8 s each throws its bird: 12. Twelve with amber hearts (24 health) lead the others, and take those near them into silence. |
| Gear wheels | Jerk on by 30° with every beat; four plates of rim to ride on |
| Hanging stair | He holds it for 15 beats, until the hatch is down. Three chains: each that a Cuckoo cuts through lowers one side, and he slides. |
| Hands of the dial | 12 to him, 14 to them. In the boss fight they stand still and move on at its first mark. After its last mark the big hand ticks on by 30° every 3 s, 1 s of warning: 16 to him, 50 to the Toll, which it dazes for 0.9 s. |

**Tougher here.** The first Winder takes at most 45% of a shot until he winds himself up for the first time.
**Boss.** The Toll. Its attacks begin on the beat.

Route: `12.1,2.8,0 → 10.1,8.4,0 → 3.6,12.7,0 → -7.7,9.2,0 → -11,4.9,-0.2 → -9.5,-7.4,-3.6 → -1.8,-11.9,-3.6 → 6.9,-9.8,-3.6 → 11.3,4.1,-7.4 → 7.9,9.9,-7.4 → -1.9,11.9,-7.7 → -11.6,3.1,-12 → -11.4,-5.4,-12 → -8,-7.1,-12 → -0.4,-5.3,-12 → 2,-7,-12 → 4,-5.7,-12 → 3.9,-1.1,-12 → 9.1,1,-12 → 10.5,5,-12 → 0,14,-14 → -3.5,9.6,-14 → -8.5,11.7,-14 → -10.6,9.9,-14.5 → -11.1,-9.3,-22 → -8.3,-8.6,-22 → 3.5,3.6,-22`

### 5.6 The Storm Bridge (`bridge`)

![The Storm Bridge: in the game](page/bridge-game-1.jpg)

![The Storm Bridge: concept painting of the whole level; the plan in the code differs in detail](page/bridge-map.jpg)

246 m · height -2.6 to 0 m · 13 beats · 7 leaps · 4 hearts, 4 stars · nominal enemy health 2700
Cast: 6 lampeel, 3 crab, 6 teeth, 2 intruder, 1 leviathan; the level also calls crab

**Idea.** Something in the river keeps up with him from the first step. The boss is seen all along, and fought at the end.
**Own rule.** The river: waves over the deck, deep water that slows, a serpent that turns the bridge.

1. **Promenade** from 0 m, *“The lamps are going out.”*
2. **Stranded cars** from 43 m, *“Nobody came back for them.”*
3. **Broken gap** from 79 m, *“It was one bridge once.”*
4. **Swing span** from 113 m, *“Built to let ships through.”*
5. **Sunken deck** from 147 m, *“Here the river won.”*
6. **Far gate** from 197 m, *“The other bank, and what guards it.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **goes-along** | 1 m | – | 29 m reached | 6 | Coils rise and sink beside the bridge as he walks; lamps go out one after another as it passes. *“Something in the river keeps up with you.”* |
| 1 | **lamp-too-many** | 29 m, after goes-along | lampeel | all down | 11 | One street lamp stands in the middle of the way, and is held by a mouth. *“All the lamps are out but one.”* |
| 2 | **one-walks** | 48 m | crab | all down | 23 | One of these cars walks. *“One of these cars is not empty.”* |
| 2 | **waves** | 62 m, after one-walks | 4 teeth (0.4 s; 2.5 s; 5 s; when the level calls it), lampeel (1.2 s) | all down | 14 | Every 6 s a wave sweeps the deck from the left; behind a car one keeps standing, in the open one is carried to the rail. *“When the water draws back, get behind a car.”* |
| 3 | **leap** | 79 m | – | 104 m reached | 6 | The deck is torn: a hanging girder, a girder that tips, and the head that rises between them. *“Run, and you leap. Do not wait on the girder.”* |
| 3 | **two-lamps** | 104 m, after leap | 2 lampeel | all down | 9 | Two Eels light one another: only one shines at a time, and only the dark one can be hurt well. *“Shoot the one that is dark.”* |
| 4 | **turns** | 119 m | crab (0.8 s), 2 intruder (7 s; when the level calls it) | event “span-met” | 24 | The middle span swings round with him on it, and he has to hold out until its far end meets the other bank. *“The river turns the bridge. Hold out until it lands.”* |
| 4 | **quiet** | 137 m, after turns | – | 145 m reached | 9 | The keeper's hut: a dry place, a lantern, rain on tin. *“He left the lantern on for somebody.”* |
| 5 | **under-water** | 151 m | 2 lampeel (0.4 s; 7 s), 2 teeth (2.2 s; 5 s) | all down | 18 | The deck lies half a metre deep: he is slower there, the wrecks are dry, and Eels come only out of the water. *“The water slows you. The wrecks are dry.”* |
| 5 | **hammer** | 187 m, after under-water | crab (0.2 s) | event “hammered” | 9 | The gate is jammed with wrecks, and only the Crab's charge breaks it. *“Let it charge the gate. Then step aside.”* |
| 6 | **leviathan** | 201 m | leviathan | event “boss-stage-1-broken” | 50 | Boss: the Leviathan, on a deck with water on three sides. *“This is what followed you.”* |
| 6 | **span-collapse** | after leviathan | – | event “lock-shut” | 9 | The landing tears apart behind him: over a sinking scow he leaps down into a drained dock, and it comes in after him. *“The deck is going. Run for the water, and leap.”* |
| 6 | **leviathan-beached** | after span-collapse | – | all down | 29 | The Leviathan on dry stone, with all of its length: bait it into a bollard, and stand high when the water comes. *“The lock holds. Now neither of you leaves.”* |

**Dangers of the place**

| | |
|---|---|
| Waves | Every 6 s. The water draws back for 1.5 s, then crosses the deck from the left: 8, and carries him 4 m. Behind a car one keeps standing. It takes enemies over the rail. |
| Tipping girder | Leans under his weight, and the head bites it off |
| Swinging span | Turns by 90° in five pushes, one every 5 s. After the third the serpent's tail falls across it: 14 |
| Sunken deck | Half a metre of water slows him; Lampeels come up only there; the wrecks are dry |
| Jammed gate | Only the charge of a Crab breaks it |

**Tougher here.** Shots at Crabs and Lampeels count 0.3 to 0.75. Of two Lampeels the shining one takes only 20%, the dark one 90%.
**Boss, in two arenas.** The Leviathan, on a deck with water on three sides. When its first bar is empty the landing breaks up strip by strip, and over a sinking scow he leaps down into a drained dock of 24 × 22 m at −2.6 m with bollards. A lock gate shuts, and it lies there with all of its length.

Route: `0,-8,0 → 0,116,0 → 21.5,116,0 → 27,116,-2.1 → 31.7,115,-1.3 → 38.2,118,-1.3 → 44,114.4,-1.3 → 48,116,-2.1 → 86.5,116,-1 → 86.5,135,-2.6 → 90,137.6,-2.6 → 90,146,-2.1`

### 5.7 The Puppet Causeway (`midnight`)

![The Puppet Causeway: plan from above, drawn from the code](page/midnight-plan.svg)

![The Puppet Causeway: twelve places along the way](page/midnight-tour.jpg)

340 m · height 0 to 8.8 m · 18 beats · 0 leaps · 5 hearts, 6 stars · nominal enemy health 4270
Cast: 12 tin_hussar, 8 cuckoo, 4 teeth, 2 intruder, 1 pursuer, 1 phone, 1 marionette

**Idea.** He is the size of a toy. A great S leads through a toy theatre that hangs in the night, always in sight of the Great Clock, whose hand moves from eight towards twelve as he goes.
**Own rule.** Every room is one toy: first seen still, then moving, then he fights beside it. Its own enemy is a toy as well, the Tin Hussar.

1. **The Toy Theatre** from 0 m, *“Somebody has hung the puppets away. Not all of them sleep.”*
2. **The Pendulum Walk** from 33 m, *“There is the Great Clock. The way to it bends.”*
3. **The Toymaker’s Bench** from 95 m, *“You are as small as his toys. Mind the boxes.”*
4. **The Midnight Carousel** from 155 m, *“Nobody rides at this hour.”*
5. **The Domino Fall** from 257 m, *“One push, and there is a way.”*
6. **Midnight** from 326 m, *“Twelve strokes. The Marionette descends.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **b-wake** | 0 m | – | 14 m reached | 7 | Rows of puppets hang in the dark wings, and turn their heads after him, until the shutter before the stage goes up. *“They are only puppets.”* |
| 1 | **b-limelight** | 16 m, after b-wake | tin_hussar (frozen), cuckoo (3 s, ≤0 left) | all down | 11 | A lamp goes on, and a tin soldier stands in it: in its wandering light every shot counts twice. *“His drum holds shots off. In the light they count twice.”* |
| 1 | **b-reveal** | after b-limelight | – | 34 m reached | 7 | The great curtain rises, and beyond everything stands the Great Clock. *“The curtain goes up.”* |
| 2 | **b-pendulums** | 37 m | – | 74 m reached | 12 | Three pendulums cross a bridge that climbs and bends, each a beat behind the last. *“Wait for the swing, then go.”* |
| 2 | **b-lured** | 42 m | 2 teeth (0.8 s; 3.4 s), tin_hussar (1.6 s) | event “pendulum-latches” | 6 | Two latches hold the gate at the head of the bridge, and spring when a pendulum strikes a nightmare. *“Two latches. Let the pendulums strike them.”* |
| 2 | **b-duel** | 81 m, after b-lured | tin_hussar, 2 cuckoo (4 s; 7 s) | all down | 13 | A Tin Hussar duels on the terrace while the doors of two tall cuckoo houses fly open. *“He runs down after a charge. Hit the key in his back.”* |
| 3 | **b-jacks** | 98 m, after b-duel | 2 intruder (1 later: 4 s, ≤2 left), 2 tin_hussar (1 later: 9 s, ≤1 left) | event “boxes-jammed” | 7 | Three jack-in-the-boxes crank themselves up and strike along red lanes, until he jams the crank of each. *“Shoot the crank while it turns: that jams the box.”* |
| 3 | **b-rehearsal** | after b-jacks | 2 tin_hussar (1 later: 0.8 s) | all down | 20 | Two Hussars march in step between the mask flats: whoever is wound up too far whirls through the other. *“Hit the key while it turns, and he mows the others down.”* |
| 3 | **b-paper** | 126 m, after b-rehearsal | tin_hussar (frozen), cuckoo (5 s) | all down | 11 | Paper screens cross the gallery: a shadow tells who waits behind, and three shots tear them. *“Shadows on the paper. Three shots tear a screen.”* |
| 4 | **b-still** | 155 m, after b-paper | – | 177 m reached | 6 | The carousel stands still in the moonlight, with a heart and a star inside its ring. *“It stands still. For now.”* |
| 4 | **b-gallop** | after b-still | pursuer, teeth (1 s), tin_hussar (2 s) | all down | 17 | The carousel wakes: its horses gallop round, and ride down whoever stands on their track. *“Off the track! Stay inside the ring, or outside it.”* |
| 4 | **b-hand** | 189 m, after b-gallop | – | 256 m reached | 17 | An open wooden hand carries him through the night, past the face of the clock. *“Step on to the hand.”* |
| 5 | **b-quay** | 257 m, after b-hand | tin_hussar (frozen), cuckoo (2.5 s) | all down | 8 | On the quay beyond, a Hussar stands like a toy before the first of ten dominoes, his back to the hand. |
| 5 | **b-dominoes** | after b-quay | – | event “dominoes-lie” | 7 | He leans on the first domino, and they fall, one after another, and lie as a bridge. *“Lean on it. One push.”* |
| 5 | **b-file** | 268 m, after b-dominoes | 2 cuckoo (1 later: 1.5 s) | 296 m reached | 6 | The fallen dominoes are a bare spine over the void, and Cuckoos dive at whoever crosses it. *“Do not stand and fight. Cross.”* |
| 5 | **b-bell-hall** | 298 m, after b-file | tin_hussar, cuckoo | all down | 13 | A Hussar charges under the bells, across the widest pendulum of all. |
| 5 | **b-curtain-call** | after b-bell-hall | teeth, phone (1 s), tin_hussar (2 s) | all down | 11 | The last call: Teeth, a Phone and a Hussar before the portcullis, in the limelight. *“The limelight again. Use it.”* |
| 6 | **b-midnight** | 327 m | marionette (when the level calls it) | event “marionette-fell” | 68 | The portcullis seals, the clock strikes twelve, and the Marionette descends into the arena. |

**Dangers of the place**

| | Rhythm | To him | To them |
|---|---|---|---|
| Limelight, 2.3 m | wanders | – | every shot counts twice |
| Pendulums | 3.3 s; 4.1 s in the bell hall | 10; 12 | 18 |
| Jack-in-the-boxes | one blow in 6.6 s each, 1.35 s of warning; a shot at the turning crank jams one for good | 10 | 34 |
| Paper screens | three volleys tear one | – | – |
| Carousel horses | gallop on one track, 1.6 s of warning | 10 | 30 |

**Goals.** Two latches at the head of the pendulum bridge spring when a pendulum strikes an enemy.
**Boss.** The Marionette, on the arena's clock face with five pillars, after a 12.5 s midnight scene of its own.
**Fixed.** The scene and the arena are told in world metres. Between z −30 and the clock nothing that stands still may rise within 4 m of x = 0.

Route: `38,-131,0 → 31,-128.6,0 → 17,-128,0 → 14,-122.5,0 → 12.7,-103.1,0.6 → 8.8,-96,1.3 → 2.8,-90.7,1.9 → -7.3,-87.2,2.8 → -35.4,-85.4,3 → -36,-76,3 → -30,-71,3 → -19.5,-69,3 → -12.8,-73,3 → -6,-69,3 → 2.1,-71,3 → 9.3,-71,6 → 12.4,-70,6 → 13.1,-62,6 → 16.2,-57.4,6 → 24,-54.4,6 → 24,-43.9,6 → -1.4,-48,8.7 → -26.8,-52,3 → -35.3,-50,3 → -35.3,-44.4,2.7 → -31.5,-39.4,2.2 → -6.6,-38.6,0 → 0,-36.4,0 → 0,0,0`

### 5.8 The Hushed Opera (`opera`)

![The Hushed Opera: plan from above, drawn from the code](page/opera-plan.svg)

![The Hushed Opera: twelve places along the way](page/opera-tour.jpg)

421 m · height -5 to 6 m · 20 beats · 1 leaps · 10 hearts, 7 stars · nominal enemy health 10577
Cast: 17 metronome, 15 horn, 14 harp, 11 drum, 7 masque, 5 organ, 1 scream

**Idea.** The final challenge. Once around a stage on which nobody sings, and at last on to it. The stage is seen at metre 85 and reached at metre 400.
**Own rule.** Every room is an instrument, and strikes enemies as well. On the stage the instruments come back.

1. **Overture** from 0 m, *“Somewhere beyond these doors, a singer has lost her voice.”*
2. **The String Gallery** from 85 m, *“There is the stage. The way to it goes all around the house.”*
3. **Under the Stage** from 142 m, *“Ropes, sacks and thunder. This is how miracles are made.”*
4. **The Masquerade** from 224 m, *“Behind every mask, another stolen voice.”*
5. **The Great Organ** from 287 m, *“All the stolen voices, in one breath.”*
6. **The Last Aria** from 372 m, *“The hall holds its breath.”*

| Part | Beat | Starts | Who comes | Ends when | Fair, s | The idea, and the hint on screen |
|---|---|---|---|---|---|---|
| 1 | **tempo** | 13 m | 2 metronome (1 later: 6 s, ≤2 left) | event “tempo” | 6 | A metronome keeps time around the box office, and a second one answers it, under a chandelier on an amber knot *“Bring the chandelier down on their beat: shoot its amber knot.”* |
| 1 | **breath** | 44 m, after tempo | horn, 2 metronome (6 s, ≤2 left) | all down | 11 | Horns blow across the horseshoe stair while he climbs it, and metronomes come down to meet him *“Horns over the stair. Climb between their notes.”* |
| 1 | **duet** | 69 m, after breath | 2 metronome, 3 horn (2 later: 6 s, ≤2 left) | all down | 16 | Two arms of the stair meet: a soloist behind a row of metronomes *“Keep a clear line to the soloist.”* |
| 2 | **strings** | 92 m, after duet | 2 harp, 2 metronome (1 later: 6 s, ≤2 left) | event “strings” | 6 | Harps cut the curved balcony from wall to rail, and he has to come past them *“Do not stay among the harps. Get past them, to the curtain.”* |
| 2 | **gap** | 104 m, after strings | – | 114 m reached | 6 | The great chandelier falls and takes a piece of the balcony with it *“The great chandelier is coming down! Then leap from the golden edge.”* |
| 2 | **downbeat** | 115 m, after gap | 3 harp (1 later: 6 s, ≤2 left), horn (6 s, ≤2 left) | all down | 13 | The balcony is a keyboard: red keys strike on the downbeat *“Red keys strike on the downbeat. Lead the harps across them.”* |
| 2 | **fugue** | 124 m, after downbeat | 2 horn, 2 harp (1 later: 6 s, ≤2 left), 2 metronome (6 s, ≤2 left) | all down | 16 | Around the last bend, two keys at once with one open interval *“Break the strings while the brass takes a breath.”* |
| 3 | **roll** | 143 m, after fugue | 2 drum (1 later: 6 s, ≤2 left), horn (6 s, ≤2 left) | all down | 16 | Drums charge across the rope deck between swinging sacks of sand *“Let the drum commit, then let the sacks have it.”* |
| 3 | **crossbeat** | 169 m, after roll | 3 metronome (2 later: 6 s, ≤2 left), harp, 2 horn (6 s, ≤2 left; 12 s, ≤2 left) | event “crossbeat” | 18 | The floor of the fight is a lift on its way down under the stage *“Going down. Hold out until it stops.”* |
| 3 | **countertime** | 189 m, after crossbeat | 3 drum (1 later: 6 s, ≤2 left), metronome, horn (6 s, ≤2 left), harp (12 s, ≤2 left) | event “countertime” | 18 | Iron thunder rolls through two troughs in the floor, and bowls over whoever stands in them *“Thunder in the troughs. Lure two drums into its way.”* |
| 4 | **mask** | 225 m, after countertime | 2 masque (1 later: 6 s, ≤2 left) | event “mask” | 18 | Masks look out of three mirrors among the costumes: the rails hide him from them, and them from him *“Break the three mirrors. No mask can see you through costumes.”* |
| 4 | **unmasked** | 251 m, after mask | 2 masque, drum, metronome (6 s, ≤2 left), harp (6 s, ≤2 left) | event “unmasked” | 17 | The dancing floor turns under everybody *“The floor turns. Stay on it until the waltz is over.”* |
| 4 | **canon** | 251 m, after unmasked | 2 horn, masque, drum (6 s, ≤2 left), harp (6 s, ≤2 left) | all down | 25 | Scenery rises out of the floor, which now turns the other way *“Scenery! Keep a painted forest between you and the horns.”* |
| 5 | **pipes** | 292 m, after canon | 2 organ (1 later: 6 s, ≤2 left), metronome (6 s, ≤2 left), horn (6 s, ≤2 left) | event “pipes” | 9 | The first terrace: the organ breathes across it, and its child throws notes over his head *“The great pipes breathe out in rows. Shoot the three bellows between them.”* |
| 5 | **fortissimo** | 322 m, after pipes | 2 drum, 2 organ (1 later: 6 s, ≤2 left), masque (6 s, ≤2 left), harp (6 s, ≤2 left) | event “fortissimo” | 8 | The second terrace: a counterweight over the back row *“A counterweight hangs over the back row. Shoot it down as soon as its knot lights up.”* |
| 5 | **tutti** | 352 m, after fortissimo | horn, 2 drum (1 later: 12 s, ≤2 left), 2 harp (1 later: 12 s, ≤2 left), metronome (6 s, ≤2 left), organ (6 s, ≤2 left), masque (6 s, ≤2 left) | all down | 26 | The third terrace: the whole orchestra, in three lines *“The whole orchestra. Save a candle for the final chord.”* |
| 6 | **wings** | 373 m | – | event “wings” | 8 | Quiet in the wings: a dressing table, and a call light that turns gold when the curtain rises *“The house is full. Wait for your call.”* |
| 6 | **silent-scream** | 402 m, after wings | scream | event “boss-stage-1-broken” | 53 | The soprano takes back her voice, between painted forests and under two counterweights |
| 6 | **curtain-drop** | after silent-scream | – | event “pit” | 7 | The curtain falls around them both, and the middle of the stage goes down to the musicians *“The orchestra has waited all night.”* |
| 6 | **last-cadenza** | after curtain-drop | – | all down | 37 | The Final Cadenza: two harps for wings, thunder in the floor, and the whole orchestra |

**Dangers of the place**

| | Warning | To him | To them |
|---|---|---|---|
| Red keys on the balcony | 1.45 s | 12 | 38 (what flies escapes) |
| Sacks of sand, one swing in 4.4 s | seen | 10 | 32 |
| Iron thunder in two troughs, one ball a lane in 8 s | 1.1 s | 14 | 42 |
| Breath of the organ, in rows; three bellows (60 health) seal them | 1.3 s | 11 | 30 |
| Five amber knots: what hangs on them falls | he shoots them | nothing | 70 to 130 |
| Turning ballroom floor | – | turns at 0.17, then −0.23 rad/s | the same |

**Boss, in two arenas.** Silent Scream, on the stage: two painted forests come down as cover from her silence, and two counterweights hang over the boards, whose knots light up while she stands under them. When her first bar is empty the great curtain falls around both, and the middle of the stage sinks to the orchestra's chamber (26 × 26 m, −5 m). There a ring in the floor turns, and iron thunder rolls through two troughs: 1.2 s of warning, 14 to him, 90 to her, at most once in 11 s.
**Fixed.** The stage stays at x −15 to 15, z 327 to 363, because the scene is told in those metres.

Route: `25,235,0 → 4.5,235.5,0 → 0,253.5,0 → -5.3,255.4,0.6 → -8.3,260.1,1.3 → -6.6,267.3,2.1 → 0,270.5,3 → 0,281,3 → 0,293.5,6 → -14.7,297.9,6 → -20.9,303.7,6 → -25.3,312.3,6 → -30,358,6 → -30,358,-5 → -29,374,-5 → -34,385,-5 → -34,399,0 → -33.4,404.9,0 → 24,405,0 → 33,402,0 → 38,394,0 → 37,380,2.5 → 27,372,2.5 → 26,367,2.5 → 26,359,5 → 34,349,5 → 25,342.5,5 → 24.4,329,0 → 4,332.6,0 → 0,338,0 → 0,338,-5 → 0,341.4,-5`

---

## 6. The enemies

"Warning" is the time from the first sign to the start of the blow, for the main attack. "Damage" is that of the main attack. Second attacks are in the text.

| Name | Tall, m | Health | Speed, m/s | Warning, s | Damage | Rest, s | Kind |
|---|---|---|---|---|---|---|---|
| intruder | 2 | 40 | 3.1 | 0.6 | 12 | 0.8 | – |
| teeth | 0.8 | 10 | 3.8 | 0.4 | 6 | 0.8 | – |
| phone | 1.9 | 30 | 2 | 0.9 | 10 | 2 | ranged |
| pursuer | 2.6 | 200 | 2.2 | 1 | 25 | 0.9 | heavy |
| conductor | 2.2 | 230 | 2.2 | 0.9 | 9 | 1.1 | ranged |
| trunk | 0.95 | 80 | 6.8 | 0.65 | 11 | 1.2 | – |
| blank | 1.9 | 120 | 2.8 | 0.75 | 11 | 1.1 | – |
| hound | 1.05 | 25 | 5.7 | 0.66 | 12 | 0.6 | – |
| queuer | 1.8 | 60 | 5.5 | 0.6 | 12 | 1.15 | – |
| blister | 0.75 | 140 | 2.9 | 0.95 | 12 | 0.9 | ranged |
| washing | 2.1 | 220 | 5.2 | 0.65 | 10 | 0.85 | flies |
| dish | 2.7 | 120 | 0.6 | 0.8 | 5 | 1.6 | ranged, heavy |
| cuckoo | 0.9 | 20 | 5 | 0.7 | 10 | 1.4 | flies |
| winder | 2.1 | 140 | 4.6 | 0.6 | 12 | 0.8 | – |
| tin_hussar | 1.95 | 130 | 3.8 | 0.72 | 12 | 1.5 | ranged |
| crab | 1.75 | 160 | 2.3 | 0.9 | 14 | 0.8 | heavy |
| lampeel | 3 | 80 | 0 | 0.7 | 14 | 1.15 | ranged, heavy |
| metronome | 1.5 | 66 | 4.55 | 0.67 | 11 | 1.46 | – |
| horn | 1.2 | 78 | 2.8 | 0.94 | 10 | 1.64 | flies, ranged |
| harp | 2.2 | 105 | 3.25 | 0.94 | 14 | 1.54 | – |
| drum | 1.8 | 140 | 2.9 | 0.95 | 14 | 1.85 | heavy |
| masque | 1.4 | 75 | 2.55 | 0.8 | 9 | 1.7 | flies, ranged |
| organ | 2.8 | 180 | 1.35 | 1.24 | 13 | 2.3 | ranged, heavy |

### The old four

- **Intruder.** Walks up and strikes. The plain one.
- **Teeth.** Small, in packs; leaps.
- **Phone.** Keeps away and sends a ring at 9 m/s. Makes him move while others hold him.
- **Pursuer.** Large. Charges, and slams within 3 m. Its front takes only 40%; after a missed charge it kneels for 2.5 s with its weak back open.

### Night Train

- **Trunk.** Waits among real luggage. Shut, its lid bounces shots off. To bite it has to open, and shows the lock. A bite holds him.
- **Conductor.** Keeps 7 to 10 m away and throws fans of three tickets with room to step between. Within 3 m he punches (13). After two attacks, or one that cost him much, he steps back into the dark and comes out of another door. Weak: his watch. Hit while he winds up, it stops him for 1.5 s.

### Erased Street

- **Blank.** A stroke across 2.4 m, or from 4 to 8 m a splash of paint (9). Both leave a white patch for 5 s that halves his speed and heals the Blank, up to three times. Lure it away from its white, or shoot it while it stands there.
- **Hound.** Circles at 6 m, two of them on opposite sides, and leaps at his back when he looks away (12), or at his legs when he watches for too long (8). A miss leaves it lying for 1.9 s with its ribs open.

### Endless Pharmacy

- **Queuer.** Stone while he looks at it, faster than he runs when he does not. Grabs within 1.7 m; a dive tears him loose. Weak: its ticket. A shot there wakes it.
- **Blister.** Spits three pills that burst after 1 s (10), then runs at him and stings over its own head (12, slows him for 2 s, and the needle sticks for 1.5 s). Body shots knock packs off: it gets shorter and faster. Weak: the bottle, only while it glows.

### Loose Rooftops

- **Washing.** Clothes lines are its road. Wraps him up for 1.2 s (8), or lashes with a sleeve (10). Three hits on the peg bring it off its line; on the floor it crawls. Weak: the peg.
- **Dishwatcher.** A red cone sweeps 12 m ahead. Whoever stays in it for 0.8 s gets a beam (5 every 0.3 s, for 1.4 s). Cover stops it. The front of its bowl takes 35%. Weak: its back, and the open eye after the beam.

### Clock Tower

- **Cuckoo.** Circles at 3.6 m, calls twice, and dives through the place where he was. A miss leaves its beak in the floor for 1.4 s. Weak: the gear in its breast. Hit in the dive, it goes spinning away.
- **Winder.** Three blows, each a third slower: thrust 12, cut 11, cut back 13. Then he has run down, turns his back and winds himself up for 2 s. Weak: the key. Hit then, he whirls about, hurts other enemies (20), and lies dazed. His front takes half.

### Storm Bridge

- **Crab.** Wears a car. Snaps near by (12), charges from 4 to 10 m (14). A charge into something hard throws it on its back for 3 s, belly up. One opening on its feet can cost it at most 50.
- **Lampeel.** Rooted, 3 m tall. Spits embers or strikes with its lamp, then goes under; its light under the deck shows where it will come up. Weak: the gills, and the lamp while it spits. Shot out then, it lies dazed for 2 s.

### Puppet Causeway

- **Tin Hussar.** Marches on the beat, all of them on the same one. His drum halves shots from the front. From 4.2 to 15 m he fires a cork (0.85 s, 10) that bounces once; from near he charges down a lane (0.72 s, 12), and then has run down: he bows for 1.8 s with his back turned. Weak: the amber key in his back. Hit while it turns, he whirls through others (22) and stands dazed. Some stand frozen as toys until he comes within 6.5 m or a shot is heard. The Winder is no longer in this level.

### Hushed Opera

- **Metronome.** Runs in a stuttering step and snaps shut 0.24 s after a leap forward. Weak: its amber weight.
- **Horn.** Flies, keeps about 8.6 m away. Five notes in a fan, 10.5 m/s; the direction is fixed when it blows. Sinks low to rest.
- **Harp.** Rushes a lane 1.56 m wide; its strings close from both sides after 0.36 s.
- **Drum.** Rolls straight at 11.6 m/s and does not turn. Tired afterwards for 1.85 s, when its weak spot takes 25% more. Walls and dangers stop it.
- **Masque.** Lays a circle of 1.78 m under him; 0.92 s later it hurts (9) and locks his cards for 2.5 s. Killing it lifts the circle. Needs to see him.
- **Organ.** Slow. Lobs five shells in a line across his path (13); each echoes 0.72 s later (10). Running towards or away from it beats them. Its weak spot takes 50% more while it rests.

---

## 7. The bosses

| Name in code | Title | Tall, m | Health | Phase marks | Breaks off | Level |
|---|---|---|---|---|---|---|
| stoker | The Stoker | 3.4 | 2150 | 0.68 / 0.40 | 2 draft valves, 280 each | train |
| chair | The Empty Chair | 4 | 2100 | 0.66 / 0.33 | 2 front legs, 260 each | street |
| wrongname | The Wrong Name | 4.6 | 1300 | 0.5 | – | pharmacy |
| | → The Unclaimed Dose | 2.9 | 1450 | 0.5 | – | cellar |
| cistern | The Cistern | 5.2 | 2750 | 0.66 / 0.33 | 2 clasps, 250 each | rooftops |
| bell | The Toll | 4.2 | 2900 | 0.66 / 0.33 | 2 hangers, 300 each | stairwell |
| leviathan | The Leviathan | 6 | 700 | 0.5 | 2 coils, 110 each | bridge |
| | → The Beached Leviathan | 3.6 | 900 | 0.5 | – | dock |
| marionette | The Marionette | 4 | 2200 | 0.7 / 0.35 | 4 spools, 220 each | midnight |
| scream | Silent Scream | 5.6 | 1750 | 0.5 | – | opera |
| | → Silent Scream — Final Cadenza | 5.6 | 2100 | 0.66 / 0.33 | – | under the stage |

### Two kinds of fight

- **One arena, pieces that break** (Stoker, Empty Chair, Cistern, Toll, Marionette). Parts of the body have health of their own. Each that breaks takes something from the boss and dazes it. The last phase brings something new.
- **Two arenas, two bars, two forms** (Wrong Name, Leviathan, Silent Scream). When the first bar is empty the boss does not die: nothing can hurt it, the place comes apart, and it is met again elsewhere in another shape with other attacks. The second name is shown only then. A seal under the bar cracks for each bar that has been emptied.

### What they share

All eight run on the same mind:

1. It picks one of its attacks by distance and weight, never the same twice running, warns, strikes, and stands open.
2. Body shots count only a share (**armour** below). Weak-spot hits count in full. **Bursts and cards ignore armour on every boss.**
3. Enough damage to the weak spot makes it **stagger** for 2.4 to 3.2 s, and weak hits count 1.25 then.
4. Half of what a piece takes goes on into the boss (Stoker 0.35, Marionette 0.15). A piece that breaks dazes for 1.6 s if nothing else is said.
5. The level's own dangers cost a boss a fixed number of points, never its last, and daze it.
6. At each mark a new phase begins, with other pauses.

| Boss | Pause between attacks, by phase | Staggers after | Armour: body shots count | Keeps away |
|---|---|---|---|---|
| Stoker | 1.25 / 0.95 / 0.65 s | 900 | 0.2 | 2.7 m |
| Empty Chair | 1.5 / 1.1 / 0.7 | 700 | 0.4 | 3.6 m |
| Wrong Name | 1.35 / 1.1 | 320 | 0.65 | 3.4 m |
| Unclaimed Dose | 0.95 / 0.75 | 360 | 0.8 | 6.5 m |
| Cistern | 1.3 / 1 / 0.75 | 800 | 0.5 | 9 m |
| Toll | 0.6 / 0.35 / 0.45 | 650 | 0.45 | 3.4 m |
| Leviathan | 1.2 / 0.85 | 220 | 0.4 | rooted, changes places |
| Beached Leviathan | 1.05 / 0.8 | 280 | 0.45 | crawls about him, 4.1 m/s |
| Marionette | 1 / 0.85 / 0.75 | 560 | 0.45 | 4.6 m |
| Silent Scream | 0.9 / 0.72 | 550 | 0.52 | 8 m |
| Final Cadenza | 0.75 / 0.6 / 0.55 | 600 | 0.46 | 6.5 m |

### 7.1 The Stoker: the furnace of the train, 3.4 m
Weak: the fire behind his belly doors, only from the front.
Pieces: a **side draft valve** on each flank. Broken, the pressure holds his doors open for 4 s, and his steam no longer comes out on that side.

| Attack | Warning | Damage | What he does about it |
|---|---|---|---|
| Shovel | 1.05 s | 18, 4 m | Step back |
| Coals | 1.3 | 5 × 12, embers lie for 4 s | Keep moving |
| Slam | 1.1 | fist 20, ring 14 | Dive through the ring |
| Rush | 1.0 | 20, 9 m | Sidestep; he is stuck for about 2 s |
| Steam | 1.7 | 14 on each side that has a valve | Stand in front of him, where the fire is open |
| Blaze, from phase 2 | 1.25 | 12 a touch, sweeps 90° | Go with it, or behind coal |
| Coupling Backdraft, from phase 3 | 1.2 | 19, 3.6 m wide, 17 m long | Behind a coal heap, or out of the lane |

At each mark he boils and stands open for 1.9 s. The high signal arms strike him for 90 and daze him for 2.2 s. In phase 3 the walls of the tender fall outwards, and gusts push across it.

### 7.2 The Empty Chair: somebody nobody sees sits in it, 4 m
Weak: the lamp under the seat. While all legs are sound the seat shades it (0.55 of a hit) except after an attack. One attack's light can cost it at most 190 points.
Pieces: the bindings of the **two front legs**. Without one the seat leans forward and the lamp slides out from under it. Without the left one its stabs reach 3.3 instead of 4.45 m; without the right one it stumbles after its rush.

| Attack | Warning | Damage | |
|---|---|---|---|
| Stab | 0.9 s | 14, 14, 18 | Three legs, one after another |
| Sit | 1.8 | 20, ring 10 | Leave the shadow |
| Sleeves | 1.38 | 16 | |
| Scrape | 2.4 | 18 | Rams across the square |
| Cane | 1.05 | 2 × 7 splinters, 11 each | Stand between them |
| Chairs, from phase 2 | 1.05 | stamp 12, four snaps of 16 | Small chairs in the floor |
| Turpentine Spill, from phase 3 | 1.5 | 17, a ring from 2.9 to 7.2 m | Close to it, far away, or on fresh paint |

Shows a new attack first of all, and repeats none before the others in reach have been seen. In the last phase the white takes 3 m off the square, and three buckets hang over it: each paints an island, costs a Chair within 5 m 80 points, and shows the sitter for 7 s.

### 7.3 The Wrong Name: a man of parcels with a name that is almost hers, 4.6 m
**First form.** Weak: the medicine bottle. A fist covers it between attacks.

| Attack | Warning | Damage | |
|---|---|---|---|
| Hammer | 1.2 s | 20, crack of 8 m 14 | Three cracks in its second half |
| Swat | 0.86 | 16 | Two sweeps, each with a long step |
| Boxes | 1.1, and 0.95 in the air | 13, 13, 16 | Can be shot down |
| Collapse | 3.6 | 18 | It pours itself over 8 m and bursts up |
| Rain | 1.2 | stamp 12, eight places 14 | |
| Label, in its second half | 1.25 | 16 | Two lines of 12 m |

**Second form, the Unclaimed Dose**, 2.9 m: a thin figure of blister foil bent round the bottle. Quick, keeps 6.5 m away, and comes out of the dark, in which only the bottle is seen.

| Attack | Warning | Damage | |
|---|---|---|---|
| Dispense | 2.6 s | 18, lunge of 6.5 m, slows for 1.5 s | The light fails, it runs round him, and is a needle |
| Ampoules | 1.0 | 3 × 14 | Each may come back once from a pillar |
| Shears | 0.85 | 16, 2.9 m | Step back; it springs away |
| Overdose, in its second half | 1.25 | 14, eight strips of 9 m | Stand between them |

### 7.4 The Cistern: a water tower that stands up, 5.2 m
Weak: the crack in its belly, seen from below and in front.
Pieces: the **clasps** of its two hoops. Each that snaps lets the crack gape 40% wider.

| Attack | Warning | Damage | |
|---|---|---|---|
| Stomp | 1.05 s | 4 × 16 | Four steps, one a second |
| Jets | 1.1 | 2 × 14 | Two that cross |
| Flood | 1.2 | 14 | A wave 10 m wide |
| Squat | 1.2 | 18 | Whirls, 5.2 m |
| Lob | 0.95, and 1.6 in the air | 4 × 12 | Leaves puddles that slow |
| Gulp, from phase 2 | 0.95 | bite 22 | Sucks him in for 3 s, then stands open for 2.5 s, weak × 1.3 |

Walks and turns 1.25, then 1.5 times as fast. Shows the attacks first that have been seen least. The roof loses an edge at 66, 50 and 33%. With the last one the house leans by 6°: puddles run down the slope, and the gulp pulls harder downhill than up.

### 7.5 The Toll: a bell that has come to strike the hour, 4.2 m
Weak: the crack at its front.
Pieces: the two **hangers** of its yoke. As one breaks, the weight tears the bell round once, until the crack faces him.

| Attack | Warning | Damage | |
|---|---|---|---|
| Toll | 1 s | 2 rings, 14 | Two waves of sound, 3 s apart |
| Pound | 1 | 14, 14, 20 | Fists |
| Drop | 2 | 22 | Then it is stuck, weak × 1.5 |
| Clapper | 1 | 16 out, 12 back, 10 m | Step aside, and stay there |
| Sweep | 1 | 18, 4.5 m | Step back |
| **Twelve**, from the first mark | 1.5 | 8, halving | Twelve strokes (8 in the last phase, and the gap comes back) round the dial; a gap of three hours moves, and he runs with it |

Attacks begin on the one-second beat. In phase 3 the big hand of the dial ticks as a danger of its own, to both of them; it never ticks close to one of the Toll's blows.

### 7.6 The Leviathan: the river itself, 6 m
**First form**, rooted in the water. Weak: the pouches at its throat, whose lids open only before and after its blows. A single shot costs it at most 80.
Pieces: two **coils** that grip the edge of the deck. They come back after 13 s with 80 health.

| Attack | Warning | Damage | |
|---|---|---|---|
| Bite | 1.0 s | 20, 8.6 m | |
| Breath | 1.2 | 18, sweeps | Low cover works |
| Wave | 1.2 | 16 | One gap |
| Spit | 1.12 | 5 × 12 | Can be shot; oil lies for 5 s |
| Coil | 1.5 | 18 | Falls 14 m wide, slides 5 m; he can vault it |

Dives to another place now and then.

**Second form, the Beached Leviathan**: all of its seventeen metres on dry stone. Weak: the throat after a blow, and the lanterns on its back always, though they count only a quarter while the throat is shut.

| Attack | Warning | Damage | |
|---|---|---|---|
| Thrash | 1.1 s | rush 19 (up to 10 m), whip 15 | **Bait it into a bollard**: it hangs there, stunned for 2.4 s, and the whip does not come |
| Flood | 1.35 | 16, a low wave from both sides | Behind a bollard, or stand high |
| Snaps | 1.0 | 18 | |

### 7.7 The Marionette: a puppet whose player is never seen, 4 m
Weak: the light in its broken skull, within easy reach whenever it hangs slack.
Pieces: four **spools** on the wooden bar above it. Without an arm's spool that hand no longer flies; without a leg's it slips after every sweep (2.4 s).

| Attack | Warning | Damage | What he does about it |
|---|---|---|---|
| Sweep | 0.95 s | 18, 4.6 m | Step back, or stand behind it |
| Drop | 1.8 | 20, 2.9 m | Leave the ring late |
| Hand | 0.95 | 16 out and back, 11 m | Step aside and stay there |
| Strings | 1.2 | 3 rows of 12 | Find the gaps |
| Snare, from phase 2 | 0.95 | 12, drags him in and locks his cards | Hide behind a pillar, or tear loose with a dive |
| Whirl, from phase 2 | 0.85 | 14 | **Lure it into a pillar**: it winds itself up and hangs slack for 4.6 s |

Below 35%, or as soon as all four spools are cut, the bar falls on its back and it goes on as a **spider on all fours**, 1.4 times as fast. All the attacks above are gone then:

| Attack | Warning | Damage | |
|---|---|---|---|
| Flail | 0.85 s | 18 | Rushes at him; a pillar tangles it for 3.5 s |
| Pounce | 1.8 | 18, 2.9 m | Leave the ring late |
| Pluck | 1.2 | 3 rows of 12 | Find the gaps |

At each change he gets 25 health.

### 7.8 Silent Scream: a dress of petals without a singer, 5.6 m
Weak: the jewel at her throat.
**First form**, on the stage. She sings from about 8 m away.

| Attack | Warning | Damage | |
|---|---|---|---|
| Aria | 1.38 s | 19 | One lane over the floor, three in her second half |
| Glass | 1.25 | 13, the middle one 17 | A fan; the middle note can be shot |
| Peal | 1.45 | 16 | A growing ring |
| Trill | 1.16 | 3 × 13 | Three marks, 0.68 s apart |
| Hush | 1.68 | 17 | A dark band that locks his cards; painted scenery stops it, a hit on the jewel frees them |

**Second form, the Final Cadenza**, among the musicians. The robe has come undone, two harps are her wings, and she comes to him.

| Attack | Warning | Damage | |
|---|---|---|---|
| Slash | 1.3 s | 16, then 18 | She swoops, and the wings close twice. Behind her there is nothing |
| Glissando | 1.25 | 15 | Five strings along the floor, one after another; stand between two |
| Rondo | 1.1 | 16, 5.2 m | Step out of the ribbons |
| Tutti, once at each mark | 2.2 | rows 18, crossed chord 20, echo 14 | A hit on the jewel while it flares takes the echo back |

### 7.9 The scenes in which he meets them

They were not changed by the rework. Each level but midnight has one, of 15.4 to 16 s; midnight has its own of 12.5 s. A scene tells **who this is** through the level's own rule, shows the weak spot once, names the boss, and ends in the stance in which the fight begins.

| | What happens |
|---|---|
| Stoker | The furnace shuts its mouth. Something breathes behind the doors, looks, and tears them out. |
| Empty Chair | All paint of the night runs into one small straw chair. Its shadow takes his, and stands up. |
| Wrong Name | A bell rings by itself. All drawers open, the slips rise as a swarm and close into a fist. |
| Cistern | Drops fall in the beat of a heart. In the puddle the tower stands up first. |
| Toll | All clocks stop. The bell falls down the whole tower on to its dial. |
| Leviathan | The river draws back. What lay under it opens an eye before his feet. |
| Marionette | Twelve strokes, and it comes down on its strings. |
| Silent Scream | Applause comes off the boards and opens like a rose. The cry is heard only when it reaches him. |

Rules for scenes: 10 to 16 s; the camera jumps only at set cuts; it can be skipped; after a defeat only a short version of up to 6.5 s plays; picture, rules and music share one table of seconds, so **changing a second means changing the music**.

---

## 8. What has been measured

Simulated players, six runs for each level and skill, **without upgrades**. They aim, dive, use cover badly, and use only Lamplighter, Crescent and Telescope, and only Embrace, Guardian Angel and Lucid Sight.

"Seconds" leaves out lost attempts. "Health lost" adds up the whole level. The boss is timed from the moment it has risen to its fall, both forms and the way between them included.

| Level | Weak: s / retries / health | Middle: s / retries / health | Good: s / retries / health | Middle, by part, s | Boss, middle: mean (range), s |
|---|---|---|---|---|---|
| train | 277 / 0.2 / 153 | 241 / 0 / 103 | 220 / 0 / 75 | 17, 37, 40, 33, 27, 87 | 64 (54–86) |
| street | 288 / 0.2 / 115 | 258 / 0 / 103 | 233 / 0 / 72 | 16, 28, 46, 21, 30, 117 | 70 (67–73) |
| pharmacy | 295 / 0 / 72 | 271 / 0 / 49 | 267 / 0.2 / 70 | 7, 44, 33, 46, 26, 114 | 66 (52–78) |
| rooftops | 256 / 0 / 97 | 216 / 0 / 74 | 206 / 0 / 69 | 26, 37, 16, 36, 25, 76 | 54 (47–61) |
| stairwell | 269 / 0 / 89 | 236 / 0 / 90 | 232 / 0 / 73 | 18, 17, 29, 44, 27, 101 | 62 (58–69) |
| bridge | 271 / 0 / 65 | 246 / 0 / 79 | 236 / 0 / 53 | 17, 41, 16, 37, 37, 97 | 73 (66–81) |
| midnight | 308 / 0 / 180 | 270 / 0 / 128 | 270 / 0 / 107 | 23, 32, 48, 43, 51, 73 | 56 (50–61) |
| opera | 496 / 0.2 / 262 | 406 / 0 / 179 | 376 / 0 / 142 | 42, 49, 65, 72, 60, 118 | 82 (72–94) |
Every run ended in a win. The planned length of a boss was 55 to 75 s, for the opera 80 to 95.

### Bosses with five upgrades

The same middle player, only the last part, six runs each. The three sets of upgrades: *mixed* (Telescope, Toy, Crescent, Blanket, Sight), *sharp* (Lamplighter, Telescope, Crescent, Sight, Angel), *bursts* (Toy, Nightlight, Mirror, Collapse, Stand Tall). With upgrades the player uses all six weapons.

| Boss | None | Mixed | Sharp | Bursts |
|---|---|---|---|---|
| Stoker | 59 (47–79) | 52 (35–69) | 47 (30–59) | 45 (30–64) |
| Empty Chair | 63 (56–70) | 49 (41–56) | 50 (42–61) | 48 (39–59) |
| Wrong Name | 64 (56–77) | 55 (38–66) | 39 (30–47) | 47 (34–58) |
| Cistern | 59 (54–69) | 41 (36–50) | 40 (31–64) | 39 (30–52) |
| Toll | 64 (60–69) | 49 (35–80) | 60 (51–81) | 42 (37–59) |
| Leviathan | 64 (57–75) | 58 (50–77) | 57 (44–70) | 57 (50–76) |
| Marionette | 56 (50–61) | 70 (62–82) | 59 (34–72) | 37 (26–59) |
| Silent Scream | 82 (79–88) | 69 (40–90) | 56 (51–67) | 58 (53–66) |

23 of these 144 upgraded runs were over in less than 38 s, which was meant as the floor.

- "Good" sometimes loses more health than "middle". The skills differ in aim and reaction, not in caution, so health lost is a weak measure of difficulty.
- Six runs are few: means move by several seconds when the seeds change.

---

## 9. Where to improve

Everything in this chapter is *reading*: drawn from the code, the measurements and pictures of simulated fights, decided by nobody. Take it as a list of places to look at.

The rework of 26 December 2026 answered most of the earlier list: bosses that took too long, last phases without anything new, an opera stage without instruments, a short Marionette, a Leviathan that was seldom open, a midnight without an enemy of its own, flat ground in street and pharmacy, and fights that nearly all ended with the last enemy (now 47 of 108 beats, before 64 of 102).

### Bosses

1. **Strong upgrades still shorten some fights too much**, above all the Cistern, and the Marionette against bursts. Bursts and cards ignore armour on every boss, so only health lengthens those fights. A better answer may be a rule for bursts.
2. **The Marionette still leaves the picture** for about 0.7 s at the top of its drop and pounce. The camera now steps back, so the player and the ring on the floor stay in view, and it no longer catches in the bars of the gate.
3. **The Stoker's last attack, the Chair's bindings, the Cistern's clasps** and the other pieces are explained by nothing on screen. Whether people find them has to be seen.

### Levels

4. **Some parts are longer than 45 s**: midnight's third and fifth, the street's third, the pharmacy's fourth, and all of the opera's but the first.
5. **Two tricks are hard to discover**: the bounced shots of the Mirror on the rooftops and in the laundry alley. The laundry stair has never been tried by the simulated player.
6. **The pillars of the pharmacy's cellar hide the boss at times.** They are the player's cover, so they were left as they are.
7. **There is still one way through every level**, apart from short steps aside to a star.
8. **The bridge has the least to fight** (2700 nominal health, 700 of it the first bar of the boss). That may be right for a level about the river; it should be on purpose.

### Open questions that only the owner can answer

- Which levels and bosses feel best when played by hand? Nothing of the rework has been.
- Do the new sounds fit? They were chosen, but nobody has listened to them in the game.
- Is it welcome that a well-equipped player beats a boss in 40 s?
- Is the opera meant to be beaten at the first try by a weak player?

### What not to change

- Kept on purpose: the three signal colours, the numbers of the player, six parts to a level, the eight themes and their own rules.
- Bound to other work: the metres of the midnight arena and the opera stage, the seconds of the scenes.
- The banisher, the painted style, and Silent Scream's new face. It was reworked towards beauty and away from its first reference picture on purpose.

---

## 10. How to propose, and how to build

### If you only write a proposal

One page for each idea is enough:

1. **Where**: level, part and beat, or boss and attack.
2. **What is wrong now**, and how you know (played, measured, or read).
3. **The idea in one sentence**, and what role the level's own rule plays in it.
4. **The course**: what he sees first, what he learns, what he does, how it turns.
5. **Numbers**: warning, damage, reach, seconds, metres, who comes and when. Check them against chapters 2 and 4.
6. **What it costs**: new models, movements, sounds, triangles.
7. **What it replaces.** A level has its length; say what goes.
8. **How to tell that it works**: which measurement or what a player should feel.

For a boss attack, add: distance at which it is chosen, warning and its silhouette, the right answer, the wrong answer that looks right, the opening afterwards, and how phases 2 and 3 change it.

### If you build

| Folder in `DreamAction` | Holds |
|---|---|
| `src/levels/places/<level>.ts` | Plan and rules of a level (more as `<level>-plan.ts`, `<level>-rules.ts`) |
| `src/levels/foes/<name>.ts` | Rules of an enemy or boss; `-shapes.ts` beside it is written by a test, never by hand |
| `src/levels/boss.ts`, `bars.ts`, `minds.ts` | What all bosses and enemies share: breaking pieces, two health bars, dazing |
| `src/levels/meets/<level>.ts` | Seconds and places of a boss scene |
| `src/levels/play.ts`, `world.ts`, `pilot.ts` | The engine, its types, the simulated player |
| `scripts/levels/places`, `creatures`, `meets`, `music` | All that is seen and heard |
| `docs/arena/levels/` | `BUILDING.md` (read it first), `BLUEPRINT.md` (levels 1 to 6), `MIDNIGHT.md`, `OPERA.md`, `SCENES.md`, `MUSIC.md`; plans and pictures in `page/` |

Rules never import pictures. The rules run without a browser, so a level can be played by the simulated player in seconds.

```
npm run dev                                                                    the levels, http://localhost:5198/
LEVEL=<level> node node_modules/vitest/vitest.mjs run src/levels/levels         tests of one level
node scripts/levels-film.mjs <file.jpg> <level> --part=2 --count=12 --every=3   the simulated player plays, a picture every 3 s; --grey shows the bare rules
node scripts/levels-film.mjs <file.jpg> trial:<boss> --only=<attack>            one boss, one attack
node node_modules/typescript/bin/tsc -p scripts/levels/tsconfig.json            types
```

Work from the plan outwards: grey boxes first, played by the simulated player, then pictures. Look at every picture you make.

**Done means:** the level's tests pass, no run gets stuck, each beat does what its idea says, what is drawn agrees with the rules, budgets are kept, and somebody has played it by hand.

**House rules:** no new packages, 3D tools or model generators without asking the owner. Call tools with `node node_modules/…`, not `npx`. No commits unless asked. Several people and agents may share the folder, so change only the files that your task names.

### Where the older documents are out of date

`BLUEPRINT.md` is right about ideas, not always about numbers. For example it gives the Winder 90 health (now 140), two Queuers to a beat (now three) and three Teeth in the waves (now four). It also describes the bosses of levels 1 to 6 as they were before their rework.

`OPERA.md` and `MIDNIGHT.md` call their bosses "unchanged", and `MIDNIGHT.md` still has Winders where Tin Hussars are now, boxes that strike every 7.2 s (now 6.6) and gates without latches. `OPERA.md` does not know the second arena under the stage, nor that numbers end by other means than the last player.

Trust the code, then this brief, then the older documents.
