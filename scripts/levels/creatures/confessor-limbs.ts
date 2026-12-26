import { cross, type Look, norm, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { rod, W } from "./confessor-carving";
import { FINGERS, type Limb, LIMBS, WITHIN, type Within } from "./confessor-rig";
import { piece } from "./opera-chamber";
import { knob, mix } from "./terror-kit";

/** What the Whisper-Grille crawls on, and the hands of whoever sits in it. */

/** A piece of a limb, and how thick it is at each share of its length. */
interface Turned { mesh: PaintMesh; a: Vec3; b: Vec3; thick(k: number): number }
/** A length of turned wood: ridges stay light, the flutes between them dark. `profile` is [share of the way, radius]. */
function turned(mesh: PaintMesh, a: Vec3, b: Vec3, profile: readonly (readonly [number, number])[]): Turned {
  const flutes = [W.limbLight, W.limb, W.limbDark, W.limb, W.limbLight, W.limb, W.limbDark, W.limb];
  rod(mesh, profile.map(([k]) => mix(a, b, k)), profile.map(([, r]) => r), (ring, side) => (ring === 0 ? W.limbDark : ring === profile.length - 2 ? W.limbLight : flutes[side]!), 8);
  return { mesh, a, b, thick: (k) => { const i = Math.max(1, profile.findIndex(([at]) => at >= k)); const [[k0, r0], [k1, r1]] = [profile[i - 1]!, profile[i]!]; return lerp(r0, r1, (k - k0) / (k1 - k0)); } };
}

function limb(list: Part[], one: Limb): void {
  const { upper, lower, fore, joints: [a, b, c] } = one;
  const [top, low] = [piece(list, upper), piece(list, lower)];
  if (fore) {
    knob(top, a, [0.088, 0.095, 0.088], W.limbLight, 7);
    const over = turned(top, a, b, [[0.08, 0.06], [0.2, 0.072], [0.42, 0.058], [0.68, 0.062], [0.86, 0.078], [0.93, 0.08], [0.97, 0.05]]);
    rod(low, [mix(b, a, 0.1), b, mix(b, c, 0.08)], [0.05, 0.06, 0.052], W.limbDark, 7);
    const under = turned(low, b, c, [[0.05, 0.05], [0.09, 0.074], [0.2, 0.084], [0.42, 0.066], [0.72, 0.048], [0.9, 0.058], [0.95, 0.06], [0.97, 0.04]]);
    for (const piece of [over, under]) {
      flute(piece, 0.2, 0.8, [one.side, 0, 0], 0.018);
      flute(piece, 0.24, 0.84, [one.side * 0.2, 0.35, 1], 0.016);
    }
    rod(low, [mix(c, b, 0.04), c, mix(c, one.ball, 0.12)], [0.042, 0.046, 0.04], W.limbDark, 6);
  } else {
    knob(top, a, [0.09, 0.1, 0.09], W.limb, 6);
    const over = turned(top, a, b, [[0.03, 0.07], [0.12, 0.088], [0.35, 0.078], [0.7, 0.066], [0.9, 0.082], [1, 0.07]]);
    // The knee is a cap that sits on the shin and bends with it.
    rod(low, [mix(b, c, -0.125), mix(b, c, -0.09), mix(b, c, 0.01), mix(b, c, 0.1)], [0.05, 0.08, 0.092, 0.08], (r, k) => (r === 0 ? W.limb : k % 4 === 0 ? W.limbLight : k % 2 ? W.limb : W.limbDark), 8, "first");
    const under = turned(low, b, c, [[0.08, 0.07], [0.12, 0.096], [0.24, 0.09], [0.5, 0.068], [0.78, 0.058], [0.93, 0.068], [0.985, 0.074], [0.99, 0.05]]);
    for (const piece of [over, under]) {
      flute(piece, 0.2, 0.82, [one.side, 0, 0.1], 0.022);
      flute(piece, 0.18, 0.72, [0, 0.35, 1], 0.02);
    }
  }
}

/** Points of a hand or foot: sideways, up from the floor, forward from the wrist. */
const place = ({ foot: [x, , z], yaw }: Limb) => (side: number, up: number, ahead: number): Vec3 => [x + Math.cos(yaw) * side + Math.sin(yaw) * ahead, up, z - Math.sin(yaw) * side + Math.cos(yaw) * ahead];

/** A long hand that stands on its fingertips, its palm off the floor. */
function standingHand(list: Part[], one: Limb): void {
  const [palm, digits] = [piece(list, one.end), piece(list, one.digits)];
  const at = place(one);
  const h = one.foot[1];
  const slab = (up: number, ahead: number, wide: number, thick: number): Vec3[] => Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return at(-Math.sin(a) * wide, up + Math.cos(a) * thick * 0.8, ahead + Math.cos(a) * thick * 0.6);
  });
  loft(palm, [slab(h + 0.012, -0.012, 0.046, 0.042), slab(h - 0.04, 0.03, 0.054, 0.044), slab(0.27, 0.085, 0.07, 0.04), slab(0.2, 0.14, 0.08, 0.032)], (_, i) => (i % 2 ? W.handDark : W.hand));
  for (const i of FINGERS) {
    // The sinews of the back run on into the fingers.
    const [u, long] = [(i - 1.5) * 0.044, one.side > 0 ? [0.93, 1.04, 1, 0.82][i]! : [0.82, 1, 1.04, 0.93][i]!];
    rod(palm, [at(u * 0.5, h - 0.02, 0.045), at(u * 0.85, 0.28, 0.115), at(u, 0.215, 0.15)], [0.014, 0.02, 0.027], W.handLight, 4);
    const out = (i - 1.5) * 0.034;
    rod(digits, [at(u, 0.21, 0.145), at(u + out * 0.4, 0.185, 0.145 + 0.05 * long), at(u + out * 0.95, 0.135, 0.145 + 0.105 * long), at(u + out * 1.25, 0.072, 0.145 + 0.135 * long), at(u + out * 1.6, 0.004, 0.145 + 0.155 * long)], [0.028, 0.021, 0.025, 0.02, 0.008], (r, k) => (r === 3 ? W.handDark : k % 2 ? W.handLight : W.hand), 4);
  }
  const s = -one.side;
  rod(digits, [at(s * 0.05, 0.27, 0.06), at(s * 0.095, 0.225, 0.085), at(s * 0.125, 0.15, 0.115), at(s * 0.135, 0.07, 0.135), at(s * 0.14, 0.004, 0.15)], [0.028, 0.027, 0.021, 0.02, 0.008], (r, k) => (r === 3 ? W.handDark : k % 2 ? W.handLight : W.hand), 5);
}

