import { BACKS, HOLE, POSTS } from "../../../src/levels/places/bridge-tower";
import { round, stairAt, TOWER } from "../../../src/levels/places/bridge-way";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { coilAlong } from "./bridge-coils";
import { girder, gusset, P, strut, stuffOf } from "./bridge-iron";
import { cageLamp, chain, face, pipe } from "./bridge-parts";
import type { Site } from "./bridge-road";

/** The lighthouse in the river: a painted tower, the stair round it, the Leviathan round both, and the gallery with its lamp. */

const { x: X, z: Z, foot, top, wall, out, from, to, lamp, rim } = TOWER;
const TURNS = 10;
const rad = (degrees: number): number => (degrees * Math.PI) / 180;
const on = (degrees: number, r: number, y: number): Vec3 => { const at = round(degrees, r, y); return [at.x, y, at.z]; };
/** Stones round a middle, from degree to degree. */
function ringStones(mesh: PaintMesh, r: number, low: number, high: number, tall: number, wide: number, seed: number, pick: (row: number, n: number, y: number) => Look, skips: (degrees: number, y: number) => boolean = () => false): void {
  const next = random(seed);
  const rows = Math.round((high - low) / tall);
  const count = Math.round((Math.PI * 2 * r) / wide);
  for (let row = 0; row < rows; row++) for (let n = 0; n < count; n++) {
    const [y0, y1] = [low + (row / rows) * (high - low) + 0.015, low + ((row + 1) / rows) * (high - low) - 0.015];
    const [a, b] = [((n + (row % 2) * 0.5 + 0.02) / count) * 360, ((n + 0.98 + (row % 2) * 0.5) / count) * 360];
    if (skips((a + b) / 2, (y0 + y1) / 2)) continue;
    const far = r + next() * 0.02;
    mesh.quad(on(a, far, y0), on(b, far, y0), on(b, far, y1), on(a, far, y1), pick(row, n, y0));
  }
}
const WINDOWS = [188, 246, 326, 408, 446] as const;
/** Lamps on its wall, one above each part of the stair. */
const WALL_LAMPS = [170, 218, 280, 345, 396, 462] as const;

