import { Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/banisher";
import { SPELLS } from "../../../src/arena/cards";
import { type Bone, lerp, Rig, smooth } from "../creatures/rig";

/**
 * How Embrace moves, worked out from the seconds since the card was played. No page is needed here.
 * Its own metres: 0, 0, 0 is the floor under the one it holds, +z points to the player. Whoever hugs stands behind it,
 * so the left arm is at +x. Both arms are posed as left ones; the right one is mirrored when it is drawn.
 */

const { closes, bursts, lasts } = SPELLS.embrace;

/** One arm as modelled: straight up, the palm to +z, the thumb to -x. An arm's own units; `sizeFor` turns them into metres. */
export const ARM = { elbow: 1, wrist: 1.95, palm: 0.37 } as const;
/** From the index to the little finger: how far across, where the knuckle is above the wrist, how long, how thick. */
export const FINGERS = [
  { x: -0.128, y: 0.375, long: 0.36, thick: 0.045 },
  { x: -0.043, y: 0.392, long: 0.4, thick: 0.047 },
  { x: 0.043, y: 0.375, long: 0.37, thick: 0.045 },
  { x: 0.122, y: 0.335, long: 0.29, thick: 0.039 },
] as const;
export const THUMB = { at: [-0.105, 0.1, 0.035], way: [-0.6, 0.77, 0.2], long: 0.38, thick: 0.053 } as const;
/** Where the joints of a finger are, as shares of its length. */
export const JOINTS = [0, 0.44, 0.74] as const;

const thumbWay = new Vector3(...THUMB.way).normalize();
const along = (from: V3, way: Vector3, far: number): V3 => [from[0] + way.x * far, from[1] + way.y * far, from[2] + way.z * far];
const digit = (name: string, at: V3, way: Vector3, long: number): Bone[] =>
  JOINTS.map((share, i) => ({ name: name + i, parent: i ? name + (i - 1) : "hand", at: along(at, way, share * long) }));
export const thumbAt: V3 = [THUMB.at[0], ARM.wrist + THUMB.at[1], THUMB.at[2]];
/** These carry a share of the hand's turn along the forearm, so that it does not wring. */
export const TURNS = [["third", 1.45, 1 / 3], ["most", 1.7, 2 / 3], ["cuff", ARM.wrist, 1]] as const;
export const BONES: readonly Bone[] = [
  { name: "upper", at: [0, 0, 0] },
  // Half of the bend, so that the elbow keeps its thickness.
  { name: "bend", parent: "upper", at: [0, ARM.elbow, 0] },
  { name: "fore", parent: "upper", at: [0, ARM.elbow, 0] },
  ...TURNS.map(([name, y]): Bone => ({ name, parent: "fore", at: [0, y, 0] })),
  { name: "hand", parent: "fore", at: [0, ARM.wrist, 0] },
  ...FINGERS.flatMap(({ x, y, long }, i) => digit(`f${i}`, [x, ARM.wrist + y, 0], new Vector3(0, 1, 0), long)),
  ...digit("thumb", thumbAt, thumbWay, THUMB.long),
];

/**
 * Lays down one loose stroke: four points as x, y, z each, that are used again for the next; half its width at the thickest; its colour,
 * 0 violet shade, 0.25 violet, 0.36 orange, 0.55 gold, 1 cream, -1 lavender and -2 the green of the night sky; and whether it lies flat on the floor.
 */
export type Stroke = (points: Float32Array, wide: number, heat: number, flat: boolean) => void;
export const chance = (n: number, salt: number): number => {
  const v = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Draws a stroke towards a place, by so many metres at the most. */
export function drawn(points: Float32Array, to: V3, far: number): void {
  if (far <= 0) return;
  for (let i = 0; i < points.length; i += 3) {
    const [dx, dy, dz] = [to[0] - points[i]!, to[1] - points[i + 1]!, to[2] - points[i + 2]!];
    // What is nearest goes first, so that it is pulled long.
    const k = far / (Math.hypot(dx, dy, dz) + far);
    points[i] = points[i]! + dx * k;
    points[i + 1] = Math.max(0.03, points[i + 1]! + dy * k);
    points[i + 2] = points[i + 2]! + dz * k;
  }
}

/** The one in the arms. */
export interface Body {
  height: number;
  radius: number;
}
/** Metres to one unit of an arm: far bigger than the one it holds, but a Pursuer needs longer ones than a set of teeth. */
export const sizeFor = ({ height }: Body): number => 0.84 + 0.46 * height;
export const chestOf = ({ height }: Body): number => height * 0.56;
/** Where an arm hangs, deep under the floor, across and towards the player; and where it comes through. */
export const rootOf = (body: Body): { x: number; z: number } => ({ x: body.radius * 0.5 + 0.5 * sizeFor(body), z: -0.2 * sizeFor(body) });
export const mouthOf = (body: Body): { x: number; z: number } => ({ x: rootOf(body).x + 0.15 * sizeFor(body), z: rootOf(body).z + 0.02 * sizeFor(body) });

/** Something small would be hidden by two hands so near to each other: how much further apart they lie. */
const smallness = (body: Body): number => 0.05 * sizeFor(body) * (1 - smooth(1.1, 1.7, body.height));

/** How high the hands lie: under its face, off the floor, and never one on the other. */
const handsOf = (body: Body): { low: number; top: number } => {
  const s = sizeFor(body);
  const low = Math.max(0.21 * s, chestOf(body) - 0.25 * s);
  return { low, top: Math.max(low + 0.36 * s, chestOf(body) + 0.1 * s) + smallness(body) };
};

/** How far off the floor it is lifted: slowly, once the hands lie on it. */
export const lifts = (t: number): number => 0.34 * smooth(closes + 0.02, bursts - 0.08, t);

type Key<T> = readonly [second: number, value: T];
/** Through all keys without stopping at each: it slows down only where the way turns back, and at the ends. */
export function flow(keys: readonly Key<number>[], t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1];
  if (t >= keys[last]![0]) return keys[last]![1];
  const i = keys.findIndex(([at]) => at > t) - 1;
  const slope = (n: number): number => (keys[n + 1]![1] - keys[n]![1]) / (keys[n + 1]![0] - keys[n]![0]);
  const speed = (n: number): number => {
    if (n === 0 || n === last) return 0;
    const [a, b] = [slope(n - 1), slope(n)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [[t0, a], [t1, b]] = [keys[i]!, keys[i + 1]!];
  const [h, k] = [t1 - t0, (t - t0) / (t1 - t0)];
  const [k2, k3] = [k * k, k * k * k];
  return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * speed(i) + (3 * k2 - 2 * k3) * b + (k3 - k2) * h * speed(i + 1);
}
const flows = (keys: readonly Key<V3>[], t: number, out: Vector3): Vector3 =>
  out.set(...([0, 1, 2].map((n) => flow(keys.map(([at, v]) => [at, v[n as 0 | 1 | 2]] as const), t)) as unknown as V3));

/**
 * The key poses: a bud, flung wide open, around it and a little too tight, softened, a breath, a squeeze,
 * the hands raised with what they held, and opened as if to let a bird go.
 */
const T = { up: 0.2, open: 0.34, reach: 0.47, hold: closes - 0.01, soft: 0.71, breath: 0.92, squeeze: 1.16, let: bursts, raise: 1.42, given: 1.65, sink: 1.82 } as const;

/** The seconds after which nothing of the arms, the pool or the light is left. */
export const END = lasts - 0.04;
/** How much of an arm has come apart into strokes. */
export const goneAt = (t: number): number => smooth(T.given - 0.02, END - 0.06, t);

/** Poses an arm, in arm units inside and metres outside. `side` is 1 for the left one and -1 for the right, which lies lower and comes a little later. */
export function poseArm(rig: Rig, side: 1 | -1, now: number, body: Body): void {
  const t = side > 0 ? now : now - 0.018;
  const s = sizeFor(body);
  const root = rootOf(body);
  const chest = chestOf(body);
  // One hand above the other, with room for the star between them; the upper one lies further out.
  const { low, top } = handsOf(body);
  const high = side > 0 ? top : low;
  const front = body.radius + (side > 0 ? 0.185 : 0.165) * s;
  const lift = lifts(now) * (1 - smooth(T.given, END, t));
  // Rocks it once, to and fro.
  const rock = 0.03 * s * side * Math.sin((t - closes) * 6) * smooth(closes, closes + 0.25, t) * (1 - smooth(bursts - 0.2, bursts, t));
  const base = new Vector3(
    root.x,
    flow([[0.02, -2.95 * s], [T.up, chest - 1.6 * s], [T.open, chest - 1.22 * s], [T.hold, chest - 1.4 * s], [T.squeeze, chest - 1.42 * s], [T.given, chest - 1.12 * s], [T.sink, chest - 1.2 * s], [END, chest - 2.2 * s]], t),
    root.z,
  );
  if (side > 0) base.y += 2 * smallness(body) * smooth(T.open, T.hold, t);
  const wrist = flows([
    [0.02, [root.x, -1.02 * s, root.z]],
    [T.up, [root.x + 0.02 * s, chest + 0.22 * s, root.z + 0.06 * s]],
    [T.open, [root.x + 0.36 * s, chest + 0.62 * s, root.z + 0.1 * s]],
    [T.hold, [0.23 * s, high - 0.015 * s, front - 0.015 * s]],
    [T.soft, [0.29 * s, high, front + 0.03 * s]],
    [T.breath, [0.315 * s, high + side * 0.03 * s, front + 0.045 * s]],
    [T.squeeze, [0.23 * s, high - side * 0.02 * s, front]],
    [T.let, [0.26 * s, high + 0.005 * s, front + 0.02 * s]],
    [T.raise, [0.56 * s, chest + 0.4 * s, front + 0.2 * s]],
    [T.given, [root.x + 0.2 * s, chest + 0.72 * s, front + 0.06 * s]],
    [T.sink, [root.x + 0.28 * s, chest + 0.66 * s, front - 0.04 * s]],
    [END, [root.x + 0.1 * s, chest - 0.3 * s, root.z + 0.2 * s]],
  ], t, new Vector3());
  // The lower hand reaches further across: from where he stands his own back would hide it.
  if (side < 0) wrist.x -= 0.09 * s * smooth(T.open, T.hold, t) * (1 - smooth(bursts, T.raise, t));
  // It comes around in one sweep, over the front rather than straight through.
  const swept = smooth(T.open, T.hold, t);
  const arc = 4 * swept * (1 - swept);
  wrist.x += rock + 0.08 * s * arc;
  wrist.y += lift;
  wrist.z += 0.2 * s * arc;

  // The elbow points outwards and back.
  const [p, q] = [ARM.elbow * s, (ARM.wrist - ARM.elbow) * s];
  const way = wrist.clone().sub(base);
  const far = Math.min(Math.max(way.length(), 0.3 * s), (p + q) * 0.996);
  way.normalize();
  const out = new Vector3(1, 0, -0.55);
  out.addScaledVector(way, -out.dot(way)).normalize();
  const reach = (p * p - q * q + far * far) / (2 * far);
  const elbow = way.clone().multiplyScalar(reach).addScaledVector(out, Math.sqrt(Math.max(0, p * p - reach * reach)));
  const lower = way.multiplyScalar(far).sub(elbow).normalize();
  const upper = elbow.normalize();
  const up = new Vector3(0, 1, 0);
  const upperTurn = new Quaternion().setFromUnitVectors(up, upper);
  const foreTurn = new Quaternion().setFromUnitVectors(upper, lower).multiply(upperTurn);

  // Where the fingers point, and where the palm looks.
  const slant = side > 0 ? 0.1 : 0.02;
  const fingers = flows([
    [0.05, [0, 1, 0]], [T.up, [-0.1, 1, 0.04]], [T.open, [0.42, 0.9, 0.02]], [T.hold, [-0.97, slant, -0.14]],
    [T.breath, [-0.98, slant + side * 0.06, -0.06]], [T.squeeze, [-0.96, slant, -0.2]], [T.let, [-0.96, slant, -0.18]],
    [T.raise, [0.02, 0.86, 0.5]], [T.given, [0.34, 0.86, 0.3]], [T.sink, [0.48, 0.86, 0.12]], [END, [0.1, 1, 0.05]],
  ], t, new Vector3());
  fingers.z += 0.55 * arc;
  fingers.normalize();
  const palm = flows([
    [0.05, [-1, 0, 0]], [T.up, [-1, 0, 0.15]], [T.open, [-0.72, 0.2, 0.66]], [T.hold, [0.05, -0.05, -1]],
    [T.breath, [-0.04, -0.05, -1]], [T.squeeze, [0.1, -0.05, -1]], [T.let, [0.08, 0, -1]],
    [T.raise, [-0.86, 0.42, -0.2]], [T.given, [-0.85, 0.5, 0.35]], [T.sink, [-0.8, 0.5, 0.45]], [END, [-1, 0, 0.1]],
  ], t, new Vector3());
  palm.x -= 0.6 * arc;
  palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
  const handTurn = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(fingers.clone().cross(palm), fingers, palm));

  rig.reset();
  const own = foreTurn.clone().invert().multiply(handTurn);
  const bent = upperTurn.clone().invert().multiply(foreTurn);
  rig.turns[rig.at("upper")]!.copy(upperTurn);
  rig.turns[rig.at("fore")]!.copy(bent);
  rig.turns[rig.at("bend")]!.identity().slerp(bent, 0.5);
  rig.turns[rig.at("hand")]!.copy(own);
  const twist = 2 * Math.atan2(own.w < 0 ? -own.y : own.y, Math.abs(own.w));
  for (const [name, , share] of TURNS) rig.turn(name, 0, twist * share);
  rig.move("upper", base.x, base.y, base.z).size("upper", s);

  // A bud, an open hand, and then one finger after the other, as far as the one they hold is round.
  const grip = Math.min(0.62, Math.max(0.3, 0.145 / (body.radius / s + 0.09)));
  const curl = (late: number): number =>
    flow([
      [0.08, 0.7], [T.up, 0.42], [T.open, -0.1], [T.reach + late, 0.02], [T.hold + 0.04 + late, grip * 1.04], [T.soft + late, grip * 0.88], [T.breath + late, grip * 0.82],
      [T.squeeze, grip * 1.08], [T.let + late, grip], [T.raise + late * 1.4, 0.24], [T.given + late, -0.08], [T.sink + late, 0.06], [END + 0.05, 0.4],
    ], t);
  const spread = flow([[0.1, -0.02], [T.open, 0.22], [T.reach, 0.17], [T.hold + 0.08, 0.075], [T.squeeze, 0.06], [T.raise, 0.1], [T.given, 0.21], [END, 0.05]], t);
  FINGERS.forEach((_, i) => {
    const c = curl((3 - i) * 0.026);
    rig.turn(`f${i}0`, c * 0.75, 0, spread * (1 - i * 0.7));
    rig.turn(`f${i}1`, c * 1.2);
    rig.turn(`f${i}2`, c * 0.75);
  });
  // While they hold, the thumb lies along the hand, and off the one they hold.
  const tuck = flow([[T.open, 0], [T.hold, 1], [T.let, 1], [T.given, 0]], t);
  const c = lerp(curl(0.05), -0.3, tuck);
  const axis = thumbWay.clone().cross(new Vector3(0, 0, 1)).normalize();
  rig.turns[rig.at("thumb0")]!.setFromAxisAngle(axis, c * 0.35).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), spread * 1.1 - 0.38 * tuck));
  rig.turns[rig.at("thumb1")]!.setFromAxisAngle(axis, c * 0.5);
  rig.turns[rig.at("thumb2")]!.setFromAxisAngle(axis, c * 0.6);
}

