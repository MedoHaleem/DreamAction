import { DEG, HANDS, Y } from "../places/stairwell-plan";
import type { Meeting } from "../meet";
import type { World } from "../world";

/** The Toll: all clocks stop, and the bell that has come to strike the hour falls down the whole tower on to its dial. */

/** The seconds at which something is struck or breaks; its pictures, its acts and its music keep to them. */
export const HOUR = {
  /** The pendulum stops dead above his hat, and every clock stands still. */
  stops: 1.2,
  /** The chain slips twice and catches, and then its last link breaks. */
  slips: [3.25, 3.55], breaks: 3.92,
  /** On the way down its lip strikes the great wheel. */
  rips: 5.45,
  /** What it has torn off comes down before it. */
  stone: 6.12, cog: 6.46,
  /** Everything in the air stands still. */
  hush: 7.42,
  lands: 9.1,
  /** The ring of sound has come to him. */
  meets: 10.58,
  /** He takes a step towards it. */
  dares: 11.42,
  fist: 12.2, stands: 13.14,
  /** Its crack opens, black; light comes up in it; then its eyes. */
  cracks: 13.52, kindles: 13.74, wakes: 14, peals: 14.35,
} as const;
/** Where the hands of the dial come to rest: on both sides of him. Degrees around the tower. */
export const REST = { minute: 38, hour: 50 } as const;
/** The second at which its act begins: a breath before the blow. Until `rises` it is drawn as large as it fell, by the scene. */
export const FALLS = 8.9;

/** The hands stand where the last picture has them; nobody was looking when they got there. */
function ends(w: World): void {
  for (const name of Object.keys(HANDS) as (keyof typeof HANDS)[]) {
    const mover = w.movers[`hand-${name}`];
    if (!mover) continue;
    mover.now.turn = REST[name] * DEG;
    mover.was = { ...mover.now };
  }
}

export const meeting: Meeting = {
  beat: "toll", lasts: 15.4, stages: 1.5, rises: 13.4, again: FALLS,
  hero: { x: 5.7, y: Y.dial, z: 5.9, heading: -2.319 },
  doing: (t) => ({ act: "meet-rise", t: Math.max(0, t - FALLS) }),
  ends,
};
