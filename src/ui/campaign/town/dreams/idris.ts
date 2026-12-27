import { act, between, glide, mix, ramp, shot, type V3, type Walk, walkAt } from "../ending";
import { blend, cross, FINE_STROKES, hex, LONG_STROKES, type Look, norm, PaintMesh, random, type Rgb, Skin, type Vec3 } from "../mesh";
import type { Elsewhere } from "../view";
import { bricks, type DreamCutscene, DREAMT, hand, light, type Shot, solid, type Thing } from "./shared";

/**
 * Rayyis Idris's dream cutscene ("bridge", 4 shots):
 * 0. "It rises. I'm on an iron bridge I don't know, the lamps are going out, and something is swimming beside me."
 * 1. "It never hurries. I hear the water run off it when it lifts its head. It wants to see whether I'll look."
 * 2. "Do you?"
 * 3. "Fifty years I've told passengers the river is my oldest friend. I look at my shoes."
 */

const { PI } = Math;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const smooth = (from: number, to: number, x: number): number => {
  const k = clamp((x - from) / (to - from), 0, 1);
  return k * k * (3 - 2 * k);
};

// ---------- Serpent geometry helpers (measured from docs/campaign/reference/views/nightmare-leviathan/parts.json) ----------

const SERPENT_C = {
  skin: hex("#16343b"),
  deep: hex("#122a33"),
  scale: [hex("#29675f"), hex("#245a58"), hex("#327a68"), hex("#20524f")] as readonly Rgb[],
  edge: hex("#0f262d"),
  bright: hex("#479680"),
  belly: hex("#7f9f99"),
  bellyLow: hex("#62857f"),
  bellyDark: hex("#3b5a59"),
  fin: hex("#a8331d"),
  finLight: hex("#cf4a27"),
  finDark: hex("#521612"),
  finDream: hex("#592527"),
  finDreamDark: hex("#2d1216"),
  horn: hex("#2b3330"),
  hornLight: hex("#4a5750"),
  hornDark: hex("#161b1e"),
  tooth: hex("#dcc9a3"),
  toothDark: hex("#a08a68"),
  mouth: hex("#5e1322"),
  gum: hex("#7c1f33"),
  frill: hex("#b5432f"),
  frillDark: hex("#6e211c"),
  frillDream: hex("#61262a"),
  frillDreamDark: hex("#31141a"),
  ember: hex("#ff4a22"),
  emberHot: hex("#ff9e32"),
  pouchBright: hex("#ffc648"),
  pouchAmber: hex("#f0951f"),
  pouchDusk: hex("#8f4110"),
  lidHide: hex("#454a36"),
  lidDark: hex("#272c22"),
  lidHem: hex("#646a50"),
} as const;

const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const flipX = ([x, y, z]: Vec3, side: number): Vec3 => [x * side, y, z];

function facet(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, look: Look): void {
  const n = cross(less(b, a), less(c, a));
  if (Math.hypot(...n) < 1e-10) return;
  const flat = norm(n);
  const fine: Look = { map: FINE_STROKES, ...look };
  mesh.tri(a, b, c, flat, flat, flat, fine);
}

/** Smoothly shaded triangle with per-vertex normal & colour (zero flat-quad steps on river & storm sky). */
function triGrad(mesh: PaintMesh, a: Vec3, na: Vec3, la: Look, b: Vec3, nb: Vec3, lb: Look, c: Vec3, nc: Vec3, lc: Look): void {
  mesh.vertex(a, na, la);
  mesh.vertex(b, nb, lb);
  mesh.vertex(c, nc, lc);
}

/** Flat triangle guaranteed to face away from `from`. */
function away(mesh: PaintMesh, from: Vec3, a: Vec3, b: Vec3, c: Vec3, look: Look): void {
  const n = cross(less(b, a), less(c, a));
  const out = less([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], from);
  if (dot3(n, out) >= 0) facet(mesh, a, b, c, look);
  else facet(mesh, a, c, b, look);
}

/** Opposite winding of `away`, for double-sided thin fins/webs. */
function toward(mesh: PaintMesh, from: Vec3, a: Vec3, b: Vec3, c: Vec3, look: Look): void {
  const n = cross(less(b, a), less(c, a));
  const out = less([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], from);
  if (dot3(n, out) >= 0) facet(mesh, a, c, b, look);
  else facet(mesh, a, b, c, look);
}

/** Faceted armor shield with beveled rim embedded into the underlying surface by `sink`. */
function shield(
  mesh: PaintMesh,
  outline: readonly Vec3[],
  peak: Vec3,
  sink: Vec3,
  look: Look | ((side: number) => Look),
  rim: Look,
): void {
  const from = plus(peak, sink, 6);
  const middle = plus(peak, sink, 1);
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    away(mesh, from, a, b, peak, typeof look === "function" ? look(i) : look);
    const [c, d] = [plus(a, sink), plus(b, sink)];
    away(mesh, middle, a, b, d, rim);
    away(mesh, middle, a, d, c, rim);
  });
}

function loftFlat(
  mesh: PaintMesh,
  rings: readonly (readonly Vec3[])[],
  lookAt: (ring: number, side: number) => Look,
  ends: "both" | "first" | "last" | "none" = "both",
): void {
  for (let r = 0; r < rings.length - 1; r++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      facet(mesh, a[i]!, a[j]!, b[j]!, lookAt(r, i));
      facet(mesh, a[i]!, b[j]!, b[i]!, lookAt(r, i));
    }
  }
  const cap = (ring: readonly Vec3[], r: number, flip: boolean): void => {
    const n = ring.length;
    const middle: Vec3 = [
      ring.reduce((s, p) => s + p[0], 0) / n,
      ring.reduce((s, p) => s + p[1], 0) / n,
      ring.reduce((s, p) => s + p[2], 0) / n,
    ];
    for (let i = 0; i < n; i++) {
      const [p, q] = [ring[i]!, ring[(i + 1) % n]!];
      if (flip) facet(mesh, q, p, middle, lookAt(r, i));
      else facet(mesh, p, q, middle, lookAt(r, i));
    }
  };
  if (ends === "both" || ends === "first") cap(rings[0]!, 0, true);
  if (ends === "both" || ends === "last") cap(rings[rings.length - 1]!, rings.length - 1, false);
}

interface SpinePlace {
  p: Vec3;
  up: Vec3;
  belly: Vec3;
  left: Vec3;
}

interface Spine {
  long: number;
  at(down: number): SpinePlace;
}

/** Catmull-Rom spine from bottom knot to head joint (`down = 0` at the head). */
function spineThrough(knots: readonly Vec3[]): Spine {
  const STEPS = 8;
  const points: Vec3[] = [];
  const last = knots.length - 1;
  for (let i = 0; i < last; i++) {
    const [b, c] = [knots[i]!, knots[i + 1]!];
    const [a, d] = [knots[i - 1] ?? plus(b, less(c, b), -1), knots[i + 2] ?? plus(c, less(c, b), 1)];
    for (let n = 0; n < STEPS; n++) {
      const k = n / STEPS;
      const [k2, k3] = [k * k, k * k * k];
      points.push([
        0.5 * (2 * b[0] + (c[0] - a[0]) * k + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * k2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * k3),
        0.5 * (2 * b[1] + (c[1] - a[1]) * k + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * k2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * k3),
        0.5 * (2 * b[2] + (c[2] - a[2]) * k + (2 * a[2] - 5 * b[2] + 4 * c[2] - d[2]) * k2 + (3 * b[2] - a[2] - 3 * c[2] + d[2]) * k3),
      ]);
    }
  }
  points.push(knots[last]!);
  const ups = points.map((_, i) => norm(less(points[Math.min(points.length - 1, i + 1)]!, points[Math.max(0, i - 1)]!)));
  const bellies: Vec3[] = [];
  let belly: Vec3 = [0, 0, 1];
  ups.forEach((up) => {
    bellies.push((belly = norm(plus(belly, up, -dot3(belly, up)))));
  });
  const downs: number[] = new Array<number>(points.length).fill(0);
  for (let i = points.length - 2; i >= 0; i--) downs[i] = downs[i + 1]! + Math.hypot(...less(points[i + 1]!, points[i]!));
  const long = downs[0]!;
  return {
    long,
    at(down) {
      if (down < 0) {
        const up = ups[points.length - 1]!;
        const front = bellies[points.length - 1]!;
        return { p: plus(points[points.length - 1]!, up, -down), up, belly: front, left: cross(up, front) };
      }
      if (down >= long) {
        const up = ups[0]!;
        const front = bellies[0]!;
        return { p: plus(points[0]!, up, long - down), up, belly: front, left: cross(up, front) };
      }
      let i = points.length - 2;
      while (i > 0 && downs[i]! < down) i--;
      const k = clamp((downs[i]! - down) / (downs[i]! - downs[i + 1]! || 1), 0, 1);
      const up = norm(mix3(ups[i]!, ups[i + 1]!, k));
      const front = mix3(bellies[i]!, bellies[i + 1]!, k);
      const own = norm(plus(front, up, -dot3(front, up)));
      return { p: mix3(points[i]!, points[i + 1]!, k), up, belly: own, left: cross(up, own) };
    },
  };
}

/** Portrait S-curve knots matching `nightmare-leviathan/parts.json` (191×600×237 cm). */
const PORTRAIT_KNOTS: readonly Vec3[] = [
  [0.06, -1.1, -0.28], [0.01, 0, 0], [-0.17, 1, 0.35], [-0.15, 2, 0.26], [0.02, 3, -0.27], [0.01, 4, -0.45], [0, 4.9, -0.14],
];

/** [metres down from head joint, half width, half depth], scales included. */
const GIRTH = [
  [0, 0.4, 0.34], [0.35, 0.47, 0.4], [0.62, 0.5, 0.42], [0.95, 0.54, 0.45], [1.3, 0.555, 0.455], [1.65, 0.565, 0.46],
  [2, 0.59, 0.475], [2.35, 0.61, 0.5], [2.7, 0.625, 0.53], [3.05, 0.635, 0.56], [3.4, 0.645, 0.59], [3.75, 0.655, 0.61],
  [4.1, 0.67, 0.635], [4.45, 0.7, 0.66], [4.8, 0.735, 0.69], [5.2, 0.76, 0.7], [6.5, 0.78, 0.72], [9, 0.8, 0.74],
] as const;

