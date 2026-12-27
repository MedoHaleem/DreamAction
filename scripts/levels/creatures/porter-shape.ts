import { cross, norm, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BADGE, CASES } from "../../../src/levels/foes/porter-stance";
import { facet, lerp, type Part, smooth } from "../../arena/creatures/rig";
import { flow } from "./motion";
import { block, inTower, shades, STRAP, suitcase } from "./porter-case";
import { ANKLE, HIP, KNEE, KNUCKLES, type Side } from "./porter-rig";
import { mix, place, SIDES, T, tube, TURN } from "./terror-kit";

/** The Porter as he stands on his sheet: a coat as wide as a door, a cap, two iron hands, and what others left behind. */

const COAT = shades("#3d3b57", 0.035), DEEP = shades("#1b172d", 0.1), CLOTH = shades("#232039", 0.12);
const IRON = shades("#6d7581", 0.1), BOOT = shades("#362d30", 0.14), FLESH = shades("#5a5355", 0.08), BELT = shades(STRAP, 0.12), BRASS = shades("#94702f", 0.1);

/** Read off the pictures: height, half its width, how far forward and back. */
const ROWS = [
  [0.3, 0.472, 0.4, -0.45], [0.45, 0.46, 0.385, -0.43], [0.56, 0.45, 0.375, -0.41], [0.68, 0.445, 0.365, -0.39], [0.8, 0.448, 0.36, -0.37], [0.92, 0.455, 0.35, -0.352], [1.05, 0.462, 0.342, -0.335],
  [1.18, 0.47, 0.33, -0.32], [1.31, 0.474, 0.325, -0.3], [1.42, 0.445, 0.325, -0.265], [1.505, 0.345, 0.33, -0.18], [1.565, 0.215, 0.325, 0.02], [1.605, 0.085, 0.31, 0.2],
] as const;
const N = 18;
const column = (n: 1 | 2 | 3): readonly (readonly [number, number])[] => ROWS.map((row) => [row[0], row[n]] as const);
const [WIDE, FRONT, BACK] = [column(1), column(2), column(3)];
/** A point of the coat, `a` from the front towards his left, `out` metres off it. */
function cloth(a: number, y: number, out = 0): Vec3 {
  const [w, front, back] = [flow(WIDE, y), flow(FRONT, y), flow(BACK, y)];
  const pull = (v: number, by: number): number => Math.sign(v) * Math.abs(v) ** by;
  const [s, c] = [pull(Math.sin(a), 0.66), pull(Math.cos(a), 0.72)];
  return [s * (w + out), y, (front + back) / 2 + c * ((front - back) / 2 + out)];
}
/** The point of the coat straight before `x`. */
const breast = (x: number, y: number, out = 0): Vec3 => cloth(Math.asin(Math.min(1, Math.abs(x) / flow(WIDE, y)) ** (1 / 0.66)) * Math.sign(x), y, out);

const share = (from: number, to: number, y: number): number => smooth(from, to, y);

