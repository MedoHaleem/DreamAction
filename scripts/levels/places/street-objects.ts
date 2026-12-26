import { TREE, PROPS } from "../../../src/ui/campaign/town/layout";
import { blend, cross, FINE_STROKES, hex, LONG_STROKES, type Look, norm, PaintMesh, random, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { buildTown } from "../../../src/ui/campaign/town/town";
import { car } from "../../../src/ui/campaign/town/vehicles";
import { lantern } from "../../../src/ui/campaign/town/buildings";
import type { TownScene } from "../../../src/ui/campaign/town/kit";
import { IRON, sceneOf, slice, within } from "./street-kit";

/** Single things of the erased street, each modelled around its own middle and looking along +z. */

const fine = (color: string | Rgb, glow = 0): Look => ({ color: typeof color === "string" ? hex(color) : color, map: FINE_STROKES, ...(glow && { glow }) });

let made: TownScene | null = null;
/** The town itself, to take things from that stand there. */
const town = (): TownScene => (made ??= buildTown());
const around = (x: number, z: number, w: number, d: number, high = 6): PaintMesh => within(town().mesh, [x - w, x + w], [0.05, high], [z - d, z + d], [x, 0.12, z]);
export const fruitCart = (): PaintMesh => within(town().mesh, [PROPS.cart.x - 1.25, PROPS.cart.x + 1.25], [-0.01, 2.6], [PROPS.cart.z - 0.8, PROPS.cart.z + 0.8], [PROPS.cart.x, 0, PROPS.cart.z]);
export const kiosk = (): PaintMesh => around(PROPS.kiosk.x, PROPS.kiosk.z, 1.5, 1.25);
export const tree = (): PaintMesh => around(TREE.x, TREE.z, 3.4, 3.4, 8);
export const bench = (): PaintMesh => around(PROPS.benches[0].x, PROPS.benches[0].z, 0.4, 1.1, 1);
/** The coffee house with everything that stands before it; its front lies in z = 0 and looks along -z. */
export function coffeeHouse(): TownScene {
  const { mesh, signs, halos } = town();
  const [x, z] = [-15.2, 6];
  const there = ([px, , pz]: Vec3): boolean => px > -22 && px < -8.6 && pz > 1.7 && pz < 15.5;
  const moved = ([px, py, pz]: Vec3): Vec3 => [px - x, py, pz - z];
  const scene = sceneOf(within(mesh, [-21.75, -8.75], [0.0001, 14], [1.75, 15.3], [x, 0, z]));
  scene.signs.push(...signs.filter(({ corners }) => corners.every(there)).map((sign) => ({ ...sign, corners: sign.corners.map(moved) as unknown as typeof sign.corners })));
  scene.halos.push(...halos.filter(({ at }) => there(at)).map((halo) => ({ ...halo, at: moved(halo.at) })));
  return scene;
}

export function saloon(paint: string, taxi = false): PaintMesh {
  const scene = sceneOf();
  car(scene, { x: 0, z: 0, heading: 0 }, paint, taxi);
  return scene.mesh;
}
/** Where a car is cut, the cloth shows: it was only ever painted. */
export function carPiece(whole: PaintMesh, piece: 0 | 1 | 2): PaintMesh {
  const [lo, hi] = ([[0.7, 9], [-0.7, 0.7], [-9, -0.7]] as const)[piece]!;
  const out = slice(whole, 2, lo, hi);
  const cloth: Look = { ...fine([0.62, 0.66, 0.66], 0.42), id: 250 };
  const face = (z: number, way: 1 | -1): void => {
    const cabin = z > 0 ? [0.665, 0.95, 0.575, 1.17] : [0.68, 0.95, 0.6, 1.4];
    const shape: [number, number][] = [[-0.76, 0.27], [0.76, 0.27], [0.8, 0.5], [0.78, 0.9], [cabin[0]!, cabin[1]!], [cabin[2]!, cabin[3]!], [-cabin[2]!, cabin[3]!], [-cabin[0]!, cabin[1]!], [-0.78, 0.9], [-0.8, 0.5]];
    for (let i = 1; i + 1 < shape.length; i++) {
      const [a, b, c] = [shape[0]!, shape[i]!, shape[i + 1]!].map(([x, y]): Vec3 => [x, y, z]) as [Vec3, Vec3, Vec3];
      const n: Vec3 = [0, 0, way];
      if (way > 0) out.tri(a, b, c, n, n, n, cloth);
      else out.tri(c, b, a, n, n, n, cloth);
    }
  };
  if (piece !== 0) face(piece === 1 ? 0.69 : -0.71, 1);
  if (piece !== 2) face(piece === 1 ? -0.69 : 0.71, -1);
  return out;
}

/** A dust sheet over a car that nobody has driven for years, tied down with rope: it lies on bonnet, roof and boot, and falls in folds all round. */
export function coveredCar(): PaintMesh {
  const mesh = new PaintMesh();
  const cloth = hex("#a39d84");
  const line: readonly (readonly [number, number])[] = [[-2.2, 0.8], [-2.02, 0.94], [-1.45, 0.99], [-0.98, 1.4], [-0.7, 1.45], [0.3, 1.43], [0.55, 1.38], [1.08, 1], [1.6, 0.94], [2.05, 0.84], [2.2, 0.7]];
  const along = (z: number): number => {
    const i = Math.max(1, line.findIndex(([at]) => at >= z));
    const [[a, ya], [b, yb]] = [line[i - 1] ?? line[0]!, line[i] ?? line[line.length - 1]!];
    return ya + (yb - ya) * Math.max(0, Math.min(1, (z - a) / (b - a)));
  };
  /** How high the sheet lies: the car's own shape, with every corner drawn round, and creased from corner to corner. */
  const lies = (x: number, z: number): number => {
    const top = [-0.16, -0.08, 0, 0.08, 0.16].reduce((sum, d) => sum + along(Math.max(-2.19, Math.min(2.19, z + d))) / 5, 0);
    const k = Math.max(0, Math.min(1, (0.9 - Math.abs(x)) / 0.3));
    const cabin = Math.min(top, 0.95) + Math.max(0, top - 0.95) * k * k * (3 - 2 * k);
    return cabin - 0.05 * Math.max(0, Math.abs(x) - 0.6) / 0.3 + 0.016 * Math.sin(x * 9 + z * 5.5) * Math.sin(z * 3.1 - x * 2) + 0.012 * Math.sin(z * 11 - x * 7);
  };
  const [around, rings, falls] = [96, 9, 8];
  /** The edge of the car as one goes round it, a rectangle with round corners. */
  const edge = (a: number): [number, number] => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5);
    return [0.88 * c * r, 2.13 * s * r];
  };
  const folds = (a: number): number => 0.55 * Math.sin(a * 23 + 1.3 * Math.sin(a * 5)) + 0.45 * Math.sin(a * 37 + 2 * Math.sin(a * 3 + 1));
  const at = (i: number, k: number): Vec3 => {
    const a = (i / around) * Math.PI * 2;
    const [ex, ez] = edge(a);
    if (k <= rings) return [(ex * k) / rings, lies((ex * k) / rings, (ez * k) / rings), (ez * k) / rings];
    const down = (k - rings) / falls;
    const hem = 0.1 + 0.05 * Math.sin(a * 7 + 0.6) + 0.13 * Math.max(0, Math.sin(a * 2 + 0.9)) ** 6;
    const out = 1 + 0.045 * Math.sin(down * Math.PI * 0.6) + (0.075 * folds(a) + 0.02) * down ** 0.8 * (Math.abs(ex) > 0.8 ? 1 : 0.5);
    const top = lies(ex, ez);
    return [ex * out, top + (hem - top) * down, ez * (1 + (out - 1) * 0.5)];
  };
  const normal = (i: number, k: number): Vec3 => {
    if (k === 0) return [0, 1, 0];
    const [p, q, u, v] = [at(i - 1, k), at(i + 1, k), at(i, k - 1), at(i, Math.min(rings + falls, k + 1))];
    const n = norm(cross([v[0] - u[0], v[1] - u[1], v[2] - u[2]], [q[0] - p[0], q[1] - p[1], q[2] - p[2]]));
    const [x, , z] = at(i, k);
    const way = n[0] * x + n[1] * 2 + (n[2] * z) / 2.4 < 0 ? -1 : 1;
    return [n[0] * way, n[1] * way, n[2] * way];
  };
  // What lies deep in a fold is dark, what stands out has gone pale in the sun, and the hem is dirty.
  const looks = (i: number, k: number): Look => {
    const a = ((i + 0.5) / around) * Math.PI * 2;
    const down = Math.max(0, (k + 0.5 - rings) / falls);
    return { color: scale(blend(cloth, hex("#5d5a4e"), 0.75 * Math.max(0, down - 0.72) / 0.28), 0.98 + 0.34 * folds(a) * Math.min(1, down * 1.6) + (down ? -0.1 : 0.08)), id: 60, map: FINE_STROKES };
  };
  for (let i = 0; i < around; i++) for (let k = 0; k < rings + falls; k++) {
    const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
    const [na, nb, nc, nd] = [normal(i, k), normal(i + 1, k), normal(i + 1, k + 1), normal(i, k + 1)];
    mesh.tri(a, b, c, na, nb, nc, looks(i, k));
    mesh.tri(a, c, d, na, nc, nd, looks(i, k));
  }
  const rope = fine("#54442c");
  for (const z of [1.42, -0.2, -1.62]) {
    const over = Array.from({ length: 9 }, (_, i): Vec3 => [-0.86 + i * 0.215, lies(-0.86 + i * 0.215, z) + 0.016, z + 0.03 * Math.sin(i)]);
    mesh.wire([[-0.99, 0.3, z], [-0.96, 0.62, z], ...over, [0.96, 0.62, z], [0.99, 0.3, z]], 0.016, rope, 4);
  }
  mesh.lathe(0.93, 0.6, -0.2, [[0, 0], [0.05, 0.03], [0.04, 0.08], [0, 0.1]], rope, 6);
  for (const side of [-1, 1]) for (const z of [1.28, -1.3]) {
    mesh.bar([side * 0.66, 0.3, z], [side * 0.86, 0.3, z], 0.3, fine("#141a24"), 14);
    mesh.bar([side * 0.85, 0.3, z], [side * 0.875, 0.3, z], 0.17, fine("#7f8d92"), 10);
  }
  // Two patches, sewn on with big stitches.
  for (const [x, z, w, d, tone] of [[0.24, -0.35, 0.42, 0.5, "#7d8a82"], [-0.36, 1.5, 0.34, 0.3, "#8f7455"]] as const) {
    const p = (u: number, v: number, up: number): Vec3 => [x + u * w, lies(x + u * w, z + v * d) + up, z + v * d];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) mesh.quad(p(i / 4 - 0.5, j / 4 - 0.25, 0.012), p(i / 4 - 0.25, j / 4 - 0.25, 0.012), p(i / 4 - 0.25, j / 4 - 0.5, 0.012), p(i / 4 - 0.5, j / 4 - 0.5, 0.012), { ...fine(tone), id: 90 }, [0, 1, 0]);
  }
  return mesh;
}
/** Somebody has had the wheels, and left it on bricks. */
export function strippedCar(): PaintMesh {
  const whole = saloon("#6d5148");
  const body = slice(whole, 1, 0.355, 3);
  for (const side of [-1, 1]) for (const z of [1.28, -1.3]) for (let i = 0; i < 4; i++) body.box(side * 0.62, i * 0.09, z, 0.24 + (i % 2) * 0.08, 0.088, 0.36 - (i % 2) * 0.1, { color: scale(hex("#7a4638"), 0.8 + i * 0.12), skin: Skin.brick, map: FINE_STROKES });
  body.box(0, 0.24, 0, 1.3, 0.12, 3.6, fine("#161b26"), "");
  body.turnedBox(0.3, 0.93, 1.5, 1.1, 0.03, 0.8, 0.2, fine("#5a4038"));
  return body;
}

