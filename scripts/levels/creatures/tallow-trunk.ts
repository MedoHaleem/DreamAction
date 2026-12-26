import type { PaintMesh, Rgb, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { carve, egg, type Field, limb, melt, open, slope } from "./sculpt";
import { ARMS, HIP, KNEE } from "./tallow-rig";
import { BONE, type Paint, shade, soft, WAX, waxen, wrap } from "./tallow-wax";
import { mix, SIDES, tube, TURN } from "./terror-kit";

/** The trunk of Weeping Tallow: shoulders and neck run into one another, a pelvis hollow in front, and between them bare ribs about a candle. */

/** Lays a net over a field, one point in each cell of `size` metres that its skin passes through. */
function net(mesh: PaintMesh, field: Field, from: Vec3, to: Vec3, size: number, colour: Parameters<typeof soft>[3], keep: (p: Vec3) => boolean = () => true): void {
  const [w, h, d] = [0, 1, 2].map((k) => Math.ceil((to[k]! - from[k]!) / size) + 1) as [number, number, number];
  const place = (i: number, j: number, k: number): Vec3 => [from[0] + i * size, from[1] + j * size, from[2] + k * size];
  const id = (i: number, j: number, k: number): number => i + w * (j + h * k);
  const far = new Float32Array(w * h * d);
  for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) far[id(i, j, k)] = field(...place(i, j, k));
  const points: Vec3[] = [];
  const cell = new Int32Array(w * h * d).fill(-1);
  const e = size * 0.3;
  for (let k = 0; k < d - 1; k++) for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const at = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => far[id(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2))]!);
    if (at.every((v) => v < 0) || at.every((v) => v >= 0)) continue;
    const sum = [0, 0, 0, 0];
    for (let n = 0; n < 8; n++) for (const bit of [1, 2, 4]) {
      if (n & bit || at[n]! < 0 === at[n | bit]! < 0) continue;
      const t = at[n]! / (at[n]! - at[n | bit]!);
      [n & 1, (n >> 1) & 1, n >> 2].forEach((v, a) => (sum[a]! += v + (bit === 1 << a ? t : 0)));
      sum[3]!++;
    }
    let p = place(i + sum[0]! / sum[3]!, j + sum[1]! / sum[3]!, k + sum[2]! / sum[3]!);
    for (let n = 0; n < 2; n++) {
      const [x, y, z] = p;
      const g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)];
      const off = Math.max(-size * 0.4, Math.min(size * 0.4, field(x, y, z))) / (Math.hypot(...g) || 1);
      p = [x - g[0]! * off, y - g[1]! * off, z - g[2]! * off];
    }
    cell[id(i, j, k)] = points.length;
    points.push(p);
  }
  const faces: [number, number, number][] = [];
  const near = (a: number, b: number): number => Math.hypot(...[0, 1, 2].map((k) => points[a]![k]! - points[b]![k]!));
  const add = (four: number[], turned: boolean): void => {
    if (Math.min(...four) < 0 || !four.some((n) => keep(points[n]!))) return;
    const [a, b, c, e4] = (turned ? four.reverse() : four) as [number, number, number, number];
    if (near(a, c) <= near(b, e4)) faces.push([a, b, c], [a, c, e4]);
    else faces.push([a, b, e4], [b, c, e4]);
  };
  for (let k = 1; k < d - 1; k++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const here = far[id(i, j, k)]! < 0;
    const c = (x: number, y: number, z: number): number => cell[id(i - x, j - y, k - z)]!;
    if (here !== far[id(i + 1, j, k)]! < 0) add([c(0, 1, 1), c(0, 0, 1), c(0, 0, 0), c(0, 1, 0)], !here);
    if (here !== far[id(i, j + 1, k)]! < 0) add([c(1, 0, 1), c(1, 0, 0), c(0, 0, 0), c(0, 0, 1)], !here);
    if (here !== far[id(i, j, k + 1)]! < 0) add([c(1, 1, 0), c(0, 1, 0), c(0, 0, 0), c(1, 0, 0)], !here);
  }
  soft(mesh, points, faces, colour);
}

