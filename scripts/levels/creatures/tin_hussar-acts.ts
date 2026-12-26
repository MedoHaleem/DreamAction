import "../../../src/levels/foes";
import { Quaternion, Vector3 } from "three";
import { HUSSAR } from "../../../src/levels/foes/tin_hussar";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { ANKLE, BASE, FIST, FORE, GRIP, HIP, LEG, SHOULDER, STICK } from "./tin_hussar-shape";

/**
 * How the Tin Hussar moves: a posture is a few numbers, and an act leads from one to the next by the teeth of a ratchet,
 * never smoothly. His legs have no knees. Whatever he does, his feet stand where they stand.
 */

type Six = readonly [number, number, number, number, number, number];
type Three = readonly [number, number, number];
/** Metres and radians; turns are x (forward), y (to his left), z (left side up). */
interface Posture {
  /** All of him about the place he stands on: aside, up, forth, and tipped. */
  root: Six;
  /** His hips from where they are at attention: up, forth, and turned. */
  hips: readonly [up: number, forth: number, x: number, y: number, z: number];
  chest: Three;
  drum: Three;
  head: Three;
  /** How far his shako has jumped, and turned. */
  shako: readonly [up: number, x: number, z: number, aside: number];
  /** An ankle from where it is at attention: aside, up, forth, how far its toe is up, and how far it is turned out. */
  footL: readonly [number, number, number, number, number];
  footR: readonly [number, number, number, number, number];
  /** Where on his chest his right hand holds the musket, and how that lies: pitch below 0 is up. */
  gun: Six;
  /** Where his left hand is, in the same metres, and how firmly it holds the musket instead. */
  hand: readonly [number, number, number, number];
  stick: Three;
  key: readonly [number];
  /** Whether a cork is in the musket. */
  cork: readonly [number];
}
const NAMES = ["root", "hips", "chest", "drum", "head", "shako", "footL", "footR", "gun", "hand", "stick", "key", "cork"] as const;
const build = (of: (name: (typeof NAMES)[number]) => readonly number[]): Posture => Object.fromEntries(NAMES.map((name) => [name, of(name)])) as unknown as Posture;
const mixed = (a: Posture, b: Posture, k: number): Posture => (k <= 0 ? a : k >= 1 ? b : build((name) => (a[name] as readonly number[]).map((v, i) => v + (b[name][i]! - v) * k)));
/** One posture with changes. */
const but = (from: Posture, change: Partial<Posture>): Posture => ({ ...from, ...change });

/** Goes from tooth to tooth: `n` of them on the way from 0 to 1, each quickly, with a small shudder after it. */
export function ratchet(k: number, n: number, quick = 0.4): number {
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const [tooth, part] = [Math.floor(k * n), (k * n) % 1];
  const in_ = Math.min(1, part / quick);
  return (tooth + in_ * in_ * (3 - 2 * in_) + (part > quick ? 0.09 * Math.sin(((part - quick) / (1 - quick)) * Math.PI * 2) * (1 - part) : 0)) / n;
}
type Keys = readonly (readonly [second: number, posture: Posture, teeth?: number])[];
/** Leads through postures; on the way to each it takes so many teeth, 1 when left out. */
function led(keys: Keys, t: number): Posture {
  const next = keys.findIndex(([at]) => at > t);
  if (next === 0) return keys[0]![1];
  if (next < 0) return keys[keys.length - 1]![1];
  const [[t0, a], [t1, b, teeth = 1]] = [keys[next - 1]!, keys[next]!];
  return mixed(a, b, ratchet((t - t0) / (t1 - t0), teeth, teeth === 1 ? 0.85 : 0.45));
}
/** A shudder that dies away: what a tin thing does after a knock. */
const rings = (t: number, from: number, much: number, fast = 34, fades = 9): number => (t < from ? 0 : much * Math.sin((t - from) * fast) * Math.exp(-(t - from) * fades));

// ---------- Postures ----------

