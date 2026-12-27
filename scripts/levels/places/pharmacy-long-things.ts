import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { ARCHIVE, BANKS, LADDERS } from "../../../src/levels/places/pharmacy-stacks";
import { GRILLE, RAMP, SHELF } from "../../../src/levels/places/pharmacy-tops";
import { WATCHED, WATCHERS } from "../../../src/levels/places/pharmacy-watched";
import { cross } from "./pharmacy-front";
import { Fitter, fine, frame, OWN, shaded, TINT } from "./pharmacy-kit";
import { BRASS, BRASS_DARK, HALF, hoop, stub, TAU } from "./pharmacy-rooms";
import { AMBER, endOf } from "./pharmacy-things";

/** What moves in the rooms that he seeks and collects in, each told about its own middle. */

const made = (seed: number, build: (at: Fitter) => void): PaintMesh => {
  const at = new Fitter(new PaintMesh(), seed);
  build(at);
  return at.mesh;
};

// ---------- The archive and its stairs ----------

/** A stack of the archive: shelves on both long sides, and on both ends what `endOf` puts there. */
export const stack = (seed: number): PaintMesh => made(seed, (at) => {
  const [hw, hd, high] = [(BANKS[0].x1 - BANKS[0].x0) / 2, ARCHIVE.thick / 2 - 0.02, ARCHIVE.high];
  for (const h of [0, Math.PI]) at.shelf(frame(0, 0, h), { u: [-hw + 0.03, hw - 0.03], y: [0.2, high - 0.03], deep: hd, pitch: seed % 2 ? 0.72 : 0.62, bay: 1.45, kind: seed % 2 ? "big" : "mixed", back: false, full: 0.93 });
  at.slab(OWN, [-hw, hw], [0.05, 0.2], [-hd, hd], fine(TINT.steelDark));
  at.slab(OWN, [-hw + 0.05, hw - 0.05], [0.2, high], [-0.6, 0.6], fine(TINT.deep), "tu");
  for (const h of [HALF, -HALF]) endOf(at, frame(0, 0, h), hd, high, hw, seed);
});
/** The shelf at his side that turns out to be a door: seen from the store, towards -x. */
export const archiveDoor = (): PaintMesh => made(51, (at) => {
  at.shelf(frame(0.2, 0, -HALF), { u: [-1.55, 1.55], y: [0.1, 3.48], deep: 0.4, pitch: 0.66, bay: 1.05, kind: "mixed", back: false, full: 0.95 });
  at.panel(frame(0.2, 0, HALF), [-1.55, 1.55], [0, 3.5], 0, fine(TINT.board));
  at.panel(frame(0.06, 0, -HALF), [-1.55, 1.55], [0.1, 3.5], 0, fine(TINT.deep));
  // A small cross on it: green says the way.
  cross(at, frame(-0.2, 0, -HALF), 2.42, 0.3, 0.06);
});
/** A stair on rails. It rises towards -z. */
export const rollingStair = (): PaintMesh => made(52, (at) => {
  const { mesh } = at;
  const { half, long, rise } = LADDERS;
  const n = 12;
  for (let i = 0; i < n; i++) {
    const [z, y] = [long / 2 - ((i + 0.5) / n) * long, (rise * (i + 1)) / n];
    mesh.box(0, y - 0.05, z, half * 2, 0.05, long / n + 0.03, fine(i % 2 ? hex("#8a6a45") : hex("#7a5c3c")), "");
    mesh.box(0, y - 0.03, z + long / n / 2, half * 2, 0.036, 0.03, fine(BRASS), "");
  }
  const look = fine(BRASS_DARK, { id: 5 });
  for (const s of [-1, 1] as const) {
    const x = s * (half - 0.04);
    mesh.bar([x, 0.06, long / 2], [x, rise - 0.06, -long / 2], 0.07, look, 5);
    mesh.bar([x, 1, long / 2 - 0.1], [x, rise + 0.95, -long / 2 + 0.1], 0.045, fine(BRASS, { id: 6 }), 6);
    for (let i = 0; i < 7; i++) {
      const k = 0.03 + (i * 0.94) / 6;
      mesh.bar([x, rise * k, long / 2 - k * long], [x, rise * k + 0.98, long / 2 - k * long], 0.025, look, 5);
      if (i > 1) mesh.bar([x, 0.12, long / 2 - k * long], [x, rise * k, long / 2 - k * long], 0.045, look, 5);
    }
    for (const z of [-2.6, 2.4]) mesh.bar([x - 0.06, 0.11, z], [x + 0.06, 0.11, z], 0.12, fine(TINT.ink), 10);
  }
});
/** A hand wheel, seen from -x, bare or lying open to a shot. */
export const wheelOf = (lit: boolean): PaintMesh => made(53, ({ mesh }) => {
  const look = lit ? fine(AMBER, { glow: 2.4, id: 3 }) : fine(BRASS, { id: 3 });
  const p = (i: number, r: number): Vec3 => [0, Math.cos((i / 14) * TAU) * r, Math.sin((i / 14) * TAU) * r];
  for (let i = 0; i < 14; i++) mesh.bar(p(i, 0.36), p(i + 1, 0.36), 0.045, look, 6);
  for (const i of [0, 3.5, 7, 10.5]) mesh.bar([0, 0, 0], p(i, 0.36), 0.03, look, 5);
  mesh.bar([-0.06, 0, 0], [0.12, 0, 0], 0.08, lit ? look : fine(BRASS_DARK), 8);
});
/** Whatever else lies bare to a shot: a brake, a valve, a tap, the catch of the scales. */
export const amberHandle = (): PaintMesh => made(54, ({ mesh }) => {
  mesh.lathe(0, -0.16, 0, [[0, 0], [0.13, 0.05], [0.19, 0.16], [0.13, 0.27], [0, 0.32]], fine(AMBER, { glow: 3 }), 10);
  for (const [dx, dy] of [[0.27, 0], [0, 0.27]] as const) mesh.bar([-dx, -dy, 0], [dx, dy, 0], 0.045, fine(AMBER, { glow: 2.2 }), 6);
});
export const counterBell = (lit: boolean): PaintMesh => made(55, ({ mesh }) => {
  mesh.lathe(0, -0.2, 0, [[0.27, 0], [0.27, 0.04], [0.24, 0.06]], fine(TINT.ink), 14);
  mesh.lathe(0, -0.13, 0, [[0.23, 0], [0.21, 0.1], [0.13, 0.19], [0.04, 0.22], [0.04, 0.28], [0, 0.29]], lit ? fine(AMBER, { glow: 1.9 }) : fine(BRASS), 14);
});

