import { CARS, headingOf, HUB, LAMPS, LOADED, SPAN } from "../../../src/levels/places/bridge-plan";
import { bush } from "../../../src/ui/campaign/town/kit";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { TownScene } from "../../../src/ui/campaign/town/kit";
import { car } from "../../../src/ui/campaign/town/vehicles";
import { between, crack, girder, gusset, laced, lampPost, P, palm, patch, pier, plus, railing, roadLamp, strut, type Stuff, stuffOf, tones } from "./bridge-iron";
import { type Glim, type Shade } from "../mood";
import { house } from "./bridge-houses";
import { buildQuay } from "./bridge-quay";

/** Parts 1 to 3 of the Storm Bridge, as far as they stand still: the promenade, the stranded cars and the torn deck. */

export interface Site {
  mesh: PaintMesh;
  stuff: Stuff;
  /** What stands at the edges of the way, where the eye often is behind it: railings, posts and trusses. It opens up before him. */
  edge: { mesh: PaintMesh; stuff: Stuff };
  lamps: Glim[];
  shades: Shade[];
  /** Lights that get rings of strokes around them. */
  halos: { at: Vec3; size: number }[];
}
/** How much stronger all lamps burn than they were set at first. */
export const LAMPLIGHT = 1.45;
export function siteOf(mesh: PaintMesh): Site {
  const edge = new PaintMesh();
  return { mesh, stuff: stuffOf(mesh), edge: { mesh: edge, stuff: stuffOf(edge) }, lamps: [], shades: [], halos: [] };
}
export const flat = (mesh: PaintMesh, x0: number, x1: number, z0: number, z1: number, y: number, look: Look): void => mesh.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], look, [0, 1, 0]);

/** Marks of age on a floor: cracks, and patches of other tar. */
export function wear(site: Site, x0: number, x1: number, z0: number, z1: number, y: number, { cracks = 0, patches = 0, seed = 1 } = {}): void {
  const { mesh } = site;
  const next = random(seed * 71 + 13);
  const at = (margin: number): [number, number] => [x0 + margin + next() * (x1 - x0 - margin * 2), z0 + margin + next() * (z1 - z0 - margin * 2)];
  for (let i = 0; i < patches; i++) {
    const [x, z] = at(0.6);
    patch(mesh, x, y + 0.006, z, 1.1 + next() * 1.8, 0.9 + next() * 1.6, { color: blend(P.road, i % 2 ? P.roadDark : hex("#8a8272"), 0.75), skin: Skin.road, id: mesh.freshId() }, seed * 7 + i);
  }
  const [dark, edge] = [{ color: hex("#22343b"), id: mesh.freshId(), map: FINE_STROKES }, { color: hex("#9fb3ac"), id: mesh.freshId(), map: FINE_STROKES }] as const;
  for (let i = 0; i < cracks; i++) {
    const [x, z] = at(0.5);
    crack(mesh, [x, y + 0.018, z], next() * 6.28, 1.4 + next() * 2.6, dark, edge, seed * 3 + i);
  }
}

// ---------- The promenade ----------

function planter(site: Site, x0: number, x1: number, z0: number, z1: number, seed: number, trees: readonly (readonly [number, number, number])[]): void {
  const { mesh, stuff } = site;
  const next = random(seed * 19 + 1);
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  mesh.box(cx, 0, cz, w - 0.08, 0.44, d - 0.08, stuff.stone(seed));
  mesh.box(cx, 0.42, cz, w + 0.04, 0.13, d + 0.04, stuff.stoneLit(seed));
  for (let z = z0 + 0.5; z < z1 - 0.2; z += 0.98) for (const x of [x0 + 0.04, x1 - 0.04]) mesh.box(x, 0.05, z, 0.05, 0.34, 0.8, stuff.stoneLit(seed + Math.round(z)), "b");
  mesh.box(cx, 0.5, cz, w - 0.4, 0.09, d - 0.4, { color: hex("#3c4a3a"), id: mesh.freshId(), map: FINE_STROKES });
  for (let i = 0; i < 7; i++) bush(mesh, [x0 + 0.45 + next() * (w - 0.9), 0.72, z0 + 0.5 + next() * (d - 1)], 0.36 + next() * 0.2, 44, next);
  for (const [x, z, high] of trees) palm(mesh, x, 0.55, z, high, [-0.94, 0.3], seed * 3 + high * 7);
  site.shades.push({ x: cx, z: cz, hw: w / 2, hd: d / 2, high: 0.5 });
}

/** The bank he comes from: the road goes on into a town that has shut its windows. */
function bank({ mesh, stuff }: Site): void {
  flat(mesh, -34, 34, -34, -4, -0.02, { color: P.road, skin: Skin.road, id: mesh.freshId() });
  for (const s of [-1, 1]) flat(mesh, s > 0 ? 7 : -34, s > 0 ? 34 : -7, -8, -3.4, 0.08, { color: P.paving, skin: Skin.paving, id: mesh.freshId() });
  for (const s of [-1, 1]) mesh.box(s * 20.5, -4, -3.5, 27, 4.1, 0.6, stuff.stone(s + 2), "b");
  for (let x = 9; x < 33; x += 6) for (const s of [-1, 1]) {
    mesh.box(s * x, 0.1, -3.5, 0.5, 1.1, 0.66, stuff.stoneLit(x), "b");
    mesh.box(s * (x + 3), 0.1, -3.5, 5.5, 0.75, 0.4, stuff.stone(x), "b");
  }
  const next = random(77);
  for (const [x, wide, high] of [[-28, 11, 14], [-16.5, 10, 18], [-6.5, 7.5, 12], [6, 8, 15.5], [16, 10.5, 11], [28, 12, 17]] as const) {
    house(mesh, { at: [x, 0, -19.5 - (x % 3) * 0.4], faces: "+z", wide, high, deep: 9, tone: blend(hex("#4f7074"), hex("#927a62"), next()), seed: Math.round(x) + 40 });
  }
  for (const [x, z, high] of [[-11, -6.4, 7], [-18, -5.6, 8], [12, -6, 7.6], [22, -6.4, 6.6]] as const) palm(mesh, x, 0, z, high, [-0.9, 0.4], Math.abs(x));
}

