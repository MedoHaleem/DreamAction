import { KINDS } from "../../../src/arena/kinds";
import { type Attack, ATTACKS, BOSS, type Lane, slumpAt } from "../../../src/arena/marionette-acts";
import { beside, type Brush, held, smooth, type Spot, type V } from "./brush";
import { drop } from "./drop";
import { attackShines, laneShine, nooseShine, riseShine, type Shine, slackShine } from "./lights";
import { forearmAt } from "./joints";
import { CLEAR, drift, gatherTo, type Storm } from "./storm";
import type { BossScene } from "./effects";
import { hand, reachOf } from "./hand";
import { BEATS, openAt, rise, slack, SNAPPED, snapped } from "./moods";
import { needles } from "./needles";
import { LOOSE, missed, snare } from "./snare";
import { sweep } from "./sweep";
import { whirl, wound } from "./whirl";

/** What the rules forget but the picture still needs for a moment: a noose that missed, an attack that was broken off, and where it fell. */
export interface Memory {
  clock: number;
  flying: Spot | null;
  /** The attack and the rows of strings as they were last. */
  was: Going | null;
  cut: (Going & { since: number }) | null;
  loose: { from: Spot; since: number } | null;
  last: Spot | null;
  fell: number | null;
  storm: Storm;
}
interface Going {
  attack: Attack | null;
  at: number;
  spot: Spot;
  target: { x: number; z: number };
  reach: number;
  lanes: Lane[];
}
/** Seconds that a broken-off attack takes to dry up. */
export const DRIES = 0.3;
export const remember = (): Memory => ({ clock: 0, was: null, cut: null, flying: null, loose: null, last: null, fell: null, storm: CLEAR });

function recall(memory: Memory, { boss, block, at, clock }: BossScene): void {
  const { snare: noose } = boss;
  // Another fight has begun.
  if (clock < memory.clock) Object.assign(memory, remember());
  memory.clock = clock;
  const attack = block?.attack ?? null;
  const { was } = memory;
  const broken = was && ((was.attack && was.attack !== attack && was.at < ATTACKS[was.attack].seconds - 0.1) || (was.lanes.length > 0 && !boss.lanes.length && was.lanes.at(-1)!.t < ATTACKS.strings.falls + 0.2));
  if (broken) memory.cut = { ...was, since: clock };
  if (memory.cut && clock - memory.cut.since > DRIES) memory.cut = null;
  memory.was = block ? { attack, at: block.at ?? 0, spot: { ...at, heading: block.heading }, target: { ...boss.target }, reach: boss.reach, lanes: boss.lanes.map((lane) => ({ ...lane })) } : null;
  if (memory.flying && !noose) memory.loose = { from: memory.flying, since: clock };
  memory.flying = noose && !noose.caught ? { x: noose.x, z: noose.z, heading: noose.heading } : null;
  if (memory.loose && (noose || clock - memory.loose.since > LOOSE)) memory.loose = null;
  if (block) [memory.last, memory.fell] = [{ ...at, heading: block.heading }, null];
  else if (memory.last) memory.fell ??= clock;
}

/** Where the arm ends that the hand has flown from: its string comes out there. */
const stump = (spot: Spot, at: number, other = false): V => {
  const [left, up, ahead] = forearmAt(at);
  return beside(spot, ahead, other ? -left : left, up);
};
function strike(to: Brush, { attack, at, spot, target, reach }: Omit<Going, "lanes">, eye: V, left = false): void {
  if (attack === "sweep") sweep(to, spot, at);
  if (attack === "drop") drop(to, spot, target, at, eye);
  if (attack === "whirl") whirl(to, spot, at);
  if (attack === "hand") hand(to, spot, at, reach, stump(spot, at, left));
}

/** How far to the right of him the camera stands: he looks as it does. */
const SHOULDER = 0.62;
export function facing({ hero, eye }: Pick<BossScene, "hero" | "eye">): number {
  const [dx, dz] = [hero.x - eye[0], hero.z - eye[2]];
  return Math.atan2(dx, dz) - Math.asin(Math.min(1, SHOULDER / Math.max(SHOULDER, Math.hypot(dx, dz))));
}

