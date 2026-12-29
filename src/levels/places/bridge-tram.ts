import type { Orders } from "../../arena/banisher";
import { type Beat, flatGap, type Floor, type Gift, headingTo, hurt, isSafe, layZone, passes, type Wall, type World } from "../world";
import { block, deck, post, slopeZ } from "./bridge-build";
import { type BridgeOwn, HUB, isOpen, PART, say } from "./bridge-plan";
import { at } from "./bridge-way";

/**
 * Under the river, on the way out: the stair beside the keeper's hut, the tram stop at its foot, and the tube that leads on.
 *
 * Walls that go: `tube-door`, the third door. `dark` is a flag for as long as the lamps are out.
 * Zones: `surge`, the tube from wall to wall while the river draws its breath; without damage of its own.
 * It says: `roof-struck` dust falls first, `lamps-out`, `lamps-on`, `tube-draws` the air goes, `tube-surge` it comes, `tube-hit`.
 */

export const DEEP = -9;
export const STAIR_DOWN = { x0: 18.6, x1: 22.2, z0: 120.5, z1: 143 } as const;
export const STOP = { x0: 14, x1: 32, z0: 143, z1: 155, high: 3.8 } as const;
export const TUBE = { x0: 32, x1: 55, z0: 147, z1: 153, high: 3.5, middle: 150 } as const;
/** Niches on both sides of the tube, for the man who once walked the rails. */
export const NICHES: readonly number[] = [36.2, 43.8, 51];
export const NICHE = { hw: 0.95, deep: 1.35 } as const;
export const DOOR = { x: 55, z0: 149, z1: 151 } as const;
/** Two doors that the damp has painted on the wall. */
export const PAINTED: readonly number[] = [147.9, 152.1];
/** Seconds: the river strikes the roof, dust falls before the lamps go. */
export const STRIKES = { every: 7.5, dust: 1.1, dark: 1.5 } as const;
export const SURGE = { every: 8.4, draws: 1.8, crosses: 1.5, damage: 16, back: 7 } as const;
export const COLUMNS: readonly { x: number; z: number }[] = [{ x: 17.8, z: 147.2 }, { x: 17.8, z: 152 }, { x: 27.6, z: 146 }, { x: 27.6, z: 153.2 }];
export const BENCHES: readonly { x: number; z: number }[] = [{ x: 23.6, z: 154.2 }, { x: 15, z: 149.6 }];
export const KIOSK = { x: 30.4, z: 144.6, hw: 1.2, hd: 1.1 } as const;

