import { HEAVE, WASHING } from "../../../src/levels/foes/washing";
import { type Act, type Glow, type Moment, smooth, through } from "../../arena/creatures/rig";
import { CALM, change, type Course, type Key, led, mirrored, mix, type Posture } from "./washing-cloth";

/** What Washing does, act by act. The seconds are those of its rules. */

const share = (v: number): number => v - Math.floor(v);
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
/** 0 at both ends, 1 in the middle. */
const hump = (from: number, to: number, v: number): number => Math.sin(Math.PI * clamp((v - from) / (to - from), 0, 1));

// ---------- Stands that acts have in common ----------

/** In the air, held up by nothing: what it starts from and comes back to. */
const FREE = change(CALM, { rope: 1, nod: 0.08, headNod: 0.06, wave: 0.04, y: 0.02, both: { up: -1.3, out: 1.45 } });
/** On its rope between real sheets: flat, and nothing of it but two dents and a peg. */
const HUNG = change(CALM, { open: 1, broad: 0, wide: 1.36, sag: -0.03, face: 0.06, headZ: -0.106, headY: 0.03, wave: 0.012, both: { out: 3.1, up: -1.5, bends: 0, rises: 0, size: 0.1 } });
/** On the floor, where its sleeves have to carry it. */
const LOW = change(CALM, {
  y: -0.84, z: 0.12, nod: 0.3, floor: 1, flare: 0.25, rope: 1, wide: 0.86, sag: 0.05, headNod: -0.3, headZ: 0.02, headY: 0.04, driftZ: -0.2, wave: 0.02,
  left: { holds: 1, x: 0.58, y: 0.09, z: 0.7, slack: 0.35 }, right: { holds: 1, x: -0.58, y: 0.09, z: 0.5, slack: 0.35 },
});
/** Wide open before it throws itself at him. */
const SPREAD = change(CALM, {
  open: 1, broad: 1, wide: 1.42, sag: 0.03, cup: -0.3, lift: 0.5, nod: -0.3, y: 0.2, z: -0.14, rope: 0.15, gape: 0.7, headZ: 0.06, headY: 0.05, headNod: 0.12, wave: 0.02, flap: 0.012,
  both: { out: 1.5, up: 0.42, bends: -0.25, rises: 0.5, long: 1.12 },
});
/** How big the ember points in its eyes grow before it strikes: as wide as the sockets. */
const STARES = 2.3;
/** The held moment before the wrap: as wide as it gets, leaning back, and he looks into both cuffs. */
const OPENED = change(SPREAD, { cup: -0.42, nod: -0.36, z: -0.2, wide: 1.5, stares: STARES, both: { offers: 1.25, long: 1.2 } });
/** The end of its flight, when nobody was there: its arms close on nothing. */
const CLOSES = change(SPREAD, { cup: 0.7, hug: 0.6, lift: 0, nod: 0.1, z: 0.12, y: -0.04, wide: 1, driftZ: 0.1, headNod: 0.2, stares: 1.8, both: { out: 0.3, up: -0.15, bends: 1.75, rises: 0, long: 1.12 } });
/** Closed round him. */
const HUGS = change(CALM, {
  open: 1, broad: 1, hug: 1, wide: 1, nod: 0.05, y: 0.04, rope: 1, headZ: 0.06, headY: 0.1, headNod: 0.42, wave: 0.008, sag: 0.03,
  both: { out: -0.35, up: -0.32, bends: 2.3, rises: 0.1, long: 0.98 },
});
/** Its left sleeve reared up beside it like a snake, the open cuff turned to him; the other hangs back out of the way. */
const COILED = change(FREE, {
  turn: 0.5, tip: 0.16, nod: -0.16, y: 0.07, twist: -0.5, headLook: -0.48, headTip: -0.12, headNod: 0.1, wide: 1.06, gape: 0.35, wave: 0.02, stares: STARES,
  left: { out: 1.45, up: 0.5, bends: 0, rises: 0.4, long: 1.22, offers: 1.95 }, right: { out: 1.9, up: -1.1, bends: 0.1, rises: 0.1, long: 1 },
});
/** The same at its tightest, on the frame before it flies. */
const COCKED = change(COILED, { turn: 0.66, tip: 0.2, y: 0.1, nod: -0.22, twist: -0.62, headLook: -0.62, left: { out: 1.7, up: 0.6, bends: -0.1, long: 1.28, offers: 2.35 } });
/** Nothing in it any more. */
const HEAPED = change(CALM, {
  heap: 1, floor: 1, pegs: 1, rope: 1, gape: 1, wave: 0,
  left: { out: 1.1, up: -0.42, bends: -0.9, rises: 0.42, long: 0.92 }, right: { out: 0.75, up: -0.42, bends: 0.9, rises: 0.42, long: 0.9 },
});

