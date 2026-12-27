import { ARCHIVE, BANKS, LADDERS, STAIRS } from "../../../src/levels/places/pharmacy-stacks";
import { PAPER, SLIDE, TUBES, VALVES } from "../../../src/levels/places/pharmacy-tubes";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { cross } from "./pharmacy-front";
import { type Fitter, fine, frame, shaded, TINT } from "./pharmacy-kit";
import { BRASS, BRASS_DARK, HALF, hoop, plain, rail, reading, shell, sideOf, stub } from "./pharmacy-rooms";

/** Where he seeks: the rolling archive, the shelves three floors high, the tube hall and the chute of pills. All that stands still. */

const OLIVE = hex("#7f927a");
const WOOD = hex("#8a6a45");
/** Files and slips that somebody has put down here and not come back for. */
function heap(at: Fitter, x: number, y: number, z: number, count: number, spread: number): void {
  for (let i = 0; i < count; i++) at.tumbled([x + at.between(-spread, spread), y + 0.05 + at.next() * 0.1, z + at.between(-spread, spread)], [at.between(0.22, 0.34), 0.05, at.between(0.18, 0.26)], [at.next() * 0.2, at.next() * 6, at.next() * 0.2], fine(at.pick([TINT.paper, TINT.cream, hex("#b8a27a"), TINT.wallPale])), false);
}
/** A pile of files as high as a table, a little askew. */
function files(at: Fitter, x: number, y: number, z: number, count: number): void {
  for (let i = 0; i < count; i++) at.slab(frame(x + at.between(-0.03, 0.03), z + at.between(-0.03, 0.03), at.between(-0.25, 0.25)), [-0.17, 0.17], [y + i * 0.055, y + i * 0.055 + 0.05], [-0.13, 0.13], fine(at.pick([hex("#b8a27a"), hex("#8f7f5c"), TINT.paper, hex("#7b9a86")])), "u");
}

export function archive(at: Fitter): void {
  const { mesh } = at;
  // Through the wall of the store.
  shell(at, [9.4, 14, 92.9, 95.9], { x0: [[92.9, 95.9]], x1: [[92.9, 95.9]] }, { high: 3.6, without: ["x0"], crosses: ["x1"] });
  const box = [ARCHIVE.x0, ARCHIVE.x1, ARCHIVE.z0, ARCHIVE.z1] as const;
  shell(at, box, { x0: [[92.9, 95.9]], x1: [[95.4, 98.7]] }, { high: 6.6, paint: OLIVE, crosses: ["x1"] });
  // The rails under both banks, and over them the signs that say what should be in there.
  for (const { x0, x1, wheel } of BANKS) {
    for (const x of [x0 + 0.5, (x0 + x1) / 2, x1 - 0.5]) for (const off of [-0.07, 0.07]) mesh.box(x + off, 0, (ARCHIVE.z0 + ARCHIVE.z1) / 2, 0.035, 0.025, ARCHIVE.z1 - ARCHIVE.z0, fine(TINT.steelPale), "ns");
    // The column that the wheel sits on.
    mesh.lathe(wheel.x, 0, wheel.z, [[0.26, 0], [0.26, 0.05], [0.1, 0.12], [0.08, 1.1], [0.14, 1.16], [0, 1.2]], fine(BRASS_DARK), 10);
    for (const x of [x0 - 0.1, x1 + 0.1]) at.truss([x, 5.3, ARCHIVE.z0], [x, 5.3, ARCHIVE.z1], 0.5);
  }
  // Along both short walls: cabinets with small drawers, piles of files, a desk with its lamp still on.
  const west = sideOf(box, "x0");
  const east = sideOf(box, "x1");
  for (const [a, b] of [[87.2, 92.4], [96.4, 101.2]] as const) {
    const u = west.range(a, b);
    at.slab(west.f, u, [0, 2.5], [0, 0.5], fine(TINT.steelDark), "ku");
    const [cols, rows] = [Math.round((b - a) / 0.42), 6];
    for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
      const [w, h] = [(b - a) / cols, 2.4 / rows];
      const at0 = u[0] + i * w;
      at.slab(west.f, [at0 + 0.02, at0 + w - 0.02], [0.06 + k * h, 0.03 + (k + 1) * h], [0.5, 0.515 + (at.next() < 0.07 ? 0.22 : 0)], fine(shaded(OLIVE, 0.8 + at.next() * 0.3)), "k");
      at.panel(west.f, [at0 + w * 0.3, at0 + w * 0.7], [0.06 + (k + 0.6) * h, 0.06 + (k + 0.8) * h], 0.52, fine(TINT.paper));
    }
    for (let i = 0; i < 5; i++) files(at, ARCHIVE.x0 + 0.27, 2.5, a + 0.5 + i * 0.95, 3 + Math.floor(at.next() * 9));
  }
  at.shelf(east.f, { u: east.range(87.2, 94.9), y: [0.1, 5], deep: 0.5, pitch: 0.7, bay: 1.5, kind: "big" });
  mesh.box(27.3, 0.72, 100.6, 1.7, 0.06, 0.8, fine(WOOD));
  for (const s of [-0.75, 0.75]) mesh.box(27.3 + s, 0, 100.6, 0.08, 0.72, 0.7, fine(shaded(WOOD, 0.7)));
  reading(at, [27.8, 0.78, 100.7], 1.05, 6.4);
  files(at, 26.8, 0.78, 100.6, 6);
  heap(at, 27.3, 0, 99.9, 12, 0.7);
  heap(at, 38.6, 0, 90.4, 14, 0.8);
  heap(at, 16, 0, 98.6, 12, 0.8);
  for (const [x, z] of [[16, 90.4], [16, 98.4], [27.3, 89.6], [27.3, 96], [38.3, 91.4], [38.3, 97]] as const) at.tube(x, 5, z, 2.6, { power: 0.8, radius: 7, hang: 1.4 });
  at.tube(11.7, 3.1, 94.4, 1.8, { across: true, power: 0.7, radius: 5, hang: 0 });
  at.sign(west.f, west.u(94.4), 3.95, 0.05, 3, 0.5, "الأرشيف · ARCHIVE", "#0e261f", "#aef0cf", 1);
  at.pipe([[14.3, 5.9, 87.3], [39.7, 5.9, 87.3], [39.7, 4.6, 87.3]], 0.12, TINT.board);
}

