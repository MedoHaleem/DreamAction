import { Quaternion, Vector3 } from "three";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { JOINTS, jointOf, LAST, MID, MIDDLE, ROLL } from "./eyewall-map";
import { ease } from "./motion";

/** How the sheet of the Stare-Wall lies at one moment, joint by joint from below. The middle, where the brass is, holds still; all else is worked out from there. */
export interface Lie {
  /** How each piece leans: above 0 its upper end is further forward. */
  lean: readonly number[];
  long: readonly number[];
  twist: readonly number[];
  /** How far its sides bow towards him: 1 as modelled, 0 flat. */
  bow: readonly number[];
  wide: number;
  /** Up to which height it is wound on the roll. */
  wound: number;
}
export interface Laid {
  /** Where a place of the sheet is now. With the name of a bone, that is turned the way the sheet lies there. */
  at(x: number, y: number, z: number, bone?: string): Vector3;
  /** The middle of the roll, and how thick it has grown. */
  roll: Vector3;
  thick: number;
  /** How the sheet leans where it leaves the roll. */
  lean: number;
}

const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);

export function lay(rig: Rig, { lean, long, twist, bow, wide, wound }: Lie): Laid {
  const free = JOINTS.map(() => new Vector3());
  for (const way of [-1, 1]) for (let k = MID + way; k >= 0 && k <= LAST; k += way) {
    const span = Math.abs(JOINTS[k]! - JOINTS[k - way]!) * way * ((long[k]! + long[k - way]!) / 2);
    const a = (lean[k]! + lean[k - way]!) / 2;
    free[k]!.set(0, free[k - way]!.y + Math.cos(a) * span, free[k - way]!.z + Math.sin(a) * span);
  }
  const k = jointOf(wound);
  const share = k < LAST ? smooth(JOINTS[k]!, JOINTS[k + 1]!, wound) : 0;
  const slant = lerp(lean[k]!, lean[Math.min(LAST, k + 1)]!, share);
  const thick = 1 + 0.4 * smooth(ROLL[1], 1.7, wound);
  const roll = free[k]!.clone().lerp(free[Math.min(LAST, k + 1)]!, k < LAST ? (wound - JOINTS[k]!) / (JOINTS[k + 1]! - JOINTS[k]!) : 0)
    .add(new Vector3(0, 0, ROLL[2] * thick).applyAxisAngle(X_AXIS, slant));
  // What is wound up lies inside the roll, as thin as nothing.
  const inside = JOINTS.map((y) => ease(0, 0.32, wound - y));
  const at = free.map((p, i) => p.lerp(roll, inside[i]!));
  JOINTS.forEach((y, i) => {
    const gone = 1 - 0.97 * inside[i]!;
    rig.move(`w${i}`, 0, at[i]!.y - (y - MIDDLE), at[i]!.z).turn(`w${i}`, lean[i]!, twist[i]!).size(`w${i}`, wide * (1 - 0.1 * inside[i]!), long[i]! * gone, Math.max(0.3, bow[i]!) * (1 - 0.9 * inside[i]!));
  });
  const on = (i: number, x: number, y: number, z: number): Vector3 => {
    const size = rig.sizes[rig.at(`w${i}`)]!;
    return new Vector3(x * size.x, (y - JOINTS[i]!) * size.y, z * size.z).applyQuaternion(rig.turns[rig.at(`w${i}`)]!).add(at[i]!);
  };
  return {
    roll, thick, lean: slant,
    at(x, y, z, bone) {
      const [a, b] = [jointOf(y), Math.min(LAST, jointOf(y) + 1)];
      const part = b > a ? smooth(JOINTS[a]!, JOINTS[b]!, y) : 0;
      if (bone) {
        // Where the sides bow further than they were modelled, what sits there turns inwards with them.
        const extra = (lerp(bow[a]!, bow[b]!, part) - 1) * 0.347 * x;
        rig.turns[rig.at(bone)]!.copy(rig.turns[rig.at(`w${a}`)]!).slerp(rig.turns[rig.at(`w${b}`)]!, part).multiply(new Quaternion().setFromAxisAngle(Y_AXIS, -extra));
      }
      return on(a, x, y, z).lerp(on(b, x, y, z), part);
    },
  };
}
