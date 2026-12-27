import type { TownspersonId } from "./townspeople";

export const PATIENT_IDS = ["mariam", "kamal"] as const;
export type PatientId = (typeof PATIENT_IDS)[number];
export const isPatient = (who: string | null): who is PatientId => (PATIENT_IDS as readonly (string | null)[]).includes(who);

export type Speaker = PatientId | TownspersonId | "banisher" | "narrator";

/** Something heard, and in town also seen, as a line begins. */
export type LineSound = "keys" | "tea" | "sits" | "company" | "glasses" | "farewell";

export interface StoryLine {
  who: Speaker;
  text: string;
  sound?: LineSound;
  /** Person whose place in town changes for good as this line begins. */
  settle?: PatientId | TownspersonId;
}

export interface StoryQuestion {
  id: string;
  ask: string;
  answer: readonly StoryLine[];
}
