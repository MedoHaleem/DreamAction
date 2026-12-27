import { LOCK } from "../../../src/levels/foes/doorway-stance";
import { hex, FINE_STROKES, type Look, PaintMesh, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, type Part } from "../../arena/creatures/rig";
import { EARS, FACE, SILL, SMALL } from "./doorway-rig";
import { face, hand, knob, place, SIDES, T, tube, TURN } from "./terror-kit";

/** The door itself, off its sheet: a pale frame with a pointed top, a blue leaf with five panels, an iron face, an amber lock, and what is behind them. */

const wobble = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** A colour that is never twice quite the same. */
export const shades = (color: string, uneven = 0.12, skin: Look["skin"] = Skin.wood) => (n: number, light = 1): Look => {
  const k = light * (1 + (wobble(n) - 0.5) * 2 * uneven);
  const [r, g, b] = hex(color);
  return { color: [r * k, g * k, b * k], skin, map: FINE_STROKES };
};
export const OAK = shades("#b9b19a", 0.1);
const DEEP = shades("#6d6553", 0.1), BLUE = shades("#1f394f", 0.09), GROOVE = shades("#0a141f", 0.08), FIELD = shades("#26465f", 0.1), PLANK = shades("#5d5350", 0.14), LEDGE = shades("#463c3c", 0.1), IRON = shades("#23232d", 0.12, Skin.plaster), RING = shades("#33333f", 0.12, Skin.plaster);
/** Cold light: neither his gold nor what hurts nor where to shoot. */
export const COLD = hex("#8fb4e8");

type P2 = readonly [x: number, y: number];
const mirrored = (half: readonly P2[]): P2[] => [...half, ...half.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y])];
/** From its left foot over the point to its right foot. */
const OUTSIDE = mirrored([[0.527, 0.6], [0.547, 2.18], [0.358, 2.45], [0, 2.7]]);
const INSIDE = mirrored([[0.39, 0.6], [0.396, 2.11], [0.255, 2.348], [0, 2.495]]);
const LEAF = mirrored([[0.384, 0.614], [0.388, 2.105], [0.25, 2.338], [0, 2.482]]);

