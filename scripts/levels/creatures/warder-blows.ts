import { WARDER } from "../../../src/levels/foes/warder";
import { ease } from "./motion";
import { drop, filmed, type Picture, picture, plus, type Shot, shown } from "./warder-pictures";

/** The pictures of what the Night-Nurse does to him and of what is done to her, second by second. Turns: +x nods forward (an arm goes back), +y to her left, +z lifts her left side. */

const HALF = Math.PI;
/** Her weight on her left leg, the hip pushed out over it, the shoulders tipped the other way, the glass hanging from slack fingers. */
export const STAND = picture({
  hips: [0.045, -0.03, 0, 0.03, -0.06, 0.055], chest: [0.05, 0.09, -0.095], neck: [0.03, -0.05, 0.03], nape: [0.03, 0, -0.03], head: [0, 0.04, 0.05],
  arm1: [0.05, 0, 0.04], fore1: [-0.2, 0, -0.02], hand1: [0.08, 0, 0], "arm-1": [0.1, 0, -0.06], "fore-1": [-0.26, 0, 0], "hand-1": [0.2, 0, 0],
  foot1: [0.02, 0, -0.03], "foot-1": [-0.03, 0, 0.13],
});

// ---------- The blow ----------

/** Stopped in the middle of a step, as when the film sticks. Then only the face goes on, and her weight sinks with every click. */
const DEAD = picture({
  hips: [0, -0.07, 0, 0.06, 0.05, 0.02], chest: [0.08, -0.08, -0.03], neck: [0.02, 0.03, 0], arm1: [-0.12, 0, 0.12], fore1: [-0.34, 0, 0], hand1: [-0.2, 0, 0],
  "arm-1": [0.16, 0, -0.12], "fore-1": [-0.32, 0, 0], "hand-1": [0.1, 0, 0], foot1: [0, 0, -0.24], "foot-1": [0, 0, 0.26],
});
const CLICK = [plus(DEAD, { head: [0, 0, HALF / 3], chest: [0, 0.03, 0.03] }), plus(DEAD, { hips: [0, -0.035, 0.02, 0.02], chest: [0.07, 0, -0.03], head: [0, 0, (HALF * 2) / 3], "arm-1": [0.1] }), plus(DEAD, { hips: [0, -0.08, 0.03, 0.05, -0.06], chest: [0.16, -0.1], neck: [0.1], head: [0, 0, HALF], arm1: [0.1], "arm-1": [0.3, 0, -0.1], "fore-1": [-0.2] })] as const;
/** The crescent: from her heels over the hips to the back of her head one bow, bent backwards, and the vial at its foremost point. */
const ARCH = picture({
  hips: [0, -0.1, 0.17, -0.2, -0.16, 0], chest: [-0.43, -0.16, 0], neck: [-0.44, 0.04, 0], nape: [-0.2, 0, 0], head: [0, 0, HALF],
  arm1: [0.42, 0, 0.62], fore1: [-0.5, 0, 0.1], hand1: [-0.5, 0, 0.1], "arm-1": [-1.3, -1.0, -0.1], "fore-1": [-0.75, 0, 0], "hand-1": [0.25, 0, 0],
  foot1: [0.03, 0, -0.26], "foot-1": [-0.05, 0, 0.27],
});
/** The hips go first, the chest is drawn after them, the arm after the chest, and last of all the glass. It is before him at 0.12 s. */
const OUT = plus(ARCH, { hips: [0, -0.02, -0.04, 0.16, 0.24], chest: [0.23, 0, 0], neck: [0.19, 0, 0], arm1: [0.1, 0, 0.1], "arm-1": [-0.25, 0.05, 0], "fore-1": [0.15], "hand-1": [-0.15], foot1: [0, 0.12, 0.26], "foot-1": [0, 0, -0.27] });
const HITS = picture({
  hips: [0, -0.2, 0.05, 0.2, 0.32, 0], chest: [0.42, 0.22, 0.04], neck: [-0.4, -0.2, 0], nape: [-0.1, -0.1, 0], head: [0, 0, HALF],
  arm1: [0.75, 0, 0.45], fore1: [-0.7, 0, 0], hand1: [-0.2, 0, 0], "arm-1": [-1.9, -0.05, 0], "fore-1": [-0.2, 0, 0], "hand-1": [1.05, 0, 0],
  foot1: [0.04, 0, 0.42], "foot-1": [-0.04, 0, -0.47],
});
const THROUGH = plus(HITS, { hips: [0, -0.03, 0.05, 0.03, 0.16], chest: [0.08, 0.46, 0], neck: [0.02, -0.12, 0], arm1: [0.3, 0, 0.1], "arm-1": [0.08, 0.55, 0], "hand-1": [0.2] });
const SPENT = plus(HITS, { hips: [0.03, -0.06, 0.08, 0.06, 0.24, -0.04], chest: [0.2, 0.62, -0.06], neck: [0.2, -0.12, 0], arm1: [0.15], "arm-1": [0.75, 0.75, 0], "fore-1": [-0.25], "hand-1": [0.1] });
/** The strings are let go: she hangs from the hips, and the bulb of the glass lies on the floor. */
const LIMP = picture({
  hips: [0.02, -0.2, -0.1, 0.22, 0.12, -0.03], chest: [0.98, 0.1, 0.05], neck: [0.36, 0, 0.06], nape: [0.32, 0, -0.1], head: [0, 0, HALF],
  arm1: [-1.08, 0, 0.05], fore1: [-0.12, 0, 0], hand1: [0.2, 0, 0], "arm-1": [-1.0, 0, -0.08], "fore-1": [-0.2, 0, 0], "hand-1": [0.02, 0, 0],
  foot1: [0.04, 0, 0.32], "foot-1": [-0.04, 0, -0.3],
});
const HALF_UP = plus(STAND, { hips: [0, -0.08, 0, 0.08], chest: [0.4, 0.1, 0.05], neck: [0.1, 0, -0.1], head: [0, 0, 0.2], arm1: [-0.3], "arm-1": [-0.25], foot1: [0, 0, 0.12], "foot-1": [0, 0, -0.12] });

