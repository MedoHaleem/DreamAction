import * as THREE from "three";
import { GALLERY_OUT, LOST_CLOCK, LOWER, NECK, OUT_RAILS, STREAM, UPPER, type Glass } from "../../../src/levels/places/stairwell-behind-plan";
import { DEG } from "../../../src/levels/places/stairwell-plan";
import { S } from "../../../src/levels/places/stairwell-way";
import { FINE_STROKES, hex, type Look, LONG_STROKES, type PaintMesh, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lantern } from "../../../src/ui/campaign/town/buildings";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { chain, cog, disc, face, frameAt, hoop, mixTone, numerals, on, planeOf, type Site, stoneTone, throwLight, TONE, WARM } from "./stairwell-kit";
import { beam, boards, bracket, flanks, heap, lane, type Maker, type Moving, railing, upright, wall } from "./stairwell-mason";
import { trail } from "./stairwell-ways";
import { clearGlass } from "./stairwell-glass";
import { clockHand } from "./stairwell-works";

/** The hall of the two glasses: an hourglass that somebody took apart, each half as wide as a house, among wheels that nobody can stop. */

export const SAND = hex("#d2a04c");
const HALL = { x0: 20.4, x1: 62.2, z0: -32.3, z1: -4.2, low: -25, high: -3.4 } as const;
/** From one place so many metres towards a heading in degrees. */
const from = (g: { x: number; z: number }, deg: number, r: number, y: number): Vec3 => [g.x + Math.sin(deg * DEG) * r, y, g.z + Math.cos(deg * DEG) * r];

/** How wide a bulb is at a height, from its foot at `low` up to its cap at `top`. */
const outline = (low: number, top: number): readonly (readonly [number, number])[] => [
  [2.2, low - 4.2], [4.2, low - 3.4], [6.6, low - 2.3], [8.4, low - 1.1], [9.24, low + 0.4], [9.26, low + 2.6], [9.26, top - 5.6], [8.9, top - 3.6], [7.7, top - 1.9], [5.6, top - 0.7], [3.1, top], [1.5, top + 0.6],
];
const TOPS = { upper: -5.6, lower: -6.4 } as const;
const DOORS = { upper: [{ deg: GALLERY_OUT.plank.deg, y: -14 }, { deg: -100, y: -18.5 }], lower: [{ deg: 80, y: -18.5 }, { deg: 180, y: -14.5 }] } as const;
/** One bulb: a foot and a lid with four slender rods between them, as an hourglass has them, and round doors. Its glass is made in `panes`. */
function bulb(site: Site, g: Glass, rods: readonly number[], top: number, doors: readonly { deg: number; y: number }[]): void {
  const { mesh } = site;
  const brass: Look = { color: TONE.brass, map: FINE_STROKES, id: mesh.freshId() };
  const wood: Look = { color: scale(TONE.wood, 0.9), map: FINE_STROKES, id: mesh.freshId() };
  for (const deg of rods) {
    mesh.bar(from(g, deg, 10, -24.6), from(g, deg, 10, top + 0.7), 0.13, wood, 8);
    for (const y of [-24, -19, -12.5, top]) mesh.bar(from(g, deg, 10, y), from(g, deg, 10, y + 0.34), 0.21, brass, 8);
  }
  mesh.lathe(g.x, top + 0.62, g.z, [[0, 0], [10.3, 0], [10.6, 0.12], [10.6, 0.36], [10.2, 0.5], [0, 0.5]], wood, 40);
  mesh.lathe(g.x, -24.95, g.z, [[10.6, 0], [10.6, 0.4], [10.2, 0.52], [0, 0.52]], wood, 40);
  // Its mouth above and its foot below are held in brass, and one thin hoop lies round it where it is widest.
  mesh.lathe(g.x, top - 0.1, g.z, [[3.2, 0], [3.3, 0.16], [2.4, 0.42], [1.6, 0.6], [1.6, 0.9]], brass, 24);
  mesh.lathe(g.x, -23.4, g.z, [[1.4, -1.4], [1.7, -0.6], [2.4, 0], [2.4, 0.2]], brass, 20);
  for (let k = 0; k < 48; k++) mesh.bar(from(g, k * 7.5, 9.3, -18.95), from(g, (k + 1) * 7.5, 9.3, -18.95), 0.07, brass, 5);
  for (const { deg, y } of doors) {
    const plane = planeOf(from(g, deg, 9.2, y + 1.35), [-Math.cos(deg * DEG), 0, Math.sin(deg * DEG)], [0, 1, 0]);
    hoop(mesh, plane, 1.72, 2.12, -0.28, 0.28, { color: TONE.brass, map: FINE_STROKES }, 32, { bevel: 0.08 });
    for (let k = 0; k < 16; k++) disc(mesh, plane, 0, 0.055, 0.29, { color: TONE.brassLit, map: FINE_STROKES }, 6, 0, Math.PI * 2, Math.sin((k / 16) * Math.PI * 2) * 1.92, Math.cos((k / 16) * Math.PI * 2) * 1.92);
    for (const out of [0.7, -0.7]) {
      const [lx, ly, lz] = on(plane, 0, 2.05, out);
      mesh.bar(on(plane, 0, 2, 0), [lx, ly + 0.1, lz], 0.04, { color: TONE.ironLit });
      lantern(mesh, lx, ly + 0.1, lz, 0.5, 2.2);
      site.halos.push({ at: [lx, ly - 0.2, lz], size: 0.4, color: hex("#ff9a3c") });
    }
    throwLight(site, on(plane, 0, 0.9, 1.4), WARM, 1.1, 8.5, 6);
    throwLight(site, on(plane, 0, 0.9, -1.4), WARM, 0.7, 5.5, 5);
  }
}

