import { bedAt, GLASS, LOFT, POPPIES } from "../../../src/levels/places/pharmacy-garden";
import { hex, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { cross } from "./pharmacy-front";
import { type Fitter, fine, type Frame, frame, type Range, shaded, TINT } from "./pharmacy-kit";
import { BRASS, BRASS_DARK, drum, HALF, hoop, plain, reading, shell, sideOf, TAU } from "./pharmacy-rooms";

/** Where he collects: the house of glass under the night sky, the round one with the poppies, and the loft where bundles dry. All that stands still. */

const LEAF = ["#2f6b4a", "#3d7f52", "#27583f", "#4f8f58", "#2a6458"].map(hex);
const EARTH = hex("#3a3026");
const BRICK = hex("#6b6a5c");
const CLAY = hex("#9a5c3c");
const GLASS_TINT = hex("#5f9aa0");

/** A leaf: two flat halves with a fold between them. */
function leaf(at: Fitter, [x, y, z]: Vec3, a: number, long: number, wide: number, rise: number, color: Rgb): void {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const p = (out: number, up: number, side: number): Vec3 => [x + s * out + c * side, y + up, z + c * out - s * side];
  const [tip, mid] = [p(long, rise * 0.55, 0), p(long * 0.5, rise, 0)];
  const look = fine(color);
  for (const side of [-1, 1]) {
    const edge = p(long * 0.45, rise * 0.82, side * wide);
    at.mesh.twoSided([x, y, z], edge, tip, mid, side < 0 ? look : fine(shaded(color, 1.3)));
  }
}
function bush(at: Fitter, x: number, y: number, z: number, size: number): void {
  const n = 6 + Math.floor(at.next() * 4);
  const turn = at.next() * 6;
  for (let i = 0; i < n; i++) leaf(at, [x, y, z], turn + (i / n) * TAU, size * at.between(0.7, 1.1), size * 0.2, size * at.between(0.35, 0.9), at.pick(LEAF));
}
/** Foxglove: a stem as high as his shoulder with bells down one side. */
function foxglove(at: Fitter, x: number, y: number, z: number, high: number, color: Rgb): void {
  const lean = at.between(-0.1, 0.1);
  at.mesh.bar([x, y, z], [x + lean, y + high, z], 0.016, fine(LEAF[1]!), 4);
  for (let i = 0; i < 8; i++) {
    const [k, a] = [0.4 + i * 0.072, i * 2.4];
    const r = 0.055 * (1.35 - k);
    at.mesh.lathe(x + lean * k + Math.sin(a) * 0.05, y + high * k - 0.06, z + Math.cos(a) * 0.05, [[r * 1.5, 0], [r, 0.05], [0, 0.09]], fine(color, { glow: 0.25 }), 5);
  }
  for (let i = 0; i < 4; i++) leaf(at, [x, y, z], i * 1.6 + lean * 20, 0.3, 0.07, 0.12, at.pick(LEAF));
}
function pot(at: Fitter, x: number, z: number, r: number, y = 0): void {
  at.mesh.lathe(x, y, z, [[r * 0.68, 0], [r, r * 1.3], [r * 1.12, r * 1.3], [r * 1.12, r * 1.6], [r * 0.95, r * 1.6], [0, r * 1.45]], fine(shaded(CLAY, at.between(0.75, 1.15))), 10);
  bush(at, x, y + r * 1.4, z, r * 2);
}
/** A bed of brick with dark earth. */
function bed(at: Fitter, [x0, x1, z0, z1]: readonly [number, number, number, number], high: number): void {
  at.mesh.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, high, z1 - z0, fine(BRICK));
  at.mesh.box((x0 + x1) / 2, high - 0.02, (z0 + z1) / 2, x1 - x0 + 0.08, 0.08, z1 - z0 + 0.08, fine(shaded(BRICK, 1.3)));
  at.mesh.box((x0 + x1) / 2, high + 0.05, (z0 + z1) / 2, x1 - x0 - 0.3, 0.03, z1 - z0 - 0.3, fine(EARTH));
}
/** What is seen through the panes: black backs of the pharmacy, a few windows still lit, and over them the sky. */
function backs(at: Fitter, f: Frame, u0: number, u1: number, low = 5, deep = 1.2): void {
  for (let u = u0; u < u1; ) {
    const [wide, high] = [at.between(4, 7), at.between(low, low + 2.4)];
    const to = Math.min(u1, u + wide);
    at.slab(f, [u, to], [0, high], [-deep, at.between(-0.4, 0)], fine(shaded(hex("#27405a"), at.between(0.55, 0.85))), "u");
    at.slab(f, [u - 0.1, to + 0.1], [high, high + 0.16], [-deep - 0.1, 0.12], fine(hex("#16263a")), "");
    if (at.next() < 0.6) at.slab(f, [u + wide * 0.3, u + wide * 0.3 + 0.5], [high, high + 1.1], [-0.9, -0.4], fine(hex("#1d3046")), "u");
    for (let k = 0; k < 2; k++) if (at.next() < 0.4) at.panel(f, [u + 1 + k * 1.7, u + 1.8 + k * 1.7], [high - 2.2, high - 1.1], 0.02, fine(at.next() < 0.5 ? hex("#ffcf86") : TINT.tube, { glow: 1.1 }));
    u = to;
  }
}
const OUTER = hex("#1d3148");
/** The outside of a passage that is seen through the panes: its two long walls, as far as `high`. The northern one may begin further east. */
function outside(at: Fitter, [x0, x1, z0, z1]: readonly [number, number, number, number], alongX: boolean, high: number, north0 = x0): void {
  const look = plain(at, OUTER);
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const half = (alongX ? x1 - x0 : z1 - z0) / 2;
  const [one, other] = alongX ? [frame(x, z0 - 0.2, Math.PI), frame(x, z1 + 0.2, 0)] : [frame(x0 - 0.2, z, -HALF), frame(x1 + 0.2, z, HALF)];
  at.panel(one, [-half, half], [0, high], 0, look);
  at.panel(other, [-half + north0 - x0, half], [0, high], 0, look);
}
/** The outer walls of store, cold room, watched shelves and loft: without them one would look into those rooms from the house of glass. */
function outerWalls(at: Fitter): void {
  const look = plain(at, OUTER);
  const store = frame(-9.45, 0, -HALF);
  for (const [z, to, y0, y1] of [[92.6, 129.7, 0, 8.3], [129.7, 133.1, 3.6, 8.3], [133.1, 137.4, 0, 8.3], [137.4, 141.2, 0, 5.6]] as const) at.panel(store, [z, to], [y0, y1], 0, look);
  // The cold room, further off, so that the great cross still stands over it; the duct of ice leads into it.
  for (const [z, to, y0] of [[141.2, 143.7, 0], [143.7, 147.1, 3.05], [147.1, 147.9, 0]] as const) at.panel(frame(-5.15, 0, -HALF), [z, to], [y0, 5.6], 0, look);
  at.panel(frame(0, 147.8, Math.PI), [5.15, 8.9], [0, 5.9], 0, look);
  at.panel(frame(-8.9, 0, -HALF), [147.8, 165.3], [0, 5.9], 0, look);
  // As high as the ceiling behind it, which is arched.
  const [from, long, steps] = [-36.3, 19.6, 8];
  const top = (i: number): number => 5.62 + 0.8 * Math.sin((i / steps) * Math.PI);
  const x = (i: number): number => from + (long * i) / steps;
  for (let i = 0; i < steps; i++) at.mesh.quad([x(i + 1), 0, 139.75], [x(i), 0, 139.75], [x(i), top(i), 139.75], [x(i + 1), top(i + 1), 139.75], look);
  at.panel(frame(-38.7, 0, HALF), [-141, -134.6], [0, 5.3], 0, look);
  at.panel(frame(-37.5, 140.8, Math.PI), [-1.2, 1.2], [0, 5.3], 0, look);
}
/** Streaks where light runs over panes that cannot be painted. */
function glints(at: Fitter, f: Frame, u: Range, y: Range): void {
  const [w, h] = [u[1] - u[0], y[1] - y[0]];
  if (w < 0.5 || at.next() < 0.45) return;
  const [a, wide] = [u[0] + w * at.between(0.12, 0.4), w * at.between(0.06, 0.16)];
  const lean = Math.min(w * 0.4, h * 0.3);
  at.mesh.quad(f.at(a, y[0] + h * 0.12, 0.01), f.at(a + wide, y[0] + h * 0.12, 0.01), f.at(a + wide + lean, y[1] - h * 0.12, 0.01), f.at(a + lean, y[1] - h * 0.12, 0.01), fine(GLASS_TINT, { glow: 0.3 }));
}

