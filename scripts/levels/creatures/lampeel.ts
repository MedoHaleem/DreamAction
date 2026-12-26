import { Matrix4, Quaternion, Vector3 } from "three";
// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { ACTS, CHEWS, jointOf, mixed, type Place, spineOf, type Stance, stanceAt, WHEN } from "../../../src/levels/foes/lampeel";
import type { Creature, Moment, Rig } from "../../arena/creatures/rig";
import { lerp, smooth } from "../../arena/creatures/rig";
import { effectsOf } from "./lampeel-effects";
import { bones, JOINT, LINE, LINK, parts, RIB, RIBS, START, TAIL, THIN, UP } from "./lampeel-shape";

/**
 * The Lamp Eel on its bones. They sit on the curve that `src/levels/foes/lampeel.ts` works out, so that rules and picture
 * never part; the body slides along it, out of the hole and back. What only the picture knows is worked out here: lumps
 * that run up its throat, the lamp that swings after the head, a fin that folds and bristles, and gills that breathe.
 */

/** Seconds in which one act leads over from the one before. */
const LEAD = 0.22;
/** Acts that begin where the one before them ends, or below the deck. */
const NEXT: ReadonlySet<string> = new Set(["rise", "under", "spit", "hammer"]);
/** Its stance `ago` seconds back. */
function stanceNow(act: string, t: number, { before, way }: Moment, ago = 0): Stance {
  const now = Math.max(0, t - ago);
  const own = stanceAt(act, now, way);
  if (!before || now >= LEAD || NEXT.has(act) || before.act === act || before.act === "under") return own;
  return mixed(stanceAt(before.act, before.t + now, way), own, smooth(0, act === "daze" || act === "stagger" || act === "flinch" ? 0.09 : LEAD, now));
}

const turnOf = ({ left, up, front }: Place): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(...left), new Vector3(...up), new Vector3(...front)));
const HOME = Array.from({ length: RIBS + 1 }, (_, i) => turnOf(LINE.at(i * RIB)).invert());
const TAIL_HOME = Array.from({ length: TAIL + 1 }, (_, i) => turnOf(LINE.at(START + i * LINK - UP)).invert());
/** How far each bone of the fin lies from the body's own, in the body's own directions. */
const ROOTS = Array.from({ length: RIBS + 1 }, (_, i) => {
  const [a, b] = [bones.find(({ name }) => name === `f${i}`)!.at, LINE.at(i * RIB).p];
  return new Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).applyQuaternion(HOME[i]!);
});

/** Lumps under its skin on their way up: metres down from its neck, and how thick. The embers come from below the river. */
function lumpsAt(act: string, t: number): readonly (readonly [down: number, thick: number])[] {
  if (act === "windup") return [0, 1, 2].map((i) => [lerp(3.4, 0.35 + i * 0.52, smooth(0.16 + i * 0.05, 0.66, t)), 0.2 + 0.04 * i] as const);
  if (act === "spit") return WHEN.spits.map((when, i) => {
    const from = i === 0 ? 0 : WHEN.spits[i - 1]!;
    // Each waits one place lower until the one before it is out.
    const [low, high] = [0.35 + i * 0.52 - Math.max(0, i - 1) * 0.52 * smooth(0, WHEN.spits[0], t), 0];
    return [lerp(i === 2 ? lerp(low, 0.87, 0.5) : low, high - 0.1, smooth(from, when, t)), (0.2 + 0.04 * i) * (1 - smooth(when - 0.03, when + 0.03, t))] as const;
  });
  // It swallows, and that goes down.
  if (act === "idle") return [[lerp(0, 2, smooth(3.6, 4.9, t % ACTS.idle.seconds)), 0.09 * smooth(3.55, 3.75, t % ACTS.idle.seconds) * (1 - smooth(4.5, 4.9, t % ACTS.idle.seconds))]];
  if (act === "daze") return [[lerp(1.6, -0.1, smooth(1.72, WHEN.daze.wakes + 0.06, t)), 0.16 * smooth(1.6, 1.8, t) * (1 - smooth(2.05, 2.16, t))]];
  return [];
}

const X = new Vector3(1, 0, 0);
const turnBy = ([nod, yaw, tip]: Stance["head"]): Quaternion =>
  new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw).multiply(new Quaternion().setFromAxisAngle(X, nod)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tip));
