import { bladeAt, reachAt, turned, WINDER } from "../../../src/levels/foes/winder";
import { type Act, lerp, type Moment, smooth, through } from "../../arena/creatures/rig";
import { between, type Foot, type Keys, mixed, posture, type Posture, type Three } from "./winder-rig";

/**
 * How the Winder moves: a swordsman of brass, quick and exact as long as his spring is tight, and slower with every blow.
 * All the seconds that the rules have to agree with are in `WINDER`.
 */

const TAU = Math.PI * 2;
const round = (x: number): number => x - Math.floor(x);
const [, SECOND, THIRD] = WINDER.slower;
const { wild: WILD } = WINDER;

/**
 * On guard: the right foot before him, and his hands at ten to two for whoever stands before him. As the spring runs
 * down so does what they show: a quarter to three after one blow, twenty to four after two.
 */
const GUARD: Posture = {
  root: [0, 0, 0, 0], hips: [0, -0.055, 0], lean: [0.03, 0.3, 0], chest: [0.03, 0.16, 0], head: [0, -0.42, 0], neck: [0],
  footL: [0.17, -0.2, 0, 0, 0.8], footR: [-0.12, 0.21, 0, 0, -0.1],
  armL: [0.78, -0.1, -0.2], armR: [-0.62, -0.5, 0.5], aimL: [0.6, 0.8, 0.12], aimR: [-0.52, 0.6, 0.55], flatL: [0, 0, 1], flatR: [0.3, 0, 1],
  tipR: [0, 1, 1, 0], grab: [0, 0.57, 0], key: [0],
};
/** The same with half a spring, and with hardly any. */
const TIRED = posture(GUARD, {
  hips: [0, -0.1, -0.02], lean: [0.06, 0.24, 0], chest: [0.2, 0.12, 0.02], head: [0.16, -0.32, 0.03],
  armL: [0.8, -0.4, -0.15], aimL: [0.95, 0.12, 0.2], armR: [-0.55, -0.7, 0.45], aimR: [-0.72, 0.04, 0.66],
});
const WEARY = posture(TIRED, {
  hips: [0, -0.15, -0.02], lean: [0.1, 0.18, 0], chest: [0.32, 0.1, 0.05], head: [0.3, -0.24, 0.08],
  armL: [0.65, -0.78, 0], aimL: [0.75, -0.6, 0.25], armR: [-0.5, -0.85, 0.25], aimR: [-0.68, -0.52, 0.5],
});

// ---------- The three blows ----------

/**
 * Drawn far back over the left foot, his elbow thrown up and the long hand hanging from it beside him, its broad side to
 * whoever it is meant for: as long as he holds it there, all of it can be seen. Only with the blow does the point come up.
 */
const DRAWN = posture(GUARD, {
  hips: [0.05, -0.32, -0.2], lean: [-0.05, -0.28, 0], chest: [-0.02, -0.46, 0.1], head: [0.06, 0.68, -0.08],
  footL: [0.19, -0.36, 0, 0, 0.95], footR: [-0.11, 0.16, 0, 0, -0.05],
  armR: [-0.8, 0.68, -0.15], aimR: [0.08, -0.86, 0.5], flatR: [0, 0.4, 1], armL: [0.75, 0.42, -0.45], aimL: [0.3, 1, -0.2], flatL: [0, 0, 1],
});
/** The whole of him one line behind the point. */
const LUNGED = posture(GUARD, {
  hips: [-0.03, -0.35, 0.32], lean: [0.22, 0.5, 0], chest: [0.24, 0.55, 0.02], head: [-0.34, -0.98, 0],
  footL: [0.2, -0.36, 0.02, 0.75, 0.9], footR: [-0.1, 0.66, 0, 0, 0],
  armR: [0.02, -0.02, 1], aimR: [0.03, -0.09, 1], flatR: [0.1, 1, 0], armL: [0.35, 0.12, -0.95], aimL: [0.25, 0.35, -1], flatL: [0, 1, 0.3],
});
const THRUST: Keys = [
  [0, DRAWN],
  [0.05, posture(LUNGED, { hips: [0, -0.24, 0.12], lean: [0.1, 0.1, 0], chest: [0.1, 0.05, 0], head: [-0.12, -0.12, 0], footL: [0.2, -0.36, 0.03, 0.5, 0.9], footR: [-0.1, 0.48, 0.1, -0.3, 0], armR: [-0.42, 0.4, 0.5], aimR: [0.12, -0.12, 1], armL: [0.85, 0.2, -0.3], aimL: [0.6, 0.6, -0.4] })],
  [WINDER.thrust.hits, LUNGED],
  // The weight runs on into the front knee.
  [0.155, posture(LUNGED, { hips: [-0.03, -0.41, 0.38], chest: [0.3, 0.58, 0.02], head: [-0.4, -1, 0], aimR: [0.03, -0.14, 1] })],
  [0.2, posture(LUNGED, { hips: [-0.02, -0.33, 0.28], chest: [0.2, 0.5, 0.02] })],
  [0.27, posture(TIRED, { hips: [0, -0.2, 0.12], lean: [0.12, 0.38, 0], footR: [-0.11, 0.42, 0.07, 0.1, -0.05], footL: [0.18, -0.28, 0, 0.3, 0.85], armR: [-0.4, -0.5, 0.75], aimR: [-0.42, -0.1, 0.8], armL: [0.8, 0, -0.4], aimL: [0.7, 0.6, -0.2] })],
  [WINDER.blow, TIRED],
];

/** The long hand far round behind his right shoulder, over his head's height: whoever sees it knows from where it comes. */
const HIGH = posture(GUARD, {
  hips: [-0.06, -0.17, -0.12], lean: [-0.05, -0.42, -0.03], chest: [-0.06, -0.62, -0.05], head: [0.08, 0.95, 0.04],
  footL: [0.16, 0.2, 0, 0, 0.35], footR: [-0.19, -0.27, 0, 0, -0.95],
  armR: [-0.78, 0.42, -0.45], aimR: [-0.62, 0.52, -0.6], flatR: [0, 0.2, 1], armL: [0.2, -0.2, 0.95], aimL: [-0.85, 0.12, 0.5], flatL: [0.1, 1, 0],
});
const SWUNG = posture(GUARD, {
  hips: [0.08, -0.24, 0.1], lean: [0.12, 0.62, 0.04], chest: [0.16, 0.9, 0.06], head: [-0.1, -1.1, 0],
  footL: [0.16, -0.475, 0, 0.35, 0.5], footR: [-0.13, 0.36, 0, 0, 0.1],
  armR: [0.72, -0.2, 0.5], aimR: [0.98, -0.12, -0.35], flatR: [0, 1, 0.1], armL: [0.62, 0.02, -0.8], aimL: [0.5, 0.5, -0.8],
});
const CUT: Keys = [
  [0, HIGH],
  [0.035, posture(HIGH, { hips: [-0.02, -0.2, 0], lean: [0.02, -0.1, 0], chest: [0.02, -0.42, 0], head: [0, 0.5, 0], footL: [0.16, 0.03, 0, 0, 0.4], footR: [-0.18, -0.12, 0.11, 0.3, -0.5], armL: [0.6, -0.1, 0.6] })],
  [0.085, posture(SWUNG, { hips: [0.02, -0.25, 0.08], lean: [0.12, 0.2, 0], chest: [0.12, 0.14, 0], head: [-0.05, -0.32, 0], footL: [0.16, -0.22, 0, 0.1, 0.45], footR: [-0.14, 0.24, 0.07, -0.2, 0], armL: [0.8, 0, -0.1] })],
  [0.135, SWUNG],
  [0.19, posture(SWUNG, { hips: [0.09, -0.28, 0.12], lean: [0.14, 0.7, 0.06], chest: [0.2, 1, 0.1], head: [-0.08, -1.15, 0], armR: [0.85, -0.1, 0.2], aimR: [0.72, 0, -0.75] })],
  [0.26, posture(WEARY, { hips: [0.03, -0.2, 0.04], lean: [0.12, 0.34, 0.03], chest: [0.26, 0.34, 0.06], footL: [0.17, -0.34, 0.05, 0.2, 0.7], footR: [-0.13, 0.3, 0, 0, 0], armR: [0.1, -0.7, 0.7], aimR: [0.7, -0.2, 0.7] })],
  [WINDER.blow, WEARY],
];