export function glassHouse(at: Fitter): void {
  const { mesh } = at;
  const { x0, x1, z0, z1, high, high0, stove, beds, taps } = GLASS;
  // From the store he comes through a short passage of brick.
  shell(at, [-14, -9.1, 129.9, 132.9], { x0: [[129.9, 132.9]], x1: [[129.9, 132.9]] }, { high: 3.6, paint: hex("#5d8070"), without: ["x0", "x1"] });
  outside(at, [-14, -9.45, 129.9, 132.9], true, 3.62);
  outerWalls(at);
  at.pipe([[-9.2, 2.9, 130.1], [-14.6, 2.9, 130.1], [-14.6, 2.9, 135.6]], 0.11, hex("#b0603c"));
  const inside = [x0, x1, z0, z1] as const;
  const eaves = 4.1;
  const doors = { x0: [117.4, 120.6], x1: [129.9, 132.9] } as const;
  const steel = fine(hex("#8fb3a6"), { id: mesh.freshId() });
  for (const side of ["x0", "x1", "z0", "z1"] as const) {
    const { f, range } = sideOf(inside, side);
    const alongZ = side === "x0" || side === "x1";
    const [from, to] = alongZ ? [z0, z1] : [x0, x1];
    const door = side === "x0" ? doors.x0 : side === "x1" ? doors.x1 : null;
    const bays = Math.round((to - from) / 1.6);
    for (let i = 0; i <= bays; i++) {
      const p = from + ((to - from) * i) / bays;
      if (door && p > door[0] + 0.02 && p < door[1] - 0.02) continue;
      const u = range(p, p)[0];
      at.slab(f, [u - 0.035, u + 0.035], [0.7, eaves], [-0.06, 0.05], steel);
      const next = from + ((to - from) * (i + 1)) / bays;
      if (i < bays && !(door && next > door[0] && p < door[1])) {
        glints(at, f, range(p, next), [0.8, 2.4]);
        glints(at, f, range(p, next), [2.5, eaves]);
      }
    }
    for (const [a, b] of door ? [[from, door[0]], [door[1], to]] as const : [[from, to]] as const) {
      at.wall(f, range(a, b), [0, 0.7], { dado: 0.7, tile: BRICK });
      at.slab(f, range(a, b), [0.7, 0.78], [-0.12, 0.12], steel);
      at.slab(f, range(a, b), [2.42, 2.48], [-0.05, 0.04], steel);
    }
    at.slab(f, range(from, to), [eaves, eaves + 0.14], [-0.1, 0.1], steel);
    if (!door) continue;
    at.border(f, range(door[0], door[1]), [0, 3.2], [-0.1, 0.12], 0.13, fine(TINT.steelPale), false);
    if (side === "x0") {
      cross(at, f, 3.72, 0.34, 0.12);
      at.lamps.push(glim(x0 + 1, 3.4, 119, "#7dedbb", 1, 6));
    }
  }
  // The roof: ribs that meet at a ridge, and panes between them, so few that the sky is what one sees.
  const ridge = (x0 + x1) / 2;
  for (let z = z0; z <= z1 + 0.01; z += 2.2) {
    for (const s of [-1, 1] as const) mesh.bar([ridge + s * 10, eaves + 0.1, z], [ridge, high, z], z === z0 || z > z1 - 0.1 ? 0.07 : 0.045, steel, 5);
    if (Math.round((z - z0) / 2.2) % 3 === 0) mesh.bar([x0, eaves + 0.05, z], [x1, eaves + 0.05, z], 0.035, steel, 5);
  }
  for (const k of [0.34, 0.68, 1]) for (const s of [-1, 1] as const) mesh.bar([ridge + s * 10 * (1 - k), eaves + 0.1 + (high - eaves - 0.1) * k, z0], [ridge + s * 10 * (1 - k), eaves + 0.1 + (high - eaves - 0.1) * k, z1], k === 1 ? 0.07 : 0.03, steel, 5);
  // The beds, planted in rows.
  for (const [n, one] of beds.entries()) {
    bed(at, one, high0);
    const [a, b, c, d] = one;
    for (let x = a + 0.45; x < b - 0.2; x += 0.62) for (let z = c + 0.45; z < d - 0.2; z += 0.66) {
      const [px, pz] = [x + at.between(-0.14, 0.14), z + at.between(-0.14, 0.14)];
      if (n === 0 && at.next() < 0.45) foxglove(at, px, high0 + 0.06, pz, at.between(0.7, 1.05), at.pick([hex("#b688c8"), hex("#d8cfe0"), hex("#9a6cb8")]));
      else bush(at, px, high0 + 0.05, pz, n === 2 ? at.between(0.3, 0.5) : at.between(0.32, 0.6));
    }
    // Labels on sticks: somebody knew what each of them is good for, and how much of it is not.
    for (let x = a + 0.4; x < b; x += 1.5) {
      mesh.bar([x, high0, d - 0.12], [x, high0 + 0.3, d - 0.08], 0.012, fine(TINT.ink), 3);
      at.panel(frame(x, d - 0.06, 0), [-0.1, 0.1], [high0 + 0.24, high0 + 0.38], 0, fine(TINT.paper));
    }
  }
  // The stove in the middle: warm, with a pipe through the roof.
  mesh.lathe(stove.x, 0, stove.z, [[stove.r * 1.05, 0], [stove.r * 1.05, 0.12], [stove.r * 0.86, 0.2], [stove.r * 0.92, 1], [stove.r * 0.8, 1.5], [stove.r * 0.3, 1.72], [0.16, 1.8], [0.16, 6.4]], fine(TINT.ink), 16);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    const f = frame(stove.x + Math.sin(a) * stove.r * 0.9, stove.z + Math.cos(a) * stove.r * 0.9, a);
    at.border(f, [-0.2, 0.2], [0.5, 0.9], [-0.05, 0.07], 0.05, fine(BRASS_DARK));
    for (let k = 0; k < 4; k++) at.panel(f, [-0.18 + k * 0.1, -0.12 + k * 0.1], [0.52, 0.88], 0.03, fine(hex("#ffbe70"), { glow: 2.4 }));
  }
  at.lamps.push(glim(stove.x, 1.2, stove.z, "#ffbe70", 1.3, 7));
  // Pipes along the ridge that let it rain, down to the taps.
  for (const x of [-28.6, -24, -19.4]) mesh.bar([x, 4.5, z0 + 0.4], [x, 4.5, z1 - 0.4], 0.05, fine(BRASS), 6);
  mesh.bar([x0 + 0.3, 4.5, 127.6], [x1 - 0.3, 4.5, 127.6], 0.06, fine(BRASS), 6);
  for (const { x, y, z } of taps) {
    const s = Math.sign(x - ridge);
    mesh.wire([[x + s * 0.12, 0.7, z], [x + s * 0.12, 4.5, z], [x - s * 0.4, 4.5, z]], 0.06, fine(BRASS), 6);
    mesh.bar([x + s * 0.12, y, z], [x - s * 0.1, y, z], 0.09, fine(BRASS_DARK), 8);
  }
  // Pots and cans along the walls, out of the way.
  for (const [x, z] of [[-33.4, 114.7], [-32.6, 115.2], [-33.3, 122.4], [-33.5, 123.4], [-33.4, 135.2], [-32.4, 135.4], [-22.6, 135.5], [-21.6, 135.3], [-20.4, 135.6], [-14.6, 114.6], [-14.7, 118.8], [-14.6, 135.3], [-28.4, 114.5], [-29.4, 114.7]] as const) pot(at, x, z, at.between(0.2, 0.34));
  for (const [x, y, z] of [[-31.6, 3.1, 133.6], [-17, 3.1, 116.6], [-24, 3.4, 134]] as const) at.pendant(x, y, z, 1.4, "#ffcf86", 0.6, 5.5);
  // Its light over leaves and paths: the great cross is not far.
  for (const [x, z, power] of [[-17.4, 133.4, 0.9], [-23, 129.4, 1], [-28, 121.6, 0.9], [-31, 130, 0.8], [-18, 118, 0.7]] as const) at.lamps.push(glim(x, 4, z, "#7dedbb", power, 9));
  // Backs of houses all round.
  backs(at, frame(-10.5, 114, -HALF), -14, 14.6, 4.2, 1);
  // Low towards the north-east: over these the great cross stands.
  backs(at, frame(-24, 139.4, Math.PI), -14, 3, 2.2);
  backs(at, frame(-24, 139.4, Math.PI), 3, 14, 4.6);
  backs(at, frame(-24, 110.6, 0), -14, 14, 5.4);
  backs(at, frame(-37.4, 130, HALF), -5.6, -0.5, 3.4);
  backs(at, frame(-37.4, 112, HALF), -4, 4, 4.8);
}

