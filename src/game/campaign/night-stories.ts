import type { UpgradeId } from "../../arena/upgrades";
import type { LevelName } from "../../levels/world";
import type { CampaignScenes, NightStories, NightStory, PaintedLine, SceneLine } from "./night-story";
import { nightAt, NIGHTS, type NeighbourId } from "./nights";
import type { LineSound, Speaker, StoryLine } from "./story";

/**
 * What is said around the nine nights and between the acts. The script, with its staging, is docs/campaign/STORY.md:
 * change both together. A night may lean on what was heard in an earlier act, never on another night of its own.
 */

const says = (who: Speaker) => (text: string, sound?: LineSound): StoryLine => (sound ? { who, text, sound } : { who, text });
const banisher = says("banisher");
const narrator = says("narrator");
const sayed = says("sayed");
const kamal = says("kamal");
const mariam = says("mariam");
const ummKarim = says("umm_karim");
const salma = says("salma");
const idris = says("idris");
const hamada = says("hamada");
const samira = says("samira");
const esmat = says("esmat");

/** From this line on a painting fills the screen, or in a scene a shot by the river wall. */
const over = (picture: string, line: StoryLine): PaintedLine => ({ ...line, picture });
const river = (shot: number, line: StoryLine): SceneLine => ({ ...line, shot });
/** The camera turns to them, though it is not they who speak. */
const on = (shows: NeighbourId, line: StoryLine): PaintedLine => ({ ...line, shows });

type GiftIdOf<L extends LevelName> = Extract<(typeof NIGHTS)[number], { level: L }>["gifts"][number];

/** Pairs each level's canonical gift upgrades from `NIGHTS` with their memory phrasing. */
const withGifts = <L extends LevelName>(
  story: Omit<NightStory, "level" | "gifts"> & { level: L; memories: Record<GiftIdOf<L>, string> },
): NightStory => {
  const { memories, ...rest } = story;
  const [first, second] = nightAt(rest.level).gifts;
  const byId = memories as Record<UpgradeId, string>;
  return {
    ...rest,
    gifts: [
      { upgrade: first, memory: byId[first] },
      { upgrade: second, memory: byId[second] },
    ],
  };
};

// ---------- Act one ----------

const TRAIN: NightStory = withGifts({
  level: "train",
  who: "sayed",
  name: "Sayed",
  role: "Bread carrier, 35",
  place: "Between the bakery and the ahwa",
  keepsake: "the heel of a loaf",
  rumour: "He carries forty loaves on his head, twice a night, and nobody on the street has ever seen him stand still.",
  opening: [
    sayed("Walk with me, walk with me. If I stop, the bread goes cold and I fall over."),
    banisher("Which one first?"),
    sayed("That was a joke. You're supposed to laugh. Everybody laughs."),
    banisher("Your elbow is scraped and there's road dust on both your knees."),
    sayed("I tripped. On a kerb. I told my wife, a kerb. What are you, the kerb's cousin?"),
    banisher("People let me go into their bad dreams instead of them. I think you had yours on your feet."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What did you see, asleep on your feet?",
      answer: [
        sayed("A train. I'm carrying my trays down the middle of it, and at the far end there's an oven with its door open."),
        sayed("I throw in a loaf, and it goes faster. The trunks come down off the racks behind me. So I throw in another."),
        banisher("And if you stop throwing?"),
        sayed("I looked for the brake, my friend. There isn't one. Whoever built it didn't think anybody would ask."),
      ],
    },
    {
      id: "kerb",
      ask: "Where was this kerb?",
      answer: [
        sayed("There's no kerb. I was crossing the station road. Then a microbus was screaming at me, and I was in the middle with my eyes open."),
        sayed("Asleep for half a street, with forty loaves up. I didn't drop one, you know."),
        banisher("What did your wife say?"),
        sayed("She said, thank heaven you're so careful. What do you say to that? You say, pass the salt."),
      ],
    },
    {
      id: "rounds",
      ask: "How many rounds do you do?",
      answer: [
        sayed("Two. It used to be one. Then the rent, then school shoes. Feet grow at night, did you know that? Only at night."),
        banisher("You could tell the baker you're tired."),
        sayed("The baker has a nephew who isn't tired. He's nineteen. He runs."),
      ],
    },
  ],
  consent: [
    sayed("No. Thank you, but no. You shut your eyes, somebody has to stand here with you, and I have forty loaves going cold."),
    banisher("You'd be awake the whole time. All you'd have to do is stop walking."),
    sayed("Stop walking. You say it like it's nothing."),
    sayed("Ten minutes. If the bread's cold, you pay for all forty. And take the heel of this one, I always save it for last."),
    banisher("Ten minutes. And I pay for forty."),
    sayed("Thirty-nine. The baker counts forty, I eat one. So, yes. Go in, quick, before my feet remember."),
  ],
  offer: [
    banisher("Lend me one good memory, Sayed. Something warm for the journey. You'll have it back."),
    sayed("The two lamps my wife leaves lit, window and stairs. Or the flour sacks by my father's oven, where I slept as a boy. You choose."),
  ],
  memories: {
    lamplighter: "the two lamps she leaves",
    blanket: "the warm flour sacks",
  },
  waking: {
    won: [
      sayed("Is it quiet? I've had wheels in my ears for months. I thought that was the street."),
      banisher("The fire's out. Once nobody fed it, the train rolled to a stop by itself."),
      sayed("My legs are shaking. That's not bad, is it? They're asking me for something. They'd given up asking."),
      sayed("I'm going to tell her there wasn't a kerb. And then I'm going to lie down before she can answer."),
      sayed("Funny, what you see when you stand still. That student by the river has been on the same page all night."),
    ],
    left: [
      sayed("You're back! I didn't move. I want that written down somewhere. The whole time, not one step."),
      banisher("I got off early. The train's still running, and I'd like to catch it again."),
      sayed("My ten minutes aren't up. Go on, yes, go. I'm getting good at this."),
    ],
  },
  again: [
    sayed("I know, I know, I'm walking. Say the word and I stop. Ten minutes, like a lamp post, only better looking."),
    banisher("Then stop here, Sayed. I'll go in."),
  ],
  healed: [
    sayed("I told her about the kerb. She hit me with a slipper, and then she wouldn't let go of me or the slipper."),
    sayed("The second round goes to the baker's nephew now. I'm only finishing this one, and I'm walking it. Let him run."),
  ],
});