// ---------- Rounds that go on ----------

/** Seconds of one round of the idle: it breathes three times, and once it feels for the peg that it hangs on so much. */
const ROUND = 5.4;
const idle: Course = (_, { time, seed }) => {
  const round = share(time / ROUND + seed * 0.37);
  const breath = Math.sin((time / ROUND) * Math.PI * 6 + seed * 2.3);
  const feels = smooth(0.42, 0.52, round) * (1 - smooth(0.74, 0.86, round));
  const taps = feels * Math.max(0, Math.sin((round - 0.52) * Math.PI * 2 * 9)) * Number(round > 0.52 && round < 0.74);
  const looks = 0.3 * Math.sin((time / ROUND) * Math.PI * 2 + seed) * (1 - feels);
  return change(FREE, {
    y: 0.02 + 0.03 * breath, wide: 1 + 0.025 * breath, flare: 0.05 * breath, tip: 0.03 * Math.sin(time * 0.9 + seed), turn: 0.06 * Math.sin(time * 0.7 + seed * 3) + 0.1 * feels,
    headLook: looks + 0.1 * feels, headNod: 0.06 + 0.05 * breath + 0.38 * feels, headTip: 0.12 * feels, wave: 0.045,
    left: { up: -1.3 + 0.07 * breath, out: 1.45 }, right: { up: -1.3 + 0.07 * breath, holds: feels, x: 0.05 + 0.02 * taps, y: 0.95, z: 0.6 - 0.07 * taps, slack: -0.35 },
  });
};

