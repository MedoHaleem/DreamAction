import { hex, norm, type PaintMesh, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { add, cm, cord, HEART, hull, rod, spots, yarn, yarned } from "./crone-kit";
import { piece } from "./opera-chamber";
import { cover, curve, egg, type Field, grid, limb, melt, carve, skin } from "./sculpt";
import { SIDES, TURN } from "./terror-kit";

/** The Needle-Crone between her seat and her neck: a wound ball in place of a lap, a wrapped waist, and ribs that stand open about a ball of yarn. */

// ---------- The ball she ends in ----------

const LAP: Vec3 = [0, 80, -2.5];
/** How far the ball reaches in the direction `d` from its middle: flat on the seat, lower in front, higher behind. */
const lapped = (d: Vec3): Vec3 => {
  const [w, h, z] = [28, d[1] > 0 ? 19 : 11.5, 27.5];
  const k = 1 / (Math.abs(d[0] / w) ** 2.5 + Math.abs(d[1] / h) ** 2.5 + Math.abs(d[2] / z) ** 2.5) ** 0.4;
  const lump = 1 + 0.045 * Math.sin(d[0] * 5 + d[2] * 3) + 0.03 * Math.sin(d[1] * 7 - d[0] * 4);
  return [LAP[0] + d[0] * k * lump, LAP[1] + d[1] * k * lump - (d[1] > 0 ? 5 * d[1] * Math.max(0, d[2]) : 0), LAP[2] + d[2] * k * lump];
};
/** A cord wound round the ball: about an axis that leans by `lean` towards `to`, moved off the middle by `off`. */
function wound(mesh: PaintMesh, lean: number, to: number, off: number, from: number, until: number, steps: number, wide: number, light: number): void {
  const axis: Vec3 = [Math.sin(lean) * Math.sin(to), Math.cos(lean), Math.sin(lean) * Math.cos(to)];
  const u = norm([axis[1], -axis[0], 0.001]), v: Vec3 = [axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]];
  const way = (a: number): Vec3 => norm(add(add([axis[0] * off, axis[1] * off, axis[2] * off], u, Math.cos(a)), v, Math.sin(a)));
  const line = Array.from({ length: steps + 1 }, (_, i) => way(from + ((until - from) * i) / steps));
  const at = (d: Vec3): Vec3 => { const p = lapped(d); return cm(p[0] + d[0] * 0.9, p[1] + d[1] * 0.9, p[2] + d[2] * 0.9); };
  // Only what shows above the seat is laid.
  let run: Vec3[] = [];
  const lay = (): void => { const own = run; if (own.length > 1) cord(mesh, own.map(at), (_, i) => own[i]!, wide, 1.9, light); run = []; };
  for (const d of line) { if (at(d)[1] > 0.705) run.push(d); else lay(); }
  lay();
}

function lap(list: Part[]): void {
  const mesh = piece(list, "skein");
  const rows = [-0.6, 0, 0.45, 0.78, 0.94].map((y) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TURN, r = Math.sqrt(1 - y * y); return cm(...lapped([Math.sin(a) * r, y, Math.cos(a) * r])); }));
  hull(mesh, rows, (p, n) => scale(yarn(p, n, -0.62), 0.6), { ends: "none" });
  // First the many that lie level, then those that hold them down.
  for (const [lean, to, off, from, until, steps, wide, light] of [
    [0.1, 1, -0.4, 0, TURN, 15, 3.2, -0.15], [0.16, 4, -0.05, 0, TURN, 15, 3.6, 0.05], [0.2, 2.2, 0.32, 0, TURN, 14, 3.6, -0.1], [0.3, 6, 0.62, 0, TURN, 12, 3, 0.1],
    [0.55, 0.4, 0.2, 0.4, TURN + 0.4, 15, 3, 0.2], [0.62, 3.6, 0.22, 3.4, TURN + 3.4, 15, 3, 0.1], [0.95, 1.5, 0.08, 1.1, TURN + 1.1, 16, 2.6, 0.35], [0.95, 4.7, 0.2, 4.3, TURN + 4.3, 16, 2.6, 0.25],
    [1.25, 0.75, 0.35, 0, TURN, 15, 2.4, 0.4], [1.2, 5.6, -0.3, 0.3, TURN + 0.3, 15, 2.4, 0.2],
  ] as const) wound(mesh, lean, to, off, from, until, steps, wide, light);
}

