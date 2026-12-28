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
| Act 3 opens | Idris: whose lamp is that, and who’s at home? | “Mine.” Then he admits why he leaves it lit |
| In act 3 | Hamada: you stand like I stood. Samira: why do you do it? | Nothing. He has run out |
| Act 4 opens | Mariam and Kamal, then Sitt Esmat and her sheets | He claims working in dreams counts as sleep |
| Level 9 | Sitt Esmat has arranged for someone to answer the door | “Would you stay?” |

## 2. How a night plays

Opening; three questions in any order; the player presses "May I look?"; permission and the keepsake; the offer of two memories, each of them an upgrade; he falls asleep on his feet; the level; a waking. **Won** and **left** are the two wakings. After **left** the offer comes again at once. Later visits play `again` or, after a win, `healed`.

- **What a line may know.** The nights of an act come in any order, so no line leans on another night of its own act. Acts 1 (Sayed, Kamal, Mariam), 2 (Umm Karim, Salma, Idris), 3 (Hamada, Samira) and 4 (Sitt Esmat) come in this order.
- **Nor does it lean on an answer.** One of the three is enough for "May I look?", so permission and the wakings must be clear to somebody who heard only one, whichever it was. Only the last night waits for all three: they are its story.
- **`left` never says that the fear caught him.** He stepped out. Nothing is lost. It is told after a fall in front of the boss as well, so it must not say that he never got that far.
- **Permission comes nine different ways:** Sayed haggles for ten minutes; Kamal worries about the man taking his place; Mariam offers a stool; Umm Karim bargains for an answer; Salma sets terms; Idris holds the other end of the rope; Hamada takes back an automatic yes; Samira changes her mind in her own time; the last yes is the banisher’s.
- **Different from SCRIPT.md:** the townspeople need him now; patients know of each other between acts; `fear`, `dark` and `tie` are gone; the old ending opens act 4; and he lies down, once.
- **He is never named.** Nobody says "Banisher" aloud.

## 3. The people

