import { SOOTLING, sootling } from "../../../src/levels/foes/sootling";
import { ahead, type World } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { COUGHS } from "./sootling-falls";
import { luck } from "./sootling-rig";
import { createSoot } from "./sootling-smoke";
import { leapLane, type Timing, voiced } from "./terror-kit";

/** What the Flue-Crawler is heard by, the cloud it coughs up, and how that burns. */

/** The cloud, heap by heap: where it lies as a share of the radius, how high in metres, how big, and how late it comes up. Its rim creeps ahead along the floor; what hides a man comes after the blow. */
const HEAPS = Array.from({ length: 34 }, (_, i) => {
  const [low, far] = [i < 18, i < 18 ? 0.45 + 0.5 * Math.sqrt(luck(i + 3)) : 0.72 * Math.sqrt((i - 17) / 17)];
  return { a: i * 2.4 + 0.5 * luck(i), far, up: low ? 0.16 + 0.2 * luck(i + 7) : 0.75 + 1.05 * luck(i + 11) * (1.15 - far), size: low ? 0.95 + 0.5 * luck(i + 5) : 1.05 + 0.55 * luck(i + 9), late: low ? 0.25 * far : 0.42 + 0.35 * luck(i + 2), way: low ? 0.1 : i % 2 ? 0.2 : -0.17 };
});

/** Behind him, where he is watched from, the soot parts: it may hide the thing from him, but not him from the player. */
const opens = ({ hero }: World, x: number, z: number): number => {
  const [dx, dz, s, c] = [x - hero.x, z - hero.z, Math.sin(hero.yaw), Math.cos(hero.yaw)];
  const [behind, beside] = [-(dx * s + dz * c), Math.abs(dx * c - dz * s)];
  return 1 - 0.85 * smooth(-0.9, 0.1, behind) * smooth(6.5, 5, behind) * smooth(1.9, 1.1, beside);
};

