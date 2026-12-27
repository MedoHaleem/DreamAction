import { type Piece, PLACINGS } from "../../../src/levels/places/shuttered-furniture";
import { hex, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ingots, tower, tree, wax } from "./shuttered-deep";
import { chair, hat } from "./shuttered-doors";
import { drape, EMBER, face, fine, type Frame, frameAt, GOLD, knob, mixTone, ROOM, scale, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { folded, letters } from "./shuttered-rooms";
import { disc, hoop, numerals, planeOf, stroke } from "./stairwell-kit";

/** What stands in the middle of the rooms: the picture of every piece that `shuttered-furniture.ts` places. */

const { PI, sin, cos } = Math;
type Draw = (site: Site, f: Frame) => void;
const table = (f: Frame, w: number, d: number, h: number, color: Rgb = TONE.woodLit): void => {
  f.box(0, h - 0.08, 0, w, 0.08, d, fine(color), { bevel: 0.015 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) f.box(x * (w / 2 - 0.12), 0, z * (d / 2 - 0.12), 0.1, h - 0.08, 0.1, fine(TONE.wood));
};

/** A clock as high as the room, its face lit from behind. It has thirteen strokes and one hand. */
const clock: Draw = (site, f) => {
  const { mesh } = site;
  const wood = fine(hex("#3a2320"), { id: mesh.freshId() });
  const trim = fine(TONE.brass);
  f.box(0, 0, 0, 1.6, 0.5, 0.8, wood, { bevel: 0.05 });
  f.box(0, 0.5, 0, 1.24, 1.75, 0.6, wood, { bevel: 0.03 });
  f.box(0, 2.25, 0, 1.75, 1.45, 0.74, wood, { bevel: 0.04 });
  for (const s of [-1, 1]) {
    f.bar([s * 0.8, 2.3, 0.4], [s * 0.8, 3.66, 0.4], 0.05, trim, 7);
    f.box(s * 0.5, 3.68, 0, 0.85, 0.12, 0.8, wood, { tilt: -s * 0.38, bevel: 0.02 });
  }
  const at = (y: number, out: number): ReturnType<typeof planeOf> => planeOf(f.at(0, y, out), f.way(1, 0, 0), f.way(0, 1, 0));
  const dial = at(2.97, 0.38);
  disc(mesh, dial, 0, 0.6, 0.01, { color: hex("#ffe7b8"), glow: 1.1 }, 28);
  hoop(mesh, dial, 0.58, 0.68, 0, 0.06, trim, 28, { bevel: 0.015 });
  numerals(mesh, dial, 0.42, 0.13, 0.02, { color: TONE.soot });
  stroke(mesh, dial, 0, -0.08, -0.24, 0.36, 0.05, 0.03, { color: TONE.soot }, 0.015);
  knob(mesh, f.at(0, 2.97, 0.42), 0.035, trim);
  // The door of its body: glass, and a weight that hangs where a pendulum would swing.
  f.box(0, 0.62, 0.3, 0.8, 1.5, 0.03, fine(TONE.soot, { glow: 0.02 }));
  for (const s of [-1, 1]) f.box(s * 0.42, 0.6, 0.32, 0.06, 1.55, 0.05, trim);
  f.bar([0, 2.1, 0.34], [0, 1.15, 0.34], 0.012, trim, 4);
  disc(mesh, at(1.02, 0.35), 0, 0.17, 0, fine(GOLD, { glow: 0.5 }), 14);
  throwLight(site, f.at(0, 2.9, 1.5), "#ffdf9e", 1.5, 13, 5);
};

/** It hung in the Rotunda until its chain gave way. Half its candles still burn. */
const chandelier: Draw = (site, f) => {
  const { mesh, next } = site;
  const brass = fine(hex("#a5803c"), { id: mesh.freshId() });
  const lean = 0.24;
  const p = (r: number, a: number, up: number): Vec3 => f.at(sin(a) * r, 0.25 + up + (sin(a) * r + 1.5) * lean * 0.6, cos(a) * r);
  for (const [r, up, n] of [[1.5, 0, 12], [0.85, 0.42, 8]] as const) for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    mesh.bar(p(r, a, up), p(r, b, up), 0.05, brass, 6);
    if (i % 2 === 0) mesh.bar(p(0.1, a, up + 0.25), p(r, a, up), 0.03, brass, 5);
    const at = p(r, a, up);
    mesh.lathe(...at, [[0.09, 0.02], [0.1, 0.05], [0.03, 0.06], [0.028, 0.26], [0, 0.26]], fine(TONE.bone), 7);
    if (next() < 0.55) mesh.lathe(at[0], at[1] + 0.26, at[2], [[0, 0], [0.035, 0.05], [0, 0.18]], fine(TONE.flame, { glow: 2.4 }), 6);
    // Drops of glass, and those that have not held.
    mesh.lathe(at[0], at[1] - 0.2, at[2], [[0, 0], [0.04, 0.07], [0, 0.17]], fine(hex("#cfe4ea"), { glow: 0.5 }), 5);
    const [far, turn] = [1.7 + next() * 1.3, next() * PI * 2];
    mesh.lathe(...f.at(sin(turn) * far, 0, cos(turn) * far), [[0.05, 0], [0.03, 0.05], [0, 0.07]], fine(hex("#cfe4ea"), { glow: 0.45 }), 4);
  }
  mesh.lathe(...p(0, 0, 0.2), [[0.12, 0], [0.2, 0.2], [0.1, 0.45], [0.14, 0.6], [0, 0.75]], brass, 10);
  mesh.wire([[0, 1.45, 0], [-0.5, 1.0, 0.7], [-1.2, 0.3, 1.5], [-1.9, 0.05, 1.7], [-2.6, 0.04, 1.2]].map(([x, y, z]) => f.at(x!, y!, z!)), 0.05, fine(TONE.ironLit), 5);
  throwLight(site, f.at(0, 1.7, 0.6), "#ffd08a", 1.6, 12, 4);
  site.halos.push({ at: f.at(0, 1.2, 0), size: 1.6, color: hex("#ffc870") });
};
const pew: Draw = ({ mesh }, f) => {
  const wood = fine(hex("#3e4a5c"), { id: mesh.freshId() });
  // Two seats back to back.
  f.box(0, 0.05, 0, 0.09, 1.0, 4.1, wood, { bevel: 0.02 });
  for (const s of [-1, 1]) f.box(s * 0.36, 0.4, 0, 0.62, 0.07, 4.0, { ...wood, color: scale(wood.color, 1.3) }, { bevel: 0.02 });
  for (const z of [-2, 0, 2]) f.box(0, 0, z, 1.44, 0.72, 0.1, wood, { bevel: 0.03 });
};
const wardrobe: Draw = ({ mesh, next }, f) => {
  const wood = fine(vary(next, hex("#4c3a34"), 0.15), { id: mesh.freshId() });
  f.box(0, 0.12, 0, 2.1, 2.12, 0.8, wood, { bevel: 0.02 });
  f.box(0, 2.24, 0, 2.3, 0.16, 0.92, { ...wood, color: scale(wood.color, 1.4) }, { bevel: 0.03 });
  f.box(0, 0, 0, 2.2, 0.14, 0.86, wood);
  for (const side of [1, -1]) for (const s of [-1, 1]) {
    f.box(s * 0.52, 0.24, side * 0.41, 0.92, 1.86, 0.04, { ...wood, color: scale(wood.color, 1.25) }, { bevel: 0.03 });
    f.box(s * 0.52, 1.0, side * 0.44, 0.62, 0.9, 0.02, fine(scale(TONE.glass, side > 0 ? 0.42 : 0.2)), { bevel: 0.02 });
    knob(mesh, f.at(s * 0.12, 1.1, side * 0.47), 0.03, fine(TONE.brass));
  }
};
const trunks: Draw = ({ mesh, next }, f) => {
  for (const [x, y, z, w, h, d, tilt] of [[0, 0, 0, 1.75, 0.6, 1.2, 0], [-0.25, 0.6, 0.05, 1.15, 0.36, 0.85, 0], [0.5, 0.62, -0.1, 0.6, 0.3, 0.5, 0.12]] as const) {
    const hide = fine(vary(next, [TONE.wood, hex("#5d4334"), hex("#3d4438")][Math.floor(next() * 3)]!, 0.2), { id: mesh.freshId() });
    f.box(x, y, z, w, h, d, hide, { bevel: 0.05, tilt });
    for (const s of [-1, 1]) f.box(x + s * w * 0.3, y - 0.004, z, 0.07, h + 0.012, d + 0.02, fine(scale(TONE.woodLit, 1.1)), { tilt });
    f.box(x, y + h * 0.55, z + d / 2 + 0.012, 0.14, 0.12, 0.03, fine(TONE.brass));
  }
};
/** Glass eyes on velvet, in rows, behind glass. All of them look at the door. */
const cabinet: Draw = (site, f) => {
  const { mesh, next } = site;
  const wood = fine(hex("#3b2a26"), { id: mesh.freshId() });
  f.box(0, 0, 0, 3.0, 0.5, 0.8, wood, { bevel: 0.03 });
  f.box(0, 2.08, 0, 3.1, 0.14, 0.86, { ...wood, color: scale(wood.color, 1.5) }, { bevel: 0.03 });
  for (const s of [-1, 0, 1]) f.box(s * 1.46, 0.5, 0, 0.08, 1.6, 0.78, wood);
  f.box(0, 0.5, 0, 2.9, 1.58, 0.06, fine(hex("#5b2434"), { glow: 0.12 }));
  for (const side of [1, -1]) for (let r = 0; r < 4; r++) {
    f.box(0, 0.52 + r * 0.4, side * 0.2, 2.86, 0.025, 0.3, fine(TONE.brass));
    for (let i = 0; i < 9; i++) {
      const [x, y] = [-1.24 + i * 0.31, 0.68 + r * 0.4];
      if (next() < 0.08) continue;
      const out = side * 0.24;
      mesh.lathe(...f.at(x, y - 0.09, out), [[0, 0], [0.075, 0.03], [0.1, 0.09], [0.075, 0.15], [0, 0.18]], fine(hex("#e6e2d2"), { glow: 0.3 }), 8);
      const eye = planeOf(f.at(x, y, out + side * 0.098), f.way(side, 0, 0), f.way(0, 1, 0));
      disc(mesh, eye, 0, 0.05, 0.004, { color: [hex("#3f7f86"), hex("#7a5a34"), hex("#4f6b3c")][(i + r) % 3]!, glow: 0.3 }, 8);
      disc(mesh, eye, 0, 0.022, 0.01, { color: TONE.soot }, 6);
    }
  }
  for (const s of [1, -1]) throwLight(site, f.at(0, 1.5, s * 1.1), "#bfe6df", 0.5, 5, 3);
};
const lenses: Draw = (site, f) => {
  const { mesh } = site;
  f.box(0, 0, 0, 2.8, 0.82, 1.2, fine(TONE.wood), { bevel: 0.02 });
  f.box(0, 0.82, 0, 3.0, 0.08, 1.38, fine(TONE.woodLit), { bevel: 0.02 });
  // Three lenses on arms, one behind the other, as large as heads.
  for (const [x, r] of [[-0.9, 0.24], [0, 0.32], [0.9, 0.4]] as const) {
    f.bar([x, 0.9, 0], [x, 1.1, 0], 0.03, fine(TONE.brass), 6);
    const ring = planeOf(f.at(x, 1.1 + r, 0), f.way(0, 0, -1), f.way(0, 1, 0));
    hoop(mesh, ring, r - 0.03, r + 0.03, -0.03, 0.03, fine(TONE.brass), 16);
    disc(mesh, ring, 0, r - 0.02, 0, { color: hex("#a9e3dd"), glow: 0.5 }, 16);
    disc(mesh, { ...ring, u: f.way(0, 0, 1), n: f.way(-1, 0, 0) }, 0, r - 0.02, 0, { color: hex("#a9e3dd"), glow: 0.5 }, 16);
  }
  throwLight(site, f.at(0, 1.9, 0), "#bfe6df", 1.0, 9, 4);
};
const bench: Draw = ({ mesh }, f) => {
  f.box(0, 0.34, 0, 2.8, 0.2, 0.9, fine(hex("#6f2b36"), { id: mesh.freshId() }), { bevel: 0.07 });
  for (let i = -2; i <= 2; i++) knob(mesh, f.at(i * 0.52, 0.545, 0), 0.03, fine(TONE.brass), 5);
  for (const x of [-1.25, 1.25]) for (const z of [-0.33, 0.33]) f.bar([x, 0, z], [x * 0.97, 0.36, z], 0.045, fine(TONE.brass), 6);
};
/** A head of plaster on a column. Somebody has tied its eyes. */
const bust: Draw = ({ mesh }, f) => {
  const chalk = { color: hex("#c9c6b8"), skin: Skin.stone, id: mesh.freshId() } satisfies Look;
  f.box(0, 0, 0, 0.72, 0.16, 0.72, chalk, { bevel: 0.03 });
  mesh.lathe(...f.at(0, 0.16, 0), [[0.27, 0], [0.24, 0.08], [0.22, 0.9], [0.3, 1.0], [0.3, 1.06], [0, 1.06]], { ...chalk, color: scale(chalk.color, 0.85) }, 12);
  mesh.lathe(...f.at(0, 1.22, 0), [[0.14, 0], [0.12, 0.06], [0.27, 0.16], [0.24, 0.25], [0.08, 0.31], [0.075, 0.38], [0.13, 0.44], [0.15, 0.56], [0.12, 0.68], [0, 0.74]], chalk, 11);
  f.box(0, 1.76, 0, 0.32, 0.09, 0.32, fine(hex("#8e2f3c")), { bevel: 0.03 });
  f.box(0, 1.68, 0.145, 0.05, 0.1, 0.05, chalk);
};

/** A dress for somebody of three metres, on a cage of wire. There is no head on it, and a light burns inside. */
const gown: Draw = (site, f) => {
  const { mesh } = site;
  const n = 26;
  const red = hex("#b3243c");
  const rings = [[1.16, 0.02], [1.12, 0.35], [0.98, 0.85], [0.74, 1.35], [0.42, 1.78], [0.23, 2.02]] as const;
  const id = mesh.freshId();
  const p = (i: number, k: number): Vec3 => {
    const a = (i / n) * PI * 2;
    const [r, y] = rings[k]!;
    const fold = 1 + (i % 2 ? 0.055 : -0.055) * (1 - k / rings.length);
    return f.at(sin(a) * r * fold, y, cos(a) * r * fold);
  };
  for (let i = 0; i < n; i++) for (let k = 0; k < rings.length - 1; k++) {
    const a = ((i + 0.5) / n) * PI * 2;
    // In front it is open a little, and there it glows.
    const open = (i === 0 || i === n - 1) && k < 3;
    face(mesh, [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)], f.way(sin(a), 0.35, cos(a)), open ? { color: hex("#ffb27a"), glow: 0.9, id: 7 } : fine(scale(red, (i % 2 ? 1.12 : 0.72) * (1 - k * 0.04)), { id }));
  }
  for (const [k, w] of [[0, 0.09], [2, 0.06]] as const) for (let i = 0; i < n; i++) {
    const [a, b] = [p(i, k), p(i + 1, k)];
    mesh.bar([a[0], a[1] + w, a[2]], [b[0], b[1] + w, b[2]], w * 0.6, fine(hex("#e8d9b8")), 4);
  }
  const body = fine(red, { id: mesh.freshId() });
  mesh.lathe(...f.at(0, 2.0, 0), [[0.23, 0], [0.21, 0.1], [0.3, 0.45], [0.33, 0.7], [0.26, 0.84], [0.1, 0.9], [0.09, 1.02], [0, 1.02]], body, 14);
  // Sleeves with nobody in them, held out by wires from the ceiling.
  for (const s of [-1, 1]) {
    f.bar([s * 0.3, 2.68, 0], [s * 0.82, 2.42, 0.24], 0.15, body, 8);
    f.bar([s * 0.82, 2.42, 0.24], [s * 1.15, 2.66, 0.62], 0.1, body, 8);
    f.bar([s * 1.15, 2.66, 0.62], [s * 1.15, ROOM, 0.62], 0.008, fine(TONE.linen), 3);
    for (let i = 0; i < 4; i++) f.bar([s * 1.15, 2.66, 0.62], [s * (1.12 + i * 0.05), 2.42, 0.72], 0.012, fine(hex("#e8d9b8")), 3);
  }
  for (let i = 0; i < 6; i++) knob(mesh, f.at(0, 2.14 + i * 0.1, 0.26 + i * 0.012), 0.022, fine(GOLD, { glow: 0.4 }), 5);
  throwLight(site, f.at(0, 1.4, 1.8), "#ff9a78", 1.5, 11, 5);
  throwLight(site, f.at(0, 2.8, -1.7), "#ffd0a0", 1.1, 11, 5);
};
const dummies: Draw = ({ mesh, next }, f) => {
  for (const [x, z, k] of [[-0.6, 0.1, 1], [0.05, -0.32, 1.08], [0.62, 0.18, 0.94]] as const) {
    const cloth = fine(vary(next, hex("#cdbb9a"), 0.12), { id: mesh.freshId() });
    mesh.lathe(...f.at(x, 0, z), [[0.24, 0], [0.05, 0.08], [0.04, 0.78 * k], [0.22, 0.84 * k], [0.16, 1.08 * k], [0.24, 1.32 * k], [0.12, 1.46 * k], [0.05, 1.56 * k], [0, 1.58 * k]], cloth, 10);
    // Pins, where the heart is.
    for (let i = 0; i < 5; i++) f.bar([x + 0.08, 1.2 * k, z + 0.17], [x + 0.06 + next() * 0.1, 1.2 * k + (next() - 0.5) * 0.12, z + 0.33], 0.006, fine(EMBER, { glow: 0.5 }), 3);
  }
};
const bolts: Draw = ({ mesh, next }, f) => {
  for (const s of [-1, 1]) f.box(s * 1.34, 0, 0, 0.08, 1.1, 0.86, fine(TONE.wood));
  for (const y of [0.1, 0.62]) f.box(0, y, 0, 2.7, 0.05, 0.84, fine(TONE.woodLit));
  const colors = [hex("#8e2f3c"), hex("#3a5f8c"), hex("#c9a44c"), hex("#5b2434"), hex("#d8d0bc"), hex("#3f5a48")];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) f.bar([-1.1 + i * 0.44, 0.31 + r * 0.52, -0.46], [-1.1 + i * 0.44, 0.31 + r * 0.52, 0.46 + next() * 0.1], 0.165, fine(colors[(i + r * 2) % 6]!, { id: mesh.freshId() }), 9);
};

