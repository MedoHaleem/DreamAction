import { type Look, PaintMesh, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, type Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { curve } from "./sculpt";
import { type Leg, mix, paint, SIDES, tube } from "./terror-kit";

/** The bedstead of the Tucked-In: iron that was painted once, and six bedposts bent into legs. */

export const HIGH = 1.9;
export const DEEP = 0.92;
const W = 0.57;
/** Four values of old iron, and the rust that comes through. */
const IRON = [paint("#3b2f30"), paint("#4b3b3a"), paint("#52413d"), paint("#6a564d")] as const;
const RUST = [paint("#4d2d25"), paint("#66392a")] as const;
const old = (i: number, n: number): Look => { const v = Math.sin(i * 37.1 + n * 11.3) * 91.7; const k = v - Math.floor(v); return k > 0.8 ? RUST[1] : k > 0.6 ? RUST[0] : k > 0.42 ? IRON[2] : k > 0.12 ? IRON[1] : IRON[0]; };

/** A tube whose ends are left open, because something else covers them. */
function pipe(mesh: PaintMesh, points: readonly Vec3[], radii: readonly number[], look: Look | ((ring: number, side: number) => Look), sides: number): void {
  const whole = new PaintMesh();
  tube(whole, points, radii, look, sides);
  // `tube` closes its first and its last ring with one triangle for each side, at the very end.
  for (const v of whole.data.slice(0, whole.data.length - sides * 6 * STRIDE)) mesh.data.push(v);
}

/** A turned piece along a line: at each share of its length a radius, so that it swells and is drawn in like a bedpost. */
function turned(mesh: PaintMesh, line: readonly Vec3[], profile: readonly (readonly [at: number, r: number])[], look: (ring: number, side: number) => Look, sides = 6): void {
  const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i]![0], p[1] - line[i]![1], p[2] - line[i]![2]));
  const all = lengths.reduce((a, b) => a + b, 0);
  const at = (share: number): Vec3 => {
    let left = share * all;
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i]! || i === lengths.length - 1) return mix(line[i]!, line[i + 1]!, left / lengths[i]!);
      left -= lengths[i]!;
    }
    return line[0]!;
  };
  pipe(mesh, profile.map(([k]) => at(k)), profile.map(([, r]) => r), look, sides);
}

/** Two posts with a ball on top and one below, and a tube bent from one to the other that carries the bars. */
function board(mesh: PaintMesh, z: number, top: number): void {
  const high = top - 0.115;
  const arch = curve([[-W, high - 0.24, z], [-W * 0.985, high - 0.12, z], [-W * 0.9, high - 0.035, z], [-W * 0.72, high - 0.004, z - 0.003], [0, high + 0.012, z], [W * 0.72, high - 0.004, z + 0.003], [W * 0.9, high - 0.035, z], [W * 0.985, high - 0.12, z], [W, high - 0.24, z]], 2) as unknown as Vec3[];
  pipe(mesh, arch, arch.map(() => 0.021), (r, i) => (i === 1 ? IRON[3] : old(r, i + z)), 6);
  // From the ball on top down through the cast socket that holds the rails, to the ball that no longer reaches the floor.
  const post = [[top - 0.004, 0.02], [top - 0.02, 0.038], [top - 0.045, 0.046], [top - 0.078, 0.03], [top - 0.09, 0.019], [1.155, 0.025], [1.14, 0.036], [1.02, 0.036], [1.005, 0.024], [0.79, 0.022], [0.772, 0.036], [0.745, 0.044], [0.712, 0.028]] as const;
  for (const s of SIDES) {
    tube(mesh, post.map(([y]): Vec3 => [s * W, y, z]), post.map(([, r]) => r), (r, i) => (r === 1 || r === 10 ? IRON[3] : r === 2 || r === 5 || r === 9 ? IRON[2] : old(r + s, i)), 7);
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.165;
    // One bar has been bent from below, and none is quite straight.
    const bend = i === 3 && z > 0 ? 0.024 : 0.005 * Math.sin(i * 2.6);
    pipe(mesh, [[x, 1.1, z], [x + bend, 1.1 + (high - 1.1) * 0.5, z + bend * 0.5], [x, high + 0.004, z]], [0.0125, 0.0115, 0.012], (r, n) => (n === 1 ? IRON[2] : old(i + r, n)), 5);
  }
}