| | Voice | Wants from the talk | Underneath |
|---|---|---|---|
| **The banisher** | Short, dry, answers with a detail he has noticed | To be on call | He slept through a frightened boy’s knocking and has never trusted anyone else to listen |
| **Sayed**, 35 | Fast, jokes in passing, counts everything | To finish both rounds | Prices keep rising. Every loaf that moves the train is one his children cannot eat |
| **Kamal**, 64 | Courteous, theatrical, marks everything like a school paper | To keep a seat for a pupil | Since retirement, he fears disappearing from public life, then from his children’s lives |
| **Mariam**, 29 | Quick, tired, exact | To hear an ordinary call | Her dispensing error put a man in hospital. She keeps hearing his daughter on the phone |
| **Umm Karim**, 56 | Orders, questions, food | To speak through a neighbour | She taught her son to ignore the crying she heard next door |
| **Salma**, 19 | Ironic, precise, a step ahead of you | To choose when to tell her mother | Her mother still works extra shifts for a degree Salma quit in April |
| **Rayyis Idris**, 66 | Slow and beautiful, so that you forget the question | To find out if he can hold on | A boy saved the crossing. He hears the drowning that might have happened |
| **Hamada**, 20 | Never ends a sentence that is about him | To leave without abandoning his family | He took his father’s tables at fourteen. He fears losing his place in the family without the apron |
| **Samira**, 47 | A whisper. Six words where others use twenty | To be heard on her own terms | The band replaced her with a recording while she was still onstage |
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
[prologue.7] HAMADA: Then you've got work! The Ustaz sits up till dawn, the pharmacy never shuts, and Sayed walked into my awning fast asleep.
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
[train.opening.1] SAYED: Mind your head! Forty loaves coming through. If you want a word, walk with me.
[train.opening.2] BANISHER: You've skinned both knees, Sayed.
[train.opening.3] SAYED: I tripped on a kerb. That's what I told my wife.
[train.opening.4] BANISHER: Hamada saw you walk into his awning. Were you asleep on your feet?
[train.opening.5] SAYED: Yes. Since the rent went up, I barely sleep. Beans cost twice what they did. My pay hasn't changed.
[train.opening.6] SAYED: One bread round used to feed my kids. Now I do two. Last night my little girl licked the pot clean.
```

**"What do you dream on your rounds?"** · `train.dream`

*Painting dream_train. On the second line, the trunks: heavy thuds, slowed down.*

```text
[train.dream.1] SAYED: I'm on a train with forty loaves. My kids are in the last carriage. There's a hungry old oven up front.
[train.dream.2] SAYED: I throw a loaf in the oven to get us home. The fare goes up. Two loaves. Four. We pick up speed. Trunks crash down.
[train.dream.3] BANISHER: And if you stop throwing?
[train.dream.4] SAYED: The fire dies and the train stops. My little girl calls, 'Baba, what's for supper?' All I've got left is ash.
```

**"Did you really trip on a kerb?"** · `train.kerb`

*The number of loaves comes to him before the danger does.*

```text
[train.kerb.1] SAYED: No. That was another time I fell asleep. I came to on my knees in the road, a hand's width from a microbus.
[train.kerb.2] SAYED: First thing I did was count the loaves. Would you believe that?
[train.kerb.3] BANISHER: You'd have to pay for any you lost?
[train.kerb.4] SAYED: Every one. I got to forty before I thought to check if I could stand.
```

**"When did you take the second round?"** · `train.rounds`

*Said over his shoulder, to the baker's door.*

```text
[train.rounds.1] SAYED: When I had to put the eggs back at the grocer's. My son said, 'It's all right, Baba. I don't like them anymore.'
[train.rounds.2] BANISHER: How much sleep do you get between rounds?
[train.rounds.3] SAYED: An hour, if I'm lucky. I spend most of it working out how to split two eggs three ways.
```

**PERMISSION** · `train.consent`

*He bargains for ten minutes. The heel is his daughter’s.*

```text
[train.consent.1] SAYED: No, I can't stop here. If the bread's cold when I deliver it, the baker docks my pay.
[train.consent.2] BANISHER: How long can you spare?
[train.consent.3] SAYED: Ten minutes. Any longer and you're buying forty loaves.
[train.consent.4] SAYED: Hold this heel for me. My little girl likes the crust. In my dream I burn her supper to keep a train moving.
[train.consent.5] BANISHER: Keep watch for me. Can I go in and stop the train?
[train.consent.6] SAYED: Yes. Nine minutes now. Go!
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
[train.won.1] SAYED: So quiet. I've had wheels going round in my head for months. I thought it was the street.
[train.won.2] BANISHER: I let the fire go out before the last loaf went in. The train stopped.
[train.won.3] SAYED: Can I have that heel back? I keep thinking I've burnt it.
[train.won.4] SAYED: Still warm. I'll take it home and tell my wife the truth. I fell asleep crossing the road. There was no kerb.
[train.won.5] SAYED: See that girl studying by the river? I passed her twice tonight. She hasn't turned a page.
```

**WAKING, LEFT** · `train.left`

*The offer follows at once.*

```text
[train.left.1] SAYED: You're back! I didn't move, not one step. I want that written down somewhere.
[train.left.2] BANISHER: I got off early. The train is still running, and I'd like to catch it again.
[train.left.3] SAYED: Take another ten minutes. I'll tell the baker you held me up. Big fellow, blue coat. Very threatening.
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
[train.healed.1] SAYED: I rang my wife. She'd already packed me a supper. I'd been skipping mine so the kids could have more.
[train.healed.2] SAYED: She said, 'How do you expect to carry forty loaves on an empty stomach?' Fair question.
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
[street.opening.1] NARRATOR: An old man at the ahwa sets out the pieces for backgammon. He straightens the chair opposite him.
[street.opening.2] KAMAL: Welcome, my boy. Would you mind leaving that chair free? I'm expecting a former pupil.
[street.opening.3] BANISHER: How long have you been waiting for him, Ustaz?
[street.opening.4] KAMAL: He promised me a game on my sixty-fourth birthday. That was a week ago. One must allow for traffic.
[street.opening.5] BANISHER: Is that why you're still here at this hour?
[street.opening.6] KAMAL: It's the dreams. They started when I visited my old school. Thirty-six years I taught there. The porter asked if I was lost.
```

**"What happens when you try to sleep?"** · `street.dream`

*Staged in the town line by line: classroom, register, the empty signature box. Do not change these three lines.*

```text
[street.dream.1] KAMAL: I'm back in my old classroom. Forty empty seats. I can hear the boys whispering, just as they did before I came in.
[street.dream.2] KAMAL: I open the register and call the roll. Nobody answers. Then one boy whispers, 'Who is that old man?'
[street.dream.3] KAMAL: The names vanish under my finger. I get to the bottom to sign, and for the life of me I can't remember my own.
```

**"Have you told your family about the dreams?"** · `street.family`

*He makes the missed call sound like a small inconvenience.*

```text
[street.family.1] KAMAL: I haven't told my children. Tariq's in Munich, Nadia's in Toronto. They used to ring me together on Fridays at eight.
[street.family.2] KAMAL: This Friday I put the phone beside my plate. At ten I took it to the bathroom with me.
[street.family.3] BANISHER: Did they ring?
[street.family.4] KAMAL: A photograph in the morning. My grandson had lost a tooth. I used to get a call the minute one came loose.
```

**"Who remembers you here?"** · `street.help`

*Two people who have not forgotten him.*

```text
[street.help.1] KAMAL: Hamada. Two and a half sugars, stirred twice. He remembers the half.
[street.help.2] KAMAL: And Mahmoud, class of ninety-eight. He stopped me here last week. Recited every bend of the Nile down to Aswan.
[street.help.3] KAMAL: He even remembered my birthday. Promised me a game. That's why that empty chair bothers me so much.
[street.help.4] BANISHER: He remembered the river. He knew who taught him, too.
```

**PERMISSION** · `street.consent`

*Too polite to refuse. Tea on the second line.*

```text
[street.consent.1] KAMAL: A missed birthday I can forgive. It's growing old that scares me. First the town forgets you, then your pupils. Then your children.
[street.consent.2] KAMAL: Take my tea glass. Every night I stand before forty empty seats and watch the names vanish from my school register.  {SOUND tea}
[street.consent.3] BANISHER: You'll be awake, Ustaz. I'll take the register for you tonight.
[street.consent.4] KAMAL: Tell me honestly, son. Walking through other people's shadows, doesn't it tire you? You have weary eyes under that hat.
[street.consent.5] BANISHER: Better my eyes than yours, Ustaz. I know how to shake it off before morning.
[street.consent.6] KAMAL: Stubborn as a headmaster! Go on, then, before I remember my manners and refuse you.
```

**THE OFFER** · `street.offer`

*Heard before every dream. Then: "Enter with Mahmoud's map of the river" (telescope) or "Enter with the Friday telephone call" (embrace).*

```text
[street.offer.1] BANISHER: Lend me one good memory, Ustaz. I want to hold it from the moment I step inside.
[street.offer.2] KAMAL: Mahmoud, my pupil, reciting the bends of the Nile. Or a Friday when both my children rang at once. Which shall it be?
```

**WAKING, WON** · `street.won`

*The silence goes. He passes the player on to Hamada, whom nobody asks. On the last line the empty chair goes to the next table.*

```text
[street.won.1] KAMAL: Good heavens. Did you hear that racket? I used to spend half my day trying to get those boys to be quiet.
[street.won.2] BANISHER: I found your name at the bottom of the register. When I read it out, forty boys stood up to greet you.
[street.won.3] KAMAL: I think I'll ring my children tomorrow. I'm rather tired of waiting for the telephone to remember me.
[street.won.4] KAMAL: And there's Hamada, who knows how every one of us takes his tea. Has anyone ever asked what he wants?
[street.won.5] NARRATOR: Somebody at the next table asks for the spare chair. Kamal smiles and waves them over.  {SOUND company}
```

**WAKING, LEFT** · `street.left`

*The offer follows at once.*

```text
[street.left.1] KAMAL: Welcome back, my friend. I listened for my schoolyard the whole time, and heard only the street.
[street.left.2] BANISHER: I stepped outside for a minute. The names in your register are still fading. I'd like to go back.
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
[street.healed.1] KAMAL: I've sent my absent pupil a summons. 'Report to the backgammon board tomorrow at seven. Bring a note from your mother.'
[street.healed.2] KAMAL: And if he can't come, the seat's yours. I'll even let you play standing up.
```

#### 3. The Endless Pharmacy · Mariam

```text
[name] Mariam Adel
[role] Night-shift pharmacist, 29
[place] The all-night pharmacy
[keepsake] the night keys
[rumour] She checks every label three times. Twice tonight she's picked up the phone before it rang.
```

**INT./EXT. PHARMACY DOORWAY - NIGHT** · `pharmacy.opening`

*White tubes hum over the counter.*

```text
[pharmacy.opening.1] NARRATOR: In the pharmacy doorway, Mariam keeps lifting the phone to her ear. Nobody's calling.
[pharmacy.opening.2] MARIAM: You heard that ring, didn't you?
[pharmacy.opening.3] BANISHER: No. I'm here because your sister wrote to me. She says you're afraid to sleep.
[pharmacy.opening.4] MARIAM: Last October I gave a patient twice the dose his doctor prescribed. It made him so ill he spent three nights in hospital.
[pharmacy.opening.5] MARIAM: He's home now. But every time I shut my eyes I hear his daughter ringing the shop again.
```

**"What happens when you sleep?"** · `pharmacy.dream`

*Staged in the town line by line: counter, box, label, reaching. Do not change these four lines.*

```text
[pharmacy.dream.1] MARIAM: There's a queue of people without faces at my counter. I know him by his hands. He has a burn on one thumb.
[pharmacy.dream.2] MARIAM: I check his medicine three times. It's right. The second I let go, the label starts to change.
[pharmacy.dream.3] BANISHER: Changes to what?
[pharmacy.dream.4] MARIAM: The dose keeps doubling. I reach for the box and he's gone. The phone rings. His daughter says, 'What did you give him?'
```

**"What happened to your patient?"** · `pharmacy.start`

*She gives the sequence exactly, as she did in the report.*

```text
[pharmacy.start.1] MARIAM: He came in at the end of my second shift. I picked up the stronger box. He even asked me if the tablets had changed.
[pharmacy.start.2] MARIAM: I told him they were fine. He took one at breakfast and collapsed. His daughter called from the hospital.
[pharmacy.start.3] BANISHER: Did you speak to him afterwards?
[pharmacy.start.4] MARIAM: Yes. I told him what I'd done. I filed the report, too. He sends his daughter across town for his medicine now.
```

**"What helps on a long shift?"** · `pharmacy.help`

*Two good memories, before either is chosen.*

```text
[pharmacy.help.1] MARIAM: My sister sends voice notes about her awful cat. Sometimes I play them just to hear a different voice on the phone.
[pharmacy.help.2] MARIAM: And there's a boy who came in with a fever. He came back in April to show me how tall he'd grown. Made those paper stars.
[pharmacy.help.3] BANISHER: Keep him in mind, Doctora. Good memories do heavy work where I'm going.
```

**PERMISSION** · `pharmacy.consent`

*Keys on the first line.*

```text
[pharmacy.consent.1] MARIAM: Yes. Take the keys. In my dream that patient's always first in the queue. I never get his medicine back in time.  {SOUND keys}
[pharmacy.consent.2] BANISHER: Stay awake and keep watch, Doctora. I'll sleep right here on my feet.
[pharmacy.consent.3] MARIAM: You're going to sleep standing up? There's a perfectly good stool behind the counter.
[pharmacy.consent.4] BANISHER: I need to wake up quickly.
[pharmacy.consent.5] MARIAM: So do I. That's why I never sit on it.
```

**THE OFFER** · `pharmacy.offer`

*Heard before every dream. Then: "Enter with the little boy's paper stars" (nightlight) or "Enter with her sister's voice note" (sight).*

```text
[pharmacy.offer.1] BANISHER: Lend me one good memory, Doctora. It will be with me from the first minute inside.
[pharmacy.offer.2] MARIAM: Take the paper stars a boy cut for my window, or my sister's voice note. Five minutes of her and the shop goes quiet. Choose.
```

**WAKING, WON** · `pharmacy.won`

*An ordinary phone call. She lets herself sit down.*

```text
[pharmacy.won.1] MARIAM: The phone rang just now. A woman wanted to know if we still have baby milk.
[pharmacy.won.2] BANISHER: You answered it.
[pharmacy.won.3] MARIAM: I did. I nearly cried when she asked the price.
[pharmacy.won.4] BANISHER: How much longer are you on duty?
[pharmacy.won.5] MARIAM: I'm nearly done. They asked me to cover the next shift too. For once I said no.
[pharmacy.won.6] NARRATOR: She pulls the stool out from behind the counter and, for the first time tonight, sits down.  {SOUND sits}
```

**WAKING, LEFT** · `pharmacy.left`

*The offer follows at once.*

```text
[pharmacy.left.1] MARIAM: You're back. I held your sleeve the whole time, in case you tipped over.
[pharmacy.left.2] BANISHER: I stepped out for air. The queue is still in there, Doctora, and they're holding my place.
[pharmacy.left.3] MARIAM: I'll watch you while you go back in. If you start to tip again, I'm getting that stool.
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
[pharmacy.healed.1] MARIAM: For three mornings I rang the ward to ask how he was. On the fourth I got halfway through dialling before I remembered.
[pharmacy.healed.2] MARIAM: He'd gone home. Next time a patient asks if their tablets have changed, we'll sit down and check together.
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
[rooftops.opening.1] UMM_KARIM: If I tell you something about a neighbour, will it stay between us?
[rooftops.opening.2] BANISHER: Of course. What's keeping her awake?
[rooftops.opening.3] UMM_KARIM: The crying next door. Her youngest boy heard it too. He was nine. She told him it was the pipes.
[rooftops.opening.4] BANISHER: Who was crying?
[rooftops.opening.5] UMM_KARIM: A young woman in the next flat. Six years my neighbour listened to her cry. Never once did she knock.
```

**"What does this neighbour dream?"** · `rooftops.dream`

*Painting dream_rooftops. On the second line, a shutter, slow.*

```text
[rooftops.dream.1] UMM_KARIM: She's taking in washing on the roof. The roofs are drifting apart. She's got the young woman's clothes in her arms.
[rooftops.dream.2] UMM_KARIM: The shutters bang. That same crying behind every one. When she turns to look, it stops.
[rooftops.dream.3] BANISHER: Where does it go?
[rooftops.dream.4] UMM_KARIM: Into the water tank. It's full to the lid. Then her little boy knocks from inside. 'Mama? Tell me it's the pipes.'
```

**"What was the young woman like?"** · `rooftops.wall`

*The slowest answer in act two.*

```text
[rooftops.wall.1] UMM_KARIM: Lovely hair. She'd borrow an egg and bring back two. Always two.
[rooftops.wall.2] UMM_KARIM: One night she asked my neighbour, 'Can you still hear me with the radio up that loud?'
[rooftops.wall.3] BANISHER: What did your neighbour say?
[rooftops.wall.4] UMM_KARIM: That the reception was bad. Next morning a van came. By noon there was just a clean square where the carpet had been.
```

**"What do your neighbour's boys say?"** · `rooftops.boys`

*She laughs first. The last line takes the laugh back.*

```text
[rooftops.boys.1] UMM_KARIM: The older three say, 'Mama, how could you know what went on in that flat?'
[rooftops.boys.2] BANISHER: And the youngest?
[rooftops.boys.3] UMM_KARIM: Yesterday he turned the radio up when a woman started crying on television. Where do you think he learnt that?
```

**PERMISSION** · `rooftops.consent`

*He asks who lied to the boy. She stops speaking about a neighbour.*

```text
[rooftops.consent.1] UMM_KARIM: A bargain, son. I'll answer one last question if you'll answer one of mine.
[rooftops.consent.2] BANISHER: Fair enough. What's your question?
[rooftops.consent.3] UMM_KARIM: I'll save it for when you get back. Now, hold out your hand.
[rooftops.consent.4] UMM_KARIM: Take this lemon. I walk all night to avoid that dream. The roof drifts away and my boy knocks from inside the water tank.
[rooftops.consent.5] BANISHER: Umm Karim. Who told that little boy it was the pipes?
[rooftops.consent.6] UMM_KARIM: I did. I turned up the radio and let her cry. Yes, son. Go into my dream.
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
[rooftops.won.1] UMM_KARIM: Listen. The tap's dripping in the bakery. I can hear each drop.
[rooftops.won.2] BANISHER: I opened the tank on the roof. There was only water inside. The knocking's stopped.
[rooftops.won.3] UMM_KARIM: That young woman moved out two years ago. I still have her mother's number. What if the girl doesn't want to speak to me?
[rooftops.won.4] BANISHER: Leave your number with her mother. Let her decide.
[rooftops.won.5] UMM_KARIM: I can do that. Now, my question. When did you last lie down?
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
[rooftops.again.2] BANISHER: I still have your lemon. Shall I go up?
```

**HEALED** · `rooftops.healed`

*Every visit after it.*

```text
[rooftops.healed.1] UMM_KARIM: I've written down what I'll ask my old neighbour's mother. 'Would you give your daughter my number?' I can manage that.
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

