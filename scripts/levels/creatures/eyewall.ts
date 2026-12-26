import { EYEWALL } from "../../../src/levels/foes/eyewall";
import { type Foe, headingTo, turnTo, type World } from "../../../src/levels/world";
import { type Creature, type Part, smooth } from "../../arena/creatures/rig";
import { type Own, pose } from "./eyewall-acts";
import { timing } from "./eyewall-effects";
import { damaskOf, eyesOf } from "./eyewall-face";
import { bones, HIGH } from "./eyewall-map";
import { curlsOf, Paper, peepholeOf, rollOf, sheetOf } from "./eyewall-shape";
import type { Finish } from "./finish";
import { actsOf, lightOf } from "./terror-kit";

export { effects } from "./eyewall-effects";

/** The Stare-Wall: a length of old wallpaper that has come off its wall, with eyes in its pattern and a peephole through its middle. */

function parts(): Part[] {
  const list: Part[] = [];
  const paper = new Paper(list);
  sheetOf(paper);
  damaskOf(paper, list);
  rollOf(list);
  curlsOf(list);
  peepholeOf(list);
  eyesOf(list);
  return list;
}

/** The turned brass keeps its steps; all else is sculpted and has its own shades. */
export const finish: Finish = { crease: (bone) => (bone === "peep" ? 34 : 66) };
export const loose = /^curl/;
export const creature: Creature = {
  name: "eyewall", height: HIGH, shadow: 0.55, bones, parts, acts: { ...actsOf(timing), hang: { seconds: 5.2, loops: true } },
  pose,
  glow(act, t) {
    const light = lightOf(timing, act, t);
    if (act === "death") return { ...light, weak: 1.2 * (1 - smooth(0.5, 0.9, t)), gone: smooth(0.5, 1.15, t) };
    return act === "hang" ? { ...light, weak: 0.4 } : light;
  },
  // Out of the tight curl of its warning it needs longer, or its corners would crack like whips.
  blend: (act, before) => (/^(stagger|broken|flinch)$/.test(act) ? (act !== "broken" && /^(windup|stare)$/.test(before) ? 0.24 : 0.12) : act === "rest" ? 0.2 : act === "windup" ? 0.18 : act === "stare" ? 0.05 : act === "death" ? 0.16 : 0.3),
  burns: [HIGH, 0],
};
export const tells = (foe: Foe, w: World): Own => {
  const { hero } = w;
  const far = Math.hypot(hero.x - foe.x, hero.z - foe.z);
  return { seen: Math.min(1, ((foe.own as { seen?: number }).seen ?? 0) / EYEWALL.looks.seconds), left: turnTo(foe.heading, headingTo(foe, hero)), up: Math.atan2(hero.y - foe.y, Math.max(1, far)) };
};