const STREET: NightStory = withGifts({
  level: "street",
  who: "kamal",
  name: "Ustaz Kamal Mansour",
  role: "Retired geography teacher, 64",
  place: "The ahwa on Nile Street",
  keepsake: "a glass of tea",
  rumour: "He sets the backgammon board for two every night, keeps one chair empty, and plays both sides himself.",
  opening: [
    narrator("At the edge of the ahwa, an older man in a rust-brown cardigan studies a backgammon board set for two. The chair opposite him stands empty."),
    kamal("Ah, a visitor! Welcome, welcome—only pardon me, not that chair. Pull one from the next table if you please."),
    banisher("Thank you, Ustaz, I prefer to stand. The ahwagy pointed me your way—said you've outlasted the last kettle every night this month."),
    kamal("Ha! So the boy gossips now, does he? And he tells you I sit here hiding from my pillow?"),
    banisher("He told me a good man hasn't closed his eyes in weeks. That happens to be my trade—stepping into bad dreams so their owners don't have to."),
    kamal("A proxy for a troubled mind! How marvelously irregular. Well, thirty-six years teaching geography across that road leaves a man fond of strange travellers. Speak, my friend."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens when you try to sleep?",
      answer: [
        kamal("Nothing dramatic, I assure you. No monsters. Only my old third-floor classroom, smelling faintly of river damp and chalk."),
        kamal("I open the ledger to call the morning register. Forty names. Not one boy calls present. Not a cough, not a scraping shoe."),
        kamal("And when my finger reaches the bottom margin, where the teacher signs his name... the paper is altogether blank."),
      ],
    },
    {
      id: "family",
      ask: "Does your family know?",
      answer: [
        kamal("Heaven forbid! Tariq is in Munich, Nadia in Toronto—with babies and winter coats to worry over. They telephone every Friday at eight sharp."),
        kamal("What am I to announce? That their father sits awake by the Nile listening for footsteps? No, no. I tell them I sleep like a stone."),
        banisher("A heavy lie to carry every Friday, Ustaz."),
        kamal("Lighter than hearing them fret across an ocean! Though I grant you, a stone doesn't lie in the dark naming every tributary of the Nile."),
      ],
    },
    {
      id: "help",
      ask: "Who remembers you here?",
      answer: [
        kamal("Oh, the ahwagy, bless his noisy tray. Sets my glass down without asking—two and a half sugars, stirred twice."),
        kamal("And last month on the corniche, a giant of a man with a beard down to his chest clapped my shoulder. Little Mahmoud from ninety-eight!"),
        kamal("Named every bend of the river from here to Aswan right under the streetlamp. Nearly made an old fool weep into his scarf."),
        banisher("A student who keeps his map twenty years later is worth more than a ledger, Ustaz. That's a memory to carry in."),
      ],
    },
  ],
  consent: [
    kamal("Into an old schoolmaster's head? You will find mostly river deltas and misplaced spectacles, my boy."),
    kamal("Here—take my tea glass. Curious thing: whenever I nod off, this glass sits beside me, brimming full and cold as stone.", "tea"),
    banisher("Keep your seat here under the lamps. You'll stay awake while I step inside and sit in that empty chair across from you."),
    kamal("Tell me honestly, son—does walking through other people's shadows not tire you out? You have weary eyes under that hat."),
    banisher("Better my eyes than yours, Ustaz. I know how to shake it off before morning."),
    kamal("Stubborn as a headmaster! Go on, then, before I turn polite and refuse you."),
  ],
  offer: [
    banisher("Lend me one good memory, Ustaz. I want it in my hand from the moment I step inside."),
    kamal("Gladly. Take my old student Mahmoud, with every bend of the river by heart, or the Friday call, both my children on one line. You choose."),
  ],
  memories: {
    telescope: "Mahmoud's map of the river",
    embrace: "the Friday telephone call",
  },
  waking: {
    won: [
      kamal("Bless my soul... for a moment there, my head rang just like the school courtyard at recess! What a wonderful, unruly racket!"),
      banisher("There was somebody in that chair the whole time, Ustaz. And your name is written clear at the bottom of the page."),
      kamal("I felt the hush lift right off my chest! Look at that, my eyelids are suddenly too heavy for backgammon."),
      kamal("One thing, my friend. The boy with the tray remembers how every soul here takes his tea. Has anybody asked that boy a question?"),
      { ...narrator("Somebody inside calls for one more chair. Kamal blinks at the spare one, smiles, and for the first time lets it go.", "company"), settle: "kamal" },
    ],
    left: [
      kamal("Welcome back, my friend. I listened for my schoolyard the whole while, and heard only the street."),
      banisher("I stepped out into the corridor, Ustaz. They're still wiping your street away, and I'd like to go back for it."),
      kamal("Then you are late, not expelled! In you go again, son, and no running on the stairs."),
    ],
  },
  again: [
    kamal("Back already? I have been playing both sides of the board, and somehow I am still losing to myself."),
    banisher("Save your luck for a real match, Ustaz. Let me finish my work first."),
  ],
  healed: [
    kamal("Look at me—yawning in the street like a boy in first period! As soon as I finish this glass, I am going straight upstairs to bed."),
    kamal("If you ever give up that rule against chairs, come back tomorrow night. I will teach you how to lose at backgammon properly!"),
  ],
});