function coat(list: Part[]): void {
  const [low, high] = [new PaintMesh(), new PaintMesh()];
  const grid = ROWS.map(([y], r) => Array.from({ length: N }, (_, i): Vec3 => {
    const a = (i / N) * TURN;
    const p = cloth(a, y);
    if (r > 2) return p;
    // The slit: its two edges stand apart, and what lies between them goes in.
    const gape = [0.105, 0.045, 0.014][r]!;
    if (i === 0) return [0, y, p[2] - gape * 1.5];
    if (i === 1 || i === N - 1) return [i === 1 ? gape : -gape, y, p[2] + 0.012];
    // Folds that fall from the waist.
    return cloth(a, y, 0.014 * Math.sin(i * 2.4) * (1 - r / 3));
  }));
  for (let r = 0; r + 1 < grid.length; r++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const [a, b, c, d] = [grid[r]![i]!, grid[r]![j]!, grid[r + 1]![j]!, grid[r + 1]![i]!];
    const slit = r < 2 && (i === 0 || i === N - 1);
    // One colour for each broad plane, lighter where the lamp would lie on it.
    const light = slit ? 0.35 : (0.84 + 0.05 * Math.min(r, 9)) * (1 - 0.1 * Math.cos(i * 2.4 + r * 0.6));
    const look = COAT(i, light);
    const mesh = r < 4 ? low : high;
    const other = (r + i) % 2 === 0;
    for (const [p, q, s] of other ? [[a, b, c], [a, c, d]] as const : [[a, b, d], [b, c, d]] as const) facet(mesh, p, q, s, look);
  }
  const top = grid[grid.length - 1]!;
  top.forEach((p, i) => facet(high, p, top[(i + 1) % N]!, [0, 1.612, 0.265], COAT(900 + i, 1.2)));
  // His back rises behind the luggage, as if it had grown round it.
  const arch = Array.from({ length: 9 }, (_, i): [Vec3, Vec3, Vec3] => {
    const k = i / 4 - 1;
    const x = k * 0.4;
    const y = 1.405 + 0.2 * (1 - k * k);
    return [[x * 1.08, 1.36, -0.318 + 0.03 * k * k], [x, y, -0.335 + 0.075 * k * k], [x, y - 0.012, -0.292 + 0.05 * k * k]];
  });
  for (let i = 0; i < 8; i++) {
    const [[a, b, c], [d, e, f]] = [arch[i]!, arch[i + 1]!];
    // Seen from behind his right lies on the right, so these run against x.
    facet(high, d, a, b, COAT(800 + i, 1.12));
    facet(high, d, b, e, COAT(800 + i, 1.12));
    facet(high, e, b, c, COAT(810 + i, 1.4));
    facet(high, e, c, f, COAT(810 + i, 1.4));
  }
  // The lining, for whoever looks up under it.
  const hem = grid[0]!;
  hem.forEach((p, i) => {
    const q = hem[(i + 1) % N]!;
    const [u, v]: [Vec3, Vec3] = [[p[0] * 0.84, 0.62, p[2] * 0.84], [q[0] * 0.84, 0.62, q[2] * 0.84]];
    facet(low, q, p, u, DEEP(i));
    facet(low, q, u, v, DEEP(i));
    facet(low, v, u, [0, 0.62, 0], DEEP(i, 0.7));
  });
  // The edge where it buttons, and the seam down his back.
  const strip = (mesh: PaintMesh, line: readonly Vec3[], wide: number, out: number, light: number): void => {
    for (let k = 0; k + 1 < line.length; k++) {
      const [p, q] = [line[k]!, line[k + 1]!];
      const at = (v: Vec3, side: number): Vec3 => [v[0] + side * wide, v[1], v[2] + out];
      const s = Math.sign(out);
      facet(mesh, at(p, -s), at(p, s), at(q, s), COAT(700 + k, light));
      facet(mesh, at(p, -s), at(q, s), at(q, -s), COAT(700 + k, light));
    }
  };
  const down = (ys: readonly number[], x: number): Vec3[] => ys.map((y) => breast(x, y));
  strip(low, down([0.56, 0.68, 0.8], 0.002), 0.006, 0.006, 0.42);
  strip(high, down([0.8, 0.92, 1.05, 1.13], 0.002), 0.006, 0.006, 0.42);
  strip(low, [0.3, 0.45, 0.56, 0.68, 0.8].map((y) => cloth(Math.PI, y)), 0.005, -0.006, 0.45);
  strip(high, [0.8, 0.92, 1.05, 1.18, 1.31, 1.42, 1.505].map((y) => cloth(Math.PI, y)), 0.005, -0.006, 0.45);
  list.push(
    { bone: "skirt", mesh: low, bend: ([, y]) => ({ bone: "hips", share: share(0.6, 0.8, y) }) },
    { bone: "hips", mesh: high, bend: ([, y]) => ({ bone: "chest", share: share(0.8, 1.1, y) }) },
  );
}

