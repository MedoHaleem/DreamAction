import { ENGINE, ENGINE_Y, HALL, HUNG, RIBS, SLAG, SLATS, STONES } from "../../../src/levels/places/shuttered-lung";
import { Y } from "../../../src/levels/places/shuttered-plan";
import { hex, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { roundFloor } from "./shuttered-bath-rooms";
import { chair, portal } from "./shuttered-doors";
import { EMBER, face, fine, type Frame, frameAt, knob, ROOM, scale, sconce, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { patch } from "./shuttered-landmarks";
import { chain, disc, hoop, planeOf } from "./stairwell-kit";

/** Night 3, first round: a throat, a bedroom under a painted sky, beds over nothing, the engine that breathes, silence, and cinders. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
const y = Y.foundry;
const above = (x: number, up: number, z: number): ReturnType<typeof planeOf> => ({ ...planeOf([x, up, z], [1, 0, 0], [0, 0, 1]), n: [0, -1, 0] });

/** Where a room is higher than the others: its walls from there on up, and its ceiling. */
export function upper({ mesh, next }: Site, [x0, x1, z0, z1]: readonly [number, number, number, number], low: number, high: number, wall: Rgb, top: Rgb): void {
  const look = (k: number): Look => ({ color: vary(next, scale(wall, k), 0.08), skin: Skin.stone, id: 17 });
  const rows = Math.max(1, Math.round((high - low) / 1.6));
  for (let r = 0; r < rows; r++) {
    const [a, b] = [low + ((high - low) * r) / rows, low + ((high - low) * (r + 1)) / rows];
    const k = 1 - (0.5 * r) / rows;
    for (let i = 0, n = Math.round((x1 - x0) / 3); i < n; i++) {
      const [p, q] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
      face(mesh, [[p, a, z0], [q, a, z0], [q, b, z0], [p, b, z0]], [0, 0, 1], look(k));
      face(mesh, [[p, a, z1], [q, a, z1], [q, b, z1], [p, b, z1]], [0, 0, -1], look(k));
    }
    for (let i = 0, n = Math.round((z1 - z0) / 3); i < n; i++) {
      const [p, q] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
      face(mesh, [[x0, a, p], [x0, a, q], [x0, b, q], [x0, b, p]], [1, 0, 0], look(k));
      face(mesh, [[x1, a, p], [x1, a, q], [x1, b, q], [x1, b, p]], [-1, 0, 0], look(k));
    }
  }
  face(mesh, [[x0, high, z0], [x1, high, z0], [x1, high, z1], [x0, high, z1]], [0, -1, 0], { color: top, skin: Skin.plaster, id: 23 });
}

/** Ribs out of both walls that meet over his head, as of something that has swallowed him. */
function throat(site: Site): void {
  const { mesh, next } = site;
  const bone = hex("#ead8b8");
  portal(site, 36, y, 15.75, N);
  for (const { x, z, hw, hd } of RIBS) mesh.box(x, y, z, hw * 2, 2.5, hd * 2, { color: vary(next, hex("#9a4448"), 0.08), skin: Skin.plaster }, "");
  for (const z of new Set(RIBS.map((rib) => rib.z))) for (const s of [-1, 1]) {
    let from: Vec3 = [36 + s * 1.12, y, z];
    for (let i = 1; i <= 9; i++) {
      const k = i / 9;
      const to: Vec3 = [36 + s * (1.12 + sin(k * PI) * 1.0 - k * 1.05), y + 4.45 * sin((k * PI) / 2), z + 0.1];
      mesh.bar(from, to, 0.2 - k * 0.06, { color: vary(next, bone, 0.06), id: 33 }, 7);
      from = to;
    }
    knob(mesh, [36 + s * 1.12, y + 0.1, z], 0.28, { color: bone });
  }
  // Behind it all something hangs from the ceiling, and swings when it breathes.
  mesh.lathe(36, y + 2.9, -7.6, [[0, 0], [0.34, 0.12], [0.42, 0.45], [0.2, 0.9], [0.26, 1.7]], { color: hex("#e0605c"), glow: 0.3 }, 12);
  throwLight(site, [36, y + 2.4, 13], "#ff9a7a", 1.3, 10, 5);
  throwLight(site, [36, y + 2, 5], "#ff7a70", 1.2, 10, 5);
  throwLight(site, [36, y + 2, -3], "#ff7a70", 1.3, 10, 5);
  throwLight(site, [36, y + 2.4, -8], "#ffc0a0", 1.6, 10, 5);
}

/** A nursery of a giant: a sky painted on the walls, three windows with a moon behind each of them, and a clean stripe on the floor wherever something slides. */
function drifting(site: Site): void {
  const { mesh, next } = site;
  const [x0, x1, z0, z1] = [29, 51, -29, -9];
  const cloud = (f: Frame, x: number, up: number, r: number): void => {
    for (const [dx, dy, k] of [[0, 0, 1], [0.8, -0.1, 0.75], [-0.85, -0.12, 0.7], [0.35, 0.35, 0.7], [-0.4, 0.3, 0.62]] as const) disc(mesh, planeOf(f.at(x + dx * r, up + dy * r, 0.03), f.way(1, 0, 0), f.way(0, 1, 0)), 0, k * r * 0.62, 0, { color: hex("#f6f8f6"), glow: 0.75, id: 41 }, 12);
  };
  const west = frameAt(mesh, x0 + 0.02, y, 0, E);
  for (const z of [-13, -19, -25]) {
    west.sheet([[-z - 1.1, 0.7, 0.03], [-z + 1.1, 0.7, 0.03], [-z + 1.1, 4.1, 0.03], [-z - 1.1, 4.1, 0.03]], [0, 0, 1], { color: hex("#0e1c4c"), glow: 0.5 });
    disc(mesh, planeOf(west.at(-z + 0.2, 3.0, 0.05), west.way(1, 0, 0), west.way(0, 1, 0)), 0, 0.62, 0, { color: hex("#fff4c8"), glow: 2 }, 20);
    for (const a of [-1.1, 0, 1.1]) west.box(-z + a, 0.65, 0.07, 0.12, 3.5, 0.12, fine(hex("#f4f0e4")));
    for (const h of [0.65, 2.3, 4.05]) west.box(-z, h, 0.07, 2.4, 0.12, 0.13, fine(hex("#f4f0e4")));
    patch(site, x0 + 0.1, y, z, E, 2.4, 0.4, 9, 6, hex("#e8e6b8"));
    throwLight(site, [x0 + 1.8, y + 2.4, z], "#e8ecff", 1.7, 13, 5);
  }
  for (const [turn, x, z, from, to] of [[N, 0, z0 + 0.02, x0, x1], [S, 0, z1 - 0.02, x0, x1], [W, x1 - 0.02, 0, z0, z1]] as const) {
    const f = frameAt(mesh, x, y, z, turn);
    for (let a = from + 2, i = 0; a < to - 1; a += 3.4, i++) {
      const at = turn === N ? a : turn === S ? -a : a;
      if (turn === S && a > 31 && a < 41) continue;
      if (turn === W && a > -23.5 && a < -16.5) continue;
      cloud(f, at, 1.9 + (i % 3) * 0.75, 0.7 + next() * 0.35);
    }
  }
  // Over it all a moon on a string, as wide as a cart, and stars round it: a toy for somebody very large.
  const [mx, mz] = [40.6, -19.4];
  for (const n of [1, -1]) for (let i = 0; i < 16; i++) {
    const at = (k: number, r: number): Vec3 => [mx + sin(k) * r, y + 3.1 + cos(k) * r, mz + n * 0.05];
    const [a, b] = [0.4 + (i / 16) * 4.5, 0.4 + ((i + 1) / 16) * 4.5];
    const inner = (k: number): number => 1.3 - 0.85 * sin(((k - 0.4) / 4.5) * PI);
    face(mesh, [at(a, inner(a)), at(b, inner(b)), at(b, 1.3), at(a, 1.3)], [0, 0, n], { color: hex("#ffe27a"), glow: 1.5, id: 42 });
  }
  for (let i = 0; i < 10; i++) {
    const [a, r] = [i * 0.628, i % 2 ? 3.4 : 2.4];
    const [sx, up, sz] = [mx + sin(a) * r, y + 2.7 + (i % 3) * 0.5, mz + cos(a) * r];
    mesh.wire([[sx, up, sz], [sx, y + ROOM, sz]], 0.008, fine(TONE.linen), 3);
    for (const n of [1, -1]) for (const half of [0, PI / 2]) disc(mesh, planeOf([sx, up, sz], [cos(half) * n, 0, sin(half) * n], [0, 1, 0]), 0, 0.24, 0.01, { color: i % 2 ? hex("#fff6d0") : hex("#ff9ab0"), glow: 1.1 }, 5);
  }
  throwLight(site, [mx, y + 2.6, mz], "#ffe8a0", 2, 13, 5);
  // Where its furniture slides the boards are worn white.
  for (const [sx, sz, far, w] of [[43.4, -12.6, 4.6, 0.9], [34.4, -18, 4, 1.2], [40.4, -24, 5.4, 0.9], [44.4, -26.8, 4.6, 1.2]] as const) face(mesh, [[sx - far, y + 0.012, sz - w / 2], [sx + far, y + 0.012, sz - w / 2], [sx + far, y + 0.012, sz + w / 2], [sx - far, y + 0.012, sz + w / 2]], [0, 1, 0], { color: hex("#f2e8c8"), id: 62 });
  throwLight(site, [40, y + 3, -19], "#dff0ff", 1.5, 14, 5);
  throwLight(site, [47, y + 3, -13], "#fff0c8", 1.2, 11, 5);
  throwLight(site, [47, y + 3, -25], "#fff0c8", 1.2, 11, 5);
  portal(site, 51.25, y, -20, E);
}

/** A bed that hangs on four chains, seen from below as well. */
function hungBed(site: Site, x: number, up: number, z: number, hw: number, hd: number, top: number, taken: boolean): void {
  const { mesh, next } = site;
  const iron = fine(hex("#8a94a8"), { id: mesh.freshId() });
  mesh.box(x, up - 0.42, z, hw * 2, 0.12, hd * 2, iron);
  mesh.box(x, up - 0.3, z, hw * 2 - 0.1, 0.3, hd * 2 - 0.1, { color: vary(next, hex("#eef0ee"), 0.04) });
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      chain(mesh, [x + s * hw, up - 0.36, z + t * hd], [x + s * hw * 0.8, top, z + t * hd * 0.8], 0.13, iron);
      knob(mesh, [x + s * hw, up - 0.34, z + t * hd], 0.13, fine(TONE.brass));
    }
  }
  // The sheet hangs over the edge on two sides.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const [a, b] = [-hw + (i * hw * 2) / 6, -hw + ((i + 1) * hw * 2) / 6];
    const low = up - 0.7 - next() * 0.7;
    for (const n of [1, -1]) face(mesh, [[x + a, up - 0.02, z + s * (hd + 0.02)], [x + b, up - 0.02, z + s * (hd + 0.02)], [x + b, low, z + s * (hd + 0.06)], [x + a, low, z + s * (hd + 0.06)]], [0, 0, n], { color: scale(TONE.linen, i % 2 ? 1.15 : 0.95), id: 64 });
  }
  if (!taken) return;
  mesh.box(x, up, z - hd + 0.45, 0.9, 0.2, 0.5, { color: hex("#f4f4f0") });
  mesh.lathe(x, up + 0.02, z + 0.2, [[0.5, 0], [0.45, 0.25], [0.2, 0.42], [0, 0.45]], { color: hex("#c8ccd0") }, 9);
  mesh.bar([x + hw, up + 0.05, z], [x + hw + 0.12, up - 0.95, z + 0.05], 0.055, { color: hex("#8fa0a0") }, 6);
}

