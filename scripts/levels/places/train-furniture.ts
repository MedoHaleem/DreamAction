import { FINE_STROKES, type Look, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, curl, deco, type Flat, INK, look, shine } from "./train-brush";

/** What stands and hangs in the train: each piece around its own middle, on the floor of its frame. */

const TRUNKS = [["#7c3f3a", "#5a2c30"], ["#3f5a6e", "#2d4257"], ["#8a6238", "#66472e"], ["#5d4478", "#443159"], ["#6d7048", "#4e5138"]] as const;
/** A steamer trunk: straps, corners, a lock, two handles. */
export function trunk(b: Brush, w: number, h: number, d: number, kind = 0): void {
  const [light, dark] = TRUNKS[kind % TRUNKS.length]!.map((color) => look(color));
  b.slab(0, 0.03, 0, w, h * 0.66, d, 0.025, light!, INK.leatherLight);
  b.slab(0, 0.03 + h * 0.68, 0, w, h * 0.32 - 0.03, d, 0.05, light!, INK.leatherLight);
  b.box(0, 0.03 + h * 0.64, 0, w + 0.015, 0.05, d + 0.015, INK.brass);
  for (const x of [-0.3, 0.3]) {
    b.box(x * w, 0.02, 0, 0.075, h, d + 0.035, dark!);
    b.box(x * w, h * 0.55, d / 2 + 0.012, 0.1, 0.09, 0.03, INK.brass);
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, h - 0.09]) b.slab(x * (w / 2 - 0.045), y, z * (d / 2 - 0.045), 0.12, 0.12, 0.12, 0.02, INK.brass);
  b.slab(0, h * 0.56, d / 2 + 0.015, 0.15, 0.17, 0.045, 0.01, INK.brass);
  b.box(0, h * 0.6, d / 2 + 0.03, 0.04, 0.07, 0.02, INK.ironDeep);
  for (const x of [-1, 1]) b.wire([[x * (w / 2 + 0.01), h * 0.5, -0.1], [x * (w / 2 + 0.06), h * 0.45, -0.07], [x * (w / 2 + 0.06), h * 0.45, 0.07], [x * (w / 2 + 0.01), h * 0.5, 0.1]], 0.016, INK.leather);
}
export function suitcase(b: Brush, w: number, h: number, d: number, kind = 0): void {
  const [light, dark] = TRUNKS[kind % TRUNKS.length]!.map((color) => look(color));
  b.slab(0, 0, 0, w, h, d, 0.03, light!, INK.leatherLight);
  for (const x of [-0.32, 0.32]) b.box(x * w, 0, 0, 0.05, h + 0.01, d + 0.015, dark!);
  b.wire([[-0.09, h, 0], [-0.07, h + 0.05, 0], [0.07, h + 0.05, 0], [0.09, h, 0]], 0.014, INK.leather);
}
export function hatbox(b: Brush, r: number, h: number, kind = 0): void {
  const [light, dark] = TRUNKS[kind % TRUNKS.length]!.map((color) => look(color));
  b.lathe(0, 0, 0, [[0, 0], [r, 0], [r, h * 0.72]], light!, 12);
  b.lathe(0, h * 0.72, 0, [[r + 0.015, 0], [r + 0.015, h * 0.28], [0, h * 0.3]], dark!, 12);
  b.box(0, h * 0.3, 0, 0.05, h * 0.74, r * 2 + 0.04, INK.linen);
}
export function crate(b: Brush, w: number, h: number, d: number): void {
  b.box(0, 0.02, 0, w - 0.08, h - 0.04, d - 0.08, INK.planksDeep);
  for (const [turn, wide, deep] of [[0, w, d], [Math.PI / 2, d, w], [Math.PI, w, d], [-Math.PI / 2, d, w]] as const) {
    const f = b.in({ turn, z: 0 }).in({ z: deep / 2 - 0.045 });
    for (const x of [-1, 1]) f.box(x * (wide / 2 - 0.06), 0, 0, 0.12, h, 0.05, INK.woodLight);
    for (const y of [0, h - 0.13]) f.box(0, y, 0.004, wide, 0.13, 0.05, INK.wood);
    const long = Math.hypot(wide - 0.2, h - 0.24);
    f.in({ y: h / 2, roll: Math.atan2(h - 0.24, wide - 0.2) }).box(0, -0.055, 0, long, 0.11, 0.045, INK.wood);
    for (const y of [0.25, 0.5, 0.75]) f.box(0, h * y, -0.012, wide - 0.2, 0.02, 0.025, INK.ironDeep);
  }
  // On two sides a paper label with a red stamp, and stencilled arrows that say which way is up.
  for (const [turn, wide, deep] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]] as const) {
    const f = b.in({ turn }).in({ z: deep / 2 - 0.03 });
    f.in({ x: wide * 0.2, y: h * 0.36, roll: 0.07 }).box(0, 0, 0, 0.26, 0.18, 0.012, INK.linen, "n");
    f.in({ x: wide * 0.2 + 0.05, y: h * 0.36 + 0.05, roll: 0.2 }).box(0, 0, 0.006, 0.1, 0.08, 0.012, look("#9a3a48"), "n");
    for (const u of [0, 0.15]) {
      f.box(-wide * 0.3 + u, h * 0.56, 0, 0.03, h * 0.18, 0.012, INK.linenShade, "n");
      f.tri([-wide * 0.3 + u - 0.055, h * 0.74, 0.01], [-wide * 0.3 + u + 0.055, h * 0.74, 0.01], [-wide * 0.3 + u, h * 0.74 + 0.1, 0.01], INK.linenShade);
    }
  }
  for (const x of [-0.3, 0, 0.3]) b.box(x * w, h - 0.03, 0, w * 0.28, 0.03, d - 0.02, INK.woodLight);
}