/** A tree on whose every branch somebody has left a hat. */
const hatTree: Draw = (site, f) => {
  const { mesh, next } = site;
  const bark = fine(hex("#51382a"), { id: mesh.freshId() });
  mesh.lathe(...f.at(0, 0, 0), [[0.7, 0], [0.66, 0.1], [0.26, 0.24], [0.17, 0.9], [0.14, 2.4], [0.07, 3.3], [0, 3.4]], bark, 9);
  let i = 0;
  for (const [y, count, long] of [[1.35, 5, 1.15], [2.0, 6, 1.0], [2.6, 5, 0.75], [3.1, 4, 0.45]] as const) for (let k = 0; k < count; k++, i++) {
    const a = (k / count) * PI * 2 + y * 1.7;
    const to: Vec3 = [sin(a) * long, y + 0.34, cos(a) * long];
    f.bar([sin(a) * 0.1, y, cos(a) * 0.1], [sin(a) * long * 0.7, y + 0.1, cos(a) * long * 0.7], 0.045, bark, 5);
    f.bar([sin(a) * long * 0.7, y + 0.1, cos(a) * long * 0.7], to, 0.032, bark, 5);
    hat(site, ...f.at(to[0], to[1] - 0.05, to[2]), i + Math.floor(next() * 3));
  }
  hat(site, ...f.at(0, 3.38, 0), 0);
  throwLight(site, f.at(0, 3.4, 1.4), "#ffd58c", 1.4, 11, 5);
  throwLight(site, f.at(-1.4, 3.0, -1), "#ffd58c", 1.0, 9, 5);
};
const desk: Draw = (site, f) => {
  const { mesh, next } = site;
  f.box(0, 0, 0, 2.6, 1.06, 0.8, fine(hex("#5a3524")), { bevel: 0.03 });
  for (const x of [-0.85, 0, 0.85]) f.box(x, 0.16, 0.41, 0.72, 0.74, 0.03, fine(hex("#71452e")), { bevel: 0.02 });
  f.box(0, 1.06, 0, 2.8, 0.06, 0.95, fine(TONE.woodLit), { bevel: 0.015 });
  f.box(0.4, 1.12, 0.05, 0.62, 0.05, 0.44, fine(TONE.bone), { bevel: 0.01 });
  mesh.lathe(...f.at(-0.7, 1.12, 0.1), [[0.1, 0], [0.1, 0.03], [0.08, 0.05], [0.07, 0.1], [0, 0.13]], fine(TONE.brass, { glow: 0.2 }), 10);
  letters(site, ...f.at(0, 1.12, 0.1), 5, 0.3);
  // Behind it the keys: every room has one, and only one hook is empty.
  const [w, h] = [3.2, 1.7];
  f.box(0, 1.2, -1.13, w, h, 0.08, fine(hex("#3a2320")), { bevel: 0.03 });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
    const [x, y] = [-1.4 + c * 0.35, 2.72 - r * 0.32];
    f.bar([x, y, -1.09], [x, y, -1.0], 0.012, fine(TONE.brass), 4);
    if (r === 2 && c === 5) continue;
    f.bar([x, y - 0.02, -1.03], [x + (next() - 0.5) * 0.02, y - 0.19, -1.03], 0.014, fine(GOLD, { glow: 0.25 }), 4);
    f.box(x, y - 0.25, -1.03, 0.07, 0.07, 0.015, fine(GOLD, { glow: 0.25 }));
  }
  throwLight(site, f.at(0, 2.9, 0.1), "#ffcf80", 1.5, 10, 4);
};
const settee: Draw = ({ mesh }, f) => {
  const plush = fine(hex("#8e2430"), { id: mesh.freshId() });
  mesh.lathe(...f.at(0, 0, 0), [[1.2, 0], [1.2, 0.14], [1.22, 0.3], [1.16, 0.45], [0.5, 0.47], [0.44, 0.95], [0.32, 1.02], [0, 1.02]], plush, 22);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    f.bar([sin(a) * 0.52, 0.48, cos(a) * 0.52], [sin(a) * 1.17, 0.46, cos(a) * 1.17], 0.018, fine(hex("#c79a4a")), 4);
  }
  // A plant stands on it, and it is dead.
  mesh.lathe(...f.at(0, 1.02, 0), [[0.16, 0], [0.24, 0.3], [0.2, 0.32], [0, 0.32]], fine(TONE.brass), 10);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    mesh.wire([[0, 1.3], [0.2, 1.75], [0.45, 1.9], [0.68, 1.62]].map(([r, y]) => f.at(sin(a) * r!, y! + (i % 3) * 0.08, cos(a) * r!)), 0.016, fine(hex("#5d5134")), 3);
  }
};