function girth(down: number): [wide: number, deep: number] {
  const i = Math.max(1, GIRTH.findIndex(([at]) => at >= down));
  const [a, b] = down >= 9 ? [GIRTH[GIRTH.length - 1]!, GIRTH[GIRTH.length - 1]!] : [GIRTH[i - 1]!, GIRTH[i]!];
  const k = b[0] === a[0] ? 0 : clamp((down - a[0]) / (b[0] - a[0]), 0, 1);
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

const ROUND = [[0, -1], [0.34, -0.95], [0.7, -0.74], [0.95, -0.36], [1, 0.06], [0.88, 0.36], [0.66, 0.5]] as const;
const BELLY = [[0.6, 0.2], [0.58, 0.74], [0.32, 0.97], [0, 1], [-0.32, 0.97], [-0.58, 0.74], [-0.6, 0.2]] as const;

function around(turn: number): [side: number, front: number] {
  const at = Math.min(1, Math.abs(turn)) * (ROUND.length - 1);
  const i = Math.min(ROUND.length - 2, Math.floor(at));
  const [a, b] = [ROUND[i]!, ROUND[i + 1]!];
  return [lerp(a[0], b[0], at - i) * Math.sign(turn), lerp(a[1], b[1], at - i)];
}

/** Dorsal spine crest tips [front, up] in metres, trimmed 1.5 cm at max back reach to match parts.json 237 cm deep. */
const CREST: readonly (readonly [front: number, up: number])[] = [
  [-0.57, 5.02], [-0.85, 4.83], [-0.82, 4.62], [-1.05, 4.32], [-1.13, 4.1], [-1.145, 3.68], [-1.07, 3.25], [-1, 2.95],
  [-0.8, 2.47], [-0.65, 2.23], [-0.58, 1.96], [-0.5, 1.53], [-0.48, 1.34], [-0.63, 1.02], [-0.85, 0.63], [-0.93, 0.38],
];
/** Asymmetric flank crests [up, left off skin, right off skin] from front/back views (calibrated to ~191.6 cm width & <=1.5 cm pair). */
const FLANKS: readonly (readonly [up: number, left: number, right: number])[] = [
  [4.3, 0.2625, 0.3625], [4.08, 0.3825, 0.4225], [3.67, 0.4525, 0.4225], [3.25, 0.3425, 0.2825], [2.99, 0.3425, 0.2625],
  [1.87, 0.2825, 0.3625], [1.58, 0.3025, 0.3825], [1.38, 0.3625, 0.4325], [1.08, 0.4425, 0.4025], [0.8, 0.3525, 0.5125], [0.59, 0.2925, 0.5225], [0.3, 0.4025, 0.5225],
];

const SKULL: readonly (readonly [z: number, ...half: (readonly [x: number, y: number])[]])[] = [
  [1.225, [0, 4.85], [0.1, 4.83], [0.145, 4.89], [0.135, 4.95], [0.08, 4.985], [0, 4.99]],
  [1.1, [0, 4.85], [0.2, 4.785], [0.235, 4.87], [0.2, 4.97], [0.12, 5.03], [0, 5.045]],
  [0.86, [0, 4.87], [0.245, 4.82], [0.27, 4.9], [0.215, 5], [0.12, 5.075], [0, 5.1]],
  [0.64, [0, 4.89], [0.31, 4.86], [0.345, 4.93], [0.27, 5.02], [0.18, 5.17], [0, 5.255]],
  [0.4, [0, 4.88], [0.37, 4.855], [0.425, 4.93], [0.36, 5.07], [0.3, 5.25], [0, 5.36]],
  [0.14, [0, 4.8], [0.38, 4.77], [0.465, 4.91], [0.45, 5.1], [0.34, 5.29], [0, 5.375]],
  [-0.12, [0, 4.6], [0.34, 4.66], [0.455, 4.84], [0.45, 5.06], [0.32, 5.22], [0, 5.29]],
  [-0.36, [0, 4.5], [0.25, 4.62], [0.36, 4.8], [0.36, 4.98], [0.24, 5.08], [0, 5.12]],
];

const JAW: readonly (readonly [z: number, ...half: (readonly [x: number, y: number])[]])[] = [
  [1.075, [0, 4.4], [0.1, 4.415], [0.13, 4.415], [0.12, 4.33], [0, 4.29]],
  [0.99, [0, 4.36], [0.13, 4.41], [0.185, 4.42], [0.18, 4.32], [0, 4.255]],
  [0.84, [0, 4.37], [0.15, 4.435], [0.22, 4.45], [0.215, 4.36], [0, 4.29]],
  [0.68, [0, 4.42], [0.2, 4.52], [0.275, 4.535], [0.27, 4.42], [0, 4.37]],
  [0.5, [0, 4.5], [0.26, 4.66], [0.34, 4.685], [0.33, 4.53], [0, 4.46]],
  [0.3, [0, 4.56], [0.32, 4.79], [0.41, 4.82], [0.4, 4.59], [0, 4.49]],
  [0.08, [0, 4.73], [0.31, 4.83], [0.385, 4.86], [0.36, 4.75], [0, 4.7]],
];

const UPPER_HORN = [
  [0.24, 5.3, 0.2, 0.115], [0.33, 5.38, 0.06, 0.112], [0.42, 5.47, -0.1, 0.1], [0.5, 5.53, -0.34, 0.085],
  [0.555, 5.6, -0.56, 0.07], [0.6, 5.74, -0.74, 0.05], [0.77, 5.995, -0.94, 0.005],
] as const;

const LOWER_HORN = [
  [0.4, 5.21, 0.12, 0.12], [0.5, 5.26, -0.06, 0.105], [0.6, 5.285, -0.25, 0.09], [0.7, 5.275, -0.5, 0.072],
  [0.783, 5.325, -0.68, 0.056], [0.838, 5.42, -0.8, 0.038], [0.898, 5.59, -0.94, 0.009],
] as const;

const FRILL_RIBS: readonly { root: Vec3; tip: Vec3 }[] = [
  { root: [0.41, 4.98, 0.14], tip: [0.85, 5.12, -0.52] },
  { root: [0.42, 4.87, 0.14], tip: [0.886, 4.85, -0.49] },
  { root: [0.41, 4.77, 0.16], tip: [0.77, 4.585, -0.28] },
  { root: [0.38, 4.68, 0.2], tip: [0.612, 4.44, -0.05] },
];

const POUCH_ROWS = [
  [4.66, 0.2, 0.24, 0.26], [4.56, 0.265, 0.38, 0.27], [4.45, 0.305, 0.45, 0.3], [4.32, 0.35, 0.465, 0.36],
  [4.18, 0.37, 0.48, 0.375], [4.05, 0.35, 0.45, 0.385], [3.93, 0.275, 0.36, 0.395], [3.84, 0.155, 0.22, 0.4],
] as const;

const wholeRing = ([z, ...half]: (typeof SKULL)[number]): Vec3[] => {
  const right = half.map(([x, y]): Vec3 => [x, y, z]);
  return [...right, ...right.slice(1, -1).reverse().map((p) => flipX(p, -1))];
};

/**
 * The colossal horned river serpent (head & neck cut cleanly at the waterline, `low[1] === 0`),
 * measured to `docs/campaign/reference/views/nightmare-leviathan/parts.json` (191×600×237 cm).
 */
export function riverSerpent(): PaintMesh {
  return buildSerpent("portrait");
}

function buildSerpent(mode: "portrait" | "dream"): PaintMesh {
  const mesh = new PaintMesh();
  const isDream = mode === "dream";
  const knots: readonly Vec3[] = isDream
    ? [
        [0.06, -3.4, -0.8], [0.02, -2.0, -0.45], [-0.05, -0.5, -0.1], [-0.14, 1.0, 0.22],
        [-0.12, 2.2, 0.05], [0.0, 3.4, -0.25], [0.0, 4.45, 0.45], [0.0, 4.9, 1.05],
      ]
    : PORTRAIT_KNOTS;
  const line = spineThrough(knots);
  const cutY = isDream ? -2.4 : 0;
  let neck = isDream ? 5.6 : 4;
  while (line.at(neck).p[1] > cutY && neck < line.long) neck += 0.005;

  const shiftHead: Vec3 = isDream ? [0, 0, 1.19] : [0, 0, 0];
  const jawClose = isDream ? 0.91 : 0; // solemn, nearly shut watching jaw (~4 deg parted) matching dream_bridge.jpg
  const jawPivot: Vec3 = [0, 4.76, 0.2];
  const atHead = ([x, y, z]: Vec3): Vec3 => [x + shiftHead[0], y + shiftHead[1] - cutY, z + shiftHead[2]];
  const atJaw = ([x, y, z]: Vec3): Vec3 => {
    if (!jawClose) return atHead([x, y, z]);
    const ang = -0.34 * jawClose; // rotate jaw upward around jawPivot
    const [dy, dz] = [y - jawPivot[1], z - jawPivot[2]];
    const [c, s] = [Math.cos(ang), Math.sin(ang)];
    return atHead([x, jawPivot[1] + dy * c - dz * s, jawPivot[2] + dy * s + dz * c]);
  };

  type Lay = (down: number, left: number, front: number) => Vec3;
  const lay: Lay = (down, left, front) => {
    const { p, left: l, belly } = line.at(down);
    const pt = plus(plus(p, l, left), belly, front);
    const y = down > neck - 0.02 ? Math.max(0, (pt[1] - cutY) * 0.02) : Math.max(0, pt[1] - cutY);
    return [pt[0], y, pt[2]];
  };

  const downAt = (up: number): number => {
    let d = 0;
    while (line.at(d).p[1] > up && d < neck) d += 0.01;
    return d;
  };

  // ---- 1. Neck skin tube (slightly generous at 0.96 so every scale, belly plate & fin embeds with 0 gap) ----
  const skinLook: Look = { color: SERPENT_C.skin, id: 1 };
  const outline = [
    ...ROUND.map(([x, z]) => [x, z] as const),
    ...[...ROUND].reverse().slice(0, -1).map(([x, z]) => [-x, z] as const),
  ].map(([x, z]) => [x * 0.96, z > 0.4 ? z * 0.99 : z * 0.96] as const);
  const rings = isDream ? 20 : 14;
  const tubeRing = (n: number): Vec3[] => {
    const d = lerp(0, neck, n / rings);
    const [w, dep] = girth(d);
    return outline.map(([x, z]) => lay(d, x * w, z * dep));
  };
  for (let n = 0; n < rings; n++) {
    const [a, b, m] = [tubeRing(n), tubeRing(n + 1), lay(lerp(0, neck, (n + 0.5) / rings), 0, 0)];
    a.forEach((p, i) => {
      const j = (i + 1) % a.length;
      away(mesh, m, p, a[j]!, b[j]!, skinLook);
      away(mesh, m, p, b[j]!, b[i]!, skinLook);
    });
  }
  // Cap top & clean flat waterline cut at bottom.
  for (const [n, inner] of [[0, 1], [rings, rings - 1]] as const) {
    const r = tubeRing(n);
    const mid = lay(lerp(0, neck, n / rings), 0, 0);
    const inside = lay(lerp(0, neck, inner / rings), 0, 0);
    r.forEach((p, i) => away(mesh, inside, p, r[(i + 1) % r.length]!, mid, skinLook));
  }

  // ---- 2. Belly plates (horizontal overlapping shields; in dream mode run all the way up under the chin so zero dark neck band!) ----
  const plateUps = isDream
    ? [4.86, 4.62, 4.38, 4.12, 3.84, 3.56, 3.28, 2.98, 2.66, 2.32, 1.94, 1.5, 1.0, 0.45, -0.15, -0.8, -1.5, -2.5]
    : [4.52, 4.28, 4.02, 3.75, 3.53, 3.36, 3.15, 2.97, 2.78, 2.56, 2.31, 2.02, 1.51, 0.89, 0.33, -0.2];
  const plateDowns = plateUps.map((up) => (up < cutY ? neck : downAt(up)));
  const SCARRED: Readonly<Record<number, readonly [side: number, slant: number]>> = { 4: [-0.3, 0.5], 10: [0.28, -0.42], 12: [-0.34, 0.34] };

  plateDowns.slice(0, -1).forEach((from, idx) => {
    const to = plateDowns[idx + 1]!;
    if (to - from < 0.03) return;
    const pale = blend(SERPENT_C.belly, SERPENT_C.bellyLow, 0.2 + 0.6 * random(idx + 5)());
    const [w0, d0] = girth(from);
    const [w1, d1] = girth(to);
    const middle = lay((from + to) / 2, 0, 0);
    const lap = Math.min(0.05, (to - from) * 0.16);
    const across = (k: number, out: number): Vec3[] =>
      BELLY.map(([x, z]) => lay(lerp(from, to, k), x * lerp(w0, w1, k) * 0.99, z * lerp(d0, d1, k) * out));
    const [top, seam, mid] = [across(0, 0.91), across(Math.min(0.3, 0.07 / (to - from) + 0.06), 0.945), across(0.6, 1)];
    const low = BELLY.map(([x, z]) => lay(Math.min(neck, to + lap + (1 - Math.abs(x) / 0.6) * lap * 0.8), x * w1 * 1.025, z * d1 * 1.04));
    const lip = BELLY.map(([x, z]) => lay(Math.min(neck, to - lap * 0.5), x * w1 * 0.95, z * d1 * 0.92));
    for (let i = 0; i < BELLY.length - 1; i++) {
      const shade = i === 0 || i === BELLY.length - 2 ? 0.55 : i === 1 || i === BELLY.length - 3 ? 0.18 : 0;
      const tone = (k: number): Look => ({ color: blend(pale, SERPENT_C.bellyDark, clamp(shade + k, 0, 1)), id: 2 });
      for (const [a, b, k] of [[top, seam, 0.85], [seam, mid, 0.16], [mid, low, -0.04]] as const) {
        away(mesh, middle, a[i]!, a[i + 1]!, b[i + 1]!, tone(k));
        away(mesh, middle, a[i]!, b[i + 1]!, b[i]!, tone(k));
      }
      const under: Look = { color: SERPENT_C.bellyDark, id: 3 };
      const above = lay(from, 0, 0);
      away(mesh, above, low[i]!, low[i + 1]!, lip[i + 1]!, under);
      away(mesh, above, low[i]!, lip[i + 1]!, lip[i]!, under);
    }
    // Anchor scratches on plates 5, 11, 13 (embedded slightly into plate face for zero loose warnings).
    const scar = SCARRED[idx];
    if (scar) {
      const long = to - from;
      const [sx, slant] = scar;
      const [wide] = girth((from + to) / 2);
      const thin = 0.012 / (wide * 0.58);
      const atPlate = (down: number, side: number, push: number): Vec3 => {
        const x = side * 0.58;
        const bi = BELLY.findIndex(([edge]) => edge <= x);
        const [pa, pb] = [BELLY[Math.max(0, bi - 1)]!, BELLY[Math.max(1, bi)]!];
        const z = lerp(pa[1], pb[1], pa[0] === pb[0] ? 0 : (x - pa[0]) / (pb[0] - pa[0]));
        const [w, dep] = girth(down);
        return lay(down, x * w, z * dep * lerp(0.97, 1.04, Math.max(0, (down - from) / long - 0.3) / 0.7) + push);
      };
      for (const [n, size] of [[0, 0.36], [1, 0.27]] as const) {
        const most = Math.min(size, long * 0.66);
        const [k0, k1] = [from + long * 0.52 - most / 2 + n * 0.03, from + long * 0.52 + most / 2 + n * 0.03];
        const side = sx + n * 0.2;
        const [a, b, c, d] = [
          atPlate(k0, side, -0.005),
          atPlate((k0 + k1) / 2, side + slant * 0.25 + thin, 0.007),
          atPlate(k1, side + slant * 0.5, -0.005),
          atPlate((k0 + k1) / 2, side + slant * 0.25 - thin, 0.007),
        ];
        const scarLook: Look = { color: blend(SERPENT_C.bellyLow, SERPENT_C.bellyDark, 0.6), id: 3 };
        away(mesh, middle, a, b, c, scarLook);
        away(mesh, middle, a, c, d, scarLook);
      }
    }
  });

  // ---- 3. Beveled hexagonal scales around flanks & back (rim rooted at 0.90 inside 0.96 tube -> zero LOOSE!) ----
  const drawScale = (down: number, turn: number, long: number, wide: number, seed: number): void => {
    const chance = random(seed * 7 + 3);
    const base = SERPENT_C.scale[Math.floor(chance() * SERPENT_C.scale.length)]!;
    const nearBack = 1 - Math.abs(turn);
    const own = blend(blend(base, SERPENT_C.deep, chance() * 0.2 + nearBack * 0.3), SERPENT_C.bright, Math.max(0, 0.45 - nearBack) * 0.8);
    const at = (d: number, t: number, scaleRadial: number, high: number): Vec3 => {
      const where = clamp(down + d * long, 0.05, neck);
      const [w, h] = girth(where);
      const [x, z] = around(turn + t * wide);
      const out = Math.hypot(x * w, z * h) || 1;
      return lay(where, x * w * (scaleRadial + high / out), z * h * (scaleRadial + high / out));
    };
    const [lift, rise] = [0.025, 0.058];
    const [skew, chip] = [(chance() - 0.5) * 0.12, chance() < 0.16 ? 0.2 : 0];
    const shape = [
      [-0.44, -0.4], [-0.46, 0.4], [0.16, 0.5], [0.62 - chip, 0.2 + skew + chip * 0.4], [0.55, -0.24 + skew], [0.1, -0.5],
    ] as const;
    // Root ring sits inside tube (0.91) so every single scale welds cleanly into the neck body.
    const rim = shape.map(([d, t], i) => at(d, t, i < 2 ? 0.91 : 0.92, i < 2 ? 0 : i === 3 || i === 4 ? lift * 1.45 : lift));
    const top = shape.map(([d, t], i) => at(d * 0.76 + 0.02, t * 0.77, 0.95, i < 2 ? rise * 0.75 : rise));
    const foot = lay(down, 0, 0);
    const tone = (color: Rgb): Look => ({ color, id: 4 + (seed % 40) });
    const [face, shade] = [tone(own), tone(blend(own, SERPENT_C.deep, 0.16))];
    away(mesh, foot, top[0]!, top[1]!, top[2]!, shade);
    away(mesh, foot, top[0]!, top[2]!, top[5]!, face);
    away(mesh, foot, top[5]!, top[2]!, top[3]!, face);
    away(mesh, foot, top[5]!, top[3]!, top[4]!, tone(blend(own, SERPENT_C.bright, 0.14)));
    const [worn, dark] = [tone(blend(own, SERPENT_C.bright, 0.5 + chance() * 0.3)), tone(blend(own, SERPENT_C.edge, 0.62))];
    rim.forEach((p, i) => {
      const j = (i + 1) % rim.length;
      const side = i === 0 ? tone(SERPENT_C.edge) : i === 2 || i === 3 ? worn : i === 4 ? face : dark;
      away(mesh, foot, p, rim[j]!, top[j]!, side);
      away(mesh, foot, p, top[j]!, top[i]!, side);
    });
  };
  for (let [down, n] = [0.42, 0]; down < neck - 0.1; n++) {
    const long = lerp(0.36, 0.54, down / neck);
    const wide = 2 / (8 - 0.5);
    for (let i = 0; i < 8; i++) {
      const turn = -1 + wide * (i + (n % 2 === 0 ? 0.5 : 0) + 0.05);
      if (turn > 1.02) continue;
      drawScale(down, clamp(turn, -0.94, 0.94), long, wide, (n + 40) * 31 + i);
    }
    down += long * 0.8;
  }

  // ---- 4. Dorsal ember-red crest & asymmetric flank crests ----
  const drawFin = (from: number, to: number, turn: number, out: number, droop: number, seed: number, thick = 0.125): void => {
    const at = (down: number, high: number, aside = 0): Vec3 => {
      const [w, d] = girth(Math.max(0, down));
      const [x, z] = around(turn);
      const far = Math.hypot(x * w, z * d);
      const [nx, nz] = [(x * w) / far, (z * d) / far];
      return lay(down, x * w * 0.95 + nx * high - nz * aside, z * d * 0.95 + nz * high + nx * aside);
    };
    const long = to - from;
    if (long < 0.04) return;
    const tip = at(from + long * droop, out);
    const web = thick > 0.07 ? 0.5 : 0;
    const [high, low, root] = [at(from, out * web), at(to, -0.16), at(from, -0.16)];
    const knee = at(from + long * 0.5, out * 0.66);
    const notch = at(to - long * 0.02, out * Math.max(0.42, web + 0.08));
    const warm = random(seed + 11)();
    const finBase = isDream ? SERPENT_C.finDream : SERPENT_C.fin;
    const finHi = isDream ? blend(SERPENT_C.finDream, SERPENT_C.fin, 0.35) : SERPENT_C.finLight;
    const finLo = isDream ? SERPENT_C.finDreamDark : SERPENT_C.finDark;
    const [lightFin, darkFin] = [blend(finBase, finHi, warm * 0.55), blend(finBase, finLo, 0.45 + warm * 0.25)];
    const middle = at(from + long * 0.6, out * 0.25);
    for (const side of [1, -1]) {
      const foot = at(from + long * 0.62, -0.14, side * thick * 1.35);
      const rib = at(from + long * 0.72, out * 0.5, side * thick * 0.78);
      if (web) away(mesh, middle, root, foot, high, { color: finLo, id: 60 });
      away(mesh, middle, high, foot, knee, { color: darkFin, id: 60 });
      away(mesh, middle, knee, foot, rib, { color: lightFin, id: 61 });
      away(mesh, middle, knee, rib, tip, { color: lightFin, id: 61 });
      away(mesh, middle, rib, foot, notch, { color: blend(darkFin, finLo, 0.5), id: 60 });
      away(mesh, middle, tip, rib, notch, { color: blend(darkFin, finLo, 0.4), id: 60 });
      away(mesh, middle, notch, foot, low, { color: finLo, id: 60 });
    }
  };

  if (!isDream) {
    let last = 0.16;
    CREST.forEach(([front, up], i) => {
      let [best, least] = [0, Infinity];
      for (let d = 0.1; d < neck; d += 0.02) {
        const { p, belly } = line.at(d);
        const [dy, dz] = [up - p[1], front - p[2]];
        const off = Math.abs(dy * belly[2] - dz * belly[1]);
        if (dy * belly[1] + dz * belly[2] < 0 && off < least) [best, least] = [d, off];
      }
      const { p } = line.at(best);
      const out = Math.hypot(up - p[1], front - p[2]) - girth(best)[1] * 0.95;
      drawFin(last, best + 0.05, 0, Math.max(0.08, out), (best - last) / (best + 0.05 - last), i);
      last = best;
    });
    drawFin(last, neck, 0, 0.3, 0.95, 40);
    for (const side of [1, -1]) {
      FLANKS.forEach(([up, left, right], i) => {
        const d = downAt(up);
        drawFin(Math.max(0.3, d - 0.36), Math.min(neck, d + 0.05), side * 0.36, side > 0 ? left : right, 0.92, i + 20, 0.068);
      });
    }
  } else {
    // In the arched dream pose, lay dorsal & flank spines evenly along the curved neck.
    for (let i = 0; i < 18; i++) {
      const d0 = 0.25 + i * 0.38;
      if (d0 + 0.3 > neck) break;
      const out = 0.24 + 0.26 * Math.sin((i / 17) * PI);
      drawFin(d0, d0 + 0.42, 0, out, 0.78, i);
      if (i % 2 === 1 && i < 15) {
        for (const side of [1, -1]) drawFin(d0 - 0.1, d0 + 0.32, side * 0.36, 0.26 + 0.12 * (i % 3), 0.9, i + 20, 0.05);
      }
    }
  }

  // ---- 5. Throat gorge skin closing jaw underside to first belly plate ----
  const hide = (k: number): Look =>
    k > 0
      ? { color: blend(SERPENT_C.scale[0]!, SERPENT_C.bright, k), id: 20 }
      : { color: blend(SERPENT_C.scale[1]!, SERPENT_C.deep, -k), id: 20 };

  {
    const sides = 8;
    const gorgeDown = isDream ? 0.36 : 0.5;
    const ringOf = (z: number, wide: number, top: number, low: number, useJaw: boolean): Vec3[] =>
      Array.from({ length: sides + 1 }, (_, i): Vec3 => {
        const a = (i / sides - 0.5) * PI;
        const p: Vec3 = [Math.sin(a) * wide, lerp(top, low, Math.cos(a) ** 0.8), z];
        return useJaw ? atJaw(p) : atHead(p);
      });
    const [wide, deep] = girth(gorgeDown);
    const neckRow = Array.from({ length: sides + 1 }, (_, i): Vec3 => {
      const a = (i / sides - 0.5) * PI;
      return lay(gorgeDown, Math.sin(a) * wide * 0.92, lerp(0.1, 0.94, Math.cos(a) ** 0.6) * deep);
    });
    const [first, second] = [ringOf(0.42, 0.37, 4.72, 4.5, true), ringOf(0.14, 0.4, 4.8, 4.52, false)];
    const betweenRow = (k: number, sag: number): Vec3[] =>
      second.map((p, i) => {
        const q = mix3(p, neckRow[i]!, k);
        return [q[0], q[1] - sag * Math.cos((i / sides - 0.5) * PI), q[2]];
      });
    const rows = [first, second, betweenRow(0.36, 0.05), betweenRow(0.7, 0.04), neckRow];
    const inside = atHead([0, 4.95, 0.05]);
    rows.slice(0, -1).forEach((row, n) =>
      row.slice(0, -1).forEach((p, i) => {
        const next = rows[n + 1]!;
        const off = Math.abs(i - (sides - 1) / 2);
        const tone: Look =
          off > 2.6
            ? hide(-0.1 - (n % 2) * 0.16)
            : off > 1.6
              ? hide(-0.32 + (n % 2) * 0.1)
              : { color: blend(SERPENT_C.bellyLow, SERPENT_C.bellyDark, isDream ? 0.2 + (n % 2) * 0.14 : n === 0 ? 0.8 : 0.3 + (n % 2) * 0.22 + (off > 1 ? 0.16 : 0)), id: 21 };
        away(mesh, inside, p, row[i + 1]!, next[i + 1]!, tone);
        away(mesh, inside, p, next[i + 1]!, next[i]!, tone);
      }),
    );
  }

  // ---- 6. Sculpted skull, armor plates, 4 horns, glowing ember eyes, teeth, jaw, gill frills, amber pouch ----
  const count = 5;
  loftFlat(
    mesh,
    [...SKULL].reverse().map((r) => wholeRing(r).map(atHead)),
    (ring, sideOf) => {
      const s = sideOf < count ? sideOf : 2 * count - 1 - sideOf;
      if (ring === SKULL.length - 1) return hide(0.1 + s * 0.08);
      if (s === 0) return ring < 3 ? hide(-0.55) : { color: blend(SERPENT_C.mouth, SERPENT_C.gum, 0.3), id: 26 };
      const front = ring / (SKULL.length - 1);
      return [hide(0), hide(-0.35 + front * 0.2), hide(0.05), hide(0.25 + front * 0.15), hide(0.42 + (ring % 2) * 0.18)][s]!;
    },
  );

  const drawHorn = (
    linePts: readonly (readonly [number, number, number, number])[],
    side: number,
    dye?: (high: number, ring: number, i: number) => Look,
  ): void => {
    const sides = 6;
    const ringsH = linePts.map(([x, y, z, r], n): Vec3[] => {
      const [a, b] = [linePts[Math.max(0, n - 1)]!, linePts[Math.min(linePts.length - 1, n + 1)]!];
      const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const k = t[1];
      const u = norm([-t[0] * k, 1 - t[1] * k, -t[2] * k]);
      const v = cross(t, u);
      return Array.from({ length: sides }, (_, i): Vec3 => {
        const angle = (i / sides) * PI * 2;
        const [c, s] = [Math.cos(angle) * r, Math.sin(angle) * r * 0.86];
        return atHead(flipX([x + u[0] * c + v[0] * s, y + u[1] * c + v[1] * s, z + u[2] * c + v[2] * s], side));
      });
    });
    for (let n = 0; n < ringsH.length - 1; n++) {
      const p0: Vec3 = [linePts[n]![0], linePts[n]![1], linePts[n]![2]];
      const p1: Vec3 = [linePts[n + 1]![0], linePts[n + 1]![1], linePts[n + 1]![2]];
      const middle = atHead(flipX(mix3(p0, p1, 0.5), side));
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const high = Math.cos(((i + 0.5) / sides) * PI * 2);
        const tone =
          dye?.(high, n, i) ?? {
            color: blend(
              high > 0 ? blend(SERPENT_C.horn, SERPENT_C.hornLight, high) : blend(SERPENT_C.horn, SERPENT_C.hornDark, -high),
              SERPENT_C.hornDark,
              n % 2 ? 0.12 : 0,
            ),
            id: 24,
          };
        away(mesh, middle, ringsH[n]![i]!, ringsH[n]![j]!, ringsH[n + 1]![j]!, tone);
        away(mesh, middle, ringsH[n]![i]!, ringsH[n + 1]![j]!, ringsH[n + 1]![i]!, tone);
      }
    }
  };

  const drawTooth = (root: Vec3, long: number, wide: number, down: 1 | -1, lean: number, side: number): void => {
    const tip: Vec3 = [root[0] + lean * side, root[1] - down * long, root[2] + 0.015];
    // Root penetrates lip by 4 cm so every tooth connects cleanly (0 LOOSE warnings).
    const base = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, z]): Vec3 => [root[0] + x! * wide, root[1] + down * 0.04, root[2] + z! * wide]);
    base.forEach((p, i) =>
      away(mesh, root, p, base[(i + 1) % 4]!, tip, { color: i === 0 || i === 1 ? SERPENT_C.tooth : SERPENT_C.toothDark, id: i < 2 ? 70 : 71 }),
    );
  };

  for (const side of [1, -1]) {
    const f = (x: number, y: number, z: number): Vec3 => atHead(flipX([x, y, z], side));
    const fj = (x: number, y: number, z: number): Vec3 => atJaw(flipX([x, y, z], side));
    const inside = atHead([0, 4.98, 0.3]);
    const plateOf = (outlinePts: readonly Vec3[], peak: Vec3, thick: number, tone: number): void => {
      const sink: Vec3 = [(inside[0] - peak[0]) * thick, (inside[1] - peak[1]) * thick, (inside[2] - peak[2]) * thick * 0.6];
      shield(mesh, outlinePts, peak, sink, (i) => hide(tone + (i % 2 ? -0.12 : 0.1)), hide(-0.75));
    };
    // Scowling brow (stronger V-angle sweeping up toward horn bases), temple, cheek, upper lip, nostril, nape armor.
    plateOf([f(0.11, 5.01, 0.84), f(0.28, 5.13, 0.63), f(0.41, 5.255, 0.34), f(0.43, 5.36, 0.16), f(0.26, 5.375, 0.24), f(0.15, 5.19, 0.62)], f(0.32, 5.29, 0.42), 0.3, 0.44);
    plateOf([f(0.4, 5.15, 0.34), f(0.49, 5.2, 0.12), f(0.475, 5.31, -0.02), f(0.42, 5.34, 0.12)], f(0.47, 5.25, 0.14), 0.28, 0.15);
    plateOf([f(0.33, 4.94, 0.6), f(0.42, 5.03, 0.4), f(0.475, 5.04, 0.12), f(0.47, 4.84, 0.02), f(0.42, 4.85, 0.34)], f(0.485, 4.95, 0.24), 0.24, 0.12);
    plateOf([f(0.455, 5.12, 0.04), f(0.47, 5.08, -0.2), f(0.42, 4.84, -0.24), f(0.47, 4.86, 0.02)], f(0.5, 4.98, -0.08), 0.24, -0.15);
    plateOf([f(0.24, 4.9, 1.08), f(0.275, 4.91, 0.84), f(0.345, 4.95, 0.62), f(0.33, 4.85, 0.6), f(0.265, 4.81, 0.86), f(0.215, 4.775, 1.07)], f(0.3, 4.87, 0.84), 0.22, 0.2);
    // Nostril ridge & dark slit.
    shield(mesh, [f(0.06, 5.02, 1.18), f(0.13, 5.05, 1.06), f(0.2, 5, 1.02), f(0.185, 4.95, 1.1), f(0.11, 4.95, 1.2)], f(0.145, 5.02, 1.12), [0, -0.06, -0.04], hide(0.35), hide(-0.6));
    shield(mesh, [f(0.115, 4.965, 1.2), f(0.175, 5.005, 1.105), f(0.195, 4.955, 1.11), f(0.15, 4.93, 1.185)], f(0.168, 4.966, 1.165), [0, -0.02, -0.04], { color: hex("#0a1519"), id: 27 }, { color: hex("#0a1519"), id: 27 });
    // Nape plates bridging skull to neck.
    plateOf([f(0, 5.33, 0.02), f(0.2, 5.3, -0.02), f(0.24, 5.06, -0.4), f(0.1, 4.99, -0.6), f(0, 5.03, -0.64)], f(0.1, 5.2, -0.26), 0.24, 0.22);
    plateOf([f(0.24, 5.25, -0.04), f(0.44, 5.11, -0.06), f(0.4, 4.87, -0.42), f(0.24, 4.95, -0.52)], f(0.38, 5.06, -0.26), 0.24, 0.02);
    plateOf([f(0.45, 5.0, -0.12), f(0.4, 4.7, -0.02), f(0.3, 4.58, -0.26), f(0.37, 4.76, -0.46)], f(0.43, 4.8, -0.24), 0.24, -0.35);

    // Horn collars + both swept-back horns per side.
    for (const hLine of [UPPER_HORN, LOWER_HORN]) {
      const collar = (k: number, wide: number): readonly [number, number, number, number] => {
        const [a, b] = [hLine[0], hLine[1]];
        return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k) * wide];
      };
      drawHorn(
        [collar(-0.8, 1.1), collar(0.05, 1.42), collar(0.55, 1.36), collar(0.98, 1.2), collar(0.86, 0.9)],
        side,
        (high, ring, i) => hide(ring > 2 ? -0.8 : high * 0.34 + (ring === 1 ? 0.12 : -0.06) + ((i + ring) % 2) * 0.1),
      );
      drawHorn(hLine, side);
    }

    // Eye socket, calm glowing ember almond eye, and vertical dark slit pupil.
    const socket = [f(0.215, 5.04, 0.71), f(0.315, 5.12, 0.6), f(0.4, 5.13, 0.42), f(0.385, 5.04, 0.42), f(0.3, 5, 0.58)];
    shield(mesh, socket, f(0.33, 5.07, 0.565), [-0.07 * side, 0, -0.05], { color: hex("#0b1a20"), id: 28 }, { color: hex("#0b1a20"), id: 28 });
    const eyePts = [f(0.245, 5.045, 0.695), f(0.32, 5.105, 0.605), f(0.385, 5.105, 0.49), f(0.375, 5.055, 0.49), f(0.31, 5.02, 0.6)];
    const ball = f(0.354, 5.07, 0.604);
    const eyeSink: Vec3 = [-0.05 * side, 0, -0.03];
    eyePts.forEach((p, i) => {
      const q = eyePts[(i + 1) % eyePts.length]!;
      const eyeLook: Look = { color: blend(SERPENT_C.ember, SERPENT_C.emberHot, i < 2 ? 0.65 : 0.2), glow: isDream ? 2.4 : 2.0, id: 40 };
      away(mesh, inside, p, q, ball, eyeLook);
      // Connect eye edge solidly into socket so zero LOOSE pieces.
      away(mesh, inside, p, q, plus(q, eyeSink), { color: hex("#0b1a20"), id: 28 });
      away(mesh, inside, p, plus(q, eyeSink), plus(p, eyeSink), { color: hex("#0b1a20"), id: 28 });
    });
    shield(
      mesh,
      [f(0.337, 5.107, 0.6), f(0.359, 5.103, 0.565), f(0.362, 5.032, 0.572), f(0.34, 5.032, 0.607)],
      f(0.367, 5.07, 0.598),
      [-0.04 * side, 0, -0.04],
      { color: hex("#140508"), id: 29 },
      { color: hex("#140508"), id: 29 },
    );

    // Upper & lower teeth (in dream mode, tucked 1.5-2 cm inward behind the calm closed lips so zero fangs protrude).
    for (const [x, y, z, long, wide] of [
      [0.055, 4.835, 1.2, 0.075, 0.022], [0.14, 4.82, 1.165, 0.185, 0.036], [0.205, 4.79, 1.06, 0.17, 0.034],
      [0.232, 4.81, 0.95, 0.09, 0.025], [0.247, 4.82, 0.86, 0.11, 0.028], [0.265, 4.83, 0.78, 0.1, 0.026],
      [0.29, 4.845, 0.69, 0.13, 0.028], [0.31, 4.855, 0.6, 0.09, 0.024],
    ] as const) {
      const tx = isDream ? x * 0.74 : x;
      const ty = isDream ? y + 0.028 : y;
      const tz = isDream ? z - 0.045 : z;
      drawTooth(f(tx, ty, tz), long * (isDream ? 0.24 : 0.88), wide * (isDream ? 0.72 : 1), 1, -0.01, side);
    }
    for (const [x, y, z, long, wide] of [
      [0.045, 4.41, 1.055, 0.08, 0.02], [0.115, 4.415, 1.045, 0.185, 0.034], [0.165, 4.42, 0.96, 0.17, 0.034],
      [0.18, 4.435, 0.87, 0.1, 0.024], [0.205, 4.46, 0.79, 0.12, 0.026], [0.24, 4.52, 0.68, 0.16, 0.03],
      [0.275, 4.6, 0.58, 0.15, 0.028], [0.315, 4.7, 0.46, 0.1, 0.024],
    ] as const) {
      const tx = isDream ? x * 0.7 : x;
      const ty = isDream ? y - 0.022 : y;
      const tz = isDream ? z - 0.04 : z;
      drawTooth(fj(tx, ty, tz), long * (isDream ? 0.2 : 0.84), wide * (isDream ? 0.68 : 1), -1, -0.012, side);
    }

    // Jaw plates & twin chin spikes.
    const chinPlate = (pts: readonly Vec3[], peak: Vec3, tone: number): void =>
      shield(mesh, pts, peak, [-0.07 * side, 0.01, 0], (i) => hide(tone + (i % 2 ? -0.12 : 0.1)), hide(-0.7));
    chinPlate([fj(0.19, 4.43, 0.98), fj(0.23, 4.47, 0.82), fj(0.35, 4.68, 0.5), fj(0.34, 4.52, 0.5), fj(0.225, 4.35, 0.8), fj(0.185, 4.31, 0.97)], fj(0.275, 4.47, 0.74), 0.12);
    chinPlate([fj(0.35, 4.7, 0.5), fj(0.43, 4.86, 0.24), fj(0.42, 4.78, 0.02), fj(0.4, 4.6, 0.12), fj(0.35, 4.52, 0.46)], fj(0.435, 4.7, 0.28), 0);
    for (const [x, z, long] of [[0.15, 1.0, 0.085], [0.17, 0.87, 0.12]] as const) {
      const base = [fj(x - 0.05, 4.35, z + 0.05), fj(x + 0.06, 4.38, z + 0.04), fj(x + 0.05, 4.39, z - 0.07), fj(x - 0.05, 4.36, z - 0.06)];
      const tip = fj(x + 0.03, 4.335 - long, z - 0.02);
      base.forEach((p, i) => away(mesh, fj(x, 4.39, z), p, base[(i + 1) % 4]!, tip, hide(i < 2 ? 0 : -0.4)));
    }

    // Inner mouth cheek membranes (extend slightly further forward into mouth corner to match side profile).
    const [u0, u1, u2] = [f(0.25, 4.86, 0.82), f(0.35, 4.86, 0.44), f(0.37, 4.8, 0.2)];
    const [l0, l1, l2] = [fj(0.21, 4.5, 0.73), fj(0.32, 4.76, 0.36), fj(0.35, 4.8, 0.14)];
    const [m0, m1] = [mix3(u0, l0, 0.5), mix3(u1, l1, 0.5)];
    const [h0, h1]: [Vec3, Vec3] = [[m0[0] * 0.9, m0[1], m0[2] - 0.03], [m1[0] * 1.02, m1[1], m1[2] - 0.02]];
    const bowl = atHead([0, 4.75, 0.4]);
    for (const [a, b, c, t] of [
      [u0, u1, h0, 0.1], [u1, h1, h0, 0.25], [h0, h1, l1, 0.35], [h0, l1, l0, 0.2], [u1, u2, h1, 0], [h1, u2, l1, 0.1], [l1, u2, l2, 0.1],
    ] as const) {
      away(mesh, bowl, a, b, c, { color: blend(SERPENT_C.gum, SERPENT_C.mouth, t), id: 32 });
      toward(mesh, bowl, a, b, c, { color: blend(SERPENT_C.gum, SERPENT_C.mouth, 0.4 + t), id: 33 });
    }

    // Fan-shaped red gill frills with teal thorn ribs (roots embedded inside cheek at x = 0.38..0.42).
    const behind = atHead([0, 4.8, 0.5]);
    FRILL_RIBS.forEach(({ root, tip }, n) => {
      const [a, b] = [atHead(flipX(root, side)), atHead(flipX(tip, side))];
      const base = [[0, 0.045, 0], [0.012 * side, -0.035, 0.03], [0.012 * side, -0.035, -0.03]].map(([x, y, z]): Vec3 => [a[0] + x!, a[1] + y!, a[2] + z!]);
      const knee = base.map((p): Vec3 => {
        const q = mix3(p, b, 0.55);
        return [q[0] + (p[0] - a[0]) * 0.3 + 0.02 * side, q[1] + (p[1] - a[1]) * 0.3 + 0.012, q[2] + (p[2] - a[2]) * 0.3];
      });
      const middle = mix3(a, b, 0.5);
      base.forEach((p, i) => {
        const j = (i + 1) % 3;
        away(mesh, middle, p, base[j]!, knee[j]!, hide(i ? -0.2 : 0.25));
        away(mesh, middle, p, knee[j]!, knee[i]!, hide(i ? -0.2 : 0.25));
        away(mesh, middle, knee[i]!, knee[j]!, b, hide(i ? -0.3 : 0.1));
      });
      const next = FRILL_RIBS[n + 1];
      if (!next) return;
      const [c, d] = [atHead(flipX(next.root, side)), atHead(flipX(next.tip, side))];
      const inner = mix3(a, c, 0.5);
      const [ra, rb] = [mix3(a, b, 0.94), mix3(c, d, 0.94)];
      const hem = mix3(mix3(a, b, 0.76), mix3(c, d, 0.76), 0.5);
      const crease: Vec3 = [hem[0] - 0.045 * side, hem[1], hem[2] + 0.02];
      const frillCol = isDream ? SERPENT_C.frillDream : SERPENT_C.frill;
      const frillLo = isDream ? SERPENT_C.frillDreamDark : SERPENT_C.frillDark;
      for (const [p, q, r, t] of [[a, ra, crease, 0.05], [a, crease, inner, 0.3], [inner, crease, c, 0.2], [c, crease, rb, 0.42]] as const) {
        away(mesh, behind, p, q, r, { color: blend(frillCol, frillLo, t), id: 30 });
        toward(mesh, behind, p, q, r, { color: blend(frillCol, frillLo, t + 0.35), id: 31 });
      }
    });
  }

  // Faceted nose bridge shields & central crown crest point (softer bevel rim to eliminate dark forehead bar).
  ([[0.98, 0.09], [0.8, 0.1], [0.63, 0.13], [0.45, 0.15], [0.27, 0.16]] as const).forEach(([z, wide], i) => {
    const y = [5.075, 5.12, 5.235, 5.345, 5.375][i]!;
    const back = [5.115, 5.225, 5.34, 5.385, 5.385][i]!;
    shield(
      mesh,
      [
        atHead([0, y - 0.02, z + 0.11]), atHead([wide, y - 0.028, z + 0.03]), atHead([wide * 0.9, back - 0.04, z - 0.14]),
        atHead([0, back + 0.008, z - 0.17]), atHead([-wide * 0.9, back - 0.04, z - 0.14]), atHead([-wide, y - 0.028, z + 0.03]),
      ],
      atHead([0, y + 0.032, z - 0.02]),
      [0, -0.08, 0],
      (n) => hide(0.42 + (n % 2) * 0.14 - (n === 2 || n === 3 ? 0.15 : 0)),
      hide(-0.18),
    );
  });
  for (const side of [1, -1]) {
    away(mesh, atHead([0, 5.2, 0.3]), atHead([0.09 * side, 5.35, 0.32]), atHead([0, 5.35, 0.4]), atHead([0, 5.445, 0.22]), hide(0.48));
    away(mesh, atHead([0, 5.2, 0.3]), atHead([0.09 * side, 5.35, 0.32]), atHead([0, 5.36, 0.06]), atHead([0, 5.445, 0.22]), hide(0.15));
  }

  // Lower jaw loft, tongue, and dark gullet.
  const jawRings = [...JAW].reverse().map((one) => {
    const [first, ...rest] = wholeRing(one as unknown as (typeof SKULL)[number]);
    return [first!, ...rest.reverse()].map((p) => atJaw(p));
  });
  loftFlat(mesh, jawRings, (ring, sideOf) => {
    const s = sideOf < 4 ? sideOf : 7 - sideOf;
    if (ring === JAW.length - 1) return hide(0.15 - s * 0.12);
    if (ring === 0) return hide(-0.4 - s * 0.05);
    return [{ color: blend(SERPENT_C.mouth, SERPENT_C.gum, 0.15), id: 34 }, hide(0.3), hide(-0.05), hide(-0.45)][s]!;
  });
  const gullet = Array.from({ length: 8 }, (_, i): Vec3 => {
    const a = (i / 8) * PI * 2;
    return atHead([Math.cos(a) * 0.31, 4.745 + Math.sin(a) * 0.13, 0.26]);
  });
  gullet.forEach((p, i) => facet(mesh, p, gullet[(i + 1) % 8]!, atHead([0, 4.74, 0.14]), { color: hex("#260810"), id: 35 }));
  const wet = blend(SERPENT_C.mouth, SERPENT_C.gum, 0.55);
  loftFlat(
    mesh,
    ([[0.3, 0.13, 4.59, 0.042], [0.5, 0.145, 4.585, 0.045], [0.7, 0.125, 4.51, 0.038], [0.86, 0.095, 4.45, 0.03], [0.98, 0.03, 4.455, 0.01]] as const).map(
      ([z, w, y, h]): Vec3[] =>
        ([[0, y - h, z], [w, y, z], [w * 0.5, y + h, z], [0, y + h * 0.55, z], [-w * 0.5, y + h, z], [-w, y, z]] as Vec3[]).map((p) => atJaw(p)),
    ),
    (ring, side) => ({ color: blend(wet, hex("#320914"), side === 0 || side === 5 ? 0.65 : 0.18 + (ring % 2) * 0.12), id: 36 }),
  );

  // ---- 7. Throat pouch: bare glowing amber in portrait, covered tightly by dull-hide lids in calm dream (per parts.json settled) ----
  {
    const sides = 14;
    const folds = 5;
    if (isDream) {
      // Closed creased dull-hide throat lids (#454a36 / #272c22, pale olive hem #646a50) tucked naturally under the calm jaw.
      // Shallow throat lids tucked flush under the closed jaw (no sagging sack below the chin).
      const lidRows = [
        [4.74, 0.24, 0.17, 0.24], [4.66, 0.28, 0.21, 0.25], [4.58, 0.29, 0.22, 0.25],
        [4.5, 0.26, 0.19, 0.24], [4.43, 0.2, 0.15, 0.22], [4.37, 0.12, 0.09, 0.2],
      ] as const;
      const core = atHead([0, 4.56, 0.2]);
      const lidPts = lidRows.map(([y, w, dep, fr], n) =>
        Array.from({ length: sides }, (_, i) => {
          const a = ((i + (n % 2) * 0.5) / sides) * PI * 2;
          const rib = 1 + 0.05 * Math.cos(a * 6 + n);
          return atHead([Math.sin(a) * w * rib, y, fr + Math.cos(a) * dep * rib]);
        }),
      );
      const lidTone = (p: Vec3, n: number, i: number): Look => {
        const seam = Math.abs(p[0]) < 0.045 && p[2] > shiftHead[2] + 0.32;
        const base = seam ? SERPENT_C.lidHem : blend(SERPENT_C.lidHide, SERPENT_C.lidDark, (n + i) % 2 ? 0.55 : 0.14);
        // Pulled toward the neck's teal hide so the closed throat reads as part of the serpent, not a brown melon.
        return { color: blend(base, SERPENT_C.scale[1]!, 0.45), id: 45 };
      };
      lidPts.slice(0, -1).forEach((ring, n) =>
        ring.forEach((p, i) => {
          const next = lidPts[n + 1]!;
          const j = (i + 1) % sides;
          away(mesh, core, p, ring[j]!, next[j]!, lidTone(p, n, i));
          away(mesh, core, p, next[j]!, next[i]!, lidTone(next[i]!, n + 1, i));
        }),
      );
      const last = lidPts[lidPts.length - 1]!;
      const bot = atHead([0, 4.33, 0.19]);
      last.forEach((p, i) => away(mesh, core, p, last[(i + 1) % sides]!, bot, { color: blend(SERPENT_C.lidDark, SERPENT_C.deep, 0.5), id: 45 }));
    } else {
      const pouchAt = ([y, wide, deep, front]: (typeof POUCH_ROWS)[number], a: number): Vec3 => {
        const crease = 1 - 0.065 * Math.max(0, Math.cos(a * folds + 0.6)) * smooth(4.05, 4.55, y) + 0.012 * Math.sin(a * 3 + y * 9);
        return atHead([Math.sin(a) * wide * crease, y, front + Math.cos(a) * deep * crease]);
      };
      const core = atHead([0, 4.2, 0.38]);
      const ringsP = POUCH_ROWS.map((row, n) => Array.from({ length: sides }, (_, i) => pouchAt(row, ((i + (n % 2) * 0.5) / sides) * PI * 2)));
      const pouchEdge = hex("#7a2e0b");
      const tone = (p: Vec3, more = 0): Look => {
        const ry = p[1] + cutY - shiftHead[1];
        const rz = p[2] - shiftHead[2];
        const sideEdge = clamp(Math.abs(p[0]) / 0.36, 0, 1);
        const front = Math.max(0, (rz - 0.28) / 0.54);
        const low = clamp((4.58 - ry) / 0.52, 0, 1);
        const fold = Math.max(0, Math.cos(Math.atan2(p[0], rz - 0.36) * folds + 0.6)) * 0.28 * (1 - low * 0.78);
        const glint = Math.max(0, 1 - Math.hypot(p[0] * 0.85, ry - 4.14, (rz - 0.82) * 0.65) / 0.38);
        const k = clamp(0.22 + low * (0.28 + 0.26 * front) + 0.46 * glint + more - fold - sideEdge * sideEdge * 0.14, 0, 1);
        const color = k > 0.58
          ? blend(SERPENT_C.pouchAmber, SERPENT_C.pouchBright, Math.min(1, (k - 0.58) * 2.2))
          : k > 0.22
            ? blend(SERPENT_C.pouchDusk, SERPENT_C.pouchAmber, (k - 0.22) / 0.36)
            : blend(pouchEdge, SERPENT_C.pouchDusk, k / 0.22);
        return { color, id: 42 };
      };
      const avg = (...pts: readonly Vec3[]): Vec3 => [
        pts.reduce((s, p) => s + p[0], 0) / pts.length,
        pts.reduce((s, p) => s + p[1], 0) / pts.length,
        pts.reduce((s, p) => s + p[2], 0) / pts.length,
      ];
      ringsP.slice(0, -1).forEach((ring, n) =>
        ring.forEach((p, i) => {
          const low = ringsP[n + 1]!;
          const shift = n % 2;
          const [q, r, s] = [ring[(i + 1) % sides]!, low[(i + shift) % sides]!, low[(i + shift + sides - 1) % sides]!];
          for (const [a, b, c] of shift ? [[p, q, r], [p, r, low[i]!]] as const : [[p, r, s], [p, q, r]] as const) {
            away(mesh, core, a, b, c, tone(avg(a, b, c, avg(p, q, r, s))));
          }
        }),
      );
      const last = ringsP[ringsP.length - 1]!;
      const bot = atHead([0, 3.795, 0.4]);
      last.forEach((p, i) => away(mesh, core, p, last[(i + 1) % sides]!, bot, tone(atHead([0, 4, 0.6]), -0.1)));
    }
  }

  return mesh;
}

