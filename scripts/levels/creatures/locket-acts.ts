import { LOCKET, locket } from "../../../src/levels/foes/locket";
import { type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Creature, lerp, smooth } from "../../arena/creatures/rig";
import { arch, asideOf, BRAIDS, FEELS, lay, spread, through3 } from "./locket-braids";
import { GEM, OPEN } from "./locket-case";
import { drift, ease, flow, stride, swing } from "./motion";
import { mix, type Timing, TURN } from "./terror-kit";

/**
 * How the Hair-Locket moves. Warning, blow and rest are one movement, told in seconds before and after its blow begins, so that nothing
 * stops where one act ends and the next begins. The case goes first, and lid, ring, head and hair come after it.
 */

export const timing: Timing = { tune: locket.tune, gait: "crawl", strike: "lash", gather: 0.52, hits: LOCKET.lashes, broken: LOCKET.broken, round: 0.56 };
const { windup, lunge, rest, rise, stagger, flinch } = timing.tune;
export const STRIDE = 1.28;
type Keys = readonly (readonly [number, number])[];
/** What an act does with the case beyond how it always hangs: up, forward; nod, turn, tilt; and how far its lid is open. */
interface Course { up?: Keys; on?: Keys; nod?: Keys; yaw?: Keys; roll?: Keys; lid?: Keys; out?: Keys }
const U = [-windup, lunge + rest] as const;
const BLOW: Course = {
  up: [[U[0], 0], [-0.5, -0.2], [-0.36, -0.14], [-0.08, 0.27], [0, 0.26], [0.13, -0.03], [0.24, -0.19], [0.42, -0.22], [0.95, -0.17], [1.55, 0.02], [U[1], 0]],
  on: [[U[0], 0], [-0.48, -0.17], [-0.1, -0.13], [0, -0.13], [0.13, 0.2], [0.23, 0.29], [0.42, 0.1], [0.62, 0.17], [1.2, 0.1], [U[1], 0]],
  nod: [[U[0], 0], [-0.5, 0.1], [-0.08, -0.24], [0, -0.22], [0.13, 0.17], [0.22, 0.29], [0.42, 0.08], [0.6, 0.18], [1.15, 0.1], [1.6, -0.03], [U[1], 0]],
  yaw: [[U[0], 0], [-0.46, -0.2], [-0.06, 0.05], [0, 0.04], [0.16, 0.13], [0.44, -0.07], [0.9, 0.04], [U[1], 0]],
  roll: [[U[0], 0], [-0.46, 0.11], [-0.08, -0.05], [0, -0.04], [0.2, 0.02], [0.8, 0.07], [U[1], 0]],
  lid: [[U[0], OPEN], [-0.6, 1.98], [-0.24, 3.02], [-0.08, 2.92], [0, 2.94], [0.12, 2.5], [0.4, 1.12], [0.56, 1.3], [0.74, 1.2], [1.2, 1.32], [1.7, 2.08], [U[1], OPEN]],
  out: [[U[0], 0], [-0.5, -0.1], [-0.08, 1], [0, 1], [0.16, 1.15], [0.5, 0.2], [1.2, 0], [U[1], 0]],
};
const B = timing.broken;
const COURSES: Readonly<Record<string, Course>> = {
  broken: {
    up: [[0, 0], [0.1, -0.05], [0.3, -0.27], [0.62, -0.2], [0.78, -0.27], [1.1, -0.19], [1.26, -0.27], [1.62, -0.15], [1.8, -0.25], [2.02, 0.05], [2.2, -0.03], [B, 0]],
    on: [[0, 0], [0.12, 0.13], [0.34, 0.05], [0.62, -0.1], [0.8, 0.04], [1.1, -0.13], [1.28, 0.05], [1.62, -0.18], [1.8, -0.02], [2.05, -0.12], [B, 0]],
    nod: [[0, 0], [0.12, 0.26], [0.34, 0.2], [0.62, -0.02], [0.8, 0.21], [1.1, -0.06], [1.28, 0.22], [1.62, -0.14], [1.8, 0.1], [2.05, -0.15], [2.24, 0.03], [B, 0]],
    yaw: [[0, 0], [0.14, -0.2], [0.62, 0.17], [0.82, -0.08], [1.1, 0.22], [1.3, -0.1], [1.62, 0.26], [1.95, -0.08], [B, 0]],
    roll: [[0, 0], [0.16, 0.12], [0.62, -0.12], [0.84, 0.08], [1.1, -0.14], [1.32, 0.08], [1.62, -0.16], [2, 0.06], [B, 0]],
    lid: [[0, OPEN], [0.13, 0.2], [0.22, 0.42], [0.33, 0.24], [0.62, 0.42], [0.76, 0.22], [1.1, 0.46], [1.24, 0.22], [1.62, 0.6], [1.76, 0.3], [2.04, 2.3], [2.22, 1.94], [B, OPEN]],
    out: [[0, 0], [0.12, -0.25], [1.9, -0.25], [B, 0]],
  },
  stagger: {
    up: [[0, 0], [0.13, -0.14], [0.32, -0.04], [0.52, -0.09], [stagger, 0]], on: [[0, 0], [0.15, -0.26], [0.42, -0.15], [0.62, -0.08], [stagger, 0]],
    nod: [[0, 0], [0.14, -0.32], [0.4, 0.07], [0.6, -0.05], [stagger, 0]], yaw: [[0, 0], [0.16, 0.24], [0.45, -0.08], [stagger, 0]], roll: [[0, 0], [0.16, 0.15], [0.44, -0.07], [stagger, 0]],
    lid: [[0, OPEN], [0.17, 2.7], [0.42, 1.62], [0.64, 2.16], [stagger, OPEN]], out: [[0, 0], [0.16, -0.25], [0.5, 0.2], [stagger, 0]],
  },
  flinch: { up: [[0, 0], [0.07, -0.05], [flinch, 0]], on: [[0, 0], [0.07, -0.1], [flinch, 0]], nod: [[0, 0], [0.07, -0.12], [flinch, 0]], roll: [[0, 0], [0.08, 0.06], [flinch, 0]], lid: [[0, OPEN], [0.09, OPEN - 0.3], [flinch, OPEN]], out: [[0, 0], [0.07, -0.3], [flinch, 0]] },
  // Its braids find a hold first, then it hauls itself up on them, and only then it opens.
  rise: {
    up: [[0, -2.5], [0.42, -2.42], [0.72, -1.15], [0.82, -1.08], [1.1, 0.09], [rise, 0]], nod: [[0, 0.3], [0.5, 0.3], [0.78, 0.12], [1.08, -0.12], [rise, 0]], roll: [[0, -0.2], [0.5, -0.2], [0.78, 0.13], [1.1, -0.04], [rise, 0]],
    yaw: [[0, 0.5], [0.45, 0.5], [1.05, -0.06], [rise, 0]], lid: [[0, 0.03], [0.74, 0.03], [1.16, 2.24], [rise, OPEN]], out: [[0, -0.25], [0.8, -0.25], [rise, 0]],
  },
  // It shuts for good, topples over backwards, and springs open once more as it strikes the floor.
  death: {
    up: [[0, 0], [0.14, 0.05], [0.42, -0.62], [0.5, -0.57], [0.6, -0.63], [1.15, -0.63]], on: [[0, 0], [0.42, -0.2], [1.15, -0.24]], nod: [[0, 0], [0.12, 0.12], [0.44, -1.12], [0.52, -1.02], [0.62, -1.13], [1.15, -1.13]],
    yaw: [[0, 0], [0.45, 0.2], [1.15, 0.22]], roll: [[0, 0], [0.42, 0.16], [1.15, 0.12]], lid: [[0, OPEN], [0.22, 0.03], [0.4, 0.05], [0.58, 0.85], [0.8, 0.12], [0.9, 0.2], [1.02, 0.05], [1.15, 0.05]], out: [[0, 0], [0.2, -0.25], [1.15, -0.25]],
  },
};
/** An act and its second, on the one line of the blow where it belongs to it. */
const placeOf = (act: string, t: number): { course: Course; at: number } =>
  act === "windup" ? { course: BLOW, at: t - windup } : act === "lash" ? { course: BLOW, at: t } : act === "rest" ? { course: BLOW, at: lunge + t } : { course: COURSES[act] ?? {}, at: t };