/** The nose of a small delivery van that stands backed against the house; `long` metres of it, along z. */
export function van(paint: string, seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const [coat, dark, chrome, glass] = [{ color: hex(paint) }, fine("#151c28"), fine("#93a3a8"), fine("#1b3440")] as const;
  const side: [number, number][] = [[-1.05, 0.34], [0.9, 0.34], [1.03, 0.5], [1.04, 0.98], [0.72, 1.72], [0.42, 1.98], [-1.05, 2.02]];
  const half = (y: number): number => 0.84 - 0.09 * Math.max(0, (y - 1) / 1);
  const at = (s: number, [z, y]: readonly [number, number]): Vec3 => [s * half(y), y, z];
  for (let i = 0; i < side.length; i++) {
    const [a, b] = [side[i]!, side[(i + 1) % side.length]!];
    mesh.quad(at(1, a), at(1, b), at(-1, b), at(-1, a), { ...coat, id: 70 + i });
  }
  for (const s of [1, -1] as const) for (let i = 1; i + 1 < side.length; i++) {
    const [a, b, c] = [at(s, side[0]!), at(s, side[i]!), at(s, side[i + 1]!)];
    const n: Vec3 = [s, 0.06, 0];
    if (s > 0) mesh.tri(a, c, b, n, n, n, { ...coat, id: 78 });
    else mesh.tri(a, b, c, n, n, n, { ...coat, id: 79 });
  }
  // The windscreen follows the slope of the nose.
  const slope = (s: number, y: number, out: number): Vec3 => [s, y, 1.04 - ((y - 0.98) / 0.74) * 0.32 + out];
  mesh.quad(slope(-0.66, 1.06, 0.012), slope(0.66, 1.06, 0.012), slope(0.6, 1.66, 0.012), slope(-0.6, 1.66, 0.012), glass);
  mesh.bar(slope(0, 1.06, 0.02), slope(0, 1.66, 0.02), 0.014, dark, 4);
  for (const s of [-0.3, 0.32]) mesh.bar(slope(s, 1.07, 0.03), slope(s + 0.3, 1.32, 0.03), 0.01, dark, 3);
  mesh.box(0, 0.36, 1.03, 1.62, 0.16, 0.12, chrome, "");
  mesh.box(0, 0.62, 1.035, 0.7, 0.2, 0.03, dark, "");
  for (let i = 0; i < 4; i++) mesh.box(0, 0.64 + i * 0.045, 1.055, 0.66, 0.014, 0.02, chrome, "");
  mesh.box(0, 0.40, 1.095, 0.42, 0.1, 0.012, fine("#cfd8d4"), "");
  for (const s of [-1, 1] as const) {
    mesh.lathe(s * 0.58, 0.62, 1.0, [[0.12, 0], [0.12, 0.16], [0, 0.16]], fine("#223038"), 8);
    mesh.box(s * 0.58, 0.63, 1.04, 0.24, 0.19, 0.03, fine("#b9c6c2"), "");
    mesh.box(s * 0.76, 0.65, 1.03, 0.09, 0.14, 0.04, fine("#a86a34"), "");
    // Door, its window and handle, a rubbing strip, a mirror.
    mesh.box(s * 0.80, 1.05, 0.36, 0.05, 0.56, 0.6, glass, "");
    for (const z of [0.72, -0.08]) mesh.box(s * 0.842, 0.45, z, 0.012, 1.2, 0.018, dark, "");
    mesh.box(s * 0.845, 0.92, 0.04, 0.025, 0.035, 0.13, chrome, "");
    mesh.box(s * 0.846, 0.56, -0.15, 0.016, 0.06, 1.7, { color: scale(hex(paint), 0.5), map: FINE_STROKES }, "");
    mesh.box(s * 0.93, 1.12, 0.74, 0.14, 0.2, 0.06, dark, "");
    mesh.bar([s * 0.6, 0.31, 0.5], [s * 0.83, 0.31, 0.5], 0.31, fine("#141a24"), 14);
    mesh.bar([s * 0.82, 0.31, 0.5], [s * 0.845, 0.31, 0.5], 0.17, fine("#7c8c90"), 10);
    mesh.box(s * 0.838, 0.34, 0.5, 0.012, 0.36, 0.74, fine("#0e1420"), "");
  }
  // On the roof whatever the last round was to bring.
  const next = random(seed);
  for (const x of [-0.6, 0.6]) mesh.bar([x, 2.1, -1], [x, 2.1, 0.35], 0.018, chrome, 4);
  for (const z of [-0.9, -0.3, 0.3]) mesh.bar([-0.6, 2.1, z], [0.6, 2.1, z], 0.014, chrome, 4);
  if (seed % 2) for (let i = 0; i < 5; i++) mesh.box(-0.38 + (i % 3) * 0.38, 2.1 + Math.floor(i / 3) * 0.26, -0.7 + (i % 2) * 0.5, 0.36, 0.25, 0.42, { color: scale(hex("#7d5c3c"), 0.7 + next() * 0.6), skin: Skin.wood, map: FINE_STROKES }, "");
  else {
    mesh.bar([-0.55, 2.24, -0.75], [0.55, 2.24, -0.75], 0.15, fine("#6e3f38"), 9);
    mesh.bar([-0.55, 2.24, -0.4], [0.55, 2.24, -0.4], 0.14, fine("#4f6a62"), 9);
  }
  return mesh;
}

