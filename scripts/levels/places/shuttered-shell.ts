import type { FloorBox, WallBox } from "../../../src/levels/ground";
import { CISTERN, floors, GAPS, GRATE, LIFT, SHAFT, walls, Y } from "../../../src/levels/places/shuttered-plan";
import type { Look, PaintMesh, Rgb, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { besideAt, face, floorsAt, type Four, mixTone, rail, ROOM, scale, type Site, Skin, TONE, vary, wallAt } from "./shuttered-kit";
import { stone } from "./stairwell-kit";

/**
 * The shell of the house, drawn from the plan itself: what he walks on, the walls of the rooms, and the shaft. So what is
 * drawn lies where the rules have it, also after the plan has changed.
 */

type Flat = readonly [x: number, z: number];

// ---------- Rooms ----------

interface Style {
  dado: Rgb;
  paper: Rgb;
  /** Every other strip of paper. */
  other: Rgb;
  dadoSkin?: Look["skin"];
  skin?: Look["skin"];
  board: "planks" | "flags";
  floor: Rgb;
}
const STYLES = {
  hall: { dado: mixTone(TONE.plum, TONE.slate, 0.35), paper: TONE.lime, other: TONE.bone, skin: Skin.plaster, board: "planks", floor: TONE.board },
  paper: { dado: TONE.slate, paper: TONE.paper, other: TONE.paperDark, board: "planks", floor: mixTone(TONE.board, TONE.slate, 0.4) },
  ward: { dado: TONE.linenDark, paper: TONE.lime, other: scale(TONE.lime, 1.06), skin: Skin.plaster, board: "flags", floor: TONE.flag },
  flue: { dado: TONE.brick, paper: mixTone(TONE.brick, TONE.lime, 0.45), other: mixTone(TONE.brick, TONE.lime, 0.3), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: scale(TONE.flag, 0.92) },
  linen: { dado: TONE.slate, paper: TONE.bone, other: TONE.lime, skin: Skin.plaster, board: "planks", floor: TONE.board },
  yard: { dado: TONE.damp, paper: mixTone(TONE.brick, TONE.damp, 0.5), other: TONE.brick, dadoSkin: Skin.stone, skin: Skin.brick, board: "flags", floor: TONE.flag },
  cistern: { dado: TONE.damp, paper: TONE.lime, other: scale(TONE.lime, 0.9), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: scale(TONE.damp, 0.8) },
} as const satisfies Record<string, Style>;
function styleAt(x: number, y: number, z: number): Style {
  if (y > -2.5) return STYLES.hall;
  if (y > -7) return STYLES.paper;
  if (y > -12.4) return STYLES.ward;
  if (y > -16) return z < 13.2 && x < 15.6 && x > -5 ? STYLES.linen : STYLES.flue;
  return y > -23 ? STYLES.yard : STYLES.cistern;
}

/** One stretch of wall over one stretch of floor: skirting, panels, a rail, paper, and above that the ink. */
function panel(site: Site, a: Flat, b: Flat, n: Flat, ya: number, yb: number, high: number, odd: boolean): void {
  const { mesh, next } = site;
  const style = styleAt((a[0] + b[0]) / 2 + n[0] * 0.5, (ya + yb) / 2, (a[1] + b[1]) / 2 + n[1] * 0.5);
  const tall = high === Infinity ? ROOM : high;
  const p = ([x, z]: Flat, y: number, up: number, out = 0): Vec3 => [x + n[0] * out, y + up, z + n[1] * out];
  const band = (from: number, to: number, look: Look, out = 0): void => {
    if (to > tall) to = tall;
    if (to - from < 0.01) return;
    face(mesh, [p(a, ya, from, out), p(b, yb, from, out), p(b, yb, to, out), p(a, ya, to, out)], [n[0], 0, n[1]], look);
    if (out > 0.005) face(mesh, [p(a, ya, to, out), p(b, yb, to, out), p(b, yb, to), p(a, ya, to)], [0, 1, 0], { ...look, color: scale(look.color, 1.2) });
  };
  const wood: Look = { color: TONE.skirt, id: 31 };
  band(0, 0.2, wood, 0.035);
  band(0.2, 1.02, { color: vary(next, style.dado, 0.07), skin: style.dadoSkin ?? Skin.wood, id: odd ? 57 : 143 });
  band(1.02, 1.1, { ...wood, color: scale(TONE.skirt, 1.35) }, 0.04);
  band(1.1, 2.5, { color: vary(next, odd ? style.other : style.paper, 0.05), skin: style.skin ?? Skin.plain, id: odd ? 91 : 201 });
  band(2.5, 2.6, { ...wood, color: scale(TONE.skirt, 1.1) }, 0.045);
  // Above the lamps everything drops into the dark.
  band(2.6, 3.4, { color: mixTone(TONE.inkLit, style.paper, 0.12), skin: style.skin ?? Skin.plaster, id: 17 });
  band(3.4, tall, { color: TONE.ink, skin: Skin.plaster, id: 17 });
  // Narrow styles between the panels.
  if (style.dadoSkin === undefined && odd) {
    const w = 0.09 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    const c: Flat = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
    const yc = ya + (yb - ya) * w;
    face(mesh, [p(a, ya, 0.2, 0.025), p(c, yc, 0.2, 0.025), p(c, yc, 1.02, 0.025), p(a, ya, 1.02, 0.025)], [n[0], 0, n[1]], { color: scale(style.dado, 1.18), id: 31 });
  }
}
/** The sides of a wall of the rules, wherever there is a room before them. */
function skin(site: Site, wall: WallBox): void {
  const [c, s] = [Math.cos(wall.turn ?? 0), Math.sin(wall.turn ?? 0)];
  const at = (x: number, z: number): Flat => [wall.x + x * c + z * s, wall.z - x * s + z * c];
  const way = (x: number, z: number): Flat => [x * c + z * s, -x * s + z * c];
  const { hw, hd, low, high } = wall;
  const sides: readonly (readonly [Flat, Flat, Flat])[] = [[at(-hw, hd), at(hw, hd), way(0, 1)], [at(hw, -hd), at(-hw, -hd), way(0, -1)], [at(hw, hd), at(hw, -hd), way(1, 0)], [at(-hw, -hd), at(-hw, hd), way(-1, 0)]];
  for (const [a, b, n] of sides) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.max(1, Math.round(long / 1.05));
    const on = (k: number, out = 0): Flat => [a[0] + (b[0] - a[0]) * k + n[0] * out, a[1] + (b[1] - a[1]) * k + n[1] * out];
    for (let i = 0; i < count; i++) {
      const mid = on((i + 0.5) / count, 0.32);
      for (const y of floorsAt(mid[0], mid[1])) {
        // Behind the catwalk the wall is that of the ward.
        if (Math.abs(y - Y.catwalk) < 0.05) continue;
        const from = Math.max(0, low - y);
        if (y > high - 0.4 || y + ROOM < low + 0.2 || wallAt(mid[0], Math.max(y, low) + 0.8, mid[1])) continue;
        const hair = 0.012 / long;
        const [e, f] = [on(i / count + hair, 0.32), on((i + 1) / count - hair, 0.32)];
        const [ya, yb] = [besideAt(e[0], e[1], y), besideAt(f[0], f[1], y)];
        if (from > 0.3) {
          face(site.mesh, [[on(i / count)[0], low, on(i / count)[1]], [on((i + 1) / count)[0], low, on((i + 1) / count)[1]], [on((i + 1) / count)[0], Math.min(high, yb + ROOM), on((i + 1) / count)[1]], [on(i / count)[0], Math.min(high, ya + ROOM), on(i / count)[1]]], [n[0], 0, n[1]], { color: TONE.inkLit, skin: Skin.plaster });
          continue;
        }
        panel(site, on(i / count), on((i + 1) / count), n, ya, yb, Math.min(high - y, y < -25 ? CISTERN.high : ROOM), i % 2 === 0);
      }
    }
  }
}