const PHARMACY: NightStory = withGifts({
  level: "pharmacy",
  who: "mariam",
  name: "Mariam Adel",
  role: "Night-shift pharmacist, 29",
  place: "The all-night pharmacy",
  keepsake: "the night keys",
  rumour: "She checks every label three times under the lamp, then watches the street as if waiting for a box to come back.",
  opening: [
    narrator("A young pharmacist stands in her doorway, half in the white light and half in the street."),
    mariam("We're open. If you need something, come inside out of the damp."),
    mariam("Wait. Trench coat, stars on the tie. My sister really did write to you."),
    banisher("Twice, Doctora. She said you haven't slept through a morning in months."),
    mariam("She talks too much. Come in—the street's quiet, the kettle's on, and I'm too tired to be proud."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens when you sleep?",
      answer: [
        mariam("I'm right back at this counter. Same shelves, same white light, except the queue goes out into the dark."),
        mariam("I check a box three times. Name, strength, dose. Then I pass it over, and the label changes in their hand."),
        banisher("Changes to what?"),
        mariam("I never see. They walk out before I can call them back, and I wake up reaching over the glass."),
      ],
    },
    {
      id: "start",
      ask: "When did this start?",
      answer: [
        mariam("October, after a double shift. I gave an older man fifty milligrams instead of twenty-five."),
        mariam("He caught it before he took one. Brought the box back after breakfast and thanked me for changing it."),
        banisher("Nobody was hurt, then."),
        mariam("Try telling my hands that. Now I read shampoo bottles twice in the shower just to be sure."),
      ],
    },
    {
      id: "help",
      ask: "What helps on a long shift?",
      answer: [
        mariam("My sister's voice notes. Five minutes about her terrible cat, and I remember there's a world outside this shop."),
        mariam("And there was a little boy with a bad fever last winter. Came back in April just to show me how tall he got."),
        banisher("Hold on to him, Doctora. Good memories do heavy work where I'm going."),
      ],
    },
  ],
  consent: [
    mariam("If you think you can clear my head, try. Take the night keys—I'm always holding them when I doze off anyway.", "keys"),
    banisher("Stay right here in the light with the door open. You stay awake, Doctora. I'll go in and face it for you."),
    mariam("Wait. You're going to sleep standing up? Take the stool behind the counter at least."),
    banisher("Force of habit. Easier to wake up sharp on my feet when things turn rough in there."),
    mariam("Suit yourself. Go on, then, before a customer walks in and wonders why we're both staring at my keys."),
  ],
  offer: [
    banisher("Lend me one good memory, Doctora. It will be beside me from the first minute in there."),
    mariam("Take the paper stars a little boy cut for my window, or my sister's voice note. Five minutes, and the whole shop goes quiet. You choose."),
  ],
  memories: {
    nightlight: "the little boy's paper stars",
    sight: "her sister's voice note",
  },
  waking: {
    won: [
      mariam("Wait. The tightness behind my eyes just let go. All at once."),
      banisher("It's done, Doctora. There was one box left in there, from October. It was waiting for somebody to shout at you."),
      mariam("He thanked me. I gave the man the wrong strength, and he thanked me. There's no shelf for that."),
      banisher("Then it can come off the counter. From now on, the name on the box stays put."),
      mariam("God, I can actually yawn. You know who else is up? A woman by the ahwa. Throat lozenges, every night, and never a word."),
      { ...narrator("She pulls the stool out from behind the counter and, for the first time tonight, sits down.", "sits"), settle: "mariam" },
    ],
    left: [
      mariam("You're back. I had hold of your sleeve the whole time, in case you tipped over."),
      banisher("I stepped out for some air. The queue's still in there, Doctora, and they're keeping my place."),
      mariam("Of course they gave you a number. All right, go back in. I'll keep the kettle warm."),
    ],
  },
  again: [
    mariam("Still quiet out there. I wiped the counter twice while you were gone just to keep my hands busy."),
    banisher("Let's give your hands a rest, Doctora. Ready when you are."),
  ],
  healed: [
    mariam("Morning relief takes over at seven. First thing I'm doing is turning off my phone and closing the curtains."),
    mariam("Sure I can't pour you tea before you go? Least the pharmacy owes you."),
  ],
});

// ---------- Act two ----------

