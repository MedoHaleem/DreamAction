# DreamAction Enemy, Boss & Combat AI Audit

Codebase audit of DreamAction's combat simulation, enemy/boss decision-making, group coordination, spatial navigation, telegraphing, pacing, and automated `pilot.ts` soak testing across `src/levels/`, `src/arena/`, and their rendering/audio consumers in `scripts/`.

---

## 1. Decision Architecture

DreamAction uses a **deterministic, fixed-timestep (`STEP`, 1/60 s) finite-state machine (FSM) architecture** without Behavior Trees, Utility AI curves, GOAP, or HTN planners.

### Regular Foes
- **Shared 8-state FSM**: All regular enemies share `Mood = "rise" | "chase" | "windup" | "lunge" | "rest" | "flinch" | "stagger" | "held"` ([kinds.ts:L29](file:///d:/prog_src/DreamAction/src/arena/kinds.ts#L29)).
- **Levels (`plainMind`)**: [minds.ts:L90-L147](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L90-L147) implements the baseline FSM (`rise` -> `chase` -> `windup` -> `lunge` -> `rest`, plus `flinch`, `stagger`, `held`). Variants customize it via optional callbacks `Plain.strikes` and `Plain.ready` ([minds.ts:L79-L84](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L79-L84)), or delegate non-`lunge` states to `plainMind` while overriding `lunge` / `chase` inside `FoeKind.think` ([old.ts:L32-L40](file:///d:/prog_src/DreamAction/src/levels/foes/old.ts#L32-L40), [confessor.ts:L39-L45](file:///d:/prog_src/DreamAction/src/levels/foes/confessor.ts#L39-L45), [earhorn.ts:L48-L61](file:///d:/prog_src/DreamAction/src/levels/foes/earhorn.ts#L48-L61), [crone.ts:L48-L58](file:///d:/prog_src/DreamAction/src/levels/foes/crone.ts#L48-L58)).
- **Arena (`moveBlock`)**: [fight.ts:L544-L652](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L544-L652) runs a parallel, older copy of the same FSM for `"block"`, `"intruder"`, `"teeth"`, `"phone"`, and `"pursuer"`, branching inline on `far = block.kind === "phone"` and `heavy = block.kind === "pursuer"` ([fight.ts:L547-L618](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L547-L618)).

### Elites, Night Terrors & Level Newcomers
40+ distinct foe types are registered in `FOES` ([foes/index.ts:L61-L70](file:///d:/prog_src/DreamAction/src/levels/foes/index.ts#L61-L70)). Rather than using composable behaviors or utility scoring, each archetype layers custom sub-state fields onto `foe.own` and hard-coded timer/threshold branches inside `FoeKind.think`:
- **Night Terrors (`night-terror.ts`)**: Shared `Terror` state (`cracked`, `down`) breaks the enemy into an extended `"stagger"`/`"broken"` state when hit in its weak spot during `isOpen` (`windup` or pre-hit `lunge`), triggering friendly-fire `rupture` bursts or blind `thrash` ([night-terror.ts:L13-L81](file:///d:/prog_src/DreamAction/src/levels/foes/night-terror.ts#L13-L81)).
- **Custom Sub-FSMs**:
  - `diver`: 5-action `does: "throw" | "haul" | "stuck" | "reel" | "fist"` sub-FSM with line-of-sight/wall-hook/cracked-window transitions ([diver.ts:L27-L49, L242-L313](file:///d:/prog_src/DreamAction/src/levels/foes/diver.ts#L27-L49)).
  - `doorway`: 5-stage `Stage` (`sleep | knock | open | shut | slammed`) controlling spawning of `guest` foes and lock-slams ([doorway.ts:L46-L77, L161-L208, L294-L355](file:///d:/prog_src/DreamAction/src/levels/foes/doorway.ts#L46-L77)).
  - `kite`: Tethered aerial FSM (`circles` -> `tips` -> `swoops` -> `rests`, plus `lies` when knot is torn or peg is cut) ([kite.ts:L159-L182, L225-L402](file:///d:/prog_src/DreamAction/src/levels/foes/kite.ts#L159-L182)).
  - `blank`: Multi-branch utility-like *if/else* priority inside `"chase"` (`drinks` white patch -> `strikes` -> `flicks` -> `waits` -> `looks`/`walks`) plus stun-immunity timers (`firm`, `sure`) ([blank.ts:L156-L249](file:///d:/prog_src/DreamAction/src/levels/foes/blank.ts#L156-L249)).
  - `porter`: Ammo-counted luggage throwing (`heave`) vs. `ram` with `wantsRoom` back-stepping ([porter.ts:L64-L115](file:///d:/prog_src/DreamAction/src/levels/foes/porter.ts#L64-L115)).
  - `queuer`: Player-gaze freeze (`isWatched` within `35°` cone and LOS) with `blinks` grace (`0.1s`) and `roused` override (`1.1s`) ([queuer.ts:L17-L38, L78-L160](file:///d:/prog_src/DreamAction/src/levels/foes/queuer.ts#L17-L38)).

### Bosses
Boss AI is implemented twice—once for the Arena Marionette and once as a shared Level Boss framework:
- **Arena Marionette (`arena/marionette.ts`)**: `moveMarionette` ([marionette.ts:L189-L239](file:///d:/prog_src/DreamAction/src/arena/marionette.ts#L189-L239)) transitions phases at `BOSS.phases = [0.7, 0.35]` HP ([marionette-acts.ts:L22](file:///d:/prog_src/DreamAction/src/arena/marionette-acts.ts#L22)), picks attacks via `choose` ([marionette.ts:L46-L56](file:///d:/prog_src/DreamAction/src/arena/marionette.ts#L46-L56)) from phase-gated pools (`CHOICE[phase]`, [marionette.ts:L28](file:///d:/prog_src/DreamAction/src/arena/marionette.ts#L28)) weighted by recency (`1 + last.indexOf(name)` or `7` if unused in the last 6 attacks, plus a forced `snare -> sweep` follow-up if `hero.bound > 0`), and executes timeline steps in `doAttack` ([marionette.ts:L67-L186](file:///d:/prog_src/DreamAction/src/arena/marionette.ts#L67-L186)).
- **Level Bosses (`boss.ts` + `bars.ts`)**: `bossMind` ([boss.ts:L117-L174](file:///d:/prog_src/DreamAction/src/levels/boss.ts#L117-L174)) drives `rise`, multi-bar `isBetween`/`takeForm` transitions ([bars.ts:L28-L89](file:///d:/prog_src/DreamAction/src/levels/bars.ts#L28-L89)), `stagger`/`dazed` windows, phase marks (`marks`), `pause[phase]` cooldowns, and weighted-random attack selection excluding `own.last` ([boss.ts:L156-L164](file:///d:/prog_src/DreamAction/src/levels/boss.ts#L156-L164)). Individual bosses customize on top of `bossMind`:
  - `chair.ts` adds a `done[]` deck-cycling filter (`fresh`/`recall`) so it uses every in-range attack before repeating ([chair.ts:L350-L361](file:///d:/prog_src/DreamAction/src/levels/foes/chair.ts#L350-L361)), phase-cut interrupts ([chair.ts:L392-L396](file:///d:/prog_src/DreamAction/src/levels/foes/chair.ts#L392-L396)), per-foot procedural IK (`walkOn`, [chair.ts:L111-L166](file:///d:/prog_src/DreamAction/src/levels/foes/chair.ts#L111-L166)), and a lamp-damage cap (`LIGHT.points = 190`, `dark = 0.06`, [chair.ts:L55, L446-L450](file:///d:/prog_src/DreamAction/src/levels/foes/chair.ts#L55)).
  - `levels/foes/marionette.ts` ports the Arena boss onto `bossMind`, adding 4 breakable limb spools (`SPOOLS`) and a crawling Phase 2 form (`crawls`, [levels/foes/marionette.ts:L218-L245](file:///d:/prog_src/DreamAction/src/levels/foes/marionette.ts#L218-L245)).

### Decoupling of Decisions vs. Movement & Rendering
- **Simulation vs. Rendering**: Cleanly separated. `FoeKind.think` writes intent (`foe.vx`, `foe.vz`, `foe.vy`, `foe.heading`, `mood`) and pushes typed `Happening` records to `w.events` ([world.ts:L410-L445](file:///d:/prog_src/DreamAction/src/levels/world.ts#L410-L445)). `moveFoe` ([play.ts:L296-L352](file:///d:/prog_src/DreamAction/src/levels/play.ts#L296-L352)) integrates physics (`walk`, `pushOut`, `carry`), separation, and pace measurement (`foe.pace`). `FoeKind.doing` ([world.ts:L201](file:///d:/prog_src/DreamAction/src/levels/world.ts#L201)) projects internal FSM state to `{ act, t }` for renderers in `scripts/levels/page.ts` and `scripts/arena/page.ts`.
- **Minor Coupling Leaks**: `kite.think` inspects `w.events` for `"splash"` events to cut its peg ([kite.ts:L372](file:///d:/prog_src/DreamAction/src/levels/foes/kite.ts#L372)); `drop` in both Marionette implementations directly writes `foe.x`/`foe.z` instead of velocity ([arena/marionette.ts:L101-L107](file:///d:/prog_src/DreamAction/src/arena/marionette.ts#L101-L107), [levels/foes/marionette.ts:L117-L123](file:///d:/prog_src/DreamAction/src/levels/foes/marionette.ts#L117-L123)); and `blank.ts` / `queuer.ts` stash `kept`/`goes` in `takes` to roll back `blows.ts` stagger/flinch transitions on the next `think` tick ([blank.ts:L131-L143](file:///d:/prog_src/DreamAction/src/levels/foes/blank.ts#L131-L143), [queuer.ts:L101-L126](file:///d:/prog_src/DreamAction/src/levels/foes/queuer.ts#L101-L126)).

---

## 2. Group Coordination & Attack Management

### Attacker Slot Budgets
- **Arena**: Fixed cap of **`ATTACKERS = 2`** melee attackers (`kind !== "phone"`) and **`1`** ranged attacker (`kind === "phone"`) simultaneously in `"windup"` or `"lunge"` ([kinds.ts:L38](file:///d:/prog_src/DreamAction/src/arena/kinds.ts#L38), [fight.ts:L566-L567](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L566-L567)).
- **Levels (`attackersOf`)**: Dynamic budget ([minds.ts:L13-L29](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L13-L29)):
  - **During a boss fight**: Hard-locked to `{ near: 1, far: 1 }` ([minds.ts:L14](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L14)).
  - **Normal encounters**: Base `near = 2`, `far = 1`. Increases by `+1 near` at `depthOf(w) >= 0.3` (`BOLDER.near`), `+1 far` at `depthOf(w) >= 0.75` (`BOLDER.far`), plus `+1 near` at `2` and `5` upgrades and `+1 far` at `3` upgrades (`BOLDER.owns`, [minds.ts:L16-L19](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L16-L19), with `boldness(w) = min(6, w.upgrades.size)`, [world.ts:L555-L556](file:///d:/prog_src/DreamAction/src/levels/world.ts#L555-L556)). Maximum possible budget is `{ near: 5, far: 3 }`.
  - **Eligibility (`mayAttack`)**: Bosses bypass the cap; non-bosses count peers matching `Boolean(tune.ranged) === far` in `"windup"` or `"lunge"` ([minds.ts:L23-L29](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L23-L29)).
  - **Ad-hoc per-species caps**: Some foes add secondary checks (e.g., `kite`: max 1 swooping at once, [kite.ts:L223](file:///d:/prog_src/DreamAction/src/levels/foes/kite.ts#L223); `blank`: max 1 flicking at once, [blank.ts:L169](file:///d:/prog_src/DreamAction/src/levels/foes/blank.ts#L169); `doorway`: `turns: true` round-robin by oldest `opened`, [doorway.ts:L221-L225](file:///d:/prog_src/DreamAction/src/levels/foes/doorway.ts#L221-L225)).

### Ring Distribution, Cooldowns & Anti-Overlap
- **Waiting Ring**: In `plainMind` ([minds.ts:L110-L116](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L110-L116)) and `moveBlock` ([fight.ts:L575-L580](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L575-L580)), ranged foes and excess melee foes (`!free || nearerThan(w, foe) >= attackersOf(w).near`) steer radially toward `own.ring` (`4.4m` default `PLAIN.ring`, [kinds.ts:L35](file:///d:/prog_src/DreamAction/src/arena/kinds.ts#L35)) while strafing laterally at `0.55 * foe.side * (1 - abs(inward) * 0.6)`.
- **Separation / Anti-Stacking**:
  - Levels ([play.ts:L326-L337](file:///d:/prog_src/DreamAction/src/levels/play.ts#L326-L337)): Pairwise circle repulsion (`least = tune.radius + its.radius + 0.15`) applied within `1.5m` vertical distance, routed through `walk()` for grounded foes. `heavy` foes ignore non-`heavy` peers, and `boss` foes ignore non-`boss` peers.
  - Arena ([fight.ts:L629-L639](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L629-L639)): Same `least` repulsion directly on `x/z`, where `pursuer` does not yield to non-`pursuer`.
  - Hero-foe anti-clipping: Lunging foes stop short at `own.stops` (`minds.ts:L131`, `fight.ts:L641-L648`), and `moveHero` pushes the hero out of non-sliding, non-aloft foes ([play.ts:L170-L180](file:///d:/prog_src/DreamAction/src/levels/play.ts#L170-L180), [fight.ts:L478-L488](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L478-L488)).

### Coordination Weaknesses
1. **No angular slot allocation**: `foe.side` is rolled once at spawn (`play.ts:L275`, `fight.ts:L687`) and never flipped on neighbor congestion or wall collision in `plainMind` (unlike `kite.ts:L247` or `doorway.ts:L346`). Multiple waiting enemies routinely orbit into the same sector and clump against each other.
2. **Greedy array-order slot grabbing**: `mayAttack` has no priority, proximity bias, or reservation queue; whichever foe in `w.foes` is ticked first while in `own.near` claims the token.
3. **Zero inter-attacker cadence buffer**: Once an attacker transitions from `lunge` to `rest`, it immediately leaves the `attacking` count ([minds.ts:L27](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L27)), allowing another foe to begin `windup` on the exact same tick—producing back-to-back or poorly staggered overlaps as soon as `near` increases to 3–5.
4. **No cross-unit tactics**: Foes do not coordinate snares (`diver`, `crone`) with melee rushers, nor do ranged foes (`phone`, `earhorn`, `confessor`) sidestep when an ally `porter` or `pursuer` blocks their line of fire.

---

## 3. Perception, Memory & Spatial Reasoning

### Vision, Hearing & Memory
- **Arena**: Completely omniscient ([fight.ts:L559-L561](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L559-L561)). `inSight` ([fight.ts:L423-L430](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L423-L430)) is only checked for `pursuer` slam and `mirror` bounce shots, not for target acquisition.
- **Levels**:
  - **No FOV cone, no hearing, no LKP memory**: `sees(w, a, b)` ([world.ts:L613](file:///d:/prog_src/DreamAction/src/levels/world.ts#L613)) is a 360° unobstructed raycast from `a.y + 1.2` to `b.y + 1.2` (ignoring transparent `wall.see` barriers, [ground.ts:L283](file:///d:/prog_src/DreamAction/src/levels/ground.ts#L283)). Only `earhorn` senses player gunfire (`w.fired - own.shots` within `20m`, [earhorn.ts:L32-L34](file:///d:/prog_src/DreamAction/src/levels/foes/earhorn.ts#L32-L34)), and only `queuer` checks hero gaze ([queuer.ts:L78-L88](file:///d:/prog_src/DreamAction/src/levels/foes/queuer.ts#L78-L88)).
  - **Omniscient path fallback**: When `sees` is false, `seenWay` ([minds.ts:L59-L68](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L59-L68)) immediately reads the hero's global spline coordinate `w.s` and guides the foe toward `pathAt(w.level, own + sign(w.s - own) * clamp(|w.s - own|, 1, 3))` using `alongPath(w.level, foe, w.s, 40)` ([world.ts:L695-L705](file:///d:/prog_src/DreamAction/src/levels/world.ts#L695-L705)). Foes never lose the player, search last-known positions, or investigate noise.

### Navigation & Obstacle Avoidance
- **No navmesh or pathfinder**: `wayTo` ([minds.ts:L44-L58](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L44-L58)) uses a **3-ray local whisker probe** (`FEELS = { up: 0.4, ahead: 1.1, turns: [0.5, 1, 1.5, 2] }` radians at `heading, heading ± 0.35`, with `solid: true, floors: false`) around `seenWay`.
- **Failure modes of local whiskers**:
  1. **Height mismatch (`0.4m` vs `1.2m`)**: `sees` checks at `y + 1.2m` while `wayTo` probes at `y + 0.4m` (`solid: true`). Over low cover (`0.5m–1.1m` counters/railings), `sees` is `true` so `seenWay` aims straight through the obstacle instead of using `level.path`, trapping `wayTo` in local minima.
  2. **Blind to drop-offs (`floors: false`)**: `wayTo` ignores floor boundaries; grounded foes only avoid edges reactively inside `walk()` ([ground.ts:L350-L367](file:///d:/prog_src/DreamAction/src/levels/ground.ts#L350-L367)), which slides up to `±1.5 rad` or freezes at corners.
  3. **9-second Teleport Hack (`RULES.lost = 9`)**: Because local whiskers cannot solve U-bends, locked doors, or off-path ledges, `moveFoe` tracks `foe.lost` whenever a chasing foe moves `< 0.2 m/s` outside `tune.near + 1.5` or is `> 30m` away; after `9s`, the foe is **teleported** to `foe.home` or `meetingPlace(w)` (`w.s + 5` / `w.s + 3` / `w.s - 5`) and re-plays `"rise"` ([play.ts:L27, L340-L358](file:///d:/prog_src/DreamAction/src/levels/play.ts#L27)).

### Cover, Flanks & Geometry Reasoning
- **Generic AI**: None. `plainMind` does not evaluate cover, flanking angles, elevation advantages (`Math.abs(hero.y - foe.y) < 1.6` simply gates melee attacks, [minds.ts:L104](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L104)), or floor hazards (`w.zones`).
- **Isolated Custom Geometry Checks**: Only a handful of bespoke foes inspect geometry: `doorway` probes behind itself for a wall to brace against (`wallBehind`, [doorway.ts:L227-L240](file:///d:/prog_src/DreamAction/src/levels/foes/doorway.ts#L227-L240)); `blank` samples 12 rays downhill to find white paint (`whiteFor`, [blank.ts:L85-L94](file:///d:/prog_src/DreamAction/src/levels/foes/blank.ts#L85-L94)); `chair` checks `standsAt` before some jumps/scrapes ([chair.ts:L170, L242](file:///d:/prog_src/DreamAction/src/levels/foes/chair.ts#L170)); `kite` clamps flight height under roofs via `roomTo` ([kite.ts:L189-L193](file:///d:/prog_src/DreamAction/src/levels/foes/kite.ts#L189-L193)); `diver` checks hand clearance and prevents pulling off ledges via `hasGround` ([diver.ts:L150-L159, L199](file:///d:/prog_src/DreamAction/src/levels/foes/diver.ts#L150-L159)).

---

## 4. Telegraphing, Reactions & Perceived Intelligence

### Attack Wind-Ups & Tells
- **Fairness Design**: Regular melee wind-ups range from `0.4s` (`teeth`) and `0.6s` (`intruder`) to `0.9s–1.0s` (`phone`, `pursuer`) ([kinds.ts:L33-L60](file:///d:/prog_src/DreamAction/src/arena/kinds.ts#L33-L60)); `boss.ts:L19` explicitly enforces `warn >= 0.7s` (*"or nobody could answer to it"*).
- **Aim Lock Cutoff**: Both `plainMind` ([minds.ts:L121](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L121)) and `fight.ts` ([fight.ts:L586](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L586)) freeze heading tracking at `0.7 * windup`, and bosses stop tracking at `aims` / `marks` ([marionette.ts:L72](file:///d:/prog_src/DreamAction/src/arena/marionette.ts#L72), [chair.ts:L186](file:///d:/prog_src/DreamAction/src/levels/foes/chair.ts#L186)), rewarding late dodges (`DODGE.safe`, [world.ts:L553](file:///d:/prog_src/DreamAction/src/levels/world.ts#L553)).
- **Event & HUD Propagation**:
  - `tell(w, "windup" | "lunge", foe)` ([world.ts:L598](file:///d:/prog_src/DreamAction/src/levels/world.ts#L598)) triggers spatialized audio in [scripts/levels/page.ts:L698-L710](file:///d:/prog_src/DreamAction/scripts/levels/page.ts#L698-L710) and [scripts/arena/page.ts:L432-L498](file:///d:/prog_src/DreamAction/scripts/arena/page.ts#L432-L498).
  - Off-screen/occluded threat indicators (`showThreats`, [scripts/levels/page.ts:L1066-L1086](file:///d:/prog_src/DreamAction/scripts/levels/page.ts#L1066-L1086)) query `FoeKind.danger(foe)` (`soon < 1.6s`) and incoming `w.bolts`.
  - Ground AoEs use `layZone` with an explicit `warn` phase before `damage` activates ([world.ts:L638-L642](file:///d:/prog_src/DreamAction/src/levels/world.ts#L638-L642), [play.ts:L397-L415](file:///d:/prog_src/DreamAction/src/levels/play.ts#L397-L415)).
- **Readability Gaps**:
  - In [scripts/levels/page.ts:L711-L719](file:///d:/prog_src/DreamAction/scripts/levels/page.ts#L711-L719), `case "attack"` maps *every* non-custom boss attack wind-up to `"boss-creak"` and every strike to `"pursuer-slam"`, relying on bespoke `kind === "own"` events in `scripts/levels/creatures/*-effects.ts` to differentiate attacks.
  - Foes without `FoeKind.danger` fall back in `showThreats` to `tune.windup - foe.t` ([scripts/levels/page.ts:L1072](file:///d:/prog_src/DreamAction/scripts/levels/page.ts#L1072)), which is inaccurate if an attack has sub-delays inside `lunge` (and `pilot.ts:L80-L85` duplicates the exact same `danger` fallback logic separately).

### Hit Reactions, Armor & Recovery Windows
- **Unified Blow Matrix (`blows.ts`)**: `BLOWS` ([blows.ts:L45-L69](file:///d:/prog_src/DreamAction/src/levels/blows.ts#L45-L69)) and `reel()` ([blows.ts:L117-L125](file:///d:/prog_src/DreamAction/src/levels/blows.ts#L117-L125)) govern knockback (`kx`, `kz`) and interrupts: `shot` staggers on `weak` or `breaks` unless `heavy` or in `"lunge"`, and flinches only from `"chase"` or `"rest"`. Bosses never auto-reel (`!boss`, [blows.ts:L114](file:///d:/prog_src/DreamAction/src/levels/blows.ts#L114)), instead accumulating `own.sore >= plan.falters` via `bodyTakes` ([boss.ts:L191-L204](file:///d:/prog_src/DreamAction/src/levels/boss.ts#L191-L204)).
- **Silent State Rollback Quirk**: Because `deal()` calls `reel()` *after* `takes()` returns ([blows.ts:L103, L114](file:///d:/prog_src/DreamAction/src/levels/blows.ts#L103)), foes with conditional super-armor (`blank.ts:L133, L153` and `queuer.ts:L106, L122`) save `kept`/`goes` in `takes` and silently overwrite `foe.mood` back on the next `think()` tick without emitting a distinct deflection/armor cue.
- **Role Differentiation**: Individual mechanical identity is exceptional (weak-spot veiling, breakable pieces, environmental counters like `diver` hooking posts, `kite` peg-cutting, `doorway` lock-slamming, `chair` paint buckets), but foes behave as isolated solo puzzles rather than reactive squad members.

---

## 5. Pacing, Boss Phases & Automated Testing (`pilot.ts`)

### Encounter Pacing & Boss Phase Flow
- **Arena**: Endless mode spawns via `crowdOf(felled) = min(7, 3 + floor(felled / 5))` and `nextKind` unlock thresholds (`>=4` phone, `>=8` teeth, `>=14` pursuer, [fight.ts:L655-L672](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L655-L672)). Run mode executes 4 fixed `WAVES` (`most: 3, 5, 7, 6`), healing `+25 hp` / `+1 star` between waves, then plays the 12-strike `MIDNIGHT` sequence into the `marionette` boss ([waves.ts:L13-L35](file:///d:/prog_src/DreamAction/src/arena/waves.ts#L13-L35), [fight.ts:L703-L752](file:///d:/prog_src/DreamAction/src/arena/fight.ts#L703-L752)).
- **Levels**: `moveBeats` ([play.ts:L438-L495](file:///d:/prog_src/DreamAction/src/levels/play.ts#L438-L495)) is a **purely linear, spline-triggered queue** (`w.s >= beat.at` + `after` + `part`), releasing arrivals from `beat.comes` up to `beat.most ?? 5` concurrently ([play.ts:L472](file:///d:/prog_src/DreamAction/src/levels/play.ts#L472)). There is **no adaptive combat director** (no player stress/HP/ammo pacing); instead, difficulty scales monotonically with player upgrades via `boldness(w)` (`+7%` incoming damage per upgrade up to `+42%`, [world.ts:L555-L565](file:///d:/prog_src/DreamAction/src/levels/world.ts#L555-L565)) and `attackersOf` slot expansion. Section transitions heal `+40 hp`, `+1 star`, refill `diveBar`, and offer 3 random upgrades ([play.ts:L445-L459](file:///d:/prog_src/DreamAction/src/levels/play.ts#L445-L459)).
- **Boss Phases**: Both `arena/marionette.ts` and `boss.ts` tighten cooldowns (`waits` / `pause`), unlock phase-gated attacks (`from`), and trigger mid-fight stagger/breaks at HP `marks`. Multi-bar bosses (`bars.ts:L61-L89`) clamp excess damage (`foe.health = 1`, `breakBar`), clear active `bolts`/`zones`, refund a spell star if Sight/Blanket has `> 40%` left, and transition to the next form via `Beat.turns` or `FORM.alone = 3s`.

### How `pilot.ts` Works & What It Catches / Misses
- **Design (`pilot.ts:L15-L359`)**: A scripted heuristic bot parameterized by `SKILLS` (`new | fair | good`, varying `aim`, `quick`, `sure`, `looks`, [pilot.ts:L22-L26](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L22-L26)). Every tick `steer()` ([pilot.ts:L111-L236](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L111-L236)):
  1. Picks the nearest LOS-clear foe within `34m` (with a `+6m` distance penalty on bosses so adds are cleared first, [pilot.ts:L122-L126](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L122-L126)), aiming directly at `weakOf(w, foe)` or a breakable `piece` (`targetOf`, [pilot.ts:L88-L96](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L88-L96)) with periodic `p.err` jitter.
  2. Orbits/kites at `wish` distance (`9m` for ranged/boss, `5.5m` for melee, closing to `5m` on bosses every 15s, [pilot.ts:L148-L149](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L148-L149)), escapes `w.zones` via 8-direction sampling ([pilot.ts:L157-L165](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L157-L165)), clamps off ledges (`isGround`, [pilot.ts:L168-L173](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L168-L173)), and walks back `1.6s` if stuck for `4s` ([pilot.ts:L152-L154](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L152-L154)).
  3. Dodges `threat(w, foe)` / `bolts` / `zones` keyed by `p.judged` (`roll < skill.sure`, [pilot.ts:L197-L214](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L197-L214)), switches weapons (`choice`, [pilot.ts:L99-L108](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L99-L108)), casts cards, and delegates level-specific mechanics to `level.pilot(w, orders)` ([pilot.ts:L235](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L235)).
  4. `playThrough` ([pilot.ts:L281-L359](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L281-L359)) allows up to 30 retries, failing on `stuck` if progress `w.s + done*5 + felled*5 + landed` stalls for `patience = 90s` or total time exceeds `most`. `levels.test.ts:L100-L119` enforces win, duration, and retry bounds across all 9 levels.
- **What `pilot.ts` catches**: Broken level progression/gates, unbeatable or massively overtuned encounters/bosses, softlocks where beats fail to close, and weapon/upgrade pacing regressions.
- **What `pilot.ts` CANNOT catch**:
  1. **Unreadable telegraphs & off-screen unfairness**: `pilot` reads exact `w.foes`, `danger()`, `w.bolts`, and `w.zones` directly from simulation state (even behind the camera) and auto-aims at `weakOf`/`piece` coordinates ([pilot.ts:L88-L96, L202-L214](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L88-L96)). Visual/audio clarity defects and blind-side ambushes pass `pilot` undetected.
  2. **Navigation & cheese exploits**: Because `pilot` continuously orbits in open ground (`wish = 5.5/9`) and advances along `level.path`, it rarely baits `wayTo` low-cover traps, elevated-ledge cheese, or `RULES.lost` 9s teleports.
  3. **Custom `level.pilot` masking & Arena gaps**: 19+ files in `src/levels/places/*` inject `level.pilot` overrides, which can hide geometry/AI issues a real player would hit. Additionally, `pilot.ts` does not test `src/arena/` at all.

---

## 6. Top Concrete High-Leverage Improvement Gaps

1. **Angular Slot Allocation & Post-Attack Cadence Buffer (`minds.ts`, `fight.ts`)**
   - **Evidence**: Waiting foes only regulate radial distance `own.ring` with a fixed spawn `foe.side` ([minds.ts:L110-L116](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L110-L116), [play.ts:L275](file:///d:/prog_src/DreamAction/src/levels/play.ts#L275)), and `mayAttack` frees a slot the instant a foe enters `"rest"` ([minds.ts:L27](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L27)).
   - **Fix**: Assign dynamic angular slots around `w.hero` (fanning out waiting foes into flank/rear arcs and flipping `side` on congestion/wall hits) and enforce a brief per-slot or global stagger buffer (`~0.25–0.4s` after `windup` starts or `lunge` ends) so packs surround naturally and attack in readable rhythms instead of dogpiling.

2. **Perception + Last-Known Position (LKP) + Floor-Aware Navigation (`minds.ts`, `ground.ts`, `play.ts`)**
   - **Evidence**: `sees` has no FOV/hearing and falls back immediately to omniscient `w.s` spline following ([minds.ts:L59-L68](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L59-L68)); `wayTo` probes at `0.4m` height with `floors: false` ([minds.ts:L49](file:///d:/prog_src/DreamAction/src/levels/minds.ts#L49)), mismatched against `sees` at `1.2m`; stuck foes silently teleport after `RULES.lost = 9s` ([play.ts:L340-L350](file:///d:/prog_src/DreamAction/src/levels/play.ts#L340-L350)).
   - **Fix**: Add short-lived LKP memory when LOS breaks, match `wayTo` probe height / add floor-continuity checks (`footing`) to whisker probes, and build a lightweight waypoint/portal navgraph over `level.floors` + `level.path` so foes route cleanly around low cover and multi-tier rooms without 9s teleports.

3. **Context-Steering Hazard/Cover Awareness & Ally Line-of-Fire (`minds.ts`, `foes/*`)**
   - **Evidence**: `plainMind` and bosses are blind to `w.zones`, player AoEs (`angel`, `collapse`, `sanctuary`), friendly-fire `rupture` tells, and allies blocking ranged shots.
   - **Fix**: Replace/augment the 3-ray `wayTo` whisker check with a lightweight 8–12 direction **context steering** pass that scores headings negatively for hazards (`w.zones`), ledges, and ally-occluded fire lanes (for `ranged` foes), and positively for flank slots or cover.

4. **Lightweight Squad Coordinator & Cross-Archetype Synergies (`minds.ts`, `play.ts`)**
   - **Evidence**: `mayAttack` allocates slots strictly by `w.foes` iteration order with zero cross-foe awareness; crowd control (`diver` haul, `crone` snare, `doorway` spawns) never triggers coordinated pressure.
   - **Fix**: Add a tiny per-step combat director pass before `moveFoe` that prioritizes ready/in-position attackers, boosts aggression briefly when the hero is snared/pinned, and spaces out `beat.queue` releases in `play.ts:L472-L479` based on active threat pressure rather than raw entity count (`beat.most`).

5. **Honest Armor/Interrupt Feedback & Unified Telegraph Contracts (`blows.ts`, `blank.ts`, `queuer.ts`, `scripts/levels/page.ts`)**
   - **Evidence**: `blank.ts:L133, L153` and `queuer.ts:L106, L122` roll back `stagger`/`flinch` moods inside `think()` after `blows.ts:L117-L125` already applied them, and `scripts/levels/page.ts:L711-L719` plays generic `"boss-creak"`/`"pursuer-slam"` for `kind === "attack"`.
   - **Fix**: Add a `FoeKind.canReel` (or armored response in `blows.ts`) that emits a distinct deflection/armor cue instead of silently reverting mood, and standardize `FoeKind.danger` + named attack audio cues across all bosses and multi-stage foes.

6. **Perception-Gated & Exploit-Seeking Modes in `pilot.ts` + Arena Coverage**
   - **Evidence**: `pilot.ts` reads exact offscreen `w.foes`/`danger()`/`w.zones` and exact `weakOf` coordinates ([pilot.ts:L88-L96, L202-L214](file:///d:/prog_src/DreamAction/src/levels/pilot.ts#L88-L96)), hides AI issues behind `level.pilot` overrides, and never exercises `src/arena/`.
   - **Fix**: Add a frustum/reaction-gated perception toggle and a "corner/cover-camping" stress profile to `pilot.ts` to catch `RULES.lost` teleports, low-cover wedging, and unreadable blind-side attacks, plus a mirrored soak test for `src/arena/fight.ts`.
