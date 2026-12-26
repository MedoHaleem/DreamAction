import { ROCKER } from "../../../src/levels/foes/rocker";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, type Moment, type Part, type Rig, smooth } from "../../arena/creatures/rig";
import type { Finish } from "./finish";
import { drift, ease, flow } from "./motion";
import { piece } from "./opera-chamber";
import { ARC, basketParts, KNOT, LOW } from "./rocker-basket";
import { timing } from "./rocker-effects";
import { HINGE, hoodParts } from "./rocker-hood";
import { between, carried, gathered, legBones, legParts, legs, stand, walking } from "./rocker-legs";
import { type Hold, holdAt, lags, type Spring, spellOf, within } from "./rocker-moves";
import { hookShape, rattleShape } from "./rocker-shape";
import { actsOf, lightOf } from "./terror-kit";

export { effects } from "./rocker-effects";

/** The Cradle-Spider: a bassinet under a mourning hood on six knitting needles. It rocks itself, and a rattle lies where a child should. */

const HIGH = 1.5;
const HOOK: Vec3 = [0.16, 0.885, -0.25];

const bones: Bone[] = [
  { name: "body", at: [0, ARC, 0] }, { name: "hood", parent: "body", at: HINGE }, { name: "skirt", parent: "hood", at: HINGE }, { name: "drape", parent: "hood", at: [0, 1.4, -0.1] },
  { name: "veil", parent: "body", at: [0.2, 0.97, 0.25] }, { name: "rattle", parent: "body", at: [0, 0.88, 0.02] },
  { name: "yarn", parent: "body", at: [-0.09, 0.95, 0.38] }, { name: "ends", parent: "yarn", at: KNOT }, { name: "tips", parent: "ends", at: [KNOT[0], LOW, 0.43] },
  { name: "hook", parent: "body", at: HOOK }, ...legBones,
];

function parts(): Part[] {
  const list: Part[] = [];
  const body = piece(list, "body");
  basketParts(list, body);
  hoodParts(list);
  rattleShape(piece(list, "rattle", "weak"), piece(list, "rattle"));
  hookShape(piece(list, "hook"), piece(list, "hook", "threat"), HOOK);
  legParts(list, body);
  return list;
}

export const finish: Finish = { crease: 70, rim: 0.28, melt: 0.02, hollow: 0.5, around: 0.2, wear: 0.25, grain: 0.1, ground: 0.12 };
export const loose = /^(leg|shin|point|yarn|ends|tips|hook|veil)/;

/** What hangs on it, and how: a stiff skirt, curtains, a light net, hair that swings long, and a rattle that rolls about. */
const HANGS: readonly Spring[] = [
  { of: ({ p, hood }) => p + hood, hz: 1.9, damp: 0.3 }, { of: ({ r, x }) => r + x * 1.5, hz: 1.7, damp: 0.28 }, { of: ({ y }) => y, hz: 1.8, damp: 0.4 },
  { of: ({ p, z }) => p - z * 1.5, hz: 1.5, damp: 0.26 }, { of: ({ r, x }) => r - x * 1.5, hz: 1.35, damp: 0.24 },
  { of: ({ p, z }) => p - z * 2, hz: 1, damp: 0.2 }, { of: ({ r, x }) => r - x * 2, hz: 0.95, damp: 0.2 },
  { of: ({ r }) => r, hz: 2.6, damp: 0.22 }, { of: ({ p }) => p, hz: 2.4, damp: 0.24 },
];
const within1 = (v: number, most: number): number => most * Math.tanh(v / most);

/** The two needles it lifts against him, and where they stab down. */
const RAISED = [[0.29, 0], [0.57, 1.03], [0.65, 1]] as const;
const { tune } = timing;

