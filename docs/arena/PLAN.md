# The Banisher: arena prototype

Status, 25 December 2026: the arena is playable with four nightmares, six weapons, six cards that cast spells, music and sound effects, and a boss, the Marionette. Four waves lead to midnight, when the clock behind the arena summons it. Upgrades and a fight with the Clock itself are not built.

![The arena](reference/arena-key-art.png)

## The game in one paragraph

A patient's nightmare will not be talked down, so the banisher goes in armed. You fight on a round stone clock face floating in the painted sky, in third person, with six starlight weapons and six ability cards. Four waves of nightmares come, an hour each on the great clock behind the arena, and at midnight it lets the Marionette down. (Planned: one upgrade after each wave.) A run should take 5 to 10 minutes.

**The question the prototype answers:** is shooting plus cards fun for ten minutes in this painted world? Story, saves, other weapons and more arenas wait until the answer is yes.

## The loop

1. **Shoot** to fill **Lucidity**, a bar of 3 stars. Weak spots glow amber and fill it faster.
2. **Spend** Lucidity on a card at the right moment.
3. **Dodge** what you cannot shoot in time.
4. **Choose** 1 of 3 upgrades between waves. This is the RPG part.

All numbers below are first guesses to tune by playing.

## Cards

The hand is fixed: six cards, one button each, always the same place. In the levels two other cards can take the place of each (29 December 2026, [the first six](reference/new-cards/README.md) and [the second](reference/new-cards/second/README.md)); this page keeps the first six. Nothing is drawn at random. The director of Neon White took random draw out because it was not fun, and kept only the simplest abilities [1].

| Card | Key | Cost | What it does | Its limit |
| --- | --- | --- | --- | --- |
| **Lucid Sight** | Q | 1 star | Bullet time: for 5 s the nightmares and their shots move at 22% of their speed, and you at all of yours. | The cards you play and the time to reload do not get faster. |
| **Stand Tall** | C | 1 star | Instant 6.5 m shockwave around you: clears rings of sound, deals 18 damage, throws nightmares back and staggers them (slumps the Marionette for 2.4 s). | Short reach around you; hits once on cast. |
| **Embrace** | E | 2 stars | Two arms of starlight close around the nightmare you look at, within 9 m. After 1.25 s it is gone, whatever health it had left, and you get back 15 health. | One target, in plain sight. On the Clock it should work only on the bare heart. |
| **Weighted Blanket** | G | 2 stars | Heals 10 health, breaks the Marionette's snare and card lock, and for 6 s halves incoming damage, slows nightmares within 3.5 m to 55% pace, and boosts reload speed by 30%. | Defensive aura only; deals no damage. |
| **Guardian Angel** | F | 3 stars | She falls out of the sky where you look and lands 0.95 s later with a blow: 60 damage within 2.2 m, down to 30 at 5 m. Whoever is left is thrown back and staggers, the Pursuer too, and rings of sound are gone. | She needs a second to come. |
| **Collapse** | V | 3 stars | Opens a 5.5 m gravity rift where you look, pulling nightmares and clearing rings for 2.2 s (12 dps) before imploding for 48 damage within 2 m (22 at edge) and staggering survivors. Refunds 0.5 star on 2+ kills. | Needs 2.2 s to build up to the implosion. |

- You begin with 3 stars. Every point of damage you shoot fills 0.012 of a star, at a weak spot 0.015, and one shot at most 0.8.
- A card that cannot be played costs nothing.
- **The dodge is free** (Space): a step back, or to the side if you hold A or D, about 2.6 m in 0.36 s, and nothing can hurt you until it ends. Then 0.9 s before the next one. It is "Run" from the card game.
- Lucid Sight was planned as turning back time, and the Guardian Angel has the place of Stand Tall. The rules are in `src/arena/spells.ts`, the pictures in `scripts/arena/spells/`; `node scripts/arena-spells.mjs` films them.

**Upgrades, 1 of 3 after each wave:** *Make Peace* (Embrace also hurts everything within 3 m), *Longer Sight* (Lucid Sight lasts 7 s), *Seventh Star* (a seventh shot), *Slip Away* (two dodges in a row), *Open Heart* (weak spots fill twice as much), *Reshape* (the Guardian Angel leaves a slowing field).

## Weapons

![Weapons](reference/weapons-sheet.png)

Keys 1 to 6 or the mouse wheel change weapons, which takes 0.36 s. Each keeps its own shots. The numbers are in `src/arena/weapons.ts`.

