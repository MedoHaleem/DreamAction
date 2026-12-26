import { type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { around, column, drape, fine, footlight, frameAt, type Look, L, light, orb, type Site, swag, tint } from "./opera-kit";
import { pipe } from "./opera-organ";

/** The stage he has been walking around, and the wing from which he comes on to it. Her scene is told on these boards: x = 0, z = 327 to 363. */

const { sin, cos, PI, sqrt, max } = Math;

/** A stained-glass rose in a brass cage. The outer petals follow the arch. */
export function rose(m: PaintMesh, z: number, y: number, r: number, petals: number): void {
  const point = (a: number, k: number, depth = 0): Vec3 => [r * sin(a) * k, y + r * cos(a) * k, z + depth];
  const glass = [L.violet, L.blue, L.teal, L.rose].map((look): Look => ({ color: look.color, glow: 0.4 }));
  for (let i = 0; i < petals; i++) {
    const [a, d] = [(2 * PI * i) / petals, PI / petals];
    const [cusp, l, b, h] = [point(a, 0.92), point(a - d, 0.5), point(a, 0.14, -0.4), point(a + d, 0.5)];
    m.twoSided(cusp, l, b, h, glass[i % 4]!);
    m.wire([cusp, l, b, h, cusp], r * 0.012, L.gilt);
    m.bar(point(a, 0.32, -0.38), point(a, 0.62, -0.22), r * 0.016, L.glass);
  }
  for (const k of [0.16, 0.94, 1]) m.wire(Array.from({ length: 65 }, (_, i) => point((i * PI) / 32, k, -0.12)), r * (k === 1 ? 0.035 : 0.017), k === 0.94 ? L.glass : L.gilt);
  m.lathe(0, y - 0.14 * r, z - 0.3, [[0, 0], [r * 0.12, r * 0.14], [0, r * 0.28]], L.lamp, 8);
}

/** The arch over the front of the stage, off which hang three swags. */
function proscenium(site: Site, z: number, half: number, high: number): void {
  const { mesh: m } = site;
  const span = half + 0.7;
  for (const side of [-1, 1]) {
    const x = side * span;
    m.lathe(x, -3.6, z, [[0.9, 0], [0.9, 3.6], [0.7, 3.7], [0.7, 4.9], [0.48, 5.2], [0.4, high + 3.4], [0.8, high + 4.2], [0.8, high + 4.6]], fine(L.marble), 14);
    for (const h of [0.1, 1.2, high - 0.72, high - 0.25]) m.lathe(x, h, z, [[0.51, 0], [0.72, 0.09], [0.71, 0.18], [0.5, 0.22]], L.gilt, 12);
    // Vines of gilt climb the columns.
    m.wire(Array.from({ length: 33 }, (_, i): Vec3 => [x + 0.52 * sin(i * 0.7), 1.6 + (i * (high - 2.8)) / 32, z + 0.52 * cos(i * 0.7)]), 0.05, L.gilt);
    for (let i = 0; i < 12; i++) orb(m, x + 0.56 * sin(i * 1.9), 2 + i * 0.68, z + 0.56 * cos(i * 1.9), 0.1, L.brass, 6);
    // A genius of the stage leans from each side with a lamp: she has no face either.
    const f = frameAt(m, x - side * 0.5, 7.2, z - 0.7, PI - side * 0.5);
    const [bx, by, bz] = f.at(0, 0, 0);
    m.lathe(bx, by, bz, [[0.05, -1.2], [0.36, -0.7], [0.3, 0], [0.36, 0.5], [0.1, 0.7], [0.21, 0.95], [0.18, 1.2], [0, 1.3]], L.gilt, 9);
    for (const wing of [-1, 1]) for (let i = 0; i < 4; i++) f.sheet([[wing * 0.2, 0.5 - i * 0.1, -0.2], [wing * 0.2, 0.3 - i * 0.12, -0.2], [wing * (1.5 - i * 0.22), 0.9 - i * 0.5, -0.45], [wing * (1.4 - i * 0.2), 1.3 - i * 0.42, -0.45]], [0, 0, 1], i % 2 ? L.brass : L.gilt);
    f.bar([-side * 0.3, 0.4, 0.1], [-side * 0.5, -0.1, 0.9], 0.08, L.gilt);
    m.lathe(...f.at(-side * 0.5, -0.5, 0.95), [[0, 0], [0.2, 0.2], [0.14, 0.5], [0, 0.6]], L.lamp, 7);
    light(site, x - side * 1.4, 5.4, z - 1.6, "#ffbd90", 1.65, 11);
  }
  const arc = (h: number, depth: number): Vec3[] => Array.from({ length: 25 }, (_, i) => [span * cos((i * PI) / 24), high + h + 0.46 * span * sin((i * PI) / 24), z + depth]);
  m.wire(arc(0, 0), 0.48, L.plum, 8);
  m.wire(arc(-0.32, -0.32), 0.081, L.gilt);
  m.wire(arc(0.37, -0.32), 0.1, L.bronze);
  for (const [x, y, depth] of arc(0, -0.49)) m.box(x, y - 0.08, depth, 0.16, 0.16, 0.1, L.lamp);
  for (let j = -1; j <= 1; j++) {
    const k = span / 3;
    const hem = (i: number): Vec3 => [(2 * j + i / 6 - 1) * k, high - 0.7 * sin((i / 12) * PI), z - 0.44 + 0.09 * cos(i * PI)];
    const top = ([x]: Vec3): Vec3 => [x, high + 0.46 * sqrt(max(0, span * span - x * x)), z];
    for (let i = 0; i < 12; i++) {
      const [a, b] = [hem(i), hem(i + 1)];
      m.twoSided(a, b, top(b), top(a), i % 2 ? L.crimson : L.scarlet);
      m.bar(a, b, 0.05, L.gilt);
    }
  }
}

/** Where she sat between the acts, 2.1 m, off `reference/views/opera-dresser`: a table of 163 cm, a mirror with 24 bulbs, a stool. */
export function dresser(site: Site, x: number, y: number, z: number, turn: number): void {
  const { mesh: m } = site;
  const f = frameAt(m, x, y, z, turn);
  for (const s of [-1, 1]) {
    f.box(s * 0.553, 0, 0.3, 0.452, 0.88, 0.58, L.oak, { bevel: 0.02 });
    for (const h of [0.05, 0.47]) {
      f.box(s * 0.553, h, 0.595, 0.355, 0.37, 0.02, tint(L.pine, 0.95), { bevel: 0.01 });
      m.lathe(...f.at(s * 0.553, h + 0.28, 0.62), [[0, 0], [0.024, 0.02], [0, 0.045]], L.brass, 6);
    }
  }
  f.box(0, 0.83, 0.3, 0.7, 0.06, 0.52, L.oak);
  f.box(0, 0.885, 0.33, 1.628, 0.06, 0.66, L.pine, { bevel: 0.02 });
  for (const s of [-1, 1]) f.box(s * 0.345, 0.945, 0.05, 0.09, 1.02, 0.08, L.pine);
  f.box(0, 0.945, 0.05, 0.78, 0.09, 0.08, L.pine);
  f.box(0, 1.03, 0.03, 0.6, 0.94, 0.04, tint(L.lilac, 0.8));
  f.sheet([[-0.24, 1.06, 0.056], [-0.1, 1.06, 0.056], [0.24, 1.9, 0.056], [0.1, 1.9, 0.056]], [0, 0, 1], { ...L.sky, glow: 0.3 });
  const top = (i: number, up: number): Vec3 => [-0.39 + i * 0.13, 1.965 + 0.13 * (1 - ((i - 3) / 3) ** 2) - up, 0.05];
  for (let i = 0; i < 6; i++) f.bar(top(i, 0.045), top(i + 1, 0.045), 0.048, L.pine, 6);
  const bulb = (bx: number, by: number): void => orb(m, ...f.at(bx, by, 0.11), 0.03, L.flame, 6);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) bulb(s * 0.345, 0.99 + i * 0.119);
  for (let i = 1; i < 6; i++) {
    bulb(-0.345 + i * 0.115, 0.99);
    bulb(top(i, 0)[0], top(i, 0.045)[1]);
  }
  // Her stool, pushed back; flowers; a brush; the photograph turned down; a note for him.
  m.lathe(...f.at(0, 0, 0.98), [[0.21, 0.5], [0.235, 0.5], [0.235, 0.545], [0.22, 0.55], [0.22, 0.6], [0.16, 0.62], [0, 0.62]], fine(L.crimson), 12);
  for (let i = 0; i < 4; i++) {
    const [c, s] = [cos((i * PI) / 2), sin((i * PI) / 2)];
    f.bar([0.155 * c, 0.52, 0.98 + 0.155 * s], [0.155 * c, 0, 0.98 + 0.155 * s], 0.026, L.oak);
    f.bar([0.155 * c, 0.21, 0.98 + 0.155 * s], [-0.155 * s, 0.21, 0.98 + 0.155 * c], 0.02, L.oak);
  }
  m.lathe(...f.at(-0.6, 0.945, 0.3), [[0.05, 0], [0.09, 0.09], [0.05, 0.2], [0.07, 0.24]], L.teal, 9);
  for (let i = 0; i < 7; i++) {
    const [px, py, pz] = [-0.6 + 0.16 * sin(i * 2.4), 1.36 + 0.06 * cos(i * 1.7), 0.3 + 0.12 * cos(i * 2.4)];
    f.bar([-0.6, 1.16, 0.3], [px, py, pz], 0.01, L.moss, 3);
    orb(m, ...f.at(px, py, pz), 0.055, i % 3 ? L.rose : L.scarlet, 6);
  }
  f.box(0.58, 0.945, 0.36, 0.2, 0.015, 0.26, L.gilt, { tilt: 0.02 });
  f.box(0.22, 0.945, 0.44, 0.22, 0.006, 0.15, fine(L.ivory));
  light(site, ...f.at(0, 1.7, 0.9), "#ffe2b0", 1.8, 8);
}

