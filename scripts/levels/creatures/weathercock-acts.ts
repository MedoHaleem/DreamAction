import { Matrix4, Quaternion, Vector3 } from "three";
import "../../../src/levels/foes";
import { CHARGE, HELD, WHIRL } from "../../../src/levels/foes/weathercock";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { drift, ease, flow, swing } from "./motion";
import { AXLE, FEATHERS, HIP, SIDES, TOE_NAMES, TOE_WAYS } from "./weathercock-shape";

/**
 * How the Weathercock moves. It is a vane, so all of it turns about its spike and swings past where it means to stop; it has one leg, which
 * slides into its body like the rod of a pump, so it goes in hops; and its body turns about the arrow that goes through it, so when the
 * arrow is held it goes over like a sign on its bar. `foe.heading` turns it in the fight: nothing here does what the rules do already.
 */

/** Metres of one hop, and of one bound of its run; and the share of each for which its spike stands. */
const HOP = { long: 1.35, stands: 0.46, high: 0.12, lifts: 0.14 } as const;
const BOUND = { long: 2.3, stands: 0.26, high: 0.035, lifts: 0.2 } as const;
/** Metres in which its spike comes down once, for its sound and its sparks. */
export const STRIDES = { walk: HOP.long, charge: BOUND.long } as const;

export const ACTS: Record<string, Act> = {
  idle: { seconds: 5, loops: true }, walk: { seconds: HOP.long / 3.5, loops: true }, charge: { seconds: BOUND.long / CHARGE.fast, loops: true }, rise: { seconds: 1.25, loops: false },
  windup: { seconds: CHARGE.warns, loops: false }, coil: { seconds: WHIRL.warns, loops: false }, whirl: { seconds: WHIRL.lasts, loops: false }, rest: { seconds: WHIRL.rests, loops: false },
  spin: { seconds: HELD.spin, loops: false }, stuck: { seconds: HELD.stuck, loops: false }, brink: { seconds: HELD.brink, loops: false }, over: { seconds: HELD.over, loops: false },
  flinch: { seconds: 0.28, loops: false }, stagger: { seconds: 0.9, loops: false }, death: { seconds: 1.2, loops: false },
};

/** Radians, and metres for what moves. All of it 0 is the shape as modelled, standing. */
interface Posture {
  /** All of it leans about the tip of its spike: forward, and to its right. */
  lean: number;
  tilt: number;
  /** Its arrow and all that hangs on it: up, ahead, nose down, and turned to its left on the spike. */
  up: number;
  forth: number;
  pitch: number;
  yaw: number;
  /** Its body about the arrow: nose down, turned, and rolled round it. */
  nod: number;
  twist: number;
  roll: number;
  /** Its neck and head, down; and round to its left. */
  neck: number;
  head: number;
  look: number;
  gape: number;
  /** Its wings away from its body, and lifted; its tail up, and how far it is spread, 1 as modelled. */
  open: number;
  raise: number;
  tail: number;
  fan: number;
  /** 1 while its spike stands at `x`, `y`, `z`; 0 while its leg hangs from its body, turned by `kick` ahead and `aside`, and drawn in by `draws`. */
  stands: number;
  x: number;
  y: number;
  z: number;
  kick: number;
  aside: number;
  draws: number;
  /** Its toes: 0 as modelled, 1 a fist, below 0 spread. */
  grip: number;
}
const STILL: Posture = { lean: 0, tilt: 0, up: 0, forth: 0, pitch: 0, yaw: 0, nod: 0, twist: 0, roll: 0, neck: 0, head: 0, look: 0, gape: 0, open: 0, raise: 0, tail: 0, fan: 1, stands: 1, x: 0, y: 0, z: 0, kick: 0, aside: 0, draws: 0, grip: 0 };
type Keys = readonly (readonly [number, number])[];
type Score = Partial<Record<keyof Posture, Keys>>;
const played = (score: Score, t: number): Posture => ({ ...STILL, ...Object.fromEntries(Object.entries(score).map(([name, keys]) => [name, flow(keys, t)])) });

