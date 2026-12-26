import { blend, type PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { blot, C, copper, limb, rounds, skinned } from "./formalin-paint";
import { FIRST, legs, RODS, SECOND, WIDE } from "./formalin-rig";
import { mix, SIDES, T, TURN } from "./terror-kit";

/** What holds the jars of the Formalin-Totem together and what heats them: copper, a flame, and six legs of blown glass. */

const at = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r];
/** A turned piece of copper; `lift` says for each round whether it is an edge (1) or a hollow (0). */
function turned(mesh: PaintMesh, profile: readonly (readonly [y: number, r: number, lift: number])[], sides: number, seed: number): void {
  skinned(mesh, rounds(profile.map(([y, r]) => [y, r] as const), sides, 0.1), (r, i, p) => {
    const [, , lift] = profile[r]!;
    // Hammered by hand: no two of its panels take the light alike.
    return copper(p, Math.min(1, Math.max(0, lift + 0.2 * Math.sin(i * 2.4 + seed))), seed);
  });
}
const rivet = (mesh: PaintMesh, a: number, r: number, y: number, size: number): void => {
  const [x, , z] = at(a, 1, 0);
  const round = (far: number, wide: number): Vec3[] => Array.from({ length: 5 }, (_, i): Vec3 => { const b = (i / 5) * TURN; return [x * (r + far) + z * Math.cos(b) * wide, y + Math.sin(b) * wide, z * (r + far) - x * Math.cos(b) * wide]; });
  skinned(mesh, [round(0, size), round(size * 0.8, 0)], (k, i) => blend(C.copper, C.copperLight, k ? 0.9 : i < 3 ? 0.4 : 0));
};

export function iron(list: Part[]): void {
  const base = piece(list, "base"), pan = piece(list, "col0");
  turned(base, [[0.352, 0.0005, 0.1], [0.352, 0.19, 0.35], [0.368, 0.21, 0.9], [0.392, 0.213, 0.6], [0.402, 0.196, 0.1], [0.425, 0.23, 0.35], [0.5, 0.276, 0.6], [0.53, 0.294, 0.3]], 18, 1);
  turned(pan, [[0.527, 0.29, 0.1], [0.533, 0.352, 0.4], [0.553, 0.378, 0.9], [0.664, 0.38, 0.55], [0.688, 0.364, 1], [0.678, 0.334, 0.2]], 18, 2);
  for (let i = 0; i < 9; i++) rivet(pan, (i / 9) * TURN + 0.35, 0.375, 0.63, 0.017);
  // Claws that hold the lowest jar, bent inwards over its foot.
  for (const s of SIDES) limb(pan, [[s * 0.212, 0.6, 0.325, 0.04], [s * 0.222, 0.65, 0.35, 0.034], [s * 0.22, 0.76, 0.336, 0.025], [s * 0.212, 0.85, 0.322, 0.02], [s * 0.204, 0.872, 0.318, 0.014]], (k, n, p) => copper(p, 0.35 + 0.35 * n[1] + 0.25 * n[2] - 0.2 * k, 7), { sides: 6, steps: 1 });
  for (const [n, y] of [[1, FIRST], [2, SECOND]] as const) {
    const hoop = piece(list, `col${n}`);
    // A hoop rolled from thick wire, open in the middle.
    turned(hoop, [[y - 0.024, WIDE + 0.006, 0.1], [y - 0.03, 0.39, 0.35], [y, 0.409, 0.75], [y + 0.03, 0.392, 1], [y + 0.022, WIDE + 0.006, 0.4]], 18, 3 + n);
    for (const a of RODS) knuckle(hoop, a, y, n);
  }
  for (const a of RODS) {
    knuckle(pan, a, 0.632, 0);
    for (const [n, y0, y1] of [[0, 0.63, FIRST], [1, FIRST, SECOND]] as const) {
      // A rod goes with the collar above as well as with the one below, so none is torn out of its nut as the jars rock.
      const rod = piece(list, `col${n}`, "plain", ([, y]) => ({ bone: `col${n + 1}`, share: smooth(y0 + 0.05, y1 - 0.03, y) }));
      const bow = (k: number): Vec3 => at(a, 0.388 + 0.003 * Math.sin(k * 5 + a), lerp(y0, y1, k));
      limb(rod, [0, 0.5, 1].map((k) => [...bow(k), 0.0175]), (_, m, p) => copper(p, 0.42 + 0.3 * m[2] - 0.2 * m[0], 11), { sides: 5, steps: 1, ends: "none" });
    }
  }
}
/** Where a rod goes through a collar: a nut that is no longer round. */
function knuckle(mesh: PaintMesh, a: number, y: number, seed: number): void {
  const [x, , z] = at(a, 0.392, 0);
  const rows = rounds([[-0.044, 0.02], [-0.03, 0.037], [0.03, 0.037], [0.046, 0]], 5, a).map((row) => row.map(([p, q, s]): Vec3 => [p + x, q + y, s + z]));
  skinned(mesh, rows, (r, _, p) => copper(p, [0.1, 0.5, 1, 0.8][r]!, 13 + seed));
}