// ---------- What is done to her ----------

const JERK = plus(STAND, { hips: [0, -0.02, -0.05, -0.06, 0.08], chest: [-0.3, 0.22, 0.1], neck: [0.16, -0.1, 0.12], nape: [0.14, 0, 0.1], head: [0, 0, 0.45], arm1: [-0.5, 0, 0.35], fore1: [-0.5], hand1: [-0.5], "arm-1": [-0.25, 0, -0.25], "fore-1": [-0.3] });
/** Thrown back onto her hind foot, everything loose flung open. */
const REELS = picture({
  hips: [-0.03, -0.13, -0.2, -0.16, 0.18, 0.08], chest: [-0.5, 0.26, 0.16], neck: [0.2, -0.1, 0.16], nape: [0.24, 0, 0.18], head: [0, 0, -0.7],
  arm1: [-1.0, 0, 0.75], fore1: [-0.6, 0, 0], hand1: [-0.7, 0, 0], "arm-1": [-0.62, 0, -0.8], "fore-1": [-0.7, 0, 0], "hand-1": [0.2, 0, 0], foot1: [0.03, 0, 0.14], "foot-1": [-0.1, 0, -0.5],
});
/** Bent over the vial, her free hand before it. */
const HOLDS = picture({
  hips: [0.03, -0.18, -0.16, 0.12, -0.2, -0.05], chest: [0.4, -0.16, -0.12], neck: [0.12, 0.05, 0], nape: [0.1, 0, 0], head: [0, 0, 0.3],
  arm1: [-0.3, -0.45, 0.2], fore1: [-1.95, 0, 0], hand1: [-0.35, 0, 0], "arm-1": [0.1, 0, -0.4], "fore-1": [-0.5, 0, 0], "hand-1": [0.35, 0, 0], foot1: [0.03, 0, 0.16], "foot-1": [-0.08, 0, -0.42],
});
/** Rigor: a porcelain figure that somebody has set down askew, elbows and knees locked, one heel off the floor, the vial laid bare. */
const RIGOR = picture({
  hips: [0, -0.02, 0.05, -0.12, 0, -0.07], chest: [-0.36, 0, 0.1], neck: [-0.16, 0, 0.1], nape: [0, 0.1, 0.1], head: [0, 0, HALF / 2],
  arm1: [-0.55, 0.3, 0.95], fore1: [-1.2, 0, 0], hand1: [-0.9, 0, 0.2], "arm-1": [0.3, -0.2, -0.75], "fore-1": [-1.35, 0, 0], "hand-1": [0.75, 0, 0], foot1: [0.02, 0.13, -0.2], "foot-1": [0, 0, 0.12],
});
const LETS_GO = plus(LIMP, { hips: [0, -0.02, 0.06], chest: [-0.4, -0.1, 0.1], head: [0, 0, -HALF / 2], neck: [0.1], arm1: [0.4], "arm-1": [0.4], foot1: [0, 0, -0.2], "foot-1": [0, 0, 0.3] });