| Weapon | Shots | Damage | Reload | Good for |
| --- | --- | --- | --- | --- |
| **The Lamplighter**, revolver | 6, one each 0.24 s | 10, double on a weak spot | 1.1 s | Weak spots at any distance |
| **The Crescent**, scattergun | 2 | 9 grains of 6, half as much again on a weak spot; full to 4.5 m, a quarter from 12 m | 1.3 s | Up close: it throws back and breaks attacks |
| **The Telescope**, rifle | 1, loads itself | 45, double on a weak spot | 1.25 s | Rows and the Pursuer: it goes through everybody in line and through his iron, and aiming zooms in |
| **The Nightlight**, carbine | 24, one each 0.09 s | 4, 1.75× on a weak spot; full to 7 m, a quarter from 16 m | 1.35 s | Rapid suppression and packs of Teeth at close to mid range |
| **The Favorite Toy**, star-cannon | 4, one each 0.55 s | 22, 1.5× on a weak spot, plus 2.6 m concussive splash burst | 1.45 s | Clustered nightmares and breaking attacks with heavy knockback |
| **The Mirror**, prism focus | 5, one each 0.34 s | 16, 2.25× on a weak spot; bounces up to 2 times to nearby nightmares | 1.2 s | Precision weak-spot hits that ricochet across nearby enemies |

## Monsters

Four monsters, each asking the player for something different. All come from cards the game already has.

| Monster | Card | Asks you to | Health | Attack and its warning | How it is built |
| --- | --- | --- | --- | --- | --- |
| **The Intruder** | Shadow Intruder | Keep moving | 40 | Slash, 0.6 s with both arms up | Easy. No legs; hood, body, two arms, a trailing hem. `shadowCustomer()` already has the hood and coat shapes. |
| **The Ringing Phone** | the Ringing Phone (Mariam) | Look up, choose targets | 30 | Ring of sound, 0.9 s with the handset shaking | Easiest. Stiff body and handset, and a cord on a curve. |
| **The Crumbling Teeth** | Crumbling Teeth | Handle a crowd | 10 each, packs of 4 | Leap, 0.4 s crouched with jaws open | Medium. Two stiff jaws and six two-part legs. |
| **The Pursuer** | The Pursuer | Dodge, then get behind it | 200, takes 40% from the front | Charge, 1.0 s with arms crossed. If it misses, it kneels for 2.5 s with its back open. | Hardest. Two legs, so it uses the people's skeleton at 1.5 scale. |

| Model sheet | Animation board |
| --- | --- |
| ![Intruder](reference/intruder-sheet.png) | ![Intruder poses](reference/intruder-board.png) |
| ![Phone](reference/phone-sheet.png) | ![Phone poses](reference/phone-board.png) |
| ![Teeth](reference/teeth-sheet.png) | ![Teeth poses](reference/teeth-board.png) |
| ![Pursuer](reference/pursuer-sheet.png) | ![Pursuer poses](reference/pursuer-board.png) |

**One colour rule:** gold is yours, ember red is a threat, amber is where to shoot.

**Fair crowds:** at most two monsters attack up close and one from afar at any time. The others circle and wait [a].

The run begins at eight on the great clock that stands behind the arena, and every wave is an hour: the short hand goes on by one, the long hand once around. The rules are in `src/arena/waves.ts`.

| Hour | What comes, in this order | At once | What it teaches |
| --- | --- | --- | --- |
| Eight | 8 Intruders | 3 | Aim, dodge |
| Nine | 9 Intruders, 3 Phones | 5 | Choosing targets |
| Ten | 15 Teeth, 4 Intruders, 3 Phones | 7 | The Crescent, Guardian Angel |
| Eleven | 8 Intruders, 6 Teeth, 2 Phones, 2 Pursuers | 6 | Weak spots, Embrace |
| Twelve | The Marionette | 1 | Everything |

After each wave the clock strikes, and you get 25 health and a star back. After the fourth it strikes twelve: a scene of 12.5 seconds in which the clock opens and the Marionette is let down on strings from its heart (Space skips it). You begin that fight whole and loaded, and if you fall there you try again from midnight. `scripts/arena/midnight/` holds the clock and the scene; `node scripts/arena-midnight.mjs` films them. The painted storyboard is `reference/midnight-board.png`. The clock keeps time through the waves: its storm thickens, and a black sun appears after ten. When the Marionette falls, the clock breaks and dawn comes. The Marionette itself breaks down at 70% and 35% of its health: strings tear, an arm goes limp, cracks glow.

A simulated player who answers 9 of 10 attacks loses about 75 health in all four waves and one who answers fewer than half reaches midnight in 7 of 16 runs; the waves take about three minutes. The choice of upgrades between waves is not built.

Monsters rise at the rim, never within 6 m of you, one second after a red glow shows where.

## The boss: the Marionette

![Flat view](reference/views/marionette/front.jpg)

