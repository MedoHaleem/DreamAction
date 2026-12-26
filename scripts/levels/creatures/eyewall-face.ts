import { blend, FINE_STROKES, hex, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { BLOOMS, EYES, facing, inDark, MIDDLE, PX, seat } from "./eyewall-map";
import { inked, laid, type Paper } from "./eyewall-shape";
import { piece } from "./opera-chamber";
import { SIDES, T, TURN } from "./terror-kit";

/** What is painted on the Stare-Wall and yet looks: its eyes with their lids, and the scrolls and flowers of the pattern between them. */

const C = {
  white: hex("#ddd6cc"), shade: hex("#77727a"), corner: hex("#7d5f58"), low: hex("#aaa29b"),
  ring: hex("#1b1a1e"), iris: hex("#6a6666"), inner: hex("#4b4849"), pupil: hex("#0d0b10"), glint: hex("#e4e2df"),
  lid: hex("#5b5254"), fold: hex("#7b6e6b"), lash: hex("#100d13"), rim: hex("#86625a"), rimLow: hex("#54403f"),
  leaf: hex("#70716a"), leafDark: hex("#4c4d49"), leafWarm: hex("#86714b"),
};
const WIDE = 0.106;
const UP = 0.058;
const DOWN = 0.048;
/** How far a shut lid has come down in its middle. */
export const SHUTS = UP + DOWN;
const arch = (u: number): number => Math.max(0, 1 - u * u) ** 0.82;
const ACROSS = [-1, -0.74, -0.38, 0, 0.38, 0.74, 1] as const;

const put = (mesh: PaintMesh, p: Vec3, n: Vec3, color: Rgb): void => mesh.vertex(p, n, { color, skin: Skin.plaster, map: FINE_STROKES });
type Corner = readonly [at: Vec3, color: Rgb];
/** Rows of corners from below upwards; each looks a little the way it leans, so that lids and eyeballs are round. */
function band(mesh: PaintMesh, rows: readonly (readonly Corner[])[], normal: (p: Vec3) => Vec3): void {
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < rows[r]!.length; i++) {
    const [a, b, c, d] = [rows[r]![i]!, rows[r]![i + 1]!, rows[r + 1]![i + 1]!, rows[r + 1]![i]!];
    for (const tri of [[a, b, c], [a, c, d]]) {
      const [p, q, s] = tri.map(([at]) => at) as [Vec3, Vec3, Vec3];
      if (Math.abs((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0])) < 1e-9) continue;
      for (const [at, color] of tri) put(mesh, at, normal(at), color);
    }
  }
}
/** A flat round thing: a fan, or a ring when `hole` is above 0. `face` -1 gives it the light of the other side, for what is seen only when it is turned over. */
function round(mesh: PaintMesh, [x, y, z]: Vec3, r: number, hole: number, out: Rgb, inner: Rgb, sides: number, face = 1): void {
  const at = (i: number, far: number): Vec3 => { const a = (i / sides) * TURN; return [x + Math.cos(a) * far, y + Math.sin(a) * far, z]; };
  const n = (i: number): Vec3 => { const a = (i / sides) * TURN; return [Math.cos(a) * 0.35 * face, Math.sin(a) * 0.35 * face, 0.94 * face]; };
  for (let i = 0; i < sides; i++) {
    const j = i + 1;
    const list: [Vec3, Vec3, Rgb][] = hole ? [[at(i, hole), n(i), inner], [at(i, r), n(i), out], [at(j, r), n(j), out], [at(i, hole), n(i), inner], [at(j, r), n(j), out], [at(j, hole), n(j), inner]] : [[[x, y, z], [0, 0, face], inner], [at(i, r), n(i), out], [at(j, r), n(j), out]];
    for (let k = 0; k < list.length; k += 3) for (const m of [k, k + 1, k + 2]) put(mesh, ...list[m]!);
  }
}

