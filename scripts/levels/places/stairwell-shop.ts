import { DEG, SHOP, Y } from "../../../src/levels/places/stairwell-plan";
import { FINE_STROKES, hex, type Look, scale, Skin } from "../../../src/ui/campaign/town/mesh";
import { candles, chain, cog, disc, type Frame, frameAt, hoop, P, planeOf, type Site, solid, stroke, TONE } from "./stairwell-kit";

/** On the landing behind the gap somebody has built the Winders: his bench is still there, and two that he never finished. */

const wood = (k = 1, tone = TONE.wood): Look => ({ color: scale(tone, k), skin: Skin.wood });
const metal = (tone: Look["color"], k = 1): Look => ({ color: scale(tone, k), map: FINE_STROKES });
/** Nobody has polished these, so that no one takes them for the living ones. */
const DULL = scale(TONE.brass, 0.46);
const PLUM = hex("#4b2743");

/** A helmet with a dark slit; it looks along -z. */
function helmet({ mesh }: Site, f: Frame, x: number, y: number, z: number): void {
  const [hx, hy, hz] = f.at(x, y, z);
  mesh.lathe(hx, hy, hz, [[0.165, 0], [0.165, 0.035], [0.145, 0.05], [0.145, 0.2], [0.115, 0.29], [0.05, 0.345], [0, 0.355]], metal(DULL, 1.1), 10);
  f.box(x, y + 0.13, z - 0.138, 0.2, 0.04, 0.03, { color: TONE.ink });
}
/** A breast like a drum with its wheels bare, the middle of it at a place; it looks along -z. */
function breast({ mesh, next }: Site, f: Frame, x: number, y: number, z: number, wheels = 3): void {
  const plane = planeOf(f.at(x, y, z), f.way(-1, 0, 0), [0, 1, 0]);
  hoop(mesh, plane, 0.24, 0.4, -0.16, 0.1, { color: PLUM, map: FINE_STROKES }, 12, { bevel: 0.03 });
  for (const [r0, r1] of [[0.225, 0.26], [0.375, 0.42]] as const) hoop(mesh, plane, r0, r1, -0.17, 0.13, metal(DULL), 12, { bevel: 0.015 });
  disc(mesh, plane, 0, 0.25, -0.08, { color: hex("#17111a") }, 12);
  for (const [cx, cy, r] of ([[-0.05, 0.1, 0.12], [0.09, -0.04, 0.09], [-0.07, -0.11, 0.1]] as const).slice(0, wheels)) {
    cog(mesh, planeOf(f.at(x - cx, y + cy, z - 0.04 - next() * 0.03), plane.u, plane.v), { teeth: 9, r, tall: r * 0.32, rim: r * 0.5, thick: 0.03, spokes: 4, hub: r * 0.28, first: next(), tone: scale(TONE.brass, 0.85) });
  }
}
/** The black hand that they fight with, from its joint to its point. */
function blade({ mesh }: Site, f: Frame, from: readonly [number, number, number], to: readonly [number, number, number]): void {
  const iron = metal(TONE.iron, 0.8);
  const at = (k: number): [number, number, number] => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
  f.bar(at(0), at(0.68), 0.022, iron, 5);
  const [a, b] = [at(0.66), at(0.76)];
  const flat = Math.abs(to[1] - from[1]) > 0.3;
  const side = (p: readonly [number, number, number], w: number, d: number) => (flat ? f.at(p[0] + w, p[1], p[2] + d) : f.at(p[0], p[1] + d, p[2] + w));
  const four = (p: readonly [number, number, number], w: number) => [side(p, -w, -0.018), side(p, w, -0.018), side(p, w, 0.018), side(p, -w, 0.018)] as const;
  solid(mesh, four(a, 0.025), four(b, 0.07), iron);
  solid(mesh, four(b, 0.07), four(at(1), 0.004), iron);
}
function leg({ mesh }: Site, f: Frame, x: number, y: number, z: number): void {
  const [lx, ly, lz] = f.at(x, y, z);
  mesh.lathe(lx, ly, lz, [[0.02, 0], [0.05, 0.06], [0.03, 0.34], [0.045, 0.4], [0.065, 0.45], [0.045, 0.51], [0.035, 0.56], [0.075, 0.92], [0.02, 0.96]], metal(DULL), 7);
}

