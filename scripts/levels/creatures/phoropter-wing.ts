import type { Look, PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, type Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { block, both, brass, cast, DISC, dial, drawn, enamel, EYE, glass, KNOB, lathed, LENSES, LOW, px, RIM, screw, steel, turned, TURRET } from "./phoropter-shape";
import { paint, patch, T, TURN } from "./terror-kit";

/** Brass that has lain beside the lamp for too long. */
const burnt = paint("#4a2409"), soot = paint("#160a03");
/** Ember where it is not hottest. */
const dusk = paint("#8a200c");
/** One wing of the Oculist's Rig: a cast plate, three lenses on a carrier before it, the great dial and its wheelwork behind. */

const OUTLINE = drawn([[537, 388], [541, 340], [556, 304], [580, 277], [618, 259], [682, 262], [712, 290], [727, 330], [726, 505], [707, 552], [678, 568], [634, 560], [603, 541], [578, 507], [556, 464], [543, 428]]);
const ring = (x: number, y: number, r: number, z: number, n: number, turn = 0): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => [x + Math.cos((i / n) * TURN + turn) * r, y + Math.sin((i / n) * TURN + turn) * r, z]);

/** A lens in its ring: ribbed outside and across its bright face, on a black disc, a tube inside, and dark glass that bulges. `front` is how far it stands out. */
function lens(mesh: PaintMesh, x: number, y: number, front: number, amber: boolean): void {
  const n = 14;
  turned(mesh, x, y, [[0.085, 0.108], [0.106, 0.104]], () => enamel(0.04), 10, "last");
  const ribs = lathed(steel, "kcfi", n);
  const ringed = (band: number, i: number): Look => (band === 2 ? steel(i % 2 ? 0.84 : 0.6) : band === 3 && amber ? burnt : ribs(band, i));
  if (amber) return turned(mesh, x, y, [[0.1, 0.0945], [front - 0.018, 0.0945], [front - 0.004, 0.087], [front, 0.069], [0.15, 0.06]], ringed, n, "none");
  turned(mesh, x, y, [[0.1, 0.092], [front - 0.018, 0.092], [front - 0.004, 0.085], [front, 0.06], [0.146, 0.053]], ringed, n, "none");
  loft(mesh, [ring(x, y, 0.056, 0.146, 10), ring(x, y, 0.034, 0.157, 10)], (r, i) => glass(r ? 0.16 : 0.24 + 0.2 * Math.cos(((i + 0.5) / 10) * TURN + 0.9)), "last");
}
/** How far the amber glass bulges, by its distance from the middle. */
const BULGE = [[0.06, -0.012], [0.048, 0.002], [0.032, 0.011], [0.015, 0.015]] as const;
/** The amber prism, sunk in the inner lens: cut in facets, brightest in its middle and nearly brown where it meets the brass. */
function prism(list: Part[]): void {
  const [x, y, z] = EYE;
  const n = 12;
  const tone = [paint("#552505"), paint("#9c560b"), paint("#dc8c18"), T.amber];
  loft(piece(list, "prism", "weak"), BULGE.map(([r, out]) => ring(x, y, r, z + out, n)), (r, i) => tone[r === 0 && i % 3 === 0 ? 1 : r === 2 && i % 4 === 0 ? 3 : Math.min(3, r)]!, "last");
  patch(piece(list, "prism"), ([[-0.03, 0.01], [-0.02, 0.014], [-0.01, 0.025], [-0.014, 0.032], [-0.026, 0.024]] as const).map(([a, b]): Vec3 => [x + a, y + b, z + 0.0145]), glass(1));
  // Cracks from the edge to the middle. They lie under the glass, and come up through it as it breaks.
  const crack = piece(list, "crack");
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TURN + 0.5 * Math.sin(k * 4.1);
    const at = BULGE.map(([r, out], i): [number, number, number] => [r, a + 0.22 * Math.sin(k * 2.7 + i * 2.2), z + out - 0.019]);
    for (let i = 0; i < 3; i++) {
      const [p, q] = [at[i]!, at[i + 1]!];
      const side = ([r, b, h]: [number, number, number], w: number): Vec3 => [x + Math.cos(b) * r - Math.sin(b) * w, y + Math.sin(b) * r + Math.cos(b) * w, h];
      const w = 0.0034 - 0.0007 * i;
      crack.quad(side(p, -w), side(p, w), side(q, w - 0.0007), side(q, 0.0007 - w), soot);
    }
  }
}
/** A thumb wheel: a knurled rim, a turned face, and a stem with a broken edge. */
function wheel(mesh: PaintMesh, x: number, y: number, back: number, front: number, r: number, stem: number, n = 18): void {
  turned(mesh, x, y, [[back, r], [front - 0.01, r], [front, r * 0.91], [front - 0.004, r * 0.52]], lathed(steel, "kcf", n), n, "none");
  turned(mesh, x, y, [[front - 0.005, r * 0.54], [front + stem - 0.008, r * 0.47], [front + stem, r * 0.39]], lathed(steel, "scg", 7), 7, "last");
}
/** A wheel with real teeth, as seen from behind. */
function gear(mesh: PaintMesh, x: number, y: number, back: number, front: number, r: number, turn: number): void {
  const n = 18;
  const cog = (z: number, k: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const a = ((i + 0.5) / n) * TURN + turn; const d = r * (i % 2 ? 1.1 : 0.88) * k; return [x + Math.cos(a) * d, y + Math.sin(a) * d, z]; });
  loft(mesh, [cog(back, 0.97), cog(front, 1)], (_, i) => brass(0.3 + 0.24 * (i % 2) + 0.14 * Math.cos((i / n) * TURN - 2.2)), "first");
}

