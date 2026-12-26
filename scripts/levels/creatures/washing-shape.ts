import { cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, scale, blend, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, type Part, ring, smooth } from "../../arena/creatures/rig";

/**
 * Washing as it hangs: a sheet, its head, two sleeves, three pegs and a piece of rope. Sizes in metres, from
 * `docs/campaign/reference/views/nightmare-washing/parts.json`. Every knot of the sheet is a bone of its own, so that
 * `washing-cloth.ts` can lay it into any shape; a corner between knots goes with the nearest.
 */

export const INK = {
  white: hex("#e3e9f0"), shade: hex("#b4bdd0"), deep: hex("#7f88a3"), stripe: hex("#a9bce0"), inside: hex("#6a708f"),
  red: hex("#c43a33"), pale: hex("#e6e1e0"), lining: hex("#8a1712"), cuff: hex("#a9adbb"),
  wood: hex("#b58a55"), bark: hex("#7a5632"), iron: hex("#767c88"), rope: hex("#ab9169"), turns: hex("#7b6646"),
  amber: hex("#ffb02e"), honey: hex("#c9761a"), hollow: hex("#26080b"), ember: hex("#ff4a22"),
} as const;

const noise = (n: number): number => {
  const v = Math.sin(n * 127.1 + 31.7) * 43758.5453;
  return v - Math.floor(v);
};
/** A value led through rows of [where, value, ...]. */
function row(rows: readonly (readonly number[])[], at: number, column: number): number {
  const i = rows.findIndex(([where]) => at <= where!);
  if (i === 0) return rows[0]![column]!;
  if (i < 0) return rows.at(-1)![column]!;
  const [a, b] = [rows[i - 1]!, rows[i]!];
  return lerp(a[column]!, b[column]!, (at - a[0]!) / (b[0]! - a[0]! || 1));
}

// ---------- The sheet ----------

/** [up, half as wide, back, front] */
const SHEET = [[0, 0.534, -0.511, 0.502], [0.25, 0.509, -0.512, 0.512], [0.45, 0.488, -0.488, 0.488], [0.6, 0.471, -0.474, 0.466], [0.8, 0.457, -0.445, 0.436], [1, 0.47, -0.411, 0.385], [1.2, 0.5, -0.38, 0.345], [1.45, 0.54, -0.327, 0.3], [1.62, 0.546, -0.235, 0.225], [1.75, 0.558, -0.11, 0.12], [1.84, 0.57, -0.02, 0.02]] as const;
/** Half as deep as the slits are open, from which the sleeves come. */
const SLIT = [[0, 0.09], [0.45, 0.05], [0.72, 0.012], [0.9, 0.085], [1.1, 0.1], [1.5, 0.08], [1.8, 0.01], [1.84, 0.006]] as const;
const TOP = [[-0.57, 1.838], [-0.4, 1.815], [-0.2, 1.768], [0, 1.758], [0.2, 1.768], [0.4, 1.815], [0.57, 1.838]] as const;
const HEM = [[-0.535, 0.007], [-0.44, 0.13], [-0.373, 0.24], [-0.28, 0.138], [-0.2, 0.186], [-0.097, 0.17], [-0.04, 0.3], [0, 0.16], [0.076, 0], [0.18, 0.09], [0.267, 0.23], [0.4, 0.15], [0.468, 0.13], [0.535, 0.007]] as const;
const HEM_BEHIND = [[-0.535, 0.06], [-0.47, 0.14], [-0.42, 0.01], [-0.26, 0.115], [-0.166, 0], [-0.028, 0.03], [0, 0.06], [0.15, 0.07], [0.27, 0.105], [0.433, 0.015], [0.47, 0.13], [0.535, 0.06]] as const;

/** Heights of its knots, from the rope down; the first follows the edge between the pegs, and the last carries the hem. */
export const ROWS = [1.84, 1.62, 1.36, 1.08, 0.78, 0.46, 0.13] as const;
export interface Column {
  /** Where it is across the sheet, -1 to 1, and on which side: 1 in front, -1 behind. */
  a: number;
  face: 1 | -1;
  /** How far its fold stands out. */
  fold: number;
  stripe: boolean;
}
const column = (face: 1 | -1) => ([a, fold]: readonly [number, number]): Column => ({ a, face, fold, stripe: Math.abs(a) < 1 });
/** Once round: over the front to its left, and back behind. */
export const COLUMNS: readonly Column[] = [
  ...([[-1, 0], [-0.8, -0.012], [-0.61, 0.022], [-0.43, -0.02], [-0.21, 0.024], [0.01, -0.016], [0.22, 0.02], [0.44, -0.024], [0.63, 0.02], [0.82, -0.012], [1, 0]] as const).map(column(1)),
  ...([[1, 0], [0.78, 0.018], [0.52, -0.022], [0.27, 0.02], [0, -0.018], [-0.25, 0.022], [-0.51, -0.018], [-0.77, 0.014], [-1, 0]] as const).map(column(-1)),
];
export const KNOTS = COLUMNS.length * ROWS.length;
export const knot = (c: number, r: number): number => r * COLUMNS.length + c;
/** The columns at the edges of the front and of the back. */
export const EDGE = { right: 0, left: 10, leftBehind: 11, rightBehind: 19 } as const;