/** Two seats back to back, 2.5 m wide: the backs lie across the way. Rules: seats 0.6 deep to each side and 0.48 high, back 0.2 thick and 1.3 high. */
export function bench(b: Brush, half: number, seatDeep: number, seatHigh: number, backHigh: number): void {
  const w = half * 2;
  b.slab(0, 0.09, 0, w - 0.1, seatHigh - 0.24, seatDeep * 2 - 0.1, 0.02, INK.woodDeep, INK.wood);
  for (const z of [-1, 1]) {
    // Three cushions to a seat, tufted backs above them.
    for (const x of [-1, 0, 1]) {
      b.slab(x * (w - 0.16) / 3, seatHigh - 0.15, z * (seatDeep / 2 + 0.04), (w - 0.16) / 3 - 0.02, 0.15, seatDeep - 0.1, 0.045, INK.velvet, INK.velvetLight);
      const back = b.in({ x: (x * (w - 0.16)) / 3, y: seatHigh, z: z * 0.055, turn: z > 0 ? 0 : Math.PI, nod: -0.03 });
      for (const y of [0, 1]) for (const u of [-1, 1]) back.slab(u * (w - 0.18) / 12, 0.01 + y * 0.35, 0, (w - 0.2) / 6 - 0.012, 0.34, 0.07, 0.03, INK.velvet, INK.velvetLight);
      // A cloth where heads lean.
      back.box(0, 0.5, 0.036, 0.44, 0.27, 0.012, INK.linen);
      back.box(0, 0.5, 0.043, 0.44, 0.035, 0.004, INK.linenShade);
    }
    b.box(0, 0.02, z * (seatDeep - 0.07), w - 0.06, 0.08, 0.05, INK.brass);
  }
  b.slab(0, 0.09, 0, w - 0.04, backHigh - 0.17, 0.1, 0.015, INK.wood);
  b.slab(0, backHigh - 0.1, 0, w + 0.02, 0.1, 0.2, 0.03, INK.woodLight, INK.woodLight);
  for (const x of [-1, 1]) {
    // Ends of carved wood, with an arm that rolls up.
    const end = b.in({ x: x * (half - 0.03), turn: Math.PI / 2 });
    end.box(0, 0, 0, 0.18, backHigh, 0.07, INK.wood);
    end.lathe(0, backHigh, 0, [[0.045, 0], [0.075, 0.05], [0.05, 0.1], [0, 0.13]], INK.brass, 8);
    for (const z of [-1, 1]) {
      end.box(z * 0.33, 0, 0, 0.5, seatHigh - 0.05, 0.06, INK.wood);
      end.box(z * (seatDeep - 0.05), 0, 0, 0.09, seatHigh + 0.2, 0.08, INK.woodLight);
      end.box(z * 0.34, seatHigh + 0.17, 0, 0.52, 0.06, 0.1, INK.woodLight);
      end.in({ z: x * 0.045, turn: x > 0 ? 0 : Math.PI }).band(curl(-z * x * -0.33 * 1, 0.24, 0.15, 1.3, 0, z > 0 ? 1 : -1, 12), 0.022, INK.gilt, 0.004);
    }
  }
}