/** Flagstones of two lengths in turn, each a little lighter or darker than the next, and some of them sunk where the wet stays. All flush. */
function slabs(mesh: PaintMesh, [x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number], seed: number): void {
  const next = random(seed);
  flat(mesh, x0, x1, z0, z1, 0.002, { color: hex("#2f4148"), skin: Skin.stone, id: 231 });
  const rows = Math.round((z1 - z0) / 0.78);
  const deep = (z1 - z0) / rows;
  for (let k = 0; k < rows; k++) {
    const [a, b] = [z0 + k * deep + 0.02, z0 + (k + 1) * deep - 0.02];
    for (let x = x0 - (k % 2) * 0.62, i = 0; x < x1 - 0.1; i++) {
      const to = x + (i % 2 ? 0.92 : 1.34) + (next() - 0.5) * 0.12;
      const [p, q] = [Math.max(x0, x) + 0.02, (x1 - to < 0.3 ? x1 : to) - 0.02];
      const tone = blend(P.paving, next() < 0.35 ? P.roadDark : next() < 0.4 ? hex("#8d8a74") : P.stone, 0.25 + next() * 0.35);
      if (q - p > 0.06) flat(mesh, p, q, a, b, 0.0035, { color: scale(tone, 0.86 + next() * 0.26), skin: Skin.stone, id: 1 + ((k * 67 + i * 41 + seed) % 253) });
      x = x1 - to < 0.3 ? x1 : to;
    }
  }
}
function promenade(site: Site): void {
  const { mesh, stuff } = site;
  // Paving, a border of pale slabs, and a compass that the town was once proud of.
  flat(mesh, -7, 7, -11, 13, 0, { color: P.paving, skin: Skin.paving, id: mesh.freshId() });
  flat(mesh, -4.2, 4.2, 13, 34.4, 0, { color: P.paving, skin: Skin.paving, id: mesh.freshId() });
  for (const s of [-1, 1]) {
    for (let z = 13; z < 34; z += 1.5) mesh.box(s * 4.6, 0, z + 0.75, 0.8, 0.02, 1.46, stuff.kerb(z * 2), "b");
    for (let z = -10.8; z < 13; z += 1.7) mesh.box(s * 6.65, 0, z + 0.85, 0.7, 0.02, 1.66, stuff.kerb(z * 3), "b");
  }
  slabs(mesh, [-6.3, 6.3], [-11, 13], 41);
  slabs(mesh, [-4.2, 4.2], [13.04, 34], 42);
  // Here the tram turned back: its rails begin at a kerb across the way.
  mesh.box(0, 0, 13, 8.4, 0.014, 0.3, stuff.kerb(4), "b");
  for (let z = 13.2; z < 33.9; z += 5.2) tramway(mesh, z, Math.min(34, z + 5.2));
  const ring = (r0: number, r1: number, look: Look, y: number, n = 32): void => {
    for (let i = 0; i < n; i++) {
      const at = (k: number, r: number): Vec3 => [Math.sin((k / n) * Math.PI * 2) * r, y, 6.5 + Math.cos((k / n) * Math.PI * 2) * r];
      mesh.quad(at(i, r1), at(i + 1, r1), at(i + 1, r0), at(i, r0), look, [0, 1, 0]);
    }
  };
  ring(2.9, 3.15, stuff.kerb(1), 0.014);
  ring(1.9, 2, stuff.kerb(2), 0.014);
  for (let i = 0; i < 8; i++) {
    const [a, long] = [(i / 8) * Math.PI * 2, i % 2 ? 1.8 : 2.8];
    const tip: Vec3 = [Math.sin(a) * long, 0.016, 6.5 + Math.cos(a) * long];
    for (const s of [-1, 1]) {
      const side: Vec3 = [Math.sin(a + s * 0.39) * 0.62, 0.016, 6.5 + Math.cos(a + s * 0.39) * 0.62];
      const look = s > 0 ? { color: hex("#a9b1a0"), id: 11, map: FINE_STROKES } : { color: hex("#4f6d70"), id: 12, map: FINE_STROKES };
      const up: Vec3 = [0, 1, 0];
      if (s > 0) mesh.tri([0, 0.016, 6.5], tip, side, up, up, up, look);
      else mesh.tri([0, 0.016, 6.5], side, tip, up, up, up, look);
    }
  }
  wear(site, -5, 5, -10, 33, 0, { cracks: 9, patches: 0, seed: 2 });

  // The quay under it, in big courses down to the river.
  for (let i = 0; i < 5; i++) {
    const [y, out] = [-0.62 * (i + 1), 0.05 + i * 0.05];
    const look = i > 1 ? { ...stuff.stoneDark(i), color: blend(P.stoneDark, P.moss, 0.4) } : stuff.stone(i + 1);
    mesh.box(0, y, 4.5, 14 + out * 2, 0.6, 17 + out * 2, look, "tb");
    mesh.box(0, y, 23.5, 10 + out * 2, 0.6, 21 + out * 2, { ...look, id: mesh.freshId() }, "tb");
  }
  mesh.box(0, -0.16, 4.5, 14.5, 0.14, 17.5, stuff.stoneLit(1), "");
  mesh.box(0, -0.16, 23.5, 10.5, 0.14, 21, stuff.stoneLit(2), "");
  // Old tyres and rings for boats that no longer come.
  for (const [x, z] of [[-7.2, 0], [-7.2, 9], [7.2, 5], [-5.2, 18], [-5.2, 26], [5.2, 21]] as const) mesh.lathe(x, -1.15, z, [[0.16, 0], [0.34, 0.06], [0.34, 0.3], [0.16, 0.36]], stuff.dark(z), 10);

  planter(site, -6.9, -4.6, 1, 6, 1, [[-5.8, 2.2, 6.2], [-5.6, 4.9, 7.4]]);
  planter(site, 4.9, 6.9, -1, 4, 2, [[5.9, 1.2, 7]]);
  planter(site, 4.9, 6.9, 7.5, 12, 3, [[6, 9.7, 6.6]]);
  bench(site, -6.5, 8.6);
  spyglass(site, -6.4, 11.6);

  railing(site.edge.mesh, site.edge.stuff, [-7, 0, -11], [-7, 0, 13], { seed: 1 });
  railing(site.edge.mesh, site.edge.stuff, [7, 0, 13], [7, 0, -11], { seed: 2, gone: [[0.32, 0.41]] });
  railing(site.edge.mesh, site.edge.stuff, [7, 0, -11], [-7, 0, -11], { seed: 3 });
  for (const s of [-1, 1]) {
    railing(site.edge.mesh, site.edge.stuff, [s * 7, 0, 13], [s * 5, 0, 13], { seed: 4 });
    railing(site.edge.mesh, site.edge.stuff, [s * 5, 0, 13], [s * 5, 0, 34], { seed: 5 + s });
  }
  buildQuay(site);
  // The street lamps; their glass and light belong to what changes.
  for (const { x, z } of LAMPS) lampPost(site.edge.mesh, x, 0, z, 3.84);
}
function bench({ mesh, stuff }: Site, x: number, z: number): void {
  for (const s of [-0.75, 0.75]) {
    strut(mesh, [x - 0.2, 0, z + s], [x - 0.24, 0.85, z + s], 0.06, 0.08, stuff.dark(1), [0, 0, 1]);
    strut(mesh, [x + 0.26, 0, z + s], [x + 0.24, 0.42, z + s], 0.06, 0.07, stuff.dark(1), [0, 0, 1]);
    strut(mesh, [x - 0.24, 0.42, z + s], [x + 0.28, 0.42, z + s], 0.06, 0.05, stuff.dark(2));
  }
  for (let i = 0; i < 4; i++) mesh.box(x - 0.15 + i * 0.13, 0.44, z, 0.11, 0.035, 1.9, stuff.plank(i * 2), "");
  for (let i = 0; i < 3; i++) mesh.box(x - 0.24, 0.52 + i * 0.13, z, 0.035, 0.1, 1.9, stuff.plank(i * 2 + 1), "");
  // Somebody has left an umbrella, turned inside out.
  mesh.wire([[x + 0.1, 0.5, z + 0.5], [x + 0.05, 0.53, z - 0.25]], 0.014, stuff.dark(3), 4);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh.twoSided([x + 0.05, 0.56, z - 0.25], [x + 0.05 + Math.cos(a) * 0.3, 0.58 + Math.sin(a) * 0.12 + 0.06, z - 0.62], [x + 0.05 + Math.cos(a + 0.7) * 0.3, 0.58 + Math.sin(a + 0.7) * 0.12 + 0.06, z - 0.62], [x + 0.05, 0.56, z - 0.25], { color: hex(i % 2 ? "#3a5f66" : "#2c474e"), id: 31 + (i % 2), map: FINE_STROKES });
  }
}
/** A coin telescope, still turned to the river. */
function spyglass({ mesh, stuff }: Site, x: number, z: number): void {
  mesh.lathe(x, 0, z, [[0.24, 0], [0.22, 0.08], [0.08, 0.16], [0.07, 1.05], [0.13, 1.1], [0.1, 1.2]], stuff.iron(1), 8);
  strut(mesh, [x + 0.3, 1.42, z - 0.1], [x - 0.34, 1.3, z + 0.12], 0.26, 0.22, stuff.lit(1));
  for (const s of [-0.07, 0.07]) mesh.bar([x - 0.34, 1.3, z + 0.12 + s], [x - 0.52, 1.27, z + 0.18 + s], 0.055, stuff.dark(1), 7);
}