/** A point of the sheet as it hangs: `a` across, at a height. */
function onSheet(a: number, face: 1 | -1, up: number, fold = 0): Vec3 {
  const wide = row(SHEET, up, 1);
  const deep = row(SHEET, up, face > 0 ? 3 : 2);
  const out = (1 - Math.abs(a) ** 2.4) ** (1 / 2.4);
  const slit = row(SLIT, up, 1);
  const pleat = fold * smooth(1.8, 0.7, up) * (1 + 0.8 * smooth(0.7, 0.1, up));
  const z = Math.abs(a) >= 1 ? face * slit : face * Math.max(slit * 0.8, Math.abs(deep) * out + pleat);
  return [a * wide, up, z];
}
const topAt = (x: number): number => row(TOP, x, 1);
/** Knots of one row do not lie at one height, or the folds would look like hoops. */
const heightOf = (c: number, r: number): number => ROWS[r]! + (r === 0 || r === ROWS.length - 1 || !COLUMNS[c]!.stripe ? 0 : (noise(c * 3.7 + r * 11.3) - 0.5) * (r === 1 ? 0.1 : 0.17));
export const REST: readonly Vec3[] = ROWS.flatMap((_, r) => COLUMNS.map(({ a, face, fold }, c): Vec3 => {
  const p = onSheet(a, face, heightOf(c, r), fold);
  return r === 0 ? [p[0], topAt(p[0]), face * 0.008] : p;
}));

/** Which bone each corner of a mesh goes with: corners that hang on nothing else follow the part's own. */
class Bound {
  private readonly bones = new Map<string, string>();
  private readonly key = (p: Vec3): string => p.map((v) => Math.round(v * 1e5)).join();
  tie(p: Vec3, bone: string): Vec3 {
    this.bones.set(this.key(p), bone);
    return p;
  }
  readonly bend = (p: Vec3): { bone: string; share: number } => {
    const bone = this.bones.get(this.key(p));
    if (bone === undefined) throw new Error(`A corner at ${p.join()} hangs on nothing`);
    return { bone, share: 1 };
  };
}
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const normalOf = (a: Vec3, b: Vec3, c: Vec3): Vec3 => norm(cross(sub(b, a), sub(c, a)));
/** Light as the pictures have it, laid on by facets: three clear values, and no two neighbours quite alike. */
const LIGHT = norm([-0.35, 0.5, 0.75]);
function shaded(n: Vec3, white: Rgb, seed: number, dark = 0): Rgb {
  const lit = 0.5 + 0.5 * (n[0] * LIGHT[0] + n[1] * LIGHT[1] + Math.max(n[2], -0.85 * n[2]) * LIGHT[2]) - dark + (noise(seed) - 0.5) * 0.16;
  const k = Math.max(0, Math.min(1, (lit - 0.28) / 0.6));
  const share = (c: Rgb): Rgb => [c[0] * white[0] / INK.white[0], c[1] * white[1] / INK.white[1], c[2] * white[2] / INK.white[2]];
  return k < 0.45 ? blend(share(INK.deep), share(INK.shade), k / 0.45) : blend(share(INK.shade), white, (k - 0.45) / 0.55);
}

/**
 * A facet of the sheet, lit half as the fold it is and half as the round body it lies on: at arm's length its folds are
 * there, and from afar only the stripes are stripes.
 */
