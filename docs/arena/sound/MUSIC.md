# Arena music

Made on 2026-12-25 with Google Flow Music (`fmusic`, model Lyria 4, `--instrumental --format wav`).
The files are in `scripts/arena/sound/music/`. Nobody has listened to them yet: everything here was judged by measurement.

## The files

All are MP3, 112 kbps, 44.1 kHz, stereo. Loudness and true peak were measured on the finished MP3s.

| File | Kind | Exact length | Samples | Tempo | Loudness | True peak | Size |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `fight.mp3` | loop, 48 bars | 90.000 s | 3,969,000 | 128 BPM (bar 1.875 s) | -18.0 LUFS | -2.6 dB | 1,261 KB |
| `boss.mp3` | loop, 32 bars | 54.857143 s | 2,419,200 | 140 BPM (bar 1.714286 s) | -18.0 LUFS | -2.3 dB | 769 KB |
| `puppet.mp3` | loop, 64 bars in 3/4 | 60.408345 s | 2,664,008 | 190.7 BPM (bar 0.943881 s) | -18.0 LUFS | -4.7 dB | 827 KB |
| `calm.mp3` | loop, 16 bars | 54.857143 s | 2,419,200 | 70 BPM (bar 3.428571 s) | -18.0 LUFS | -2.5 dB | 769 KB |
| `victory.mp3` | once | 8.960 s | 395,136 | free | -18.0 LUFS | -5.5 dB | 126 KB |
| `defeat.mp3` | once | 7.200 s | 317,520 | free | -18.0 LUFS | -5.0 dB | 102 KB |

Boss runs at exactly twice the tempo of calm.
Boss was asked for in D minor, but measures otherwise: its bass is F sharp, and F sharp, G sharp, C sharp and D sharp lead above it.

## Looping without a gap

An MP3 holds a little silence before and after the music. The files carry the LAME header that says how much, and ffmpeg gives back exactly the sample counts above. So does headless Chrome for `puppet.mp3`; the others and other browsers were not tested.

- Play the loops with `decodeAudioData` and an `AudioBufferSourceNode`, `loop = true`. An `<audio loop>` element can leave a gap.
- If `buffer.duration` is the length above, loop the whole buffer.
- If it is longer, the header was ignored. Set `loopStart = 0.025057` and `loopEnd = 0.025057 + length`, and start playing at `loopStart`.

## Clips and prompts

The raw WAVs are not in git (`.gitignore` does not cover them). Fetch one with `fmusic clips download <id>`.

### fight: "Night Arena", 127.68 s
Clip `047310f3-f7b7-4230-9ab2-c59f2877d786`

> Driving orchestral combat loop for a night arena game, exactly 128 BPM, 4/4, D minor, instrumental only, no vocals, no voices. Starts at full energy on the first beat and keeps the same steady level all the way: no intro, no breakdown, no build-up, no quiet middle section, no fade. Tense staccato strings in sixteenth notes, low brass stabs, dry ticking clock percussion on the eighths, deep taiko and frame drum, plucked oud and qanun phrases with a Cairo night colour (Hijaz on D), and small broken music-box fragments above. Dark, urgent, dreamlike, clear and punchy mix, leaving room for sound effects. Loops continuously.

Bars are counted from 0, with bar 0 at 0.002 s. Used: bars 8-15, 17-32, 41-48, 50-65 (from 14.996, 31.871, 76.871 and 93.746 s). Bars 16 and 49 are one-bar breaks about 8 dB quieter, so they were cut out. The second half of the loop is the clip's second pass, which is played differently. Each cut is 6 ms before the downbeat, with a 40 ms equal-power crossfade before it.

### boss: "Cogwheel Colossus", 86.67 s
Clip `7145e330-27a6-44f0-be14-b8c48d1650e5`

