import { type Doorway, DOORWAY } from "../../../src/levels/foes/doorway";
import { DOORWAY_ACTS as ACTS, SITS, stanceOf } from "../../../src/levels/foes/doorway-stance";
import type { Foe } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { ANKLE, faces, heldBy, KNEE, reaches, type Side, SMALL, turnOf, WRIST } from "./doorway-rig";
import { drift, ease, flow, stride, swing } from "./motion";
import { SIDES, TURN } from "./terror-kit";

/** How the Doorway moves. Its frame and its leaf go where its rules say (`stanceOf`); here come legs, arms, the ring, the lids, and whoever is on the way through. */

/** What its body has to know of the fight: how far somebody has come through, 0 to 1, and whether there is nothing at all behind the leaf. */
export interface Told {
  through: number | null;
  hollow: boolean;
}
export const tellsOf = ({ own }: Foe<Doorway>): Told => ({ through: own.through === null ? null : Math.min(1, own.through / DOORWAY.comes), hollow: own.hollow });

const { knock: KNOCK, open: OPEN, shut: SHUT, slammed: SLAMMED, shove: SHOVE } = ACTS;
export const acts: Readonly<Record<string, Act>> = {
  idle: { seconds: 5, loops: true }, stalk: { seconds: 0.76, loops: true }, waits: { seconds: 6, loops: true }, rise: { seconds: ACTS.rise.lasts, loops: false },
  knock: { seconds: KNOCK.lasts, loops: false }, open: { seconds: OPEN.most, loops: false }, shut: { seconds: SHUT.lasts, loops: false }, slammed: { seconds: SLAMMED.lasts, loops: false },
  windup: { seconds: ACTS.windup, loops: false }, shove: { seconds: SHOVE.lasts, loops: false }, rest: { seconds: ACTS.rest, loops: false },
  flinch: { seconds: ACTS.flinch, loops: false }, stagger: { seconds: ACTS.stagger, loops: false }, death: { seconds: ACTS.death, loops: false },
};
/** Metres of one round of two steps, and the share of it for which each foot stands. */
export const GAIT = { long: 1.28, stands: 0.6, lift: 0.15 } as const;

type Curve = readonly (readonly [number, number])[];

// ---------- Legs ----------