/** Wound up about himself, low, his back almost to the front and the long hand round behind his left side. */
const COILED = posture(GUARD, {
  hips: [0.13, -0.38, -0.12], lean: [0.14, 0.8, 0.08], chest: [0.22, 0.95, 0.14], head: [-0.12, -1.2, -0.1],
  footL: [0.24, -0.28, 0, 0, 0.9], footR: [-0.17, 0.26, 0, 0, 0.25],
  armR: [0.72, 0.02, 0.42], aimR: [0.86, 0.34, -0.45], flatR: [0, 0.1, 1], armL: [0.1, 0.62, -0.75], aimL: [-0.42, 0.95, -0.1], flatL: [0, 0, 1],
});
const SPENT = posture(GUARD, {
  hips: [-0.06, -0.3, 0.12], lean: [0.2, -0.4, -0.05], chest: [0.3, -0.55, -0.06], head: [0, 0.75, 0],
  footL: [0.14, 0.32, 0, 0, 0.1], footR: [-0.16, -0.435, 0, 0.45, -0.5],
  armR: [-0.92, -0.25, 0.1], aimR: [-0.86, -0.3, -0.42], flatR: [0, 1, -0.2], armL: [0.7, -0.15, 0.6], aimL: [0.4, -0.1, 0.9],
});
const BACK: Keys = [
  [0, COILED],
  [0.035, posture(COILED, { hips: [0.06, -0.38, 0.02], lean: [0.16, 0.56, 0.03], chest: [0.2, 0.8, 0.05], head: [-0.1, -1, 0], footL: [0.2, -0.1, 0.1, 0.3, 0.6], footR: [-0.16, 0.065, 0, 0, 0.1], armL: [0.6, 0, -0.7] })],
  [0.085, posture(SPENT, { hips: [0.03, -0.33, 0.24], lean: [0.24, 0.16, 0], chest: [0.3, 0.36, 0], head: [-0.2, -0.5, 0], footL: [0.16, 0.22, 0.07, -0.2, 0.3], footR: [-0.16, -0.185, 0, 0.15, -0.2], armL: [0.9, 0, 0] })],
  [0.135, SPENT],
  // The last of his strength carries him round further than he wanted; the left foot has to catch him, and he sinks on it.
  [0.19, posture(SPENT, { hips: [-0.1, -0.28, 0.2], lean: [0.26, -0.6, -0.12], chest: [0.32, -0.85, -0.16], head: [0.1, 1, 0.05], footL: [0.12, 0.36, 0.05, -0.2, 0.05], armR: [-0.8, -0.1, -0.55], aimR: [-0.5, -0.15, -0.9], armL: [0.9, 0.1, 0.4], aimL: [0.7, 0.5, 0.5] })],
  [0.245, posture(SPENT, { hips: [-0.04, -0.45, 0.17], lean: [0.3, -0.42, -0.04], chest: [0.56, -0.5, -0.05], head: [0.42, 0.6, 0.1], footL: [0.12, 0.38, 0, 0, 0.05], footR: [-0.16, -0.4, 0, 0.55, -0.5], armR: [-0.9, -0.4, -0.2], aimR: [-0.7, -0.6, -0.35], armL: [0.7, -0.65, 0.4], aimL: [0.4, -0.8, 0.5] })],
  [WINDER.blow, posture(WEARY, { hips: [-0.04, -0.27, 0.08], lean: [0.2, -0.25, -0.05], chest: [0.42, -0.3, -0.05], head: [0.25, 0.4, 0.05], footL: [0.12, 0.38, 0, 0, 0.05], footR: [-0.16, -0.36, 0, 0.3, -0.5], armR: [-0.8, -0.6, 0], aimR: [-0.6, -0.72, 0.1], armL: [0.6, -0.7, 0.4], aimL: [0.3, -0.7, 0.7] })],
];

// ---------- Run down ----------

const LAST = BACK[BACK.length - 1]![1];
/** The point of the long hand on the floor, a stick to lean on; everything else hangs. */
const STOPPED = posture(WEARY, {
  hips: [-0.03, -0.24, 0.02], lean: [0.16, -0.1, -0.03], chest: [0.55, -0.12, -0.06], head: [0.62, 0.12, 0.12],
  footL: [0.15, 0.26, 0, 0, 0.2], footR: [-0.16, -0.24, 0, 0.12, -0.45],
  armR: [-0.62, -0.72, 0.3], aimR: [-0.3, -0.9, 0.42], flatR: [0.6, 0, 0.8], tipR: [-0.52, 0.02, 0.6, 1], armL: [0.32, -0.95, 0.12], aimL: [0.08, -1, 0.05],
});
/** Bent over his stick, his short hand behind him at the key. */
const WINDS = posture(STOPPED, {
  hips: [-0.05, -0.19, 0], lean: [0.12, 0.04, -0.03], chest: [0.3, 0.1, -0.04], head: [0.22, 0.3, 0.05],
  footL: [0.2, 0.1, 0, 0, 0.55], footR: [-0.17, -0.08, 0, 0, -0.35], tipR: [-0.42, 0.02, 0.5, 1], armL: [0.8, -0.1, -0.5], aimL: [-0.3, 0.2, -0.9],
});
/** Four pulls: when the hand is in the loop, when it has pulled, and at which angle it takes hold. */
export const PULLS = [[0.2, 0.42, 0.57], [0.62, 0.86, 1], [1.08, 1.34, 0.57], [1.56, 1.84, 1]] as const;
const QUARTER = Math.PI / 2;