export const effectsOf = (timing: Timing): Effects => voiced({
  who: "sootling", timing,
  cues: {
    scuttle: [[0.02, "step", 0.4, 1.5], [0.14, "step", 0.35, 1.7], [0.27, "step", 0.4, 1.45], [0.39, "step", 0.35, 1.65]], idle: [[0.9, "stone", 0.14, 1.6], [2, "fizzle", 0.16, 0.8]],
    rise: [[0, "rise", 0.7, 1.1], [0.32, "stone", 0.4, 1.4], [0.54, "stone", 1, 1.1], [0.56, "boss-snap", 0.6, 0.9]], windup: [[0, "stone", 0.9, 1.3], [0.06, "boss-snap", 0.7, 0.8], [0.42, "fizzle", 0.9, 0.6], [0.46, "embrace-call", 0.5, 1.2]],
    sweep: [[0, "phone-blast", 0.45, 0.7], [0.06, "slash", 1.1, 0.75], [0.12, "blanket-cast", 0.8, 1.2]], rest: [[0.2, "stone", 0.5, 1.3], [0.7, "fizzle", 0.3, 0.8]],
    broken: [[0.36, "toy-burst", 0.6, 1.1], [0.74, "toy-burst", 0.5, 1], [1.1, "toy-burst", 0.4, 0.9], [1.25, "fizzle", 0.8, 0.8]],
  },
  breaks: [[0, "weak", 0.9, 0.7], [0, "collapse-burst", 0.6, 1.4]],
  draws: [SOOTLING.soot.kind],
  warns: (quick, foe, done) => leapLane(quick, foe, sootling.tune, done),
  more: ({ thing, sound, shake }) => {
    const soot = createSoot({ thing });
    let flares: { x: number; y: number; z: number; t: number }[] = [];
    const seen = new Map<number, { act: string; t: number; puffs: number }>();
    return {
      show({ w, clock, dt }) {
        soot.begin();
        for (const zone of w.zones) {
          if (zone.kind !== SOOTLING.soot.kind) continue;
          const r = zone.r ?? SOOTLING.soot.r;
          const goes = smooth(zone.warn + zone.lasts, zone.warn + zone.lasts - 1.1, zone.t);
          for (const [i, { a, far, up, size, late, way }] of HEAPS.entries()) {
            const there = smooth(late, late + 0.6, zone.t) * smooth(0, 1, goes * 1.7 - 0.7 * luck(i + 30));
            if (there < 0.03) continue;
            // It rolls outwards as it is coughed out, goes round slowly, swells and sinks; as it thins it is drawn upwards.
            const [turn, out] = [a + clock * way, r * far * (0.35 + 0.65 * smooth(0, 1.1, zone.t)) - 0.2 * size * far];
            const [x, z] = [zone.x + Math.sin(turn) * out, zone.z + Math.cos(turn) * out];
            const s = size * there * (1 + 0.09 * Math.sin(clock * 1.3 + i * 2.1)) * opens(w, x, z);
            const y = zone.y + up * (0.4 + 0.6 * there) + 0.09 * Math.sin(clock * 0.9 + i * 1.7) + 0.7 * (1 - goes);
            soot.put("swirl", [x, y, z], [s, s * (i < 18 ? 0.75 : 0.95), s], i * 1.9 + clock * (i % 2 ? 0.35 : -0.3));
          }
          // Shreds that come loose from its top.
          for (let i = 0; i < 7; i++) {
            const [n, k] = [Math.floor(clock * 0.35 + i / 7), (clock * 0.35 + i / 7) % 1];
            const [a, s] = [i * 2.4 + n * 1.3, 0.55 * Math.sin(Math.PI * k) * smooth(0.6, 1.3, zone.t) * goes];
            soot.put("swirl", [zone.x + Math.sin(a) * r * 0.5, zone.y + 1.2 + 1.2 * k, zone.z + Math.cos(a) * r * 0.5], [s, s, s], a + 2 * k, 0.4);
          }
        }
        for (const flare of flares) {
          flare.t += dt;
          const [k, left] = [smooth(0, 0.35, flare.t), smooth(0.6, 0.25, flare.t)];
          for (let i = 0; i < 30; i++) {
            // From its middle outwards, each heap goes up in its turn.
            const part = Math.sqrt((i + 0.5) / 30);
            const [a, far, own] = [i * 2.4, SOOTLING.soot.r * part * (0.7 + 0.3 * k), smooth(0.2 * part, 0.2 * part + 0.12, flare.t) * left];
            const [x, z] = [flare.x + Math.sin(a) * far, flare.z + Math.cos(a) * far];
            const high = (0.55 + 0.75 * luck(i + 1)) * own * opens(w, x, z) * (1 + 0.14 * Math.sin(flare.t * 38 + i * 2));
            soot.put("blaze", [x, flare.y - 0.8 + (i % 3 ? 0 : 0.7 * luck(i + 8)), z], [high * 0.95, high, high * 0.95], a + flare.t * 2);
          }
        }
        flares = flares.filter(({ t }) => t < 0.6);
        for (const foe of w.foes) {
          if (foe.who !== "sootling") continue;
          const { act: does, t: since } = sootling.doing(foe, w);
          const act = does === "rise" && foe.own.hides ? "hide" : does;
          const [t, last] = [since ?? 0, seen.get(foe.id)];
          const from = (forth: number, up: number): Vec3 => { const p = ahead(foe, forth); return [p.x, foe.y + up, p.z]; };
          const passes = (second: number): boolean => last?.act === act && last.t < second && t >= second;
          // The pot bursts open: what lay in it since the last sweep comes out at the bottom.
          if ((last?.act === "hide" && act !== "hide") || (act === "rise" && passes(0.42))) {
            soot.throws("puff", from(0, 0.15), 7, { fast: 2.6, up: 0.35, size: 0.6, lasts: 0.95, around: 0.35 });
            soot.throws("clay", from(-0.1, 0.45), 9, { fast: 2.6, up: 2.6, size: 0.1, lasts: 0.9, around: 0.35 });
            soot.throws("flake", from(0, 0.7), 14, { fast: 1.8, up: 1.7, size: 0.05, lasts: 1.3, around: 0.3 });
          }
          if (act === "broken") for (const at of COUGHS) if (passes(at)) {
            const mouth = from(0.85, 0.52);
            soot.throws("blaze", mouth, 2, { fast: 0.35, up: 0.1, size: 0.24, lasts: 0.3 });
            soot.throws("spark", mouth, 10, { fast: 2, up: 2.2, size: 0.05, lasts: 0.8 });
            soot.throws("puff", from(0.4, 1.5), 1, { fast: 0.3, up: 1.1, size: 0.26, lasts: 0.9 });
          }
          // The brushes shake out what is in them.
          if (act === "sweep" && passes(0.1)) soot.throws("flake", from(1, 0.6), 16, { fast: 2.4, up: 1.2, size: 0.055, lasts: 0.9, around: 0.4 });
          if (act === "death" && passes(0.4)) soot.throws("puff", from(0.1, 0.15), 6, { fast: 1.7, up: 0.3, size: 0.5, lasts: 0.9, around: 0.35 });
          // Its chimney draws, but not while it wants to be taken for one that is cold.
          let puffs = (last?.puffs ?? foe.id % 1) + dt * (act === "scuttle" ? 11 : 5);
          if (puffs >= 1 && !["hide", "rise", "death", "sweep"].includes(act)) {
            const high = act === "windup" ? 1.45 + 0.4 * smooth(0.25, 0.6, t) : 1.42;
            soot.throws("puff", from(0.42, high), 1, { fast: 0.1, up: 0.6, size: 0.21, lasts: 1, around: 0.02 });
          }
          puffs %= 1;
          seen.set(foe.id, { act, t, puffs });
        }
        soot.end(dt);
      },
      happen(event) {
        if (event.kind !== "own" || event.what !== "sootling burns") return false;
        flares.push({ x: event.x, y: event.y, z: event.z, t: 0 });
        soot.throws("spark", [event.x, event.y, event.z], 40, { fast: 4.5, up: 3, size: 0.07, lasts: 0.9, around: 0.8 });
        soot.throws("swirl", [event.x, event.y + 0.6, event.z], 7, { fast: 1.6, up: 2.4, size: 0.6, lasts: 1.1, around: 1.6, after: 0.3 });
        sound("collapse-burst", event, 1.1, 0.9);
        sound("toy-burst", event, 0.8, 0.7);
        shake(0.3);
        return true;
      },
    };
  },
});