function rack(site: Site): void {
  const { mesh } = site;
  const { deg } = SHOP.rack;
  const f = frameAt(mesh, ...P(15, deg, Y.landing), deg * DEG);
  const iron = metal(TONE.ironLit);
  f.bar([-1.05, 2.42, -0.42], [1.05, 2.42, -0.42], 0.045, iron, 6);
  for (const x of [-0.95, 0.95]) {
    f.bar([x, 2.42, -0.5], [x, 2.5, 0], 0.026, iron, 5);
    f.bar([x, 2.4, -0.4], [x, 2.05, 0], 0.018, iron, 5);
  }
  f.box(0, 0, -0.02, 2.1, 0.14, 0.1, wood(1.2, TONE.woodDark), { bevel: 0.03 });
  // One wants its head and an arm, the other its legs.
  for (const [x, y] of [[0.52, 1.3], [-0.5, 1.5]] as const) chain(mesh, f.at(x, 2.4, -0.42), f.at(x, y + 0.4, -0.42), 0.085, { color: TONE.ironLit });
  breast(site, f, 0.52, 1.3, -0.4);
  for (const x of [0.4, 0.64]) leg(site, f, x, 0.06, -0.38);
  f.box(0.52, 0.92, -0.38, 0.34, 0.16, 0.22, { color: PLUM, map: FINE_STROKES }, { bevel: 0.04 });
  blade(site, f, [0.93, 1.5, -0.4], [0.99, 0.55, -0.42]);
  breast(site, f, -0.5, 1.5, -0.4, 1);
  helmet(site, f, -0.5, 1.94, -0.42);
  f.bar([-0.88, 1.68, -0.4], [-0.98, 1.2, -0.42], 0.03, metal(DULL), 6);
  // What he took off lies under them.
  leg(site, f, -0.25, 0.02, -0.18);
  leg(site, f, -0.68, 0.02, -0.16);
}

function bench(site: Site): void {
  const { mesh, next } = site;
  const { deg, r, hw, hd, high } = SHOP.bench;
  const f = frameAt(mesh, ...P(r, deg, Y.landing), deg * DEG);
  for (let i = 0; i < 4; i++) f.box(0, high - 0.09, -hd + (i + 0.5) * (hd / 2), hw * 2, 0.09, hd / 2 - 0.012, wood(0.95 + next() * 0.35, TONE.woodLit), { bevel: 0.018 });
  for (const x of [-hw + 0.12, hw - 0.12]) for (const z of [-hd + 0.1, hd - 0.1]) f.box(x, 0, z, 0.13, high - 0.08, 0.13, wood(1.3, TONE.woodDark), { bevel: 0.02 });
  f.box(0, 0.2, 0, hw * 2 - 0.2, 0.05, hd * 2 - 0.16, wood(0.9));
  for (const [x, w] of [[-0.55, 0.62], [0.2, 0.62]] as const) {
    f.box(x, high - 0.31, -hd + 0.05, w, 0.2, 0.05, wood(1.1), { bevel: 0.02 });
    hoop(mesh, planeOf(f.at(x, high - 0.21, -hd + 0.02), f.way(-1, 0, 0), [0, 1, 0]), 0.02, 0.045, 0, 0.03, metal(TONE.brassLit), 8);
  }
  // On its shelf below: a chest, wheels in a heap, a coil of spring.
  f.box(-0.75, 0.25, 0, 0.6, 0.3, 0.42, wood(1, TONE.red), { bevel: 0.03 });
  for (let i = 0; i < 5; i++) cog(mesh, planeOf(f.at(0.05 + i * 0.05, 0.29 + i * 0.05, -0.02 * i), f.way(-1, 0, 0), f.way(0, 0.05, -1)), { teeth: 12, r: 0.2 - i * 0.02, tall: 0.05, rim: 0.12, thick: 0.035, spokes: 4, hub: 0.05, first: next(), tone: scale(TONE.brass, 0.7 + next() * 0.4) });
  // Upon it the breast he was working at, held in a frame, with a helmet and a hand beside it.
  for (const x of [-0.72, 0.02]) f.box(x, high, 0.05, 0.07, 0.5, 0.09, wood(1.3, TONE.woodDark), { bevel: 0.015 });
  breast(site, f, -0.35, high + 0.44, 0.06, 2);
  helmet(site, f, 0.42, high, 0.12);
  blade(site, f, [0.35, high + 0.03, -0.26], [1.2, high + 0.03, -0.12]);
  for (const [x, z, size] of [[0.1, -0.2, 0.09], [0.26, -0.12, 0.06], [-0.95, -0.2, 0.1], [0.78, 0.18, 0.12], [0.9, 0.02, 0.05]] as const) {
    cog(mesh, planeOf(f.at(x, high + 0.03, z), f.way(-1, 0, 0), f.way(0, 0, -1)), { teeth: 10, r: size, tall: size * 0.3, rim: size * 0.55, thick: 0.025, spokes: 4, hub: size * 0.3, first: next(), tone: scale(TONE.brass, 0.85 + next() * 0.5) });
  }
  // A vice, a jar with brushes, a lamp of candles.
  f.box(hw - 0.2, high, -hd + 0.08, 0.16, 0.16, 0.24, metal(TONE.ironLit), { bevel: 0.02 });
  f.bar([hw - 0.2, high + 0.06, -hd - 0.16], [hw - 0.2, high + 0.06, -hd + 0.1], 0.02, metal(TONE.iron));
  f.bar([hw - 0.31, high + 0.06, -hd - 0.14], [hw - 0.09, high + 0.06, -hd - 0.14], 0.012, metal(TONE.ironLit));
  const [jx, jy, jz] = f.at(-hw + 0.45, high, 0.2);
  mesh.lathe(jx, jy, jz, [[0.06, 0], [0.075, 0.05], [0.07, 0.15], [0.055, 0.17], [0, 0.171]], { color: TONE.teal, map: FINE_STROKES }, 8);
  for (let i = 0; i < 3; i++) f.bar([-hw + 0.43 + i * 0.02, high + 0.15, 0.2], [-hw + 0.38 + i * 0.07, high + 0.36, 0.2 - i * 0.03], 0.009, wood(1.6, TONE.woodLit), 4);
  candles(site, f.at(-hw + 0.2, high, 0.02), 3, 0.75, 6);
}

