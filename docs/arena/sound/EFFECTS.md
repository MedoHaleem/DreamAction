# Arena sound effects

76 mono mp3 files at 44.1 kHz in `scripts/arena/sound/effects/`, built by `scripts/arena/sound/build-effects.py`.
**Nobody has listened to them yet.** Everything below was judged by measurement only.

## Rebuilding

```
python scripts/arena/sound/build-effects.py              all of them
python scripts/arena/sound/build-effects.py shot fall    only names that start so
python scripts/arena/sound/build-effects.py --check      only measure
```

It needs python with numpy, ffmpeg and, for missing raw material, a signed in `fmusic`.
The raw performances are not in git. The script looks in `ARENA_SOUND_RAW` (or `dream-arena-sound-raw` in the temp folder) and downloads the clips by id; that costs no credits, but the clips must stay in the Flow Music library.
The same raw files give the same bytes. Loudness is the first number in each `@effect(...)` line; every layer has its gain in the `mix` call.

## The shot

| Layer | Aim | Measured on the four finished files |
|---|---|---|
| Crack, noise and a rimshot | 2 to 6 kHz, under 15 ms | highest at 2 to 4 ms, 20 dB down 8 to 10 ms in |
| Punch, a tom or crate hit and a falling tone | 150 to 400 Hz | highest at 17 to 19 ms, 10 dB down after 51 to 64 ms |
| Body, a falling sine and a taiko | about 120 to 45 Hz in 120 to 180 ms | 105 to 114 Hz at 16 ms, 45 to 48 Hz from about 140 to 170 ms |
| Overload | low end audible on small speakers | above 250 Hz alone still -18 LUFS, 5 dB under the full sound |
| Tail, dark air and glass grains | some 250 ms | file ends at 400 ms |
| 90% of the energy | before 240 ms | 131 to 134 ms |

- Peak -1.6 to -1.7 dB, the peak 5 dB above the average of the first 150 ms: dense, with an attack left. The peaks are rounded by a soft limiter, not cut.
- The four differ by 1.4 to 2 dB on average per third of an octave against shot-1, and by up to 4.5% in pitch.
- Ten shots at 0.24 s in a row, simply added, peak at 0.88 of full scale.
- Its loudest 400 ms are -12.8 LUFS. The other sounds of ordinary play lie lower: hurt -15.4, fall -16, weak -17, hit -20, stone -21, step -30. Louder are only the slam (-10), the defeat (-11.5), the two other weapons (-10.5 and -11.1), the landing angel (-8.8) and the Marionette (-9.3), and at midnight the strokes of the clock (-10.3 and, the loudest of all, -8.1).

## The two other weapons, and the angel's blow

Mean level in dB, of the finished files:

| File | First 50 ms | 150 to 400 ms | First 50 ms, only above 250 Hz | Loudest 400 ms LUFS | The same above 250 Hz |
|---|---|---|---|---|---|
| shot-1 | -5.1 | -21.1 | -9.4 | -12.8 | -18.1 |
| crescent-shot-1, -2 | -5.4, -5.2 | -11.5, -11.0 | -9.1, -8.9 | -11.1 | -15.5, -15.6 |
| telescope-shot-1, -2 | -5.6, -5.3 | -8.8, -8.0 | -8.7, -9.3 | -10.5 | -16.1, -16.2 |
| pursuer-slam | -6.2 | -7.8 | -17.6 | -10.0 | -19.3 |
| angel-land | -5.5 | -6.6 | -9.4 | -8.8 | -14.1 |