/** Points along a line of corners: `cuts[i]` pieces between corner i and the next. */
function along(line: readonly P2[], cuts: readonly number[]): P2[] {
  return line.flatMap((p, i) => {
    const q = line[i + 1];
    return q ? Array.from({ length: cuts[i]! }, (_, n): P2 => [p[0] + ((q[0] - p[0]) * n) / cuts[i]!, p[1] + ((q[1] - p[1]) * n) / cuts[i]!]) : [p];
  });
}
function fan(mesh: PaintMesh, points: readonly Vec3[], look: Look, flip = false): void {
  for (let i = 1; i + 1 < points.length; i++) flip ? facet(mesh, points[0]!, points[i + 1]!, points[i]!, look) : facet(mesh, points[0]!, points[i]!, points[i + 1]!, look);
}
/** A closed band between two outlines with the same number of points, counter-clockwise as seen from in front. */
function band(mesh: PaintMesh, a: readonly Vec3[], b: readonly Vec3[], look: (i: number) => Look): void {
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    facet(mesh, p, a[j]!, b[j]!, look(i));
    facet(mesh, p, b[j]!, b[i]!, look(i));
  });
}
const at = (points: readonly P2[], z: number): Vec3[] => points.map(([x, y]) => [x, y, z]);
/** The same outline, smaller by `d` all round. Counter-clockwise, and nowhere hollow. */
function inset(points: readonly P2[], d: number): P2[] {
  const n = points.length;
  const line = (i: number): { p: P2; u: P2 } => {
    const [a, b] = [points[i]!, points[(i + 1) % n]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u: P2 = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    return { p: [a[0] - u[1] * d, a[1] + u[0] * d], u };
  };
  return points.map((_, i) => {
    const [a, b] = [line((i + n - 1) % n), line(i)];
    const turn = a.u[0] * b.u[1] - a.u[1] * b.u[0];
    if (Math.abs(turn) < 1e-4) return b.p;
    const k = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / turn;
    return [a.p[0] + a.u[0] * k, a.p[1] + a.u[1] * k];
  });
}

function frame(): PaintMesh {
  const mesh = new PaintMesh();
  const cuts = [6, 2, 2, 2, 2, 6];
  const [out, inn] = [along(OUTSIDE, cuts), along(INSIDE, cuts)];
  // Across the wood, from its outer edge to its inner one: chamfer, face, a groove, face, chamfer, and the reveal the leaf lies in.
  const SECTION = [[0, -0.085], [0, 0.066], [0.1, 0.085], [0.52, 0.085], [0.6, 0.068], [0.68, 0.082], [0.9, 0.078], [1, 0.056], [1, -0.085]] as const;
  // From its right foot to its left one, so that the wood looks outwards.
  const rings = out.map((_, n) => out.length - 1 - n).map((r) => [out[r]!, r] as const).map(([o, r]) => SECTION.map(([k, z], c): Vec3 => {
    const i = inn[r]!;
    // Worn and hewn: notches in the outer edge, none at the corners.
    const notch = c > 0 && c < 3 && wobble(r * 7 + 3) > 0.62 ? 0.09 : 0;
    const j = Math.min(1, k + notch);
    return [o[0] + (i[0] - o[0]) * j, o[1] + (i[1] - o[1]) * j, z - (c === 1 || c === 2 ? 0.012 * wobble(r * 3 + c) : 0)];
  }));
  const TONE = [0.8, 1.2, 1.02, 0.5, 0.72, 1.08, 0.7, 0.5, 0.62];
  loft(mesh, rings, (r, c) => (c === 7 ? DEEP(r + 40) : OAK(Math.floor(r / 2) * 17 + c, TONE[c]!)));
  // Cracks that run with the grain.
  const crack = (x: number, y: number, long: number, wide: number, lean: number): void => fan(mesh, [[x, y - long, 0.0865], [x + wide + lean * 0.5, y, 0.0868], [x + lean, y + long, 0.0865], [x - wide * 0.4 + lean * 0.5, y + 0.02, 0.0868]], DEEP(x * 91 + y, 0.45));
  for (const [x, y, long, wide, lean] of [[-0.49, 1.5, 0.2, 0.008, 0.012], [0.485, 1.05, 0.26, 0.009, -0.014], [-0.47, 0.86, 0.17, 0.008, -0.01], [0.5, 1.88, 0.18, 0.007, 0.012], [0.47, 0.72, 0.1, 0.006, 0.004]] as const) crack(x, y, long, wide, lean);
  // A keystone at the point, and a block at each shoulder and foot.
  const block = (points: readonly P2[], z: number, look: (i: number) => Look): void => {
    const [low, high] = [at(points, 0.07), at(inset(points, 0.012), z)];
    band(mesh, low, high, (i) => look(i));
    fan(mesh, high, look(9));
  };
  for (const s of SIDES) {
    const foot: P2[] = [[0.385, 0.6], [0.53, 0.6], [0.532, 0.74], [0.39, 0.74]];
    const own = s > 0 ? foot : foot.map(([x, y]): P2 => [-x, y]).reverse();
    block(own, 0.1, (i) => OAK(300 + i * s, i === 2 ? 1.2 : 0.95));
  }
  // The sill it stands on.
  mesh.box(0, 0.598, -0.026, 0.79, 0.018, 0.12, DEEP(7, 0.8), "");
  return mesh;
}

/** Its back: five planks as they came from the saw, two ledges across them, and nails. */
function boards(): PaintMesh {
  const mesh = new PaintMesh();
  const top = (x: number): number => (Math.abs(x) < 0.255 ? 2.52 - (Math.abs(x) / 0.255) * 0.145 : 2.375 - ((Math.abs(x) - 0.255) / 0.141) * 0.24);
  const cuts = [-0.405, -0.25, -0.075, 0.085, 0.235, 0.405];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i]! + 0.004, cuts[i + 1]! - 0.004];
    const z = -0.074 - 0.012 * wobble(i + 2);
    const foot = 0.612 + 0.03 * wobble(i * 3);
    const middle = (a + b) / 2;
    const crest: P2[] = middle > a && a < 0 && b > 0 ? [[a, top(a)], [0, top(0)], [b, top(b)]] : [[a, top(a)], [b, top(b)]];
    const points: P2[] = [[b, foot], [a, foot], ...crest];
    fan(mesh, at(points, z), PLANK(i * 5, 0.8 + 0.35 * wobble(i * 9)), false);
    // The gaps between them, and a split.
    fan(mesh, [[b, foot, z], [b, top(b), z], [b + 0.008, top(b), -0.06], [b + 0.008, foot, -0.06]], LEDGE(i, 0.3));
    fan(mesh, [[middle, 0.62, z - 0.002], [middle - 0.006, 1.05 + 0.3 * wobble(i), z - 0.0025], [middle + 0.005, 0.62, z - 0.002]], LEDGE(i, 0.35));
  }
  for (const y of [0.92, 1.95]) {
    const tipped = place([0, y, -0.097], [0, 0, y > 1 ? 0.035 : -0.028]);
    const [w, h, d] = [0.37, 0.062, 0.014];
    const rings = [-d, d].map((z) => [[w, -h], [-w, -h], [-w * 0.99, h], [w * 0.99, h * 0.92]].map(([x, up]) => tipped(x!, up!, -z)));
    loft(mesh, rings, (_, i) => LEDGE(i + y * 9, i === 2 ? 1.35 : 1));
    for (const x of [-0.32, -0.17, 0, 0.16, 0.32]) knob(mesh, tipped(x, wobble(x * 9 + y) * 0.03 - 0.015, -0.018), [0.011, 0.011, 0.007], IRON(x * 50, 1.2), 5);
  }
  return mesh;
}

