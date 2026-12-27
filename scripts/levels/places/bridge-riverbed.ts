import { BANKS, BED, HUMP, HUMPS, RAMP, SHOAL } from "../../../src/levels/places/bridge-bed";
import { BOW } from "../../../src/levels/places/bridge-ships";
import { TOWER } from "../../../src/levels/places/bridge-way";
import { blend, FINE_STROKES, hex, type Look, type PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { P, patch, strut } from "./bridge-iron";
import { bollard, cageLamp, chain, pipe, plates } from "./bridge-parts";
import type { Site } from "./bridge-road";

/** What the river hides between the steamer and the lighthouse, and shows for some seconds: its bed, two humps, shells, anchors, and the keeper's rock. */

const silt = [hex("#4a5a50"), hex("#3c4f4a"), hex("#5a6450"), hex("#35474a")] as const;

/** A mound with a level top: rings of stones that get bigger towards its foot. */
function hump(mesh: PaintMesh, x: number, z: number, top: number, r: number, foot: number, seed: number): void {
  const next = random(seed);
  const wide = r + 1.2;
  mesh.lathe(x, foot, z, [[wide + 0.7, 0], [wide, (top - foot) * 0.34], [r + 0.6, (top - foot) * 0.67], [r, top - foot], [0, top - foot + 0.005]], { color: silt[2], skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() }, 18);
  for (let i = 0; i < 70; i++) {
    const [a, k] = [next() * 6.28, Math.sqrt(next())];
    const far = k * (wide + 0.4);
    const y = far < r ? top : far < r + 0.6 ? top - 0.43 : top - 0.87;
    const size = far < r - 0.2 ? 0.16 + next() * 0.24 : 0.26 + next() * 0.42;
    const flatten = far < r - 0.2 ? 0.05 : 0.3 + next() * 0.3;
    mesh.turnedBox(x + Math.sin(a) * far, y - size * 0.2, z + Math.cos(a) * far, size * 1.3, size * flatten + size * 0.2, size, next() * 3, { color: blend(P.stoneLit, i % 3 ? P.moss : P.stoneDark, next() * 0.7), skin: Skin.stone, id: mesh.freshId() });
  }
}
function bed(site: Site): void {
  const { mesh, stuff } = site;
  const next = random(63);
  const flats = [[52.4, 66, 6.4, 33.4], [55.4, 66, 0.8, 6.4], [49.4, 63, 33.4, 40.4]] as const;
  for (const [x0, x1, z0, z1] of flats) mesh.quad([x0 - 1.4, BED - 0.01, z1 + 1], [x1 + 3, BED - 0.01, z1 + 1], [x1 + 3, BED - 0.01, z0 - 1.4], [x0 - 1.4, BED - 0.01, z0 - 1.4], { color: silt[1], skin: Skin.stone, id: 61 }, [0, 1, 0]);
  // Ripples that the stream has drawn, wet and dry in turn.
  for (let i = 0; i < 150; i++) {
    const [x, z] = [52 + next() * 14, 1.6 + next() * 38];
    if (z > 33 && x > 62) continue;
    const wet = i % 3 === 0;
    patch(mesh, x, BED + 0.004 + i * 0.00003, z, 1.4 + next() * 2.4, 0.4 + next() * 0.7, { color: wet ? blend(P.puddle, silt[3], 0.3) : scale(silt[i % 4]!, 0.9 + next() * 0.4), skin: wet ? Skin.plain : Skin.stone, id: mesh.freshId() }, i + 500);
  }
  const weed: Look = { color: hex("#4b8056"), map: FINE_STROKES, id: mesh.freshId() };
  for (let i = 0; i < 90; i++) {
    const [x, z, w] = [51.5 + next() * 15, 1 + next() * 38, 0.14 + next() * 0.34];
    // The way itself stays clear of what one could stumble over.
    const near = Math.abs(x - (z < 17 ? 58.7 : z < 23 ? 59.4 : z < 31 ? 58.7 : 57.5 - (z - 31) * 0.64)) < 1.5;
    if (i % 3 === 0) for (let n = 0; n < 5; n++) mesh.wire([[x, BED, z], [x - 0.3 + next() * 0.2, BED + 0.1 + next() * 0.2, z + (next() - 0.5) * 0.5], [x - 0.9 - next() * 0.4, BED + 0.03, z + (next() - 0.5) * 0.7]], 0.022, weed, 3);
    else if (!near) mesh.turnedBox(x, BED - 0.05, z, w * 1.5, w, w * 1.2, next() * 3, stuff.stoneDark(i));
  }
  HUMPS.forEach(({ x, z, y }, i) => hump(mesh, x, z, y, HUMP.r, BED, 70 + i));
  // The shoal of gravel on which one waits, with a post that tells how high the river stands.
  const [cx, cz] = [(SHOAL.x0 + SHOAL.x1) / 2, (SHOAL.z0 + SHOAL.z1) / 2];
  mesh.box(cx, BED, cz, SHOAL.x1 - SHOAL.x0 + 1.6, 0.42, SHOAL.z1 - SHOAL.z0 + 1.6, { color: silt[2], skin: Skin.stone, id: mesh.freshId() }, "b");
  mesh.box(cx, BED + 0.4, cz, SHOAL.x1 - SHOAL.x0, 0.45, SHOAL.z1 - SHOAL.z0, { color: scale(silt[2], 1.2), skin: Skin.stone, id: mesh.freshId() }, "b");
  for (let i = 0; i < 60; i++) mesh.turnedBox(SHOAL.x0 + next() * 3.4, -1.79, SHOAL.z0 + next() * 4.8, 0.14 + next() * 0.2, 0.06 + next() * 0.03, 0.12 + next() * 0.16, next() * 3, { color: blend(P.stoneLit, P.stoneDark, next() * 0.8), skin: Skin.stone, id: mesh.freshId() });
  strut(mesh, [60.5, BED, 7.2], [60.5, 0.5, 7.2], 0.16, 0.16, { color: P.cream, map: FINE_STROKES, id: mesh.freshId() });
  for (let k = 0; k < 7; k++) mesh.box(60.5, BED + 0.3 + k * 0.42, 7.2, 0.19, 0.2, 0.19, { color: P.warn, map: FINE_STROKES, id: 34 }, "");
  // Mussels on their banks: blue shells of all sizes, some with a pale rim. The three biggest are none.
  BANKS.forEach(({ x, z }, i) => {
    mesh.lathe(x, BED, z, [[1.75, 0], [1.3, 0.5], [0, 0.52]], { color: silt[3], skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() }, 14);
    for (let k = 0; k < 34; k++) {
      const [a, far, size] = [next() * 6.28, 0.75 + next() * 0.95, 0.12 + next() * 0.2];
      shell(mesh, [x + Math.sin(a) * far, BED + (far < 1.3 ? 0.5 : 0.5 - (far - 1.3) * 1.1), z + Math.cos(a) * far], next() * 6.28, size, k % 4 ? hex("#3b5474") : hex("#8d9fae"), k + i * 40);
    }
  });
  // Piles of the first bridge, two anchors with their chains, and the ribs of a boat that did not wake.
  for (const [x, z, r, high] of [[62.6, 10.4, 0.62, 0.4], [54, 19.6, 0.52, -0.2], [62.4, 30.2, 0.62, 0.6]] as const) {
    mesh.lathe(x, BED - 0.1, z, [[r * 1.08, 0], [r, 0.4], [r * 0.94, high - BED - 0.2], [r * 0.6, high - BED], [0, high - BED + 0.12]], { color: P.plankDark, skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() }, 11);
    for (const k of [0.32, 0.6]) mesh.lathe(x, BED + (high - BED) * k, z, [[r, 0], [r * 1.12, 0.03], [r * 1.12, 0.16], [r, 0.2]], stuff.rust(k * 9), 11);
  }
  for (const [x, z, turn] of [[55, 12.2, 0.6], [61.6, 34, 2.2]] as const) {
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const at = (along: number, up: number, side: number): Vec3 => [x + s * along + c * side, BED + up, z + c * along - s * side];
    pipe(mesh, [at(0, 0.15, 0), at(1.9, 0.75, 0)], [0.12, 0.09], stuff.rust(1), 8);
    pipe(mesh, [at(0.75, 0.75, -0.95), at(0.1, 0.32, -0.7), at(-0.12, 0.12, 0), at(0.1, 0.32, 0.7), at(0.75, 0.75, 0.95)], [0.03, 0.12, 0.15, 0.12, 0.03], stuff.rust(2), 8);
    pipe(mesh, [at(1.7, 0.3, 0), at(1.7, 1.1, 0)], [0.06, 0.06], stuff.rust(3), 6);
    chain(mesh, at(1.95, 0.72, 0), at(5, 0.05, 0.8), 0.2, stuff.rust(0), 0.2);
  }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const [x, z] = [64.2 + i * 0.05, 14 + i * 0.75];
    const w = 0.95 * Math.sin(0.5 + i * 0.42);
    mesh.wire([[x, BED + 0.05, z], [x + s * w * 0.8, BED + 0.25, z], [x + s * w, BED + 0.8 + (i % 2) * 0.3, z]], 0.06, stuff.plank(i), 5);
  }
}
/** Two valves, a little open. */
function shell(mesh: PaintMesh, [x, y, z]: Vec3, turn: number, size: number, color: readonly [number, number, number], n: number): void {
  const look: Look = { color: scale(color, 0.8 + (n % 5) * 0.1), map: FINE_STROKES, id: 1 + ((n * 37) % 250) };
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const at = (along: number, up: number, side: number): Vec3 => [x + s * along * size + c * side * size, y + up * size, z + c * along * size - s * side * size];
  for (const e of [-1, 1]) {
    mesh.twoSided(at(-1, 0, 0), at(0, 0.7, e * 0.42), at(1, 0.85, e * 0.2), at(0.5, 0.05, e * 0.3), look);
    mesh.twoSided(at(0, 0.7, e * 0.42), at(-1, 0, 0), at(-0.4, 0.62, 0), at(1, 0.85, e * 0.2), look);
  }
}