/** A jar as high as the ward, and in it something large that has not been given a name. */
const jar: Draw = (site, f) => {
  const { mesh } = site;
  const [lit, deep] = [hex("#8fdc7c"), hex("#3f8f5a")];
  mesh.lathe(...f.at(0, 0, 0), [[1.62, 0], [1.62, 0.22], [1.5, 0.34], [0, 0.34]], fine(TONE.brass), 22);
  // The glass is drawn from behind, and a few bright streaks of it from before.
  const n = 22;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    for (const [y0, y1, color, glow] of [[0.34, 1.3, deep, 0.35], [1.3, 2.5, mixTone(deep, lit, 0.4), 0.5], [2.5, 3.3, lit, 0.75]] as const)
      face(mesh, [f.at(sin(a) * 1.45, y0, cos(a) * 1.45), f.at(sin(b) * 1.45, y0, cos(b) * 1.45), f.at(sin(b) * 1.45, y1, cos(b) * 1.45), f.at(sin(a) * 1.45, y1, cos(a) * 1.45)], f.way(-sin((a + b) / 2), 0, -cos((a + b) / 2)), { color, glow, id: 33 });
    if (i % 4 === 0) f.bar([sin(a) * 1.5, 0.34, cos(a) * 1.5], [sin(a) * 1.5, 3.62, cos(a) * 1.5], 0.05, fine(TONE.brass), 5);
  }
  for (const y of [1.3, 2.5]) mesh.lathe(...f.at(0, y, 0), [[1.49, 0], [1.54, 0.03], [1.49, 0.06]], fine(TONE.brass), 22);
  mesh.lathe(...f.at(0, 3.6, 0), [[1.55, 0], [1.6, 0.1], [1.2, 0.3], [0.4, 0.42], [0.3, 0.6], [0, 0.6]], fine(TONE.brass), 22);
  // It has a back, an arm that is too long, and its face turned away.
  const pale = fine(hex("#d9d8b8"), { glow: 0.55, id: mesh.freshId() });
  const spine: Vec3[] = [[0, 0.75, 0.2], [-0.32, 1.15, 0], [-0.42, 1.7, -0.05], [-0.18, 2.2, 0.05], [0.2, 2.45, 0.15]];
  spine.slice(1).forEach((to, i) => f.bar(spine[i]!, to, 0.36 - Math.abs(i - 1.5) * 0.05, pale, 9));
  mesh.lathe(...f.at(0.34, 2.32, 0.2), [[0, 0], [0.3, 0.12], [0.38, 0.4], [0.28, 0.68], [0, 0.8]], pale, 11);
  for (const s of [-1, 1]) {
    f.bar([-0.2, 2.05, s * 0.3], [0.5, 1.5, s * 0.62], 0.1, pale, 6);
    f.bar([0.5, 1.5, s * 0.62], [0.15, 0.85, s * 0.8], 0.075, pale, 6);
    for (let k = 0; k < 4; k++) f.bar([0.15, 0.85, s * 0.8], [0.02 + k * 0.09, 0.5, s * (0.84 + k * 0.03)], 0.025, pale, 4);
  }
  for (const [a, y] of [[0.6, 2.9], [2.2, 2.4], [3.9, 2.75], [5.2, 1.9]] as const) mesh.lathe(...f.at(sin(a) * 1.0, y, cos(a) * 1.0), [[0, 0], [0.07, 0.05], [0, 0.1]], { color: hex("#dfffd0"), glow: 0.9 }, 6);
  for (let i = 0; i < 4; i++) throwLight(site, f.at(sin(i * 1.57 + 0.7) * 2.6, 2.4, cos(i * 1.57 + 0.7) * 2.6), "#9be88a", 1.0, 10, 4);
};
const potting: Draw = ({ mesh, next }, f) => {
  table(f, 3.2, 1.0, 0.86, hex("#5f6b5c"));
  for (let i = 0; i < 6; i++) {
    const x = -1.3 + i * 0.52;
    if (i % 2) {
      mesh.lathe(...f.at(x, 0.86, (next() - 0.5) * 0.3), [[0.13, 0], [0.2, 0.28], [0.21, 0.3], [0, 0.3]], fine(hex("#a1634a")), 9);
      for (let k = 0; k < 5; k++) mesh.wire([[0, 1.14], [0.12, 1.45], [0.32, 1.5 + next() * 0.3]].map(([r, y]) => f.at(x + sin(k * 1.3) * r!, y!, cos(k * 1.3) * r!)), 0.014, fine(k % 2 ? hex("#6f8f4c") : hex("#6d5a34")), 3);
    } else {
      mesh.lathe(...f.at(x, 0.86, 0.1), [[0.14, 0], [0.15, 0.36], [0.1, 0.42], [0.11, 0.5], [0, 0.5]], fine(hex("#8fdc7c"), { glow: 0.5 }), 10);
    }
  }
  f.box(0.6, 0, 0.1, 0.9, 0.5, 0.7, fine(hex("#4c4638")), { bevel: 0.02 });
};
/** Two beds behind a screen, so that nobody sees who lies there. */
const bay: Draw = (site, f) => {
  const { mesh, next } = site;
  const iron = fine(TONE.ironLit);
  for (const x of [-0.72, 0.72]) {
    f.box(x, 0.36, 0.05, 0.84, 0.17, 1.8, fine(TONE.linenDark), { bevel: 0.025 });
    // Something lies under the sheet, straight, with its hands at its sides.
    f.box(x, 0.53, 0.15, 0.6, 0.16, 1.35, fine(TONE.linen), { bevel: 0.07 });
    f.box(x, 0.53, -0.66, 0.36, 0.2, 0.3, fine(scale(TONE.linen, 1.05)), { bevel: 0.08 });
    for (const [z, h] of [[-0.9, 1.15], [0.95, 0.8]] as const) {
      for (const s of [-1, 1]) f.bar([x + s * 0.43, 0, z], [x + s * 0.43, h, z], 0.026, iron, 5);
      f.bar([x - 0.43, h, z], [x + 0.43, h, z], 0.026, iron, 5);
    }
  }
  const cloth = vary(next, hex("#9fc0b4"), 0.08);
  for (const [x, z, turn] of [[-1.32, -0.05, PI / 2], [1.32, -0.05, PI / 2]] as const) drape(mesh, frameAt(mesh, ...f.at(x, 0, z), Math.atan2(f.way(sin(turn), 0, cos(turn))[0], f.way(sin(turn), 0, cos(turn))[2])), -0.95, 0.95, 1.86, 0.16, { color: cloth, id: mesh.freshId() }, { folds: 5, deep: 0.06, next, torn: 0.2, rows: 3 });
  drape(mesh, frameAt(mesh, ...f.at(0, 0, -1.02), Math.atan2(f.way(0, 0, 1)[0], f.way(0, 0, 1)[2])), -1.3, 1.3, 1.86, 0.16, { color: cloth, id: mesh.freshId() }, { folds: 7, deep: 0.06, next, torn: 0.2, rows: 3 });
  for (const s of [-1, 1]) for (const z of [-1.02, 0.95]) f.bar([s * 1.33, 0, z], [s * 1.33, 1.9, z], 0.022, iron, 5);
};
/** Three cradles in a ring, and high above them a moon, stars and small fishes on threads. */
const cradles: Draw = (site, f) => {
  const { mesh, next } = site;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    const c = frameAt(mesh, ...f.at(sin(a) * 0.85, 0, cos(a) * 0.85), a + PI / 2);
    const wood = fine(vary(next, hex("#d8cba8"), 0.08), { id: mesh.freshId() });
    for (const z of [-0.5, 0.5]) {
      mesh.wire([[-0.42, 0.14], [-0.2, 0.03], [0, 0], [0.2, 0.03], [0.42, 0.14]].map(([x, y]) => c.at(x!, y! + 0.03, z)), 0.03, wood, 4);
      c.box(0, 0.1, z, 0.66, z < 0 ? 0.85 : 0.6, 0.05, wood, { bevel: 0.03 });
    }
    for (const s of [-1, 1]) c.box(s * 0.31, 0.2, 0, 0.04, 0.42, 1.0, wood);
    c.box(0, 0.22, 0, 0.56, 0.24, 0.94, fine(TONE.linen), { bevel: 0.07 });
  }
  const top = ROOM - 0.35;
  for (const a of [0, PI / 2]) f.bar([sin(a) * -1.5, top, cos(a) * -1.5], [sin(a) * 1.5, top, cos(a) * 1.5], 0.03, fine(TONE.brass), 5);
  f.bar([0, top, 0], [0, ROOM, 0], 0.03, fine(TONE.brass), 5);
  const moon = planeOf(f.at(0, 2.95, 0), f.way(1, 0, 0), f.way(0, 1, 0));
  // A sickle with a face; seen from both sides.
  for (const n of [1, -1]) {
    const side = { ...moon, u: f.way(n, 0, 0), n: f.way(0, 0, n) };
    for (let i = 0; i < 14; i++) {
      const [t0, t1] = [0.35 + (i / 14) * 4.6, 0.35 + ((i + 1) / 14) * 4.6];
      const inner = (t: number): number => 0.86 - 0.5 * sin(((t - 0.35) / 4.6) * PI);
      const q = (t: number, r: number): Vec3 => f.at(n * (sin(t) * r) * n, 2.95 + cos(t) * r, n * 0.03);
      face(mesh, [q(t0, inner(t0)), q(t1, inner(t1)), q(t1, 0.86), q(t0, 0.86)], side.n, { color: hex("#ffe39a"), glow: 1.0, id: 41 });
    }
  }
  f.bar([0, top, 0], [0, 3.8, 0], 0.008, fine(TONE.brass), 3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    const [r, y] = [i % 2 ? 1.45 : 1.1, 2.55 + (i % 3) * 0.3];
    f.bar([sin(a) * r, y, cos(a) * r], [sin(a) * r, top, cos(a) * r], 0.005, fine(TONE.linen), 3);
    for (const n of [1, -1]) disc(mesh, planeOf(f.at(sin(a) * r, y, cos(a) * r + n * 0.012), f.way(n, 0, 0), f.way(0, 1, 0)), 0, i % 2 ? 0.17 : 0.13, 0, { color: i % 2 ? hex("#ffd36a") : hex("#c86a78"), glow: 0.7 }, 5);
  }
  throwLight(site, f.at(0, 2.7, 0), "#ffe3a0", 1.6, 12, 5);
};