// ---------- The iron bridge ----------

const NODES = [36, 42, 48, 54, 60, 66, 72] as const;
const [HIGH, FOOT, HEAD] = [6.5, 5.5, 4.95];
/** One bay of road between its beams, from z0 to z1. */
function road(site: Site, z0: number, z1: number, half = 5): void {
  const { mesh, stuff } = site;
  const walk = 4.35;
  flat(mesh, -walk, walk, z0, z1, 0, stuff.road(z0));
  for (const s of [-1, 1]) {
    for (let z = z0; z < z1 - 0.01; z += 1.5) mesh.box(s * (walk + half) / 2, 0, z + 0.75, half - walk, 0.035, 1.47, stuff.kerb(z * 2 + s), "b");
    girder(mesh, [s * (half + 0.12), -0.52, z0], [s * (half + 0.12), -0.52, z1], 0.34, 0.95, stuff.iron, z0);
    for (let z = z0 + 1; z < z1; z += 1) mesh.box(s * (half + 0.24), -0.94, z, 0.05, 0.84, 0.07, stuff.lit(z), "b");
    girder(mesh, [s * 1.8, -0.5, z0], [s * 1.8, -0.5, z1], 0.24, 0.6, stuff.dark, z0);
  }
  mesh.quad([-half, -0.2, z0], [half, -0.2, z0], [half, -0.2, z1], [-half, -0.2, z1], stuff.dark(2), [0, -1, 0]);
  tramway(mesh, z0, z1);
}
/** Two pairs of tram rails in a bed of setts, and a drain at each kerb. Nobody waits for a tram here any more. All of it is flush with the road. */
function tramway(mesh: PaintMesh, z0: number, z1: number): void {
  const next = random(Math.round(z0 * 3) + 700);
  const id = (k: number): number => 1 + ((k * 43 + 17) % 253);
  const [steel, groove, joint]: readonly [Look, Look, Look] = [{ color: hex("#9fb4b4"), map: FINE_STROKES, id: 5 }, { color: hex("#1f2f36"), map: FINE_STROKES, id: 6 }, { color: hex("#33474e"), skin: Skin.road, id: 7 }];
  for (const s of [-1, 1]) {
    const [x0, x1] = [s * 2.2 - 0.78, s * 2.2 + 0.78];
    flat(mesh, x0 - 0.06, x1 + 0.06, z0, z1, 0.004, joint);
    const rows = Math.round((z1 - z0) / 0.3);
    for (let k = 0; k < rows; k++) {
      const [a, b] = [z0 + ((z1 - z0) * k) / rows + 0.014, z0 + ((z1 - z0) * (k + 1)) / rows - 0.014];
      let x = x0 - (k % 2) * 0.13;
      while (x < x1 - 0.02) {
        const to = x + 0.24 + next() * 0.07;
        const tone = blend(blend(P.road, P.stone, 0.35 + next() * 0.4), P.roadDark, next() * 0.45);
        flat(mesh, Math.max(x0, x) + 0.012, Math.min(x1, to) - 0.012, a, b, 0.007, { color: tone, skin: Skin.stone, map: FINE_STROKES, id: id(k + Math.round(x * 9)) });
        x = to;
      }
    }
    for (const r of [-0.53, 0.53]) {
      flat(mesh, s * 2.2 + r - 0.045, s * 2.2 + r + 0.045, z0, z1, 0.0115, steel);
      flat(mesh, s * 2.2 + r - Math.sign(r) * 0.075 - 0.022, s * 2.2 + r - Math.sign(r) * 0.075 + 0.022, z0, z1, 0.0115, groove);
    }
    flat(mesh, s * 4.05 - 0.2, s * 4.05 + 0.2, z0 + 1.6, z0 + 2.3, 0.008, groove);
    for (let k = 0; k < 6; k++) flat(mesh, s * 4.05 - 0.18, s * 4.05 + 0.18, z0 + 1.64 + k * 0.11, z0 + 1.7 + k * 0.11, 0.013, { ...steel, color: hex("#5c7177") });
  }
}
const dashes = ({ mesh }: Site, z0: number, z1: number): void => {
  const next = random(Math.round(z0) + 5);
  const look: Look = { color: P.mark, id: mesh.freshId(), map: FINE_STROKES };
  for (let z = z0; z < z1 - 1.4; z += 3) {
    if (next() < 0.16) continue;
    const [a, b] = [next() * 0.35, next() * 0.35];
    flat(mesh, -0.13, 0.13, z + a * 0.6, z + 1.9 - b * 0.6, 0.026, look);
  }
};

