import { blend, cross, hex, norm, scale, Skin, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { mix, TURN } from "./terror-kit";
import { add, hull, leather, lightOn, type Paint, spots } from "./wheezer-kit";

/** Black leather that bunches: sharp folds about a limb, light on their backs and black between them. */

/** A ring of a sleeve: how far along the limb, how thick, and whether it lies smooth, is a plate's worn edge, the back of a fold or the dark behind one. */
export type Row = readonly [along: number, r: number, what: "smooth" | "edge" | "back" | "dark"];
/** `count` folds from one place to another. Behind every back it drops at once, and climbs slowly to the next. */
export const folds = (from: number, to: number, count: number, r0: number, r1: number, deep = 0.009): Row[] => Array.from({ length: count }, (_, i): Row[] => {
  const pitch = (to - from) / count, k = from + pitch * i, r = r0 + ((r1 - r0) * i) / Math.max(1, count - 1);
  return [[k, r + deep * 0.55, "back"], [k + pitch * 0.34, r - deep, "dark"]];
}).flat();

/** A limb of leather along a bent line. Folds run slantwise and die away to one side, no two of them to the same one. */
export function sleeve(mesh: PaintMesh, line: readonly Vec3[], rows: readonly Row[], sides = 7): void {
  const at = (k: number): Vec3 => { const f = Math.max(0, Math.min(0.9999, k)) * (line.length - 1), n = Math.floor(f); return mix(line[n]!, line[n + 1]!, f - n); };
  let from: Vec3 = [1, 0, 0];
  /** 0 where a fold has died away, 1 where it is sharpest. */
  const own = (row: number, side: number): number => smooth(-0.55, 0.65, Math.sin((side / sides) * TURN + Math.floor(row / 2) * 2.4));
  const rings = rows.map(([k, r, what], n) => {
    const d = norm(add(at(k + 0.04), at(k - 0.04), -1)), v = norm(cross(d, from)), u = cross(v, d);
    from = u;
    const middle = rows.reduce((sum, [, far]) => sum + far, 0) / rows.length;
    return Array.from({ length: sides }, (_, i): Vec3 => {
      const a = ((i + 0.5) / sides) * TURN, bunched = what === "back" || what === "dark";
      const strong = own(n, i);
      const far = bunched ? r * (what === "back" ? 0.94 + 0.08 * strong : 1.06 - 0.08 * strong) : r;
      const p = at(k + (bunched ? 0.036 * Math.sin(a + 0.6 + k * 3) * (middle / 0.1) : 0));
      return add(add(p, u, Math.cos(a) * far), v, Math.sin(a) * far);
    });
  });
  const look: Paint = (p, n, along, round) => {
    const row = Math.round(along * (rows.length - 1)), what = rows[row]![2];
    const lit = smooth(0.55, 1.35, lightOn(n)), strong = own(row, Math.round(round * sides));
    if (what === "dark") return blend(hex("#181413"), hex("#050405"), strong);
    if (what === "edge") return blend(hex("#33241a"), hex("#8b7660"), 0.2 + 0.6 * lit * smooth(0.3, 0.7, spots(p, 0.7)));
    if (what === "back") return leather(0.04 + 0.8 * lit * strong)(p, n, along, round);
    return scale(leather(0.3 * lit * smooth(0.5, 0.9, spots(p, 0.8)))(p, n, along, round), 0.85);
  };
  hull(mesh, rings, look, { skin: Skin.awning, ends: "first" });
}