/** A door in its frame that stands in the middle of the floor. It is locked. */
const looseDoor: Draw = (site, f) => {
  const { mesh, next } = site;
  const leaf = vary(next, [hex("#7a2e2a"), hex("#2a4a6a"), hex("#3a5a3a"), hex("#6a5030")][Math.floor(next() * 4)]!, 0.1);
  for (const s of [-1, 1]) {
    f.box(s * 0.86, 0, 0, 0.26, 2.75, 0.42, fine(hex("#cfc6b0")), { bevel: 0.04 });
    f.box(s * 0.42, 2.72, 0, 1.12, 0.22, 0.44, fine(hex("#cfc6b0")), { tilt: -s * 0.42, bevel: 0.03 });
    for (const [y, h] of [[0.3, 0.8], [1.3, 1.15]] as const) f.box(0, y, s * 0.1, 1.05, h, 0.05, fine(scale(leaf, 1.25)), { bevel: 0.03 });
    knob(mesh, f.at(0.6 * s, 1.16, s * 0.17), 0.075, fine(TONE.brass));
    f.box(0.6 * s, 0.9, s * 0.13, 0.14, 0.2, 0.03, fine(TONE.brass));
    f.box(0.6 * s, 0.96, s * 0.15, 0.04, 0.09, 0.02, fine(hex("#fff0c8"), { glow: 1.6 }));
  }
  f.box(0, 0.05, 0, 1.5, 2.65, 0.12, fine(leaf));
  f.box(0, 0, 0, 2.0, 0.06, 0.6, fine(TONE.wood));
};

