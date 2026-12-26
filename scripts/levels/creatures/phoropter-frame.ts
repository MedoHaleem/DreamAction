import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, loft, type Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { across, ASIDE, block, brass, cast, dial, enamel, facing, inset, lathed, LIMBS, link, lying, screw, standing, steel, turned } from "./phoropter-shape";
import { mix, patch, SIDES, TURN } from "./terror-kit";

/** What carries the wings of the Oculist's Rig: the turned foot with its four callipers, the gear box and the crank. */

/** The foot, turned from one piece of brass: heights and radii off the front view. */
const FOOT = [[1.12, 0.082], [1.124, 0.108], [1.06, 0.126], [0.98, 0.176], [0.948, 0.166], [0.928, 0.122], [0.902, 0.115], [0.886, 0.149], [0.866, 0.15], [0.842, 0.141], [0.745, 0.105], [0.694, 0.045]] as const;
/** How much lighter each band of it is than its neighbours, from below. */
const BANDS = [-0.16, 0.0, -0.14, 0.34, 0.06, -0.26, -0.16, -0.24, 0.3, 0.02, -0.08, 0.3, 0.2] as const;

function foot(list: Part[]): void {
  const body = piece(list, "body");
  const n = 13;
  loft(body, [...FOOT].reverse().map(([y, r]) => Array.from({ length: n }, (_, i): Vec3 => [Math.sin((i / n) * TURN) * r, y, Math.cos((i / n) * TURN) * r])), (r, i) => {
    // Edges catch the light, grooves and undersides lie in their own shade.
    return brass(standing(i, n) * 0.85 + BANDS[Math.min(r, BANDS.length - 1)]!);
  }, "both");
}

/** The drum of a joint: a pin through it with a cut across its head. */
function joint(mesh: PaintMesh, [x, y, z]: Vec3, r: number, half: number, way: number, turn: number): void {
  const n = 8;
  const look = lathed(brass, "scfc", n);
  const near = z + way * half;
  const rings = [[z - way * half, r * 0.92], [near - way * 0.012, r], [near, r * 0.84], [near + way * 0.009, r * 0.5]] as const;
  turned(mesh, x, y, way > 0 ? rings : [...rings].reverse(), way > 0 ? look : (b, i) => look(b === 0 ? 3 : 2 - Math.min(2, b), i), n);
  const [c, s, face] = [Math.cos(turn) * r * 0.42, Math.sin(turn) * r * 0.42, near + way * 0.0102];
  const w = 0.2;
  const slot = ([[1, w], [-1, w], [-1, -w], [1, -w]] as const).map(([u, v]): Vec3 => [x + c * u - s * v, y + s * u + c * v, face]);
  if (way > 0) mesh.quad(slot[0]!, slot[1]!, slot[2]!, slot[3]!, brass(0.05));
  else mesh.quad(slot[3]!, slot[2]!, slot[1]!, slot[0]!, brass(0.05));
}

function legs(list: Part[]): void {
  for (const { strut, upper, lower, point, hip, low, knee, ankle, foot: [fx, , fz], s, z } of LIMBS) {
    const [stub, thigh, shin, spike] = [piece(list, strut), piece(list, upper), piece(list, lower), piece(list, point)];
    /** A forged link, waisted between its ends. */
    const forged = (mesh: PaintMesh, a: Vec3, b: Vec3, r0: number, r1: number, r2: number, sides: number, flat: number): void => link(mesh, [a, mix(a, b, 0.4), b], [r0, r1, r2], sides, flat, (i) => brass(facing(i, sides, a, b)));
    forged(stub, hip, low, 0.036, 0.028, 0.034, 6, 1);
    joint(stub, hip, 0.052, 0.04, z, 0.6 * s);
    // Two flat rails with air between them, as on a pair of callipers.
    for (const k of [-1, 1]) forged(thigh, [low[0], low[1], low[2] + k * 0.022], [knee[0], knee[1], knee[2] + k * 0.022], 0.028, 0.021, 0.027, 4, 0.5);
    joint(thigh, low, 0.057, 0.045, z, 1.1 * s);
    forged(shin, knee, ankle, 0.038, 0.032, 0.033, 6, 0.85);
    joint(shin, knee, 0.061, 0.047, z, -0.4 * s);
    joint(spike, ankle, 0.05, 0.04, z, 0.2 * s);
    // The point swells below its joint and runs out in a slight curve, like a thorn.
    const down = (k: number, out: number): Vec3 => [lerp(ankle[0], fx, k) + s * out, ankle[1] * (1 - k), lerp(ankle[2], fz, k)];
    link(spike, [down(0.06, 0), down(0.18, 0.003), down(0.55, z > 0 ? 0.01 : 0), down(1, 0)], [0.03, 0.04, 0.026, 0.002], 6, 1, (i) => brass(facing(i, 6, ankle, [fx, 0, fz]) + 0.05));
  }
}