/** His hand at the key, and how far the key has come: a quarter with every pull. */
function pulling(t: number): { grab: Three; key: number; pull: number } {
  const n = Math.max(0, PULLS.findIndex(([, until]) => t < until + 0.06));
  const at = t > PULLS[3][1] + 0.06 ? 3 : n;
  const [from, until, angle] = PULLS[at]!;
  const before = at ? PULLS[at - 1]! : null;
  const pull = smooth(from, until, t);
  const reach = before ? smooth(before[1] + 0.06, from, t) : 1;
  const start = before ? before[2] - QUARTER : angle;
  const moves = before ? Math.sin(Math.PI * Math.min(1, reach)) : 0;
  const firm = (at ? 1 : smooth(0, from, t)) * (1 - smooth(1.86, 1.96, t));
  return { grab: [firm, lerp(start, angle, reach) - QUARTER * pull, 0.16 * moves + 0.05 * (1 - firm)], key: -QUARTER * (at + pull), pull: t < 1.9 ? pull * (1 - smooth(until, until + 0.1, t)) : 0 };
}

function winding(t: number): Posture {
  const { grab, key, pull } = pulling(t);
  // Each quarter is harder than the one before, and leaves him more upright.
  const full = smooth(0.2, 1.85, t);
  const heave = pull * (0.7 + 0.6 * full);
  const p = posture(WINDS, {
    hips: [-0.05 + 0.05 * heave, -0.19 + 0.1 * full - 0.055 * heave, 0], lean: [0.12 - 0.06 * full, 0.04 + 0.1 * heave, -0.03 - 0.07 * heave],
    chest: [0.3 - 0.2 * full + 0.1 * heave, 0.1 + 0.16 * heave, -0.04 - 0.16 * heave], head: [0.22 - 0.2 * full + 0.12 * heave, 0.3 + 0.12 * Math.sin(full * 9), 0.05 + 0.1 * heave],
    grab, key: [key],
  });
  const [into, out] = [smooth(0, 0.18, t), smooth(1.86, 2, t)];
  return mixed(mixed(p, TURNED_AWAY, 1 - into, ["hips", "lean", "chest", "head", "footL", "footR", "armL", "aimL", "tipR"]), posture(p, { hips: [0, -0.12, 0], chest: [0.02, 0.1, 0], head: [-0.05, 0.1, 0], tipR: [-0.42, 0.02, 0.5, 1] }), out);
}

// ---------- Turning away ----------

const TURNED_AWAY = posture(STOPPED, { footL: [0.2, 0.1, 0, 0, 0.55], footR: [-0.17, -0.08, 0, 0, -0.35], tipR: [-0.42, 0.02, 0.5, 1], chest: [0.42, 0, -0.05], head: [0.45, 0.2, 0.1] });
/** What stands on the floor stays where it is while the rules turn him: here it goes round the other way. */
function around([x, z]: readonly [number, number], turn: number): [number, number] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [x * c + z * s, -x * s + z * c];
}
function turning(t: number): Posture {
  const now = -WINDER.away * turned(t);
  const [from, to] = [STOPPED, TURNED_AWAY];
  /** A thing that stands, is lifted at one second and set down at another, seen from him who turns. */
  const set = (a: readonly [number, number], b: readonly [number, number], up: number, down: number, high: number): [number, number, number] => {
    const k = smooth(up, down, t);
    const last = around(b, -WINDER.away);
    const [x, z] = around([lerp(a[0], last[0], k), lerp(a[1], last[1], k)], -now);
    return [x, z, high * Math.sin(Math.PI * k)];
  };
  const foot = (a: Foot, b: Foot, up: number, down: number): Foot => {
    const [x, z, high] = set([a[0], a[1]], [b[0], b[1]], up, down, 0.09);
    const k = smooth(up, down, t);
    return [x, z, high, a[3] * (1 - k) + 0.35 * Math.sin(Math.PI * k), lerp(a[4], b[4] - WINDER.away, k) - now];
  };
  const [tx, tz, lift] = set([from.tipR[0], from.tipR[2]], [to.tipR[0], to.tipR[2]], 0.02, 0.24, 0.12);
  const p = mixed(from, to, smooth(0.05, 0.45, t));
  const busy = Math.sin(Math.PI * smooth(0, 0.5, t));
  return posture(p, {
    footR: foot(from.footR, to.footR, 0.02, 0.25), footL: foot(from.footL, to.footL, 0.25, 0.48), tipR: [tx, 0.02 + lift, tz, 1],
    hips: [p.hips[0], p.hips[1] - 0.05 * busy, p.hips[2]], chest: [p.chest[0], p.chest[1] - 0.2 * busy, p.chest[2] + 0.05 * busy], head: [p.head[0], p.head[1] - 0.35 * busy, p.head[2]],
    armL: [p.armL[0] + 0.5 * busy, p.armL[1], p.armL[2] + 0.3 * busy],
  });
}

// ---------- All that goes from key to key ----------

const REELS = posture(GUARD, {
  hips: [0.02, -0.12, -0.18], lean: [-0.16, 0.1, 0], chest: [-0.36, 0.2, 0.1], head: [-0.42, 0.1, 0.14], neck: [0.05],
  footR: [-0.16, 0.12, 0.08, -0.25, -0.1], armR: [-0.85, 0.35, 0.3], aimR: [-0.6, 0.75, 0.35], armL: [0.9, 0.3, 0], aimL: [0.8, 0.6, 0.2],
});
/** Down on his right knee, his head hanging out of its collar on the spring. */
const DAZED = posture(WEARY, {
  hips: [0.02, -0.5, -0.06], lean: [0.12, 0, 0.03], chest: [0.4, 0.1, 0.08], head: [0.25, 0, 0.25], neck: [0.13],
  footL: [0.18, 0.3, 0, 0, 0.35], footR: [-0.16, -0.5, 0, 1.25, -0.15],
  armR: [-0.7, -0.7, 0.2], aimR: [-0.75, -0.42, 0.5], armL: [0.6, -0.8, 0.25], aimL: [0.5, -0.8, 0.45], flatR: [0, 1, 0],
});
const HEAP = posture(DAZED, {
  hips: [0, -0.72, -0.05], lean: [0.1, 0, 0], chest: [0.5, 0, 0.1], head: [0.5, 0.1, 0.3], footL: [0.3, 0.16, 0, 0, 0.9], footR: [-0.3, 0.02, 0, 0.2, -0.9],
  armR: [-0.9, -0.5, 0.35], aimR: [-0.6, -0.35, 0.8], armL: [0.9, -0.55, 0.3], aimL: [0.5, -0.45, 0.8],
});
const stretched = (keys: Keys, by: number): Keys => keys.map(([t, p]) => [t * by, p] as const);