interface Step {
  x: number;
  z: number;
  up: number;
  pitch: number;
}
function strides(s: Side, { way, trod = way, speed }: Moment): Step {
  const fast = Math.hypot(speed.ahead, speed.left);
  const [forth, aside] = fast < 0.05 ? [1, 0] : [speed.ahead / fast, speed.left / fast];
  const phase = trod / GAIT.long + (s > 0 ? 0 : 0.5);
  const k = phase - Math.floor(phase);
  const half = (GAIT.long * GAIT.stands) / 2;
  if (k < GAIT.stands) {
    const along = half - (k / GAIT.stands) * half * 2;
    return { x: along * aside, z: along * forth, up: 0, pitch: 0 };
  }
  const at = (k - GAIT.stands) / (1 - GAIT.stands);
  const { along, up } = stride(at);
  const pitch = (0.42 * Math.sin(Math.PI * Math.min(1, at * 1.3)) ** 2 - 0.25 * Math.sin(Math.PI * Math.max(0, (at - 0.45) / 0.55)) ** 2) * forth;
  // The toes are the last to leave the floor: the ankle goes up over them.
  return { x: lerp(-half, half, along) * aside, z: lerp(-half, half, along) * forth, up: GAIT.lift * up + 0.42 * Math.max(0, Math.sin(pitch)) + 0.14 * Math.max(0, -Math.sin(pitch)), pitch };
}
/** Steps that it takes in its place: forward, up, aside; its left foot, then its right. */
const PLACES: Readonly<Record<string, readonly [z: Curve, up: Curve, x: Curve][]>> = {
  windup: [[[[0, 0], [0.22, 0], [0.5, 0.1]], [[0, 0], [0.22, 0], [0.36, 0.09], [0.5, 0]], [[0, 0]]], [[[0, 0], [0.4, 0], [0.66, -0.2]], [[0, 0], [0.4, 0], [0.53, 0.07], [0.66, 0]], [[0, 0], [0.66, 0.04]]]],
  shove: [[[[0, 0.1], [0.02, 0.1], [0.13, 0.4]], [[0, 0], [0.02, 0], [0.075, 0.1], [0.13, 0]], [[0, 0]]], [[[0, -0.2]], [[0, 0]], [[0, 0.04]]]],
  rest: [[[[0, 0.4], [0.5, 0.4], [0.82, 0]], [[0, 0], [0.5, 0], [0.66, 0.09], [0.82, 0]], [[0, 0]]], [[[0, -0.2], [0.86, -0.2], [1.14, 0]], [[0, 0], [0.86, 0], [1, 0.07], [1.14, 0]], [[0, 0.04], [0.86, 0.04], [1.14, 0]]]],
  stagger: [[[[0, 0]], [[0, 0]], [[0, 0]]], [[[0, 0], [0.04, 0], [0.18, -0.26], [0.55, -0.26], [0.78, 0]], [[0, 0], [0.04, 0], [0.11, 0.1], [0.18, 0], [0.55, 0], [0.66, 0.06], [0.78, 0]], [[0, 0], [0.18, 0.07], [0.78, 0]]]],
};
function legs(rig: Rig, act: string, t: number, down: number, moment: Moment): void {
  // As it comes up out of the floor its feet come with it, folded away.
  const under = Math.max(0, down - SITS);
  const sits = smooth(0.1, SITS, down);
  const falls = act === "death" ? smooth(0.6, 0.98, t) : 0;
  for (const s of SIDES) {
    const own = PLACES[act]?.[s > 0 ? 0 : 1];
    const { x, z, up, pitch } = act === "stalk" ? strides(s, moment) : own ? { x: s * flow(own[2], t), z: flow(own[0], t), up: flow(own[1], t), pitch: 0 } : { x: 0, z: 0, up: 0, pitch: 0 };
    const [ax, ay, az] = ANKLE(s);
    const [kx, ky, kz] = KNEE(s);
    // Sitting, it draws them in beside the frame, and its knees stand up like a frog's. Falling, it kicks them into the air.
    const kick = act === "death" ? 0.09 * Math.sin((t - 0.7) * 16 + s) * Math.exp(-Math.max(0, t - 0.75) * 5) * falls : 0;
    const foot: Vec3 = [ax + x + s * 0.13 * sits, ay + up - under + falls * (0.62 + kick), az + z + 0.1 * sits + falls * (0.34 + kick)];
    const pole: Vec3 = [kx + x * 0.5 + s * (0.28 + 0.9 * sits), ky - under + 0.1 + 0.7 * sits + falls, kz + z * 0.5 + lerp(0.7, 0.5, sits)];
    reaches(rig, `thigh${s}`, `shin${s}`, ANKLE(s), foot, pole, "body");
    rig.turns[rig.at(`foot${s}`)]!.copy(heldBy(rig, `shin${s}`).invert().multiply(turnOf([pitch - falls * 0.9, -s * 0.12 * sits, 0])));
  }
}

// ---------- Arms ----------