/** The panes of both, and of the neck between them. */
function panes(view: TownView): void {
  for (const [g, top, doors] of [[UPPER, TOPS.upper, DOORS.upper], [LOWER, TOPS.lower, DOORS.lower]] as const) {
    const line = outline(-19, top);
    const n = 72;
    const sheets = line.slice(1).flatMap(([r, y], i) => Array.from({ length: n }, (_, k) => {
      const [[r0, y0], a, b] = [line[i]!, (k * 360) / n, ((k + 1) * 360) / n];
      return [from(g, a, r0, y0), from(g, b, r0, y0), from(g, b, r, y), from(g, a, r, y)] as const;
    }));
    // Round as a bottle: its shoulders lean outwards and up.
    const normal = ([x, y, z]: Vec3): Vec3 => {
      const [dx, dy, dz] = [(x - g.x) / 9.3, Math.max(0, y - (top - 5.6)) / 7 + Math.min(0, y + 18.6) / 6, (z - g.z) / 9.3];
      const long = Math.hypot(dx, dy, dz) || 1;
      return [dx / long, dy / long, dz / long];
    };
    clearGlass(view, sheets, normal, doors.map(({ deg, y }) => [...from(g, deg, 9.24, y + 1.35), 1.92] as const));
  }
  const [c, d] = [NECK.from, NECK.to];
  const middle = { y: c.y + 1.2, z: -18.55 };
  const tube = (px: number, k: number): Vec3 => [px, middle.y + Math.cos((k / 36) * Math.PI * 2) * 2.05, middle.z + Math.sin((k / 36) * Math.PI * 2) * 2.05];
  clearGlass(view, Array.from({ length: 36 }, (_, k) => [tube(c.x - 0.6, k), tube(c.x - 0.6, k + 1), tube(d.x + 0.6, k + 1), tube(d.x + 0.6, k)] as const), ([, y, z]) => [0, (y - middle.y) / 2.05, (z - middle.z) / 2.05], []);
}

