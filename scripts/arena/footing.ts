import { Matrix4, Quaternion, Vector3 } from "three";
import { ease, turnTo } from "../../src/ui/campaign/town/motion";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";
import { ANKLE, tipped } from "../../src/ui/campaign/town/steps";
import { BLADE } from "./acting";

/**
 * Where the banisher's feet stand while he does not walk. They keep their place on the ground: he turns above them as far
 * as his waist allows and then steps round, one foot after the other, and when he stops he steps into his stance instead of
 * sliding there. It also holds the feet for a leap, a fall and his end.
 */

const rad = Math.PI / 180;
const UP = new Vector3(0, 1, 0);
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** His stance, left then right: metres to his left and ahead of him, and how far the toes turn out, seen from his hips. */
const STANCE = [
  { left: 0.128, ahead: 0.135, toes: 0.22 },
  { left: -0.13, ahead: -0.125, toes: -0.3 },
] as const;
/** How far the hips let the aim run away before he steps round, and how far they can be left behind at most, in radians. */
const [LETS, MOST] = [0.5, 1.05] as const;
/** Metres a foot may be out of its place before he moves it. */
const OFF = 0.055;
/** Metres his stride may leave a standing foot behind before it slips. */
const REACH = 0.34;

const LEGS = ([1, -1] as const).map((side) => {
  const own = (p: readonly [number, number, number]): Vector3 => new Vector3(p[0] * side, p[1], p[2]);
  const tag = side > 0 ? "L" : "R";
  return { side, hip: own(JOINT.hip), knee: own(JOINT.knee), ankle: own(JOINT.ankle), bones: [`thigh${tag}`, `shin${tag}`, `foot${tag}`] as unknown as readonly [Bone, Bone, Bone] };
});
const [THIGH, SHIN] = [LEGS[0]!.hip.distanceTo(LEGS[0]!.knee), LEGS[0]!.knee.distanceTo(LEGS[0]!.ankle)];
const LEG_BONES = new Set<Bone>(LEGS.flatMap(({ bones }) => bones));

const read = (bones: Float32Array, bone: Bone): Matrix4 => new Matrix4().fromArray(bones, BONES.indexOf(bone) * 16);
const place = (bones: Float32Array, bone: Bone, joint: Vector3, at: Vector3, turn: Quaternion): void => {
  new Matrix4().makeRotationFromQuaternion(turn).setPosition(at.clone().sub(joint.clone().applyQuaternion(turn))).toArray(bones, BONES.indexOf(bone) * 16);
};

export interface FootGoal {
  /** The ankle. */
  at: Vector3;
  turn: Quaternion;
}

/** The feet as last drawn or posed. */
export const feetOf = (bones: Float32Array): FootGoal[] =>
  LEGS.map(({ ankle, bones: [, , foot] }) => {
    const m = read(bones, foot);
    return { at: ankle.clone().applyMatrix4(m), turn: new Quaternion().setFromRotationMatrix(m) };
  });

/** A foot turned to `yaw` whose toes point up by `pitch`. */
export const footTurn = (yaw: number, pitch: number): Quaternion => new Quaternion().setFromAxisAngle(UP, yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -pitch));

const yawOf = (turn: Quaternion): number => {
  const toes = new Vector3(0, 0, 1).applyQuaternion(turn);
  return Math.atan2(toes.x, toes.z);
};

/** Bends both legs so that the feet get to their goals. `heading` is where his hips face; a knee goes where its foot points, for a part. */
export function setLegs(bones: Float32Array, legs: Float32Array, goals: readonly FootGoal[], heading: number, knees?: Vector3): void {
  LEGS.forEach(({ side, hip, knee, ankle, bones: [thigh, shin, foot] }, i) => {
    const from = hip.clone().applyMatrix4(read(bones, thigh));
    const { at, turn } = goals[i]!;
    const straight = at.clone().sub(from);
    const far = clamp(straight.length(), 0.12, (THIGH + SHIN) * 0.9995);
    straight.normalize();
    const along = (far * far + THIGH * THIGH - SHIN * SHIN) / (2 * far);
    const facing = new Quaternion().setFromAxisAngle(UP, heading);
    const pole = knees?.clone() ?? new Vector3(0, 0, 1).applyQuaternion(turn).setY(0).normalize().multiplyScalar(0.6).add(new Vector3(side * 0.12, 0, 1).applyQuaternion(facing));
    const bend = pole.addScaledVector(straight, -pole.dot(straight)).normalize();
    const mid = from.clone().addScaledVector(straight, along).addScaledVector(bend, Math.sqrt(Math.max(0, THIGH * THIGH - along * along)));
    const end = from.clone().addScaledVector(straight, far);
    const onto = (a: Vector3, b: Vector3, p: Vector3, q: Vector3): Quaternion =>
      new Quaternion().setFromUnitVectors(b.clone().sub(a).applyQuaternion(facing).normalize(), q.clone().sub(p).normalize()).multiply(facing);
    place(bones, thigh, hip, from, onto(hip, knee, from, mid));
    place(bones, shin, knee, mid, onto(knee, ankle, mid, end));
    place(bones, foot, ankle, end, turn);
    for (const [k, p] of [from, mid, end].entries()) p.toArray(legs, i * 9 + k * 3);
  });
}

