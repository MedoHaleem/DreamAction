import type { Orders } from "../../arena/fight";
import { FOES } from "../foes";
import type { Winder } from "../foes/winder";
import { into } from "../ground";
import { strike } from "../hits";
import { type Bolt, clamp, type Foe, headingTo, hurt, inZone, passes, pathAt, type Pose, smooth, type Spot, turnTo, type World, type Zone } from "../world";
import { at, BOARDS, CHAINS, CLOCKS, DEG, HANDS, HINGE, HOUSE, LAST, MEET, off, PENDULUM, PERCHES, PLATE, RIDE, S, STAIR, TREADS, TURN, WHEELS, WINDOW, Y } from "./stairwell-plan";

/** What only the clock tower does: one beat a second, and everything that moves in it moves on that beat. */

/** One of the forty clocks. */
export interface ClockState {
  silent: boolean;
  /** Its bird, for as long as it can be shot, and the strip of floor that it threatens. */
  bolt: Bolt | null;
  zone: Zone | null;
}
export interface ChainState {
  cut: boolean;
  /** The cuckoo that hacks at it, how often it has been hacked, and the health of its cuckoo as it began. */
  foe: number | null;
  hacks: number;
  health: number;
  /** The first of them is nearly through as he comes, and parts even if its cuckoo is driven off: so he sees what they are after. */
  sure: boolean;
}
export interface Tower {
  /** Seconds on the clock of the tower. Its beat falls on every whole one. */
  t: number;
  /** Metres of the pendulum from the middle, towards the gap where they are above 0. */
  swing: number;
  /** The twelve little doors: how far they are open, 0 to 1, for how long, and behind which one something lives. */
  doors: { open: number; t: number | null; lived: number; seen: Set<number> };
  /** How far each step of the second stair has come out of the wall, 0 to 1. */
  treads: number[];
  treadsFrom: number | null;
  clocks: ClockState[];
  /** The big hand among the clocks: a share of its round, 0 to 1. It strikes as it comes round, at `next` on this clock. */
  round: number;
  next: number | null;
  /** Seconds since the last strike, or null, and the clocks that struck then. */
  struck: number | null;
  birds: readonly number[];
  chains: ChainState[];
  /** Metres by which the inner side of the hanging stair has sunk. */
  sag: number;
  /** `run` is how fast the hands go, 0 to 1; `warn` how near they are to moving on, 0 to 1. */
  hands: { run: number; warn: number; move: number | null; marks: number; hit: Map<number, number> };
  gates: Record<GateName, number>;
  aligned: Set<string>;
  /** Seconds that he has stood at the open louvre and looked out. */
  gazes: number;
}

const GATES = { grille: "cuckoo", case: "clocks", drawbridge: "wheel", hatch: "chains" } as const;
type GateName = keyof typeof GATES;

const LAUNCH = { every: 8, open: 2.2, damage: 12, lasts: 0.15 } as const;
/** Seconds for which the little doors stand open. */
const DOORS_STAY = 1.6;
const HACKS = 5;
/** Degrees around the shaft that the first cuckoos do not fly past. */
const STAYS = TURN.grille + 7;
const LOUVRE = at(WINDOW.r, WINDOW.deg, Y.hanging);
/** The share of a shot that the first Winder feels at most until he winds himself for the first time, and less the fewer points he has left: what he is about has to be seen. */
const FRESH = 0.45;
/** Instead of a cuckoo: the one that hacked at this chain has let go of it, or has cut it. */
const GONE = -1;
/** Seconds after which the attic door swings open: as the first step falls. */
const OPENS = 0.35;
const BLADE = { damage: 14, foes: 30 } as const;
const HAND = { damage: 12, push: 6, foes: 14, bell: 35, minute: 26, hour: -17, warn: 1.3, moves: 3.2, turns: 180 } as const;
/** Where the hands stand at first: well away from where he comes on to the dial. */
const HANDS_AT = { minute: TURN.foot + 100, hour: TURN.foot + 215 } as const;

/** Beats gone by, with the pause of an escapement in each: it jerks on, and then stands. */
const ticked = (t: number): number => Math.floor(t) + smooth(0, 0.8, t - Math.floor(t));
const own = (w: World, what: string, { x, y, z }: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x, y, z, loud });
const isDone = (w: World, beat: string): boolean => w.beats[beat]!.done !== null;
const isOn = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);

/** How far the pendulum is out at a time, and how high its blade is then. */
export const swingAt = (t: number): number => Math.cos((t * Math.PI * 2) / PENDULUM.period) * PENDULUM.far;
export const bladeAt = (out: number): Spot => at(out, PENDULUM.deg, PENDULUM.pivot - Math.sqrt(PENDULUM.long ** 2 - out ** 2));

/** Whether a wheel has a plate of its rim at a heading, `deg`, at a time. */
function hasPlate(which: "a" | "b", deg: number, t: number, spare = 0): boolean {
  const middle = (which === "a" ? MEET.ab : MEET.ab + 180) + WHEELS[which].beat * ticked(t);
  const beside = (((deg - middle) % 90) + 90) % 90;
  return Math.min(beside, 90 - beside) < PLATE - spare;
}