/** Black, and white beds in it: those that carry him are lit from above, the others hang lower and lower. */
function hung(site: Site): void {
  const { mesh, next } = site;
  const { x0, x1, z0, z1 } = HALL;
  const top = y + ROOM + 2;
  const ink: Look = { color: hex("#0a0e18"), skin: Skin.stone, id: 17 };
  for (const [a, b, n] of [[[x0, z0], [x1, z0], [0, 0, 1]], [[x0, z1], [x1, z1], [0, 0, -1]], [[x0, z0], [x0, z1], [1, 0, 0]], [[x1, z0], [x1, z1], [-1, 0, 0]]] as const) {
    const door = n[2] === -1 ? [70, 86] : n[0] === 1 ? [-23, -17] : null;
    const wide = (from: number, to: number, low: number, high: number): void => {
      const p = (k: number, up: number): Vec3 => (n[2] ? [k, up, a[1]] : [a[0], up, k]);
      face(mesh, [p(from, low), p(to, low), p(to, high), p(from, high)], n as unknown as Vec3, ink);
    };
    const [from, to] = n[2] ? [a[0], b[0]] : [a[1], b[1]];
    if (!door) wide(from, to, y - 9, top);
    else {
      wide(from, door[0]!, y - 9, top);
      wide(door[1]!, to, y - 9, top);
      wide(door[0]!, door[1]!, y - 9, y);
      wide(door[0]!, door[1]!, y + ROOM, top);
    }
  }
  face(mesh, [[x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1]], [0, -1, 0], ink);
  face(mesh, [[x0, y - 9, z0], [x1, y - 9, z0], [x1, y - 9, z1], [x0, y - 9, z1]], [0, 1, 0], { color: hex("#04060c") });
  for (const { x, z, hw, hd } of HUNG) {
    hungBed(site, x, y, z, hw, hd, top, false);
    mesh.lathe(x, top - 1.0, z, [[0.75, 0], [0.7, 0.1], [0.2, 0.5], [0.1, 1]], fine(TONE.ironLit), 14);
    disc(mesh, above(x, top - 1.01, z), 0, 0.68, 0, { color: hex("#f0f6ff"), glow: 2.2 }, 16);
    throwLight(site, [x, y + 2, z], "#dbe8ff", 2.1, 7.5, 5);
  }
  for (const [x, up, z, taken] of [[65, -2.4, -25.6, true], [71.4, -3.6, -15.2, true], [82.6, -1.2, -24.4, true], [84.2, 1.2, -14.6, true], [65.4, -1.6, -11.2, true], [80.6, -4.4, -17.4, false], [87.4, -3, -20, true], [70.6, 1.6, -26.4, true], [77.6, -5.6, -25.6, true], [86.6, -0.6, -9, false], [68, -5.8, -19.6, false], [63.6, 1.0, -8.2, false]] as const) {
    hungBed(site, x, y + up, z, 0.75, 1.4, top, taken);
    throwLight(site, [x, y + up + 1.2, z], "#8fa8e0", 0.7, 5, 4);
  }
  for (const [x, z, turn] of [[55, -17.05, S], [58.6, -22.95, N]] as const) sconce(site, x, y + 2.05, z, turn, { power: 0.9 });
  // Painted on both edges: a line, and the prints of bare feet that end at it.
  for (const [ax, az, w, d] of [[60.8, -20, 0.16, 5.6], [78, -5.4, 15.6, 0.16]] as const) mesh.box(ax, y, az, w, 0.015, d, fine(hex("#ffd36a"), { glow: 0.9 }));
  for (let i = 0; i < 7; i++) mesh.turnedBox(54.6 + i * 0.85, y + 0.004, -20 + (i % 2 ? 0.16 : -0.16), 0.24, 0.006, 0.11, 0.05, { color: hex("#1a1c22") });
  throwLight(site, [78, y + 2.8, -1.5], "#ffcf90", 1.5, 11, 5);
  for (const x of [71, 85]) sconce(site, x, y + 2.05, 2.45, S, { power: 1.1 });
  for (let i = 0; i < 26; i++) knob(mesh, [x0 + 1 + next() * (x1 - x0 - 2), y - 8.6 + next() * 2, z0 + 1 + next() * (z1 - z0 - 2)], 0.05, { color: hex("#9fb8ff"), glow: 1.5 }, 5);
}

