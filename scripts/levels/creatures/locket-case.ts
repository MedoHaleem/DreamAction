import { blend, cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { type Place, place, SIDES, TURN } from "./terror-kit";

/** The brass of the Hair-Locket: case, crown and bow, the lid with its broken glass, all that is chased and riveted on them, and the amber cameo. */

/** The middle of the case; and where its lid hangs, opened by so much as it is modelled. */
export const MID = 1.21;
export const HINGE: Vec3 = [0.462, MID, 0.115];
export const OPEN = 2.02;
/** The cameo, and the middle of the frame about her. */
export const GEM = 1.624;
export const FRAME = 1.141;

/** The night of the levels is blue and takes the warmth out of brass and old paper: they are painted as much warmer as it will cool them. */
export const warm = ([r, g, b]: Rgb, k = 1): Rgb => [r * (1 + 0.34 * k), g * (1 + 0.05 * k), b * (1 - 0.42 * k)];
const BRASS = ["#2e2115", "#54432c", "#7c663a", "#aa935a", "#e2cc86"].map((c) => warm(hex(c), 0.72));
const GLASS = ["#33281a", "#5a4b34", "#82725a", "#a89880"].map((c) => warm(hex(c), 0.7));
const among = (list: readonly Rgb[], v: number): Rgb => {
  const at = Math.min(list.length - 1.001, Math.max(0, v));
  return blend(list[Math.floor(at)]!, list[Math.floor(at) + 1]!, at % 1);
};
/** Old brass at a place: `tone` 0 in a groove to 4 where fingers have rubbed it; broad gleams run round it, and tarnish lies in patches. */
const brass = (tone: number) => ([x, y, z]: Vec3): Rgb => {
  const a = Math.atan2(y - MID, x * 1.4);
  const gleam = Math.max(0, Math.sin(2 * a + 0.5)) ** 3 * 1.15 + Math.max(0, Math.sin(5 * a + 1.3)) ** 4 * 0.5;
  const tarnish = 0.45 * Math.sin(x * 9 + y * 6 + z * 9 + 1) * Math.sin(y * 8 - x * 5) + 0.14 * Math.sin(y * 31 + x * 23);
  return among(BRASS, tone + gleam * 0.8 * Math.min(1, tone / 2) - 0.45 + tarnish);
};
/** The sheltered plates of its back and its lid: blotched with verdigris and old wax, as painted. */
const [GREEN, WAX] = [warm(hex("#6d7440"), 0.5), warm(hex("#4b3427"), 0.6)];
const patina = (p: Vec3): Rgb => {
  const spot = Math.sin(p[0] * 19 + p[1] * 7 + 0.6) + 0.8 * Math.sin(p[1] * 17 - p[0] * 11 + 2);
  return blend(brass(1.85)(p), spot > 0 ? GREEN : WAX, Math.min(0.6, 0.42 * Math.abs(spot)));
};

type Ring = readonly Vec3[];
/** A skin over rings, as `loft`, whose corners each have a colour of their own. */
function skin(mesh: PaintMesh, rings: readonly Ring[], colour: (band: number) => (p: Vec3) => Rgb, ends: "both" | "first" | "last" | "none" = "none"): void {
  const put = (one: (p: Vec3) => Rgb, a: Vec3, b: Vec3, c: Vec3): void => {
    const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    const long = Math.hypot(...n);
    if (long < 1e-9) return;
    for (const p of [a, b, c]) mesh.vertex(p, [n[0] / long, n[1] / long, n[2] / long], { color: one(p), skin: Skin.plaster, map: FINE_STROKES });
  };
  const close = (ring: Ring, one: (p: Vec3) => Rgb, back: boolean): void => {
    const middle = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / ring.length) as unknown as Vec3;
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]!; if (back) put(one, q, p, middle); else put(one, p, q, middle); });
  };
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < rings[r]!.length; i++) {
    const [a, b] = [rings[r]!, rings[r + 1]!];
    const j = (i + 1) % a.length;
    put(colour(r), a[i]!, a[j]!, b[j]!);
    put(colour(r), a[i]!, b[j]!, b[i]!);
  }
  if (ends === "both" || ends === "first") close(rings[0]!, colour(0), true);
  if (ends === "both" || ends === "last") close(rings[rings.length - 1]!, colour(rings.length - 2), false);
}
const N = 20;
const oval = (z: number, w: number, h: number, y = 0, n = N): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => [Math.cos((i / n) * TURN) * w, y + Math.sin((i / n) * TURN) * h, z]);
/** The shield on its back, a quarter of it from the side up to its point; `s` sizes it. */
const QUARTER = [[0.222, 0], [0.27, 0.09], [0.262, 0.252], [0.155, 0.285], [0.07, 0.348], [0, 0.372]] as const;
const shield = (z: number, s: number): Vec3[] => Array.from({ length: N }, (_, i): Vec3 => {
  const [q, k] = [Math.floor(i / 5), i % 5];
  const [x, y] = q % 2 ? QUARTER[5 - k]! : QUARTER[k]!;
  return [x * s * (q === 1 || q === 2 ? -1 : 1), y * s * (q < 2 ? 1 : -1), z];
});