const down = (z: number): number => (DEEP * (z - STAIR_DOWN.z0)) / (STAIR_DOWN.z1 - STAIR_DOWN.z0);
const { x0, x1, z0, z1 } = TUBE;
const roof = STOP.high + DEEP;
/** The wall of the tube on one side, open where a niche is. */
const side = (north: boolean): Wall[] => {
  const [near, far] = north ? [z1, z1 + 0.4] : [z0 - 0.4, z0];
  const edges = [x0, ...NICHES.flatMap((x) => [x - NICHE.hw, x + NICHE.hw]), x1];
  const walls = [] as Wall[];
  for (let i = 0; i < edges.length; i += 2) walls.push(block(edges[i]!, edges[i + 1]!, near, far, DEEP, DEEP + TUBE.high, "tube"));
  const back = north ? z1 + NICHE.deep : z0 - NICHE.deep;
  for (const x of NICHES) {
    walls.push(block(x - NICHE.hw, x + NICHE.hw, back - 0.1, back + 0.1, DEEP, DEEP + TUBE.high, "tube"));
    for (const s of [-1, 1]) walls.push(block(x + s * (NICHE.hw + 0.1) - 0.1, x + s * (NICHE.hw + 0.1) + 0.1, Math.min(back, near), Math.max(back, far), DEEP, DEEP + TUBE.high, "tube"));
  }
  return walls;
};
export const tramFloors: readonly Floor[] = [
  slopeZ(STAIR_DOWN.x0, STAIR_DOWN.x1, STAIR_DOWN.z0, STAIR_DOWN.z1, 0, DEEP, { tag: "steps" }), deck(STOP.x0, STOP.x1, STOP.z0, STOP.z1, DEEP, { tag: "tiles" }), deck(x0, x1 + 0.4, z0, z1, DEEP, { tag: "tube" }),
  ...NICHES.flatMap((x) => [deck(x - NICHE.hw, x + NICHE.hw, z0 - NICHE.deep, z0, DEEP, { tag: "niche" }), deck(x - NICHE.hw, x + NICHE.hw, z1, z1 + NICHE.deep, DEEP, { tag: "niche" })]),
];
export const tramWalls: readonly Wall[] = [
  // The stair: a parapet above, walls below, and a ceiling that goes down with it.
  block(STAIR_DOWN.x0 - 0.3, STAIR_DOWN.x0, STAIR_DOWN.z0, STAIR_DOWN.z1, DEEP, 1.1, "stair"), block(STAIR_DOWN.x1, STAIR_DOWN.x1 + 0.3, STAIR_DOWN.z0, STAIR_DOWN.z1, DEEP, 1.1, "stair"),
  ...[129, 132.5, 136, 139.5].map((z) => block(STAIR_DOWN.x0, STAIR_DOWN.x1, z, z + 3.5, down(z) + 2.9, Math.max(down(z) + 3.2, z < 132 ? 1.1 : -9), "ceiling")),
  // The stop.
  block(STOP.x0 - 0.3, STOP.x0, STOP.z0, STOP.z1, DEEP, roof, "tiles"), block(STOP.x0, STOP.x1, STOP.z1, STOP.z1 + 0.3, DEEP, roof, "tiles"), block(STOP.x0, STAIR_DOWN.x0, STOP.z0 - 0.3, STOP.z0, DEEP, roof, "tiles"), block(STAIR_DOWN.x1, STOP.x1, STOP.z0 - 0.3, STOP.z0, DEEP, roof, "tiles"),
  block(STOP.x1, STOP.x1 + 0.3, STOP.z0, z0, DEEP, roof, "tiles"), block(STOP.x1, STOP.x1 + 0.3, z1, STOP.z1, DEEP, roof, "tiles"), block(STOP.x0, STOP.x1, STOP.z0, STOP.z1, roof, roof + 0.6, "ceiling"),
  ...COLUMNS.map(({ x, z }) => post(x, z, 0.38, DEEP, roof, "column")), ...BENCHES.map(({ x, z }, i) => (i ? block(x - 0.35, x + 0.35, z - 1.5, z + 1.5, DEEP, DEEP + 0.55, "bench") : block(x - 1.7, x + 1.7, z - 0.35, z + 0.35, DEEP, DEEP + 0.55, "bench"))),
  block(KIOSK.x - KIOSK.hw, KIOSK.x + KIOSK.hw, KIOSK.z - KIOSK.hd, KIOSK.z + KIOSK.hd, DEEP, DEEP + 2.6, "kiosk"),
  // The tube, and what closes it.
  ...side(false), ...side(true), block(x0, x1, z0 - 1.5, z1 + 1.5, DEEP + TUBE.high, DEEP + TUBE.high + 0.6, "ceiling"),
  block(DOOR.x, DOOR.x + 0.4, z0, DOOR.z0, DEEP, DEEP + TUBE.high, "tube"), block(DOOR.x, DOOR.x + 0.4, DOOR.z1, z1, DEEP, DEEP + TUBE.high, "tube"), block(DOOR.x, DOOR.x + 0.4, DOOR.z0, DOOR.z1, DEEP + 2.5, DEEP + TUBE.high, "tube"),
  block(DOOR.x + 0.1, DOOR.x + 0.3, DOOR.z0, DOOR.z1, DEEP, DEEP + 2.5, "door", false, "tube-door"),
];
export const tramGifts: readonly Gift[] = [{ what: "heart", x: NICHES[1]!, y: DEEP, z: z1 + 0.8 }];
export const tramBeats: readonly Beat[] = [
  { id: "river-stands", part: PART.tram, after: "quiet", at: at("yard", -0.5), idea: "Behind the hut the road goes down into the river, and the river stands a metre higher than before; a tram sign swings over a stair that leads down.", says: "The road is submerged—take the stair to the sunken tramway.", until: { reach: at("stop", -4) } },
  {
    id: "last-stop", part: PART.tram, after: "river-stands", at: at("stop", 1.5), idea: "A tram stop under the river, and five who have waited too long. Each time the river strikes the roof the lamps go out for a second and a half, and they come; dust falls first.", says: "Watch for falling dust—when the ceiling shudders, the lights die.",
    comes: [{ who: "queuer", x: 25.6, y: DEEP, z: 152.6 }, { who: "queuer", x: 16, y: DEEP, z: 153.6, after: 0.4 }, { who: "queuer", x: 29.6, y: DEEP, z: 148.4, after: 3 }, { who: "queuer", x: 16, y: DEEP, z: 145.4, after: 5 }, { who: "queuer", x: 25.4, y: DEEP, z: 144.6, after: 7 }, { who: "wellwalker", x: 22, y: DEEP, z: 149, after: 8, left: 4 }, { who: "cloche", x: 20, y: DEEP, z: 148, after: 10, left: 4 }, { who: "diver", x: 18, y: DEEP, z: 150, after: 12, left: 3 }],
  },
  { id: "breath-in-the-tube", part: PART.tram, after: "last-stop", at: at("tube", 0.5), idea: "The river has found the tube. It sucks the air out, and all paper runs away from him; then it comes, wall to wall. Every eight metres there is a niche.", says: "The air rushes out—duck into a side niche before the surge!", comes: [{ who: "mourner", x: 52.6, y: DEEP + 0.3, z: 150, after: 1 }, { who: "queuer", x: 47.4, y: DEEP, z: 151.8, after: 2 }, { who: "queuer", x: 40, y: DEEP, z: 148.2, after: 5 }, { who: "queuer", x: 44, y: DEEP, z: 151, after: 8 }, { who: "cloche", x: 41, y: DEEP, z: 150, after: 10, left: 3 }, { who: "wellwalker", x: 42, y: DEEP, z: 150, after: 13, left: 3 }] },
  {
    id: "third-door", part: PART.tram, after: "breath-in-the-tube", at: at("door", -15), idea: "Three iron doors side by side: two are painted on the wall by the damp, and the third opens by itself. On the bench beside it two more wait their turn: whoever watches the door does not watch them.", says: "One door opens by itself—watch the shadows behind you too.",
    comes: [{ who: "latchjaw", x: 53.6, y: DEEP, z: 150, after: 0.4 }, { who: "queuer", x: 47.4, y: DEEP, z: 147.8, after: 1 }, { who: "queuer", x: 47.4, y: DEEP, z: 152.2, after: 2.4 }, { who: "wellwalker", x: 45, y: DEEP, z: 151, after: 5 }, { who: "diver", x: 43, y: DEEP, z: 150, after: 7, left: 4 }, { who: "cloche", x: 41, y: DEEP, z: 150, after: 9, left: 4 }], then: { removes: ["tube-door"] },
  },
];

