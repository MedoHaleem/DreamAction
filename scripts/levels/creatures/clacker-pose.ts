import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Rig } from "../../arena/creatures/rig";
import { END, POCKET, SLEEVE, WRIST, YOKE } from "./clacker-rig";
import { mix, SIDES } from "./terror-kit";

/** One moment of the Clack-Dummy in numbers, and how they become bones. Pairs are [its right, its left]. */

type Pair<T> = [T, T];
/** Three numbers that a movement may still add to. */
type Turn = [number, number, number];
export interface Sleeve {
  /** How much it stands on its place on the floor, 0 to 1; what is left of it swings about the shoulder. */
  stands: number;
  place: Vec3;
  /** Swung: 0 hangs, a quarter turn is straight ahead, half a turn is up; how far out to its side; how long it reaches. */
  up: number;
  out: number;
  long: number;
}
export interface Shape {
  feet: Pair<{ at: Turn; turn: Turn; size: Turn }>;
  /** The coat from the hips, and its breast and shoulders on top of that: shifts and turns. */
  hip: Turn;
  lean: Turn;
  breast: Turn;
  chest: Turn;
  /** The dummy: where it sits, how, its trunk, its head. */
  seat: Turn;
  sit: Turn;
  trunk: Turn;
  head: Turn;
  /** Its head may come off. */
  neck: Turn;
  size: number;
  /** 1 is shut, 0 open as it is carved, below 0 it has come off its hinge. */
  jaw: number;
  gaze: readonly [down: number, left: number];
  lids: number;
  brows: number;
  reed: number;
  sleeves: Pair<Sleeve>;
  /** Hands, away from where they are carved, in the directions of its trunk; how they nod; how far its fingers close. */
  hands: Pair<Turn>;
  wrists: Pair<Turn>;
  fists: number;
  rods: number;
  /** Thighs forward and out, shins, shoes. */
  legs: Pair<readonly [swing: number, out: number, knee: number, toe: number]>;
}
const pair = <T>(make: (s: number) => T): Pair<T> => [make(-1), make(1)];
/** Empty and upright, as it was carved; its sleeves on the floor. */
export const still = (): Shape => ({
  feet: pair(() => ({ at: [0, 0, 0], turn: [0, 0, 0], size: [1, 1, 1] })), hip: [0, 0, 0], lean: [0, 0, 0], breast: [0, 0, 0], chest: [0, 0, 0],
  seat: [0, 0, 0], sit: [0, 0, 0], trunk: [0, 0, 0], head: [0, 0, 0], neck: [0, 0, 0], size: 1, jaw: 0, gaze: [0, 0], lids: 0, brows: 0, reed: 0.85,
  sleeves: pair((s) => ({ stands: 1, place: END(s), up: 0.13, out: 0.28, long: 0.93 })), hands: pair(() => [0, 0, 0]), wrists: pair(() => [0, 0, 0]), fists: 0, rods: 1, legs: pair(() => [0, 0, 0, 0]),
});

/** A sleeve is never pulled quite straight: near its full length an elbow snaps. From 82 cm on it gives way more and more, up to 93. */
function within(root: Vec3, goal: Vec3): Vec3 {
  const far = Math.hypot(goal[0] - root[0], goal[1] - root[1], goal[2] - root[2]);
  return far <= 0.82 ? goal : mix(root, goal, (0.82 + 0.11 * (1 - Math.exp((0.82 - far) / 0.11))) / far);
}

/** Turns and shifts a rod so that its upper end sits in the hand, wherever that is. It grows and shrinks a little for it: a longer one would show inside the open coat. */
function aim(rig: Rig, s: number, hold: Vec3, shown: number): void {
  const [from, to] = [new Vector3(...POCKET(s)), new Vector3(...WRIST(s))];
  const goal = new Vector3(...hold).applyMatrix4(rig.world("yoke").multiply(new Matrix4().makeTranslation(-YOKE[0], -YOKE[1], -YOKE[2])).invert());
  const [was, now] = [to.clone().sub(from), goal.clone().sub(from)];
  const [long, far] = [was.length(), now.length()];
  rig.turns[rig.at(`rod${s}`)]!.copy(new Quaternion().setFromUnitVectors(was.normalize(), now.normalize()));
  rig.size(`rod${s}`, Math.max(0.001, (shown * far) / long));
}

export function apply(rig: Rig, shape: Shape): void {
  const { hip, lean, breast, chest, seat, sit, trunk, head, neck, jaw, gaze } = shape;
  rig.move("coat", ...hip).turn("coat", ...lean).move("yoke", ...breast).turn("yoke", ...chest);
  rig.move("seat", ...seat).turn("seat", ...sit).size("seat", shape.size).turn("torso", ...trunk).turn("head", ...head).move("head", ...neck);
  const off = Math.max(0, -jaw);
  rig.move("jaw", 0, jaw * 0.075, off * 0.035).turn("jaw", 0.1 * Math.max(0, jaw) - 0.09 * off).size("reed", shape.reed);
  SIDES.forEach((s, i) => {
    const { at, turn, size } = shape.feet[i]!;
    rig.move(`foot${s}`, ...at).turn(`foot${s}`, ...turn).size(`foot${s}`, ...size);
    rig.turn(`eye${s}`, gaze[0], gaze[1]).turn(`lid${s}`, 1.62 * shape.lids);
    rig.move(`brow${s}`, 0, 0.009 * shape.brows, 0).turn(`brow${s}`, 0, 0, s * 0.13 * shape.brows);

    const sleeve = shape.sleeves[i]!;
    const root = rig.point("yoke", SLEEVE(s));
    const swung: Vec3 = [root[0] + s * Math.sin(sleeve.out) * sleeve.long, root[1] - Math.cos(sleeve.up) * Math.cos(sleeve.out) * sleeve.long, root[2] + Math.sin(sleeve.up) * Math.cos(sleeve.out) * sleeve.long];
    rig.reach(`sleeve${s}`, `cuff${s}`, END(s), within(root, mix(swung, sleeve.place, sleeve.stands)), [root[0] + s * 0.6, root[1] - 0.2, root[2] - 1]);

    const [w, hand] = [WRIST(s), shape.hands[i]!];
    rig.reach(`arm${s}`, `fore${s}`, w, rig.point("torso", [w[0] + s * hand[0], w[1] + hand[1], w[2] + hand[2]]), rig.point("torso", [s * 0.5, 1.15, -0.25]));
    const [x, y, z] = shape.wrists[i]!;
    rig.turn(`palm${s}`, x, s * y, s * z).turn(`tips${s}`, -1.3 * shape.fists);
    aim(rig, s, rig.point(`fore${s}`, w), shape.rods);

    const [swing, out, knee, toe] = shape.legs[i]!;
    rig.turn(`leg${s}`, -swing, 0, s * out).turn(`calf${s}`, -knee).turn(`shoe${s}`, toe);
  });
}