/** At attention, his musket at his shoulder and his stick over the drum. */
const STANDS: Posture = {
  root: [0, 0, 0, 0, 0, 0], hips: [0, 0, 0, 0, 0], chest: [0, 0, 0], drum: [0, 0, 0], head: [0, 0, 0], shako: [0, 0, 0, 0],
  footL: [0, 0, 0, 0, 0], footR: [0, 0, 0, 0, 0],
  gun: [-0.37, 0.86, 0.1, -1.5, 0, -0.02], hand: [0.3, 1.33, 0.25, 0], stick: [0.35, -0.75, 0], key: [0], cork: [1],
};
const BEATS = but(STANDS, { hand: [0.34, 1.47, 0.2, 0], stick: [-0.5, -0.5, 0] });
/** The musket lies on the rim of his drum, and his cheek on it. */
const PORT = but(STANDS, { gun: [-0.2, 1.16, 0.3, -0.95, 0.35, 0], hand: [0.2, 1.36, 0.36, 1], chest: [0, -0.1, 0], stick: [0, 0, 0], footL: [0, 0, 0.12, 0, 0], footR: [0, 0, -0.14, 0, 0] });
const AIMS = but(STANDS, {
  gun: [-0.13, 1.315, 0.17, -0.03, 0.25, 0], hand: [0.2, 1.3, 0.36, 1], chest: [0.05, -0.22, 0], head: [0.06, 0.2, -0.16], hips: [-0.02, 0.02, 0.02, 0, 0],
  footL: [0, 0, 0.17, 0, 0], footR: [0, 0, -0.18, 0, 0], stick: [0, 0, 0],
});
const KICKED = but(AIMS, { hips: [-0.02, -0.12, -0.17, 0, 0], gun: [-0.13, 1.39, 0.05, -0.2, 0.28, 0], chest: [-0.12, -0.3, 0], head: [-0.2, 0.2, 0], cork: [0], shako: [0.05, -0.16, 0, 0], footL: [0, 0.0, 0.17, 0, 0] });
/** Grounded and leaning over the drum: its muzzle lies before his left hand. */
const LOADS = but(STANDS, { gun: [-0.36, 0.78, 0.24, -1.02, 0.6, 0], hand: [0.17, 1.42, 0.4, 0], chest: [0.1, -0.28, 0], head: [0.28, 0.05, 0], cork: [0], stick: [-0.9, -1.2, 0] });
/** Bayonet down: he leans back behind his drum and is wound to the last tooth. */
const COUCHED = but(STANDS, {
  gun: [-0.44, 0.9, 0.05, 0.1, 0.2, 0], hand: [0.35, 1.0, 0.36, 0], stick: [-1.2, 0.2, 0], chest: [-0.04, 0.1, 0], drum: [-0.1, 0, 0], head: [0.14, -0.08, 0],
  footL: [0, 0, 0.2, 0, 0], footR: [0, 0, -0.22, 0, 0.1], hips: [-0.03, -0.12, -0.13, 0, 0],
});
const RUNS = but(COUCHED, { gun: [-0.42, 0.92, 0.18, -0.3, 0.2, 0], head: [-0.1, -0.05, 0], chest: [0.08, 0.08, 0], hips: [-0.04, 0.06, 0.22, 0, 0], footL: [0, 0, 0, 0, 0], footR: [0, 0, 0, 0, 0] });
const SKIDS = but(RUNS, { hips: [-0.05, -0.2, -0.2, 0, 0], footL: [0, 0.05, 0.16, 0.2, 0], footR: [0, 0.05, 0.12, 0.2, 0], head: [0.2, 0, 0], chest: [0.16, 0, 0] });
/** Run down: folded at his waist like a hinge, his musket's point on the floor. */
const BOWED = but(STANDS, {
  hips: [-0.015, -0.1, 0.62, 0, 0], chest: [0.2, 0, 0], head: [0.5, 0.1, 0.06], drum: [-0.2, 0, 0], gun: [-0.4, 0.78, 0.16, -0.5, 0.12, 0], hand: [0.36, 0.78, 0.2, 0], stick: [0.9, 0.2, 0],
  footL: [0, 0, 0.1, 0, 0], footR: [0, 0, 0.02, 0, 0], shako: [0, 0.08, 0, 0],
});
const SPREAD = but(STANDS, { gun: [-0.52, 1.12, 0.06, -0.12, -1.35, 0], hand: [0.66, 1.2, 0.08, 0], stick: [-0.1, 1.35, 0], head: [-0.24, 0, 0.1], chest: [-0.06, 0, 0] });