function tower({ mesh, stuff, lamps, halos }: Site): void {
  const [cream, red] = [hex("#a9a78f"), hex("#8b4a3a")];
  const next = random(51);
  mesh.lathe(X, foot - 0.1, Z, [[wall - 0.06, 0], [wall - 0.06, top - foot + 0.1]], { color: hex("#1f3033"), map: FINE_STROKES, id: mesh.freshId() }, 32);
  const isWindow = (degrees: number, y: number): boolean => WINDOWS.some((at) => Math.abs((((degrees - at) % 360) + 540) % 360 - 180) < 7.4 && Math.abs(y - stairAt(at) - 1.75) < 0.62);
  ringStones(mesh, wall, foot, top - 0.3, 0.44, 0.92, 17, (row, n, y) => {
    // Its paint has worn off from below, and in runs under the gallery.
    const bare = next() < 0.16 + Math.max(0, 1.6 - y) * 0.4;
    if (bare) return row < 3 ? { ...stuff.stoneDark(n), color: blend(P.stoneDark, P.moss, 0.4) } : stuff.stone(row + n);
    return { color: scale(Math.floor((y + 0.4) / 2.35) % 2 ? red : cream, 0.8 + next() * 0.3), skin: Skin.plaster, id: mesh.freshId() };
  }, isWindow);
  for (const degrees of WINDOWS) {
    const y = stairAt(degrees) + 1.75;
    face(mesh, on(degrees - 6, wall - 0.05, y - 0.5), on(degrees + 6, wall - 0.05, y - 0.5), on(degrees + 6, wall - 0.05, y + 0.5), on(degrees - 6, wall - 0.05, y + 0.5), { color: P.window, glow: 1.7, map: FINE_STROKES, id: mesh.freshId() }, on(degrees, 9, y));
    for (const d of [-6, 0, 6]) strut(mesh, on(degrees + d, wall + 0.02, y - 0.6), on(degrees + d, wall + 0.02, y + 0.6), 0.09, 0.09, stuff.plank(d + 6));
    for (const h of [-0.58, 0, 0.58]) strut(mesh, on(degrees - 6.8, wall + 0.03, y + h), on(degrees + 6.8, wall + 0.03, y + h), 0.1, h ? 0.14 : 0.07, h ? stuff.stoneLit(1) : stuff.plank(2));
  }
  // The keeper's door, nailed shut from outside.
  for (let i = 0; i < 5; i++) strut(mesh, on(95 + i * 3.4, wall + 0.05, foot), on(95 + i * 3.4, wall + 0.05, foot + 2.1), 0.27, 0.08, stuff.plank(i), [0, 1, 0]);
  for (const [a, b] of [[0.5, 1.1], [1.5, 1], [1.2, 1.9]] as const) strut(mesh, on(92.6, wall + 0.12, foot + a), on(111, wall + 0.12, foot + b), 0.05, 0.2, stuff.plank(3));
  for (const degrees of WALL_LAMPS) {
    const y = stairAt(degrees) + 2;
    strut(mesh, on(degrees, wall, y + 0.62), on(degrees, wall + 0.62, y + 0.62), 0.05, 0.06, stuff.dark(1));
    const [x, , z] = on(degrees, wall + 0.55, y);
    halos.push({ at: cageLamp(mesh, x, y, z, 0.36, stuff.dark(1)), size: 0.62 });
    lamps.push(glim(...on(degrees, wall + 1.1, y), "#ffbf6c", 1.25, 7));
  }
  // Brackets that the steps have been let into, for those that will still be there when the steps are gone.
  for (let i = 0; i <= TURNS; i++) {
    const degrees = from + ((to - from) * i) / TURNS;
    const y = stairAt(degrees) - 0.36;
    if (y > foot + 0.4) strut(mesh, on(degrees, wall - 0.05, y - 0.55), on(degrees, wall + 1.1, y), 0.12, 0.14, stuff.rust(i));
  }
}

/** One turn of the stair, about the tower's middle: its lower end at 0 degrees and at a height of 0. */
export const turnMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  const [each, rise] = [(to - from) / TURNS, (top - foot) / TURNS];
  const at = (degrees: number, r: number, y: number): Vec3 => [Math.sin(rad(degrees)) * r, y, Math.cos(rad(degrees)) * r];
  const count = 5;
  for (let i = 0; i < count; i++) {
    const [a, b, y] = [(each * i) / count, (each * (i + 1)) / count, ((i + 0.5) * rise) / count];
    const look = { ...stuff.stone(i), color: scale(P.stoneLit, 0.88 + (i % 3) * 0.08) };
    const low = y - 0.34;
    const [r0, r1] = [wall, out - 0.02 + (i % 2) * 0.04];
    const above: Vec3 = at((a + b) / 2, 6, y + 5);
    const half = (r0 + r1) / 2 + 0.2;
    for (const [n, f] of [[r0, half], [half, r1]] as const) face(mesh, at(a, n, y), at(b, n, y), at(b, f - 0.015, y), at(a, f - 0.015, y), n === r0 ? look : stuff.stone(i + 2), above);
    face(mesh, at(a, r0, low), at(b, r0, low), at(b, r1, low), at(a, r1, low), stuff.stoneDark(i), at(a, 6, -9));
    face(mesh, at(a, r1, low), at(b, r1, low), at(b, r1, y), at(a, r1, y), stuff.stoneDark(i + 1), at(a, 20, y));
    face(mesh, at(a, r0, low), at(a, r1, low), at(a, r1, y), at(a, r0, y), stuff.stoneDark(i + 2), at(a - 20, 6, y));
    face(mesh, at(b, r0, low), at(b, r1, low), at(b, r1, y), at(b, r0, y), stuff.stoneDark(i + 3), at(b + 20, 6, y));
    // A lip that thousands of boots have made bright.
    strut(mesh, at(a + 0.35, r0 + 0.3, y + 0.004), at(a + 0.35, r1 - 0.2, y + 0.004), 0.09, 0.02, { color: scale(P.stoneLit, 1.32), id: mesh.freshId(), map: FINE_STROKES });
  }
  for (const k of [0.04, 0.54]) {
    strut(mesh, at(each * k, out - 0.12, rise * k - 0.1), at(each * k, out - 0.12, rise * k + 1.05), 0.07, 0.07, stuff.rust(1));
    const [x, y, z] = at(each * k, out - 0.12, rise * k + 1.05);
    mesh.lathe(x, y - 0.02, z, [[0.05, 0], [0.09, 0.07], [0.05, 0.15], [0, 0.17]], stuff.rust(3), 7);
    chain(mesh, [x, y - 0.06, z], at(each * (k + 0.5), out - 0.12, rise * (k + 0.5) + 0.99), 0.1, stuff.dark(1), 0.1);
  }
  return mesh;
};

