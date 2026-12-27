import { ATTIC, DOLLS } from "../../../src/levels/places/shuttered-attic";
import { Y } from "../../../src/levels/places/shuttered-plan";
import { hex, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { face, fine, frameAt, GOLD, ROOM, scale, type Site, Skin, throwLight, TONE } from "./shuttered-kit";
import { HOLES } from "./shuttered-shell";
import { disc, hoop, planeOf, stroke } from "./stairwell-kit";

/** What changes the whole picture of a room: windows with a night behind them, a slanting roof, a large eye, a painted sky. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
const COLD = "#a9c8ea";

/** Moonlight on a floor: what comes through a window, drawn out into the room and leaning a little. */
function patch({ mesh }: Site, x: number, y: number, z: number, turn: number, wide: number, from: number, long: number, bars: number, color: Rgb = hex("#8fb0d2")): void {
  const f = frameAt(mesh, x, y, z, turn);
  for (let i = 0; i < bars; i++) {
    const [d0, d1] = [from + (long * i) / bars, from + (long * (i + 0.62)) / bars];
    const q = (s: number, d: number): Vec3 => [s * (wide / 2) * (1 + d * 0.06) + d * 0.22, 0.02, d];
    f.sheet([q(-1, d0), q(1, d0), q(1, d1), q(-1, d1)], [0, 1, 0], { color: scale(color, 1 - i / bars / 2), glow: 0.42 * (1 - (i / bars) * 0.6), id: 61 });
  }
}

/** The shutters of the cloister: as high as the room, nailed shut, and the moon behind every slat. */
function shutters(site: Site): void {
  const { mesh } = site;
  for (const z of [6.2, 11.4, 16.6]) {
    const f = frameAt(mesh, -41.98, Y.top, z, E);
    const wood = fine(hex("#1d2a3c"), { id: mesh.freshId() });
    f.sheet([[-1.35, 0.35, 0.02], [1.35, 0.35, 0.02], [1.35, 3.9, 0.02], [-1.35, 3.9, 0.02]], [0, 0, 1], { color: hex("#cfe4ff"), glow: 1.25 });
    for (const s of [-1, 0, 1]) f.box(s * 1.35, 0.25, 0.07, 0.17, 3.8, 0.14, wood);
    for (const y of [0.25, 2.1, 3.9]) f.box(0, y, 0.07, 2.9, 0.16, 0.15, wood);
    for (let i = 0; i < 22; i++) f.box((i % 7 === 3 ? 0.07 : 0), 0.44 + i * 0.158, 0.07, 2.66, 0.1, 0.03, wood, { tilt: i % 7 === 3 ? 0.045 : 0 });
    // Boards across it, from the inside.
    for (const [y, tilt] of [[1.2, 0.13], [2.9, -0.1]] as const) f.box(0, y, 0.18, 3.0, 0.2, 0.05, fine(TONE.woodLit), { tilt });
    patch(site, -41.9, Y.top, z, E, 2.5, 0.5, 8.5, 13);
    throwLight(site, [-40.4, Y.top + 2.0, z], COLD, 1.5, 12, 5);
    throwLight(site, [-36.2, Y.top + 1.0, z], COLD, 0.8, 9, 4);
    site.halos.push({ at: [-41.7, Y.top + 2.2, z], size: 1.5, color: hex("#7fa4d0") });
  }
}

/** Slanting boards along a wall under the roof, with the rafters on them. */
function slant({ mesh }: Site, a: readonly [number, number], b: readonly [number, number], n: readonly [number, number]): void {
  const y = ATTIC;
  const [low, deep] = [2.35, 3.3];
  const p = (k: number, out: number, up: number): Vec3 => [a[0] + (b[0] - a[0]) * k + n[0] * out, y + up, a[1] + (b[1] - a[1]) * k + n[1] * out];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const [d0, d1] = [(deep * r) / rows, (deep * (r + 1)) / rows];
    const up = (d: number): number => low + ((ROOM - low) * d) / deep;
    face(mesh, [p(0, d0, up(d0)), p(1, d0, up(d0)), p(1, d1, up(d1)), p(0, d1, up(d1))], [n[0], -1.4, n[1]], { color: scale(hex("#6a5744"), r % 2 ? 0.92 : 1.12), skin: Skin.wood, id: 45 + (r % 2) });
  }
  const m = Math.max(1, Math.round(long / 1.9));
  for (let i = 0; i <= m; i++) {
    const [s, e] = [p(i / m, 0.06, low - 0.08), p(i / m, deep, ROOM - 0.1)];
    mesh.bar(s, e, 0.1, { color: hex("#3d3029"), skin: Skin.wood, id: 44 }, 4);
  }
}

