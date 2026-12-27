import { FINE_STROKES, LONG_STROKES, type Look, random, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, deco, type Flat, type Hole, INK, look, shine } from "./train-brush";
import { bottle, curtain, decoPanel, halfCurtain, panel, plate, sconce, suitcase } from "./train-furniture";

/** The carriages: walls with windows, lacquer and gilt outside, wood and paper within, roofs that one runs on, wheels below. */

/** Half the width of a carriage inside and outside, of its eaves; heights of ceiling, eaves and roof; the top of the rails. */
export const CAR = { in: 4, out: 4.2, eaves: 4.55, ceiling: 3.3, fascia: 2.88, slope: 3.05, roof: 3.6, sill: -0.32, rail: -1.55 } as const;
export const WINDOW = { wide: 1.5, low: 0.95, high: 2.3 } as const;
const QUARTER = Math.PI / 2;
type Side = 1 | -1;
export const SIDES: readonly Side[] = [1, -1];

/** The frame of a side wall, looking outwards or inwards, with its middle at `z`; `along` turns a place along the train into the frame's x. */
export const outer = (b: Brush, side: Side, z: number, y = 0): Brush => b.in({ x: side * CAR.out, y, z, turn: side * QUARTER });
export const inner = (b: Brush, side: Side, z: number, y = 0): Brush => b.in({ x: side * CAR.in, y, z, turn: -side * QUARTER });

export interface Opening {
  z: number;
  half: number;
  low: number;
  high: number;
}
export const windowAt = (z: number, half: number = WINDOW.wide / 2): Opening => ({ z, half, low: WINDOW.low, high: WINDOW.high });
/** Middles of windows, `n` of them, spread between two places. */
export const spread = (z0: number, z1: number, n: number): number[] => Array.from({ length: n }, (_, i) => z0 + ((i + 0.5) * (z1 - z0)) / n);

interface WallPlan {
  side: Side;
  z0: number;
  z1: number;
  openings: readonly Opening[];
  high?: number;
}
const holesOf = ({ side, z0, z1, openings }: WallPlan, outwards: boolean): Hole[] => openings.map(({ z, half, low, high }) => {
  const u = (z - (z0 + z1) / 2) * side * (outwards ? -1 : 1);
  return { x0: u - half, x1: u + half, y0: low, y1: high };
});
/** The outside of a side wall. `pane` closes its windows with glass, lit or dark. */
export function outside(b: Brush, plan: WallPlan, pane?: (i: number) => Look, tone: Look = INK.body): void {
  const { side, z0, z1, high = CAR.fascia + 0.1 } = plan;
  const [long, z] = [z1 - z0, (z0 + z1) / 2];
  const f = outer(b, side, z);
  const holes = holesOf(plan, true);
  f.plate(-long / 2, long / 2, CAR.sill, high, holes, tone);
  // A sill beam, a rail under the windows and one above them, all along.
  const doors = holes.filter(({ y0 }) => y0 < 0.5);
  const runs = (y: number, h: number, d: number, one: Look): void => {
    let from = -long / 2;
    for (const { x0, x1 } of [...doors].sort((p, q) => p.x0 - q.x0)) {
      if (x0 > from) f.box((from + x0) / 2, y, d / 2, x0 - from, h, d, one, "n");
      from = Math.max(from, x1);
    }
    f.box((from + long / 2) / 2, y, d / 2, long / 2 - from, h, d, one, "n");
  };
  runs(CAR.sill, 0.16, 0.07, INK.edge);
  runs(CAR.sill + 0.16, 0.05, 0.04, INK.giltDark);
  if (high > 2.6) {
    runs(0.82, 0.06, 0.07, INK.edge);
    runs(2.42, 0.05, 0.05, INK.gilt);
    runs(2.8, 0.06, 0.06, INK.edge);
    const n = Math.max(1, Math.round(long / 3.4));
    for (let i = 0; i < n; i++) deco(f.in({ x: -long / 2 + ((i + 0.5) * long) / n, y: 2.635 }), long / n - 0.5, 0.26, INK.gilt, i % 2 ? 0 : 2, 0.03);
  }
  holes.forEach((hole, i) => {
    const [u, w, h, y] = [(hole.x0 + hole.x1) / 2, hole.x1 - hole.x0, hole.y1 - hole.y0, hole.y0];
    if (y < 0.5) return;
    const g = f.in({ x: u, y });
    windowFrame(g, w, h, INK.edge, INK.gilt);
    if (pane) {
      g.quad([-w / 2, 0, -0.09], [w / 2, 0, -0.09], [w / 2, h, -0.09], [-w / 2, h, -0.09], pane(i));
      reveal(g, w, h, 0.09, INK.bodyDeep);
      g.box(0, h * 0.66, -0.05, w, 0.05, 0.04, INK.woodDeep, "n");
      g.box(0, 0, -0.05, 0.05, h, 0.04, INK.woodDeep, "n");
    } else reveal(g, w, h, CAR.out - CAR.in, INK.wood);
  });
  // Between the windows a pilaster, under each of them a panel with the pattern.
  const middles = holes.map(({ x0, x1 }) => (x0 + x1) / 2).sort((p, q) => p - q);
  const edges = [-long / 2 + 0.12, ...middles.slice(1).map((u, i) => (u + middles[i]!) / 2), long / 2 - 0.12];
  for (const u of edges) {
    if (doors.some(({ x0, x1 }) => u > x0 - 0.15 && u < x1 + 0.15)) continue;
    f.box(u, CAR.sill + 0.21, 0.02, 0.13, high - CAR.sill - 0.25, 0.05, INK.bodyLight, "n");
    f.box(u, 1, 0.045, 0.045, 1.25, 0.02, INK.giltDark, "n");
  }
  if (high <= 2.6) return;
  for (let i = 0; i < edges.length - 1; i++) {
    const [from, to] = [edges[i]! + 0.13, edges[i + 1]! - 0.13];
    const cut = doors.find(({ x0, x1 }) => x1 > from && x0 < to);
    for (const [p, q] of cut ? [[from, cut.x0 - 0.12], [cut.x1 + 0.12, to]] : [[from, to]]) if (q! - p! > 0.5) decoPanel(f.in({ x: (p! + q!) / 2, y: 0.38 }), q! - p!, 0.74, i % 2 ? 0 : 1);
  }
}
/** The four sides of a hole in a wall, `deep` behind the frame's face. */
export function reveal(g: Brush, w: number, h: number, deep: number, one: Look): void {
  const [x, z] = [w / 2, -deep];
  g.quad([-x, 0, 0], [x, 0, 0], [x, 0, z], [-x, 0, z], one);
  g.quad([-x, h, z], [x, h, z], [x, h, 0], [-x, h, 0], one);
  g.quad([-x, 0, z], [-x, h, z], [-x, h, 0], [-x, 0, 0], one);
  g.quad([x, 0, 0], [x, h, 0], [x, h, z], [x, 0, z], one);
}
/** Mouldings around an opening whose lower edge lies at the frame's origin. */
export function windowFrame(g: Brush, w: number, h: number, one: Look, trim: Look, rim = 0.09): void {
  g.box(0, h, 0.03, w + rim * 2, rim, 0.06, one, "n");
  g.box(0, -rim, 0.05, w + rim * 2.6, rim, 0.1, one, "n");
  for (const x of [-1, 1]) {
    g.box(x * (w / 2 + rim / 2), 0, 0.03, rim, h, 0.06, one, "ntb");
    // Corners cut off, as in all windows of this train.
    const c = 0.2;
const cut: [Vec3, Vec3, Vec3] = [[x * (w / 2), h, 0.02], [x * (w / 2 - c), h, 0.02], [x * (w / 2), h - c, 0.02]];
    if (x > 0) g.tri(...cut, one);
    else g.tri(cut[0], cut[2], cut[1], one);
  }
  g.box(0, h + rim, 0.03, w * 0.5, 0.03, 0.05, trim, "n");
}

