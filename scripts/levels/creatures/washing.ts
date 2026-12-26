import type { Creature } from "../../arena/creatures/rig";
import { ACTS, glowOf } from "./washing-acts";
import { layWashing } from "./washing-cloth";
import { effectsOf } from "./washing-effects";
import { BONES, washingParts } from "./washing-shape";

/**
 * Washing: a sheet with somebody in it and nobody inside. Its shape is in `washing-shape.ts`, how the cloth falls in
 * `washing-cloth.ts`, what it does in `washing-acts.ts`, by the seconds of its rules.
 */
export const creature: Creature = {
  name: "washing", height: 2.1, shadow: 0.55, bones: BONES, parts: washingParts,
  acts: Object.fromEntries(Object.entries(ACTS).map(([act, { seconds, loops }]) => [act, { seconds, loops }])),
  // From the hem up: the pegs go last.
  burns: [-0.1, 2.1],
  pose: (rig, act, t, moment) => layWashing(rig, (ACTS[act] ?? ACTS.idle!).course, t, moment),
  glow: glowOf,
};
export const loose = /^arm|^rope/;
export const effects = effectsOf(creature);
