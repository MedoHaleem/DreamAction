import { type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, type Part, smooth } from "../../arena/creatures/rig";
import { ANKLE, ELBOW, HIP, KNEE, KNUCKLES, SHOULDER, type Side, WRIST } from "./doorway-rig";
import { OAK, shades } from "./doorway-shape";
import { knob, mix, SIDES, T, tube } from "./terror-kit";

/** Strands of the grown wood that wind along a limb and stand out from it. */
function strands(mesh: PaintMesh, line: readonly (readonly [Vec3, number])[], from: number, look: (n: number, light?: number) => Look, turns: readonly number[]): void {
  turns.forEach((start, n) => {
    const points = line.map(([p, r], i): Vec3 => {
      const a = start + from * i;
      return [p[0] + Math.cos(a) * r * 0.86, p[1], p[2] + Math.sin(a) * r * 0.86];
    });
    tube(mesh, points, line.map(([, r], i) => r * (i === 0 || i === line.length - 1 ? 0.12 : 0.3)), (r, i) => look(r * 7 + n * 13 + i, i % 2 ? 1.22 : 0.62), 4);
  });
}

/** Its limbs: branches of the same oak, with knots for joints. Two stout legs with claws, and two arms that are too long. */

const ARM = shades("#a0967e", 0.1), ROOT = shades("#8a816b", 0.12), CLAW = shades("#5c5443", 0.12);
/** Split wood: every other facet lies in the shade. */
const grain = (own: (n: number, light?: number) => Look, light = 1) => (r: number, i: number): Look => own(r * 9 + i * 5, light * [1.16, 0.84, 1.04, 0.72, 1.1, 0.8, 0.96][i % 7]!);

function arm(list: Part[], s: Side): void {
  const [shoulder, elbow, wrist, knuckles] = [SHOULDER(s), ELBOW(s), WRIST(s), KNUCKLES(s)];
  const mesh = new PaintMesh();
  const off = (p: Vec3, x: number, y: number, z: number): Vec3 => [p[0] + s * x, p[1] + y, p[2] + z];
  const line: [Vec3, number][] = [
    [off(shoulder, -0.05, 0.035, 0.01), 0.05], [off(shoulder, 0.005, 0.02, 0), 0.066], [off(mix(shoulder, elbow, 0.16), 0.008, 0, 0), 0.056], [off(mix(shoulder, elbow, 0.5), -0.008, 0, -0.03), 0.037], [off(mix(shoulder, elbow, 0.85), -0.004, 0, 0), 0.04],
    [elbow, 0.055], [mix(elbow, wrist, 0.13), 0.05], [off(mix(elbow, wrist, 0.45), 0.004, 0, 0.01), 0.038], [mix(elbow, wrist, 0.82), 0.029], [wrist, 0.036], [mix(wrist, knuckles, 0.3), 0.036],
  ];
  tube(mesh, line.map(([p]) => p), line.map(([, r]) => r), grain(ARM), 7, 0.92);
  strands(mesh, line.slice(1, 10), s * 0.42, ARM, [0.6, 3.4]);
  // The upper arm leads over into the lower one at the elbow, and that into the hand.
  const bent = (p: Vec3): { bone: string; share: number } => ({ bone: `fore${s}`, share: smooth(elbow[1] + 0.055, elbow[1] - 0.05, p[1]) });
  list.push({ bone: `arm${s}`, mesh, bend: bent });
  if (s > 0) {
    const twig = new PaintMesh();
    tube(twig, [off(elbow, 0.015, -0.06, -0.01), off(elbow, 0.05, 0.02, -0.05), off(elbow, 0.055, 0.095, -0.075)], [0.026, 0.021, 0.018], grain(ARM, 1.05), 5);
    list.push({ bone: `fore${s}`, mesh: twig });
  }
  hand(list, s);
}

/** A palm like a split branch, four long fingers and a thumb on the side of the door. */
function hand(list: Part[], s: Side): void {
  const [wrist, knuckles] = [WRIST(s), KNUCKLES(s)];
  const [palm, fingers, tips] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  // As it hangs its back looks away from the door: the fingers stand in a row from front to back, spread a little to the side.
  const slab = (k: number, wide: number, thick: number): Vec3[] => {
    const m = mix(wrist, knuckles, k);
    return ([[thick, wide * 0.7], [0, wide], [-thick, wide * 0.7], [-thick, -wide * 0.7], [0, -wide], [thick, -wide * 0.7]] as const).map(([x, z]) => [m[0] + x, m[1], m[2] + z]);
  };
  loft(palm, [slab(-0.02, 0.031, 0.031), slab(0.3, 0.045, 0.034), slab(0.72, 0.064, 0.031), slab(1.04, 0.054, 0.02)], grain(ARM, 1.05));
  const digit = (from: Vec3, way: readonly Vec3[], r: number, mesh: PaintMesh): void => {
    const points = way.reduce<Vec3[]>((all, [x, y, z]) => {
      const last = all[all.length - 1]!;
      return [...all, [last[0] + s * x, last[1] + y, last[2] + z]];
    }, [from]);
    tube(mesh, points, [r * 1.05, r * 1.15, r, r * 0.45], (n, i) => (n > 1 ? CLAW(n * 3 + i, 1.15) : grain(ARM)(n, i)), 5);
    // The pads glow as it is about to push.
    const [a, b] = [points[2]!, mix(points[2]!, points[3]!, 0.7)];
    tube(tips, [[a[0] - s * r * 0.72, a[1], a[2]], [b[0] - s * r * 0.55, b[1], b[2]]], [r * 0.6, r * 0.34], T.ember, 4);
  };
  for (let n = 0; n < 4; n++) {
    const z = (1.5 - n) * 0.031;
    const long = [0.9, 1.06, 1, 0.82][n]!;
    digit([knuckles[0], knuckles[1] + 0.012, knuckles[2] + z], [[[0.05, 0.05, 0.035, 0.01][n]! + 0.018, -0.11 * long, z * 0.55], [0.004 - n * 0.005, -0.105 * long, z * 0.3], [-0.03 - n * 0.004, -0.095 * long, z * 0.15]], 0.0165, fingers);
  }
  digit([wrist[0] - s * 0.012, wrist[1] - 0.05, wrist[2] + 0.034], [[-0.05, -0.065, 0.022], [-0.022, -0.085, 0.014], [0.004, -0.06, 0.006]], 0.0165, palm);
  const bend = (p: Vec3): { bone: string; share: number } => ({ bone: `grip${s}`, share: smooth(knuckles[1] + 0.02, knuckles[1] - 0.1, p[1]) });
  list.push({ bone: `hand${s}`, mesh: palm }, { bone: `hand${s}`, mesh: fingers, bend }, { bone: `hand${s}`, lit: "threat", mesh: tips, bend });
}