/** What closes such a plate: a crooked line down its middle and no single point, so that no rays run together there. */
const spine = (ring: Vec3[]): Vec3[] => ring.map(([, y, z]): Vec3 => [0.03 * Math.sin(y * 9), y * 1.1, z]);

/** A raised line of brass, thin at both ends, on a face that looks along `out`. */
function vine(mesh: PaintMesh, at: Place, points: readonly (readonly [number, number])[], r: number, colour: (p: Vec3) => Rgb, out = 1): void {
  const last = points.length - 1;
  const rows = points.map(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(last, i + 1)]!];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = r * (i === 0 || i === last ? 0.35 : 1);
    const [nx, ny] = [((b[1] - a[1]) / far) * w, (-(b[0] - a[0]) / far) * w];
    return [at(x + nx, y + ny, 0), at(x, y, out * w * 1.1), at(x - nx, y - ny, 0)] as const;
  });
  const dark = brass(1.2);
  for (let i = 0; i < last; i++) for (const k of [0, 1]) {
    const [a, b, c, d] = [rows[i]![k]!, rows[i]![k + 1]!, rows[i + 1]![k + 1]!, rows[i + 1]![k]!];
    const quad = out > 0 ? [a, d, c, b] : [a, b, c, d];
    const n = cross([quad[1]![0] - quad[0]![0], quad[1]![1] - quad[0]![1], quad[1]![2] - quad[0]![2]], [quad[2]![0] - quad[0]![0], quad[2]![1] - quad[0]![1], quad[2]![2] - quad[0]![2]]);
    const far = Math.hypot(...n) || 1;
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const p = quad[j]!;
      const top = p === rows[i]![1] || p === rows[i + 1]![1];
      mesh.vertex(p, [n[0] / far, n[1] / far, n[2] / far], { color: top ? colour(p) : dark(p), skin: Skin.plaster, map: FINE_STROKES });
    }
  }
}
/** A rivet or a pearl: a low dome, round in its light though it has few sides. For a part lit as `sculpt`. */
function dome(mesh: PaintMesh, at: Place, x: number, y: number, r: number, out: number, colour: (p: Vec3) => Rgb, sides = 5): void {
  const [top, below] = [at(x, y, out * r * 0.8), at(x, y, -out * r)];
  const ring = Array.from({ length: sides }, (_, i): Vec3 => at(x + Math.cos((i / sides) * TURN) * r, y + Math.sin((i / sides) * TURN) * r, 0));
  const dark = brass(1.6);
  const put = (p: Vec3, color: Rgb): void => mesh.vertex(p, norm([p[0] - below[0], p[1] - below[1], p[2] - below[2]]), { color, skin: Skin.plaster, map: FINE_STROKES });
  ring.forEach((p, i) => { const q = ring[(i + 1) % sides]!; for (const one of out > 0 ? [p, q] : [q, p]) put(one, dark(one)); put(top, colour(top)); });
}

const CURL = [[0.058, 0.405], [0.066, 0.432], [0.09, 0.442], [0.112, 0.428], [0.11, 0.404], [0.09, 0.4]] as const;
const SCROLL = [[0.03, 0.385], [0.085, 0.38], [0.135, 0.41], [0.165, 0.385], [0.185, 0.34], [0.225, 0.312], [0.24, 0.335]] as const;
/** Leaves and scrolls over and under the shield, on whatever `at` leads to. */
function chased(mesh: PaintMesh, at: Place, out: number, rich: boolean): void {
  for (const up of SIDES) {
    for (const s of SIDES) {
      const on = (line: readonly (readonly [number, number])[]): [number, number][] => line.map(([x, y]) => [x * s, y * up]);
      vine(mesh, at, on(SCROLL), 0.014, brass(3.1), out);
      if (rich) vine(mesh, at, on(CURL), 0.011, brass(3.3), out);
    }
    for (const x of [-0.032, 0, 0.032]) vine(mesh, at, [[x * 0.3, up * 0.39], [x * 0.9, up * 0.425], [x * 1.5, up * (0.462 - Math.abs(x) * 0.6)]], 0.013, brass(3.4), out);
  }
}

