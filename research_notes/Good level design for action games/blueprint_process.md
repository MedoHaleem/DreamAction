# Planning, blueprinting, blocking out, concepting and testing levels

**How to read these notes.** Each finding carries a tag:
- **[measured]**: comes from logged data or a controlled experiment.
- **[practice]**: a studio or practitioner describing what they actually did.
- **[opinion]**: advice, teaching material or a general claim without data.

Almost everything published on this subject is practice or opinion. Very little is measured. Most sources are from 2007-2023; nothing found from 2024-2026 overturns them. Items marked *(secondary)* or *(search summary only)* were not checked against the original.

## 1. What does a good level blueprint contain? Examples from shipped games?

### Takeaway
A blueprint is a cheap communication tool, not a proof that the level works. The useful core is one core idea (parti), a labelled top-down plan with critical path and arrows, a beat list with an intensity curve, and short encounter notes. Studios disagree on how much paper to do, but agree that paper must stay cheap and that only play in 3D validates it.

### Cited Findings

**Drawing order and contents**
- The Level Design Book gives five steps: (1) set at least one experience goal and plan pacing as beats; (2) draw 5-10 "parti" thumbnails (the one core shape or idea), about 30 seconds each; (3) at least 3 variations of a bubble diagram, one labelled oval per area with arrows for connections; (4) a floor plan; (5) gameplay markup. [opinion, teaching text] — [Level Design Book: Layout](https://book.leveldesignbook.com/process/layout)
- Floor-plan conventions: draw as a horizontal slice through the level; walls, doors, windows and big fixtures below the cut are solid, things above the cut are dashed; use two or more line weights; be boxy (about 90%+ right-angle corners on the grid); start big and draw only what is needed to imagine the experience. [opinion] — [Level Design Book: Layout](https://book.leveldesignbook.com/process/layout)
- Gameplay markup: flow arrows, critical path, names of major areas and landmarks, and only the objectives, NPCs, items or traps that are vital. Multi-floor rooms and height changes are shown with isometric or perspective sketches. [opinion] — [Level Design Book: Layout](https://book.leveldesignbook.com/process/layout)
- Ubisoft Toronto's 2025-26 level design competition says its phases mirror a mission's production journey from "on paper" pitch to "on screen". It scores the paper document out of 30: 10 for writing (clear, concise, compelling), 10 for the top-down map, and 10 for modularity and adaptability. The map is judged on readability, annotations, reference images where needed, use of a **supplied icon set and master feature list**, and whether a reader can "visualize the 3D from the 2D Topdown map". The third score rewards efficient reuse of sections with limited bespoke assets, and objectives that can be approached in several ways. [practice; the best public rubric found] — [Ubisoft Toronto NEXT brief (PDF)](https://static-wordpressv2.ubisoft.com/toronto.ubisoft.com/wp-content/uploads/2025/09/NEXT2025-2026-LevelDesignPhase1Brief.pdf)
- When the blockout is handed in, the same brief asks for one page on design intentions and the specific areas where feedback is wanted. [practice] — [Ubisoft Toronto NEXT brief (PDF)](https://static-wordpressv2.ubisoft.com/toronto.ubisoft.com/wp-content/uploads/2025/09/NEXT2025-2026-LevelDesignPhase1Brief.pdf)
- Inputs to fix before drawing, per a Naughty Dog designer: environment type, time of day, place in the story, available character abilities, enemy types, and gameplay and narrative beats. [practice] — [Shaver, Invisible Intuition, Director's Cut (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf)

**Beat list and intensity chart**
- A beat sheet lists each major event, set piece, fight or area as a movable item (cards, spreadsheet, wall) and is reordered until it flows. [opinion] — [Level Design Book: Pacing](https://book.leveldesignbook.com/process/preproduction/pacing)
- Valve sorted beats for Half-Life 2: Episode Two and Left 4 Dead into Explore, Combat, Choreo (scripted scene) and Puzzle, then plotted intensity against minutes. Intensity is a judged value, not a measurement, and is not the same as difficulty. [practice, secondary] — [Level Design Book: Pacing](https://book.leveldesignbook.com/process/preproduction/pacing)
- Naughty Dog's beat board for The Last of Us covered the whole game; the shipped game differed greatly from it. [practice, secondary] — [Level Design Book: Pacing](https://book.leveldesignbook.com/process/preproduction/pacing)
- A Horizon Forbidden West designer went: beat sheet from the narrative brief, then paper prototypes, then a skeleton blockout, then a "first playable" for feedback, then long iteration. [practice] — [Game Developer: Horizon Forbidden West](https://www.gamedeveloper.com/marketing/take-a-peek-inside-the-level-design-process-of-horizon-forbidden-west)

**Encounter notes**
- Plan each fight as before (are enemies aware? who chooses to start?), during (waves, scripted events, routes to highlight) and after (how does the player know it is over?). [opinion] — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)
- Note the entry view. Three standard types: player ambushes visible enemies; enemies ambush after the player crosses a threshold (feels unfair if repeated); or a safe vista followed by a one-way entrance. [opinion] — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)
- Enemy types at once, rule of thumb: 1 for tutorial or rest, 2 for a regular fight, 3 for complex, 4 for a brawl; 5+ becomes chaos that players split into smaller fights. [opinion] — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)
- Dishonored's Dana Nightingale documented an encounter with stated goals plus a flowchart of player strategies and edge cases, and warned that long text is hard to maintain. God of War (2018) used a moveset matrix comparing attacks across bosses, with telegraph, anticipation time and whether each attack can be parried, evaded or is unblockable. [practice, secondary] — [Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter)
- Uncharted 2 used a spreadsheet tracking mechanics, weapons, enemy types and training across all levels. The team set beats, pacing, objectives and "wow" moments together, and sketched a layout that showed flow, not detail. Play space was widened vertically as well as horizontally, with enemies able to use the same routes. [practice, 2010] — [Game Developer: Uncharted 2 encounters](https://gamedeveloper.com/design/designing-combat-encounters-in-i-uncharted-2-i-)

**Metrics to print on the sheet**
- Blockout rules of thumb: walls 150-200% of figure height; doors and halls at least 2x figure width; set the coarse grid from player width (1 m wide player: 1 or 2 m grid). [opinion] — [Level Design Book: Blockout](https://book.leveldesignbook.com/process/blockout)
- Skyrim: narrowest traversable space was at least two character widths; AI coped with about 60 degree slopes, but 30-45 degrees looked better. [practice] — [Burgess, Skyrim's Modular Approach](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- "Too big" or "too small" is the most common blockout fault. Dirty Bomb's Castle was tuned by time, not distance: about 8-12 seconds from spawn to objective. [practice for Dirty Bomb, secondary] — [Level Design Book: Blockout](https://book.leveldesignbook.com/process/blockout)

**Examples from shipped games**
- Half-Life 2, Nova Prospekt: a simple bubble-style plan for a group of areas plus isometric encounter sketches with heavy markup. Watch Dogs 2, Automata: a drawing showing only gameplay-relevant elements. Quake: numbered sketches traded back and forth with the blockout. Team Fortress Classic, Warpath: symmetrical map drawn as one half, later changed heavily by playtests. [practice, secondary; images are on the page] — [Level Design Book: Layout](https://book.leveldesignbook.com/process/layout)
- Half-Life (1998): each area got a description and a rough sketch of the geometry, labelled with all the key events and where they happen. The final document ran to more than 200 pages, with rough drawings of all levels, standards down to button height, and lists of new technology, sounds and animations each level needed. It also planned when each monster and weapon is introduced and how skills are taught. The author still calls such a document vague at best on daily detail: only a framework. [practice, primary] — [Birdwell, The Cabal (PDF copy)](https://www.jmeiners.com/shamans/papers/art/half_life_design.pdf)

**Where sources conflict: how much paper?**
- Against heavy paper: Bethesda's Joel Burgess limits "Pass Zero" to a one-page pitch built on **one unique thing** (purpose, history, current event) plus an asset request list, and lists editor layouts, detailed paper maps and fluff documentation as things to avoid at that stage. [practice, slides only] — [Burgess, GDC 2014 iterative level design](https://www.slideshare.net/JoelBurgess/3-10gdc2014-iterativeleveldesignprocess)
- Also against: layouts cannot be playtested and go out of date fast. [opinion] — [Level Design Book: Layout](https://book.leveldesignbook.com/process/layout)
- For paper: Half-Life, Horizon and Ubisoft as cited above.

### Inferences
- The conflict is mostly about detail and timing. A one-page pitch, a labelled plan and a beat list are common to nearly everyone. A dimensioned, fully dressed plan before anything is playable is what gets warned against.
- Suggested one-sheet per level (synthesis, not a published standard):
  1. One-line pitch and the one unique thing in this level.
  2. Fixed inputs: setting, time of day, player abilities, enemy list, what is taught or tested.
  3. Parti thumbnail and bubble diagram.
  4. Top-down plan on a metre grid: scale bar, north, scale figure, start, exit, checkpoints, critical path (solid), optional path (dashed), one-way drops, gates and keys, landmarks, height labels per floor.
  5. One section (side cut) through the tallest or most vertical space.
  6. Beat list with type (explore / combat / scene / puzzle / rest), target minutes and 0-10 intensity.
  7. One box per encounter: entry view, enemy types and counts, waves, cover, escape or flank route, sight-line cone from the entrance, end signal, reward.
  8. Shared legend, identical on all nine sheets.
  9. Kit pieces reused, and the few hero pieces unique to this level.
  10. Open questions the blockout must answer.
- For nine levels, one table of enemy type x level x (introduced / combined / tested), like Uncharted 2's sheet, is the cheapest guard against levels that repeat each other.
- When tripling a level, plan in minutes and beats before metres. Otherwise the extra area tends to become walking time.

### Gaps
- No published standard for a map legend, elevation drawing or sight-line notation was found. The Level Design Book does not cover elevations, sections or legends. The items above on those are inference.
- Ubisoft's actual icon set and feature list sit in a separate package that was not found publicly.
- No measured evidence was found that better blueprints lead to better levels.

## 2. How do level design, blockout and concept art feed one another?

### Takeaway
The common pattern is a loop: loose mood concepts set theme and palette, the blockout proves play, then targeted paint-overs are made on blockout screenshots, then the art pass. Concept art made before the blockout should be treated as mood and shape language, not as a plan, because it cannot settle scale, pacing or every camera angle.

### Cited Findings

**Order of work**
- Concept art does two jobs: **inspire** (mood; suits pre-production) or **solve a specific visual problem** (technical; suits later production). A paint-over paints on top of a blockout screenshot to plan the next version, often as annotated feedback. Art passes usually start after a mature blockout. [opinion] — [Level Design Book: Environment Art](https://book.leveldesignbook.com/process/env-art)
- Valve, Half-Life 2: pre-production set story, settings, **art concepts and style guides**, design principles and chapter themes, and also built prototype gameplay maps. Story and setting then acted as constraints on the teams; mechanics, weapons and enemies were only suggestions. [practice, primary] — [Valve GDC 2006 slides (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)
- Valve also told teams not to worry about how a test looks, because "Art production is less risky than gameplay production". [practice] — [Valve GDC 2006 slides (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)
- Naughty Dog, designer view: requirements and beats, then a rough version of the *entire* level for pacing and scale, then watch people play, then repeat. The layout is locked and handed to art only after this loop, and playtesting continues with real art. [practice] — [Shaver (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf)
- Naughty Dog, Uncharted 2: artists review the blockmesh early for visibility, budgets and streaming, because changes are costly after final art. In the art pass, designers protect cover heights and jump distances. [practice, 2010] — [Game Developer: Uncharted 2 encounters](https://gamedeveloper.com/design/designing-combat-encounters-in-i-uncharted-2-i-)
- Naughty Dog, artist views differ on order. Martin Teichmann starts with reference and concept art, then looks at the design team's block mesh, and gets "overpaints" from the concept team. [practice, 2016] — [80.lv: Teichmann](https://80.lv/articles/martin-teichmann-uncharted-4-interviiew/). Andres Rodriguez replaces the designer's mesh with an "art blockout" of large simple forms before any detail. [practice, 2016] — [80.lv: Rodriguez](https://80.lv/articles/andres-rodriguez-environment-art-interview/). Anthony Vaccaro mentions concept-team colour keys setting each area's palette. [practice] — [80.lv: Vaccaro](https://80.lv/articles/environment-art-tips-from-anthony-vaccaro/)
- Artem Brizitskiy, an environment artist interviewed about work at Naughty Dog: the concept sets lighting and mood but "isn't a reference for modeling yet"; each environment needs key viewpoints. [opinion] — [80.lv: Brizitskiy](https://80.lv/articles/approach-to-environment-design-in-aaa-games)
- Respawn (Sarah Wang, Jedi: Fallen Order): designer blockout passes playtest, then an art blockout shaped by concepts and art direction, then modular reuse, then new assets. One fully dressed "beautiful room" tests materials before the rest is built. Skipping check-ins with the designer lets work drift. [practice] — [80.lv: Wang](https://80.lv/articles/insight-into-environment-design-for-aaa-games)
- Santa Monica, God of War (2018): finding the look took months (Alfheim about 3-4, Helheim about 2). Because players can turn the camera freely, concept paintings became **guides rather than direct references**, and some could not be matched. [practice, secondary report of a Sony podcast] — [DualShockers](https://www.dualshockers.com/god-of-war-art-level-design-info/)
- Viktor Antonov (visual lead on Half-Life 2 and Dishonored), speaking about BattleCry: merging "perfect art level and a perfect gameplay level ... breaks both", so the team must redirect constantly. [opinion, practitioner] — [PCGamesN](https://www.pcgamesn.com/battlecry/battlecrys-viktor-antonov-on-creating-an-exotic-and-exciting-new-frontier)
- Apex Legends, World's Edge: influence ran both ways. The theme moved from snowy to green, and a volcano idea became the art team's Dome, which changed the layout. The designer noted some locations should be protected while others stay flexible. [practice, secondary] — [Level Design Book: Blockout](https://book.leveldesignbook.com/process/blockout)

**Pitfalls**
- Too early or too literal: a painting shows one angle, but players see every angle ([Wang](https://80.lv/articles/insight-into-environment-design-for-aaa-games); [God of War team](https://www.dualshockers.com/god-of-war-art-level-design-info/)). [practice]
- Too late: some games cannot be judged in grey boxes. Firewatch skipped the blockout because its pacing depended on art and narrative, and built an art-passed vertical slice. Untitled Goose Game started from real-place reference. [practice, secondary] — [Level Design Book: Blockout](https://book.leveldesignbook.com/process/blockout)
- Art breaking play: late art passes can make cover too thin, open see-through gaps in walls, or block the view with beams. [practice] — [Burgess, Skyrim's Modular Approach](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- Vaccaro keeps blockouts rough because a level's feel changes once art goes in. [practice] — [80.lv: Vaccaro](https://80.lv/articles/environment-art-tips-from-anthony-vaccaro/)

**What makes a concept image useful for play**
- **Focal point.** The squint test: blur your eyes; what still stands out is what players will likely notice first; adjust layout and light until that is what you want. [practice/opinion] — [Shaver (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf). Give one dominant the most visual weight, and keep other points of interest subordinate. [opinion] — [Game Developer: Composition](https://gamedeveloper.com/design/composition-in-level-design)
- **Value before hue.** Some players are colour-blind, so pair colour with unique shapes and contrast of *value* rather than hue. [opinion] — [Shaver (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf)
- **Silhouette and read order.** Team Fortress 2's stated read hierarchy: team (colour), then class (distinct silhouette), then weapon (highest contrast at chest level). Environments were kept desaturated relative to players. [practice, primary] — [Valve, Connecting Visuals to Gameplay (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2008/MIGS08_ConnectingVisualsToGameplay.pdf)
- **Readability in dark horror settings.** Left 4 Dead cut an early scene with too many areas of contrast down to simpler lighting. It used light-coloured fog in dark areas and lighter particles so the infected stand out as silhouettes in the mid-ground. It used light to steer ("Players tend to follow the light") and wet surfaces to add detail while staying dark. [practice, primary] — [Valve, Connecting Visuals to Gameplay (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2008/MIGS08_ConnectingVisualsToGameplay.pdf)
- **Colour coding.** Keep one consistent colour and shape for each interaction, game-wide; players form a "trust contract". Never use the climb colour on something that cannot be climbed. [practice] — [Shaver (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf)
- **Colour the blockout too.** Coloured blocks tell playtesters and artists what a surface is, and openings need a different colour from walls to read as openings. [practice] — [Shaver (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf). Horizon also coloured key paths and quest objects brightly in the greybox. [practice] — [Game Developer: Horizon](https://www.gamedeveloper.com/marketing/take-a-peek-inside-the-level-design-process-of-horizon-forbidden-west)
- **Combat clarity.** Cover, entrances, exits and height changes must be easy to read; main and optional routes must look different. [practice/opinion] — [80.lv: Attack the Block](https://80.lv/articles/attack-the-block-steps-to-better-level-design/). Leave empty space, because if everything is detailed nothing stands out. [opinion] — [80.lv: Vaccaro](https://80.lv/articles/environment-art-tips-from-anthony-vaccaro/)
- **Light hierarchy.** Set the global mood first, then light main routes more strongly than side routes, and rim-light set pieces. Start the greybox with light baking off. [opinion] — [Robert Yang, How to Light a Level](https://www.blog.radiator.debacle.us/2018/03/gdc-2018-how-to-light-level-slides-and.html)
- Sources conflict on shape psychology. Shaver uses round = safe, square = stable, spiky = danger ([PDF](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf)); the Level Design Book advises against relying on it ([Environment Art](https://book.leveldesignbook.com/process/env-art)). Neither was seen to give data.

### Inferences
- "Concept art first, then model" is sound if the first images are mood and shape-language pieces and the plan stays editable. A practical order for a small team:
  1. Beat list and parti.
  2. One mood image and one colour key per level.
  3. Top-down plan.
  4. Coloured blockout of the whole level at true scale.
  5. Play and fix.
  6. Paint-overs on real in-game camera screenshots of 3-5 key views (entry, landmark, main arena, boss, exit).
  7. Final modelling.
- If a concept image has to come before any 3D, base it on a quick block model rendered from the **game's real camera height and field of view**. That avoids views the player can never see.
- Reject a concept image if, in greyscale at thumbnail size, you cannot point to the exit, the threat and the walkable floor.
- Generated or painted images tend to invent doors, stairs and scale. Where image and plan disagree, the plan should win, and the difference should be a decision, not an accident.
- Expanding existing levels gives an advantage: the current build already serves as a blockout to paint over.

### Gaps
- Nothing reliable was found on when Arkane makes concept art relative to its blockout. Steve Lee's GDC 2017 talk is only summarised in text as a holistic approach ([80.lv](https://80.lv/articles/gdc-2017-level-design-lessons-from-dishonored-2/)).
- Rob Davis's GDC 2019 God of War talk covers six level design rules and taking levels from concept to completion ([GDC Vault](https://gdcvault.com/play/1026953/contactUs)), but no text of the rules was found.
- Nothing specific to Ubisoft's concept-art order was found.
- No controlled study was found linking concept-art qualities to player navigation.

## 3. Modular kits and reuse: building bigger without visible repetition

### Takeaway
Bethesda built over 400 Skyrim dungeon cells from seven kits with about ten people. Repetition was fought mainly by banning copy-pasted rooms, mixing kits, and separating a place's identity from its kit. Players notice repeated props before repeated walls.

### Cited Findings
- Skyrim scale: 8 level designers and 2 full-time kit artists; seven kits; well over 400 dungeon cells in about two and a half years. The cave kit was used 200+ times, the Ratway kit twice. [practice; production counts from the developer] — [Burgess, Skyrim's Modular Approach](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- "Art fatigue" is the point where reuse becomes obvious and hurts belief in the world. Players notice repeated **detail clutter** (rocks, tapestries) before repeated architecture. Oblivion's copy-paste "warehouse" cells were called cookie-cutter by players. [practice/opinion] — [Burgess](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- Countermeasures: no copy-pasted rooms; smaller, more granular pieces; mix kits; separate the kit's look from who lives there and how it plays; add a few light unique assets or different enemies to a reused space. [practice] — [Burgess](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- Kit rules: every piece stays inside its footprint; sub-kit sizes are multiples of each other (512 rooms fit 256 halls, 384 rooms leave gaps); use the largest practical snap; settle floor thickness, pivots and names early. [practice] — [Burgess](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- Kit stages: concept, proof (1-3 weeks), graybox (1-4 weeks), build-out (a few months), polish. Real art starts only at build-out. [practice] — [Burgess](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- Stress tests before use: **loop the kit back on itself** (shows misaligned doors), **stack it** (shows missing floor thickness and flicker), and build rooms from hall pieces (shows stray pillars). [practice] — [Burgess](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- Kit pitfalls: hero pieces made before the standard pieces used hundreds of times; patch-up pieces; cryptic names that leave kits unused; late pivot changes. [practice] — [Burgess](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- "Glue" kits (platforms, tunnels, ledges) join different kits. Free-placed walls and pillars inside a standard shell give organic shapes. [practice] — [Burgess](https://gamedeveloper.com/design/skyrim-s-modular-approach-to-level-design)
- Naughty Dog's Rodriguez starts with a few modular pieces, repeats them, then makes variants to hide the repeat. [practice] — [80.lv: Rodriguez](https://80.lv/articles/andres-rodriguez-environment-art-interview/). Vaccaro varies the size and spacing of detail clusters and uses vertex blending over tiling textures. [practice] — [80.lv: Vaccaro](https://80.lv/articles/environment-art-tips-from-anthony-vaccaro/)
- Doom Eternal's Chase Long recommends shared pillar, wall and trim kits over one-off meshes. [practice] — [80.lv: Doom Eternal](https://80.lv/articles/designing-environments-for-doom-eternal/)
- Use hero props to mark important places only. For joins off the grid, let pieces intersect and cover the seam with another object. [opinion] — [Level Design Book: Environment Art](https://book.leveldesignbook.com/process/env-art)
- Valve's "design economy": reuse existing game elements in new ways, which also improved consistency and quality because more hands worked on each element. [practice] — [Valve GDC 2006 (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)

### Inferences
- For a 3x expansion, new area should come mostly from kit pieces, with unique modelling effort spent on one landmark per zone.
- Vary the things players notice first: props, light, enemy mix, floor height and the way a room is entered. Reusing a wall is cheap; reusing a whole furnished room is what shows.
- Revisiting a room in a changed state (flooded, burning, dark, reversed route) is reuse that adds content. This follows from Burgess's advice to split identity from kit; it is not a claim any source tested.

### Gaps
- No measured threshold was found for how often a piece can repeat before players notice.
- Burgess's evidence is from long open-world play (he cites a median above 100 hours on Steam). Short action levels may tolerate more or less repetition.

## 4. How are levels tested and tuned? What do bots miss?

### Takeaway
Watching silent observation sessions early and in short cycles is the most trusted method; logs and heat maps show *where*, not *why*. Bots are good at proving a level can be finished, finding stuck spots and measuring frame rate. They do not tell you whether it is fun, clear, frightening or fair.

### Cited Findings

**Human playtests**
- Half-Life: one outside player for two hours, watched by silent note-takers including the level's designer. A session gave about 100 action items. More than 200 sessions were run, about half with repeat players, and the first 20-30 were critical. [practice, with counts] — [Birdwell (PDF copy)](https://www.jmeiners.com/shamans/papers/art/half_life_design.pdf)
- Half-Life 2: build 15 minutes of play in rough form, playtest, let the result set next week's work, repeat. Use 1-2 week steps. No hints, no answers, outside testers. Look for trends; do not overcorrect or oscillate. They felt done when playtests stopped being painful to watch. [practice] — [Valve GDC 2006 (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)
- Pacing, difficulty curve, variety and chapter-to-chapter inconsistency can only be judged once the whole game is playable. At that stage cut the worst problems and add density with *existing* elements, not major new ones. [practice] — [Valve GDC 2006 (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf)
- Valve's method comparison: direct observation shows what people do, but observers bias it and behaviour needs interpreting. Think-aloud answers "why" but disturbs play. Q&A suffers from group bias. Stats are objective and comparable over time, but **averages hide extremes, lack context and can show illusory patterns**. [opinion from an in-house experimental psychologist] — [Ambinder, GDC 2009 (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ValvesApproachToPlaytesting.pdf)
- Uncharted 2: observers stayed silent and tracked approach, flow, frustration, deaths and whether players had the gear they needed. [practice] — [Game Developer: Uncharted 2](https://gamedeveloper.com/design/designing-combat-encounters-in-i-uncharted-2-i-)
- A good blockmesh should guide the player **without** art or lighting. Add breadcrumb pickups only after early tests, because they can hide layout faults. [opinion, practitioner] — [Shaver (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf)
- Horizon's first playable showed players watching the boss machine and missing the boss, and forgetting a tool they had held for hours. The fixes included small teaching moments at the level's start. [practice] — [Game Developer: Horizon](https://www.gamedeveloper.com/marketing/take-a-peek-inside-the-level-design-process-of-horizon-forbidden-west)

**Metrics and heat maps**
- Commonly logged: deaths and their places, level time, friendly fire (Valve shows a TF2 Dustbowl death heat map). [practice] — [Ambinder (PDF)](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ValvesApproachToPlaytesting.pdf)
- Naughty Dog logs **"bad jumps"**: failed attempts to grab something that cannot be grabbed, drawn as red spheres in the level. Cover the false affordance and the next test comes back clean. [practice; a good example of logging *intent*, not only failure] — [Shaver (PDF)](http://davidshaver.net/DShaver_Invisible_Intuition_DirectorsCut.pdf)
- Half-Life 2: Episode Two public stats: median completion about 5 hours, mostly 4-7, and a death spike in the final two levels, about 11 per section. [measured, secondary] — [Slashdot summary of Ars Technica](https://games.slashdot.org/story/07/11/19/1739223/half-life-2-episode-two-stats-now-online) *(search summary only)*
- Those death maps also misled readers. A hotspot in an area with no enemies was put down to a cliff edge, mission failures seemed to count as deaths, and some deaths were players amusing themselves. [reader interpretation] — [Shamus Young](https://www.shamusyoung.com/twentysidedtale/?p=1435)

**Production passes (review structure)**
- Burgess's passes: Zero (one-page pitch), Layout (complete rhythm and flow; no clutter, lighting or encounters), Gameplay (enemies, loot, navmesh; do not restart the level), Content complete (nothing missing; do not neglect the non-golden path), Lighting/FX/clutter, Polish. Rotate between levels (A, B, C) instead of finishing one at a time, so there is time to judge feedback. [practice, slides] — [Burgess GDC 2014](https://www.slideshare.net/JoelBurgess/3-10gdc2014-iterativeleveldesignprocess)

**Bots**
- The Division (Ubisoft): client bots play under player rules on real builds and run missions nightly. They find broken navmesh, missions that do not complete, stuck spots and frame-rate drops. Designers place invisible markup for them to follow. **They stay on the golden path**, get confused by non-linear progress, and human testers are still needed to find walk-off spots and blockers elsewhere. [practice] — [Game Developer: The Division's AI testers](https://www.gamedeveloper.com/design/the-secret-ai-testers-inside-tom-clancy-s-the-division)
- EA SEED sandbox study: navmesh bots repeated a mechanical pattern and never found a wall with missing collision. Learning agents using controller-style input, with no navmesh, walked through it and found all five planted stuck areas. These were small test rooms, not full levels. [measured, small scale] — [Bergdahl et al. 2021](https://arxiv.org/pdf/2103.15819)
- The same paper proposes training time as a sign of difficulty (reaching 80% of max reward took 88M frames in the simple room and 342M in the moving-platform room). It was not checked against human players in the paper. [measured for the agent; the human link is a hypothesis] — [Bergdahl et al. 2021](https://arxiv.org/pdf/2103.15819)
- EA in production (Battlefield 2042, Dead Space 2023): scripted bots first, learning only where scripting fails. Battlefield V needed 601 features tested, about 0.5M hours by hand. Costs of learning agents: constant retraining as the game changes, unstable results, and behaviour that is hard to explain when an agent gets stuck. [practice, primary] — [Gillberg et al. 2023](https://arxiv.org/pdf/2307.11105)
- Bots can partly predict human difficulty in puzzle games. Work on a mobile puzzle game improved predictions of pass and churn rates, and found an agent's **best runs** can track human data better than its average runs. [measured; different genre] — [Roohi et al. 2021](https://arxiv.org/abs/2107.12061)

### Inferences
- What bots miss (partly from the above, partly reasoning): getting lost, misreading a cue, not noticing a door or pickup, fear and surprise, boredom on long walks, unfair-feeling deaths, camera and occlusion trouble, colour or darkness legibility, and creative cheating off the main path. A bot that knows the goal position cannot test wayfinding at all.
- For a small team without machine-learning staff, a sensible bot set is:
  1. **Finisher**: walks the critical path under real player rules and fails the build if any level cannot be completed.
  2. **Wanderer**: random or coverage-seeking real input with no navmesh; logs stuck positions, falls out of the world and unreachable floor.
  3. **Fighters**: at two or three skill levels (reaction delay, aim error, dodge rate); log time, damage taken, deaths per encounter, ammo and health left.
  Use the third only to compare encounters and versions with each other, never as a forecast of human death rates.
- Invulnerable runs prove completion, not balance; keep the two results apart in reports.
- Post-build checklist (synthesis):
  - *Blueprint match*: every beat on the sheet exists; actual minutes per beat against target.
  - *Metrics*: doors, halls, cover, jumps and slopes meet the sheet's numbers after the art pass, not only before it.
  - *Wayfinding*: a first-time player reaches the exit without hints; the squint test passes at each junction; no false affordances.
  - *Encounters*: entry view shows the threat; at least two workable tactics; enemies can use the space; the end is signalled.
  - *Pacing*: no two neighbouring beats of the same type and intensity; a rest before and after the peak.
  - *Difficulty*: deaths per encounter plotted in level order; investigate spikes and flat zero stretches; read each hotspot by watching a replay.
  - *Repetition*: no duplicated furnished room; each zone has its own landmark.
  - *Technical*: finisher bot passes on every level; no stuck spots; frame rate holds at the densest view.
  - *Whole game*: play all nine in order before final tuning.
- Even three to five outside players, watched in silence, would catch the class of faults bots cannot. This number is a judgement, not a sourced figure.

### Gaps
- No source gave a recommended number of testers for a small team, or target death counts per level. The Level Design Book also gives none ([Playtesting](https://book.leveldesignbook.com/process/blockout/playtesting)).
- No published study was found checking bot-measured difficulty against humans in a 3D action or horror game.
- The Division GDC 2019 talk's own list of lessons is behind the GDC Vault; only the article above was read.
- Valve's original Episode Two stats page was not retrieved.

## Source quality notes
- **Text read directly** (from the PDF or slides): Ubisoft NEXT brief, Valve 2006, 2008 and 2009 slides, Birdwell (keyword extracts), Shaver (large extracts), both EA papers.
- **Read through an automated page summary**: all Level Design Book, Game Developer, 80.lv, SlideShare, DualShockers, PCGamesN, Shamus Young and Robert Yang pages, and the Roohi abstract. Check exact wording before quoting them.
- The Level Design Book is a well-referenced teaching text, but many of its examples are second-hand.
- 80.lv interviews reflect one artist's view, not studio policy.
