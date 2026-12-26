import type { Creature, Moment, Rig } from "../../arena/creatures/rig";
import { lerp, smooth } from "../../arena/creatures/rig";
import { lay } from "./eyewall-cloth";
import { SHUTS } from "./eyewall-face";
import { BLOOMS, EYES, JOINTS, MID, MIDDLE, relief, ROLL, seat } from "./eyewall-map";
import { drift, ease, flow } from "./motion";
import { SIDES, TURN } from "./terror-kit";

/** How the Stare-Wall moves: heavy damp paper that swims. The brass in its middle leads, the sheet follows it outwards, joint after joint, and the corners come last. */

export interface Own {
  /** How long he has aimed at it, 0 to 1, and where he stands: to its left and above, in radians. */
  seen: number;
  left: number;
  up: number;
}
/** What the acts ask of the sheet at one second. What an act leaves out stays as it is here. */
interface Beat {
  /** Both ends roll in towards him; below 0 they trail behind. */
  curl: number;
  /** Pulled wide and flat, 1 as it stares. */
  taut: number;
  /** Hangs without strength; the top flops over. */
  limp: number;
  /** A dent that runs outwards from where it was hit. */
  dent: number;
  spin: number;
  /** How wide its sides bow in. */
  cup: number;
}
const CALM: Beat = { curl: 0, taut: 0, limp: 0, dent: 0, spin: 0, cup: 0 };
type Keys = readonly (readonly [number, number])[];
const beat = (t: number, keys: { [K in keyof Beat]?: Keys }): Beat => ({ ...CALM, ...Object.fromEntries(Object.entries(keys).map(([name, list]) => [name, flow(list, t)])) });

