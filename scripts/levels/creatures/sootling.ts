import type { Foe } from "../../../src/levels/world";
import { type Creature, type Part, smooth } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { piece } from "./opera-chamber";
import { actOf, blend, pose } from "./sootling-acts";
import { effectsOf } from "./sootling-effects";
import { cough } from "./sootling-falls";
import { chimney, fangs, flame, gullet, mandible, skull } from "./sootling-head";
import { limbs, trunk } from "./sootling-limbs";
import { timing } from "./sootling-moves";
import { chimneyPot, lid } from "./sootling-pot";
import { bones } from "./sootling-rig";
import { actsOf, lightOf, SIDES } from "./terror-kit";

/** The Flue-Crawler: a chimney pot with something thin and black in it, that wears the rest of the chimney on its skull. */

const HIGH = 1.5;
function parts(): Part[] {
  const list: Part[] = [];
  chimneyPot(piece(list, "pot"));
  for (const s of SIDES) lid(piece(list, `lid${s}`), s);
  trunk(list);
  const [head, jaw] = [piece(list, "head"), piece(list, "jaw")];
  skull(head);
  fangs(head, jaw);
  mandible(jaw);
  gullet(piece(list, "head", "plain", ([, y]) => ({ bone: "jaw", share: smooth(0.93, 0.83, y) })));
  flame(piece(list, "flame", "weak"));
  chimney(list);
  limbs(list);
  return list;
}

/** Whether it still lies in wait. */
export const tells = (foe: Foe): { hides: boolean } => ({ hides: (foe.own as { hides?: boolean } | undefined)?.hides === true });
export const loose = /^(arm|fore|hand|shin|foot)/;
export const finish: Finish = { crease: (bone) => (/^(pot|lid.*|hat|cowl)$/.test(bone) ? 40 : 80), melt: 0, hollow: 0.6, around: 0.22, wear: 0.26, grain: 0.1, ground: 0.08, rim: 0.12 };
export const creature: Creature = {
  name: "sootling", height: HIGH, shadow: 0.55, bones, parts, acts: { ...actsOf(timing), hide: { seconds: 2.6, loops: true } }, pose, blend,
  glow(asked, t, moment) {
    const act = actOf(asked, moment);
    const light = lightOf(timing, act, t);
    if (act === "broken") return { ...light, weak: light.weak + 1.6 * Math.max(0, cough(t - 0.02)) };
    return act === "hide" ? { ...light, weak: 0 } : light;
  },
  burns: [0, HIGH],
};

export const effects = effectsOf(timing);