/** Lobes that hang over the first ribs. */
const LOBES: readonly (readonly [a: Vec3, b: Vec3, ra: number, rb: number])[] = [
  [[-0.1, 0.95, 0.1], [-0.105, 0.87, 0.112], 0.034, 0.018], [[0.09, 0.96, 0.1], [0.087, 0.88, 0.114], 0.034, 0.018], [[-0.205, 0.92, 0.06], [-0.21, 0.835, 0.06], 0.036, 0.018], [[0.21, 0.95, 0.05], [0.213, 0.855, 0.055], 0.038, 0.018],
];
/** Brings a point onto the skin of a field. */
export function settle(field: Field, p: Vec3): { at: Vec3; n: Vec3 } {
  let [at, n]: [Vec3, Vec3] = [p, [0, 0, 1]];
  for (let i = 0; i < 6; i++) {
    n = slope(field, at, 0.012);
    const off = field(...at);
    at = [at[0] - n[0] * off, at[1] - n[1] * off, at[2] - n[2] * off];
  }
  return { at, n };
}
/** Shoulders, neck and blades, whole. */
export const flesh: Field = (x, y, z) => {
  const l = (a: Vec3, b: Vec3, ra: number, rb: number): number => limb(x, y, z, a, b, ra, rb);
  let far = l([-0.275, 0.925, -0.01], [-0.16, 0.985, -0.025], 0.07, 0.066);
  far = melt(far, l([-0.16, 0.985, -0.025], [0.12, 1.035, -0.025], 0.066, 0.066), 0.06);
  far = melt(far, l([0.12, 1.035, -0.025], [0.25, 1.015, -0.01], 0.066, 0.066), 0.06);
  // The neck comes forward out of a hunched back.
  far = melt(far, l([-0.02, 0.99, -0.03], [-0.03, 1.105, 0.085], 0.085, 0.072), 0.07);
  far = melt(far, egg(x, y, z, 0.01, 1.015, -0.065, 0.19, 0.082, 0.085), 0.06);
  for (const s of SIDES) {
    far = melt(far, egg(x, y, z, s * 0.115, 0.95 + s * 0.012, 0.055, 0.1, 0.062, 0.05), 0.05);
    far = melt(far, egg(x, y, z, s * 0.15, 0.94 + s * 0.02, -0.115, 0.085, 0.11, 0.026), 0.04);
    far = melt(far, l([s * 0.13, 0.9, -0.12], [s * 0.085, 0.79, -0.125], 0.035, 0.014), 0.04);
    const { shoulder, elbow } = ARMS[s]!;
    far = melt(far, l(shoulder, mix(shoulder, elbow, 0.36), 0.072, 0.058), 0.05);
  }
  for (const [a, b, ra, rb] of LOBES) far = melt(far, l(a, b, ra, rb), 0.03);
  return far;
};
const pelvis: Field = (x, y, z) => {
  let far = limb(x, y, z, [-0.07, 0.395, -0.13], [0.07, 0.395, -0.13], 0.056, 0.056);
  for (const s of SIDES) {
    far = melt(far, egg(x, y, z, s * 0.115, 0.468 + s * 0.012, -0.13, 0.075, 0.085, 0.085), 0.05);
    far = melt(far, egg(x, y, z, s * 0.075, 0.405, -0.19, 0.08, 0.085, 0.075), 0.02);
    far = melt(far, limb(x, y, z, HIP(s), mix(HIP(s), KNEE(s), 0.3), 0.08, 0.08), 0.05);
  }
  for (const s of SIDES) {
    // The hip bone stands out as a crest, under it the flank is melted hollow.
    far = melt(far, limb(x, y, z, [s * 0.05, 0.505, -0.205], [s * 0.155, 0.525 + s * 0.012, -0.15], 0.024, 0.036), 0.02);
    far = carve(far, egg(x, y, z, s * 0.185, 0.435, -0.215, 0.05, 0.062, 0.052), 0.025);
    far = carve(far, egg(x, y, z, s * 0.062, 0.425, -0.052, 0.032, 0.036, 0.03), 0.025);
    far = carve(far, egg(x, y, z, s * 0.075, 0.455, -0.278, 0.036, 0.05, 0.042), 0.025);
  }
  return carve(far, egg(x, y, z, 0, 0.545, -0.075, 0.125, 0.115, 0.085), 0.025);
};

