import { type BARGE as Barge, COAL_BARGE, COAL_POSE, THIRD_BARGE, WINCH_BARGE, WINCH_POSE } from "../../../src/levels/places/bridge-barges";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { girder, laced, P, planks, railing, strut, type Stuff, stuffOf, tones } from "./bridge-iron";
import { bollard, cageLamp, cask, chain, plates } from "./bridge-parts";
import type { Site } from "./bridge-road";

/** The three barges, each modelled about the place that carries it, with its deck at the height of `BARGE.y`, and the way down to them. */

const DECK: (typeof Barge)["y"] = -0.9;
interface Edges { x0: number; x1: number; z0: number; z1: number }

/** Iron hull with a planked deck, coaming, tyres and a painted band; its ends are cut off slantwise. `long` tells along which axis it lies. */
function hull(mesh: PaintMesh, stuff: Stuff, { x0, x1, z0, z1 }: Edges, long: "x" | "z", paint: string, seed: number): void {
  const [a0, a1, b0, b1] = long === "x" ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const at = (a: number, y: number, b: number): Vec3 => (long === "x" ? [a, y, b] : [b, y, a]);
  const low = DECK - 1.55;
  const [skin, band] = [tones(mesh, blend(P.ironDark, P.rust, 0.42), { map: FINE_STROKES }, 0.28), tones(mesh, hex(paint), { map: FINE_STROKES }, 0.2)];
  const columns = Math.round((a1 - a0) / 1.3);
  for (const b of [b0, b1]) {
    plates(mesh, (u, v) => at(a0 + 0.9 * (1 - v) + (a1 - a0 - 1.8 * (1 - v)) * u, low + (DECK - 0.36 - low) * v, b), columns, 2, skin, { rivet: stuff.rust(2), seed });
    plates(mesh, (u, v) => at(a0 + (a1 - a0) * u, DECK - 0.36 + 0.36 * v, b), columns, 1, band, { seed: seed + 3 });
  }
  for (const [a, e] of [[a0, 1], [a1, -1]] as const) {
    plates(mesh, (u, v) => at(a + e * 0.9 * (1 - v), low + (DECK - 0.36 - low) * v, b0 + (b1 - b0) * u), 6, 2, skin, { rivet: stuff.rust(1), seed: seed + 5 });
    plates(mesh, (u, v) => at(a, DECK - 0.36 + 0.36 * v, b0 + (b1 - b0) * u), 6, 1, band, { seed: seed + 7 });
  }
  planks(mesh, stuff, x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05, DECK + 0.012, long, { wide: 0.36, thick: 0.08, seed: seed * 3, ragged: 0.04 });
  // A low edge of iron all round, open where one leaps.
  for (const b of [b0 + 0.07, b1 - 0.07]) girder(mesh, at(a0, DECK + 0.03, b), at(a1, DECK + 0.03, b), 0.14, 0.16, stuff.lit, seed);
  for (const a of [a0 + 0.06, a1 - 0.06]) strut(mesh, at(a, DECK + 0.02, b0), at(a, DECK + 0.02, b1), 0.12, 0.05, { color: P.mark, id: mesh.freshId(), map: FINE_STROKES });
  for (let i = 0; i < 4; i++) for (const [b, e] of [[b0, -1], [b1, 1]] as const) {
    const a = a0 + ((i + 0.6) * (a1 - a0)) / 4.2;
    const ring = Array.from({ length: 9 }, (_, k): Vec3 => at(a + Math.cos((k / 8) * Math.PI * 2) * 0.32, DECK - 0.5 + Math.sin((k / 8) * Math.PI * 2) * 0.32, b + e * 0.12));
    mesh.wire(ring, 0.11, stuff.dark(i), 6);
  }
}
const carried = (x: number, z: number, build: (mesh: PaintMesh, stuff: Stuff) => void): PaintMesh => {
  const mesh = new PaintMesh();
  build(mesh, stuffOf(mesh));
  for (let i = 0; i < mesh.data.length; i += 14) {
    mesh.data[i]! -= x;
    mesh.data[i + 2]! -= z;
  }
  return mesh;
};
/** A heap of coal in a frame of boards: lumps on a slope that goes up to its middle. */
function coal(mesh: PaintMesh, stuff: Stuff, { x0, x1, z0, z1 }: Edges, high: number, seed: number): void {
  const next = random(seed);
  const black: readonly Look[] = ["#1d2a30", "#27363c", "#18232a", "#33454a"].map((color) => ({ color: hex(color), map: FINE_STROKES, id: mesh.freshId() }));
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];
  const top = (x: number, z: number): number => high * Math.min(1, 1.35 - 0.95 * Math.max(Math.abs(x - cx) / w, Math.abs(z - cz) / d));
  plates(mesh, (u, v) => { const [x, z] = [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v]; return [x, DECK + top(x, z), z]; }, 10, 5, (n) => black[Math.abs(n) % 4]!, { seed });
  for (let i = 0; i < 120; i++) {
    const [x, z] = [x0 + 0.1 + next() * (x1 - x0 - 0.2), z0 + 0.1 + next() * (z1 - z0 - 0.2)];
    const size = 0.12 + next() * 0.24;
    mesh.turnedBox(x, DECK + top(x, z) - size * 0.3, z, size, size * 0.8, size * 0.9, next() * 3, black[i % 4]!);
  }
  for (const z of [z0, z1]) for (let k = 0; k < 2; k++) mesh.box(cx, DECK + k * 0.27, z, x1 - x0, 0.25, 0.07, stuff.plank(k + seed), "b");
  for (const x of [x0, x1]) for (let k = 0; k < 2; k++) mesh.box(x, DECK + k * 0.27, cz, 0.07, 0.25, z1 - z0, stuff.plank(k + seed + 3), "b");
}

