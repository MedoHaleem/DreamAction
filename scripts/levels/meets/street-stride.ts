import type { Rig } from "../../arena/creatures/rig";
import { setLeg } from "../creatures/chair-acts";
import { type Leg, LEG_NAMES } from "../creatures/chair-shape";
import { mix, soft } from "./camera";
import { CHAIR as T, strideAt } from "./street-way";

/** How it comes to stand over him: it only sets one leg at a time, and with each that strikes it is larger and nearer. */

const [, , FIRST, SECOND, THIRD] = T.drives;
/** Its feet on the canvas: metres to his left and ahead of him. As the picture changes one leg is over him already. */
type Place = readonly [left: number, ahead: number];
interface Step { from: Place; to: Place; lifts: number; lands: number; high: number }
const STEPS: Readonly<Record<Leg, readonly Step[]>> = {
  FR: [{ from: [4.6, 6], to: [4.6, 6], lifts: FIRST - 0.2, lands: FIRST, high: 0 }, { from: [4.6, 6], to: [5.3, 4.2], lifts: SECOND + 0.04, lands: THIRD, high: 1.3 }],
  FL: [{ from: [-3.6, 2.6], to: [-3.5, -1], lifts: FIRST - 0.1, lands: SECOND, high: 2.7 }],
  BL: [{ from: [-5.4, 8.4], to: [-5.6, 7.6], lifts: SECOND + 0.06, lands: THIRD - 0.03, high: 0.7 }],
  BR: [{ from: [2.8, 11], to: [2.7, 10], lifts: FIRST + 0.03, lands: SECOND - 0.04, high: 0.8 }],
};
/** Where and when a leg strikes. */
export const STRIKES = [{ at: FIRST, foot: [4.6, 6] }, { at: SECOND, foot: [-3.5, -1] }, { at: THIRD, foot: [5.3, 4.2] }] as const;

const footAt = (leg: Leg, t: number): { left: number; ahead: number; up: number } => {
  const step = STEPS[leg].filter(({ lifts }) => t >= lifts).at(-1) ?? STEPS[leg][0]!;
  const k = Math.min(1, Math.max(0, (t - step.lifts) / (step.lands - step.lifts)));
  // Up quickly and out over its place, and then down like a pile.
  const goes = soft(0, 0.8, k);
  return { left: mix(step.from[0], step.to[0], goes), ahead: mix(step.from[1], step.to[1], goes), up: step.high * (k < 0.55 ? soft(0, 0.55, k) : 1 - ((k - 0.55) / 0.45) ** 2) };
};
/** Bows its back over him, and sets its legs where they stand on the canvas. */
export function stride(rig: Rig, t: number): void {
  const { size, ahead } = strideAt(t);
  // All of its weight goes into each leg that strikes.
  const sinks = STRIKES.reduce((sum, { at }) => sum + (t < at ? 0 : Math.exp(-(t - at) * 9) * Math.sin((t - at) * 26)), 0);
  rig.moves[rig.at("seat")]!.y -= 0.22 * sinks;
  rig.turn("back", 0.12 + 0.1 * soft(FIRST, THIRD, t), 0, 0);
  for (const leg of LEG_NAMES) {
    const foot = footAt(leg, t);
    setLeg(rig, leg, { x: -foot.left / size, up: foot.up / size, z: (ahead - foot.ahead) / size });
  }
}