export function caseParts(list: Part[]): void {
  const shell = piece(list, "case");
  const here = (rings: readonly Vec3[][]): Vec3[][] => rings.map((ring) => ring.map(([x, y, z]): Vec3 => [x, y + MID, z]));
  // Each with the tone of the brass from there to the next one.
  const bands = [
    [spine(shield(-0.184, 0.5)), 1.9], [shield(-0.172, 0.86), 0.8], [shield(-0.187, 0.93), 3.1], [shield(-0.17, 1.02), 0.5], [oval(-0.156, 0.312, 0.468), 2.7], [oval(-0.17, 0.332, 0.492), 0.9],
    [oval(-0.154, 0.35, 0.515), 1.9], [oval(-0.146, 0.424, 0.618), 3], [oval(-0.118, 0.45, 0.65), 1.7], [oval(-0.03, 0.45, 0.65), 0.4], [oval(-0.006, 0.45, 0.65), 1.7],
    [oval(0.06, 0.449, 0.649), 2.5], [oval(0.09, 0.428, 0.626), 0.7], [oval(0.08, 0.418, 0.615), 3.2], [oval(0.1, 0.402, 0.598), 2], [oval(0.09, 0.368, 0.556), 0.4], [oval(0.05, 0.356, 0.545), 0.4],
  ] as const;
  skin(shell, here(bands.map(([ring]) => ring)), (i) => (i === 0 ? patina : brass(bands[i]![1])));
  // Behind the frame about her it is dark and tarnished.
  const framed = ([[0.05, 0.356, 0.545, MID], [0.052, 0.337, 0.45, FRAME], [0.08, 0.328, 0.441, FRAME], [0.07, 0.312, 0.424, FRAME], [0.05, 0.309, 0.421, FRAME]] as const).map(([z, w, h, y]) => oval(z, w, h, y));
  skin(shell, framed, (i) => brass([0.1, 1.9, 2.9, 0.8][i]!));
  const back: Place = (x, y, z) => [x, MID + y, -0.158 + z];
  chased(shell, back, -1, true);
  const studs = piece(list, "case", "sculpt");
  for (let i = 0; i < 8; i++) dome(studs, (x, y, z) => [x, MID + y, -0.149 + z], Math.cos((i / 8) * TURN) * 0.388, Math.sin((i / 8) * TURN) * 0.568, 0.02, -1, brass(3.6));
  for (const [x, y] of [[0, 0.29], [0, -0.29], [0.215, 0.18], [-0.215, 0.18], [0.215, -0.18], [-0.215, -0.18]] as const) dome(studs, (p, q, z) => [p, MID + q, -0.171 + z], x, y, 0.018, -1, brass(3.4));
  // The crown it is wound by, ribbed; and the push that springs the lid, on the side across from the hinge.
  const crown = [[1.846, 0.062], [1.872, 0.064], [1.893, 0.04], [1.932, 0.073], [1.962, 0.078], [1.996, 0.045], [2.032, 0.046]] as const;
  skin(shell, crown.map(([y, r], n) => Array.from({ length: 10 }, (_, i): Vec3 => { const k = r * (n > 2 && i % 2 ? 0.84 : 1); return [Math.sin((i / 10) * TURN) * k, y, Math.cos((i / 10) * TURN) * k]; })), (i) => (p) => brass([2.4, 2.8, 1.2, 2.6, 2.8, 2.2][i]!)([p[0] * 5, p[1], p[2] * 3]), "last");
  skin(shell, ([[-0.436, 0.045, 0.06], [-0.468, 0.042, 0.056], [-0.462, 0.026, 0.038], [-0.476, 0.02, 0.03]] as const).map(([x, w, h]) => Array.from({ length: 8 }, (_, i): Vec3 => [x, 1.17 + Math.sin((i / 8) * TURN) * h, 0.028 + Math.cos((i / 8) * TURN) * w])), (i) => brass([2, 3.4, 1.4][i]!), "last");
  const knuckle = (mesh: PaintMesh, y0: number, y1: number): void => skin(mesh, [[y0, 0.026], [y1, 0.026]].map(([y, r]) => Array.from({ length: 6 }, (_, i): Vec3 => [HINGE[0] + Math.sin((i / 6) * TURN) * r!, y!, HINGE[2] - 0.012 + Math.cos((i / 6) * TURN) * r!])), () => brass(2.3), "both");
  knuckle(shell, 1.02, 1.095);
  knuckle(shell, 1.255, 1.335);
  const bow = piece(list, "ring");
  const hoop = Array.from({ length: 14 }, (_, i): { c: Vec3; out: Vec3 } => { const a = Math.PI + 0.32 + (i / 13) * (TURN - 0.64); return { c: [Math.sin(a) * 0.131, 2.047 + Math.cos(a) * 0.131, 0], out: [Math.sin(a), Math.cos(a), 0] }; });
  skin(bow, hoop.map(({ c, out }) => Array.from({ length: 5 }, (_, i): Vec3 => { const a = (i / 5) * TURN; return [c[0] + out[0] * Math.cos(a) * 0.022, c[1] + out[1] * Math.cos(a) * 0.022, Math.sin(a) * 0.022]; })), (i) => (p) => brass(2.6 + 0.7 * Math.sin(i * 1.9))([p[0] * 3, p[1], p[2]]), "both");
  gem(list, shell, studs);
  lid(list, knuckle);
}