/** An iron stove with a red belly, and boots that dry on it. */
const stove: Draw = (site, f) => {
  const { mesh } = site;
  const iron = fine(hex("#2a2c34"), { id: mesh.freshId() });
  mesh.lathe(...f.at(0, 0, 0), [[0.7, 0], [0.75, 0.25], [0.62, 0.3], [0.95, 0.8], [0.95, 1.3], [0.6, 1.8], [0.66, 1.9], [0.24, 2.0], [0.24, ROOM], [0, ROOM]], iron, 18);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2;
    const g = frameAt(mesh, ...f.at(sin(a) * 0.93, 0.75, cos(a) * 0.93), a);
    g.box(0, 0, 0, 0.5, 0.6, 0.06, fine(TONE.ironLit), { bevel: 0.02 });
    for (let k = 0; k < 3; k++) g.box(0, 0.12 + k * 0.15, 0.04, 0.36, 0.07, 0.02, fine(hex("#ff7a2c"), { glow: 1.7 }));
    throwLight(site, g.at(0, 0.3, 1), "#ff9a4c", 0.8, 9, 4);
  }
};

const DRAWS: Partial<Record<Piece, Draw>> = {
  "loose-door": looseDoor, stove, wax, ingots, tower, tree,
  clock, chandelier, pew, wardrobe, trunks, luggage: trunks, cabinet, lenses, bench, bust, gown, dummies, bolts, "hat-tree": hatTree, desk, settee, jar, potting, bay, cradles,
  table: (site, f) => {
    table(f, 3.2, 1.3, 0.86);
    folded(site, f, 1.2, 0.86, 0.2, 0.55, 0.5, 4);
  },
  // The long table of the pantry moves with the night, and has its picture there.
  sideboard: (site, f) => {
    table(f, 3.2, 1.0, 0.86);
    folded(site, f, 0.8, 0.86, 0, 0.7, 0.55, 3);
  },
};
export function furnished(site: Site): void {
  for (const { what, x, y, z, turn } of PLACINGS) {
    const f = frameAt(site.mesh, x, y, z, turn);
    DRAWS[what]?.(site, f);
    site.mesh.standsAt(x, z, 0.9, 0.7, 0.5, 0.5, turn);
  }
  // Two chairs beside the lenses, for whoever has to look into them.
  for (const [x, z, turn] of [[-31.4, 65.4, PI / 2], [-26.6, 64.6, -PI / 2]] as const) chair(site, frameAt(site.mesh, x, PLACINGS.find(({ what }) => what === "lenses")!.y, z, turn));
}
