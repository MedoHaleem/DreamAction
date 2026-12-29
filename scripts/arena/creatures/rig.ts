import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { cross, norm, PaintMesh, type Look, type Vec3 } from "../../../src/ui/campaign/town/mesh";

/**
 * What every nightmare is made of: bones, painted parts that hang on them, and acts, which are movements worked out
 * from the time alone. Metres and radians. A creature looks along +z, its own left is +x, and 0, 0, 0 is the ground
 * beneath it. No page is needed here, so the movements can be tested.
 */

export interface Bone {
  name: string;
  /** The bone that carries this one; a parent stands before its children in the list. */
  parent?: string;
  /** The joint it turns about, in the creature's own metres as it is modelled. */
  at: Vec3;
}

/** What a part does with light. A weak spot and a threat are as bright as the act makes them; `glow` on the look shines always. */
export type Lit = "plain" | "weak" | "threat" | "sculpt" | Fine;
/**
 * `sculpt` and these are only for a creature with a `rim`. `sculpt` is a curved surface whose corners carry normals and colours of their
 * own: skin and hair, with finer strokes and a soft shine. `thread` is twisted from two reds and thinner near the floor; `cord` shines like a threat and
 * gets thin where it passes close to the eye; `crack` is not there until `Glow.cracks` has passed the `glow` of its look.
 */
export type Fine = "thread" | "cord" | "crack";

export interface Part {
  bone: string;
  lit?: Lit;
  mesh: PaintMesh;
  /** How far the corners of a thread or cord are from its middle, in metres. */
  thick?: number;
  /** For cloth and cords: a second bone, and how much of a point follows it, 0..1. */
  bend?: (p: Vec3) => { bone: string; share: number };
}

export interface Act {
  /** How long it takes, or how long one round of it takes. */
  seconds: number;
  loops: boolean;
}

/** The act it comes from: how long that had lasted, and, where it had itself only begun, what it was leading over from. */
export interface Before {
  act: string;
  t: number;
  since?: number;
  before?: Before;
}

/** What a creature may know when it moves. Everything else about the fight stays outside. */
export interface Moment {
  act: string;
  /** Seconds since the act began. */
  t: number;
  /** The act before, and how long it had lasted: the first `BLEND` seconds lead over from it. */
  before?: Before;
  /** Seconds since it was first seen in this act, where the act does not begin at 0; the same as `t` when left out. */
  since?: number;
  /** Seconds on the clock, for breathing and flicker; and a number of its own, so that no two move alike. */
  time: number;
  seed: number;
  /** Metres it has come so far, for feet that must not slide; its speed over the ground, along +z and +x of its own. */
  way: number;
  /** Metres it has gone in whatever direction, back and aside as well; the same as `way` when left out. */
  trod?: number;
  speed: { ahead: number; left: number };
  /** How fast it turns, radians a second, above 0 to its left; and how hard it is speeding up, m/s², along +z and +x of its own. Both are eased. Left out in the workshop. */
  turning?: number;
  surge?: { ahead: number; left: number };
  /** How far its hand can fly, for the Marionette. */
  reach?: number;
  /** Which part of the fight with the Marionette it is, 0 to 2: it breaks down further with each. */
  phase?: number;
  /** Pieces that have broken off it: the bones called `piece-<name>`, or `piece-<name>-…`, are not drawn any more. */
  broken?: readonly string[];
  /**
   * What only its own kind knows of it: where its feet stand, how it is bent. The kind says it itself, of one in a fight (`tellsOf`
   * in the levels), and only its own body reads it. Left out, as in the workshop, it moves as it does alone.
   */
  own?: unknown;
  /** Multiplier for weapon fire bloom, 1 when left out. */
  flash?: number;
}

/** How an act looks apart from its bones. */
export interface Glow {
  /** How bright the weak spot is: 0 dark, 1 usual, 2 wide open. */
  weak: number;
  /** How bright the threat is, the same way. */
  threat: number;
  /** 0 whole, 1 gone: it burns away from `from` to `to`, heights in its own metres, in gold strokes. */
  gone: number;
  /** How far its cracks have opened, for parts lit as `crack`. */
  cracks?: number;
}

/** A body that was modelled elsewhere: corners that hang on two bones each, and a picture for its colours. */
export interface Skin {
  /** Fetches both; nothing below may be asked for before that. */
  load(): Promise<void>;
  /** Fifteen numbers a corner: place, normal, the way its outline grows, place on the picture, two bones, the share of the second, 1 where it is the weak spot. */
  corners(): Float32Array;
  picture(): HTMLImageElement;
  /** How bright the picture is laid on. */
  gain: number;
}

