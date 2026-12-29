import { meeting, second } from "../meets/train";
import type { Foe, Level, Pose } from "../world";
import { BEATS, GIFTS, LATER, LEAPS, PARTS } from "./train-beats";
import { FLOORS, WALLS } from "./train-cars";
import { bridges, crane, CRANE_FLOORS, CRANE_WALLS, craneAt, lowers, masts, shafts, valves } from "./train-crane";
import { FIRE_FLOORS, FIRE_WALLS, rolls, smoke, wheels } from "./train-fire";
import { AWAY, jump, keepsSteady, own, RUN, running, type Slide, type Train, type TrainOwn, wasDone } from "./train-kit";
import { COFFINS, CRANE, LEANS, PATH, VALVES, WHEELS } from "./train-line";
import { comesNear } from "./train-near";
import { pilot } from "./train-pilot";
import { BOARDS, HATCHES, LANES, PLATFORM, ROOF, SLIDES } from "./train-plan";
import { curve, duels, fallsAway, hatches, holdsPin, opens, rollOut, signals, sways, sweep, tunnel } from "./train-run";
import { coffinAt, coffins, cord, crossings, CURTAINS, curtains, mailHook, TWIN_FLOORS, TWIN_WALLS } from "./train-twin";

/**
 * The night train. It stands still, and the world runs past it: the platform slides back, signal arms come from in front,
 * tables slide in a curve, the goods wagon goes over the side, and a dark twin comes up beside it. Where everything is, say
 * `train-plan.ts` and `train-line.ts`; what happens, `train-beats.ts`; how, `train-run.ts`, `train-twin.ts`, `train-fire.ts` and
 * `train-crane.ts`.
 */
export { RUN, type TrainOwn } from "./train-kit";

const movers: Record<string, Pose> = {
  platform: { x: 0, y: 0, z: 0, turn: 0 }, "brake van": { x: 0, y: 0, z: 0, turn: 0 }, "goods wagon": { x: 0, y: 0, z: 0, turn: 0 }, crane: craneAt(CRANE.begins),
  ...Object.fromEntries(LANES.flatMap(({ name }) => [`arm ${name} 0`, `arm ${name} 1`, `high arm ${name}`]).map((name) => [name, { x: 0, y: AWAY, z: 0, turn: 0 }])),
  ...Object.fromEntries(SLIDES.rows.map(({ name, z }) => [name, { x: SLIDES.out, y: 0, z, turn: 0 }])),
  ...Object.fromEntries(COFFINS.rows.map((_, i) => [`coffin ${i}`, { ...coffinAt(i, 1), turn: 0 }])),
  ...Object.fromEntries(LEANS.lanes.map((z, i) => [`cask ${i}`, { x: -8.6, y: 0.6, z, turn: 0 }])),
};

