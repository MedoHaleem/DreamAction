import type { FoeName, Level } from "./world";

/** A bare floor with nightmares of one kind, for trying them out and for tests. */
export interface Trial {
  who: FoeName;
  count?: number;
  /** For a boss: the only attack it may use. */
  only?: string | null;
}

export const trialOf = ({ who, count = 1, only = null }: Trial): Level => ({
  // Whoever lets others in: they are drawn only when the level names them.
  ...(who === "doorway" ? { calls: ["teeth" as const] } : {}),
  name: "train", title: `Trial: ${who}`, about: "", parts: [{ name: "Trial", at: 0, line: who }],
  path: [{ x: 0, y: 0, z: -9 }, { x: 0, y: 0, z: 9 }],
  floors: [{ shape: "ring", x: 0, z: 0, r0: 0, r1: 14, y: 0 }],
  walls: [{ shape: "post", x: -8, z: 4, r: 0.6, low: 0, high: 3 }, { shape: "post", x: 8, z: -4, r: 0.6, low: 0, high: 3 }],
  beats: [{ id: "trial", part: 0, at: 0, idea: "trial", most: count, comes: Array.from({ length: count }, (_, i) => ({ who, x: (i - (count - 1) / 2) * 3, z: 3, heading: Math.PI, after: i * 0.4, own: only ? { only } : {} })) }],
});
