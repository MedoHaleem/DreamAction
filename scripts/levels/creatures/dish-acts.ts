import { Quaternion, Vector3 } from "three";
import { type Body, bodyAt, HEAD, LEGS, moveBody, NECK, onBody, SECONDS, type Stance, STANCES, stanceOf, sweepAt, WATCH } from "../../../src/levels/foes/dish";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glow, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { NAMES, SHELLS } from "./dish-shape";

/**
 * How the Dishwatcher moves. In a level its rules have worked everything out already (`STANCES`), so that feet stand
 * where the ground is; for the workshop and for tests the same body is led through an act from its beginning.
 */

const STEP = 1 / 60;
const PACE = 0.6;
/** How each act is rehearsed: where the eye goes, how far down it looks, and how the body is pushed. */
interface Way {
  look(t: number): number;
  down: number;
  ahead?(t: number): number;
}
const WAYS: Readonly<Record<string, Way>> = {
  idle: { look: (t) => sweepAt(t + WATCH.round / 4) * WATCH.sweep, down: 0.12 },
  walk: { look: (t) => sweepAt(t + WATCH.round / 4) * WATCH.sweep, down: 0.12, ahead: () => PACE },
  rise: { look: () => 0, down: 0.12 },
  windup: { look: (t) => 0.5 - 0.35 * smooth(0.1, 0.7, t), down: 0.14 },
  beam: { look: (t) => 0.15 - 0.4 * smooth(0, 1.4, t), down: 0.24 },
  rest: { look: (t) => -0.25 * (1 - smooth(0, 1.2, t)), down: 0.4 },
  puzzled: { look: (t) => 0.3 + 0.2 * Math.sin((t / WATCH.puzzled) * Math.PI * 2), down: 0.12 },
  flinch: { look: () => 0.2, down: 0.2 },
  stagger: { look: () => 0.1, down: 0.4, ahead: (t) => -1.5 * smooth(0, 0.08, t) * (1 - smooth(0.28, 0.5, t)) },
  death: { look: () => 0.1, down: 0.4 },
};
/** Acts that go on from another one, whose last step their feet and springs start from. */
const AFTER: Readonly<Record<string, string>> = { beam: "windup", rest: "beam" };
const LONGEST = 14;

const reels = new Map<string, Stance[]>();
function reelOf(act: string): Stance[] {
  const known = reels.get(act);
  if (known) return known;
  const at = { x: 0, y: 0, z: 0, heading: 0 };
  let body: Body = bodyAt(at);
  const run = (name: string, seconds: number, keep: Stance[] | null): void => {
    const way = WAYS[name]!;
    const steps = Math.ceil(seconds / STEP);
    for (let i = 0; i <= steps; i++) {
      const t = i * STEP;
      const vz = way.ahead?.(t) ?? 0;
      if (i > 0) {
        at.z += vz * STEP;
        moveBody(body, at, { act: name, t, vx: 0, vz, look: way.look(t), down: way.down }, STEP);
      }
      keep?.push(stanceOf(name, SECONDS[name]!.loops ? 0 : t, at, body, way.look(t), way.down, t));
    }
  };
  const settle = (name: string): void => {
    body = bodyAt(at);
    [body.dish.at, body.nod.at] = [WAYS[name]!.look(0), WAYS[name]!.down * 0.75];
  };
  const before: string[] = [];
  for (let one = AFTER[act]; one; one = AFTER[one]) before.unshift(one);
  settle(before[0] ?? act);
  for (const one of before) run(one, SECONDS[one]!.seconds, null);
  const reel: Stance[] = [];
  run(act, SECONDS[act]!.loops ? LONGEST : SECONDS[act]!.seconds + 0.5, reel);
  reels.set(act, reel);
  return reel;
}
export function rehearsed(act: string, t: number, { way }: Moment): Stance {
  const reel = reelOf(act);
  const long = reel.length - 1;
  // Whoever walks is as far in his steps as he has come.
  const at = act === "walk" ? (way / PACE) % LONGEST : SECONDS[act]!.loops ? t % LONGEST : t;
  return reel[Math.min(long, Math.max(0, Math.round(at / STEP)))]!;
}

// ---------- From a stance to the bones ----------

const [LEAN, REACH] = [Math.atan2(HEAD[2] - NECK[2], HEAD[1] - NECK[1]), Math.hypot(HEAD[1] - NECK[1], HEAD[2] - NECK[2])];

/** How far down the cables hang. */
const DEEP = [0.5, 0.45, 0.32] as const;

