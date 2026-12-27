import { CISTERN, GATES, GRATE, LIFT, NORTH, SCREENS, SHAFT } from "../../../src/levels/places/shuttered-plan";
import { type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { AMBER, drape, flame, fine, frameAt, mixTone, scale, type Site, Skin, TONE, vary } from "./shuttered-kit";
import { chain } from "./stairwell-kit";

/** The parts of the Shuttered House that move, each around a zero of its own. */

const { PI, sin, cos } = Math;
const amber: Look = fine(AMBER, { glow: 1.5 });

/** A folding gate of iron lattice, `long` metres of it. Its zero is the post at which it folds up; it runs along x. */
export function lattice({ mesh }: Site, long: number, high: number): void {
  const iron = fine(TONE.ironLit, { id: mesh.freshId() });
  const dark = fine(TONE.iron, { id: mesh.freshId() });
  const n = Math.max(3, Math.round(long / 0.42));
  const x = (i: number): number => (i / n) * long;
  for (let i = 0; i <= n; i++) mesh.box(x(i), 0.03, 0, i % n ? 0.035 : 0.09, high - 0.05, 0.05, i % n ? iron : dark);
  const rows = Math.max(2, Math.round(high / 0.85));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const [y0, y1] = [0.1 + (r * (high - 0.2)) / rows, 0.1 + ((r + 1) * (high - 0.2)) / rows];
    mesh.bar([x(i), y0, 0.03], [x(i + 1), y1, 0.03], 0.013, dark, 4);
    mesh.bar([x(i), y1, -0.03], [x(i + 1), y0, -0.03], 0.013, dark, 4);
  }
  for (const y of [0.04, high - 0.08]) mesh.box(long / 2, y, 0, long, 0.05, 0.08, dark);
}
export const gateLong = (id: keyof typeof GATES): number => GATES[id].hw * 2;

