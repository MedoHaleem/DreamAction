import { BOATS, BOW, CARGO, FALSE_VENT, HOLD, MUD, RIBS, VENTS } from "../../../src/levels/places/bridge-ships";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { house } from "./bridge-houses";
import { girder, P, palm, patch, planks, railing, strut, type Stuff, stuffOf, tones } from "./bridge-iron";
import { cageLamp, cask, chain, courses, net, openBoat, pipe, plates } from "./bridge-parts";
import type { Site } from "./bridge-road";

/** The graveyard in the crook of the bridge: mud, the boats that sleep on it, and the steamer on her side with her hold and her bow. */

const clay = [hex("#3d4c47"), hex("#46564c"), hex("#37463f"), hex("#4f5b4b")] as const;

/** Mud from edge to edge, with banks that go down into the river, ruts, puddles and what the tide left. */
function mud(site: Site): void {
  const { mesh, stuff } = site;
  const next = random(91);
  const flats = [[8.4, 44, -2.6, 11], [8.4, 35, 11, 16.8], [35, 39.5, 11, 15], [14, 32, 16.8, 21.4], [17.4, 30, 21.4, 25.5]] as const;
  flats.forEach(([x0, x1, z0, z1], i) => {
    mesh.box((x0 + x1) / 2, MUD - 0.9, (z0 + z1) / 2, x1 - x0 + 2.6, 0.4, z1 - z0 + 2.6, { color: scale(clay[2], 0.75), skin: Skin.stone, id: mesh.freshId() }, "b");
    mesh.box((x0 + x1) / 2, MUD - 0.6, (z0 + z1) / 2, x1 - x0 + 1.2, 0.36, z1 - z0 + 1.2, { color: scale(clay[1], 0.85), skin: Skin.stone, id: mesh.freshId() }, "b");
    mesh.quad([x0, MUD, z1], [x1, MUD, z1], [x1, MUD, z0], [x0, MUD, z0], { color: clay[0], skin: Skin.stone, id: 60 }, [0, 1, 0]);
    const many = Math.round(((x1 - x0) * (z1 - z0)) / 7);
    for (let k = 0; k < many; k++) {
      const [x, z, w] = [x0 + 0.8 + next() * (x1 - x0 - 1.6), z0 + 0.8 + next() * (z1 - z0 - 1.6), 0.8 + next() * 1.8];
      const wet = next() < 0.34;
      patch(mesh, x, MUD + 0.004 + k * 0.00004, z, w, w * (0.5 + next() * 0.5), { color: wet ? blend(P.puddle, clay[2], 0.35) : scale(clay[(k + i) % 4]!, 0.85 + next() * 0.35), skin: wet ? Skin.plain : Skin.stone, id: mesh.freshId() }, k + i * 97);
    }
  });
  const weed: Look = { color: hex("#3f6b4c"), map: FINE_STROKES, id: mesh.freshId() };
  for (let k = 0; k < 46; k++) {
    const [x, z, w] = [9 + next() * 33, -2 + next() * 17, 0.12 + next() * 0.26];
    if (x > 23.4 && x < 44.4 && z < 7.6) continue;
    if (k % 3) mesh.turnedBox(x, MUD - 0.03, z, w * 1.5, w * 0.7, w, next() * 3, stuff.stoneDark(k));
    else for (let n = 0; n < 4; n++) mesh.wire([[x, MUD, z], [x + (next() - 0.5) * 0.5, MUD + 0.22, z + (next() - 0.5) * 0.4], [x + (next() - 0.5) * 0.9, MUD + 0.05, z + (next() - 0.5) * 0.8]], 0.02, weed, 3);
  }
  // Boots' prints of lead, full of water, that come out of the river: he is here already.
  for (let k = 0; k < 9; k++) patch(mesh, 23.4 - k * 0.62 + (k % 2) * 0.1, MUD + 0.012, 9.6 - k * 0.86 + (k % 2 ? 0.17 : -0.17), 0.22, 0.42, { color: P.puddle, id: 77, map: FINE_STROKES }, 300 + k);
}

