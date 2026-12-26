import type { V3 } from "../../src/arena/banisher";
import type { WeaponName } from "../../src/arena/weapons";
import type { HandPlace } from "../../src/ui/campaign/town/pose";
import { crossed, smoothstep, unit } from "../../src/ui/campaign/town/sdf";

/**
 * What the banisher's hands do with each weapon besides aiming it: carrying it low, putting it away and loading it. The
 * seconds of a reload are the weapon's own (`acts.reload` in `creatures/<weapon>.ts`), so that a hand is there when a
 * latch opens, a shell goes in or a bolt shuts. `at`, `fingers` and `palm` are as in `HandPlace`. Set by eye.
 */

type Hands = Record<1 | -1, HandPlace>;
type Key = readonly [t: number, place: HandPlace];

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const mixed = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const hand = (at: V3, fingers: V3, palm: V3): HandPlace => ({ at, fingers, palm });

/** A hand on its way through its key poses. It leaves slowly, arrives slowly and swings out a little on a long way. */
export function through(keys: readonly Key[], t: number): HandPlace {
  if (t <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [[from, a], [to, b]] = [keys[i - 1]!, keys[i]!];
    if (t >= to) continue;
    const k = smoothstep(0, 1, (t - from) / (to - from));
    const far = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1], b.at[2] - a.at[2]);
    const out = 0.16 * Math.max(0, far - 0.12) * Math.sin(Math.PI * k);
    const at = mixed(a.at, b.at, k);
    return { at: [at[0], at[1], at[2] + out], fingers: mixed(a.fingers, b.fingers, k), palm: mixed(a.palm, b.palm, k) };
  }
  return keys.at(-1)![1];
}

/** The directions of a gun held in the right hand: its up, along the barrel, its left. */
function axes({ fingers, palm }: HandPlace): [V3, V3, V3] {
  const y = unit(fingers);
  const x = unit(crossed(y, palm));
  return [x as V3, y as V3, crossed(x, y) as V3];
}
const inGun = ([x, y, z]: [V3, V3, V3], [up, on, left]: V3): V3 => [
  x[0] * up + y[0] * on + z[0] * left, x[1] * up + y[1] * on + z[1] * left, x[2] * up + y[2] * on + z[2] * left,
];

/** The left hand with the middle of its palm at a place on the gun; everything in the gun's [up, along, left]. */
export function onGun(right: HandPlace, at: V3, fingers: V3 = [0, 0.78, -0.62], palm: V3 = [0.94, 0, -0.25]): HandPlace {
  const own = axes(right);
  const [p, f, q] = [inGun(own, [at[0], at[1] + 0.128, at[2] + 0.029]), unit(inGun(own, fingers)) as V3, unit(inGun(own, palm)) as V3];
  return hand([0, 1, 2].map((i) => right.at[i]! + p[i]! - f[i]! * 0.095 - q[i]! * 0.024) as unknown as V3, f, q);
}

/** His left coat pocket, where the starlight is. */
const POCKET = hand([0.25, 0.99, 0.13], [-0.3, -0.88, 0.32], [-0.9, 0.25, -0.35]);
const POCKET_OUT = hand([0.25, 1.1, 0.25], [-0.5, -0.1, 0.86], [-0.6, 0.35, -0.7]);

/** Fingertips that push something in, from his left; from above; and the flat hand that shuts it. */
const PINCH = { fingers: [0.1, 0.35, -0.93], palm: [0.55, 0.75, 0.3] } as const satisfies Record<string, V3>;
const ABOVE = { fingers: [-0.75, 0.4, -0.5], palm: [-0.55, -0.2, -0.8] } as const satisfies Record<string, V3>;
const FLAT = { fingers: [0.55, 0.8, 0], palm: [0, 0, -1] } as const satisfies Record<string, V3>;
const TOP = { fingers: [0, 0.85, -0.5], palm: [-1, 0, -0.1] } as const satisfies Record<string, V3>;

const nudge = (one: HandPlace, by: V3): HandPlace => ({ ...one, at: [one.at[0] + by[0], one.at[1] + by[1], one.at[2] + by[2]] });
const blip = (t: number, at: number, wide = 0.05): number => Math.exp(-(((t - at) / wide) ** 2));