const ROOFTOPS: NightStory = withGifts({
  level: "rooftops",
  who: "umm_karim",
  name: "Umm Karim",
  role: "Neighbour, 56, mother of four boys",
  place: "Nile Street, the long way home",
  keepsake: "a lemon",
  rumour: "She goes down for lemons every night and takes the long way home, past a flat that has stood empty for two years.",
  opening: [
    ummKarim("Not me, son. I sleep. It's a woman I know who doesn't."),
    banisher("What's her name?"),
    ummKarim("What does it matter? A neighbour. Bad knees, big opinions. You wouldn't notice her."),
    banisher("Does she go out for lemons at midnight?"),
    ummKarim("She goes out so that she isn't in. There. Ask me about her, and don't look at me like that while you do."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What does this neighbour dream?",
      answer: [
        ummKarim("She's on the roof, taking in the washing. It isn't hers. And all the roofs have come loose, like boats."),
        ummKarim("Shutters bang, and behind every one somebody's crying. She turns round to look, and they stop. Every time, they stop."),
        banisher("Is anybody up there with her?"),
        ummKarim("The water tank. Fat old thing on legs. It heard all of it, and it never said a word, and it's full, son. Up to the lid."),
      ],
    },
    {
      id: "wall",
      ask: "Who lived behind the wall?",
      answer: [
        ummKarim("A young wife. Six years. Lovely hair. She borrowed an egg once and brought me back two."),
        ummKarim("At night you could hear her through the wall. Not loud. So this woman I know turned up the radio. Good songs, too."),
        banisher("Did she ever knock?"),
        ummKarim("One morning there was a van. Then an open door, and a clean square on the floor where the carpet had been. No. She never knocked."),
      ],
    },
    {
      id: "boys",
      ask: "What do her boys say?",
      answer: [
        ummKarim("They say, Mama, you can't carry the whole building. They've never carried a bag up, so they'd know."),
        banisher("Did they ever hear anything?"),
        ummKarim("The youngest did. He was nine. He said, Mama, who's crying? And I said, go to sleep, it's the pipes."),
      ],
    },
  ],
  consent: [
    ummKarim("In my kitchen it's an answer for an answer. You look, and then you owe me one."),
    banisher("Which one?"),
    ummKarim("You know which one, son. I'll collect it when you're back."),
    ummKarim("Hold this. It was at the bottom of the bag. There's one in there every night. She never needed lemons."),
    banisher("I need a yes, Umm Karim. And I can't take it from a neighbour."),
    ummKarim("Then take it from me. The crying came through my wall. Yes. Go on up, and mind the edge."),
  ],
  offer: [
    banisher("Lend me one good memory, Umm Karim. I'd like something solid, on a roof that moves."),
    ummKarim("The eclipse, four boys on my roof and one pair of dark glasses. Or the day I stood in the road and stopped a bus. You choose."),
  ],
  memories: {
    crescent: "the eclipse on the roof",
    stand: "the bus she stopped",
  },
  waking: {
    won: [
      ummKarim("Listen to that. No radio, and I can stand it."),
      banisher("The tank's empty. You held that water for a long time. And it was never the pipes you heard."),
      ummKarim("The young wife next door. I have her mother's number. Two years, under the good spoons. What do I even say?"),
      banisher("Say that you heard her."),
      ummKarim("At a decent hour, I will. And now you owe me, son. When did you last lie down?"),
      banisher("I don't remember."),
      ummKarim("There. A true one. Now go and look at Hamada. That boy says everything on this street except how he is."),
    ],
    left: [
      ummKarim("There you are. You were swaying, so I stood a bag on each side of you. Don't laugh. It worked."),
      banisher("I came down for a minute. The roofs are still loose up there."),
      ummKarim("Then go back up. I said yes, and I say it again. And hold on to something this time."),
    ],
  },
  again: [
    ummKarim("I've packed both bags again while I waited. Twice. Those potatoes have seen more of this street than my boys have."),
    banisher("I still have your lemon. Shall I go up?"),
  ],
  healed: [
    ummKarim("I've written down what I'll say to her. It came to one line. All those years, and it's one line."),
    ummKarim("Now you. There's soup upstairs, it's hot, and that wasn't a question."),
  ],
});

const STAIRWELL: NightStory = withGifts({
  level: "stairwell",
  who: "salma",
  name: "Salma",
  role: "Engineering student, 19",
  place: "The bench by the river",
  keepsake: "a bridge on squared paper",
  rumour: "She's studying by the river for an exam at nine, and she hasn't turned a page since midnight.",
  opening: [
    salma("If you've come to tell me to sleep, join the queue. Exam at nine, four hundred pages, and I'm on page two."),
    banisher("You were on page two at midnight."),
    salma("It's a really good page."),
    banisher("Which hall is it in? The exam."),
    salma("Nobody asks that. They ask if I'm ready. You weren't supposed to ask that."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What do you hear when you shut your eyes?",
      answer: [
        salma("Clocks. A whole wall of them, and every one says it's nearly time. I'm at the top of a tower, and the only way out is down."),
        salma("Something at the bottom is knocking out the hour. I run, and it counts faster. It's always almost twelve."),
        banisher("And at twelve?"),
        salma("At twelve they all look at me. My mother, the professor, the man who sold me the calculator. And I have to say it."),
      ],
    },
    {
      id: "hall",
      ask: "When were you last in that hall?",
      answer: [
        salma("March. I failed two papers, so I skipped a week to catch up. Then I skipped a week to catch up on the week."),
        salma("In April I took my name off the list. It takes four minutes. They don't even look up."),
        banisher("And the group chat?"),
        salma("Still in it. I send everybody my notes. They say I'm a lifesaver."),
      ],
    },
    {
      id: "bridges",
      ask: "Why all the bridges?",
      answer: [
        salma("Because I'm good at bridges! That's the stupid part. I just can't build one with a clock on the wall."),
        banisher("Who knows that?"),
        salma("You. And the river. And the river isn't going to tell my mother."),
      ],
    },
  ],
  consent: [
    salma("Wait. Terms. You're not allowed to fix it. If I stop caring, I'll never tell my mother."),
    banisher("I'll go and meet whatever is striking the hour. What you say at nine is still yours."),
    salma("That's annoyingly fair."),
    salma("Okay. Yes. Yes, you can. Here, it's the only thing in this bag that isn't a lie."),
    banisher("Will it stand?"),
    salma("It's paper. Go, before I work out how late it is."),
  ],
  offer: [
    banisher("Lend me one good memory, Salma. I have deep pockets."),
    salma("My father's alarm clock. I took it apart, and it rang with three parts to spare. Or the view from a crane, nobody rushing me. You choose."),
  ],
  memories: {
    toy: "her father's alarm clock",
    sight: "the view from the crane",
  },
  waking: {
    won: [
      salma("It stopped. The counting. I've had it so long, I thought it was my pulse."),
      banisher("It rang, and then it was over. It's only a bell, Salma. That's all it knows how to do."),
      salma("Then at nine there's no exam. There's breakfast with my mother, and I'm telling her before the eggs."),
      banisher("Would it help if I stood nearby?"),
      salma("In that tie? She'd only talk to the tie."),
      salma("You know who sang at her wedding? Samira. That's her, where the ahwa's lights stop. She doesn't even hum now."),
    ],
    left: [
      salma("I timed you. Then I made myself stop timing you. That was the hard part."),
      banisher("I came out for a minute. The tower's still counting."),
      salma("Let it count. Go back in, I'm still saying yes, and I'm not going anywhere."),
    ],
  },
  again: [
    salma("I turned the page. Page three. You missed a historic moment."),
    banisher("Keep page four for me. Shall I go in?"),
  ],
  healed: [
    salma("I left the group chat. All those messages, and then one small grey line. Salma left. That's all it says."),
    salma("I've started another bridge. No professor, no marks. I just want to see if it stands."),
  ],
});