/** The wall under the promenade and the town's bank, as one sees them from below. */
function banks(site: Site): void {
  const { mesh, stuff } = site;
  const stone = (row: number, n: number): Look => (row < 2 ? { ...stuff.stoneDark(row * 3 + n), color: blend(P.stoneDark, P.moss, 0.45) } : stuff.stone(row * 2 + n * 3));
  courses(mesh, [8.42, -2.6], [8.42, 17], -2, -0.05, [20, 6], stone, { wide: 1.1, tall: 0.46, seed: 3 });
  mesh.box(7.7, -0.16, 3, 1.5, 0.16, 28, stuff.stoneLit(3), "b");
  courses(mesh, [8, -2.58], [64, -2.58], -3, 0.2, [30, 10], stone, { wide: 1.2, tall: 0.46, seed: 4 });
  mesh.box(36, 0.2, -3.1, 56, 0.16, 1.1, stuff.stoneLit(1), "b");
  mesh.box(49, -4, -3.5, 31, 4.1, 0.6, stuff.stone(2), "b");
  // The town goes on behind it.
  mesh.quad([34, -0.02, -4], [66, -0.02, -4], [66, -0.02, -34], [34, -0.02, -34], { color: P.road, skin: Skin.road, id: mesh.freshId() });
  for (const [x, wide, high] of [[40, 10, 15], [50.5, 10, 12], [61, 10, 18]] as const) house(mesh, { at: [x, 0, -18.6 - (x % 3) * 0.5], faces: "+z", wide, high, deep: 9, tone: blend(hex("#4f7074"), hex("#927a62"), (x % 7) / 7), seed: x + 11 });
  for (const [x, high] of [[37, 7], [46, 8.2], [55, 7.4]] as const) palm(mesh, x, 0, -6.2, high, [-0.9, 0.4], x);
  railing(site.edge.mesh, site.edge.stuff, [34, 0.36, -3.1], [64, 0.36, -3.1], { seed: 61, plain: true, gone: [[0.3, 0.42]] });
  // Two big mouths of drains, one with a grating.
  for (const [x, r] of [[13, 0.62], [20.4, 0.5]] as const) {
    for (let i = 0; i < 12; i++) {
      const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2];
      const at = (t: number, k: number): Vec3 => [x + Math.cos(t) * k, -0.62 + Math.sin(t) * k * 0.86, -2.55];
      mesh.twoSided(at(a, r), at(b, r), at(b, r + 0.2), at(a, r + 0.2), stuff.stoneLit(i));
      mesh.tri([x, -0.62, -2.55], at(a, r), at(b, r), [0, 0, 1], [0, 0, 1], [0, 0, 1], { color: P.hole, id: 6, map: FINE_STROKES });
    }
    if (x < 15) for (const d of [-0.36, -0.12, 0.12, 0.36]) mesh.bar([x + d, -1.1, -2.5], [x + d, -0.14, -2.5], 0.03, stuff.rust(1), 5);
    mesh.quad([x - 0.3, -1.29, -1.2], [x + 0.3, -1.29, -1.2], [x + 0.26, -1.12, -2.5], [x - 0.26, -1.12, -2.5], { color: P.puddle, id: 78, map: FINE_STROKES });
  }
}