/** How far a point has left the trunk for a limb. */
const onLimb = (p: Vec3, a: Vec3, b: Vec3, from: number, to: number): number => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const long = Math.hypot(...d);
  return smooth(from, to, ((p[0] - a[0]) * d[0]! + (p[1] - a[1]) * d[1]! + (p[2] - a[2]) * d[2]!) / long);
};
export const bendMantle = (p: Vec3): { bone: string; share: number } => {
  if (Math.abs(p[0]) < 0.16) return { bone: "head", share: smooth(1.03, 1.15, p[1] + 0.4 * p[2]) };
  const s = p[0] < 0 ? -1 : 1;
  return { bone: `arm${s}`, share: onLimb(p, ARMS[s]!.shoulder, ARMS[s]!.elbow, -0.06, 0.13) * smooth(0.16, 0.24, Math.abs(p[0])) };
};
export const bendPelvis = (p: Vec3): { bone: string; share: number } => {
  const s = p[0] < 0 ? -1 : 1;
  return { bone: `thigh${s}`, share: onLimb(p, HIP(s), KNEE(s), -0.04, 0.12) * smooth(0.01, 0.07, Math.abs(p[0])) };
};

/** What the flame lends to the wax about it. */
export const warmed = (c: Rgb, [x, y, z]: Vec3, k = 0.22): Rgb => mix(c, [0.72, 0.27, 0.055], k * smooth(0.17, 0.07, Math.hypot(x, y - 0.85, z - 0.08)));

export function drawPelvis(mesh: PaintMesh): void {
  const inside = (p: Vec3): boolean => egg(p[0], p[1], p[2], 0, 0.545, -0.075, 0.125, 0.115, 0.085) < 0.006 && p[1] < 0.56;
  net(mesh, pelvis, [-0.32, 0.24, -0.32], [0.32, 0.62, 0.02], 0.05, (p, n) => (inside(p) ? shade(BONE, 0.55 + 2.2 * (0.53 - p[1])) : waxen(p, n, 0.04 + 1.3 * (1 - open(pelvis, p, n, 0.07)))));
}
/** One vertebra above the other, each with its two wings and a thorn behind. */
export function drawSpine(mesh: PaintMesh, from: number, to: number, z: (y: number) => number): void {
  const count = Math.round((to - from) / 0.05);
  const rows = Array.from({ length: count * 2 + 1 }, (_, r) => {
    const y = lerp(from, to, r / (count * 2));
    const wide = r % 2 ? 0.05 : 0.027;
    return Array.from({ length: 6 }, (_, i): Vec3 => { const a = (i / 6) * TURN; return [Math.sin(a) * wide, y + (r % 2 ? 0.006 : 0), z(y) + Math.cos(a) * (Math.cos(a) < 0 && r % 2 ? 0.055 : 0.03)]; });
  });
  wrap(mesh, rows, (_, n, r) => shade(BONE, (r % 2 ? 0.42 : 0.8) - 0.2 * n[1]), { tips: "last" });
}

