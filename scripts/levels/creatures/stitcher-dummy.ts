import { blend, hex, norm, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { flow } from "./motion";
import { piece } from "./opera-chamber";
import { AMBER, blotch, bead, cord, darker, LINEN, shard, shell, STEEL, stitch, tone } from "./stitcher-paint";
import { mix, SIDES, TURN } from "./terror-kit";

/** The padded dummy of the Shadow-Stitcher: linen in panels, its seams and mends, the holes of its arms, the pincushion on its neck and the pins. */

/** Read off the pictures: height, half its width, how far it comes out in front and behind. */
const FORM = [
  [0.884, 0.272, 0.212, -0.215], [0.905, 0.292, 0.226, -0.23], [0.95, 0.309, 0.234, -0.242], [1.045, 0.309, 0.238, -0.238], [1.16, 0.262, 0.23, -0.212], [1.273, 0.219, 0.21, -0.168], [1.364, 0.224, 0.208, -0.17], [1.45, 0.252, 0.225, -0.195],
  [1.55, 0.281, 0.24, -0.213], [1.615, 0.296, 0.23, -0.219], [1.72, 0.318, 0.188, -0.216], [1.8, 0.33, 0.13, -0.198], [1.822, 0.316, 0.118, -0.188], [1.866, 0.2, 0.098, -0.16], [1.9, 0.126, 0.1, -0.137], [1.95, 0.113, 0.11, -0.124], [1.99, 0.108, 0.114, -0.118],
] as const;
const column = (n: 1 | 2 | 3): readonly (readonly [number, number])[] => FORM.map((row) => [row[0], row[n]] as const);
const [WIDE, FRONT, BACK] = [column(1), column(2), column(3)];
const bell = (x: number, middle: number, wide: number): number => Math.exp(-(((x - middle) / wide) ** 2));

/** The seams, by how far round from the front towards its left they run. */
const SEAMS = [0, 0.6, Math.PI / 2, 2.5, Math.PI, -2.5, -Math.PI / 2, -0.6] as const;
const nearest = (a: number): number => Math.min(...SEAMS.map((seam) => Math.abs(Math.atan2(Math.sin(a - seam), Math.cos(a - seam)))));

/** A point on its linen, `a` counted from the front towards its left, `out` metres off it. */
export function linen(a: number, y: number, out = 0): Vec3 {
  const [w, front, back] = [flow(WIDE, y), flow(FRONT, y), flow(BACK, y)];
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  const power = 0.86 - 0.2 * bell(y, 1.79, 0.07);
  const boxy = (v: number): number => Math.sign(v) * Math.abs(v) ** power;
  const [middle, half] = [(front + back) / 2, (front - back) / 2];
  // Breasts, the blades of its shoulders and its seat; the padding swells between the seams and is drawn in at the waist.
  const swell = 0.034 * bell(Math.abs(a), 0.52, 0.34) * bell(y, 1.535, 0.075) + 0.012 * bell(Math.abs(a), 2.45, 0.35) * bell(y, 1.68, 0.09) + 0.014 * bell(Math.abs(a), 2.6, 0.4) * bell(y, 1.0, 0.08);
  const padded = y < 1.86 ? 0.005 * smooth(0.02, 0.2, nearest(a)) - 0.004 * bell(nearest(a), 0, 0.03) : 0;
  const drawn = -0.007 * (bell(y, 1.36, 0.018) + bell(y, 1.262, 0.022)) * (0.4 + 0.6 * Math.abs(sin));
  const o = out + swell + padded + drawn;
  // The collar slants: it is cut lower in front.
  const slant = 0.3 * smooth(1.88, 1.99, y);
  const z = middle + boxy(cos) * (half + o);
  return [boxy(sin) * (w + o), y - slant * z, z];
}
/** How far round a point of its front lies that is seen `x` metres beside the middle. */
export function round(x: number, y: number): number {
  let [low, high] = [-Math.PI / 2, Math.PI / 2];
  for (let i = 0; i < 22; i++) { const middle = (low + high) / 2; if (linen(middle, y)[0] < x) low = middle; else high = middle; }
  return (low + high) / 2;
}
export const faces = (a: number, y: number): Vec3 => {
  const [p, q] = [linen(a, y), linen(a, y, 0.05)];
  return norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
};

/** Old linen: lighter where it swells, brown along its seams, stained, and dirty towards the hem. */
function cloth(a: number, y: number, p: Vec3): Rgb {
  const swell = 0.18 * bell(Math.abs(a), 0.5, 0.5) * bell(y, 1.6, 0.12) + 0.1 * bell(Math.abs(a), 0.4, 0.4) * bell(y, 1.0, 0.1);
  const side = 0.28 * smooth(0.9, 1.6, Math.abs(a)) - 0.24 * smooth(1.8, 2.7, Math.abs(a));
  const k = 0.7 + swell - side - 0.2 * bell(y, 1.31, 0.07) - 0.1 * bell(y, 1.43, 0.045) * smooth(1.3, 0.6, Math.abs(a)) - 0.14 * smooth(1.86, 1.92, y) * (1 - smooth(1.93, 1.99, y)) - 0.32 * smooth(1.02, 0.89, y) + 0.13 * blotch(p, 0.13) + 0.05 * blotch(p, 0.05, 2);
  const base = tone(LINEN, k);
  const stain = smooth(0.35, 0.75, blotch(p, 0.3, 5.2));
  const seam = y < 1.99 ? 0.85 * bell(nearest(a), 0, 0.016) : 0;
  return blend(blend(base, hex("#7d6234"), 0.55 * stain), LINEN[1]!, seam);
}

const HEIGHTS = [0.884, 0.905, 0.945, 0.99, 1.04, 1.1, 1.16, 1.215, 1.262, 1.31, 1.36, 1.405, 1.45, 1.49, 1.53, 1.57, 1.615, 1.665, 1.715, 1.765, 1.8, 1.822, 1.845, 1.868, 1.9, 1.945, 1.99];
const D = 0.028;
const ROUND = [0, D, 0.3, 0.6 - D, 0.6, 0.6 + D, 0.92, 1.24, Math.PI / 2 - D, Math.PI / 2, Math.PI / 2 + D, 2.05, 2.5 - D, 2.5, 2.5 + D, 2.82, Math.PI - D];
const COLUMNS = [...ROUND, Math.PI, ...ROUND.slice(1).reverse().map((a) => -a)];
export const atWaist: Part["bend"] = ([, y]) => ({ bone: "bust", share: smooth(1.17, 1.45, y) });

const NECK: Vec3 = [0, 1.985, 0];
function dummy(list: Part[]): void {
  const form = piece(list, "hips", "plain", atWaist);
  // The canvas of its neck is torn off, not cut.
  const rings = HEIGHTS.map((y, r) => COLUMNS.map((a, i): Vec3 => { const [px, py, pz] = linen(a, y); return [px, py + (r === HEIGHTS.length - 1 ? 0.007 * Math.sin(i * 2.4) + 0.007 * Math.sin(i * 1.3 + 2) : 0), pz]; }));
  // The collar is turned in, and goes down behind the cushion.
  const inside = [[0.86, 0.004], [0.8, -0.03]].map(([k, up]) => COLUMNS.map((a): Vec3 => { const [x, y, z] = linen(a, 1.99); return [x * k!, y + up!, 0.002 + (z - 0.002) * k!]; }));
  shell(form, [...rings, ...inside], (p, r, i) => (r === 0 ? LINEN[0]! : r >= HEIGHTS.length ? tone(LINEN, r === HEIGHTS.length ? 0.72 : 0.15) : r === HEIGHTS.length - 1 ? LINEN[4]! : cloth(COLUMNS[i]!, HEIGHTS[r]!, p)), "first", Skin.awning);
  // Between its legs the cloth has burst open over a dark hollow.
  const ragged = Array.from({ length: 15 }, (_, i) => { const k = (i / 14) * 2 - 1; return [0.3 * k, 0.888 + 0.088 * (1 - Math.abs(k) ** 2.4) * (0.86 + 0.14 * Math.sin(i * 2.7 + 1))] as const; });
  for (let i = 0; i < 14; i++) {
    const [[a, h], [b, g]] = [ragged[i]!, ragged[i + 1]!];
    const [p, q, r, s] = [linen(a, 0.8845, 0.012), linen(b, 0.8845, 0.012), linen(b, g, 0.012), linen(a, h, 0.012)];
    const [deep, edge] = [hex("#17110f"), hex("#54432f")];
    shard(form, [p, q, r], [deep, deep, edge]);
    shard(form, [p, r, s], [deep, edge, edge]);
    // Its edge is frayed and curls outwards.
    const [u, v] = [linen(b * 1.1, g + 0.011, 0.007), linen(a * 1.1, h + 0.011, 0.007)];
    shard(form, [s, r, u], [LINEN[5]!, LINEN[5]!, LINEN[2]!], Skin.awning);
    shard(form, [s, u, v], [LINEN[5]!, LINEN[2]!, LINEN[2]!], Skin.awning);
  }
  mends(form);
  for (const s of SIDES) armhole(list, s);
}

/** Whoever mended it did not care how it looked: long stitches over the seams, a cut over its heart, a patch on its hip. */
function mends(form: PaintMesh): void {
  const across = (a: number, y: number, tilt: number, long = 0.045): void => {
    const wide = long / 0.55;
    stitch(form, linen(a - wide / 2, y - tilt, 0.006), linen(a + wide / 2, y + tilt, 0.006), faces(a, y), 0.0042);
  };
  const runs: [number, number, number, number][] = [[0, 0.98, 1.9, 17], [0.6, 0.93, 1.8, 17], [-0.6, 1.68, 1.76, 3], [-0.6, 0.97, 1.33, 6], [Math.PI, 0.95, 1.84, 13], [2.5, 1.45, 1.7, 5], [-2.5, 0.95, 1.2, 4], [Math.PI / 2, 0.95, 1.55, 6], [-Math.PI / 2, 1.0, 1.6, 6]];
  runs.forEach(([a, from, to, count], run) => {
    for (let i = 0; i < count; i++) {
      const wild = Math.sin(i * 7.3 + run * 3.1);
      across(a, lerp(from, to, i / (count - 1)) + 0.012 * wild, 0.008 * Math.sin(i * 3.9 + run) + (i % 5 === 3 ? 0.012 : 0), 0.05 + 0.014 * wild);
    }
  });
  const cut = [[0.32, 1.795], [0.46, 1.765], [0.62, 1.748], [0.8, 1.745], [1.0, 1.752]] as const;
  cord(form, cut.map(([a, y]) => linen(a, y, 0.001)), 0.0035, () => LINEN[0]!);
  for (const a of [0.4, 0.5, 0.7, 0.8, 0.9]) stitch(form, linen(a - 0.015, 1.725, 0.003), linen(a + 0.02, 1.78, 0.003), faces(a, 1.75));
  // Creases, where thread pulls at the cloth and where the padding has sunk.
  for (const [a, y, b, h] of [[0.12, 1.255, 0.42, 1.19], [-0.15, 1.24, -0.42, 1.2], [0.3, 1.4, 0.42, 1.475], [-0.25, 1.395, -0.4, 1.46], [1.2, 1.4, 1.05, 1.5], [-1.2, 1.41, -1.0, 1.53], [0.95, 1.03, 0.7, 1.13], [0.2, 0.985, 0.47, 1.06], [-0.18, 0.99, -0.5, 1.09], [1.1, 1.62, 0.82, 1.66], [-1.08, 1.6, -0.8, 1.65], [2.7, 1.41, 2.4, 1.54], [-2.7, 1.41, -2.35, 1.52], [2.8, 1.05, 2.2, 1.13], [-2.8, 1.02, -2.3, 1.14], [0.75, 1.24, 1.05, 1.17]] as const) {
    stitch(form, linen(a, y, 0.004), linen(b, h, 0.003), faces((a + b) / 2, (y + h) / 2), 0.0055, LINEN[1], true);
  }
  // The patch: another cloth, sewn on askew.
  const at = (u: number, v: number, out: number): Vec3 => linen(-0.86 + u * 0.2 + v * 0.05, 1.045 + v * 0.062 - u * 0.014, out);
  const weave = (u: number, v: number): Rgb => tone([hex("#6d5a4c"), hex("#94806a")], 0.5 + 0.3 * u - 0.2 * v + 0.3 * Math.sin(u * 5 + v * 7));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const [u, v, U, V] = [(i / 3) * 2 - 1, (j / 3) * 2 - 1, ((i + 1) / 3) * 2 - 1, ((j + 1) / 3) * 2 - 1];
    const [p, q, r, s] = [at(u, v, 0.006), at(U, v, 0.006), at(U, V, 0.006), at(u, V, 0.006)];
    shard(form, [p, q, r], [weave(u, v), weave(U, v), weave(U, V)], Skin.awning);
    shard(form, [p, r, s], [weave(u, v), weave(U, V), weave(u, V)], Skin.awning);
  }
  for (const k of [-0.75, 0, 0.7]) for (const e of [-1, 1]) {
    stitch(form, at(k, e * 0.78, 0.008), at(k + 0.08, e * 1.25, 0.004), faces(-0.86, 1.045));
    stitch(form, at(e * 0.8, k, 0.008), at(e * 1.2, k + 0.1, 0.004), faces(-0.86, 1.045));
  }
}

