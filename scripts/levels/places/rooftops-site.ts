import { FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { garment } from "./rooftops-cloth";
import { place, STONE } from "./rooftops-house";
import { bucket, lampString, plain, rope, TINT, type Yard } from "./rooftops-props";

/** What the builders left behind when they went: their crane, their timber, and the sheets they hung against the wind. */

/** The crane stands beside the way, its arm reaches across the moon, and its load has been hanging there for years. */
export const CRANE = { x: 34, z: 160, foot: -30, high: 19, arm: 23, back: 7, hook: 14.5, drop: 8.5 } as const;
const PAINT = hex("#b0703a");

/** A girder of four rails with braces between them. Its rails keep `half` from the middle line, across `u` and `v`. */
function girder(mesh: PaintMesh, from: Vec3, to: Vec3, u: Vec3, v: Vec3, half: number, bays: number, tone: Rgb = PAINT): void {
  const [rail, brace] = [plain(mesh, tone), plain(mesh, scale(tone, 0.8))];
  const on = (t: number, i: number): Vec3 => {
    const [a, b] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][i % 4]!;
    return [0, 1, 2].map((n) => from[n]! + (to[n]! - from[n]!) * t + (u[n]! * a! + v[n]! * b!) * half) as unknown as Vec3;
  };
  for (let i = 0; i < 4; i++) {
    mesh.bar(on(0, i), on(1, i), half * 0.13, rail, 4);
    for (let k = 0; k < bays; k++) {
      const [p, q] = [k / bays, (k + 1) / bays];
      mesh.bar(k % 2 ? on(p, i) : on(p, i + 1), k % 2 ? on(q, i + 1) : on(q, i), half * 0.08, brace, 3);
      if (i % 2 === 0) mesh.bar(on(q, i), on(q, i + 1), half * 0.07, brace, 3);
    }
  }
}
export function craneMast({ mesh, halos }: Yard): void {
  const { x, z, foot, high } = CRANE;
  girder(mesh, [x, foot, z], [x, high, z], [1, 0, 0], [0, 0, 1], 0.75, 26);
  halos.push({ at: [x, high + 5.1, z], size: 0.8, color: TINT.gold });
}
/** All of it that turns, about its own foot: the arm along -x, the shorter one with the weights, the cabin and the stays. */
export function craneArm({ mesh, next }: Yard): void {
  const { arm, back } = CRANE;
  const iron = plain(mesh, TINT.iron);
  mesh.lathe(0, 0, 0, [[1.15, 0], [1.15, 0.35], [0, 0.35]], iron, 10);
  girder(mesh, [0, 0.9, 0], [-arm, 0.9, 0], [0, 1, 0], [0, 0, 1], 0.5, 17);
  girder(mesh, [0, 0.9, 0], [back, 0.9, 0], [0, 1, 0], [0, 0, 1], 0.5, 5);
  girder(mesh, [0, 0.4, 0], [0, 4.9, 0], [1, 0, 0], [0, 0, 1], 0.42, 4);
  for (const to of [-arm * 0.86, -arm * 0.45, back - 0.6]) for (const s of [-0.4, 0.4]) mesh.bar([0, 4.9, s * 0.4], [to, 1.4, s], 0.035, iron, 3);
  for (let i = 0; i < 3; i++) mesh.box(back - 1 - i * 0.72, -0.9, 0, 0.64, 2.1, 1.3, { color: scale(TINT.concrete, 0.8 + next() * 0.3), skin: Skin.stone, map: FINE_STROKES }, "");
  mesh.box(-1.3, -1.75, 0.95, 1.5, 1.9, 1.3, { color: scale(PAINT, 0.9), skin: Skin.plain, map: FINE_STROKES }, "");
  mesh.box(-1.3, 0.15, 0.95, 1.7, 0.1, 1.5, iron, "");
  // Somebody has left the light on in the cabin.
  for (const [w, d, dx, dz] of [[0.04, 0.95, -0.77, 0], [1.1, 0.04, 0, -0.67], [1.1, 0.04, 0, 0.67]] as const) mesh.box(-1.3 + dx, -1.05, 0.95 + dz, w, 0.8, d, { color: TINT.ochre, glow: 1.3, map: FINE_STROKES, id: mesh.freshId() }, "");
  mesh.lathe(0, 4.95, 0, [[0.09, 0], [0.1, 0.12], [0, 0.22]], { color: TINT.gold, glow: 2.4, map: FINE_STROKES, id: mesh.freshId() }, 6);
}
/** What hangs from it: a pallet of bricks in four ropes, told from its hook. */
export function craneLoad({ mesh, next }: Yard): void {
  const iron = plain(mesh, TINT.iron);
  mesh.box(0, -0.5, 0, 0.3, 0.5, 0.22, plain(mesh, PAINT), "");
  mesh.wire([[0, -0.5, 0], [0.12, -0.7, 0], [0, -0.85, 0], [-0.1, -0.74, 0]], 0.04, iron, 4);
  for (const x of [-0.75, 0.75]) for (const z of [-0.5, 0.5]) mesh.bar([0, -0.8, 0], [x, -2.55, z], 0.018, plain(mesh, TINT.rope), 3);
  mesh.box(0, -2.62, 0, 1.7, 0.1, 1.15, { color: TINT.plank, skin: Skin.wood, map: LONG_STROKES }, "");
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    if (row === 3 && next() < 0.5) continue;
    mesh.box(-0.6 + i * 0.3 + next() * 0.03, -2.52 + row * 0.18, s * 0.25, 0.28, 0.17, 0.46, { color: scale(TINT.brick, 0.75 + next() * 0.5), map: FINE_STROKES }, "");
  }
}