export const ACTS: Readonly<Record<string, Act & { keys?: Keys; strict?: boolean }>> = {
  idle: { seconds: 4, loops: true },
  tired: { seconds: 3, loops: true },
  walk: { seconds: 0.5, loops: true },
  trudge: { seconds: 0.6, loops: true },
  sidewalk: { seconds: 0.5, loops: true },
  rise: { seconds: 1.7, loops: false },
  windup: {
    seconds: WINDER.windup, loops: false, keys: [
      [0, GUARD],
      // Towards him first, by a hand's breadth, as if it were nothing.
      [0.13, posture(GUARD, { hips: [0, -0.1, 0.09], lean: [0.12, 0.4, 0], chest: [0.12, 0.28, 0], head: [-0.05, -0.62, 0], footR: [-0.12, 0.25, 0.05, -0.15, -0.1], armR: [-0.45, -0.75, 0.55], aimR: [-0.2, -0.45, 0.9], armL: [0.7, -0.4, 0.2], aimL: [0.6, 0.4, 0.5] })],
      [0.24, posture(DRAWN, { hips: [0.02, -0.16, -0.06], lean: [0, -0.1, 0], chest: [0.04, -0.2, 0], head: [0.02, 0.25, 0], footL: [0.18, -0.3, 0.05, 0.1, 0.9], footR: [-0.11, 0.2, 0, 0, -0.05], armR: [-0.95, -0.05, 0.25], aimR: [-0.25, -0.85, 0.5], armL: [0.85, 0.05, -0.1], aimL: [0.6, 0.8, 0.1] })],
      [0.35, DRAWN],
      // Held, and wound up a little further still.
      [WINDER.windup, posture(DRAWN, { hips: [0.06, -0.4, -0.28], lean: [-0.07, -0.32, 0], chest: [-0.05, -0.56, 0.14], head: [0.08, 0.82, -0.12], armR: [-0.74, 0.8, -0.25], aimR: [0.14, -0.8, 0.56] })],
    ],
  },
  thrust: { seconds: WINDER.blow, loops: false, strict: true, keys: THRUST },
  draw: {
    seconds: WINDER.windup * SECOND, loops: false, keys: stretched([
      [0, TIRED],
      [0.14, posture(TIRED, { hips: [0.03, -0.13, 0.05], lean: [0.1, 0.42, 0.02], chest: [0.2, 0.4, 0.04], head: [0.02, -0.7, 0], footL: [0.17, -0.2, 0, 0.25, 0.8], armR: [-0.05, -0.7, 0.7], aimR: [0.55, -0.3, 0.8], armL: [0.8, -0.1, -0.6] })],
      [0.3, posture(HIGH, { hips: [-0.02, -0.13, -0.03], lean: [0, -0.05, 0], chest: [0.02, -0.15, 0], head: [0.02, 0.2, 0], footL: [0.16, 0.05, 0.08, 0.1, 0.5], footR: [-0.15, -0.02, 0, 0, -0.4], armR: [-0.85, 0.1, 0.4], aimR: [-0.5, 0.75, 0.45], armL: [0.7, -0.1, 0.5], aimL: [0.2, 0.4, 0.9] })],
      [0.42, HIGH],
      [WINDER.windup, posture(HIGH, { hips: [-0.07, -0.21, -0.15], chest: [-0.05, -0.72, -0.06], head: [0.08, 1.05, 0.04], aimR: [-0.5, 0.48, -0.75] })],
    ], SECOND),
  },
  cut: { seconds: WINDER.blow * SECOND, loops: false, strict: true, keys: stretched(CUT, SECOND) },
  coil: {
    seconds: WINDER.windup * THIRD, loops: false, keys: stretched([
      [0, WEARY],
      [0.15, posture(WEARY, { hips: [-0.04, -0.1, -0.03], lean: [0.02, -0.05, -0.03], chest: [0.1, -0.35, -0.04], head: [0.1, 0.35, 0], armR: [-0.85, -0.4, 0.3], aimR: [-0.5, 0.15, 0.85], armL: [0.6, -0.5, 0.6], footR: [-0.14, 0.16, 0.05, 0.1, -0.1] })],
      [0.32, posture(COILED, { hips: [0.04, -0.22, -0.02], lean: [0.1, 0.3, 0.03], chest: [0.16, 0.3, 0.05], head: [-0.05, -0.5, 0], armR: [0.25, -0.35, 0.9], aimR: [0.92, 0.1, 0.35], armL: [0.7, -0.2, -0.6] })],
      [0.44, COILED],
      [WINDER.windup, posture(COILED, { hips: [0.15, -0.44, -0.16], chest: [0.24, 1.08, 0.18], head: [-0.12, -1.28, -0.12], aimR: [0.8, 0.42, -0.6] })],
    ], THIRD),
  },
  back: { seconds: WINDER.blow * THIRD, loops: false, strict: true, keys: stretched(BACK, THIRD) },
  // Three sinking jolts, each later than the one before, as a clock dies.
  stop: {
    seconds: WINDER.stop, loops: false, strict: true, keys: [
      [0, LAST],
      [0.1, posture(LAST, { hips: [-0.04, -0.29, 0.07], chest: [0.5, -0.26, -0.05], head: [0.4, 0.3, 0.05], tipR: [-0.6, 0.3, 0.45, 0.6] })],
      [0.17, posture(LAST, { hips: [-0.04, -0.25, 0.06], lean: [0.18, -0.2, -0.04], chest: [0.36, -0.24, -0.05], head: [0.2, 0.28, 0.05], footL: [0.13, 0.33, 0.03, -0.1, 0.12], footR: [-0.16, -0.26, 0.05, 0.3, -0.5], tipR: [-0.52, 0.1, 0.6, 1] })],
      [0.24, posture(STOPPED, { hips: [-0.03, -0.27, 0.05], chest: [0.44, -0.2, -0.05], head: [0.34, 0.25, 0.06], footR: [-0.16, -0.24, 0, 0.12, -0.5], armL: [0.45, -0.85, 0.3], aimL: [0.2, -0.85, 0.5] })],
      [0.42, posture(STOPPED, { hips: [-0.03, -0.24, 0.05], chest: [0.4, -0.2, -0.05], head: [0.3, 0.25, 0.06], armL: [0.45, -0.85, 0.3], aimL: [0.2, -0.85, 0.5] })],
      [0.49, posture(STOPPED, { hips: [-0.03, -0.28, 0.03], chest: [0.54, -0.14, -0.06], head: [0.55, 0.16, 0.1], aimL: [0.05, -0.9, 0.2] })],
      [0.72, posture(STOPPED, { hips: [-0.03, -0.24, 0.02], chest: [0.5, -0.12, -0.06], head: [0.5, 0.14, 0.1], aimL: [0.12, -0.95, -0.1] })],
      [WINDER.stop, STOPPED],
    ],
  },
  turn: { seconds: WINDER.turn, loops: false },
  wind: { seconds: WINDER.winds, loops: false },
  // Full to the brim: a jump round, and the long hand once through the air.
  ready: {
    seconds: WINDER.ready, loops: false, strict: true, keys: [
      [0, posture(WINDS, { hips: [0, -0.12, 0], chest: [0.02, 0.1, 0], head: [-0.05, 0.1, 0] })],
      [0.08, posture(GUARD, { hips: [0, -0.24, 0], lean: [0.12, 0, 0], chest: [0.24, 0, 0], head: [0.05, 0, 0], footL: [0.2, 0.05, 0, 0, 0.5], footR: [-0.17, -0.05, 0, 0, -0.3], armR: [-0.6, -0.7, -0.2], aimR: [-0.5, -0.5, 0.4], armL: [0.7, -0.6, -0.2], aimL: [0.6, -0.5, 0.4] })],
      [0.2, posture(GUARD, { root: [0.17, 0, 0, 0], hips: [0, 0, 0], lean: [-0.05, 0.1, 0], chest: [-0.16, 0, 0], head: [-0.1, -0.1, 0], footL: [0.17, -0.1, 0.02, 0.6, 0.6], footR: [-0.14, 0.05, 0.1, 0.5, -0.2], armR: [-0.7, 0.75, 0.1], aimR: [-0.35, 0.95, -0.3], armL: [0.9, 0.3, 0], aimL: [0.6, 0.8, 0] })],
      [0.33, posture(GUARD, { root: [0.03, 0, 0, 0], hips: [0, -0.04, 0], chest: [0, 0.1, 0], footL: [0.17, -0.2, 0, 0.25, 0.8], footR: [-0.12, 0.21, 0, 0.15, -0.1], armR: [-0.5, 0.2, 0.8], aimR: [0.1, 0.55, 1], armL: [0.8, 0.5, -0.3] })],
      [0.4, posture(GUARD, { hips: [0, -0.17, 0.02], lean: [0.08, 0.3, 0], chest: [0.12, 0.16, 0], armR: [-0.5, -0.75, 0.5], aimR: [-0.35, 0.12, 0.85], armL: [0.8, -0.3, 0], aimL: [0.8, 0.5, 0.2] })],
      [WINDER.ready, GUARD],
    ],
  },
  parry: { seconds: WINDER.parry, loops: false },
  "parry high": { seconds: WINDER.parry, loops: false },
  wild: { seconds: WILD.lasts, loops: false },
  daze: {
    seconds: WILD.daze, loops: false, keys: [
      [0, posture(REELS, { neck: [0.16], hips: [0.02, -0.16, -0.05], footL: [0.18, 0.2, 0, 0, 0.35], footR: [-0.16, -0.3, 0, 0.3, -0.15] })],
      [0.16, posture(DAZED, { hips: [0.02, -0.55, -0.04], chest: [0.6, 0.1, 0.08], head: [0.6, 0, 0.1], neck: [0.05] })],
      [0.32, posture(DAZED, { hips: [0.02, -0.48, -0.06], neck: [0.17] })],
      [0.84, DAZED],
      // He sets his head back into its collar, and gets up.
      [1.12, posture(DAZED, { hips: [0.02, -0.46, 0], chest: [0.3, 0, 0], head: [0.1, 0, 0.02], neck: [0], armL: [0.6, 0.5, 0.6], aimL: [-0.6, 0.6, -0.3] })],
      [1.3, posture(TIRED, { hips: [0, -0.24, 0.05], lean: [0.14, 0.1, 0], footL: [0.18, 0.1, 0.05, 0.1, 0.5], footR: [-0.14, 0, 0, 0.1, -0.1] })],
      [WILD.daze, TIRED],
    ],
  },
  flinch: {
    seconds: 0.24, loops: false, strict: true, keys: [
      [0, GUARD],
      [0.05, posture(GUARD, { hips: [0.03, -0.12, 0.13], lean: [0.06, 0.34, 0.05], chest: [-0.36, 0.42, 0.16], head: [-0.5, -0.3, 0.2], neck: [0.07], footR: [-0.12, 0.27, 0.03, -0.1, -0.1], armR: [-0.95, 0.15, 0], aimR: [-0.9, 0.35, -0.3], armL: [0.95, 0.25, -0.35], aimL: [0.85, 0.7, -0.3] })],
      // Thrown forward by it, he catches himself on the front foot, and his head comes after.
      [0.13, posture(GUARD, { hips: [0, -0.21, 0.08], lean: [0.16, 0.24, -0.02], chest: [0.3, 0.06, -0.06], head: [0.34, -0.36, -0.1], neck: [0.02], footR: [-0.12, 0.27, 0, 0, -0.1], armR: [-0.62, -0.62, 0.45], aimR: [-0.6, 0.12, 0.8], armL: [0.75, -0.5, 0.1], aimL: [0.75, 0.3, 0.6] })],
      [0.24, GUARD],
    ],
  },
  stagger: {
    seconds: 0.9, loops: false, strict: true, keys: [
      [0, GUARD],
      [0.09, REELS],
      [0.26, posture(REELS, { hips: [0, -0.2, -0.3], lean: [-0.1, 0.05, 0.04], chest: [-0.2, 0.1, 0.12], head: [0, 0, 0.2], neck: [0.09], footL: [0.18, -0.55, 0, 0, 0.7], footR: [-0.14, 0.18, 0, -0.35, -0.1], armR: [-0.95, 0.05, 0.1], aimR: [-0.75, 0.2, 0.6], armL: [0.95, -0.05, 0.1], aimL: [0.9, 0.2, 0.4] })],
      [0.46, posture(WEARY, { hips: [0, -0.24, -0.1], lean: [0.16, 0.1, 0], chest: [0.44, 0, -0.04], head: [0.4, -0.05, -0.1], neck: [0.01], footL: [0.18, -0.55, 0, 0.3, 0.7], footR: [-0.13, 0.2, 0, 0, -0.1], armR: [-0.6, -0.78, 0.2], aimR: [-0.3, -0.55, 0.8] })],
      [0.68, posture(TIRED, { footL: [0.18, -0.36, 0.06, 0.25, 0.75] })],
      [0.9, GUARD],
    ],
  },
  death: { seconds: 1.9, loops: false },
};

