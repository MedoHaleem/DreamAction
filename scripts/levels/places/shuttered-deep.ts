import { FLUES, FOUNDRY_X, GAPS, RIM, Y } from "../../../src/levels/places/shuttered-plan";
import { AISLE } from "../../../src/levels/places/shuttered-base";
import { hex, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { roomDoor } from "./shuttered-doors";
import { face, fine, type Frame, frameAt, knob, ROOM, scale, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { patch } from "./shuttered-landmarks";
import { waxCandles } from "./shuttered-rooms";
import { disc, planeOf } from "./stairwell-kit";

/** From the ash rim down to the lift: a fire, wax, iron, linen, moss, and twenty doors. Each has its own light. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
/** Stands of iron as high as he is, each with one thick candle. The flames are not here: they come and go. */
function aisle({ mesh }: Site): void {
  for (const x of AISLE.xs) {
    mesh.lathe(x, Y.chapel, AISLE.z, [[0.26, 0], [0.24, 0.05], [0.05, 0.14], [0.035, 0.7], [0.06, 0.74], [0.035, 0.78], [0.035, 1.2], [0.17, 1.27], [0.18, 1.31]], fine(TONE.ironLit), 10);
    mesh.lathe(x, Y.chapel + 1.31, AISLE.z, [[0.1, 0], [0.085, 0.12], [0.08, 0.46], [0.05, 0.5]], fine(TONE.bone, { glow: 0.3 }), 10);
  }
}

type Draw = (site: Site, f: Frame) => void;

/** The rim: under its broken places it burns, and that is the only light. */
function rim(site: Site): void {
  const { mesh, next } = site;
  for (const { from, to } of GAPS) {
    const mid = (from + to) / 2;
    const low = Y.flue - 5.6;
    face(mesh, [[from, low, RIM.z0], [to, low, RIM.z0], [to, low, RIM.z1], [from, low, RIM.z1]], [0, 1, 0], { color: hex("#ff6a1c"), glow: 1.7 });
    for (let i = 0; i < 12; i++) mesh.turnedBox(from + next() * (to - from), low, RIM.z0 + next() * (RIM.z1 - RIM.z0), 0.7, 0.24, 0.6, next() * 3, { color: hex("#2a1614"), skin: Skin.stone });
    for (const [z, out] of [[RIM.z1 - 0.03, -1]] as const) for (let k = 0; k < 4; k++) face(mesh, [[from, low + k * 1.3, z], [to, low + k * 1.3, z], [to, low + (k + 1) * 1.3, z], [from, low + (k + 1) * 1.3, z]], [0, 0, out], { color: hex("#c23a14"), glow: 1.0 - k * 0.22, skin: Skin.brick });
    throwLight(site, [mid, Y.flue + 0.6, 54.8], "#ff7a30", 2.2, 11, 6);
    throwLight(site, [mid, Y.flue + 3.4, 54.8], "#ff6a28", 1.3, 10, 4);
    const top = planeOf([mid, Y.flue + ROOM - 0.27, 54.8], [1, 0, 0], [0, 0, 1]);
    for (let k = 0; k < 3; k++) disc(mesh, { ...top, n: [0, -1, 0] }, k * 0.7, (k + 1) * 0.7, 0.01, { color: scale(hex("#ff6a28"), 0.6 - k * 0.15), glow: 0.5 - k * 0.13 }, 16);
  }
}

/** Lancets of red glass, one of them as high as the room: the wax on the floor takes their colour. */
function chapel(site: Site): void {
  const { mesh, next } = site;
  const y = Y.chapel;
  const lancet = (f: Frame, x: number, w: number, high: number, tones: readonly Rgb[]): void => {
    f.box(x, 0.65, 0.05, w + 0.3, high + 0.1, 0.12, { color: hex("#8a7a5c"), skin: Skin.stone });
    const rows = 7;
    for (let r = 0; r < rows; r++) for (const s of [-1, 1]) {
      const [y0, y1] = [0.8 + (r * high) / rows, 0.8 + ((r + 0.93) * high) / rows];
      const half = (up: number): number => (w / 2) * Math.min(1, (0.8 + high - up) / (high * 0.32)) ** 0.6;
      const [a, b] = [half(y0), half(y1)];
      f.sheet(s < 0 ? [[x - a, y0, 0.12], [x - 0.03, y0, 0.12], [x - 0.03, y1, 0.12], [x - b, y1, 0.12]] : [[x + 0.03, y0, 0.12], [x + a, y0, 0.12], [x + b, y1, 0.12], [x + 0.03, y1, 0.12]], [0, 0, 1], { color: vary(next, tones[(r * 2 + (s > 0 ? 1 : 0)) % tones.length]!, 0.15), glow: 1.35, id: 41 + ((r + (s > 0 ? 1 : 0)) % 2) });
    }
  };
  const red = ["#ff2f2a", "#c41434", "#ff7a3a", "#8a0f3c"].map(hex);
  const west = frameAt(mesh, -17.98, y, 81, E);
  for (const [x, w, high] of [[0, 1.7, 3.5], [-2.6, 1.2, 2.9], [2.6, 1.2, 2.9], [-4.8, 0.9, 2.3], [4.8, 0.9, 2.3]] as const) lancet(west, x, w, high, red);
  throwLight(site, west.at(0, 2.4, 2.2), "#ff4a3c", 2.3, 16, 6);
  patch(site, -17.9, y, 81, E, 4.6, 0.6, 9, 6, hex("#d83a34"));
  const north = frameAt(mesh, 0, y, 93.98, S);
  for (const x of [-22, -30, 6]) {
    lancet(north, x, 1.1, 2.9, red);
    throwLight(site, north.at(x, 2.3, 1.8), "#ff5a44", 1.4, 11, 5);
  }
  const east = frameAt(mesh, 39.98, y, 83.5, W);
  for (const x of [-1.5, 1.5]) lancet(east, x, 1.2, 3.1, red);
  throwLight(site, east.at(0, 2.4, 2), "#ff5a44", 1.7, 13, 5);
  for (const [x, z] of [[2, 80], [20, 84], [30, 76], [-8, 88]] as const) throwLight(site, [x, y + 2.8, z], "#ffb45c", 1.15, 13, 5);
}

/** Wax that has run down and grown up again for a hundred years, with candles on every step of it. */
export const wax: Draw = (site, f) => {
  const { mesh, next } = site;
  const [x, y, z] = f.at(0, 0, 0);
  const pale = hex("#e8cf98");
  mesh.lathe(x, y, z, [[1.65, 0], [1.6, 0.18], [1.2, 0.34], [1.15, 0.8], [0.8, 0.98], [0.76, 1.5], [0.45, 1.66], [0.4, 2.2], [0, 2.3]], { color: pale, glow: 0.16 }, 15);
  for (let i = 0; i < 24; i++) {
    const a = next() * 7;
    const [r, top] = [[1.17, 0.8], [0.78, 1.5], [0.42, 2.2]][i % 3] as [number, number];
    mesh.bar([x + sin(a) * r, y + top, z + cos(a) * r], [x + sin(a) * (r + 0.06), y + top - 0.3 - next() * 0.4, z + cos(a) * (r + 0.06)], 0.05 + next() * 0.04, { color: scale(pale, 1.1), glow: 0.16 }, 5);
  }
  waxCandles(site, x, y + 2.25, z, 4, 0.22);
  for (let i = 0; i < 4; i++) waxCandles(site, x + sin(i * 1.57) * 0.98, y + 0.92, z + cos(i * 1.57) * 0.98, 3, 0.16);
};

/** A foundry has to have something that is poured: a ladle under the ceiling, and channels of it over the floor. */
function foundry(site: Site): void {
  const { mesh, next } = site;
  const y = Y.foundry;
  const hot = hex("#ff8a20");
  const strip = (x0: number, z0: number, x1: number, z1: number): void => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1));
    const [dx, dz] = [x1 - x0, z1 - z0];
    const long = Math.hypot(dx, dz);
    const [nx, nz] = [(-dz / long) * 0.24, (dx / long) * 0.24];
    for (let i = 0; i < n; i++) {
      const p = (k: number, s: number, by: number): Vec3 => [x0 + dx * k + nx * s, y + by, z0 + dz * k + nz * s];
      face(mesh, [p(i / n, -1.7, 0.006), p((i + 1) / n, -1.7, 0.006), p((i + 1) / n, 1.7, 0.006), p(i / n, 1.7, 0.006)], [0, 1, 0], { color: hex("#1e1618"), id: 48 });
      face(mesh, [p(i / n, -1, 0.012), p((i + 1) / n, -1, 0.012), p((i + 1) / n, 1, 0.012), p(i / n, 1, 0.012)], [0, 1, 0], { color: vary(next, hot, 0.2), glow: 1.6, id: 49 + (i % 2) });
    }
  };
  strip(39.4, 17.5, 39.4, 55);
  for (const z of [28.6, 38.8, 48.6]) {
    strip(39.4, z, 27.5, z);
    throwLight(site, [34, y + 0.9, z], "#ff8a34", 1.5, 11, 5);
  }
  for (const { mouth } of FLUES) throwLight(site, [FOUNDRY_X - 2.2, y + 1.5, mouth.z], "#ff7a2c", 1.5, 10, 5);
  // The ladle, on chains, brimful.
  const [cx, cz] = [25, 35.6];
  const iron = fine(hex("#3a3036"), { id: mesh.freshId() });
  mesh.lathe(cx, y + 2.35, cz, [[0, 0], [0.9, 0.05], [1.35, 0.6], [1.5, 1.35], [1.62, 1.4], [1.62, 1.55], [1.4, 1.55]], iron, 22);
  mesh.lathe(cx, y + 3.78, cz, [[1.42, 0], [0, 0.02]], { color: hex("#ffc050"), glow: 2.2 }, 22);
  for (let i = 0; i < 9; i++) mesh.bar([cx + sin(i * 0.7) * 1.55, y + 3.8, cz + cos(i * 0.7) * 1.55], [cx + sin(i * 0.7) * 1.4, y + 2.9 - (i % 3) * 0.3, cz + cos(i * 0.7) * 1.4], 0.07, { color: hot, glow: 1.7 }, 5);
  for (const s of [-1, 1]) mesh.bar([cx + s * 1.6, y + 3.8, cz], [cx + s * 1.1, y + ROOM, cz], 0.07, fine(TONE.ironLit), 5);
  disc(mesh, planeOf([cx, y + 0.01, cz], [1, 0, 0], [0, 0, -1]), 0, 1.1, 0, { color: hot, glow: 1.3 }, 20);
  throwLight(site, [cx, y + 2.0, cz], "#ff9a40", 2.2, 14, 6);
  throwLight(site, [20, y + 2.4, 22], "#ff8a44", 1.0, 10, 5);
  throwLight(site, [22, y + 2.4, 50], "#ff8a44", 1.0, 11, 5);
}
/** Bars of something that was poured, still warm inside. */
export const ingots: Draw = (_, f) => {
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) f.box(-1.3 + r * 0.32 + i * 0.64, r * 0.27, 0, 0.56, 0.26, 1.3, fine(hex(r % 2 ? "#4a3a3c" : "#5a4644")), { bevel: 0.05 });
  for (const s of [-1, 1]) f.box(s * 0.5, 0.1, 0.66, 0.4, 0.06, 0.02, fine(hex("#ff7a2c"), { glow: 1.4 }));
};

