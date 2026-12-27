import type { Look, PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, type Part } from "../../arena/creatures/rig";
import { BRASS, piece, turned } from "./sandglass-cage";
import { arms, legs } from "./sandglass-rig";
import { knob, mix, SIDES, T, tube, TURN } from "./terror-kit";

/** What stands out of the plates of the Sandglass: the skull of a bird, two long arms and two thin legs, all of turned and filed brass. */

const six = (r: number, i: number): Look => [BRASS.light, BRASS.mid, BRASS.low, BRASS.dark, BRASS.low, BRASS.mid][(i + (r % 2 ? 0 : 1)) % 6]!;
const bright = (r: number, i: number): Look => [BRASS.edge, BRASS.light, BRASS.mid, BRASS.low, BRASS.mid, BRASS.light][(i + r) % 6]!;

/** The skull along its own line from back to front: [front, up of the crown, up of the underside, half its width]. */
const SKULL = [[-0.106, 1.94, 1.86, 0.04], [-0.08, 1.98, 1.835, 0.074], [-0.03, 2, 1.82, 0.093], [0.02, 1.996, 1.81, 0.09], [0.062, 1.96, 1.797, 0.06], [0.09, 1.899, 1.79, 0.044], [0.132, 1.879, 1.776, 0.034], [0.17, 1.84, 1.762, 0.024], [0.19, 1.788, 1.747, 0.012], [0.196, 1.729, 1.726, 0.002]] as const;
const AROUND = 12;
function skull(list: Part[]): void {
  const head = piece(list, "head");
  // Counter-clockwise as seen from the front: 0 is the crown, 3 its left.
  const at = (r: number, i: number): Vec3 => {
    const [z, top, low, wide] = SKULL[r]!;
    const a = (i / AROUND) * TURN;
    // Square below, where the cheeks are.
    const full = Math.cos(a) < -0.4 && Math.cos(a) > -0.6 ? 1.14 : Math.cos(a) < -0.8 && Math.cos(a) > -0.9 ? 1.4 : 1;
    const [middle, half] = [(top + low) / 2, (top - low) / 2];
    const ridge = i === 0 && r > 3 ? 0.004 : 0;
    return [Math.sin(a) * wide * full, middle + Math.cos(a) * half + ridge, z];
  };
  // The hollows of the eyes: between the third and the fifth ring, at the height of its sides.
  const eye = (r: number, i: number): boolean => (r === 2 || r === 3) && (i === 2 || i === 3 || i === 8 || i === 9);
  for (let r = 0; r + 1 < SKULL.length; r++) for (let i = 0; i < AROUND; i++) {
    const [a, b, c, d] = [at(r, i), at(r, (i + 1) % AROUND), at(r + 1, (i + 1) % AROUND), at(r + 1, i)];
    if (eye(r, i)) continue;
    const top = i < 2 || i > 9;
    const under = i > 3 && i < 8;
    const shade = (n: number): Look => (under ? (n ? BRASS.low : BRASS.dark) : top ? ((r + i + n) % 3 === 0 ? BRASS.edge : BRASS.light) : (r * 2 + i + n) % 3 === 0 ? BRASS.light : BRASS.mid);
    facet(head, a, d, c, shade(0));
    facet(head, a, c, b, shade(1));
  }
  for (let i = 0; i < AROUND; i++) facet(head, at(0, i), at(0, (i + 1) % AROUND), [0, 1.9, -0.112], i % 2 ? BRASS.mid : BRASS.light);
  for (const s of SIDES) {
    // A funnel into the dark, with a filed edge about it.
    const [from, to] = s > 0 ? [2, 4] : [8, 10];
    const edge: Vec3[] = [...[2, 3, 4].map((r) => at(r, from)), at(4, from + 1), ...[4, 3, 2].map((r) => at(r, to)), at(2, from + 1)];
    const deep: Vec3 = [s * 0.022, 1.905, 0.012];
    const inner = edge.map((p) => mix(p, [s * 0.05, 1.905, 0.014], 0.45));
    edge.forEach((p, i) => {
      const j = (i + 1) % edge.length;
      facet(head, p, edge[j]!, inner[j]!, BRASS.dark);
      facet(head, p, inner[j]!, inner[i]!, BRASS.dark);
      facet(head, inner[i]!, inner[j]!, deep, BRASS.hollow);
    });
    // The bar of the cheek runs under it from the beak to the back.
    tube(head, [[s * 0.028, 1.818, 0.112], [s * 0.055, 1.827, 0.06], [s * 0.079, 1.836, 0.006], [s * 0.081, 1.843, -0.03], [s * 0.058, 1.856, -0.072]], [0.005, 0.0095, 0.0125, 0.0145, 0.005], (_, i) => (i % 2 ? BRASS.light : BRASS.edge), 5);
    // The slit of the nostril.
    const side = (z: number, y: number): Vec3 => [s * (0.0415 * Math.sqrt(1 - ((y - 1.834) / 0.056) ** 2) - (z - 0.1) * 0.22), y, z];
    const slit = [side(0.108, 1.857), side(0.126, 1.862), side(0.15, 1.844), side(0.142, 1.83), side(0.118, 1.835)];
    const middle = side(0.129, 1.846);
    slit.forEach((p, i) => { const q = slit[(i + 1) % slit.length]!; facet(head, middle, s > 0 ? p : q, s > 0 ? q : p, BRASS.hollow); });
  }
  // The lower half of the beak, on a hinge under the ears.
  const jaw = piece(list, "jaw");
  const rows = [[-0.05, 1.834, 1.812, 0.05], [0.02, 1.812, 1.79, 0.052], [0.08, 1.798, 1.777, 0.04], [0.13, 1.782, 1.766, 0.022], [0.158, 1.768, 1.762, 0.006]] as const;
  loft(jaw, rows.map(([z, top, low, w]) => [[w, top, z], [0, top - 0.004, z], [-w, top, z], [-w * 0.7, low, z], [w * 0.7, low, z]] as Vec3[]), (r, i) => (i < 2 ? BRASS.hollow : i === 3 ? BRASS.low : r % 2 ? BRASS.mid : BRASS.low));
  const neck = piece(list, "neck");
  turned(neck, 0, -0.005, [[1.69, 0.038], [1.725, 0.036], [1.73, 0.031], [1.76, 0.033], [1.765, 0.029], [1.795, 0.031], [1.835, 0.028]], (r, i) => (r % 2 ? BRASS.dark : i % 2 ? BRASS.low : BRASS.mid), 8);
}

