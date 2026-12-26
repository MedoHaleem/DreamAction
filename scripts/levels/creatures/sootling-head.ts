import { blend, hex, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, ring, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { carve, curve, cover, egg, type Field, grid, limb, melt, open, skin } from "./sculpt";
import { add, along, C, charred, cloudy, HAT, luck, pane, pinch, shard, sinews, wrap } from "./sootling-rig";
import { SIDES, TURN } from "./terror-kit";

/** Its skull, sculpted; the jaw that hangs from it; the flame in its throat; and the piece of chimney it wears. */

const bone: Field = (x0, y, z) => {
  const x = Math.abs(x0);
  let d = egg(x, y, z, 0, 1.075, 0.452, 0.132, 0.125, 0.142);
  d = melt(d, egg(x, y, z, 0, 1.0, 0.535, 0.092, 0.085, 0.082), 0.05);
  // Cheekbones that run back to the ear, the brows, the ridge of the nose, and the gum its fangs stand in.
  d = melt(d, limb(x, y, z, [0.082, 0.985, 0.575], [0.122, 1.0, 0.46], 0.023, 0.018), 0.03);
  d = melt(d, limb(x, y, z, [0.012, 1.078, 0.612], [0.112, 1.07, 0.55], 0.02, 0.018), 0.025);
  d = melt(d, limb(x, y, z, [0, 1.06, 0.605], [0, 1.012, 0.632], 0.015, 0.011), 0.02);
  d = melt(d, egg(x, y, z, 0, 0.953, 0.565, 0.074, 0.028, 0.068), 0.025);
  // What is hollow: sockets, nose, temples, under the cheekbones.
  d = carve(d, egg(x, y, z, 0.065, 1.036, 0.632, 0.05, 0.048, 0.08), 0.01);
  d = carve(d, egg(x, y, z, 0.013, 0.985, 0.642, 0.0115, 0.022, 0.034), 0.008);
  d = carve(d, egg(x, y, z, 0.158, 1.055, 0.535, 0.04, 0.045, 0.06), 0.03);
  d = carve(d, egg(x, y, z, 0.122, 0.935, 0.55, 0.045, 0.034, 0.07), 0.025);
  return carve(d, egg(x, y, z, 0, 0.9, 0.5, 0.07, 0.045, 0.1), 0.02);
};
export const SOCKET: Vec3 = [0.066, 1.035, 0.574];

export function skull(mesh: PaintMesh): void {
  const net = skin(bone, grid(0.0075, 0.17, (x) => (x < 0.105 ? 0.016 : 0.03)), grid(0.9, 1.18, (y) => (y > 0.955 && y < 1.075 ? 0.0165 : 0.032)), grid(0.26, 0.69, (z) => (z > 0.54 ? 0.022 : 0.06)), ([x, y, z]) => y < 1.13 && !(z < 0.5 && y < 0.96 && Math.abs(x) < 0.08));
  cover(mesh, net, (p, n): Rgb => {
    const [x, y, z] = [Math.abs(p[0]), p[1], p[2]];
    const pit = z > 0.53 && Math.hypot((x - 0.066) / 0.047, (y - 1.037) / 0.044) < 0.98 ? 1 : Math.hypot((x - 0.011) / 0.014, (y - 0.985) / 0.024) < 1 && z > 0.6 ? 1 : 0;
    // Rubbed bright where bone stands out, streaked downwards, scorched by its own breath about the mouth.
    const streak = 0.16 * Math.sin(Math.atan2(p[0], z - 0.45) * 26 + y * 30) * Math.sin(y * 47);
    return blend(charred(0.6 * open(bone, p, n, 0.05) ** 1.4 + 0.16 * n[1] + 0.1 * Math.max(0, n[2]) + streak - 0.3 * smooth(0.96, 0.93, y), p), C.pitch, pit);
  });
  // Burnt out to the floor of the brow: seen when the chimney falls off.
  const crown = ring([0, 1.114, 0.455], 0.112, 0.125, 10);
  wrap(mesh, [crown, pinch(crown, [0, -0.05, 0])], (r, i) => (r ? C.pitch : blend(C.soot, C.ash, 0.5 * luck(i + 3))));
  for (const s of SIDES) {
    // The eye: white, a little too large, with a grey rim that lets it lie in its hole.
    const round = (r: number, out: number): Vec3[] => Array.from({ length: 9 }, (_, i): Vec3 => {
      const a = (i / 9) * TURN;
      return [s * SOCKET[0] + Math.cos(a) * r, SOCKET[1] + Math.sin(a) * r * 1.08, SOCKET[2] + out - Math.abs(Math.cos(a) * r) * 0.1];
    });
    wrap(mesh, [round(0.025, -0.006), round(0.0195, 0.004)], (r) => (r ? C.white : hex("#5c5a5e")), 0.35);
    wrap(mesh, [round(0.0195, 0.004), pinch(round(0.0195, 0.004), [0, 0, 0.004])], () => C.white, 1.3);
  }
}

/** A fang: three sides, bent, brown as smoked bone at its root. */
function fang(mesh: PaintMesh, root: Vec3, way: Vec3, wide: number, turn = 0): void {
  const base = [0, 1, 2].map((i): Vec3 => { const a = (i / 3) * TURN + turn; return [root[0] + Math.sin(a) * wide, root[1], root[2] + Math.cos(a) * wide]; });
  const tip = add(root, way);
  for (let i = 0; i < 3; i++) {
    const [p, q] = way[1] < 0 ? [base[(i + 1) % 3]!, base[i]!] : [base[i]!, base[(i + 1) % 3]!];
    shard(mesh, [p, q, tip], [C.boneDark, C.boneDark, C.bone]);
  }
}
export function fangs(upper: PaintMesh, lower: PaintMesh): void {
  for (let i = 0; i < 11; i++) {
    const a = lerp(-1.32, 1.32, i / 10);
    const long = 0.036 + 0.026 * luck(i * 3 + 1) + (i === 3 || i === 7 ? 0.014 : 0);
    fang(upper, [Math.sin(a) * 0.068, 0.941, 0.556 + Math.cos(a) * 0.064], [Math.sin(a) * 0.004, -long, 0.01 * Math.cos(a) - 0.004], 0.0105, a);
  }
  for (let i = 0; i < 10; i++) {
    const a = lerp(-1.25, 1.25, i / 9);
    const long = 0.034 + 0.022 * luck(i * 5 + 2) + (i === 2 || i === 7 ? 0.012 : 0);
    fang(lower, [Math.sin(a) * 0.058, lerp(0.79, 0.765, Math.cos(a)), 0.538 + Math.cos(a) * 0.056], [Math.sin(a) * 0.006, long, 0.012 * Math.cos(a)], 0.01, a);
  }
}

/** The jaw as one bow from ear to ear: [x, y, z, half its height, half its breadth]. */
export function mandible(mesh: PaintMesh): void {
  const half = [[0.1, 0.968, 0.478, 0.014, 0.016], [0.106, 0.9, 0.462, 0.018, 0.03], [0.1, 0.832, 0.474, 0.017, 0.04], [0.078, 0.784, 0.53, 0.014, 0.036], [0.046, 0.752, 0.578, 0.015, 0.038], [0, 0.745, 0.592, 0.021, 0.041]] as const;
  const line = curve([...half.map((p) => [...p]), ...half.slice(0, -1).reverse().map(([x, ...rest]) => [-x, ...rest])], 2);
  const rings = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const [dx, dy, dz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
    const long = Math.hypot(dx, dy, dz);
    // Outwards from the middle of the mouth, and across both.
    const [ox, oz] = [p[0]! / 0.11, (p[2]! - 0.47) / 0.12];
    const flat = Math.hypot(ox, oz) || 1;
    const out: Vec3 = [ox / flat, 0, oz / flat];
    const up: Vec3 = [(dy * out[2]) / long, (dz * out[0] - dx * out[2]) / long, (-dy * out[0]) / long];
    return Array.from({ length: 6 }, (_, k): Vec3 => {
      const t = (k / 6) * TURN + 0.3;
      const [c, n] = [Math.cos(t) * p[3]!, Math.sin(t) * p[4]!];
      return [p[0]! + out[0] * c + up[0] * n, p[1]! + up[1] * n, p[2]! + out[2] * c + up[2] * n];
    });
  });
  wrap(mesh, [pinch(rings[0]!), ...rings, pinch(rings[rings.length - 1]!)], (r, k, p) => charred((k === 0 || k === 1 ? 0.62 : k === 4 || k === 5 ? 0.4 : 0.16) - (r % 3 === 1 ? 0.26 : 0), p));
}

