import { deal } from "../blows";
import { aimed, hangs, isDone, isOn, type Mark, mark, own, takesDown, tug, walks } from "./shuttered-marks";
import { create as createOne, glideAt, type NightOne, pilot as pilotOne, step as stepOne, strays } from "./shuttered-night-1-rules";
import { create as createTwo, isDim, isWrong, type NightTwo, pilot as pilotTwo, step as stepTwo, WRONG } from "./shuttered-night-2-rules";
import { create as createThree, isCold, isHushed, type NightThree, pilot as pilotThree, step as stepThree } from "./shuttered-night-3-rules";
import { S } from "./shuttered-way";
import { BROKEN, isBetween, kindOf, tuneOf } from "../bars";
import { type BossOwn, press } from "../boss";
import { BREATH, breathOf, DARK, draughtAt, isInhale, lampsAt, SOOT } from "../breath";
import { BREAKS } from "../foes/sleeper";
import { isAloft } from "../hits";
import { bring } from "../play";
import { alongPath, clamp, drawIn, flatGap, type Foe, headingTo, inZone, isClear, layZone, type Orders, passes, pathAt, smooth, type Spot, STEP, type World, type Zone } from "../world";
import { ASH, DAMPERS, FLUES, HOODS, LIFT, SCREENS, SEAL, SHAFT, WEIGHTS, Y } from "./shuttered-plan";

/** What only the Shuttered House does. It breathes (`breath.ts`), and all that moves, hurts or helps in it goes by that breath. */

export interface FlueState extends Mark {
  /** How far its damper is open, 0 to 1, and the seconds of the dream at which it falls shut. */
  open: number;
  until: number;
  /** Whom it has already had in this inhale. */
  had: Set<number>;
}
export interface House {
  /** Lamplight, 0 to 1, where the house itself puts it out. */
  lamps: number;
  dark: boolean;
  weights: Mark[];
  flues: FlueState[];
  /** How many times a flue has taken hold of somebody, and how many more nurses were sent for. */
  fed: number;
  sent: number;
  /** Layers of the nailed cloth, and the bar behind them, in the order in which they go. */
  seal: Mark[];
  dampers: FlueState[];
  /** Seconds the lift has been going, or null. */
  lift: number | null;
  /** Seconds since the bed went through the grate, or null. */
  grate: number | null;
  /** The soot of this breath, by its place in `ASH`. */
  ash: (Zone | null)[];
  /** Whether the mid-fight escorts have already been called in each boss phase. */
  escortBed: boolean;
  escortUnder: boolean;
  /** What only the first night does. */
  one: NightOne;
  /** And what only the second does. */
  two: NightTwo;
  /** And what only the third. */
  three: NightThree;
  /** Seconds for which each nightmare has not seen him. */
  lost: Map<number, number>;
  /** Only for the machine that plays: where it last got ahead, and which way it is trying to get round what holds it up. */
  held: { x: number; z: number; since: number; until: number; turn: number };
}

export const FLUE = { breaths: 2, reach: 13, foes: 5.2, hero: 1.8, bites: 1.6, damage: 52, boss: 130, far: 18 } as const;
const ASHES = { him: 16, them: 44, push: 5.5 } as const;
/** What the marks stand: shots of the revolver are 10 to 12 points. */
const STANDS = { weight: 20, damper: 10, cloth: 12, bar: 20 } as const;
export const FEEDS = 4;
/** How much faster certain foes are while they cannot be seen. */
const UNSEEN = 0.25;
const SEALS = 7;
/** The share of a shot that nightmares feel, from which metre of the way on. */
const TIERS = [[0, 1], [S.ward, 0.87], [S.flue, 0.82], [S.yard, 0.85]] as const;
const tierAt = (s: number): number => [...TIERS].reverse().find(([from]) => s >= from)![1];
/** Where the soot comes down: between which metres of the way. */
const WHERE = { ward: [S.lamps - 6, S.nursery], rim: [S.flue, S.linen], yard: [S.yard, Infinity] } as const;
const isIn = (w: World, where: keyof typeof WHERE): boolean => w.s >= WHERE[where][0] && w.s < WHERE[where][1];

const flue = (): FlueState => ({ ...mark(), open: 0, until: -1, had: new Set() });