/** The beat of its rules: up and down, and its sides with it. */
const swell = ({ time, seed }: Moment): number => time * 2.6 + seed * 1.9;
const glide: Course = (_, moment) => {
  const { speed, time } = moment;
  const [k, s] = [clamp(speed.ahead / WASHING.floats, -1, 1.2), clamp(speed.left / WASHING.floats, -1.1, 1.1)];
  const [up, late] = [Math.sin(swell(moment)), Math.sin(swell(moment) - 0.9)];
  const fast = Math.min(1, Math.hypot(k, s));
  return change(FREE, {
    nod: 0.08 + 0.4 * k - 0.06 * up, tip: 0.3 * s, turn: 0.05 * Math.sin(time * 1.3 + moment.seed), z: 0.05 * k, y: 0.02 * late,
    driftZ: -0.5 * k, driftX: -0.42 * s, flare: 0.12 * late * fast, wide: 1.02 + 0.05 * late, wave: 0.05 + 0.04 * fast, flap: 0.016 * fast,
    headNod: 0.04 - 0.34 * k, headTip: -0.18 * s, headLook: -0.12 * s,
    left: { out: 1.5 + 0.95 * k, up: -1.25 + 0.42 * fast + 0.26 * late * fast, bends: 0.5 - 0.7 * fast, rises: 0.15 + 0.3 * late * fast },
    right: { out: 1.5 + 0.95 * k, up: -1.25 + 0.42 * fast + 0.26 * late * fast, bends: 0.5 - 0.7 * fast, rises: 0.15 + 0.3 * late * fast },
  });
};
/** Along its rope like a curtain: the pegs run ahead, and all that hangs on them comes after. */
const slide: Course = (_, { time, seed, speed }) => {
  const k = clamp(speed.left / WASHING.slides, -1.1, 1.1);
  const fast = Math.min(1, Math.abs(k));
  const sway = Math.sin(time * 1.7 + seed);
  // Every peg jumps a little over the rope's turns.
  const jolt = fast * 0.012 * Math.sin(time * 34);
  return change(CALM, {
    y: jolt, tip: 0.05 * k + 0.012 * sway, wide: 1 - 0.13 * fast, sag: 0.07 * fast, driftX: -0.66 * k + 0.03 * sway * (1 - fast), driftZ: 0.04 * sway * (1 - fast), flap: 0.03 * fast, wave: 0.03 + 0.05 * fast,
    headX: 0.03 * k, headTip: 0.24 * k, headLook: 0.18 * k, headNod: 0.05 + 0.04 * sway, rope: 0,
    left: { out: 1.3 - 2.6 * Math.max(0, k), up: -1.42 + 0.62 * fast, bends: 0.9 * (1 - fast) }, right: { out: 1.3 + 2.6 * Math.min(0, k), up: -1.42 + 0.62 * fast, bends: 0.9 * (1 - fast) },
  });
};
const hang: Course = (_, { time, seed }) => {
  // As the sheets beside it sway: see `rooftops-cloth.ts`.
  const beat = time * 1.5 + seed * 1.7;
  // Now and then something in it turns after him.
  const peeks = smooth(0.8, 0.98, Math.sin(time * 0.8 + seed));
  return change(HUNG, { driftZ: 0.05 * Math.sin(beat) + 0.02 * Math.sin(beat * 2.3 + seed), driftX: 0.02 * Math.sin(beat * 0.7), face: 0.06 + 0.16 * peeks, headZ: -0.106 + 0.033 * peeks, headLook: 0.12 * peeks });
};
/** Metres its rules bring it on with both sleeves, one after the other. */
const PULL = WASHING.hauls * 0.55 * HEAVE * 2;
const crawl: Course = (t, { way, seed, time }) => {
  const round = way / PULL + seed * 0.37;
  /** A cuff lies where it was put down, while the body is drawn past it; then it flies on. */
  const cuff = (n: number): { z: number; y: number; hold: number } => {
    const k = share(round + n / 2);
    return k < 0.6 ? { z: 0.92 - k * PULL, y: 0.085, hold: 1 } : { z: 0.92 - 0.6 * PULL + 0.6 * PULL * smooth(0.6, 1, k), y: 0.085 + 0.26 * hump(0.6, 1, k), hold: 0 };
  };
  const [l, r] = [cuff(0), cuff(1)];
  const heave = Math.cos((t * Math.PI * 2) / HEAVE);
  const sides = Math.sin(round * Math.PI * 2);
  return change(LOW, {
    y: LOW.y + 0.05 * heave, nod: LOW.nod - 0.08 * heave, tip: 0.1 * sides, turn: -0.14 * sides, headNod: LOW.headNod + 0.1 * heave, headLook: 0.16 * sides, headTip: 0.08 * Math.sin(time * 2.3), driftZ: -0.3 - 0.1 * heave,
    left: { z: l.z, y: l.y }, right: { z: r.z, y: r.y },
  });
};

// ---------- Movements with a beginning and an end ----------