const BRIDGE: NightStory = withGifts({
  level: "bridge",
  who: "idris",
  name: "Rayyis Idris",
  role: "Felucca captain, 66",
  place: "The river wall, by the boats",
  keepsake: "the end of a mooring rope",
  rumour: "There's never any wind for his felucca, he says. The washing on the balconies says otherwise.",
  opening: [
    idris("No wind tonight, my friend. No crossing. Ask me again tomorrow."),
    banisher("The washing on that balcony is standing straight out, Rayyis."),
    idris("Ah. You look up. Most people only look at the water."),
    banisher("How long has there been no wind?"),
    idris("Since the spring. It's a remarkable calm. I describe it so well that people have stopped asking."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What does the river do at night?",
      answer: [
        idris("It rises. I'm on an iron bridge I don't know, the lamps are going out, and something is swimming beside me."),
        idris("It never hurries. I hear the water run off it when it lifts its head. It wants to see whether I'll look."),
        banisher("Do you?"),
        idris("Fifty years I've told passengers the river is my oldest friend. I look at my shoes."),
      ],
    },
    {
      id: "spring",
      ask: "What happened in the spring?",
      answer: [
        idris("A gust. An ordinary one. I had a family aboard, the boom came across, and my hands stayed where they were."),
        idris("Their boy took the tiller out of them. Eleven, twelve years old. He brought her round as if he'd been born on her."),
        banisher("So nobody was hurt."),
        idris("Nobody. They clapped. They thought I was letting him steer."),
      ],
    },
    {
      id: "boat",
      ask: "Who looks after the boat?",
      answer: [
        idris("I do. I oil her, I patch her, I tie the same knot. There's no better boat on this river that goes nowhere."),
        banisher("What does she make of it?"),
        idris("When the wind gets up, she pulls at the rope. I tell her she's imagining it."),
      ],
    },
  ],
  consent: [
    idris("You want to go where I won't. Is that courage, my friend, or don't you know any better?"),
    banisher("It isn't my river. That makes it easier."),
    idris("So a stranger's hands are steadier. Well. In the spring, a small boy's were."),
    idris("Then yes. Here, you take this end of the rope, and I'll hold the other. If it pulls, I'll pull back."),
    banisher("And if it pulls hard?"),
    idris("Then we'll both find out about my hands."),
  ],
  offer: [
    banisher("Lend me one good memory, Rayyis. One that still floats."),
    idris("The stars my father steered by, each one leading to the next. Or the night our net came up full, and then full again. You choose."),
  ],
  memories: {
    telescope: "his father's stars",
    collapse: "the net that filled twice",
  },
  waking: {
    won: [
      idris("It pulled! Did you feel that? It pulled like a bull, and I had it. Look at my hands."),
      banisher("I saw it out of the water, Rayyis. On dry stone it's only a big, tired animal a long way from home."),
      idris("And I never once looked. Fifty years a captain, and I took it for the river."),
      idris("There's wind. Of course there is, there's been wind all night. I'm taking her across before I can discuss it."),
      idris("Do something for me. When a boat leaves, don't watch the boat. Watch Hamada."),
    ],
    left: [
      idris("The rope went slack, so I took it in, and here you are. Good."),
      banisher("It's still out there, Rayyis. It still wants to see whether anybody will look. I'd like to go back."),
      idris("Then go, with my yes. I have my end. I haven't let go of it once."),
    ],
  },
  again: [
    idris("I've coiled this rope four times. It hasn't worked so hard since the spring."),
    banisher("Give me my end, Rayyis, and I'll go in."),
  ],
  healed: [
    idris("Over and back, with the lamps lying on the water. My knees shook the whole way, and she sailed anyway."),
    idris("You have a crossing with me, my friend. By moonlight, no motor, no music. Bring a blanket."),
  ],
});

// ---------- Act three ----------