/** Slatted boxes in a pile, `w` by `d` and as high as a man's chest. */
export function crates(seed: number, w = 1.5, d = 1.3, high = 1.2): PaintMesh {
  const mesh = new PaintMesh();
  const next = random(seed * 7 + 3);
  const goods = [["#b8672b", 0.075], ["#8f3a34", 0.07], ["#6f8a42", 0.06]] as const;
  const crate = (x: number, y: number, z: number, long: number, wide: number, tall: number, turn: number, full: number): void => {
    const tone = blend(hex("#7a5638"), hex("#5c4a3c"), next());
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (px: number, py: number, pz: number): Vec3 => [x + px * c + pz * s, y + py, z - px * s + pz * c];
    const board = (px: number, py: number, pz: number, bw: number, bh: number, bd: number): void => {
      const [ax, ay, az] = at(px, py, pz);
      mesh.turnedBox(ax, ay, az, bw, bh, bd, turn, { color: scale(tone, 0.78 + next() * 0.45), map: LONG_STROKES });
    };
    board(0, 0.01, 0, long - 0.02, 0.03, wide - 0.02);
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      const h = 0.03 + (i * (tall - 0.02)) / 3;
      board(0, h, side * (wide / 2 - 0.012), long, tall / 3 - 0.035, 0.024);
      board(side * (long / 2 - 0.012), h, 0, 0.024, tall / 3 - 0.035, wide - 0.05);
    }
    for (const px of [-1, 1]) for (const pz of [-1, 1]) board(px * (long / 2 - 0.05), 0, pz * (wide / 2 - 0.05), 0.05, tall, 0.05);
    if (full < 0) return;
    const [color, r] = goods[full % 3]!;
    for (let i = 0; i < 20; i++) {
      const [px, py, pz] = at((next() - 0.5) * (long - 0.2), tall - 0.13 + next() * 0.07, (next() - 0.5) * (wide - 0.2));
      mesh.lathe(px, py, pz, [[0, 0], [r, r * 0.6], [r, r * 1.3], [0, r * 1.9]], fine(scale(hex(color), 0.7 + next() * 0.6)), 6);
    }
  };
  const tall = high / 3;
  for (const [i, x] of [-w / 4, w / 4].entries()) for (const [k, z] of [-d / 4, d / 4].entries()) {
    const levels = [3, 2, 2, 3][(i * 2 + k + seed) % 4]!;
    for (let n = 0; n < levels; n++) crate(x + (next() - 0.5) * 0.05, n * tall, z + (next() - 0.5) * 0.05, w / 2 - 0.03, d / 2 - 0.03, tall - 0.01, (next() - 0.5) * 0.09, n === levels - 1 ? (i + k + seed) % 4 - 1 : -1);
  }
  return mesh;
}