/** The middle of a rib: `k` from the spine, 0, round to the front, 1. And the way out of it. */
export function ribAt(s: number, i: number, k: number): { c: Vec3; out: Vec3 } {
  const [y, w, d] = [0.885 - i * 0.06, [0.176, 0.202, 0.212, 0.204, 0.172][i]!, [0.128, 0.142, 0.147, 0.14, 0.122][i]!];
  const a = lerp(Math.PI * 0.95, 0.27 + 0.05 * i, k);
  return { c: [s * Math.sin(a) * w, y + 0.05 * Math.sin(k * Math.PI * 0.8) - 0.095 * smooth(0.42, 0.92, k), Math.cos(a) * d], out: [s * Math.sin(a), 0, Math.cos(a)] };
}
/** Half of the cage: five ribs, and the column of wax that joined them in front. The flame reddens what is near it. */
export function drawRibs(mesh: PaintMesh, s: number): void {
  const warm: Paint = (p, n, r) => {
    const near = smooth(0.17, 0.06, Math.hypot(p[0], (p[1] - 0.83) * 0.8, p[2] - 0.05));
    return mix(shade(BONE, lerp(0.5, 0, r / 6) - 0.18 * n[1]), [0.52, 0.17, 0.03], near * 0.35 * Math.max(0.25, -n[2] * 0.6 + 0.6));
  };
  for (let i = 0; i < 5; i++) {
    const rows = Array.from({ length: 7 }, (_, n) => {
      const k = n / 6;
      const { c, out } = ribAt(s, i, k);
      const [high, thick] = [0.0175 + 0.004 * Math.sin(n * 2.1 + i) + (n === 6 ? 0.004 : 0), 0.0135];
      return [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([o, u]): Vec3 => [c[0] + out[0] * thick * o!, c[1] + high * u!, c[2] + out[2] * thick * o!]);
    });
    wrap(mesh, s < 0 ? rows.map((row) => [...row].reverse()) : rows, warm, { tips: "last" });
  }
  // Its edge towards the flame is melted into a bow; the last ribs end free.
  const column = [[0.93, 0.07, 0.122, 0.026], [0.875, 0.052, 0.138, 0.013], [0.82, 0.054, 0.145, 0.016], [0.765, 0.046, 0.146, 0.012], [0.71, 0.05, 0.143, 0.016], [0.655, 0.06, 0.133, 0.005]] as const;
  wrap(mesh, column.map(([y, x, z, r], n) => Array.from({ length: 5 }, (_, i): Vec3 => { const a = (i / 5) * TURN; return [s * (x + 0.005 * Math.sin(n * 2 + s)) + Math.cos(a) * r, y, z + Math.sin(a) * r * 0.8]; })),
    (p, n, r) => mix(waxen(p, n, 0.12 + r * 0.05), [0.6, 0.22, 0.05], Math.max(0, -s * n[0]) * 0.55 * smooth(0.17, 0.05, Math.abs(p[1] - 0.83))));
}
/** He is dark inside, but for one candle end. */
export function drawInside(mesh: PaintMesh): void {
  const row = (y: number, k: number): Vec3[] => Array.from({ length: 8 }, (_, i) => { const a = lerp(0.42, 1.58, i / 7) * Math.PI; return [Math.sin(a) * 0.16 * k, y, Math.cos(a) * 0.112 * k - 0.1 * (1 - k)]; });
  const lid = row(0.965, 0.9).map(([x, y, z], i): Vec3 => (i % 7 ? [x * 0.75, y + 0.025, z + 0.12] : [x, y, z]));
  const rows = [lid, row(0.95, 1), row(0.8, 1.05), row(0.68, 0.84), row(0.58, 0.3)];
  const points = rows.flat();
  const faces = [0, 1, 2, 3].flatMap((r) => Array.from({ length: 7 }, (_, i) => { const a = r * 8 + i; return [[a, a + 8, a + 9], [a, a + 9, a + 1]] as [number, number, number][]; }).flat());
  const colour = (p: Vec3) => mix([0.012, 0.007, 0.006], [0.2, 0.055, 0.012], smooth(0.21, 0.02, Math.hypot(p[0] * 0.8, p[1] - 0.82)));
  soft(mesh, points, faces, colour);
  soft(mesh, points, faces.map(([a, b, c]) => [a, c, b] as const), colour);
  const stub = [[0.62, 0.02, 0.02], [0.655, 0.036, 0.035], [0.7, 0.033, 0.05], [0.752, 0.035, 0.055], [0.762, 0.03, 0.055], [0.752, 0.02, 0.055]] as const;
  wrap(mesh, stub.map(([y, r, z], n) => Array.from({ length: 6 }, (_, i): Vec3 => { const a = (i / 6) * TURN; return [Math.sin(a) * r, y + (n === 4 ? 0.005 * Math.sin(i * 2.4) : 0), z + Math.cos(a) * r]; })),
    ([, y], n) => mix(shade(WAX, 0.74 - 0.12 * n[2]), [0.8, 0.27, 0.05], smooth(0.67, 0.765, y) * 0.8), { tips: "last" });
  tube(mesh, [[0, 0.75, 0.055], [0.002, 0.772, 0.055], [0.006, 0.79, 0.055]], [0.006, 0.005, 0.004], { color: [0.02, 0.012, 0.012] }, 3);
}
/** The flame: broad above the wick, a long tip that bends, pale in its heart and amber at its edge. */
export function drawFlame(mesh: PaintMesh): void {
  const rows = [[0.768, 0.012, 0], [0.785, 0.038, 0], [0.81, 0.051, 0], [0.84, 0.049, -0.001], [0.873, 0.035, 0.002], [0.905, 0.019, 0.004], [0.932, 0.008, 0.001], [0.95, 0.001, -0.004]] as const;
  wrap(mesh, rows.map(([y, r, x]) => Array.from({ length: 7 }, (_, i): Vec3 => { const a = (i / 7) * TURN; return [x + Math.sin(a) * r, y, 0.056 + Math.cos(a) * r]; })), (p, _, r) => {
    const heart = smooth(0.034, 0.002, Math.abs(p[0])) * [0.35, 0.8, 1, 0.9, 0.5, 0.15, 0, 0][r]!;
    return mix([1, 0.4, 0.027], [1.25, 0.86, 0.36], heart);
  });
}
