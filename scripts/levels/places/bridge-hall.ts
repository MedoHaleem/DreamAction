import { HUB } from "../../../src/levels/places/bridge-plan";
import { DRAINS, HALL, PANES, PASSAGE, PLINTH, PUMPS, STAIR_UP, TURN, WHEELS } from "../../../src/levels/places/bridge-sluices";
import { DEEP, DOOR } from "../../../src/levels/places/bridge-tram";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { girder, P, railing, strut, stuffOf, wetOf } from "./bridge-iron";
import { cageLamp, courses, face, pipe, steps } from "./bridge-parts";
import type { Site } from "./bridge-road";
import { flags, shaft } from "./bridge-tube";

/** The sluices: a hall of stone and iron with three wheels, a passage whose panes look out into the river, and the stair up again. */

const Z = HUB.z;
type Spot2 = readonly [number, number];
const stones = (site: Site, a: Spot2, b: Spot2, high: number, from: Spot2, seed: number, holes: Parameters<typeof courses>[8] = [], low = DEEP): void => {
  const { mesh, stuff } = site;
  courses(mesh, a, b, low, DEEP + high, from, (row, n) => (row < 1 && low === DEEP ? { ...stuff.stoneDark(n), color: blend(P.stoneDark, P.moss, 0.5) } : row % 4 === 3 ? stuff.stoneLit(n) : stuff.stone(n + row * 2)), { wide: 1.05, tall: 0.5, seed }, holes);
};
const hang = ({ mesh, stuff, halos, lamps }: Site, x: number, y: number, z: number, power: number, long = 0.7): void => {
  mesh.bar([x, y + 0.4, z], [x, y + 0.4 + long, z], 0.025, stuff.dark(1), 4);
  halos.push({ at: cageLamp(mesh, x, y, z, 0.46, stuff.dark(1)), size: 0.8 });
  lamps.push(glim(x, y + 0.2, z, "#f4d7a2", power * 0.8, 6.5));
};