/** Two brackets, a rail and a net above the windows, with luggage on it. */
export function rack(b: Brush, long: number, load: readonly number[]): void {
  for (const x of [-long / 2 + 0.1, 0, long / 2 - 0.1]) b.wire([[x, -0.3, 0], [x, -0.05, 0.42], [x, 0.1, 0.5]], 0.018, INK.brass);
  for (const z of [0.1, 0.23, 0.36]) b.bar([-long / 2, 0, z], [long / 2, 0, z], 0.012, INK.brass, 4);
  b.bar([-long / 2, 0.1, 0.5], [long / 2, 0.1, 0.5], 0.022, INK.brass);
  load.forEach((kind, i) => {
    const x = -long / 2 + ((i + 0.5) * long) / load.length;
    if (kind < 0) return;
    const at = b.in({ x, y: 0.015, z: 0.25, turn: (kind % 3) * 0.08 - 0.08 });
    if (kind % 4 === 3) hatbox(at, 0.19, 0.27, kind);
    else suitcase(at, 0.62 - (kind % 3) * 0.08, 0.24 + (kind % 2) * 0.06, 0.4, kind);
  });
}

export const FLAMES = { lamp: INK.lamp, out: look("#8b7f86") } as const;
/** A tulip of glass on a brass arm, out of the wall. */
export function sconce(b: Brush, glass = true): void {
  b.slab(0, -0.17, 0.02, 0.13, 0.34, 0.04, 0.015, INK.brass);
  b.wire([[0, -0.08, 0.03], [0, -0.13, 0.08], [0, -0.05, 0.12]], 0.016, INK.brass);
  b.lathe(0, -0.06, 0.12, [[0.02, 0], [0.055, 0.02], [0.03, 0.05]], INK.brass, 8);
  if (glass) sconceGlass(b, FLAMES.lamp);
}
export const sconceGlass = (b: Brush, light = FLAMES.lamp): void => b.lathe(0, -0.02, 0.12, [[0.03, 0], [0.085, 0.06], [0.09, 0.13], [0.06, 0.2], [0.075, 0.225], [0, 0.2]], light, 8);
/** A globe that hangs from the ceiling, from its hook down. */
export function pendant(b: Brush, drop: number, light: typeof INK.lamp | null = INK.lamp): void {
  b.lathe(0, -0.03, 0, [[0.13, 0.03], [0.1, 0], [0, -0.01]], INK.brass, 10);
  b.bar([0, 0, 0], [0, -drop, 0], 0.014, INK.brass, 5);
  b.lathe(0, -drop, 0, [[0, 0.09], [0.07, 0.06], [0.13, 0], [0.12, -0.03]], INK.brass, 10);
  b.lathe(0, -drop - 0.24, 0, [[0.125, 0], [0.145, 0.015], [0.125, 0.03]], INK.brass, 10);
  if (light) globe(b.in({ y: -drop }), light);
}
export const globe = (b: Brush, light: typeof INK.lamp = INK.lamp): void => b.lathe(0, -0.34, 0, [[0, 0], [0.09, 0.03], [0.15, 0.1], [0.165, 0.18], [0.14, 0.27], [0.1, 0.32]], light, 10);
/** Four arms with small shades around a stem: for the dining carriage. It hangs from its frame's origin. */
export function chandelier(b: Brush): void {
  b.lathe(0, -0.04, 0, [[0.16, 0.04], [0.12, 0], [0, -0.01]], INK.brass, 10);
  b.bar([0, 0, 0], [0, -0.42, 0], 0.018, INK.brass);
  b.lathe(0, -0.6, 0, [[0, 0], [0.05, 0.03], [0.09, 0.09], [0.04, 0.17], [0.03, 0.2]], INK.brass, 8);
  for (let i = 0; i < 5; i++) {
    const arm = b.in({ y: -0.5, turn: (i / 5) * Math.PI * 2 });
    arm.wire([[0, 0, 0.05], [0, -0.09, 0.18], [0, -0.05, 0.33], [0, 0.03, 0.36]], 0.014, INK.brass);
    arm.lathe(0, 0.02, 0.36, [[0.03, 0], [0.05, 0.02], [0.02, 0.03]], INK.brass, 6);
    arm.lathe(0, 0.05, 0.36, [[0.1, 0], [0.055, 0.15], [0.05, 0.15]], INK.lamp, 8);
    arm.lathe(0, 0.05, 0.36, [[0.1, 0], [0, 0.004]], INK.lamp, 8);
  }
}

