import { Quaternion, Vector3 } from "three";
import type { Stance } from "../../../src/levels/foes/hound";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Rig, smooth, through } from "../../arena/creatures/rig";
import { at, RIBS, type Side, SIDES } from "./hound-shape";

/** From a posture to the Hound's bones. Metres and radians; where its breast and neck are comes from its rules. */

type Three = readonly [number, number, number];
/** A paw from its modelled place: outwards, ahead, up; and how far its heel is up, or its toes when below 0. */
export type Paw = readonly [out: number, ahead: number, up: number, roll: number];
export interface Posture {
  /** The breast: how far to its left, and turned to its left. */
  breast: readonly [aside: number, turn: number];
  /** The hind part against the breast: below 0 it tucks its rump under. */
  loin: Three;
  /** Where it looks, whatever its neck does: down, to its left, and tipped. */
  gaze: Three;
  /** How far the neck turns to its left. */
  neck: readonly [number];
  /** How far the jaws are open; as painted 0.55. */
  jaw: readonly [number];
  /** How far the ember in its throat has come up. */
  fire: readonly [number];
  /** Laid back, left and right. */
  ears: readonly [number, number];
  /** Raised, to its left, and curled up. */
  tail: Three;
  armL: Paw;
  armR: Paw;
  legL: Paw;
  legR: Paw;
  /** 1: the paws hang on the body, front and hind; 0: they stand on the floor. */
  free: readonly [number, number];
  /** How far the cage stands open. */
  ribs: readonly [number];
  /** The rags: blown back, and lifted off the body. */
  rags: readonly [number, number];
  /** The tangle on its cord: ahead, and to its left. */
  swing: readonly [number, number];
}
export const STAND: Posture = {
  breast: [0, 0], loin: [0, 0, 0], gaze: [0, 0, 0], neck: [0], jaw: [0.2], fire: [0], ears: [0, 0], tail: [0, 0, 0],
  armL: [0, 0, 0, 0], armR: [0, 0, 0, 0], legL: [0, 0, 0, 0], legR: [0, 0, 0, 0], free: [0, 0], ribs: [0], rags: [0, 0], swing: [0, 0],
};
const NAMES = Object.keys(STAND) as (keyof Posture)[];
/** What hangs on it comes a moment later than what carries it. */
const LATE: Partial<Record<keyof Posture, number>> = { gaze: 0.02, ears: 0.05, tail: 0.06, rags: 0.08, swing: 0.05 };
export const posture = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });
export type Keys = readonly (readonly [second: number, posture: Posture])[];
export function between(keys: Keys, t: number): Posture {
  return Object.fromEntries(NAMES.map((name) => [name, keys[0]![1][name].map((_, i) => through(keys.map(([s, p]) => [s, p[name][i]!] as const), t - (LATE[name] ?? 0)))])) as unknown as Posture;
}

const PAINTED_JAW = 0.55;
const X = new Vector3(1, 0, 0);
/** Turns a bone so that it stands in the creature's own directions, turned by `to`, whatever carries it. */
function faceTo(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  rig.turns[rig.at(bone)]!.copy(turnOf(rig, parent).invert().multiply(to));
}
const turnOf = (rig: Rig, bone: string): Quaternion => {
  const [, turn] = [new Vector3(), new Quaternion()];
  rig.world(bone).decompose(new Vector3(), turn, new Vector3());
  return turn;
};
const rolled = ([y, z]: readonly [number, number], a: number): [number, number] => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];

/** The joint above a paw, when the paw stands on its toes or its heel by `roll`. */
function above(joint: Vec3, sole: Vec3, to: Vec3, roll: number): Vec3 {
  const pivot = sole[2] + (roll > 0 ? 0.04 : -0.03);
  const [y, z] = rolled([joint[1], joint[2] - pivot], roll);
  return [to[0] + joint[0] - sole[0], to[1] + y, to[2] + z + pivot - sole[2]];
}
/** Where a paw is to be, and how it stands: on the floor, on the body, or between the two; never below the floor. */
function pawAt(rig: Rig, body: string, sole: Vec3, side: number, [out, ahead, up, roll]: Paw, free: number): { to: Vec3; stands: Quaternion } {
  const own: Vec3 = [sole[0] + side * out, sole[1] + up, sole[2] + ahead];
  const hung = rig.point(body, own);
  const to = own.map((v, i) => lerp(v, hung[i]!, free)) as unknown as [number, number, number];
  to[1] = Math.max(0.0, to[1]);
  const flat = new Quaternion().setFromAxisAngle(X, roll);
  return { to, stands: flat.clone().slerp(turnOf(rig, body).multiply(flat), free) };
}

