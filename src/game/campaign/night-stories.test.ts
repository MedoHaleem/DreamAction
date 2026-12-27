import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NIGHT_STORIES, SCENES } from "./night-stories";
import type { NightStory } from "./night-story";
import type { StoryLine } from "./story";
import { TOWNSPEOPLE, TOWNSPERSON_IDS } from "./townspeople";

const SCRIPT = readFileSync("docs/campaign/STORY.md", "utf8");
/** `[act2.6] UMM_KARIM: What she says.  {CUES}`, as the script writes every line that is spoken. */
const written = [...SCRIPT.matchAll(/^\[([\w.]+)\] ([A-Z_]+): (.*?)(?:\s+\{.*\})?\r?$/gm)].map(([, , who, text]) => `${who}: ${text}`);

const linesOf = ({ opening, questions, consent, offer, waking, again, healed }: NightStory): readonly StoryLine[] =>
  [...opening, ...questions.flatMap(({ answer }) => answer), ...consent, ...offer, ...waking.won, ...waking.left, ...again, ...healed];
/** The card game's script, which still has the small talk of five of them. */
const older = readFileSync("docs/campaign/SCRIPT.md", "utf8");
const spoken: readonly StoryLine[] = [
  ...SCENES.prologue, ...Object.values(SCENES.acts).flat(), ...SCENES.ending, ...Object.values(NIGHT_STORIES).flatMap(linesOf), ...TOWNSPERSON_IDS.flatMap((who) => TOWNSPEOPLE[who].chats.flat()),
];

describe("what is said in the campaign", () => {
  it("is word for word what the script says, so that neither is changed alone", () => {
    const said = spoken.filter(({ text }) => !older.includes(text) || SCRIPT.includes(text)).map(({ who, text }) => `${who.toUpperCase()}: ${text}`);
    expect(said.length).toBeGreaterThan(300);
    expect(said.filter((line) => !written.includes(line)), "not in STORY.md").toEqual([]);
    expect(written.filter((line) => !said.includes(line)), "only in STORY.md").toEqual([]);
  });

  it("fits the panel on a phone, but for what the card game's script has longer", () => {
    expect(spoken.filter(({ text }) => text.length > 137 && !older.includes(text)).map(({ text }) => text)).toEqual([]);
  });
});