/** A curtain drawn to one side of a window, held by a band; `side` is where it hangs. */
export function curtain(b: Brush, side: 1 | -1, wide: number, high: number): void {
  const folds = 5;
  const at = (i: number, k: number): Vec3 => {
    // Wide at the rail, gathered at the band, a little wider at its hem.
    const [top, waist, hem] = [wide, wide * 0.42, wide * 0.56];
    const w = k < 0.62 ? top + (waist - top) * (k / 0.62) ** 1.6 : waist + (hem - waist) * ((k - 0.62) / 0.38);
    return [side * (wide - (i / folds) * w) - side * 0, high * (1 - k), 0.035 + (i % 2 ? 0.05 : 0)];
  };
  for (let i = 0; i < folds; i++) {
    for (const [k0, k1] of [[0, 0.25], [0.25, 0.45], [0.45, 0.62], [0.62, 1]] as const) {
      const [p, q, r, s] = [at(i, k1), at(i + 1, k1), at(i + 1, k0), at(i, k0)];
      const one = i % 2 ? INK.curtain : INK.curtainLight;
      if (side < 0) b.quad(p, q, r, s, one);
      else b.quad(q, p, s, r, one);
    }
  }
  b.box(side * wide * 0.79, high * 0.36, 0.07, wide * 0.46, 0.05, 0.08, INK.gilt);
}

