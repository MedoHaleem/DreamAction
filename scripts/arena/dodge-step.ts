import { Matrix4, Quaternion, Vector3 } from "three";
import { DODGE_ENDS, dodgeSpeed, type Hero } from "../../src/arena/banisher";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";
import { tipped } from "../../src/ui/campaign/town/steps";

/**
 * The banisher's dodge: a step back or to the side, with his face and the revolver kept on the aim. The foot on the
 * side he goes to reaches out and lands, the other pushes off and closes up. Each landing is decided beforehand and a
 * foot on the ground stays where it stands. Timed by eye; there is no film of it.
 */

export type Way = Hero["step"];
export interface Ground {
  x: number;
  z: number;
  yaw: number;
}

/** Seconds: when the reaching foot lands, when the pushing foot leaves and lands, and when his ordinary legs have taken over again. */
export const STEPS = { reach: { back: 0.21, left: 0.24, right: 0.24 }, push: 0.09, close: 0.37, back: 0.395, done: 0.56 } as const;
/** How far an ankle may be from its hip, on the flat: beyond it a foot leaves the ground, and one in the air is drawn in. Sideways the coat allows less. */
const MOST = { back: 0.52, left: 0.26, right: 0.26 } as const;

const rad = Math.PI / 180;
const UP = new Vector3(0, 1, 0);
const clamp = (v: number): number => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const bump = (from: number, top: number, to: number, t: number): number => (t < top ? smooth(from, top, t) : 1 - smooth(top, to, t));

/** Metres still to go at a moment of the dodge, when nothing is in the way. */
export function stillToGo(t: number): number {
  const [n, from] = [24, Math.min(t, DODGE_ENDS)];
  const h = (DODGE_ENDS - from) / n;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += dodgeSpeed(from + h * (i + 0.5)) * h;
  return sum;
}

interface Foot {
  side: 1 | -1;
  /** The one that reaches towards where he goes. */
  leads: boolean;
  /** Where it stands, or left the ground: the point under the ankle, and which way the toes point. */
  x: number;
  z: number;
  yaw: number;
  /** How high above a flat foot's ankle it was, and how much the toe pointed down, when the dodge caught it. */
  high: number;
  tip: number;
  /** Seconds at which it left the ground, and whether it has come down again. */
  left: number | null;
  down: boolean;
}

export interface DodgeStep {
  /** Takes the feet from the pose he was last drawn in. */
  begin(bones: Float32Array, way: Way, dx: number, dz: number): void;
  readonly active: boolean;
  /** How far his own legs have taken over again, 0..1. */
  readonly over: number;
  /** Moves an ordinary standing or running pose, in place, to this moment of the step. `legs` are the joints that push the coat. */
  apply(bones: Float32Array, legs: Float32Array, at: Ground, dt: number): void;
}

const LEGS = ([1, -1] as const).map((side) => {
  const own = (p: readonly [number, number, number]): Vector3 => new Vector3(p[0] * side, p[1], p[2]);
  const tag = side > 0 ? "L" : "R";
  return { hip: own(JOINT.hip), knee: own(JOINT.knee), ankle: own(JOINT.ankle), bones: [`thigh${tag}`, `shin${tag}`, `foot${tag}`] as unknown as readonly [Bone, Bone, Bone] };
});
const [THIGH, SHIN] = [LEGS[0]!.hip.distanceTo(LEGS[0]!.knee), LEGS[0]!.knee.distanceTo(LEGS[0]!.ankle)];
const LEG_BONES = new Set<Bone>(LEGS.flatMap(({ bones }) => bones));
/** Where his feet stand at rest, left then right: the same as in `pose.ts`. */
const STAND = [[0.112, 0.045], [-0.112, -0.035]] as const;
const TURNED_OUT = 0.16;

const read = (bones: Float32Array, bone: Bone): Matrix4 => new Matrix4().fromArray(bones, BONES.indexOf(bone) * 16);
/** Puts a bone so that its joint is at `at`, turned by `turn`. */
const place = (bones: Float32Array, bone: Bone, joint: Vector3, at: Vector3, turn: Quaternion): void => {
  new Matrix4().makeRotationFromQuaternion(turn).setPosition(at.clone().sub(joint.clone().applyQuaternion(turn))).toArray(bones, BONES.indexOf(bone) * 16);
};
const yawOf = (m: Matrix4): number => Math.atan2(m.elements[8]!, m.elements[10]!);
const tipOf = (m: Matrix4): number => Math.asin(Math.max(-1, Math.min(1, m.elements[9]!)));

