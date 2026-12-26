import { Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { mix, SIDES } from "./terror-kit";
import { bones, legs, limbOf } from "./warder-bones";
import { pictureOf } from "./warder-acts";
import { type Joint, type Picture, placeOf } from "./warder-pictures";

/**
 * Her veil, her dress, her sleeves and the vial on its cord. She is moved from picture to picture, but nobody holds her cloth: it runs on
 * smoothly behind her, swings past and comes to rest. Each piece is a weight on a spring that is drawn after the place it hangs from.
 */

/** Seconds in which one act leads over into the next: a cut of hers, no more, and a little longer where she is thrown far. A blow goes on from the very picture that it was drawn back in. */
export const leadsOver = (act: string): number => (act === "cleave" || act === "rest" ? 0.02 : act === "stagger" || act === "death" ? 0.09 : 0.05);

const of = (p: Picture, joint: Joint, n: number): number => p[placeOf(joint) + n]!;
/** Where something has come that hangs beside, above and before a joint, by the turns of all that carries it. */
function hung(p: Picture, joints: readonly Joint[], hangs: Vec3): Vec3 {
  let [x, y, z] = hangs;
  joints.forEach((joint, i) => {
    const o = joint === "hips" ? 3 : 0;
    const [nods, turns, tips] = [of(p, joint, o), of(p, joint, o + 1), of(p, joint, o + 2)];
    [y, z] = [y * Math.cos(nods) - z * Math.sin(nods), y * Math.sin(nods) + z * Math.cos(nods)];
    [x, z] = [x * Math.cos(turns) + z * Math.sin(turns), z * Math.cos(turns) - x * Math.sin(turns)];
    [x, y] = [x * Math.cos(tips) - y * Math.sin(tips), x * Math.sin(tips) + y * Math.cos(tips)];
    const [here, below] = [atOf(joint), i + 1 < joints.length ? atOf(joints[i + 1]!) : null];
    if (below) [x, y, z] = [x + here[0] - below[0], y + here[1] - below[1], z + here[2] - below[2]];
  });
  return [x + of(p, "hips", 0), y + of(p, "hips", 1), z + of(p, "hips", 2)];
}
const PLACE = new Map(bones.map(({ name, at }) => [name, at]));
const atOf = (joint: string): Vec3 => PLACE.get(joint)!;
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** How far from the plumb something `long` has to lie down so that it does not hang through the floor. */
const lies = (high: number, long: number): number => (high < -0.4 ? 0 : Math.acos(Math.min(1, Math.max(0.03, (high - 0.02) / long))));
const [VEIL, VIAL] = [less(atOf("veil"), atOf("nape")), less(atOf("vial"), atOf("chest"))];

/** How far a leg goes from the plumb before it meets the cloth. */
const SLACK = 0.27;
/** How far a leg pushes the dress out before her and behind her just now: knee, shin and calf, as deep as the hem. */
function pushes(rig: Rig, s: 1 | -1): [ahead: number, behind: number] {
  const { knee, ankle } = limbOf(s);
  const back = rig.world("gown", new Matrix4()).invert();
  let [ahead, behind] = [-1, -1];
  for (const k of [0, 0.22, 0.45]) {
    const { x: _, y, z } = new Vector3(...rig.point(`shin${s}`, mix(knee, ankle, k))).applyMatrix4(back);
    if (y < -1.05) continue;
    // Out of the joint of the dress at her waist: the two halves of the cloth turn 0.22 m and 0.16 m below it.
    ahead = Math.max(ahead, Math.atan2(z + 0.01, -y - 0.22) - SLACK);
    behind = Math.max(behind, Math.atan2(-z + 0.05, -y - 0.16) - SLACK + 0.09);
  }
  return [ahead, behind];
}

/** How much of the way of one half the other half comes along, before her, where the dress is slit, and behind her. */
const TAUT = [0.4, 0.72] as const;

/** What draws them: veil aside and ahead, waist aside and ahead, each leg ahead and behind, each arm, the vial, which way she faces, and how far veil and dress lie on the floor. */
function leads(p: Picture): number[] {
  const [[x, y, z], vial] = [hung(p, ["nape", "neck", "chest", "hips"], VEIL), hung(p, ["chest", "hips"], VIAL)];
  // How far each leg pushes the cloth out: its shin before her, at the height of the hem, and the knee or the heel behind her.
  const leg = (s: 1 | -1): number[] => {
    const [ahead, down] = [of(p, `foot${s}`, 2) - of(p, "hips", 2) - 0.04, Math.max(0.5, 1.2 + of(p, "hips", 1) - of(p, `foot${s}`, 1))];
    const far = Math.min(1.2, Math.hypot(ahead, down));
    const bent = Math.acos(Math.min(1, (THIGH * THIGH + far * far - SHIN * SHIN) / (2 * THIGH * far)));
    const line = Math.atan2(ahead, down);
    const knee = THIGH * Math.sin(line - bent);
    const hem = knee + (ahead - knee) * 0.55;
    return [Math.max(-0.1, Math.atan2(hem - 0.05, 0.75) - SLACK), Math.max(-0.05, Math.atan2(-knee, 0.6) - SLACK)];
  };
  return [x, z, of(p, "hips", 0), of(p, "hips", 2) + of(p, "hips", 3) * 0.2, ...leg(1), ...leg(-1), of(p, "arm1", 0), of(p, "arm-1", 0), vial[2], of(p, "hips", 4) + of(p, "chest", 1) + of(p, "neck", 1) + 0.6 * of(p, "nape", 1), lies(1.36 + y, 1), lies(1.56 + of(p, "hips", 1), 1.12)];
}
/** How fast each swings, in rounds a second, and how soon it is still, 0 to 1. */
const SPRINGS = [[0.95, 0.3], [0.95, 0.3], [1.1, 0.35], [1.1, 0.35], [2.4, 0.5], [2, 0.5], [2.4, 0.5], [2, 0.5], [1.9, 0.35], [1.9, 0.35], [1.7, 0.22], [1.6, 0.5], [2.5, 1], [2.5, 1]] as const;
const [THIGH, SHIN] = [0.537, 0.668];
const [BACK, STEP] = [1.12, 1 / 50];

/** The picture she was in `ago` seconds ago, the act before included, and led over as the rig leads over. */
function was({ before, since: seen, ...now }: Moment, ago: number): Picture {
  const since = seen ?? now.t;
  const gone = Math.hypot(now.speed.ahead, now.speed.left) * ago;
  const then = { ...now, time: now.time - ago, way: now.way - gone, trod: (now.trod ?? now.way) - gone };
  if (!before) return pictureOf(now.act, Math.max(0, now.t - ago), then);
  const old = (): Picture => pictureOf(before.act, Math.max(0, before.t + since - ago), then);
  if (ago >= since) return old();
  const x = (since - ago) / leadsOver(now.act);
  const next = pictureOf(now.act, now.t - ago, then);
  if (x >= 1) return next;
  const [k, last] = [x * x * x * (x * (x * 6 - 15) + 10), old()];
  return next.map((v, i) => last[i]! + (v - last[i]!) * k);
}

const [own, tilt, world, scaled] = [new Quaternion(), new Quaternion(), new Matrix4(), new Vector3()];
const [AHEAD, UP] = [new Vector3(0, 0, 1), new Vector3(0, 1, 0)];
/** Lets a bone hang down whatever it hangs on does: leaning `nods` and `tips` from the plumb, and facing `faces`. `share` 0 is as stiff as its parent. */
function plumb(rig: Rig, bone: string, parent: string, faces: number, nods: number, tips: number, share: number): void {
  rig.world(parent, world).decompose(scaled, own, scaled.clone());
  const goal = new Quaternion().setFromAxisAngle(UP, faces);
  goal.premultiply(tilt.setFromAxisAngle(new Vector3(1, 0, 0), nods)).premultiply(tilt.setFromAxisAngle(AHEAD, tips));
  rig.turns[rig.at(bone)]!.slerp(own.invert().multiply(goal), share);
}
/** Not further than `most`, however hard it is pulled. */
const soft = (x: number, most: number): number => most * Math.tanh(x / most);

export function hang(rig: Rig, moment: Moment): void {
  const now = leads(was(moment, 0));
  const at = leads(was(moment, BACK));
  const slow = now.map(() => 0);
  for (let ago = BACK - STEP; ago > -1e-6; ago -= STEP) {
    leads(was(moment, Math.max(0, ago))).forEach((to, i) => {
      const [hz, damp] = SPRINGS[i]!;
      const w = hz * Math.PI * 2;
      slow[i]! += (w * w * (to - at[i]!) - 2 * damp * w * slow[i]!) * STEP;
      at[i]! += slow[i]! * STEP;
    });
  }
  const left = (i: number): number => at[i]! - now[i]!;
  const { speed, act } = moment;
  const [ahead, aside] = act === "walk" ? [speed.ahead, speed.left] : [0, 0];
  const hy = of(was(moment, 0), "hips", 4);
  // A hanging thing that stays behind tips forward at its top: its foot is where it still was.
  const [nods, tips] = [-1.15 * Math.atan(left(1) / 0.46) + 0.035 * ahead, 1.15 * Math.atan(left(0) / 0.46) - 0.035 * aside];
  plumb(rig, "veil", "nape", at[11]!, Math.max(nods, at[12]!), tips, 0.94);
  rig.turn("veiltip", soft(-slow[1]! * 0.12 + 0.02 * ahead, 0.5), 0, soft(slow[0]! * 0.12, 0.4));
  plumb(rig, "gown", "hips", hy, Math.max(0.6 * at[13]!, soft(-left(3) / 0.8 + 0.012 * ahead, 0.3)), soft(left(2) / 0.8, 0.25), Math.max(0.75, smooth(0.1, 0.6, at[13]!)));
  // What does not lie down is heaped up in folds: it gets shorter.
  rig.size("gown", 1, Math.min(1, Math.max(0.2, Math.cos(at[13]!) / Math.cos(0.6 * at[13]!))), 1);
  // A leg pushes it at once, and it falls back slowly. The cloth is one piece: the half that a leg pushes out takes the other along with it.
  const out = SIDES.map((s) => pushes(rig, s).map((now, n) => Math.max(at[(s > 0 ? 4 : 6) + n]!, now)));
  SIDES.forEach((s, i) => {
    const drawn = (n: number): number => Math.max(out[i]![n]!, TAUT[n]! * out[1 - i]![n]!);
    rig.turn(`gown${s}`, -drawn(0), 0, s * (0.03 + 0.45 * Math.max(0, drawn(0))));
    rig.turn(`tail${s}`, drawn(1), 0, s * 0.03);
    rig.turn(`cuff${s}`, soft(left(s > 0 ? 8 : 9) * 0.45, 0.3), 0, s * soft(Math.abs(slow[s > 0 ? 8 : 9]!) * 0.02, 0.12));
  });
  // The vial swings out before her ribs, and never into them; it does not swing aside, for it is what he aims at.
  rig.world("chest", world).decompose(scaled, own, scaled.clone());
  const leans = 2 * Math.atan2(own.x, own.w);
  const swings = -leans - left(10) / 0.24;
  rig.turn("vial", swings > 0 ? soft(swings, 0.09) : soft(swings, 0.8));
}

/** The sole of a foot as modelled: its heel and the tips of its toes. */
const solesOf = (s: number): readonly (readonly [number, number, number])[] => [[s * 0.21, 0.004, 0.2], [s * 0.19, 0.004, -0.14]];
/** Sets her feet down: whichever end of a sole is lower stands on the floor where it was put, and the ankle goes where that brings it. */
export function stands(rig: Rig, p: Picture, floor: number): void {
  for (const { upper, lower, foot, pole } of legs) {
    const s = foot[0] > 0 ? 1 : -1;
    const [x, y, z] = [of(p, `foot${s}`, 0), of(p, `foot${s}`, 1) + floor, of(p, `foot${s}`, 2)];
    const to: [number, number, number] = [foot[0] + x, foot[1] + y, foot[2] + z];
    for (let i = 0; i < 4; i++) {
      rig.reach(upper, lower, foot, to, [pole[0] + x, pole[1], pole[2] + z]);
      if (i === 3) break;
      const ends = solesOf(s).map((one) => ({ one, is: rig.point(lower, one) }));
      const low = ends[0]!.is[1] < ends[1]!.is[1] ? ends[0]! : ends[1]!;
      to[1] += (low.one[1] + y - low.is[1]) * 0.9;
      to[2] += (low.one[2] + z - low.is[2]) * 0.9;
    }
  }
}
