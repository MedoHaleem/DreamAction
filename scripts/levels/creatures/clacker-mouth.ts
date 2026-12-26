import { blend, hex, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Part } from "../../arena/creatures/rig";
import { on, lipLine, put, GAP } from "./clacker-head";
import { add, bell, body, BRASS, DARK, GUM, IVORY, rings, shard, THROAT, tone, web, WHITE, WOOD } from "./clacker-paint";
import { EYE, EYEBALL } from "./clacker-rig";
import { piece } from "./opera-chamber";
import { SIDES, T, TURN } from "./terror-kit";

/** What moves in the dummy's face: glass eyes with their lids, the jaw that slides in its two slots, and the brass reed in its throat. */

const polar = (centre: Vec3, r: number, tilt: number, turn: number): Vec3 => [centre[0] + Math.sin(tilt) * Math.cos(turn) * r, centre[1] + Math.sin(tilt) * Math.sin(turn) * r, centre[2] + Math.cos(tilt) * r];
const DEG = Math.PI / 180;

function eye(list: Part[], s: number): void {
  const centre: Vec3 = [s * EYE[0], EYE[1], EYE[2]];
  const glass = piece(list, `eye${s}`);
  const grey = (hexed: string): Rgb => hex(hexed);
  // Black, a pale ring, a grey iris with a dark rim, and much too much white.
  const bands: [number, number, Rgb, number][] = [[0, 9, DARK, 0], [9, 15, grey("#c9c4b2"), 0.5], [15, 23, grey("#7c7a6c"), 0.42], [23, 27, grey("#26241f"), 0], [27, 62, WHITE, 0.6], [62, 100, grey("#9d968c"), 0]];
  const N = 10;
  for (const [from, to, color, glow] of bands) for (let i = 0; i < N; i++) {
    const [a, b] = [(i / N) * TURN, ((i + 1) / N) * TURN];
    const [p, q, u, v] = [polar(centre, EYEBALL, from * DEG, a), polar(centre, EYEBALL, to * DEG, a), polar(centre, EYEBALL, to * DEG, b), polar(centre, EYEBALL, from * DEG, b)].map(put) as [Vec3, Vec3, Vec3, Vec3];
    shard(glass, [p, q, u], [color, color, color], glow);
    shard(glass, [p, u, v], [color, color, color], glow);
  }
  const shine = [[14, 100], [14, 150], [24, 150], [24, 105]].map(([t, a]) => put(polar(centre, EYEBALL + 0.12, t! * DEG, a! * DEG)));
  shard(glass, [shine[0]!, shine[1]!, shine[2]!], [WHITE, WHITE, WHITE], 1);
  shard(glass, [shine[0]!, shine[2]!, shine[3]!], [WHITE, WHITE, WHITE], 1);
  // The rim of the socket: a dark line, and the lid that claps down over the ball.
  const socket = piece(list, "head");
  const rim = (r: number, z: number): Vec3[] => Array.from({ length: 13 }, (_, i) => put([centre[0] + Math.cos((i / 12) * TURN) * r, centre[1] + Math.sin((i / 12) * TURN) * r, centre[2] + z]));
  web(socket, [rim(4.5, 0.9), rim(3.95, 1.75), rim(3.2, 1.5)], (_, r) => tone(WOOD, [0.26, 0.1, 0.02][r]!), true);
  const lid = piece(list, `lid${s}`);
  const shell = [[-8, 0.3], [12, 0.42], [34, 0.42], [37, 0.02]].map(([up, out]) => Array.from({ length: 9 }, (_, i): Vec3 => {
    const [e, a] = [(98 - up!) * DEG, (i / 8 - 0.5) * 176 * DEG];
    const r = EYEBALL + out!;
    return put([centre[0] + Math.sin(a) * Math.cos(e - 0.0) * r, centre[1] + Math.sin(e) * r, centre[2] + Math.cos(a) * Math.cos(e) * r]);
  }));
  // Modelled where it rests, drawn up under the brow.
  web(lid, shell, (_, r) => tone(WOOD, [0.34, 0.5, 0.44, 0.05][r]!));
}