const { locks, warns } = CHARGE;
const { frees, stuck } = HELD;
const SCORES: Readonly<Record<string, Score>> = {
  // It falls out of the sky, bites into the floor with its spike, and all that turns goes on turning.
  rise: {
    up: [[0, 3.4], [0.16, 2.65], [0.3, 1.25], [0.4, 0], [0.47, -0.2], [0.62, 0.05], [0.76, -0.03], [0.9, 0]],
    yaw: [[0, -8.6], [0.4, -4.4], [0.72, -0.9], [0.9, 0.34], [1.06, -0.12], [1.25, 0]],
    stands: [[0, 0], [0.36, 0], [0.4, 1]], draws: [[0, 0.16], [0.3, 0], [0.4, 0]], grip: [[0, 0.9], [0.3, -0.35], [0.4, -0.25], [0.55, 0.15], [0.8, 0]],
    neck: [[0, -0.2], [0.38, -0.3], [0.48, 0.5], [0.66, -0.16], [0.84, 0.05], [1, 0]], gape: [[0, 0.1], [0.4, 0], [0.6, 0], [0.76, 0.42], [1, 0.1], [1.2, 0]],
    open: [[0, 0.9], [0.36, 1], [0.48, 0.1], [0.66, 0.5], [0.95, 0]], raise: [[0, 0.7], [0.38, 1], [0.5, 0], [0.68, 0.24], [0.95, 0]], tail: [[0, 0.3], [0.4, 0.35], [0.52, -0.4], [0.7, 0.14], [0.95, 0]], fan: [[0, 0.4], [0.4, 0.4], [0.56, 1.5], [0.9, 1]],
  },
  // Loose, while its arrow swings; then all of it snaps to one line: tall, drawn back, both wings flung up like those of a cock on a coat of arms,
  // which he sees who stands before it; and just before it runs it lays them on.
  windup: {
    up: [[0, 0], [0.12, -0.07], [locks - 0.08, 0.03], [locks + 0.1, 0.1], [warns - 0.14, 0.11], [warns, -0.05]], lean: [[0, 0], [locks - 0.1, 0.03], [locks + 0.12, -0.17], [warns - 0.1, -0.2], [warns, 0.02]],
    nod: [[0, 0], [locks - 0.1, 0.05], [locks + 0.1, -0.13], [warns - 0.1, -0.15], [warns, 0]], pitch: [[0, 0], [locks - 0.1, -0.05], [locks + 0.06, 0.2], [locks + 0.2, 0.17], [warns - 0.1, 0.19], [warns, -0.01]],
    neck: [[0, 0], [0.2, 0.12], [locks - 0.12, 0.1], [locks + 0.1, -0.36], [warns - 0.1, -0.4], [warns, 0.15]], head: [[0, 0], [locks - 0.1, -0.05], [locks + 0.1, 0.44], [warns - 0.1, 0.48], [warns, 0.1]], gape: [[locks - 0.02, 0], [locks + 0.1, 0.5], [locks + 0.3, 0.32], [warns, 0.25]],
    open: [[0, 0], [0.16, 0.26], [locks - 0.14, 0.16], [locks + 0.1, 1.25], [warns - 0.12, 1.3], [warns, 0.12]], raise: [[0, 0], [0.2, 0.16], [locks - 0.12, 0.05], [locks + 0.1, 1.3], [warns - 0.12, 1.4], [warns, 0.1]], tail: [[0, 0], [locks - 0.1, 0.05], [locks + 0.1, -0.25], [warns - 0.1, -0.3], [warns, 0.2]], fan: [[0, 1], [0.2, 1.25], [locks - 0.12, 1.2], [locks + 0.08, 0.22], [warns, 0.2]],
    grip: [[0, 0], [locks - 0.06, 0], [locks + 0.05, 0.2], [warns, 0.24]],
  },
  // Low, wound up like a spring, wings half out: nothing of it stands tall.
  coil: {
    up: [[0, 0], [0.1, 0.03], [0.42, -0.24], [0.74, -0.27], [WHIRL.warns, -0.2]], lean: [[0, 0], [0.42, 0.06], [WHIRL.warns, 0.05]], nod: [[0, 0], [0.42, 0.1], [WHIRL.warns, 0.08]], twist: [[0, 0], [0.42, 0.22], [0.76, 0.28], [WHIRL.warns, 0.1]],
    neck: [[0, 0], [0.42, 0.42], [0.78, 0.46], [WHIRL.warns, 0.3]], head: [[0, 0], [0.42, -0.3], [WHIRL.warns, -0.2]], look: [[0, 0], [0.42, 0.6], [0.78, 0.66], [WHIRL.warns, 0.2]], gape: [[0.3, 0], [0.45, 0.34], [WHIRL.warns, 0.3]],
    open: [[0, 0], [0.44, 0.72], [0.78, 0.8], [WHIRL.warns, 0.9]], raise: [[0, 0], [0.44, 0.24], [WHIRL.warns, 0.4]], tail: [[0, 0], [0.42, 0.22], [WHIRL.warns, 0.1]], fan: [[0, 1], [0.42, 1.5], [WHIRL.warns, 1.4]], grip: [[0, 0], [0.42, -0.12], [WHIRL.warns, -0.1]],
  },
  whirl: {
    up: [[0, -0.2], [0.12, 0.05], [0.36, 0.06], [WHIRL.lasts, -0.03]], tilt: [[0, 0], [0.14, 0.12], [0.36, 0.1], [WHIRL.lasts, 0.05]], twist: [[0, 0.1], [0.12, -0.2], [0.36, -0.16], [WHIRL.lasts, 0.16]], lean: [[0, 0.05], [0.2, 0]], nod: [[0, 0.08], [0.2, 0]],
    neck: [[0, 0.3], [0.14, 0.5], [0.36, 0.5], [WHIRL.lasts, 0.2]], look: [[0, 0.2], [0.14, -0.3], [WHIRL.lasts, 0.3]], gape: [[0, 0.3], [WHIRL.lasts, 0.2]], open: [[0, 0.9], [0.14, 1.35], [0.36, 1.3], [WHIRL.lasts, 0.5]], raise: [[0, 0.4], [0.14, 0.9], [0.36, 0.8], [WHIRL.lasts, 0.2]], tail: [[0, 0.1], [0.2, -0.1], [WHIRL.lasts, 0.1]], fan: [[0, 1.4], [0.2, 1.7], [WHIRL.lasts, 1.2]],
  },
  // Dizzy: its head goes on going round.
  rest: {
    up: [[0, -0.03], [0.24, -0.1], [0.7, -0.08], [WHIRL.rests, 0]], twist: [[0, 0.16], [0.2, -0.1], [0.42, 0.05], [0.6, 0]], nod: [[0, 0], [0.3, 0.1], [0.8, 0.08], [WHIRL.rests, 0]], neck: [[0, 0.2], [0.3, 0.44], [0.6, 0.3], [0.85, 0.38], [WHIRL.rests, 0]], look: [[0, 0.3], [0.24, -0.5], [0.5, 0.42], [0.76, -0.24], [WHIRL.rests, 0]],
    head: [[0, 0], [0.3, 0.2], [0.8, 0.14], [WHIRL.rests, 0]], gape: [[0, 0.2], [0.3, 0.3], [0.9, 0.2], [1.1, 0]], open: [[0, 0.5], [0.3, 0.24], [0.8, 0.3], [WHIRL.rests, 0]], raise: [[0, 0.2], [0.3, 0], [WHIRL.rests, 0]], tail: [[0, 0.1], [0.3, -0.3], [0.85, -0.24], [WHIRL.rests, 0]], fan: [[0, 1.2], [0.4, 0.7], [WHIRL.rests, 1]],
  },
  // Like a top that has lost its string.
  spin: {
    up: [[0, 0], [0.14, -0.14], [0.4, -0.02], [1, -0.05], [HELD.spin, 0]], pitch: [[0, 0], [0.12, 0.1], [0.4, 0]], nod: [[0, 0], [0.14, 0.12], [0.5, 0], [1.1, 0.07], [HELD.spin, 0]], twist: [[0, 0], [0.2, -0.24], [0.8, -0.1], [1.06, 0.2], [1.26, -0.08], [HELD.spin, 0]],
    neck: [[0, 0.1], [0.14, 0.4], [0.45, 0.05], [1, 0.3], [1.3, 0.34], [HELD.spin, 0]], look: [[0, 0], [0.4, -0.3], [1, 0.2], [1.2, -0.35], [1.4, 0.2], [HELD.spin, 0]], gape: [[0, 0.2], [0.2, 0.4], [1.3, 0.25], [HELD.spin, 0]],
    open: [[0, 0], [0.2, 0.9], [0.7, 0.8], [1.15, 0.2], [HELD.spin, 0]], raise: [[0, 0], [0.2, 0.6], [0.7, 0.4], [1.15, 0]], tail: [[0, 0.2], [0.14, 0.4], [0.5, -0.1], [1.1, -0.2], [HELD.spin, 0]], fan: [[0, 0.3], [0.2, 1.5], [0.9, 1.3], [HELD.spin, 1]], grip: [[0, 0.3], [0.2, 0.7], [0.9, 0.7], [1.15, 0]],
  },
  // Its arrow holds, and it does not: over the bar, and there it hangs with its leg in the air.
  stuck: {
    forth: [[0, 0], [0.05, 0.05], [0.16, -0.02], [0.3, 0], [frees, 0], [frees + 0.06, -0.06], [stuck, 0]], up: [[0, 0], [frees - 0.12, 0], [frees, -0.09], [frees + 0.14, 0.12], [frees + 0.28, -0.07], [stuck, 0]],
    roll: [[0, 0], [0.06, 0.05], [0.42, 3.75], [0.64, 2.75], [0.86, 3.36], [1.06, 3.05], [1.3, 3.14], [1.62, 3.14], [1.8, 2.72], [2.12, 6.42], [frees, Math.PI * 2]],
    nod: [[0, 0], [0.06, 0.2], [0.24, 0], [frees, 0], [frees + 0.08, -0.16], [stuck, 0]], stands: [[0, 1], [0.05, 0], [2.08, 0], [frees - 0.1, 1]],
    neck: [[0, 0.1], [0.07, 0.75], [0.3, -0.3], [0.6, 0.3], [0.9, -0.08], [1.7, 0], [1.95, 0.4], [2.14, 0.1], [frees, 0.3], [frees + 0.1, -0.3], [stuck, 0]], look: [[0, 0], [0.8, 0], [1, 0.5], [1.3, -0.5], [1.6, 0.3], [1.8, 0]], gape: [[0, 0.2], [0.08, 0.6], [0.4, 0.1], [0.95, 0.12], [1.05, 0.45], [1.18, 0.1], [1.36, 0.45], [1.5, 0.1], [2.2, 0.1], [stuck, 0]],
    open: [[0, 0], [0.07, -0.05], [0.4, 0.7], [0.8, 0.45], [1.7, 0.5], [2.05, 0.9], [frees, 0.1], [frees + 0.1, 0.7], [stuck, 0]], raise: [[0, 0], [0.3, 0.5], [0.7, 1.05], [1.65, 1], [2.05, 0.3], [frees, 0], [frees + 0.1, 0.5], [stuck, 0]], tail: [[0, 0.2], [0.08, 0.9], [0.4, 0], [0.8, 0.4], [1.7, 0.36], [2.1, -0.2], [stuck, 0]], fan: [[0, 0.2], [0.1, 1.3], [0.8, 1.5], [1.7, 1.4], [stuck, 1]],
    kick: [[0, 0], [0.2, -0.5], [0.5, 0.3], [0.9, 0], [1.02, -0.5], [1.14, 0.45], [1.28, -0.5], [1.42, 0.5], [1.58, 0], [2.1, 0]], draws: [[0, 0], [0.2, 0.14], [0.86, 0.16], [1.02, 0.04], [1.14, 0.18], [1.28, 0.04], [1.42, 0.18], [1.6, 0.1], [1.95, 0.2], [2.2, 0.05]],
    grip: [[0, 0.4], [0.2, 1], [0.86, 0.6], [1.02, -0.3], [1.14, 0.8], [1.28, -0.3], [1.42, 0.8], [1.7, 0.5], [2.15, -0.2], [frees, 0.1], [stuck, 0]], y: [[frees, 0], [frees + 0.14, 0.14], [frees + 0.27, 0], [stuck, 0]],
  },
  // On one toe over the edge, and back, and over it again.
  brink: {
    lean: [[0, 0.05], [0.24, 0.42], [0.5, 0.2], [0.72, -0.13], [1.02, 0.33], [1.32, -0.05], [HELD.brink - 0.4, -0.12], [HELD.brink, 0]], pitch: [[0, 0], [0.24, 0.14], [0.72, -0.2], [1.02, 0.1], [1.34, -0.1], [HELD.brink - 0.3, 0]], up: [[0, 0], [0.12, -0.12], [0.3, 0.05], [0.72, -0.04], [1.02, 0.05], [1.44, -0.08], [1.64, 0.1], [1.8, -0.05], [HELD.brink, 0]], tilt: [[0, 0], [0.3, 0.08], [0.72, -0.1], [1.02, 0.07], [1.4, 0]],
    neck: [[0, 0.1], [0.2, 0.5], [0.5, -0.4], [0.78, 0.2], [1.02, -0.36], [1.36, 0.1], [HELD.brink, 0]], head: [[0, 0], [0.34, 0.7], [0.72, 0.1], [1.05, 0.7], [1.4, 0]], gape: [[0, 0.2], [0.34, 0.6], [0.72, 0.2], [1.02, 0.6], [1.4, 0.1], [HELD.brink, 0]],
    tail: [[0, 0.2], [0.24, -0.6], [0.72, 0.3], [1.02, -0.5], [1.4, 0.1], [HELD.brink, 0]], fan: [[0, 0.3], [0.24, 1.7], [1.1, 1.6], [HELD.brink, 1]], open: [[0, 0], [0.2, 0.9], [1.2, 0.8], [1.6, 0.1], [HELD.brink, 0]], grip: [[0, 0.2], [0.24, 0.42], [1.2, 0.4], [1.5, 0]], y: [[1.5, 0], [1.64, 0.13], [1.78, 0], [HELD.brink, 0]],
  },
  // It runs on over nothing, looks down, and then it falls.
  over: {
    stands: [[0, 1], [0.12, 0]], neck: [[0, 0.1], [0.14, -0.3], [0.3, 0.5], [0.42, 0.6], [0.6, -0.6], [HELD.over, -0.8]], head: [[0, 0], [0.2, 0.1], [0.32, 0.9], [0.44, 0.8], [0.6, -0.3], [HELD.over, -0.4]], gape: [[0, 0.2], [0.3, 0.1], [0.44, 0.8], [HELD.over, 0.7]],
    pitch: [[0, 0], [0.36, -0.12], [0.8, 0.8], [HELD.over, 2.9]], tilt: [[0.36, 0], [HELD.over, 0.2]], roll: [[0.36, 0], [0.9, 0.5], [HELD.over, 1.7]], draws: [[0, 0.02], [0.36, 0.1], [0.6, 0], [HELD.over, 0]], grip: [[0, 0.3], [0.36, 0.3], [0.5, -0.4], [HELD.over, -0.3]],
    open: [[0, 0.1], [0.2, 0.8], [0.44, 1.2], [HELD.over, 1.3]], raise: [[0, 0], [0.36, 0.5], [0.6, 1.6], [HELD.over, 1.9]], tail: [[0, 0.2], [0.36, 0], [0.7, 0.7], [HELD.over, 0.8]], fan: [[0, 0.3], [0.4, 1.4], [HELD.over, 0.7]],
  },
  flinch: {
    lean: [[0, 0], [0.09, -0.09], [0.28, 0]], up: [[0, 0], [0.08, -0.05], [0.28, 0]], nod: [[0, 0], [0.07, -0.1], [0.28, 0]], twist: [[0, 0], [0.08, 0.16], [0.18, -0.05], [0.28, 0]], neck: [[0, 0], [0.1, -0.24], [0.2, 0.05], [0.28, 0]], gape: [[0, 0], [0.07, 0.4], [0.24, 0]], open: [[0, 0], [0.08, 0.4], [0.28, 0]], tail: [[0, 0], [0.1, 0.24], [0.28, 0]],
  },
  stagger: {
    lean: [[0, 0], [0.12, -0.3], [0.4, 0.14], [0.64, -0.06], [0.9, 0]], tilt: [[0, 0], [0.16, 0.12], [0.45, -0.12], [0.9, 0]], up: [[0, 0], [0.12, 0.03], [0.36, -0.13], [0.9, 0]], pitch: [[0, 0], [0.12, -0.2], [0.4, 0.14], [0.66, -0.04], [0.9, 0]], roll: [[0, 0], [0.16, 0.42], [0.42, -0.24], [0.66, 0.08], [0.9, 0]],
    neck: [[0, 0], [0.12, -0.6], [0.36, 0.5], [0.62, 0.14], [0.9, 0]], look: [[0, 0], [0.2, 0.4], [0.46, -0.4], [0.9, 0]], gape: [[0, 0], [0.1, 0.7], [0.4, 0.2], [0.8, 0]], open: [[0, 0], [0.14, 1], [0.44, 0.3], [0.9, 0]], raise: [[0, 0], [0.14, 0.7], [0.44, 0], [0.9, 0]], tail: [[0, 0], [0.16, 0.5], [0.42, -0.3], [0.9, 0]], fan: [[0, 1], [0.16, 1.6], [0.9, 1]],
  },
  // It turns over about its arrow once more, its leg gives way, and it lies down as scrap does.
  death: {
    roll: [[0, 0], [0.1, -0.25], [0.5, 2.1], [0.72, 1.55], [0.86, 1.7], [1.2, 1.64]], up: [[0, 0], [0.12, 0.08], [0.3, -0.1], [0.58, -0.74], [0.7, -0.66], [0.82, -0.76], [1.2, -0.77]], pitch: [[0, 0], [0.12, -0.26], [0.58, 0.16], [0.74, 0], [1.2, 0.03]], yaw: [[0, 0], [0.7, 0.9], [1.2, 1]],
    stands: [[0, 1], [0.12, 1], [0.24, 0]], kick: [[0.12, 0], [0.5, -0.5], [0.8, -0.2], [1.2, -0.24]], draws: [[0.12, 0], [0.5, 0.26], [1.2, 0.3]], neck: [[0, 0], [0.12, -0.7], [0.5, 0.2], [0.62, 0.55], [0.8, 0.36], [1.2, 0.4]], gape: [[0, 0], [0.1, 0.9], [0.6, 0.3], [1.2, 0.4]],
    open: [[0, 0], [0.14, 1.1], [0.6, 0.1], [1.2, 0.05]], raise: [[0, 0], [0.14, 0.9], [0.6, 0.1], [1.2, 0]], tail: [[0, 0], [0.14, 0.6], [0.6, -0.3], [1.2, -0.2]], fan: [[0, 1], [0.14, 1.7], [0.7, 0.3], [1.2, 0.3]], grip: [[0, 0], [0.3, -0.3], [0.8, 0.9], [1.2, 1]],
  },
};