/** Squared timber in crossed layers. */
export function timber({ mesh, next }: Yard, x: number, y: number, z: number, long: number, layers: number, turn = 0): void {
  const own = new PaintMesh();
  const ids = [own.freshId(), own.freshId(), own.freshId()];
  for (let row = 0; row < layers; row++) {
    for (const s of [-1, 1]) own.box(s * long * 0.32, row * 0.26, 0, 0.09, 0.07, 1.05, { color: scale(TINT.wood, 0.7), skin: Skin.wood, map: FINE_STROKES }, "");
    for (let i = 0; i < 5 - (row === layers - 1 ? 2 : 0); i++) own.box((next() - 0.5) * 0.3, row * 0.26 + 0.07, -0.42 + i * 0.21, long * (0.88 + next() * 0.16), 0.18, 0.18, { color: scale(TINT.plank, 0.75 + next() * 0.45), skin: Skin.wood, id: ids[i % 3]!, map: LONG_STROKES }, "");
  }
  place(mesh, own, [x, y, z], turn);
}
/** A mixer that was never washed out. */
export function mixer({ mesh }: Yard, x: number, y: number, z: number, turn = 0): void {
  const own = new PaintMesh();
  const iron = plain(own, scale(TINT.steel, 0.7));
  for (const s of [-1, 1]) {
    own.bar([s * 0.42, 0, 0.4], [s * 0.42, 0.95, 0], 0.035, iron, 4);
    own.bar([s * 0.42, 0, -0.4], [s * 0.42, 0.95, 0], 0.035, iron, 4);
  }
  own.lathe(0, 0.5, 0, [[0.12, 0], [0.4, 0.16], [0.44, 0.5], [0.24, 0.92], [0.27, 0.95], [0.18, 0.92], [0.1, 0.5], [0, 0.5]], plain(own, PAINT), 12);
  own.lathe(0, 0.88, 0, [[0.46, 0], [0.47, 0.06], [0.43, 0.09]], iron, 12);
  own.lathe(0.62, 0.55, 0, [[0.16, 0], [0.16, 0.34], [0, 0.36]], plain(own, scale(TINT.concrete, 0.6)), 8);
  place(mesh, own, [x, y, z], turn);
}
/** Sheets of canvas on a beam, against the wind. `turn` 0 hangs them along x. */
function canvas(yard: Yard, x: number, y: number, z: number, turn: number, colors: readonly Rgb[], size = 1.55): void {
  for (const [i, color] of colors.entries()) {
    const at = (i - (colors.length - 1) / 2) * 1.72 * size;
    place(yard.mesh, garment("sheet", color, 0.09), [x + Math.cos(turn) * at, y, z - Math.sin(turn) * at], turn, size * (0.94 + yard.next() * 0.1));
  }
}
function ladder({ mesh }: Yard, foot: Vec3, top: Vec3, aside: Vec3): void {
  const wood = plain(mesh, TINT.plank, Skin.wood);
  const on = (t: number, s: number): Vec3 => [0, 1, 2].map((n) => foot[n]! + (top[n]! - foot[n]!) * t + aside[n]! * s) as unknown as Vec3;
  for (const s of [-1, 1]) mesh.bar(on(0, s), on(1, s), 0.035, wood, 4);
  const steps = Math.round(Math.hypot(...[0, 1, 2].map((n) => top[n]! - foot[n]!)) / 0.32);
  for (let i = 1; i < steps; i++) mesh.bar(on(i / steps, -1), on(i / steps, 1), 0.02, wood, 3);
}