function hall(site: Site): void {
  const { mesh, stuff, lamps } = site;
  const { x0, x1, z0, z1, high } = HALL;
  const middle: Spot2 = [(x0 + x1) / 2, (z0 + z1) / 2];
  const roof = DEEP + high;
  flags(mesh, x0, x1, z0, z1, DEEP, 1.05, [hex("#56696a"), hex("#465a5c")], 7);
  stones(site, [x0, z0], [x0, z1], high, middle, 71, [{ from: DOOR.z0 - z0, to: DOOR.z1 - z0, low: DEEP, high: DEEP + 2.5 }]);
  stones(site, [x1, z0], [x1, z1], high, middle, 72);
  stones(site, [x0, z1], [x1, z1], high, middle, 73);
  stones(site, [x0, z0], [x1, z0], high, middle, 74, [{ from: PASSAGE.x0 - x0, to: PASSAGE.x1 - x0, low: DEEP, high: DEEP + PASSAGE.high }]);
  mesh.quad([x0, roof, z0], [x1, roof, z0], [x1, roof, z1], [x0, roof, z1], { color: hex("#22383a"), map: FINE_STROKES, id: mesh.freshId() }, [0, -1, 0]);
  for (let z = z0 + 2; z < z1; z += 3.25) girder(mesh, [x0, roof - 0.24, z], [x1, roof - 0.24, z], 0.36, 0.48, stuff.iron, z);
  for (const [x, z] of [[x0, 140.4], [x0, 146], [x1, 143], [x1, 148.4], [58.8, z1], [65.6, z1]] as const) {
    const [ex, ez] = [x === x0 ? 0.18 : x === x1 ? -0.18 : 0, z === z1 ? -0.18 : 0];
    strut(mesh, [x + ex, DEEP, z + ez], [x + ex, roof, z + ez], 0.42, 0.36, stuff.iron(z), [0, 0, 1]);
  }
  // The plinth with its two pumps.
  const p = PLINTH;
  mesh.box((p.x0 + p.x1) / 2, DEEP, (p.z0 + p.z1) / 2, p.x1 - p.x0, p.y - DEEP - 0.02, p.z1 - p.z0, stuff.stoneDark(2), "b");
  flags(mesh, p.x0, p.x1, p.z0, p.z1, p.y - 0.005, 0.95, [hex("#8b9486"), hex("#7a8579")], 8);
  for (const [a, b] of [[[p.x0, p.z0], [p.x1, p.z0]], [[p.x1, p.z0], [p.x1, p.z1]], [[p.x1, p.z1], [p.x0, p.z1]], [[p.x0, p.z1], [p.x0, p.z0]]] as const) strut(mesh, [a[0], p.y - 0.02, a[1]], [b[0], p.y - 0.02, b[1]], 0.16, 0.12, { color: P.mark, map: FINE_STROKES, id: 43 });
  PUMPS.forEach(({ x, z }, i) => pump(site, x, z, i));
  DRAINS.forEach(({ x, z }) => {
    mesh.lathe(x, DEEP - 0.01, z, [[0.78, 0], [0.78, 0.035], [0.6, 0.04], [0.6, 0.02], [0, 0.02]], { color: hex("#0d181b"), map: FINE_STROKES, id: mesh.freshId() }, 16);
    for (let k = -3; k <= 3; k++) { const w = Math.sqrt(0.6 ** 2 - (k * 0.17) ** 2); mesh.box(x + k * 0.17, DEEP + 0.01, z, 0.06, 0.035, w * 2, stuff.rust(k + 3), "b"); }
  });
  // Stands of the wheels, each with a gauge above, and the pipes that lead from one to the next.
  for (const { x, z, faces } of WHEELS) {
    const [s, c] = [Math.sin(faces), Math.cos(faces)];
    mesh.box(x + s * 0.75, DEEP, z + c * 0.75, 0.6, 1.02, 0.6, stuff.iron(1), "b");
    mesh.box(x + s * 0.75, DEEP + 1.02, z + c * 0.75, 0.7, 0.28, 0.7, stuff.rust(2), "b");
    pipe(mesh, [[x + s * 0.75, DEEP + 1.2, z + c * 0.75], [x + s * 0.9, DEEP + 3, z + c * 0.9], [x + s * 0.95, roof - 0.5, z + c * 0.95]], [0.2, 0.2, 0.2], stuff.rust(1), 9);
    const gauge: Vec3 = [x + s * 0.86, DEEP + 2.75, z + c * 0.86];
    pipe(mesh, [gauge, [gauge[0] - s * 0.14, gauge[1], gauge[2] - c * 0.14]], [0.3, 0.3], stuff.dark(1), 12);
    pipe(mesh, [[gauge[0] - s * 0.141, gauge[1], gauge[2] - c * 0.141], [gauge[0] - s * 0.15, gauge[1], gauge[2] - c * 0.15]], [0.26, 0], { color: P.cream, glow: 0.55, map: FINE_STROKES, id: mesh.freshId() }, 12);
    // Ticks and a needle that has lain at the red end for years.
    const face3 = (a: number, r: number): Vec3 => [gauge[0] - s * 0.16 + c * Math.cos(a) * r, gauge[1] + Math.sin(a) * r, gauge[2] - c * 0.16 - s * Math.cos(a) * r];
    for (let k = 0; k < 9; k++) mesh.wire([face3(-0.6 + k * 0.54, 0.18), face3(-0.6 + k * 0.54, 0.24)], 0.012, { color: k > 6 ? P.warn : hex("#1b2424"), map: FINE_STROKES, id: 60 + k }, 3);
    mesh.wire([face3(0.6, 0.06), face3(3.7, 0.19)], 0.016, { color: P.warn, map: FINE_STROKES, id: 70 }, 3);
    // A mark on the floor where he has to stand.
    for (let i = 0; i < 4; i++) mesh.box(x - s * 0.1 + c * (i - 1.5) * 0.4, DEEP + 0.008, z - c * 0.1 - s * (i - 1.5) * 0.4, 0.2, 0.012, 0.2, { color: i % 2 ? P.warn : P.mark, map: FINE_STROKES, id: 44 + (i % 2) }, "b");
    hang(site, x - s * 0.5, DEEP + 3.5, z - c * 0.5, 1.05, 1.3);
  }
  for (const [y, r] of [[4.3, 0.24], [3.8, 0.14]] as const) {
    pipe(mesh, [[x1 - 0.4, DEEP + y, z0], [x1 - 0.4, DEEP + y, z1]], [r, r], stuff.rust(r * 9), 10);
    pipe(mesh, [[x0, DEEP + y, z1 - 0.4], [x1, DEEP + y, z1 - 0.4]], [r, r], stuff.iron(r * 9), 10);
  }
  hang(site, 62.5, DEEP + 3.4, 149.6, 0.85, 1.4);
  hang(site, 62.5, DEEP + 3.4, 142.4, 0.9, 1.4);
  // What comes in from the river with the damp: a cold light under the roof and over the drains.
  for (const [x, z] of [[58.2, 140.6], [66.8, 140.6], [62.5, 146], [58.2, 151.4], [66.8, 151.4]] as const) lamps.push(glim(x, DEEP + 2.6, z, "#3f9fb0", 0.55, 8));
  // The slot in which the sluice door runs.
  for (const x of [PASSAGE.x0 - 0.12, PASSAGE.x1 + 0.12]) strut(mesh, [x, DEEP, z0 + 0.12], [x, roof - 0.5, z0 + 0.12], 0.26, 0.3, stuff.rust(x));
}
function pump({ mesh, stuff }: Site, x: number, z: number, i: number): void {
  const y = PLINTH.y;
  const green: Look = { color: hex("#2f5f58"), map: FINE_STROKES, id: mesh.freshId() };
  mesh.lathe(x, y, z, [[0.86, 0], [0.86, 0.14], [0.7, 0.2], [0.7, 1.3], [0.62, 1.62], [0.34, 1.86], [0.26, 2.1], [0, 2.2]], green, 16);
  for (const h of [0.42, 1.1]) mesh.lathe(x, y + h, z, [[0.71, 0], [0.77, 0.03], [0.77, 0.13], [0.71, 0.16]], { color: hex("#a07a3a"), map: FINE_STROKES, id: mesh.freshId() }, 16);
  const s = i ? 1 : -1;
  pipe(mesh, [[x, y + 0.75, z + 0.5], [x, y + 0.75, z + 1.3], [x + s * 0.3, y + 0.5, z + 1.8], [x + s * 0.4, y - 0.3, z + 1.95]], [0.19, 0.19, 0.19, 0.19], stuff.rust(1), 9);
  pipe(mesh, [[x, y + 2.05, z], [x, DEEP + HALL.high, z]], [0.17, 0.17], stuff.rust(2), 9);
  mesh.wire(Array.from({ length: 13 }, (_, k): Vec3 => [x + s * 0.76, y + 0.8 + Math.sin((k / 12) * Math.PI * 2) * 0.24, z + Math.cos((k / 12) * Math.PI * 2) * 0.24]), 0.035, stuff.lit(1), 5);
}