/** Ends that have run out over the edge of the seat. */
function trails(list: Part[]): void {
  const mesh = piece(list, "chair");
  for (const [line, light] of [[[[-20, 71.5, 22], [-26, 71, 38], [-27.5, 70.4, 49.4], [-28, 60, 50.8], [-26.6, 46, 50]], 0.1], [[[14, 71.5, 24], [15, 71, 40], [18.4, 70.4, 49.4], [18, 61, 50.8], [19.6, 53, 50.6]], 0.25], [[[27, 71.6, 2], [41, 71, 6], [50, 70.2, 8], [51.4, 60, 9], [51, 41, 7]], 0]] as const)
    rod(mesh, line.map(([x, y, z], i) => [x, y, z, i === 4 ? 0.7 : 1]), (p, n) => yarn(p, n, light), 4, { ends: "last" });
}

/** Her waist is the core of a spool: what is wound on it crosses in front. */
const WAIST = [[88, 15.5, 13.5, -8], [95, 12.6, 11.5, -12.5], [103, 10.6, 10, -15.8], [112, 9.8, 9, -17], [121, 9.4, 7.6, -18.5], [130, 8, 5.2, -21.5]] as const;
function waist(list: Part[]): void {
  const mesh = piece(list, "skein", "plain", ([, y]) => ({ bone: "chest", share: smooth(0.9, 1.2, y) }));
  const at = (y: number, a: number): Vec3 => {
    const n = Math.max(0, WAIST.findIndex(([h]) => h >= y) - 1), [p, q] = [WAIST[n]!, WAIST[Math.min(WAIST.length - 1, n + 1)]!];
    const k = q[0] === p[0] ? 0 : (y - p[0]) / (q[0] - p[0]);
    const [w, d, z] = [1, 2, 3].map((i) => p[i]! + (q[i]! - p[i]!) * k) as [number, number, number];
    return cm(Math.sin(a) * w, y, z + Math.cos(a) * d);
  };
  hull(mesh, WAIST.map(([y]) => Array.from({ length: 9 }, (_, i) => at(y, (i / 9) * TURN))), (p, n) => yarn(p, n, -0.55), { ends: "last" });
  for (const [y0, y1, a0, a1, light] of [[90, 107, 1.9, -2, 0.25], [91, 108, -1.7, 2.2, 0.1], [98, 115, 2.3, -1.6, 0.05], [99, 118, -2.3, 1.7, 0.3], [109, 124, 1.9, -2.2, 0], [110, 125, -1.9, 2, 0.15], [93, 116, 4.4, 2, 0]] as const)
    cord(mesh, Array.from({ length: 6 }, (_, i) => at(y0 + ((y1 - y0) * i) / 5, a0 + ((a1 - a0) * i) / 5)), (p) => [p[0], 0.05, p[2] + 0.16], 1.9, 1.3, light);
}

// ---------- Shoulders ----------

