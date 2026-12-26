import type { PersonModel } from "./people";
import { crossed, type P3, unit } from "./sdf";
import { BONES, JOINT } from "./skeleton";

/**
 * Closes a modelled hand into a fist. The hands have one bone each and are modelled hanging open, by `hand()` in
 * assets/campaign-models/body.rhai. That recipe says where the middle of every finger runs, so each finger can be
 * bent along it: this finds, for every corner of the model, where it is and which way it faces in the fist.
 */
export interface Fist {
  /** From the open hand to the fist, in metres; 0 for whatever is no finger. */
  move: Float32Array;
  /** `normal` and `soft` of the model as they are in the fist. */
  normal: Int8Array;
  soft: Int8Array;
}

/** How far the banisher's fingers curl in the model, as `hands()` in banisher.rhai asks. */
const CURL = 0.95;
/** Root, lengths, spread, curl and thickness of each finger, from the first to the little one. */
const FINGERS = [
  [0.029, -0.086, [0.034, 0.024, 0.019], 0.1, 0.75, 0.01], [0.0095, -0.09, [0.037, 0.027, 0.02], 0.02, 0.85, 0.0103],
  [-0.0105, -0.088, [0.034, 0.025, 0.02], -0.05, 1, 0.0098], [-0.0295, -0.082, [0.027, 0.019, 0.017], -0.14, 1.15, 0.0086],
] as const;
/** How far each joint of a finger has turned in the fist, in radians from straight on. */
const CLOSED = [1.35, 2.95, 4.05] as const;
const THUMB: readonly P3[] = [[0, -0.012, 0.016], [-0.006, -0.032, 0.036], [-0.013, -0.058, 0.052], [-0.02, -0.083, 0.057], [-0.025, -0.102, 0.056]];
/** The thumb lies across the first two fingers. */
const THUMB_CLOSED: readonly P3[] = [[0, -0.012, 0.016], [-0.009, -0.034, 0.035], [-0.03, -0.055, 0.046], [-0.052, -0.069, 0.036], [-0.06, -0.077, 0.014]];

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const size = (a: P3): number => Math.hypot(...a);

/** Turns `v` the shortest way that carries direction `from` onto `to`. */
function swing(v: P3, from: P3, to: P3): P3 {
  const axis = crossed(from, to);
  const c = dot(from, to);
  const k = dot(axis, v) / (1 + c + 1e-6);
  const w = crossed(axis, v);
  return [v[0] * c + w[0] + axis[0] * k, v[1] * c + w[1] + axis[1] * k, v[2] * c + w[2] + axis[2] * k];
}
/** Turns `v` about the axis that runs across the palm. */
const roll = ([x, y, z]: P3, a: number): P3 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

/** A finger or thumb as rings along its middle, open and closed, and what turns with each ring. */
interface Digit {
  open: P3[];
  closed: P3[];
  ahead: P3[];
  turn: ((v: P3) => P3)[];
}

const digits: Digit[] = FINGERS.map(([root, down, lengths, spread, curls]) => {
  const run = (bends: readonly number[]): P3[] => {
    let p: P3 = [-0.004, down, root];
    const path: P3[] = [add(p, [0, 0.012, 0]), p];
    bends.forEach((b, k) => path.push(p = add(p, [-Math.sin(b) * lengths[k]!, -Math.cos(b) * lengths[k]!, spread * Math.max(0, Math.cos(b)) * lengths[k]!])));
    return path;
  };
  let bend = 0.1;
  const opened = [0.35, 0.5, 0.42].map((share) => (bend += CURL * curls * share));
  // A ring sits between two bones and turns half as far as the second does over the first.
  const at = (bends: readonly number[]): number[] => [0, bends[0]! / 2, (bends[0]! + bends[1]!) / 2, (bends[1]! + bends[2]!) / 2, bends[2]!];
  const [was, will] = [at(opened), at(CLOSED)];
  const open = run(opened);
  return { open, closed: run(CLOSED), ahead: tangents(open), turn: was.map((a, k) => (v: P3) => roll(v, a - will[k]!)) };
});
digits.push({
  open: [...THUMB], closed: [...THUMB_CLOSED], ahead: tangents(THUMB),
  turn: tangents(THUMB).map((from, k) => (v: P3) => swing(v, from, tangents(THUMB_CLOSED)[k]!)),
});