/** The throat: dark at the lips, and the deeper the redder with heat. It belongs to the skull above and to the jaw below. */
export function gullet(mesh: PaintMesh): void {
  const hues = [hex("#160d0c"), hex("#3a1a10"), hex("#6b3216"), hex("#8a4419")];
  const rows = [[0.95, 0.5, 0.09, 0.06], [0.88, 0.47, 0.084, 0.062], [0.81, 0.468, 0.072, 0.05], [0.762, 0.51, 0.05, 0.03]] as const;
  // Only its back and its sides, seen from in front: a wall before the flame would hide it.
  const point = (r: number, i: number): Vec3 => { const [y, z, w, d] = rows[r]!; const a = lerp(1.15, TURN - 1.15, i / 7); return [Math.sin(a) * w, y, z + Math.cos(a) * d]; };
  const hue = (r: number, i: number): Rgb => blend(hues[r]!, hues[0]!, Math.abs(i / 3.5 - 1) ** 2 * 0.8);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) pane(mesh, point(r, i), point(r, i + 1), point(r + 1, i + 1), point(r + 1, i), [hue(r, i), hue(r, i + 1), hue(r + 1, i + 1), hue(r + 1, i)]);
  // Its back, seen past the jaw.
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) pane(mesh, point(r, i + 1), point(r, i), point(r + 1, i), point(r + 1, i + 1), charred(i % 2 ? 0.1 : 0.4, point(r, i)));
}