export function create(w: World): Tower {
  const gates = Object.fromEntries((Object.keys(GATES) as GateName[]).map((name) => [name, isDone(w, GATES[name]) ? 1 : 0])) as Record<GateName, number>;
  const out = isDone(w, "winder") ? 1 : 0;
  const tower: Tower = {
    t: 0, swing: PENDULUM.far, doors: { open: 0, t: null, lived: -1, seen: new Set() }, treads: Array.from({ length: TREADS }, () => out), treadsFrom: out ? -99 : null,
    clocks: CLOCKS.map(() => ({ silent: false, bolt: null, zone: null })), round: 0.5, next: null, struck: null, birds: [],
    chains: CHAINS.map(() => ({ cut: false, foe: null, hacks: 0, health: 0, sure: false })), sag: 0, hands: { run: 0, warn: 0, move: null, marks: 0, hit: new Map() }, gates, aligned: new Set(), gazes: 0,
  };
  if (out) for (let i = 0; i < TREADS; i++) w.off.delete(`tread-${i}`);
  // Behind another door each time.
  const { queue } = w.beats.cuckoo!;
  const first = Math.floor((((w.luck * 0.618034) % 1) + 1) * 12) % 12;
  w.beats.cuckoo!.queue = queue.map((one, i) => {
    const door = doorAt((first + i * 5) % 12);
    return { ...one, x: door.x, y: door.y - 0.45, z: door.z };
  });
  if (w.part > 0) w.movers["attic-door"]!.now.turn = HINGE.turn + 1.75;
  w.own = tower;
  place(w, tower);
  for (const mover of Object.values(w.movers)) mover.was = { ...mover.now };
  return tower;
}
/** Before the little door of an hour, 0 being one o'clock. */
function doorAt(hour: number): Spot {
  const turn = (hour + 1) * 30 * DEG;
  const spot = off(at(HOUSE.r - 0.35, HOUSE.deg, HOUSE.y + Math.cos(turn) * HOUSE.doors), HOUSE.deg - 90, Math.sin(turn) * HOUSE.doors);
  return spot;
}

/** Sets every mover where the clock of the tower has it. */
function place(w: World, tower: Tower): void {
  const { t, gates, sag } = tower;
  const set = (name: string, pose: Partial<Pose>): void => void Object.assign(w.movers[name]!.now, pose);
  set("pendulum", { ...bladeAt(tower.swing), turn: PENDULUM.deg * DEG });
  for (const which of ["a", "b", "c"] as const) set(`wheel-${which}`, { turn: WHEELS[which].beat * ticked(t) * DEG });
  // The second wheel falls away as soon as he is on the third: there is no way back.
  const { begun } = w.beats.wheel!;
  set("wheel-b", { y: Y.gears - (begun === null ? 0 : smooth(0.3, 2.4, isDone(w, "wheel") ? 9 : w.time - begun) * 3) });
  set("grille", { y: Y.attic + gates.grille * 3.3 });
  set("case-outer", { turn: (TURN.doors + gates.case * 88) * DEG });
  set("case-inner", { turn: (TURN.doors - gates.case * 88) * DEG });
  const slid = off({ x: 0, y: Y.gears - 0.01, z: 0 }, MEET.off, (1 - gates.drawbridge) * 2.9);
  set("drawbridge", { ...slid, y: slid.y - (gates.drawbridge < 1 ? 0.05 : 0) });
  set("hatch", { y: Y.hanging - gates.hatch * 3.1 });
  for (let i = 0; i < BOARDS.count; i++) {
    const sway = Math.sin(((t - i * 0.08) * Math.PI * 2) / PENDULUM.period) * BOARDS.sways;
    set(`board-${i}`, { y: Y.hanging - (sag * (BOARDS.count - 1 - i)) / (BOARDS.count - 1), turn: sway });
  }
  const { begun: onDial } = w.beats.hands!;
  set("grate", { y: Y.dial + (onDial === null ? 3.2 : 3.2 * (1 - smooth(0, 0.35, w.time - onDial))) });
}