type Slab = (yard: Yard, x: number, y: number, z: number, hw: number, hd: number) => void;
/** What gives the unfinished house its look: a storey that still hangs, canvas, timber, and lamps along the last floor. */
export function site(yard: Yard, rawSlab: Slab, column: (x: number, z: number, low: number, high: number) => void, tower: number): void {
  const { mesh } = yard;
  craneMast(yard);
  // A piece of the floor above has stayed up on the left, over his head.
  rawSlab(yard, 31, 6.95, 147.4, 3.5, 3);
  for (const [x, z] of [[34.1, 144.9], [34.1, 149.9], [28.4, 149.9]] as const) column(x, z, -9, 6.65);
  timber(yard, 31.6, 6.95, 148, 3.2, 3, 0.25);
  canvas(yard, 34.3, 6.6, 147.4, Math.PI / 2, [scale(TINT.slate, 0.8), scale(TINT.ochre, 0.75)]);
  ladder(yard, [33.6, 3.2, 150.6], [33.2, 7.7, 149.7], [0.24, 0, 0]);
  mixer(yard, 32.7, 3.2, 148.7, 0.6);
  // Canvas on the beam at his right.
  canvas(yard, 18.28, 6.12, 140.4, Math.PI / 2, [scale(TINT.olive, 0.8), scale(TINT.cloth, 0.7)], 1.4);
  timber(yard, 30.6, -0.2, 136.4, 3, 4, 1.4);
  timber(yard, 22.6, -0.4, 150.2, 3.4, 3, 0.1);
  bucket(yard, 31.9, 3.2, 150.4, 0.2);
  // Both sides of the last floor: lamps on one rope and washing on the other, outside its edges.
  const [far, near] = [163.55, 149];
  column(8.4, near, -9, 6.6);
  for (const x of [8.4, 19]) mesh.bar([x, tower + 0.5, far], [x, tower + 2.7, far], 0.05, plain(mesh, TINT.dark, Skin.wood), 5);
  lampString(yard, [8.4, 6.75, near], [8.4, tower + 2.65, far], 0.5, 8, { power: 0.95, radius: 7.5, halo: 0.26 });
  lampString(yard, [19, 6.6, 148.4], [19, tower + 2.65, far], 0.5, 6, { power: 0.8, radius: 7, halo: 0.26 });
  rope(yard, [18.6, 6.45, 148.2], [21.9, tower + 2.2, far], 0.5);
  for (const [i, color] of [TINT.rose, TINT.ochre, TINT.cloth, TINT.olive, TINT.rose, TINT.slate].entries()) {
    const t = 0.2 + i * 0.11;
    place(mesh, garment(i % 3 === 2 ? "trousers" : i % 3 ? "towel" : "shirt", scale(color, 0.9), 0.11), [18.6 + 3.3 * t, 6.45 + (tower + 2.2 - 6.45) * t - 2 * t * (1 - t), 148.2 + (far - 148.2) * t], -1.36);
  }
}