/** A bone of brass between two joints: thick at the upper end, thin along its middle. */
function shaft(mesh: PaintMesh, from: Vec3, to: Vec3, radii: readonly (readonly [number, number])[], flat = 1): void {
  tube(mesh, radii.map(([k]) => mix(from, to, k)), radii.map(([, r]) => r), bright, 6, flat);
}

function arm(list: Part[], n: 0 | 1): void {
  const s = SIDES[n];
  const { upper, lower, end, root, joint, at } = arms[n]!;
  const [top, low, hand] = [piece(list, upper), piece(list, lower), piece(list, end)];
  knob(top, root, [0.036, 0.034, 0.036], BRASS.mid, 8);
  shaft(top, root, joint, [[0, 0.033], [0.16, 0.031], [0.5, 0.022], [0.84, 0.021], [0.9, 0.032], [1.01, 0.03]]);
  knob(top, joint, [0.031, 0.031, 0.036], BRASS.edge, 8);
  shaft(low, joint, at, [[0.02, 0.028], [0.1, 0.028], [0.17, 0.036], [0.42, 0.024], [0.7, 0.018], [0.95, 0.017]]);
  knob(hand, at, [0.028, 0.028, 0.028], BRASS.edge, 8);
  // The palm looks at its own side: broad to the front, thin across.
  const palm = [[0.915, 0.634, 0.032, 0.02], [0.875, 0.641, 0.042, 0.024], [0.8, 0.655, 0.05, 0.018]] as const;
  loft(hand, [...palm].reverse().map(([y, x, deep, thick]) => ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([p, q]): Vec3 => [s * x + p * thick, y, q * deep])), (r, i) => ((i === 0) === (s > 0) ? (r ? BRASS.light : BRASS.edge) : i % 2 ? BRASS.mid : BRASS.low));
  const [claw, tips, thumb] = [piece(list, `claw${s}`), piece(list, `tips${s}`), piece(list, `thumb${s}`)];
  // Its nails glow before a blow: only those of the hand that strikes, as its own right hand does.
  const nails = piece(list, `tips${s}`, s < 0 ? "threat" : "plain");
  for (const k of [-1, 0, 1]) {
    const [a, b, c, d]: Vec3[] = [[s * 0.662, 0.808, k * 0.034], [s * 0.695, 0.712, k * 0.047], [s * 0.688, 0.663, k * 0.052], [s * (k ? 0.662 : 0.667), 0.622 + Math.abs(k) * 0.012, k * 0.05]] as [Vec3, Vec3, Vec3, Vec3];
    tube(claw, [a!, b!], [0.0125, 0.0115], six, 5);
    tube(tips, [mix(a!, b!, 0.94), b!, c!], [0.011, 0.0125, 0.0105], bright, 5);
    tube(nails, [c!, d!], [0.0108, 0.002], s < 0 ? T.ember : BRASS.dark, 5);
  }
  tube(thumb, [[s * 0.612, 0.876, 0.026], [s * 0.584, 0.832, 0.034], [s * 0.574, 0.772, 0.036], [s * 0.584, 0.71, 0.032]], [0.014, 0.0135, 0.012, 0.002], six, 5);
}

