import { blend, FINE_STROKES, hex, type Look, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, type Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { PAN, TEAR } from "./tucked-lay";
import { between, cloth } from "./tucked-sheet";
import { paint, patch, place, TURN } from "./terror-kit";

/** The bed-warmer in its tear: a pan full of embers that has burnt itself a way out of the bed. Of the pan itself nothing shows but what is in it. */

/** Where a coal lies in the pan: thrown in and not laid out. */
const COALS = [[-0.018, 0.008], [0.046, 0.032], [0.004, 0.074], [-0.078, 0.05], [-0.062, -0.034], [-0.002, -0.056], [0.062, -0.03], [0.112, 0.016], [0.088, 0.094], [-0.046, 0.122], [-0.13, -0.008], [-0.1, -0.096], [0.024, -0.12], [0.104, -0.094], [-0.13, 0.1], [0.15, 0.066]] as const;
const WIDE = 0.152;
/** What lies nearer to one coal than to any other, less half a crack: its outline seen from in front. */
function cell(i: number): [number, number][] {
  const [x, y] = COALS[i]!;
  let line = Array.from({ length: 18 }, (_, n): [number, number] => [Math.cos((n / 18) * TURN) * WIDE, Math.sin((n / 18) * TURN) * WIDE]);
  COALS.forEach(([u, v], j) => {
    if (j === i) return;
    const far = Math.hypot(u - x, v - y);
    const [nx, ny] = [(u - x) / far, (v - y) / far];
    // Few cracks are wide open; most have closed to a line.
    const most = far / 2 - ((i * j) % 4 === 1 ? 0.0038 : (i + j) % 3 === 1 ? 0 : 0.0018);
    const over = ([p, q]: readonly [number, number]): number => (p - x) * nx + (q - y) * ny - most;
    line = line.flatMap((p, n) => {
      const q = line[(n + 1) % line.length]!;
      const [a, b] = [over(p), over(q)];
      const cut: [number, number] = [p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)];
      return a <= 0 ? (b > 0 ? [p, cut] : [p]) : b <= 0 ? [cut] : [];
    });
  });
  // Corners that lie on each other show nothing.
  return line.filter((p, n) => { const q = line[(n + 1) % line.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.004; });
}

export function pan(list: Part[]): void {
  const looks = place([PAN[0], PAN[1], PAN[2] - 0.046], [-0.04, 0.05, 0.1]);
  const round = (z: number, r: number, sides: number): Vec3[] => Array.from({ length: sides }, (_, i) => looks(Math.cos((i / sides) * TURN) * r, Math.sin((i / sides) * TURN) * r, z));
  const soot = paint("#120c0d");
  loft(piece(list, "pan", "sculpt"), [round(-0.05, WIDE - 0.006, 14), round(-0.075, 0.25, 14)], soot, "none");

  // Embers, not coals side by side: one bed of heat, white in its middle and dying down towards the edge, with a few dark cracks.
  const embers = piece(list, "pan", "weak");
  const warm = [[0, "#fff0c4"], [0.03, "#ffdc8a"], [0.062, "#ffb02e"], [0.1, "#e58a1c"], [0.135, "#8f4210"], [0.17, "#3c1a0c"]] as const;
  const heat = (x: number, y: number, cool = 0): Look => {
    // The hottest of it is a slanting streak and no circle.
    const r = Math.hypot(x * 0.86 + y * 0.3, y * 1.12 - x * 0.22) + cool;
    const n = Math.min(warm.length - 2, Math.max(0, warm.findIndex(([at]) => at > r) - 1 + (r > 0.17 ? 6 : 0)));
    const [[p, a], [q, b]] = [warm[n]!, warm[n + 1]!];
    return { ...soot, color: blend(hex(a), hex(b), Math.min(1, (r - p) / (q - p))) };
  };
  const dome = (x: number, y: number, up: number): Vec3 => looks(x, y, 0.014 - 1.5 * (x * x + y * y) + up);
  const front = looks(0, 0, 1).map((v, k) => v - looks(0, 0, 0)[k]!) as unknown as Vec3;
  const three = (...corners: (readonly [Vec3, Look])[]): void => { for (const [at, look] of corners) embers.vertex(at, front, look); };
  patch(embers, Array.from({ length: 14 }, (_, i) => { const w = (i / 14) * TURN; return dome(Math.cos(w) * WIDE, Math.sin(w) * WIDE, -0.004); }), paint("#4a1c08"));
  COALS.forEach(([x, y], i) => {
    const line = cell(i);
    const up = 0.003 + 0.002 * ((i * 5) % 3);
    line.forEach(([p, q], n) => {
      const [u, v] = line[(n + 1) % line.length]!;
      three([dome(p, q, 0), heat(p, q, 0.008)], [dome(u, v, 0), heat(u, v, 0.008)], [dome(x, y, up), heat(x, y, -0.008)]);
    });
  });

  // The edge of the hole is thick with char, and tongues of cloth curl outwards from it.
  const char: Look = { color: hex("#1a100d"), skin: Skin.awning, map: FINE_STROKES };
  const [burnt, tips] = [paint("#64401f"), piece(list, "pan")];
  const { places } = cloth();
  for (const i of [1, 3, 5, 7, 9, 11, 13, 17]) {
    const [a, m, b] = [-1, 0, 1].map((k) => TEAR[(i * 3 + k * 2 + TEAR.length) % TEAR.length]!).map((at) => between(places, at)) as [Vec3, Vec3, Vec3];
    const out = (q: Vec3, k: number, z: number): Vec3 => [PAN[0] + (q[0] - PAN[0]) * k, PAN[1] + (q[1] - PAN[1]) * k, q[2] + z];
    const [r, s, tip] = [out(a, 1.02, 0.003), out(b, 1.02, 0.003), out(m, 0.94, 0.032)];
    const mid = out(m, 0.86, 0.012);
    for (const [u, v, w, look] of [[r, mid, tip, burnt], [mid, s, tip, char]] as const) { facet(tips, u, v, w, look); facet(tips, u, w, v, char); }
  }
}