export const blend = (act: string, before: string): number => {
  if ((before === "windup" && act === "lash") || (before === "lash" && act === "rest")) return 0.001;
  return act === "rest" ? 0.2 : act === "windup" ? 0.2 : act === "broken" ? 0.2 : act === "stagger" ? 0.17 : /^(flinch|death)$/.test(act) ? 0.1 : act === "lash" ? 0.08 : 0.32;
};

/** What the page knows of it besides its act: how far it has turned in all, and how hard it draws at one it keeps, 0 to 1. */
export interface Own { spun: number; draws: number }

/** Held high over its rim, both curled forward: what tells it from all others before it strikes. */
const threat = (s: number, [x, y, z]: Vec3, time: number, seed: number): Vec3[] => through3([
  [x, y, z], [s * 0.62, y + 0.12, z + 0.16], [s * 0.93, y + 0.62, z + 0.14], [s * 0.92, y + 1.16, z + 0.16], [s * (0.72 + 0.02 * drift(time, seed + s, 1.1)), y + 1.42, z + 0.42], [s * (0.5 + 0.03 * drift(time, seed + s, 1.3)), y + 1.3 + 0.03 * drift(time, seed - s, 1.2), z + 0.72],
]);
/** Shot out to the full length of the blow. */
const struck = (s: number, [x, y, z]: Vec3, count: number): Vec3[] => Array.from({ length: count }, (_, i): Vec3 => {
  const f = i / (count - 1);
  return [lerp(x, s * 0.62, f ** 0.8), y + 0.12 * Math.sin(Math.PI * f) - (y - 0.42) * f ** 1.4, lerp(z, LOCKET.reach - 0.25, f)];
});
/** From one place to another round a shoulder, over the top, as a whip goes. */
function over(from: Vec3, to: Vec3, about: Vec3, k: number): Vec3 {
  const part = (p: Vec3): [number, number, number] => { const [x, y, z] = [p[0] - about[0], p[1] - about[1], p[2] - about[2]]; const flat = Math.hypot(x, z); return [Math.hypot(flat, y), Math.atan2(y, flat), Math.atan2(x, z)]; };
  const [a, b] = [part(from), part(to)];
  // It throws its length out late: first it swings round, then it runs out.
  const [r, up, side] = [lerp(a[0], b[0], k ** 1.25), lerp(a[1], b[1], k), lerp(a[2], b[2], Math.min(1, k * 1.3))];
  return [about[0] + Math.cos(up) * Math.sin(side) * r, about[1] + Math.sin(up) * r, about[2] + Math.cos(up) * Math.cos(side) * r];
}