const MIDNIGHT: NightStory = withGifts({
  level: "midnight",
  who: "hamada",
  name: "Hamada",
  role: "Ahwagy, 20",
  place: "The ahwa on Nile Street",
  keepsake: "a ticket nobody has clipped",
  rumour: "He answers to his name two hundred times a night. Nobody has ever heard him finish a sentence about himself.",
  opening: [
    narrator("Somebody at the back calls Hamada. Somebody at the front calls Hamada. He turns to both at once."),
    hamada("Coming! Basha, one second, I was going to... Coming! What was I saying?"),
    banisher("You weren't. You never got to the end of it."),
    hamada("That's the job! They call, I come. If they all stopped at once, I think I'd drop on the floor like a coat."),
    banisher("What were you going to say?"),
    hamada("Do you know, nobody's ever waited for that bit. Ask me something. Fast, before table four."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens when nobody calls?",
      answer: [
        hamada("I dream I'm small. A toy, on somebody's table, and over it there's a clock as big as the moon."),
        hamada("It ticks, and everything I pass wakes up and wants something. I go round and round, and I never reach the door."),
        banisher("Who's making it all move?"),
        hamada("I looked up once. Strings, basha. Up and up and up. And nobody holding them. That's worse, isn't it?"),
      ],
    },
    {
      id: "leave",
      ask: "Where would you go?",
      answer: [
        hamada("Alexandria! My cousin's friend has a kitchen there, a real one, right on the sea. He said, come whenever you like."),
        banisher("When was that?"),
        hamada("Two summers ago. I told the whole ahwa. And the whole ahwa said, good for you, Hamada, two teas."),
      ],
    },
    {
      id: "glass",
      ask: "Where does the sixth glass go?",
      answer: [
        hamada("You noticed that? Six go out, five come back, every night, and I shout at the window sills. It's an act, basha. I've got it."),
        hamada("I take it up to my room. I sit on the bed, and I drink one tea that nobody ordered."),
        banisher("How is it?"),
        hamada("Cold, by then. But it's mine."),
      ],
    },
  ],
  consent: [
    hamada("Yes! Of course, yes, whatever you need, basha."),
    banisher("No. That's the one you give everybody. I need one you could have kept."),
    hamada("I... You can do that? You can send one back?"),
    narrator("Somebody at the back calls Hamada. He hears it. He stays where he is."),
    hamada("Yes. That one's mine. And take this ticket, it's been in my apron so long it's gone soft."),
    banisher("It's never been clipped."),
    hamada("No. Go in, basha, quick, before I'm useful again."),
  ],
  offer: [
    banisher("Lend me one good memory, Hamada. Not one of theirs. One of yours."),
    hamada("That café with mirrors on every wall, one lamp and a hundred lights. Or my mother's winter coat, both of us under it. You choose."),
  ],
  memories: {
    mirror: "the café of mirrors",
    blanket: "his mother's winter coat",
  },
  waking: {
    won: [
      hamada("Somebody's calling me, and my feet are staying here. Look at them, basha. They're just feet."),
      banisher("I cut every string, and it still ran. Habit does that. I stayed until it stopped."),
      hamada("I'm going to Alexandria. There, I said it, and nobody dropped anything."),
      hamada("First train, seven o'clock. Don't tell the Ustaz, he'll draw me a map."),
      hamada("Can I say one more, now I've started? You stand the way I stood, basha. As if somebody's about to call you."),
    ],
    left: [
      hamada("You're back! Nobody got any tea, basha. And nobody died of it."),
      banisher("I set it down for a minute. It's still dancing in there, and nobody has told it to stop."),
      hamada("Then go back in. And that's a yes on purpose, did you notice?"),
    ],
  },
  again: [
    hamada("A man asked me for sugar, and I pointed at it. With my finger, basha. I pointed."),
    banisher("Steady. One thing at a time. Shall I go in?"),
  ],
  healed: [
    hamada("I told the owner. He said, but who'll remember how they all take their tea? I said, they will."),
    hamada("If you're ever in Alexandria, ask for the kitchen on the sea. I'll keep you a chair, and you can stand next to it."),
  ],
});

