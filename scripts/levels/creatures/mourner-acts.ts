import { Quaternion, Vector3 } from "three";
import { MOURNER, mourner } from "../../../src/levels/foes/mourner";
import type { Moment, Rig } from "../../arena/creatures/rig";
import { LENGTHS } from "./mourner-shape";
import { drift, ease, flow, swing } from "./motion";
import { SIDES, type Timing, TURN } from "./terror-kit";

/**
 * How the Bell-Shroud moves. Nobody is in it, so there is one thing that leads, a hand in its nape as it were, and everything else hangs
 * on that and comes late: chest, neck and head, sleeves, seven lengths of wet velvet on three joints each, the bell, and in it the fire.
 */
export const timing: Timing = { tune: mourner.tune, gait: "drift", strike: "dirge", gather: 0.6, hits: MOURNER.rings, broken: MOURNER.broken, round: 2.4, death: 1.3 };
const { tune } = timing;

type Keys = readonly (readonly [second: number, value: number])[];
/** What leads: up, ahead, aside in metres; how it bows, nods and leans; how upright its neck stands; sleeves up and forward; the arch before the bell; the bell; how far it lies in a heap, and how flat that is. */
type Track = "up" | "ahead" | "aside" | "bow" | "nod" | "lean" | "neck" | "lift" | "reach" | "opens" | "bell" | "heap" | "flat" | "twist";
type Tracks = Partial<Record<Track, Keys>>;
/** The dirge is one movement from the first second of its warning to the last of its rest, so that nothing begins anew where one act follows the other. It strikes at 1.05. */
const DIRGE: Tracks = {
  up: [[0, 0], [0.4, -0.14], [0.68, 0.17], [0.95, 0.15], [1.05, 0.03], [1.22, -0.1], [1.6, -0.05], [2.3, 0.02], [3.1, 0]],
  ahead: [[0, 0], [0.42, -0.13], [0.7, -0.09], [0.95, -0.11], [1.07, 0.1], [1.26, 0.17], [1.9, 0.05], [3.1, 0]],
  bow: [[0, 0], [0.36, 0.23], [0.66, -0.22], [0.95, -0.27], [1.06, 0.16], [1.2, 0.34], [1.62, 0.22], [2.4, -0.03], [3.1, 0]],
  nod: [[0, 0], [0.42, 0.4], [0.64, -0.24], [0.95, -0.28], [1.1, 0.26], [1.27, 0.42], [1.75, 0.26], [2.6, -0.04], [3.1, 0]],
  neck: [[0, 0], [0.37, 0.03], [0.52, 1.1], [0.62, 0.96], [0.72, 1], [1.6, 1], [2.75, 0]],
  lift: [[0, 0], [0.4, -0.13], [0.76, 0.98], [0.95, 1.05], [1.07, 0.74], [1.28, 0.42], [1.75, 0.2], [2.45, -0.04], [3.1, 0]],
  reach: [[0, 0], [0.4, 0.22], [0.78, -0.2], [0.95, -0.25], [1.08, -0.72], [1.27, -0.92], [1.75, -0.4], [2.5, 0.05], [3.1, 0]],
  opens: [[0, 0], [0.42, -0.12], [0.8, 0.98], [0.95, 1.04], [1.1, 1.14], [1.5, 0.72], [2.2, 0.2], [2.7, -0.07], [3.1, 0]],
  bell: [[0, 0], [0.44, 0.34], [0.76, -0.68], [0.95, -0.76], [1.06, 0.52], [1.3, -0.42], [1.56, 0.29], [1.84, -0.2], [2.14, 0.13], [2.46, -0.07], [2.9, 0]],
};
const TRACKS: Readonly<Record<string, Tracks>> = {
  // A shot rings the bell and pushes the cloth in where it went.
  flinch: { ahead: [[0, 0], [0.08, -0.06], [0.2, 0]], bow: [[0, 0], [0.07, -0.11], [0.2, 0]], nod: [[0, 0], [0.1, 0.15], [0.2, 0]], bell: [[0, 0], [0.07, 0.22], [0.2, 0]], opens: [[0, 0], [0.1, 0.12], [0.2, 0]] },
  // Struck where its heart would be: the bell first, then the chest, the head whips after it.
  stagger: {
    up: [[0, 0], [0.13, -0.09], [0.42, 0.03], [0.8, 0]], ahead: [[0, 0], [0.14, -0.2], [0.32, -0.25], [0.8, 0]], bow: [[0, 0], [0.13, -0.27], [0.4, 0.13], [0.62, -0.03], [0.8, 0]], lean: [[0, 0], [0.16, 0.1], [0.38, -0.1], [0.58, 0.05], [0.8, 0]],
    nod: [[0, 0], [0.09, 0.2], [0.25, -0.38], [0.47, 0.22], [0.66, -0.06], [0.8, 0]], lift: [[0, 0], [0.19, 0.44], [0.42, 0.16], [0.8, 0]], reach: [[0, 0], [0.17, -0.5], [0.42, 0.18], [0.8, 0]], opens: [[0, 0], [0.18, 0.42], [0.5, 0.08], [0.8, 0]],
    bell: [[0, 0], [0.11, 0.46], [0.3, -0.42], [0.5, 0.27], [0.67, -0.13], [0.8, 0]],
  },
  // Whatever held it lets go. It drops like washing from a line, lies over its own bell and heaves, and is drawn up again by the nape.
  broken: {
    up: [[0, 0], [0.09, 0.05], [0.2, 0]], heap: [[0, 0], [0.08, 0.02], [0.2, 0.3], [0.38, 0.99], [0.48, 0.95], [0.6, 1], [1.76, 1], [1.9, 0.93], [2.24, 0.12], [2.4, 0]], twist: [[0, 0], [0.42, 0.34], [1.1, 0.22], [1.8, 0.3], [2.4, 0]],
    bow: [[0, 0], [0.12, 0.12], [0.4, 0.14], [1.8, 0.1], [2.1, -0.1], [2.4, 0]], nod: [[0, 0], [0.1, -0.2], [0.42, 0.5], [0.6, 0.35], [1.8, 0.4], [2.12, 0.5], [2.4, 0]], opens: [[0, 0], [0.4, 1], [1.85, 1], [2.2, 0.3], [2.4, 0]],
  },
  // It is pulled up out of the floor by its head, and the cloth follows as it unfolds.
  rise: {
    heap: [[0, 1], [0.22, 0.98], [0.98, 0.04], [1.12, -0.03], [1.3, 0]], flat: [[0, 1], [0.5, 0.2], [0.72, 0]], twist: [[0, -0.9], [1.0, 0.06], [1.3, 0]], nod: [[0, 0.7], [0.85, 0.3], [1.08, -0.1], [1.3, 0]], opens: [[0, 0.8], [0.9, 0.2], [1.3, 0]],
  },
  // Its last: it draws itself up once more, the bell strikes, and there is only cloth, which sinks and spreads.
  death: {
    up: [[0, 0], [0.16, 0.1], [0.3, 0]], bow: [[0, 0], [0.15, -0.2], [0.5, 0.2], [1.3, 0.1]], neck: [[0, 0], [0.16, 0.9], [0.4, 0]], nod: [[0, 0], [0.17, -0.3], [0.55, 0.6], [1.3, 0.4]], lift: [[0, 0], [0.2, 0.5], [0.7, 0]], opens: [[0, 0], [0.22, 0.5], [0.7, 0.9], [1.3, 1]],
    heap: [[0, 0], [0.17, 0], [0.4, 0.45], [0.68, 1], [1.3, 1]], flat: [[0, 0], [0.5, 0], [0.95, 0.6], [1.3, 0.85]], twist: [[0, 0], [0.2, -0.06], [0.75, 0.7], [1.3, 0.95]], bell: [[0, 0], [0.18, -0.5], [0.4, 0.3], [0.7, 0]],
  },
};

