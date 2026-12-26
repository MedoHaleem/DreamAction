import { Matrix4, Quaternion, Vector3 } from "three";
import { blend, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Moment, type Part, type Rig, smooth } from "../../arena/creatures/rig";
import { bell, grey, type Knot, net, rod, silver } from "./cloche-paint";
import { piece } from "./opera-chamber";
import { TURN } from "./terror-kit";

/** The twelve legs of the Silver-Cloche: a crooked link under the dish, and from the knee down a fork or a carving knife. How they bend and how they go. */

export interface Limb { upper: string; lower: string; a: number; hip: Vec3; knee: Vec3; foot: Vec3; knife: boolean; phase: number; i: number }
const KNIVES = [1, 2, 3, 5, 8, 9];
const around = (a: number, r: number, y: number, side = 0): Vec3 => [Math.sin(a) * r + Math.cos(a) * side, y, Math.cos(a) * r - Math.sin(a) * side];

/** How far round each stands, from the front to the back of one side: closer together at the sides, with room before the mouth. */
const PLACES = [0.33, 0.86, 1.36, 1.78, 2.28, 2.81];
/** A wave runs from the hindmost leg to the foremost, and the two sides take turns. */
export const LIMBS: readonly Limb[] = Array.from({ length: 12 }, (_, i) => {
  const rank = i < 6 ? i : 11 - i;
  const a = PLACES[rank]! * (i < 6 ? 1 : -1);
  return { upper: `leg${i}`, lower: `shin${i}`, a, hip: around(a, 0.205, 0.338), knee: around(a, 0.365, 0.358), foot: around(a, 0.5, 0.004), knife: KNIVES.includes(i), phase: (rank * 0.34 + (i < 6 ? 0 : 0.5)) % 1, i };
});
export const legBones: readonly Bone[] = LIMBS.flatMap(({ upper, lower, hip, knee }): Bone[] => [{ name: upper, parent: "body", at: hip }, { name: lower, parent: upper, at: knee }]);

/** Handled for a hundred years, its narrow edges are rubbed brighter than its faces. */
const edged = (c: Rgb, round: number, much: number): Rgb => blend(c, grey(0.95), much * smooth(0.75, 1, Math.abs(Math.cos(round * TURN))));

export function limbs(list: Part[]): void {
  for (const { upper, lower, a, knife, i } of LIMBS) {
    const seed = i * 1.7;
    const [link, hand] = [piece(list, upper, "sculpt"), piece(list, lower, "sculpt")];
    const out: Vec3 = [Math.sin(a), 0, Math.cos(a)], along: Vec3 = [Math.cos(a), 0, -Math.sin(a)];
    const knots = (rows: readonly (readonly [number, number, number, number, number?])[]): Knot[] => rows.map(([r, y, w, t, side = 0]) => [...around(a, r, y, side), w, t]);
    rod(link, knots([[0.198, 0.345, 0.013, 0.013], [0.256, 0.272, 0.0125, 0.0125], [0.278, 0.262, 0.0135, 0.0135], [0.3, 0.278, 0.0118, 0.0118], [0.362, 0.352, 0.0105, 0.0105]]), along, (p, n, k) => silver(p, n, { worn: 0.6, seed, dark: 0.5 * smooth(0.45, 0, k) }), 5);
    const face = knife ? along : out;
    // A handle with a round end and a rope of small bosses along it, as on the good service.
    const chased = (p: Vec3, n: Vec3, k: number, round: number): Rgb => {
      const flat = Math.abs(Math.sin(round * TURN));
      return edged(silver(p, n, { worn: 0.45, seed, dark: 0.45 * flat * smooth(0.95, 0.6, k) * smooth(0.02, 0.16, k) }), round, 0.34);
    };
    rod(hand, knots([[0.357, 0.377, 0.004, 0.004], [0.361, 0.37, 0.0165, 0.0105], [0.368, 0.352, 0.0195, 0.0115], [0.391, 0.286, 0.0155, 0.0092], [0.414, 0.218, 0.0085, 0.0068], [0.421, 0.194, 0.0075, 0.006]]), face, chased, 6);
    // Bosses along the face that is seen, in low relief.
    for (const [r, y, s] of [[0.366, 0.358, 0.0075], [0.376, 0.33, 0.006]] as const) for (const turned of knife ? [1, -1] : [1]) {
      const [thick, lift] = [turned * 0.0098, turned * 0.0135];
      const at = (u: number, v: number, h: number): Vec3 => { const [cx, cy, cz] = around(a, r + v * 0.32 + (knife ? u : h), y - v, knife ? h : u); return [cx, cy, cz]; };
      const outward = face.map((x) => x * turned) as unknown as Vec3;
      const tip = { p: at(0, 0, lift), n: outward, c: grey(0.92) };
      const rim = [[s, 0], [0, s * 1.4], [-s, 0], [0, -s * 1.4]].map(([u, v]) => ({ p: at(u!, v!, thick), n: outward, c: grey(0.06) }));
      net(hand, [rim, rim.map(() => tip)], { round: true, turned: (turned > 0) !== knife });
    }
    const steel = (p: Vec3, n: Vec3, k: number, round: number): Rgb => edged(silver(p, n, { worn: 0.3, seed: seed + 5, dark: 0.25 * bell(k, 0.12) + (knife ? 0 : 0.2 * smooth(0.6, 1, k)) * Math.abs(Math.cos(round * TURN)) }), round, knife ? 0.55 : 0.4);
    if (knife) {
      // Its back is straight and its edge has a belly, honed away over the years.
      const blade = [[0.204, 0.0085, 0.0066], [0.182, 0.0135, 0.0052], [0.158, 0.0205, 0.0044], [0.112, 0.0225, 0.004], [0.066, 0.0195, 0.0036], [0.03, 0.0115, 0.003], [0.004, 0.0008, 0.001]] as const;
      rod(hand, knots(blade.map(([y, w, t]) => [0.5 - (y - 0.004) * 0.378 + 0.0085 * smooth(0.004, 0.05, y) - w, y, w, t] as const)), face, steel, 4);
    } else {
      rod(hand, knots([[0.4205, 0.198, 0.0082, 0.006], [0.427, 0.176, 0.0135, 0.0052], [0.434, 0.152, 0.0275, 0.0048], [0.4395, 0.13, 0.0315, 0.0046], [0.443, 0.112, 0.0305, 0.004]]), face, steel, 6);
      for (let n = 0; n < 4; n++) {
        const w = (n - 1.5) * 0.0163;
        // One tine of one fork was bent long ago.
        const bent = i === 10 && n === 3 ? -0.018 : 0;
        rod(hand, knots([[0.4405, 0.122, 0.0058, 0.0044, w], [0.4575, 0.064, 0.0052, 0.0042, w * 1.04 + bent * 0.4], [0.5, 0.004, 0.0012, 0.0012, w * 0.94 + bent]]), face, (p, m, k) => silver(p, m, { worn: 0.15, seed: seed + n, dark: 0.3 * smooth(0.3, 0, k) }), 3);
      }
    }
  }
}