// ---------- Floors and ceilings ----------

/** A corner of a floor box, told in shares of its half sizes, and its height there. */
function cornerOf(f: FloorBox, kx: number, kz: number): Vec3 {
  const [c, s] = [Math.cos(f.turn ?? 0), Math.sin(f.turn ?? 0)];
  const [x, z] = [kx * f.hw, kz * f.hd];
  return [f.x + x * c + z * s, f.y + ((f.rise ?? 0) * (kz + 1)) / 2, f.z - x * s + z * c];
}
const down = (p: Vec3, by: number): Vec3 => [p[0], p[1] - by, p[2]];
function boards(site: Site, f: FloorBox, style: Style): void {
  const { mesh, next } = site;
  const [wide, deep] = [f.hw * 2, f.hd * 2];
  const flags = style.board === "flags";
  // Planks lie across the way of a ramp, and along a gallery.
  const across = f.rise !== undefined || deep < wide ? "x" : "z";
  const [long, rows] = across === "x" ? [wide, deep] : [deep, wide];
  const n = Math.max(1, Math.round(rows / (flags ? 1.15 : f.rise ? 0.42 : 0.34)));
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId()];
  for (let r = 0; r < n; r++) {
    const pieces = Math.max(1, Math.round(long / (flags ? 1.35 : 3.1)));
    const cuts = [0, ...Array.from({ length: pieces - 1 }, (_, i) => (i + 1 + ((r % 2) - 0.5) * 0.5 + (next() - 0.5) * 0.12) / pieces), 1];
    for (let i = 0; i < cuts.length - 1; i++) {
      const at = (along: number, over: number): Vec3 => (across === "x" ? cornerOf(f, along * 2 - 1, over * 2 - 1) : cornerOf(f, over * 2 - 1, along * 2 - 1));
      const four: Four = [at(cuts[i]!, r / n), at(cuts[i + 1]!, r / n), at(cuts[i + 1]!, (r + 1) / n), at(cuts[i]!, (r + 1) / n)];
      const worn = vary(next, style.floor, flags ? 0.13 : 0.16);
      face(mesh, four, [0, 1, 0], { color: worn, id: ids[(i + r) % 3]!, skin: flags ? Skin.stone : Skin.wood });
      // The joint, a finger wide, a shade darker.
      const thin = (flags ? 0.03 : 0.018) / (rows / n);
      const lift = (p: Vec3): Vec3 => [p[0], p[1] + 0.004, p[2]];
      face(mesh, [lift(at(cuts[i]!, r / n)), lift(at(cuts[i + 1]!, r / n)), lift(at(cuts[i + 1]!, (r + thin) / n)), lift(at(cuts[i]!, (r + thin) / n))], [0, 1, 0], { color: scale(style.floor, 0.42), id: 9 });
    }
  }
}
function ceiling(site: Site, f: FloorBox): void {
  const { mesh } = site;
  const up = (kx: number, kz: number, by = ROOM): Vec3 => down(cornerOf(f, kx, kz), -by);
  face(mesh, [up(-1, -1), up(1, -1), up(1, 1), up(-1, 1)], [0, -1, 0], { color: TONE.ink, skin: Skin.wood, id: 23 });
  // Rafters, the short way across.
  const across = f.rise !== undefined || f.hd * 2 >= f.hw * 2;
  const n = Math.max(1, Math.round((across ? f.hd : f.hw) / 0.9));
  for (let i = 0; i <= n; i++) {
    const k = -1 + (2 * i) / n;
    const half = 0.09 / (across ? f.hd : f.hw);
    const p = (e: number, side: number, by: number): Vec3 => (across ? up(e, Math.max(-1, Math.min(1, k + side * half)), by) : up(Math.max(-1, Math.min(1, k + side * half)), e, by));
    const look: Look = { color: scale(TONE.inkLit, 0.85), id: 44 };
    face(mesh, [p(-1, -1, ROOM - 0.24), p(1, -1, ROOM - 0.24), p(1, 1, ROOM - 0.24), p(-1, 1, ROOM - 0.24)], [0, -1, 0], look);
    for (const side of [-1, 1]) face(mesh, [p(-1, side, ROOM - 0.24), p(1, side, ROOM - 0.24), p(1, side, ROOM), p(-1, side, ROOM)], across ? [0, 0, side] : [side, 0, 0], look);
  }
}