const BEATS: Readonly<Record<string, (t: number) => Beat>> = {
  windup: (t) => beat(t, {
    curl: [[0, 0], [0.14, 0.3], [0.4, 0.98], [0.45, 1], [0.6, 0.2], [0.7, -0.12], [0.82, 0]], taut: [[0.45, 0], [0.65, 1.08], [0.76, 0.97], [0.86, 1], [0.9, 1]],
    cup: [[0, 0], [0.42, 1.5], [0.5, 1.5], [0.6, 0]],
  }),
  // It leaps out of the wall as a sail does that fills: the middle first, then its ends whip past.
  stare: (t) => beat(t, { taut: [[0, 1], [0.05, 0.95], [0.2, 0.55], [0.36, 0.4]], curl: [[0, 0], [0.09, -0.32], [0.13, -0.27], [0.27, 0.33], [0.36, 0.3]], cup: [[0, 0], [0.1, 0.2], [0.25, 1.3], [0.36, 1]] }),
  rest: (t) => beat(t, {
    taut: [[0, 0.4], [0.3, 0]], curl: [[0, 0.3], [0.3, -0.24], [0.62, 0.12], [0.95, -0.06], [1.3, 0]], cup: [[0, 1], [0.4, 0.5], [0.8, 0.8], [1.45, 0]],
    limp: [[0, 0], [0.42, 1], [0.8, 0.85], [1.45, 0]],
  }),
  flinch: (t) => beat(t, { dent: [[0, 0], [0.09, 1], [0.18, 0.1]], cup: [[0, 0], [0.09, 0.7], [0.18, 0.1]] }),
  stagger: (t) => beat(t, { curl: [[0, 0], [0.13, 0.72], [0.36, -0.2], [0.54, 0.08], [0.7, 0]], spin: [[0, 0], [0.16, 1], [0.4, -0.3], [0.7, 0]], cup: [[0, 0], [0.15, 1.6], [0.4, 0.2], [0.7, 0]] }),
  broken: (t) => beat(t, { limp: [[0, 0], [0.35, 0.5], [1.5, 0.4], [1.9, 0]], curl: [[0, 0], [0.14, -0.4], [0.36, 0.5], [0.6, -0.3], [0.95, 0.35], [1.25, -0.2], [1.6, 0.1], [1.9, 0]] }),
  // It lets go of the air: as it falls its ends stay behind, then they come down as well.
  death: (t) => beat(t, { taut: [[0, 0], [0.12, 0.4], [0.3, 0]], curl: [[0, 0], [0.1, -0.12], [0.38, 0.55], [0.6, 0.42], [0.82, -0.05], [1.15, 0]], cup: [[0, 0], [0.4, 1.2], [0.85, -0.2], [1.15, 0]], spin: [[0, 0], [0.4, 0.4], [0.8, 0]] }),
  hang: () => ({ ...CALM, cup: -0.55 }),
  rise: (t) => beat(t, { curl: [[0, 0], [0.5, 0.25], [0.75, -0.16], [1, 0]], cup: [[0, 0.8], [0.7, 0.8], [1, 0]] }),
};
/** Up to which height it is wound up. */
const FREE = ROLL[1];
const WOUND: Readonly<Record<string, Keys>> = {
  broken: [[0, FREE], [0.54, 1.66], [0.64, 1.58], [0.76, 1.6], [0.86, 1.4], [1.04, 1.62], [1.2, 1.44], [1.36, 1.6], [1.86, FREE]],
  rise: [[0, 2.1], [0.14, 2.06], [0.84, FREE - 0.02], [0.92, FREE], [1, FREE]],
};
/** How the whole of it moves: up, forwards, nods and tips. */
const BODY: Readonly<Record<string, Readonly<Record<"y" | "z" | "nod" | "tip", Keys>>>> = {
  windup: { y: [[0, 0], [0.16, -0.05], [0.46, 0.05], [0.66, 0.14], [0.9, 0.12]], z: [[0, 0], [0.44, -0.27], [0.62, -0.16], [0.9, -0.13]], nod: [[0, 0], [0.4, 0.12], [0.62, -0.13], [0.9, -0.1]], tip: [[0, 0]] },
  stare: { y: [[0, 0.12], [0.1, 0.02], [0.36, 0]], z: [[0, -0.13], [0.1, 0.27], [0.17, 0.33], [0.36, 0.27]], nod: [[0, -0.1], [0.1, 0.1], [0.36, 0.06]], tip: [[0, 0]] },
  rest: { y: [[0, 0], [0.5, 0.02], [0.85, 0.01], [1.5, 0]], z: [[0, 0.27], [0.45, 0.12], [1, -0.03], [1.5, 0]], nod: [[0, 0.06], [0.45, 0.13], [0.95, -0.03], [1.5, 0]], tip: [[0, 0], [0.4, -0.05], [0.9, 0.03], [1.5, 0]] },
  flinch: { y: [[0, 0]], z: [[0, 0], [0.08, -0.12], [0.18, -0.03]], nod: [[0, 0], [0.09, -0.07], [0.18, -0.01]], tip: [[0, 0]] },
  stagger: { y: [[0, 0], [0.2, 0.06], [0.7, 0]], z: [[0, 0], [0.17, -0.42], [0.46, 0.04], [0.7, 0]], nod: [[0, 0], [0.18, -0.24], [0.45, 0.08], [0.7, 0]], tip: [[0, 0], [0.2, 0.17], [0.48, -0.05], [0.7, 0]] },
  broken: { y: [[0, 0], [0.12, 0.06], [0.5, -0.72], [0.6, -0.62], [0.74, -0.72], [0.9, -0.52], [1.08, -0.72], [1.24, -0.56], [1.4, -0.7], [1.88, 0]], z: [[0, 0], [0.3, -0.1], [1.4, -0.06], [1.9, 0]], nod: [[0, 0], [0.3, -0.12], [0.7, 0.04], [1.9, 0]], tip: [[0, 0], [0.24, 0.12], [0.5, -0.1], [0.78, 0.09], [1.04, -0.07], [1.3, 0.05], [1.9, 0]] },
  death: { y: [[0, 0], [0.12, 0.07], [0.76, -1.13], [1.15, -1.14]], z: [[0, 0], [0.34, -0.3], [0.76, 0.12], [1.15, 0.14]], nod: [[0, 0], [0.12, 0.08], [0.72, -1.5], [0.84, -1.46], [1.15, -1.48]], tip: [[0, 0], [0.3, 0.2], [0.58, -0.08], [0.78, 0]] },
};
const NAPS = EYES.map((_, i) => 2.9 + ((i * 0.618) % 1) * 3.3);