export function step(w: World<Tower>, dt: number): void {
  const tower = w.own;
  const { hero } = w;
  const before = tower.t;
  tower.t += dt;
  const beat = Math.floor(tower.t) > Math.floor(before);
  if (beat) own(w, Math.floor(tower.t) % 2 ? "tick" : "tock", { x: 0, y: hero.y, z: 0 }, 0.5);

  // Whoever comes, comes on the beat.
  for (const [id, state] of Object.entries(w.beats)) {
    if (state.begun === null || state.done !== null || tower.aligned.has(id)) continue;
    tower.aligned.add(id);
    const late = Math.ceil(tower.t) - tower.t;
    state.queue = state.queue.map((one) => ({ ...one, after: (one.after ?? 0) + late }));
  }

  arrivals(w);
  // The first two stay on this side of the gate, where he can see and reach them.
  if (isOn(w, "cuckoo")) {
    for (const foe of w.foes) {
      const [r, deg] = [Math.hypot(foe.x, foe.z), Math.atan2(foe.x, foe.z) / DEG];
      if (foe.who !== "cuckoo" || foe.mood !== "chase" || deg > STAYS || deg < -170) continue;
      const { x, z } = at(r, Math.min(STAYS, deg + 40 * dt), 0);
      Object.assign(foe, { x, z, side: -1 });
    }
  }
  if (isOn(w, "winder")) {
    for (const foe of w.foes) {
      if (foe.who !== "winder") continue;
      const { mood, own: winder } = foe as Foe<Winder>;
      if (mood === "rest" && winder.phase === "wind") foe.guard = 1;
      else if (foe.guard !== 1) foe.guard = FRESH * clamp((foe.health - 25) / 100, 0.08, 1);
    }
  }
  if (hero.on?.mover === "wheel-c") w.flags.add("on-wheel");

  // As he steps up to the louvre the town's own clock strikes the third quarter.
  if (isOn(w, "quiet") && Math.hypot(hero.x - LOUVRE.x, hero.z - LOUVRE.z) < 1.3) {
    if (tower.gazes === 0) own(w, "town-clock", at(30, WINDOW.deg - 28, Y.hanging + 2), 1);
    tower.gazes += dt;
  }

  // The attic door opens before him.
  const door = w.movers["attic-door"]!.now;
  const wish = HINGE.turn + (w.time > OPENS || w.part > 0 ? 1.75 : 0);
  if (door.turn === HINGE.turn && wish !== door.turn) own(w, "door", door);
  door.turn += clamp(wish - door.turn, -2.6 * dt, 2.6 * dt);

  swings(w, tower);
  gatesOpen(w, tower, dt);
  if (w.part <= 1) littleDoors(w, tower, dt);
  clocks(w, tower, dt);
  chains(w, tower, beat, dt);
  hands(w, tower, dt);
  place(w, tower);
  for (const which of ["ab", "bc"] as const) {
    const ready = (which === "ab"
      ? [0, 0.25, 0.5].every((s) => hasPlate("a", MEET.ab, tower.t + s * 0.2, 6) && hasPlate("b", MEET.ab + 180, tower.t + s, 6))
      : [0, 0.1].every((s) => hasPlate("b", MEET.bc, tower.t + s, 6))) && w.beats.wheel!.begun === null;
    if (ready) w.off.delete(`leap-${which}`);
    else w.off.add(`leap-${which}`);
  }
  if (beat && w.part === 3 && !isDone(w, "wheel")) own(w, "gears", WHEELS.b, 0.8);
}

/** Where else somebody may come up, in the beats in which he may stand anywhere. */
const places = (n: number, middle: Spot, r: number): Spot[] => Array.from({ length: n }, (_, i) => off(middle, (i * 360) / n, r));
const ELSEWHERE: Readonly<Record<string, readonly Spot[]>> = {
  wheel: places(8, WHEELS.c, 4.7), chains: [at(10.5, -396, Y.hanging), at(10.5, -344, Y.hanging)], hands: places(8, at(0, 0, Y.dial), 8), toll: places(12, at(0, 0, Y.dial), 5.5),
};
/** Nobody comes up beside him, and best of all he sees it. */
function arrivals(w: World<Tower>): void {
  const { hero } = w;
  const far = (spot: Spot): number => Math.hypot(spot.x - hero.x, spot.y - hero.y, spot.z - hero.z);
  for (const one of w.beats.cuckoo!.queue) {
    // From another door, when he stands right below this one.
    if (far({ x: one.x, y: one.y!, z: one.z }) > 4.5) continue;
    const door = Array.from({ length: 12 }, (_, hour) => doorAt(hour)).reduce((a, b) => (far(b) > far(a) ? b : a));
    Object.assign(one, { x: door.x, y: door.y - 0.45, z: door.z });
  }
  for (const [id, list] of Object.entries(ELSEWHERE)) {
    if (!isOn(w, id)) continue;
    for (const one of w.beats[id]!.queue) {
      if (one.who === "cuckoo" || (one.who !== "bell" && Math.hypot(one.x - hero.x, one.z - hero.z) > 5)) continue;
      const worth = (spot: Spot): number => {
        const gap = Math.hypot(spot.x - hero.x, spot.z - hero.z);
        return Math.min(gap, 8) + 3 * Math.cos(headingTo(hero, spot) - hero.yaw) - (gap < 4.5 ? 99 : 0);
      };
      const { x, z } = list.reduce((a, b) => (worth(b) > worth(a) ? b : a));
      Object.assign(one, { x, z });
    }
  }
}