export interface TramOwn {
  /** Seconds since the river last struck the roof, and whether the lamps are out. */
  roof: number;
  dark: boolean;
  /** The surge: `front` is how far along x it has come. */
  surge: { phase: "calm" | "draws" | "comes"; t: number; front: number };
}
export const tramOwn = (): TramOwn => ({ roof: STRIKES.every - 4, dark: false, surge: { phase: "calm", t: 0, front: x1 } });
/** Whether he stands in a niche, or not in the tube at all. */
export const isAside = ({ x, z }: { x: number; z: number }): boolean => z < z0 - 0.15 || z > z1 + 0.15 || x < x0 - 0.5 || x > x1;

export function moveTram(w: World<BridgeOwn>, dt: number): void {
  const { own: { tram } } = w;
  if (["last-stop", "breath-in-the-tube", "third-door"].some((beat) => isOpen(w, beat))) {
    const was = tram.roof;
    tram.roof += dt;
    if (passes(was, dt, STRIKES.every - STRIKES.dust)) say(w, "roof-struck", { x: w.hero.x, y: roof, z: w.hero.z });
    if (tram.roof >= STRIKES.every) {
      [tram.roof, tram.dark] = [0, true];
      w.flags.add("dark");
      say(w, "lamps-out", { x: w.hero.x, y: roof, z: w.hero.z });
    }
    if (tram.dark && passes(was, dt, STRIKES.dark)) light(w);
  } else if (tram.dark) light(w);
  surges(w, dt);
}
function light(w: World<BridgeOwn>): void {
  w.own.tram.dark = false;
  w.flags.delete("dark");
  say(w, "lamps-on", { x: w.hero.x, y: roof, z: w.hero.z });
}

