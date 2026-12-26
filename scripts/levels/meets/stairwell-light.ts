import * as THREE from "three";
import { HOUR, meeting, REST } from "../../../src/levels/meets/stairwell";
import { DEG } from "../../../src/levels/places/stairwell-plan";
import type { Mood } from "../mood";
import type { Hold } from "../places/stairwell-hold";
import { blows, held, mix, smooth } from "./camera";
import { CUT, darkAt, FLOOR } from "./stairwell-fall";
import { glowAt } from "./stairwell-glow";
import { ringAt, running } from "./stairwell-strokes";

/** What the clock tower does while he meets the Toll: its clocks, its dial, its light. Handed over through `places/stairwell-hold.ts`. */

const HIM = meeting.hero;
type Tint = Pick<Mood, "air" | "below" | "above" | "moon" | "haze">;
/** The clocks have stopped: cold. */
const STILL: Tint = { air: "#17265a", below: "#33437c", above: "#4a68a6", moon: "#a6bcf0", haze: { clear: 9, each: 0.02, most: 0.6 } };
/** Its shadow lies over everything, and only the lamp still burns. */
const SHADE: Tint = { air: "#1b1040", below: "#2a1a44", above: "#241f46", moon: "#4b4f8c", haze: { clear: 2.5, each: 0.11, most: 0.82 } };
/** Under the open sky, on the last bright spot. */
const OPEN: Tint = { air: "#29407e", below: "#6a4a4a", above: "#5f86d0", moon: "#cfe0ff", haze: { clear: 14, each: 0.012, most: 0.3 } };
/** All lamps are out: whatever is farther off than `clear` metres sinks into the night, the windows as well. The light of the glass comes on top of it (`stairwell-glow.ts`). */
const night = (clear: number, each: number, most = 0.95): Tint => ({ air: "#060a22", below: "#22131f", above: "#0c1130", moon: "#161e4a", haze: { clear, each, most } });
/** Down the shaft: the walls are night, and only what falls has light on it, from the sky behind it and from the fire that it falls into. */
const PLUNGE: Tint = { air: "#0a1236", below: "#b4501e", above: "#2c4070", moon: "#40589c", haze: { clear: 7.5, each: 0.5, most: 0.93 } };
/** For the blink of the blow the dust behind him is white, and he is black before it. */
const FLUNG: Tint = { air: "#ffc27a", below: "#0c0810", above: "#05060e", moon: "#080a18", haze: { clear: 12.2, each: 0.9, most: 0.94 } };
const NAMES = ["air", "below", "above", "moon"] as const;
const [p, q] = [new THREE.Color(), new THREE.Color()];
function towards(own: Mood, to: Tint, much: number): Mood {
  const k = held(much);
  if (k === 0) return own;
  const tints = Object.fromEntries(NAMES.map((name) => [name, `#${p.set(own[name]).lerp(q.set(to[name]), k).getHexString()}`]));
  return { ...own, ...tints, haze: { clear: mix(own.haze.clear, to.haze.clear, k), each: mix(own.haze.each, to.haze.each, k), most: mix(own.haze.most, to.haze.most, k) } };
}

