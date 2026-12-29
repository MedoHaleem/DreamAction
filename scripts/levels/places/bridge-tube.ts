import { BENCHES, COLUMNS, DEEP, DOOR, KIOSK, NICHE, NICHES, PAINTED, STAIR_DOWN, STOP, TUBE } from "../../../src/levels/places/bridge-tram";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { girder, P, patch, strut, type Stuff, stuffOf, wetOf } from "./bridge-iron";
import { cageLamp, courses, face, pipe, steps } from "./bridge-parts";
import type { Site } from "./bridge-road";

/** Below the river: the stair beside the hut, the stop where nobody comes any more, and the tube, all in green glazed tiles. */

export const TILE = { green: hex("#2c655c"), dark: hex("#1d4642"), pale: hex("#a5a588"), ember: hex("#9a4a32") } as const;
/** Green tiles with a pale band at the height of his breast; the lowest rows are black with wet. */
export function tiling(mesh: PaintMesh, a: readonly [number, number], b: readonly [number, number], low: number, high: number, from: readonly [number, number], seed: number, foot = low, holes: Parameters<typeof courses>[8] = []): void {
  const next = random(seed * 7 + 3);
  const tall = 0.3;
  const step = (high - low) / Math.max(1, Math.round((high - low) / tall));
  courses(mesh, a, b, low, high, from, (row) => {
    const y = low + (row + 0.5) * step - foot;
    const band = Math.abs(y - 1.4) < step / 2;
    const color = band ? TILE.pale : y < 0.45 ? TILE.dark : blend(TILE.green, TILE.dark, next() * 0.5);
    return { color: scale(color, 0.8 + next() * 0.4), id: mesh.freshId(), map: FINE_STROKES };
  }, { wide: 0.62, tall, joint: 0.022, seed, lost: 0.035 }, holes);
}
/** A floor of stone tiles in two tones, some of them under water. */
export function flags(mesh: PaintMesh, x0: number, x1: number, z0: number, z1: number, y: number, size: number, tones: readonly [Look["color"], Look["color"]], seed: number): void {
  const next = random(seed * 13 + 1);
  const [n, m] = [Math.max(1, Math.round((x1 - x0) / size)), Math.max(1, Math.round((z1 - z0) / size))];
  mesh.quad([x0, y - 0.01, z1], [x1, y - 0.01, z1], [x1, y - 0.01, z0], [x0, y - 0.01, z0], { color: hex("#16272a"), map: FINE_STROKES, id: mesh.freshId() }, [0, 1, 0]);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, b, c, d] = [x0 + ((x1 - x0) * i) / n + 0.012, x0 + ((x1 - x0) * (i + 1)) / n - 0.012, z0 + ((z1 - z0) * j) / m + 0.012, z0 + ((z1 - z0) * (j + 1)) / m - 0.012];
    mesh.quad([a, y + 0.004, d], [b, y + 0.004, d], [b, y + 0.004, c], [a, y + 0.004, c], { color: scale(tones[(i + j) % 2]!, 0.8 + next() * 0.4), skin: Skin.stone, id: mesh.freshId() }, [0, 1, 0]);
  }
}
/** Lamps of the stair, the stop and the tube: they go out together. */
export const TUBE_LAMPS: readonly Vec3[] = [
  [18.85, -0.1, 125], [21.95, -3.1, 132.4], [18.85, -5.6, 138.6], [20.4, DEEP + 3.05, 144], [16.4, DEEP + 3.05, 150], [23.4, DEEP + 3.05, 150.4], [29.6, DEEP + 3.05, 150],
  ...NICHES.flatMap((x): Vec3[] => [[x, DEEP + 1.5, TUBE.z0 - NICHE.deep + 0.3], [x, DEEP + 1.5, TUBE.z1 + NICHE.deep - 0.3]]), [40, DEEP + 3.02, 150], [47.4, DEEP + 3.02, 150], [54.6, DEEP + 2.75, 150],
];
export const tubeLampMesh = (lit: boolean): PaintMesh => {
  const mesh = new PaintMesh();
  cageLamp(mesh, 0, -0.18, 0, 0.36, stuffOf(mesh).dark(1), lit ? 2.7 : 0);
  return mesh;
};
const down = (z: number): number => (DEEP * (z - STAIR_DOWN.z0)) / (STAIR_DOWN.z1 - STAIR_DOWN.z0);

