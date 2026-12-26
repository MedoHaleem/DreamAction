import { norm, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { add, bell, blotch, body, CLOTH, rings, shard, STEEL, stroke, THROAT, tone, web } from "./clacker-paint";
import { BEND, END, POCKET, SLEEVE, WRIST } from "./clacker-rig";
import { flow } from "./motion";
import { piece } from "./opera-chamber";
import { mix, SIDES, TURN } from "./terror-kit";

/** The black tailcoat that nobody wears. Its two halves are open in front and slit behind, so that each can stand and stride by itself. */

/** Read off the pictures: height, half its width, how far forward and back. */
const FORM = [
  [0.004, 0.625, 0.45, -0.62], [0.03, 0.585, 0.43, -0.575], [0.1, 0.49, 0.39, -0.48], [0.2, 0.415, 0.325, -0.375], [0.32, 0.365, 0.285, -0.305], [0.46, 0.345, 0.275, -0.272], [0.6, 0.35, 0.275, -0.268], [0.74, 0.368, 0.27, -0.272],
  [0.88, 0.39, 0.255, -0.275], [1.0, 0.408, 0.225, -0.265], [1.08, 0.418, 0.18, -0.242], [1.12, 0.405, 0.145, -0.215], [1.16, 0.31, 0.12, -0.19], [1.195, 0.215, 0.105, -0.17], [1.225, 0.165, 0.092, -0.15],
] as const;
const column = (n: 1 | 2 | 3): readonly (readonly [number, number])[] => FORM.map((row) => [row[0], row[n]] as const);
const [WIDE, FRONT, BACK] = [column(1), column(2), column(3)];
/** Half the gap between its front edges: narrow at the button, cut away below. */
const GAPE = [[0, 0.33], [0.08, 0.27], [0.2, 0.175], [0.34, 0.112], [0.48, 0.082], [0.7, 0.092], [0.95, 0.12], [1.1, 0.13], [1.225, 0.12]] as const;

/** Folds that fall from the waist: ridges and valleys about it, none like its neighbour. */
const folds = (a: number, y: number): number => {
  const low = smooth(0.62, 0.05, y);
  return low * (0.62 * Math.sin(a * 6 + 0.7) + 0.42 * Math.sin(a * 9.3 - 1.1 + y * 2.4) + 0.2 * Math.sin(a * 3.1 + 2));
};
/** Creases in the back and the breast, drawn from the shoulders and the button. */
const crease = (a: number, y: number): number => bell(y, 0.86, 0.26) * 0.7 * Math.sin(a * 5 + y * 9) + bell(y, 0.5, 0.14) * Math.sin(a * 4.2 - y * 14 + 1);
/** A point of the cloth, `a` from the front towards its left, `out` metres off it. */
function cloth(a: number, y: number, out = 0): Vec3 {
  const [w, front, back] = [flow(WIDE, y), flow(FRONT, y), flow(BACK, y)];
  const power = 0.8 + 0.2 * smooth(0.4, 0.1, y);
  const pull = (v: number): number => Math.sign(v) * Math.abs(v) ** power;
  const [s, c] = [pull(Math.sin(a)), pull(Math.cos(a))];
  const k = 1 + 0.13 * folds(a, y) * (0.35 + 0.65 * smooth(0.3, 0.02, y));
  const o = out + 0.015 * crease(a, y);
  const [middle, half] = [(front + back) / 2, (front - back) / 2];
  // Where a ridge reaches the floor the hem lies flat; between two it is lifted.
  const lift = 0.05 * smooth(0.12, 0, y) * Math.max(0, -folds(a, 0) - 0.05);
  return [s * (w * k + o), y + lift, middle + c * (half * k + o)];
}
/** How far round the front a point lies that is `x` beside the middle. */
const angle = (x: number, y: number): number => Math.asin(Math.min(1, Math.abs(x) / flow(WIDE, y)) ** (1 / (0.8 + 0.2 * smooth(0.4, 0.1, y))));

const shade = (a: number, y: number, p: Vec3): Rgb => tone(CLOTH, 0.36 + 0.3 * folds(a, y) + 0.2 * crease(a, y) + 0.07 * blotch(p) + (0.16 + 0.1 * blotch(p, 0.4)) * smooth(0.95, 1.16, y) + 0.14 * smooth(0.09, 0, y));
const VENT = 0.4;
const N = 11;

/** One half of it, from its front edge round to the middle of the back. */
function half(list: Part[], s: number): void {
  const upper = [1.225, 1.192, 1.155, 1.11, 1.02, 0.88, 0.73, 0.58], lower = [0.58, VENT, 0.29, 0.19, 0.105, 0.04, 0.004];
  const place = (y: number, j: number, out = 0): [Vec3, number] => {
    const from = angle(flow(GAPE, y), y);
    const to = Math.PI - 0.07 * smooth(VENT, 0, y);
    const a = lerp(from, to, j / N);
    const [x, h, z] = cloth(s * a, y, out);
    return [[j === N && y >= VENT ? 0 : x, h, z], s * a];
  };
  const rows = (ys: readonly number[], out = 0) => ys.map((y) => Array.from({ length: N + 1 }, (_, j) => place(y, j, out)));
  const show = (mesh: PaintMesh, grid: readonly (readonly [Vec3, number][])[], ys: readonly number[], inside: boolean): void => web(mesh, grid.map((row) => row.map(([p]) => p)), (p, r, j) => {
    if (inside) return tone(CLOTH, 0.1 + 0.08 * folds(grid[r]![j]![1], ys[r]!));
    // The edges are worn, and so is the hem.
    const worn = (j === 0 ? 0.24 : 0) + (ys[r]! < VENT && j === N ? 0.16 : 0) + (ys[r]! < 0.01 ? 0.12 : 0);
    return shadeWorn(grid[r]![j]![1], ys[r]!, p, worn);
  }, inside ? s > 0 : s < 0);
  const top = piece(list, "coat", "plain", ([, y]) => ({ bone: "yoke", share: smooth(0.6, 0.98, y) }));
  show(top, rows(upper), upper, false);
  const skirt = piece(list, `foot${s}`, "plain", ([x, y]) => ({ bone: "coat", share: Math.max(smooth(0.07, 0.56, y), smooth(0.05, 0, Math.abs(x)) * smooth(0.2, 0.4, y)) }));
  show(skirt, rows(lower), lower, false);
  const low = lower.slice(1).filter((_, i) => i !== 1);
  show(skirt, rows(low, -0.03), low, true);
  // Its front edge is folded in, so that it is seen to be thick.
  const facing = (ys: readonly number[]): Vec3[][] => ys.map((y) => {
    const [p] = place(y, 0);
    return [p, [p[0] + s * 0.012, p[1], p[2] - 0.028], [p[0] + s * 0.07, p[1], p[2] - 0.05]];
  });
  web(top, facing(upper.slice(3)), (_, __, i) => tone(CLOTH, [0.4, 0.24, 0.1][i]!), s > 0);
  web(skirt, facing(lower.slice(0, 5)), (_, __, i) => tone(CLOTH, [0.4, 0.24, 0.1][i]!), s > 0);
}
const shadeWorn = (a: number, y: number, p: Vec3, worn: number): Rgb => {
  const c = shade(a, y, p);
  const w = tone(CLOTH, 0.9);
  return [lerp(c[0], w[0], worn), lerp(c[1], w[1], worn), lerp(c[2], w[2], worn)];
};

/** A point on the breast at `x` beside the middle. */
const breast = (x: number, y: number, out: number): Vec3 => cloth(Math.sign(x) * angle(x, y), y, out);

/** Lapels with a notch, the collar behind the neck, buttons, and a crumpled handkerchief. */
function trimmings(list: Part[]): void {
  const mesh = piece(list, "yoke", "plain", ([, y]) => ({ bone: "coat", share: smooth(0.98, 0.6, y) }));
  const outline = [[1.215, 0.225], [1.15, 0.262], [1.095, 0.272], [1.075, 0.225], [1.06, 0.3], [1.0, 0.31], [0.88, 0.262], [0.74, 0.19], [0.6, 0.118], [0.55, 0.09]] as const;
  for (const s of SIDES) {
    const grid = outline.map(([y, x], r) => {
      const inner = flow(GAPE, y) - 0.004;
      const off = smooth(0.52, 0.8, y);
      return [breast(s * inner, y, 0.004 + 0.008 * off), breast(s * lerp(inner, x, 0.45), y, 0.005 + 0.021 * off), breast(s * x, y + (r === 4 ? 0.012 : 0), 0.004 + 0.016 * off), breast(s * (x + 0.004), y, -0.004)];
    });
    web(mesh, grid, (p, r, i) => tone(CLOTH, [0.5, 0.5, 0.95, 0.08][i]! + 0.05 * blotch(p) - (r === 3 ? 0.2 : 0)), s < 0);
    // The breast pocket.
    const [px, py] = [s * 0.3, 0.83];
    const slit = [[-0.062, 0.012], [0.062, 0.022], [0.062, -0.012], [-0.062, -0.022]].map(([x, y]) => breast(px + x!, py + y!, 0.012));
    const [a, b] = [tone(CLOTH, 0.7), tone(CLOTH, 0.3)];
    shard(mesh, [slit[0]!, slit[3]!, slit[2]!], [a, b, b]);
    shard(mesh, [slit[0]!, slit[2]!, slit[1]!], [a, b, a]);
    const button = breast(s * 0.135, 0.47, 0.012);
    const [up, r] = [norm([s * 0.3, 0, 1]), 0.021];
    const turn = (n: number, k: number, out: number): Vec3 => add([button[0] + Math.cos((n / 7) * TURN) * r * k, button[1] + Math.sin((n / 7) * TURN) * r * k, button[2] - s * Math.cos((n / 7) * TURN) * r * k * 0.3], up, out);
    const disc = [[1, 0.001], [0.85, 0.008], [0.55, 0.004]].map(([k, out]) => Array.from({ length: 8 }, (_, n) => turn(n, k!, out!)));
    web(mesh, disc, (_, r) => tone(STEEL, [0.1, 0.62, 0.16][r]!), true);
    for (let n = 0; n < 7; n++) shard(mesh, [disc[2]![n]!, disc[2]![n + 1]!, turn(0, 0, 0.004)], [tone(STEEL, 0.16), tone(STEEL, 0.16), tone(STEEL, 0.4)]);
  }
  // Only in its left pocket: a handkerchief, crushed by the rod.
  const at = breast(0.3, 0.845, 0.016);
  const rag = [[-0.055, -0.01], [-0.062, 0.03], [-0.03, 0.02], [-0.022, 0.058], [0.012, 0.028], [0.04, 0.062], [0.046, 0.018], [0.064, 0.012], [0.05, -0.016]].map(([x, y], i): Vec3 => add(at, [x!, y!, 0.012 + 0.014 * Math.sin(i * 2.6)]));
  const heart = add(at, [0, 0.012, 0.034]);
  rag.forEach((p, i) => { const q = rag[(i + 1) % rag.length]!; shard(mesh, [heart, q, p], [tone(STEEL, 0.62), tone(STEEL, 0.4 + 0.3 * (i % 2)), tone(STEEL, 0.75 - 0.3 * (i % 2))]); });
  // The seam down its back.
  stroke(mesh, [1.155, 1.11, 1.02, 0.88, 0.73, 0.58, 0.4].map((y) => [cloth(Math.PI, y, 0.004), [0, 0, -1]] as const), () => 0.0035, tone(CLOTH, 0.02));
  // The collar turns down behind the neck.
  const collar = [[1.2, -0.02, 0.3], [1.262, 0.0, 0.62], [1.268, 0.016, 0.8], [1.182, 0.04, 0.5]].map(([y, out, k]) => Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI * lerp(0.42, 1.58, i / 10);
    // Its two ends lie flat on the cloth, under the lapels.
    const ends = smooth(0.45, 1, Math.abs(i - 5) / 5);
    const [x, , z] = cloth(a, Math.min(1.215, y!), lerp(out!, 0.004, ends));
    return [[x * (1 - 0.1 * ends), y! - 0.012 * Math.cos(a) - 0.012 * ends, z] as Vec3, k!] as const;
  }));
  web(mesh, collar.map((row) => row.map(([p]) => p)), (p, r, i) => tone(CLOTH, collar[r]![i]![1] + 0.06 * blotch(p)));
}