/** A dry fountain: eight sides, two bowls, and leaves where the water was. */
export function fountain(): PaintMesh {
  const mesh = new PaintMesh();
  const stone: Look = { color: hex("#76898a"), skin: Skin.stone, map: FINE_STROKES };
  const pale: Look = { ...stone, color: hex("#93a5a2") };
  const dark: Look = { ...stone, color: hex("#46585c") };
  mesh.lathe(0, 0, 0, [[2.3, 0], [2.3, 0.14], [2.2, 0.2], [2.12, 0.26], [2.12, 0.56]], stone, 8);
  mesh.lathe(0, 0.56, 0, [[2.12, 0], [2.3, 0.05], [2.3, 0.17], [2.22, 0.19], [1.84, 0.19], [1.8, 0.16]], pale, 8);
  mesh.lathe(0, 0.16, 0, [[1.8, 0.56], [1.76, 0]], dark, 8);
  mesh.lathe(0, 0.14, 0, [[1.8, 0], [0, 0.02]], { ...dark, color: hex("#39494c") }, 8);
  // Panels between ribs on each side, some with a broken edge.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const r = 2.12 * Math.cos(Math.PI / 8);
    mesh.turnedBox(Math.cos(a) * r, 0.27, Math.sin(a) * r, 1.05, 0.26, 0.05, Math.PI / 2 - a, i % 3 ? pale : dark);
    const b = (i / 8) * Math.PI * 2;
    mesh.turnedBox(Math.cos(b) * 2.1, 0.16, Math.sin(b) * 2.1, 0.2, 0.42, 0.16, Math.PI / 2 - b, pale);
  }
  mesh.lathe(0, 0.15, 0, [[0.6, 0], [0.6, 0.12], [0.5, 0.2], [0.34, 0.3], [0.28, 0.9], [0.36, 1.05], [0.3, 1.12]], stone, 10);
  mesh.lathe(0, 1.24, 0, [[0.26, 0], [0.62, 0.12], [1.0, 0.27], [1.04, 0.36], [0.96, 0.37], [0.6, 0.24], [0, 0.2]], pale, 14);
  mesh.lathe(0, 1.44, 0, [[0.2, 0], [0.16, 0.45], [0.22, 0.56], [0.14, 0.6]], stone, 9);
  mesh.lathe(0, 2.0, 0, [[0.12, 0], [0.36, 0.1], [0.52, 0.2], [0.48, 0.24], [0.2, 0.16], [0, 0.14]], pale, 12);
  mesh.lathe(0, 2.14, 0, [[0.09, 0], [0.13, 0.12], [0.2, 0.24], [0.17, 0.4], [0.05, 0.56], [0, 0.66]], stone, 9);
  // Where it ran, it left its trace.
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3;
    mesh.bar([Math.cos(a) * 1.045, 1.6, Math.sin(a) * 1.045], [Math.cos(a) * 1.02, 1.46, Math.sin(a) * 1.02], 0.045, fine("#2f5a52"), 4);
  }
  const next = random(5);
  for (let i = 0; i < 46; i++) {
    const [a, r, t] = [next() * 6.28, 0.7 + next() * 1, next() * 3];
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const [u, v] = [Math.cos(t) * 0.09, Math.sin(t) * 0.09];
    mesh.quad([x - u, 0.185 + next() * 0.05, z - v], [x + v * 0.6, 0.2, z - u * 0.6], [x + u, 0.19 + next() * 0.06, z + v], [x - v * 0.6, 0.2, z + u * 0.6], fine(["#7a5a34", "#5c4030", "#8a7440"][i % 3]!), [0, 1, 0]);
  }
  return mesh;
}

