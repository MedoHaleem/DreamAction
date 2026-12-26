import { Euler, Quaternion, Vector3 } from "three";
import { SWADDLER } from "../../../src/levels/foes/swaddler";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig } from "../../arena/creatures/rig";
import { drift, ease, flow } from "./motion";
import { clockOf, closeTo, fallen, footOf, type Hang, hangs, held, type Near, paid, ridgeOf } from "./swaddler-moves";
import { BACK, FRONT, INNER, KNOT, LASH, LONG, MOTHS, OUTER, SOLES, TAILS, TOP } from "./swaddler-rig";
import { mix, SIDES, TURN } from "./terror-kit";

/** Puts the bones of the Attic-Swaddler where `swaddler-moves.ts` says. */

const turned = (x: number, y: number, z: number): Quaternion => new Quaternion().setFromEuler(new Euler(x, y, z, "ZYX"));
const far = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Over how many metres the beam on top gives way as its legs get long. */
const GIVES = 0.012;
const DOWN = new Vector3(0, -1, 0);
/** How a bone is turned over the ground. */
function facing(rig: Rig, bone: string): Quaternion {
  const [at, turn, size] = [new Vector3(), new Quaternion(), new Vector3()];
  rig.world(bone).decompose(at, turn, size);
  return turn;
}
/** Turns a bone so that it stands over the ground as `want` says, whatever carries it. */
const stands = (rig: Rig, bone: string, parent: string, want: Quaternion): void => void rig.turns[rig.at(bone)]!.copy(facing(rig, parent).invert().multiply(want));