function clothFacet(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, look: Look): void {
  const n = normalOf(a, b, c);
  if (!n.every(Number.isFinite)) return;
  const [x, z] = [(a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3];
  const round = norm([x * 0.8, 0.02, z || n[2] * 0.1]);
  const k = n[0] * round[0] + n[1] * round[1] + n[2] * round[2] < 0 ? -1 : 1;
  const soft = norm(plus(scale(n, 0.42), round, 0.58 * k));
  mesh.tri(a, b, c, soft, soft, soft, look);
}
const THICK = 0.011;
const STRIPE = 0.0125;
function sheet(): Part {
  const mesh = new PaintMesh();
  const bound = new Bound();
  const id = mesh.freshId();
  let seed = 0;
  const count = COLUMNS.length;
  /** A corner beside a column, to its next (1) or its last side (-1); without a stripe, on the column itself. */
  const beside = (c: number, r: number, side: 1 | -1): Vec3 => {
    const { a, face, fold, stripe } = COLUMNS[c]!;
    const rest = REST[knot(c, r)]!;
    if (!stripe) return rest;
    const up = heightOf(c, r);
    const p = onSheet(a + (side * face * STRIPE) / row(SHEET, up, 1), face, up, fold);
    return r === 0 ? [p[0], topAt(p[0]), face * 0.008] : p;
  };
  const inward = (p: Vec3, face: number, k = THICK): Vec3 => {
    const n = norm([p[0] * 0.9, 0, p[2] || face * 0.2]);
    return [p[0] - n[0] * k, p[1], p[2] - n[2] * k];
  };
  /** One facet of the cloth with its own back, tied corner by corner. */
  const cloth = (corners: readonly (readonly [Vec3, number])[], face: number, stripe: boolean, dark = 0): void => {
    const [p, q, s] = corners.map(([at]) => at) as [Vec3, Vec3, Vec3];
    const n = normalOf(p, q, s);
    if (!n.every(Number.isFinite) || Math.hypot(...cross(sub(q, p), sub(s, p))) < 1e-7) return;
    const look = (color: Rgb): Look => ({ color, id, map: FINE_STROKES });
    for (const [at, bone] of corners) {
      bound.tie(at, `k${bone}`);
      bound.tie(inward(at, face), `k${bone}`);
    }
    const body = norm([(p[0] + q[0] + s[0]) * 0.8, 0.05, p[2] + q[2] + s[2] || face]);
    clothFacet(mesh, p, q, s, look(shaded(norm(plus(scale(n, 0.45), body, 0.55)), stripe ? INK.stripe : INK.white, seed++, dark)));
    facet(mesh, inward(s, face), inward(q, face), inward(p, face), look(scale(INK.inside, 0.85 + 0.3 * noise(seed))));
  };
  const hemAt = (a: number, face: 1 | -1): number => row(face > 0 ? HEM : HEM_BEHIND, a * SHEET[0][1], 1);
  const hemPoint = (a: number, face: 1 | -1, fold: number): Vec3 => onSheet(a, face, Math.max(0.0, hemAt(a, face)), fold);
  for (let c = 0; c < count; c++) {
    const next = (c + 1) % count;
    const [one, two] = [COLUMNS[c]!, COLUMNS[next]!];
    const side = one.face !== two.face;
    for (let r = 0; r + 1 < ROWS.length; r++) {
      const [up, low] = [knot(c, r), knot(c, r + 1)];
      const [upNext, lowNext] = [knot(next, r), knot(next, r + 1)];
      const last = r + 2 === ROWS.length;
      // The stripe of this column.
      if (one.stripe) {
        const [a, b] = [beside(c, r, -1), beside(c, r, 1)];
        const [d, e] = last ? ([-1, 1] as const).map((s) => hemPoint(one.a + (s * one.face * STRIPE) / 0.52, one.face, one.fold)) as [Vec3, Vec3] : [beside(c, r + 1, -1), beside(c, r + 1, 1)];
        cloth([[d, low], [e, low], [b, up]], one.face, true);
        cloth([[d, low], [b, up], [a, up]], one.face, true);
      }
      if (side && r < 4) continue; // the slit
      const [a, b] = [beside(c, r, 1), beside(next, r, -1)];
      // Under the head the folds lie in its shade.
      const dark = !side && one.face > 0 && Math.abs(one.a + two.a) < 1 ? (r === 2 ? 0.16 : r === 1 ? 0.1 : 0) : 0;
      if (!last) {
        const [d, e] = [beside(c, r + 1, 1), beside(next, r + 1, -1)];
        // Which way a facet is cut follows the pull of the cloth: towards the pegs above, and any way below.
        const cut = r < 2 ? one.a + two.a < 0 === one.face > 0 : noise(c * 7 + r * 3) < 0.5;
        if (cut) {
          cloth([[d, low], [e, lowNext], [b, upNext]], one.face, false, dark);
          cloth([[d, low], [b, upNext], [a, up]], one.face, false, dark);
        } else {
          cloth([[d, low], [e, lowNext], [a, up]], one.face, false, dark);
          cloth([[e, lowNext], [b, upNext], [a, up]], one.face, false, dark);
        }
        continue;
      }
      // The torn hem: every tip and every notch of it is a corner.
      const edge: [Vec3, number][] = [];
      if (side) {
        const [p, q] = [hemPoint(one.a, one.face, 0), hemPoint(two.a, two.face, 0)];
        edge.push([p, low], [[(p[0] + q[0]) / 2, 0.17, (p[2] + q[2]) / 2], low], [q, lowNext]);
      } else {
        const [from, to] = [one.a + (one.stripe ? (one.face * STRIPE) / 0.52 : 0), two.a - (two.stripe ? (one.face * STRIPE) / 0.52 : 0)];
        const tips = (one.face > 0 ? HEM : [...HEM_BEHIND].reverse()).map(([x]) => x! / SHEET[0][1]).filter((t) => (t - from) * one.face > 0.02 && (to - t) * one.face > 0.02);
        for (const t of [from, ...tips, to]) {
          const k = (t - from) / (to - from);
          edge.push([hemPoint(t, one.face, lerp(one.fold, two.fold, k)), k < 0.5 ? low : lowNext]);
        }
      }
      const half = Math.floor(edge.length / 2);
      for (let i = 0; i + 1 < edge.length; i++) cloth([edge[i]!, edge[i + 1]!, i < half ? [a, up] : [b, upNext]], one.face, false);
      cloth([edge[half]!, [b, upNext], [a, up]], one.face, false);
    }
  }
  // Folds that run from its head to the pegs, broad on the head and gathered under the pegs: the weight of the head pulls them.
  const pull = (ends: readonly [Vec3, Vec3], tied: number, p: Vec3, q: Vec3, dark: number): void => {
    for (const end of ends) bound.tie(end, `k${tied}`);
    const back: Vec3 = plus(plus(p, sub(q, p), 0.5), [0, 0, -0.1]);
    for (const at of [p, q, back]) bound.tie(at, "pulls");
    const [high, low] = ends;
    const tile = (a: Vec3, b: Vec3, c: Vec3, front: boolean, d: number): void => {
      const n = normalOf(a, b, c);
      const [m, o, r] = (front ? n[2] < 0 : n[1] > 0) ? [b, a, c] : [a, b, c];
      facet(mesh, m, o, r, { color: shaded(normalOf(m, o, r), INK.white, seed++, d), id, map: FINE_STROKES });
    };
    tile(p, q, low, true, dark);
    tile(p, low, high, true, dark - 0.04);
    // Its shaded underside.
    tile(q, back, low, false, dark + 0.2);
  };
  for (const s of [-1, 1] as const) {
    const [peg, edge] = s < 0 ? [knot(1, 0), knot(1, 1)] : [knot(9, 0), knot(9, 1)];
    pull([plus(REST[peg]!, [s * 0.02, -0.012, 0.014]), plus(REST[peg]!, [s * 0.03, -0.04, 0.026])], peg, [s * 0.1, 1.755, 0.29], [s * 0.2, 1.545, 0.3], 0.02);
    pull([plus(REST[edge]!, [s * 0.03, 0.05, 0.012]), plus(REST[edge]!, [s * 0.028, 0.022, 0.016])], edge, [s * 0.2, 1.55, 0.3], [s * 0.188, 1.385, 0.32], 0.16);
  }
  // A thin body of cloth in the middle: nobody sees through its slits.
  const [front, behind] = [5, 15];
  for (let r = 0; r < 5; r++) {
    const inner = (c: number, n: number): Vec3 => {
      const p = REST[knot(c, n)]!;
      return bound.tie([0, p[1] - 0.004, p[2] * 0.9], `k${knot(c, n)}`);
    };
    const look: Look = { color: scale(INK.inside, 0.62), id, map: FINE_STROKES };
    mesh.twoSided(inner(front, r + 1), inner(behind, r + 1), inner(behind, r), inner(front, r), look);
  }
  return { bone: "body", mesh, bend: bound.bend };
}

// ---------- Its head ----------

/** [up, half as wide, back, front] */
const HEAD = [[1.252, 0.07, 0.31, 0.445], [1.285, 0.136, 0.22, 0.482], [1.345, 0.183, 0.15, 0.514], [1.415, 0.205, 0.1, 0.536], [1.535, 0.21, 0.08, 0.54], [1.62, 0.2, 0.08, 0.518], [1.7, 0.172, 0.08, 0.466], [1.755, 0.125, 0.1, 0.415], [1.782, 0.05, 0.18, 0.34]] as const;
/** The rings of the eyes: their corners stay where they are, those of the others lie half a facet further round and up or down. */
const [CHEEK, BROW] = [3, 4];
export const NECK: Vec3 = [0, 1.5, 0.12];
/** Headings round it: closer together in front, where the eyes are. */
const ROUND = [0, 0.68, 1.2, 1.75, 2.45, Math.PI, -2.45, -1.75, -1.2, -0.68] as const;
const headPoint = ([up, wide, back, front]: readonly number[], turn: number): Vec3 => {
  const [middle, deep] = [(back! + front!) / 2, (front! - back!) / 2];
  // Boxier than an egg: cloth over a brow and cheeks.
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const k = 1 / (Math.abs(s) ** 2.3 + Math.abs(c) ** 2.3) ** (1 / 2.3);
  return [s * k * wide!, up!, middle + c * k * deep];
};
/** The ember point deep in each eye: a bone of its own, for it grows until it fills the socket. */
export const eyeName = (side: 1 | -1): string => (side > 0 ? "eyeL" : "eyeR");
export function eyeAt(side: 1 | -1): Vec3 {
  const [a, b, c, d] = [headPoint(HEAD[CHEEK], 0), headPoint(HEAD[CHEEK], side * ROUND[1]), headPoint(HEAD[BROW], side * ROUND[1]), headPoint(HEAD[BROW], 0)];
  const on = (n: 0 | 1 | 2): number => lerp(lerp(a[n]!, b[n]!, 0.56), lerp(d[n]!, c[n]!, 0.56), 0.48);
  return [on(0), on(1), on(2) - 0.04];
}
function head(): Part[] {
  const skin = new PaintMesh();
  const sparks: Part[] = [];
  const [id, dark] = [skin.freshId(), skin.freshId()];
  let seed = 400;
  const look = (n: Vec3, d = 0): Look => ({ color: shaded(n, INK.white, seed++, d), id, map: FINE_STROKES });
  const rings = HEAD.map((one, r) => ROUND.map((turn, i) => {
    const near = i === 0 || i === 1 || i === ROUND.length - 1;
    if ((r === CHEEK || r === BROW) && near) return headPoint(one, turn);
    // Both halves alike, as a face is, with the fold down its middle.
    const n = Math.min(i, ROUND.length - i);
    const next = n < ROUND.length / 2 ? (ROUND[n + 1]! - ROUND[n]!) * 0.5 : 0;
    const on = i === 0 || n === ROUND.length / 2 ? turn : turn + Math.sign(turn) * (r % 2 ? 0.12 : 0.88) * next;
    const lift = r === 0 || r === HEAD.length - 1 ? 0 : (noise(r * 7.3 + n * 3.9) - 0.5) * 0.042;
    return headPoint([one[0] + lift, ...one.slice(1)], on);
  }));
  const tile = (a: Vec3, b: Vec3, c: Vec3, d = 0): void => facet(skin, a, b, c, look(normalOf(a, b, c), d));
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < ROUND.length; i++) {
    const j = (i + 1) % ROUND.length;
    const [a, b, c, d] = [rings[r]![i]!, rings[r]![j]!, rings[r + 1]![j]!, rings[r + 1]![i]!];
    const eye = r === CHEEK && (i === 0 || i === ROUND.length - 1);
    if (!eye) {
      const shade = r < 2 ? 0.1 : 0;
      // Cut the shorter way, so that no facet is a splinter.
      if (Math.hypot(...sub(a, c)) < Math.hypot(...sub(b, d))) {
        tile(a, b, c, shade);
        tile(a, c, d, shade);
      } else {
        tile(a, b, d, shade);
        tile(b, c, d, shade);
      }
      continue;
    }
    // A hollow with six sides, sunk between the brow and the cheek.
    const corners = [a, b, c, d];
    const at = (u: number, v: number): Vec3 => plus(plus(plus([0, 0, 0], a, (1 - u) * (1 - v)), b, u * (1 - v)), plus(plus([0, 0, 0], c, u * v), d, (1 - u) * v));
    const middle = i === 0 ? 0.56 : 0.44;
    const hole = Array.from({ length: 6 }, (_, n): Vec3 => {
      const turn = -Math.PI / 2 - Math.PI / 6 + (n / 6) * Math.PI * 2;
      return at(middle + Math.cos(turn) * 0.37, 0.5 + Math.sin(turn) * 0.45);
    });
    const deep = hole.map((p): Vec3 => plus(plus(p, sub(at(middle, 0.5), p), 0.28), [0, 0.003, -0.055]));
    const near = (p: Vec3): number => corners.reduce((best, q, n) => (Math.hypot(...sub(p, q)) < Math.hypot(...sub(p, corners[best]!)) ? n : best), 0);
    for (let n = 0; n < 6; n++) {
      const [p, q] = [hole[n]!, hole[(n + 1) % 6]!];
      const [m, o] = [near(p), near(q)];
      tile(corners[m]!, q, p, 0.05);
      if (m !== o) tile(corners[m]!, corners[o]!, q, 0.05);
      const [e, f] = [deep[n]!, deep[(n + 1) % 6]!];
      const wall: Look = { color: scale(INK.hollow, n > 2 ? 0.8 : 2.1), id: dark, map: FINE_STROKES };
      facet(skin, p, q, f, wall);
      facet(skin, p, f, e, wall);
      facet(skin, e, f, plus(at(middle, 0.5), [0, 0.003, -0.06]), { ...wall, color: scale(INK.hollow, 0.5) });
    }
    const side = i === 0 ? 1 : -1;
    const [x, y, z] = eyeAt(side);
    const light = new PaintMesh();
    const spark = ring([0, 0, 0], 0.02, 0.02, 6).map(([u, , v]): Vec3 => [x + u, y + v, z]);
    for (let n = 0; n < 6; n++) facet(light, spark[(n + 1) % 6]!, spark[n]!, [x, y, z + 0.012], { color: INK.ember, map: FINE_STROKES });
    sparks.push({ bone: eyeName(side), lit: "threat", mesh: light });
  }
  const [chin, crown] = [headPoint(HEAD[0], 0), headPoint(HEAD.at(-1)!, 0)];
  for (const [r, way] of [[0, -1], [rings.length - 1, 1]] as const) for (let i = 0; i < ROUND.length; i++) {
    const [a, b] = [rings[r]![i]!, rings[r]![(i + 1) % ROUND.length]!];
    const middle: Vec3 = way < 0 ? [0, chin[1] - 0.004, 0.38] : [0, crown[1] + 0.004, 0.29];
    if (way < 0) tile(b, a, middle, 0.2);
    else tile(a, b, middle);
  }
  return [{ bone: "head", mesh: skin }, ...sparks];
}