/** So white that it hurts: a tower of folded sheets, and strips of cold light. */
function linen(site: Site): void {
  const { mesh } = site;
  const y = Y.linen;
  for (const [x, z] of [[8.5, 2.5], [14.6, -5.4], [21.4, 0.5]] as const) {
    mesh.box(x, y + ROOM - 0.42, z, 2.6, 0.1, 0.6, fine(hex("#f0f8ff"), { glow: 1.6 }), "");
    throwLight(site, [x, y + 3, z], "#e4f2ff", 1.8, 12, 5);
  }
}
export const tower: Draw = (site, f) => {
  const { next } = site;
  for (let i = 0; i < 24; i++) {
    const w = 1.95 - i * 0.022;
    f.box((next() - 0.5) * 0.14 + i * 0.008, i * 0.152, (next() - 0.5) * 0.14, w, 0.145, w, { color: vary(next, i % 7 === 4 ? hex("#c89a9a") : hex("#f4f4ee"), 0.05) }, { bevel: 0.05, tilt: (next() - 0.5) * 0.02 });
  }
  // From between two of them a hand has slipped out.
  f.box(0.3, 1.66, 1.02, 0.13, 0.05, 0.3, { color: hex("#8fa0a0") });
  for (let i = 0; i < 4; i++) f.bar([0.25 + i * 0.035, 1.67, 1.16], [0.24 + i * 0.042, 1.52, 1.26], 0.014, { color: hex("#8fa0a0") }, 4);
};

