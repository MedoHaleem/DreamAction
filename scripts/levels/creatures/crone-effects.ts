import { CRONE, crone } from "../../../src/levels/foes/crone";
import { type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { leapLane, paint, SIDES, T, type Timing, voiced } from "./terror-kit";

/** What is heard of the Needle-Crone, and the threads she strings behind him. */

export const timing: Timing = { tune: crone.tune, gait: "rock", strike: "skewer", gather: 0.5, hits: 0.12, broken: CRONE.broken, round: CRONE.rocks };
const steel = paint("#c9ced4"), old = paint("#8f8468");

export const effects = voiced({
  who: "crone", timing,
  cues: {
    rock: [[0.01, "boss-creak", 0.7, 1.35], [0.4, "stone", 0.35, 1.3]], idle: [[0.08, "boss-creak", 0.45, 1], [0.6, "clock-tick", 0.22, 1.9], [0.74, "clock-tick", 0.2, 2], [1.5, "clock-tick", 0.22, 1.9], [1.64, "clock-tick", 0.2, 2.05]],
    rise: [[0, "rise", 0.8, 0.95], [0.35, "boss-creak", 0.6, 1.2], [0.9, "teeth-chatter", 0.3, 1.5]],
    windup: [[0.04, "boss-creak", 1.1, 0.62], [0.3, "boss-strings", 0.35, 0.7], [0.5, "slash", 0.45, 1.7]],
    skewer: [[0, "slash", 1, 1.15], [0.11, "teeth-bite", 0.8, 1.4]], rest: [[0.02, "stone", 0.6, 1.1], [0.45, "boss-creak", 0.55, 1.1], [0.95, "boss-creak", 0.4, 1.2]],
    broken: [[0.34, "boss-land", 0.7, 1.4], [0.7, "teeth-chatter", 0.5, 1.7], [1.2, "teeth-chatter", 0.5, 1.6], [CRONE.broken - 0.6, "boss-creak", 0.9, 1], [CRONE.broken - 0.2, "stone", 0.7, 1]],
    death: [[0.1, "boss-creak", 0.7, 0.9], [0.45, "boss-creak", 0.5, 0.75], [0.5, "blanket-end", 0.6, 0.8]],
  },
  breaks: [[0, "boss-snap", 1, 1.1], [0, "boss-creak", 1, 0.6]],
  draws: [CRONE.yarn.kind],
  warns: (quick, foe, done) => leapLane(quick, foe, crone.tune, done),
  more: ({ quick, sound, burst }) => ({
    show({ w, clock }) {
      // A thread between two needles stuck into the floor. It only holds him: no ember.
      for (const zone of w.zones) {
        if (zone.kind !== CRONE.yarn.kind) continue;
        const there = smooth(0, zone.warn, zone.t) * smooth(zone.warn + zone.lasts, zone.warn + zone.lasts - 0.4, zone.t);
        const [c, s, wide] = [Math.cos(zone.turn ?? 0), Math.sin(zone.turn ?? 0), (zone.hw ?? 1.4) * there];
        const at = (u: number, y: number, side = 0): Vec3 => [zone.x + u * c + side * s, zone.y + y, zone.z - u * s + side * c];
        // Two needles, thick at the head and leaning apart as if the yarn were pulling them together.
        for (const side of SIDES) {
          const up = (h: number): Vec3 => at(side * (wide + 0.03 + 0.1 * h), h * there, side * 0.05 * h);
          for (const [from, to, thick] of [[-0.03, 0.2, 0.012], [0.18, 0.42, 0.017], [0.4, 0.62, 0.021], [0.61, 0.645, 0.044]] as const) quick.beam(up(from), up(to), thick, steel.color, 0.25);
          // Turns of yarn about each of them.
          for (const h of [0.2, 0.225, 0.39, 0.415]) quick.beam(up(h - 0.008), up(h + 0.012), 0.04, old.color, 0.3);
        }
        // Yarn is twisted from two plies; each hangs through and hums a little. Loose ends stand off it.
        for (const [n, [height, sag, seed]] of ([[0.405, 0.075, 0], [0.31, 0.12, 2], [0.21, 0.05, 4]] as const).entries()) {
          const along = (k: number, ply: number): Vec3 => {
            const u = k * 2 - 1, low = 1 - u * u, turn = k * 34 + ply * Math.PI + seed;
            return at(u * (wide + 0.05), (height + (n === 1 ? 0.09 * u : 0) - sag * low) * there + 0.009 * low * Math.sin(clock * 21 + seed) + 0.0055 * Math.sin(turn), 0.0055 * Math.cos(turn) + 0.012 * low * Math.sin(clock * 5 + seed));
          };
          for (const ply of [0, 1]) for (let i = 0; i < 20; i++) quick.beam(along(i / 20, ply), along((i + 1.12) / 20, ply), 0.0115, (ply ? old : T.linenLight).color, ply ? 0.2 : 0.5);
          for (let i = 0; i < 2; i++) { const from = along(0.22 + i * 0.43 + n * 0.06, 0); quick.beam(from, [from[0] + 0.02 * Math.sin(i * 5 + n), from[1] + (i % 2 ? 0.035 : -0.05), from[2] + 0.025 * Math.cos(i * 3 + n)], 0.006, T.linenLight.color, 0.4); }
        }
      }
    },
    happen(event) {
      if (event.kind !== "own" || event.what !== "crone snags") return false;
      sound("boss-snare", event, 0.8, 1.3);
      burst([event.x, event.y, event.z], 12, T.linenLight.color, 2.4, 0.04, 5);
      return true;
    },
  }),
});
