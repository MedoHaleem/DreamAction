import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { KEPT, SLEPT } from "../../../src/levels/meets/shuttered";
import { BARS, BREAKS, DEATH, GASP, RISE, STAGGER, STOMP } from "../../../src/levels/foes/sleeper";
import { LULLABY, POUNCE, SCISSOR, UNDER } from "../../../src/levels/foes/sleeper-under";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Bone, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { stride } from "./motion";
import { BED_BONES, UNDER_BONES } from "./shuttered-sleeper-skin";

/**
 * How the Kept Bed and what slept under it move, on the bones of the bodies in `shuttered-sleeper-skin.ts`. The bed is heavy and
 * late, and goes like somebody on crutches; what was under it jerks from pose to pose as if somebody moved it between two pictures.
 * Seconds are those of the rules, and in both scenes those of `src/levels/meets/shuttered.ts`.
 */

// ---------- Poses and keys ----------

type Pose<Name extends string> = Record<Name, readonly number[]>;
/** At that second it stands so; what a key does not name stays as the key before had it. A "hit" is run into at full speed. */
type Key<Name extends string> = readonly [second: number, pose: Partial<Pose<Name>>, how?: "hit"];
function play<Name extends string>(rest: Pose<Name>, keys: readonly Key<Name>[], t: number): Pose<Name> {
  let [from, to, began, ends, how]: [Pose<Name>, Pose<Name>, number, number, string | undefined] = [rest, rest, 0, 0, undefined];
  for (const [second, pose, hit] of keys) {
    [from, began] = [to, ends];
    [to, ends, how] = [{ ...to, ...pose }, second, hit];
    if (second > t) break;
  }
  const k = ends <= began || t >= ends ? 1 : (t - began) / (ends - began);
  const e = how === "hit" ? k * k : k * k * (3 - 2 * k);
  return Object.fromEntries((Object.keys(rest) as Name[]).map((name) => [name, rest[name].map((_, i) => lerp(from[name][i]!, to[name][i]!, e))])) as unknown as Pose<Name>;
}
/** The foot of somebody who walks: how far from where it stands, for a share of its round. */
function steps({ speed, way, trod = way }: Moment, long: number, lift: number, phase: number, goes: number): Vec3 {
  if (goes < 0.01) return [0, 0, 0];
  const fast = Math.hypot(speed.ahead, speed.left);
  const [ahead, left] = fast > 0.05 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const turn = trod / long + phase;
  const k = turn - Math.floor(turn);
  const along = goes * long * (k < 0.5 ? 0.25 - k : lerp(-0.25, 0.25, stride((k - 0.5) * 2).along));
  return [along * left, goes * (k < 0.5 ? 0 : lift * stride((k - 0.5) * 2).up), along * ahead];
}
const SIDES = [1, -1] as const;
const boneAt = (bones: readonly Bone[], name: string): Vec3 => bones.find((bone) => bone.name === name)!.at;
const place = new Matrix4();
/** Turns a bone so that in its creature's own metres it stands as `to` says, whatever carries it. */
function face(rig: Rig, bone: string, parent: string, to: Quaternion): void {
  const carried = new Quaternion().setFromRotationMatrix(rig.world(parent, place)).normalize();
  rig.turns[rig.at(bone)]!.copy(carried.invert().multiply(to));
}

// ---------- The bed ----------