function truss(site: Site): void {
  trusses(site);
  frames(site);
}
function trusses({ edge: { mesh, stuff } }: Site): void {
  for (const s of [-1, 1] as const) {
    const foot = (z: number): Vec3 => [s * FOOT, -0.1, z];
    const head = (z: number): Vec3 => [s * HEAD, HIGH, z];
    girder(mesh, foot(35.6), foot(72.4), 0.3, 0.42, stuff.iron, 1);
    laced(mesh, foot(36), head(42), 0.42, 0.5, stuff.lit, s);
    // On his right, where the river's guest has been, it is torn.
    const last = s < 0 ? 66 : 72;
    laced(mesh, head(41.8), head(last), 0.42, 0.52, stuff.iron, s + 2);
    for (const [i, z] of NODES.entries()) {
      if (i > 0) gusset(mesh, plus(foot(z), [s * -0.18, 0.18, 0]), 0.5, 0.05, stuff.lit(i), stuff.dark(1), s < 0 ? 1 : -1);
      if (i === 0 || (s < 0 && z === 66)) continue;
      const broken = z === 72;
      laced(mesh, foot(z), broken ? between(foot(z), head(z), 1) : head(z), 0.34, 0.36, stuff.iron, i, [0, 0, 1]);
      gusset(mesh, plus(head(z), [s * -0.24, -0.05, 0]), 0.52, 0.05, stuff.lit(i + 1), stuff.dark(1), s < 0 ? 1 : -1);
      // The last bay on his left stays open: there the way leads down to the barges.
      if (i === 1 || (s > 0 && z === 72)) continue;
      const [a, b] = i % 2 ? [foot(NODES[i - 1]!), head(z)] : [head(NODES[i - 1]!), foot(z)];
      girder(mesh, a, b, 0.2, 0.26, i % 3 ? stuff.iron : stuff.rust, i, [s, 0, 0]);
    }
    if (s > 0) continue;
    // A post that was bitten through, and what hangs from the chord.
    laced(mesh, foot(66), [s * 5.8, 2.3, 65.6], 0.34, 0.36, stuff.rust, 3, [0, 0, 1]);
    girder(mesh, head(66), [s * 5.6, 4.1, 67.8], 0.2, 0.24, stuff.rust, 2, [1, 0, 0]);
    girder(mesh, head(60), [s * 6.4, 2.6, 64.6], 0.2, 0.26, stuff.rust, 1, [1, 0, 0]);
    mesh.wire([[s * 5, HIGH, 65.8], [s * 5.1, 5.2, 66.4], [s * 5.05, 4.2, 66.2], [s * 5.2, 3.3, 66.5]], 0.035, stuff.dark(2), 4);
    laced(mesh, foot(72), [s * 6.3, 1.7, 73.4], 0.34, 0.36, stuff.rust, 1, [0, 0, 1]);
  }
}
function frames(site: Site): void {
  const { mesh, stuff } = site;
  // Frames over the road, one behind the other into the distance.
  for (const [i, z] of NODES.entries()) {
    if (i === 0 || z === 72) continue;
    const y = HIGH - 0.35;
    laced(mesh, [-HEAD, y, z], [HEAD, z === 66 ? y + 0.25 : y, z], 0.3, 0.66, i % 2 ? stuff.iron : stuff.lit, i);
    for (const s of [-1, 1]) strut(mesh, [s * (HEAD + 0.12), y - 1.5, z], [s * (HEAD - 1.5), y - 0.3, z], 0.16, 0.14, stuff.lit(i));
    if (z >= 60) continue;
    for (const s of [-1, 1]) strut(mesh, [s * HEAD, HIGH + 0.1, z], [-s * HEAD, HIGH + 0.1, NODES[i + 1]!], 0.12, 0.09, stuff.iron(i + s));
  }
  // Two stone towers at its beginning, with the bridge's name between them.
  for (const s of [-1, 1]) {
    const x = s * 6.05;
    mesh.box(x, -4, 35, 1.7, 4.1, 2.2, stuff.stoneDark(s + 1));
    for (let i = 0; i < 9; i++) mesh.box(x, 0.1 + i * 0.8, 35, 1.5 - (i % 2) * 0.06, 0.78, 1.7 - (i % 2) * 0.06, stuff.stone(i + s + 3), "b");
    mesh.box(x, 0.1, 35, 1.72, 0.35, 1.94, stuff.stoneLit(1));
    mesh.box(x, 7.3, 35, 1.9, 0.28, 2.1, stuff.stoneLit(2), "");
    mesh.box(x, 7.58, 35, 1.3, 0.4, 1.4, stuff.stone(2));
    mesh.lathe(x, 7.98, 35, [[0.5, 0], [0.42, 0.12], [0.16, 0.3], [0.12, 0.52]], stuff.dark(1), 8);
    // Its light belongs to what changes.
    mesh.lathe(x, 8.5, 35, [[0.05, 0], [0.3, 0.16], [0.36, 0.38], [0.26, 0.62], [0, 0.72]], { color: hex("#2d4a4c"), map: FINE_STROKES, id: mesh.freshId() }, 10);
    site.shades.push({ x, z: 35, hw: 0.75, hd: 0.85 });
  }
  laced(mesh, [-5.3, 5.9, 35], [5.3, 5.9, 35], 0.3, 0.8, stuff.iron, 1);
  mesh.box(0, 5.5, 34.78, 4.6, 0.8, 0.08, { color: hex("#24474c"), id: mesh.freshId(), map: FINE_STROKES }, "");
  for (const y of [5.47, 6.26]) mesh.box(0, y, 34.74, 4.75, 0.07, 0.1, stuff.lit(2), "");
  // Riveted letters that nobody can read any longer.
  const next = random(8);
  for (let x = -1.95; x < 2; x += 0.34 + next() * 0.12) {
    const look: Look = { color: P.cream, id: 41, map: FINE_STROKES };
    mesh.box(x, 5.68, 34.72, 0.06, 0.44, 0.03, look, "");
    if (next() < 0.7) mesh.box(x + 0.1, 5.68 + (next() < 0.5 ? 0.38 : 0.18), 34.72, 0.16, 0.06, 0.03, look, "");
    if (next() < 0.5) mesh.box(x + 0.17, 5.68, 34.72, 0.05, 0.44 * (0.5 + next() * 0.5), 0.03, look, "");
  }
}