const PAINTS = ["#8a4d3c", "#3f6f72", "#a98a48", "#5a6d58", "#6d4a55", "#47637c"] as const;
/** They lie in rows as in a dormitory: each has a net drawn up to its bow like a blanket. */
function sleepers(site: Site): void {
  const { mesh, stuff, lamps, halos } = site;
  BOATS.forEach(({ x, z, long, wide, turn, cabin }, i) => {
    const put = openBoat(mesh, stuff, { x, y: MUD - 0.12, z, long, wide, high: 0.98, turn, leans: i % 2 ? 0.09 : -0.07 }, tones(mesh, hex(PAINTS[i]!), { map: FINE_STROKES }, 0.26), i * 5 + 2);
    const rope: Look = { color: scale(P.rope, 0.72 + (i % 3) * 0.14), map: FINE_STROKES, id: mesh.freshId() };
    if (!cabin) {
      net(mesh, put(-long * 0.92, 1.0, -wide * 0.98), put(-long * 0.92, 1.0, wide * 0.98), put(long * 0.42, 1.04, wide * 0.9), put(long * 0.42, 1.04, -wide * 0.9), 7, 9, 0.16, rope);
      // Its floats are the buttons, and an oar lies where an arm would.
      for (let k = 0; k < 5; k++) { const [px, py, pz] = put(long * 0.42, 1.06, -wide * 0.7 + k * wide * 0.35); mesh.lathe(px, py - 0.05, pz, [[0, 0], [0.09, 0.04], [0.09, 0.1], [0, 0.14]], { color: hex("#b0603a"), map: FINE_STROKES, id: mesh.freshId() }, 7); }
      strut(mesh, put(-long * 0.7, 1.08, wide * 0.3), put(long * 0.75, 1.12, wide * 0.52), 0.05, 0.05, stuff.plank(i));
      const [bx, by, bz] = put(-long * 0.8, 1.05, -wide * 0.3);
      strut(mesh, [bx, by, bz], put(-long * 1.02, 1.04, -wide * 0.42), 0.22, 0.03, stuff.plank(i + 2));
    } else {
      // The wheelhouse in which somebody left the light on.
      const [cx, , cz] = put(-1.2, 0, 0);
      const wood = tones(mesh, hex("#a59a7c"), { map: FINE_STROKES }, 0.15);
      mesh.turnedBox(cx, MUD + 0.6, cz, 1.62, 0.75, 1.8, turn, wood(1));
      mesh.turnedBox(cx, MUD + 1.35, cz, 1.5, 0.62, 1.68, turn, { color: P.window, glow: 1.9, map: FINE_STROKES, id: mesh.freshId() });
      for (const a of [-0.78, -0.26, 0.26, 0.78]) for (const e of [-0.86, 0.86]) { const [px, , pz] = put(-1.2 + e, 0, a); mesh.turnedBox(px, MUD + 1.3, pz, 0.08, 0.72, 0.08, turn, wood(3)); }
      for (const a of [-0.3, 0.3]) for (const e of [-0.79, 0.79]) { const [px, , pz] = put(-1.2 + a, 0, e); mesh.turnedBox(px, MUD + 1.3, pz, 0.08, 0.72, 0.08, turn, wood(2)); }
      mesh.turnedBox(cx, MUD + 1.98, cz, 1.95, 0.1, 2.15, turn, stuff.dark(1));
      mesh.lathe(cx, MUD + 2.08, cz, [[0.1, 0], [0.09, 0.42], [0.17, 0.46], [0, 0.58]], stuff.dark(2), 7);
      halos.push({ at: [cx, MUD + 1.7, cz], size: 0.8 });
      lamps.push(glim(cx, 0.6, cz, "#ffb95e", 1.25, 8));
    }
    const [ax, , az] = put(long * 1.5, 0, wide * 0.5);
    mesh.wire([put(long * 0.96, 0.9, 0), [ax, MUD + 0.05, az], [ax + 0.4, MUD + 0.03, az + 0.3]], 0.025, rope, 4);
  });
}