type BedName = "at" | "lean" | "FL" | "FR" | "BL" | "BR" | "folded" | "swell" | "jaw" | "cloth" | "fan";
/** `swell` fills the sheet, `jaw` bends the bars aside, `cloth` blows the hangings forward and out, `fan` tips the headboard back. The four crutches in `folded`: 1 is hidden under the frame. */
const STANDS: Pose<BedName> = { at: [0, 0, 0], lean: [0, 0, 0], FL: [0, 0, 0], FR: [0, 0, 0], BL: [0, 0, 0], BR: [0, 0, 0], folded: [0, 0, 0, 0], swell: [0], jaw: [0], cloth: [0, 0], fan: [0] };
/** As a bed stands in a room: on the floor, its crutches folded up under it. */
const LOW: Partial<Pose<BedName>> = { at: [0, -1.02, 0], lean: [0, 0, 0], FL: [-0.45, 0.2, -0.75], FR: [0.45, 0.2, -0.75], BL: [-0.45, 0.2, 0.75], BR: [0.45, 0.2, 0.75], folded: [1, 1, 1, 1], swell: [0], jaw: [0], cloth: [0, 0], fan: [0] };
const [S1, S2, S3, S4] = KEPT.stilts;
export const BED_ACTS: Readonly<Record<string, Act & { keys: readonly Key<BedName>[] }>> = {
  idle: { seconds: 4, loops: true, keys: [] },
  walk: { seconds: 1.8, loops: true, keys: [] },
  rise: {
    seconds: RISE, loops: false,
    keys: [
      [0, LOW], [0.35, { at: [0, -1.06, 0], swell: [0.4] }], [0.6, { at: [0, -0.62, 0], lean: [0.02, 0, 0.13], swell: [1] }, "hit"], [0.85, { at: [0, -0.7, 0], lean: [0.05, 0, 0.09] }],
      [1.12, { at: [0, -0.3, 0], lean: [-0.09, 0, -0.12], cloth: [0.4, 0.5] }, "hit"], [1.35, { at: [0, -0.4, 0], lean: [-0.03, 0, -0.07] }],
      [1.75, { at: [0, 0.2, 0], lean: [-0.13, 0, 0.02], jaw: [0.7], swell: [1.2], FL: [0, 0, 0], FR: [0, 0, 0], BL: [0, 0, 0], BR: [0, 0, 0], folded: [0, 0, 0, 0] }], [2.05, { at: [0, -0.1, 0.1], lean: [0.07, 0, 0], jaw: [0.1], cloth: [0, 0] }, "hit"], [RISE, STANDS],
    ],
  },
  stagger: {
    seconds: STAGGER, loops: false,
    keys: [
      [0.22, { at: [0, 0.1, -0.35], lean: [-0.16, 0, 0.05] }], [0.6, { at: [0.1, -0.92, 0.1], lean: [0.2, 0.05, 0.12], jaw: [1], cloth: [-0.5, 0.4], FL: [0.35, 0, 0.35], FR: [-0.2, 0, 0.1] }, "hit"], [0.85, { at: [0.1, -0.84, 0.1], lean: [0.16, 0.05, 0.1], cloth: [0.1, 0] }],
      [2.2, { at: [0.08, -0.88, 0.1], lean: [0.18, 0.04, 0.09], jaw: [0.9] }], [2.65, { at: [0, -0.15, 0], lean: [-0.06, 0, -0.03], jaw: [0.3], FL: [0, 0, 0], FR: [0, 0, 0] }], [STAGGER, STANDS],
    ],
  },
  // One of its front crutches comes down before it.
  stomp: {
    seconds: STOMP.seconds, loops: false,
    keys: [
      [0.4, { at: [-0.25, 0.05, -0.25], lean: [-0.14, 0, -0.1], FL: [-0.1, 0.95, 0.35], cloth: [0.2, 0.2] }], [0.78, { at: [-0.25, 0.12, -0.3], lean: [-0.2, -0.05, -0.12], FL: [-0.35, 1.5, 0.75], swell: [0.7] }],
      [STOMP.lands, { at: [0, -0.3, 0.45], lean: [0.17, 0.04, 0.05], FL: [-0.85, 0, 1.05], cloth: [-0.8, 0.3], swell: [0] }, "hit"], [1.12, { at: [0, -0.22, 0.42], lean: [0.12, 0.04, 0.04], jaw: [0.6] }], [1.65, { cloth: [0, 0] }], [2, { at: [0, 0, 0.1], lean: [0.02, 0, 0], FL: [-0.3, 0.4, 0.4], jaw: [0.3] }], [STOMP.seconds, STANDS],
    ],
  },
  // It fills itself, draws, and shuts its bars on whoever came.
  gasp: {
    seconds: GASP.seconds, loops: false,
    keys: [
      [0.7, { at: [0, -0.2, -0.3], lean: [-0.12, 0, 0], swell: [-0.4], cloth: [0.3, 0] }], [GASP.draws, { at: [0, 0.15, -0.35], lean: [-0.24, 0, 0], jaw: [1], swell: [0.6], cloth: [-0.9, 0.2] }], [GASP.bites - 0.25, { at: [0, 0.28, -0.55], lean: [-0.31, 0, 0], jaw: [1.25], swell: [2], cloth: [-1.2, 0.35] }],
      [GASP.bites, { at: [0, -0.3, 0.85], lean: [0.27, 0, 0], jaw: [-0.12], swell: [0.2], cloth: [1.1, 0.4], FL: [0, 0, 0.5], FR: [0, 0, 0.5] }, "hit"], [3.4, { at: [0, -0.24, 0.75], lean: [0.2, 0, 0], jaw: [0.35] }], [3.95, { at: [0, -0.05, 0.25], lean: [0.05, 0, 0], jaw: [0.5], cloth: [0, 0] }], [GASP.seconds, STANDS],
    ],
  },
  // Four of the bars before its heart fly out.
  slats: {
    seconds: BARS.seconds, loops: false,
    keys: [
      [0.45, { at: [0, 0.05, -0.3], lean: [-0.17, 0, 0], jaw: [0.4], swell: [0.8] }], [0.85, { at: [0, 0.1, -0.45], lean: [-0.25, 0, 0], jaw: [0.7], swell: [1.5], cloth: [-0.4, 0.2], fan: [0.7] }], [BARS.throws, { at: [0, -0.1, 0.4], lean: [0.2, 0, 0], jaw: [0.2], swell: [0], cloth: [0.9, 0.3], fan: [0] }, "hit"],
      [1.3, { at: [0, -0.05, 0.3], lean: [0.13, 0, 0] }], [1.8, { at: [0, 0, 0.1], lean: [0.04, 0, 0], cloth: [0, 0] }], [BARS.seconds, STANDS],
    ],
  },
  // The whole bed leaps, and comes down on the grate that has held it.
  breaks: {
    seconds: BREAKS.seconds, loops: false,
    keys: [
      [0.3, { at: [0, -0.5, 0], lean: [0.05, 0, 0.12], swell: [2], jaw: [1] }], [BREAKS.leaps, { at: [0, -0.8, 0], lean: [0.1, 0, -0.06], cloth: [-0.4, 0.5] }], [1.25, { at: [0, 1.5, 0], lean: [-0.26, 0, 0.08], FL: [-0.2, 1.5, -0.5], FR: [0.2, 1.4, -0.5], BL: [-0.2, 1.7, 0.4], BR: [0.2, 1.6, 0.4], cloth: [0.2, 0.9] }],
      [BREAKS.crashes, { at: [0, -1.15, 0], lean: [0.05, 0, 0.03], FL: [0.7, 0, 0.3], FR: [-0.7, 0, 0.3], BL: [0.7, 0, -0.3], BR: [-0.7, 0, -0.3], swell: [-1], jaw: [1.4], cloth: [0, 1.4] }, "hit"],
      [2.5, { cloth: [0, 0.15], at: [0, -1.12, 0], lean: [0.2, 0, -0.12] }], [BREAKS.seconds, { at: [0, -1.1, 0.2], lean: [0.24, 0, -0.16] }],
    ],
  },
  // The first scene. A bed; then somebody sits up in it; then it gets up on its crutches, one at a time.
  "kept-wakes": {
    seconds: KEPT.ends, loops: false,
    keys: [
      [0, LOW], [KEPT.stops, { swell: [0] }], [KEPT.sits - 0.1, { swell: [-0.5] }], [KEPT.sits + 0.09, { swell: [2.6], cloth: [0.25, 0.15] }, "hit"], [S1 - 0.22, { swell: [1.9], cloth: [0, 0] }],
      [S1 - 0.1, { FR: [-0.5, 0.75, 0.4], folded: [1, 0, 1, 1] }], [S1, { FR: [-0.3, 0, 0.35], at: [0, -0.86, 0], lean: [-0.02, 0, -0.09] }, "hit"], [S2 - 0.12, { at: [0, -0.9, 0], FL: [0.5, 0.8, 0.4], folded: [0, 0, 1, 1] }],
      [S2, { FL: [0.3, 0, 0.35], at: [0, -0.62, 0], lean: [-0.15, 0, 0.05] }, "hit"], [S3 - 0.12, { at: [0, -0.68, 0], BL: [0.5, 0.7, -0.4], folded: [0, 0, 0, 1] }], [S3, { BL: [0.25, 0, -0.3], at: [0, -0.5, 0], lean: [-0.05, 0, 0.13], swell: [2.2] }, "hit"],
      [S4 - 0.12, { at: [0, -0.55, 0], BR: [-0.5, 0.7, -0.4], folded: [0, 0, 0, 0] }], [S4, { BR: [-0.25, 0, -0.3], at: [0, -0.42, 0], lean: [0.03, 0, -0.03] }, "hit"],
      [KEPT.stands + 0.2, { at: [0, 0.16, 0], lean: [-0.1, 0, 0.03], FL: [0, 0, 0], FR: [0, 0, 0], BL: [0, 0, 0], BR: [0, 0, 0], jaw: [0.2], cloth: [0.2, 0.15], swell: [1] }], [KEPT.opens, { at: [0, 0.12, -0.3], lean: [-0.24, 0, 0], jaw: [0.4], swell: [2.4], cloth: [-0.8, 0.2], fan: [0.35] }],
      [KEPT.screams + 0.05, { at: [0, -0.22, 0.55], lean: [0.2, 0, 0], jaw: [1.3], swell: [0.3], cloth: [1.3, 0.5], fan: [0] }, "hit"], [KEPT.calms, { at: [0, -0.16, 0.45], lean: [0.16, 0, 0.02], jaw: [1.15], cloth: [1.1, 0.4] }],
      [KEPT.calms + 0.6, { at: [0, -0.1, 0.1], lean: [0.02, 0, -0.03], jaw: [0.35], swell: [0.7], cloth: [0.1, 0.05] }], [KEPT.ends - 0.3, STANDS],
    ],
  },
};