/** Barge 1: coal, a shovel left standing in it, and a lamp on a stick at the place where one leaps. */
export const coalMesh = (): PaintMesh => carried(COAL_POSE.x, COAL_POSE.z, (mesh, stuff) => {
  hull(mesh, stuff, COAL_BARGE, "x", "#3f6a66", 3);
  coal(mesh, stuff, { x0: 15.2, x1: 21.6, z0: 72, z1: 74.3 }, 1.35, 5);
  coal(mesh, stuff, { x0: 16.4, x1: 21.4, z0: 65.7, z1: 67.6 }, 1.2, 8);
  bollard(mesh, 26.9, DECK, 73.4, stuff.dark(1));
  strut(mesh, [18.4, 0.1, 73.1], [18.8, 1.4, 72.7], 0.04, 0.05, stuff.plank(4));
  mesh.turnedBox(18.36, 0.02, 73.14, 0.28, 0.36, 0.05, 0.4, stuff.iron(2));
  for (const x of [23.3, 26.9]) strut(mesh, [x, DECK, 65.8], [x, DECK + 1.9, 65.8], 0.07, 0.07, stuff.iron(1));
  cageLamp(mesh, 26.9, DECK + 1.9, 65.8, 0.34, stuff.dark(1));
  cageLamp(mesh, 23.3, DECK + 1.9, 65.8, 0.34, stuff.dark(1));
  for (let i = 0; i < 4; i++) mesh.lathe(23.4, DECK + i * 0.08, 72.6, [[0.34, 0.02], [0.52, 0], [0.55, 0.04], [0.52, 0.08], [0.34, 0.06]], { color: scale(P.rope, 0.8 + (i % 2) * 0.2), map: FINE_STROKES, id: mesh.freshId() }, 12);
});
/** Barge 2: the winch house in its middle, with its drum and hawser, crates, and the mast that lights the fight. */
export const winchMesh = (): PaintMesh => carried(WINCH_POSE.x, WINCH_POSE.z, (mesh, stuff) => {
  hull(mesh, stuff, WINCH_BARGE, "z", "#8a4a38", 6);
  const [x0, x1, z0, z1, high] = [22.2, 25.4, 51.6, 55.2, 2.5];
  const boards = tones(mesh, hex("#58787a"), { map: FINE_STROKES }, 0.18, 6);
  const next = random(12);
  for (let z = z0; z < z1 - 0.05; z += 0.3) for (const [x, e] of [[x0, -1], [x1, 1]] as const) {
    const window = z > 52.5 && z < 53.9;
    mesh.box(x + e * 0.02, DECK, z + 0.15, 0.08, window ? 1.05 : high, 0.29, boards(Math.floor(next() * 6)), "b");
    if (window) mesh.box(x + e * 0.02, DECK + 1.75, z + 0.15, 0.08, high - 1.75, 0.29, boards(Math.floor(next() * 6)), "");
  }
  for (let x = x0; x < x1 - 0.05; x += 0.32) for (const [z, e] of [[z0, -1], [z1, 1]] as const) mesh.box(x + 0.16, DECK, z + e * 0.02, 0.31, high, 0.08, boards(Math.floor(next() * 6)), "b");
  // A lit window on each side, with somebody's shadow of a coat in it.
  for (const [x, e] of [[x0, -1], [x1, 1]] as const) {
    mesh.box(x, DECK + 1.05, 53.25, 0.04, 0.7, 1.4, { color: P.window, glow: 1.5, map: FINE_STROKES, id: mesh.freshId() }, "");
    for (const z of [52.6, 53.25, 53.9]) mesh.box(x + e * 0.05, DECK + 1.05, z, 0.06, 0.7, 0.06, stuff.plank(1), "");
  }
  mesh.box((x0 + x1) / 2, DECK + high, (z0 + z1) / 2, x1 - x0 + 0.5, 0.12, z1 - z0 + 0.5, stuff.dark(2), "");
  for (let x = x0 - 0.1; x < x1 + 0.2; x += 0.42) mesh.box(x, DECK + high + 0.12, (z0 + z1) / 2, 0.06, 0.05, z1 - z0 + 0.46, stuff.rust(x * 3), "b");
  mesh.lathe(24.8, DECK + high + 0.1, 54.4, [[0.14, 0], [0.13, 0.8], [0.22, 0.84], [0.05, 1.02]], stuff.dark(1), 8);
  // The winch at its northern wall, and its hawser over the deck.
  mesh.bar([22.9, DECK + 0.55, 56], [24.8, DECK + 0.55, 56], 0.34, stuff.rust(1), 10);
  for (const x of [22.8, 24.9]) mesh.box(x, DECK, 56, 0.12, 0.98, 0.8, stuff.iron(1), "b");
  mesh.wire([[23.4, DECK + 0.3, 56.3], [22.6, DECK + 0.06, 57.4], [21.2, DECK + 0.05, 59.4], [20.7, DECK + 0.4, 60.5]], 0.045, { color: P.rope, map: FINE_STROKES, id: mesh.freshId() }, 5);
  for (const [x, z] of [[20.6, 60.6], [20.6, 47], [28.6, 46.4]] as const) bollard(mesh, x, DECK, z, stuff.dark(2));
  for (const [cx, cz, size, y] of [[20.8, 57.1, 1.36, 1.05], [28, 60.5, 1.5, 0.98]] as const) {
    mesh.box(cx, DECK, cz, size, y, size, stuff.plank(3), "b");
    for (const s of [-1, 1]) for (const e of [-1, 1]) mesh.box(cx + (s * size) / 2, DECK, cz + (e * size) / 2, 0.12, y + 0.04, 0.12, stuff.plank(6), "b");
    for (const s of [-1, 1]) strut(mesh, [cx - size / 2, DECK + 0.1, cz + s * (size / 2 + 0.02)], [cx + size / 2, DECK + y - 0.1, cz + s * (size / 2 + 0.02)], 0.03, 0.12, stuff.plank(1), [0, 1, 0]);
  }
  cask(mesh, stuff, [28.6, DECK, 57.6], [28.6, DECK + 0.95, 57.6], 0.36);
  // Two short masts with a lamp each: one is always in the light, and always has something behind which he can stand.
  for (const [x, z] of [[22, 50.9], [25.6, 56]] as const) {
    strut(mesh, [x, DECK, z], [x, DECK + 3.5, z], 0.12, 0.12, stuff.plank(5));
    strut(mesh, [x, DECK + 3.35, z], [x + 0.6, DECK + 3.35, z], 0.06, 0.07, stuff.iron(1));
    cageLamp(mesh, x + 0.55, DECK + 2.85, z, 0.4, stuff.dark(1));
  }
});
/** Barge 3: empty but for the casks that will break loose, lashed at the bow under a torn cover. Its bow is towards -z. */
export const thirdMesh = (): PaintMesh => {
  const [cx, cz] = [(THIRD_BARGE.x0 + THIRD_BARGE.x1) / 2, (THIRD_BARGE.z0 + THIRD_BARGE.z1) / 2];
  const mesh = carried(cx, cz, (into, stuff) => {
    hull(into, stuff, THIRD_BARGE, "z", "#a9803c", 9);
    // Cleats across the deck: something to climb by when it stands on end.
    for (let z = THIRD_BARGE.z0 + 1.4; z < THIRD_BARGE.z1 - 0.5; z += 1.3) into.box(cx, DECK, z, 5.6, 0.035, 0.1, stuff.plank(z), "b");
    for (const [x, z] of [[21.2, 27.4], [21.2, 28.3], [26.8, 27.3], [26.8, 28.2]] as const) cask(into, stuff, [x, DECK, z], [x, DECK + 0.95, z], 0.36);
    strut(into, [26.9, DECK, 40.6], [26.9, DECK + 1.6, 40.6], 0.08, 0.08, stuff.iron(1));
    cageLamp(into, 26.9, DECK + 1.6, 40.6, 0.32, stuff.dark(1));
    chain(into, [21, DECK + 0.05, 40.9], [21.2, DECK + 0.05, 36], 0, stuff.rust(1), 0.16);
  });
  for (let i = 1; i < mesh.data.length; i += 14) mesh.data[i]! -= DECK;
  return mesh;
};
/** A cask on its side, about its middle. */
export const caskMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  cask(mesh, stuffOf(mesh), [-0.52, 0, 0], [0.52, 0, 0], 0.42);
  return mesh;
};
/** The piece of railing that the last wave tears off, about its foot in the middle. */
export const riverRailMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  railing(mesh, stuffOf(mesh), [0, 0, -1.7], [0, 0, 1.7], { every: 1.1, seed: 77 });
  return mesh;
};