/** The longest and the shortest a hind leg may be from hip to hock. */
const HIND = [0.12, 0.425] as const;

export function take(rig: Rig, { up, forth, nod, tip, neck }: Stance, p: Posture, flutter: (n: number) => number = () => 0): void {
  rig.move("chest", p.breast[0], up, forth).turn("chest", nod, p.breast[1], tip);
  rig.turn("hips", ...p.loin);
  rig.turn("neck", neck, p.neck[0]);
  rig.turn("head", p.gaze[0] - nod - neck, p.gaze[1], p.gaze[2]);
  rig.turn("jaw", p.jaw[0] - PAINTED_JAW);
  const fire = Math.max(0.01, p.fire[0]);
  rig.size("throat", fire, fire, fire);
  rig.turn("tail1", p.tail[0], p.tail[1]).turn("tail2", p.tail[2] * 0.6, p.tail[1] * 0.4).turn("tail3", p.tail[2], -p.tail[1] * 1.8);
  // The cage lets it swing only so far.
  rig.turn("tangle", -p.swing[0] * 0.3, 0, p.swing[1] * 0.3);
  /** 1 as it lies on its right side: what is under it is pressed flat. */
  const lies = smooth(0.4, 0.95, tip);
  for (const [side, way] of SIDES) {
    rig.turn(`ear${side}`, -p.ears[side === "L" ? 0 : 1], 0, way * -0.35 * p.ears[side === "L" ? 0 : 1]);
    for (const i of RIBS) rig.turn(`rib${i}${side}`, 0, 0, way * (side === "R" ? lerp(p.ribs[0], -0.14, lies) : p.ribs[0]) * (1 + i * 0.12));
    frontLeg(rig, side, way, p);
    hindLeg(rig, side, way, p);
    rig.turn(`rumpCloth${side}`, p.rags[0] * 0.25, 0, way * (Math.max(-0.06, p.rags[1]) * 0.8 + 0.05 * flutter(way + 2)));
  }
  // What hangs, hangs down, whatever the body does.
  const hangs = -nod * 0.75;
  rig.turn("tailCloth", -p.tail[0] - p.tail[2] * 0.6 + hangs + p.rags[0] * 0.9 + 0.1 * flutter(5), 0, -tip * 0.7);
  rig.turn("scarfCloth", hangs + p.rags[0] * 0.7 - neck * 0.8 + 0.06 * flutter(7), 0, p.rags[1] * 0.3 - tip * 0.7).turn("scarfCloth2", p.rags[0] * 0.5 + 0.12 * flutter(8), 0, 0.08 * flutter(9));
  rig.turn("longCloth", p.rags[0] * 0.35 + 0.04 * flutter(11), 0, -p.rags[1] * 0.7 * (1 - lies) - lies * (1.7 + 1.4 * Math.max(0, tip - 1.05))).turn("longCloth2", p.rags[0] * 0.6 + 0.12 * flutter(12), 0, (-p.rags[1] * 0.5 + 0.1 * flutter(13)) * (1 - lies));
}

function frontLeg(rig: Rig, side: Side, way: number, p: Posture): void {
  const [sole, wrist] = [at("frontSole", way), at("wrist", way)];
  const paw = side === "L" ? p.armL : p.armR;
  const { to, stands } = pawAt(rig, "chest", sole, way, paw, p.free[0]);
  const flat = new Quaternion();
  const hung = above(wrist, sole, [0, 0, 0], paw[3]).map((v, i) => v - (i === 0 ? wrist[0] - sole[0] : 0)) as unknown as Vec3;
  // The joint stands over the paw as the paw stands: on the body it leans with it.
  const over = new Vector3(wrist[0] - sole[0], hung[1], hung[2]).applyQuaternion(flat.slerp(turnOf(rig, "chest"), p.free[0]));
  const goal: Vec3 = [to[0] + over.x, Math.max(0.035, to[1] + over.y), to[2] + over.z];
  const shoulder = rig.point("chest", at("shoulder", way));
  const back = new Vector3(way * 0.12, 0.05, -1).applyQuaternion(turnOf(rig, "chest"));
  rig.reach(`arm${side}`, `fore${side}`, wrist, goal, [(shoulder[0] + goal[0]) / 2 + back.x, (shoulder[1] + goal[1]) / 2 + back.y, (shoulder[2] + goal[2]) / 2 + back.z]);
  faceTo(rig, `paw${side}`, `fore${side}`, stands);
}

