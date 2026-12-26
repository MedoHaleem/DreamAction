import { blend, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { type Corner, GRIME, grey, net, silver } from "./cloche-paint";
import type { Place } from "./terror-kit";

/** What was chased into the lid of the Silver-Cloche, and what has happened to it since: crests, a running vine with its curls, and scratches. */

type Skin = (a: number, y: number, out?: number) => { p: Vec3; n: Vec3 };
type Line = readonly (readonly [u: number, v: number])[];
const FOOT = 0.052;

/** One thin line on the lid. The light comes from above and from the left: that lip is worn a little brighter, in the other lies the grime of years. */
function line(mesh: PaintMesh, at: Place, skin: Skin, a0: number, points: Line, half: number, ends: readonly [number, number], colours: (p: Vec3, n: Vec3) => readonly [lit: Rgb, shaded: Rgb]): void {
  const zero = at(0, 0, 0);
  net(mesh, points.map(([u, v], i): Corner[] => {
    const [p, q] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [du, dv] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
    const k = i / (points.length - 1);
    const w = half * Math.min(1, ends[0] + smooth(0, 0.25, k), ends[1] + smooth(1, 0.7, k));
    return [1, -1].map((s): Corner => {
      const { p: point, n } = skin(a0 + (u - dv * w * s) / 0.3, v + du * w * s, 0.0016);
      const f = at(...n);
      const [lit, shaded] = colours(point, n);
      return { p: at(...point), n: [f[0] - zero[0], f[1] - zero[1], f[2] - zero[2]], c: blend(shaded, lit, smooth(-0.7, 0.7, s * (du * 0.9 + dv * 0.45))) };
    });
  }));
}
const chasedIn = (p: Vec3, n: Vec3): readonly [Rgb, Rgb] => { const metal = silver(p, n, { worn: 0.2 }); return [blend(metal, grey(0.9), 0.36), blend(metal, GRIME, 0.85)]; };

/** Part of a ring or, with `shrink`, of a spiral. */
const ringed = (u: number, v: number, r: number, from: number, turns: number, many: number, shrink = 1): Line => Array.from({ length: many + 1 }, (_, i) => {
  const [a, s] = [from + (i / many) * turns, r * (1 - (1 - shrink) * (i / many))];
  return [u + Math.cos(a) * s, v + Math.sin(a) * s] as const;
});
/** How much larger the crests are than they are written down, and where they sit, not quite evenly, clear of the hinge. */
const GROWN = 1.3;
const CRESTS = [0.5, -0.86, 1.82, -2.16];
/** The vine runs between the crests and up to the hinge: from where, to where. */
const VINES: readonly (readonly [number, number])[] = [[-0.6, 0.24], [0.76, 1.56], [-1.9, -1.12], [2.08, 2.8], [-2.8, -2.42]];

export function chased(mesh: PaintMesh, at: Place, skin: Skin): void {
  const plain = (a: number, points: Line, half: number, from = 0.2, to = 0.2): void => line(mesh, at, skin, a, points, half, [from, to], chasedIn);
  const draw = (a: number, points: Line, half: number, from?: number, to?: number): void => plain(a, points.map(([u, v]) => [u * GROWN, FOOT + (v - FOOT) * GROWN] as const), half, from, to);
  for (const a of CRESTS) {
    for (const s of [-1, 1]) {
      // Two wheels with a hub, side leaves of a lily above them, and a scroll that runs out along the rim.
      draw(a, ringed(s * 0.0225, FOOT + 0.024, 0.0175, Math.PI / 2 - s * 0.9, s * 6.1, 9), 0.0031, 1, 1);
      draw(a, ringed(s * 0.0225, FOOT + 0.024, 0.0085, 1, s * 5.2, 5, 0.5), 0.0026, 1, 0.4);
      draw(a, [[s * 0.004, FOOT + 0.04], [s * 0.012, FOOT + 0.054], [s * 0.026, FOOT + 0.061], [s * 0.035, FOOT + 0.054], [s * 0.031, FOOT + 0.047]], 0.0029);
      draw(a, [[s * 0.037, FOOT + 0.012], [s * 0.049, FOOT + 0.002], [s * 0.063, FOOT + 0.005], [s * 0.068, FOOT + 0.017], [s * 0.059, FOOT + 0.024], [s * 0.053, FOOT + 0.017]], 0.0029, 0.4, 0.3);
    }
    draw(a, [[0, FOOT + 0.024], [0, FOOT + 0.055], [0.001, FOOT + 0.084]], 0.0036, 0.6, 0);
  }
  for (const [n, [from, to]] of VINES.entries()) {
    const long = (to - from) * 0.3, bows = Math.max(1, Math.round(long / 0.058)), each = long / bows;
    const v = (u: number): number => FOOT + 0.017 + 0.013 * Math.cos((u / each) * Math.PI);
    const many = bows * 4;
    plain(from, Array.from({ length: many + 1 }, (_, i) => [(i / many) * long, v((i / many) * long)] as const), 0.0031, 0.2, 0.2);
    // In every bow a curl, now above the vine and now below it, no two of quite the same size.
    for (let i = 0; i < bows; i++) {
      const [u, up] = [(i + 0.62) * each, i % 2 ? -1 : 1], r = 0.0115 + 0.002 * Math.sin(i * 2.3 + n);
      plain(from, ringed(u, v(u) + up * (r + 0.002), r, (-up * Math.PI) / 2, up * 5.4, 6, 0.35), 0.0027, 0.7, 0.4);
    }
  }
  // Scratches: a dark line with the light caught beside it.
  const hurt = (p: Vec3, n: Vec3): readonly [Rgb, Rgb] => { const metal = silver(p, n); return [blend(metal, grey(0.95), 0.4), blend(metal, GRIME, 0.75)]; };
  for (const [a, points, half] of SCARS) line(mesh, at, skin, a, points, half, [0, 0], hurt);
}
const SCARS: readonly (readonly [number, Line, number])[] = [
  [0.42, [[0, 0.264], [0.02, 0.255], [0.039, 0.24], [0.052, 0.222], [0.059, 0.202]], 0.0026], [0.5, [[0.03, 0.178], [0.02, 0.166], [0.014, 0.154], [0.013, 0.142]], 0.0019],
  [-0.62, [[0, 0.238], [0.013, 0.226], [0.022, 0.212], [0.026, 0.196]], 0.0021], [-1.62, [[0, 0.226], [0.018, 0.23], [0.036, 0.225], [0.049, 0.213], [0.054, 0.198]], 0.0026],
  [2.0, [[0, 0.225], [0.018, 0.224], [0.033, 0.215], [0.044, 0.196]], 0.0025], [-2.5, [[0, 0.24], [0.006, 0.222], [0.017, 0.207], [0.034, 0.196]], 0.0021],
  [0.05, [[0, 0.2], [0.021, 0.214], [0.043, 0.222]], 0.0016], [-0.25, [[0, 0.16], [0.012, 0.175], [0.02, 0.193]], 0.0015], [1.05, [[0, 0.15], [0.02, 0.163], [0.044, 0.169]], 0.0017], [1.45, [[0, 0.24], [0.013, 0.226], [0.031, 0.219]], 0.0015],
  [-1.2, [[0, 0.17], [0.018, 0.178], [0.034, 0.193]], 0.0016], [2.75, [[0, 0.21], [0.014, 0.197], [0.022, 0.18]], 0.0017], [-2.1, [[0, 0.16], [0.02, 0.166], [0.041, 0.161]], 0.0015], [-0.95, [[0, 0.262], [0.02, 0.268], [0.036, 0.262]], 0.0015],
];