export function eyesOf(parts: Part[]): void {
  EYES.forEach(([x, y], i) => {
    const z = seat(x, y);
    const [still, look] = [piece(parts, `eye${i}`, "sculpt"), piece(parts, `iris${i}`, "sculpt")];
    // The upper lid comes down as far as the eye is open below it, so its corners stay and its middle goes the whole way.
    const lid = piece(parts, `eye${i}`, "sculpt", ([px, py]) => {
      const u = (px - x) / WIDE;
      return { bone: `lid${i}`, share: Math.min(1, Math.max(0, (arch(u) * UP + 0.02 - (py - y)) / 0.02)) * arch(u) };
    });
    const line = (rise: (u: number) => number, out: number | ((u: number) => number), color: (u: number, at: Vec3) => Rgb, wide = 1): Corner[] => ACROSS.map((u): Corner => {
      const at: Vec3 = [x + u * WIDE * wide, y + rise(u), z + (typeof out === "number" ? out : out(u))];
      return [at, color(u, at)];
    });
    const ink = (_: number, at: Vec3): Rgb => inked(at[0], at[1]);
    // Near the peephole they catch some of its warmth.
    const warm = 0.35 * smooth(0.5, 0.22, Math.hypot(x, y - MIDDLE));
    const tint = (c: Rgb): Rgb => blend(c, [c[0] * 1.18, c[1] * 0.98, c[2] * 0.72], warm);
    const plain = (c: Rgb, dim = 0) => (u: number): Rgb => scale(tint(c), 1 - dim * u * u);
    band(still, [
      line((u) => arch(u) * -DOWN - 0.03, 0.005, ink, 1.12), line((u) => arch(u) * -DOWN - 0.012, 0.012, plain(C.rimLow, 0.5), 1.06),
      line((u) => arch(u) * -DOWN + 0.003, 0.018, plain(C.rim, 0.55)),
    ], (p) => { const v = (p[1] - y) / 0.12; return [0, v * 0.5, 0.87]; });
    band(still, [
      line((u) => arch(u) * UP + 0.018, 0.014, plain(C.lash)), line((u) => arch(u) * UP * 1.08 + 0.026, 0.013, plain(C.fold, 0.75), 1.03),
      line((u) => arch(u) * UP * 1.12 + 0.038, 0.008, ink, 1.0), line((u) => arch(u) * UP * 1.14 + 0.048, 0.008, (u, at) => blend(inked(at[0], at[1]), C.lid, 0.42 * (1 - u * u)), 0.95),
      line((u) => arch(u) * UP * 1.12 + 0.06, 0.005, ink, 0.85),
    ], (p) => { const v = (p[1] - y - 0.08) / 0.12; return [0, v * 0.6, 0.86]; });
    // The eyeball bulges out of the paper, dark under its lid and brown in its corners.
    const ball = (c: Rgb) => (u: number): Rgb => tint(blend(c, C.corner, Math.min(1, Math.abs(u) ** 2.2 * 0.95)));
    band(still, [line((u) => -arch(u) * (DOWN + 0.004), 0.007, ball(C.low)), line(() => 0.004, (u) => 0.007 + 0.007 * arch(u), ball(C.white)), line((u) => arch(u) * (UP + 0.004), 0.007, ball(C.shade))],
      (p) => { const [u, v] = [(p[0] - x) / 0.13, (p[1] - y) / 0.09]; const long = Math.hypot(u, v, 1); return [u / long, v / long, 1 / long]; });
    // The one behind the torn paper has no tail to its lashes there.
    const lined = i === 7 ? [-1.24, ...ACROSS] : [-1.24, ...ACROSS, 1.24];
    const edge = (rise: (u: number) => number, out: number, color: (u: number) => Rgb): Corner[] => lined.map((u): Corner => [[x + u * WIDE, y + rise(u) + (Math.abs(u) > 1 ? -0.012 : 0), z + (Math.abs(u) > 1 ? 0.009 : out)], color(u)]);
    band(lid, [edge((u) => arch(u) * UP - 0.014 * Math.sqrt(arch(u)), 0.024, plain(C.lash)), edge((u) => arch(u) * UP + 0.002, 0.025, plain(C.lash))], () => [0, -0.2, 0.98]);
    band(lid, [line((u) => arch(u) * UP + 0.002, 0.025, plain(C.lid, 0.4)), line((u) => arch(u) * UP + 0.02, 0.014, plain(C.fold, 0.6))], (p) => [0, (p[1] - y) * 6, 0.9]);
    // The iris has ember behind it. Turned inside out, front to back, while the lids are shut, it shows that (see `look`).
    const front = z + 0.0165;
    round(look, [x, y, front], 0.047, 0.018, C.ring, C.iris, 10);
    round(look, [x, y, front + 0.0012], 0.021, 0, C.pupil, C.pupil, 8);
    round(look, [x - 0.015, y + 0.017, front + 0.0024], 0.0085, 0, C.glint, C.glint, 5);
    round(piece(parts, `iris${i}`, "threat"), [x, y, z + 0.0146], 0.047, 0.012, hex("#e23a1a"), T.ember.color, 10, -1);
    round(look, [x, y, z + 0.013], 0.016, 0, C.pupil, C.pupil, 6, -1);
  });
}

