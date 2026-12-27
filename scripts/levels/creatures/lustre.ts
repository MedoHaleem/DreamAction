// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { type Creature, lerp, smooth } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { ACTS, pose, type Told } from "./lustre-acts";
import { BONES, lustreParts } from "./lustre-shape";

/**
 * The Lustre: an old brass hub with a crown of candles, six arms that end in crystals, and a ball of amber on a short chain. How far
 * it is turned over comes from its rules (`holdOf`), because its amber is shot where it is.
 */
const base: Creature = {
  name: "lustre", height: 1.8, shadow: 0.8, bones: BONES, parts: lustreParts, acts: ACTS, pose,
  burns: [0, 1.8],
  glow(act, t, { time, seed, own }) {
    const pulse = 0.1 * Math.sin(time * 3.1 + seed);
    const gathers = (own as Told | undefined)?.gathers ?? (act === "windup" ? smooth(0, 0.7, t) : act === "volley" ? 1 : 0);
    const jolt = (own as Told | undefined)?.jolt ?? 9;
    const lit = (weak: number, gone = 0): { weak: number; threat: number; gone: number } => ({ weak: weak + 0.9 * Math.exp(-jolt * 7), threat: 0, gone });
    switch (act) {
      case "lamp": return lit(0.55);
      case "wake": return lit(lerp(0.55, 1.3, smooth(0.1, 0.5, t)));
      case "stagger": case "lie": case "right": return lit(1.75 + 0.3 * Math.sin(time * 11));
      case "rest": return lit(1.4 + pulse);
      case "death": return lit(2 * (1 - smooth(0.05, 0.45, t)), smooth(0.3, 0.95, t));
      default: return lit(1.05 + pulse + 0.85 * gathers);
    }
  },
  blend: (act, before) => ({ stagger: 0.08, lie: 0.06, right: 0.1, climb: 0.12, death: 0.08, volley: 0.08, creep: before === "climb" ? 0.4 : 0.3, idle: before === "climb" ? 0.4 : 0.3, windup: 0.22, rest: 0.18 })[act] ?? 0.25,
};
/** Cast brass and cut glass: tubes are round, whatever was cut keeps its edges. */
export const creature: Creature = finished(base, { crease: (bone) => (bone === "gem" || bone === "beads" || bone.startsWith("drop") ? 8 : 58), melt: 0.4, hollow: 0.5, around: 0.22, wear: 0.4, ground: 0.05, rim: 0.36 });

/** A shot goes between its arms and past its strings. */
export const loose = /arm|fore|shin|drop|beads|flames/;
export { tells } from "./lustre-acts";
export { effects } from "./lustre-effects";
