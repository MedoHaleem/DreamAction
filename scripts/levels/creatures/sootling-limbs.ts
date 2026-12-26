import { cross, norm, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, ring, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { curve } from "./sculpt";
import { add, C, charred, jointsOf, less, luck, pane, pinch, shard, sinews, wrap } from "./sootling-rig";
import { mix, SIDES, TURN } from "./terror-kit";

/** What of the Flue-Crawler is made of soot and sinew: ribs, neck, four long limbs, their brushes of wire, and its hands. */

/** How far along from `a` to `b` a point lies. */
const share = (p: Vec3, a: Vec3, b: Vec3): number => { const [u, v] = [less(b, a), less(p, a)]; return (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2); };

/**
 * Wires twisted into a stem, as on a sweep's brush: turn after turn of splinters, each as wide at its root as its share of the turn, so
 * that it is thick at the stem and frays into single wires. Each is one triangle, for its outline is drawn where its back is.
 */
function brush(mesh: PaintMesh, from: Vec3, to: Vec3, turns: number, long: number): void {
  const d = norm(less(to, from));
  const u = norm(cross(d, [0, 0, 1])), v = cross(d, u);
  const round = 16;
  const spoke = (a: number): Vec3 => add([u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)], v, Math.sin(a));
  for (let i = 0; i < turns * round; i++) {
    const [k, a] = [i / (turns * round), (i / round) * TURN + Math.floor(i / round) * 0.9];
    const stem = (at: number): Vec3 => add(mix(from, to, k), spoke(at), 0.028);
    // They stand off square in the middle and fan out at both ends, bent and broken by many flues.
    const lean = (k - 0.5) * 1.5 + 0.5 * (luck(i + 0.7) - 0.5);
    const out = norm(add(spoke(a + 0.5 * (luck(i + 0.11) - 0.5)), d, lean));
    const tip = add(stem(a), out, long * (0.72 + 0.34 * luck(i + 0.5)) * (1 - 0.18 * Math.abs(k - 0.5)));
    const share = (TURN / round) * 0.6;
    const [p, q] = [add(stem(a - share), d, 0.006 * (luck(i) - 0.5)), stem(a + share)];
    // Now one shows its face to the hand, now to the shoulder, or half of them would be black from either side.
    shard(mesh, i % 2 ? [p, q, tip] : [q, p, tip], [C.pitch, C.pitch, i % 5 ? C.wire : C.ash]);
  }
}
const collar = (mesh: PaintMesh, at: Vec3, way: Vec3, r: number): void => wrap(mesh, sinews([[...add(at, way, -0.016), r * 0.9], [...add(at, way, -0.006), r * 1.12], [...add(at, way, 0.008), r * 1.1], [...add(at, way, 0.018), r * 0.86]], { sides: 7, steps: 1, deep: 0 }), (r1, s) => (r1 === 1 && s % 3 === 0 ? C.ironLight : r1 === 0 ? C.pitch : C.rust));

interface Digit { from: Vec3; heading: number; long: number; high: number; thick: number }
/** One finger: up over its knuckles and down to a claw that stands on the floor. */
function digit(mesh: PaintMesh, { from, heading, long, high, thick }: Digit, toe = false): void {
  const way = (k: number, y: number): Vec3 => [from[0] + Math.sin(heading) * long * k, y, from[2] + Math.cos(heading) * long * k];
  const all = [[...from, thick * 0.85], [...way(0.3, from[1] + high), thick * 1.08], [...way(0.5, from[1] * 0.78 + high * 0.6), thick * 0.72], [...way(0.68, from[1] * 0.58 + high * 0.3), thick * 0.92], [...way(0.86, 0.026), thick * 0.55], [...way(1, 0), 0.0012]];
  // A toe has one joint less.
  const line = toe ? all.filter((_, i) => i !== 3) : all;
  wrap(mesh, sinews(line, { sides: 5, steps: 1, deep: 0.06 }), (r, s, p) => (r > line.length - 3 ? (r === line.length - 1 ? C.chalk : C.pitch) : charred(r === 1 || r === 3 ? 0.78 : s === 1 || s === 2 ? 0.55 : 0.34, p)));
}
function hand(mesh: PaintMesh, s: number): void {
  const [, y, z] = jointsOf("arm", s)[2];
  const x = Math.abs(jointsOf("arm", s)[2][0]);
  wrap(mesh, sinews([[s * x, y + 0.02, z - 0.012, 0.029], [s * (x + 0.002), y - 0.018, z + 0.022, 0.033], [s * (x + 0.006), 0.112, z + 0.058, 0.05], [s * (x + 0.01), 0.088, z + 0.096, 0.05], [s * (x + 0.01), 0.074, z + 0.12, 0.03]], { sides: 8, steps: 1, deep: 0.1, flat: 0.62 }), (r, i, p) => charred(i % 2 ? 0.25 : 0.62 - 0.04 * r, p));
  for (const [dx, dz, heading, long, high, thick] of [[-0.036, 0.065, -1, 0.155, 0.016, 0.018], [-0.024, 0.098, -0.32, 0.17, 0.034, 0.019], [0.006, 0.106, 0.02, 0.188, 0.042, 0.02], [0.036, 0.098, 0.42, 0.172, 0.034, 0.019], [0.046, 0.065, 1.04, 0.155, 0.018, 0.018]] as const) digit(mesh, { from: [s * (x + dx), 0.088, z + dz], heading: s * heading, long, high, thick });
}
/** The hind foot has a heel and stands on its whole sole, its toes turned out. */
function foot(mesh: PaintMesh, s: number): void {
  const [, y, z] = jointsOf("leg", s)[2];
  const x = Math.abs(jointsOf("leg", s)[2][0]);
  wrap(mesh, sinews([[s * x, y + 0.02, z + 0.01, 0.034], [s * (x + 0.003), y - 0.05, z - 0.004, 0.046], [s * (x + 0.006), 0.08, z + 0.004, 0.05], [s * (x + 0.034), 0.052, z + 0.092, 0.046], [s * (x + 0.044), 0.042, z + 0.126, 0.028]], { sides: 8, steps: 1, deep: 0.1, flat: 0.86 }), (_, i, p) => charred(i % 2 ? 0.25 : 0.56, p));
  // The heel.
  wrap(mesh, sinews([[s * (x + 0.004), 0.08, z - 0.004, 0.036], [s * (x + 0.002), 0.03, z - 0.02, 0.034], [s * (x + 0.002), 0.002, z - 0.022, 0.02]], { sides: 6, steps: 1, deep: 0.05 }).map((one, i, all) => (i === all.length - 1 ? pinch(one) : one)), (_, i, p) => charred(i % 2 ? 0.3 : 0.5, p));
  for (const [dx, dz, heading, long, high, thick] of [[0.008, 0.108, -0.1, 0.165, 0.016, 0.018], [0.034, 0.112, 0.36, 0.18, 0.02, 0.019], [0.052, 0.098, 0.8, 0.155, 0.016, 0.018], [0.044, 0.06, 1.3, 0.11, 0.01, 0.017]] as const) digit(mesh, { from: [s * (x + dx), 0.056, z + dz], heading: s * heading, long, high, thick }, true);
}

