import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/banisher";
import { castRay, footing } from "../../../src/levels/ground";
import { CHARGE, type CockOwn, HELD, weathercock, WHIRL } from "../../../src/levels/foes/weathercock";
import { ahead, chance, floorAt, type Foe, smooth, type Spot, type World } from "../../../src/levels/world";
import type { Rgb } from "../../../src/ui/campaign/town/mesh";
import type { Creature } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects, Quick } from "../things";
import { STRIDES } from "./weathercock-acts";
import { AMBER, EMBER, IRON_CHIP, RUST_CHIP, SPARK } from "./weathercock-shape";

/** Creaks of a dry hinge, a clank as its arrow comes to rest, and iron on slates. Its way lies on the floor as the shadow of an arrow. */

const CUES: Cues = {
  idle: [[0.4, "boss-creak", 0.3, 1.6], [3.4, "boss-creak", 0.45, 0.8]],
  rise: [[0, "slash", 0.6, 0.6], [0.4, "stone", 1.1, 0.8], [0.42, "sleeper-iron", 0.6, 1.3], [0.62, "boss-creak", 0.7, 1.5], [0.9, "clock-tick", 0.8, 0.8]],
  windup: [[0.02, "boss-creak", 0.9, 1.9], [0.24, "boss-creak", 0.8, 1.6], [0.46, "boss-creak", 0.7, 1.35], [CHARGE.warns - 0.18, "windup", 0.9, 1.3]],
  coil: [[0.02, "boss-creak", 0.9, 0.9], [0.3, "clock-tick", 0.7, 1.2], [0.42, "clock-tick", 0.7, 1.1], [0.54, "clock-tick", 0.8, 1]],
  whirl: [[0, "slash", 1.2, 0.8], [0.17, "slash", 0.9, 0.95], [0.33, "slash", 0.7, 1.1]],
  rest: [[0.2, "boss-creak", 0.5, 1.4], [0.6, "boss-creak", 0.4, 1.1]],
  spin: [[0.02, "slash", 0.8, 0.7], [0.3, "boss-creak", 0.7, 2.1], [0.6, "boss-creak", 0.6, 1.7], [0.95, "boss-creak", 0.5, 1.3]],
  stuck: [[0.02, "boss-strings", 1, 0.8], [0.3, "boss-creak", 0.8, 1.2], [1, "clock-tick", 0.6, 1.6], [1.14, "boss-creak", 0.6, 1.7], [1.28, "clock-tick", 0.6, 1.6], [1.42, "boss-creak", 0.6, 1.9], [1.8, "boss-creak", 0.9, 1], [HELD.frees + 0.27, "stone", 0.6, 1.3]],
  brink: [[0.02, "boss-creak", 0.9, 1.7], [0.24, "sleeper-iron", 0.4, 1.7], [0.7, "boss-creak", 0.7, 1.2], [1, "boss-creak", 0.8, 1.5], [1.78, "step", 0.8, 0.8]],
  over: [[0.02, "clock-tick", 0.8, 1.7], [0.12, "clock-tick", 0.8, 1.8], [0.22, "clock-tick", 0.8, 1.9], [0.42, "sleeper-cry", 0.55, 1.7]],
  flinch: [[0.01, "clock-tick", 0.8, 0.7]],
  stagger: [[0.01, "sleeper-iron", 0.7, 1.5], [0.2, "boss-creak", 0.8, 1.3], [0.5, "boss-creak", 0.5, 1.6]],
};

type Cock = Foe<CockOwn>;
const at3 = ({ x, y, z }: Spot): V3 => [x, y, z];
interface Bit { at: Spot; vx: number; vy: number; vz: number; turn: number; spin: number; t: number; size: V3; color: Rgb }
/** Where its arrow went into a wall. */
interface Hole extends Spot { t: number; heading: number }

/** How far its way is clear: to the wall that will hold it, or to the edge of the floor. */
function reachOf(w: World, foe: Cock, long: number): { long: number; wall: boolean } {
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const { far, what } = castRay(w, [foe.x, foe.y + CHARGE.up, foe.z], [sin, 0, cos], long, { solid: true, floors: false });
  for (let on = 1; on < far; on += 0.4) if (!footing(w, { x: foe.x + sin * on, y: foe.y, z: foe.z + cos * on }, 0.8)) return { long: on, wall: false };
  return { long: far, wall: what !== null };
}

