import { castRay, type Spot } from "../ground";
import { type Foe, moodOf, near, passes, type World } from "../world";
import { drags, isLive, isPast, LOFT, say } from "./rooftops-kit";
import { inNiche } from "./rooftops-way";
import type { RoofsOwn } from "./rooftops";

/**
 * The wind of the Loose Rooftops. It blows in rounds: calm, the sign of it, the gust. Every stretch has its own: which way, how
 * hard, and what it reaches. On the loft it blows towards the open side as he comes, and the other way as he comes back.
 */
export const WIND = { every: 5, sign: 2.8, blows: 3.8, speed: 3.7, light: { teeth: 1.25, intruder: 0.6 } as Partial<Record<string, number>>, /** It takes so many gusts to bring the aerial down. */ opens: 3 };

const [WEST, EAST, NORTH, SOUTH] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI];
export type AirName = "loft" | "aloft" | "ridge" | "cinema" | "back" | "scales" | "yard";
interface Air {
  when(w: World<RoofsOwn>): boolean;
  /** Its ways, one gust after another. */
  ways: readonly number[];
  /** Metres a second; 0 where it only shows itself. */
  speed: number;
  /** Floors on which it reaches somebody, by their tags. */
  on: readonly string[];
  /** The second of its round at which it begins. */
  from: number;
}
export const AIRS: Readonly<Record<AirName, Air>> = {
  loft: { when: (w) => isLive(w, "wind"), ways: [WEST], speed: WIND.speed, on: ["loft-roof"], from: 2.6 },
  aloft: { when: (w) => w.beats.mast!.begun !== null && !isPast(w, "dovecote"), ways: [WEST], speed: 2.8, on: ["aerial", "stair"], from: 1.5 },
  // Here it goes round by a quarter from gust to gust, and the arrow with it.
  ridge: { when: (w) => isLive(w, "cock"), ways: [WEST, SOUTH, EAST, NORTH], speed: 3, on: ["ridge"], from: 1 },
  cinema: { when: (w) => isLive(w, "matinee"), ways: [WEST], speed: 2.6, on: ["cinema"], from: 0.5 },
  back: { when: (w) => isLive(w, "champion"), ways: [EAST], speed: 4, on: ["loft-roof"], from: 0.5 },
  scales: { when: (w) => isLive(w, "scales"), ways: [EAST, WEST], speed: 0, on: [], from: 0 },
  yard: { when: (w) => isLive(w, "yard"), ways: [WEST, NORTH], speed: 2.8, on: ["yard"], from: 0.5 },
};

export interface WindOwn {
  t: number;
  on: boolean;
  /** Where it blows, and towards which heading. */
  place: AirName | null;
  way: number;
  /** 0..1: what laundry, pigeons and arrows show, a second ahead of what pushes. */
  sign: number;
  force: number;
  sheltered: boolean;
  /** Gusts so far in this place. */
  gusts: number;
}
export const stillAir = (): WindOwn => ({ t: 2.6, on: false, place: null, way: WEST, sign: 0, force: 0, sheltered: false, gusts: 0 });

/** What a weathercock is told of it: it turns with the sign, before the gust. */
export const vane = (w: World): { way: number; force: number } => {
  const { way, sign } = (w.own as RoofsOwn).wind;
  return { way, force: sign };
};

/** How far to windward something still keeps the wind off. */
const LEE = 3.2;
export function inLee(w: World<RoofsOwn>, { x, y, z }: Spot): boolean {
  const { way } = w.own.wind;
  return castRay(w, [x, y + 0.9, z], [-Math.sin(way), 0, -Math.cos(way)], LEE, { floors: false }).what !== null;
}

/** What is light goes over the open edge of the loft with it. */
function isBlown(w: World<RoofsOwn>, { x, z, on }: Foe): boolean {
  if (w.own.wind.force <= 0.5 || !on) return false;
  if (w.own.wind.place === "back") return x > LOFT.x1 - 0.45;
  if (w.own.wind.place !== "loft") return false;
  return x < LOFT.x0 + 0.45 && z > 57.7 && z < 68.4 && !(z > 59.8 && z < 61.2);
}

export function moveWind(w: World<RoofsOwn>, dt: number): void {
  const { hero, own: { wind } } = w;
  const place = (Object.keys(AIRS) as AirName[]).find((name) => AIRS[name].when(w)) ?? null;
  wind.on = place !== null;
  if (place === null) {
    Object.assign(wind, { sign: near(wind.sign, 0, 0.4, dt), force: near(wind.force, 0, 0.2, dt), sheltered: false, place: null });
    return;
  }
  const { ways, speed, on, from } = AIRS[place];
  if (wind.place !== place) Object.assign(wind, { place, t: from, gusts: 0, way: ways[0], sign: 0, force: 0 });
  if (passes(wind.t, dt, WIND.sign)) say(w, "wind-rises", { x: hero.x - Math.sin(wind.way) * 4, y: hero.y + 2.4, z: hero.z - Math.cos(wind.way) * 4 });
  if (passes(wind.t, dt, WIND.blows)) {
    wind.gusts++;
    say(w, "wind", hero, 1.4);
  }
  // The third one, or whichever finds him alone after that, brings the aerial down. After a longer fight nobody waits for one more.
  const alone = place === "loft" && w.beats.wind!.queue.length === 0 && !w.foes.some(({ beat }) => beat === "wind");
  if (alone && wind.gusts >= WIND.opens) w.flags.add("aerial-down");
  if (wind.t + dt >= WIND.every) wind.way = ways[wind.gusts % ways.length]!;
  wind.t = (wind.t + dt) % WIND.every;
  wind.sign = near(wind.sign, wind.t >= WIND.sign ? 1 : 0, 0.18, dt);
  wind.force = near(wind.force, wind.t >= WIND.blows ? 1 : 0, 0.07, dt);
  // Round the dovecote it curls, and pulls at him on the far side as well: there only the pigeon holes help.
  wind.sheltered = hero.on?.tag === "stair" ? inNiche(hero) : inLee(w, hero);
  if (wind.force < 0.05 || speed === 0) return;
  const reaches = (body: { on: Foe["on"] }): boolean => body.on?.tag !== undefined && on.includes(body.on.tag);
  const [vx, vz] = [Math.sin(wind.way) * speed * wind.force, Math.cos(wind.way) * speed * wind.force];
  if (!hero.leap && reaches(hero) && !wind.sheltered) drags(hero, vx, vz, 0.09, dt);
  for (const foe of w.foes) {
    const light = WIND.light[foe.who];
    if (light === undefined || foe.mood === "rise" || foe.mood === "held" || !reaches(foe) || inLee(w, foe)) continue;
    if (light > 1 && isBlown(w, foe)) {
      Object.assign(foe, { x: vx < 0 ? LOFT.x0 - 0.1 : LOFT.x1 + 0.1, on: null, vy: 2.4, kx: 9 * Math.sign(vx) });
      moodOf(foe, "stagger");
      say(w, "blown", foe);
    } else drags(foe, vx * light, vz * light, 0.06, dt);
  }
}
