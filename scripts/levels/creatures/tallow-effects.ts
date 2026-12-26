import { Matrix4, Quaternion, Vector3 } from "three";
import { TALLOW, tallow } from "../../../src/levels/foes/tallow";
import { ahead, type Spot, type World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import type { Thing } from "../things";
import { cake, cold, drop, lump, outline, plates, shard, splash, wax, wisp } from "./tallow-things";
import { T, type Timing, voiced } from "./terror-kit";

/** Weeping Tallow, apart from the body: what it throws, how that sets on the floor, its smoke and its sounds. */

export const timing: Timing = { tune: tallow.tune, gait: "crawl", strike: "heave", gather: 0.55, hits: TALLOW.heaves, broken: TALLOW.brittle, round: 0.35, death: 1.3 };

export const effects = voiced({
  who: "tallow", timing,
  cues: {
    crawl: [[0.03, "step", 0.4, 0.55], [0.2, "blanket-end", 0.14, 0.7]], idle: [[0.7, "clock-tick", 0.16, 1.9], [2, "clock-tick", 0.12, 1.7]],
    rise: [[0, "rise", 0.7, 0.75], [0.35, "wave", 0.5, 0.7]], windup: [[0, "fizzle", 1, 0.62], [0.05, "blanket-end", 0.5, 0.6], [0.5, "boss-creak", 0.8, 1.3], [0.56, "embrace-call", 0.5, 0.7]],
    heave: [[0.06, "wave", 1, 1.45], [0.12, "blanket-cast", 0.9, 0.7]], rest: [[0.12, "step", 0.8, 0.5], [0.5, "fizzle", 0.35, 0.8]],
    broken: [[0.25, "clock-tick", 0.4, 1.8], [0.9, "clock-tick", 0.4, 1.9], [1.5, "clock-tick", 0.5, 2], [2.3, "fizzle", 0.6, 1.3]],
  },
  breaks: [[0, "fizzle", 1.1, 1.2], [0.0, "mirror-bounce", 0.7, 0.75]],
  draws: [TALLOW.wax, TALLOW.crust],
  more: ({ thing, sound, shake }) => {
    const [lumps, cakes, crusts, aims, rings, smokes] = [thing(lump(), 6), thing(cake(), 10), thing(plates(), 10), thing(outline({ ...T.ember, glow: 1.4 }), 8), thing(outline({ ...cold.light, glow: 0.7 }), 4), thing(wisp(), 12)];
    const [hot, drops, prints, shards] = [thing(drop({ ...T.ember, glow: 1.9 }), 60), thing(drop(wax.light), 60), thing(splash(wax.light, wax.dark, 2), 40), thing(shard(), 60)];
    const all = [lumps, cakes, crusts, aims, rings, smokes, hot, drops, prints, shards];
    const [m, q, up] = [new Matrix4(), new Quaternion(), new Vector3(0, 1, 0)];
    const put = (one: Thing, at: Vec3, size: Vec3, turn: Quaternion): void => one.put(m.compose(new Vector3(...at), turn, new Vector3(...size)));
    const about = (y: number): Quaternion => q.setFromAxisAngle(up, y);
    let shocks: (Spot & { t: number })[] = [];
    /** Pieces and drops of his in the air. */
    let flying: { one: Thing; at: [number, number, number]; v: [number, number, number]; size: number; t: number; lasts: number; floor: number }[] = [];
    /** What his knees leave on the floor, and where each of them left the last. */
    let left: { x: number; y: number; z: number; t: number; size: number }[] = [];
    const last = new Map<number, { x: number; z: number; side: number }>();
    const fling = (one: Thing, { x, y, z }: Spot, count: number, fast: number, size: number, lasts: number, floor: number): void => {
      for (let i = 0; i < count; i++) {
        const [a, k] = [i * 2.4, (i * 0.618) % 1];
        flying.push({ one, at: [x + Math.sin(a) * 0.2, y + (k - 0.5) * 0.7, z + Math.cos(a) * 0.2], v: [Math.sin(a) * fast * (0.4 + 0.6 * k), fast * (0.35 + 0.5 * ((i * 0.37) % 1)), Math.cos(a) * fast * (0.4 + 0.6 * k)], size: size * (0.6 + 0.8 * k), t: 0, lasts: lasts * (0.7 + 0.3 * k), floor });
      }
    };
    /** Where a lump will come down, on the floor he stands on. */
    const lands = (w: World, { x, y, z, vx, vy, vz, weight }: World["bolts"][number]): Vec3 => {
      const s = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * weight * Math.max(0, y - w.hero.y)))) / weight;
      return [x + vx * s, w.hero.y + 0.04, z + vz * s];
    };
    const smoke = ({ x, y, z }: Spot, much: number, clock: number): void => {
      if (much <= 0.02) return;
      for (const s of [0, 1]) put(smokes, [x, y, z], [much * (1 - 0.3 * s), (1.15 - 0.35 * s) * smooth(0, 0.5, much), much * (1 - 0.3 * s)], about(clock * (1.3 + s * 0.5) + s * 2.5));
    };
    return {
      show({ w, k, dt, clock, hero }) {
        for (const one of all) one.clear();
        for (const foe of w.foes) {
          if (foe.who !== "tallow") continue;
          const { act, t } = tallow.doing(foe, w);
          const before = last.get(foe.id);
          if (!before) last.set(foe.id, { x: foe.x, z: foe.z, side: 1 });
          else if (act === "crawl" && Math.hypot(foe.x - before.x, foe.z - before.z) > 0.54) {
            const side = -before.side;
            last.set(foe.id, { x: foe.x, z: foe.z, side });
            left.push({ x: foe.x + Math.cos(foe.heading) * 0.22 * side, y: foe.y + 0.006, z: foe.z - Math.sin(foe.heading) * 0.22 * side, t: 0, size: 0.1 + 0.03 * ((left.length * 0.618) % 1) });
          }
          if (act === "windup" && t !== null) {
            // He takes his measure: drops of light on the way to where the wax will fall.
            const done = smooth(0.2, 0.85, t);
            for (let i = 1; i <= 7; i++) {
              const comes = smooth(i / 7 - 0.12, i / 7 + 0.06, done);
              if (comes > 0) put(hot, [lerp(foe.x, hero.x, i / 7), hero.y + 0.035, lerp(foe.z, hero.z, i / 7)], [0.075 * comes, 0.014, 0.075 * comes], about(i));
            }
            const r = lerp(1.3, 0.6, done);
            put(aims, [hero.x, hero.y + 0.035, hero.z], [r, 1, r], about(clock * 0.4));
          }
          // A thread of smoke from the wick that he has lost.
          if (act === "broken" && t !== null) smoke(ahead(foe, -0.355, 0, 1.35), smooth(0.1, 0.5, t) * smooth(TALLOW.brittle, TALLOW.brittle - 0.5, t), clock);
        }
        for (const id of last.keys()) if (!w.foes.some((foe) => foe.id === id)) last.delete(id);
        for (const bolt of w.bolts) {
          if (bolt.kind !== TALLOW.wax) continue;
          const [x, y, z] = [lerp(bolt.was.x, bolt.x, k), lerp(bolt.was.y, bolt.y, k), lerp(bolt.was.z, bolt.z, k)];
          const way = new Vector3(-bolt.vx, -bolt.vy, -bolt.vz).normalize();
          const turn = new Quaternion().setFromUnitVectors(up, way);
          const quiver = 0.08 * Math.sin(clock * 30);
          put(lumps, [x, y, z], [1 + quiver, 1 - quiver, 1 + quiver], turn);
          for (let i = 1; i < 6; i++) {
            const s = 0.062 - i * 0.008;
            const wide = 0.05 * i;
            put(i % 2 ? hot : drops, [x + way.x * (0.5 + i * 0.19) + wide * Math.sin(i * 2.4), y + way.y * (0.5 + i * 0.19) - 0.012 * i * i, z + way.z * (0.5 + i * 0.19) + wide * Math.cos(i * 2.4)], [s, s, s], turn);
          }
          put(aims, lands(w, bolt), [0.6, 1, 0.6], about(bolt.id));
        }
        for (const zone of w.zones) {
          if (zone.kind !== TALLOW.crust) continue;
          const r = zone.r ?? TALLOW.r;
          const stays = smooth(zone.warn + zone.lasts, zone.warn + zone.lasts - 0.8, zone.t);
          const wide = r * smooth(-0.05, 0.22, zone.t) * (0.4 + 0.6 * stays);
          const sets = smooth(zone.warn * 0.35, zone.warn, zone.t);
          put(cakes, [zone.x, zone.y, zone.z], [wide, Math.max(0.05, stays) * (1 + 0.5 * (1 - sets) * Math.abs(Math.sin(zone.t * 9))), wide], about(zone.id * 1.7));
          if (sets > 0) put(crusts, [zone.x, zone.y, zone.z], [wide * 0.96, sets * stays + 1e-3, wide * 0.96], about(zone.id * 1.7));
        }
        left = left.filter((one) => (one.t += dt) < 3.4).slice(-40);
        left.forEach(({ x, y, z, t, size }, i) => { const r = size * smooth(0, 0.15, t) * smooth(3.4, 2.4, t); put(prints, [x, y, z], [r * 1.25, 0.6, r], about(i)); });
        flying = flying.filter((one) => (one.t += dt) < one.lasts).slice(-110);
        flying.forEach(({ one, at, v, size, t, lasts, floor }, i) => {
          if (at[1] > floor) { v[1] -= 13 * dt; for (let a = 0; a < 3; a++) at[a]! += v[a]! * dt; }
          else at[1] = floor;
          const s = size * smooth(lasts, lasts * 0.7, t);
          const spins = at[1] > floor ? t * 9 : 1.6;
          put(one, at, [s, s, s], new Quaternion().setFromAxisAngle(new Vector3(Math.sin(i), 0.3, Math.cos(i)).normalize(), spins));
        });
        shocks = shocks.filter((one) => (one.t += dt) < 0.4);
        for (const { x, y, z, t } of shocks) { const r = 0.4 + (TALLOW.shatters.r - 0.4) * smooth(0, 0.3, t); put(rings, [x, y, z], [r, 2 * (1 - t / 0.4) + 0.01, r], about(0)); }
        for (const one of all) one.show();
      },
      happen(event) {
        if (event.kind !== "own") return undefined;
        if (event.what === "tallow feeds") {
          fling(drops, event, 14, 2.2, 0.035, 0.9, event.y - 0.77);
          sound("embrace-call", event, 0.7, 1.2);
          sound("fizzle", event, 0.6, 0.7);
          return true;
        }
        if (event.what !== "tallow shatters") return undefined;
        fling(shards, event, 44, 5.2, 0.12, 1.7, event.y - 0.67);
        shocks.push({ x: event.x, y: event.y - 0.65, z: event.z, t: 0 });
        sound("mirror-bounce", event, 1.2, 0.6);
        sound("boss-snap", event, 1, 0.8);
        shake(0.3);
        return true;
      },
    };
  },
});