/** An angle iron with a lip, rust along its lower edge. */
function rail(mesh: PaintMesh, a: Vec3, b: Vec3, out: Vec3): void {
  const across = (p: Vec3): Vec3[] => [[-0.024, 0.004], [0.014, 0], [0.022, 0.01], [0.022, 0.07], [0.014, 0.08], [-0.024, 0.08]].map(([o, y]): Vec3 => [p[0] + out[0] * o!, p[1] + y!, p[2] + out[2] * o!]);
  const n = 3;
  const rings = Array.from({ length: n + 1 }, (_, i) => across(mix(a, b, i / n)));
  loft(mesh, rings.map((r) => [...r].reverse()), (r, s) => (s === 3 || s === 1 ? IRON[2] : s === 2 ? [RUST[0], IRON[1], IRON[0], RUST[0]][Math.round(r + 4 * Math.abs(a[0] + a[2])) % 4]! : old(r, s)), "none");
}

export function frame(list: Part[]): void {
  const bed = piece(list, "bed");
  board(bed, DEEP, HIGH);
  board(bed, -DEEP, 1.53);
  for (const s of SIDES) {
    rail(bed, [s * 0.54, 1.032, s * DEEP], [s * 0.54, 1.032, -s * DEEP], [s, 0, 0]);
    rail(bed, [s * -0.55, 1.032, s * DEEP], [s * 0.55, 1.032, s * DEEP], [0, 0, s]);
  }
}

/** A leg from under the rail: down, up over the knee, down again, and a foot drawn out to a point. Swollen at every joint like a bone. */
export function legs(list: Part[], all: readonly Leg[], at: (bone: string) => Vec3): void {
  for (const [n, { upper, lower, foot: [x, , z] }] of all.entries()) {
    const s = Math.sign(x);
    const [hip, knee] = [at(upper), at(lower)];
    const wild = (k: number): number => 0.012 * Math.sin(n * 2.7 + k * 1.9);
    const [low, high]: [Vec3, Vec3] = [[s * 0.585, 0.455 + wild(1), hip[2] * 1.06 + wild(2)], [s * 0.8, 0.685 + wild(3), (hip[2] + knee[2]) / 2 + wild(4)]];
    const iron = (r: number, i: number): Look => (i === 0 ? IRON[3] : old(n * 7 + r, i));
    const thigh = piece(list, upper);
    const bone = (m: PaintMesh, a: Vec3, b: Vec3, r0: number, r1: number, sag: Vec3): void => {
      const mid = mix(a, b, 0.5);
      turned(m, [a, [mid[0] + sag[0], mid[1] + sag[1], mid[2] + sag[2]], b], [[-0.05, r0 * 0.75], [0.07, r0 * 1.24], [0.24, r0 * 0.8], [0.76, r1 * 0.76], [0.93, r1 * 1.16], [1.03, r1 * 0.8]], iron, 5);
    };
    // They grow out from under the rails, where the sheet is tied: nobody sees them begin.
    bone(thigh, hip, low, 0.034, 0.034, [s * 0.008, -0.008, 0]);
    bone(thigh, low, high, 0.036, 0.034, [s * 0.012, -0.012, 0]);
    bone(thigh, high, knee, 0.037, 0.031, [s * 0.016, 0.016, 0]);
    const shin = piece(list, lower);
    const heel: Vec3 = [s * 0.925, 0.145, z * 0.985];
    bone(shin, knee, heel, 0.032, 0.023, [s * 0.014, 0.004, 0]);
    const toe: Vec3 = [s * 1.075, 0.004, z * 1.02];
    pipe(shin, [heel, [s * 0.968, 0.086, z * 0.99], [s * 1.02, 0.03, z], toe], [0.026, 0.017, 0.018, 0.003], iron, 5);
  }
}
