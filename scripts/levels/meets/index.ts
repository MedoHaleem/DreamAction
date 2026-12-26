import type { LevelName } from "../../../src/levels/world";
import type { Meet } from "./meet";

/** How he meets the boss of each level, and its second form where that has a scene of its own. The Marionette of `midnight` has a scene of her own, in the arena's folder. */
export const MEETS: Readonly<Partial<Record<LevelName, () => Promise<{ meet: Meet; second?: Meet }>>>> = {
  train: () => import("./train"),
  street: () => import("./street"),
  pharmacy: () => import("./pharmacy"),
  rooftops: () => import("./rooftops"),
  stairwell: () => import("./stairwell"),
  bridge: () => import("./bridge"),
  opera: () => import("./opera"),
  shuttered: () => import("./shuttered"),
};