/** Where an arm would begin there is a hole in a short stump, hemmed with a roll of cloth. Without `out` a point lies on the linen itself. */
function stump(s: number, a: number, k: number, out: number | null): Vec3 {
  const [y, z] = [1.728 + 0.093 * k * Math.cos(a), -0.038 + 0.08 * k * Math.sin(a)];
  if (out !== null) return [s * (flow(WIDE, Math.min(1.8, y)) + out), y, z];
  let [low, high] = [0.2, Math.PI - 0.2];
  for (let i = 0; i < 20; i++) { const middle = (low + high) / 2; if (linen(middle, y)[2] > z) low = middle; else high = middle; }
  return [s * (linen(low, y)[0] - 0.003), y, z];
}
function armhole(list: Part[], s: number): void {
  const mesh = piece(list, "bust");
  const N = 14;
  const rings = ([[1.16, null], [1.04, 0.004], [0.92, 0.008], [0.84, -0.002], [0.45, -0.001]] as const).map(([k, out]) => {
    const ring = Array.from({ length: N }, (_, i) => stump(s, (i / N) * TURN, k * (1 + 0.03 * Math.sin(i * 4.3 + s)), out));
    return s > 0 ? ring : ring.reverse();
  });
  shell(mesh, rings, (p, r) => (r === 0 ? LINEN[2]! : r < 3 ? tone(LINEN, 0.62 + 0.15 * blotch(p, 0.05)) : r === 3 ? hex("#33261d") : hex("#120d0f")), "last", Skin.awning);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TURN + 0.1 * Math.sin(i * 3);
    stitch(mesh, stump(s, a, 1.2, null), stump(s, a + 0.09, 0.9, 0.008), [s, 0, 0]);
  }
}

