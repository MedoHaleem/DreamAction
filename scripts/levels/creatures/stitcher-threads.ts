import { blend, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { flow } from "./motion";
import { atWaist, body, linen, round } from "./stitcher-dummy";
import { bead, cord, shard, TAPE, THREAD, tone, twist } from "./stitcher-paint";
import { HIP, SCREW, shears } from "./stitcher-shears";
import { curve } from "./sculpt";
import { SIDES } from "./terror-kit";

/** The bones of the Shadow-Stitcher, and all that is wound about it or hangs off it: black thread, its loose ends, and a tape measure. */

/** What hangs, link by link: where each link turns, and the end of the last. A link follows the one above it. */
const HANGS: Readonly<Record<string, { parent: string; line: readonly Vec3[] }>> = {
  loop: { parent: "hips", line: [[0.065, 0.9, 0.06], [0.065, 0.68, 0.06], [0.065, 0.47, 0.06]] },
  loose: { parent: "hips", line: [[0.113, 0.9, -0.05], [0.12, 0.68, -0.05], [0.124, 0.46, -0.05], [0.09, 0.25, -0.05]] },
  tape: { parent: "hips", line: [linen(-1.02, 0.9, 0.012), [-0.24, 0.76, 0.15], [-0.238, 0.62, 0.15]] },
  "stray-1": { parent: "bust", line: [[-0.336, 1.7, 0.02], [-0.362, 1.55, 0.04], [-0.35, 1.38, 0.03]] },
  stray1: { parent: "bust", line: [[0.336, 1.68, 0.02], [0.375, 1.52, 0.035], [0.35, 1.3, 0.02]] },
  // Only there once the threads have snapped.
  "ends-1": { parent: "bust", line: [[-0.215, 1.85, 0.03], [-0.24, 1.68, 0.12], [-0.25, 1.48, 0.17]] },
  ends1: { parent: "bust", line: [[0.215, 1.85, -0.03], [0.24, 1.68, -0.1], [0.27, 1.46, -0.13]] },
};
export const LINKS = Object.fromEntries(Object.entries(HANGS).map(([name, { line }]) => [name, line.length - 1]));

export const bones: Bone[] = [
  { name: "hips", at: [0, 0.95, 0] }, { name: "bust", parent: "hips", at: [0, 1.31, 0.01] }, { name: "pins", parent: "bust", at: [0, 1.97, 0] },
  { name: "cord", parent: "bust", at: [0, 1.565, 0] }, { name: "wrap", parent: "hips", at: [0, 1.25, 0] },
  ...Object.entries(HANGS).flatMap(([name, { parent, line }]) => line.slice(0, -1).map((at, i): Bone => ({ name: `${name}.${i}`, parent: i ? `${name}.${i - 1}` : parent, at }))),
];
for (const s of SIDES) bones.push({ name: `haunch${s}`, parent: "hips", at: HIP(s) }, { name: `shear${s}`, parent: `haunch${s}`, at: SCREW(s) }, { name: `jaw${s}`, parent: `shear${s}`, at: SCREW(s) }, { name: `bow${s}`, parent: `shear${s}`, at: SCREW(s) });

/** Lays something along the links of what hangs, so that it bends softly from each to the next. `draw` gets the points of one link. */
function hang(list: Part[], name: string, line: readonly Vec3[], fine: number, draw: (mesh: ReturnType<typeof piece>, points: Vec3[], from: number, to: number) => void): void {
  const all = curve(line, fine) as unknown as Vec3[];
  const links = line.length - 1;
  for (let i = 0; i < links; i++) {
    const [top, end] = [line[i]!, line[i + 1]!];
    const long = Math.hypot(end[0] - top[0], end[1] - top[1], end[2] - top[2]);
    const bend: Part["bend"] = i + 1 < links ? (p) => ({ bone: `${name}.${i + 1}`, share: 0.5 * smooth(0.45, 1, Math.hypot(p[0] - top[0], p[1] - top[1], p[2] - top[2]) / long) }) : undefined;
    // The first points of a link still lean on the one above.
    const mesh = piece(list, `${name}.${i}`, "plain", i > 0 ? (p) => {
      const k = Math.hypot(p[0] - top[0], p[1] - top[1], p[2] - top[2]) / long;
      return k < 0.5 || !bend ? { bone: `${name}.${i - 1}`, share: 0.5 * (1 - smooth(0, 0.5, k)) } : bend(p);
    } : bend);
    draw(mesh, all.slice(i * fine, (i + 1) * fine + 1), i / links, (i + 1) / links);
  }
}

function tape(list: Part[]): void {
  const wide = 0.018;
  /** A strip seen from both sides, with a stroke for every centimetre and a red one now and then. */
  const strip = (mesh: ReturnType<typeof piece>, points: readonly Vec3[], along: (i: number) => Vec3, first: number): void => {
    const [front, back] = [TAPE[1]!, TAPE[0]!];
    points.slice(0, -1).forEach((p, i) => {
      const q = points[i + 1]!;
      const [u, v] = [along(i), along(i + 1)];
      const [a, b, c, d] = [[p, u, 1], [p, u, -1], [q, v, -1], [q, v, 1]].map(([m, n, k]) => [0, 1, 2].map((x) => (m as Vec3)[x]! + (n as Vec3)[x]! * wide * (k as number)) as unknown as Vec3) as [Vec3, Vec3, Vec3, Vec3];
      const worn = blend(front, back, 0.3 + 0.3 * Math.sin((i + first) * 2.1));
      shard(mesh, [a, b, c], [front, worn, front], Skin.awning);
      shard(mesh, [a, c, d], [front, front, worn], Skin.awning);
      shard(mesh, [c, b, a], [back, back, back], Skin.awning);
      shard(mesh, [d, c, a], [back, back, back], Skin.awning);
      for (const k of [0.3, 0.8]) {
        const at = (side: number, down: number): Vec3 => [0, 1, 2].map((x) => lerp(p[x]!, q[x]!, k + down) + lerp(u[x]!, v[x]!, k) * wide * side) as unknown as Vec3;
        const lift = (w: Vec3): Vec3 => [w[0] - 0.001, w[1], w[2] + 0.0018];
        const ink = (i + first) % 4 === 1 && k < 0.5 ? TAPE[3]! : TAPE[2]!;
        shard(mesh, [lift(at(1, 0)), lift(at(-0.1, 0.05)), lift(at(1, 0.1))], [ink, ink, ink]);
      }
    });
  };
  const flat = (a: number): Vec3 => { const [p, q] = [linen(a, 1.1), linen(a + 0.1, 1.1)]; const l = Math.hypot(q[0] - p[0], q[2] - p[2]); return [(q[0] - p[0]) / l, 0, (q[2] - p[2]) / l]; };
  const lies = [1.385, 1.33, 1.27, 1.2, 1.13, 1.06, 0.98, 0.9];
  // It is tucked under the threads at the waist and lies over its hip; what is left of it hangs.
  strip(piece(list, "hips", "plain", atWaist), lies.map((y, i) => linen(-1.02 + 0.012 * Math.sin(i * 1.7), y, i < 2 ? 0.016 - 0.008 * i : 0.0085)), () => flat(-1.02), 0);
  hang(list, "tape", HANGS["tape"]!.line, 3, (mesh, points, from) => strip(mesh, points, (i) => { const [x, , z] = flat(-1.02); const roll = 0.5 * (from + i * 0.12); return [x * Math.cos(roll) - z * Math.sin(roll), 0, z * Math.cos(roll) + x * Math.sin(roll)]; }, 7 + Math.round(from * 6)));
}

/** Black thread, drawn tight about waist and hips and crossed over breast and back. */
function wound(list: Part[]): void {
  const wrap = piece(list, "wrap", "plain", atWaist);
  const cross = piece(list, "cord");
  /** From side to side over breast or back, through heights read off the front view at [metres beside the middle, height]. */
  const over = (s: number, back: boolean, way: readonly (readonly [number, number])[], n: number, out: number): Vec3[] => Array.from({ length: n + 1 }, (_, i) => {
    const from = way[0]![1] > 1.8 ? round(way[0]![0], way[0]![1]) : -Math.PI / 2;
    const a = lerp(from, Math.PI / 2, i / n);
    let y = lerp(way[0]![1], way[way.length - 1]![1], i / n);
    for (let k = 0; k < 4; k++) y = flow(way, linen(a, y)[0]);
    return linen(back ? Math.PI - s * a : s * a, y, out);
  });
  /** The same for one that comes down from a shoulder, where a height belongs to more than one place round about. */
  const down = (s: number, back: boolean, way: readonly (readonly [number, number])[], n: number, out: number): Vec3[] => Array.from({ length: n + 1 }, (_, i) => {
    const x = lerp(way[0]![0], way[way.length - 1]![0], i / n);
    const y = flow(way, x);
    const a = i === n ? Math.PI / 2 : round(x, y);
    return linen(back ? Math.PI - s * a : s * a, y, out);
  });
  const tight = (line: Vec3[]): Vec3[] => line.map((p, i) => (Math.abs(i - (line.length - 1) / 2) > 2 ? p : ([0, 1, 2].map((k) => (line[i - 1]![k]! + 2 * p[k]! + line[i + 1]![k]!) / 4) as unknown as Vec3)));
  for (const s of SIDES) {
    // No two turns lie alike: whoever wound it was in a hurry.
    const out = s > 0 ? 0.008 : 0.014;
    for (const back of [false, true]) {
      cord(wrap, over(s, back, s > 0 ? [[-0.23, 1.362], [0, 1.315], [0.23, 1.29]] : [[-0.23, 1.352], [0, 1.31], [0.23, 1.282]], 8, out), 0.0078, twist);
      cord(wrap, over(s, back, [[-0.24, 1.27], [0, 1.16], [0.31, 1.055]], 9, out), 0.0078, twist);
    }
    const [breast, spine] = [false, true].map((back) => down(s, back, [[-0.205, 1.855], [0, 1.572], [0.226, 1.372]], 11, out + 0.004)) as [Vec3[], Vec3[]];
    const [p, q] = [breast[0]!, spine[0]!];
    const top = [0.33, 0.67].map((k): Vec3 => [lerp(p[0], q[0], k), lerp(p[1], q[1], k) + 0.014, lerp(p[2], q[2], k)]);
    cord(cross, tight(tight([...breast.reverse(), ...top, ...spine])), 0.0078, twist);
  }
  // The knot, with two ends that nobody cut.
  const knot = linen(1.45, 1.3, 0.014);
  bead(wrap, knot, 0.017, (_, r, i) => tone(THREAD, 0.3 + 0.2 * ((r + i) % 3)));
  for (const k of [0, 1]) cord(wrap, [knot, linen(1.3 - 0.12 * k, 1.27, 0.03), linen(1.25 - 0.25 * k, 1.19 - 0.05 * k, 0.018)], (t) => 0.006 * (1 - 0.5 * t), twist);
}

export function parts(): Part[] {
  const list: Part[] = [];
  body(list);
  wound(list);
  tape(list);
  shears(list);
  const loop: Vec3[] = [[-0.043, 0.905, 0.06], [-0.05, 0.78, 0.06], [-0.045, 0.66, 0.06], [-0.012, 0.535, 0.06], [0.036, 0.472, 0.06], [0.085, 0.482, 0.06], [0.13, 0.57, 0.06], [0.162, 0.7, 0.06], [0.173, 0.905, 0.06]];
  cord(piece(list, "loop.0", "plain", ([, y]) => ({ bone: "loop.1", share: smooth(0.86, 0.6, y) })), curve(loop, 2) as unknown as Vec3[], 0.0072, twist);
  for (const name of ["loose", "stray-1", "stray1", "ends-1", "ends1"]) hang(list, name, HANGS[name]!.line, 4, (mesh, points, from, to) => cord(mesh, points, (k) => (name === "loose" ? 0.0072 : 0.0058) * (1 - 0.35 * lerp(from, to, k)), twist));
  return list;
}
