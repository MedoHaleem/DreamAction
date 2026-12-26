import { blend, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { HIP, SKIRT } from "./marionette-bones";
import { cracks } from "./marionette-cracks";
import { ball, C, dice, type Flat, folds, grain, limb, line, rivet, type Row, share, sheet, type Surface, SILVER, soften, surfaceOf, tarnished, tone, whole, wood, WORLD } from "./marionette-forms";
import { facet, lerp, loft, type Part } from "./rig";

/** The Marionette's trunk: waistcoat, chest plate, scarf, the wood under them, and a skirt in torn strips. */

const VEST = [
  [2.42, 0.315, 0.365, -0.145], [2.5, 0.29, 0.36, -0.103], [2.6, 0.258, 0.362, -0.083], [2.7, 0.255, 0.37, -0.09], [2.8, 0.285, 0.37, -0.115],
  [2.9, 0.305, 0.36, -0.15], [3.0, 0.3, 0.34, -0.163], [3.1, 0.28, 0.31, -0.157], [3.2, 0.31, 0.27, -0.13], [3.27, 0.345, 0.215, -0.1], [3.3, 0.16, 0.19, -0.05],
] as const;
/** How much of the body follows the chest at a height. */
const waist = (y: number): number => share(2.42, 2.84, y);

export function trunk(): Part[] {
  const sides = 16;
  const power = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.8;
  const [vest, extra, metal] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  // From the front point over the left to the back; what hangs lower than the first row is torn.
  const torn = [0.0, 0.14, 0.05, 0.015, 0.045, 0.01, 0.06, 0.03, 0.085];
  const rings = VEST.map(([y, w, front, back], r) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * Math.PI * 2;
    const mid = (front + back) / 2;
    return [power(Math.sin(a)) * w, r ? y : y - torn[Math.min(i, sides - i)]!, mid + power(Math.cos(a)) * (front - mid)];
  }));
  loft(vest, rings, { color: C.plum }, "last");
  const on = surfaceOf(vest);
  // Its folds run up from the waist; the hem is worn pale.
  soften(tone(vest, ([x, y, z], c) => {
    const fold = Math.sin(x * 34 + z * 21 + y * 5) * 0.16 * near(y, 2.62, 0.2) + Math.sin(x * 19 - y * 16 + z * 9) * 0.1;
    return y > 3.24 ? C.deep : scale(y < 2.43 ? blend(c, C.scarf, 0.5) : blend(c, C.deep, 0.35 * near(y, 2.68, 0.08)), 0.95 + fold);
  }));
  const [seam, edge] = [{ color: scale(C.deep, 0.35) }, { color: scale(C.plum, 1.7) }];
  line(extra, on, [[0.003, 2.72], [0, 2.62], [-0.004, 2.52], [0.0, 2.43]], 0.008, 0.006, seam);
  for (const w of [1, -1]) {
    // A lapel, notched at the breast: from the buttons up to the shoulder.
    const inner: Flat[] = [[0.0, 2.7], [0.062, 2.83], [0.118, 2.95], [0.152, 3.04], [0.17, 3.13], [0.178, 3.2]];
    const outer: Flat[] = [[0.012, 2.69], [0.112, 2.82], [0.198, 2.95], [0.235, 3.05], [0.212, 3.09], [0.25, 3.19]];
    const at = ([x, y]: Flat, proud: number): Vec3 => [w * x, y, on(w * x, y) + proud];
    for (let i = 0; i < 5; i++) {
      const [a, b, c, d] = [at(inner[i]!, 0.026), at(outer[i]!, 0.018), at(outer[i + 1]!, 0.018), at(inner[i + 1]!, 0.026)];
      const look = { color: scale(C.plum, i === 3 ? 1.1 : 1.45) };
      if (w > 0) for (const tri of [[a, b, c], [a, c, d]] as const) facet(extra, ...tri, look);
      else for (const tri of [[a, c, b], [a, d, c]] as const) facet(extra, ...tri, look);
    }
    line(extra, on, outer.slice(0, 4).map(([x, y]): Flat => [w * (x + 0.006), y - 0.006]), 0.009, 0.01, seam);
    // A pocket.
    line(extra, on, [[w * 0.12, 2.565], [w * 0.17, 2.585], [w * 0.22, 2.61]], 0.011, 0.012, edge);
    line(extra, on, [[w * 0.12, 2.55], [w * 0.17, 2.57], [w * 0.22, 2.595]], 0.008, 0.007, seam);
  }
  for (const y of [2.665, 2.595, 2.525, 2.46]) rivet(extra, [0.032, y, on(0.032, y) - 0.002], [0, 0, 1], 0.018, undefined, 6);

  const plate: Vec3[][] = ([[3.145, -0.1, 0.1], [3.1, -0.195, 0.195], [3.0, -0.165, 0.165], [2.9, -0.125, 0.125], [2.81, -0.068, 0.068], [2.735, -0.012, 0.012]] as const).map(([y, a, b]) =>
    [0, 0.25, 0.5, 0.75, 1].map((k): Vec3 => {
      const x = lerp(a, b, k);
      return [x, y, on(x, y) + 0.012 + 0.03 * Math.sin(Math.PI * k) ** 0.7 * share(2.72, 2.85, y)];
    }));
  metal.take(whole(sheet(plate, 0.02, () => SILVER, () => SILVER, 9)));
  const [plateOn, rim] = [surfaceOf(metal), { color: C.bright }];
  soften(tone(metal, tarnished(8)));
  line(metal, plateOn, [[-0.092, 3.135], [-0.185, 3.093], [-0.157, 3.0], [-0.119, 2.905], [-0.064, 2.818], [-0.008, 2.745]], 0.009, 0.012, rim);
  line(metal, plateOn, [[0.0, 3.138], [-0.092, 3.135]], 0.009, 0.012, rim);
  // The ridge down its middle, and a crack across it.
  line(metal, plateOn, [[0, 3.13], [0, 2.95], [0, 2.76]], 0.006, 0.01, rim);
  line(metal, plateOn, [[-0.15, 3.03], [-0.1, 3.0], [-0.075, 2.95], [-0.02, 2.93]], 0.008, 0.012, { color: C.crack });
  for (const [x, y] of [[-0.155, 3.075], [-0.125, 2.985], [-0.085, 2.895], [-0.07, 3.105]] as const) rivet(metal, [x, y, plateOn(x, y)], [0, 0, 1], 0.014);

  // What breaks open later, over the plate and on through the waistcoat.
  const breast: Surface = (x, y) => Math.max(on(x, y) + 0.014, plateOn(x, y));
  const later = cracks(breast, [
    { way: [[-0.15, 3.12], [-0.085, 3.05], [-0.115, 2.97], [-0.03, 2.9], [-0.06, 2.82], [0.01, 2.74], [-0.02, 2.66]], wide: 0.0135, opens: [0.2, 0.9] },
    { way: [[-0.085, 3.05], [0.0, 3.02], [0.045, 3.06], [0.1, 3.02]], wide: 0.01, opens: [0.5, 0.9] },
    { way: [[-0.085, 3.05], [-0.115, 2.97], [-0.03, 2.9], [-0.06, 2.82], [0.01, 2.74], [-0.03, 2.66], [0.04, 2.58], [0.0, 2.5]], wide: 0.024, opens: [1.1, 1.7] },
    { way: [[-0.03, 2.9], [0.06, 2.92], [0.1, 2.86], [0.18, 2.88], [0.22, 2.82]], wide: 0.017, opens: [1.3, 1.8] },
    { way: [[-0.06, 2.82], [-0.13, 2.78], [-0.16, 2.7], [-0.22, 2.67]], wide: 0.016, opens: [1.4, 1.85] },
  ], 0.014);

  const [neck, bowl, iron] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const throat: Row[] = [[3.24, 0, 0.09, 0.1, 0.1], [3.36, 0, 0.1, 0.092, 0.095], [3.5, 0, 0.105, 0.085, 0.09]];
  limb(neck, WORLD, throat, wood(12), { ends: "last" });
  grain(neck, WORLD, throat, [[0, 3.3, 3.49, 0.007], [1, 3.32, 3.46, 0.006], [7, 3.33, 3.48, 0.008]], { color: C.grain });
  const pelvis: Row[] = [[1.98, 0, 0.04, 0.07, 0.07], [2.06, 0, 0.04, 0.13, 0.1], [2.2, 0, 0.05, 0.15, 0.11], [2.36, 0, 0.07, 0.17, 0.12]];
  limb(bowl, WORLD, pelvis, wood(14), { ends: "first" });
  grain(bowl, WORLD, pelvis, [[0, 2.08, 2.34, 0.01], [1, 2.1, 2.3, 0.008], [7, 2.14, 2.34, 0.008]], { color: C.grain });
  ball(iron, [0, 3.515, 0.1], 0.085, { color: C.iron }, 8, 4);
  const joints = new PaintMesh();
  for (const w of [1, -1]) {
    ball(iron, [w * 0.36, 3.085, 0.045], 0.1, { color: C.iron }, 8, 5);
    ball(joints, [w * HIP[0], HIP[1], HIP[2]], 0.085, { color: C.iron }, 8, 5);
  }

  // The scarf: a loose ring around the neck, lower in front.
  const loop = new PaintMesh();
  const turns = 14;
  const hoop = Array.from({ length: turns + 1 }, (_, i): Vec3[] => {
    const a = -(i / turns) * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const [middleAt, thick, tall]: [Vec3, number, number] = [[s * 0.15, 3.297 - 0.065 * c, 0.095 + c * 0.155], 0.05 + 0.012 * dice(i % turns, 1, 5), 0.062 + 0.014 * c];
    return Array.from({ length: 6 }, (_, k): Vec3 => {
      const b = (k / 6) * Math.PI * 2;
      const [across, up] = [Math.cos(b) * thick * (k % 2 ? 0.85 : 1.05), Math.sin(b) * tall];
      return [middleAt[0] + s * across, middleAt[1] + up, middleAt[2] + c * across];
    });
  });
  loft(loop, hoop, (r, i) => folds(C.scarf, 21, C.deep, 0.3)(0, i + (r > turns / 2 ? 3 : 0)), "none");
  const tail = (rows: readonly (readonly [number, readonly number[]])[], z: (x: number, y: number) => number, ends: readonly number[], seed: number): PaintMesh =>
    whole(sheet(rows.map(([y, xs], r) => xs.map((x, c): Vec3 => {
      const at = y - (r === rows.length - 1 ? ends[c]! : 0);
      return [x, at, z(x, y) + (c % 2 ? 0.014 : 0)];
    })), 0.016, folds(C.scarf, seed, C.deep, 0.3), folds(C.deep, seed + 1, C.plum)));
  const back = surfaceOf(vest, -1);
  const front = tail([[3.23, [0.03, 0.06, 0.09, 0.12, 0.15]], [3.05, [0.03, 0.07, 0.11, 0.15, 0.185]], [2.9, [0.025, 0.07, 0.115, 0.16, 0.205]], [2.83, [0.03, 0.07, 0.115, 0.165, 0.225]]], (x, y) => on(x, y) + 0.058, [-0.03, 0.09, 0.0, 0.14, 0.02], 22);
  const behind = tail([[3.3, [0.13, 0.095, 0.06, 0.03]], [3.1, [0.14, 0.1, 0.06, 0.02]], [2.96, [0.145, 0.105, 0.06, 0.02]]], (x, y) => back(x, Math.min(y, 3.2)) - 0.03, [0.05, 0.13, 0.04, 0.1], 23);
  return [
    { bone: "hips", mesh: vest, bend: ([, y]) => ({ bone: "chest", share: waist(y) }) }, { bone: "hips", mesh: extra, bend: ([, y]) => ({ bone: "chest", share: waist(y) }) },
    { bone: "hips", lit: "crack", mesh: later, bend: ([, y]) => ({ bone: "chest", share: waist(y) }) }, { bone: "chest", mesh: metal }, { bone: "chest", mesh: neck }, { bone: "chest", mesh: soften(iron, 80) }, { bone: "hips", mesh: bowl }, { bone: "hips", mesh: soften(joints, 80) }, { bone: "chest", mesh: loop },
    { bone: "chest", mesh: front, bend: ([, y]) => ({ bone: "scarfFront", share: share(3.22, 3.08, y) }) },
    { bone: "chest", mesh: behind, bend: ([, y]) => ({ bone: "scarfBack", share: share(3.3, 3.15, y) }) },
  ];
}
function near(v: number, at: number, wide: number): number {
  return Math.exp(-(((v - at) / wide) ** 2));
}