From the card `fear_marionette`: a 4 m puppet of cracked porcelain, wood and silver, hung on red strings from a brass cross. It comes at midnight, and the button "Straight to midnight" leads there at once. The rules are in `src/arena/marionette.ts`, the model in `scripts/arena/creatures/marionette.ts`, its warnings and strings in `scripts/arena/marionette/`; `node scripts/arena-boss.mjs` films any attack.

| Attack | Warning | What it does | Way out |
| --- | --- | --- | --- |
| **Sweep** | 0.95 s | Its left arm mows from its left to its right, 4.6 m far. 18 damage. | Step back, or stand behind it |
| **Drop** | 1.95 s | The strings snatch it out of sight, and it falls on the ring that follows you. 26 damage within 2.9 m. | Leave the ring late: it stops following 0.4 s before |
| **Flying hand** | 0.95 s | Its right hand flies up to 11 m, hangs there and comes back. 16 damage each way. | Step aside and stay there; a tall pillar stops it |
| **Needle strings** | 0.85 s each | Three rows of strings stab down across the floor. 12 damage each. | Stand between the red lines |
| **Noose** | 0.85 s | Drags you in for 1.3 s and locks your cards for 4 s. 6 damage. | A tall pillar, or tear loose with a dodge |
| **Whirl** | 0.85 s | Spins after you for 2.4 s, 2.4 m wide. 14 damage each time it catches you. | Lure it into a pillar: it winds itself up and hangs slack for 4.6 s |

- 1800 health. It begins with four of the attacks; from 70% on it has all six, and from 35% on it is faster and hardly waits. Each time strings snap, it hangs slack for 4.2 s and you get 25 health back.
- The light in its broken skull is the weak spot. It hangs within easy reach whenever it is slack.
- Guardian Angel does two and a half times her damage and knocks it slack. Embrace only works while it hangs slack, and then takes 250.
- A hit on it gives only a third of the usual stars, and grains of the Crescent do 60%: a simulated player beat it in half a minute without that.

## Another boss: the Clock

It has a model, but no rules yet.