export function buildStage(site: Site): void {
  const { mesh: m } = site;
  // Boards along her way, and the rose inlaid where she will stand.
  m.box(0, -0.9, 345, 30, 0.82, 36, L.ink, "");
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  for (let i = 0; i < 24; i++) m.box(-14.375 + i * 1.25, -0.08, 345, 1.22, 0.08, 36, { ...tint([L.plum, L.walnut, L.plum][i % 3]!, 1.2 + (i % 2) * 0.12), id: ids[i % 3]! }, "");
  for (const r of [3.1, 3.3, 7.2, 11, 11.2]) m.wire(Array.from({ length: 97 }, (_, j): Vec3 => [r * sin((PI * j) / 48), 0.012, 345 + r * cos((PI * j) / 48)]), 0.037, L.gilt);
  around(24, (a) => {
    for (const side of [-1, 1]) m.bar([sin(a) * 10.8, 0.015, 345 + cos(a) * 10.8], [sin(a + side * 0.12) * 7.4, 0.015, 345 + cos(a + side * 0.12) * 7.4], 0.035, L.bronze);
  });
  proscenium(site, 329, 15, 11);
  // The organ's towers at the back, and between them the dark arch in which her outline stands.
  for (const side of [-1, 1]) {
    drape(m, [side * 11.5 - 4.5, 364], [side * 11.5 + 4.5, 364], -1, 19, 13, { scallop: 0.23 });
    for (let j = 0; j < 11; j++) pipe(m, side * (4.4 + j * 1.12), -1.5, 365 + cos(j * 0.5), 11 + 9 * (0.5 + 0.5 * cos(j * 0.9)), 0.54, PI);
    for (let i = 0; i < 6; i++) light(site, side * 6, 4, 332 + i * 5, i % 2 ? "#ffb490" : "#c8bdff", 1.35, 10);
    // Legs of black cloth hide the wings, one behind the other; from beside them he sees how it is done.
    for (let i = 0; i < 5; i++) {
      const z = 338.5 + i * 5;
      drape(m, [side * 15.4, z], [side * 18.6, z + side * 0.2], 0, 12, 4, { cloth: [L.ink, L.plum, L.navy, L.plum], trim: null, scallop: 0.03 });
      m.box(side * 17, 12, z, 3.6, 0.2, 0.2, L.char, "");
    }
  }
  rose(m, 363.8, 10.2, 6.7, 16);
  drape(m, [-7, 366.8], [7, 366.8], -2, 8, 17, { scallop: 0.23 });
  // The west wing: a floor nobody walks, with waves on a crank, clouds on wires and a sun.
  m.box(-17.9, -0.3, 345, 5.7, 0.28, 36, L.char, "b");
  m.box(18.6, -0.3, 349, 7, 0.28, 28, L.char, "b");
  for (let i = 0; i < 4; i++) {
    const f = frameAt(m, 18.8, 0, 341 + i * 5, PI / 2);
    for (let k = 0; k < 6; k++) {
      const n = 8;
      for (let s = 0; s < n; s++) f.sheet([[-2 + k * 0.8, 0.9 + i * 0.3, -0.4 * (k % 2)], [-2 + k * 0.8 + 0.5 * sin((s * PI) / 4), 0.9 + i * 0.3 + 0.5 * cos((s * PI) / 4), -0.4 * (k % 2)], [-2 + k * 0.8 + 0.5 * sin(((s + 1) * PI) / 4), 0.9 + i * 0.3 + 0.5 * cos(((s + 1) * PI) / 4), -0.4 * (k % 2)], [-2 + k * 0.8, 0.9 + i * 0.3, -0.4 * (k % 2)]], [0, 0, 1], [L.teal, L.blue, L.sky, L.navy][i]!);
      f.box(-2 + k * 0.8, 0, -0.4 * (k % 2), 0.7, 0.9 + i * 0.3, 0.06, [L.teal, L.blue, L.sky, L.navy][i]!);
    }
  }
  // Behind the backcloth lies the scenery store, on which he looks down from the organ.
  m.box(2, -0.5, 377, 39, 0.4, 24, L.char, "b");
  for (let i = 0; i < 8; i++) {
    const f = frameAt(m, -12 + i * 4.2, -0.1, 371 + (i % 3) * 4, 0.3 * sin(i * 2.1));
    const look = [L.navy, L.moss, L.rose, L.violet, L.teal][i % 5]!;
    f.box(0, 0, 0, 3.4, 3.2 + (i % 3) * 0.8, 0.12, look);
    f.box(0, 0.6, 0.08, 2.6, 0.3, 0.05, L.gilt);
    if (i % 2) for (let s = 0; s < 10; s++) f.sheet([[0, 2.2, 0.09], [0.8 * sin((s * PI) / 5), 2.2 + 0.8 * cos((s * PI) / 5), 0.09], [0.8 * sin(((s + 1) * PI) / 5), 2.2 + 0.8 * cos(((s + 1) * PI) / 5), 0.09], [0, 2.2, 0.09]], [0, 0, 1], { ...L.lamp, glow: 0.55 });
    else for (let s = 0; s < 3; s++) f.sheet([[-1.5 + s, 0.9, 0.09], [-0.5 + s, 0.9, 0.09], [-1 + s, 2.6 + s * 0.2, 0.09], [-1 + s, 2.6 + s * 0.2, 0.09]], [0, 0, 1], tint(look, 0.6));
  }
  for (const [x, z] of [[-8, 376], [4, 380], [15, 374]] as const) light(site, x, 4.6, z, "#8fb4ff", 1, 9);

  buildWing(site);
}