export const effectsOf = (_: Creature): Effects => ({ quick, burst, sound, shake }) => {
  const acts = createActs<{ trod: number; bounds: number }>(sound, CUES);
  let [bits, holes]: [Bit[], Hole[]] = [[], []];
  // Only for looks: a dice of its own, so that the picture never changes the fight.
  const luck = { luck: 11 } as World;
  const some = (from: number, to: number): number => from + chance(luck) * (to - from);
  const chips = (at: Spot, way: V3, count: number, color: Rgb, big = 1): void => {
    for (let i = 0; i < count; i++) bits.push({
      at: { ...at }, vx: way[0] + some(-1.8, 1.8), vy: way[1] + some(0.4, 2.6), vz: way[2] + some(-1.8, 1.8), turn: some(0, 6), spin: some(-14, 14), t: 0, size: [some(0.05, 0.12) * big, 0.02, some(0.04, 0.09) * big], color,
    });
    if (bits.length > 70) bits = bits.slice(-70);
  };

  /** The shadow that its arrow throws ahead: first only a line that swings with it, and once that rests the whole way, filling from its tip on. */
  const marks = (q: Quick, w: World, foe: Cock): void => {
    const lie = (far: number, left: number): V3 => {
      const at = ahead(foe, far, left);
      return at3({ x: at.x, y: floorAt(w, { x: at.x, y: foe.y + 0.1, z: at.z }) + 0.05, z: at.z });
    };
    if (foe.t < CHARGE.locks) {
      const k = smooth(0.05, 0.3, foe.t);
      const end = 1 + 2.4 * k;
      q.beam(lie(1, 0), lie(end, 0), 0.07, EMBER, 1);
      for (const s of [1, -1]) q.beam(lie(end - 0.45, s * 0.28), lie(end + 0.1, 0), 0.07, EMBER, 1);
      return;
    }
    const done = smooth(CHARGE.locks, CHARGE.warns, foe.t);
    const { long, wall } = reachOf(w, foe, foe.own.run + CHARGE.tip);
    const [half, barb] = [CHARGE.half - 0.12, Math.min(1.1, long * 0.3)];
    for (const s of [1, -1]) {
      q.beam(lie(0.5, s * half), lie(long - barb, s * half), 0.03 + 0.02 * done, EMBER, 0.8 + done);
      // Its head, as wide as the way and wider.
      q.beam(lie(long - barb, s * half * 1.7), lie(long, 0), 0.05 + 0.03 * done, EMBER, 1 + done);
      q.beam(lie(long - barb, s * half), lie(long - barb, s * half * 1.7), 0.05, EMBER, 1 + done);
      const on = 0.6 + (long - 0.6) * done;
      q.beam(lie(Math.max(0.5, on - 0.45), s * half * 0.9), lie(on, 0), 0.08, EMBER, 1.2 + done);
    }
    // A wall that will hold it says where.
    if (wall) {
      const at = ahead(foe, long - 0.03, 0, CHARGE.up);
      q.box(at3(at), [0.16 + 0.1 * done, 0.16 + 0.1 * done, 0.03], EMBER, 1 + done, [0, foe.heading, Math.PI / 4]);
    }
  };

  return {
    show({ w, k, dt }) {
      const mine = w.foes.filter(({ who }) => who === "weathercock") as Cock[];
      acts.keep(mine);
      for (const foe of mine) {
        const { act, t } = weathercock.doing(foe, w);
        const { own } = acts.hear(foe, act, t, dt, { round: act === "idle" ? 5 : Infinity });
        const seen: Cock = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        if (act === "windup") marks(quick, w, seen);
        if (act === "coil" || (act === "whirl" && foe.t < 0.35)) {
          const done = act === "whirl" ? 1 : smooth(0.1, WHIRL.warns, foe.t);
          const at: V3 = [seen.x, foe.y + 0.05, seen.z];
          quick.hoop(at, WHIRL.reach, 0.04 + 0.04 * done, EMBER, 0.8 + done, 22);
          quick.hoop(at, WHIRL.reach * Math.max(0.2, done), 0.07, EMBER, 0.6 + done, 18);
        }
        if (act === "whirl") {
          // Both ends of its arrow leave a streak behind them.
          for (const end of [1, -1]) for (let i = 0; i < 6; i++) {
            const [a, b] = [i, i + 1].map((n) => ahead({ ...seen, heading: seen.heading - foe.side * n * 0.17 }, end * 0.95, 0, CHARGE.up)) as [Spot, Spot];
            quick.beam(at3(a), at3(b), 0.05 * (1 - i / 6), end > 0 ? EMBER : IRON_CHIP, end > 0 ? 1.8 - i * 0.25 : 0.2);
          }
        }
        if (act === "charge") {
          own.trod = (own.trod ?? 0) + Math.hypot(foe.pace.ahead, foe.pace.left) * dt;
          const bounds = Math.floor(foe.way / STRIDES.charge);
          if (own.bounds !== undefined && bounds !== own.bounds) {
            const at = ahead(seen, 0.2, 0, 0.05);
            sound("sleeper-iron", at, 0.5, some(1.5, 1.8));
            sound("step", at, 0.9, 0.7);
            burst(at3(at), 5, SPARK, 2.6, 0.03, 9);
          }
          own.bounds = bounds;
          for (const s of [1, -1]) quick.beam(at3(ahead(seen, 0.7, s * 0.06, CHARGE.up)), at3(ahead(seen, -0.9, s * 0.16, CHARGE.up)), 0.014, EMBER, 1.2);
        } else own.bounds = undefined;
      }
      for (const hole of holes) {
        hole.t += dt;
        const there = smooth(0, 0.05, hole.t) * (1 - smooth(4, 5, hole.t));
        if (there <= 0) continue;
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + hole.x;
          const long = (0.12 + 0.07 * Math.sin(i * 3.1)) * there;
          quick.box([hole.x + Math.cos(hole.heading) * Math.cos(a) * long * 0.5, hole.y + Math.sin(a) * long * 0.5, hole.z - Math.sin(hole.heading) * Math.cos(a) * long * 0.5], [long, 0.022, 0.012], IRON_CHIP.map((v) => v * 0.12) as unknown as Rgb, 0, [0, hole.heading, a]);
        }
      }
      holes = holes.filter(({ t }) => t < 5);
      bits = bits.filter((bit) => (bit.t += dt) < 1.8);
      for (const bit of bits) {
        bit.vy -= 13 * dt;
        const next = { x: bit.at.x + bit.vx * dt, y: bit.at.y + bit.vy * dt, z: bit.at.z + bit.vz * dt };
        const floor = floorAt(w, bit.at, 0.1);
        if (next.y < floor + 0.012 && floor < bit.at.y + 0.05 && bit.vy < 0) {
          next.y = floor + 0.012;
          [bit.vx, bit.vy, bit.vz, bit.spin] = [bit.vx * 0.5, bit.vy < -1.2 ? -bit.vy * 0.3 : 0, bit.vz * 0.5, bit.spin * 0.4];
        }
        bit.at = next;
        bit.turn += bit.spin * dt;
        const left = 1 - smooth(1.4, 1.8, bit.t);
        quick.box(at3(next), [bit.size[0] * left, bit.size[1], bit.size[2] * left], bit.color, 0, [next.y > floor + 0.03 ? bit.turn : 0, bit.turn * 0.6, 0]);
      }
    },
    happen(event, w) {
      // Its coming and its warnings are heard in its own voice.
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "weathercock" ? true : undefined;
      if (event.kind === "fall" && event.who === "weathercock") {
        if (event.by === "away" || event.by === "embrace") return undefined;
        chips({ x: event.x, y: event.y + 1, z: event.z }, [0, 1.4, 0], 12, RUST_CHIP, 1.5);
        chips({ x: event.x, y: event.y + 1, z: event.z }, [0, 1.4, 0], 6, IRON_CHIP, 1.7);
        burst([event.x, event.y + 1, event.z], 10, AMBER.plain, 3.2, 0.045, 6);
        sound("sleeper-iron", event, 1.1, 0.8);
        return undefined;
      }
      if (event.kind !== "own" || !event.what.startsWith("weathercock-")) return undefined;
      const at = at3(event);
      const by = w.foes.find((foe) => foe.who === "weathercock" && Math.hypot(foe.x - event.x, foe.z - event.z) < 1.6);
      const back: V3 = by ? [-Math.sin(by.heading) * 2.2, 0.6, -Math.cos(by.heading) * 2.2] : [0, 1, 0];
      switch (event.what) {
        case "weathercock-clank":
          sound("clock-bell", event, 0.55, 0.62);
          sound("sleeper-iron", event, 0.9, 1.7);
          burst(at, 5, SPARK, 1.6, 0.025, 6);
          return true;
        case "weathercock-sticks":
          holes.push({ x: event.x, y: event.y, z: event.z, t: 0, heading: by?.heading ?? 0 });
          chips(event, back, 9, IRON_CHIP, 1.1);
          burst(at, 10, SPARK, 4, 0.035, 8);
          sound("stone", event, 1.4, 0.8);
          sound("sleeper-iron", event, 1.2, 1);
          shake(0.4);
          return true;
        case "weathercock-frees":
          chips(event, back, 5, IRON_CHIP);
          sound("boss-snap", event, 0.9, 1.1);
          return true;
        case "weathercock-sways":
          burst([event.x, event.y + 0.05, event.z], 9, SPARK, 2.8, 0.03, 9);
          sound("slash", event, 0.8, 0.6);
          return true;
        case "weathercock-over":
          burst([event.x, event.y + 0.05, event.z], 7, SPARK, 2.6, 0.03, 9);
          sound("slash", event, 1, 0.5);
          return true;
        case "weathercock-crashes":
          chips(event, [0, 2, 0], 12, RUST_CHIP, 1.3);
          sound("stone", event, 1.4, 0.7);
          sound("sleeper-iron", event, 1.2, 0.8);
          shake(0.35);
          return true;
        case "weathercock-spins": return true;
        default: return undefined;
      }
    },
  };
};