export function wing(list: Part[], s: number): void {
  const at = ([x, y]: readonly [number, number]): [number, number] => [s * x, y];
  const plate = piece(list, `wing${s}`), disc = piece(list, `disc${s}`), turret = piece(list, `turret${s}`);
  cast(plate, both(s, OUTLINE), -0.02, 0.066, enamel, { edge: 0.009, lip: 0.01, sunk: 0.008, tone: 0.16 });
  // A shoulder let into it, a neck that carries the lower wheel, and a window for a number.
  cast(plate, both(s, drawn([[664, 331], [722, 336], [721, 366], [704, 362]])), 0.05, 0.068, enamel, { edge: 0.005, tone: 0.62, back: false });
  cast(plate, both(s, drawn([[606, 400], [668, 400], [676, 500], [614, 500]])), 0.05, 0.072, steel, { edge: 0.006, tone: 0.48, back: false });
  block(plate, s > 0 ? [0.125, 0.171] : [-0.171, -0.125], [1.118, 1.16], [0.05, 0.066], enamel, 0.05);
  patch(plate, both(s, drawn([[579, 458], [597, 458], [597, 476], [579, 476]])).map(([x, y]): Vec3 => [x, y, 0.0675]), steel(0.72));
  wheel(piece(list, `low${s}`), ...at(LOW), 0.066, 0.115, 0.1, 0.062, 12);
  // An ear behind the upper wheel, with a screw in it, and the arm that ends in a square eye at its outer edge.
  turned(plate, ...at(KNOB), [[-0.075, 0.088], [-0.064, 0.1], [-0.035, 0.1]], lathed(enamel, "csd", 11), 11);
  for (const [x, y] of [[772, 236], [710, 236]] as const) screw(plate, ...at(px(x, y)), -0.075, 0.012, x, -1);
  plate.bar([s * 0.4, 1.52, -0.02], [s * 0.47, 1.6, -0.03], 0.034, enamel(0.3), 6);
  block(plate, s > 0 ? [0.6, 0.682] : [-0.682, -0.6], [1.244, 1.334], [-0.05, 0.025], enamel, 0.6);
  patch(plate, both(s, [[0.635, 1.262], [0.67, 1.262], [0.67, 1.316], [0.635, 1.316]]).reverse().map(([x, y]): Vec3 => [x, y, 0.0262]), enamel(0.1));

  // The great dial: a black rim, notched where the knob rolls on it, and a bright plate with three cut letters.
  // A web between the ear and the dial.
  cast(plate, both(s, drawn([[690, 268], [752, 300], [788, 326], [803, 372], [740, 380]])), -0.06, -0.022, enamel, { tone: 0.3 });
  const [dx, dy] = at(DISC);
  turned(disc, dx, dy, [[-0.075, RIM - 0.016], [-0.062, RIM], [0.014, RIM], [0.03, RIM - 0.014], [0.03, 0.166], [0.018, 0.16]], lathed(enamel, "skcfi", 22), 22, "none");
  loft(disc, [ring(dx, dy, 0.162, 0.018, 18)], (_, i) => steel(0.52 + 0.24 * Math.cos(((i + 0.5) / 18) * TURN * 3 - 0.4)), "last");
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * TURN;
    const [c, n, u] = [Math.cos(a), Math.sin(a), 0.004];
    disc.quad(...([[0.178, -u], [0.206, -u], [0.206, u], [0.178, u]] as const).map(([d, k]): Vec3 => [dx + c * d - n * k, dy + n * d + c * k, 0.0315]) as [Vec3, Vec3, Vec3, Vec3], i % 3 ? steel(0.7) : dial(1));
  }
  for (let i = 0; i < 3; i++) {
    const a = s * (0.3 + (i * TURN) / 3) + (s < 0 ? Math.PI : 0);
    const put = (u0: number, u1: number, v0: number, v1: number, tone: number): void => disc.quad(...([[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const).map(([u, v]): Vec3 => [dx + Math.cos(a) * 0.112 + u, dy + Math.sin(a) * 0.112 + v, 0.0215 + tone * 0.002]) as [Vec3, Vec3, Vec3, Vec3], tone ? steel(0.85) : enamel(0.12));
    put(-0.032, 0.034, -0.038, 0.038, 0);
    put(-0.016, -0.004, -0.028, 0.028, 1); put(-0.004, 0.02, 0.014, 0.028, 1); put(-0.004, 0.012, -0.006, 0.007, 1);
  }
  // Behind: its back, and two equal wheels that bite into each other, one on the dial's axle and one on the carrier's.
  loft(disc, [ring(dx, dy, RIM - 0.016, -0.075, 14), ring(dx, dy, 0.165, -0.082, 14)].reverse(), (r, i) => enamel(r ? 0.4 : 0.3 + 0.2 * Math.cos(((i + 0.5) / 14) * TURN - 2.2)), "first");
  gear(disc, dx, dy, -0.118, -0.09, 0.0757, 0);
  turned(disc, dx, dy, [[-0.135, 0.022], [-0.128, 0.03], [-0.08, 0.03]], lathed(steel, "cs", 7), 7, "first");
  const [tx, ty] = at(TURRET);
  gear(turret, tx, ty, -0.118, -0.09, 0.0757, Math.atan2(dy - ty, dx - tx) + TURN / 18);
  turned(turret, tx, ty, [[-0.135, 0.022], [-0.128, 0.03], [-0.05, 0.03]], lathed(steel, "cs", 7), 7, "first");
  // An eyepiece behind, where nobody has ever looked through.
  turned(plate, s * 0.13, 1.215, [[-0.1, 0.038], [-0.13, 0.048], [-0.12, 0.064], [-0.02, 0.06]], lathed(enamel, "fcs", 10), 10, "none");
  loft(plate, [ring(s * 0.13, 1.215, 0.04, -0.1, 10)], glass(0.12), "first");

  // The carrier has three arms, one for each lens.
  const arms = LENSES.flatMap(([x, y]): [number, number][] => { const a = Math.atan2(y - TURRET[1], x - TURRET[0]); return ([[0.62, 0.07], [0.35, 0.145], [-0.35, 0.145], [-0.62, 0.07]] as const).map(([da, d]) => [TURRET[0] + Math.cos(a + da) * d, TURRET[1] + Math.sin(a + da) * d]); });
  cast(turret, both(s, [arms.slice(0, 4), arms.slice(8, 12), arms.slice(4, 8)].flat()), 0.072, 0.1, steel, { edge: 0.007, tone: 0.5, back: false });
  turned(turret, tx, ty, [[0.1, 0.027], [0.112, 0.022]], lathed(steel, "sf", 7), 7, "last");
  LENSES.forEach((middle, n) => lens(piece(list, `lens${s}${n}`), ...at(middle), [0.196, 0.187, 0.205][n]!, s < 0 && n === 1));
  if (s < 0) prism(list);
  // Their mirror images of the lamp stay where they are when the carrier turns.
  const gleam = piece(list, `gleam${s}`), iris = piece(list, `iris${s}`, "threat");
  for (const [n, middle] of LENSES.entries()) {
    if (s < 0 && n === 1) continue;
    const [x, y] = at(middle);
    patch(gleam, ([[-0.036, 0.004], [-0.022, 0.012], [-0.008, 0.026], [-0.014, 0.037], [-0.03, 0.026]] as const).map(([a, b]): Vec3 => [x + a, y + b, 0.1615]), glass(0.86));
    patch(gleam, ([[0.012, -0.034], [0.03, -0.02], [0.033, -0.006], [0.022, -0.02]] as const).map(([a, b]): Vec3 => [x + a, y + b, 0.16]), glass(0.68));
    // Ember burns deep in the tube, and comes to the glass as it aims.
    loft(iris, [ring(x, y, 0.045, 0.128, 8), ring(x, y, 0.024, 0.131, 8)], (r) => (r ? T.ember : dusk), "last");
  }
  wheel(piece(list, `knob${s}`), ...at(KNOB), -0.034, 0.05, 0.1035, 0.05);
}