/** The pincushion glows from within: fat where it swells, dark where thread draws it in. Its middle is what a shot has to hit. */
function cushion(list: Part[]): void {
  const mesh = piece(list, "bust", "weak");
  const [N, lobes] = [24, 8];
  const drawn = (i: number): number => Math.abs(Math.cos((i / N) * lobes * Math.PI));
  const rings = [[-0.03, 0.82], [0, 0.97], [0.025, 1], [0.05, 0.88], [0.069, 0.62], [0.077, 0.32], [0.07, 0.08]].map(([up, r]) => Array.from({ length: N }, (_, i): Vec3 => {
    const a = (i / N) * TURN;
    const k = r! * 0.0955 * (0.86 + 0.14 * drawn(i) ** 0.6);
    const z = 0.004 + Math.cos(a) * k;
    return [Math.sin(a) * k, NECK[1] + 0.006 + up! * (0.94 + 0.06 * drawn(i)) - 0.27 * z, z];
  }));
  shell(mesh, rings, (p, r, i) => tone(AMBER, (r === 6 ? 0.05 : 0.12 + 0.62 * drawn(i) ** 0.7) * [0.35, 0.7, 0.95, 1.05, 1.1, 0.8, 0.3][r]! + 0.08 * blotch(p, 0.05)), "last");
  // The threads that draw it in, from its crown down into the collar.
  const drawing = piece(list, "bust");
  for (let k = 0; k < lobes; k++) {
    const i = ((k + 0.5) / lobes) * N;
    const line = [6, 5, 4, 3, 2, 1].map((r): Vec3 => { const [p, q] = [rings[r]![Math.floor(i) % N]!, rings[r]![Math.ceil(i) % N]!]; const m = mix(p, q, 0.5); return [m[0] * 1.05, m[1] + 0.003, 0.004 + (m[2] - 0.004) * 1.05]; });
    for (let n = 0; n < 5; n++) stitch(drawing, line[n]!, line[n + 1]!, norm([line[n]![0] + line[n + 1]![0], 0.09, line[n]![2] + line[n + 1]![2]]), 0.0026, hex("#3a1a08"));
  }
}