/** The panels of its leaf, counter-clockwise: two tall ones clipped along the arch, one across, two below. */
const PANELS: readonly (readonly P2[])[] = [
  ...SIDES.flatMap((s) => [
    [[0.066, 1.506], [0.284, 1.506], [0.284, 2.068], [0.212, 2.2], [0.066, 2.298]] as P2[],
    [[0.066, 0.734], [0.284, 0.734], [0.284, 1.16], [0.066, 1.16]] as P2[],
  ].map((points) => (s > 0 ? points : points.map(([x, y]): P2 => [-x, y]).reverse()))),
  [[-0.276, 1.23], [0.276, 1.23], [0.276, 1.426], [-0.276, 1.426]],
];
const [BACK, FRONT, FLOOR] = [0.004, 0.05, 0.027];

function leaf(list: Part[]): void {
  const mesh = new PaintMesh();
  // Stiles, rails and mullions: all that lies between the panels, plank by plank.
  const wood: readonly (readonly P2[])[] = [
    ...SIDES.flatMap((s) => [
      [[0.284, 0.614], [0.384, 0.614], [0.386, 1.33], [0.284, 1.33]], [[0.284, 1.33], [0.386, 1.33], [0.388, 2.105], [0.284, 2.281]],
      [[0.066, 2.298], [0.212, 2.2], [0.25, 2.338], [0.066, 2.444]], [[0.212, 2.2], [0.284, 2.068], [0.284, 2.281], [0.25, 2.338]],
    ].map((points) => (s > 0 ? points : points.map(([x, y]) => [-x!, y!]).reverse()) as unknown as P2[])),
    [[-0.066, 1.506], [0.066, 1.506], [0.066, 2.444], [0, 2.482], [-0.066, 2.444]], [[-0.066, 0.734], [0.066, 0.734], [0.066, 1.16], [-0.066, 1.16]],
    [[-0.284, 0.614], [0.284, 0.614], [0.284, 0.734], [-0.284, 0.734]], [[-0.284, 1.16], [0.284, 1.16], [0.284, 1.23], [-0.284, 1.23]], [[-0.284, 1.426], [0.284, 1.426], [0.284, 1.506], [-0.284, 1.506]],
    [[-0.284, 1.23], [-0.276, 1.23], [-0.276, 1.426], [-0.284, 1.426]], [[0.276, 1.23], [0.284, 1.23], [0.284, 1.426], [0.276, 1.426]],
  ];
  wood.forEach((points, n) => fan(mesh, at(points, FRONT), BLUE(n * 3, 0.88 + 0.26 * wobble(n * 5))));
  PANELS.forEach((hole, n) => {
    const [low, rim, top] = [inset(hole, 0.017), inset(hole, 0.03), inset(hole, 0.047)];
    // Dark where it goes down, lighter where the field comes up again: that is what reads from across a room.
    band(mesh, at(hole, FRONT), at(low, FLOOR), (i) => GROOVE(n * 9 + i, 1 + 0.5 * wobble(i)));
    band(mesh, at(low, FLOOR), at(rim, FLOOR), (i) => GROOVE(n * 9 + i, 0.7));
    band(mesh, at(rim, FLOOR), at(top, 0.043), (i) => FIELD(n * 9 + i, 1.5));
    fan(mesh, at(top, 0.043), FIELD(n * 11, 0.86 + 0.2 * wobble(n)));
  });
  // Splits in the paint.
  for (const [x, y, long] of [[-0.19, 1.62, 0.09], [0.17, 1.6, 0.13], [0.21, 1.97, 0.07], [-0.2, 0.9, 0.08], [0.16, 0.86, 0.1]] as const) fan(mesh, [[x, y - long, 0.0445], [x + 0.006, y, 0.0448], [x + 0.002, y + long, 0.0445]], GROOVE(x * 70, 0.8));
  // Its edge, and its back with two battens, for when it stands open.
  const [front, back] = [at(LEAF, FRONT), at(LEAF, BACK)];
  band(mesh, back, front, (i) => BLUE(60 + i, i === LEAF.length - 1 ? 0.5 : 0.8));
  fan(mesh, back, BLUE(70, 0.62), true);
  for (const y of [0.86, 1.62, 2.02]) mesh.box(-0.005, y, -0.004, 0.7, 0.085, 0.018, BLUE(80 + y, 0.95), "");
  for (const y of [0.9, 2.06]) mesh.box(HINGED, y - 0.05, 0.056, 0.12, 0.032, 0.012, RING(y * 10, 0.8), "");
  list.push({ bone: "leaf", mesh });
}
const HINGED = -0.33;