/** The cameo: a drop of amber in a collar of pearls, under a small crown, between two scrolls. */
function gem(list: Part[], shell: PaintMesh, studs: PaintMesh): void {
  skin(shell, ([[0.05, 0.106, 0.142], [0.098, 0.1, 0.135], [0.113, 0.084, 0.117], [0.1, 0.069, 0.101]] as const).map(([z, w, h]) => oval(z, w, h, GEM, 14)), (i) => brass([1.3, 1.8, 3.3][i]!));
  const face: Place = (x, y, z) => [x, y, 0.1 + z];
  for (let i = 0; i < 14; i++) dome(studs, face, Math.cos(((i + 0.5) / 14) * TURN) * 0.098, GEM + Math.sin(((i + 0.5) / 14) * TURN) * 0.133, 0.0165, 1, brass(3.7), 5);
  for (const x of [-1, 0, 1]) vine(shell, face, [[x * 0.02, GEM + 0.13], [x * 0.045, GEM + 0.165], [x * 0.052, GEM + 0.2 - Math.abs(x) * 0.025]], 0.017, brass(3.6));
  const dark: Place = (x, y, z) => [x, y, 0.054 + z];
  for (const s of SIDES) {
    vine(shell, dark, ([[0.095, 1.605], [0.125, 1.645], [0.158, 1.655], [0.186, 1.635], [0.188, 1.605], [0.168, 1.59], [0.152, 1.608]] as const).map(([x, y]) => [x * s, y]), 0.013, brass(3.2));
    vine(shell, dark, ([[0.105, 1.6], [0.17, 1.578], [0.215, 1.545], [0.24, 1.5], [0.275, 1.47]] as const).map(([x, y]) => [x * s, y]), 0.013, brass(3));
  }
  const drop = piece(list, "case", "weak");
  const [deep, honey, light, spark] = ["#7a3406", "#d27a14", "#ffb02e", "#ffe9b0"].map(hex) as [Rgb, Rgb, Rgb, Rgb];
  // Light falls in from above on one side and gathers at the bottom on the other, as it does in amber.
  const amber = ([x, y]: Vec3): Rgb => {
    const [u, v] = [x / 0.066, (y - GEM) / 0.098];
    const edge = Math.min(1, u * u + v * v);
    const pool = Math.max(0, 1 - Math.hypot(u + 0.25, v + 0.5) * 1.1);
    return blend(blend(blend(light, honey, 0.2 + 0.7 * edge), deep, Math.max(0, edge - 0.25) * 1.15 * (v > -0.2 ? 1 : 0.55)), light, pool);
  };
  skin(drop, ([[0.1, 0.069, 0.101], [0.124, 0.062, 0.092], [0.143, 0.044, 0.066], [0.152, 0.02, 0.032]] as const).map(([z, w, h]) => oval(z, w, h, GEM, 14)), () => amber, "last");
  const glint = [[0.026, 0.05], [0.036, 0.03], [0.026, 0.012], [0.015, 0.032]].map(([x, y]): Vec3 => [x!, GEM + y!, 0.153]).reverse();
  skin(drop, [glint, glint.map(([x, y, z]): Vec3 => [x * 0.4 + 0.0155, y * 0.4 + (GEM + 0.031) * 0.6, z + 0.004])], () => () => spark, "last");
}