// ---------- Tubes, bells of glass, scales ----------

/** His prescription in its lit capsule, which lies along z. */
export const paperCapsule = (): PaintMesh => made(56, (at) => {
  stub(at, [0, 0, -0.34], [0, 0, 0.34], 0.19, fine(hex("#ffe2a0"), { glow: 2.6 }), 10);
  for (const s of [-1, 1]) stub(at, [0, 0, s * 0.32], [0, 0, s * 0.42], 0.215, fine(BRASS), 10);
});
/** What a mouth of the tubes shoots across the hall, along z. */
export const heavyCapsule = (): PaintMesh => made(57, (at) => {
  const { mesh } = at;
  const ring = (z: number, r: number, k: number): Vec3 => [Math.sin((k / 14) * TAU) * r, Math.cos((k / 14) * TAU) * r, z];
  const profile = [[-0.95, 0.3], [-0.8, 0.5], [0.55, 0.5], [0.85, 0.36], [1, 0]] as const;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 14; k++) {
    const [[za, ra], [zb, rb]] = [profile[i]!, profile[i + 1]!];
    mesh.quad(ring(za, ra, k), ring(za, ra, k + 1), ring(zb, rb, k + 1), ring(zb, rb, k), fine(i === 1 ? hex("#c9e8da") : BRASS, { id: 10 + i }), [Math.sin(((k + 0.5) / 14) * TAU), Math.cos(((k + 0.5) / 14) * TAU), i > 1 ? 0.4 : 0]);
  }
  for (const z of [-0.6, 0, 0.5]) mesh.bar([0, 0, z - 0.05], [0, 0, z + 0.05], 0.54, fine(BRASS_DARK), 14);
  stub(at, [0, 0, -0.96], [0, 0, -0.93], 0.28, fine(AMBER, { glow: 2.4 }), 12);
});
/** A bell of glass: only its rims, its knob and the light on it can be painted. */
export const glassBell = (): PaintMesh => made(58, (at) => {
  const { mesh } = at;
  const pale = fine(hex("#bfe8dc"), { glow: 0.5, id: 4 });
  hoop(at, [0, 0.03, 0], 0.42, 0.03, fine(BRASS, { id: 5 }), 18);
  hoop(at, [0, 0.44, 0], 0.41, 0.012, pale, 18);
  for (const a of [0.5, 0.75, 2.4, 3.9, 4.1, 5.5]) mesh.wire([[Math.sin(a) * 0.42, 0.04, Math.cos(a) * 0.42], [Math.sin(a) * 0.41, 0.46, Math.cos(a) * 0.41], [Math.sin(a) * 0.29, 0.68, Math.cos(a) * 0.29], [0, 0.79, 0]], 0.012, pale, 3);
  mesh.lathe(0, 0.78, 0, [[0.03, 0], [0.08, 0.05], [0.05, 0.12], [0, 0.13]], fine(hex("#dff6ec"), { glow: 0.7 }), 9);
  mesh.twoSided([0.3, 0.12, 0.31], [0.38, 0.12, 0.2], [0.37, 0.5, 0.18], [0.29, 0.5, 0.3], pale);
});
/** The beam of the scales along x, told from its middle, with the needle and the frame that holds the catch. */
export const beam = (): PaintMesh => made(59, (at) => {
  const { mesh } = at;
  const [look, dark] = [fine(BRASS, { id: 3 }), fine(BRASS_DARK, { id: 4 })];
  const half = 4.5;
  for (const s of [-1, 1] as const) {
    mesh.wire([[0, 0.5, 0], [s * 1.4, 0.42, 0], [s * 3.2, 0.12, 0], [s * half, 0, 0]], 0.15, look, 8);
    mesh.wire([[0, -0.16, 0], [s * 1.5, -0.1, 0], [s * 3.2, 0, 0], [s * half, 0, 0]], 0.1, look, 7);
    for (let i = 1; i < 4; i++) mesh.bar([s * i * 0.85, 0.46 - i * 0.1, 0], [s * i * 0.95, -0.12 + i * 0.03, 0], 0.05, dark, 5);
    stub(at, [s * half, 0, -0.16], [s * half, 0, 0.16], 0.26, look, 14);
    stub(at, [s * half, 0, -0.2], [s * half, 0, 0.2], 0.12, dark, 10);
  }
  stub(at, [0, 0.16, -0.26], [0, 0.16, 0.26], 0.56, look, 18);
  stub(at, [0, 0.16, -0.29], [0, 0.16, 0.29], 0.4, dark, 16);
  // An amber stone in the middle, on both sides: it says from afar where the catch will be.
  for (const h of [0, Math.PI]) for (const [r, deep, look] of [[0.3, 0.3, fine(hex("#7a4310"))], [0.22, 0.31, fine(hex("#ffb02e"), { glow: 0.9 })]] as const) at.panel(frame(0, 0, h), [-r * 0.75, r * 0.75], [0.16 - r, 0.16 + r], deep, look);
  // Where the catch sits, below the middle.
  for (const s of [-1, 1]) mesh.bar([s * 0.3, -0.12, 0], [s * 0.24, -0.86, 0], 0.05, look, 6);
  mesh.bar([-0.26, -0.88, 0], [0.26, -0.88, 0], 0.07, look, 6);
});
/** A pan, told from the middle of its floor. Three chains go up from its rim (see the moves). */
export const pan = (): PaintMesh => made(60, (at) => {
  const { mesh } = at;
  mesh.lathe(0, 0.012, 0, [[2.7, 0], [2.76, 0.05], [2.72, 0.11], [2.6, 0.06], [2.3, 0.024], [0, 0.02]], fine(BRASS), 34);
  for (const r of [0.8, 1.7]) hoop(at, [0, 0.034, 0], r, 0.018, fine(BRASS_DARK), 30);
  mesh.lathe(0, -0.08, 0, [[2.2, 0], [2.66, 0.08]], fine(BRASS_DARK), 34);
});
/** The white packet that weighs more than he does. */
export const packet = (): PaintMesh => made(61, (at) => {
  at.tumbled([0, 0.16, 0], [0.5, 0.26, 0.36], [0, 0.4, 0], fine(TINT.paper, { glow: 0.6 }));
  at.mesh.bar([-0.24, 0.3, -0.1], [0.24, 0.3, 0.1], 0.018, fine(hex("#a4553f")), 4);
});