/** The gallery on the wall of the hall, from which he sees both glasses before he goes in: boards on struts, a railing, and a shelf of small glasses that somebody has tried out first. */
function gallery(site: Site): void {
  const { mesh, next } = site;
  const { west, east, north, south, landing, end, plank } = GALLERY_OUT;
  const y = UPPER.from;
  boards(site, west, east, south, north + 0.2, y, "z", { tone: TONE.woodLit });
  boards(site, west, landing, end, south, y, "z", { tone: TONE.woodLit });
  const [a, b] = [plank.from, plank.to].map((far) => from(UPPER, plank.deg, far, y)).map(([px, py, pz]) => ({ x: px, y: py, z: pz }));
  lane(site, a!, b!, plank.hw, "wood", { tone: TONE.woodLit });
  const timber: Look = { color: scale(TONE.wood, 0.75), skin: Skin.wood };
  for (const [p, q] of [[[west, south], [east, south]], [[west, end], [landing, end]], [[west, end], [west, north]], [[landing, end], [landing, south]]] as const) beam(mesh, [p[0], y - 0.11, p[1]], [q[0], y - 0.11, q[1]], 0.26, 0.34, timber);
  for (let px = west + 0.4; px < east; px += 2.65) {
    beam(mesh, [px, y - 0.2, north + 0.2], [px, y - 0.2, south], 0.2, 0.26, timber);
    mesh.bar([px, y - 3, north + 0.15], [px, y - 0.4, south + 0.3], 0.09, { color: TONE.ironLit }, 6);
  }
  for (const [px, pz] of [[west, end], [landing, end]] as const) mesh.bar([px, HALL.low, pz], [px, y - 0.3, pz], 0.16, timber, 8);
  for (const [p, q] of OUT_RAILS) railing(mesh, [[p.x, p.y, p.z], [q.x, q.y, q.z]], 0.95);
  // The shelf at its back, over the heart: glasses as high as a hand, each with its sand run out.
  const shelf = frameAt(mesh, 41.6, y + 1.25, north - 0.02, Math.PI);
  shelf.box(0, 0, 0, 3.4, 0.07, 0.3, { color: TONE.woodDark, skin: Skin.wood }, { bevel: 0.01 });
  for (let i = 0; i < 7; i++) {
    const [px, k] = [40.2 + i * 0.47, 0.8 + next() * 0.45];
    const at: readonly [number, number, number] = [px, y + 1.32, north - 0.02];
    for (const up of [0, 0.4 * k]) mesh.lathe(at[0], at[1] + up, at[2], [[0.11, 0], [0.11, 0.03], [0, 0.03]], { color: TONE.brassLit, map: FINE_STROKES }, 8);
    mesh.lathe(at[0], at[1] + 0.03, at[2], [[0.085, 0], [0.09, 0.07 * k], [0.015, 0.18 * k], [0.09, 0.3 * k], [0.085, 0.37 * k]], { color: hex("#8fb6cf"), glow: 0.12, map: FINE_STROKES }, 8);
    mesh.lathe(at[0], at[1] + 0.035, at[2], [[0.095, 0], [0.095, 0.05 * k], [0, 0.1 * k]], { color: SAND, map: FINE_STROKES }, 8);
  }
  const back = upright([(HALL.x0 + HALL.x1) / 2, y, HALL.z1], Math.PI);
  for (const px of [44.6, 39.2]) bracket(site, back, (HALL.x0 + HALL.x1) / 2 - px, 2.7, 0.8, 8);
}

