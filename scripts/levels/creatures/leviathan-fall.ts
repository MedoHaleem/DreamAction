import type { Leviathan } from "../../../src/levels/foes/leviathan";
import { lyingOf, postsIn } from "../../../src/levels/foes/leviathan-beached";
import { bodyOf, type Crawl, crawlAt, CRAWL_WHEN } from "../../../src/levels/foes/leviathan-crawl";
import { ahead, type World } from "../../../src/levels/world";
import { lerp, smooth } from "../../arena/creatures/rig";

/** Which way the Beached Leviathan falls: its neck comes down where nothing stands, though the rules know it no longer. */

interface Fall { side: number; look: number }
const falls = new Map<number, Fall>();
/** How far its neck may turn as it comes down, the smallest turn first. */
const TURNS = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2] as const;
/** Room that it wants beside its neck and its head. */
const ROOM = 1.15;

/** Its stance `t` seconds after its death. */
export function fallAt(foe: Leviathan, t: number, come = foe.own.come): Crawl {
  const { aim, look } = foe.own;
  const fall = falls.get(foe.id) ?? { side: aim, look };
  return crawlAt("dies", t, fall.side, lerp(look, fall.look, smooth(0.2, 1.7, t)), come);
}
/** Chooses the way as it dies. */
export function choosesFall(w: World, foe: Leviathan): void {
  const { aim, look, basin } = foe.own;
  if (!basin) return;
  const posts = postsIn(w, basin);
  let best: { fall: Fall; bad: number } | null = null;
  for (const side of aim < 0 ? [-1, 1] : [1, -1]) for (const turn of TURNS) {
    const fall = { side, look: look + turn };
    const spine = bodyOf(lyingOf(foe), crawlAt("dies", CRAWL_WHEN.dies.falls, fall.side, fall.look, foe.own.come));
    let bad = Math.abs(turn) * 0.05 + (side === (aim < 0 ? -1 : 1) ? 0 : 0.02);
    // From before its snout down to its chest.
    for (let down = -1.4; down < 4.5; down += 0.35) {
      const { p } = spine.at(down);
      const at = ahead(foe, p[2], p[0], p[1]);
      for (const { x, z, r } of posts) bad += Math.max(0, r + ROOM - Math.hypot(at.x - x, at.z - z));
      bad += Math.max(0, basin.x0 + 0.7 - at.x, at.x - basin.x1 + 0.7) + Math.max(0, basin.z0 + 0.7 - at.z, at.z - basin.z1 + 0.7);
    }
    if (!best || bad < best.bad) best = { fall, bad };
  }
  if (best) falls.set(foe.id, best.fall);
}
