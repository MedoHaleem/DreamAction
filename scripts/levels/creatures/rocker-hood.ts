import { cross, hex, norm, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { ball, dab, darker, lace, net, odd } from "./rocker-shape";
import { mix, SIDES, TURN } from "./terror-kit";

/** The mourning hood on its four bows: black cloth drawn tight between them, lace with holes about its mouth, curtains drawn aside, a skirt behind, and a veil of net that has slipped to its left. */

export const HINGE: Vec3 = [0, 0.97, -0.11];
/** How the bows lean over the horizontal behind the hinge, and how long they are. */
const BOWS = [[Math.PI / 2, 0.528], [1.126, 0.478], [0.593, 0.42], [0.03, 0.368]] as const;
const [BLACK, INK, CLOTH, WORN, HEM] = [hex("#19181d"), hex("#242329"), hex("#2c2c31"), hex("#403f43"), hex("#48464c")];
const [LACE, THREAD] = [hex("#45434b"), hex("#2b2930")];

/** A point of a bow: `u` 0 at its left hinge, 1 at its right. */
function bow(u: number, lean: number, r: number, wide = 1): Vec3 {
  const [c, s] = [Math.cos(Math.PI * u), Math.max(0, Math.sin(Math.PI * u))];
  const [x, h] = [Math.sign(c) * Math.abs(c) ** 0.82 * 0.34 * wide, s ** 0.82 * r];
  return [x, HINGE[1] + h * Math.sin(lean), HINGE[2] - h * Math.cos(lean)];
}

function cloth(hood: PaintMesh): void {
  const N = 16;
  const rows: Vec3[][] = [];
  const tones: Rgb[][] = [];
  for (let k = 0; k < BOWS.length; k++) for (const t of k + 1 < BOWS.length ? [0, 0.3, 0.7] : [0]) {
    const [[la, ra], [lb, rb]] = [BOWS[k]!, BOWS[Math.min(k + 1, BOWS.length - 1)]!];
    const line = Array.from({ length: N + 1 }, (_, i): { p: Vec3; c: Rgb } => {
      const u = i / N;
      const flat = mix(bow(u, la, ra), bow(u, lb, rb), t);
      // Between two bows it sags, and is drawn into folds that run from one to the other.
      const fold = t ? Math.sin(Math.PI * u) ** 0.5 * (0.035 + 0.02 * k * 0.5 + (i % 2 ? 0.022 : -0.012) * (t < 0.5 ? 1 : 0.7) * (0.6 + 0.8 * odd(i, k))) : 0;
      const p: Vec3 = [flat[0] * (1 - fold * 0.5), lerp(flat[1], HINGE[1], fold), lerp(flat[2], HINGE[2], fold)];
      const crest = t ? (i % 2 ? 0 : 1) : 0.35;
      const top = Math.sin(Math.PI * u) ** 2;
      const c = mix(mix(BLACK, CLOTH, 0.25 + 0.6 * crest * (0.7 + 0.5 * odd(i, k + 7))), WORN, 0.55 * top * crest * (1 - 0.22 * k) + (odd(i * 3, k) > 0.8 ? 0.25 : 0));
      return { p, c: t ? c : mix(c, BLACK, 0.45) };
    });
    rows.push(line.map(({ p }) => p));
    tones.push(line.map(({ c }) => c));
  }
  net(hood, rows, (r, i) => tones[r]![i]!);
  // Its inside: black above, and far down a brown breath of what glows there.
  const inner = [0, 1, 2, 3].map((k) => Array.from({ length: 11 }, (_, i) => { const p = bow(i / 10, BOWS[k]![0], BOWS[k]![1] * (k ? 0.9 : 0.955), k ? 0.92 : 0.97); return [p[0], p[1], p[2] + (k ? 0 : 0.004)] as Vec3; }));
  net(hood, inner, (k, i) => mix(hex("#17151b"), hex("#3a2a24"), (k / 3) ** 1.5 * Math.sin((Math.PI * i) / 10) * (0.5 + 0.5 * odd(i, k))), true);
}

function bows(hood: PaintMesh): void {
  const N = 14;
  BOWS.forEach(([lean, r], k) => {
    const along: Vec3 = [0, Math.cos(lean), Math.sin(lean)];
    const strip = (out: number, off: number): Vec3[] => Array.from({ length: N + 1 }, (_, i): Vec3 => {
      const p = bow(i / N, lean, r, 1.005);
      const way = norm([p[0], p[1] - HINGE[1], p[2] - HINGE[2]]);
      return [p[0] + way[0] * out + along[0] * off, p[1] + way[1] * out + along[1] * off, p[2] + way[2] * out + along[2] * off];
    });
    const list = k ? [strip(-0.014, 0.015), strip(0.011, 0.001), strip(-0.014, -0.015)] : [strip(-0.026, 0.016), strip(0.004, 0.022), strip(0.013, 0.002), strip(-0.014, -0.019)];
    net(hood, list, (row, i) => mix(k ? [INK, WORN, BLACK][row]! : [WORN, HEM, WORN, BLACK][row]!, INK, 0.5 * odd(i, k)));
  });
}

/** How far a point of the mouth hangs in from its arch, 0 to 1. */
const hangs = ([x, y]: Vec3): number => {
  const h = Math.max(0, y - HINGE[1]);
  return smooth(0.93, 0.55, (Math.abs(x) / 0.34) ** 2.4 + (h / 0.528) ** 2.4) * smooth(0, 0.12, h);
};
function mouth(list: Part[], hood: PaintMesh): void {
  // Lace about its mouth: it stands forward and hangs in.
  lace(hood, (u, deep) => {
    const p = bow(u, Math.PI / 2, 0.51, 0.965);
    const way = norm([p[0], (p[1] - HINGE[1]) * 0.8, 0]);
    return [p[0] - way[0] * deep * 0.74, p[1] - way[1] * deep * 0.74, p[2] + 0.018 + deep * 0.62];
  }, { count: 11, deep: 0.088, holes: 5, light: LACE, dark: THREAD, from: 0.015, to: 0.985 });
  // Two curtains drawn aside, with a hem of lace.
  const curtain = piece(list, "hood", "plain", (p) => ({ bone: "drape", share: hangs(p) }));
  for (const s of SIDES) {
    const at = (t: number, k: number): Vec3 => {
      const u = 0.5 - s * lerp(0.1, 0.475, t);
      const p = bow(u, Math.PI / 2, 0.5, 0.95);
      const wide = lerp(0.075, 0.13, smooth(0, 0.45, t)) * lerp(1, 0.55, smooth(0.6, 1, t));
      return [p[0] - s * wide * k, p[1] - wide * k * 0.35 * (1 - t), p[2] - 0.012 + 0.01 * Math.sin(k * 9.5 + 0.4) - 0.02 * k];
    };
    const rows = Array.from({ length: 7 }, (_, r) => Array.from({ length: 5 }, (__, c) => at(r / 6, c / 4)));
    net(curtain, rows, (r, c) => mix(INK, WORN, (c % 2 ? 0.75 : 0.05) * (0.7 + 0.4 * odd(r, c))), s > 0);
    lace(curtain, (u, deep) => { const t = s > 0 ? 1 - u : u; const p = at(t, 1); return [p[0] - s * deep, p[1] - deep * 0.25, p[2] + 0.006]; }, { count: 5, deep: 0.05, holes: 3, light: LACE, dark: THREAD });
  }
}

function skirt(list: Part[]): void {
  const fall = piece(list, "hood", "plain", ([, y]) => ({ bone: "skirt", share: smooth(0.97, 0.74, y) }));
  const N = 20;
  const at = (i: number, y: number, more = 0): Vec3 => {
    const a = Math.PI / 2 + (i / N) * Math.PI;
    const low = smooth(0.96, 0.78, y);
    const out = 0.004 + low * (Math.cos(i * Math.PI) * 0.016 + 0.02) + more;
    return [Math.sin(a) * (0.338 + out), y, HINGE[2] + 0.004 + Math.cos(a) * (0.366 + out)];
  };
  // Longest at its two front corners, where it is torn.
  const hem = (i: number): number => 0.765 - 0.03 * Math.abs(i / (N / 2) - 1) ** 4 + 0.008 * Math.sin(i * 1.7);
  const rows = [0, 0.45, 1].map((t) => Array.from({ length: N + 1 }, (_, i) => at(i, lerp(0.972, hem(i), t))));
  net(fall, rows, (r, i) => mix(BLACK, WORN, (i % 2 ? 0.12 : 0.62) * [0.45, 1, 0.8][r]! * (0.75 + 0.4 * odd(i, r))));
  const back = [0, 1].map((t) => Array.from({ length: N + 1 }, (_, i) => at(i, lerp(1, hem(i), t), t ? -0.005 : -0.03)));
  net(fall, back, () => BLACK, true);
  // `lace` is seen from where it runs to the left, and this one runs to the right as it goes round behind.
  lace(fall, (u, deep) => { const i = (1 - u) * N; const n = Math.floor(Math.min(N - 1, i)); const p = mix(at(n, hem(n)), at(n + 1, hem(n + 1)), i - n); return [p[0] * (1 + deep * 0.12), p[1] + 0.012 - deep, p[2]]; }, { count: 10, deep: 0.062, holes: 4, light: LACE, dark: THREAD, from: 0.03, to: 0.97 });
  for (const [i, long] of [[0, 0.09], [1, 0.05], [N - 1, 0.055], [N, 0.085]] as const) {
    const [a, b] = [at(Math.max(0, i - 0.5), hem(i) + 0.02), at(Math.min(N, i + 0.6), hem(i) + 0.02)];
    const tip: Vec3 = [mix(a, b, 0.6)[0] * 1.04, a[1] - long, mix(a, b, 0.3)[2]];
    dab(fall, [a, tip, b], [INK, CLOTH, INK]);
    dab(fall, [a, b, tip], [INK, INK, CLOTH]);
  }
}

/** The veil: black net from the hood's left edge over the rim, with a few flowers in it. Only threads, so that what lies behind shows through. */
function veil(list: Part[]): void {
  const threads = piece(list, "veil", "plain", ([, y]) => ({ bone: "hood", share: smooth(1.0, 1.24, y) }));
  const [R, C] = [10, 9];
  const at = (r: number, c: number): Vec3 => {
    const k = c / C;
    const top = bow(lerp(0.2, 0.01, k), Math.PI / 2, 0.52, 0.99);
    const a = lerp(0.42, 1.72, k);
    const rim = (out: number, y: number): Vec3 => [Math.sin(a) * (0.302 + out), y, Math.cos(a) * (0.362 + out)];
    const t = Math.min(1, r / 6);
    const sag = Math.sin(Math.PI * t) * (0.055 + 0.03 * (1 - k));
    const p = mix(top, rim(0.02, 0.966), t);
    if (r <= 6) return [p[0] + sag * 0.35, p[1] - sag, p[2] + sag * 0.3 + 0.012 * Math.sin(c * 2.1) * t];
    return rim(0.052 + 0.006 * Math.sin(c * 2.6 + r), 0.966 - (r - 6) * 0.042 - 0.02 * Math.sin(k * 9));
  };
  const thread = (a: Vec3, b: Vec3, wide: number): void => {
    const m = mix(a, b, 0.5);
    const out = norm([m[0], 0.35, m[2] + 0.12]);
    const w = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], out));
    const side = (p: Vec3, k: number): Vec3 => [p[0] + w[0] * wide * k, p[1] + w[1] * wide * k, p[2] + w[2] * wide * k];
    net(threads, [[side(a, 1), side(a, -1)], [side(b, 1), side(b, -1)]], () => LACE);
  };
  for (let r = 0; r < R; r++) for (let c = 0; c <= C; c++) {
    if ((r + c) % 2) continue;
    // Torn in places.
    for (const d of [-1, 1]) if (c + d >= 0 && c + d <= C && odd(r * 5 + d, c) > 0.07) thread(at(r, c), at(r + 1, c + d), 0.0024);
  }
  // Its free edge has lace of its own.
  lace(threads, (u, deep) => { const r = Math.min(R - 0.001, (1 - u) * R); const n = Math.floor(r); const p = mix(at(n, 0), at(n + 1, 0), r - n); return [p[0] - deep, p[1] - deep * 0.15, p[2] + deep * 0.2]; }, { count: 7, deep: 0.03, holes: 2, light: LACE, dark: THREAD });
  for (const [r, c] of [[2, 2], [4, 6], [8, 2], [8, 6], [5, 3]] as const) {
    const p = at(r, c);
    const out = norm([p[0], 0.35, p[2] + 0.12]);
    const u = norm(cross([0, 1, 0], out));
    const v = cross(out, u);
    const petal = (i: number): Vec3 => { const [a, far] = [(i / 10) * TURN, i % 2 ? 0.012 : 0.027]; return [0, 1, 2].map((k) => p[k]! + out[k]! * 0.004 + (u[k]! * Math.cos(a) + v[k]! * Math.sin(a)) * far) as unknown as Vec3; };
    for (let i = 0; i < 10; i++) dab(threads, [p, petal(i), petal(i + 1)], [LACE, THREAD, THREAD]);
  }
  lace(threads, (u, deep) => { const c = (1 - u) * C; const n = Math.min(C - 1, Math.floor(c)); const p = mix(at(R, n), at(R, n + 1), c - n); return [p[0] * (1 + deep * 0.1), p[1] + 0.006 - deep, p[2] * (1 + deep * 0.1)]; }, { count: 5, deep: 0.06, holes: 4, light: LACE, dark: THREAD });
}

export function hoodParts(list: Part[]): void {
  const hood = piece(list, "hood");
  cloth(hood);
  bows(hood);
  mouth(list, hood);
  skirt(list);
  veil(list);
  // The hinges: a mourning brooch on each, with the head of somebody in it.
  const [jet, silver, bone] = [hex("#3b3a44"), hex("#7b7985"), hex("#b9afa6")];
  for (const s of SIDES) {
    const at: Vec3 = [s * 0.352, 0.968, HINGE[2]];
    ball(hood, at, [0.024, 0.044, 0.04], (_, n) => mix(jet, silver, Math.max(0, n[1] * 0.7 + 0.1) + (Math.abs(n[0]) < 0.75 ? 0.25 : 0)), 8);
    const oval = (i: number): Vec3 => { const a = (i / 8) * TURN * s; return [at[0] + s * 0.0225, at[1] + Math.cos(a) * 0.025, at[2] + Math.sin(a) * 0.019]; };
    for (let i = 0; i < 8; i++) dab(hood, [[at[0] + s * 0.029, at[1] + 0.004, at[2] + 0.003], oval(i), oval(i + 1)], [bone, darker(jet, 0.8), darker(jet, 0.8)]);
  }
}
