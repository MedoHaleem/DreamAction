import { blend, hex, type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Creature, Part } from "../../arena/creatures/rig";
import { away, C, shield } from "../creatures/leviathan-body";

/** The eye under the landing: as long as he is tall, looking up out of its own brows. +y is up, +x along the slit between its lids. */

const TAU = Math.PI * 2;
const paint = (color: string, glow = 0): Look => ({ color: hex(color), glow, id: 1 });
/** Half as long as the opening, and as wide. */
const [HALF, WIDE] = [2.1, 1.25];

/** Everything of it looks away from here. */
const DEEP: Vec3 = [0, -6, 0];

/** The ball: rings of colour from the white, which is not white, to the hot edge of the slit. */
function ball(mesh: PaintMesh): void {
  const rings: readonly (readonly [r: number, y: number, look: Look])[] = [
    [2.2, -0.35, paint("#5a1410", 0.5)], [1.55, 0.2, paint("#a52a12", 0.8)], [1.22, 0.4, paint("#ff5a1e", 1.25)], [0.98, 0.52, paint("#ffb02e", 1.7)], [0.66, 0.62, paint("#ffd75e", 2)], [0.42, 0.68, paint("#ff8a30", 1.6)],
  ];
  const sides = 26;
  rings.forEach(([r, y, look], n) => {
    const [r1, y1] = n + 1 < rings.length ? [rings[n + 1]![0], rings[n + 1]![1]] : [0, 0.7];
    for (let i = 0; i < sides; i++) {
      const at = (k: number, far: number, high: number): Vec3 => [Math.cos((k / sides) * TAU) * far * 1.06, high, Math.sin((k / sides) * TAU) * far];
      // Its iris is made of splinters that point to the middle.
      const long = n > 1 && i % 2 ? 0.82 : 1;
      away(mesh, DEEP, at(i, r, y), at(i + 1, r1 * long, y1), at(i + 1, r, y), look);
      away(mesh, DEEP, at(i, r, y), at(i, r1 * long, y1), at(i + 1, r1 * long, y1), look);
    }
  });
}
function slit(mesh: PaintMesh): void {
  const look = paint("#050208");
  const edge = Array.from({ length: 14 }, (_, i): Vec3 => {
    const a = (i / 14) * TAU;
    return [Math.cos(a) * 0.24 * (i % 2 ? 1.12 : 0.95), 0.76, Math.sin(a) * 1.02];
  });
  edge.forEach((p, i) => away(mesh, DEEP, p, [0, 0.8, 0], edge[(i + 1) % edge.length]!, look));
}
/** One lid: a bowl of scales over its half of the ball. */
function lid(mesh: PaintMesh, side: 1 | -1): void {
  const [rows, columns] = [4, 9];
  const at = (u: number, v: number, high: number): Vec3 => {
    // From the slit (v 0) back over the ball to the brow (v 1).
    const [x, bow] = [(u * 2 - 1) * HALF * (1 + 0.25 * v), Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2))];
    return [x, (0.95 - 1.15 * v * v) * (0.25 + 0.75 * bow) + high, side * v * (WIDE + 0.55) * (0.35 + 0.65 * bow)];
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const [u0, u1, v0, v1] = [i / columns, (i + 1) / columns, j / rows, (j + 1.12) / rows];
    const tone = [C.scale[0], C.scale[1], C.deep, C.scale[3]][(i * 3 + j) % 4]!;
    const [a, b, c, d] = [at(u0, v0, 0), at(u1, v0, 0), at(u1, Math.min(1, v1), 0.02), at(u0, Math.min(1, v1), 0.02)];
    shield(mesh, side > 0 ? [a, b, c, d] : [d, c, b, a], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 0.12, (a[2] + c[2]) / 2], [0, -0.14, 0], { color: j === 0 ? C.bright : tone, id: 4 + ((i + j) % 9) }, { color: C.edge, id: 3 });
  }
}
/** The brow round the lids, and as much of the head as lies out of the mud: rows of great scales, a ridge, and spines that lie back along it. */
function skull(skin: PaintMesh, fins: PaintMesh): void {
  const at = (turn: number, r: number): Vec3 => {
    // Longer towards the snout (+x) than towards the neck.
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [long, broad] = [c > 0 ? 6.4 : 5, 3.5 - 0.9 * Math.max(0, c) ** 2];
    const [near_, far] = [[(HALF + 0.3) * c, (WIDE + 0.35) * s], [long * c, broad * s]] as const;
    return [near_[0]! + (far[0]! - near_[0]!) * r, 0.42 + 0.35 * Math.sin(Math.PI * Math.min(1, r * 1.4)) - 1.9 * r ** 2.2, near_[1]! + (far[1]! - near_[1]!) * r];
  };
  const [rows, columns] = [5, 22];
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const [r0, r1] = [(j / rows) ** 1.15, ((j + 1.18) / rows) ** 1.15];
    const [p, q] = [((i + (j % 2) / 2 - 0.5) / columns) * TAU, ((i + (j % 2) / 2 + 0.5) / columns) * TAU];
    const middle = at((p + q) / 2, (r0 + r1) / 2);
    const bright = j === 0 ? 0.75 : 0.25 + 0.3 * Math.sin(i * 2.9 + j * 1.7);
    shield(skin, [at(p, r0), at(q, r0), at(q, r1 * 0.94), at((p + q) / 2, r1 * 1.05), at(p, r1 * 0.94)], [middle[0], middle[1] + 0.2, middle[2]], [0, -0.5, 0], { color: blend(C.scale[(i + j) % 4]!, C.bright, Math.max(0, bright)), id: 14 + ((i * 5 + j) % 40) }, { color: C.edge, id: 3 });
  }
  for (let i = 0; i < 9; i++) {
    const [foot, side] = [at(Math.PI * (0.62 + i * 0.095), 0.5), i % 2 ? 1 : -1];
    const long = 1.5 - Math.abs(i - 4) * 0.13;
    const [tip, left, right]: Vec3[] = [[foot[0] - long * 1.5, foot[1] + 0.75, foot[2] * 1.12 + side * 0.1], [foot[0] + 0.35, foot[1] - 0.1, foot[2] - 0.3], [foot[0] + 0.35, foot[1] - 0.1, foot[2] + 0.3]];
    const ridge: Vec3 = [foot[0] - 0.2, foot[1] + 0.45, foot[2]];
    away(fins, DEEP, ridge, tip!, left!, { color: C.finLight, id: 60 });
    away(fins, DEEP, ridge, tip!, right!, { color: C.fin, id: 61 });
  }
}