/** Moves everything but the legs, and the hips they hang from. */
export function carryBody(bones: Float32Array, by: Matrix4): void {
  for (const bone of BONES) if (!LEG_BONES.has(bone) || bone.startsWith("thigh")) by.clone().multiply(read(bones, bone)).toArray(bones, BONES.indexOf(bone) * 16);
}

interface Foot {
  x: number;
  z: number;
  yaw: number;
  /** What is left of the height and the tip it had when he stopped. */
  high: number;
  tip: number;
  step: { t: number; lasts: number; x: number; z: number; yaw: number } | null;
}

export interface Footing {
  /** Where his hips face while he stands, given where he aims; null while he walks. Call it before he is posed, with the bones as last drawn. */
  turn(bones: Float32Array, at: { x: number; z: number }, aim: number, hips: number, stands: boolean, dt: number): number | null;
  /** Puts the feet where they stand, and while he walks keeps the one that is down where it came down. */
  apply(bones: Float32Array, legs: Float32Array, heading: number, dt: number): void;
  /** Whether a foot came down in the last picture. */
  readonly landed: boolean;
  /** How much his weight moves with his steps: metres up. */
  readonly lift: number;
  reset(): void;
  /** Somebody else has his feet in this picture. */
  rest(): void;
}

export function createFooting(): Footing {
  let feet: Foot[] | null = null;
  let heading = 0;
  let [landed, lift] = [false, 0];
  let next = 0;
  /** While he walks: how far each foot is from the place his stride asks for, because it stays where it came down. */
  let off: { by: Vector3; turn: number }[] = [];
  let last: FootGoal[] = [];
  let at = { x: 0, z: 0 };
  let goal = 0;
  let turning = false;
  let was = 0;
  let fresh = false;

  const spot = (i: number, yaw: number): { x: number; z: number; yaw: number } => {
    const { left: out, ahead, toes } = STANCE[i]!;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return { x: at.x + c * out + s * ahead, z: at.z - s * out + c * ahead, yaw: yaw + toes };
  };

  return {
    get landed() {
      return landed;
    },
    get lift() {
      return lift;
    },
    reset() {
      feet = null;
      [off, last] = [[], []];
    },
    turn(bones, now, aim, hips, stands, dt) {
      landed = false;
      const spin = dt > 0 ? clamp(turnTo(was, aim) / dt, -9, 9) : 0;
      was = aim;
      // Set down somewhere else, he simply stands there.
      const moved = Math.hypot(now.x - at.x, now.z - at.z) > 0.8;
      at = now;
      if (moved) [feet, off, last] = [null, [], []];
      // Before his first picture there are no feet to read.
      if (bones[15] !== 1) return null;
      if (!stands) {
        last = moved ? [] : feetOf(bones);
        if (feet) [feet, fresh] = [null, true];
        return null;
      }
      if (!feet) {
        heading = goal = aim + hips;
        [turning, lift] = [true, 0];
        const drawn = feetOf(bones);
        const near = !moved && drawn.every(({ at: p }) => Math.hypot(p.x - at.x, p.z - at.z) < 0.85);
        if (!near) heading = goal = aim - BLADE;
        feet = drawn.map(({ at: p, turn }, i) => {
          if (!near) return { ...spot(i, heading), high: 0, tip: 0, step: null };
          const toes = new Vector3(0, 0, 1).applyQuaternion(turn);
          const tip = Math.asin(clamp(toes.y, -1, 1));
          const yaw = Math.atan2(toes.x, toes.z);
          const sole = tipped(0, tip / rad, 0);
          return { x: p.x - Math.sin(yaw) * sole.z, z: p.z - Math.cos(yaw) * sole.z, yaw, high: Math.max(0, p.y - sole.y), tip, step: null };
        });
        // The one in the air comes down first.
        next = feet[0]!.high >= feet[1]!.high ? 0 : 1;
      }
      const want = aim - BLADE;
      const gap = turnTo(heading, want);
      if (!turning && Math.abs(gap) > LETS) {
        turning = true;
        // Turning to his left, the left foot opens the way.
        next = gap > 0 ? 0 : 1;
      }
      if (turning) goal = want + clamp(spin * 0.06, -0.3, 0.3);
      const outOf = (i: number): boolean => {
        const [foot, to] = [feet![i]!, spot(i, goal)];
        return foot.high > 0.02 || Math.hypot(foot.x - to.x, foot.z - to.z) > OFF || Math.abs(turnTo(foot.yaw, to.yaw)) > 0.2;
      };
      if (!feet.some(({ step }) => step)) {
        if (!outOf(next)) next = 1 - next;
        if (turning ? outOf(next) : Math.hypot((feet[0]!.x + feet[1]!.x) / 2 - at.x, (feet[0]!.z + feet[1]!.z) / 2 - at.z) > 0.11) {
          const foot = feet[next]!;
          turning = true;
          const urgent = clamp(Math.abs(turnTo(heading, want)) / 1.4 + foot.high * 2, 0, 1);
          foot.step = { t: 0, lasts: mix(0.27, 0.16, urgent), x: foot.x, z: foot.z, yaw: foot.yaw };
        } else turning = false;
      }
      lift = 0;
      feet.forEach((foot, i) => {
        if (!foot.step) {
          foot.high = ease(foot.high, 0, 0.025, dt);
          foot.tip = ease(foot.tip, 0, 0.035, dt);
          return;
        }
        const { step } = foot;
        step.t += dt;
        const k = clamp(step.t / step.lasts, 0, 1);
        const to = spot(i, goal);
        const go = smooth(0.08, 0.94, k);
        [foot.x, foot.z, foot.yaw] = [mix(step.x, to.x, go), mix(step.z, to.z, go), step.yaw + turnTo(step.yaw, to.yaw) * go];
        lift += 0.014 * Math.sin(Math.PI * k);
        if (k < 1) return;
        Object.assign(foot, { ...to, high: 0, tip: 0, step: null });
        landed = true;
        next = 1 - i;
      });
      if (turning) heading += turnTo(heading, goal) * (1 - Math.exp((-0.693147 * dt) / 0.07));
      const behind = turnTo(heading, aim);
      if (Math.abs(behind) > MOST) heading = aim - Math.sign(behind) * MOST;
      return heading;
    },
    apply(bones, legs, facing, dt) {
      const usual = feetOf(bones);
      if (feet) {
        const goals = feet.map((foot, i): FootGoal => {
          const k = foot.step ? clamp(foot.step.t / foot.step.lasts, 0, 1) : 0;
          // The heel peels off first and touches down first.
          const air = foot.step ? Math.sin(Math.PI * k) : 0;
          const tip = foot.tip * (1 - smooth(0, 0.5, k)) + (foot.step ? (-26 * smooth(0, 0.22, k) * (1 - smooth(0.3, 0.75, k)) + 7 * smooth(0.6, 0.85, k) * (1 - smooth(0.9, 1, k))) * rad : 0);
          const { y, z } = tipped(0, tip / rad, foot.high * (1 - smooth(0, 0.8, k)) + 0.055 * air ** 1.2);
          const p = new Vector3(foot.x + Math.sin(foot.yaw) * z, y, foot.z + Math.cos(foot.yaw) * z);
          // The rear heel lifts when the leg is too short for the place it stands in.
          const hip = LEGS[i]!.hip.clone().applyMatrix4(read(bones, LEGS[i]!.bones[0]));
          const most = (THIGH + SHIN) * 0.995;
          let tipNow = tip;
          for (let n = 0; n < 6 && p.distanceTo(hip) > most && tipNow > -0.7; n++) {
            tipNow -= 0.09;
            const up = tipped(0, tipNow / rad, 0.055 * air ** 1.2);
            p.set(foot.x + Math.sin(foot.yaw) * up.z, up.y, foot.z + Math.cos(foot.yaw) * up.z);
          }
          return { at: p, turn: footTurn(foot.yaw, tipNow) };
        });
        setLegs(bones, legs, goals, facing);
        return;
      }
      if (last.length === 0) return;
      const begins = off.length === 0;
      off = usual.map(({ at: p, turn }, i) => {
        const toes = new Vector3(0, 0, 1).applyQuaternion(turn);
        const before = last[i]!;
        const by = before.at.clone().sub(p).setY(0);
        const turned = clamp(turnTo(yawOf(turn), yawOf(before.turn)), -0.8, 0.8);
        const down = p.y < ANKLE + 0.014 && Math.abs(toes.y) < 0.16;
        // What stands stays; it only gives way when his leg gets no further.
        if (fresh || (down && !begins && before.at.y < ANKLE + 0.03)) return { by: by.clampLength(0, REACH), turn: turned };
        if (begins) return { by: new Vector3(), turn: 0 };
        const k = Math.exp((-0.693147 * dt) / 0.04);
        return { by: off[i]!.by.multiplyScalar(k), turn: off[i]!.turn * k };
      });
      fresh = false;
      if (off.every(({ by, turn }) => by.lengthSq() < 1e-6 && Math.abs(turn) < 0.005)) return;
      setLegs(bones, legs, usual.map(({ at: p, turn }, i) => ({
        at: p.clone().add(off[i]!.by),
        turn: new Quaternion().setFromAxisAngle(UP, off[i]!.turn).multiply(turn),
      })), facing);
    },
    rest() {
      off = [];
    },
  };
}
