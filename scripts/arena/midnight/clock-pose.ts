import { Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/banisher";
import { bladeBone, BLADES, BODY, BONES, CAP, CORE, HANDS, HEART, HINGE, HUB, leafAngle, leafBone, LONG, type Ring, RINGS, SHORT, STUMPS, stumpBone, wheelBone, wheelOf, WHEELS } from "./clock-shape";
import { ADRIFT, BURSTS, type ClockScene, driftBy, DROPS, fallenBy, GREAT, heave, held, inhaled, LOOSE, type Machine, mix, odd, shutAt, smooth, TURN, turnOf, TURNS } from "./clock-state";

/** Where every part of the great clock is, from what `clock-state.ts` says about it. No WebGL here. */

const { sin, cos, PI } = Math;

/** Its breath: how far it rises, in metres, and how much it swells. */
const breath = (seconds: number): { up: number; swell: number } => ({ up: 0.35 * sin(seconds * 0.52), swell: 1 + 0.007 * sin(seconds * 0.52 + 0.9) });
/** Where a point of the clock is in the world, as long as nothing shakes it: x to the right as he sees it, y up, z towards him. */
export function inWorld([x, y, z]: V3, seconds = 0): V3 {
  const { up, swell } = breath(seconds);
  return [GREAT.x - x * swell, GREAT.y + up + y * swell, GREAT.z - z * swell];
}
/** The middle of its heart, in the world, at this second of the page's clock. Once it is open the heart stands 2 m further out: `open` 0..1. */
export const heartAt = (seconds = 0, open = 0): V3 => inWorld([0, 0, HEART.z + 2 * open], seconds);
/** The point of a hand, in the world, that stands `angle` radians past twelve. */
export const tipAt = (hand: keyof typeof HANDS, angle: number, seconds = 0): V3 => inWorld([sin(angle) * HANDS[hand].tip, cos(angle) * HANDS[hand].tip, HANDS[hand].z], seconds);
/** The same while the hands show an hour, 8 to 12, and have come to rest. */
export const handTip = (hand: keyof typeof HANDS, hour: ClockScene["hour"], seconds = 0): V3 => tipAt(hand, (hand === "long" ? hour % 1 : hour / 12) * TURN, seconds);

/** How far the leaves of a ring go outwards as they open, how far the whole ring goes towards him, and how far each leaf tips. */
const OPEN = {
  dial: { out: 3.4, deep: 0, tip: 0.2 },
  rim: { out: 6, deep: 0, tip: 0.35 },
  middle: { out: 2.2, deep: 1.6, tip: 0 },
  inner: { out: 2.2, deep: 2.6, tip: 0 },
} as const;
/** Ring after ring from the heart outwards, and in every ring leaf after leaf, once around, clockwise. */
const LATE = 0.4;
export const leafOpen = (open: number, leaf: number, leaves: number, part: keyof typeof TURNS = "dial"): number => {
  const k = held(turnOf(open, part) * (1 + LATE) - (LATE * leaf) / leaves);
  return k <= 0 ? 0 : heave(k ** 1.25, 1.2);
};
/** The same while it breaks down as well: then one leaf after the other falls shut. */
const leafAt = (m: Machine, leaf: number, leaves: number, part?: keyof typeof TURNS): number => leafOpen(m.opened, leaf, leaves, part) * (m.fallen === null ? 1 : 1 - shutAt(m.fallen, leaf / leaves));
/** How far the twelve blades of the iris have swung aside, 0..1. Closing, they go by jerks, one for each leaf. */
function irisAt(m: Machine): number {
  const k = m.opened > 0 ? heave(turnOf(m.opened, "iris") ** 1.25, 0.9) : 0;
  if (m.fallen === null) return k * (1 + 0.02 * sin(m.clock * 1.1)) + 0.05 * Math.abs(m.quake) * (1 - k);
  let shut = 0;
  for (let i = 0; i < 12; i++) shut += shutAt(m.fallen, i / 12) / 12;
  return k * (1 - shut);
}
/** So far that nothing of them stands before the fire: only their burning edges ring it. */
const SWING = 0.86;
/** The hands rise off the heart together, still at twelve, until their tail points into its notch. */
export const LIFT = 8.1;
export function liftAt(m: Machine): number {
  const up = LIFT * heave(turnOf(m.opened, "hands"), 1.5) * (m.opened > 0 ? 1 : 0);
  if (m.fallen === null) return up + 0.18 * sin(m.clock * 0.8) * turnOf(m.opened, "hands");
  const since = m.fallen - DROPS.at;
  if (since < DROPS.takes) return up * (1 - held(since / DROPS.takes) ** 2);
  return 0.5 * Math.exp(-(since - DROPS.takes) * 7) * Math.abs(sin((since - DROPS.takes) * 13));
}

/** Turned teeth as they are seen: slowly it goes on tooth by tooth, fast it just runs. */
export function ticked(turned: number, pace: number): number {
  const [tooth, rest] = [Math.floor(turned), turned - Math.floor(turned)];
  return mix(tooth + heave(rest * 2.6, 2.2), turned, smooth(2, 4.5, Math.abs(pace)));
}
/** How far a ring has turned, in radians, clockwise. */
const spinOf = ({ name, teeth }: Ring, race: number): number => (name === "dial" ? 0 : (race / teeth) * TURN * (name === "middle" ? -1 : 1));

const [X, Y, Z, one] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 1, 1)];
const [place, own, turn, more, at, size, away, hinge, axis] = [new Matrix4(), new Matrix4(), new Quaternion(), new Quaternion(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const [rounds, falls, spinning, kept] = [new Matrix4(), new Matrix4(), new Matrix4(), new Matrix4()];
const swings = RINGS.map(() => new Matrix4());

/** Sixteen numbers for every bone: the first three rows of its matrix, then how hot its metal is and how brightly its hour is lit. */
export function poseOf(m: Machine, out: Float32Array = new Float32Array(BONES * 16)): Float32Array {
  const { clock, quake, open, heat, turned, pace } = m;
  const { up, swell } = breath(clock);
  // How far it has gone to pieces, once it has lost: it sags, and never hangs quite straight again.
  const f = m.fallen ?? 0;
  const slack = m.fallen === null ? 0 : heave(held(f / 0.9), 1.4) * mix(1, 0.4, smooth(2.6, 3.8, f));

  turn.setFromAxisAngle(Y, PI);
  turn.multiply(more.setFromAxisAngle(Z, 0.016 * quake + 0.006 * sin(clock * 0.31) - 0.055 * slack));
  turn.multiply(more.setFromAxisAngle(X, 0.02 * quake * sin(clock * 5) + 0.012 * sin(clock * 0.43)));
  const grown = swell * (1 + 0.007 * quake) * (m.mode === "midnight" ? 1 - 0.03 * inhaled(m.last.midnight) : 1);
  place.compose(at.set(GREAT.x, GREAT.y + up - 0.3 * quake - 0.9 * slack, GREAT.z - 0.8 * quake), turn, size.set(grown, grown, grown));

  const write = (bone: number, hot: number, lamp: number): void => {
    const { elements: e } = own.premultiply(place);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) out[bone * 16 + row * 4 + col] = e[col * 4 + row]!;
    out[bone * 16 + 12] = hot;
    out[bone * 16 + 13] = lamp;
  };
  /** Moved by `away`, and turned by `turn` about `hinge`. */
  const put = (): Matrix4 => own.compose(at.copy(hinge).applyQuaternion(turn).negate().add(hinge).add(away), turn, one);
  /** Falls out of the sky, tumbling, and is put away once it is far below. */
  const drop = (since: number | undefined, seed: number): void => {
    if (since === undefined || m.fallen === null || f <= since) return;
    const down = fallenBy(f - since);
    const [x, y, z] = [own.elements[12]! + hinge.x, own.elements[13]! + hinge.y, own.elements[14]! + hinge.z];
    // It tumbles about its own middle.
    turn.setFromAxisAngle(axis.set(odd(seed, 1) - 0.5, odd(seed, 2) - 0.5, 0.4).normalize(), 0.07 * down);
    falls.makeRotationFromQuaternion(turn).setPosition(at.set(x, y, z).applyQuaternion(turn).negate().add(axis.set(x + (odd(seed, 3) - 0.5) * 0.18 * down, y - down, z + 0.1 * down)));
    own.premultiply(falls);
    if (down > 70) own.makeScale(1e-4, 1e-4, 1e-4);
  };

  /** Floats off, out and up and away from him, and turns about its own middle as it goes. */
  const drift = (since: number | undefined, seed: number): void => {
    if (since === undefined || m.fallen === null || f <= since) return;
    const k = driftBy(f - since);
    const [x, y, z] = [own.elements[12]! + hinge.x, own.elements[13]! + hinge.y, own.elements[14]! + hinge.z];
    turn.setFromAxisAngle(axis.set(odd(seed, 1) - 0.5, odd(seed, 2) - 0.5, 0.6).normalize(), 1.9 * k * (odd(seed, 4) > 0.5 ? 1 : -1));
    const way = Math.atan2(x, y);
    const bob = 0.7 * k * sin(clock * 0.45 + seed);
    falls.makeRotationFromQuaternion(turn).setPosition(at.set(x, y, z).applyQuaternion(turn).negate().add(axis.set(x + 19 * k * sin(way), y + 13 * k * cos(way) + 7 * k + bob, z - 4 * k)));
    own.premultiply(falls);
  };

  own.identity();
  write(BODY, heat, 0);
  // Small enough to be hidden by the heart, so that nothing dark is left before the fire.
  own.makeScale(1 - 0.7 * smooth(0, 0.5, open), 1 - 0.7 * smooth(0, 0.5, open), 1).setPosition(0, 0, -7 * smooth(0, 1, open));
  write(HUB, heat, 0);

  /*
   * As it opens, the middle and the inner ring swing out of the dial like the rings of a gyroscope: the inner one goes
   * once around the heart. Both rock on; above, where the hands stand, the inner ring leans away from them.
   */
  const closing = (m.fallen === null ? 1 : 1 - smooth(0.8, 2.7, f));
  const swung = m.opened * closing;
  const ringing = m.burst === null ? 0 : 0.16 * Math.exp(-m.burst * 1.3) * sin(m.burst * 5.5) * swung;
  RINGS.forEach(({ name, z }, r) => {
    const to = swings[r]!.identity();
    if (name === "dial" || swung <= 0) return;
    const own_ = turnOf(m.opened, name) * closing;
    const k = heave(own_, 1.2) * (own_ > 0 ? 1 : 0);
    const [lean, yaw] = name === "inner" ? [-0.2 + 0.09 * sin(clock * 0.37), (m.fallen === null ? TURN * smooth(0, 1, own_) : 0) + 0.22 * k * sin(clock * 0.45)]
      : name === "middle" ? [0.2 + 0.08 * sin(clock * 0.31 + 2), 0.24 * sin(clock * 0.36 + 2.4)] : [0, 0];
    const middle = (z[0] + z[1]) / 2;
    turn.setFromAxisAngle(Y, yaw * (name === "inner" ? 1 : k) - ringing * 1.5).multiply(more.setFromAxisAngle(X, lean * k + ringing));
    to.makeRotationFromQuaternion(turn).multiply(spinning.makeTranslation(0, 0, -middle)).premultiply(rounds.makeTranslation(0, 0, middle + OPEN[name].deep * k));
  });

  const race = ticked(turned, pace);
  RINGS.forEach((ring, r) => {
    const { name, leaves, root, inside } = ring;
    const goes = OPEN[name];
    spinning.makeRotationZ(-spinOf(ring, race));
    for (let leaf = 0; leaf < leaves; leaf++) {
      const a = leafAngle(ring, leaf);
      const k = leafAt(m, leaf, leaves, name);
      const [s, c] = [sin(a), cos(a)];
      const far = goes.out * k + 0.1 * sin(clock * 0.52 + r * 1.1) + k * (0.12 + 0.3 * heat) * sin(clock * (0.8 + heat) + leaf * 2.1 + r);
      away.set(s * far, c * far, 0.35 * quake * (r - 1.2));
      hinge.set((s * (root + inside)) / 2, (c * (root + inside)) / 2, (ring.z[0] + ring.z[1]) / 2);
      turn.setFromAxisAngle(axis.set(c, -s, 0), goes.tip * k + 0.03 * k * sin(clock * 0.9 + leaf) + slack * (name === "dial" ? 0.3 : 0.16) * (odd(leaf, r + 9) - 0.5));
      turn.multiply(more.setFromAxisAngle(axis.set(s, c, 0), slack * 0.24 * (odd(leaf, r + 5) - 0.5)));
      put().premultiply(spinning).premultiply(swings[r]!);
      if (name === "rim") {
        hinge.applyMatrix4(own).sub(at.setFromMatrixPosition(own));
        // What stays behind where a leaf breaks off lies hidden inside it: a jagged edge, that glows for a while.
        const stump = STUMPS.indexOf(leaf);
        if (stump >= 0) {
          kept.copy(own);
          write(stumpBone(stump), 1.25 * Math.exp(-Math.max(0, f - LOOSE.leaves.get(leaf)!) * 1.1), 0);
          own.copy(kept);
        }
        drop(LOOSE.leaves.get(leaf), leaf + 40);
        drift(ADRIFT.leaves.get(leaf), leaf + 40);
      }
      write(leafBone(r, leaf), heat * [0.75, 0.6, 1.05, 1.25][r]!, name === "dial" ? m.lamps[(leaf + 11) % 12]! : 0);
    }
  });

  WHEELS.forEach((wheel, i) => {
    const { at: middle } = wheelOf(wheel);
    const r = RINGS.findIndex(({ name }) => name === wheel.ring);
    const ring = RINGS[r]!;
    // Where the ring's teeth are as they pass the wheel decides how far that has turned.
    const wide = TURN / ring.teeth;
    const spin = spinOf(ring, race);
    const past = (spin + wide / 2 - wheel.at) / wide;
    // It goes outwards with the leaf it runs on; those between dial and middle ring stay with the dial.
    const on = wheel.ring === "middle" ? "dial" : wheel.ring;
    const share = ((((on === "dial" ? wheel.at : wheel.at - spin) / TURN) % 1) + 1) % 1;
    const leaves = RINGS.find(({ name }) => name === on)!.leaves;
    const far = OPEN[on].out * leafAt(m, share * leaves, leaves, on);
    away.set(sin(wheel.at) * far, cos(wheel.at) * far, 0);
    hinge.set(...middle);
    turn.setFromAxisAngle(Z, -(wheel.at + PI - past * (TURN / wheel.teeth)));
    put();
    if (on !== "dial") own.premultiply(swings[r]!);
    hinge.applyMatrix4(own).sub(at.setFromMatrixPosition(own));
    drop(LOOSE.wheels.get(i), i);
    drift(ADRIFT.wheels.get(i), i);
    write(wheelBone(i), heat * (on === "rim" ? 0.45 : 0.95), 0);
  });

  const iris = irisAt(m);
  const ember = m.fallen === null ? mix(0.13 * m.heart, 1.7, smooth(0, 0.4, open)) * mix(0.55, 1, smooth(0.6, 1, m.shade)) : 1.2 * swung * (0.6 + 0.4 * sin(f * 27));
  for (let i = 0; i < BLADES; i++) {
    const a = (i / BLADES) * TURN;
    const far = 3.2 * leafAt(m, i, BLADES, "iris");
    away.set(sin(a) * far, cos(a) * far, -3.6 * held(iris));
    hinge.set(sin(a) * HINGE, cos(a) * HINGE, 0);
    turn.setFromAxisAngle(Z, SWING * iris);
    put();
    write(bladeBone(i), heat * 0.35, ember);
  }

  // Two beats and a rest, as hearts go. The last one bursts it.
  const phase = m.beat % 1;
  const beats = Math.exp(-(((phase - 0.12) / 0.07) ** 2)) + 0.6 * Math.exp(-(((phase - 0.36) / 0.08) ** 2));
  const last = m.fallen === null ? 0 : 0.3 * smooth(0, BURSTS, f) - 0.42 * smooth(BURSTS, BURSTS + 0.16, f);
  const big = 1 + beats * mix(0.025, 0.09, held(m.heart / 3)) + 0.16 * smooth(0, 1, open) + last;
  own.compose(at.set(0, 0, HEART.z * (1 - big) + 2 * smooth(0, 1, open)), turn.identity(), size.set(big, big, big));
  write(CORE, m.heart * (0.85 + 0.35 * beats), 0);

  // A stroke makes the hands tremble like a tuning fork.
  const { long, short } = m.hands;
  const forward = 2.6 * smooth(0, 1, open);
  const lift = liftAt(m);
  own.makeRotationZ(-(long + 0.014 * quake)).setPosition(0, lift, forward);
  write(LONG, heat, 0);
  own.makeRotationZ(-(short - 0.02 * quake)).setPosition(0, lift, forward);
  write(SHORT, heat, 0);
  own.makeTranslation(0, lift, forward);
  write(CAP, heat, 0);
  return out;
}

/** Where a corner of the model is under these bones. */
export function corner(bones: Float32Array, bone: number, [x, y, z]: V3): V3 {
  const row = (r: number): number => bones[bone * 16 + r * 4]! * x + bones[bone * 16 + r * 4 + 1]! * y + bones[bone * 16 + r * 4 + 2]! * z + bones[bone * 16 + r * 4 + 3]!;
  return [row(0), row(1), row(2)];
}