/** Walls of a stair that sinks along z or x, piece by piece, its ceiling in steps, and a parapet above. */
export function shaft({ mesh, stuff }: Site, along: "x" | "z", [top, bottom]: readonly [number, number], [side0, side1]: readonly [number, number], opens: number, seed: number): void {
  const way = Math.sign(bottom - top);
  const long = Math.abs(bottom - top);
  const y = (d: number): number => (DEEP * d) / long;
  const at = (d: number, side: number): readonly [number, number] => (along === "z" ? [side, top + way * d] : [top + way * d, side]);
  const middle = (side0 + side1) / 2;
  // Counted from the mouth, so that the parapet ends where the roof begins, and each piece lies under one step of the ceiling.
  const before = Math.ceil(opens / 1.75);
  const cuts = Array.from({ length: before + Math.ceil((long - opens) / 1.75) + 1 }, (_, i) => Math.min(long, Math.max(0, opens + (i - before) * 1.75)));
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b] = [cuts[i]!, cuts[i + 1]!];
    if (b - a < 0.1) continue;
    const isOpen = b <= opens + 0.01;
    const roof = y(opens + Math.floor((a - opens + 0.01) / 3.5) * 3.5) + 2.9;
    const [low, high] = [y(b) - 0.25, isOpen ? 0.98 : roof];
    for (const side of [side0, side1]) tiling(mesh, at(a, side), at(b, side), low, high, at((a + b) / 2, middle), seed + i, (y(a) + y(b)) / 2);
    if (!isOpen) continue;
    // Pale stone on the parapet, and its rough side to the river. Its last piece reaches a little into the stone of the roof.
    const end = b > opens - 0.01 ? b + 0.08 : b;
    for (const [side, e] of [[side0, -1], [side1, 1]] as const) {
      const [p, q] = [at(a, side + e * 0.17), at(end, side + e * 0.17)];
      strut(mesh, [p[0], 1.04, p[1]], [q[0], 1.04, q[1]], 0.44, 0.14, stuff.stoneLit(i));
      strut(mesh, [p[0], -1.2, p[1]], [q[0], -1.2, q[1]], 0.26, 4.3, stuff.stoneDark(i));
    }
  }
  const point = (d: number, h: number, side: number): Vec3 => { const [x, z] = at(d, side); return [x, h, z]; };
  for (let d = opens; d < long - 0.1; d += 3.5) {
    const h = y(d) + 2.9;
    const end = Math.min(long, d + 3.5);
    const under = point((d + end) / 2, h - 2, middle);
    face(mesh, point(d, h, side0), point(end, h, side0), point(end, h, side1), point(d, h, side1), { color: hex("#25423f"), map: FINE_STROKES, id: mesh.freshId() }, under);
    // The front of each step of the ceiling, with a worn edge of iron.
    const front = d === opens ? 1.1 : y(d - 3.5) + 2.9;
    face(mesh, point(d, h, side0), point(d, h, side1), point(d, front, side1), point(d, front, side0), stuff.stoneDark(Math.round(d)), point(d - 3, h, middle));
    strut(mesh, point(d + 0.04, h + 0.05, side0), point(d + 0.04, h + 0.05, side1), 0.14, 0.16, stuff.rust(Math.round(d)));
  }
  // The roof over its mouth, as one sees it from above.
  const [p, q] = [point(opens, 1.1, side0 - 0.35), point(opens + 3.5, 1.1, side1 + 0.35)];
  mesh.box((p[0] + q[0]) / 2, 0.86, (p[2] + q[2]) / 2, Math.abs(p[0] - q[0]), 0.26, Math.abs(p[2] - q[2]), stuff.stoneLit(2), "");
  // Its sides go down into the river. Across the stair there is stone only behind, above the ceiling: he walks through below.
  const [front, behind] = along === "z" ? (way > 0 ? "ns" : "sn") : way > 0 ? "we" : "ew";
  const over = y(opens + 3.5) + 2.9;
  const [cx, cz, w, d] = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, Math.abs(p[0] - q[0]) - 0.05, Math.abs(p[2] - q[2]) - 0.05];
  mesh.box(cx, -3.4, cz, w, 4.3, d, stuff.stoneDark(2), `tb${front}${behind}`);
  mesh.box(cx, over, cz, w, 0.9 - over, d, stuff.stoneDark(2), `tb${front}${along === "z" ? "we" : "ns"}`);
  for (const side of [side0 + 0.1, side1 - 0.1]) mesh.wire([point(0.2, y(0.2) + 0.95, side), point(long - 0.2, y(long - 0.2) + 0.95, side)], 0.035, { color: hex("#a07a3a"), map: FINE_STROKES, id: mesh.freshId() }, 6);
}

