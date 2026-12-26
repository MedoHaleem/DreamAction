import { Vector3 } from "three";
import type { V3 } from "../../../src/arena/banisher";
import { lerp, smooth } from "../creatures/rig";
import { ARM, BONES, FINGERS, JOINTS, THUMB, thumbAt, TURNS } from "./embrace-pose";

/** The left arm of Embrace, as `embrace-pose.ts` moves it: tubes over rings with the muscles, knuckles and pads pushed out of them. */

export interface ArmShape {
  position: number[];
  normal: number[];
  /** Along the limb and once around it, how many strokes lie side by side there, and a number of its own for each limb. */
  brush: number[];
  /** Two bones, how much of the corner follows the second, and how much lighter or darker than its light it is painted. */
  joint: number[];
  index: number[];
}
interface Ring {
  /** How far along the tube, for `form`. */
  u: number;
  at: V3;
  /** Half its size across and from the palm to the back. */
  wide: number;
  deep: number;
  bones: [string, string, number];
}
/** What is pushed out of a tube at a place, in arm units, and its shade. `c` is 1 at the little finger's side and -1 at the thumb's, `s` 1 on the palm and -1 on the back. */
type Form = (u: number, c: number, s: number, p: Vector3) => { out: number; shade: number };

const boneAt = (name: string): number => BONES.findIndex((bone) => bone.name === name);
/** A table of [along, across, deep], led through smoothly. */
type Profile = readonly (readonly [number, number, number])[];
const sizeAt = (table: Profile, x: number): [number, number] => {
  const next = table.findIndex(([at]) => at > x);
  const i = Math.max(1, next < 0 ? table.length - 1 : next);
  const [a, b] = [table[i - 1]!, table[i]!];
  const k = smooth(a[0], b[0], x);
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
};
/** A bump of height 1 at 0. */
const bump = (x: number, wide: number): number => Math.exp(-(x * x) / (wide * wide));

function tube(shape: ArmShape, rings: readonly Ring[], way: Vector3, sides: number, columns: number, seed: number, from: number, form: Form, sheer = 9): void {
  const first = shape.position.length / 3;
  const across = new Vector3(1, 0, 0).addScaledVector(way, -way.x).normalize();
  const deep = across.clone().cross(way).normalize();
  const points: Vector3[] = [];
  const normals: Vector3[] = [];
  for (const ring of rings) for (let i = 0; i <= sides; i++) {
    const a = ((i % sides) / sides) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const p = new Vector3(...ring.at).addScaledVector(across, c * ring.wide).addScaledVector(deep, s * ring.deep);
    const { out, shade } = form(ring.u, c, s, p);
    p.addScaledVector(new Vector3().addScaledVector(across, c * ring.deep).addScaledVector(deep, s * ring.wide).normalize(), out);
    points.push(p);
    normals.push(new Vector3());
    shape.position.push(p.x, p.y, p.z);
    shape.brush.push(from + new Vector3(...ring.at).sub(new Vector3(...rings[0]!.at)).dot(way), i / sides, columns, seed);
    shape.joint.push(boneAt(ring.bones[0]), boneAt(ring.bones[1]), ring.bones[2], shade);
  }
  const face = (a: number, b: number, c: number): void => {
    const n = points[b]!.clone().sub(points[a]!).cross(points[c]!.clone().sub(points[a]!));
    for (const i of [a, b, c]) normals[i]!.add(n);
    shape.index.push(first + a, first + b, first + c);
  };
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < sides; i++) {
    const [a, b] = [r * (sides + 1) + i, (r + 1) * (sides + 1) + i];
    // `across`, `way` and `deep` make a left hand, so this is counter-clockwise from outside.
    face(a, b, a + 1);
    face(a + 1, b, b + 1);
  }
  for (let r = 0; r < rings.length; r++) {
    // The seam is one line, drawn twice.
    const [a, b] = [normals[r * (sides + 1)]!, normals[r * (sides + 1) + sides]!];
    a.add(b);
    b.copy(a);
  }
  normals.forEach((n, i) => {
    // The end of the palm lies under the fingers' roots: it takes light like the skin beside it, not like an edge.
    n.normalize();
    n.addScaledVector(way, -n.dot(way) * smooth(sheer, sheer + 0.05, rings[Math.floor(i / (sides + 1))]!.u));
    if (n.lengthSq() < 1e-16) n.copy(way);
    n.normalize();
    shape.normal.push(n.x, n.y, n.z);
  });
}