/** Lays a beam that hangs on nothing so that its end `b` is at `to` and it passes through `by`; what is too long of it sticks out there. */
function lay(rig: Rig, bone: string, a: Vec3, b: Vec3, by: Vec3, to: Vec3): void {
  const [was, now] = [new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new Vector3(to[0] - by[0], to[1] - by[1], to[2] - by[2])];
  const long = was.length();
  rig.turns[rig.at(bone)]!.copy(new Quaternion().setFromUnitVectors(was.normalize(), now.normalize()));
  rig.moves[rig.at(bone)]!.set(...to).addScaledVector(now, -long).sub(new Vector3(...a));
}
/** Fallen, it lies across in front of its beams, the flame up. */
const LIES = { at: [1.06, 0.3, SWADDLER.bundle.ahead + 0.06] as Vec3, turn: turned(-0.75, 0, 0).multiply(turned(0, 0, -Math.PI / 2 - 0.03)) };

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const near = moment.own as Near | undefined;
  const c = clockOf(act, t);
  const broken = act === "broken";
  const { at, turn } = ridgeOf(act, t, moment);
  const close = [closeTo(near, -1), closeTo(near, 1)] as const;
  const standing = 1 - fallen(act, t);
  // It draws itself up on the side where he slips by.
  rig.move("ridge", at[0], at[1] + 0.1 * Math.max(...close) * standing, at[2]);
  rig.turn("ridge", turn[0], turn[1], turn[2] + 0.07 * (close[1] - close[0]) * standing);

  const feet = SIDES.map((s, n) => [BACK(s), FRONT(s)].map(([x, y, z], i): Vec3 => { const [u, v, w] = footOf(act, t, moment, s, i === 1, close[n]!); return [x + u, y + v, z + w]; }) as [Vec3, Vec3]);
  // The beam on top never pulls a leg quite straight: a straight one would snap at the lashing as it bends again.
  const tight = SIDES.reduce<number>((sum, s, n) => {
    const [hip, heel] = [rig.point("ridge", TOP(s)), feet[n]![0]];
    const reach = 0.991 * (far(TOP(s), LASH(s)) + far(LASH(s), BACK(s)));
    return sum + Math.exp(Math.min(40, (hip[1] - heel[1] - Math.sqrt(Math.max(0.01, reach ** 2 - (hip[0] - heel[0]) ** 2 - (hip[2] - heel[2]) ** 2))) / GIVES));
  }, 1);
  rig.moves[rig.at("ridge")]!.y -= GIVES * Math.log(tight);

  // They give way forwards where they are lashed, never sideways: from in front it stays the frame of a roof.
  for (const [n, s] of SIDES.entries()) {
    const by = close[n]!;
    const [heel, toe] = feet[n]!;
    const flat = fallen(act, t, s > 0 ? 0.09 : 0);
    const pole = mix([lerp(s * 1.05, s * 0.7, by), 1.2 + Math.min(0, at[1] + 0.3), 3], [s * 4, 0.35, s > 0 ? 0.6 : -0.4], flat);
    rig.reach(`post${s}`, `back${s}`, BACK(s), heel, pole);
    lay(rig, `front${s}`, LASH(s), FRONT(s), rig.point(`post${s}`, LASH(s)), toe);
    lay(rig, `brace${s}`, INNER(s), OUTER(s), rig.point("ridge", INNER(s)), rig.point(`post${s}`, OUTER(s)));
  }

  const links = [0, 1, 2, 3].map((link) => hangs(act, t, moment, link)) as [Hang, Hang, Hang, Hang];
  const [rope, waist, neck, ends] = links;
  const lies = broken ? flow([[0.04, 0], [0.16, 0.3], [0.3, 1], [2.24, 1], [2.92, 0]], t) : act === "death" ? ease(0.24, 0.62, t) : 0;
  const bounce = broken ? 0.12 * Math.abs(Math.sin(Math.max(0, t - 0.3) * 10)) * ease(0.86, 0.3, t) : 0;
  // Something in there still moves: in fits, and never at the same second.
  const fits = Math.max(0, drift(time, seed + 9, 0.23) - 0.25) * (c >= 0 ? 0 : 1);
  const squirm = act === "idle" ? fits * 0.5 * Math.sin(time * 7.3) : broken ? 0.55 * ease(0.8, 1, t) * (1 - ease(2, 2.3, t)) * Math.sin(t * 13 + Math.sin(t * 5)) : 0;
  const spin = act === "stagger" ? flow([[0, 0], [0.3, 0.75], [0.66, -0.2], [0.9, 0]], t) : 0;
  const twist = (c >= 0 ? 1 - ease(0, 0.4, c) * (1 - ease(2.3, 3.1, c)) : 1) * 0.3 * drift(time, seed + 6, 0.08) + spin - 0.1 * (moment.turning ?? 0) * (act === "walk" ? 1 : 0);
  const shows = held(c);

  const plumb = turned(rope.back, 0, rope.side);
  stands(rig, "rope", "ridge", plumb);
  const knot = rig.point("ridge", KNOT);
  // The rope gives as it swings out, but never so much that the bundle would drag on the floor.
  const pay = Math.min(paid(c), Math.max(0, (knot[1] - 0.2) / Math.max(0.3, Math.cos(rope.back)) - LONG));
  const hung = new Vector3(0, SOLES[1] - KNOT[1] - pay, 0).applyQuaternion(plumb).add(new Vector3(...knot));
  const drops = act === "death" ? Math.min(hung.y - 1.78, 4.9 * Math.max(0, t - 0.12) ** 2) : 0;
  const hangsBy = turned(lerp(rope.back, waist.back, 0.35) - 0.5 * shows, twist, lerp(rope.side, waist.side, 0.35)).slerp(LIES.turn, lies);
  const [bundle, soles] = [rig.at("bundle"), hung.setY(hung.y - drops).lerp(new Vector3(...LIES.at), lies)];
  soles.y += bounce + (broken && t > 1 ? 0.5 * lies * (1 - lies) : 0);
  rig.turns[bundle]!.copy(hangsBy);
  rig.moves[bundle]!.copy(soles).sub(new Vector3(...SOLES));
  // Hips and neck follow, one after the other.
  const loose = 1 - lies;
  const bow = (from: Hang, to: Hang, most: number): [number, number] => [Math.max(-most, Math.min(most, to.back - from.back)) * loose, Math.max(-most, Math.min(most, to.side - from.side)) * loose];
  const [hipBack, hipSide] = bow(rope, waist, 0.42), [neckBack, neckSide] = bow(waist, neck, 0.5);
  rig.turn("chest", 0.8 * hipBack - 0.12 * shows + 0.16 * squirm - 0.1 * lies, 0.25 * squirm, 0.8 * hipSide + 0.06 * Math.sin(time * 3.1) * fits + 0.12 * squirm * lies);
  rig.turn("head", 1.1 * neckBack - 0.2 * shows + 0.2 * squirm, 0.4 * drift(time, seed + 5, 0.16) * loose + 0.5 * squirm, 1.1 * neckSide + 0.14 * drift(time, seed + 7, 0.21) * loose + 0.22 * lies + 0.2 * squirm);

  // Whatever it does as it falls, nothing of it goes through the floor.
  if (lies > 0 || drops > 0) rig.moves[bundle]!.y += Math.max(0, 0.03 - Math.min(...([[0, 0.3, 0], [0.18, 0.5, 0], [-0.18, 0.5, 0], [0, 0.5, 0.19], [0, 0.5, -0.19]] as const).map((p) => rig.point("head", p)[1])));

  // Burnt through, the rope is a stump; then it feels its way down to the bundle and hauls.
  const finds = broken ? ease(1.95, 2.24, t) : act === "death" ? 0 : 1;
  const burnt = broken || act === "death" ? ease(0, 0.08, t) : 0;
  const line = new Vector3(...rig.point("bundle", SOLES)).sub(new Vector3(...knot));
  if (burnt) stands(rig, "rope", "ridge", plumb.clone().slerp(new Quaternion().setFromUnitVectors(DOWN, line.clone().normalize()), finds));
  // Its end is tucked into the binding at the soles, six centimetres deep, however long it is paid out.
  rig.size("cord", 1 - 0.25 * Math.min(1, pay), Math.max(0.3, lerp((line.length() + 0.06) / (KNOT[1] - SOLES[1] + 0.06), 0.55, burnt * (1 - finds))), 1 - 0.25 * Math.min(1, pay));

  // The loose ends hang down whatever they are sewn to, and come last of all.
  const rests = ease(0, 0.45, lies);
  TAILS.forEach(({ on }, i) => {
    const air = 0.09 * drift(time, i * 3 + seed, 0.5);
    const [stirs, further] = [turned(ends.back + air, twist, ends.side + 0.07 * drift(time, i + seed, 0.4)), turned(ends.back + 1.3 * (ends.back - neck.back) + 2.2 * air, twist, ends.side + 1.3 * (ends.side - neck.side))];
    const with_ = facing(rig, on);
    stands(rig, `tail${i}`, on, stirs.slerp(with_, 0.12 + 0.88 * rests));
    stands(rig, `tip${i}`, `tail${i}`, further.slerp(with_, 0.88 * rests));
  });
  // A flame stands upright whichever way its lantern swings, and is blown back by the way it goes.
  const wind = turned(-0.35 * (neck.back - rope.back) + 0.05 * Math.sin(time * 11), 0, 0.07 * Math.sin(time * 7.7) - 0.3 * (neck.side - rope.side));
  stands(rig, "flame", "chest", wind.slerp(facing(rig, "chest"), 0.25));
  const gutters = broken ? 1 - 0.5 * ease(0.1, 0.4, t) * (1 - ease(2.4, 2.9, t)) : 1;
  const licks = (0.96 + 0.09 * Math.sin(time * 13.7) + 0.06 * Math.sin(time * 21.3 + 1)) * gutters * (1 + 0.28 * shows);
  rig.size("flame", (2 - licks) * 0.5 + 0.5 * gutters, licks, (2 - licks) * 0.5 + 0.5 * gutters);
  fly(rig, act, t, moment);
}