/** A short curtain on a brass rail across the lower half of a window, and a scalloped one along its top. */
export function halfCurtain(b: Brush, w: number, h: number): void {
  const [rail, n] = [h * 0.52, 12];
  b.bar([-w / 2, rail + 0.02, 0.05], [w / 2, rail + 0.02, 0.05], 0.014, INK.brass);
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n];
    const [z0, z1] = i % 2 ? [0.07, 0.02] : [0.02, 0.07];
    b.quad([x0, 0.02, z0], [x1, 0.02, z1], [x1, rail, z1 * 0.6 + 0.01], [x0, rail, z0 * 0.6 + 0.01], i % 2 ? INK.green : INK.greenLight);
    b.quad([x0, 0.02, z0 + 0.003], [x1, 0.02, z1 + 0.003], [x1, 0.09, z1 + 0.003], [x0, 0.09, z0 + 0.003], INK.gilt);
  }
  for (let i = 0; i < 6; i++) {
    const [x0, x1] = [-w / 2 + (i * w) / 6, -w / 2 + ((i + 1) * w) / 6];
    const m = (x0 + x1) / 2;
    const one = i % 2 ? INK.green : INK.greenLight;
    b.quad([x0, h - 0.13, 0.05], [x1, h - 0.13, 0.05], [x1, h + 0.05, 0.05], [x0, h + 0.05, 0.05], one);
    b.tri([x0, h - 0.13, 0.05], [m, h - 0.25, 0.05], [x1, h - 0.13, 0.05], one);
  }
  b.box(0, h + 0.03, 0.05, w + 0.1, 0.05, 0.06, INK.gilt, "n");
}
export function plate(b: Brush, r: number): void {
  b.lathe(0, 0, 0, [[r, 0.022], [r * 0.66, 0.006], [0, 0.004]], INK.linen, 12);
  b.lathe(0, 0.002, 0, [[r * 0.98, 0.022], [r * 0.84, 0.014]], INK.green, 12);
}
const BOTTLES = ["#3f6a5e", "#7a3a52", "#4b5a8c", "#8a6238"].map((color) => look(color));
export function bottle(b: Brush, kind: number, size = 1): void {
  const g = b.in({ scale: size });
  const tall = 0.24 + (kind % 3) * 0.05;
  g.lathe(0, 0, 0, [[0.05, 0], [0.054, tall * 0.8], [0.02, tall + 0.03], [0.02, tall + 0.11], [0, tall + 0.12]], BOTTLES[kind % 4]!, 8);
  g.lathe(0, tall * 0.25, 0, [[0.056, 0], [0.057, tall * 0.36]], INK.linenShade, 8);
}
/** A table for two that is screwed to the wall under a window: `FIXED` says how large it is, chairs and all. The wall lies at -x of the frame. */
export function windowTable(b: Brush, hw: number, hd: number, kind: number): void {
  const [w, d, h] = [hw * 2, 0.78, 0.74];
  b.slab(0, h - 0.04, 0, w, 0.04, d, 0.012, INK.linen, INK.linen);
  for (const [turn, wide, deep] of [[0, w, d], [Math.PI / 2, d, w], [Math.PI, w, d]] as const) {
    const f = b.in({ turn }).in({ z: deep / 2 });
    const n = 6;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-wide / 2 + (i * wide) / n, -wide / 2 + ((i + 1) * wide) / n];
      const [z0, z1] = i % 2 ? [0.035, 0.005] : [0.005, 0.035];
      const drop = 0.27 + 0.05 * Math.sin((i / (n - 1)) * Math.PI);
      f.quad([x0, h - drop, z0], [x1, h - drop, z1], [x1, h - 0.012, 0], [x0, h - 0.012, 0], i % 2 ? INK.linen : INK.linenShade);
    }
  }
  b.lathe(0.02, 0, 0, [[0.17, 0], [0.15, 0.04], [0.05, 0.09], [0.05, 0.5], [0.1, 0.68]], INK.iron, 8);
  for (const z of [-1, 1]) {
    plate(b.in({ x: 0.03, y: h, z: z * 0.24 }), 0.12);
    for (const x of [-0.12, 0.17]) b.box(x, h, z * 0.24, 0.018, 0.007, 0.17, INK.steel);
    b.lathe(-0.16, h, z * 0.17, [[0.036, 0], [0.007, 0.01], [0.007, 0.07], [0.038, 0.11], [0.034, 0.16]], shine("#8a4a6a", 0.35), 7);
    // A folded napkin, and for some a loaf or a pear.
    if ((kind + z) % 3) b.tri([0.0, h + 0.012, z * 0.24 - 0.05], [0.0, h + 0.012, z * 0.24 + 0.05], [0.02, h + 0.14, z * 0.24], INK.linen);
    else b.lathe(0.03, h + 0.012, z * 0.24, [[0.03, 0], [0.05, 0.03], [0.025, 0.08], [0, 0.1]], look("#a3834e"), 7);
    const chair = b.in({ x: 0.02, z: z * (hd - 0.31), turn: z > 0 ? 0 : Math.PI });
    chair.slab(0, 0.4, 0, 0.5, 0.08, 0.42, 0.025, INK.green, INK.greenLight);
    for (const x of [-0.21, 0.21]) for (const zz of [-0.17, 0.2]) chair.box(x, 0, zz, 0.045, 0.41, 0.045, INK.wood);
    chair.wire([[-0.23, 0.44, 0.22], [-0.24, 0.92, 0.27], [-0.13, 1.06, 0.28], [0.13, 1.06, 0.28], [0.24, 0.92, 0.27], [0.23, 0.44, 0.22]], 0.026, INK.woodLight, 5);
    chair.in({ y: 0.56, z: 0.245, nod: -0.09 }).slab(0, 0, 0, 0.38, 0.4, 0.05, 0.02, INK.green, INK.greenLight);
  }
  const at = b.in({ x: -0.17, y: h });
  at.lathe(0, 0, 0, [[0.055, 0], [0.018, 0.025], [0.014, 0.15]], INK.brass, 8);
  at.lathe(0, 0.15, 0, [[0.1, 0], [0.045, 0.12], [0, 0.12]], INK.lamp, 8);
}