export function create(w: World): House {
  const house: House = {
    lamps: 1, dark: false, weights: WEIGHTS.map(mark), flues: FLUES.map(flue), fed: 0, sent: 0, seal: Array.from({ length: SEALS }, mark), dampers: DAMPERS.map(flue),
    lift: isDone(w, "shaft-descent") ? LIFT.seconds : null, grate: isDone(w, "kept-bed") ? 99 : null, ash: ASH.map(() => null),
    escortBed: false, escortUnder: false, one: createOne(w), two: createTwo(w), three: createThree(w), lost: new Map(),
    held: { ...w.hero, since: w.time, until: 0, turn: 1.9 },
  };
  if (isDone(w, "shaft-descent")) w.movers.lift!.now.y = Y.court;
  if (isDone(w, "sliding-screens")) for (const one of house.weights) one.gone = 99;
  if (isDone(w, "mourning-threshold")) for (const one of house.seal) one.gone = 99;
  w.own = house;
  for (const mover of Object.values(w.movers)) mover.was = { ...mover.now };
  return house;
}


/** Whoever runs back a long way in a fight, round a corner, is found again on the path; or neither he nor what hunts him knows the way.
 *  The house lies in storeys: on another one than the path, he may have come back up a whole part, and is looked for that far behind. */
const FINDS = { off: 5, around: 45, nearer: 0.5, storey: 3, back: 170 } as const;
function finds(w: World): void {
  const { hero, level } = w;
  // His last rooms lie close below the bars from which he has seen them: there the path itself is enough.
  if (w.s >= S.yard || hero.leap || Math.floor(w.time * 4) === Math.floor((w.time - STEP) * 4)) return;
  const awayFrom = (s: number): number => {
    const spot = pathAt(level, s);
    return Math.hypot(flatGap(spot, hero), spot.y - hero.y);
  };
  const off = awayFrom(w.s);
  if (off < FINDS.off) return;
  const isElsewhere = hero.on !== null && Math.abs(pathAt(level, w.s).y - hero.y) > FINDS.storey;
  const s = isElsewhere ? alongPath(level, hero, w.s - FINDS.back / 2 + FINDS.around / 2, (FINDS.back + FINDS.around) / 2) : alongPath(level, hero, w.s, FINDS.around);
  if (awayFrom(s) < off * (isElsewhere ? 1 : FINDS.nearer)) w.s = s;
}

export function step(w: World<House>, dt: number): void {
  finds(w);
  const house = w.own;
  const t = breathOf(w);
  const quiet = isHushed(w);
  if (!quiet && passes(t - dt, dt, dt)) own(w, "inhale", { x: 0, y: w.hero.y, z: SHAFT.z }, 0.8);
  if (!quiet && passes(t - dt, dt, BREATH.inhale + BREATH.hold)) own(w, "exhale", { x: 0, y: w.hero.y, z: SHAFT.z }, 0.8);

  const wrong = isWrong(w);
  const dims = w.won === null && (wrong || isDim(w) || (w.s >= S.linen && w.s < S.yard && w.beats["shaft-descent"]!.begun !== null) || (isIn(w, "rim") && w.s < S.foundry && w.hero.y <= Y.chapel + 1 && w.hero.z >= 62));
  // In the wrong ward the same happens so much earlier: as the house draws in.
  const early = wrong ? DARK.from - WRONG.from : 0;
  const at = (t + early) % BREATH.every;
  const darkEnd = DARK.from + 1.6;
  house.dark = dims && at >= DARK.from && at < darkEnd;
  house.lamps = dims ? (house.dark ? 0 : at >= darkEnd && at < darkEnd + 0.35 ? smooth(darkEnd, darkEnd + 0.35, at) : lampsAt(at)) : isCold(w) ? 0.4 : 1;
  if (dims && passes(at - dt, dt, DARK.from - DARK.warns)) own(w, "gutters", w.hero, 0.8);
  if (dims && passes(at - dt, dt, DARK.from)) own(w, "lamps-out", w.hero, 0.8);

  const tier = tierAt(w.s);
  for (const foe of w.foes) {
    // The first Doorway comes alone, and has to stand until somebody has come through it.
    if (foe.who !== "sleeper") foe.guard ??= foe.beat === "eighth-door" ? 0.75 : tier;
    if (house.dark && (foe.who === "warder" || foe.who === "clacker" || foe.who === "stitcher") && foe.mood === "chase" && foe.pace.ahead > 0.5) tug(foe, foe.heading, tuneOf(foe).speed * UNSEEN);
  }
  screens(w, t);
  soot(w, house, t, dt);
  weights(w, house, dt);
  flues(w, house, dt);
  lifts(w, house, dt);
  seal(w, house, dt);
  courtyard(w, house, dt);
  stepOne(w, house.one, dt);
  stepTwo(w, house.two, dt);
  stepThree(w, house.three, dt);
  strays(w, house.lost);
}

