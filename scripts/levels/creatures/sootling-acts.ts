import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Creature, Moment, Rig } from "../../arena/creatures/rig";
import { drift, ease, flow } from "./motion";
import { chokes, dies, reels, stings } from "./sootling-falls";
import { fromLeap, gallops, hump, lives, type Stance, stance, strikes } from "./sootling-moves";
import { MOUTH, outOf } from "./sootling-pot";
import { lead, legs, TILT } from "./sootling-rig";
import { SIDES } from "./terror-kit";

/** How the Flue-Crawler moves: which layers make up each act, and how they are put upon its bones. */

/** Holds a hand or foot as it was modelled, however its limb is bent; `loose` lets it hang on the limb, 0 to 1. */
function level(rig: Rig, bone: string, limb: string, nod: number, yaw: number, loose: number): void {
  const [turn, m] = [new Quaternion(), new Matrix4().extractRotation(rig.world(limb))];
  rig.turn(bone, nod, yaw);
  rig.turns[rig.at(bone)]!.premultiply(turn.setFromRotationMatrix(m).invert().slerp(new Quaternion(), loose));
}

/** The way to a hand or foot, never quite as long as its limb: a limb that is pulled straight snaps. What is wanting is made up for by the heel. */
function within(rig: Rig, upper: string, lower: string, foot: readonly number[], to: Vector3): number {
  const [hip, knee] = [upper, lower].map((name) => new Vector3(...rig.bones[rig.at(name)]!.at)) as [Vector3, Vector3];
  const long = hip.distanceTo(knee) + knee.distanceTo(new Vector3(...foot));
  const from = new Vector3().setFromMatrixPosition(rig.world(upper));
  const [far, free, rest] = [to.distanceTo(from), 0.93 * long, 0.065 * long];
  if (far <= free) return 0;
  const now = free + rest * (1 - Math.exp((free - far) / rest));
  to.sub(from).multiplyScalar(now / far).add(from);
  return far - now;
}

function dress(rig: Rig, p: Stance, { time, seed }: Moment): void {
  rig.move("body", p.x, p.y, p.z).turn("body", p.nod, p.yaw, p.roll);
  rig.turn("pot", p.pot, 0, p.potRoll);
  rig.move("chest", 0, 0, p.chestZ).turn("chest", p.chest, p.chestYaw);
  rig.move("neck", 0, 0, p.neckZ).turn("neck", p.neck, 0.35 * p.headYaw);
  rig.move("head", 0, p.headY, p.headZ).turn("head", p.head, 0.65 * p.headYaw, p.headRoll);
  rig.move("hat", 0, p.hatY, 0).turn("hat", p.hat, p.hatYaw, p.hatRoll);
  rig.move("cowl", 0, 0.12 * Math.abs(p.cowl) + 0.1 * Math.abs(p.cowlRoll), 0).turn("cowl", p.cowl, 0, p.cowlRoll);
  rig.turn("jaw", p.jaw);
  // The flame licks upwards whichever way it is carried.
  rig.turn("flame", -0.5 * (p.nod + p.neck + p.head + p.jaw) + 0.12 * drift(time, seed + 1, 1.3), 0, 0.16 * drift(time, seed + 4, 1.1));
  rig.size("flame", 1 + 0.06 * drift(time, seed + 6, 2.1), 1.05 + 0.2 * drift(time, seed + 7, 1.9), 1);
  for (const { upper, lower, foot: [x, y, z], pole } of legs) {
    const [s, arm] = [Math.sign(x), upper.startsWith("arm")];
    const limb = p.limbs[`${arm ? "arm" : "leg"}${s}`]!;
    if (!arm) rig.move(upper, s * 0.03 * limb.splay, -0.01 * limb.splay, -0.045 * limb.splay);
    rig.turns[rig.at(upper)]!.identity();
    const to = new Vector3(x + s * limb.out, y + limb.up, z + limb.forth);
    const wants = within(rig, upper, lower, [x, y, z], to);
    rig.reach(upper, lower, [x, y, z], [to.x, to.y, to.z], [pole[0] + s * 1.1 * limb.splay, pole[1], pole[2]]);
    level(rig, `${arm ? "hand" : "foot"}${s}`, lower, limb.nod + 4 * wants, s * limb.yaw, limb.loose);
  }
}

