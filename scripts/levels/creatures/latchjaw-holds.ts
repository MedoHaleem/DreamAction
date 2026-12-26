import { type Quaternion, Vector3 } from "three";
import { norm, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { ARMS, basis, FORE, type Reach, UPPER } from "./latchjaw-arms";
import { ASIDE, HINGE } from "./latchjaw-shape";
import { drift } from "./motion";
import { mix } from "./terror-kit";

/** Where the four arms of Latch-Jaw are in each thing that it does, in the frame's own metres. */

type Curl = Reach["curl"];
const all = (k: number, thumb = k): Curl => [k, k, k, k, thumb];
const axes = (turn: Quaternion): Vec3[] => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([x, y, z]): Vec3 => { const v = new Vector3(x, y, z).applyQuaternion(turn); return [v.x, v.y, v.z]; });
/** Which way an arm goes with its elbow, and how far its hand is from its shoulder. */
const spanOf = ({ from, wrist, bend }: Reach): [Quaternion, number] => {
  const line: Vec3 = [wrist[0] - from[0], wrist[1] - from[1], wrist[2] - from[2]];
  return [basis(norm(line), bend), Math.hypot(...line)];
};
/** Leads one hold into another: the arm turns about its shoulder and about itself in one, so that the hand comes round in an arc and the elbow never snaps through. */
export function blendReach(a: Reach, b: Reach, k: number): Reach {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const [[p, far], [q, long]] = [spanOf(a), spanOf(b)];
  const [along, , bend] = axes(p.slerp(q, k));
  // A hand turns over the shortest way.
  const [way, , palm] = axes(basis(norm(a.way), a.palm).slerp(basis(norm(b.way), b.palm), k));
  const from = mix(a.from, b.from, k);
  return {
    from, wrist: from.map((v, n) => v + along[n]! * lerp(far, long, k)) as unknown as Vec3, bend, way, palm,
    curl: a.curl.map((v, i) => lerp(v, b.curl[i]!, k)) as unknown as Curl, spread: lerp(a.spread, b.spread, k),
  };
}
export const moved = (r: Reach, x: number, y: number, z: number): Reach => ({ ...r, wrist: [r.wrist[0] + x, r.wrist[1] + y, r.wrist[2] + z] });
/** The same place on the door when that stands open by so much. */
const onDoor = ([x, y, z]: Vec3, open: number): Vec3 => {
  const [c, s, a, b] = [Math.cos(open), Math.sin(open), x - HINGE[0], z - HINGE[2]];
  return [HINGE[0] + a * c - b * s, y, HINGE[2] + a * s + b * c];
};
/** A direction said for the shut door, as it is when that stands open. */
const turnedWith = ([x, y, z]: Vec3, open: number): Vec3 => [x * Math.cos(open) - z * Math.sin(open), y, x * Math.sin(open) + z * Math.cos(open)];
/**
 * Which way an elbow stands out from the line between shoulder and wrist. Between one hold and the next an arm turns about its shoulder,
 * and its elbow with it: so no arm ever has to turn inside out. The upper hands bend theirs down at first, the lower ones up.
 */
const down = (i: number): number => (i < 2 ? -0.8 : 0.8);