export function glasses(site: Site): void {
  const { mesh, next } = site;
  const cold = mixTone(TONE.stone, TONE.cool, 0.35);
  const tall = HALL.high - HALL.low;
  const [mx, mz] = [(HALL.x0 + HALL.x1) / 2, (HALL.z0 + HALL.z1) / 2];
  const big = { tone: cold, course: 1.05, long: [1.6, 3.4] as const, much: 0.8 };
  // The hall: only its south and east walls are ever close; the moon comes through the east one.
  const window = { hw: 1.35, high: 6, arch: 2.4, y: 7.5, kind: "window", through: 1 } as const;
  wall(site, upright([HALL.x1, HALL.low, mz], -Math.PI / 2), -14, 14, tall, [-8.6, 0, 8.6].map((px) => ({ ...window, x: px })), big);
  wall(site, upright([HALL.x0, HALL.low, mz], Math.PI / 2), -14, 14, tall, [], big);
  wall(site, upright([mx, HALL.low, HALL.z1], Math.PI), -20.9, 20.9, tall, [{ x: mx - 50.2, y: 11, hw: 1.7, high: 2.3, arch: 0.9, kind: "way", through: 0.7 }], big);
  wall(site, upright([mx, HALL.low, HALL.z0], 0), -20.9, 20.9, tall, [{ x: 30.8 - mx, y: 10.5, hw: 1.6, high: 2.2, arch: 0.9, kind: "way", through: 0.7 }], big);
  boards(site, HALL.x0, HALL.x1, HALL.z0, HALL.z1, HALL.high, "z", { down: true, tone: TONE.woodDark, wide: 1.1 });
  for (let px = 25; px < HALL.x1; px += 5.2) beam(mesh, [px, HALL.high, HALL.z0], [px, HALL.high, HALL.z1], 0.6, 0.8, { color: scale(TONE.wood, 0.6 + next() * 0.25), skin: Skin.wood });
  for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) {
    const [px, pz] = [HALL.x0 + ((HALL.x1 - HALL.x0) * i) / 9, HALL.z0 + ((HALL.z1 - HALL.z0) * k) / 6];
    face(mesh, [[px, HALL.low, pz], [px + 4.62, HALL.low, pz], [px + 4.62, HALL.low, pz + 4.65], [px, HALL.low, pz + 4.65]], [0, 1, 0], { color: scale(stoneTone(next, TONE.dark), 1.1), skin: Skin.stone, id: mesh.freshId() });
  }
  for (const s of [-8.6, 0, 8.6]) throwLight(site, [HALL.x1 - 6, -14, mz + s], "#9db6f6", 0.95, 12, 9, true);
  throwLight(site, [40.5, -15, -10], "#8fa9ee", 0.6, 12, 8, true);
  throwLight(site, [30.5, -9, -20], "#a9bdf2", 0.75, 11, 6, true);
  // Wheels as big as houses stand still or turn against its walls; `glassesMoves` has those that turn.
  for (const [px, py, pz, r, heading] of [[24.6, -19.6, HALL.z1 - 0.7, 4.6, Math.PI], [59, -20.4, HALL.z0 + 0.7, 3.6, 0], [40.8, -23.4, HALL.z0 + 0.8, 3, 0]] as const) {
    cog(mesh, upright([px, py, pz], heading), { teeth: Math.round(r * 7), r, tall: 0.5, rim: r * 0.72, thick: 0.4, spokes: 6, hub: r * 0.18, tone: scale(TONE.brassDark, 0.95) });
  }
  // The way in, over the hall, and the way out.
  lane(site, { x: 50.2, y: -14, z: -3 }, { x: 50.2, y: -14, z: -4.4 }, 1.8, "stone");
  gallery(site);
  bulb(site, UPPER, [55, 145, 235, 325], TOPS.upper, DOORS.upper);
  bulb(site, LOWER, [35, 125, 215, 305], TOPS.lower, DOORS.lower);
  // The neck between them: planks in a tube of hoops.
  const [c, d] = [NECK.from, NECK.to];
  lane(site, { ...c, x: c.x + 0.5 }, { ...d, x: d.x - 0.4 }, 1.7, "wood", { tone: TONE.woodLit });
  for (const px of [c.x - 0.7, d.x + 0.7]) hoop(mesh, planeOf([px, c.y + 1.2, -18.55], [0, 0, 1], [0, 1, 0]), 2.02, 2.14, -0.05, 0.05, { color: TONE.brassLit, map: FINE_STROKES }, 28, { bevel: 0.02 });
  lane(site, { x: 30.5, y: -14.5, z: -28.8 }, { x: 30.9, y: -14.5, z: -33.3 }, 1.7, "stone");
  flanks(site, { x: 30.55, y: -14.5, z: -29.6 }, { x: 30.85, y: -14.5, z: -32.5 }, 1.7, 3.1, { tone: cold });
  // What feeds the lower one: a spout of brass out of the roof, and chains that hold both.
  for (const g of [UPPER, LOWER]) for (const deg of [45, 135, 225, 315]) chain(mesh, from(g, deg, 6.5, HALL.high - 0.4), from(g, deg, 3.4, g === UPPER ? -5.4 : -6.2), 0.22, { color: TONE.ironLit });
  mesh.lathe(LOWER.x, -6.6, LOWER.z, [[0.5, 0], [0.75, 0.12], [0.75, 0.5]], { color: TONE.brassLit, map: FINE_STROKES }, 16);
  // Its door in the south glows: there the way goes on.
  throwLight(site, [30.6, -12.6, -27.6], "#ffb060", 1.0, 8, 6);
  // In the hall below lie sand that was spilt, and a spade.
  for (const [px, pz, r, h] of [[44, -8, 3, 1], [57, -28, 3.4, 1.2], [24, -28, 2.6, 0.9]] as const) heap(site, [px, HALL.low, pz], r, h, SAND);
  trail(mesh, S.glasses - 1, S.sandglass - 0.4, null);
  trail(mesh, S.neck + 0.3, S.rises - 1.6, null);
}