/** A ward screen: linen in three frames of iron, on castors. */
export function screen(site: Site): void {
  const { mesh, next } = site;
  const { hw, high } = SCREENS;
  const iron = fine(TONE.ironLit, { id: mesh.freshId() });
  const f = frameAt(mesh, 0, 0, 0, 0);
  for (let i = 0; i <= 3; i++) {
    const x = -hw + (i * hw * 2) / 3;
    f.bar([x, 0.08, 0], [x, high, 0], 0.028, iron, 6);
    f.bar([x, 0.06, -0.05], [x, 0.06, 0.05], 0.055, fine(TONE.iron), 7);
  }
  for (const y of [0.2, 1.06, high - 0.02]) f.bar([-hw, y, 0], [hw, y, 0], 0.022, iron, 5);
  // Iron plates behind the cloth: it stops what the eyes throw.
  f.box(0, 0.22, 0, hw * 2 - 0.04, high - 0.26, 0.02, fine(TONE.iron));
  for (const side of [1, -1]) for (let i = 0; i < 3; i++) {
    const g = frameAt(mesh, side * (-hw + ((i + 0.5) * hw * 2) / 3), 0, side * 0.03, side > 0 ? 0 : PI);
    drape(mesh, g, -0.235, 0.235, high - 0.06, 0.24, { color: vary(next, TONE.linen, 0.08), id: mesh.freshId() }, { folds: 5, deep: 0.02, next, torn: 0.05, rows: 2 });
  }
}
/** Boards on iron, 12 × 12 m with two hooded lamp posts on the south corners; its zero is the middle of its top. */
export function platform(site: Site): void {
  const { mesh, next } = site;
  const { half } = LIFT;
  const n = 22;
  for (let i = 0; i < n; i++) {
    const w = (half * 2) / n;
    mesh.box(-half + (i + 0.5) * w, -0.08, 0, w - 0.02, 0.08, half * 2 - 0.1, { color: vary(next, TONE.board, 0.17), skin: Skin.wood, id: 160 + (i % 3) }, "");
  }
  for (const z of [-half + 0.15, -2.0, 2.0, half - 0.15]) mesh.box(0, -0.32, z, half * 2, 0.24, 0.2, fine(TONE.iron), "");
  for (const s of [-1, 1]) {
    mesh.box(s * (half - 0.05), -0.3, 0, 0.1, 0.34, half * 2, fine(TONE.ironLit), "");
    mesh.box(0, -0.3, s * (half - 0.05), half * 2, 0.34, 0.1, fine(TONE.ironLit), "");
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    mesh.box(x * (half - 0.12), -0.02, z * (half - 0.4), 0.32, 0.14, 0.52, fine(TONE.brass));
    mesh.lathe(x * (half - 0.1), 0.12, z * (half - 0.4), [[0.05, 0], [0.09, 0.08], [0.05, 0.18]], fine(TONE.ironLit), 8);
  }
  // Two glass-bell hooded lamp posts mounted at the south corners so the hero has safe light descending.
  const iron = fine(TONE.iron, { id: mesh.freshId() });
  const brass = fine(TONE.brass, { id: mesh.freshId() });
  for (const [lx, lz] of [[-5, -4.8], [5, -4.8]] as const) {
    mesh.lathe(lx, 0, lz, [[0.28, 0], [0.28, 0.05], [0.1, 0.12], [0.045, 0.24], [0.04, 1.55], [0.075, 1.6], [0.04, 1.68], [0.04, 1.88]], iron, 8);
    mesh.lathe(lx, 1.88, lz, [[0.02, 0], [0.075, 0.05], [0.085, 0.08], [0.03, 0.08]], brass, 8);
    flame(mesh, lx, 1.97, lz);
    mesh.lathe(lx, 1.96, lz, [[0.13, 0], [0.16, 0.12], [0.13, 0.28], [0.05, 0.36]], fine(TONE.glass, { glow: 0.65 }), 10);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2;
      mesh.wire([[0.14, 1.96], [0.175, 2.08], [0.145, 2.24], [0.04, 2.34]].map(([r, h]) => [lx + sin(a) * r!, h!, lz + cos(a) * r!] as Vec3), 0.009, iron, 3);
    }
  }
}
/** One metre of chain, upwards from zero. */
export const links = (mesh: PaintMesh): void => chain(mesh, [0, 0, 0], [0, 1, 0], 0.13, fine(TONE.ironLit));