*Page two. Her joke runs out when she mentions her mother’s extra shifts.*

```text
[stairwell.opening.1] SALMA: Exam at nine. Four hundred pages. I'm on page two. You can do the maths.
[stairwell.opening.2] BANISHER: You've drawn a bridge all the way across the margin.
[stairwell.opening.3] SALMA: It's a very good bridge. Mum took extra shifts to pay my fees. She's got a photo of my first one at work.
[stairwell.opening.4] BANISHER: Why are you studying out here?
[stairwell.opening.5] SALMA: Because at home she keeps saying, 'Our first engineer.' I failed two papers in March. I haven't told her.
```

**"What do you hear when you close your eyes?"** · `stairwell.dream`

*Painting dream_stairwell. On the second line, a knock, slowed down.*

```text
[stairwell.dream.1] SALMA: Clocks. A whole tower of them. One minute to midnight. That's when Mum gets home from her second shift.
[stairwell.dream.2] SALMA: Five people wait by the bell below. I run down the stairs. With every stroke I hear my own voice. 'I passed, Mum.'
[stairwell.dream.3] BANISHER: And what happens at twelve?
[stairwell.dream.4] SALMA: They turn to stare. No faces. I know Mum by her scarf. She asks me how many more shifts she needs to work.
```

**"When did you last sit an exam?"** · `stairwell.hall`

