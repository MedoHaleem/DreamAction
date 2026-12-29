# Arena sound effects

Mono mp3 files at 44.1 kHz in `scripts/arena/sound/effects/`, built by `scripts/arena/sound/build-effects.py` together with its four dark-fantasy plug-in modules (`guns_ballistic.py`, `guns_arcane.py`, `impacts.py`, and `monsters.py`).
The 45 redone/new weapon, reload, and bullet-impact files (all 6 weapons, gun mechanics, and flesh/weak/stone/armor impacts) were ear-auditioned solo, A/B against the previous versions, and in rapid-fire and gun+impact combat stacks alongside measurement. The monster vocalizations, barks, death screams, and boss tells are redesigned in `monsters.py` (with WebAudio oscillator fallbacks removed from `scripts/arena/sound.ts` for `foe-bark-*` and `boss-tell-*`, and per-entity throttled pain cries wired in `scripts/arena/page.ts` and `scripts/levels/page.ts`). The older Marionette, spell, and midnight cues remain measurement-verified from the earlier pass.

## Rebuilding

```
python scripts/arena/sound/build-effects.py              all effects (core + plug-ins)
python scripts/arena/sound/build-effects.py shot fall    only names that start so
python scripts/arena/sound/build-effects.py --check      only measure
python scripts/arena/sound/guns_ballistic.py             rebuild only the 15 ballistic gun & mechanic files
python scripts/arena/sound/guns_arcane.py                rebuild only the 18 arcane/ordnance files
python scripts/arena/sound/impacts.py                    rebuild only the 12 bullet-impact files
python scripts/arena/sound/monsters.py                   rebuild and measure the horror monster files
python scripts/arena/sound/musicbox.py                   rebuild and measure the two tunes of the Music Box card
```

It needs python with numpy, ffmpeg and, for missing raw material, a signed in `fmusic`.
The raw performances are not in git. The script looks in `ARENA_SOUND_RAW` (or `dream-arena-sound-raw` in the temp folder) and downloads the clips by id; that costs no credits, but the clips must stay in the Flow Music library.
The same raw files give the same bytes. Loudness is the first number in each `@effect(...)` line; every layer has its gain in the `mix` call.

## The weapons and bullet impacts (dark-fantasy redesign)

All 6 weapons, their reloads/mechanics, and all 4 bullet-impact families (`hit`, `weak`, `stone`, `armor-deflect`) were redesigned in `guns_ballistic.py`, `guns_arcane.py`, and `impacts.py` around 17 fresh Flow Music (Lyria 4) dry foley recordings (`gun_*`, `ord_*`, `imp_*`) with zero fairy sparkles, chimes, cork-pops, toy springs, or sine lasers.

### Lamplighter (`shot-1..4`)

| Layer | Aim | Measured on the four finished files |
|---|---|---|
| Muzzle crack, whip & iron hammer bite | 1.1 to 8.2 kHz dry explosive snap + steel breech bite | onset 0.0 ms; 10 to 15% energy in 400–2k Hz and 5 to 8% above 2 kHz |
| Gritty black-powder barrel bark | 170 to 2800 Hz (`gun_revolver` + `gun_powder_bark` + swept gas burst) | above 250 Hz alone reaches -14.9 to -15.5 LUFS (3.1–3.8 dB under full band) |
| Chest thump & sub anchor | 43 to 235 Hz (`gun_blast_layer` mortar thump + phase-locked sub) | 62 to 74% energy below 150 Hz; visceral kick without lingering mud |
| Short dark stone-chamber tail | `gun_shotgun` filtered tail + dark powder air | 0.43 to 0.46 s total; 90% of energy by 132 to 155 ms (<= 200 ms target) |

- Peak -1.7 to -2.2 dB (`top = -3.7 dB` before MP3 encoding so hard dry cracks never overshoot -1.0 dB).
- Six shots at 0.24 s base cadence sum to 0.825 peak; six shots at 0.13 s upgraded rapid-fire stay crisp and un-muddied through `scripts/arena/sound.ts`'s soft limiter.
- Loudness hierarchy across combat: Telescope / Toy-burst (-9.8 LUFS) > Crescent (-10.4) > Toy Cannon (-10.6) > Lamplighter Revolver / Mirror (-11.8) > Cluster-pop (-12.5) > Nightlight Carbine (-12.8) > Weak-spot shatter (-13.2) > Constellation Arc (-14.0) > Mirror Bounce / Armor Deflect (-14.5..-14.6) > Flesh Hit (-15.5) > Stone Ricochet (-16.5) > Gun Mechanics & Reloads (-21.9..-23.5).

### All six weapons, and the angel's blow

Mean level in dB, of the finished files:

| File | First 50 ms | 150 to 400 ms | First 50 ms, only above 250 Hz | Loudest 400 ms LUFS | The same above 250 Hz |
|---|---|---|---|---|---|
| shot-1 | -4.7 | -16.7 | -8.1 | -11.8 | -15.3 |
| crescent-shot-1, -2, -3 | -4.9, -5.5, -5.0 | -11.6, -11.8, -11.4 | -6.7, -7.1, -7.9 | -10.4 | -13.0, -12.5, -13.6 |
| telescope-shot-1, -2, -3 | -5.8, -5.6, -5.4 | -8.4, -8.1, -8.4 | -8.8, -7.7, -7.8 | -9.8 | -13.9, -13.6, -13.6 |
| nightlight-shot-1 | -3.8 | -46.2 | -9.0 | -12.8 | -16.7 |
| toy-shot-1 | -5.3 | -8.5 | -8.7 | -10.6 | -15.4 |
| toy-burst | -5.2 | -8.2 | -8.4 | -9.8 | -13.7 |
| mirror-shot-1 | -5.5 | -16.5 | -8.6 | -11.8 | -15.5 |
| pursuer-slam | -6.2 | -7.8 | -17.6 | -10.0 | -19.3 |
| angel-land | -5.5 | -6.6 | -9.4 | -8.8 | -14.1 |

- The first 50 ms of every weapon hits hard, while class weight separates cleanly in the 150 to 400 ms sustain window: Nightlight drops off immediately (-46.2 dB, `e90` 66–72 ms) so 0.075–0.09 s rapid bursts stay razor-clean; Revolver and Mirror decay sharply (-16.5..-16.7 dB); Crescent roars wider (-11.4..-11.8 dB); Telescope and Toy Cannon/Burst hold cannon-grade sustain (-8.1..-8.5 dB).
- Heavy dry cracks gain 1.5–2.5 dB across LAME MP3 encoding, so the firearms use `top` ceilings of `-3.2` to `-4.3 dB` to keep decoded peaks cleanly below `-1.0 dB` with zero clipping.
- Simply added, two crescent shots 0.38 s apart peak at 0.90 of full scale, `angel-call` + `angel-land` at 0.85, and gun + impact stacks at 25 ms offset stay clean under `scripts/arena/sound.ts`'s bus compression and soft limiter.

## The monsters (dark horror redesign)

All arcadey monster vocalizations, death cues, and procedural WebAudio synth barks/tells are replaced by `scripts/arena/sound/monsters.py` (45 files across 17 families), built from 11 ear-verified Flow Music (Lyria 4) horror raw clips (`horror_*` / `mon_*`, listed in Raw material below) and ear-auditioned across all 17 families alongside measurement.

| Family | Takes | Role & wiring |
|---|---|---|
| `fall-1..4` | 4 | Monster death screams + collapsing body (replaces old `fall-1..2`) |
| `foe-pain-1..4` | 4 | Normal monster pain grunts/yelps/gasps on non-lethal body hit (`0.34 s` per-entity cooldown, `0.95` loud) |
| `foe-pain-weak-1..3` | 3 | Agonized horror shrieks on non-lethal weak-spot hit (`0.18 s` per-entity cooldown, `1.15` loud) |
| `boss-pain-1..3` | 3 | Cavernous boss pain bellows on weak-spot hit (`0.55 s` cooldown, `1.35` loud), normal boss hit (`1.1 s` cooldown, `0.85` loud), Marionette `tangled`/`slump`/`snap`, and level boss `piece`/`bar` breaks (`1.35` loud) |
| `foe-bark-alert-1..3` | 3 | Monster alert vocalization (MP3 replaces removed WebAudio synth in `scripts/arena/sound.ts`) |
| `foe-bark-answer-1..3` | 3 | Monster pack answer vocalization (MP3 replaces removed WebAudio synth) |
| `foe-bark-flank-1..3` | 3 | Monster flank vocalization (MP3 replaces removed WebAudio synth) |
| `boss-tell-sweep-1..2` | 2 | Boss sweep attack telegraph (MP3 replaces removed WebAudio synth) |
| `boss-tell-leap-1..2` | 2 | Boss leap/charge attack telegraph (MP3 replaces removed WebAudio synth) |
| `boss-tell-cast-1..2` | 2 | Boss cast/toll/wave telegraph (MP3 replaces removed WebAudio synth) |
| `windup-1..3` | 3 | Dark horror attack windup (replaces old single-take `windup`) |
| `rise-1..3` | 3 | Dark horror monster emergence (replaces old single-take `rise`) |
| `slash-1..3` | 3 | Dark horror claw/blade slash (replaces old single-take `slash`) |
| `pursuer-charge-1..2` | 2 | Pursuer charge roar (replaces old single-take `pursuer-charge`) |
| `teeth-chatter-1..2` | 2 | Teeth clacking horror tell (replaces old single-take `teeth-chatter`) |
| `teeth-bite-1..2` | 2 | Visceral bone-snapping jaw chomp built from real CC0 bone-cracking/snapping foley (replaces old single-take `teeth-bite`) |
| `phone-blast` | 1 | Dark horror rotary-phone sonic blast (replaces old `phone-blast`) |

- Pain cries are skipped for stone `"block"` enemies in the arena and for enemies already removed on a killing blow so the `fall` death scream plays cleanly without overlapping pain + death.
- `scripts/arena/sound.test.ts` asserts that every family above resolves to decoded `.mp3` buffers (never a synth oscillator fallback) and rotates across all takes.
- Run `python scripts/arena/sound/monsters.py` to rebuild and re-measure all 45 monster files.

## The Music Box card

Two tunes of one real music box, built by `scripts/arena/sound/musicbox.py` and only measured: nobody has listened to them yet.

| File | Length | What happens when |
|---|---|---|
| music-box | 6.5 s | ten beats of 0.495 s; **the last chord is struck from 4.8 to 5.1 s**, as the card ends, and rings out |
| music-box-waltz | 8.5 s | the whole phrase of fourteen beats, for The Last Waltz; **the last chord from 6.8 to 7.1 s** |