/**
 * Delicate curved silver-teal water ribbons hugging the rising serpent's jaw, gill frills, and arched belly/flanks
 * ("I hear the water run off it when it lifts its head"), cascading smoothly into frothy splash rings on the river below.
 */
function serpentRunoff(): PaintMesh {
  const mesh = new PaintMesh();
  const silverFoam: Look = { color: hex("#94d4cc"), glow: 0.34, map: FINE_STROKES, id: 48 };
  const silverTeal: Look = { color: hex("#66aba5"), glow: 0.22, map: FINE_STROKES, id: 48 };
  const deepWet: Look = { color: hex("#3b7372"), glow: 0.12, map: FINE_STROKES, id: 48 };
  const stream = (pts: readonly Vec3[], wStart: number, wEnd: number, bright: boolean): void => {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [p0, p1] = [pts[i]!, pts[i + 1]!];
      const [k0, k1] = [i / n, (i + 1) / n];
      const w0 = lerp(wStart, wEnd, k0);
      const w1 = lerp(wStart, wEnd, k1);
      const look = bright ? (k0 < 0.35 ? silverFoam : silverTeal) : (k0 < 0.45 ? silverTeal : deepWet);
      const dir = norm(less(p1, p0));
      const sideA = norm(cross(dir, [0, 0, 1]));
      const sideB = norm(cross(dir, [1, 0, 0]));
      for (const s of [sideA, sideB]) {
        if (Math.hypot(...s) < 0.1) continue;
        mesh.twoSided(plus(p0, s, -w0), plus(p0, s, w0), plus(p1, s, w1), plus(p1, s, -w1), look);
      }
    }
  };
  // Anchored cleanly inside lower jaw rim, chin, gill frills, and curving right along the belly/flanks (zero floating start!).
  stream([[0.04, 7.12, 2.22], [0.06, 6.8, 2.15], [0.09, 6.28, 2.02], [0.12, 5.5, 1.92], [0.16, 4.65, 1.85]], 0.02, 0.004, true);
  stream([[-0.22, 7.14, 1.96], [-0.26, 6.78, 1.86], [-0.3, 6.2, 1.72], [-0.35, 5.4, 1.62], [-0.4, 4.5, 1.56]], 0.018, 0.004, false);
  stream([[0.28, 7.15, 1.82], [0.33, 6.76, 1.7], [0.38, 6.15, 1.56], [0.43, 5.35, 1.46], [0.48, 4.45, 1.4]], 0.018, 0.004, true);
  // Gill-frill cascades pouring smoothly down beside the curved neck into the frothy splash collar.
  stream([[0.58, 7.22, 1.2], [0.64, 6.75, 1.02], [0.62, 6.08, 0.86], [0.58, 5.25, 0.72], [0.64, 4.35, 0.74], [0.72, 3.45, 0.82]], 0.024, 0.006, true);
  stream([[-0.58, 7.22, 1.2], [-0.64, 6.76, 1.02], [-0.6, 6.06, 0.84], [-0.56, 5.22, 0.7], [-0.63, 4.32, 0.72], [-0.71, 3.42, 0.8]], 0.022, 0.006, true);
  // Rivulets rooted directly on the throat & upper belly plates, hugging the pale curved belly down to the waterline.
  stream([[0.24, 6.88, 1.38], [0.24, 6.28, 0.94], [0.24, 5.55, 0.56], [0.26, 4.72, 0.36], [0.3, 3.78, 0.42]], 0.02, 0.006, false);
  stream([[-0.24, 6.88, 1.38], [-0.24, 6.26, 0.92], [-0.24, 5.52, 0.54], [-0.27, 4.68, 0.34], [-0.31, 3.74, 0.4]], 0.02, 0.006, true);
  stream([[0.46, 6.6, 0.98], [0.5, 5.88, 0.56], [0.55, 5.05, 0.32], [0.62, 4.15, 0.36], [0.68, 3.2, 0.48]], 0.02, 0.006, false);
  return mesh;
}