/** The screens glide with the draught: over on the inhale, and back on the exhale. */
function screens(w: World<House>, t: number): void {
  SCREENS.at.forEach((x, i) => Object.assign(w.movers[`screen-${i}`]!.now, { x: x + SCREENS.glide * glideAt(t) * (i % 2 ? -1 : 1) }));
}

/** Beside a lamp under glass (static hoods or lift corner lamps) no soot comes down. */
function isHooded(w: World<House>, at: Spot): boolean {
  if (HOODS.some((hood) => Math.abs(hood.y - at.y) < 1.2 && flatGap(hood, at) < 2.1)) return true;
  const lift = w.movers.lift!.now;
  return (
    (Math.abs(lift.y - at.y) < 1.2 && flatGap({ x: lift.x - 5, z: lift.z - 4.8 }, at) < 2.1) ||
    (Math.abs(lift.y - at.y) < 1.2 && flatGap({ x: lift.x + 5, z: lift.z - 4.8 }, at) < 2.1)
  );
}
function soot(w: World<House>, house: House, t: number, dt: number): void {
  const bed = w.foes.find(({ who }) => who === "sleeper") as Foe<BossOwn> | undefined;
  const phase2 = isOn(w, "kept-bed") && w.meet === null && bed !== undefined && !isBetween(bed) && bed.own.form === 0 && bed.health <= 1650 * 0.5;
  ASH.forEach((one, i) => {
    if (!isIn(w, one.where) || w.won !== null || (one.phase2 && !phase2)) return void (house.ash[i] = null);
    const from = SOOT.from - SOOT.warns;
    if (passes(t - dt, dt, from)) house.ash[i] = layZone(w, null, one, { kind: "house-soot", hw: one.hw, hd: one.hd, warn: SOOT.warns, lasts: SOOT.lasts, damage: ASHES.him, tall: 2.4 });
    const zone = house.ash[i];
    if (!zone) return;
    if (zone.hit === null) zone.damage = isHooded(w, w.hero) ? 0 : ASHES.him;
    // It blows towards the shaft (or across X for phase-2 Courtyard strips).
    if (zone.hit !== null && zone.hit < 0.1) {
      if (one.phase2) w.hero.kx = one.to * ASHES.push;
      else w.hero.kz = one.to * ASHES.push;
    }
    if (!passes(t - dt, dt, SOOT.from + 0.15)) return;
    own(w, "soot", one, 0.7);
    for (const foe of [...w.foes]) if (!isAloft(foe) && inZone(zone, foe, 0.2)) deal(w, foe, "trap", { points: ASHES.them, way: one.phase2 ? [one.to, 0, 0] : [0, 0, one.to], push: 1.4 });
  });
}

function weights(w: World<House>, house: House, dt: number): void {
  if (isDone(w, "sliding-screens")) return void house.weights.forEach((one) => one.gone !== null && (one.gone += dt));
  if (!isOn(w, "sliding-screens")) return;
  house.weights.forEach((one, i) => hangs(w, one, WEIGHTS[i]!, "transom-weight", STANDS.weight, 0.3, dt));
  if (house.weights.every(({ gone }) => gone !== null && gone > 0.4) && !w.beats["sliding-screens"]!.queue.length && !w.foes.length) w.flags.add("transoms-latched");
}