/** A laid table with two chairs pushed under it: 1.6 by 1.3 m and 0.85 m high, chairs and all. */
export function table(b: Brush, kind = 0): void {
  // The cloth falls in folds to all sides.
  const [w, d, h] = [1.5, 1.2, 0.8];
  b.box(0, h - 0.02, 0, w, 0.03, d, INK.linen);
  for (const [turn, wide, deep] of [[0, w, d], [Math.PI / 2, d, w], [Math.PI, w, d], [-Math.PI / 2, d, w]] as const) {
    const f = b.in({ turn }).in({ z: deep / 2 });
    const n = 8;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-wide / 2 + (i * wide) / n, -wide / 2 + ((i + 1) * wide) / n];
      const [z0, z1] = i % 2 ? [0.05, 0.005] : [0.005, 0.05];
      const drop = 0.4 + 0.07 * Math.sin((i / (n - 1)) * Math.PI);
      f.quad([x0, h - drop, z0], [x1, h - drop, z1], [x1, h, 0], [x0, h, 0], i % 2 ? INK.linen : INK.linenShade);
    }
  }
  b.lathe(0, 0, 0, [[0.34, 0], [0.32, 0.05], [0.09, 0.1], [0.07, 0.4], [0.12, 0.6]], INK.woodDeep, 8);
  // On castors, which is why it goes wherever the train leans.
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.lathe(x * 0.26, 0, z * 0.26, [[0.03, 0], [0.045, 0.03], [0.02, 0.07]], INK.brass, 6);
  for (const z of [-1, 1]) {
    b.lathe(0, h + 0.012, z * 0.36, [[0.15, 0.022], [0.1, 0.006], [0, 0.004]], INK.linenShade, 12);
    b.lathe(0, h + 0.016, z * 0.36, [[0.1, 0.004], [0, 0.005]], INK.linen, 10);
    for (const x of [-0.22, 0.22]) b.box(x, h + 0.012, z * 0.36, 0.022, 0.008, 0.2, INK.steel);
    b.lathe(0.33, h + 0.01, z * 0.2, [[0.045, 0], [0.008, 0.012], [0.008, 0.08], [0.045, 0.12], [0.04, 0.18]], shine("#8a4a6a", 0.35), 7);
    // A chair with a round back, pushed half under the cloth.
    const chair = b.in({ x: z * 0.06, z: z * 0.33, turn: z > 0 ? 0 : Math.PI });
    chair.slab(0, 0.42, 0.06, 0.44, 0.07, 0.42, 0.02, INK.green, INK.greenLight);
    for (const x of [-0.19, 0.19]) for (const zz of [-0.12, 0.27]) chair.box(x, 0, zz, 0.04, 0.42, 0.04, INK.wood);
    chair.wire([[-0.2, 0.42, 0.27], [-0.21, 0.7, 0.29], [-0.12, 0.84, 0.3], [0.12, 0.84, 0.3], [0.21, 0.7, 0.29], [0.2, 0.42, 0.27]], 0.022, INK.woodLight);
    for (const x of [-0.08, 0, 0.08]) chair.box(x, 0.46, 0.285, 0.03, 0.36, 0.02, INK.wood);
  }
  if (kind % 2 === 0) {
    b.lathe(-0.45, h + 0.01, 0, [[0.07, 0], [0.02, 0.03], [0.016, 0.17]], INK.brass, 8);
    b.lathe(-0.45, h + 0.17, 0, [[0.12, 0], [0.055, 0.14], [0, 0.14]], INK.lamp, 8);
  } else {
    b.lathe(-0.45, h + 0.01, 0, [[0, 0], [0.055, 0.01], [0.06, 0.09], [0.028, 0.16], [0.045, 0.2]], look("#4f78a0"), 8);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      b.bar([-0.45, h + 0.19, 0], [-0.45 + Math.cos(a) * 0.1, h + 0.34 + (i % 2) * 0.05, Math.sin(a) * 0.1], 0.008, look("#3f6a4e"), 3);
      b.lathe(-0.45 + Math.cos(a) * 0.1, h + 0.33 + (i % 2) * 0.05, Math.sin(a) * 0.1, [[0, 0], [0.035, 0.02], [0.025, 0.05], [0, 0.055]], look(i % 2 ? "#c25b77" : "#d9a3b4"), 6);
    }
  }
}
/** A brass cart heaped with luggage: 1.4 by 0.9 m and 1.1 m high. */
export function cart(b: Brush, w = 1.36, d = 0.86, kind = 0): void {
  b.slab(0, 0.16, 0, w, 0.07, d, 0.02, INK.planks, INK.brass);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) b.in({ x: x * (w / 2 - 0.12), y: 0.08, z: z * (d / 2 - 0.06), nod: Math.PI / 2 }).lathe(0, -0.025, 0, [[0, 0], [0.08, 0], [0.08, 0.05], [0, 0.05]], INK.iron, 10);
    b.wire([[x * (w / 2 - 0.02), 0.2, -d / 2 + 0.03], [x * (w / 2 - 0.02), 0.95, -d / 2 + 0.03], [x * (w / 2 - 0.02), 1.06, 0], [x * (w / 2 - 0.02), 0.95, d / 2 - 0.03], [x * (w / 2 - 0.02), 0.2, d / 2 - 0.03]], 0.024, INK.brass);
  }
  trunk(b.in({ x: -0.12, y: 0.23 }), w * 0.68, 0.42, d * 0.8, kind);
  suitcase(b.in({ x: 0.08, y: 0.67, turn: 0.12 }), 0.76, 0.2, 0.5, kind + 1);
  suitcase(b.in({ x: w * 0.36, y: 0.23, turn: Math.PI / 2 }), d * 0.72, 0.5, 0.18, kind + 2);
  hatbox(b.in({ x: -0.16, y: 0.88 }), 0.17, 0.2, kind + 3);
}