/** Frothy white-teal splash rings churning on the dark river where water cascades off the rising serpent in Shot 1. */
function serpentSplash(): PaintMesh {
  const mesh = new PaintMesh();
  const id = 82;
  const froth: Look = { color: hex("#bceae4"), glow: 0.52, map: FINE_STROKES, id };
  const foam: Look = { color: hex("#7bc5be"), glow: 0.34, map: LONG_STROKES, id };
  const edge: Look = { color: hex("#1a4d4e"), glow: 0.05, map: LONG_STROKES, id };
  const ring = (rIn: number, rMid: number, rOut: number, yMid: number, spokes: number, seed: number): void => {
    const up: Vec3 = [0, 1, 0];
    const p = (r: number, y: number, i: number): Vec3 => {
      const a = (i / spokes) * PI * 2;
      const w = 1 + 0.1 * Math.sin(a * 5 + seed) + 0.06 * Math.cos(a * 7 - seed);
      return [Math.cos(a) * r * w, y, Math.sin(a) * r * w * 1.12];
    };
    for (let i = 0; i < spokes; i++) {
      const j = (i + 1) % spokes;
      const [i0, i1, m0, m1, o0, o1] = [p(rIn, 0.02, i), p(rIn, 0.02, j), p(rMid, yMid, i), p(rMid, yMid, j), p(rOut, 0.01, i), p(rOut, 0.01, j)];
      triGrad(mesh, i0, up, edge, i1, up, edge, m1, up, froth);
      triGrad(mesh, i0, up, edge, m1, up, froth, m0, up, froth);
      triGrad(mesh, m0, up, foam, m1, up, foam, o1, up, edge);
      triGrad(mesh, m0, up, foam, o1, up, edge, o0, up, edge);
    }
  };
  ring(0.75, 1.05, 1.38, 0.16, 28, 0.4);
  ring(1.52, 1.78, 2.08, 0.1, 32, 2.1);
  return mesh;
}