// ---------- The tall shelf, grille, doors ----------

/** The tall shelf that falls: it stands on y = 0 with its back at z = 0, and its back is what he walks on afterwards. */
export const tallShelf = (full: number): PaintMesh => made(62, (at) => {
  const { mesh } = at;
  const { long, deep } = SHELF;
  const half = (RAMP.x1 - RAMP.x0) / 2 - 0.03;
  at.shelf(frame(0, 0.07, 0), { u: [-half, half], y: [0.12, long], deep: deep - 0.07, pitch: 0.69, bay: 1.45, kind: "big", back: false, full });
  const n = 19;
  for (let i = 0; i < n; i++) mesh.box(0, (i / n) * long + 0.012, 0.035 + at.next() * 0.01, half * 2, long / n - 0.024, 0.07, fine(shaded([hex("#6f6a4e"), hex("#857c5a"), hex("#65614a")][i % 3]!, 0.85 + at.next() * 0.35)), "");
  // Battens across its back: it takes no more to make a stair.
  for (let i = 1; i < n; i += 2) mesh.box(0, ((i + 0.4) / n) * long, -0.012, half * 2 - 0.3, 0.06, 0.03, fine(BRASS_DARK), "");
  for (const s of [-1, 1]) mesh.box(s * (half - 0.03), 0, 0, 0.08, long, 0.06, fine(TINT.steelPale), "");
  at.slab(OWN, [-half, half], [0, 0.12], [0, deep], fine(TINT.steelDark));
});
export const grille = (): PaintMesh => made(63, (at) => {
  const { mesh } = at;
  const { high } = GRILLE;
  const steel = fine(TINT.steelPale, { id: 3 });
  for (let x = -9; x <= 9.01; x += 0.36) if (Math.abs(x) > 0.5) mesh.bar([x, 0, 0], [x, high, 0], 0.035, steel, 5);
  for (const y of [0.1, 1.5, 2.9, high - 0.05]) mesh.box(0, y - 0.05, 0, 18.2, 0.1, 0.09, fine(TINT.steelDark, { id: 4 }), "");
  // The slot that takes the paper.
  for (const f of [frame(0, 0, 0), frame(0, 0, Math.PI)]) {
    at.slab(f, [-0.5, 0.5], [0, high], [0, 0.07], fine(hex("#2c5a4b")), "k");
    at.slab(f, [-0.34, 0.34], [1, 1.5], [0.07, 0.15], fine(BRASS), "k");
    at.panel(f, [-0.24, 0.24], [1.2, 1.25], 0.155, fine(TINT.ink));
    cross(at, f, 2.3, 0.34, 0.12);
  }
});
/** A door 3.1 m wide that goes up into the wall, seen from both sides. */
export const LEAF = { wide: 3.1, high: 3.2 } as const;
export const leafDoor = (color: string): PaintMesh => made(64, (at) => {
  const paint = hex(color);
  for (const h of [0, Math.PI]) {
    const f = frame(0, 0, h);
    at.slab(f, [-LEAF.wide / 2, LEAF.wide / 2], [0, LEAF.high], [0, 0.05], fine(paint), "k");
    for (const s of [-1, 1] as const) {
      const u = (a: number, b: number): readonly [number, number] => (s < 0 ? [-b, -a] : [a, b]);
      at.border(f, u(0.2, 1.36), [0.3, 1.2], [0.05, 0.08], 0.06, fine(shaded(paint, 1.5)));
      at.panel(f, u(0.2, 1.36), [1.6, 2.8], 0.056, fine(TINT.deep));
      at.border(f, u(0.2, 1.36), [1.6, 2.8], [0.05, 0.08], 0.06, fine(shaded(paint, 1.5)));
      at.mesh.quad(f.at(s * 0.78 - 0.3, 1.64, 0.06), f.at(s * 0.78 - 0.14, 1.64, 0.06), f.at(s * 0.78 + 0.34, 2.76, 0.06), f.at(s * 0.78 + 0.18, 2.76, 0.06), fine(hex("#6fa796"), { glow: 0.25 }));
    }
    at.slab(f, [-0.05, 0.05], [0, LEAF.high], [0.05, 0.07], fine(TINT.ink), "k");
    at.slab(f, [-1.4, 1.4], [1.36, 1.44], [0.05, 0.12], fine(BRASS), "k");
  }
});
/** A shelf that moves while he does not look, with a pair of paper eyes on it. */
export const watcher = (i: number): PaintMesh => made(65 + i, (at) => {
  const { hw, hd } = WATCHERS[i]!;
  const [long, deep, turn] = hw > hd ? [hw, hd, 0] : [hd, hw, HALF];
  for (const h of [turn, turn + Math.PI]) {
    const f = frame(0, 0, h);
    at.shelf(f, { u: [-long, long], y: [0.12, WATCHED.high], deep, pitch: 0.68, bay: 1.15, kind: "big", back: false, full: 0.95 });
    for (const s of [-1, 1]) {
      at.mesh.lathe(...f.at(s * 0.42, 2.02, deep + 0.04), [[0, 0], [0.2, 0.05], [0.24, 0.15], [0.2, 0.25], [0, 0.3]], fine(TINT.paper, { glow: 0.4 }), 10);
      at.slab(f, [s * 0.42 - 0.07, s * 0.42 + 0.07], [2.09, 2.25], [deep + 0.2, deep + 0.3], fine(TINT.ink));
    }
  }
  at.slab(frame(0, 0, turn), [-long, long], [0, 0.12], [-deep, deep], fine(TINT.steelDark));
  at.slab(frame(0, 0, turn), [-long + 0.04, long - 0.04], [0.12, WATCHED.high], [-0.03, 0.03], fine(TINT.deep));
});
/** Pulled over a tube of the hall that has gone out. */
export const deadTube = (): PaintMesh => made(68, (at) => {
  for (const x of [-0.09, 0.09]) at.mesh.box(x, -0.035, 0, 0.115, 0.1, 3.16, fine(shaded(TINT.tube, 0.22)), "");
});
/** The green cross over the roofs, as large as a house, seen from both sides: two outlines of light, one within the other. */
export const skyCross = (lit: boolean): PaintMesh => made(67, (at) => {
  const [r, k] = [4, 1.4];
  const [ink, rim, field] = [fine(hex("#0f2a2a")), fine(lit ? hex("#a8ffd6") : hex("#2c5a4b"), { glow: lit ? 3 : 0.15 }), fine(lit ? hex("#2fbf86") : hex("#1b3d36"), { glow: lit ? 1.6 : 0.1 })];
  for (const h of [0, Math.PI]) {
    const f = frame(0, 0, h);
    [[0.12, ink], [0, rim], [-0.4, field], [-0.75, rim], [-0.95, field]].forEach(([more, look], i) => {
      const [far, half] = [r + (more as number), k + (more as number)];
      const deep = 0.3 + i * 0.03;
      at.panel(f, [-far, far], [-half, half], deep, look as typeof ink);
      at.panel(f, [-half, half], [-far, far], deep, look as typeof ink);
    });
  }
});