/** A glazed roof over somebody's stairs, lit from below, as high as the rules have it. */
export function skylight({ mesh, next }: Yard, x: number, y: number, z: number, hw: number, hd: number, high: number): void {
  mesh.box(x, y - 0.02, z, hw * 2, 0.32, hd * 2, { color: STONE.plaster, skin: Skin.plaster, id: mesh.freshId() }, "b");
  mesh.box(x, y + 0.27, z, hw * 2 + 0.1, 0.07, hd * 2 + 0.1, { color: STONE.coping, skin: Skin.stone, id: mesh.freshId() }, "");
  const frame: Look = { ...plain(mesh, scale(TINT.pale, 0.75)) };
  const [low, top] = [y + 0.34, y + high];
  const panes = 5;
  for (const s of [-1, 1]) {
    const on = (u: number, t: number, out = 0): Vec3 => [x + s * hw * (1 - t) + s * out, low + (top - low) * t + out, z - hd + u * hd * 2];
    for (let i = 0; i < panes; i++) {
      const [a, b] = [i / panes, (i + 1) / panes];
      const look: Look = { color: scale(TINT.ochre, 0.62 + next() * 0.4), glow: 0.42 + next() * 0.4, map: FINE_STROKES, id: mesh.freshId() };
      if (s > 0) mesh.quad(on(b, 0), on(a, 0), on(a, 1), on(b, 1), look);
      else mesh.quad(on(a, 0), on(b, 0), on(b, 1), on(a, 1), look);
    }
    for (let i = 0; i <= panes; i++) mesh.bar(on(i / panes, 0, 0.012), on(i / panes, 1, 0.012), 0.024, frame, 4);
    mesh.bar(on(0, 0.5, 0.012), on(1, 0.5, 0.012), 0.016, frame, 3);
  }
  for (const s of [-1, 1]) {
    const [a, b, c]: Vec3[] = [[x - hw, low, z + s * hd], [x + hw, low, z + s * hd], [x, top, z + s * hd]];
    const look: Look = { color: scale(TINT.ochre, 0.7), glow: 0.5, map: FINE_STROKES, id: mesh.freshId() };
    if (s > 0) mesh.tri(a!, b!, c!, [0, 0, 1], [0, 0, 1], [0, 0, 1], look);
    else mesh.tri(b!, a!, c!, [0, 0, -1], [0, 0, -1], [0, 0, -1], look);
  }
  mesh.bar([x, top, z - hd - 0.04], [x, top, z + hd + 0.04], 0.04, frame, 5);
}
/** A wicker basket with what came off the line. */
export function basket({ mesh, next }: Yard, x: number, y: number, z: number, r: number, high: number): void {
  mesh.lathe(x, y, z, [[r * 0.78, 0], [r * 0.95, high * 0.7], [r, high * 0.72], [r * 0.96, high * 0.78], [r * 0.8, high * 0.7], [0, high * 0.6]], plain(mesh, scale(TINT.rope, 0.85)), 12);
  for (const up of [0.22, 0.46]) mesh.lathe(x, y + high * up, z, [[r * 0.9, 0], [r * 0.93, 0.03], [r * 0.9, 0.06]], plain(mesh, scale(TINT.rope, 0.6)), 12);
  for (const [i, color] of [TINT.cloth, TINT.rose, TINT.cloth, TINT.slate].entries()) mesh.lathe(x + Math.sin(i * 1.7) * r * 0.35, y + high * 0.62, z + Math.cos(i * 1.7) * r * 0.35, [[r * 0.45, 0], [r * 0.42, high * 0.18], [r * 0.2, high * 0.34], [0, high * 0.38]], plain(mesh, scale(color, 0.85 + next() * 0.25)), 7);
}
