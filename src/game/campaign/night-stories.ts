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
    sayed("Mind your head! Forty loaves coming through. If you want a word, walk with me."),
    banisher("You've skinned both knees, Sayed."),
    sayed("I tripped on a kerb. That's what I told my wife."),
    banisher("Hamada saw you walk into his awning. Were you asleep on your feet?"),
    sayed("Yes. Since the rent went up, I barely sleep. Beans cost twice what they did. My pay hasn't changed."),
    sayed("One bread round used to feed my kids. Now I do two. Last night my little girl licked the pot clean."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What do you dream on your rounds?",
      answer: [
        sayed("I'm on a train with forty loaves. My kids are in the last carriage. There's a hungry old oven up front."),
        sayed("I throw a loaf in the oven to get us home. The fare goes up. Two loaves. Four. We pick up speed. Trunks crash down."),
        banisher("And if you stop throwing?"),
        sayed("The fire dies and the train stops. My little girl calls, 'Baba, what's for supper?' All I've got left is ash."),
      ],
    },
    {
      id: "kerb",
      ask: "Did you really trip on a kerb?",
      answer: [
        sayed("No. That was another time I fell asleep. I came to on my knees in the road, a hand's width from a microbus."),
        sayed("First thing I did was count the loaves. Would you believe that?"),
        banisher("You'd have to pay for any you lost?"),
        sayed("Every one. I got to forty before I thought to check if I could stand."),
      ],
    },
    {
      id: "rounds",
      ask: "When did you take the second round?",
      answer: [
        sayed("When I had to put the eggs back at the grocer's. My son said, 'It's all right, Baba. I don't like them anymore.'"),
        banisher("How much sleep do you get between rounds?"),
        sayed("An hour, if I'm lucky. I spend most of it working out how to split two eggs three ways."),
      ],
    },
  ],
  consent: [
    sayed("No, I can't stop here. If the bread's cold when I deliver it, the baker docks my pay."),
    banisher("How long can you spare?"),
    sayed("Ten minutes. Any longer and you're buying forty loaves."),
    sayed("Hold this heel for me. My little girl likes the crust. In my dream I burn her supper to keep a train moving."),
    banisher("Keep watch for me. Can I go in and stop the train?"),
    sayed("Yes. Nine minutes now. Go!"),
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
      sayed("So quiet. I've had wheels going round in my head for months. I thought it was the street."),
      banisher("I let the fire go out before the last loaf went in. The train stopped."),
      sayed("Can I have that heel back? I keep thinking I've burnt it."),
      sayed("Still warm. I'll take it home and tell my wife the truth. I fell asleep crossing the road. There was no kerb."),
      sayed("See that girl studying by the river? I passed her twice tonight. She hasn't turned a page."),
    ],
    left: [
      sayed("You're back! I didn't move, not one step. I want that written down somewhere."),
      banisher("I got off early. The train is still running, and I'd like to catch it again."),
      sayed("Take another ten minutes. I'll tell the baker you held me up. Big fellow, blue coat. Very threatening."),
    ],
  },
  again: [
    sayed("Yes, I know, I'm walking. Say the word and I'll stop. Ten minutes, like a lamp post. Better looking, though."),
    banisher("Then stop right here, Sayed. I'll go in."),
  ],
  healed: [
    sayed("I rang my wife. She'd already packed me a supper. I'd been skipping mine so the kids could have more."),
    sayed("She said, 'How do you expect to carry forty loaves on an empty stomach?' Fair question."),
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
    narrator("An old man at the ahwa sets out the pieces for backgammon. He straightens the chair opposite him."),
    kamal("Welcome, my boy. Would you mind leaving that chair free? I'm expecting a former pupil."),
    banisher("How long have you been waiting for him, Ustaz?"),
    kamal("He promised me a game on my sixty-fourth birthday. That was a week ago. One must allow for traffic."),
    banisher("Is that why you're still here at this hour?"),
    kamal("It's the dreams. They started when I visited my old school. Thirty-six years I taught there. The porter asked if I was lost."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens when you try to sleep?",
      answer: [
        kamal("I'm back in my old classroom. Forty empty seats. I can hear the boys whispering, just as they did before I came in."),
        kamal("I open the register and call the roll. Nobody answers. Then one boy whispers, 'Who is that old man?'"),
        kamal("The names vanish under my finger. I get to the bottom to sign, and for the life of me I can't remember my own."),
      ],
    },
    {
      id: "family",
      ask: "Have you told your family about the dreams?",
      answer: [
        kamal("I haven't told my children. Tariq's in Munich, Nadia's in Toronto. They used to ring me together on Fridays at eight."),
        kamal("This Friday I put the phone beside my plate. At ten I took it to the bathroom with me."),
        banisher("Did they ring?"),
        kamal("A photograph in the morning. My grandson had lost a tooth. I used to get a call the minute one came loose."),
      ],
    },
    {
      id: "help",
      ask: "Who remembers you here?",
      answer: [
        kamal("Hamada. Two and a half sugars, stirred twice. He remembers the half."),
        kamal("And Mahmoud, class of ninety-eight. He stopped me here last week. Recited every bend of the Nile down to Aswan."),
        kamal("He even remembered my birthday. Promised me a game. That's why that empty chair bothers me so much."),
        banisher("He remembered the river. He knew who taught him, too."),
      ],
    },
  ],
  consent: [
    kamal("A missed birthday I can forgive. It's growing old that scares me. First the town forgets you, then your pupils. Then your children."),
    kamal("Take my tea glass. Every night I stand before forty empty seats and watch the names vanish from my school register.", "tea"),
    banisher("You'll be awake, Ustaz. I'll take the register for you tonight."),
    kamal("Tell me honestly, son. Walking through other people's shadows, doesn't it tire you? You have weary eyes under that hat."),
    banisher("Better my eyes than yours, Ustaz. I know how to shake it off before morning."),
    kamal("Stubborn as a headmaster! Go on, then, before I remember my manners and refuse you."),
  ],
  offer: [
    banisher("Lend me one good memory, Ustaz. I want to hold it from the moment I step inside."),
    kamal("Mahmoud, my pupil, reciting the bends of the Nile. Or a Friday when both my children rang at once. Which shall it be?"),
  ],
  memories: {
    telescope: "Mahmoud's map of the river",
    embrace: "the Friday telephone call",
  },
  waking: {
    won: [
      kamal("Good heavens. Did you hear that racket? I used to spend half my day trying to get those boys to be quiet."),
      banisher("I found your name at the bottom of the register. When I read it out, forty boys stood up to greet you."),
      kamal("I think I'll ring my children tomorrow. I'm rather tired of waiting for the telephone to remember me."),
      kamal("And there's Hamada, who knows how every one of us takes his tea. Has anyone ever asked what he wants?"),
      { ...narrator("Somebody at the next table asks for the spare chair. Kamal smiles and waves them over.", "company"), settle: "kamal" },
    ],
    left: [
      kamal("Welcome back, my friend. I listened for my schoolyard the whole time, and heard only the street."),
      banisher("I stepped outside for a minute. The names in your register are still fading. I'd like to go back."),
      kamal("Then you are late, not expelled! Go back in, my boy, and no running on the stairs."),
    ],
  },
  again: [
    kamal("Back already? I have been playing both sides of the board, and I am still losing to myself."),
    banisher("Save your luck for a real match, Ustaz. Let me finish my work first."),
  ],
  healed: [
    kamal("I've sent my absent pupil a summons. 'Report to the backgammon board tomorrow at seven. Bring a note from your mother.'"),
    kamal("And if he can't come, the seat's yours. I'll even let you play standing up."),
  ],
});