function roof(site: Site): void {
  const { mesh, next } = site;
  slant(site, [-43.9, 3.02], [-25.3, 3.02], [0, 1]);
  slant(site, [-24.7, 3.02], [-18.1, 3.02], [0, 1]);
  slant(site, [-33.7, 25.98], [-18.1, 25.98], [0, -1]);
  slant(site, [31.98, -7.9], [31.98, 8.6], [-1, 0]);
  slant(site, [16.1, 17.98], [31.9, 17.98], [0, -1]);
  // Where the roof has gone: broken edges, and the moon straight down on what lies under it.
  for (const { x0, x1, z0, z1 } of HOLES) {
    const y = ATTIC + ROOM;
    for (let i = 0; i < 26; i++) {
      const side = i % 4;
      const k = next();
      const [x, z] = side < 2 ? [x0 + (x1 - x0) * k, side ? z1 : z0] : [side === 2 ? x0 : x1, z0 + (z1 - z0) * k];
      mesh.turnedBox(x, y - 0.1 - next() * 0.1, z, 0.22 + next() * 0.3, 0.05, 0.7 + next() * 0.7, (side < 2 ? 0 : PI / 2) + (next() - 0.5) * 0.4, { color: scale(hex("#54463a"), 0.7 + next() * 0.7), skin: Skin.wood });
    }
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const [hw, hd] = [(x1 - x0) / 2 - 0.3, (z1 - z0) / 2 - 0.3];
    // The puddle under it shows the sky.
    const n = 18;
    const edge = Array.from({ length: n }, () => 0.72 + next() * 0.3);
    const p = (i: number, k: number): Vec3 => [mx + sin((i / n) * PI * 2) * hw * edge[i % n]! * k, ATTIC + 0.012, mz + cos((i / n) * PI * 2) * hd * edge[i % n]! * k];
    for (let i = 0; i < n; i++) {
      face(mesh, [p(i, 0.6), p(i + 1, 0.6), p(i + 1, 1), p(i, 1)], [0, 1, 0], { color: hex("#5f7fa6"), glow: 0.25, id: 62 });
      face(mesh, [p(i, 0), p(i, 0.6), p(i + 1, 0.6), p(i, 0)], [0, 1, 0], { color: hex("#a8c6e6"), glow: 0.5, id: 63 });
    }
    throwLight(site, [mx, ATTIC + 3.6, mz], COLD, 1.7, 9, 5);
    throwLight(site, [mx, ATTIC + 1.0, mz], COLD, 1.3, 8, 4);
  }
  // The round window in the gable, straight ahead of whoever crosses the beams, and the moon in it.
  const at = frameAt(mesh, 31.98, ATTIC, 11, W);
  const pane = planeOf(at.at(0, 2.2, 0.03), at.way(1, 0, 0), at.way(0, 1, 0));
  disc(mesh, pane, 0, 1.85, 0, { color: hex("#2f5a94"), glow: 0.9 }, 34);
  for (let i = 0; i < 4; i++) disc(mesh, pane, 0.62 + i * 0.27, 0.72 + i * 0.27, 0.006, { color: scale(hex("#7fa8d8"), 1 - i * 0.14), glow: 0.9 }, 26, i * 0.9, i * 0.9 + 3.6, 0.25, 0.2);
  disc(mesh, pane, 0, 0.5, 0.012, { color: hex("#fff2c8"), glow: 1.9 }, 20, 0, PI * 2, 0.25, 0.2);
  hoop(mesh, pane, 1.8, 2.1, 0, 0.16, fine(hex("#3d3029")), 34, { bevel: 0.03 });
  for (const a of [0, PI / 4, PI / 2, (3 * PI) / 4]) stroke(mesh, pane, sin(a) * -1.85, cos(a) * -1.85, sin(a) * 1.85, cos(a) * 1.85, 0.09, 0.07, { color: hex("#1f1a1c") });
  throwLight(site, at.at(0, 2.2, 1.6), COLD, 1.9, 14, 6);
  patch(site, 31.9, ATTIC, 11, W, 3.0, 0.6, 9, 5);
}