/** Tongues of fire on a bed of embers: pale in its heart, amber where it is flame. */
export function flame(mesh: PaintMesh): void {
  const [heart, amber, deep] = [hex("#ffe9b0"), hex("#ffb02e"), hex("#e88a18")];
  const tongues = [[0, 0.5, 0.15, 0.03, 0.02], [0.03, 0.515, 0.112, 0.024, -0.02], [-0.032, 0.51, 0.122, 0.024, 0.024], [0.052, 0.49, 0.082, 0.018, 0.02], [-0.054, 0.492, 0.074, 0.018, -0.016], [0.006, 0.54, 0.078, 0.022, -0.018]] as const;
  for (const [n, [x, z, high, wide, bow]] of tongues.entries()) {
    const line = along(0, 1, 5).map((v): number[] => [x + bow * Math.sin(v * 3.4) * (0.4 + v), 0.768 + high * v, z - 0.02 * v + 0.012 * Math.sin(v * 5 + n), Math.max(0.0015, wide * Math.sin(Math.PI * Math.min(1, 0.3 + 0.7 * v)) ** 0.8)]);
    wrap(mesh, sinews(line, { sides: 5, steps: 1, deep: 0, up: [0, 0, 1] }), (r, i) => (r < 1 ? deep : r < 2 ? heart : r < 3 ? blend(heart, amber, i % 2 ? 0.8 : 0.3) : r < 4 ? amber : deep), 0);
  }
}

