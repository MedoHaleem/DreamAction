import { HERO } from "../../arena/banisher";
import { deal } from "../blows";
import { kindOf } from "../bars";
import { walk } from "../ground";
import { RULES } from "../play";
import { type Beat, clamp, type Floor, type Foe, type Gift, hurt, type Orders, type Spot, type Wall, type World } from "../world";
import { comes, floor, hang, isDone, isOn, isShot, room, says, type Section, takeDown, those, wall } from "./pharmacy-common";
import { BEGINS, metres, PART } from "./pharmacy-way";

/** The tube hall: his prescription runs ahead of him in a glass tube. Three mouths of the tubes have an amber valve; shot, it fires a capsule right across the hall. A chute full of pills leads down from here. */

export const TUBES_BEAT = { paper: "his paper goes ahead", sender: "return to sender", pressure: "under pressure", slide: "the pill slide" } as const;
export const TUBES = { x0: 38, x1: 54, z0: 50, z1: 71, y: 5, pump: { x: 45.6, z: 60.6, r: 2 }, small: [{ x: 41.6, z: 66 }, { x: 40.8, z: 56 }, { x: 51.4, z: 53.4 }] } as const;
/** A mouth, and where the wall across from it is. */
export const VALVES = [
  { from: { x: 38.5, y: 6.3, z: 63.6 }, to: { x: 53.8, z: 63.6 } }, { from: { x: 53.5, y: 6.3, z: 57.4 }, to: { x: 38.2, z: 57.4 } }, { from: { x: 49, y: 6.3, z: 50.5 }, to: { x: 49, z: 70.8 } },
] as const;
export const CAPSULE = { speed: 17, wide: 0.95, points: 60, push: 5, costs: 8, again: 5 } as const;
/** The corners of the tube that his paper runs through, over his head. */
export const PAPER: readonly Spot[] = [[46, 8, 76], [46, 8, 70], [51.6, 7.6, 64.6], [51.4, 7.6, 57], [46, 7.8, 50.6], [46, 2.9, 37.4], [46, 2.9, 30], [39, 2.9, 25.6], [28, 2.9, 25.6]].map(([x, y, z]) => ({ x: x!, y: y!, z: z! }));
export const SLIDE = { x0: 44, x1: 48, z0: 37, z1: 50, speed: 3.6, posts: [{ x: 45, z: 47 }, { x: 47, z: 44 }, { x: 44.9, z: 41.2 }] } as const;

export interface Tubes {
  /** How far his paper has come along its tube, 0..1. */
  paper: number;
  valves: { amber: number | null; wait: number; runs: number | null; met: number[] }[];
  slides: boolean;
}

const { x0, x1, z0, z1, y } = TUBES;
const floors: readonly Floor[] = [floor(x0, x1, z0, z1, { y }), floor(SLIDE.x0, SLIDE.x1, SLIDE.z0, SLIDE.z1, { rise: y, tag: "slide" })];
const walls: readonly Wall[] = [
  ...room([x0, x1, z0, z1], { z0: [[SLIDE.x0, SLIDE.x1]], z1: [[44.4, 47.6]] }, { y, high: 4.6 }),
  { shape: "post", x: TUBES.pump.x, z: TUBES.pump.z, r: TUBES.pump.r, low: y - 0.4, high: y + 3.4 }, ...TUBES.small.map((at): Wall => ({ shape: "post", ...at, r: 0.6, low: y - 0.4, high: y + 2.4 })),
  wall(SLIDE.x0, SLIDE.x1, 49.7, 50, y + 3.2, { id: "slide hatch", low: y - 0.4 }),
  wall(SLIDE.x0 - 0.3, SLIDE.x0, SLIDE.z0, SLIDE.z1, 8.6, { low: -0.4 }), wall(SLIDE.x1, SLIDE.x1 + 0.3, SLIDE.z0, SLIDE.z1, 8.6, { low: -0.4 }),
  ...SLIDE.posts.map((at): Wall => ({ shape: "post", ...at, r: 0.34, low: -0.4, high: 7 })),
];
const gifts: readonly Gift[] = [{ what: "heart", x: 52.4, y, z: 68.8 }];

const s = (x: number, z: number, high: number = y): number => metres("seeks", x, z, high);
const beats: readonly Beat[] = [
  { id: TUBES_BEAT.paper, part: PART.tubes, at: s(46, 72.6), idea: "His prescription lies in a lit capsule in a glass tube, runs a little way ahead, waits at a bend, and shows him the way.", says: "Your prescription is racing through the glass tubes—follow it!", until: { reach: s(50.2, 64.6) } },
  { id: TUBES_BEAT.sender, part: PART.tubes, at: s(50.4, 63), after: TUBES_BEAT.paper, idea: "The Ear-Horn stands at the end of the tubes: every shot he fires is heard, and comes back as a ring. Few shots, well aimed.", says: "Not so loud—every stray shot echoes back.", comes: [comes("earhorn", 45, 52.6, { y })] },
  {
    id: TUBES_BEAT.pressure, part: PART.tubes, after: TUBES_BEAT.sender, idea: "The Mouth-Bellows draws him in while Queuers come. A tube's amber valve, shot, fires a capsule across the hall, through everybody in its line.",
    says: "Shoot an amber valve to blast a capsule across the room!", most: 6, then: { removes: ["slide hatch"] },
    comes: [comes("wheezer", 41, 60.6, { y, after: 0.5 }), comes("queuer", 40, 69, { y, after: 1.5 }), comes("queuer", 52.6, 51.6, { y, after: 3.5 }), comes("clacker", 40, 52, { y, after: 4.5 }), comes("queuer", 52.6, 69, { y, after: 6.5 }), comes("queuer", 40, 54, { y, after: 8.5 })],
  },
  { id: TUBES_BEAT.slide, part: PART.tubes, at: s(46, 50.4), after: TUBES_BEAT.pressure, idea: "A chute full of loose pills runs down to the laboratory. He slides, and steers between the drums that stick out of it.", says: "Steer between the drums down the pill chute!", until: { reach: s(46, 37.4, 0) } },
];

