import { Quaternion, Vector3 } from "three";
import { type Nested, sizeOf, type Size } from "../../../src/levels/foes/nestdoll";
import { BEATS, footOf, HOP_LONG, stanceOf, STEP_LONG } from "../../../src/levels/foes/nestdoll-stance";
import type { Foe, World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Creature, type Glow, type Rig, smooth } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { ease, flow } from "./motion";
import { BONES, parts, rimOf, SHARDS } from "./nestdoll-shape";
export { effects } from "./nestdoll-effects";

/** The Nesting Doll: its body and how it moves. One body for all three sizes. How it tips and hops its rules know as well: `nestdoll-stance.ts`. */

/** What a doll in a fight tells its body. */
interface Told {
  size: Size;
  scale: number;
  /** Metres it has gone, by its own size. */
  way: number;
  clock: number;
  look: number;
}
export function tells(foe: Foe, _w: World, k: number): Told {
  const own = foe.own as Nested;
  const { scale } = sizeOf(foe);
  return { size: own.size, scale, way: (own.trod - (1 - k) * own.trodden) / scale, clock: own.age, look: own.look };
}

const DEATH = { opens: 0.42, breaks: 1.35, lasts: 3 } as const;
const act = (seconds: number, loops = false): Act => ({ seconds, loops });
const acts: Record<string, Act> = {
  idle: act(5.8, true), stand: act(3, true), rock: act((2 * STEP_LONG) / 1.5, true), glide: act((2 * Math.PI) / 6.4, true), hop: act((2 * HOP_LONG) / 1.5, true), roll: act(3, true),
  rise: act(BEATS.rise), out: act(BEATS.out.lasts), dazed: act(BEATS.dazed), flinch: act(BEATS.flinch), stagger: act(BEATS.stagger),
  windup: act(BEATS.windup), slam: act(BEATS.slam.lasts), rest: act(BEATS.rest),
  gape: act(BEATS.gape), snap: act(BEATS.snap.lasts), settle: act(BEATS.settle),
  crouch: act(BEATS.crouch), leap: act(BEATS.leap.lasts), sprawl: act(BEATS.sprawl),
  death: act(DEATH.lasts),
};

const [UP, AHEAD, ASIDE] = [new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)];
const about = (axis: Vector3, by: number): Quaternion => new Quaternion().setFromAxisAngle(axis, by);

const RIMS = new Map((["low", "head"] as const).flatMap((half) => SHARDS.map((shard): [string, Vec3[]] => [`${half}-${shard}`, rimOf(half, shard)])));
/** Lifts a bone, or lets it down, until the lowest of these pieces touches the floor; `share` of the way. */
function toFloor(rig: Rig, bone: string, pieces: readonly string[], scale: number, held: Quaternion, up = 0, share = 1): void {
  let low = Infinity;
  for (const piece of pieces) for (const p of RIMS.get(piece)!) low = Math.min(low, rig.point(piece, p)[1]);
  const off = new Vector3(0, (up - low / scale) * share, 0).applyQuaternion(held.clone().invert());
  rig.moves[rig.at(bone)]!.add(off);
}

/** Its halves come apart and roll to either side; they lie there for a while, and then the old wood breaks up along its cracks. */
function fallsApart(rig: Rig, t: number, seed: number, scale: number): void {
  const side = seed % 2 === 0 ? 1 : -1;
  const fly = ease(0, DEATH.opens, t);
  const bounce = Math.exp(-5 * Math.max(0, t - DEATH.opens)) * Math.sin(Math.max(0, t - DEATH.opens) * 15);
  // The upper half is thrown off behind it, and lies on the back of its head.
  const lid = about(UP, side * 0.7 * fly).multiply(about(ASIDE, -1.85 * fly + 0.2 * bounce));
  rig.turns[rig.at("lid")]!.copy(lid);
  rig.moves[rig.at("lid")]!.set(-side * 0.5 * fly, 0, -0.62 * fly);
  const heads = SHARDS.map((shard) => `head-${shard}`);
  toFloor(rig, "lid", heads, scale, new Quaternion(), 0.75 * Math.sin(Math.PI * Math.min(1, t / DEATH.opens)), smooth(0, 0.1, t));
  // The lower half goes over the other way, a moment later.
  const tips = flow([[0.06, 0], [0.34, 0.35], [0.56, 1.25], [0.68, 1.12], [0.82, 1.22], [1, 1.19]], t);
  const low = about(UP, -side * 0.5 * smooth(0.1, 0.6, t)).multiply(about(AHEAD, -side * tips));
  rig.turns[rig.at("low")]!.copy(low);
  rig.moves[rig.at("low")]!.set(side * 0.42 * smooth(0.1, 0.56, t), 0, 0.12 * smooth(0.1, 0.56, t));
  toFloor(rig, "low", SHARDS.map((shard) => `low-${shard}`), scale, new Quaternion());
  const breaks = t - DEATH.breaks;
  if (breaks <= 0) return;
  for (const [half, turn] of [["low", low], ["head", lid]] as const) SHARDS.forEach((shard, i) => {
    const bone = `${half}-${shard}`;
    const since = Math.max(0, breaks - i * 0.11 - (half === "head" ? 0.16 : 0));
    const falls = smooth(0, 0.42, since);
    const way = [[0, 1], [1, -0.4], [-1, -0.4]][i]!;
    // Each leans out of the ring it stood in, and slides a little way off.
    rig.turns[rig.at(bone)]!.copy(about(new Vector3(way[1], 0, -way[0]!).normalize(), falls * (0.34 + 0.16 * i)));
    rig.moves[rig.at(bone)]!.set(way[0]! * 0.13 * falls, 0, way[1]! * 0.13 * falls);
    toFloor(rig, bone, [bone], scale, turn, 0, falls);
  });
}