const yoke: Field = (side, y, z) => {
  const x = Math.abs(side);
  let d = limb(x, y, z, [0, 164.5, -4], [23, 163, -10], 5.8, 5);
  d = melt(d, egg(x, y, z, 30, 158, -7, 7.4, 8, 7.6), 7);
  d = melt(d, egg(x, y, z, 14, 155, -19, 14, 11.5, 7.4), 6);
  d = melt(d, egg(x, y, z, 0, 157, -18, 13, 11, 8.6), 5);
  d = melt(d, limb(x, y, z, [4, 153.2, 3.4], [24, 157.6, 0], 2.3, 2.6), 3.5);
  d = melt(d, egg(x, y, z, 11, 158, -3, 13, 5, 5.5), 4);
  // Empty below, where the ribs begin.
  return carve(d, egg(x, y, z, 0, 137, -5, 23.5, 15.5, 17.5), 2);
};
function shoulders(list: Part[]): void {
  const mesh = piece(list, "chest");
  cover(mesh, skin(yoke, grid(2.8, 42, () => 5.6), grid(139, 174, () => 5.4), grid(-32, 11, () => 5.4),
    // Nobody sees the ceiling of her chest behind the ball of yarn.
    (p) => !(p[1] < 153.6 && Math.abs(p[0]) < 17 && p[2] > -20 && p[2] < 0)), (p, n) => yarn(cm(...p), n, -0.24 + 0.16 * Math.sin(p[1] * 0.9 + Math.abs(p[0]) * 0.55)), (p) => cm(...p));
  /** The skin of the shoulders above, behind or before a place, whichever way `n` points. */
  const on = (p: Vec3, n: Vec3): Vec3 => { let far = 10; while (far > -10 && yoke(...add(p, n, far)) > 0.35) far -= 0.25; return cm(...add(p, n, far)); };
  for (const s of SIDES) for (const [line, wide, light] of [
    [[[4, 166, 0], [13, 163, 2], [22, 160, 3], [30, 154, 2]], 1.7, 0.4], [[[6, 168, -8], [17, 166, -5], [27, 163, -1], [35, 157, 1]], 1.6, 0.2],
    [[[2, 160, -26], [10, 163, -22], [20, 164, -15], [31, 162, -8], [38, 156, -4]], 1.8, 0.3], [[[3, 150, -28], [12, 154, -26], [22, 157, -20], [33, 157, -14]], 1.8, 0.05],
  ] as const) {
    const points = curve(line, 2) as unknown as Vec3[];
    const ways = points.map(([x, , z]): Vec3 => norm([x > 26 ? 0.5 : 0, z < -18 ? 0.35 : 0.9, z < -10 ? -0.9 : z > 0 ? 0.9 : 0.1]));
    cord(mesh, points.map(([x, y, z], i) => { const [px, py, pz] = on([x, y, z], ways[i]!); return [s * px, py, pz]; }), (_, i) => [s * ways[i]![0], ways[i]![1], ways[i]![2]], wide, 1, light);
  }
  // The upper end of her breastbone, and the collarbones that hang on it.
  rod(mesh, [[0, 157.4, 1.6, 3.4, 1.4], [0, 153.6, 3.6, 4.6, 1.7], [0, 150.6, 4.6, 3, 1.5]], yarned(0.35), 6, { ends: "both", up: [0, 0, 1] });
  // Neck: sinews round a dark throat.
  const neck = piece(list, "chest", "plain", (p) => ({ bone: "neck", share: smooth(1.58, 1.7, p[1]) }));
  rod(neck, [[0, 156, -7, 7.6, 6.4], [0, 163, -3, 5.6, 5.6], [0, 169.5, 2.4, 4.8, 5], [0, 176, 8, 5.6, 5.6]], yarned(-0.45), 7);
  for (const s of SIDES) for (const [x0, z0, x1, z1, light] of [[3.4, 2.6, 5.4, 13, 0.3], [9, -2, 6.4, 8, 0.2], [6.5, -12, 5.6, 0, 0.05]] as const)
    rod(neck, [[s * x0, 155.6, z0, 1.7], [s * (x0 * 0.4 + x1 * 0.52), 164, z0 * 0.55 + z1 * 0.4 + 0.8, 1.15], [s * x1, 173.6, z1, 1.6]], yarned(light), 4);
}

// ---------- Ribs and what they hold ----------

/** Each rib of her left side: from the spine over its widest place to where it ends. The middle ones are broken off and bent open about the ball of yarn. */
const RIBS: readonly (readonly Vec3[])[] = [
  [[2, 154, -25], [13, 153.5, -20], [19.5, 151, -10], [15.5, 149.6, 0.5], [7.4, 151, 4.4]],
  [[2, 149, -27], [15, 147.6, -21.5], [23, 143.6, -10.5], [20.4, 141.6, 1.2], [12.6, 144.6, 8.4], [9.8, 147.8, 12.6]],
  [[2, 143.4, -28], [16, 140.6, -22], [25, 136, -11], [22.4, 133, 1.6], [14, 135.4, 9.2], [10.6, 137.6, 14.4]],
  [[2, 137.4, -28], [16, 133.4, -22], [25, 128, -11.5], [21, 124.4, 0.4], [10.6, 126.6, 7.4], [2.6, 131, 8.8]],
  [[2, 131.4, -27], [15, 126.6, -21.5], [22.4, 120.6, -12], [16.6, 115.4, -2.4], [8.6, 119.8, 4.4], [2.4, 127, 7.8]],
];
function ribs(list: Part[]): void {
  const spine = piece(list, "chest");
  rod(spine, Array.from({ length: 15 }, (_, i) => { const y = 121 + i * 2.9, out = i % 2; return [0, y, -23.5 - 5 * Math.sin((i / 14) * 2.4 + 0.35) - out * 1.5, out ? 3 : 1.9, out ? 2.6 : 1.7]; }), (p, n, along) => yarn(p, n, Math.round(along * 14) % 2 ? 0.3 : -0.5), 4);
  // Behind the ball of yarn hangs what is left of her inside: a dark tangle.
  hull(spine, [[121, 7, 3], [130, 12, 3.6], [142, 14.6, 4], [153, 13, 4]].map(([y, w, d]) => Array.from({ length: 8 }, (_, i) => cm(Math.sin((i / 8) * TURN) * w!, y!, -21.5 + Math.cos((i / 8) * TURN) * d!))), (p, n) => scale(yarn(p, n, -0.8), 0.7));
  for (const s of SIDES) {
    // Each side opens by itself, like a cupboard.
    const mesh = piece(list, `rib${s}`);
    RIBS.forEach((line, i) => {
      const last = line.length - 1;
      rod(mesh, line.map(([x, y, z], n) => [s * x, y, z, n === 0 ? 1.2 : n === last ? (i === 1 || i === 2 ? 0.7 : 1.2) : 1.65, n === last ? 0.75 : 1.1]), (p, n, along, round) => yarn(p, n, 0.28 + 0.2 * Math.max(0, norm([p[0], 0, p[2] + 0.1])[0] * n[0] + n[2] * 0.5) - 0.5 * smooth(0.35, 0, along) + 0.05 * Math.sin(i * 3 + round * 6)), 4, { ends: "last", up: (p) => [p[0], 0.0001, p[2] + 0.09], turn: 0 });
    });
    // Half of the breastbone's lower end: a blade, split down its middle.
    rod(mesh, [[s * 1.7, 132, 9.4, 1.5, 1.1], [s * 1.9, 127.4, 8.8, 1.9, 1.2], [s * 1.5, 122.6, 7.4, 1.4, 0.9], [s * 0.7, 117.6, 6.2, 0.3, 0.3]], yarned(0.4), 5, { ends: "both", up: [0, 0, 1] });
  }
}