function leg(list: Part[], n: 0 | 1): void {
  const s = SIDES[n];
  const { upper, lower, end, root, joint, at } = legs[n]!;
  const [thigh, shin, foot, toes] = [piece(list, upper), piece(list, lower), piece(list, end), piece(list, `toes${s}`)];
  shaft(thigh, [root[0], 0.8, root[2]], joint, [[0, 0.06], [0.06, 0.056], [0.14, 0.042], [0.5, 0.034], [0.78, 0.029], [0.86, 0.03]]);
  // The knee: a fork about a round pin.
  const [x, y, z] = joint;
  for (const p of SIDES) loft(thigh, [[-0.025, 0.022, 0.012], [0.02, 0.036, 0.013], [0.062, 0.03, 0.02]].map(([up, deep, thick]) => ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([a, b]): Vec3 => [x + p * 0.03 + a * thick!, y + up!, z + b * deep!])), (r, i) => (i % 2 ? BRASS.mid : r ? BRASS.light : BRASS.mid));
  loft(thigh, [-1, -0.8, 0.8, 1].map((k) => Array.from({ length: 8 }, (_, i): Vec3 => { const a = (i / 8) * TURN; const r = Math.abs(k) === 1 ? 0.026 : 0.034; return [x + k * 0.053, y - 0.004 + Math.cos(a) * r, z + Math.sin(a) * r]; })), (r, i) => (r === 1 ? BRASS.low : i % 2 ? BRASS.edge : BRASS.light));
  shaft(shin, joint, at, [[0, 0.016], [0.08, 0.018], [0.13, 0.026], [0.24, 0.039], [0.42, 0.024], [0.6, 0.0175], [0.96, 0.0165]]);
  knob(foot, at, [0.03, 0.029, 0.03], BRASS.edge, 8);
  for (const [i, a] of [-0.52, 0, 0.52].entries()) {
    const way = a + s * 0.13;
    const reach = i === 1 ? 1 : 0.94;
    const to = (far: number, up: number): Vec3 => [at[0] + Math.sin(way) * far * reach, up, at[2] + Math.cos(way) * far * reach];
    tube(foot, [[at[0], 0.075, at[2]], to(0.055, 0.052), to(0.115, 0.034)], [0.024, 0.022, 0.0165], bright, 5);
    tube(toes, [to(0.105, 0.036), to(0.15, 0.042), to(0.19, 0.032)], [0.015, 0.0165, 0.0135], six, 5);
    tube(toes, [to(0.185, 0.033), to(0.21, 0.022), to(0.245, 0.003)], [0.0135, 0.0105, 0.002], BRASS.dark, 5);
  }
  tube(foot, [[at[0], 0.07, at[2]], [at[0] - s * 0.008, 0.045, at[2] - 0.045], [at[0] - s * 0.012, 0.028, at[2] - 0.07], [at[0] - s * 0.014, 0.003, at[2] - 0.1]], [0.022, 0.018, 0.0135, 0.002], bright, 5);
}

export function limbs(list: Part[]): void {
  skull(list);
  for (const n of [0, 1] as const) {
    arm(list, n);
    leg(list, n);
  }
}