/** Where a wrist goes: on its frame, in the metres it was modelled in, which end the fingers point, and how far they are closed. `k` is how much of the turn counts. */
interface Hold {
  at: Vec3;
  turn: Vec3;
  k: number;
  grip: number;
  pole: Vec3;
}
const hold = (at: Vec3, turn: Vec3 = [0, 0, 0], k = 0, grip = 0, pole: Vec3 = [1.6, 1.3, -1.2]): Hold => ({ at, turn, k, grip, pole });
/** All for its left hand, its left being +x. Its right hand does the same on the other side, unless it has a table of its own. */
const HANG = hold(WRIST(1));
/** Both palms before it, fingers up. Turned about its length first, and then where the fingers point: below 0 they come inwards. */
const PALMS: Vec3 = [-0.12, Math.PI / 2, Math.PI];
/** On the edge of its frame, as one stands in a door. */
const JAMB = hold([0.69, 1.5, 0.15], [0, -Math.PI / 2, -2.65], 1, 0.12, [1.9, 1.2, -0.2]);
type Script = readonly (readonly [number, Hold])[];
const RIGHT_KNOCKS = ((): Script => {
  const [near, away] = [hold([0.37, 1.71, 0.22], [0, -1.35, -1.85], 1, 0.5, [1.7, 0.7, 0.8]), hold([0.38, 1.68, 0.36], [0, -1.35, -1.85], 1, 0.6, [1.7, 0.7, 0.9])];
  return [[0, HANG], [0.3, hold([0.95, 1.2, 0.2])], [0.78, near], ...KNOCK.raps.flatMap((at): Script => [[at - 0.17, away], [at - 0.12, away], [at, near], [at + 0.06, near]]), [2.2, hold([0.72, 1.35, 0.42], [0, -0.9, -0.9], 0.5, 0.2)]];
})();
const LEFT: Readonly<Record<string, Script>> = {
  idle: [[0, HANG]], stalk: [[0, HANG]], waits: [[0, hold([0.71, 1.18, -0.05], [0, 0, 0.1], 0.6, 0.1, [1.6, 1.5, -1.4])]],
  rise: [[0, hold([0.71, 1.18, -0.05], [0, 0, 0.1], 0.6, 0.1)], [0.8, hold([0.71, 1.18, -0.05], [0, 0, 0.1], 0.6, 0.1)], [1.2, hold([1.1, 1.15, 0.1])], [1.6, HANG]],
  knock: [[0, HANG], [0.2, hold([1.12, 1.05, 0.1])], [0.55, hold([0.98, 1.06, 0.2])], [1.7, hold([0.98, 1.08, 0.2])], [2.2, JAMB]],
  open: [[0, JAMB], [0.8, JAMB]],
  shut: [[0, JAMB], [0.12, JAMB], [0.4, hold([0.98, 1.2, 0.2])], [0.95, hold([1.08, 0.98, 0])], [1.2, HANG]],
  slammed: [[0, JAMB], [0.08, JAMB], [0.26, hold([1.18, 2.0, 0.2], [0, 0, 1.5], 0.7)], [0.6, hold([1.22, 1.4, 0.3])], [0.95, hold([1.16, 1.0, 0.1])], [1.9, hold([1.08, 0.92, 0.02])], [2.35, hold([1.12, 1.15, 0.12])], [2.8, HANG]],
  windup: [[0, HANG], [0.16, hold([1.02, 1.05, 0.12])], [0.6, hold([1.0, 1.82, -0.14], PALMS, 1, -0.15, [0.9, 0.7, -1.3])], [1, hold([1.0, 1.84, -0.2], PALMS, 1, -0.25, [0.9, 0.7, -1.3])]],
  shove: [[0, hold([1.0, 1.84, -0.2], PALMS, 1, -0.25, [0.9, 0.7, -1.3])], [SHOVE.hits, hold([0.36, 1.3, 0.84], PALMS, 1, -0.1, [0.9, 0.7, -1.3])], [0.24, hold([0.36, 1.24, 0.86], PALMS, 1, 0.05, [0.9, 0.7, -1.3])], [0.5, hold([0.42, 1.14, 0.78], PALMS, 0.85, 0.3, [0.9, 0.7, -1.3])]],
  rest: [[0, hold([0.42, 1.14, 0.78], PALMS, 0.85, 0.3, [0.9, 0.7, -1.3])], [0.4, hold([0.6, 0.98, 0.55], [0, 0, 0], 0, 0.2, [0.9, 0.7, -1.3])], [0.85, hold([1.04, 0.88, 0.05])], [1.35, HANG]],
  flinch: [[0, HANG], [0.08, hold([1.08, 1.0, -0.05])], [0.25, HANG]],
  stagger: [[0, HANG], [0.14, hold([1.24, 1.5, 0.2])], [0.45, hold([1.16, 1.05, 0.2])], [0.95, HANG]],
  death: [[0, HANG], [0.14, hold([1.2, 1.35, 0.2], [0, 0, 0], 0, 0, [0.9, 0.5, -0.8])], [0.5, hold([1.16, 1.0, 0.24], [0, 0, 0], 0, 0, [0.9, 0.2, 0])], [0.8, hold([1.1, 1.75, 0.45], [0, 0, 0], 0, 0, [1, 0.3, 1])], [1.02, hold([1.12, 1.72, -0.02], [0, 0, 0], 0, 0, [1.2, 0.6, 1.4])], [1.6, hold([1.12, 1.7, -0.03], [0, 0, 0], 0, 0, [1.2, 0.6, 1.4])]],
};
const RIGHT: Readonly<Record<string, Script>> = {
  knock: RIGHT_KNOCKS,
  // Come in, come in: it reaches out beside its leaf and draws its fingers towards the sill.
  open: [[0, hold([0.72, 1.35, 0.42], [0, -0.9, -0.9], 0.5, 0.2)], [0.42, hold([1.2, 1.35, 0.4], [-0.6, 0, 0.2], 0.6, 0)], [0.8, hold([1.1, 1.08, 0.56], [-0.9, 0, -0.2], 0.7, 0)]],
  shut: [[0, hold([1.1, 1.08, 0.56], [-0.9, 0, -0.2], 0.7, 0)], [0.4, hold([1.05, 1.1, 0.3])], [0.95, hold([1.08, 0.98, 0])], [1.2, HANG]],
  slammed: [[0, hold([1.1, 1.08, 0.56], [-0.9, 0, -0.2], 0.7, 0)], ...LEFT.slammed!.slice(2)],
};
const flat = ([a, b, c]: Vec3, [d, e, f]: Vec3, k: number): Vec3 => [lerp(a, d, k), lerp(b, e, k), lerp(c, f, k)];
function heldAt(script: Script, t: number): Hold {
  const next = script.findIndex(([at]) => at > t);
  if (next === 0) return script[0]![1];
  if (next < 0) return script[script.length - 1]![1];
  const [[t0, a], [t1, b]] = [script[next - 1]!, script[next]!];
  const k = ease(t0, t1, t);
  return { at: flat(a.at, b.at, k), turn: flat(a.k ? a.turn : b.turn, b.k ? b.turn : a.turn, k), k: lerp(a.k, b.k, k), grip: lerp(a.grip, b.grip, k), pole: flat(a.pole, b.pole, k) };
}
function arms(rig: Rig, act: string, t: number, down: number, moment: Moment): void {
  const { time, seed, way, trod = way } = moment;
  for (const s of SIDES) {
    const script = (s < 0 ? RIGHT[act] : undefined) ?? LEFT[act] ?? LEFT.idle!;
    const own = heldAt(script, t);
    let { grip } = own;
    let [x, y, z] = own.at;
    // Loose limbs are never quite still.
    const lives = act === "idle" || act === "stalk" || act === "open" ? 1 : act === "waits" ? 0 : 0.4;
    x += 0.014 * drift(time, seed + s, 0.35) * lives;
    z += 0.024 * drift(time, seed + s * 3, 0.28) * lives;
    if (act === "stalk") {
      const phase = (trod / GAIT.long) * TURN;
      // Too long for it: they swing after its steps, against the leg on their side.
      z += -s * 0.2 * Math.sin(phase - 0.5) + 0.05;
      y += 0.03 * Math.cos(phase * 2 - 0.9);
      grip += 0.12;
    }
    if (act === "open" && s < 0) {
      // Every second or so it beckons.
      const wave = ease(0.7, 1, t) * Math.max(0, Math.sin(((t - 0.7) / 1.45) * TURN)) ** 2;
      z += 0.12 * wave;
      y += 0.2 * wave;
      grip += 0.85 * Math.max(0, Math.sin(((t - 0.86) / 1.45) * TURN)) ** 2 * ease(0.7, 1, t);
    }
    if (act === "idle") grip += 0.35 * Math.max(0, Math.sin(time * 1.3 + s * 1.2 + seed)) ** 6;
    const side = ([a, b, c]: Vec3): Vec3 => [a * s, b, c];
    const [tx, ty, tz] = rig.point("body", side([x, y, z]));
    // Seated its arms are too long for it: a hand that hangs stays above the floor.
    const [least, soft] = [lerp(0.5, 0.12, own.k) - Math.max(0, down - SITS), 0.12];
    const to: Vec3 = [tx, ty < least + soft ? least + soft * Math.exp((ty - least - soft) / soft) : ty, tz];
    reaches(rig, `arm${s}`, `fore${s}`, WRIST(s), to, rig.point("body", side(own.pole)), "body");
    if (own.k > 0) faces(rig, `hand${s}`, [own.turn[0], own.turn[1] * s, own.turn[2] * s], own.k, "body");
    // Fingers close towards the palm, which looks at the door.
    rig.turn(`grip${s}`, 0, 0, -s * grip);
  }
}