![The Clock](reference/clock-sheet.png)
![The Clock's attacks and phases](reference/clock-board.png)

It suits the game for two reasons. It fights with time, as you do, and it is made only of stiff parts: rings, hands, heart and pendulum. The torn cloth is the one thing that has to bend.

| Phase | Health | What it does | What you do |
| --- | --- | --- | --- |
| **Tick** | 100–66% | Swings the scythe low (1.1 s warning) and throws gears | Dodge. After three swings the scythe sticks in the ground and the heart is bare for 4 s. |
| **The Hands** | 66–33% | Lies flat over the arena; its two hands sweep round at different speeds | Follow the gaps and dodge through a hand. The hands cross and jam: the heart is bare. |
| **Turned Back** | 33–0% | Uses all of it, breaks stones out of the rim, and turns blue to take back the health it lost in the last 5 s | Hurt the heart enough within 2 s to stop it. |

Between phases it leaves reach for a few seconds while two or three Intruders come, so nobody can hold it in place and skip its attacks [b].

## The banisher

![The banisher's poses](reference/banisher-board.png)

Walking, running, stopping and the camera exist. New: aiming with the upper body while the legs walk any way, recoil, reload, dodge, and a hand raised for a card. `pose.ts` already takes hand positions from outside (`rest: "act"`), which gives the arms a start for the aim.

## How it is built

**Its own page first.** `scripts/arena.html`, a development page like `scripts/town-lab.html`, outside the release build. The card game and the campaign do not change until you like it.

| Part | Decision | Why |
| --- | --- | --- |
| Game logic | Own folder `src/arena/`, no DOM or three.js, 60 fixed steps a second | Runs in tests, and a fight plays out the same every time |
| Drawing | `scripts/arena/`, opened by `scripts/arena.html`; start it with `node node_modules/vite/bin/vite.js --config scripts/arena/vite.config.ts` | A test keeps three.js inside the town's folder, and the prototype stays out of the release |
| Models | One file per creature in `scripts/arena/creatures/`, animated by code; look at them in `scripts/arena-workshop.html` | They can be tested, and need no other program |
| Where a shot counts | `src/arena/shapes.ts`, measured on the models in every act. After changing a model, run `scripts/arena/shapes.test.ts` with `WRITE_SHAPES=1` | The weak spot moves up to 1.3 m during an act, and a fixed one would be missed |
| Sound | `scripts/arena/sound/`; how it was made is in [EFFECTS.md](sound/EFFECTS.md) and [MUSIC.md](sound/MUSIC.md) | A new file needs a restart of the server |
| Aim | Trace from the camera through the crosshair, then from the muzzle to that point, about 7 m far | Monday Night Combat did this; tracing from the barrel alone makes the crosshair lie [2] |
| Player's shots | Hit at once, with a drawn streak of light. A near miss counts a little in your favour. | Simple, and it feels quick [3] |
| Monsters' shots | Travel, 9 m/s | You can see and dodge them |
| Hits on monsters | Spheres and capsules. The arena is a circle and a few posts, so no new library. | A collision library only pays off with detailed scenery |
| Feel | Flinch, stagger and fall of each monster first; flashes, sound and shake after | Naughty Dog's weapon designer says feel is almost entirely hit reactions [3] |
| Bullet time | Only the nightmares' steps get shorter (`paceOf` in `src/arena/cards.ts`); music and their sounds drag along | He, his weapon and the cards keep their own time |
| Legs of the Teeth | Feet planted ahead of the body, two-part legs solved directly, flat ground so no rays | The method is proven, also in three.js [4] |

### What the current renderer cannot do yet

Read in the code, not measured:

1. **Moving monsters need their own paint.** The town's strokes are fixed to places in the world, so they would slide over anything that moves. The people's shader fixes them to the body, and the monsters need the same.
2. **`prop()` is too slow for a wave.** It moves every corner on the processor each time. Monsters need one matrix per stiff part, moved on the graphics card.
3. **Only 8 soft shadows** fit at once (`uFeet[8]`). A full wave needs about 12.
4. **The camera looks only at the town's walls** (`followShot`). It has to take the arena's.
5. **He is slow for a shooter**: 3.3 m/s at a run. The arena needs about 4.8, and the stride has to be checked at that speed.

## Build order

Each step ends in something you can play or look at.

| # | Step | Done when |
| --- | --- | --- |
| 1 | **Grey arena**: round floor, camera, aim, revolver, dodge, plain blocks that chase you | Shooting blocks is fun for two minutes. **If not, we stop here and fix it.** |
| 2 | **First monster**: body paint and moving parts, the Phone and the Intruder with all their poses | 12 on screen at 60 frames a second on your computer |
| 3 | **Cards**: Lucidity, Embrace, Lucid Sight, Guardian Angel | You use each card without looking at the hand |
| 4 | **Waves and upgrades**, the Teeth, sound from what we have | Waves 1 to 3 play through |
| 5 | **The Pursuer** | Wave 4 plays through |
| 6 | **The Marionette**, three phases, as the last wave | A full run from start to end |
| 7 | **Tuning**: gamepad, health and damage numbers | Three people have played it |

Step 1 should wait for, or start from, the uncommitted run animation in the working folder: it changes `motion.ts` and `pose.ts`, which the arena builds on.

## What the pictures got wrong

For whoever models from them. Sheets are for design and colour; sizes come from flat views painted with the `model-3d` skill.

- **Intruder**: about seven cloth points where five were asked for. The crack covers most of the chest, which makes it too easy to hit: model it half as wide.
- **Phone**: the plug points another way in each view. The sixth pose has two plugs and no eye.
- **Teeth**: some poses show only four or five legs. It has six.
- **Pursuer**: iron on the forearms only, not on the shoulders. Kept, because it reads well.
- **Clock**: the scythe hangs in front in one view and behind in another, with an extra round weight. Take it as hanging behind, without the weight.
- **Banisher**: the dodge is a low run and not a dive, the revolver is missing in three poses, and he has two ghosts where three were asked for.
- **Arena**: for mood only. Its Intruders have legs, and a lantern hangs under the gun.

To paint one again: `REFERENCE_FOLDER=docs/arena/reference node scripts/build-campaign-reference.mjs <name>` (Git Bash). Prompts are in `reference/references.json`.

## What the research covers

The deep-research run read 24 sources and checked 25 claims; all 25 held up. Most rest on one source each.

**Checked**

1. [Neon White's director on cards](https://www.gamedeveloper.com/business/-neon-white-and-designing-for-player-creativity). Also: never ask for movement, shooting and card management all at once.
2. [Monday Night Combat on third-person aiming](https://gamedeveloper.com/design/opinion-adventures-with-guns-in-a-third-person-shooter)
3. [Naughty Dog, GDC 2024, The Last of Us Part II](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf)
4. [Johansen's locomotion thesis](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf) and [a three.js crawler](https://github.com/sneha-belkhale/procedural-ik-crawler)

**Read, but not cross-checked**

- a. Limits on how many attack at once: [Battle Circle AI](https://code.tutsplus.com/battle-circle-ai-let-your-player-feel-like-theyre-fighting-lots-of-enemies--gamedev-13535t), [the AI of Doom 2016](https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016-)
- b. [Boss battle design and structure](https://www.gamedeveloper.com/design/boss-battle-design-and-structure)

**Nothing solid found:** how strong a one-shot kill may be, whether to turn back only the player or everything, warning times, wave sizes, boss length, touch controls. Those parts are design judgement, and the prototype is how we find out.