export function ladders(at: Fitter): void {
  const { mesh } = at;
  const [x0, x1] = [LADDERS.x0 + 0.3, LADDERS.x1];
  const box = [x0, x1, LADDERS.z0, LADDERS.z1] as const;
  shell(at, box, { x0: [[95.4, 98.7]] }, { high: 9.6, paint: OLIVE, without: ["z0"] });
  // Shelves up to the ceiling on both sides, and the front of each ledge is one as well.
  const [west, east, north] = [sideOf(box, "x0"), sideOf(box, "x1"), sideOf(box, "z1")];
  const tall = { deep: 0.42, pitch: 0.78, bay: 1.6, kind: "big", full: 0.9 } as const;
  at.shelf(east.f, { u: east.range(89.1, 101.6), y: [0.1, 9], ...tall });
  at.shelf(east.f, { u: east.range(83, 89), y: [2.6, 9], ...tall });
  at.shelf(east.f, { u: east.range(74.6, 79), y: [5.1, 9], ...tall });
  at.shelf(west.f, { u: west.range(89.1, 95.2), y: [0.1, 9], ...tall });
  at.shelf(west.f, { u: west.range(95.4, 98.7), y: [4.6, 9], ...tall });
  at.shelf(west.f, { u: west.range(83, 89), y: [2.6, 9], ...tall });
  at.shelf(west.f, { u: west.range(74.6, 79), y: [5.1, 9], ...tall });
  at.shelf(north.f, { u: north.range(41, 51.6), y: [0.1, 9], ...tall });
  const front = (z: number, y: readonly [number, number]): void => at.shelf(frame((LADDERS.x0 + x1) / 2, z - 0.5, 0), { u: [-5.8, 5.98], y: [y[0] + 0.05, y[1] - 0.1], deep: 0.5, pitch: 0.58, bay: 1.3, kind: "mixed" });
  front(89, [0, 2.5]);
  front(79, [2.2, 5]);
  // Between the two ledges lie the backs of what nobody reaches: boards, and dust-grey cartons on them.
  mesh.box(46, 2, 81, 12, 0.2, 4, fine(TINT.steelDark));
  for (let i = 0; i < 26; i++) {
    const x = at.between(41.2, 51.2);
    if (x > 41.6 && x < 44.4) continue;
    at.tumbled([x, 2.36, at.between(79.5, 82.6)], [at.between(0.4, 0.7), 0.34, at.between(0.3, 0.5)], [0, at.next() * 6, 0]);
  }
  for (const { y, z0, z1 } of LADDERS.ledges) {
    mesh.box(46, y - 0.12, z1 - 0.04, 12, 0.13, 0.12, fine(BRASS));
    for (const z of [z0 + 0.1, z1 - 0.3]) mesh.box(46, y - 0.08, z, 12, 0.06, 0.12, fine(TINT.steelDark));
  }
  rail(at, [40.4, 2.5, 89], [44.7, 2.5, 89], BRASS);
  rail(at, [47.3, 2.5, 89], [51.9, 2.5, 89], BRASS);
  rail(at, [40.4, 5, 79], [41.7, 5, 79], BRASS);
  rail(at, [44.3, 5, 79], [51.9, 5, 79], BRASS);
  // The rails that the stairs roll on, and the posts of their brakes.
  for (const { z, y, brake } of STAIRS) {
    for (const off of [-2.6, 2.4]) mesh.box(46.5, y, z + off, 10.6, 0.03, 0.07, fine(BRASS_DARK), "ew");
    mesh.lathe(brake.x, y, brake.z, [[0.16, 0], [0.16, 0.05], [0.05, 0.1], [0.05, 1.3], [0.12, 1.34], [0.12, 1.4]], fine(BRASS_DARK), 8);
  }
  // The last wall, with the door out of which the light of the tube hall comes.
  const last = frame(46, LADDERS.z0, 0);
  at.panel(last, [-5.7, -1.6], [4.9, 9.6], 0, plain(at, OLIVE));
  at.panel(last, [1.6, 6], [4.9, 9.6], 0, plain(at, OLIVE));
  at.panel(last, [-1.6, 1.6], [8.2, 9.6], 0, plain(at, OLIVE));
  at.border(last, [-1.6, 1.6], [5, 8.2], [0, 0.1], 0.16, fine(BRASS), false);
  cross(at, last, 8.95, 0.4, 0.12);
  at.lamps.push(glim(46, 8, 76.4, "#7dedbb", 0.9, 7));
  for (const [x, z, y] of [[43.4, 99.4, 7.4], [48.6, 95, 7.4], [43.4, 91, 7.4], [48.6, 86, 7.4], [43.4, 81.4, 7.6], [48.6, 77, 7.9]] as const) at.tube(x, y, z, 2.4, { across: true, power: 0.75, radius: 7.4, hang: 1.4 });
  reading(at, [50.7, 2.5, 88.2], 0.8, 5);
  heap(at, 42, 0, 100.4, 12, 0.7);
  heap(at, 50, 2.5, 84.4, 10, 0.7);
  for (let i = 0; i < 6; i++) files(at, 41 + (i % 2) * 0.5, 5, 75 + i * 0.5, 4 + Math.floor(at.next() * 9));
  shell(at, [44.4, 47.6, 71, 74.5], { z0: [[44.4, 47.6]], z1: [[44.4, 47.6]] }, { y: 5, high: 3.7, without: ["z0", "z1"] });
}

