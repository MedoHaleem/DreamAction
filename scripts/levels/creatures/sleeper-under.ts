import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, loft, type Part, ring } from "../../arena/creatures/rig";
import { lantern, part } from "./sleeper-iron";
import { face, knob, mix, paint, place, sheet, SIDES, T, tube, TURN } from "./terror-kit";

const china = paint("#e4ddc9");
const glaze = paint("#fbf1d8");
const aged = paint("#ac9d88");
const leather = paint("#443332");
const ridge = paint("#705548");
const thread = paint("#cab395");
const creaseCloth = paint("#796e66");
const lining = paint("#8d7e71");
const hollow = paint("#150f18");
const head: Vec3 = [0, 0.86, 1.15];
export const limbs = SIDES.flatMap((s) => [true, false].map((fore) => {
  const name = (fore ? "arm" : "leg") + s;
  const hip: Vec3 = fore ? [s * 0.42, 1.87, 0.36] : [s * 0.35, 1.77, -0.61];
  const joint: Vec3 = fore ? [s * 1.16, 1.08, 0.69] : [s * 1.2, 0.96, -1.24];
  const foot: Vec3 = fore ? [s * 0.78, 0.19, 1.04] : [s * 1.13, 0.19, -1.08];
  const knee: Vec3 = [s * 0.724, 1.98, -0.95];
  const buckle: Vec3 = [s * 0.42, 2.07, 0.46];
  return { s, fore, hip, knee, joint, foot, buckle, upper: name, lower: `splint${name}`, paw: `digits${name}`, piece: s > 0 ? "piece-shoulder-left" : "piece-shoulder-right" };
}));
export const underBones: Bone[] = [
  { name: "under", at: [0, 1.8, 0] }, { name: "bellows", parent: "under", at: [0, 1.66, 0] },
  { name: "throat", parent: "under", at: [0, 1.87, 0.48] }, { name: "mask", parent: "throat", at: head },
  { name: "lamp", parent: "under", at: [0, 1.65, 0] }, { name: "tails", parent: "under", at: [0, 1.78, -0.79] },
];
for (const { s, fore, upper, lower, paw, piece, hip, knee, joint, foot, buckle } of limbs) {
  if (!fore) underBones.push({ name: `haunch${s}`, parent: "under", at: hip });
  underBones.push({ name: upper, parent: fore ? "under" : `haunch${s}`, at: fore ? hip : knee },
    { name: lower, parent: upper, at: joint }, { name: paw, parent: lower, at: foot });
  if (fore) underBones.push({ name: piece, parent: "under", at: buckle });
}

function back(list: Part[]): void {
  const skin = part(list, "bellows");
  // Each fold has a recessed valley, a steep face and a worn lip. The keel stays tucked up clear of the lamp.
  const profile = [[-1.01, 1.92, 0.14, 0.16], [-0.85, 1.98, 0.32, 0.32], [-0.55, 2.1, 0.42, 0.46], [-0.24, 2.14, 0.5, 0.56], [0, 2.09, 0.48, 0.5], [0.28, 2, 0.42, 0.4], [0.53, 1.86, 0.29, 0.27], [0.68, 1.78, 0.16, 0.19]] as const;
  const folds: Vec3[][] = [];
  for (let i = 0; i <= 36; i++) {
    const z = i <= 16 ? lerp(-1.01, -0.24, i / 16) : lerp(-0.24, 0.68, (i - 16) / 20);
    const n = profile.findIndex(([front]) => front >= z - 1e-6);
    const a = profile[Math.max(0, n - 1)]!, b = profile[Math.max(1, n)]!;
    const t = (z - a[0]) / (b[0] - a[0]);
    const h = lerp(a[1], b[1], t), w = lerp(a[2], b[2], t), r = lerp(a[3], b[3], t);
    const f = [0.82, 1, 0.96][i % 3]!;
    folds.push(Array.from({ length: 16 }, (_, j): Vec3 => {
      const angle = j * TURN / 16;
      const up = Math.sin(angle);
      return [Math.cos(angle) * w * f, h + r * f * up, z - 0.11 * (1 - up) * Math.sin(i * Math.PI / 36)];
    }));
  }
  loft(skin, folds, (i, j) => i % 3 === 1 ? (j < 8 ? ridge : leather) : i % 3 === 0 ? leather : T.black);
  for (let i = 1; i < folds.length; i += 3) {
    const [, y, z] = folds[i]![4]!;
    skin.bar([-0.035, y - 0.006, z], [0.035, y - 0.006, z + 0.025], 0.009, thread, 4);
    const next = folds[i + 1]![4]!;
    skin.bar([0, y, z], next, 0.008, T.woodDark, 3);
  }
  const tails = part(list, "tails");
  for (let i = -1; i <= 1; i++) {
    const x = 0.117 * i;
    sheet(tails, [[ [x - 0.09, 1.86, -0.82], [x, 1.86, -0.88], [x + 0.09, 1.86, -0.82] ],
      [[x - 0.078, 1.29, -1.07], [x, 1.32, -1.1], [x + 0.078, 1.3, -1.06]],
      [[x - 0.063, 1.04 + 0.07 * i, -1.14], [x + 0.02, 0.79 - 0.08 * i, -1.18], [x + 0.063, 1.03, -1.14]]], creaseCloth, lining);
  }
}