/** The pendulum: it strikes whoever is where it goes. A leap does not save him from it: he falls. */
function swings(w: World<Tower>, tower: Tower): void {
  const { hero } = w;
  const was = tower.swing;
  tower.swing = swingAt(tower.t);
  if (was * tower.swing < 0) own(w, "whoosh", bladeAt(0), 0.9);
  const blade: Pose = { ...bladeAt(tower.swing), turn: PENDULUM.deg * DEG };
  const { out, up, thick } = PENDULUM.half;
  const meets = (body: Spot, r: number, tall: number): boolean => {
    const local = into(blade, body);
    return Math.abs(local.x) < thick + r && Math.abs(local.z) < out + r && local.y < up && local.y + tall > -up;
  };
  // Over the gallery it goes through the notch that it has cut, and touches nobody.
  if (tower.swing <= 0) return;
  if (w.won === null && !w.over && hero.safe === 0 && meets(hero, 0.3, 1.7)) {
    own(w, "blade", blade);
    if (hero.leap) {
      // Inwards, where nothing holds him.
      const push = 5;
      const a = headingTo(hero, { x: 0, z: 0 });
      Object.assign(hero, { leap: null, on: null, vy: 1.5, vx: 0, vz: 0, kx: Math.sin(a) * push, kz: Math.cos(a) * push, safe: 0.4 });
    } else hurt(w, BLADE.damage, blade, 6);
  }
  for (const foe of [...w.foes]) {
    const { tune } = FOES[foe.who];
    if (foe.mood === "rise" || (tower.hands.hit.get(foe.id) ?? -9) > tower.t - 1.5 || !meets(foe, tune.radius, tune.tall)) continue;
    tower.hands.hit.set(foe.id, tower.t);
    own(w, "blade", blade);
    strike(w, foe, { points: BLADE.foes, weak: false, by: "shot" }, [Math.sin(blade.turn) * Math.sign(tower.swing - was), 0, Math.cos(blade.turn) * Math.sign(tower.swing - was)]);
  }
}

/** Every gate opens in its own way, as soon as its beat is done. */
function gatesOpen(w: World<Tower>, tower: Tower, dt: number): void {
  const places: Record<GateName, Spot> = { grille: at(STAIR.mid, TURN.grille, Y.attic), case: at(STAIR.mid, TURN.doors, Y.gallery), drawbridge: off(WHEELS.c, MEET.off, 7), hatch: at(14.4, TURN.hatch, Y.hanging) };
  for (const name of Object.keys(GATES) as GateName[]) {
    if (!isDone(w, GATES[name]) || tower.gates[name] >= 1) continue;
    if (tower.gates[name] === 0) own(w, `opens-${name}`, places[name]);
    tower.gates[name] = Math.min(1, tower.gates[name] + dt / 1.1);
  }
  // The second stair comes out of the wall, one flight at each beat.
  if (!isDone(w, "winder")) return;
  tower.treadsFrom ??= Math.ceil(tower.t);
  for (let i = 0; i < TREADS; i++) {
    const out = clamp((tower.t - tower.treadsFrom - i) / 0.35, 0, 1);
    if (out === tower.treads[i]) continue;
    if (tower.treads[i] === 0) own(w, "tread", at(STAIR.mid, TURN.landing + ((TURN.gallery[0] - TURN.landing) * (i + 0.5)) / TREADS, Y.landing + ((Y.gallery - Y.landing) * (i + 0.5)) / TREADS));
    tower.treads[i] = out;
    if (out >= 1) w.off.delete(`tread-${i}`);
  }
  if (isOn(w, "hands") && passes(w.time - w.beats.hands!.begun! - dt, dt, 0.3)) own(w, "grate", at(14.4, TURN.grate, Y.dial), 1.3);
}

/** All twelve doors open together, and only one of them is lived in. */
function littleDoors(w: World<Tower>, tower: Tower, dt: number): void {
  const { doors } = tower;
  for (const foe of w.foes) {
    if (foe.beat !== "cuckoo" || doors.seen.has(foe.id)) continue;
    doors.seen.add(foe.id);
    const gap = (hour: number): number => { const p = doorAt(hour); return Math.hypot(p.x - foe.x, p.y - 0.45 - foe.y, p.z - foe.z); };
    doors.lived = Array.from({ length: 12 }, (_, hour) => hour).reduce((a, b) => (gap(b) < gap(a) ? b : a));
    doors.t = 0;
    own(w, "doors", at(HOUSE.r, HOUSE.deg, HOUSE.y), 1.2);
  }
  if (doors.t === null) return;
  doors.t += dt;
  const wasOpen = doors.open;
  doors.open = smooth(0, 0.18, doors.t) * (1 - smooth(DOORS_STAY, DOORS_STAY + 0.3, doors.t));
  if (doors.open === 0 && wasOpen > 0) {
    own(w, "doors-shut", at(HOUSE.r, HOUSE.deg, HOUSE.y));
    [doors.t, doors.lived] = [null, -1];
  }
}

