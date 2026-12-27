import { callOf, helped, SANDGLASS, sandglass, type Sandglass } from "../../../src/levels/foes/sandglass";
import { tuneOf } from "../../../src/levels/bars";
import type { Foe } from "../../../src/levels/world";
import type { V3 } from "../../../src/arena/banisher";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects } from "../things";
import { BURSTS, FALLS_AT, STALK, TICKS, TOCKS } from "./sandglass-acts";
import { cone } from "./terror-kit";

/**
 * Whom the Sandglass helps is seen on them: pale sand runs from its glass to whoever it hurries, and whirls about them for as long as it
 * does. Where one is called back, a dial of sand fills up on the floor and the sand above it heaps itself into somebody.
 * None of it is amber: that is kept for where to shoot.
 */
const SAND = hex("#fff0c4");
const GLASS = hex("#c4d8cd");
const DUST = hex("#a99878");
const TURNS = Math.PI * 2;
const { turn: TURN, hits: HITS } = SANDGLASS;

const CUES: Cues = {
  rise: [[0, "rise", 0.8, 0.9], [0.6, "clock-tick", 0.7, 0.8], [0.74, "clock-tick", 0.8, 0.65]],
  windup: [[0, "windup", 0.7, 0.85], ...TICKS.map((at, i): [number, string, number, number] => [at, "clock-tick", 1, 0.8 + 0.12 * i])],
  strike: [[0, "slash", 0.9, 0.8], [HITS, "stone", 0.9, 0.9]],
  rest: [[0.36, "boss-creak", 0.35, 1.7], [0.62, "boss-creak", 0.4, 1.8], [0.93, "clock-tick", 0.7, 0.7]],
  turn: [[0.12, "boss-creak", 0.5, 1.5], [0.46, "step", 0.9, 0.9], [0.9, "clock-bell", 0.6, 1.35], ...TOCKS.map((at): [number, string, number, number] => [at, "clock-tick", 0.8, 1.5]), [TURN.drops + 0.36, "step", 1, 0.8]],
  topple: [[0, "boss-creak", 0.7, 1.3], [FALLS_AT, "stone", 1.1, 0.7], [FALLS_AT + 0.2, "clock-tick", 0.7, 0.6], [1.6, "boss-creak", 0.4, 1.5]],
  stagger: [[0, "boss-creak", 0.6, 1.9]],
  death: [[BURSTS, "mirror-bounce", 1, 0.8], [0.84, "stone", 1, 0.75]],
};
/** Where its glass is as seen by whoever stands before it: on its hands it is no higher than on its feet. */
const glassOf = (foe: Foe): V3 => [foe.x, foe.y + 1.24, foe.z];