const create = (w: World): Tubes => ({ paper: isDone(w, TUBES_BEAT.slide) ? 1 : 0, valves: VALVES.map(() => ({ amber: null, wait: 0, runs: null, met: [] })), slides: false });

/** One capsule on its way: whoever stands in its line goes with it. */
function shootsOn(w: World, i: number, valve: Tubes["valves"][number], dt: number): void {
  const { from, to } = VALVES[i]!;
  const long = Math.hypot(to.x - from.x, to.z - from.z);
  valve.runs! += CAPSULE.speed * dt;
  const k = Math.min(1, valve.runs! / long);
  const at = { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k };
  const way = [(to.x - from.x) / long, 0, (to.z - from.z) / long] as [number, number, number];
  const near = (one: { x: number; z: number }, r: number): boolean => Math.hypot(one.x - at.x, one.z - at.z) < CAPSULE.wide + r;
  for (const foe of [...w.foes]) {
    if (valve.met.includes(foe.id) || foe.mood === "rise" || Math.abs(foe.y - y) > 1.5 || !near(foe, kindOf(foe).tune.radius)) continue;
    valve.met.push(foe.id);
    says(w, "capsule strikes", { ...at, y: y + 1.1 }, 1.4);
    deal(w, foe, "trap", { points: CAPSULE.points, way, push: CAPSULE.push, weak: true });
  }
  if (!valve.met.includes(-1) && near(w.hero, HERO.radius) && hurt(w, CAPSULE.costs, { ...at, y: y + 1.1 }, 5)) valve.met.push(-1);
  if (k < 1) return;
  says(w, "capsule lands", { ...at, y: y + 1.2 });
  Object.assign(valve, { runs: null, met: [], wait: CAPSULE.again });
}
function moveValves(w: World, own: Tubes, dt: number): void {
  const on = isOn(w, TUBES_BEAT.pressure) && those(w, TUBES_BEAT.pressure).length > 0;
  own.valves.forEach((valve, i) => {
    if (valve.runs !== null) return shootsOn(w, i, valve, dt);
    if (isShot(w, valve.amber)) {
      Object.assign(valve, { amber: null, runs: 0 });
      says(w, "valve bursts", VALVES[i]!.from, 1.4);
      return;
    }
    valve.wait = Math.max(0, valve.wait - dt);
    if (on && valve.amber === null && valve.wait === 0) valve.amber = hang(w, "valve", VALVES[i]!.from);
    else if (!on && valve.amber !== null) {
      takeDown(w, valve.amber);
      valve.amber = null;
    }
  });
}
function step(w: World, own: Tubes, dt: number): void {
  if (w.part !== PART.tubes && w.part !== PART.lab) return;
  // It waits for him at the next bend, a little ahead.
  const goal = clamp((w.s + 9 - s(46, 74)) / (metres("lab", 30, 24) - s(46, 74)), 0, 1);
  own.paper += clamp(goal - own.paper, 0, dt * 0.12);
  if (w.part === PART.tubes) moveValves(w, own, dt);
  const slides = w.hero.on?.tag === "slide";
  if (slides && !own.slides) says(w, "pills run", w.hero, 1.2);
  own.slides = slides;
  const down = (body: Foe | typeof w.hero, r: number, tall: number): void => {
    if (body.on?.tag === "slide") walk(w, body, 0, -SLIDE.speed, r, tall, dt);
  };
  if (!w.hero.leap) down(w.hero, HERO.radius, RULES.hero.tall);
  for (const foe of w.foes) if (!kindOf(foe).tune.flies) down(foe, kindOf(foe).tune.radius, kindOf(foe).tune.tall);
}

/** Fires a capsule only when somebody stands in its line and he does not; otherwise the amber is left alone. */
function pilot(w: World, own: Tubes, orders: Orders): Orders | null {
  if (w.part !== PART.tubes || !isOn(w, TUBES_BEAT.pressure) || w.foes.length === 0) return null;
  const { hero } = w;
  const aims = w.bolts.find(({ id }) => own.valves.some(({ amber }) => amber === id));
  if (!aims || !orders.fire) return null;
  const i = own.valves.findIndex(({ amber }) => amber === aims.id);
  const { from, to } = VALVES[i]!;
  const off = (one: { x: number; z: number }): number => (from.x === to.x ? Math.abs(one.x - from.x) : Math.abs(one.z - from.z));
  return off(hero) < 1.4 ? { ...orders, fire: false } : null;
}

export const tubes: Section<Tubes> = { floors, walls, movers: {}, gifts, beats, create, step, pilot };
/** Where the laboratory begins: on firm ground below the chute. */
export const labFrom = BEGINS.lab + 0.4;
