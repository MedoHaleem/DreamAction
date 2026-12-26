import type { Foe, World } from "../../../src/levels/world";
import type { Creature, Part } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { pose } from "./swaddler-acts";
import { body } from "./swaddler-cloth";
import { breast, head, moths } from "./swaddler-inside";
import type { Near } from "./swaddler-moves";
import { bones, HIGH, timing } from "./swaddler-rig";
import { frame } from "./swaddler-wood";
import { actsOf, lightOf } from "./terror-kit";

/** The Attic-Swaddler: rafters that have walked out from under their roof, and what hangs from them, head down and wrapped up to the soles. */

function parts(): Part[] {
  const list: Part[] = [];
  frame(list);
  body(list);
  breast(list);
  head(list);
  moths(list);
  return list;
}

/** Where he is, as it sees him: to its left and ahead. Whichever pair of beams he comes close to draws in. */
export const tells = (foe: Foe, w: World, k: number): Near => {
  const [x, z] = [w.hero.was.x + (w.hero.x - w.hero.was.x) * k - foe.x, w.hero.was.z + (w.hero.z - w.hero.was.z) * k - foe.z];
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  return { x: x * cos - z * sin, z: x * sin + z * cos };
};
export const loose = /^(rope|cord|moth|back|front|brace|tail|tip)/;
/** Hewn wood keeps its edges, cloth is round; the shadow between two strips is what makes them strips. */
export const finish: Finish = { crease: (bone) => (/^(ridge|post|back|front|brace)/.test(bone) ? 47 : 56), melt: 0.3, hollow: 0.75, around: 0.2, wear: 0.4, grain: 0.12, ground: 0.1, rim: 0.16 };
export const creature: Creature = {
  name: "swaddler", height: HIGH, shadow: 1.1, bones, parts, acts: actsOf(timing), pose,
  // Hit in the middle of its swing it has a long way to fall: that takes longer to lead over than an answer from where it stands.
  blend: (act) => ({ rest: 0.2, windup: 0.18, idle: 0.3, walk: 0.3, broken: 0.22, death: 0.2, stagger: 0.16, flinch: 0.1 })[act] ?? 0.08,
  glow: (act, t) => lightOf(timing, act, t),
};
export { effects } from "./swaddler-effects";