/** The upper arm, a bony elbow, a forearm that swells below it and tapers, and the wrist. */
const LIMB: Profile = [[0, 0.2, 0.2], [0.35, 0.205, 0.215], [0.75, 0.16, 0.17], [0.97, 0.148, 0.152], [1.2, 0.172, 0.158], [1.42, 0.152, 0.138], [1.7, 0.108, 0.092], [1.88, 0.096, 0.072], [1.95, 0.099, 0.07]];
const PALM: Profile = [[0, 0.099, 0.07], [0.08, 0.118, 0.07], [0.22, 0.158, 0.062], [0.34, 0.176, 0.05], [0.385, 0.158, 0.036], [0.412, 0.1, 0.02], [0.42, 0.004, 0.004]];
/** Shares of a finger's length, and of its thickness. */
const FINGER: Profile = [[-0.34, 0.62, 0.7], [-0.12, 0.96, 1.06], [0, 1.08, 1.12], [0.22, 0.9, 0.9], [0.44, 1.03, 0.94], [0.6, 0.84, 0.82], [0.74, 0.94, 0.84], [0.88, 0.84, 0.72], [0.94, 0.7, 0.6], [0.972, 0.52, 0.45], [0.99, 0.32, 0.28], [1, 0.04, 0.04]];

const arm: Form = (y, c, s, p) => {
  const back = Math.max(0, -s);
  const inside = Math.max(0, s);
  const thumb = Math.max(0, -c);
  if (y <= ARM.wrist) {
    const knob = Math.max(0, c * 0.7 - s * 0.7) ** 4 * bump(y - 1.86, 0.05);
    // Two cords stand out inside the wrist.
    const cords = inside * (bump(c - 0.22, 0.16) + bump(c + 0.2, 0.16)) * smooth(1.6, 1.85, y);
    return {
      out: 0.03 * inside * bump(y - 0.5, 0.25) + 0.045 * back ** 3 * bump(y - ARM.elbow, 0.09) + 0.04 * thumb ** 1.5 * bump(y - 1.2, 0.17) + 0.03 * inside * bump(y - 1.32, 0.2) + 0.024 * knob + 0.007 * cords,
      shade: 0.1 * cords + 0.12 * knob - 0.1 * bump(y - 1.93, 0.02) * inside,
    };
  }
  const h = y - ARM.wrist;
  let [out, shade] = [0, 0];
  if (s >= 0) {
    // The ball of the thumb, the heel of the hand, the hollow between them and the cushions under the fingers.
    const ball = bump(p.x + 0.088, 0.055) * bump(h - 0.14, 0.09);
    const heel = bump(p.x - 0.1, 0.045) * bump(h - 0.13, 0.11);
    const hollow = bump(p.x - 0.005, 0.07) * bump(h - 0.22, 0.09);
    out = (0.05 * ball + 0.03 * heel - 0.034 * hollow + 0.016 * bump(h - 0.35, 0.035)) * smooth(0, 0.25, s);
    // Its lines: one around the ball of the thumb, two across.
    const line = bump(Math.hypot(p.x + 0.1, h - 0.1) - 0.13, 0.012) * smooth(0.02, 0.1, h) + bump(h - 0.27 - p.x * 0.25, 0.01) + bump(h - 0.32 + p.x * 0.12, 0.01);
    shade = 0.12 * ball + 0.08 * heel - 0.3 * hollow - 0.2 * Math.min(1, line);
  } else for (const { x, y: top } of FINGERS) {
    // Knuckles, and the sinews that run to them.
    const near = bump(p.x - x, 0.03) * bump(h - top + 0.01, 0.036);
    const sinew = bump(p.x - lerp(x * 0.35, x, Math.min(1, h / top)), 0.017) * smooth(0.02, 0.1, h) * (1 - smooth(top - 0.06, top, h));
    const dip = bump(h - top - 0.012, 0.06) * bump(p.x - x - 0.043, 0.015);
    out += (0.024 * near + 0.009 * sinew - 0.012 * dip) * smooth(0, 0.35, -s);
    shade += 0.05 * near + 0.13 * sinew - 0.3 * dip;
  }
  // Its skin runs out onto every finger, and hangs back in a shallow web between two of them.
  const root = Math.max(...FINGERS.map(({ x, y: top, thick }) => (top + 0.075 - 0.42) * bump(p.x - x, thick * 0.85)));
  const web = FINGERS.reduce((sum, { x, y: top }) => sum + (top + 0.012 - 0.42) * bump(p.x - x, 0.06), 0) / FINGERS.reduce((sum, { x }) => sum + bump(p.x - x, 0.06), 1e-6);
  const on = Math.max(...FINGERS.map(({ x, thick }) => bump(p.x - x, thick * 0.8)));
  p.y += lerp(Math.min(0, web), root, on) * smooth(0.27, 0.42, h);
  return { out, shade: shade - 0.34 * smooth(0.34, 0.4, h) * (1 - on) };
};
const finger = (thick: number, thumb: boolean): Form => (u, c, s) => {
  const back = Math.max(0, -s);
  const inside = Math.max(0, s);
  const joint = Math.max(...JOINTS.slice(1).map((at) => bump(u - at, 0.045)));
  const crease = Math.max(...JOINTS.map((at) => bump(u - at, 0.016)));
  const pads = Math.max(bump(u - 0.22, 0.12), bump(u - 0.59, 0.08), bump(u - 0.88, 0.07));
  const nail = s < -0.35 && u > 0.84 && u < 0.965 ? 1 : 0;
  // Between two fingers it is dark, most of all at their roots.
  const gap = thumb ? 0 : Math.abs(c) ** 2 * (0.42 - 0.24 * smooth(0.1, 0.9, u)) * smooth(-0.2, 0.05, u);
  return { out: thick * (0.17 * back * joint + 0.13 * inside * pads - 0.1 * inside * crease - 0.1 * nail), shade: 0.06 * back * joint - 0.26 * inside * crease - gap - 0.16 * bump(u - 0.83, 0.014) * back };
};

