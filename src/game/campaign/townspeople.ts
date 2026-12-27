import type { StoryLine } from "./story";

/** The people who fill the street, and the small talk they make until their own night comes (see `nights.ts`). */

export const TOWNSPERSON_IDS = ["hamada", "umm_karim", "sayed", "salma", "idris", "samira", "esmat"] as const;
export type TownspersonId = (typeof TOWNSPERSON_IDS)[number];

export interface Townsperson {
  name: string;
  /** Short talks, had one after another and then from the start again. */
  chats: readonly (readonly StoryLine[])[];
}

/** They speak first, the banisher may answer, and they have the last word. */
const person = (id: TownspersonId, name: string, chats: readonly (readonly string[])[]): Townsperson => ({
  name,
  chats: chats.map((texts) => texts.map((text, i) => ({ who: i === 1 ? "banisher" : id, text }))),
});

export const TOWNSPEOPLE: Record<TownspersonId, Townsperson> = {
  hamada: person("hamada", "Hamada", [
    [
      "Still on your feet, basha? Tea, coffee, or the coffee I only make for people who look as tired as you?",
      "Nothing yet. I only drink standing up.",
      "Then we're the same, basha. I'll keep the water hot.",
    ],
    [
      "Six glasses went out and five came back. Every night this street owes me a glass.",
      "Try the window sills.",
      "The window sills! Basha, have you worked in a café?",
    ],
    [
      "Mint tea, three sugars, back table. Don't talk to me, I'm carrying numbers.",
      "Mint tea, three sugars, back table.",
      "See? You'd last a week here.",
    ],
    ["Everybody tells me this town is asleep. And where do they come to tell me that? Here, at midnight, ordering tea."],
  ]),
  umm_karim: person("umm_karim", "Umm Karim", [
    [
      "Good evening, son. You should see what the grocer charges for tomatoes, and he calls me sister while he weighs them.",
      "Can I carry one of those for you?",
      "These? I raised four boys. This is a light evening.",
    ],
    [
      "I went down for lemons and came back with two full bags. Nobody comes home with only lemons.",
      "Did you get the lemons?",
      "Oh, for heaven's sake. Walk on, son. I have to go back.",
    ],
    [
      "You're too thin under that coat. Who cooks for you?",
      "I manage.",
      "Nobody, then. Eat something hot tonight, and don't argue with me.",
    ],
    ["In this street somebody is always awake. You learn to walk quietly and mind your own window."],
  ]),
  sayed: person("sayed", "Sayed", [
    [
      "Careful, careful! Hot bread up here, and I can't see my own feet.",
      "You're clear on the left.",
      "Bless you. Every street needs a man like you on the corner.",
    ],
    [
      "Forty loaves for the koshary shop, forty for the ahwa, and I'm hungry the whole way.",
      "And you never take one?",
      "The baker counts to forty. I count to thirty-nine.",
    ],
    [
      "Ten years carrying bread on my head. My wife says I even sleep standing straight.",
      "Do you sleep well?",
      "Like a sack of flour. Why? Do I look tired?",
    ],
    ["Night bread is the best bread. By morning it's only breakfast."],
  ]),
  salma: person("salma", "Salma", [
    [
      "Sorry, one second. We have an exam at nine and nobody in the group chat has slept.",
      "Put the phone down and you might.",
      "You sound like my mother. She doesn't have the tie, though.",
    ],
    [
      "I study better out here. At home the fridge keeps calling my name.",
      "And the river doesn't?",
      "The river doesn't have leftovers.",
    ],
    [
      "Is that a real trench coat? Here? On this street?",
      "It has deep pockets.",
      "Fair enough. Mine are full of receipts.",
    ],
    ["Third bridge I've designed this week. The professor says it would stand. He won't say for how long."],
  ]),
  idris: person("idris", "Rayyis Idris", [
    [
      "Good evening, my friend. The wind went home early, so my boat is asleep and I am not.",
      "Does that worry you?",
      "The wind? It always comes back. It has nowhere better to go.",
    ],
    [
      "Come by daylight and I'll take you across. No motor, no music, only an old man who talks.",
      "I don't see much daylight.",
      "Then come by moonlight, and bring a blanket.",
    ],
    [
      "That cat on the wall has watched this river longer than I have.",
      "What has she seen?",
      "I ask her every night. She says it's private.",
    ],
    ["People stand at that rail and tell the river everything. It listens well, because it is always leaving."],
  ]),
  samira: person("samira", "Samira", [
    ["Good evening.", "Good evening. Are you waiting for somebody?", "No. I like it here, where the light stops."],
    ["You walk quietly. Most men announce themselves.", "It's a habit of the trade.", "Mine was the other way round."],
    ["The radio's half a tone flat.", "Can you mend it?", "I can stop listening. It's nearly the same."],
    ["People keep giving me honey. I have nine jars.", "Do you like honey?", "That's what nobody asks."],
  ]),
  esmat: person("esmat", "Sitt Esmat", [
    ["Oh, it's you. Good evening, son.", "Good evening, Sitt Esmat. Is the rent all right?", "The rent is always all right. That isn't what I came over for."],
    ["It's a simple trade, a lodging house. People come in tired and go out less tired.", "All of them?", "I had one who didn't. I'm still working on him."],
    ["Cold, by the water. You wouldn't want a blanket?", "I'm not cold.", "No. You weren't cold yesterday either. I'll hold on to it."],
    ["I count my windows from this side. All dark tonight but one. I don't complain, son. I only count."],
  ]),
};

/** What somebody says the `turn`th time they are spoken to, counted from 0. */
export const chatWith = (id: TownspersonId, turn: number): readonly StoryLine[] => {
  const { chats } = TOWNSPEOPLE[id];
  return chats[turn % chats.length]!;
};