/** One spray, in pixels from its flower to its left and up; the other side is its mirror picture. */
type Stem = readonly (readonly [x: number, y: number, half: number])[];
const STEMS: readonly Stem[] = [
  [[8, 13, 1.8], [15, 29, 4.6], [31, 42, 6.6], [49, 53, 5], [66, 66, 6.4], [81, 84, 6], [84, 101, 5], [75, 112, 4.2], [63, 106, 3.4], [62, 93, 2.4], [70, 89, 1.2]],
  [[35, 47, 1.5], [31, 60, 4.2], [38, 73, 4], [49, 74, 2.8], [50, 66, 1.4]],
];
const LEAVES = [[[25, 36], [44, 27], [63, 33], [43, 43]], [[44, 49], [64, 44], [82, 54], [62, 60]], [[17, 33], [12, 46], [19, 60], [24, 46]]] as const;
export function damaskOf(paper: Paper, parts: Part[]): void {
  BLOOMS.forEach(([cx, cy], i) => {
    const worn = 0.72 + 0.28 * Math.sin(i * 2.3 + 1);
    const tone = (x: number, y: number, dark = 0): Rgb => {
      const near = smooth(0.5, 0.18, Math.hypot(x, y - MIDDLE));
      return blend(blend(blend(C.leaf, C.leafDark, dark), C.leafWarm, near * 0.8), inked(x, y), 0.3 * worn + 0.25 * (0.5 + 0.5 * Math.sin(x * 31 + y * 23)));
    };
    const draw = (points: readonly (readonly [number, number])[], dark = 0): void => {
      const at = points.map(([a, b]): Vec3 => laid(cx + a * PX, cy + b * PX, 0.0055));
      const outside = at.some(([x, y]) => !inDark(x / PX + 523, 980 - y / PX, 6));
      if (outside) return;
      const n = facing(cx, cy);
      for (let k = 1; k + 1 < at.length; k++) paper.tri([at[0]!, at[k]!, at[k + 1]!], [at[0]!, at[k]!, at[k + 1]!].map(([x, y]) => tone(x, y, dark)), [n]);
    };
    for (const s of SIDES) {
      const mirrored = (points: readonly (readonly [number, number])[]) => (s > 0 ? points : [...points].reverse()).map(([a, b]): [number, number] => [a * s, b]);
      for (const stem of STEMS) {
        const edge = stem.map(([x, y, w], k): [[number, number], [number, number]] => {
          const [p, q] = [stem[Math.max(0, k - 1)]!, stem[Math.min(stem.length - 1, k + 1)]!];
          const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const [dx, dy] = [((q[1] - p[1]) / long) * w, (-(q[0] - p[0]) / long) * w];
          return [[x + dx, y + dy], [x - dx, y - dy]];
        });
        for (let k = 0; k + 1 < edge.length; k++) draw(mirrored([edge[k]![0], edge[k + 1]![0], edge[k + 1]![1], edge[k]![1]]), k % 3 === 1 ? 0.45 : 0);
      }
      LEAVES.forEach((leaf, k) => draw(mirrored(k < 2 ? leaf : [...leaf].reverse()), k % 2 ? 0.6 : 0.15));
      draw(Array.from({ length: 6 }, (_, k) => [s * 23 + Math.cos((k / 6) * TURN) * 7.5, 3 + Math.sin((k / 6) * TURN) * 7.5]));
      draw(mirrored([[2, -9], [6, -21], [13, -11]]), 0.4);
      draw(mirrored([[1, 40], [11, 58], [3, 50]]), 0.3);
    }
    draw([[0, -8], [-4, -19], [0, -32], [4, -19]]);
    draw([[0, 38], [4, 50], [0, 64], [-4, 50]], 0.2);
    if (!inDark(cx / PX + 523, 980 - cy / PX, 26)) return;
    // Shut, it is a line between two beads of the flower.
    const bud = piece(parts, `bud${i}`, "sculpt");
    const at = (r: number, k: number, out: number, flat = 0.62): Vec3 => laid(cx + Math.cos((k / 8) * TURN) * r, cy + Math.sin((k / 8) * TURN) * r * flat, out);
    const disc = (r: number, out: number, color: Rgb, inner: Rgb, flat?: number): void => { for (let k = 0; k < 8; k++) for (const [p, c] of [[laid(cx, cy, out), inner], [at(r, k, out, flat), color], [at(r, k + 1, out, flat), color]] as const) put(bud, p, [0, 0, 1], c); };
    disc(0.04, 0.009, C.lash, C.lash);
    disc(0.034, 0.011, C.corner, C.white, 0.56);
    disc(0.0145, 0.013, C.pupil, C.inner, 1);
  });
}