/** A broken lump of coal: an uneven ring of six or seven sides between two offset points, not a planed cube. */
function coalLump(b: Brush, s: number, tone: Look, k: number): void {
  const shade = b.own(tone);
  const sides = 5 + (k % 3);
  const ring: Vec3[] = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2 + (k % 7) * 0.09;
    const rr = s * (0.56 + 0.42 * (((k * 5 + i * 3) % 11) / 10));
    return [Math.cos(a) * rr, s * 0.11 * Math.sin(i * 2.3 + k), Math.sin(a) * rr * (0.7 + 0.18 * ((i + k) % 3))];
  });
  const top: Vec3 = [s * 0.18 * Math.sin(k * 1.7), s * (0.46 + 0.16 * ((k % 4) / 3)), s * 0.14 * Math.cos(k * 2.1)];
  const bottom: Vec3 = [-s * 0.12 * Math.cos(k), -s * 0.48, s * 0.1 * Math.sin(k * 1.3)];
  for (let i = 0; i < sides; i++) {
    const [p, q] = [ring[i]!, ring[(i + 1) % sides]!];
    b.tri(p, top, q, shade);
    b.tri(p, q, bottom, shade);
  }
}

/** An iron tub heaped with coal, as thick as the drum that the rules have in its place, up to where the coal rounds off. */
export function heap(b: Brush, r: number, high: number, seed: number, lumps: number): void {
  const tone = [look("#1f1d2b", Skin.stone, { map: FINE_STROKES }), look("#312f42", Skin.stone, { map: FINE_STROKES }), look("#56526e", Skin.stone, { map: FINE_STROKES })] as const;
  const brim = high * 0.66;
  // Plates that widen a little upwards, standing on a foot, with a rolled brim.
  b.lathe(0, 0, 0, [[r * 0.84, 0], [r * 0.84, 0.09], [r * 0.9, 0.09], [r * 0.99, brim - 0.09], [r * 1.05, brim - 0.09], [r * 1.05, brim], [r * 0.95, brim], [r * 0.93, brim - 0.16]], INK.iron, 20);
  for (const up of [0.2, 0.74]) {
    const at = r * (0.9 + 0.09 * up);
    b.lathe(0, brim * up, 0, [[at, 0], [at + 0.035, 0.01], [at + 0.035, 0.085], [at, 0.095]], INK.ironLight, 20);
    for (let i = 0; i < 20; i++) b.in({ y: brim * up + 0.047, turn: (i / 20) * Math.PI * 2 }).in({ z: at + 0.03, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.022, 0], [0.014, 0.014], [0, 0.018]], INK.steel, 5);
  }
  for (let i = 0; i < 5; i++) {
    const plate = b.in({ turn: (i / 5) * Math.PI * 2 + seed * 0.4, y: brim * 0.5 });
    plate.in({ z: r * 0.955, nod: -0.13 }).box(-0.3, -brim * 0.22, 0, 0.045, brim * 0.44, 0.02, INK.ironLight);
    if (i % 5 === 0 || i === 2) deco(plate.in({ z: r * 0.975, nod: -0.13 }), 0.52, brim * 0.34, INK.gilt, 1, 0.022);
  }
  for (const s of [-1, 1]) {
    const lug = b.in({ turn: seed * 0.9 + (s * Math.PI) / 2, y: brim - 0.17 });
    lug.wire([[-0.13, 0.03, r + 0.02], [-0.11, 0.0, r + 0.09], [0.11, 0.0, r + 0.09], [0.13, 0.03, r + 0.02]], 0.022, INK.brass, 5);
  }
  // What fell off when it was filled.
  for (let i = 0; i < 9; i++) {
    const [a, far, s] = [seed * 1.7 + i * 0.34 + (i % 3) * 0.9, r * 1.02 + 0.06 * (i % 4), 0.075 + 0.018 * (i % 4)];
    coalLump(b.in({ x: Math.cos(a) * far, y: s * 0.42, z: Math.sin(a) * far, turn: i * 1.3 }), s, tone[i % 3]!, i + seed);
  }
  const outline: Flat[] = [[r * 1.02, 0], [r, high * 0.56], [r * 0.9, high * 0.81], [r * 0.58, high * 0.95], [0, high]];
  b.lathe(0, 0, 0, ([[r * 0.93, brim - 0.12], ...outline.slice(2)] as Flat[]).map(([x, y]): Flat => [x * 0.94, y * 0.975]), tone[0], 13);
  const at = (k: number): Flat => {
    const i = Math.min(3, Math.floor(k * 4));
    const [p, q, f] = [outline[i]!, outline[i + 1]!, k * 4 - i];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  };
  for (let i = 0; i < lumps; i++) {
    // Evenly over its skin: two thirds around the sides, the rest on its shoulders and top. Each looks out by no more than a hand's breadth.
    const [far, up] = at(((i + 0.5) / lumps) ** 0.85);
    if (up < brim - 0.06) continue;
    const a = i * 2.4 + seed;
    const s = 0.12 + 0.15 * (((i * 5 + seed) % 11) / 10);
    const isTop = up > high * 0.86;
    const at2 = b.in({
      x: Math.cos(a) * Math.max(0, far - (isTop ? 0.04 : s * 0.38)), y: up - (isTop ? s * 0.52 : s * 0.24), z: Math.sin(a) * Math.max(0, far - (isTop ? 0.04 : s * 0.38)),
      turn: a * 3 + i * 0.37, nod: (i % 7) * 0.13 - 0.4, roll: ((i * 3) % 5 - 2) * 0.24,
    });
    coalLump(at2, s, tone[(i + seed) % 3]!, i + seed);
  }
}