export const effects: Effects = ({ quick, burst, sound, shake }) => {
  const acts = createActs<{ feet: number; tick: number }>(sound, CUES);
  /** Sand that still falls off whoever has got up. */
  const wakes: { id: number; t: number }[] = [];

  /** Grains on their way along a sagging line from its glass. */
  const thread = (from: V3, to: V3, clock: number, count: number, much: number): void => {
    for (let i = 0; i < count; i++) {
      const k = (clock * 0.9 + i / count) % 1;
      const wide = 0.05 * Math.sin(k * 19 + i * 2.4 + clock * 3);
      const grain = 0.034 * much * (0.55 + 0.45 * Math.sin(Math.PI * k));
      quick.box([lerp(from[0], to[0], k) + wide, lerp(from[1], to[1], k) + 0.35 * Math.sin(Math.PI * k), lerp(from[2], to[2], k) + wide], [grain, grain, grain], SAND, 1, [k * 7, i, 0]);
    }
  };
  /** Two ribbons of grains that wind up about somebody. */
  const whirl = (at: V3, r: number, tall: number, clock: number, count: number, much: number): void => {
    for (let i = 0; i < count; i++) {
      const k = i / count;
      const a = k * TURNS * 1.15 + (i % 2) * Math.PI + clock * 6.5;
      const grain = much * (0.046 - 0.018 * k);
      quick.box([at[0] + Math.sin(a) * r, at[1] + 0.08 + tall * k, at[2] + Math.cos(a) * r], [grain * 2.2, grain * 0.7, grain], SAND, 1, [0, a + Math.PI, 0.25]);
    }
  };

  return {
    show({ w, dt, clock }) {
      const glasses = w.foes.filter((foe): foe is Foe<Sandglass> => foe.who === "sandglass");
      acts.keep(glasses);
      const shown = new Set<number>();
      for (const foe of glasses) {
        const { act, t } = sandglass.doing(foe, w);
        const { goes, now, own, passes } = acts.hear(foe, act, t, dt);
        if (act === "rise" && now < 0.7 && Math.random() < 0.5) burst([foe.x, foe.y + 0.05, foe.z], 2, DUST, 2.4, 0.06);
        if (act === "topple" && passes(FALLS_AT)) {
          burst([foe.x, foe.y + 0.1, foe.z], 16, DUST, 3.4, 0.09);
          shake(0.12);
        }
        const feet = act === "stalk" ? Math.floor((foe.way / 1.28) * 2) : 0;
        if (goes && feet !== own.feet) sound("step", foe, 0.5, 1.3 + 0.15 * (feet % 2));
        // Its sand is heard as well: the less is left, the quicker it ticks.
        const each = act === "stalk" || act === "idle" ? lerp(0.34, STALK, foe.own.sand) : Infinity;
        const since = (own.tick ?? 0) + dt;
        own.tick = since;
        if (since >= each && foe.own.jam <= 0) {
          own.tick = 0;
          sound("clock-tick", foe, 0.35, 1.7 - 0.5 * foe.own.sand);
        }
        own.feet = feet;
        if (foe.mood === "windup") cone(quick, foe, SANDGLASS.reaches, SANDGLASS.wide, smooth(0.1, 1, foe.t / sandglass.tune.windup));
        const friends = helped(w, foe);
        const grains = friends.length > 4 ? 8 : 16;
        for (const other of friends) {
          if (shown.has(other.id)) continue;
          shown.add(other.id);
          const { radius, tall } = tuneOf(other);
          const at: V3 = [other.x, other.y, other.z];
          thread(glassOf(foe), [other.x, other.y + tall * 0.55, other.z], clock, grains, 1.15);
          whirl(at, radius + 0.2, Math.min(1.3, tall * 0.7), clock, grains, 1.2);
          // Two hands of sand race round its feet.
          for (const half of [0, Math.PI]) quick.hoop([at[0], at[1] + 0.05, at[2]], radius + 0.26, 0.05, SAND, 1.2, 8, clock * 5 + half, clock * 5 + half + 2.1);
        }
        const [one, come] = [foe.own.calls, callOf(foe)];
        if (one && come !== null) {
          const at: V3 = [one.x, one.y + 0.04, one.z];
          // A dial that fills: when it is full, somebody stands there.
          quick.hoop(at, 0.85, 0.035, SAND, 0.7, 20);
          if (come > 0) {
            quick.hoop(at, 0.72, 0.13, SAND, 1, 18, Math.PI, Math.PI + TURNS * come);
            const hand = Math.PI + TURNS * come;
            quick.beam(at, [at[0] + Math.sin(hand) * 0.64, at[1], at[2] + Math.cos(hand) * 0.64], 0.05, SAND, 1);
            thread(glassOf(foe), [one.x, one.y + 0.2 + 0.7 * come, one.z], clock * 1.4, 14, 1.3);
            whirl([one.x, one.y, one.z], lerp(0.62, 0.34, come), 0.3 + 1.4 * come, clock * 1.3, 26, 0.8 + 0.7 * come);
          }
        }
      }
      for (let i = wakes.length - 1; i >= 0; i--) {
        const wake = wakes[i]!;
        const foe = w.foes.find(({ id }) => id === wake.id);
        wake.t += dt;
        if (!foe || wake.t > 1.3) wakes.splice(i, 1);
        else if (Math.random() < dt * 22) burst([foe.x, foe.y + tuneOf(foe).tall * (0.4 + 0.5 * Math.random()), foe.z], 2, SAND, 1.2, 0.05);
      }
    },
    happen(event, w) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "sandglass";
      if (event.kind === "fall" && event.who === "sandglass" && event.by !== "away") {
        const at: V3 = [event.x, event.y + 1.25, event.z];
        burst(at, 22, GLASS, 4.6, 0.07);
        burst(at, 20, SAND, 2.6, 0.06);
        for (const [, name, loud, pace] of CUES.death!) sound(name, event, loud, pace);
        return false;
      }
      if (event.kind !== "own" || !event.what.startsWith("sandglass ")) return false;
      const at: V3 = [event.x, event.y, event.z];
      const what = event.what.slice(10);
      if (what === "sticks") {
        burst(at, 12, GLASS, 3.4, 0.05);
        sound("mirror-bounce", event, 0.7, 1.5);
      } else if (what === "breaks off") {
        burst(at, 16, GLASS, 4.2, 0.07);
        burst(at, 14, SAND, 2.4, 0.06);
        sound("mirror-bounce", event, 1, 1);
        sound("fizzle", event, 0.9, 0.8);
      } else if (what === "calls") sound("clock-scythe", event, 0.6, 0.8);
      else if (what === "raised") {
        burst([at[0], at[1] + 0.8, at[2]], 26, SAND, 3.4, 0.08);
        sound("hour", event, 0.7, 1.2);
        const foe = w.foes.find(({ x, z }) => x === event.x && z === event.z);
        if (foe) wakes.push({ id: foe.id, t: 0 });
      }
      return true;
    },
  };
};
