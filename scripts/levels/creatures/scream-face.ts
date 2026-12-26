import { blend, hex, norm, type PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { carve, cover, curve, egg, type Field, grid, limb, melt, type Net, open, skin, slope, strand } from "./sculpt";

/**
 * The face of the Silent Scream: a singer's, of cracked porcelain. It is sculpted in centimetres of a human head, upright, with
 * 0, 0, 0 between the ears at the height of the eyes, and then tipped back and made as large as she is.
 */
const SIZE = 0.066, TIP = 0.07;
const FROM: Vec3 = [0, 4.4, -0.02];
const [C, S] = [Math.cos(TIP), Math.sin(TIP)];
const turn = ([x, y, z]: Vec3): Vec3 => [x, y * C + z * S, z * C - y * S];
export const place = (p: Vec3): Vec3 => {
  const [x, y, z] = turn(p);
  return [x * SIZE + FROM[0], y * SIZE + FROM[1], z * SIZE + FROM[2]];
};
/** The way back, from the creature's metres to the face's centimetres. */
const back = ([x, y, z]: Vec3): Vec3 => {
  const [a, b] = [(y - FROM[1]) / SIZE, (z - FROM[2]) / SIZE];
  return [(x - FROM[0]) / SIZE, a * C - b * S, b * C + a * S];
};

const bell = (at: number, middle: number, wide: number): number => Math.exp(-(((at - middle) / wide) ** 2));

/** Half of the lips, from the middle of the upper one round the corner to the middle of the lower one: x, y, z, how full. */
const LIPS = curve([
  [0, -6.8, 8.78, 0.3], [0.45, -6.6, 8.82, 0.34], [1.05, -6.82, 8.56, 0.33], [1.6, -7.45, 8.05, 0.24], [1.98, -8.3, 7.45, 0.1],
  [1.8, -9.2, 7.5, 0.22], [1.25, -9.88, 7.85, 0.4], [0.55, -10.22, 8.12, 0.5], [0, -10.28, 8.18, 0.52],
], 3) as [number, number, number, number][];
const lips = (x: number, y: number, z: number): number => {
  if (Math.abs(y + 8.5) > 4 || z < 5 || x > 4.5) return 3;
  let near = 9;
  for (let i = 0; i < LIPS.length - 1; i++) {
    const [a, b] = [LIPS[i]!, LIPS[i + 1]!];
    near = Math.min(near, limb(x, y, z, a as unknown as Vec3, b as unknown as Vec3, a[3], b[3]));
  }
  return near;
};

const opening: Field = (x, y, z) => egg(x, y, z, 0, -8.5, 7.3, 1.76, 1.68, 4.4);

const EYE: Vec3 = [3.3, -0.2, 5.55];
const LID = 2.25;
/** Where the lashes of the closed eye lie, and the fold above it. */
const lashes = (x: number): number => -0.72 - 0.56 * (1 - ((x - 3.25) / 2.05) ** 2) + 0.13 * (x - 3.25);
const fold = (x: number): number => 0.35 + 0.72 * (1 - ((x - 3.3) / 2.1) ** 2) - 0.02 * (x - 3.3);

const helix = curve([[7.0, -0.9, 0.5, 0.26], [7.6, 0.9, 0.3, 0.3], [8.1, 1.75, -0.7, 0.32], [8.3, 0.9, -1.8, 0.3], [8.05, -0.9, -1.9, 0.28], [7.55, -2.6, -1, 0.3], [6.95, -3.5, -0.1, 0.42]], 2);

/** How far a point is from her skin. The same on both sides. */
export const head: Field = (side, y, z) => {
  const x = Math.abs(side);
  let d = egg(x, y, z, 0, 2.7, -0.8, 7, 7.9, 9.2);
  d = melt(d, egg(x, y, z, 0, -2.4, 1.2, 6.05, 8.6, 6.8), 3);
  // Jaw, chin and the flesh between them.
  d = melt(d, limb(x, y, z, [4.6, -5.9, -0.3], [0.8, -12.5, 6.8], 1.5, 1.1), 2.6);
  d = melt(d, egg(x, y, z, 0, -9.5, 4, 3.3, 2.8, 4.3), 1.8);
  d = melt(d, egg(x, y, z, 0, -12.75, 7.35, 1.35, 1.15, 1.4), 1.4);
  d = melt(d, egg(x, y, z, 0, -7.6, 4.3, 3.1, 2.9, 4.1), 1.8);
  // High cheekbones over a slight hollow, and a brow whose inner ends are drawn up.
  d = melt(d, egg(x, y, z, 3.8, -3.1, 4.4, 1.9, 1.3, 2.05), 3);
  d = carve(d, egg(x, y, z, 6.9, -7.4, 6.2, 1.6, 2.6, 2.4), 2.8);
  d = melt(d, limb(x, y, z, [0.9, 2.9, 7.7], [5.2, 2, 5.1], 0.8, 0.65), 1.5);
  d = carve(d, egg(x, y, z, 3.35, 0.25, 9.2, 2.65, 1.75, 2.3), 1.2);
  const eye = Math.hypot(x - EYE[0], (y - EYE[1]) * 1.06, z - EYE[2]) - LID;
  d = melt(d, eye, 0.4);
  // Nose.
  if (y < 5 && y > -8 && x < 4) {
    d = melt(d, limb(x, y, z, [0, 1.6, 7.6], [0, -3.05, 10.0], 0.44, 0.48), 1.1);
    d = melt(d, egg(x, y, z, 0, -3.25, 10.2, 0.54, 0.56, 0.7), 0.75);
    d = melt(d, limb(x, y, z, [0.5, -3.65, 9.5], [0.9, -3.95, 8.4], 0.33, 0.38), 0.75);
    d = melt(d, limb(x, y, z, [0, -3.75, 9.9], [0, -4.35, 8.5], 0.27, 0.34), 0.6);
    d = carve(d, egg(x, y, z, 0.5, -4.46, 9.1, 0.24, 0.46, 0.5), 0.14);
  }
  // Ears.
  if (x > 5 && Math.abs(y + 1) < 5) {
    d = melt(d, egg(x, y, z, 7.2, -0.7, -0.8, 0.5, 2.6, 1.5), 0.7);
    for (let i = 0; i < helix.length - 1; i++) {
      const [a, b] = [helix[i]!, helix[i + 1]!];
      d = melt(d, limb(x, y, z, a as unknown as Vec3, b as unknown as Vec3, a[3]!, b[3]!), 0.2);
    }
  }
  // Mouth: the lips swell out of the skin, then it is opened.
  d = melt(d, lips(x, y, z), 0.45);
  d = carve(d, opening(x, y, z), 0.2);
  // What is finer than a shape: folds, and the dip beneath the nose and under the lower lip.
  const front = smooth(3.5, 6, z);
  if (front > 0) {
    const lid = smooth(1.3, 1.8, x) * smooth(5.4, 4.9, x) * smooth(2.4, 1.9, Math.abs(y));
    if (lid > 0) {
      const line = y - lashes(x);
      d += lid * front * (0.09 * bell(line, -0.12, 0.2) + 0.17 * bell(y, fold(x) + 0.05, 0.34));
    }
    d += front * (0.12 * bell(x, 0, 0.32) * bell(y, -5.6, 0.6) - 0.05 * bell(x, 0.5, 0.2) * bell(y, -5.7, 0.65));
    d += front * 0.3 * bell(y, -11.2, 0.4) * bell(x, 0, 1.5);
    d += front * 0.08 * bell(x - 0.12 * (y - 3), 0.62, 0.2) * bell(y, 3.1, 0.7);
  }
  return d;
};

const [ivory, pearl, lilac, mauve, bruise, plum, wine, rose, soot] = ["#bfa6a9", "#d2bdb8", "#89709f", "#5c4578", "#352450", "#35103f", "#5a0b2a", "#c4687f", "#060209"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];

const flesh = (p: Vec3, n: Vec3): Rgb => {
  const [x, y, z] = [Math.abs(p[0]), p[1], p[2]];
  const near = open(head, p, n, 1.1), wide = open(head, p, n, 3.4);
  let c = blend(ivory, pearl, smooth(0.2, 0.9, n[2]) * smooth(-9, 4, y));
  // The sides and all that looks down fall into violet, as on the card.
  c = blend(c, lilac, 0.75 * smooth(0.75, 0.05, n[2]));
  c = blend(c, mauve, 0.6 * smooth(0.1, -0.8, n[1]));
  c = blend(c, bruise, 0.75 * smooth(1.5, -4, z));
  c = blend(c, rose, 0.24 * bell(x, 4.7, 1.7) * bell(y - 0.35 * (x - 4), -3.2, 1.2) + 0.16 * bell(x, 0, 0.9) * bell(y, -4, 0.8) + 0.12 * bell(x, 0, 1.4) * bell(y, -12.3, 1.2));
  // Smoke on the lids, deepest along the lashes and in the fold, drawn out towards the temples.
  if (z > 3 && Math.abs(y) < 4) {
    const u = (x - 3.35) / (x > 3.35 ? 2.7 : 2.05);
    const above = (y - lashes(Math.min(5.3, Math.max(1.3, x))) - 0.22 * Math.max(0, x - 4)) / (1 - 0.45 * u * u);
    const over = above > 0 ? smooth(3.1, 1.5, above) : smooth(-0.95, -0.1, above) * 0.75;
    c = blend(c, plum, 0.95 * over * smooth(1.15, 0.55, Math.abs(u)));
    c = blend(c, SHIMMER, 0.42 * bell(above, 0.95, 0.42) * bell(x, 3.1, 0.95) * smooth(6.6, 7.2, z));
  }
  c = blend(c, SCALP, smooth(-0.35, 0.15, hairline(x, y, z)));
  const lip = lips(x, y, z), mouth = opening(x, y, z);
  const red = Math.max(smooth(0.12, 0.02, lip), z > 2 ? smooth(0.62, 0.4, mouth) : 0);
  c = blend(c, blend(wine, rose, 0.35 * smooth(0.1, 0.8, n[2]) * smooth(-9, -10, y)), red);
  c = scale(c, (0.5 + 0.5 * near) * (0.62 + 0.38 * wide));
  c = blend(c, blend(plum, soot, 0.4), 0.5 * (1 - near) * (1 - red));
  // The dark of the mouth and of the nostrils.
  // The inner side of the lips looks at the middle of the mouth, and would catch the light as a pale ring.
  const far = Math.hypot(x, y + 8.5) || 1, inward = -(n[0] * p[0] + n[1] * (y + 8.5)) / far;
  c = blend(c, soot, smooth(0.3, 0.12, mouth) * Math.max(smooth(8.3 - 0.45 * x, 7.3 - 0.45 * x, z), smooth(0.45, 0.85, inward)));
  return blend(c, soot, smooth(0.22, 0.05, egg(x, y, z, 0.5, -4.46, 9.1, 0.24, 0.46, 0.5)));
};

const SCALP = hex("#2a1538");
/** Above 0 is hair: it begins in a low peak over the brow, runs round the temples and goes down in front of the ears. */
const hairline = (x: number, y: number, z: number): number => {
  const edge = 6.35 + 0.75 * smooth(0, 2.4, x) - 1.1 * smooth(3, 5.2, x);
  return Math.max(y - edge, smooth(4.4, 5.6, x) * (3 * (2.6 - z) + 3) - 3 - 2.2 * smooth(-2, -5, y));
};

const SHIMMER = hex("#b48ac4");
let made: Net | undefined;
const net = (): Net => (made ??= skin(
  head,
  grid(0.155, 9.2, (x) => 0.31 + 0.55 * smooth(4.8, 6.2, x)),
  grid(-16.4, 12, (y) => 0.3 + 0.3 * smooth(-10.9, -11.8, y) + 0.18 * bell(y, -2.6, 0.7) + 0.7 * smooth(3.6, 5, y)),
  grid(-6, 12, (z) => 0.8 - 0.5 * smooth(1.5, 5.5, z)),
  ([, y, z]) => z > (y < -4 ? -5.4 : -2.2),
));

/** The point of her skin straight behind x, y as seen from the front, a little `above` it. */
function on(x: number, y: number, above = 0): Vec3 {
  let z = 12.5;
  for (let i = 0; i < 60 && z > -2; i++) {
    const d = head(x, y, z);
    if (d < 0.004) break;
    z -= d * 0.8;
  }
  const n = slope(head, [x, y, z]);
  return [x + n[0] * above, y + n[1] * above, z + n[2] * above];
}

/** Everything below the corners of the mouth goes with the jaw. */
const jaw: Part["bend"] = (p) => {
  const [, y, z] = back(p);
  return { bone: "jaw", share: smooth(-6.9, -10.1, y) * smooth(-3.5, 2.5, z) };
};
const outward = (p: Vec3): Vec3 => slope(head, p, 0.3);

/** A strand in the face's own centimetres. */
function hair(mesh: PaintMesh, line: readonly (readonly number[])[], colour: (along: number, round: number) => Rgb, sides = 4, up: (p: Vec3) => Vec3 = outward): void {
  const ups = line.map(([x, y, z]) => turn(up([x!, y!, z!])));
  strand(mesh, line.map(([x, y, z, wide, thick]) => [...place([x!, y!, z!]), wide! * SIZE, thick! * SIZE]), (_, along) => ups[Math.round(along * (line.length - 1))]!, colour, sides);
}

export function face(parts: Part[]): void {
  const mask = piece(parts, "head", "sculpt", jaw);
  cover(mask, net(), flesh, place, turn);
  const ink = hex("#1c0c26"), brown = hex("#3b1f45");

  // Teeth: one arch of porcelain with fine gaps. And a tongue, low in the dark.
  const teeth = piece(parts, "head", "sculpt");
  for (let i = 0; i < 10; i++) {
    const a = (i - 4.5) * 0.225, middle = Math.abs(i - 4.5) / 4.5;
    const [x, z] = [Math.sin(a) * 1.95, 5.05 + Math.cos(a) * 2.3];
    const long = 0.7 - 0.2 * middle + (i === 4 || i === 5 ? 0.06 : 0), wide = 0.25 - 0.03 * middle;
    hair(teeth, [[0, 0.94], [0.4, 1.04], [0.82, 1.06], [1, 0.9]].map(([t, w]) => [x, -6.78 - long * t!, z, wide * w!, 0.17 * w!]), (along) =>
      scale(blend(hex("#efe2d6"), mauve, 0.12 + 0.72 * middle ** 1.5), 0.4 + 0.42 * along), 6, () => [Math.sin(a), 0, Math.cos(a)]);
  }
  const tongue = piece(parts, "head", "sculpt", jaw);
  hair(tongue, curve([[0, -10.1, 3.6, 0.8, 0.25], [0, -10, 4.8, 1.05, 0.28], [0, -10.15, 5.9, 0.85, 0.22], [0, -10.3, 6.5, 0.4, 0.1]], 3), (along) => scale(blend(soot, wine, 0.35 + 0.4 * Math.sin(along * Math.PI)), 0.3), 10, () => [0, 1, 0]);

  const brows = piece(parts, "brow", "sculpt");
  const lash = piece(parts, "head", "sculpt");
  for (const s of [-1, 1]) {
    // The line of the closed lids, and lashes that fan out from it.
    const rim = Array.from({ length: 13 }, (_, i) => {
      const x = 1.4 + (i / 12) * 4;
      const p = on(x, lashes(x) - 0.04 + (x > 4.9 ? (x - 4.9) * 0.55 : 0), 0.02);
      return [p[0] * s, p[1], p[2], 0.04 + 0.1 * smooth(0, 0.7, i / 12) * smooth(1, 0.84, i / 12), 0.06];
    });
    hair(lash, rim, () => ink, 5);
    const crease = Array.from({ length: 11 }, (_, i) => {
      const x = 1.7 + (i / 10) * 3.5, p = on(x, fold(x), 0.012);
      return [p[0] * s, p[1], p[2], 0.075 * Math.sin((i / 10) * Math.PI) ** 0.6 + 0.005, 0.05];
    });
    hair(lash, crease, () => plum, 4);
    for (let i = 0; i < 17; i++) {
      const k = i / 16, x = 1.8 + 3.4 * k;
      const root = on(x, lashes(x) - 0.03, 0.03);
      const long = 0.34 + 0.52 * k * (1 - 0.35 * k) + 0.05 * Math.sin(i * 2.4);
      const lean = -0.35 + 0.8 * k;
      const tip = (t: number): Vec3 => [root[0] + lean * long * t, root[1] - long * (0.75 * t - 0.42 * t * t), root[2] + long * (0.75 * t - 0.1 * t * t)];
      hair(lash, [0, 0.35, 0.7, 1].map((t) => { const p = tip(t); return [p[0] * s, p[1], p[2], 0.036 * (1 - t) + 0.005, 0.03 * (1 - t) + 0.005]; }), () => ink, 3, () => [0, 1, 0.3]);
    }
    // Brows of single hairs, drawn up in the middle.
    for (let i = 0; i < 26; i++) {
      const k = i / 25;
      const x = 1.0 + 4.5 * k;
      const y = 2.75 + 0.5 * Math.sin(k * 2.2) - 1.45 * k * k - 0.1 * k + 0.35 * (1 - k) ** 2 + (i % 2 ? 0.12 : -0.1) * (1 - k);
      const long = 1.05 - 0.35 * k;
      const lift = 0.62 - 1.05 * k;
      const line = [0, 0.33, 0.67, 1].map((t) => {
        const p = on(x + long * t * 0.85, y + long * lift * t - 0.15 * t * t, 0.045);
        return [p[0] * s, p[1], p[2], 0.15 * (1 - t) ** 0.6 * (0.72 + 0.4 * Math.sin(k * 2.6)) * (1 - 0.35 * k) + 0.008, 0.032 * (1 - t) + 0.008];
      });
      hair(brows, line, (along) => blend(ink, brown, along), 3);
    }
  }
}

/** Where the porcelain has cracked, as seen from the front: a branch begins on the line before it. Not the same on both sides. */
const CRACKS: readonly (readonly (readonly [x: number, y: number])[])[] = [
  [[4.15, -1.75], [3.85, -2.6], [4.35, -3.5], [4.0, -4.8], [4.55, -6.1], [4.1, -7.5], [4.35, -8.4]],
  [[4.35, -3.5], [5.05, -4.0], [5.3, -4.9]], [[4.0, -4.8], [3.25, -5.3], [3.05, -6.1]], [[4.55, -6.1], [5.0, -6.9]],
  [[-2.0, 6.5], [-2.5, 5.4], [-1.95, 4.6], [-2.45, 3.6]], [[-2.5, 5.4], [-3.5, 5.0], [-4.1, 4.0], [-4.9, 3.6]],
  [[-3.05, -1.8], [-2.85, -2.7], [-3.2, -3.8], [-2.95, -4.7]], [[-3.2, -3.8], [-3.9, -4.4], [-4.0, -5.2]],
  [[1.0, -11.2], [1.5, -11.9], [1.2, -12.7]],
];
/** Mended with gold, and the ember that burns below it: it lights up with every note, down her cheeks like tears. */
export function mended(parts: Part[]): void {
  const [gold, glow] = [piece(parts, "head", "sculpt", jaw), piece(parts, "head", "threat", jaw)];
  const [gilt, bronze, ember] = [hex("#f2c866"), hex("#94622a"), hex("#ff8a2a")];
  CRACKS.forEach((line, n) => {
    const branch = [1, 2, 3, 5, 7].includes(n);
    const points: number[][] = [];
    for (let i = 0; i < line.length - 1; i++) for (let k = 0; k < 3; k++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const shift = k ? 0.07 * Math.sin(n * 5 + i * 3 + k * 2.6) : 0;
      points.push([a[0] + ((b[0] - a[0]) * k) / 3 + shift, a[1] + ((b[1] - a[1]) * k) / 3 + shift * 0.4]);
    }
    points.push([...line[line.length - 1]!]);
    const seam = (mesh: PaintMesh, wide: number, high: number, colour: (along: number, round: number) => Rgb): void => {
      hair(mesh, points.map(([x, y], i) => {
        const t = i / (points.length - 1);
        const w = wide * (branch ? 0.5 : 1) * (0.75 + 0.3 * Math.sin(i * 2.1 + n)) * smooth(1.05, 0.55, t) * (branch ? 1 : smooth(-0.25, 0.2, t));
        return [...on(x!, y!, high), Math.max(0.012, w), wide * 0.55];
      }), colour, 4);
    };
    seam(gold, 0.18, -0.03, (_, round) => blend(bronze, gilt, smooth(-0.3, 0.6, Math.sin(round * Math.PI * 2))));
    seam(glow, 0.055, 0.05, () => ember);
  });
}

/** Neck and collarbones, in the same centimetres but upright and from the ground up, so that they do not tip with the head. */
const throat: Field = (side, y, z) => {
  const x = Math.abs(side);
  let d = limb(x, y, z, [0, 39, 0.8], [0, 58.5, -2.3], 5.3, 4.2);
  d = melt(d, egg(x, y, z, 0, 33.2, 4.6, 10.4, 8, 8.3), 3.4);
  d = melt(d, limb(x, y, z, [4.7, 59.5, -2], [1.1, 40.4, 6.6], 1.0, 0.75), 0.6);
  d = melt(d, limb(x, y, z, [1.2, 40, 7.4], [10.4, 41.8, 3.9], 0.85, 0.9), 0.9);
  d = melt(d, egg(x, y, z, 0, 48.6, 4.1, 0.9, 1.7, 1), 1.4);
  return carve(d, egg(x, y, z, 0, 40.6, 8.7, 1.1, 1.1, 1.5), 1.3);
};
export function neck(parts: Part[]): void {
  const mesh = piece(parts, "bust", "sculpt", ([, y]) => ({ bone: "head", share: smooth(3.15, 3.85, y) }));
  const gap = (): number => 1.05;
  const net = skin(throat, grid(0.525, 11.4, gap), grid(29, 60, gap), grid(-7.6, 14.4, gap), ([x, y, z]) => z > (y > 44 ? -3.4 : 0) && Math.abs(x) < 10);
  cover(mesh, net, (p, n) => {
    let c = blend(ivory, lilac, smooth(0.9, 0.15, n[2]));
    c = blend(c, mauve, 0.55 * smooth(0.55, -0.35, n[2]) + 0.3 * smooth(0, -0.7, n[1]));
    // The head keeps the light from what is right under it.
    c = blend(c, bruise, 0.85 * smooth(49, 55.5, p[1] - 0.35 * p[2]));
    c = blend(c, rose, 0.14 * bell(Math.abs(p[0]), 4, 3) * bell(p[1], 40, 3));
    return scale(c, (0.4 + 0.45 * open(throat, p, n, 2.4)) * (1 - 0.48 * smooth(45, 53, p[1])));
  }, ([x, y, z]) => [x * SIZE, y * SIZE, z * SIZE]);
}

const SKULL: Vec3 = [0, 2.7, -0.8], ROUND: Vec3 = [7, 7.9, 9.2];
/** Her hair springs from the line round her forehead, is swept back over the head and flicks out into the flames behind. */
export function tresses(parts: Part[]): void {
  const mesh = piece(parts, "head", "sculpt", (p) => ({ bone: "hair", share: smooth(4.5, -5, back(p)[2]) }));
  const [dark, wood, violet, silver] = ["#0f0716", "#2e1838", "#5a3868", "#a182b4"].map(hex) as [Rgb, Rgb, Rgb, Rgb];
  for (const s of [-1, 1]) for (let layer = 0; layer < 2; layer++) {
    const many = layer ? 11 : 15;
    for (let i = 0; i < many; i++) {
      const k = (i + (layer ? 0.75 : 0.25)) / many;
      // Where it springs from, as a direction from the middle of the head: across the forehead, then down the temple.
      const a = 1.62 * smooth(0, 0.78, k) * (0.55 + 0.45 * k), low = 0.52 - 0.16 * bell(k, 0.02, 0.12) - 1.05 * Math.max(0, k - 0.45) ** 1.25 * 2;
      const from = norm([Math.sin(a) * Math.cos(low), Math.sin(low), Math.cos(a) * Math.cos(low)]);
      const goal = norm([0.35 + 0.75 * k, 0.75 - 1.5 * k, -0.9]);
      const angle = Math.acos(Math.min(1, from[0] * goal[0] + from[1] * goal[1] + from[2] * goal[2]));
      const beat = Math.sin(i * 2.3 + layer * 1.9 + s);
      const line = Array.from({ length: 10 }, (_, n) => {
        const t = n / 9, way = t * (0.78 + 0.1 * beat);
        const [p, q] = [Math.sin((1 - way) * angle) / Math.sin(angle), Math.sin(way * angle) / Math.sin(angle)];
        const lift = 1.0 + (layer ? 0.05 : 0.02) + (0.2 + 0.05 * beat + 0.06 * layer) * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5) + 0.32 * smooth(0.6, 1, t) * (0.7 + 0.3 * beat);
        const swing = 0.55 * Math.sin(t * 5.2 + i * 1.7) * t;
        const v = [0, 1, 2].map((c) => from[c]! * p + goal[c]! * q);
        const wide = (layer ? 0.62 : 0.95) * smooth(-0.08, 0.3, t) * (1 - smooth(0.55, 1, t) * 0.97);
        return [s * (SKULL[0] + v[0]! * ROUND[0] * lift + swing * 0.5), SKULL[1] + v[1]! * ROUND[1] * lift + swing + 1.5 * smooth(0.65, 1, t) * (1 - k), SKULL[2] + v[2]! * ROUND[2] * lift, wide, wide * 0.55];
      });
      hair(mesh, line, (along, round) => {
        const top = Math.sin(round * Math.PI * 2);
        return blend(blend(dark, wood, smooth(-0.6, 0.3, top)), layer ? silver : violet, 0.8 * smooth(0.25, 1, top) * smooth(0, 0.35, along) * smooth(1, 0.6, along));
      }, 6, ([x, y, z]) => norm([x - SKULL[0], y - SKULL[1], z - SKULL[2]]));
    }
  }
  // Where the two sides part, one lock runs straight back.
  const parting = Array.from({ length: 9 }, (_, n) => {
    const t = n / 8, a = 0.98 - 1.95 * t, lift = 1.03 + 0.2 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.5);
    return [0.25 * Math.sin(t * 4), SKULL[1] + Math.cos(a) * ROUND[1] * lift, SKULL[2] + Math.sin(a) * ROUND[2] * lift, 1.15 * smooth(-0.05, 0.4, t) * smooth(1.02, 0.7, t), 0.5];
  });
  hair(mesh, parting, (_, round) => blend(dark, wood, smooth(-0.2, 1, Math.sin(round * Math.PI * 2))), 6, ([x, y, z]) => norm([x - SKULL[0], y - SKULL[1], z - SKULL[2]]));
  // Loose locks before the ears.
  const loose = [
    [[5.6, 3.6, 4.4, 0.2], [6.9, 1.4, 4.1, 0.42], [6.9, -2.4, 4.0, 0.5], [6.0, -6.2, 4.4, 0.4], [6.6, -9.6, 4.6, 0.3], [8.2, -11.2, 4.4, 0.16], [9.0, -10.2, 4.5, 0.02]],
    [[6.2, 2.6, 3.4, 0.2], [7.6, 0, 3.0, 0.5], [7.7, -4.2, 2.7, 0.55], [7.0, -8.6, 2.9, 0.45], [7.8, -12.6, 3.2, 0.36], [9.6, -14, 3.2, 0.18], [10.6, -12.8, 3.4, 0.02]],
  ];
  for (const s of [-1, 1]) loose.forEach((line, i) => {
    if (s < 0 && i === 0) line = line.map(([x, y, z, w]) => [x! + 0.3, y! * 0.86, z!, w!]);
    hair(mesh, curve(line, 4).map(([x, y, z, w]) => [x! * s, y!, z!, w!, w! * 0.6]), (along, round) => {
      const top = Math.sin(round * Math.PI * 2);
      return blend(blend(dark, wood, smooth(-0.6, 0.3, top)), i ? violet : silver, 0.75 * smooth(0.2, 1, top) * smooth(1, 0.5, along));
    }, 6, ([x, , z]) => norm([x * 0.5, 0, z]));
  });
}