function leg(list: Part[], s: Side): void {
  const [hip, knee, ankle] = [HIP(s), KNEE(s), ANKLE(s)];
  const mesh = new PaintMesh();
  const off = (p: Vec3, x: number, y: number, z: number): Vec3 => [p[0] + s * x, p[1] + y, p[2] + z];
  const line: [Vec3, number][] = [
    [off(hip, -0.02, 0.25, -0.02), 0.03], [off(hip, 0.01, 0.12, -0.02), 0.075], [off(hip, 0.02, -0.02, 0), 0.118], [off(mix(hip, knee, 0.45), 0.012, 0, 0.012), 0.122], [off(mix(hip, knee, 0.8), 0, 0, 0.008), 0.094],
    [knee, 0.1], [off(mix(knee, ankle, 0.2), 0.004, 0, -0.02), 0.092], [off(mix(knee, ankle, 0.5), 0.004, 0, -0.02), 0.086], [mix(knee, ankle, 0.82), 0.062], [off(ankle, 0, 0, 0), 0.066], [off(ankle, 0, -0.05, 0.01), 0.074],
  ];
  tube(mesh, line.map(([p]) => p), line.map(([, r]) => r), (r, i) => grain(r > 6 ? ROOT : OAK, r > 6 ? 1 : 0.94)(r, i), 7);
  strands(mesh, line.slice(1), s * 0.3, ROOT, [0.5, 2.1, 4.4]);
  const bent = (p: Vec3): { bone: string; share: number } => ({ bone: `shin${s}`, share: smooth(knee[1] + 0.07, knee[1] - 0.07, p[1]) });
  list.push({ bone: `thigh${s}`, mesh, bend: bent });
  // A knot on the knee, and the stump of a branch on the thigh.
  const knot = new PaintMesh();
  knob(knot, off(knee, 0.018, 0.008, 0.022), [0.085, 0.075, 0.082], OAK(s + 200, 1.12), 6);
  list.push({ bone: `shin${s}`, mesh: knot });
  const stump = new PaintMesh();
  const root = off(mix(hip, knee, 0.45), 0.06, 0, 0.02);
  tube(stump, [root, off(root, 0.06, 0.035, 0.012), off(root, 0.085, 0.056, 0.016)], [0.05, 0.043, 0.034], (r, i) => (r === 1 ? CLAW(i, 1.2) : grain(OAK)(r, i)), 6);
  list.push({ bone: `thigh${s}`, mesh: stump });
  // A foot of roots: three long toes, a spur, and one inside.
  const foot = new PaintMesh();
  const heel = off(ankle, 0, -0.045, 0.02);
  knob(foot, heel, [0.092, 0.058, 0.1], ROOT(s + 210, 1.05), 7);
  const toe = (way: readonly Vec3[], r: number): void => {
    const points = [heel, ...way.map(([x, y, z]): Vec3 => [ankle[0] + s * x, y, ankle[2] + z])];
    tube(foot, points, [r * 1.5, r * 1.2, r, r * 0.35], (n, i) => (n === 2 ? CLAW(n * 5 + i) : grain(ROOT, 1.1)(n, i)), 6, 0.85);
  };
  toe([[0.06, 0.092, 0.17], [0.075, 0.075, 0.3], [0.085, 0.012, 0.43]], 0.031);
  toe([[0.15, 0.09, 0.13], [0.24, 0.07, 0.235], [0.3, 0.012, 0.33]], 0.031);
  toe([[0.16, 0.084, 0.03], [0.29, 0.062, 0.09], [0.39, 0.011, 0.14]], 0.029);
  toe([[-0.08, 0.07, 0.06], [-0.13, 0.05, 0.13], [-0.18, 0.012, 0.18]], 0.027);
  toe([[-0.01, 0.06, -0.06], [-0.02, 0.04, -0.09], [-0.02, 0.012, -0.12]], 0.03);
  list.push({ bone: `foot${s}`, mesh: foot });
}

export function limbs(): Part[] {
  const list: Part[] = [];
  for (const s of SIDES) {
    arm(list, s);
    leg(list, s);
  }
  return list;
}