function surges(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { tram: { surge } } } = w;
  if (surge.phase === "calm" && !isOpen(w, "breath-in-the-tube")) return;
  surge.t += dt;
  if (surge.phase === "calm" && surge.t >= SURGE.every - SURGE.draws - SURGE.crosses) {
    Object.assign(surge, { phase: "draws", t: 0, front: x1 });
    // Only a mark: what hurts is the water itself, where it has come.
    layZone(w, null, { x: (x0 + x1) / 2, y: DEEP, z: TUBE.middle }, { kind: "surge", hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, warn: SURGE.draws, lasts: SURGE.crosses, damage: 0 });
    say(w, "tube-draws", { x: hero.x + 6, y: DEEP + 1, z: TUBE.middle });
  } else if (surge.phase === "draws" && surge.t >= SURGE.draws) {
    Object.assign(surge, { phase: "comes", t: 0 });
    say(w, "tube-surge", { x: x1, y: DEEP + 1, z: TUBE.middle });
  } else if (surge.phase === "comes") {
    const was = surge.front;
    surge.front = x1 - ((x1 - x0) * surge.t) / SURGE.crosses;
    if (hero.x <= was && hero.x > surge.front && !isAside(hero) && !isSafe(hero) && hurt(w, SURGE.damage, { x: hero.x + 1, z: hero.z })) {
      [hero.kx, hero.kz] = [-SURGE.back, 0];
      say(w, "tube-hit", hero);
    }
    if (surge.t >= SURGE.crosses) Object.assign(surge, { phase: "calm", t: 0, front: x1 });
  }
}

export function pilotTram(w: World<BridgeOwn>, draft: Orders): Orders | null {
  const { hero, own: { tram: { surge } } } = w;
  if (w.part !== PART.tram || surge.phase === "calm" || (surge.phase === "draws" && surge.t < 0.3) || hero.y > DEEP + 1 || hero.x < x0 - 0.5) return null;
  if (isAside(hero)) return { ...draft, ahead: 0, right: 0, dodge: false };
  const x = NICHES.reduce((best, one) => (Math.abs(one - hero.x) < Math.abs(best - hero.x) ? one : best));
  const north = hero.z > TUBE.middle;
  // Along the middle first, and then straight in, past the corner.
  const to = Math.abs(x - hero.x) > 0.5 ? { x, z: north ? z1 - 0.7 : z0 + 0.7 } : { x, z: north ? z1 + 0.7 : z0 - 0.7 };
  if (flatGap(to, hero) < 0.15) return { ...draft, ahead: 0, right: 0, dodge: false };
  const d = headingTo(hero, to) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false, dodge: false };
}
/** The hut's yard, from which the stair goes down. */
export const YARD = { x0: 12, x1: 21.5, z0: HUB.z - 4.5, z1: HUB.z + 4.5 } as const;