- Clip "Antique Music Box" (`d856f38c-1039-4746-8d02-6b601eb6bc0c`, Lyria 4, `--direct`, 29 December 2026), 3.23 to 10.85 s, then the chord on which the clip ends, from 91.97 s. Played two semitones higher: D major instead of C, and faster by as much.
- The prompt is in the script. It asked for a waltz; the clip counts in twos.
- Take 2 was not used: `8082e3fc-e9b1-4fbb-a8ca-ec8f529d0489`. Two takes cost 10 credits.
- The levels start the tune with the box and let its last chord ring. When a level starts anew, or another box is played, it breaks off (`tune` in `scripts/levels/things.ts`).

## The Marionette

Seconds inside each file; the moments of the attacks are those of `src/arena/marionette.ts`. The page starts the creak when an attack begins and the attack's own sound at its blow.

| File | What happens when |
|---|---|
| boss-rise | strings and winch creak from 0; five notes of a far music box at 0.1, 0.52, 0.98, 1.3 and 1.86 s; **it lands at 2.4 s** |
| boss-creak-1..3 | climbs from 0, loudest between 0.36 and 0.43 s, then stops as if held |
| boss-sweep | the arm is in front of him at 0.15 to 0.17 s, gone by 0.35 s |
| boss-up | the pull at 0, the air rises after it and is gone by 0.55 s |
| boss-land | the blow at 0, low end full at 0.05 to 0.35 s, limbs knock until 0.8 s |
| boss-hand | the joint pops at 0, the string whirrs, **pulled taut at 0.35 s**, when the hand is out |
| boss-strings-1..2 | chord and crack at 0, six strings within 25 ms |
| boss-snare | two turns of the noose, **thrown at 0.12 s** |
| boss-snared | zips shut from 0, **tight at 0.14 s**, choking from 0.2 to 0.6 s |
| boss-free | fibres tear from 0, the ping at 0.035 s |
| boss-whirl | from 1.6 to 7.2 turns a second, **last knock at 2.28 s** |
| boss-tangled | hits the post at 0; turns at 0.14, 0.3, 0.43 and 0.54 s; twang at 0.65 s, creak at its height at 0.72 s |
| boss-slump | strings slack at 0, limbs from 0.14 s, **the body lies at 0.52 s** |
| boss-snap | strings snap at 0, 0.21, 0.37 and 0.68 s, the last with a thump; shudders until 1.28 s |
| boss-fall | strings let go at 0, 0.34, 0.6, 0.8, 0.95 and 1.06 s; **falls at 1.2 s**; the last note, D, at 2.05 s |

- The landing against the angel's blow: 0.5 dB less loud, 0.9 dB less above 250 Hz. First 50 ms -4.9 dB (angel -5.5), 150 to 400 ms -6.8 dB (angel -6.6). It has no gold and no bells; what is left above 2 kHz dies away within 0.3 s.
- The creak against the music at the page's 0.9 and 0.5: at its loudest 13 to 16 dB above the loudest tenths of a second of `puppet.mp3` from 300 to 1000 Hz, and 13 dB from 1 to 3 kHz. It was made without low end on purpose. The three differ by 2.6 to 3.3 dB per third of an octave.
- Simply added at full level: slump and snap, which begin together, peak at 1.14 of full scale, tangled and slump at 1.15, the landing with a shot 50 ms later at 1.64. These need the limiter in `scripts/arena/sound.ts`, as the angel's blow does. Three rows of strings 0.45 s apart peak at 0.83.
- In the last phase its attacks run 1.18 times as fast, the sounds do not: the whirl is over 1.99 s after its blow and the sound ends at 2.28 s, unless the page breaks it off or plays it faster.
- What has a pitch is in D minor, except the chord of `boss-strings`, which is meant to hurt.

## The great clock and midnight

The seconds of the scene are `MIDNIGHT` in `src/arena/waves.ts`. They are written into the script once more (`STROKES` and the line below it), so **a change there needs a change here and a new `midnight.mp3`**.

| File | What happens when |
|---|---|
| hour | the bell at 0, only octaves and fifths on D; gears catch from 0.3 s, run down, and the last tooth falls in at about 1.6 s |
| wave | strings and breath swell from 0, **a hollow knock at 0.86 s** and a weaker one at 1.03 s |
| strike | the hammer at 0, highest after 7.5 ms; the body holds 70 ms and lets go; from 0.4 s on only the bronze tail |
| twelve | the blow at 0; rings of metal open from 0.05 to 0.7 s; the sub falls from 104 to 27 Hz in 0.9 s; thunder answers at 0.42, 0.78, 1.25, 1.85 and 2.6 s |
| midnight | see below |

`midnight.mp3` starts with the scene. The strokes are not in it. Measured is the steepest rise in energy above 250 Hz within 60 ms of the planned second:

| Second | What | Off by |
|---|---|---|
| 0 | wind, one held low D | |
| 0.3 | the hands begin to rush | -2 ms |
| 1.4 | slam | 0 ms |
| 1.5 to 6.9 | clockwork, four ticks to every gap between two strokes: 0.225 s apart at first, 0.06 s at last. From D up to A in semitones | 0 or -1 ms at each of the eleven strokes |
| 7.0 to 7.6 | one string on A, very high, and a breath drawn in; 18 to 33 dB below what follows | |
| 7.6 | choir, brass and drums on D minor | 0 ms |
| 7.9 to 8.9 | 46 strings shoot past, thicker and thicker | 2 ms, full band |
| 8.9 | they pull tight | -2 ms |
| 8.9 to 11.26 | the chord sinks an octave, air and ropes run faster, a music box comes nearer; then 35 ms of nothing | |
| 11.3 | the orchestra lands | -3 ms |
| 12.19 | after a rest one tooth, a beat of the waltz before it begins | 0 ms |
| 12.5 | D, alone; dies away until 14.1 | 0 ms |

Mean level in dB, against the other great blows:

| File | First 10 ms | First 50 ms | 150 to 400 ms | 400 to 800 ms | First 50 ms, only above 250 Hz | Loudest 400 ms LUFS | The same above 250 Hz |
|---|---|---|---|---|---|---|---|
| strike | -3.7 | -3.9 | -15.2 | -29.0 | -9.0 | -10.3 | -16.2 |
| twelve | -4.2 | -5.3 | -6.7 | -8.0 | -9.4 | -8.1 | -12.2 |
| angel-land | -4.3 | -5.5 | -6.6 | -11.9 | -9.4 | -8.8 | -14.1 |
| boss-land | -4.4 | -4.9 | -6.8 | -12.4 | -9.0 | -9.3 | -15.0 |

- 67% of the energy of `strike` lies between 60 and 120 Hz. The eleven, simply added at the page's loudness and at slightly different speeds, peak at 0.92. Just before the last one, 0.24 s after the tenth, the level is 10 dB below its first 50 ms, before the first eight at least 20 dB.
- Everything added at full level, score, strokes and `boss-rise`, peaks at 1.49 at the eleventh stroke and at 1.47 at the landing: this needs the limiter in `scripts/arena/sound.ts`.
- **Two things in the page work against the score.** `play` changes the speed of every sound by up to 2.5% at random: that is up to 0.28 s at the landing. And `thump` turns the effects and the music down by 10 dB for 0.35 s: from the seventh stroke on the clockwork would never come up again, and the choir at 7.6 would begin 10 dB too low. Played at exactly its own speed and past that turning down, it is as measured here.

## What each one is made of

Names in brackets are raw performances, see the next section. "Synth" is made in the script.