function foot(list: Part[], one: Limb): void {
  const [sole, toes] = [piece(list, one.end), piece(list, one.digits)];
  const at = place(one);
  // Rings across the foot from the heel to the ball: [ahead, half its width, height of the instep].
  const rows = ([[-0.085, 0.034, 0.06], [-0.055, 0.056, 0.13], [0.005, 0.06, 0.2], [0.06, 0.058, 0.155], [0.14, 0.065, 0.095], [0.215, 0.074, 0.06]] as const).map(([ahead, wide, high]) =>
    ([[-1, 0], [-1, 0.45], [-0.5, 1], [0.5, 1], [1, 0.45], [1, 0]] as const).map(([x, y]) => at(-x * wide, y * high, ahead)));
  loft(sole, rows, (r, i) => (i === 2 ? W.handLight : i % 2 ? W.hand : r > 2 ? W.hand : W.handDark));
  for (let i = 0; i < 5; i++) {
    const k = one.side > 0 ? i : 4 - i;
    const [u, long] = [lerp(-0.055, 0.055, i / 4), [1, 0.92, 0.82, 0.7, 0.56][k]!];
    rod(toes, [at(u, 0.034, 0.195), at(u * 1.2, 0.047, 0.195 + 0.085 * long), at(u * 1.35, 0.024, 0.195 + 0.145 * long), at(u * 1.45, 0.006, 0.195 + 0.195 * long)], [0.02, 0.021, 0.018, 0.006], (r, side) => (r === 2 ? W.handDark : side % 2 ? W.handLight : W.hand), 4);
  }
}