const OPERA: NightStory = withGifts({
  level: "opera",
  who: "samira",
  name: "Samira",
  role: "Wedding singer, 47",
  place: "Where the lights of the ahwa stop",
  keepsake: "a broken qanun string",
  rumour: "She sang at half the weddings in this town. Since last winter she only whispers, and people bring her honey.",
  opening: [
    samira("If that's honey in your pocket, keep it."),
    banisher("It isn't honey."),
    samira("Ginger, then. Or a cousin who knows a doctor."),
    banisher("They told me you'd lost your voice."),
    samira("Yes. That's what they tell people."),
    narrator("It is only a whisper. It reaches the last table all the same. She knows exactly how to place it."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What's on the stage?",
      answer: [
        samira("My gown. Singing."),
        samira("Every seat is taken. A chair scrapes, and they all lean forward. I'm in the last row, in my coat."),
        banisher("Who's in the gown?"),
        samira("Nobody. They haven't noticed. She's very good."),
      ],
    },
    {
      id: "song",
      ask: "When did you last sing?",
      answer: [
        samira("A wedding, last winter. Six hundred guests. I stopped in the middle of a line."),
        banisher("What did they do?"),
        samira("They clapped. The band went on, so they went on. I stood there with my mouth shut, and they clapped to the end."),
      ],
    },
    {
      id: "why",
      ask: "Did anybody ask you why?",
      answer: [
        samira("They ask how. How did it happen, how long will it last, how sad."),
        samira("You're the first with the other one."),
        banisher("Then, why?"),
        samira("Twenty-five years at the best night of somebody else's life. I wanted to see if anyone would look for me in it."),
      ],
    },
  ],
  consent: [
    samira("No."),
    banisher("All right."),
    narrator("He doesn't argue, and he doesn't leave. On the ahwa's radio, one whole song goes by."),
    samira("You didn't ask me again."),
    banisher("You'd answered."),
    samira("I had. Now I have another one. Yes. Go and look."),
    samira("Take this string. It snapped at the last wedding I sang, the moment I stopped. Nobody heard that either."),
  ],
  offer: [
    banisher("Lend me one good memory, Samira. As loud as you like."),
    samira("The wedding where they threw silver coins, by the handful, like rain. Or the storm that took the lights, and I sang over it. You choose."),
  ],
  memories: {
    crescent: "the rain of silver coins",
    angel: "the wedding in the storm",
  },
  waking: {
    won: [
      samira("It's quiet in there. The good kind."),
      banisher("She had a beautiful voice, Samira. It just wasn't yours any more."),
      samira("I don't want hers back."),
      banisher("Nobody's asking you for it."),
      on("samira", narrator("She hums. One line, low, to nobody. Then she stops, because she feels like stopping.")),
      samira("They'll all want to know how you do this. So I'll ask the other one. Why do you?"),
    ],
    left: [
      samira("You were humming when you came back. You're flat."),
      banisher("I left before the last note. The stage is still lit."),
      samira("Then go back in. Yes. You heard me the first time."),
    ],
  },
  again: [
    samira("The radio played one of mine. Nobody turned round."),
    banisher("I would have. Shall I go in?"),
  ],
  healed: [
    samira("A girl at the ahwa wants me for her wedding. I said, first ask me why I stopped. She put down her tea and asked."),
    samira("I tried a song on the cat by the wall. She walked out in the middle. I finished it anyway."),
  ],
});

// ---------- Act four ----------

/** Told the other way round: she asks, and what the player picks is what he lets himself say. */
const SHUTTERED: NightStory = withGifts({
  level: "shuttered",
  who: "esmat",
  name: "Sitt Esmat",
  role: "Keeper of a lodging house, 71",
  place: "The corniche, by the rowing boat",
  dreamName: "your own dream",
  hearAll: true,
  keepsake: "a folded blanket",
  rumour: "She lets rooms across the river. Every night she brings a blanket over, for a lodger who says he isn't cold.",
  opening: [
    esmat("Don't tell me about the rent. The rent is perfect. Tell me about the bed."),
    banisher("It's a good bed, Sitt Esmat."),
    esmat("How would you know?"),
    banisher("There's always somebody still awake."),
    esmat("Not tonight. You saw to that. All eight of them could sleep now. I asked, to be sure, and all eight asked me when you do."),
    esmat("They're on their way. So, son. You ask everybody else. Until they come, I'm asking you."),
  ],
  questions: [
    {
      id: "dream",
      ask: "There's a house.",
      answer: [
        banisher("It has no windows. I bricked them up myself. Every dream I take from somebody gets a room there, and I lock the door."),
        banisher("It breathes. Some nights I hear its shutters from across a street. And at the very bottom there's a bed, nailed shut."),
        esmat("Who's in the bed?"),
        banisher("I've never gone down to look. I send people to face things, Sitt Esmat. I'm very good at sending people."),
      ],
    },
    {
      id: "shake",
      ask: "I told them I shake it off.",
      answer: [
        esmat("And do you?"),
        banisher("No. They hand it to me, they yawn, they go home. I still have it. I have eight from tonight."),
        esmat("My husband carried sacks. He never once said heavy. I heard it on the stairs."),
        esmat("I hear you on my stairs, son. Up to light the lamp, and straight down again."),
      ],
    },
    {
      id: "chairs",
      ask: "I don't sit down.",
      answer: [
        esmat("I had noticed. I own eleven chairs."),
        banisher("If I sit, I'll sleep. And when somebody sleeps, somebody should stay awake. That's all my trade is. One goes in, one stays."),
        esmat("And who stays for you?"),
        banisher("That's why I don't sit down."),
      ],
    },
  ],
  consent: [
    esmat("That's what you say to them. Ask me the other thing, son."),
    banisher("Would you stay? Until I wake up?"),
    esmat("There. Eleven months, and it's the first thing you've ever asked me for."),
    narrator("Footsteps come down Nile Street. One pair, then another. Eight in all, and nobody says a word about the hour."),
    esmat("There are flour sacks in Idris's boat, and a lamp on it. And this is yours. I've carried it over every night since you came."),
    esmat("Now, the way you do it. Whose dream is this, and does he say yes?"),
    banisher("Mine. And yes."),
    over("entry_esmat", narrator("He takes off his hat. He looks at the boat for a long time. Then he lies down.")),
  ],
  offer: [
    over("entry_esmat", banisher("This is where I ask for one good memory. I've only ever carried other people's.")),
    esmat("Then take one of your own. The lamp Idris hung, so there's one for you on each bank. Or the eight who came. You choose."),
  ],
  memories: {
    lamplighter: "the lamp Idris hung",
    embrace: "the eight who came",
  },
  waking: {
    won: [
      over("entry_esmat", narrator("He opens his eyes. He is still lying down, and somebody has tucked the blanket in.")),
      banisher("There was something under the bed, Sitt Esmat. It had a lamp. It was keeping watch. It's been awake as long as I have."),
      esmat("Then it can stop now. Close your eyes again, son. This one is only sleep."),
    ],
    left: [
      over("entry_esmat", esmat("I'm here. You put your hand out, so I gave you mine.")),
      banisher("I came up for air. I'm not finished down there yet."),
      esmat("It'll keep, and so will we. Nobody's gone home. The Ustaz is explaining the stars to the cat."),
      banisher("Then yes. Once more. If you're staying."),
      esmat("Lie back, son. You don't have to ask me twice."),
    ],
  },
  again: [
    esmat("The boat's here, the blanket's here, and so are we. I can hold a blanket for a long time."),
    banisher("I know. Eleven months."),
  ],
  healed: [
    esmat("Your window's dark. I looked over twice, and then I let it be."),
    esmat("And I'll have sheets to change at last. You've no idea, son. It's the best news I've had all year."),
  ],
});

