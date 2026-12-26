# Six linear levels: blueprint

Six levels for the arena shooter, one per concept picture (`<level>-play.png`, `<level>-map.png`). Each is a way with a start and an end, six parts, two nightmares of its own and a boss of its own. Development page: `scripts/levels.html`.

## What keeps a level from being padded

1. **Three to five minutes.** The machine that plays them (`src/levels/pilot.ts`) needs 170 to 260 s at skill `fair`; a person is somewhat slower. The boss takes 45 to 75 s of it, no other part more than 45 s, and no stretch without anything new lasts more than 12 s.
2. **One idea per beat, and never twice.** Every beat in the tables below is there for its idea. If two beats feel alike, one goes. A beat never consists of "more of the same enemies".
3. **Teach, twist, test.** Each new nightmare is met alone, in a place where it is easily understood; then with the level's own danger; then together with the other one. The boss asks for all of it.
4. **The level's own rule** (its moving thing) is in every part in another role: first scenery, then cover, then danger, then a weapon.
5. **Quiet is planned too.** After the third part there is one place without a fight, with a view: at most 10 s.
6. **The old four (Intruder, Teeth, Phone, Pursuer) are guests**: at most four beats of a level have any, never alone in one, never more than three at once.
   **The twenty Night Terrors** belong to no one level: things of the bedside, the sickroom and the wake. Each lies in wait where it suits, at least two to a level, and says its line as the first of its kind comes. Their list and what they share: [The Night Terrors](#the-night-terrors).
7. A fall from the way costs 15 health and never the level. Every part gives 40 health and a star.
8. **Fair**: everything that hurts warns at least 0.6 s ahead, in ember red; amber is where to shoot; gold shows where he can leap or go. No enemy appears within 4 m of him or behind him without a sound.

## Measures

Metres, he runs 4.8 m/s, a dodge is 2.6 m. A leap crosses 3 to 4.5 m. Ways are at least 2.6 m wide (planks 1.4 m), places for a fight at least 8 × 8 m, a boss's place at least 20 m across where it can be. The path of a level is 150 to 210 m.

---

## 1. The Night Train (`train`)

He boards a train that never stops, and works his way forward to whoever drives it. Violet and indigo night, warm windows. **Own rule: speed.** The world rushes past: masts, bridges, tunnels, sparks. What sticks out of the train is hit by it.

| # | Part | Beat: its one idea | Who | s |
|---|---|---|---|---|
| 1 | Platform | **The train will not wait.** Cars roll by beside the platform; he runs along it while its far end crumbles into the night, and leaps into the last open door. | – | 10 |
| 2 | Platform | **Left luggage.** Among trunks that stand about, one opens its lid. | Trunk ×1 | 12 |
| 3 | Passenger carriage | **Tickets, please.** A narrow aisle between benches: the Conductor stands at its far end and throws tickets along it; benches are cover. | Conductor ×1 | 16 |
| 4 | Passenger carriage | **Tunnel.** The lights go out for 6 s; only ember eyes, his muzzle flash and the glow of trunks under the benches show. | Trunk ×2, Clacker ×1 | 16 |
| 5 | Roof run | **Signal arms.** On the roof, masts sweep over the train in one of three lanes, shown by a red light ahead: change lanes. No fight. | – | 14 |
| 6 | Roof run | **Hatch to hatch.** The Conductor vanishes into one roof hatch and comes out of another; the signal arms hit him as well as you. | Conductor ×1 | 18 |
| 7 | Roof run | **The gap.** Couplings sway: a leap between two roofs, when they line up. | – | 5 |
| 8 | Dining carriage | **The curve.** The train leans: tables, lamps and trunks slide to one side and back every 5 s, crushing what is in their way. | Trunk ×2, Conductor ×1 | 22 |
| 9 | Goods wagon | **Quiet.** Open sliding doors on both sides: the bridge over the river, the town small below. A heart. | – | 8 |
| 10 | Goods wagon | **The wagon is uncoupled.** The floor behind falls away board by board while he holds the forward door. | Mouth-Bellows ×1, Trunk ×2, Conductor ×1 | 24 |
| 11 | Engine | **Boss: the Stoker**, on a wide flat tender, 10 × 22 m, coal heaps to both sides, the engine glowing in front. | Stoker | 60 |

- **Trunk** (enemy, 0.95 m). A steamer trunk on four arms. Stands shut and looks like the other luggage until he is within 6 m. Scuttles in short dashes; attack: rears up on its hind arms, lid wide open (0.65 s), and throws itself forward to bite; if it bites him it *holds him by the coat* (snared 0.8 s, a dodge tears free). Shut, its lid protects the lock: shots at the lid bounce. While it rears and for 1.2 s after a miss it lies open. Weak: the lock.
- **Conductor** (enemy, 2.2 m, ranged). Keeps 7 to 10 m off. Attack one: a fan of three tickets that fly like blades, low and wide (step between them); attack two, within 3 m: punches with the ticket punch. After every second attack he steps backwards into the dark and comes out elsewhere (rule: `own.doors`, a list of places; without it, 4 m to the side). Weak: the watch on his chest; a hit there while he winds up stops his time for 1.5 s. The level gives him his health for each beat, and `own.doors`.
- **Stoker** (boss, 3.4 m). Heavy, slow, always coming. Weak: the firebox in its belly, which is open during and after attacks and nearly shut otherwise.
  1. `shovel`: a sweep of the shovel from right to left over 200°, 4 m. Step back, or dodge through under it. 2. `coals`: throws a shovelful, five burning coals in bows, each leaves a burning patch for 4 s. 3. `slam`: fist on the floor, a ring of sparks runs outwards; dodge through the ring. 4. `rush`: puts the shovel in front like a plough and pushes 9 m forward; shovel stuck in the floor afterwards for 2 s. 5. `steam`: blows steam out of both sides, two long hot boxes to the left and right; stand in front. 6. `blaze` (from phase 2): opens the door wide, a beam of fire swings slowly across 90°; keep running ahead of it, or stand behind a coal heap; the best moment to shoot.

## 2. The Erased Street (`street`)

Kamal's street, and somebody is wiping it out of the world. Teal and grey-green, bare white canvas. **Own rule: the white.** A wall of bare canvas follows from behind, slower than he runs; it stands still while a fight is unfinished and creeps while he dawdles. Inside it he loses 6 health a second. What it has passed is gone.

| # | Part | Beat: its one idea | Who | s |
|---|---|---|---|---|
| 1 | The white | **Drawn in front of his feet.** He starts on bare canvas; the street paints itself, a few metres ahead, as he walks. | – | 8 |
| 2 | The white | **It has no face.** The first Blank steps out of the canvas and wipes the lamp post beside it away. | Blank ×1 | 12 |
| 3 | Parked cars | **Cover that gets erased.** Three parked cars; every stroke of a brush takes a piece of the cover he stands behind. | Blank ×2 | 18 |
| 4 | Parked cars | **Run.** The white leaps ahead: 25 m through the cars with gaps that change sides. No fight. | – | 9 |
| 5 | Small square | **The dogs hunt in a circle.** Two Hounds run around him and only attack from behind; the dry fountain keeps his back free. | Hound ×2 | 18 |
| 6 | Small square | **Paint it back.** Shooting the four hanging paint buckets splashes colour and restores the bridge of paving that leads out. | Blank ×1, Hound ×1 | 18 |
| 7 | Laundry alley | **Shapes behind sheets.** A narrow alley, washing across it: shadows on the sheets show who comes, a shot tears a sheet down. | Blank ×2, Stare-Wall ×1 | 18 |
| 8 | School yard | **Quiet.** Chalk drawings on the ground that move a little; a child's drawing of an old man on a chair. A heart. | – | 8 |
| 9 | School yard | **Chalk and board.** The drawn dogs step out of the ground when he crosses their lines; the lines can be seen, and avoided. | Hound ×3, Ear-Horn ×1 | 20 |
| 10 | Coffee house | **Everything at once, for a moment.** The terrace, tables as cover, the white on both sides leaves only 8 m. | Blank ×1, Latch-Jaw ×1, Hound ×1 | 18 |
| 11 | Coffee house | **Boss: the Empty Chair**, on the round square before the coffee house, radius 12 m; the white closes in to 9 m in its last phase. | Chair | 65 |

- **Blank** (enemy, 1.9 m). Walks, stops, tilts its head. Attack one: a wide stroke with the brush arm across 2.4 m, which leaves a white patch for 5 s that halves his speed; attack two, from 4 to 8 m: flicks paint, one slow splash in a bow, the same patch where it lands. Three times it may refill its health a little by standing in white (heals 10/s there: lure it out). Weak: the last square of colour over its heart. In the street its arrival brings `own.clear(w, at)`: metres by which a place lies outside the big white, below 0 in it; hurt, it may walk to where that falls, and the level heals it there. Its own file heals only in its own patches. The level counts a stroke as the step in which `mood` becomes `lunge` and flicked paint as the end of a bolt with `by: foe.id`; both take a piece of a car or a table (`brush` in `src/levels/places/street.ts`).
- **Hound** (enemy, 1.05 m, fast, 25 hp). Never comes straight: runs a wide circle (5 to 7 m) and leaps when he looks away or after 4 s; growl and red eyes 0.6 s before. A miss skids 1.5 m and shows its open ribs. Two hunt from opposite sides. Weak: the tangle in its ribs, from both sides, through the gaps.
- **Chair** (boss, 4 m). A chair on four spider legs, with the coat of a missing man. Weak: the lamp under the seat; one shoots it from below, and best when it rears.
  1. `stab`: lifts one front leg and stabs three times, each after his last place. 2. `sit`: leaps up and sits down on him: a shadow, then a ring of dust; afterwards the lamp lies open at eye height for 2 s. 3. `sleeves`: both empty sleeves sweep in from the sides and close; dodge backwards. 4. `scrape`: runs sideways around him in a quarter circle and rams with the seat. 5. `cane`: shoots a fan of seven splinters of cane out of the back, twice, the second between the first. 6. `chairs` (from phase 2): stamps, and four small chairs come up around him with red rings and snap shut one after another; there is always a gap.

## 3. The Endless Pharmacy (`pharmacy`)

Mariam's pharmacy goes on for ever, and nobody calls the number. Mint green, white, brown glass; the only level with a ceiling. **Own rule: the shelves move.** Aisles open and close, drawers shoot out, boxes fall.

| # | Part | Beat: its one idea | Who | s |
|---|---|---|---|---|
| 1 | Street door | **The bell over the door.** He enters the small shop from the street, and the back wall slides away: it is endless. | – | 8 |
| 2 | Waiting hall | **Take a number.** Rows of still figures in chairs and in line. They move only when he does not look. | Queuer ×2 of 9 standing | 20 |
| 3 | Waiting hall | **Now serving.** The board over the hall calls a number; those with it all turn their heads to him at once. | Queuer ×3 | 16 |
| 4 | Long aisle | **Under the shelves.** Something runs in the gap below them; lines of light show where it will come out. | Blister ×1 | 14 |
| 5 | Long aisle | **The aisle narrows.** Shelves slide together behind him and open in front of him; drawers shoot out at knee and breast height, after a rattle. No fight. | – | 12 |
| 6 | Conveyor store | **Against the belt.** Two belts carry him sideways and back; boxes come along them, as cover that travels. | Phoropter ×1, Formalin ×1 | 22 |
| 7 | Conveyor store | **The press.** At the belt's end a stamp comes down every 4 s; nightmares can be lured under it. | Queuer ×2 | 16 |
| 8 | Cold room | **Quiet, and cold.** Blue light, breath in the air, one drawer with Mariam's name. A heart. | – | 8 |
| 9 | Cold room | **The light fails.** The room blinks: dark for 1 s in every 3; Queuers cover ground in the dark. | Queuer ×3, Night-Nurse ×1 | 22 |
| 10 | Round counter | **The wall of drawers.** A ring of drawers opens in turn; Blisters come out of the open one. Shut a drawer by shooting its amber knob. | Blister ×3 | 18 |
| 11 | Round counter | **Boss: the Wrong Name**, in the round hall under a glass dome, radius 13 m, the round counter in its middle as cover until it breaks. | Wrong Name | 65 |

- **Queuer** (enemy, 1.8 m). Stands still as a statue as long as he looks at it (inside 35° of the crosshair and in plain sight) and comes fast and silent, 5.5 m/s, when he does not. Within 1.7 m it attacks even when looked at: raises both hands (0.6 s) and grabs. Shots at a still one do only 30%, except at the ticket; a hit there wakes it, and for about a second it comes on although he looks. No shot stops it then: he fells it, dodges, or hits the ticket while it raises its hands (without that, whoever looked at them all was in no danger). Weak: the ticket on its chest. It creaks once when it starts to move. While `w.flags.has("dark")` (one second in every three of the cold room) it counts as not looked at. "In plain sight" goes through `sees`: walls on movers hide it. In the first two beats it arrives where a grey figure stood, so its `rise` begins as a standing figure and does not come out of the floor.
- **Blister** (enemy, about 2 m long, 0.7 m, ranged). Winds along the floor like a train of five, bends as it goes. Attack one: lifts its head and spits three pills in bows, which burst after 1 s where they lie; attack two, near: strikes with the needle of its tail over its head, which slows him (0.6 for 2 s). When it is hit in the body, one blister pack bursts off and it becomes shorter and faster; two packs less and it flees 4 m first. Weak: the glass head. `tall` stays at 0.8 or less, for it runs under shelves with 0.9 m of room. In the beat "under the shelves" the level takes it out of `w.foes` and puts the same creature back in mood `chase`; keep that mood for coming on, and no clock outside of `foe`. It is also brought before an open drawer 0.95 m high: a `rise` that creeps forward out of something low.
- **Wrong Name** (boss, 4.6 m). A giant of medicine boxes with a scratched-out name. Weak: the bottle in the missing box of its chest; it covers it with an arm between attacks.
  1. `hammer`: both fists over its head, down in front; a crack runs 8 m straight on. 2. `swat`: a flat sweep with the left arm, then back with the right, the second after a beat. 3. `boxes`: pulls three boxes out of its shoulder and throws them; a box can be shot in the air. 4. `collapse`: falls apart into a heap and rises 8 m further, at the spot whose boxes glow; the heap is open all the time. 5. `rain`: stamps, and boxes fall from the ceiling into eight marked places. 6. `label` (from phase 2): writes his name in the air with a red stroke, a line of fire 12 m long that cuts across the hall, first level (dodge) and then slanting.

## 4. The Loose Rooftops (`rooftops`)

The roofs of the town have come loose from their houses and float a little. Ultramarine, brick and a red moon. **Own rule: the gap.** Everything hangs over nothing; planks tip, roofs drift, and wind comes in gusts that everything laundry shows first.

| # | Part | Beat: its one idea | Who | s |
|---|---|---|---|---|
| 1 | Laundry roof | **A sheet is not a sheet.** One of nine on the lines has two hollow eyes. | Washing ×1 | 14 |
| 2 | Laundry roof | **Along the lines.** Lines are its road: it slides along them fast; shot down from a line it is slow on foot. | Washing ×2 | 16 |
| 3 | Dish roof | **It turns its head.** A Dishwatcher sweeps the roof with a red cone; chimneys and water tanks throw shadows in it. | Dishwatcher ×1 | 18 |
| 4 | Dish roof | **The plank.** A 9 m plank across the gap; the dish on the far side can see it. Wait for the head to turn, or shoot. | Dishwatcher ×1 | 12 |
| 5 | Pigeon loft | **The wind.** Gusts push towards the edge every 5 s; sheets and pigeons show them 1 s before. | Teeth ×3, Swaddler ×1 | 18 |
| 6 | Pigeon loft | **Quiet.** The loft opens and hundreds of pigeons fly against the moon. A heart. | – | 8 |
| 7 | Clothes line crossing | **Drifting roofs.** Three small roofs float past one another: leap when they are near. No fight. | – | 14 |
| 8 | Clothes line crossing | **It throws the washing.** On the largest of them: a Dishwatcher holds him in its beam, while Washing comes along the lines. | Washing ×2, Dishwatcher ×1 | 24 |
| 9 | Bare pillars | **The house falls away under him.** Pillars and bare floors; each slab breaks off 2 s after he steps on it. | – | 12 |
| 10 | Bare pillars | **Stand your ground, all of it.** One last slab, 9 × 9 m, which tips towards wherever most of them stand. | Washing ×2, Teeth ×2 | 20 |
| 11 | Water tower | **Boss: the Cistern**, on a great flat roof, 22 × 22 m, the red moon behind it. | Cistern | 65 |

- **Washing** (enemy, 2.1 m, flies). Hangs still between real sheets, then lets go. Glides in waves, 0.6 m over the floor, faster along a clothes line (rule: `own.lines`, pairs of points; without it, free gliding). Attack one: spreads out wide (0.65 s) and wraps him: snared 1.2 s, 8 damage, a dodge tears it; attack two: lashes with a sleeve, 3 m reach. Shots at the cloth do half; the peg on its chest is weak, and breaking its attack makes it fall on the floor in a heap for 1.5 s. `own.lines` is a list of pairs of points in the world, y being the height of the rope (floor + 2.3; two slope down from masts far out over the gap); without it, it glides freely. In the beat "sheet" it is there from the start, 9.6 m from him, and hangs still among the others until he is near or shoots it. It may arrive over the gap, with no floor under it. The one that waits comes with `own.hangs: true`: it stays in the mood `rise`, still, until he is within 4.5 m or shoots it; keep `foe.own.hangs` until it lets go, then delete it, for the page draws no warning hoop while it is set. On the largest drifting roof real washing hangs on ropes at 3.25 m, its own lines are the empty ones at 2.3 m, and two low walls of 0.75 m stand there, which it must glide over at 0.6 m.
- **Dishwatcher** (enemy, 2.7 m, ranged, heavy). Stands on three legs, takes slow steps. Its head sweeps ±60°; whoever stands in the red cone (12 m, 14° wide) for 0.8 s in plain sight is shot at with a beam that follows him slowly for 1.4 s: 5 health every 0.3 s; break the line of sight or run across. Weak: the junction plate at its back, and the receiver in front while it beams.
- **Cistern** (boss, 5.2 m). A water tower that walks. Weak: the crack in its belly, seen from below and in front; it glows wide open after `gulp`.
  1. `stomp`: lifts one foot after the other, four stomps after his place. 2. `jets`: both pipes shoot water, two sweeping lines that cross in the middle; stand outside the cross. 3. `flood`: opens its hatch and pours a wave 10 m wide that runs across the roof and pushes him; leave its lane, or dodge through. 4. `squat`: pulls in its legs, spins once with the pipes stretched out, 5 m around. 5. `lob`: spits four round drops in bows, each a puddle that slows for 5 s. 6. `gulp` (from phase 2): sucks everything towards itself for 3 s: run away from it; whoever comes to it is bitten by the hatch; then it is full, and open for 2.5 s.

## 5. The Clock Tower (`stairwell`)

From the attic door down the inside of the great clock, to its dial. Plum, brass, stone, candles. **Own rule: the beat.** One tick a second, a great pendulum in the middle, and gears that carry floors. Everything that moves here moves on the beat.

| # | Part | Beat: its one idea | Who | s |
|---|---|---|---|---|
| 1 | Attic door | **Down.** Through the attic door to the head of a stair around an endless shaft; the pendulum swings past below. | – | 7 |
| 2 | Attic door | **Cuckoo.** On the stroke the little doors open, and only one of the twelve holds something with a beak. | Cuckoo ×2 | 14 |
| 3 | Broken stair | **The pendulum.** The stair is broken; it swings through the gap every 4 s. Leap behind it. | – | 10 |
| 4 | Broken stair | **It winds down.** The first Winder fights fast and then slower and slower, until he stops and winds himself up. | Winder ×1 | 18 |
| 5 | Wall of clocks | **Every clock strikes at once.** A gallery with forty clocks; at every full minute of the hand they all throw out their birds. Clocks that are shot stay silent. | Cuckoo ×4 in two waves | 20 |
| 6 | Gear bridge | **Teeth of brass.** Two great wheels turn into each other; he rides on the rim and changes from one to the other. No fight. | – | 14 |
| 7 | Gear bridge | **Fight on a wheel.** On the third wheel the floor turns under everybody; cover comes round with it. | Winder ×2 | 22 |
| 8 | Hanging stair | **Quiet.** The stair hangs on chains in front of the open louvres: the river, the town, midnight not yet. A heart. | – | 8 |
| 9 | Hanging stair | **Chains.** The stair sways like the pendulum; each chain that a Cuckoo cuts lowers one side. | Cuckoo ×3, Bell-Shroud ×1 | 20 |
| 10 | The dial | **Between the hands.** On the glass dial, lit from below, the two hands sweep around at knee height: dodge through. | Winder ×1, Weeping Tallow ×1, Confessor ×1 | 18 |
| 11 | The dial | **Boss: the Toll**, on the dial, radius 13 m; the hands stand still for it, and move on once at each mark. | Bell | 65 |

- **Cuckoo** (enemy, 0.9 m, flies, 20 hp). Circles 3 to 4 m above him, 6 m off, calls twice (0.7 s), then dives in a straight line through where he was; a miss sticks its beak in the floor for 1.4 s. Comes at intervals of one second, never two at once. Weak: the gear in its breast, seen from the front; hit while it dives, it goes spinning into the wall.
- **Winder** (enemy, 2.1 m, 90 hp). A clockwork swordsman. His spring drives him: attacks come in a set of three (thrust, cut with the long hand, cut back), at first quick and then slower by a third each; then he stops, turns his back a little and winds himself up for 2 s. Parries: shots from the front at his case do half. Weak: the key in his back; hit while winding, he runs wild and staggers.
- **Bell** (boss, 4.2 m), called the Toll. A church bell with stone arms. Weak: the crack at its front; it sings when hit.
  1. `toll`: swings once and rings: a ring of sound runs outwards, then a second; dodge through both, on the beat. 2. `pound`: left fist, right fist, both. 3. `drop`: leaps up, comes down over his place like a glass over a fly: a round shadow; inside the rim one is caught; afterwards it has to tip itself over, open for 2 s. 4. `clapper`: throws the iron ball out on its rope, straight on for 10 m, and pulls it back along the same line. 5. `sweep`: turns once around itself with both arms out, 4.5 m. 6. `twelve` (from phase 2): rings on, and strips of light like clock hands turn over the floor, twelve strokes, one gap that wanders; go with it.

## 6. The Storm Bridge (`bridge`)

The old iron bridge, a storm, and something in the river that goes along beside him. Turquoise and petrol, ember lamps. **Own rule: the river.** Waves come over the deck from the left, shown by the water drawing back; the Leviathan is seen from the first step on.

| # | Part | Beat: its one idea | Who | s |
|---|---|---|---|---|
| 1 | Promenade | **It goes along.** Coils rise and sink beside the bridge as he walks; lamps go out one after another as it passes. | – | 9 |
| 2 | Promenade | **A lamp too many.** One street lamp stands in the middle of the way, and is held by a mouth. | Lamp Eel ×1 | 14 |
| 3 | Stranded cars | **One of these cars walks.** Between eight stranded cars. | Car Crab ×1 | 20 |
| 4 | Stranded cars | **Waves.** Every 6 s a wave sweeps the deck from the left; behind a car one keeps standing, in the open one is carried 4 m to the rail. | Teeth ×3, Lamp Eel ×1 | 18 |
| 5 | Broken gap | **The leap.** The deck is torn; hanging girders, a leap, a girder that tips, a leap, with its head rising out of the gap between them. | – | 11 |
| 6 | Broken gap | **Between two lamps.** Two Eels light one another: only one shines at a time, and only the dark one can be hurt well. | Lamp Eel ×2 | 16 |
| 7 | Swing span | **The bridge turns.** The middle span swings round with him on it; its far end has to meet the other bank: hold out for so long. | Crab ×1, Intruder ×1, Mouth-Bellows ×1 | 24 |
| 8 | Swing span | **Quiet.** The keeper's hut, a dry place, a lantern, rain on tin. A heart. | – | 7 |
| 9 | Sunken deck | **Under water.** The deck lies half a metre deep: he is slower; islands of wreck are dry; Eels come only out of the water. | Lamp Eel ×2, Well-Crawler ×1 | 20 |
| 10 | Sunken deck | **A crab for a hammer.** The gate is jammed with wrecks: only the Crab's charge breaks it. Stand in front of it, and step aside. | Crab ×1 | 16 |
| 11 | Far gate | **Boss: the Leviathan**, a deck 14 × 24 m with water on three sides. | Leviathan | 70 |

- **Crab** (enemy, 1.75 m, heavy, 160 hp). Wears a car. Walks sideways, turns slowly; bodywork bounces shots off. Attack one: a snap of the big claw, 2.6 m; attack two, from 5 m: draws in its legs, headlights flash (0.9 s), and rams straight on for 10 m until it meets something, which throws it on its back for 3 s with its belly up. Weak: the soft place between the claws, and the whole belly while it lies. For the jammed gate: the charge runs at 6 m/s or more, is chosen whenever he is 4 to 10 m away and in sight, and ends against a wall.
- **Lampeel** (enemy, 3 m, rooted, ranged, 80 hp). Comes up through the deck, sways, sinks, and comes up elsewhere after 5 to 7 s or two attacks (rule: `own.spots`). Attack one: the lamp in its jaws flares (0.7 s) and spits three embers one after another, which fly slowly after him and can be shot; attack two, within 3.5 m: strikes down with the lamp like a hammer. Weak: the gills, and while it spits, the lamp: shot out, it lies dazed for 2 s. `own.spots: { x, y, z }[]` (y is the floor there, the first is where it arrives) comes from the level, which may also set `foe.own.dark: boolean` in every step: while true its lamp is out in the picture and it does not spit, only strikes. So `own` stays one object for its whole life.
- **Leviathan** (boss, 6 m above the water, rooted). Rises at one of three places (`own.spots`), and changes places by diving. Weak: the pouch in its throat, bare when it lifts its head.
  1. `bite`: draws back, strikes at his place along 8 m, jaws first; its head lies there for 1.6 s. 2. `breath`: a stream of ember-red spray sweeps the deck from one end to the other; dodge through or stand behind a bollard. 3. `wave`: strikes the water with its neck, a wave crosses the deck with one gap in it. 4. `spit`: five balls that stay as burning oil for 5 s. 5. `coil`: a coil of its body falls across the deck, a box 14 × 2.4 m, and slides 5 m towards him before it sinks. 6. `swallow` (from phase 2): dives; a shadow circles below the deck, follows him, and it breaks up through the planks where he stood 0.8 s ago; then it hangs there, open, for 2.5 s.

---

## The Night Terrors

Painted sheets of all twenty: `docs/arena/reference/night-terrors-sheet.webp` and `night-terrors-2-sheet.webp`. Hit on its amber while it gathers for a blow, a Terror breaks: it lies open for about two seconds and harms its own kind instead of him.

| Level | Who lies in wait, and in which beat |
| --- | --- |
| Train | Clacker (tunnel), Tucked-In (hatches), Cloche (dining car), Mouth-Bellows (uncoupled wagon) |
| Street | Stare-Wall (laundry alley, flat on the wall), Ear-Horn (school yard), Latch-Jaw (terrace) |
| Pharmacy | Phoropter and Formalin (belt), Night-Nurse (cold room) |
| Rooftops | Sootling (second roof, as one chimney too many), Cradle-Spider (dishes), Swaddler (loft) |
| Stairwell | Bell-Shroud (hanging stair), Weeping Tallow and Confessor (dial) |
| Bridge | Mouth-Bellows (swing span), Well-Crawler (sunken deck) |
| Midnight | Clacker and Shadow-Stitcher (jacks), Crone (gallop) |
| Opera | Shadow-Stitcher (costumes), Locket (painted scenery) |

What they can do to him, all in `Banisher` (`world.ts`): `lulled` (he loads slower), `draped` (he turns at half his speed), `shaken` (his shots stray), `blurred` (only the middle of the picture is sharp) and `pinned` (his shadow holds him within 3 m). A dive throws off the sheet and tears the shadow loose; the Weighted Blanket clears everything.

---

## How it is built

- Rules without a picture: `src/levels/`. `world.ts` holds all types and helpers, `ground.ts` floors with heights, walls and movers, `play.ts` one step, `minds.ts` what nightmares have in common, `boss.ts` what bosses have in common, `pilot.ts` the machine that plays.
- What the Night Terrors share: `src/levels/foes/night-terror.ts` (breaking, thrashing, stunning) and `scripts/levels/creatures/terror-kit.ts` (cloth, bones, faces, hands, the four phases of a blow).
- Level `<name>`: rules in `src/levels/places/<name>.ts`, picture in `scripts/levels/places/<name>.ts`.
- Creature `<name>`: rules in `src/levels/foes/<name>.ts`, body and effects in `scripts/levels/creatures/<name>.ts` (more files beside it as `<name>-….ts`), measured numbers in `src/levels/foes/<name>-shapes.ts`.
- Pictures it was modelled from: `docs/campaign/reference/views/nightmare-<name>/`, words in `creatures.json`; attack boards in `boards/`.
- What is measured is in the tests: `src/levels/levels.test.ts` (the plan holds, 165 to 300 s, never stuck), `scripts/levels/creatures.test.ts` (acts, six attacks per boss), `scripts/levels/shapes.test.ts` (shots meet what is drawn).