/** What the lower half of a wall is made of: its boards, the fields and rims of its panels, its posts; and whether mirrors hang between the windows. */
interface Dress {
  base: Look;
  field: Look;
  rim: Look;
  foot: Look;
  mirrors?: boolean;
}
const WOOD: Dress = { base: INK.wood, field: INK.woodDeep, rim: INK.woodLight, foot: INK.woodDeep };
export const SALOON: Dress = { base: INK.creamDeep, field: INK.green, rim: INK.gilt, foot: INK.woodDeep, mirrors: true };
/** The inside of a side wall: panels up to the windows, paper above, lamps between them and curtains. */
export function inside(b: Brush, plan: WallPlan, { drapes = true, lamps = true, paper = INK.paper, glass = true, dress = WOOD }: { drapes?: boolean | "half"; lamps?: boolean; paper?: Look; glass?: boolean; dress?: Dress } = {}): void {
  const { side, z0, z1 } = plan;
  const [long, z] = [z1 - z0, (z0 + z1) / 2];
  const f = inner(b, side, z);
  const holes = holesOf(plan, false);
  const [low, up] = [holes.map((hole) => ({ ...hole, y1: Math.min(hole.y1, 0.9) })).filter(({ y0, y1 }) => y1 > y0), holes.map((hole) => ({ ...hole, y0: Math.max(hole.y0, 0.9) }))];
  f.plate(-long / 2, long / 2, 0, 0.9, low, dress.base);
  f.plate(-long / 2, long / 2, 0.9, CAR.ceiling, up, paper);
  const middles = holes.filter(({ y0 }) => y0 > 0.5).map(({ x0, x1 }) => (x0 + x1) / 2).sort((p, q) => p - q);
  const free = (u: number, r: number): boolean => !low.some(({ x0, x1 }) => u + r > x0 && u - r < x1);
  for (const y of [[0, 0.14, 0.05, dress.foot], [0.86, 0.07, 0.08, dress.rim], [2.52, 0.05, 0.05, dress.rim]] as const) {
    const n = Math.ceil(long / 1);
    for (let i = 0; i < n; i++) {
      const u = -long / 2 + ((i + 0.5) * long) / n;
      if (y[0] > 1 || free(u, long / n / 2 - 0.02)) f.box(u, y[0], y[2] / 2, long / n, y[1], y[2], y[3], "new");
    }
  }
  const gaps = [-long / 2, ...middles, long / 2];
  for (let i = 0; i < gaps.length - 1; i++) {
    const u = i === 0 ? gaps[0]! + 0.2 : i === gaps.length - 2 ? gaps[i + 1]! - 0.2 : (gaps[i]! + gaps[i + 1]!) / 2;
    if (free(u, 0.3)) {
      const isBetween = i > 0 && i < gaps.length - 2;
      if (dress.mirrors && isBetween) mirror(f.in({ x: u, y: 1.72 }), 0.56, 1.34);
      else f.box(u, 0.14, 0.04, 0.16, CAR.ceiling - 0.14, 0.08, dress.base, "ntb");
      f.box(u, dress.mirrors ? 2.5 : 2.36, 0.06, 0.22, 0.16, 0.12, INK.gilt, "n");
      if (lamps && i > 0 && i < gaps.length - 2) sconce(f.in({ x: u, y: 2.06, z: 0.08 }), glass);
    }
  }
  for (const u of middles) {
    if (free(u, 0.7)) for (const x of [-0.42, 0.42]) panel(f.in({ x: u + x, y: 0.5 }), 0.7, 0.56, dress.field, dress.rim, 0.05);
  }
  for (const hole of holes) {
    if (hole.y0 < 0.5) continue;
    const [u, w, h] = [(hole.x0 + hole.x1) / 2, hole.x1 - hole.x0, hole.y1 - hole.y0];
    const g = f.in({ x: u, y: hole.y0 });
    windowFrame(g, w, h, dress.rim, INK.gilt, 0.07);
    // A pane let down by a hand's breadth, as on every train in summer.
    g.box(0, h * 0.72, -0.1, w, 0.045, 0.04, INK.woodDeep);
    if (!drapes) continue;
    if (drapes === "half") {
      halfCurtain(g.in({ z: 0.05 }), w + 0.06, h);
      continue;
    }
    g.bar([-w / 2 - 0.16, h + 0.13, 0.1], [w / 2 + 0.16, h + 0.13, 0.1], 0.02, INK.brass);
    for (const x of SIDES) curtain(g.in({ x: x * 0.02, y: -0.06, z: 0.02 }), x, w / 2 + 0.1, h + 0.17);
  }
}

/** A looking glass in a gilt frame with its corners cut, and two streaks of light across it. */
function mirror(f: Brush, w: number, h: number): void {
  const [x, y, c] = [w / 2, h / 2, 0.12];
  const edge: Flat[] = [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]];
  f.prism(edge, 0, 0.03, INK.mirror);
  f.band(edge, 0.07, INK.gilt, 0.045, true);
  for (const [u, wide] of [[-0.08, 0.05], [0.04, 0.025]] as const) f.band([[u - 0.13, -y * 0.55], [u + 0.13, y * 0.6]], wide, INK.mirrorLight, 0.034);
  f.slab(0, y + 0.02, 0.03, 0.2, 0.12, 0.05, 0.02, INK.gilt);
}

/** A ceiling with ribs and coves, seen from below. */
export function ceiling(b: Brush, z0: number, z1: number, ribs: readonly number[], field: Look = INK.ceiling, rib: Look = INK.ceilingRib, cove: Look = INK.paperLight): void {
  const [h, x] = [CAR.ceiling, CAR.in];
  b.quad([-x + 0.35, h, z0], [x - 0.35, h, z0], [x - 0.35, h, z1], [-x + 0.35, h, z1], field);
  for (const s of SIDES) {
    const [p, q]: [Vec3, Vec3] = [[s * x, h - 0.32, z0], [s * (x - 0.35), h, z0]];
    const [r, t]: [Vec3, Vec3] = [[s * (x - 0.35), h, z1], [s * x, h - 0.32, z1]];
    if (s > 0) b.quad(p, t, r, q, cove);
    else b.quad(q, r, t, p, cove);
    b.box(s * (x - 0.38), h - 0.05, (z0 + z1) / 2, 0.07, 0.05, z1 - z0, INK.gilt, "tns");
    b.box(s * 1.3, h - 0.04, (z0 + z1) / 2, 0.06, 0.04, z1 - z0, rib, "tns");
  }
  for (const z of ribs) {
    b.box(0, h - 0.07, z, x * 2 - 0.7, 0.07, 0.14, rib, "tew");
    for (const s of SIDES) b.in({ x: s * (x - 0.17), y: h - 0.2, z, roll: s * -0.74 }).box(0, 0, 0, 0.5, 0.05, 0.14, rib);
  }
}