/** Iron scrollwork that fills a corner: `wide` along x, `high` down along y from the origin; `way` says to which side it reaches. */
export function bracket(b: Brush, wide: number, high: number, way: 1 | -1, one: typeof INK.iron = INK.iron, thick = 0.05): void {
  const at = (points: Flat[]): Vec3[] => points.map(([x, y]) => [x, y, 0]);
  b.wire(Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = (i / 8) * (Math.PI / 2);
    return [way * wide * (1 - Math.cos(a)) * 1, -high * (1 - Math.sin(a)), 0];
  }), thick, one, 5);
  b.wire(at(curl(way * wide * 0.27, -high * 0.27, Math.min(wide, high) * 0.24, 1.6, way > 0 ? Math.PI : 0, way > 0 ? -1 : 1, 16)), thick * 0.7, one, 4);
  b.wire(at(curl(way * wide * 0.62, -high * 0.14, Math.min(wide, high) * 0.12, 1.3, way > 0 ? Math.PI : 0, way > 0 ? 1 : -1, 10)), thick * 0.6, one, 4);
  b.wire(at(curl(way * wide * 0.12, -high * 0.66, Math.min(wide, high) * 0.12, 1.3, Math.PI / 2, way > 0 ? 1 : -1, 10)), thick * 0.6, one, 4);
}
/** A panel in a wall: a frame around a field that lies back. */
export function panel(b: Brush, w: number, h: number, field: typeof INK.body, frame: typeof INK.body, rim = 0.06): void {
  b.box(0, h / 2 - rim, 0, w, rim, 0.035, frame, "n");
  b.box(0, -h / 2, 0, w, rim, 0.035, frame, "n");
  for (const x of [-1, 1]) b.box(x * (w / 2 - rim / 2), -h / 2 + rim, 0, rim, h - rim * 2, 0.035, frame, "ntb");
  b.quad([-w / 2 + rim, -h / 2 + rim, 0.004], [w / 2 - rim, -h / 2 + rim, 0.004], [w / 2 - rim, h / 2 - rim, 0.004], [-w / 2 + rim, h / 2 - rim, 0.004], field);
}
/** The same with the train's pattern in it. */
export function decoPanel(b: Brush, w: number, h: number, kind: number, field: typeof INK.body = INK.bodyDeep, frame: typeof INK.body = INK.edge, gilt: typeof INK.gilt = INK.gilt): void {
  panel(b, w, h, field, frame, 0.045);
  deco(b, w - 0.16, h - 0.16, gilt, kind);
}
