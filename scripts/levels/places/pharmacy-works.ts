import { DRIP, JARS, MORTARS } from "../../../src/levels/places/pharmacy-lab";
import { PANS, PASSAGEWAY, SCALES } from "../../../src/levels/places/pharmacy-scales";
import { hex, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { cross } from "./pharmacy-front";
import { type Fitter, fine, type Frame, frame, type Range, shaded, TINT } from "./pharmacy-kit";
import { BRASS, BRASS_DARK, drum, HALF, hoop, plain, reading, shell, sideOf, TAU } from "./pharmacy-rooms";

/** Where his medicine is made up and weighed: the laboratory, the great scales, and the passage behind the windows. All that stands still. */

const LAB = { paint: hex("#8aa88c"), tile: hex("#cfdcc4") } as const;
const STONE = hex("#8f9a92");
const WOOD = hex("#8a6a45");
const BROWNS = ["#6b3f20", "#7a4a26", "#8f5a2c", "#a86c38", "#5a3218", "#97602f"].map(hex);

/** A row of brown bottles, each two flat sides and a neck: there are too many of them to be round. */
export function bottles(at: Fitter, f: Frame, [u0, u1]: Range, y: number, o: number, tall = 0.5): void {
  for (let u = u0 + 0.03; u < u1 - 0.16; ) {
    const [w, h] = [at.between(0.13, 0.24), tall * at.between(0.62, 1)];
    if (at.next() < 0.93) {
      const color = at.next() < 0.1 ? hex("#3f7a68") : at.pick(BROWNS);
      const [mid, neck] = [u + w * 0.42, w * 0.2];
      const looks = [fine(shaded(color, 1.5)), fine(shaded(color, 0.72))];
      at.mesh.quad(f.at(u, y, o - 0.08), f.at(mid, y, o), f.at(mid, y + h * 0.72, o), f.at(u, y + h * 0.72, o - 0.08), looks[0]!);
      at.mesh.quad(f.at(mid, y, o), f.at(u + w, y, o - 0.08), f.at(u + w, y + h * 0.72, o - 0.08), f.at(mid, y + h * 0.72, o), looks[1]!);
      at.panel(f, [u + w / 2 - neck, u + w / 2 + neck], [y + h * 0.7, y + h * 0.9], o - 0.05, looks[1]!);
      at.panel(f, [u + w / 2 - neck * 1.4, u + w / 2 + neck * 1.4], [y + h * 0.88, y + h], o - 0.04, fine(at.next() < 0.5 ? TINT.cream : BRASS));
      if (at.next() < 0.7) at.panel(f, [u + w * 0.18, u + w * 0.82], [y + h * 0.18, y + h * 0.5], o + 0.004, fine(at.pick([TINT.cream, TINT.paper, hex("#cdb98a")])));
    }
    u += w + 0.02;
  }
}
/** Wooden shelves full of them. */
function cabinet(at: Fitter, f: Frame, u: Range, [y0, y1]: Range, pitch = 0.62): void {
  const rows = Math.round((y1 - y0) / pitch);
  at.panel(f, u, [y0, y1], 0.02, fine(hex("#2c2018")));
  for (let i = 0; i <= rows; i++) at.slab(f, u, [y0 + i * pitch - 0.05, y0 + i * pitch], [0, 0.34], fine(WOOD), "k");
  for (let i = 0; i < rows; i++) bottles(at, f, u, y0 + i * pitch, 0.27, pitch * 0.86);
  for (const s of u) at.slab(f, [s - 0.05, s + 0.05], [y0 - 0.05, y1 + 0.05], [0, 0.36], fine(shaded(WOOD, 0.8)), "k");
}
/** A flask or a retort on a table, something green or red in it. */
function flask(at: Fitter, [x, y, z]: Vec3, r: number, color: Rgb, glow = 0.7): void {
  at.mesh.lathe(x, y, z, [[r * 0.5, 0], [r, r * 0.7], [r * 0.9, r * 1.3]], fine(color, { glow }), 10);
  at.mesh.lathe(x, y + r * 1.3, z, [[r * 0.9, 0], [r * 0.3, r * 0.6], [r * 0.28, r * 1.7], [r * 0.4, r * 1.8]], fine(hex("#bfe3d4")), 10);
}
/** A flame under something, blue at its foot. */
function burner(at: Fitter, x: number, y: number, z: number): void {
  at.mesh.lathe(x, y, z, [[0.09, 0], [0.09, 0.02], [0.03, 0.05], [0.03, 0.18]], fine(BRASS), 8);
  at.mesh.lathe(x, y + 0.18, z, [[0.02, 0], [0.045, 0.05], [0.02, 0.14], [0, 0.18]], fine(hex("#ffc070"), { glow: 3 }), 6);
  for (const a of [0, 2.1, 4.2]) at.mesh.bar([x + Math.sin(a) * 0.14, y, z + Math.cos(a) * 0.14], [x + Math.sin(a) * 0.12, y + 0.4, z + Math.cos(a) * 0.12], 0.012, fine(TINT.ink), 4);
  hoop(at, [x, y + 0.4, z], 0.13, 0.014, fine(TINT.ink), 10);
}

export function laboratory(at: Fitter): void {
  const { mesh } = at;
  const box = [MORTARS.x0, MORTARS.x1, MORTARS.z0, MORTARS.z1] as const;
  shell(at, box, { z1: [[44, 48]], x0: [[22.3, 25.7]] }, { high: 6, door: 3.2, ...LAB, crosses: ["x0"] });
  // Mortars as tall as he is, and what grinds in them, leaning.
  MORTARS.stands.forEach(({ x, z, r }, i) => {
    const h = r * 2.1;
    mesh.lathe(x, 0, z, [[r * 0.72, 0], [r * 0.8, h * 0.06], [r * 0.5, h * 0.16], [r * 0.62, h * 0.3], [r * 0.95, h * 0.78], [r * 1.05, h * 0.94], [r * 1.05, h], [r * 0.84, h], [r * 0.7, h * 0.72], [0, h * 0.62]], fine(STONE), 20);
    for (const k of [0.36, 0.84]) mesh.lathe(x, h * k, z, [[r * (k < 0.5 ? 0.72 : 1.02), 0], [r * (k < 0.5 ? 0.74 : 1.06), 0.05]], fine(shaded(STONE, 0.7)), 20);
    const a = i * 2.2 + 0.6;
    const top: Vec3 = [x + Math.sin(a) * r * 0.9, h * 1.55, z + Math.cos(a) * r * 0.9];
    mesh.bar([x - Math.sin(a) * r * 0.2, h * 0.7, z - Math.cos(a) * r * 0.2], top, r * 0.13, fine(shaded(STONE, 1.25)), 9);
    mesh.lathe(top[0], top[1] - r * 0.1, top[2], [[0, 0], [r * 0.2, r * 0.08], [r * 0.2, r * 0.2], [0, r * 0.3]], fine(shaded(STONE, 1.3)), 9);
  });
  // Benches of stone with everything still standing on them; one flame has been burning since spring.
  for (const [i, [a, b, c, d]] of MORTARS.benches.entries()) {
    mesh.box((a + b) / 2, 0.92, (c + d) / 2, b - a + 0.06, 0.08, d - c + 0.06, fine(TINT.paper));
    mesh.box((a + b) / 2, 0, (c + d) / 2, b - a - 0.1, 0.92, d - c - 0.1, fine(WOOD));
    const x = i === 0 ? 52.7 : 38.75;
    for (let z = c + 0.5; z < d - 0.3; z += 0.72) {
      const n = at.next();
      if (n < 0.24) burner(at, x, 1, z);
      else if (n < 0.75) flask(at, [x + at.between(-0.2, 0.2), 1, z], at.between(0.12, 0.2), at.pick([hex("#7ad8a0"), hex("#e0885a"), hex("#8fd0d8"), hex("#d8c66a")]));
      else mesh.lathe(x, 1, z, [[0.16, 0], [0.2, 0.1], [0.24, 0.2], [0.2, 0.2], [0, 0.1]], fine(STONE), 12);
    }
    reading(at, [x, 1, i === 0 ? 24 : 31.6], 1, 6.2);
    // A coil of glass over it, that drips into nothing.
    const coil: Vec3[] = Array.from({ length: 40 }, (_, k) => [x + Math.sin(k * 0.7) * 0.16, 1.5 + k * 0.022, (c + d) / 2 + 1.4 + Math.cos(k * 0.7) * 0.16]);
    mesh.wire(coil, 0.018, fine(hex("#bff0dc"), { glow: 0.6 }), 4);
  }
  const [east, west, north, south] = [sideOf(box, "x1"), sideOf(box, "x0"), sideOf(box, "z1"), sideOf(box, "z0")];
  cabinet(at, east.f, east.range(20.6, 28.2), [1.5, 4.6]);
  cabinet(at, east.f, east.range(29.4, 36.4), [0.3, 4.6]);
  cabinet(at, west.f, west.range(28, 36), [1.5, 4.6]);
  cabinet(at, south.f, south.range(42, 50), [0.9, 4.6]);
  // The board on which somebody has worked out how much of it is too much.
  at.slab(north.f, north.range(49.2, 53), [1.5, 3.7], [0, 0.06], fine(WOOD), "k");
  at.panel(north.f, north.range(49.35, 52.85), [1.62, 3.58], 0.07, fine(hex("#223a33")));
  for (let i = 0; i < 7; i++) at.panel(north.f, [north.range(49.6, 51)[0] + at.next() * 0.3, north.range(49.6, 51)[0] + at.between(1.2, 2.6)], [1.84 + i * 0.24, 1.87 + i * 0.24], 0.076, fine(TINT.paper));
  at.pipe([[38.3, 5.2, 20.3], [38.3, 5.2, 36.7], [53.7, 5.2, 36.7], [53.7, 5.2, 20.4]], 0.11, BRASS_DARK);
  for (const [x, z] of [[42, 34], [50, 33.4], [42, 27.8], [50, 26], [45.8, 21.8]] as const) at.tube(x, 4.6, z, 2.4, { across: true, power: 0.75, radius: 7, hang: 1.2 });
}

export function dripRoom(at: Fitter): void {
  const { mesh } = at;
  const box = [DRIP.x0, DRIP.x1, DRIP.z0, DRIP.z1] as const;
  shell(at, box, { x0: [[22.3, 25.7]], x1: [[22.3, 25.7]] }, { high: 4.8, dado: 2.2, ...LAB, crosses: ["x0"] });
  for (const x of DRIP.rows) {
    // A rail with bottles hung head down, and in the floor the grating that takes what they lose.
    mesh.bar([x, 3.75, DRIP.z0], [x, 3.75, DRIP.z1], 0.05, fine(BRASS), 7);
    for (const z of [DRIP.z0 + 0.3, DRIP.z1 - 0.3]) mesh.bar([x, 3.75, z], [x, 4.9, z], 0.03, fine(BRASS_DARK), 5);
    for (let z = DRIP.z0 + 0.55; z < DRIP.z1 - 0.3; z += 0.62) {
      mesh.lathe(x, 2.9, z, [[0.02, 0], [0.05, 0.12], [0.06, 0.2]], fine(hex("#e2c26a"), { glow: 1.3 }), 7);
      mesh.lathe(x, 3.1, z, [[0.06, 0], [0.17, 0.12], [0.17, 0.5], [0, 0.56]], fine(at.pick(BROWNS)), 9);
      mesh.lathe(x, 3.26, z, [[0.176, 0], [0.176, 0.2]], fine(TINT.cream), 9);
    }
    mesh.box(x, 0.004, 24, DRIP.half * 2, 0.012, DRIP.z1 - DRIP.z0, fine(TINT.deep));
    for (let z = DRIP.z0 + 0.12; z < DRIP.z1; z += 0.27) mesh.box(x, 0.012, z, DRIP.half * 2 - 0.06, 0.018, 0.07, fine(hex("#7d8a72")), "b");
    for (const s of [-1, 1]) mesh.box(x + s * (DRIP.half + 0.02), 0, 24, 0.05, 0.03, DRIP.z1 - DRIP.z0, fine(hex("#d8c66a")));
  }
  for (const [side, z] of [["z0", 1], ["z1", -1]] as const) cabinet(at, sideOf(box, side).f, [-4.6, 4.6], [z > 0 ? 2.3 : 2.3, 4.2], 0.6);
  for (const x of [35.9, 33.9, 31.9, 29.9]) at.lamps.push(glim(x, 3, 24, "#d8ecb8", 0.5, 4.6));
}

/** What was put under the glass bells, one on each table; the two that lift hold nothing but a silver dish. */
const CURIOS: readonly ((at: Fitter, p: Vec3) => void)[] = [
  (at, [x, y, z]) => flask(at, [x, y, z], 0.16, hex("#7ad8a0")),
  (at, [x, y, z]) => { at.mesh.lathe(x, y, z, [[0.12, 0], [0.12, 0.04], [0.04, 0.1], [0.04, 0.24], [0.16, 0.34], [0.16, 0.5], [0.1, 0.6], [0, 0.62]], fine(TINT.cream), 12); },
  (at, [x, y, z]) => { at.mesh.lathe(x, y, z, [[0.18, 0], [0.18, 0.05], [0.1, 0.09], [0, 0.1]], fine(TINT.steelPale), 12); },
  (at, [x, y, z]) => { for (let i = 0; i < 5; i++) at.mesh.bar([x + (i - 2) * 0.05, y + 0.2, z], [x + (i - 2) * 0.075, y + 0.4 - Math.abs(i - 2) * 0.05, z], 0.026, fine(hex("#d8c8a8")), 5); at.mesh.lathe(x, y, z, [[0.07, 0], [0.12, 0.24], [0, 0.26]], fine(hex("#d8c8a8")), 8); },
  (at, [x, y, z]) => { at.mesh.lathe(x, y + 0.06, z, [[0, 0], [0.16, 0.1], [0.19, 0.2], [0.16, 0.32], [0, 0.4]], fine(TINT.paper), 12); at.mesh.lathe(x, y + 0.2, z - 0.15, [[0.08, 0], [0.08, 0.1]], fine(hex("#2f6b56"), { glow: 0.6 }), 10); },
  (at, [x, y, z]) => { at.mesh.lathe(x, y, z, [[0.18, 0], [0.18, 0.05], [0.1, 0.09], [0, 0.1]], fine(TINT.steelPale), 12); },
  (at, [x, y, z]) => { at.mesh.lathe(x, y, z, [[0.18, 0], [0.18, 0.05], [0.1, 0.09], [0, 0.1]], fine(TINT.steelPale), 12); },
  (at, [x, y, z]) => { at.mesh.bar([x, y, z], [x + 0.04, y + 0.4, z], 0.014, fine(hex("#5c8a4c")), 4); at.mesh.lathe(x + 0.04, y + 0.36, z, [[0.02, 0], [0.13, 0.1], [0.08, 0.18], [0, 0.12]], fine(hex("#c8503a"), { glow: 0.5 }), 7); },
  (at, [x, y, z]) => { at.mesh.lathe(x, y, z, [[0.14, 0], [0.14, 0.03], [0.02, 0.24], [0.14, 0.46], [0.14, 0.5], [0, 0.5]], fine(BRASS), 10); },
];
export function jarRoom(at: Fitter): void {
  const { mesh } = at;
  const box = [JARS.x0, JARS.x1, JARS.z0, JARS.z1] as const;
  shell(at, box, { x1: [[22.3, 25.7]], z0: [[19.4, 22.6]] }, { high: 5.6, ...LAB, crosses: ["z0"] });
  JARS.tables.forEach(({ x, z }, i) => {
    mesh.lathe(x, 0, z, [[0.34, 0], [0.34, 0.05], [0.08, 0.14], [0.07, 0.96]], fine(BRASS_DARK), 10);
    mesh.box(x, JARS.top[0], z, JARS.half * 2, JARS.top[1] - JARS.top[0], JARS.half * 2, fine(WOOD), "");
    mesh.lathe(x, JARS.top[1], z, [[0.46, 0], [0.46, 0.03], [0, 0.03]], fine(TINT.ink), 18);
    CURIOS[i]!(at, [x, JARS.top[1] + 0.03, z]);
    at.lamps.push(glim(x, 1.7, z, i % 2 ? "#a8ecd0" : "#ffcf86", 0.55, 3.4));
  });
  const [west, north, south, east] = [sideOf(box, "x0"), sideOf(box, "z1"), sideOf(box, "z0"), sideOf(box, "x1")];
  cabinet(at, west.f, west.range(16.6, 31.4), [0.4, 4.8]);
  cabinet(at, north.f, north.range(14.6, 27.4), [0.4, 4.8]);
  cabinet(at, south.f, south.range(23.4, 27.6), [0.4, 4.8]);
  cabinet(at, south.f, south.range(14.5, 18.6), [0.4, 4.8]);
  cabinet(at, east.f, east.range(26.6, 31.4), [0.4, 4.8]);
  for (const [x, z] of [[19.1, 26], [22.9, 22], [22.9, 30], [16, 18.4]] as const) at.tube(x, 4.5, z, 2.2, { across: true, power: 0.6, radius: 6.4, hang: 0.9 });
  // The short way down to the scales: warm, because of what burns there.
  // The hall is round, so its two walls are not equally long; above its end goes on what is over the door.
  const paint = hex("#7c8a72");
  const way = [19.4, 22.6, 9.2, 15.7] as const;
  const [right, left] = [sideOf(way, "x0"), sideOf(way, "x1")];
  at.wall(right.f, right.range(9.2, 15.7), [0, 3.7], { dado: 1.3, paint });
  at.wall(left.f, left.range(10.15, 15.7), [0, 3.7], { dado: 1.3, paint });
  at.shade([19.1, 19.4], [9.2, 15.7]);
  at.shade([22.6, 22.9], [10.15, 15.7]);
  at.panel(frame(21, SOFFIT.jars, 0), [-1.6, 1.6], [SCALES_DOOR, 3.7], 0, plain(at, paint));
  at.lamps.push(glim(21, 2.8, 12.6, "#ffbe70", 0.9, 6));
}

/** How high the doors of the round hall are, and how far from it what lies over them reaches into the passage: z towards the jars, x towards the windows. */
const SCALES_DOOR = 3.2;
export const SOFFIT = { jars: 10.6, windows: 14.4 } as const;
/** Where the wall of the corner leaves its line and slants to the post of the hall's door. */
const SLANT = { x: 15.34, z: 5.9, to: { x: 15.8, z: 5.64 } } as const;
/** The posts of the hall's doors, which close the ends of its shelves, and the boards over whoever goes through. */
function doorsOfScales(at: Fitter): void {
  const { x, z, r, pieces, doors } = SCALES;
  const piece = TAU / pieces;
  // Two pieces of the wall are left out for each door.
  const corner = (a: number, out = (r + 0.36) / Math.cos(piece / 2)): Vec3 => [x + Math.sin(a) * out, SCALES_DOOR, z + Math.cos(a) * out];
  const post = fine(shaded(WOOD, 0.75));
  doors.forEach(({ heading }, i) => {
    for (const s of [-1, 1] as const) {
      const a = heading + s * piece;
      const f = frame(x + Math.sin(a) * (r + 0.34), z + Math.cos(a) * (r + 0.34), a + Math.PI);
      // To the right of whoever faces the wall the heading becomes less.
      at.slab(f, s < 0 ? [-0.03, 0.12] : [-0.12, 0.03], [0, SCALES_DOOR + 0.16], [-0.12, 0.4], post);
    }
    for (const s of [-0.5, 0.5]) {
      const a = heading + s * piece;
      const half = r * Math.tan(piece / 2) + 0.04;
      at.slab(frame(x + Math.sin(a) * (r + 0.34), z + Math.cos(a) * (r + 0.34), a + Math.PI), [-half, half], [SCALES_DOOR, SCALES_DOOR + 0.16], [-0.04, 0.38], post);
    }
    const [from, middle, to] = [corner(heading - piece), corner(heading), corner(heading + piece)];
    const over = fine(shaded(WOOD, 0.6), { id: at.mesh.freshId() });
    const back = ([px, py, pz]: Vec3): Vec3 => (i === 0 ? [px, py, SOFFIT.jars] : [SOFFIT.windows, py, pz]);
    for (const [a, b] of [[from, middle], [middle, to]] as const) at.mesh.quad(a, b, back(b), back(a), over, [0, -1, 0]);
    if (i === 1) at.mesh.quad(to, [SLANT.x, SCALES_DOOR, SLANT.z], [SOFFIT.windows, SCALES_DOOR, SLANT.z], back(to), over, [0, -1, 0]);
  });
}
export function greatScales(at: Fitter): void {
  const { mesh } = at;
  const { x, z, r, pieces, weights } = SCALES;
  const [door, y1] = [3.2, 7.2];
  const wall = plain(at, hex("#3a2f26"));
  // Curved walls of brown bottles, up to where nobody can read them any more; free over the two doors.
  const doorOf = (a: number): boolean => SCALES.doors.some(({ heading, half }) => Math.abs(Math.atan2(Math.sin(a - heading), Math.cos(a - heading))) < half);
  drum(at, x, z, r + 0.36, pieces, [0, y1], () => wall, (a) => (doorOf(a) ? door : null));
  for (let i = 0; i < pieces; i++) {
    const a = (i / pieces) * TAU;
    const f = frame(x + Math.sin(a) * (r + 0.34), z + Math.cos(a) * (r + 0.34), a + Math.PI);
    const half = r * Math.tan(Math.PI / pieces) - 0.02;
    for (let k = 0; k < 10; k++) {
      const y = 0.3 + k * 0.68;
      if (doorOf(a) && y < door + 0.2) continue;
      at.slab(f, [-half - 0.04, half + 0.04], [y - 0.06, y], [0, 0.32], fine(WOOD), "k");
      bottles(at, f, [-half, half], y, 0.27, 0.58);
    }
    if (i % 4 === 0 && !doorOf(a)) {
      at.slab(f, [-half - 0.12, -half + 0.08], [0, y1], [0, 0.46], fine(shaded(WOOD, 0.75)), "k");
      mesh.lathe(...f.at(-half, y1 - 0.1, 0.3), [[0.12, 0], [0.24, 0.16], [0.24, 0.24], [0, 0.26]], fine(BRASS), 10);
    }
    at.shade([f.at(0, 0, -0.2)[0] - 0.3, f.at(0, 0, -0.2)[0] + 0.3], [f.at(0, 0, -0.2)[2] - 0.3, f.at(0, 0, -0.2)[2] + 0.3]);
  }
  doorsOfScales(at);
  for (const y of [door + 0.1, y1]) hoop(at, [x, y, z], r + 0.02, 0.07, fine(BRASS), 40);
  // A dome over it, dark, with a round window at the top: the light on the scales comes from there.
  const rib = fine(BRASS_DARK, { id: mesh.freshId() });
  const dome = [[r + 0.3, y1], [r * 0.86, y1 + 2.2], [r * 0.6, y1 + 3.8], [2.1, y1 + 4.9]] as const;
  for (let i = 0; i < 20; i++) {
    const [a, b] = [(i / 20) * TAU, ((i + 1) / 20) * TAU];
    const p = (t: number, [d, y]: readonly [number, number]): Vec3 => [x + Math.sin(t) * d, y, z + Math.cos(t) * d];
    for (let k = 0; k < 3; k++) mesh.quad(p(b, dome[k]!), p(a, dome[k]!), p(a, dome[k + 1]!), p(b, dome[k + 1]!), fine(shaded(hex("#3d5a4a"), 0.8 + (i % 2) * 0.35)));
    if (i % 2 === 0) for (let k = 0; k < 3; k++) mesh.bar(p(a, dome[k]!), p(a, dome[k + 1]!), 0.07, rib, 5);
    mesh.tri(p(b, dome[3]), p(a, dome[3]), [x, y1 + 5, z], [0, -1, 0], [0, -1, 0], [0, -1, 0], fine(hex("#e6f7e0"), { glow: 2.2 }));
  }
  hoop(at, [x, y1 + 4.88, z], 2.1, 0.12, fine(BRASS), 24);
  at.lamps.push(glim(x, 6, z, "#ffe6b0", 1.5, 11), glim(PANS[0].x, 3, PANS[0].z, "#ffd89a", 0.9, 6), glim(PANS[1].x, 3, PANS[1].z, "#ffd89a", 0.9, 6));
  at.tubes.push({ x, z, hw: 1.8, hd: 1.8, color: hex("#e6d8b0") });
  // Brass weights, as tall as he is and taller.
  weights.forEach(({ x: wx, z: wz, r: wr, high }, i) => {
    mesh.lathe(wx, 0, wz, [[wr * 0.96, 0], [wr, 0.06], [wr, high * 0.66], [wr * 0.8, high * 0.74], [wr * 0.26, high * 0.77], [wr * 0.26, high * 0.84], [wr * 0.5, high * 0.9], [wr * 0.46, high * 0.98], [0, high]], fine(BRASS), 20);
    mesh.lathe(wx, high * 0.16, wz, [[wr * 1.01, 0], [wr * 1.02, 0.05]], fine(BRASS_DARK), 20);
    const f = frame(wx + Math.sin(Math.PI + i) * wr, wz + Math.cos(Math.PI + i) * wr, Math.PI + i);
    at.sign(f, 0, high * 0.32, 0.03, wr * 0.9, 0.4, i ? "50 kg" : "20 kg", "#8a7140", "#2c2414");
  });
  // Smaller ones stand along the wall, by size.
  for (let i = 0; i < 9; i++) {
    const [a, k] = [2.3 + i * 0.09, 0.2 + i * 0.045];
    mesh.lathe(x + Math.sin(a) * (r - 0.6), 0, z + Math.cos(a) * (r - 0.6), [[k, 0], [k, k * 1.6], [k * 0.3, k * 1.8], [k * 0.5, k * 2.2], [0, k * 2.4]], fine(BRASS), 12);
  }
  // Out of the way on comes the first warm light in a long while, under a small cross.
  const out = SCALES.doors[1].heading;
  const f = frame(x + Math.sin(out) * r, z + Math.cos(out) * r, out + Math.PI);
  cross(at, f, door + 0.75, 0.46, 0.14);
  at.lamps.push(glim(...f.at(0, 2.6, -1.2), "#ffbe70", 1.5, 6.5), glim(...f.at(0, door + 0.4, 1), "#7dedbb", 0.7, 5));
}

/** Low windows between the passage and the hall, seen from one side. */
export function windows(at: Fitter, f: Frame, range: (a: number, b: number) => Range): void {
  for (let z = 14; z < 32.9; z += 2.375) {
    const [a, b] = range(z, z + 2.375);
    at.border(f, [a + 0.07, b - 0.07], [1.04, 2.1], [-0.05, 0.06], 0.07, fine(TINT.steelPale));
    // Glass cannot be painted: what one sees of it is where the light runs over it.
    at.mesh.quad(f.at(a + 0.4, 1.1, 0), f.at(a + 0.52, 1.1, 0), f.at(a + 1.1, 2.06, 0), f.at(a + 0.98, 2.06, 0), fine(hex("#bfe8d8"), { glow: 0.35 }));
    at.mesh.quad(f.at(a + 0.62, 1.1, 0), f.at(a + 0.66, 1.1, 0), f.at(a + 1.24, 2.06, 0), f.at(a + 1.2, 2.06, 0), fine(hex("#bfe8d8"), { glow: 0.35 }));
  }
}
export function passageway(at: Fitter): void {
  const { mesh } = at;
  const { x0, x1, z0, z1, door } = PASSAGEWAY;
  const paint = { paint: hex("#a89a78"), tile: hex("#c8b88e"), dado: 1.1 } as const;
  // The corner before it, and the passage.
  shell(at, [10, SOFFIT.windows, 2, 5.9], { x1: [[2.5, 5.75]] }, { high: 3.6, ...paint, without: ["z1"] });
  const corner = sideOf([10, SOFFIT.windows, 2, 5.9], "z1");
  at.wall(corner.f, corner.range(x1, SOFFIT.windows), [0, 3.6], paint);
  // Behind its door the wall goes on to the round hall, and slants to meet it.
  at.wall(corner.f, corner.range(14.9, SLANT.x), [0, SCALES_DOOR], paint);
  // The frame is as deep as the round wall behind it, and solid on both sides.
  for (const [a, b, deep] of [[2.3, 2.49, 0.4], [5.76, 5.9, 0.52]] as const) at.slab(frame(SOFFIT.windows, 0, HALF), [-b, -a], [0, SCALES_DOOR], [0.01, deep], fine(shaded(WOOD, 0.75)));
  const { x, z, to } = SLANT;
  const long = Math.hypot(to.x - x, to.z - z);
  at.wall(frame((x + to.x) / 2, (z + to.z) / 2, Math.atan2(to.z - z, x - to.x)), [-long / 2, long / 2], [0, SCALES_DOOR], paint);
  at.shade([x1, to.x], [z, z + 0.3]);
  shell(at, [10, x1, 5.9, z1], { x0: [[door[0], door[1]]] }, { high: 3.6, ...paint, without: ["z0", "x0"], crosses: ["x0"] });
  const west = sideOf([x0, x1, z0, z1], "x0");
  const { f, range } = west;
  at.panel(f, range(5.9, 14), [0, 3.6], 0, plain(at, paint.paint));
  at.panel(f, range(14, 33), [2.15, 3.6], 0, plain(at, paint.paint));
  at.panel(f, range(14, 33), [0, 1], 0, plain(at, shaded(paint.tile, 0.7)));
  at.panel(f, range(33, door[0]), [0, 3.6], 0, plain(at, paint.paint));
  at.panel(f, range(door[1], z1), [0, 3.6], 0, plain(at, paint.paint));
  at.panel(f, range(door[0], door[1]), [3.2, 3.6], 0, plain(at, paint.paint));
  at.border(f, range(door[0], door[1]), [0, 3.2], [0, 0.09], 0.14, fine(TINT.steelPale), false);
  // The wall is as thick as an arm is long: what one sees of it in the doorway.
  const thick = { ...paint, dado: 1.02 };
  at.wall(frame(9.55, door[0], 0), [-0.45, 0.45], [0, 3.2], thick);
  at.wall(frame(9.55, door[1], Math.PI), [-0.45, 0.45], [0, 3.2], thick);
  mesh.quad([9.1, 3.2, door[0]], [10, 3.2, door[0]], [10, 3.2, door[1]], [9.1, 3.2, door[1]], plain(at, paint.paint), [0, -1, 0]);
  at.shade([9.1, 10], [14, 33]);
  at.shade([9.1, 10], [5.9, 14]);
  // The desk under the windows: slips, stamps, a glass of tea that is still warm.
  at.slab(f, range(14, 33), [1, 1.05], [-0.62, 0.24], fine(WOOD));
  for (const z of [15, 19, 23, 27, 31]) at.slab(f, range(z - 0.04, z + 0.04), [0, 1], [0, 0.22], fine(shaded(WOOD, 0.7)), "k");
  windows(at, frame(x0 - 0.1, f.at(0, 0, 0)[2], HALF), range);
  for (let z = 14.6; z < 32.4; z += 0.9) {
    const u = west.u(z);
    const n = at.next();
    if (n < 0.4) for (let i = 0; i < 4; i++) at.slab(f, [u - 0.13 + i * 0.012, u + 0.13 + i * 0.012], [1.05 + i * 0.012, 1.06 + i * 0.012], [-0.05 + i * 0.01, 0.15 + i * 0.01], fine(TINT.paper));
    else if (n < 0.6) mesh.lathe(...f.at(u, 1.05, 0.06), [[0.06, 0], [0.06, 0.03], [0.02, 0.05], [0.03, 0.13], [0, 0.14]], fine(WOOD), 8);
    else if (n < 0.72) mesh.lathe(...f.at(u, 1.05, 0.06), [[0.045, 0], [0.055, 0.12]], fine(hex("#c8702c"), { glow: 0.7 }), 8);
  }
  for (const z of [16.6, 24.4, 31.4]) reading(at, [x0 - 0.22, 1.05, z], 1.1, 5.4);
  // His paper, stamped, in the tray: the only thing here that is meant for him.
  const tray = west.u(29.4);
  at.slab(f, [tray - 0.24, tray + 0.24], [1.05, 1.09], [-0.1, 0.2], fine(BRASS));
  at.panel(frame(...([f.at(tray, 0, 0)[0], f.at(tray, 0, 0)[2]] as const), HALF), [-0.16, 0.16], [1.1, 1.1], 0, fine(TINT.paper));
  at.mesh.quad(f.at(tray - 0.17, 1.1, 0.17), f.at(tray + 0.17, 1.1, 0.17), f.at(tray + 0.17, 1.14, -0.08), f.at(tray - 0.17, 1.14, -0.08), fine(TINT.paper, { glow: 0.9 }));
  at.mesh.quad(f.at(tray - 0.1, 1.112, 0.12), f.at(tray + 0.05, 1.112, 0.12), f.at(tray + 0.05, 1.126, 0.02), f.at(tray - 0.1, 1.126, 0.02), fine(hex("#c8402c"), { glow: 1 }));
  // Across from it lockers, white coats on their hooks, and a clock.
  const east = sideOf([x0, x1, z0, z1], "x1");
  for (let i = 0; i < 9; i++) at.slab(east.f, east.range(10 + i * 0.62, 10.58 + i * 0.62), [0.1, 2], [0, 0.42], fine(shaded(TINT.steel, 0.8 + at.next() * 0.3)), "k");
  for (let i = 0; i < 7; i++) {
    const u = east.u(18.4 + i * 1.02);
    mesh.bar(east.f.at(u, 1.92, 0), east.f.at(u, 1.96, 0.16), 0.018, fine(BRASS), 4);
    if (i === 3) continue;
    const coat = fine(shaded(TINT.paper, 0.75 + at.next() * 0.25), { id: mesh.freshId() });
    at.slab(east.f, [u - 0.2, u + 0.2], [1.5, 1.86], [0.04, 0.2], coat, "k");
    at.slab(east.f, [u - 0.25, u + 0.25], [0.72, 1.5], [0.03, 0.23], coat, "k");
    for (const s of [-1, 1]) at.slab(east.f, [u + s * 0.27 - 0.06, u + s * 0.27 + 0.06], [1, 1.8], [0.05, 0.17], coat, "k");
  }
  cabinet(at, east.f, east.range(26, 33), [0.5, 3.1], 0.52);
  for (const z of [10.6, 21, 27.4, 35.8]) at.tube(11.7, 3.25, z, 1.9, { power: 0.42, radius: 4.8, hang: 0 });
  at.lamps.push(glim(12, 2.4, 4, "#ffbe70", 1, 6));
  at.sign(sideOf([x0, x1, z0, z1], "z1").f, 0, 2.4, 0.04, 2.2, 0.4, "للموظفين فقط", "#8a3f2e", "#f0e6cf", 0.4);

}