/** Hands feel about beside the door, each at its own pace, and the fourth holds the door's edge. */
export function grope(i: number, time: number, seed: number, open: number): Reach {
  const { at, elbow, wrist, way, palm } = ARMS[i]!;
  const n = seed * 1.7 + i * 3.1;
  const bend = norm(elbow.map((v, k) => v - (at[k]! * FORE + wrist[k]! * UPPER) / (FORE + UPPER)) as unknown as Vec3);
  // A wave runs through the fingers from the little one to the first, sometimes strong, mostly weak.
  const wave = (f: number): number => (0.5 + 0.5 * drift(time, n + 5, 0.21)) * Math.sin(time * 4.3 + n + f * 0.7);
  // With the door ajar one sees where they begin: they grow out of the black at the bottom of the hole.
  const near = smooth(0.2, 0.5, open);
  const shoulder: Vec3 = [at[0] - 0.04 * near, at[1], at[2] - 0.045 * near];
  if (i === 3) {
    // Now and then a finger lifts off and takes a new hold.
    const lifts = (f: number): number => Math.max(0, drift(time - f * 0.09, n, 0.36) - 0.45) * 0.5;
    return { from: [at[0] + 0.1 * near, at[1] + 0.08 * near, at[2] - 0.065 * near], wrist: onDoor(wrist, open), bend, way: turnedWith([way[0], way[1] + 0.05 * drift(time, n, 0.2), way[2]], open), palm: turnedWith(palm, open), curl: [0.62 - lifts(0), 0.6 - lifts(1), 0.6 - lifts(2), 0.58 - lifts(3), 0.35], spread: 0.1 };
  }
  const [a, b, c] = [drift(time, n, 0.31), drift(time, n + 1, 0.37), drift(time, n + 2, 0.43)];
  const base = [0.08, 0.1, 0.24][i]!;
  return {
    from: shoulder, bend,
    wrist: [wrist[0] + 0.1 * a, wrist[1] + 0.15 * b, wrist[2] + 0.1 * c + 0.03 * near],
    way: [way[0] + 0.3 * drift(time, n + 3, 0.45) + 0.12 * a, way[1] + 0.32 * drift(time, n + 4, 0.4) + 0.25 * b, way[2] + 0.12 * c],
    palm: [palm[0] + 0.25 * b, palm[1] + 0.2 * a, palm[2]],
    curl: [0, 1, 2, 3, 4].map((f) => base + 0.24 * wave(f)) as unknown as Curl, spread: 0.6 + 0.35 * c,
  };
}
/** Folded away in the dark behind the door: two lie, and the two that will go to the other side hang and stand. */
const AWAY: readonly (readonly [from: Vec3, wrist: Vec3, bend: Vec3])[] = [
  [[-0.27, 1.76, -0.05], [0.04, 1.84, -0.05], [0, -1, 0]], [[-0.08, 1.5, -0.05], [-0.06, 1.12, -0.05], [-1, 0, 0]],
  [[-0.27, 0.62, -0.05], [0.04, 0.52, -0.05], [0, 1, 0]], [[0.02, 0.92, -0.05], [0, 1.3, -0.05], [-1, 0, 0]],
];
export function hidden(i: number): Reach {
  const [from, wrist, bend] = AWAY[i]!;
  return { from, wrist, bend, way: norm([wrist[0] - from[0], wrist[1] - from[1], 0]), palm: [0, 0, i % 2 ? -1 : 1], curl: all(0.35), spread: 0 };
}
/** Two to each side: which way, and whether above. */
const SPLAY = [[1, 1], [-1, -1], [1, -1], [-1, 1]] as const;
/** The picture it stands in before the blow: all four flung wide, like legs of a spider; `far` draws them back further. */
export function splayed(i: number, time: number, far: number): Reach {
  const [s, up] = SPLAY[i]!;
  const n = i * 2.3;
  const y = up > 0 ? 1.44 : 0.8;
  const quiver = (k: number): number => 0.012 * drift(time, n + k, 2.6);
  const x = s * (0.63 + 0.05 * far) + (i % 2 ? 0.03 : 0);
  return {
    from: [s * 0.17, y, -0.05], bend: [s * 0.6, -up * 0.75, 0.3],
    wrist: [x + quiver(0), y + up * (0.35 + 0.05 * far) - (up > 0 ? 0 : -0.08) + quiver(1), 0.34 - 0.07 * far + quiver(2)],
    way: [s * (up > 0 ? 0.42 : 0.75), up > 0 ? 0.85 : -0.38, 0.42], palm: [-s * 0.35, -up * 0.1, 1],
    curl: [0.16, 0.12, 0.12, 0.16, -0.1].map((v, f) => v + 0.03 * drift(time, n + f, 2)) as unknown as Curl, spread: 1.1,
  };
}
/** Closed about him: `pull` draws what they hold to the door. */
export function clasped(i: number, pull: number): Reach {
  const [s, up] = SPLAY[i]!;
  const y = [1.47, 0.84, 1.0, 1.33][i]!;
  return {
    from: [s * 0.17, up > 0 ? 1.44 : 0.8, 0.03], bend: [s, -up * 0.25, 0.1],
    wrist: [s * (0.13 - 0.04 * pull) - ASIDE, y, 0.86 - 0.14 * pull - (i % 2 ? 0.05 : 0)],
    way: [-s * (0.72 + 0.2 * pull), up * 0.06, 0.62 - 0.4 * pull], palm: [-s * 0.55, 0, -0.8], curl: all(0.3 + 0.22 * pull, 0.2 + 0.2 * pull), spread: 0.25 * (1 - pull),
  };
}
/** Where they stick: from how high, the wrist, where the fingers and the palm point. Three flail beside the frame, and one claws at the door from outside. */
const STUCK: readonly (readonly [number, Vec3, Vec3, Vec3])[] = [
  [1.4, [0.82, 1.62, 0.42], [0.6, 0.7, 0.3], [-0.2, -0.3, 1]], [1.1, [0.9, 1.08, 0.46], [0.9, -0.1, 0.4], [0, -0.7, -0.7]],
  [0.8, [0.78, 0.5, 0.44], [0.5, -0.8, 0.2], [-0.3, 0, -1]], [1.56, [0.32, 1.72, 0.62], [-0.85, 0.2, 0.15], [0.1, -0.1, -1]],
];
/** Caught in the door that has fallen shut on them: they thrash as far as they reach. `wild` 0 to 1. */
export function caught(i: number, t: number, wild: number): Reach {
  const n = i * 4.3;
  const [a, b, c] = [drift(t, n, 1.25), drift(t, n + 1, 1.45), drift(t, n + 2, 1.1)];
  const clutch = 0.42 + 0.42 * drift(t, n + 3, 1.7);
  const [y, wrist, way, palm] = STUCK[i]!;
  return {
    from: [0.34, y, -0.07], bend: [0.5, down(i), 0], wrist: [wrist[0] + 0.13 * a * wild, wrist[1] + 0.19 * b * wild, wrist[2] + 0.08 * c * wild],
    way: [way[0] + 0.4 * b * wild, way[1] + 0.55 * a * wild, way[2] + 0.3 * c * wild], palm: [palm[0] + 0.3 * c * wild, palm[1], palm[2] + 0.3 * a * wild],
    curl: [0, 1, 2, 3, 4].map((f) => lerp(0.35, clutch + 0.1 * Math.sin(t * 9 + f), wild)) as unknown as Curl, spread: 0.7 * wild,
  };
}
/** Stretched out before the door, after something to hold on to; `dead` lets them drop where they are. */
export function clutching(i: number, dead: number): Reach {
  const y = [1.5, 1.14, 0.72, 1.66][i]!;
  return {
    from: [0.34, y, -0.07], bend: [0.45, down(i), -0.1], wrist: [0.5 + 0.05 * i + 0.12 * dead, y + 0.08 * (1 - i), 0.68 - 0.36 * dead],
    way: [0.1 + 0.8 * dead, 0.25 - 0.1 * i, 1 - 0.95 * dead], palm: [0.2, -1, 0.1 - 0.6 * dead], curl: all(-0.02 + 0.5 * dead), spread: 1 - 0.8 * dead,
  };
}