/** A face that sleeps, cast in black iron, with a ring through its ears. */
function knocker(list: Part[]): void {
  const [iron, lids, ring] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const own = place(FACE);
  const plate = Array.from({ length: 10 }, (_, i): P2 => [Math.sin((-i / 10) * TURN) * 0.084 + FACE[0], Math.cos((-i / 10) * TURN) * 0.112 + FACE[1]]);
  band(iron, at(plate, 0.05), at(inset(plate, 0.008), 0.062), (i) => IRON(i, 1.1));
  fan(iron, at(inset(plate, 0.008), 0.062), IRON(3, 0.8));
  face(iron, own, { w: 0.071, h: 0.099, d: 0.07, skin: IRON(1, 2.7), shade: IRON(2, 1.5), hollow: IRON(4, 0.35), eyes: 0, nose: 0.34 });
  // Brows, and eyes behind lids: cold when they open.
  for (const s of SIDES) {
    tube(iron, [own(s * 0.052, 0.036, 0.05), own(s * 0.03, 0.047, 0.064), own(s * 0.011, 0.034, 0.07)], [0.004, 0.0075, 0.005], IRON(20 + s, 1.9), 4);
    const almond = (w: number, h: number, z: number): Vec3[] => Array.from({ length: 8 }, (_, i) => own(s * 0.0285 + Math.sin((-i / 8) * TURN) * w, 0.016 + Math.cos((i / 8) * TURN) * h, z - Math.abs(Math.sin((i / 8) * TURN)) * 0.007));
    fan(iron, almond(0.019, 0.0125, 0.066), { color: COLD, glow: 1.5, map: FINE_STROKES });
    fan(iron, almond(0.0065, 0.0085, 0.0685), IRON(6, 0.2));
    const [low, high] = [almond(0.022, 0.0155, 0.067), almond(0.013, 0.008, 0.0755)];
    band(lids, low, high, (i) => IRON(i + 30, i > 2 && i < 6 ? 0.45 : 1.5));
    fan(lids, high, IRON(38, 1.7));
    knob(iron, [s * 0.08, EARS[1], EARS[2] - 0.012], [0.015, 0.02, 0.018], IRON(40 + s, 1.5), 6);
  }
  const hoop = Array.from({ length: 11 }, (_, i): Vec3 => {
    const a = ((i / 10) * 1.16 - 0.08) * Math.PI;
    return [-Math.cos(a) * 0.081, EARS[1] - Math.max(-0.02, Math.sin(a)) * 0.135 - (i === 5 ? 0.012 : 0), EARS[2] + 0.004 + 0.01 * Math.sin(a)];
  });
  tube(ring, hoop, hoop.map((_, i) => (i === 5 ? 0.0165 : 0.0098 + 0.002 * Math.sin((i / 10) * Math.PI))), (r, i) => RING(r * 5 + i, i % 2 ? 1.5 : 0.95), 6);
  // What it strikes on.
  knob(iron, [0, EARS[1] - 0.15, 0.058], [0.02, 0.018, 0.016], IRON(50, 1.3), 6);
  list.push({ bone: "leaf", mesh: iron }, { bone: "lids", mesh: lids }, { bone: "ring", mesh: ring });
}

