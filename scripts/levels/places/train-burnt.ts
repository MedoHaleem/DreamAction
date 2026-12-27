import { BURNT, HEAPS, LANDING, POSTS } from "../../../src/levels/places/train-line";
import { CARS } from "../../../src/levels/places/train-plan";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim } from "../mood";
import { CHAR, charred, embers } from "./train-ablaze";
import { type Brush, INK, look } from "./train-brush";
import { CAR, endWall, inner, outer, SIDES, underframe } from "./train-cars";
import { suitcase, trunk } from "./train-furniture";

/** The carriage of the tickets as he finds it when he comes back: burnt out, under the open sky. In place of the whole one, which is part of the still mesh. */

const [z0, z1] = CARS.passengers;
const LONG = z1 - z0;
const FELT = look("#4a3440", 0);

/** Floor, walls to the breast, and the ribs of the roof, of which the middle is gone. */
export function burntShell(b: Brush): void {
  // The boards have sprung; between them it still glows, and a clean strip down the middle shows where the carpet lay.
  const n = 16;
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-4 + (i * 8) / n, -4 + ((i + 1) * 8) / n - 0.02];
    for (let k = 0; k < 7; k++) {
      const [a, c] = [z0 + (k * LONG) / 7 + (k > 0 ? (i % 3) * 0.9 : 0), z0 + ((k + 1) * LONG) / 7 + (k < 6 ? (i % 3) * 0.9 : 0) - 0.025];
      const isPath = Math.abs((x0 + x1) / 2) < 1.2;
      b.quad([x0, 0, c], [x1, 0, c], [x1, 0, a], [x0, 0, a], isPath ? [INK.planks, INK.planksDeep, CHAR.woodLight][(i + k) % 3]! : [CHAR.wood, CHAR.woodLight, CHAR.woodDeep][(i * 2 + k) % 3]!);
    }
  }
  for (const s of SIDES) b.quad(...([[s * 2.6 - 1.4, -0.02, z1], [s * 2.6 + 1.4, -0.02, z1], [s * 2.6 + 1.4, -0.02, z0], [s * 2.6 - 1.4, -0.02, z0]] as [Vec3, Vec3, Vec3, Vec3]), CHAR.glowDeep);
  b.box(0, -0.08, (z0 + z1) / 2, 8.2, 0.05, LONG, CHAR.woodDeep);
  for (const s of SIDES) embers(b.in({ x: s * 2.9, y: 0.004, z: (z0 + z1) / 2, nod: -Math.PI / 2 }), 1.9, LONG - 1, 44, s + 3);
  const high = BURNT.walls;
  for (const side of SIDES) {
    const f = inner(b, side, (z0 + z1) / 2);
    f.plate(-LONG / 2, LONG / 2, 0, high - 0.12, [], CHAR.wood);
    outer(b, side, (z0 + z1) / 2).plate(-LONG / 2, LONG / 2, CAR.sill, high - 0.12, [], INK.bodyDeep);
    b.box(side * 4.1, high - 0.13, (z0 + z1) / 2, 0.22, 0.06, LONG, CHAR.woodDeep);
    charred(b.in({ x: side * 4.1, y: high - 0.08, z: (z0 + z1) / 2, turn: Math.PI / 2 }), LONG, 0.26, side + 6, 0.16);
    f.box(0, 0, 0.05, LONG, 0.13, 0.1, CHAR.woodDeep, "n");
    for (let i = 0; i < 18; i++) {
      const u = -LONG / 2 + ((i + 0.5) * LONG) / 18;
      f.box(u, 0.2, 0.02, 1.2, 0.58, 0.03, i % 3 ? CHAR.woodDeep : CHAR.woodLight, "n");
      if (i % 2) embers(f.in({ x: u, y: 0.5, z: 0.036 }), 1.1, 0.5, 4, i);
    }
    // Between the ribs stand the frames of windows. Two still hold a splinter of glass.
    for (let i = 0; i < 12; i++) {
      const z = z0 + 0.6 + ((i + 0.5) * (LONG - 1.2)) / 12;
      if (i % 4 === 2) continue;
      for (const e of SIDES) if ((i + e + 4) % 5) b.box(side * 4.1, high, z + e * 0.8, 0.12, 0.7 + 0.5 * Math.abs(Math.sin(i * 1.9 + e)), 0.09, CHAR.wood);
      if (i % 4 === 0) b.box(side * 4.1, 2.32, z, 0.13, 0.09, 1.7, CHAR.woodLight);
      if (i % 5 === 1) b.sheet([side * 4.1, high + 0.05, z - 0.6], [side * 4.1, high + 0.05, z + 0.1], [side * 4.1, high + 0.35, z - 0.2], [side * 4.1, high + 0.9, z - 0.6], INK.pane);
    }
  }
  // Ribs rise from both walls and break off where the ceiling was.
  for (let i = 0; i <= 9; i++) for (const s of SIDES) {
    const z = z0 + 0.5 + (i * (LONG - 1)) / 9;
    const reach = 0.5 + 0.42 * Math.abs(Math.sin(i * 2.1 + s));
    const steps = 7;
    const at = (k: number): Vec3 => {
      const a = k * reach * (Math.PI / 2);
      return [s * (4.1 * Math.cos(a) + (k > 0.96 ? 0 : 0)), 1.9 + 1.75 * Math.sin(a), z + 0.05 * Math.sin(k * 4 + i)];
    };
    b.bar([s * 4.1, high - 0.1, z], [s * 4.1, 1.95, z], 0.1, CHAR.wood, 6);
    b.wire(Array.from({ length: steps + 1 }, (_, k) => at(k / steps)), 0.09, i % 2 ? CHAR.wood : CHAR.woodLight, 6);
    const [x, y] = at(1);
    b.lathe(x, y - 0.1, z, [[0, 0], [0.09, 0.06], [0.05, 0.14], [0, 0.17]], i % 3 ? CHAR.glowDeep : CHAR.glow, 6);
  }
  for (const s of SIDES) b.bar([s * 3.86, 2.55, z0 + 0.4], [s * 3.86, 2.55, z0 + LONG * 0.62], 0.05, CHAR.woodLight, 5);
  underframe(b, z0, z1);
  for (const [z, way] of [[z0, 1], [z1, -1]] as const) {
    endWall(b, z, way, true);
    endWall(b, z, -way as 1 | -1, false);
    for (const s of SIDES) embers(b.in({ x: s * 2.7, y: 1.5, z: z + way * 0.13, turn: way > 0 ? 0 : Math.PI }), 2, 2.4, 9, z + s);
    charred(b.in({ y: CAR.ceiling - 0.05, z }), 8, 0.4, z, 0.14);
  }
}
/** Benches and racks where they have fallen, as large as the rules have them, and two posts in which he may stick. */
export function burntHeaps(b: Brush): void {
  HEAPS.forEach(([x, z, hw, hd, high], i) => {
    const f = b.in({ x, z });
    // The iron of a seat stands on its side, slats still in it; another lies across; a case has burst.
    f.in({ y: 0.02, x: Math.sign(x) * hw * 0.35 }).slab(0, 0, 0, hw * 1.1, high * 0.42, hd * 1.7, 0.06, CHAR.woodDeep, CHAR.woodLight);
    for (let k = 0; k < 7; k++) f.in({ x: Math.sign(x) * 0.1, y: high * 0.4 + 0.02 * k, z: -hd * 0.8 + (k * hd * 1.6) / 6, roll: -Math.sign(x) * (0.5 + 0.12 * Math.sin(k + i)) }).slab(0, 0, 0, hw * 1.9, 0.07, 0.17, 0.015, k % 3 ? CHAR.wood : CHAR.woodLight, k % 3 === 1 ? CHAR.glowDeep : CHAR.woodLight);
    for (const e of SIDES) f.wire([[-hw * 0.8, 0.02, e * hd * 0.7], [-hw * 0.5, high * 0.7, e * hd * 0.6], [hw * 0.5, high * 0.96, e * hd * 0.5], [hw * 0.9, 0.05, e * hd * 0.7]], 0.045, INK.ironDeep, 5);
    f.in({ x: -Math.sign(x) * hw * 0.35, y: 0.02, z: hd * 0.3, turn: 0.5 }).slab(0, 0, 0, hw * 0.9, 0.3, 0.55, 0.04, FELT, CHAR.woodLight);
    if (i % 2) suitcase(f.in({ x: Math.sign(x) * hw * 0.4, y: high * 0.55, z: -hd * 0.45, turn: i, roll: 0.2 }), 0.7, 0.26, 0.42, i);
    for (let k = 0; k < 10; k++) f.in({ x: Math.sin(k * 5.1 + i) * hw * 0.85, y: 0, z: Math.cos(k * 3.3 + i) * hd * 0.9, turn: k }).slab(0, 0, 0, 0.2, 0.12 + 0.06 * (k % 3), 0.17, 0.03, k % 3 ? CHAR.wood : CHAR.glowDeep);
    embers(f.in({ x: -Math.sign(x) * (hw + 0.005), y: high * 0.32, turn: -Math.sign(x) * (Math.PI / 2) }), hd * 1.5, high * 0.5, 7, i);
  });
  for (const [x, z] of POSTS) {
    b.lathe(x, 0, z, [[0.2, 0], [0.16, 0.1], [0.14, 1.5], [0.15, 2.4], [0.1, 3.05], [0, 3.1]], CHAR.wood, 9);
    for (let i = 0; i < 7; i++) embers(b.in({ x, y: 0.4 + i * 0.36, z, turn: i * 1.7 }).in({ z: 0.155 }), 0.08, 0.2, 1, i);
    b.in({ x, y: 2.7, z, roll: 0.3 }).box(0.3, 0, 0, 0.8, 0.1, 0.12, CHAR.woodLight);
  }
}
/** Where the stairs were: their stumps, a landing with a door behind it, and a footboard along the outside of the car, with a star at its end and the engine's fire to be seen from it. */
export function landing(b: Brush): void {
  const [a, c] = CARS.stairsUp;
  const zc = (a + c) / 2;
  const n = 14;
  for (let i = 0; i < n; i++) b.box(-4 + ((i + 0.5) * 8) / n, -0.12, zc, 8 / n - 0.02, 0.12, c - a + 0.2, [INK.planks, INK.planksDeep, CHAR.woodLight][i % 3]!, "b");
  underframe(b, a, c);
  for (const s of SIDES) {
    // The first steps are left, and the marks of the others on the wall.
    for (let i = 0; i < 3; i++) if (s < 0 || i < 2) b.box(s * 1.35, 0.06 + i * 0.13, a + 0.5 + i * 0.2, 0.34, 0.06, 0.2, CHAR.wood);
    b.box(s * 1.57, 0, a + 0.8, 0.1, 0.5, 1.2, CHAR.woodDeep);
    charred(b.in({ x: s * 1.57, y: 0.48, z: a + 0.8, turn: Math.PI / 2 }), 1.2, 0.3, s, 0.1);
  }
  endWall(b, c, -1, false);
  embers(b.in({ y: 0.006, z: a + 1.1, nod: -Math.PI / 2 }), 2.4, 1.6, 12, 2);
  // To the right a rail as before; to the left it is gone, and boards lie outside.
  b.bar([-4.12, 0.95, a], [-4.12, 0.95, c], 0.035, INK.brass, 6);
  for (let i = 0; i <= 5; i++) b.lathe(-4.12, -0.1, a + 0.1 + (i * (c - a - 0.2)) / 5, [[0.05, 0], [0.03, 0.1], [0.03, 1.02], [0.06, 1.07], [0, 1.14]], INK.ironLight, 7);
  const [f0, f1, out] = [a + 0.4, c + 0.2, LANDING.board];
  for (let i = 0; i < 3; i++) b.box(4.2 + i * 0.4, -0.08, (f0 + f1) / 2, 0.37, 0.08, f1 - f0, i % 2 ? INK.planks : INK.planksDeep);
  for (let i = 0; i <= 4; i++) {
    const z = f0 + 0.2 + (i * (f1 - f0 - 0.4)) / 4;
    b.wire([[4.1, -0.5, z], [4.7, -0.32, z], [out, -0.1, z]], 0.04, INK.iron, 5);
    b.bar([out + 0.05, -0.08, z], [out + 0.05, 0.98, z], 0.03, INK.ironLight, 5);
  }
  b.bar([out + 0.05, 0.98, f0], [out + 0.05, 0.98, f1], 0.032, INK.brass, 6);
  const { x, z } = LANDING.trunk;
  trunk(b.in({ x, z }), 1.3, 0.8, 0.8, 3);
  suitcase(b.in({ x: x + 0.05, y: 0.8, z, turn: 0.15 }), 0.8, 0.26, 0.46, 0);
}
/** Light after the fire: embers along both walls, the moon down the middle. */
export function burntLamps(): Glim[] {
  const warm = "#ff7a3a";
  return [
    ...HEAPS.map(([x, z, hw]) => glim(x - Math.sign(x) * (hw + 0.4), 0.8, z, warm, 0.6, 3.8)), ...[29, 34, 39, 44, 49, 54].map((z) => glim(0, 3, z, "#8f9fe2", 0.62, 6)),
    glim(0, 2.6, 57.6, "#ffc491", 0.7, 5), glim(4.9, 1.6, 58.6, "#ffb070", 0.5, 3.4),
  ];
}