// ---------- Its sleeves ----------

/** [side, up, front, radius] of rings along its left one, from the shoulder to the cuff. */
export const SLEEVE = [[0.42, 1.66, -0.006, 0.062], [0.488, 1.52, -0.012, 0.092], [0.53, 1.38, -0.022, 0.1], [0.56, 1.2, -0.025, 0.102], [0.588, 1.02, -0.025, 0.098], [0.608, 0.88, -0.02, 0.094], [0.628, 0.74, 0.015, 0.094], [0.646, 0.59, 0.052, 0.096], [0.661, 0.452, 0.086, 0.098]] as const;
export const armAt = (side: 1 | -1, j: number): Vec3 => [side * SLEEVE[j]![0], SLEEVE[j]![1], SLEEVE[j]![2]];
export const armName = (side: 1 | -1, j: number): string => `arm${side > 0 ? "L" : "R"}${j}`;
/** Which way the sleeve runs at a ring, as it hangs. */
export function armWay(side: 1 | -1, j: number): Vec3 {
  const last = SLEEVE.length - 1;
  return norm(sub(armAt(side, Math.min(last, j + 1)), armAt(side, Math.max(0, j - 1))));
}
const SIDES = 16;
function sleeve(side: 1 | -1): Part[] {
  const [mesh, lining] = [new PaintMesh(), new PaintMesh()];
  const bound = new Bound();
  const [red, white, inside] = [mesh.freshId(), mesh.freshId(), lining.freshId()];
  const around = (j: number, r: number, along = 0): Vec3[] => {
    const way = armWay(side, j);
    const u = norm(cross([0, 0, 1], way));
    const v = cross(way, u);
    const middle = plus(armAt(side, j), way, along);
    return Array.from({ length: SIDES }, (_, i): Vec3 => {
      const turn = ((i + 0.5) / SIDES) * Math.PI * 2;
      const p = plus(plus(middle, u, Math.sin(turn) * r), v, Math.cos(turn) * r);
      return bound.tie(p, armName(side, j));
    });
  };
  const rings = SLEEVE.map(([, , , r], j) => around(j, r));
  let seed = side > 0 ? 700 : 900;
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < SIDES; i++) {
    const n = (i + 1) % SIDES;
    const [a, b, c, d] = [rings[j]![i]!, rings[j]![n]!, rings[j + 1]![n]!, rings[j + 1]![i]!];
    const flat = normalOf(a, b, c);
    const stripe = i % 2 === 0;
    const out = flat[0] * (a[0] - armAt(side, j)[0]) + flat[2] * (a[2] - armAt(side, j)[2]) > 0;
    const facing = out ? flat : scale(flat, -1);
    const lit = 0.72 + 0.36 * (facing[0] * LIGHT[0] + facing[1] * LIGHT[1] + Math.max(facing[2], -0.75 * facing[2]) * LIGHT[2]) + (noise(seed++) - 0.5) * 0.12 - (j === 0 ? 0.3 : 0) - (j === 5 ? 0.08 : 0);
    const look: Look = { color: scale(stripe ? INK.red : INK.pale, Math.max(0.45, lit)), id: stripe ? red : white, map: FINE_STROKES };
    if (out) {
      facet(mesh, a, b, c, look);
      facet(mesh, a, c, d, look);
    } else {
      facet(mesh, c, b, a, look);
      facet(mesh, d, c, a, look);
    }
  }
  // The open cuff: a thick edge, and dark red inside, where a blow begins to glow.
  const last = SLEEVE.length - 1;
  const r = SLEEVE[last]![3];
  const [lip, deep] = [around(last, r - 0.014), around(last, r - 0.022, -0.11)];
  const middle = bound.tie(plus(armAt(side, last), armWay(side, last), -0.115), armName(side, last));
  const edge = rings[last]!;
  const flips = normalOf(edge[0]!, edge[1]!, lip[1]!);
  const way = armWay(side, last);
  const turned = flips[0] * way[0] + flips[1] * way[1] + flips[2] * way[2] < 0;
  const put = (into: PaintMesh, a: Vec3, b: Vec3, c: Vec3, look: Look): void => (turned ? facet(into, c, b, a, look) : facet(into, a, b, c, look));
  for (let i = 0; i < SIDES; i++) {
    const n = (i + 1) % SIDES;
    const rim: Look = { color: scale(INK.cuff, 0.9 + 0.3 * noise(i + 50)), id: white, map: FINE_STROKES };
    put(mesh, edge[i]!, edge[n]!, lip[n]!, rim);
    put(mesh, edge[i]!, lip[n]!, lip[i]!, rim);
    const look: Look = { color: scale(INK.lining, 0.5 + 0.35 * noise(i + 90)), id: inside, map: FINE_STROKES };
    put(lining, lip[i]!, lip[n]!, deep[n]!, look);
    put(lining, lip[i]!, deep[n]!, deep[i]!, look);
    put(lining, deep[i]!, deep[n]!, middle, { ...look, color: scale(INK.lining, 0.35) });
  }
  const bone = armName(side, 0);
  return [{ bone, mesh, bend: bound.bend }, { bone, lit: "threat", mesh: lining, bend: bound.bend }];
}