const NAMES = { "1:1": "FL", "-1:1": "FR", "1:-1": "BL", "-1:-1": "BR" } as const;
const CORNERS = SIDES.flatMap((d) => SIDES.map((s) => {
  const id = `${s}:${d}` as const;
  const at = (bone: string): Vec3 => boneAt(BED_BONES, bone);
  return { s, d, name: NAMES[id], upper: `post${id}`, lower: `stilt${id}`, sole: `solestilt${id}`, drape: `drapepost${id}`, hip: at(`post${id}`), knee: at(`stilt${id}`), foot: at(`solestilt${id}`) };
}));
/** Half of the frame, across and along: whichever way it tips, no corner of it goes into the floor. */
const FRAME = { low: 1.05, across: 1.3, along: 1.9 } as const;

export function poseBed(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, speed } = moment;
  const p = play(STANDS, BED_ACTS[act]!.keys, t);
  const goes = act === "walk" ? smooth(0, 0.4, Math.hypot(speed.ahead, speed.left)) : 0;
  const still = act === "idle" || act === "walk" ? 1 : 0;
  const breath = Math.sin((time / 8) * Math.PI * 4 + seed);
  // It swings forward between its crutches, first on two of them, then on the other two.
  const swing = ((moment.trod ?? moment.way) / 1.9) * Math.PI * 2;
  const [bob, roll] = [goes * 0.07 * Math.cos(swing * 2), goes * 0.055 * Math.sin(swing)];
  // Before it wakes somebody sleeps in it, twelve breaths to the minute, and holds the last one.
  const asleep = act === "kept-wakes" ? 1 - smooth(KEPT.stops - 0.5, KEPT.stops, t) : 0;
  const cries = act === "kept-wakes" ? smooth(KEPT.screams, KEPT.screams + 0.1, t) * (1 - smooth(KEPT.calms - 0.4, KEPT.calms, t)) : 0;
  const shiver = (act === "stagger" && t > 0.7 && t < 2.2 ? 0.012 * Math.sin(time * 31) : 0) + cries * 0.014 * Math.sin(t * 67);
  const [x, y, z] = [p.lean[0]! + goes * 0.04 * Math.cos(swing), p.lean[1]!, p.lean[2]! + roll + shiver];
  const lies = 0.02 - FRAME.low + FRAME.along * Math.abs(Math.sin(x)) + FRAME.across * Math.abs(Math.sin(z));
  rig.move("bed", p.at[0]!, Math.max(lies, p.at[1]! + bob + still * 0.03 * breath), p.at[2]!).turn("bed", x, y, z);
  rig.turn("arch", -0.5 * p.fan[0]! + cries * 0.02 * Math.sin(t * 83));
  const full = p.swell[0]! + still * (0.35 + 0.35 * breath) + asleep * 0.9 * (0.5 - 0.5 * Math.cos((t - 0.4) * Math.PI * 0.8));
  rig.size("linen", 1 + 0.025 * full, Math.max(0.4, 1 + 0.24 * full), 1 + 0.01 * full);
  rig.size("heart", 1 + 0.035 * Math.max(0, Math.sin(time * 4.2 + seed)) ** 4 + 0.07 * cries);
  // The bars bend aside from the middle, like lips; with every strap that has gone they gape a little more.
  const broken = moment.broken?.length ?? 0;
  for (const s of SIDES) rig.turn(`bars${s}`, 0, s * (0.72 * p.jaw[0]! + 0.12 * broken), 0);
  CORNERS.forEach((c, i) => {
    const { s, name, upper, lower, sole, drape, hip, knee, foot } = c;
    const off = p[name];
    const hid = p.folded[["FL", "FR", "BL", "BR"].indexOf(name)]!;
    const step = steps(moment, 1.9, 0.42, name === "FL" || name === "BR" ? 0 : 0.5, goes);
    const now = rig.point("bed", hip);
    // Folded, its knees lie inwards; standing, they stand out, the further the lower it is.
    const out = (k: 0 | 2, most: number): number => now[k] + lerp((knee[k] - hip[k]) * 3, -hip[k] * most, hid);
    rig.reach(upper, lower, foot, [foot[0] + off[0]! + step[0], foot[1] + Math.max(0, off[1]!) + step[1], foot[2] + off[2]! + step[2]], [out(0, 2), now[1] + lerp((knee[1] - hip[1]) * 3 + Math.max(0, hip[1] - now[1]) * 5, 0.4, hid), out(2, 3)]);
    // Its soles stay flat on the floor.
    face(rig, sole, lower, new Quaternion());
    const wave = 0.05 * Math.sin(time * 1.7 + i * 1.6) + goes * 0.09 * Math.sin(swing + i);
    // What hangs, hangs: it goes against the lean of what carries it.
    rig.turn(drape, -p.lean[0]! * 0.8 - p.cloth[0]! * 0.32 + wave, 0, -p.lean[2]! * 0.8 + s * p.cloth[1]! * 0.4 + wave * 0.6);
  });
}