/** A round hall of riveted plates. All of it is there for the mouth on its east side. */
function engine(site: Site): void {
  const { mesh, next } = site;
  const { x, z, r } = ENGINE;
  const low = ENGINE_Y;
  const high = low + 9.5;
  roundFloor(site, x, low, z, r, hex("#7a6a50"), hex("#5e5242"), 8);
  const n = 44;
  const p = (a: number, up: number, k: number = r): Vec3 => [x + sin(a) * k, up, z + cos(a) * k];
  for (let i = 0; i < n; i++) {
    const [a, b] = [((i - 0.5) / n) * PI * 2, ((i + 0.5) / n) * PI * 2];
    const mid = (i / n) * PI * 2;
    const door = Math.min(Math.abs(mid), Math.abs(mid - PI), Math.abs(mid - PI * 2)) < 0.2;
    const inward: Vec3 = [-sin(mid), 0, -cos(mid)];
    for (let k = 0; k < 5; k++) {
      const [u, v] = [low + k * 1.9, low + (k + 1) * 1.9];
      if (door && v < low + 6) continue;
      face(mesh, [p(a, u), p(b, u), p(b, v), p(a, v)], inward, { color: vary(next, scale(k === 0 ? hex("#3c4a4c") : hex("#4e6a6c"), 1 - k * 0.12), 0.08), skin: Skin.plain, id: 41 + ((i + k) % 2) });
    }
    if (!door || i % 2) for (const up of [1.9, 5.7]) mesh.bar(p(a, low + up + (door ? 4 : 0), r - 0.05), p(b, low + up + (door ? 4 : 0), r - 0.05), 0.09, fine(TONE.brass), 5);
    if (i % 4 === 2) mesh.bar(p(a, low, r - 0.1), p(a, high, r - 0.1), 0.17, fine(TONE.iron), 6);
  }
  for (let k = 0; k < 5; k++) disc(mesh, above(x, high, z), (r * k) / 5, (r * (k + 1)) / 5, 0, { color: scale(hex("#24363a"), 1.2 - k * 0.14), skin: Skin.plain, id: 23 }, 36);
  for (let i = 0; i < 8; i++) mesh.bar(p(i * 0.785, high - 0.2, 1), p(i * 0.785, high - 0.2, r), 0.14, fine(TONE.iron), 5);
  // The mouth: brass lips, iron slats, and a red throat behind them.
  const f = frameAt(mesh, 89.4, low, z, W);
  const brass = fine(hex("#b8883c"), { id: mesh.freshId() });
  f.box(0, 0, -1.5, 13, 7, 3, { color: hex("#3a2a20"), skin: Skin.wood });
  f.sheet([[-2.3, 0.3, 0.02], [2.3, 0.3, 0.02], [2.3, 3.1, 0.02], [-2.3, 3.1, 0.02]], [0, 0, 1], { color: hex("#d8321c"), glow: 1.7 });
  for (let i = 0; i < 12; i++) f.box(-2.2 + i * 0.4, 0.2, 0.14, 0.13, 3.0, 0.2, fine(TONE.iron));
  for (const h of [0, 3.1]) f.box(0, h, 0.12, 5.4, 0.36, 0.5, brass, { bevel: 0.06 });
  for (const s of [-1, 1]) {
    f.box(s * 2.55, 0, 0.12, 0.42, 3.46, 0.5, brass, { bevel: 0.06 });
    f.bar([s * 5.9, 0, 0.3], [s * 5.9, 7.2, 0.3], 0.34, fine(TONE.ironLit), 10);
    f.bar([s * 2.9, 1.5, 0.3], [s * 5.9, 1.9, 0.3], 0.22, brass, 8);
    for (let k = 0; k < 5; k++) hoop(mesh, planeOf(f.at(s * 5.9, 0.6 + k * 1.5, 0.3), [1, 0, 0], [0, 0, -1]), 0.32, 0.46, 0, 0.16, brass, 12);
  }
  // A dial above the mouth, the size of a cart wheel.
  const dial = planeOf(f.at(0, 5.3, 0.06), f.way(1, 0, 0), f.way(0, 1, 0));
  disc(mesh, dial, 0, 1.15, 0.02, { color: hex("#ffe9b8"), glow: 1.4 }, 26);
  hoop(mesh, dial, 1.1, 1.34, 0, 0.16, brass, 26, { bevel: 0.03 });
  for (let i = 0; i < 9; i++) {
    const a = -2 + i * 0.5;
    f.box(sin(a) * 0.9, 5.3 + cos(a) * 0.9 - 0.1, 0.1, 0.05, 0.2, 0.02, { color: i > 6 ? EMBER : TONE.soot });
  }
  for (const stone of STONES) if (stone.shape === "post") {
    mesh.lathe(stone.x, low, stone.z, [[0.98, 0], [0.92, 0.2], [0.8, 0.28], [0.8, 0.85], [0.95, 0.95], [0.95, 1.15], [0, 1.17]], { color: vary(next, hex("#8a8f92"), 0.08), skin: Skin.stone }, 12);
    mesh.standsAt(stone.x, stone.z, 1.1, 1.1, 0.5, 0.5);
  }
  // Grooves in the floor that all lead to it.
  for (let i = -4; i <= 4; i++) mesh.bar([SLATS.x, low + 0.012, z + i * 0.5], [x - 9, low + 0.012, z + i * 2.1], 0.03, { color: hex("#2a2420") }, 4);
  throwLight(site, [87.4, low + 1.6, z], "#ff5a34", 2.4, 12, 5);
  throwLight(site, [87, low + 5.3, z], "#ffe0a0", 1.8, 14, 6);
  for (const a of [0.7, 2.4, 3.9, 5.5]) {
    throwLight(site, p(a, low + 2.6, r - 2), "#ffc27a", 1.5, 11, 5);
    knob(mesh, p(a, low + 3, r - 0.3), 0.26, { color: hex("#ffd9a0"), glow: 2 }, 9);
  }
  for (const [zz, up] of [[8, 2.2], [41, 2.2]] as const) throwLight(site, [80, y + up, zz], "#ffc890", 1.1, 9, 5);
  portal(site, 80, y, 44.75, N);
}