const loop = (y: number, w: number, front: number, back: number): Vec3[] => ([[0, front], [0.52, front - 0.5], [0.88, front - 1.7], [1, front - 3.4], [1, back], [-1, back], [-1, front - 3.4], [-0.88, front - 1.7], [-0.52, front - 0.5]] as const).map(([x, z]) => put([x * w, y + 0.5 * Math.abs(x) ** 2, z]));
const LIPS = hex("#8f5834");

function jaw(list: Part[]): void {
  const mesh = piece(list, "jaw");
  const J = GAP - 0.75;
  const rows: [number, number, number, number][] = [[-28, 0.74, 11, 0.4], [-27.3, 0.92, 13, 0.62], [-25.2, 1, 14.2, 0.78], [-23, 1, 13.8, 0.72], [-21.7, 1, 13, 0.56], [-20.8, 1, 14, 0.7], [-19.6, 1, 14.4, 0.8], [-18.7, 0.98, 13.8, 0.7]];
  body(mesh, rows.map(([y, w, front]) => loop(y, J * w, front, 3.8)), (_, r, i) => {
    const lip = r > 4 && (i < 3 || i > 6);
    return blend(tone(WOOD, rows[r]![3] - (i > 2 && i < 7 ? 0.24 : 0)), LIPS, lip ? 0.75 : 0);
  }, "first");
  // Two rails run up from it into the slots.
  for (const s of SIDES) {
    const [x, w] = [s * (J - 0.1), s * 0.9];
    const rail = [[x, 5], [x, 10.4], [x - w, 10.9], [x - w, 5]].map(([a, z]) => [put([a!, -12.6, z!]), put([a!, -20, z!])]);
    // Only its front is wood; what is seen of its sides is the dark of the slot.
    web(mesh, s > 0 ? rail.map((_, i) => rail[3 - i]!) : rail, () => THROAT, true);
    const front = [[x - w, 10.95], [x, 10.45]].map(([a, z]) => [put([a!, -12.6, z! + 0.05]), put([a!, -19.4, z! + 0.05])]);
    web(mesh, s > 0 ? front : front.reverse(), (_, __, i) => tone(WOOD, i ? 0.42 : 0.12), true);
  }
  // The dark behind it, which it draws down with it when it comes off its hinge.
  web(mesh, [-6.5, -19.8].map((y) => [-5.7, 5.7].map((x) => put([x, y, 5]))), (_, r) => tone(GUM, r ? 0.5 : 0.12));
  // The floor of its mouth, lower teeth and a tongue of red felt.
  const rim = loop(-18.7, J * 0.98, 13.8, 3.8), floor = loop(-20.6, J * 0.8, 11.4, 4.6);
  web(mesh, [rim, floor].map((one) => [...one, one[0]!]), (_, r) => tone(GUM, r ? 0.1 : 0.6), true);
  const deep = put([0, -20.8, 8]);
  floor.forEach((p, i) => shard(mesh, [p, floor[(i + 1) % floor.length]!, deep], [tone(GUM, 0.1), tone(GUM, 0.1), tone(GUM, 0.2)]));
  teeth(mesh, 7, (k) => [k * J * 0.82, -17.8 + 0.5 * k * k, 13.2 - 2.4 * k * k], -1.4, 0.9);
  const tongue: Vec3[] = [[0, -19.4, 4.8], [0, -17.7, 6.6], [0, -16.9, 8.8], [0, -17.2, 10.9], [0, -18, 12.2]];
  body(mesh, rings(tongue.map(put), [[0.6, 2.2], [1.1, 3.5], [1.2, 3.9], [0.9, 3.2], [0.2, 1]].map(([h, w]) => [h! / 100, w! / 100]), 8, [0, 1, 0]), (_, r, i) => blend(tone(GUM, 0.62 + 0.3 * bell(r, 3, 1.4)), DARK, i === 0 ? 0.55 : i > 2 && i < 6 ? 0.5 : 0));
}

