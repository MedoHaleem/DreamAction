import { Matrix4, Quaternion, Vector3, Euler } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { carve, egg, type Field, limb, melt } from "./sculpt";

/**
 * Whoever lies in the sheet of the Tucked-In. Nothing of it is ever drawn: the cloth is laid over it, wet, and shows what is there.
 * Face and hands are shaped in centimetres of a grown man and then put where they press.
 */

export interface Put {
  /** From the creature's metres into its own centimetres, and how it looks out of the cloth. */
  into(p: Vec3): Vec3;
  at: Vec3;
  size: number;
}
const put = (at: Vec3, turn: Vec3, size: number): Put => {
  const back = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn, "ZYX")), new Vector3(size, size, size)).invert();
  return { at, size, into: (p) => { const v = new Vector3(...p).applyMatrix4(back); return [v.x, v.y, v.z]; } };
};

/** 0, 0, 0 lies between the ears. He hangs head down: the crown is the lowest of him, the chin points up and to his right. */
export const FACE = put([-0.155, 0.475, 0.85], [0.2, 0.1, Math.PI + 0.2], 0.0162);
export const HANDS = { [-1]: put([-0.385, 0.71, 0.93], [-0.06, -0.12, 0.2], 0.0132), [1]: put([0.35, 0.735, 0.915], [-0.02, 0.14, -0.18], 0.0132) } as const;

export const MOUTH: Vec3 = [0, -7.9, 7];
export const opening: Field = (x, y, z) => egg(x, y, z, MOUTH[0], MOUTH[1], 7.4, 2.9, 3.7, 5.8);
/** Few and large shapes, for he is seen from across a room: a long oval, two hollows, a nose, and a mouth that is wide open. */
export const face: Field = (side, y, z) => {
  const x = Math.abs(side);
  let d = egg(x, y, z, 0, 3, -0.8, 7.4, 8.6, 9);
  d = melt(d, egg(x, y, z, 0, -3.4, 1, 6.1, 9, 6.8), 3.4);
  d = melt(d, limb(x, y, z, [4.8, -5.6, -0.5], [1.8, -12.6, 5.4], 1.6, 1.6), 3);
  d = melt(d, egg(x, y, z, 0, -13, 6, 2.6, 1.5, 1.8), 1.8);
  d = melt(d, limb(x, y, z, [2.9, -3, 6.9], [6, -1.9, 3.2], 1.2, 1.1), 2.4);
  d = melt(d, limb(x, y, z, [0.8, 3.2, 8.2], [5.4, 2, 5.7], 1.15, 1), 1.8);
  d = carve(d, egg(x, y, z, 3.15, 0, 9.2, 2.55, 2.1, 4), 1);
  d = melt(d, limb(x, y, z, [0, 1.8, 7.9], [0, -3, 10.6], 0.75, 1.15), 1.4);
  // Lips drawn tight round the open mouth.
  const rim = Math.hypot(Math.hypot(x / 3.2, (y - MOUTH[1]) / 4) * 3.6 - 3.6, (z - 8.2 + 0.15 * x * x) * 0.9) - 0.75;
  d = melt(d, rim, 1.1);
  return carve(d, opening(x, y, z), 0.5);
};

/** A right hand pressed flat, fingers up, the palm to the front; `thumb` is the side of its thumb. */
const DIGITS = [[-3.2, 3.2, -7.4, 8.4], [-1.15, 4.3, -2.7, 12.4], [1.2, 4.3, 2.4, 12.2], [3.2, 3.4, 6.6, 9.8]] as const;
export const handOf = (thumb: number): Field => (side, y, z) => {
  const x = side * thumb;
  let d = egg(x, y, z, 0, 0.2, 0, 4.5, 5.2, 1.9);
  d = melt(d, egg(x, y, z, 2.6, -1.8, 0.7, 1.9, 3, 1.5), 1);
  for (const [x0, y0, x1, y1] of DIGITS) {
    const [mx, my] = [x0 + (x1 - x0) * 0.5, y0 + (y1 - y0) * 0.5];
    d = melt(d, limb(x, y, z, [x0, y0, 0.5], [mx, my, 1.3], 1.2, 1.15), 0.5);
    d = melt(d, limb(x, y, z, [mx, my, 1.3], [x1, y1, 2.1], 1.15, 1.05), 0.3);
  }
  d = melt(d, limb(x, y, z, [3.3, -1.8, 0.8], [6.9, 0.2, 1.3], 1.4, 1.2), 0.8);
  d = melt(d, limb(x, y, z, [6.9, 0.2, 1.3], [9.2, 2.8, 2], 1.2, 1.05), 0.3);
  // The arm goes back into the dark.
  d = melt(d, limb(x, y, z, [0, -4, -0.2], [-0.6, -11, -2.2], 2.7, 2.7), 1.6);
  return melt(d, limb(x, y, z, [-0.6, -11, -2.2], [-2.4, -22, -9], 2.7, 3.6), 1);
};

/** The rest of him, as places where the sheet is pushed out: middle, how far around, how far out. */
export const LUMPS: readonly (readonly [Vec3, number, number])[] = [
  // The head hangs in the lowest of the sheet and draws it down with it; behind it come the shoulders.
  [[-0.12, 0.38, 0.72], 0.36, 0.085], [[0.22, 0.44, 0.55], 0.24, 0.04],
  // Knees to both sides, and the soles of his feet against the foot of the bed.
  [[0.5, 0.68, -0.3], 0.17, 0.05], [[-0.49, 0.72, -0.14], 0.15, 0.045], [[0.02, 0.5, -0.36], 0.2, 0.04],
];