/** Three courses of brick over mortar, a rim of headers, and an iron cowl on four straps. */
export function chimney(parts: Part[]): void {
  const mesh = piece(parts, "hat");
  const [, , mid] = HAT;
  const round = (r: number, y: number, a: number): Vec3 => [Math.sin(a) * r, y, mid + Math.cos(a) * r];
  wrap(mesh, [[1.1, 0.127], [1.27, 0.108], [1.312, 0.12], [1.314, 0.098], [1.22, 0.09]].map(([y, r]) => ring([0, y!, mid], r!, r!, 10)), (r) => (r > 2 ? C.pitch : C.mortar));
  const under = ring([0, 1.112, mid], 0.128, 0.128, 10);
  wrap(mesh, [pinch(under, [0, 0.06, 0]), under], () => C.pitch);
  const brick = (a0: number, a1: number, y0: number, y1: number, r0: number, r1: number, n: number, closed: boolean): void => {
    const hue = blend(blend(C.brickDark, C.brick, Math.min(1, luck(n) * 1.25)), C.brickLight, 0.9 * luck(n + 40) ** 3);
    const [face, side] = [(p: Vec3): Rgb => blend(hue, C.soot, 0.85 * smooth(1.215, 1.12, p[1]) * (0.5 + cloudy(p, 2))), blend(hue, C.mortar, 0.55)];
    const [b, h] = [0.045, 0.006];
    const [o, i] = [[round(r0, y0, a0), round(r0, y0, a1), round(r1, y1, a1), round(r1, y1, a0)], [round(r0 + h, y0 + h, a0 + b), round(r0 + h, y0 + h, a1 - b), round(r1 + h, y1 - h, a1 - b), round(r1 + h, y1 - h, a0 + b)]] as const;
    pane(mesh, i[0]!, i[1]!, i[2]!, i[3]!, [face(i[0]!), face(i[1]!), blend(face(i[2]!), C.clayWorn, 0.25), blend(face(i[3]!), C.clayWorn, 0.25)]);
    for (const k of closed ? [0, 1, 2, 3] : [1, 2, 3]) pane(mesh, o[k]!, o[(k + 1) % 4]!, i[(k + 1) % 4]!, i[k]!, side);
  };
  for (const [row, [y0, y1, r0, r1, count]] of ([[1.124, 1.168, 0.134, 0.127, 8], [1.173, 1.217, 0.125, 0.12, 8], [1.222, 1.265, 0.119, 0.115, 8], [1.27, 1.316, 0.129, 0.13, 9]] as const).entries()) for (let i = 0; i < count; i++) {
    const [a0, a1] = [i + 0.035, i + 0.965].map((k) => ((k + (row % 2) * 0.5) / count) * TURN) as [number, number];
    const slip = 0.005 * (luck(row * 20 + i) - 0.5) * (row === 3 ? 1 : 2);
    const sinks = row === 3 ? 0 : 0.009 * (luck(row * 9 + i + 3) - 0.5);
    // The lowest have burnt into the skull and end unevenly.
    brick(a0, a1, y0 - (row === 0 ? 0.018 * luck(i + 7) : 0) + sinks, y1 + sinks, r0 + slip, r1 + slip, row * 11 + i, row === 3);
    if (row === 3) pane(mesh, round(r1 + slip, y1, a0), round(r1 + slip, y1, a1), round(0.1, y1 + 0.002, a1), round(0.1, y1 + 0.002, a0), blend(C.brick, C.soot, 0.5));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + 0.125) * TURN;
    wrap(mesh, sinews([[...round(0.107, 1.285, a), 0.016], [...round(0.1, 1.34, a), 0.013], [...round(0.098, 1.396, a), 0.015]], { sides: 4, steps: 1, deep: 0, flat: 0.6 }), (r) => (r === 1 ? C.iron : C.ironDark));
  }
  const cowl = piece(parts, "cowl");
  // Beaten sheet iron: its brim is bent here and there, its seams are light, its point is worn.
  const plate = (y: number, r: number): Vec3[] => ring([0, y, mid], r, r, 12).map(([x, h, z], i): Vec3 => [x * (1 + 0.03 * (luck(i + 60) - 0.5)), h + (r > 0.1 ? 0.009 * (luck(i + 80) - 0.5) : 0), z * (1 + 0.03 * (luck(i + 60) - 0.5))]);
  const hues = [C.pitch, C.ironDark, C.iron, C.iron, C.ironLight];
  wrap(cowl, [pinch(plate(1.39, 0.02)), plate(1.374, 0.156), plate(1.386, 0.163), plate(1.44, 0.084), pinch(plate(1.5, 0.004))], (r, i, p) => blend(hues[r]!, i % 3 ? (cloudy(p, 2) > 0.55 ? C.rust : C.ironDark) : C.ironLight, r < 2 ? 0 : i % 3 ? 0.45 * cloudy(p, 2) : 0.5));
}