/** What is seen between its front edges: the lining of its back, in slack folds, and the dark under the collar. */
function lining(list: Part[]): void {
  const ys = [1.21, 1.02, 0.78, 0.56, 0.34, 0.14, 0.012];
  const point = (y: number, i: number): Vec3 => {
    const x = lerp(-1, 1, i / 10) * (0.2 + 0.16 * smooth(0.4, 0, y) - 0.05 * smooth(1, 1.2, y));
    return [x, y, 0.09 * smooth(1.25, 0.95, y) - 0.55 * x * x + 0.02 * Math.sin(i * 2.1) * smooth(1.2, 0.8, y) + 0.05 * smooth(0.3, 0, y)];
  };
  const tint = (_: Vec3, r: number, i: number): Rgb => tone(CLOTH, 0.14 + 0.1 * Math.sin(i * 2.1) - 0.02 * r);
  web(piece(list, "coat", "plain", ([, y]) => ({ bone: "yoke", share: smooth(0.6, 0.98, y) })), ys.slice(0, 4).map((y) => Array.from({ length: 11 }, (_, i) => point(y, i))), tint);
  for (const s of SIDES) {
    const mesh = piece(list, `foot${s}`, "plain", ([x, y]) => ({ bone: "coat", share: Math.max(smooth(0.07, 0.56, y), smooth(0.12, 0, Math.abs(x)) * smooth(0.1, 0.4, y)) }));
    const panel = ys.slice(3).map((y) => Array.from({ length: 6 }, (_, i) => point(y, s > 0 ? i + 5 : i)));
    // Seen from behind as well, through the slit.
    for (const back of [false, true]) web(mesh, panel, (p, r, i) => tint(p, r + 3, s > 0 ? i + 5 : i), back);
  }
  // Under the seat it is shut, so that nobody looks through the neck.
  const mesh = piece(list, "yoke");
  const neck = Array.from({ length: 14 }, (_, i) => cloth((i / 14) * TURN, 1.212, -0.012));
  neck.forEach((p, i) => shard(mesh, [p, neck[(i + 1) % 14]!, [0, 1.19, -0.03]], [tone(CLOTH, 0.12), tone(CLOTH, 0.12), THROAT]));
  stroke(mesh, [[-0.04, 1.1], [0.04, 1.1]].map(([x, y]) => [[x!, y!, 0.082], [0, 0, 1]] as [Vec3, Vec3]), () => 0.006, tone(STEEL, 0.6));
}