/**
 * Sleek half-submerged horned river serpent silhouette gliding through the storm waves beside the bridge in Shot 0:
 * undulating scaly dorsal arches, ember-red dorsal spines, and a low horned dragon crown with tapered swept horns
 * and glowing ember eyes skimming just above the surging sea-green water.
 */
function serpentSwimBack(): PaintMesh {
  const mesh = new PaintMesh();
  const body = spineThrough([
    [0.05, -0.95, -5.2], [0.22, 0.16, -3.6], [0.1, 0.72, -1.9], [-0.08, 0.22, -0.2],
    [-0.18, 0.66, 1.4], [-0.06, 0.26, 3.0], [0.0, 0.42, 4.2], [0.0, 0.22, 5.1],
  ]);
  const rings = 22;
  const sides = 10;
  const ringAt = (n: number): Vec3[] => {
    const d = (n / rings) * body.long;
    const { p, left, up } = body.at(d);
    const bulge = Math.sin((n / rings) * PI);
    const [rx, ry] = [0.36 + 0.34 * bulge, 0.32 + 0.28 * bulge];
    return Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * PI * 2;
      return plus(plus(p, left, Math.cos(a) * rx), up, Math.sin(a) * ry);
    });
  };
  for (let n = 0; n < rings; n++) {
    const [a, b] = [ringAt(n), ringAt(n + 1)];
    const mid = body.at(((n + 0.5) / rings) * body.long).p;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const scaleCol = SERPENT_C.scale[(n + i) % SERPENT_C.scale.length]!;
      const look: Look = { color: blend(scaleCol, SERPENT_C.deep, 0.28), id: 4 + ((n + i) % 12) };
      away(mesh, mid, a[i]!, a[j]!, b[j]!, look);
      away(mesh, mid, a[i]!, b[j]!, b[i]!, look);
    }
  }
  // Jagged ember-red dorsal spines cutting above the water line along both arches.
  for (let i = 2; i < rings - 3; i++) {
    const d = (i / rings) * body.long;
    const { p, left, up, belly } = body.at(d);
    if (p[1] < -0.05) continue;
    const h = 0.36 + 0.32 * Math.sin(((i - 1) / (rings - 4)) * PI);
    const baseA = plus(p, belly, 0.32);
    const baseB = plus(p, belly, -0.4);
    const peak = plus(plus(p, up, 0.45 + h), belly, -0.22);
    const ribL = plus(plus(p, up, 0.28), left, 0.08);
    const ribR = plus(plus(p, up, 0.28), left, -0.08);
    const finLook: Look = { color: i % 2 ? SERPENT_C.finLight : SERPENT_C.fin, id: 60 };
    const darkLook: Look = { color: SERPENT_C.finDark, id: 61 };
    away(mesh, p, baseA, ribL, peak, finLook);
    away(mesh, p, ribL, baseB, peak, darkLook);
    away(mesh, p, baseB, ribR, peak, darkLook);
    away(mesh, p, ribR, baseA, peak, finLook);
  }
  // Half-submerged dragon head with tapered faceted swept-back horns & glowing ember eyes (z ≈ 3.8..5.5).
  const headBase: Vec3 = [0, 0.34, 4.3];
  const hideSwim = (k: number): Look => ({ color: blend(SERPENT_C.scale[0]!, k > 0 ? SERPENT_C.bright : SERPENT_C.deep, Math.abs(k)), id: 20 });
  const snoutRings: Vec3[][] = [
    [[0, 0.04, 3.8], [0.46, 0.24, 3.8], [0.4, 0.68, 3.8], [0, 0.8, 3.8], [-0.4, 0.68, 3.8], [-0.46, 0.24, 3.8]],
    [[0, 0.05, 4.42], [0.43, 0.25, 4.42], [0.34, 0.66, 4.42], [0, 0.75, 4.42], [-0.34, 0.66, 4.42], [-0.43, 0.25, 4.42]],
    [[0, 0.07, 5.02], [0.29, 0.23, 5.02], [0.22, 0.49, 5.02], [0, 0.56, 5.02], [-0.22, 0.49, 5.02], [-0.29, 0.23, 5.02]],
    [[0, 0.09, 5.48], [0.16, 0.2, 5.48], [0.11, 0.36, 5.48], [0, 0.4, 5.48], [-0.11, 0.36, 5.48], [-0.16, 0.2, 5.48]],
  ];
  loftFlat(mesh, snoutRings, (r, s) => hideSwim(s === 2 || s === 3 ? 0.28 - r * 0.05 : -0.22));
  // Tapered curved faceted horns (6-sided, sweeping gracefully back to crisp pointed tips!).
  const taperedHorn = (pts: readonly (readonly [number, number, number, number])[], side: number): void => {
    const hSides = 6;
    const hRings = pts.map(([x, y, z, r], n): Vec3[] => {
      const [a, b] = [pts[Math.max(0, n - 1)]!, pts[Math.min(pts.length - 1, n + 1)]!];
      const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const u = norm([-t[0] * t[1], 1 - t[1] * t[1], -t[2] * t[1]]);
      const v = cross(t, u);
      return Array.from({ length: hSides }, (_, i): Vec3 => {
        const ang = (i / hSides) * PI * 2;
        const [ca, sa] = [Math.cos(ang) * r, Math.sin(ang) * r * 0.85];
        return flipX([x + u[0] * ca + v[0] * sa, y + u[1] * ca + v[1] * sa, z + u[2] * ca + v[2] * sa], side);
      });
    });
    for (let n = 0; n < hRings.length - 1; n++) {
      const mid = flipX(mix3([pts[n]![0], pts[n]![1], pts[n]![2]], [pts[n + 1]![0], pts[n + 1]![1], pts[n + 1]![2]], 0.5), side);
      for (let i = 0; i < hSides; i++) {
        const j = (i + 1) % hSides;
        const hi = Math.cos(((i + 0.5) / hSides) * PI * 2);
        const hLook: Look = { color: hi > 0 ? blend(SERPENT_C.horn, SERPENT_C.hornLight, hi) : blend(SERPENT_C.horn, SERPENT_C.hornDark, -hi), id: 24 };
        away(mesh, mid, hRings[n]![i]!, hRings[n]![j]!, hRings[n + 1]![j]!, hLook);
        away(mesh, mid, hRings[n]![i]!, hRings[n + 1]![j]!, hRings[n + 1]![i]!, hLook);
      }
    }
  };
  const eyeLook: Look = { color: SERPENT_C.emberHot, glow: 2.0, map: FINE_STROKES, id: 40 };
  for (const side of [1, -1]) {
    taperedHorn([[0.22, 0.65, 4.22, 0.1], [0.36, 0.78, 3.85, 0.082], [0.5, 0.96, 3.45, 0.055], [0.64, 1.24, 3.02, 0.008]], side);
    taperedHorn([[0.34, 0.52, 4.12, 0.092], [0.5, 0.6, 3.74, 0.07], [0.66, 0.72, 3.36, 0.045], [0.8, 0.92, 3.02, 0.007]], side);
    // Scowling brow ridge + glowing ember almond eye on each side of the low gliding head.
    shield(
      mesh,
      [flipX([0.14, 0.52, 4.98], side), flipX([0.32, 0.62, 4.74], side), flipX([0.42, 0.72, 4.38], side), flipX([0.28, 0.78, 4.32], side)],
      flipX([0.33, 0.72, 4.6], side),
      [-0.08 * side, -0.05, 0],
      hideSwim(0.32),
      hideSwim(-0.4),
    );
    const ePts: Vec3[] = [
      flipX([0.33, 0.5, 4.78], side), flipX([0.39, 0.56, 4.62], side), flipX([0.41, 0.5, 4.48], side), flipX([0.37, 0.44, 4.64], side),
    ];
    const ePeak = flipX([0.43, 0.5, 4.64], side);
    ePts.forEach((p, i) => away(mesh, headBase, p, ePts[(i + 1) % 4]!, ePeak, eyeLook));
  }
  return mesh;
}