// ---------- The shaft ----------

const [S0, S1, W0, W1] = [SHAFT.z - SHAFT.half, SHAFT.z + SHAFT.half, -SHAFT.half, SHAFT.half];
const { cut } = SHAFT;
/** The eight sides of the shaft, from the west side round by the north, each seen from inside. */
export const SIDES: readonly { a: Flat; b: Flat; n: Flat }[] = [
  { a: [W0, S0 + cut], b: [W0, S1 - cut], n: [1, 0] }, { a: [W0, S1 - cut], b: [W0 + cut, S1], n: [Math.SQRT1_2, -Math.SQRT1_2] },
  { a: [W0 + cut, S1], b: [W1 - cut, S1], n: [0, -1] }, { a: [W1 - cut, S1], b: [W1, S1 - cut], n: [-Math.SQRT1_2, -Math.SQRT1_2] },
  { a: [W1, S1 - cut], b: [W1, S0 + cut], n: [-1, 0] }, { a: [W1, S0 + cut], b: [W1 - cut, S0], n: [-Math.SQRT1_2, Math.SQRT1_2] },
  { a: [W1 - cut, S0], b: [W0 + cut, S0], n: [0, 1] }, { a: [W0 + cut, S0], b: [W0, S0 + cut], n: [Math.SQRT1_2, Math.SQRT1_2] },
];
/** Behind the broken places of the flue walk the shaft is open, and under the bay with the glass it goes on. */
const isGap = (x: number, z: number, y: number): boolean => z > S1 - 0.6 && Math.abs(y - Y.flue) < 0.1 && GAPS.some(({ from, to }) => x > from - 0.05 && x < to + 0.05);
/** Where the way leads through the side of the shaft there is no railing. */
const isThrough = (x: number, y: number, z: number): boolean => Math.abs(y - Y.flue) < 0.3 && z < S0 + 0.6 && x > -LIFT.half - 0.1 && x < 9.8;