function buildWing(site: Site): void {
  const { mesh: m } = site;
  for (let i = 0; i < 16; i++) {
    const z = 323.2 + i * 0.75;
    m.box(z < 331.1 ? 21.55 : 18.5, -0.1, z, z < 331.1 ? 13.2 : 7.2, 0.1, 0.72, tint(L.walnut, 0.95 + 0.12 * (i % 2)), "");
  }
  m.box(20.6, -0.5, 328, 15.4, 0.38, 13, L.ink, "");
  dresser(site, 26, 0, 323.02, 0);
  // The prompter's corner: a desk with cue lights, a bell, a chair, and the plan of the whole house pinned over it.
  const p = frameAt(m, 21.5, 0, 323.02, 0);
  p.box(0, 0.8, 0.34, 1.3, 0.06, 0.6, L.walnut, { bevel: 0.02 });
  for (const s of [-0.58, 0.58]) p.box(s, 0, 0.34, 0.06, 0.8, 0.54, L.walnut);
  p.box(0, 0.86, 0.1, 1.1, 0.5, 0.12, L.ink, { bevel: 0.03 });
  for (let i = 0; i < 8; i++) orb(m, ...p.at(-0.42 + (i % 4) * 0.28, 1 + Math.floor(i / 4) * 0.22, 0.18), 0.045, i === 5 ? L.flame : i % 3 ? L.call : { ...L.scarlet, glow: 0.7 }, 6);
  p.box(0, 1.6, 0.03, 1.5, 1.2, 0.03, tint(L.navy, 1.3));
  const plan = (deg: number, r: number): Vec3 => [r * sin((deg * PI) / 180), 2.2 + r * cos((deg * PI) / 180), 0.07];
  for (const r of [0.2, 0.36]) m.wire(Array.from({ length: 25 }, (_, i) => p.at(...plan(i * 15, r))), 0.008, L.ivory, 3);
  m.wire(Array.from({ length: 13 }, (_, i) => p.at(...plan(180 + i * 25, 0.48))), 0.014, L.scarlet, 3);
  light(site, 21.5, 1.8, 324.4, "#93c6ff", 1.2, 6);
  // Ropes, a ladder, buckets of sand, and a basket of roses for the last bow.
  for (let i = 0; i < 6; i++) m.bar([27.9, 1, 331.5 + i * 0.5], [27.9, 12, 331.5 + i * 0.5], 0.03, L.rope, 4);
  m.bar([27.9, 1, 331.2], [27.9, 1, 334.4], 0.07, L.walnut, 6);
  for (const [x, z] of [[27.4, 330.2], [27.5, 329.6]] as const) m.lathe(x, 0, z, [[0.13, 0], [0.18, 0.32], [0.16, 0.32], [0.14, 0.26], [0, 0.26]], fine(L.scarlet), 9);
  m.lathe(16.4, 0, 324.4, [[0.3, 0], [0.44, 0.34], [0.4, 0.36], [0, 0.3]], fine(L.sack), 10);
  for (let i = 0; i < 16; i++) orb(m, 16.4 + 0.3 * sin(i * 2.4) * (0.3 + (i % 4) / 4), 0.4 + (i % 3) * 0.07, 324.4 + 0.3 * cos(i * 2.4) * (0.3 + (i % 4) / 4), 0.08, i % 3 ? L.scarlet : L.crimson, 6);
  for (const s of [-1, 1]) m.bar([19.2 + s * 0.24, 0, 323.9], [19.2 + s * 0.24, 4.4, 323.05], 0.04, L.pine);
  for (let i = 1; i < 11; i++) m.bar([18.96, i * 0.4, 323.9 - i * 0.077], [19.44, i * 0.4, 323.9 - i * 0.077], 0.03, L.pine, 4);
  // The last way: a slit of light between two cloths, and footlights that lead to it.
  drape(m, [15.5, 335.4], [21.8, 335.3], 0, 9, 7, { cloth: [L.ink, L.plum, L.navy, L.plum] });
  for (const z of [327.3, 334.8]) column(m, 15.1, 0, z, 7.4, 0.24, L.walnut, 9);
  swag(m, [15.1, 7.2, 327.3], [15.1, 7.2, 334.8], 0.5, 0.9, [1, 0, 0], [L.crimson, L.wine]);
  for (const [x, z] of [[17, 327.4], [19, 327.4], [17, 334.6], [19, 334.6]] as const) footlight(m, x, 0, z, z < 330 ? 0 : PI);
  light(site, 18, 2.4, 331, "#ffd3a0", 1.5, 9);
  light(site, 24.5, 3.4, 328, "#a7bfff", 0.9, 8);
}