/** A marble table on its side: its top with rounded corners towards the danger, the cast foot towards him. */
export function table(seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const marble: Look = { color: hex(["#a9b4ae", "#b3aa9a", "#9fb0b0", "#b0a89c"][seed % 4]!), skin: Skin.stone, map: FINE_STROKES, id: 60 };
  const brass: Look = { ...fine("#b58a48"), id: 61 };
  const under: Look = { ...fine("#80603f"), id: 62 };
  const [w, h, r] = [0.79, 0.565, 0.3];
  const rim: [number, number][] = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sy, turn]) => Array.from({ length: 5 }, (_, i): [number, number] => {
    const a = ((turn! + i / 4) * Math.PI) / 2;
    return [sx! * (w - r) + Math.cos(a) * r, 0.575 + sy! * (h - r) + Math.sin(a) * r];
  }));
  const at = ([x, y]: readonly [number, number], z: number): Vec3 => [x, y, z];
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length]!;
    mesh.quad(at(a, 0.02), at(b, 0.02), at(b, -0.055), at(a, -0.055), brass);
    mesh.tri([0, 0.575, 0.02], at(a, 0.02), at(b, 0.02), [0, 0, 1], [0, 0, 1], [0, 0, 1], { ...under, color: scale(under.color, 0.45) });
    mesh.tri([0, 0.575, -0.05], at(b, -0.05), at(a, -0.05), [0, 0, -1], [0, 0, -1], [0, 0, -1], marble);
    mesh.quad(at(a, -0.062), at(b, -0.062), at([b[0] * 0.965, 0.575 + (b[1] - 0.575) * 0.95], -0.062), at([a[0] * 0.965, 0.575 + (a[1] - 0.575) * 0.95], -0.062), brass, [0, 0, -1]);
    mesh.twoSided(at(a, -0.055), at(b, -0.055), at(b, -0.062), at(a, -0.062), brass);
  });
  const next = random(seed * 131 + 7);
  // Below, boards carry the stone; they end where its corners are rounded.
  const half = (y: number): number => {
    const over = Math.max(0, Math.abs(y - 0.575) - (h - r));
    return w - r + Math.sqrt(Math.max(0, r * r - over * over)) - 0.05;
  };
  const boards = 7;
  for (let i = 0; i < boards; i++) {
    const [y0, y1] = [0.575 - h + 0.04 + ((2 * h - 0.08) * i) / boards + 0.008, 0.575 - h + 0.04 + ((2 * h - 0.08) * (i + 1)) / boards - 0.008];
    const cut = i % 2 ? 0.25 : -0.2;
    for (const [k0, k1] of [[-1, cut - 0.012], [cut + 0.012, 1]] as const) {
      const [p, q] = [half(y0), half(y1)];
      mesh.quad([k0 * p, y0, 0.026], [k1 * p, y0, 0.026], [k1 * q, y1, 0.026], [k0 * q, y1, 0.026], { ...under, color: scale(under.color, 0.72 + next() * 0.55), id: 110 + i * 2 + (k0 < 0 ? 0 : 1) }, [0, 0, 1]);
    }
  }
  // In front the marble has veins, a green border, and squares let into it: somebody has always played here.
  const front = (x0: number, x1: number, y0: number, y1: number, z: number, one: Look): void => mesh.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], one, [0, 0, -1]);
  for (let i = 0; i < 9; i++) {
    let [x, y, turn] = [(next() - 0.5) * 1.1, 0.2 + next() * 0.7, next() * 6.28];
    const vein: Look = { ...fine(i % 3 ? "#7f8d8b" : "#d9ddd2"), id: 130 };
    for (let k = 0; k < 6; k++) {
      const [x1, y1] = [x + Math.cos(turn) * 0.11, y + Math.sin(turn) * 0.11];
      if (Math.abs(y1 - 0.575) > h - 0.08 || Math.abs(x1) > half(y1) - 0.04) break;
      const [px, py, t] = [-Math.sin(turn), Math.cos(turn), 0.009 - k * 0.001];
      mesh.twoSided([x - px * t, y - py * t, -0.0525], [x1 - px * t, y1 - py * t, -0.0525], [x1 + px * t, y1 + py * t, -0.0525], [x + px * t, y + py * t, -0.0525], vein);
      [x, y, turn] = [x1, y1, turn + (next() - 0.5) * 1.1];
    }
  }
  const [square, green, dark, light]: readonly [number, Look, Look, Look] = [0.082, { ...fine("#3f6b5c"), id: 131 }, { ...fine("#3a4a4c"), id: 132 }, { ...fine("#d8d2ba"), id: 133 }];
  const side = square * 4;
  front(-side - 0.05, side + 0.05, 0.575 - side - 0.05, 0.575 + side + 0.05, -0.054, green);
  front(-side - 0.018, side + 0.018, 0.575 - side - 0.018, 0.575 + side + 0.018, -0.0552, brass);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) front(-side + i * square, -side + (i + 1) * square, 0.575 - side + k * square, 0.575 - side + (k + 1) * square, -0.0565, (i + k) % 2 ? dark : light);
  // The foot is cast: a plate with bolts, a turned stem with a collar, and four legs that curl out to a claw.
  const iron: Look = { ...IRON, color: hex("#3f5c64"), id: 90 };
  const lit: Look = { ...IRON, color: hex("#64858a"), id: 91 };
  const hoop = (radius: number, z: number, t: number, one: Look, n = 14): void => {
    for (let i = 0; i < n; i++) {
      const p = (k: number): Vec3 => [Math.cos((k / n) * Math.PI * 2) * radius, 0.575 + Math.sin((k / n) * Math.PI * 2) * radius, z];
      mesh.bar(p(i), p(i + 1), t, one, 5);
    }
  };
  mesh.bar([0, 0.575, 0.026], [0, 0.575, 0.055], 0.2, iron, 14);
  hoop(0.2, 0.05, 0.016, lit);
  for (let i = 0; i < 6; i++) {
    const [x, y] = [Math.cos(i * 1.047) * 0.15, 0.575 + Math.sin(i * 1.047) * 0.15];
    mesh.bar([x, y, 0.055], [x, y, 0.072], 0.018, lit, 6);
  }
  for (const [z0, z1, t] of [[0.05, 0.11, 0.075], [0.11, 0.34, 0.043], [0.17, 0.2, 0.068], [0.2, 0.225, 0.082], [0.225, 0.25, 0.062], [0.33, 0.41, 0.07]] as const) mesh.bar([0, 0.575, z0], [0, 0.575, z1], t, z1 - z0 < 0.03 ? lit : iron, 10);
  for (const [x, y] of [[-0.31, 0.31], [0.31, 0.31], [-0.31, 0.84], [0.31, 0.84]] as const) {
    const leg = (k: number, z: number): Vec3 => [x * k, 0.575 + (y - 0.575) * k, z];
    mesh.wire([leg(0.1, 0.36), leg(0.4, 0.27), leg(0.72, 0.31), leg(0.95, 0.42), leg(1.08, 0.45)], 0.034, iron, 7);
    mesh.wire([leg(0.3, 0.31), leg(0.46, 0.39), leg(0.6, 0.36), leg(0.52, 0.31)], 0.015, lit, 5);
    mesh.bar(leg(1.02, 0.43), leg(1.12, 0.47), 0.05, lit, 8);
  }
  return mesh;
}