/** Cracks from where it was struck: x and y from the middle of the glass, and how broad each begins. */
const CRACKS: readonly (readonly [number, ...(readonly [number, number])[]])[] = [
  [0.013, [0.06, -0.02], [0.03, 0.09], [0, 0.16], [0.03, 0.29], [0.09, 0.46]], [0.006, [0, 0.16], [-0.13, 0.12], [-0.24, 0.01]], [0.005, [0.03, 0.29], [-0.05, 0.42]],
  [0.013, [0.06, -0.02], [0, -0.12], [-0.09, -0.19], [-0.22, -0.32]], [0.006, [-0.09, -0.19], [-0.07, -0.31], [0.02, -0.44]], [0.009, [0.06, -0.02], [0.15, 0.03], [0.25, 0.12]], [0.008, [0.06, -0.02], [0.17, -0.06], [0.3, -0.05]], [0.005, [0, -0.12], [0.09, -0.21], [0.15, -0.33]],
];
/** The lid as it stands open: outside chased like the back, inside a blind glass that somebody struck. */
function lid(list: Part[], knuckle: (mesh: PaintMesh, y0: number, y1: number) => void): void {
  const mesh = piece(list, "lid");
  const hangs = place(HINGE, [0, OPEN, 0]);
  const at: Place = (x, y, z) => hangs(x - 0.462, y, z);
  const glass = (p: readonly [number, number]): number => 0.055 - 0.019 * Math.max(0, Math.hypot(p[0] / 0.365, p[1] / 0.55) * 2.03 - 1);
  const bands = [
    [oval(0.055, 0.18, 0.27), -1], [oval(0.036, 0.365, 0.55), 0.5], [oval(0.008, 0.38, 0.568), 2.4], [oval(0, 0.41, 0.605), 2.9], [oval(0.012, 0.44, 0.64), 1.7], [oval(0.05, 0.44, 0.64), 2.8], [oval(0.07, 0.4, 0.595), 0.6],
    [oval(0.066, 0.378, 0.565), 2], [oval(0.08, 0.324, 0.486), 0.5], [shield(0.074, 1.02), 3], [shield(0.09, 0.93), 0.9], [shield(0.077, 0.86), 1.9], [spine(shield(0.09, 0.5)), 1.9],
  ] as const;
  const flat = bands.map(([ring]) => ring);
  const blind = (p: Vec3): Rgb => {
    const [x, y] = p;
    const smear = 0.55 * Math.sin((x * 0.8 + y * 0.5) * 21) + 0.3 * Math.sin((x - y * 0.4) * 37 + 1);
    return among(GLASS, 1.75 + smear - 1.3 * Math.max(0, Math.hypot(x / 0.365, y / 0.55) - 0.55) * (y > 0 ? 1.6 : 0.7));
  };
  // Its corners are painted where they lie flat, and then hung on the hinge.
  const known = new Map<Vec3, Vec3>();
  const hung = flat.map((ring) => ring.map((p) => { const q = at(...p); known.set(q, p); return q; }));
  const own = (paint: (p: Vec3) => Rgb) => (q: Vec3): Rgb => paint(known.get(q) ?? [0, 0, 0]);
  skin(mesh, hung, (i) => own(i === 0 ? blind : ([x, y, z]) => (i === bands.length - 2 ? patina : brass(bands[i]![1]))([x, y + MID, z])), "first");
  for (const [wide, ...line] of CRACKS) for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [-(b[1] - a[1]) / far, (b[0] - a[0]) / far];
    const w = (n: number): number => wide * (1 - n / (line.length - 1)) + 0.0008;
    const strip = (from: number, to: number, lift: number, color: Rgb): void => {
      const put = (p: readonly [number, number], r: number): Vec3 => at(p[0] + nx * r, p[1] + ny * r, glass(p) - lift);
      const quad = [put(a, from * w(i)), put(b, from * w(i + 1)), put(b, to * w(i + 1)), put(a, to * w(i))];
      mesh.quad(quad[3]!, quad[2]!, quad[1]!, quad[0]!, { color, skin: Skin.plaster, map: FINE_STROKES });
    };
    strip(-0.5, 0.5, 0.009, hex("#150d08"));
    if (wide > 0.007) strip(0.5, 0.95, 0.008, hex("#b9a988"));
  }
  chased(mesh, (x, y, z) => at(x, y, 0.079 + z), 1, false);
  knuckle(mesh, 1.1, 1.25);
  // The clasp on its free edge.
  const edge: Place = (x, y, z) => at(-0.44 + z * -1, y, 0.03 + x);
  const clasp = piece(list, "lid", "sculpt");
  for (const [y, r] of [[0.02, 0.04], [-0.045, 0.026], [0.08, 0.024]] as const) dome(clasp, edge, 0, y, r, 1, brass(3.3), 6);
}