const amber = hex("#ffb02e");
/** A ball of yarn that burns from within: cords in full light, and between them the glow of what lies below. */
function heart(list: Part[]): void {
  const mesh = piece(list, "heart", "weak");
  const r = 8;
  const at = (d: Vec3, far = r): Vec3 => [HEART[0] + (d[0] * far) / 100, HEART[1] + (d[1] * far) / 100, HEART[2] + (d[2] * far) / 100];
  hull(mesh, [-0.97, -0.62, 0, 0.62, 0.97].map((y) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TURN, w = Math.sqrt(1 - y * y); return at([Math.sin(a) * w, y, Math.cos(a) * w]); })), (p) => scale(amber, 0.1 + 0.06 * spots(p, 0.3)), { ends: "both" });
  // Most of them cross in front, where they are seen: their axes lie nearly level with her chest.
  const turns = [[0.1, 0.1, 0.05, 0.9], [0.75, -0.12, -0.12, 1], [1.4, 0.1, 0.22, 0.85], [2.1, 0.18, -0.05, 1], [2.75, -0.1, 0.3, 0.8], [0.4, 0.15, 0.5, 0.9], [1.75, -0.2, -0.45, 0.95], [2.45, 0, -0.42, 0.85], [1.05, 0.05, 0.6, 1], [0.2, 1.4, 0.1, 0.8], [2.35, 0.3, 0.2, 0.9]] as const;
  for (const [lean, deep, off, bright] of turns) {
    const axis = norm([Math.cos(lean), Math.sin(lean), deep]);
    const u = norm([axis[1], -axis[0], 0.001]), v = norm([axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]]);
    const steps = 10, w = 1.3;
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const a = (i / steps) * TURN, d = add(add([0, 0, 0], u, Math.cos(a)), v, Math.sin(a));
      const q = (across: number, far: number): Vec3 => at(norm(add(d, axis, off + across / r)), far);
      return [{ p: q(-w, r + 0.1), color: scale(amber, 0.1 * bright) }, { p: q(0, r + 1.1), color: scale(amber, bright) }, { p: q(w, r + 0.1), color: scale(amber, 0.1 * bright) }];
    });
    for (let i = 0; i < steps; i++) for (let n = 0; n < 2; n++) {
      const [a, b, c, e] = [rows[i]![n]!, rows[i]![n + 1]!, rows[i + 1]![n + 1]!, rows[i + 1]![n]!];
      for (const p of [a, c, b, a, e, c]) mesh.vertex(p.p, norm([p.p[0] - HEART[0], p.p[1] - HEART[1], p.p[2] - HEART[2]]), { color: p.color, skin: 2, map: 201 });
    }
  }
  // Four threads hold it where a heart would hang.
  const holds = piece(list, "chest");
  for (const [x, y, z] of [[-16, 150, -4], [15, 151, -6], [17, 128, -8], [-17, 126, -6]] as const) rod(holds, [[0, 139, 3, 0.7], [x * 0.55, (139 + y) / 2 - 1.6, 0, 0.45], [x, y, z, 0.6]], yarned(-0.1), 3);
}

export function body(list: Part[]): void {
  lap(list);
  trails(list);
  waist(list);
  shoulders(list);
  ribs(list);
  heart(list);
}