/** Forty clocks: at every full round of the hand each throws its bird on to the floor, unless it has been shot. */
function clocks(w: World<Tower>, tower: Tower, dt: number): void {
  const { hero } = w;
  if (tower.struck !== null) {
    tower.struck += dt;
    if (tower.struck < LAUNCH.lasts) {
      for (const i of tower.birds) {
        const { patch } = CLOCKS[i]!;
        const under: Zone = { id: 0, by: -1, kind: "bird", ...patch, warn: 0, lasts: 1, damage: LAUNCH.damage, every: null, t: 0, hit: null };
        if (inZone(under, hero, 0.05) && hurt(w, LAUNCH.damage, CLOCKS[i]!, 2)) break;
      }
    }
    if (tower.struck > 1.2) [tower.struck, tower.birds] = [null, []];
  }
  const shut = (one: ClockState): void => {
    if (one.bolt) w.bolts = w.bolts.filter((bolt) => bolt !== one.bolt);
    if (one.zone) w.zones = w.zones.filter((zone) => zone !== one.zone);
    [one.bolt, one.zone] = [null, null];
  };
  if (!isOn(w, "clocks")) {
    if (isDone(w, "clocks")) tower.clocks.forEach(shut);
    return;
  }
  for (const [i, one] of tower.clocks.entries()) {
    if (!one.bolt || w.bolts.includes(one.bolt)) continue;
    one.silent = true;
    shut(one);
    own(w, "silenced", CLOCKS[i]!);
  }
  // It goes on with the beats, eight to a round, and is half round as he comes.
  tower.next ??= Math.ceil(tower.t) + LAUNCH.every / 2;
  const left = tower.next - tower.t;
  tower.round = 1 - (tower.next - ticked(tower.t)) / LAUNCH.every;
  if (passes(-left - dt, dt, -LAUNCH.open)) {
    own(w, "clocks-open", at(12, -327, Y.gallery + 3), 1.2);
    // The nearest first, so that whoever looks for one finds his own.
    const list = CLOCKS.map((clock, i) => ({ clock, i, far: Math.hypot(clock.patch.x - hero.x, clock.patch.z - hero.z) })).sort((a, b) => a.far - b.far);
    for (const { clock, i } of list) {
      const one = tower.clocks[i]!;
      if (one.silent) continue;
      const spot = off(clock, clock.deg + 180, 0.2);
      one.bolt = { id: w.ids++, kind: "clock-bird", by: -1, ...spot, was: { ...spot }, vx: 0, vy: 0, vz: 0, r: 0.26, damage: 0, t: 0, lasts: 99, weight: 0, homes: 0, health: 1, leaves: null, ghost: true, push: 0 };
      one.zone = { id: w.ids++, kind: "clock-bird", by: -1, ...clock.patch, warn: LAUNCH.open + 0.05, lasts: 9, damage: LAUNCH.damage, every: null, t: 0, hit: null };
      w.bolts.push(one.bolt);
      w.zones.push(one.zone);
    }
  }
  if (left > 0) return;
  tower.next += LAUNCH.every;
  tower.birds = tower.clocks.flatMap(({ silent }, i) => (silent ? [] : [i]));
  tower.struck = 0;
  tower.clocks.forEach(shut);
  own(w, "clocks-strike", at(12, -327, Y.gallery + 3), 1.5);
  // Two of the birds are alive and stay out; with the first two strikes only.
  const state = w.beats.clocks!;
  const free = tower.birds.filter((i) => CLOCKS[i]!.row === 1 && Math.hypot(CLOCKS[i]!.x - hero.x, CLOCKS[i]!.z - hero.z) > 4.2);
  for (const [k, one] of state.queue.slice(0, 2).entries()) {
    const clock = CLOCKS[free[Math.floor(((k + 0.5) / 2) * free.length)] ?? 0]!;
    const spot = off(clock, clock.deg + 180, 0.7);
    Object.assign(one, { x: spot.x, y: spot.y - 0.45, z: spot.z, after: 0 });
  }
}

/** The chains of the hanging stair, and the cuckoos that hack at them. One that is hit lets go. */
function chains(w: World<Tower>, tower: Tower, beat: boolean, dt: number): void {
  const { hero } = w;
  if (isOn(w, "chains")) {
    for (const foe of w.foes) {
      if (foe.who !== "cuckoo" || foe.beat !== "chains" || foe.mood !== "rise") continue;
      const i = PERCHES.findIndex((perch) => Math.hypot(perch.x - foe.x, perch.z - foe.z) < 0.6);
      const chain = tower.chains[i];
      if (chain && chain.foe === null) {
        const sure = tower.chains.every(({ foe: other, cut }) => other === null && !cut);
        Object.assign(chain, { foe: foe.id, hacks: sure ? HACKS - 2 : 0, health: foe.health, sure });
      }
    }
  }
  for (const [i, chain] of tower.chains.entries()) {
    if (chain.foe === null || chain.cut || (chain.foe === GONE && !chain.sure)) continue;
    const foe = w.foes.find(({ id }) => id === chain.foe);
    if (foe?.mood === "rise") continue;
    if (chain.foe !== GONE && (!foe || foe.health < chain.health || foe.mood === "stagger" || foe.mood === "flinch")) {
      if (!chain.sure) own(w, "chain-saved", CHAINS[i]!);
      chain.foe = GONE;
      if (!chain.sure) continue;
    }
    if (foe && chain.foe !== GONE) sits(foe, PERCHES[i]!, tower.t, tower.sag);
    if (!beat) continue;
    // What is left of the first one tears by itself.
    chain.hacks++;
    own(w, "chain-hacked", { ...CHAINS[i]!, y: Y.hanging + 2.2 });
    if (chain.hacks < HACKS) continue;
    [chain.cut, chain.foe] = [true, GONE];
    own(w, "chain-cut", { ...CHAINS[i]!, y: Y.hanging + 1 }, 1.5);
  }
  const wish = tower.chains.filter(({ cut }) => cut).length * BOARDS.sinks;
  tower.sag += clamp(wish - tower.sag, -dt, dt * 2.2);
  // What hangs askew lets him slide, towards the abyss.
  if (tower.sag > 0.1 && hero.on?.tag === "board" && hero.dodging === null) {
    const [a, pull] = [headingTo(hero, { x: 0, z: 0 }), tower.sag * 4.2 * dt];
    hero.kx += Math.sin(a) * pull;
    hero.kz += Math.cos(a) * pull;
  }
}
/** It holds on to its chain and hacks: a jerk outwards on every beat. */
function sits(foe: Foe, perch: Pose, t: number, sag: number): void {
  const peck = Math.max(0, 1 - ((t % 1) / 0.25)) * 0.3;
  Object.assign(foe, { x: perch.x + Math.sin(perch.turn) * peck, y: perch.y - sag * 0.5, z: perch.z + Math.cos(perch.turn) * peck, heading: perch.turn, mood: "rest", rests: 1, t: 0, lost: 0, vy: 0 });
}

