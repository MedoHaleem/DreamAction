import { Quaternion, Vector3 } from "three";
import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, loft, type Part, Rig } from "../../arena/creatures/rig";
import { creature as beast } from "../creatures/chair";
import { LEG_NAMES, LEGS, onLeg, tube } from "../creatures/chair-shape";
import { mix, smooth, soft } from "./camera";
import { CHAIR as T, RAISED, strawAt } from "./street-way";

/**
 * The small chair of straw, as Van Gogh painted his own, and how it becomes the other one: its legs stretch and bend until
 * they are the legs of that, and its slats close into a face. Its bones are places in the world around the chair, none hangs on another.
 */

const [WOOD, PALE, DEEP, MOSS] = ["#d8922a", "#f2c04c", "#a35f1c", "#7d9a5e"].map(hex) as [Rgb, Rgb, Rgb, Rgb];
/** How much larger than a real one it is, so that it holds its own beside him. */
export const SIZE = 1.18;
export const HIGH = 0.5;
const D = T.drives;

const wood = (seed: number) => (r: number, i: number): { color: Rgb } => ({ color: [WOOD, PALE, WOOD, DEEP, WOOD, PALE, MOSS][(r * 3 + i * 5 + seed) % 7]! });
const THICK = 0.034;
/** How many pieces a leg has. */
const PIECES = LEG_NAMES.map((name) => LEGS[name].line.length - 1);
/** A place on a leg of straw, 0 under the seat and the last on the ground. */
const onStraw = (leg: number, i: number): Vec3 => {
  const { side, front } = LEGS[LEG_NAMES[leg]!];
  const k = i / PIECES[leg]!;
  return front > 0 ? [mix(0.255, 0.27, k) * side, HIGH * (1 - k), mix(0.236, 0.25, k)] : [mix(0.222, 0.23, k) * side, HIGH * (1 - k), mix(-0.235, -0.27, k)];
};
/** Three slats: how high, half as tall, and how far behind. */
const SLATS = [[0.68, 0.052, -0.247], [0.85, 0.056, -0.268], [1.02, 0.064, -0.294]] as const;
const BONES: readonly Bone[] = [
  { name: "upper", at: [0, HIGH, 0] }, { name: "rungs", at: [0, HIGH, 0] },
  ...SLATS.map(([y, , z], i): Bone => ({ name: `slat${i}`, at: [0, y, z] })),
  ...LEG_NAMES.flatMap((name, leg) => Array.from({ length: PIECES[leg]! + 1 }, (_, i): Bone => ({ name: `${name}${i}`, at: onStraw(leg, i) }))),
];

function parts(): Part[] {
  const [upper, rungs] = [new PaintMesh(), new PaintMesh()];
  for (const side of [1, -1] as const) {
    tube(upper, [[0.255 * side, HIGH - 0.05, 0.238], [0.255 * side, HIGH + 0.05, 0.236]], [THICK, THICK], [0, 0, 1], wood(2 + side), 7);
    const post: Vec3[] = [[0.222 * side, HIGH - 0.03, -0.235], [0.224 * side, 0.8, -0.262], [0.23 * side, 1.08, -0.305], [0.231 * side, 1.13, -0.313], [0.232 * side, 1.18, -0.32]];
    tube(upper, post, post.map(() => 0.032), [0, 0, 1], wood(4 + side), 7);
    // Rungs between the legs, none of them quite level.
    for (const [y, tip] of [[0.17, 0.02], [0.32, -0.015]] as const) tube(rungs, [[0.262 * side, y, 0.243], [0.243 * side, y + tip, 0], [0.226 * side, y + 0.01, -0.247]], [0.019, 0.019, 0.019], [1, 0, 0], wood(6 + side), 7);
  }
  for (const [y, z, wide] of [[0.21, 0.245, 0.262], [0.36, 0.24, 0.257], [0.26, -0.243, 0.224]] as const) tube(rungs, [[-wide, y, z], [0, y + 0.012, z + 0.004], [wide, y - 0.006, z]], [0.018, 0.02, 0.018], [0, 0, 1], wood(9), 6);
  const slats = SLATS.map(([y, tall, z], i): Part => {
    const mesh = new PaintMesh();
    // Bent a little to the back.
    const ring = (x: number): Vec3[] => {
      const bend = z - 0.03 * (1 - (x / 0.22) ** 2);
      const crown = tall + 0.012 * (1 - (x / 0.22) ** 2);
      return [[x, y - tall, bend + 0.012], [x, y - tall, bend - 0.012], [x, y + crown, bend - 0.014], [x, y + crown, bend + 0.01]];
    };
    loft(mesh, [-0.22, -0.11, 0, 0.11, 0.22].map(ring), wood(11 + Math.round(y * 10)), "both");
    return { bone: `slat${i}`, mesh };
  });
  const legs = LEG_NAMES.flatMap((name, leg) => Array.from({ length: PIECES[leg]! }, (_, i): Part => {
    const mesh = new PaintMesh();
    const paint = wood(leg * 2 + 1);
    // The same colour for a few pieces on end, as a brush would leave it.
    tube(mesh, [onStraw(leg, i), onStraw(leg, i + 1)], [THICK, THICK], [0, 0, 1], (_r, side) => paint(Math.floor(i / 5), side), 7, i === 0 ? "first" : i === PIECES[leg]! - 1 ? "last" : "none");
    const [a, b] = [onStraw(leg, i)[1], onStraw(leg, i + 1)[1]];
    return { bone: `${name}${i}`, mesh, bend: (p) => ({ bone: `${name}${i + 1}`, share: (p[1] - a) / (b - a) > 0.5 ? 1 : 0 }) };
  }));
  return [{ bone: "upper", mesh: upper }, { bone: "rungs", mesh: rungs }, ...slats, ...legs];
}

