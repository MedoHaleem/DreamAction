# The Ninth Bed: script

The campaign of Dream Action, as the game plays it. It carries on from [SCRIPT.md](SCRIPT.md), the card game's script: whatever that says about the town, the people and the tone holds here too, unless section 2 says otherwise. The same words are data in `src/game/campaign/night-stories.ts` and, for the street talks, `src/game/campaign/townspeople.ts`: change both together. In a scene, braces at the end of a line are cues and are not read.

## 1. Premise

In one night, a man who sleeps standing up walks into eight neighbours' nightmares so they can finally go to bed. The ninth is his own, and he has never let anyone keep watch for him.

- **For whom:** players of action games, teens and up, who skip talk unless it pays.
- **How long (estimates):** about 30 minutes of reading, 40 minutes of clean play, 60 to 90 with falls.
- **What pulls:** *Why won't he sit down, and where do the nightmares go?* The town asks before the player has to, so the twist is not kept secret. The suspense is whether he will say yes.

| | Who asks him | What he answers |
|---|---|---|
| Prologue | Hamada: when it's your turn, who goes in for you? | Nothing |
| Act 2 opens | Umm Karim: when did you last lie down? | A busy night |
| In act 2 | Umm Karim again, once her wall is quiet | "I don't remember" |
| Act 3 opens | Idris: whose lamp is that, and who's at home? | "Mine." "Nobody" |
| In act 3 | Hamada: you stand like I stood. Samira: why do you do it? | Nothing. He has run out |
| Act 4 opens | Mariam and Kamal, then Sitt Esmat and her sheets | A copied answer |
| Level 9 | Sitt Esmat: ask me the other thing | "Would you stay?" |

## 2. How a night plays

Opening; three questions in any order; the player presses "May I look?"; permission and the keepsake; the offer of two memories, each of them an upgrade; he falls asleep on his feet; the level; a waking. **Won** and **left** are the two wakings. After **left** the offer comes again at once. Later visits play `again` or, after a win, `healed`.

- **What a line may know.** The nights of an act come in any order, so no line leans on another night of its own act. Acts 1 (Sayed, Kamal, Mariam), 2 (Umm Karim, Salma, Idris), 3 (Hamada, Samira) and 4 (Sitt Esmat) come in this order.
- **Nor does it lean on an answer.** One of the three is enough for "May I look?", so permission and the wakings must be clear to somebody who heard only one, whichever it was. Only the last night waits for all three: they are its story.
- **`left` never says that the fear caught him.** He stepped out. Nothing is lost. It is told after a fall in front of the boss as well, so it must not say that he never got that far.
- **Permission comes nine different ways:** Sayed says no and then haggles; Kamal is too polite to refuse; Mariam jokes; Umm Karim says yes for "a neighbour" and has to say it again as herself; Salma sets terms; Idris wants to hold the other end; Hamada says yes too fast and has it sent back; Samira's no is taken at its word; and the last yes is his own.
- **Different from SCRIPT.md:** the townspeople need him now; patients know of each other between acts; `fear`, `dark` and `tie` are gone; the old ending opens act 4; and he lies down, once.
- **He is never named.** Nobody says "Banisher" aloud.

## 3. The people

| | Voice | Wants from the talk | Underneath |
|---|---|---|---|
| **The banisher** | Short, dry, answers with a detail he has noticed | To get in, and not be asked anything | If he slept, nobody would stay |
| **Sayed**, 35 | Fast, jokes in passing, counts everything | To keep moving | He fell asleep walking, in traffic, and told his wife he tripped |
| **Kamal**, 64 | Courteous, theatrical, marks everything like a school paper | An audience | He is already forgotten |
| **Mariam**, 29 | Quick, tired, exact | That nobody worries | Being thanked was worse than being blamed |
| **Umm Karim**, 56 | Orders, questions, food | To ask and not be asked | She heard crying next door for years and never knocked |
| **Salma**, 19 | Ironic, precise, a step ahead of you | That you ask if she's ready, not where the hall is | She left in April. There is no exam |
| **Rayyis Idris**, 66 | Slow and beautiful, so that you forget the question | To describe the calm | He froze at the tiller, and they clapped |
| **Hamada**, 20 | Never ends a sentence that is about him | To be called | He wants to leave |
| **Samira**, 47 | A whisper. Six words where others use twenty | To be asked why, not how | Her voice didn't fail. She stopped |
| **Sitt Esmat**, 71 | Dry, unhurried, repeats your own words back | To change the sheets | She has been keeping watch for eleven months |