// ---------- All of it ----------

const LIDS: Readonly<Record<string, Curve>> = {
  knock: [[0, 0], [KNOCK.raps[2] + 0.1, 0], [KNOCK.lasts, 0.35]], open: [[0, 0.35], [0.3, 1]], shut: [[0, 1], [0.22, 1], [0.34, 0]], slammed: [[0, 1], [0.08, 1], [0.12, 0], [2.1, 0], [2.2, 0.5], [2.4, 0]],
  windup: [[0, 0], [0.3, 0.4], [1, 0.55]], shove: [[0, 0.55], [0.5, 0.2]], rest: [[0, 0.2], [0.5, 0]], stagger: [[0, 0], [0.1, 0.8], [0.5, 0]], death: [[0, 0], [0.1, 1], [0.9, 1], [1.05, 0]],
};
/** Its ring, radians away from the leaf: it falls back on the very beat. */
const rapped = (t: number): number => KNOCK.raps.reduce((sum, at) => sum + 0.95 * ease(at - 0.24, at - 0.13, t) * (1 - smooth(at - 0.085, at, t)) + 0.1 * Math.max(0, Math.sin((t - at) * 40)) * Math.exp(-(t - at) * 16) * (t > at ? 1 : 0), 0);
const flung = (at: number) => (t: number): number => 0.7 * (t > at ? 1 : 0) * Math.exp(-(t - at) * 5) * Math.abs(Math.sin((t - at) * 13));

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, way, trod = way } = moment;
  const told = (moment.own ?? { through: act === "open" && t > OPEN.wide ? ((t - OPEN.wide) % 1.45) / 1 : null, hollow: false }) as Told;
  const { down, forth, lean, tip, spin, leaf } = stanceOf(act, t);
  let [dy, dx, px, pz, ry] = [-down, 0, lean, tip, spin];
  let creaks = 0;
  if (act === "idle") {
    dy += 0.012 * Math.sin(time * 1.9 + seed) - 0.012;
    px += 0.012 * Math.sin(time * 1.9 + seed - 0.6);
    pz += 0.016 * drift(time, seed, 0.22);
    // Somebody on the other side tries the handle.
    const k = (time + seed * 1.7) % 5;
    creaks = 0.05 * ease(3.4, 3.55, k) * (1 - ease(3.95, 4.1, k)) * (0.6 + 0.4 * Math.sin(k * 44));
  } else if (act === "stalk") {
    const phase = (trod / GAIT.long) * TURN;
    // Heavy above and narrow below: it rolls over whichever leg stands, and its top comes late.
    dy += 0.028 * Math.cos(phase * 2 - 0.5);
    dx = 0.04 * Math.cos(phase - 1.35);
    pz += -0.065 * Math.cos(phase - 1.75);
    ry += 0.09 * Math.sin(phase - 0.3);
    px += 0.02 * Math.sin(phase * 2);
    creaks = 0.018 * Math.max(0, Math.sin(phase * 2 - 0.9));
  } else if (act === "windup") pz += 0.006 * Math.sin(t * 57) * smooth(0.6, 0.75, t);
  if (act === "open") {
    // A draught out of nowhere.
    creaks = -0.035 * ease(0.7, 1.2, t) * (1 + Math.sin(t * 2.6 - 1.2)) + 0.01 * Math.sin(t * 9) * ease(0.7, 1.2, t);
    if (told.through !== null) pz += 0.012 * Math.sin(told.through * 30) * (1 - told.through);
  }
  rig.move("body", dx, dy, forth).turn("body", px, ry, pz);
  const wide = Math.max(0, leaf + creaks);
  rig.turn("leaf", 0, -wide);
  // Shut, there is nobody to see what is behind it.
  const isOpen = wide > 0.01;
  rig.size("dark", told.hollow ? 1e-3 : 1);
  rig.size("boards", told.hollow ? 1e-3 : 1);
  if (told.through !== null && act === "open") {
    const k = told.through;
    // Out of the dark, on hands and knees, over the sill, and there the one himself is.
    const grown = smooth(0, 0.62, k) * (1 - 0.25 * smooth(0.9, 1, k));
    rig.move("comer", 0.03 * Math.sin(k * 14), 0.035 + 0.03 * Math.abs(Math.sin(k * 11)) - 0.02 * smooth(0.8, 1, k), lerp(0.01, 0.62, k * k)).size("comer", (0.25 + 0.75 * grown) / SMALL);
    rig.turn("comer", 0.1 * Math.sin(k * 11), 0.12 * Math.sin(k * 14), 0.1 * Math.sin(k * 14 + 1));
  } else rig.size("comer", isOpen ? 1e-3 : 1);

  const lids = flow(LIDS[act] ?? [[0, 0]], t);
  rig.size("lids", 1, Math.max(0.08, 1 - lids * 0.92), 1).move("lids", 0, 0.004 * lids, 0);
  const hangs = act === "stalk" ? 0.13 * Math.max(0, Math.sin((trod / GAIT.long) * TURN * 2 + 0.4)) : act === "knock" ? rapped(t) : act === "shut" ? flung(SHUT.bangs)(t) : act === "slammed" ? flung(SLAMMED.bangs)(t) : act === "open" ? 0.25 * smooth(0.12, 0.36, t) * (1 - smooth(0.4, 0.8, t)) : act === "shove" ? flung(SHOVE.hits)(t) : act === "stagger" ? flung(0.1)(t) : act === "idle" ? creaks * 3 : 0;
  // It hangs straight down when the door leans.
  rig.turn("ring", -Math.max(0, hangs + swing((at) => stanceOf(act, at).lean, t, { hz: 2.2, damp: 0.3 }) * 0.8 * (act === "death" ? 0 : 1)));
  legs(rig, act, t, down, moment);
  arms(rig, act, t, down, moment);
}