// ---------- What is worked out ----------

/** Seconds on his works: a hand rests, and then jumps. */
export const tick = (time: number, each_ = 0.5): number => {
  const k = time / each_;
  return Math.floor(k) + smooth(0, 0.24, round(k));
};

/** Out of the floor like a screw, straight as a post, the long hand upright before his face; then he salutes. */
function screwing(t: number): Posture {
  const k = Math.min(1, t / 0.98);
  const up = 1 - (1 - k) ** 1.8;
  const POST = posture(GUARD, {
    hips: [0, -0.01, 0], lean: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], footL: [0.09, 0, 0, 0, 0.35], footR: [-0.09, 0, 0, 0, -0.35],
    armR: [-0.25, -0.55, 0.7], aimR: [0.24, 1, 0.02], flatR: [0, 0, 1], armL: [0.3, -0.95, 0.05], aimL: [-0.12, -1, 0.02],
  });
  const landed = through([[0.9, 0], [1.02, 1], [1.16, 0]], t);
  const p = between([
    [0, POST], [1.02, POST],
    // The long hand up, then out and down to his side, and on guard.
    [1.2, posture(POST, { chest: [-0.08, 0, 0], head: [-0.1, 0, 0], armR: [-0.3, 0.55, 0.75], aimR: [0.12, 1, 0.12] })],
    [1.38, posture(POST, { hips: [0, -0.03, 0], lean: [0.02, 0.05, 0], chest: [0.12, -0.1, 0], head: [0.2, 0.05, 0], armR: [-0.95, -0.2, 0.3], aimR: [-0.8, -0.35, 0.6], armL: [0.6, -0.6, -0.3], aimL: [0.4, 0, -0.8], footR: [-0.1, 0.06, 0.05, 0.1, -0.2] })],
    [1.56, posture(GUARD, { hips: [0, -0.11, 0.02], chest: [0.1, 0.2, 0] })],
    [1.7, GUARD],
  ], t);
  // It comes in jolts, a thread at a time, and each is shorter.
  const jolt = 0.014 * Math.sin(t * 46) * (1 - smooth(0.7, 0.98, t)) * smooth(0, 0.1, t);
  return posture(p, { root: [-2.85 * (1 - up), -TAU * 2.25 * (1 - up), 0, 0], hips: [p.hips[0], p.hips[1] - 0.13 * landed, p.hips[2]], chest: [p.chest[0] + 0.16 * landed, p.chest[1] + jolt * 2, p.chest[2]], key: [-TAU * 2 * (1 - smooth(0.1, 1.5, t))] });
}