const PAINTS = ["#a4785f", "#4a8a94", "#d0a032", "#8b9296", "#7a4648", "#c9bfa6", "#4c6f8c", "#5d7a62"] as const;
function cars(site: Site): void {
  const { mesh, stuff } = site;
  const next = random(24);
  CARS.forEach(({ x, z, hw, hd }, i) => {
    const heading = headingOf(CARS[i]!);
    car({ mesh } as TownScene, { x, z, heading }, PAINTS[i]!, i === 2);
    const [s, c] = [Math.sin(heading), Math.cos(heading)];
    const at = (side: number, y: number, along: number): Vec3 => [x + side * c + along * s, y, z - side * s + along * c];
    // Rust along the sills, and what the storm has thrown on them.
    const rust = tones(mesh, P.rust, { map: FINE_STROKES }, 0.3);
    for (let n = 0; n < 9; n++) {
      const [side, along] = [n % 2 ? 1 : -1, -1.8 + next() * 3.6];
      const [px, py, pz] = at(side * 0.838, 0.4 + next() * 0.32, along);
      mesh.turnedBox(px, py, pz, 0.012, 0.05 + next() * 0.13, 0.12 + next() * 0.34, heading, rust(n));
    }
    if (LOADED.has(i)) {
      // They were leaving: luggage under ropes.
      for (const [side, along, w, h, d, color] of [[-0.25, -0.5, 0.62, 0.24, 0.86, "#7c5b3e"], [0.32, -0.2, 0.48, 0.3, 0.6, "#8f4f42"], [0.28, -0.82, 0.5, 0.2, 0.5, "#5d7d74"], [-0.2, 0.18, 0.5, 0.18, 0.36, "#b9a97e"]] as const) {
        const [px, py, pz] = at(side, 1.44, along);
        mesh.turnedBox(px, py, pz, w, h, d, heading + (next() - 0.5) * 0.24, { color: hex(color), id: mesh.freshId(), map: FINE_STROKES });
        mesh.turnedBox(px, py + h * 0.4, pz, w + 0.02, 0.03, d + 0.02, heading, stuff.dark(1));
      }
      for (const along of [-0.75, -0.1]) mesh.wire([at(-0.62, 1.42, along), at(-0.3, 1.76, along), at(0.35, 1.78, along), at(0.62, 1.42, along)], 0.016, { color: P.rope, id: mesh.freshId() }, 4);
    }
    if (i === 3 || i === 5) {
      // A tarpaulin that the wind has half torn off.
      const cloth: Look = { color: i === 3 ? hex("#6d8a80") : hex("#9a7e58"), id: mesh.freshId(), map: FINE_STROKES, sway: ([, y]) => (y < 1.2 ? 0.12 : 0.03) };
      const rows = [[0.7, 1.0], [0.56, 1.46], [0, 1.5], [-0.58, 1.46], [-0.86, 0.95], [-1, 0.5]] as const;
      for (let n = 0; n < rows.length - 1; n++) for (let k = 0; k < 4; k++) {
        const p = (r: number, a: number): Vec3 => at(rows[r]![0], rows[r]![1] + 0.03 * Math.sin(a * 5 + r), -1.05 + a * 0.36 + (r > 3 ? 0.1 * Math.sin(a * 2.4) : 0));
        mesh.twoSided(p(n, k), p(n, k + 1), p(n + 1, k + 1), p(n + 1, k), cloth);
      }
    }
    if (i === 7) mesh.quad(at(0.5, 1.02, 0.86), at(-0.45, 1.04, 0.84), at(-0.4, 1.12, 0.76), at(0.44, 1.12, 0.76), { color: P.cream, id: mesh.freshId() });
    site.shades.push({ x, z, hw: hw - 0.1, hd: hd - 0.1, high: 1.3 });
  });
  // Doors, hubcaps and a child's shoe-box of things on the road, all along the edges.
  for (const [x, z, turn] of [[-4.2, 47.2, 0.4], [4.3, 45, 1.2], [4.4, 60, 0.3], [-4.4, 56.4, 2]] as const) {
    mesh.turnedBox(x, 0.03, z, 0.34, 0.05, 0.24, turn, stuff.plank(z));
    mesh.turnedBox(x + 0.2, 0.03, z + 0.4, 0.2, 0.06, 0.14, turn + 0.8, stuff.rust(z));
  }
}