/** Nothing. One lamp, one chair, and no colour anywhere. */
function hush(site: Site): void {
  const { mesh } = site;
  const [x, z] = [77.6, 57];
  mesh.wire([[x, y + ROOM, z], [x, y + 2.75, z]], 0.012, fine(TONE.soot), 4);
  mesh.lathe(x, y + 2.5, z, [[0, 0], [0.1, 0.06], [0.12, 0.17], [0.05, 0.3]], { color: hex("#ffffff"), glow: 2.6 }, 10);
  chair(site, frameAt(mesh, x, y, z, E));
  mesh.standsAt(x, z, 0.4, 0.4, 0.6, 0.6);
  site.halos.push({ at: [x, y + 2.6, z], size: 1.1, color: hex("#e8ecf0") });
  throwLight(site, [x, y + 2.3, z], "#f4f6f8", 2.2, 12, 5);
  throwLight(site, [80, y + 2.6, 48], "#e4e8ec", 1.1, 9, 5);
  throwLight(site, [80, y + 2.6, 67], "#e4e8ec", 1.3, 10, 5);
  throwLight(site, [70, y + 2.6, 66], "#e4e8ec", 1.1, 9, 5);
  // One black door, painted on the wall.
  const f = frameAt(mesh, 80, y, 70.97, S);
  f.sheet([[-0.8, 0, 0.02], [0.8, 0, 0.02], [0.8, 2.7, 0.02], [-0.8, 2.7, 0.02]], [0, 0, 1], { color: hex("#0a0a0c") });
}