// ---------- Its leg ----------

const [scratch, back, turn] = [new Matrix4(), new Matrix4(), new Quaternion()];
const DROP = HIP[1] / 100;
/** Sets its spike down where it belongs: its leg turns at the hip and slides as far into the body as it must. */
function leg(rig: Rig, p: Posture): void {
  const v = new Vector3(p.x, p.y, p.z).applyMatrix4(back.copy(rig.world("body", scratch)).invert());
  v.sub(new Vector3(0, (HIP[1] - AXLE) / 100, 0));
  const far = v.length() || 1e-3;
  const to = v.divideScalar(far);
  const x = lerp(-p.kick, Math.asin(-to.z), p.stands);
  const z = lerp(p.aside, Math.atan2(to.x, -to.y), p.stands);
  const pull = lerp(p.draws, Math.max(-0.12, DROP - far), p.stands);
  rig.turn("leg", x, 0, z);
  const way = new Vector3(0, 1, 0).applyQuaternion(rig.turns[rig.at("leg")]!).multiplyScalar(pull);
  rig.move("leg", way.x, way.y, way.z);
  // Its toes keep flat to the floor however its leg leans.
  rig.world("leg", scratch).decompose(new Vector3(), turn, new Vector3());
  rig.turns[rig.at("claw")]!.slerp(turn.invert(), p.stands);
  TOE_NAMES.forEach((name, i) => {
    const across = new Vector3(Math.cos(TOE_WAYS[i]!), 0, -Math.sin(TOE_WAYS[i]!));
    rig.turns[rig.at(name)]!.setFromAxisAngle(across, p.grip * 0.75);
    rig.turns[rig.at(`${name}tip`)]!.setFromAxisAngle(across, p.grip * 0.95);
  });
}