/** A tree that has never seen the sun, with a bottle on every branch, and a light in some of the bottles. */
export const tree: Draw = (site, f) => {
  const { mesh, next } = site;
  const bark = { color: hex("#4a4238"), skin: Skin.wood } as const;
  const grow = (from: Vec3, a: number, up: number, long: number, r: number, left: number): void => {
    const to: Vec3 = [from[0] + sin(a) * long * (1 - up), Math.min(from[1] + long * up, f.at(0, ROOM - 0.35, 0)[1]), from[2] + cos(a) * long * (1 - up)];
    mesh.bar(from, to, r, { ...bark, color: vary(next, bark.color, 0.15) }, 6);
    if (left === 0) {
      const lit = next() < 0.6;
      mesh.wire([to, [to[0], to[1] - 0.3, to[2]]], 0.008, fine(TONE.linenDark), 3);
      mesh.lathe(to[0], to[1] - 0.62, to[2], [[0, 0], [0.08, 0.02], [0.08, 0.2], [0.03, 0.27], [0.03, 0.33]], fine(lit ? hex("#b8ff9a") : hex("#3a6a58"), { glow: lit ? 1.6 : 0.2 }), 7);
      return;
    }
    const n = left > 2 ? 4 : 2;
    for (let i = 0; i < n; i++) grow(to, a + (i - (n - 1) / 2) * (left > 2 ? 1.6 : 0.95) + (next() - 0.5) * 0.4, 0.2 + next() * 0.3, long * (0.62 + next() * 0.16), r * 0.6, left - 1);
  };
  grow(f.at(0, 0, 0), 0.4, 0.93, 2.3, 0.34, 3);
  for (let i = 0; i < 6; i++) f.bar([0, 0.35, 0], [sin(i) * 0.95, 0.02, cos(i) * 0.95], 0.13, bark, 5);
  throwLight(site, f.at(0, 2.8, 0), "#a8ff9a", 2.0, 13, 5);
};
function well(site: Site): void {
  const { mesh, next } = site;
  const y = Y.well;
  // The well is dry, and something shines at the bottom of it all the same.
  mesh.lathe(-20, y + 0.5, -1.5, [[1.0, 0], [0, 0.01]], { color: hex("#6affc0"), glow: 1.8 }, 18);
  throwLight(site, [-20, y + 1.6, -1.5], "#5affb8", 1.9, 12, 5);
  for (let i = 0; i < 70; i++) {
    const [wx, wz] = i % 2 ? [-27.9, -11 + next() * 30] : [-27 + next() * 14, -11.9];
    // Not across the south door.
    if (i % 2 === 0 && wx > -20.6 && wx < -15.4) continue;
    const f = frameAt(mesh, wx, y, wz, i % 2 ? E : N);
    const long = 0.7 + next() * 2.2;
    f.sheet([[-0.13, 3.9, 0.03], [0.13, 3.9, 0.03], [0.05, 3.9 - long, 0.05], [-0.07, 3.9 - long, 0.05]], [0, 0, 1], { color: vary(next, hex("#3f7a4a"), 0.3) });
  }
  for (const [x, z] of [[-24, -7], [-16, 14], [-25, 16]] as const) throwLight(site, [x, y + 2.8, z], "#7fd8a0", 1.1, 11, 5);
}

