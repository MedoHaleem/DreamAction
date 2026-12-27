import "../../../src/levels/foes";
import { type Doorway, doorway, DOORWAY, lockOf } from "../../../src/levels/foes/doorway";
import { DOORWAY_ACTS as ACTS } from "../../../src/levels/foes/doorway-stance";
import { ahead, type Foe } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects } from "../things";
import { GAIT } from "./doorway-acts";
import { COLD } from "./doorway-shape";
import { cone } from "./terror-kit";

/** What the Doorway sounds like, and what is seen of it besides its body: its knocking, the light on the sill, and whoever does not get through. */

const [DUST, OAK, AMBER, NIGHT] = [hex("#9aa0b4"), hex("#b3a98f"), hex("#ffb02e"), hex("#1b1c33")];
const { knock: KNOCK, shut: SHUT, slammed: SLAMMED, shove: SHOVE } = ACTS;

/** One knock: iron on iron, and the empty room behind it. */
const rap = (at: number, pace: number): Cues[string] => [[at, "strike", 1.5, pace], [at, "stone", 1.1, pace * 0.62], [at + 0.02, "pursuer-step", 1, pace * 0.8]];
const CUES: Cues = {
  idle: [[3.42, "boss-creak", 0.4, 1.4]],
  rise: [[0.02, "boss-creak", 0.8, 0.7], [0.5, "pursuer-step", 0.9, 0.7], [0.9, "boss-creak", 1, 0.9], [1.3, "pursuer-step", 0.8, 0.9]],
  knock: [[0.1, "boss-creak", 0.7, 0.85], [KNOCK.sits, "pursuer-slam", 0.8, 0.9], ...rap(KNOCK.raps[0], 0.9), ...rap(KNOCK.raps[1], 0.9), ...rap(KNOCK.raps[2], 0.78)],
  open: [[0.02, "boss-creak", 1.4, 0.62], [0.3, "sleeper-gasp", 0.9, 0.55], [2.2, "boss-creak", 0.4, 0.8]],
  shut: [[0.05, "boss-creak", 0.8, 1.1], [SHUT.bangs, "pursuer-slam", 0.8, 1.25], [0.6, "boss-creak", 0.7, 0.9], [1.05, "pursuer-step", 0.7, 0.9]],
  slammed: [[SLAMMED.bangs, "pursuer-slam", 1.4, 1.1], [SLAMMED.bangs, "strike", 1.2, 0.6], [0.35, "strike", 0.7, 0.8], [0.6, "boss-creak", 0.8, 1.2], [1.2, "boss-creak", 0.5, 1.35], [2.2, "boss-creak", 0.8, 0.85], [2.7, "pursuer-step", 0.8, 0.9]],
  windup: [[0.04, "boss-creak", 1.2, 0.75], [0.35, "windup", 1, 0.75]],
  shove: [[0.02, "slash", 1.1, 0.55], [SHOVE.hits, "pursuer-step", 1.2, 0.7]],
  rest: [[0.5, "boss-creak", 0.5, 1.1], [0.82, "pursuer-step", 0.6, 0.9]],
  stagger: [[0.05, "boss-creak", 1, 1.2], [0.18, "pursuer-step", 0.9, 0.9]],
};
const FELL: Cues[string] = [[0.05, "boss-snap", 0.9, 0.9], [0.42, "pursuer-slam", 0.9, 1], [0.98, "pursuer-slam", 1.4, 0.75], [1, "strike", 1, 0.6], [1.14, "strike", 0.5, 0.75]];