/** The panes are of thick glass in a ring of bronze. */
const PANE = { y: DEEP + 1.65, r: 0.98 } as const;
function passage(site: Site): void {
  const { mesh, stuff } = site;
  const { x0, x1, z0, z1, high } = PASSAGE;
  const inside: Spot2 = [(x0 + x1) / 2, (z0 + z1) / 2];
  flags(mesh, x0, x1, z0, z1, DEEP, 1, [hex("#4d6162"), hex("#3f5355")], 9);
  flags(mesh, TURN.x0, TURN.x1, TURN.z0, TURN.z1, DEEP, 1, [hex("#4d6162"), hex("#3f5355")], 10);
  const holes = PANES.map((z) => ({ from: z - TURN.z0 - PANE.r * 0.93, to: z - TURN.z0 + PANE.r * 0.93, low: PANE.y - PANE.r * 0.9, high: PANE.y + PANE.r * 0.9 }));
  stones(site, [x1, TURN.z0], [x1, z1], high, inside, 81, holes);
  stones(site, [x0, z0], [x0, z1], high, inside, 82);
  stones(site, [TURN.x0, TURN.z0], [x1, TURN.z0], high, [55, 106], 83);
  stones(site, [TURN.x0, TURN.z1], [x0, TURN.z1], high, [55, 106], 84);
  stones(site, [TURN.x0, TURN.z0], [TURN.x0, STAIR_UP.z0], high, [55, 106], 85);
  stones(site, [TURN.x0, STAIR_UP.z1], [TURN.x0, TURN.z1], high, [55, 106], 86);
  stones(site, [TURN.x0, STAIR_UP.z0], [TURN.x0, STAIR_UP.z1], 4.4, [55, 106], 87, [], DEEP + 2.9);
  const roof = DEEP + high;
  const ceiling: Look = { color: hex("#22383a"), map: FINE_STROKES, id: mesh.freshId() };
  mesh.quad([x0, roof, TURN.z0], [x1, roof, TURN.z0], [x1, roof, z1], [x0, roof, z1], ceiling, [0, -1, 0]);
  mesh.quad([TURN.x0, roof, TURN.z0], [x0, roof, TURN.z0], [x0, roof, TURN.z1], [TURN.x0, roof, TURN.z1], ceiling, [0, -1, 0]);
  for (let z = z0 + 2; z < z1; z += 5.1) girder(mesh, [x0, roof - 0.16, z], [x1, roof - 0.16, z], 0.3, 0.32, stuff.rust, z);
  for (let x = TURN.x0 + 2; x < x0; x += 4.4) girder(mesh, [x, roof - 0.16, TURN.z0], [x, roof - 0.16, TURN.z1], 0.3, 0.32, stuff.rust, x);
  // The river behind them, lit from above: whatever swims there is dark against it.
  const deep = ["#0f4a50", "#17686a", "#2b958a", "#4cc0a8", "#5fd0b6", "#3fab9c", "#206f72", "#134e58"].map((color) => hex(color));
  const next = random(29);
  const [from, tall, rows] = [DEEP - 1.4, 5.8, 18];
  for (let z = TURN.z0 - 2; z < z1 + 1.5; z += 1.1) for (let i = 0; i < rows; i++) {
    // In patches, each a little off its height, as light falls through water that moves.
    const k = Math.max(0, Math.min(6.99, ((i + next() * 1.6 - 0.3) / rows) * 7));
    const [low, up] = [from + (i * tall) / rows, from + ((i + 1) * tall) / rows];
    const lean = 0.12 * Math.sin(z * 1.7 + i);
    const color = blend(deep[Math.floor(k)]!, deep[Math.floor(k) + 1]!, k % 1);
    mesh.quad([x1 + 3.6, low, z + lean], [x1 + 3.6, low, z + 1.36 + lean], [x1 + 3.6, up, z + 1.36 + lean], [x1 + 3.6, up, z + lean], { color, glow: 0.3 + 0.5 * Math.sin((k / 7) * Math.PI), map: FINE_STROKES, id: mesh.freshId() }, [-1, 0, 0]);
  }
  for (const z of PANES) {
    const ring = (r: number, k: number, x: number): Vec3 => [x, PANE.y + Math.sin((k / 20) * Math.PI * 2) * r, z + Math.cos((k / 20) * Math.PI * 2) * r];
    for (let k = 0; k < 20; k++) {
      // Stone fills what the round pane leaves of its square hole.
      face(mesh, ring(PANE.r * 0.94, k, x1 - 0.01), ring(PANE.r * 0.94, k + 1, x1 - 0.01), ring(PANE.r * 1.42, k + 1, x1 - 0.01), ring(PANE.r * 1.42, k, x1 - 0.01), stuff.stoneDark(k), [x0, PANE.y, z]);
      face(mesh, ring(PANE.r * 0.94, k, x1), ring(PANE.r * 0.94, k + 1, x1), ring(PANE.r * 0.94, k + 1, x1 + 0.42), ring(PANE.r * 0.94, k, x1 + 0.42), stuff.dark(1), [x1 + 0.2, PANE.y, z]);
      if (k % 2 === 0) { const [bx, by, bz] = ring(PANE.r * 1.13, k, x1 - 0.1); mesh.box(bx, by - 0.05, bz, 0.08, 0.1, 0.1, stuff.lit(k), ""); }
    }
    mesh.wire(Array.from({ length: 25 }, (_, k) => ring(PANE.r * 1.13, (k * 20) / 24, x1 - 0.03)), 0.12, { color: hex("#a07a3a"), map: FINE_STROKES, id: mesh.freshId() }, 6);
    mesh.wire([[x1 + 0.2, PANE.y - PANE.r * 0.92, z], [x1 + 0.2, PANE.y + PANE.r * 0.92, z]], 0.035, stuff.dark(1), 4);
    // Green light falls through it onto the floor.
    for (let k = 0; k < 4; k++) mesh.box(x1 - 0.8 - k * 0.55, DEEP + 0.008, z, 0.42, 0.006, 1.7 - k * 0.24, { color: hex("#3fa58c"), glow: 0.3 - k * 0.055, map: FINE_STROKES, id: mesh.freshId() }, "b");
    site.lamps.push(glim(x1 - 0.5, PANE.y, z, "#4fd0a8", 1.05, 5.5));
  }
  for (const z of [135.6, 125.4, 115]) hang(site, x0 + 0.7, DEEP + 2.3, z, 0.8, 0.5);
  // It shows from the panes where the passage turns.
  hang(site, 60.4, DEEP + 2.3, 104.3, 1.3, 0.5);
  hang(site, 52, DEEP + 2.3, 104.2, 1.05, 0.5);
  hang(site, 45.2, DEEP + 2.3, 108.2, 1.3, 0.5);
}
function stairUp(site: Site): void {
  const { mesh, stuff, edge, lamps, halos } = site;
  const { x0, x1, z0, z1 } = STAIR_UP;
  steps(mesh, stuff.stone, "x", [x0, x1], [z0, z1], [0, DEEP], 50);
  shaft(site, "x", [x0, x1], [z0, z1], 10, 6);
  for (const [x, z, y] of [[40, z0 + 0.3, -5.2], [35.4, z1 - 0.3, -3.3], [29, z0 + 0.3, -0.7], [23.6, z1 - 0.2, 1.15]] as const) {
    halos.push({ at: cageLamp(mesh, x, y, z, 0.42, stuff.dark(1)), size: 0.8 });
    // On a stair a lamp lights what lies above it and below it: both storeys.
    for (const from of [Math.max(y, -3.1), Math.min(y, -3.4)]) lamps.push(glim(x, from, z, "#ffc070", Math.abs(from - y) < 3 ? 1.35 : 0, 8.5));
  }
  // Out into the rain, on a piece of road beside the hut.
  const [a, b] = [18.8, x0 + 0.05];
  mesh.quad([a, 0.003, Z - 4.3], [b, 0.003, Z - 4.3], [b, 0.003, z0], [a, 0.003, z0], stuff.road(2), [0, 1, 0]);
  mesh.box((a + b) / 2, -0.85, (z0 + Z - 4.5) / 2, b - a + 0.2, 0.83, Z - 4.5 - z0 + 0.2, stuff.iron(1), "b");
  for (let z = z0 + 0.4; z < Z - 4.6; z += 1.5) for (const x of [a + 0.3, b - 0.3]) if (x < 21 || z > z1) mesh.box(x, 0.003, z + 0.4, 0.5, 0.03, 1.46, stuff.kerb(z * 2), "b");
  railing(edge.mesh, edge.stuff, [a, 0, z0], [a, 0, Z - 4.5], { seed: 91 });
  railing(edge.mesh, edge.stuff, [a, 0, z0], [b - 0.3, 0, z0], { seed: 92 });
  railing(edge.mesh, edge.stuff, [b, 0, z1 + 0.3], [b, 0, Z - 4.5], { seed: 93 });
  railing(edge.mesh, edge.stuff, [21.5, 0, Z - 4.5], [b, 0, Z - 4.5], { seed: 94 });
  railing(edge.mesh, edge.stuff, [21.5, 0, Z + 4.5], [22.5, 0, Z + 4.5], { seed: 95 });
}
/** A wheel of iron, facing +z. */
export const wheelMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  const red: Look = { color: hex("#b0442f"), map: FINE_STROKES, id: 5 };
  mesh.wire(Array.from({ length: 21 }, (_, k): Vec3 => [Math.cos((k / 20) * Math.PI * 2) * 0.46, Math.sin((k / 20) * Math.PI * 2) * 0.46, 0]), 0.05, red, 6);
  for (let k = 0; k < 5; k++) mesh.bar([0, 0, 0.03], [Math.cos((k / 5) * Math.PI * 2) * 0.46, Math.sin((k / 5) * Math.PI * 2) * 0.46, 0], 0.035, red, 5);
  pipe(mesh, [[0, 0, -0.4], [0, 0, 0.1], [0, 0, 0.12]], [0.07, 0.1, 0], stuff.dark(1), 8);
  return mesh;
};
/** The door between the hall and the passage, about the middle of its foot. */
export const sluiceDoorMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  const [w, h] = [PASSAGE.x1 - PASSAGE.x0, PASSAGE.high];
  for (let i = 0; i < 6; i++) mesh.box(-w / 2 + (i + 0.5) * (w / 6), 0, 0, w / 6 - 0.03, h, 0.18, i % 2 ? stuff.iron(i) : stuff.rust(i), "");
  for (const y of [0.3, 1.5, 2.8]) mesh.box(0, y, 0.13, w, 0.24, 0.12, stuff.dark(y), "");
  for (let i = 0; i < 12; i++) for (const y of [0.42, 1.62, 2.92]) mesh.box(-w / 2 + 0.22 + i * 0.41, y - 0.04, 0.2, 0.08, 0.08, 0.05, stuff.lit(i), "");
  return mesh;
};
/** The eye behind the last pane: it looks along -x. */
export const eyeMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const disc = (r: number, tall: number, x: number, look: Look): void => {
    for (let k = 0; k < 24; k++) face(mesh, [x, 0, 0], [x, Math.sin(((k + 1) / 24) * Math.PI * 2) * tall, Math.cos(((k + 1) / 24) * Math.PI * 2) * r], [x, Math.sin((k / 24) * Math.PI * 2) * tall, Math.cos((k / 24) * Math.PI * 2) * r], [x, 0, 0], look, [-9, 0, 0]);
  };
  const ring = (r0: number, r1: number, x: number, look: (k: number) => Look): void => {
    for (let k = 0; k < 24; k++) {
      const at = (n: number, r: number): Vec3 => [x, Math.sin((n / 24) * Math.PI * 2) * r, Math.cos((n / 24) * Math.PI * 2) * r];
      face(mesh, at(k, r0), at(k + 1, r0), at(k + 1, r1), at(k, r1), look(k), [-9, 0, 0]);
    }
  };
  ring(0.98, 2.2, 0.08, (k) => ({ color: scale(hex("#1f5550"), 0.7 + (k % 3) * 0.18), skin: Skin.plain, map: FINE_STROKES, id: 10 + (k % 5) }));
  ring(0.62, 0.99, 0.03, (k) => ({ color: scale(hex("#d8861f"), 0.85 + (k % 4) * 0.1), glow: 0.95, map: FINE_STROKES, id: 20 + (k % 4) }));
  ring(0.2, 0.63, 0.02, (k) => ({ color: scale(hex("#ffcf4a"), 0.85 + (k % 5) * 0.08), glow: 1.6, map: FINE_STROKES, id: 30 + (k % 5) }));
  disc(0.17, 0.86, -0.02, { color: hex("#0b0f0e"), map: FINE_STROKES, id: 40 });
  return mesh;
};
export const lidMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  for (let i = 0; i < 5; i++) mesh.box(-0.06, i * 0.25, 0, 0.1, 0.27, 3.2, { color: scale(hex("#2b6a60"), 0.8 + (i % 3) * 0.14), map: FINE_STROKES, id: 50 + i }, "");
  return mesh;
};
/** Water that stands in the hall while it is flooded: about the middle of the floor. */
export const floodMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const next = random(21);
  const [w, d] = [HALL.x1 - HALL.x0, HALL.z1 - HALL.z0];
  const [n, m] = [26, 30];
  const at = (i: number, j: number): Vec3 => [-w / 2 + (i * w) / n + (i % n ? 0.16 * Math.sin(j * 2.1 + i) : 0), 0, -d / 2 + (j * d) / m + (j % m ? 0.16 * Math.sin(i * 1.7 + j) : 0)];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const run = 0.5 + 0.5 * Math.sin(i * 0.55 + Math.sin(j * 0.5) * 1.6 + j * 0.23);
    mesh.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), { color: blend(hex("#0f3b46"), hex("#3f7f86"), run * 0.8 + next() * 0.2), map: FINE_STROKES, id: 1 + ((i * 17 + j * 5) % 200) }, [0, 1, 0]);
  }
  // Threads of foam that lie along the stream.
  for (let i = 0; i < 130; i++) {
    const [x, z] = [(next() - 0.5) * (w - 2), (next() - 0.5) * (d - 2.4)];
    mesh.wire([0, 1, 2, 3].map((k): Vec3 => [x + Math.sin(i + k) * 0.22, 0.012, z + k * (0.2 + (i % 3) * 0.1)]), 0.02 + next() * 0.025, { color: hex("#cfe6dc"), map: FINE_STROKES, id: 201 + (i % 20) }, 3);
  }
  return mesh;
};
/** The front of the river in the tube, which comes along -x: a wall of water, and its back behind it. */
export const surgeMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const next = random(23);
  const profile = [[0.5, 0], [0.1, 0.5], [-0.2, 1.2], [-0.35, 1.9], [-0.1, 2.5], [0.7, 2.65], [1.8, 2.2], [3.4, 1.2], [5, 0.1]] as const;
  for (let j = 0; j < 10; j++) for (let i = 0; i < profile.length - 1; i++) {
    const at = (n: number, k: number): Vec3 => [profile[n]![0] + 0.22 * Math.sin(k * 1.9 + n), profile[n]![1] * (0.92 + 0.08 * Math.sin(k * 2.7)), -2.95 + k * 0.59];
    const foam = i > 2 && i < 6 ? next() < 0.75 : i === 0 ? next() < 0.6 : next() < 0.16;
    mesh.twoSided(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), { color: foam ? hex("#d6ece2") : blend(hex("#17525a"), hex("#3a918a"), i / 8 + next() * 0.3), map: FINE_STROKES, id: 1 + ((i * 31 + j * 13) % 220) });
  }
  return mesh;
};
export const EYE_AT: Vec3 = [PASSAGE.x1 + 1.05, PANE.y, PANES[PANES.length - 1]!];
export function buildHall(site: Site): void {
  const wet = { ...site, stuff: wetOf(site.mesh) };
  hall(wet);
  passage(wet);
  stairUp(site);
}