function shaft(site: Site): void {
  const { mesh, next } = site;
  for (const { a, b, n } of SIDES) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.round(long / 1.02);
    const on = (k: number, out = 0): Flat => [a[0] + (b[0] - a[0]) * k + n[0] * out, a[1] + (b[1] - a[1]) * k + n[1] * out];
    const toward: Vec3 = [n[0], 0, n[1]];
    for (let i = 0; i < count; i++) {
      const [k0, k1] = [i / count, (i + 1) / count];
      const [mid, e, f] = [on((k0 + k1) / 2, -0.4), on(k0 + 0.006, -0.4), on(k1 - 0.006, -0.4)];
      const open = floorsAt(mid[0], mid[1], Y.court + 0.5).map((y) => ({ low: [besideAt(e[0], e[1], y), besideAt(f[0], f[1], y)] as const, gap: false }));
      if (isGap(mid[0], mid[1] + 0.8, Y.flue)) open.push({ low: [Y.flue - 0.6, Y.flue - 0.6], gap: true });
      open.sort((p, q) => p.low[0] - q.low[0]);
      const p = (k: number, y: number, out = 0): Vec3 => [on(k, out)[0], y, on(k, out)[1]];
      const solid = (la: number, lb: number, ha: number, hb: number): void => {
        const tall = Math.min(ha - la, hb - lb);
        if (tall < 0.05) return;
        const rows = Math.max(1, Math.round(tall / 1.3));
        for (let r = 0; r < rows; r++) {
          const y = (la: number, ha: number, q: number): number => la + ((ha - la) * q) / rows;
          const high = (y(la, ha, r) + 22) / 29;
          const tone = vary(next, mixTone(TONE.brick, TONE.brickDark, 0.25 + 0.5 * high), 0.1);
          face(mesh, [p(k0, y(la, ha, r)), p(k1, y(lb, hb, r)), p(k1, y(lb, hb, r + 1)), p(k0, y(la, ha, r + 1))], toward, { color: tone, skin: Skin.brick, id: 77 + (r % 2) });
        }
        // Around the courtyard the brick is limewashed as high as a man reaches with a brush, and damp at the foot.
        if (la === Y.court && tall > 2.8) for (const [from, to, color] of [[0, 0.38, scale(TONE.damp, 0.9)], [0.38, 2.5, vary(next, TONE.bone, 0.09)]] as const) face(mesh, [p(k0, la + from, 0.006), p(k1, lb + from, 0.006), p(k1, lb + to, 0.006), p(k0, la + to, 0.006)], toward, { color, skin: Skin.brick, id: 79 });
        // A window that has been bricked up from the inside, in every third stretch.
        if (tall > 2.9 && i % 3 === 1) for (let base = Math.max(la, lb) + 0.75; base + 1.95 < Math.min(ha, hb) - 0.2; base += 3.4) blind(mesh, next, (k, y, out) => p(k, y, out), k0, k1, base, toward);
      };
      let [la, lb]: [number, number] = [Y.court, Y.court];
      for (const { low: [ya, yb], gap } of open) {
        solid(la, lb, ya - 0.34, yb - 0.34);
        const edge: Look = { color: vary(next, TONE.bone, 0.08), skin: Skin.stone, id: 121 };
        const put = (u0: number, u1: number, out: number): void => {
          face(mesh, [p(k0, ya + u0, out), p(k1, yb + u0, out), p(k1, yb + u1, out), p(k0, ya + u1, out)], toward, edge);
          face(mesh, [p(k0, ya + u1, out), p(k1, yb + u1, out), p(k1, yb + u1, -0.05), p(k0, ya + u1, -0.05)], [0, 1, 0], { ...edge, color: scale(edge.color, 1.12) });
          face(mesh, [p(k0, ya + u0, out), p(k1, yb + u0, out), p(k1, yb + u0, 0), p(k0, ya + u0, 0)], [0, -1, 0], { ...edge, color: scale(edge.color, 0.5) });
        };
        if (!gap) {
          put(-0.34, 0.004, 0.13);
          if (!isThrough(mid[0], (ya + yb) / 2, mid[1])) rail(mesh, p(k0, ya, 0.05), p(k1, yb, 0.05));
        }
        const top = gap ? ROOM + 0.6 : ROOM;
        [la, lb] = [ya + top, yb + top];
        // The lintel over the opening.
        const lintel: Look = { color: scale(TONE.bone, 0.62), skin: Skin.stone, id: 122 };
        face(mesh, [p(k0, la, 0.08), p(k1, lb, 0.08), p(k1, lb + 0.3, 0.08), p(k0, la + 0.3, 0.08)], toward, lintel);
        face(mesh, [p(k0, la, 0.08), p(k1, lb, 0.08), p(k1, lb, -0.3), p(k0, la, -0.3)], [0, -1, 0], { ...lintel, color: scale(lintel.color, 0.6) });
      }
      solid(la, lb, SHAFT.high, SHAFT.high);
      // The parapet of the roof, against the sky.
      face(mesh, [p(k0, SHAFT.high, 0.18), p(k1, SHAFT.high, 0.18), p(k1, SHAFT.high + 0.5, 0.18), p(k0, SHAFT.high + 0.5, 0.18)], toward, { color: scale(TONE.bone, 0.7), skin: Skin.stone, id: 121 });
      face(mesh, [p(k0, SHAFT.high, 0.18), p(k1, SHAFT.high, 0.18), p(k1, SHAFT.high, 0), p(k0, SHAFT.high, 0)], [0, -1, 0], { color: TONE.brickDark, id: 121 });
    }
  }
}
/** A window with a stone frame and nothing behind it but rough brick. */
function blind(mesh: PaintMesh, next: () => number, p: (k: number, y: number, out?: number) => Vec3, k0: number, k1: number, base: number, toward: Vec3): void {
  const at = (u: number): number => k0 + (k1 - k0) * u;
  const quad = (u0: number, u1: number, y0: number, y1: number, out: number, look: Look): void => face(mesh, [p(at(u0), base + y0, out), p(at(u1), base + y0, out), p(at(u1), base + y1, out), p(at(u0), base + y1, out)], toward, look);
  for (let r = 0; r < 6; r++) quad(0.12, 0.88, r * 0.32, (r + 1) * 0.32, 0.012, { color: vary(next, TONE.patch, 0.22), skin: Skin.brick, id: 60 + (r % 3) });
  const frame: Look = { color: scale(TONE.bone, 0.72), skin: Skin.stone, id: 121 };
  for (const [u0, u1, y0, y1, out] of [[0, 0.14, 0, 1.92, 0.07], [0.86, 1, 0, 1.92, 0.07], [-0.06, 1.06, 1.92, 2.16, 0.1], [-0.08, 1.08, -0.16, 0, 0.16]] as const) {
    quad(u0, u1, y0, y1, out, frame);
    face(mesh, [p(at(u0), base + y1, out), p(at(u1), base + y1, out), p(at(u1), base + y1, 0), p(at(u0), base + y1, 0)], [0, 1, 0], { ...frame, color: scale(frame.color, 1.3) });
    face(mesh, [p(at(u0), base + y0, out), p(at(u1), base + y0, out), p(at(u1), base + y0, 0), p(at(u0), base + y0, 0)], [0, -1, 0], { ...frame, color: scale(frame.color, 0.4) });
  }
}

