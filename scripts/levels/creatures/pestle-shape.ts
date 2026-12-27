import { blend, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, type Part, ring } from "../../arena/creatures/rig";
import { add, ARMS, EYE, FORE, type Paw, PAWS, STAFF, sub } from "./pestle-rig";
import { mix, SIDES, T, tube, TURN } from "./terror-kit";

/** What the Pestle is made of: grey-veined marble with two black cracks, bronze gone green in its hollows, and mint powder. */

const luck = (n: number): number => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const look = (color: Rgb, skin: Look["skin"] = Skin.plaster): Look => ({ color, skin, map: FINE_STROKES });
/** A colour between the darkest and the lightest of a stuff, `k` 0 to 1. The lid of a shape that names no `k` for it is rather dark. */
const shade = (steps: readonly string[]) => {
  const colors = steps.map(hex);
  return (k: number): Rgb => {
    const at = Math.min(0.9999, Math.max(0, Number.isFinite(k) ? k : 0.35)) * (colors.length - 1);
    return blend(colors[Math.floor(at)]!, colors[Math.ceil(at)]!, at % 1);
  };
};
const marble = shade(["#77758a", "#a3a1b0", "#c9c7ce", "#e6e4e4", "#f6f3ee"]);
const bronze = shade(["#17100e", "#33221a", "#523625", "#7b5434", "#bd8c50"]);
const verdigris = hex("#4c7565");
const mint = shade(["#2f8a68", "#45b288", "#62d3a3", "#88e8bf"]);
const VEIN = hex("#75738a");
const CRACK = hex("#15121a");
/** Bronze at a place: `k` how light it is; in patches the green has got into it. */
const metal = (k: number, seed: number): Look => {
  const green = Math.max(0, luck(seed * 1.7) - 0.6) * 0.9;
  return look(blend(bronze(k + 0.2 * (luck(seed) - 0.5)), verdigris, green));
};

const part = (list: Part[], bone: string, lit?: Part["lit"]): PaintMesh => {
  const mesh = new PaintMesh();
  list.push({ bone, mesh, ...(lit && { lit }) });
  return mesh;
};

// ---------- The bowl ----------

