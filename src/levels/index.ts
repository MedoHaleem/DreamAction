import { bridge } from "./places/bridge";
import { midnight } from "./places/midnight";
import { opera } from "./places/opera";
import { pharmacy } from "./places/pharmacy";
import { rooftops } from "./places/rooftops";
import { shuttered } from "./places/shuttered";
import { stairwell } from "./places/stairwell";
import { street } from "./places/street";
import { train } from "./places/train";
import type { Level, LevelName } from "./world";

/** Every level, by name, in the order in which the page offers them. */
export const LEVELS: Readonly<Record<LevelName, Level>> = { train, street, pharmacy, rooftops, stairwell, bridge, midnight, opera, shuttered };