/** The case of a tall clock without its hands: 2.7 m of it stand out of the sand. */
function lostClock(mesh: PaintMesh): void {
  const { hw, hd, high } = LOST_CLOCK;
  const f = frameAt(mesh, 0, 0, 0, 0);
  const wood: Look = { color: scale(TONE.wood, 0.95), skin: Skin.wood };
  f.box(0, -1, 0, hw * 1.7, high - 0.2, hd * 1.7, wood, { bevel: 0.04 });
  f.box(0, high - 1.75, 0, hw * 2, 1.7, hd * 2, { ...wood, color: TONE.woodLit }, { bevel: 0.05 });
  f.box(0, high - 0.1, 0, hw * 2.16, 0.12, hd * 2.3, { ...wood, color: TONE.woodDark }, { bevel: 0.03 });
  for (const s of [-1, 1]) f.sheet([[s * hw, high, hd], [0, high, hd], [0, high + 0.5, hd], [s * hw * 0.7, high + 0.12, hd]], [0, 0, 1], { ...wood, color: TONE.woodDark });
  mesh.lathe(0, high + 0.4, 0, [[0.07, 0], [0.13, 0.12], [0.06, 0.26], [0, 0.36]], { color: TONE.brassLit, map: FINE_STROKES }, 8);
  const dial = planeOf([0, high - 0.86, hd + 0.02], [1, 0, 0], [0, 1, 0]);
  hoop(mesh, dial, 0.66, 0.78, 0, 0.07, { color: TONE.brass, map: FINE_STROKES }, 24, { bevel: 0.02 });
  disc(mesh, dial, 0, 0.67, 0.015, { color: TONE.cream, glow: 0.34 }, 24);
  numerals(mesh, dial, 0.54, 0.17, 0.02, { color: TONE.ink }, 1.2);
  f.sheet([[-0.42, 0.05, hd * 0.86], [0.42, 0.05, hd * 0.86], [0.42, 0.85, hd * 0.86], [-0.42, 0.85, hd * 0.86]], [0, 0, 1], { color: hex("#251c30") });
  mesh.bar([0, 0.9, hd * 0.9], [0.1, 0.3, hd * 0.9], 0.02, { color: TONE.brass }, 4);
  disc(mesh, planeOf([0.1, 0.28, hd * 0.92], [1, 0, 0], [0, 1, 0]), 0, 0.14, 0, { color: TONE.brassLit, map: FINE_STROKES }, 12);
}
/** The sand of a glass, `r` m wide around 0: ripples as on a beach, a little higher at the wall. */
function sandFloor({ mesh, next }: Site, r: number): void {
  const [rings, n] = [13, 40];
  const high = (far: number, turn: number): number => -0.012 + 0.028 * Math.sin(far * 4.1 + Math.sin(turn * 2) * 1.6 + turn) + 0.16 * Math.max(0, far / r - 0.88) * 6;
  const p = (i: number, k: number): Vec3 => {
    const [far, turn] = [(r * i) / rings, (k / n) * Math.PI * 2];
    return [Math.sin(turn) * far, high(far, turn), Math.cos(turn) * far];
  };
  const ids = Array.from({ length: 6 }, () => mesh.freshId());
  for (let i = 0; i < rings; i++) for (let k = 0; k < n; k++) {
    const look: Look = { color: scale(SAND, 0.82 + 0.16 * Math.sin((i * r * 4.1) / rings + Math.sin((k / n) * 12.566) * 1.6) + next() * 0.09), id: ids[(i * 2 + Math.floor(k / 5)) % 6]!, map: 0 };
    if (i === 0) mesh.tri(p(0, 0), p(1, k), p(1, k + 1), [0, 1, 0], [0, 1, 0], [0, 1, 0], look);
    else mesh.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), look);
  }
}