/** One leaf of an iron gate, hung at the origin and `wide` metres along +x. */
export function gateLeaf(wide: number, high: number): PaintMesh {
  const mesh = new PaintMesh();
  const iron: Look = { color: hex("#31505a"), map: FINE_STROKES, id: 100 };
  const light: Look = { color: hex("#4f7478"), map: FINE_STROKES, id: 101 };
  const top = (x: number): number => high - 0.32 + 0.3 * Math.sin((x / wide) * Math.PI * 0.5);
  for (const x of [0.04, wide - 0.04]) mesh.bar([x, 0.05, 0], [x, top(x), 0], 0.042, iron, 6);
  for (const y of [0.16, 1.02, 1.12]) mesh.bar([0.04, y, 0], [wide - 0.04, y, 0], 0.028, iron, 5);
  const count = Math.round(wide / 0.17);
  for (let i = 0; i < count; i++) {
    const [a, b] = [(i / count) * wide, ((i + 1) / count) * wide];
    mesh.bar([Math.max(0.04, a), top(a) - 0.12, 0], [Math.min(wide - 0.04, b), top(b) - 0.12, 0], 0.028, iron, 5);
    if (i === 0) continue;
    mesh.bar([a, 0.16, 0], [a, top(a), 0], 0.016, i % 2 ? iron : light, 4);
    mesh.lathe(a, top(a), 0, [[0.016, 0], [0.036, 0.05], [0, 0.17]], light, 5);
  }
  // Scrolls between the rails, and sheet iron below that children have kicked in.
  for (let i = 0; i < Math.floor(wide / 0.5); i++) {
    const x = 0.28 + i * 0.5;
    mesh.wire(Array.from({ length: 9 }, (_, k): Vec3 => [x + Math.cos(k * 0.8) * (0.17 - k * 0.013), 0.6 + Math.sin(k * 0.8) * (0.3 - k * 0.024), 0.02]), 0.012, light, 3);
  }
  mesh.box(wide / 2, 0.16, 0, wide - 0.14, 0.42, 0.02, { color: hex("#274049"), map: FINE_STROKES }, "");
  mesh.box(wide - 0.1, 1.0, 0.04, 0.1, 0.18, 0.05, fine("#8a6636"), "");
  return mesh;
}