/** The moths sit on it, and rise when it heaves back, when it is thrown and when it falls. Two never come to rest. */
function fly(rig: Rig, act: string, t: number, { time, seed }: Moment): void {
  const deep = act === "rise" ? -2.6 * (1 - ease(0, 0.95, t)) : 0;
  MOTHS.forEach(([on, p], i) => {
    const wait = i * 0.045;
    const flies = i > 4 ? 1 : act === "windup" ? ease(0.35 + wait, 0.95, t) : act === "swing" ? 1 : act === "rest" ? 1 - ease(0.4 + wait * 2, 1.25 + wait * 2, t)
      : act === "stagger" ? 1 - ease(0.3, 0.9, t) : act === "broken" ? 1 - ease(2.1 + wait, 2.8 + wait, t) : act === "death" ? 1 : act === "rise" ? 1 - ease(0.95, 1.4, t) : 0;
    const way = i % 2 ? 1 : -1;
    const a = way * (time * (1.15 + 0.17 * (i % 3)) + 0.5 * Math.sin(time * 0.7 + i)) + i * 1.9 + seed;
    const far = 0.72 + 0.12 * (i % 4) + 0.1 * drift(time, i, 0.3);
    const round: Vec3 = [Math.sin(a) * far, 1.5 + deep + 0.13 * i + 0.16 * drift(time, i + 20, 0.6) + (act === "death" ? 0.5 * t : 0), Math.cos(a) * far * 0.8 + 0.1];
    const [x, y, z] = mix(rig.point(on, p), round, flies);
    rig.move(`moth${i}`, x - p[0], y - p[1], z - p[2]);
    const flap = lerp(0.82 + 0.18 * Math.max(-1, drift(time, i * 5, 0.5) * 1.6), 0.62 + 0.38 * Math.sin(time * 26 + i * 2), flies);
    // It looks where it flies, but never quite turns its back, or it would have to spin round as it settles.
    rig.size(`moth${i}`, flap, 1, 1).turn(`moth${i}`, 0.95 * flies, 1.3 * flies * Math.sin(a + (way * TURN) / 4), 0.3 * flies * Math.sin(a * 2));
  });
}