export const creature: Creature = {
  name: "rocker", height: HIGH, shadow: 0.7, bones, parts, acts: actsOf(timing),
  pose(rig, act, t, moment) {
    const { time, seed, speed } = moment;
    const lead = (back: number): Hold => holdAt(act, t, moment, back);
    const hold = lead(0);
    const [folds, tips, falls, drags, sways, trails, swings, rolls, nods] = lags(HANGS, lead) as [number, number, number, number, number, number, number, number, number];
    // While another act takes over, its needles stay in the step in which it stopped.
    const goes = act !== timing.gait ? 0 : moment.act !== act ? 1 : smooth(0.05, 0.9, Math.hypot(speed.ahead, speed.left));
    const [ahead, left] = [(goes * speed.ahead) / tune.speed, (goes * speed.left) / tune.speed];
    const surge = moment.surge ?? { ahead: 0, left: 0 };
    const [jerk, aside] = [0.35 * Math.tanh(surge.ahead / 30), 0.35 * Math.tanh(surge.left / 30)];
    // What it stopped with goes on in all that hangs on it.
    const ended = act === "idle" && moment.before?.act === timing.gait ? Math.exp(-1.3 * t) : 0;
    const spell = spellOf(time, seed);
    const idle = act === "idle" ? 1 : 0;

    rig.move("body", hold.x, hold.y, hold.z).turn("body", hold.p, hold.w, hold.r);
    rig.turn("hood", hold.hood, 0, 0.12 * tips);
    rig.turn("skirt", within1(0.55 * folds - 0.1 * ahead - 0.3 * jerk + ended * 0.2 * Math.sin(t * 11), 0.45), 0, within1(0.6 * tips - 0.1 * left - 0.3 * aside, 0.3));
    // It billows as it drops.
    const air = Math.max(0, falls);
    rig.size("skirt", 1 + 0.5 * air, 1 - 0.35 * air, 1 + 0.5 * air);
    rig.move("drape", within1(-0.16 * tips + 0.006 * drift(time, seed + 8, 0.5), 0.05), 0, within1(-0.14 * folds + 0.02 * ahead, 0.05));
    rig.turn("veil", within1(0.7 * drags - 0.08 * ahead - 0.3 * jerk + ended * 0.2 * Math.sin(t * 9 + 0.4), 0.35), 0, within1(0.7 * sways - 0.08 * left - 0.3 * aside + 0.02 * drift(time, seed + 6, 0.4), 0.3));

    // Hair hangs down whichever way the basket leans, comes last and swings longest. Where there is no room under it, it lies on the floor.
    const [tilt, list] = [-hold.p + trails * 0.9 - jerk + 0.02 * drift(time, seed + 9, 0.35), -hold.r + swings * 0.9 - aside + 0.03 * drift(time, seed + 11, 0.3)];
    const blown = { x: 0.34 * ahead, z: -0.34 * left };
    const room = Math.min(0.97, Math.max(0.04, KNOT[1] + hold.y) / 0.72);
    const lies = act === "rise" ? 0 : Math.acos(room) - Math.acos(0.97);
    // From the knot it goes down a little steeper, and then along the floor.
    const steep = 0.5 * lies;
    const flat = Math.acos(Math.min(1, Math.max(-0.05, (room * 0.625 - 0.29 * Math.cos(steep)) / 0.335))) * Math.min(1, lies * 4);
    const back = ended * Math.sin(t * 6.4);
    rig.turn("yarn", within1(0.3 * tilt, 0.14), 0, within1(0.45 * list + 0.2 * blown.z, 0.3));
    rig.turn("ends", within1(0.75 * tilt + 0.7 * blown.x - 0.42 * back, 0.7) - steep, 0, within1(0.6 * list + 0.8 * blown.z + 0.1 * back, 0.7) + 0.2 * lies);
    rig.turn("tips", within1(0.6 * trails + 0.5 * blown.x + goes * 0.12 * Math.sin((moment.trod ?? moment.way) * 7) - 0.45 * ended * Math.sin(t * 6.4 - 0.9), 0.6) - Math.max(0, flat - steep), 0, within1(0.6 * swings + 0.4 * blown.z + 0.05 * Math.sin(time * 1.6), 0.6) - 0.35 * lies);

    // The rattle: it is shaken in the warning, and by itself when nobody is there.
    const shakes = act === "windup" ? 0.24 * ease(0, 0.07, t) * (1 - ease(0.36, 0.5, t)) + 0.03 : 0.1 * idle * within(spell, 0.66, 0.78);
    const shown = act === "windup" ? flow([[0.4, 0], [0.58, 1.05], [tune.windup, 1]], t) : act === "cast" ? flow([[0, 1], [0.2, 0]], t) : 0;
    rig.move("rattle", 0, 0.09 * shown, 0.05 * shown).turn("rattle", within1(-1.1 * nods + 0.05 * drift(time, seed + 7, 0.3), 0.4), 0, within1(-1.2 * rolls, 0.4) + shakes * Math.sin(time * 44));

    // Only while it aims is the hook to be seen: it is drawn up out of the bedding, held up before the dark of the hood with its crook turned so that he can see it, and whipped over.
    const drawn = act === "windup" ? ease(0.24, 0.36, t) : act === "cast" ? 1 - ease(ROCKER.casts - 0.02, ROCKER.casts + 0.015, t) : 0;
    const angle = act === "cast" ? flow([[0, -1.45], [0.11, -0.2]], t) : flow([[0.26, 0], [0.5, -1.2], [0.6, -1.45], [0.7, -1.45]], t);
    const held = act === "windup" ? ease(0.28, 0.54, t) : 1;
    rig.size("hook", Math.max(0.01, drawn)).move("hook", 0.03 * held, 0.1 * held, 0.2 * held).turn("hook", angle, 0.9 * held * (act === "cast" ? 1 - ease(0, 0.08, t) : 1), -0.12 * held);
    needles(rig, act, t, moment, hold, goes, spell * idle);
  },
  // The rattle shines less than others do, or its light would drown the gold; and it burns only when the hood has shut.
  glow: (act, t) => {
    const all = lightOf(timing, act, t);
    const light = { ...all, weak: all.weak * 0.7 };
    if (act !== "death") return light;
    const gone = smooth(0.52, 1.15, t);
    return { ...light, gone, weak: 0.7 * (1 - gone) };
  },
  // It is off before one has seen it start; what it is hit by shows at once.
  blend: (act) => (act === "idle" ? 0.3 : act === timing.gait ? 0.2 : act === "windup" ? 0.25 : act === "rest" ? 0.2 : act === timing.strike ? 0.08 : 0.1),
};