/** Off the bow over her fallen mast, on planks that somebody nailed across it. */
function mast({ mesh, stuff }: Site): void {
  const { x0, x1, z0, z1 } = RAMP;
  const y = (x: number): number => BOW.y + ((-1.75 - BOW.y) * (x - x0)) / (x1 - x0);
  for (let x = x0; x < x1 - 0.1; x += 0.36) mesh.quad([x, y(x) + 0.03, z1 - (Math.sin(x * 7) + 1) * 0.08], [x + 0.32, y(x + 0.32) + 0.03, z1 - (Math.sin(x * 7) + 1) * 0.08], [x + 0.32, y(x + 0.32) + 0.03, z0 + (Math.cos(x * 5) + 1) * 0.08], [x, y(x) + 0.03, z0 + (Math.cos(x * 5) + 1) * 0.08], stuff.plank(Math.round(x * 6)));
  for (const z of [3.9, 5.9]) pipe(mesh, [[x0 - 1.4, y(x0) + 0.25, z], [x1 + 1.2, y(x1) - 0.5, z + 0.2]], [0.2, 0.13], stuff.plank(1), 9);
  // Her crow's nest and a few shrouds hang from it.
  for (const s of [0.4, 1.4, 2.6]) mesh.wire([[x0 + s, y(x0 + s) + 0.2, 3.7], [x0 + s + 0.7, -1.2, 1.6 - s * 0.3], [x0 + s + 0.9, -2.5, 1]], 0.02, { color: P.rope, map: FINE_STROKES, id: 35 }, 4);
}