*Flat, as if she were reading out a receipt.*

```text
[stairwell.hall.1] SALMA: March. I took a week off to catch up. Then another week to catch up on the first week.
[stairwell.hall.2] SALMA: In April I took my name off the exam list. It takes four minutes. Nobody even looked up.
[stairwell.hall.3] BANISHER: Do your classmates know?
[stairwell.hall.4] SALMA: No. I still send them my notes. They think I'm sitting the exam at nine. I even told them to get a good night's sleep.
```

**"Why do you draw bridges?"** · `stairwell.bridges`

*The only time she raises her voice.*

```text
[stairwell.bridges.1] SALMA: Because I'm good at bridges! That's the stupid part. I just can't build one with a clock on the wall.
[stairwell.bridges.2] BANISHER: Have you shown your mother this one?
[stairwell.bridges.3] SALMA: No. She'd ask what mark I got. I've run out of marks to make up.
```

**PERMISSION** · `stairwell.consent`

*She sets terms before she says yes. Paper unfolds.*

```text
[stairwell.consent.1] SALMA: I dropped out in April. Mum thinks I've got an exam at nine. You take the clock tower in my dream. I'll tell her. Deal?
[stairwell.consent.2] BANISHER: Deal. Which of us got the easy job?
[stairwell.consent.3] SALMA: You did. By a mile.
[stairwell.consent.4] SALMA: Here. Take the bridge I drew. Go on in.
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
[stairwell.won.1] SALMA: Hang on. I can hear my pulse. I'd forgotten how slow it is.
[stairwell.won.2] BANISHER: The bell in the tower struck twelve. Then the counting stopped.
[stairwell.won.3] SALMA: I'll tell Mum over breakfast. 'Mum, I dropped out.' Four words. I can get through four words before the eggs are done.
[stairwell.won.4] BANISHER: Would it help if I came along?
[stairwell.won.5] SALMA: In that tie? She'd spend all morning trying to find you a nicer one.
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
[stairwell.healed.1] SALMA: I told my classmates I'd left the course. Then I left the group chat. For once, my phone's quiet.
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
[bridge.opening.3] IDRIS: You've caught me. Last spring I froze at the tiller. A boy had to steer my boat to keep his family safe.
[bridge.opening.4] BANISHER: Have you taken her out since?
[bridge.opening.5] IDRIS: No. Every night I hear that boy calling from the water. And I know perfectly well he walked ashore.
```