/** What is left where a deck was torn: slabs that hang down, rods, and the ends of its beams. */
export function tornEdge(site: Site, x0: number, x1: number, z: number, y: number, out: 1 | -1, seed: number, along: "z" | "x" = "z"): void {
  const { mesh, stuff } = site;
  const next = random(seed * 37 + 5);
  const at = (a: number, h: number, o: number): Vec3 => (along === "z" ? [a, h, z + o * out] : [z + o * out, h, a]);
  const n = Math.round((x1 - x0) / 0.62);
  const top = stuff.road(seed);
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
    const [oa, ob, da, db] = [0.1 + next() * 0.7, 0.1 + next() * 0.7, 0.08 + next() * 0.35, 0.08 + next() * 0.35];
    mesh.twoSided(at(a, y, 0), at(b, y, 0), at(b, y - db, ob), at(a, y - da, oa), top);
    mesh.twoSided(at(a, y - da, oa), at(b, y - db, ob), at(b, y - db - 0.24, ob * 0.7), at(a, y - da - 0.24, oa * 0.7), stuff.stoneDark(i));
    if (next() < 0.7) {
      const long = 0.5 + next() * 1;
      mesh.wire([at(a, y - 0.14, 0), at(a + 0.05, y - 0.2 - da, oa + long * 0.5), at(a + (next() - 0.5) * 0.5, y - 0.5 - da - next() * 0.7, oa + long)], 0.018, stuff.rust(i), 4);
    }
  }
  for (const k of [0.04, 0.3, 0.7, 0.96]) {
    const a = x0 + (x1 - x0) * k;
    const long = 0.7 + next() * 1.7;
    girder(mesh, at(a, y - 0.52, -0.4), at(a + (next() - 0.5) * 0.7, y - 0.62 - next() * 0.9, long), 0.26, 0.6, k > 0.5 ? stuff.rust : stuff.iron, seed + Math.round(k * 9));
  }
}