const ROUND = 16;
/** Radius and height, from the foot over the lip and down inside. */
const PROFILE = [[0.285, 0.3], [0.285, 0.345], [0.27, 0.37], [0.29, 0.43], [0.45, 0.52], [0.575, 0.675], [0.64, 0.857], [0.665, 1.05], [0.672, 1.235], [0.745, 1.3], [0.745, 1.415], [0.722, 1.45], [0.615, 1.45], [0.575, 1.38], [0.56, 1.28]] as const;
const LIGHT = [0.3, 0.45, 0.35, 0.3, 0.42, 0.55, 0.62, 0.6, 0.38, 0.7, 0.85, 0.95, 0.5, 0.25] as const;
/** The place on the outside of its marble, a little proud of it: `a` from the front to its left. */
function on(a: number, y: number, proud = 0.003): Vec3 {
  let i = 1;
  while (i < 10 && PROFILE[i]![1] < y) i++;
  const [[r0, y0], [r1, y1]] = [PROFILE[i - 1]!, PROFILE[i]!];
  const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  // It has sixteen flat sides, and a line on it keeps to them.
  const half = Math.PI / ROUND;
  const off = ((((a % (2 * half)) + 2 * half) % (2 * half)) - half);
  const flat = (r * Math.cos(half)) / Math.cos(off) + proud;
  return [Math.sin(a) * flat, y, Math.cos(a) * flat];
}
type Line = readonly (readonly [a: number, y: number])[];
/** A stroke that follows the marble: `wide` metres in its middle, thin at its ends, or only at its last. */
function line(mesh: PaintMesh, points: Line, wide: number, color: Rgb, proud: number, tapers: "both" | "last" = "both"): void {
  const fine: [number, number][] = [];
  points.forEach(([a, y], i) => {
    const next = points[i + 1];
    if (!next) return void fine.push([a, y]);
    const steps = Math.max(1, Math.ceil(Math.hypot((next[0] - a) * 0.66, next[1] - y) / 0.06));
    for (let n = 0; n < steps; n++) fine.push([a + ((next[0] - a) * n) / steps, y + ((next[1] - y) * n) / steps]);
  });
  const edge = (i: number, side: number): Vec3 => {
    const [p, q] = [fine[Math.max(0, i - 1)]!, fine[Math.min(fine.length - 1, i + 1)]!];
    const [da, dy] = [(q[0] - p[0]) * 0.66, q[1] - p[1]];
    const far = Math.hypot(da, dy) || 1;
    const k = i / (fine.length - 1);
    const w = (wide / 2) * (tapers === "both" ? Math.sin(Math.PI * (0.06 + 0.88 * k)) : 1 - 0.92 * k ** 1.6) * (0.75 + 0.5 * luck(i * 3.3 + points.length));
    return on(fine[i]![0] + (side * w * dy) / far / 0.66, fine[i]![1] - (side * w * da) / far, proud);
  };
  const paint = look(color);
  for (let i = 0; i + 1 < fine.length; i++) {
    const [a, b, c, d] = [edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1)];
    const out = norm([a[0], 0, a[2]]);
    for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) {
      const n = [(q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), 0, (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])];
      if (n[0]! * out[0] + n[2]! * out[2] > 0) facet(mesh, p, q, r, paint);
      else facet(mesh, p, r, q, paint);
    }
  }
}
/** Read off the front view, in its pixels: 512 is the middle, 937 the floor. */
const seen = (points: readonly (readonly [number, number])[], turn = 0): Line => points.map(([px, py]) => {
  const [x, y] = [(px - 512) * 0.002334, (937 - py) * 0.002334];
  let i = 1;
  while (i < 10 && PROFILE[i]![1] < y) i++;
  const [[r0, y0], [r1, y1]] = [PROFILE[i - 1]!, PROFILE[i]!];
  return [turn + Math.asin(Math.min(0.98, Math.max(-0.98, x / (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0))))), y];
});
const CRACKS: readonly (readonly [Line, number])[] = [
  [seen([[303, 322], [304, 372], [318, 405], [333, 425], [340, 455], [368, 488], [362, 545], [355, 590], [362, 615], [338, 676]]), 0.036],
  [seen([[368, 488], [392, 465], [400, 440], [434, 420]]), 0.016], [seen([[361, 545], [400, 572], [426, 563]]), 0.02], [seen([[361, 612], [395, 645], [414, 686]]), 0.018],
  [seen([[676, 592], [684, 560], [683, 518], [705, 492], [716, 446]]), 0.026], [seen([[684, 520], [673, 480]]), 0.014], [seen([[676, 588], [640, 612]]), 0.03],
  // Those of the side view, behind its arms; the third there is the long one in front, seen again.
  [seen([[352, 330], [345, 385], [370, 420], [352, 470], [385, 520]], -Math.PI / 2), 0.018],
  [seen([[300, 520], [330, 590], [318, 650], [345, 716]], -Math.PI / 2), 0.022], [seen([[640, 325], [652, 400], [628, 470], [650, 540]], Math.PI / 2), 0.022],
];
function bowl(list: Part[]): void {
  const mesh = part(list, "bowl");
  loft(mesh, PROFILE.map(([r, y]) => ring([0, y, 0], r, r, ROUND)), (r, i) => (r >= 13 ? look(hex("#5d6f6b")) : look(marble(LIGHT[r]! + 0.3 * (luck(r * 7.7 + i * 3.1) - 0.5)))), "both");
  // Veins run aslant, all the same way, as they do in one block.
  for (let i = 0; i < 34; i++) {
    let [a, y] = [(i / 34) * TURN + 0.2 * luck(i), 0.5 + 0.62 * luck(i + 40)];
    const points: [number, number][] = [[a, y]];
    for (let n = 0; n < 4 && y < 1.36; n++) points.push([a += 0.07 + 0.13 * luck(i * 5 + n), y = Math.min(1.4, y + 0.07 + 0.09 * luck(i * 9 + n))]);
    line(mesh, points, 0.012 + 0.026 * luck(i + 7) ** 2, blend(VEIN, marble(0.55), 0.7 * luck(i + 3)), 0.002);
  }
  for (const [points, wide] of CRACKS) {
    line(mesh, points.map(([a, y]) => [a + 0.012, y - 0.006]), wide * 1.25, marble(0.98), 0.003, "last");
    line(mesh, points, wide, CRACK, 0.005, "last");
  }
  // The plates its arms turn in, each with a row of bolts.
  for (const s of SIDES) {
    const disc = (x: number, r: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => { const a = (s * i * TURN) / 10; return [s * x, 1.025 + Math.cos(a) * r, Math.sin(a) * r]; });
    loft(mesh, [disc(0.6, 0.185), disc(0.695, 0.185), disc(0.712, 0.165), disc(0.712, 0.13), disc(0.69, 0.12)], (r, i) => metal([0.3, 0.75, 0.5, 0.15, 0.1][r]!, i * 3 + r * 17 + s));
  }
  // A band of bronze below, that the legs are set in.
  loft(mesh, [[0.3, 0.385], [0.325, 0.4], [0.325, 0.44], [0.3, 0.455]].map(([r, y]) => ring([0, y!, 0], r!, r!, ROUND)), (r, i) => metal([0.3, 0.55, 0.65][r]!, i + r * 31), "none");
}
function heap(list: Part[]): void {
  const mesh = part(list, "heap");
  const rows = [[1.39, 0.6, 0], [1.45, 0.51, 0.05], [1.505, 0.42, 0.09], [1.56, 0.33, 0.2], [1.62, 0.25, 0.24], [1.67, 0.17, 0.2], [1.72, 0.085, 0.14]] as const;
  const sides = 13;
  const at = (r: number, i: number): Vec3 => {
    const [y, wide, rough] = rows[r]!;
    const a = ((i + (r % 2) / 2) / sides) * TURN;
    const out = wide * (1 + rough * (luck(r * 13.3 + i * 4.7) - 0.5) * 2);
    return [Math.sin(a) * out, y + 0.055 * (r ? luck(r * 3.1 + i * 9.7) - 0.5 : 0), Math.cos(a) * out];
  };
  const colour = (r: number, i: number, n: number): Look => look(mint(0.35 + 0.09 * r + 0.42 * (luck(r * 5.9 + i * 2.3 + n * 7.1) - 0.45)));
  const top: Vec3 = [0.01, 1.765, 0];
  for (let r = 0; r < rows.length; r++) for (let i = 0; i < sides; i++) {
    const [p, q] = [at(r, i), at(r, (i + 1) % sides)];
    if (r === rows.length - 1) { facet(mesh, p, q, top, colour(r, i, 0)); continue; }
    // Every second row stands half a step on, so that the lumps lie like broken stone.
    const [u, v] = r % 2 ? [at(r + 1, (i + 1) % sides), at(r + 1, (i + 2) % sides)] : [at(r + 1, i), at(r + 1, (i + 1) % sides)];
    facet(mesh, p, q, u, colour(r, i, 0));
    facet(mesh, q, v, u, colour(r, i, 1));
  }
}