/** Thin open concentric foam rings & trailing V-wake surface ripples behind the submerged neck (zero flat octagon). */
function serpentWake(): PaintMesh {
  const mesh = new PaintMesh();
  const wakeId = 80;
  const up: Vec3 = [0, 1, 0];
  const foam: Look = { color: hex("#6bb3ab"), glow: 0.28, map: LONG_STROKES, id: wakeId };
  const fade: Look = { color: hex("#11343a"), glow: 0.02, map: LONG_STROKES, id: wakeId };
  const openRing = (rIn: number, rMid: number, rOut: number, yPeak: number, spokes: number, seed: number): void => {
    const pt = (r: number, y: number, i: number): Vec3 => {
      const a = (i / spokes) * PI * 2;
      const wave = 1 + 0.08 * Math.sin(a * 4 + seed) + 0.05 * Math.cos(a * 6 - seed);
      return [Math.cos(a) * r * wave, y, Math.sin(a) * r * wave * 1.24];
    };
    for (let i = 0; i < spokes; i++) {
      const j = (i + 1) % spokes;
      const [i0, i1, m0, m1, o0, o1] = [pt(rIn, 0.02, i), pt(rIn, 0.02, j), pt(rMid, yPeak, i), pt(rMid, yPeak, j), pt(rOut, 0.02, i), pt(rOut, 0.02, j)];
      triGrad(mesh, i0, up, fade, i1, up, fade, m1, up, foam);
      triGrad(mesh, i0, up, fade, m1, up, foam, m0, up, foam);
      triGrad(mesh, m0, up, foam, m1, up, foam, o1, up, fade);
      triGrad(mesh, m0, up, foam, o1, up, fade, o0, up, fade);
    }
  };
  openRing(0.74, 0.96, 1.22, 0.14, 32, 0.3);
  openRing(1.52, 1.72, 1.98, 0.09, 32, 1.9);
  // Twin delicate V-wake surface ripples trailing behind the gliding head (-z).
  for (const side of [-1, 1] as const) {
    const steps = 8;
    for (let k = 0; k < steps; k++) {
      const [t0, t1] = [k / steps, (k + 1) / steps];
      const [z0, z1] = [0.7 - t0 * 6.2, 0.7 - t1 * 6.2];
      const [x0, x1] = [side * (0.55 + t0 * 1.45), side * (0.55 + t1 * 1.45)];
      const [w0, w1] = [0.22 * (1 - t0 * 0.45), 0.22 * (1 - t1 * 0.45)];
      const [y0, y1] = [0.12 * (1 - t0 * 0.65), 0.12 * (1 - t1 * 0.65)];
      triGrad(mesh, [x0 - w0, 0.02, z0], up, fade, [x0, y0, z0], up, foam, [x1, y1, z1], up, foam);
      triGrad(mesh, [x0 - w0, 0.02, z0], up, fade, [x1, y1, z1], up, foam, [x1 - w1, 0.02, z1], up, fade);
      triGrad(mesh, [x0, y0, z0], up, foam, [x0 + w0, 0.02, z0], up, fade, [x1 + w1, 0.02, z1], up, fade);
      triGrad(mesh, [x0, y0, z0], up, foam, [x1 + w1, 0.02, z1], up, fade, [x1, y1, z1], up, foam);
    }
  }
  return mesh;
}

/**
 * Soft warm ember-orange reflection sheen lying flush on the wet bridge planks directly beneath a lit lantern.
 * Outer rim uses glow = 0 matching the shaded plank tone so it blends seamlessly with zero dark oval border!
 */
function lampPool(state: "on" | "dim"): PaintMesh {
  const mesh = new PaintMesh();
  const id = 95;
  const up: Vec3 = [0, 1, 0];
  const core: Look = state === "on"
    ? { color: hex("#f28b26"), glow: 0.72, map: FINE_STROKES, id }
    : { color: hex("#b5561e"), glow: 0.34, map: FINE_STROKES, id };
  const mid: Look = state === "on"
    ? { color: hex("#9c4e1c"), glow: 0.36, map: FINE_STROKES, id }
    : { color: hex("#663218"), glow: 0.16, map: FINE_STROKES, id };
  // Shaded outer rim (glow: 0) inherits exact plank blue-indigo night lighting so there is ZERO dark rug seam!
  const rim: Look = { color: hex("#283546"), skin: Skin.wood, glow: 0, map: FINE_STROKES, id };
  const spokes = 20;
  const [rx0, rz0] = [0.38, 0.48];
  const [rx1, rz1] = [0.95, 1.2];
  const [rx2, rz2] = [1.45, 1.85];
  const center: Vec3 = [0, 0.015, 0];
  const ringPt = (rx: number, rz: number, y: number, i: number): Vec3 => {
    const a = (i / spokes) * PI * 2;
    return [Math.cos(a) * rx, y, Math.sin(a) * rz];
  };
  for (let i = 0; i < spokes; i++) {
    const j = (i + 1) % spokes;
    const [a0, a1] = [ringPt(rx0, rz0, 0.014, i), ringPt(rx0, rz0, 0.014, j)];
    const [b0, b1] = [ringPt(rx1, rz1, 0.012, i), ringPt(rx1, rz1, 0.012, j)];
    const [c0, c1] = [ringPt(rx2, rz2, 0.008, i), ringPt(rx2, rz2, 0.008, j)];
    triGrad(mesh, center, up, core, a1, up, mid, a0, up, mid);
    triGrad(mesh, a0, up, mid, a1, up, mid, b1, up, rim);
    triGrad(mesh, a0, up, mid, b1, up, rim, b0, up, rim);
    triGrad(mesh, b0, up, rim, b1, up, rim, c1, up, rim);
    triGrad(mesh, b0, up, rim, c1, up, rim, c0, up, rim);
  }
  return mesh;
}

/** Continuous gap-free swept tube along a 3D control path (for smooth wrought-iron arches & scrolls). */
function sweptTube(mesh: PaintMesh, knots: readonly Vec3[], radius: number, sides: number, look: Look, stepsPerSeg = 4): void {
  const pts: Vec3[] = [];
  const last = knots.length - 1;
  for (let i = 0; i < last; i++) {
    const [b, c] = [knots[i]!, knots[i + 1]!];
    const [a, d] = [knots[i - 1] ?? plus(b, less(c, b), -1), knots[i + 2] ?? plus(c, less(c, b), 1)];
    for (let n = 0; n < stepsPerSeg; n++) {
      const k = n / stepsPerSeg;
      const [k2, k3] = [k * k, k * k * k];
      pts.push([
        0.5 * (2 * b[0] + (c[0] - a[0]) * k + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * k2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * k3),
        0.5 * (2 * b[1] + (c[1] - a[1]) * k + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * k2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * k3),
        0.5 * (2 * b[2] + (c[2] - a[2]) * k + (2 * a[2] - 5 * b[2] + 4 * c[2] - d[2]) * k2 + (3 * b[2] - a[2] - 3 * c[2] + d[2]) * k3),
      ]);
    }
  }
  pts.push(knots[last]!);
  const rings: Vec3[][] = pts.map((p, i) => {
    const t = norm(less(pts[Math.min(pts.length - 1, i + 1)]!, pts[Math.max(0, i - 1)]!));
    const u: Vec3 = [1, 0, 0]; // curve lies in the y-z plane, so +x is always cleanly perpendicular!
    const v = norm(cross(t, u));
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const ang = (s / sides) * PI * 2;
      return plus(plus(p, u, Math.cos(ang) * radius), v, Math.sin(ang) * radius);
    });
  });
  loftFlat(mesh, rings, () => look, "both");
}

/**
 * Bridge iron lamp post (260 cm tall — continuous gap-free swept wrought-iron swan-neck bracket,
 * curved wrought-iron S-scroll brace, muted antique-brass accents, hexagonal tapered lantern with
 * angled iron cage ribs, and ember-orange glass + inner flame core).
 */
export function bridgeLamp(state: "on" | "dim" | "off" = "on"): PaintMesh {
  const mesh = new PaintMesh();
  const iron: Look = { color: hex("#1b2230"), map: FINE_STROKES, id: 90 };
  const ironHi: Look = { color: hex("#2e3b4f"), map: FINE_STROKES, id: 91 };
  const brass: Look = { color: hex("#7c5d2c"), map: FINE_STROKES, id: 92 };
  const glass: Look =
    state === "on"
      ? { color: hex("#eb841e"), glow: 1.9, map: FINE_STROKES, id: 93 }
      : state === "dim"
        ? { color: hex("#a85120"), glow: 0.65, map: FINE_STROKES, id: 93 }
        : { color: hex("#152338"), glow: 0, map: FINE_STROKES, id: 93 };
  const glassCore: Look =
    state === "on"
      ? { color: hex("#ffbc48"), glow: 2.55, map: FINE_STROKES, id: 93 }
      : state === "dim"
        ? { color: hex("#d97828"), glow: 0.95, map: FINE_STROKES, id: 93 }
        : { color: hex("#1b2d45"), glow: 0, map: FINE_STROKES, id: 93 };

  // Cast-iron stepped octagonal plinth & fluted tapered column (0..2.32 m).
  mesh.lathe(0, 0, 0, [
    [0.155, 0], [0.155, 0.06], [0.135, 0.09], [0.132, 0.14], [0.105, 0.2], [0.095, 0.44],
    [0.112, 0.48], [0.092, 0.53], [0.068, 0.58], [0.056, 1.54], [0.072, 1.6], [0.052, 1.66],
    [0.044, 2.12], [0.076, 2.18], [0.062, 2.24], [0.036, 2.3], [0, 2.34],
  ], iron, 8);
  // Subtle cast-iron collar rings & muted antique-brass neck band.
  mesh.lathe(0, 0.45, 0, [[0.104, 0], [0.122, 0.035], [0.104, 0.07]], ironHi, 8);
  mesh.lathe(0, 1.56, 0, [[0.064, 0], [0.08, 0.035], [0.064, 0.07]], ironHi, 8);
  mesh.lathe(0, 2.15, 0, [[0.066, 0], [0.082, 0.025], [0.066, 0.05]], brass, 8);

  // Continuous gap-free swept wrought-iron swan-neck arch reaching exactly 2.60 m and curving cleanly into lantern crown at z = 0.40.
  const lz = 0.4;
  sweptTube(
    mesh,
    [[0, 2.2, 0], [0, 2.4, 0.035], [0, 2.535, 0.12], [0, 2.58, 0.24], [0, 2.53, 0.35], [0, 2.42, lz]],
    0.019,
    8,
    iron,
    4,
  );
  // Solid hanger stem joining arch tip straight down into lantern hood & top of glass.
  mesh.bar([0, 2.28, lz], [0, 2.46, lz], 0.017, iron, 6);
  // Graceful curved wrought-iron S-scroll brace seated solidly into post & swan-neck underside (zero gap).
  sweptTube(
    mesh,
    [[0, 1.82, 0], [0, 1.92, 0.1], [0, 2.08, 0.14], [0, 2.24, 0.12], [0, 2.41, 0.175], [0, 2.58, 0.24]],
    0.012,
    6,
    ironHi,
    4,
  );
  // Small dark wrought-iron lower C-curl reinforcing the bracket root cleanly into the post.
  sweptTube(
    mesh,
    [[0, 2.02, 0], [0, 2.06, 0.075], [0, 1.98, 0.1], [0, 1.92, 0.055], [0, 1.92, 0]],
    0.009,
    5,
    iron,
    3,
  );

  // Hanging hexagonal lantern centered at (0, y, lz): 3-tier vertical warm ember-orange gradient glass, pagoda hood, lower bezel & finial.
  mesh.lathe(0, 2.02, lz, [[0.06, 0], [0.094, 0.04], [0.109, 0.115]], glass, 6);
  mesh.lathe(0, 2.13, lz, [[0.108, 0], [0.124, 0.095]], glassCore, 6);
  mesh.lathe(0, 2.22, lz, [[0.123, 0], [0.138, 0.08], [0.12, 0.14], [0, 0.14]], glass, 6);
  mesh.lathe(0, 2.31, lz, [[0.12, 0], [0.165, 0], [0.168, 0.022], [0.132, 0.06], [0.068, 0.125], [0.032, 0.165], [0.022, 0.195], [0, 0.21]], iron, 6);
  mesh.lathe(0, 1.92, lz, [[0, 0], [0.024, 0.035], [0.052, 0.085], [0.094, 0.12], [0.098, 0.145], [0.05, 0.145]], iron, 6);
  mesh.lathe(0, 1.94, lz, [[0.018, 0], [0.036, 0.026], [0.018, 0.052]], brass, 6);
  // Six slim angled iron cage ribs following the exact tapered hexagonal corners of the glass.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    mesh.bar([ca * 0.092, 2.04, lz + sa * 0.092], [ca * 0.145, 2.33, lz + sa * 0.145], 0.012, iron, 4);
  }
  return mesh;
}

// ---------- The Stormy Broken Iron Bridge, Storm-Night Sky Dome & Dark Sea-Green River ----------

const WATER_Y = -2.25;
const DECK_W = 2.1; // half width: x in [-2.1, +2.1]
// 5 lamp posts strictly along the intact bridge deck (z = +7 is the last lamp before the broken end at z = +11.5).
const LAMP_Z = [-21, -14, -7, 0, 7] as const;
const LAMP_X = -1.96;