/** The rock of the keeper: a level place of cobbles round the tower, stones down to the river, his bench, his nets and his kettle. */
function rock(site: Site): void {
  const { mesh, stuff, lamps, halos } = site;
  const next = random(29);
  const { x, z, foot, rock: r, wall } = TOWER;
  mesh.lathe(x, foot - 3.4, z, [[r + 2.6, 0], [r + 1.7, 1.5], [r + 0.8, 2.5], [r + 0.1, 3.3], [r - 0.1, 3.39], [wall - 0.4, 3.4]], { color: P.stoneDark, skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() }, 34);
  for (let ring = 0; ring < 9; ring++) {
    const [r0, r1] = [wall + 0.2 + ring * 0.64, wall + 0.2 + (ring + 1) * 0.64];
    const count = Math.round((Math.PI * 2 * r1) / 0.86);
    for (let i = 0; i < count; i++) {
      const [a, b] = [((i + (ring % 2) * 0.5 + 0.03) / count) * Math.PI * 2, ((i + 0.97 + (ring % 2) * 0.5) / count) * Math.PI * 2];
      const at = (t: number, far: number): Vec3 => [x + Math.sin(t) * far, foot + 0.012, z + Math.cos(t) * far];
      mesh.quad(at(a, r1 - 0.03), at(b, r1 - 0.03), at(b, r0 + 0.03), at(a, r0 + 0.03), next() < 0.12 ? { color: P.puddle, id: 79, map: FINE_STROKES } : stuff.stone(Math.floor(next() * 5)), [0, 1, 0]);
    }
  }
  for (let i = 0; i < 74; i++) {
    const [a, size] = [(i / 74) * Math.PI * 2 + next() * 0.06, 0.5 + next() * 0.95];
    const out = r + 0.55 + next() * 1.5;
    // Where one comes up from the bed there is a way between the stones.
    if (Math.abs(Math.atan2(Math.sin(a - 2.7), Math.cos(a - 2.7))) < 0.24) continue;
    mesh.turnedBox(x + Math.sin(a) * out, foot - 0.45 - (out - r) * 0.9, z + Math.cos(a) * out, size * 1.4, size * 0.9, size * 1.1, next() * 3, i % 2 ? stuff.stoneDark(i) : { ...stuff.stone(i), color: blend(P.stone, P.moss, 0.35) });
  }
  // Up from the bed over flat stones.
  for (let k = 0; k < 9; k++) {
    const u = k / 8;
    mesh.turnedBox(53.4 - 3 * u, BED - 0.24 + (foot - BED) * u, 37.4 + 5.2 * u, 2.9, 0.26, 0.86, 2.62, stuff.stoneLit(k));
  }
  const spot = (degrees: number, far: number): readonly [number, number] => [x + Math.sin((degrees * Math.PI) / 180) * far, z + Math.cos((degrees * Math.PI) / 180) * far];
  const [bx, bz] = spot(128, 5.3);
  mesh.turnedBox(bx, foot + 0.4, bz, 0.42, 0.07, 1.9, 128 * (Math.PI / 180) + Math.PI / 2, stuff.plank(1));
  for (const d of [-0.7, 0.7]) mesh.turnedBox(bx + Math.sin(2.23 + 1.57) * d, foot, bz + Math.cos(2.23 + 1.57) * d, 0.36, 0.42, 0.12, 2.23 + 1.57, stuff.dark(1));
  mesh.lathe(bx, foot + 0.47, bz, [[0.13, 0], [0.16, 0.06], [0.14, 0.17], [0.05, 0.22], [0.03, 0.27]], stuff.dark(2), 9);
  const [px, pz] = spot(104, 9.6);
  bollard(mesh, px, foot, pz, stuff.dark(1));
  // Two lanterns on posts, on both sides of where the stair begins.
  for (const degrees of [146, 172]) {
    const [lx, lz] = spot(degrees, 9.1);
    strut(mesh, [lx, foot, lz], [lx, foot + 2.2, lz], 0.1, 0.1, stuff.iron(1));
    halos.push({ at: cageLamp(mesh, lx, foot + 2.2, lz, 0.46, stuff.dark(1)), size: 0.8 });
    lamps.push(glim(lx, foot + 2.4, lz, "#ffc070", 1.3, 9));
  }
}
export function buildRiverbed(site: Site): void {
  bed(site);
  mast(site);
  rock(site);
  const { mesh, stuff, lamps, halos } = site;
  // A lantern on every pile that still stands: they show the way from hump to hump.
  for (const [x, y, z] of [[62.6, 0.5, 10.4], [54, -0.1, 19.6], [62.4, 0.7, 30.2]] as const) {
    halos.push({ at: cageLamp(mesh, x, y, z, 0.46, stuff.dark(1)), size: 0.8 });
    lamps.push(glim(x, y + 0.5, z, "#ffbe6a", 1.3, 9.5));
  }
  plates(mesh, (u, v) => [66.8 + v * 1.6, BED + v * 0.9, 1 + u * 38], 18, 2, stuff.stoneDark, { seed: 5 });
}
