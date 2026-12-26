import { FALLS, HOUR, meeting } from "../../../src/levels/meets/stairwell";
import { DEG, Y } from "../../../src/levels/places/stairwell-plan";
import { blows, held, type P3, smooth, soft, track } from "./camera";

/** Where the bell is on its way down the tower, and all that it tears along. Worked out from the second alone. No WebGL here. */

/**
 * The seconds of the cuts. `ride`: beside it down the shaft; `shade`: its shadow on the glass; `mouth`: from below into it;
 * `star`: it stands on what it has broken; `wave`: the sound goes through him; `still`: is it dead?; `fist`; `wakes`: its face.
 */
export const CUT = { shaft: meeting.stages, sky: 3.05, ride: 4.65, shade: 5.7, face: 7, mouth: 8.05, blow: FALLS, star: 9.4, wave: 10.38, still: 11.1, fist: 12, wakes: meeting.rises } as const;
export const FLOOR = Y.dial;
const { x: HX, z: HZ } = meeting.hero;
/** From him to the middle. He himself looks a little past it, so that the middle is in the middle of the view over his shoulder. */
export const AHEAD = Math.atan2(-HX, -HZ);
/** From him to the middle of the dial, and to the right of whoever looks that way. */
export const TO: P3 = [Math.sin(AHEAD), 0, Math.cos(AHEAD)];
const RIGHT: P3 = [-TO[2], 0, TO[0]];
/** A place by him: so far towards the middle, so far to the right, so high above the glass. */
export const byHim = (on: number, right: number, up: number): P3 => [HX + TO[0] * on + RIGHT[0] * right, FLOOR + up, HZ + TO[2] * on + RIGHT[2] * right];
/** A place by the bell on the dial, which looks at him: so far ahead of it, so far to its left. */
export const byBell = (ahead: number, left: number, up: number): P3 => [-TO[0] * ahead + RIGHT[0] * left, FLOOR + up, -TO[2] * ahead + RIGHT[2] * left];
/** Where the cameras lie on the glass as it strikes, before the star, and at the fist: what flies stays clear of them. */
export const LENS = { blow: byBell(-3.2, 3.9, 0.42), star: byBell(-5.2, 5.2, 1.3), fist: byBell(-2.4, 4.2, 0.95) } as const;
/** In the round of the tower. */
export const inTower = (r: number, deg: number, y: number): P3 => [Math.sin(deg * DEG) * r, y, Math.cos(deg * DEG) * r];

/** So much larger than it stands before him in the fight, from the sky until it has risen out of the picture; its face is seen from too near to be measured. */
export const LARGE = 1.7;
/** Height of the lip as it hangs. */
const HANGS = 10.9;
const HAULS = [0.62, 0.8] as const;

/** How high its lip is; between the cuts it is where its picture needs it. */
export function lipAt(t: number): number {
  if (t < CUT.ride) {
    const [first, second] = HOUR.slips;
    const fall = (from: number, deep: number): number => {
      const s = t - from;
      // Down at once, and it swings in its chain a little.
      return s <= 0 ? 0 : s < 0.15 ? deep * (s / 0.15) ** 2 : deep * (1 - 0.14 * Math.exp(-(s - 0.15) * 9) * Math.sin((s - 0.15) * 38));
    };
    const free = Math.max(0, t - HOUR.breaks);
    return HANGS - fall(first, HAULS[0]) - fall(second, HAULS[1]) - 0.05 * smooth(second + 0.2, HOUR.breaks, t) - 13.5 * free * free;
  }
  if (t < CUT.shade) {
    const s = t - CUT.ride;
    return -1 - 10 * s - 3.5 * s * s;
  }
  // Down out of the open towards the two of them on the glass.
  return FLOOR + 5 - 1.9 * held((t - CUT.mouth) / (CUT.blow - CUT.mouth)) ** 1.8;
}
/** Under it: here it comes down right over him, so that all of its mouth is over him. */
export const OVER = byHim(0.9, 0, 0);
export const UNDER = byHim(-2.5, -0.45, 0.45);
/** How it hangs askew and swings, and which way it is pushed aside by what it meets. */
export function leanAt(t: number): { x: number; z: number; nod: number; roll: number } {
  if (t < CUT.ride) {
    const swings = 0.05 * Math.sin(t * 2.6) + blows(t, [[HOUR.slips[0] + 0.15, 0.1], [HOUR.slips[1] + 0.15, 0.13]], 2.4) * Math.sin(t * 9);
    const free = Math.max(0, t - HOUR.breaks);
    return { x: swings * 1.6, z: swings * 0.8, nod: swings * 0.6 + 0.12 * free, roll: -swings - 0.16 * free };
  }
  if (t < CUT.shade) {
    // The great wheel is to the one side; it is thrown off it. Its crown lies back, so that the lens over it sees all of its side.
    const [rip, thrown] = [blows(t, [[HOUR.rips, 1]], 4), soft(HOUR.rips, HOUR.rips + 0.3, t)];
    const [x, , z] = inTower(0.75 * smooth(CUT.ride + 0.2, HOUR.rips, t) - 0.9 * thrown, 113, 0);
    return { x, z, nod: 0.42 - 0.2 * rip, roll: -0.42 - 0.26 * smooth(CUT.ride, HOUR.rips, t) + 1.1 * thrown };
  }
  return { x: OVER[0], z: OVER[2], nod: 0, roll: 0 };
}
/** Its yoke lies across the view of most cameras, and it turns a little as it falls. */
export const headingAt = (t: number): number => (t < CUT.ride ? 5.0 + 0.25 * Math.max(0, t - HOUR.breaks) : 3.4 + 0.35 * (t - CUT.ride));
/** Its middle is 1.6 m over its lip, before it is made large. */
export const PIVOT = 1.6;
/** The middle of its mouth, and which way its crown is, as it falls. */
export function axisAt(t: number): { lip: P3; up: P3 } {
  const [{ x, z, nod, roll }, turn] = [leanAt(t), headingAt(t)];
  const [a, b] = [-Math.sin(roll), Math.cos(roll) * Math.sin(nod)];
  const up: P3 = [a * Math.cos(turn) + b * Math.sin(turn), Math.cos(roll) * Math.cos(nod), b * Math.cos(turn) - a * Math.sin(turn)];
  const down = PIVOT * LARGE;
  return { lip: [x - up[0] * down, lipAt(t) + down - up[1] * down, z - up[2] * down], up };
}
/** Whether the bell is in the air as a bell of its own: before it strikes. */
export const isUp = (t: number): boolean => (t >= CUT.sky && t < CUT.shade) || (t >= CUT.mouth && t < CUT.blow);
/** Whether it stands on the glass as large as it fell. */
export const isDown = (t: number): boolean => t >= CUT.blow && t < CUT.wakes;
export const middleOf = (t: number): P3 => {
  const { x, z } = leanAt(t);
  return [x, lipAt(t) + 1.45 * LARGE, z];
};