/** Pieces of a truss that fell and stuck in the river. */
function fallen(site: Site, from: Vec3, to: Vec3, high: number, seed: number, panels = 4): void {
  const { mesh, stuff } = site;
  const next = random(seed * 23 + 9);
  const up: Vec3 = [0.12 * (next() - 0.5), 1, 0];
  const at = (k: number, h: number): Vec3 => plus(between(from, to, k), up, h);
  laced(mesh, at(0, 0), at(1, 0), 0.34, 0.42, stuff.rust, seed);
  laced(mesh, at(0.12, high), at(0.94, high * 0.9), 0.34, 0.42, stuff.iron, seed + 1);
  for (let i = 0; i <= panels; i++) {
    const k = i / panels;
    if (i < panels) girder(mesh, at(k, i % 2 ? high * 0.95 : 0), at((i + 1) / panels, i % 2 ? 0 : high * 0.95), 0.18, 0.22, i % 3 ? stuff.rust : stuff.iron, i, [1, 0, 0]);
    if (i > 0 && next() < 0.8) girder(mesh, at(k, 0), at(k * 0.97 + 0.01, high * 0.92), 0.18, 0.2, stuff.iron, i, [1, 0, 0]);
  }
}

function gap(site: Site): void {
  const { mesh, stuff } = site;
  tornEdge(site, -4.9, 4.9, 72, 0, 1, 3);
  tornEdge(site, -4.9, 4.9, 93.2, 0, -1, 5);
  pier(mesh, stuff, 0, 69.6, -1.05, 4.7, 1.1, "x", 2);
  pier(mesh, stuff, 0, 54, -1.05, 4.9, 1.1, "x", 1);
  pier(mesh, stuff, 0, 37, -1.05, 4.9, 1.1, "x", 3);
  pier(mesh, stuff, 0, 96, -1.05, 4.7, 1.1, "x", 4);
  // The one that carries the tipping girder, with the roller it lies on.
  pier(mesh, stuff, 0.6, 86.4, -1.35, 0.9, 0.75, "x", 5);
  mesh.box(0.6, -1.15, 86.4, 1.7, 0.18, 0.9, stuff.dark(1), "");
  mesh.bar([-0.35, -0.85, 86.4], [1.55, -0.85, 86.4], 0.2, stuff.lit(1), 10);
  // What was the next span: down on the left, upside down on the right.
  fallen(site, [5.6, -0.1, 73], [6.6, -3.2, 85.5], 4.6, 3, 5);
  fallen(site, [-5.8, -2.8, 74.5], [-9.6, 1.5, 83], 3.2, 5, 4);
  fallen(site, [7.6, -3, 88], [5.7, 1.4, 93.6], 2.6, 7, 3);
  for (const [a, b] of [[[-3.6, -2.6, 82], [-5.2, 2.4, 80.6]], [[3.4, -2.8, 79.4], [2.6, 0.2, 76.6]], [[-3, -2.8, 88], [-5.4, 0.9, 90.8]], [[4.2, -2.6, 90.4], [3.2, -0.4, 88.6]]] as const) {
    if (Math.round(a[2]) % 2) girder(mesh, a, b, 0.3, 0.4, stuff.rust, 1);
    else laced(mesh, a, b, 0.34, 0.5, stuff.rust, Math.round(a[2]), [0.4, 0, 1]);
  }
  // The chords reach out over the gap, and the hanging girder is tied to them.
  for (const s of [-1, 1]) {
    const x = s * HEAD;
    laced(mesh, [x, HIGH, s < 0 ? 65 : 71.6], [s * 4.3, 10.4, 80.6], 0.42, 0.52, stuff.iron, s + 3);
    strut(mesh, [s * 5.2, 3.4, 71.9], [s * 4.6, 8.5, 76.4], 0.2, 0.22, stuff.lit(2));
    mesh.wire([[s * 4.3, 10.2, 80.5], [s * 4.35, 8.8, 80.7], [s * 4.2, 7.4, 80.5], [s * 4.5, 6.3, 80.8]], 0.035, stuff.dark(1), 4);
  }
  for (const [z, y] of [[79.4, 9.85]] as const) girder(mesh, [-4.6, y, z], [4.6, y, z], 0.3, 0.42, stuff.iron, Math.round(z));

  // Behind the gap: a yard before the swinging bridge.
  const { x: hx, z: hz } = HUB;
  const [half, z0] = [5, 93.2];
  const n = 14;
  const end = (x: number): number => hz - Math.sqrt((SPAN.rim + 0.05) ** 2 - (x - hx) ** 2);
  for (let i = 0; i < n; i++) {
    const [a, b] = [-half + (2 * half * i) / n, -half + (2 * half * (i + 1)) / n];
    mesh.quad([a, 0, end(a)], [b, 0, end(b)], [b, 0, z0], [a, 0, z0], stuff.road(3), [0, 1, 0]);
    // An iron lip along the round end.
    const lip = 0.34;
    mesh.quad([a, 0.02, end(a)], [b, 0.02, end(b)], [b, 0.02, end(b) - lip], [a, 0.02, end(a) - lip], stuff.lit(i), [0, 1, 0]);
    mesh.quad([a, -0.8, end(a)], [b, -0.8, end(b)], [b, 0.02, end(b)], [a, 0.02, end(a)], stuff.iron(i));
  }
  for (const s of [-1, 1]) {
    girder(mesh, [s * 5.12, -0.52, 93], [s * 5.12, -0.52, 104], 0.34, 0.95, stuff.iron, s);
    for (let z = 94; z < 104; z += 1) mesh.box(s * 5.24, -0.94, z, 0.05, 0.84, 0.07, stuff.lit(z), "b");
    for (let z = 93.5; z < 103.5; z += 1.5) mesh.box(s * 4.68, 0, z + 0.75, 0.64, 0.035, 1.47, stuff.kerb(z), "b");
    railing(site.edge.mesh, site.edge.stuff, [s * 5, 0, 104], [s * 4.2, 0, 104], { seed: 3, every: 0.8 });
  }
  mesh.quad([-5, -0.3, 93.2], [5, -0.3, 93.2], [5, -0.3, 103.4], [-5, -0.3, 103.4], stuff.dark(1), [0, -1, 0]);
  railing(site.edge.mesh, site.edge.stuff, [-5, 0, 95.5], [-5, 0, 104], { seed: 31 });
  railing(site.edge.mesh, site.edge.stuff, [5, 0, 93.4], [5, 0, 104], { seed: 32, gone: [[0.5, 0.7]] });
  dashes(site, 94.5, 103);
  wear(site, -4, 4, 94, 102.6, 0, { cracks: 5, patches: 2, seed: 9 });
  // Its post stands beyond the girder that leads past here.
  roadLamp(site.edge.mesh, site.edge.stuff, 7.95, -0.9, 98.5, 3.6, 6.4, false);
  signal(site, -5.95, 101.4);
}
/** The bell and the board that once stopped the traffic for ships. */
function signal({ mesh, stuff }: Site, x: number, z: number): void {
  strut(mesh, [x + 0.8, -0.5, z], [x - 0.3, -0.5, z], 0.6, 0.14, stuff.iron(1));
  mesh.lathe(x, -0.45, z, [[0.2, 0], [0.2, 0.4], [0.08, 0.5], [0.07, 3.9], [0.12, 3.95], [0, 4.2]], stuff.iron(2), 8);
  mesh.lathe(x, 2.9, z, [[0.3, 0], [0.26, 0.1], [0.2, 0.3], [0.07, 0.42]], { color: hex("#93803f"), id: mesh.freshId(), map: FINE_STROKES }, 10);
  for (const s of [-1, 1]) strut(mesh, [x - 0.42, 1.95 + s * 0.38, z], [x + 0.42, 1.95 - s * 0.38, z], 0.05, 0.17, { color: P.cream, id: mesh.freshId(), map: FINE_STROKES }, [0, 0, 1]);
}