/** One flue: shot open, it takes whoever stands near its mouth with the next two inhales. The answer lists whom it bites now. */
function draws(w: World<House>, state: FlueState, dt: number): boolean {
  const open = state.gone !== null && w.dream < state.until;
  state.open = clamp(state.open + (open ? 3 : -1.5) * dt, 0, 1);
  if (!isInhale(w)) state.had.clear();
  return open && isInhale(w) && draughtAt(breathOf(w)) > 0.2;
}
const opens = (w: World<House>, state: FlueState): void => void (state.until = (Math.floor(w.dream / BREATH.every) + FLUE.breaths + (isInhale(w) ? 0 : 1)) * BREATH.every - 0.05);
function flues(w: World<House>, house: House, dt: number): void {
  if (!isOn(w, "great-flues")) {
    if (isDone(w, "great-flues")) {
      takesDown(w, house.flues);
      for (const one of house.flues) draws(w, one, dt);
    }
    return;
  }
  house.flues.forEach((state, i) => {
    const { mouth, wheel } = FLUES[i]!;
    if (hangs(w, state, wheel, "damper-wheel", STANDS.damper, 0.34, dt)) opens(w, state);
    if (draws(w, state, dt)) {
      if (flatGap(w.hero, mouth) < 6) drawIn(w, mouth, FLUE.hero);
      for (const foe of [...w.foes]) {
        const far = flatGap(foe, mouth);
        if (isAloft(foe) || far > FLUE.reach || state.had.has(foe.id) || Math.abs(foe.y - mouth.y) > 2.5) continue;
        if (far > FLUE.bites) tug(foe, headingTo(foe, mouth), FLUE.foes);
        else {
          state.had.add(foe.id);
          house.fed++;
          own(w, "flue-bites", mouth);
          deal(w, foe, "ram", { points: FLUE.damage, way: [-1, 0, 0], push: 1.5, breaks: true });
        }
      }
    } else if (state.gone !== null && w.dream > state.until + 0.5) state.gone = null; // Its wheel turns back, and can be shot again.
  });
  // The house does not let him go before it has fed; it sends for reinforcements up to 3 times so the beat cannot deadlock.
  const { begun, queue } = w.beats["great-flues"]!;
  if (house.fed < FEEDS && !queue.length && !w.foes.length && w.time - begun! > 8) {
    if (house.sent >= 3) house.fed = FEEDS;
    else {
      house.sent++;
      const who = house.sent % 2 ? "warder" : "sootling";
      bring(w, { who, x: 34, y: Y.foundry, z: w.hero.z > 34 ? 22 : 46 }, "great-flues");
    }
  }
  if (house.fed >= FEEDS && !w.foes.length && !queue.length) w.flags.add("flues-fed-4");
}

function lifts(w: World<House>, house: House, dt: number): void {
  const lift = w.movers.lift!.now;
  if (house.lift === null) {
    if (!isOn(w, "shaft-descent") || w.hero.on?.mover !== "lift" || w.hero.z <= 20.8) return;
    house.lift = 0;
    w.off.delete("lift-gate");
    own(w, "lift-goes", lift);
  }
  const before = house.lift;
  house.lift += dt;
  if (Math.floor(before / 1.5) !== Math.floor(house.lift / 1.5) && house.lift < LIFT.seconds) own(w, "chains", { ...lift, y: lift.y + 3 }, 0.6);
  // It descends smoothly from the waiting landing down to the Great Courtyard.
  lift.y = Y.well + (Y.court - Y.well) * smooth(0, LIFT.seconds, house.lift);
  if (passes(before, dt, LIFT.seconds)) {
    own(w, "lift-lands", lift);
    for (const foe of [...w.foes]) if (foe.beat === "shaft-descent") deal(w, foe, "ram", { points: 35, way: [0, 0, 1], push: 2 });
    w.flags.add("lift-down");
  }
}