| Effect | Layers |
|---|---|
| shot-1..4 | (gun_powder_bark) dry muzzle snap & gritty bark, (gun_blast_layer) whip-crack & mortar thump, (gun_revolver) blast & iron breech bite, (gun_shotgun) dark chamber tail; phase-locked sub anchor, asymmetric grit saturation |
| hit-1..4 | (imp_flesh) wet leather/clay heavy thwack & hide entry-snap, (imp_shatter) cartilage/hide micro-crunch; swept wet squelch & phase-locked body thump |
| weak-1..3 | (imp_flesh) opening crack, (imp_stone) double-stage bone/mineral fracture, (imp_shatter) stoneware/obsidian rupture & shard spray, (imp_iron) dark dissonant core snap; deep visceral sub-rupture |
| fall-1..4 | Replaced by `monsters.py` horror death screams + collapsing body (formerly `(drums)` taiko + synth drop) |
| foe-pain-1..4, foe-pain-weak-1..3, boss-pain-1..3 | Built by `monsters.py` from Flow Music horror vocal clips (per-entity throttled in `scripts/arena/page.ts` and `scripts/levels/page.ts`) |
| foe-bark-alert-1..3, foe-bark-answer-1..3, foe-bark-flank-1..3 | Built by `monsters.py` (replaced removed WebAudio oscillator synths in `scripts/arena/sound.ts`) |
| boss-tell-sweep-1..2, boss-tell-leap-1..2, boss-tell-cast-1..2 | Built by `monsters.py` (replaced removed WebAudio oscillator synths in `scripts/arena/sound.ts`) |
| stone-1..3 | (imp_stone) heavy granite/concrete smash & tumbling rock chips, (imp_ricochet) glided steel-on-stone ricochet zip; rubble debris |
| armor-deflect-1..2 | (imp_iron) cast-iron armor plate clang & ring-down, (imp_ricochet) glancing steel bite & pitch-glided metallic ricochet sting; hot spark burst |
| empty | (bolt) steel trigger sear & pin, (gun_revolver) oiled steel hammer strike on empty cylinder; damped cast-iron frame knock |
| reload | leather grip, (bolt) thumb-latch & lock, (gun_revolver) cylinder swing open & steel ratchet spin, six non-melodic damped brass-on-steel chamber drops (0.29–0.71 s), (gun_iron_mech) heavy cast-iron cylinder slam shut at 0.95 s |
| crescent-shot-1..3 | staggered twin-barrel blasts 8–11 ms apart: (gun_shotgun) monstrous blunderbuss explosions, (gun_powder_bark) dual cracks & roaring bark, (gun_blast_layer) whip-cracks & mortar chest slam, (gun_iron_mech) breech shudder, (gun_cannon_tail) dark smoke tail |
| telescope-shot-1..3 | (gun_blast_layer) supersonic whip-crack & mortar kick, (gun_powder_bark) high-velocity snap & stone-wall slaps (0.145–0.68 s), (gun_revolver) breech recoil snap, (gun_shotgun) piercing mid-bark, (gun_cannon_tail) artillery boom & natural dark gothic stone-hall echo |
| crescent-reload | (bolt) steel top-lever latch 0.07 s, (gun_revolver) & (gun_iron_mech) heavy twin barrels break open 0.17 s, two damped brass-on-steel shells seated at 0.50 and 0.75 s with oiled-rail slide, heavy cast-iron breech slammed locked at 1.12 s |
| telescope-reload | (bolt) & (gun_revolver) heavy steel bolt lifted 0.07 s and racked back 0.31 s along oiled rails, giant brass cartridge seated at 0.62 s, (gun_iron_mech) & (bolt) bolt rammed home 0.93 s and locked down 1.10 s |
| weapon-switch | coarse leather draw and swing, (bolt) steel holster clasp 0.05 s, (gun_revolver) solid oiled-steel weapon grip & hammer-check at 0.24 s |
| nightlight-shot-1..4 | (ord_blast) dry whip-crack & tight drum punch, (ord_anvil) oiled iron bolt-cycle strike, breech thwack & quick bolt-reset clack (43–47 ms); scorching ember vent, `e90` 66–72 ms |
| nightlight-reload | leather grip, (ord_anvil) & (ord_gears) heavy lantern-cell breech unlatch, spent cell eject, fresh iron ember cell seated, bellows ignition surge, and heavy breech slam |
| toy-shot-1..3 | (ord_cannon) black-powder siege mortar blast, (ord_blast) cast-bronze cauldron roar & dry crack, (ord_anvil) heavy breech snap; seismic sub punch |
| toy-burst | (ord_cannon) heavy mortar detonation & gravel shrapnel, (ord_blast) thunder-drum slam & air wave, (ord_eldritch) seismic boom |
| cluster-pop-1..2 | (ord_cannon) tight concussive shrapnel burst & gravel scatter, (ord_blast) sharp crack & cast-bronze pop |
| toy-reload | (ord_gears) cast-iron hopper hatch open/shut, heavy iron mortar shells thudding in, coarse gear winch ratcheting & heavy iron pawl lock |
| mirror-shot-1..3 | (ord_shatter) violent obsidian/plate-glass crack & razor blade-shear, (ord_blast) dry snap, (ord_eldritch) seismic punch & dark steel/minor prism resonance |
| mirror-bounce | (ord_shatter) sharp brittle fracture & blade-ricochet whip off stone, (ord_anvil) cold steel ping |
| mirror-reload | (ord_gears) heavy steel iris vanes folding/unfolding, (ord_shatter) dark obsidian prism seating, (ord_anvil) iron focus lock |
| constellation-arc | (ord_eldritch) high-voltage electrical arc crack, snapped steel bridge cables & dark scrap-iron groan, (ord_anvil) cold steel snap |
| stand-cast, blanket-cast, blanket-end, collapse-cast, collapse-burst | D-centered spell synthesis (warm brass horn swell, woven harp & sanctuary pad, gravity-rift vortex & starlit implosion) |
| dodge | (whoosh) swing; synth air with a cloth flutter |
| hurt-1..2 | (punch) and (crack) low hits; synth sub, faint tone in the ear |
| windup-1..3 | Replaced by `monsters.py` dark horror windup (formerly `(growl)` swell + tritone tones) |
| slash-1..3 | Replaced by `monsters.py` dark horror claw/blade slash (formerly synth claws) |
| rise-1..3 | Replaced by `monsters.py` dark horror emergence (formerly `(growl)` swell + synth rumble) |
| step-1..4 | (punch) kick; synth sole and grit, heel and then toe |
| phone-ring | (ringer) and (phone) bells struck by turns at about 21 a second; the tape speeds up and staggers |
| phone-blast | Replaced by `monsters.py` dark horror rotary-phone blast (formerly `(drums)` + `(phone)` + synth) |
| teeth-chatter-1..2, teeth-bite-1..2 | Replaced by `monsters.py` dark horror chattering and snap (formerly `(growl)` wood clacks + synth) |
| pursuer-step-1..2 | (drums) taiko and (metal) slam, slower; synth sub, rubble |
| pursuer-charge-1..2 | Replaced by `monsters.py` dark horror charge roar (formerly `(growl)` at half speed + synth) |
| pursuer-slam | (drums), (metal), (crack), all slower; synth sub 92 to 27 Hz, dust, rubble |
| clock-tick | (clock) gear, (growl) wood; synth clicks |
| clock-bell | (bell) tower bell; synth strike and hum |
| clock-scythe | (whoosh) swing; synth air loudest at 0.47 s, a thin metal edge |
| clock-heart | (punch) kick, twice, 0.27 s apart; synth thump, a faint tick |
| angel-call | a card flicked; (choir) climbing an octave, a second choir a fifth above; (gold) mark tree; synth air falling from 6.5 kHz to 420 Hz. Ends at full height at 0.95 s, for the blow to follow |
| angel-land | (drums) taiko; synth sub 118 to 37 Hz and chest tone 260 to 96 Hz; (boulder) first blow; five cracks within 0.21 s, rubble, dust; behind it (gold) bells and (choir), glass grains |
| sight-in | a card flicked; (gold) bells running down like a tape; synth rush drawn in and swallowed at 0.42 s; then a glass tone on D that opens without a strike |
| sight-out | the same turned round: the glass shuts, the tape picks up, a rush upwards and a small snap at 0.52 s |
| embrace-call | (strings) and humming (choir) rising a fourth to D, few glass grains |
| embrace-close | two heartbeats 0.24 s apart, (punch) kick and synth; soft cloth and down; dark (strings) |
| embrace-burst | (strings) and (choir) opening within 0.09 s, no blow; six rising chimes, bells, (gold) mark tree, glass grains |
| fizzle | synth puff on paper, a dull sinking tone, a few crackles |
| over | (drums) taiko, (bell) slower; synth sub 98 to 29 Hz, a sinking chord |
| boss-rise | (creak) hinges at half speed; synth ropes that stick and slip, wooden winch, music box; the landing: (drums), (clatter), synth sub and knocks of wood |
| boss-creak-1..3 | (creak) a different squeal each; synth rope that jerks faster and faster, ticks of wood |
| boss-sweep | (whoosh) swing; synth air, low tone, a hollow hum, joints |
| boss-up | (snaps) crack; synth wires that rise, air from 260 Hz to 4.2 kHz, loose limbs |
| boss-land | (drums) taiko; synth sub 108 to 33 Hz and chest tone; (clatter), (crash) and (snaps) at half speed, (boulder), five cracks, knocks of wood, a few shards, dust |
| boss-hand | (crash) crack, synth pop 620 to 170 Hz; synth reel, singing string, air; (wires) and synth wires when it is taut |
| boss-strings-1..2 | (wires) strike, (snaps) crack; six synth steel wires, three white cracks, a thump of stone and chips |
| boss-snare | (snaps) whip; synth air in two turns, a string that runs out |
| boss-snared | (punch) thud; synth zip, tight wires, creaking load; the choking is noise and jerks through a throat, no voice |
| boss-free | (snaps) crack; synth fibres, glass on D and A |
| boss-whirl | (ratchet) wind; synth air that swells twice a turn, seven ratchet clicks a turn, limbs, last knock |
| boss-tangled | (crash) and (clatter) against the post; four synth lashes and wires, each higher; (creak) squeal, low twang |
| boss-slump | synth wires going slack, limbs; (drums) and (clatter) for the body, shards |
| boss-snap | (snaps) four breaks; synth wires that sink, whips, a sub under the last, rattling wood |
| boss-fall | (snaps) six breaks and synth wires; (drums), (clatter), (crash), knocks and shards; synth music box |

| hour | (knell) dulled; synth bell, a great room, gears and wood |
| wave | (hold) low string at half speed; synth bow and breath, (growl) and synth wood |
| strike | (knell) at 0.95 of its speed, D and A; synth bell with a minor third; (metal) and white noise for the hammer, (bell) shine |
| twelve | the same bell, longer, and (knell) an octave lower; synth sub 104 to 27 Hz; (metal) slam, four cracks; eight synth rings from D to A, (gold) bells slowed down; a front of air that sinks, (drums) as thunder |
| midnight | (hold) low D and the high A; synth wind, ratchet, breath; (ostinato) cut into sixteenths and laid anew, with an upper octave, synth wires, (clock) and synth ticks, synth bows; (doom) twice for choir and brass, (drums); 46 synth wires, (snaps), (wires); (doom) and (box) at a changing speed, synth ropes and air; the landing (final) twice, (doom), (drums) |

## Raw material and credits

Flow Music, model Lyria 4, `--instrumental --format wav`, 2026-12-25. Thirteen generations at about 5 credits: some **65 credits** of the 90 allowed.
The account went from 30,394 to 30,304 over that time, but others were spending from it too, so 65 is the price times the number and not a reading.
The first eight went through the producer; it turned glass and whoosh into music with held chords, so those were asked again with `--direct`, together with bell, crack and ringer.

For the cards and the two other weapons, later the same day: five more with `--direct`, one take each, **25 credits** (the account went from 30,290 to 30,265).
Choir, strings, gold and boulder came out as music and not as single sounds, but in D major and with long held chords; the effects use only those chords and first blows.

For the Marionette, again the same day: seven with `--direct`, one take each, **35 credits**. With the 11 for the music the account went from 30,265 to 30,219. "Crash" and "snap" were refused by the service several times with "Error while streaming parts", at no cost, until they were worded anew.
Wires, crash and ratchet came out partly as music; only their single strikes, cracks and the wind are used. The music box is not used at all: its notes run into each other, so the one that is heard is synthetic.

For the great clock and midnight, the same day: nine with `--direct`, one take each, **45 credits** of the 80 allowed (30,219 before, 30,174 after, so nobody else was spending meanwhile).
Most came out as whole pieces of music and in other keys than asked. Used are only the stretches that are in D minor, or single notes and hits. Wail, tutti and cables are not used: no chord of D minor that lasts, and no single string.

For the dark-fantasy gun and bullet-impact redesign, 2026-12-27: 17 fresh `--direct --instrumental --format wav` Lyria 4 foley clips were kept across `guns_ballistic.py` (`gun_*`, 6 clips), `guns_arcane.py` (`ord_*`, 6 clips), and `impacts.py` (`imp_*`, 5 clips). Every clip was ear-auditioned before slicing; only isolated zero-music hits and clean foley windows are referenced.

For the dark horror monster redesign (`scripts/arena/sound/monsters.py`), 2026-12-29: 11 Flow Music (Lyria 4) horror raw clips and 12 Freesound CC0 Public Domain horror foley/creature recordings power the 45 ear-auditioned monster effects; all clip IDs/CC0 sources and final decoded measurements are recorded below.

[C] stands for: *Instrumental, no vocals, no melody, no chords, no pad, no background ambience. Dry close-miked studio recording.*
[F] stands for: *Foley sample library recording, not a song: no melody, no drums, no beat, no background ambience.*
[N] stands for: *Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no reverb wash.*