// ---------- The star ----------

/** When its light reaches him. */
export const ARRIVES = 1.9;
export const LEAVES = bursts + 0.2;

export interface Star {
  at: V3;
  /** Metres from its middle to its longest point, 0 while it is out, and how bright it is. */
  size: number;
  bright: number;
}
/** How its light beats, like a heart: a strong stroke and a softer one, 0..1. */
const BEATS: readonly Key<number>[] = [[0.7, 0.6], [0.83, 0.35], [0.99, 1], [1.12, 0.6], [1.46, 0.5], [1.58, 0.35], [1.72, 0.5], [ARRIVES + 0.05, 1], [ARRIVES + 0.15, 0.5]];
export const beatAt = (t: number): number => BEATS.reduce((sum, [at, much]) => sum + much * smooth(at - 0.05, at + 0.01, t) * (1 - smooth(at + 0.01, at + 0.15, t)), 0);

/** From where it leaves to his palm, high over what he aims at and down to him from above; `k` is how far along. */
export const wayHome = (from: V3, home: V3, k: number): V3 => {
  const arc = Math.sin(k * Math.PI);
  return [lerp(from[0], home[0], k) + arc * 0.75, lerp(from[1], home[1], k) + arc * 0.95, lerp(from[2], home[2], k)];
};
/** Where the star is on its way; `home` is his palm, in the same metres as everything here. */
export function starWay(t: number, body: Body, home: V3): V3 {
  const s = sizeFor(body);
  const { low, top } = handsOf(body);
  const from: V3 = [0, (low + top) / 2 + lifts(t), body.radius + 0.4 * s];
  const rise = 0.5 * s * smooth(bursts, LEAVES + 0.22, t);
  return wayHome([from[0], from[1] + rise, from[2]], home, smooth(LEAVES - 0.02, ARRIVES, t));
}
export function starAt(t: number, body: Body, home: V3): Star {
  const s = sizeFor(body);
  // It beats with the breath and the squeeze, and once it is as big as the one it takes along.
  const lit = flow([[closes, 0], [T.soft + 0.04, 0.72], [T.breath, 0.6], [T.squeeze, 0.86], [bursts - 0.02, 0.8], [bursts + 0.07, 1.8], [LEAVES, 1.1], [T.given, 1], [ARRIVES - 0.07, 0.8], [ARRIVES + 0.04, 0.6], [END - 0.1, 0.5], [END, 0]], t);
  // In his palm it is no more than a light that he could close his hand around.
  return { at: starWay(t, body, home), size: lerp(0.32 * s, 0.3, smooth(LEAVES, ARRIVES, t)) * lit * (1 + 0.26 * beatAt(t)), bright: Math.min(1.35, lit * (1 + 0.3 * beatAt(t))) };
}