/** How far each feather of its tail goes with the fan. */
const SPREADS = [1.5, 0.5, -0.5, -1.5, 0] as const;
/** `shut` 0 to 1: its iron lids. `wind` lifts what is loose. */
function take(rig: Rig, p: Posture, shut: number, t: number, flutter = 0): void {
  rig.turn("root", p.lean, 0, -p.tilt);
  rig.move("frame", 0, p.up, p.forth).turn("frame", p.pitch, p.yaw);
  rig.turn("body", p.nod, p.twist, p.roll);
  rig.turn("neck", p.neck, p.look * 0.45).turn("head", p.head, p.look * 0.55);
  rig.turn("beak", p.gape * 0.7);
  // Shut, they leave a slit, like the eye of somebody who only seems to sleep.
  rig.turn("lidUp", shut * 1.28).turn("lidLow", -shut * 1.28);
  for (const [name, s] of SIDES) {
    rig.turn(`wing${name}`, 0, -p.open * 0.8 * s, p.raise * 0.9 * s);
    rig.turn(`quills${name}`, 0, (-p.open * 0.35 + flutter * 0.1 * Math.sin(t * 31 + s)) * s, p.raise * 0.25 * s);
  }
  rig.turn("tail", p.tail * 0.6);
  FEATHERS.forEach((name, i) => rig.turn(name, SPREADS[i]! * (p.fan - 1) * 0.17 + p.tail * 0.12 * SPREADS[i]! + flutter * 0.05 * Math.sin(t * 27 + i * 2)));
  leg(rig, p);
}