// ---------- Skirt ----------

const CLOTH = [[2.42, 0.3, 0.345, -0.125], [2.3, 0.37, 0.36, -0.17], [2.1, 0.455, 0.365, -0.23], [1.96, 0.465, 0.365, -0.27], [1.7, 0.49, 0.345, -0.285], [1.55, 0.53, 0.33, -0.3], [1.4, 0.565, 0.32, -0.343], [1.24, 0.595, 0.31, -0.377], [1.0, 0.6, 0.3, -0.405], [0.7, 0.6, 0.28, -0.43], [0.48, 0.59, 0.28, -0.42]] as const;
/** A point of the cloth: at an angle from its front over its left, at a height, `out` metres further out. */
function draped(degrees: number, y: number, out: number): Vec3 {
  const i = Math.min(CLOTH.length - 2, Math.max(0, CLOTH.findIndex(([low]) => low <= y) - 1));
  const [a, b] = [CLOTH[i]!, CLOTH[i + 1]!];
  const k = share(a[0], b[0], y);
  const [w, f, r] = [1, 2, 3].map((n) => lerp(a[n]!, b[n]!, k)) as [number, number, number];
  const [s, c] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  // Squarer in front than behind.
  return [s * (w + out), y, (f + r) / 2 + (c > 0 ? Math.sqrt(c) : c) * ((f - r) / 2 + out)];
}