// ---------- Pegs and rope ----------

/** One half of a peg along `way`, from `from` to `to` on it; `wide` and `deep` are half sizes at both ends. */
function prong(mesh: PaintMesh, a: Vec3, b: Vec3, across: Vec3, out: Vec3, [wide, deep]: readonly [number, number], [wideEnd, deepEnd]: readonly [number, number], light: Rgb, dark: Rgb): void {
  const id = mesh.freshId();
  const end = (at: Vec3, w: number, d: number): Vec3[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([s, t]) => plus(plus(at, across, s * w), out, t * d));
  const [p, q] = [end(a, wide, deep), end(b, wideEnd, deepEnd)];
  const look = (k: number, c: Rgb): Look => ({ color: scale(c, k), id, map: FINE_STROKES });
  const middle = plus(plus(a, sub(b, a), 0.5), [0, 0, 0]);
  const tile = (c: readonly Vec3[], l: Look): void => {
    const n = normalOf(c[0]!, c[1]!, c[2]!);
    const o = sub(c[0]!, middle);
    const list = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? [...c].reverse() : c;
    facet(mesh, list[0]!, list[1]!, list[2]!, l);
    facet(mesh, list[0]!, list[2]!, list[3]!, l);
  };
  tile([p[0]!, p[1]!, q[1]!, q[0]!], look(0.8, dark));
  tile([p[1]!, p[2]!, q[2]!, q[1]!], look(1, dark));
  tile([p[2]!, p[3]!, q[3]!, q[2]!], look(1, light));
  tile([p[3]!, p[0]!, q[0]!, q[3]!], look(0.86, light));
  tile(p, look(1.15, light));
  tile(q, look(0.7, dark));
}
/** Where a peg on the rope holds the sheet, and its own tilt. */
export const pegAt = (side: 1 | -1): Vec3 => [side * 0.53, 1.84, 0];
function ropePeg(side: 1 | -1): Part {
  const mesh = new PaintMesh();
  const on = (up: number): number => side * lerp(0.51, 0.547, (up - 1.8) / 0.3);
  for (const s of [-1, 1] as const) {
    prong(mesh, [on(1.8), 1.8, s * 0.017], [on(1.965), 1.965, s * 0.017], [1, 0, 0], [0, 0, s], [0.026, 0.016], [0.033, 0.015], INK.wood, INK.bark);
    prong(mesh, [on(1.965), 1.965, s * 0.017], [on(2.1), 2.1, s * 0.037], [1, 0, 0], [0, 0, s], [0.033, 0.015], [0.031, 0.012], INK.wood, INK.bark);
  }
  const iron: Look = { color: INK.iron, id: mesh.freshId() };
  const coil = Array.from({ length: 7 }, (_, i): Vec3 => [on(1.965) + side * 0.036, 1.965 + Math.cos((i / 6) * Math.PI * 2) * 0.017, Math.sin((i / 6) * Math.PI * 2) * 0.017]);
  mesh.wire(coil, 0.0042, iron, 4);
  mesh.wire([coil[0]!, [on(1.93) + side * 0.036, 1.915, 0.036], [on(1.9) - side * 0.034, 1.905, 0.036]], 0.0042, iron, 4);
  mesh.wire([[on(1.93) + side * 0.036, 1.93, -0.036], [on(1.93) - side * 0.034, 1.93, -0.036]], 0.0042, iron, 4);
  return { bone: side > 0 ? "pegL" : "pegR", mesh };
}