export const NIGHT_STORIES: NightStories = {
  train: TRAIN, street: STREET, pharmacy: PHARMACY,
  rooftops: ROOFTOPS, stairwell: STAIRWELL, bridge: BRIDGE,
  midnight: MIDNIGHT, opera: OPERA,
  shuttered: SHUTTERED,
};

// ---------- Between the nights ----------

export const SCENES: CampaignScenes = {
  prologue: [
    over("town_night", narrator("Midnight by the river. Nile Street has put out most of its lamps, and nobody on it is asleep.")),
    narrator("A man in a blue coat comes along the wall. He passes one bench, then another, and doesn't slow down for either."),
    over("scene_chair", hamada("Basha! Last free chair in the house. Sit, before somebody with manners takes it.")),
    banisher("I'll stand, thank you."),
    hamada("At this hour? Nobody stands unless they're working."),
    banisher("I am. I go into bad dreams, so the people who have them don't have to. If they say yes."),
    hamada("Then forget your bed! The Ustaz outlasts my kettle, the pharmacy light never goes off, and Sayed walked into my awning."),
    banisher("And you?"),
    hamada("Me? I'm working, same as you. So tell me, basha. When it's your turn, who goes in for you?"),
  ],
  acts: {
    2: [
      over("scene_question", narrator("Three people on Nile Street can sleep now. A woman with two full shopping bags is standing in his way.")),
      ummKarim("So it's you. The bread man said good night to me standing still, and the pharmacist yawned in my face. It was beautiful."),
      banisher("They did the hard part. They said yes."),
      ummKarim("Hm. Turn round. Not one crease behind the knees. When did you last lie down, son?"),
      banisher("It's been a busy night."),
      ummKarim("I've questioned four boys about one broken window. That was an answer to something I didn't ask."),
      banisher("Who else is still awake?"),
      ummKarim("He changes the subject! Salma, on her bench. Idris, who blames the wind. And some woman who only went down for lemons."),
    ],
    3: [
      over("scene_window", narrator("Rayyis Idris is leaning on the river wall. On the far bank, every window is dark but one.")),
      idris("I took her over and back tonight. From the middle of the river you see that side properly."),
      idris("One lamp. Nobody ever moves behind it. It has burned like that every night I've stood here. Whose is it, would you say?"),
      banisher("Mine."),
      idris("Ah. And who's at home?"),
      banisher("Nobody. If a window's dark, people ask. If it's lit, they think you're reading."),
      idris("My friend, I sold this whole street a calm that lasted since the spring. I know a good excuse when I see one from the water."),
      banisher("There are two people here who still can't sleep, Rayyis."),
      idris("Three. But go to those two first. Hamada won't put down his tray, and Samira hasn't sung a note since last winter."),
    ],
    4: [
      river(0, narrator("The last of the night, on the corniche. Behind him, Nile Street is quiet at last. He is still walking.")),
      river(1, mariam("There you are! It's a quiet hour, so I locked up and met the Ustaz packing up his board. We thought we'd bring you your tea.", "glasses")),
      river(2, kamal("Three glasses! Mine, hers, and one cooling on the wall for the man who has refused every chair in my ahwa.")),
      river(3, mariam("Drink it while it's hot. And then tell me where you go to sleep, because my sister doesn't know either. I asked.")),
      river(4, banisher("I close my eyes in other people's dreams, Doctora. It comes to the same thing.")),
      river(5, kamal("You told me you shake it off before morning. I marked papers for thirty-six years, my friend. I know a copied answer.")),
      river(6, narrator("Their footsteps fade up the side street. Alone by the wall, he looks across at one lit window.", "farewell")),
      over("scene_steps", narrator("On the river steps, an old woman with a ring of keys is holding a folded blanket.")),
      esmat("Eleven months you've paid me for that room, son. The one with the lamp."),
      banisher("Is something wrong with it, Sitt Esmat?"),
      esmat("I go up every morning to change the sheets. I have never once had to change the sheets."),
    ],
  },
  ending: [
    over("scene_watch", narrator("First light. A felucca turns a little on its rope. Eight people and a landlady are sitting on the river steps.")),
    hamada("If anybody wants tea, want it quietly. My train's at seven, and I'm not going until he's properly asleep."),
    salma("He is. In for four, out for three. I've been counting. The nice kind of counting."),
    mariam("He's fine. I checked. Once."),
    over("scene_breakfast", sayed("There's bread, all forty. Help yourselves. I'm having mine sitting down.", "sits")),
    ummKarim("Keep some for him. He's eating when he wakes, and nobody is to let him say that he manages."),
    idris("No wind at all this morning. And this time it's true."),
    narrator("Samira hums a song, very low, from the beginning to the end. Everybody hears it. Nobody claps."),
    kamal("Permit me to call the register, softly. Ten names this morning, and every one of them present."),
    esmat("Then somebody should see to that lamp. It's morning."),
    over("scene_lamp_out", narrator("Across the river, in the one lit window, the lamp burns down and goes out. Nobody asks whose it was.")),
  ],
};