/** Folded up as she comes out of the floor, crown first, then hauled up by the neck. */
const FOLDED = picture({
  hips: [0, -0.74, -0.12, 0.3, 0, 0], chest: [0.95, 0, 0], neck: [0.3, 0, 0], nape: [0.2, 0, -0.1], head: [0, 0, 0.9],
  arm1: [-1.5, 0, 0.2], fore1: [-1.1, 0, 0], hand1: [0.2, 0, 0], "arm-1": [-1.35, 0, -0.35], "fore-1": [-1.2, 0, 0], "hand-1": [0.3, 0, 0], foot1: [0.03, 0, 0.12], "foot-1": [-0.03, 0, 0.16],
});
const HAULED = plus(FOLDED, { hips: [0, 0.4, 0.06, -0.2], chest: [-0.62, 0.2, 0.12], neck: [-0.3, 0, -0.16], nape: [-0.2, 0, -0.1], head: [0, 0, -0.5], arm1: [1.2, 0, 0.1], fore1: [0.4], "arm-1": [1.15, 0, 0.1], "fore-1": [0.6] });
const TOO_FAR = plus(STAND, { hips: [0, 0.02, 0.05, -0.08], chest: [-0.26, -0.1, 0.05], neck: [-0.1, 0, 0.14], head: [0, 0, 0.35], arm1: [0.12, 0, 0.14], "arm-1": [0.1, 0, -0.14] });

/** Shot through: a last arch, then the knees go, she sits down on her own heels and pitches over onto her face. */
const LAST = plus(ARCH, { hips: [0, 0.02, -0.1, 0.06, 0.16], chest: [-0.02, 0.26, 0.12], head: [0, 0, -HALF / 2], arm1: [-0.7, 0, 0.3], "arm-1": [0.3, 0.7, -0.4], foot1: [0, 0, 0.1], "foot-1": [0, 0, -0.16] });
const BUCKLES = picture({
  hips: [0.03, -0.42, -0.1, 0.0, 0.1, 0.12], chest: [0.1, 0.1, -0.2], neck: [0.12, 0, 0.1], nape: [0.2, 0, 0.1], head: [0, 0, 1.0], arm1: [-0.8, 0, 0.7], fore1: [-0.8, 0, 0], hand1: [-0.7, 0, 0],
  "arm-1": [-0.5, 0, -0.75], "fore-1": [-0.6, 0, 0], "hand-1": [0.5, 0, 0], foot1: [0.05, 0, 0.05], "foot-1": [-0.05, 0, 0.2],
});
const SITS = plus(BUCKLES, { hips: [0, -0.43, -0.06, 0.22, 0, -0.06], chest: [0.42, 0, 0.12], neck: [0.2], head: [0, 0, 0.6], arm1: [-0.35, 0, -0.15], fore1: [0.4], hand1: [0.7], "arm-1": [-0.3, 0, 0.2], "hand-1": [-0.35] });
const LIES = picture({
  hips: [0.06, -0.98, 0.04, 0.72, 0.18, 0.1], chest: [0.62, 0.1, 0.1], neck: [-0.05, 0, 0.1], nape: [0.02, 0.1, 0.1], head: [0, 0, 1.6], arm1: [-2.35, 0, 0.5], fore1: [-0.35, 0, 0], hand1: [0.3, 0, 0],
  "arm-1": [-2.0, 0, -0.7], "fore-1": [-0.75, 0, 0], "hand-1": [0.95, 0, 0], foot1: [0.06, 0, -0.3], "foot-1": [-0.06, 0, -0.2],
});