export function glow(act: string, t: number): Glow {
  const gone = act === "death" ? smooth(0.95, ACTS.death, t) : 0;
  const weak = act === "open" ? lerp(1, 2, smooth(0.1, 0.4, t)) * (0.9 + 0.1 * Math.sin(t * 9)) : act === "slammed" ? lerp(2.3, 1.2, smooth(0.1, 0.6, t)) * (0.85 + 0.15 * Math.sin(t * 27)) : act === "knock" ? 0.75 + 0.6 * KNOCK.raps.reduce((sum, at) => sum + (t > at ? Math.exp(-(t - at) * 8) : 0), 0) : act === "waits" ? 0.5 : act === "idle" || act === "stalk" || act === "windup" ? 0.75 : 1;
  const threat = act === "windup" ? 1.9 * smooth(0.25, 0.9, t) : act === "shove" ? 2.2 * (1 - smooth(SHOVE.hits + 0.05, 0.42, t)) : 0;
  return { weak: weak * (1 - gone), threat: threat * (1 - gone), gone };
}
/** Out of a seat into a stand, and back, takes longer than a blow does. */
export function blend(act: string, before: string): number {
  const seated = (name: string): boolean => name === "waits" || name === "knock" || name === "open";
  if (act === "open" && before === "knock") return 0.1;
  if (act === "slammed") return 0.1;
  if (act === "waits") return 0.45;
  if (before === "waits") return act === "knock" ? 0.45 : 0.4;
  if (act === "idle" || act === "stalk") return 0.3;
  return seated(before) && !seated(act) ? 0.2 : act === "windup" || act === "knock" ? 0.22 : 0.12;
}
