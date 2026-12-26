import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, INK, look } from "./train-brush";
import { lantern } from "./train-cars";

/** What hangs from hooks in the luggage van and in the goods wagon, and swings as the train does. The hook is the origin; everything hangs below it. */

const round = (r: number, y: number, n = 12): Vec3[] => Array.from({ length: n + 1 }, (_, i): Vec3 => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r]);

/** A gilt birdcage. Its door stands open and nobody is in it. */
export function cage(b: Brush): void {
  b.wire([[0, 0, 0], [0.03, -0.06, 0], [0, -0.12, 0]], 0.012, INK.ironLight, 4);
  b.lathe(0, -0.76, 0, [[0.23, 0], [0.24, 0.05], [0.2, 0.06]], INK.wood, 12);
  for (const y of [-0.7, -0.52, -0.34]) b.wire(round(0.21, y), 0.01, INK.brass, 4);
  for (let i = 0; i < 12; i++) {
    const [c, s] = [Math.cos((i / 6) * Math.PI), Math.sin((i / 6) * Math.PI)];
    if (i !== 3) b.wire([[c * 0.21, -0.7, s * 0.21], [c * 0.21, -0.34, s * 0.21], [c * 0.15, -0.2, s * 0.15], [0, -0.13, 0]], 0.007, INK.gilt, 3);
  }
  b.wire([[-0.2, -0.48, 0], [0.2, -0.48, 0]], 0.012, INK.woodLight, 4);
  b.lathe(0.05, -0.7, -0.08, [[0.05, 0], [0.055, 0.05]], INK.linen, 7);
}
/** Two hams and a string of onions. */
export function hams(b: Brush): void {
  const [meat, rind] = [look("#9c5247"), look("#c9a37c")];
  for (const [x, y, z, s] of [[-0.13, -0.16, 0, 1], [0.14, -0.26, 0.06, 0.85]] as const) {
    b.bar([x * 0.2, 0, 0], [x, y, z], 0.01, INK.leatherLight, 3);
    b.lathe(x, y - 0.5 * s, z, [[0, 0], [0.12 * s, 0.05 * s], [0.155 * s, 0.17 * s], [0.1 * s, 0.34 * s], [0.045 * s, 0.44 * s], [0.05 * s, 0.5 * s], [0, 0.51 * s]], meat, 9);
    b.lathe(x, y - 0.51 * s, z, [[0, 0], [0.126 * s, 0.05 * s], [0.161 * s, 0.16 * s]], rind, 9);
  }
  b.wire([[0, 0, -0.05], [0.02, -0.6, -0.12]], 0.012, INK.leatherLight, 4);
  for (let i = 0; i < 9; i++) b.lathe(Math.cos(i * 2.4) * 0.05, -0.14 - i * 0.055, -0.1 + Math.sin(i * 2.4) * 0.05, [[0, 0], [0.045, 0.025], [0.04, 0.06], [0, 0.095]], i % 3 ? look("#b4793f") : look("#9a4a66"), 6);
}
/** A coil of rope over a zinc bucket. */
export function bucket(b: Brush): void {
  b.wire([[0, 0, 0], [0.02, -0.08, 0]], 0.014, INK.ironLight, 4);
  for (let i = 0; i < 4; i++) b.wire(Array.from({ length: 13 }, (_, k): Vec3 => [Math.sin((k / 6) * Math.PI) * (0.15 + i * 0.012), -0.32 + Math.cos((k / 6) * Math.PI) * (0.23 + i * 0.012), (i - 1.5) * 0.045]), 0.022, i % 2 ? INK.leatherLight : look("#a08a68"), 4);
  b.wire([[-0.16, -0.62, 0], [-0.12, -0.42, 0], [0, -0.34, 0], [0.12, -0.42, 0], [0.16, -0.62, 0]], 0.01, INK.ironLight, 4);
  b.lathe(0, -0.88, 0, [[0.11, 0], [0.165, 0.26], [0.175, 0.27]], INK.steel, 11);
  b.lathe(0, -0.88, 0, [[0.16, 0.26], [0, 0.2]], INK.ironDeep, 11);
}
/** A lamp on a long wire. */
export function swinging(b: Brush): void {
  b.bar([0, 0, 0], [0, -0.16, 0], 0.012, INK.iron, 4);
  lantern(b.in({ y: -0.68 }));
}
export const HUNG = [cage, hams, swinging, bucket] as const;

/** A bicycle, hung up flat against a wall: the middle between its wheels is the origin, the wall lies at z = -0.1. */
export function bicycle(b: Brush): void {
  const [frame, tyre] = [look("#2f6a72"), INK.ironDeep];
  const [back, front, crank, seat, head]: Vec3[] = [[-0.52, 0, 0], [0.52, 0, 0], [-0.08, -0.06, 0], [-0.2, 0.42, 0], [0.36, 0.42, 0]];
  for (const [x] of [back!, front!]) {
    const rim = (r: number): Vec3[] => Array.from({ length: 21 }, (_, i): Vec3 => [x + Math.cos((i / 10) * Math.PI) * r, Math.sin((i / 10) * Math.PI) * r, 0]);
    b.wire(rim(0.34), 0.026, tyre, 5);
    b.wire(rim(0.305), 0.012, INK.steel, 4);
    for (let i = 0; i < 12; i++) b.bar([x, 0, 0.02], [x + Math.cos((i / 6) * Math.PI) * 0.3, Math.sin((i / 6) * Math.PI) * 0.3, 0], 0.005, INK.steel, 3);
    b.wire(Array.from({ length: 9 }, (_, i): Vec3 => [x + Math.cos(0.3 + (i / 8) * 2.6) * 0.39, Math.sin(0.3 + (i / 8) * 2.6) * 0.39, 0]), 0.018, frame, 4);
  }
  for (const [p, q] of [[back, crank], [back, seat], [crank, seat], [crank, head], [seat, head], [head, front]] as const) b.bar(p!, q!, 0.022, frame, 5);
  b.bar(seat!, [-0.22, 0.54, 0], 0.016, INK.steel, 4);
  b.slab(-0.23, 0.53, 0, 0.27, 0.07, 0.15, 0.03, INK.leather, INK.leatherLight);
  b.wire([[0.36, 0.42, 0], [0.33, 0.6, 0], [0.33, 0.62, 0.2], [0.22, 0.6, 0.26]], 0.015, INK.steel, 4);
  b.wire([[0.33, 0.62, 0], [0.33, 0.62, -0.08]], 0.015, INK.steel, 4);
  b.in({ x: -0.08, y: -0.06, z: 0.04, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.1, 0], [0.09, 0.015], [0, 0.02]], INK.brass, 12);
  b.bar([-0.08, -0.06, 0.06], [0.04, -0.18, 0.08], 0.012, INK.steel, 4);
  for (const x of [-0.42, 0.42]) b.box(x, 0.36, -0.03, 0.07, 0.07, 0.16, INK.iron);
}