// ---------- Walking ----------

const { step: STEP, beat: BEAT } = HUSSAR;
/** Where in each step a foot stands: it lands, he stalls over it, and it leaves. In between he hops. */
const [LANDS, LEAVES] = [0.17, 0.83];
/** The way of one foot over two steps, from its landing: metres ahead of his hip, and up. */
function footAt(p: number, step: number, high: number): [forth: number, up: number, toe: number] {
  if (p < LEAVES) return [(0.5 - p) * step, 0, 0];
  const k = (p - LEAVES) / (2 + LANDS - LEAVES);
  const far = (0.5 - LANDS) * step;
  // Straight up behind him, through, up before him, held there for a tooth, and slammed down.
  return [
    through([[0, -far], [0.12, -far * 1.12], [0.52, far * 1.55], [0.8, far * 1.6], [1, far]], k),
    high * through([[0, 0], [0.12, 0.4], [0.28, 0.3], [0.52, 1], [0.8, 1], [1, 0]], k),
    through([[0, 0], [0.1, -0.35], [0.45, 0.42], [0.8, 0.42], [1, 0.0]], k),
  ];
}
/** Walks with stiff legs. `way` is counted in metres, so that no foot slides whatever his speed. */
function strides(from: Posture, way: number, step: number, high: number, waddle = 1): Posture {
  const u = way / step;
  const round = (v: number): number => ((v % 2) + 2) % 2;
  const f = round(u) % 1;
  const left = round(u) < 1 ? 1 : -1;
  const feet = [round(u), round(u + 1)].map((p) => footAt(p < LANDS ? p + 2 : p, step, high)) as [ReturnType<typeof footAt>, ReturnType<typeof footAt>];
  const stands = f > LANDS && f < LEAVES;
  const out = (0.5 - f) * step;
  const falls = LEG - Math.sqrt(Math.max(0.05, LEG * LEG - out * out));
  const hop = stands ? 0 : 0.035 * Math.sin(((f < LANDS ? f + 1 - LEAVES : f - LEAVES) / (1 - LEAVES + LANDS)) * Math.PI);
  const knock = rings((f - LANDS) * BEAT, 0, 0.05, 70, 22);
  const over = Math.sin(((f - LANDS) / (LEAVES - LANDS)) * Math.PI) * (stands ? 1 : 0);
  const foot = (rest: Posture["footL"], [z, y, toe]: ReturnType<typeof footAt>): Posture["footL"] => [rest[0], rest[1] + y, rest[2] + z, rest[3] + toe, rest[4]];
  return but(from, {
    footL: foot(from.footL, feet[0]), footR: foot(from.footR, feet[1]),
    hips: [from.hips[0] - Math.min(0.07, falls * 0.75) + hop, from.hips[1], from.hips[2], from.hips[3] + left * waddle * 0.1 * (0.5 - f) * 2, from.hips[4] + left * waddle * 0.05 * over],
    chest: [from.chest[0] + knock * 0.8, from.chest[1] - left * waddle * 0.12 * (0.5 - f), from.chest[2] - left * waddle * 0.09 * over],
    head: [from.head[0] + knock * 1.4, from.head[1], from.head[2] + left * waddle * 0.05 * over],
    shako: [Math.max(0, knock) * 0.25, from.shako[1] + knock, from.shako[2], 0],
    gun: [from.gun[0], from.gun[1] + knock * 0.3, from.gun[2], from.gun[3] - knock * 0.7, from.gun[4], from.gun[5] + left * waddle * 0.03 * over],
  });
}
/** A blow of his stick on every beat: it is up while he stalls. */
const drums = (from: Posture, f: number): Posture => {
  const up = through([[0, 0], [0.45, 1], [0.7, 1], [1, 0]], ((f % 1) + 1) % 1);
  const at = mixed(STANDS, BEATS, up);
  return but(from, { hand: at.hand, stick: at.stick });
};