/** The dining car's ceiling is painted, bay by bay between its ribs: a night with gilt stars in the middle, and green panels with a lozenge at either side. */
export function painted(b: Brush, z0: number, z1: number, ribs: readonly number[]): void {
  const next = random(907);
  const h = CAR.ceiling;
  const night = ["#2f3c6c", "#35457a", "#2b3565"].map((color, i) => look(color, 0, { id: 31 + i, map: LONG_STROKES }));
  const [green, greenLight] = [look("#3b6a5e", 0, { id: 41 }), look("#4c7f6e", 0, { id: 42, map: FINE_STROKES })];
  const [gilt, star, pale] = [{ ...INK.gilt, id: 43 }, look("#d9b777", 0, { id: 44, map: FINE_STROKES }), look("#9fb0d8", 0, { id: 45, map: FINE_STROKES })];
  /** A flat piece under the ceiling, its corners going round as one looks up at it. */
  const sheet = (x0: number, x1: number, a: number, c: number, down: number, one: Look): void => b.quad([x0, h - down, a], [x1, h - down, a], [x1, h - down, c], [x0, h - down, c], one);
  const frame = (x0: number, x1: number, a: number, c: number, wide: number, one: Look): void => {
    sheet(x0, x1, a, a + wide, 0.009, one);
    sheet(x0, x1, c - wide, c, 0.009, one);
    sheet(x0, x0 + wide, a, c, 0.009, one);
    sheet(x1 - wide, x1, a, c, 0.009, one);
  };
  const diamond = (x: number, z: number, u: number, v: number, down: number, one: Look): void => b.quad([x, h - down, z - v], [x + u, h - down, z], [x, h - down, z + v], [x - u, h - down, z], one);
  const cuts = [z0, ...ribs.filter((z) => z > z0 + 0.5 && z < z1 - 0.5), z1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, c] = [cuts[i]! + 0.24, cuts[i + 1]! - 0.24];
    sheet(-1.12, 1.12, a, c, 0.006, night[i % 3]!);
    frame(-1.12, 1.12, a, c, 0.055, gilt);
    // The Milky Way goes along all of the car, from bay to bay.
    for (let k = 0; k < 46; k++) {
      const z = a + 0.16 + next() * (c - a - 0.32);
      const x = k < 26 ? Math.sin(z * 0.55) * 0.45 + (next() - 0.5) * 0.5 : (next() - 0.5) * 1.9;
      const size = k % 9 === 0 ? 0.075 : 0.014 + next() * 0.02;
      const one = k % 3 ? star : pale;
      if (size < 0.05) diamond(x, z, size, size, 0.0085, one);
      else {
        diamond(x, z, size * 0.3, size, 0.0085, star);
        diamond(x, z, size, size * 0.3, 0.0088, star);
      }
    }
    for (const s of SIDES) {
      const [x0, x1] = s > 0 ? [1.5, 3.42] : [-3.42, -1.5];
      const x = (x0 + x1) / 2;
      sheet(x0, x1, a, c, 0.006, green);
      frame(x0, x1, a, c, 0.05, gilt);
      frame(x0 + 0.13, x1 - 0.13, a + 0.13, c - 0.13, 0.02, star);
      // Lozenges in a row, each with a small one in its heart.
      const n = Math.max(1, Math.round((c - a - 0.5) / 1.5));
      for (let k = 0; k < n; k++) {
        const z = a + 0.25 + ((k + 0.5) * (c - a - 0.5)) / n;
        const v = (c - a - 0.5) / n / 2 - 0.05;
        diamond(x, z, 0.66, v, 0.0075, gilt);
        diamond(x, z, 0.6, v - 0.075, 0.0085, greenLight);
        diamond(x, z, 0.2, v * 0.32, 0.0095, star);
      }
      for (const e of SIDES) for (let k = 0; k < 4; k++) {
        // A fan in each corner, as on the wagon's sides.
        const [cx, cz] = [x + e * ((x1 - x0) / 2 - 0.16), k < 2 ? a + 0.16 : c - 0.16];
        const t = 0.45 + (k % 2) * 0.65;
        const [dx, dz] = [-e * Math.cos(t), (k < 2 ? 1 : -1) * Math.sin(t)];
        const [px, pz] = [-dz * 0.014, dx * 0.014];
        b.sheet([cx + dx * 0.05 - px, h - 0.0095, cz + dz * 0.05 - pz], [cx + dx * 0.05 + px, h - 0.0095, cz + dz * 0.05 + pz], [cx + dx * 0.38 + px, h - 0.0095, cz + dz * 0.38 + pz], [cx + dx * 0.38 - px, h - 0.0095, cz + dz * 0.38 - pz], star);
      }
    }
    // Small lamps' glow has smoked the edges of the middle panel a little.
    for (const e of [a + 0.06, c - 0.18]) sheet(-1.06, 1.06, e, e + 0.12, 0.0072, look("#232c55", 0, { id: 46 }));
  }
}