**Their jokes are alibis.** Before their act opens, the street talks in `townspeople.ts` tell the lie, and the opening takes it apart: Idris's wind that went home early, Salma's exam at nine, Umm Karim's lemons, Hamada's sixth glass, Samira's honey, Sitt Esmat's blanket. (Sayed's talks can also be heard in the street; his opening carries its own lie.)

## 4. The script

### Prologue

**EXT. CORNICHE AND NILE STREET - MIDNIGHT** · `prologue`

*River, a far dog, one shutter. The camera is on the painting of the town, then on the chair. The last question hangs: cut to the street, and the player walks.*

```text
[prologue.1] NARRATOR: Midnight by the river. Most of the lamps on Nile Street are out, and nobody on the street is asleep.  {PICTURE town_night}
[prologue.2] NARRATOR: A man in a blue coat walks along the corniche. He passes two benches without slowing down.
[prologue.3] HAMADA: Basha! Last free chair in town. Sit down before somebody with manners takes it.  {PICTURE scene_chair}
[prologue.4] BANISHER: I'll stand, thank you.
[prologue.5] HAMADA: At midnight? Nobody stands at this hour unless they're working.
[prologue.6] BANISHER: I am. I step into bad dreams, so the people who have them don't have to. Only if they say yes.
[prologue.7] HAMADA: Then forget your bed! The Ustaz outlasts my kettle, the pharmacy light never goes off, and Sayed walked into my awning.
[prologue.8] BANISHER: And you?
[prologue.9] HAMADA: Me? I'm working too. So answer me this, basha: when it's your turn to sleep, who steps in for you?
```

### Act one

#### 1. The Night Train · Sayed

```text
[name] Sayed
[role] Bread carrier, 35
[place] Between the bakery and the ahwa
[keepsake] the heel of a loaf
[rumour] He carries forty loaves on his head, twice a night, and nobody on the street has ever seen him stand still.
```

**EXT. NILE STREET, OUTSIDE THE BAKERY - NIGHT** · `train.opening`

*He is walking when the talk begins and hates that it stops him. Bread crackles on the rack.*

```text
[train.opening.1] SAYED: Walk with me, keep walking. If I stop, the bread goes cold and my legs give out.
[train.opening.2] BANISHER: Your elbow is scraped and there's road dust on both knees. What happened?
[train.opening.3] SAYED: I tripped. On a kerb. That's what I told my wife, and that's what I'm telling you.
[train.opening.4] BANISHER: I step into other people's bad dreams so they don't have to. I think you already had yours on your feet.
[train.opening.5] SAYED: That was a joke. You were supposed to laugh. Everybody laughs at that one.
[train.opening.6] BANISHER: I think you fell asleep on your feet, Sayed. And I think it happened before that kerb.
```

**"What did you see, asleep on your feet?"** · `train.dream`

*Painting dream_train. On the second line, the trunks: heavy thuds, slowed down.*

```text
[train.dream.1] SAYED: A train. I'm carrying trays down the aisle, and at the far end there's an oven with its door open.
[train.dream.2] SAYED: I throw a loaf into the oven, and the train speeds up. Trunks fall off the racks behind me. So I throw in another.
[train.dream.3] BANISHER: And if you stop throwing?
[train.dream.4] SAYED: I looked for the brake. There isn't one. Whoever built it never thought anybody would ask.
```

**"Where was this kerb?"** · `train.kerb`

*He stops smiling at the microbus, and starts again at the salt.*

```text
[train.kerb.1] SAYED: There wasn't one. I was crossing the station road. A microbus blared at me, and I woke up in the middle of it.
[train.kerb.2] SAYED: I had been asleep for half a street, with forty loaves on my head. I didn't drop a single one.
[train.kerb.3] BANISHER: What did your wife say?
[train.kerb.4] SAYED: She said, thank God you're so careful. What do I say to that? I say, pass the salt.
```

**"How many rounds do you do?"** · `train.rounds`

*Said over his shoulder, to the baker's door.*

```text
[train.rounds.1] SAYED: Two. It used to be one. Then came the rent, then school shoes. Did you know feet grow at night?
[train.rounds.2] BANISHER: You could tell the baker you're too tired for two.
[train.rounds.3] SAYED: The baker has a nephew who isn't tired. He's nineteen. He runs. If I slow down, he takes my round.
```

**PERMISSION** · `train.consent`

*He says no. The banisher does not push, only tells him the price. Crust snaps as the heel comes off.*

```text
[train.consent.1] SAYED: No. Thank you, but no. Somebody has to stay awake with you, and I have forty loaves going cold.
[train.consent.2] BANISHER: You'd stay awake the whole time. All you'd have to do is stand still.
[train.consent.3] SAYED: Stand still. You say that like it's nothing.
[train.consent.4] SAYED: Ten minutes. If the bread's cold, you pay for all forty. And take the heel of this loaf. I always save it for last.
[train.consent.5] BANISHER: Ten minutes. And I pay for all forty.
[train.consent.6] SAYED: Thirty-nine. The baker counts forty, I eat one. Yes, go in, before my feet remember how to stand.
```

**THE OFFER** · `train.offer`

*Heard before every dream. Then: "Enter with the two lamps she leaves on" (lamplighter) or "Enter with the warm flour sacks" (blanket).*

```text
[train.offer.1] BANISHER: Lend me one good memory for the journey, Sayed. Something warm. You'll get it back.
[train.offer.2] SAYED: The two lamps my wife leaves on, at the window and on the stairs. Or the flour sacks by my father's oven. Choose.
```

**WAKING, WON** · `train.won`

*Both his feet are flat on the ground. He listens. No wheels.*

```text
[train.won.1] SAYED: Is it quiet? I've had wheels roaring in my ears for months. I thought it was the street.
[train.won.2] BANISHER: The fire is out. Once nobody fed the oven, the train rolled to a stop by itself.
[train.won.3] SAYED: My legs are shaking. That's good, isn't it? They're asking for something again. They had stopped asking.
[train.won.4] SAYED: I'm going to tell my wife there never was a kerb. Then I'll lie down before she can answer.
[train.won.5] SAYED: It's funny what you notice standing still. That student on the bench by the river hasn't turned a page all night.
```

**WAKING, LEFT** · `train.left`

*The offer follows at once.*

```text
[train.left.1] SAYED: You're back! I didn't move, not one step. I want that written down somewhere.
[train.left.2] BANISHER: I got off early. The train is still running, and I'd like to catch it again.
[train.left.3] SAYED: My ten minutes aren't up. Yes, go back in. I'm getting good at standing still.
```

**AGAIN** · `train.again`

*Every visit before the dream is won. The offer follows.*

```text
[train.again.1] SAYED: Yes, I know, I'm walking. Say the word and I'll stop. Ten minutes, like a lamp post. Better looking, though.
[train.again.2] BANISHER: Then stop right here, Sayed. I'll go in.
```

**HEALED** · `train.healed`

*Every visit after it.*

```text
[train.healed.1] SAYED: I told my wife about the kerb. She hit me with a slipper, then wouldn't let go of me or the slipper.
[train.healed.2] SAYED: The second round goes to the baker's nephew now. I'm finishing this one, and I'm walking it. Let him run.
```

#### 2. The Erased Street · Kamal

```text
[name] Ustaz Kamal Mansour
[role] Retired geography teacher, 64
[place] The ahwa on Nile Street
[keepsake] a glass of tea
[rumour] He sets the backgammon board for two every night, keeps one chair empty, and plays both sides himself.
```

**EXT. AHWA, NILE STREET - NIGHT** · `street.opening`

*Dice in a cup, a board set for two.*

```text
[street.opening.1] NARRATOR: At the edge of the ahwa, an old man in a rust-brown cardigan studies a backgammon board set for two. One chair is empty.
[street.opening.2] KAMAL: Ah, a visitor! Welcome. Only not that chair, if you please. Pull one from the next table.
[street.opening.3] BANISHER: Thank you, Ustaz, I prefer to stand. The waiter says you outlast his kettle every night.
[street.opening.4] KAMAL: So the boy gossips now! And does he say I sit here hiding from my pillow?
[street.opening.5] BANISHER: He says a good man hasn't slept in weeks. That's my work: I enter bad dreams so their owners don't have to.
[street.opening.6] KAMAL: A man who enters dreams! Unusual. But thirty-six years teaching geography taught me to like unusual things. Speak.
```

**"What happens when you try to sleep?"** · `street.dream`

*Staged in the town line by line: classroom, register, the empty signature box. Do not change these three lines.*

```text
[street.dream.1] KAMAL: Nothing dramatic. No monsters. Only my old classroom on the third floor, smelling of chalk and river damp.
[street.dream.2] KAMAL: I open the register for the morning roll. Forty names, and not one boy answers. Not a cough, not a chair scraping.
[street.dream.3] KAMAL: Then my finger reaches the bottom, where the teacher signs his name. The page is completely blank.
```

**"Does your family know?"** · `street.family`

*He defends the lie before he admits it.*

```text
[street.family.1] KAMAL: Heaven forbid! Tariq is in Munich, Nadia in Toronto, with babies and winter to worry about. They call every Friday at eight.
[street.family.2] KAMAL: What would I tell them? That their father sits by the Nile listening for footsteps? No. I tell them I sleep like a stone.
[street.family.3] BANISHER: That's a heavy lie to carry every Friday, Ustaz.
[street.family.4] KAMAL: Lighter than hearing them worry across an ocean. Though a stone doesn't lie awake naming every bend of the Nile.
```

**"Who remembers you here?"** · `street.help`

*Two people who have not forgotten him.*

```text
[street.help.1] KAMAL: The waiter, bless his noisy tray. He sets my glass down without asking: two and a half sugars, stirred twice.
[street.help.2] KAMAL: Last month on the corniche, a giant with a beard down to his chest clapped my shoulder. Little Mahmoud, class of ninety-eight!
[street.help.3] KAMAL: He named every bend of the river from here to Aswan, right under the streetlamp. Almost made an old fool weep.
[street.help.4] BANISHER: A student who still knows his map all these years later is worth more than any register, Ustaz. Hold on to him.
```

**PERMISSION** · `street.consent`

*Too polite to refuse. Tea on the second line.*

```text
[street.consent.1] KAMAL: Into an old teacher's head? You'll find river deltas and misplaced spectacles, my boy.
[street.consent.2] KAMAL: Here, take my tea glass. Strange thing: whenever I nod off, it stays full and cold as a stone.  {SOUND tea}
[street.consent.3] BANISHER: Keep your seat under the lamps. Stay awake while I go in and take that empty chair across from you.
[street.consent.4] KAMAL: Tell me honestly, son. Walking through other people's shadows, doesn't it tire you? You have weary eyes under that hat.
[street.consent.5] BANISHER: Better my eyes than yours, Ustaz. I know how to shake it off before morning.
[street.consent.6] KAMAL: Stubborn as a headmaster! Go on, then, before I remember my manners and refuse you.
```

**THE OFFER** · `street.offer`

*Heard before every dream. Then: "Enter with Mahmoud's map of the river" (telescope) or "Enter with the Friday telephone call" (embrace).*

```text
[street.offer.1] BANISHER: Lend me one good memory, Ustaz. I want to hold it from the moment I step inside.
[street.offer.2] KAMAL: Gladly. Take Mahmoud, who still knows every bend of the river. Or the Friday call, both my children on one line. Choose.
```

**WAKING, WON** · `street.won`

*The silence goes. He passes the player on to Hamada, whom nobody asks. On the last line the empty chair goes to the next table.*

```text
[street.won.1] KAMAL: Bless my soul! For a moment my head rang like the schoolyard at recess. What a wonderful racket!
[street.won.2] BANISHER: There was someone in that chair the whole time, Ustaz. And your name is written at the bottom of the register.
[street.won.3] KAMAL: The silence has lifted right off my chest! Look at me: my eyelids are too heavy even for backgammon.
[street.won.4] KAMAL: One thing, my friend. The boy with the tray knows how every soul here takes his tea. Has anyone asked what he wants?
[street.won.5] NARRATOR: Somebody at the next table asks for the spare chair. Kamal smiles and waves them over.  {SOUND company}
```

**WAKING, LEFT** · `street.left`

*The offer follows at once.*

```text
[street.left.1] KAMAL: Welcome back, my friend. I listened for my schoolyard the whole time, and heard only the street.
[street.left.2] BANISHER: I stepped out into the corridor, Ustaz. The erased street is still there, and I want to go back for it.
[street.left.3] KAMAL: Then you are late, not expelled! Go back in, my boy, and no running on the stairs.
```

**AGAIN** · `street.again`

*Every visit before the dream is won. The offer follows.*

```text
[street.again.1] KAMAL: Back already? I have been playing both sides of the board, and I am still losing to myself.
[street.again.2] BANISHER: Save your luck for a real match, Ustaz. Let me finish my work first.
```

**HEALED** · `street.healed`

*Every visit after it.*

```text
[street.healed.1] KAMAL: Look at me, yawning in the street like a boy in first period. After this glass, I am going straight to bed.
[street.healed.2] KAMAL: If you ever give up that rule against chairs, come back tomorrow. I will teach you to lose at backgammon properly!
```

#### 3. The Endless Pharmacy · Mariam

```text
[name] Mariam Adel
[role] Night-shift pharmacist, 29
[place] The all-night pharmacy
[keepsake] the night keys
[rumour] She checks every label three times under the lamp, then watches the street as if waiting for a box to come back.
```

**INT./EXT. PHARMACY DOORWAY - NIGHT** · `pharmacy.opening`

*White tubes hum over the counter.*

```text
[pharmacy.opening.1] NARRATOR: A young pharmacist stands in her doorway, half in the white light of the shop and half in the dark street.
[pharmacy.opening.2] MARIAM: We're open. If you need something, come in out of the damp.
[pharmacy.opening.3] MARIAM: Wait. The blue coat. The stars on the tie. My sister really did write to you.
[pharmacy.opening.4] BANISHER: Twice, Doctora. She said you haven't slept through a morning in months.
[pharmacy.opening.5] MARIAM: She talks too much. Come in. The street is quiet, the kettle is on, and I'm too tired to be proud.
```

**"What happens when you sleep?"** · `pharmacy.dream`

*Staged in the town line by line: counter, box, label, reaching. Do not change these four lines.*

```text
[pharmacy.dream.1] MARIAM: I'm back at this counter. Same shelves, same white light, except the queue runs out the door into the dark.
[pharmacy.dream.2] MARIAM: I check a box three times. Name, dose, strength. Then I hand it over, and the label changes in their hand.
[pharmacy.dream.3] BANISHER: Changes to what?
[pharmacy.dream.4] MARIAM: I never see. They walk out before I can call them back, and I wake up reaching over the glass.
```

**"When did this start?"** · `pharmacy.start`

*The answer to this one comes back in `won`.*

```text
[pharmacy.start.1] MARIAM: October, after a double shift. I gave an old man fifty milligrams instead of twenty-five.
[pharmacy.start.2] MARIAM: He caught the mistake before he took one. He brought the box back after breakfast and thanked me for fixing it.
[pharmacy.start.3] BANISHER: So nobody was hurt.
[pharmacy.start.4] MARIAM: Tell my hands that. I read shampoo bottles twice in the shower now, just to be sure.
```

**"What helps on a long shift?"** · `pharmacy.help`

*Two good memories, before either is chosen.*

```text
[pharmacy.help.1] MARIAM: My sister's voice notes. Five minutes about her awful cat, and I remember there's a world outside this shop.
[pharmacy.help.2] MARIAM: And a little boy with a bad fever last winter. He came back in April just to show me how tall he'd grown.
[pharmacy.help.3] BANISHER: Keep him in mind, Doctora. Good memories do heavy work where I'm going.
```

**PERMISSION** · `pharmacy.consent`

*Keys on the first line.*

```text
[pharmacy.consent.1] MARIAM: If you think you can clear my head, try. Take the night keys. I'm always holding them when I doze off.  {SOUND keys}
[pharmacy.consent.2] BANISHER: Stay here in the light with the door open. Stay awake, Doctora. I'll go in and face it for you.
[pharmacy.consent.3] MARIAM: Wait. You're going to sleep standing up? At least take the stool behind the counter.
[pharmacy.consent.4] BANISHER: Force of habit. It's easier to wake up sharp on my feet when things get rough in there.
[pharmacy.consent.5] MARIAM: Suit yourself. Go on, before a customer walks in and wonders why we're both staring at my keys.
```

**THE OFFER** · `pharmacy.offer`

*Heard before every dream. Then: "Enter with the little boy's paper stars" (nightlight) or "Enter with her sister's voice note" (sight).*

```text
[pharmacy.offer.1] BANISHER: Lend me one good memory, Doctora. It will be with me from the first minute inside.
[pharmacy.offer.2] MARIAM: Take the paper stars a boy cut for my window, or my sister's voice note. Five minutes of her and the shop goes quiet. Choose.
```

**WAKING, WON** · `pharmacy.won`

*The box from October is the wrong dose. She says what she could not: he thanked her. Then, on the last line, she sits.*

```text
[pharmacy.won.1] MARIAM: Wait. The tightness behind my eyes just let go. All at once.
[pharmacy.won.2] BANISHER: It's done. There was one box left in there, from October: the wrong one. It was waiting for somebody to blame you.
[pharmacy.won.3] MARIAM: He thanked me. I gave him the wrong dose and he thanked me. There's no shelf for that.
[pharmacy.won.4] BANISHER: Then it comes off the counter. From now on, the name on the box stays where it belongs.
[pharmacy.won.5] MARIAM: God, I can actually yawn. Do you know who else is awake? A woman who stands where the ahwa's lights end. Never a word.
[pharmacy.won.6] NARRATOR: She pulls the stool out from behind the counter and, for the first time tonight, sits down.  {SOUND sits}
```

**WAKING, LEFT** · `pharmacy.left`

*The offer follows at once.*

```text
[pharmacy.left.1] MARIAM: You're back. I held your sleeve the whole time, in case you tipped over.
[pharmacy.left.2] BANISHER: I stepped out for air. The queue is still in there, Doctora, and they're holding my place.
[pharmacy.left.3] MARIAM: Of course they gave you a number. All right, go back in. I'll keep the kettle warm.
```

**AGAIN** · `pharmacy.again`

*Every visit before the dream is won. The offer follows.*

```text
[pharmacy.again.1] MARIAM: Still quiet out there. I wiped the counter twice while you were gone, just to keep my hands busy.
[pharmacy.again.2] BANISHER: Let's give your hands a rest, Doctora. Ready when you are.
```

**HEALED** · `pharmacy.healed`

*Every visit after it.*

```text
[pharmacy.healed.1] MARIAM: Morning relief takes over at seven. The first thing I'll do is turn off my phone and close the curtains.
[pharmacy.healed.2] MARIAM: Sure I can't pour you tea before you go? It's the least the pharmacy owes you.
```

#### Before act two

**EXT. NILE STREET, UNDER A LAMP - NIGHT** · `act2`

*Once, when act 1 is over. Three windows go dark. Bags rustle, and she is in his way. She has noticed the coat.*

```text
[act2.1] NARRATOR: Three people on Nile Street can sleep now. A woman with two full shopping bags is standing in his way.  {PICTURE scene_question}
[act2.2] UMM_KARIM: So it's you. The bread man stood still to wish me good night, and the pharmacist yawned in my face. It was lovely.
[act2.3] BANISHER: They did the hard part. They both said yes.
[act2.4] UMM_KARIM: Hm. Turn around. Not one crease behind the knees. When did you last lie down, son?
[act2.5] BANISHER: It's been a busy night.
[act2.6] UMM_KARIM: I asked my four boys about one broken window. That answer was just as short, and just as false.
[act2.7] BANISHER: Who else is still awake?
[act2.8] UMM_KARIM: He changes the subject! Salma, on her bench. Idris, who blames the wind. And some woman who went out for lemons.
```

### Act two

#### 4. The Loose Rooftops · Umm Karim

```text
[name] Umm Karim
[role] Neighbour, 56, mother of four boys
[place] Nile Street, the long way home
[keepsake] a lemon
[rumour] She goes down for lemons every night and takes the long way home, past a flat that has stood empty for two years.
```

**EXT. NILE STREET, UNDER A BALCONY - NIGHT** · `rooftops.opening`

*Bags down, arms folded. She talks about somebody else, and both of them know it.*

```text
[rooftops.opening.1] UMM_KARIM: Not me, son. I sleep fine. It's a woman I know who can't.
[rooftops.opening.2] BANISHER: What's her name?
[rooftops.opening.3] UMM_KARIM: What does it matter? A neighbour. Bad knees, big opinions. You wouldn't notice her.
[rooftops.opening.4] BANISHER: And does this neighbour go out for lemons at midnight?
[rooftops.opening.5] UMM_KARIM: She goes out so she won't be home. There. Now ask me about her, and stop looking at me like that.
```

**"What does this neighbour dream?"** · `rooftops.dream`

*Painting dream_rooftops. On the second line, a shutter, slow.*

```text
[rooftops.dream.1] UMM_KARIM: She's on the roof, taking in washing that isn't hers. All the roofs have come loose and float like boats.
[rooftops.dream.2] UMM_KARIM: Shutters bang, and behind every one somebody is crying. She turns to look, and they stop. Every time, they stop.
[rooftops.dream.3] BANISHER: Is anybody up there with her?
[rooftops.dream.4] UMM_KARIM: The water tank. Fat old thing on iron legs. It heard everything and never said a word. It's full, son. Up to the lid.
```

**"Who lived behind the wall?"** · `rooftops.wall`

*The slowest answer in act two.*

```text
[rooftops.wall.1] UMM_KARIM: A young wife. Six years living next door. Lovely hair. She borrowed an egg once and brought me back two.
[rooftops.wall.2] UMM_KARIM: At night I could hear her crying through the wall. Not loud. So this woman I know turned up the radio. Good songs, too.
[rooftops.wall.3] BANISHER: Did she ever knock?
[rooftops.wall.4] UMM_KARIM: One morning there was a moving van. Then an open door, and a clean square where the carpet had been. No. She never knocked.
```

**"What do her boys say?"** · `rooftops.boys`

*She laughs first. The last line takes the laugh back.*

```text
[rooftops.boys.1] UMM_KARIM: They say, Mama, you can't carry the whole building. They've never carried a bag upstairs, so what do they know?
[rooftops.boys.2] BANISHER: Did they ever hear anything?
[rooftops.boys.3] UMM_KARIM: The youngest did. He was nine. He asked, Mama, who's crying? And I told him to go to sleep, it was the pipes.
```

**PERMISSION** · `rooftops.consent`

*A bargain: an answer for an answer. He will not take a neighbour's yes, so she gives her own. Bags rustle; the lemon was at the bottom.*

```text
[rooftops.consent.1] UMM_KARIM: In my kitchen, an answer costs an answer. You look at my dream, and then you owe me one.
[rooftops.consent.2] BANISHER: Which question do I owe you?
[rooftops.consent.3] UMM_KARIM: You know which one, son. I'll collect it when you get back.
[rooftops.consent.4] UMM_KARIM: Hold this lemon. There's one at the bottom of my bag every night. I don't need lemons, son. I needed somewhere to walk.
[rooftops.consent.5] BANISHER: I need a yes, Umm Karim. And I can't take it from a neighbour.
[rooftops.consent.6] UMM_KARIM: Then take it from me. The crying came through my wall. Yes. Go on up, and mind the edge.
```

**THE OFFER** · `rooftops.offer`

*Heard before every dream. Then: "Enter with the eclipse on the roof" (crescent) or "Enter with the bus she stopped" (stand).*

```text
[rooftops.offer.1] BANISHER: Lend me one good memory, Umm Karim. Something solid, for a roof that won't hold still.
[rooftops.offer.2] UMM_KARIM: The eclipse we watched from my roof, four boys and one pair of dark glasses. Or the day I stopped a bus in the road. Choose.
```

**WAKING, WON** · `rooftops.won`

*She has the radio off, inside her head. She collects what he owes her, and he pays.*

```text
[rooftops.won.1] UMM_KARIM: Listen to that. No radio, and I can stand the quiet.
[rooftops.won.2] BANISHER: The tank is empty. You held that water for years. And it was never the pipes you heard.
[rooftops.won.3] UMM_KARIM: The young wife next door. She left two years ago, and I never knocked. I have her mother's number. What do I say?
[rooftops.won.4] BANISHER: Tell her you heard her.
[rooftops.won.5] UMM_KARIM: At a decent hour, I will. And now you owe me, son. When did you last lie down?
[rooftops.won.6] BANISHER: I don't remember.
[rooftops.won.7] UMM_KARIM: Finally, a true answer. Now go and talk to Hamada. That boy says everything on this street except how he feels.
```

**WAKING, LEFT** · `rooftops.left`

*The offer follows at once.*

```text
[rooftops.left.1] UMM_KARIM: There you are. You were swaying, so I put a bag down on each side of you. Don't laugh. It worked.
[rooftops.left.2] BANISHER: I came down for a minute. The roofs are still loose up there.
[rooftops.left.3] UMM_KARIM: Then go back up. I said yes, and I'll say it again. And hold on to something this time.
```

**AGAIN** · `rooftops.again`

*Every visit before the dream is won. The offer follows.*

```text
[rooftops.again.1] UMM_KARIM: I've unpacked and repacked both bags while you were gone. Twice. These potatoes have seen more of the street than my boys.
[rooftops.again.2] BANISHER: I still have your lemon. Shall I go back up?
```

**HEALED** · `rooftops.healed`

*Every visit after it.*

```text
[rooftops.healed.1] UMM_KARIM: I wrote down what I'll say when I call her. All those years, and it came to one line.
[rooftops.healed.2] UMM_KARIM: Now you. There's soup upstairs and it's hot, and that is not a question.
```

#### 5. The Clock Tower · Salma

```text
[name] Salma
[role] Engineering student, 19
[place] The bench by the river
[keepsake] a bridge on squared paper
[rumour] She's studying by the river for an exam at nine, and she hasn't turned a page since midnight.
```

**EXT. BENCH BY THE RIVER - NIGHT** · `stairwell.opening`

*Phone light from below. A book open at page two. Her patter runs until he asks the one plain question.*

```text
[stairwell.opening.1] SALMA: If you came to tell me to sleep, get in line. Exam at nine, four hundred pages, and I'm on page two.
[stairwell.opening.2] BANISHER: You were on page two at midnight.
[stairwell.opening.3] SALMA: It's a very good page.
[stairwell.opening.4] BANISHER: Which exam hall is it in?
[stairwell.opening.5] SALMA: Nobody asks that. They ask if I'm ready. You weren't supposed to ask that.
```

**"What do you hear when you close your eyes?"** · `stairwell.dream`

*Painting dream_stairwell. On the second line, a knock, slowed down.*

```text
[stairwell.dream.1] SALMA: Clocks. A whole wall of them, and every one says it's nearly time. I'm at the top of a tower and the only way out is down.
[stairwell.dream.2] SALMA: Something at the bottom is striking the hour. I run, and it counts faster. It's always almost twelve.
[stairwell.dream.3] BANISHER: And what happens at twelve?
[stairwell.dream.4] SALMA: They all turn to look at me. My mother, my professor, the man who sold me the calculator. I have to say I quit.
```

**"When were you last in that hall?"** · `stairwell.hall`

*Flat, as if she were reading out a receipt.*

```text
[stairwell.hall.1] SALMA: March. I failed two papers, so I took a week off to catch up. Then another week to catch up on the first week.
[stairwell.hall.2] SALMA: In April I took my name off the exam list. It takes four minutes. Nobody even looked up.
[stairwell.hall.3] BANISHER: And the group chat?
[stairwell.hall.4] SALMA: I'm still in it. I send everyone my notes. They call me a lifesaver.
```

**"Why all the bridges?"** · `stairwell.bridges`

*The only time she raises her voice.*

```text
[stairwell.bridges.1] SALMA: Because I'm good at bridges! That's the stupid part. I just can't build one with a clock on the wall.
[stairwell.bridges.2] BANISHER: Who knows that?
[stairwell.bridges.3] SALMA: You. And the river. And the river won't tell my mother.
```

**PERMISSION** · `stairwell.consent`

*She sets terms before she says yes. Paper unfolds.*

```text
[stairwell.consent.1] SALMA: Wait. Terms. I dropped out in April. My mother still thinks I have an exam at nine, and I'll tell her myself.
[stairwell.consent.2] BANISHER: I'll go in and meet whatever is striking the hour. What you tell her is still yours to say.
[stairwell.consent.3] SALMA: That's annoyingly fair.
[stairwell.consent.4] SALMA: Okay. Yes, go in. Take this. It's my bridge drawing, and it's the only thing in my bag that isn't a lie.
[stairwell.consent.5] BANISHER: Will it stand?
[stairwell.consent.6] SALMA: It's only paper. Go, before I work out how late it is.
```

**THE OFFER** · `stairwell.offer`

*Heard before every dream. Then: "Enter with her father's alarm clock" (toy) or "Enter with the view from the crane" (sight).*

```text
[stairwell.offer.1] BANISHER: Lend me one good memory, Salma. I have deep pockets.
[stairwell.offer.2] SALMA: My father's alarm clock. I took it apart and it rang with three parts left over. Or the view from a crane, unhurried. Choose.
```

**WAKING, WON** · `stairwell.won`

*She looks for the time and does not want to know it. She sends him to Samira.*

```text
[stairwell.won.1] SALMA: It stopped. The counting. I've had it so long I thought it was my heartbeat.
[stairwell.won.2] BANISHER: It struck twelve, and then it was over. It's only a bell, Salma. That's all it knows how to do.
[stairwell.won.3] SALMA: Then there's no exam at nine. There's breakfast with my mother, and I'm telling her before the eggs.
[stairwell.won.4] BANISHER: Would it help if I came along?
[stairwell.won.5] SALMA: In that tie? She'd talk only to the tie.
[stairwell.won.6] SALMA: You know who sang at her wedding? Samira. She stands where the ahwa's lights end. She doesn't even hum now.
```

**WAKING, LEFT** · `stairwell.left`

*The offer follows at once.*

```text
[stairwell.left.1] SALMA: I timed you. Then I made myself stop timing you. That was the hard part.
[stairwell.left.2] BANISHER: I came out for a minute. The tower is still counting.
[stairwell.left.3] SALMA: Let it count. Go back in. I'm still saying yes, and I'm not going anywhere.
```

**AGAIN** · `stairwell.again`

*Every visit before the dream is won. The offer follows.*

```text
[stairwell.again.1] SALMA: I turned the page. Page three. You missed a historic moment.
[stairwell.again.2] BANISHER: Save page four for me. Shall I go in?
```

**HEALED** · `stairwell.healed`

*Every visit after it.*

```text
[stairwell.healed.1] SALMA: I left the group chat. All those messages, and then one small grey line: Salma left. That's all it says.
[stairwell.healed.2] SALMA: I've started a new bridge. No professor, no marks. I just want to see if it stands.
```

#### 6. The Storm Bridge · Rayyis Idris

```text
[name] Rayyis Idris
[role] Felucca captain, 66
[place] The river wall, by the boats
[keepsake] the end of a mooring rope
[rumour] There's never any wind for his felucca, he says. The washing on the balconies says otherwise.
```

**EXT. RIVER WALL, BY THE BOATS - NIGHT** · `bridge.opening`

*Above them the washing stands straight out in the wind that he says is not there. Rope creaks.*

```text
[bridge.opening.1] IDRIS: No wind tonight, my friend. No crossing. Ask me again tomorrow.
[bridge.opening.2] BANISHER: The washing on that balcony is standing straight out, Rayyis.
[bridge.opening.3] IDRIS: Ah. You look up. Most people only look at the water.
[bridge.opening.4] BANISHER: How long has there been no wind?
[bridge.opening.5] IDRIS: Since the spring. I tell everyone it's a remarkable calm. I tell it so well that people stopped asking.
```

**"What does the river do at night?"** · `bridge.dream`

*Painting dream_bridge. On the second line, one drop, very low.*

```text
[bridge.dream.1] IDRIS: It rises. I'm on an iron bridge I don't recognize, the lamps are going out behind me, and something is swimming beside me.
[bridge.dream.2] IDRIS: It never hurries. I hear water running off it when it lifts its head. It wants to see if I'll look.
[bridge.dream.3] BANISHER: Do you?
[bridge.dream.4] IDRIS: Fifty years I've told passengers the river is my oldest friend. And I look at my shoes.
```

**"What happened in the spring?"** · `bridge.spring`

*He tells it beautifully, until "they clapped".*

```text
[bridge.spring.1] IDRIS: A gust. An ordinary one. I had a family aboard, the boom swung across, and my hands stayed where they were.
[bridge.spring.2] IDRIS: Their boy took the tiller from me. Eleven or twelve years old. He turned the boat as if he'd been born on it.
[bridge.spring.3] BANISHER: So nobody was hurt.
[bridge.spring.4] IDRIS: Nobody. They clapped. They thought I was letting him steer.
```

**"Who looks after the boat?"** · `bridge.boat`

*Fond, and ashamed of it.*

```text
[bridge.boat.1] IDRIS: I do. I oil her, patch her, tie her with the same knot. There's no better boat on this river that never goes anywhere.
[bridge.boat.2] BANISHER: What does she make of it?
[bridge.boat.3] IDRIS: When the wind rises, she pulls at the rope. I tell her she's imagining it.
```

**PERMISSION** · `bridge.consent`

*He yields the rope and not the river. Each of them has an end: he will feel it if it pulls.*

```text
[bridge.consent.1] IDRIS: You want to go where I won't. Is that courage, my friend, or do you simply not know better?
[bridge.consent.2] BANISHER: It isn't my river. That makes it easier.
[bridge.consent.3] IDRIS: So a stranger's hands are steady. Well. Mine were, until the spring.
[bridge.consent.4] IDRIS: Then yes. Here, take this end of the rope. I'll hold the other. If it pulls, I'll pull back.
[bridge.consent.5] BANISHER: And if it pulls hard?
[bridge.consent.6] IDRIS: Then we'll both find out about my hands.
```

**THE OFFER** · `bridge.offer`

*Heard before every dream. Then: "Enter with his father's stars" (telescope) or "Enter with the net that filled twice" (collapse).*

```text
[bridge.offer.1] BANISHER: Lend me one good memory, Rayyis. One that still floats.
[bridge.offer.2] IDRIS: The stars my father steered by, each one leading to the next. Or the night our net came up full, then full again. Choose.
```

**WAKING, WON** · `bridge.won`

*Rope burns on his palms, and he shows them like medals. He sends him to Hamada.*

```text
[bridge.won.1] IDRIS: It pulled! Did you feel that? It pulled like a bull, and I held on. Look at my hands.
[bridge.won.2] BANISHER: I saw it come out of the water, Rayyis. It's only a big, tired animal far from home.
[bridge.won.3] IDRIS: And I never once looked. Fifty years a captain, and I mistook it for the river.
[bridge.won.4] IDRIS: There's wind. Of course there's wind; there has been all night. I'm taking her across before I talk myself out of it.
[bridge.won.5] IDRIS: Do me a favor. When a boat leaves, don't watch the boat. Watch the waiter, Hamada.
```

**WAKING, LEFT** · `bridge.left`

*The offer follows at once.*

```text
[bridge.left.1] IDRIS: The rope went slack, so I reeled it in. Here you are. Good.
[bridge.left.2] BANISHER: It's still out there, Rayyis. It still wants to see if anyone will look. I want to go back.
[bridge.left.3] IDRIS: Then go with my yes. I have my end. I haven't let go of it once.
```

**AGAIN** · `bridge.again`

*Every visit before the dream is won. The offer follows.*

```text
[bridge.again.1] IDRIS: I've coiled this rope four times. It hasn't worked this hard since the spring.
[bridge.again.2] BANISHER: Give me my end, Rayyis, and I'll go in.
```

**HEALED** · `bridge.healed`

*Every visit after it.*

```text
[bridge.healed.1] IDRIS: Across and back, with the lamps lying on the water. My knees shook the whole way, and she sailed anyway.
[bridge.healed.2] IDRIS: You have a crossing with me, my friend. By moonlight, no motor, no music. Bring a blanket.
```

#### Before act three

**EXT. RIVER WALL - LATE NIGHT** · `act3`

*Once, when act 2 is over. Water, rope. Two men side by side, and neither looks at the other. Do not hurry "Mine."*

```text
[act3.1] NARRATOR: Rayyis Idris is leaning on the river wall. On the far bank, every window is dark except one.  {PICTURE scene_window}
[act3.2] IDRIS: I took her across and back tonight. From the middle of the river you can see that bank clearly.
[act3.3] IDRIS: One lamp. Nobody ever moves behind it. It has burned like that every night I've stood here. Whose do you think it is?
[act3.4] BANISHER: Mine.
[act3.5] IDRIS: Ah. And who is at home?
[act3.6] BANISHER: Nobody. If a window is dark, people ask. If it's lit, they assume you're reading.
[act3.7] IDRIS: My friend, I sold this whole street a false calm since spring. I know a good excuse when I see one from the water.
[act3.8] BANISHER: Two more people on this street still can't sleep, Rayyis.
[act3.9] IDRIS: Three. But see to those two first. Hamada won't put down his tray, and Samira hasn't sung since last winter.
```

### Act three

#### 7. The Puppet Causeway · Hamada

```text
[name] Hamada
[role] Ahwagy, 20
[place] The ahwa on Nile Street
[keepsake] a ticket nobody has clipped
[rumour] He answers to his name two hundred times a night. Nobody has ever heard him finish a sentence about himself.
```

**EXT. AHWA, BETWEEN THE TABLES - LATE NIGHT** · `midnight.opening`

*The tray never comes down. Two voices call him from out of sight.*

```text
[midnight.opening.1] NARRATOR: Somebody at the back calls Hamada. Somebody at the front calls Hamada. He turns to both at once.
[midnight.opening.2] HAMADA: Coming! Basha, one second, I was going to say... Coming! What was I saying?
[midnight.opening.3] BANISHER: You never got to the end of it.
[midnight.opening.4] HAMADA: That's the job! They call, I come. If they all stopped at once, I think I'd fall over like an empty coat.
[midnight.opening.5] BANISHER: What were you going to say?
[midnight.opening.6] HAMADA: Nobody has ever waited to hear it. Ask me something. Quick, before table four calls again.
```

**"What do you dream about?"** · `midnight.dream`

*Painting dream_midnight. On the second line, a tick, slowed down.*

```text
[midnight.dream.1] HAMADA: I dream I'm small. A toy on somebody's table, under a clock as big as the moon.
[midnight.dream.2] HAMADA: It ticks, and every toy I pass wakes up and wants something. I go round and round and never reach the door.
[midnight.dream.3] BANISHER: Who is making it all move?
[midnight.dream.4] HAMADA: I looked up once. Strings, basha. Up and up and up, and nobody holding them. That's worse, isn't it?
```

**"Where would you go?"** · `midnight.leave`

*He sings the first line. By the last he is the waiter again.*

```text
[midnight.leave.1] HAMADA: Alexandria! My cousin's friend has a kitchen there, a real one, right on the sea. He said to come whenever I like.
[midnight.leave.2] BANISHER: When was that?
[midnight.leave.3] HAMADA: Two summers ago. I told the whole ahwa. They all said, good for you, Hamada, and ordered two more teas.
```

**"Where does the sixth glass go?"** · `midnight.glass`

*Quiet. This is the one that is his.*

```text
[midnight.glass.1] HAMADA: You noticed? Six go out and five come back every night. I joke that they end up on window sills. Nobody checks.
[midnight.glass.2] HAMADA: I take the sixth up to my room. I sit on the bed and drink one tea that nobody ordered.
[midnight.glass.3] BANISHER: How is it?
[midnight.glass.4] HAMADA: Cold by then. But it's mine.
```

**PERMISSION** · `midnight.consent`

*The yes goes back like a cold tea. Then somebody calls and he does not go: hold that line. Glasses settle on the tray.*

```text
[midnight.consent.1] HAMADA: Yes! Of course, yes, whatever you need, basha.
[midnight.consent.2] BANISHER: No. That's the yes you give everyone. I need one you could have refused.
[midnight.consent.3] HAMADA: I... You can do that? You can hand a yes back?
[midnight.consent.4] NARRATOR: Somebody at the back calls Hamada. He hears it. He stays where he is.
[midnight.consent.5] HAMADA: Yes. That one was mine. And take this ticket. It's been in my apron so long it's gone soft.
[midnight.consent.6] BANISHER: It has never been clipped.
[midnight.consent.7] HAMADA: No. Go in, basha. Quick, before I'm useful again.
```

**THE OFFER** · `midnight.offer`

*Heard before every dream. Then: "Enter with the café of mirrors" (mirror) or "Enter with his mother's winter coat" (blanket).*

```text
[midnight.offer.1] BANISHER: Lend me one good memory, Hamada. Not one of theirs. One of yours.
[midnight.offer.2] HAMADA: The café with mirrors on every wall. One lamp, a hundred lights. Or my mother's winter coat, both of us under it. Choose.
```

**WAKING, WON** · `midnight.won`

*Nobody pulls. He says Alexandria aloud. Then he turns it on the banisher.*

```text
[midnight.won.1] HAMADA: Somebody is calling me, and my feet are staying right here. Look at them, basha. They're just feet.
[midnight.won.2] BANISHER: I cut every string, and it still ran. Habit does that. I stayed until it stopped.
[midnight.won.3] HAMADA: I'm going to Alexandria, to a kitchen by the sea. There, I said it, and nobody dropped anything.
[midnight.won.4] HAMADA: First train, seven o'clock. Don't tell the Ustaz. He'll draw me a map.
[midnight.won.5] HAMADA: Can I say one more, now that I've started? You stand the way I stood, basha. Like you're waiting for someone to call your name.
```

**WAKING, LEFT** · `midnight.left`

*The offer follows at once.*

```text
[midnight.left.1] HAMADA: You're back! Nobody got any tea, basha. And nobody died of it.
[midnight.left.2] BANISHER: I set the tray down for a minute. It's still dancing in there, and nobody has told it to stop.
[midnight.left.3] HAMADA: Then go back in. And that was a yes on purpose. Did you notice?
```

**AGAIN** · `midnight.again`

*Every visit before the dream is won. The offer follows.*

```text
[midnight.again.1] HAMADA: A man asked for sugar, and I pointed at it. With my finger, basha. I pointed.
[midnight.again.2] BANISHER: Steady. One thing at a time. Shall I go in?
```

**HEALED** · `midnight.healed`

*Every visit after it.*

```text
[midnight.healed.1] HAMADA: I told the owner. He asked who would remember how everyone takes their tea. I said, they will.
[midnight.healed.2] HAMADA: If you're ever in Alexandria, ask for the kitchen by the sea. I'll keep you a chair, and you can stand next to it.
```

#### 8. The Hushed Opera · Samira

```text
[name] Samira
[role] Wedding singer, 47
[place] Where the lights of the ahwa stop
[keepsake] a broken qanun string
[rumour] She sang at half the weddings in this town. Since last winter she only whispers, and people bring her honey.
```

**EXT. WHERE THE AHWA'S LIGHT STOPS - LATE NIGHT** · `opera.opening`

*She speaks last and least. Leave air round every line; the radio plays far off.*

```text
[opera.opening.1] SAMIRA: If that's honey in your pocket, keep it.
[opera.opening.2] BANISHER: It isn't honey.
[opera.opening.3] SAMIRA: Ginger, then. Or a cousin who knows a doctor.
[opera.opening.4] BANISHER: They told me you had lost your voice.
[opera.opening.5] SAMIRA: Yes. That's what they tell people.
[opera.opening.6] NARRATOR: She speaks in a whisper, yet it reaches the last table. She knows exactly where to place it.
```

**"What's on the stage?"** · `opera.dream`

*Painting dream_opera. On the second line, one chair, far away.*

```text
[opera.dream.1] SAMIRA: My gown. It's singing.
[opera.dream.2] SAMIRA: Every seat is full. A chair scrapes, and they all lean forward. I'm in the last row, in my coat.
[opera.dream.3] BANISHER: Who is wearing the gown?
[opera.dream.4] SAMIRA: Nobody. They haven't noticed. She's very good.
```

**"When did you last sing?"** · `opera.song`

*No self-pity. She is reporting an experiment.*

```text
[opera.song.1] SAMIRA: A wedding last winter. Six hundred guests. I stopped in the middle of a line.
[opera.song.2] BANISHER: What did they do?
[opera.song.3] SAMIRA: They clapped. The band played on, so they clapped along. Nobody noticed I had stopped.
```

**"Did anybody ask you why?"** · `opera.why`

*She waits before the last line.*

```text
[opera.why.1] SAMIRA: They ask how. How did it happen, how long will it last, how sad.
[opera.why.2] SAMIRA: You're the first to ask the other question.
[opera.why.3] BANISHER: Then why?
[opera.why.4] SAMIRA: Twenty-five years singing at other people's weddings. I wanted to see if anyone would look for me when I stopped.
```

**PERMISSION** · `opera.consent`

*"No." And he takes it. One whole song on the radio. Then yes. A loose string sounds once.*

```text
[opera.consent.1] SAMIRA: No.
[opera.consent.2] BANISHER: All right.
[opera.consent.3] NARRATOR: He doesn't argue, and he doesn't leave. On the ahwa's radio, one whole song plays.
[opera.consent.4] SAMIRA: You didn't ask me again.
[opera.consent.5] BANISHER: You had answered.
[opera.consent.6] SAMIRA: I had. Now I have a different answer. Yes. Go and look.
[opera.consent.7] SAMIRA: Take this string. It broke at the last wedding I sang, the moment I stopped. Nobody heard that either.
```

**THE OFFER** · `opera.offer`

*Heard before every dream. Then: "Enter with the rain of silver coins" (crescent) or "Enter with the wedding in the storm" (angel).*

```text
[opera.offer.1] BANISHER: Lend me one good memory, Samira. As loud as you like.
[opera.offer.2] SAMIRA: The wedding where they threw silver coins by the handful, like rain. Or the storm that took the lights, while I sang. Choose.
```

**WAKING, WON** · `opera.won`

*She hums because she wants to, and stops because she wants to. Then she asks him the only question that matters.*

```text
[opera.won.1] SAMIRA: It's quiet in there. The good kind.
[opera.won.2] BANISHER: The voice in that gown was beautiful, Samira. It just wasn't yours anymore.
[opera.won.3] SAMIRA: I don't want hers back.
[opera.won.4] BANISHER: Nobody is asking you to take it.
[opera.won.5] NARRATOR: She hums one low line to nobody. Then she stops, because she feels like stopping.
[opera.won.6] SAMIRA: Everyone will want to know how you do this. So I'll ask the other question. Why do you?
```

**WAKING, LEFT** · `opera.left`

*The offer follows at once.*

```text
[opera.left.1] SAMIRA: You were humming when you came back. You're flat.
[opera.left.2] BANISHER: I left before the last note. The stage is still lit.
[opera.left.3] SAMIRA: Then go back in. Yes. You heard me the first time.
```

**AGAIN** · `opera.again`

*Every visit before the dream is won. The offer follows.*

```text
[opera.again.1] SAMIRA: The radio played one of my old songs. Nobody turned around.
[opera.again.2] BANISHER: I would have. Shall I go in?
```

**HEALED** · `opera.healed`

*Every visit after it.*

```text
[opera.healed.1] SAMIRA: A girl from the ahwa wants me to sing at her wedding. I said, first ask me why I stopped. She put down her tea and asked.
[opera.healed.2] SAMIRA: I tried a song on the cat by the wall. She walked out in the middle of it. I finished anyway.
```

#### Before act four

**EXT. CORNICHE, THEN THE RIVER STEPS - BEFORE DAWN** · `act4`

*Once, when act 3 is over. Lines 1 to 7 are the staged river scene, shots 0 to 6: he comes along the wall and leans on it; Mariam and Kamal arrive with three glasses; his is cooling on the wall; Mariam; he has taken it; Kamal, hand on heart; they leave, and he looks across at one lit window. Then the painting of Sitt Esmat, and keys.*

```text
[act4.1] NARRATOR: The last of the night on the corniche. Behind him, Nile Street is quiet at last. He is still walking.  {SHOT 0}
[act4.2] MARIAM: There you are! It's finally quiet, so I locked up and met the Ustaz packing up his board. We brought you tea.  {SHOT 1, SOUND glasses}
[act4.3] KAMAL: Three glasses! Mine, hers, and one cooling on the wall for the man who has refused every chair in my ahwa.  {SHOT 2}
[act4.4] MARIAM: Drink it while it's hot. Then tell me where you sleep, because my sister doesn't know either. I asked her.  {SHOT 3}
[act4.5] BANISHER: I close my eyes in other people's dreams, Doctora. It comes to the same thing.  {SHOT 4}
[act4.6] KAMAL: You told me you shake it off before morning. I graded papers for thirty-six years, my friend. I know a copied answer.  {SHOT 5}
[act4.7] NARRATOR: Their footsteps fade up the side street. Alone by the wall, he looks across at one lit window.  {SHOT 6, SOUND farewell}
[act4.8] NARRATOR: On the river steps, an old woman with a ring of keys is holding a folded blanket.  {PICTURE scene_steps}
[act4.9] ESMAT: Eleven months you've paid rent for that room across the river, son. The one with the lamp.
[act4.10] BANISHER: Is something wrong with it, Sitt Esmat?
[act4.11] ESMAT: I go up every morning to change the sheets. I have never once had to change the sheets.
```

### Act four

#### 9. The Shuttered House · Sitt Esmat, and the banisher

```text
[name] Sitt Esmat
[role] Keeper of a lodging house, 71
[place] The corniche, by the rowing boat
[keepsake] a folded blanket
[rumour] She lets rooms across the river. Every night she brings a blanket over, for a lodger who says he isn't cold.
```

**EXT. RIVER STEPS, BY THE BOATS - BEFORE DAWN** · `shuttered.opening`

*The roles have turned. She asks; what the player presses is what he lets himself say. Keys on her belt.*

```text
[shuttered.opening.1] ESMAT: Don't tell me about the rent. The rent is perfect. Tell me about the bed.
[shuttered.opening.2] BANISHER: It's a good bed, Sitt Esmat.
[shuttered.opening.3] ESMAT: How would you know?
[shuttered.opening.4] BANISHER: There's always somebody who needs me awake.
[shuttered.opening.5] ESMAT: Not tonight. You saw to that. All eight of them can sleep now. I asked them myself, and every one asked when you would.
[shuttered.opening.6] ESMAT: They're on their way here. So, son, you ask everyone else. Until they arrive, I am asking you.
```

**"There's a house I keep dreaming about."** · `shuttered.dream`

*Painting dream_shuttered. On the second line, a shutter, very slow. This time it is he who tells it.*

```text
[shuttered.dream.1] BANISHER: It has no windows. I bricked them up myself. Every dream I take from somebody gets a room there, and I lock the door.
[shuttered.dream.2] BANISHER: It breathes. Some nights I hear its shutters from across a street. At the very bottom there is a bed, nailed shut.
[shuttered.dream.3] ESMAT: Who is in the bed?
[shuttered.dream.4] BANISHER: I've never gone down to look. I can face anyone's nightmare but my own, Sitt Esmat.
```

**"I told them I shake it off before morning."** · `shuttered.shake`

*She lets him finish, and does not comfort him.*

```text
[shuttered.shake.1] ESMAT: And do you?
[shuttered.shake.2] BANISHER: No. They hand me the dream, they yawn, they go home. I keep it. I'm carrying eight from tonight.
[shuttered.shake.3] ESMAT: My husband carried sacks. He never once said heavy. I heard it in his breathing on the stairs.
[shuttered.shake.4] ESMAT: I hear you on my stairs, son. Up to light the lamp, and straight down again.
```

**"I don't sit down."** · `shuttered.chairs`

*The shortest way to the truth. Do not hurry the last line.*

```text
[shuttered.chairs.1] ESMAT: I had noticed. I own eleven chairs.
[shuttered.chairs.2] BANISHER: If I sit, I sleep. And when somebody sleeps, somebody else should stay awake. That's my whole trade: one goes in, one stays.
[shuttered.chairs.3] ESMAT: And who stays awake for you?
[shuttered.chairs.4] BANISHER: That's why I don't sit down.
```

**PERMISSION** · `shuttered.consent`

*After all three answers. "May I look?" is what he says to the others, and she does not accept it. He asks the other thing. Footsteps, one pair after another. Entry painting entry_esmat: he lies in Idris's boat under the blanket, and nine people sit on the steps.*

```text
[shuttered.consent.1] ESMAT: That's what you say to the others. Ask me the other thing, son.
[shuttered.consent.2] BANISHER: Would you stay? Until I wake up?
[shuttered.consent.3] ESMAT: There. Eleven months, and it's the first thing you've ever asked me for.
[shuttered.consent.4] NARRATOR: Footsteps come down Nile Street. One pair, then another. Eight in all, and nobody mentions the hour.
[shuttered.consent.5] ESMAT: There are flour sacks in Idris's boat and a lamp on its mast. This blanket is yours. I've brought it over every night.
[shuttered.consent.6] ESMAT: Now do it the way you do for them. Whose dream is this, and does he say yes?
[shuttered.consent.7] BANISHER: Mine. And yes.
[shuttered.consent.8] NARRATOR: He takes off his hat. He looks at the boat for a long time. Then he lies down.
```

**THE OFFER** · `shuttered.offer`

*Heard before every dream. Then: "Enter with the lamp Idris hung" (lamplighter) or "Enter with the eight who came" (embrace).*

```text
[shuttered.offer.1] BANISHER: This is where I ask for one good memory. I've only ever carried other people's.
[shuttered.offer.2] ESMAT: Then take one of your own. The lamp Idris hung, so there is one on each bank. Or the eight who came tonight. Choose.
```

**WAKING, WON** · `shuttered.won`

*Short and very quiet; it runs straight into the ending. The picture is `entry_esmat`: he lies in the boat, under the blanket.*

```text
[shuttered.won.1] NARRATOR: He opens his eyes. He is still lying down, and somebody has tucked the blanket around him.
[shuttered.won.2] BANISHER: There was something under the bed, Sitt Esmat. It had a lamp. It was keeping watch. It had been awake as long as I have.
[shuttered.won.3] ESMAT: Then it can rest now. Close your eyes again, son. This one is only sleep.
```

**WAKING, LEFT** · `shuttered.left`

*The offer follows at once.*

```text
[shuttered.left.1] ESMAT: I'm here. You reached out, so I took your hand.
[shuttered.left.2] BANISHER: I came up for air. I'm not finished down there yet.
[shuttered.left.3] ESMAT: It will keep, and so will we. Nobody has gone home. The Ustaz is explaining the stars to the cat.
[shuttered.left.4] BANISHER: Then yes. Once more. If you're staying.
[shuttered.left.5] ESMAT: Lie back, son. You don't have to ask twice.
```

**AGAIN** · `shuttered.again`

*Every visit before the dream is won. The offer follows.*

```text
[shuttered.again.1] ESMAT: The boat is here, the blanket is here, and so are we. I can hold a blanket for a long time.
[shuttered.again.2] BANISHER: I know. Eleven months.
```

**HEALED** · `shuttered.healed`

*Every visit after it.*

```text
[shuttered.healed.1] ESMAT: Your window is dark. I looked across twice, and then I let it be.
[shuttered.healed.2] ESMAT: And I'll finally have sheets to change. You have no idea, son. It's the best news I've had all year.
```

### Ending

**EXT. RIVER STEPS - DAWN** · `ending`

*Once, straight after the last waking. Everybody whispers. Four in, three out: the house breathed like that too, and it is only a man asleep. Line 5: Sayed sits down. Line 8: hold for the whole song. After the last line, two seconds of nothing but river.*

```text
[ending.1] NARRATOR: First light. A felucca tugs gently at its rope. Eight people and a landlady are sitting on the river steps.  {PICTURE scene_watch}
[ending.2] HAMADA: If anybody wants tea, want it quietly. My train leaves at seven, and I'm not going until he's properly asleep.
[ending.3] SALMA: He is asleep. In for four, out for three. I've been counting. The good kind of counting.
[ending.4] MARIAM: He's fine. I checked. Once.
[ending.5] SAYED: There's bread, all forty loaves. Help yourselves. I'm eating mine sitting down.  {PICTURE scene_breakfast, SOUND sits}
[ending.6] UMM_KARIM: Save some for him. He's eating when he wakes, and nobody is to let him say he manages.
[ending.7] IDRIS: No wind at all this morning. And this time it's true.
[ending.8] NARRATOR: Samira hums a song, very low, from beginning to end. Everyone hears it. Nobody claps.
[ending.9] KAMAL: Let me call the register, softly. Ten names this morning, and every one of them present.
[ending.10] ESMAT: Then somebody should see to that lamp. It's morning.
[ending.11] NARRATOR: Across the river, in the one lit window, the lamp burns down and goes out. Nobody asks whose it was.  {PICTURE scene_lamp_out}
```

## 5. In the street

The small talk of everybody with a street to stand in. They speak first, the banisher answers second, and they have the last word. They can be heard at any point in the story, so they never mention the patients or their dreams.

**Hamada** · `hamada`

```text
[hamada.1.1] HAMADA: Still on your feet, basha? Tea, coffee, or the coffee I only make for people who look as tired as you?
[hamada.1.2] BANISHER: Nothing yet. I only drink standing up.
[hamada.1.3] HAMADA: Then we're the same, basha. I'll keep the water hot.
[hamada.2.1] HAMADA: Six glasses went out and five came back. Every night this street owes me a glass.
[hamada.2.2] BANISHER: Try the window sills.
[hamada.2.3] HAMADA: The window sills! Basha, have you worked in a café?
[hamada.3.1] HAMADA: Mint tea, three sugars, back table. Don't talk to me, I'm carrying numbers.
[hamada.3.2] BANISHER: Mint tea, three sugars, back table.
[hamada.3.3] HAMADA: See? You'd last a week here.
[hamada.4.1] HAMADA: Everybody tells me this town is asleep. And where do they come to tell me that? Here, at midnight, ordering tea.
```

**Umm Karim** · `umm_karim`

```text
[umm_karim.1.1] UMM_KARIM: Good evening, son. You should see what the grocer charges for tomatoes, and he calls me sister while he weighs them.
[umm_karim.1.2] BANISHER: Can I carry one of those for you?
[umm_karim.1.3] UMM_KARIM: These? I raised four boys. This is a light evening.
[umm_karim.2.1] UMM_KARIM: I went down for lemons and came back with two full bags. Nobody comes home with only lemons.
[umm_karim.2.2] BANISHER: Did you get the lemons?
[umm_karim.2.3] UMM_KARIM: Oh, for heaven's sake. Walk on, son. I have to go back.
[umm_karim.3.1] UMM_KARIM: You're too thin under that coat. Who cooks for you?
[umm_karim.3.2] BANISHER: I manage.
[umm_karim.3.3] UMM_KARIM: Nobody, then. Eat something hot tonight, and don't argue with me.
[umm_karim.4.1] UMM_KARIM: In this street somebody is always awake. You learn to walk quietly and mind your own window.
```

**Sayed** · `sayed`

```text
[sayed.1.1] SAYED: Careful, careful! Hot bread up here, and I can't see my own feet.
[sayed.1.2] BANISHER: You're clear on the left.
[sayed.1.3] SAYED: Bless you. Every street needs a man like you on the corner.
[sayed.2.1] SAYED: Forty loaves for the koshary shop, forty for the ahwa, and I'm hungry the whole way.
[sayed.2.2] BANISHER: And you never take one?
[sayed.2.3] SAYED: The baker counts to forty. I count to thirty-nine.
[sayed.3.1] SAYED: Ten years carrying bread on my head. My wife says I even sleep standing straight.
[sayed.3.2] BANISHER: Do you sleep well?
[sayed.3.3] SAYED: Like a sack of flour. Why? Do I look tired?
[sayed.4.1] SAYED: Night bread is the best bread. By morning it's only breakfast.
```

**Salma** · `salma`

```text
[salma.1.1] SALMA: Sorry, one second. We have an exam at nine and nobody in the group chat has slept.
[salma.1.2] BANISHER: Put the phone down and you might.
[salma.1.3] SALMA: You sound like my mother. She doesn't have the tie, though.
[salma.2.1] SALMA: I study better out here. At home the fridge keeps calling my name.
[salma.2.2] BANISHER: And the river doesn't?
[salma.2.3] SALMA: The river doesn't have leftovers.
[salma.3.1] SALMA: Is that a real trench coat? Here? On this street?
[salma.3.2] BANISHER: It has deep pockets.
[salma.3.3] SALMA: Fair enough. Mine are full of receipts.
[salma.4.1] SALMA: Third bridge I've designed this week. The professor says it would stand. He won't say for how long.
```

**Rayyis Idris** · `idris`

```text
[idris.1.1] IDRIS: Good evening, my friend. The wind went home early, so my boat is asleep and I am not.
[idris.1.2] BANISHER: Does that worry you?
[idris.1.3] IDRIS: The wind? It always comes back. It has nowhere better to go.
[idris.2.1] IDRIS: Come by daylight and I'll take you across. No motor, no music, only an old man who talks.
[idris.2.2] BANISHER: I don't see much daylight.
[idris.2.3] IDRIS: Then come by moonlight, and bring a blanket.
[idris.3.1] IDRIS: That cat on the wall has watched this river longer than I have.
[idris.3.2] BANISHER: What has she seen?
[idris.3.3] IDRIS: I ask her every night. She says it's private.
[idris.4.1] IDRIS: People stand at that rail and tell the river everything. It listens well, because it is always leaving.
```

**Samira** · `samira`

```text
[samira.1.1] SAMIRA: Good evening.
[samira.1.2] BANISHER: Good evening. Are you waiting for somebody?
[samira.1.3] SAMIRA: No. I like it here, where the light stops.
[samira.2.1] SAMIRA: You walk quietly. Most men announce themselves.
[samira.2.2] BANISHER: It's a habit of the trade.
[samira.2.3] SAMIRA: Mine was the other way round.
[samira.3.1] SAMIRA: The radio's half a tone flat.
[samira.3.2] BANISHER: Can you mend it?
[samira.3.3] SAMIRA: I can stop listening. It's nearly the same.
[samira.4.1] SAMIRA: People keep giving me honey. I have nine jars.
[samira.4.2] BANISHER: Do you like honey?
[samira.4.3] SAMIRA: That's what nobody asks.
```

**Sitt Esmat** · `esmat`

```text
[esmat.1.1] ESMAT: Oh, it's you. Good evening, son.
[esmat.1.2] BANISHER: Good evening, Sitt Esmat. Is the rent all right?
[esmat.1.3] ESMAT: The rent is always all right. That isn't what I came over for.
[esmat.2.1] ESMAT: It's a simple trade, a lodging house. People come in tired and go out less tired.
[esmat.2.2] BANISHER: All of them?
[esmat.2.3] ESMAT: I had one who didn't. I'm still working on him.
[esmat.3.1] ESMAT: Cold, by the water. You wouldn't want a blanket?
[esmat.3.2] BANISHER: I'm not cold.
[esmat.3.3] ESMAT: No. You weren't cold yesterday either. I'll hold on to it.
[esmat.4.1] ESMAT: I count my windows from this side. All dark tonight but one. I don't complain, son. I only count.
```

## 6. Pictures

Words for a painter. What was painted in the end, with the style and the reference sheets, is in [paintings.json](paintings.json); it differs here and there. No numbers on clocks, no writing on paper.

### Scenes

- **`scene_chair`** A street coffeehouse at midnight. A young waiter in a burgundy waistcoat and apron, a striped towel over his shoulder, holds a full tray of tea glasses high in one hand and with the other turns an empty wooden chair invitingly towards the banisher (a man in his thirties, navy fedora with a gold band, plain blue belted trench coat), who stands with both hands in his pockets and does not sit. The lit, empty chair is the brightest thing in the picture and stands exactly between them. Dark river and swirling stars at the end of the street.
- **`scene_question`** A narrow street at night under one lamp. A sturdy woman of 56 in a long purple dress with gold embroidery and a pink flowered headscarf stands squarely in the way of the banisher (a man in his thirties, navy fedora with a gold band, plain blue belted trench coat), a full shopping bag in each hand, chin up, looking him over from hat to shoes. He is seen half from behind and looks away, down the street, where a few lit windows wait. Behind her three windows have just gone dark.
- **`scene_window`** Seen from behind at a low stone river wall: an old boatman in a white turban and pale blue striped robe, a coil of rope across his body, leaning on the wall, and beside him, upright, the banisher (a man in his thirties, navy fedora with a gold band, plain blue belted trench coat). Wide black water in front of them, a moored felucca with furled sail at one side. The whole far bank is dark but for one small window of steady gold, and its reflection comes over the water in a thin line that ends at the banisher's feet.
- **`scene_steps`** Old stone steps going down to the river before dawn. A small upright woman of 71 in black, with a grey shawl and a large ring of keys at her belt, stands on the steps and holds a folded cream and blue striped blanket against her chest with both arms. She looks straight at us, patient, neither smiling nor stern. Behind her a moored felucca, black water, and far across it one lit window. The sky is only beginning to grey at the edge.
- **`scene_watch`** First light, rose and pale gold under the last swirling stars. Nine people sit close together on wide stone river steps and look the same way, at a moored felucca in which the banisher lies asleep under a striped blanket, his navy fedora on his chest, a small lit lamp on the mast. On the steps: a waiter in burgundy with his tray on the ground beside him, a young woman with curly hair, denim jacket and yellow hood, a pharmacist in white coat and teal headscarf, an old man with moustache, round glasses and rust-brown cardigan, a woman in purple with a flowered headscarf, a bearded baker in a floury red shirt, an old boatman in white turban and pale blue robe, a singer in a camel coat over a wine-red gown, and an old woman in black with a ring of keys. Tender and quiet, nobody looks at us.
- **`scene_breakfast`** The same river steps a little later, closer. A bearded baker in a floury red shirt and cream apron sits for the first time, legs stretched out, tearing a round flat loaf. His wide wooden rack of bread lies on the steps like a table, and hands reach in from all sides: a purple sleeve with gold embroidery, a white coat, a denim cuff, a pale blue sleeve. Steam rises from tea glasses on a brass tray. Early gold light, the river pale behind them.
- **`scene_lamp_out`** The far river bank in full early morning light, pale gold, rose and sea-green, the last stars dissolving into brush strokes. A modest old lodging house among others, and in the middle one open window in which a small oil lamp has just gone out: a thin curl of smoke rises from it and joins the swirling sky. A white curtain moves. In the near corner, small, the tip of a felucca's mast. Peaceful, wide, nobody in the picture.

### Dreams, shown while they are told

- **`dream_train`** A small bearded man in a floury red shirt runs down the aisle of an endless night train with a rack of round loaves on his head. At the far end the engine is an enormous round iron oven with its door open and fire inside, and it is pulling him towards it. Heavy trunks tumble off the luggage racks behind him. Through the windows purple clouds and stars streak past, bent by speed.
- **`dream_rooftops`** A woman in a purple dress and flowered headscarf, seen from behind, takes in washing on a flat roof that has come loose and floats like a boat among other drifting roofs, over a deep blue nothing, under a red moon. All around, lit shutters stand a hand's width open and nobody is seen in them. Over the last roof stands a huge rusty water tank on long iron legs, leaning in as if it were listening, and water beads on its belly.
- **`dream_stairwell`** Looking down the inside of an immense old stone clock tower. A broken stair winds round the shaft past dozens of clocks with blank faces whose hands all point almost straight up. On the stair, tiny, a young woman with curly hair, denim jacket and backpack is running down. Far below on a glowing round glass dial waits a great bronze bell with a glowing crack, its shadow reaching up the wall towards her.
- **`dream_bridge`** A storm at night over a wide sea-green river. An old boatman in white turban and pale blue robe walks along a broken iron bridge and looks down at his own feet, while the lamps go out one after another behind him. Right beside him, silent and enormous, the horned head and long neck of a river serpent rise out of the water, running with water, and one calm ember eye looks at him.
- **`dream_midnight`** A young waiter in burgundy waistcoat and apron, no bigger than a toy, hurries over a huge workbench with a tray of tiny glasses, and thin strings go up from his wrists and knees into the dark. Around him giant toys wake up: a jack-in-the-box, a striped carousel, swinging brass pendulums, cotton reels as high as houses. Behind it all hangs a clock as big as the moon with an empty face, its hands almost together at the top. High above, the strings end at a wooden cross that nobody holds.
- **`dream_opera`** Seen from the last row of a great crimson and gold opera house, over the shoulder of a woman in a camel coat with pinned-up dark hair. Every seat before her is taken by dark, faceless figures leaning forward. Far away in a cone of light on the stage a magnificent wine-red gown of petals stands and sings with its arms spread, and there is nobody inside it: above the jewelled collar is only air.
- **`dream_shuttered`** Looking straight down the square shaft of a tall house without a single window, six storeys of pale stone galleries with dozens of locked wooden doors, small ember lamps between them. In places windows have been bricked up from the inside. At the very bottom, small and far, a black iron four-poster bed with its sheets strapped and nailed down, and one amber glow under it. The dust in the shaft is drawn downwards, as if the house were breathing in. At the top rail, tiny, a hand on the banister and a blue sleeve.

### Keepsakes, shown at the offer

- **`entry_sayed`** A strong, floury hand holds out the torn heel of a round flat loaf, still steaming, and the steam curls away into a spiral of purple clouds, sparks and a tiny train of lit windows.
- **`entry_umm_karim`** A woman's hand with a purple, gold-embroidered cuff holds one bright yellow lemon, the only warm light in the picture. Behind it a spiral of washing lines, shutters and drifting flat roofs under a red moon.
- **`entry_salma`** A young hand with a denim cuff holds out a sheet of squared paper on which a graceful arch bridge is drawn in pencil, no writing. The paper lifts at the corner, and the squares run off it into a spiral of cogwheels and stairs.
- **`entry_idris`** Two hands on one mooring rope. In front an old, dark, weathered hand in a pale blue sleeve holds it fast. The rope runs away from it into a spiral of sea-green waves and rain, in which it is pulled tight by something unseen.
- **`entry_hamada`** A young open hand over a burgundy apron holds a small, soft, creased cardboard railway ticket, quite blank and without a punched hole. Behind it a spiral of thin strings, a pendulum and a carousel, and in its centre one small patch of blue sea.
- **`entry_samira`** A slender hand with a camel coat sleeve and a trace of stage make-up on the wrist lets a broken metal string hang from its fingers. The loose end curls into a spiral of crimson curtain, gold footlights and dark rows of seats.
- **`entry_esmat`** Seen from above, a wooden felucca at the foot of stone river steps before dawn. The banisher (a man in his thirties, navy fedora with a gold band, plain blue belted trench coat) lies in it on flour sacks, his hat beside him, a striped blanket drawn up to his chest, his eyes still open and looking up. A lamp hangs on the mast. Along the picture's upper edge the feet and knees of nine people sitting on the steps. The dark water round the boat turns slowly into a spiral, and deep in it stands a tall house without windows.

### The two new people

- **Samira.** 47, about 1.66 m, eyes at 1.54 (scale 0.94 in strolls.ts). Slim, a long neck, very straight back, shoulders down: she still stands as if there were a light on her. Hair dark brown, almost black, pinned up in a low knot, one grey streak from the left temple; no headscarf. Stage make-up that has been on too long: dark eyeliner, wine-red lips. Coat: plain camel-beige wool, knee-length, straight, three brown buttons, worn open. Under it her stage gown to the ankles: deep wine red (#6d2039), high neck, narrow to the knee and then flaring into two layers of petal-shaped panels in dusty rose (#b45a6c); a thin gold hem. Those petals and a single small amber stone in a gold brooch are the boss's, made human. Scarf: ivory silk, wound twice about the throat, the brooch pins it. Shoes: low gold heels, worn at the toe. Small gold ear studs. Hands empty and clasped before her at the waist; nothing to carry.
- **Sitt Esmat.** 71, about 1.55 m, eyes at 1.44 (scale 0.88). Small, light and upright, narrow shoulders a little rounded, a dry, lined face with pale brows, kind and unimpressed. Headscarf: black, plain, close about the face, with a finger of white hair at the forehead. Dress: black, long, straight, to just above the ankle, long sleeves, no embroidery. Shawl: grey wool with a short fringe, round the shoulders and crossed in front. Belt: a brown leather cord with an iron ring as wide as a hand at her right hip, seven old keys on it. Thick grey stockings, flat black shoes with a strap. Thin wedding ring. Holds a folded wool blanket, cream with three blue stripes (#3f5f94), about 45 by 35 by 14 cm, flat against her stomach on both forearms. Not a shopping bag: her rest in strolls.ts should be two arms round the blanket.

## 7. For the Egyptian Arabic reader

Nothing here has been checked by a speaker. Please look at:

- **Sitt Esmat:** is *Sitt* what a lodger of about thirty-five would call a landlady of 71, or rather *Hagga* (which has a religious side the game avoids), *Madame* or *Umm* somebody?
- **"son"** from Umm Karim, Kamal and Sitt Esmat, and **"my friend"** from Sayed and Idris: right for a stranger in his thirties?
- **Samira** as a stage name, with no family name and no title. Would Salma say plain *Samira* of a woman of 47?
- **"the boy with the tray"**: too distant for neighbours who know each other's names?
- **Hamada** saying *basha* to a stranger and *the Ustaz* of Kamal; **Kamal** calling it *my ahwa*.
- **Throwing coins** at a wedding: is that still done, or is it salt, or banknotes?
- **"thank God"**, **"God, I can actually yawn"**, **"Bless my soul"**: mild enough?
- **Microbus**, **koshary**, **qanun**: spellings.

## 8. Script Doctor Notes

- **The best thing here is a chair.** Refused in the prologue, scraped in the opera, offered in Alexandria, paid off by a boat. Do not explain it anywhere.
- **Clarity pass:** every scene now says plainly what the neighbour wants, what they are hiding, and what they ask of him. Keep that directness when editing; mystery comes from what is unsaid, not from tangled grammar.
- **Flat: the wakings after `left`.** They all do the same work (he steps out, they say yes, back in). Each has one joke to live on. Somebody who leaves the same dream five times will hear it five times. Two variants for the hard levels, 7 to 9, would help more than any other new line.
- **Flat: `again`.** Two lines each, functional. Fine at that length, not worth more.
- **Missing conflict: act 1.** Sayed is the only one of the three who resists. Kamal's and Mariam's talks are gentle, so somebody who plays those two first gets a soft first half hour. The trains and the pharmacy have to carry it.
- **Pacing: act 2 is the heaviest.** Umm Karim's wall and Idris's spring are both long confessions in a row. Salma between them is the relief. If the notebook suggests an order, put her in the middle.
- **Pacing: before level 9 there is a lot of talk:** the act 4 scene (11 lines), then Sitt Esmat's opening, her three questions, permission, offer. It is meant to be, but it is the first place to cut: `act4.5` and `shuttered.opening.4` can go without loss.
- **Risk: sweetness.** Ten people on a flight of steps can turn to syrup. The jokes in the ending are there to stop that; if any line is to be cut, do not cut Idris or Mariam.
- **Umm Karim's neighbour stays unresolved.** We hear that she left, not how she is. A phone call at a decent hour is all that is promised, on purpose.
- **A cheat in the time.** Several `healed` talks tell of things that need an hour (Sayed's wife, Idris's crossing, Hamada's owner) and can be heard a minute after the waking. The night is long by courtesy.
- **The banisher's age-old question** (why does he do it?) is asked by Samira and not answered. Door left open.
