import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp } from "../../arena/creatures/rig";
import { ANKLE, ARMS, held, HIP, KNEE, nodded } from "./tallow-rig";
import { CAPE_DRIPS } from "./tallow-cape";
import { type Groove, type Limb, limbOf, waxen, wrap } from "./tallow-wax";
import { mix, SIDES, TURN } from "./terror-kit";

/** Arms, hands, legs and feet of Weeping Tallow, and every drip that hangs on him. */

type Point = readonly [number, number, number, number];
const with4 = (p: Vec3, r: number): Point => [p[0], p[1], p[2], r];

const ROPES = 5;
/** Where he has melted deepest between the ropes: a few long shallow grooves that run along the limb, and soft holes in forearms and thighs. */
const ARM_GROOVES: Record<number, readonly Groove[]> = {
  [-1]: [[0, 0.14, 0.44], [2, 0.2, 0.5], [0, 0.54, 0.73, 0.60], [4, 0.68, 0.88, 0.56], [1, 0.6, 0.85]],
  [1]: [[0, 0.2, 0.36, 0.52], [1, 0.32, 0.55], [2, 0.14, 0.42], [4, 0.54, 0.73, 0.60], [0, 0.68, 0.88, 0.56]],
};
/** Along the leg the knee is at 0.375. */
const LEG_GROOVES: Record<number, readonly Groove[]> = {
  [-1]: [[1, 0.06, 0.22, 0.52], [2, 0.18, 0.35, 0.50], [0, 0.18, 0.34], [3, 0.1, 0.3], [2, 0.46, 0.66, 0.50], [3, 0.5, 0.7]],
  [1]: [[1, 0.07, 0.23, 0.52], [0, 0.17, 0.34, 0.50], [2, 0.14, 0.33], [3, 0.08, 0.28], [0, 0.46, 0.66, 0.50], [3, 0.5, 0.7]],
};
const armOf = (s: number): Limb => {
  const { shoulder: a, elbow: b, wrist: c } = ARMS[s]!;
  // Hardly any muscle, thick knots of wax at the joints.
  return limbOf([with4(a, 0.06), with4(mix(a, b, 0.32), 0.061), with4(mix(a, b, 0.7), 0.047), with4(b, 0.055), with4(mix(b, c, 0.27), 0.058), with4(mix(b, c, 0.7), 0.044), with4(c, 0.037)], ARM_GROOVES[s], { seed: s * 2 + 3, ropes: ROPES });
};
/** Thigh and shin are one skin round the knee. Here 0 round looks to his left, so that a quarter further is the front of the thigh and the underside of the shin. */
const legOf = (s: number): Limb => {
  const [a, b, c] = [HIP(s), KNEE(s), ANKLE(s)];
  const low = (k: number, y: number): Vec3 => { const p = mix(b, c, k); return [p[0], y, p[2]]; };
  const line = [with4(a, 0.08), with4(mix(a, b, 0.38), 0.09), with4(mix(a, b, 0.76), 0.079), with4([b[0], b[1] - 0.004, b[2] - 0.004], 0.077), with4(low(0.33, 0.086), 0.069), with4(low(0.7, 0.11), 0.05), with4(c, 0.042), with4([c[0] + s * 0.005, 0.085, c[2] - 0.045], 0.036), with4([c[0] + s * 0.008, 0.045, c[2] - 0.03], 0.034)];
  return limbOf(line, LEG_GROOVES[s], { front: [1, 0, 0], seed: s + 5, ropes: ROPES });
};
export const LIMBS = Object.fromEntries(SIDES.map((s) => [s, { arm: armOf(s), leg: legOf(s) }])) as unknown as Record<number, { arm: Limb; leg: Limb }>;