/** The peg on its chest: its middle, which way it lies, across it, and out of the cloth. */
const TILT = (39 * Math.PI) / 180;
export const PEG = { at: [0.125, 1.067, 0.425] as Vec3, long: norm([Math.cos(TILT), Math.sin(TILT), -0.13]), out: [0, 0, 1] as Vec3 };
export const PEG_KNOT = knot(6, 3);
function chestPeg(): Part[] {
  const [amber, iron] = [new PaintMesh(), new PaintMesh()];
  // Lit, paint turns yellower than it is: this one comes out as amber.
  const paint = hex("#ff922c");
  const long = PEG.long;
  const out = norm(plus([0.02, 0.12, 1], long, -0.05));
  const across = cross(out, long);
  const parts: Part[] = [];
  for (const s of [-1, 1] as const) {
    const mesh = s < 0 ? amber : new PaintMesh();
    // It bites at its lower end; the other end stands open.
    const at = (along: number, aside: number): Vec3 => plus(plus(PEG.at, long, along), across, s * aside);
    prong(mesh, at(-0.2, 0.027), at(-0.03, 0.033), across, out, [0.02, 0.026], [0.029, 0.04], paint, INK.honey);
    prong(mesh, at(-0.03, 0.033), at(0.2, 0.052), across, out, [0.029, 0.04], [0.021, 0.03], paint, INK.honey);
    // Grooves for what it holds.
    prong(mesh, at(-0.135, 0.012), at(-0.105, 0.012), across, out, [0.012, 0.041], [0.012, 0.041], INK.honey, scale(INK.honey, 0.5));
    parts.push({ bone: s < 0 ? "peg" : "jaw", lit: "weak", mesh });
  }
  const look: Look = { color: scale(INK.iron, 0.8), id: iron.freshId() };
  const on = (along: number, aside: number, up: number): Vec3 => plus(plus(plus(PEG.at, long, along), across, aside), out, up);
  iron.wire(Array.from({ length: 8 }, (_, i) => on(-0.03 + Math.cos((i / 7) * Math.PI * 2) * 0.021, Math.sin((i / 7) * Math.PI * 2) * 0.021, 0.046)), 0.0055, look, 4);
  iron.wire([on(-0.03, 0.021, 0.046), on(-0.1, 0.055, 0.04), on(-0.1, 0.055, -0.02)], 0.005, look, 4);
  iron.wire([on(-0.03, -0.021, 0.046), on(0.05, -0.066, 0.043), on(0.05, -0.066, -0.02)], 0.005, look, 4);
  return [...parts, { bone: "peg", mesh: iron }];
}

