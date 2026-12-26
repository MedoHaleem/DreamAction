import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/fight";
import { grabStep, QUEUER, type Queuer, queuer } from "../../../src/levels/foes/queuer";
import { ahead, type Foe } from "../../../src/levels/world";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Rig, smooth, strike } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { creature, TAPS } from "./queuer";

/**
 * What surrounds the Queuer: the one creak when it starts to come, chips off the stone, bits of its ticket, and on the floor
 * how far its arms go. It makes no sound as it runs: whoever hears nothing after the creak has to look.
 */

const { grab: GRAB, hold: HOLD } = QUEUER;
const [EMBER, HOT, STONE, PALE, AMBER] = ["#ff4a22", "#ff8a4a", "#8b9199", "#c3c7cb", "#ffb02e"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3];
const dice = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.14, "stone", 0.8, 0.7], [0.27, "boss-snap", 0.8, 1.35], [0.56, "boss-snap", 0.9, 1.15], [0.7, "boss-creak", 0.6, 1.7]],
  windup: [[0.01, "boss-creak", 1.2, 1.15], [0.2, "slash", 0.7, 0.5], [0.4, "boss-snap", 0.8, 0.9]],
  grab: [[0.001, "slash", 1.4, 0.6], [GRAB.hits, "step", 1.4, 0.55]],
  hold: [[0.02, "boss-creak", 1, 0.9], [0.42, "boss-creak", 0.8, 1.25]],
  rest: [[0.13, "step", 0.8, 0.8], [0.8, "boss-creak", 0.4, 1.9]],
  reel: [[0.02, "slash", 0.7, 0.8], [0.2, "step", 1, 0.8], [0.39, "step", 1.1, 0.7], [0.88, "boss-creak", 0.4, 1.9]],
  stagger: [[0.01, "boss-snap", 1, 1.2], [0.1, "slash", 0.8, 1.7], [0.44, "step", 0.6, 1.1]],
  flinch: [[0.01, "boss-creak", 0.5, 2.1]],
};
/** Seconds of the blow that a stroke behind its hands lasts. */
const TRAIL = 0.07;

interface Heard { act: string; t: number; runs: boolean }