/** A bright wave that runs down the arm from the fingertips as it bursts, and a faint one with every beat: where it is along the arm, and how strong. */
export function waveAt(t: number): [at: number, much: number] {
  if (t > bursts - 0.03) return [lerp(2.9, -0.2, (t - bursts + 0.03) / 0.3), t < bursts + 0.27 ? 1 : 0];
  const beat = t < 0.94 ? 0.7 : 0.99;
  return [lerp(2.9, 0.4, (t - beat + 0.04) / 0.25), t > beat - 0.04 && t < beat + 0.21 ? 0.32 : 0];
}

// ---------- The pool ----------

/** How open the pool is, 0..1. */
export const poolAt = (t: number): number => flow([[0, 0], [0.16, 0.85], [0.36, 1], [bursts, 1], [bursts + 0.16, 1.12], [T.given, 0.95], [END, 0]], t);
/** How open the small pool under his own feet is, while the light winds up around him. */
export const homeAt = (t: number): number => flow([[ARRIVES - 0.12, 0], [ARRIVES + 0.06, 1], [END, 0]], t);
/** How much gold shines in at the edges of the screen as the light reaches him. */
export const warmthAt = (t: number): number => flow([[ARRIVES - 0.1, 0], [ARRIVES + 0.06, 1], [END, 0]], t);