export const pose: Creature["pose"] = (rig: Rig, act: string, t: number, moment: Moment): void => {
  const { time, seed, turning = 0, surge } = moment;
  const ends = { windup: 0.9, stare: 0.36, rest: 1.5, flinch: 0.18, stagger: 0.7, broken: 1.9, death: 9, rise: 1 }[act] ?? 9;
  const asks = BEATS[act] ?? (() => CALM);
  /** The same beat, later the further out: at the end of an act all have arrived. */
  const at = (out: number): Beat => asks(Math.max(0, t - 0.075 * out * (1 - smooth(ends * 0.4, ends, t))));
  const now = asks(t);
  const beats = JOINTS.map((_, k) => at(Math.abs(k - MID) / MID));
  const goes = act === "drift" ? 1 : 0;
  // How much of its swimming is left while it does something else.
  const free = act === "hang" ? 0.05 : act === "death" ? 1 - smooth(0, 0.3, t) : Math.max(0, 1 - 1.1 * Math.abs(now.taut) - 0.8 * Math.abs(now.curl));
  const wound = WOUND[act] ? flow(WOUND[act]!, t) : FREE;
  const clock = time + seed * 1.7;
  // One stroke in 2.2 s: its ends fold in slowly and are drawn back, as a ray swims.
  const stroke = (lag: number): number => { const a = (clock / 2.2) * TURN - lag; return Math.sin(a) + 0.24 * Math.sin(2 * a + 0.7); };
  const much = lerp(0.1, 0.23, goes) * free;
  const pull = Math.max(-0.3, Math.min(0.3, 0.17 * goes + 0.018 * (surge?.ahead ?? 0)));
  const flutter = (k: number): number => { const { limp } = beats[k]!; return act === "rest" || act === "broken" ? 0.1 * limp * Math.sin(t * 13 - Math.abs(k - MID) * 0.75) : 0; };
  const lean = JOINTS.map((_, k) => {
    const [out, up, b] = [Math.abs(k - MID) / MID, Math.sign(k - MID), beats[k]!];
    const swims = much * (0.3 + out) * stroke(2.5 * out) * up + much * 0.75 * (0.25 + out) * Math.sin(clock * 1.93 + k * 0.7);
    return swims - up * pull * out + up * out ** 1.4 * (1.6 * b.curl - 0.3 * b.taut) + (up > 0 ? 0.95 * out * out : -0.2 * out) * b.limp + flutter(k) - up * 0.36 * b.dent * Math.sin(out * Math.PI);
  });
  const twist = JOINTS.map((_, k) => {
    const out = (k - MID) / MID;
    return free * (0.05 + 0.05 * goes) * (0.3 + Math.abs(out)) * Math.sin(clock * 1.71 - out * 1.5) - 0.07 * Math.abs(out) * Math.max(-3, Math.min(3, turning)) + out * 0.5 * beats[k]!.spin;
  });
  const bow = JOINTS.map((_, k) => {
    const out = Math.abs(k - MID) / MID;
    // Its upper corners stand far out as it is; bowed as much as the rest, they would fold through themselves.
    return 1 + beats[k]!.cup * [1, 0.7, 0.35, 0.1][Math.max(0, k - 7)]! - 0.72 * Math.max(0, beats[k]!.taut) + free * (0.3 + 0.32 * goes) * stroke(2.1 * out + 0.9) + 0.2 * free * drift(clock, k * 0.13, 0.4);
  });
  const wide = 1 - 0.07 * Math.max(0, now.curl) + 0.3 * now.taut - 0.05 * now.limp;
  const long = JOINTS.map((_, k) => 1 + 0.045 * beats[k]!.taut);
  const cloth = lay(rig, { lean, long, twist, bow, wide, wound });

  const body = BODY[act];
  const told = (what: "y" | "z" | "nod" | "tip"): number => (body ? flow(body[what], t) : 0);
  // As it comes, the roll lies on the floor and the sheet is drawn up out of it.
  const comes = act === "rise" ? flow([[0, -0.4], [0.2, 0.26], [0.4, 0.3], [0.9, FREE], [1, FREE]], t) - wound : 0;
  const swim = free * lerp(0.7, 1, goes);
  rig.move("wall", 0.05 * swim * drift(clock, 1, 0.21), told("y") + comes + 0.035 * swim * Math.sin((clock / 2.2) * TURN - 0.5), told("z") + (0.02 + 0.05 * goes) * swim * Math.sin((clock / 2.2) * TURN - 1.1));
  rig.turn("wall", told("nod") + 0.07 * goes + 0.028 * swim * stroke(0.6) + 0.012 * (surge?.ahead ?? 0), 0.09 * swim * drift(clock, 2, 0.19) + 0.14 * now.spin, told("tip") + 0.045 * swim * drift(clock, 3, 0.24) - 0.05 * Math.max(-3, Math.min(3, turning)) - 0.01 * (surge?.left ?? 0));

  // The roll turns as fast as paper runs on to it, and comes to lie as it was.
  const turns = act === "rise" ? 3 : 2;
  const spun = ((wound - FREE) / (act === "rise" ? 2.1 - FREE : 1.6 - FREE)) * turns * TURN;
  const flat = 1 - 0.28 * now.taut - (act === "hang" ? 0.2 : 0);
  rig.move("roll", 0, cloth.roll.y - (FREE - MIDDLE), cloth.roll.z - ROLL[2]).turn("roll", cloth.lean * (1 - smooth(FREE, 0.6, wound)) - spun, twist[0]!).size("roll", wide, cloth.thick * flat, cloth.thick * flat);

  // The peephole goes through the sheet; once that is wound up, it is pushed out to the front of the roll.
  const hole = cloth.at(0, MIDDLE, 0.03, "peep");
  const inside = ease(MIDDLE - 0.62, MIDDLE - 0.02, wound);
  const front = cloth.roll.clone().setZ(cloth.roll.z + 0.2 * cloth.thick);
  hole.lerp(front, inside);
  if (inside > 0) rig.turn("peep", 0.12 * inside * Math.sin(t * 9), 0, 0.25 * inside * Math.sin(t * 7));
  rig.move("peep", hole.x, hole.y, hole.z - 0.03).size("peep", (1 + 0.14 * now.taut) * (act === "rise" ? 0.01 + smooth(0.32, 0.62, t) : 1));

  for (const s of SIDES) {
    const b = asks(Math.max(0, t - 0.07 * (1 - smooth(ends * 0.4, ends, t))));
    const lifts = Math.max(0, drift(clock, 5 + s, 0.16) - 0.25) * 0.7;
    rig.turn(`curl${s}`, 0.3 * b.curl - (s < 0 ? 1.15 : 0.95) * (act === "windup" ? flow([[0.48, 0], [0.76, 1.06], [0.9, 1]], t) : Math.max(0, b.taut)) + 0.5 * b.limp + 0.22 * b.dent + free * (0.1 + 0.08 * goes) * stroke(3.1 + s * 0.3) - free * lifts + flutter(MID * 2) * 2 + (act === "hang" ? 0.25 : 0), 0, s * 0.12 * Math.max(0, b.taut));
  }
  look(rig, act, t, moment, cloth.at, wound, now, wide);
};

