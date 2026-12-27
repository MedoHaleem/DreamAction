import type { UpgradeId } from "../../arena/upgrades";
import type { LevelName } from "../../levels/world";
import type { Act, NeighbourId } from "./nights";
import type { StoryLine, StoryQuestion } from "./story";

/** What is said around each night. The words are in `night-stories.ts`; docs/campaign/STORY.md is the script they come from. */

/** A line with a painting that fills the screen from here on: a stem in src/assets/campaign. A line that names none keeps the last one. */
export interface PaintedLine extends StoryLine {
  picture?: string;
  /** Whom the camera turns to, where a line is about somebody and not said by them. */
  shows?: NeighbourId;
}

/** One good memory they can lend, and the upgrade it is in the dream. */
export interface Gift {
  upgrade: UpgradeId;
  /** Read after "Enter with": "the thirty-ninth loaf". */
  memory: string;
}

export interface NightStory {
  level: LevelName;
  who: NeighbourId;
  name: string;
  role: string;
  place: string;
  /** What a sentence calls the dream, unless it is simply theirs. */
  dreamName?: string;
  /** What they hand over to open the dream. */
  keepsake: string;
  /** One line for the notebook before the first talk. */
  rumour: string;
  opening: readonly StoryLine[];
  /** Three; the one with the id "dream" tells the nightmare. */
  questions: readonly StoryQuestion[];
  /** All three have to be heard before he may ask to look; otherwise any one of them is enough. */
  hearAll?: true;
  /** Permission and the keepsake; after these the dream can be entered. */
  consent: readonly PaintedLine[];
  /** He asks for one good memory and they name two. Heard before every dream. */
  offer: readonly PaintedLine[];
  gifts: readonly [Gift, Gift];
  /** Back in town: the level was won, or he left it part-way. */
  waking: Record<Waking, readonly PaintedLine[]>;
  /** Talking again before the dream has been won. */
  again: readonly StoryLine[];
  healed: readonly StoryLine[];
}

export type Waking = "won" | "left";

/** The dream as a sentence speaks of it: "Kamal's dream", or "your own dream". */
export const dreamOf = ({ name, dreamName }: Pick<NightStory, "name" | "dreamName">): string => dreamName ?? `${name}${name.endsWith("s") ? "'" : "'s"} dream`;

/** A line of a scene that is played rather than walked through. */
export interface SceneLine extends PaintedLine {
  /** In place of a painting, a shot by the river wall, counted from 0: see `town/ending.ts`. */
  shot?: number;
}

export interface CampaignScenes {
  /** Before the first step in the street. */
  prologue: readonly SceneLine[];
  /** Once, in the street, as an act opens: after the waking that ended the last one. */
  acts: Record<Exclude<Act, 1>, readonly SceneLine[]>;
  /** After the last night. */
  ending: readonly SceneLine[];
}

export type NightStories = Record<LevelName, NightStory>;