/** A row of blocks along a curve, k from -1 to 1, dark between them. */
function teeth(mesh: PaintMesh, count: number, at: (k: number) => Vec3, high: number, deep: number): void {
  for (let i = 0; i < count; i++) {
    const [p, q] = [at(((i + 0.06) / count) * 2 - 1), at(((i + 0.94) / count) * 2 - 1)];
    const [a, b] = [add(p, [0, high, 0]), add(q, [0, high, 0])];
    const [c, d] = [add(p, [0, 0, -deep]), add(q, [0, 0, -deep])];
    const [lit, dim] = [IVORY, tone(BRASS, 0.95)];
    // `high` below 0 hangs the block down from its edge; the edge is the side that bites.
    for (const [corners, colors] of [[[p, a, b], [lit, dim, dim]], [[p, b, q], [lit, dim, lit]], [[c, p, q], [dim, lit, lit]], [[c, q, d], [dim, lit, dim]]] as const) {
      const turn = high > 0;
      const [x, y, z] = corners.map(put) as [Vec3, Vec3, Vec3];
      shard(mesh, turn ? [x, z, y] : [x, y, z], turn ? [colors[0], colors[2], colors[1]] : [...colors]);
    }
  }
}

export function mouth(list: Part[]): void {
  for (const s of SIDES) eye(list, s);
  jaw(list);
  const mesh = piece(list, "head");
  // The upper lip turns in over a row of teeth; behind them it is black.
  const xs = [-GAP, -5.2, -3.4, -1.7, 0, 1.7, 3.4, 5.2, GAP];
  const lip = xs.map((x) => on(x, lipLine(x))[0]);
  const back = (y: number, z: number, wide = 1): Vec3[] => xs.map((x) => put([x * wide, y + (lipLine(x) + 10.9) * 0.6, z]));
  web(mesh, [lip, xs.map((x, i) => add(lip[i]!, [0, -0.007 - 0.002 * Math.cos(x / 3), -0.004])), back(-10.6, 9.4), back(-12.5, 4.5), back(-22, 4.2)], (_, r) => [LIPS, LIPS, tone(GUM, 0.8), tone(GUM, 0.42), tone(GUM, 0.1)][r]!);
  teeth(mesh, 8, (k) => [k * GAP * 0.88, -13.5 + 1.5 * Math.abs(k) ** 1.7, 13.3 - 3.2 * k * k], 1.9, 1);
  // The reed: a tongue of brass in a small plate, as in a mouth organ. Light comes round its edges.
  const plate = piece(list, "head");
  const slab = (w: number, h: number, z: number): Vec3[] => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => put([x!, -14.9 + y!, z]));
  const [outer, front, hole] = [slab(2.7, 3.3, 7.3), slab(2.5, 3.1, 8), slab(1.15, 2.5, 8)];
  for (const [a, b, dark, light] of [[outer, front, 0.1, 0.55], [front, hole, 0.6, 0.12]] as const) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const [c, d] = [tone(BRASS, dark), tone(BRASS, light)];
    shard(plate, [a[i]!, a[j]!, b[j]!], [c, c, d]);
    shard(plate, [a[i]!, b[j]!, b[i]!], [c, d, d]);
  }
  const reed = piece(list, "reed", "weak");
  const amber = T.amber.color;
  const behind = slab(1.15, 2.5, 7.7);
  shard(reed, [behind[0]!, behind[1]!, behind[2]!], [amber, amber, amber]);
  shard(reed, [behind[0]!, behind[2]!, behind[3]!], [amber, amber, amber]);
  body(reed, rings([[0, -17.3, 8.1], [0, -16.4, 8.5], [0, -14.8, 9], [0, -13, 8.9], [0, -12.2, 8.6]].map(([x, y, z]) => put([x!, y!, z!])), [[0.2, 0.7], [0.3, 1], [0.35, 0.82], [0.3, 0.48], [0.1, 0.1]].map(([h, w]) => [h! / 100, w! / 100]), 6), () => amber);
}