function room(): Elsewhere {
  const mesh = new PaintMesh();
  const brick = bricks(mesh);
  const next = random(66);

  // ---- 0. Seamless brooding storm-night cyclorama (4-wall diagonal diamond around (0, +9.2) with constant N = [0, 0, 1]) ----
  // Every wall runs at ~45° so |dx/ds| >= 0.62 everywhere (ZERO stroke stretching!) and |N.z| > |N.x| everywhere (ZERO 45° vertical seams!).
  // East corner (+38, +9.2) sits strictly in the dead gap between Shot 3's right edge (z < +8.3) and Shot 1's left edge (z > +10.1)!
  const skyId = mesh.freshId();
  const stormBands = [
    [-3.0, 1.0, hex("#0a1c22"), 0.24],
    [-1.4, 1.0, hex("#2b6664"), 0.58], // misty sickly sea-green storm-horizon glow separating dark river from storm sky!
    [0.5, 1.0, hex("#1a434c"), 0.42],
    [3.0, 0.99, hex("#141a3a"), 0.24],
    [6.2, 0.97, hex("#332258"), 0.56], // murky storm-violet cloud band framing the serpent's horns!
    [9.8, 0.95, hex("#3a6a66"), 0.6], // swirling sickly sea-green upper cloud ribbon echoing dream_bridge.jpg!
    [13.8, 0.92, hex("#16183a"), 0.26],
    [18.2, 0.88, hex("#2e2052"), 0.5],
    [23.0, 0.83, hex("#2b5658"), 0.46],
    [28.5, 0.77, hex("#121530"), 0.24],
    [34.5, 0.7, hex("#0a0e22"), 0.18],
  ] as const;
  const skySpokes = 48;
  const skyPt = (idx: number, bIdx: number): Vec3 => {
    const [y, s] = stormBands[bIdx]!;
    const a = (idx / skySpokes) * PI * 2;
    // Smooth horizontal curve across North/South (zero V-crease in s0/s1/s2!) + 45-deg tangent near z=+9.2 (zero stretching in s1/s3!).
    const sa = Math.sin(a);
    const x = Math.cos(a) * (26.0 + 22.0 * (1 - Math.abs(sa))) * s;
    const z = 9.2 + sa * 45.0 * s;
    return [x, y, z];
  };
  const skyLookAt = (idx: number, bIdx: number): Look => {
    const a = (idx / skySpokes) * PI * 2;
    const [, , base, gBase] = stormBands[bIdx]!;
    const waveA = 0.5 + 0.5 * Math.sin(a * 3 + bIdx * 0.72);
    const waveB = 0.5 + 0.5 * Math.cos(a * 5 - bIdx * 0.95);
    const bandShift = 0.5 + 0.5 * Math.sin(a * 2 + bIdx * 1.15);
    let col: Rgb = base;
    let glow: number = gBase;
    if (bIdx >= 3) {
      const violet = hex("#3a2460");
      const seaMist = hex("#4a7d75");
      const indigo = hex("#0f132e");
      col = blend(col, violet, waveA * 0.55);
      col = blend(col, seaMist, waveB * bandShift * 0.58);
      col = blend(col, indigo, (1 - waveA) * (1 - waveB) * 0.65);
      glow = clamp(gBase + waveB * bandShift * 0.24 - (1 - waveA) * 0.12, 0.16, 0.82);
    } else if (bIdx === 1) {
      col = blend(base, hex("#4b867d"), waveA * 0.45);
      glow = gBase + waveA * 0.12;
    }
    return { color: col, glow, map: LONG_STROKES, id: skyId };
  };
  const skyNorm: Vec3 = [0, 0, 1];
  for (let b = 0; b < stormBands.length - 1; b++) {
    for (let i = 0; i < skySpokes; i++) {
      const [p0, p1, p2, p3] = [skyPt(i, b), skyPt(i + 1, b), skyPt(i + 1, b + 1), skyPt(i, b + 1)];
      const [l0, l1, l2, l3] = [skyLookAt(i, b), skyLookAt(i + 1, b), skyLookAt(i + 1, b + 1), skyLookAt(i, b + 1)];
      triGrad(mesh, p0, skyNorm, l0, p1, skyNorm, l1, p2, skyNorm, l2);
      triGrad(mesh, p0, skyNorm, l0, p2, skyNorm, l2, p3, skyNorm, l3);
    }
  }

  // ---- 1. Wide choppy dark sea-green river extending past all 4 sky walls: smooth vertex normals & colour (ZERO seams!) ----
  const waterId = mesh.freshId();
  const riverFar: Look = { color: hex("#081d23"), map: LONG_STROKES, id: waterId };
  mesh.quad([-52, WATER_Y - 1.1, 56], [52, WATER_Y - 1.1, 56], [52, WATER_Y - 1.1, -50], [-52, WATER_Y - 1.1, -50], riverFar, [0, 1, 0]);

  const seaTrough = hex("#092228");
  const seaMid = hex("#0f353b");
  const seaCrest = hex("#1d5050");
  const seaGlint = hex("#3b7972");
  const gridN = 64;
  const xMin = -48;
  const xMax = 48;
  const zMin = -44;
  const zMax = 56;
  const waveY = (x: number, z: number): number => {
    const edge = clamp(1 - Math.hypot(x / 42, (z - 3) / 47), 0, 1);
    const swell =
      0.2 * Math.sin(x * 0.34 + z * 0.21) +
      0.14 * Math.cos(x * 0.23 - z * 0.39) +
      0.08 * Math.sin(x * 0.68 + z * 0.52);
    return WATER_Y + swell * smooth(0, 0.16, edge);
  };
  const waterVert = (x: number, z: number): { p: Vec3; n: Vec3; look: Look } => {
    const y = waveY(x, z);
    const e = 0.25;
    const dydx = (waveY(x + e, z) - waveY(x - e, z)) / (2 * e);
    const dydz = (waveY(x, z + e) - waveY(x, z - e)) / (2 * e);
    const n = norm([-dydx * 0.65, 1, -dydz * 0.65]);
    const k = clamp((y - WATER_Y + 0.32) / 0.64, 0, 1);
    const col = k > 0.78 ? blend(seaCrest, seaGlint, (k - 0.78) / 0.22) : k > 0.38 ? blend(seaMid, seaCrest, (k - 0.38) / 0.4) : blend(seaTrough, seaMid, k / 0.38);
    const glow = k > 0.8 ? (k - 0.8) * 0.65 : 0;
    return { p: [x, y, z], n, look: { color: col, glow, map: LONG_STROKES, id: waterId } };
  };
  const cellX = (xMax - xMin) / gridN;
  const cellZ = (zMax - zMin) / gridN;
  for (let gx = 0; gx < gridN; gx++) {
    for (let gz = 0; gz < gridN; gz++) {
      const [x0, x1] = [xMin + gx * cellX, xMin + (gx + 1) * cellX];
      const [z0, z1] = [zMin + gz * cellZ, zMin + (gz + 1) * cellZ];
      const [a, b, c, d] = [waterVert(x0, z1), waterVert(x1, z1), waterVert(x1, z0), waterVert(x0, z0)];
      triGrad(mesh, a.p, a.n, a.look, b.p, b.n, b.look, c.p, c.n, c.look);
      triGrad(mesh, a.p, a.n, a.look, c.p, c.n, c.look, d.p, d.n, d.look);
    }
  }

  // ---- 2. Storm-lashed broken iron bridge deck, girders, stone piers & bent railings (z in [-34, +11.5]) ----
  const ironDark: Look = { color: hex("#171f2e"), map: FINE_STROKES, id: mesh.freshId() };
  const ironSteel: Look = { color: hex("#273548"), map: FINE_STROKES, id: mesh.freshId() };
  const ironRust: Look = { color: hex("#4d393d"), map: FINE_STROKES, id: mesh.freshId() };
  const plankA: Look = { color: hex("#1e2937"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  const plankB: Look = { color: hex("#283646"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  const plankC: Look = { color: hex("#23323e"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  const stonePier: Look = { color: hex("#243245"), skin: Skin.stone, id: mesh.freshId() };
  const stoneCap: Look = { color: hex("#3b4e63"), skin: Skin.stone, id: mesh.freshId() };

  // Weathered storm-lashed timber/iron deck planks with wet sheen streaks & jagged shattered break at z = +5.8..+9.4!
  const deckEnd = 9.4;
  for (let z = -34; z < deckEnd; z += 0.56) {
    const brokenZone = z > 5.8;
    const wearZone = z > 1.8 && z <= 5.8;
    if (brokenZone && next() < 0.26) continue;
    const ragged = brokenZone ? (z - 5.8) * 0.56 + next() * 0.55 : 0;
    const xL = -DECK_W + 0.14 + (brokenZone && next() < 0.45 ? next() * 0.48 : 0);
    const xR = DECK_W - 0.14 - ragged;
    if (xR - xL < 0.52) continue;
    const tiltY = (next() - 0.5) * (brokenZone ? 0.065 : wearZone ? 0.028 : 0.014);
    const roll = next();
    const look = roll > 0.66 ? plankB : roll > 0.33 ? plankA : plankC;
    const gap = brokenZone ? 0.44 : wearZone && next() < 0.28 ? 0.47 : 0.5;
    brick([xL, xR], [-0.14 + tiltY, tiltY], [z, z + gap], look, "");
  }
  // 2 skewed loose weathered planks near Idris (no pasted flat green rectangles!).
  mesh.bar([-1.15, 0.022, 4.45], [0.35, -0.01, 4.78], 0.085, plankB, 4);
  mesh.bar([0.4, 0.02, 5.52], [1.7, -0.02, 5.28], 0.08, plankC, 4);
  // Splintered snapped planks angling downward off the broken bridge edge (echoes dream_bridge.jpg!).
  for (const [px, pz, drop] of [[-1.1, 8.6, 0.85], [0.15, 8.2, 1.05], [1.0, 7.6, 0.95], [-0.45, 9.1, 1.2], [1.45, 6.7, 0.8]] as const) {
    mesh.bar([px, -0.04, pz], [px + 0.16, -drop, pz + 1.65], 0.08, plankB, 4);
  }
  // Longitudinal riveted steel deck wheel-guards along both curbs.
  for (const side of [-1, 1] as const) {
    const gx = side * (DECK_W - 0.24);
    brick([gx - 0.06, gx + 0.06], [0, 0.05], [-34, side < 0 ? 8.8 : 6.8], ironSteel, "b");
  }
  // Twisted broken iron stringers jutting jaggedly out over the stormy river past the shattered deck.
  for (const [sx, len, sag] of [[-1.85, 3.6, 0.75], [-0.68, 2.9, 1.0], [0.55, 2.3, 1.25], [1.75, 2.0, 0.95]] as const) {
    mesh.bar([sx, -0.18, 7.6], [sx + (sx > 0 ? 0.2 : -0.14), -0.18 - sag, 7.6 + len], 0.075, ironRust, 4);
  }

  // Heavy riveted side I-beams, curb flanges & cross-braced under-deck structure.
  for (const side of [-1, 1] as const) {
    const x0 = side < 0 ? -DECK_W - 0.14 : DECK_W - 0.12;
    const x1 = side < 0 ? -DECK_W + 0.12 : DECK_W + 0.14;
    const zMax = side < 0 ? 9.5 : 7.8;
    brick([x0, x1], [-0.46, 0.18], [-34, zMax], ironDark, "");
    brick([x0 - 0.05, x1 + 0.05], [0.16, 0.24], [-34, zMax], ironSteel, "");
    brick([x0 - 0.05, x1 + 0.05], [-0.52, -0.44], [-34, zMax], ironSteel, "");
  }
  for (let z = -33.6; z <= 7.8; z += 2.8) {
    brick([-DECK_W, DECK_W], [-0.56, -0.16], [z - 0.1, z + 0.1], ironDark, "");
  }

  // Stone bridge piers with rounded cutwaters + arched steel under-spans seated cleanly INSIDE each pier!
  const pierZs = [-28, -14, 0, 14] as const;
  for (const pz of pierZs) {
    if (pz > 10) continue; // broken span ends before pier +14
    brick([-DECK_W - 0.42, DECK_W + 0.42], [WATER_Y - 0.5, -0.52], [pz - 0.72, pz + 0.72], stonePier, "");
    brick([-DECK_W - 0.56, DECK_W + 0.56], [-0.72, -0.48], [pz - 0.86, pz + 0.86], stoneCap, "");
    for (const s of [-1, 1] as const) {
      mesh.lathe(s * (DECK_W + 0.42), WATER_Y - 0.5, pz, [[0.72, 0], [0.72, -0.52 - (WATER_Y - 0.5)]], { ...stonePier, map: FINE_STROKES }, 10);
    }
    const collar: Look = { color: hex("#235c5a"), map: LONG_STROKES, id: waterId };
    for (const s of [-1, 1] as const) {
      mesh.lathe(s * (DECK_W + 0.42), WATER_Y - 0.05, pz, [[1.35, 0], [1.0, 0.12], [0.72, 0.06]], collar, 12);
    }
  }
  // Steel under-arches seated solidly into pier masonry (u = -6.7 .. +6.7, dropping deep below cap so zero stray rods!).
  for (const [zA, zB] of [[-28, -14], [-14, 0]] as const) {
    const zMid = (zA + zB) / 2;
    const steps = 10;
    const archY = (u: number): number => -0.62 - 1.55 * (u / 6.7) ** 2;
    for (const side of [-1, 1] as const) {
      const rx = side * (DECK_W - 0.1);
      for (let i = 0; i < steps; i++) {
        const [u0, u1] = [lerp(-6.7, 6.7, i / steps), lerp(-6.7, 6.7, (i + 1) / steps)];
        mesh.bar([rx, archY(u0), zMid + u0], [rx, archY(u1), zMid + u1], 0.1, ironSteel, 5);
        if (i > 0 && i < steps) mesh.bar([rx, archY(u0), zMid + u0], [rx, -0.46, zMid + u0], 0.05, ironDark, 4);
      }
    }
  }

  // Iron bridge side railings: weathered, bent & snapped dramatically past z = +5.6 toward the shattered bridge end!
  for (const side of [-1, 1] as const) {
    const rx = side * DECK_W;
    const unbrokenEnd = side > 0 ? 5.6 : 7.6;
    mesh.bar([rx, 1.02, -34], [rx, 1.02, unbrokenEnd], 0.042, ironSteel, 5);
    mesh.bar([rx, 0.58, -34], [rx, 0.58, unbrokenEnd], 0.026, ironDark, 4);
    if (side > 0) {
      // Bent snapped rusted railing & canted broken stanchions plunging off the storm-broken edge (clearly seen in Shot 1!).
      mesh.bar([rx, 1.02, 5.6], [rx + 0.18, 0.9, 7.1], 0.04, ironRust, 5);
      mesh.bar([rx + 0.18, 0.9, 7.1], [rx + 0.42, 0.35, 8.6], 0.036, ironRust, 5);
      mesh.bar([rx, 0.58, 5.6], [rx + 0.22, 0.38, 7.7], 0.024, ironDark, 4);
      mesh.bar([rx, 0.18, 7.05], [rx + 0.22, 0.92, 7.18], 0.048, ironRust, 4);
      mesh.bar([rx, 0.14, 8.3], [rx + 0.38, 0.62, 8.65], 0.042, ironRust, 4);
    } else {
      mesh.bar([rx, 1.02, 7.6], [rx - 0.2, 0.78, 9.4], 0.04, ironRust, 5);
      mesh.bar([rx, 0.58, 7.6], [rx - 0.16, 0.32, 9.6], 0.024, ironDark, 4);
      mesh.bar([rx, 0.18, 9.15], [rx - 0.24, 0.78, 9.42], 0.045, ironRust, 4);
    }
    // Vertical stanchions & subtle X-braces every 1.75 m.
    for (let z = -33.25; z <= unbrokenEnd; z += 1.75) {
      const heavy = Math.abs(z % 7) < 0.25;
      brick([rx - (heavy ? 0.07 : 0.045), rx + (heavy ? 0.07 : 0.045)], [0.18, heavy ? 1.12 : 1.04], [z - (heavy ? 0.07 : 0.045), z + (heavy ? 0.07 : 0.045)], heavy ? ironSteel : ironDark, "");
      if (z + 1.75 <= unbrokenEnd && Math.abs(z) > 6) {
        mesh.bar([rx, 0.24, z], [rx, 0.98, z + 1.75], 0.02, ironRust, 4);
        mesh.bar([rx, 0.98, z], [rx, 0.24, z + 1.75], 0.02, ironRust, 4);
      }
    }
  }

  // Tall riveted iron overhead truss portals ONLY behind Idris (z = -28, -14), disappearing into storm mist!
  for (const pz of [-28, -14] as const) {
    const topY = 4.65;
    for (const side of [-1, 1] as const) {
      const px = side * (DECK_W + 0.06);
      brick([px - 0.12, px + 0.12], [0.18, topY], [pz - 0.14, pz + 0.14], ironDark, "");
      mesh.bar([px, topY - 0.95, pz], [px - side * 0.95, topY - 0.12, pz], 0.06, ironSteel, 5);
    }
    brick([-DECK_W - 0.18, DECK_W + 0.18], [topY - 0.16, topY + 0.08], [pz - 0.12, pz + 0.12], ironSteel, "");
    brick([-DECK_W - 0.18, DECK_W + 0.18], [topY - 0.62, topY - 0.52], [pz - 0.08, pz + 0.08], ironDark, "");
    for (let x = -DECK_W + 0.2; x < DECK_W - 0.4; x += 0.8) {
      mesh.bar([x, topY - 0.54, pz], [x + 0.8, topY - 0.12, pz], 0.032, ironRust, 4);
      mesh.bar([x + 0.8, topY - 0.54, pz], [x, topY - 0.12, pz], 0.032, ironRust, 4);
    }
  }
  for (const side of [-1, 1] as const) {
    const px = side * (DECK_W + 0.06);
    mesh.bar([px, 4.55, -28], [px, 4.55, -14], 0.09, ironSteel, 5);
    for (let z = -28; z < -14; z += 3.5) {
      mesh.bar([px, 1.05, z], [px, 4.55, z + 3.5], 0.048, ironDark, 4);
      mesh.bar([px, 4.55, z], [px, 1.05, z + 3.5], 0.048, ironDark, 4);
    }
  }

  // Subtle slanted driving storm rain streaks strictly in mid-background storm air (never crossing faces or wakes).
  const rainLook: Look = { color: hex("#5e9296"), glow: 0.36, map: FINE_STROKES, id: mesh.freshId() };
  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * PI * 2 + next() * 0.12;
    const rad = 11.5 + next() * 8.5;
    const rx = Math.cos(ang) * rad;
    const rz = -1.5 + Math.sin(ang) * rad;
    const ry = 2.2 + next() * 7.8;
    const len = 0.55 + next() * 0.55;
    mesh.bar([rx, ry, rz], [rx + len * 0.28, ry - len, rz + len * 0.1], 0.0045, rainLook, 3);
  }

  // ---- 3. Moody storm-night light field: dark ambient on Idris via bridge occlusion solid, focused serpent rim (off water & off Idris!) ----
  return {
    mesh,
    river: false,
    lamps: [
      // Cool dim storm-indigo along the receding dark bridge.
      light(-1.2, 3.0, -10.5, "#2a3e6b", 0.2, 9.0),
      light(0, 3.6, -22, "#1f2e52", 0.18, 12),
      // High focused sea-green storm rim centered strictly on the raised serpent's head & scales (high y keeps water dark & seamless!).
      light(4.8, 4.9, 3.25, "#3f9488", 0.72, 5.2),
      // Subtle high ember rim bounce right beside the serpent's watching eye (high y keeps the river underneath pure dark sea-green!).
      light(2.25, 3.25, 3.15, "#ff6824", 0.32, 2.8),
    ],
    walls: [
      // Shadowing corridor along the bridge lowers ambient moonlight on Idris's white galabeya ~22% into true storm-night mood!
      solid([-1.35, 1.35], [-34, 10], 2.5),
      solid([-45, -44.5], [-40, 40], 1),
      solid([60, 60.5], [-40, 40], 1),
    ],
  };
}

// ---------- Lamp & Serpent Staging Helpers ----------

/** Places all 5 bridge lamp stations AND matching warm ember deck pools that vanish cleanly when each lamp goes out. */
function bridgeLamps(t: number, outAt: readonly number[]): Thing[] {
  const out: Thing[] = [];
  LAMP_Z.forEach((z, i) => {
    const off = outAt[i]!;
    const state = t >= off ? "Off" : t >= off - 0.55 ? "Dim" : "On";
    out.push({ model: `lamp${i}${state}`, at: [LAMP_X, 0.2, z], turn: PI / 2 });
    if (state !== "Off") {
      out.push({ model: `pool${i}${state}`, at: [LAMP_X + 1.05, 0, z], turn: 0 });
    }
  });
  return out;
}

// Shot 0 walk: Idris walks steadily along the bridge deck (+z, slightly right of center for tight portrait framing).
const WALK_S0: Walk = { from: { x: 0.0, z: -4.0 }, to: { x: 0.05, z: 1.4 }, pace: 0.68 };
// Shot 1 walk: slow, deliberate steps as the serpent rises unhurriedly beside him.
const WALK_S1: Walk = { from: { x: 0.05, z: 1.1 }, to: { x: 0.05, z: 2.65 }, pace: 0.34 };
// Shot 3: one last careful step before halting with head bowed deeply to his shoes.
const WALK_S3: Walk = { from: { x: 0.05, z: 2.65 }, to: { x: 0.05, z: 3.05 }, pace: 0.24, wait: 0.2 };

/**
 * Where the poised dream serpent stands right beside the right rail (`x = +3.08, z = +3.25`),
 * leaning its horned head right over the iron railing to `x ≈ +1.72, y ≈ +2.45, z ≈ +3.05` looking right at Idris.
 */
const SERPENT_AT = { x: 3.08, z: 3.25 } as const;

const SHOTS: readonly Shot[] = [
  // Shot 0: "It rises. I'm on an iron bridge I don't know, the lamps are going out, and something is swimming beside me."
  (t, tall) => {
    const walk = walkAt(WALK_S0, t);
    const k = clamp(t / 10, 0, 1);
    const swimZ = mix(-10.8, -4.7, smooth(0, 1, k));
    const glance = t > 2.6 && t < 4.8;
    const eyeFrom: [number, number, number] = tall ? [5.6, 3.6, 12.6] : [5.2, 2.95, 9.4];
    const eyeTo: [number, number, number] = tall ? [4.9, 3.3, 11.4] : [4.65, 2.82, 8.85];
    const atFrom: [number, number, number] = tall ? [0.9, 0.85, -2.5] : [0.95, 0.68, -2.6];
    const atTo: [number, number, number] = tall ? [0.95, 0.88, -0.5] : [1.0, 0.54, -0.5];
    return {
      ...DREAMT,
      camera: glide(shot(eyeFrom, atFrom, tall ? 48 : 46), shot(eyeTo, atTo, tall ? 46 : 44), 10, t),
      cast: {
        idris: act("idris", t, {
          at: { x: walk.x, y: 0, z: walk.z },
          heading: 0,
          speed: walk.speed,
          stride: walk.stride,
          rest: "hang",
          watch: glance ? [3.7, -0.3, swimZ + 4.4] : [walk.x, 1.55, walk.z + 12],
        }),
      },
      things: [
        // Lamps go out sequentially behind him: z=-21 already out, then z=-14, z=-7, z=0; only z=+7 remains lit ahead!
        ...bridgeLamps(t, [0, 1.3, 2.9, 4.7, 999]),
        // Sleek dark horned serpent silhouette gliding smoothly beside the bridge in dark sea-green water!
        { model: "serpentSwim", at: [3.65, WATER_Y + 0.14, swimZ], turn: -0.05 },
        { model: "wake", at: [3.65, WATER_Y + 0.04, swimZ + 3.8], turn: 0 },
      ],
    };
  },

  // Shot 1: "It never hurries. I hear the water run off it when it lifts its head. It wants to see whether I'll look."
  (t, tall) => {
    const walk = walkAt(WALK_S1, t);
    const rise = ramp(0.15, 7.2, t);
    const serpentY = mix(WATER_Y - 4.45, WATER_Y - 2.35, rise);
    const serpentTurn = mix(-0.42, -PI * 0.54, ramp(1.4, 7.6, t));
    // Continuous streaming silver-teal water ribbons anchored directly to jaw, cheeks & neck during the entire rise!
    // Wide eye sits 0.6 m in from the left rail so the dead z=0 lantern hangs just outside the frame.
    const eyeFrom: [number, number, number] = tall ? [-2.4, 1.92, -4.6] : [-1.38, 1.72, -1.6];
    const eyeTo: [number, number, number] = tall ? [-2.15, 2.0, -3.7] : [-1.2, 1.82, -0.9];
    const atFrom: [number, number, number] = tall ? [1.25, 1.62, 2.95] : [1.25, 1.48, 2.95];
    const atTo: [number, number, number] = tall ? [1.35, 2.12, 3.1] : [1.32, 2.08, 3.08];
    return {
      ...DREAMT,
      camera: glide(shot(eyeFrom, atFrom, tall ? 48 : 46), shot(eyeTo, atTo, tall ? 46 : 44), 8.5, t),
      cast: {
        idris: act("idris", t, {
          at: { x: walk.x, y: 0, z: walk.z },
          heading: 0,
          speed: walk.speed,
          stride: walk.stride,
          rest: "hang",
          bow: 0.06 + 0.04 * rise,
          watch: [walk.x, 1.48, walk.z + 12],
        }),
      },
      things: [
        // Lamp continuity: z=-21, -14, -7, 0 stay permanently OFF; the single last lamp ahead (z=+7) flickers dim at t=1.65 and dies at t=2.2!
        ...bridgeLamps(t, [0, 0, 0, 0, 2.2]),
        { model: "serpent", at: [SERPENT_AT.x, serpentY, SERPENT_AT.z], turn: serpentTurn },
        ...(t < 7.8 ? [{ model: "runoff", at: [SERPENT_AT.x, serpentY, SERPENT_AT.z] as V3, turn: serpentTurn }] : []),
        { model: t < 7.8 ? "splash" : "wake", at: [SERPENT_AT.x, WATER_Y + 0.05, SERPENT_AT.z], turn: 0.4 },
      ],
    };
  },

  // Shot 2: "Do you?" — dramatic quiet two-shot: enormous horned head & full horns poised right outside rail looking at rigid Idris.
  (t, tall) => {
    const breath = 0.05 * Math.sin(Math.min(t, 12) * 0.9) * (1 - ramp(10, 12, t));
    const eyeFrom: [number, number, number] = tall ? [0.85, 2.18, 12.6] : [0.95, 2.1, 10.1];
    const eyeTo: [number, number, number] = tall ? [0.75, 2.12, 11.8] : [0.84, 2.06, 9.4];
    const atPt: [number, number, number] = tall ? [1.28, 2.02, 3.08] : [1.18, 2.06, 3.05];
    return {
      ...DREAMT,
      camera: glide(shot(eyeFrom, atPt, tall ? 48 : 47), shot(eyeTo, atPt, tall ? 46 : 45), 7, t),
      cast: {
        idris: act("idris", t, {
          at: { x: 0.05, y: 0, z: 2.75 },
          heading: 0,
          rest: "hang",
          bow: 0.08,
          watch: [0.05, 1.42, 14],
        }),
      },
      things: [
        // All 5 bridge lamps permanently OFF; zero stray water threads hanging off chin.
        ...bridgeLamps(t, [0, 0, 0, 0, 0]),
        { model: "serpent", at: [SERPENT_AT.x, WATER_Y - 2.35 + breath, SERPENT_AT.z], turn: -PI * 0.54 },
        { model: "wake", at: [SERPENT_AT.x, WATER_Y + 0.04, SERPENT_AT.z], turn: 0.4 },
      ],
    };
  },

  // Shot 3: "Fifty years I've told passengers the river is my oldest friend. I look at my shoes."
  (t, tall) => {
    const walk = walkAt(WALK_S3, t);
    const bowDown = ramp(0.35, 3.0, t);
    // Steeply downcast gaze locked right on his sandals (maximizing nod = 0.40 rad + deep forward bow 0.50 rad!).
    const gazeAt: V3 = between([walk.x, 0.9, walk.z + 2.4], [walk.x, -1.6, walk.z + 0.1], bowDown);
    const idrisPlace = { x: walk.x, y: 0, z: walk.z, heading: 0, scale: 1.03 };
    // Hands clasped quietly low at his waist/coiled rope (never pressed up on his chest!).
    const leftHand = hand(idrisPlace, 1, [walk.x + 0.045, 0.87, walk.z + 0.3], [-0.45, -0.75, 0.35], [-0.6, -0.1, -0.8], 0.12);
    const rightHand = hand(idrisPlace, -1, [walk.x - 0.045, 0.87, walk.z + 0.3], [-0.45, -0.75, 0.35], [-0.6, -0.1, -0.8], 0.12);
    // Dramatic ~36° three-quarter deck angle in BOTH wide & tall: clear of the z=+7 foreground lamp post,
    // framing bowed shoulders, low waist-clasped hands, sandals > -0.52, and looming serpent + all 4 horns uncropped!
    const eyeFrom: [number, number, number] = tall ? [-6.15, 2.36, 8.45] : [-4.05, 2.06, 6.85];
    const eyeTo: [number, number, number] = tall ? [-5.9, 2.28, 8.15] : [-3.9, 2.0, 6.7];
    const atFrom: [number, number, number] = tall ? [1.05, 1.6, 3.08] : [0.95, 1.38, 3.08];
    const atTo: [number, number, number] = tall ? [1.0, 1.54, 3.1] : [0.9, 1.32, 3.1];
    return {
      ...DREAMT,
      camera: glide(shot(eyeFrom, atFrom, tall ? 49 : 50), shot(eyeTo, atTo, tall ? 47 : 48), 8, t),
      cast: {
        idris: act("idris", t, {
          at: { x: walk.x, y: 0, z: walk.z },
          heading: 0,
          speed: walk.speed,
          stride: walk.stride,
          rest: "act",
          hands: { 1: { ...leftHand, weight: bowDown }, [-1]: { ...rightHand, weight: bowDown } },
          bow: mix(0.14, 0.5, bowDown),
          watch: gazeAt,
        }),
      },
      things: [
        ...bridgeLamps(t, [0, 0, 0, 0, 0]),
        { model: "serpent", at: [SERPENT_AT.x, WATER_Y - 2.35, SERPENT_AT.z], turn: -PI * 0.54 },
        { model: "wake", at: [SERPENT_AT.x, WATER_Y + 0.04, SERPENT_AT.z], turn: 0.4 },
      ],
    };
  },
];

const lampThings: Record<string, () => PaintMesh> = Object.fromEntries(
  LAMP_Z.flatMap((_, i) => [
    [`lamp${i}On`, () => bridgeLamp("on")],
    [`lamp${i}Dim`, () => bridgeLamp("dim")],
    [`lamp${i}Off`, () => bridgeLamp("off")],
    [`pool${i}On`, () => lampPool("on")],
    [`pool${i}Dim`, () => lampPool("dim")],
  ]),
);

export const dream: DreamCutscene = {
  shots: SHOTS,
  room,
  things: {
    serpent: () => buildSerpent("dream"),
    runoff: serpentRunoff,
    splash: serpentSplash,
    serpentSwim: serpentSwimBack,
    wake: serpentWake,
    ...lampThings,
  },
  models: [
    { name: "nightmare-leviathan", build: riverSerpent },
  ],
};