function tangents(path: readonly P3[]): P3[] {
  return path.map((_, k) => unit(sub(path[Math.min(k + 1, path.length - 1)]!, path[Math.max(k - 1, 0)]!)));
}

/** From the hand as it is modelled at the origin to where it hangs on the left arm, and back. */
const [TURN, TILT] = [(-38 * Math.PI) / 180, (24 * Math.PI) / 180];
const AT: P3 = [JOINT.wrist[0] + 0.01, JOINT.wrist[1] - 0.018, JOINT.wrist[2]];
const yaw = ([x, y, z]: P3, a: number): P3 => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const outward = (v: P3): P3 => roll(yaw(v, TURN), TILT);
const inward = (v: P3): P3 => yaw(roll(v, -TILT), -TURN);

/** The ring of a digit that a point belongs to and how far the point lies from its middle. */
function ringOf({ open, ahead }: Digit, p: P3): { ring: number; off: number } {
  let best = { ring: 0, off: Infinity, miss: Infinity };
  open.forEach((middle, ring) => {
    const d = sub(p, middle);
    const along = Math.abs(dot(d, ahead[ring]!));
    const off = Math.sqrt(Math.max(0, dot(d, d) - along * along));
    const miss = along + Math.max(0, off - 0.016) * 2;
    if (miss < best.miss) best = { ring, off, miss };
  });
  return { ring: best.ring, off: best.miss };
}

export function fistOf({ corners, position, normal, soft, joint }: Pick<PersonModel, "corners" | "position" | "normal" | "soft" | "joint">): Fist {
  const out: Fist = { move: new Float32Array(corners * 3), normal: normal.slice(), soft: soft.slice() };
  const hands = [BONES.indexOf("handL"), BONES.indexOf("handR")];
  // The palm, each finger and the thumb share no points, so triangles that touch belong to one of them.
  const parts = new Map<string, number>();
  const same: number[] = [];
  const root = (i: number): number => (same[i] === i ? i : (same[i] = root(same[i]!)));
  const name = (c: number): string => `${position[c * 3]},${position[c * 3 + 1]},${position[c * 3 + 2]}`;
  const held: number[] = [];
  for (let t = 0; t < corners; t += 3) {
    if (![0, 1, 2].every((k) => hands.includes(joint[(t + k) * 4]!))) continue;
    const ids = [0, 1, 2].map((k) => {
      const key = name(t + k);
      if (!parts.has(key)) parts.set(key, same.push(same.length) - 1);
      return root(parts.get(key)!);
    });
    same[ids[1]!] = ids[0]!;
    same[root(ids[2]!)] = root(ids[0]!);
    held.push(t, t + 1, t + 2);
  }
  const groups = new Map<number, number[]>();
  for (const c of held) {
    const part = root(parts.get(name(c))!);
    groups.set(part, [...(groups.get(part) ?? []), c]);
  }
  for (const group of groups.values()) {
    const side = position[group[0]! * 3]! < 0 ? -1 : 1;
    const read = (from: ArrayLike<number>, c: number, step: number): P3 => [from[c * step]! * side, from[c * step + 1]!, from[c * step + 2]!];
    const points = group.map((c) => inward(sub(read(position, c, 3), AT)));
    // Every digit fits its own path to the thickness of a finger; the palm fits none.
    const fits = digits.map((digit) => Math.max(...points.map((p) => ringOf(digit, p).off)));
    const digit = digits[fits.indexOf(Math.min(...fits))]!;
    if (Math.min(...fits) > 0.012) continue;
    group.forEach((c, i) => {
      const { ring } = ringOf(digit, points[i]!);
      const turn = digit.turn[ring]!;
      const moved = outward(sub(add(digit.closed[ring]!, turn(sub(points[i]!, digit.open[ring]!))), points[i]!));
      out.move.set([moved[0] * side, moved[1], moved[2]], c * 3);
      for (const [from, to] of [[normal, out.normal], [soft, out.soft]] as const) {
        const v = read(from, c, 4);
        const length = size(v);
        const faced = outward(turn(inward(v)));
        [faced[0] * side, faced[1], faced[2]].forEach((x, k) => { to[c * 4 + k] = Math.round(Math.max(-127, Math.min(127, x * (length > 127 ? 127 / length : 1)))); });
      }
    });
  }
  return out;
}