export function glassesMoves({ kit, thing }: Maker): Moving {
  const upper = thing((site) => {
    sandFloor(site, UPPER.r + 0.2);
    const { mesh } = site;
    // What else lies in it: a plank, a wheel, the lid of a case.
    const f = frameAt(mesh, 4.6, 0, 3.6, 0.7);
    f.box(0, -0.06, 0, 0.34, 0.1, 2.6, { color: TONE.woodLit, skin: Skin.wood }, { bevel: 0.02 });
    cog(mesh, planeOf([-5.8, 0.34, 2.4], [0.96, 0, 0.28], [0.12, 0.85, -0.42]), { teeth: 16, r: 0.85, tall: 0.15, rim: 0.6, thick: 0.12, spokes: 4, hub: 0.18, tone: TONE.rust });
    const lost = site.mesh.apart();
    lostClock(lost);
    // The clock is built around 0 and carried to its place.
    const m = new THREE.Matrix4().makeRotationY(LOST_CLOCK.turn).multiply(new THREE.Matrix4().makeRotationZ(-0.07)).setPosition(LOST_CLOCK.x, 0, LOST_CLOCK.z);
    const v = new THREE.Vector3();
    for (let i = 0; i < lost.data.length; i += 14) {
      v.set(lost.data[i]!, lost.data[i + 1]!, lost.data[i + 2]!).applyMatrix4(m).toArray(lost.data, i);
      v.set(lost.data[i + 3]!, lost.data[i + 4]!, lost.data[i + 5]!).transformDirection(m).toArray(lost.data, i + 3);
    }
    mesh.take(lost);
  });
  const lower = thing((site) => {
    sandFloor(site, LOWER.r + 0.2);
    const f = frameAt(site.mesh, -4.8, 0, 3.4, -0.5);
    f.box(0, -0.05, 0, 0.36, 0.1, 2.8, { color: TONE.woodLit, skin: Skin.wood }, { bevel: 0.02 });
  });
  const hill = thing(({ mesh }) => mesh.lathe(0, -0.03, 0, [[3.1, 0], [2.3, 0.07], [1.4, 0.2], [0.6, 0.33], [0, 0.38]], { color: scale(SAND, 1.12), map: 0 }, 22));
  /** All the sand below its floor, 1 m high. */
  const body = thing(({ mesh, next }) => {
    const n = 36;
    for (let k = 0; k < n; k++) {
      const p = (i: number, y: number): Vec3 => [Math.sin((i / n) * Math.PI * 2) * 9.16, y, Math.cos((i / n) * Math.PI * 2) * 9.16];
      mesh.twoSided(p(k, 0), p(k + 1, 0), p(k + 1, 1), p(k, 1), { color: scale(SAND, 0.62 + next() * 0.14), id: 1 + (k % 5) * 40, map: 0 });
    }
  }, 2);
  const stream = thing(({ mesh }) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * 0.3, Math.cos(a) * 0.3];
      mesh.bar([x * 0.7, 0, z * 0.7], [x, -1, z], 0.13, { color: scale(SAND, 0.95 + (i % 3) * 0.16), glow: 0.14, map: LONG_STROKES }, 5);
    }
  });
  const hands = kit.thing(clockHand(0.14), 2);
  const wheel = thing(({ mesh }) => cog(mesh, planeOf([0, 0, 0], [1, 0, 0], [0, 1, 0]), { teeth: 36, r: 0.95, tall: 0.09, rim: 0.7, thick: 0.07, spokes: 7, hub: 0.17, tone: TONE.brass }), 4);
  const turning = [
    { at: [45.6, -12.6, HALL.z0 + 0.6], r: 6.4, heading: 0, beat: 6 }, { at: [55.6, -8.9, HALL.z0 + 0.75], r: 3.9, heading: 0, beat: -9.85 },
    { at: [33, -11, HALL.z1 - 0.6], r: 5.4, heading: Math.PI, beat: 7 }, { at: [38.3, -20, HALL.z1 - 0.8], r: 5, heading: Math.PI, beat: -7.56 },
  ] as const;
  const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const { quick } = kit;
  panes(kit.view);
  return {
    things: [upper, lower, hill, body, stream, hands, wheel], from: S.numerals, to: S.weights + 9,
    show({ w, clock, mover }, tower) {
      const [a, b] = [mover("sand-a"), mover("sand-b")];
      upper.at(a.x, a.y, a.z);
      lower.at(b.x, b.y, b.z);
      for (const one of [a, b]) body.put(m.makeScale(1, Math.max(0.05, one.y + 19.2), 1).setPosition(one.x, -19.25, one.z));
      const tick = Math.floor(tower.t) + Math.min(1, (tower.t % 1) / 0.2);
      for (const { at, r, heading, beat } of turning) wheel.put(m.makeRotationY(heading).multiply(n.makeRotationZ(-tick * beat * DEG)).multiply(n.makeScale(r, r, r)).setPosition(at[0], at[1], at[2]));
      // The hands of the lost clock go as fast as somebody lends it time.
      const { lost, mad } = tower.works;
      for (const [turn, long, out] of [[lost, 0.5, 0.05], [lost / 12 + 200, 0.34, 0.035]] as const) {
        m.makeRotationY(LOST_CLOCK.turn).multiply(n.makeRotationZ(-0.07)).setPosition(a.x + LOST_CLOCK.x, a.y, a.z + LOST_CLOCK.z);
        m.multiply(n.makeTranslation(0, LOST_CLOCK.high - 0.86, LOST_CLOCK.hd + 0.03 + out)).multiply(n.makeRotationZ(-turn * DEG)).multiply(n.makeScale(long, long, 1));
        hands.put(m);
      }
      if (mad > 5) for (let i = 0; i < 6; i++) {
        const t = clock * 5 + i;
        quick.box([a.x + LOST_CLOCK.x + Math.sin(t * 1.7) * 0.9, a.y + LOST_CLOCK.high - 0.86 + Math.cos(t * 1.3) * 0.8, a.z + LOST_CLOCK.z + LOST_CLOCK.hd + 0.15], [0.05, 0.05, 0.05], hex("#ffd75e"), 1.8);
      }
      // As long as he stands between them the sand hisses past, over the neck and on both sides of it.
      if (w.beats.sinks!.begun !== null && w.beats.rises!.done === null) for (let i = 0; i < 42; i++) {
        const [k, turn] = [(clock * (0.7 + (i % 5) * 0.12) + i * 0.618) % 1, ((i % 7) - 3) * 0.36 + Math.sin(i * 5.1) * 0.05];
        quick.box([NECK.from.x - 0.5 - k * (NECK.from.x - NECK.to.x - 1), NECK.from.y + 1.2 + Math.cos(turn) * 2.16, -18.55 + Math.sin(turn) * 2.16], [0.34, 0.035, 0.05], SAND, 0.35);
      }
      const falls = w.zones.some(({ kind }) => kind === "sandfall");
      const poured = (b.y - LOWER.from) / (LOWER.to - LOWER.from);
      if (falls || poured > 0.02) hill.put(m.makeScale(1, falls ? 1 : 0.8, 1).setPosition(b.x, b.y, b.z));
      if (!falls) return;
      const long = -6.4 - b.y;
      stream.put(m.makeRotationY(clock * 2).multiply(n.makeScale(1 + 0.08 * Math.sin(clock * 13), long, 1 + 0.08 * Math.cos(clock * 11))).setPosition(b.x, -6.4, b.z));
      for (let i = 0; i < 14; i++) {
        const k = (clock * 1.9 + i * 0.618) % 1;
        const turn = i * 2.4;
        quick.box([b.x + Math.sin(turn) * (0.3 + k * 1.1), b.y + 0.35 + Math.sin(k * Math.PI) * 0.3, b.z + Math.cos(turn) * (0.3 + k * 1.1)], [0.06, 0.05, 0.06], SAND, 0.25, [turn, turn, 0]);
      }
      quick.hoop([b.x, b.y + 0.12, b.z], STREAM.r, 0.07, hex("#e9dcb4"), 0.55, 22);
    },
  };
}
