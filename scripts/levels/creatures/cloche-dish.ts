import { blend, hex, type PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { bell, clouds, type Knot, rod, silver, spun } from "./cloche-paint";
import { waiting } from "./cloche-teeth";
import { piece } from "./opera-chamber";
import type { Place } from "./terror-kit";

/** The dish of the Silver-Cloche: broad brim, shallow bowl, a floor stained by years of dinners, and the burner with its fire. */

const flat: Place = (x, y, z) => [x, y, z];
export const FIRE = 0.03;
const byFire: Place = (x, y, z) => [x, y, z + FIRE];
const STAIN = hex("#3b1e0c"), GREASE = hex("#6e3a12"), GLOW = hex("#c06a1e");

/** The nearer to the fire, the warmer; rings where plates have stood, and smears between them. */
const floor = ({ p, n, r }: { p: Vec3; n: Vec3; r: number }): Rgb => {
  const smear = clouds([p[0] * 1.6, p[1], p[2] * 1.6], 0.06, 5);
  const warm = blend(blend(STAIN, GREASE, smooth(0.25, 0.7, smear)), GLOW, 0.8 * bell(r - 0.09, 0.085) * (0.6 + 0.8 * smear));
  const bare = silver(p, n, { worn: 0.8, dark: 0.35, seed: 8 });
  return scale(blend(warm, bare, smooth(0.235, 0.285, r + (smear - 0.5) * 0.06)), 1 - 0.45 * bell(r - 0.268, 0.014));
};

export function dish(list: Part[]): PaintMesh {
  const plate = piece(list, "body", "sculpt");
  // Below: a foot to stand on, a bowl, and the neck under the brim, which lies in its shade.
  spun(plate, flat, [[0, 0.319], [0.172, 0.313], [0.188, 0.318], [0.238, 0.342], [0.272, 0.376], [0.292, 0.396], [0.35, 0.41]], 18, ({ p, n, r, y }) => silver(p, n, {
    worn: 0.6, seed: 1, dark: 0.62 * smooth(0.28, 0.3, r) * smooth(0.352, 0.335, r) + 0.3 * smooth(0.345, 0.315, y),
  }));
  spun(plate, flat, [[0.348, 0.409], [0.354, 0.419], [0.345, 0.428], [0.332, 0.4215], [0.292, 0.4155], [0.278, 0.412], [0.264, 0.397], [0.228, 0.391], [0.16, 0.389], [0.095, 0.389]], 28, ({ r, ...spot }) => (r > 0.275
    ? silver(spot.p, spot.n, { worn: 0.42, seed: 1, dark: 0.35 * bell(r - 0.331, 0.005) + 0.16 * smooth(0.3, 0.275, r) }) : floor({ r, ...spot })));
  waiting(plate);
  return plate;
}

const BRASS = hex("#9a6a2c"), BRONZE = hex("#4a2f1f"), GILT = hex("#cfa765");
export function fire(list: Part[]): void {
  const burner = piece(list, "burner", "sculpt");
  spun(burner, byFire, [[0.112, 0.388], [0.114, 0.4], [0.106, 0.406], [0.092, 0.408], [0.089, 0.42], [0.08, 0.427], [0.064, 0.427], [0.056, 0.42], [0, 0.42]], 14, ({ p, n, r, y }) => {
    const c = blend(BRONZE, BRASS, smooth(0.2, 0.9, clouds(p, 0.03, 2) + 0.35 * n[1]));
    return blend(scale(blend(c, GILT, 0.8 * smooth(0.55, 1, n[1]) * bell(r - 0.105, 0.012) + 0.7 * bell(r - 0.075, 0.012)), 1 - 0.6 * bell(y - 0.408, 0.004)), STAIN, r < 0.058 ? 0.7 : 0);
  });
  // The fire: coals in a ring, a heart, and tongues that lick up past it, each on a bone of its own.
  const [core, deep, pale] = [hex("#ffb02e"), hex("#b8600c"), hex("#ffe6a4")];
  const heat = (from: number, to: number) => (p: Vec3, n: Vec3): Rgb => {
    const k = (p[1] - from) / (to - from);
    return blend(blend(pale, core, smooth(0, 0.3, k)), deep, Math.min(1, smooth(0.3, 0.95, k) + 0.75 * smooth(0.45, 1, Math.abs(n[0])) * smooth(0, 0.25, k)));
  };
  const heart = piece(list, "heart", "weak");
  spun(heart, byFire, [[0.066, 0.424], [0.07, 0.438], [0.058, 0.456], [0.043, 0.474], [0.028, 0.49], [0, 0.505]], 12, ({ p, n }) => heat(0.42, 0.53)([p[0], p[1], p[2]], n), { warp: (p, a, y) => { const k = 1 + 0.16 * Math.sin(a * 5) * smooth(0.424, 0.45, y); return [p[0] * k, p[1], p[2] * k]; } });
  TONGUES.forEach(({ bone, a, r, high, wide, curl }) => {
    const mesh = piece(list, bone, "weak");
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r + FIRE];
    const line = [0, 0.18, 0.4, 0.62, 0.82, 1].map((k): Knot => {
      const w = wide * [0.75, 1, 0.86, 0.55, 0.27, 0.02][Math.round(k * 5)]!;
      return [x + curl * Math.sin(k * 4.2) * k * 0.035, lerp(0.432, 0.432 + high, k), z + 0.016 * Math.sin(k * 3 + a), w, w * 0.8];
    });
    rod(mesh, line, [0, 0, 1], heat(0.43, 0.44 + high), 6);
  });
}
/** The tallest stands in the middle, so that the middle of the fire is where the rules have it. */
export const TONGUES = [
  { bone: "flame", a: 0, r: 0, high: 0.172, wide: 0.036, curl: 0.5 }, { bone: "lick0", a: -1.35, r: 0.036, high: 0.118, wide: 0.025, curl: -1 },
  { bone: "lick1", a: 1.35, r: 0.036, high: 0.104, wide: 0.025, curl: 1 }, { bone: "lick2", a: 0.25, r: 0.036, high: 0.076, wide: 0.024, curl: 0.7 },
] as const;
