# Pacing and structure of longer action-game levels (10 to 20 minutes, start to boss)

**Evidence labels.**
- **[practitioner]**: a named developer describing their own work.
- **[shipped value]**: a number a developer says is in a shipped game.
- **[analysis]**: someone outside the team analysing a game.
- **[opinion]**: advice without data.
- **[press]**: a journalist's report.
- **[snippet]**: I saw only a search extract, not the full page.

**How sources were read.** The three Valve slide decks were read directly as extracted text. Other pages were read through a summarising fetch tool, so check exact wording before quoting.

**Overall evidence quality.** Almost everything in this field is craft opinion. The only hard numbers found from a shipped game are Valve's Left 4 Dead values. I found no controlled study showing that one level structure beats another.

## 1. Which structures do developers use, and how are they applied?

### Takeaway
Developers combine two layers. One idea per level is taught, developed, twisted and concluded (Nintendo, Portal), and it sits on a sawtooth of rising peaks separated by lulls (Lopez, Valve, Uncharted 2). A longer level gains more *stages of its idea* and more *kinds of beat*, not more copies of the same fight.

### Cited Findings

**Nintendo's four steps (kishotenketsu)**
- [practitioner] Koichi Hayashida (Super Mario 3D Land director) says a level needs a core concept that is clear at the start and carried all the way through. The steps are: (1) learn the mechanic, (2) use it in a harder scenario, (3) meet something that makes you rethink it, (4) show your mastery. He links this to four-panel comics and kishotenketsu, and credits Miyamoto with bringing the idea to Nintendo. — [Game Developer, 2012](https://www.gamedeveloper.com/design/the-secret-to-i-mario-i-level-design)
- [analysis] Worked example, *Super Mario 3D World*, "Cakewalk Flip" (Mark Brown's reading): flipping platforms appear where a fall is harmless; the safety floor goes; a longer climb is built only of them; then a shockwave must be dodged while using them. — [Kotaku, 2015](https://kotaku.com/what-made-super-mario-3d-world-so-great-1691916400)
- [press] In 3D World the whole cycle takes about five minutes, then the mechanic is dropped for a new one. — [Engadget, 2015](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/)

**Teach, test, twist (Portal)**
- [analysis] The Level Design Book describes the cycle as: teach an activity, test it with prompting, twist it with less prompting. Its *Portal* example is flinging: chamber 10 teaches and tests, 12 uses taller flings, 15 a double fling, 18 an infinite fling. The twists are **spaced out**, not placed right after the test. — [The Level Design Book](https://book.leveldesignbook.com/process/preproduction/pacing)
- [analysis] Portal used a "pile of beats" workflow: prototype many isolated puzzles or fights, playtest, then arrange the best. — [The Level Design Book](https://book.leveldesignbook.com/process/preproduction/pacing)

**Beat charts and intensity curves**
- [analysis] A beat is a small self-contained chunk (area, event or activity). Valve's graphs put minutes on X and judged intensity on Y. Valve's beat types for *Half-Life 2: Episode Two* and *Left 4 Dead* are **Explore, Combat, Choreo (scripted scene), Puzzle**, with puzzles used to space out combat. The book's worked graph is Episode Two's White Forest Inn. — [The Level Design Book](https://book.leveldesignbook.com/process/preproduction/pacing)
- [opinion, from a former EA and THQ design director] Mike Lopez's recipe — [Game Developer, 2008](https://www.gamedeveloper.com/design/gameplay-fundamentals-revisited-part-2-building-a-pacing-structure):
  - Bracket every key action event with lulls: trough, peak, trough.
  - Give each level three ascending peaks, with the climax highest.
  - Aim for **5 to 6 action events per level**. If a location cannot supply at least 3, do not build there.
  - Start with 2 to 3 main events in level 1 and rise to 5 to 6 in the last level.
  - Keep intervals between peaks equal or shrinking.
  - Plot on a 1 to 10 scale with 30-second gridlines. Treat jumps of more than 20% off the trend as suspect.
  - Brainstorm 2 to 3 times more locations than needed, and 5 to 7 generic events that can be reused across levels.
- [practitioner] Worked example, *Killzone: Mercenary* level 1, by Pete Ellis — [World of Level Design, 2015](https://worldofleveldesign.com/categories/wold-members-tutorials/peteellis/level-design-pacing-gameplay-beats-part2.php):
  1. Basic troopers, little cover, no flanks.
  2. Same enemy, larger arena, flanking routes.
  3. New enemy type (shotgunner), on a different floor.
  4. Turret plus two enemy types: a deliberate spike.
  5. **Easier on purpose**: the player gets to use the turret.
  6. Waves, then a tank as end boss.

  The level had only two trooper types. Variety came from placement, cover and flanks, not enemy count.
- [analysis] *Uncharted 2* opens on action, has three escalating peaks, places one low-intensity chapter after its longest intense stretch, and does not peak at the very end. In chapter 6 a helicopter changes how the space is used, there are no puzzles near the peak, and a long quiet staircase comes before the boss. — [Game Developer blog, 2019](https://gamedeveloper.com/design/charting-through-pacing-of-uncharted-2-part-1---pacing-principles)
- [practitioner] Benson Russell (Naughty Dog) starts each encounter from the story beat: what the characters want, where they are, the tone. The team tracks mechanics, weapons and enemy classes introduced across the game in a spreadsheet. First passes are simple; complex scripting comes only after the direction is confirmed. — [Game Developer](https://gamedeveloper.com/design/designing-combat-encounters-in-i-uncharted-2-i-)

**Valve's AI Director (Left 4 Dead)**
- [shipped value] The pacing cycle — [Booth, Valve slides, 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf):
  - *Build Up*: full threats until estimated player intensity crosses a threshold.
  - *Sustain Peak*: full threats for **3 to 5 seconds** more.
  - *Peak Fade*: minimal threats until intensity decays, so the current fight can finish.
  - *Relax*: minimal threats for **30 to 45 seconds**, or until the team has travelled far enough.
- [shipped value] Intensity rises with damage taken, being incapacitated or pulled off a ledge, and enemies dying nearby. It decays over time, but **not while enemies are engaging the player**. — [same slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)
- [shipped value] Mobs of 20 to 30 arrive at random intervals of **90 to 180 seconds** on Normal, and 75% come from behind. — [same slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)
- [practitioner] The Director changes the *frequency* of threats, not their difficulty. Bosses are exempt, because removing them hurts pacing and they exist to change it. Tank, Witch and Nothing are shuffled along the route with no immediate repeats. Booth calls the intensity estimate crude but good enough. — [same slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)

**Set pieces**
- [opinion] A set piece is an elaborate beat with a unique concept. It is usually expensive, unskippable and heavily scripted. Plan at least one per project, scoped to what can be finished. — [The Level Design Book](https://book.leveldesignbook.com/process/preproduction/pacing)
- [practitioner] For *Control Resonant*, lead level designer Anne-Marie Grönroos says the team chose several subdued, emotional set pieces, not only bombastic ones. One long sequence polarised playtesters; they kept it but added fast travel and skippable parts. — [Game Informer, Oct 2026](https://gameinformer.com/interview/2026/10/21/remedy-explains-control-resonants-most-memorable-unexpected-sequence-and-its)

**Production method**
- [practitioner] On *Half-Life 2*, Valve built about 15 minutes of rough gameplay, playtested it, used the result to set the next week's work, and repeated. Increments were 1 to 2 weeks. — [Valve GDC 2006 slides](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)
- [practitioner] Valve says pacing, difficulty curve and variety cannot be judged until everything is playable. At that stage, cut the worst problems, and add density only from existing elements. It also encouraged reusing existing elements in new ways. — [same slides](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)

### Inferences
- **Conflict to resolve.** Lopez puts the highest peak last. The Level Design Book warns against maximum-intensity finales, and Uncharted 2 avoids ending on its peak. These fit together if the boss is the level's peak and a short release follows it.
- **Do not stretch one four-step cycle over 15 minutes.** Nintendo's cycle is reported at about 5 minutes. A level three times longer fits about three linked cycles on one theme, with each cycle's twist seeding the next.
- **A fixed-layout game can borrow the Director cheaply.** Gate the next wave on "no enemy engaged, and 30 to 45 seconds passed or the player moved on". This is an adaptation from a 4-player shooter; tune it by playtest.

**Suggested skeleton for a 15-minute level.** This is my synthesis. The times are planning guesses, not sourced figures.

| Time | Beat | Purpose | Intensity (0-10) |
|---|---|---|---|
| 0:00-1:00 | Arrival, vista, first sign of the boss | Goal and mood | 1 |
| 1:00-2:30 | Teach the level idea safely, one weak enemy type | Introduce | 3 |
| 2:30-4:00 | Fight 1, same idea, more room | Develop | 5 |
| 4:00-5:00 | Quiet: story object, supplies, optional secret | Rest | 2 |
| 5:00-6:30 | Fight 2, new enemy type | Develop | 6 |
| 6:30-7:30 | Light puzzle or traversal using the idea | Change activity | 3 |
| 7:30-9:00 | **Mid-boss or set piece; the space changes** | Twist | 8 |
| 9:00-10:00 | Safe room, checkpoint, earlier room seen altered | Rest and dread | 2 |
| 10:00-11:30 | Fight 3, deliberately easier, player feels strong | Release | 5 |
| 11:30-13:00 | Fight 4, mixed enemies plus the twisted idea | Second peak | 8 |
| 13:00-13:45 | Long quiet approach, supplies, checkpoint | Dread | 2 |
| 13:45-17:00 | Boss that tests the level idea | Conclude | 9-10 |
| Last 30 s | Aftermath | Release | 1 |

### Gaps
- Primary slides or video of Naughty Dog's GDC 2010 *Uncharted 2* talk were not found; only later analyses.
- The White Forest Inn graph itself was not readable.
- Mark Brown's video was not viewed; Cakewalk Flip comes from a press summary.

## 2. How are intense and quiet stretches alternated, and what fills the quiet?

### Takeaway
Alternation is near-universal advice: constant fighting tires players and long inactivity bores them. Quiet stretches should be a *different activity* that also sets up the next fight. Published durations are scarce: the best are 30 to 45 seconds of relief and 90 to 180 seconds between mobs in Left 4 Dead.

### Cited Findings

**Why alternate**
- [practitioner] Booth's stated observations, from Counter-Strike: constant, unchanging combat is fatiguing; long inactivity is boring; unpredictable peaks and valleys are compelling. — [Valve slides, 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)
- [practitioner] Ellis: lulls matter as much as spikes, and rest makes later action feel intense again. Vary difficulty with new enemy types, longer lulls or deliberately easier fights, not only with more enemies. — [World of Level Design](https://worldofleveldesign.com/categories/wold-members-tutorials/peteellis/level-design-pacing-gameplay-beats-part2.php)
- [practitioner, via press] Koshi Nakanishi (*Resident Evil Requiem* director) says holding maximum horror tension throughout is exhausting, so a game needs a dynamic curve with release or catharsis. — [GamingBolt, Aug 2025, citing GamesRadar](https://gamingbolt.com/?p=626954)

**What goes in the quiet**
- [opinion] Lopez's lull list: navigation, a tunnel exit or darkness reveal, a scenic reveal, a low-risk puzzle, item searches. Dialogue-heavy plot beats count as low intensity. — [Game Developer, 2008](https://www.gamedeveloper.com/design/gameplay-fundamentals-revisited-part-2-building-a-pacing-structure)
- [practitioner] In the L4D slides, quiet is filled with **anticipation**: event X signals event Y after a short delay. Examples are the Witch's distant sobbing, the Tank's music and footsteps, and enemies breaking through a door. — [Valve slides, 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)
- [practitioner, snippet] *Half-Life 2* writer Marc Laidlaw says the first combat was held back until the player had seen the enemy's brutality. — [Game Developer](https://gamedeveloper.com/production/-i-half-life-2-i-devs-explore-when-developers-should-ignore-playtester-feedback)
- [practitioner, snippet] The *Resident Evil Village* team wanted players to take in the surroundings when not running for their lives. — [Inverse](https://inverse.com/gaming/resident-evil-village-game-director-interview-lady-dimitrescu)

**Figures**

| Figure | Kind | Source |
|---|---|---|
| Relief 30-45 s; peak held 3-5 s | Shipped value | [Valve](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) |
| Mob every 90-180 s | Shipped value | [Valve](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) |
| *Call of Duty 4*, "All Ghillied Up": 15 segments start between 0:18 and 8:55 | Timed from video by an outside analyst; intensity ratings are judgement | [Game Developer, 2009](https://www.gamedeveloper.com/design/examining-game-pace-how-single-player-levels-tick) |
| One Mario idea in about 5 min | Press estimate | [Engadget](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/) |
| *Half-Life* tram opening about 6 min | Analyst's figure | [Level Design Book](https://book.leveldesignbook.com/process/preproduction/pacing) |
| Intense boss fights can feel like a slog past 10 min | Opinion | [Level Design Book](https://book.leveldesignbook.com/process/preproduction/pacing) |

- [practitioner, via press] Too much quiet also fails. *Half-Life: Alyx* originally took one to two hours to reach the first gun; fidgeting playtesters led Valve to shorten it. — [PC Gamer](https://pcgamer.com/how-fidgeting-playtesters-convinced-valve-to-drastically-shorten-half-life-alyxs-intro)

**Measured player response (thin)**
- [snippet, abstract level] A haunted-house field study reports an inverted-U link between enjoyment and small-scale heart-rate fluctuation, while fear rises linearly with large-scale fluctuation. It is a real attraction, not a game. — [PMC7734554](https://pmc.ncbi.nlm.nih.gov/articles/PMC7734554)
- PaceMaker, an academic pacing-diagram tool, was assessed with only two industry interviews. Both found data entry too heavy, and one preferred coarser beats. — [arXiv 2408.15001](https://arxiv.org/html/2408.15001v1)

### Inferences
- In "All Ghillied Up" the marker spacing averages about 37 seconds (my arithmetic: 517 s over 14 intervals). Something changes every half minute or so, even in a slow stealth level. Useful check: if nothing new happens for 60 seconds, look at that stretch.
- Keep quiet stretches at roughly 30 to 90 seconds. The lower end follows Valve; the upper end is judgement.
- Never repeat the same quiet activity twice running. Rotate story object, vista, puzzle, traversal, supplies, altered room.
- A coarse chart (10 to 14 beats per level) is enough for a small team, given the PaceMaker feedback.

### Gaps
- No developer-published combat-to-quiet ratio, average encounter length or ideal level length was found.
- Half-Life 2 episode commentary transcripts were blocked by the wiki's browser check and were not read.

## 3. Checkpoints, resources, mid-level bosses, secrets: what works and what frustrates?

### Takeaway
Remove repeated travel and repeated easy content, but keep the fight itself hard. For longer levels that means a checkpoint after each major peak and one right before the boss. Evidence on resource counts and secrets is weak.

### Cited Findings

**Checkpoints**
- [practitioner] Yacht Club Games (*Shovel Knight*) says a lack of checkpoints causes a lot of frustration in classic games. It went through three versions — [Yacht Club Games, 2014](https://www.yachtclubgames.com/blog/check-point-design):
  - *Invisible and frequent*, on almost every other screen: less frustration, but it felt excessive.
  - *Pay to activate*: confusing, needed mental maths mid-action, and punished novices who most needed help.
  - *Break for gold* (final version, as described before release): the checkpoint works by default, and skilled players may destroy it for reward at their own risk. It takes three hits, to prevent accidents.
- [practitioner, snippet] *Elden Ring* producer Yasuhiro Kitao said the team paid more attention to the distance between checkpoints and bosses, to cut the stress of running back. — [GamesRadar, citing UnGeek](https://www.gamesradar.com/elden-ring-bosses-wont-require-a-trek-to-get-back-to)
- [opinion] Boss runbacks still draw complaints: PC Gamer criticised *Hollow Knight: Silksong* for them in 2025. — [PC Gamer](https://www.pcgamer.com/games/action/i-thought-we-moved-on-from-hellish-boss-runbacks-but-silksong-is-here-to-remind-us-what-its-like-to-be-kicked-while-youre-down)
- [opinion, snippet] A save point before a boss still frustrates if an unskippable cutscene sits between them. — [New York Film Academy](https://www.nyfa.edu/student-resources/5-even-more-game-design-mistakes-to-avoid/)

**Health, ammo and pickups**
- [practitioner] In *Left 4 Dead*, designers hand-place many possible item spots and the Director chooses which exist. Hand placement lets items tell a story and sit naturally in the scene. — [Valve slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)
- [practitioner] Russell watches playtests for whether players die at the same points and whether they have the weapons and ammo they need. Drops are tuned in the polish pass. — [Game Developer](https://gamedeveloper.com/design/designing-combat-encounters-in-i-uncharted-2-i-)
- [practitioner] *Resident Evil Requiem* ties scarcity to character: Grace is always short of ammo and must evade, while Leon can clear enemies she could not. — [PlayStation Blog, Jan 2026](https://blog.playstation.com/?p=414601)

**Bosses and mid-level bosses**
- [practitioner opinion] Mike Stout (*Resistance*, *Ratchet & Clank*): a boss is a test of skills already learned and a story with beats. His eight beats are build-up, reveal, business as usual, escalation, midpoint, "it's on", kill, victory. The midpoint is a short break that also raises the stakes. — [Game Developer, 2010](https://www.gamedeveloper.com/design/boss-battle-design-and-structure)
- [practitioner opinion] His example of an earlier boss as training: in *Ocarina of Time*, Phantom Ganon teaches the reflect-the-attack skill that Ganon later tests. After a boss, players can coast for a while. — [same article](https://www.gamedeveloper.com/design/boss-battle-design-and-structure)
- [practitioner] The Tank and Witch are there to break the team out of familiar habits: the Tank forces defence, the Witch forces stealth. — [Valve slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)

**Enemy variety when adding types**
- [practitioner] Each Left 4 Dead special enemy has one stated job: the Hunter punishes stragglers, the Smoker splits tight groups, the Boomer breaks the "shoot everything" habit. — [Valve slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)

**Variety and surprise**
- [practitioner] Booth advises setting up many possible moments, knowing few will happen in any one run, and resisting the wish for every player to see everything. — [Valve slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)

### Inferences
- For a 15-minute level: 3 to 4 checkpoints (after fight 2, after the mid-boss, before the boss, plus one if a stretch exceeds about 4 minutes). The count is judgement; no source gives a number.
- Make the mid-boss teach the final boss's key move in simpler form. This also justifies the mid-boss in the story.
- Put a guaranteed minimum of health and ammo at the boss checkpoint, so nobody can save into an unwinnable state.
- Give each new enemy type a one-line job ("punishes standing still"). If two types share a job, cut one.
- Put secrets in the quiet beats, close to the main path, never mid-fight. This is common sense, not sourced.
- Raise difficulty with mixes, angles and space before health or count (supported by Ellis).

### Gaps
- No strong practitioner source was found on secrets and optional rewards in linear action levels.
- No published figures were found for health or ammo per encounter, mid-boss length, or checkpoint spacing in minutes.
- Miyazaki on shortcuts and bonfire spacing: searched, nothing usable found.

## 4. What makes horror and dreamlike action levels work?

### Takeaway
Dreamlike levels work when the space changes *because of* a rule the player can learn or trigger, and when a familiar room returns altered. Remedy describes dream logic as hard to get right, so the strange layer should sit on a clear goal and route.

### Cited Findings

**Changing spaces (Remedy)**
- [analysis] *Alan Wake 2*, Caldera Station: an unpowered train blocks the way. Pinning the "missing FBI agent" plot element on Alan's board rewrites the place and clears the tunnel. Alan's lamp also takes or gives light, changing geometry, hazards and items. — [Game Studies, Conway, 2024](https://gamestudies.org/2404/articles/conway)
- [analysis] Conway argues that such returns are a spiral, not a loop: each visit adds meaning. The labyrinth has one correct path but *feels* like many. — [Game Studies](https://gamestudies.org/2404/articles/conway)
- [practitioner] Grönroos's GDC 2024 talk covers organising missions into different kinds of loops, **many failed attempts** at dream logic, and what goes wrong when puzzles, story, combat and dream logic are combined. Only the abstract was read. — [GDC Vault](https://gdcvault.com/play/1034839/Level-Design-Summit-The-Player)
- [practitioner] Principal narrative designer Molly Maloney: the team wanted freedom, but did not want players to have no idea what is going on. Information found in a different order can recast what the player already knows. — [Xbox Wire, 2023](https://news.xbox.com/en-us/2023/10/26/alan-wake-2-dark-place-preview/)
- [press] *Control*'s Ashtray Maze began as a lock to block progress, per game director Mikael Kasurinen. — [80.lv, 2020](https://80.lv/articles/creating-control-s-ashtray-maze)
- [press, snippet] Its rooms grow larger towards the end so players feel progress. — [DTF, in Russian](https://dtf.ru/gamedev/191867-podvizhnyi-labirint-postoyanno-menyayushii-strukturu-kak-sozdavalsya-odin-iz-samyh-interesnyh-urovnei-control)

**Repeated rooms that alter (P.T.)**
- [snippet] In *P.T.*, each completed loop brings changes to the same corridor. — [Wikipedia](https://en.wikipedia.org/wiki/P.T._(video_game))
- [analysis, snippet] Kill Screen argues the strength is the variation inside the loop, not the loop, and that the *corner* is the key element because it hides what comes next. — [Kill Screen](https://killscreen.com/pt-turns-corner-horror)
- [opinion, snippet] A designer quoted by Film Stories warns that overusing the technique bores or disorients players. — [Film Stories](https://filmstories.co.uk/features/the-lasting-influence-of-hideo-kojimas-p-t/)

**Dread before a fight**
- [practitioner] Valve signals danger by sound before sight: the Witch's crying, and the Tank's music, yells and footsteps. Not knowing the Witch's position raises the anticipation. — [Valve slides](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)
- [practitioner] For *Resident Evil Requiem*, Nakanishi's premise is that familiarity kills fear. Zombies keep traces of human habits and some pick up dropped weapons, so they defy expectation. The game alternates tension and relief and is not continuously suffocating. — [PlayStation Blog, 2026](https://blog.playstation.com/?p=414601)

**Theme carried by mechanics**
- [practitioner] Geoff Soulis (lead environment artist, *Psychonauts 2*): a level begins with Tim Schafer setting the theme, the level's goal and a rough story outline of the space. Design and art then build out those beats. — [MobileSyrup, 2021](https://mobilesyrup.com/2021/07/19/psychonauts-2-double-fine-xbox-preview/)
- [practitioner] Lauren Scott (senior systems designer): each new enemy presents a new challenge and some are weak to certain powers, which pushes players to experiment. The "Bad Mood" enemy needs Clairvoyance to beat. — [MobileSyrup, 2021](https://mobilesyrup.com/2021/07/19/psychonauts-2-double-fine-xbox-preview/)
- [press] In Hollis Forsythe's mind, a casino gives way to medical X-ray platforming, reflecting a gambling addiction and a past as a doctor. — [MobileSyrup, 2021](https://mobilesyrup.com/2021/07/19/psychonauts-2-double-fine-xbox-preview/)
- [press, snippet] Enemies are literal versions of ideas such as regret and doubt, and "Compton's Cookoff" is built around performance anxiety. — [GameSpot](https://gamespot.com/articles/psychonauts-2-hands-on-preview-an-ambitious-return-to-a-classic/1100-6494086/)
- [practitioner] In *Control Resonant*'s role-playing sequence, the premise is an attack on Dylan's mind, so the game's own form breaks. Its combat was kept shallow because it serves the story. — [Game Informer, 2026](https://gameinformer.com/interview/2026/10/21/remedy-explains-control-resonants-most-memorable-unexpected-sequence-and-its)

### Inferences
- **The altered return is the cheapest way to lengthen a level well.** Reuse a room the player knows and change one or two readable things: light, a missing door, an enemy where the safe object was. It reuses art and creates dread. Limit it to about two or three returns per level.
- **Make the change happen at the level's twist**, so the third (twist) step and the dream shift are the same moment.
- **Keep one constant** (a light, a sound, a landmark) so players can still find their way while the space lies to them.
- **Give each level one theme sentence** and test every enemy, hazard and the boss against it.
- **Build dread in three signals**: a trace early (sound, damage, shadow), a glimpse at the middle, silence and supplies just before the boss.

### Gaps
- Remedy publishes the full slides of Grönroos's and Nazareno Urbano's "The Dark Place" talks as downloadable files on [its GDC 2024 page](https://www.remedygames.com/article/explore-remedys-gdc2024-talks-on-creating-alan-wake-2). They were **not downloaded or read**, and are the best next source for this section.
- No primary Team Silent (*Silent Hill*) or FromSoftware (*Bloodborne*) statements on these questions were found.
- No measured evidence was found that altered rooms increase fear.
