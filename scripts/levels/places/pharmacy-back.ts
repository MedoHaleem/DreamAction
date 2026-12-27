import { hex, type Look, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { AISLE, BELT, CLUTTER, COLD, DESK, DRAWER, drawerTurn, MARIAM, NARROW, narrowEnd, PRESS, ROUND } from "../../../src/levels/places/pharmacy-rules";
import { glim } from "../mood";
import { cross } from "./pharmacy-front";
import { type Fitter, fine, type Frame, frame, type Range, shaded, TINT } from "./pharmacy-kit";

/** Long aisle, conveyor store, cold room and round counter: all that stands still behind the gate below the number. */

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
const plaster = (at: Fitter, color: string): Look => ({ color: hex(color), skin: Skin.plaster, id: at.mesh.freshId() });

/** A wall across the way, with the opening of a gate in it, seen from both sides. */
function across(at: Fitter, [z0, z1]: Range, half: number, gate: number, door: number, high: number, near: Look | null, far: Look | null, base = 0): void {
  for (const [f, look] of [[frame(0, z0, Math.PI), near], [frame(0, z1, 0), far]] as const) {
    if (!look) continue;
    at.panel(f, [-half, -gate], [base, high], 0, look);
    at.panel(f, [gate, half], [base, high], 0, look);
    at.panel(f, [-gate, gate], [base + door, high], 0, look);
    at.border(f, [-gate, gate], [base, base + door], [0, 0.1], 0.16, fine(TINT.steelDark), false);
  }
  const inner = fine(TINT.steelDark);
  const f = frame(0, z0, 0);
  for (const s of [-1, 1] as const) at.slab(f, s < 0 ? [-gate - 0.02, -gate] : [gate, gate + 0.02], [base, base + door], [0, z1 - z0], inner);
  at.slab(f, [-gate, gate], [base + door, base + door + 0.02], [0, z1 - z0], inner);
  at.shade([-half, -gate], [z0, z1]);
  at.shade([gate, half], [z0, z1]);
}

// ---------- The long aisle ----------

/** A wire trolley lies on its side, and its load beside it. */
function trolley(at: Fitter, x: number, z: number, turn: number): void {
  const { mesh } = at;
  const f = frame(x, z, turn);
  const wire = fine(TINT.steelPale, { id: mesh.freshId() });
  const [u, y, o] = [0.42, 0.62, 0.34];
  const p = (a: number, b: number, c: number): Vec3 => f.at(a * u, 0.04 + b * y, c * o);
  // It lies on one long side: the basket narrows towards its foot.
  const corner = (a: number, b: number, c: number): Vec3 => p(a * (1 - 0.16 * (c < 0 ? 1 : 0)), b * (c < 0 ? 0.86 : 1), c);
  for (const c of [-1, 1]) for (const [a, b] of [[[-1, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, 0]]] as const) mesh.bar(corner(a![0]!, a![1]!, c), corner(b![0]!, b![1]!, c), 0.03, wire, 4);
  for (const a of [-1, 1]) for (const b of [0, 1]) mesh.bar(corner(a, b, -1), corner(a, b, 1), 0.03, wire, 4);
  for (let i = 1; i < 7; i++) {
    const k = -1 + i / 3.5;
    mesh.bar(corner(k, 0, -1), corner(k, 1, -1), 0.013, wire, 3);
    mesh.bar(corner(k, 1, -1), corner(k, 1, 1), 0.013, wire, 3);
    mesh.bar(corner(k, 0, -1), corner(k, 0, 1), 0.013, wire, 3);
  }
  for (let i = 1; i < 5; i++) {
    const k = i / 5;
    for (const a of [-1, 1]) mesh.bar(corner(a, k, -1), corner(a, k, 1), 0.013, wire, 3);
    mesh.bar(corner(-1, k, -1), corner(1, k, -1), 0.013, wire, 3);
  }
  for (let i = 1; i < 4; i++) for (const a of [-1, 1]) mesh.bar(corner(a, 0, -1 + i / 2), corner(a, 1, -1 + i / 2), 0.013, wire, 3);
  mesh.wire([p(-1, 0.05, -1), p(-1.9, 0.05, -1.5), p(-1.9, 0.95, -1.5), p(-1, 0.95, -1)], 0.034, wire, 5);
  // Four castors under what was its floor, one of them bent.
  for (const [n, [a, b]] of ([[-0.78, 0.07], [-0.78, 0.8], [0.78, 0.07], [0.78, 0.8]] as const).entries()) {
    mesh.bar(corner(a, b, -1), p(a, b, -1.42), 0.022, wire, 4);
    const [x0, y0, z0] = p(a, b, -1.62);
    const tilt = turn + (n === 1 ? 0.7 : 0);
    const [s, c] = [Math.sin(tilt), Math.cos(tilt)];
    const rim = (t: number, side: number): Vec3 => [x0 + Math.cos(t) * 0.085 * s + side * 0.025 * c, y0 + Math.sin(t) * 0.085, z0 + Math.cos(t) * 0.085 * c - side * 0.025 * s];
    const rubber = fine(TINT.ink, { id: mesh.freshId() });
    for (let i = 0; i < 9; i++) {
      const [t, u] = [(i / 9) * TAU, ((i + 1) / 9) * TAU];
      mesh.quad(rim(t, 1), rim(u, 1), rim(u, -1), rim(t, -1), rubber, [Math.cos(t) * s, Math.sin(t), Math.cos(t) * c]);
      for (const side of [-1, 1]) mesh.tri([x0 + side * 0.025 * c, y0, z0 - side * 0.025 * s], rim(side > 0 ? u : t, side), rim(side > 0 ? t : u, side), [side * c, 0, -side * s], [side * c, 0, -side * s], [side * c, 0, -side * s], rubber);
    }
  }
  for (let i = 0; i < 26; i++) at.tumbled(f.at(at.between(-0.5, 0.55), 0.06 + 0.1 * at.next(), at.between(-0.1, 1.05)), [at.between(0.16, 0.28), at.between(0.1, 0.15), at.between(0.12, 0.2)], [at.next() * 0.5, at.next() * 6, at.next() * 0.4]);
}
export function aisle(at: Fitter): void {
  const { mesh } = at;
  const { z0, z1, half, deep, gap, high } = AISLE;
  const middle = (z0 + z1) / 2;
  const long = (z1 - z0) / 2;
  across(at, [43.4, z0], half + deep, 1.9, 3.6, 10, null, null);
  // The wall over the gate, seen from within, with the hole that the boards begin at.
  const near = frame(0, z0, 0);
  for (const [u, y] of [[[-4.9, -2.2], [0, 5.42]], [[-4.9, -2.2], [8.1, 10]], [[-2.2, -1.9], [0, 10]], [[1.9, 4.9], [0, 10]], [[-1.9, 1.9], [3.6, 10]]] as const) at.panel(near, u, y, 0, plaster(at, "#76998b"));
  at.border(near, [-1.9, 1.9], [0, 3.6], [0, 0.1], 0.16, fine(TINT.steelDark), false);
  at.slab(near, [-2.21, -2.2], [5.42, 8.1], [-0.6, 0], fine(TINT.steelDark));
  for (const s of [-1, 1] as const) {
    const f = frame(s * (half + deep), middle, -s * HALF);
    // Four stacks on each side, no two alike, with a ladder between them.
    for (let i = 0; i < 4; i++) {
      const [a, b] = [-long + (i * 2 * long) / 4, -long + ((i + 1) * 2 * long) / 4];
      at.shelf(f, { u: [a + 0.01, b - 0.01], y: [gap + 0.02, high], deep: deep - 0.02, pitch: [0.6, 0.72, 0.55, 0.66][(i + (s > 0 ? 1 : 0)) % 4]!, bay: 1.3, kind: i === 2 ? "big" : "mixed", top: false, back: false, feet: gap, full: 0.93 });
      at.slab(f, [a, b], [gap - 0.09, gap + 0.02], [0, deep], fine(TINT.steelDark));
      // Its end stands out as a pillar, with what one should find there.
      at.slab(f, [a - 0.09, a + 0.09], [gap, 5.43], [0, deep + 0.04], fine(TINT.steel), "ku");
      at.sign(f, a + 0.62, 4.62, deep + 0.02, 0.8, 0.36, ["٣ أ", "٣ ب", "٣ ج", "٣ د"][i]!, "#47685c", "#d8efe2", 0.25);
    }
    at.panel(f, [-long, long], [gap, 5.5], 0.005, fine(TINT.back));
    at.panel(f, [-long, long], [0, gap], -0.28, fine(TINT.deep));
    at.shade(s < 0 ? [-half - deep, -half - 0.1] : [half + 0.1, half + deep], [z0, z1]);
  }
  for (let i = 0; i < 4; i++) for (const x of [-1.75, 1.75]) at.tube(x, 5.02, z0 + 3 + i * 5.1, 2.7, { power: 0.62, radius: 6.6, hang: i === 3 ? 0.2 : 4 });
  // The ladder that rolls along a rail.
  const rail = frame(-half, middle, HALF);
  mesh.bar(rail.at(-long, 4.05, 0.06), rail.at(long, 4.05, 0.06), 0.025, fine(TINT.steelPale), 5);
  for (const u of [7.55, 8.05]) mesh.bar(rail.at(u, 0.02, 0.26), rail.at(u, 4.2, 0.07), 0.028, fine(TINT.wallPale), 5);
  for (let y = 0.4; y < 4; y += 0.34) mesh.bar(rail.at(7.55, y, 0.26 - (y / 4.2) * 0.19), rail.at(8.05, y, 0.26 - (y / 4.2) * 0.19), 0.018, fine(TINT.wallPale), 4);
  for (const { what, x, z, turn = 0 } of CLUTTER) if (what === "trolley") trolley(at, x, z, turn);
  // What has fallen, close along the feet of the shelves.
  for (let i = 0; i < 84; i++) {
    const side = i % 5 === 0 ? 1 : -1;
    const z = side < 0 ? 54.6 + (at.next() - 0.5) * 3.2 : at.between(45, 64);
    at.tumbled([side * (half - 0.08 - at.next() ** 2 * (side < 0 ? 0.6 : 0.3)), 0.07 + (side < 0 ? at.next() ** 2 * 0.34 : 0), z], [at.between(0.16, 0.28), 0.12, at.between(0.12, 0.2)], [at.next() * 0.3, at.next() * 6, at.next() * 0.3]);
  }
  // Where the aisle narrows: its frame, and the cross that is seen from the first step.
  const end = frame(0, z1 - 0.2, Math.PI);
  for (const s of [-1, 1] as const) at.panel(end, s < 0 ? [-5.8, -2.8] : [2.8, 5.8], [0, 10], 0, plaster(at, "#648678"));
  for (const [u, y] of [[[-2.8, -1.6], [5.05, 10]], [[1.6, 2.8], [5.05, 10]], [[-1.6, 1.6], [5.05, 5.4]], [[-1.6, 1.6], [7.9, 10]]] as const) at.panel(end, u, y, 0, plaster(at, "#648678"));
  at.border(end, [-1.6, 1.6], [5.4, 7.9], [0, 0.1], 0.1, fine(TINT.steelPale), false);
  at.border(end, [-2.8, 2.8], [0, 5.05], [0, 0.16], 0.2, fine(TINT.steelPale), false);
  cross(at, end, 8.75, 0.62, 0.14);
  at.lamps.push(glim(0, 5.6, z1 - 1.6, "#7dedbb", 1, 9));
}

// ---------- The aisle that narrows ----------

export function narrow(at: Fitter): void {
  const { mesh } = at;
  const { z0, long, middles } = NARROW;
  for (const s of [-1, 1] as const) {
    at.panel(frame(s * 5.6, (z0 + narrowEnd) / 2, -s * HALF), [-(narrowEnd - z0) / 2, (narrowEnd - z0) / 2], [0, 9.2], 0, plaster(at, "#47685c"));
    at.shade(s < 0 ? [-6, -5.6] : [5.6, 6], [z0, narrowEnd]);
  }
  // The rails they roll on, and lamps that hang where they part.
  for (let i = 0; i < middles.length; i++) {
    const z = z0 + long * i;
    for (const off of [0.7, long - 0.7]) mesh.box(0, 0, z + off, 11.2, 0.02, 0.09, fine(TINT.greyDark), "ew");
    at.tube(middles[i]! * 0.7, 7.7, z + long / 2, 2.4, { power: 0.85, radius: 6.5, hang: 1, across: i % 2 === 1 });
  }
}

// ---------- The conveyor store ----------

const RUST = hex("#7c5a41");
/** Slanting stripes in cream and black, where something moves. */
function hazard(at: Fitter, f: Frame, [u0, u1]: Range, [y0, y1]: Range, o: number): void {
  const high = y1 - y0;
  at.panel(f, [u0, u1], [y0, y1], o, fine(TINT.ink));
  for (let u = u0; u < u1 - high * 0.8; u += high * 1.7) at.mesh.quad(f.at(u, y0, o + 0.006), f.at(u + high * 0.8, y0, o + 0.006), f.at(u + high * 1.6 > u1 ? u1 : u + high * 1.6, y1, o + 0.006), f.at(u + high * 0.8, y1, o + 0.006), fine(TINT.cream));
}
function gauge(at: Fitter, f: Frame, u: number, y: number, r: number, hand: number): void {
  const rim = (t: number, k: number, o: number): Vec3 => f.at(u + Math.sin(t) * k, y + Math.cos(t) * k, o);
  const look = fine(TINT.paper, { glow: 0.5, id: at.mesh.freshId() });
  const edge = fine(TINT.steelPale);
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
    at.mesh.quad(rim(a, 0, 0.05), rim(b, r, 0.05), rim(a, r, 0.05), rim(a, 0, 0.05), look, [Math.sin(f.heading), 0, Math.cos(f.heading)]);
    at.mesh.quad(rim(a, r * 1.2, 0.08), rim(a, r, 0.08), rim(b, r, 0.08), rim(b, r * 1.2, 0.08), edge);
  }
  at.mesh.bar(rim(0, 0, 0.07), rim(hand, r * 0.85, 0.07), r * 0.07, fine(TINT.ink), 3);
}
/** Boxes on a pallet, roped together. */
function pallet(at: Fitter, x: number, z: number, wide: number, deep: number, rows: number, turn = 0): void {
  const f = frame(x, z, turn);
  for (const o of [-0.36, 0, 0.36]) at.slab(f, [-wide / 2, wide / 2], [0, 0.11], [o * deep - 0.05, o * deep + 0.05], fine(RUST));
  at.slab(f, [-wide / 2, wide / 2], [0.11, 0.15], [-deep / 2, deep / 2], fine(shaded(RUST, 1.3)));
  const color = at.pick(["#a9bdb0", "#93aa9d", "#bccabd", "#7fa391"].map(hex));
  for (let row = 0; row < rows; row++) {
    const n = Math.max(1, Math.round(wide / 0.62));
    for (let i = 0; i < n; i++) for (const o of [0, 1] as const) {
      if (row === rows - 1 && at.next() < 0.35) continue;
      const [a, b] = [-wide / 2 + (i * wide) / n, -deep / 2 + (o * deep) / 2];
      const slip = (at.next() - 0.5) * 0.05;
      at.slab(f, [a + 0.01 + slip, a + wide / n - 0.01 + slip], [0.15 + row * 0.5, 0.15 + row * 0.5 + 0.49], [b + 0.01, b + deep / 2 - 0.01], fine(shaded(color, 0.85 + at.next() * 0.3)), "u");
      if (o === 1) at.slab(f, [a + wide / n / 2 - 0.05 + slip, a + wide / n / 2 + 0.05 + slip], [0.15 + row * 0.5, 0.15 + row * 0.5 + 0.495], [b + deep / 2 - 0.012, b + deep / 2 - 0.005], fine(TINT.board), "k");
    }
  }
}
/** A funnel of tin in the ceiling: out of it things fall. */
function chute(at: Fitter, x: number, z: number, y: number): void {
  const { mesh } = at;
  const look = fine(TINT.steel, { id: mesh.freshId() });
  const dark = fine(TINT.deep, { id: mesh.freshId() });
  const [low, high] = [0.86, 1.35];
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let i = 0; i < 4; i++) {
    const [[ax, az], [bx, bz]] = [c[i]!, c[(i + 1) % 4]!];
    const [p, q, r, s]: [Vec3, Vec3, Vec3, Vec3] = [[x + ax * low, y, z + az * low], [x + bx * low, y, z + bz * low], [x + bx * high, y + 1.5, z + bz * high], [x + ax * high, y + 1.5, z + az * high]];
    mesh.quad(q, p, s, r, look);
    mesh.quad(p, q, r, s, dark);
    mesh.bar(p, q, 0.05, fine(TINT.steelPale), 4);
  }
}
export function store(at: Fitter): void {
  const { mesh } = at;
  const [front, end, wide] = [narrowEnd + 0.2, 136.8, 9.1];
  const { a, b } = BELT;
  for (const s of [-1, 1] as const) {
    const f = frame(s * wide, 0, -s * HALF);
    const run = (z0: number, z1: number): Range => (s > 0 ? [z0, z1] : [-z1, -z0]);
    const wall = plaster(at, "#486558");
    const lower = fine(TINT.steelDark, { id: mesh.freshId() });
    // The first belt comes through the wall, and goes through it again.
    // On his left the archive opens beside the grille, on his right the way to the garden beside the ice.
    const [open0, open1, high] = s > 0 ? [92.9, 95.9, 3.5] : [129.9, 132.9, 3.2];
    for (const [z0, z1] of s > 0 ? [[front, open0], [open1, a.z0], [a.z1, end]] as const : [[front, a.z0], [a.z1, open0], [open1, end]] as const) {
      at.panel(f, run(z0, z1), [1.3, 8.4], 0, wall);
      at.slab(f, run(z0, z1), [0, 1.3], [-0.02, 0.05], lower, "ku");
      at.slab(f, run(z0, z1), [1.26, 1.34], [0, 0.08], fine(TINT.steel), "k");
    }
    at.panel(f, run(open0, open1), [high, 8.4], 0, wall);
    at.border(f, run(open0, open1), [0, high], [0, 0.1], 0.14, fine(TINT.steelPale), false);
    if (s < 0) {
      cross(at, frame(-wide, (open0 + open1) / 2, HALF), high + 0.6, 0.36, 0.12);
      at.lamps.push(glim(-wide + 1, 3.6, 131.4, "#7dedbb", 1, 6));
    }
    at.panel(f, run(a.z0, a.z1), [2.5, 8.4], 0, wall);
    at.border(f, run(a.z0, a.z1), [0, 2.5], [-0.1, 0.12], 0.14, fine(TINT.steelPale), false);
    at.panel(f, run(a.z0, a.z1), [0, 2.5], -0.5, fine(TINT.deep));
    for (let i = 0; i < 20; i++) {
      const [u] = run(a.z0 + i * 0.3, a.z0 + i * 0.3 + 0.28);
      at.panel(f, [u + 0.01, u + 0.28], [0.55 + at.next() * 0.2, 2.5], -0.06 - (i % 2) * 0.03, fine(shaded(TINT.steelDark, 0.7 + at.next() * 0.5)));
    }
    hazard(at, f, run(a.z0, a.z1), [2.66, 2.96], 0.02);
    at.shade(s < 0 ? [-9.6, -9.1] : [9.1, 9.6], [front, end]);
    // Stacks along the walls, out of the way of the belts.
    for (const { what, x, z, hw, hd, turn = 0 } of CLUTTER) if (what === "rack" && Math.sign(x) === s) at.shelf(frame(s * wide, z, -s * HALF), { u: [-hd, hd], y: [0.12, 5.4], deep: hw * 2, pitch: 0.9, bay: 1.4, kind: "big", back: false, top: true, full: 0.88 });
      else if (what === "pallet" && Math.sign(x) === s) pallet(at, x, z, hw * 2, hd * 2, 3, turn);
    for (let z = front + 3.2; z < end; z += 7.3) {
      if (s < 0 && z > open0 - 0.4 && z < open1 + 0.4) continue;
      at.slab(f, run(z - 0.14, z + 0.14), [0, 8.4], [0, 0.2], fine(TINT.steelDark), "k");
    }
    at.pipe([[s * 8.8, 6.7, front + 0.1], [s * 8.8, 6.7, 108], [s * 8.8, 5.6, 108.4], [s * 8.8, 5.6, 122.9]], 0.16, TINT.steel);
    at.pipe([[s * 8.75, 7.2, front + 0.1], [s * 8.75, 7.2, 122.9]], 0.09, RUST);
    machines(at, s);
    housing(at, s);
    pallet(at, s * 8, 128.4, 1.7, 1.9, 5);
    if (s > 0) {
      pallet(at, s * 8.02, 130.7, 1.6, 1.9, 4, 0.06);
      pallet(at, s * 8, 133, 1.7, 1.9, 6);
    }
    pallet(at, s * 8.05, 135.4, 1.6, 1.9, 4, -0.05);
  }
  across(at, [narrowEnd - 0.05, front], 9.4, 1.75, 5.1, 9.2, plaster(at, "#47685c"), plaster(at, "#486558"));
  across(at, [end, 137.4], 9.1, 1.9, 3.6, 8.4, plaster(at, "#486558"), null);
  coldWall(at, end);
  at.shade([-9.1, -PRESS.half], [PRESS.z0, PRESS.z1]);
  at.shade([PRESS.half, 9.1], [PRESS.z0, PRESS.z1]);
  // Frames of the belts, their rollers at both ends, and the slots into which boxes sink.
  for (const z of [a.z0 - 0.07, a.z1 + 0.07]) {
    mesh.box(0, 0, z, 18.2, 0.27, 0.14, fine(TINT.steel));
    for (let x = -8.6; x < 9; x += 0.86) mesh.box(x, 0.09, z, 0.08, 0.08, 0.17, fine(TINT.ink));
  }
  for (const s of [-1, 1]) mesh.box(s * (b.half + 0.07), 0, (b.z0 + b.z1) / 2, 0.14, 0.27, b.z1 - b.z0, fine(TINT.steel));
  for (const z of [b.z0 - 0.03, b.z1 + 0.03]) mesh.bar([-b.half, 0.12, z], [b.half, 0.12, z], 0.125, fine(TINT.steelPale), 9);
  for (const z of [98, 100.2]) chute(at, -7.4, z, 5.35);
  for (const x of [-2.8, 1.1, 2.9, -0.7]) chute(at, x, 115.9, 5.35);
  // Girders, bulbs and a few tubes: islands of light over the belts, and dark between them.
  for (let z = front + 2.4; z < end; z += 5.2) at.truss([-9.1, 7.2, z], [9.1, 7.2, z], 0.62);
  for (const [x, z] of [[-4.4, 95], [4.6, 95.4], [-5.8, 103.5], [5.6, 103.4], [-6.6, 119.6], [6.6, 120.2], [-4.8, 131.8], [4.9, 130.8]] as const) at.pendant(x, 4.4, z, 2.9, "#e2e6bf", 0.7, 7);
  for (const [x, z, power] of [[0, 99, 0.9], [-1.9, 109, 0.85], [2.1, 112.6, 0.85], [0, 120.4, 0.7], [0, 132.6, 0.95]] as const) at.tube(x, 5.9, z, 2.8, { power, radius: 9, hang: 1.3, across: true });
  // A second belt overhead that crosses the hall and never stops.
  for (const x of [-9, -5.2, 5.2, 9]) for (const z of [102.75, 104.25]) mesh.bar([x, 3.75, z], [x, 7.2, z], 0.03, fine(TINT.steelDark), 4);
  for (const z of [102.75, 104.25]) mesh.box(0, 3.7, z, 18.2, 0.22, 0.08, fine(TINT.steel), "");
  mesh.box(0, 3.72, 103.5, 18.2, 0.06, 1.42, fine(TINT.ink), "");
}
/** The wall at the end of the store, behind which it is cold: the cold comes through it. */
function coldWall(at: Fitter, z: number): void {
  const f = frame(0, z, Math.PI);
  const icy = (color: string, k = 1): Look => fine(shaded(hex(color), k));
  // Frost has grown out from the door, in long fingers.
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1;
    const y = at.next() * 4.6;
    const long = 0.25 + at.next() ** 2 * 1.5;
    const thick = 0.05 + at.next() * 0.1;
    const [a, b] = [side * 2.05, side * (2.05 + long)];
    const rise = at.between(-0.25, 0.5) * long * 0.4;
    const p: readonly Vec3[] = [f.at(a, y, 0.012), f.at(b, y + rise, 0.012), f.at(a, y + thick, 0.012)];
    const n: Vec3 = [0, 0, -1];
    at.mesh.tri(p[side > 0 ? 0 : 2]!, p[1]!, p[side > 0 ? 2 : 0]!, n, n, n, icy("#bfe3ea", 0.7 + at.next() * 0.4));
  }
  at.slab(f, [-2.3, 2.3], [3.75, 4.75], [0, 0.18], fine(TINT.iceDeep));
  at.border(f, [-2.22, 2.22], [3.83, 4.67], [0.18, 0.23], 0.07, fine(TINT.iceTube, { glow: 1.5 }));
  at.sign(f, 0, 3.92, 0.2, 4.1, 0.66, "غرفة التبريد · COLD ROOM", "#1d4553", "#dff6fb", 1);
  icicles(at, f.at(-2.3, 3.76, 0.12), f.at(2.3, 3.76, 0.12), 22, 0.5);
  at.lamps.push(glim(0, 4.2, z - 1.6, "#a6dceb", 1.15, 9));
  for (const s of [-1, 1] as const) {
    // Two fat pipes that carry the cold, white with it; a gauge on each; and doors for whoever reads them.
    at.pipe([f.at(s * 3.1, 8, 0.4), f.at(s * 3.1, 5.3, 0.4), f.at(s * 6.4, 5.3, 0.4), f.at(s * 6.4, 2.35, 0.4), f.at(s * 6.4, 2.35, 0)], 0.2, TINT.icePale);
    at.pipe([f.at(s * 3.7, 8, 0.3), f.at(s * 3.7, 5.85, 0.3), f.at(s * 9, 5.85, 0.3)], 0.11, TINT.ice);
    icicles(at, f.at(s * 3.3, 5.12, 0.4), f.at(s * 6.2, 5.12, 0.4), 13, 0.7);
    gauge(at, f, s * 4.7, 3.3, 0.4, s * 2.2);
    const [u0, u1] = s < 0 ? [-5.75, -3.65] : [3.65, 5.75];
    at.border(f, [u0, u1], [0.35, 2.4], [0, 0.045], 0.08, fine(TINT.steelPale));
    for (let i = 0; i < 3; i++) at.slab(f, [u0 + 0.08 + i * 0.67, u0 + 0.68 + i * 0.67], [0.45, 2.3], [0, 0.04], fine(shaded(TINT.board, 0.75 + at.next() * 0.3)), "k");
    for (let i = 0; i < 9; i++) at.panel(f, [u0 + 0.2 + (i % 3) * 0.67, u0 + 0.52 + (i % 3) * 0.67], [1.3 + Math.floor(i / 3) * 0.28, 1.46 + Math.floor(i / 3) * 0.28], 0.045, i % 4 === 2 ? fine(TINT.iceTube, { glow: 1.2 }) : fine(TINT.ink));
  }
}
/** What drives the second belt: rollers, motors, cabinets, side lines on which boxes wait. All of it as high as his breast. */
function machines(at: Fitter, s: -1 | 1): void {
  // On his left the desk stands where the other side has its tanks.
  const deep = s > 0 ? DESK.x0 - BELT.b.half : 4.6;
  const { mesh } = at;
  const { z0, z1, half } = BELT.b;
  const f = frame(s * half, (z0 + z1) / 2, -s * HALF);
  const long = (z1 - z0) / 2;
  const inner = -0.02;
  at.slab(f, [-long, long], [0, 0.98], [-deep, inner - 0.06], fine(TINT.steelDark), "u");
  at.slab(f, [-long, long], [0.98, s > 0 ? 1.18 : 1.06], [-deep, inner], fine(TINT.steel));
  // A front of tin doors with vents, bolts along the seams, stripes where fingers are lost.
  const doors = 8;
  for (let i = 0; i < doors; i++) {
    const [u0, u1] = [-long + (i * 2 * long) / doors + 0.06, -long + ((i + 1) * 2 * long) / doors - 0.06];
    at.slab(f, [u0, u1], [0.32, 0.92], [inner - 0.06, inner], fine(shaded(TINT.board, 0.75 + at.next() * 0.4)), "k");
    if (i % 3 !== 1) for (let k = 0; k < 4; k++) at.slab(f, [u0 + 0.2, u1 - 0.2], [0.45 + k * 0.1, 0.49 + k * 0.1], [inner, inner + 0.02], fine(TINT.ink), "k");
    else {
      gauge(at, f, (u0 + u1) / 2 - 0.3, 0.66, 0.15, at.next() * 5);
      at.slab(f, [u1 - 0.52, u1 - 0.2], [0.5, 0.8], [inner, inner + 0.05], fine(TINT.steelPale), "k");
      for (const [n, color] of [["#7dedbb"], ["#d8efe2"]].map(([c], n) => [n, c!] as const)) at.panel(f, [u1 - 0.47 + n * 0.13, u1 - 0.39 + n * 0.13], [0.62, 0.7], inner + 0.056, fine(hex(color), { glow: 1.4 }));
    }
    for (const u of [u0 + 0.05, u1 - 0.05]) for (const y of [0.37, 0.87]) at.slab(f, [u - 0.018, u + 0.018], [y - 0.018, y + 0.018], [inner, inner + 0.018], fine(TINT.steelPale), "k");
  }
  hazard(at, f, [-long, long], [0.09, 0.27], inner);
  if (s > 0) return;
  // On top: a line of rollers with waiting parcels, lower than the rules' 1.2 m in front and rising towards the wall.
  for (let i = 0; i < 34; i++) mesh.bar(f.at(-long + 0.3 + i * 0.345, 1.1, -2.3), f.at(-long + 0.3 + i * 0.345, 1.1, -1.35), 0.05, fine(TINT.steelPale), 5);
  for (const o of [-2.36, -1.29]) at.slab(f, [-long, long], [1.04, 1.2], [o - 0.03, o + 0.03], fine(TINT.steel));
  for (let u = -long + 0.6; u < long - 0.8; u += at.between(0.9, 1.9)) {
    const [w, h] = [at.between(0.45, 0.8), at.between(0.3, 0.62)];
    at.slab(f, [u, u + w], [1.16, 1.16 + h], [-2.2, -1.5], fine(hex(at.pick(["#a9bdb0", "#93aa9d", "#bccabd"]))), "u");
    at.slab(f, [u + w / 2 - 0.05, u + w / 2 + 0.05], [1.16, 1.165 + h], [-2.205, -1.495], fine(TINT.board), "u");
  }
  // Tall things only at the wall: tanks, a cabinet, a flue.
  for (const [u, r, h] of [[-4.4, 0.62, 2.7], [-2.9, 0.5, 2.1], [3.7, 0.66, 3]] as const) {
    const [x, , z] = f.at(u, 0, -3.75);
    mesh.lathe(x, 1.06, z, [[r, 0], [r, h * 0.8], [r * 0.7, h * 0.95], [0.12, h], [0.12, h + 0.9]], fine(TINT.board), 12);
    for (const y of [0.25, 0.7]) mesh.lathe(x, 1.06 + h * 0.8 * y, z, [[r + 0.03, 0], [r + 0.03, 0.09]], fine(TINT.steelPale), 12);
    gauge(at, frame(x - s * r, z, -s * HALF, 1.06), 0, h * 0.42, 0.14, u);
  }
  at.slab(f, [-0.9, 1.6], [1.06, 3.4], [-4.5, -3.7], fine(shaded(TINT.steelDark, 1.2)), "u");
  for (let i = 0; i < 3; i++) at.slab(f, [-0.82 + i * 0.8, -0.1 + i * 0.8], [1.2, 3.25], [-3.7, -3.66], fine(TINT.board), "k");
  for (let i = 0; i < 9; i++) at.panel(f, [-0.7 + (i % 3) * 0.8, -0.58 + (i % 3) * 0.8], [2.4 + Math.floor(i / 3) * 0.24, 2.5 + Math.floor(i / 3) * 0.24], -3.65, fine(i % 4 === 1 ? TINT.paper : TINT.tube, { glow: i % 4 === 1 ? 0.5 : 1.2 }));
}
/** The thick walls that hold the press. */
function housing(at: Fitter, s: -1 | 1): void {
  const { mesh } = at;
  const { half, z0, z1 } = PRESS;
  const span: Range = s < 0 ? [-9.1, -half] : [half, 9.1];
  const steel: Look = { color: hex("#4c6e62"), skin: Skin.stone, id: mesh.freshId() };
  for (const [z, h] of [[z0, Math.PI], [z1, 0]] as const) {
    const f = frame(0, z, h);
    const u: Range = (s < 0) === (h === 0) ? [-9.1, -half] : [half, 9.1];
    const inside = u[0] < 0 ? u[1] : u[0];
    const out = u[0] < 0 ? -1 : 1;
    at.panel(f, u, [0, 8.4], 0, steel);
    // Plates with rivets, a pillar beside the stamp, a great cylinder and what feeds it.
    for (let i = 0; i < 3; i++) for (const [y0, y1] of [[0.4, 2.3], [2.5, 4.4], [4.6, 6.4]] as const) {
      const [p, q] = [inside + out * (0.75 + i * 2.1), inside + out * (0.75 + i * 2.1 + 1.95)];
      const [l, r] = [Math.min(p, q), Math.max(p, q)];
      at.slab(f, [l, r], [y0, y1], [0, 0.06], fine(shaded(TINT.board, 0.62 + at.next() * 0.3)), "k");
      for (let k = 0; k < 5; k++) for (const y of [y0 + 0.08, y1 - 0.08]) at.slab(f, [l + 0.1 + k * 0.42, l + 0.16 + k * 0.42], [y - 0.03, y + 0.03], [0.06, 0.09], fine(TINT.steelPale), "k");
    }
    const post: Range = out < 0 ? [inside - 0.6, inside] : [inside, inside + 0.6];
    at.slab(f, post, [0, 8.4], [0, 0.22], fine(TINT.steel), "k");
    for (let i = 0; i < 11; i++) at.panel(f, post, [0.1 + i * 0.3, 0.4 + i * 0.3], 0.23, fine(i % 2 ? TINT.cream : TINT.ink));
    if (h !== 0) {
      gauge(at, f, inside + out * 1.75, 3.45, 0.42, s * 1.9);
      gauge(at, f, inside + out * 2.95, 3.75, 0.26, s * 0.7);
      at.pipe([f.at(inside + out * 1.2, 7.4, 0.35), f.at(inside + out * 1.2, 5.2, 0.35), f.at(inside + out * 4.6, 5.2, 0.35), f.at(inside + out * 4.6, 0.4, 0.35)], 0.13, TINT.steel);
      at.pipe([f.at(inside + out * 6.2, 7.4, 0.3), f.at(inside + out * 6.2, 1.6, 0.3), f.at(inside + out * 7, 1.6, 0.3)], 0.09, RUST);
    }
  }
  // The guides between which it falls.
  const inner = frame(s * half, (z0 + z1) / 2, -s * HALF);
  at.panel(inner, [-(z1 - z0) / 2, (z1 - z0) / 2], [0, 8.4], 0, steel);
  for (const u of [-1.72, 1.72]) at.slab(inner, [u - 0.09, u + 0.09], [0, 8.4], [0, 0.05], fine(TINT.steelPale), "k");
  mesh.box((span[0] + span[1]) / 2, 0, (z0 + z1) / 2, 0.01, 0.01, 0.01, steel);
  if (s < 0) return;
  // Over the stamp: the bridge that carries it, and its name plate.
  for (const [z, h] of [[z0, Math.PI], [z1, 0]] as const) {
    const f = frame(0, z, h);
    at.slab(f, [-half - 0.6, half + 0.6], [6.35, 8.4], [-0.3, 0.3], fine(shaded(TINT.steel, 0.9)));
    hazard(at, f, [-half - 0.6, half + 0.6], [6.35, 6.65], 0.305);
    at.sign(f, 0, 6.95, 0.31, 3.2, 0.7, h ? "اختم هنا · STAMP" : "تم · DONE", "#0e261f", "#d8efe2", 0.4);
  }
  // The anvil: a plate in the floor with a frame that nobody can miss.
  mesh.box(0, 0, (z0 + z1) / 2, half * 2, 0.02, PRESS.hd * 2, fine(TINT.steelDark));
  for (const side of [-1, 1]) {
    mesh.box(0, 0, (z0 + z1) / 2 + side * (PRESS.hd + 0.08), half * 2, 0.028, 0.16, fine(TINT.cream));
    for (let i = 0; i < 7; i++) mesh.box(-half + 0.3 + i * 0.57, 0.004, (z0 + z1) / 2 + side * (PRESS.hd + 0.08), 0.26, 0.028, 0.162, fine(TINT.ink));
  }
}

