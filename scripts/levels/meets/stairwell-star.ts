import { HOUR, meeting } from "../../../src/levels/meets/stairwell";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { LIGHT, odd, PAINTS, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import { blows, held, smooth } from "./camera";
import { CUT, FLOOR, LENS } from "./stairwell-fall";

/** The star that the blow breaks into the dial: long jagged rays of light, and shorter ones that branch off them. */

const WHITE = hex("#fff6e4");
const RAYS = 13;
const STEPS = 6;
/** One corner of a ray: `k` of `STEPS` from the middle outwards. */
function corner(ray: number, k: number): readonly [r: number, turn: number] {
  const long = 6.4 + 5.6 * odd(ray, 401);
  const turn = ((ray + 0.55 * odd(ray, 402)) / RAYS) * TAU;
  return [0.9 + (long - 0.9) * (k / STEPS), turn + (k === 0 ? 0 : (odd(ray * 7 + k, 403) - 0.5) * (0.42 / Math.sqrt(k)))];
}
const place = ([r, turn]: readonly [number, number], up: number): V => [Math.sin(turn) * r, FLOOR + up, Math.cos(turn) * r];
const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];

/** What comes nearer to the lens than this would be a blot. */
function blots(t: number, p: V): boolean {
  const lens = t < CUT.star ? LENS.blow : t < CUT.wave ? LENS.star : LENS.fist;
  return t < CUT.wakes && !(t >= CUT.still && t < CUT.fist) && Math.hypot(p[0] - lens[0], p[2] - lens[2]) < (t < CUT.star ? 1.5 : 1.9);
}

export function layStar(to: Strokes, t: number): void {
  const s = t - HOUR.lands;
  if (s < 0 || t >= meeting.lasts - 0.1) return;
  // From beside him the glow in the glass itself says it better.
  if (t >= CUT.wave && t < CUT.still) return;
  const reach = held(s / 0.16) ** 0.7;
  const heat = Math.exp(-s * (t < CUT.wave ? 0.7 : 1.6)) + blows(t, [[HOUR.fist, 0.5], [HOUR.peals, 0.4]], 4);
  const thin = (t < CUT.wave ? 1.5 : t < CUT.wakes ? 0.75 : 0.42) * (1 - smooth(14.5, 15.2, t));
  const paint = (seed: number): Rgb => (heat > 0.5 ? (seed % 4 ? WHITE : PAINTS.pale) : heat > 0.22 ? (seed % 2 ? PAINTS.honey : PAINTS.hot) : seed % 3 ? PAINTS.ember : PAINTS.hot);
  const glow = 1.35 + 0.9 * Math.min(1, heat);
  for (let ray = 0; ray < RAYS; ray++) {
    for (let k = 0; k < STEPS; k++) {
      const grown = held(reach * STEPS - k);
      if (grown <= 0) break;
      const [a, b] = [place(corner(ray, k), 0.035), place(corner(ray, k + 1), 0.035)];
      const end: V = [a[0] + (b[0] - a[0]) * grown * 1.06, a[1], a[2] + (b[2] - a[2]) * grown * 1.06];
      if (blots(t, a) || blots(t, end) || blots(t, mid(a, end))) continue;
      const wide = (0.2 * (1 - k / STEPS) ** 1.2 + 0.035) * thin;
      const seed = ray * 20 + k;
      to.add(a, mid(a, end), end, wide, paint(seed), glow, seed + 2000, LIGHT, 0.7, true);
      if (k < 1 || k > 4 || odd(seed, 404) < 0.35) continue;
      // A branch, to whichever side.
      const [r, turn] = corner(ray, k);
      const side = (odd(seed, 405) < 0.5 ? -1 : 1) * (0.7 + 0.7 * odd(seed, 406));
      const tip = place([r + (0.7 + 1.1 * odd(seed, 407)) * grown, turn + (side * grown) / r], 0.035);
      to.add(a, mid(a, tip), tip, wide * 0.55, paint(seed + 1), glow, seed + 2300, LIGHT, 0.3, true);
    }
  }
}