**"What does the river do at night?"** · `bridge.dream`

*Painting dream_bridge. On the second line, one drop, very low.*

```text
[bridge.dream.1] IDRIS: The river rises to the deck of an iron bridge. Behind me the lamps go out, one by one. Something swims alongside.
[bridge.dream.2] IDRIS: It lifts its head above the rail. Water runs off its horns. In that boy's voice it says, 'Rayyis, take the tiller.'
[bridge.dream.3] BANISHER: Do you look at it?
[bridge.dream.4] IDRIS: No. I look at my shoes. His voice gets thick, like he's swallowing water. He keeps asking me to take the tiller.
```

**"What happened in the spring?"** · `bridge.spring`

*He tells it beautifully, until "they clapped".*

```text
[bridge.spring.1] IDRIS: A gust caught the sail. I saw the boom swing towards his little sister. I knew exactly what to do. My hands wouldn't move.
[bridge.spring.2] IDRIS: Her brother took the tiller. Eleven, maybe twelve. He brought her round just in time.
[bridge.spring.3] BANISHER: Was anybody hurt?
[bridge.spring.4] IDRIS: No. The parents clapped. They thought I'd given their boy a lesson. I let them thank me for it.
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
[bridge.consent.1] IDRIS: In my dream a thing in the river calls to me in that boy's voice. You'd walk out on the bridge above it?
[bridge.consent.2] BANISHER: I'd look it in the eye. It's easier for me. I never met the boy.
[bridge.consent.3] IDRIS: I'd like to help. I used to trust these hands with a boat full of people. Now I wonder if I can hold a rope.
[bridge.consent.4] IDRIS: Yes, go in. Take this end of the rope. I'll hold the other. If it pulls, I'll pull back.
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
[bridge.won.2] BANISHER: I heard the boy's voice too. It was coming from the thing in the river. It stopped when I looked it in the eye.
[bridge.won.3] IDRIS: Funny. I'd forgotten what he said when he stepped ashore. 'Can I steer again tomorrow?'
[bridge.won.4] IDRIS: There's wind enough for a short crossing. I'll take another captain with me.
[bridge.won.5] IDRIS: Watch Hamada when a boat leaves. He follows it with his eyes all the way across. I wonder where he'd go.
```