/** Heads in a row, a drawing pinned up, and the great key that turns them all. */
function shelf(site: Site): void {
  const { mesh } = site;
  const { deg } = SHOP.shelf;
  const f = frameAt(mesh, ...P(15, deg, Y.landing), deg * DEG);
  for (const y of [1.42, 2.02]) {
    f.box(0, y, -0.16, 1.5, 0.05, 0.32, wood(1.15, TONE.woodLit), { bevel: 0.012 });
    for (const x of [-0.62, 0.62]) f.bar([x, y - 0.24, -0.01], [x, y, -0.27], 0.018, metal(TONE.ironLit), 4);
  }
  for (const x of [-0.5, -0.05, 0.42]) helmet(site, f, x, 1.47, -0.17);
  for (const [x, w, tone] of [[-0.56, 0.2, TONE.teal], [-0.3, 0.16, TONE.plum], [0.44, 0.34, TONE.red]] as const) f.box(x, 2.07, -0.16, w, 0.2, 0.2, { color: tone, map: FINE_STROKES }, { bevel: 0.02 });
  const sheet = planeOf(f.at(0.1, 1.06, -0.09), f.way(-1, 0, 0), [0, 1, 0]);
  stroke(mesh, sheet, 0, -0.24, 0, 0.24, 0.62, 0, { color: TONE.cream, id: mesh.freshId() });
  const ink: Look = { color: TONE.ink };
  disc(mesh, sheet, 0.075, 0.09, 0.006, ink, 14, 0, Math.PI * 2, 0, 0.03);
  disc(mesh, sheet, 0, 0.035, 0.006, ink, 8, 0, Math.PI * 2, 0, 0.17);
  for (const [a, b, c, d] of [[-0.03, -0.06, -0.06, -0.2], [0.03, -0.06, 0.06, -0.2], [-0.09, 0.05, -0.22, -0.12], [0.09, 0.05, 0.2, -0.06]] as const) stroke(mesh, sheet, a, b, c, d, 0.02, 0.006, ink);
}
function greatKey({ mesh }: Site): void {
  const { deg } = SHOP.key;
  const f = frameAt(mesh, ...P(14.84, deg, Y.landing), deg * DEG);
  const plane = planeOf(f.at(0, 0.62, -0.06), f.way(-0.98, -0.2, 0), f.way(-0.2, 0.98, 0));
  const brass = metal(TONE.brass, 0.85);
  for (const x of [-0.27, 0.27]) hoop(mesh, planeOf([plane.o[0] + plane.u[0] * x + plane.v[0] * 0.62, plane.o[1] + plane.u[1] * x + plane.v[1] * 0.62, plane.o[2] + plane.u[2] * x + plane.v[2] * 0.62], plane.u, plane.v), 0.12, 0.3, -0.05, 0.05, brass, 14, { bevel: 0.03 });
  f.bar([-0.12, 1.24, -0.06], [0.11, 0.05, -0.06], 0.05, brass, 8);
  f.box(0.1, 0.03, -0.06, 0.2, 0.2, 0.1, brass, { bevel: 0.02 });
}

export function shop(site: Site): void {
  bench(site);
  rack(site);
  shelf(site);
  greatKey(site);
}