/** A tube of glass with a light in it, held by rings of brass. */
function pneumatic(at: Fitter, points: readonly Vec3[], r = 0.13, rings = true): void {
  at.mesh.wire(points, r, fine(hex("#6fc9a4"), { glow: 0.75, id: at.mesh.freshId() }), 8);
  at.mesh.wire(points.map(([x, y, z]): Vec3 => [x, y + r * 0.8, z]), r * 0.26, fine(hex("#e8fff4"), { glow: 0.9, id: at.mesh.freshId() }), 4);
  if (!rings) return;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(1, Math.round(long / 1.5));
    for (let k = 0; k <= n; k++) {
      const p = (q: number): Vec3 => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
      const half = 0.05 / Math.max(long, 0.1);
      at.mesh.bar(p(Math.max(0, k / n - half)), p(Math.min(1, k / n + half)), r * 1.35, fine(BRASS), 8);
    }
  }
}
/** An engine of brass: a drum with a dome, bands and rivets. */
function engine(at: Fitter, x: number, y: number, z: number, r: number, high: number): void {
  const { mesh } = at;
  mesh.lathe(x, y, z, [[r * 1.06, 0], [r * 1.06, 0.18], [r * 0.95, 0.24], [r * 0.95, high * 0.66], [r * 0.86, high * 0.8], [r * 0.56, high * 0.93], [r * 0.2, high], [0, high]], fine(BRASS_DARK), 22);
  for (const k of [0.16, 0.4, 0.64]) mesh.lathe(x, y + high * k, z, [[r, 0], [r * 1.02, 0.03], [r * 1.02, 0.1], [r, 0.13]], fine(BRASS), 22);
  for (let i = 0; i < 5; i++) {
    const f = frame(x + Math.sin(i * 1.257) * r * 0.96, z + Math.cos(i * 1.257) * r * 0.96, i * 1.257, y);
    at.slab(f, [-r * 0.2, r * 0.2], [high * 0.22, high * 0.36], [0, 0.05], fine(TINT.ink), "k");
    at.panel(f, [-r * 0.16, r * 0.16], [high * 0.24, high * 0.34], 0.055, fine(i % 2 ? hex("#ffcf86") : TINT.tube, { glow: 1.4 }));
  }
}
export function tubeHall(at: Fitter): void {
  const { mesh } = at;
  const { x0, x1, z0, z1, y, pump, small } = TUBES;
  const box = [x0, x1, z0, z1] as const;
  const paint = hex("#6d9a90");
  shell(at, box, { z0: [[SLIDE.x0, SLIDE.x1]], z1: [[44.4, 47.6]] }, { y, high: 4.4, paint, crosses: ["z0"] });
  engine(at, pump.x, y, pump.z, pump.r, 3.4);
  small.forEach((one) => engine(at, one.x, y, one.z, 0.6, 2.4));
  // Tubes run over all walls, round the engine and into each other.
  const roof = y + 3.7;
  for (const [i, one] of small.entries()) pneumatic(at, [[one.x, y + 2.4, one.z], [one.x, roof - 0.1 * i, one.z], [pump.x, roof - 0.1 * i, one.z], [pump.x, roof - 0.1 * i, pump.z], [pump.x, y + 3.2, pump.z]]);
  for (let i = 0; i < 4; i++) {
    const up = y + 3 + i * 0.32;
    pneumatic(at, [[x0 + 0.25, up, z0 + 0.4 + i * 0.3], [x0 + 0.25, up, z1 - 0.3], [x1 - 0.25, up, z1 - 0.3], [x1 - 0.25, up, z0 + 0.4 + i * 0.3]], 0.1);
  }
  // Along the walls the stations: a row of mouths with flaps, and below them baskets full of capsules.
  for (const side of ["x0", "x1"] as const) {
    const { f, u } = sideOf(box, side, y);
    for (let z = z0 + 2.4; z < z1 - 1.4; z += 1.7) {
      if (VALVES.some(({ from, to }) => Math.abs(from.z - z) < 1 || Math.abs(to.z - z) < 1)) continue;
      const at0 = u(z);
      at.slab(f, [at0 - 0.5, at0 + 0.5], [0.9, 1.95], [0, 0.28], fine(shaded(BRASS_DARK, 0.9)), "k");
      for (const s of [-0.22, 0.22]) {
        stub(at, f.at(at0 + s, 1.55, 0.1), f.at(at0 + s, 1.55, 0.42), 0.14, fine(BRASS), 10);
        stub(at, f.at(at0 + s, 1.55, 0.4), f.at(at0 + s, 1.55, 0.43), 0.11, fine(at.next() < 0.3 ? hex("#ffcf86") : TINT.ink, at.next() < 0.3 ? { glow: 1.2 } : {}), 10);
        mesh.bar(f.at(at0 + s, 1.95, 0.14), f.at(at0 + s, 3, 0.14), 0.06, fine(BRASS), 6);
      }
      at.slab(f, [at0 - 0.45, at0 + 0.45], [0.32, 0.8], [0, 0.42], fine(TINT.steelDark), "kt");
      for (let i = 0; i < 6; i++) mesh.bar(f.at(at0 - 0.34 + i * 0.13, 0.76, 0.08), f.at(at0 - 0.3 + i * 0.13, 0.84 + at.next() * 0.1, 0.36), 0.055, fine(at.pick([BRASS, TINT.paper, TINT.steelPale])), 6);
    }
  }
  // The three mouths that he can use, and where they shoot to.
  for (const { from, to } of VALVES) {
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    const [dx, dz] = [(to.x - from.x) / long, (to.z - from.z) / long];
    for (const [px, pz, s] of [[from.x, from.z, 1], [to.x, to.z, -1]] as const) {
      stub(at, [px - dx * 0.5 * s, y + 1.1, pz - dz * 0.5 * s], [px + dx * 0.16 * s, y + 1.1, pz + dz * 0.16 * s], 0.62, fine(BRASS), 16);
      stub(at, [px + dx * 0.15 * s, y + 1.1, pz + dz * 0.15 * s], [px + dx * 0.18 * s, y + 1.1, pz + dz * 0.18 * s], 0.48, fine(TINT.ink), 16);
    }
    // A line of brass in the floor says where the capsule will run.
    mesh.box((from.x + to.x) / 2, y, (from.z + to.z) / 2, Math.abs(dx) > 0.5 ? long : 0.1, 0.012, Math.abs(dx) > 0.5 ? 0.1 : long, fine(BRASS, { glow: 0.2 }));
  }
  pneumatic(at, PAPER.map(({ x, y: up, z }): Vec3 => [x, up, z]), 0.17);
  for (const [x, z] of [[42, 68.4], [50, 68.4], [50, 60], [41, 61], [43, 53.6], [49.4, 54.6]] as const) at.pendant(x, y + 2.6, z, 1.1, x > 45 ? "#ffcf86" : "#c8f4dd", 0.8, 6.4);
  at.sign(sideOf(box, "z0", y).f, 0, 4, 0.05, 3.4, 0.42, "الصيدلية ترسل · DISPATCH", "#0e261f", "#aef0cf", 1);
}
export function pillSlide(at: Fitter): void {
  const { mesh } = at;
  const { x0, x1, z0, z1, posts } = SLIDE;
  const steel = plain(at, hex("#5d8579"));
  for (const s of [-1, 1] as const) {
    const f = frame(s < 0 ? x0 : x1, (z0 + z1) / 2, -s * HALF);
    at.panel(f, [-6.5, 6.5], [0, 8.6], 0, steel);
    for (let i = 0; i < 6; i++) at.slab(f, [-6.2 + i * 2.3, -6.05 + i * 2.3], [0, 8.6], [0, 0.1], fine(TINT.steelDark), "k");
    at.shade(s < 0 ? [x0 - 0.3, x0] : [x1, x1 + 0.3], [z0, z1]);
  }
  const on = (z: number): number => ((z - z0) / (z1 - z0)) * 5;
  // Pills by the hundred, that no foot holds on.
  const colors = [TINT.paper, TINT.cream, hex("#d8745c"), hex("#7dcfb4"), hex("#e2c26a"), hex("#9fb8d8")];
  for (let i = 0; i < 520; i++) {
    const [x, z] = [at.between(x0 + 0.1, x1 - 0.1), at.between(z0 - 0.9, z1 - 0.2)];
    const [y, a, r] = [Math.max(0, on(z)) + 0.04, at.next() * 6.3, at.between(0.05, 0.085)];
    if (posts.some((one) => Math.hypot(one.x - x, one.z - z) < 0.4)) continue;
    const [s, c] = [Math.sin(a) * r * 1.5, Math.cos(a) * r * 1.5];
    const color = at.pick(colors);
    mesh.bar([x - s, y, z - c], [x, y, z], r, fine(color), 5);
    mesh.bar([x, y, z], [x + s, y, z + c], r, fine(at.next() < 0.5 ? color : TINT.paper), 5);
  }
  for (const { x, z } of posts) {
    mesh.lathe(x, on(z) - 0.3, z, [[0.34, 0], [0.34, 1.6], [0.36, 1.62], [0.36, 1.8], [0.34, 1.82], [0.34, 7 - on(z)]], fine(TINT.steel), 12);
    for (let k = 0; k < 3; k++) mesh.lathe(x, on(z) + 0.4 + k * 0.4, z, [[0.35, 0], [0.352, 0.16]], fine(k % 2 ? TINT.ink : TINT.cream), 12);
  }
  for (const z of [39.4, 43.4, 47.4]) at.tube(46, on(z) + 3.5, z, 2.2, { across: true, power: 0.85, radius: 6.4, hang: 0.6 });
  hoop(at, [46, 0.03, 37], 0.01, 0.01, steel, 3);
}