/** How far he has whirled round: five times, the last one slowly. */
export const whirlAt = (t: number): number => -TAU * 5 * (1 - (1 - Math.min(1, Math.max(0, t - WILD.warn) / (WILD.lasts - WILD.warn))) ** 1.7);
/** How he leans as it ends. */
const TILTED = [0.25 * Math.sin(WILD.lasts * 9), 0.25 * Math.cos(WILD.lasts * 9)] as const;
/** The key flies round backwards, faster and faster, and he with it; at last a top that wobbles and falls. */
function whirling(t: number): Posture {
  const { warn, lasts } = WILD;
  const [shakes, spins] = [smooth(0, 0.12, t) * (1 - smooth(warn, warn + 0.1, t)), smooth(warn - 0.05, warn + 0.14, t)];
  const buzz = Math.sin(t * 74);
  const SHOCK = posture(GUARD, {
    hips: [0.02 * buzz * shakes, 0.0, -0.02], lean: [-0.04, 0, 0], chest: [-0.24, 0.06 * buzz * shakes, 0.05 * buzz * shakes], head: [-0.3, 0.12 * Math.sin(t * 61) * shakes, 0.1 * buzz * shakes], neck: [0.07 + 0.03 * buzz * shakes],
    footL: [0.12, -0.05, 0, 0.45, 0.4], footR: [-0.12, 0.05, 0, 0.45, -0.4],
    armR: [-0.95, -0.1, 0.1], aimR: [-0.75, 0.65 + 0.12 * buzz * shakes, 0.2], armL: [0.95, -0.1, 0.1], aimL: [0.75, 0.65 - 0.12 * buzz * shakes, 0.2],
  });
  const over = smooth(lasts - 0.55, lasts, t);
  const TOP = posture(GUARD, {
    hips: [0, 0.0 - 0.1 * over, 0], lean: [0, 0, 0], chest: [0.02, 0, 0], head: [-0.05, 0, 0.1], neck: [0.12 + 0.02 * Math.sin(t * 30)],
    footL: [0.03, 0, 0, 1.0, 0.2], footR: [-0.2, 0.2, 0.42, 0.9, -0.5],
    armR: [-1, 0.05, 0], aimR: [-1, 0.1 + 0.16 * Math.sin(t * 11), -0.12], armL: [1, 0.05, 0], aimL: [1, 0.1 - 0.16 * Math.sin(t * 11), 0.12], flatR: [0, 1, 0], flatL: [0, 1, 0],
  });
  const p = mixed(mixed(GUARD, SHOCK, smooth(0, 0.09, t)), TOP, spins);
  const leans = 0.05 * spins + 0.2 * over;
  return posture(p, { root: [0, whirlAt(t), leans * Math.sin(t * 9), leans * Math.cos(t * 9)], key: [-(through([[0, 0], [warn, 9], [lasts, TAU * 4]], t))] });
}

/** Both hands run round like those of a clock whose time is up, and meet at twelve; then nothing holds him together. */
function dying(t: number): Posture {
  const run = smooth(0.1, 0.78, t);
  // Angles from noon, clockwise as whoever stands before him sees them.
  const minute = lerp(-1.9, TAU * 2, run) - TAU * 2;
  const hour = lerp(1.9, TAU, run) - TAU;
  const face = (a: number, out: number): Three => [Math.sin(a), Math.cos(a), out];
  const CLOCK = posture(GUARD, {
    hips: [0, 0.0, 0], lean: [-0.03, 0, 0], chest: [-0.16, 0, 0], head: [-0.22, 0, 0], neck: [0.02 + 0.14 * smooth(0.5, 0.8, t)], footL: [0.14, 0, 0, 0.4, 0.4], footR: [-0.14, 0, 0, 0.4, -0.4],
    armR: face(minute, 1.1), aimR: face(minute, 0.12), armL: face(hour, 0.9), aimL: face(hour, 0.1), flatR: [0, 0, 1], flatL: [0, 0, 1], key: [run * TAU * 3],
  });
  const p = mixed(GUARD, CLOCK, smooth(0, 0.14, t));
  const down = through([[0.86, 0], [1.1, 1.04], [1.2, 0.97], [1.32, 1]], t);
  const fell = mixed(p, HEAP, Math.max(0, Math.min(1.04, down)));
  const late = smooth(0.94, 1.3, t);
  const nods = Math.exp(-Math.max(0, t - 1.1) * 3.5) * Math.sin(Math.max(0, t - 1.1) * 17);
  return posture(fell, {
    neck: [lerp(p.neck[0], 0.19, smooth(0.86, 1, t)) + 0.05 * nods], head: [lerp(p.head[0], 0.75, late) + 0.25 * nods, fell.head[1], lerp(p.head[2], 0.4, late) + 0.2 * nods],
    armR: p.armR.map((n, i) => lerp(n, HEAP.armR[i]!, late)) as unknown as Three, aimR: p.aimR.map((n, i) => lerp(n, HEAP.aimR[i]!, late)) as unknown as Three,
  });
}

// ---------- On his feet ----------

interface Gait {
  stride: number;
  down: number;
  lands: number;
  high: number;
  off: number;
  tuck: number;
  heel: number;
}
/** Quick and high in the knee; with a slack spring short, low and dragging. */
const WALK: Gait = { stride: 1.5, down: 0.52, lands: 0.4, high: 0.2, off: 0.6, tuck: 0.5, heel: -0.22 };
const TRUDGE: Gait = { stride: 1.08, down: 0.62, lands: 0.32, high: 0.07, off: 0.5, tuck: 0.4, heel: -0.08 };
const ASIDE: Gait = { stride: 0.7, down: 0.56, lands: 0.2, high: 0.1, off: 0.25, tuck: 0.2, heel: 0 };
export const STRIDES = { walk: WALK.stride, trudge: TRUDGE.stride, sidewalk: ASIDE.stride } as const;