/** The half width and height of the doorway in every wall across. */
export const DOOR = { half: 1.4, high: 2.5 } as const;
/** Each carriage closes with a wall of its own. */
export type Room = "cabin" | "van" | "saloon" | "goods";
/** A wall across the train with a doorway, seen from one side: `way` 1 looks forward along +z. */
export function endWall(b: Brush, z: number, way: Side, indoors: boolean, doorway = true, room: Room = "cabin"): void {
  const f = b.in({ z: z + way * 0.1, turn: way > 0 ? 0 : Math.PI });
  const [x, top] = indoors ? [CAR.in, CAR.ceiling] : [CAR.out, CAR.slope];
  const hole: Hole[] = doorway ? [{ x0: -DOOR.half, x1: DOOR.half, y0: -1, y1: DOOR.high }] : [];
  const between = (y0: number, y1: number, one: Look): void => f.plate(-x, x, y0, y1, hole, one);
  const planks = (y0: number, y1: number, tones: readonly Look[]): void => {
    const n = 22;
    for (let i = 0; i < n; i++) f.plate(-x + (i * 2 * x) / n, -x + ((i + 1) * 2 * x) / n - 0.012, y0, y1, hole, tones[(i * 5) % tones.length]!, i % 3 ? 0 : 0.012);
    f.plate(-x, x, y0, y1, hole, INK.ironDeep, -0.01);
  };
  const middle = (x + DOOR.half) / 2;
  if (indoors && room === "goods") {
    planks(0, top, [INK.planks, INK.planksDeep, INK.wood]);
    for (const y of [0, 1.24, 2.62]) for (const s of SIDES) f.box(s * middle, y, 0.05, x - DOOR.half, 0.15, 0.09, INK.wood, "n");
    for (const s of SIDES) {
      f.box(s * (x - 0.1), 0, 0.06, 0.2, top, 0.11, INK.wood, "n");
      for (const [y, h] of [[0.15, 1.1], [1.39, 1.24]] as const) f.in({ x: s * middle, y: y + h / 2, roll: s * Math.atan2(h, 2.1) }).box(0, -0.07, 0.035, Math.hypot(h, 2.1), 0.14, 0.06, INK.wood, "n");
      for (const y of [0.075, 1.315, 2.69]) for (const u of [DOOR.half + 0.32, x - 0.12]) f.in({ x: s * u, y, z: 0.1, nod: QUARTER }).lathe(0, 0, 0, [[0.045, 0], [0.03, 0.02], [0, 0.026]], INK.ironLight, 6);
    }
    // The rail on which the door rolls, an iron-bound lintel, tools on their nails and one hand lamp.
    f.box(0, DOOR.high + 0.13, 0.14, x * 2 - 0.3, 0.07, 0.05, INK.ironLight);
    for (const u of [-2.6, -1.4, 0, 1.4, 2.6]) f.box(u, DOOR.high + 0.05, 0.09, 0.07, 0.26, 0.12, INK.iron);
    const fork = f.in({ x: -2.35, y: 0.1, z: 0.14, roll: 0.16 });
    fork.bar([0, 0.5, 0], [0, 2.05, 0], 0.022, INK.woodLight, 5);
    for (const u of [-0.12, 0, 0.12]) fork.wire([[0, 0.52, 0], [u, 0.44, 0], [u * 1.15, 0.08, 0.03]], 0.012, INK.steel, 4);
    lantern(f.in({ x: 2.05, y: 1.42, z: 0.24 }));
    f.wire([[2.05, 1.98, 0.02], [2.05, 2.02, 0.2], [2.05, 1.94, 0.24]], 0.016, INK.ironLight, 4);
    f.wire(Array.from({ length: 11 }, (_, i): Vec3 => [3.15 + Math.sin(-2.4 + i * 0.48) * 0.13, 1.92 - Math.cos(-2.4 + i * 0.48) * 0.16, 0.08]), 0.024, INK.ironLight, 4);
  } else if (indoors && room === "van") {
    planks(0, top, [INK.wood, INK.woodDeep, INK.wood]);
    for (const s of SIDES) f.box(s * middle, 0, 0.04, x - DOOR.half, 0.16, 0.07, INK.woodDeep, "n");
    f.box(0, top - 0.16, 0.05, x * 2, 0.16, 0.12, INK.woodLight, "n");
    pigeonholes(f.in({ x: -middle - 0.05, y: 0.92 }), 2.1, 1.62);
    // Below them a counter flap with parcels, and on the other side the scale: a dial, a chain, and a case that nobody has come for.
    f.slab(-middle - 0.05, 0.8, 0.1, 2.2, 0.06, 0.2, 0.015, INK.woodLight, INK.brass);
    const scale = f.in({ x: middle - 0.1 });
    scale.slab(0, 1.5, 0.03, 0.9, 1.35, 0.05, 0.02, INK.woodDeep, INK.brass);
    const dial = scale.in({ y: 2.32, z: 0.06, nod: QUARTER });
    dial.lathe(0, 0, 0, [[0.36, 0], [0.36, 0.09], [0.31, 0.12]], INK.brass, 18);
    dial.lathe(0, 0.075, 0, [[0.32, 0], [0, 0.004]], look("#cfc6bd"), 18);
    for (let i = 0; i < 12; i++) scale.in({ y: 2.32, z: 0.145, roll: (i / 6) * Math.PI }).box(0, 0.22, 0, i % 3 ? 0.016 : 0.03, 0.07, 0.01, INK.ironDeep);
    scale.in({ y: 2.32, z: 0.155, roll: -2.1 }).box(0, -0.04, 0, 0.028, 0.29, 0.01, look("#8f3040"));
    scale.wire([[0, 1.97, 0.12], [0, 1.72, 0.14]], 0.02, INK.steel, 5);
    scale.wire([[-0.3, 1.36, 0.2], [0, 1.72, 0.14], [0.3, 1.36, 0.2]], 0.012, INK.steel, 4);
    suitcase(scale.in({ y: 0.9, z: 0.2 }), 0.72, 0.46, 0.2, 2);
    for (let i = 0; i < 5; i++) {
      const u = 0.62 + (i % 3) * 0.14;
      scale.lathe(u, 2.0 - Math.floor(i / 3) * 0.3, 0.05, [[0.018, 0], [0, 0.03]], INK.brass, 5);
      scale.wire([[u, 2 - Math.floor(i / 3) * 0.3, 0.06], [u, 1.86 - Math.floor(i / 3) * 0.3, 0.06], [u + 0.03, 1.86 - Math.floor(i / 3) * 0.3, 0.06]], 0.01, INK.brass, 4);
    }
  } else if (indoors && room === "saloon") {
    between(0, 0.9, INK.creamDeep);
    between(0.9, top, INK.cream);
    for (const s of SIDES) {
      for (const [y, h, one] of [[0.86, 0.07, INK.gilt], [2.62, 0.05, INK.gilt], [0, 0.14, INK.woodDeep]] as const) f.box(s * middle, y, 0.03, x - DOOR.half, h, 0.06, one, "n");
      f.box(s * (DOOR.half + 0.33), 0.14, 0.03, 0.16, 2.5, 0.06, INK.creamLight, "n");
      f.box(s * (x - 0.14), 0.14, 0.03, 0.16, 2.5, 0.06, INK.creamLight, "n");
    }
    f.box(0, top - 0.17, 0.06, x * 2, 0.17, 0.13, INK.creamLight, "n");
    f.box(0, top - 0.21, 0.05, x * 2, 0.04, 0.1, INK.gilt, "n");
    if (way < 0) galley(f, middle);
    else for (const s of SIDES) mirror(f.in({ x: s * middle, y: 1.75 }), 1.3, 1.36);
  } else if (indoors) {
    between(0, 0.9, INK.wood);
    between(0.9, top, INK.paper);
    for (const s of SIDES) {
      const u = s * middle;
      for (const du of [-0.62, 0.62]) panel(f.in({ x: u + du, y: 0.5 }), 1.05, 0.6, INK.woodDeep, INK.woodLight, 0.05);
      f.box(u, 0.86, 0.04, x - DOOR.half, 0.07, 0.08, INK.woodLight, "n");
      f.box(u, 2.52, 0.03, x - DOOR.half, 0.05, 0.05, INK.woodLight, "n");
      f.box(u, 0, 0.03, x - DOOR.half, 0.14, 0.05, INK.woodDeep, "n");
      // A picture in a heavy frame: a night like the one outside.
      const g = f.in({ x: u, y: 1.72 });
      g.slab(0, -0.52, 0.03, 1.5, 1.04, 0.05, 0.02, INK.gilt, INK.brass);
      g.quad([-0.65, -0.42, 0.062], [0.65, -0.42, 0.062], [0.65, 0.42, 0.062], [-0.65, 0.42, 0.062], INK.pane);
      g.band(Array.from({ length: 13 }, (_, i): Flat => [-0.6 + i * 0.1, -0.12 + 0.1 * Math.sin(i * 0.9 + s)]), 0.07, INK.velvetLight, 0.066);
      g.band(Array.from({ length: 12 }, (_, i): Flat => [0.28 * s + Math.cos(i * 0.75) * (0.2 - i * 0.014), 0.17 + Math.sin(i * 0.75) * (0.2 - i * 0.014)]), 0.035, INK.linenShade, 0.068);
    }
  } else if (room === "goods") {
    planks(CAR.sill, top, [look("#6e4058"), look("#543149"), look("#62394f")]);
    for (const s of SIDES) {
      f.box(s * (x - 0.09), CAR.sill, 0.05, 0.18, top - CAR.sill, 0.1, INK.iron, "n");
      for (const y of [CAR.sill, 1.1, 2.6]) f.box(s * middle, y, 0.05, x - DOOR.half, 0.13, 0.08, INK.iron, "n");
    }
  } else {
    between(CAR.sill, top, INK.body);
    for (const s of SIDES) {
      const u = s * middle;
      decoPanel(f.in({ x: u, y: 1.95 }), 2.3, 1.3, 1);
      decoPanel(f.in({ x: u, y: 0.62 }), 2.3, 1, 0);
      f.box(s * (x - 0.09), CAR.sill, 0.05, 0.18, top - CAR.sill, 0.1, INK.edge, "n");
      f.box(u, CAR.sill, 0.05, x - DOOR.half, 0.16, 0.1, INK.edge, "n");
    }
    if (!doorway) decoPanel(f.in({ y: 1.4 }), 2.5, 2.4, 1);
  }
  if (!doorway) return;
  const [frame, trim] = room === "goods" ? [INK.wood, INK.iron] : room === "van" ? [INK.woodLight, INK.iron] : !indoors ? [INK.edge, INK.gilt] : room === "saloon" ? [INK.creamLight, INK.gilt] : [INK.woodLight, INK.gilt];
  for (const s of SIDES) {
    f.box(s * (DOOR.half + 0.07), indoors ? 0 : CAR.sill, 0.05, 0.16, DOOR.high - (indoors ? 0 : CAR.sill), 0.1, frame, "n");
    f.box(s * (DOOR.half + 0.07), DOOR.high - 0.1, 0.07, 0.22, 0.12, 0.14, trim, "n");
    f.quad(...((s > 0 ? [[DOOR.half, 0, 0], [DOOR.half, DOOR.high, 0], [DOOR.half, DOOR.high, -0.1], [DOOR.half, 0, -0.1]] : [[-DOOR.half, 0, -0.1], [-DOOR.half, DOOR.high, -0.1], [-DOOR.half, DOOR.high, 0], [-DOOR.half, 0, 0]]) as [Vec3, Vec3, Vec3, Vec3]), frame);
  }
  f.box(0, DOOR.high, 0.05, DOOR.half * 2 + 0.36, 0.12, 0.1, frame, "n");
  f.quad([-DOOR.half, DOOR.high, -0.1], [DOOR.half, DOOR.high, -0.1], [DOOR.half, DOOR.high, 0], [-DOOR.half, DOOR.high, 0], frame);
  if (room !== "goods" && room !== "van") deco(f.in({ y: DOOR.high + 0.33 }), 2.6, 0.26, trim, 0, 0.03);
}
/** A lamp to carry: iron cage, glass, a ring to hold it by. Its foot stands at the origin. */
export function lantern(b: Brush): void {
  b.lathe(0, 0, 0, [[0.11, 0], [0.12, 0.05], [0.08, 0.08]], INK.iron, 8);
  b.lathe(0, 0.08, 0, [[0.07, 0], [0.095, 0.1], [0.07, 0.2]], INK.lamp, 8);
  b.lathe(0, 0.28, 0, [[0.11, 0], [0.06, 0.07], [0.03, 0.11], [0, 0.12]], INK.iron, 8);
  for (let i = 0; i < 4; i++) b.bar([Math.cos(i * QUARTER) * 0.105, 0.06, Math.sin(i * QUARTER) * 0.105], [Math.cos(i * QUARTER) * 0.105, 0.29, Math.sin(i * QUARTER) * 0.105], 0.009, INK.iron, 4);
  b.wire([[-0.1, 0.28, 0], [-0.08, 0.46, 0], [0, 0.53, 0], [0.08, 0.46, 0], [0.1, 0.28, 0]], 0.01, INK.ironLight, 4);
}
/** Rows of small holes full of letters and parcels, a strip of brass under each row. The frame's origin is the middle of its foot. */
export function pigeonholes(b: Brush, w: number, h: number): void {
  const [nx, ny] = [6, 4];
  b.box(0, 0, 0.02, w, h, 0.04, look("#2f2230"), "n");
  for (let i = 0; i <= nx; i++) b.box(-w / 2 + (i * w) / nx, 0, 0.13, 0.035, h, 0.26, INK.woodLight, "n");
  for (let j = 0; j <= ny; j++) b.box(0, (j * h) / ny - 0.017, 0.135, w + 0.06, 0.035, 0.27, j === ny ? INK.wood : INK.woodLight, "n");
  const paper = ["#c9bda8", "#a98d6c", "#b7a7b0", "#8f7a62", "#93a0b8"].map((color) => look(color));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const k = (i * 7 + j * 5) % 9;
    const g = b.in({ x: -w / 2 + ((i + 0.5) * w) / nx, y: (j * h) / ny + 0.02, z: 0.13 });
    if (k === 4) continue;
    if (k % 3 === 0) {
      g.slab(0, 0, 0, 0.24, 0.16 + 0.03 * (k % 4), 0.2, 0.015, paper[1 + (k % 2) * 2]!, paper[0]!);
      g.box(0, 0, 0.004, 0.02, 0.17 + 0.03 * (k % 4), 0.2, look("#8f3040"));
    } else for (let n = 0; n < 4; n++) g.in({ x: -0.09 + n * 0.055, roll: 0.12 - 0.05 * ((n + k) % 4) }).box(0, 0, 0, 0.018, 0.2 + 0.035 * ((n + k) % 3), 0.2, paper[(n + k) % 5]!);
  }
}
/** The end of the dining room: a hatch to the kitchen with its lamp on, and a sideboard under it and across from it, as wide as the wall beside the door. */
export const SIDEBOARD = { hw: 1.12, hd: 0.24, high: 0.95 } as const;
function galley(f: Brush, middle: number): void {
  for (const s of SIDES) {
    const g = f.in({ x: s * (middle + 0.08), z: 0.23 });
    const w = SIDEBOARD.hw * 2;
    g.slab(0, 0.08, 0, w, SIDEBOARD.high - 0.14, SIDEBOARD.hd * 2 - 0.02, 0.02, INK.woodDeep, INK.wood);
    g.slab(0, SIDEBOARD.high - 0.06, 0.005, w + 0.06, 0.06, SIDEBOARD.hd * 2 + 0.03, 0.015, INK.woodLight, INK.brass);
    for (const u of [-0.74, 0, 0.74]) {
      panel(g.in({ x: u, y: 0.42, z: 0.235 }), 0.68, 0.56, INK.wood, INK.gilt, 0.035);
      g.lathe(u + 0.26, 0.42, 0.25, [[0, 0], [0.025, 0.02], [0, 0.045]], INK.brass, 6);
    }
    for (const u of [-1, 1]) g.box(u * (w / 2 - 0.06), 0, 0.17, 0.08, 0.1, 0.08, INK.woodDeep);
  }
  // To his left the hatch: light, pans on their hooks, a shelf of plates, a shutter half let down, a bell to strike.
  const g = f.in({ x: -(middle + 0.08), y: 1.02 });
  const [w, h] = [1.7, 1.06];
  g.quad([-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02], shine("#d98a4c", 0.95));
  g.quad([-w / 2, 0, 0.024], [w / 2, 0, 0.024], [w / 2, 0.3, 0.024], [-w / 2, 0.3, 0.024], shine("#a85a34", 0.8));
  for (let i = 0; i < 4; i++) {
    const u = -0.6 + i * 0.36;
    g.bar([u, 0.84, 0.05], [u, 0.66, 0.05], 0.008, INK.ironDeep, 3);
    g.in({ x: u, y: 0.55 - (i % 2) * 0.04, z: 0.05, nod: QUARTER }).lathe(0, 0, 0, [[0.09 + (i % 3) * 0.025, 0], [0.08 + (i % 3) * 0.025, 0.04], [0, 0.05]], i % 2 ? INK.brass : INK.ironDeep, 10);
  }
  g.box(0.35, 0.3, 0.05, 0.9, 0.025, 0.05, INK.woodDeep);
  for (let i = 0; i < 6; i++) g.box(0, 0.74 + i * 0.055, 0.06 + (i % 2) * 0.008, w, 0.05, 0.03, i % 2 ? INK.green : INK.greenLight, "n");
  windowFrame(g, w, h, INK.creamLight, INK.gilt, 0.1);
  g.slab(0, -0.05, 0.14, w + 0.3, 0.05, 0.28, 0.012, INK.woodLight, INK.brass);
  for (const [u, n] of [[-0.55, 5], [0.05, 3]] as const) for (let i = 0; i < n; i++) plate(g.in({ x: u, y: 0.004 + i * 0.022, z: 0.15 }), 0.13);
  g.lathe(0.5, 0, 0.17, [[0.07, 0], [0.065, 0.02], [0.05, 0.055], [0.012, 0.07], [0.012, 0.09], [0, 0.092]], INK.brass, 10);
  // To his right bottles in two rows before a mirror, and plates that stand on edge.
  const r = f.in({ x: middle + 0.08, y: SIDEBOARD.high });
  mirror(r.in({ y: 0.88 }), 1.9, 1.24);
  r.slab(0, 0.62, 0.12, 1.96, 0.035, 0.2, 0.01, INK.woodLight, INK.brass);
  for (let i = 0; i < 9; i++) bottle(r.in({ x: -0.8 + i * 0.2, y: 0.655, z: 0.1 + (i % 2) * 0.04 }), i, 0.8);
  for (let i = 0; i < 5; i++) bottle(r.in({ x: -0.84 + i * 0.19, z: 0.22 + (i % 2) * 0.07 }), i + 4, 1);
  for (let i = 0; i < 3; i++) plate(r.in({ x: 0.34 + i * 0.25, y: 0.17, z: 0.15, nod: 1.32 }), 0.16);
}
/** One leaf of a sliding door, 1.4 m wide, its middle at the frame's origin; the same from both sides. `lit`: its glass shines from the room behind it. */
export function doorLeaf(b: Brush, side: Side, room: Room = "cabin", lit = true): void {
  const w = DOOR.half;
  const wood = room === "saloon" ? INK.creamLight : INK.wood;
  b.box(0, 0, 0, w, DOOR.high, 0.09, room === "goods" ? INK.ironDeep : wood);
  for (const turn of [0, Math.PI]) {
    const f = b.in({ turn }).in({ z: 0.045 });
    const s = turn ? -side : side;
    if (room === "goods") {
      for (let i = 0; i < 5; i++) f.box(-w / 2 + (i + 0.5) * (w / 5), 0.01, 0.01, w / 5 - 0.014, DOOR.high - 0.02, 0.03, i % 2 ? INK.planks : INK.wood, "nb");
      const long = Math.hypot(w - 0.1, 1.86);
      f.in({ y: 1.24, roll: s * Math.atan2(1.86, w - 0.1) }).box(0, -0.07, 0.035, long, 0.14, 0.05, INK.woodLight, "n");
      for (const y of [0.14, 1.17, 2.2]) {
        f.box(0, y, 0.045, w, 0.15, 0.05, INK.iron, "n");
        for (const u of [-0.56, -0.2, 0.2, 0.56]) f.in({ x: u, y: y + 0.075, z: 0.07, nod: QUARTER }).lathe(0, 0, 0, [[0.035, 0], [0.022, 0.018], [0, 0.022]], INK.steel, 6);
      }
      f.wire(Array.from({ length: 10 }, (_, i): Vec3 => [-s * (w / 2 - 0.17) + Math.cos((i / 9) * Math.PI * 2) * 0.075, 1.02 + Math.sin((i / 9) * Math.PI * 2) * 0.09, 0.09]), 0.017, INK.ironLight, 4);
      continue;
    }
    if (room === "van") {
      // A guard's door: solid below, a small barred pane above, and a plate that boots have kicked.
      for (const u of [-0.31, 0.31]) panel(f.in({ x: u, y: 0.98 }), 0.58, 0.8, INK.woodDeep, INK.woodLight, 0.06);
      f.box(0, 0.06, 0.012, w - 0.12, 0.38, 0.02, INK.brass, "n");
      panel(f.in({ y: 1.94 }), 0.86, 0.72, INK.windowDim, INK.woodLight, 0.07);
      for (const u of [-0.2, 0, 0.2]) f.bar([u, 1.62, 0.03], [u, 2.27, 0.03], 0.017, INK.iron, 5);
    } else if (room === "saloon") {
      panel(f.in({ y: 0.55 }), w - 0.24, 0.8, INK.green, INK.gilt, 0.05);
      deco(f.in({ y: 0.55 }), w - 0.5, 0.52, INK.gilt, 1, 0.025);
      const oval = Array.from({ length: 16 }, (_, i): Flat => [Math.cos((i / 8) * Math.PI) * 0.42, 1.68 + Math.sin((i / 8) * Math.PI) * 0.56]);
      f.prism(oval, 0, 0.012, INK.mirror);
      f.band(oval, 0.07, INK.gilt, 0.03, true);
      f.band([[-0.22, 1.4], [0.08, 2]], 0.05, INK.mirrorLight, 0.02);
    } else {
      panel(f.in({ y: 0.52 }), w - 0.2, 0.8, INK.woodDeep, INK.woodLight);
      deco(f.in({ y: 0.52 }), w - 0.42, 0.56, INK.gilt, 1, 0.03);
      panel(f.in({ y: 1.65 }), w - 0.2, 1.24, lit ? INK.frost : look("#5a4c68"), INK.woodLight);
      deco(f.in({ y: 1.65 }), w - 0.4, 1.04, lit ? INK.frostLine : look("#77678a"), 1, 0.028);
    }
    f.slab(-s * (w / 2 - 0.09), 0.98, 0.02, 0.07, 0.34, 0.03, 0.01, INK.brass);
    f.wire([[-s * (w / 2 - 0.09), 1.05, 0.03], [-s * (w / 2 - 0.09), 1.07, 0.09], [-s * (w / 2 - 0.09), 1.23, 0.09], [-s * (w / 2 - 0.09), 1.25, 0.03]], 0.016, INK.brass);
  }
}

