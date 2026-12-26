import { hex, PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { band, type Dot, odd, type Piece, ramp } from "./mourner-cloth";
import { TURN } from "./terror-kit";

/** The bell of the Bell-Shroud: old bronze on a short chain, and under it, as its clapper, a censer that burns. */

/** Where it hangs, and its clapper in it. */
export const [HANGS, TONGUE]: [Vec3, Vec3] = [[0, 1.36, 0.3], [0, 0.96, 0.3]];
const Z = HANGS[2];
const bronzes = ["#1a1009", "#452e15", "#755627", "#a17c3c", "#c9a558", "#ecd490"].map(hex);
const ambers = ["#8a4f0c", "#c9780f", "#f59f1f", "#ffb02e", "#ffcf6a"].map(hex);

/** Turned on a lathe: [height, radius] from the top down, with a colour at every corner. */
function turned(mesh: PaintMesh, rows: readonly (readonly [y: number, r: number])[], sides: number, colour: (r: number, i: number) => Rgb, inside = false): void {
  const line = rows.map(([y, r], n) => Array.from({ length: sides + 1 }, (_, i): Dot => ({ at: [Math.sin((i / sides) * TURN) * r, y, Z + Math.cos((i / sides) * TURN) * r], color: colour(n, i % sides) })));
  for (let r = 0; r + 1 < line.length; r++) band(mesh, line[r]!, line[r + 1]!, inside, Skin.plaster);
}

/** A link: a ring of wire, `long` and `wide`, that hangs across or along. */
function link(mesh: PaintMesh, y: number, wide: number, long: number, thick: number, across: boolean, steps: number, sides: number, light: number): void {
  const rows = Array.from({ length: steps + 1 }, (_, n) => {
    const a = (n / steps) * TURN;
    const [u, v] = [Math.sin(a), Math.cos(a)];
    return Array.from({ length: sides + 1 }, (_, i): Dot => {
      const b = (i / sides) * TURN;
      const out = Math.cos(b) * thick;
      const [flat, up, side] = [u * (wide + out), y + v * (long + out), Math.sin(b) * thick];
      return { at: across ? [flat, up, Z + side] : [side, up, Z - flat], color: ramp(bronzes, light + 0.22 * Math.cos(b) + 0.12 * v) };
    });
  });
  for (let n = 0; n < steps; n++) band(mesh, rows[n]!, rows[n + 1]!, true, Skin.plaster);
}

export function bell(list: Piece[]): void {
  const only = (name: string): Piece["weight"] => () => [name, name, 0];
  const [body, chain, tongue, fire] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  for (let i = 0; i < 5; i++) link(i < 3 ? chain : body, 1.62 - i * 0.107, 0.021, 0.05, 0.0095, i % 2 === 0, 8, 4, 0.38);
  link(body, 1.05, 0.052, 0.056, 0.016, true, 12, 5, 0.5);
  const profile = [
    [1.0, 0.012], [0.985, 0.045], [0.965, 0.085], [0.935, 0.125], [0.892, 0.148], [0.884, 0.157], [0.868, 0.157], [0.86, 0.148], [0.78, 0.166], [0.7, 0.19], [0.62, 0.226], [0.604, 0.246],
    [0.586, 0.25], [0.572, 0.244], [0.53, 0.272], [0.512, 0.286], [0.497, 0.284],
  ] as const;
  // Light where hands and cloth have rubbed it, dark in the grooves and in long stains that run down from the shoulder.
  turned(body, profile, 20, (r, i) => {
    const groove = r === 4 || r === 7 || r === 10 || r === 13 ? -0.3 : r === 5 || r === 6 || r === 12 || r === 15 ? 0.2 : 0;
    // Words nobody reads any more go round under its shoulder.
    const words = r === 7 || r === 8 ? (odd(i * 5.3) > 0.45 ? 0.13 : -0.15) : 0;
    const stain = r > 6 && r < 14 ? -0.16 * smooth(0.5, 0.95, odd(((i + 3) % 20) * 2.9 + 1)) : 0;
    return ramp(bronzes, 0.53 + groove + stain + words + 0.16 * (odd(i * 7 + r * 13) - 0.5) + 0.16 * Math.sin((i / 20) * TURN - 0.9));
  });
  turned(body, [[0.93, 0.05], [0.86, 0.12], [0.7, 0.168], [0.58, 0.222], [0.497, 0.284]], 20, (r) => ramp(bronzes, [0, 0.02, 0.06, 0.16, 0.42][r]!), true);
  // The clapper: a rod, and on it a caged fire. The cage is thin, so that the fire stays the mark.
  turned(tongue, [[0.965, 0.014], [0.6, 0.017], [0.56, 0.02]], 6, (r) => ramp(bronzes, 0.2 + 0.1 * r));
  turned(tongue, [[0.572, 0.02], [0.556, 0.05], [0.54, 0.055], [0.528, 0.047]], 8, (r) => ramp(bronzes, 0.35 + 0.12 * r));
  turned(tongue, [[0.392, 0.035], [0.378, 0.03], [0.362, 0.008]], 8, (r) => ramp(bronzes, 0.6 - 0.12 * r));
  for (let i = 0; i < 4; i++) {
    const rib = [[0.53, 0.055], [0.5, 0.09], [0.46, 0.1], [0.42, 0.09], [0.385, 0.05]].map(([y, r]) => {
      const a = ((i + 0.5) / 4) * TURN;
      return [-1, 0, 1].map((n): Dot => { const b = a + (n * 0.006) / r!; const far = r! + (n ? -0.004 : 0.004); return { at: [Math.sin(b) * far, y!, Z + Math.cos(b) * far], color: ramp(bronzes, n < 0 ? 0.6 : 0.3) }; });
    });
    for (let n = 0; n + 1 < rib.length; n++) band(tongue, rib[n]!, rib[n + 1]!, false, Skin.plaster);
  }
  const ball = [[0.545, 0.03], [0.525, 0.062], [0.495, 0.085], [0.46, 0.092], [0.425, 0.082], [0.395, 0.055], [0.375, 0.02]] as const;
  turned(fire, ball, 12, (r, i) => ramp(ambers, 0.42 + 0.5 * Math.exp(-(((r - 3) / 1.5) ** 2)) * (0.55 + 0.45 * Math.cos((i / 12) * TURN)) + 0.1 * (odd(i + r * 12) - 0.5)));
  list.push({ mesh: body, weight: only("bell") }, { mesh: chain, weight: only("chain") }, { mesh: tongue, weight: only("clapper") }, { mesh: fire, weight: only("clapper"), lit: "weak" });
}