/** Two bones under one skin: the rings about the joint follow both. */
function limb(parts: Part[], [upper, lower]: [string, string], [a, b, c]: readonly [Vec3, Vec3, Vec3], one: readonly (readonly [k: number, r: number])[], two: readonly (readonly [k: number, r: number])[], bow: Vec3): void {
  const line = [...one.map(([k, r]) => [...add(mix(a, b, k), bow, Math.sin(Math.PI * k)), r]), ...two.map(([k, r]) => [...mix(b, c, k), r])];
  const rings = sinews(line, { sides: 8, steps: 1, deep: 0.17, twist: 0.9, up: [0, 0, 1] });
  const joint = one.length - 1;
  const hue = (from: number) => (r: number, i: number, p: Vec3): Rgb => charred((i % 2 ? 0.08 : 0.58) + (r + from === joint ? 0.3 : 0) + 0.1 * Math.sin(r * 2.3 + i), p);
  wrap(piece(parts, upper, "plain", (p) => ({ bone: lower, share: 0.5 * smooth(0.76, 1, share(p, a, b)) })), [pinch(rings[0]!), ...rings.slice(0, joint + 1)], hue(-1));
  wrap(piece(parts, lower, "plain", (p) => ({ bone: upper, share: 0.5 * smooth(0.24, 0, share(p, b, c)) })), rings.slice(joint), hue(joint));
}
export function limbs(parts: Part[]): void {
  for (const s of SIDES) {
    const [arm, leg] = [jointsOf("arm", s), jointsOf("leg", s)];
    limb(parts, [`arm${s}`, `fore${s}`], arm, [[-0.1, 0.034], [0, 0.06], [0.12, 0.058], [0.3, 0.043], [0.55, 0.036], [0.82, 0.037], [1, 0.045]], [[0.14, 0.041], [0.32, 0.038], [0.6, 0.036], [0.85, 0.03], [1, 0.03]], [s * 0.012, 0, 0.012]);
    limb(parts, [`thigh${s}`, `shin${s}`], leg, [[-0.12, 0.05], [0.12, 0.068], [0.4, 0.064], [0.7, 0.054], [0.88, 0.056], [1, 0.058]], [[0.13, 0.05], [0.32, 0.041], [0.6, 0.038], [0.85, 0.033], [1, 0.035]], [s * 0.01, 0, 0.02]);
    for (const [name, [, b, c], k0, k1, turns, long] of [[`fore${s}`, arm, 0.5, 0.83, 14, 0.126], [`shin${s}`, leg, 0.4, 0.8, 13, 0.144]] as const) {
      const wires = piece(parts, name);
      brush(wires, mix(b, c, k0), mix(b, c, k1), turns, long);
      collar(wires, mix(b, c, k1 + 0.07), norm(less(c, b)), 0.037);
    }
    hand(piece(parts, `hand${s}`), s);
    foot(piece(parts, `foot${s}`), s);
  }
}