/** A yard under a round pane as wide as a house: all its light comes from there, and all its ash. */
function cinders(site: Site): void {
  const { mesh, next } = site;
  const high = y + 8;
  upper(site, [46, 66, 48, 75], y + ROOM, high, hex("#24232a"), hex("#121116"));
  const [x, z] = [56, 61.5];
  for (let k = 0; k < 5; k++) disc(mesh, above(x, high - 0.03 - k * 0.004, z), k * 1.05, (k + 1) * 1.05, 0, { color: hex("#eef2f4"), glow: 2 - k * 0.12, id: 41 + (k % 2) }, 30);
  hoop(mesh, above(x, high - 0.04, z), 5.2, 5.7, 0, 0.3, fine(TONE.iron), 30);
  for (let i = 0; i < 6; i++) mesh.bar([x + sin(i * 0.524) * 5.4, high - 0.12, z + cos(i * 0.524) * 5.4], [x - sin(i * 0.524) * 5.4, high - 0.12, z - cos(i * 0.524) * 5.4], 0.07, fine(TONE.iron), 5);
  // The light on the floor, paler towards its middle.
  for (let k = 0; k < 4; k++) disc(mesh, planeOf([x, y + 0.008 + k * 0.003, z], [1, 0, 0], [0, 0, -1]), 0, 6.8 - k * 1.5, 0, { color: scale(hex("#eceff0"), 0.9 + k * 0.05), glow: 0.4 + k * 0.12, id: 63 + (k % 2) }, 30);
  throwLight(site, [x, y + 3, z], "#f0f4f8", 2.6, 15, 6);
  for (const [a, b] of [[49, 52], [63, 52], [49, 72], [63, 72]] as const) throwLight(site, [a, y + 3, b], "#c8d0dc", 1.0, 10, 5);
  for (const heap of SLAG) if (heap.shape === "post") {
    const tall = heap.high - heap.low;
    mesh.lathe(heap.x, y, heap.z, [[heap.r * 1.15, 0], [heap.r * 0.95, tall * 0.3], [heap.r * 0.6, tall * 0.7], [heap.r * 0.2, tall], [0, tall]], { color: hex("#2e2c32"), skin: Skin.stone }, 11);
    for (let i = 0; i < 26; i++) {
      const [a, k] = [next() * 7, next()];
      const at = heap.r * (1.1 - k * 0.8);
      mesh.turnedBox(heap.x + sin(a) * at, y + k * tall * 0.86, heap.z + cos(a) * at, 0.4, 0.24, 0.34, a, next() < 0.2 ? { color: hex("#ff5a24"), glow: 1.1 } : { color: vary(next, hex("#3c3a42"), 0.25), skin: Skin.stone });
    }
    mesh.standsAt(heap.x, heap.z, heap.r * 1.3, heap.r * 1.3, 0.5, 0.5);
  }
  portal(site, 42.25, y, 52, E);
  throwLight(site, [44, y + 2.4, 52], "#ffb070", 1.1, 7, 5);
}


export function lungSide(site: Site): void {
  throat(site);
  drifting(site);
  hung(site);
  engine(site);
  hush(site);
  cinders(site);
}