/** Blocks of parquet, laid crosswise by turns, with a border of darker wood. */
export function parquet(b: Brush, z0: number, z1: number, half: number): void {
  const [nx, nz] = [8, Math.round((z1 - z0) / 1)];
  const [w, d] = [(half * 2) / nx, (z1 - z0) / nz];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [x, z] = [-half + i * w, z0 + j * d];
    const isEdge = i === 0 || i === nx - 1;
    for (let k = 0; k < 2; k++) {
      const one = isEdge ? INK.woodDeep : (i + j + k) % 2 ? INK.parquet : INK.parquetDeep;
      if ((i + j) % 2) b.quad([x + (k * w) / 2, 0, z + d], [x + ((k + 1) * w) / 2, 0, z + d], [x + ((k + 1) * w) / 2, 0, z], [x + (k * w) / 2, 0, z], one);
      else b.quad([x, 0, z + ((k + 1) * d) / 2], [x + w, 0, z + ((k + 1) * d) / 2], [x + w, 0, z + (k * d) / 2], [x, 0, z + (k * d) / 2], one);
    }
  }
}
/** Planks laid along the train. */
export function plankFloor(b: Brush, z0: number, z1: number, half: number, one: Look = INK.planks, other: Look = INK.planksDeep, y = 0): void {
  const n = Math.round((half * 2) / 0.5);
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-half + (i * 2 * half) / n, -half + ((i + 1) * 2 * half) / n];
    b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], i % 2 ? one : other);
  }
}
/** A runner of carpet with a border. */
export function carpet(b: Brush, z0: number, z1: number, half: number, field: Look = INK.carpet, edge: Look = INK.carpetEdge): void {
  b.quad([-half, 0.012, z1], [half, 0.012, z1], [half, 0.012, z0], [-half, 0.012, z0], field);
  const f = b.in({ y: 0.004, z: (z0 + z1) / 2, nod: -QUARTER });
  const long = z1 - z0;
  f.band([[-half + 0.12, -long / 2 + 0.12], [half - 0.12, -long / 2 + 0.12], [half - 0.12, long / 2 - 0.12], [-half + 0.12, long / 2 - 0.12]], 0.07, edge, 0.014, true);
  const n = Math.round(long / 2.4);
  for (let i = 0; i < n; i++) f.in({ y: -long / 2 + ((i + 0.5) * long) / n }).band([[-0.42, 0], [0, -0.42], [0.42, 0], [0, 0.42]], 0.05, edge, 0.014, true);
}