function stair(site: Site): void {
  const { mesh, stuff } = site;
  const { x0, x1, z0, z1 } = STAIR_DOWN;
  steps(mesh, stuff.stone, "z", [z0, z1], [x0, x1], [0, DEEP], 50);
  shaft(site, "z", [z0, z1], [x0, x1], 129 - z0, 5);
  // A runnel of rain goes down with him.
  for (let i = 0; i < 26; i++) patch(mesh, x0 + 0.5 + Math.sin(i * 2.1) * 0.2, down(z0 + i * 0.84 + 0.3) + 0.06, z0 + i * 0.84 + 0.3, 0.5, 0.36, { color: P.puddle, id: 78, map: FINE_STROKES }, i + 900);
  // The sign over the mouth: a wheel of light with a tram's number that is none.
  strut(mesh, [x0 - 0.2, 0.9, z0 + 8.4], [x0 - 0.2, 3.3, z0 + 8.4], 0.09, 0.09, stuff.iron(1));
  strut(mesh, [x0 - 0.2, 3.2, z0 + 8.4], [x0 + 1.4, 3.2, z0 + 8.4], 0.07, 0.08, stuff.iron(1));
  mesh.box(x0 + 0.85, 2.35, z0 + 8.4, 1.2, 0.72, 0.1, { color: TILE.ember, map: FINE_STROKES, id: mesh.freshId() }, "");
  for (const [dx, w, h, y] of [[-0.3, 0.09, 0.44, 2.49], [-0.12, 0.3, 0.09, 2.49], [0.2, 0.09, 0.44, 2.49], [0.38, 0.09, 0.44, 2.49], [0.29, 0.2, 0.08, 2.67]] as const) mesh.box(x0 + 0.85 - dx, y, z0 + 8.34, w, h, 0.03, { color: P.lampHot, glow: 2, map: FINE_STROKES, id: mesh.freshId() }, "");
  site.halos.push({ at: [x0 + 0.85, 2.7, z0 + 8.2], size: 0.8 });
  site.lamps.push(glim(x0 + 0.9, 2.6, z0 + 7, "#ffa860", 1.2, 8));
}