export const pose: Creature["pose"] = (rig, act, t, moment) => {
  const { time, seed, speed, way, trod = way, turning = 0, surge = { ahead: 0, left: 0 }, before, since = t } = moment;
  const own = moment.own as Own | undefined;
  const { course, at } = placeOf(act, t);
  const read = (name: keyof Course, second = at): number => (course[name] ? flow(course[name]!, second) : name === "lid" ? OPEN : 0);
  const goes = act === "crawl" ? 1 : 0;
  const alive = act === "death" ? 1 - smooth(0, 0.3, t) : 1;
  const walked = trod + (own?.spun ?? 0) * 0.85;
  const round = (walked / STRIDE) * TURN;
  const draws = own?.draws ?? 0;

  // ---------- The case ----------
  const breath = Math.sin(time * 1.9 + seed * 1.7) + 0.35 * drift(time, seed, 0.2);
  const lean = Math.max(-0.16, Math.min(0.16, surge.ahead * 0.016));
  const bend = Math.max(-0.16, Math.min(0.16, turning * 0.045));
  const beat = (late: number): number => Math.sin(round * 2 - late);
  const nod = -0.045 + 0.02 * alive * drift(time, seed + 1, 0.16) + read("nod") + goes * (0.1 - 0.05 * beat(0.9)) + lean + draws * (0.1 + 0.04 * Math.sin(time * 4));
  const yaw = 0.05 * alive * drift(time, seed + 2, 0.13) + read("yaw") + goes * 0.05 * Math.sin(round - 0.6) + bend;
  const roll = 0.075 + 0.022 * alive * drift(time, seed + 3, 0.18) + read("roll") + goes * 0.055 * Math.sin(round) - bend * 0.8;
  const up = 0.014 * breath * alive + read("up") + goes * (0.028 * beat(0) - 0.03);
  const on = 0.02 * alive * drift(time, seed + 4, 0.15) + read("on") + goes * (0.03 * beat(1.5) + 0.03);
  rig.turn("case", nod, yaw, roll).move("case", 0, up, on);
  // The rules know its cameo only by height and depth: it hangs so that this stays in the middle, however the case tilts.
  const off = rig.point("case", [0, GEM, 0.12])[0];
  rig.move("case", -off * (act === "death" ? alive : 1) + goes * 0.018 * Math.sin(round), up, on);

  // ---------- What follows it ----------
  const lag = swing((s) => read("nod", at + (s - t)) * 1.1 + 0.4 * read("up", at + (s - t)), t, { hz: 2.6, damp: 0.16 }) - read("nod") * 1.1 - 0.4 * read("up");
  rig.turn("ring", Math.max(-1.1, Math.min(1.1, 1.5 * lag)) - goes * 0.13 * beat(1.7) - lean * 1.5, 0.16 * drift(time, seed + 5, 0.3) - bend * 2, 0.05 * drift(time, seed + 6, 0.4));
  const flap = act === "idle" || goes ? 0.1 * drift(time, seed + 7, 0.22) + 0.07 * Math.max(0, drift(time, seed + 8, 0.45)) - goes * 0.1 * beat(1.4) - lean * 0.9 - bend * 1.2 : 0;
  rig.turn("lid", 0, Math.max(0.02, read("lid") + flap) - OPEN);
  // Now and then she looks up from her picture and after him; when it rears she comes out of it.
  const peers = act === "idle" ? smooth(0.15, 0.55, drift(time, seed + 9, 0.12)) : 0;
  const out = read("out") + 0.4 * peers;
  rig.move("face", -0.01 * out, 0.006 * breath - 0.05 * Math.max(0, out), 0.1 * out)
    .turn("face", 0.24 * Math.max(0, out) - 0.4 * lag + goes * 0.05 * beat(2.1), 0.32 * peers * drift(time, seed + 10, 0.35) + 0.07 * drift(time, seed + 11, 0.2) - yaw * 0.5, 0.2 * read("out") - 0.07 * peers + 0.05 * drift(time, seed + 12, 0.17));

  // ---------- Its braids ----------
  const rate = Math.hypot(speed.ahead, speed.left) + Math.abs(turning) * 0.85;
  const steps = goes || smooth(0.5, 1.5, Math.abs(turning)) * (act === "idle" ? 1 : 0);
  // Coming out of a step, or going into one, they are set down anew and not drawn over the floor.
  const over3 = before && (before.act === "crawl") !== (act === "crawl" || moment.act === "crawl") ? since / blend(moment.act, before.act) : 1;
  const hop = over3 < 1 ? 0.07 * Math.sin(Math.PI * over3) ** 2 : 0;
  for (const braid of BRAIDS) {
    const { foot, phase, row, s, long, joints } = braid;
    const count = joints.length;
    const root = rig.point("case", braid.root);
    const at01 = walked / STRIDE + phase;
    const k = at01 - Math.floor(at01);
    const swings = k < 0.5 ? null : stride((k - 0.5) * 2);
    const [left, ahead] = rate > 0.05 ? [(speed.left + turning * foot[2]) / rate, (speed.ahead - turning * foot[0]) / rate] : [0, 1];
    const along = steps * STRIDE * (swings ? lerp(-0.25, 0.25, swings.along) : 0.25 - k);
    const high = steps * (swings ? 0.19 * swings.up : 0);
    const stands: [number, number, number] = [foot[0] + left * along, foot[1] + high + hop, foot[2] + ahead * along];
    // Its loose end hangs as it is lifted, but never so far that it brushes over the floor.
    let drop = 0.8 * Math.asin(Math.min(1, (high + hop) / 0.36));
    const pull: [number, number, number] = [-left * high * 0.5 + 0.02 * drift(time, seed + row * 3 + s, 0.25) - surge.left * 0.008, 0, -ahead * high * 0.5 + 0.02 * drift(time, seed - row * 5 - s, 0.22) - surge.ahead * 0.008];
    let length = long;
    if (act === "stagger") {
      // It catches itself in two hasty steps, three braids at a time.
      const d = phase * 0.26;
      const back = ease(0.02 + d, 0.22 + d, t) - ease(0.46 + d, 0.72 + d, t);
      const lifts = Math.sin(Math.PI * ease(0.02 + d, 0.22 + d, t)) + Math.sin(Math.PI * ease(0.46 + d, 0.72 + d, t));
      stands[2] -= 0.2 * back;
      stands[1] += 0.09 * lifts;
      drop = 0.2 * lifts;
    } else if (act === "rise") {
      const d = 0.05 * ((row * 2 + (s > 0 ? 1 : 0) * 3) % 5);
      const comes = ease(0.02 + d, 0.3 + d, t), lands = ease(0.28 + d, 0.46 + d, t);
      for (const i of [0, 2] as const) stands[i] = lerp(foot[i] * 0.55, foot[i], ease(0.12 + d, 0.46 + d, t));
      stands[1] = lerp(-0.7, 0.62, comes) - lands * (0.62 - foot[1]);
      drop = 1.1 * comes * (1 - lands) - 1.2 * (1 - comes);
      length = Math.max(long, Math.hypot(root[0] - stands[0], root[1] - stands[1], root[2] - stands[2]) * 1.04 + 0.4 * (1 - ease(0.7, 1.15, t)));
    }
    let line = spread(arch(root, stands, length, pull), count);
    let [flat, thick] = [1, 1];
    let aside = goes ? asideOf({ root, foot: stands }) : asideOf(braid);
    const lead = (from: number, to: number, late: number, clock: number) => (i: number): number => ease(from + (late * i) / (count - 1), to + (late * i) / (count - 1), clock);
    const towards = (other: readonly Vec3[], by: (i: number) => number): void => { line = line.map((p, i) => mix(p, other[i]!, by(i))); };

    if (row === 0) {
      if (course === BLOW) {
        const up1 = lead(-0.74, -0.26, 0.12, at);
        const raised = spread(threat(s, root, time, seed), count);
        towards(raised, up1);
        for (let i = 1; i < count; i++) { const b = Math.sin(Math.PI * up1(i)) * (i / (count - 1)); line[i] = [line[i]![0] + s * 0.26 * b, line[i]![1] + 0.1 * b, line[i]![2] + 0.12 * b]; }
        const far = struck(s, root, count);
        line = line.map((p, i) => { const f = i / (count - 1); const w = ease(-0.1 + 0.02 * f, timing.hits + 0.03, at); return w > 0 && i > 0 ? over(p, far[i]!, root, w) : p; });
        // Spent, they fall to the floor in a wave, and are hauled back in, their ends last.
        const falls = ease(timing.hits, 0.26, at);
        if (at > timing.hits) line = line.map(([x, y, z], i) => { const f = i / (count - 1); const wave = falls * f * (1 - f) * Math.sin(f * 9 - at * 26); return [x + s * 0.5 * wave, Math.max(0.06, lerp(y, 0.06 + 0.5 * (1 - f) ** 2, falls * f) + 0.7 * wave), z]; });
        const home = spread(arch(root, stands, long, pull), count);
        const comesHome = (i: number): number => ease(0.17 - 0.03 * (i / count), 0.56 + 0.12 * (i / count), at);
        towards(home, comesHome);
        const away = ease(-0.05, timing.hits, at) * (1 - ease(0.17, 0.5, at));
        thick = 1 - 0.18 * away;
        flat = Math.max(1 - ease(-0.7, -0.5, at), ease(0.5, 0.72, at));
        const glows = ease(-0.5, -0.16, at) * (1 - ease(0.2, 0.42, at));
        rig.size(`${braid.name}ember`, Math.max(0.01, glows * 6));
      } else {
        rig.size(`${braid.name}ember`, 0.01);
        if (act === "broken") {
          const caught = through3((s > 0
            ? [braid.root, [0.17, 0.6, 0.2], [0.1, 0.74, 0.46], [0.02, 1.02, 0.66], [0.06, 1.22, 0.92], [0.2, 1.12, 1.18]]
            : [braid.root, [-0.2, 0.66, 0.17], [-0.38, 0.86, 0.22], [-0.66, 1.0, 0.36], [-0.94, 1.08, 0.52], [-1.16, 0.98, 0.62]]) as Vec3[]).map((p) => rig.point("case", p));
          const free = lead(1.76, 2.2, 0.14, t);
          const keeps = (i: number): number => ease(0.01, 0.27, t) * (1 - free(i));
          const fight = smooth(0.1, 0.4, t);
          towards(spread(caught, count).map((p, i): Vec3 => {
            const f = Math.max(0, i / (count - 1) - 0.42) / 0.58;
            const a = t * 9.5 - f * 2.6 + s * 1.7;
            return [p[0] - 0.12 * f * fight * Math.sin(a * 1.31), Math.max(p[1] + 0.3 * f * fight * Math.sin(a), 0.42 * f), Math.max(Math.min(p[2], 0.2), p[2] + 0.3 * f * fight * Math.cos(a * 0.83 + s))];
          }), keeps);
          // It is swung round in front of the case, and not drawn through it.
          for (let i = 1; i < count; i++) line[i] = [line[i]![0], line[i]![1] + 0.12 * Math.sin(Math.PI * keeps(i)), line[i]![2] + 0.5 * Math.sin(Math.PI * keeps(i)) * Math.min(1, i / 4)];
          // They swing far round, and must not swing through the way their joints are measured from: that way goes round with them.
          const [half, whole] = (s > 0 ? [[0.14, -0.67, -0.72], [-0.8, 0.37, 0.46]] : [[0.6, 0.47, -0.65], [-0.12, 0.65, -0.75]]) as [Vec3, Vec3];
          aside = mix(mix(aside, half, keeps(3)), mix(half, whole, keeps(3)), keeps(3));
          flat = ease(2, 2.3, t);
        } else if (act === "stagger") towards(spread(threat(s, root, time, seed), count), (i) => 0.3 * (i / (count - 1)) * (ease(0, 0.17, t) - ease(0.3, 0.7, t)));
      }
    }
    if (row === 2 && s < 0) {
      // As on the sheet: the hind one feels about in the air whenever it stands still.
      const feels = act === "idle" ? ease(0.25, 1.5, since) * (1 - steps) : 0;
      if (feels > 0) {
        const tip = (n: number, much: number): number => much * drift(time, seed + 20 + n, 0.42);
        const [x, y, z] = [root[0] - FEELS[0]![0], root[1] - FEELS[0]![1], root[2] - FEELS[0]![2]];
        towards(spread(through3(FEELS.map(([a, b, c], n): Vec3 => { const f = n / 4; return [a + x + tip(1 + n * 0.12, 0.13 * f), b + y + tip(4 + n * 0.12, 0.16 * f), c + z + tip(7 + n * 0.12, 0.2 * f)]; })), count), (i) => (i ? ease(0, 1, feels) : 0));
        flat = 1 - ease(0.25, 0.9, feels);
      }
    }
    if (act === "death") {
      const out3 = Math.hypot(foot[0], foot[2]);
      const [x0, y0, z0] = [root[0], Math.max(0.08, root[1]), root[2]];
      const limp = Array.from({ length: count }, (_, i): Vec3 => { const f = i / (count - 1); const w = 0.12 * f * Math.sin(f * 7 + row * 2 + s); return [lerp(x0, (foot[0] / out3) * 1.32, f) + (foot[2] / out3) * w, 0.09 + (y0 - 0.09) * (1 - f) ** 4 + 0.09 * smooth(0.6, 0.86, f) * (1 - smooth(0.86, 1, f)), lerp(z0, (foot[2] / out3) * 1.32 - 0.12, f) - (foot[0] / out3) * w]; });
      towards(limp, lead(0.16, 0.56, 0.14, t));
      line = line.map(([x, y, z]) => [x, Math.max(0.085, y), z]);
      line[0] = root;
    }
    lay(rig, braid, line, { thick, flat, drop, aside });
  }
};