/** Round the tower goes the other one, and draws tight: out of the river, over the steps, up the wall, over the steps again. */
function serpent({ mesh }: Site): void {
  const [first, second] = [BACKS[0]!, BACKS[1]!];
  const points: Vec3[] = [];
  const add = (degrees: number, r: number, y: number): void => void points.push(on(degrees, r, y));
  add(188, 13.6, foot - 4);
  add(206, 11.4, foot - 0.6);
  add(226, 9.6, foot + 0.55);
  add(246, 8.95, stairAt(first) - 0.35);
  add(first - 1, 8, stairAt(first) + 0.02);
  add(first + 1, 5.6, stairAt(first) + 0.12);
  add(first + 14, 5.05, stairAt(first) + 1.5);
  add(first + 34, 5.05, stairAt(first + 34) + 3.3);
  add(first + 62, 5.05, stairAt(first + 62) + 3.5);
  add(second - 34, 5.05, stairAt(second - 34) + 3);
  add(second - 13, 5.1, stairAt(second) + 1.3);
  add(second - 1, 5.7, stairAt(second) + 0.12);
  add(second + 1, 8, stairAt(second) + 0.02);
  add(second + 16, 8.95, stairAt(second) - 0.7);
  add(second + 44, 9.1, stairAt(second) - 2.2);
  add(second + 80, 9.8, stairAt(second) - 4.4);
  add(second + 106, 11.6, foot - 0.4);
  add(second + 122, 13.8, foot - 4);
  const onSteps = (k: number): number => Math.exp(-(((k - 0.27) / 0.05) ** 2)) + Math.exp(-(((k - 0.66) / 0.05) ** 2));
  coilAlong(mesh, points, (k) => 0.92 - 0.32 * Math.min(1, onSteps(k) + Math.exp(-(((k - 0.46) / 0.17) ** 4))), (k) => {
    const p = points[Math.round(k * (points.length - 1))]!;
    const far = Math.hypot(p[0] - X, p[2] - Z);
    return [((p[0] - X) / far) * 0.8, 0.75, ((p[2] - Z) / far) * 0.8];
  }, { fins: false });
}

