import { scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { coal, lined, rag, swells, torn, upright } from "./earhorn-rags";
import { ELBOW, luck, net, rings, SHOULDER, type Tone, unit, WRIST } from "./earhorn-rig";
import { shaded } from "./earhorn-shawl";
import { mix, SIDES, TURN } from "./terror-kit";

/** What the Eavesdropper wears under its shawl: a robe nearly black with age and an older skirt under it, a tail behind, wide sleeves. */

type Row = readonly [y: number, w: number, front: number, back: number];
/** Rings of a skirt whose folds start at the hips and slant down across the thighs to the left knee, which pushes the cloth out. */
const skirt = (line: readonly Row[], n: number, seed: number, deep: number): Vec3[][] => line.map(([y, w, front, back], r) => Array.from({ length: n }, (_, i): Vec3 => {
  const k = r / (line.length - 1), { at, out: fold } = upright(i, k, n / 3, seed), a0 = at * TURN;
  const a = a0 + 0.42 * k * Math.max(0, Math.cos(a0)) - 0.16 * k * Math.max(0, -Math.cos(a0)), [x, z] = [Math.sin(a), Math.cos(a)];
  const out = 1 + deep * (0.4 + 0.6 * k) * fold, side = x > 0 ? 1 : 0.45;
  const knee = 0.095 * side * Math.exp(-(((Math.abs(x) - 0.62) / 0.4) ** 2)) * smooth(0, 0.6, z) * Math.exp(-(((y - 0.62) / 0.17) ** 2));
  return [x * w * out, y, (z > 0 ? z * front : -z * back) * out + knee];
}));
export function robe(list: Part[]): void {
  // It hangs from the chest and goes with the thighs, in front more than behind, and as one cloth: the middle goes with neither.
  const legs = (p: Vec3): { bone: string; share: number } => (p[1] > 1 ? { bone: "chest", share: smooth(1.0, 1.2, p[1]) } : { bone: `hem${p[0] > 0 ? 1 : -1}`, share: smooth(0.98, 0.6, p[1]) * smooth(0, 0.17, Math.abs(p[0])) * lerp(0.5, 1, smooth(-0.25, 0.12, p[2])) });
  const [low, back] = lined(list, "skirt", legs), n = 30;
  const rows = skirt([[1.4, 0.3, 0.2, -0.3], [1.04, 0.275, 0.185, -0.29], [0.86, 0.3, 0.197, -0.31], [0.68, 0.348, 0.226, -0.342], [0.52, 0.375, 0.236, -0.366], [0.4, 0.392, 0.222, -0.375]], n, 2, 0.1);
  const hem = rows[5]!.map(([x, y, z], i): Vec3 => [x, y + 0.05 - 0.07 * (i % 2) - 0.09 * luck(i, 6), z]);
  const tone: Tone = (p, r, i) => rag(coal, p, upright(i, r / 5, n / 3, 2).light + 0.08 - 0.7 * smooth(1.02, 1.25, p[1]), 5);
  const holes = new Set(["4,4", "4,17"]);
  net(low, [...rows.slice(0, 5), hem], tone, { skin: Skin.awning, back, from: 4, torn: (r, i) => (holes.has(`${r},${i}`) ? 1 : 0) });
  torn(low, hem, back, { colors: coal, seed: 7, long: 0.125 });
  // A second, older skirt is under it, black with age and longer in the middle.
  const [old, oldBack] = lined(list, "skirt", (p) => { const { bone, share } = legs(p); return { bone, share: share * 0.92 }; });
  const inner = skirt([[0.55, 0.325, 0.19, -0.31], [0.34, 0.335, 0.185, -0.32]], 18, 4, 0.08);
  const frayed = inner[1]!.map(([x, y, z], i): Vec3 => [x, y + 0.03 - 0.09 * (i % 2) - 0.06 * luck(i, 9) - 0.05 * Math.exp(-((x / 0.14) ** 2)), z]);
  const night: Tone = (p, _, i) => scale(rag(coal, p, upright(i, 1, 6, 4).light * 0.5 - 0.55, 6), 0.8);
  net(old, [inner[0]!, frayed], night, { skin: Skin.awning, back: oldBack });
  torn(old, frayed, oldBack, { colors: coal.slice(0, 3), seed: 10, long: 0.085 });
}

/** What trails behind, from the hump to the backs of its knees, open towards the front. */
export function tail(list: Part[]): void {
  const [mesh, back] = lined(list, "tail", ([, y]) => (y < 1.02 ? { bone: "tail2", share: smooth(1.02, 0.72, y) } : { bone: "chest", share: smooth(1.3, 1.5, y) }));
  const line = [[1.42, 0.345, -0.1, -0.44], [1.16, 0.32, -0.09, -0.455], [0.98, 0.296, -0.09, -0.468], [0.8, 0.312, -0.1, -0.488], [0.62, 0.342, -0.12, -0.508], [0.45, 0.37, -0.14, -0.528]] as const;
  const n = 16;
  const rows = line.map(([y, w, side, far], r) => Array.from({ length: n }, (_, i): Vec3 => {
    // From its left edge round the back to its right one; its folds slant a little to the right.
    const k = r / 5, { at, out: fold } = upright(i, 0.35 + 0.65 * k, 5, 31), u = 1 - 2 * Math.min(1, at + 0.05 * k * Math.sin(at * Math.PI)), bend = Math.sqrt(1 - 0.97 * u * u);
    const out = 1 + (0.018 + 0.036 * k) * fold;
    return [u * w * out, y - (r === 5 ? 0.2 * (luck(i, 11) - 0.45) : 0), lerp(side, far * out, bend)];
  }));
  const tone: Tone = (p, r, i) => rag(coal, p, upright(i, 0.35 + 0.13 * r, 5, 31).light + 0.25 - 0.9 * shaded("lower", p), 7);
  const holes = new Set(["4,4", "4,10"]);
  net(mesh, rows, tone, { open: true, skin: Skin.awning, back, from: 2, torn: (r, i) => (holes.has(`${r},${i}`) ? 1 + (i % 2) : 0) });
  torn(mesh, rows[5]!, back, { colors: coal, seed: 12, long: 0.14, open: true });
}

/** A sleeve in two pieces that meet at the elbow, where it is pushed together in tight rings; the lower one gapes, and hangs down from the arm as far as it is torn. */
export function sleeves(list: Part[]): void {
  for (const s of SIDES) {
    const [a, e, h] = [SHOULDER(s), ELBOW(s), WRIST(s)], N = 10;
    // How far a point lies beyond the elbow, along the line that halves its bend.
    const [u, v] = [unit([e[0] - a[0], e[1] - a[1], e[2] - a[2]]), unit([h[0] - e[0], h[1] - e[1], h[2] - e[2]])];
    const half = unit([u[0] + v[0], u[1] + v[1], u[2] + v[2]]);
    const beyond = (p: Vec3): number => (p[0] - e[0]) * half[0] + (p[1] - e[1]) * half[1] + (p[2] - e[2]) * half[2];
    const wave = (first: number) => (n: number, angle: number): number => 1 + 0.05 * Math.sin(angle * 2 + (n + first) * 1.1 + s);
    const [upper, upperBack] = lined(list, `arm${s}`, (p) => ({ bone: `fore${s}`, share: smooth(-0.15, -0.03, beyond(p)) }));
    // Ridge and valley by turns, closer and closer towards the elbow.
    const long = [[0.14, 0.082, 0], [0.4, 0.114, 0.6], [0.6, 0.1, -0.7], [0.72, 0.119, 0.9], [0.81, 0.099, -1], [0.9, 0.118, 1]] as const;
    const line = [...long.map(([k, r]) => [...mix(a, e, k), r]), [...mix(e, h, 0.03), 0.1]] as [number, number, number, number][];
    const top = rings(line, N, [0, 0, 1], wave(0)), rolls = [...long.map(([, , roll]) => roll), -1];
    // They are pressed hardest in the crook of the elbow and smooth out round it.
    net(upper, top, (p, r, i) => rag(coal, p, rolls[r]! * (rolls[r]! > 0 ? 0.42 : 0.8) * (0.35 + 0.65 * swells(r >> 1, i / N, 81)) + 0.14 - (r === 0 ? 0.9 : 0), 9), { skin: Skin.awning, back: upperBack, from: 6 });
    const [lower, back] = lined(list, `fore${s}`, (p) => ({ bone: `cuff${s}`, share: 0.85 * smooth(0.05, 0.3, beyond(p)) }));
    // It hangs from the upper side of the arm, so its lower side is long.
    const cuff = [top[6]!, ...([[0.12, 0.116, 0.01], [0.3, 0.108, 0.05], [0.46, 0.124, 0.085]] as const).map(([k, r, sag], n) => rings([[...mix(e, h, k - 0.1), r], [...mix(e, h, k), r], [...mix(e, h, k + 0.1), r]] as [number, number, number, number][], N, [0, 0, 1], wave(7 + n))[1]!.map((p, i): Vec3 => {
      const under = smooth(0.06, -0.13, p[1] - mix(e, h, k)[1]);
      return [p[0], p[1] - sag * under - (k > 0.4 ? 0.05 * luck(i, 2) : 0), p[2]];
    }))];
    // Below the elbow long folds hang from it: light and dark by turns round the arm.
    net(lower, cuff, (p, r, i) => rag(coal, p, (r === 0 ? -0.7 : [0.45, 0, -0.75, 0.3, -0.35][(i + (s > 0 ? 0 : 2)) % 5]! * (0.6 + 0.2 * r)) + 0.14, 9), { skin: Skin.awning, back });
    torn(lower, cuff[3]!, back, { colors: coal, seed: s > 0 ? 13 : 14, long: 0.12 });
  }
}