| Name in the script | Clip id | Prompt |
|---|---|---|
| drums | `4688f449-a0d4-46b3-8962-044d8a635d08` | Solo percussion performance, one player, very sparse: single enormous taiko and concert bass drum hits, each struck once with full force, followed by two or three seconds of complete silence before the next hit. Slow free tempo, every hit separate. Deep chest-shaking thump, hard stick attack. [C] |
| punch | `0ed0afb5-47cb-4689-8a16-abe55d1444f9` | Solo percussion performance, very sparse: single short dry hits on kick drum, muffled floor tom, leather punching bag and heavy wooden crate, each a tight hard thump, with one or two seconds of complete silence between hits. No groove, no beat, isolated hits only. [C] |
| metal | `a9f4f089-9f99-4344-b877-23b2032d90d3` | Solo found-metal percussion performance, very sparse: single slams on an anvil, a heavy steel door, a spring reverb tank kicked hard, iron chain drops, brake drum strikes, loud whip cracks, each one alone with two seconds of silence after it. Industrial, violent, no beat. [C] |
| (not used) | `896408df-d756-432b-9417-3d6134860613` | Solo glass performance, very sparse: single celesta notes, struck crystal glasses, tiny bell tree sweeps and glass wind chime shimmers, high and sparkling like starlight, each one alone, ringing out into silence before the next. Slow free tempo. [C] |
| (not used) | `1de9d2da-b6a8-4e2f-8d1a-25d76df51965` | Dark sound design performance made only of breath and air: single fast whooshes of heavy cloth, a huge blade cutting the air, long low exhalations through a bass flute without tone, rising wind swells that stop suddenly, each gesture alone with silence between. No drums, no beat, no melody. Instrumental, cinematic horror texture, dry and close. |
| clock | `a8d3c9bc-4706-4c97-a06b-d200c09469c6` | Solo antique clockwork performance, very sparse: single heavy mechanical ticks and tocks of a giant tower clock, ratchets and gears winding, then single strikes of a huge low bronze tower bell ringing out long into silence. Each event alone. [C] |
| phone | `6ba24344-614d-456c-867a-15504374b2e2` | Solo performance on an old rotary telephone from 1930: its twin brass mechanical ringer bells ring in bursts of about one second, loud and harsh, each burst followed by two seconds of silence; now and then the handset is slammed down. No music around it. [C] |
| growl | `d2747ebb-7dae-43da-8908-d64699837994` | Dark sound design performance, very sparse: single monstrous low growling gestures made by a bowed contrabass, a bowed tam-tam, scraped bass drum skin and contrabassoon flutter, each one swelling for two seconds into a roar and stopping suddenly, then silence. Wooden teeth-like clacks and claves and vibraslap rattles between them, each alone. No beat, no melody, [C] |
| glass | `34c80d87-88a0-41da-9d05-1d3691435db3` | [N] One player strikes a small triangle, a crystal wine glass and a tiny high bell tree, one single strike at a time, very high bright glittering ring between 3 and 10 kHz, four seconds of total silence between strikes. |
| whoosh | `0bbfebb8-a333-49ec-9a20-d8f06c175fd1` | [N] Bamboo sticks, a leather whip and heavy canvas swung fast through the air close to the microphone: pure broadband noise whooshes, unpitched, each 0.3 to 1 second long, two seconds of total silence between swings. |
| bell | `57084b9f-a2ba-4ecf-8ebb-ff0ec244a9d9` | [N] One huge bronze church tower bell struck once with an iron hammer, very low hum note and clashing overtones, left to ring for eight seconds until silence, then struck once again. Only the bell. |
| crack | `6ebdf4b5-2000-4ab9-8b75-4dea3705d95f` | [N] Isolated snare drum rimshots, whip cracks and slapstick cracks: extremely short, dry, bright and violent, each one alone with one second of total silence between them. No groove. |
| ringer | `5431d45a-4d66-4dcb-ade7-bd5eab42434b` | [N] An old electromechanical alarm bell and a 1930s telephone ringer: a clapper hammering two small brass gongs twenty times a second, one second of furious ringing, then two seconds of total silence, again and again. |
| choir | `de2579fd-4455-4e88-90bc-9439f8b930a2` | Isolated choir sample session, very sparse: a large mixed angelic choir sings one single wordless bright open 'aah' chord in D major, swelling from silence to full radiant fortissimo over two seconds, holding, then stopping, followed by three seconds of total silence before the next swell. Sopranos high and shining. Only voices, no instruments, no words, no beat, no melody, cathedral air. |
| strings | `fd1eaea2-26c3-4204-ab00-9411b95ff24e` | Isolated string orchestra sample session, very sparse: warm muted violins, violas and cellos play one single soft D major ninth chord, swelling tenderly from silence over one second, glowing, then fading, followed by three seconds of total silence before the next chord. Flautando, con sordino, close and warm. No melody, no beat, no percussion, no piano. |
| boulder | `b03c8d47-ae1c-4c05-855d-c49dfd2106fa` | [F] One enormous stone slab breaking: single huge granite boulders dropped on a stone floor from great height, each a massive dense crack with splitting rock and falling rubble, two seconds of total silence between drops. Dry, close, violent. |
| gold | `fb63264f-3736-443a-96e5-b77a6bba2454` | [F] Golden bells: one player strikes a set of bright bronze handbells and tubular bells together in one single D major chord, brilliant and warm, ringing for four seconds until silence, then once again; between them single slow sweeps over a mark tree wind chime, each alone. |
| bolt | `d5b1a538-1732-411d-b09e-8d5b6ab266de` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Heavy precise steel mechanisms close to the microphone: a big door bolt lifted, slid back and rammed home, a steel latch snapping shut, a hinged iron lid clacking open, a brass cylinder dropping into a steel tube; each a single short dry click-clack alone, with two seconds of total silence between them. |
| creak | `ff440428-09f9-46b2-b8a4-6069d6671189` | [N] Old wood and rope under heavy load, close to the microphone: a ship's mast creaking slowly, a thick rope twisting tight until it groans, a big dry wooden door hinge creaking, a wooden joint bending; each creak alone, about half a second to one second long, loud and dry, with two seconds of total silence between them. |
| wires | `f536d914-5658-44c8-a462-5e64e74ebc61` | [F] The open strings inside a grand piano: one player plucks and snaps a handful of thick steel bass wires at once with a metal plectrum, a hard dissonant sharp twang, each strike alone, very hard attack, left to ring for two seconds, then two seconds of total silence before the next. Single strikes only. |
| clatter | `5e1c3bd7-15c0-4982-9e47-ed8fce26a247` | [N] A life-size wooden marionette with porcelain hands dropped limp on a stone floor: hollow wooden limbs clattering and knocking, porcelain cracking and shards skittering, heavy and dry; each fall alone, about one second long, with two seconds of total silence between falls. |
| crash | `3df87540-a392-488a-b622-69b976e88eb2` | [F] One old wooden wardrobe tipped over onto a stone floor, once: a single huge wooden crash, deep and hollow, with planks and porcelain plates breaking. Then two seconds of total silence, then the same again. Dry and close. |
| ratchet | `6ad2ddf7-e890-4425-ba67-be7989033352` | [N] Wooden ratchets, a winch pawl clicking, a fishing reel whirring as its line runs out, a string whizzing through a pulley: each mechanism alone, starting slow and running faster and faster for two seconds, then stopping dead, two seconds of total silence between them, dry and close. |
| snaps | `4092e767-0abd-407f-a82b-77d02e0ed691` | [F] Single string snaps: a thick double bass string and a steel piano wire wound tighter and tighter until it breaks with a sharp crack and a whipping twang, each one alone, two seconds of total silence between them. Dry, close, very hard attack. |
| (not used) | `49dce213-d701-4609-8913-69ec470679d5` | Isolated antique music box recording, very sparse: a broken old music box plays a few single slow notes of a sad lullaby in D minor, slightly out of tune, stumbling, running down slower and slower until it stops on the note D, followed by three seconds of total silence, then once more. Only the music box, close and dry, no other instruments, no pad, no reverb. |
| knell | `57318b96-8447-41f9-876f-43492231ce34` | [N] One colossal cast-iron and bronze bell, as big as a house, struck once from very near with a giant iron hammer: brutally hard metallic attack, a very deep dark body, short dark bronze tail; then five seconds of total silence, then struck once again. Only the bell, single strikes. |
| ostinato | `178b207c-4402-4db9-9205-88a29e0188b5` | Relentless clockwork ostinato, exactly 100 BPM, 4/4, D minor, instrumental only, no vocals. Straight sixteenth notes from the first beat to the last without a single rest: low cellos and double basses in hard dry spiccato, plucked piano wires and col legno strings, and a dry mechanical clock ticking on every sixteenth. The pattern climbs step by step, bar after bar, D, E flat, F, G, A, higher and more frantic. No drums, no brass, no melody above, very dry close recording, no reverb. Dark, mad, tense. |
| box | `9bd4853b-3293-4eaa-a164-1a596c46cfb2` | A broken antique music box gone mad, solo: it plays a fast crooked waltz in D minor, 3/4 time, 180 BPM, slightly out of tune, stumbling, skipping teeth, repeating notes, faster and faster, metal tines rattling, close and dry. Only the music box and its small clockwork, no other instruments, no pad, no strings, no drums, no reverb. Instrumental. |
| hold | `869e3586-b93a-443f-b6d6-0835c7d1d0e5` | Very quiet, very sparse, nearly still: cold night wind, one single held low note D of solo double bass, bowed without vibrato, barely moving, and far above it one single thin high violin harmonic on D, held for a very long time. No other notes, no melody, no chords, no rhythm, no drums, no crescendo. Dread, holding one's breath. Instrumental. |
| doom | `be5af4c6-a9d1-4840-9641-956f93497427` | One chord only, D minor, the notes D, F and A and nothing else, never changing: a gigantic mixed choir screams a wordless open 'aah' at full force together with trombones, tubas, contrabasses and a thundering roll of giant drums, sudden hard attack, the same chord held for five seconds without moving, then cut off into three seconds of total silence, then exactly the same chord again. No melody, no other chords, no harmony change, no beat, no words. Apocalyptic, black, cathedral air. |
| final | `e462a47d-a41c-4e68-b665-5fbdee43ea7e` | The last note of a horror symphony, again and again: one single short monstrous orchestral hit on a low D minor chord, D, F and A only, whole orchestra together: tubas, trombones, contrabasses, bass clusters of a grand piano, timpani, giant bass drum and tam-tam. Hardest possible attack, everybody exactly together, then four seconds of dying resonance and silence before the same hit again. Always the same chord, no melody, no rhythm, no harmony change, no choir. |
| (not used, wail) | `2e5f719d-c797-46a5-9236-db1f2da91930` | Isolated sample session, very sparse: a huge mixed choir and low brass, trombones, tubas and contrabassoon, burst out together at full force on one single terrifying D minor chord with an added E flat, wordless open 'aah', hard sudden attack, fortissimo, held for four seconds and cut off, followed by three seconds of total silence before the next one. No drums, no melody, no beat, no words. Cathedral air, apocalyptic. |
| (not used, tutti) | `f9eaa4f1-715e-494d-9d40-0b196ce2e835` | Isolated orchestral hits, very sparse: the whole symphony orchestra strikes one single short monstrous D minor chord together, low brass, tremolo strings, piano clusters in the bass, giant bass drums, timpani and tam-tam, hardest possible attack, then rings out into two seconds of total silence before the next single hit. No groove, no melody, no choir, no build-up. Horror film finale. |
| (not used, cables) | `d49a85b2-0820-4785-8747-c8747914e68a` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat. Steel cables and thick strings shot past the microphone at great speed: a short rising whizz and zip, then the string is pulled taut with a hard singing twang; first single ones, each alone with one second of silence, then whole volleys of dozens in quick succession. Dry, close, violent. |
| gun_revolver | `95ccb64f-8e75-48a4-856c-fa81ca997549` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry studio foley of isolated black-powder percussion blasts and heavy antique iron flintlock pistol blanks firing one shot at a time: razor-sharp explosive muzzle crack, hard iron hammer snap, dense gritty gunpowder bark, visceral low chest punch, short dry dark chamber decay. Two seconds of complete silence between every single isolated blast. |
| gun_shotgun | `709b5007-b709-44c3-9685-9550cf4ff979` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry foley of isolated double-barrel black-powder blunderbuss and heavy theatrical coach cannon blasts fired one at a time: monstrous wide tearing gunpowder explosion, roaring shockwave, massive sub-bass chest slam, gravelly powder roar and short dark decay. Three seconds of complete silence between every single isolated blast. |
| gun_blast_layer | `8433945a-9cab-4932-9e86-76491ecc925a` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry theatrical sound effects of isolated pyrotechnic mortar thumps, close dry thunderclaps, leather bullwhip cracks, heavy iron anvil slams, and enormous dampened bass drum cannon thumps: raw broadband explosive transients and deep sub-bass air-pressure slams, each single hit completely isolated with two seconds of total silence between hits. |
| gun_powder_bark | `676e54f6-03c8-4568-8cdc-8f960fcbe5d4` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked dry studio sound effects of isolated theatrical stage cannon squibs, dry close thunderclaps, thick hardwood planks snapping sharply in half, leather bullwhip cracks, and heavy dampened snare rimshots: razor-sharp dry transient crack, gritty mid-range acoustic bark, dense air burst, and short tight decay. Two seconds of complete silence between every single isolated hit. |
| gun_cannon_tail | `d96b7c38-37fb-4c87-99a9-8c6aa952596e` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no drums, no orchestra, no horns. Isolated single theatrical black-powder field cannon and antique big-bore flintlock blanks recorded outdoors against a stone courtyard wall: sudden razor-sharp supersonic whip-crack transient followed immediately by a roaring explosive low pressure blast and a natural dry stone-wall slapback echo decaying into total silence. Four seconds of complete silence between every single isolated blast. |
| gun_iron_mech | `e8503f16-f520-476f-ad6a-c99bf4b2b7da` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash, no horns, no drums. Dry close-miked studio foley of heavy oiled iron and steel mechanical hardware: a heavy cast-iron door bolt lifted, slid back along steel rails, and rammed firmly shut; a heavy steel padlock shackle snapping closed; a thick iron hinge clacking open and slamming shut; small heavy steel cylinders dropping into hollow iron tubes with metallic clinks; a dry iron ratchet pawl clicking and hammer snapping shut. Each single dry mechanical clack isolated with two seconds of total silence between events. |
| ord_cannon | `0d2a6400-f926-47ce-9c32-5b59fffbee1f` | Dry close-miked studio foley sound effects only, isolated single heavy theatrical black-powder mortar blasts, deep cast-bronze cannon boom impacts, tight concussive firework thumps, and cascading stone gravel debris hits, with two full seconds of complete silence between each single hit, no music, no melody, no chords, no rhythm, no beat, no singing, no reverb wash |
| ord_blast | `4748ad71-7368-4bdd-988d-1de12096dc73` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Single giant theatrical thunder-drum and cast-bronze cauldron impacts struck once with full force, paired with dry bullwhip cracks, wooden slapstick snaps, heavy blacksmith bellows air bursts and falling gravel stones; each single dry sound alone with two seconds of total silence between them. |
| ord_shatter | `6de00f8b-33ae-4f11-a52b-d32d1a75eb3f` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Heavy thick plate glass, black obsidian stone and ceramic tiles smashed violently on a steel anvil, sharp brittle shattering cracks, razor glass shards spraying and heavy blade ricochet whips off stone, each single impact alone with two seconds of total silence between impacts. Dry, close, violent. |
| ord_gears | `455afd6f-7fc1-4498-87ee-abc67c5c7f4e` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Heavy antique iron machinery close to the microphone: a thick cast-iron furnace door unlatching and slamming shut, heavy solid brass shells thudding into an iron chamber, a coarse iron gear winch ratcheting tightly and locking with a heavy iron pawl, heavy steel iris plates sliding shut, each single mechanical sound alone with two seconds of total silence between them. |
| ord_eldritch | `ed1783ae-639f-4286-829d-4923db826453` | Dry close-miked studio foley sound effects only, isolated single sharp high-voltage electrical spark cracks, snapped thick steel bridge cables, dark low bowed scrap-iron groans, and ominous heavy dark bronze anvil resonances, with two full seconds of complete silence between each sound, no music, no melody, no chords, no rhythm, no beat, no singing, no reverb wash |
| ord_anvil | `5f6583a3-4141-46a1-89ef-f8728b1ffb91` | Dry close-miked studio foley sound effects only, isolated single sharp high-voltage electrical spark cracks, snapped thick steel bridge cables, dark low bowed scrap-iron groans, and ominous heavy dark bronze anvil resonances, with two full seconds of complete silence between each sound, no music, no melody, no chords, no rhythm, no beat, no singing, no reverb wash |
| imp_flesh | `6b7226c5-1f7a-458d-b7af-48cd1a1e61ae` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no reverb wash. Close-miked studio percussion and foley: single heavy impacts on a thick wet leather punching bag, dense wet clay slabs struck hard with a heavy wooden mallet, crisp wet leather slaps, and sharp dry hardwood stick snaps, each isolated hit alone with two seconds of total silence between hits. Deep heavy thump with sharp crisp snap attack. Dry close-miked studio recording. |
| imp_stone | `601a7c07-3c37-44cc-bb8d-f96d1eccac69` | Dry close-miked studio foley sound effects: heavy iron hammer smashing hard granite boulder and concrete masonry block, explosive dry rock crack and heavy mineral crunch followed by sharp pebbles, gravel, and stone chips clattering and tumbling. Sparse isolated single stone impacts separated by two seconds of silence. Completely dry acoustics, zero reverb, atonal, no music, no rhythm, no beat, no melody, no vocals. |
| imp_shatter | `e2d72187-0ac4-476b-9601-9130ddd1380f` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no drums, no reverb wash. Close-miked studio foley: one heavy iron hammer smashing a thick dark stoneware ceramic pot, dry hollow oak branches, and thick obsidian slate slab on a wooden table, single violent brittle crack and deep heavy crunch followed by dark sharp shards clattering, each single smash alone with two seconds of total silence between hits. Dry close-miked studio recording. |
| imp_iron | `88f1240c-4e3e-4133-b0a5-0a93e129d0f0` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no drums, no reverb wash. Close-miked studio foley: one heavy steel bolt striking a thick cast-iron plate and blacksmith anvil at a sharp glancing angle, harsh iron-on-iron clang, stinging metallic ring, sharp steel scrape and metallic ricochet twang, each single strike alone with two seconds of total silence between strikes. Dry close-miked studio recording. |
| imp_ricochet | `65ec613e-e94d-46f9-aa71-1e75d71b2866` | Foley sample library recording, not a song: no music, no melody, no chords, no pad, no drone, no beat, no drums, no percussion, no reverb wash. Close-miked studio foley: single glancing steel bolt and heavy iron chisel strikes against a thick cast-iron armor plate and blacksmith anvil, sharp harsh metallic clang, high stinging dissonant steel scrape, and fast taut steel ricochet zip twang. Six separate isolated single metallic strikes, each followed by three seconds of total silence. Dry close-miked studio recording. |
| horror_screams | `e8d62e82-fa11-41ec-b2eb-4e955d46c063` | Horror creature vocal performance (a cappella, dry close field recording, not music): agonizing blood-curdling monster death screams, jagged feral shrieks tearing into wet death rattles, and hollow phantom sighs. Clean slices only (`1.84–8.65 s`, `46.07–47.40 s`). |
| mon_shrieks | `eaba4fc0-bab3-4c66-b151-0c502f4c64ba` | Horror vocal performance (a cappella, dry close field recording): wordless inhuman death shrieks, agony screams, breathy wails, deep guttural groans, and feral screeches. Clean wordless slices only (`35.10–37.90 s`, `41.25–44.70 s`, `46.40–49.05 s`, `51.95–55.45 s`, `56.75–60.85 s`, `71.10–72.30 s`). |
| mon_agony | `baebb96f-4e79-4c92-b300-b8f62295119f` | Theatrical horror creature voice acting (a cappella, dry close field recording): short sharp recoiling pain gasps, choked whimpers, shuddering sighs, and deep vibrating monster groan (`11.68–16.70 s`, `52.05–55.35 s`). |
| mon_guttural | `1f7a433f-c5af-4cd9-88df-9503a27a18c5` | Horror vocal performance (a cappella, dry close field recording): low guttural grunts, wet choking chuckles, deep sub-bass growls, predatory spitting hiss, and rattling snarls (`12.95–17.06 s`, `21.92–26.68 s`, `30.76–34.40 s`, `39.42–42.80 s`, `57.02–59.95 s`). |
| horror_pain | `5bf01d09-26b5-461d-b95f-d567dff77813` | Horror creature vocal performance (a cappella, dry close field recording): sharp visceral pain grunts, harsh wounded monster yelp, and piercing agonized screams (`2.06–2.42 s`, `12.04–12.43 s`, `16.95–18.12 s`, `20.00–23.00 s`, `84.60–91.20 s`). |
| horror_roars | `9b7f6cc9-6aa3-488b-a093-bb4edb12820b` | Colossal horror monster vocal performance: colossal dry cavernous demonic roar (`2.08–6.25 s` solo vocal only, before beat entry). |
| mon_screams | `975e7563-75ce-43ec-aff1-5d5fc405dea1` | Horror creature vocal performance (`--direct`): raw torn-throat agonizing death scream (`1.80–5.45 s` solo vocal only). |
| mon_grunts | `a9614494-686d-4107-ad8a-33734f2384aa` | Horror monster vocal performance (`--direct`): creepy dry monster grunts, gasps, and low guttural croaks (`0.44–6.90 s` solo vocal only). |
| mon_whispers | `da037f44-2acd-4129-bc5c-34d65feac40c` | Unsettling horror creature vocal performance (`--direct`): sinister wet wheezing groans, rapid clicking bone-insect chitter, and cold rasping hisses (`2.04–21.65 s` clean dry section only). |
| mon_chitter | `724f7c86-7c0d-4e9a-93b5-0b6eb2d3b8e5` | Nightmare horror creature vocal performance (`--direct`): pure dry frantic wet teeth-clicking and chattering (`1.01–9.20 s` clean dry section only). |
| horror_gore | `0bdbb38d-49f7-47ef-ae09-095f0fad07d8` | Horror film creature foley (`--instrumental`): dry cinematic wet gore, bone-snap crunches, and heavy collapsing carcass impacts (`12.20–51.10 s`). |
| bone_crack_cc0 | `freesound:414505` | CC0 Public Domain — *Bone cracking(sound effect).wav* by renspiep (`https://freesound.org/people/renspiep/sounds/414505/`), auto-cached in `ARENA_SOUND_RAW/web_bones/cc0_414505.mp3`. |
| bone_snap_cc0 | `freesound:181107` | CC0 Public Domain — *Carrot Snaps and Crunches.wav* by lolamadeus (`https://freesound.org/people/lolamadeus/sounds/181107/`), auto-cached in `ARENA_SOUND_RAW/web_bones/cc0_181107.mp3`. |
| flesh_rip_cc0 | `freesound:30931` | CC0 Public Domain — *rip_tear FLESH!.wav* by aust_paul (`https://freesound.org/people/aust_paul/sounds/30931/`). |
| gut_rip_cc0 | `freesound:530919` | CC0 Public Domain — *Gut Rip (Unbladed)* by magnuswaker (`https://freesound.org/people/magnuswaker/sounds/530919/`). |
| teeth_chatter_a_cc0 | `freesound:641217` | CC0 Public Domain — *Teeth Chattering.wav* by Vanalosswen (`https://freesound.org/people/Vanalosswen/sounds/641217/`). |
| teeth_chatter_b_cc0 | `freesound:182867` | CC0 Public Domain — *Chattering Teeth (foley)* by FableVision_Studios (`https://freesound.org/people/FableVision_Studios/sounds/182867/`). |
| monster_hiss_cc0 | `freesound:673425` | CC0 Public Domain — *Monster Hiss* by courtneyeck (`https://freesound.org/people/courtneyeck/sounds/673425/`). |
| zombie_growl_cc0 | `freesound:555417` | CC0 Public Domain — *Zombie Growl 5.wav* by tonsil5 (`https://freesound.org/people/tonsil5/sounds/555417/`). |
| monster_growls_cc0 | `freesound:869056` | CC0 Public Domain — *Monster_Growls_Grunts_10* by SignatureSoundsOrg (`https://freesound.org/people/SignatureSoundsOrg/sounds/869056/`). |
| beast_grunts_cc0 | `freesound:868444` | CC0 Public Domain — *Various growls & roars for monster or beast enemies* (`https://freesound.org/people/16968183/sounds/868444/`). |
| monster_pain_cc0 | `freesound:567998` | CC0 Public Domain — *monster_sound_medium_pain.wav* by Leadstarson (`https://freesound.org/people/Leadstarson/sounds/567998/`). |
| shadow_hit_cc0 | `freesound:570857` | CC0 Public Domain — *shadowBoss_hit.wav* by rafaelzimrp (`https://freesound.org/people/rafaelzimrp/sounds/570857/`). |