/** One foot in its round, 0 as it lands: along the way, up and roll. On the ground it goes back as fast as he goes forward. */
function step({ stride, down, lands, high, off, tuck, heel }: Gait, k: number): readonly [number, number, number] {
  const back = lands - stride * down;
  if (k < down) {
    const under = k / down;
    return [lands - stride * k, 0, under < 0.5 ? heel * (1 - smooth(0, 0.18, under)) : off * smooth(0.55, 1, under)];
  }
  const s = (k - down) / (1 - down);
  const pull = stride * (1 - down) * 0.35;
  const ahead = lerp(back, lands, s * s * (3 - 2 * s)) - pull * (s * (1 - s) ** 2 - s * s * (1 - s));
  return [ahead, high * Math.sin(Math.PI * s), s < 0.35 ? lerp(off, tuck, smooth(0, 0.35, s)) : lerp(tuck, heel, smooth(0.35, 0.9, s))];
}

function walking({ way, seed, time }: Moment): Posture {
  const phase = round(way / WALK.stride + seed * 0.37);
  const [bob, swing] = [Math.cos((phase * 2 - 0.12) * TAU), Math.cos((phase - 0.03) * TAU)];
  const foot = (side: number, k: number): Foot => {
    const [forth, up, roll] = step(WALK, round(k));
    return [0.115 * side, forth, up, roll, side > 0 ? 0.35 : -0.12];
  };
  const second = tick(time, 0.25);
  // The point stays on whom he comes for, whatever the rest of him does.
  return posture(GUARD, {
    hips: [0.025 * Math.sin((phase + 0.02) * TAU), -0.1 - 0.024 * bob, 0.02], lean: [0.1, 0.2 - 0.14 * swing, 0.03 * Math.sin(phase * TAU)], chest: [0.07 + 0.02 * bob, 0.14 + 0.2 * swing, -0.03 * Math.sin(phase * TAU)],
    head: [-0.1 - 0.02 * bob, -0.32 - 0.05 * swing, 0.03 * (Math.floor(second) % 2 ? 1 : -1)], footL: foot(1, phase), footR: foot(-1, phase + 0.5),
    armR: [-0.62, -0.5, 0.5 + 0.1 * swing], aimR: [-0.5, 0.52 + 0.04 * bob, 0.66], armL: [0.78, -0.1 + 0.06 * bob, -0.2 - 0.12 * swing], aimL: [0.6, 0.8, 0.12 - 0.14 * bob],
  });
}
function trudging({ way, seed }: Moment): Posture {
  const phase = round(way / TRUDGE.stride + seed * 0.37);
  const [bob, swing] = [Math.cos((phase * 2 - 0.1) * TAU), Math.cos((phase - 0.05) * TAU)];
  const foot = (side: number, k: number): Foot => {
    const [forth, up, roll] = step(TRUDGE, round(k));
    return [0.13 * side, forth, up, roll, side > 0 ? 0.4 : -0.15];
  };
  return posture(TIRED, {
    hips: [0.04 * Math.sin((phase + 0.02) * TAU), -0.14 - 0.03 * bob, 0.02], lean: [0.12, 0.14 - 0.1 * swing, 0.05 * Math.sin(phase * TAU)], chest: [0.26 + 0.05 * bob, 0.1 + 0.16 * swing, -0.05 * Math.sin(phase * TAU)],
    head: [0.12 + 0.07 * bob, -0.24, 0.06 * Math.sin(phase * TAU)], footL: foot(1, phase), footR: foot(-1, phase + 0.5),
    aimR: [-0.7, -0.02 - 0.07 * bob, 0.68], armL: [0.8, -0.42 + 0.08 * bob, -0.12 - 0.2 * swing], aimL: [0.95, 0.08 - 0.16 * bob, 0.22],
  });
}
/** Round him who is busy with others: small exact steps, the point always on him. */
function circling(t: number, { speed: { left }, time, seed }: Moment): Posture {
  const way = left < -0.05 ? -1 : 1;
  const phase = round((t * WINDER.aside) / ASIDE.stride);
  const foot = (side: number, k: number): Foot => {
    const [aside, up, roll] = step(ASIDE, round(k));
    return [0.15 * side + (aside + 0.02) * way, side * -0.1, up, roll, side > 0 ? 0.6 : -0.1];
  };
  const [bob, swing] = [Math.cos((phase * 2 - 0.1) * TAU), Math.sin(phase * TAU)];
  const second = tick(time + seed, 0.5);
  return posture(GUARD, {
    hips: [0.02 * swing * way, -0.1 - 0.02 * bob, 0], lean: [0.05, 0.3, -0.05 * way], chest: [0.05, 0.16, 0.03 * way + 0.03 * swing], head: [-0.02, -0.44, 0.02 * way],
    footL: foot(1, phase), footR: foot(-1, phase + 0.5), aimR: [-0.5 + 0.06 * Math.sin(second * 1.9), 0.58 + 0.06 * Math.cos(second * 2.3), 0.6], armL: [0.78, -0.1 + 0.05 * bob, -0.2],
  });
}

/** He stands as a clock does: only what counts the seconds moves. Once in a while he knocks on his own glass, and listens. */
function standing(t: number, { time, seed }: Moment): Posture {
  const at = round(t / 4 + seed * 0.37) * 4;
  const second = tick(time + seed * 0.31);
  const to = Math.floor(second) % 2;
  const air = Math.sin((at / 4) * TAU);
  const p = posture(GUARD, {
    hips: [0.012 * air, -0.06 - 0.008 * Math.cos((at / 2) * TAU), 0], chest: [0.03 + 0.015 * air, 0.16 + 0.02 * air, 0], head: [0.02, -0.42 + 0.1 * Math.sin(second * 2.1), 0.03 * (to ? 1 : -1)],
    aimR: [-0.52 + 0.03 * Math.sin(second * 1.7), 0.6 + 0.045 * (to ? 1 : -1), 0.55], aimL: [0.6 + 0.09 * (to ? 1 : -1), 0.8, 0.12],
  });
  const knocks = smooth(1.9, 2.25, at) * (1 - smooth(3.05, 3.4, at));
  const knock = Math.max(0, Math.sin((at - 2.3) * TAU * 3.2)) * smooth(2.28, 2.32, at) * (1 - smooth(2.9, 2.94, at));
  return mixed(p, posture(p, {
    chest: [0.12, 0.05, 0], head: [0.42, -0.2, 0.2 * smooth(2.7, 2.95, at)], armL: [0.75, -0.62, 0.5 + 0.12 * knock], aimL: [-0.86 - 0.05 * knock, 0.12, 0.34 - 0.2 * knock], flatL: [0, 1, 0], aimR: [-0.5, -0.35, 0.75],
  }), knocks, ["chest", "head", "armL", "aimL", "flatL", "aimR"]);
}
/** The same with a slack spring: each second pulls him up a little, and he sinks again. */
function sagging(t: number, { seed }: Moment): Posture {
  const at = round(t / 3 + seed * 0.37) * 3;
  const pull = Math.exp(-round(at / 1.5) * 1.5 * 2.6) * smooth(0, 0.08, round(at / 1.5) * 1.5);
  return posture(TIRED, {
    hips: [0, -0.12 + 0.03 * pull, -0.02], chest: [0.26 - 0.12 * pull, 0.12, 0.02], head: [0.24 - 0.16 * pull, -0.32, 0.05], aimR: [-0.72, -0.06 + 0.12 * pull, 0.66], aimL: [0.95, 0.02 + 0.3 * pull, 0.2],
  });
}