// ---------- Roofs ----------

const TAR = look("#3a2c44", Skin.wood, { map: LONG_STROKES });
const LEAD = [look("#86788f", Skin.stone, { map: FINE_STROKES }), look("#746981", Skin.stone, { map: FINE_STROKES })] as const;
const PLANKS = ["#7a6070", "#6b5464", "#87697a", "#5f4b5d", "#7f6a68", "#705a72"].map((color) => look(color, Skin.wood, { map: LONG_STROKES }));
/** The deck of a roof one runs on: narrow boards over tar, caulked and laid in lengths, held down by bands of lead with rivets, and sheets of lead along the edges. */
function boards(top: Brush, long: number, cuts: readonly Hole[]): void {
  const next = random(Math.round(long * 97));
  const [x, h, edge] = [CAR.in, long / 2, 0.62];
  const clear = (x0: number, x1: number, y0: number, y1: number): boolean => !cuts.some((cut) => x1 > cut.x0 && x0 < cut.x1 && y1 > cut.y0 && y0 < cut.y1);
  top.plate(-x, x, -h, h, cuts, TAR);
  const id = (k: number): number => 1 + ((k * 37) % 253);
  const n = 18;
  const wide = ((x - edge) * 2) / n;
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-x + edge + i * wide + 0.014, -x + edge + (i + 1) * wide - 0.014];
    for (let y = -h - next() * 2; y < h; ) {
      const to = y + 2.4 + next() * 2.2;
      const [y0, y1] = [Math.max(-h, y), Math.min(h, to - 0.03)];
      const one = PLANKS[Math.floor(next() * PLANKS.length)]!;
      if (y1 - y0 > 0.1) top.plate(x0, x1, y0, y1, cuts.filter((cut) => cut.x0 < x1 && cut.x1 > x0 && cut.y0 < y1 && cut.y1 > y0).map((cut) => ({ x0: Math.max(x0, cut.x0), x1: Math.min(x1, cut.x1), y0: Math.max(y0, cut.y0), y1: Math.min(y1, cut.y1) })), { ...one, id: id(i * 7 + Math.round(y * 3) + 90) }, 0.004);
      y = to;
    }
  }
  const sheets = Math.max(1, Math.round(long / 1.6));
  for (const s of SIDES) for (let i = 0; i < sheets; i++) {
    const [y0, y1] = [-h + (i * long) / sheets + 0.012, -h + ((i + 1) * long) / sheets - 0.012];
    const [a, b_] = s > 0 ? [x - edge + 0.02, x] : [-x, -x + edge - 0.02];
    top.plate(a, b_, y0, y1, [], { ...LEAD[(i + (s > 0 ? 1 : 0)) % 2]!, id: id(i + 140) }, 0.006);
  }
  // Bands across it, and the rivets that hold them.
  const bands = Math.max(1, Math.round(long / 4.8));
  for (let i = 0; i <= bands; i++) {
    const y = Math.min(h - 0.12, Math.max(-h + 0.12, -h + (i * long) / bands));
    for (let k = 0; k < 8; k++) {
      const [x0, x1] = [-x + k, -x + k + 1];
      if (!clear(x0, x1, y - 0.1, y + 0.1)) continue;
      top.plate(x0, x1, y - 0.1, y + 0.1, [], { ...LEAD[0], id: id(i + 60) }, 0.009);
      for (const u of [0.2, 0.7]) top.plate(x0 + u - 0.025, x0 + u + 0.025, y - 0.025, y + 0.025, [], { ...INK.gilt, id: 77 }, 0.0105);
    }
  }
}
/** A roof to run on: flat between ±4 m, planed off to its eaves on all sides that show. */
export function roofDeck(b: Brush, z0: number, z1: number, { holes = [], back = true, front = true, pattern = true }: { holes?: readonly { x: number; z0: number; z1: number; half: number }[]; back?: boolean; front?: boolean; pattern?: boolean } = {}): void {
  const [x, y, e, s, l] = [CAR.in, CAR.roof, CAR.eaves, CAR.slope, CAR.fascia];
  const [zc, long] = [(z0 + z1) / 2, z1 - z0];
  const top = b.in({ y, z: zc, nod: -QUARTER });
  // Boards along the train, in three tones.
  const cuts = holes.map((hole): Hole => ({ x0: hole.x - hole.half, x1: hole.x + hole.half, y0: zc - hole.z1, y1: zc - hole.z0 }));
  if (pattern) boards(top, long, cuts);
  else {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-x + (i * 2 * x) / n, -x + ((i + 1) * 2 * x) / n];
      top.plate(x0, x1, -long / 2, long / 2, cuts, i === 0 || i === n - 1 ? INK.roofLight : i % 2 ? INK.roof : INK.roofDeep);
    }
  }
  const [zb, zf] = [back ? z0 - 0.42 : z0, front ? z1 + 0.42 : z1];
  for (const side of SIDES) {
    const quad = (a: Vec3, c: Vec3, d: Vec3, f: Vec3, one: Look): void => (side > 0 ? b.quad(a, c, d, f, one) : b.quad(f, d, c, a, one));
    quad([side * x, y, z1], [side * e, s, zf], [side * e, s, zb], [side * x, y, z0], INK.roofLight);
    quad([side * e, s, zf], [side * e, l, zf], [side * e, l, zb], [side * e, s, zb], INK.edge);
    quad([side * e, l, zf], [side * CAR.out, l, zf], [side * CAR.out, l, zb], [side * e, l, zb], INK.bodyDeep);
    const m = Math.max(1, Math.round(long / 3.2));
    for (let i = 0; i < m; i++) {
      const g = b.in({ x: side * ((x + e) / 2), y: (y + s) / 2, z: z0 + ((i + 0.5) * long) / m, turn: side * QUARTER, nod: -Math.PI / 4 });
      deco(g, long / m - 0.3, 0.56, INK.gilt, i % 2 ? 1 : 0, 0.045);
    }
    b.bar([side * x, y, z0], [side * x, y, z1], 0.035, INK.edge, 6);
    if (!pattern) continue;
    // Ventilators on the slope, beyond where one walks: a brass cowl on a foot, turned against the wind.
    for (let i = 0; i < m; i += 2) {
      const [vx, vz] = [side * 4.34, z0 + ((i + 1) * long) / m];
      b.lathe(vx, 3.1, vz, [[0.17, 0], [0.12, 0.2], [0.12, 0.42]], INK.iron, 10);
      b.lathe(vx, 3.52, vz, [[0.12, 0], [0.21, 0.05], [0.21, 0.13], [0.13, 0.2], [0, 0.23]], INK.brass, 12);
    }
  }
  for (const [there, z, zz, way] of [[back, z0, zb, -1], [front, z1, zf, 1]] as const) {
    if (!there) continue;
    const quad = (a: Vec3, c: Vec3, d: Vec3, f: Vec3, one: Look): void => (way > 0 ? b.quad(a, c, d, f, one) : b.quad(f, d, c, a, one));
    quad([-x, y, z], [-e, s, zz], [e, s, zz], [x, y, z], INK.roofLight);
    quad([-e, s, zz], [-e, l, zz], [e, l, zz], [e, s, zz], INK.edge);
    quad([-e, l, zz], [-e, l, z], [e, l, z], [e, l, zz], INK.bodyDeep);
    b.bar([-x, y, z], [x, y, z], 0.035, INK.edge, 6);
    deco(b.in({ y: (y + s) / 2, z: (z + zz) / 2, turn: way > 0 ? 0 : Math.PI, nod: -0.918 }), 7.4, 0.5, INK.gilt, 0, 0.045);
  }
  if (!pattern) return;
  // The pattern lies flush in the boards: a border, corners, and a chain down the middle, which leads forward.
  const [w, h] = [x - 0.3, long / 2 - 0.3];
  top.band([[-w, -h], [w, -h], [w, h], [-w, h]], 0.07, INK.giltDark, 0.012, true);
  top.band([[-w + 0.2, -h + 0.2], [w - 0.2, -h + 0.2], [w - 0.2, h - 0.2], [-w + 0.2, h - 0.2]], 0.03, INK.giltDark, 0.012, true);
  // Along both edges the pattern of the walls goes on, between the skylights.
  const bays = Math.max(1, Math.round(long / 5));
  for (const sx of SIDES) for (let i = 0; i < bays; i++) for (const s_ of SIDES) {
    const v = -h + ((i + 0.5 + s_ * 0.26) * h * 2) / bays;
    deco(top.in({ x: sx * 3.36, y: v, roll: sx * QUARTER }), (h * 2) / bays * 0.4, 0.46, INK.giltDark, 0, 0.045);
  }
  const clear = (u: number, v: number, r: number): boolean => !cuts.some((cut) => u + r > cut.x0 && u - r < cut.x1 && v + r > cut.y0 && v - r < cut.y1);
  for (const sx of SIDES) for (const sy of SIDES) {
    if (!clear(sx * (w - 0.9), sy * (h - 0.9), 0.8)) continue;
    top.band([[sx * (w - 1.9), sy * (h - 0.3)], [sx * (w - 0.3), sy * (h - 0.3)], [sx * (w - 0.3), sy * (h - 1.9)]], 0.05, INK.giltDark);
    top.band([[sx * (w - 1.5), sy * (h - 0.5)], [sx * (w - 0.5), sy * (h - 0.5)], [sx * (w - 0.5), sy * (h - 1.5)]], 0.05, INK.giltDark, 0.012, true);
  }
  const m = Math.max(1, Math.round((long - 3) / 3.4));
  for (let i = 0; i < m; i++) {
    const v = -h + 1.6 + ((i + 0.5) * (long - 3.8)) / m;
    if (!clear(0, v, 0.9)) continue;
    const g = top.in({ y: v });
    // v runs against the train, so the points of the chevrons look forward.
    g.band([[-1.15, 0.45], [0, -0.75], [1.15, 0.45]], 0.07, INK.giltDark);
    g.band([[-0.72, 0.52], [0, -0.22], [0.72, 0.52]], 0.05, INK.giltDark, 0.012, true);
    for (const s_ of SIDES) if (clear(s_ * 2.4, v, 0.8)) g.in({ x: s_ * 2.35 }).band([[-0.55, 0], [0, -0.55], [0.55, 0], [0, 0.55]], 0.05, INK.giltDark, 0.012, true);
  }
}
/** A lantern along the ridge of a roof that nobody runs on: small panes on both sides, lit from below. */
export function ridge(b: Brush, z0: number, z1: number, lit: (i: number) => Look): void {
  const [w, y, h] = [1.35, CAR.roof, 0.62];
  const zc = (z0 + z1) / 2;
  b.prism([[w, y], [w, y + h], [w - 0.35, y + h + 0.22], [-w + 0.35, y + h + 0.22], [-w, y + h], [-w, y]], z0, z1, INK.roof, true, true);
  const n = Math.round((z1 - z0) / 1.5);
  for (const side of SIDES) {
    const f = b.in({ x: side * w, y, z: zc, turn: side * QUARTER });
    for (let i = 0; i < n; i++) {
      const g = f.in({ x: -(z1 - z0) / 2 + ((i + 0.5) * (z1 - z0)) / n, y: 0.16 });
      g.box(0, 0, 0.01, 0.95, 0.34, 0.02, lit(i), "nb");
      g.box(0, 0.32, 0.03, 1.05, 0.05, 0.06, INK.edge, "n");
      g.box(0, -0.04, 0.03, 1.05, 0.05, 0.06, INK.edge, "n");
      for (const x of [-0.5, 0, 0.5]) g.box(x, 0, 0.02, 0.05, 0.33, 0.05, INK.edge, "n");
    }
    b.bar([side * (w + 0.03), y + h, z0], [side * (w + 0.03), y + h, z1], 0.04, INK.edge, 5);
  }
  for (let z = z0 + 2.2; z < z1 - 1; z += 4.4) b.lathe(0, y + h + 0.2, z, [[0.11, 0], [0.09, 0.2], [0.24, 0.24], [0.2, 0.34], [0, 0.42]], INK.ironLight, 8);
}