const PHARMACY: NightStory = withGifts({
  level: "pharmacy",
  who: "mariam",
  name: "Mariam Adel",
  role: "Night-shift pharmacist, 29",
  place: "The all-night pharmacy",
  keepsake: "the night keys",
  rumour: "She checks every label three times. Twice tonight she's picked up the phone before it rang.",
  opening: [
    narrator("In the pharmacy doorway, Mariam keeps lifting the phone to her ear. Nobody's calling."),
    mariam("You heard that ring, didn't you?"),
    banisher("No. I'm here because your sister wrote to me. She says you're afraid to sleep."),
    mariam("Last October I gave a patient twice the dose his doctor prescribed. It made him so ill he spent three nights in hospital."),
    mariam("He's home now. But every time I shut my eyes I hear his daughter ringing the shop again."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens when you sleep?",
      answer: [
        mariam("There's a queue of people without faces at my counter. I know him by his hands. He has a burn on one thumb."),
        mariam("I check his medicine three times. It's right. The second I let go, the label starts to change."),
        banisher("Changes to what?"),
        mariam("The dose keeps doubling. I reach for the box and he's gone. The phone rings. His daughter says, 'What did you give him?'"),
      ],
    },
    {
      id: "start",
      ask: "What happened to your patient?",
      answer: [
        mariam("He came in at the end of my second shift. I picked up the stronger box. He even asked me if the tablets had changed."),
        mariam("I told him they were fine. He took one at breakfast and collapsed. His daughter called from the hospital."),
        banisher("Did you speak to him afterwards?"),
        mariam("Yes. I told him what I'd done. I filed the report, too. He sends his daughter across town for his medicine now."),
      ],
    },
    {
      id: "help",
      ask: "What helps on a long shift?",
      answer: [
        mariam("My sister sends voice notes about her awful cat. Sometimes I play them just to hear a different voice on the phone."),
        mariam("And there's a boy who came in with a fever. He came back in April to show me how tall he'd grown. Made those paper stars."),
        banisher("Keep him in mind, Doctora. Good memories do heavy work where I'm going."),
      ],
    },
  ],
  consent: [
    mariam("Yes. Take the keys. In my dream that patient's always first in the queue. I never get his medicine back in time.", "keys"),
    banisher("Stay awake and keep watch, Doctora. I'll sleep right here on my feet."),
    mariam("You're going to sleep standing up? There's a perfectly good stool behind the counter."),
    banisher("I need to wake up quickly."),
    mariam("So do I. That's why I never sit on it."),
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
      mariam("The phone rang just now. A woman wanted to know if we still have baby milk."),
      banisher("You answered it."),
      mariam("I did. I nearly cried when she asked the price."),
      banisher("How much longer are you on duty?"),
      mariam("I'm nearly done. They asked me to cover the next shift too. For once I said no."),
      { ...narrator("She pulls the stool out from behind the counter and, for the first time tonight, sits down.", "sits"), settle: "mariam" },
    ],
    left: [
      mariam("You're back. I held your sleeve the whole time, in case you tipped over."),
      banisher("I stepped out for air. The queue is still in there, Doctora, and they're holding my place."),
      mariam("I'll watch you while you go back in. If you start to tip again, I'm getting that stool."),
    ],
  },
  again: [
    mariam("Still quiet out there. I wiped the counter twice while you were gone, just to keep my hands busy."),
    banisher("Let's give your hands a rest, Doctora. Ready when you are."),
  ],
  healed: [
    mariam("For three mornings I rang the ward to ask how he was. On the fourth I got halfway through dialling before I remembered."),
    mariam("He'd gone home. Next time a patient asks if their tablets have changed, we'll sit down and check together."),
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
    ummKarim("If I tell you something about a neighbour, will it stay between us?"),
    banisher("Of course. What's keeping her awake?"),
    ummKarim("The crying next door. Her youngest boy heard it too. He was nine. She told him it was the pipes."),
    banisher("Who was crying?"),
    ummKarim("A young woman in the next flat. Six years my neighbour listened to her cry. Never once did she knock."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What does this neighbour dream?",
      answer: [
        ummKarim("She's taking in washing on the roof. The roofs are drifting apart. She's got the young woman's clothes in her arms."),
        ummKarim("The shutters bang. That same crying behind every one. When she turns to look, it stops."),
        banisher("Where does it go?"),
        ummKarim("Into the water tank. It's full to the lid. Then her little boy knocks from inside. 'Mama? Tell me it's the pipes.'"),
      ],
    },
    {
      id: "wall",
      ask: "What was the young woman like?",
      answer: [
        ummKarim("Lovely hair. She'd borrow an egg and bring back two. Always two."),
        ummKarim("One night she asked my neighbour, 'Can you still hear me with the radio up that loud?'"),
        banisher("What did your neighbour say?"),
        ummKarim("That the reception was bad. Next morning a van came. By noon there was just a clean square where the carpet had been."),
      ],
    },
    {
      id: "boys",
      ask: "What do your neighbour's boys say?",
      answer: [
        ummKarim("The older three say, 'Mama, how could you know what went on in that flat?'"),
        banisher("And the youngest?"),
        ummKarim("Yesterday he turned the radio up when a woman started crying on television. Where do you think he learnt that?"),
      ],
    },
  ],
  consent: [
    ummKarim("A bargain, son. I'll answer one last question if you'll answer one of mine."),
    banisher("Fair enough. What's your question?"),
    ummKarim("I'll save it for when you get back. Now, hold out your hand."),
    ummKarim("Take this lemon. I walk all night to avoid that dream. The roof drifts away and my boy knocks from inside the water tank."),
    banisher("Umm Karim. Who told that little boy it was the pipes?"),
    ummKarim("I did. I turned up the radio and let her cry. Yes, son. Go into my dream."),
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
      ummKarim("Listen. The tap's dripping in the bakery. I can hear each drop."),
      banisher("I opened the tank on the roof. There was only water inside. The knocking's stopped."),
      ummKarim("That young woman moved out two years ago. I still have her mother's number. What if the girl doesn't want to speak to me?"),
      banisher("Leave your number with her mother. Let her decide."),
      ummKarim("I can do that. Now, my question. When did you last lie down?"),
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
    banisher("I still have your lemon. Shall I go up?"),
  ],
  healed: [
    ummKarim("I've written down what I'll ask my old neighbour's mother. 'Would you give your daughter my number?' I can manage that."),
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
    salma("Exam at nine. Four hundred pages. I'm on page two. You can do the maths."),
    banisher("You've drawn a bridge all the way across the margin."),
    salma("It's a very good bridge. Mum took extra shifts to pay my fees. She's got a photo of my first one at work."),
    banisher("Why are you studying out here?"),
    salma("Because at home she keeps saying, 'Our first engineer.' I failed two papers in March. I haven't told her."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What do you hear when you close your eyes?",
      answer: [
        salma("Clocks. A whole tower of them. One minute to midnight. That's when Mum gets home from her second shift."),
        salma("Five people wait by the bell below. I run down the stairs. With every stroke I hear my own voice. 'I passed, Mum.'"),
        banisher("And what happens at twelve?"),
        salma("They turn to stare. No faces. I know Mum by her scarf. She asks me how many more shifts she needs to work."),
      ],
    },
    {
      id: "hall",
      ask: "When did you last sit an exam?",
      answer: [
        salma("March. I took a week off to catch up. Then another week to catch up on the first week."),
        salma("In April I took my name off the exam list. It takes four minutes. Nobody even looked up."),
        banisher("Do your classmates know?"),
        salma("No. I still send them my notes. They think I'm sitting the exam at nine. I even told them to get a good night's sleep."),
      ],
    },
    {
      id: "bridges",
      ask: "Why do you draw bridges?",
      answer: [
        salma("Because I'm good at bridges! That's the stupid part. I just can't build one with a clock on the wall."),
        banisher("Have you shown your mother this one?"),
        salma("No. She'd ask what mark I got. I've run out of marks to make up."),
      ],
    },
  ],
  consent: [
    salma("I dropped out in April. Mum thinks I've got an exam at nine. You take the clock tower in my dream. I'll tell her. Deal?"),
    banisher("Deal. Which of us got the easy job?"),
    salma("You did. By a mile."),
    salma("Here. Take the bridge I drew. Go on in."),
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
      salma("Hang on. I can hear my pulse. I'd forgotten how slow it is."),
      banisher("The bell in the tower struck twelve. Then the counting stopped."),
      salma("I'll tell Mum over breakfast. 'Mum, I dropped out.' Four words. I can get through four words before the eggs are done."),
      banisher("Would it help if I came along?"),
      salma("In that tie? She'd spend all morning trying to find you a nicer one."),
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
    salma("I told my classmates I'd left the course. Then I left the group chat. For once, my phone's quiet."),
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
    idris("You've caught me. Last spring I froze at the tiller. A boy had to steer my boat to keep his family safe."),
    banisher("Have you taken her out since?"),
    idris("No. Every night I hear that boy calling from the water. And I know perfectly well he walked ashore."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What does the river do at night?",
      answer: [
        idris("The river rises to the deck of an iron bridge. Behind me the lamps go out, one by one. Something swims alongside."),
        idris("It lifts its head above the rail. Water runs off its horns. In that boy's voice it says, 'Rayyis, take the tiller.'"),
        banisher("Do you look at it?"),
        idris("No. I look at my shoes. His voice gets thick, like he's swallowing water. He keeps asking me to take the tiller."),
      ],
    },
    {
      id: "spring",
      ask: "What happened in the spring?",
      answer: [
        idris("A gust caught the sail. I saw the boom swing towards his little sister. I knew exactly what to do. My hands wouldn't move."),
        idris("Her brother took the tiller. Eleven, maybe twelve. He brought her round just in time."),
        banisher("Was anybody hurt?"),
        idris("No. The parents clapped. They thought I'd given their boy a lesson. I let them thank me for it."),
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
    idris("In my dream a thing in the river calls to me in that boy's voice. You'd walk out on the bridge above it?"),
    banisher("I'd look it in the eye. It's easier for me. I never met the boy."),
    idris("I'd like to help. I used to trust these hands with a boat full of people. Now I wonder if I can hold a rope."),
    idris("Yes, go in. Take this end of the rope. I'll hold the other. If it pulls, I'll pull back."),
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
      banisher("I heard the boy's voice too. It was coming from the thing in the river. It stopped when I looked it in the eye."),
      idris("Funny. I'd forgotten what he said when he stepped ashore. 'Can I steer again tomorrow?'"),
      idris("There's wind enough for a short crossing. I'll take another captain with me."),
      idris("Watch Hamada when a boat leaves. He follows it with his eyes all the way across. I wonder where he'd go."),
    ],
    left: [
      idris("The rope went slack, so I reeled it in. Here you are. Good."),
      banisher("I came out for air. That thing in the river is still calling for you. May I go back?"),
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
    narrator("Hamada sets down five glasses of tea. He keeps the sixth on his tray. Two customers call his name at once."),
    hamada("Coming! Sorry, basha. First time I ever shouted that, I was serving tea at my father's funeral."),
    banisher("How old were you?"),
    hamada("Fourteen. Next morning I put on his apron and took his tables. We needed the money."),
    banisher("And now?"),
    hamada("I'm twenty. I want to leave. But every time I untie his apron I feel his hands behind me, tying it back on."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What do you dream about?",
      answer: [
        hamada("I'm a toy on a table. There's a clock as big as the moon above me. It ticks like the one Dad used to wind."),
        hamada("The toys call for tea. I run for the door. Strings pull tight round my knees and walk me back to the table."),
        banisher("Who's pulling the strings?"),
        hamada("Nobody, basha. I follow them all the way up. Then I hear Dad saying 'Coming!' out of my mouth."),
      ],
    },
    {
      id: "leave",
      ask: "Where would you go?",
      answer: [
        hamada("Alexandria! My cousin found me a kitchen job there two summers ago. The offer's still good. I could send money home."),
        banisher("What's kept you here?"),
        hamada("Mum said I looked just like Dad in his apron. First time I'd seen her smile since we buried him."),
      ],
    },
    {
      id: "glass",
      ask: "Who's the sixth glass for?",
      answer: [
        hamada("It's for Dad. Six years he's been gone and I still pour him one. I take it upstairs after my shift."),
        hamada("I sit on the bed with his tea until it goes cold. Takes about as long as he used to take counting his tips."),
        banisher("Do you drink it?"),
        hamada("Every night. Stone cold, two sugars. I don't even take sugar."),
      ],
    },
  ],
  consent: [
    hamada("Yes! Of course, yes, whatever you need, basha."),
    banisher("No. That's the yes you give everyone. I need one you could have refused."),
    hamada("I... You can do that? You can hand a yes back?"),
    narrator("Somebody at the back calls Hamada. He hears it. He stays where he is."),
    hamada("Yes. Go in. In my dream I'm a puppet. I try to leave and the strings drag me back. Take this ticket, basha."),
    banisher("Alexandria. Two years old and never clipped. How far did you get?"),
    hamada("The platform. Somebody called for tea and I turned round."),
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
      hamada("Somebody just called me. I heard him. I'm still here."),
      banisher("I cut the puppet loose. It took a few more steps, then it stopped."),
      hamada("I'm taking a kitchen job in Alexandria. My cousin found it for me. I'll still send money home."),
      hamada("First train at seven. I'll buy a new ticket. The old one can stay in Dad's apron."),
      hamada("Can I say one more, now that I've started? You stand the way I stood, basha. Like you're waiting for someone to call your name."),
    ],
    left: [
      hamada("You're back! Table four got up and fetched their own tea. I wish you'd seen it."),
      banisher("I needed a minute. The puppet's still dancing in there."),
      hamada("Then go back in. And that was a yes on purpose. Did you notice?"),
    ],
  },
  again: [
    hamada("A man asked for sugar, and I pointed at it. With my finger, basha. I pointed."),
    banisher("Steady. One thing at a time. Shall I go in?"),
  ],
  healed: [
    hamada("I told the owner. He asked who would remember how everyone takes their tea. I said, they will."),
    hamada("I'll take Mum a glass of tea before I go. She can tell me about Dad. I miss hearing about him."),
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
    samira("Everyone brings me honey. They think I lost my voice at a wedding last winter."),
    banisher("What happened?"),
    samira("I stopped singing halfway through a verse. My voice carried on. The band had a recording running the whole time."),
    narrator("She says it so softly that he has to lean closer."),
  ],
  questions: [
    {
      id: "dream",
      ask: "What happens in your dream?",
      answer: [
        samira("My red gown stands onstage. It's singing the line I never finished."),
        samira("I'm in the last row. The whole audience leans in. I try to call out and the high note gets louder."),
        banisher("Who's inside it?"),
        samira("Nobody. When it needs air it takes mine. I wake up with just enough to whisper."),
      ],
    },
    {
      id: "song",
      ask: "What made you stop mid-song?",
      answer: [
        samira("I had to cough. I put the microphone down and heard myself finish the verse. Six hundred guests. Nobody noticed."),
        banisher("Did you know they were playing a recording?"),
        samira("No. Afterwards they said it was insurance. In case I let them down."),
      ],
    },
    {
      id: "why",
      ask: "Did anyone ask why you stopped singing?",
      answer: [
        samira("No. They asked how long I'd be off. The bandleader wanted to know if he could still use my name."),
        samira("Nobody asked why I walked out of that wedding."),
        banisher("Why did you walk out?"),
        samira("For twenty-five years I thought they came to hear me. Then I stood in the car park listening to my own encore."),
      ],
    },
  ],
  consent: [
    samira("No."),
    banisher("All right."),
    narrator("He doesn't argue, and he doesn't leave. On the ahwa's radio, one whole song plays."),
    samira("You didn't ask me again."),
    banisher("You had answered."),
    samira("I've changed my mind. Yes. Go in. Every night my empty gown sings onstage, and every breath it takes comes out of me."),
    samira("Take this qanun string. It broke that night. On the recording, you could still hear it being played."),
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
      samira("Listen to me breathe."),
      banisher("Your gown was singing on that stage. I stayed until it ran out of breath."),
      samira("I'd forgotten what it felt like to take a breath and not have to sing."),
      banisher("We've got time."),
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
    esmat("Before you ask, the rent's paid. It's the bed I want to talk about."),
    banisher("It's a good bed, Sitt Esmat."),
    esmat("How would you know?"),
    banisher("There's always somebody who needs me awake."),
    esmat("Not tonight. You saw to that. All eight of them can sleep now. I asked them myself, and every one asked when you would."),
    esmat("They're on their way here. Until they arrive, son, let me do the listening. Where would you like to start?"),
  ],
  questions: [
    {
      id: "dream",
      ask: "There's a house I keep dreaming about.",
      answer: [
        banisher("I bricked up the windows. Each nightmare I take from someone gets a room. Lately the locks turn from the inside."),
        banisher("The shutters breathe in time with me. At the bottom of the house there's a bed nailed shut. A lamp burns underneath."),
        esmat("Who's in the bed?"),
        banisher("I don't know. I can face anyone's nightmare but my own. Last night I heard my voice down there. 'Don't fall asleep.'"),
      ],
    },
    {
      id: "shake",
      ask: "I told them I shake it off before morning.",
      answer: [
        esmat("And do you?"),
        banisher("No. I keep the nightmares. Eight tonight. Just before I rented your room, I fell asleep in a chair. I woke to a knock."),
        esmat("Who was at the door?"),
        banisher("A boy I'd promised to help. He'd knocked for hours. Before I could apologise he asked, 'Are you angry with me?'"),
      ],
    },
    {
      id: "chairs",
      ask: "I don't sit down.",
      answer: [
        esmat("I had noticed. I own eleven chairs."),
        banisher("If I sit, I'll sleep. Someone could be at my door begging for help and I wouldn't hear them."),
        esmat("And if you shut your eyes for a minute, you think of the person waiting outside?"),
        banisher("That's why I don't sit down."),
      ],
    },
  ],
  consent: [
    esmat("My niece is minding the house tonight. She'll answer the door. What do you need from me, son?"),
    banisher("Would you stay? Until I wake up?"),
    esmat("There. Eleven months you've been under my roof. That's the first time you've asked me for anything. Yes, son."),
    narrator("Footsteps come down Nile Street. One pair, then another. Eight in all, and nobody mentions the hour."),
    esmat("There are flour sacks in Idris's boat and a lamp on its mast. This blanket is yours. I've brought it over every night."),
    esmat("Now do it the way you do for them. Whose dream is this, and does he say yes?"),
    banisher("Mine. And yes."),
    over("entry_esmat", narrator("He takes off his hat. He looks at the boat for a long time. Then he lies down.")),
  ],
  offer: [
    over("entry_esmat", banisher("When I go into someone else's dream, I borrow a good memory. What do I take into my own?")),
    esmat("Then take one of your own. The lamp Idris hung, so there is one on each bank. Or the eight who came tonight. Choose."),
  ],
  memories: {
    lamplighter: "the lamp Idris hung",
    embrace: "the eight who came",
  },
  waking: {
    won: [
      over("entry_esmat", narrator("He opens his eyes. He is still lying down, and somebody has tucked the blanket around him.")),
      banisher("There was a creature under the bed, keeping watch. I told it someone would answer the door. It put its little lamp down."),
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
    hamada("Then you've got work! The Ustaz sits up till dawn, the pharmacy never shuts, and Sayed walked into my awning fast asleep."),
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
      banisher("Nobody. If a window is dark, people think you're asleep. I want them to know they can still knock."),
      idris("And when they knock on that door across the river, my friend, how will you hear them from here?"),
      banisher("I won't. But two people on this bank still need me tonight."),
      idris("Three. But see to those two first. Hamada won't put down his tray, and Samira hasn't sung since last winter."),
    ],
    4: [
      river(0, narrator("The last of the night on the corniche. Behind him, Nile Street is quiet at last. He is still walking.")),
      river(1, mariam("There you are! It's finally quiet, so I locked up and met the Ustaz packing up his board. We brought you tea.", "glasses")),
      river(2, kamal("Three glasses! Mine, hers, and one cooling on the wall for the man who has refused every chair in my ahwa.")),
      river(3, mariam("I've handed over the keys for the night. I've got time to wait for an honest answer. Where do you sleep?")),
      river(4, banisher("I close my eyes in other people's dreams, Doctora. It comes to the same thing.")),
      river(5, kamal("You told me you shake it off before morning. Look at me, son. When did you last wake up rested?")),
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
    ummKarim("I asked the baker for ten and he sent forty! Wrap a few for Sayed's children. Save one for the man in the boat."),
    idris("No wind at all this morning. And this time it's true."),
    narrator("Samira hums a song, very low, from beginning to end. Everyone hears it. Nobody claps."),
    kamal("Let me call the register, softly. Ten names this morning, and every one of them present."),
    esmat("Then somebody should see to that lamp. It's morning."),
    over("scene_lamp_out", narrator("Across the river, in the one lit window, the lamp burns down and goes out. Nobody asks whose it was.")),
  ],
};