function needles(rig: Rig, act: string, t: number, moment: Moment, hold: Hold, goes: number, spell: number): void {
  legs.forEach((leg, i) => {
    const { s, row } = leg;
    const front = row === 0;
    let [x, y, z] = [0, 0, 0];
    // While the hood looks, one needle knocks on the floor.
    if (spell && s > 0 && front) y = 0.075 * Math.sin(Math.PI * 3 * ease(0.8, 0.93, spell)) ** 2;
    if (act === "stagger" && row !== 1 && (row === 0) === (s > 0)) y = 0.12 * Math.sin(Math.PI * ease(0.1 + 0.06 * i, 0.38 + 0.05 * i, t)) ** 2;
    if (act === "death") [x, y] = [s * 0.2 * ease(0.08 + 0.03 * i, 0.4, t), 0.05 * Math.sin(Math.PI * ease(0.05 + 0.02 * i, 0.3, t)) ** 2];
    if (act === "rise") y = hold.y * (1 - ease(0.4, 0.66, t));
    // Where they came down in the blow, there they stay until it goes on.
    const stabs = front ? (act === "cast" ? 1 : act === "rest" ? 1 - ease(0.5 + (s > 0 ? 0.2 : 0), 0.72 + (s > 0 ? 0.2 : 0), t) : 0) : 0;
    if (act === "rest" && front) y += 0.09 * Math.sin(Math.PI * stabs) ** 2;
    [x, z] = [x + s * 0.07 * stabs, z + 0.2 * stabs];
    const set = moment.before?.act !== timing.gait || act === timing.gait || act === "rise" ? { share: goes, up: 0 } : act === "flinch" ? { share: 1, up: 0 } : gathered(leg, moment, t);
    const ground = walking(leg, moment, set.share, [x, y + set.up, z]);
    const lifts = !front ? 0 : act === "windup" ? flow(RAISED, t - (s > 0 ? 0 : 0.03)) : act === "cast" ? 1 - ease(0, 0.21 + (s > 0 ? 0.03 : 0), t) : 0;
    const shivers = 0.012 * lifts * Math.sin(t * 43 + s);
    const raised = between(ground, { foot: [s * 0.74, 1.27 + shivers, 0.8 + shivers], up: [-s * 0.15, -0.8, -0.42], out: 0.7 }, lifts);
    // Dead spiders draw in their legs: so it lies while it is broken, so it comes up out of the floor, and so it ends.
    const turnOf = 0.035 * i;
    const curl = act === "broken" ? flow([[0.02 + turnOf, 0], [0.3 + turnOf, 1.03], [0.4 + turnOf, 1], [timing.broken - 0.62 + turnOf, 1], [timing.broken - 0.3 + turnOf, 0]], t)
      : act === "rise" ? 1 - ease(0.36 + turnOf, 0.64 + turnOf, t) : act === "death" ? ease(0.3 + turnOf, 0.7 + turnOf, t) : 0;
    if (curl <= 0) return stand(rig, leg, raised);
    // Now and then a shudder goes through them.
    const clench = act === "broken" ? 0.05 * Math.sin(t * 2.6 + i * 1.9) + 0.035 * Math.max(0, Math.sin(t * 4.4 + i)) ** 4 * Math.sin(t * 31 + i * 2.3) : 0;
    // Out of the floor their points come first.
    const pokes = act === "rise" ? 0.3 * (1 - ease(0.15, 0.45, t)) : 0;
    const folded = carried(rig, [s * (([0.22, 0.28, 0.24][row] ?? 0) + clench), 1.13 + clench + pokes, [0.3, 0.06, -0.2][row]!], [s * ([0.5, 0.6, 0.48][row]! + 0.5 * clench), 0.88, [0.42, 0.06, -0.38][row]!]);
    stand(rig, leg, between(raised, folded, curl));
  });
}