// ---------- Below ----------

/** Frame, wheels, springs and buffers. Behind `closed` there is no plate, so that whoever looks through a broken floor sees the line. */
export function underframe(b: Brush, z0: number, z1: number, half: number = CAR.out - 0.15, closed = z0): void {
  const long = z1 - z0;
  const zc = (z0 + z1) / 2;
  b.box(0, CAR.sill - 0.22, (closed + z1) / 2, half * 2, 0.24, z1 - closed, INK.ironDeep);
  for (const side of SIDES) {
    b.box(side * half, CAR.sill - 0.34, zc, 0.14, 0.32, long, INK.iron);
    const g = b.in({ x: side * (half + 0.02), z: zc, turn: side * QUARTER });
    if (long > 12) {
      g.wire([[-long * 0.3, CAR.sill - 0.3, 0], [-long * 0.16, CAR.rail + 0.35, 0], [long * 0.16, CAR.rail + 0.35, 0], [long * 0.3, CAR.sill - 0.3, 0]], 0.035, INK.ironLight);
      for (const x of [-0.08, 0.1]) g.slab(long * x, CAR.rail + 0.42, -0.35, 1.7, 0.55, 0.6, 0.05, INK.iron, INK.ironLight);
    }
    for (const z of long > 8 ? [-long / 2 + 2.4, long / 2 - 2.4] : [0]) {
      for (const dz of [-0.95, 0.95]) {
        const wheel = g.in({ x: z + dz, y: CAR.rail + 0.44, z: -0.5, nod: QUARTER });
        wheel.lathe(0, 0, 0, [[0.44, -0.06], [0.44, 0.08], [0.36, 0.1], [0.34, 0.05], [0.12, 0.05], [0.1, 0.16], [0, 0.17]], INK.ironLight, 16);
      }
      g.slab(z, CAR.rail + 0.36, -0.34, 2.6, 0.2, 0.14, 0.03, INK.iron, INK.ironLight);
      for (const dz of [-0.35, 0, 0.35]) g.lathe(z + dz, CAR.rail + 0.5, -0.36, [[0.08, 0], [0.12, 0.05], [0.08, 0.1], [0.12, 0.16], [0.08, 0.22], [0.12, 0.28], [0.08, 0.34]], INK.steel, 7);
    }
  }
  for (const [z, way] of [[z0, -1], [z1, 1]] as const) {
    for (const side of SIDES) b.in({ x: side * 1.9, y: CAR.sill - 0.2, z, nod: way * QUARTER }).lathe(0, 0, 0, [[0.09, 0], [0.09, 0.34], [0.24, 0.36], [0.24, 0.42], [0, 0.46]], INK.ironLight, 10);
    b.box(0, CAR.sill - 0.2, z + way * 0.3, 0.2, 0.18, 0.6, INK.iron);
  }
}
/** Folds of leather around the way from one carriage into the next. */
export function bellows(b: Brush, z0: number, z1: number, half: number, high: number): void {
  const n = 7;
  const at = (i: number): [z: number, out: number] => [z0 + ((z1 - z0) * i) / n, i % 2 ? 0.16 : 0];
  for (let i = 0; i < n; i++) {
    const [[za, oa], [zb, ob]] = [at(i), at(i + 1)];
    const one = i % 2 ? INK.bodyDeep : INK.leather;
    for (const s of SIDES) {
      b.sheet([s * (half + oa), 0, za], [s * (half + ob), 0, zb], [s * (half + ob), high + ob, zb], [s * (half + oa), high + oa, za], one);
    }
    b.sheet([-(half + oa), high + oa, za], [half + oa, high + oa, za], [half + ob, high + ob, zb], [-(half + ob), high + ob, zb], one);
  }
  b.box(0, -0.12, (z0 + z1) / 2, half * 2 + 0.3, 0.12, z1 - z0, INK.ironLight);
  for (let i = 1; i < 8; i++) b.box(0, 0, z0 + ((z1 - z0) * i) / 8, half * 2, 0.012, 0.05, INK.iron);
}
/** A flat bridge between two roofs, with a low rail of chain at its sides; the bar lies beyond the floor. */
export function gangway(b: Brush, z0: number, z1: number, half: number, y: number): void {
  const zc = (z0 + z1) / 2;
  b.box(0, y - 0.09, zc, half * 2, 0.09, z1 - z0 + 0.5, INK.iron);
  for (let i = 0; i < 6; i++) b.box(0, y, z0 + ((i + 0.5) * (z1 - z0)) / 6, half * 2 - 0.1, 0.014, 0.07, INK.ironLight, "b");
  for (const s of SIDES) {
    b.box(s * (half + 0.03), y - 0.09, zc, 0.06, 0.14, z1 - z0 + 0.4, INK.giltDark);
    for (const z of [z0 - 0.1, z1 + 0.1]) b.lathe(s * (half + 0.12), y - 0.05, z, [[0.05, 0], [0.04, 0.8], [0.075, 0.86], [0, 0.95]], INK.ironLight, 7);
    b.wire(Array.from({ length: 7 }, (_, i): Vec3 => [s * (half + 0.12), y + 0.72 - 0.24 * Math.sin((i / 6) * Math.PI), z0 - 0.1 + ((z1 - z0 + 0.2) * i) / 6]), 0.022, INK.steel);
  }
}