/** Open to a V over his chest and standing up behind his head; what one sees in it is dark. */
function collar(list: Part[]): void {
  const mesh = new PaintMesh();
  const line: [number, number, number][] = [[0, 1.095, 0.362], [0.075, 1.16, 0.364], [0.15, 1.25, 0.362], [0.182, 1.37, 0.352], [0.172, 1.475, 0.35], [0.12, 1.545, 0.345], [0, 1.578, 0.335]];
  const half = line.map(([x, y, z]): Vec3 => [x, y, z]);
  const round = [...half, ...half.slice(1, -1).reverse().map(([x, y, z]): Vec3 => [-x, y, z])];
  const middle: Vec3 = [0, 1.33, 0.352];
  const out = round.map((p): Vec3 => {
    const d = norm([p[0] * 1.2, (p[1] - 1.34) * 0.8, 0]);
    return [p[0] + d[0] * 0.052, p[1] + d[1] * 0.05, p[2] - 0.05];
  });
  const lip = round.map((p): Vec3 => [p[0], p[1], p[2] + 0.022]);
  const inner = round.map((p) => mix(p, middle, 0.25));
  round.forEach((_, i) => {
    const j = (i + 1) % round.length;
    const light = 0.78 + 0.3 * (round[i]![1] - 1.1);
    facet(mesh, out[i]!, out[j]!, lip[j]!, COAT(500 + i, light));
    facet(mesh, out[i]!, lip[j]!, lip[i]!, COAT(500 + i, light));
    facet(mesh, lip[i]!, lip[j]!, inner[j]!, DEEP(i, 1.1));
    facet(mesh, lip[i]!, inner[j]!, inner[i]!, DEEP(i, 1.1));
    facet(mesh, inner[i]!, inner[j]!, middle, DEEP(i, 0.5));
  });
  list.push({ bone: "chest", mesh });
}

function arm(list: Part[], s: Side): void {
  const sleeve = new PaintMesh();
  const line: [Vec3, number][] = [
    [[s * 0.33, 1.4, 0.01], 0.13], [[s * 0.4, 1.335, 0.05], 0.19], [[s * 0.47, 1.2, 0.06], 0.183], [[s * 0.53, 1.06, 0.045], 0.166], [[s * 0.578, 0.95, 0.03], 0.158], [[s * 0.603, 0.87, 0.032], 0.162], [[s * 0.632, 0.74, 0.06], 0.148], [[s * 0.645, 0.6, 0.092], 0.147], [[s * 0.65, 0.555, 0.1], 0.14],
  ];
  const rucks = [1, 1.12, 1.06, 0.98, 1.05, 0.84, 0.95, 0.8, 0.7];
  tube(sleeve, line.map(([p]) => p), line.map(([, r]) => r), (r, i) => COAT(Math.floor(r / 2) * 30 + i + s * 7, rucks[r]! * (0.93 + 0.1 * Math.sin(i * 1.7))), 8, 0.98);
  list.push({ bone: `arm${s}`, mesh: sleeve, bend: ([, y]) => ({ bone: `fore${s}`, share: smooth(1.03, 0.84, y) }) });
  // A turned-up cuff, wider at its rim, as thick as a board.
  const cuff = new PaintMesh();
  const at = place([s * 0.651, 0.53, 0.1], [0.1, 0, s * 0.02]);
  const ring = (y: number, w: number, d: number): Vec3[] => Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * TURN;
    return at(Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * w, y, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * d);
  });
  const rings = [ring(-0.075, 0.115, 0.115), ring(-0.1, 0.162, 0.165), ring(0.1, 0.168, 0.168), ring(0.112, 0.15, 0.152), ring(0.06, 0.12, 0.12), ring(0.05, 0.02, 0.02)];
  rings.slice(0, -1).forEach((one, r) => one.forEach((p, i) => {
    const [q, u, v] = [one[(i + 1) % 8]!, rings[r + 1]![(i + 1) % 8]!, rings[r + 1]![i]!];
    const look = r === 0 ? DEEP(i) : COAT(300 + r * 10 + i + s, r === 2 ? 1.35 : 0.95 + 0.08 * Math.sin(i * 2));
    facet(cuff, p, q, u, look);
    facet(cuff, p, u, v, look);
  }));
  list.push({ bone: `fore${s}`, mesh: cuff });
  hand(list, s);
}