function digit(shape: ArmShape, name: string, root: V3, way: Vector3, long: number, thick: number, seed: number): void {
  const steps = [-0.34, -0.2, -0.08, 0, 0.07, 0.15, 0.24, 0.33, 0.39, 0.425, 0.455, 0.49, 0.55, 0.62, 0.69, 0.725, 0.755, 0.8, 0.838, 0.85, 0.9, 0.94, 0.965, 0.982, 0.993, 1];
  const rings = steps.map((u): Ring => {
    const [w, d] = sizeAt(FINGER, u);
    const near = JOINTS.findIndex((at) => Math.abs(at - u) <= 0.0801);
    const bone = JOINTS.reduce((last: number, at, i) => (u >= at ? i : last), 0);
    const bones: Ring["bones"] = u < -0.0801 ? ["hand", "hand", 0] : near < 0 ? [name + bone, name + bone, 0] : [near ? name + (near - 1) : "hand", name + near, smooth(JOINTS[near]! - 0.08, JOINTS[near]! + 0.08, u)];
    return { u, at: [root[0] + way.x * u * long, root[1] + way.y * u * long, root[2] + way.z * u * long], wide: w * thick, deep: d * thick, bones };
  });
  tube(shape, rings, way, 12, 9, seed, 2.3, finger(thick, name === "thumb"));
}

/** Which two bones carry a place on the limb. */
const LINKS: readonly (readonly [until: number, from: string, to: string, starts: number])[] = [
  [ARM.elbow, "upper", "bend", 0.83], [1.17, "bend", "fore", ARM.elbow],
  ...TURNS.map(([name, y], i) => [y, i ? TURNS[i - 1]![0] : "fore", name, i ? TURNS[i - 1]![1] : 1.17] as const),
];

export function armShape(): ArmShape {
  const shape: ArmShape = { position: [], normal: [], brush: [], joint: [], index: [] };
  const up = new Vector3(0, 1, 0);
  const limb = Array.from({ length: 38 }, (_, i): Ring => {
    // Little of the upper arm is ever seen.
    const y = i < 6 ? i * 0.12 : 0.6 + ((i - 5) / 32) * (ARM.wrist - 0.6);
    const [wide, deep] = sizeAt(LIMB, y);
    const [until, a, b, starts] = LINKS.find(([end]) => y <= end + 1e-6)!;
    return { u: y, at: [0, y, 0], wide, deep, bones: [a, b, Math.max(0, (y - starts) / (until - starts))] };
  });
  const palm = [0.025, 0.05, 0.075, 0.1, 0.13, 0.16, 0.19, 0.22, 0.25, 0.27, 0.29, 0.31, 0.33, 0.345, 0.358, 0.37, 0.382, 0.394, 0.404, 0.412, 0.42].map((y): Ring => {
    const [wide, deep] = sizeAt(PALM, y);
    return { u: ARM.wrist + y, at: [0, ARM.wrist + y, 0], wide, deep, bones: ["cuff", "hand", smooth(0, 0.14, y)] };
  });
  tube(shape, [...limb, ...palm], up, 30, 19, 1, 0, arm, ARM.wrist + 0.3);
  FINGERS.forEach(({ x, y, long, thick }, i) => digit(shape, `f${i}`, [x, ARM.wrist + y, 0], up, long, thick, 3 + i));
  digit(shape, "thumb", thumbAt, new Vector3(...THUMB.way).normalize(), THUMB.long, THUMB.thick, 8);
  return shape;
}