> Relentless boss battle loop against a giant living Clock, exactly 140 BPM, 4/4, D minor, instrumental only, no vocals, no lyrics, no solo singer. Starts at full force on the first beat and keeps the same steady level throughout: no intro, no breakdown, no quiet middle section, no fade. Relentless loud clockwork ticking on every eighth note, huge tolling cathedral bells on the downbeats, giant taiko and orchestral bass drums, wide wordless choir-like synthesizer pads, grinding low brass and cello ostinato, sharp string stabs. Monumental, terrifying, nightmarish, mechanical. Loops continuously.

Used: bars 8-39, from 13.766 s (bar 0 at 0.060 s). Bars 20-23 were about 5 dB quieter and are lifted by 3 dB. The cut is 8 ms before the downbeat, with a 40 ms equal-power crossfade before it.

### puppet: "Marionette Madness", take 1, 173.90 s
Clip `a601662d-4491-44c5-8113-3edda003cd6d`

> Relentless mad boss battle waltz for a fight against a giant living marionette, exactly 180 BPM, fast 3/4 time, three beats in every bar, D minor, instrumental only, no vocals, no choir, no singing. Starts at full force on the first beat and keeps the same steady loud level all the way: no intro, no breakdown, no quiet middle section, no ritardando, no fade. A broken, slightly out-of-tune music box and a celesta play a crooked spinning waltz theme; plucked piano wires and col legno strings tick on beats two and three; heavy low brass and huge drums strike beat one of every bar; frantic staccato strings push it on. Dark, grotesque, circus-like, driving, nightmarish, punchy and clear mix, leaving room for sound effects. Loops continuously.

It came out in C sharp minor, not in D minor. The whole clip is therefore played 5.95% faster (`asetrate=46722`), a semitone up: D minor, and 190.7 instead of 180 BPM. In the finished file D, F, G and A lead, and D sharp, F sharp and G sharp are all but absent.

Used, in bars of the clip with bar 0 at 0.0825 s: bars 64-87, 104-119 and 146-169. These are its loud sections; the intro, the breaks and the thin passages, 4 to 9 dB quieter, are left out. Bars 104-119 are lifted by 1.5 dB. Bars 146-153 are the clip's second pass over 64-71, so that the theme comes round twice in a loop. The cuts are 8 ms before the downbeat, with a 40 ms equal-power crossfade before it.

It is a waltz: the attacks below 120 Hz are 2.4 to 2.9 times as strong on beat one as on beats three and two. Levels of 0.4 s lie within 3.5 dB from the 5th to the 95th percentile, against 7 dB for fight and boss: it never lets up. It has 5.0 attacks a second, fight has 5.7 and boss 6.1.

Take 2 was dropped, clip `ef5c4345-82cb-4412-9df1-0c2f8cbd8d45`: in D minor, but its drums fall on every second bar and across the beat, not on each one.

### calm: "Starry Vigil", take 2, 198.28 s
Clip `c467904e-8797-4818-b093-9d7036c1d9cf`

> Very sparse, very quiet nocturnal ambient music, 70 BPM, 4/4, D minor, instrumental only, no vocals. Only two instruments all the way through: a solo celesta playing a few single notes per bar with long spaces, and one low sustained solo cello underneath, with a barely audible soft string pad. No drums, no percussion, no bass, no piano, no orchestra, no crescendo. It never grows: the last minute is exactly as soft and as empty as the first, no build, no climax, no second section, no added layers. A lonely, watchful night under a starry sky. Constant soft level, endless loop.

Used: bars 0-15, from 0 s. The clip grows about 7 dB louder at bar 16, so nothing after that is used. The clip starts on the first note, so there is no run-up to fade into: the crossfade is 4 ms and the room tail (below) carries the join.

Take 1 was dropped, clip `3596a04c-f849-4191-b0b9-ab50c8274163`: it jumped 12 dB after 26 s.

### victory: "Dawn Victorious", 15.23 s
Clip `985b66f2-9ed0-4ffc-bb9e-472cfa40bb7e`

> Very short 8-second victory stinger for a game, instrumental only, no vocals. Opens at once on the first beat with a bright brass and string rise and a big drum hit, qanun and celesta glissando sparkling like starlight, resolving from D minor to a warm radiant D major chord that rings out and decays naturally to silence. Dawn after a nightmare. One single short cue, then silence.

