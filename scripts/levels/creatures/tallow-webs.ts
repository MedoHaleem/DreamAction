import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { LIMBS } from "./tallow-limbs";
import { ribAt, warmed } from "./tallow-trunk";
import { soft, waxen, wrap } from "./tallow-wax";
import { mix, TURN } from "./terror-kit";

/** Webs of wax that did not let go: skins between his upper arms and his flanks, and strands from rib to rib. */

/** Rows that go round must run counter-clockwise seen from the last, or the skin is inside out: then the space within comes out negative, and they are turned about. */
function outward(rows: Vec3[][]): Vec3[][] {
  const o = rows[0]![0]!;
  let room = 0;
  const add = (...corners: [Vec3, Vec3, Vec3]): void => {
    const [a, b, c] = corners.map((p) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]) as unknown as [Vec3, Vec3, Vec3];
    room += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  };
  const [first, last] = [rows[0]!, rows[rows.length - 1]!];
  for (let r = 0; r + 1 < rows.length; r++) rows[r]!.forEach((a, i) => { const j = (i + 1) % first.length; add(a, rows[r]![j]!, rows[r + 1]![j]!); add(a, rows[r + 1]![j]!, rows[r + 1]![i]!); });
  for (let i = 1; i + 1 < first.length; i++) { add(first[0]!, first[i + 1]!, first[i]!); add(last[0]!, last[i]!, last[i + 1]!); }
  return room > 0 ? rows : rows.map((row) => [...row].reverse());
}

/** A skin from arm to flank, arched beneath as it was drawn out. Every point follows the arm as far as it is near to it. */
export function drawArmWeb(mesh: PaintMesh, s: number): (p: Vec3) => { bone: string; share: number } {
  const { arm } = LIMBS[s]!;
  const flank = (n: number): Vec3 => [s * (0.175 + 0.006 * n), 0.915 + s * 0.015 - 0.042 * n, -0.02 - 0.012 * n];
  const near = (n: number): Vec3 => {
    // On the arm it begins where that is nearest to the flank.
    const to = flank(n);
    const far = (p: Vec3): number => Math.hypot(p[0] - to[0], p[1] - to[1], p[2] - to[2]);
    return Array.from({ length: 16 }, (_, i) => arm.at(0.07 + 0.075 * n, (i / 16) * TURN, -0.008)).reduce((best, p) => (far(p) < far(best) ? p : best));
  };
  const shares = new Map<string, number>();
  const key = (p: Vec3): string => p.map((v) => v.toFixed(3)).join();
  const rows = [0, 0.28, 0.68, 1].map((v) => {
    const line = [0, 1, 2, 3].map((n): Vec3 => { const p = mix(near(n), flank(n), v); return [p[0], p[1] + 0.024 * n * Math.sin(Math.PI * v), p[2]]; });
    line.forEach((p) => shares.set(key(p), 1 - v));
    return line;
  });
  // Without thickness, and drawn from both sides: when the arm swings high it turns over, and must not show its inside.
  const quads = [0, 1, 2].flatMap((r) => [0, 1, 2].map((n) => [r * 4 + n, r * 4 + n + 1, r * 4 + n + 5, r * 4 + n + 4] as const));
  const faces = quads.flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]] as [number, number, number][]);
  const colour = (p: Vec3, n: Vec3) => warmed(waxen(p, n, 0.08), p);
  soft(mesh, rows.flat(), faces, colour);
  soft(mesh, rows.flat(), faces.map(([a, b, c]) => [a, c, b] as const), colour);
  return (p) => ({ bone: `arm${s}`, share: shares.get(key(p)) ?? 0 });
}

/** Between which ribs, and how far round: wide where it holds, thin in the middle. */
const BETWEEN: Record<number, readonly (readonly [rib: number, at: number])[]> = { [-1]: [[0, 0.78], [1, 0.6], [2, 0.82]], [1]: [[0, 0.6], [1, 0.8], [2, 0.62]] };
export function drawRibWebs(mesh: PaintMesh, s: number): void {
  for (const [i, k] of BETWEEN[s]!) {
    const [a, b] = [ribAt(s, i, k), ribAt(s, i + 1, k - 0.04)];
    const { out } = a;
    const rows = ([[0, 0.022], [0.45, 0.006], [1, 0.017]] as const).map(([v, wide]) => {
      const [x, y, z] = mix(a.c, b.c, v);
      return [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([side, o]): Vec3 => [x + out[2] * side! * wide + out[0] * o! * 0.007, y, z - out[0] * side! * wide + out[2] * o! * 0.007]);
    });
    wrap(mesh, outward(rows), (p, n) => warmed(waxen(p, n, 0.1), p, 0.4), { tips: "none" });
  }
}