export function drawPalm(mesh: PaintMesh, s: number): void {
  const at = held(s);
  const rows = [[0.03, 0.033, 0.033], [-0.03, 0.035, 0.029], [-0.085, 0.05, 0.024], [-0.135, 0.062, 0.02], [-0.155, 0.05, 0.012]] as const;
  // Sinews stand out on its back, the palm is hollow.
  wrap(mesh, rows.map(([y, w, d], r) => Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TURN;
    const back = Math.cos(a) > 0.2 ? 0.005 * Math.cos(i * Math.PI) * Math.min(1, r) : 0;
    return at(Math.sin(a) * w, y, Math.cos(a) * d + back - 0.004 * r);
  }).reverse()), (p, n, r) => waxen(p, n, 0.03 + (r === 3 ? 0.07 : 0)));
  digit(mesh, s, 4);
}
/** Long fingers that arch from the knuckle and come down on their tips; the thumb is number 4. */
export function digit(mesh: PaintMesh, s: number, i: number): void {
  const at = held(s);
  const thumb = i === 4;
  const spread = s < 0 ? 0.31 : 0.16;
  const lean = thumb ? -s * (s < 0 ? 0.95 : 0.6) : (i - 1.5) * spread * (s < 0 ? 1 : 1.1);
  const long = (s < 0 ? 0.245 : 0.215) * (thumb ? 0.8 : [0.88, 1, 0.97, 0.8][s < 0 ? i : 3 - i]!);
  const from = thumb ? [-s * 0.036, -0.06] as const : [(i - 1.5) * 0.031, -0.135] as const;
  const line = [0, 0.14, 0.42, 0.74, 1].map((k, n): Point => {
    const up = 0.026 * Math.sin(Math.min(1, k * 1.25) * Math.PI) - 0.076 * k * k * (thumb ? 0.75 : 1);
    const sway = lean + (thumb ? s * 0.35 * k : 0);
    return with4(at(from[0] + Math.sin(sway) * long * k, from[1] - Math.cos(sway) * long * k, up), [0.018, 0.0195, 0.0145, 0.0135, 0.0065][n]!);
  });
  const [o, z] = [at(0, 0, 0), at(0, 0, 1)];
  limbOf(line, [], { front: [z[0] - o[0], z[1] - o[1], z[2] - o[2]], seed: i }).draw(mesh, { rings: 6, sides: 4, tips: "last", dark: i % 2 ? 0.05 : 0 });
}
/** Toes tucked under, spread on the floor. */
export function drawToes(mesh: PaintMesh, s: number): void {
  const [x, , z] = ANKLE(s);
  for (let i = 0; i < 3; i++) {
    const lean = s * (0.25 + (i - 0.6) * 0.65);
    const point = (k: number, y: number, r: number): Point => [x + s * 0.008 + Math.sin(lean) * k, y, z - 0.04 + Math.cos(lean) * k, r];
    limbOf([point(0.01, 0.045, 0.021), point(0.055, 0.034, 0.018), point(0.105, 0.011, 0.009)], [], { front: [0, 1, 0] }).draw(mesh, { rings: 3, sides: 4, tips: "last", dark: 0.08 });
  }
}

export interface Drip { bone: string; at: Vec3; /** The middle of what it runs down. */ into: Vec3; long: number; r: number; /** Long enough to swing by itself. */ name?: string; /** It is the end of the stream at this round of the head. */ stream?: number }
const on = (bone: string, limb: Limb, list: readonly (readonly [along: number, round: number, long: number])[]): Drip[] =>
  list.map(([along, round, long]) => ({ bone, at: limb.at(along, round, -0.004), into: limb.at(along, round, -0.045), long, r: long > 0.09 ? 0.0095 : 0.0075 }));
export const HEAD_AT = (round: number, y: number, out = 0): Vec3 => [-0.032 + Math.sin(round) * (0.123 + out), y, 0.06 + Math.cos(round) * (0.118 + out)];
/** The streams of the candle: round, how far down each ends, how thick. Those that end below the brow let go of it and hang straight, in strands before his face, and leave the flame free. */
export const STREAMS: readonly (readonly [round: number, low: number, r: number])[] = [
  [-1.25, 0.93, 0.012], [-0.85, 0.86, 0.014], [-0.5, 1.0, 0.013], [-0.16, 1.055, 0.012], [0.18, 1.03, 0.014], [0.52, 0.99, 0.011], [0.86, 0.94, 0.013], [1.2, 0.87, 0.014],
];
/** Here they leave the candle. */
export const BROW = 1.1;
export const HUNG = (round: number): Vec3 => nodded(HEAD_AT(round, BROW, 0.006));
const [R, L] = [LIMBS[-1]!, LIMBS[1]!];
/** What hangs from him: some sixteen large ones, a few small ones between. */
export const DRIPS: readonly Drip[] = [
  ...STREAMS.map(([a, low, r]) => ({ bone: "head", at: HUNG(a), into: HUNG(a), long: HUNG(a)[1] - low, r, stream: a })),
  ...CAPE_DRIPS,
  ...on("arm-1", R.arm, [[0.4, -1.4, 0.135]]), ...on("fore-1", R.arm, [[0.57, -1.5, 0.075], [0.66, -1.4, 0.12], [0.8, -1.4, 0.13]]),
  ...on("arm1", L.arm, [[0.25, 1.0, 0.12], [0.36, 0.9, 0.14], [0.46, -1.2, 0.08]]), ...on("fore1", L.arm, [[0.53, -1.3, 0.11], [0.61, -1.5, 0.14]]),
  ...([[-0.07, 0.35, -0.11, 0.13], [0.055, 0.35, -0.11, 0.11], [0.15, 0.42, -0.25, 0.08], [-0.15, 0.41, -0.25, 0.08]] as const).map(([x, y, z, long]) => ({ bone: "hips", at: [x, y, z] as Vec3, into: [x * 0.8, y + 0.04, -0.14] as Vec3, long, r: 0.0095 })),
  ...on("thigh-1", R.leg, [[0.13, 2.5, 0.13], [0.21, 1.9, 0.075]]), ...on("thigh1", L.leg, [[0.16, 1.0, 0.13], [0.19, 2.8, 0.08]]),
].map((one, i) => (one.long >= 0.115 ? { ...one, name: `drip${i}` } : one));
/** So much of a drip follows its own bone: its broad root stays on the skin. */
export const hangs = ({ at, long, name }: Drip) => ([, y]: Vec3): { bone: string; share: number } => ({ bone: name!, share: lerp(0, 1, Math.min(1, Math.max(0, (at[1] - y) / (long * 0.22)))) });