export const effects: Effects = ({ quick, burst, sound, shake }) => {
  const rig = new Rig(creature.bones);
  const heard = new Map<number, Heard>();

  const listen = (foe: Foe<Queuer>, act: string, t: number | null, dt: number, far: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act && (t === null || t >= last.t - 0.05);
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when) sound(name, foe, loud, pace * (0.96 + 0.08 * dice(foe.id, when * 9)));
    if (act === "idle" && far < 9) {
      // Four fingers on a stiff coat, twice.
      const every = creature.acts.idle!.seconds;
      const [round, was] = [(now + foe.id * 1.3) % every, (Math.max(0, from) + foe.id * 1.3) % every];
      for (const when of TAPS) if (was < when && round >= when) sound("clock-tick", foe, 0.22, 1.5 + 0.2 * dice(when));
    }
    const runs = act === "run" && !foe.own.still;
    // It turns to stone in the middle of a step: only the dust goes on.
    if (last?.runs && act === "run" && !runs) burst([foe.x, foe.y + 0.06, foe.z], 7, STONE, 1.6, 0.045, 5);
    heard.set(foe.id, { act, t: now, runs });
    return now;
  };

  const point = (foe: Foe, act: string, t: number, bone: string, p: Vec3 = [0, 0, 0]): V3 => {
    strike(creature, rig, { act, t, time: t, seed: foe.id, way: foe.way, speed: foe.pace });
    const [x, y, z] = rig.point(bone, p);
    const at = ahead(foe, z, x, y);
    return [at.x, at.y, at.z];
  };

  /** Whom the blow will find: what its arms go round, closing from both sides as they will. */
  const warning = (foe: Foe, act: string, t: number, clock: number): void => {
    if (act === "grab" && t >= GRAB.hits) return;
    const since = act === "windup" ? t : GRAB.raise + t;
    const opens = smooth(0.04, 0.24, since);
    if (opens < 0.02) return;
    const gone = Math.min(1, since / (GRAB.raise + GRAB.hits));
    const from = ahead(foe, grabStep(GRAB.hits) - (act === "grab" ? grabStep(t) : 0), 0, 0.035);
    const { heading } = foe;
    const at = (r: number, a: number): V3 => [from.x + Math.sin(heading + a) * r, from.y, from.z + Math.cos(heading + a) * r];
    // From then on it no longer turns after him.
    const burns = since > GRAB.aims ? 1.6 + 0.4 * Math.sin(clock * 42) : 1;
    const { reach, aside } = GRAB;
    const middle: V3 = [from.x, from.y, from.z];
    quick.hoop(middle, reach, 0.07, EMBER, burns, 16, heading - aside * opens, heading + aside * opens);
    for (const side of [-1, 1]) {
      quick.beam(at(0.3, side * aside * opens), at(reach, side * aside * opens), 0.05, EMBER, burns);
      const closes = side * aside * (1 - gone);
      const [a, b] = [heading + side * aside * opens, heading + closes];
      for (const r of [0.55, 0.82, 1.09]) if (Math.abs(a - b) > 0.04) quick.hoop(middle, r, 0.035, EMBER, 0.7 + 0.6 * gone, 7, Math.min(a, b), Math.max(a, b));
    }
  };

  /** What its hands tear out of the air on their way down. */
  const trail = (foe: Foe, t: number): void => {
    const left = 1 - smooth(GRAB.hits + 0.02, GRAB.hits + 0.12, t);
    if (left < 0.05) return;
    const steps = 5;
    for (const side of ["L", "R"]) for (const digit of [0, 2]) {
      const line = Array.from({ length: steps }, (_, i) => {
        const s = Math.max(0, t - (i / (steps - 1)) * TRAIL);
        const [x, y, z] = point(foe, "grab", s, `tip${digit}${side}`, creature.bones.find(({ name }) => name === `tip${digit}${side}`)!.at as Vec3);
        const back = ahead({ x: 0, y: 0, z: 0, heading: foe.heading }, grabStep(s) - grabStep(t));
        return [x + back.x, y, z + back.z] as V3;
      });
      for (let i = 0; i < steps - 1; i++) quick.beam(line[i]!, line[i + 1]!, (digit ? 0.03 : 0.018) * left * (1 - i / steps), digit ? PALE : EMBER, digit ? 0.4 : 1.4);
    }
  };

  /** Sparks out of the split head. */
  const sparks = (foe: Foe, act: string, t: number, often: number, dt: number): void => {
    if (Math.random() < often * dt) burst(point(foe, act, t, "head", [0, 1.62, 0.16]), 2, Math.random() < 0.5 ? EMBER : HOT, 1.5, 0.035, 2);
  };

  return {
    show({ w, k, clock, dt }) {
      for (const id of heard.keys()) if (!w.foes.some((foe) => foe.id === id)) heard.delete(id);
      for (const one of w.foes) {
        if (one.who !== "queuer") continue;
        const foe = one as Foe<Queuer>;
        const { act, t } = queuer.doing(foe, w);
        const now = listen(foe, act, t, dt, Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z));
        const seen = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        if (act === "windup" || act === "grab") warning(seen, act, now, clock);
        if (act === "windup" && now > 0.28) sparks(seen, act, now, 14, dt);
        if (act === "grab") trail(seen, now);
        if (act === "hold") sparks(seen, act, now, 26 * smooth(HOLD.lasts, HOLD.lasts - 0.2, now), dt);
      }
    },
    happen(event, w) {
      if (event.kind === "own" && event.what === "queuer creaks") {
        sound("boss-creak", event, 1.7, 1.3);
        burst([event.x, event.y + 0.35, event.z], 5, STONE, 1.2, 0.04, 6);
        return true;
      }
      if (event.kind === "shot") {
        for (const { id, hit, to } of [event, ...event.more]) {
          const foe = id === null ? undefined : (w.foes.find((one) => one.id === id && one.who === "queuer") as Foe<Queuer> | undefined);
          if (!foe) continue;
          if (hit === "weak") burst(to, 7, AMBER, 2.2, 0.06, 4);
          else if ((foe.own.goes !== null && foe.own.goes.mood !== "stagger") || (foe.own.still && foe.mood === "chase")) {
            // So he sees and hears that little of it arrives.
            burst(to, 8, STONE, 2.8, 0.05, 9);
            burst(to, 3, PALE, 2, 0.035, 9);
            sound("stone", { x: to[0], y: to[1], z: to[2] }, 1.3, 1.25);
          }
        }
        return false;
      }
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "queuer";
      if (event.kind === "attack" && event.who === "queuer") {
        const holds = w.foes.some((foe) => foe.id === event.id && foe.struck);
        shake(holds ? 0.8 : 0.15);
        return true;
      }
      if (event.kind === "fall" && event.who === "queuer") {
        // Its number has been called.
        sound("clock-bell", event, 0.6, 2.1);
        burst([event.x, event.y + 1.25, event.z], 9, AMBER, 2, 0.07, 3);
        burst([event.x, event.y + 0.8, event.z], 10, STONE, 2.2, 0.07, 8);
      }
      return false;
    },
  };
};