/** The storm above it, one picture on. A blow makes it flare. */
export function brew({ boss, block, dt }: BossScene, memory: Memory): Storm {
  const { attack = null, at = 0, mood, t } = block ?? {};
  const since = attack === "drop" ? at - ATTACKS.drop.lands : attack === "sweep" ? at - ATTACKS.sweep.blow[0] : attack === "whirl" ? at - ATTACKS.whirl.spins[0] : -1;
  const lanes = boss.lanes.some((lane) => lane.t >= ATTACKS.strings.falls && lane.t < ATTACKS.strings.falls + 0.08);
  // It comes out of the red storm of midnight, and its own turns violet as it lands.
  const blow = mood === "rise" ? 1 - smooth(1.9, 2.5, t!) : lanes ? 0.85 : since >= 0 && since < 0.1 ? 0.7 : mood === "stagger" && block!.rests === BOSS.slack.snap && t! < 0.15 ? 1 : 0;
  const goal = block ? gatherTo({ phase: boss.phase, rises: mood === "rise" ? t! : null, slack: mood === "stagger" }) : 0;
  return (memory.storm = drift(memory.storm, goal, blow, boss.phase, dt));
}

/** Every light of this moment. */
export function shines({ boss, block, at: { x, z }, hero, k, clock }: BossScene): Shine[] {
  const all = boss.lanes.map(laneShine);
  const { snare: noose } = boss;
  if (noose && !noose.caught) all.push(nooseShine({ x: noose.was.x + (noose.x - noose.was.x) * k, z: noose.was.z + (noose.z - noose.was.z) * k }, false, clock));
  if (hero.tangled > 0) all.push(nooseShine(hero, true, clock));
  if (!block) return all;
  const { attack, at = 0, mood, t } = block;
  const spot: Spot = { x, z, heading: block.heading };
  if (mood === "rise") all.push(riseShine(spot, t, KINDS.marionette.rise));
  if (mood === "stagger") all.push(slackShine(spot, openAt(slumpAt(block)), (t * BEATS) % 1));
  if (attack) all.push(...attackShines(attack, spot, at, boss.target, boss.reach));
  return all;
}
/** How much of the lamps' light the storm takes. */
export const dimmed = ({ much }: Storm): number => 0.5 * held(much) ** 1.3;

/** Lays every stroke of this moment. */
export function paint(to: Brush, scene: BossScene, memory: Memory): void {
  recall(memory, scene);
  const { boss, block, at: { x, z }, hero, palm, k, clock } = scene;
  const eye: V = [...scene.eye];
  const hangs: V = [...palm];
  const puppet = block ? { x, z } : null;
  boss.lanes.forEach((lane, i) => needles(to, lane, eye, i * 3000, puppet));
  if (memory.loose) missed(to, memory.loose.from, hangs, clock - memory.loose.since);
  if (memory.cut) {
    const { since, ...cut } = memory.cut;
    const old = clock - since;
    to.thin = Math.max(0, 1 - old / DRIES) ** 1.5;
    strike(to, { ...cut, at: cut.at + old * 0.4 }, eye, scene.left);
    for (const lane of cut.lanes) needles(to, lane, eye, 0, puppet);
    to.thin = 1;
  }
  if (!block) {
    if (memory.fell !== null && clock - memory.fell < SNAPPED) snapped(to, memory.last!, clock - memory.fell, 20);
    return;
  }
  const spot: Spot = { x, z, heading: block.heading };
  const { attack, at = 0, mood, t, rests } = block;
  snare(to, spot, attack === "snare" ? at : null, hangs, boss.snare, hero, k, clock, facing(scene));
  if (mood === "rise") rise(to, spot, t);
  if (mood === "stagger") {
    slack(to, spot, block, scene.weak);
    if (rests === BOSS.slack.snap) snapped(to, spot, t);
    if (rests === BOSS.slack.post) wound(to, spot, t, hangs);
  }
  if (attack) strike(to, { attack, at, spot, target: boss.target, reach: attack === "hand" && at < ATTACKS.hand.out[0] ? reachOf(block) : boss.reach }, eye, scene.left);
}