/** The nanny's attic: stars on the ceiling, paper animals along the walls, all walking one way, and a tent of cloth over the small house. */
function playroom(site: Site): void {
  const { mesh, next } = site;
  const y = ATTIC;
  for (let i = 0; i < 90; i++) {
    const [x, z, r] = [-6 + next() * 37, -25 + next() * 16, 0.08 + next() ** 3 * 0.24];
    const flat = planeOf([x, y + ROOM - 0.27, z], [1, 0, 0], [0, 0, 1]);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2 + x;
      stroke(mesh, { ...flat, n: [0, -1, 0] }, 0, 0, sin(a) * r, cos(a) * r, r * 0.55, 0, { color: GOLD, glow: 0.95, id: 71 }, 0.01);
    }
  }
  // Each animal: a body, a neck, four legs. None of them has a head.
  const walk = (f: ReturnType<typeof frameAt>, from: number, to: number): void => {
    const plane = planeOf(f.at(0, 0, 0.02), f.way(1, 0, 0), f.way(0, 1, 0));
    const ink: Look = { color: hex("#2a1a2c"), id: 72 };
    for (let x = from, i = 0; x < to; x += 1.55, i++) {
      const [w, h] = [0.42 + (i % 3) * 0.1, 0.24 + (i % 2) * 0.09];
      stroke(mesh, plane, x - w / 2, 2.5, x + w / 2, 2.52, h, 0, ink);
      for (const s of [-0.9, -0.55, 0.5, 0.85]) stroke(mesh, plane, x + (s * w) / 2, 2.45, x + (s * w) / 2 + 0.05 * (i % 2 ? 1 : -1), 2.02, 0.07, 0.002, ink, 0.04);
      stroke(mesh, plane, x + w / 2 - 0.05, 2.55, x + w / 2 + 0.12, 2.55 + (i % 3 === 1 ? 0.62 : 0.3), 0.12, 0.004, ink, 0.07);
      stroke(mesh, plane, x - w / 2, 2.6, x - w / 2 - 0.2, 2.45, 0.03, 0.004, ink);
    }
  };
  walk(frameAt(mesh, 0, y, -25.98, N), -6, 31);
  walk(frameAt(mesh, 0, y, -8.02, S), -19, 6.5);
  walk(frameAt(mesh, 31.98, y, 0, W), -25, -9);
  // The tent: eight strips of cloth from one hook, and lamplight inside.
  const { x, z } = DOLLS;
  const top: Vec3 = [x, y + ROOM - 0.1, z + 0.3];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    // Open towards the chairs.
    if (cos((a + b) / 2) < -0.35) continue;
    const p = (t: number, r: number, up: number): Vec3 => [x + sin(t) * r, y + up, z + 0.3 + cos(t) * r * 0.8];
    const color = i % 2 ? hex("#d9c9a6") : hex("#b5484e");
    const rows = [[0.05, ROOM - 0.15], [1.1, 3.35], [2.0, 2.5], [2.15, 1.2], [2.3, 0.02]] as const;
    for (let r = 0; r < rows.length - 1; r++) for (const side of [1, -1]) {
      const [[r0, y0], [r1, y1]] = [rows[r]!, rows[r + 1]!];
      const out = side * 0.012;
      face(mesh, [p(a, r1 + out, y1), p(b, r1 + out, y1), p(b, r0 + out, y0), p(a, r0 + out, y0)], [sin((a + b) / 2) * side, 0.3 * side, cos((a + b) / 2) * side], { color: scale(color, side > 0 ? 0.85 : 1.1), glow: side > 0 ? 0.42 : 0.5, id: 73 + (i % 2) });
    }
  }
  mesh.bar(top, [x, y + ROOM, z + 0.3], 0.04, fine(TONE.brass), 6);
  throwLight(site, [x, y + 2.6, z - 1.6], "#ffc98a", 1.7, 11, 5);
}

