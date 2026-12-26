import { hex, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, ring, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { dab, darker, four, net, odd, pipe, rope } from "./rocker-shape";
import { mix, SIDES, TURN } from "./terror-kit";

/** The bassinet itself: wicker woven over and under its stakes, a rim and a foot of rope, bedding with the hollow of a head in it, two rockers, and hair that hangs over its edge. */

/** Its rockers are arcs about this height, so that it rolls on them; the hinder one sits a little higher. */
export const [ARC, ROLLS, LIFTED] = [0.81, 0.438, 0.055];
const [PALE, CANE, BROWN, SHADE, DEEP] = [hex("#b0885a"), hex("#8b6743"), hex("#64472d"), hex("#3a271a"), hex("#23150d")];

/** The wall of the basket at an angle and a height, 0 to 1, a little bellied; `out` metres further from its middle. */
const wall = (a: number, k: number, out = 0): Vec3 => {
  const [belly, up] = [0.012 * Math.sin(Math.PI * k), Math.max(0, k) ** 0.8];
  return [Math.sin(a) * (lerp(0.255, 0.305, up) + belly + out), lerp(0.555, 0.9, k), Math.cos(a) * (lerp(0.305, 0.368, up) + belly + out)];
};
/** It has stood askew for years. */
const sags = (a: number): number => 0.922 + 0.007 * Math.sin(a * 2 + 0.6);

function wicker(body: PaintMesh): void {
  const [COLUMNS, ROWS] = [24, 20];
  const back = Array.from({ length: 4 }, (_, r) => Array.from({ length: COLUMNS + 1 }, (__, i) => wall((i / COLUMNS) * TURN, 1 - r / 3, -0.004)));
  net(body, back, (r, i) => (i % 2 ? darker(SHADE, 1 - 0.12 * r) : DEEP));
  for (let i = 0; i < COLUMNS; i++) for (let j = 0; j < ROWS; j++) {
    // Its back is under the skirt of the hood there.
    if ((i + j) % 2 || (j > 13 && Math.cos(((i + 0.5) / COLUMNS) * TURN) < -0.42)) continue;
    // A straw that comes out from behind one stake, runs over the next and goes in again. Some have slipped, some are bleached, some are damp.
    const [tone, slip] = [0.74 + 0.5 * odd(i, j), (odd(j, i) - 0.5) * 0.012];
    const [a0, a1, a2] = [i - 0.1, i + 0.5, i + 1.1].map((x) => (x / COLUMNS) * TURN) as [number, number, number];
    const [low, high] = [(j - 0.22) / ROWS + slip, (j + 1.18) / ROWS + slip];
    const out = 0.011 + 0.005 * odd(i * 3, j);
    const worn = smooth(0.55, 1, j / ROWS) * 0.5;
    const [top, foot, side] = [darker(mix(CANE, PALE, 0.35 + worn), tone), darker(BROWN, tone), darker(SHADE, 0.9)];
    // Narrow where it goes in, broad where it lies over the stake.
    const [in0, in1] = [low + 0.28 / ROWS, high - 0.3 / ROWS];
    four(body, [wall(a0, in0, -0.001), wall(a1, low, out), wall(a1, high, out * 1.15), wall(a0, in1, -0.001)], [side, foot, top, side]);
    four(body, [wall(a1, low, out), wall(a2, in0, -0.001), wall(a2, in1, -0.001), wall(a1, high, out * 1.15)], [foot, side, side, top]);
  }
  // Straws that have sprung out of the weave.
  for (const [a, k, turn, long] of [[0.62, 0.52, 0.5, 0.1], [1.9, 0.3, -0.7, 0.08], [4.75, 0.42, 0.6, 0.11], [5.9, 0.72, -0.4, 0.075]] as const) {
    pipe(body, [wall(a, k, 0.006), wall(a + turn * long, k + 0.05, 0.03), wall(a + turn * long * 2, k + 0.16, 0.055)], [0.006, 0.005, 0.001], () => PALE, 3);
  }
}

function inside(body: PaintMesh): void {
  const N = 14;
  net(body, [0.94, 0.84].map((y, r) => { const one = ring([0, y, 0], 0.272 - r * 0.012, 0.335 - r * 0.012, N); return [...one, one[0]!]; }), (r) => (r ? DEEP : darker(SHADE, 0.9)), true);
  // Black bedding, drawn up in folds.
  const [fold, valley, crest] = [hex("#24232a"), hex("#17161b"), hex("#36353e")];
  // They run to where the rattle's handle presses it down.
  const rings = [[0.268, 0.33, 0.85], [0.18, 0.22, 0.876], [0.085, 0.1, 0.872]].map(([w, d, y], r) => Array.from({ length: N + 1 }, (_, i): Vec3 => {
    const a = ((i % N) / N + r * 0.02 + (r ? 0.05 * odd(i % N, r) : 0)) * TURN;
    const far = r ? 0.75 + 0.5 * odd(i % N, r + 4) : 1;
    return [Math.sin(a) * w! * far + r * 0.04, y! + (i % 2 ? 0.02 * odd(i, r + 8) : -0.008) * (r === 1 ? 1.4 : 0.6), Math.cos(a) * d! * far + r * 0.05];
  }));
  net(body, rings, (r, i) => (r === 1 ? (i % 2 ? crest : valley) : fold), true);
  for (let i = 0; i < N; i++) dab(body, [[0.1, 0.862, 0.13], rings[2]![i]!, rings[2]![i + 1]!], [valley, fold, fold]);
  // A pillow, and in it the hollow that a head has left.
  const [linen, dented] = [hex("#55535b"), hex("#27262d")];
  const [X, Z] = [6, 4];
  const rows = Array.from({ length: Z + 1 }, (_, r) => Array.from({ length: X + 1 }, (__, i): Vec3 => {
    const [x, z] = [(i / X) * 2 - 1, (r / Z) * 2 - 1];
    const puff = (1 - x ** 4) * (1 - z ** 4);
    return [-x * 0.165 * (1 - 0.08 * z * z), 0.862 + 0.062 * puff ** 0.5 - 0.055 * Math.exp(-(x * x * 5 + z * z * 3)), -0.2 - z * 0.095 * (1 - 0.1 * x * x)];
  }));
  net(body, rows, (r, i) => mix(linen, dented, Math.exp(-(((i / X) * 2 - 1) ** 2 * 4 + ((r / Z) * 2 - 1) ** 2 * 2.4))));
}

function rockers(body: PaintMesh): void {
  const [light, wood, under] = [hex("#74523a"), hex("#523826"), hex("#2b1c15")];
  for (const [z, up] of [[0.2, 0], [-0.2, LIFTED]] as const) {
    const [STEPS, half, thick] = [10, 0.017, 0.043];
    const rows = Array.from({ length: STEPS + 1 }, (_, i) => {
      const a = (i / (STEPS / 2) - 1) * (up ? 0.83 : 0.905);
      // Both ends curl up a little and are rounded.
      const end = Math.abs(i / (STEPS / 2) - 1) ** 6;
      const at = (r: number, side: number): Vec3 => [-Math.sin(a) * r, ARC + up - Math.cos(a) * r + end * 0.006, z + side * half * (1 - 0.35 * end)];
      const [r0, r1] = [ROLLS - end * 0.006, ROLLS - thick + end * 0.008];
      return [at(r0, 1), at(r1, 1), at(r1 - 0.003, 0), at(r1, -1), at(r0, -1), at(r0, 1)];
    });
    net(body, rows, (i, side) => darker([wood, light, light, wood, under, wood][side]!, 0.85 + 0.35 * odd(i, side + (up ? 9 : 0))), true);
    for (const [row, flip] of [[rows[0]!, false], [rows[STEPS]!, true]] as const) {
      const [a, b, , c, d] = row;
      four(body, flip ? [a!, b!, c!, d!] : [d!, c!, b!, a!], [wood, light, light, wood]);
    }
    for (const s of SIDES) {
      const [foot, head]: [Vec3, Vec3] = [[s * 0.185, ARC + up - Math.cos(0.45) * (ROLLS - 0.03), z], [s * 0.15, 0.57, z * 0.92]];
      pipe(body, [foot, mix(foot, head, 0.35), mix(foot, head, 0.6), head], [0.018, 0.022, 0.0165, 0.021], (k, n) => mix(wood, light, Math.max(0, 0.5 * n[2] * Math.sign(z) + 0.3 * n[1]) + 0.2 * k), 5);
    }
  }
}

/** Long hair or yarn, nobody has looked: over the rim, knotted once, and down to the floor in ends that hang on bones of their own. */
export const KNOT: Vec3 = [-0.085, 0.71, 0.425];
export const LOW = 0.42;
function hair(list: Part[], body: PaintMesh): void {
  const upper = piece(list, "yarn", "plain", ([, y]) => ({ bone: "ends", share: smooth(0.72, LOW, y) }));
  const lower = piece(list, "ends", "plain", ([, y]) => ({ bone: "tips", share: smooth(LOW, 0.09, y) }));
  const [dark, mid, light] = [hex("#49382a"), hex("#75593f"), hex("#a3866a")];
  const tint = (i: number) => (k: number, n: Vec3): Rgb => darker(mix(mix(dark, mid, 0.5 + 0.5 * n[1] + 0.3 * n[2]), light, Math.max(0, n[2] * 0.6 + n[1] * 0.5 - 0.2)), (0.8 + 0.35 * odd(i, 5)) * (1 - 0.18 * k));
  // Where each lies over the rim, in which place it comes out of the knot, and where it ends: they cross one another, or they would look like the fingers of a hand.
  for (const [i, [x, out, end]] of ([[-0.245, 1.2, 0.36], [-0.212, -2.4, 0.2], [-0.15, 2.6, 0.46], [-0.128, 0.1, 0.105], [-0.062, -1.2, 0.15], [-0.036, 2, 0.25], [0.03, -0.5, 0.3]] as const).entries()) {
    const [turn, sooner, side] = [i * 1.93, 0.05 * odd(i, 11), i % 2 ? 1 : -1];
    const at = (y: number): Vec3 => {
      const tied = smooth(0.96, KNOT[1] + sooner, y) ** (0.75 + 0.7 * odd(i, 12));
      const loose = smooth(KNOT[1], 0.35, y);
      const bow = 0.024 * Math.sin(Math.PI * smooth(0.95, KNOT[1], y)) * side;
      return [lerp(x, KNOT[0] + out * 0.007, tied) + bow + loose * (out * 0.015 + 0.02 * Math.sin(y * 17 + turn)), y, 0.372 + 0.05 * smooth(0.975, 0.9, y) + 0.012 * Math.sin(turn + y * 22) + 0.016 * loose * Math.cos(y * 13 + turn)];
    };
    const thick = 0.0068 + 0.0028 * odd(i, 2);
    const over: Vec3[] = [[x * 0.9, 0.93, 0.31], [x * 0.97, 0.968, 0.345], at(0.955), at(0.885), at(0.8), at(0.71), at(0.6), at(0.52), at(LOW)].filter((p) => p[1] >= Math.max(LOW, end) - 1e-6 || p[2] < 0.36) as Vec3[];
    if (end > LOW) over.push(at(end));
    pipe(upper, over, over.map((_, n) => (end > LOW && n === over.length - 1 ? 0.002 : thick)), tint(i), 3);
    if (end >= LOW) continue;
    const down = Array.from({ length: 5 }, (_, n) => at(lerp(LOW, end, n / 4)));
    pipe(lower, down, [thick, thick, thick * 0.9, thick * 0.7, 0.0015], tint(i), 3);
  }
  // Two loops that have slipped down, and the knot.
  for (const [x, wide, deep, z] of [[-0.2, 0.075, 0.24, 0.392], [-0.075, 0.1, 0.13, 0.404]] as const) {
    pipe(upper, Array.from({ length: 11 }, (_, n): Vec3 => { const a = (n / 10) * Math.PI; return [x + Math.cos(a) * wide, 0.945 - Math.sin(a) ** 0.8 * deep, z + 0.028 * Math.sin(a)]; }), Array.from({ length: 11 }, () => 0.0072), tint(x > -0.1 ? 8 : 7), 3);
  }
  pipe(upper, [-0.032, -0.012, 0.012, 0.032].map((y, n): Vec3 => [KNOT[0] + (n - 1.5) * 0.005, KNOT[1] + y, KNOT[2] + 0.002]), [0.012, 0.025, 0.022, 0.011], tint(3), 6);
  // What has come through the bottom.
  for (const [x, z, long, bend] of [[0.12, 0.2, 0.175, 0.05], [-0.16, 0.12, 0.15, -0.04], [0.2, -0.05, 0.16, 0.045], [-0.05, -0.22, 0.18, -0.05], [0.07, -0.12, 0.13, 0.03]] as const) {
    pipe(body, [[x, 0.56, z], [x + bend * 0.7, 0.56 - long * 0.4, z + 0.02], [x + bend * 0.2, 0.56 - long * 0.75, z], [x + bend, 0.56 - long, z + 0.015]], [0.006, 0.006, 0.005, 0.001], tint(4), 3);
  }
}

export function basketParts(list: Part[], body: PaintMesh): void {
  wicker(body);
  rope(body, { y: sags, w: 0.302, d: 0.362, r: 0.036, count: 34, spans: [-75, -10, 50, 110, 185], aslant: 2.1 }, [DEEP, BROWN, PALE]);
  rope(body, { y: () => 0.556, w: 0.252, d: 0.302, r: 0.022, count: 32, spans: [-50, 20, 90], aslant: 0.8 }, [DEEP, BROWN, CANE]);
  inside(body);
  // Its floor, which is seen when it lies there.
  const floor = ring([0, 0.548, 0], 0.255, 0.305, 14);
  floor.forEach((p, i) => dab(body, [[0, 0.548, 0], floor[(i + 1) % 14]!, p], [DEEP, SHADE, SHADE]));
  rockers(body);
  hair(list, body);
}
