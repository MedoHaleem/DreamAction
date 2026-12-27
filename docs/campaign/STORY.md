# The Ninth Bed: script

The campaign of Dream Action, as the game plays it. It carries on from [SCRIPT.md](SCRIPT.md), the card game's script: whatever that says about the town, the people and the tone holds here too, unless section 2 says otherwise. The same words are data in `src/game/campaign/night-stories.ts`: change both together. In a scene, braces at the end of a line are cues and are not read.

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

**Their jokes are alibis.** Before their act opens, the street talks in `townspeople.ts` tell the lie, and the opening takes it apart: Idris's wind that went home early, Salma's exam at nine, Umm Karim's lemons, Hamada's sixth glass, Samira's honey, Sitt Esmat's blanket. (Sayed's talks are never heard, as his act is the first, so his opening carries its own.)

## 4. The script

### Prologue

**EXT. CORNICHE AND NILE STREET - MIDNIGHT** · `prologue`

*River, a far dog, one shutter. The camera is on the painting of the town, then on the chair. The last question hangs: cut to the street, and the player walks.*

```text
[prologue.1] NARRATOR: Midnight by the river. Nile Street has put out most of its lamps, and nobody on it is asleep.  {PICTURE town_night}
[prologue.2] NARRATOR: A man in a blue coat comes along the wall. He passes one bench, then another, and doesn't slow down for either.
[prologue.3] HAMADA: Basha! Last free chair in the house. Sit, before somebody with manners takes it.  {PICTURE scene_chair}
[prologue.4] BANISHER: I'll stand, thank you.
[prologue.5] HAMADA: At this hour? Nobody stands unless they're working.
[prologue.6] BANISHER: I am. I go into bad dreams, so the people who have them don't have to. If they say yes.
[prologue.7] HAMADA: Then forget your bed! The Ustaz outlasts my kettle, the pharmacy light never goes off, and Sayed walked into my awning.
[prologue.8] BANISHER: And you?
[prologue.9] HAMADA: Me? I'm working, same as you. So tell me, basha. When it's your turn, who goes in for you?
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
[train.opening.1] SAYED: Walk with me, walk with me. If I stop, the bread goes cold and I fall over.
[train.opening.2] BANISHER: Which one first?
[train.opening.3] SAYED: That was a joke. You're supposed to laugh. Everybody laughs.
[train.opening.4] BANISHER: Your elbow is scraped and there's road dust on both your knees.
[train.opening.5] SAYED: I tripped. On a kerb. I told my wife, a kerb. What are you, the kerb's cousin?
[train.opening.6] BANISHER: People let me go into their bad dreams instead of them. I think you had yours on your feet.
```

**"What did you see, asleep on your feet?"** · `train.dream`

*Painting dream_train. On the second line, the trunks: heavy thuds, slowed down.*

```text
[train.dream.1] SAYED: A train. I'm carrying my trays down the middle of it, and at the far end there's an oven with its door open.
[train.dream.2] SAYED: I throw in a loaf, and it goes faster. The trunks come down off the racks behind me. So I throw in another.
[train.dream.3] BANISHER: And if you stop throwing?
[train.dream.4] SAYED: I looked for the brake, my friend. There isn't one. Whoever built it didn't think anybody would ask.
```

**"Where was this kerb?"** · `train.kerb`

*He stops smiling at the microbus, and starts again at the salt.*

```text
[train.kerb.1] SAYED: There's no kerb. I was crossing the station road. Then a microbus was screaming at me, and I was in the middle with my eyes open.
[train.kerb.2] SAYED: Asleep for half a street, with forty loaves up. I didn't drop one, you know.
[train.kerb.3] BANISHER: What did your wife say?
[train.kerb.4] SAYED: She said, thank heaven you're so careful. What do you say to that? You say, pass the salt.
```

**"How many rounds do you do?"** · `train.rounds`

*Said over his shoulder, to the baker's door.*

```text
[train.rounds.1] SAYED: Two. It used to be one. Then the rent, then school shoes. Feet grow at night, did you know that? Only at night.
[train.rounds.2] BANISHER: You could tell the baker you're tired.
[train.rounds.3] SAYED: The baker has a nephew who isn't tired. He's nineteen. He runs.
```

**PERMISSION** · `train.consent`

*He says no. The banisher does not push, only tells him the price. Crust snaps as the heel comes off.*

```text
[train.consent.1] SAYED: No. Thank you, but no. You shut your eyes, somebody has to stand here with you, and I have forty loaves going cold.
[train.consent.2] BANISHER: You'd be awake the whole time. All you'd have to do is stop walking.
[train.consent.3] SAYED: Stop walking. You say it like it's nothing.
[train.consent.4] SAYED: Ten minutes. If the bread's cold, you pay for all forty. And take the heel of this one, I always save it for last.
[train.consent.5] BANISHER: Ten minutes. And I pay for forty.
[train.consent.6] SAYED: Thirty-nine. The baker counts forty, I eat one. So, yes. Go in, quick, before my feet remember.
```

**THE OFFER** · `train.offer`

*Heard before every dream. Then: "Enter with the two lamps she leaves" (lamplighter) or "Enter with the warm flour sacks" (blanket).*

```text
[train.offer.1] BANISHER: Lend me one good memory, Sayed. Something warm for the journey. You'll have it back.
[train.offer.2] SAYED: The two lamps my wife leaves lit, window and stairs. Or the flour sacks by my father's oven, where I slept as a boy. You choose.
```

**WAKING, WON** · `train.won`

*Both his feet are flat on the ground. He listens. No wheels.*

```text
[train.won.1] SAYED: Is it quiet? I've had wheels in my ears for months. I thought that was the street.
[train.won.2] BANISHER: The fire's out. Once nobody fed it, the train rolled to a stop by itself.
[train.won.3] SAYED: My legs are shaking. That's not bad, is it? They're asking me for something. They'd given up asking.
[train.won.4] SAYED: I'm going to tell her there wasn't a kerb. And then I'm going to lie down before she can answer.
[train.won.5] SAYED: Funny, what you see when you stand still. That student by the river has been on the same page all night.
```

**WAKING, LEFT** · `train.left`

*The offer follows at once.*

```text
[train.left.1] SAYED: You're back! I didn't move. I want that written down somewhere. The whole time, not one step.
[train.left.2] BANISHER: I got off early. The train's still running, and I'd like to catch it again.
[train.left.3] SAYED: My ten minutes aren't up. Go on, yes, go. I'm getting good at this.
```

**AGAIN** · `train.again`

*Every visit before the dream is won. The offer follows.*

```text
[train.again.1] SAYED: I know, I know, I'm walking. Say the word and I stop. Ten minutes, like a lamp post, only better looking.
[train.again.2] BANISHER: Then stop here, Sayed. I'll go in.
```

**HEALED** · `train.healed`

*Every visit after it.*

```text
[train.healed.1] SAYED: I told her about the kerb. She hit me with a slipper, and then she wouldn't let go of me or the slipper.
[train.healed.2] SAYED: The second round goes to the baker's nephew now. I'm only finishing this one, and I'm walking it. Let him run.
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

*Unchanged from SCRIPT.md. Dice in a cup, a board set for two.*

```text
[street.opening.1] NARRATOR: At the edge of the ahwa, an older man in a rust-brown cardigan studies a backgammon board set for two. The chair opposite him stands empty.
[street.opening.2] KAMAL: Ah, a visitor! Welcome, welcome—only pardon me, not that chair. Pull one from the next table if you please.
[street.opening.3] BANISHER: Thank you, Ustaz, I prefer to stand. The ahwagy pointed me your way—said you've outlasted the last kettle every night this month.
[street.opening.4] KAMAL: Ha! So the boy gossips now, does he? And he tells you I sit here hiding from my pillow?
[street.opening.5] BANISHER: He told me a good man hasn't closed his eyes in weeks. That happens to be my trade—stepping into bad dreams so their owners don't have to.
[street.opening.6] KAMAL: A proxy for a troubled mind! How marvelously irregular. Well, thirty-six years teaching geography across that road leaves a man fond of strange travellers. Speak, my friend.
```

**"What happens when you try to sleep?"** · `street.dream`

*Staged in the town line by line: classroom, register, the empty signature box. Do not change these three lines.*

```text
[street.dream.1] KAMAL: Nothing dramatic, I assure you. No monsters. Only my old third-floor classroom, smelling faintly of river damp and chalk.
[street.dream.2] KAMAL: I open the ledger to call the morning register. Forty names. Not one boy calls present. Not a cough, not a scraping shoe.
[street.dream.3] KAMAL: And when my finger reaches the bottom margin, where the teacher signs his name... the paper is altogether blank.
```

**"Does your family know?"** · `street.family`

*Unchanged.*

```text
[street.family.1] KAMAL: Heaven forbid! Tariq is in Munich, Nadia in Toronto—with babies and winter coats to worry over. They telephone every Friday at eight sharp.
[street.family.2] KAMAL: What am I to announce? That their father sits awake by the Nile listening for footsteps? No, no. I tell them I sleep like a stone.
[street.family.3] BANISHER: A heavy lie to carry every Friday, Ustaz.
[street.family.4] KAMAL: Lighter than hearing them fret across an ocean! Though I grant you, a stone doesn't lie in the dark naming every tributary of the Nile.
```

**"Who remembers you here?"** · `street.help`

*Unchanged.*

```text
[street.help.1] KAMAL: Oh, the ahwagy, bless his noisy tray. Sets my glass down without asking—two and a half sugars, stirred twice.
[street.help.2] KAMAL: And last month on the corniche, a giant of a man with a beard down to his chest clapped my shoulder. Little Mahmoud from ninety-eight!
[street.help.3] KAMAL: Named every bend of the river from here to Aswan right under the streetlamp. Nearly made an old fool weep into his scarf.
[street.help.4] BANISHER: A student who keeps his map twenty years later is worth more than a ledger, Ustaz. That's a memory to carry in.
```

**PERMISSION** · `street.consent`

*Unchanged. Tea on the second line.*

```text
[street.consent.1] KAMAL: Into an old schoolmaster's head? You will find mostly river deltas and misplaced spectacles, my boy.
[street.consent.2] KAMAL: Here—take my tea glass. Curious thing: whenever I nod off, this glass sits beside me, brimming full and cold as stone.  {SOUND tea}
[street.consent.3] BANISHER: Keep your seat here under the lamps. You'll stay awake while I step inside and sit in that empty chair across from you.
[street.consent.4] KAMAL: Tell me honestly, son—does walking through other people's shadows not tire you out? You have weary eyes under that hat.
[street.consent.5] BANISHER: Better my eyes than yours, Ustaz. I know how to shake it off before morning.
[street.consent.6] KAMAL: Stubborn as a headmaster! Go on, then, before I turn polite and refuse you.
```

**THE OFFER** · `street.offer`

*Heard before every dream. Then: "Enter with Mahmoud's map of the river" (telescope) or "Enter with the Friday telephone call" (embrace).*

```text
[street.offer.1] BANISHER: Lend me one good memory, Ustaz. I want it in my hand from the moment I step inside.
[street.offer.2] KAMAL: Gladly. Take my old student Mahmoud, with every bend of the river by heart, or the Friday call, both my children on one line. You choose.
```

**WAKING, WON** · `street.won`

*The hush goes. He passes the player on to Hamada, whom nobody asks. On the last line the empty chair goes to the next table.*

```text
[street.won.1] KAMAL: Bless my soul... for a moment there, my head rang just like the school courtyard at recess! What a wonderful, unruly racket!
[street.won.2] BANISHER: There was somebody in that chair the whole time, Ustaz. And your name is written clear at the bottom of the page.
[street.won.3] KAMAL: I felt the hush lift right off my chest! Look at that, my eyelids are suddenly too heavy for backgammon.
[street.won.4] KAMAL: One thing, my friend. The boy with the tray remembers how every soul here takes his tea. Has anybody asked that boy a question?
[street.won.5] NARRATOR: Somebody inside calls for one more chair. Kamal blinks at the spare one, smiles, and for the first time lets it go.  {SOUND company}
```

**WAKING, LEFT** · `street.left`

*The offer follows at once.*

```text
[street.left.1] KAMAL: Welcome back, my friend. I listened for my schoolyard the whole while, and heard only the street.
[street.left.2] BANISHER: I stepped out into the corridor, Ustaz. They're still wiping your street away, and I'd like to go back for it.
[street.left.3] KAMAL: Then you are late, not expelled! In you go again, son, and no running on the stairs.
```

**AGAIN** · `street.again`

*Every visit before the dream is won. The offer follows.*

```text
[street.again.1] KAMAL: Back already? I have been playing both sides of the board, and somehow I am still losing to myself.
[street.again.2] BANISHER: Save your luck for a real match, Ustaz. Let me finish my work first.
```

**HEALED** · `street.healed`

*Every visit after it.*

```text
[street.healed.1] KAMAL: Look at me—yawning in the street like a boy in first period! As soon as I finish this glass, I am going straight upstairs to bed.
[street.healed.2] KAMAL: If you ever give up that rule against chairs, come back tomorrow night. I will teach you how to lose at backgammon properly!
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

*Unchanged from SCRIPT.md. White tubes hum over the counter.*

```text
[pharmacy.opening.1] NARRATOR: A young pharmacist stands in her doorway, half in the white light and half in the street.
[pharmacy.opening.2] MARIAM: We're open. If you need something, come inside out of the damp.
[pharmacy.opening.3] MARIAM: Wait. Trench coat, stars on the tie. My sister really did write to you.
[pharmacy.opening.4] BANISHER: Twice, Doctora. She said you haven't slept through a morning in months.
[pharmacy.opening.5] MARIAM: She talks too much. Come in—the street's quiet, the kettle's on, and I'm too tired to be proud.
```

**"What happens when you sleep?"** · `pharmacy.dream`

*Staged in the town line by line: counter, box, label, reaching. Do not change these four lines.*

```text
[pharmacy.dream.1] MARIAM: I'm right back at this counter. Same shelves, same white light, except the queue goes out into the dark.
[pharmacy.dream.2] MARIAM: I check a box three times. Name, strength, dose. Then I pass it over, and the label changes in their hand.
[pharmacy.dream.3] BANISHER: Changes to what?
[pharmacy.dream.4] MARIAM: I never see. They walk out before I can call them back, and I wake up reaching over the glass.
```

**"When did this start?"** · `pharmacy.start`

*Unchanged. The answer to this one comes back in `won`.*

```text
[pharmacy.start.1] MARIAM: October, after a double shift. I gave an older man fifty milligrams instead of twenty-five.
[pharmacy.start.2] MARIAM: He caught it before he took one. Brought the box back after breakfast and thanked me for changing it.
[pharmacy.start.3] BANISHER: Nobody was hurt, then.
[pharmacy.start.4] MARIAM: Try telling my hands that. Now I read shampoo bottles twice in the shower just to be sure.
```

**"What helps on a long shift?"** · `pharmacy.help`

*Unchanged.*

```text
[pharmacy.help.1] MARIAM: My sister's voice notes. Five minutes about her terrible cat, and I remember there's a world outside this shop.
[pharmacy.help.2] MARIAM: And there was a little boy with a bad fever last winter. Came back in April just to show me how tall he got.
[pharmacy.help.3] BANISHER: Hold on to him, Doctora. Good memories do heavy work where I'm going.
```

**PERMISSION** · `pharmacy.consent`

*Unchanged. Keys on the first line.*

```text
[pharmacy.consent.1] MARIAM: If you think you can clear my head, try. Take the night keys—I'm always holding them when I doze off anyway.  {SOUND keys}
[pharmacy.consent.2] BANISHER: Stay right here in the light with the door open. You stay awake, Doctora. I'll go in and face it for you.
[pharmacy.consent.3] MARIAM: Wait. You're going to sleep standing up? Take the stool behind the counter at least.
[pharmacy.consent.4] BANISHER: Force of habit. Easier to wake up sharp on my feet when things turn rough in there.
[pharmacy.consent.5] MARIAM: Suit yourself. Go on, then, before a customer walks in and wonders why we're both staring at my keys.
```

**THE OFFER** · `pharmacy.offer`

*Heard before every dream. Then: "Enter with the little boy's paper stars" (nightlight) or "Enter with her sister's voice note" (sight).*

```text
[pharmacy.offer.1] BANISHER: Lend me one good memory, Doctora. It will be beside me from the first minute in there.
[pharmacy.offer.2] MARIAM: Take the paper stars a little boy cut for my window, or my sister's voice note. Five minutes, and the whole shop goes quiet. You choose.
```

**WAKING, WON** · `pharmacy.won`

*The box from October is the Unclaimed Dose. She says what she could not: he thanked her. Then, on the last line, she sits.*

```text
[pharmacy.won.1] MARIAM: Wait. The tightness behind my eyes just let go. All at once.
[pharmacy.won.2] BANISHER: It's done, Doctora. There was one box left in there, from October. It was waiting for somebody to shout at you.
[pharmacy.won.3] MARIAM: He thanked me. I gave the man the wrong strength, and he thanked me. There's no shelf for that.
[pharmacy.won.4] BANISHER: Then it can come off the counter. From now on, the name on the box stays put.
[pharmacy.won.5] MARIAM: God, I can actually yawn. You know who else is up? A woman by the ahwa. Throat lozenges, every night, and never a word.
[pharmacy.won.6] NARRATOR: She pulls the stool out from behind the counter and, for the first time tonight, sits down.  {SOUND sits}
```

**WAKING, LEFT** · `pharmacy.left`

*The offer follows at once.*

```text
[pharmacy.left.1] MARIAM: You're back. I had hold of your sleeve the whole time, in case you tipped over.
[pharmacy.left.2] BANISHER: I stepped out for some air. The queue's still in there, Doctora, and they're keeping my place.
[pharmacy.left.3] MARIAM: Of course they gave you a number. All right, go back in. I'll keep the kettle warm.
```

**AGAIN** · `pharmacy.again`

*Every visit before the dream is won. The offer follows.*

```text
[pharmacy.again.1] MARIAM: Still quiet out there. I wiped the counter twice while you were gone just to keep my hands busy.
[pharmacy.again.2] BANISHER: Let's give your hands a rest, Doctora. Ready when you are.
```

**HEALED** · `pharmacy.healed`

*Every visit after it.*

```text
[pharmacy.healed.1] MARIAM: Morning relief takes over at seven. First thing I'm doing is turning off my phone and closing the curtains.
[pharmacy.healed.2] MARIAM: Sure I can't pour you tea before you go? Least the pharmacy owes you.
```

#### Before act two

**EXT. NILE STREET, UNDER A LAMP - NIGHT** · `act2`

*Once, when act 1 is over. Three windows go dark. Bags rustle, and she is in his way. She has noticed the coat.*

```text
[act2.1] NARRATOR: Three people on Nile Street can sleep now. A woman with two full shopping bags is standing in his way.  {PICTURE scene_question}
[act2.2] UMM_KARIM: So it's you. The bread man said good night to me standing still, and the pharmacist yawned in my face. It was beautiful.
[act2.3] BANISHER: They did the hard part. They said yes.
[act2.4] UMM_KARIM: Hm. Turn round. Not one crease behind the knees. When did you last lie down, son?
[act2.5] BANISHER: It's been a busy night.
[act2.6] UMM_KARIM: I've questioned four boys about one broken window. That was an answer to something I didn't ask.
[act2.7] BANISHER: Who else is still awake?
[act2.8] UMM_KARIM: He changes the subject! Salma, on her bench. Idris, who blames the wind. And some woman who only went down for lemons.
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
[rooftops.opening.1] UMM_KARIM: Not me, son. I sleep. It's a woman I know who doesn't.
[rooftops.opening.2] BANISHER: What's her name?
[rooftops.opening.3] UMM_KARIM: What does it matter? A neighbour. Bad knees, big opinions. You wouldn't notice her.
[rooftops.opening.4] BANISHER: Does she go out for lemons at midnight?
[rooftops.opening.5] UMM_KARIM: She goes out so that she isn't in. There. Ask me about her, and don't look at me like that while you do.
```

**"What does this neighbour dream?"** · `rooftops.dream`

*Painting dream_rooftops. On the second line, a shutter, slow.*

```text
[rooftops.dream.1] UMM_KARIM: She's on the roof, taking in the washing. It isn't hers. And all the roofs have come loose, like boats.
[rooftops.dream.2] UMM_KARIM: Shutters bang, and behind every one somebody's crying. She turns round to look, and they stop. Every time, they stop.
[rooftops.dream.3] BANISHER: Is anybody up there with her?
[rooftops.dream.4] UMM_KARIM: The water tank. Fat old thing on legs. It heard all of it, and it never said a word, and it's full, son. Up to the lid.
```

**"Who lived behind the wall?"** · `rooftops.wall`

*The slowest answer in act two. Leave the radio line alone.*

```text
[rooftops.wall.1] UMM_KARIM: A young wife. Six years. Lovely hair. She borrowed an egg once and brought me back two.
[rooftops.wall.2] UMM_KARIM: At night you could hear her through the wall. Not loud. So this woman I know turned up the radio. Good songs, too.
[rooftops.wall.3] BANISHER: Did she ever knock?
[rooftops.wall.4] UMM_KARIM: One morning there was a van. Then an open door, and a clean square on the floor where the carpet had been. No. She never knocked.
```

**"What do her boys say?"** · `rooftops.boys`

*She laughs first. The last line takes the laugh back.*

```text
[rooftops.boys.1] UMM_KARIM: They say, Mama, you can't carry the whole building. They've never carried a bag up, so they'd know.
[rooftops.boys.2] BANISHER: Did they ever hear anything?
[rooftops.boys.3] UMM_KARIM: The youngest did. He was nine. He said, Mama, who's crying? And I said, go to sleep, it's the pipes.
```

**PERMISSION** · `rooftops.consent`

*A bargain: an answer for an answer. He will not take a neighbour's yes, so she gives her own. Bags rustle; the lemon was at the bottom.*

```text
[rooftops.consent.1] UMM_KARIM: In my kitchen it's an answer for an answer. You look, and then you owe me one.
[rooftops.consent.2] BANISHER: Which one?
[rooftops.consent.3] UMM_KARIM: You know which one, son. I'll collect it when you're back.
[rooftops.consent.4] UMM_KARIM: Hold this. It was at the bottom of the bag. There's one in there every night. She never needed lemons.
[rooftops.consent.5] BANISHER: I need a yes, Umm Karim. And I can't take it from a neighbour.
[rooftops.consent.6] UMM_KARIM: Then take it from me. The crying came through my wall. Yes. Go on up, and mind the edge.
```

**THE OFFER** · `rooftops.offer`

*Heard before every dream. Then: "Enter with the eclipse on the roof" (crescent) or "Enter with the bus she stopped" (stand).*

```text
[rooftops.offer.1] BANISHER: Lend me one good memory, Umm Karim. I'd like something solid, on a roof that moves.
[rooftops.offer.2] UMM_KARIM: The eclipse, four boys on my roof and one pair of dark glasses. Or the day I stood in the road and stopped a bus. You choose.
```

**WAKING, WON** · `rooftops.won`

*She has the radio off, inside her head. She collects what he owes her, and he pays.*

```text
[rooftops.won.1] UMM_KARIM: Listen to that. No radio, and I can stand it.
[rooftops.won.2] BANISHER: The tank's empty. You held that water for a long time. And it was never the pipes you heard.
[rooftops.won.3] UMM_KARIM: The young wife next door. I have her mother's number. Two years, under the good spoons. What do I even say?
[rooftops.won.4] BANISHER: Say that you heard her.
[rooftops.won.5] UMM_KARIM: At a decent hour, I will. And now you owe me, son. When did you last lie down?
[rooftops.won.6] BANISHER: I don't remember.
[rooftops.won.7] UMM_KARIM: There. A true one. Now go and look at Hamada. That boy says everything on this street except how he is.
```

**WAKING, LEFT** · `rooftops.left`

*The offer follows at once.*

```text
[rooftops.left.1] UMM_KARIM: There you are. You were swaying, so I stood a bag on each side of you. Don't laugh. It worked.
[rooftops.left.2] BANISHER: I came down for a minute. The roofs are still loose up there.
[rooftops.left.3] UMM_KARIM: Then go back up. I said yes, and I say it again. And hold on to something this time.
```

**AGAIN** · `rooftops.again`

*Every visit before the dream is won. The offer follows.*

```text
[rooftops.again.1] UMM_KARIM: I've packed both bags again while I waited. Twice. Those potatoes have seen more of this street than my boys have.
[rooftops.again.2] BANISHER: I still have your lemon. Shall I go up?
```

**HEALED** · `rooftops.healed`

*Every visit after it.*

```text
[rooftops.healed.1] UMM_KARIM: I've written down what I'll say to her. It came to one line. All those years, and it's one line.
[rooftops.healed.2] UMM_KARIM: Now you. There's soup upstairs, it's hot, and that wasn't a question.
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
[stairwell.opening.1] SALMA: If you've come to tell me to sleep, join the queue. Exam at nine, four hundred pages, and I'm on page two.
[stairwell.opening.2] BANISHER: You were on page two at midnight.
[stairwell.opening.3] SALMA: It's a really good page.
[stairwell.opening.4] BANISHER: Which hall is it in? The exam.
[stairwell.opening.5] SALMA: Nobody asks that. They ask if I'm ready. You weren't supposed to ask that.
```

**"What do you hear when you shut your eyes?"** · `stairwell.dream`

*Painting dream_stairwell. On the second line, a knock, slowed down.*

```text
[stairwell.dream.1] SALMA: Clocks. A whole wall of them, and every one says it's nearly time. I'm at the top of a tower, and the only way out is down.
[stairwell.dream.2] SALMA: Something at the bottom is knocking out the hour. I run, and it counts faster. It's always almost twelve.
[stairwell.dream.3] BANISHER: And at twelve?
[stairwell.dream.4] SALMA: At twelve they all look at me. My mother, the professor, the man who sold me the calculator. And I have to say it.
```

**"When were you last in that hall?"** · `stairwell.hall`

*Flat, as if she were reading out a receipt.*

```text
[stairwell.hall.1] SALMA: March. I failed two papers, so I skipped a week to catch up. Then I skipped a week to catch up on the week.
[stairwell.hall.2] SALMA: In April I took my name off the list. It takes four minutes. They don't even look up.
[stairwell.hall.3] BANISHER: And the group chat?
[stairwell.hall.4] SALMA: Still in it. I send everybody my notes. They say I'm a lifesaver.
```

**"Why all the bridges?"** · `stairwell.bridges`

*The only time she raises her voice.*

```text
[stairwell.bridges.1] SALMA: Because I'm good at bridges! That's the stupid part. I just can't build one with a clock on the wall.
[stairwell.bridges.2] BANISHER: Who knows that?
[stairwell.bridges.3] SALMA: You. And the river. And the river isn't going to tell my mother.
```

**PERMISSION** · `stairwell.consent`

*She sets terms before she says yes. Paper unfolds.*

```text
[stairwell.consent.1] SALMA: Wait. Terms. You're not allowed to fix it. If I stop caring, I'll never tell my mother.
[stairwell.consent.2] BANISHER: I'll go and meet whatever is striking the hour. What you say at nine is still yours.
[stairwell.consent.3] SALMA: That's annoyingly fair.
[stairwell.consent.4] SALMA: Okay. Yes. Yes, you can. Here, it's the only thing in this bag that isn't a lie.
[stairwell.consent.5] BANISHER: Will it stand?
[stairwell.consent.6] SALMA: It's paper. Go, before I work out how late it is.
```

**THE OFFER** · `stairwell.offer`

*Heard before every dream. Then: "Enter with her father's alarm clock" (toy) or "Enter with the view from the crane" (sight).*

```text
[stairwell.offer.1] BANISHER: Lend me one good memory, Salma. I have deep pockets.
[stairwell.offer.2] SALMA: My father's alarm clock. I took it apart, and it rang with three parts to spare. Or the view from a crane, nobody rushing me. You choose.
```

**WAKING, WON** · `stairwell.won`

*She looks for the time and does not want to know it. She sends him to Samira.*

```text
[stairwell.won.1] SALMA: It stopped. The counting. I've had it so long, I thought it was my pulse.
[stairwell.won.2] BANISHER: It rang, and then it was over. It's only a bell, Salma. That's all it knows how to do.
[stairwell.won.3] SALMA: Then at nine there's no exam. There's breakfast with my mother, and I'm telling her before the eggs.
[stairwell.won.4] BANISHER: Would it help if I stood nearby?
[stairwell.won.5] SALMA: In that tie? She'd only talk to the tie.
[stairwell.won.6] SALMA: You know who sang at her wedding? Samira. That's her, where the ahwa's lights stop. She doesn't even hum now.
```

**WAKING, LEFT** · `stairwell.left`

*The offer follows at once.*

```text
[stairwell.left.1] SALMA: I timed you. Then I made myself stop timing you. That was the hard part.
[stairwell.left.2] BANISHER: I came out for a minute. The tower's still counting.
[stairwell.left.3] SALMA: Let it count. Go back in, I'm still saying yes, and I'm not going anywhere.
```

**AGAIN** · `stairwell.again`

*Every visit before the dream is won. The offer follows.*

```text
[stairwell.again.1] SALMA: I turned the page. Page three. You missed a historic moment.
[stairwell.again.2] BANISHER: Keep page four for me. Shall I go in?
```

**HEALED** · `stairwell.healed`

*Every visit after it.*

```text
[stairwell.healed.1] SALMA: I left the group chat. All those messages, and then one small grey line. Salma left. That's all it says.
[stairwell.healed.2] SALMA: I've started another bridge. No professor, no marks. I just want to see if it stands.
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
[bridge.opening.5] IDRIS: Since the spring. It's a remarkable calm. I describe it so well that people have stopped asking.
```

**"What does the river do at night?"** · `bridge.dream`

*Painting dream_bridge. On the second line, one drop, very low.*

```text
[bridge.dream.1] IDRIS: It rises. I'm on an iron bridge I don't know, the lamps are going out, and something is swimming beside me.
[bridge.dream.2] IDRIS: It never hurries. I hear the water run off it when it lifts its head. It wants to see whether I'll look.
[bridge.dream.3] BANISHER: Do you?
[bridge.dream.4] IDRIS: Fifty years I've told passengers the river is my oldest friend. I look at my shoes.
```

**"What happened in the spring?"** · `bridge.spring`

*He tells it beautifully, until "they clapped".*

```text
[bridge.spring.1] IDRIS: A gust. An ordinary one. I had a family aboard, the boom came across, and my hands stayed where they were.
[bridge.spring.2] IDRIS: Their boy took the tiller out of them. Eleven, twelve years old. He brought her round as if he'd been born on her.
[bridge.spring.3] BANISHER: So nobody was hurt.
[bridge.spring.4] IDRIS: Nobody. They clapped. They thought I was letting him steer.
```

**"Who looks after the boat?"** · `bridge.boat`

*Fond, and ashamed of it.*

```text
[bridge.boat.1] IDRIS: I do. I oil her, I patch her, I tie the same knot. There's no better boat on this river that goes nowhere.
[bridge.boat.2] BANISHER: What does she make of it?
[bridge.boat.3] IDRIS: When the wind gets up, she pulls at the rope. I tell her she's imagining it.
```

**PERMISSION** · `bridge.consent`

*He yields the rope and not the river. Each of them has an end: he will feel it if it pulls.*

```text
[bridge.consent.1] IDRIS: You want to go where I won't. Is that courage, my friend, or don't you know any better?
[bridge.consent.2] BANISHER: It isn't my river. That makes it easier.
[bridge.consent.3] IDRIS: So a stranger's hands are steadier. Well. In the spring, a small boy's were.
[bridge.consent.4] IDRIS: Then yes. Here, you take this end of the rope, and I'll hold the other. If it pulls, I'll pull back.
[bridge.consent.5] BANISHER: And if it pulls hard?
[bridge.consent.6] IDRIS: Then we'll both find out about my hands.
```

**THE OFFER** · `bridge.offer`

*Heard before every dream. Then: "Enter with his father's stars" (telescope) or "Enter with the net that filled twice" (collapse).*

```text
[bridge.offer.1] BANISHER: Lend me one good memory, Rayyis. One that still floats.
[bridge.offer.2] IDRIS: The stars my father steered by, each one leading to the next. Or the night our net came up full, and then full again. You choose.
```

**WAKING, WON** · `bridge.won`

*Rope burns on his palms, and he shows them like medals. He sends him to Hamada.*

```text
[bridge.won.1] IDRIS: It pulled! Did you feel that? It pulled like a bull, and I had it. Look at my hands.
[bridge.won.2] BANISHER: I saw it out of the water, Rayyis. On dry stone it's only a big, tired animal a long way from home.
[bridge.won.3] IDRIS: And I never once looked. Fifty years a captain, and I took it for the river.
[bridge.won.4] IDRIS: There's wind. Of course there is, there's been wind all night. I'm taking her across before I can discuss it.
[bridge.won.5] IDRIS: Do something for me. When a boat leaves, don't watch the boat. Watch Hamada.
```

**WAKING, LEFT** · `bridge.left`

*The offer follows at once.*

```text
[bridge.left.1] IDRIS: The rope went slack, so I took it in, and here you are. Good.
[bridge.left.2] BANISHER: It's still out there, Rayyis. It still wants to see whether anybody will look. I'd like to go back.
[bridge.left.3] IDRIS: Then go, with my yes. I have my end. I haven't let go of it once.
```

**AGAIN** · `bridge.again`

*Every visit before the dream is won. The offer follows.*

```text
[bridge.again.1] IDRIS: I've coiled this rope four times. It hasn't worked so hard since the spring.
[bridge.again.2] BANISHER: Give me my end, Rayyis, and I'll go in.
```

**HEALED** · `bridge.healed`

*Every visit after it.*

```text
[bridge.healed.1] IDRIS: Over and back, with the lamps lying on the water. My knees shook the whole way, and she sailed anyway.
[bridge.healed.2] IDRIS: You have a crossing with me, my friend. By moonlight, no motor, no music. Bring a blanket.
```

#### Before act three

**EXT. RIVER WALL - LATE NIGHT** · `act3`

*Once, when act 2 is over. Water, rope. Two men side by side, and neither looks at the other. Do not hurry "Mine."*

```text
[act3.1] NARRATOR: Rayyis Idris is leaning on the river wall. On the far bank, every window is dark but one.  {PICTURE scene_window}
[act3.2] IDRIS: I took her over and back tonight. From the middle of the river you see that side properly.
[act3.3] IDRIS: One lamp. Nobody ever moves behind it. It has burned like that every night I've stood here. Whose is it, would you say?
[act3.4] BANISHER: Mine.
[act3.5] IDRIS: Ah. And who's at home?
[act3.6] BANISHER: Nobody. If a window's dark, people ask. If it's lit, they think you're reading.
[act3.7] IDRIS: My friend, I sold this whole street a calm that lasted since the spring. I know a good excuse when I see one from the water.
[act3.8] BANISHER: There are two people here who still can't sleep, Rayyis.
[act3.9] IDRIS: Three. But go to those two first. Hamada won't put down his tray, and Samira hasn't sung a note since last winter.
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
[midnight.opening.2] HAMADA: Coming! Basha, one second, I was going to... Coming! What was I saying?
[midnight.opening.3] BANISHER: You weren't. You never got to the end of it.
[midnight.opening.4] HAMADA: That's the job! They call, I come. If they all stopped at once, I think I'd drop on the floor like a coat.
[midnight.opening.5] BANISHER: What were you going to say?
[midnight.opening.6] HAMADA: Do you know, nobody's ever waited for that bit. Ask me something. Fast, before table four.
```

**"What happens when nobody calls?"** · `midnight.dream`

*Painting dream_midnight. On the second line, a tick, slowed down.*

```text
[midnight.dream.1] HAMADA: I dream I'm small. A toy, on somebody's table, and over it there's a clock as big as the moon.
[midnight.dream.2] HAMADA: It ticks, and everything I pass wakes up and wants something. I go round and round, and I never reach the door.
[midnight.dream.3] BANISHER: Who's making it all move?
[midnight.dream.4] HAMADA: I looked up once. Strings, basha. Up and up and up. And nobody holding them. That's worse, isn't it?
```

**"Where would you go?"** · `midnight.leave`

*He sings the first line. By the last he is the waiter again.*

```text
[midnight.leave.1] HAMADA: Alexandria! My cousin's friend has a kitchen there, a real one, right on the sea. He said, come whenever you like.
[midnight.leave.2] BANISHER: When was that?
[midnight.leave.3] HAMADA: Two summers ago. I told the whole ahwa. And the whole ahwa said, good for you, Hamada, two teas.
```

**"Where does the sixth glass go?"** · `midnight.glass`

*Quiet. This is the one that is his.*

```text
[midnight.glass.1] HAMADA: You noticed that? Six go out, five come back, every night, and I shout at the window sills. It's an act, basha. I've got it.
[midnight.glass.2] HAMADA: I take it up to my room. I sit on the bed, and I drink one tea that nobody ordered.
[midnight.glass.3] BANISHER: How is it?
[midnight.glass.4] HAMADA: Cold, by then. But it's mine.
```

**PERMISSION** · `midnight.consent`

*The yes goes back like a cold tea. Then somebody calls and he does not go: hold that line. Glasses settle on the tray.*

```text
[midnight.consent.1] HAMADA: Yes! Of course, yes, whatever you need, basha.
[midnight.consent.2] BANISHER: No. That's the one you give everybody. I need one you could have kept.
[midnight.consent.3] HAMADA: I... You can do that? You can send one back?
[midnight.consent.4] NARRATOR: Somebody at the back calls Hamada. He hears it. He stays where he is.
[midnight.consent.5] HAMADA: Yes. That one's mine. And take this ticket, it's been in my apron so long it's gone soft.
[midnight.consent.6] BANISHER: It's never been clipped.
[midnight.consent.7] HAMADA: No. Go in, basha, quick, before I'm useful again.
```

**THE OFFER** · `midnight.offer`

*Heard before every dream. Then: "Enter with the café of mirrors" (mirror) or "Enter with his mother's winter coat" (blanket).*

```text
[midnight.offer.1] BANISHER: Lend me one good memory, Hamada. Not one of theirs. One of yours.
[midnight.offer.2] HAMADA: That café with mirrors on every wall, one lamp and a hundred lights. Or my mother's winter coat, both of us under it. You choose.
```

**WAKING, WON** · `midnight.won`

*Nobody pulls. He says Alexandria aloud. Then he turns it on the banisher.*

```text
[midnight.won.1] HAMADA: Somebody's calling me, and my feet are staying here. Look at them, basha. They're just feet.
[midnight.won.2] BANISHER: I cut every string, and it still ran. Habit does that. I stayed until it stopped.
[midnight.won.3] HAMADA: I'm going to Alexandria. There, I said it, and nobody dropped anything.
[midnight.won.4] HAMADA: First train, seven o'clock. Don't tell the Ustaz, he'll draw me a map.
[midnight.won.5] HAMADA: Can I say one more, now I've started? You stand the way I stood, basha. As if somebody's about to call you.
```

**WAKING, LEFT** · `midnight.left`

*The offer follows at once.*

```text
[midnight.left.1] HAMADA: You're back! Nobody got any tea, basha. And nobody died of it.
[midnight.left.2] BANISHER: I set it down for a minute. It's still dancing in there, and nobody has told it to stop.
[midnight.left.3] HAMADA: Then go back in. And that's a yes on purpose, did you notice?
```

**AGAIN** · `midnight.again`

*Every visit before the dream is won. The offer follows.*

```text
[midnight.again.1] HAMADA: A man asked me for sugar, and I pointed at it. With my finger, basha. I pointed.
[midnight.again.2] BANISHER: Steady. One thing at a time. Shall I go in?
```

**HEALED** · `midnight.healed`

*Every visit after it.*

```text
[midnight.healed.1] HAMADA: I told the owner. He said, but who'll remember how they all take their tea? I said, they will.
[midnight.healed.2] HAMADA: If you're ever in Alexandria, ask for the kitchen on the sea. I'll keep you a chair, and you can stand next to it.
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
[opera.opening.4] BANISHER: They told me you'd lost your voice.
[opera.opening.5] SAMIRA: Yes. That's what they tell people.
[opera.opening.6] NARRATOR: It is only a whisper. It reaches the last table all the same. She knows exactly how to place it.
```

**"What's on the stage?"** · `opera.dream`

*Painting dream_opera. On the second line, one chair, far away.*

```text
[opera.dream.1] SAMIRA: My gown. Singing.
[opera.dream.2] SAMIRA: Every seat is taken. A chair scrapes, and they all lean forward. I'm in the last row, in my coat.
[opera.dream.3] BANISHER: Who's in the gown?
[opera.dream.4] SAMIRA: Nobody. They haven't noticed. She's very good.
```

**"When did you last sing?"** · `opera.song`

*No self-pity. She is reporting an experiment.*

```text
[opera.song.1] SAMIRA: A wedding, last winter. Six hundred guests. I stopped in the middle of a line.
[opera.song.2] BANISHER: What did they do?
[opera.song.3] SAMIRA: They clapped. The band went on, so they went on. I stood there with my mouth shut, and they clapped to the end.
```

**"Did anybody ask you why?"** · `opera.why`

*She waits before the last line.*

```text
[opera.why.1] SAMIRA: They ask how. How did it happen, how long will it last, how sad.
[opera.why.2] SAMIRA: You're the first with the other one.
[opera.why.3] BANISHER: Then, why?
[opera.why.4] SAMIRA: Twenty-five years at the best night of somebody else's life. I wanted to see if anyone would look for me in it.
```

**PERMISSION** · `opera.consent`

*"No." And he takes it. One whole song on the radio. Then yes. A loose string sounds once.*

```text
[opera.consent.1] SAMIRA: No.
[opera.consent.2] BANISHER: All right.
[opera.consent.3] NARRATOR: He doesn't argue, and he doesn't leave. On the ahwa's radio, one whole song goes by.
[opera.consent.4] SAMIRA: You didn't ask me again.
[opera.consent.5] BANISHER: You'd answered.
[opera.consent.6] SAMIRA: I had. Now I have another one. Yes. Go and look.
[opera.consent.7] SAMIRA: Take this string. It snapped at the last wedding I sang, the moment I stopped. Nobody heard that either.
```

**THE OFFER** · `opera.offer`

*Heard before every dream. Then: "Enter with the rain of silver coins" (crescent) or "Enter with the wedding in the storm" (angel).*

```text
[opera.offer.1] BANISHER: Lend me one good memory, Samira. As loud as you like.
[opera.offer.2] SAMIRA: The wedding where they threw silver coins, by the handful, like rain. Or the storm that took the lights, and I sang over it. You choose.
```

**WAKING, WON** · `opera.won`

*She hums because she wants to, and stops because she wants to. Then she asks him the only question that matters.*

```text
[opera.won.1] SAMIRA: It's quiet in there. The good kind.
[opera.won.2] BANISHER: She had a beautiful voice, Samira. It just wasn't yours any more.
[opera.won.3] SAMIRA: I don't want hers back.
[opera.won.4] BANISHER: Nobody's asking you for it.
[opera.won.5] NARRATOR: She hums. One line, low, to nobody. Then she stops, because she feels like stopping.
[opera.won.6] SAMIRA: They'll all want to know how you do this. So I'll ask the other one. Why do you?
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
[opera.again.1] SAMIRA: The radio played one of mine. Nobody turned round.
[opera.again.2] BANISHER: I would have. Shall I go in?
```

**HEALED** · `opera.healed`

*Every visit after it.*

```text
[opera.healed.1] SAMIRA: A girl at the ahwa wants me for her wedding. I said, first ask me why I stopped. She put down her tea and asked.
[opera.healed.2] SAMIRA: I tried a song on the cat by the wall. She walked out in the middle. I finished it anyway.
```

#### Before act four

**EXT. CORNICHE, THEN THE RIVER STEPS - BEFORE DAWN** · `act4`

*Once, when act 3 is over. Lines 1 to 7 are the staged river scene, shots 0 to 6: he comes along the wall and leans on it; Mariam and Kamal arrive with three glasses; his is cooling on the wall; Mariam; he has taken it; Kamal, hand on heart; they leave, and he looks across at one lit window. Then the painting of Sitt Esmat, and keys.*

```text
[act4.1] NARRATOR: The last of the night, on the corniche. Behind him, Nile Street is quiet at last. He is still walking.  {SHOT 0}
[act4.2] MARIAM: There you are! It's a quiet hour, so I locked up and met the Ustaz packing up his board. We thought we'd bring you your tea.  {SHOT 1, SOUND glasses}
[act4.3] KAMAL: Three glasses! Mine, hers, and one cooling on the wall for the man who has refused every chair in my ahwa.  {SHOT 2}
[act4.4] MARIAM: Drink it while it's hot. And then tell me where you go to sleep, because my sister doesn't know either. I asked.  {SHOT 3}
[act4.5] BANISHER: I close my eyes in other people's dreams, Doctora. It comes to the same thing.  {SHOT 4}
[act4.6] KAMAL: You told me you shake it off before morning. I marked papers for thirty-six years, my friend. I know a copied answer.  {SHOT 5}
[act4.7] NARRATOR: Their footsteps fade up the side street. Alone by the wall, he looks across at one lit window.  {SHOT 6, SOUND farewell}
[act4.8] NARRATOR: On the river steps, an old woman with a ring of keys is holding a folded blanket.  {PICTURE scene_steps}
[act4.9] ESMAT: Eleven months you've paid me for that room, son. The one with the lamp.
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
[shuttered.opening.4] BANISHER: There's always somebody still awake.
[shuttered.opening.5] ESMAT: Not tonight. You saw to that. All eight of them could sleep now. I asked, to be sure, and all eight asked me when you do.
[shuttered.opening.6] ESMAT: They're on their way. So, son. You ask everybody else. Until they come, I'm asking you.
```

**"There's a house."** · `shuttered.dream`

*Painting dream_shuttered. On the second line, a shutter, very slow. This time it is he who tells it.*

```text
[shuttered.dream.1] BANISHER: It has no windows. I bricked them up myself. Every dream I take from somebody gets a room there, and I lock the door.
[shuttered.dream.2] BANISHER: It breathes. Some nights I hear its shutters from across a street. And at the very bottom there's a bed, nailed shut.
[shuttered.dream.3] ESMAT: Who's in the bed?
[shuttered.dream.4] BANISHER: I've never gone down to look. I send people to face things, Sitt Esmat. I'm very good at sending people.
```

**"I told them I shake it off."** · `shuttered.shake`

*She lets him finish, and does not comfort him.*

```text
[shuttered.shake.1] ESMAT: And do you?
[shuttered.shake.2] BANISHER: No. They hand it to me, they yawn, they go home. I still have it. I have eight from tonight.
[shuttered.shake.3] ESMAT: My husband carried sacks. He never once said heavy. I heard it on the stairs.
[shuttered.shake.4] ESMAT: I hear you on my stairs, son. Up to light the lamp, and straight down again.
```

**"I don't sit down."** · `shuttered.chairs`

*The shortest way to the truth. Do not hurry the last line.*

```text
[shuttered.chairs.1] ESMAT: I had noticed. I own eleven chairs.
[shuttered.chairs.2] BANISHER: If I sit, I'll sleep. And when somebody sleeps, somebody should stay awake. That's all my trade is. One goes in, one stays.
[shuttered.chairs.3] ESMAT: And who stays for you?
[shuttered.chairs.4] BANISHER: That's why I don't sit down.
```

**PERMISSION** · `shuttered.consent`

*After all three answers. "May I look?" is what he says to the others, and she does not accept it. He asks the other thing. Footsteps, one pair after another. Entry painting entry_esmat: he lies in Idris's boat under the blanket, and nine people sit on the steps.*

```text
[shuttered.consent.1] ESMAT: That's what you say to them. Ask me the other thing, son.
[shuttered.consent.2] BANISHER: Would you stay? Until I wake up?
[shuttered.consent.3] ESMAT: There. Eleven months, and it's the first thing you've ever asked me for.
[shuttered.consent.4] NARRATOR: Footsteps come down Nile Street. One pair, then another. Eight in all, and nobody says a word about the hour.
[shuttered.consent.5] ESMAT: There are flour sacks in Idris's boat, and a lamp on it. And this is yours. I've carried it over every night since you came.
[shuttered.consent.6] ESMAT: Now, the way you do it. Whose dream is this, and does he say yes?
[shuttered.consent.7] BANISHER: Mine. And yes.
[shuttered.consent.8] NARRATOR: He takes off his hat. He looks at the boat for a long time. Then he lies down.
```

**THE OFFER** · `shuttered.offer`

*Heard before every dream. Then: "Enter with the lamp Idris hung" (lamplighter) or "Enter with the eight who came" (embrace).*

```text
[shuttered.offer.1] BANISHER: This is where I ask for one good memory. I've only ever carried other people's.
[shuttered.offer.2] ESMAT: Then take one of your own. The lamp Idris hung, so there's one for you on each bank. Or the eight who came. You choose.
```

**WAKING, WON** · `shuttered.won`

*Short and very quiet; it runs straight into the ending. The picture is `entry_esmat`: he lies in the boat, under the blanket.*

```text
[shuttered.won.1] NARRATOR: He opens his eyes. He is still lying down, and somebody has tucked the blanket in.
[shuttered.won.2] BANISHER: There was something under the bed, Sitt Esmat. It had a lamp. It was keeping watch. It's been awake as long as I have.
[shuttered.won.3] ESMAT: Then it can stop now. Close your eyes again, son. This one is only sleep.
```

**WAKING, LEFT** · `shuttered.left`

*The offer follows at once.*

```text
[shuttered.left.1] ESMAT: I'm here. You put your hand out, so I gave you mine.
[shuttered.left.2] BANISHER: I came up for air. I'm not finished down there yet.
[shuttered.left.3] ESMAT: It'll keep, and so will we. Nobody's gone home. The Ustaz is explaining the stars to the cat.
[shuttered.left.4] BANISHER: Then yes. Once more. If you're staying.
[shuttered.left.5] ESMAT: Lie back, son. You don't have to ask me twice.
```

**AGAIN** · `shuttered.again`

*Every visit before the dream is won. The offer follows.*

```text
[shuttered.again.1] ESMAT: The boat's here, the blanket's here, and so are we. I can hold a blanket for a long time.
[shuttered.again.2] BANISHER: I know. Eleven months.
```

**HEALED** · `shuttered.healed`

*Every visit after it.*

```text
[shuttered.healed.1] ESMAT: Your window's dark. I looked over twice, and then I let it be.
[shuttered.healed.2] ESMAT: And I'll have sheets to change at last. You've no idea, son. It's the best news I've had all year.
```

### Ending

**EXT. RIVER STEPS - DAWN** · `ending`

*Once, straight after the last waking. Everybody whispers. Four in, three out: the house breathed like that too, and it is only a man asleep. Line 5: Sayed sits down. Line 8: hold for the whole song. After the last line, two seconds of nothing but river.*

```text
[ending.1] NARRATOR: First light. A felucca turns a little on its rope. Eight people and a landlady are sitting on the river steps.  {PICTURE scene_watch}
[ending.2] HAMADA: If anybody wants tea, want it quietly. My train's at seven, and I'm not going until he's properly asleep.
[ending.3] SALMA: He is. In for four, out for three. I've been counting. The nice kind of counting.
[ending.4] MARIAM: He's fine. I checked. Once.
[ending.5] SAYED: There's bread, all forty. Help yourselves. I'm having mine sitting down.  {PICTURE scene_breakfast, SOUND sits}
[ending.6] UMM_KARIM: Keep some for him. He's eating when he wakes, and nobody is to let him say that he manages.
[ending.7] IDRIS: No wind at all this morning. And this time it's true.
[ending.8] NARRATOR: Samira hums a song, very low, from the beginning to the end. Everybody hears it. Nobody claps.
[ending.9] KAMAL: Permit me to call the register, softly. Ten names this morning, and every one of them present.
[ending.10] ESMAT: Then somebody should see to that lamp. It's morning.
[ending.11] NARRATOR: Across the river, in the one lit window, the lamp burns down and goes out. Nobody asks whose it was.  {PICTURE scene_lamp_out}
```

## 5. In the street before their night

New for the two new people. They speak first, the banisher answers second.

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

```text
[esmat.1.1] ESMAT: Oh, it's you. Good evening, son.
[esmat.1.2] BANISHER: Good evening, Sitt Esmat. Is the rent all right?
[esmat.1.3] ESMAT: The rent's always all right. That isn't what I came over for.
[esmat.2.1] ESMAT: It's a simple trade, a lodging house. People come in tired and go out less tired.
[esmat.2.2] BANISHER: All of them?
[esmat.2.3] ESMAT: I had one who didn't. I'm still working on him.
[esmat.3.1] ESMAT: Cold, by the water. You wouldn't want a blanket?
[esmat.3.2] BANISHER: I'm not cold.
[esmat.3.3] ESMAT: No. You weren't cold yesterday either. I'll hold on to it.
[esmat.4.1] ESMAT: I count my windows from this side. All dark tonight but one. I don't complain, son. I only count.
```

One old line is better changed, since the prologue has them meet already:

```text
[hamada.1.1] HAMADA: Still on your feet, basha? Tea, coffee, or the coffee I only make for people who look as tired as you?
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
- **"the bread man"**, **"the boy with the tray"**: too distant for neighbours who know each other's names?
- **Hamada** saying *basha* to a stranger and *the Ustaz* of Kamal; **Kamal** calling it *my ahwa*.
- **Throwing coins** at a wedding: is that still done, or is it salt, or banknotes?
- **"thank heaven"**, **"God, I can actually yawn"**, **"Bless my soul"**: mild enough?
- **Microbus**, **koshary**, **qanun**: spellings.

## 8. Script Doctor Notes

- **The best thing here is a chair.** Refused in the prologue, scraped in the opera, offered in Alexandria, paid off by a boat. Do not explain it anywhere.
- **Flat: the wakings after `left`.** They all do the same work (he steps out, they say yes, back in). Each has one joke to live on. Somebody who leaves the same dream five times will hear it five times. Two variants for the hard levels, 7 to 9, would help more than any other new line.
- **Flat: `again`.** Two lines each, functional. Fine at that length, not worth more.
- **Missing conflict: act 1.** Sayed is the only one of the three who resists. Kamal's and Mariam's talks are canon and gentle, and somebody who plays those two first gets a soft first half hour. The trains and the pharmacy have to carry it.
- **Pacing: act 2 is the heaviest.** Umm Karim's wall and Idris's spring are both long confessions in a row. Salma between them is the relief. If the notebook suggests an order, put her in the middle.
- **Pacing: before level 9 there is a lot of talk:** the act 4 scene (11 lines), then Sitt Esmat's opening, her three questions, permission, offer. That is about five minutes without a fight, at the point of highest expectation. It is meant to be, but it is the first place to cut: `act4.5` and `shuttered.opening.4` can go without loss.
- **Risk: sweetness.** Ten people on a flight of steps can turn to syrup. The jokes in the ending are there to stop that; if any line is to be cut, do not cut Idris or Mariam.
- **Risk: the metaphors match too neatly.** Every boss is its owner's secret. Nobody says so except the banisher, once per waking. Keep it at once.
- **Umm Karim's neighbour stays unresolved.** We hear that she left, not how she is. A phone call at a decent hour is all that is promised, on purpose.
- **A cheat in the time.** Several `healed` talks tell of things that need an hour (Sayed's wife, Idris's crossing, Hamada's owner) and can be heard a minute after the waking. The night is long by courtesy.
- **The banisher's age-old question** (why does he do it?) is asked by Samira and not answered. Door left open.