/** Iron, and much too large: a flat palm, four fingers of three blocks each, half closed, and a thumb that points at the other hand. */
function hand(list: Part[], s: Side): void {
  const [palm, fingers] = [new PaintMesh(), new PaintMesh()];
  const knuckles = KNUCKLES(s);
  // Turned a little inwards, so that from the front one sees the back of it and the row of fingers: `across` runs from the little finger to the first.
  const across: Vec3 = [-s * 0.66, 0, 0.75];
  const back: Vec3 = [s * 0.75, 0, 0.66];
  const at = (a: number, y: number, b: number): Vec3 => [knuckles[0] + across[0] * a + back[0] * b, y, knuckles[2] + across[2] * a + back[2] * b];
  const slab = (y: number, wide: number, thick: number, a = 0, b = 0): Vec3[] => ([[wide, thick * 0.4], [wide * 0.6, thick], [-wide * 0.6, thick], [-wide, thick * 0.4], [-wide, -thick * 0.5], [-wide * 0.6, -thick], [wide * 0.6, -thick], [wide, -thick * 0.5]] as const).map(([x, z]) => at(x + a, y, z + b));
  const rows = [slab(0.2, 0.125, 0.045), slab(0.235, 0.15, 0.068), slab(0.31, 0.155, 0.078, 0, 0.004), slab(0.4, 0.125, 0.082, -0.005, -0.01), slab(0.48, 0.088, 0.08, -0.02, -0.03)];
  rows.slice(0, -1).forEach((one, r) => one.forEach((p, i) => {
    const j = (i + 1) % 8;
    const look = IRON(r * 9 + i + s, [0.8, 1.08, 1, 0.8][r]! * (i > 3 ? 0.8 : 1.04));
    for (const [u, v, w] of [[p, one[j]!, rows[r + 1]![j]!], [p, rows[r + 1]![j]!, rows[r + 1]![i]!]] as const) s > 0 ? facet(palm, u, v, w, look) : facet(palm, u, w, v, look);
  }));
  rows[0]!.forEach((p, i, all) => (s > 0 ? facet(palm, all[(i + 1) % 8]!, p, at(0, 0.2, 0), IRON(i, 0.6)) : facet(palm, p, all[(i + 1) % 8]!, at(0, 0.2, 0), IRON(i, 0.6))));
  for (let n = 0; n < 4; n++) {
    const a = (1.5 - n) * 0.076;
    const long = [0.94, 1, 0.95, 0.8][n]!;
    const joints = [at(a, 0.25, 0.01), at(a * 1.05, 0.25 - 0.085 * long, 0.026), at(a * 1.02, 0.25 - 0.17 * long, 0.004), at(a * 0.92, 0.25 - 0.243 * long, -0.052)];
    tube(fingers, joints, [0.044, 0.046, 0.041, 0.027], (r, i) => IRON(100 + n * 13 + r * 5 + i, [1.14, 1.02, 0.88, 0.75][r]! * (i % 2 ? 1 : 0.88)), 6);
  }
  const thumb = [at(0.1, 0.38, -0.01), at(0.185, 0.315, -0.03), at(0.215, 0.235, -0.05), at(0.195, 0.17, -0.07)];
  tube(palm, thumb, [0.055, 0.048, 0.042, 0.028], (r, i) => IRON(200 + r * 5 + i, i % 2 ? 1.05 : 0.9), 6);
  list.push({ bone: `hand${s}`, mesh: palm }, { bone: `fist${s}`, mesh: fingers });
}