/** The hands of the dial: they sweep, or, while the Toll is there, stand still and move on once at each of its marks. */
function hands(w: World<Tower>, tower: Tower, dt: number): void {
  const { hero } = w;
  const own_ = tower.hands;
  const [minute, hour] = [w.movers["hand-minute"]!.now, w.movers["hand-hour"]!.now];
  const runs = isOn(w, "hands") && w.time - w.beats.hands!.begun! > 1.4;
  if (runs && own_.run === 0) own(w, "hands-start", at(0, 0, Y.dial));
  own_.run = clamp(own_.run + (runs ? dt / 1.2 : -dt / 0.8), 0, 1);
  own_.warn = isOn(w, "hands") && !runs ? 1 : 0;
  let share = own_.run * (1 + 0.5 * Math.cos(tower.t * Math.PI * 2));
  const bell = w.foes.find(({ who }) => who === "bell");
  if (bell) {
    const { tune, boss } = FOES.bell;
    const marks = boss!.marks.filter((mark) => bell.health <= mark * tune.health).length;
    if (marks > own_.marks && own_.move === null) {
      [own_.marks, own_.move] = [own_.marks + 1, 0];
      own(w, "hands-warn", at(0, 0, Y.dial), 1.3);
    }
  } else if (isDone(w, "toll")) own_.move = null;
  if (own_.move !== null) {
    const was = own_.move;
    own_.move += dt;
    own_.warn = own_.move < HAND.warn ? own_.move / HAND.warn : 0;
    if (passes(was, dt, HAND.warn)) own(w, "hands-start", at(0, 0, Y.dial), 1.3);
    const gone = (t: number): number => smooth(HAND.warn, HAND.warn + HAND.moves, t) * HAND.turns;
    share = (gone(own_.move) - gone(was)) / Math.max(dt, 1e-5) / HAND.minute;
    if (own_.move > HAND.warn + HAND.moves) [own_.move, share] = [null, 0];
  }
  minute.turn += HAND.minute * DEG * share * dt;
  hour.turn += HAND.hour * DEG * share * dt;
  if (share < 0.15) return;
  for (const [name, pose, way] of [["minute", minute, 1], ["hour", hour, -1]] as const) {
    const { long, wide } = HANDS[name];
    const meets = (body: Spot, r: number): boolean => {
      const { x, y, z } = into(pose, body);
      return Math.abs(x) < wide + r && z > 0.7 && z < long + r * 0.5 && y < 0.4 && y > -0.5;
    };
    // It throws whom it meets the way it goes.
    const behind = (body: Spot): Spot => ({ x: body.x - Math.cos(pose.turn) * way, y: body.y + 0.4, z: body.z + Math.sin(pose.turn) * way });
    if (meets(hero, 0.24) && hurt(w, HAND.damage, behind(hero), HAND.push)) own(w, "hand-hit", hero);
    for (const foe of [...w.foes]) {
      const { tune, boss } = FOES[foe.who];
      if (foe.mood === "rise" || (own_.hit.get(foe.id) ?? -9) > tower.t - 2 || !meets(foe, tune.radius)) continue;
      own_.hit.set(foe.id, tower.t);
      own(w, boss ? "bell-struck" : "hand-hit", foe);
      strike(w, foe, { points: boss ? HAND.bell : HAND.foes, weak: false, by: "shot" }, [Math.cos(pose.turn) * way, 0, -Math.sin(pose.turn) * way]);
    }
  }
}

