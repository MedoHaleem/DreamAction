import { CONFESSOR, confessor } from "../../../src/levels/foes/confessor";
import type { Creature, Part } from "../../arena/creatures/rig";
import { paleOf, poseOf, STRIDE } from "./confessor-acts";
import { cabinet } from "./confessor-box";
import { effectsOf } from "./confessor-effects";
import { limbs } from "./confessor-limbs";
import { bones } from "./confessor-rig";
import type { Finish } from "./finish";
import { actsOf, lightOf, paint, type Timing } from "./terror-kit";

/** The Whisper-Grille: a confessional that crawls. Whoever sits in it holds its fingers over the lamp behind the lattice. */

/** The light that bursts out of it once it is broken: neither amber nor ember, for it is no target and does no harm. */
const pale = paint("#efe6d2");
const timing: Timing = { tune: confessor.tune, gait: "crawl", strike: "penance", gather: 0.65, hits: CONFESSOR.speaks, broken: CONFESSOR.broken, round: STRIDE / confessor.tune.speed * 2 };
const HIGH = 2;

export const loose = /^(arm|fore|hand|digits|shin|foot|toes|finger|middle|tip|thumb|skirt|wings)/;
/** Joinery keeps its edges, limbs are cut in flat planes, and only bone and glass are round. */
export const finish: Finish = { crease: (bone) => (/^(palm|finger|middle|tip|thumb)/.test(bone) ? 58 : /^(hand|digits|foot|toes)/.test(bone) ? 48 : /^(skirt)/.test(bone) ? 75 : 40), hollow: 0.78, around: 0.24, wear: 0.55, grain: 0.19, rim: 0.18 };
export const creature: Creature = {
  name: "confessor", height: HIGH, shadow: 0.7, bones, acts: actsOf(timing),
  parts() {
    const list: Part[] = [];
    cabinet(list, pale);
    limbs(list);
    return list;
  },
  pose: poseOf(timing, HIGH),
  glow(act, t) {
    const light = lightOf(timing, act, t);
    return act === "broken" ? { ...light, threat: paleOf(timing.broken, t) } : light;
  },
  /** Four long limbs take a while to come under it again: longer than in others, but never in the way of a blow. */
  blend: (act, before) => (act === "penance" ? 0.06 : act === "rest" ? 0.2 : act === "flinch" ? 0.13 : act === "stagger" ? 0.22 : act === "broken" || act === "death" ? 0.15 : act === "windup" ? 0.28 : before === "broken" ? 0.4 : 0.34),
  burns: [HIGH, 0],
};

export const effects = effectsOf(timing);