function leg(list: Part[], s: Side): void {
  const [cloth_, boot] = [new PaintMesh(), new PaintMesh()];
  tube(cloth_, [HIP(s), mix(HIP(s), KNEE(s), 0.6), KNEE(s), [s * 0.253, 0.33, 0.01], [s * 0.254, 0.262, -0.008], [s * 0.254, 0.2, -0.008]], [0.12, 0.122, 0.12, 0.13, 0.152, 0.142], (r, i) => CLOTH(r * 9 + i + s, r === 4 ? 1.35 : 1), 8);
  list.push({ bone: `thigh${s}`, mesh: cloth_, bend: ([, y]) => ({ bone: `shin${s}`, share: smooth(0.52, 0.36, y) }) });
  const at = place([ANKLE(s)[0], 0, 0]);
  const shaft = (y: number, w: number, front: number, back: number): Vec3[] => ([[w, front * 0.55], [w * 0.55, front], [-w * 0.55, front], [-w, front * 0.55], [-w, back * 0.6], [-w * 0.55, back], [w * 0.55, back], [w, back * 0.6]] as const).map(([x, z]) => at(x + s * 0.004, y, z));
  const rings = [shaft(0, 0.116, 0.17, -0.145), shaft(0.028, 0.12, 0.175, -0.148), shaft(0.03, 0.112, 0.165, -0.14), shaft(0.085, 0.104, 0.15, -0.135), shaft(0.125, 0.098, 0.085, -0.13), shaft(0.23, 0.1, 0.085, -0.125)];
  rings.slice(0, -1).forEach((one, r) => one.forEach((p, i) => {
    const [q, u, v] = [one[(i + 7) % 8]!, rings[r + 1]![(i + 7) % 8]!, rings[r + 1]![i]!];
    const look = BOOT(r * 9 + i, [0.55, 0.6, 1.25, 1.5, 1][r]!);
    facet(boot, p, q, u, look);
    facet(boot, p, u, v, look);
  }));
  rings[0]!.forEach((p, i, all) => facet(boot, all[(i + 7) % 8]!, p, at(0, 0, 0), BOOT(i, 0.5)));
  list.push({ bone: `foot${s}`, mesh: boot, bend: ([, y]) => ({ bone: `shin${s}`, share: smooth(0.1, 0.17, y) }) });
}