export interface Creature {
  name: string;
  /** From the ground to its highest point as modelled, and the radius of its shadow. */
  height: number;
  shadow: number;
  bones: readonly Bone[];
  parts(): Part[];
  /** Drawn in place of its parts, which then only measure it. */
  skin?: Skin;
  /** Fetches what its parts are made from, for a body that is too large to come along with all the others. */
  load?(): Promise<void>;
  acts: Readonly<Record<string, Act>>;
  /** Puts every bone where it is at this moment of `act`. What it does not touch stays as modelled. */
  pose(rig: Rig, act: string, t: number, moment: Moment): void;
  glow(act: string, t: number, moment: Moment): Glow;
  /** Seconds in which an act leads over from the one before it, `BLEND` when left out. A blow that lands soon after its act begins needs a short one. */
  blend?(act: string, before: string): number;
  /** Which way it burns away, as heights: the first goes first. Upwards when left out. */
  burns?: readonly [from: number, to: number];
  /** How bright its edge is against what is behind it, as if the moon stood there. Left out, it is drawn like all the others. */
  rim?: number;
}

/** Before anybody asks for its parts or draws it. */
export const fetched = async ({ skin, load }: Creature): Promise<void> => void (await Promise.all([skin?.load(), load?.()]));

export const BLEND = 0.12;

/** One name for all corners that lie together, `per` steps to the metre: a number, which is found much faster than text, for all but the far off. */
export function cornerKey(x: number, y: number, z: number, per: number): number | string {
  const [i, j, k] = [Math.round(x * per), Math.round(y * per), Math.round(z * per)];
  const far = 65536;
  return Math.abs(i) < far && Math.abs(j) < far && Math.abs(k) < far ? ((i + far) * 131072 + j + far) * 131072 + k + far : `${i},${j},${k}`;
}

/** The bones of one creature at one moment. Turns are relative to the parent and to the modelled pose. */
export class Rig {
  readonly turns: Quaternion[];
  readonly moves: Vector3[];
  readonly sizes: Vector3[];
  private readonly index = new Map<string, number>();
  private readonly parents: number[];
  private readonly offsets: Vector3[];