function stop(site: Site): void {
  const { mesh, stuff } = site;
  const { x0, x1, z0, z1, high } = STOP;
  const roof = DEEP + high;
  const middle: readonly [number, number] = [(x0 + x1) / 2, (z0 + z1) / 2];
  flags(mesh, x0, x1, z0, z1, DEEP, 0.75, [hex("#6d7f74"), hex("#3f5b57")], 3);
  tiling(mesh, [x0, z0], [x0, z1], DEEP, roof, middle, 31);
  tiling(mesh, [x0, z1], [x1, z1], DEEP, roof, middle, 32, DEEP, [{ from: 4.4, to: 13.6, low: DEEP + 0.55, high: DEEP + 3.05 }]);
  tiling(mesh, [x0, z0], [STAIR_DOWN.x0, z0], DEEP, roof, middle, 33);
  tiling(mesh, [STAIR_DOWN.x1, z0], [x1, z0], DEEP, roof, middle, 34);
  tiling(mesh, [STAIR_DOWN.x0, z0], [STAIR_DOWN.x1, z0], DEEP + 2.9, DEEP + 4.5, middle, 35, DEEP);
  tiling(mesh, [x1, z0], [x1, TUBE.z0], DEEP, roof, middle, 36);
  tiling(mesh, [x1, TUBE.z1], [x1, z1], DEEP, roof, middle, 37);
  mesh.quad([x0, roof, z0], [x1, roof, z0], [x1, roof, z1], [x0, roof, z1], { color: hex("#2a4744"), map: FINE_STROKES, id: mesh.freshId() }, [0, -1, 0]);
  for (let x = x0 + 1.8; x < x1; x += 3.6) girder(mesh, [x, roof - 0.16, z0], [x, roof - 0.16, z1], 0.3, 0.32, stuff.rust, x);
  for (const z of [147.2, 152.6]) girder(mesh, [x0, roof - 0.34, z], [x1, roof - 0.34, z], 0.24, 0.3, stuff.iron, z);
  // A picture of tiles on the wall: the tram that used to come, with people in its windows.
  mural(mesh, 18.4, 27.6, z1 - 0.02);
  for (const { x, z } of COLUMNS) {
    mesh.lathe(x, DEEP, z, [[0.5, 0], [0.5, 0.18], [0.38, 0.3], [0.36, 2.9], [0.5, 3.2], [0.62, 3.5]], { color: TILE.dark, map: FINE_STROKES, id: mesh.freshId() }, 12);
    for (const h of [0.5, 1.35, 1.5, 2.6]) mesh.lathe(x, DEEP + h, z, [[0.37, 0], [0.41, 0.03], [0.41, 0.1], [0.37, 0.13]], { color: h === 1.35 || h === 1.5 ? TILE.pale : TILE.green, map: FINE_STROKES, id: mesh.freshId() }, 12);
  }
  BENCHES.forEach(({ x, z }, i) => {
    const [w, d] = i ? [0.62, 2.9] : [3.3, 0.62];
    for (let k = 0; k < 4; k++) mesh.box(i ? x - 0.24 + k * 0.16 : x, DEEP + 0.48, i ? z : z - 0.24 + k * 0.16, i ? 0.13 : w, 0.06, i ? d : 0.13, stuff.plank(k + i * 3), "");
    for (const e of [-1, 1]) mesh.box(i ? x : x + e * 1.3, DEEP, i ? z + e * 1.15 : z, i ? 0.56 : 0.1, 0.5, i ? 0.1 : 0.56, stuff.dark(1), "b");
    // What somebody left while waiting: a case, a hat, an umbrella.
    mesh.turnedBox(i ? x : x + 0.9, DEEP + 0.54, i ? z - 0.7 : z, 0.5, 0.34, 0.2, i ? 1.3 : 0.2, { color: hex("#7c5b3e"), map: FINE_STROKES, id: mesh.freshId() });
    mesh.lathe(i ? x : x - 0.5, DEEP + 0.54, i ? z + 0.6 : z, [[0.2, 0], [0.2, 0.02], [0.11, 0.03], [0.1, 0.14], [0, 0.16]], stuff.dark(3), 10);
  });
  kiosk(site);
  // Papers and tickets, on the floor as the wind left them.
  const next = random(9);
  for (let i = 0; i < 44; i++) mesh.turnedBox(x0 + 0.6 + next() * 16.4, DEEP + 0.012 + i * 0.0002, z0 + 0.6 + next() * 10.6, 0.16 + next() * 0.2, 0.004, 0.12 + next() * 0.14, next() * 3, { color: scale(P.cream, 0.75 + next() * 0.4), map: FINE_STROKES, id: mesh.freshId() });
}
function mural(mesh: PaintMesh, x0: number, x1: number, z: number): void {
  const [low, high] = [DEEP + 0.55, DEEP + 3.05];
  const [w, h] = [0.23, 0.208];
  const next = random(77);
  for (let i = 0; i < Math.round((x1 - x0) / w); i++) for (let j = 0; j < Math.round((high - low) / h); j++) {
    const [u, v] = [i / 40, j / 12];
    const body = u > 0.12 && u < 0.9 && v > 0.16 && v < 0.86;
    const window = body && v > 0.46 && v < 0.74 && (i - 5) % 6 > 0 && u > 0.14 && u < 0.87;
    const face_ = window && (i - 5) % 6 === 3 && v < 0.66;
    const wheel = v <= 0.16 && [8, 9, 11, 12, 27, 28, 30, 31].includes(i);
    const color = face_ ? hex(i % 4 ? "#7f8d84" : "#c98f5a") : window ? hex("#e0b45c") : body ? (v < 0.24 || v > 0.78 ? TILE.pale : TILE.ember) : wheel ? hex("#131d1f") : v < 0.1 ? hex("#55665f") : blend(hex("#22525c"), hex("#3f8580"), next());
    if (next() < 0.05) continue;
    const [a, b] = [x0 + i * w, low + j * h];
    face(mesh, [a + 0.01, b + 0.01, z], [a + w - 0.01, b + 0.01, z], [a + w - 0.01, b + h - 0.01, z], [a + 0.01, b + h - 0.01, z], { color: scale(color, 0.82 + next() * 0.3), map: FINE_STROKES, id: mesh.freshId() }, [a, b, z - 5]);
  }
}
function kiosk({ mesh, stuff, halos, lamps }: Site): void {
  const { x, z, hw, hd } = KIOSK;
  const paint: Look = { color: hex("#6b3f36"), map: FINE_STROKES, id: mesh.freshId() };
  mesh.box(x, DEEP, z, hw * 2, 1.05, hd * 2, paint, "b");
  mesh.box(x, DEEP + 1.95, z, hw * 2, 0.6, hd * 2, paint, "b");
  mesh.box(x, DEEP + 2.55, z, hw * 2 + 0.4, 0.1, hd * 2 + 0.4, stuff.dark(1), "");
  mesh.box(x, DEEP + 1.05, z, hw * 2 - 0.3, 0.9, hd * 2 - 0.3, { color: P.window, glow: 1.4, map: FINE_STROKES, id: mesh.freshId() }, "tb");
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) mesh.box(x + sx * (hw - 0.07), DEEP, z + sz * (hd - 0.07), 0.14, 2.6, 0.14, stuff.plank(1), "b");
  mesh.box(x - hw - 0.14, DEEP + 1, z, 0.34, 0.06, hd * 2, stuff.plank(3), "");
  // Newspapers of a day that has not come yet, on a string.
  for (let i = 0; i < 4; i++) mesh.box(x - hw - 0.03, DEEP + 1.98, z - 0.75 + i * 0.5, 0.02, 0.46, 0.34, { color: scale(P.cream, 0.8 + i * 0.07), map: FINE_STROKES, id: mesh.freshId() }, "");
  halos.push({ at: [x - hw, DEEP + 1.5, z], size: 0.7 });
  lamps.push(glim(x - hw - 0.4, DEEP + 1.6, z, "#ffb95e", 0.9, 5));
}