// ---------- Its ways to go ----------

const share = (x: number): number => x - Math.floor(x);
/** A hop or a bound, by the metres it has come: while its spike stands it does not move, and all of it goes over it like a vaulter over his pole. */
function strideOf({ trod, way, speed }: Moment, { long, stands, high, lifts }: { long: number; stands: number; high: number; lifts: number }): { k: number; goes: number; along: number; left: number; x: number; y: number; z: number; up: number; off: number } {
  const fast = Math.hypot(speed.ahead, speed.left);
  const goes = smooth(0.1, 1.2, fast);
  const k = share((trod ?? way) / long);
  const half = (stands * long) / 2;
  const u = Math.max(0, (k - stands) / (1 - stands));
  const [u2, u3] = [u * u, u * u * u];
  // In the air it leaves and lands at the speed of the floor.
  const back_ = -long * (1 - stands);
  const off = k < stands ? half - k * long : -half * (2 * u3 - 3 * u2 + 1) + back_ * (u3 - 2 * u2 + u) + half * (3 * u2 - 2 * u3) + back_ * (u3 - u2);
  const [ahead, left] = fast > 1e-3 ? [speed.ahead / fast, speed.left / fast] : [0, 0];
  return {
    k, goes, along: ahead, left, off, x: off * left * goes, z: off * ahead * goes, y: k < stands ? 0 : goes * lifts * Math.sin(Math.PI * u) ** 2,
    up: goes * high * Math.cos((k - stands - (1 - stands) / 2) * Math.PI * 2),
  };
}
function hop(rig: Rig, moment: Moment, shut: number): void {
  const { time, seed } = moment;
  const s = strideOf(moment, HOP);
  // Its body rises with its leg, its tail and its wings come after, and its head stays where it was and then catches up.
  const wave = (late: number): number => Math.cos((s.k - late - HOP.stands - (1 - HOP.stands) / 2) * Math.PI * 2) * s.goes;
  take(rig, {
    ...STILL, x: s.x, y: s.y, z: s.z, up: s.up - 0.03 * s.goes, lean: 0.07 * s.along * s.goes, tilt: -0.07 * s.left * s.goes,
    pitch: -0.05 * wave(-0.22), nod: 0.07 * s.along * s.goes + 0.05 * wave(-0.18), neck: 0.12 * wave(0.12) + 0.08 * s.goes, head: -0.1 * wave(0.2), look: 0.05 * drift(time, seed, 0.6),
    forth: 0, open: 0.24 * Math.max(0, wave(-0.12)) + 0.05, raise: 0.26 * Math.max(0, wave(-0.08)), tail: -0.3 * wave(0.16), fan: 1 + 0.25 * wave(0.1), grip: s.y > 0 ? 0.75 * Math.sin(Math.PI * Math.min(1, s.y / HOP.lifts) * 0.5) * s.goes : -0.06 * s.goes, gape: 0.05,
  }, shut, time);
}
/** Its arrow and its head lie quite still; all that goes is the one leg under them. */
function charge(rig: Rig, moment: Moment, shut: number): void {
  const { time } = moment;
  const s = strideOf(moment, BOUND);
  take(rig, {
    ...STILL, x: s.x, y: s.y, z: s.z, up: s.up - 0.06, lean: 0.03, nod: 0.13, neck: 0.62, head: -0.42, gape: 0.35 + 0.1 * Math.sin(time * 40), open: 0.12, raise: 0.1, tail: 0.75 + 0.06 * Math.sin(time * 23), fan: 0.2,
    grip: lerp(-0.05, 0.5, smooth(0, BOUND.lifts, s.y)),
  }, shut, time, 1);
}