/** No face: a block like a loaf, dark under the peak. And the cap, tipped forward. */
function head(list: Part[]): void {
  const [skull, cap] = [new PaintMesh(), new PaintMesh()];
  const at = place([0, 1.3, 0.5], [0.24, 0, 0]);
  const oval = (y: number, w: number, front: number, back: number, n = 10, p = 0.75, to = at, lift = 0): Vec3[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TURN;
    const [x, c] = [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** p, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** p];
    return to(x * w, y + lift * c, (front + back) / 2 + (c * (front - back)) / 2);
  });
  const skin = [oval(-0.155, 0.055, 0.08, -0.02), oval(-0.12, 0.1, 0.105, -0.07), oval(-0.02, 0.132, 0.12, -0.13), oval(0.1, 0.137, 0.11, -0.17)];
  const strip = (mesh: PaintMesh, rings: readonly Vec3[][], look: (r: number, i: number) => ReturnType<typeof COAT>, close: "low" | "high" | "both" | "none" = "none"): void => {
    for (let r = 0; r + 1 < rings.length; r++) rings[r]!.forEach((p, i, one) => {
      const j = (i + 1) % one.length;
      facet(mesh, p, one[j]!, rings[r + 1]![j]!, look(r, i));
      facet(mesh, p, rings[r + 1]![j]!, rings[r + 1]![i]!, look(r, i));
    });
    const fan = (ring: Vec3[], up: boolean, r: number): void => {
      const m = ring.reduce<Vec3>((sum, p) => [sum[0] + p[0] / ring.length, sum[1] + p[1] / ring.length, sum[2] + p[2] / ring.length], [0, 0, 0]);
      ring.forEach((p, i) => (up ? facet(mesh, p, ring[(i + 1) % ring.length]!, m, look(r, i)) : facet(mesh, ring[(i + 1) % ring.length]!, p, m, look(r, i))));
    };
    if (close === "low" || close === "both") fan(rings[0]!, false, 0);
    if (close === "high" || close === "both") fan(rings[rings.length - 1]!, true, rings.length - 1);
  };
  // Darker towards the peak, as if the light did not get there.
  strip(skull, skin, (r, i) => FLESH(r * 11 + i, [0.95, 1.05, 0.5][Math.min(2, r)]! * (i === 0 ? 1.12 : i > 2 && i < 8 ? 0.6 : 0.95)), "low");
  strip(skull, [oval(0.02, 0.09, 0.02, -0.16, 8), oval(-0.05, 0.11, -0.06, -0.3, 8)], (_, i) => FLESH(80 + i, 0.4));
  list.push({ bone: "head", mesh: skull });
  strip(cap, [oval(0.078, 0.148, 0.128, -0.17, 12), oval(0.138, 0.153, 0.135, -0.175, 12)], (_, i) => COAT(600 + i, 0.62));
  strip(cap, [oval(0.138, 0.158, 0.14, -0.18, 12), oval(0.19, 0.197, 0.205, -0.19, 12, 0.8, at, -0.012), oval(0.215, 0.19, 0.195, -0.185, 12, 0.8, at, -0.012), oval(0.238, 0.1, 0.1, -0.13, 12, 0.8)], (r, i) => COAT(620 + r * 13 + i, [0.92, 1.3, 1.12, 1.12][r]!), "high");
  // The peak: a stiff leaf that comes down before where his eyes would be.
  const leaf = (out: number, drop: number): Vec3[] => Array.from({ length: 7 }, (_, i) => {
    const a = lerp(-1.25, 1.25, i / 6);
    return at(Math.sin(a) * (0.152 + out * 0.12), 0.092 - drop * Math.cos(a) ** 0.6, 0.128 * Math.cos(a) ** 0.8 + out * Math.cos(a) - 0.005);
  });
  const [root, edge, under] = [leaf(0, 0), leaf(0.105, 0.06), leaf(0.1, 0.078)];
  for (let i = 0; i < 6; i++) {
    facet(cap, root[i]!, edge[i]!, edge[i + 1]!, COAT(660 + i, 1.2));
    facet(cap, root[i]!, edge[i + 1]!, root[i + 1]!, COAT(660 + i, 1.2));
    facet(cap, edge[i]!, under[i]!, under[i + 1]!, COAT(670 + i, 1.5));
    facet(cap, edge[i]!, under[i + 1]!, edge[i + 1]!, COAT(670 + i, 1.5));
    facet(cap, under[i]!, root[i]!, root[i + 1]!, DEEP(i));
    facet(cap, under[i]!, root[i + 1]!, under[i + 1]!, DEEP(i));
  }
  list.push({ bone: "cap", mesh: cap });
}

/** On his left breast: a brass rim with eight corners, and amber glass that bulges. */
function badge(list: Part[]): void {
  const [rim, glass] = [new PaintMesh(), new PaintMesh()];
  const [p, q, r] = [breast(BADGE.x, BADGE.y), breast(BADGE.x + 0.08, BADGE.y), breast(BADGE.x, BADGE.y + 0.1)];
  const x = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
  const out = norm(cross(x, [r[0] - p[0], r[1] - p[1], r[2] - p[2]]));
  const y = cross(out, x);
  const ring = (radius: number, lift: number, n = 8): Vec3[] => Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * TURN;
    return [0, 1, 2].map((k) => p[k]! + x[k]! * Math.cos(a) * radius + y[k]! * Math.sin(a) * radius + out[k]! * lift) as unknown as Vec3;
  });
  const web = (mesh: PaintMesh, rings: readonly Vec3[][], look: (r: number, i: number) => ReturnType<typeof COAT>): void => rings.slice(0, -1).forEach((one, k) => one.forEach((a, i) => {
    const [b, c, d] = [one[(i + 1) % one.length]!, rings[k + 1]![(i + 1) % one.length]!, rings[k + 1]![i]!];
    facet(mesh, a, b, c, look(k, i));
    facet(mesh, a, c, d, look(k, i));
  }));
  web(rim, [ring(0.09, -0.01), ring(0.086, 0.03), ring(0.064, 0.034), ring(0.06, 0.014)], (k, i) => BRASS(k * 8 + i, [0.75, 1.25, 0.6][k]!));
  web(glass, [ring(0.062, 0.014), ring(0.056, 0.036), ring(0.034, 0.05), ring(0.002, 0.056)], () => T.amber);
  list.push({ bone: "chest", mesh: rim }, { bone: "chest", lit: "weak", mesh: glass });
}