interface Reload {
  right: readonly Key[];
  left: (right: HandPlace, t: number, support: V3 | null) => HandPlace;
  /** Blows the gun takes while it is loaded: when, and how far it gives, in metres left, up and forward. */
  gives: readonly (readonly [t: number, by: V3])[];
}

const over = (keys: readonly Key[]) => (t: number): HandPlace => through(keys, t);
const held = (right: HandPlace, support: V3 | null): HandPlace => (support ? onGun(right, support) : onGun(right, [-0.03, -0.055, 0.03], [-0.25, 0.62, -0.75], [0.3, -0.2, -0.93]));

const RELOADS: Readonly<Record<WeaponName, Reload>> = {
  // The lantern swings out to his left with a flick; he feeds it six stars and slaps it shut.
  lamplighter: {
    right: [
      [0, hand([-0.07, 1.36, 0.4], [0, 0.1, 0.99], [1, 0, 0])],
      [0.13, hand([-0.2, 1.3, 0.36], [0.12, 0.62, 0.78], [0.78, -0.55, 0.3])],
      [0.24, hand([-0.17, 1.27, 0.33], [0.16, 0.5, 0.85], [0.9, -0.35, 0.05])],
      [0.84, hand([-0.16, 1.27, 0.33], [0.14, 0.46, 0.87], [0.92, -0.3, 0.05])],
      [0.95, hand([-0.1, 1.33, 0.34], [0.02, 0.34, 0.94], [0.99, 0.05, 0])],
      [1.08, hand([-0.07, 1.4, 0.42], [0, 0.04, 1], [1, 0, 0])],
    ],
    left(right, t, support) {
      const star = Math.min(5, Math.max(0, Math.floor((t - 0.25) / 0.09)));
      const poke = t > 0.24 && t < 0.86 ? Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.25 - star * 0.09) / 0.09))) : 0;
      const feed = onGun(right, [0.03, 0.028 + 0.02 * poke, 0.105 - 0.022 * poke], PINCH.fingers, PINCH.palm);
      return over([[0, held(right, support)], [0.13, POCKET], [0.17, POCKET], [0.27, feed], [0.82, feed], [0.87, onGun(right, [0.05, 0.06, 0.17], FLAT.fingers, FLAT.palm)], [0.95, onGun(right, [0.05, 0.06, 0.035], FLAT.fingers, FLAT.palm)], [1.0, onGun(right, [0.04, 0.05, 0.05], FLAT.fingers, FLAT.palm)], [1.1, held(right, support)]])(t);
    },
    gives: [[0.13, [-0.02, 0.02, 0]], [0.95, [-0.035, 0, 0]]],
  },
  // He breaks it over his forearm, drops in two shells and snaps it shut with a jerk of the stock.
  crescent: {
    right: [
      [0, hand([-0.11, 1.34, 0.28], [0, 0.05, 1], [1, 0, 0])],
      [0.2, hand([-0.16, 1.2, 0.24], [0.16, 0.42, 0.9], [0.95, -0.28, -0.05])],
      [0.92, hand([-0.16, 1.21, 0.24], [0.18, 0.4, 0.9], [0.95, -0.26, -0.05])],
      [1.0, hand([-0.15, 1.14, 0.22], [0.14, 0.12, 0.98], [0.98, -0.1, -0.08])],
      [1.09, hand([-0.12, 1.33, 0.29], [0.02, 0.3, 0.95], [1, 0, 0])],
      [1.28, hand([-0.11, 1.37, 0.28], [0, 0.03, 1], [1, 0, 0])],
    ],
    left(right, t, support) {
      const mouth = (into: number): HandPlace => onGun(right, [0.12 - 0.045 * into, 0.03 + 0.02 * into, 0.05], ABOVE.fingers, ABOVE.palm);
      const out = onGun(right, [0.13, -0.02, 0.12], ABOVE.fingers, ABOVE.palm);
      return over([[0, held(right, support)], [0.08, onGun(right, [0.02, 0.17, 0.02])], [0.24, POCKET], [0.3, POCKET], [0.41, mouth(0)], [0.5, mouth(1)], [0.6, out], [0.69, mouth(0)], [0.78, mouth(1)], [0.9, onGun(right, [-0.03, 0.2, 0.02])], [1.08, held(right, support)], [1.3, held(right, support)]])(t);
    },
    gives: [[0.22, [0, -0.03, 0]], [0.5, [0, -0.012, 0]], [0.78, [0, -0.012, 0]], [1.09, [0, 0.03, -0.01]]],
  },
  // The bolt is on its right side, so he rolls it to his left: up, back, one cartridge, home, down.
  telescope: {
    right: [
      [0, hand([-0.11, 1.36, 0.28], [0, 0.03, 1], [1, 0, 0])],
      [0.18, hand([-0.14, 1.23, 0.24], [0.22, 0.16, 0.96], [0.72, -0.66, -0.1])],
      [0.42, hand([-0.15, 1.22, 0.23], [0.24, 0.2, 0.95], [0.7, -0.68, -0.08])],
      [1.08, hand([-0.14, 1.23, 0.25], [0.22, 0.17, 0.96], [0.74, -0.64, -0.1])],
      [1.24, hand([-0.13, 1.27, 0.26], [0.12, 0.1, 0.98], [0.9, -0.4, -0.05])],
      [1.36, hand([-0.11, 1.38, 0.28], [0, 0, 1], [1, 0, 0])],
    ],
    left(right, t, support) {
      const bolt = (up: number, on: number): HandPlace => onGun(right, [0.1 + up, on, -0.07], [-0.35, 0.3, -0.9], [-0.7, -0.6, 0.1]);
      return over([[0, held(right, support)], [0.08, bolt(0, 0.02)], [0.2, bolt(0.05, 0.015)], [0.38, bolt(0.045, -0.065)], [0.47, POCKET_OUT], [0.62, onGun(right, [0.15, 0.03, 0.06], ABOVE.fingers, ABOVE.palm)], [0.78, onGun(right, [0.105, 0.055, 0.03], ABOVE.fingers, ABOVE.palm)], [0.86, bolt(0.045, -0.06)], [1.04, bolt(0.045, 0.015)], [1.2, bolt(-0.005, 0.02)], [1.36, held(right, support)]])(t);
    },
    gives: [[0.38, [0, 0, -0.03]], [0.78, [0, -0.012, 0]], [1.04, [0, 0, 0.025]], [1.2, [0, -0.015, 0]]],
  },
  // The hood goes up, the burnt star is flicked away, a new one comes in from above and the hood is clapped down.
  nightlight: {
    right: [
      [0, hand([-0.1, 1.35, 0.27], [0, 0.03, 1], [1, 0, 0])],
      [0.14, hand([-0.14, 1.24, 0.24], [0.16, 0.24, 0.95], [0.96, -0.2, -0.1])],
      [0.24, hand([-0.15, 1.24, 0.23], [0.12, 0.34, 0.93], [0.8, -0.58, 0.05])],
      [0.4, hand([-0.14, 1.22, 0.24], [0.18, 0.2, 0.96], [0.97, -0.14, -0.12])],
      [1.0, hand([-0.14, 1.22, 0.24], [0.18, 0.2, 0.96], [0.97, -0.14, -0.12])],
      [1.33, hand([-0.1, 1.38, 0.27], [0, 0, 1], [1, 0, 0])],
    ],
    left(right, t, support) {
      const drop = (into: number): HandPlace => onGun(right, [0.2 - 0.075 * into, 0.08, 0.035], ABOVE.fingers, ABOVE.palm);
      return over([[0, held(right, support)], [0.06, onGun(right, [0.1, 0.14, 0.03], TOP.fingers, TOP.palm)], [0.18, onGun(right, [0.16, 0.05, 0.05], TOP.fingers, TOP.palm)], [0.36, POCKET], [0.42, POCKET], [0.58, drop(0)], [0.86, drop(1)], [0.95, onGun(right, [0.2, 0.03, 0.02], TOP.fingers, TOP.palm)], [1.14, onGun(right, [0.115, 0.09, 0.01], TOP.fingers, TOP.palm)], [1.33, held(right, support)]])(t);
    },
    gives: [[0.26, [-0.02, 0.02, 0]], [0.88, [0, -0.012, 0]], [1.14, [0, -0.035, 0]]],
  },
  // A marble down the chute, the hatch shut, and two turns of the key on its right side.
  toy: {
    right: [
      [0, hand([-0.12, 1.33, 0.25], [0, 0.04, 1], [1, 0, 0])],
      [0.18, hand([-0.15, 1.18, 0.23], [0.14, 0.2, 0.97], [0.97, -0.16, -0.1])],
      [0.62, hand([-0.15, 1.18, 0.23], [0.14, 0.2, 0.97], [0.97, -0.16, -0.1])],
      [0.76, hand([-0.13, 1.2, 0.25], [0.3, 0.14, 0.94], [0.72, -0.66, -0.12])],
      [1.34, hand([-0.13, 1.21, 0.25], [0.3, 0.14, 0.94], [0.72, -0.66, -0.12])],
      [1.44, hand([-0.12, 1.36, 0.25], [0, 0.02, 1], [1, 0, 0])],
    ],
    left(right, t, support) {
      const wind = (t < 1.01 ? smoothstep(0.7, 0.98, t) : 1 + smoothstep(1.04, 1.34, t)) * Math.PI * 2;
      const key = onGun(right, [0.075 + 0.022 * Math.cos(wind), 0.1 + 0.022 * Math.sin(wind), -0.1], [-0.5, 0.3 + 0.2 * Math.sin(wind), -0.8], [-0.6, -0.5, 0.55]);
      return over([[0, held(right, support)], [0.08, onGun(right, [0.13, 0.05, 0.02], TOP.fingers, TOP.palm)], [0.16, onGun(right, [0.18, 0.02, 0.04], TOP.fingers, TOP.palm)], [0.27, POCKET_OUT], [0.42, onGun(right, [0.21, 0.09, 0.04], ABOVE.fingers, ABOVE.palm)], [0.56, onGun(right, [0.15, 0.095, 0.03], ABOVE.fingers, ABOVE.palm)], [0.7, onGun(right, [0.13, 0.06, 0.01], TOP.fingers, TOP.palm)], [0.78, key], [1.34, key], [1.45, held(right, support)]])(t);
    },
    gives: [[0.58, [0, -0.018, 0]], [0.72, [0, -0.025, 0]], [0.98, [-0.01, 0.01, 0]], [1.34, [-0.01, 0.015, 0]]],
  },
  // The vanes flare, the dull prism falls out as he tips it, and the new one is pressed home from below.
  mirror: {
    right: [
      [0, hand([-0.06, 1.38, 0.42], [0, 0.05, 1], [1, 0, 0])],
      [0.14, hand([-0.16, 1.34, 0.38], [0.1, 0.55, 0.83], [0.95, -0.1, -0.05])],
      [0.3, hand([-0.17, 1.3, 0.31], [0.2, 0.42, 0.88], [0.55, -0.8, 0.25])],
      [0.52, hand([-0.13, 1.3, 0.29], [0.16, 0.5, 0.85], [0.95, -0.25, -0.03])],
      [0.92, hand([-0.13, 1.31, 0.29], [0.16, 0.5, 0.85], [0.95, -0.25, -0.03])],
      [1.03, hand([-0.08, 1.38, 0.33], [0.02, 0.25, 0.97], [1, 0, 0])],
      [1.18, hand([-0.06, 1.42, 0.43], [0, 0.02, 1], [1, 0, 0])],
    ],
    left(right, t, support) {
      const press = (into: number): HandPlace => onGun(right, [-0.05 + 0.05 * into, 0.13, 0.04], [0.3, 0.7, -0.6], [0.85, -0.2, -0.45]);
      return over([[0, held(right, support)], [0.12, onGun(right, [0.02, 0.1, 0.08], FLAT.fingers, FLAT.palm)], [0.34, POCKET], [0.4, POCKET], [0.56, press(0)], [0.9, press(1)], [1.02, onGun(right, [0.0, 0.12, 0.05], FLAT.fingers, FLAT.palm)], [1.18, held(right, support)]])(t);
    },
    gives: [[0.3, [0.02, -0.02, 0]], [0.9, [0, 0.015, 0]], [1.02, [0, 0, 0.03]]],
  },
};