/** The landing of the lift, with twenty doors on two walls, small ones over large ones, and light under each of them. */
function twentyDoors(site: Site): void {
  const { mesh } = site;
  const y = Y.well;
  const under = (f: Frame): void => f.box(0, 0.02, 0.12, 0.8, 0.05, 0.05, fine(hex("#ffd060"), { glow: 2 }));
  const reds = ["#d8b04a", "#e0c070", "#b88a30"].map(hex);
  let i = 0;
  for (const [x, z, turn] of [...[-10.6, -8.6, -6.6, -4.6, -2.6, -0.6].map((x) => [x, 6.55, N] as const), ...[9.4, 11.4, 13.4, 15.4].map((z) => [5.97, z, W] as const)]) for (const up of [0, 2.45]) {
    if (up && turn === W) continue;
    roomDoor(site, x, y + up, z, turn, { handle: up === 0, leaf: reds[i++ % 3]! });
    under(frameAt(mesh, x, y + up, z, turn));
  }
  for (const [x, z] of [[-8, 9], [-1, 9], [3.6, 14]] as const) throwLight(site, [x, y + 1.5, z], "#ffca5c", 1.8, 11, 5);
  for (const x of [-9, 3]) knob(mesh, [x, y + 0.1, 19.6], 0.08, fine(TONE.brass));
}

export function deep(site: Site): void {
  rim(site);
  chapel(site);
  aisle(site);
  foundry(site);
  linen(site);
  well(site);
  twentyDoors(site);
}