// ---------- The eye ----------

/** How far its lids are turned away behind the ring as modelled, in radians. */
export const LIDS = 1.5;
const BALL = 0.185;
function eye(list: Part[]): void {
  const [cx, cy, cz] = EYE;
  const round = (r: number, z: number, n = 12, turn = 0): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = turn + (i / n) * TURN; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + z]; });
  // Part of the bowl, so that the eye can come out of it.
  loft(part(list, "bowl"), [round(0.2, 0), round(0.213, 0.115), round(0.2, 0.14), round(0.176, 0.143), round(0.164, 0.1), round(0.12, 0.1)], (r, i) => (r === 4 ? look(CRACK) : metal([0.35, 0.72, 0.9, 0.35][r]!, i * 2 + r * 13)), "none");
  const ball = part(list, "eye", "weak");
  const amber = ["#a8480a", "#e07a12", "#ffa426", "#ffc65a", "#fff0c4"];
  const cap = (polar: number, turn = 0): Vec3[] => round(BALL * Math.sin(polar), BALL * Math.cos(polar), 10, turn);
  // Cut like a stone: light falls into it from above on its right and comes out again below on its left.
  const cut = (k: number, a: number): Look => ({ ...T.amber, color: hex(amber[Math.min(4, Math.max(0, Math.round(k + 1.3 * Math.cos(a - 2.2))))]!) });
  loft(ball, [cap(1.7), cap(1.1), cap(0.72, 0.314), cap(0.34)], (r, i) => cut([0.6, 1.1, 1.9][r]! + 0.5 * (i % 2), (i / 10) * TURN), "none");
  const front = cap(0.34);
  front.forEach((p, i) => facet(ball, p, front[(i + 1) % 10]!, [cx, cy, cz + BALL], cut(2.6, (i / 10) * TURN)));
  for (const s of SIDES) {
    const lid = part(list, `lid${s}`);
    const [rows, cols] = [4, 8];
    // `up` runs from above it (0) to its front (a quarter round), and for the lower one from there on.
    const at = (r: number, c: number): Vec3 => {
      const up = (s > 0 ? 0 : Math.PI / 2) + (r / rows) * (Math.PI / 2) - s * LIDS;
      const side = -Math.PI / 2 + (c / cols) * Math.PI;
      const [x, w] = [Math.sin(side) * BALL * 1.045, Math.cos(side) * BALL * 1.045];
      return [cx + x, cy + Math.cos(up) * w, cz + Math.sin(up) * w];
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const edge = r === (s > 0 ? rows - 1 : 0);
      const paint = metal(edge ? 0.85 : 0.5, r * 5 + c * 11 + s);
      for (const [p, q, o] of [[at(r, c), at(r + 1, c), at(r + 1, c + 1)], [at(r, c), at(r + 1, c + 1), at(r, c + 1)]] as const) { facet(lid, p, q, o, paint); facet(lid, p, o, q, metal(0.1, r + c)); }
    }
  }
}