function box(list: Part[]): void {
  const head = piece(list, "head"), rods = piece(list, "rods"), needle = piece(list, "needle");
  // A slim post behind everything, bent because the head hangs beside its foot, and the yoke on which the wings hang.
  link(head, [[-ASIDE, 1.1, 0], [-0.7 * ASIDE, 1.19, -0.115], [0, 1.6, -0.096]], [0.06, 0.03, 0.024], 5, 1, (i) => steel(0.55 * standing(i, 5)));
  for (const s of SIDES) {
    block(head, s > 0 ? [0.09, 0.385] : [-0.385, -0.09], [1.55, 1.63], [-0.06, 0.03], enamel, 0.24);
    block(head, s > 0 ? [0.338, 0.36] : [-0.36, -0.338], [1.6, 1.685], [-0.02, 0.012], enamel, 0.5);
    for (const [x, y] of [[0.26, 1.592], [0.295, 1.775]] as const) screw(head, s * x, y, y < 1.6 ? -0.06 : -0.075, 0.011, x * 9, -1);
  }
  block(head, [-0.115, 0.115], [1.435, 1.53], [-0.065, -0.02], enamel, 0.26);
  const gear = [[-0.306, 1.618], [0.306, 1.618], [0.332, 1.812], [-0.332, 1.812]] as const;
  cast(head, gear, -0.075, 0.075, enamel, { edge: 0.011, lip: 0.007, sunk: 0.004, tone: 0.36 });
  // The bracket: a stepped plate that narrows down to one round nut.
  const bracket = [[-0.05, 1.5], [0.05, 1.5], [0.078, 1.62], [0.08, 1.872], [-0.08, 1.872], [-0.078, 1.62]] as const;
  cast(head, bracket, 0.06, 0.112, enamel, { edge: 0.01, tone: 0.42 });
  cast(head, inset([[-0.034, 1.61], [0.034, 1.61], [0.036, 1.87], [-0.036, 1.87]], 0), 0.1, 0.13, enamel, { edge: 0.007, tone: 0.55, back: false });
  block(head, [-0.02, 0.02], [1.585, 1.64], [0.105, 0.122], enamel, 0.1);
  turned(head, 0, 1.537, [[0.108, 0.052], [0.128, 0.052], [0.138, 0.044], [0.142, 0.018]], lathed(steel, "kcf", 10), 10, "last");
  screw(head, 0, 1.838, 0.13, 0.015, 0.9);
  for (const s of SIDES) screw(head, s * 0.057, 1.737, 0.112, 0.017, 0.4 * s);
  // Left a scale with a needle, right a narrow dark window.
  const window = (x: number, w: number, h: number, tone: typeof dial, k: number): void => {
    cast(head, [[x - w - 0.012, 1.708 - h - 0.012], [x + w + 0.012, 1.708 - h - 0.012], [x + w + 0.012, 1.708 + h + 0.012], [x - w - 0.012, 1.708 + h + 0.012]], 0.066, 0.083, enamel, { edge: 0.006, tone: 0.66, back: false });
    patch(head, [[x - w, 1.708 - h, 0.0838], [x + w, 1.708 - h, 0.0838], [x + w, 1.708 + h, 0.0838], [x - w, 1.708 + h, 0.0838]], tone(k));
  };
  window(-0.19, 0.045, 0.029, dial, 1);
  window(0.19, 0.045, 0.026, enamel, 0);
  patch(head, [[0.168, 1.697, 0.0845], [0.212, 1.697, 0.0845], [0.212, 1.719, 0.0845], [0.168, 1.719, 0.0845]], steel(0.62));
  for (let i = 0; i < 7; i++) {
    const a = 0.75 - (i * 1.5) / 6;
    const [x, y, u] = [Math.sin(a), Math.cos(a), i % 3 ? 0.0012 : 0.0022];
    const [p, q] = [0.026, i % 3 ? 0.034 : 0.038];
    head.quad([-0.19 + x * p + u, 1.69 + y * p, 0.0845], [-0.19 + x * q + u, 1.69 + y * q, 0.0845], [-0.19 + x * q - u, 1.69 + y * q, 0.0845], [-0.19 + x * p - u, 1.69 + y * p, 0.0845], enamel(0));
  }
  patch(needle, [[-0.194, 1.687, 0.0855], [-0.186, 1.687, 0.0855], [-0.19, 1.727, 0.0855]], enamel(0));
  // Knurled ends that turn, as the glasses do, on one rod through all of it.
  const end = (x0: number, x1: number, y: number, r: number): void => { const k = Math.sign(x1 - x0); across(y === 1.845 ? rods : head, y, 0, [[x0, r * 0.84], [x0 + k * 0.008, r], [x1 - k * 0.008, r], [x1, r * 0.84]], (band, i) => steel(band === 1 && i % 2 ? lying(i, 10) * 0.2 : lying(i, 10) + (band === 3 ? 0.1 : 0.05)), 10); };
  end(-0.288, -0.364, 1.845, 0.044);
  end(-0.345, -0.415, 1.752, 0.047);
  end(0.345, 0.415, 1.752, 0.047);
  across(rods, 1.845, 0, [[-0.3, 0.017], [0.3, 0.017]], (_, i) => steel(lying(i, 5) + 0.1), 5, "none");
  across(rods, 1.845, 0, [[0.28, 0.024], [0.342, 0.022]], (_, i) => steel(lying(i, 7) + 0.1), 7);
  for (const s of SIDES) {
    across(head, 1.845, 0, [[s * 0.13, 0.018], [s * 0.136, 0.036], [s * 0.276, 0.036], [s * 0.281, 0.018]], (_, i) => enamel(lying(i, 8)), 8, "none");
    across(head, 1.752, 0, [[s * 0.31, 0.022], [s * 0.35, 0.022]], (_, i) => enamel(lying(i, 5)), 5, "none");
  }
}

