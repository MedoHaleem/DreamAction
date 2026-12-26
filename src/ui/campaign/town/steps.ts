import { along, RUN_SWING } from "./gait";
import { smoothstep } from "./sdf";
import { JOINT } from "./skeleton";

/** Where the feet are in a walking or running stride. */

const rad = Math.PI / 180;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ANKLE = JOINT.ankle[1];
const HEEL = 0.07;
const BALL = 0.135;
const TOE = 0.2;

/** Longer strides at speed, as people take them. */
export function strideLength(speed: number): number {
  const rate = Math.sqrt((Math.max(0.2, speed) * 60) / (0.004 * 1.8));
  return 2 * ((Math.max(0.2, speed) * 60) / rate) * 0.86 * (1 + 0.06 * runShare(speed));
}

/** 0 walks and 1 runs. Only the banisher in a hurry is ever this fast. */
export const runShare = (speed: number): number => smoothstep(2, 2.9, speed);

export interface Step {
  y: number;
  z: number;
  pitch: number;
}

/** The toe never dips through the ground on its way forward. */
function clearToe({ y, z, pitch }: Step): Step {
  const toe = y + TOE * Math.sin(pitch) - ANKLE * Math.cos(pitch);
  return { y: y - Math.min(0, toe), z, pitch };
}

/** An ankle whose sole is `lift` above the ground, tipped by `pitch` degrees over the heel or the ball of the foot. */
export function tipped(reach: number, pitch: number, lift: number): Step {
  const q = pitch * rad;
  const pivot = q >= 0 ? -HEEL : BALL;
  return clearToe({ y: lift - pivot * Math.sin(q) + ANKLE * Math.cos(q), z: reach + pivot - pivot * Math.cos(q) - ANKLE * Math.sin(q), pitch: q });
}

/** Ankle height, reach and foot pitch at a moment of the stride; `run` goes from walking, 0, to running, 1. */
export function ankle(at: number, stride: number, onGround: number, run: number): Step {
  const u = ((at % 1) + 1) % 1;
  const half = onGround / 2;
  /** Running and walking feet stand on the same spot, so going from one to the other does not slide them. */
  const standing = (r: number): Step => {
    const walking = r < 0.15 ? 16 * (1 - smoothstep(0, 1, r / 0.15)) : r < 0.55 ? 0 : -50 * ((r - 0.55) / 0.45) ** 1.6;
    const running = r < 0.1 ? 8 * (1 - smoothstep(0, 1, r / 0.1)) : r < 0.62 ? 0 : -50 * ((r - 0.62) / 0.38) ** 1.6;
    return tipped(stride * onGround * (0.5 - r) - 0.07, lerp(walking, running, run), 0);
  };
  if (u < onGround) return standing(u / onGround);
  const s = (u - onGround) / (1 - onGround);
  const m = -stride * (1 - onGround);
  const [s2, s3] = [s * s, s * s * s];
  const reach = -stride * half * (2 * s3 - 3 * s2 + 1) + m * (s3 - 2 * s2 + s) + stride * half * (-2 * s3 + 3 * s2) + m * (s3 - s2) - 0.07;
  const walking = tipped(reach, -50 + 66 * smoothstep(0, 1, s / 0.85), 0.045 * Math.sin(Math.PI * s));
  if (run === 0) return walking;
  // The filmed swing, moved at both ends to where this foot leaves the ground and lands.
  const [from, to] = [standing(1), standing(0)];
  const { ahead, up, shin } = RUN_SWING;
  const meet = (values: readonly number[], a: number, b: number): number => along(values, s) + lerp(a - values[0]!, b - values.at(-1)!, s);
  const running = clearToe({ y: meet(up, from.y, to.y), z: meet(ahead, from.z, to.z), pitch: meet(shin, from.pitch / rad, to.pitch / rad) * rad });
  return { y: lerp(walking.y, running.y, run), z: lerp(walking.z, running.z, run), pitch: lerp(walking.pitch, running.pitch, run) };
}