// ---------- What it stands on ----------

function lion(list: Part[], { name, turn }: Paw): void {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  /** `u` outwards, `v` to the side, `y` up. */
  const at = (u: number, v: number, y: number): Vec3 => [s * u + c * v, y, c * u - s * v];
  const oval = (u: number, y: number, hu: number, hv: number, rough: number, n = 10): Vec3[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TURN;
    const k = 1 + (i % 2 ? -rough : rough);
    return at(u + Math.cos(a) * hu * k, Math.sin(a) * hv * k, y);
  });
  const head = part(list, `leg${name}`);
  // The mane, in locks: every second one stands out.
  loft(head, [oval(0.44, 0.17, 0.075, 0.085, 0.1), oval(0.45, 0.235, 0.125, 0.135, 0.1), oval(0.45, 0.33, 0.15, 0.17, 0.08), oval(0.44, 0.43, 0.145, 0.165, 0.06), oval(0.42, 0.5, 0.1, 0.12, 0.05), oval(0.4, 0.525, 0.05, 0.06, 0)], (r, i) => metal([0.12, 0.3, 0.38, 0.55, 0.7][r]! + (i % 2 ? 0.08 : -0.08), r * 11 + i * 7));
  // About its face the mane stands out in two rows of pointed locks, and makes a lion of it.
  for (const { n, from, over, to, k } of [{ n: 11, from: [0.575, 0.13], over: [0.57, 0.185], to: [0.44, 0.228], k: 0.42 }, { n: 10, from: [0.615, 0.095], over: [0.61, 0.142], to: [0.52, 0.205], k: 0.66 }] as const) {
    const lock = (a: number, [u, r]: readonly [number, number]): Vec3 => at(u, Math.sin(a) * r, 0.338 + Math.cos(a) * r * 0.9);
    for (let i = 0; i < n; i++) {
      const [a, half] = [((i + 0.5) / n) * TURN, (TURN / n) * 0.62];
      const [left, right, back, tip] = [lock(a - half, from), lock(a + half, from), lock(a, over), lock(a + 0.12, [to[0], to[1] * (0.95 + 0.14 * luck(i + n))])];
      const [low, high] = [metal(k - 0.05, i * 3 + n), metal(k + 0.2, i * 5 + n + 1)];
      const [sideOne, sideTwo] = [lock(a - half * 0.95, over), lock(a + half * 0.95, over)];
      for (const [p, q, o, paint] of [[left, back, right, high], [left, sideOne, back, high], [right, back, sideTwo, low], [sideOne, tip, back, high], [sideTwo, back, tip, low]] as const) facet(head, p, o, q, paint);
    }
  }
  const box = (u: number, v: number, low: number, high: number): Vec3[] => [at(u, -v, low), at(u, v, low), at(u, v * 0.8, high), at(u, -v * 0.8, high)];
  loft(head, [box(0.53, 0.11, 0.24, 0.45), box(0.6, 0.095, 0.232, 0.435), box(0.635, 0.07, 0.228, 0.365), box(0.69, 0.058, 0.232, 0.345), box(0.706, 0.04, 0.25, 0.33)], (r, i) => metal([0.42, 0.66, 0.6, 0.8][r]! - (i === 0 ? 0.35 : 0), r * 5 + i * 3 + 2), "last");
  for (const side of SIDES) {
    // Brow, eye, cheek and ear.
    tube(head, [at(0.612, side * 0.02, 0.4), at(0.61, side * 0.06, 0.428), at(0.565, side * 0.105, 0.42)], [0.016, 0.02, 0.014], metal(0.85, side + 3), 4);
    tube(head, [at(0.625, side * 0.03, 0.385), at(0.605, side * 0.078, 0.39)], [0.012, 0.012], look(CRACK), 4);
    tube(head, [at(0.708, 0, 0.292), at(0.703, side * 0.036, 0.264), at(0.655, side * 0.069, 0.27)], [0.006, 0.008, 0.005], look(CRACK), 4);
    tube(head, [at(0.46, side * 0.1, 0.47), at(0.475, side * 0.132, 0.51), at(0.47, side * 0.14, 0.545)], [0.035, 0.03, 0.005], metal(0.6, side + 9), 5);
  }
  tube(head, [at(0.69, 0, 0.338), at(0.715, 0, 0.325)], [0.03, 0.018], look(bronze(0.05)), 5);
  tube(part(list, `shin${name}`), [at(0.42, 0, 0.31), at(0.425, 0, 0.2), at(0.44, 0, 0.09)], [0.09, 0.1, 0.09], (r, i) => metal(0.4 + 0.12 * r, r * 3 + i * 5), 7);
  const paw = part(list, `paw${name}`);
  const slab = (u: number, v: number, h: number): Vec3[] => [at(u, -v, 0), at(u, v, 0), at(u, v * 0.92, h * 0.6), at(u, v * 0.5, h), at(u, -v * 0.5, h), at(u, -v * 0.92, h * 0.6)];
  loft(paw, [slab(0.33, 0.07, 0.07), slab(0.36, 0.1, 0.14), slab(0.47, 0.115, 0.155), slab(0.57, 0.125, 0.115), slab(0.61, 0.122, 0.085)], (r, i) => metal([0.25, 0.4, 0.6, 0.7][r]! - (i === 0 ? 0.4 : 0), r * 7 + i * 3 + 1));
  for (let i = 0; i < 4; i++) {
    const [v, far] = [(i - 1.5) * 0.062, i === 0 || i === 3 ? 0 : 0.022];
    tube(paw, [at(0.575 + far, v, 0.068), at(0.62 + far, v, 0.06), at(0.665 + far, v * 1.03, 0.032)], [0.028, 0.036, 0.024], metal(0.72, i * 3 + turn), 5);
    tube(paw, [at(0.665 + far, v * 1.03, 0.034), at(0.695 + far, v * 1.05, 0.006)], [0.013, 0.004], look(bronze(0.12)), 4);
  }
}