export const movers: Readonly<Record<string, Pose>> = {
  "attic-door": HINGE,
  pendulum: { x: 0, y: 0, z: 0, turn: 0 },
  grille: { x: 0, y: 0, z: 0, turn: 0 },
  "case-outer": { ...at(STAIR.r1, TURN.doors, Y.gallery), turn: TURN.doors * DEG },
  "case-inner": { ...at(STAIR.r0, TURN.doors, Y.gallery), turn: TURN.doors * DEG },
  "wheel-a": { x: WHEELS.a.x, y: Y.gears, z: WHEELS.a.z, turn: 0 },
  "wheel-b": { x: WHEELS.b.x, y: Y.gears, z: WHEELS.b.z, turn: 0 },
  "wheel-c": { x: WHEELS.c.x, y: Y.gears, z: WHEELS.c.z, turn: 0 },
  drawbridge: { x: 0, y: Y.gears, z: 0, turn: 0 },
  ...Object.fromEntries(Array.from({ length: BOARDS.count }, (_, i) => [`board-${i}`, { x: 0, y: Y.hanging, z: 0, turn: 0 }])),
  hatch: { x: 0, y: Y.hanging, z: 0, turn: 0 },
  grate: { x: 0, y: Y.dial + 3.2, z: 0, turn: 0 },
  "hand-minute": { x: 0, y: Y.dial, z: 0, turn: HANDS_AT.minute * DEG },
  "hand-hour": { x: 0, y: Y.dial, z: 0, turn: HANDS_AT.hour * DEG },
};

// ---------- The machine that plays ----------