  constructor(readonly bones: readonly Bone[]) {
    bones.forEach(({ name }, i) => this.index.set(name, i));
    this.parents = bones.map(({ parent, name }, i) => {
      if (parent === undefined) return -1;
      const at = this.index.get(parent);
      if (at === undefined || at >= i) throw new Error(`${name} comes before its parent ${parent}`);
      return at;
    });
    this.offsets = bones.map(({ at }, i) => {
      const from = this.parents[i]! < 0 ? ([0, 0, 0] as const) : bones[this.parents[i]!]!.at;
      return new Vector3(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    });
    this.turns = bones.map(() => new Quaternion());
    this.moves = bones.map(() => new Vector3());
    this.sizes = bones.map(() => new Vector3(1, 1, 1));
  }

  at(bone: string): number {
    const i = this.index.get(bone);
    if (i === undefined) throw new Error(`No bone ${bone}`);
    return i;
  }

  reset(): void {
    for (const turn of this.turns) turn.identity();
    for (const move of this.moves) move.set(0, 0, 0);
    for (const size of this.sizes) size.set(1, 1, 1);
  }

  /** Turns a bone, x first, then y, then z: +x nods forward, +y turns to its left, +z tips its left side up. */
  turn(bone: string, x: number, y = 0, z = 0): this {
    this.turns[this.at(bone)]!.setFromEuler(new Euler(x, y, z, "ZYX"));
    return this;
  }

  /** Moves a bone away from its joint, in its parent's own directions. */
  move(bone: string, x: number, y: number, z: number): this {
    this.moves[this.at(bone)]!.set(x, y, z);
    return this;
  }

  size(bone: string, x: number, y = x, z = x): this {
    this.sizes[this.at(bone)]!.set(x, y, z);
    return this;
  }

  /** Where a bone is now, in the creature's own metres. */
  world(bone: string | number, out = new Matrix4()): Matrix4 {
    const i = typeof bone === "string" ? this.at(bone) : bone;
    if (i < 0) return out.identity();
    const own = new Matrix4().compose(this.offsets[i]!.clone().add(this.moves[i]!), this.turns[i]!, this.sizes[i]!);
    return this.world(this.parents[i]!, out).multiply(own);
  }

  /** Where a point of a bone is now; `p` is where it was modelled. */
  point(bone: string, p: Vec3): Vec3 {
    const { at } = this.bones[this.at(bone)]!;
    const v = new Vector3(p[0] - at[0], p[1] - at[1], p[2] - at[2]).applyMatrix4(this.world(bone));
    return [v.x, v.y, v.z];
  }

  /**
   * Bends a limb of two bones so that its end, modelled at `end`, comes to `target`; the joint between them points
   * towards `pole`. All three are in the creature's own metres. Call it once whatever carries the limb is in place;
   * the bones between must not be sized. A target out of reach is reached for, with the limb nearly straight.
   */
  reach(upper: string, lower: string, end: Vec3, target: Vec3, pole: Vec3): void {
    const [u, l] = [this.at(upper), this.at(lower)];
    if (this.parents[l] !== u) throw new Error(`${lower} does not hang on ${upper}`);
    this.turns[u]!.identity();
    this.turns[l]!.identity();
    const root = this.world(this.parents[u]!);
    const back = root.clone().invert();
    const goal = new Vector3(...target).applyMatrix4(back);
    const towards = new Vector3(...pole).applyMatrix4(back);
    const hip = this.offsets[u]!.clone().add(this.moves[u]!);
    const first = this.offsets[l]!.clone().add(this.moves[l]!);
    const a = this.bones[l]!.at;
    const second = new Vector3(end[0] - a[0], end[1] - a[1], end[2] - a[2]);
    const [p, q] = [first.length(), second.length()];
    const way = goal.clone().sub(hip);
    const far = Math.min(Math.max(way.length(), Math.abs(p - q) + 1e-3), (p + q) * 0.999);
    way.normalize();
    const side = towards.sub(hip);
    side.addScaledVector(way, -side.dot(way));
    if (side.lengthSq() < 1e-9) side.set(0, 0, 1).addScaledVector(way, -way.z);
    side.normalize();
    const along = (p * p - q * q + far * far) / (2 * far);
    const out = Math.sqrt(Math.max(0, p * p - along * along));
    const knee = way.clone().multiplyScalar(along).addScaledVector(side, out);
    // A frame of the bending plane before and after, so that the limb does not twist about its own length.
    const frame = (d: Vector3, s: Vector3): Quaternion => {
      const x = d.clone().normalize();
      const z = x.clone().cross(s).normalize();
      return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
    };
    const restSide = first.clone().normalize().multiplyScalar(-second.dot(first.clone().normalize())).add(second).negate();
    if (restSide.lengthSq() < 1e-8) restSide.copy(side);
    const upperTurn = frame(knee, side).multiply(frame(first, restSide).invert());
    const rest = way.multiplyScalar(far).sub(knee);
    const lowerTurn = frame(rest, side).multiply(frame(second, restSide).invert());
    this.turns[u]!.copy(upperTurn);
    this.turns[l]!.copy(upperTurn.clone().invert().multiply(lowerTurn));
  }

  /** Every bone's way from the modelled pose to now, twelve numbers each: the first three rows of its matrix. */
  write(out: Float32Array, from: number, place: Matrix4): void {
    const worlds: Matrix4[] = [];
    this.bones.forEach(({ at }, i) => {
      const own = new Matrix4().compose(this.offsets[i]!.clone().add(this.moves[i]!), this.turns[i]!, this.sizes[i]!);
      const world = this.parents[i]! < 0 ? place.clone().multiply(own) : worlds[this.parents[i]!]!.clone().multiply(own);
      worlds.push(world);
      const e = world.clone().multiply(new Matrix4().makeTranslation(-at[0], -at[1], -at[2])).elements;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) out[from + i * 12 + row * 4 + col] = e[col * 4 + row]!;
    });
  }
}

/** Poses a creature, leading over from the act before. */
export function strike(creature: Creature, rig: Rig, moment: Moment): void {
  pose(creature, rig, moment);
  for (const name of moment.broken ?? []) {
    for (const { name: bone } of rig.bones) if (bone === `piece-${name}` || bone.startsWith(`piece-${name}-`)) rig.size(bone, 1e-3);
  }
}
function pose(creature: Creature, rig: Rig, moment: Moment): void {
  const { act, t, before, since = t } = moment;
  const over = (before && creature.blend?.(act, before.act)) ?? BLEND;
  rig.reset();
  if (!before || since >= over) {
    creature.pose(rig, act, t, moment);
    return;
  }
  // One that is interrupted while it leads over goes on from where it is, not from where it was going.
  if (creature.blend && before.before) {
    const { before: _, ...rest } = moment;
    pose(creature, rig, { ...rest, act: before.act, t: before.t + since, since: (before.since ?? before.t) + since, before: before.before });
  } else creature.pose(rig, before.act, before.t + since, moment);
  const old = { turns: rig.turns.map((q) => q.clone()), moves: rig.moves.map((v) => v.clone()), sizes: rig.sizes.map((v) => v.clone()) };
  rig.reset();
  creature.pose(rig, act, t, moment);
  const x = since / over;
  const k = creature.blend ? x * x * x * (x * (x * 6 - 15) + 10) : smooth(0, BLEND, since);
  rig.turns.forEach((q, i) => q.copy(old.turns[i]!.clone().slerp(q, k)));
  rig.moves.forEach((v, i) => v.copy(old.moves[i]!.clone().lerp(v, k)));
  rig.sizes.forEach((v, i) => v.copy(old.sizes[i]!.clone().lerp(v, k)));
}