function tube(site: Site): void {
  const { mesh, stuff } = site;
  const { x0, x1, z0, z1, high, middle } = TUBE;
  const next = random(55);
  // Setts, two rails, and black water between them.
  flags(mesh, x0, x1 + 0.4, z0, z1, DEEP, 0.62, [hex("#4a5e5c"), hex("#3d504f")], 5);
  for (const z of [middle - 1.6, middle - 0.55, middle + 0.55, middle + 1.6]) mesh.box((22 + x1) / 2, DEEP + 0.004, z, x1 - 22, 0.022, 0.09, { color: hex("#9fb4b4"), map: FINE_STROKES, id: mesh.freshId() }, "b");
  for (let x = x0; x < x1; x += 1.15) for (const z of [middle - 1.08, middle + 1.08]) mesh.box(x, DEEP + 0.003, z, 0.3, 0.012, 1.3, stuff.plank(Math.round(x)), "b");
  const spring = DEEP + 2.35;
  const holes = NICHES.map((x) => ({ from: x - x0 - NICHE.hw, to: x - x0 + NICHE.hw, low: DEEP, high: spring }));
  for (const [z, seed] of [[z0, 41], [z1, 42]] as const) {
    tiling(mesh, [x0, z], [x1, z], DEEP, spring, [(x0 + x1) / 2, middle], seed, DEEP, holes);
    const e = z === z0 ? -1 : 1;
    for (const x of NICHES) {
      const back = z + e * NICHE.deep;
      tiling(mesh, [x - NICHE.hw, back], [x + NICHE.hw, back], DEEP, spring, [x, middle], seed + x);
      for (const s of [-1, 1]) tiling(mesh, [x + s * NICHE.hw, z], [x + s * NICHE.hw, back], DEEP, spring, [x, z + e * 0.7], seed + x + s, DEEP);
      flags(mesh, x - NICHE.hw, x + NICHE.hw, Math.min(z, back), Math.max(z, back), DEEP, 0.63, [hex("#8a8b72"), hex("#6d7b6c")], seed + x);
      face(mesh, [x - NICHE.hw, spring, z], [x + NICHE.hw, spring, z], [x + NICHE.hw, spring, back], [x - NICHE.hw, spring, back], { color: TILE.dark, map: FINE_STROKES, id: mesh.freshId() }, [x, DEEP, z]);
      // A frame of pale stone, so that he finds it when the lamps are out.
      for (const s of [-1, 1]) strut(mesh, [x + s * (NICHE.hw + 0.06), DEEP, z - e * 0.03], [x + s * (NICHE.hw + 0.06), spring, z - e * 0.03], 0.16, 0.14, stuff.stoneLit(x + s));
      strut(mesh, [x - NICHE.hw - 0.14, spring + 0.03, z - e * 0.03], [x + NICHE.hw + 0.14, spring + 0.03, z - e * 0.03], 0.14, 0.2, stuff.stoneLit(x));
      mesh.box(x, DEEP + 1.18, back - e * 0.14, 0.7, 0.06, 0.26, stuff.plank(2), "");
      for (const d of [-0.22, 0.24]) mesh.lathe(x + d, DEEP + 1.24, back - e * 0.14, [[0.045, 0], [0.04, 0.12 + Math.abs(d) * 0.3], [0, 0.14 + Math.abs(d) * 0.3]], { color: P.cream, map: FINE_STROKES, id: mesh.freshId() }, 6);
    }
  }
  // The vault, in rings of tiles, with a rib of iron over each niche and between them.
  const arc = (k: number): readonly [number, number] => { const a = Math.PI * k; return [middle - Math.cos(a) * 3, spring + Math.sin(a) * (DEEP + high - spring)]; };
  for (let x = x0; x < x1 - 0.1; x += 0.77) for (let k = 0; k < 10; k++) {
    const [[za, ya], [zb, yb]] = [arc(k / 10), arc((k + 1) / 10)];
    const end = Math.min(x1, x + 0.755);
    face(mesh, [x, ya, za], [end, ya, za], [end, yb, zb], [x, yb, zb], { color: scale(blend(TILE.green, TILE.dark, 0.25 + next() * 0.6), 0.8 + next() * 0.3), map: FINE_STROKES, id: mesh.freshId() }, [x, DEEP + 1, middle]);
  }
  for (let x = x0; x <= x1; x += 3.83) for (let k = 0; k < 10; k++) {
    const [[za, ya], [zb, yb]] = [arc(k / 10), arc((k + 1) / 10)];
    strut(mesh, [x, ya - 0.05, za], [x, yb - 0.05, zb], 0.24, 0.14, stuff.rust(k), [1, 0, 0], false);
  }
  // Where it opens into the stop.
  const gable = (x: number, eye: number, seed: number): void => {
    for (let k = 0; k < 10; k++) {
      const [[za, ya], [zb, yb]] = [arc(k / 10), arc((k + 1) / 10)];
      const top = eye < x ? DEEP + STOP.high : DEEP + high + 0.02;
      face(mesh, [x, ya, za], [x, yb, zb], [x, top, zb], [x, top, za], { color: scale(TILE.dark, 0.9 + (k % 3) * 0.1), map: FINE_STROKES, id: seed + k }, [eye, DEEP + 2, middle]);
    }
  };
  gable(x0, x0 - 5, 90);
  // Pipes and a cable along it, which lead on.
  for (const [z, y, r] of [[z0 + 0.12, 2.5, 0.09], [z0 + 0.1, 2.28, 0.05], [z1 - 0.12, 2.5, 0.09]] as const) pipe(mesh, [[x0, DEEP + y, z], [x1, DEEP + y, z]], [r, r], stuff.rust(r * 30), 7);
  end(site);
}
/** Three doors side by side; the damp has painted two of them. */
function end({ mesh, stuff }: Site): void {
  const { x, z0, z1 } = DOOR;
  const low = DEEP;
  const eye: readonly [number, number] = [x - 5, TUBE.middle];
  tiling(mesh, [x, TUBE.z0], [x, TUBE.z1], low, low + TUBE.high, eye, 61, low, [{ from: z0 - TUBE.z0, to: z1 - TUBE.z0, low, high: low + 2.5 }]);
  for (const s of [z0, z1]) face(mesh, [x, low, s], [x + 0.42, low, s], [x + 0.42, low + 2.5, s], [x, low + 2.5, s], stuff.stoneDark(1), [x + 0.2, low + 1, TUBE.middle]);
  face(mesh, [x, low + 2.5, z0], [x + 0.42, low + 2.5, z0], [x + 0.42, low + 2.5, z1], [x, low + 2.5, z1], stuff.stoneDark(2), [x, low, TUBE.middle]);
  const next = random(66);
  for (const z of PAINTED) {
    const damp = (y: number, dz: number, w: number, h: number, tone: number): void => mesh.box(x - 0.022, low + y, z + dz, 0.012, h, w, { color: scale(hex("#4c3428"), tone), map: FINE_STROKES, id: mesh.freshId() }, "");
    damp(0, 0, 1.44, 2.42, 0.8);
    for (const [y, dz] of [[0.2, -0.34], [0.2, 0.34], [1.3, -0.34], [1.3, 0.34]] as const) mesh.box(x - 0.034, low + y, z + dz, 0.012, 0.9, 0.52, { color: scale(hex("#5e4334"), 0.9 + next() * 0.3), map: FINE_STROKES, id: mesh.freshId() }, "");
    // It has run: no door has a lower edge like this.
    for (let i = 0; i < 9; i++) mesh.box(x - 0.03, low, z - 0.66 + i * 0.165, 0.012, 0.12 + next() * 0.5, 0.07, { color: hex("#33251f"), map: FINE_STROKES, id: mesh.freshId() }, "");
    mesh.lathe(x - 0.06, low + 1.16, z + 0.5, [[0, 0], [0.05, 0.03], [0, 0.08]], stuff.dark(1), 6);
  }
  for (const s of [-1, 1]) strut(mesh, [x - 0.05, low, TUBE.middle + s * 1.08], [x - 0.05, low + 2.6, TUBE.middle + s * 1.08], 0.16, 0.16, stuff.rust(1));
  strut(mesh, [x - 0.05, low + 2.58, TUBE.middle - 1.16], [x - 0.05, low + 2.58, TUBE.middle + 1.16], 0.16, 0.18, stuff.rust(2));
}
/** The third door, about its hinge, along +z. */
export const tubeDoorMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const stuff: Stuff = stuffOf(mesh);
  mesh.box(0, 0.02, 1, 0.12, 2.44, 1.94, stuff.iron(2), "");
  for (const y of [0.14, 1.15, 2.2]) mesh.box(0, y, 1, 0.18, 0.14, 1.96, stuff.rust(y), "");
  for (const z of [0.1, 1.9]) for (let k = 0; k < 8; k++) mesh.box(-0.07, 0.2 + k * 0.28, z, 0.05, 0.06, 0.06, stuff.lit(k), "");
  mesh.wire(Array.from({ length: 13 }, (_, i): Vec3 => [-0.16, 1.45 + Math.sin((i / 12) * Math.PI * 2) * 0.22, 1.5 + Math.cos((i / 12) * Math.PI * 2) * 0.22]), 0.035, stuff.lit(1), 5);
  return mesh;
};
export function buildTube(site: Site): void {
  const wet = { ...site, stuff: wetOf(site.mesh) };
  stair(site);
  stop(wet);
  tube(wet);
  for (const [x, y, z] of TUBE_LAMPS) site.lamps.push(glim(x, y, z, z < 143 ? "#ffc070" : "#f4d7a2", x > 50 ? 0.95 : z < 143 ? 0.95 : 0.6, z < 143 ? 7.5 : 6));
  // Between the lamps lies the cold light of the river.
  for (const [x, z] of [[16.5, 146], [23.6, 146], [19.8, 152.4], [27.4, 153]] as const) site.lamps.push(glim(x, DEEP + 2.6, z, "#3f9fb0", 0.55, 8));
  for (let x = 33.5; x < 54; x += 6.8) site.lamps.push(glim(x, DEEP + 2.4, TUBE.middle, "#3f9fb0", 0.45, 6.5));
  // On the stair they light both storeys.
  for (const z of [129.6, 133.4]) site.lamps.push(glim(20.4, z < 132 ? -3.4 : -3.1, z, "#ffc070", 0.95, 7.5));
}
