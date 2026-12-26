import { hex, type PaintMesh, scale, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { mix, type Place, place, T, TURN } from "./terror-kit";
import { BONE, china, flesh, glass, hill, limbOf, lump, shadeOf } from "./warder-bones";

/** Arms, hands, legs and feet of the Night-Nurse, and the thermometer in her right hand. Skin so thin that every bone shows through it. */

const way = (at: Place, p: Vec3): Vec3 => { const [a, b] = [at(0, 0, 0), at(...p)]; return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
/** The angle between two directions round a limb. */
const apart = (a: number, b: number): number => Math.abs(((a - b + Math.PI * 5) % TURN) - Math.PI);

// ---------- Arms ----------

export function arm(upper: PaintMesh, fore: PaintMesh, s: number): void {
  const { arm: a, elbow: e, wrist: w } = limbOf(s);
  flesh(upper, {
    points: [a, mix(a, e, 0.45), mix(a, e, 0.8), mix(a, e, 0.97)], radii: [[0.045, 0.045], [0.034, 0.038], [0.034, 0.036], [0.042, 0.038]], sides: 7, closed: false,
    lies: (_, r) => 1 + 0.13 * Math.cos(2 * r), tint: (k, _, h) => shadeOf(BONE, 0.28 + (h - 1) * 2 + 0.25 * k),
  });
  // Two bones lie side by side in it and cross on their way to the wrist; behind the elbow stands its hook.
  flesh(fore, {
    points: [mix(e, w, -0.045), mix(e, w, 0.02), mix(e, w, 0.1), mix(e, w, 0.22), mix(e, w, 0.45), mix(e, w, 0.7), mix(e, w, 0.88), mix(e, w, 0.95), mix(e, w, 1.02)],
    radii: [[0.028, 0.03], [0.045, 0.046], [0.047, 0.043], [0.05, 0.046], [0.043, 0.041], [0.034, 0.033], [0.03, 0.028], [0.036, 0.031], [0.026, 0.024]], sides: 10,
    lies: (k, r) => 1 + 0.23 * Math.cos(2 * (r - s * (0.5 - 1.3 * k))) * smooth(0, 0.3, k) * smooth(1.1, 0.9, k) + 0.34 * hill(apart(r, Math.PI), 0, 0.75) * hill(k, 0.13, 0.13) + 0.2 * hill(apart(r, Math.PI + s * 1.2), 0, 0.6) * hill(k, 0.88, 0.09),
    tint: (k, r, h) => shadeOf(BONE, 0.42 + (h - 1) * 3.8 + 0.18 * Math.cos(r + s * 0.4) - 0.3 * hill(k, 0, 0.16) + 0.1 * Math.sin(k * 23 + r)),
  });
}

/** Where her hand is, its fingers along -y and its palm towards +z: the left one hangs with its back to the front, the right one is closed about the glass. */
const handAt = (s: number): Place => place(limbOf(s).wrist, [s > 0 ? 0.1 : 0.04, s > 0 ? -2.0 : 1.45, s * 0.03]);
export function hand(mesh: PaintMesh, s: number): void {
  const at = handAt(s);
  const holds = s < 0;
  const front = way(at, [0, 0, 1]);
  // Four bones fan out over its back.
  flesh(mesh, {
    points: [at(0, 0.022, 0), at(0, -0.008, 0), at(0, -0.05, 0.002), at(0, -0.11, 0), at(0, -0.158, 0.004), at(0, -0.185, 0.01)], radii: [[0.025, 0.022], [0.032, 0.03], [0.036, 0.025], [0.048, 0.023], [0.056, 0.022], [0.05, 0.013]], front, sides: 10,
    lies: (k, r) => 1 + 0.2 * Math.cos(r * 5 + Math.PI) * smooth(0.2, 0.6, k) * hill(apart(r, Math.PI), 0, 1.1) - 0.3 * hill(apart(r, 0), 0, 0.7) * hill(k, 0.6, 0.35),
    tint: (k, r, h) => shadeOf(BONE, 0.46 + (h - 1) * 2.4 - 0.22 * Math.cos(r) + 0.18 * hill(k, 0.85, 0.15)),
  });
  /** A finger: thick at its joints, thin between them, and a claw that begins dark where the bone ends. */
  const digit = (from: Vec3, lean: number, long: number, bends: readonly [number, number, number], r: number, claw: number): void => {
    const line: Vec3[] = [from];
    let [x, y, z] = from;
    let bend = 0;
    [0.4, 0.29, 0.31].forEach((share, i) => {
      for (const half of i === 0 ? [0.5, 0.5] : i === 1 ? [1] : [0.36, 0.64]) {
        bend += bends[i]! * (i === 1 ? 1 : 0.5);
        const l = long * share * half;
        [x, y, z] = [x + Math.sin(lean) * l * Math.cos(bend), y - Math.cos(lean) * l * Math.cos(bend), z + Math.sin(bend) * l];
        line.push([x, y, z]);
      }
    });
    const fat = [1.3, 0.8, 1.18, 1.0, claw, 0.06];
    flesh(mesh, {
      points: line.map((p) => at(...p)), radii: fat.map((f) => [r * f, r * f * 1.05] as const), front, sides: holds ? 4 : 5,
      tint: (k, a) => (k > 0.95 ? shadeOf(BONE, 0) : k > 0.75 ? shadeOf(BONE, 0.12) : shadeOf(BONE, [0.8, 0.42, 0.85, 0.66][Math.round(k * 5)]! - 0.24 * Math.cos(a))),
    });
  };
  for (let i = 0; i < 4; i++) {
    const x = s * (1.5 - i) * 0.0285;
    digit([x, -0.172 + 0.008 * Math.abs(i - 1.2), 0.004], s * (1.5 - i) * (holds ? 0.05 : 0.15), [0.285, 0.315, 0.3, 0.245][i]! * (holds ? 0.76 : 1), holds ? [1.0, 1.4, 1.0] : [0.06 + 0.05 * i, 0.36 + 0.1 * i, 0.55], 0.0145, 0.72);
  }
  digit([s * 0.036, -0.05, 0.008], s * (holds ? 0.4 : 0.62), holds ? 0.18 : 0.225, holds ? [0.75, 0.55, 0.5] : [0.4, 0.15, 0.5], 0.0175, 0.68);
}

// ---------- The thermometer ----------

const hold = handAt(-1)(0, -0.183, 0.052);
const to: Vec3 = [-0.012, -0.33, 0.944];
/** How far before her fist the middle of its bulb is, and where: from there the ember comes and goes. */
const BULB = 0.605;
export const bulbAt: Vec3 = [hold[0] + to[0] * BULB, hold[1] + to[1] * BULB, hold[2] + to[2] * BULB];
/** How large the ember is while it hides. */
export const HIDDEN = 0.12;
/** Dried quicksilver: what stands in the glass as long as she means no harm. */
const DULL = hex("#6b3a2a");
/**
 * As long as her forearm and hand, and it ends where the rules say that it cuts. It lies aslant in her fist, as a stick does. Bulb and
 * column are there twice: dull in the glass, and in ember on a bone of its own. That lies small inside the bulb until a threat makes it large.
 */
export function thermometer(rod: PaintMesh, mercury: PaintMesh): void {
  const at = (far: number, side = 0, up = 0): Vec3 => [hold[0] + to[0] * far + side, hold[1] + to[1] * far + up * 0.944, hold[2] + to[2] * far + up * 0.33];
  flesh(rod, {
    points: [-0.11, -0.1, -0.065, -0.055, 0.46, 0.515, 0.545, 0.575, 0.64, 0.68].map((far) => at(far)), radii: [0.014, 0.024, 0.024, 0.0265, 0.027, 0.018, 0.018, 0.034, 0.031, 0.006].map((r) => [r, r] as const), front: [0, 1, 0], sides: 8,
    // A brass cap, a grip wound with linen, and old glass with one long light on it.
    tint: (k, a) => (k > 0.6 ? scale(DULL, 0.85 + 0.3 * Math.cos(a - 0.7)) : k < 0.3 ? shadeOf([T.ironLight.color, T.brass.color, T.gilt.color], 0.5 + 0.5 * Math.cos(a)) : a > 0.4 && a < 1.4 ? china.color : scale(glass.color, 0.42 + 0.3 * Math.cos(a - 0.8))),
  });
  // The quicksilver stands behind the glass on either side, and fills the bulb.
  for (const x of [-1, 1]) {
    rod.bar(at(0.08, x * 0.0235, 0.004), at(0.53, x * 0.0205, 0.004), 0.0062, { ...T.ember, color: DULL }, 3);
    mercury.bar(at(0.08, x * 0.0235, 0.004), at(0.53, x * 0.0215, 0.004), 0.0082, T.ember, 4);
  }
  flesh(mercury, { points: [0.53, 0.562, 0.605, 0.65, 0.69].map((far) => at(far)), radii: [0.02, 0.036, 0.04, 0.036, 0.006].map((r) => [r, r] as const), front: [0, 1, 0], sides: 8, tint: (k, a) => scale(T.ember.color, 0.8 + 0.3 * Math.cos(a - 0.7) + 0.15 * hill(k, 0.4, 0.2)) });
  for (let i = 0; i < mercury.data.length; i += STRIDE) for (let n = 0; n < 3; n++) mercury.data[i + n] = lerp(bulbAt[n]!, mercury.data[i + n]!, HIDDEN);
  for (let i = 0; i < 5; i++) for (const x of [-1, 1]) {
    const far = 0.13 + i * 0.085;
    rod.bar(at(far, x * (i % 2 ? 0.02 : 0.012), i % 2 ? 0.021 : 0.026), at(far, x * 0.0275, 0.008), 0.0026, T.black, 3);
  }
}

// ---------- Legs ----------

export function leg(thigh: PaintMesh, shin: PaintMesh, s: number): void {
  const { hip, knee: k, ankle } = limbOf(s);
  flesh(thigh, {
    closed: false, points: [hip, mix(hip, k, 0.3), mix(hip, k, 0.62), mix(hip, k, 0.88), k], radii: [[0.07, 0.072], [0.066, 0.068], [0.054, 0.055], [0.046, 0.048], [0.05, 0.048]], sides: 9,
    lies: (at, r) => 1 + 0.12 * Math.cos(3 * r + at * 1.5), tint: (at, _, h) => shadeOf(BONE, 0.42 + (h - 1) * 2 + 0.14 * at),
  });
  // Her kneecap.
  lump(shin, [k[0] - s * 0.002, k[1] + 0.006, k[2] + 0.036], [0.047, 0.056, 0.038], 0.92);
  const line = [-0.02, 0.06, 0.15, 0.28, 0.46, 0.7, 0.9, 1.0];
  flesh(shin, {
    points: line.map((at) => { const p = mix(k, ankle, at); return [p[0], p[1], p[2] - 0.018 * hill(at, 0.25, 0.2)] as Vec3; }),
    radii: [[0.044, 0.042], [0.055, 0.048], [0.046, 0.05], [0.053, 0.06], [0.043, 0.049], [0.034, 0.036], [0.031, 0.036], [0.035, 0.042]], sides: 10, closed: false,
    // The edge of the shinbone runs down in front, a hollow on either side of it, the calf behind.
    lies: (at, r) => 1 + 0.24 * hill(apart(r, s * -0.25), 0, 0.42) - 0.18 * hill(apart(r, s * 0.85), 0, 0.5) * smooth(0, 0.2, at) + 0.08 * hill(apart(r, s * 1.75), 0, 0.4) + 0.06 * Math.cos(2 * r) * hill(at, 0.3, 0.2),
    tint: (at, r, h) => shadeOf(BONE, 0.4 + (h - 1) * 4 + 0.16 * Math.cos(r) + 0.1 * at + 0.07 * Math.sin(at * 19 + r * 2)),
  });
  for (const o of [-1, 1]) lump(shin, [ankle[0] + o * 0.029, ankle[1] + 0.012 + o * s * -0.006, ankle[2] - 0.002], [0.016, 0.027, 0.024], 0.8, 4);
  foot(shin, s);
}
function foot(mesh: PaintMesh, s: number): void {
  const at = place([s * 0.2, 0, -0.05], [0, s * 0.16, 0]);
  const slices = [[-0.105, 0.036, 0.016, 0.026], [-0.09, 0.042, 0.032, 0.042], [-0.045, 0.056, 0.037, 0.06], [0.02, 0.057, 0.037, 0.061], [0.07, 0.045, 0.042, 0.047], [0.13, 0.031, 0.051, 0.033], [0.18, 0.022, 0.057, 0.022], [0.205, 0.018, 0.052, 0.014]] as const;
  flesh(mesh, {
    points: slices.map(([z, y]) => at(s * 0.012 * smooth(0, 0.2, z), y, z)), radii: slices.map(([, , w, h]) => [w, h] as const), front: [0, 1, 0], sides: 9, floor: 0.002,
    // Sinews run over its back to every toe.
    lies: (k, r) => 1 + 0.09 * Math.cos(r * 9) * smooth(0.45, 0.8, k) * hill(apart(r, 0), 0, 1),
    tint: (k, r, h) => shadeOf(BONE, 0.5 + (h - 1) * 3 + 0.22 * Math.cos(r) - 0.12 * smooth(0.2, 0, k)),
  });
  for (let i = 0; i < 5; i++) {
    const [x, r, long] = [s * lerp(-0.032, 0.058, i / 4), i ? 0.0115 : 0.017, 0.085 - i * 0.009];
    flesh(mesh, {
      points: [at(x, 0.022, 0.175), at(x * 1.03, 0.026, 0.185 + long * 0.4), at(x * 1.06, 0.01, 0.185 + long)], radii: [[r, r], [r * 1.15, r * 1.15], [r * 0.6, r * 0.45]], front: [0, 1, 0], sides: 4, floor: 0.002,
      tint: (k, a) => shadeOf(BONE, (k > 0.9 ? 0.05 : 0.55) + 0.3 * Math.cos(a) + 0.12 * hill(k, 0.33, 0.15)),
    });
  }
}