**WAKING, LEFT** · `bridge.left`

*The offer follows at once.*

```text
[bridge.left.1] IDRIS: The rope went slack, so I reeled it in. Here you are. Good.
[bridge.left.2] BANISHER: I came out for air. That thing in the river is still calling for you. May I go back?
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
[act3.6] BANISHER: Nobody. If a window is dark, people think you're asleep. I want them to know they can still knock.
[act3.7] IDRIS: And when they knock on that door across the river, my friend, how will you hear them from here?
[act3.8] BANISHER: I won't. But two people on this bank still need me tonight.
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

*Five glasses for the tables, one left on the tray. Two voices call from out of sight.*

```text
[midnight.opening.1] NARRATOR: Hamada sets down five glasses of tea. He keeps the sixth on his tray. Two customers call his name at once.
[midnight.opening.2] HAMADA: Coming! Sorry, basha. First time I ever shouted that, I was serving tea at my father's funeral.
[midnight.opening.3] BANISHER: How old were you?
[midnight.opening.4] HAMADA: Fourteen. Next morning I put on his apron and took his tables. We needed the money.
[midnight.opening.5] BANISHER: And now?
[midnight.opening.6] HAMADA: I'm twenty. I want to leave. But every time I untie his apron I feel his hands behind me, tying it back on.
```

**"What do you dream about?"** · `midnight.dream`

*Painting dream_midnight. On the second line, a tick, slowed down.*

```text
[midnight.dream.1] HAMADA: I'm a toy on a table. There's a clock as big as the moon above me. It ticks like the one Dad used to wind.
[midnight.dream.2] HAMADA: The toys call for tea. I run for the door. Strings pull tight round my knees and walk me back to the table.
[midnight.dream.3] BANISHER: Who's pulling the strings?
[midnight.dream.4] HAMADA: Nobody, basha. I follow them all the way up. Then I hear Dad saying 'Coming!' out of my mouth.
```

**"Where would you go?"** · `midnight.leave`

*He sings the first line. By the last he is the waiter again.*

```text
[midnight.leave.1] HAMADA: Alexandria! My cousin found me a kitchen job there two summers ago. The offer's still good. I could send money home.
[midnight.leave.2] BANISHER: What's kept you here?
[midnight.leave.3] HAMADA: Mum said I looked just like Dad in his apron. First time I'd seen her smile since we buried him.
```

**"Who's the sixth glass for?"** · `midnight.glass`

*Quiet. This is the one that is his.*

```text
[midnight.glass.1] HAMADA: It's for Dad. Six years he's been gone and I still pour him one. I take it upstairs after my shift.
[midnight.glass.2] HAMADA: I sit on the bed with his tea until it goes cold. Takes about as long as he used to take counting his tips.
[midnight.glass.3] BANISHER: Do you drink it?
[midnight.glass.4] HAMADA: Every night. Stone cold, two sugars. I don't even take sugar.
```

**PERMISSION** · `midnight.consent`

*The yes goes back like a cold tea. Then somebody calls and he does not go: hold that line. Glasses settle on the tray.*

```text
[midnight.consent.1] HAMADA: Yes! Of course, yes, whatever you need, basha.
[midnight.consent.2] BANISHER: No. That's the yes you give everyone. I need one you could have refused.
[midnight.consent.3] HAMADA: I... You can do that? You can hand a yes back?
[midnight.consent.4] NARRATOR: Somebody at the back calls Hamada. He hears it. He stays where he is.
[midnight.consent.5] HAMADA: Yes. Go in. In my dream I'm a puppet. I try to leave and the strings drag me back. Take this ticket, basha.
[midnight.consent.6] BANISHER: Alexandria. Two years old and never clipped. How far did you get?
[midnight.consent.7] HAMADA: The platform. Somebody called for tea and I turned round.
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
[midnight.won.1] HAMADA: Somebody just called me. I heard him. I'm still here.
[midnight.won.2] BANISHER: I cut the puppet loose. It took a few more steps, then it stopped.
[midnight.won.3] HAMADA: I'm taking a kitchen job in Alexandria. My cousin found it for me. I'll still send money home.
[midnight.won.4] HAMADA: First train at seven. I'll buy a new ticket. The old one can stay in Dad's apron.
[midnight.won.5] HAMADA: Can I say one more, now that I've started? You stand the way I stood, basha. Like you're waiting for someone to call your name.
```

**WAKING, LEFT** · `midnight.left`

*The offer follows at once.*

```text
[midnight.left.1] HAMADA: You're back! Table four got up and fetched their own tea. I wish you'd seen it.
[midnight.left.2] BANISHER: I needed a minute. The puppet's still dancing in there.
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
[midnight.healed.2] HAMADA: I'll take Mum a glass of tea before I go. She can tell me about Dad. I miss hearing about him.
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
[opera.opening.3] SAMIRA: Everyone brings me honey. They think I lost my voice at a wedding last winter.
[opera.opening.4] BANISHER: What happened?
[opera.opening.5] SAMIRA: I stopped singing halfway through a verse. My voice carried on. The band had a recording running the whole time.
[opera.opening.6] NARRATOR: She says it so softly that he has to lean closer.
```

**"What happens in your dream?"** · `opera.dream`

*Painting dream_opera. On the second line, one chair, far away.*

```text
[opera.dream.1] SAMIRA: My red gown stands onstage. It's singing the line I never finished.
[opera.dream.2] SAMIRA: I'm in the last row. The whole audience leans in. I try to call out and the high note gets louder.
[opera.dream.3] BANISHER: Who's inside it?
[opera.dream.4] SAMIRA: Nobody. When it needs air it takes mine. I wake up with just enough to whisper.
```

**"What made you stop mid-song?"** · `opera.song`

*She remembers putting the microphone down. The audience heard no break in the song.*

```text
[opera.song.1] SAMIRA: I had to cough. I put the microphone down and heard myself finish the verse. Six hundred guests. Nobody noticed.
[opera.song.2] BANISHER: Did you know they were playing a recording?
[opera.song.3] SAMIRA: No. Afterwards they said it was insurance. In case I let them down.
```

**"Did anyone ask why you stopped singing?"** · `opera.why`

*She waits before the last line.*

```text
[opera.why.1] SAMIRA: No. They asked how long I'd be off. The bandleader wanted to know if he could still use my name.
[opera.why.2] SAMIRA: Nobody asked why I walked out of that wedding.
[opera.why.3] BANISHER: Why did you walk out?
[opera.why.4] SAMIRA: For twenty-five years I thought they came to hear me. Then I stood in the car park listening to my own encore.
```

**PERMISSION** · `opera.consent`

*"No." And he takes it. One whole song on the radio. Then yes. A loose string sounds once.*

```text
[opera.consent.1] SAMIRA: No.
[opera.consent.2] BANISHER: All right.
[opera.consent.3] NARRATOR: He doesn't argue, and he doesn't leave. On the ahwa's radio, one whole song plays.
[opera.consent.4] SAMIRA: You didn't ask me again.
[opera.consent.5] BANISHER: You had answered.
[opera.consent.6] SAMIRA: I've changed my mind. Yes. Go in. Every night my empty gown sings onstage, and every breath it takes comes out of me.
[opera.consent.7] SAMIRA: Take this qanun string. It broke that night. On the recording, you could still hear it being played.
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
[opera.won.1] SAMIRA: Listen to me breathe.
[opera.won.2] BANISHER: Your gown was singing on that stage. I stayed until it ran out of breath.
[opera.won.3] SAMIRA: I'd forgotten what it felt like to take a breath and not have to sing.
[opera.won.4] BANISHER: We've got time.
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
[act4.4] MARIAM: I've handed over the keys for the night. I've got time to wait for an honest answer. Where do you sleep?  {SHOT 3}
[act4.5] BANISHER: I close my eyes in other people's dreams, Doctora. It comes to the same thing.  {SHOT 4}
[act4.6] KAMAL: You told me you shake it off before morning. Look at me, son. When did you last wake up rested?  {SHOT 5}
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