/** Where pins go in, and where their heads are: seven in the cushion, four in its shoulders, one of these a needle. */
const STUCK: readonly [Vec3, Vec3][] = [
  [[-0.066, 2.02, 0.035], [-0.132, 2.13, 0.08]], [[-0.04, 2.04, -0.03], [-0.075, 2.166, -0.08]], [[-0.005, 2.03, 0.05], [-0.011, 2.127, 0.09]], [[0.027, 2.05, 0], [0.045, 2.194, 0]],
  [[0.043, 2.02, 0.05], [0.077, 2.098, 0.12]], [[0.068, 2.03, -0.02], [0.141, 2.13, -0.05]], [[0, 2.03, -0.06], [0.02, 2.12, -0.15]],
  [[-0.238, 1.81, -0.02], [-0.35, 1.952, 0.01]], [[-0.195, 1.83, -0.05], [-0.249, 1.988, -0.09]], [[0.19, 1.83, -0.04], [0.271, 2.026, -0.07]], [[0.235, 1.81, -0.01], [0.333, 1.93, 0.03]],
];
const shine = (k: number): Rgb => tone(STEEL, 0.25 + 0.5 * k + 0.25 * Math.sin(k * 9));
function pins(list: Part[]): void {
  const [bristles, stuck] = [piece(list, "pins"), piece(list, "bust")];
  STUCK.forEach(([a, b], i) => {
    const mesh = i < 7 ? bristles : stuck;
    if (i !== 9) {
      cord(mesh, [a, b], 0.0042, shine);
      bead(mesh, b, 0.0125, (_, ring) => tone(STEEL, 0.3 + 0.24 * ring));
      return;
    }
    // The needle, with an eye in it, and its thread through the eye.
    const eye = [0.8, 0.86, 0.93, 0.985].map((k) => mix(a, b, k));
    cord(mesh, [a, mix(a, b, 0.4), eye[0]!], (k) => 0.004 + 0.003 * k, shine);
    const side = (k: number, s: number): Vec3 => [eye[k]![0] + s * 0.0075, eye[k]![1] - s * 0.003, eye[k]![2]];
    cord(mesh, [eye[0]!, side(1, 1), side(2, 1), eye[3]!, side(2, -1), side(1, -1), eye[0]!], 0.0036, () => STEEL[2]!);
  });
}

export function body(list: Part[]): void {
  dummy(list);
  cushion(list);
  pins(list);
  // The bar in its hollow that both shears hang on.
  const bar = piece(list, "hips");
  cord(bar, [[-0.13, 0.93, -0.02], [0.13, 0.93, 0.02]], 0.03, () => darker(LINEN[0]!, 0.6), 6);
}