type Strip = { on: keyof typeof SKIRT; top: readonly [number, number]; low: Readonly<Record<"L" | "R", readonly [number, number]>>; tip: Readonly<Record<"L" | "R", number>>; goes: readonly [number, number] };
/**
 * The long strips of one side, from the front to the back, as degrees at the waist and at the hem; how low they hang; and
 * between which heights they go over from the upper bone to the lower one. Two hang on the same bones, but let go at
 * different heights, so that they swing apart.
 */
const STRIPS: readonly Strip[] = [
  { on: "F", top: [3, 34], low: { L: [38, 55], R: [38, 55] }, tip: { L: 1.42, R: 1.5 }, goes: [2.05, 1.6] },
  { on: "F", top: [30, 64], low: { L: [50, 72], R: [50, 72] }, tip: { L: 1.1, R: 1.24 }, goes: [1.9, 1.35] },
  { on: "S", top: [60, 93], low: { L: [70, 88], R: [70, 88] }, tip: { L: 0.96, R: 1.08 }, goes: [1.95, 1.5] },
  { on: "S", top: [88, 122], low: { L: [96, 112], R: [113, 132] }, tip: { L: 1.06, R: 0.75 }, goes: [1.75, 1.2] },
  { on: "B", top: [117, 151], low: { L: [132, 152], R: [139, 158] }, tip: { L: 0.78, R: 0.62 }, goes: [1.9, 1.45] },
  { on: "B", top: [146, 182], low: { L: [156, 182], R: [160, 182] }, tip: { L: 0.48, R: 0.64 }, goes: [1.7, 1.15] },
];
const RAGS = [[0.5, 0.14, 0, 0.34], [0.38, 0, 0.2, 0.56], [0.6, 0.22, 0, 0.42]] as const;