const v = ([x, y, z]: Vec3): Vector3 => new Vector3(x, y, z);
/** The legs of what it becomes, in the same places from hip to foot, as that stands when it takes over. */
const goals: readonly (readonly { at: Vector3; thick: number }[])[] = (() => {
  const rig = new Rig(beast.bones);
  beast.pose(rig, "rise", RAISED, { act: "rise", t: RAISED, time: 0, seed: -1, way: 0, speed: { ahead: 0, left: 0 }, phase: 0 });
  return LEG_NAMES.map((name) => {
    const { line, knee, ankle } = LEGS[name];
    return line.map(([, , r], i) => {
      const lower = i > (knee + ankle) / 2;
      const [a, b] = lower ? [`shin${name}`, `tip${name}`] : [`thigh${name}`, `shin${name}`];
      const share = lower ? smooth(ankle - 1.3, ankle + 1.3, i) : smooth(knee - 1.6, knee + 1.6, i);
      return { at: v(rig.point(a, onLeg(name, i))).lerp(v(rig.point(b, onLeg(name, i))), share), thick: r / THICK };
    });
  });
})();
/** The seat of what it becomes, and how far its back leans. */
const SEATED = { up: 2.2, lean: -0.14 };

/** Its seat and its back: how large, how high, and how far they lean. */
export function upperAt(t: number): { size: number; up: number; lean: number } {
  const size = SIZE * strawAt(t);
  const k = soft(D[0] + 0.03, D[1] - 0.02, t);
  return { size, up: mix(HIGH * size, SEATED.up, k), lean: SEATED.lean * k };
}
/** The order in which its legs go, as a spider's would. */
const TURN = [0, 2, 3, 1] as const;

function pose(rig: Rig, _act: string, t: number): void {
  const { size, up, lean } = upperAt(t);
  // It comes up out of the ground with the first strokes of the scene.
  const here = Math.max(0.01, smooth(0.02, 0.34, t));
  const put = (bone: string, to: Vector3): void => {
    const i = rig.at(bone);
    rig.moves[i]!.copy(to).sub(v(rig.bones[i]!.at));
  };
  const turned = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lean);
  const seat = new Vector3(0, up * here, 0);
  const carried = (p: Vec3): Vector3 => new Vector3(p[0], (p[1] - HIGH) * here, p[2]).multiplyScalar(size).applyQuaternion(turned).add(seat);
  put("upper", seat);
  rig.size("upper", size, size * here, size).turn("upper", lean);
  put("rungs", seat);
  rig.size("rungs", Math.max(0.001, size * (1 - smooth(D[0] + 0.02, D[0] + 0.1, t))), size * here);
  SLATS.forEach(([y, , z], i) => {
    put(`slat${i}`, carried([0, y, z]));
    rig.size(`slat${i}`, size * 1.01, size * here * (1 + 0.78 * soft(D[0] + 0.08 + 0.03 * i, D[1] - 0.05, t)), size).turn(`slat${i}`, lean);
  });
  const straight = new Vector3(0, -1, 0);
  LEG_NAMES.forEach((name, leg) => {
    const last = PIECES[leg]!;
    const line = goals[leg]!.map(({ at, thick }, i) => {
      const down = i / last;
      // What will be its knee goes first, and the foot is drawn after it.
      const starts = D[0] + 0.01 + 0.022 * TURN[leg]! + 0.035 * Math.abs(down - 0.45);
      const k = soft(starts, starts + 0.2, t);
      const from = carried(onStraw(leg, i));
      from.y = up * here * (1 - down);
      const to = from.lerp(at, k);
      to.y += 0.9 * Math.sin(Math.PI * k) * down * (1.25 - down);
      return { to, wide: mix(size, thick, k) };
    });
    line.forEach(({ to, wide }, i) => {
      const bone = `${name}${i}`;
      put(bone, to);
      const way = line[Math.min(last, i + 1)]!.to.clone().sub(line[Math.max(0, i - 1)]!.to);
      rig.size(bone, wide, 1, wide);
      rig.turns[rig.at(bone)]!.setFromUnitVectors(straight, way.lengthSq() > 1e-8 ? way.normalize() : straight);
    });
  });
}

/** Asked for the scene's own second. */
export const straw: Creature = { name: "straw", height: 1.2, shadow: 0, bones: BONES, parts, acts: {}, pose, glow: () => ({ weak: 1, threat: 1, gone: 0 }) };
