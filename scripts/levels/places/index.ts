import type { LevelName } from "../../../src/levels/world";
import type { Place } from "../things";

/** How each level looks. Only the one that is played is loaded. */
export const PLACES: Readonly<Record<LevelName, () => Promise<{ place: Place }>>> = {
  train: () => import("./train"),
  street: () => import("./street"),
  pharmacy: () => import("./pharmacy"),
  rooftops: () => import("./rooftops"),
  stairwell: () => import("./stairwell"),
  bridge: () => import("./bridge"),
  midnight: () => import("./midnight"),
  opera: () => import("./opera"),
  shuttered: () => import("./shuttered"),
};