/** Its lock: a plate, a round knob and a keyhole, all amber; and a knob on the inside. */
function lock(list: Part[]): void {
  const [mesh, dark] = [new PaintMesh(), new PaintMesh()];
  const plate: P2[] = [[LOCK.x - 0.041, 1.247], [LOCK.x - 0.028, 1.233], [LOCK.x + 0.028, 1.233], [LOCK.x + 0.041, 1.247], [LOCK.x + 0.041, 1.432], [LOCK.x + 0.026, 1.45], [LOCK.x - 0.026, 1.45], [LOCK.x - 0.041, 1.432]];
  band(mesh, at(plate, 0.05), at(inset(plate, 0.007), 0.064), () => T.amber);
  fan(mesh, at(inset(plate, 0.007), 0.064), { ...T.amber, color: hex("#c97f1c") });
  const turned = (y: number, from: number, way: number, size = 1): void => {
    const ring = (r: number, z: number): Vec3[] => Array.from({ length: 9 }, (_, i) => [LOCK.x + Math.sin((-i / 9) * TURN * way) * r * size, y + Math.cos((i / 9) * TURN) * r * size, from + z * way]);
    const rings = [ring(0.017, 0), ring(0.017, 0.012), ring(0.039, 0.024), ring(0.043, 0.04), ring(0.029, 0.057), ring(0.004, 0.062)];
    for (let i = 0; i + 1 < rings.length; i++) band(mesh, rings[i]!, rings[i + 1]!, () => T.amber);
  };
  turned(1.383, 0.062, 1);
  turned(1.345, 0.006, -1, 1.05);
  const hole = Array.from({ length: 7 }, (_, i): Vec3 => [LOCK.x + Math.sin((-i / 7) * TURN) * 0.0115, 1.301 + Math.cos((i / 7) * TURN) * 0.0115, 0.0655]);
  fan(dark, hole, IRON(60, 0.25));
  fan(dark, [[LOCK.x - 0.005, 1.297, 0.0655], [LOCK.x - 0.0105, 1.262, 0.0655], [LOCK.x + 0.0105, 1.262, 0.0655], [LOCK.x + 0.005, 1.297, 0.0655]], IRON(61, 0.25));
  list.push({ bone: "leaf", lit: "weak", mesh }, { bone: "leaf", mesh: dark });
}