// ---------- The cold room ----------

/** What the shelves stand on, now that the floor lies a metre lower: white pipes behind a grille, thick with ice. */
function plinth(at: Fitter, f: Frame, [u0, u1]: Range, high: number): void {
  at.panel(f, [u0, u1], [0, high], -0.12, fine(TINT.iceDeep));
  at.slab(f, [u0, u1], [high - 0.12, high], [-0.5, 0.02], fine(TINT.icePale), "k");
  at.slab(f, [u0, u1], [0, 0.12], [-0.12, 0.02], fine(TINT.iceDark), "k");
  for (const y of [0.34, 0.58, 0.82]) at.mesh.bar(f.at(u0, y, -0.07), f.at(u1, y, -0.07), 0.06, fine(TINT.ice), 6);
  for (let u = u0 + 0.2; u < u1; u += 0.62) at.slab(f, [u, u + 0.06], [0.12, high - 0.12], [-0.02, 0.015], fine(TINT.iceDark), "k");
  icicles(at, f.at(u0 + 0.1, high - 0.12, -0.02), f.at(u1 - 0.1, high - 0.12, -0.02), Math.round((u1 - u0) * 2), 0.4);
}
/** A steel drawer front with a frosted label. */
function coldDrawer(at: Fitter, f: Frame, u: number, y: number, w: number, h: number, name: string | null): void {
  const look = fine(shaded(TINT.ice, 0.62 + at.next() * 0.34));
  at.slab(f, [u - w / 2 + 0.02, u + w / 2 - 0.02], [y + 0.02, y + h - 0.02], [0, 0.05], look, "k");
  at.slab(f, [u - 0.17, u + 0.17], [y + h * 0.2, y + h * 0.2 + 0.04], [0.05, 0.11], fine(TINT.icePale), "k");
  if (name === null) at.panel(f, [u - w * 0.22, u + w * 0.22], [y + h * 0.5, y + h * 0.76], 0.055, fine(TINT.icePale));
  else at.sign(f, u, y + h * 0.46, 0.056, w * 0.6, h * 0.36, name, "#dff2f5", "#1c3f56", 0.15);
}
function icicles(at: Fitter, a: Vec3, b: Vec3, count: number, long: number): void {
  const look = fine(hex("#8fd2e6"), { glow: 0.22, id: at.mesh.freshId() });
  for (let i = 0; i < count; i++) {
    const k = (i + at.next() * 0.8) / count;
    const l = long * (0.25 + at.next() ** 2);
    const r = 0.022 + l * 0.05;
    const [x, y, z] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    at.mesh.lathe(x, y - l, z, [[0, 0], [r * 0.5, l * 0.45], [r, l]], look, 5);
  }
}
export function cold(at: Fitter): void {
  const { mesh } = at;
  const ice = (color: string): Look => ({ color: hex(color), skin: Skin.stone, id: mesh.freshId() });
  const low = COLD.y;
  // The first room: a wall of drawers on either side, down to where the ramp ends, and one of them has a name.
  across(at, [136.8, 137.4], 4.5, 1.9, 3.6, 5.4, null, ice("#76a6b1"));
  const names = ["سامي", "ليلى", "حسن", "نادية", "عمر", "؟"];
  for (const s of [-1, 1] as const) {
    const f = frame(s * MARIAM.x, 142.7, -s * HALF, low);
    const [w, h] = [1.1, 0.5];
    // On his right the duct of ice comes in.
    const hole = s < 0 ? [-4.3, -1.1] as const : null;
    if (hole) {
      at.panel(f, [-5.3, hole[0]], [0, 5.4 - low], -0.01, fine(TINT.iceDeep));
      at.panel(f, [hole[1], 5.3], [0, 5.4 - low], -0.01, fine(TINT.iceDeep));
      at.panel(f, hole, [3.4, 5.4 - low], -0.01, fine(TINT.iceDeep));
      at.border(f, hole, [0, 3.4], [-0.02, 0.1], 0.14, fine(TINT.icePale), false);
    } else at.panel(f, [-5.3, 5.3], [0, 5.4 - low], -0.01, fine(TINT.iceDeep));
    for (let row = 0; row < 11; row++) for (let i = 0; i < 9; i++) {
      const [u, y] = [(i - 4) * w - (s > 0 ? 0 : 0), 0.25 + row * h];
      const z = 142.7 + s * u;
      if (s > 0 && Math.abs(z - MARIAM.z) < 0.72 && row === 1) continue;
      if (hole && y < 3.5 && u + w / 2 > hole[0] - 0.1 && u - w / 2 < hole[1] + 0.1) continue;
      coldDrawer(at, f, u, y, w, h, row === 3 && i % 3 === 1 ? names[(i + (s > 0 ? 3 : 0)) % 6]! : null);
    }
    for (const u of hole ? [[-5.3, hole[0]], [hole[1], 5.3]] as const : [[-5.3, 5.3]] as const) at.slab(f, u, [0, 0.24], [0, 0.06], fine(TINT.iceDark), "k");
    at.slab(f, [-5.3, 5.3], [5.76, 5.92], [0, 0.18], fine(TINT.icePale), "k");
    icicles(at, f.at(-5, 5.77, 0.12), f.at(5, 5.77, 0.12), 34, 0.55);
    at.shade(s < 0 ? [-4.9, -4.5] : [4.5, 4.9], [137.4, 148]);
  }
  // Hers: a frame that somebody has kept clear of frost.
  const hers = frame(MARIAM.x, MARIAM.z, -HALF, low);
  at.panel(hers, [-0.68, 0.68], [0.7, 1.26], 0.004, fine(TINT.ink));
  at.sign(hers, 0, 1.36, 0.06, 0.84, 0.3, "مريم", "#f1faf6", "#8a3f2e", 0.75);
  at.lamps.push(glim(MARIAM.x - 0.7, 1.9 + low, MARIAM.z, "#e8f6ee", 0.4, 3.2));
  at.border(hers, [-0.62, 0.62], [0.72, 1.24], [0, 0.075], 0.07, fine(hex("#e6f7f4"), { glow: 0.9 }));
  at.tube(0, 4.6, 140.4, 2.2, { cold: true, power: 0.75, radius: 7.5, across: true, hang: 0.6 });
  at.tube(0, 4.6, 145, 2.2, { cold: true, power: 0.75, radius: 7.5, across: true, hang: 0.6 });
  at.pipe([[-3.9, 4.9, 137.5], [-3.9, 4.9, 141.5], [3.6, 4.9, 141.5], [3.6, 4.9, 147.7]], 0.15, TINT.ice);
  at.pipe([[-3.3, 5.05, 137.5], [-3.3, 5.05, 147.7]], 0.1, TINT.iceDark);
  icicles(at, [-3.9, 4.76, 141.5], [3.6, 4.76, 141.5], 20, 0.6);

  // The end of it, beside the inner door: pipes with ice on them, and a dial that has frozen fast.
  for (const s of [-1, 1] as const) {
    const end = frame(s * 3.02, 147.78, Math.PI, low);
    at.slab(end, [-1.4, 1.4], [0, 0.5], [0, 0.07], fine(TINT.iceDark), "k");
    at.slab(end, [-1.4, 1.4], [3.62, 3.76], [0, 0.12], fine(TINT.icePale), "k");
    icicles(at, end.at(-1.35, 3.63, 0.08), end.at(1.35, 3.63, 0.08), 12, 0.6);
    for (const u of [0.75, 1.08]) {
      at.pipe([[...end.at(u, 0.05, 0.16)], [...end.at(u, 3.6, 0.16)]], 0.075, u > 1 ? TINT.ice : TINT.icePale);
      for (const y of [0.9, 2.2, 3.2]) at.slab(end, [u - 0.11, u + 0.11], [y, y + 0.09], [0, 0.27], fine(TINT.iceDark), "k");
    }
    at.slab(end, [-0.85, 0.3], [0.95, 2.75], [0, 0.14], fine(shaded(TINT.ice, 0.78)), "k");
    at.border(end, [-0.85, 0.3], [0.95, 2.75], [0.14, 0.2], 0.07, fine(TINT.icePale));
    const round = (r: number, o: number, look: Look): void => {
      for (let i = 0; i < 16; i++) {
        const [p, q] = [(i / 16) * TAU, ((i + 1) / 16) * TAU];
        mesh.tri(end.at(-0.28, 2.1, o), end.at(-0.28 + Math.sin(q) * r, 2.1 + Math.cos(q) * r, o), end.at(-0.28 + Math.sin(p) * r, 2.1 + Math.cos(p) * r, o), [0, 0, -1], [0, 0, -1], [0, 0, -1], look);
      }
    };
    round(0.4, 0.15, fine(TINT.iceDark, { id: mesh.freshId() }));
    round(0.34, 0.16, fine(hex("#e6f7f4"), { id: mesh.freshId(), glow: 0.35 }));
    mesh.bar(end.at(-0.28, 2.1, 0.175), end.at(-0.28 - s * 0.2, 1.93, 0.175), 0.018, fine(TINT.ink), 4);
    for (let i = 0; i < 3; i++) at.slab(end, [-0.62, 0.02], [1.18 + i * 0.13, 1.24 + i * 0.13], [0.14, 0.16], fine(TINT.iceDark), "k");
  }

  // Where the floor goes down and comes up again, a strip of worn paint across it.
  for (const [half, from, to] of [[4.5, ...COLD.down], [8.1, ...COLD.up]] as const) for (const [z, y] of [[from, half < 5 ? 0 : low], [to, half < 5 ? low : 0]] as const) for (let x = -half + 0.2; x < half - 0.3; x += 0.62) mesh.box(x + 0.2, y, z, 0.4, 0.014, 0.12, fine(TINT.icePale));

  // The room itself: bottles from floor to ceiling, and nothing else that gives light when the tubes fail.
  across(at, [147.8, 148.4], 8.1, 1.4, 3.6, 5.8, ice("#76a6b1"), ice("#5a8a96"), low);
  across(at, [164.8, 165.4], 8.1, 1.9, 3.6, 5.8, ice("#5a8a96"), ice("#3f6d62"));
  // Between the gate and the narrower way behind it: a jamb on each side, and a lintel.
  const jamb = fine(TINT.steelDark);
  for (const s of [-1, 1] as const) mesh.box(s * 2.08, 0, 165.38, 0.66, 3.8, 0.3, jamb);
  mesh.box(0, 3.6, 165.38, 4.86, 0.6, 0.3, jamb, "");
  for (const s of [-1, 1] as const) {
    const f = frame(s * 8.62, 156.6, -s * HALF);
    at.panel(f, [-8.3, 8.3], [low, 5.8], 0, ice("#406d79"));
    plinth(at, frame(s * 8.1, 156.6, -s * HALF, low), [-8.3, 8.3], -low + 0.2);
    for (let i = 0; i < 5; i++) {
      const u = -8.05 + i * 3.24;
      at.shelf(f, { u: [u, u + 2.95], y: [0.22, 4.75], deep: 0.54, pitch: 0.62, bay: 1.5, cold: true, full: 0.8 });
      at.slab(f, [u + 2.95, u + 3.24], [0, 5.8], [0, 0.56], ice("#86b6c0"), "k");
      icicles(at, f.at(u, 4.72, 0.52), f.at(u + 3, 4.72, 0.52), 9, 0.5);
    }
    at.slab(f, [-8.3, 8.3], [4.85, 5.8], [0, 0.56], ice("#6696a1"), "k");
    at.slab(f, [-8.3, 8.3], [0, 0.2], [0, 0.56], fine(TINT.iceDark), "k");
    at.shade(s < 0 ? [-9, -8.1] : [8.1, 9], [148.4, 165]);
    for (const [z, h] of [[148.4, 0], [164.8, Math.PI]] as const) {
      const g = frame(s * 5.05, z, h);
      if (h === 0) plinth(at, frame(s * 4.9, z + 0.32, h, low), [-3.2, 3.2], -low + 0.2);
      at.shelf(g, { u: [-2.4, 2.4], y: [0.22, 4.75], deep: 0.02 + 0.3, pitch: 0.62, bay: 1.6, cold: true, full: 0.85 });
    }
    chest(at, s * 4.5, 156, low);
    // Fans that blow the cold down from the corners; their blades turn.
    const [x, z] = [s * 5.6, 157.5];
    mesh.box(x, 4.62, z, 2.6, 0.75, 1.5, fine(shaded(TINT.ice, 0.8)), "");
    for (const u of [-0.62, 0.62]) for (let i = 0; i < 10; i++) {
      const [p, q] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
      mesh.quad([x + u + Math.sin(p) * 0.54, 4.6, z + Math.cos(p) * 0.54], [x + u + Math.sin(q) * 0.54, 4.6, z + Math.cos(q) * 0.54], [x + u + Math.sin(q) * 0.44, 4.6, z + Math.cos(q) * 0.44], [x + u + Math.sin(p) * 0.44, 4.6, z + Math.cos(p) * 0.44], fine(TINT.icePale), [0, -1, 0]);
    }
    icicles(at, [x - 1.25, 4.62, z - 0.75], [x + 1.25, 4.62, z - 0.75], 11, 0.5);
    at.pipe([[s * 7.4, 5.25, 148.5], [s * 7.4, 5.25, 164.7]], 0.14, TINT.ice);
    at.pipe([[s * 7.4, 5.25, 152], [s * 2.2, 5.25, 152], [s * 2.2, 5.25, 161.5], [s * 7.4, 5.25, 161.5]], 0.11, TINT.icePale);
    icicles(at, [s * 2.2, 5.15, 152.2], [s * 2.2, 5.15, 161.3], 16, 0.65);
  }
  at.sign(frame(0, 147.78, Math.PI), 0, 3.05, 0.02, 2.6, 0.55, "أقل من ٥° · BELOW 5°", "#123a52", "#cfeef4", 0.4);
  at.sign(frame(0, 164.78, Math.PI), 0, 4, 0.02, 2.6, 0.55, "الاسم من فضلك", "#123a52", "#cfeef4", 0.4);
  // Its tubes can fail, so they are drawn elsewhere; their light is laid here.
  for (const { x, z } of COLD_TUBES) at.tube(x, 4.9, z, 2.6, { cold: true, power: 1, radius: 9, across: true, hang: 0.5, lit: false });
  for (const { x, z } of COLD_TUBES) at.lamps.push(glim(x, 4.6, z, "#a6dceb", 0.75, 9));
}
export const COLD_TUBES = [{ x: 0, z: 151 }, { x: -3.6, z: 154.2 }, { x: 3.6, z: 154.2 }, { x: 0, z: 157.4 }, { x: -3.6, z: 161 }, { x: 3.6, z: 161 }] as const;
/** One side of the chest: in front two hatches with handles, a dial and a grille, at its ends a coil that breathes the warmth out; bolts, a band, and frost at the foot. */
function chestSide(at: Fitter, g: Frame, w: number): void {
  const look = (color: Rgb, id: number, glow = 0): Look => fine(color, { id, glow });
  const [steel, dark, frost] = [hex("#8fb9c4"), hex("#2b5563"), hex("#e4f6f8")];
  at.slab(g, [-w, w], [0.8, 0.86], [0, 0.012], look(hex("#2c6f8c"), 211), "k");
  if (w > 0.7) {
    for (const s of [-1, 1]) {
      const u: Range = s < 0 ? [-0.82, -0.18] : [-0.12, 0.52];
      at.slab(g, u, [0.18, 0.74], [0, 0.022], look(dark, 212), "k");
      at.slab(g, [u[0] + 0.03, u[1] - 0.03], [0.21, 0.71], [0.01, 0.032], look(hex("#74a9b8"), 213), "k");
      for (let k = 0; k < 4; k++) at.panel(g, [u[0] + 0.1 + k * 0.13, u[0] + 0.125 + k * 0.13], [0.26, 0.56], 0.034, look(dark, 214));
      at.slab(g, [u[1] - 0.2, u[1] - 0.06], [0.61, 0.65], [0.032, 0.06], look(steel, 215), "k");
      for (const y of [0.27, 0.6]) at.slab(g, [u[0] - 0.02, u[0] + 0.05], [y, y + 0.06], [0.02, 0.045], look(steel, 216), "k");
    }
    // The dial, with its hand far to the left.
    const p = (k: number, r: number, o: number): Vec3 => g.at(0.71 + Math.sin((k / 12) * TAU) * r, 0.62 + Math.cos((k / 12) * TAU) * r, o);
    const n: Vec3 = [Math.sin(g.heading), 0, Math.cos(g.heading)];
    for (const [r, o, one] of [[0.115, 0.012, look(dark, 217)], [0.09, 0.016, look(hex("#e6f7f4"), 218, 0.4)]] as const) for (let i = 0; i < 12; i++) at.mesh.tri(p(0, 0, o), p(i + 1, r, o), p(i, r, o), n, n, n, one);
    at.mesh.bar(g.at(0.71, 0.62, 0.02), g.at(0.66, 0.67, 0.02), 0.007, look(TINT.ink, 219), 4);
    for (let i = 0; i < 6; i++) at.slab(g, [0.6, 0.82], [0.19 + i * 0.045, 0.21 + i * 0.045], [0, 0.026], look(dark, 220), "k");
  } else {
    at.panel(g, [-0.46, 0.46], [0.17, 0.73], 0.004, look(dark, 212));
    const line = Array.from({ length: 14 }, (_, i): Vec3 => g.at((Math.floor((i + 1) / 2) % 2 ? 1 : -1) * 0.4, 0.21 + Math.floor(i / 2) * 0.08, 0.035));
    at.mesh.wire(line, 0.018, look(steel, 215), 6);
    for (const u of [-0.2, 0.2]) at.slab(g, [u - 0.02, u + 0.02], [0.17, 0.73], [0, 0.02], look(steel, 216), "k");
  }
  for (const u of [-w + 0.05, w - 0.05]) for (const y of [0.16, 0.45, 0.74]) at.slab(g, [u - 0.016, u + 0.016], [y, y + 0.032], [0, 0.016], look(dark, 219), "k");
  const n: Vec3 = [Math.sin(g.heading), 0, Math.cos(g.heading)];
  for (let i = 0; i < w * 26; i++) {
    const [u, long, wide] = [at.between(-w + 0.05, w - 0.05), at.between(0.05, 0.2), at.between(0.025, 0.06)];
    at.mesh.tri(g.at(u - wide, 0.09, 0.036 + (i % 4) * 0.001), g.at(u + wide, 0.09, 0.036 + (i % 4) * 0.001), g.at(u + at.between(-0.04, 0.04), 0.09 + long, 0.036 + (i % 4) * 0.001), n, n, n, look(frost, 227 + (i % 2)));
  }
}
/** A chest that hums, with a lid of ice. */
function chest(at: Fitter, x: number, z: number, low: number): void {
  const { mesh } = at;
  for (const h of [0, HALF, Math.PI, -HALF]) {
    const [w, d] = h === 0 || h === Math.PI ? [0.9, 0.6] : [0.6, 0.9];
    const g = frame(x + Math.sin(h) * d, z + Math.cos(h) * d, h, low);
    at.panel(g, [-w, w], [0.08, 0.9], 0, fine(shaded(TINT.icePale, 0.72)));
    at.slab(g, [-w, w], [0, 0.1], [-0.05, 0], fine(TINT.iceDark), "k");
    at.slab(g, [-w - 0.03, w + 0.03], [0.88, 0.97], [-0.06, 0.035], fine(TINT.steelPale), "k");
    chestSide(at, g, w);
  }
  // Under its two lids of glass the last bottles stand in ice, row by row; frost has closed the edges.
  mesh.box(x, low + 0.93, z, 1.74, 0.05, 1.14, fine(TINT.iceDeep, { glow: 0.35 }));
  const top = (u: number, v: number, y: number): Vec3 => [x + u, low + y, z + v];
  const up: Vec3 = [0, 1, 0];
  const cap = (u: number, v: number, r: number, y: number, look: Look): void => {
    for (let i = 0; i < 8; i++) {
      const p = (k: number): Vec3 => top(u + Math.sin((k / 8) * TAU) * r, v + Math.cos((k / 8) * TAU) * r, y);
      mesh.tri(top(u, v, y), p(i), p(i + 1), up, up, up, look);
    }
  };
  for (const s of [-1, 1]) {
    const mid = s * 0.43;
    for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) {
      if (at.next() < 0.16) continue;
      const [u, v] = [mid - 0.28 + i * 0.14, -0.4 + k * 0.16];
      cap(u, v, 0.056, 0.983, fine(TINT.bottle, { glow: 0.6, id: 221 }));
      cap(u, v, 0.032, 0.985, fine(k % 2 ? hex("#f2fbfb") : TINT.bottlePale, { glow: 0.55, id: 222 }));
    }
    for (let i = 0; i < 22; i++) {
      const [e, along, long] = [i % 4, at.next(), at.between(0.07, 0.2)];
      const [u, v] = e < 2 ? [mid + (e ? 0.4 : -0.4), -0.54 + along * 1.08] : [mid - 0.4 + along * 0.8, e > 2 ? 0.54 : -0.54];
      const [du, dv] = e < 2 ? [e ? -long : long, 0] : [0, e > 2 ? -long : long];
      const [pu, pv] = e < 2 ? [0, 0.05] : [0.05, 0];
      const corners = [top(u - pu, v - pv, 0.987), top(u + du, v + dv, 0.987), top(u + pu, v + pv, 0.987)] as const;
      const turns = (corners[1][2] - corners[0][2]) * (corners[2][0] - corners[0][0]) - (corners[1][0] - corners[0][0]) * (corners[2][2] - corners[0][2]);
      mesh.tri(corners[0], turns > 0 ? corners[1] : corners[2], turns > 0 ? corners[2] : corners[1], up, up, up, fine(hex("#e4f6f8"), { id: 223, glow: 0.2 }));
    }
    // Frames of the lids, one a finger higher than the other so that they slide, and a grip on each.
    const y = s < 0 ? 0.985 : 0.998;
    for (const [w, d, u, v] of [[0.05, 1.18, mid - 0.42, 0], [0.05, 1.18, mid + 0.42, 0], [0.88, 0.05, mid, -0.565], [0.88, 0.05, mid, 0.565]] as const) mesh.box(x + u, low + y - 0.01, z + v, w, 0.02, d, fine(TINT.steelPale, { id: 224 }), "b");
    mesh.box(x + s * 0.1, low + y, z, 0.045, 0.022, 0.34, fine(TINT.iceDark, { id: 225 }), "b");
    for (const [a, wide] of [[-0.14, 0.05], [-0.03, 0.022]] as const) mesh.quad(top(mid + a, 0.3, 0.99), top(mid + a + wide, 0.3, 0.99), top(mid + a + wide + 0.24, -0.34, 0.99), top(mid + a + 0.24, -0.34, 0.99), fine(hex("#cdeef4"), { id: 226, glow: 0.45 }), up);
  }
  at.lamps.push(glim(x, 1.6 + low, z, "#6fd0f4", 0.35, 4));
}

