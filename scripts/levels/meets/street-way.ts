import { CHAIR, GAP, meeting, NEARER, RISES, SEAT } from "../../../src/levels/meets/street";
import { mix, type P3, soft } from "./camera";

/** The places of the scene as he sees them: metres to his left, up, and ahead of where he stands. The chair is `GAP` ahead. */

export { CHAIR, GAP, SEAT };
export const HIM = meeting.hero;
const [SIN, COS] = [Math.sin(HIM.heading), Math.cos(HIM.heading)];
export const by = (left: number, up: number, ahead: number): P3 => [HIM.x + COS * left + SIN * ahead, HIM.y + up, HIM.z - SIN * left + COS * ahead];
/** Around the chair: `turn` 0 is away from him, and grows towards his left. */
export const around = (turn: number, r: number, up: number): P3 => by(Math.sin(turn) * r, up, GAP + Math.cos(turn) * r);

/** A leap to 1 that goes a little too far, and settles. */
export const leapt = (since: number): number => (since < 0 ? 0 : 1 - Math.exp(-since * 13) * Math.cos(since * 21));
const D = CHAIR.drives;
/** The straw chair, how many times its own size: it leaps up once as itself. */
export const strawAt = (t: number): number => 1 + 1.15 * leapt(t - D[0]);
/** How many times its own size it is as it lands before him. */
export const TOWER = 4.2;
/** Where in `rise` its legs carry it. */
export const RAISED = 2.14;
/** What it becomes, as the picture shows it until it has its own size: that, how far ahead of him and how high it is, and what it does. */
export interface Body { size: number; ahead: number; up: number; act: "rise" | "meetBows"; pose: number }
/** Its size and how far ahead of him it is while it comes to stand over him: with each leg that strikes it is larger and nearer. */
export function strideAt(t: number): { size: number; ahead: number } {
  const [second, third] = [soft(D[2], D[3] - 0.03, t), soft(D[3], D[4], t)];
  return { size: 2.62 + 0.04 * second + 0.04 * third, ahead: 5.2 - 0.2 * second - 0.4 * third };
}
/** How far it has folded itself down to him. */
export const foldedAt = (t: number): number => soft(CHAIR.folds + 0.08, CHAIR.sits, t);
export function bodyAt(t: number): Body | null {
  if (t < D[1] || t >= CHAIR.sits) return null;
  if (t < D[2]) return { size: mix(1, 1.5, soft(D[1], D[2], t)), ahead: GAP, up: 0, act: "rise", pose: RAISED };
  // Its legs are set in street-stride.ts.
  if (t < CHAIR.stands) return { ...strideAt(t), up: 0, act: "rise", pose: RAISED };
  // It has leapt out of the picture, and comes down as high as a house, with him between its feet.
  const k = Math.min(1, (t - CHAIR.stands) / (CHAIR.lands - CHAIR.stands));
  if (t < CHAIR.folds) return { size: TOWER, ahead: GAP + 1.5, up: 17 * (1 - k ** 2.6), act: "rise", pose: t - RISES };
  // Its legs fold, and it comes down to him out of its own height.
  const down = foldedAt(t);
  return { size: TOWER ** (1 - down), ahead: mix(GAP + 1.5, GAP - NEARER, down), up: 0, act: "meetBows", pose: t - CHAIR.folds };
}
