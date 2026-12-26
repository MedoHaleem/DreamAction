import { Matrix4, Quaternion, Vector3 } from "three";
import { cross, norm, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { type Beat, beatOf } from "./crone-acts";
import { ELBOW, own as mine, SHOULDER, WRIST } from "./crone-arms";
import { askew, hops, rolls, roundOf, stabs, type Round, type Told } from "./crone-gait";
import { drift, ease, swing } from "./motion";
import { mix, SIDES } from "./terror-kit";

/** How the Needle-Crone moves: chair, chest, head, hands, and last whatever hangs on her. What she does when is in `crone-acts.ts`, how she travels in `crone-gait.ts`. */

const basis = (y: Vec3, palm: Vec3): Quaternion => { const x = norm(cross(y, palm)); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(...x), new Vector3(...y), new Vector3(...cross(x, y)))); };
const turnOf = (rig: Rig, bone: string): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(rig.world(bone)));
/** From the wrist to the points of the middle needles as modelled, how far that is, and where the palm looks. */
const POINTS = (s: number): Vec3 => norm([s * 0.17, -0.77, 0.27]);
const FAR = 0.83;
const PALM = (s: number): Vec3 => [-0.42 * s, -0.62, -0.62];

/** A place for a wrist and the way its hand is turned, both in her own metres. */
interface Hold { at: Vec3; turn: Quaternion }
const towards = (a: Hold, b: Hold, k: number): Hold => (k === 0 ? a : { at: mix(a.at, b.at, k), turn: a.turn.clone().slerp(b.turn, Math.min(1, Math.max(0, k))) });
const pointing = (s: number, at: Vec3, way: Vec3, palm: Vec3): Hold => ({ at, turn: basis(norm(way), palm).multiply(basis(POINTS(s), PALM(s)).invert()) });

const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** A hand whose needles stand with their points at `tip`, upright more than slanting towards her shoulder. */
function stands(rig: Rig, s: number, tip: Vec3): Hold {
  const shoulder = rig.point("chest", mine(s, SHOULDER));
  const to = norm(less([shoulder[0], shoulder[1] + 0.3, shoulder[2]], tip));
  return pointing(s, [tip[0] + to[0] * FAR, tip[1] + to[1] * FAR, tip[2] + to[2] * FAR], [-to[0], -to[1], -to[2]], [0, -0.3, -1]);
}

/** An arm that would have to be longer than it is, or folded flat, comes near to that and no further, so that its elbow never snaps through. */
const LONG = Math.hypot(...less(ELBOW, SHOULDER)) / 100 + Math.hypot(...less(WRIST, ELBOW)) / 100;
function within(rig: Rig, s: number, { at, turn }: Hold): Hold {
  const from = rig.point("chest", mine(s, SHOULDER)), way = less(at, from), far = Math.hypot(...way);
  const [most, least] = [0.86 * LONG, 0.52 * LONG];
  const k = (far > most ? most + 0.12 * LONG * (1 - Math.exp((most - far) / (0.12 * LONG))) : far < least ? 0.3 * LONG + (least - 0.3 * LONG) * Math.exp((far - least) / (least - 0.3 * LONG)) : far) / far;
  return { at: [from[0] + way[0] * k, from[1] + way[1] * k, from[2] + way[2] * k], turn };
}