/** One bone of a finger: thick at both ends and thin between them; the last one runs out into a point. */
function phalanx(mesh: PaintMesh, a: Vec3, b: Vec3, r: number, last: boolean): void {
  const look = (ring: number, side: number): Look => (last && ring === 2 ? W.nail : side === 1 || side === 2 ? W.boneLight : side === 4 ? W.boneDark : W.bone);
  if (last) rod(mesh, [a, mix(a, b, 0.2), mix(a, b, 0.72), b], [r * 1.02, r * 0.95, r * 0.82, r * 0.25], look, 5);
  else rod(mesh, [mix(a, b, -0.04), mix(a, b, 0.16), mix(a, b, 0.62), b], [r * 1.05, r * 1.02, r * 0.74, r * 1.1], look, 5);
}

function handWithin(list: Part[], { side: s, wrist, from, fingers, thumb }: Within): void {
  const palm = piece(list, `palm${s}`);
  rod(palm, [from, mix(from, wrist, 0.6), wrist], [0.02, 0.022, 0.026], W.boneDark, 5);
  // Four bones fan out from the wrist to the knuckles, over a web of skin that is drawn tight between them.
  const web = [thumb[0], ...fingers.map(([a]) => a)];
  const deep = (p: Vec3, d: number): Vec3 => [p[0], p[1], p[2] + d];
  const rim = [deep(wrist, 0), ...(s > 0 ? [...web].reverse() : web)];
  const half = (d: number) => rim.map((p, i) => mix(deep(p, d), deep(wrist, d), i ? 0.08 : 0));
  loft(palm, [half(s > 0 ? -0.028 : -0.055), half(0.018)], (r, i) => (i === rim.length - 1 || (r === 0 && i === 0) ? W.boneWarm : i % 2 ? W.boneDark : W.bone));
  fingers.forEach(([a, b, c, d], i) => {
    const r = [0.0195, 0.02, 0.019, 0.017][i]!;
    rod(palm, [mix(wrist, a, 0.05), mix(wrist, a, 0.55), a], [r * 0.95, r * 0.8, r * 1.2], (_, k) => (k % 2 ? W.boneLight : W.bone), 5);
    phalanx(piece(list, `finger${s}${i}`), a, b, r * 1.12, false);
    phalanx(piece(list, `middle${s}${i}`), b, c, r, false);
    phalanx(piece(list, `tip${s}${i}`), c, d, r * 0.88, true);
  });
  const root = piece(list, `thumb${s}`);
  phalanx(root, thumb[0], thumb[1], 0.023, false);
  phalanx(root, thumb[1], thumb[2], 0.021, true);
}

/** A long hollow cut into the wood of a limb, dark in its depth, with one lit edge: it lies on the side that is seen. */
function flute({ mesh, a, b, thick }: Turned, from: number, to: number, out: Vec3, wide: number): void {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const k = out[0] * d[0] + out[1] * d[1] + out[2] * d[2];
  const face = norm([out[0] - d[0] * k, out[1] - d[1] * k, out[2] - d[2] * k]);
  const side = cross(d, face);
  const lies = (share: number, across: number, over = 0.002): Vec3 => {
    const [p, r] = [mix(a, b, share), Math.sqrt(Math.max(0, thick(share) ** 2 - across ** 2)) + over];
    return [0, 1, 2].map((n) => p[n]! + face[n]! * r + side[n]! * across) as unknown as Vec3;
  };
  const line = [from, lerp(from, to, 0.25), lerp(from, to, 0.6), to];
  for (let i = 0; i < 3; i++) {
    const [w0, w1] = [[0, 1, 0.75, 0][i]! * wide, [0, 1, 0.75, 0][i + 1]! * wide];
    const [p, q] = [line[i]!, line[i + 1]!];
    const quad = (u0: number, u1: number, v0: number, v1: number, look: Look): void => { facet(mesh, lies(p, u0), lies(q, v1), lies(q, u1), look); facet(mesh, lies(p, u0), lies(p, v0), lies(q, v1), look); };
    quad(-w0, -w1, w0, w1, i === 1 ? W.deep : W.limbDark);
    quad(w0, w1, w0 * 1.5, w1 * 1.5, W.handLight);
  }
}

export function limbs(list: Part[]): void {
  for (const one of LIMBS) {
    limb(list, one);
    if (one.fore) standingHand(list, one);
    else foot(list, one);
  }
  for (const hand of WITHIN) handWithin(list, hand);
}
