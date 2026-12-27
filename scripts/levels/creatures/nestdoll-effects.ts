import { nestdoll, NESTDOLL, type Nested, sizeOf } from "../../../src/levels/foes/nestdoll";
import { BEATS, HOP_LONG, STEP_LONG } from "../../../src/levels/foes/nestdoll-stance";
import type { Foe } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects } from "../things";
import { lane, T } from "./terror-kit";

/** What the Nesting Doll sounds like, the floor it is about to fall on, and the chips that fly as it opens. The smaller the higher. */
const PITCH = [0.72, 1.05, 1.5] as const;
const LOUD = [1.25, 1, 0.75] as const;
const WOOD = [hex("#a69576"), hex("#6d5840"), hex("#8a2b26"), hex("#44275a")] as const;

const CUES: Cues = {
  rise: [[0.02, "boss-snap", 0.35, 1.9], [0.3, "boss-snap", 0.45, 1.5], [0.58, "boss-snap", 0.6, 1.15], [0.64, "stone", 0.6, 0.8]],
  out: [[0, "slash", 0.5, 1.3], [BEATS.out.lands, "step", 1.1, 0.8], [0.5, "clock-tick", 0.7, 0.9], [0.64, "clock-tick", 0.5, 1.05]],
  dazed: [[0.22, "stone", 0.5, 1.2], [0.5, "clock-tick", 0.5, 0.7], [0.85, "clock-tick", 0.4, 0.75], [1.35, "boss-creak", 0.4, 1.7]],
  windup: [[0.12, "boss-creak", 1.3, 0.85], [0.72, "teeth-chatter", 0.6, 0.7]],
  slam: [[0.02, "slash", 1.1, 0.6]],
  rest: [[0.1, "stone", 0.8, 0.7], [0.85, "boss-creak", 0.8, 1], [1.28, "pursuer-step", 0.8, 0.9], [1.72, "pursuer-step", 0.5, 1.1]],
  gape: [[0.1, "boss-creak", 0.9, 1.15], [0.5, "teeth-chatter", 0.6, 0.9]],
  snap: [[0, "slash", 0.9, 0.95], [BEATS.snap.hits - 0.02, "teeth-bite", 1.2, 0.7]],
  settle: [[0.14, "teeth-chatter", 0.7, 0.85], [0.6, "step", 0.5, 0.8]],
  crouch: [[0.12, "boss-creak", 0.5, 1.4]],
  leap: [[0, "slash", 0.7, 1.1], [0.27, "teeth-bite", 0.7, 0.95]],
  sprawl: [[0.16, "step", 1, 0.8], [0.32, "clock-tick", 0.6, 0.8], [0.6, "clock-tick", 0.4, 0.85], [1.1, "step", 0.6, 1]],
  stagger: [[0.02, "stone", 0.7, 0.9], [0.4, "step", 0.5, 0.8]],
};

export const effects: Effects = (kit) => {
  const pitched = new Map<number, number>();
  const acts = createActs<{ steps: number }>((name, at, loud = 1, pace = 1) => {
    const size = pitched.get((at as { id?: number }).id ?? -1) ?? 1;
    kit.sound(name, at, loud * LOUD[size]!, pace * PITCH[size]!);
  }, CUES);
  /** What it will cover: how far, and half as wide. */
  const reaches = (foe: Foe<Nested>): readonly [number, number] => {
    const { lungeSpeed, lunge, reach } = sizeOf(foe);
    return foe.own.size === 0 ? [NESTDOLL.slam.long, NESTDOLL.slam.half] : foe.own.size === 1 ? [lungeSpeed * (BEATS.snap.hits + 0.08) + reach - 0.4, 0.5] : [lungeSpeed * lunge + reach - 0.5, 0.34];
  };
  return {
    show({ w, dt }) {
      const mine = w.foes.filter((foe) => foe.who === "nestdoll") as Foe<Nested>[];
      for (const foe of mine) {
        const { own } = foe;
        const { act, t } = nestdoll.doing(foe, w);
        pitched.set(foe.id, own.size);
        const stretch = acts.hear(foe, act, t, dt);
        // Every edge of its base knocks as it comes down.
        const long = act === "rock" ? STEP_LONG : act === "hop" ? HOP_LONG : 0;
        if (long > 0) {
          const steps = Math.floor(own.trod / sizeOf(foe).scale / long);
          if (stretch.own.steps !== undefined && steps !== stretch.own.steps) kit.sound(own.size === 0 ? "pursuer-step" : "step", foe, own.size === 0 ? 0.62 : 0.6, own.size === 0 ? 1.15 : 1.3);
          stretch.own.steps = steps;
        }
        const { windup } = sizeOf(foe);
        if (foe.mood === "windup") lane(kit.quick, foe, ...reaches(foe), smooth(windup * 0.3, windup, foe.t));
        else if (act === "slam" && !foe.struck) lane(kit.quick, foe, ...reaches(foe), 1);
      }
      acts.keep(mine, (id) => pitched.delete(id));
    },
    happen(event) {
      if (event.kind === "attack" && event.who === "nestdoll" && event.blow) {
        kit.burst([event.x, event.y + 0.1, event.z], 18, hex("#aab2cc"), 3.4, 0.1, 5);
        // The page adds its own thump.
        return undefined;
      }
      if (event.kind === "own") {
        if (event.what === "nestdoll opens" || event.what === "nestdoll bursts") {
          const knob = event.what === "nestdoll bursts";
          kit.sound("boss-snap", event, 1.3, 0.85);
          kit.sound("stone", event, 1, 0.75);
          for (const colour of WOOD) kit.burst([event.x, event.y, event.z], 7, colour, 4.2, 0.08, 8);
          if (knob) {
            kit.sound("weak", event, 1.2, 0.7);
            kit.burst([event.x, event.y, event.z], 18, T.amber.color, 4.6, 0.055, 5);
          }
          return true;
        }
        if (event.what === "nestdoll wakes") {
          kit.sound("teeth-chatter", event, 1, 0.75);
          kit.sound("boss-creak", event, 0.9, 1.1);
          return true;
        }
      }
      return (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") && event.who === "nestdoll" ? true : undefined;
    },
  };
};
