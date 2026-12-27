# Spatial level design for single-player third-person action levels

Reading key. Every finding carries one tag:
- **[measured]** a study with participants or telemetry
- **[dev]** a statement by someone who shipped the game discussed
- **[craft]** practitioner or teacher opinion, not tested
- **[critic]** outside analysis of a finished game
- **[excerpt]** only an abstract, search excerpt or headline was readable, not the full text

All pages were read through an automated extractor in December 2026, so check wording against the page before quoting. Items under "Inferences" are this researcher's own reasoning, not sourced fact.

## 1. How do practitioners lead players without markers?

### Takeaway
The shared toolkit is a landmark that is shown, hidden and shown again, plus light and contrast at exits, openings, consistent affordances, and one-way valves. Controlled studies support light, sound and curiosity patterns having an effect, but no source gives a reliable success rate for any single cue, so the cues need layering and playtesting.

### Cited Findings

**Landmarks, denial and reward**
- [dev] David Shaver (Naughty Dog, *Invisible Intuition* deck) treats the "weenie" (Walt Disney's term) as a landmark that orients players, is visible from many vantage points and gives a goal to work toward. — [Shaver slides](https://www.slideshare.net/slideshow/dshaverinvisibleintuitiondirectorscutpptx/258716962)
- [dev] "Denial and reward": hide the landmark for a while, then show it from different angles as the player approaches, which makes the journey more interesting. — [Shaver slides](https://www.slideshare.net/slideshow/dshaverinvisibleintuitiondirectorscutpptx/258716962)
- [craft] Unity's October 2026 guide gives the same recipe: show the goal, route the player where they lose sight of it, reveal it again closer. — [Unity](https://unity.com/blog/level-design-basics)
- [critic] Letting the player see the objective from several angles stops a path feeling like a straight walk (student analysis of Uncharted 4 and The Last of Us, no studio affiliation). — [Game Developer](https://gamedeveloper.com/design/my-insight-on-how-level-flow-is-applied-in-games-like-uncharted-4-the-last-of-us)
- [craft] Half-Life 2's train station frames the Citadel in a doorway and draws the eye to it with a flock of birds: landmark, framing and movement in one shot. — [Level Design Book, wayfinding](https://book.leveldesignbook.com/process/blockout/wayfinding)

**Openings, prospect and refuge**
- [dev] Openings attract: caves, doors and archways suggest a psychologically safe refuge and create mystery. Shaver's examples include Titanfall 2 and Bloodborne. — [Shaver slides](https://www.slideshare.net/slideshow/dshaverinvisibleintuitiondirectorscutpptx/258716962)
- [craft] People are drawn to places with a good view and safety, so a refuge with a prospect can pull players toward a goal. A vantage point is where the player surveys, picks out landmarks and plans; it need not be high (a window onto a larger room works). — [*In Pursuit of Better Levels*, a compilation by "Alex K"](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)

**Light, contrast and lines**
- [craft] Light important exits, paths, points of interest and a new enemy's first appearance. Start the player facing the path ahead. — [Unity](https://unity.com/blog/level-design-basics)
- [craft] Leading lines (pipes, hedges, texture changes) only do guidance work where the player has a real choice; in a one-way corridor they do nothing. — [Unity](https://unity.com/blog/level-design-basics)
- [craft] Players look where they are moving and rarely look up unless something draws them. — [Unity](https://unity.com/blog/level-design-basics)
- [craft] Keep path widths and angles consistent. Narrow, steep approaches look uninviting and are not read as routes (Josh Bridge, Dead Rising 2, 2009). — [Game Developer](https://www.gamedeveloper.com/game-platforms/feature-anatomy-of-a-combat-zone)
- [craft] Make the main door or corridor about twice the size of the side one; a 1 m difference is not visually distinct enough (Max Pears, 2019). — [Game Developer](https://gamedeveloper.com/design/level-design-for-combat)
- [critic] Counter-example: in one Uncharted 4 climb, a doorway and balcony had more contrast than the intended handholds and pulled the player the wrong way. — [Game Developer](https://gamedeveloper.com/design/my-insight-on-how-level-flow-is-applied-in-games-like-uncharted-4-the-last-of-us)

**Affordances**
- [dev] Emilia Schatz (Naughty Dog, 2017): every object must clearly afford or deny each mechanic. "There cannot be any middle ground." Leave buffer zones between metric thresholds so the player never guesses. — [80.lv](https://80.lv/articles/defining-environment-language-for-video-games/)
- [dev] Shape language: rectangular shapes read as usable, round shapes as lacking affordance, diagonal or pointed shapes as danger or denial. — [80.lv](https://80.lv/articles/defining-environment-language-for-video-games/)
- [dev] Playtest result on Uncharted 4: artists removed small rock cracks because they made nearby handholds harder to read. One unusable ladder in a game where ladders work breaks trust. — [80.lv](https://80.lv/articles/defining-environment-language-for-video-games/)
- [dev] Consistent colour and shape form a "trust contract". Denied routes need a believable reason, and both should be in the blockout so they are playtested. — [Shaver slides](https://www.slideshare.net/slideshow/dshaverinvisibleintuitiondirectorscutpptx/258716962)

**Gates, valves and chokepoints**
- [craft] Hard gate: stops progress until something is done. Soft gate: slows the player briefly. Valve: closes behind the player (ledge drop, collapse, slide, crawlspace), which keeps them moving forward and allows loading and unloading. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)
- [craft] A vista with a one-way entrance (short drop or airlock door) lets the player read the fight from out of range, then commits them. If playtesters ignore the vista, put resources there, smooth the route into it, or hide the arena entrance with a U-turn. — [Level Design Book, encounter](https://book.leveldesignbook.com/process/combat/encounter)
- [critic] Gears of War, "Knock Knock": hard-gated entry, a dog-leg corridor with two 90-degree corners to keep sight lines short, then a bowl with a fountain landmark and deliberately asymmetrical ends so the player can tell them apart. — [Game Developer](https://gamedeveloper.com/design/the-art-of-war-gears-of-war---knock-knock)
- [measured] Hullett's Half-Life 2 mod study (39 participants, five levels each): chokepoints reliably changed pace, raising it when enemies held them and lowering it when the player did. Contrary to the designers' intent, they tended to lower tension. — [Hullett dissertation, UC Santa Cruz](https://escholarship.org/uc/item/1m25b5j5.pdf)

**What has been measured about guidance**
- [measured, excerpt] Marples, Gledhill and Carter (I3D 2020): 134 participants across thirty similar virtual mazes varying light, spatial audio and landmarks. Spatial audio and subtle lighting each affected navigation, and cues interacted and competed. — [University of Huddersfield record](https://pure.hud.ac.uk/en/publications/the-effect-of-lighting-landmarks-and-auditory-cues-on-human-perfo/)
- [measured] Gómez-Maureira et al. (CHI PLAY 2021): 254 participants in a 3D open-world game. Level patterns increased exploration, but the effect depended on whether there was an explicit goal or payment. Trait curiosity did not predict exploration. — [TU Delft repository](https://repository.tudelft.nl/record/uuid:987f5a6c-3e37-403a-8c1c-13f99aa3ba59)
- [measured, excerpt] The four patterns tested were: overcoming extreme points (high places), resolving visual obstructions, out-of-place elements, and understanding spatial connections. — [CHI PLAY paper](https://liacs.leidenuniv.nl/~plaata1/papers/_CHIPlay21__Shinobi_Valley.pdf)

**Limits and disagreement**
- [craft] The Level Design Book rates landmarks at 35–60% certainty, lighting at 40%, signs at 40%, ground composition at 55% and breadcrumbs at 70–93%, and states these are "non-scientific estimates". Do not present them as data. — [Level Design Book, wayfinding](https://book.leveldesignbook.com/process/blockout/wayfinding)
- [craft] The same page rejects the idea of "guiding the player" (players guide themselves) and says no aid guarantees behaviour. — [Level Design Book, wayfinding](https://book.leveldesignbook.com/process/blockout/wayfinding)
- [dev, excerpt] Evan Hill (ex-Naughty Dog) says the team turned navigation techniques down in part of The Last of Us Part II so players would not feel railroaded onto a golden path. — [GMTK interview subtitles](https://amara.org/subtitles/TKgjQjyu5l6g/en/1/download/Last%20of%20Us%20Part%20II%20Designer%20Breaks%20Down%20the%20Games%20Best%20Level.en.vtt)
- [craft] Start subtle and add obvious help only where tests show it is needed; heavy signposting makes a world feel like a theme park. — [Unity](https://unity.com/blog/level-design-basics)

### Inferences
- A usable rule: at every decision point, the critical route should win on at least two independent cues (for example light plus opening size). This follows from the finding that cues compete and that none is reliable alone.
- Side pockets can use the same language at lower strength: a smaller opening, dimmer light, one out-of-place object.
- One level-wide landmark, seen about three times (far, mid, underfoot), is a cheap spine for a longer level and doubles as foreshadowing of the finale.

### Gaps
- Shaver's agenda lists gates and valves, leading lines, pinching, framing and god rays, but the readable copy had no content for those slides.
- Marples' thesis, which aims to find the light levels at which guidance starts to work, was blocked to automated access. No threshold is reported here.
- No study was found that measures guidance cues in a third-person shooter with combat pressure.

## 2. How do linear levels gain depth without becoming corridors?

### Takeaway
Keep one critical path but fold it: loop it back past known places, split it briefly and rejoin it, stack it vertically, and show later places early. Changing a space before the player returns is what separates a good revisit from backtracking.

### Cited Findings

**Loops and rejoins**
- [craft] A loopback layout is a linear progression that returns on itself. It keeps high designer control and low player indecision while feeling less linear than it is. The risk is that over-convenient loops feel contrived. — [Level Design Book, typology](https://book.leveldesignbook.com/process/layout/typology)
- [craft, excerpt] Valve's wiki says loops partly mask the intended path, make a level feel more open and can save build time. — [Valve Developer Community](https://developer.valvesoftware.com/wiki/Loops_(level_design))
- [craft] "a dead end says 'Stop!' while a loop says, 'Go!'" Backtracking through a loop feels like progress because the player chooses between onward and back (Gregory Campbell, 2015). — [Game Developer](https://www.gamedeveloper.com/design/loopy-design-encourages-longer-play-sessions)
- [critic] In the original Zelda overworld, only 4 of 120 screens have a single exit, not counting secret exits. — [Game Developer](https://www.gamedeveloper.com/design/loopy-design-encourages-longer-play-sessions)
- [craft] Looping a level reduces pointless walks back through cleared areas. Shortcuts can be as cheap as a rope back to the entrance. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)
- [craft] Warning from the same source: Valve reportedly cut a looping cave section from Half-Life 2 after a playtester went round it for about 30 minutes. Look-alike spaces hide the fact that you have returned. The fix is a distinctive small landmark at each split. (Second-hand; the original Valve statement was not located.) — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)

**Shortcuts and hubs**
- [critic] Demon's Souls 1-1 flows around its main gate, where the boss sits, and two shortcuts open back toward it, the first after a few minutes of play (Josh Bycer, 2014). — [Game Developer](https://www.gamedeveloper.com/design/training-day-in-the-souls-series)
- [critic] Undead Burg is often praised for shortcuts, but Bycer counts "only one real shortcut" there. One well-placed shortcut may be enough. — [Game Developer](https://www.gamedeveloper.com/design/training-day-in-the-souls-series)
- [craft] Hub-and-spoke gives a unifying identity and a calm pacing beat, but the hub must change on each visit or it reads as backtracking. Example: BioShock's Medical Pavilion. — [Level Design Book, typology](https://book.leveldesignbook.com/process/layout/typology)
- [critic] Medical Pavilion shows the exit early, locked, with the key held by the boss. The player explores most of the level to earn it, with optional side areas that hold supplies. — [Hullett dissertation](https://escholarship.org/uc/item/1m25b5j5.pdf)

**Verticality**
- [dev] Hidetaka Miyazaki says he prefers players to "climb" into areas and feel verticality when moving between them (March 2016). — [Geek Culture](https://geekculture.co/close-up-with-hidetaka-miyazaki-director-of-dark-souls-iii/)
- [craft] Restraint matters: more verticality is not automatically better, random steps and platforms hurt, and many mechanics need large flat floors. — [Level Design Book, flow](https://book.leveldesignbook.com/process/layout/flow)
- [craft] Layered combat spaces beat flat ones, but limit perches so the player cannot clear everything from one spot: make it a poor place to fight, bring reinforcements in behind it, or put some enemies out of its reach. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)
- [measured, excerpt] A 2026 SMU thesis built a Dying Light level testing four ways to make players use height. All four helped; cover placement and enemy density were the most consistent, ahead of supplies and ranged pressure. — [Lin, SMU](https://scholar.smu.edu/guildhall_leveldesign_etds/32)
- [craft] "Split level" pattern: a corridor with an upper and a lower route. It allows different strategies and raises pace as the player switches. The parameters are height difference, openness between levels and number of links. — [Hullett dissertation](https://escholarship.org/uc/item/1m25b5j5.pdf)

**Side pockets and branches**
- [craft] Hidden areas sit just off the main route; difficulty of access should be proportional to the reward, and too strong a reward upsets the level's balance. — [Hullett dissertation](https://escholarship.org/uc/item/1m25b5j5.pdf)
- [craft] Frequent small branches and even "pointless" paths reduce the feeling of linearity, but routes must feel different; if every approach plays the same the choice is empty. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)
- [craft] About 3–6 visible points of interest is contrasted with 20, which is said to cause choice overload. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)
- [dev] Naughty Dog's Ricky Cambier (2016): open exploration in Uncharted 4 is used at specific points where the story's pacing suits it, not constantly, and optional conversations reward it. — [DualShockers](https://www.dualshockers.com/uncharted-4-lead-designer-talks-ps4-exploration-levels-driving-the-future-and-much-more/)

**Revisiting changed spaces**
- [dev] Bungie reused at least three or four Halo: Combat Evolved environments, "played through backwards and modified a little bit" (Marcus Lehto). For the second Pillar of Autumn visit, Paul Bertone describes cracking the initial geometry open so it looked and felt different "in almost no time". — [Vice oral history](https://vice.com/en/article/the-complete-untold-history-of-halo-an-oral-history)

**Breaking the arena–corridor rhythm**
- [dev] Hugo Martin (id Software) on Doom (2016): "We got criticized that [Doom 2016] was just too many arenas and hallways" (June 2019), and "hallways are not so great"; some players found its third act repetitive (January 2020). — [Game Informer](https://gameinformer.com/preview/2019/06/14/id-talks-mod-support-integrating-more-traversal-and-the-controversial-neon-ui); [Game Developer](https://www.gamedeveloper.com/design/q-a-evolving-the-combat-design-of-id-software-s-i-doom-eternal-i-)
- [dev] In Doom Eternal, id put enemies between arenas as well as in them, and added dash, climbing and swinging to the connecting spaces. Martin rates the fights between arenas as good as the arenas, "if not better". — [Shacknews](https://shacknews.com/article/116635/hell-razer-the-making-of-doom-eternal?page=6)
- [dev] Each level follows three acts: "something cool in the beginning, something new in the middle, and something fantastic at the end." — [Shacknews](https://shacknews.com/article/116635/hell-razer-the-making-of-doom-eternal?page=6)
- [dev] On Marvel's Spider-Man, designer Shane McCloskey aimed for "5-6 mini combats vs one big arena brawl" to move the player through the whole space, with each new wave starting halfway through the current one. — [80.lv](https://80.lv/articles/game-design-lessons-from-marvel-s-spider-man)

### Inferences
- A pattern a small team can repeat per level: (1) see the finale from the start; (2) go out through new rooms; (3) come back through the first room at another height or in a changed state (flooded, dark, broken open, new enemy type); (4) open a shortcut there; (5) leave by the exit that was visible but locked at the start.
- One room used in two states adds a beat at less cost than a new room. The Halo evidence suggests this works when the direction of travel and the geometry change, not only the enemies.
- Rejoin branches quickly and make them differ by one clear trait: height, range, stealth, or risk for reward.

### Gaps
- No developer source was found for FromSoftware's shortcut method; those points are critics' readings.
- Direct developer commentary from Arkane on reusing or folding space could not be read (the NME Deathloop interview was blocked).
- No study compares looped and straight versions of the same action level.

## 3. What space metrics are published, and how should they be derived?

### Takeaway
There is no published standard for third-person games. The few real numbers are Naughty Dog's cover and ledge heights and a handful of teaching guides, so the reliable method is to derive sizes from the character's own speed, dodge, camera and weapon range, then test them in a metrics room.

### Cited Findings

**Published numbers**

| Item | Value | Source and status |
|---|---|---|
| Low cover height | 0.9–1.25 m, with nothing similar allowed 0.5 m above or below | Uncharted, Schatz [dev] — [80.lv](https://80.lv/articles/defining-environment-language-for-video-games/) |
| Cover classes, as re-reported | High 1.75 m or more; low 1.0–1.25 m; not cover 0.5 m or less | [Level Design Book, cover](https://book.leveldesignbook.com/process/combat/cover), citing Schatz. **Conflicts** with 80.lv on the lower bound (1.0 against 0.9 m) |
| Ambiguous cover height | Around 1.5 m: low cover may behave as high cover and block peeking or vaulting | [craft] — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic) |
| Ledge reach | Up to 3.5 m; no climbable-looking edges from 3.25 to 4 m | Uncharted, Schatz [dev] — [80.lv](https://80.lv/articles/defining-environment-language-for-video-games/) |
| Walkable surface | Over 1.0 m in length and width, slope under 30°, nothing built between 30° and 45° | Uncharted, Schatz [dev] — [80.lv](https://80.lv/articles/defining-environment-language-for-video-games/) |
| Hall or room width and height | About 2.7–3.6 m | [craft] — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic) |
| Main path / side path width | About 5 m / about 3 m | [craft] — same document |
| Minimum gap between cover | About 2–3 m | [craft] — same document |
| Cover spacing in one exercise | 2 m, in a 30 × 30 m space with 5 enemies | Max Pears [craft] — [Game Developer](https://www.gamedeveloper.com/design/engaging-level-design-for-combat-pt-2) |
| Minimum hall width | 2.0 m (Unity), 1.5 m (Unreal); at least twice the player's width, and still feels narrow | General, not third-person [craft] — [Level Design Book, metrics](https://book.leveldesignbook.com/process/blockout/metrics) |
| Door size | 1.25 × 2.5 m (Unity), 1.1 × 2.2 m (Unreal); narrower than the hall | General [craft] — [Level Design Book, metrics](https://book.leveldesignbook.com/process/blockout/metrics) |
| Third-person hall, solo project | 5 m felt "too constricting" for the camera; settled on 12 m. Minimum doorway 3 m | Corey DeLorenzo [craft], for a stealth game with a 1 m tall player character — [blog](https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics) |
| Weapon range bands | Close up to 256 units, medium up to 1024, long 2048 | Team Fortress 2 community analysis, first-person multiplayer — [Level Design Book, metrics](https://book.leveldesignbook.com/process/blockout/metrics) |
| Enemies engaged at once | No more than 3–4 across the "Knock Knock" encounter | Gears of War [critic] — [Game Developer](https://gamedeveloper.com/design/the-art-of-war-gears-of-war---knock-knock) |

**Camera and scale**
- [craft] Real-world proportions feel cramped in games, and third-person cameras usually need more ceiling height. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)
- [craft] In close combat, avoid objects that block the camera and waist-high walls that interrupt movement; arenas are usually open and flat, and faster games tend to have larger arenas (Bart Vossen, 2015, with interviewed designers). — [Game Developer](https://gamedeveloper.com/design/level-design-for-melee-combat-systems)
- [dev] Hugo Martin says Doom Eternal's levels had to get bigger to fit the faster player, "otherwise, you're banging up against the walls". The balance: "Too big, you actually feel slow. Too small, you're frustrated" (January 2020). Speed sets size, not the reverse. — [Game Developer](https://www.gamedeveloper.com/design/q-a-evolving-the-combat-design-of-id-software-s-i-doom-eternal-i-)

**Cover and sight lines**
- [craft] Less cover is usually better. Leave enemies partly exposed or players will not notice them, and avoid maze-like tall cover because it hurts flow and wayfinding. — [Level Design Book, cover](https://book.leveldesignbook.com/process/combat/cover)
- [craft] Define each weapon's effective range first, then build spaces for it. Put cover at doors so players do not walk into fire. — [Game Developer](https://gamedeveloper.com/design/level-design-for-combat)
- [craft] Leave a "no man's land" between fronts and do not offer flanking routes immediately. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)

**Arena size and feel**
- [measured] In Hullett's levels the large arena with light resistance and little cover was the only one that clearly raised pace; smaller size or heavier resistance lowered it. Larger arenas appeared to raise tension more. Arenas had no clear effect on challenge, so they are a poor tool for tuning difficulty. Only three arenas were tested. — [Hullett dissertation](https://escholarship.org/uc/item/1m25b5j5.pdf)

**How to derive metrics**
- [craft] Build a metrics "zoo" or gym of halls, rooms, gaps and heights; playtest it for use and for feel; retest after every change to movement. — [Level Design Book, metrics](https://book.leveldesignbook.com/process/blockout/metrics)
- [craft] DeLorenzo set player speed early, tested it too little and had to revise the level several times as a result. Freeze movement before building. — [blog](https://coreydelorenzo.squarespace.com/designblog/2019/6/22/level-design-metrics)
- [craft] Do not place an impossible jump just past the possible distance (3.15 m when the jump is 3 m); exaggerate it so it reads as impossible. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)

### Inferences
Starting formulas, all unpublished and to be tested. Let **S** be run speed (m/s), **D** dodge distance (m), **W** body width (m), **R** the main weapon's effective range (m), **T** the seconds of enemy fire a player can survive in the open.

| Space | Starting formula | Reason |
|---|---|---|
| Travel corridor | at least 2W, and wide enough for the camera at its normal distance | The published minimum is 2W; the camera usually asks for more |
| Combat corridor | at least 2D + W | The player can dodge either way without hitting a wall |
| Main against side opening | 2 : 1 | Pears' readability rule |
| Gap between cover | at most S × T, and at least 2–3 m | A dash should be risky but survivable |
| Small arena, short side | about 2R for close-range weapons, or 4D, whichever is larger | Room to retreat a full weapon range and to chain dodges |
| Longest sight line in a fight | about R, longer only for vistas or a named sniper | The player should not be hit from where they cannot answer |
| Vista onto a fight | beyond enemy attack range | Matches the "vista with one-way entrance" pattern |
| Empty walk | log it in seconds (length ÷ S), not metres | Makes levels with different speeds comparable |

- Illustration only: with S = 5 m/s, D = 4 m, W = 0.8 m, a combat corridor is about 9 m wide and a small arena at least 16 m on its short side. That fits DeLorenzo's rejection of a 5 m hall and sits well above the 2.7–3.6 m guide figure, which suits travel, not fighting.
- Of the two cover figures, the 80.lv one is closer to the source because Schatz wrote that article.

### Gaps
- No published arena dimensions were found for Gears of War, God of War, Uncharted or Spider-Man. Ketul Majmudar's Spider-Man combat-space study may contain some, but the original post was blocked.
- No published third-person sight-line lengths, and no cover-gap rule expressed in seconds, were found.
- No source ties dodge distance to corridor or arena width; those formulas are inference.

## 4. What goes wrong when levels are scaled up?

### Takeaway
The best-documented failures are repeated rooms that become hard to navigate, content stretched past its ideas, and size without a reason. Developers who made spaces bigger also capped play time and added variety between fights, not floor area.

### Cited Findings

**Length**
- [dev] id Software (January 2025): the team found that filling very long levels with everything they wanted was "just not fun for the player". Doom: The Dark Ages levels are shorter than Doom Eternal's DLC stages, some of which take an hour or more. — [ESPN](https://africa.espn.com/gaming/story/_/id/43523727/doom-dark-ages-preview)
- [dev] Hugo Martin (February 2025) puts the sweet spot at about an hour, "no more", while calling the spaces the largest the studio has made. Size and duration were set separately. — [GamingBolt, citing Edge via GamesRadar](https://gamingbolt.com/doom-the-dark-ages-will-feature-the-largest-spaces-id-software-has-ever-made)
- [craft] One compilation puts many action-adventure levels at 30–50 minutes, average about 40 (citing Titanfall 2, Doom Eternal, Uncharted 4, Arkham Asylum), with about 3 minutes as an example target for one combat section. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)

**Repeated rooms**
- [excerpt] Halo's "The Library" is widely described as confusing and repetitive. — [Halopedia](https://www.halopedia.org/Special:MobileDiff/1420910...1622343)
- [dev, excerpt] The remake team's stated aims for it are "better wayfinding, navigation, and diversity in enemy encounters". — [GamesRadar](https://www.gamesradar.com/games/halo/24-years-later-halos-most-infamous-level-is-getting-fixed-as-the-remake-devs-try-to-bring-better-wayfinding-navigation-and-diversity-in-enemy-encounters-to-the-library)
- [excerpt] They also say each space and encounter is now "visually distinct". — [TechRadar](https://techradar.com/gaming/the-original-code-is-in-this-game-halo-campaign-evolved-executive-producer-says-some-level-layouts-have-been-redesigned-to-avoid-repetiveness-but-you-are-playing-the-dna-of-the-original-game)
- [dev] Dragon Age II: Mike Laidlaw explained that the team had more stories and encounters than it could build unique levels for, so "we made the call to re-use some of the caves and other levels." — [GameBanshee, quoting Game Informer](https://www.gamebanshee.com/news/102387-dragon-age-ii-interview-v15-102387.html)
- [excerpt] The reused assets were widely criticised. — [Wikipedia](https://wikipedia.com/wiki/Dragon_Age_2)
- [critic] Areas that all look alike make exploration feel pointless. — [Game Developer](https://gamedeveloper.com/design/my-insight-on-how-level-flow-is-applied-in-games-like-uncharted-4-the-last-of-us)

**Backtracking and padding**
- [craft] If a level does send players back, the design must support their mental map with landmarks, or they get lost and frustrated. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)
- [craft] Padding means stretching the same activity. A counter-example breaks each 10-level chapter with a different challenge and rewards every level (Josh Bycer on Plants vs. Zombies, a different genre). — [Game Developer](https://www.gamedeveloper.com/design/pacing-problems-in-game-design)

**Empty or oversized space**
- [dev] Snapback, a small Unity game (different genre): levels were "too large for the game play loop"; Level Two had much open space, was bogging down the engine and "starting to get boring". The team replaced three large levels with seven shorter ones, each teaching one mechanic, which cut walking time, and built them from 15 modular rooms and hallways. — [Snapback devlog](https://shadowlightgaming.itch.io/snapback/devlog/544941/the-level-design-of-snapback)
- [craft] Track intensity, variety and time at three scales (moment, encounter, level). Under the peak-end rule a slow level can still be remembered well if its peak and ending are strong. — [*In Pursuit of Better Levels*](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)

**Cuts, testing and cost**
- [dev] Horizon Forbidden West's "Death's Door" lost its underwater labs section, partly because playtesters rated the setting very poorly. The team kept one underwater hallway, sized to the oxygen meter's maximum: a corridor length derived from a mechanic. — [Game Developer](https://www.gamedeveloper.com/marketing/take-a-peek-inside-the-level-design-process-of-horizon-forbidden-west)
- [measured] Hullett's team shortened many of its test levels after the pilot, because each death restarted the level and long levels multiplied the cost of dying. — [Hullett dissertation](https://escholarship.org/uc/item/1m25b5j5.pdf)
- [craft] Set pieces are expensive; one that can play out three ways costs about three times as much. Plan at least one per project and pick one you can finish. — [Level Design Book, pacing](https://book.leveldesignbook.com/process/preproduction/pacing)

### Inferences
- "Three times longer" is best budgeted as three times the distinct beats, not three times the floor. If current levels run a few minutes, tripling them still leaves them well under the 30–60 minutes discussed above. The likelier danger is thin content, not excessive length.
- A practical test for each added room: it must have at least one of a new enemy combination, a new use of height or cover, a changed return, a vista, a reward or a story beat. If it has none, cut it or merge it.
- Longer levels need checkpoints in proportion, since restart cost grows with length.
- Room uniqueness is a navigation need as well as an art one: give every room one feature that can be named in a few words.
- Reused modular kits are not the problem in themselves. The complaints concern repeated layouts and look-alike spaces.

### Gaps
- No postmortem was found that measures the effect of making an action level longer (completion, drop-off or ratings by length). The evidence is developer statements and criticism.
- No published limit exists for seconds of empty traversal; the Level Design Book poses the question without answering it.
- An original Halo developer is quoted in a headline saying "We shipped at least one level we shouldn't have" ([GamesRadar](https://www.gamesradar.com/original-halo-devs-reveal-how-much-had-to-be-sacrificed-to-create-the-iconic-shooter-we-shipped-at-least-one-level-we-shouldnt-have)). The speaker and level could not be read, so it should not be tied to The Library.
- No developer statement was found on God of War Ragnarök's Ironwood section, a common player complaint.
- Halo: Campaign Evolved coverage was only readable as headlines and excerpts, so its fixes are not described in detail.