// ---------- What it tears along ----------

export type Torn = "stone" | "cog" | "link";
interface Piece { kind: Torn; at: P3; turn: P3; size: number }
/** What comes down on the glass before it, past the lens; `on` and `right` are by him. */
export const LANDS: readonly { kind: Torn; at: number; on: number; right: number; size: number; hops: number; runs: P3 }[] = [
  { kind: "stone", at: HOUR.stone, on: 3.4, right: 2.6, size: 1.6, hops: 0.6, runs: [-0.5, 0, 0.5] },
  { kind: "cog", at: HOUR.cog, on: 3.6, right: -3.2, size: 0.8, hops: 0.8, runs: [0.5, 0, -1.1] },
  { kind: "stone", at: 6.62, on: 4.6, right: 0.9, size: 0.9, hops: 0.6, runs: [0.5, 0, 0.6] },
];
const GRAVITY = 17;
/** Everything that flies or lies about at `t`. The blow sweeps the dial clean. */
export function tornAt(t: number): Piece[] {
  const out: Piece[] = [];
  // One cog that its lip tears out of the great wheel; it hangs in the air while the lens falls past it.
  const since = t - HOUR.rips;
  if (since >= 0 && t < CUT.shade) out.push({ kind: "cog", at: inTower(2.9 + 1.5 * held(since / 0.2), 96 - 34 * held(since / 0.25), lipAt(HOUR.rips) + 1 + 4 * since), turn: [since * 3, since * 1.7, since * 2], size: 1.5 });
  if (t < CUT.shade || t >= CUT.face) return out;
  LANDS.forEach(({ kind, at, on, right, size, hops, runs }, i) => {
    const s = t - at;
    const [x, , z] = byHim(on, right, 0);
    const lies = kind === "cog" ? 0.12 : 0.22 * size;
    if (s < 0) {
      out.push({ kind, at: [x, FLOOR + lies + 24 * -s + 0.5 * GRAVITY * s * s * 0.3, z], turn: [s * 6 + i, i, s * 4], size });
      return;
    }
    // One high hop, one low one, and it lies.
    const long = 0.5 * Math.sqrt(hops / 0.5);
    const up = s < long ? 4 * hops * (s / long) * (1 - s / long) : s < long * 1.5 ? 0.8 * hops * ((s - long) / (long * 0.5)) * (1 - (s - long) / (long * 0.5)) : 0;
    const go = 1 - Math.exp(-s * 1.8);
    const rolls = Math.exp(-s * 2.4);
    out.push({
      kind, at: [x + runs[0] * go, FLOOR + lies + Math.max(0, up), z + runs[2] * go],
      turn: [(kind === "cog" ? 1.25 : 0.7) * rolls * Math.cos(s * 13), i + s * (kind === "cog" ? 5 * rolls : 0.6), 0.5 * rolls * Math.sin(s * 9)], size,
    });
  });
  return out;
}
/** How far the dark has grown over the glass, in metres from the middle: it stops at his boots, and only the brim behind him still burns. */
export const darkAt = (t: number): number => (t < CUT.shade || t >= CUT.blow ? 0 : track(t, [CUT.shade - 0.1, 1.2], [CUT.face - 0.12, 8.55], [CUT.mouth, 8.7]));