/** Every eye blinks when it likes, all of them look at him, and one now and then does not. */
function look(rig: Rig, act: string, t: number, { time, seed, own }: Moment, at: (x: number, y: number, z: number, bone?: string) => { x: number; y: number; z: number }, wound: number, now: Beat, wide: number): void {
  const { seen = 0, left = 0, up = 0 } = (own as Own | undefined) ?? {};
  const clock = time + seed * 2.3;
  const stares = act === "stare" ? 1 - 0.25 * smooth(0.14, 0.36, t) : act === "windup" ? now.taut : 0;
  const dazed = act === "broken" ? smooth(0, 0.2, t) * (1 - smooth(1.4, 1.8, t)) : act === "stagger" ? flow([[0, 0], [0.15, 1], [0.7, 0]], t) : 0;
  const usual = 0.87 + 0.2 * seen;
  // Ember comes to the front while nobody sees it.
  const ember = act === "stare" || (act === "windup" && t > 0.42) || (act === "rest" && t < 0.44);
  const stray = Math.floor(clock / 3.7);
  const strays = smooth(0.4, 0.5, (clock / 3.7) % 1) * (1 - smooth(0.78, 0.84, (clock / 3.7) % 1));
  EYES.forEach(([x, y], i) => {
    const z = seat(x, y);
    const p = at(x, y, z, `eye${i}`);
    const there = Math.max(1e-3, 1 - ease(-0.24, 0.02, wound - y));
    const nap = (clock + i * 1.37) % NAPS[i]!;
    const wave = (clock % 9.3) - (HIGHEST - y) * 0.4;
    const blink = Math.max(ease(0, 0.09, nap) * (1 - ease(0.12, 0.3, nap)), ease(0, 0.1, wave) * (1 - ease(0.13, 0.32, wave)));
    let open = usual * (1 - blink * (1 - Math.min(1, Math.abs(stares))));
    const far = Math.hypot(x, y - MIDDLE);
    if (act === "windup") open = lerp(usual * (1 - blink) * (1 - ease(0.06 + 0.1 * far, 0.26 + 0.1 * far, t)), 1.34, ease(0.5 + 0.03 * far, 0.6 + 0.05 * far, t));
    else if (act === "stare") open = lerp(1.34, 1.12, smooth(0.16, 0.36, t));
    else if (act === "rest") open = flow([[0, 1.12], [0.2, 0.95], [0.37 + 0.03 * far, 0], [0.5 + 0.04 * far, 0], [0.72 + 0.1 * far, 0.45], [0.84 + 0.1 * far, 0.3], [1.35, usual]], t) * (t > 1 ? 1 - blink : 1);
    else if (act === "flinch") open *= 1 - 0.85 * flow([[0, 0], [0.07, 1], [0.18, 0.2]], t);
    else if (act === "stagger") open = lerp(open, i % 3 ? 0.35 : 1.2, dazed);
    else if (act === "broken") open = lerp(open, 0.75 + 0.45 * Math.sin(i * 2.4), dazed);
    else if (act === "death") open = flow([[0, usual], [0.1, 1.3], [0.2 + ((i * 7) % 16) * 0.022, 1.2], [0.34 + ((i * 7) % 16) * 0.022, 0]], t);
    else if (act === "rise") open = usual * ease(0.62 + 0.13 * (HIGHEST - y), 0.78 + 0.13 * (HIGHEST - y), t);
    else if (act === "hang") open = (stray * 7 + 3) % EYES.length === i ? 0.4 * strays : 0;
    const big = there * (1 + 0.24 * stares);
    rig.move(`eye${i}`, p.x - x, p.y - (y - MIDDLE), p.z - z).size(`eye${i}`, big * lerp(1, wide, 0.4), big, 1);
    rig.move(`lid${i}`, 0, -SHUTS * (1 - open), 0);
    // It follows him in small jumps, as eyes do; the one that strays hurries back.
    const away = act !== "windup" && act !== "stare" && (stray * 5 + 1) % EYES.length === i ? strays * (1 - seen) : 0;
    const jump = (n: number): number => { const c = clock * 1.3 + i * 0.37; const k = Math.floor(c); return lerp(Math.sin(k * 7.7 + n + i), Math.sin((k + 1) * 7.7 + n + i), ease(0.86, 1, c - k)); };
    const aim = [0.034 * Math.sin(Math.max(-1.2, Math.min(1.2, left))), 0.02 * Math.max(-1, Math.min(1, up * 1.4))] as const;
    const calm = (1 - Math.min(1, stares)) * (1 - dazed);
    rig.move(`iris${i}`, lerp(aim[0], (i % 2 ? 1 : -1) * 0.034, away) + calm * 0.0045 * jump(0) + 0.026 * dazed * Math.sin(t * 9 + i), aim[1] * (1 - away) + calm * 0.003 * jump(2) - 0.008 * now.limp + 0.014 * dazed * Math.cos(t * 9 + i), 0)
      .size(`iris${i}`, 1 + 0.05 * stares + 0.08 * now.limp, 1 + 0.05 * stares + 0.08 * now.limp, ember ? -1 : 1);
  });
  BLOOMS.forEach(([x, y], i) => {
    const z = relief(x, y);
    const p = at(x, y, z, `bud${i}`);
    const far = Math.hypot(x, y - MIDDLE);
    const there = Math.max(1e-3, 1 - ease(-0.12, 0.02, wound - y));
    const wakes = act === "windup" ? ease(0.56 + 0.1 * far, 0.7 + 0.12 * far, t) : act === "stare" ? 1 : act === "rest" ? 1 - ease(0.15 + 0.2 * far, 0.45 + 0.2 * far, t) : act === "hang" ? 0 : i % 3 === 0 ? 0.8 * ease(0.5, 1, seen) : 0;
    rig.move(`bud${i}`, p.x - x, p.y - (y - MIDDLE), p.z - z).size(`bud${i}`, there, there * lerp(0.12, 1.1, wakes), 1);
  });
}
const HIGHEST = 2.1;