/** Both hands `t` seconds into loading, in the weapon's own seconds. */
export function reloading(weapon: WeaponName, t: number, support: V3 | null): Hands {
  const { right: keys, left, gives } = RELOADS[weapon];
  const right = gives.reduce((one, [when, by]) => nudge(one, by.map((v) => v * blip(t, when, 0.045)) as unknown as V3), through(keys, t));
  return { [-1]: right, 1: left(right, t, support) } as Hands;
}

/** Two revolvers: both are flicked open, thrown up to catch their stars, and snapped shut together. */
export function reloadingTwo(t: number): Hands {
  const one = (side: 1 | -1): HandPlace => {
    const late = side > 0 ? t - 0.05 : t;
    const own = (at: V3, fingers: V3, palm: V3): HandPlace => hand([at[0] * side, at[1], at[2]], [fingers[0] * side, fingers[1], fingers[2]], [palm[0] * side, palm[1], palm[2]]);
    const place = through([
      [0, own([0.145, 1.38, 0.44], [0, 0.05, 1], [-1, 0, 0])],
      [0.14, own([0.26, 1.18, 0.34], [0.2, -0.35, 0.92], [-0.8, 0.5, 0.3])],
      [0.32, own([0.29, 1.36, 0.36], [0.16, 0.72, 0.68], [-0.9, 0.2, -0.1])],
      [0.8, own([0.27, 1.33, 0.35], [0.12, 0.62, 0.78], [-0.92, 0.15, -0.1])],
      [0.95, own([0.2, 1.42, 0.36], [0, 0.45, 0.89], [-1, 0, 0])],
      [1.1, own([0.145, 1.4, 0.46], [0, 0, 1], [-1, 0, 0])],
    ], late);
    return nudge(place, [0, 0.014 * Math.sin(late * 70) * smoothstep(0.24, 0.3, late) * (1 - smoothstep(0.78, 0.86, late)), 0]);
  };
  return { [-1]: one(-1), 1: one(1) } as Hands;
}