/** Where the lamp's hook is when it stands upright on the lifted jaws, in the head's own metres as modelled. */
const STANDS = new Vector3(0, 0.15, 1.12).add(new Vector3(...JOINT.head));

function settle(rig: Rig, act: string, t: number, moment: Moment): void {
  if (act === "under") {
    for (const { name, parent } of bones) if (parent === undefined) rig.size(name, 0.0001).move(name, 0, -4, 0);
    return;
  }
  const s = stanceNow(act, t, moment);
  const spine = spineOf(s);
  const { time } = moment;
  const lumps = lumpsAt(act, t);
  const thick = (down: number): number => 1 + 0.012 * Math.sin(time * 2.1 - down) + lumps.reduce((sum, [at, much]) => sum + much * Math.exp(-(((down - at) / 0.17) ** 2)), 0);
  for (let i = 0; i <= RIBS; i++) {
    const down = i * RIB;
    const place = spine.at(s.run + down);
    const [{ at }, k, frame] = [bones[i]!, thick(down), turnOf(place)];
    const turn = frame.clone().multiply(HOME[i]!);
    rig.move(`b${i}`, place.p[0] - at[0], place.p[1] - at[1], place.p[2] - at[2]).size(`b${i}`, k, 1, k);
    rig.turns[i]!.copy(turn);
    // The fin stands up from the neck downwards, one ray after the other, and shivers.
    const late = stanceNow(act, t, moment, 0.05 + (i / RIBS) * 0.14);
    const stands = Math.max(0.12, late.fin) + 0.05 * Math.sin(time * 5.2 - i * 0.9);
    const n = rig.at(`f${i}`);
    const root = ROOTS[i]!.clone().multiplyScalar(k).applyQuaternion(frame);
    const own = bones[n]!.at;
    rig.move(`f${i}`, place.p[0] + root.x - own[0], place.p[1] + root.y - own[1], place.p[2] + root.z - own[2]).size(`f${i}`, stands, 1, stands);
    rig.turns[n]!.copy(turn);
  }
  for (let i = 0; i <= TAIL; i++) {
    const name = `t${i}`;
    const n = rig.at(name);
    const place = spine.at(s.run + START + i * LINK);
    const { at } = bones[n]!;
    rig.move(name, place.p[0] - at[0], place.p[1] - at[1], place.p[2] - at[2]).size(name, (thick(START + i * LINK) * (i < 2 ? 0.96 : 1)) / THIN, 1, (thick(START + i * LINK) * (i < 2 ? 0.96 : 1)) / THIN);
    rig.turns[n]!.copy(turnOf(place).multiply(TAIL_HOME[i]!));
  }

  // The head, and halfway to it the fold of its nape.
  const held = act === "windup" ? smooth(0.42, 0.6, t) : act === "raise" ? smooth(0.5, 0.65, t) : 0;
  const joint = jointOf(s, spine);
  const turn = turnBy([s.head[0], s.head[1] + 0.02 * held * Math.sin(time * 52), s.head[2] + 0.015 * held * Math.sin(time * 61)]);
  for (const name of ["head", "nape"]) rig.move(name, joint[0] - JOINT.head[0], joint[1] - JOINT.head[1], joint[2] - JOINT.head[2]);
  rig.turns[rig.at("head")]!.copy(turn);
  rig.turns[rig.at("nape")]!.copy(turnOf(spine.at(s.run)).slerp(turn, 0.5));
  rig.turn("jaw", (s.jaw - 1) * 0.36 + 0.012 * Math.sin(time * 3.1));

  // The lamp has weight: it stays behind when the head sets off, and flies on when it stops.
  const [soon, late] = [jointOf(stanceNow(act, t, moment, 0.05)), jointOf(stanceNow(act, t, moment, 0.1))];
  const back = turn.clone().invert();
  const pull = new Vector3(...joint).sub(new Vector3(...soon)).sub(new Vector3(...soon).sub(new Vector3(...late))).divideScalar(0.05 ** 2).multiplyScalar(-0.0045).clampLength(0, 0.5).applyQuaternion(back);
  const loose = 0.35 + 0.65 * smooth(1, 1.6, s.jaw);
  const swings = act === "idle" ? 0.05 * Math.sin(time * 2.3) : 0.03 * Math.sin(time * 4.3);
  const lamp = rig.at("lamp");
  rig.turns[lamp]!.setFromAxisAngle(X, -Math.max(-0.4, Math.min(0.3, pull.z)) * loose + swings * 0.6).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.max(-0.4, Math.min(0.4, pull.x)) * loose + swings));
  if (act === "idle") for (const bite of CHEWS) {
    // Every bite sets the lantern swinging, once more to each side.
    const since = t - bite - 0.12;
    if (since > 0 && since < 1.4) rig.turns[lamp]!.multiply(new Quaternion().setFromAxisAngle(X, 0.16 * Math.sin(since * 9) * Math.exp(-since * 3)));
  }
  // Teeth that close further than its foot lift it.
  rig.move("lamp", 0, Math.max(0, 0.83 - s.jaw) * 0.16 * (1 - s.stand), 0);
  if (s.stand > 0) {
    // In the world it stands straight, whatever the head does.
    rig.turns[lamp]!.slerp(back, s.stand);
    const hook = new Vector3(...JOINT.lamp);
    // It comes out over the lower lip before it straightens up.
    const way = STANDS.clone().sub(hook).multiplyScalar(s.stand);
    rig.move("lamp", way.x, way.y, way.z + 0.1 * Math.sin(Math.PI * s.stand));
  }
  const burns = 1 + 0.07 * Math.sin(time * 23) + 0.05 * Math.sin(time * 37 + 1);
  const flame = Math.max(0, Math.min(1.2, s.flame));
  rig.size("flame", flame > 0.03 ? 1 : 0.8, Math.max(0.01, flame * burns), flame > 0.03 ? 1 : 0.8);

  const winces = act === "stagger" ? 1 - smooth(0.5, 0.8, t) : act === "flinch" ? 1 - smooth(0.12, 0.26, t) : act === "daze" ? smooth(0.05, 0.2, t) * (1 - smooth(1.95, 2.15, t)) : act === "hammer" ? smooth(0.06, 0.12, t) * (1 - smooth(0.3, 0.45, t)) : act === "death" ? smooth(0.3, 0.9, t) : 0;
  for (const [n, side] of (["left", "right"] as const).entries()) {
    rig.size(`eye ${side}`, 1, lerp(1 + 0.12 * held, act === "daze" && n ? 0.55 : 0.2, winces), 1);
    for (let i = 0; i < 3; i++) {
      // They open one after the other, from below.
      const open = Math.max(0.1, stanceNow(act, t, moment, 0.07 * i).gill + 0.1 * Math.sin(time * 2.6 - i * 0.7 - n * 0.4));
      rig.size(`gill ${side} ${i}`, 1, Math.min(1.3, 0.8 + 0.42 * open), 1);
      rig.turn(`flap ${side} ${i}`, 0, 0, (n ? -1 : 1) * Math.min(0.6, open * 0.5));
    }
  }
}

export const creature: Creature = {
  name: "lampeel", height: 3, shadow: 0.62, bones, parts, acts: ACTS, pose: settle,
  glow(act, t, moment) {
    const { flare, gill, flame } = stanceNow(act, t, moment);
    const { time } = moment;
    const flickers = 1 + 0.06 * Math.sin(time * 19) + 0.05 * Math.sin(time * 31 + 2) - (flare < 0.7 ? 0.25 * Math.max(0, Math.sin(time * 47)) * flare : 0);
    // Under the deck and on the way there nothing can be shot, so nothing calls for it.
    const met = act === "rise" ? smooth(1.2, 1.5, t) : act === "sink" ? 1 - smooth(0.4, 0.7, t) : 1;
    return {
      weak: Math.min(0.8, 0.5 + 0.2 * gill + 0.3 * flame + 0.05 * Math.sin(time * 3.4)) * lerp(0.35, 1, met), threat: Math.max(0, flare * flickers),
      gone: act === "death" ? smooth(1, ACTS.death.seconds - 0.05, t) : 0,
    };
  },
  // From the deck upwards: head and lamp go last.
  burns: [0, 3],
};
export const loose = /^f\d|lamp|flame|flap/;
export const effects = effectsOf();