/** A hand wheel on a wall, looking along z. `live` it is amber, and asks for a shot. */
export function handWheel({ mesh }: Site, live: boolean): void {
  const look = live ? amber : fine(TONE.brass, { id: mesh.freshId() });
  const n = 14;
  const p = (i: number, r: number, z: number): Vec3 => [sin((i / n) * PI * 2) * r, cos((i / n) * PI * 2) * r, z];
  mesh.wire(Array.from({ length: n + 1 }, (_, i) => p(i, 0.27, 0.12)), 0.035, look, 6);
  for (let i = 0; i < 5; i++) mesh.bar([0, 0, 0.12], p((i * n) / 5, 0.27, 0.12), 0.018, live ? amber : look, 4);
  mesh.bar([0, 0, -0.05], [0, 0, 0.17], 0.055, fine(TONE.ironLit), 7);
  mesh.bar([0, 0, 0.17], [0, 0, 0.19], 0.04, look, 7);
}
/** The plate that shuts a flue, in the mouth behind its bars. */
export function plate({ mesh }: Site): void {
  mesh.box(0, 0.05, 0.075, 1.56, 1.68, 0.03, fine(mixTone(TONE.ironLit, TONE.patch, 0.35)));
  for (const y of [0.4, 1.3]) mesh.box(0, y, 0.095, 1.5, 0.07, 0.02, fine(TONE.ironLit));
}
/** A window weight on its chain, belted in amber. Its zero is its middle. */
export function weight({ mesh }: Site, live: boolean): void {
  mesh.lathe(0, -0.34, 0, [[0, 0], [0.13, 0.02], [0.16, 0.1], [0.16, 0.52], [0.11, 0.62], [0.05, 0.68], [0, 0.69]], fine(TONE.ironLit), 12);
  for (const y of [-0.2, 0.02]) mesh.lathe(0, y, 0, [[0.165, 0], [0.19, 0.02], [0.19, 0.1], [0.165, 0.12]], live ? amber : fine(TONE.brass), 12);
  if (live) for (let i = 0; i < 2; i++) mesh.bar([0, 0.34 + i * 0.3, 0], [0, 0.62 + i * 0.3, 0], 0.018, fine(TONE.ironLit), 4);
}
/** One layer of the nailed cloth across the courtyard: 32 m of it, its zero at the floor in the middle. */
export function mourning(site: Site, i: number): void {
  const { mesh, next } = site;
  const palette = [scale(TONE.mourning, 1.75), TONE.linenDark, scale(TONE.plum, 1.3), scale(TONE.mourning, 1.35), mixTone(TONE.linenDark, TONE.plum, 0.45), scale(TONE.slate, 0.9)] as const;
  const color = palette[i % palette.length]!;
  const half = SHAFT.half;
  const panels = 10;
  const step = (half * 2) / panels;
  for (let k = 0; k < panels; k++) {
    const [x0, x1] = [-half + k * step, -half + (k + 1) * step + 0.12];
    drape(mesh, frameAt(mesh, 0, 0, (k % 2) * 0.02, 0), x0, x1, 5.35 - ((k + i) % 3) * 0.07, 0.06, { color: vary(next, color, 0.12), id: mesh.freshId() }, { folds: 5, deep: 0.1, next, torn: 0.35, rows: 4 });
    for (const s of [0.25, step * 0.5, step - 0.25]) mesh.lathe(x0 + s, 5.1, -0.14, [[0.05, 0], [0.05, 0.04], [0, 0.05]], fine(TONE.ironLit), 6);
  }
}
/** The buckle by which a layer hangs: amber. It looks towards him, along -z. */
export function buckle({ mesh }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, PI);
  for (const s of [-1, 1]) f.box(s * 0.34, -0.3, 0.05, 0.11, 0.6, 0.06, amber, { bevel: 0.02 });
  for (const y of [-0.3, 0.2]) f.box(0, y, 0.05, 0.68, 0.1, 0.06, amber, { bevel: 0.02 });
  f.bar([0, -0.26, 0.1], [0, 0.26, 0.1], 0.03, amber, 5);
  for (const s of [-1, 1]) f.box(s * 0.95, -0.12, 0.03, 1.1, 0.24, 0.03, fine(TONE.woodLit));
}
/** The bar behind it, with its lock. */
export function crossbar({ mesh }: Site, live: boolean): void {
  const span = 12;
  mesh.box(0, -0.09, 0, span, 0.18, 0.09, fine(TONE.ironLit), "");
  for (const s of [-1, 1]) mesh.box(s * (span / 2 - 0.2), -0.4, 0.02, 0.2, 0.8, 0.12, fine(TONE.iron), "");
  mesh.box(0, -0.26, -0.03, 0.56, 0.5, 0.18, live ? amber : fine(TONE.brass), "");
  mesh.bar([0, 0.02, -0.13], [0, 0.02, -0.15], 0.05, fine(TONE.soot), 7);
}
/** The grate over the spillway, whole; its zero is the middle of its near edge. */
export function grate({ mesh }: Site): void {
  const long = GRATE.z1 - GRATE.z0;
  const full = CISTERN.z0 - GRATE.z0;
  const slabLong = NORTH - GRATE.z0 - long;
  const iron = fine(TONE.ironLit, { id: mesh.freshId() });
  for (let i = 0; i <= 12; i++) mesh.box(-GRATE.hw + (i * GRATE.hw * 2) / 12, -0.1, long / 2, 0.06, 0.1, long, iron, "");
  for (let i = 0; i <= 10; i++) mesh.box(0, -0.12, (i * long) / 10, GRATE.hw * 2, 0.08, 0.07, fine(TONE.iron), "");
  // Solid stone-and-iron hatch slab covering z = 45..52 behind the grate bars until it collapses.
  const slabZ = long + slabLong / 2;
  mesh.box(0, -0.14, slabZ, GRATE.hw * 2, 0.14, slabLong, { color: scale(TONE.flag, 0.88), skin: Skin.stone, id: mesh.freshId() }, "");
  mesh.box(0, -0.02, long + 0.08, GRATE.hw * 2 + 0.2, 0.03, 0.16, fine(TONE.iron), "");
  mesh.box(0, -0.015, NORTH - GRATE.z0 - 0.08, GRATE.hw * 2 + 0.2, 0.025, 0.16, fine(TONE.iron), "");
  for (let i = 1; i < 3; i++) mesh.box(0, -0.01, long + (i * slabLong) / 3, GRATE.hw * 2, 0.018, 0.06, fine(TONE.damp), "");
  // Iron side rails along the full spillway mouth.
  for (const s of [-1, 1]) mesh.box(s * (GRATE.hw + 0.12), -0.12, full / 2, 0.16, 0.14, full, fine(TONE.iron), "");
}
/** What is left of it: stumps of the bars around the hole, bent down. */
export function stumps({ mesh, next }: Site): void {
  const long = GRATE.z1 - GRATE.z0;
  const full = CISTERN.z0 - GRATE.z0;
  const iron = fine(TONE.ironLit, { id: mesh.freshId() });
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 18; i++) {
      const [z, out] = [(i * long) / 18, 0.12 + next() * 0.45];
      mesh.wire([[s * GRATE.hw, -0.05, z], [s * (GRATE.hw - out * 0.6), -0.09, z], [s * (GRATE.hw - out), -0.12 - out * 0.7, z + (next() - 0.5) * 0.12]], 0.028, iron, 4);
    }
    mesh.box(s * (GRATE.hw + 0.12), 0, full / 2 + 0.2, 0.2, 0.42, full - 0.2, { color: scale(TONE.flag, 0.8), skin: Skin.stone }, "");
  }
  for (let i = 0; i <= 12; i++) {
    const [x, out] = [-GRATE.hw + (i * GRATE.hw * 2) / 12, 0.1 + next() * 0.5];
    mesh.wire([[x, -0.05, long], [x, -0.09, long - out * 0.6], [x + (next() - 0.5) * 0.1, -0.12 - out * 0.6, long - out]], 0.028, iron, 4);
  }
}
/** A mourning sheet, hanging from its zero. */
export function sheet({ mesh, next }: Site, i: number): void {
  const color = [scale(TONE.linenDark, 0.92), scale(TONE.mourning, 1.6), TONE.linen][i % 3]!;
  const wide = 1.25 + (i % 2) * 0.35;
  drape(mesh, frameAt(mesh, 0, 0, 0, 0), -wide, wide, 0.32, -3.4 - (i % 3) * 0.7, { color, id: mesh.freshId() }, { folds: 5, deep: 0.13, next, torn: 0.9, rows: 6 });
}
/** Soot: a ball of rough strokes. */
export const puff = (mesh: PaintMesh, color = scale(TONE.soot, 1.5)): void => mesh.lathe(0, -1, 0, [[0, 0], [0.62, 0.22], [0.97, 0.75], [0.9, 1.35], [0.5, 1.85], [0, 2]], fine(color), 8);
/** A speck of dust, seen from every side. */
export function mote(mesh: PaintMesh): void {
  const look: Look = { color: TONE.linen, glow: 0.3, id: 9 };
  mesh.twoSided([-1, 0, 0], [0, -0.7, 0], [1, 0, 0], [0, 0.7, 0], look);
  mesh.twoSided([0, 0, -1], [0, -0.7, 0], [0, 0, 1], [0, 0.7, 0], look);
}