const wake: Course = (t, { time }) => {
  const shiver = hump(0, 0.34, t) * Math.sin(time * 70);
  const p = led([
    [0, HUNG],
    // Its face comes through the cloth first.
    [0.3, change(HUNG, { face: 0.9, headZ: 0.02, headNod: 0.35, sag: 0.06, open: 0.86, wide: 1.2 }), "in"],
    [0.52, change(CALM, { wide: 0.86, sag: 0.1, y: -0.12, slim: 0.25, open: 0.18, broad: 0.2, headNod: 0.5, both: { out: 1.2, up: -1.35, size: 0.9 } })],
    [0.74, change(FREE, { y: 0.14, nod: -0.14, wide: 1.12, flare: 0.22, headNod: -0.22, both: { out: 1.5, up: -0.1, rises: 0.4 } }), "out"],
    [WASHING.waking, FREE],
  ], t);
  return change(p, { tip: p.tip + 0.02 * shiver, headLook: 0.08 * shiver });
};
const rise: Course = (t, { time }) => {
  const rolled = change(CALM, { gather: 1, wide: 0.45, face: 0.05, headZ: -0.3, headY: 0.18, flare: -0.3, rope: 0.4, both: { long: 0.25, size: 0.3, up: -0.4 } });
  const p = led([
    [0, change(rolled, { wide: 0.16 })],
    [0.14, change(rolled, { wide: 1.08 }), "out"],
    [0.24, rolled],
    // It drops open, all of it at once, and swings back up.
    [0.46, change(CALM, { gather: -0.06, flare: 0.2, wide: 1, face: 0.4, headZ: -0.1, y: -0.05, both: { long: 0.8, size: 0.9, up: -1.5 } }), "in"],
    [0.62, change(CALM, { gather: 0.09, flare: -0.05, y: 0.04, headNod: 0.4, both: { up: -0.95, out: 1.5 } }), "out"],
    [WASHING.rising, change(CALM, { rope: 0.5 })],
  ], t);
  return change(p, { headTip: 0.05 * hump(0.5, 0.8, t) * Math.sin(time * 40) });
};
const windup: Course = (t, { time }) => {
  const strain = smooth(0.36, 0.6, t);
  const p = led([
    [0, FREE],
    // It draws itself in, with its sleeves round itself, and sinks.
    [0.2, change(FREE, { wide: 0.74, slim: 0.36, nod: 0.3, y: -0.14, z: -0.04, flare: -0.18, headNod: 0.42, both: { out: 0.55, up: -0.85, bends: 1.9, rises: 0.9 } })],
    [0.38, change(SPREAD, { y: 0.27, lift: 0.62, stares: STARES, both: { offers: 0.7 } }), "out"],
    [0.65, OPENED],
  ], t);
  return change(p, { tip: 0.012 * strain * Math.sin(time * 62), headTip: 0.03 * strain * Math.sin(time * 71) });
};
const wrap: Course = (t) => led([
  [0, OPENED],
  // Its hem and both its sides overtake it: a wave with him under it, and still as wide as it was.
  [0.07, change(SPREAD, { cup: 0.25, lift: 0.5, nod: -0.2, z: 0.02, y: 0.12, driftZ: 0.35, wide: 1.5, headZ: 0.12, headNod: -0.1, stares: STARES, both: { out: 1.25, up: 0.35, rises: 0.1, long: 1.25, offers: 0.8 } }), "in"],
  [0.2, change(SPREAD, { cup: 1, lift: 0.4, nod: -0.04, z: 0.18, y: 0.06, driftZ: 0.75, wide: 1.45, headZ: 0.14, headNod: 0, stares: STARES, both: { out: 0.8, up: 0.2, bends: 0.2, rises: -0.1, long: 1.3, offers: 0.3 } }), "even"],
  [0.4, change(SPREAD, { cup: 1.05, hug: 0.15, lift: 0.22, nod: 0.02, z: 0.2, y: 0.02, driftZ: 0.62, wide: 1.2, headZ: 0.1, headNod: 0.08, stares: STARES, both: { out: 0.5, up: 0.04, bends: 0.7, rises: 0, long: 1.25 } }), "even"],
  [WASHING.wrap.lasts, CLOSES, "out"],
], t);
const hug: Course = (t, { time }) => {
  // It squeezes him three times, each time as if it wrung him out.
  const squeeze = hump(0.12, 0.42, t) + hump(0.46, 0.76, t) + hump(0.8, 1.06, t);
  const p = led([
    [0, change(HUGS, { hug: 0.6, cup: 0.6, headNod: 0.1, stares: STARES, both: { out: 0.3, up: -0.1, bends: 1.8, long: 1.15 } })],
    [0.11, HUGS, "out"],
    [1.06, HUGS],
    [1.2, change(HUGS, { hug: 0.8, headNod: 0.2, both: { out: 0.1, bends: 1.9 } })],
  ], t);
  return change(p, {
    wide: 1 - 0.14 * squeeze, sag: 0.03 + 0.035 * squeeze, slim: squeeze, flare: 1 - 0.5 * squeeze, y: p.y - 0.07 * squeeze, twist: 0.2 * squeeze * Math.sin(t * 11), headLook: 0.3 * Math.sin(t * 6.2) * smooth(0.1, 0.3, t), headTip: 0.16 * Math.sin(t * 6.2 + 1), headY: p.headY - 0.04 * squeeze, tip: 0.05 * Math.sin(t * 9) * squeeze,
    flap: 0.006, wave: 0.01 + 0.004 * Math.sin(time * 9),
  });
};
const tangle: Course = (t) => {
  // Tied up in itself: thin as a wrung towel, its own sleeves round it, and only the face still looks out.
  const wound = change(FREE, { slim: 0.55, wide: 0.7, y: -0.06, nod: 0.06, headNod: 0.12, headZ: 0.05, gape: 0.8, stares: 0.7, both: { out: 0.5, up: -0.55, bends: 3.4, rises: -0.25, long: 1.08 } });
  const p = led([
    [0, CLOSES],
    [0.22, change(wound, { slim: 0.4, y: -0.14, nod: 0.16, headNod: 0.3, both: { up: -0.35 } })],
    [0.6, change(wound, { y: 0.1, slim: 0.62 }), "out"],
    [0.92, change(wound, { y: -0.12, slim: 0.72, wide: 0.6 })],
    // It bursts open, further than it hangs, and swings back into its folds.
    [1.06, change(FREE, { y: 0.13, nod: -0.16, flare: 0.42, wide: 1.16, gape: 0.6, headNod: -0.25, stares: 1.1, both: { out: 1.55, up: 0.22, bends: -0.2, rises: 0.2, long: 1.18 } }), "out"],
    [1.22, change(FREE, { y: -0.08, nod: 0.12, flare: -0.06, wide: 0.95, headNod: 0.36, both: { up: -1.36, out: 1.35 } })],
    [WASHING.tangled, FREE],
  ], t);
  // Its own swing turns it twice round itself; the hem comes after and stays behind, until it lets go.
  const tied = smooth(0.62, 0.7, t) * (1 - smooth(0.88, 0.95, t));
  const giddy = smooth(1.02, 1.1, t) * (1 - smooth(1.15, WASHING.tangled, t));
  const tugs = Math.sin((t - 0.62) * 26);
  return change(p, {
    turn: Math.PI * 2 * through([[0, 0], [0.66, 2.05], [0.92, 1.95], [1.1, 2.07], [WASHING.tangled, 2]], t), twist: -1.75 * smooth(0.05, 0.6, t) * (1 - smooth(0.9, 1.04, t)),
    tip: 0.13 * tied * tugs + 0.1 * giddy * Math.sin(t * 15), headLook: p.headLook + 0.35 * tied * Math.sin((t - 0.62) * 17) + 0.4 * giddy * Math.sin(t * 15), headTip: 0.2 * tied * tugs + 0.3 * giddy * Math.cos(t * 15),
  });
};
const unwrap: Course = (t) => led([
  [0, HUGS],
  [0.16, change(SPREAD, { cup: 0.1, lift: 0.3, nod: -0.42, z: -0.1, y: 0.08, gape: 1, headNod: -0.35, driftZ: 0.2, both: { out: 1.3, up: 0.3, rises: 0.5 } }), "out"],
  [0.42, change(FREE, { nod: -0.24, y: -0.1, open: 0.25, broad: 0.4, wide: 0.92, gape: 0.9, headNod: 0.3, headTip: 0.25, both: { out: 1.9, up: -0.75, bends: -0.4 } })],
  [0.66, change(FREE, { nod: 0.2, y: 0.04, gape: 0.6, headNod: 0.35, headTip: -0.12 })],
  [WASHING.unwraps, FREE],
], t);
const coil: Course = (t, { time }) => {
  const strain = smooth(0.34, 0.58, t);
  const p = led([
    [0, FREE],
    // The sleeve first dips the other way, across it.
    [0.17, change(FREE, { turn: -0.5, tip: -0.15, nod: 0.3, y: -0.15, slim: 0.2, wide: 0.9, headLook: 0.4, headNod: 0.2, left: { out: 0, up: -0.95, bends: 1.5, rises: 0.4 }, right: { out: 1.9, up: -0.9 } })],
    [0.38, COILED, "out"],
    [WASHING.lash.warn, COCKED],
  ], t);
  return change(p, { tip: p.tip + 0.012 * strain * Math.sin(time * 58), left: { ...p.left, up: p.left.up + 0.05 * strain * Math.sin(time * 64) } });
};
/** Its own swing has carried it round, and the sleeve hangs from its shoulder like something wet. */
const SPENT = change(FREE, { turn: -0.6, tip: -0.12, nod: 0.42, y: -0.13, twist: 0.25, slim: 0.12, headLook: 0.44, headNod: 0.32, gape: 0.7, left: { out: 0.1, up: -1.05, bends: 0.6, rises: -0.2, long: 1.6 }, right: { out: 1.8, up: -1 } });
const lash: Course = (t) => {
  const out = { long: 3.1, up: -0.24, bends: 0, rises: 0, offers: 0 };
  const flung = change(FREE, { turn: -0.66, tip: -0.18, nod: 0.24, z: 0.16, twist: 0.45, headLook: 0.46, gape: 0.6, stares: 1.6, right: { out: 2.4, up: -0.35, long: 1.1 } });
  return led([
    [0, COCKED],
    // Its heading is that of the body and of the sleeve together: from its own side over to the other.
    [0.025, change(COILED, { turn: 0.5, twist: -0.3, nod: 0.02, left: { ...out, out: 0.65, up: 0.1, long: 2.8, bends: -0.5 } }), "even"],
    [0.145, change(flung, { turn: -0.55, tip: -0.1, z: 0.12, stares: STARES, left: { ...out, out: -0.6, up: -0.3 } }), "even"],
    [0.18, change(flung, { left: { ...out, out: -0.78, up: -0.34 } }), "even"],
    // It is flung after its own sleeve, further than it wanted.
    [0.31, change(flung, { turn: -0.95, tip: -0.24, nod: 0.3, y: 0.05, driftX: -0.22, headLook: 0.62, left: { out: -0.55, up: -0.5, bends: 0.9, rises: -0.2, long: 2 } }), "out"],
    [WASHING.lash.lasts, SPENT],
  ], t);
};
const slack: Course = (t) => led([
  [0, SPENT],
  [0.2, change(SPENT, { turn: -0.26, nod: 0.5, y: -0.2, headNod: 0.52, tip: 0.02, twist: -0.1, left: { out: 0.7, up: -1.3, bends: 0.3, long: 1.42 }, right: { out: 1.2, up: -1.36 } })],
  // It pulls the sleeve in again with a jerk that lifts it.
  [0.44, change(FREE, { turn: 0.14, tip: 0.1, nod: -0.16, y: 0.1, flare: 0.12, headNod: -0.12, headTip: 0.12, gape: 0.4, left: { out: 1.75, up: -0.55, bends: 0.9, rises: 0.6, long: 0.95 }, right: { up: -1 } })],
  [0.64, change(FREE, { turn: -0.04, nod: 0.12, y: -0.05, headNod: 0.2, gape: 0.2, both: { up: -1.36 } })],
  [WASHING.slack, FREE],
], t);
const climb: Course = (t) => led([
  [0, LOW],
  [0.17, change(LOW, { y: LOW.y - 0.1, nod: 0.7, wide: 0.78, headNod: -0.75, left: { z: 0.42, x: 0.38 }, right: { z: 0.42, x: -0.38 } })],
  // Both sleeves go up for something to hold on to, and the rest hangs on them.
  [0.36, change(LOW, { y: -0.6, nod: 0.12, headNod: -0.5, flare: 0.05, wide: 0.8, left: { holds: 0, out: 0.5, up: 0.95, bends: 0.3, rises: 0.3, long: 1.2 }, right: { holds: 0, out: 0.5, up: 0.95, bends: 0.3, rises: 0.3, long: 1.2 } }), "out"],
  [0.5, change(FREE, { y: 0.07, nod: -0.04, floor: 1, wide: 0.9, slim: 0.12, driftZ: -0.12, headNod: -0.1, both: { out: 0.7, up: 0.6 } }), "even"],
  [0.6, change(FREE, { y: 0.1, nod: -0.1, wide: 1.06, slim: 0.12, driftZ: -0.12, headNod: 0.05, both: { out: 0.9, up: 0.1, rises: -0.3 } })],
  [WASHING.climbs, FREE],
], t);
const flinch = (from: Posture): Course => (t, { seed }) => {
  const hit = through([[0, 0], [0.05, 1], [0.19, 0]], t);
  const side = share(seed * 0.618) < 0.5 ? -1 : 1;
  const dent = change(from, { z: from.z - 0.2, nod: from.nod - 0.34, turn: from.turn + 0.24 * side, tip: from.tip + 0.1 * side, cup: 0, slim: 0.25, driftZ: from.driftZ - 0.3, headNod: from.headNod + 0.45, headTip: 0.2 * side, flap: 0.03, gape: 0.5, both: { up: from.left.up + 0.5, out: 0.6, rises: 0.6 } });
  return mix(from, dent, hit);
};
const stagger: Course = (t, { time }) => {
  const up = WASHING.heap;
  const p = led([
    [0, FREE],
    // The peg springs open, and for a moment it stands there as if it had not understood.
    [0.07, change(FREE, { floor: 1, y: 0.09, wide: 1.12, flare: 0.16, nod: -0.24, gape: 1, headNod: -0.4, both: { out: 1.4, up: 0.35, rises: 0.6 } }), "out"],
    [0.13, change(FREE, { floor: 1, y: 0.07, wide: 1.04, flare: 0.1, nod: -0.12, gape: 1, headNod: 0, both: { out: 1.4, up: 0.7, rises: 0.4 } })],
    [0.38, HEAPED, "in"],
    [up, HEAPED],
    [up + 0.18, change(LOW, { heap: 0.62, y: -1.1, pegs: 0.4, gape: 0.4, nod: 0.75, wide: 0.7 })],
    [up + WASHING.gathers, LOW],
  ], t);
  // One sleeve still wants to, and lets itself fall again.
  const wants = hump(0.72, 1.16, t);
  const settles = hump(0.38, 0.58, t);
  const lies = smooth(0.4, 0.6, t) * (1 - smooth(up - 0.1, up, t));
  return change(p, {
    headLook: p.headLook + lies * (0.28 * Math.sin(time * 2.7) + 0.3 * wants), headY: p.headY + 0.05 * settles + 0.05 * wants, headTip: p.headTip - 0.25 * wants * lies,
    right: { ...p.right, up: p.right.up + 1.05 * wants * lies, rises: p.right.rises + 0.5 * wants * lies },
  });
};
/** The wind takes what is left. */
const DIES = 1.45;
const FLOORED = /^(stagger|crawl|wince)$/;
const death: Course = (t, { before }) => {
  const blown = change(SPREAD, { y: 0.42, z: -0.45, cup: 0.45, lift: 0.4, nod: 0.75, wide: 1.1, gape: 1, face: 0.05, headZ: -0.2, driftZ: -0.5, flap: 0.03, wave: 0.09, both: { out: 2.4, up: -0.1, bends: -0.4, long: 1 } });
  // What dies on the floor is picked up from there: it does not stand up for it.
  const start: readonly Key[] = before && FLOORED.test(before.act) ? [
    [0, before.act === "stagger" && before.t > 0.3 && before.t < WASHING.heap + 0.1 ? HEAPED : LOW],
    [0.14, HEAPED],
    [0.42, change(HEAPED, { headY: -0.12, both: { rises: 0 } })],
  ] : [
    [0, FREE],
    [0.1, change(FREE, { y: 0.1, wide: 1.16, flare: 0.3, nod: -0.34, gape: 1, headNod: -0.5, face: 1.12, both: { out: 1.4, up: 0.6, rises: 0.6 } }), "out"],
    // Nobody is in it any longer: the head goes out of it like air.
    [0.42, change(FREE, { y: 0.02, wide: 0.82, slim: 0.36, nod: 0.24, gape: 1, face: 0.22, headZ: -0.1, headNod: 0.6, both: { out: 1.3, up: -1, bends: 0.4 } })],
  ];
  const p = led([
    ...start,
    [0.85, blown],
    [DIES, change(blown, { y: 1.15, z: -1.5, cup: 0.7, lift: 0.2, nod: 1.35, wide: 0.95, face: 0.02, headZ: -0.25, driftZ: -0.6, flap: 0.04, wave: 0.12, both: { out: 2.7, up: 0.1, bends: -0.5 } }), "even"],
  ], t);
  return change(p, { turn: 0.9 * smooth(0.45, DIES, t), tip: 0.35 * smooth(0.6, DIES, t) });
};