/** The steamer lies on her side. What was her deck is a wall with hatches, what was her bottom is the other, and her side is the roof. */
function steamer(site: Site): void {
  const { mesh, stuff, lamps, halos } = site;
  const { x0, x1, z0, z1, middle } = HOLD;
  const far = BOW.x0;
  const red = tones(mesh, hex("#7a3d2e"), { map: FINE_STROKES }, 0.3);
  const black = tones(mesh, blend(P.ironDark, P.steel, 0.3), { map: FINE_STROKES }, 0.24);
  const half = (z1 - z0) / 2 + 0.3;
  // Her bottom bulges out towards the town, red; her side goes over him, black, with plates missing through which the sky looks in.
  const shell = (u: number, v: number): Vec3 => {
    const a = v * Math.PI;
    const bulge = 1 + 0.14 * Math.sin(u * Math.PI);
    return [x0 + (far - x0) * u, MUD - 0.2 + Math.sin(a) ** 0.62 * 4.9 * (0.9 + 0.1 * bulge), middle - Math.cos(a) * half * (Math.cos(a) > 0 ? bulge : 1)];
  };
  const holes = new Set(["3-6", "4-6", "4-7", "7-7", "8-7", "8-6", "11-6", "11-5", "2-9"]);
  plates(mesh, shell, 14, 14, (n) => (n % 2 ? red(n) : black(n)), { gone: (i, j) => holes.has(`${i}-${j}`), rivet: stuff.dark(2), seed: 7 });
  // Frames inside of her, like the ribs of what has eaten him.
  for (const x of RIBS) {
    for (const [z, e] of [[z0, 1], [z1, -1]] as const) mesh.box(x, MUD, z + e * 0.3, 0.26, 2.2, 0.6, stuff.rust(x * 2), "b");
    const u = (x - x0) / (far - x0);
    for (let k = 1; k < 11; k++) {
      const [a, b] = [shell(u, k / 12), shell(u, (k + 1) / 12)];
      strut(mesh, [a[0], a[1] - 0.14, a[2]], [b[0], b[1] - 0.14, b[2]], 0.2, 0.26, stuff.rust(k + x), [1, 0, 0], false);
    }
  }
  for (const k of [0.3, 0.5, 0.7]) { const [a, b] = [shell(0.01, k), shell(0.99, k)]; girder(mesh, [a[0], a[1] - 0.36, a[2]], [b[0], b[1] - 0.36, b[2]], 0.2, 0.3, stuff.iron, k * 9); }
  // Her stern is open where the screw was, her other end where the bulkhead has rusted through.
  for (const [x, a, b, high] of [[x0, z0, 0.9, 3.2], [x0, 3.9, z1, 3], [x1, z0, 1, 3.2], [x1, 4.6, z1, 3.1]] as const) plates(mesh, (u, v) => [x + 0.06 * Math.sin(v * 5 + u * 3), MUD + high * v, a + (b - a) * u + (u > 0.9 && a === z0 ? 0.16 * Math.sin(v * 11) : 0)], 3, 5, red, { rivet: stuff.dark(1), seed: x });
  // What is left of the screw lies before it: two blades out of the mud.
  for (const [a, long] of [[0.5, 1.9], [2.2, 1.4]] as const) plates(mesh, (u, v) => [22.1 + Math.cos(a) * long * u + (v - 0.5) * 0.35, MUD - 0.1 + Math.sin(a) * long * u, 5.6 + (v - 0.5) * 0.9 * Math.sin(u * 2.6 + 0.4)], 4, 2, tones(mesh, hex("#a8823f"), { map: FINE_STROKES }, 0.2), { seed: 3 });
  // Rails on which the crates hang: the way each of them goes is worn bright in the floor.
  for (const x of CARGO.xs) {
    for (const d of [-0.7, 0.7]) mesh.box(x + d, MUD, middle, 0.16, 0.03, z1 - z0 - 1.3, stuff.lit(x), "b");
    mesh.box(x, MUD + 0.001, middle, 1.1, 0.012, z1 - z0 - 1.4, { color: hex("#6b7a72"), id: mesh.freshId(), map: FINE_STROKES }, "b");
    girder(mesh, [x, 2.7, z0 + 0.7], [x, 2.7, z1 - 0.7], 0.18, 0.24, stuff.dark, x);
  }
  // A lamp swings in each safe place between two lanes, brighter towards the way out.
  for (const [x, z, power] of [[26.2, 0, 0.9], [30.1, 5.4, 1], [33.8, -0.2, 1.05], [36.9, 3.4, 1.2]] as const) {
    chain(mesh, [x, 3.1, z], [x, 1.9, z], 0, stuff.dark(1), 0.08);
    const at = cageLamp(mesh, x, 1.45, z, 0.36, stuff.dark(2));
    halos.push({ at, size: 0.55 });
    lamps.push(glim(x, 1.6, z, "#ffb45a", power, 6.5));
  }
  // Her funnel has broken off and lies on the mud beside her, still with its two rings.
  pipe(mesh, [[37.2, MUD + 0.75, 9.4], [40, MUD + 0.8, 9.9], [43, MUD + 0.62, 10.2]], [0.95, 0.92, 0.9], black(2), 14, stuff.dark(3));
  for (const k of [0.3, 0.46]) pipe(mesh, [[37.2 + 5.8 * k, MUD + 0.76, 9.4 + 0.85 * k], [37.7 + 5.8 * k, MUD + 0.76, 9.48 + 0.85 * k]], [0.99, 0.99], { color: hex("#c8923e"), map: FINE_STROKES, id: mesh.freshId() }, 14);
  // Up through her to the bow: planks over a bent bulkhead.
  const [a, b] = [HOLD.x1, BOW.x0];
  for (let x = a; x < b - 0.05; x += 0.34) {
    const y = (at: number): number => MUD + ((BOW.y - MUD) * (at - a)) / (b - a);
    mesh.quad([x, y(x) + 0.03, 4.55], [x + 0.31, y(x + 0.31) + 0.03, 4.55], [x + 0.31, y(x + 0.31) + 0.03, 1.05], [x, y(x) + 0.03, 1.05], stuff.plank(Math.round(x * 5)));
    mesh.box(x + 0.02, y(x) + 0.03, 2.8, 0.06, 0.05, 3.3, stuff.lit(x * 3), "b");
  }
}