/** The corners of a creature in a given pose, for measuring and for tests: x, y, z after x, y, z, three to a triangle. */
export function cornersOf(creature: Creature, rig: Rig, parts = creature.parts()): { part: Part; points: Vec3[] }[] {
  const bones = new Float32Array(creature.bones.length * 12);
  rig.write(bones, 0, new Matrix4());
  const by = (bone: string, p: Vec3): Vec3 => {
    const m = rig.at(bone) * 12;
    const row = (r: number): number => bones[m + r * 4]! * p[0] + bones[m + r * 4 + 1]! * p[1] + bones[m + r * 4 + 2]! * p[2] + bones[m + r * 4 + 3]!;
    return [row(0), row(1), row(2)];
  };
  return parts.map((part) => {
    const points: Vec3[] = [];
    const { data } = part.mesh;
    for (let i = 0; i < data.length; i += 14) {
      const p: Vec3 = [data[i]!, data[i + 1]!, data[i + 2]!];
      const a = by(part.bone, p);
      const bend = part.bend?.(p);
      const b = bend ? by(bend.bone, p) : a;
      const k = bend?.share ?? 0;
      points.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
    }
    return { part, points };
  });
}

// ---------- Movement ----------

export const smooth = (from: number, to: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** A value led through keys of [second, value], with no speed at each key. */
export function through(keys: readonly (readonly [number, number])[], t: number): number {
  const next = keys.findIndex(([at]) => at > t);
  if (next === 0) return keys[0]![1];
  if (next < 0) return keys[keys.length - 1]![1];
  const [[t0, a], [t1, b]] = [keys[next - 1]!, keys[next]!];
  return lerp(a, b, smooth(t0, t1, t));
}

// ---------- Shape ----------

/**
 * A skin over rings of points, each ring with the same number of them, counter-clockwise as seen from the last ring
 * looking back at the first. Every facet is flat, as on the model sheets. `ends` closes the first and last ring.
 */
export function loft(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], look: Look | ((ring: number, side: number) => Look), ends: "both" | "first" | "last" | "none" = "both"): void {
  const lookAt = typeof look === "function" ? look : () => look;
  for (let r = 0; r < rings.length - 1; r++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      facet(mesh, a[i]!, a[j]!, b[j]!, lookAt(r, i));
      facet(mesh, a[i]!, b[j]!, b[i]!, lookAt(r, i));
    }
  }
  const cap = (ring: readonly Vec3[], r: number, flip: boolean): void => {
    const n = ring.length;
    const middle: Vec3 = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / n) as unknown as Vec3;
    for (let i = 0; i < n; i++) {
      const [p, q] = [ring[i]!, ring[(i + 1) % n]!];
      if (flip) facet(mesh, q, p, middle, lookAt(r, i));
      else facet(mesh, p, q, middle, lookAt(r, i));
    }
  };
  if (ends === "both" || ends === "first") cap(rings[0]!, 0, true);
  if (ends === "both" || ends === "last") cap(rings[rings.length - 1]!, rings.length - 1, false);
}

/** One flat triangle, counter-clockwise from outside; one without any area is left out. */
export function facet(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, look: Look): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (Math.hypot(...n) < 1e-10) return;
  const flat = norm(n);
  mesh.tri(a, b, c, flat, flat, flat, look);
}

/** A flat ring of `sides` points around a centre, across the upright axis: +z first, then towards +x. For `loft`, lowest ring first. */
export function ring(centre: Vec3, wide: number, deep: number, sides: number, turn = 0): Vec3[] {
  return Array.from({ length: sides }, (_, i): Vec3 => {
    const a = turn + (i / sides) * Math.PI * 2;
    return [centre[0] + Math.sin(a) * wide, centre[1], centre[2] + Math.cos(a) * deep];
  });
}