/** How far each piece is still drawn in, 0 to 1. */
interface Drawn { pot: number; chest: number; head: number; hat: number; arms: number; legs: number }
/** Drawn in, it is a chimney pot that stands on its mouth with the rest of the chimney in the hole on top; `deep` below the floor, and rocking by `rocks`. */
function hides(rig: Rig, { pot, chest, head, hat, arms, legs: hind }: Drawn, deep = 0, rocks = 0, hops = 0): void {
  const whole = new Matrix4().makeRotationFromEuler(new Euler(rocks * 0.6, 0, rocks)).setPosition(0, -deep, 0);
  const at = (x: number, y: number, z: number, nod = 0, size = 1): Matrix4 => whole.clone().multiply(new Matrix4().makeRotationX(nod).scale(new Vector3(size, size, size)).setPosition(x, y, z));
  lead(rig, "pot", "body", at(0, MOUTH, 0, Math.PI / 2 - TILT), pot);
  lead(rig, "chest", "body", at(0, 0.36, 0, 0, 0.45), chest);
  lead(rig, "head", "neck", at(0, 0.62, -0.07), head);
  lead(rig, "hat", "head", at(0, 0.73 + hops, 0), hat);
  for (const s of SIDES) {
    lead(rig, `arm${s}`, "chest", at(s * 0.08, 0.5, 0, 0, 0.2), arms);
    lead(rig, `thigh${s}`, "body", at(s * 0.08, 0.5, -0.05, 0, 0.2), hind);
  }
}

/** One that lies in wait is a cold chimney from the first moment on: it neither comes out of the floor nor shakes. */
export const actOf = (act: string, { own }: Moment): string => (act === "rise" && (own as { hides?: boolean } | undefined)?.hides ? "hide" : act);
export const pose: Creature["pose"] = (rig, asked, t, moment) => {
  const act = actOf(asked, moment);
  const p = stance();
  const { speed } = moment;
  const goes = act !== "scuttle" ? 0 : moment.act === act ? ease(0, 1.2, Math.hypot(speed.ahead, speed.left)) : 1;
  lives(p, moment, act === "idle" || act === "hide" ? 1 : act === "scuttle" ? 1 - 0.8 * goes : act === "rest" ? ease(0.5, 1.1, t) : act === "rise" ? ease(0.8, 0.9, t) : 0.2);
  gallops(p, moment, goes);
  if (act === "windup" || act === "sweep" || act === "rest") strikes(p, fromLeap(act, t));
  else if (act === "flinch") stings(p, t);
  else if (act === "stagger") reels(p, t);
  else if (act === "broken") chokes(p, t);
  else if (act === "death") dies(p, t);
  else if (act === "rise") {
    // It lands on its four hands and gives with them.
    p.y += flow([[0.5, 0.05], [0.72, 0.07], [0.82, -0.09], [0.9, -0.02]], t);
    p.nod += flow([[0.5, -0.25], [0.7, -0.2], [0.84, 0.05], [0.9, 0]], t);
    p.jaw += 0.4 * hump(0.55, 0.9, t);
  }
  dress(rig, p, moment);
  const shut = act === "hide" ? 1 : act === "rise" ? 1 - ease(0.39, 0.46, t) : 0;
  for (const s of SIDES) rig.move(`lid${s}`, ...(outOf(s).map((v) => 1.12 * v * shut) as [number, number, number]));
  if (act === "hide") hides(rig, { pot: 1, chest: 1, head: 1, hat: 1, arms: 1, legs: 1 });
  if (act === "rise") {
    // Out of the floor as a chimney pot, a rattle, and then it breaks out: legs first, the pot tips over them, the skull comes last and catches its hat.
    const out = (from: number, to: number): number => 1 - ease(from, to, t);
    hides(rig, { legs: out(0.4, 0.62), pot: out(0.49, 0.78), chest: out(0.48, 0.74), arms: out(0.49, 0.8), head: out(0.52, 0.84), hat: out(0.52, 0.87) }, 1.25 * out(0, 0.36), 0.05 * hump(0.24, 0.6, t) * Math.sin(t * 34), 0.3 * hump(0.46, 0.88, t));
  }
  if (act === "death") {
    // The chimney comes off its skull, falls before it and rolls; the cowl goes its own way.
    const [falls, rolls] = [ease(0.16, 0.56, t), ease(0.5, 1.1, t)];
    const lies = (x: number, y: number, z: number, nod: number, yaw: number, roll: number): Matrix4 => new Matrix4().makeRotationFromEuler(new Euler(nod, yaw, roll, "YXZ")).setPosition(x, y, z);
    lead(rig, "hat", "head", lies(-0.12 - 0.16 * rolls, 0.145 + 0.3 * hump(0.12, 0.6, t) + 0.05 * hump(0.56, 0.72, t), 0.72 + 0.08 * rolls, 1.62, -0.5 - 0.5 * rolls, 1.4 * rolls), falls);
    lead(rig, "cowl", "hat", lies(0.3 + 0.1 * rolls, 0.06 + 0.42 * hump(0.14, 0.62, t), 0.95, 0.25 * (1 - rolls) - 0.35, 0.4, 0.1), ease(0.14, 0.6, t));
  }
};

/** Out of the pot it needs its time; to a hit it answers at once; between warning, blow and rest nothing is to be led over, for they are one movement. */
export const blend = (act: string, before: string): number =>
  act === "broken" ? 0.2 : act === "stagger" ? 0.16 : /^(flinch|death)$/.test(act) ? 0.12 : before === "hide" ? 0.44 : act === "windup" ? 0.18 : act === "sweep" ? 0.08 : before === "broken" || act === "scuttle" || act === "idle" ? 0.3 : 0.2;