function chest(list: Part[]): void {
  const ribs = part(list, "under");
  for (const s of SIDES) for (let i = 0; i < 3; i++) {
    const z = [0.365, -0.16, -0.304][i]!;
    tube(ribs, [[s * 0.19, 1.84, z - 0.09], [s * 0.346, 1.61, z], [s * (0.397 - 0.024 * i), 1.39, z * 1.04],
      [s * 0.32, 1.19, z * 0.85], [s * 0.22, 1.1, z * 0.68], [s * 0.086, 1.01 + 0.013 * i, z * 0.36]],
    [0.047, 0.042, 0.038, 0.034, 0.025, 0.009], (_, j) => j === 3 ? T.bone : T.boneDark, 6);
  }
  ribs.bar([0, 1.78, 0], [0, 1.53, 0], 0.025, T.bronze);
  lantern(list, "lamp", [0, 1.29, 0], 1);
  const neck = part(list, "throat");
  const a: Vec3 = [0, 1.77, 0.68], b: Vec3 = [0, 1.1, 1.08];
  tube(neck, [[0, 1.88, 0.42], a, [0, 1.43, 0.86], b, head], [0.205, 0.148, 0.1, 0.084, 0.078], leather, 10);
  for (let i = 0; i < 7; i++) {
    const r = 0.155 - 0.01 * i;
    tube(neck, [mix(a, b, i / 7), mix(a, b, (i + 0.33) / 7)], [r, r * 0.99], i % 2 ? ridge : T.bronze, 8);
  }
  for (const s of SIDES) neck.wire([[s * 0.17, 1.74, 0.63], [s * 0.14, 1.53, 0.82], [s * 0.115, 1.31, 0.96], [s * 0.08, 1.07, 1.07]], 0.014, T.woodDark);
}

function porcelain(list: Part[]): void {
  const mask = part(list, "mask");
  const at = place(head, [0, 0, Math.PI]);
  loft(mask, [[-0.27, 0.048], [-0.2, 0.144], [-0.095, 0.19], [0.03, 0.202], [0.145, 0.17], [0.238, 0.098], [0.27, 0.036]].map(([y, w]) =>
    ring([0, head[1] + y!, 1.127], w!, w! * 0.65, 14)), (_, j) => j < 3 || j >= 11 ? aged : leather);
  face(mask, at, { w: 0.201, h: 0.27, d: 0.148, skin: china, shade: aged, hollow, mouth: 0.095, eyes: 0.145, nose: 0.235 });
  for (const s of SIDES) {
    mask.wire([at(s * 0.038, 0.099, 0.144), at(s * 0.083, 0.112, 0.128), at(s * 0.127, 0.09, 0.11)], 0.006, T.boneDark, 3);
    mask.bar(at(s * 0.014, -0.08, 0.177), at(s * 0.028, -0.082, 0.153), 0.006, leather, 4);
  }
  mask.wire([at(-0.028, -0.222, 0.09), at(-0.055, -0.181, 0.113), at(-0.046, -0.16, 0.128), at(-0.075, -0.113, 0.129)], 0.003, leather, 3);
  for (let i = -5; i <= 5; i++) {
    const x = 0.034 * i;
    tube(mask, [[x, 0.84, 1.06], [x * 1.14, 0.69, 1.076], [x * 1.24 + 0.02 * Math.sin(i * 3), 0.575, 1.115], [x * 1.18, 0.49 + 0.061 * Math.sin(i * 7), 1.12]], [0.019, 0.014, 0.009, 0.002], hollow, 3);
  }
}

