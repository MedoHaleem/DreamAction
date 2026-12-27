// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { isOpen, KITE, kite, type KiteOwn, stanceOf } from "../../../src/levels/foes/kite";
import type { Foe } from "../../../src/levels/world";
import { type Act, type Creature, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { BONES, kiteParts, LINKS } from "./kite-shape";
import { drift, flow } from "./motion";

/**
 * The Kite: paper on two sticks with a child's idea of a face, a knot of string that glows, and a tail that knows what it wants.
 * How it is held comes from its rules (`stanceOf`), because the hook hurts where it is; here the wind goes through it.
 */
const { tune } = kite;
const ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 3, loops: true }, glide: { seconds: 1.4, loops: true }, drift: { seconds: 2.2, loops: true },
  rise: { seconds: tune.rise, loops: false }, windup: { seconds: tune.windup, loops: false }, swoop: { seconds: KITE.swoop, loops: false }, rest: { seconds: KITE.rests, loops: false },
  flinch: { seconds: tune.flinch, loops: false }, stagger: { seconds: tune.stagger, loops: false },
  tumble: { seconds: KITE.falls, loops: false }, lie: { seconds: KITE.lies.cut, loops: false }, mend: { seconds: KITE.mends, loops: false }, death: { seconds: 0.9, loops: false },
};

/** What the body must know beside its act: how far it leans into its circle, and whether its knot is alight. */
interface Told { bank: number; open: boolean; strains: boolean }
export const tells = (foe: Foe<KiteOwn>): Told => ({ bank: foe.own.bank, open: isOpen(foe), strains: foe.own.strains && !foe.own.cut });
const toldOf = ({ own, act }: Moment): Told => (own as Told | undefined) ?? { bank: -0.42, open: act === "drift" || act === "rest", strains: false };

/** How far its paper is bent back by the wind, both sides alike, and how much it rattles. */
function wind(act: string, t: number, told: Told): [bent: number, rattles: number] {
  switch (act) {
    case "glide": return [0.3, 0.05];
    case "drift": return [0.16, 0.07];
    case "rise": return [flow([[0, -0.5], [0.2, -0.5], [0.4, 0.75], [0.7, 0.1], [1.1, 0.18]], t), 0.05 + 0.1 * smooth(0.2, 0.4, t) * (1 - smooth(0.7, 1, t))];
    // Bellied like a sail, and then drawn tight like a bow.
    case "windup": return [flow([[0, 0.3], [0.17, 0.62], [0.44, -0.24], [0.8, -0.3], [0.9, -0.42]], t), 0.03 + 0.15 * smooth(0.2, 0.42, t)];
    case "swoop": return [flow([[0, -0.42], [0.13, 0.85], [0.3, 0.7], [KITE.hits, 0.3], [0.52, -0.2], [0.75, 0.3], [0.95, 0.25]], t), 0.05];
    case "rest": return [flow([[0, 0.25], [0.2, 0.6], [0.46, -0.15], [0.8, 0.1], [1.2, 0.25]], t), 0.08 * (1 - smooth(0.2, 0.7, t)) + 0.03];
    case "flinch": return [0.2 + 0.5 * through([[0, 0], [0.07, 1], [0.26, 0]], t), 0.1];
    case "stagger": return [flow([[0, 0.2], [0.1, 0.95], [0.3, -0.35], [0.55, 0.45], [0.8, 0.18]], t), 0.12];
    case "tumble": return [flow([[0, 0.2], [0.09, 0.9], [0.3, -0.5], [0.54, 0.7], [0.8, -0.45]], t), 0.1];
    case "lie": return [-0.45 + 0.75 * Math.max(0, Math.sin(t * 6.2 - 0.9)) ** 2 * (1 - 0.2 * t), 0.05];
    case "mend": return [flow([[0, -0.45], [0.16, 0.7], [0.5, 0.16]], t), 0.1];
    case "death": return [flow([[0, 0.2], [0.1, -0.7], [0.9, -1.35]], t), 0.1];
    default: return [told.strains ? 0.42 : 0.18, told.strains ? 0.1 : 0.035];
  }
}

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed } = moment;
  const told = toldOf(moment);
  const stance = stanceOf(act, t, told.bank);
  const own = time + seed * 1.7;
  const floats = act === "idle" || act === "drift" ? 1 : act === "glide" ? 0.6 : 0;
  // It rides on the wind: a slow swell, and every few seconds a gust that shakes it, which is its habit.
  const gust = Math.max(0, Math.sin(own * 2.1)) ** 9 * floats;
  const swell = drift(own, seed, 0.45) * floats;
  const strain = told.strains && act === "idle" ? 1 : 0;
  rig.move("body", 0.05 * drift(own, seed + 3, 0.3) * floats, stance.up + 0.06 * swell, stance.forth - 0.05 * gust);
  rig.turn("body", stance.nod + 0.09 * swell - 0.22 * gust + 0.03 * strain * Math.sin(own * 31), 0.1 * drift(own, seed + 1, 0.4) * floats, stance.roll + 0.13 * drift(own, seed + 2, 0.5) * floats + (act === "drift" ? 0.16 * Math.sin(own * 2.9) : 0));

  const [bent, rattles] = wind(act, t, told);
  const beat = (side: number): number => rattles * (1 + 2.5 * gust) * (Math.sin(own * 47 + side) + 0.5 * Math.sin(own * 71 + side * 2));
  rig.turn("flapL", 0.05 * swell, bent + 0.2 * gust + beat(0), 0.02 * swell).turn("flapR", -0.05 * swell, -bent - 0.2 * gust - beat(1.3), 0.02 * swell);

  const alight = act === "windup" ? smooth(0.12, 0.3, t) : act === "swoop" ? 1 : 0;
  rig.turn("knot", 0, 0, own * 0.5).size("knot", 1 + 0.16 * alight + 0.03 * Math.sin(own * 5));
  // They open like a lid that goes up.
  const awake = Math.max(0.001, act === "windup" ? smooth(0.3, 0.46, t) : act === "swoop" ? 1 - smooth(0.6, 0.8, t) : 0);
  rig.size("pupils", awake < 0.01 ? 0.001 : 1, awake, awake);

  // Its tail: each bow does what the one above it did a moment ago.
  rig.turn("tail", 0, stance.twist);
  const lies = act === "lie" || act === "tumble" ? 1 : 0;
  const snakes = act === "glide" ? 0.17 : act === "idle" ? 0.09 : act === "drift" ? 0.13 : act === "swoop" ? 0.03 : 0.07;
  LINKS.forEach((link, i) => {
    const later = act === "swoop" || act === "lie" ? stance : stanceOf(act, Math.max(0, t - 0.022 * i), told.bank);
    const along = i === 0 ? later.tail : later.curl;
    const wave = snakes * Math.sin(own * 5.2 - i * 0.85) * (1 - lies);
    const sting = act === "windup" ? 0.05 * smooth(0.4, 0.5, t) * Math.sin(t * 44 - i) : 0;
    rig.turn(link, -along + 0.6 * snakes * floats * Math.sin(own * 3.4 - i * 0.7) + sting, 0, wave + lies * (0.24 * Math.sin(i * 1.7 + seed) + 0.05 * Math.sin(own * 7 - i)));
  });
  // Forwards it cuts with its point, not with its side.
  const turned = act === "windup" ? smooth(0.15, 0.42, t) : act === "swoop" ? 1 - smooth(0.6, 0.9, t) : 0;
  rig.turn("hook", 0, -1.45 * turned, 0.18 * Math.sin(own * 4.1) * (1 - turned)).size("hook", stance.hook);
  if (act === "death") rig.size("body", 1 - 0.45 * smooth(0.1, 0.9, t));
  if (act === "rise") rig.size("body", lerp(0.72, 1, smooth(0.1, 0.5, t)));
}