// ---------- Acts ----------

const { cork: CORK, charge: CHARGE, whirl: WHIRL } = HUSSAR;
export const ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 4, loops: true }, walk: { seconds: BEAT * 2, loops: true }, marks: { seconds: BEAT * 4, loops: true }, frozen: { seconds: 4, loops: true },
  rise: { seconds: 1.5, loops: false }, wakes: { seconds: HUSSAR.wakes.lasts, loops: false },
  aim: { seconds: CORK.warn, loops: false }, shoot: { seconds: CORK.shot, loops: false }, reload: { seconds: CORK.rest, loops: false },
  windup: { seconds: CHARGE.warn, loops: false }, charge: { seconds: 0.5, loops: true }, skid: { seconds: HUSSAR.skid, loops: false }, wind: { seconds: HUSSAR.wind, loops: false },
  whirl: { seconds: WHIRL.lasts, loops: false }, daze: { seconds: WHIRL.daze, loops: false },
  flinch: { seconds: 0.24, loops: false }, stagger: { seconds: 0.85, loops: false }, death: { seconds: 2, loops: false },
};
/** Seconds at which the key moves on by a tooth while it winds him, and those at which he comes up by one. */
export const TEETH = [0.25, 0.42, 0.59, 0.76, 0.93, 1.1, 1.27, 1.44] as const;
/** Metres of one step while he charges. */
const RUN = 1.3;
/** As he dies: his spring runs out, he stands, he topples onto his left side, and burns away. */
export const DIES = { stands: 0.42, falls: 0.62, lands: 1.06, again: 1.26, burns: 1.3 } as const;

/** A tooth of the key every so often, in turns of it. */
const clicks = (time: number, every: number, turn: number): number => {
  const n = time / every;
  return (Math.floor(n) + smooth(0, 0.3, n % 1)) * turn;
};

function sway(t: number, tilt: number, fast: number): [number, number] {
  return [Math.sin(t * fast) * tilt, Math.cos(t * fast) * tilt];
}
/** Tipped over an edge of his base, as a figure on a round foot tips: the other edge comes up. */
function tipped(p: Posture, x: number, z: number): Posture {
  const lift = BASE * 0.8 * Math.hypot(Math.sin(x), Math.sin(z));
  return but(p, { root: [p.root[0], p.root[1] + lift, p.root[2], p.root[3] + x, p.root[4], p.root[5] + z] });
}