export function shell(site: Site): void {
  const { mesh } = site;
  for (const floor of floors) {
    if (floor.shape !== "box" || floor.mover || floor.id || floor.tag === "bay" || floor.tag === "catwalk" || floor.tag === "chute") continue;
    const style = styleAt(floor.x, floor.y, floor.z);
    if (floor.turn && !floor.rise) {
      // Only the triangle behind the cut: the rest lies in the rooms beside it.
      const sign = (v: number, about: number): 1 | -1 => (v > about ? 1 : -1);
      const [sx, sz] = [sign(floor.x, 0), sign(floor.z, SHAFT.z)];
      const [px, pz] = [sx * SHAFT.half, SHAFT.z + sz * SHAFT.half];
      const tri: Four = [[px, floor.y, pz], [px, floor.y, pz], [px, floor.y, pz - sz * cut], [px - sx * cut, floor.y, pz]];
      const look: Look = { color: style.floor, skin: style.board === "flags" ? Skin.stone : Skin.wood };
      const [one, two, three] = [tri[0], tri[2], tri[3]];
      const flip = sx * sz > 0;
      const put = (y: number, n: Vec3, how: Look, turn: boolean): void => {
        const q = [one, two, three].map((v) => [v[0], v[1] + y, v[2]] as Vec3) as [Vec3, Vec3, Vec3];
        if (turn) mesh.tri(q[0], q[1], q[2], n, n, n, how);
        else mesh.tri(q[0], q[2], q[1], n, n, n, how);
      };
      put(0, [0, 1, 0], look, flip);
      put(ROOM, [0, -1, 0], { color: TONE.ink, skin: Skin.wood, id: 23 }, !flip);
      continue;
    }
    boards(site, floor, style);
    if (floor.y > Y.court + 1) ceiling(site, floor);
  }
  for (const wall of walls) if (wall.shape === "box" && wall.tag === undefined && !wall.id && !wall.mover) skin(site, wall);
  shaft(site);
  // Behind the broken places of the walk: walls that go on down into the dark.
  for (const { from, to } of GAPS) {
    const [z0, z1, deep] = [S1, S1 + 3.4, Y.flue - 6.6];
    const dark: Look = { color: mixTone(TONE.brick, TONE.ink, 0.55), skin: Skin.brick };
    const style = STYLES.flue;
    face(mesh, [[from, deep, z1], [to, deep, z1], [to, Y.flue, z1], [from, Y.flue, z1]], [0, 0, -1], dark);
    // A little wider than the hole, behind the panels beside it, which end where they like.
    const [w0, w1, back] = [from - 1.1, to + 1.1, z1 + 0.02];
    face(mesh, [[w0, Y.flue, back], [w1, Y.flue, back], [w1, Y.flue + 2.5, back], [w0, Y.flue + 2.5, back]], [0, 0, -1], { color: scale(style.paper, 0.92), skin: Skin.brick });
    face(mesh, [[w0, Y.flue + 2.5, back], [w1, Y.flue + 2.5, back], [w1, Y.flue + ROOM + 0.6, back], [w0, Y.flue + ROOM + 0.6, back]], [0, 0, -1], { color: TONE.ink, skin: Skin.plaster, id: 17 });
    for (const [x, s] of [[from, 1], [to, -1]] as const) face(mesh, [[x, deep, z0], [x, deep, z1], [x, Y.flue - 0.02, z1], [x, Y.flue - 0.02, z0]], [s, 0, 0], dark);
    face(mesh, [[from, deep, z0], [to, deep, z0], [to, deep, z1], [from, deep, z1]], [0, 1, 0], { color: TONE.ink });
    face(mesh, [[from - 0.1, Y.flue + ROOM, z0], [to + 0.1, Y.flue + ROOM, z0], [to + 0.1, Y.flue + ROOM, z1], [from - 0.1, Y.flue + ROOM, z1]], [0, -1, 0], { color: TONE.ink, skin: Skin.wood, id: 23 });
  }
  // Beside the bay with the glass the cut corner of the shaft has a back of its own.
  for (const [low, high, look] of [[-0.3, 2.5, { color: STYLES.linen.paper, skin: Skin.plaster }], [2.5, ROOM + 0.4, { color: TONE.ink, skin: Skin.plaster }]] as const) {
    face(mesh, [[9.7, Y.flue + low, S0 - 0.5], [9.7, Y.flue + low, 15.25], [9.7, Y.flue + high, 15.25], [9.7, Y.flue + high, S0 - 0.5]], [-1, 0, 0], look);
  }
  // The edges of the pit under the grate.
  for (const side of [-1, 1]) face(mesh, [[side * GRATE.hw, Y.court - 4.4, GRATE.z0], [side * GRATE.hw, Y.court - 4.4, CISTERN.z0], [side * GRATE.hw, Y.court, CISTERN.z0], [side * GRATE.hw, Y.court, GRATE.z0]], [-side, 0, 0], { color: TONE.damp, skin: Skin.brick });
}
export { STYLES, stone };