export const train: Level<TrainOwn> = {
  name: "train",
  title: "The Night Train",
  about: "Sayed's nightmare express never stops. Fight your way forward through the dark cars and face whoever drives it.",
  parts: PARTS,
  path: PATH,
  floors: [...FLOORS, ...TWIN_FLOORS, ...FIRE_FLOORS, ...CRANE_FLOORS],
  walls: [...WALLS, ...TWIN_WALLS, ...FIRE_WALLS, ...CRANE_WALLS],
  movers,
  // The way over the gap to the tanks lies on the jib, once the crane has come round.
  rides: { crane: [{ x: CRANE.x + (CRANE.jib.from + CRANE.jib.to) / 2, y: CRANE.y - CRANE.jib.drop / 2, z: CRANE.z }] },
  off: ["gap", "over", "back", "fire", "stairs door", "burnt", "landing", "roof ramp", "rear", "front", "jib", ...HATCHES.map((_, i) => `lid ${i}`)],
  leaps: LEAPS,
  gifts: GIFTS,
  meeting,
  second,
  beats: BEATS,
  rules: {
    create(w) {
      const later = w.part > 0;
      const past = (id: string): boolean => w.beats[id]!.begun !== null;
      if (later) {
        for (let i = 0; i < PLATFORM.count; i++) w.off.add(`slab ${i}`);
        jump(w, "platform", { y: AWAY });
      }
      const fallen = past("uncoupled");
      if (fallen) for (let i = 0; i < BOARDS.count; i++) w.off.add(`board ${i}`);
      if (past("station")) jump(w, "goods wagon", { y: AWAY });
      if (past("turntable")) jump(w, "crane", { turn: CRANE.ends });
      if (!past("samedoor")) w.taken.add(LATER.van);
      if (!wasDone(w, "headporter")) w.taken.add(LATER.landing);
      const slide = (first: number): Slide => ({ side: 1, t: -first, hit: [] });
      return {
        speed: later ? RUN.full : RUN.first, rolled: 0, dark: 0, lean: 0, arms: [], next: 0.2, signals: 0, lids: HATCHES.map(() => 0), lined: false, lands: false, opens: null, gust: null,
        cracked: later ? PLATFORM.count : 0, gone: later ? PLATFORM.count : 0, ahead: { cracked: 0, gone: 0 }, boards: fallen ? { cracked: BOARDS.count, gone: BOARDS.count, t: 0 } : { cracked: 0, gone: 0, t: 0 }, side: 1, curved: 0, swings: 0, crushed: [], clocks: {},
        mast: 9, brake: null, ambers: {}, hook: 0, curtains: Array<number>(CURTAINS).fill(0), coffins: slide(COFFINS.first), casks: { ...slide(LEANS.first), lanes: [] }, shafts: HATCHES.map(() => null),
        wheels: { x: 0, y: WHEELS.y, since: null }, bridge: null, smoke: [], valves: VALVES.at.map(() => null),
        twin: { rear: { came: past("robbed") ? 99 : null, went: past("gap") ? 99 : null }, front: { came: past("firetrain") ? 99 : null, went: past("stoker") ? 99 : null } },
      };
    },
    step(w, dt) {
      w.own.rolled += w.own.speed * dt;
      for (const { id, part } of w.level.beats) if (part >= w.part - 1 && w.beats[id]!.begun !== null && (id in w.own.clocks || w.beats[id]!.done === null)) w.own.clocks[id] = (w.own.clocks[id] ?? 0) + dt;
      rollOut(w, dt);
      tunnel(w, dt);
      signals(w, dt);
      sweep(w, dt);
      duels(w);
      hatches(w, dt);
      sways(w);
      curve(w, dt);
      fallsAway(w, dt);
      holdsPin(w, dt);
      opens(w, dt);
      comesAndGoes(w, dt);
      crossings(w);
      mailHook(w);
      curtains(w, dt);
      cord(w, dt);
      coffins(w, dt);
      shafts(w, dt);
      lowers(w);
      smoke(w, dt);
      wheels(w, dt);
      rolls(w, dt);
      bridges(w, dt);
      crane(w, dt);
      masts(w);
      valves(w, dt);
      comesNear(w);
      keepsSteady(w);
      // Up on the roofs the wind stands against whoever goes forward.
      const isUp = ["arms", "hatches", "gap"].some((id) => running(w, id) !== null);
      if (isUp && w.hero.y > ROOF - 0.6 && w.hero.vz > 0.4) w.hero.slowed = Math.min(w.hero.slowed, RUN.wind);
    },
  },
  pilot,
};

/** The dark train comes up twice and lets go twice; the station is over after its time; and what was not there at first is there later. */
function comesAndGoes(w: Train, dt: number): void {
  const { twin } = w.own;
  for (const [half, comes, goes] of [[twin.rear, "robbed", "gap"], [twin.front, "firetrain", "stoker"]] as const) {
    if (half.came !== null) half.came += dt;
    else if (w.beats[comes]!.begun !== null) {
      half.came = 0;
      own(w, "other train", { x: -12, y: 2, z: w.hero.z - 12 }, 1.6);
    }
    if (half.went !== null) half.went += dt;
    else if (w.beats[goes]!.begun !== null) half.went = 0;
  }
  const station = running(w, "station");
  if (station !== null && station > RUN.station.lasts) w.flags.add("station-past");
  const { clocks } = w.own;
  if ((clocks.samedoor ?? 1) <= dt) w.taken.delete(LATER.van);
  if ((clocks.stairsgone ?? 1) <= dt) w.taken.delete(LATER.landing);
  // The deeper he is in the train the more they stand; a Porter alone more than one among others, and the Head Porter more than any.
  const { from, then, stoker } = RUN.deeper;
  for (const foe of w.foes as Foe[]) foe.guard = foe.who === "stoker" ? stoker : foe.who === "porter" ? (RUN.guards[foe.beat] ?? 1) : w.part >= then[0] ? then[1] : w.part >= from[0] ? from[1] : 1;
}