export function postureAt(act: string, t: number, { way, time, seed, speed }: Moment): Posture {
  switch (act) {
    case "walk": {
      const u = way / STEP;
      return but(drums(strides(but(STANDS, { chest: [0.03, 0, 0] }), way, STEP, 0.27), u - LANDS), { key: [-clicks(time, BEAT, 0.5)] });
    }
    case "marks": {
      // On the spot, with the same beat as those who march.
      const u = time / BEAT;
      const [f, left] = [((u % 1) + 1) % 1, (((Math.floor(u) % 2) + 2) % 2) === 0];
      const up = through([[0, 0], [0.3, 1], [0.72, 1], [0.95, 0], [1, 0]], f);
      const knock = rings(f * BEAT, 0, 0.04, 70, 20);
      const lifted: Posture["footL"] = [0, 0.13 * up, 0.27 * up, 0.35 * up, 0];
      const lean = 0.045 * up * (left ? 1 : -1);
      return but(drums(STANDS, f), {
        footL: left ? lifted : STANDS.footL, footR: left ? STANDS.footR : lifted, hips: [0, 0, 0, 0, lean], chest: [knock, 0, -lean * 1.5],
        head: [knock, 0.3 * (ratchet(((time * 0.5 + seed) % 2) / 0.5, 3) - ratchet((((time * 0.5 + seed) % 2) - 1) / 0.5, 3)) - 0.15, 0], shako: [0, knock, 0, 0], key: [-clicks(time, BEAT * 2, 0.4)],
      });
    }
    case "idle": {
      const look = ((time * 0.5 + seed * 0.37) % 2);
      return but(STANDS, { head: [0, 0.5 * (ratchet(look / 0.4, 3) - ratchet((look - 1) / 0.4, 3)) - 0.25, 0], key: [-clicks(time, 0.5, 0.35)] });
    }
    case "frozen":
      // Somebody let go of him in the middle of a beat. Every few seconds he gives himself away: a tooth of his key.
      return but(BEATS, { head: [0.1, 0.22, 0.05], chest: [0, 0, 0.012], footL: [0, 0, 0, 0, 0], key: [0.6 - clicks(time + seed * 1.3, 4, 0.12)] });
    case "wakes": {
      const [start, end] = [postureAt("frozen", 0, { act, t, way, time: 0, seed: 0, speed }), but(STANDS, { key: [-3] })];
      const p = led([[0, start], [0.12, start], [0.42, but(start, { head: [-0.05, 0, 0], key: [-1.4] }), 3], [0.58, but(start, { head: [-0.05, 0, 0], key: [-1.8], footL: [0, 0.17, 0.3, 0.35, 0], chest: [-0.05, 0, 0] })], [0.72, but(end, { key: [-2.4] })], [0.95, end, 2]], t);
      return but(p, { shako: [rings(t, 0.7, 0.03, 40), rings(t, 0.7, 0.1), 0, 0], chest: [p.chest[0] + rings(t, 0.7, 0.05), p.chest[1], p.chest[2]] });
    }
    case "rise": {
      // Out of the floor on a hinge at his heels, like the tin people of a shooting gallery.
      const up = ratchet((t - 0.05) / 0.85, 4, 0.5);
      const over = t < 0.9 ? 0 : rings(t, 0.9, 0.16, 15, 5);
      const p = led([[0, but(STANDS, { hand: [0.3, 1.1, 0.33, 0], key: [2] })], [0.95, but(STANDS, { hand: [0.3, 1.1, 0.33, 0], key: [0.6] }), 4], [1.2, BEATS], [1.32, STANDS]], t);
      return tipped(but(p, { root: [0, -0.62 * (1 - smooth(0.15, 0.95, up)), 0.0, -1.62 * (1 - up), 0, 0], shako: [0, rings(t, 0.9, 0.12, 30, 7), 0, 0] }), over, 0);
    }
    case "aim": {
      const p = led([[0, STANDS], [0.2, PORT, 2], [0.42, AIMS, 2], [0.85, AIMS]], t);
      // He draws a breath of tin, and holds still.
      return but(p, { hips: [p.hips[0], p.hips[1] - 0.03 * smooth(0.45, 0.62, t), p.hips[2] - 0.05 * smooth(0.45, 0.62, t), 0, 0], key: [-1.6 * ratchet(t / 0.8, 6)], shako: [0, rings(t, 0.42, 0.08), 0, 0] });
    }
    case "shoot": {
      const end = but(AIMS, { cork: [0], key: [-1.6] });
      const p = led([[0, but(AIMS, { cork: [0], key: [-1.6] })], [0.06, but(KICKED, { key: [-1.6] })], [0.12, but(KICKED, { key: [-1.6] })], [0.26, end]], t);
      return but(p, { chest: [p.chest[0] + rings(t, 0.24, 0.06), p.chest[1], p.chest[2]] });
    }
    case "reload": {
      const pushes = [0.62, 0.8, 0.98].reduce((sum, at) => sum + smooth(at - 0.06, at, t) * (1 - smooth(at + 0.02, at + 0.12, t)), 0);
      const start = but(AIMS, { cork: [0] });
      const p = led([[0, start], [0.34, LOADS, 3], [1.08, but(LOADS, { cork: [1] })], [1.42, STANDS, 3]], t);
      const [x, y, z, hold] = p.hand;
      return but(p, { cork: [smooth(0.5, 0.56, t)], hand: t > 0.34 && t < 1.08 ? [x - 0.05 * pushes, y - 0.07 * pushes, z - 0.02 * pushes, hold] : p.hand, chest: [p.chest[0] + 0.07 * pushes, p.chest[1], p.chest[2]], key: [-1.6 - clicks(t, 0.3, 0.3)] });
    }
    case "windup": {
      const last = but(COUCHED, { hips: [-0.05, -0.19, -0.2, 0, 0], gun: [-0.44, 0.9, -0.05, 0.16, 0.2, 0], key: [2.4] });
      const p = led([[0, STANDS], [0.26, but(COUCHED, { key: [0.8] }), 2], [0.56, last, 3], [0.655, last], [0.72, but(RUNS, { footL: [0, 0, 0.2, 0, 0], footR: [0, 0, -0.2, 0, 0], key: [2.4] })]], t);
      return but(p, { shako: [0, rings(t, 0.26, 0.07) + rings(t, 0.56, 0.05), 0, 0] });
    }
    case "charge": {
      const p = strides(RUNS, way, RUN, 0.22, 0.6);
      const drop = 0.05;
      return but(p, { hips: [p.hips[0] - drop * 0.4, 0, 0, p.hips[3], p.hips[4]], key: [-time * 26] });
    }
    case "skid": {
      const p = led([[0, RUNS], [0.09, SKIDS], [0.24, SKIDS], [0.35, but(BOWED, { hips: [-0.01, -0.05, 0.34, 0, 0], chest: [0.1, 0, 0], head: [0.3, 0, 0] })]], t);
      return but(p, { key: [-3 * smooth(0, 0.3, t)] });
    }
    case "wind": {
      // Down with a clank; then his key winds him, and every tooth of it brings him up by one.
      const deep = but(BOWED, { hips: [-0.02, -0.115, 0.72, 0, 0], head: [0.62, 0.1, 0.06] });
      const almost = but(BOWED, { hips: [-0.01, -0.06, 0.4, 0, 0], chest: [0.12, 0, 0], head: [0.36, 0, 0] });
      const p = led([[0, but(BOWED, { hips: [-0.01, -0.05, 0.34, 0, 0], chest: [0.1, 0, 0], head: [0.3, 0, 0] })], [0.14, deep], [TEETH[0], BOWED], [TEETH[7] + 0.05, almost, 7], [1.56, almost], [1.68, STANDS], [1.8, STANDS]], t);
      const n = TEETH.reduce((sum, at) => sum + smooth(at, at + 0.07, t), 0);
      const jolt = TEETH.reduce((sum, at) => sum + rings(t, at + 0.05, 0.025, 60, 18), 0);
      return but(p, { key: [n * 0.785], chest: [p.chest[0] + jolt + rings(t, 1.68, 0.06), p.chest[1], p.chest[2] + jolt * 0.6], shako: [0, p.shako[1] + jolt * 1.5 + rings(t, 0.14, 0.12) + rings(t, 1.68, 0.12), 0, 0], head: [p.head[0] + jolt, p.head[1], p.head[2]] });
    }
    case "whirl": {
      // His rules turn him; here he only leans into it, on the whole of his base.
      const [open, slow] = [smooth(0, 0.16, t), 1 - smooth(WHIRL.lasts - 0.4, WHIRL.lasts, t)];
      const [x, z] = sway(t, 0.12 * open, 9);
      return tipped(but(mixed(BOWED, SPREAD, open), { key: [6.28 - 60 * t * (1 - t / (WHIRL.lasts * 2.1))], shako: [0.05 * open * slow, 0, 0, 0] }), x, z);
    }
    case "daze": {
      // Like a coin that comes to rest.
      const left = 1 - smooth(0, 0.85, t);
      const [x, z] = sway(t * (1 + t), 0.17 * left + 0.02 * (1 - smooth(0.8, 0.9, t)), 11);
      const limp = but(STANDS, { gun: [-0.43, 0.8, 0.16, -0.6, -0.2, 0], hand: [0.4, 0.86, 0.12, 0], stick: [0.8, 0.2, 0], head: [0.4, 0.2, 0.2], chest: [0.12, 0, 0] });
      const p = led([[0, SPREAD], [0.2, limp], [0.8, limp], [1.02, STANDS, 2]], t);
      return tipped(but(p, { head: [p.head[0] + x, p.head[1] + z * 2, p.head[2]], shako: [0, x, z, 0] }), x, z);
    }
    case "flinch": {
      const k = through([[0, 0], [0.04, 1], [0.11, 1], [0.24, 0]], t);
      return tipped(but(STANDS, { head: [-0.16 * k, 0.1 * k, 0], shako: [0.03 * k, -0.14 * k, 0, 0], key: [-0.5 * k] }), -0.07 * k, 0.05 * k * (seed % 2 ? 1 : -1));
    }
    case "stagger": {
      // Struck in his key: thrown forward on the edge of his base, back over the other, and down again.
      const x = through([[0, 0], [0.09, 0.3], [0.2, 0.33], [0.4, -0.2], [0.58, 0.09], [0.7, -0.04], [0.8, 0]], t);
      const k = smooth(0, 0.07, t) * (1 - ratchet((t - 0.5) / 0.3, 2));
      const p = mixed(STANDS, but(STANDS, { gun: [-0.46, 0.92, 0.14, -0.9, -0.35, -0.3], hand: [0.5, 1.16, 0.16, 0], stick: [-0.6, 0.6, 0], head: [-0.34, 0, 0.12], chest: [-0.1, 0, 0] }), k);
      return tipped(but(p, { key: [-9 * smooth(0, 0.6, t)], shako: [0.05 * k, x * 0.7, 0, 0] }), x, 0);
    }
    case "death": {
      const { stands, falls, lands, again } = DIES;
      // At attention to the last. He goes over as one piece, about the edge of his base.
      const start = led([[0, STANDS], [0.05, but(STANDS, { head: [-0.12, 0, 0], shako: [0.04, -0.1, 0, 0] })], [stands, but(STANDS, { head: [0, 0, 0], hand: [0.2, 1.2, 0.32, 0] }), 3]], t);
      const down = 1.47;
      const f = Math.min(1, Math.max(0, (t - falls) / (lands - falls)));
      const bounce = t > lands && t < again ? 0.13 * Math.sin(((t - lands) / (again - lands)) * Math.PI) : t >= again && t < again + 0.12 ? 0.035 * Math.sin(((t - again) / 0.12) * Math.PI) : 0;
      const over = 0.1 * Math.sin(smooth(stands - 0.1, falls, t) * Math.PI * 1.5) * (t < falls ? 1 : 0);
      const angle = t < falls ? -over : 0.1 + (down - 0.1) * (0.12 * f + 0.88 * f * f * f) - bounce;
      const edge = angle >= 0 ? BASE : -BASE;
      const flies = smooth(lands, lands + 0.3, t);
      return but(start, {
        root: [edge - Math.cos(angle) * edge, Math.sin(angle) * edge, 0, 0, 0, -angle], key: [-(30 * t - 26 * t * t * 0.5) * (t < 1 ? 1 : 0) - (t < 1 ? 0 : 17)],
        // What was only pushed onto his head comes off as he lands, and rolls.
        shako: [0.34 * flies, 0, -0.9 * flies, 0.01 * flies - 0.08 * Math.sin(flies * Math.PI)], head: [start.head[0], start.head[1], start.head[2] - 0.12 * flies],
      });
    }
    default: return STANDS;
  }
}