/** A sleeve in one piece, so that nothing parts at the elbow: it hangs in rucks there, and lies open on the floor. */
function sleeve(list: Part[], s: number): void {
  const [a, b, e] = [SLEEVE(s), BEND(s), END(s)];
  const mesh = piece(list, `sleeve${s}`, "plain", (p) => {
    const d = norm([e[0] - a[0], e[1] - a[1], e[2] - a[2]]);
    const k = (p[0] - b[0]) * d[0] + (p[1] - b[1]) * d[1] + (p[2] - b[2]) * d[2];
    return { bone: `cuff${s}`, share: smooth(-0.085, 0.085, k) };
  });
  const along = (k: number): Vec3 => (k < 0.5 ? mix(a, b, k * 2) : mix(b, e, k * 2 - 1));
  const rows: [number, number, number][] = [[-0.1, 0.06, 0.3], [-0.05, 0.108, 0.5], [0.06, 0.13, 0.5], [0.3, 0.12, 0.34], [0.41, 0.119, 0.56], [0.46, 0.111, 0.16], [0.52, 0.12, 0.6], [0.575, 0.11, 0.15], [0.64, 0.116, 0.52], [0.8, 0.114, 0.32], [1, 0.128, 0.7], [0.995, 0.114, 0.2], [0.88, 0.1, 0]];
  const N = 10;
  const made = rings(rows.map(([k]) => along(k)), rows.map(([, r]) => [r, r]), N, [0, 0, 1], (n, i) => 1 + (i > 2 && i < 10 ? 0.05 * Math.sin(n * 2.6 + i * 1.9) : 0));
  // `rings` looks along the sleeve: the last two would turn back, so they are laid by hand.
  const d = norm([e[0] - b[0], e[1] - b[1], e[2] - b[2]]);
  const mouth = made[10]!;
  made[11] = mouth.map((p) => add(mix(p, e, 0.12), d, -0.004));
  made[12] = mouth.map((p) => add(mix(p, e, 0.24), d, -0.13));
  // The rucks run slantwise about the elbow, each its own way.
  for (let i = 4; i < 9; i++) made[i] = made[i]!.map((p, n) => add(p, d, 0.024 * Math.sin((n / N) * TURN + i * 1.3 * s) + 0.012 * Math.sin((n / N) * TURN * 2 + i)));
  body(mesh, made, (p, r, i) => (r === 12 ? THROAT : tone(CLOTH, rows[r]![2] + 0.12 * Math.sin(i * 2.6 + r) + 0.07 * blotch(p))));
  for (let n = 0; n < 2; n++) {
    const p = mix(b, e, 0.82 + n * 0.08);
    const up = norm([s * 0.75, 0.25, -0.5]);
    const at = add(p, up, 0.122);
    const [u, v] = [norm([d[0], d[1], d[2]]), [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]] as Vec3];
    const ring = Array.from({ length: 6 }, (_, i) => add(add(at, u, Math.cos((i / 6) * TURN) * 0.013), v, Math.sin((i / 6) * TURN) * 0.013));
    const top = add(at, up, 0.007);
    ring.forEach((q, i) => shard(mesh, [q, ring[(i + 1) % 6]!, top], [tone(STEEL, 0.1), tone(STEEL, 0.1), tone(STEEL, 0.7)]));
  }
}

function rod(list: Part[], s: number): void {
  const mesh = piece(list, `rod${s}`);
  const [from, to] = [mix(POCKET(s), WRIST(s), -0.08), mix(POCKET(s), WRIST(s), 0.99)];
  body(mesh, rings([from, to], [[0.0085, 0.0085], [0.0085, 0.0085]], 6), (_, __, i) => tone(STEEL, i % 3 ? 0.4 : 0.9));
}

export function tailcoat(list: Part[]): void {
  for (const s of SIDES) { half(list, s); sleeve(list, s); rod(list, s); }
  trimmings(list);
  lining(list);
}