export function buildRoad(site: Site): void {
  const { mesh, stuff } = site;
  bank(site);
  promenade(site);
  for (let z = 34; z < 72; z += 6) road(site, z, Math.min(72, z + 6));
  for (let z = 40; z < 72; z += 6) {
    // Joints that rattled under every wheel.
    mesh.box(0, 0, z, 8.7, 0.02, 0.3, stuff.lit(z), "b");
    for (let x = -4.2; x < 4.3; x += 0.42) mesh.box(x, 0.012, z, 0.2, 0.016, 0.34, stuff.dark(1), "b");
  }
  dashes(site, 36, 71);
  wear(site, -4.2, 4.2, 35.5, 71, 0, { cracks: 13, patches: 6, seed: 5 });
  railing(site.edge.mesh, site.edge.stuff, [5, 0, 34], [5, 0, 72], { seed: 21, gone: [[0.915, 1.1]] });
  railing(site.edge.mesh, site.edge.stuff, [-5, 0, 34], [-5, 0, 72], { seed: 22, gone: [[0.78, 0.86]] });
  truss(site);
  cars(site);
  gap(site);
  for (const { s, z } of ROAD_LAMPS) roadLamp(site.edge.mesh, site.edge.stuff, s * 6.25, -0.95, z, s * 3.1, 6.35, false);
  roadLamp(site.edge.mesh, site.edge.stuff, -6.25, -0.95, 63, -3.1, 6.35, false);
}
/** The lamps of the bridge that still burn, and on which side: their glass is dark here, and lit by what changes. */
export const ROAD_LAMPS = [{ s: 1, z: 39 }, { s: -1, z: 45 }, { s: 1, z: 57 }, { s: 1, z: 69 }] as const;
/** The light of such a lamp, and of one of the two on the towers. */
export const roadLight = ({ s, z }: { s: number; z: number }): Vec3 => [s * 3.1, 5.3, z];
export const towerLight = (s: number): Vec3 => [s * 6.05, 8.86, 35];
