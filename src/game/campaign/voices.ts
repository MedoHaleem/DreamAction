import { NIGHT_STORIES, SCENES } from "./night-stories";
import type { NightStory } from "./night-story";
import type { StoryLine } from "./story";
import { TOWNSPEOPLE, TOWNSPERSON_IDS } from "./townspeople";

/** Which recording belongs to a line. The words are part of the name, so a line that is rewritten falls silent instead of being spoken wrongly. */

/** "sayed-1f0c93ab": the speaker and a 32-bit FNV-1a hash of what is said. */
export function voiceKey({ who, text }: Pick<StoryLine, "who" | "text">): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) hash = Math.imul(hash ^ byte, 0x01000193);
  return `${who}-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

const linesOf = ({ opening, questions, consent, offer, waking, again, healed }: NightStory): readonly StoryLine[] =>
  [...opening, ...questions.flatMap(({ answer }) => answer), ...consent, ...offer, ...waking.won, ...waking.left, ...again, ...healed];

/** Everything that is said aloud in the campaign, in the order of the story. */
export const spokenLines = (): readonly StoryLine[] => [
  ...SCENES.prologue, ...Object.values(SCENES.acts).flat(), ...SCENES.ending,
  ...Object.values(NIGHT_STORIES).flatMap(linesOf),
  ...TOWNSPERSON_IDS.flatMap((who) => TOWNSPEOPLE[who].chats.flat()),
];
