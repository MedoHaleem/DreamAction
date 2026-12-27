# Combat encounter design in single-player third- and first-person action games

Evidence labels used below:
- **[Dev]** = a practitioner describing their own shipped game (primary).
- **[Measured]** = playtest or study data with numbers.
- **[Interview]** = developer views collected by a third-party author.
- **[Opinion]** = analysis or advice by an author not describing their own shipped game, or whose role I could not confirm.
- **[Second-hand]** = summary of a talk I could not read or watch in the original.

## 1. How do developers define enemy roles, how many types does a level or encounter carry, and how are new types introduced and combined?

### Takeaway
Roles are defined by what they make the player do (move, switch weapon, change target), not by how they look or how much health they have. Practitioner advice converges on 2-3 types active in a fight, with 4 as a practical ceiling. New types are met alone first, then paired.

### Cited Findings

**Role lists**
- The Level Design Book's roster: Grunt (close melee, easy to pull), Squad (mid/long range, take turns), Leader (survives long, buffs allies), Tank (survives long but slow and large), Swarm (small, fast, low health, high close damage), Sniper (slow, weak, long range, vulnerable alone). [Opinion/reference] — [Level Design Book: Enemy design](https://book.leveldesignbook.com/process/combat/enemy)
- The same page advises filling in a matrix with columns for speed, health, range and damage to find gaps in the roster. It also asks for a silhouette readable at about 10+ metres. — [Level Design Book: Enemy design](https://book.leveldesignbook.com/process/combat/enemy)
- Mike Birkhead's role set, as summarised by Bart Vossen: **Emphasizers** encourage a certain attack but can be beaten normally; **Enforcers** can only be beaten with one mechanic; **Smashers** are easy and usually introduced first; **Challengers** test skill. Enemies are also tiered as fodder, middle rank, elite and boss. [Interview/Opinion] — [Vossen, Enemy design and AI for melee combat](https://gamedeveloper.com/design/enemy-design-and-enemy-ai-for-melee-combat-systems)
- The Last of Us shipped only four Infected types, separated on speed, vision, rarity and combat style. [Dev] — [Botta, Game AI Pro 2 ch. 33](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter33_Infected_AI_in_The_Last_of_Us.pdf)

| Type | Speed | Vision | Rarity | Combat |
|---|---|---|---|---|
| Runner | Fast | Limited | Common | Attacks in groups |
| Stalker | Fast | Limited | Uncommon | Ambushes in dark areas |
| Clicker | Medium | Blind | Uncommon | Melee frenzy, limited melee vulnerability |
| Bloater | Slow | Blind | Rare | Armoured, ranged attack, immune to melee |

- **Low-cost route to new types:** all four Infected share one C++ class and differ only by their set of skills and tuning values in data files. Stalkers were conceived and built only a few months before ship. [Dev] — [Botta, Game AI Pro 2 ch. 33](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter33_Infected_AI_in_The_Last_of_Us.pdf)
- Naughty Dog rejected features it could not communicate. Clicker echolocation was cut because it confused players. [Dev] — [Botta, Game AI Pro 2 ch. 33](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter33_Infected_AI_in_The_Last_of_Us.pdf)
- Halo's stated group-level goals were "obvious strategic goals" and "clear racial roles": Grunts flee easily, Elites seek cover when hurt, Jackals carry shields. [Dev] — [Butcher & Griesemer, The Illusion of Intelligence, GDC 2002](https://www.jmeiners.com/shamans/papers/ai/the_illusion_of_intelligence.pdf)
- DOOM (2016) has 16 AI archetypes. Ranged demons (imp, cacodemon, mancubus) keep their distance, pinkies charge, hell knights lunge. [Opinion, citing the developers' talks] — [Thompson, The AI of DOOM 2016](https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016-)
- Doom Eternal's Hugo Martin: "the guns are the tool and the AI is the problem." Example: Carcass shields cut off glory kills and paths, and so cut off resources. [Dev] — [Game Developer, Doom Eternal resource management](https://www.gamedeveloper.com/design/the-aggressive-resource-management-of-i-doom-eternal-i-)
- Doom Eternal's later additions had narrow jobs. Turrets add ambient pressure. Tentacles add surprise. The Blood Angel exposes its head only briefly while attacking. The Spirit possesses another demon, removing that demon's weak points and stagger. [Dev] — [PCGamesN, Ancient Gods interview](https://www.pcgamesn.com/doom-eternal/ancient-gods-dlc-interview)

**How many types**
- The Level Design Book's palette by number of enemy types. [Opinion/reference] — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)

| Types in the encounter | Use |
|---|---|
| 1 | Tutorial first; later, a rest |
| 2 | The "regular" encounter: two types with an interesting relationship |
| 3 | Complex: hard to deal with three relationships at once |
| 4 | Brawl: keep readable, e.g. two factions fighting each other |
| 5+ | Slaughter: exciting at first, but players focus on a small subset |

- Aztez capped fights at three enemy types. The author found most melee games studied stay at three or fewer, with four the maximum. Designer Ben Ruiz: "We can't have a lot of varied things on the screen at once." [Interview] — [Vossen, Level design for melee combat](https://gamedeveloper.com/design/level-design-for-melee-combat-systems)
- An independent breakdown of Gears of War's "Knock Knock" argues that about 3-4 enemies active at once creates better challenge than sheer numbers. [Opinion, not Epic] — [Peters, Knock Knock](https://www.gamedeveloper.com/design/the-art-of-war-gears-of-war-knock-knock)
- Halo's 2002 technical budget was 20-25 actors and 2-4 vehicles. This is a hardware cap, not a design target. [Dev] — [Butcher & Griesemer](https://www.jmeiners.com/shamans/papers/ai/the_illusion_of_intelligence.pdf)

**Introducing and combining**
- Focus on a type in isolation first. The same single-type fight later works as a rest. — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)
- Naughty Dog tracked in a spreadsheet which mechanics, weapons and AI classes appear in each level of Uncharted 2. [Dev, Benson Russell] — [Uncharted 2 encounters](https://gamedeveloper.com/design/designing-combat-encounters-in-i-uncharted-2-i-)
- Doom Eternal spreads new content to manage challenge: "The content goes down, so the challenge has to go up." New content is followed by chances to test it. [Dev, Martin] — [Shacknews, The Making of Doom Eternal](https://shacknews.com/article/116635/hell-razer-the-making-of-doom-eternal?page=8)
- **Hard elite + calm fodder:** a double-Marauder fight mixed with Gargoyles and Imps tested as too much. Martin: "If I'm going to deal with two Marauders, I need the fodders to be relatively chill." The fix was plain zombies. [Dev] — [PCGamesN](https://www.pcgamesn.com/doom-eternal/ancient-gods-dlc-interview)
- Pair types whose strengths cover each other's weaknesses. A shotgunner who closes distance after machine-gunners forces a new plan; pistol plus machine gun does not. [Opinion] — [Hoffstetter, Pacing and sequencing combat](https://www.gamedeveloper.com/design/the-art-and-science-of-pacing-and-sequencing-combat-encounters)
- A fan case study notes that God of War (2018) first presents Draugr in an open circular arena, giving room to learn them. [Opinion] — reported in search results from [80.lv case study](https://80.lv/articles/level-design-case-study-recreating-level-from-god-of-war/); I did not read the full page

### Inferences
- A useful test for a new type: "what does the player do differently when this is present?" If the answer is only "shoot longer", it is not a new type.
- A cheap schedule for each new type in an existing level: alone in a safe space -> paired with one known type -> in a mixed fight -> later alone again as a rest beat.
- One or two new types per level, combined with known ones, gives more variety than many new types at once. With N known types there are N new pairings per added type. This is arithmetic plus judgement, not a sourced rule.
- Data-driven variants of an existing enemy (different skills and tuning) suit a small team, as in The Last of Us.

### Gaps
- No source gives a recommended number of enemy types *per level*. The sourced numbers are per encounter.
- No measured data comparing player enjoyment at 2, 3, 4 or more types.
- I found no developer source for how Resident Evil 4 introduces and combines enemies.

## 2. How are encounters composed and staged?

### Takeaway
Encounters are paced like a short story, and the number of enemies *attacking* is controlled separately from the number *present*. Token, slot or role systems do this in every well-documented game I found. They are also the cleanest difficulty lever.

### Cited Findings

**Limiting simultaneous attackers**
- **Kingdoms of Amalur ("Belgian AI"), full numbers for the worked example.** [Dev] — [Dawe, Game AI Pro ch. 28](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter28_Beyond_the_Kung-Fu_Circle_A_Flexible_System_for_Managing_NPC_Attacks.pdf)
  - The player carries a grid of **8 slots** with two budgets: grid capacity (who may stand close) and attack capacity (which attacks may run).
  - Example: grid capacity 12, soldier weight 4, troll weight 8. One soldier plus one troll fills it, and a second soldier waits outside.
  - Example: attack capacity 10. Troll charge costs 6 or club 4; soldier lunge costs 5 or swing 3. After the troll's charge, the soldier can only afford the swing.
  - Enemies without permission must leave the outer circle fast, so the player can see who is a threat. Waiting enemies stand facing free slots, which produces flanking for free.
  - A slot is released right after an attack, so attackers rotate. Attackers lock their slot during an attack.
  - Cooldowns per individual, per type and global stop many enemies using the same attack together, notably area attacks at high difficulty.
- **The Last of Us: Combat Coordinator.** Roles are Flanker, Approacher, Investigator, StayUpAndAimer and OpportunisticShooter, each requested and held by one NPC. "It was only necessary for one NPC to be shooting the player at any given time"; the others take cover or flank. [Dev] — [McIntosh, Game AI Pro 2 ch. 34](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf)
- The same coordinator ensures there is *always* one shooter when a shot is possible. In earlier tests enemies were slow to start firing, so a rushing player was barely touched. [Dev, playtest] — [McIntosh](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf)
- **DOOM (2016):** each attack type has a limited token pool, demons can take tokens from one another when better placed, and each difficulty has its own token counts per attack type. No counts published. — [Thompson](https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016-)
- **God of War (2018):** only two enemies may be aggressive at once. Choice weighs potential aggression, designer priority, whether the player is targeting the enemy, and position relative to Kratos. An interrupted attacker keeps its token briefly, so interrupting buys real time. Attackers stand in a crescent in front of the player; the rest circle wider. [Second-hand: AI-generated summary of Mihir Sheth's GDC 2019 talk; verify before quoting] — [VideoHighlight summary](https://videohighlight.com/v/hE5tWF-Ou2k); talk listing: [GDC Vault](https://gdcvault.com/play/1026423/Evolving-Combat-in-God-of)
- Across the melee games studied, enemies attack about every **2-3 seconds** on average and not simultaneously. Most use a near group that attacks and a far group that waits, with membership constantly changing. Aztez bars two enemies from using the same attack category at once. [Interview] — [Vossen](https://gamedeveloper.com/design/enemy-design-and-enemy-ai-for-melee-combat-systems)

**Staging and waves**
- Plan a beginning, middle and end: what enemies know before the fight, how many waves or stages, and how the player knows it is over. — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)
- Halo designers gave each group an aggressive territory, retreat conditions (casualties, player position) and a defensive fallback. The talk notes say about **80%** of encounters needed nothing more complex. [Dev; notes from the talk] — [GDC 2002 Halo AI notes, p. 18](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=18)
- Most Halo encounters had an easy way and a hard way, such as a hidden ramp or a grenade opportunity. [Dev; notes] — [GDC 2002 notes, p. 17](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=17)
- Wave shapes: *triangle* (count rises, type constant, most common) and *diamond* (count rises, then falls while enemy strength rises). Allow a mid-fight breather, then a climax. [Opinion] — [Hoffstetter](https://www.gamedeveloper.com/design/the-art-and-science-of-pacing-and-sequencing-combat-encounters)
- Left 4 Dead's pacing numbers (co-op, so a reference point only): hold full threat **3-5 s** after intensity peaks, then relax **30-45 s**; mobs every **90-180 s** on Normal. [Dev] — [Booth, The AI Systems of Left 4 Dead](https://cdn.akamai.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)
- The Last of Us' combat cycle (seen -> surrounded -> searched for) first ran nearly **2 minutes** and felt unresponsive. It was cut to about **30 s**. [Dev, focus tests] — [McIntosh](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf)

**Spawn placement and telegraphing**
- One spawn point in view is easier; several on opposite sides are harder; behind the player is hardest and should be rare. [Dev designer, Pete Ellis] — [80.lv, Layout and difficulty](https://80.lv/articles/how-an-environment-layout-affects-difficulty)
- Leave gaps between spawns so each arrival can be digested. Too fast overwhelms, too slow bores. Far arrivals feel weak; close ones leave no time to plan. [Opinion] — [Hoffstetter](https://www.gamedeveloper.com/design/the-art-and-science-of-pacing-and-sequencing-combat-encounters)
- Knock Knock's pattern: enemies spawn out of sight and come through doorways. A new threat bursts from a locked door with animation, an ally callout and a point-of-interest marker, and that door becomes the flank route. An Emergence Hole keeps producing drones up to a limit until destroyed. The finale has six drones in two layers, three in front, with the rest moving up as those die. [Opinion analysis] — [Peters](https://www.gamedeveloper.com/design/the-art-of-war-gears-of-war-knock-knock)
- Left 4 Dead places types by weakness: slow Boomers spawn *ahead* because they cannot chase; Smokers try to spawn *above*. [Dev] — [Booth](https://cdn.akamai.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)

**Push-forward combat and combat puzzles**
- DOOM (2016): the player is invincible during a glory kill, no AI may start a new attack until it ends, and glory kills drop health. Demons stand in "exposed" positions with maximum visibility rather than hiding. — [Thompson](https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016-)
- DOOM (2016) demons lose accuracy as the player moves faster, and deliberately miss at top speed. Movement is therefore a defence. — [Thompson](https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016-)
- Doom Eternal ties each resource to an aggressive act: chainsaw = ammo, glory kill = health, flame belch = armour. Marty Stratton: "As long as there are demons on the battlefield, you've got the resources you need." Hiding is punished, because the AI moves in. [Dev] — [Game Developer](https://www.gamedeveloper.com/design/the-aggressive-resource-management-of-i-doom-eternal-i-)
- Martin's test for a combat puzzle: "If the AI and weapons are balanced, and there is a right way to play it, there is a path to success." [Dev] — [Shacknews](https://shacknews.com/article/116635/hell-razer-the-making-of-doom-eternal?page=8)
- Halo's version: AI accuracy rises the longer the player stays out of cover, Grunts flee when their Elite dies (target priority), and the shield lets the game punish a bad tactic without killing. [Dev; notes] — [GDC 2002 notes, p. 17](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=17)

### Inferences
- For a small team, the best value is one shared "attack director" with weights per enemy and per attack. New enemy types then plug in without rebalancing every fight.
- Reasonable starting points to playtest, drawn from the cases above and not sourced as rules: 1-2 simultaneous melee attackers on normal, plus one ranged attacker; an attack on the player every 2-3 s; reinforcement entrances visible or audible before the enemy can hurt the player.
- Target priority comes from a unit that changes others (leader, summoner, shielder). Killing it should visibly change the fight.

### Gaps
- No published token counts for DOOM (2016) or Doom Eternal. The God of War "two" is second-hand.
- No developer source found for Bayonetta's or Resident Evil 4's attacker limits.
- Uncharted 4's authored-versus-systemic talk is free on GDC Vault, but I only read the speaker's [summary post](https://gangles.ca/2019/04/15/combat-design-uncharted-4/). It says designers mark "hard points" and systemic logic decides who uses them.

## 3. What makes a combat arena good?

### Takeaway
A good arena gives a safe first step inside, more than one route, broken sight lines and height used on purpose. Layout changes difficulty in fine steps without touching enemy stats. Published dimensions are almost non-existent.

### Cited Findings

**Getting the player in**
- **The door problem:** players retreat to the doorway and shoot from there, because the hall is safer than the arena and nothing pulls them in. A wider door does not fix it. [Opinion, level designer Andrew Yoder] — [The door problem](https://gamedeveloper.com/design/the-door-problem-of-combat-design)
- Yoder's five fixes: (1) a foothold of full cover just inside; (2) a strong reward in the centre; (3) walls that hide information, so retreat means losing track of enemies; (4) leashing enemies to zones or heights so the player must go to them; (5) one-way entries such as drops or closing doors. — [The door problem](https://gamedeveloper.com/design/the-door-problem-of-combat-design)
- Three ways to open a fight: enemies visible and unaware, with reinforcements round a corner; an empty room that triggers past the midpoint; or a view from above, then a one-way drop. Keep ambushes easy, because repeated deaths to something the player cannot control "may feel grating or unfair". — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)

**Size and shape**
- Doom Eternal resized its spaces for a faster player. Martin: "Too big, you actually feel slow. Too small, you're frustrated." [Dev] — [Game Developer Q&A](https://gamedeveloper.com/design/q-a-evolving-the-combat-design-of-id-software-s-i-doom-eternal-i-)
- DOOM (2016) arenas are medium to large, asymmetrical and strongly vertical. — [Thompson](https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016-)
- Games with more mobile players tend to have larger arenas. No dimensions given. [Interview] — [Vossen, Level design for melee combat](https://gamedeveloper.com/design/level-design-for-melee-combat-systems)
- Asymmetry helps the player tell one end from the other. A landmark, a front, a killing zone and a flank route organise Knock Knock's "combat bowl". [Opinion] — [Peters](https://www.gamedeveloper.com/design/the-art-of-war-gears-of-war-knock-knock)

**Loops, killing zone and exits**
- Halo's rules were interconnected space plus a "killing zone", an open area between two well-covered positions. Interconnection lets the AI flank and look smart; a corridor leaves it nothing clever to do. [Dev; notes] — [GDC 2002 notes, p. 18](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=18)
- Let enemies use the same routes as the player, widen corridors, and use vertical space. [Dev, Russell] — [Uncharted 2 encounters](https://gamedeveloper.com/design/designing-combat-encounters-in-i-uncharted-2-i-)

**Cover, height and sight lines (Pete Ellis, Killzone Mercenary)** — [80.lv](https://80.lv/articles/how-an-environment-layout-affects-difficulty)

| Easier for the player | Harder for the player |
|---|---|
| Low cover for enemies (heads stay visible) | High cover (enemies vanish until they fire) |
| Player above enemies | Enemies above, especially off screen |
| One narrow avenue of fire | Avenues far apart |
| Player has the side route | Enemies have the side route |
| Gap too wide for enemies to cross | Enemies free to move from cover to cover |
| One spawn point, in view | Several spawns, opposite sides |

- Ellis calls enemy types the "macro" lever and layout the "micro" lever for difficulty. [Dev] — [80.lv](https://80.lv/articles/how-an-environment-layout-affects-difficulty)

**Melee and third-person specifics** [Interview] — [Vossen](https://gamedeveloper.com/design/level-design-for-melee-combat-systems)
- Rooms should give each enemy "space... to do its best thing" (Rahni Tucker, DmC). God of War used separated spaces for projectile enemies; Dead Island 2 added raised areas for ranged ones.
- Waist-high obstacles in melee frustrate: "you bump into a waist-height wall, it's really frustrating" (Tucker).
- Third-person cameras need a plan for walls, and objects that block the view should be avoided.

### Inferences
- For levels being made three times larger, scale the *number of linked spaces and routes*, not each room by three. Room size should follow player speed and enemy attack range.
- Each new ranged or heavy enemy needs a place built for it: a perch, a lane or an open charging run. Adding types to old rooms unchanged will underuse them.
- Check every arena for a foothold, at least two routes, a landmark, a place to break line of sight, and a visible exit.

### Gaps
- No practitioner source with arena dimensions in metres. Derive them from the game's own metrics (dash distance, weapon range, enemy speed) and playtest.
- Little sourced material on hazards as an arena element, beyond examples of set pieces such as flooding that add intensity without extra enemies ([Hoffstetter](https://www.gamedeveloper.com/design/the-art-and-science-of-pacing-and-sequencing-combat-encounters)).
- The most relevant talk, "Creating Conflict: Combat Design for AAA Action Games" (GDC Europe 2016), is members-only at [GDC Vault](https://gdcvault.com/play/1023791/Creating-Conflict-Combat-Design-for). Ellis's 80.lv article covers his part.

## 4. Which ways of raising difficulty are fair, which are unfair or dull, and what numbers exist?

### Takeaway
Practitioners favour raising the number of simultaneous attackers, aggression, accuracy, resource pressure and layout demands, while keeping hits-to-kill capped and tells clear. Health is not always bad: Halo's playtests show enemies that die too fast read as stupid. Hard timing numbers are few.

### Cited Findings

**Seen as fair**
- **Raise attacker budgets, not stats.** Amalur scaled grid and attack capacity by difficulty and left individual weights alone, so more enemies surrounded the player and used stronger attacks. [Dev] — [Dawe](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter28_Beyond_the_Kung-Fu_Circle_A_Flexible_System_for_Managing_NPC_Attacks.pdf)
- DOOM (2016) changes token counts and makes demons compensate more for player movement. — [Thompson](https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016-)
- **Raise reactivity.** The Last of Us could not add enemies for memory reasons, so it tuned when each type responds. Clickers on low settings turn and bark; on high settings they often chase at once. [Dev] — [Botta](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter33_Infected_AI_in_The_Last_of_Us.pdf)
- **Raise lethality both ways.** Ghost of Tsushima's Easy to Lethal modes do not raise enemy health. Lethal tightens timing, strengthens enemy attacks and also raises player damage. [Dev] — [PlayStation Blog, The lethality contract](https://blog.playstation.com/?p=344024)
- Other Ghost of Tsushima levers: attack speed, group aggression, combo length, stagger time, defensiveness. [Dev] — [PlayStation Blog](https://blog.playstation.com/?p=344024)
- The Last of Us made single enemies frightening by giving every shot a full-body hit reaction. Loss of control affected players more than the damage. [Dev] — [McIntosh](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf)
- Scarcer ammo (Resident Evil), rule changes per mode (Ikaruga) and custom tuning per mission (Halo 3). Halo 3's Francois Boucher-Genesse: "It's not like we just cranked every enemy's health by 200%." [Opinion article with one developer quote, 2008] — [Boutros, Difficulty is Difficult](https://www.gamedeveloper.com/design/difficulty-is-difficult-designing-for-hard-modes-in-games)

**Seen as unfair or dull**
- **Sponges.** Early Ghost of Tsushima tests brought "sword sponge" complaints; one player said it felt like hitting enemies "with a foam bat". The fix was a hard maximum on **hits to kill** for every enemy, even with upgrades. Relabelling health as armour did not help. Duel tests: high health dragged, low health felt too short. [Dev, playtest] — [PlayStation Blog](https://blog.playstation.com/?p=344024)
- High enemy health "broke immersion" for human enemies in The Last of Us. [Dev] — [McIntosh](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf)
- **Counter-evidence: too little health is also bad.** Halo's playtests with new players (groups of 25-35, one hour, then a survey). [Measured, Dev] — [slides](https://www.jmeiners.com/shamans/papers/ai/the_illusion_of_intelligence.pdf), [notes p. 16](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=16), [notes p. 19](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=19)

| Halo playtest | Too hard | About right | Too easy | "Very intelligent" | "Somewhat" | "Not intelligent" |
|---|---|---|---|---|---|---|
| Weak enemies | 12% | 52% | 36% | 8% | 72% | 20% |
| Tougher enemies (more health *and* damage) | 7% | 92% | 0% | 43% | 57% | 0% |

- **Off-screen hits.** Alex Sulman (God of War series): "enemies almost never attack you off screen." Dead Island 2 instead reduces damage from outside the field of view. [Interview] — [Vossen](https://gamedeveloper.com/design/enemy-design-and-enemy-ai-for-melee-combat-systems)
- God of War (2018) showed off-screen threats with arrows, red for incoming attacks and white for idle enemies, after testers felt anxious when enemies left view. [Second-hand] — [VideoHighlight summary](https://videohighlight.com/v/hE5tWF-Ou2k)
- Hellblade puts enemies behind the player on a timer so they cannot strike too soon, plus a ticket system for attacks. BioShock's splicers always miss their first shot. [Reported from Jennifer Scheurle's GDC 2018 talk] — [Game Developer, Hidden mechanics](https://gamedeveloper.com/design/appreciating-the-magic-and-power-of-hidden-game-mechanics)
- **Inconsistent difficulty.** When it swung, Halo players blamed easy parts on poor AI and hard parts on "evil level designers". [Dev; notes] — [GDC 2002 notes, p. 17](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=17)
- **An obvious artificial pause.** Halo's early delay between seeing and recognising the player read as a bug and was removed. Reaction windows should look like behaviour (a shout, a wind-up), not a freeze. [Dev; notes; the last sentence is my reading] — [GDC 2002 notes, p. 19](https://www.halo.bungie.org/misc/gdc.2002.haloai/talk.html?page=19)
- **Frustrating elites.** Vice called Doom Eternal's Marauder its "greatest failing", while Martin defends it as steering players to "the fun zone". Expert opinion is split on enemies that force one answer. — [PC Gamer](https://www.pcgamer.com/doom-eternals-director-says-the-marauder-is-good-actually/)

**Published timing numbers**

| What | Value | Type | Source |
|---|---|---|---|
| Reaction, one choice | ~325 ms (high-skill) to ~350 ms (low-skill) | Measured, web test, 150+ people | [Jiang, Kundu & Claypool 2020](https://web.cs.wpi.edu/~claypool/papers/reaction-time/paper.pdf) |
| Two choices / three choices | about +50% / about double | Measured, 66 people | [Jiang et al.](https://web.cs.wpi.edu/~claypool/papers/reaction-time/paper.pdf) |
| Minimum signal + attack, Dark Souls 3 | 340 ms, longer for unfamiliar moves; some attacks are shorter | Opinion, one author's frame analysis | [Anatomy of an Enemy Attack](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3) |
| Punish window after an attack | at least 170 ms | Opinion | [Same](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3) |
| Roll invincibility (medium roll), Dark Souls 3 | 433 ms | Author's analysis | [Same](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3) |
| Player decision time in Bayonetta's wind-ups | "about a second" | Dev (animator Eijiro) | [PlatinumGames blog](https://www.platinumgames.com/official-blog/article/1349) |
| Valkyrie big-attack anticipation, God of War | ~2-3 s | Dev (Jason de Heras), quoted | [Level Design Book](https://book.leveldesignbook.com/process/combat/encounter) |
| Time to be noticed, The Last of Us | ~1-2 s typical; much shorter in combat, much longer in stealth | Dev | [McIntosh](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf) |
| Gap between enemy attacks, melee games | ~2-3 s | Interview survey | [Vossen](https://gamedeveloper.com/design/enemy-design-and-enemy-ai-for-melee-combat-systems) |

- Tells that are too long remove danger; too short and average players cannot cope. — [Engadget on Eijiro's post](https://www.engadget.com/2009-05-19-bayonetta-and-the-importance-of-enemy-animation.html)
- Doom Eternal roughly halved fireball wind-ups to match a faster player, while keeping a clear tell. [Dev] — [Game Developer Q&A](https://gamedeveloper.com/design/q-a-evolving-the-combat-design-of-id-software-s-i-doom-eternal-i-)

**Checkpoints and retry**
- Sections of about 5-10 minutes (Call of Duty 2) praised; *Black*'s replays of about 20 minutes criticised. Save on both sides of cutscenes. [Opinion, 2008] — [Boutros](https://www.gamedeveloper.com/design/difficulty-is-difficult-designing-for-hard-modes-in-games)
- A 72-person study of a small 2D platformer found more deaths went with lower mastery, autonomy, curiosity and sense of fitting difficulty (weak correlations, about -0.25 to -0.37). [Measured] — [Cuerdo 2022](https://escholarship.org/uc/item/58z477g6)
- In that study checkpoints did *not* score better: autonomy and curiosity were lower than with a full restart, and mastery, immersion and challenge did not differ. The checkpoint group also died most. Small sample and another genre, so weak evidence for shooters. [Measured] — [Cuerdo 2022](https://escholarship.org/uc/item/58z477g6)

### Inferences
- **Suggested telegraph bands to playtest.** These are my synthesis, not published standards. The choice figures derive from the reaction data above and include browser and hardware delay.
  - Familiar light attack, one obvious answer: 400-600 ms.
  - Attack needing a choice between answers, or a new enemy's attack: 700-1000 ms.
  - Heavy, area or near-lethal attack: 1-2 s; boss set piece 2-3 s.
- In a mixed fight every extra attack type on screen adds a choice, so telegraphs should lengthen, or attackers be limited, as variety rises.
- **Suggested order for making the game harder:** (1) better combinations; (2) more simultaneous attackers and shorter gaps; (3) more demanding layout and spawn directions; (4) quicker reactions and better accuracy; (5) tighter resources; (6) enemy damage; (7) health last, under a fixed hits-to-kill cap per tier.
- The Halo and Ghost of Tsushima evidence agree once framed this way: an enemy must live long enough to show its behaviour once or twice, and no longer. Note that Halo changed health and damage together, so the effect cannot be put down to health alone.
- If difficulty rises, keep retries short and place a checkpoint before each large arena.

### Gaps
- No published standard for telegraph length, and no controlled study of telegraph length against perceived fairness.
- No reliable single-player time-to-kill figures from developers. Ghost of Tsushima confirms a hits-to-kill cap exists but not its value.
- No measured data on ideal retry time in seconds. Praise for instant restarts (Celeste, Super Meat Boy, Hotline Miami) was commentary only.
- No study separating enemy health, count and AI as causes of perceived unfairness.
- Several sources are old (2002-2019). I found no newer primary source that contradicts them, but I did not search 2024-2026 talks exhaustively.
- I read many web pages through an extraction tool, so short quotes should be checked against the page before being reprinted. The Game AI Pro chapters, the Halo slides, the Left 4 Dead slides, the reaction-time paper and the platformer thesis were read as extracted text.