/** The spirit burner and what burns on it. Its bright heart is the weak spot; the two hulls round it glow by themselves, like the light in the murk about them. */
export function flame(list: Part[]): void {
  const cup = piece(list, "col0", "crack");
  skinned(cup, rounds([[0.688, 0.15], [0.705, 0.158], [0.716, 0.142], [0.71, 0.1], [0.75, 0.05], [0.757, 0]], 12), (r, i) => blend(blend(T.bronze.color, T.gilt.color, [0.1, 0.6, 1, 0.3, 0.9, 1][r]!), C.copperDark, 0.35 * (0.5 + 0.5 * Math.sin(i * 1.8 + r))), { down: true });
  const bend = ([, y]: Vec3) => ({ bone: "flametip", share: smooth(0.8, 1.05, y) });
  const light = (y: number): Rgb => blend(blend(T.amber.color, [1, 0.86, 0.42], 0.85 * smooth(0.9, 0.78, y)), [0.86, 0.33, 0.03], 0.7 * smooth(0.95, 1.08, y));
  const tongue = (mesh: PaintMesh, x: number, z: number, y0: number, high: number, wide: number, lean: number, colour: (y: number) => Rgb, inside: boolean, sides: number): void => {
    const rows = [[0, 0.32], [0.12, 0.82], [0.27, 1], [0.44, 0.82], [0.62, 0.5], [0.8, 0.23], [1, 0.004]].map(([k, r]) => Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * TURN;
      const lick = 1 + 0.12 * Math.sin(a * 2 + k! * 6 + x * 40);
      return [x + lean * k! ** 1.6 + 0.012 * Math.sin(k! * 7 + x * 30) + Math.sin(a) * wide * r! * lick, y0 + high * k!, z + Math.cos(a) * wide * r! * lick];
    }));
    skinned(mesh, rows, (_, __, [, y]) => colour(y), { inside, down: true });
  };
  const heart = piece(list, "flame", "weak", bend);
  tongue(heart, 0, 0, 0.75, 0.32, 0.058, 0.006, light, false, 9);
  tongue(heart, -0.044, 0.018, 0.752, 0.17, 0.028, -0.026, (y) => light(y + 0.09), false, 5);
  tongue(heart, 0.046, -0.012, 0.752, 0.2, 0.029, 0.024, (y) => light(y + 0.07), false, 5);
  const blaze = piece(list, "flame", "crack", bend);
  tongue(blaze, 0.004, 0, 0.738, 0.41, 0.104, -0.012, (y) => blend([0.93, 0.4, 0.05], [0.42, 0.14, 0.02], smooth(0.92, 1.12, y)), true, 10);
  const glow = piece(list, "col0", "crack");
  for (const [r, low, high, colour] of [[0.17, 0.715, 1.13, blend(C.hot, C.warm, 0.35)], [0.235, 0.705, 1.165, blend(C.warm, C.murk, 0.1)]] as const)
    skinned(glow, rounds([[0, 0.6], [0.2, 0.95], [0.42, 1], [0.68, 0.8], [0.88, 0.45], [1, 0.004]].map(([k, s]) => [lerp(low, high, k!), r * s!] as const), 12), (row, i) => scale(colour, 1 - 0.05 * row + 0.08 * Math.sin(i * 1.7 + row)), { inside: true, down: true });
}

/** Blown glass with nothing in it: along it run a bright line, a dimmer one across from it, and the dark between them; where it was joined it is thick and pale. */
const blown = (joints: readonly number[]) => (along: number, n: Vec3, [x, y, z]: Vec3, side: number): Rgb => {
  const stripe = [0.95, 0.05, 0.42, 0.1, 0.6, 0.02][side % 6]!;
  const lit = stripe * (0.75 + 0.35 * blot(x, y, z, 0.07, 2)) + 0.16 * n[1];
  const thick = joints.reduce((most, k) => Math.max(most, 1 - smooth(0, 0.07, Math.abs(along - k))), 0);
  const own = blend(C.boneDark, C.bone, smooth(-0.05, 0.6, lit + 0.3 * thick));
  return blend(own, C.shine, smooth(0.62, 1.05, lit + 0.25 * thick));
};
export function limbs(list: Part[]): void {
  for (const { upper, lower, hip, knee, foot } of legs) {
    const ankle: Vec3 = [foot[0] * 0.945, 0.34, foot[2] * 0.945];
    const [thigh, shin] = [piece(list, upper), piece(list, lower)];
    const line = (a: Vec3, b: Vec3, rows: readonly (readonly [number, number])[]): number[][] => rows.map(([k, r]) => [...mix(a, b, k), r]);
    limb(thigh, line(hip, knee, [[0, 0.042], [0.2, 0.03], [0.55, 0.035], [0.92, 0.028]]), blown([0, 1]), { sides: 6, steps: 1, ends: "last" });
    // Drawn out to a point below, as pipettes are.
    limb(shin, [...line(knee, ankle, [[-0.07, 0.036], [0.02, 0.047], [0.15, 0.03], [0.58, 0.034], [0.88, 0.026], [1, 0.039]]), ...line(ankle, foot, [[0.12, 0.028], [0.28, 0.031], [0.97, 0.004]])], blown([0.11, 0.56]), { sides: 6, steps: 1 });
    // The copper socket it is set into.
    const [x, y, z] = hip;
    const out = Math.hypot(x, z);
    limb(piece(list, "base"), [[(x / out) * 0.225, y - 0.014, (z / out) * 0.225, 0.055], [x * 1.08, y + 0.008, z * 1.08, 0.047]], (k, n, p) => copper(p, 0.3 + 0.3 * k + 0.3 * n[1], 17), { sides: 6, steps: 1, ends: "last" });
  }
}