function crank(list: Part[]): void {
  const mesh = piece(list, "crank");
  const column = (y: number, w: number, d: number): Vec3[] => ([[0.72, 1], [1, 0.6], [1, -0.6], [0.72, -1], [-0.72, -1], [-1, -0.6], [-1, 0.6], [-0.72, 1]] as const).map(([x, z]): Vec3 => [x * w, y, z * d]);
  loft(mesh, [column(1.865, 0.062, 0.05), column(1.96, 0.055, 0.046), column(2.022, 0.052, 0.044), column(2.032, 0.044, 0.036)], (_, i) => enamel([0.42, 0.24, 0.1, 0.1, 0.16, 0.5, 0.72, 0.5][i]!), "last");
  // The arm runs thinner to its end, where a second knob stands on a collar.
  loft(mesh, ([[0.03, 0.044, 0.034], [0.08, 0.04, 0.032], [0.215, 0.028, 0.024], [0.225, 0.02, 0.018]] as const).map(([x, h, d]) => ([[-1, -0.6], [-0.6, -1], [0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6]] as const).map(([y, z]): Vec3 => [x, 1.975 + (0.044 - h) + y * h, z * d])), (_, i) => enamel([0.05, 0.1, 0.3, 0.8, 0.62, 0.4, 0.22, 0.05][i]!), "last");
  across(mesh, 1.985, 0, [[0.21, 0.017], [0.25, 0.017]], (_, i) => steel(lying(i, 5)), 5, "none");
  const post = (x: number, profile: readonly (readonly [number, number])[], of: typeof steel, n: number, bands: string, ends: "both" | "last" | "none"): void => loft(mesh, profile.map(([y, r]) => Array.from({ length: n }, (_, i): Vec3 => [x + Math.sin((i / n) * TURN) * r, y, Math.cos((i / n) * TURN) * r])), (r, i) => { const kind = bands[Math.min(r, bands.length - 1)]; const dim = of === enamel ? 0.55 : 1;
    return of(dim * (kind === "k" && i % 2 ? standing(i, n) * 0.2 : kind === "t" ? 0.74 : standing(i, n) + (kind === "c" ? 0.24 : 0.12))); }, ends);
  post(0.276, [[1.955, 0.03], [1.963, 0.036], [2.012, 0.036], [2.02, 0.03]], enamel, 8, "cscc", "both");
  for (const [x, r] of [[0, 0.054], [0.276, 0.05]] as const) {
    post(x, [[2.0, 0.026], [2.042, 0.026]], steel, 6, "s", "none");
    post(x, [[2.04, r * 0.9], [2.047, r], [2.086, r], [2.1, r * 0.84]], steel, 12, "ckct", "last");
  }
}

export function frame(list: Part[]): void {
  foot(list);
  legs(list);
  box(list);
  crank(list);
}