// ---------- Its arms and what they hold ----------

/** Points of a hand from what it holds: away towards the palm, on along the fingers, and across. */
function arm(list: Part[], s: 1 | -1): void {
  const { shoulder, elbow, wrist, grip } = ARMS[s];
  const seed = s * 40 + 50;
  const upper = part(list, `arm${s}`);
  const ball = (mesh: PaintMesh, at: Vec3, r: number, k: number, own: number): void => {
    const n = 8;
    loft(mesh, [[-1, 0.4], [-0.62, 0.8], [0, 1], [0.62, 0.8], [1, 0.4]].map(([y, w]) => Array.from({ length: n }, (_, i): Vec3 => { const a = (i / n) * TURN + 0.2; return [at[0] + Math.sin(a) * w! * r, at[1] + y! * r * 0.95, at[2] + Math.cos(a) * w! * r]; })), (row, i) => metal(k + 0.1 * row, own + row * 5 + i * 3));
  };
  ball(upper, shoulder, 0.135, 0.42, seed);
  tube(upper, [mix(shoulder, elbow, 0.2), mix(shoulder, elbow, 0.5), mix(shoulder, elbow, 0.8)], [0.088, 0.076, 0.085], (r, i) => metal(0.45 + 0.1 * r, seed + i * 7 + r), 7);
  const fore = part(list, `fore${s}`);
  ball(fore, elbow, 0.122, 0.45, seed + 3);
  const way = norm(sub(wrist, elbow));
  const cuff = [[0.035, 0.1], [0.045, 0.162], [0.095, 0.182], [0.125, 0.16], [0.27, 0.13], [0.285, 0.148], [0.335, 0.148], [0.35, 0.12], [0.33, 0.07]] as const;
  tube(fore, cuff.map(([d]) => add(elbow, way, d)), cuff.map(([, r]) => r), (r, i) => metal([0.2, 0.55, 0.88, i % 2 ? 0.5 : 0.62, 0.5, 0.85, 0.6, 0.06][r]!, seed + r * 9 + i * 5), 8);
  // The rod is pushed home into the cuff and polished by it.
  const rod = part(list, `rod${s}`);
  tube(rod, [add(wrist, way, 0.02), add(wrist, way, -0.2), add(wrist, way, 0.03 - FORE)], [0.052, 0.052, 0.052], (_, i) => look(bronze(i % 2 ? 0.95 : 0.7)), 7);
  // A second tube between the two, for when it has to reach far.
  tube(part(list, `sleeve${s}`), [add(wrist, way, -0.02), add(wrist, way, -0.05), add(wrist, way, 0.05 - FORE)], [0.066, 0.08, 0.076], (r, i) => metal(0.78 - 0.2 * r, seed + i * 3 + r + 90), 7);
  const hand = part(list, `hand${s}`);
  ball(hand, wrist, 0.078, 0.4, seed + 5);
  const { at: g, out, forth } = grip;
  const side: Vec3 = [forth[1] * out[2] - forth[2] * out[1], forth[2] * out[0] - forth[0] * out[2], forth[0] * out[1] - forth[1] * out[0]];
  const p = (o: number, f: number, a: number): Vec3 => add(add(add(g, out, o), forth, f), side, a);
  const slab = (f: number, o0: number, o1: number, a: number): Vec3[] => [p(o0, f, -a), p(o0, f, a), p(o1, f, a * 0.85), p(o1, f, -a * 0.85)];
  const palm = [slab(-0.17, 0.11, 0.19, 0.075), slab(-0.13, 0.105, 0.21, 0.115), slab(0.06, 0.11, 0.215, 0.13), slab(0.1, 0.115, 0.195, 0.12)];
  loft(hand, palm.map((row) => [...row].reverse()), (r, i) => metal(0.5 + (i % 2) * 0.18, seed + r * 5 + i));
  // The left one lies about the pestle, the right one is a fist.
  const [digits, thumb] = s > 0
    ? [[[0.165, 0.07], [0.115, 0.152], [-0.055, 0.16], [-0.128, 0.105], [-0.13, 0.03]], [[0.15, -0.12], [0.06, -0.165], [-0.06, -0.15], [-0.12, -0.09]]] as const
    : [[[0.165, 0.07], [0.135, 0.145], [0.03, 0.15], [-0.015, 0.085], [0.035, 0.02]], [[0.14, -0.13], [0.06, -0.1], [-0.02, -0.02], [-0.035, 0.06]]] as const;
  for (let i = -1; i <= 1; i++) tube(hand, digits.map(([o, f]) => p(o, f, i * 0.083)), [0.036, 0.041, 0.039, 0.036, 0.028], (r, n) => metal([0.4, 0.75, 0.62, 0.5][r]! + (n % 2) * 0.1, seed + i * 7 + r), 4);
  tube(hand, thumb.map(([o, f], i) => p(o, f, 0.1 - 0.015 * i)), [0.036, 0.04, 0.036, 0.026], (r) => metal(0.6 - 0.08 * r, seed + r * 3 + 60), 4);
}
/** Radius and height of the pestle: the knob it pounds with, its waist, and the heavy end that is up. */
const STAVE = [[0.03, 0], [0.09, 0.03], [0.137, 0.085], [0.146, 0.125], [0.146, 0.16], [0.1, 0.2], [0.09, 0.32], [0.084, 0.7], [0.098, 1.12], [0.13, 1.44], [0.176, 1.86], [0.178, 1.905], [0.105, 1.97], [0.03, 2]] as const;
function staff(list: Part[]): void {
  const mesh = part(list, "pestle");
  const n = 10;
  loft(mesh, STAVE.map(([r, y]) => ring([STAFF[0], y, STAFF[2]], r, r, n)), (r, i) => look(marble((r < 5 ? 0.42 + 0.05 * r : 0.62) + 0.22 * (luck(i * 3.7 + r * 0.31) - 0.5) + (r > 10 ? 0.15 : 0))));
  const at = (a: number, y: number): Vec3 => {
    let i = 1;
    while (i < STAVE.length - 1 && STAVE[i]![1] < y) i++;
    const [[r0, y0], [r1, y1]] = [STAVE[i - 1]!, STAVE[i]!];
    const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    const half = Math.PI / n;
    const flat = (r * Math.cos(half)) / Math.cos((((a % (2 * half)) + 2 * half) % (2 * half)) - half) + 0.002;
    return [STAFF[0] + Math.sin(a) * flat, y, STAFF[2] + Math.cos(a) * flat];
  };
  for (let i = 0; i < 9; i++) {
    let [a, y] = [i * 2.1, 0.28 + 1.5 * luck(i + 20)];
    const w = 0.004 + 0.005 * luck(i);
    const color = look(blend(VEIN, marble(0.5), 0.4 * luck(i + 5)));
    for (let k = 0; k < 6 && y < 1.82; k++) {
      const [b, z] = [a + 0.22 + 0.2 * luck(i * 7 + k), y + 0.05 + 0.05 * luck(i * 3 + k)];
      mesh.quad(at(a, y - w), at(b, z - w), at(b, z + w), at(a, y + w), color);
      [a, y] = [b, z];
    }
  }
  // Where it will strike glows as it is lifted: a seam round the knob.
  const seam = part(list, "pestle", "threat");
  loft(seam, [[0.139, 0.09], [0.15, 0.108], [0.15, 0.124], [0.146, 0.142]].map(([r, y]) => ring([STAFF[0], y!, STAFF[2]], r!, r!, n)), T.ember, "none");
}

export function parts(): Part[] {
  const list: Part[] = [];
  bowl(list);
  heap(list);
  eye(list);
  for (const paw of PAWS) lion(list, paw);
  for (const s of SIDES) arm(list, s);
  staff(list);
  return list;
}