/** Bones of its rope: two torn ends, two that the pegs hold, and the middle. */
export const ROPE: readonly Vec3[] = [[-0.7, 1.88, 0], [-0.53, 1.88, 0], [0, 1.88, 0], [0.53, 1.88, 0], [0.7, 1.88, 0]];
function rope(): Part[] {
  const parts: Part[] = [];
  for (let k = 0; k + 1 < ROPE.length; k++) {
    const mesh = new PaintMesh();
    const id = mesh.freshId();
    const [from, to] = [ROPE[k]![0], ROPE[k + 1]![0]];
    const steps = Math.round((to - from) / 0.034);
    const at = (i: number, s: number): Vec3 => {
      const turn = (s / 5) * Math.PI * 2 + i * 0.6;
      return [lerp(from, to, i / steps), 1.88 + Math.cos(turn) * 0.0125, Math.sin(turn) * 0.0125];
    };
    for (let i = 0; i < steps; i++) for (let s = 0; s < 5; s++) {
      const look: Look = { color: scale(s % 2 ? INK.turns : INK.rope, 0.9 + 0.25 * noise(i * 5 + s)), id, map: FINE_STROKES };
      const [a, b, c, d] = [at(i, s), at(i, s + 1), at(i + 1, s + 1), at(i + 1, s)];
      facet(mesh, a, d, c, look);
      facet(mesh, a, c, b, look);
    }
    // Torn ends, all in threads.
    const end = k === 0 ? -1 : k === ROPE.length - 2 ? 1 : 0;
    if (end) for (let i = 0; i < 5; i++) {
      const turn = i * 1.26;
      const x = end * 0.7;
      mesh.bar([x - end * 0.01, 1.88 + Math.cos(turn) * 0.006, Math.sin(turn) * 0.006], [x + end * (0.045 + 0.02 * noise(i + 5)), 1.875 + Math.cos(turn) * 0.021, Math.sin(turn) * 0.021], 0.0035, { color: INK.rope, id }, 3);
    }
    parts.push({ bone: `rope${k}`, mesh, bend: ([x]) => ({ bone: `rope${k + 1}`, share: Math.max(0, Math.min(1, (x - from) / (to - from))) }) });
  }
  return parts;
}

// ---------- All of it ----------

export const BONES: readonly Bone[] = [
  { name: "body", at: [0, 1.84, 0] },
  ...REST.map((at, i) => ({ name: `k${i}`, at })),
  { name: "head", at: NECK }, { name: "eyeL", parent: "head", at: eyeAt(1) }, { name: "eyeR", parent: "head", at: eyeAt(-1) }, { name: "pulls", at: NECK },
  ...([1, -1] as const).flatMap((side) => SLEEVE.map((_, j) => ({ name: armName(side, j), at: armAt(side, j) }))),
  { name: "pegL", at: pegAt(1) }, { name: "pegR", at: pegAt(-1) }, { name: "peg", at: PEG.at }, { name: "jaw", parent: "peg", at: plus(PEG.at, PEG.long, -0.03) },
  ...ROPE.map((at, i) => ({ name: `rope${i}`, at })),
];
let made: Part[] | null = null;
export const washingParts = (): Part[] => (made ??= [sheet(), ...head(), ...sleeve(1), ...sleeve(-1), ropePeg(1), ropePeg(-1), ...chestPeg(), ...rope()]);