/** One side of the skirt, drawn on its left; `side` says whose strips they are. */
export function skirt(side: "L" | "R"): Part[] {
  const parts: Part[] = [];
  const worn = (c: Rgb, y: number, hem: number): Rgb => scale(blend(c, C.scarf, 0.45 * share(hem + 0.35, hem, y)), lerp(0.72, 1.12, share(2.42, 2.0, y)));
  STRIPS.forEach(({ on, top, low, tip, goes }, n) => {
    const seed = 70 + n * 7 + (side === "R" ? 31 : 0);
    const end = tip[side];
    const rag = RAGS[(n + (side === "R" ? 1 : 0)) % 3]!;
    // What opens in front falls away to the side at once.
    const at = (y: number, c: number, cols: number, out: number): Vec3 => {
      const k = share(2.4, on === "F" ? 1.45 : end, y) ** 0.8;
      return draped(lerp(lerp(top[0], low[side][0], k), lerp(top[1], low[side][1], k), c / (cols - 1)), y, out + ((c % 2 ? 0.026 : -0.012) + (n % 2 ? -0.014 : 0.006)) * share(2.42, 2.2, y));
    };
    const hems = rag.map((up, c) => Math.min(1.9, end + up * (on === "F" ? 0.6 : 1) + 0.06 * dice(c, n, seed) * Math.sign(up)));
    const grid = [[2.42, 2.42, 2.42, 2.42], [2.2, 2.2, 2.2, 2.2], ...[0.36, 0.7, 1].map((k) => hems.map((hem) => lerp(2.2, hem, k)))].map((row) => row.map((y, c) => at(y, c, 4, 0)));
    const bands = sheet(grid, 0.014, folds(C.plum, seed, C.deep, 0.35), folds(C.deep, seed + 1, C.dark, 0.3), 1, false);
    const upper = `skirt${on}`;
    const hang: Part["bend"] = ([, y]) => ({ bone: upper, share: share(2.42, 2.22, y) });
    const paint = (mesh: PaintMesh): PaintMesh => tone(mesh, ([, y], c) => worn(c, y, end));
    parts.push({ bone: "hips", mesh: paint(whole(bands.slice(0, 1))), bend: hang });
    parts.push({ bone: upper, mesh: paint(whole(bands.slice(1))), bend: ([, y]) => ({ bone: `skirt${on}${on}`, share: share(goes[0], goes[1], y) }) });
    // The torn upper layer: a short strip over each long one, half a strip further on.
    const short = [0, 1, 2].map((c) => (c === 1 ? 1.93 : 2.09) + dice(c, n, seed) * 0.07 + (on === "F" ? 0.05 : 0));
    const over = [[2.42, 2.42, 2.42], [2.24, 2.24, 2.24], short].map((row, r) => row.map((y, c) => {
      const p = at(y, c, 3, on === "S" ? 0.02 - 0.012 * r : 0.02 + 0.008 * r);
      return r ? p : [p[0], 2.44, p[2]] as Vec3;
    }));
    parts.push({ bone: "hips", mesh: tone(whole(sheet(over, 0.012, folds(scale(C.plum, 1.3), seed + 2, C.deep, 0.2), folds(C.deep, seed + 3, C.dark), 1, false)), ([, y], c) => scale(c, lerp(0.7, 1.1, share(2.42, 2.15, y)))), bend: hang });
  });
  return parts;
}