*She gives him time to speak. The player chooses which admission comes first.*

```text
[shuttered.opening.1] ESMAT: Before you ask, the rent's paid. It's the bed I want to talk about.
[shuttered.opening.2] BANISHER: It's a good bed, Sitt Esmat.
[shuttered.opening.3] ESMAT: How would you know?
[shuttered.opening.4] BANISHER: There's always somebody who needs me awake.
[shuttered.opening.5] ESMAT: Not tonight. You saw to that. All eight of them can sleep now. I asked them myself, and every one asked when you would.
[shuttered.opening.6] ESMAT: They're on their way here. Until they arrive, son, let me do the listening. Where would you like to start?
```

**"There's a house I keep dreaming about."** · `shuttered.dream`

*Painting dream_shuttered. On the second line, a shutter, very slow. This time it is he who tells it.*

```text
[shuttered.dream.1] BANISHER: I bricked up the windows. Each nightmare I take from someone gets a room. Lately the locks turn from the inside.
[shuttered.dream.2] BANISHER: The shutters breathe in time with me. At the bottom of the house there's a bed nailed shut. A lamp burns underneath.
[shuttered.dream.3] ESMAT: Who's in the bed?
[shuttered.dream.4] BANISHER: I don't know. I can face anyone's nightmare but my own. Last night I heard my voice down there. 'Don't fall asleep.'
```

**"I told them I shake it off before morning."** · `shuttered.shake`

*He tells her about the boy at the door. She lets him finish.*

```text
[shuttered.shake.1] ESMAT: And do you?
[shuttered.shake.2] BANISHER: No. I keep the nightmares. Eight tonight. Just before I rented your room, I fell asleep in a chair. I woke to a knock.
[shuttered.shake.3] ESMAT: Who was at the door?
[shuttered.shake.4] BANISHER: A boy I'd promised to help. He'd knocked for hours. Before I could apologise he asked, 'Are you angry with me?'
```

**"I don't sit down."** · `shuttered.chairs`

*The shortest way to the truth. Do not hurry the last line.*