Used: 2.94 to 11.90 s, from the strongest attack, with a fade from 10.4 s. The D major chord arrives about 4 s in.

### defeat: "Game Over", take 2, 17.89 s
Clip `823214ea-60bb-4685-a7dc-264318fe5f0f`

> A single 7-second game-over sound cue, not a song, instrumental only, no vocals, no beat, no drums groove. On the first instant one deep tolling clock bell with a low drum boom, then a solo cello and low brass slide slowly down four notes in D minor while a music box slows and stops, ending on one held hollow low D minor chord that fades naturally into silence by second 8. Nothing after it. Total length 8 seconds.

Used: 0 to 7.20 s, with a fade from 5.0 s. Five strokes, one a second; the last is on D and rings out.

Take 1 was dropped, clip `880bfeab-d196-4546-bc25-24ec61ba322d`: 42 s long, and it ended in D major.

### The score of midnight

It is not here but with the effects, `scripts/arena/sound/effects/midnight.mp3` (14.1 s, mono), because it is cut to the seconds of the scene and built by the script there. See "The great clock and midnight" in `EFFECTS.md`.
It is in D minor like `puppet.mp3` and hands over to it at 12.5 s: one tooth of a music box at 12.19 s, a beat of the waltz (0.3146 s) before, and a quiet D from 12.5 to 14.1 s, about 5 to 10 dB below the waltz at the page's volumes. So the waltz has to start at 11.9 s, on its first bar.

## How they were finished

- **Room tail.** At each join the last 2 s before the cut go through a made-up room (noise that dies away in 1.4 s, or 3.5 s for calm). What still sounds after the cut is laid under the next bar, so held notes do not stop dead.
- **Level.** Gain to -18 LUFS, then a peak limiter with a 5 ms look-ahead that wraps round the loop. It never takes off more than 0.8 dB.
- **Encoding.** `ffmpeg -c:a libmp3lame -b:a 112k -write_xing 1 -id3v2_version 0 -map_metadata -1`. LAME turns the level down by about 0.4 dB; the gain allows for it.

## The seams, measured

Measured on the decoded MP3 played twice in a row. "Other bar lines" is the range over all uncut bar lines of the same file.

| | fight | other bar lines | boss | other bar lines | calm | other bar lines |
| --- | --- | --- | --- | --- | --- | --- |
| Level step, bar to bar | 0.3 dB | -2.7 to 2.2 | -1.8 dB | -3.4 to 2.8 | 0.0 dB | -3.0 to 2.1 |
| Spectrum step, bar to bar | 3.4 dB | 1.1 to 5.7 | 2.1 dB | 2.3 to 3.7 | 8.2 dB | 3.8 to 10.5 |
| Deepest 20 ms dip | -10.0 dB | -18.3 to -0.9 | -3.5 dB | -15.2 to -1.6 | -10.2 dB | -16.4 to -9.4 |

The puppet waltz, measured the same way at its two inner joins and at the loop point:

| | bar 24 | bar 40 | loop point | other bar lines |
| --- | --- | --- | --- | --- |
| Level step, bar to bar | 1.1 dB | 0.9 dB | -0.2 dB | -2.7 to 2.2 |
| Spectrum step, bar to bar | 4.8 dB | 4.7 dB | 4.4 dB | 2.2 to 6.3 |
| Deepest 20 ms dip | -7.5 dB | -3.6 dB | -2.7 dB | -8.9 to -1.5 |

The three joins inside fight (at 15, 45 and 60 s) also lie within that file's ranges. The largest sample steps near the cuts in fight and boss are drum attacks 5 to 8 ms after the cut, not clicks.

Vocals: each clip used was split with `fmusic stems`. The vocal stem is silent in every part used.

## Credits

Seven takes at about 5 credits and five stem splits at about 1 or less: about 40, of a limit of 60. This is an estimate. Another agent was using the same account, so the balance (30,394 before, 30,290 after) covers both.

The puppet waltz: two takes and one stem split, 11 credits, later the same day.