/** Places its arrow creaks round to while it waits, and stays at. */
const CREAKS = [0, 0.16, 0.16, -0.1, -0.1, 0.05] as const;
/** On its spike: it cannot stand still, so it corrects itself all the while; and its arrow creaks round by itself, a little too far each time. */
function idle(rig: Rig, { time, seed }: Moment, shut: number): void {
  const [round, own] = [5, time + seed * 1.37];
  const creaks = (at: number): number => {
    const u = share(at / round) * CREAKS.length;
    const [i, k] = [Math.floor(u), share(u)];
    return lerp(CREAKS[(i + CREAKS.length - 1) % CREAKS.length]!, CREAKS[i]!, ease(0, 0.42, k));
  };
  const [arrow, body] = [swing(creaks, own, { hz: 1.7, damp: 0.24 }), swing(creaks, own - 0.12, { hz: 1.3, damp: 0.3 })];
  const u = share(own / round) * round;
  // Its habit: it stretches up as if to crow, and nothing comes but a creak.
  const crows = flow([[3.1, 0], [3.4, -0.25], [3.72, 1], [4.05, 0.92], [4.45, 0], [5, 0]], u);
  const [sway, aside] = [drift(own, 1, 0.42), drift(own, 5, 0.36)];
  take(rig, {
    ...STILL, lean: 0.028 * sway - 0.05 * crows, tilt: 0.03 * aside, up: 0.012 * Math.sin(own * 1.9) + 0.035 * crows, yaw: arrow, twist: (body - arrow) * 0.7, pitch: -0.03 * sway - 0.04 * crows,
    neck: -0.26 * crows + 0.03 * Math.sin(own * 1.9 - 0.6), head: -0.3 * crows, look: -(arrow * 1.5) * (1 - Math.abs(crows)), gape: Math.max(0, crows) * (0.55 + 0.06 * Math.sin(own * 38)), open: 0.05 + 0.05 * Math.sin(own * 1.9 - 1) + 0.22 * Math.max(0, crows), raise: 0.12 * Math.max(0, crows),
    tail: 0.06 * Math.sin(own * 1.9 - 1.3) - 0.22 * crows, fan: 1 + 0.05 * Math.sin(own * 1.3) + 0.3 * crows,
  }, shut, time);
}