// ---------- How they bend ----------

const basis = (x: Vector3, z: Vector3): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, new Vector3().crossVectors(z, x), z));
/**
 * Bends one leg so that its tip comes to `target`, its knee up and outwards along `pole`, a direction in the creature's own metres. Its
 * plane is taken from hip to tip and never from the thigh alone, so that nothing turns over when a tip comes close under the dish.
 */
export function bend(rig: Rig, { upper, lower, hip, knee, foot }: Limb, target: Vec3, pole: Vector3): void {
  const back = rig.world("body").invert();
  const at = rig.bones[rig.at("body")]!.at;
  const root = new Vector3(hip[0] - at[0], hip[1] - at[1], hip[2] - at[2]);
  const way = new Vector3(...target).applyMatrix4(back).sub(root);
  const side = pole.clone().transformDirection(back);
  const [first, second] = [new Vector3(...knee).sub(new Vector3(...hip)), new Vector3(...foot).sub(new Vector3(...knee))];
  const [p, q] = [first.length(), second.length()];
  const far = Math.min(Math.max(way.length(), q - p + 2e-3), (p + q) * 0.998);
  way.normalize();
  side.addScaledVector(way, -side.dot(way)).normalize();
  const along = (p * p - q * q + far * far) / (2 * far);
  const thigh = way.clone().multiplyScalar(along).addScaledVector(side, Math.sqrt(Math.max(0, p * p - along * along)));
  const shin = way.clone().multiplyScalar(far).sub(thigh);
  const across = new Vector3().crossVectors(way, side).normalize();
  const was = new Vector3().crossVectors(first.clone().add(second), first).normalize();
  const one = basis(thigh.normalize(), across).multiply(basis(first.normalize(), was).invert());
  const two = basis(shin.normalize(), across).multiply(basis(second.normalize(), was).invert());
  rig.turns[rig.at(upper)]!.copy(one);
  rig.turns[rig.at(lower)]!.copy(one.clone().invert().multiply(two));
}

/** Metres from one print of a leg to its next, and how much of that time it stands. Hardly a third of them touch the floor at once: it runs like a spider. */
export const STRIDE = 1;
const STANDS = 0.28;
/** Where a leg is in its round, from the way the dish has gone: how far along that way from its own place, and how high. */
export function pace(gone: number, phase: number): { along: number; up: number; stands: boolean } {
  const k = gone / STRIDE + phase - Math.floor(gone / STRIDE + phase);
  const half = (STRIDE * STANDS) / 2;
  if (k < STANDS) return { along: half - k * STRIDE, up: 0, stands: true };
  const x = (k - STANDS) / (1 - STANDS);
  // It leaves and lands partly at the speed of the floor, so that it is neither torn off nor stamped down.
  const [x2, x3, tangent] = [x * x, x * x * x, -STRIDE * (1 - STANDS) * 0.35];
  return { along: -half * (2 * x3 - 3 * x2 + 1) + tangent * (x3 - 2 * x2 + x) + half * (3 * x2 - 2 * x3) + tangent * (x3 - x2), up: Math.sin(Math.PI * x) ** 1.6 * (1.2 - 0.4 * x), stands: false };
}

/** Sets all twelve: `goes` 0 to 1 is how far it walks, `place` says where a leg would stand if it stood still. */
export function crawl(rig: Rig, { way, trod = way, speed }: Moment, goes: number, lift: number, place: (limb: Limb) => Vec3): void {
  const fast = Math.hypot(speed.ahead, speed.left) || 1;
  for (const limb of LIMBS) {
    const [x, y, z] = place(limb);
    const { along, up } = goes > 0 ? pace(trod, limb.phase) : { along: 0, up: 0 };
    // In front and behind they stand closer in while it runs, or they could not reach as far as they step.
    const near = lerp(1, 0.88, goes);
    bend(rig, limb, [x + (goes * along * speed.left) / fast, y + goes * lift * up, z * near + (goes * along * speed.ahead) / fast], new Vector3(Math.sin(limb.a) * 0.55, 1, Math.cos(limb.a) * 0.55));
  }
}