/** Where her head goes far she is six frames on the way, and leaves and comes to a stand softly, or it would crack her veil like a whip. */
const FAR = 0.1;
const soft = (x: number): number => ease(0, 1, x);

const STRIKE: readonly Shot[] = [[0, ARCH], [0.05, OUT], [WARDER.cuts, HITS], [0.19, THROUGH], [0.36, SPENT]];
const ACTS: Readonly<Record<string, readonly Shot[]>> = {
  // Two pictures in which nothing moves, three clicks of the face, and the arch stands from 0.45 s until she strikes.
  windup: [[0, DEAD], [0.1, CLICK[0]], [0.2, CLICK[1]], [0.3, CLICK[2]], [0.355, ARCH, FAR, soft]],
  rest: [[0, SPENT], [0.06, plus(SPENT, { hips: [0, -0.04, 0.04], chest: [0.16, 0.08], "arm-1": [0.1, 0.05], "hand-1": [-0.45] }), 0.16, soft], [0.24, LIMP, 0.2, drop], [0.5, plus(LIMP, { chest: [0.05], neck: [0.05], hips: [0, -0.015] }), 0.12, soft], [0.64, plus(LIMP, { chest: [-0.04, 0, 0.04], head: [0, 0, -HALF / 3] })], [0.78, plus(LIMP, { hips: [0, 0.04], chest: [-0.14, 0, -0.04], head: [0, 0, (-HALF * 2) / 3] })], [0.86, HALF_UP, FAR, soft], [0.99, STAND, FAR, soft]],
  flinch: [[0, JERK], [0.11, STAND, 0.06]],
  stagger: [[0, REELS], [0.15, HOLDS, FAR + 0.02, soft], [0.33, plus(HOLDS, { hips: [0, -0.02], chest: [0.08, 0, 0.05], head: [0, 0, 0.3] })], [0.48, HALF_UP, FAR, soft], [0.6, STAND, FAR, soft]],
  broken: [[0, RIGOR], [1.72, LETS_GO, 0.13, drop], [1.9, plus(LETS_GO, { hips: [0, 0.05], chest: [-0.2], head: [0, 0, -HALF / 4] })], [2.05, STAND, FAR + 0.03, soft]],
  rise: [[0, plus(FOLDED, { hips: [0, -1.95] })], [0.01, FOLDED, 0.56, (x) => 1 - (1 - x) ** 2.2], [0.57, HAULED, FAR + 0.04, soft], [0.77, TOO_FAR, FAR, soft], [0.95, STAND, 0.07, soft]],
  death: [[0, LAST], [0.13, BUCKLES, 0.1, drop], [0.27, SITS, 0.12, drop], [0.42, LIES, 0.17, drop], [0.6, plus(LIES, { chest: [-0.05, 0, 0.05], head: [0, 0, 0.5], arm1: [0.08] })], [0.74, plus(LIES, { head: [0, 0, 1.0] })]],
};

/** How she stands then, and `null` if it is none of these acts. */
export function blowOf(act: string, t: number): Picture | null {
  if (act === "cleave") return filmed(STRIKE, t);
  const shots = ACTS[act];
  if (!shots) return null;
  const now = shown(shots, t);
  // Bent so far that she trembles; and in her rigor she totters like a plate that somebody has set down hard.
  if (act === "windup" && t > 0.45) return plus(now, { chest: [0.007 * Math.sin(t * 118)], hand1: [0.03 * Math.sin(t * 97)], "hand-1": [0.012 * Math.sin(t * 131)] });
  if (act === "broken" && t < 1.72) {
    const rings = Math.exp(-t * 1.6);
    return plus(now, { hips: [0, 0, 0, 0.045 * rings * Math.sin(t * 15), 0, 0.055 * rings * Math.sin(t * 12.2 + 0.7) + 0.02 * ease(1.1, 1.7, t)], head: [0, 0, 0.05 * rings * Math.sin(t * 83)], hand1: [0.03 * rings * Math.sin(t * 71)] });
  }
  return now;
}