/** Seconds for which it enjoys the view. */
const GAZE = 3.4;
/** It waits for the pendulum, rides on the rims, and dodges through the hands: all of it from what one sees. */
export function pilot(w: World<Tower>, draft: Orders): Orders {
  const { hero } = w;
  const { t } = w.own;
  const goes = (heading: number | null): Orders => (heading === null ? { ...draft, ahead: 0, right: 0, dodge: false } : { ...draft, ahead: Math.cos(heading - draft.yaw), right: -Math.sin(heading - draft.yaw), dodge: false, aim: false });
  if (hero.leap) return draft;
  // It has nothing left to do, and nobody runs into whatever falls or comes up.
  if (isDone(w, "toll")) return goes(null);
  const rises = w.foes.length > 0 && w.foes.every(({ mood }) => mood === "rise") ? w.foes.find((foe) => foe.who !== "cuckoo" && Math.hypot(foe.x - hero.x, foe.z - hero.z) < 6.5) : undefined;
  if (rises && !hero.on?.mover) {
    const to = headingTo(hero, rises);
    return { ...goes(Math.hypot(rises.x - hero.x, rises.z - hero.z) < 5 ? to + Math.PI : null), yaw: draft.yaw + clamp(turnTo(draft.yaw, to), -0.09, 0.09) };
  }
  // What there is to see, it looks at: down the shaft as it comes out, and out of the louvre.
  const looks = (heading: number, down: number, k: number): Pick<Orders, "yaw" | "pitch"> => ({ yaw: draft.yaw + turnTo(draft.yaw, heading) * k, pitch: draft.pitch + (down - draft.pitch) * k });
  if (isOn(w, "down") && w.s > 3.5) {
    const k = smooth(3.5, 5.5, w.s) * (1 - smooth(S.cuckoo - 1.6, S.cuckoo, w.s));
    const seen = looks(headingTo(hero, at(4, -130, 0)), 0.72, k);
    const to = headingTo(hero, pathAt(w.level, w.s + 2)) - seen.yaw;
    // Nobody runs past that.
    const slow = 1 - 0.75 * k;
    return { ...draft, ...seen, ahead: Math.cos(to) * slow, right: -Math.sin(to) * slow };
  }
  if (isOn(w, "quiet") && w.own.gazes === 0 && w.s > S.window - 5) return goes(headingTo(hero, LOUVRE));
  if (isOn(w, "quiet") && w.own.gazes > 0 && w.own.gazes < GAZE) {
    return { ...draft, ...looks((WINDOW.deg - 28) * DEG, 0.06, smooth(0, 0.7, w.own.gazes) * (1 - smooth(GAZE - 0.6, GAZE, w.own.gazes))), ahead: 0, right: 0 };
  }
  // Where a wide place becomes a stair, it keeps away from the corner.
  const [r, deg] = [Math.hypot(hero.x, hero.z), Math.atan2(hero.x, hero.z) / DEG];
  if (w.foes.length === 0 && r < 9.7 && hero.on && !hero.on.mover && [S.broken - 0.5, S.clocks, S.gears - 1].some((s) => w.s > s - 4 && w.s < s + 0.5)) return goes(headingTo(hero, at(11, deg - 3, 0)));
  if (w.s > S.gap - 3.2 && w.s < S.gap + 0.6 && hero.y < Y.landing + 0.4 && hero.y > Y.landing - 0.4) {
    const edge = at(clamp(Math.hypot(hero.x, hero.z), 10.5, 13.5), TURN.gap[0], Y.landing);
    const far = Math.hypot(edge.x - hero.x, edge.z - hero.z);
    const free = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].every((s) => swingAt(t + s) < 9.2);
    if (far < 1.7) return goes(free ? (TURN.gap[0] - 90) * DEG : far < 1.1 ? (TURN.gap[0] + 90) * DEG : null);
  }
  // While others are still to come it stays in the middle of the place, and not with its nose at the gate.
  const middle = isOn(w, "cuckoo") ? at(11.8, -26, Y.attic) : isOn(w, "clocks") ? at(12.4, -328, Y.gallery) : isOn(w, "chains") ? at(12, -372, Y.hanging) : isOn(w, "hands") || isOn(w, "toll") ? at(6, TURN.foot - 9, Y.dial) : null;
  if (middle && w.foes.length === 0 && w.zones.length === 0) {
    return { ...goes(Math.hypot(middle.x - hero.x, middle.z - hero.z) < 1 ? null : headingTo(hero, middle)), dodge: draft.dodge };
  }
  // On the dial it does not fight with its back to the last gate.
  const gate = at(LAST.mid, TURN.grate, Y.dial);
  if (hero.y < Y.dial + 0.5 && Math.hypot(gate.x - hero.x, gate.z - hero.z) < 4) return { ...goes(headingTo(hero, at(11, TURN.foot - 26, Y.dial))), dodge: draft.dodge };
  const { a, b } = WHEELS;
  if (w.part === 3 && w.s > S.stage - 1.5 && !isOn(w, "wheel") && !isDone(w, "wheel")) {
    const mover = hero.on?.mover;
    if (mover === undefined) {
      const board = off(a, MEET.on, RIDE);
      const lip = off(a, MEET.on, 5.3);
      const ready = [0, 0.2, 0.4, 0.6].every((s) => hasPlate("a", MEET.on, t + s, 9));
      if (Math.hypot(lip.x - hero.x, lip.z - hero.z) > 0.7 && Math.hypot(a.x - hero.x, a.z - hero.z) > 5.2) return goes(headingTo(hero, lip));
      return goes(ready ? headingTo(hero, board) : null);
    }
    const [wheel, which, meet] = mover === "wheel-a" ? [a, "a" as const, MEET.ab] : [b, "b" as const, MEET.bc];
    const from = off(wheel, meet, RIDE);
    const near = Math.hypot(from.x - hero.x, from.z - hero.z);
    if (near < 1.5 && !w.off.has(which === "a" ? "leap-ab" : "leap-bc")) return goes(near < 0.7 ? meet * DEG : headingTo(hero, from));
    // Otherwise it stands on the middle of the plate that carries it, and a little ahead.
    const local = into(w.movers[mover]!.now, hero);
    const deg = Math.atan2(local.x, local.z) / DEG;
    const base = which === "a" ? MEET.ab : MEET.ab + 180;
    const middle = base + Math.round((deg - base) / 90) * 90 + Math.sign(wheel.beat) * 12;
    const wish = off({ x: 0, y: 0, z: 0 }, middle, RIDE);
    const to = Math.atan2(wish.x - local.x, wish.z - local.z) + w.movers[mover]!.now.turn;
    return goes(Math.hypot(wish.x - local.x, wish.z - local.z) < 0.35 ? null : to);
  }
  // What hangs askew is stood on at the wall.
  if (hero.on?.tag === "board" && Math.hypot(hero.x, hero.z) < 8.6 + w.own.sag) return { ...goes(Math.atan2(hero.x, hero.z)), dodge: draft.dodge };
  if (w.part === 5 && hero.dodging === null && hero.dodgeWait === 0 && hero.on) {
    for (const [name, way] of [["hand-minute", 1], ["hand-hour", -1]] as const) {
      const { now, was } = w.movers[name]!;
      const speed = Math.abs(turnTo(was.turn, now.turn)) * 60;
      if (speed < 0.05 || r > (name === "hand-minute" ? HANDS.minute.long : HANDS.hour.long) + 0.2) continue;
      const gap = turnTo(now.turn, Math.atan2(hero.x, hero.z)) * way * r - 0.5;
      // Now and then it sees them too late, as one does.
      if (gap < 0 || gap / (speed * r) > 0.11 || Math.floor(w.own.t / 3) % 5 === 0) continue;
      const against = [-Math.cos(now.turn) * way, Math.sin(now.turn) * way] as const;
      const right = (-Math.cos(draft.yaw) * against[0] + Math.sin(draft.yaw) * against[1]);
      const back = -Math.sin(draft.yaw) * against[0] - Math.cos(draft.yaw) * against[1];
      return { ...draft, dodge: true, ahead: 0, right: back > Math.abs(right) ? 0 : Math.sign(right) };
    }
  }
  return draft;
}

/** Where he leaps; those between the wheels are there only while both rims are. */
export const LEAPS = [
  { from: at(12, TURN.gap[0] - 0.4, Y.landing), to: at(12, TURN.gap[1] - 4, Y.landing), wide: 3, lasts: 0.72 },
  { id: "leap-ab", from: off(WHEELS.a, MEET.ab, RIDE), to: off(WHEELS.b, MEET.ab + 180, 3.3), wide: 1, lasts: 0.45, high: 0.5 },
  { id: "leap-bc", from: off(WHEELS.b, MEET.bc, RIDE), to: off(WHEELS.c, MEET.bc + 180, 4.6), wide: 1, lasts: 0.5, high: 0.5 },
];