const base: Creature = {
  name: "kite", height: 1.5, shadow: 0.5, bones: BONES, parts: kiteParts, acts: ACTS, pose,
  // From its tail up.
  burns: [-0.94, 1.5],
  glow(act, t, moment) {
    const pulse = 0.1 * Math.sin(moment.time * 7 + moment.seed);
    const told = toldOf(moment);
    const lit = (weak: number, threat = 0, gone = 0): { weak: number; threat: number; gone: number } => ({ weak, threat, gone });
    switch (act) {
      case "windup": return lit(lerp(told.open ? 1 : 0.2, 1.7, smooth(0.08, 0.3, t)) + pulse, 2 * smooth(0.3, 0.8, t));
      case "swoop": return lit(1.7 + pulse, 2.4 * (1 - smooth(0.55, 0.8, t)));
      case "rest": return lit(told.open ? 1.35 + pulse : 0.2);
      case "tumble": case "lie": return lit(1.75 + 0.3 * Math.sin(moment.time * 11));
      case "mend": case "stagger": return lit(1.3 + pulse);
      case "death": return lit(1.6 * (1 - smooth(0.1, 0.5, t)), 0, smooth(0.15, 0.85, t));
      // On its string it glimmers and no more: nothing there to shoot at yet.
      default: return lit(told.open ? 1.15 + pulse : 0.2 + 0.4 * pulse);
    }
  },
  blend: (act) => ({ windup: 0.16, swoop: 0.05, rest: 0.1, flinch: 0.11, stagger: 0.14, tumble: 0.15, lie: 0.1, mend: 0.1, death: 0.08 })[act] ?? 0.32,
};
/** Paper and iron: folds stay sharp, tubes and the ball are round, and it stands out from the night a little. */
export const creature: Creature = finished(base, { crease: (bone) => (bone === "body" ? 24 : bone === "hook" ? 66 : 40), melt: 0.2, hollow: 0.5, around: 0.2, wear: 0.22, ground: 0, rim: 0.24 });

/** Its tail and its hook hurt, but a shot goes past them. */
export const loose = /tail|hook|pupils/;
export { effects } from "./kite-effects";