function hindLeg(rig: Rig, side: Side, way: number, p: Posture): void {
  const [sole, ankle, hock] = [at("hindSole", way), at("ankle", way), at("hock", way)];
  const paw = side === "L" ? p.legL : p.legR;
  const { to, stands } = pawAt(rig, "hips", sole, way, paw, p.free[1]);
  const body = new Quaternion().slerp(turnOf(rig, "hips"), p.free[1]);
  const raised = above(ankle, sole, [0, 0, 0], paw[3]);
  const over = new Vector3(raised[0], raised[1], raised[2]).applyQuaternion(body);
  const foot: Vec3 = [to[0] + over.x, Math.max(0.03, to[1] + over.y), to[2] + over.z];
  const hip = rig.point("hips", at("hip", way));
  // The nearer the hip to the floor, the flatter it lies on its long hind foot; and on its toes the heel goes up with them.
  const crouch = Math.min(1, Math.max(0, (0.6 - (hip[1] - to[1])) / 0.34));
  const heel = (lean: number): Vec3 => {
    const [y, z] = rolled([hock[1] - ankle[1], hock[2] - ankle[2]], lean);
    const v = new Vector3(hock[0] - ankle[0], y, z).applyQuaternion(body);
    return [foot[0] + v.x, foot[1] + v.y, foot[2] + v.z];
  };
  const far = (q: Vec3): number => Math.hypot(q[0] - hip[0], q[1] - hip[1], q[2] - hip[2]);
  let lean = paw[3] * 0.75 - crouch * 0.95;
  // Where the thigh and shin would not reach, the foot stands up more, or lies down more.
  for (let i = 0; i < 24; i++) {
    const now = far(heel(lean));
    if (now <= HIND[1] && now >= HIND[0]) break;
    const better = now > HIND[1] ? -1 : 1;
    const [a, b] = [far(heel(lean + 0.06)), far(heel(lean - 0.06))];
    lean += (a - b) * better > 0 ? 0.06 : -0.06;
  }
  const goal = heel(lean);
  const ahead = new Vector3(way * 0.25, 0.1, 1).applyQuaternion(turnOf(rig, "hips"));
  rig.reach(`thigh${side}`, `shin${side}`, hock, goal, [(hip[0] + goal[0]) / 2 + ahead.x, (hip[1] + goal[1]) / 2 + ahead.y, (hip[2] + goal[2]) / 2 + ahead.z]);
  faceTo(rig, `hock${side}`, `shin${side}`, body.clone().multiply(new Quaternion().setFromAxisAngle(X, lean)));
  faceTo(rig, `toes${side}`, `hock${side}`, stands);
}

// ---------- The gallop ----------

/** Metres to one round of its four paws, and the share of it that each is on the floor. */
export const GALLOP = { stride: 1.9, down: 0.25 } as const;
const share = (x: number): number => x - Math.floor(x);
/** One paw at `p` rounds: it lands at `lands`, stays where it is on the floor, and is thrown forward again. */
function throws(p: number, lands: number, reach: number, high: number, folds: number): Paw {
  const { stride, down } = GALLOP;
  const u = share(p - lands);
  const leaves = reach - down * stride;
  if (u < down) return [0, reach - u * stride, 0, 0.75 * smooth(down * 0.55, down, u) - 0.12 * smooth(down * 0.25, 0, u)];
  const s = (u - down) / (1 - down);
  const slope = -stride * (1 - down) * 0.5;
  const ahead = leaves * (2 * s ** 3 - 3 * s ** 2 + 1) + reach * (3 * s ** 2 - 2 * s ** 3) + slope * (s ** 3 - 2 * s ** 2 + s) + slope * (s ** 3 - s ** 2);
  return [0, ahead, high * Math.sin(Math.PI * s) ** 0.8, lerp(0.75, folds, smooth(0, 0.3, s)) * (1 - smooth(0.55, 0.95, s)) - 0.12 * smooth(0.6, 1, s)];
}
/** Hind paws first, then the front ones, and then all four under it; `lead` is the side that lands last, the inner one of its circle. */
export function gallop(p: number, lead: 1 | -1, inner: number): { paws: Pick<Posture, "armL" | "armR" | "legL" | "legR">; gathered: number; up: number; nod: number } {
  const TAU = Math.PI * 2;
  const paw = (side: number, front: boolean): Paw => {
    const last = side === lead;
    const [out, ahead, up, roll] = front ? throws(p, last ? 0.52 : 0.42, 0.3, 0.17, 1.5) : throws(p, last ? 0.1 : 0, 0.29, 0.13, 1.25);
    return [out - 0.035 - side * inner * 0.02, ahead, up, roll];
  };
  return {
    paws: { armL: paw(1, true), armR: paw(-1, true), legL: paw(1, false), legR: paw(-1, false) },
    gathered: Math.cos(TAU * (p - 0.9)), up: 0.035 * Math.cos(TAU * (p - 0.9)), nod: -0.12 * Math.cos(TAU * (p - 0.06)),
  };
}