/** The long hand goes across whatever comes, and his legs know nothing of it. */
function parrying(t: number, high: boolean, moment: Moment): Posture {
  const moves = Math.hypot(moment.speed.ahead, moment.speed.left) > 0.25;
  const base = moves ? walking(moment) : GUARD;
  const flick = high
    ? posture(base, { chest: [base.chest[0] - 0.14, base.chest[1] + 0.1, base.chest[2] - 0.05], armR: [-0.42, 0.3, 0.86], aimR: [0.93, -0.3, 0.3], flatR: [0, 0.2, 1], armL: [0.9, 0.2, -0.3] })
    : posture(base, { chest: [base.chest[0] + 0.02, base.chest[1] - 0.3, base.chest[2] + 0.05], armR: [-0.3, -0.6, 0.74], aimR: [0.72, 0.72, 0.3], flatR: [0.2, -0.3, 1], armL: [0.9, 0.3, -0.2] });
  const struck = posture(flick, { aimR: flick.aimR.map((n, i) => n + (high ? [-0.1, -0.2, -0.42] : [-0.2, 0.1, -0.42])[i]!) as unknown as Three });
  const p = mixed(flick, struck, through([[0.03, 0], [0.07, 1], [0.15, 0]], t));
  return mixed(base, p, smooth(0, 0.035, t) * (1 - smooth(0.15, WINDER.parry, t)), ["chest", "armR", "aimR", "flatR", "armL"]);
}

// ---------- One posture for every moment ----------

/** How high the edge goes through the air at a moment of a cut, at full spring. */
export function edgeAt(act: "cut" | "back", s: number): number {
  const { turns: [from, to] } = WINDER[act];
  const k = (bladeAt(WINDER[act], s) - from) / (to - from);
  return act === "cut" ? lerp(1.6, 0.98, smooth(0, 0.6, k)) : lerp(1.2, 1.02, k);
}
/** The point runs along the very circle that the rules hurt on. */
function sweeping(p: Posture, act: "cut" | "back", t: number): Posture {
  const own = WINDER[act];
  const s = t / (act === "cut" ? SECOND : THIRD);
  const at = bladeAt(own, s);
  const firm = smooth(0.004, own.from + 0.012, s) * (1 - smooth(own.to + 0.004, own.to + 0.05, s));
  const r = reachAt(own, at) - 0.06;
  // Until then he shows its broad side; now it goes edge first.
  const flat = smooth(0, own.from, s) * (1 - smooth(own.to + 0.05, 0.32, s));
  return posture(p, { tipR: [Math.sin(at) * r, edgeAt(act, s), Math.cos(at) * r, firm], flatR: [lerp(p.flatR[0], 0, flat), lerp(p.flatR[1], 1, flat), lerp(p.flatR[2], 0, flat)] });
}

export function postureAt(act: string, t: number, moment: Moment): Posture {
  switch (act) {
    case "idle": return standing(t, moment);
    case "tired": return sagging(t, moment);
    case "walk": return walking(moment);
    case "trudge": return trudging(moment);
    case "sidewalk": return circling(t, moment);
    case "rise": return screwing(t);
    case "turn": return turning(t);
    case "wind": return winding(t);
    case "wild": return whirling(t);
    case "death": return dying(t);
    case "parry": case "parry high": return parrying(t, act === "parry high", moment);
  }
  const { keys, strict } = ACTS[act] ?? {};
  if (!keys) return standing(t, moment);
  let p = between(keys, t, strict);
  if (act === "cut" || act === "back") p = sweeping(p, act, t);
  // He comes nearer as he draws, if he has to: then his legs walk, and only the rest of him gathers.
  if (act === "draw" || act === "coil") {
    const walks = smooth(0.1, 0.8, moment.speed.ahead);
    if (walks > 0) p = mixed(p, trudging(moment), walks, ["hips", "footL", "footR"]);
  }
  // The strain of a spring that wants to go; and with each blow a turn of the key runs off.
  const slow = { windup: 1, draw: SECOND, coil: THIRD }[act];
  if (slow) {
    const held = smooth(0.34, 0.5, t / slow) * 0.011 * Math.sin(moment.time * (52 / slow));
    p = posture(p, { chest: [p.chest[0] + held, p.chest[1] + held * 0.7, p.chest[2]], hips: [p.hips[0] + held * 0.4, p.hips[1], p.hips[2]] });
  }
  const run = { thrust: 1, cut: SECOND, back: THIRD }[act];
  if (run) p = posture(p, { key: [TAU * smooth(0, 0.33, t / run)] });
  if (act === "daze") {
    // Out of the last of his whirl.
    if (t < 0.18) p = mixed(posture(whirling(WILD.lasts), { root: [0, 0, ...TILTED], key: [0] }), p, smooth(0, 0.18, t));
    const dizzy = smooth(0.2, 0.4, t) * (1 - smooth(0.8, 1.05, t));
    p = posture(p, { head: [p.head[0] + 0.3 * dizzy * Math.sin(t * 8.5), p.head[1], p.head[2] + 0.34 * dizzy * Math.cos(t * 8.5)], chest: [p.chest[0] + 0.05 * dizzy * Math.sin(t * 8.5 - 0.7), p.chest[1], p.chest[2] + 0.06 * dizzy * Math.cos(t * 8.5 - 0.7)] });
  }
  return p;
}

/** How far his wheels have come, as a turn: they rest where one tooth has taken the place of another. */
export function gearsAt(act: string, t: number, time: number): number {
  switch (act) {
    case "stop": return -QUARTER * through([[0, 0], [0.1, 1], [0.38, 1], [0.49, 2], [0.8, 2]], t);
    case "turn": return 0;
    case "wind": return QUARTER * 2 * (pulling(t).key / -QUARTER);
    case "wild": return -through([[0, 0], [WILD.warn, 20], [WILD.lasts, 60]], t);
    case "daze": return 0;
    case "death": return -through([[0, 0], [0.78, 40], [0.95, 41]], t);
    case "windup": case "thrust": return -QUARTER * tick(time, 0.12);
    case "draw": case "cut": case "tired": case "trudge": return -QUARTER * tick(time, 0.25);
    case "coil": case "back": return -QUARTER * tick(time, 0.4);
    default: return -QUARTER * tick(time, 0.25);
  }
}