/** Stairs in the open, along the train: from `y0` at z0 to `y1` at z1, with rails beyond their edges. */
export function stairs(b: Brush, z0: number, z1: number, y0: number, y1: number, half: number): void {
  const n = 28;
  const [dz, dy] = [(z1 - z0) / n, (y1 - y0) / n];
  for (let i = 0; i < n; i++) {
    const [z, y] = [z0 + (i + 0.5) * dz, y0 + (i + 0.5) * dy];
    b.box(0, y - 0.09, z, half * 2, 0.09, dz + 0.02, i % 2 ? INK.planks : INK.planksDeep);
    b.box(0, y - 0.03, z - (Math.sign(dy) * dz) / 2, half * 2, 0.034, 0.03, INK.brass);
  }
  const slope = Math.atan2(y1 - y0, z1 - z0);
  const long = Math.hypot(y1 - y0, z1 - z0);
  for (const s of SIDES) {
    const f = b.in({ x: s * (half + 0.07), y: (y0 + y1) / 2, z: (z0 + z1) / 2, nod: -slope });
    f.box(0, -0.3, 0, 0.1, 0.42, long, INK.body);
    f.box(0, 0.1, 0, 0.13, 0.04, long, INK.gilt);
    f.bar([0, 0.98, -long / 2], [0, 0.98, long / 2], 0.035, INK.brass, 6);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const [z, y] = [z0 + (z1 - z0) * t, y0 + (y1 - y0) * t];
      b.bar([s * (half + 0.07), y + 0.08, z], [s * (half + 0.07), y + 1.03 / Math.cos(slope) - 0.05, z], i % 8 === 0 ? 0.045 : 0.02, i % 8 === 0 ? INK.ironLight : INK.iron, 5);
    }
  }
}