/** A tin of paint on its handle, full to the brim and running over. The band around it is what one shoots at. */
export function bucket(paint: string): PaintMesh {
  const mesh = new PaintMesh();
  const tin: Look = fine("#8fa0a2");
  const wet: Look = { ...fine(paint, 0.35), id: 110 };
  mesh.lathe(0, -0.3, 0, [[0, 0], [0.235, 0], [0.25, 0.03], [0.285, 0.5]], tin, 14);
  mesh.lathe(0, 0.18, 0, [[0.285, 0], [0.31, 0.02], [0.31, 0.05], [0.28, 0.06]], tin, 14);
  mesh.lathe(0, 0.2, 0, [[0.28, 0], [0.12, 0.035], [0, 0.04]], wet, 14);
  mesh.lathe(0, -0.11, 0, [[0.268, 0], [0.29, 0.01], [0.3, 0.14], [0.28, 0.155]], { ...fine("#ffb02e", 1.7), id: 111 }, 14);
  const next = random(paint.charCodeAt(2));
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72 + next() * 0.3;
    const long = 0.12 + next() * 0.42;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    mesh.bar([x * 0.3, 0.22, z * 0.3], [x * 0.285, 0.22 - long, z * 0.285], 0.026, wet, 5);
    mesh.lathe(x * 0.287, 0.2 - long, z * 0.287, [[0, 0], [0.036, 0.03], [0.02, 0.09]], wet, 6);
  }
  mesh.wire(Array.from({ length: 9 }, (_, i): Vec3 => [Math.cos((i / 8) * Math.PI) * 0.3, 0.2 + Math.sin((i / 8) * Math.PI) * 0.42, 0]), 0.014, fine("#5d6d70"), 4);
  mesh.bar([-0.07, 0.62, 0], [0.07, 0.62, 0], 0.024, fine("#5a4030"), 5);
  return mesh;
}
export { lantern };