// ---------- What slept under it ----------

type UnderName = "at" | "lean" | "neck" | "head" | "armL" | "armR" | "legL" | "legR" | "ribs" | "blown" | "lifted";
/** Offsets of its hands and feet from where they stand; `ribs` is how full it is, `blown` the wind of its own going, `lifted` a hand that has left the floor. */
const CROUCH: Pose<UnderName> = { at: [0, 0, 0], lean: [0, 0, 0], neck: [0, 0, 0.45], head: [0, 0, 0], armL: [0, 0, 0], armR: [0, 0, 0], legL: [0, 0, 0], legR: [0, 0, 0], ribs: [0], blown: [0.1], lifted: [0, 0] };
/** Its head hangs aside, or it would hide the light behind it. Offsets of the left arm, and the same for the right one. */
const arms = (x: number, y: number, z: number): Partial<Pose<UnderName>> => ({ armL: [x, y, z], armR: [-x, y, z] });
const legs = (x: number, z: number, y = 0): Partial<Pose<UnderName>> => ({ legL: [x, y, z], legR: [-x, y, z] });
const LIES: Partial<Pose<UnderName>> = { at: [0, -0.94, 0.1], lean: [0.04, 0, 0.06], neck: [-0.55, 0.25, 0], head: [0, 0.2, 0.3], ...arms(0.4, 0, 0.3), ...legs(0.35, 0.1), ribs: [0.5] };
const [H1, H2] = SLEPT.lays;
const [C1, C2, C3] = SLEPT.cracks;
export const UNDER_ACTS: Readonly<Record<string, Act & { keys: readonly Key<UnderName>[] }>> = {
  "under-idle": { seconds: 2.4, loops: true, keys: [] },
  "under-walk": { seconds: 0.6, loops: true, keys: [] },
  "under-stagger": {
    seconds: UNDER.stagger, loops: false,
    keys: [
      [0.18, { at: [0, 0.15, -0.35], lean: [-0.25, 0, 0.1], neck: [-0.7, 0, 0], ...arms(0.35, 0.7, 0.3), lifted: [1, 1] }], [0.5, { at: [0.12, -0.91, -0.05], lean: [0.1, 0.1, 0.16], neck: [0.2, -0.2, 0], head: [0.4, 0, 0.3], ...arms(0.55, 0, 0.35), ribs: [1], lifted: [0, 0], blown: [0.7] }, "hit"],
      [0.7, { at: [0.12, -0.86, -0.05], neck: [0.05, -0.2, 0], blown: [0.1] }], [2, { at: [0.1, -0.9, -0.05], neck: [0.12, 0.25, 0], head: [0.3, 0.3, -0.2] }], [2.35, { at: [0, -0.2, 0], lean: [-0.05, 0, -0.04], neck: [-0.3, 0, 0], head: [0, 0, 0], ribs: [0.3] }], [UNDER.stagger, CROUCH],
    ],
  },
  // It unfolds out of what is left of the bed: first the limbs, then the back, last the head, which comes round to him.
  shows: {
    seconds: 1.4, loops: false,
    keys: [[0, LIES], [0.25, { ...arms(0.7, 0.6, 0.2), lifted: [1, 1] }], [0.42, { ...arms(0.3, 0, 0.1), lifted: [0, 0], at: [0, -0.9, 0] }, "hit"], [0.75, { at: [0, 0.12, 0], lean: [-0.14, 0, 0], neck: [0.35, -0.4, 0], head: [0.3, 0.8, 0.3], ...legs(0, 0), blown: [0.5] }], [1.05, { at: [0, -0.12, 0.05], lean: [0.05, 0, 0], neck: [-0.35, 0, 0], head: [-0.4, 0, 0.5], ribs: [1.2] }, "hit"], [1.4, CROUCH]],
  },
  pounce: {
    seconds: POUNCE.seconds, loops: false,
    keys: [
      [0.4, { at: [0, 0.18, -0.2], lean: [-0.28, 0, 0], neck: [-0.5, 0, 0], ribs: [1.3], ...arms(0.1, 0, 0.1) }], [POUNCE.dark, { at: [0, -0.4, 0.15], lean: [0.12, 0, 0], neck: [0.25, 0, 0], ribs: [0] }, "hit"],
      [1.05, { at: [0, -0.3, 0], lean: [0.05, 0, 0], neck: [-0.25, 0, 0], head: [-0.3, 0, 0], blown: [1] }], [POUNCE.light - 0.05, { blown: [1] }],
      [2.45, { at: [0, -0.85, -0.45], lean: [0.02, 0, 0], neck: [-0.5, 0, 0], head: [-0.25, 0, 0.35], ...arms(0.35, 0, 0.55), ...legs(0.15, -0.2), blown: [0.1], ribs: [0.8] }, "hit"], [POUNCE.lunges - 0.08, { at: [0, -0.98, -0.65], head: [-0.25, 0, -0.35] }],
      [3.14, { at: [0, 0.25, 0.2], lean: [-0.22, 0, 0], neck: [-0.3, 0, 0], head: [0, 0, 0], ...arms(-0.15, 1.35, 1.1), ...legs(0.05, -0.75, 0.25), lifted: [1, 1], blown: [1.3] }, "hit"], [POUNCE.arrives, { at: [0, -0.7, 0.35], lean: [0.16, 0, 0], neck: [0.1, 0, 0], ...arms(0.15, 0, 0.75), ...legs(0.1, -0.3), lifted: [0, 0] }, "hit"],
      [3.75, { at: [0, -0.62, 0.3], blown: [0.2], ribs: [1] }], [4.5, { at: [0, -0.35, 0.1], lean: [0.05, 0, 0], neck: [0, 0.3, 0] }], [POUNCE.seconds, CROUCH],
    ],
  },
  scissor: {
    seconds: SCISSOR.seconds, loops: false,
    keys: [
      [0.35, { at: [0, 0.12, -0.25], lean: [-0.2, 0, 0], neck: [-0.3, 0, 0], ...arms(0.75, 1.1, 0.1), lifted: [1, 1], ribs: [0.6] }], [0.62, { at: [0, 0.16, -0.32], lean: [-0.24, 0, 0], ...arms(0.95, 1.25, -0.1) }], [SCISSOR.sweeps, { at: [0, -0.2, 0.35], lean: [0.1, 0, 0], neck: [0.1, 0, 0], ...arms(-1.0, 0.75, 1.15), blown: [0.8] }, "hit"],
      [SCISSOR.marks, { ...arms(-1.05, 0.65, 1.0) }], [1.35, { at: [0, -0.1, -0.45], lean: [-0.08, -0.25, 0], armL: [0.1, 0, 0.1], armR: [-0.35, 1.3, -0.65], neck: [-0.35, 0.2, 0], lifted: [0, 1], blown: [0.1] }], [SCISSOR.thrusts - 0.12, { at: [0, -0.15, -0.6], armR: [-0.3, 1.35, -0.85] }],
      [SCISSOR.thrusts, { at: [0, -0.35, 1.25], lean: [0.12, 0.3, 0], armR: [0.55, 1.0, 2.9], armL: [0.1, 0, 0.9], ...legs(0, 0.55), neck: [0.05, -0.2, 0], blown: [1.2] }, "hit"], [2.15, { at: [0, -0.4, 1.1], blown: [0.2], ribs: [1] }], [2.6, { at: [0, -0.1, 0.35], lean: [0, 0, 0], armR: [0, 0.35, 0.5], armL: [0, 0, 0.3], ...legs(0, 0.2) }], [SCISSOR.seconds, CROUCH],
    ],
  },
  // It stands up on its hind limbs, and all its ribs open on the light.
  lullaby: {
    seconds: LULLABY.seconds, loops: false,
    keys: [
      [0.3, { at: [0, -0.3, -0.1], lean: [0.08, 0, 0], neck: [0.3, 0, 0] }], [0.85, { at: [0, 0.22, -0.1], lean: [-0.62, 0, 0], neck: [0.5, 0, 0], head: [0.4, 0, 0.25], ...arms(0.35, 1.35, 0.1), lifted: [1, 1], ribs: [1.6] }], [LULLABY.sings - 0.05, { at: [0, 0.27, -0.14], lean: [-0.68, 0, 0], head: [0.4, 0, -0.25] }],
      [LULLABY.sings + 0.08, { neck: [-0.35, 0, 0], head: [-0.5, 0, 0], ...arms(0.75, 1.55, 0.1), ribs: [2.2], blown: [-0.8] }, "hit"], [2, { at: [0, 0.2, -0.1], neck: [-0.2, 0, 0], blown: [0] }], [2.4, { at: [0, -0.35, 0.05], lean: [0.08, 0, 0], ...arms(0.1, 0, 0.1), lifted: [0, 0], ribs: [0.5] }, "hit"], [LULLABY.seconds, CROUCH],
    ],
  },
  // It lies down as somebody does who may sleep at last, its arms about the lantern.
  death: {
    seconds: DEATH, loops: false,
    keys: [
      [0.3, { at: [0, 0.2, -0.3], lean: [-0.35, 0, 0], neck: [-0.7, 0, 0], ...arms(0.5, 1.1, 0.2), lifted: [1, 1], ribs: [2] }], [0.95, { at: [0, -0.92, -0.1], lean: [0.05, 0, 0.1], ...arms(0.3, 0, 0.4), lifted: [0, 0], neck: [0.1, 0.2, 0] }, "hit"], [1.2, { at: [0, -0.84, -0.1] }],
      [2.2, { at: [0.05, -0.97, 0], lean: [0, 0, 0.08], neck: [-0.2, 0.7, 0], head: [-0.4, 0.5, 0.4], armL: [-0.35, 0, 0.1], armR: [0.45, 0, 0], ribs: [0.4] }], [DEATH, { at: [0.05, -0.99, 0] }],
    ],
  },
  // The second scene. Two hands under a wreck; then nothing, in the dark; then a face beside his own.
  "under-wakes": {
    seconds: SLEPT.ends, loops: false,
    keys: [
      [0, { ...LIES, at: [0, -0.96, -0.95], neck: [-0.35, 0, 0], ...arms(-0.3, 0, -1.1), ...legs(0.35, -0.7), ribs: [0] }], [SLEPT.hands, {}], [H1 - 0.3, { armR: [0.1, 0.25, 0.1], lifted: [0, 1] }], [H1 - 0.12, { armR: [0.15, 0.32, 0.4] }], [H1, { armR: [0.15, 0, 0.5], lifted: [0, 0] }, "hit"],
      [H2 - 0.35, { armL: [-0.1, 0.25, 0], lifted: [1, 0] }], [H2 - 0.1, { armL: [-0.2, 0.32, 0.5] }], [H2, { armL: [-0.2, 0, 0.58], lifted: [0, 0] }, "hit"], [SLEPT.pulls, { ribs: [1] }],
      [SLEPT.pulls + 0.2, { at: [0, -0.92, 0.35], neck: [-0.75, -0.3, 0], head: [0, 0, 0.9] }, "hit"], [SLEPT.him - 0.05, { at: [0, -0.86, 0.6], neck: [-0.95, 0, 0], head: [0, 0, 1.4] }],
      // Now it stands behind him, and bends down.
      [SLEPT.out + 0.25, { ...CROUCH, at: [0, 0.2, -0.1], lean: [-0.12, 0, 0], neck: [-0.55, 0, 0], head: [0, 0, 0], ...arms(0.25, 0, 0.35) }], [SLEPT.leans, {}], [SLEPT.face - 0.15, { at: [0, 0.12, 0.12], neck: [-0.3, -0.12, 0], head: [0, 0.1, 0.5], ribs: [0.8] }], [SLEPT.face, {}],
      [C1, {}], [C1 + 0.07, { head: [0.1, 0, 1.3], ribs: [1] }, "hit"], [C2, {}], [C2 + 0.07, { head: [-0.1, 0, 2.2] }, "hit"], [C3, {}], [C3 + 0.07, { head: [0, 0, 3.3], neck: [-0.4, 0, 0] }, "hit"], [SLEPT.lunges - 0.06, { at: [0, 0.14, -0.05] }], [SLEPT.lunges + 0.12, { at: [0, 0, 0.75], neck: [-0.55, 0, 0] }, "hit"],
      [SLEPT.rears, { at: [0, 0.1, -0.1], lean: [-0.45, 0, 0], neck: [0.5, 0, 0], head: [0.4, 0, 0.25], ...arms(0.35, 1.2, 0.1), ...legs(0, 0), lifted: [1, 1], ribs: [1.6] }], [SLEPT.shrieks - 0.04, { at: [0, 0.27, -0.16], lean: [-0.66, 0, 0], ...arms(0.3, 1.4, 0) }],
      [SLEPT.shrieks + 0.06, { neck: [0.3, 0, 0], head: [0.15, 0, 0.1], ...arms(0.85, 1.6, 0.1), ribs: [2.4], blown: [-0.8] }, "hit"], [SLEPT.falls - 0.25, { neck: [0.35, 0, 0], head: [0.1, 0, -0.5] }],
      [SLEPT.falls, { at: [0, -0.4, 0.1], lean: [0.1, 0, 0], neck: [-0.1, 0, 0], head: [0, 0, 0], ...arms(0.12, 0, 0.15), lifted: [0, 0], ribs: [0.5], blown: [0.8] }, "hit"], [SLEPT.falls + 0.7, CROUCH],
    ],
  },
};