/** The tower. Two belts cross before it and behind it, and every suitcase carries its own piece of them. */
function tower(list: Part[]): void {
  CASES.forEach(({ y, hh, hd }, i) => {
    const [mesh, glow] = [new PaintMesh(), new PaintMesh()];
    suitcase(mesh, glow, i, inTower(i));
    const [low, high] = [i === 0 ? 1.5 : y - hh, i === 3 ? y + hh * 0.7 : y + hh];
    for (const face of SIDES) for (const s of SIDES) {
      // They cross at 1.89 in the middle and stand 0.25 apart where they go down behind his shoulders.
      const x = (h: number): number => s * (1.89 - h) * 0.62 + 0.005;
      const at = (h: number, w: number, out: number): Vec3 => [x(h) + w * 0.03, h, face * (hd + 0.02 + (s > 0 ? 0.006 : 0) + out)];
      const [a, b, c, d] = [at(low, -1, 0), at(low, 1, 0), at(high, 1, 0), at(high, -1, 0)];
      const [e, f, g, h] = [at(low, -1, -0.02), at(low, 1, -0.02), at(high, 1, -0.02), at(high, -1, -0.02)];
      const look = BELT(i * 4 + s + face, 1.05);
      const two = (p: Vec3, q: Vec3, u: Vec3, v: Vec3): void => {
        for (const [k, l, m] of face > 0 ? [[p, q, u], [p, u, v]] as const : [[p, u, q], [p, v, u]] as const) facet(mesh, k, l, m, look);
      };
      two(a, b, c, d);
      two(b, f, g, c);
      two(e, a, d, h);
      if (i === 0) {
        const buckle = place([x(1.7), 1.7, face * (hd + 0.034)], [0, 0, s * 0.55]);
        for (const [bx, by, w, high_] of [[0, 0.036, 0.084, 0.014], [0, -0.036, 0.084, 0.014], [0.036, 0, 0.014, 0.084], [-0.036, 0, 0.014, 0.084], [0, 0, 0.01, 0.07]] as const) block(mesh, buckle, [bx, by, 0], [w, high_, 0.014], BRASS(60 + s * 3 + face, 1.1));
      }
    }
    list.push({ bone: `case${i}`, mesh }, { bone: `case${i}`, lit: "threat", mesh: glow });
  });
  // What he carries it on: two boards across his shoulders, and the ends of the belts over them.
  const rack = new PaintMesh();
  for (const z of SIDES) block(rack, place([0, 1.435, z * 0.12 - 0.02]), [0, 0, 0], [0.7, 0.045, 0.07], shades("#4b3529")(z + 5));
  for (const s of SIDES) tube(rack, [[s * 0.25, 1.5, 0.25], [s * 0.27, 1.45, 0.215], [s * 0.3, 1.37, 0.27]], [0.03, 0.03, 0.03], (r) => BELT(90 + r), 4, 0.4);
  list.push({ bone: "chest", mesh: rack });
}

export function porterParts(): Part[] {
  const list: Part[] = [];
  coat(list);
  collar(list);
  for (const s of SIDES) {
    arm(list, s);
    leg(list, s);
  }
  head(list);
  badge(list);
  tower(list);
  return list;
}