// ---------- The round counter ----------

/** The way in, the wall behind the wall, and the glass over it all. The wall of drawers itself turns. */
export const DOME = { rim: 7, top: 13.4, ribs: 16 } as const;
export function roundHall(at: Fitter): void {
  const { mesh } = at;
  const { z, r, drum } = ROUND;
  for (const s of [-1, 1] as const) {
    const f = frame(s * 1.75, 166.85, -s * HALF);
    at.wall(f, [-1.5, 1.5], [0, 3.7], { dado: 1.2 });
    at.slab(f, [-1.5, -1.3], [0, 3.7], [0, 0.14], fine(TINT.steelPale), "k");
    at.slab(f, [1.3, 1.5], [0, 3.7], [0, 0.14], fine(TINT.steelPale), "k");
    at.shade(s < 0 ? [-9, -1.75] : [1.75, 9], [165.4, 167.6]);
  }
  mesh.quad([-1.75, 3.7, 165.3], [1.75, 3.7, 165.3], [1.75, 3.7, 168.4], [-1.75, 3.7, 168.4], fine(TINT.board));
  at.tube(0, 3.4, 166.9, 1.6, { power: 0.5, radius: 5, hang: 0 });
  // The drum: dark tin behind the turning wall, and over the way in.
  const n = ROUND.pieces;
  const step = TAU / n;
  const tin = [fine(shaded(TINT.back, 1.15)), fine(shaded(TINT.back, 0.85))];
  for (let i = 0; i < n; i++) {
    const a = i * step;
    const f = frame(Math.sin(a) * drum, z + Math.cos(a) * drum, a + Math.PI);
    const w = drum * Math.tan(step / 2);
    at.panel(f, [-w, w], [i === n / 2 ? 3.7 : 0, DOME.rim + 0.3], 0, tin[i % 2]!);
    const g = frame(Math.sin(a) * (r + 0.05), z + Math.cos(a) * (r + 0.05), a + Math.PI);
    const v = (r + 0.05) * Math.tan(step / 2);
    // The cornice under the glass stands still while the wall turns below it.
    at.slab(g, [-v - 0.02, v + 0.02], [6.06, 6.4], [-0.8, 0.1], fine(TINT.steel), "k");
    at.slab(g, [-v - 0.02, v + 0.02], [6.4, DOME.rim], [-0.8, 0], { color: hex("#3f7f69"), skin: Skin.plaster, id: 40 + (i % 2) }, "k");
    at.slab(g, [-v - 0.03, v + 0.03], [DOME.rim, DOME.rim + 0.2], [-0.8, 0.2], fine(TINT.steelPale), "k");
    at.panel(g, [-0.3, 0.3], [6.5, 6.9], 0.02, fine(TINT.tube, { glow: 0.9 }));
  }
  // Ribs of iron up to the lantern, and rings that hold the panes.
  const { rim, top, ribs } = DOME;
  const bow = (k: number): readonly [number, number] => [Math.cos(k * HALF * 0.93) * (r + 0.1), rim + 0.15 + Math.sin(k * HALF) * (top - rim)];
  const iron = fine(shaded(TINT.steel, 0.75), { id: mesh.freshId() });
  const thin = fine(TINT.steelDark, { id: mesh.freshId() });
  for (let i = 0; i < ribs; i++) {
    const a = ((i + 0.5) / ribs) * TAU;
    mesh.wire(Array.from({ length: 9 }, (_, k): Vec3 => {
      const [out, y] = bow(k / 8);
      return [Math.sin(a) * out, y, z + Math.cos(a) * out];
    }), 0.1, iron, 5);
  }
  for (const k of [0.25, 0.5, 0.72, 0.9]) {
    const [out, y] = bow(k);
    for (let i = 0; i < ribs; i++) {
      const [a, b] = [((i + 0.5) / ribs) * TAU, ((i + 1.5) / ribs) * TAU];
      mesh.bar([Math.sin(a) * out, y, z + Math.cos(a) * out], [Math.sin(b) * out, y, z + Math.cos(b) * out], 0.05, thin, 4);
    }
  }
  mesh.lathe(0, top - 0.35, z, [[1.5, 0], [1.6, 0.25], [1.2, 0.7], [0, 1]], iron, 12);
  // A crown of tubes hangs from the lantern: the light over the counter.
  mesh.bar([0, 8.6, z], [0, top, z], 0.05, iron, 5);
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
    const p = (t: number, out: number, y: number): Vec3 => [Math.sin(t) * out, y, z + Math.cos(t) * out];
    mesh.bar(p(a, 3.1, 8.2), p(b, 3.1, 8.2), 0.09, fine(TINT.tube, { glow: 3.4 }), 5);
    mesh.bar(p(a, 3.1, 8.36), p(b, 3.1, 8.36), 0.12, iron, 4);
    if (i % 3 === 0) mesh.bar(p(a, 3.1, 8.36), [0, 9.6, z], 0.025, iron, 3);
    at.tubes.push({ x: Math.sin(a) * 3.1, z: z + Math.cos(a) * 3.1, hw: 0.7, hd: 0.7, color: shaded(TINT.tube, 0.5) });
  }
  at.lamps.push(glim(0, 6.2, z, "#b6ecd4", 1.3, 13));
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    at.lamps.push(glim(Math.sin(a) * 9.6, 5.2, z + Math.cos(a) * 9.6, i % 2 ? "#a9e2cb" : "#9ad2be", 0.6, 8));
  }
}
/** The turning wall, told from the middle of the hall: a chemist's cabinet, a hundred small drawers to every step. */
export function drawerWall(at: Fitter): void {
  const { r, pieces } = ROUND;
  const step = TAU / pieces;
  const [wood, edge] = [fine(hex("#3b6f5c")), fine(TINT.steelPale)];
  const colors = ["#4f8d76", "#437c68", "#5c9a83", "#3a6d5b", "#6aa68e"].map(hex);
  const w = r * Math.tan(step / 2);
  /** Whether a place on the wall is taken by one of the large drawers. */
  const isOpen = (a: number, wide: number): boolean => Array.from({ length: DRAWER.count }, (_, i) => Math.abs(Math.atan2(Math.sin(a - drawerTurn(i)), Math.cos(a - drawerTurn(i))))).some((off) => off * r < DRAWER.hw + wide);
  for (let i = 0; i < pieces; i++) {
    if (i === pieces / 2) continue;
    const a = i * step;
    const f = frame(Math.sin(a) * r, Math.cos(a) * r, a + Math.PI);
    at.panel(f, [-w - 0.02, w + 0.02], [1.12, 6.06], -0.05, wood);
    // Low down: panels between the large drawers, and black behind those.
    for (let k = 0; k < 6; k++) {
      const u = -w + ((k + 0.5) * 2 * w) / 6;
      const heading = a - Math.atan2(u, r);
      if (isOpen(heading, 0.12)) at.panel(f, [u - w / 6 - 0.01, u + w / 6 + 0.01], [0, 1.12], -0.5, fine(TINT.deep));
      else at.slab(f, [u - w / 6 + 0.02, u + w / 6 - 0.02], [0.16, 1.02], [-0.06, 0.02], fine(shaded(at.pick(colors), 0.8)), "k");
    }
    at.slab(f, [-w, w], [1.02, 1.14], [-0.3, 0.07], edge);
    // Four columns and seven rows of small ones, each with a slip of paper and a knob.
    const [cols, rows] = [4, 7];
    const [cw, ch] = [(w * 2 - 0.12) / cols, (4.4 - 1.2) / rows];
    for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
      const [u, y] = [-w + 0.06 + (c + 0.5) * cw, 1.2 + row * ch];
      const out = at.next() < 0.07 ? 0.2 + at.next() * 0.25 : 0;
      at.slab(f, [u - cw / 2 + 0.025, u + cw / 2 - 0.025], [y + 0.025, y + ch - 0.025], [-0.05, 0.035 + out], fine(at.pick(colors)), "k");
      at.panel(f, [u - cw * 0.24, u + cw * 0.24], [y + ch * 0.54, y + ch * 0.82], 0.04 + out, fine(at.next() < 0.12 ? TINT.wall : TINT.paper));
      at.slab(f, [u - 0.03, u + 0.03], [y + ch * 0.22, y + ch * 0.22 + 0.06], [0.035 + out, 0.085 + out], fine(TINT.ink), "k");
    }
    // Above them jars, up to the cornice.
    at.slab(f, [-w, w], [4.42, 4.52], [-0.4, 0.09], edge);
    at.panel(f, [-w - 0.02, w + 0.02], [4.52, 6.06], -0.38, fine(TINT.back));
    for (const [y, room] of [[4.52, 0.74], [5.3, 0.74]] as const) {
      if (y > 5) at.slab(f, [-w, w], [y - 0.06, y], [-0.38, 0.05], wood);
      const own: Frame = { heading: f.heading, at: (u, up, o) => f.at(u, up, o - 0.38) };
      at.stock(own, [-w + 0.08, w - 0.08], y, room, 0.36, { kind: y > 5 ? "jars" : "bottles", full: 0.85 });
    }
    at.slab(f, [-w - 0.03, -w + 0.05], [1.14, 6.06], [-0.05, 0.1], edge, "k");
  }
}