const LIMBS = SIDES.flatMap((s) => (["arm", "leg"] as const).map((kind) => {
  const name = `${kind}${s}`;
  const at = (bone: string): Vec3 => boneAt(UNDER_BONES, bone);
  return { s, fore: kind === "arm", pose: `${kind}${s > 0 ? "L" : "R"}` as "armL", upper: name, lower: `splint${name}`, paw: `digits${name}`, hip: at(name), joint: at(`splint${name}`), end: at(`digits${name}`) };
}));
/** Where a picture of it is held: ten to the second, as in a film made by hand. Its feet and its blows are exact. */
const jerks = (t: number): number => Math.floor(t * 10 + 0.5) / 10;
/** The way its hand and its toes go on from the last joint. */
const HAND = new Vector3(0, -0.45, 0.25).normalize();
/** The outermost places of its head. */
const SKULL: readonly Vec3[] = [[0, 0.5, 1.5], [0, 0.55, 1.28], [0.22, 0.7, 1.45], [-0.22, 0.7, 1.45], [0, 0.95, 1.74], [0, 1.45, 1.7]];

export function poseUnder(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, speed } = moment;
  const p = play(CROUCH, UNDER_ACTS[act]!.keys, t);
  const held = jerks(time);
  const runs = act === "pounce" && t > POUNCE.dark + 0.1 && t < POUNCE.light ? 1 : 0;
  const goes = act === "under-walk" ? smooth(0, 0.6, Math.hypot(speed.ahead, speed.left)) : runs;
  const still = act === "under-idle" || act === "under-walk" ? 1 : 0;
  const swing = ((moment.trod ?? moment.way) / 2.3) * Math.PI * 2;
  const cries = act === "under-wakes" ? smooth(SLEPT.shrieks, SLEPT.shrieks + 0.1, t) * (1 - smooth(SLEPT.falls - 0.3, SLEPT.falls, t)) : 0;
  // A twitch now and then, of the head alone.
  const twitch = still * (Math.sin(held * 2.3 + seed) > 0.72 ? 1 : 0) * Math.sin(held * 41) + cries * Math.sin(t * 71) * 0.4;
  const [x, y, z] = [p.lean[0]! + goes * 0.05 * Math.sin(swing * 2), p.lean[1]! + goes * 0.09 * Math.sin(swing), p.lean[2]! + still * 0.03 * Math.sin(held * 1.6)];
  rig.move("under", p.at[0]!, p.at[1]! + goes * 0.07 * Math.cos(swing * 2) + still * 0.025 * Math.sin(held * 2.1), p.at[2]!).turn("under", x, y, z);
  const full = p.ribs[0]! + still * (0.3 + 0.3 * Math.sin(held * 2.1)) + cries * 0.15 * Math.sin(t * 59);
  rig.size("bellows", 1 + 0.065 * full, 1 + 0.03 * full, 1);
  // Its head keeps to the height of his, however its back goes.
  rig.turn("throat", p.neck[0]! - x * 0.6 + still * 0.05 * Math.sin(held * 1.9), p.neck[1]! + still * 0.16 * Math.sin(held * 0.9 + seed) + goes * 0.08 * Math.sin(swing), p.neck[2]! + still * 0.05 * Math.sin(held * 0.6 + seed));
  rig.turn("mask", p.head[0]! + 0.12 * twitch, p.head[1]!, p.head[2]! + still * 0.18 * Math.sin(held * 0.7 + seed) + 0.35 * twitch);
  // However low it lies, its head lies on the floor and not in it.
  for (let round = 0; round < 20; round++) {
    if (Math.min(...SKULL.map((at) => rig.point("mask", at)[1])) > 0.03) break;
    rig.turns[rig.at("throat")]!.premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.1));
  }
  const up = smooth(0.3, 0.7, -p.lean[0]!);
  for (const { s, fore, pose, upper, lower, paw, hip, joint, end } of LIMBS) {
    // Reared up, it stands on haunches that have turned out from under it.
    if (!fore) rig.turn(`haunch${s}`, 0.7 * up, 0, -s * 0.5 * up);
    const step = steps(moment, 2.3, fore ? 0.45 : 0.5, fore ? (s > 0 ? 0 : 0.5) : s > 0 ? 0.55 : 0.05, goes);
    const off = p[pose];
    const now = rig.point(fore ? "under" : `haunch${s}`, hip);
    const low = Math.max(0, hip[1] - now[1]);
    const free = fore ? p.lifted[s > 0 ? 0 : 1]! : 0;
    const goal: Vec3 = [end[0] + off[0]! + step[0], end[1] + Math.max(0, off[1]!) + step[1], end[2] + off[2]! + step[2]];
    // The lower it lies, the higher its elbows stand beside it, like those of a spider.
    rig.reach(upper, lower, end, goal, [now[0] + (joint[0] - hip[0]) * 3, now[1] + (joint[1] - hip[1]) * (3 - 2 * free) + low * 4 + free * 1.2, now[2] + (joint[2] - hip[2]) * 3 + free * 0.4]);
    // On the floor the hand lies flat; lifted, it goes on from the arm, its fingers ahead.
    const own = new Quaternion().setFromRotationMatrix(rig.world(lower, place)).normalize();
    const along = new Vector3(end[0] - joint[0], end[1] - joint[1], end[2] - joint[2]).normalize().applyQuaternion(own);
    face(rig, paw, lower, new Quaternion().slerp(new Quaternion().setFromUnitVectors(HAND, along), free).multiply(new Quaternion().setFromEuler(new Euler(Math.min(0.7, step[1] * 1.3), 0, 0))));
  }
  // The lantern hangs, and swings after it has moved.
  const swingBy = 0.09 * Math.sin(held * 3.1) + goes * 0.25 * Math.sin(swing * 2) + cries * 0.12 * Math.sin(t * 23);
  face(rig, "lamp", "under", new Quaternion().setFromEuler(new Euler(swingBy - p.blown[0]! * 0.35, 0, 0.08 * Math.sin(held * 2.3))));
  rig.turn("tails", -(p.blown[0]! + goes * 0.5) * 0.7 - x * 0.7 + 0.12 * Math.sin(held * (2.4 + goes * 3)), 0, 0.1 * Math.sin(held * 1.7));
}