/** The pistol hangs ready beside his thigh; the other arm hangs or swings as he goes. */
export function carriedLow(stride: number, moving: number): Hands {
  const pump = Math.cos(stride * Math.PI * 2);
  const bob = Math.sin(stride * Math.PI * 4 - 0.6);
  return {
    [-1]: hand([-0.285, 0.995 + 0.012 * bob * moving + 0.05 * moving, 0.13 + (0.09 + 0.05 * pump) * moving], unit([0.08, -0.8 + 0.3 * moving, 0.56 + 0.2 * moving]) as V3, unit([0.96, 0.05, -0.22]) as V3),
    1: { at: [0.3, 1, 0.1], fingers: [0, -1, 0.1], palm: [-1, 0, 0], weight: 0 },
  } as Hands;
}

/** Under the right side of his coat, where one gun goes and the next comes from. */
export const STOWED = hand([-0.2, 1.02, 0.09], [0.3, -0.88, 0.05], [0.75, 0.25, -0.6]);
/** His left hand while the other one changes guns: out of the way, holding the coat open. */
export const PARTS = hand([0.17, 1.14, 0.25], [-0.75, -0.25, 0.4], [-0.35, 0.1, -0.93]);
/** At the brim of his hat, and on his ribs when they hurt. */
export const BRIM = hand([0.15, 1.63, 0.19], [-0.72, 0.62, -0.1], [-0.42, -0.2, -0.88]);
export const RIBS = hand([0.03, 1.13, 0.2], [-0.93, -0.12, 0.02], [-0.06, 0.05, -1]);
/** Drawn back before it is thrown out for a card. */
export const DRAWN = hand([0.36, 1.2, -0.02], [-0.1, 0.35, 0.93], [-0.55, -0.35, 0.6]);
/** Limp, once he has fallen on his knees; and where they come to lie, seen from a body that lies on its face. */
export const LIMP = { 1: hand([0.1, 1.05, 0.19], [-0.85, -0.3, 0.1], [-0.1, 0.05, -1]), [-1]: hand([-0.33, 0.86, 0.06], [-0.05, -0.97, 0.2], [0.97, 0, 0.1]) } as Hands;
export const LIES = { 1: hand([0.38, 1.62, -0.045], [0.1, 0.99, 0], [0, 0, 1]), [-1]: hand([-0.44, 1.36, -0.045], [-0.55, 0.83, 0], [0, 0, 1]) } as Hands;