/** The green cross over all roofs, as large as a house: it blinks (`pharmacy-long-moves.ts`); here is what it hangs on. */
export function greatCross(at: Fitter): void {
  const { mesh } = at;
  const steel = fine(hex("#1b2f3c"));
  for (const s of [-1, 1] as const) {
    mesh.bar([s * 1.7, 9, 181.9], [s * 1.2, 24, 181.9], 0.16, steel, 5);
    for (let i = 0; i < 6; i++) mesh.bar([s * (1.7 - i * 0.08), 9 + i * 2.4, 181.9], [-s * (1.62 - i * 0.08), 11.4 + i * 2.4, 181.9], 0.07, steel, 4);
  }
}

/** Two windows in which the cross is seen long before he is there: a long one over the end of the narrow aisle, and one in the roof of the store. What blinks in them is drawn by `pharmacy-long-moves.ts`. */
export const OUTLOOK = { end: { z: 92.42, wide: 3.9, y: [5.7, 8.7] }, roof: { y: 8, wide: 3.4, z: [112, 128] } } as const;
export function outlooks(at: Fitter): void {
  const { mesh } = at;
  const { end, roof } = OUTLOOK;
  const night = (k: number) => fine(shaded(hex("#2a4a86"), k), { glow: 0.55 });
  const [steel, star] = [fine(TINT.steelPale), fine(hex("#ffd98a"), { glow: 1.2 })];
  const f = frame(0, end.z, Math.PI);
  // The night in bands, lighter towards the roofs.
  const step = (end.y[1] - end.y[0]) / 5;
  for (let i = 0; i < 5; i++) at.panel(f, [-end.wide, end.wide], [end.y[0] + i * step, end.y[0] + (i + 1) * step], 0, night(1.35 - i * 0.15));
  for (let u = -end.wide; u < end.wide - 0.3; ) {
    const wide = Math.min(at.between(0.5, 1.2), end.wide - u);
    at.panel(f, [u, u + wide], [end.y[0], end.y[0] + at.between(0.2, 0.75)], 0.01, fine(hex("#10202f")));
    u += wide;
  }
  at.border(f, [-end.wide, end.wide], end.y, [0, 0.12], 0.12, steel);
  for (const u of [-2.34, -0.78, 0.78, 2.34]) at.slab(f, [u - 0.03, u + 0.03], end.y, [0.02, 0.07], steel);
  const [z0, z1] = roof.z;
  const long = (z1 - z0) / 4;
  for (let i = 0; i < 4; i++) mesh.box(0, roof.y, z0 + (i + 0.5) * long, roof.wide * 2, 0.04, long, night(0.9 + (i % 2) * 0.14), "");
  for (let i = 0; i <= 4; i++) mesh.box(0, roof.y - 0.1, z0 + i * long, roof.wide * 2 + 0.2, 0.12, 0.1, steel, "");
  for (const x of [-1, 0, 1]) mesh.box(x * roof.wide, roof.y - 0.1, (z0 + z1) / 2, 0.1, 0.12, z1 - z0, steel, "");
  for (let i = 0; i < 9; i++) mesh.box(at.between(-3, 3), roof.y - 0.02, at.between(z0 + 0.5, z1 - 0.5), 0.12, 0.02, 0.4, star, "");
}
const POPPY_ROOF = 3.55;
export function poppyHouse(at: Fitter): void {
  const { mesh } = at;
  const { x, z, r, pool } = POPPIES;
  // The way from the house of glass. It meets the round wall at a slant, so one of its sides is longer than the other.
  const paint = hex("#5d8070");
  const passage = [-39.5, -34.3, 117.4, 120.6] as const;
  const [south, north] = [sideOf(passage, "z0"), sideOf(passage, "z1")];
  const corner = (a: number): Vec3 => [x + Math.sin(a) * (r + 0.195), POPPY_ROOF, z + Math.cos(a) * (r + 0.195)];
  const [near, middle, far] = [corner(2.0071), corner(2.1817), corner(2.3562)];
  const turn = -37.42;
  at.wall(south.f, south.range(-39.5, -34.3), [0, 3.6], { dado: 1.3, paint });
  at.wall(north.f, north.range(turn, -34.3), [0, 3.6], { dado: 1.3, paint });
  const long = Math.hypot(turn - near[0], 120.6 - near[2]);
  at.wall(frame((turn + near[0]) / 2, (120.6 + near[2]) / 2, Math.atan2(120.6 - near[2], near[0] - turn)), [-long / 2, long / 2], [0, 3.6], { dado: 1.3, paint });
  outside(at, [-39.5, -34.3, 117.4, 120.6], true, 3.62, turn + 0.04);
  at.shade([-39.5, -34.3], [117.1, 117.4]);
  at.shade([turn, -34.3], [120.6, 120.9]);
  // Its ceiling from where the roof ends, and what is over the opening, up to the eaves.
  const over = plain(at, shaded(paint, 0.6));
  for (const [a, b] of [[near, middle], [middle, far]] as const) {
    mesh.quad(b, a, [-37.6, POPPY_ROOF, a[2]], [-37.6, POPPY_ROOF, b[2]], over, [0, -1, 0]);
    mesh.quad(b, a, [a[0], 4.02, a[2]], [b[0], 4.02, b[2]], over);
  }
  at.lamps.push(glim(-36.2, 2.4, 119, "#e89a86", 0.8, 5));
  const pieces = 36;
  const doors = [2.18, 0];
  const isDoor = (a: number): boolean => doors.some((d) => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))) < 0.2);
  const [low, sill, eaves] = [plain(at, BRICK), 1.1, 4];
  // A wall of brick, over it panes, over them a dome of ribs.
  drum(at, x, z, r + 0.16, pieces, [0, sill], () => low, (a) => (isDoor(a) ? sill : null));
  const steel = fine(hex("#8fb3a6"), { id: mesh.freshId() });
  for (const y of [sill, 2.6, eaves]) for (let i = 0; i < pieces; i++) {
    const a = (i / pieces) * TAU;
    if (y < 3 && isDoor(a)) continue;
    const half = Math.PI / pieces;
    const p = (t: number): Vec3 => [x + Math.sin(t) * (r + 0.12), y, z + Math.cos(t) * (r + 0.12)];
    mesh.bar(p(a - half), p(a + half), y === eaves ? 0.09 : 0.05, steel, 5);
  }
  for (let i = 0; i < pieces; i++) {
    const a = ((i + 0.5) / pieces) * TAU;
    const at0 = (out: number, y: number): Vec3 => [x + Math.sin(a) * out, y, z + Math.cos(a) * out];
    if (!isDoor(a - Math.PI / pieces) || !isDoor(a + Math.PI / pieces)) mesh.bar(at0(r + 0.12, sill), at0(r + 0.12, eaves), 0.045, steel, 5);
    if (i % 2 === 0) mesh.wire([at0(r + 0.12, eaves), at0(r * 0.78, 5.9), at0(r * 0.4, 7.1), at0(0.6, 7.5)], 0.045, steel, 4);
    const f = frame(...([at0(r + 0.12, 0)[0], at0(r + 0.12, 0)[2]] as const), a + Math.PI);
    if (!isDoor(a)) glints(at, f, [0.05, 1.4], [sill, 2.6]);
  }
  hoop(at, [x, 5.9, z], r * 0.78, 0.04, steel, 36);
  hoop(at, [x, 7.5, z], 0.6, 0.08, steel, 14);
  // The pool, quite still: the cross lies in it.
  mesh.lathe(x, 0, z, [[pool, 0], [pool, 0.42], [pool - 0.32, 0.42], [pool - 0.32, 0.3]], fine(BRICK), 26);
  mesh.lathe(x, 0.3, z, [[pool - 0.32, 0], [0, 0.002]], fine(hex("#1c4a58")), 26);
  for (let i = 0; i < 9; i++) mesh.box(x + at.between(-1.3, 1.3), 0.304, z + at.between(-1.4, 1.4), at.between(0.3, 0.9), 0.004, 0.05, fine(i % 3 ? TINT.tube : hex("#7dedbb"), { glow: 0.8 }));
  for (let i = 0; i < 7; i++) {
    const [a, d] = [i * 0.9, at.between(0.7, 1.9)];
    mesh.lathe(x + Math.sin(a) * d, 0.31, z + Math.cos(a) * d, [[at.between(0.14, 0.26), 0], [0, 0.012]], fine(LEAF[i % 5]!), 9);
  }
  // Poppies: thick where they breathe, thin between, none in the way he came by.
  const red = [hex("#b03a2c"), hex("#c85040"), hex("#8f2c2c")];
  const poppy = (px: number, pz: number, high: number): void => {
    const lean = at.between(-0.12, 0.12);
    mesh.bar([px, 0, pz], [px + lean, high, pz + lean * 0.6], 0.011, fine(LEAF[1]!), 3);
    const s = at.between(0.07, 0.12);
    mesh.lathe(px + lean, high - 0.02, pz + lean * 0.6, [[0.01, 0], [s, s * 0.6], [s * 1.25, s * 1.3], [s * 0.4, s * 0.8], [0, s * 0.9]], fine(at.pick(red), { glow: 0.45 }), 7);
  };
  POPPIES.beds.forEach((_, i) => {
    const one = bedAt(i);
    for (let k = 0; k < 44; k++) {
      const [a, d] = [at.next() * TAU, Math.sqrt(at.next()) * 1.55];
      const [px, pz] = [one.x + Math.sin(a) * d, one.z + Math.cos(a) * d];
      poppy(px, pz, at.between(0.35, 0.62));
    }
    for (let k = 0; k < 8; k++) bush(at, one.x + at.between(-1, 1), 0, one.z + at.between(-1, 1), 0.26);
    at.lamps.push(glim(one.x, 0.8, one.z, "#d8705c", 0.6, 2.8));
  });
  for (let k = 0; k < 170; k++) {
    const [a, d] = [at.next() * TAU, at.between(pool + 0.2, r - 0.3)];
    if (isDoor(a) && d > 3.6) continue;
    if (Math.abs(d - POPPIES.ring) < 1 && a > 2.1) continue;
    poppy(x + Math.sin(a) * d, z + Math.cos(a) * d, at.between(0.3, 0.8));
  }
  for (const [a, power] of [[0.4, 0.8], [2.2, 0.9], [3.7, 0.9], [5, 0.9]] as const) at.lamps.push(glim(x + Math.sin(a) * 6.4, 3.4, z + Math.cos(a) * 6.4, "#7dedbb", power, 7));
  at.lamps.push(glim(x, 1, z, "#9adfe0", 0.8, 5));
  // The front of the loft, with its door, hides what is under its roof.
  backs(at, frame(-46, 134.35, Math.PI), -9.4, -1.6, 6.8);
  backs(at, frame(-46, 134.35, Math.PI), 1.6, 8.6, 6.8);
  at.panel(frame(-46, 134.35, Math.PI), [-1.6, 1.6], [3.4, 7], 0, fine(hex("#1b2f42")));
  // Cypresses outside, black against the sky.
  for (const a of [0.9, 3.2, 3.62, 4.62, 5.2, 5.6]) mesh.lathe(x + Math.sin(a) * 12.6, 0, z + Math.cos(a) * 12.6, [[0.9, 0], [1.25, 1.6], [0.95, 4.4], [0.4, 7], [0, 8.4 + Math.sin(a * 9)]], fine(hex("#16302f")), 9);
  shell(at, [-47.6, -44.4, 132.9, 134.6], { z0: [[-47.6, -44.4]], z1: [[-47.6, -44.4]] }, { high: 3.6, paint: hex("#5d8070"), without: ["z0", "z1"] });
  outside(at, [-47.6, -44.4, 132.9, 134.4], false, 3.62);
  // The round wall leaves more open than this passage is wide.
  const front = frame(-46, 132.9, Math.PI);
  for (const s of [-1, 1] as const) {
    at.wall(front, s < 0 ? [-2.42, -1.6] : [1.6, 2.42], [0, 4.02], { dado: 1.1, tile: BRICK, paint });
    at.shade(s < 0 ? [-48.42, -47.6] : [-44.4, -43.58], [132.9, 133.2]);
  }
  at.panel(front, [-1.6, 1.6], [3.5, 4.02], 0, plain(at, paint));
  at.border(front, [-1.6, 1.6], [0, 3.5], [0, 0.09], 0.13, fine(TINT.steelPale), false);
  cross(at, frame(-46, 132.75, Math.PI), 4.3, 0.36, 0.12);
}

