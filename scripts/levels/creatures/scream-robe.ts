import { blend, hex, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { curve, sheet, strand } from "./sculpt";

/**
 * The velvet robe: one soft sheet round the body. Behind and at the sides it falls in folds; in front, cloth hangs in scoops
 * below the throat and is drawn across from both shoulders. Metres, on the creature's own axes.
 */

/** Height, half width and half depth of the body under the folds. */
const BODY = curve([
  [0, 2.4, 1.24], [0.045, 2.436, 1.28], [0.12, 2.39, 1.265], [0.26, 2.26, 1.2], [0.5, 2.12, 1.1], [1.1, 1.88, 0.95],
  [1.65, 1.81, 0.87], [2.02, 1.82, 0.85], [2.31, 1.94, 0.75], [2.53, 1.88, 0.64], [2.73, 1.13, 0.46], [2.81, 0.3, 0.25],
], 8);
const body = (y: number): [number, number] => {
  let i = 1;
  while (i < BODY.length - 1 && BODY[i]![0]! < y) i++;
  const [a, b] = [BODY[i - 1]!, BODY[i]!];
  const t = Math.min(1, Math.max(0, (y - a[0]!) / (b[0]! - a[0]!)));
  return [a[1]! + (b[1]! - a[1]!) * t, a[2]! + (b[2]! - a[2]!) * t];
};

/** A fold drawn in the front elevation: x, y, half breadth, how far it stands out. */
type Fold = readonly (readonly [x: number, y: number, wide: number, high: number])[];
const folds: Fold[] = [];
const HANG = 0.62;
/** How the cloth sags below the throat: 0 in the middle, 1 where the scoops hang from the folds beside them. */
const sag = (x: number): number => Math.min(1, Math.abs(x) / 0.85) ** 1.45;
// Where the middle of each hangs, how far it leans to one side, how high its crest is.
for (const [middle, lean, high] of [[1.87, 0, 0.12], [1.66, -0.1, 0.075], [1.5, 0.12, 0.13], [1.24, -0.07, 0.085], [1.02, 0.08, 0.1]] as const) {
  folds.push([-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => {
    const x = k * (0.45 + middle * 0.2) + lean * (1 - k * k);
    // It is tight where it hangs from, on one side more than on the other.
    return [x, middle + HANG * sag(x - lean * 0.5), 0.17, high * (1 - 0.75 * Math.abs(k) ** 1.5) * (1 + 3 * lean * k)] as const;
  }));
}
for (const s of [-1, 1]) {
  const over = s === 1 ? 0.04 : 0;
  folds.push(
    // Drawn from the shoulder across the body: the one from her left lies on top.
    [[s * 0.95, 2.5, 0.17, 0.12], [s * 0.78, 1.97, 0.17, 0.15 + over], [s * 0.6, 1.43, 0.16, 0.16 + over], [s * 0.33, 0.8, 0.17, 0.17 + over], [s * 0.02, 0.33, 0.16, 0.13 + over], [-s * 0.46, 0.05, 0.12, 0.05]],
    [[s * 1.23, 2.45, 0.12, 0.08], [s * 1.04, 1.95, 0.12, 0.1], [s * 0.87, 1.4, 0.115, 0.11], [s * 0.64, 0.8, 0.12, 0.12], [s * 0.42, 0.36, 0.13, 0.11], [s * 0.22, 0.03, 0.14, 0.07]],
    // Falling, and spreading over the floor.
    [[s * 1.24, 1.75, 0.03, 0], [s * 1.1, 1.25, 0.1, 0.07], [s * 0.93, 0.7, 0.13, 0.12], [s * 0.8, 0.3, 0.14, 0.12], [s * 0.74, 0.02, 0.17, 0.08]],
    [[s * 1.47, 2.42, 0.17, 0.12], [s * 1.38, 2.0, 0.16, 0.14], [s * 1.31, 1.28, 0.15, 0.13], [s * 1.25, 0.65, 0.17, 0.14], [s * 1.27, 0.2, 0.19, 0.13], [s * 1.36, 0.01, 0.21, 0.08]],
  );
}
interface Run { x: number; y: number; dx: number; dy: number; wide: number; high: number; wider: number; higher: number }
const runs: Run[][] = folds.map((fold) => {
  const line = curve(fold, 5);
  return line.slice(1).map((b, i) => {
    const a = line[i]!;
    return { x: a[0]!, y: a[1]!, dx: b[0]! - a[0]!, dy: b[1]! - a[1]!, wide: a[2]!, high: a[3]!, wider: b[2]! - a[2]!, higher: b[3]! - a[3]! };
  });
});
/** The higher of two folds, with a soft hollow where they meet. */
const join = (a: number, b: number): number => { const h = Math.max(0.03 - Math.abs(a - b), 0) / 0.03; return Math.max(a, b) + h * h * 0.0075; };
/** How far the drawn cloth stands out at a place in the front elevation. */
const drawn = (x: number, y: number): number => {
  let top = 0;
  for (const run of runs) for (const { x: ax, y: ay, dx, dy, wide, high, wider, higher } of run) {
    if (Math.abs(x - ax) > 0.55 || Math.abs(y - ay) > 0.55) continue;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const [u, v] = [x - ax - dx * t, y - ay - dy * t];
    // Cloth falls steeply on the side that hangs over, and runs out softly on the other.
    const lean = 1 + 0.35 * Math.sign(v) * Math.min(1, Math.abs(v) / (Math.hypot(u, v) + 1e-6) * 1.6);
    const far = Math.hypot(u, v) / Math.max(0.01, 1.45 * (wide + wider * t) * lean);
    // A narrow crest that runs out into a wide hollow.
    if (far < 1) top = join(top, ((high + higher * t) * (1 / (1 + 5 * far * far) - 1 / 6)) * 1.2);
  }
  return top;
};

/** How far the cloth stands out from the body: `round` is 0 in front and grows towards her left. */
const height = (round: number, y: number): number => {
  const [w] = body(y);
  const front = smooth(0.12, 0.5, Math.cos(round));
  const phase = (11 * round) / Math.PI + 0.2 * Math.sin(3 * round + 1) + 0.13 * Math.sin(5 * round + 1.7 * y) + 0.12 * Math.sin(2.3 * y + 2 * round);
  const ridge = Math.sqrt(Math.sin(Math.PI * phase) ** 2 + 0.012) ** 0.75;
  const deep = (0.085 + 0.12 * smooth(1.9, 0, y)) * (0.74 + 0.26 * Math.sin(5 * round + 2.2)) * smooth(2.8, 2.45, y);
  return deep * (ridge - 1) * (1 - 0.72 * front) + (front > 0 ? front * drawn(w * Math.sin(round), y) : 0) - 0.05 * front * smooth(0.3, 0, Math.abs(y - 0.1));
};
const at = (round: number, y: number): Vec3 => {
  const [w, d] = body(y);
  const [s, c] = [Math.sin(round), Math.cos(round)];
  const long = Math.hypot(s / w, c / d);
  const out = height(round, y);
  return [w * s + (out * s) / w / long, y, d * c + (out * c) / d / long];
};
/** The robe's surface behind a place in the front elevation, moved sideways into the nearest hollow. */
const hollow = (x: number, y: number): Vec3 => {
  let best: Vec3 | undefined, low = 9;
  for (let n = -6; n <= 6; n++) {
    const round = Math.asin(Math.max(-0.98, Math.min(0.98, (x + n * 0.015) / body(y)[0])));
    const deep = height(round, y) + 0.0008 * n * n;
    if (deep < low) [low, best] = [deep, at(round, y)];
  }
  return best!;
};

const [black, shadow, plum, wine, damask] = ["#12060f", "#26091a", "#451329", "#6d2039", "#9c4c5c"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb];
const [ember, bronze] = [hex("#ff4a22"), hex("#563629")];

export function robe(parts: Part[]): void {
  const drape: Part["bend"] = ([, y]) => ({ bone: "bust", share: smooth(0.1, 2.22, y) });
  // Closer together in front, where the cloth has most to show.
  const across = 176;
  const rounds = Array.from({ length: across }, (_, n) => { const a = (n / across) * Math.PI * 2; return a - 0.46 * Math.sin(a); });
  const ups = [0, 0.045, 0.1, 0.17, 0.25, ...Array.from({ length: 34 }, (_, i) => 0.33 + i * 0.064), 2.54, 2.66, 2.75, 2.81];
  // In front the rows of the net sag with the cloth, so that they run along the scoops and not across them.
  const level = ups.map((y) => rounds.map((round) => {
    const x = Math.abs(body(y)[0] * Math.sin(round));
    return Math.cos(round) < 0 ? y : y + HANG * sag(Math.min(0.5, x)) * smooth(1.5, 0.6, x) * smooth(0.5, 1.4, y) * smooth(2.8, 1.75, y);
  }));
  const high = level.map((row) => row.map((y, n) => height(rounds[n]!, y)));
  // Beside how high the cloth lies all around it, a place is a ridge or a hollow.
  const relief = (i: number, n: number): number => {
    let sum = 0, all = 0;
    for (let a = -2; a <= 2; a++) for (let b = -5; b <= 5; b++) {
      const row = high[i + a];
      if (!row) continue;
      sum += row[(n + b + across) % across]!;
      all++;
    }
    return high[i]![n]! - sum / all;
  };
  const rows = level.map((row) => row.map((y, n) => at(rounds[n]!, y)));
  sheet(piece(parts, "skirt", "sculpt", drape), rows, (i, n, face) => {
    const up = relief(i, n), y = level[i]![n]!;
    let c = blend(shadow, plum, smooth(-0.06, -0.015, up));
    c = blend(c, wine, smooth(-0.025, 0.015, up));
    c = blend(c, damask, 0.75 * smooth(0.012, 0.055, up));
    // It darkens to the floor and under the shoulders, and where it looks down.
    c = blend(c, black, 0.45 * smooth(0.5, 0, y) + 0.4 * smooth(2.1, 2.5, y));
    return scale(c, (0.55 + 0.45 * smooth(-0.07, 0.01, up)) * (1 - 0.3 * smooth(0, -0.6, face[1])));
  });

  const seam = piece(parts, "skirt", "threat", drape);
  for (const s of [-1, 1]) for (const line of [
    [[0.95, 1.98], [0.84, 1.68], [0.76, 1.42], [0.62, 1.1]], [[1.2, 1.5], [1.14, 1.15], [1.08, 0.85], [1.05, 0.55]],
  ]) {
    const points = curve(line, 4).map(([x, y]) => hollow(x! * s, y!));
    strand(seam, points.map((p, i) => {
      const thick = 0.0015 + 0.0165 * Math.sin((i / (points.length - 1)) * Math.PI);
      return [p[0], p[1], p[2] + 0.02, thick, thick];
    }), () => [0, 0, 1], (_, round) => blend(bronze, ember, smooth(-0.3, 0.4, Math.sin(round * Math.PI * 2))), 5);
  }
}