function seal(w: World<House>, house: House, dt: number): void {
  if (isDone(w, "mourning-threshold")) return void house.seal.forEach((one) => one.gone !== null && (one.gone += dt));
  if (!isOn(w, "mourning-threshold")) return;
  // Six layers of nailed cloth, and the iron bar last.
  const next = house.seal.findIndex(({ gone }) => gone === null);
  house.seal.forEach((one, i) => {
    if (i > next && next >= 0) return;
    const isCloth = i < 6;
    const at = { x: isCloth ? ((i % 3) - 1) * 2.4 : 0, y: SEAL.y + (i % 2) * 0.3, z: SEAL.z };
    if (hangs(w, one, at, isCloth ? "nailed-cloth" : "seal-bar", isCloth ? STANDS.cloth : STANDS.bar, isCloth ? 0.55 : 0.34, dt)) {
      if (isCloth) for (const foe of w.foes) if (foe.z > 28) deal(w, foe, "rupture", { points: 6, way: [0, 0, -1], push: 3 });
    }
  });
  if (house.seal.every(({ gone }) => gone !== null && gone > 0.35) && !w.foes.length && !w.beats["mourning-threshold"]!.queue.length) w.flags.add("seal-cut");
}

/** The six dampers of the courtyard and the mid-fight escorts for both boss phases. */
function courtyard(w: World<House>, house: House, dt: number): void {
  const fights = isOn(w, "kept-bed") && w.meet === null;
  const bed = w.foes.find(({ who }) => who === "sleeper") as Foe<BossOwn> | undefined;
  house.dampers.forEach((state, i) => {
    const { mouth, wheel } = DAMPERS[i]!;
    if (!fights || !bed || isBetween(bed)) return void draws(w, state, dt);
    if (hangs(w, state, wheel, "damper-wheel", STANDS.damper, 0.34, dt)) state.until = (Math.floor(w.dream / BREATH.every) + (isInhale(w) ? 1 : 2)) * BREATH.every - 0.05;
    if (!draws(w, state, dt) || state.had.size || bed.mood === "rise" || bed.mood === "stagger" || flatGap(bed, mouth) > FLUE.far) return;
    state.had.add(bed.id);
    state.until = w.dream + 0.8;
    own(w, "flue-bites", mouth);
    press(w, bed, FLUE.boss);
  });
  if (fights && !house.escortBed && bed && !isBetween(bed) && bed.own.form === 0 && bed.health <= 1650 * 0.5) {
    house.escortBed = true;
    bring(w, { who: "mourner", x: -12, y: Y.court, z: 26 }, "kept-bed");
    bring(w, { who: "warder", x: 12, y: Y.court, z: 26 }, "kept-bed");
  }
  if (w.flags.has(BROKEN) && house.grate === null && bed && isBetween(bed) && bed.t >= BREAKS.crashes) {
    house.grate = 0;
    w.off.add("grate");
    w.off.delete("kerb");
    w.foes = w.foes.filter((foe) => foe.who === "sleeper");
  }
  if (isOn(w, "what-slept-under") && w.meet === null && !house.escortUnder && bed && !isBetween(bed) && bed.own.form === 1 && bed.health <= 1550 * 0.5) {
    house.escortUnder = true;
    bring(w, { who: "eyewall", x: -14, y: Y.cistern, z: 72 }, "what-slept-under");
    bring(w, { who: "tallow", x: 14, y: Y.cistern, z: 72 }, "what-slept-under");
  }
  if (house.grate !== null) house.grate += dt;
}

// ---------- How the machine goes about it ----------