function splint(mesh: PaintMesh, a: Vec3, b: Vec3, r: number, s: number): void {
  const p = (k: number, x = 0, z = 0): Vec3 => [lerp(a[0], b[0], k) + x * s * r, lerp(a[1], b[1], k), lerp(a[2], b[2], k) + z * r];
  tube(mesh, [a, p(0.11), p(0.33), p(0.64), p(0.9), b], [0.76 * r, 1.08 * r, 0.77 * r, 0.63 * r, r, 0.73 * r], (i, j) => j === 4 ? aged : i === 1 && j === 1 ? glaze : china, 8);
  for (const side of SIDES) {
    mesh.bar(p(0.09, 0.52 * side, 0.63), p(0.91, 0.52 * side, 0.63), r * 0.21, T.wood, 5);
  }
  for (const k of [0.23, 0.72]) {
    tube(mesh, [p(k - 0.046), p(k - 0.026), p(k + 0.025), p(k + 0.046)], [1.23 * r, 1.17 * r, 1.17 * r, 1.23 * r], (i) => i === 1 ? T.woodDark : T.bronze, 6);
    mesh.bar(p(k, -1.16, 0.06), p(k + 0.09, -1.38, -0.12), 0.011, leather, 4);
  }
  mesh.wire([p(0.4, -0.46, 0.54), p(0.42, -0.14, 0.77), p(0.46, -0.29, 0.71), p(0.5, 0.14, 0.78)], 0.004, T.boneDark, 3);
}

function limb(list: Part[], { fore, s, upper, lower, paw, piece, hip, knee, joint, foot, buckle }: typeof limbs[number]): void {
  const top = part(list, upper);
  if (fore) {
    const plate = part(list, "under");
    knob(plate, hip, [0.181, 0.183, 0.167], leather, 10);
    knob(plate, [hip[0] + 0.04 * s, hip[1], hip[2] + 0.05], [0.14, 0.14, 0.135], china, 10);
    tube(plate, [[s * 0.26, 2.29, 0.03], [s * 0.351, 2.226, 0.31], buckle, [s * 0.33, 1.91, 0.484], [s * 0.32, 1.76, 0.41], [s * 0.29, 1.7, 0.21]], [0.061, 0.064, 0.064, 0.068, 0.065, 0.05], T.wood, 6, 0.45);
    const [x, y, z] = buckle;
    part(list, piece).box(x, y - 0.082, z, 0.18, 0.164, 0.096, T.brass, "");
    part(list, piece, "weak").box(x, y - 0.055, z + 0.052, 0.123, 0.11, 0.026, T.amber, "");
  } else {
    const thigh = part(list, `haunch${s}`);
    tube(thigh, [hip, mix(hip, knee, 0.36), mix(hip, knee, 0.83), knee], [0.15, 0.11, 0.08, 0.085], (i) => i === 0 ? leather : china, 8);
    knob(thigh, knee, [0.105, 0.105, 0.105], aged, 8);
  }
  splint(top, fore ? hip : knee, joint, fore ? 0.112 : 0.098, s);
  knob(top, joint, [0.087, 0.087, 0.087], T.boneDark, 8);
  knob(top, [joint[0], joint[1], joint[2] + 0.043], [0.066, 0.064, 0.053], china, 7);
  const shin = part(list, lower);
  splint(shin, joint, foot, fore ? 0.08 : 0.06, s);
  knob(shin, foot, [0.065, 0.064, 0.065], aged);
  const hand = part(list, paw);
  const [x, , z] = foot, d = fore ? 1 : -1;
  loft(hand, [[0.085, 0.11, 0.07], [0.129, 0.093, 0.046], [0.19, 0.045, 0]].map(([y, w, dz]) => ring([x, y!, z + d * dz!], w!, 0.051, 8)), T.bone);
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 0.078;
    const v = z + d * (0.244 - 0.023 * i * i);
    tube(hand, [[x + i * 0.04, 0.11, z + d * 0.063], [x + i * 0.059, 0.077, z + d * 0.12], [u, 0.024, v - d * 0.048], [u, 0.014, v]], [0.023, 0.02, 0.016, 0.014], (j) => j === 1 ? T.bone : aged, 5);
    hand.box(u, 0, v, 0.028, 0.022, 0.032, T.boneDark, "");
  }
}

export function revealed(list: Part[]): void {
  back(list);
  chest(list);
  porcelain(list);
  for (const leg of limbs) limb(list, leg);
}