/** What its rules tell it: how far its lids are shut. */
export interface Told { shut: number }
export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const shut = (moment.own as Told | undefined)?.shut ?? 0;
  const { time, seed } = moment;
  if (act === "idle") return idle(rig, moment, shut);
  if (act === "walk") return hop(rig, moment, shut);
  if (act === "charge") return charge(rig, moment, shut);
  const p = played(SCORES[act] ?? {}, t);
  let flutter = 0;
  switch (act) {
    case "windup": {
      // Its body comes after its arrow, which its rules swing; once it has locked, it trembles in its held line.
      p.twist += -0.22 * Math.exp(-4.6 * t) * Math.cos(13 * t - 0.5) * smooth(0, 0.1, t) * (1 - smooth(locks - 0.1, locks, t));
      p.pitch += 0.05 * Math.exp(-Math.max(0, t - locks) * 14) * Math.sin(Math.max(0, t - locks) * 75);
      p.tilt += 0.012 * Math.sin(t * 61) * smooth(locks + 0.1, warns - 0.1, t);
      break;
    }
    case "coil": p.yaw += 0.012 * Math.sin(t * 58) * smooth(0.4, 0.7, t); break;
    case "whirl": flutter = 1; break;
    case "spin": {
      // It leans outwards, and where it leans goes round and round as with a top that slows down.
      const [far, goes] = [0.2 * smooth(0.05, 0.3, t) * (1 - smooth(0.95, 1.5, t)), t * 9 - t * t * 1.6];
      p.lean += far * Math.cos(goes);
      p.tilt += far * Math.sin(goes);
      flutter = 1 - smooth(0.5, 1.1, t);
      break;
    }
    case "stuck":
      // The shaft hums.
      p.pitch += 0.045 * Math.exp(-t * 4.5) * Math.sin(t * 70) + 0.02 * smooth(0.9, 1.1, t) * (1 - smooth(1.5, 1.7, t)) * Math.sin(t * 24);
      break;
    case "brink": p.raise += (0.55 + 0.6 * Math.sin(t * 19)) * smooth(0.04, 0.2, t) * (1 - smooth(1.2, 1.5, t)); break;
    case "over": {
      const runs = 1 - smooth(0.3, 0.42, t);
      p.kick += runs * 0.75 * Math.sin(t * 34) + (1 - runs) * 0.25 * Math.sin(t * 17);
      p.draws += runs * 0.09 * Math.cos(t * 34);
      p.raise += 0.5 * Math.sin(t * 26) * (1 - smooth(0.4, 0.7, t));
      flutter = 1;
      break;
    }
    case "rest": p.lean += 0.05 * Math.sin(t * 7) * (1 - smooth(0.7, 1.15, t)); p.tilt += 0.06 * Math.cos(t * 7) * smooth(0, 0.2, t) * (1 - smooth(0.7, 1.15, t)); break;
    case "death": p.pitch += 0.01 * Math.sin(seed); break;
  }
  take(rig, p, act === "rise" && !moment.own ? 0 : shut, time, flutter);
}