/** The machine walks straight at things. Pressed against a wardrobe it steps aside, as a person does without thinking. */
export function pilot(w: World<House>, draft: Orders): Orders {
  const { hero, own: { held } } = w;
  const orders = plays(w, draft);
  if (w.time >= held.until && (Math.hypot(orders.ahead, orders.right) < 0.3 || !hero.on || flatGap(held, hero) > 0.8)) Object.assign(held, { x: hero.x, z: hero.z, since: w.time });
  if (w.time - held.since > 5) Object.assign(held, { x: hero.x, z: hero.z, since: w.time, until: w.time + 1.2 + (w.time % 1.7), turn: -held.turn });
  if (w.time >= held.until) return orders;
  const [c, s] = [Math.cos(held.turn), Math.sin(held.turn)];
  return { ...orders, ahead: orders.ahead * c - orders.right * s, right: orders.ahead * s + orders.right * c };
}
function plays(w: World<House>, draft: Orders): Orders {
  const { hero, own: house } = w;
  if (w.meet || w.pendingChoices) return draft;
  const own_ = pilotOne(w, house.one, draft);
  if (own_) return own_;
  const second = pilotTwo(w, house.two, draft);
  if (second) return second;
  const third = pilotThree(w, house.three, draft);
  if (third) return third;
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  const close = w.foes.some((foe) => !isAloft(foe) && flatGap(foe, hero) < 4 && kindOf(foe).tune.health > 0);
  /** It shoots at a mark that it can see, or goes where it will see it. */
  const goes = (at: Spot, from: { x: number; z: number }): Orders => (close ? draft : flatGap(at, hero) < 11 && isClear(w, breast, [at.x, at.y, at.z]) ? aimed(w, draft, at) : walks(w, draft, from));
  if (isOn(w, "sliding-screens")) {
    const i = house.weights.findIndex(({ bolt }) => bolt !== null);
    if (i >= 0 && w.foes.length < 3) return goes(WEIGHTS[i]!, { x: WEIGHTS[i]!.x, z: 59.0 });
  }
  if (isOn(w, "great-flues")) {
    const { x } = hero;
    const i = [...house.flues.keys()].filter((k) => house.flues[k]!.bolt !== null).sort((a, b) => flatGap(FLUES[a]!.wheel, hero) - flatGap(FLUES[b]!.wheel, hero))[0];
    // Near enough to hit the wheel, or it waits for whoever has caught on the ingots.
    if (i !== undefined && w.foes.length && !house.flues.some(({ open }) => open > 0)) return goes(FLUES[i]!.wheel, { x: clamp(x, 31.5, 36), z: FLUES[i]!.wheel.z });
    if (!w.foes.length) return walks(w, draft, { x: 32, z: 34 });
  }
  if (isOn(w, "mourning-threshold")) {
    const one = w.bolts.find(({ kind }) => kind === "nailed-cloth" || kind === "seal-bar");
    // What has flown over the cloth and waits behind it keeps nobody from cutting it down.
    if (one && !w.foes.some((foe) => !isAloft(foe) && isClear(w, breast, [foe.x, foe.y + 1, foe.z]))) return goes(one, { x: 0, z: 29 });
  }
  if (isOn(w, "kept-bed") && isInhale(w) && breathOf(w) < 2.5 && !close) {
    const i = [...house.dampers.keys()].find((k) => house.dampers[k]!.bolt !== null && flatGap(DAMPERS[k]!.wheel, hero) < 12 && isClear(w, breast, [DAMPERS[k]!.wheel.x - DAMPERS[k]!.side * 0.4, DAMPERS[k]!.wheel.y, DAMPERS[k]!.wheel.z]));
    // Not every time: nobody minds the walls all the while.
    if (i !== undefined && Math.floor(w.dream / BREATH.every) % 2 === 1) return aimed(w, draft, DAMPERS[i]!.wheel);
  }
  // Over the ledge it runs, but not through what is about to come out of the flues.
  if (isOn(w, "ash-ledge") && !w.foes.some((foe) => !isAloft(foe) && flatGap(foe, hero) < 9)) {
    const t = breathOf(w);
    const next = ASH.find((one) => one.where === "rim" && one.x - one.hw - 0.4 > hero.x && one.x - one.hw - hero.x < 4.5);
    if (t > SOOT.from - SOOT.warns - 0.9 && t < SOOT.from + SOOT.lasts && next && hero.on) return walks(w, draft, { x: hero.x, z: hero.z });
    return walks(w, draft, pathAt(w.level, w.s + 2.4));
  }
  // The spillway begins on the near side of the pit: from behind it he goes round.
  if (isOn(w, "grate-collapse") && hero.on?.tag !== "chute" && hero.y > Y.court - 0.2 && (hero.z > 36 || Math.abs(hero.x) > 1.8)) {
    const side = hero.x < 0 ? -1 : 1;
    return walks(w, draft, hero.z < 35.6 ? { x: 0, z: 35.2 } : Math.abs(hero.x) < 3.4 ? { x: side * 4.6, z: hero.z } : { x: side * 4.6, z: 34.4 });
  }
  if (isOn(w, "grate-collapse") || (isOn(w, "shaft-descent") && house.lift === null)) return w.foes.some((foe) => !isAloft(foe)) ? draft : walks(w, draft, pathAt(w.level, w.s + 2));
  return draft;
}