function gallery(site: Site): void {
  const { mesh, stuff, edge, lamps } = site;
  const next = random(83);
  const isHole = (degrees: number, r: number): boolean => r > TOWER.walk && ((degrees % 360) + 360) % 360 > HOLE.from && ((degrees % 360) + 360) % 360 < HOLE.to;
  const edges = [lamp - 0.05, 3.1, 3.85, TOWER.walk, 5.5, 6.45, 7.4, rim - 0.36, rim];
  for (let ring = 0; ring < edges.length - 1; ring++) {
    const [r0, r1] = [edges[ring]!, edges[ring + 1]!];
    const count = ring === edges.length - 2 ? 72 : Math.round((r1 * Math.PI * 2) / 1.05 / 9) * 9;
    for (let n = 0; n < count; n++) {
      const [a, b] = [(n / count) * 360, ((n + 1) / count) * 360];
      if (isHole((a + b) / 2, (r0 + r1) / 2)) continue;
      const look = ring === edges.length - 2 ? stuff.stoneLit(n) : next() < 0.13 ? { color: P.puddle, map: FINE_STROKES, id: 81 } : { ...stuff.stone(n + ring * 3), color: scale(blend(P.stoneLit, P.stone, next()), 0.86 + next() * 0.25) };
      mesh.quad(on(a + 0.16, r1 - 0.015, top + 0.012), on(b - 0.16, r1 - 0.015, top + 0.012), on(b - 0.16, r0 + 0.015, top + 0.012), on(a + 0.16, r0 + 0.015, top + 0.012), look, [0, 1, 0]);
    }
  }
  for (let n = 0; n < 72; n++) {
    const [a, b] = [n * 5, n * 5 + 5];
    if (isHole(a + 2.5, 6)) continue;
    face(mesh, on(a, wall, top - 0.02), on(b, wall, top - 0.02), on(b, rim, top - 0.02), on(a, rim, top - 0.02), { color: hex("#23363a"), id: 82, map: FINE_STROKES }, on(a, 6, 0));
    face(mesh, on(a, rim, top - 0.34), on(b, rim, top - 0.34), on(b, rim, top + 0.012), on(a, rim, top + 0.012), stuff.stone(n), on(a, 20, top));
    // Corbels of stone carry it.
    if (n % 3 === 0) {
      strut(mesh, on(a, wall - 0.1, top - 0.2), on(a, rim - 0.1, top - 0.2), 0.34, 0.36, stuff.stoneDark(n));
      strut(mesh, on(a, wall - 0.05, top - 1.7), on(a, rim - 1.3, top - 0.4), 0.26, 0.3, stuff.stoneDark(n + 1));
    }
  }
  // Kerbs of the hole through which he came.
  for (const degrees of [HOLE.from - 0.8, HOLE.to + 0.8]) strut(mesh, on(degrees, TOWER.walk, top - 0.06), on(degrees, rim, top - 0.06), 0.2, 0.2, stuff.stoneLit(2));
  // Railing: posts with balls on them, three rails, bent where somebody was pulled over it.
  const rails = (a: number, b: number, r: number, y: number, bent = -99): void => {
    const many = Math.max(1, Math.round((b - a) / 11));
    const lean = (degrees: number): number => r + 0.55 * Math.exp(-(((degrees - bent) / 9) ** 2));
    for (let i = 0; i <= many; i++) {
      const degrees = a + ((b - a) * i) / many;
      strut(edge.mesh, on(degrees, r, y), on(degrees, lean(degrees), y + 1.12), 0.075, 0.075, edge.stuff.rust(i));
      const [x, , z] = on(degrees, lean(degrees), y);
      edge.mesh.lathe(x, y + 1.1, z, [[0.05, 0], [0.105, 0.08], [0.06, 0.17], [0, 0.2]], edge.stuff.rust(i + 1), 7);
    }
    for (const [n, h] of [0.36, 0.72, 1.08].entries()) edge.mesh.wire(Array.from({ length: many * 2 + 1 }, (_, i) => { const degrees = a + ((b - a) * i) / (many * 2); return on(degrees, r + (lean(degrees) - r) * (h / 1.1), y + h); }), n === 2 ? 0.045 : 0.028, edge.stuff.rust(n), 5);
  };
  rails(HOLE.to + 1, 259, rim - 0.12, top, 214);
  rails(281, 360 + HOLE.from - 1, rim - 0.12, top, 342);
  rails(HOLE.from - 1, HOLE.to - 13, TOWER.walk + 0.08, top);
  // What the storm has left of the roof: posts, a ring, ribs, and some plates of copper.
  const copper: Look = { color: hex("#4d8f80"), map: FINE_STROKES, id: mesh.freshId() };
  for (const { degrees, r } of POSTS) {
    const [x, , z] = on(degrees, r, top);
    mesh.lathe(x, top, z, [[0.27, 0], [0.27, 0.16], [0.15, 0.24], [0.13, 2.6], [0.24, 2.84], [0.24, 3]], stuff.iron(1), 10);
    for (const h of [0.75, 1.55]) mesh.lathe(x, top + h, z, [[0.14, 0], [0.19, 0.04], [0.19, 0.1], [0.14, 0.14]], stuff.rust(1), 9);
    gusset(edge.mesh, [x, top + 2.75, z], 0.3, 0.06, stuff.rust(2), stuff.dark(1), 1);
  }
  edge.mesh.wire(Array.from({ length: 41 }, (_, i) => on(-25 + i * 6.1, 6.75, top + 3.06)), 0.09, edge.stuff.iron(1), 6);
  for (let degrees = -10; degrees < 220; degrees += 22) strut(edge.mesh, on(degrees, lamp - 0.1, top + 3.72), on(degrees, 7.1 + Math.sin(degrees) * 0.4, top + 3.02), 0.08, 0.14, edge.stuff.iron(degrees));
  for (const [a, r0, r1] of [[12, 2.6, 5], [34, 2.6, 4.2], [122, 2.7, 4.6], [188, 2.6, 6.6], [166, 2.6, 3.8]] as const) {
    const y = (r: number): number => top + 3.8 - ((r - 2.3) / 4.7) * 0.7;
    edge.mesh.twoSided(on(a, r0, y(r0)), on(a + 21, r0, y(r0)), on(a + 20, r1, y(r1)), on(a + 1, r1 - 0.4, y(r1 - 0.4)), copper);
  }
  lampHouse(site);
  // Under the hand of the lamp: where the light lies, one lamp more at the gate to the wire.
  const [gx, , gz] = on(259, rim - 0.12, top);
  site.halos.push({ at: cageLamp(mesh, gx, top + 1.3, gz, 0.4, stuff.dark(1)), size: 0.7 });
  lamps.push(glim(gx, top + 1.6, gz, "#ffc070", 1.2, 7.5));
}
function lampHouse({ mesh, stuff, lamps }: Site): void {
  mesh.lathe(X, top, Z, [[lamp - 0.03, 0], [lamp - 0.03, 0.95]], { color: hex("#1f3033"), map: FINE_STROKES, id: mesh.freshId() }, 24);
  ringStones(mesh, lamp, top, top + 0.94, 0.31, 0.62, 23, (row, n) => (row === 2 ? stuff.stoneLit(n) : stuff.stone(n + row)));
  const brass: Look = { color: hex("#b98a3c"), map: FINE_STROKES, id: mesh.freshId() };
  mesh.lathe(X, top + 0.92, Z, [[lamp + 0.1, 0], [lamp + 0.14, 0.06], [lamp + 0.05, 0.14], [0, 0.15]], brass, 24);
  for (let i = 0; i < 12; i++) {
    strut(mesh, on(i * 30, lamp - 0.08, top + 1), on(i * 30, lamp - 0.08, top + 3.3), 0.08, 0.08, stuff.dark(i));
    if (i % 2) for (const [a, b] of [[1.04, 2.1], [2.1, 3.2]] as const) strut(mesh, on(i * 30, lamp - 0.08, top + a), on(i * 30 + 30, lamp - 0.08, top + b), 0.035, 0.035, stuff.dark(1));
  }
  for (const h of [2.1, 3.26]) mesh.wire(Array.from({ length: 25 }, (_, i) => on(i * 15, lamp - 0.08, top + h)), h > 3 ? 0.09 : 0.04, stuff.dark(2), 5);
  mesh.lathe(X, top + 3.3, Z, [[lamp + 0.35, 0], [lamp + 0.3, 0.12], [lamp - 0.3, 0.72], [1.1, 1.26], [0.4, 1.5], [0.34, 1.74], [0.2, 1.8]], { color: hex("#3f7c70"), map: FINE_STROKES, id: mesh.freshId() }, 24);
  mesh.lathe(X, top + 5.05, Z, [[0, 0], [0.26, 0.14], [0.26, 0.34], [0, 0.5]], brass, 10);
  mesh.bar([X, top + 5.4, Z], [X, top + 7, Z], 0.025, stuff.dark(1), 5);
  // The burner on its pillar; the lens round it turns.
  pipe(mesh, [[X, top + 1, Z], [X, top + 1.4, Z]], [0.4, 0.3], brass, 10);
  mesh.lathe(X, top + 1.4, Z, [[0.2, 0], [0.42, 0.3], [0.42, 0.7], [0.2, 1]], { color: P.lampHot, glow: 3.2, map: FINE_STROKES, id: mesh.freshId() }, 10);
  lamps.push(glim(X, top + 1.9, Z, "#ffd28a", 1.5, 10), glim(...on(200, 6.2, top + 2), "#ffc878", 0.8, 6), glim(...on(330, 6.2, top + 2), "#ffc878", 0.8, 6));
}
/** The lens about its middle: ribs of glass round a bull's eye, which looks along +z. */
export const lensMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const [glass, hot, brass]: Look[] = [{ color: hex("#9fd2b4"), glow: 0.75, map: FINE_STROKES, id: 1 }, { color: hex("#ffe7ae"), glow: 3.2, map: FINE_STROKES, id: 2 }, { color: hex("#a87c34"), map: FINE_STROKES, id: 3 }] as [Look, Look, Look];
  for (const s of [1, -1]) for (const [i, r] of [0.34, 0.52, 0.7, 0.88].entries()) mesh.wire(Array.from({ length: 21 }, (_, k): Vec3 => [Math.cos((k / 20) * Math.PI * 2) * r, Math.sin((k / 20) * Math.PI * 2) * r, s * (1.12 - i * 0.1)]), i === 3 ? 0.07 : 0.05, i === 3 ? brass! : s > 0 ? glass! : brass!, 5);
  for (let k = 0; k < 14; k++) {
    const [a, b] = [(k / 14) * Math.PI * 2, ((k + 1) / 14) * Math.PI * 2];
    mesh.tri([0, 0, 1.2], [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 1.12], [Math.cos(b) * 0.32, Math.sin(b) * 0.32, 1.12], [0, 0, 1], [0, 0, 1], [0, 0, 1], hot!);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    if (Math.abs(Math.cos(a)) < 0.9) mesh.wire([-0.95, -0.5, 0, 0.5, 0.95].map((h): Vec3 => [Math.sin(a) * (1.15 - 0.35 * h * h), h, Math.cos(a) * (1.15 - 0.35 * h * h)]), 0.05, k % 2 ? glass! : brass!, 5);
  }
  return mesh;
};
/** One leaf of the gate to the wire, from its hinge along +x. */
export const wireGateMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  for (const y of [0.12, 1.12]) strut(mesh, [0, y, 0], [1.56, y, 0], 0.07, 0.07, stuff.iron(1));
  for (let i = 0; i <= 6; i++) strut(mesh, [i * 0.26, 0.1, 0], [i * 0.26, 1.16 + (i % 2) * 0.1, 0], 0.045, 0.045, stuff.dark(i));
  strut(mesh, [0, 0.15, 0], [1.56, 1.1, 0], 0.05, 0.05, stuff.rust(1));
  return mesh;
};
export function buildLight(site: Site): void {
  tower(site);
  serpent(site);
  gallery(site);
  const { mesh, stuff } = site;
  // The landing of the wire, outside the gate.
  girder(mesh, [X - rim - 0.1, top - 0.24, Z - 1.6], [X - rim - 0.1, top - 0.24, Z + 1.6], 0.3, 0.42, stuff.rust);
}