// ---------- All of them ----------

const flipped = (course: Course): Course => (t, moment) => mirrored(course(t, moment));
const once = (seconds: number, course: Course): Act & { course: Course } => ({ seconds, loops: false, course: (t, moment) => course(clamp(t, 0, seconds), moment) });
const round = (seconds: number, course: Course): Act & { course: Course } => ({ seconds, loops: true, course });
export const ACTS: Readonly<Record<string, Act & { course: Course }>> = {
  idle: round(ROUND, idle),
  glide: round(2.4, glide),
  slide: round(1.8, slide),
  crawl: round(HEAVE * 2, crawl),
  hang: round(4, hang),
  wake: once(WASHING.waking, wake),
  rise: once(WASHING.rising, rise),
  windup: once(WASHING.wrap.warn, windup),
  wrap: once(WASHING.wrap.lasts, wrap),
  hug: once(WASHING.hug.lasts, hug),
  tangle: once(WASHING.tangled, tangle),
  unwrap: once(WASHING.unwraps, unwrap),
  coil: once(WASHING.lash.warn, coil),
  lash: once(WASHING.lash.lasts, lash),
  slack: once(WASHING.slack, slack),
  "coil right": once(WASHING.lash.warn, flipped(coil)),
  "lash right": once(WASHING.lash.lasts, flipped(lash)),
  "slack right": once(WASHING.slack, flipped(slack)),
  climb: once(WASHING.climbs, climb),
  flinch: once(0.24, flinch(FREE)),
  wince: once(0.24, flinch(LOW)),
  stagger: once(WASHING.heap + WASHING.gathers, stagger),
  death: once(DIES, death),
};