/** How far it is open, 0..1, and where it looks: a share to each side. */
export const gaze = { open: 0, x: 0, z: 0 };
export const eye: Creature = {
  name: "leviathan-eye", height: 1.4, shadow: 0, rim: 0.4,
  bones: [{ name: "skull", at: [0, 0, 0] }, { name: "ball", at: [0, 0, 0] }, { name: "slit", parent: "ball", at: [0, 0, 0] }, { name: "far", at: [0, -0.1, WIDE + 0.5] }, { name: "near", at: [0, -0.1, -WIDE - 0.5] }],
  parts() {
    const [iris, pupil, far, near, skin, fins] = Array.from({ length: 6 }, () => new PaintMesh()) as [PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh];
    ball(iris);
    slit(pupil);
    lid(far, 1);
    lid(near, -1);
    skull(skin, fins);
    return [{ bone: "ball", mesh: iris }, { bone: "slit", mesh: pupil }, { bone: "far", mesh: far }, { bone: "near", mesh: near }, { bone: "skull", mesh: skin }, { bone: "skull", lit: "threat", mesh: fins }] satisfies Part[];
  },
  acts: { idle: { seconds: 1, loops: true } },
  pose(rig) {
    const { open, x, z } = gaze;
    rig.turn("ball", z * 0.5, 0, -x * 0.5);
    // In the light it narrows.
    rig.size("slit", 1.9 - 1.15 * open, 1, 1);
    rig.turn("far", open * 0.9).move("far", 0, -0.45 * open, 0.5 * open);
    rig.turn("near", -open * 0.72).move("near", 0, -0.5 * open, -0.55 * open);
  },
  glow: () => ({ weak: 1, threat: 0.35 + gaze.open, gone: 0 }),
};