export function glow(act: string, t: number, { time, seed }: Moment): Glow {
  const breath = 1 + 0.08 * Math.sin(time * 2.3 + seed);
  const lit = (weak: number, threat: number, gone = 0): Glow => ({ weak, threat, gone });
  switch (act) {
    case "rise": return lit(breath, 0.6 * (1 - smooth(0.4, 0.8, t)), 1 - smooth(0, 0.2, t));
    case "windup": return lit(lerp(breath, 1.7, smooth(0.5, locks, t)), through([[locks - 0.06, 0], [locks + 0.05, 2.4], [locks + 0.2, 1.4], [warns, 2.2]], t));
    case "charge": return lit(1.5, 2.3);
    case "coil": return lit(lerp(breath, 1.5, smooth(0.2, 0.5, t)), 1.7 * smooth(0.25, 0.8, t));
    case "whirl": return lit(1.4, 2.2 * (1 - smooth(0.36, 0.5, t)));
    case "stuck": return lit(1.75 + 0.2 * Math.sin(t * 9), 1.6 * (1 - smooth(0, 0.35, t)));
    case "brink": case "spin": return lit(1.55 + 0.15 * Math.sin(t * 9), 1.8 * (1 - smooth(0, 0.3, t)));
    case "rest": case "stagger": return lit(1.45, 0);
    case "death": return lit(1.8 * (1 - smooth(0.1, 0.5, t)), 0, smooth(0.45, 1.2, t));
    default: return lit(breath, 0);
  }
}