const body: Creature = {
  name: "nestdoll", height: 2, shadow: 0.5, bones: BONES, parts, acts,
  pose(rig, name, t, moment) {
    const told = moment.own as Told | undefined;
    const scale = told?.scale ?? 1;
    if (name === "death") {
      rig.size("root", scale);
      rig.size("throat", 1e-3);
      rig.size("core", 1e-3);
      return fallsApart(rig, t, moment.seed, scale);
    }
    const stance = stanceOf(name, t, { way: told?.way ?? moment.way, clock: told?.clock ?? moment.time, seed: moment.seed });
    const { tip, to, up, along } = footOf(stance);
    const wide = (scale * stance.grown) / Math.sqrt(stance.tall);
    rig.size("root", wide, scale * stance.grown * stance.tall, wide);
    rig.turns[rig.at("root")]!.copy(about(new Vector3(Math.cos(to), 0, -Math.sin(to)), tip)).multiply(about(UP, stance.spin));
    rig.move("root", (stance.left + Math.sin(to) * along) * scale, (stance.up + up) * scale, (stance.forth + Math.cos(to) * along) * scale);
    rig.turn("lid", -stance.gape);
    rig.turn("head", 0, stance.twist + (told?.look ?? 0));
    if (told?.size === 2) rig.size("peeps", 1e-3);
    const hot = threatOf(name, t);
    // The next one in there looks out as well.
    for (const ember of ["throat", "eyes"]) rig.size(ember, hot > 0.02 ? 1 : 1e-3);
  },
  glow(name, t, moment): Glow {
    const gone = name === "death" ? smooth(DEATH.breaks + 0.45, DEATH.lasts, t) : 0;
    const flicker = 0.06 * Math.sin(moment.time * 7 + moment.seed);
    const weak = name === "stand" ? 0.75 : name === "dazed" ? 1.7 + 0.35 * Math.sin(t * 9) : /^(windup|gape|crouch|rest|settle|sprawl|stagger)$/.test(name) ? 1.45 : name === "death" ? 1.2 * (1 - smooth(0.1, 0.6, t)) : 1.05;
    return { weak: weak + flicker, threat: threatOf(name, t), gone };
  },
  blend: (name, before) => (name === "roll" || before === "roll" ? 0.3 : name === "out" ? 0.02 : /^(slam|snap|leap|death)$/.test(name) ? 0.05 : /^(flinch|stagger|dazed)$/.test(name) ? 0.09 : /^(idle|rock|glide|hop)$/.test(name) ? 0.24 : 0.16),
};
/** What lies at the bottom of it glows through its teeth before it strikes. */
function threatOf(name: string, t: number): number {
  switch (name) {
    case "windup": return 1.7 * smooth(0.25, 0.85, t);
    case "slam": return 1.8 * (1 - smooth(BEATS.slam.hits, BEATS.slam.lasts, t));
    case "gape": return 1.7 * smooth(0.18, 0.6, t);
    case "snap": return 1.9 * (1 - smooth(BEATS.snap.hits, BEATS.snap.hits + 0.1, t));
    case "crouch": return 1.7 * smooth(0.2, 0.6, t);
    case "leap": return 1.7 * (1 - smooth(0.3, BEATS.leap.lasts, t));
    default: return 0;
  }
}

export const creature: Creature = finished(body, { crease: 16, melt: 0, hollow: 0.55, around: 0.3, wear: 0.24, grain: 0.1, ground: 0.3, rim: 0.16 });