/** The sign of the optician: an eye as wide as a carriage, of brass and glass, lit from behind. It hangs where one comes in. */
function eye(site: Site): void {
  const { mesh } = site;
  const f = frameAt(mesh, -30, Y.paper, 75.9, S);
  const plane = planeOf(f.at(0, 2.35, 0.1), f.way(1, 0, 0), f.way(0, 1, 0));
  const lid = (t: number, h: number): readonly [number, number] => [-2.7 + 5.4 * t, h * sin(t * PI) ** 0.8];
  const n = 22;
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n];
    const q = ([x, y]: readonly [number, number], out: number): Vec3 => f.at(x, 2.35 + y, 0.1 + out);
    face(mesh, [q(lid(t0, -1.25), 0), q(lid(t1, -1.25), 0), q(lid(t1, 1.45), 0), q(lid(t0, 1.45), 0)], plane.n, { color: hex("#f2ead0"), glow: 0.75, id: 81 });
    for (const h of [1.45, -1.25]) mesh.bar(q(lid(t0, h), 0.06), q(lid(t1, h), 0.06), 0.09, fine(TONE.brass), 6);
    // Lashes of iron.
    if (i % 2 === 0) mesh.bar(q(lid(t0, 1.45), 0.05), q([lid(t0, 1.45)[0] * 1.13, lid(t0, 1.45)[1] * 1.2 + 0.3], 0.18), 0.03, fine(TONE.iron), 4);
  }
  disc(mesh, plane, 0, 1.12, 0.02, { color: hex("#1f8f8a"), glow: 0.9 }, 30);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2;
    stroke(mesh, plane, sin(a) * 0.5, cos(a) * 0.5, sin(a) * 1.08, cos(a) * 1.08, 0.05, 0.03, { color: i % 2 ? hex("#8fe0c8") : hex("#125c62"), glow: 0.7 }, 0.12);
  }
  disc(mesh, plane, 0, 0.5, 0.045, { color: hex("#0a0b12") }, 22);
  disc(mesh, plane, 0, 0.15, 0.06, { color: hex("#ffffff"), glow: 1.4 }, 12, 0, PI * 2, -0.3, 0.42);
  hoop(mesh, plane, 1.1, 1.2, 0, 0.09, fine(TONE.brass), 30);
  for (const [x, z] of [[-30, 73.6], [-33, 73.9], [-27, 73.9]] as const) throwLight(site, [x, Y.paper + 2.3, z], "#a8f0dc", 1.3, 12, 5);
  // Letters to read from afar, smaller from row to row, and none of them is one: on the wall across.
  const chart = frameAt(mesh, -43.95, Y.paper, 60.5, E);
  chart.box(0, 0.75, 0.04, 1.9, 2.75, 0.06, fine(TONE.wood));
  chart.sheet([[-0.85, 0.85, 0.08], [0.85, 0.85, 0.08], [0.85, 3.4, 0.08], [-0.85, 3.4, 0.08]], [0, 0, 1], { color: hex("#efe9d4"), glow: 0.8 });
  const sheet = planeOf(chart.at(0, 0, 0.09), chart.way(1, 0, 0), chart.way(0, 1, 0));
  [[2.75, 0.5, 1], [2.25, 0.36, 2], [1.85, 0.27, 3], [1.52, 0.2, 5], [1.26, 0.14, 7], [1.04, 0.1, 9]].forEach(([y, size, count], row) => {
    for (let i = 0; i < count!; i++) {
      const x = (i - (count! - 1) / 2) * size! * 1.25;
      const ink: Look = { color: TONE.soot };
      stroke(mesh, sheet, x - size! / 3, y! - size! / 2, x - size! / 3, y! + size! / 2, size! * 0.18, 0, ink);
      for (const k of [[0.5, 0, -0.5], [0.5, -0.5], [0, -0.5], [0.5, 0]][(i + row) % 4]!) stroke(mesh, sheet, x - size! / 3, y! + k * size! * 0.9, x + size! / 3, y! + k * size! * 0.9, size! * 0.18, 0, ink);
    }
  });
  throwLight(site, chart.at(0, 2.2, 1.4), "#d8f4e4", 0.9, 8, 4);
}

/** Frosted windows of the drying hall: a cold white day stands behind them, at any hour. */
function frosted(site: Site): void {
  const { mesh } = site;
  const window = (f: ReturnType<typeof frameAt>, x: number, w: number): void => {
    f.sheet([[x - w / 2, 1.15, 0.02], [x + w / 2, 1.15, 0.02], [x + w / 2, 3.9, 0.02], [x - w / 2, 3.9, 0.02]], [0, 0, 1], { color: hex("#d6ecf2"), glow: 1.15, id: 83 });
    const iron = fine(hex("#2f4350"));
    for (let i = 0; i <= 4; i++) f.box(x - w / 2 + (w * i) / 4, 1.1, 0.05, i % 4 ? 0.05 : 0.14, 2.86, 0.08, iron);
    for (let i = 0; i <= 5; i++) f.box(x, 1.08 + i * 0.555, 0.05, w, i % 5 ? 0.05 : 0.14, 0.08, iron);
    throwLight(site, f.at(x, 2.3, 1.6), "#cfeaf4", 1.35, 12, 5);
  };
  const south = frameAt(mesh, 0, Y.paper, -4.98, N);
  for (const x of [28, 32.4, 36.8, 41.2]) {
    window(south, x, 3.2);
    patch(site, x, Y.paper, -4.9, N, 2.9, 0.4, 4.4, 5, hex("#c3dfe8"));
  }
  const east = frameAt(mesh, 43.98, Y.paper, 0, W);
  for (const z of [4.2, 14.0]) window(east, z, 2.6);
}