export function createDodgeStep(): DodgeStep {
  let feet: Foot[] = [];
  let [t, dx, dz]: [number, number, number] = [STEPS.done, 0, 0];
  let way: Way = "back";
  /** Which way each knee stood out when the dodge caught him. */
  let caught: Vector3[] = [];
  return {
    get active() {
      return t < STEPS.done;
    },
    get over() {
      return smooth(STEPS.back, STEPS.done, t);
    },
    begin(bones, now, toX, toZ) {
      [t, way, dx, dz] = [0, now, toX, toZ];
      const lead = now === "left" ? 1 : -1;
      caught = LEGS.map(({ hip, knee, ankle, bones: [thigh, , foot] }) => {
        const [from, mid, end] = [hip.clone().applyMatrix4(read(bones, thigh)), knee.clone().applyMatrix4(read(bones, thigh)), ankle.clone().applyMatrix4(read(bones, foot))];
        const line = end.sub(from).normalize();
        mid.sub(from);
        return mid.addScaledVector(line, -mid.dot(line)).normalize();
      });
      feet = LEGS.map(({ ankle, bones: [, , bone] }, i) => {
        const m = read(bones, bone);
        const p = ankle.clone().applyMatrix4(m);
        const side = i === 0 ? 1 : -1;
        const [toes, tip] = [yawOf(m), tipOf(m)];
        const sole = tipped(0, tip / rad, 0);
        return { side, leads: side === lead, x: p.x - Math.sin(toes) * sole.z, z: p.z - Math.cos(toes) * sole.z, yaw: toes, high: Math.max(0, p.y - sole.y), tip, left: null, down: false };
      });
    },
    apply(bones, legs, { x, z, yaw }, dt) {
      if (t >= STEPS.done) return;
      t += dt;
      const over = smooth(STEPS.back, STEPS.done, t);
      const [ahead, side] = [new Vector3(Math.sin(yaw), 0, Math.cos(yaw)), new Vector3(Math.cos(yaw), 0, -Math.sin(yaw))];
      /** What his ordinary legs would do now. */
      const usual = LEGS.map(({ ankle, bones: [, , bone] }) => {
        const m = read(bones, bone);
        return { at: ankle.clone().applyMatrix4(m), turn: new Quaternion().setFromRotationMatrix(m) };
      });

      // The body dips to push off, flies low over the ground, and dips again as the reaching leg takes the weight.
      const dip = 0.07 * bump(0, 0.05, 0.12, t) - 0.045 * bump(0.08, 0.15, 0.22, t) + (way === "back" ? 0.1 : 0.12) * bump(0.17, 0.27, 0.53, t);
      // It leans into the step at first, and against it when he lands.
      const lean = (6 * bump(0, 0.08, 0.2, t) - (way === "back" ? 11 : 8) * bump(0.16, 0.26, 0.5, t)) * rad;
      const pivot = new Vector3(JOINT.hips[0], JOINT.hips[1], JOINT.hips[2]).applyMatrix4(read(bones, "hips"));
      const tilt = new Quaternion().setFromAxisAngle(new Vector3(dz, 0, -dx), lean);

      const hipAt = LEGS.map(({ hip, bones: [bone] }) => hip.clone().applyMatrix4(read(bones, bone)));
      const goal = feet.map((foot, i) => {
        const [out, on] = STAND[i]!;
        const rest = stillToGo(t);
        const target = { x: x + dx * rest + side.x * out + ahead.x * on, z: z + dz * rest + side.z * out + ahead.z * on, yaw: yaw + foot.side * TURNED_OUT };
        const lands = foot.leads ? STEPS.reach[way] : STEPS.close;
        if (foot.left === null && (foot.leads || foot.high > 0.03 || t >= STEPS.push || Math.hypot(foot.x - hipAt[i]!.x, foot.z - hipAt[i]!.z) > MOST[way])) foot.left = foot.leads || foot.high > 0.03 ? 0 : t;
        if (foot.left !== null && !foot.down && t >= lands) Object.assign(foot, target, { down: true, high: 0, tip: 0 });
        if (foot.left === null || foot.down) {
          // The heel comes up as he leaves it behind; a foot that steps back meets the ground with the ball first.
          const tip = foot.down ? (way === "back" ? -24 * (1 - smooth(lands, lands + 0.08, t)) : 0) : mix(foot.tip / rad, -34, smooth(0, STEPS.push, t));
          const caught = foot.down ? 0 : foot.high * (1 - smooth(0, STEPS.push, t));
          const { y, z: on2 } = tipped(0, tip, 0);
          return { at: new Vector3(foot.x + Math.sin(foot.yaw) * on2, y + caught, foot.z + Math.cos(foot.yaw) * on2), yaw: foot.yaw, tip: tip * rad };
        }
        const k = clamp((t - foot.left) / (lands - foot.left));
        // The pushing foot leaves at the speed he already has.
        const go = foot.leads ? k * k * (3 - 2 * k) : 1 - (1 - k) ** 1.7;
        const last = way === "back" ? -24 : 0;
        const tip = foot.leads ? mix(foot.tip / rad, last, smooth(0, 1, k)) + -18 * Math.sin(Math.PI * k) : mix(foot.high > 0.03 ? foot.tip / rad : mix(foot.tip / rad, -34, smooth(0, STEPS.push, foot.left)), last, smooth(0.1, 1, k));
        const lift = (foot.leads ? 0.075 : 0.06) * Math.sin(Math.PI * k) ** 0.9 + foot.high * (1 - smooth(0, 0.7, k));
        const { y, z: on2 } = tipped(0, tip, lift);
        const turned = foot.yaw + Math.atan2(Math.sin(target.yaw - foot.yaw), Math.cos(target.yaw - foot.yaw)) * go;
        let [px, pz] = [mix(foot.x, target.x, go), mix(foot.z, target.z, go)];
        const [ox, oz] = [px - hipAt[i]!.x, pz - hipAt[i]!.z];
        const far = Math.hypot(ox, oz);
        const pull = far > MOST[way] ? mix(1, MOST[way] / far, smooth(0, 0.07, t) * (1 - smooth(0.85, 1, k))) : 1;
        [px, pz] = [hipAt[i]!.x + ox * pull, hipAt[i]!.z + oz * pull];
        return { at: new Vector3(px + Math.sin(turned) * on2, y, pz + Math.cos(turned) * on2), yaw: turned, tip: tip * rad };
      }).map(({ at, yaw: toes, tip }, i) => ({
        at: at.lerp(usual[i]!.at, over),
        turn: new Quaternion().setFromAxisAngle(UP, toes).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -tip)).slerp(usual[i]!.turn, over),
      }));

      // The pelvis hangs as low as the longer reach needs.
      const hips = hipAt.map((hip) => hip.clone().sub(pivot).applyQuaternion(tilt).add(pivot));
      let drop = dip;
      hips.forEach((hip, i) => {
        const { at } = goal[i]!;
        const most = (THIGH + SHIN) * 0.995;
        const top = at.y + Math.sqrt(Math.max(0.1, most * most - (at.x - hip.x) ** 2 - (at.z - hip.z) ** 2));
        // A foot in the air does not hold him down; its leg just stretches less far.
        const foot = feet[i]!;
        if (foot.left === null || foot.down) drop = Math.max(drop, hip.y - top);
      });

      const shift = new Matrix4().makeTranslation(pivot.x, pivot.y - drop, pivot.z).multiply(new Matrix4().makeRotationFromQuaternion(tilt)).multiply(new Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
      for (const bone of BONES) if (!LEG_BONES.has(bone)) shift.clone().multiply(read(bones, bone)).toArray(bones, BONES.indexOf(bone) * 16);

      LEGS.forEach(({ hip, knee, ankle, bones: [thigh, shin, foot] }, i) => {
        const from = hips[i]!.setY(hips[i]!.y - drop);
        const { at, turn } = goal[i]!;
        const to = at.clone().sub(from);
        const far = Math.min(to.length(), (THIGH + SHIN) * 0.9995);
        const straight = to.normalize();
        const along = (far * far + THIGH * THIGH - SHIN * SHIN) / (2 * far);
        const pole = ahead.clone().addScaledVector(side, feet[i]!.side * 0.14).normalize().lerp(caught[i]!, 1 - smooth(0, 0.07, t));
        const bend = pole.addScaledVector(straight, -pole.dot(straight)).normalize();
        const mid = from.clone().addScaledVector(straight, along).addScaledVector(bend, Math.sqrt(Math.max(0, THIGH * THIGH - along * along)));
        const end = from.clone().addScaledVector(straight, far);
        // From the modelled leg, turned to the way he faces, onto the bone.
        const facing = new Quaternion().setFromAxisAngle(UP, yaw);
        const onto = (a: Vector3, b: Vector3, p: Vector3, q: Vector3): Quaternion =>
          new Quaternion().setFromUnitVectors(b.clone().sub(a).applyQuaternion(facing).normalize(), q.clone().sub(p).normalize()).multiply(facing);
        place(bones, thigh, hip, from, onto(hip, knee, from, mid));
        place(bones, shin, knee, mid, onto(knee, ankle, mid, end));
        place(bones, foot, ankle, end, turn);
        for (const [k, p] of [from, mid, end].entries()) p.toArray(legs, i * 9 + k * 3);
      });
    },
  };
}