## Measurements

Of the decoded mp3 files. Loudest 400 ms: ffmpeg `ebur128`, momentary, with silence around the sound. Onset: first sample above 1% of the peak.
The files carry the LAME gapless header. ffmpeg and Chrome (headless, `decodeAudioData`) both take the encoder delay away: every onset is within 2.1 ms in both, and the eighteen of the Marionette and the five of midnight have the same length to the sample in both. Firefox and Safari were not tried; a decoder that ignores the header would add about 25 ms.

| File | Length s | Peak dB | Loudest 400 ms LUFS | The same above 250 Hz | Onset ms | 90% of energy by ms | DC | Last ms dB | Energy % <150 / 150-400 / 400-2k / 2-6k / >6k | kB |
|---|---|---|---|---|---|---|---|---|---|---|
| dodge | 0.28 | -4.3 | -21.4 | -21.6 | 0.7 | 156 | 0.0000 | -82 | 0 / 7 / 45 / 40 / 8 | 5 |
| hurt-1 | 0.60 | -2.2 | -15.4 | -25.8 | 0.1 | 262 | 0.0000 | -132 | 88 / 8 / 4 / 0 / 0 | 10 |
| hurt-2 | 0.60 | -2.2 | -15.4 | -27.1 | 0.2 | 271 | 0.0000 | -131 | 92 / 6 / 2 / 0 / 0 | 10 |
| step-1 | 0.17 | -6.7 | -30.4 | -33.7 | 0.1 | 20 | 0.0000 | -156 | 46 / 27 / 17 / 9 / 1 | 4 |
| step-2 | 0.17 | -7.4 | -30.5 | -33.2 | 0.0 | 21 | 0.0000 | -154 | 41 / 26 / 17 / 14 / 2 | 4 |
| step-3 | 0.17 | -6.4 | -30.5 | -32.4 | 0.0 | 18 | 0.0001 | -156 | 35 / 21 / 22 / 19 / 2 | 4 |
| step-4 | 0.17 | -8.0 | -30.5 | -33.7 | 0.0 | 20 | 0.0000 | -150 | 49 / 21 / 18 / 10 / 1 | 4 |
| phone-ring | 0.90 | -11.2 | -18.5 | -18.5 | 0.7 | 764 | 0.0000 | -78 | 0 / 0 / 46 / 52 / 2 | 15 |
| pursuer-step-1 | 0.80 | -3.8 | -17.4 | -24.2 | 0.2 | 303 | 0.0000 | -162 | 74 / 18 / 8 / 0 / 0 | 13 |
| pursuer-step-2 | 0.80 | -2.8 | -17.4 | -24.8 | 0.3 | 318 | 0.0000 | -160 | 81 / 12 / 7 / 0 / 0 | 13 |
| pursuer-slam | 1.90 | -2.1 | -10.0 | -19.3 | 0.1 | 937 | 0.0000 | -154 | 85 / 10 / 5 / 0 / 0 | 38 |
| clock-tick | 0.30 | -2.5 | -20.4 | -22.3 | 0.0 | 42 | 0.0000 | -151 | 7 / 49 / 37 / 7 / 0 | 6 |
| clock-bell | 3.20 | -2.5 | -13.0 | -18.1 | 0.0 | 1714 | 0.0000 | -164 | 71 / 16 / 13 / 0 / 0 | 51 |
| clock-scythe | 1.00 | -4.8 | -13.9 | -15.6 | 1.1 | 641 | 0.0000 | -105 | 47 / 8 / 24 / 19 / 3 | 17 |
| clock-heart | 0.80 | -2.7 | -16.4 | -28.3 | 0.1 | 365 | 0.0000 | -166 | 90 / 9 / 1 / 0 / 0 | 13 |
| over | 3.00 | -2.5 | -11.5 | -22.1 | 0.1 | 1513 | 0.0000 | -155 | 88 / 8 / 4 / 0 / 0 | 60 |
| angel-call | 0.95 | -5.5 | -15.7 | -17.0 | 0.1 | 902 | 0.0000 | -53 | 42 / 6 / 33 / 16 / 3 | 16 |
| angel-land | 1.80 | -1.5 | -8.8 | -14.1 | 0.0 | 568 | 0.0000 | -132 | 76 / 10 / 11 / 2 / 1 | 43 |
| sight-in | 0.90 | -8.3 | -16.0 | -19.1 | 0.0 | 617 | 0.0000 | -117 | 56 / 19 / 13 / 10 / 2 | 15 |
| sight-out | 0.60 | -8.3 | -17.0 | -20.3 | 0.4 | 514 | 0.0001 | -63 | 41 / 39 / 8 / 9 / 3 | 10 |
| embrace-call | 0.70 | -6.6 | -18.5 | -19.8 | 0.1 | 561 | 0.0000 | -102 | 7 / 38 / 49 / 6 / 0 | 12 |
| embrace-close | 0.60 | -2.8 | -16.9 | -25.9 | 0.3 | 299 | 0.0000 | -158 | 82 / 15 / 3 / 0 / 0 | 10 |
| embrace-burst | 1.40 | -5.5 | -16.0 | -17.1 | 0.9 | 720 | 0.0000 | -136 | 22 / 23 / 33 / 17 / 5 | 23 |
| fizzle | 0.18 | -6.6 | -27.5 | -28.3 | 0.0 | 42 | 0.0000 | -124 | 0 / 61 / 18 / 18 / 3 | 4 |
| boss-rise | 3.00 | -2.2 | -13.4 | -19.8 | 0.2 | 2698 | 0.0000 | -134 | 70 / 14 / 16 / 1 / 0 | 60 |
| boss-creak-1 | 0.50 | -3.6 | -15.0 | -15.3 | 0.0 | 436 | 0.0000 | -70 | 0 / 11 / 77 / 11 / 1 | 9 |
| boss-creak-2 | 0.50 | -4.3 | -14.9 | -15.3 | 0.1 | 430 | 0.0000 | -70 | 0 / 14 / 79 / 7 / 0 | 9 |
| boss-creak-3 | 0.50 | -5.3 | -15.0 | -15.2 | 0.0 | 431 | 0.0000 | -65 | 0 / 8 / 74 / 17 / 1 | 9 |
| boss-sweep | 0.50 | -2.0 | -13.0 | -14.7 | 0.1 | 273 | 0.0001 | -82 | 43 / 10 / 33 / 12 / 2 | 9 |
| boss-up | 0.70 | -6.5 | -14.5 | -15.3 | 0.1 | 373 | 0.0000 | -128 | 24 / 15 / 30 / 27 / 5 | 12 |
| boss-land | 1.60 | -1.5 | -9.3 | -15.0 | 0.0 | 508 | 0.0000 | -124 | 86 / 6 / 7 / 1 / 0 | 39 |
| boss-hand | 0.90 | -3.2 | -13.4 | -14.2 | 0.0 | 392 | 0.0000 | -156 | 3 / 29 / 47 / 18 / 3 | 15 |
| boss-strings-1 | 0.50 | -1.7 | -13.0 | -16.1 | 0.0 | 141 | 0.0001 | -142 | 34 / 32 / 26 / 6 / 1 | 11 |
| boss-strings-2 | 0.50 | -1.9 | -12.9 | -16.2 | 0.0 | 139 | 0.0000 | -136 | 38 / 33 / 21 / 6 / 1 | 11 |
| boss-snare | 0.50 | -4.4 | -14.4 | -14.9 | 0.1 | 281 | 0.0001 | -84 | 12 / 8 / 25 / 47 / 7 | 9 |
| boss-snared | 0.70 | -3.4 | -14.4 | -16.2 | 0.0 | 366 | 0.0000 | -134 | 46 / 9 / 26 / 18 / 2 | 12 |
| boss-free | 0.35 | -1.8 | -16.0 | -16.0 | 0.0 | 114 | 0.0000 | -115 | 0 / 0 / 57 / 37 / 6 | 7 |
| boss-whirl | 2.40 | -3.2 | -14.0 | -15.2 | 0.1 | 2250 | 0.0000 | -105 | 32 / 12 / 38 / 16 / 2 | 48 |
| boss-tangled | 1.00 | -2.5 | -13.5 | -15.1 | 0.1 | 706 | 0.0000 | -136 | 26 / 40 / 24 / 9 / 1 | 17 |
| boss-slump | 1.10 | -2.1 | -13.5 | -16.8 | 0.1 | 824 | 0.0000 | -147 | 39 / 31 / 25 / 4 / 0 | 23 |
| boss-snap | 1.40 | -2.0 | -12.6 | -16.7 | 0.0 | 948 | 0.0000 | -149 | 69 / 17 / 9 / 5 / 1 | 29 |
| boss-fall | 3.00 | -2.0 | -12.0 | -16.0 | 0.0 | 1691 | 0.0000 | -152 | 56 / 18 / 18 / 7 / 2 | 60 |
| hour | 3.50 | -3.7 | -17.4 | -22.0 | 0.2 | 1253 | 0.0000 | -160 | 59 / 28 / 13 / 0 / 0 | 56 |
| wave | 1.60 | -5.7 | -17.5 | -20.4 | 2.1 | 1049 | 0.0000 | -162 | 57 / 11 / 27 / 5 / 1 | 26 |
| strike | 2.60 | -2.2 | -10.3 | -16.2 | 0.0 | 166 | 0.0000 | -123 | 74 / 13 / 12 / 1 / 0 | 62 |
| twelve | 5.00 | -2.3 | -8.1 | -12.2 | 0.0 | 1021 | 0.0000 | -137 | 70 / 14 / 15 / 1 / 0 | 119 |
| midnight | 14.10 | -1.7 | -13.5 | -15.0 | 1.1 | 11308 | 0.0000 | -149 | 32 / 27 / 35 / 5 / 1 | 277 |
| stand-cast | 1.35 | -2.6 | -11.3 | -15.5 | 0.1 | 431 | 0.0000 | -141 | 71 / 9 / 16 / 3 / 1 | 33 |
| blanket-cast | 1.65 | -4.5 | -15.9 | -19.1 | 0.1 | 1050 | 0.0000 | -148 | 59 / 16 / 24 / 2 / 0 | 34 |
| blanket-end | 1.05 | -6.0 | -19.0 | -19.2 | 0.3 | 495 | 0.0000 | -153 | 1 / 3 / 91 / 4 / 1 | 18 |
| collapse-cast | 2.20 | -3.1 | -14.6 | -17.8 | 0.1 | 2018 | 0.0000 | -90 | 74 / 12 / 10 / 4 / 0 | 44 |
| collapse-burst | 1.65 | -2.4 | -9.8 | -14.5 | 0.2 | 696 | 0.0000 | -129 | 80 / 7 / 7 / 4 / 1 | 40 |
| shot-1 | 0.44 | -1.7 | -11.8 | -15.3 | 0.0 | 155 | 0.0005 | -105 | 72 / 10 / 10 / 5 / 2 | 12 |
| shot-2 | 0.46 | -2.2 | -11.7 | -15.5 | 0.0 | 139 | 0.0004 | -104 | 74 / 10 / 12 / 4 / 1 | 12 |
| shot-3 | 0.43 | -1.9 | -11.8 | -14.9 | 0.0 | 132 | 0.0004 | -104 | 62 / 15 / 15 / 6 / 2 | 12 |
| shot-4 | 0.45 | -2.2 | -11.8 | -15.4 | 0.0 | 151 | 0.0000 | -106 | 73 / 8 / 13 / 4 / 1 | 12 |
| crescent-shot-1 | 0.66 | -1.7 | -10.4 | -13.0 | 0.0 | 225 | 0.0001 | -120 | 70 / 7 / 12 / 9 / 2 | 17 |
| crescent-shot-2 | 0.69 | -2.1 | -10.4 | -12.5 | 0.0 | 268 | 0.0002 | -115 | 63 / 10 / 15 / 10 / 2 | 18 |
| crescent-shot-3 | 0.65 | -1.6 | -10.4 | -13.6 | 0.0 | 227 | 0.0001 | -119 | 70 / 10 / 12 / 6 / 2 | 17 |
| telescope-shot-1 | 1.22 | -2.0 | -9.8 | -13.9 | 0.0 | 519 | 0.0000 | -123 | 80 / 8 / 7 / 4 / 1 | 30 |
| telescope-shot-2 | 1.26 | -2.1 | -9.8 | -13.6 | 0.0 | 527 | 0.0000 | -119 | 81 / 8 / 6 / 3 / 2 | 31 |
| telescope-shot-3 | 1.21 | -1.1 | -9.8 | -13.6 | 0.0 | 391 | 0.0000 | -114 | 75 / 11 / 9 / 4 / 1 | 30 |
| empty | 0.15 | -3.0 | -23.5 | -25.2 | 0.2 | 50 | 0.0001 | -151 | 0 / 61 / 5 / 29 / 4 | 3 |
| weapon-switch | 0.38 | -8.8 | -23.2 | -24.4 | 0.3 | 263 | 0.0000 | -116 | 3 / 39 / 33 / 23 / 2 | 7 |
| reload | 1.12 | -5.7 | -21.9 | -24.8 | 0.6 | 976 | 0.0001 | -156 | 17 / 56 / 9 / 15 / 3 | 18 |
| crescent-reload | 1.30 | -4.4 | -22.0 | -25.3 | 0.3 | 1153 | 0.0000 | -141 | 38 / 37 / 14 / 10 / 1 | 21 |
| telescope-reload | 1.28 | -5.5 | -22.0 | -25.3 | 0.6 | 974 | 0.0000 | -180 | 23 / 44 / 17 / 14 / 1 | 21 |
| nightlight-shot-1 | 0.26 | -2.2 | -12.8 | -16.7 | 0.0 | 71 | 0.0007 | -106 | 61 / 20 / 14 / 5 / 1 | 7 |
| nightlight-shot-2 | 0.26 | -1.8 | -12.8 | -16.1 | 0.0 | 72 | 0.0007 | -106 | 57 / 20 / 16 / 7 / 1 | 7 |
| nightlight-shot-3 | 0.26 | -1.8 | -12.8 | -15.3 | 0.0 | 66 | 0.0004 | -110 | 51 / 20 / 15 / 12 / 2 | 7 |
| nightlight-shot-4 | 0.26 | -2.3 | -12.8 | -16.5 | 0.0 | 71 | 0.0002 | -135 | 61 / 20 / 13 / 5 / 1 | 7 |
| nightlight-reload | 1.32 | -9.3 | -22.0 | -25.2 | 0.4 | 1131 | 0.0000 | -158 | 52 / 18 / 22 / 8 / 1 | 22 |
| toy-shot-1 | 0.66 | -1.8 | -10.6 | -15.4 | 0.0 | 308 | 0.0001 | -128 | 84 / 5 / 7 / 2 / 1 | 17 |
| toy-shot-2 | 0.66 | -1.7 | -10.6 | -14.3 | 0.0 | 304 | 0.0001 | -124 | 81 / 6 / 7 / 4 / 2 | 17 |
| toy-shot-3 | 0.66 | -1.8 | -10.6 | -15.0 | 0.0 | 310 | 0.0002 | -111 | 85 / 5 / 6 / 3 / 1 | 17 |
| toy-burst | 0.98 | -1.6 | -9.8 | -13.7 | 0.0 | 391 | 0.0000 | -119 | 78 / 8 / 10 / 4 / 1 | 25 |
| cluster-pop-1 | 0.46 | -2.0 | -12.5 | -15.6 | 0.0 | 110 | 0.0001 | -114 | 56 / 17 / 18 / 7 / 2 | 12 |
| cluster-pop-2 | 0.46 | -1.7 | -12.5 | -15.3 | 0.0 | 108 | 0.0001 | -116 | 51 / 21 / 18 / 8 / 2 | 12 |
| toy-reload | 1.46 | -10.0 | -22.1 | -22.9 | 0.5 | 1306 | 0.0000 | -167 | 30 / 36 / 24 / 10 / 0 | 24 |
| mirror-shot-1 | 0.54 | -2.1 | -11.8 | -15.5 | 0.0 | 165 | 0.0001 | -125 | 75 / 8 / 10 / 6 / 1 | 14 |
| mirror-shot-2 | 0.54 | -2.4 | -11.8 | -15.3 | 0.0 | 166 | 0.0001 | -116 | 73 / 9 / 11 / 6 / 1 | 14 |
| mirror-shot-3 | 0.54 | -2.3 | -11.8 | -14.3 | 0.0 | 162 | 0.0000 | -137 | 63 / 9 / 17 / 10 / 1 | 14 |
| mirror-bounce | 0.38 | -2.1 | -14.5 | -15.3 | 0.0 | 59 | 0.0000 | -135 | 21 / 12 / 34 / 30 / 3 | 7 |
| mirror-reload | 1.24 | -11.5 | -22.3 | -23.2 | 0.4 | 1041 | 0.0000 | -165 | 6 / 34 / 43 / 16 / 1 | 20 |
| constellation-arc | 0.46 | -1.9 | -14.0 | -14.8 | 0.0 | 74 | 0.0001 | -134 | 27 / 10 / 23 / 31 / 10 | 12 |
| hit-1 | 0.24 | -2.4 | -15.5 | -19.8 | 0.0 | 62 | 0.0002 | -123 | 62 / 18 / 14 / 6 / 1 | 6 |
| hit-2 | 0.26 | -2.3 | -15.5 | -18.9 | 0.0 | 54 | 0.0001 | -122 | 54 / 19 / 20 / 6 / 2 | 6 |
| hit-3 | 0.25 | -2.3 | -15.5 | -18.9 | 0.0 | 66 | 0.0001 | -121 | 59 / 13 / 21 / 7 / 1 | 6 |
| hit-4 | 0.27 | -2.2 | -15.5 | -19.5 | 0.0 | 66 | 0.0002 | -133 | 68 / 10 / 12 / 8 / 1 | 7 |
| weak-1 | 0.58 | -2.8 | -13.2 | -16.5 | 0.0 | 164 | 0.0000 | -137 | 61 / 15 / 16 / 7 / 0 | 15 |
| weak-2 | 0.62 | -2.5 | -13.2 | -15.4 | 0.0 | 173 | 0.0000 | -146 | 46 / 19 / 27 / 7 / 1 | 16 |
| weak-3 | 0.60 | -2.7 | -13.2 | -15.3 | 0.0 | 163 | 0.0000 | -169 | 44 / 20 / 24 / 12 / 0 | 15 |
| stone-1 | 0.43 | -2.9 | -16.5 | -17.3 | 0.0 | 89 | 0.0000 | -140 | 14 / 20 / 33 / 30 / 2 | 10 |
| stone-2 | 0.46 | -2.4 | -16.5 | -17.4 | 0.1 | 88 | 0.0001 | -137 | 15 / 21 / 34 / 28 / 2 | 10 |
| stone-3 | 0.42 | -2.0 | -16.5 | -17.4 | 0.0 | 115 | 0.0000 | -148 | 13 / 25 / 28 / 31 / 3 | 10 |
| armor-deflect-1 | 0.45 | -3.1 | -14.5 | -15.1 | 0.0 | 122 | 0.0000 | -144 | 12 / 15 / 26 / 40 / 6 | 10 |
| armor-deflect-2 | 0.44 | -2.3 | -14.6 | -15.2 | 0.1 | 125 | 0.0000 | -149 | 17 / 13 / 26 / 40 / 5 | 10 |
| fall-1 | 1.50 | -7.5 | -15.0 | -15.1 | 0.2 | 868 | 0.0000 | -156 | 21 / 7 / 49 / 23 / 0 | 31 |
| fall-2 | 1.44 | -8.1 | -15.0 | -15.6 | 0.3 | 914 | 0.0000 | -148 | 22 / 26 / 32 / 20 / 1 | 30 |
| fall-3 | 1.38 | -6.2 | -15.0 | -17.0 | 0.3 | 724 | 0.0000 | -154 | 23 / 34 / 38 / 5 / 0 | 28 |
| fall-4 | 1.32 | -6.4 | -15.1 | -15.7 | 0.3 | 817 | 0.0000 | -148 | 28 / 26 / 40 / 5 / 0 | 27 |
| foe-pain-1 | 0.36 | -6.1 | -16.9 | -18.3 | 0.1 | 219 | 0.0000 | -118 | 11 / 32 / 55 / 2 / 0 | 7 |
| foe-pain-2 | 0.40 | -8.3 | -17.0 | -17.1 | 0.2 | 251 | 0.0000 | -125 | 0 / 2 / 87 / 10 / 0 | 7 |
| foe-pain-3 | 0.36 | -7.3 | -16.9 | -19.0 | 0.1 | 201 | 0.0000 | -127 | 1 / 74 / 24 / 1 / 0 | 7 |
| foe-pain-4 | 0.42 | -7.3 | -16.9 | -20.1 | 0.1 | 213 | 0.0000 | -125 | 1 / 86 / 12 / 0 / 0 | 8 |
| foe-pain-weak-1 | 0.62 | -6.8 | -14.7 | -15.7 | 0.1 | 387 | 0.0000 | -133 | 13 / 26 / 40 / 20 / 1 | 13 |
| foe-pain-weak-2 | 0.68 | -6.6 | -14.7 | -15.9 | 0.1 | 432 | 0.0000 | -124 | 4 / 37 / 43 / 14 / 2 | 15 |
| foe-pain-weak-3 | 0.60 | -8.4 | -14.7 | -14.7 | 0.1 | 372 | 0.0000 | -126 | 0 / 1 / 54 / 41 / 4 | 13 |
| boss-pain-1 | 1.08 | -5.1 | -13.3 | -15.4 | 0.1 | 674 | 0.0000 | -150 | 10 / 51 / 37 / 2 / 0 | 22 |
| boss-pain-2 | 1.18 | -3.2 | -13.3 | -14.9 | 0.1 | 768 | 0.0001 | -142 | 45 / 13 / 40 / 2 / 0 | 25 |
| boss-pain-3 | 0.96 | -4.7 | -13.3 | -15.4 | 0.1 | 572 | 0.0000 | -143 | 19 / 38 / 42 / 1 / 0 | 20 |
| foe-bark-alert-1 | 0.50 | -8.2 | -17.9 | -19.0 | 0.1 | 275 | 0.0000 | -115 | 4 / 24 / 68 / 3 / 0 | 9 |
| foe-bark-alert-2 | 0.54 | -8.5 | -18.0 | -22.7 | 0.1 | 347 | 0.0000 | -135 | 32 / 50 / 14 / 4 / 0 | 9 |
| foe-bark-alert-3 | 0.48 | -8.4 | -17.9 | -21.9 | 0.1 | 262 | 0.0001 | -143 | 5 / 75 / 18 / 2 / 0 | 9 |
| foe-bark-answer-1 | 0.42 | -9.3 | -18.9 | -21.7 | 0.1 | 233 | 0.0000 | -139 | 3 / 70 / 25 / 1 / 0 | 8 |
| foe-bark-answer-2 | 0.46 | -9.1 | -18.9 | -24.9 | 0.1 | 283 | 0.0000 | -126 | 8 / 83 / 8 / 0 / 0 | 8 |
| foe-bark-answer-3 | 0.44 | -10.1 | -18.9 | -19.3 | 0.2 | 285 | 0.0000 | -136 | 0 / 6 / 89 / 5 / 0 | 8 |
| foe-bark-flank-1 | 0.38 | -7.8 | -18.9 | -18.9 | 0.1 | 250 | 0.0000 | -98 | 0 / 0 / 42 / 38 / 19 | 7 |
| foe-bark-flank-2 | 0.44 | -8.6 | -18.9 | -18.9 | 0.0 | 263 | 0.0000 | -111 | 0 / 0 / 58 / 31 / 11 | 8 |
| foe-bark-flank-3 | 0.42 | -9.0 | -18.9 | -19.0 | 0.0 | 240 | 0.0000 | -103 | 0 / 4 / 55 / 32 / 9 | 8 |
| windup-1 | 0.60 | -10.3 | -17.1 | -17.1 | 0.2 | 518 | 0.0000 | -82 | 0 / 4 / 69 / 25 / 2 | 10 |
| windup-2 | 0.64 | -7.6 | -17.0 | -17.9 | 0.2 | 543 | 0.0000 | -73 | 9 / 19 / 65 / 6 / 1 | 11 |
| windup-3 | 0.62 | -11.4 | -17.0 | -17.0 | 0.1 | 538 | 0.0000 | -80 | 0 / 1 / 81 / 17 / 1 | 11 |
| rise-1 | 1.08 | -8.2 | -17.5 | -19.4 | 0.1 | 651 | 0.0000 | -149 | 46 / 9 / 33 / 13 / 0 | 22 |
| rise-2 | 1.00 | -9.5 | -17.5 | -20.5 | 0.2 | 699 | 0.0000 | -145 | 28 / 41 / 24 / 7 / 0 | 21 |
| rise-3 | 1.12 | -8.6 | -17.5 | -19.3 | 0.1 | 730 | 0.0000 | -148 | 48 / 12 / 31 / 9 / 0 | 23 |
| slash-1 | 0.34 | -5.6 | -16.4 | -16.4 | 0.0 | 247 | 0.0000 | -78 | 0 / 1 / 15 / 58 / 26 | 7 |
| slash-2 | 0.38 | -7.7 | -16.4 | -16.4 | 0.0 | 266 | 0.0000 | -82 | 0 / 1 / 31 / 50 / 17 | 7 |
| slash-3 | 0.34 | -7.0 | -16.4 | -16.4 | 0.0 | 225 | 0.0000 | -78 | 0 / 2 / 16 / 63 / 20 | 7 |
| pursuer-charge-1 | 1.12 | -6.3 | -13.5 | -16.1 | 0.1 | 799 | 0.0000 | -148 | 6 / 58 / 34 / 1 / 0 | 23 |
| pursuer-charge-2 | 1.06 | -5.5 | -13.6 | -17.2 | 0.1 | 738 | 0.0000 | -138 | 26 / 53 / 20 / 1 / 0 | 22 |
| teeth-chatter-1 | 0.62 | -2.0 | -19.0 | -19.1 | 0.0 | 416 | 0.0000 | -125 | 0 / 8 / 47 / 26 / 19 | 11 |
| teeth-chatter-2 | 0.66 | -1.9 | -18.9 | -19.0 | 0.0 | 470 | 0.0000 | -119 | 0 / 6 / 33 / 23 / 37 | 11 |
| teeth-bite-1 | 0.36 | -1.4 | -15.4 | -15.9 | 0.0 | 178 | 0.0000 | -136 | 23 / 3 / 6 / 39 / 28 | 7 |
| teeth-bite-2 | 0.38 | -1.8 | -15.4 | -16.1 | 0.0 | 179 | 0.0001 | -133 | 32 / 3 / 13 / 33 / 19 | 7 |
| phone-blast | 1.22 | -4.8 | -13.5 | -13.7 | 0.0 | 754 | 0.0000 | -146 | 20 / 2 / 63 / 15 / 0 | 25 |
| boss-tell-sweep-1 | 0.62 | -6.6 | -15.1 | -17.4 | 0.1 | 432 | 0.0000 | -129 | 30 / 27 / 39 / 4 / 0 | 13 |
| boss-tell-sweep-2 | 0.64 | -6.2 | -15.0 | -16.5 | 0.1 | 437 | 0.0000 | -130 | 14 / 29 / 51 / 6 / 0 | 14 |
| boss-tell-leap-1 | 0.64 | -6.0 | -14.6 | -16.4 | 0.2 | 502 | 0.0000 | -118 | 19 / 38 / 40 / 3 / 0 | 14 |
| boss-tell-leap-2 | 0.66 | -6.2 | -14.6 | -16.3 | 0.2 | 522 | 0.0000 | -122 | 15 / 43 / 37 / 4 / 0 | 14 |
| boss-tell-cast-1 | 0.78 | -7.5 | -15.0 | -16.2 | 0.2 | 577 | 0.0000 | -137 | 16 / 29 / 47 / 8 / 0 | 16 |
| boss-tell-cast-2 | 0.84 | -7.8 | -15.1 | -16.3 | 0.2 | 612 | 0.0000 | -124 | 34 / 12 / 48 / 5 / 0 | 18 |