const turned = (rig: Rig, bone: string, x: number, y: number, z: number): void => {
  const long = Math.hypot(x, y, z);
  rig.turns[rig.at(bone)]!.copy(long < 1e-9 ? new Quaternion() : new Quaternion().setFromAxisAngle(new Vector3(x / long, y / long, z / long), long));
};
/** How far each joint of each length turns out in the heap, so that the cloth comes down to the floor and runs out along it (found by trying, with the chest as low as `broken` has it). */
const LIES = [[0.73, 0.75, 0.08], [0.45, 0.4, 0.02], [0.5, 0.4, 0.02], [0.45, -0.09, 0.02], [0.45, -0.3, 0.02], [0.45, -0.23, 0.02], [0.5, 0.26, 0.02]];
const hold = (x: number, most: number): number => most * Math.tanh(x / most);

export function pose(rig: Rig, act: string, t: number, { time, seed, speed, turning = 0, surge, before }: Moment): void {
  const into = act === "windup" ? 0 : act === "dirge" ? tune.windup : act === "rest" ? tune.windup + tune.lunge : -1;
  const tracks = into < 0 ? (TRACKS[act] ?? {}) : DIRGE;
  const now = t + Math.max(0, into);
  const at = (name: Track, s = now): number => { const keys = tracks[name]; return keys ? flow(keys, s) : 0; };
  /** What hangs: it follows its lead by a spring and swings on. */
  const hangs = (lead: (s: number) => number, by: number, hz: number, damp = 0.3): number => (into < 0 && !TRACKS[act] ? 0 : swing(lead, now - by, { hz, damp }));

  // A shot does not stop it in its walk: the cloth goes on trailing.
  const hit = act === "flinch" && before?.act === timing.gait ? before : undefined;
  const goes = act === timing.gait || hit ? 1 : 0;
  const [heap, flat] = [at("heap"), at("flat")];
  const free = 1 - Math.min(1, Math.max(0, heap));
  // It goes as mourners go: a slow step, a halt, a slow step. The bell tells the time.
  const beat = (((hit?.t ?? 0) + t) / timing.round) * TURN;
  const sway = goes * Math.sin(beat);
  const halts = goes * Math.sin(beat * 2 + 0.6);
  const [aside, haste] = [hold((goes * speed.left) / tune.speed, 1), hold((surge?.ahead ?? 0) * 0.02, 0.16)];
  const whirl = hold(turning * 0.12, 0.28);

  // ---------- The one that leads ----------
  const bob = 0.042 * drift(time, seed, 0.24) + 0.04 * halts;
  const breath = drift(time, seed + 2, 0.31);
  const bow = at("bow") + 0.11 * goes + 0.055 * halts + 0.035 * breath + haste;
  const lean = at("lean") + 0.07 * sway - 0.12 * aside - 0.3 * whirl + 0.04 * drift(time, seed + 5, 0.17);
  // It hangs above the floor, but what is dead lies on it.
  const sinks = act === "death" && before && before.act !== "broken" ? MOURNER.hangs * heap : 0;
  rig.move("base", at("aside") + 0.05 * sway * free, (bob + at("up")) * Math.max(0, free) - sinks, at("ahead") + 0.04 * goes * Math.sin(beat * 2));
  rig.turn("pall", 0, at("twist") + 0.05 * sway, 0).size("pall", 1 + 0.1 * flat, 1 - 0.93 * Math.max(0, flat), 1 + 0.1 * flat);
  // Fallen, it still heaves: something under it wants up, now here, now there.
  const heaves = act === "broken" ? ease(0.5, 0.85, t) * (1 - ease(1.6, 1.85, t)) : 0;
  const [heave, tug] = [heaves * Math.sin(t * 6.1), heaves * Math.sin(t * 9.7 + 1)];
  rig.move("chest", 0.05 * tug, -1.26 * heap + 0.05 * heave, -0.12 * heap).size("chest", 1 + 0.1 * heap, 1 - 0.36 * heap + 0.05 * heave, 1 + 0.06 * heap);
  rig.turn("chest", bow + 0.06 * tug, 0.05 * drift(time, seed + 3, 0.2) - 0.5 * whirl, lean + 0.07 * heave);

  // ---------- The broken neck ----------
  // Its head lies on one shoulder. After a while it rolls over to the other, slowly, chin last.
  const lies = (s: number): number => { const x = Math.sin(s * 0.55 + seed) * 2.4; return (x / Math.sqrt(1 + x * x)) * 1.08; };
  const crooked = (1 - at("neck")) * free;
  const over = (s: number): number => 0.7 * lies(s) + 0.05 * drift(s, seed + 8, 0.6) - 0.05 * goes * Math.sin(beat - 0.7);
  const [nod, nodded] = [hangs((s) => at("nod", s), 0, 3.4, 0.55), hangs((s) => at("nod", s), 0.05, 2.6, 0.4)];
  rig.turn("neck", 0.07 * crooked + 0.55 * nod + 0.04 * halts + 0.35 * heap - 0.4 * haste, 0.1 * lies(time) * crooked + 0.3 * whirl, over(time) * crooked + 0.85 * heap - 0.7 * lean);
  rig.turn("head", 0.1 * crooked + 0.55 * nodded + 0.05 * drift(time, seed + 4, 0.35) + 0.45 * heap, 0.16 * lies(time - 0.5) * crooked + 0.12 * drift(time, seed + 6, 0.21) + 0.5 * whirl, over(time - 0.24) * 0.92 * crooked + 0.5 * heap + 0.05 * tug);

  // ---------- The lengths ----------
  // What is heavy stays where it was: the hem hangs plumb under a chest that bows, is left behind as it darts, and spreads when it drops.
  const plumb = (s: number): number => at("bow", s) + 1.25 * at("ahead", s);
  const tilts = [0, 1, 2].map((i) => hangs(plumb, 0.045 * i, 1.15 - 0.12 * i, 0.26));
  const leans = [0, 1, 2].map((i) => hangs((s) => at("lean", s), 0.05 + 0.05 * i, 1.2 - 0.1 * i, 0.26));
  const drops = [0.03, 0.09, 0.15].map((by) => { const x = hangs((s) => at("up", s), by, 1.5, 0.34) - at("up"); return x > 0 ? 1.3 * x : 0.5 * x; });
  const opens = [0, 0.05, 0.1].map((by) => hangs((s) => at("opens", s), by, 2.3, 0.42));
  const lifted = hangs((s) => at("lift", s), 0.05, 1.7, 0.35);
  const plunge = [0, 0.05, 0.1].map((by) => Math.max(0, by && tracks.heap ? at("heap", now - (act === "rise" ? 0.35 : 1) * by) : heap) ** 1.25);
  LENGTHS.forEach(({ middle, joints }, n) => {
    const [sin, cos] = [Math.sin((middle * Math.PI) / 180), Math.cos((middle * Math.PI) / 180)];
    const before = Math.max(0, cos) ** 0.6, side = Math.abs(sin), hand = Math.sign(sin) || 1;
    joints.forEach((bone, i) => {
      const last = i ? tilts[i - 1]! : 0, leant = i ? leans[i - 1]! : 0;
      // Drawn along behind as it goes; in front the bell is in the way.
      const drawn = goes * [0.2, 0.09, 0.1][i]! * (1 - 0.72 * before) + goes * 0.03 * Math.sin(beat * 2 - 0.9 - 0.8 * i);
      let x = drawn - (i ? tilts[i]! - last : tilts[0]! - 1.25 * at("ahead") + 0.11 * goes + 0.6 * haste) * (1 - 0.35 * before) + 0.9 * haste * (i + 1) * 0.5;
      let z = -(leans[i]! - leant) * 0.9 + 0.13 * aside * (i ? 0.5 : 1) * (1 + 0.3 * i) - (i ? 0.03 : 0.045) * goes * Math.sin(beat - 0.6 - 0.7 * i);
      // A slow wave runs round it and down.
      const wave = (0.03 + 0.03 * i) * drift(time - 0.32 * i, seed + n * 0.13, 0.33 + 0.12 * goes) * (1 + 0.5 * goes);
      const part = opens[i]!;
      const out = wave + drops[i]! * (0.5 + 0.3 * i) + Math.abs(whirl) * 0.35 + [0.17, 0.05, -0.04][i]! * part * (before + 0.45 * side) + 0.13 * lifted * side * (i ? 0.3 : 1);
      const along = 0.6 * wave + [0.23, 0.08, 0.03][i]! * part * hand * (before > 0.6 ? 1 : 0.62 * side) - whirl * [0.7, 0.5, 0.5][i]!;
      x *= free;
      z *= free;
      // In a heap each lies its own way, folded short.
      const fell = plunge[i]!;
      const flung = fell * (LIES[n]![i]! + (i ? 0 : 0.06 * Math.sin(t * 6.1 - n) * heaves));
      turned(rig, bone, x - (out * free + flung) * cos + (along * free + fell * 0.3 * Math.sin(n * 1.7 + i)) * sin, 0, z + (out * free + flung) * sin + (along * free + fell * 0.3 * Math.sin(n * 1.7 + i)) * cos);
      const short = 1 - fell * [0.42, 0.2, 0.2][i]!;
      rig.size(bone, 1 + 0.12 * Math.max(0, fell) * (i ? 0 : 1), short, 1 + 0.12 * Math.max(0, fell) * (i ? 0 : 1));
    });
  });

  // ---------- Sleeves ----------
  const [wrist, rags] = [hangs((s) => at("lift", s), 0.07, 2.1, 0.33), hangs((s) => at("lift", s), 0.13, 1.6, 0.28)];
  const [bent, trails] = [hangs((s) => at("reach", s) - at("bow", s), 0.06, 2, 0.34), hangs((s) => at("reach", s) - at("bow", s), 0.12, 1.5, 0.28)];
  for (const s of SIDES) {
    const own = (n: number, hz: number, back = 0): number => drift(time - back, seed + n + s, hz);
    const lift = at("lift") + heap * (0.5 + 0.05 * Math.sin(t * 5 + s) * heaves);
    rig.turn(`arm${s}`, at("reach") - 0.6 * bow + 0.2 * goes + 0.07 * own(11, 0.27) + 0.05 * goes * Math.sin(beat * 2 - 0.5), 0.35 * whirl, s * (lift + 0.07 * own(13, 0.22) + 0.05 * breath) - 0.5 * lean + 0.1 * aside);
    rig.turn(`cuff${s}`, -0.5 * bent + 0.16 * goes + 0.07 * own(11, 0.27, 0.3) + 0.06 * goes * Math.sin(beat * 2 - 1.2), -0.3 * whirl, -s * (0.62 * wrist + 0.3 * heap) + s * 0.06 * own(13, 0.22, 0.35) + 0.08 * aside);
    rig.turn(`rag${s}`, -0.35 * trails + 0.12 * goes + 0.09 * own(11, 0.27, 0.6) + 0.08 * goes * Math.sin(beat * 2 - 1.9), 0, -s * (0.36 * rags - 0.5 * heap) + s * 0.08 * own(13, 0.22, 0.7) + 0.08 * aside);
  }

  // ---------- The bell ----------
  // It hangs on something that is not the cloth, so it swings in its own time; the fire in it comes after the bronze and strikes it.
  const tolls = goes * 0.19 * Math.sin(beat) + 0.06 * drift(time, seed + 20, 0.42) * free;
  const strikes = (s: number): number => at("bell", s);
  const clap = hangs(strikes, 0.05, 1.9, 0.2);
  const rock = act === "broken" ? 0.12 * Math.sin((t - 0.4) * 9) * ease(0.36, 0.46, t) * Math.exp(-Math.max(0, t - 0.4) * 2.2) : 0;
  const lying = act === "rise" ? 0 : ease(0.05, 0.95, heap);
  const under = act === "rise" ? ease(0, 0.8, heap) : 0;
  rig.move("bell", 0.02 * sway * free, -1.33 * lying + 0.6 * lying * (1 - lying) - 1.5 * under + 0.1 * at("lift") * (into < 0 ? 0 : 1), -0.2 * lying);
  rig.turn("bell", at("bell") * (1 - lying) + tolls + 0.1 * goes - 1.86 * lying + rock * 0.4, 0, 0.5 * lean * free - 0.06 * goes * Math.sin(beat - 0.9) + rock + 0.1 * aside);
  rig.move("chain", 0.02 * sway * free, -1.3 * lying + 0.6 * lying * (1 - lying) - 1.5 * under + 0.1 * at("lift") * (into < 0 ? 0 : 1), -0.2 * lying).turn("chain", 0.35 * at("bell") * (1 - lying) + 0.4 * tolls, 0, 0.2 * lean * free).size("chain", Math.max(0.02, 1 - lying));
  rig.turn("clapper", 0.5 * (at("bell") - clap) - 0.9 * tolls + 0.2 * lying - rock, 0, 0.05 * drift(time, seed + 23, 0.5) - rock * 0.8);
  if (flat > 0 && act === "death") rig.move("bell", 0, -1.33 * lying + 0.6 * lying * (1 - lying) - 0.02 * flat, -0.2 * lying);
}

/** Within the dirge nothing has to lead over, for it is one movement. Long where it calms down, short where he must see an answer. */
export const blend = (act: string, before: string): number =>
  (act === "dirge" && before === "windup") || (act === "rest" && before === "dirge") ? 0 : act === "windup" ? 0.24 : act === "flinch" ? 0.07 : act === "stagger" || act === "broken" || act === "death" ? 0.12 : 0.4;