function take(rig: Rig, stance: Stance): void {
  const { hips, pitch, roll, mast, dish, nod, tilt, eye, open, arm, cables, feet } = stance;
  rig.turn("hips", pitch, 0, roll).move("hips", ...hips);
  rig.turn("neck", 0, dish);
  // The mast leans to where the head is, and its tubes slide out as far as is needed.
  const [up, fwd] = [HEAD[1] - NECK[1] + mast.up, HEAD[2] - NECK[2] + mast.fwd];
  rig.turn("mast", Math.atan2(fwd, up) - LEAN);
  const out = Math.hypot(up, fwd) - REACH;
  for (const [name, k] of [["middle", out / 2], ["tube", out]] as const) rig.move(name, 0, Math.cos(LEAN) * k, Math.sin(LEAN) * k);
  rig.turn("head", nod, 0, tilt).move("head", 0, mast.up, mast.fwd);
  rig.turn("arm", arm[1] * 0.5, arm[0] * 0.5);
  rig.turn("eye", eye.down, eye.aside, -tilt * 0.5);
  const wide = Math.min(1.15, Math.max(0, open));
  SHELLS.forEach((a, i) => {
    // About an axis across its own way out, so that it folds back like a petal.
    const axis = new Vector3(Math.cos(a), -Math.sin(a), 0);
    rig.turns[rig.at(`shell${i}`)]!.copy(new Quaternion().setFromAxisAngle(axis, -wide * 1.25));
  });
  // It swells out of its shells, but no further forward: the lens stays before it.
  const swells = 0.7 + 0.9 * smooth(0.1, 0.9, open);
  rig.size("core", swells, swells, Math.min(1.22, swells));
  const joint = (i: number): Vec3 => onBody(stance, rig.bones[rig.at(`cable${i}`)]!.at);
  [0, 1, 2].forEach((i) => {
    const late = 1 - i * 0.2;
    // Plumb, whatever the body does, and then their own swing.
    // On the floor they pile up.
    rig.size(`cable${i}`, 1, Math.min(1, Math.max(0.02, (joint(i)[1] - 0.05) / DEEP[i]!)), 1);
    rig.turn(`cable${i}`, cables[1] * late - pitch, 0, cables[0] * late - roll);
    rig.turn(`loop${i}`, cables[1] * 0.7 * late, 0, cables[0] * 0.7 * late);
  });
  const upright = new Quaternion();
  feet.forEach(({ at, up: lifted }, i) => {
    const [name, { hip, foot }] = [NAMES[i]!, LEGS[i]!];
    const joint = onBody(stance, hip);
    const [dx, dz] = [at[0] - joint[0], at[2] - joint[2]];
    const far = Math.hypot(dx, dz) || 1;
    // The knee points out and up, away from the body, however near the foot is.
    const home = Math.hypot(foot[0] - hip[0], foot[2] - hip[2]);
    const on = smooth(0, 0.25, far);
    const [ox, oz] = [((foot[0] - hip[0]) / home) * (1 - on) + (dx / far) * on, ((foot[2] - hip[2]) / home) * (1 - on) + (dz / far) * on];
    const target: Vec3 = [at[0], at[1], at[2]];
    rig.reach(`thigh${name}`, `shin${name}`, [foot[0], foot[1], foot[2]], target, [joint[0] + ox * 2, joint[1] + 0.9, joint[2] + oz * 2]);
    // A foot stands flat; in the air its toe hangs.
    const carried = new Quaternion().setFromRotationMatrix(rig.world(`shin${name}`));
    upright.setFromAxisAngle(new Vector3(dz / far, 0, -dx / far), -Math.min(0.5, lifted * 2.2));
    rig.turns[rig.at(`foot${name}`)]!.copy(carried.invert().multiply(upright));
  });
}

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  take(rig, STANCES.get(moment.seed)?.(act, t) ?? rehearsed(act, t, moment));
}

export const glow = (act: string, t: number, { time, seed }: Moment): Glow => {
  const flickers = 0.75 + 0.25 * Math.sin(time * 31 + seed) * Math.sin(time * 17);
  switch (act) {
    case "rise": return { weak: smooth(0.9, 1.4, t), threat: t < 1.3 ? 0.1 : 0.5 + 0.9 * (Math.sin(t * 60) > 0 ? 1 : 0.4), gone: 0 };
    case "windup": return { weak: 1.1, threat: 1 + 1.6 * smooth(0, 0.8, t) * (0.85 + 0.15 * Math.sin(t * t * 90)), gone: 0 };
    case "beam": return { weak: 1.2 + 0.2 * Math.sin(time * 40), threat: 2.4, gone: 0 };
    case "rest": return { weak: 1.2, threat: 0.12 + 0.35 * (1 - smooth(0, 0.6, t)) + 0.8 * smooth(1.2, 1.5, t), gone: 0 };
    case "flinch": return { weak: 1.8, threat: 0.9 * flickers, gone: 0 };
    case "stagger": return { weak: 1.5 * flickers, threat: t < 1.2 ? 0.45 * flickers : 1, gone: 0 };
    case "death": return { weak: 1.6 * flickers * (1 - smooth(0.7, 1.2, t)), threat: 1.6 * flickers * (1 - smooth(0.5, 1.1, t)), gone: smooth(0.95, 1.7, t) };
    default: return { weak: 1 + 0.12 * Math.sin(time * 2.4 + seed), threat: 1 + 0.1 * Math.sin(time * 5), gone: 0 };
  }
};