```text
[shuttered.chairs.1] ESMAT: I had noticed. I own eleven chairs.
[shuttered.chairs.2] BANISHER: If I sit, I'll sleep. Someone could be at my door begging for help and I wouldn't hear them.
[shuttered.chairs.3] ESMAT: And if you shut your eyes for a minute, you think of the person waiting outside?
[shuttered.chairs.4] BANISHER: That's why I don't sit down.
```

**PERMISSION** · `shuttered.consent`

*After all three answers, Esmat tells him who is minding the house. He asks her to stay. Eight neighbours arrive. In entry_esmat he lies in the boat under the blanket.*

```text
[shuttered.consent.1] ESMAT: My niece is minding the house tonight. She'll answer the door. What do you need from me, son?
[shuttered.consent.2] BANISHER: Would you stay? Until I wake up?
[shuttered.consent.3] ESMAT: There. Eleven months you've been under my roof. That's the first time you've asked me for anything. Yes, son.
[shuttered.consent.4] NARRATOR: Footsteps come down Nile Street. One pair, then another. Eight in all, and nobody mentions the hour.
[shuttered.consent.5] ESMAT: There are flour sacks in Idris's boat and a lamp on its mast. This blanket is yours. I've brought it over every night.
[shuttered.consent.6] ESMAT: Now do it the way you do for them. Whose dream is this, and does he say yes?
[shuttered.consent.7] BANISHER: Mine. And yes.
[shuttered.consent.8] NARRATOR: He takes off his hat. He looks at the boat for a long time. Then he lies down.
```

**THE OFFER** · `shuttered.offer`

*Heard before every dream. Then: "Enter with the lamp Idris hung" (lamplighter) or "Enter with the eight who came" (embrace).*

```text
[shuttered.offer.1] BANISHER: When I go into someone else's dream, I borrow a good memory. What do I take into my own?
[shuttered.offer.2] ESMAT: Then take one of your own. The lamp Idris hung, so there is one on each bank. Or the eight who came tonight. Choose.
```

**WAKING, WON** · `shuttered.won`

*Short and very quiet; it runs straight into the ending. The picture is `entry_esmat`: he lies in the boat, under the blanket.*

```text
[shuttered.won.1] NARRATOR: He opens his eyes. He is still lying down, and somebody has tucked the blanket around him.
[shuttered.won.2] BANISHER: There was a creature under the bed, keeping watch. I told it someone would answer the door. It put its little lamp down.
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
[ending.6] UMM_KARIM: I asked the baker for ten and he sent forty! Wrap a few for Sayed's children. Save one for the man in the boat.
[ending.7] IDRIS: No wind at all this morning. And this time it's true.
[ending.8] NARRATOR: Samira hums a song, very low, from beginning to end. Everyone hears it. Nobody claps.
[ending.9] KAMAL: Let me call the register, softly. Ten names this morning, and every one of them present.
[ending.10] ESMAT: Then somebody should see to that lamp. It's morning.
[ending.11] NARRATOR: Across the river, in the one lit window, the lamp burns down and goes out. Nobody asks whose it was.  {PICTURE scene_lamp_out}
```

## 5. In the street

These conversations can play before each neighbour’s act, or not at all. Each main conversation stands on its own.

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
- **“Baba”** from Sayed’s son when he tries to save his father embarrassment at the grocer’s: does it sound right?
- **Hamada** saying *basha* to a stranger and *the Ustaz* of Kamal; **Kamal** calling it *my ahwa*.
- **Throwing coins** at a wedding: is that still done, or is it salt, or banknotes?
- **Family speech:** would Salma say “Mum” in English, or keep “Mama” as Umm Karim’s boys do?
- **Microbus**, **koshary**, **qanun**: spellings.

## 8. Script Doctor Notes

- **The best thing here is a chair.** Refused in the prologue, scraped in the opera, offered in Alexandria, paid off by a boat. Do not explain it anywhere.
- **Clarity pass:** every scene now says plainly what the neighbour wants, what they are hiding, and what they ask of him. Keep that directness when editing; mystery comes from what is unsaid, not from tangled grammar.
- **Flat: the wakings after `left`.** They all do the same work (he steps out, they say yes, back in). Each has one joke to live on. Somebody who leaves the same dream five times will hear it five times. Two variants for the hard levels, 7 to 9, would help more than any other new line.
- **Flat: `again`.** Two lines each, functional. Fine at that length, not worth more.
- **Act one.** The train can stop with a loaf left, the register can hold a name and the phone can ring for milk. The price of food, the missed birthday and the hospital stay are real when they wake.
- **Pacing: act 2 is the heaviest.** Umm Karim's wall and Idris's spring are both long confessions in a row. Salma between them is the relief. If the notebook suggests an order, put her in the middle.
- **Pacing: before level 9 there is a lot of talk:** the act 4 scene (11 lines), then Sitt Esmat's opening, her three questions, permission, offer. It is meant to be, but it is the first place to cut: `act4.5` and `shuttered.opening.4` can go without loss.
- **Risk: sweetness.** Ten people on a flight of steps can turn to syrup. The jokes in the ending are there to stop that; if any line is to be cut, do not cut Idris or Mariam.
- **Umm Karim's neighbour stays unresolved.** We hear that she left, not how she is. A phone call at a decent hour is all that is promised, on purpose.
- **Time.** Idris’s crossing can be heard about on an immediate return visit. The night stretches around it.
- **The door.** Samira asks why he does this. Let the boy on the landing answer her later. At dawn, somebody else is listening.