/** What stands still: the plank way down from the road, and mooring piles between the barges. */
export function buildFerries({ mesh, stuff, lamps, halos }: Site): void {
  const [x0, x1, z0, z1, drop] = [4.95, 13.2, 68.6, 72, 0.9];
  const y = (x: number): number => -(drop * (x - x0)) / (x1 - x0);
  const next = random(31);
  // The deck of the next span hangs down here: its road plates, with planks laid over the holes.
  for (let x = x0; x < x1 - 0.1; x += 0.42) {
    const [a, b] = [next() * 0.14, next() * 0.14];
    mesh.quad([x, y(x) + 0.01, z1 - a], [x + 0.39, y(x + 0.39) + 0.01, z1 - a], [x + 0.39, y(x + 0.39) + 0.01, z0 + b], [x, y(x) + 0.01, z0 + b], stuff.plank(Math.floor(next() * 7)));
  }
  for (const z of [z0 + 0.1, z1 - 0.1]) girder(mesh, [x0 - 0.3, y(x0) - 0.28, z], [x1, y(x1) - 0.28, z], 0.24, 0.5, stuff.rust, 2);
  for (const x of [6.4, 9.6, 12.6]) strut(mesh, [x, y(x) - 0.3, z0], [x, y(x) - 0.3, z1], 0.16, 0.22, stuff.iron(x));
  for (const z of [z0, z1]) {
    laced(mesh, [9.4, -4, z], [9.4, y(9.4) - 0.4, z], 0.26, 0.4, stuff.rust, 1, [0, 0, 1]);
    for (const x of [6, 9, 12]) strut(mesh, [x, y(x), z], [x, y(x) + 1.05, z], 0.08, 0.08, stuff.plank(x));
    mesh.wire([[4.9, 1.1, z], [6, 0.92, z], [7.5, 0.66, z], [9, 0.62, z], [10.5, 0.36, z], [12, 0.33, z]], 0.035, { color: P.rope, map: FINE_STROKES, id: mesh.freshId() }, 5);
  }
  const light = cageLamp(mesh, 12, y(12) + 1.08, z0, 0.34, stuff.dark(1));
  halos.push({ at: light, size: 0.6 });
  // Piles in threes, tied at their heads. The barges lie between them.
  for (const [x, z] of [[29.3, 64], [18.2, 63.6], [31, 52], [18.2, 49.5], [28.8, 42.8], [19, 42.6], [29, 33], [18.8, 30.5]] as const) {
    for (const [dx, dz] of [[0, 0], [0.42, 0.16], [0.14, 0.46]] as const) mesh.bar([x + dx * 1.4, -4, z + dz * 1.4], [x + dx, 0.75 + next() * 0.5, z + dz], 0.19, stuff.plank(Math.round(x + dx * 9)), 8);
    mesh.lathe(x + 0.18, 0.2, z + 0.2, [[0.44, 0], [0.5, 0.06], [0.44, 0.2]], stuff.dark(1), 9);
  }
  lamps.push(glim(...light, "#ffbe70", 0.8, 7), glim(25, 1.2, 65.8, "#ffc070", 1.1, 8), glim(22.6, 2.2, 50.9, "#ffc070", 1.15, 8.5), glim(26.2, 2.2, 56, "#ffc070", 1.05, 8), glim(24, 0.6, 53.3, "#ff9f50", 0.5, 5), glim(26.9, 1, 40.6, "#ffbe70", 0.95, 8));
}
/** Where lamps hang on what moves, told from the place that carries it: 1 and 2 are barges, 3 is the third. */
export const FERRY_LAMPS: readonly { on: 1 | 2 | 3; at: Vec3 }[] = [
  { on: 1, at: [26.9 - COAL_POSE.x, DECK + 2.07, 65.8 - COAL_POSE.z] }, { on: 1, at: [23.3 - COAL_POSE.x, DECK + 2.07, 65.8 - COAL_POSE.z] },
  { on: 2, at: [22.55 - WINCH_POSE.x, DECK + 3.05, 50.9 - WINCH_POSE.z] }, { on: 2, at: [26.15 - WINCH_POSE.x, DECK + 3.05, 56 - WINCH_POSE.z] },
  { on: 3, at: [26.9 - 24, 1.76, 40.6 - 33.95] },
];