/** One ventilator, bent like an ear; `heading` is where it listens. */
export function vent(mesh: PaintMesh, stuff: Stuff, x: number, y: number, z: number, heading: number, seed = 0): void {
  const [s, c] = [Math.sin(heading), Math.cos(heading)];
  const paint = tones(mesh, hex("#c9bd9b"), { map: FINE_STROKES }, 0.14)(seed);
  mesh.lathe(x, y, z, [[0.44, 0], [0.42, 0.1], [0.3, 0.14], [0.3, 0.2]], stuff.rust(seed), 10);
  pipe(mesh, [[x, y + 0.1, z], [x, y + 0.95, z], [x + s * 0.06, y + 1.22, z + c * 0.06], [x + s * 0.24, y + 1.42, z + c * 0.24], [x + s * 0.46, y + 1.47, z + c * 0.46], [x + s * 0.56, y + 1.47, z + c * 0.56]], [0.27, 0.27, 0.3, 0.38, 0.47, 0.5], paint, 12, { color: hex("#b0442f"), map: FINE_STROKES, id: mesh.freshId() });
  mesh.lathe(x, y + 0.72, z, [[0.27, 0], [0.31, 0.03], [0.31, 0.09], [0.27, 0.12]], stuff.dark(1), 10);
}
export const falseVentMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  vent(mesh, stuffOf(mesh), 0, 0, 0, -1.9, 2);
  return mesh;
};
/** Her bow stands level again: a deck with a windlass, the ventilators, and the mast that has fallen over its end. */
function bow(site: Site): void {
  const { mesh, stuff, edge, lamps, halos } = site;
  const { x0, x1, z0, z1, y } = BOW;
  const black = tones(mesh, blend(P.ironDark, P.steel, 0.3), { map: FINE_STROKES }, 0.24);
  planks(mesh, stuff, x0, x1, z0, z1, y + 0.012, "x", { wide: 0.24, thick: 0.1, seed: 44 });
  for (const [z, e] of [[z0, -1], [z1, 1]] as const) {
    plates(mesh, (u, v) => [x0 - 1 + (x1 - x0 + 1.4) * u, -3 + (y + 3) * v, z + e * 0.08 - e * (1 - v) * (0.5 + u)], 7, 5, (n) => (n > 2 ? stuff.rust(n) : black(n)), { rivet: stuff.dark(2), seed: 13 });
    railing(edge.mesh, edge.stuff, [x0, y, z], [x1, y, z], { seed: 62 + e, gone: e > 0 ? [[0.42, 0.56]] : [] });
    mesh.box((x0 + x1) / 2, y - 0.02, z, x1 - x0, 0.14, 0.18, stuff.lit(1), "b");
  }
  for (const [a, b] of [[z0, 3.3], [6.5, z1]] as const) railing(edge.mesh, edge.stuff, [x1, y, a], [x1, y, b], { seed: 65, every: 1.2 });
  // The stem, and an anchor that never went down.
  plates(mesh, (u, v) => [x1 + 1.9 * v * Math.sin(u * Math.PI) ** 0.7 + 0.05, -3 + (y + 3) * v, z0 + (z1 - z0) * u], 8, 5, black, { rivet: stuff.dark(2), seed: 21, gone: (i, j) => j === 4 && i > 3 && i < 7 });
  chain(mesh, [x1 - 1.5, y + 0.25, -0.2], [x1 + 0.6, y + 0.1, -0.9], 0.05, stuff.rust(2), 0.2);
  // The windlass.
  mesh.bar([46.2, y + 0.42, -0.9], [46.2, y + 0.42, 0.4], 0.26, stuff.rust(1), 10);
  for (const z of [-1, 0.5]) mesh.box(46.2, y, z, 0.6, 0.72, 0.12, stuff.dark(1), "b");
  VENTS.forEach(({ x, z }, i) => vent(mesh, stuff, x, y, z, [2.6, 0.7, -2.4, 1.2, -0.6][i]!, i));
  cask(mesh, stuff, [44.4, y, 3.2], [44.4, y + 0.9, 3.2], 0.34);
  // Two lamps on the rails, and one at the place where the mast goes down to the river's bed.
  for (const [x, z, power] of [[45.6, z1, 0.9], [49, z0, 0.95], [x1, 6.6, 1.15]] as const) {
    strut(mesh, [x, y, z], [x, y + 1.9, z], 0.08, 0.08, stuff.iron(1));
    const at = cageLamp(mesh, x, y + 1.9, z, 0.4, stuff.dark(1));
    halos.push({ at, size: 0.7 });
    lamps.push(glim(x, y + 2, z, "#ffc070", power, 8));
  }
}
/** The net over her stern, hung in the opening. */
export const hullNetMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  net(mesh, [0, 2.3, 0.8], [0, 2.3, 4], [0, 0, 4], [0, 0, 0.8], 11, 8, 0.06, { color: scale(P.rope, 0.95), map: FINE_STROKES, id: mesh.freshId() }, 0.022);
  strut(mesh, [0, 2.34, 0.7], [0, 2.34, 4.1], 0.08, 0.08, stuffOf(mesh).rust(1));
  return mesh;
};
/** A crate of cargo on its chains, about the foot of its middle. */
export const cargoMesh = (seed: number): PaintMesh => {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  const [w, d, high] = [CARGO.hw * 2, CARGO.hd * 2, 1.5];
  const board = tones(mesh, hex(["#8c6f4a", "#7a7c5c", "#93604a"][seed % 3]!), { skin: Skin.wood, map: FINE_STROKES }, 0.22);
  for (let i = 0; i < 5; i++) mesh.box(0, 0.05 + (i * high) / 5, 0, w, high / 5 - 0.03, d, board(i + seed), i ? "" : "");
  for (const x of [-1, 1]) for (const z of [-1, 1]) mesh.box((x * w) / 2, 0.02, (z * d) / 2, 0.14, high + 0.08, 0.14, stuff.iron(1), "b");
  for (const s of [-1, 1]) {
    strut(mesh, [-w / 2, 0.2, (s * d) / 2 + s * 0.03], [w / 2, high - 0.1, (s * d) / 2 + s * 0.03], 0.05, 0.18, board(4));
    strut(mesh, [(s * w) / 2 + s * 0.03, 0.2, -d / 2], [(s * w) / 2 + s * 0.03, high - 0.1, d / 2], 0.05, 0.18, board(2));
    // Which way up it should be: an arrow, and nobody cared.
    mesh.box(s * 0.35, high * 0.42, d / 2 + 0.05, 0.1, 0.5, 0.02, { color: P.warn, id: 33, map: FINE_STROKES }, "");
    for (const e of [-1, 1]) chain(mesh, [(s * w) / 2, high, (e * d) / 2], [0, 3.9, 0], 0, stuff.dark(2), 0.12);
  }
  return mesh;
};
/** Where the false one stands, until it turns its head. */
export const FALSE_AT: Vec3 = [FALSE_VENT.x, BOW.y, FALSE_VENT.z];

export function buildGraveyard(site: Site): void {
  mud(site);
  banks(site);
  sleepers(site);
  steamer(site);
  bow(site);
  // The street lamps above shine down over the wall, and one lantern on a pole marks the open stern.
  const { mesh, stuff, lamps, halos } = site;
  for (const [x, z] of [[22.6, 7.4], [12, 14.6]] as const) {
    strut(mesh, [x, MUD - 0.1, z], [x + 0.12, MUD + 2.4, z], 0.1, 0.1, stuff.plank(x));
    halos.push({ at: cageLamp(mesh, x + 0.12, MUD + 2.4, z, 0.42, stuff.dark(1)), size: 0.75 });
    lamps.push(glim(x, 1.2, z, "#ffbe6a", 1.15, 9));
  }
  site.shades.push({ x: (HOLD.x0 + BOW.x0) / 2, z: HOLD.z0 - 0.25, hw: (BOW.x0 - HOLD.x0) / 2, hd: 0.25 }, { x: (HOLD.x0 + BOW.x0) / 2, z: HOLD.z1 + 0.25, hw: (BOW.x0 - HOLD.x0) / 2, hd: 0.25 });
}