function lightAt(own: Mood, t: number): Mood {
  if (t < CUT.shaft) return towards(own, night(5, 0.12, 0.88), 0.8 * smooth(0.1, 1, t));
  if (t < CUT.sky) return towards(own, STILL, 0.85);
  if (t < CUT.ride) return towards(towards(own, STILL, 0.6), PLUNGE, smooth(HOUR.breaks + 0.15, HOUR.breaks + 0.6, t));
  if (t < CUT.shade) return towards(own, PLUNGE, 1);
  if (t < CUT.mouth) return towards(towards(own, STILL, 0.35), SHADE, smooth(CUT.shade, CUT.face - 0.2, t) * 0.9);
  if (t < CUT.blow) return towards(own, OPEN, 1);
  if (t < HOUR.lands) return towards(own, night(9, 0.12, 0.85), 1);
  if (t < CUT.star) return towards(towards(own, night(12.2, 0.4), 1), FLUNG, Math.exp(-Math.max(0, t - HOUR.lands - 0.05) * 24));
  if (t < CUT.wave) return towards(own, night(14.4, 0.3), 1);
  if (t < CUT.still) return towards(own, night(3.6, 0.2), 1);
  if (t < CUT.fist) return towards(own, night(10, 0.2), 1);
  if (t < CUT.wakes) return towards(own, night(11.5, 0.3), 1);
  // With the hour that it strikes the lamps of the tower burn again.
  return towards(own, night(5, 0.09, 0.85), t < HOUR.peals ? 1 : 1 - smooth(HOUR.peals + 0.05, 15.3, t));
}
/** The pendulum over him: how far it is out, in radians, and how high it hangs. It goes over him from side to side, and at `stops` it stands still over his hat, in the middle of its swing. */
export const swungAt = (t: number): { out: number; high: number } => ({ out: 0.125 * Math.sin((Math.max(0, HOUR.stops - t) * Math.PI) / 0.6) + 0.004 * Math.exp(-Math.max(0, t - HOUR.stops) * 9) * Math.sin((t - HOUR.stops) * 60) * (t > HOUR.stops ? 1 : 0), high: FLOOR + 25.75 });

export function holdAt(t: number): Hold {
  const staged = t >= CUT.shaft;
  const glow = (own: number): number => {
    if (t < CUT.shaft) return mix(own, 0.75, smooth(0.1, 1.2, t));
    if (t < CUT.shade) return t < CUT.ride ? Math.max(own, 0.9) : 1;
    if (t < CUT.face) return 1;
    if (t < CUT.blow) return 0.7;
    if (t < HOUR.lands) return 1;
    // The fire behind the glass flares up under its fist, and burns as it rises.
    if (t >= CUT.fist && t < CUT.wakes) return 0.05 + Math.max(blows(t, [[HOUR.fist, 0.85], [HOUR.fist + 0.42, 0.8]], 1.6), 0.75 * smooth(HOUR.fist + 0.5, HOUR.stands, t));
    return t < HOUR.peals ? 0.16 * glowAt(t) : own * smooth(HOUR.peals, 15.2, t);
  };
  const dark = darkAt(t);
  const since = t - HOUR.lands;
  const large = t >= CUT.still && t < CUT.wakes;
  return {
    mover: (name, own) => (staged && name.startsWith("hand-") ? { ...own, turn: REST[name.slice(5) as keyof typeof REST] * DEG } : own),
    // Another one hangs lower, over him, until it stands still; then nobody looks for it.
    swing: (own) => (t > 0.25 && t < CUT.wakes ? null : own),
    beats: (own) => (!staged || t >= CUT.wakes ? own : 40),
    dust: (own) => (!staged || t >= CUT.wakes ? own : t >= CUT.blow ? 33.7 : 20 + running(t, HOUR.stops + 0.6, 0.4)),
    heat: glow,
    lamps: !(t >= CUT.ride && t < CUT.shade) && (t < CUT.blow || t >= HOUR.peals),
    smoke: t < CUT.ride || t >= CUT.shade,
    glass: {
      shade: dark > 0 ? [dark, 0.97] : large ? [2.7, 0.75] : undefined,
      man: t >= CUT.shaft && t < CUT.sky ? [HIM.x, HIM.z, -1.13, 5] : t >= CUT.shade && t < CUT.face ? [HIM.x, HIM.z, 0.77, 3.2] : undefined,
      ring: [ringAt(t), since < 0 ? 0 : 1.2 * (1 - smooth(1.3, 2, since))],
      cracks: since < 0 ? undefined : [11.5 * held(since / 0.22) ** 0.6, (t < CUT.star ? 1 : 0.25 + 0.75 * glowAt(t) + 0.9 * smooth(HOUR.fist + 0.5, HOUR.stands, t) * (t < CUT.wakes ? 1 : 0)) * (1 - smooth(14.4, meeting.lasts - 0.1, t)), Math.max(0.6 * Math.exp(-since * 1.1), t < CUT.wakes ? 0.5 * smooth(HOUR.fist + 0.5, HOUR.stands, t) : 0)],
    },
    mood: (own) => lightAt(own, t),
  };
}