- The first instant of all guns is about equally loud, because the shot already fills the scale. The big ones are bigger by how long the low end stays: 10 to 13 dB more between 150 and 400 ms.
- The angel's blow is 1.2 dB louder than the slam, and 5 dB louder on a small speaker. Its gold opens from about 0.1 s and is full at 0.24 s, behind the thump.
- `lift` in the script raises what lies above some 250 Hz in these three. Without it they were almost all below 150 Hz.
- The guns are limited to -3 dB before the mp3 (`top`), since the mp3 adds up to 1.5 dB to a hard crack.
- Simply added, `angel-call` and then `angel-land` peak at 0.85 of full scale, two crescent shots 0.38 s apart at 0.93, the rifle with its reload at 0.83. **A crescent shot 50 ms after the blow reaches 1.61: the sum needs the limiter that `scripts/arena/sound.ts` has.**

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
| shot-1..4 | (crack) rimshot, (punch) tom or crate, (drums) taiko; synth crack, falling tones, dark air, glass grains |
| hit-1..3 | (punch) kick and crate, dulled; synth cloth |
| weak-1..2 | a hit; synth glass ring, (glass) strike played faster |
| fall-1..2 | (drums) taiko, synth sub drop, breath out, glass grains and a soft chord |
| stone-1..2 | (growl) wood clack; synth knock, chips, falling whine |
| empty | (growl) wood clack; two synth clicks |
| reload | cylinder out 0.12 s, six rising glass ticks from 0.27 to 0.71 s, spin 0.79 s, shut 0.95 s; (ringer) thunk, (crack) rimshot. A quiet hand on leather fills the start |
| crescent-shot-1..2 | two cracks 9 ms apart, a wide falling burst of air; (drums) taiko, (punch) crate, slower; synth sub 112 to 38 Hz, dark air, glass grains. The second is a tenth lower |
| telescope-shot-1..2 | (bolt) steel strike and white crack, twice; (drums) taiko; synth sub 108 to 34 Hz; (bolt) the long boom as echo, and four darker slaps at 0.17, 0.31, 0.5 and 0.72 s |
| crescent-reload | (bolt) latch 0.07 s, barrels fall open 0.17 s, shells seated at 0.52 and 0.77 s with a hollow brass note, snapped shut 1.12 s |
| telescope-reload | (bolt) handle up 0.07 s, back 0.31 s, cartridge seated 0.62 s, bolt home 0.93 s, locked 1.09 s; synth steel sliding between them |
| weapon-switch | synth leather and swing; (bolt) clasp at 0.05 s, the other weapon in the hand at 0.25 s |
| dodge | (whoosh) swing; synth air with a cloth flutter |
| hurt-1..2 | (punch) and (crack) low hits; synth sub, faint tone in the ear |
| windup | (growl) swell; two rough tones a tritone apart that rise and tremble faster, rising air, sudden end |
| slash | four synth claws 22 ms apart, ragged |
| rise | (growl) swell; synth rumble, moan, air and rubble |
| step-1..4 | (punch) kick; synth sole and grit, heel and then toe |
| phone-ring | (ringer) and (phone) bells struck by turns at about 21 a second; the tape speeds up and staggers |
| phone-blast | (drums) taiko, (phone) handset; synth sub, trembling gongs, a wave of air falling from 4 kHz |
| teeth-chatter, teeth-bite | (growl) wood clacks, played faster; synth clicks; the bite adds (punch) crate, thump and crunch |
| pursuer-step-1..2 | (drums) taiko and (metal) slam, slower; synth sub, rubble |
| pursuer-charge | (growl) roars at half speed; synth rough chest tones and a rattling rasp |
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

## Measurements

Of the decoded mp3 files. Loudest 400 ms: ffmpeg `ebur128`, momentary, with silence around the sound. Onset: first sample above 1% of the peak.
The files carry the LAME gapless header. ffmpeg and Chrome (headless, `decodeAudioData`) both take the encoder delay away: every onset is within 2.1 ms in both, and the eighteen of the Marionette and the five of midnight have the same length to the sample in both. Firefox and Safari were not tried; a decoder that ignores the header would add about 25 ms.

