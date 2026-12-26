import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { HEAD_AT, HUNG, STREAMS } from "./tallow-limbs";
import { nodded } from "./tallow-rig";
import { shade, strand, WAX, waxen, wrap } from "./tallow-wax";
import { mix, tube, TURN } from "./terror-kit";

/** The head of Weeping Tallow: a round candle burnt down, streams of wax over its brow, and one mouth drawn open beneath them. */

const MOUTH = { x: -0.012, y: 1.05, w: 0.052, h: 0.094 } as const;
/** How wide the candle is at a height, as a share of its rim: it has melted thin towards the neck. */
const slim = (y: number): number => lerp(0.62, 0.95, smooth(0.93, 1.09, y)) + 0.06 * smooth(1.08, 1.17, y);
const core = (a: number, y: number, out = 0): Vec3 => {
  const [x, , z] = HEAD_AT(a, y);
  const k = slim(y);
  return [-0.032 + (x + 0.032) * k + Math.sin(a) * out, y, 0.06 + (z - 0.06) * k + Math.cos(a) * out];
};
/** Streams do not run plumb while they cling to the candle. */
const strays = (a: number, y: number): number => 0.09 * smooth(1.1, 1.2, y) * smooth(1.31, 1.24, y) * Math.sin(y * 30 + a * 5);
/** Where wax ran down the candle: under every stream, and behind, where it stays on the coat. */
const ORDER = [...STREAMS.map(([a]) => a), 1.75, 2.35, 2.95, -2.4, -1.8].map((a) => (a + TURN) % TURN).sort((a, b) => a - b);
/** The coat has one row of points down the crest of every stream, and one in each gap: round and how high it lies there. */
const COLUMNS = ORDER.flatMap((a, i) => { const next = ORDER[i + 1] ?? ORDER[0]! + TURN; return [{ a, crest: 1 }, { a: (a + next) / 2, crest: 0 }]; });
/** The round at which the skin has this breadth, in front. */
const roundAt = (x: number, y: number): number => Math.asin(Math.max(-0.95, Math.min(0.95, (x + 0.032) / (0.123 * slim(y)))));
/** Its rim, melted down unevenly and rounded over. */
const rim = (a: number): number => 1.312 + 0.012 * Math.sin(a * 2 + 0.6) + 0.006 * Math.sin(a * 5 + 1);
export function drawHead(mesh: PaintMesh): void {
  const heights = [0.945, 0.985, 1.02, 1.06, 1.1, 1.145, 1.21, 1.27];
  // Points near the edge of the mouth are drawn onto it, and what lies within it is left out.
  const far = ([x, y]: Vec3): number => Math.hypot((x - MOUTH.x) / MOUTH.w, (y - MOUTH.y) / MOUTH.h);
  const ring = (row: (a: number, crest: number) => Vec3): Vec3[] => COLUMNS.map(({ a, crest }) => row(a, crest));
  const rows = heights.map((y) => ring((a, crest) => {
    const p = core(a + strays(a, y), y, (crest ? 0.009 : -0.007) * smooth(1.06, 1.14, y));
    const e = p[2] > 0.09 ? far(p) : 9;
    if (e < 0.6 || e > 1.4) return p;
    const [x, up] = [MOUTH.x + (p[0] - MOUTH.x) / e, MOUTH.y + (y - MOUTH.y) / e];
    return core(roundAt(x, up), up);
  }));
  // Over the rim into the dish, where wax stands molten about the wick.
  const dish = (k: number, down: number) => ring((a, crest) => { const [x, , z] = HEAD_AT(a, 0, crest ? 0.004 : -0.003); return [-0.032 + (x + 0.032) * k, rim(a) - down, 0.06 + (z - 0.06) * k]; });
  rows.push(dish(0.98, 0.006), dish(0.88, 0), dish(0.76, 0.014), dish(0.3, 0.014));
  // The mouth is open, and behind the neck nobody sees it.
  const seen = rows.map((row) => row.map(nodded));
  const gone = new Set(seen.flat().filter((_, i) => { const p = rows.flat()[i]!; return (p[2] > 0.09 && far(p) < 1.03) || (p[1] < 1.07 && p[2] < 0.05); }));
  wrap(mesh, seen, (p, n, r, i) => (r > 8 ? shade(WAX, [0.06, 0.4, 0.2][r - 9]!) : waxen(p, n, r < 5 ? 0.24 : r > 7 ? -0.12 : COLUMNS[i]!.crest ? -0.06 : 0.2)),
    { tips: "last", leave: (a, b, c) => [a, b, c].every((p) => gone.has(p)) });
  tube(mesh, [[-0.022, 1.285, 0.06], [-0.027, 1.335, 0.06], [-0.022, 1.368, 0.059], [-0.004, 1.396, 0.056]].map((p) => nodded(p as unknown as Vec3)), [0.01, 0.0085, 0.008, 0.0065], { color: [0.014, 0.011, 0.013] }, 4);
}
/** One stream: it swells out of the crest of the coat, lets go of it at the brow and hangs, thinner and thinner, with its drop at the end. */
export function drawStream(mesh: PaintMesh, [a, low, r]: (typeof STREAMS)[number]): void {
  const cling = ([[1.24, -r * 1.1], [1.18, -r * 0.35], [1.13, 0.002]] as const).map(([y, out]) => nodded(core(a + strays(a, y), y, out)));
  const [x, top, z] = HUNG(a);
  const fall = (k: number): Vec3 => [x + 0.004 * Math.sin(k * 5 + a * 3), lerp(top, low, k), z];
  const long = top - low > 0.1;
  const drop = (r * 0.8) / (top - low);
  strand(mesh, [...cling, fall(0), ...(long ? [fall(0.42)] : []), fall(1 - drop * 3.4), fall(1 - drop * 1.2), fall(1 - drop * 0.2)], [r * 1.2, r * 1.25, r * 1.1, r * 0.95, ...(long ? [r * 0.66] : []), r * 0.5, r * 0.8, r * 0.5],
    (p, n, i) => waxen(p, n, i < 4 ? -0.06 : -0.13), long ? 5 : 4);
}
/** The mouth hangs on a bone of its own at its upper edge, so that the jaw sinks as it grows. */
export const MOUTH_AT: Vec3 = nodded([MOUTH.x, 1.13, 0.17]);
export function drawMouth(mesh: PaintMesh): void {
  const oval = (k: number, out: number, back = 0): Vec3[] => Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TURN;
    const uneven = 1 + 0.05 * Math.sin(i * 2.3) + 0.04 * Math.sin(i * 4.1);
    // Drawn out downwards: narrower below than above.
    const [x, y] = [MOUTH.x + Math.sin(a) * MOUTH.w * k * uneven * (1 - 0.14 * Math.cos(a)), MOUTH.y - Math.cos(a) * MOUTH.h * k * uneven];
    const p = core(roundAt(x, y), y, out);
    return nodded([p[0], p[1], p[2] - back]);
  });
  wrap(mesh, [oval(1.3, -0.004), oval(1.12, 0.004), oval(0.96, 0.001), oval(0.84, 0, 0.022), oval(0.62, 0, 0.042)], (p, n, r) => (r < 3 ? waxen(p, n, [0.12, 0.04, 0.5][r]!) : mix([0.01, 0.007, 0.007], [0.04, 0.032, 0.026], smooth(1.03, 0.97, p[1]))), { tips: "last" });
}