/** Outside the panes, where the way through the poppies leads straight at it: one house with a light on, and Mariam at its window (she moves, see `outside`). */
export const HER_WINDOW = { x: -56, z: 118.5, half: 1.3, y0: 2.55, y1: 4.75 } as const;
export function herHouse(at: Fitter): void {
  const { mesh } = at;
  const { x, z, half, y0, y1 } = HER_WINDOW;
  const f = frame(x, z, Math.PI / 2);
  const wall = { color: hex("#2b4a66"), id: mesh.freshId(), skin: Skin.plaster } as const;
  const [wide, high, top] = [3.3, 6.3, 8.4];
  at.slab(f, [-wide, -half], [0, high], [-1.3, 0], wall);
  at.slab(f, [half, wide], [0, high], [-1.3, 0], wall);
  at.slab(f, [-half, half], [0, y0], [-1.3, 0], wall);
  at.slab(f, [-half, half], [y1, high], [-1.3, 0], wall);
  mesh.quad(f.at(-wide, high, 0), f.at(wide, high, 0), f.at(0.2, top, 0), f.at(-0.2, top, 0), wall);
  for (const s of [-1, 1]) mesh.bar(f.at(s * (wide + 0.35), high - 0.2, 0.1), f.at(0, top + 0.12, 0.1), 0.16, fine(hex("#152a3c")), 5);
  // The room behind her: warm, with a shelf and a lamp in it.
  at.panel(f, [-half, half], [y0, y1], -1.28, fine(hex("#f0b45c"), { glow: 1.25 }));
  at.slab(f, [-half, half], [y0 + 1.5, y0 + 1.56], [-1.26, -1], fine(hex("#8a5a2c"), { glow: 0.4 }));
  for (let i = 0; i < 7; i++) if (i !== 3) at.slab(f, [-1.18 + i * 0.35, -0.96 + i * 0.35], [y0 + 1.56, y0 + 1.8 + 0.12 * (i % 3)], [-1.24, -1.04], fine(hex(["#c9784a", "#e8d2a0", "#5f8f86"][i % 3]!), { glow: 0.5 }));
  mesh.lathe(...f.at(-0.86, y0 + 0.04, -0.5), [[0.13, 0], [0.05, 0.05], [0.04, 0.34], [0.25, 0.36], [0.13, 0.66], [0, 0.66]], fine(hex("#ffe9b8"), { glow: 2.6 }), 10);
  // Frame, sill, two bars that leave her face free, curtains drawn aside.
  const wood = fine(hex("#d9c79a"), { glow: 0.25 });
  at.border(f, [-half, half], [y0, y1], [-0.12, 0.1], 0.13, wood);
  at.slab(f, [-half - 0.28, half + 0.28], [y0 - 0.2, y0 - 0.06], [0, 0.34], wood);
  for (const u of [-0.62, 0.62]) at.slab(f, [u - 0.03, u + 0.03], [y0, y1], [-0.08, 0], wood);
  at.slab(f, [-half, half], [y1 - 0.42, y1 - 0.37], [-0.08, 0], wood);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) at.slab(f, s < 0 ? [-half + i * 0.13, -half + 0.12 + i * 0.13] : [half - 0.12 - i * 0.13, half - i * 0.13], [y0 + i * 0.22, y1], [-0.34 - (i % 2) * 0.05, -0.2], fine(hex(i % 2 ? "#a84a38" : "#c05c42"), { glow: 0.45 }));
  at.lamps.push(glim(x + 1.4, 3.4, z, "#ffc46a", 1.1, 6), glim(x + 5, 2, z, "#ffc46a", 0.6, 5));
}