/** A rib or a sinew: a ridge with two slopes, laid along a line with its back to the body's `middle`. */
function ridge(mesh: PaintMesh, line: readonly (readonly number[])[], middle: (p: Vec3) => Vec3, light = 0.72): void {
  const rows = line.map((p, i) => {
    const at: Vec3 = [p[0]!, p[1]!, p[2]!];
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const out = norm(less(at, middle(at)));
    const side = norm(cross(out, norm([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!])));
    return [add(at, side, -p[3]!), add(at, out, p[3]! * 1.15), add(at, side, p[3]!)] as const;
  });
  for (let i = 0; i + 1 < rows.length; i++) for (const k of [0, 1] as const) {
    const [p, q, r, u] = [rows[i]![k], rows[i + 1]![k], rows[i + 1]![k + 1]!, rows[i]![k + 1]!];
    const [low, high] = [(at: Vec3) => charred(0.12, at), (at: Vec3) => charred(light, at)];
    pane(mesh, p, q, r, u, k ? [high(p), high(q), low(r), low(u)] : [low(p), low(q), high(r), high(u)]);
  }
}

export function trunk(parts: Part[]): void {
  const chest = piece(parts, "chest");
  // What the ribs lie on goes black towards the pot.
  wrap(chest, [[-0.2, 0.86, 0.12, 0.13], [-0.06, 0.865, 0.165, 0.17], [0.08, 0.848, 0.17, 0.19], [0.18, 0.855, 0.145, 0.165], [0.25, 0.872, 0.09, 0.1], [0.29, 0.885, 0.05, 0.06]].map(([z, y, w, h]) => ring([0, 0, 0], w!, h!, 9).map(([x, , up]): Vec3 => [x, y! - up, z!])), (r, i, p) => (r < 2 ? C.pitch : charred(0.14 + 0.05 * (i % 2), p)));
  const middle = (p: Vec3): Vec3 => [0, 0.87, p[2]];
  for (const s of SIDES) {
    for (let i = 0; i < 6; i++) {
      const k = i / 5;
      const [w, h, z] = [lerp(0.158, 0.182, Math.sin(Math.PI * k * 0.8)), lerp(0.17, 0.21, Math.sin(Math.PI * k * 0.8)), lerp(0.215, -0.09, k)];
      // From the spine down and forwards to the breastbone.
      ridge(chest, Array.from({ length: 7 }, (_, n): number[] => { const a = lerp(0.24, 2.92, n / 6); return [s * Math.sin(a) * w, 0.852 + Math.cos(a) * h, z + 0.06 * Math.sin(a * 0.5) ** 2 - 0.03, 0.0135 - 0.003 * Math.abs(n / 3 - 1)]; }), middle, 0.7 - 0.45 * k);
    }
    // Shoulder blade, collarbone, and the cords from neck to shoulder.
    ridge(chest, curve([[s * 0.03, 1.005, 0.13, 0.014], [s * 0.1, 0.99, 0.12, 0.024], [s * 0.155, 0.91, 0.17, 0.022]], 2), middle, 0.8);
    ridge(chest, curve([[s * 0.02, 0.8, 0.285, 0.01], [s * 0.09, 0.835, 0.262, 0.014], [s * 0.155, 0.875, 0.225, 0.016]], 2), middle, 0.8);
    for (const [y, z] of [[0.955, 0.3], [0.915, 0.315]] as const) ridge(chest, curve([[s * 0.052, y, z, 0.007], [s * 0.095, y - 0.01, z - 0.045, 0.012], [s * 0.15, 0.905, 0.215, 0.015]], 2), middle, 0.75);
  }
  // Its breastbone, and thorns along its back.
  wrap(chest, sinews([[0, 0.79, 0.29, 0.012], [0, 0.72, 0.25, 0.024], [0, 0.665, 0.17, 0.022], [0, 0.635, 0.08, 0.014]], { sides: 6, steps: 1, up: [1, 0, 0], flat: 0.7 }), (_, i, p) => charred(i % 2 ? 0.3 : 0.65, p));
  const neck = piece(parts, "neck", "plain", ([, y, z]) => ({ bone: "head", share: smooth(0.27, 0.39, z + (y - 0.9) * 0.4) }));
  wrap(neck, sinews([[0, 0.872, 0.2, 0.09], [0, 0.874, 0.268, 0.078], [0, 0.9, 0.325, 0.07], [0, 0.955, 0.375, 0.07], [0, 1.02, 0.4, 0.08]], { sides: 10, steps: 1, deep: 0.2, twist: 0.5 }), (_, i, p) => charred(i % 2 ? 0.14 : 0.66, p));
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const at: Vec3 = [0, lerp(1.03, 0.985, smooth(0.2, 1, k)), lerp(0.02, 0.335, k)];
    const tall = 0.03 + 0.016 * luck(i + 3);
    wrap(k > 0.7 ? neck : chest, [ring(add(at, [0, -0.02, 0]), 0.016, 0.024, 4), pinch(ring(add(at, [0, tall, -0.022]), 0.01, 0.01, 4))], (r, _, p) => (r ? C.chalk : charred(0.4, p)));
  }
}
