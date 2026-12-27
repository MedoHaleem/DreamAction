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
    sayed("Walk with me, keep walking. If I stop, the bread goes cold and my legs give out."),
    banisher("Your elbow is scraped and there's road dust on both knees. What happened?"),
    sayed("I tripped. On a kerb. That's what I told my wife, and that's what I'm telling you."),
    banisher("I step into other people's bad dreams so they don't have to. I think you already had yours on your feet."),
    sayed("That was a joke. You were supposed to laugh. Everybody laughs at that one."),
    banisher("I think you fell asleep on your feet, Sayed. And I think it happened before that kerb."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What did you see, asleep on your feet?",
      answer: [
        sayed("A train. I'm carrying trays down the aisle, and at the far end there's an oven with its door open."),
        sayed("I throw a loaf into the oven, and the train speeds up. Trunks fall off the racks behind me. So I throw in another."),
        banisher("And if you stop throwing?"),
        sayed("I looked for the brake. There isn't one. Whoever built it never thought anybody would ask."),
      ],
    },
    {
      id: "kerb",
      ask: "Where was this kerb?",
      answer: [
        sayed("There wasn't one. I was crossing the station road. A microbus blared at me, and I woke up in the middle of it."),
        sayed("I had been asleep for half a street, with forty loaves on my head. I didn't drop a single one."),
        banisher("What did your wife say?"),
        sayed("She said, thank God you're so careful. What do I say to that? I say, pass the salt."),
      ],
    },
    {
      id: "rounds",
      ask: "How many rounds do you do?",
      answer: [
        sayed("Two. It used to be one. Then came the rent, then school shoes. Did you know feet grow at night?"),
        banisher("You could tell the baker you're too tired for two."),
        sayed("The baker has a nephew who isn't tired. He's nineteen. He runs. If I slow down, he takes my round."),
      ],
    },
  ],
  consent: [
    sayed("No. Thank you, but no. Somebody has to stay awake with you, and I have forty loaves going cold."),
    banisher("You'd stay awake the whole time. All you'd have to do is stand still."),
    sayed("Stand still. You say that like it's nothing."),
    sayed("Ten minutes. If the bread's cold, you pay for all forty. And take the heel of this loaf. I always save it for last."),
    banisher("Ten minutes. And I pay for all forty."),
    sayed("Thirty-nine. The baker counts forty, I eat one. Yes, go in, before my feet remember how to stand."),
  ],
  offer: [
    banisher("Lend me one good memory for the journey, Sayed. Something warm. You'll get it back."),
    sayed("The two lamps my wife leaves on, at the window and on the stairs. Or the flour sacks by my father's oven. Choose."),
  ],
  memories: {
    lamplighter: "the two lamps she leaves on",
    blanket: "the warm flour sacks",
  },
  waking: {
    won: [
      sayed("Is it quiet? I've had wheels roaring in my ears for months. I thought it was the street."),
      banisher("The fire is out. Once nobody fed the oven, the train rolled to a stop by itself."),
      sayed("My legs are shaking. That's good, isn't it? They're asking for something again. They had stopped asking."),
      sayed("I'm going to tell my wife there never was a kerb. Then I'll lie down before she can answer."),
      sayed("It's funny what you notice standing still. That student on the bench by the river hasn't turned a page all night."),
    ],
    left: [
      sayed("You're back! I didn't move, not one step. I want that written down somewhere."),
      banisher("I got off early. The train is still running, and I'd like to catch it again."),
      sayed("My ten minutes aren't up. Yes, go back in. I'm getting good at standing still."),
    ],
  },
  again: [
    sayed("Yes, I know, I'm walking. Say the word and I'll stop. Ten minutes, like a lamp post. Better looking, though."),
    banisher("Then stop right here, Sayed. I'll go in."),
  ],
  healed: [
    sayed("I told my wife about the kerb. She hit me with a slipper, then wouldn't let go of me or the slipper."),
    sayed("The second round goes to the baker's nephew now. I'm finishing this one, and I'm walking it. Let him run."),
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
    narrator("At the edge of the ahwa, an old man in a rust-brown cardigan studies a backgammon board set for two. One chair is empty."),
    kamal("Ah, a visitor! Welcome. Only not that chair, if you please. Pull one from the next table."),
    banisher("Thank you, Ustaz, I prefer to stand. The waiter says you outlast his kettle every night."),
    kamal("So the boy gossips now! And does he say I sit here hiding from my pillow?"),
    banisher("He says a good man hasn't slept in weeks. That's my work: I enter bad dreams so their owners don't have to."),
    kamal("A man who enters dreams! Unusual. But thirty-six years teaching geography taught me to like unusual things. Speak."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens when you try to sleep?",
      answer: [
        kamal("Nothing dramatic. No monsters. Only my old classroom on the third floor, smelling of chalk and river damp."),
        kamal("I open the register for the morning roll. Forty names, and not one boy answers. Not a cough, not a chair scraping."),
        kamal("Then my finger reaches the bottom, where the teacher signs his name. The page is completely blank."),
      ],
    },
    {
      id: "family",
      ask: "Does your family know?",
      answer: [
        kamal("Heaven forbid! Tariq is in Munich, Nadia in Toronto, with babies and winter to worry about. They call every Friday at eight."),
        kamal("What would I tell them? That their father sits by the Nile listening for footsteps? No. I tell them I sleep like a stone."),
        banisher("That's a heavy lie to carry every Friday, Ustaz."),
        kamal("Lighter than hearing them worry across an ocean. Though a stone doesn't lie awake naming every bend of the Nile."),
      ],
    },
    {
      id: "help",
      ask: "Who remembers you here?",
      answer: [
        kamal("The waiter, bless his noisy tray. He sets my glass down without asking: two and a half sugars, stirred twice."),
        kamal("Last month on the corniche, a giant with a beard down to his chest clapped my shoulder. Little Mahmoud, class of ninety-eight!"),
        kamal("He named every bend of the river from here to Aswan, right under the streetlamp. Almost made an old fool weep."),
        banisher("A student who still knows his map all these years later is worth more than any register, Ustaz. Hold on to him."),
      ],
    },
  ],
  consent: [
    kamal("Into an old teacher's head? You'll find river deltas and misplaced spectacles, my boy."),
    kamal("Here, take my tea glass. Strange thing: whenever I nod off, it stays full and cold as a stone.", "tea"),
    banisher("Keep your seat under the lamps. Stay awake while I go in and take that empty chair across from you."),
    kamal("Tell me honestly, son. Walking through other people's shadows, doesn't it tire you? You have weary eyes under that hat."),
    banisher("Better my eyes than yours, Ustaz. I know how to shake it off before morning."),
    kamal("Stubborn as a headmaster! Go on, then, before I remember my manners and refuse you."),
  ],
  offer: [
    banisher("Lend me one good memory, Ustaz. I want to hold it from the moment I step inside."),
    kamal("Gladly. Take Mahmoud, who still knows every bend of the river. Or the Friday call, both my children on one line. Choose."),
  ],
  memories: {
    telescope: "Mahmoud's map of the river",
    embrace: "the Friday telephone call",
  },
  waking: {
    won: [
      kamal("Bless my soul! For a moment my head rang like the schoolyard at recess. What a wonderful racket!"),
      banisher("There was someone in that chair the whole time, Ustaz. And your name is written at the bottom of the register."),
      kamal("The silence has lifted right off my chest! Look at me: my eyelids are too heavy even for backgammon."),
      kamal("One thing, my friend. The boy with the tray knows how every soul here takes his tea. Has anyone asked what he wants?"),
      { ...narrator("Somebody at the next table asks for the spare chair. Kamal smiles and waves them over.", "company"), settle: "kamal" },
    ],
    left: [
      kamal("Welcome back, my friend. I listened for my schoolyard the whole time, and heard only the street."),
      banisher("I stepped out into the corridor, Ustaz. The erased street is still there, and I want to go back for it."),
      kamal("Then you are late, not expelled! Go back in, my boy, and no running on the stairs."),
    ],
  },
  again: [
    kamal("Back already? I have been playing both sides of the board, and I am still losing to myself."),
    banisher("Save your luck for a real match, Ustaz. Let me finish my work first."),
  ],
  healed: [
    kamal("Look at me, yawning in the street like a boy in first period. After this glass, I am going straight to bed."),
    kamal("If you ever give up that rule against chairs, come back tomorrow. I will teach you to lose at backgammon properly!"),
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
    narrator("A young pharmacist stands in her doorway, half in the white light of the shop and half in the dark street."),
    mariam("We're open. If you need something, come in out of the damp."),
    mariam("Wait. The blue coat. The stars on the tie. My sister really did write to you."),
    banisher("Twice, Doctora. She said you haven't slept through a morning in months."),
    mariam("She talks too much. Come in. The street is quiet, the kettle is on, and I'm too tired to be proud."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens when you sleep?",
      answer: [
        mariam("I'm back at this counter. Same shelves, same white light, except the queue runs out the door into the dark."),
        mariam("I check a box three times. Name, dose, strength. Then I hand it over, and the label changes in their hand."),
        banisher("Changes to what?"),
        mariam("I never see. They walk out before I can call them back, and I wake up reaching over the glass."),
      ],
    },
    {
      id: "start",
      ask: "When did this start?",
      answer: [
        mariam("October, after a double shift. I gave an old man fifty milligrams instead of twenty-five."),
        mariam("He caught the mistake before he took one. He brought the box back after breakfast and thanked me for fixing it."),
        banisher("So nobody was hurt."),
        mariam("Tell my hands that. I read shampoo bottles twice in the shower now, just to be sure."),
      ],
    },
    {
      id: "help",
      ask: "What helps on a long shift?",
      answer: [
        mariam("My sister's voice notes. Five minutes about her awful cat, and I remember there's a world outside this shop."),
        mariam("And a little boy with a bad fever last winter. He came back in April just to show me how tall he'd grown."),
        banisher("Keep him in mind, Doctora. Good memories do heavy work where I'm going."),
      ],
    },
  ],
  consent: [
    mariam("If you think you can clear my head, try. Take the night keys. I'm always holding them when I doze off.", "keys"),
    banisher("Stay here in the light with the door open. Stay awake, Doctora. I'll go in and face it for you."),
    mariam("Wait. You're going to sleep standing up? At least take the stool behind the counter."),
    banisher("Force of habit. It's easier to wake up sharp on my feet when things get rough in there."),
    mariam("Suit yourself. Go on, before a customer walks in and wonders why we're both staring at my keys."),
  ],
  offer: [
    banisher("Lend me one good memory, Doctora. It will be with me from the first minute inside."),
    mariam("Take the paper stars a boy cut for my window, or my sister's voice note. Five minutes of her and the shop goes quiet. Choose."),
  ],
  memories: {
    nightlight: "the little boy's paper stars",
    sight: "her sister's voice note",
  },
  waking: {
    won: [
      mariam("Wait. The tightness behind my eyes just let go. All at once."),
      banisher("It's done. There was one box left in there, from October: the wrong one. It was waiting for somebody to blame you."),
      mariam("He thanked me. I gave him the wrong dose and he thanked me. There's no shelf for that."),
      banisher("Then it comes off the counter. From now on, the name on the box stays where it belongs."),
      mariam("God, I can actually yawn. Do you know who else is awake? A woman who stands where the ahwa's lights end. Never a word."),
      { ...narrator("She pulls the stool out from behind the counter and, for the first time tonight, sits down.", "sits"), settle: "mariam" },
    ],
    left: [
      mariam("You're back. I held your sleeve the whole time, in case you tipped over."),
      banisher("I stepped out for air. The queue is still in there, Doctora, and they're holding my place."),
      mariam("Of course they gave you a number. All right, go back in. I'll keep the kettle warm."),
    ],
  },
  again: [
    mariam("Still quiet out there. I wiped the counter twice while you were gone, just to keep my hands busy."),
    banisher("Let's give your hands a rest, Doctora. Ready when you are."),
  ],
  healed: [
    mariam("Morning relief takes over at seven. The first thing I'll do is turn off my phone and close the curtains."),
    mariam("Sure I can't pour you tea before you go? It's the least the pharmacy owes you."),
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
    ummKarim("Not me, son. I sleep fine. It's a woman I know who can't."),
    banisher("What's her name?"),
    ummKarim("What does it matter? A neighbour. Bad knees, big opinions. You wouldn't notice her."),
    banisher("And does this neighbour go out for lemons at midnight?"),
    ummKarim("She goes out so she won't be home. There. Now ask me about her, and stop looking at me like that."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What does this neighbour dream?",
      answer: [
        ummKarim("She's on the roof, taking in washing that isn't hers. All the roofs have come loose and float like boats."),
        ummKarim("Shutters bang, and behind every one somebody is crying. She turns to look, and they stop. Every time, they stop."),
        banisher("Is anybody up there with her?"),
        ummKarim("The water tank. Fat old thing on iron legs. It heard everything and never said a word. It's full, son. Up to the lid."),
      ],
    },
    {
      id: "wall",
      ask: "Who lived behind the wall?",
      answer: [
        ummKarim("A young wife. Six years living next door. Lovely hair. She borrowed an egg once and brought me back two."),
        ummKarim("At night I could hear her crying through the wall. Not loud. So this woman I know turned up the radio. Good songs, too."),
        banisher("Did she ever knock?"),
        ummKarim("One morning there was a moving van. Then an open door, and a clean square where the carpet had been. No. She never knocked."),
      ],
    },
    {
      id: "boys",
      ask: "What do her boys say?",
      answer: [
        ummKarim("They say, Mama, you can't carry the whole building. They've never carried a bag upstairs, so what do they know?"),
        banisher("Did they ever hear anything?"),
        ummKarim("The youngest did. He was nine. He asked, Mama, who's crying? And I told him to go to sleep, it was the pipes."),
      ],
    },
  ],
  consent: [
    ummKarim("In my kitchen, an answer costs an answer. You look at my dream, and then you owe me one."),
    banisher("Which question do I owe you?"),
    ummKarim("You know which one, son. I'll collect it when you get back."),
    ummKarim("Hold this lemon. There's one at the bottom of my bag every night. I don't need lemons, son. I needed somewhere to walk."),
    banisher("I need a yes, Umm Karim. And I can't take it from a neighbour."),
    ummKarim("Then take it from me. The crying came through my wall. Yes. Go on up, and mind the edge."),
  ],
  offer: [
    banisher("Lend me one good memory, Umm Karim. Something solid, for a roof that won't hold still."),
    ummKarim("The eclipse we watched from my roof, four boys and one pair of dark glasses. Or the day I stopped a bus in the road. Choose."),
  ],
  memories: {
    crescent: "the eclipse on the roof",
    stand: "the bus she stopped",
  },
  waking: {
    won: [
      ummKarim("Listen to that. No radio, and I can stand the quiet."),
      banisher("The tank is empty. You held that water for years. And it was never the pipes you heard."),
      ummKarim("The young wife next door. She left two years ago, and I never knocked. I have her mother's number. What do I say?"),
      banisher("Tell her you heard her."),
      ummKarim("At a decent hour, I will. And now you owe me, son. When did you last lie down?"),
      banisher("I don't remember."),
      ummKarim("Finally, a true answer. Now go and talk to Hamada. That boy says everything on this street except how he feels."),
    ],
    left: [
      ummKarim("There you are. You were swaying, so I put a bag down on each side of you. Don't laugh. It worked."),
      banisher("I came down for a minute. The roofs are still loose up there."),
      ummKarim("Then go back up. I said yes, and I'll say it again. And hold on to something this time."),
    ],
  },
  again: [
    ummKarim("I've unpacked and repacked both bags while you were gone. Twice. These potatoes have seen more of the street than my boys."),
    banisher("I still have your lemon. Shall I go back up?"),
  ],
  healed: [
    ummKarim("I wrote down what I'll say when I call her. All those years, and it came to one line."),
    ummKarim("Now you. There's soup upstairs and it's hot, and that is not a question."),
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
    salma("If you came to tell me to sleep, get in line. Exam at nine, four hundred pages, and I'm on page two."),
    banisher("You were on page two at midnight."),
    salma("It's a very good page."),
    banisher("Which exam hall is it in?"),
    salma("Nobody asks that. They ask if I'm ready. You weren't supposed to ask that."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What do you hear when you close your eyes?",
      answer: [
        salma("Clocks. A whole wall of them, and every one says it's nearly time. I'm at the top of a tower and the only way out is down."),
        salma("Something at the bottom is striking the hour. I run, and it counts faster. It's always almost twelve."),
        banisher("And what happens at twelve?"),
        salma("They all turn to look at me. My mother, my professor, the man who sold me the calculator. I have to say I quit."),
      ],
    },
    {
      id: "hall",
      ask: "When were you last in that hall?",
      answer: [
        salma("March. I failed two papers, so I took a week off to catch up. Then another week to catch up on the first week."),
        salma("In April I took my name off the exam list. It takes four minutes. Nobody even looked up."),
        banisher("And the group chat?"),
        salma("I'm still in it. I send everyone my notes. They call me a lifesaver."),
      ],
    },
    {
      id: "bridges",
      ask: "Why all the bridges?",
      answer: [
        salma("Because I'm good at bridges! That's the stupid part. I just can't build one with a clock on the wall."),
        banisher("Who knows that?"),
        salma("You. And the river. And the river won't tell my mother."),
      ],
    },
  ],
  consent: [
    salma("Wait. Terms. I dropped out in April. My mother still thinks I have an exam at nine, and I'll tell her myself."),
    banisher("I'll go in and meet whatever is striking the hour. What you tell her is still yours to say."),
    salma("That's annoyingly fair."),
    salma("Okay. Yes, go in. Take this. It's my bridge drawing, and it's the only thing in my bag that isn't a lie."),
    banisher("Will it stand?"),
    salma("It's only paper. Go, before I work out how late it is."),
  ],
  offer: [
    banisher("Lend me one good memory, Salma. I have deep pockets."),
    salma("My father's alarm clock. I took it apart and it rang with three parts left over. Or the view from a crane, unhurried. Choose."),
  ],
  memories: {
    toy: "her father's alarm clock",
    sight: "the view from the crane",
  },
  waking: {
    won: [
      salma("It stopped. The counting. I've had it so long I thought it was my heartbeat."),
      banisher("It struck twelve, and then it was over. It's only a bell, Salma. That's all it knows how to do."),
      salma("Then there's no exam at nine. There's breakfast with my mother, and I'm telling her before the eggs."),
      banisher("Would it help if I came along?"),
      salma("In that tie? She'd talk only to the tie."),
      salma("You know who sang at her wedding? Samira. She stands where the ahwa's lights end. She doesn't even hum now."),
    ],
    left: [
      salma("I timed you. Then I made myself stop timing you. That was the hard part."),
      banisher("I came out for a minute. The tower is still counting."),
      salma("Let it count. Go back in. I'm still saying yes, and I'm not going anywhere."),
    ],
  },
  again: [
    salma("I turned the page. Page three. You missed a historic moment."),
    banisher("Save page four for me. Shall I go in?"),
  ],
  healed: [
    salma("I left the group chat. All those messages, and then one small grey line: Salma left. That's all it says."),
    salma("I've started a new bridge. No professor, no marks. I just want to see if it stands."),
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
    idris("Since the spring. I tell everyone it's a remarkable calm. I tell it so well that people stopped asking."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What does the river do at night?",
      answer: [
        idris("It rises. I'm on an iron bridge I don't recognize, the lamps are going out behind me, and something is swimming beside me."),
        idris("It never hurries. I hear water running off it when it lifts its head. It wants to see if I'll look."),
        banisher("Do you?"),
        idris("Fifty years I've told passengers the river is my oldest friend. And I look at my shoes."),
      ],
    },
    {
      id: "spring",
      ask: "What happened in the spring?",
      answer: [
        idris("A gust. An ordinary one. I had a family aboard, the boom swung across, and my hands stayed where they were."),
        idris("Their boy took the tiller from me. Eleven or twelve years old. He turned the boat as if he'd been born on it."),
        banisher("So nobody was hurt."),
        idris("Nobody. They clapped. They thought I was letting him steer."),
      ],
    },
    {
      id: "boat",
      ask: "Who looks after the boat?",
      answer: [
        idris("I do. I oil her, patch her, tie her with the same knot. There's no better boat on this river that never goes anywhere."),
        banisher("What does she make of it?"),
        idris("When the wind rises, she pulls at the rope. I tell her she's imagining it."),
      ],
    },
  ],
  consent: [
    idris("You want to go where I won't. Is that courage, my friend, or do you simply not know better?"),
    banisher("It isn't my river. That makes it easier."),
    idris("So a stranger's hands are steady. Well. Mine were, until the spring."),
    idris("Then yes. Here, take this end of the rope. I'll hold the other. If it pulls, I'll pull back."),
    banisher("And if it pulls hard?"),
    idris("Then we'll both find out about my hands."),
  ],
  offer: [
    banisher("Lend me one good memory, Rayyis. One that still floats."),
    idris("The stars my father steered by, each one leading to the next. Or the night our net came up full, then full again. Choose."),
  ],
  memories: {
    telescope: "his father's stars",
    collapse: "the net that filled twice",
  },
  waking: {
    won: [
      idris("It pulled! Did you feel that? It pulled like a bull, and I held on. Look at my hands."),
      banisher("I saw it come out of the water, Rayyis. It's only a big, tired animal far from home."),
      idris("And I never once looked. Fifty years a captain, and I mistook it for the river."),
      idris("There's wind. Of course there's wind; there has been all night. I'm taking her across before I talk myself out of it."),
      idris("Do me a favor. When a boat leaves, don't watch the boat. Watch the waiter, Hamada."),
    ],
    left: [
      idris("The rope went slack, so I reeled it in. Here you are. Good."),
      banisher("It's still out there, Rayyis. It still wants to see if anyone will look. I want to go back."),
      idris("Then go with my yes. I have my end. I haven't let go of it once."),
    ],
  },
  again: [
    idris("I've coiled this rope four times. It hasn't worked this hard since the spring."),
    banisher("Give me my end, Rayyis, and I'll go in."),
  ],
  healed: [
    idris("Across and back, with the lamps lying on the water. My knees shook the whole way, and she sailed anyway."),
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
    hamada("Coming! Basha, one second, I was going to say... Coming! What was I saying?"),
    banisher("You never got to the end of it."),
    hamada("That's the job! They call, I come. If they all stopped at once, I think I'd fall over like an empty coat."),
    banisher("What were you going to say?"),
    hamada("Nobody has ever waited to hear it. Ask me something. Quick, before table four calls again."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What do you dream about?",
      answer: [
        hamada("I dream I'm small. A toy on somebody's table, under a clock as big as the moon."),
        hamada("It ticks, and every toy I pass wakes up and wants something. I go round and round and never reach the door."),
        banisher("Who is making it all move?"),
        hamada("I looked up once. Strings, basha. Up and up and up, and nobody holding them. That's worse, isn't it?"),
      ],
    },
    {
      id: "leave",
      ask: "Where would you go?",
      answer: [
        hamada("Alexandria! My cousin's friend has a kitchen there, a real one, right on the sea. He said to come whenever I like."),
        banisher("When was that?"),
        hamada("Two summers ago. I told the whole ahwa. They all said, good for you, Hamada, and ordered two more teas."),
      ],
    },
    {
      id: "glass",
      ask: "Where does the sixth glass go?",
      answer: [
        hamada("You noticed? Six go out and five come back every night. I joke that they end up on window sills. Nobody checks."),
        hamada("I take the sixth up to my room. I sit on the bed and drink one tea that nobody ordered."),
        banisher("How is it?"),
        hamada("Cold by then. But it's mine."),
      ],
    },
  ],
  consent: [
    hamada("Yes! Of course, yes, whatever you need, basha."),
    banisher("No. That's the yes you give everyone. I need one you could have refused."),
    hamada("I... You can do that? You can hand a yes back?"),
    narrator("Somebody at the back calls Hamada. He hears it. He stays where he is."),
    hamada("Yes. That one was mine. And take this ticket. It's been in my apron so long it's gone soft."),
    banisher("It has never been clipped."),
    hamada("No. Go in, basha. Quick, before I'm useful again."),
  ],
  offer: [
    banisher("Lend me one good memory, Hamada. Not one of theirs. One of yours."),
    hamada("The café with mirrors on every wall. One lamp, a hundred lights. Or my mother's winter coat, both of us under it. Choose."),
  ],
  memories: {
    mirror: "the café of mirrors",
    blanket: "his mother's winter coat",
  },
  waking: {
    won: [
      hamada("Somebody is calling me, and my feet are staying right here. Look at them, basha. They're just feet."),
      banisher("I cut every string, and it still ran. Habit does that. I stayed until it stopped."),
      hamada("I'm going to Alexandria, to a kitchen by the sea. There, I said it, and nobody dropped anything."),
      hamada("First train, seven o'clock. Don't tell the Ustaz. He'll draw me a map."),
      hamada("Can I say one more, now that I've started? You stand the way I stood, basha. Like you're waiting for someone to call your name."),
    ],
    left: [
      hamada("You're back! Nobody got any tea, basha. And nobody died of it."),
      banisher("I set the tray down for a minute. It's still dancing in there, and nobody has told it to stop."),
      hamada("Then go back in. And that was a yes on purpose. Did you notice?"),
    ],
  },
  again: [
    hamada("A man asked for sugar, and I pointed at it. With my finger, basha. I pointed."),
    banisher("Steady. One thing at a time. Shall I go in?"),
  ],
  healed: [
    hamada("I told the owner. He asked who would remember how everyone takes their tea. I said, they will."),
    hamada("If you're ever in Alexandria, ask for the kitchen by the sea. I'll keep you a chair, and you can stand next to it."),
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
    banisher("They told me you had lost your voice."),
    samira("Yes. That's what they tell people."),
    narrator("She speaks in a whisper, yet it reaches the last table. She knows exactly where to place it."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What's on the stage?",
      answer: [
        samira("My gown. It's singing."),
        samira("Every seat is full. A chair scrapes, and they all lean forward. I'm in the last row, in my coat."),
        banisher("Who is wearing the gown?"),
        samira("Nobody. They haven't noticed. She's very good."),
      ],
    },
    {
      id: "song",
      ask: "When did you last sing?",
      answer: [
        samira("A wedding last winter. Six hundred guests. I stopped in the middle of a line."),
        banisher("What did they do?"),
        samira("They clapped. The band played on, so they clapped along. Nobody noticed I had stopped."),
      ],
    },
    {
      id: "why",
      ask: "Did anybody ask you why?",
      answer: [
        samira("They ask how. How did it happen, how long will it last, how sad."),
        samira("You're the first to ask the other question."),
        banisher("Then why?"),
        samira("Twenty-five years singing at other people's weddings. I wanted to see if anyone would look for me when I stopped."),
      ],
    },
  ],
  consent: [
    samira("No."),
    banisher("All right."),
    narrator("He doesn't argue, and he doesn't leave. On the ahwa's radio, one whole song plays."),
    samira("You didn't ask me again."),
    banisher("You had answered."),
    samira("I had. Now I have a different answer. Yes. Go and look."),
    samira("Take this string. It broke at the last wedding I sang, the moment I stopped. Nobody heard that either."),
  ],
  offer: [
    banisher("Lend me one good memory, Samira. As loud as you like."),
    samira("The wedding where they threw silver coins by the handful, like rain. Or the storm that took the lights, while I sang. Choose."),
  ],
  memories: {
    crescent: "the rain of silver coins",
    angel: "the wedding in the storm",
  },
  waking: {
    won: [
      samira("It's quiet in there. The good kind."),
      banisher("The voice in that gown was beautiful, Samira. It just wasn't yours anymore."),
      samira("I don't want hers back."),
      banisher("Nobody is asking you to take it."),
      on("samira", narrator("She hums one low line to nobody. Then she stops, because she feels like stopping.")),
      samira("Everyone will want to know how you do this. So I'll ask the other question. Why do you?"),
    ],
    left: [
      samira("You were humming when you came back. You're flat."),
      banisher("I left before the last note. The stage is still lit."),
      samira("Then go back in. Yes. You heard me the first time."),
    ],
  },
  again: [
    samira("The radio played one of my old songs. Nobody turned around."),
    banisher("I would have. Shall I go in?"),
  ],
  healed: [
    samira("A girl from the ahwa wants me to sing at her wedding. I said, first ask me why I stopped. She put down her tea and asked."),
    samira("I tried a song on the cat by the wall. She walked out in the middle of it. I finished anyway."),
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
    banisher("There's always somebody who needs me awake."),
    esmat("Not tonight. You saw to that. All eight of them can sleep now. I asked them myself, and every one asked when you would."),
    esmat("They're on their way here. So, son, you ask everyone else. Until they arrive, I am asking you."),
  ],
  questions: [
    {
      id: "dream",
      ask: "There's a house I keep dreaming about.",
      answer: [
        banisher("It has no windows. I bricked them up myself. Every dream I take from somebody gets a room there, and I lock the door."),
        banisher("It breathes. Some nights I hear its shutters from across a street. At the very bottom there is a bed, nailed shut."),
        esmat("Who is in the bed?"),
        banisher("I've never gone down to look. I can face anyone's nightmare but my own, Sitt Esmat."),
      ],
    },
    {
      id: "shake",
      ask: "I told them I shake it off before morning.",
      answer: [
        esmat("And do you?"),
        banisher("No. They hand me the dream, they yawn, they go home. I keep it. I'm carrying eight from tonight."),
        esmat("My husband carried sacks. He never once said heavy. I heard it in his breathing on the stairs."),
        esmat("I hear you on my stairs, son. Up to light the lamp, and straight down again."),
      ],
    },
    {
      id: "chairs",
      ask: "I don't sit down.",
      answer: [
        esmat("I had noticed. I own eleven chairs."),
        banisher("If I sit, I sleep. And when somebody sleeps, somebody else should stay awake. That's my whole trade: one goes in, one stays."),
        esmat("And who stays awake for you?"),
        banisher("That's why I don't sit down."),
      ],
    },
  ],
  consent: [
    esmat("That's what you say to the others. Ask me the other thing, son."),
    banisher("Would you stay? Until I wake up?"),
    esmat("There. Eleven months, and it's the first thing you've ever asked me for."),
    narrator("Footsteps come down Nile Street. One pair, then another. Eight in all, and nobody mentions the hour."),
    esmat("There are flour sacks in Idris's boat and a lamp on its mast. This blanket is yours. I've brought it over every night."),
    esmat("Now do it the way you do for them. Whose dream is this, and does he say yes?"),
    banisher("Mine. And yes."),
    over("entry_esmat", narrator("He takes off his hat. He looks at the boat for a long time. Then he lies down.")),
  ],
  offer: [
    over("entry_esmat", banisher("This is where I ask for one good memory. I've only ever carried other people's.")),
    esmat("Then take one of your own. The lamp Idris hung, so there is one on each bank. Or the eight who came tonight. Choose."),
  ],
  memories: {
    lamplighter: "the lamp Idris hung",
    embrace: "the eight who came",
  },
  waking: {
    won: [
      over("entry_esmat", narrator("He opens his eyes. He is still lying down, and somebody has tucked the blanket around him.")),
      banisher("There was something under the bed, Sitt Esmat. It had a lamp. It was keeping watch. It had been awake as long as I have."),
      esmat("Then it can rest now. Close your eyes again, son. This one is only sleep."),
    ],
    left: [
      over("entry_esmat", esmat("I'm here. You reached out, so I took your hand.")),
      banisher("I came up for air. I'm not finished down there yet."),
      esmat("It will keep, and so will we. Nobody has gone home. The Ustaz is explaining the stars to the cat."),
      banisher("Then yes. Once more. If you're staying."),
      esmat("Lie back, son. You don't have to ask twice."),
    ],
  },
  again: [
    esmat("The boat is here, the blanket is here, and so are we. I can hold a blanket for a long time."),
    banisher("I know. Eleven months."),
  ],
  healed: [
    esmat("Your window is dark. I looked across twice, and then I let it be."),
    esmat("And I'll finally have sheets to change. You have no idea, son. It's the best news I've had all year."),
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
    over("town_night", narrator("Midnight by the river. Most of the lamps on Nile Street are out, and nobody on the street is asleep.")),
    narrator("A man in a blue coat walks along the corniche. He passes two benches without slowing down."),
    over("scene_chair", hamada("Basha! Last free chair in town. Sit down before somebody with manners takes it.")),
    banisher("I'll stand, thank you."),
    hamada("At midnight? Nobody stands at this hour unless they're working."),
    banisher("I am. I step into bad dreams, so the people who have them don't have to. Only if they say yes."),
    hamada("Then forget your bed! The Ustaz outlasts my kettle, the pharmacy light never goes off, and Sayed walked into my awning."),
    banisher("And you?"),
    hamada("Me? I'm working too. So answer me this, basha: when it's your turn to sleep, who steps in for you?"),
  ],
  acts: {
    2: [
      over("scene_question", narrator("Three people on Nile Street can sleep now. A woman with two full shopping bags is standing in his way.")),
      ummKarim("So it's you. The bread man stood still to wish me good night, and the pharmacist yawned in my face. It was lovely."),
      banisher("They did the hard part. They both said yes."),
      ummKarim("Hm. Turn around. Not one crease behind the knees. When did you last lie down, son?"),
      banisher("It's been a busy night."),
      ummKarim("I asked my four boys about one broken window. That answer was just as short, and just as false."),
      banisher("Who else is still awake?"),
      ummKarim("He changes the subject! Salma, on her bench. Idris, who blames the wind. And some woman who went out for lemons."),
    ],
    3: [
      over("scene_window", narrator("Rayyis Idris is leaning on the river wall. On the far bank, every window is dark except one.")),
      idris("I took her across and back tonight. From the middle of the river you can see that bank clearly."),
      idris("One lamp. Nobody ever moves behind it. It has burned like that every night I've stood here. Whose do you think it is?"),
      banisher("Mine."),
      idris("Ah. And who is at home?"),
      banisher("Nobody. If a window is dark, people ask. If it's lit, they assume you're reading."),
      idris("My friend, I sold this whole street a false calm since spring. I know a good excuse when I see one from the water."),
      banisher("Two more people on this street still can't sleep, Rayyis."),
      idris("Three. But see to those two first. Hamada won't put down his tray, and Samira hasn't sung since last winter."),
    ],
    4: [
      river(0, narrator("The last of the night on the corniche. Behind him, Nile Street is quiet at last. He is still walking.")),
      river(1, mariam("There you are! It's finally quiet, so I locked up and met the Ustaz packing up his board. We brought you tea.", "glasses")),
      river(2, kamal("Three glasses! Mine, hers, and one cooling on the wall for the man who has refused every chair in my ahwa.")),
      river(3, mariam("Drink it while it's hot. Then tell me where you sleep, because my sister doesn't know either. I asked her.")),
      river(4, banisher("I close my eyes in other people's dreams, Doctora. It comes to the same thing.")),
      river(5, kamal("You told me you shake it off before morning. I graded papers for thirty-six years, my friend. I know a copied answer.")),
      river(6, narrator("Their footsteps fade up the side street. Alone by the wall, he looks across at one lit window.", "farewell")),
      over("scene_steps", narrator("On the river steps, an old woman with a ring of keys is holding a folded blanket.")),
      esmat("Eleven months you've paid rent for that room across the river, son. The one with the lamp."),
      banisher("Is something wrong with it, Sitt Esmat?"),
      esmat("I go up every morning to change the sheets. I have never once had to change the sheets."),
    ],
  },
  ending: [
    over("scene_watch", narrator("First light. A felucca tugs gently at its rope. Eight people and a landlady are sitting on the river steps.")),
    hamada("If anybody wants tea, want it quietly. My train leaves at seven, and I'm not going until he's properly asleep."),
    salma("He is asleep. In for four, out for three. I've been counting. The good kind of counting."),
    mariam("He's fine. I checked. Once."),
    over("scene_breakfast", sayed("There's bread, all forty loaves. Help yourselves. I'm eating mine sitting down.", "sits")),
    ummKarim("Save some for him. He's eating when he wakes, and nobody is to let him say he manages."),
    idris("No wind at all this morning. And this time it's true."),
    narrator("Samira hums a song, very low, from beginning to end. Everyone hears it. Nobody claps."),
    kamal("Let me call the register, softly. Ten names this morning, and every one of them present."),
    esmat("Then somebody should see to that lamp. It's morning."),
    over("scene_lamp_out", narrator("Across the river, in the one lit window, the lamp burns down and goes out. Nobody asks whose it was.")),
  ],
};