| File | Length s | Peak dB | Loudest 400 ms LUFS | The same above 250 Hz | Onset ms | 90% of energy by ms | DC | Last ms dB | Energy % <150 / 150-400 / 400-2k / 2-6k / >6k | kB |
|---|---|---|---|---|---|---|---|---|---|---|
| shot-1 | 0.40 | -1.6 | -12.8 | -18.1 | 0.1 | 131 | 0.0000 | -136 | 64 / 29 / 5 / 3 / 0 | 11 |
| shot-2 | 0.40 | -1.7 | -12.8 | -18.6 | 0.0 | 131 | 0.0000 | -137 | 65 / 28 / 5 / 2 / 0 | 11 |
| shot-3 | 0.40 | -1.7 | -12.8 | -18.2 | 0.0 | 131 | 0.0000 | -135 | 63 / 30 / 4 / 2 / 0 | 11 |
| shot-4 | 0.40 | -1.6 | -12.8 | -18.4 | 0.1 | 134 | 0.0001 | -118 | 66 / 26 / 6 / 2 / 0 | 11 |
| hit-1 | 0.20 | -2.7 | -20.4 | -24.9 | 0.1 | 44 | 0.0001 | -146 | 66 / 12 / 19 / 3 / 0 | 4 |
| hit-2 | 0.20 | -3.2 | -20.4 | -25.8 | 0.1 | 59 | 0.0000 | -144 | 76 / 7 / 15 / 2 / 0 | 4 |
| hit-3 | 0.20 | -2.8 | -20.5 | -26.4 | 0.0 | 43 | 0.0001 | -143 | 44 / 42 / 12 / 1 / 0 | 4 |
| weak-1 | 0.75 | -2.0 | -16.9 | -19.8 | 0.0 | 65 | 0.0000 | -112 | 62 / 10 / 17 / 9 / 2 | 13 |
| weak-2 | 0.75 | -2.0 | -16.9 | -20.0 | 0.0 | 73 | 0.0000 | -112 | 68 / 5 / 11 / 14 / 2 | 13 |
| fall-1 | 1.40 | -2.7 | -16.0 | -19.2 | 0.1 | 533 | 0.0000 | -95 | 67 / 3 / 9 / 15 / 6 | 23 |
| fall-2 | 1.40 | -3.0 | -15.9 | -18.6 | 0.0 | 488 | 0.0001 | -102 | 65 / 2 / 11 / 16 / 5 | 23 |
| stone-1 | 0.42 | -2.0 | -21.4 | -21.4 | 0.0 | 107 | 0.0000 | -114 | 0 / 0 / 43 / 50 / 7 | 8 |
| stone-2 | 0.42 | -2.5 | -21.4 | -21.4 | 0.0 | 142 | 0.0000 | -106 | 0 / 0 / 29 / 64 / 7 | 8 |
| empty | 0.13 | -3.4 | -26.4 | -26.5 | 0.0 | 41 | 0.0000 | -143 | 0 / 1 / 42 / 50 / 6 | 3 |
| reload | 1.12 | -3.3 | -23.5 | -25.1 | 0.8 | 971 | 0.0000 | -166 | 18 / 26 / 25 / 26 / 5 | 18 |
| crescent-shot-1 | 0.60 | -1.9 | -11.1 | -15.5 | 0.0 | 237 | 0.0001 | -136 | 78 / 10 / 5 / 4 / 2 | 15 |
| crescent-shot-2 | 0.60 | -1.4 | -11.1 | -15.6 | 0.0 | 238 | 0.0000 | -119 | 80 / 9 / 5 / 4 / 2 | 15 |
| telescope-shot-1 | 1.15 | -2.0 | -10.5 | -16.1 | 0.0 | 348 | 0.0000 | -137 | 79 / 13 / 6 / 2 / 0 | 29 |
| telescope-shot-2 | 1.15 | -1.3 | -10.5 | -16.2 | 0.0 | 356 | 0.0000 | -133 | 83 / 11 / 5 / 1 / 1 | 29 |
| crescent-reload | 1.30 | -4.6 | -23.3 | -25.8 | 0.6 | 1140 | 0.0000 | -114 | 8 / 62 / 21 / 8 / 0 | 21 |
| telescope-reload | 1.25 | -5.1 | -22.5 | -25.1 | 1.0 | 966 | 0.0000 | -129 | 5 / 53 / 27 / 13 / 1 | 20 |
| weapon-switch | 0.36 | -7.7 | -24.4 | -25.0 | 0.3 | 266 | 0.0000 | -99 | 0 / 31 / 42 / 24 / 3 | 7 |
| dodge | 0.28 | -4.3 | -21.4 | -21.6 | 0.7 | 156 | 0.0000 | -82 | 0 / 7 / 45 / 40 / 8 | 5 |
| hurt-1 | 0.60 | -2.2 | -15.4 | -25.8 | 0.1 | 262 | 0.0000 | -132 | 88 / 8 / 4 / 0 / 0 | 10 |
| hurt-2 | 0.60 | -2.2 | -15.4 | -27.1 | 0.2 | 271 | 0.0000 | -131 | 92 / 6 / 2 / 0 / 0 | 10 |
| windup | 0.60 | -7.9 | -18.5 | -21.2 | 0.4 | 567 | 0.0000 | -54 | 10 / 67 / 15 / 7 / 1 | 10 |
| slash | 0.30 | -6.6 | -17.4 | -17.5 | 2.0 | 170 | 0.0000 | -87 | 0 / 5 / 33 / 53 / 9 | 6 |
| rise | 1.00 | -8.6 | -19.0 | -23.9 | 0.9 | 771 | 0.0001 | -131 | 75 / 9 / 12 / 3 / 1 | 17 |
| step-1 | 0.17 | -6.7 | -30.4 | -33.7 | 0.1 | 20 | 0.0000 | -156 | 46 / 27 / 17 / 9 / 1 | 4 |
| step-2 | 0.17 | -7.4 | -30.5 | -33.2 | 0.0 | 21 | 0.0000 | -154 | 41 / 26 / 17 / 14 / 2 | 4 |
| step-3 | 0.17 | -6.4 | -30.5 | -32.4 | 0.0 | 18 | 0.0001 | -156 | 35 / 21 / 22 / 19 / 2 | 4 |
| step-4 | 0.17 | -8.0 | -30.5 | -33.7 | 0.0 | 20 | 0.0000 | -150 | 49 / 21 / 18 / 10 / 1 | 4 |
| phone-ring | 0.90 | -11.2 | -18.5 | -18.5 | 0.7 | 764 | 0.0000 | -78 | 0 / 0 / 46 / 52 / 2 | 15 |
| phone-blast | 1.30 | -4.4 | -13.4 | -17.5 | 0.0 | 406 | 0.0000 | -154 | 71 / 11 / 8 / 9 / 2 | 21 |
| teeth-chatter | 0.60 | -8.0 | -21.4 | -21.5 | 0.0 | 461 | 0.0000 | -165 | 0 / 0 / 76 / 22 / 2 | 10 |
| teeth-bite | 0.40 | -2.3 | -16.4 | -19.5 | 0.0 | 102 | 0.0001 | -144 | 58 / 8 / 29 / 6 / 0 | 7 |
| pursuer-step-1 | 0.80 | -3.8 | -17.4 | -24.2 | 0.2 | 303 | 0.0000 | -162 | 74 / 18 / 8 / 0 / 0 | 13 |
| pursuer-step-2 | 0.80 | -2.8 | -17.4 | -24.8 | 0.3 | 318 | 0.0000 | -160 | 81 / 12 / 7 / 0 / 0 | 13 |
| pursuer-charge | 1.00 | -3.6 | -14.0 | -17.7 | 0.5 | 729 | 0.0000 | -89 | 70 / 7 / 19 / 3 / 1 | 17 |
| pursuer-slam | 1.90 | -2.1 | -10.0 | -19.3 | 0.1 | 937 | 0.0000 | -154 | 85 / 10 / 5 / 0 / 0 | 38 |
| clock-tick | 0.30 | -2.5 | -20.4 | -22.3 | 0.0 | 42 | 0.0000 | -151 | 7 / 49 / 37 / 7 / 0 | 6 |
| clock-bell | 3.20 | -2.5 | -13.0 | -18.1 | 0.0 | 1714 | 0.0000 | -164 | 71 / 16 / 13 / 0 / 0 | 51 |
| clock-scythe | 1.00 | -4.8 | -13.9 | -15.6 | 1.1 | 641 | 0.0000 | -105 | 47 / 8 / 24 / 19 / 3 | 17 |
| clock-heart | 0.80 | -2.7 | -16.4 | -28.3 | 0.1 | 365 | 0.0000 | -166 | 90 / 9 / 1 / 0 / 0 | 13 |
| angel-call | 0.95 | -5.5 | -15.7 | -17.0 | 0.1 | 902 | 0.0000 | -53 | 42 / 6 / 33 / 16 / 3 | 16 |
| angel-land | 1.80 | -1.5 | -8.8 | -14.1 | 0.0 | 568 | 0.0000 | -132 | 76 / 10 / 11 / 2 / 1 | 43 |
| sight-in | 0.90 | -8.3 | -16.0 | -19.1 | 0.0 | 617 | 0.0000 | -117 | 56 / 19 / 13 / 10 / 2 | 15 |
| sight-out | 0.60 | -8.3 | -17.0 | -20.3 | 0.4 | 514 | 0.0001 | -63 | 41 / 39 / 8 / 9 / 3 | 10 |
| embrace-call | 0.70 | -6.6 | -18.5 | -19.8 | 0.1 | 561 | 0.0000 | -102 | 7 / 38 / 49 / 6 / 0 | 12 |
| embrace-close | 0.60 | -2.8 | -16.9 | -25.9 | 0.3 | 299 | 0.0000 | -158 | 82 / 15 / 3 / 0 / 0 | 10 |
| embrace-burst | 1.40 | -5.5 | -16.0 | -17.1 | 0.9 | 720 | 0.0000 | -136 | 22 / 23 / 33 / 17 / 5 | 23 |
| fizzle | 0.18 | -6.6 | -27.5 | -28.3 | 0.0 | 42 | 0.0000 | -124 | 0 / 61 / 18 / 18 / 3 | 4 |
| over | 3.00 | -2.5 | -11.5 | -22.1 | 0.1 | 1513 | 0.0000 | -155 | 88 / 8 / 4 / 0 / 0 | 60 |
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
| midnight | 14.10 | -1.7 | -13.5 | -15.0 | 1.1 | 11308 | 0.0000 | -153 | 32 / 27 / 35 / 5 / 1 | 277 |