// ---------- From a posture to his bones ----------

const v = (p: readonly number[]): Vector3 => new Vector3(p[0], p[1], p[2]);
const DOWN = new Vector3(0, -1, 0);
export function take(rig: Rig, p: Posture): void {
  const [rx, ry, rz, ...rt] = p.root;
  rig.move("root", rx, ry, rz).turn("root", ...(rt as [number, number, number]));
  rig.move("hips", 0, p.hips[0], p.hips[1]).turn("hips", p.hips[2], p.hips[3], p.hips[4]);
  rig.turn("chest", ...p.chest).turn("drum", ...p.drum).turn("head", ...p.head);
  rig.move("shako", p.shako[3], p.shako[0], 0).turn("shako", p.shako[1], 0, p.shako[2]);
  // The plume is the only soft thing on him: it goes the other way, and later.
  rig.turn("plume", -p.shako[1] * 1.6 - p.head[0] * 0.25 - p.chest[0] * 0.3, 0, -p.head[2] * 0.4 - p.chest[2]);
  rig.turn("key", 0, 0, p.key[0]);
  const back = rig.world("root").invert();
  for (const [side, way] of [["L", 1], ["R", -1]] as const) {
    const foot = p[`foot${side}`];
    rig.move(`foot${side}`, foot[0], foot[1], foot[2]).turn(`foot${side}`, -foot[3], foot[4] * way, 0);
    // His legs hang from his hips and reach for his feet: turned, and a little longer or shorter than they are.
    const hip = v(rig.point("hips", [HIP[0] * way, HIP[1], HIP[2]])).applyMatrix4(back);
    const ankle = new Vector3(ANKLE[0] * way + foot[0], ANKLE[1] + foot[1], ANKLE[2] + foot[2]);
    const long = ankle.clone().sub(hip);
    rig.move(`leg${side}`, hip.x - HIP[0] * way, hip.y - HIP[1], hip.z - HIP[2]);
    rig.turns[rig.at(`leg${side}`)]!.copy(new Quaternion().setFromUnitVectors(DOWN, long.clone().normalize()));
    rig.size(`leg${side}`, 1, long.length() / LEG, 1);
  }
  const [gx, gy, gz, ...turn] = p.gun;
  rig.move("gun", gx - GRIP[0], gy - GRIP[1], gz - GRIP[2]).turn("gun", ...(turn as [number, number, number]));
  rig.size("cork", Math.max(1e-3, p.cork[0]));
  const chest = rig.world("chest");
  const at = rig.bones[rig.at("chest")]!.at;
  const free = new Vector3(p.hand[0] - at[0], p.hand[1] - at[1], p.hand[2] - at[2]).applyMatrix4(chest);
  const held = v(rig.point("gun", [FORE[0], FORE[1] - 0.05, FORE[2] - 0.1]));
  const left = free.lerp(held, p.hand[3]);
  const pole = (way: 1 | -1): Vec3 => {
    const q = new Vector3((SHOULDER[0] + 0.3) * way - at[0], 0.75 - at[1], -0.55 - at[2]).applyMatrix4(chest);
    return [q.x, q.y, q.z];
  };
  rig.reach("armL", "foreL", FIST, [left.x, left.y, left.z], pole(1));
  rig.reach("armR", "foreR", [-FIST[0], FIST[1], FIST[2]], rig.point("gun", [GRIP[0], GRIP[1] - 0.02, GRIP[2]]), pole(-1));
  // His stick is in his fist; while that is at the musket, it lies along it.
  const fist = left.applyMatrix4(chest.clone().invert());
  rig.move("stick", fist.x + at[0] - STICK[0], fist.y + at[1] - STICK[1], fist.z + at[2] - STICK[2]).turn("stick", ...p.stick);
}