export function glowOf(act: string, t: number, { time, seed }: Moment): Glow {
  const ember = 0.95 + 0.15 * Math.sin(time * 3.1 + seed * 2) + 0.06 * Math.sin(time * 19 + seed);
  const beat = 0.5 + 0.5 * Math.sin(time * 4);
  // Wide open it pulses. Brighter than this, amber turns lemon yellow, and that is the colour of his shots.
  const open = 0.85 + 0.3 * (0.5 + 0.5 * Math.sin(time * 9));
  const lit = (weak: number, threat: number, gone = 0): Glow => ({ weak, threat, gone });
  const flares = (at: number, full: number): number => ember + (2.2 - ember) * smooth(at, full, t) + 0.3 * smooth(full, full + 0.1, t) * Math.sin(time * 55);
  switch (act.replace(" right", "")) {
    case "hang": return lit(0.32, 0.1 + 0.5 * smooth(0.8, 0.98, Math.sin(time * 0.8 + seed)));
    case "wake": return lit(0.32 + 0.7 * smooth(0.3, 0.8, t), through([[0, 0.4], [0.16, 2.4], [0.7, 1.9], [1, ember]], t));
    case "rise": return lit(smooth(0.35, 0.6, t), through([[0, 0], [0.5, 0], [0.62, 2.2], [0.9, ember]], t));
    case "windup": return lit(open, flares(0.14, 0.42));
    case "coil": return lit(open, flares(0.12, 0.4));
    case "wrap": case "lash": return lit(open, 2.3);
    case "hug": return lit(open, 1.6 + 0.3 * beat);
    case "tangle": case "unwrap": case "slack": return lit(open, 0.65 * ember);
    case "flinch": case "wince": return lit(1.15, ember);
    case "stagger": return lit(open, ember * through([[0, 1.6], [0.2, 0.3], [1.4, 0.35], [1.9, 1]], t));
    case "death": return lit(1.15 * (1 - smooth(0.1, 0.7, t)), through([[0, 2.2], [0.1, 1.8], [0.42, 0]], t), smooth(0.5, DIES, t) * 1.02);
    default: return lit(0.95, ember);
  }
}
