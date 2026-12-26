import { blend, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { blot, C, limb } from "./formalin-paint";
import { SIDES } from "./terror-kit";

/**
 * Whoever floats in the jars: dark, curled up, and like nothing that has a name. Their lines are read off the front picture, in its own dots.
 * They are lit as `crack`, in the light that comes through the murk: the moon would turn them blue.
 */

const px = ([x, y, r]: readonly [number, number, number], z = 0): number[] => [(x - 511) * 0.002717, (985 - y) * 0.002717, z, r * 0.002717];
/** Wet skin: a pale ridge where the light comes from above, nearly black below, and lit from the flame where that is near. */
const flesh = (warm: number) => (_: number, n: Vec3, p: Vec3): Rgb => {
  const up = 0.72 * n[1] - 0.3 * n[0] + 0.35 * Math.abs(n[2]);
  const spots = blot(p[0], p[1], p[2], 0.035, 6);
  const own = blend(blend(C.fleshDark, C.flesh, smooth(-0.25, 0.55, up)), C.fleshLight, smooth(0.38, 0.9, up) * (0.35 + 0.65 * spots));
  const to: Vec3 = [-p[0], 0.9 - p[1], -p[2]];
  const far = Math.hypot(...to) || 1;
  const facing = (n[0] * to[0] + n[1] * to[1] + n[2] * to[2]) / far;
  return warm ? blend(own, C.hot, warm * smooth(-0.1, 0.8, facing) * smooth(0.42, 0.12, far)) : own;
};

export function sleepers(list: Part[]): void {
  // Below: two long arms that hang from the lid of the jar and feel for the flame.
  const stump = piece(list, "shape0", "crack");
  limb(stump, [[-0.075, 1.2, 0, 0.034], [0, 1.186, 0.01, 0.056], [0.075, 1.2, 0, 0.034]], flesh(0.4), { sides: 7, steps: 1, down: true });
  const ARMS = { [-1]: [[489, 556, 19], [476, 584, 17], [456, 606, 14.5], [443, 630, 12], [453, 652, 9.5], [474, 662, 6], [487, 660, 2]], [1]: [[533, 556, 19], [546, 584, 17], [564, 604, 14], [571, 622, 11], [564, 637, 7], [553, 640, 2]] } as const;
  for (const s of SIDES) {
    const arm = piece(list, `limb0${s}`, "crack", ([, y]) => ({ bone: `tip0${s}`, share: smooth(1.09, 0.96, y) }));
    limb(arm, ARMS[s].map((one, i) => px(one, 0.045 * Math.sin(i * 0.9) * s)), flesh(0.95), { sides: 7, steps: 2, down: true });
  }
  // In the middle: a back bent round, a heavy head laid on it, and a tail that rolls up.
  const whole = piece(list, "shape1", "crack", ([x, y]) => ({ bone: "tail1", share: smooth(0.01, -0.1, x) * smooth(1.45, 1.36, y) }));
  limb(whole, ([[529, 428, 9], [540, 412, 21], [557, 412, 26], [573, 434, 29], [567, 464, 32], [545, 485, 31], [515, 493, 28], [486, 488, 24], [467, 474, 19], [464, 458, 14], [476, 449, 10], [490, 456, 4]] as const).map((one, i) => px(one, 0.03 * Math.sin(i * 0.75 + 0.6))), flesh(0), { sides: 8, steps: 1, down: true });
  // A brow and a snout, no eyes.
  limb(whole, ([[546, 420, 20], [522, 432, 15], [505, 432, 8], [494, 428, 2]] as const).map((one, i) => px(one, 0.02 + 0.006 * i)), flesh(0), { sides: 6, steps: 1, down: true });
  for (const s of SIDES) {
    const [x, z] = [s * 0.045 + 0.06, 0.05];
    const arm = piece(list, `limb1${s}`, "crack");
    const wrist: Vec3 = [x - 0.07 + s * 0.05, 1.5, z + 0.12];
    limb(arm, [[x, 1.51, z, 0.024], [x - 0.02 + s * 0.045, 1.462, z + 0.05, 0.016], [...wrist, 0.012]], flesh(0), { sides: 5, steps: 2, down: true });
    for (let i = 0; i < 3; i++) limb(arm, [[...wrist, 0.011], [wrist[0] + (i - 1) * 0.026, wrist[1] + 0.034, wrist[2] + 0.018, 0.008], [wrist[0] + (i - 1) * 0.036, wrist[1] + 0.07, wrist[2] + 0.008, 0.003]], flesh(0), { sides: 4, steps: 1, down: true });
  }
  // Above: two that have grown into one another, one curled up and one with its throat laid back.
  const pair = piece(list, "shape2", "crack", ([x]) => ({ bone: "tail2", share: smooth(0.03, 0.16, x) }));
  limb(pair, ([[499, 262, 7], [494, 246, 14], [474, 240, 20], [452, 256, 24], [450, 280, 23], [474, 294, 20], [508, 293, 19], [534, 278, 18], [548, 260, 13], [562, 262, 9], [571, 279, 6], [583, 284, 2]] as const).map((one, i) => px(one, 0.035 * Math.sin(i * 0.8))), flesh(0), { sides: 7, steps: 1, down: true });
  limb(pair, ([[530, 286, 17], [517, 262, 15], [523, 243, 12], [538, 230, 8], [552, 224, 2]] as const).map((one, i) => px(one, -0.03 - 0.012 * i)), flesh(0), { sides: 6, steps: 1, down: true });
  limb(pair, ([[528, 246, 8], [545, 238, 5], [554, 240, 1.5]] as const).map((one) => px(one, -0.05)), flesh(0), { sides: 4, steps: 1, down: true });
}