export const effects: Effects = (kit) => {
  const { quick, burst, sound, shake } = kit;
  const hears = createActs<{ steps: number }>(sound, { ...CUES, death: FELL });
  let falling: { x: number; y: number; z: number; heading: number; t: number }[] = [];
  const dust = (at: { x: number; y: number; z: number }, count: number, fast = 2): void => burst([at.x, at.y + 0.06, at.z], count, DUST, fast, 0.09, 5);

  return {
    show({ w, dt }) {
      const mine = w.foes.filter(({ who }) => who === "doorway") as Foe<Doorway>[];
      for (const foe of mine) {
        const { act, t } = doorway.doing(foe, w);
        const { own, passes, now } = hears.hear(foe, act, t, dt, act === "idle" ? { round: 5 } : {});
        if (act === "stalk") {
          const steps = Math.floor((foe.way / GAIT.long) * 2);
          if (own.steps !== undefined && steps !== own.steps) {
            sound("pursuer-step", foe, 0.7, 0.72 + 0.1 * Math.abs(steps % 2));
            dust(foe, 3, 1.4);
          }
          own.steps = steps;
        }
        if (act === "knock") {
          if (passes(KNOCK.sits)) {
            dust(foe, 12, 2.6);
            shake(0.15);
          }
          for (const [i, at] of KNOCK.raps.entries()) {
            // What is heard is seen as well: a ring goes out from its foot with each knock.
            const since = now - at;
            if (since > 0 && since < 0.5) quick.hoop([foe.x, foe.y + 0.04, foe.z], 0.8 + since * 4.2, 0.075 * (1 - since * 2), COLD, 1.3, 26, foe.heading - 1.2, foe.heading + 1.2);
            if (passes(at)) burst(spot(ahead(foe, 0.12, 0, 2.02 - 0.58 + i * 0.02)), 5, DUST, 1.2, 0.05, 4);
          }
        }
        if (act === "open" && t !== null) {
          // The cold runs out over the floor before it, as far as whoever comes will stand.
          const wide = smooth(0.1, 0.5, t);
          for (const [i, side] of [-0.36, 0.36].entries()) quick.beam(spot(ahead(foe, 0.12, side, 0.025)), spot(ahead(foe, 0.12 + 1.25 * wide, side * (1 + 0.55 * wide), 0.025)), 0.022, COLD, 0.55 + 0.12 * Math.sin(t * 5 + i));
          if (foe.own.through !== null) {
            const k = Math.min(1, foe.own.through / DOORWAY.comes);
            const at = ahead(foe, DOORWAY.before, 0.16, 0.03);
            quick.hoop([at.x, at.y, at.z], 0.42 * k + 0.06, 0.05, COLD, 0.6 + k, 16);
          }
          if (passes(0.36)) dust(ahead(foe, 0.6), 8, 2);
        }
        if (act === "windup" && t !== null) cone(quick, foe, doorway.tune.reach, DOORWAY.wide, smooth(0.15, ACTS.windup, t));
        if (act === "slammed") {
          if (passes(SLAMMED.bangs)) {
            burst(spot(lockOf(foe, w)), 14, AMBER, 3.4, 0.05, 6);
            dust(ahead(foe, 0.2), 10, 2.6);
            shake(0.3);
          }
          // Dazed: three sparks go round over its point.
          if (now > 0.4 && now < SLAMMED.wakes) for (const n of [0, 1, 2]) {
            const a = now * 5 + (n * Math.PI * 2) / 3;
            quick.box([foe.x + Math.sin(a) * 0.4, foe.y + 2.34 + 0.05 * Math.sin(now * 7 + n), foe.z + Math.cos(a) * 0.4], [0.055, 0.055, 0.055], COLD, 1.3, [a, a, 0]);
          }
        }
      }
      hears.keep(mine);
      falling = falling.filter((one) => {
        const from = one.t;
        one.t += dt;
        const due = (at: number): boolean => from < at && one.t >= at;
        hears.play("death", one, { passes: due, now: one.t });
        if (due(0.42)) dust(one, 10, 2.4);
        if (due(0.98)) {
          for (const far of [-0.5, -1.3, -2]) dust(ahead(one, far), 9, 3);
          burst(spot(ahead(one, -1.2, 0, 0.2)), 10, OAK, 3, 0.09, 9);
          shake(0.4);
        }
        return one.t < ACTS.death;
      });
    },
    happen(event, w) {
      if (event.kind === "fall" && event.who === "doorway") {
        if (event.by !== "away") falling.push({ x: event.x, y: event.y, z: event.z, heading: event.heading, t: 0 });
        return undefined;
      }
      if (event.kind === "rise" && event.who === "doorway") {
        const foe = w.foes.find(({ id }) => id === event.id) as Foe<Doorway> | undefined;
        // One that sleeps is a door, and nobody hears it come.
        if (!foe?.own.hides) dust(event, 12, 2.4);
        return true;
      }
      if (event.kind === "windup" && event.who === "doorway") return true;
      if (event.kind !== "own" || !event.what.startsWith("doorway ")) return undefined;
      switch (event.what) {
        case "doorway comes":
          sound("sleeper-gasp", event, 0.5, 1.3);
          sound("teeth-chatter", event, 0.4, 0.7);
          break;
        case "doorway brings":
          burst([event.x, event.y - 0.2, event.z], 12, COLD, 2.2, 0.05, 3);
          burst([event.x, event.y - 0.2, event.z], 10, NIGHT, 1.8, 0.12, 2);
          break;
        case "doorway loses":
          // Caught in the door: it goes back to where it came from.
          burst([event.x, event.y, event.z], 22, NIGHT, 3, 0.13, 3);
          burst([event.x, event.y, event.z], 12, COLD, 3.6, 0.05, 4);
          sound("fall", event, 0.9, 1.4);
          sound("sleeper-cry", event, 0.5, 1.5);
          break;
        case "doorway wakes":
          sound("sleeper-gasp", event, 1, 0.7);
      }
      return true;
    },
  };
};
const spot = ({ x, y, z }: { x: number; y: number; z: number }): [number, number, number] => [x, y, z];
