import { blend, hex, type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Part } from "../../arena/creatures/rig";
import { away, C, paint } from "./leviathan-body";

/**
 * What the Leviathan carries on its back and at the end of its tail, and shows only on dry ground: three ship's lanterns that have
 * grown into its spine, and a torn fluke. Told as metres to its left, back along its body towards the tail, and out from its back;
 * `foot` and `small` are where and how small it is modelled, see `leviathan.ts`.
 */

const TAU = Math.PI * 2;
/** Left, tailwards and out of the back, to where it is modelled: there its head is above, and its belly in front. */
const laid = (foot: Vec3, k: number) => (left: number, back: number, out: number): Vec3 => [foot[0] + left * k, foot[1] - back * k, foot[2] - out * k];

export function lanternParts(bone: string, foot: Vec3, small: number): Part[] {
  const [iron, glass] = [new PaintMesh(), new PaintMesh()];
  const at = laid(foot, small);
  const ring = (r: number, out: number, count = 6, turn = 0): Vec3[] => Array.from({ length: count }, (_, i) => at(Math.sin(turn + (i / count) * TAU) * r, Math.cos(turn + (i / count) * TAU) * r, out));
  const [dark, edge, rust]: [Look, Look, Look] = [paint("#1d2a2d"), paint("#3d5352"), paint("#6b3a26")];
  const middle = at(0, 0, 0.18);
  const band = (mesh: PaintMesh, a: Vec3[], b: Vec3[], look: (i: number) => Look): void => a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    away(mesh, middle, p, a[j]!, b[j]!, look(i));
    away(mesh, middle, p, b[j]!, b[i]!, look(i));
  });
  // Its hide has grown up around the foot of it.
  band(iron, ring(0.46, -0.12), ring(0.27, 0.04), (i) => ({ color: blend(C.scale[i % 4]!, C.deep, 0.35), id: 4 + i }));
  // The glass: widest in its middle, brightest there as well.
  const [low, wide, high] = [ring(0.22, 0.03), ring(0.33, 0.24), ring(0.2, 0.47)];
  const amber = (i: number, k: number): Look => ({ color: blend(hex("#ffb02e"), hex("#ffd070"), k + (i % 2) * 0.2), id: 42 });
  band(glass, low, wide, (i) => amber(i, 0.05));
  band(glass, wide, high, (i) => amber(i, 0.35));
  // Four bars, a rim and a roof with a ring to it, all of black iron.
  for (let i = 0; i < 6; i += 2) {
    const a = (i / 6) * TAU;
    const bar = (r: number, out: number, aside: number): Vec3 => at(Math.sin(a) * r + Math.cos(a) * aside, Math.cos(a) * r - Math.sin(a) * aside, out);
    for (const [r0, o0, r1, o1] of [[0.25, 0, 0.375, 0.24], [0.375, 0.24, 0.23, 0.5]] as const) {
      away(iron, middle, bar(r0, o0, -0.035), bar(r0, o0, 0.035), bar(r1, o1, 0.035), edge);
      away(iron, middle, bar(r0, o0, -0.035), bar(r1, o1, 0.035), bar(r1, o1, -0.035), edge);
    }
  }
  band(iron, ring(0.29, 0.46), ring(0.12, 0.62), (i) => (i % 3 === 1 ? rust : i % 2 ? dark : edge));
  const [roof, tip] = [ring(0.12, 0.62), at(0.02, 0.05, 0.76)];
  roof.forEach((p, i) => away(iron, middle, p, roof[(i + 1) % 6]!, tip, dark));
  return [{ bone, mesh: iron }, { bone, lit: "weak", mesh: glass }];
}

export function flukeParts(bone: string, foot: Vec3, small: number): Part[] {
  const mesh = new PaintMesh();
  const at = laid(foot, small);
  const [red, dark, rib]: Look[] = [{ color: C.fin, id: 60 }, { color: C.finDark, id: 61 }, { color: C.edge, id: 3 }];
  for (const side of [1, -1]) {
    const p = (back: number, aside: number, out = 0): Vec3 => at(side * aside, back, out + 0.05 * back);
    const line = [p(-0.7, 0.08), p(-0.25, 0.48, 0.05), p(0.2, 0.42), p(0.75, 0.86, 0.1), p(0.72, 0.44), p(1.35, 0.52, 0.12), p(0.8, 0.02)];
    for (let i = 0; i < line.length - 1; i++) for (const face of [1, -1]) away(mesh, at(side * 0.3, 0.2, -face * 3), p(0.05, 0.03, face * 0.06), line[i]!, line[i + 1]!, i % 2 ? dark! : red!);
    for (const n of [1, 3, 5]) for (const face of [1, -1]) {
      const [x, y, z] = line[n]!;
      away(mesh, at(side * 0.3, 0.2, -face * 3), p(-0.3, 0.02, face * 0.1), p(-0.05, 0.1, face * 0.09), [x, y, z - face * 0.02 * small], rib!);
    }
  }
  return [{ bone, lit: "threat", mesh }];
}