/** The sign over the desk: one word, and one letter of it has gone out. */
function sign(site: Site): void {
  const { mesh } = site;
  const f = frameAt(mesh, 35.97, Y.paper, -21.4, W);
  f.box(0, 2.35, 0.06, 4.6, 1.25, 0.1, fine(hex("#1d1420")), { bevel: 0.03 });
  const plane = planeOf(f.at(0, 2.97, 0.13), f.way(1, 0, 0), f.way(0, 1, 0));
  const strokes: Record<string, readonly (readonly [number, number, number, number])[]> = {
    R: [[0, 0, 0, 1], [0, 1, 0.55, 0.95], [0.55, 0.95, 0.55, 0.55], [0.55, 0.55, 0, 0.5], [0.15, 0.5, 0.6, 0]], O: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0], [0.6, 0, 0, 0]],
    M: [[0, 0, 0, 1], [0, 1, 0.32, 0.45], [0.32, 0.45, 0.64, 1], [0.64, 1, 0.64, 0]], S: [[0.6, 1, 0, 1], [0, 1, 0, 0.52], [0, 0.52, 0.6, 0.48], [0.6, 0.48, 0.6, 0], [0.6, 0, 0, 0]],
  };
  [..."ROOMS"].forEach((letter, i) => {
    const x0 = -1.85 + i * 0.8;
    for (const [ax, ay, bx, by] of strokes[letter]!) stroke(mesh, plane, x0 + ax * 0.85, ay * 0.85 - 0.42, x0 + bx * 0.85, by * 0.85 - 0.42, 0.1, 0, i === 2 ? { color: hex("#5a2a24") } : { color: hex("#ff8a4c"), glow: 1.9 });
  });
  throwLight(site, f.at(0, 2.7, 1.5), "#ff9a5c", 1.5, 11, 4);
}

/** Cold and coloured light where the gas lamps alone would make all rooms the same. */
function tints(site: Site): void {
  for (const [x, y, z, color, power, radius] of [
    [-36, Y.paper + 2.4, 54, "#9fe0d0", 0.7, 11], [-22, Y.paper + 2.4, 62, "#9fe0d0", 0.7, 11], [-24, Y.paper + 2.4, 71, "#9fe0d0", 0.6, 10],
    [-8, Y.paper + 2.6, 58, "#dff0a0", 0.75, 11], [6, Y.paper + 2.6, 58, "#dff0a0", 0.75, 11], [18, Y.paper + 2.6, 60, "#dff0a0", 0.7, 10],
    [27, Y.paper + 2.6, 60, "#ffb090", 0.7, 10], [39, Y.paper + 2.6, 69, "#ffb090", 0.7, 10], [29, Y.paper + 2.6, 72, "#ffb090", 0.7, 10],
    [30, Y.paper + 2.6, 43, "#e8f0ff", 0.8, 11], [38, Y.paper + 2.6, 47, "#e8f0ff", 0.7, 9],
    [22, Y.paper + 3.0, 3, "#cfeaf4", 0.9, 11], [32, Y.paper + 3.2, 8, "#cfeaf4", 0.9, 12], [21, Y.paper + 3.0, 14, "#cfeaf4", 0.8, 10],
    [8, ATTIC + 2.8, -20, "#ffc0b0", 0.8, 11], [22, ATTIC + 2.8, -15, "#ffc0b0", 0.8, 11], [27, ATTIC + 2.8, -22, "#ffc0b0", 0.7, 10],
    [5, Y.top + 2.8, -16, "#fff0d0", 0.9, 11], [16, Y.top + 2.8, -3, "#fff0d0", 0.8, 11], [23, Y.top + 2.6, 10, "#ffb07a", 0.9, 12],
    [22, Y.paper + 2.8, -24, "#ffd08a", 0.8, 11], [32, Y.paper + 2.8, -17, "#ffd08a", 0.7, 10], [50, Y.paper + 2.8, 26, "#ffd08a", 0.7, 10],
    [10, Y.ward + 2.8, 12, "#d8f0e0", 0.8, 12], [-8, Y.ward + 2.8, 10, "#d8f0e0", 0.8, 12], [-20, Y.ward + 2.8, 12, "#d8f0e0", 0.7, 10],
  ] as const) throwLight(site, [x, y, z], color, power, radius, 5);
}

export function landmarks(site: Site): void {
  shutters(site);
  roof(site);
  playroom(site);
  eye(site);
  frosted(site);
  sign(site);
  tints(site);
}
export { patch };