/** A bundle of herbs tied at its stems, head down. */
export function bundle(at: Fitter, x: number, y: number, z: number, long: number, color: Rgb): void {
  at.mesh.bar([x, y, z], [x, y + 0.5, z], 0.01, fine(BRASS), 3);
  at.mesh.lathe(x, y - long, z, [[0, 0], [0.16, 0.1], [0.27, long * 0.3], [0.2, long * 0.62], [0.06, long * 0.86], [0.1, long]], fine(color), 8);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    at.mesh.bar([x + Math.sin(a) * 0.12, y - long * 0.5, z + Math.cos(a) * 0.12], [x + Math.sin(a) * 0.27, y - long * at.between(0.86, 1.06), z + Math.cos(a) * 0.27], 0.02, fine(shaded(color, at.between(0.7, 1.5))), 3);
  }
}
export function loft(at: Fitter): void {
  const { mesh } = at;
  const box = [LOFT.x0, LOFT.x1, LOFT.z0, LOFT.z1] as const;
  const wood = hex("#7a5c40");
  shell(at, box, { z0: [[-47.6, -44.4]], x1: [[141, 144]] }, { high: 5.2, dado: 1.1, paint: wood, tile: hex("#93714c"), trim: hex("#a8845a"), crosses: ["x1"] });
  for (const side of ["x0", "x1", "z0", "z1"] as const) {
    const { f, range } = sideOf(box, side);
    const [a, b] = side === "x0" || side === "x1" ? [LOFT.z0, LOFT.z1] : [LOFT.x0, LOFT.x1];
    for (let p = a + 0.5; p < b; p += 1.05) {
      if ((side === "z0" && p > -48 && p < -44) || (side === "x1" && p > 140.6 && p < 144.4)) continue;
      const u = range(p, p)[0];
      at.slab(f, [u - 0.045, u + 0.045], [1.15, 5.2], [0, 0.035], fine(shaded(wood, at.between(0.6, 1.1))), "k");
    }
  }
  for (const { x, z } of LOFT.posts) {
    mesh.box(x, 0, z, 0.34, 5.1, 0.34, fine(hex("#5c4430")));
    for (const s of [-1, 1] as const) mesh.bar([x, 3.4, z], [x + s * 1.1, 4.5, z], 0.08, fine(hex("#5c4430")), 4);
  }
  // Rafters, and from every one of them it hangs down: rows to walk between.
  const herbs = [hex("#6f8a56"), hex("#8f7f9c"), hex("#a08a52"), hex("#58745a"), hex("#93604c")];
  for (const [i, z] of [136.4, 138.6, 140.8, 143, 145.2].entries()) {
    mesh.box(-46, 4.5, z, 14, 0.24, 0.2, fine(hex("#5c4430")), "");
    for (let x = -52.4; x < -39.4; x += 0.78) if (at.next() < 0.86) bundle(at, x + at.between(-0.1, 0.1), 4.1, z, at.between(0.8, i === 0 || i === 4 ? 1.7 : 1.3), at.pick(herbs));
  }
  for (const [x, z] of [[-52.2, 135.4], [-52, 144.8], [-40, 145], [-50.6, 145.2]] as const) for (let i = 0; i < 3; i++) mesh.lathe(x + (i % 2) * 0.7, 0, z - (i > 1 ? 0.6 : 0), [[0.24, 0], [0.32, 0.4], [0.26, 0.62], [0.1, 0.7], [0.14, 0.8]], fine(shaded(hex("#a08a5e"), at.between(0.7, 1))), 9);
  reading(at, [-40, 0.9, 135.6], 1, 6);
  mesh.box(-40, 0, 135.6, 1.3, 0.9, 0.7, fine(wood));
  for (const [x, z] of [[-46, 137.6], [-50, 142], [-42.4, 142.6]] as const) at.pendant(x, 3.5, z, 0.8, "#ffbe70", 0.95, 6.5);
  shell(at, [-39, -36, 141, 144], { x0: [[141, 144]], x1: [[141, 144]] }, { high: 3.5, paint: wood, without: ["x0", "x1"] });
}