/** Where a hand wants to be. */
function holds(rig: Rig, s: number, b: Beat, act: string, t: number, { time, seed }: Moment, round: Round | null): Hold {
  const chair = turnOf(rig, "chair");
  /** Something held against her chair, which tips with it. */
  const carried = (at: Vec3, way: Vec3, palm: Vec3): Hold => { const { turn } = pointing(s, at, way, palm); return { at: rig.point("chair", at), turn: chair.clone().multiply(turn) }; };
  const wrist = mine(s, WRIST);
  let hand = carried([wrist[0], wrist[1] + 0.012 * drift(time, seed + s, 0.3), wrist[2]], POINTS(s), PALM(s));
  if (round) {
    const { at, up } = stabs(s, round);
    return stands(rig, s, [s * (0.5 + 0.8 * up), 0.005 + up, at + round.along]);
  }
  // Left alone, she knits at nothing: the needles meet before her heart, one after the other, and now and then she stops to listen.
  if (act === "idle") {
    const knits = smooth(-0.35, 0.45, drift(time, seed + 4, 0.16) + 0.1), beat = time * 6.4 + (s > 0 ? Math.PI : 0);
    hand = towards(hand, carried([s * (0.3 + 0.022 * Math.cos(beat)), 1.02 + 0.03 * Math.sin(beat), 0.42 + 0.018 * Math.sin(beat + 0.8)], [-s * 0.62, -0.02 + 0.09 * Math.sin(beat), 0.78], [0, -1, -0.1]), knits);
  }
  hand = towards(hand, carried([s * 0.4, 0.98, 0.3], [s * 0.05, -0.8, 0.5], [0, -0.5, -0.8]), b.gather);
  hand = towards(hand, pointing(s, [s * 0.66, 1.62, 0], [s * 0.36, 0.42, 0.84], [-s * 0.55, -0.7, 0.4]), b.held);
  hand = towards(hand, pointing(s, [s * 0.19, 1.24 - 0.02 * s, 0.93], [-s * 0.12, -0.12, 1], [-s * 0.4, -0.9, 0]), b.thrust);
  hand = towards(hand, carried([s * 0.72, 1.66, 0.34], [s * 0.55, 0.75, 0.35], [-s * 0.3, -0.2, 0.9]), b.flung);
  if (b.wild > 0) {
    const w = (n: number): number => Math.sin(t * (6.1 + n * 1.3) + n * 2.3 + s * 1.3);
    hand = towards(hand, carried([s * (0.52 + 0.13 * w(0)), 1.5 + 0.17 * w(1), 0.55 + 0.13 * w(2)], [s * (0.35 + 0.35 * w(3)), 0.25 + 0.4 * w(1.5), 0.85], [-s * 0.2, -0.85, 0.35]), b.wild);
  }
  hand = towards(hand, carried([s * 0.36, 1.32, 0.86], [s * 0.05, 0.1, 1], [0, -1, 0]), b.heave);
  hand = towards(hand, carried([s * 0.7, 0.98 - 0.05 * s, 0.4], [s * 0.2, -1, 0.05], [-s * 0.3, -0.2, -0.9]), b.limp);
  if (b.prop > 0) hand = towards(hand, stands(rig, s, [s * 0.86, 0.005, 0.82]), b.prop);
  if (b.climb > 0) hand = towards(hand, pointing(s, [s * 0.4, lerp(-1.35, 0.16, ease(-0.04, 0.24, t)), 0.3], [s * 0.12, 1, 0.12], [0, -0.1, 1]), b.climb);
  return hand;
}

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const told = moment.own as Told | undefined;
  const comes = act === "rock" || (act === "idle" && told?.comes === true);
  const round = comes ? roundOf(t, told) : null;
  const b = beatOf(act, t, moment, told);
  if (round) { const { yaw, tilt } = askew(round); rolls(rig, { lean: b.lean, up: hops(round), along: round.along, yaw, tilt }); }
  else {
    // As it goes over, the chair slews round, so that its seat does not hide her heart from whoever broke her; the heart itself stays in line.
    rolls(rig, { lean: b.lean, up: b.up, along: b.along, yaw: b.slews * (told?.slews ?? 1) });
    if (b.slews) { const chair = rig.moves[rig.at("chair")]!; chair.x -= rig.point("chair", [0, 1.39, 0.06])[0]; }
  }

  // As she comes undone her lap is wound off under her.
  const { undone } = b;
  rig.size("skein", 1 + 0.22 * undone, 1 - 0.55 * undone, 1 + 0.22 * undone).turn("skein", 0, 1.5 * undone, 0);
  rig.move("chest", 0, -0.22 * undone, 0.05 * undone).turn("chest", b.bow, b.twist, b.tips);
  // Her head hangs over to one side, and comes round to the other with a click.
  const hangs = 0.32 * smooth(-0.1, 0.1, drift(time, seed + 2, 0.13)) - 0.16;
  const calm = 1 - Math.min(1, b.thrust + 0.6 * b.wild);
  rig.turn("neck", -0.17 - 0.22 * b.lean * (1 - b.wild) + b.neck, -0.5 * b.twist, -0.4 * b.tips).turn("head", 0.1 + b.nod, -0.3 * b.twist + 0.06 * drift(time, seed + 5, 0.4) * calm, hangs * calm * (comes ? 0.6 : 1) + 1.6 * b.held * hangs);
  rig.turn("jaw", b.jaw, 0, 0);

  // Loose threads hang down from wherever her head is: they come late, and swing past.
  const pitch = (at: number): number => { const e = beatOf(act, at, { ...moment, t: at, time: time + at - t }, told && { ...told, rocked: told.rocked + (comes ? at - t : 0) }); return e.lean * 0.78 + e.bow + e.neck + e.nod; };
  const now = pitch(t), slow = swing(pitch, t, { hz: 1.5, damp: 0.3 }), later = swing(pitch, t, { hz: 1.05, damp: 0.26 });
  for (const n of ["-1", "1", "back"] as const) {
    const own = n === "back" ? 0.7 : 1;
    rig.turn(`hair${n}`, own * (0.3 * now - 1.05 * slow + 0.12) + 0.03 * drift(time, seed + n.length, 0.5), 0, -0.6 * hangs * calm - 0.7 * b.tips);
    rig.turn(`tail${n}`, own * 0.8 * (slow - later), 0, 0.05 * drift(time, seed + 3 + n.length, 0.45));
  }
  const beats = 1 + 0.05 * Math.max(0, Math.sin(time * 5.2)) ** 3 + 0.2 * Math.min(1, b.held + 0.5 * b.wild);
  rig.size("heart", beats).move("heart", 0, 0, 0.05 * b.open);
  for (const s of SIDES) rig.turn(`rib${s}`, 0, s * (0.62 * b.open + 0.02 * Math.sin(time * 1.9 + seed)), 0);

  for (const s of SIDES) {
    const hand = within(rig, s, holds(rig, s, b, act, t, moment, round));
    const planted = round ? 1 : Math.max(b.prop, b.climb);
    const raised = Math.max(b.held, b.flung, b.wild * 0.7);
    // Elbows hang behind and below at rest, stand out when her arms are up, and out and back when she props herself on her needles.
    const from = rig.point("chest", mine(s, SHOULDER));
    const pole = mix(rig.point("chair", [s * (0.6 + 0.6 * raised), lerp(0.55, 0.95, raised), lerp(-0.7, -0.1, raised)]), [from[0] + s * 1.5, from[1] + 0.1, from[2] - 1.2], planted);
    rig.reach(`arm${s}`, `fore${s}`, mine(s, WRIST), hand.at, pole);
    rig.turns[rig.at(`hand${s}`)]!.copy(turnOf(rig, `fore${s}`).invert().multiply(hand.turn));
    // The needles fan out about the heart, and close to one point as they thrust.
    const grip = round ? Math.sin(Math.PI * stabs(s, round).swing) ** 2 : 0;
    const fan = 0.02 + 0.3 * b.held - 0.09 * b.thrust + 0.2 * b.flung + 0.13 * b.wild + 0.1 * planted - 0.06 * grip;
    const busy = (1 - Math.min(1, b.held + b.thrust + planted + b.limp)) * (act === "idle" ? 1 : 0.6);
    for (let i = 0; i < 5; i++) {
      const plays = 0.075 * busy * Math.sin(time * 5.3 - i * 0.8 + s) + 0.16 * b.wild * Math.sin(t * (9 + i) + i * 1.9 + s);
      rig.turn(`digit${s}${i}`, plays + 0.12 * b.gather + 0.3 * grip - 0.1 * b.flung + 0.12 * b.limp, 0, s * (1.5 - i) * fan);
      rig.turn(`needle${s}${i}`, 0.5 * plays + 0.16 * grip + 0.1 * b.gather - 0.1 * b.held, 0, 0);
    }
  }
}