/** What lies behind it: arch within arch, cold at the edge and then nothing at all. */
function dark(): PaintMesh {
  const mesh = new PaintMesh();
  const night = (color: string, glow = 0): Look => ({ color: hex(color), map: FINE_STROKES, ...(glow && { glow }) });
  const steps = [[0, -0.002], [0.026, -0.012], [0.062, -0.02], [0.1, -0.028], [0.16, -0.036]] as const;
  const looks = [{ color: COLD, glow: 1.3, map: FINE_STROKES }, night("#2c4a80", 0.5), night("#131d3a", 0.16), night("#090c1c", 0.06)];
  steps.slice(0, -1).forEach(([d, z], i) => {
    const [e, y] = steps[i + 1]!;
    band(mesh, at(inset(INSIDE.map(([x, up]): P2 => [x, up + (up < 1 ? 0.017 : 0)]), d + 0.001), z), at(inset(INSIDE.map(([x, up]): P2 => [x, up + (up < 1 ? 0.017 : 0)]), e), y), () => looks[i]!);
  });
  fan(mesh, at(inset(INSIDE.map(([x, up]): P2 => [x, up + (up < 1 ? 0.017 : 0)]), 0.16), -0.036), { color: hex("#04050c"), glow: 0.01, map: FINE_STROKES });
  return mesh;
}

/** Somebody who comes through: no more of him than a hunched back, two hands on the sill, and eyes. */
function comer(): PaintMesh {
  const mesh = new PaintMesh();
  const to = place([SILL[0], SILL[1], SILL[2] - 0.012], [0, 0, 0], SMALL);
  const shade = shades("#10101f", 0.2, Skin.plaster);
  tube(mesh, [to(0, 0.02, -0.12), to(0, 0.26, -0.1), to(0.02, 0.44, 0), to(0.02, 0.42, 0.17), to(0, 0.32, 0.27)], [0.13, 0.17, 0.165, 0.13, 0.05].map((r) => r * SMALL), (r, i) => shade(r * 7 + i, 1 + 0.6 * wobble(i + r)), 7);
  for (const s of SIDES) {
    tube(mesh, [to(s * 0.12, 0.33, 0.02), to(s * 0.24, 0.27, 0.12), to(s * 0.19, 0.06, 0.27)], [0.05, 0.036, 0.024].map((r) => r * SMALL), shade(s + 30), 5);
    hand(mesh, place(to(s * 0.19, 0.07, 0.27), [-1.25, 0, 0], SMALL), s, shade(40 + s, 1.6), { palm: 0.07, long: 0.12, r: 0.011, spread: 0.3 });
    fan(mesh, Array.from({ length: 6 }, (_, i) => to(s * 0.052 + Math.sin((-i / 6) * TURN) * 0.026, 0.41 + Math.cos((i / 6) * TURN) * 0.019, 0.287)), { color: COLD, glow: 1.7, map: FINE_STROKES });
  }
  return mesh;
}

export function doorParts(): Part[] {
  const list: Part[] = [{ bone: "body", mesh: frame() }, { bone: "boards", mesh: boards() }, { bone: "dark", mesh: dark() }, { bone: "comer", mesh: comer() }];
  leaf(list);
  knocker(list);
  lock(list);
  return list;
}
