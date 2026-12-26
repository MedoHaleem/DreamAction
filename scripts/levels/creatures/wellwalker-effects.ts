import { WELL, wellwalker } from "../../../src/levels/foes/wellwalker";
import { ahead, type Foe } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { cone, SIDES, type Timing, voiced } from "./terror-kit";
import { ROUND } from "./wellwalker-ropes";
import { createSmoke } from "./wellwalker-smoke";

/** What the Well-Crawler is heard by, and what comes up out of its shaft. */

const BREAKS = [[0, "mirror-bounce", 1, 0.8], [0, "weak", 0.9, 0.7], [0, "collapse-burst", 0.5, 0.7]] as const;

export const effectsOf = (timing: Timing): Effects => voiced({
  who: "wellwalker", timing,
  cues: {
    slide: [[0.02, "stone", 0.42, 0.55], [timing.round / 2, "stone", 0.36, 0.5]], idle: [[0.9, "boss-creak", 0.2, 0.7], [1.9, "clock-tick", 0.2, 0.5]],
    rise: [[0, "rise", 0.9, 0.6], [0.2, "stone", 0.8, 0.5], [0.95, "stone", 1, 0.6]],
    windup: [[0.02, "boss-strings", 0.8, 0.6], [0.1, "stone", 0.6, 0.6], [0.5, "boss-creak", 1, 0.7]],
    lash: [[0.02, "boss-sweep", 1, 1.1], [0.12, "slash", 1, 0.6], [0.13, "wave", 0.5, 1.2]], rest: [[0.35, "boss-strings", 0.5, 0.55], [1, "stone", 0.5, 0.7]],
    broken: [[0.2, "pursuer-slam", 0.7, 0.8], [0.6, "stone", 0.8, 0.7], [1, "stone", 0.7, 0.75], [1.4, "stone", 0.7, 0.65], [1.85, "boss-strings", 0.7, 0.7]],
  },
  breaks: BREAKS,
  warns: (quick, foe, done) => cone(quick, foe, WELL.reach, WELL.half, done),
  more(kit) {
    const { sound, shake } = kit;
    const smoke = createSmoke(kit);
    /** What each of them was doing in the last picture, and how far it has gone. */
    let known = new Map<number, { act: string; t: number; trod: number; hauls: number }>();
    return {
      show({ w, dt }) {
        smoke.begin();
        const now: typeof known = new Map();
        for (const foe of w.foes) {
          if (foe.who !== "wellwalker") continue;
          const { act, t: since } = wellwalker.doing(foe, w);
          const was = known.get(foe.id);
          const t = since ?? 0;
          const trod = (was?.trod ?? 0) + Math.hypot(foe.pace.ahead, foe.pace.left) * dt;
          const at: Vec3 = [foe.x, foe.y, foe.z];
          const passes = (one: string, second: number): boolean => act === one && t >= second && (was?.act !== one || was.t < second);
          // Each time it has hauled itself on, it comes down: dust from under its lower edge, most of it in front.
          const hauls = Math.floor((trod - 0.04) / (ROUND / 2));
          if (act === timing.gait && was && hauls > was.hauls) smoke.throws("puff", at, 16, { r: 1.25, fast: 0.9, up: 0.12, size: 0.36, lasts: 0.7 });
          if (passes("rise", 0.16)) smoke.throws("stone", at, 12, { r: 1.5, fast: 1.1, up: 2.6, size: 0.09, lasts: 0.8 });
          if (passes("rise", 0.72)) smoke.throws("stone", at, 16, { r: 1.2, fast: 1.3, up: 3.2, size: 0.12, lasts: 0.9 });
          for (const second of [0.7, 1.24]) if (passes("rise", second)) smoke.throws("puff", at, 22, { r: 1.3, fast: 1.3, up: 0.16, size: 0.5, lasts: 0.9 });
          // The ropes are wet: they fling drops as they pass him, and slap on the floor where they fall.
          if (passes("lash", WELL.lashes)) smoke.throws("drop", [foe.x, foe.y + 0.9, foe.z], 16, { r: 2.2, fast: 3, up: 1.6, size: 0.07, lasts: 0.7, from: foe.heading - 0.9, to: foe.heading + 0.9 });
          for (const s of SIDES) if (passes("lash", s < 0 ? 0.4 : 0.45)) {
            const lies = ahead(foe, s < 0 ? 2 : 2.7, s < 0 ? 1.6 : -1.1);
            smoke.throws("puff", [lies.x, lies.y, lies.z], 5, { r: 0.12, fast: 0.9, up: 0.12, size: 0.22, lasts: 0.55 });
          }
          if (passes("lash", WELL.lashes + 0.02) || passes("stagger", 0.12)) smoke.throws("puff", at, 16, { r: 1.2, fast: 1.1, up: 0.14, size: 0.26, lasts: 0.6 });
          if (act === "broken") burns(foe, t);
          now.set(foe.id, { act, t, trod, hauls });
        }
        known = now;
        smoke.end(dt);
      },
      happen(event, w) {
        if (event.kind === "fall" && event.who === "wellwalker") {
          // Not before its stones have been seen to fall in.
          smoke.throws("puff", [event.x, event.y, event.z], 22, { r: 1.15, fast: 1.3, up: 0.2, size: 0.4, lasts: 1, after: 0.45 });
          smoke.throws("billow", [event.x, event.y + 0.35, event.z], 7, { r: 0.3, fast: 0.3, up: 2.6, size: 0.27, lasts: 0.9, after: 0.75 });
          smoke.throws("wisp", [event.x, event.y + 0.3, event.z], 6, { r: 0.3, fast: 0.4, up: 2.4, size: 0.5, lasts: 1.2, after: 0.7 });
        }
        if (event.kind !== "own") return undefined;
        if (event.what === "wellwalker breaks") {
          smoke.throws("glass", [event.x, event.y + 0.45, event.z], 16, { r: 0.12, fast: 1.8, up: 2.4, size: 0.075, lasts: 0.8 });
          for (const [, name, loud, pace] of BREAKS) sound(name, event, loud, pace);
          return true;
        }
        if (event.what !== "wellwalker swallows") return undefined;
        // The water below answers whoever goes in: a crown of drops and black breath over the rim.
        const at: Vec3 = [event.x, event.y + 0.35, event.z];
        smoke.throws("drop", at, 30, { r: 0.5, fast: 1.9, up: 4.4, size: 0.13, lasts: 1.1 });
        // The breath goes out at its back: the lantern in front of it is to be seen at all times.
        const back = (w.foes.find((foe) => foe.who === "wellwalker" && Math.hypot(foe.x - event.x, foe.z - event.z) < 0.5)?.heading ?? 0) + Math.PI;
        smoke.throws("billow", at, 12, { r: 0.62, fast: 0.9, up: 1.5, size: 0.62, lasts: 0.8, from: back - 1.5, to: back + 1.5 });
        smoke.throws("puff", [event.x, event.y - 0.6, event.z], 20, { r: 1.25, fast: 1.5, up: 0.2, size: 0.36, lasts: 0.8 });
        sound("pursuer-slam", event, 1, 0.55);
        sound("wave", event, 0.8, 0.7);
        shake(0.3);
        return true;
      },
    };

    /** The oil has run into the shaft: pale flames lick up out of it, and smoke winds upwards. Both stay behind the lantern, which he has to hit. */
    function burns(foe: Foe, down: number): void {
      const there = smooth(0.05, 0.3, down) * smooth(WELL.broken, WELL.broken - 0.5, down);
      const round = (a: number, r: number, y: number): Vec3 => [foe.x + Math.sin(foe.heading + a) * r, foe.y + y, foe.z + Math.cos(foe.heading + a) * r];
      // It rolls up in heaps that swell and are drawn thin again, and round them wind a few long curls.
      const HEAPS = 24;
      for (let i = 0; i < HEAPS; i++) {
        const k = (down * (0.55 + 0.05 * (i % 4)) + i * 0.618) % 1;
        const a = Math.PI + 1.7 * (((i * 0.382) % 1) * 2 - 1) + 0.5 * Math.sin(down * 1.3 + k * 3);
        const size = there * (0.42 + 0.5 * k) * smooth(0, 0.16, k) * smooth(1, 0.6, k);
        smoke.put("billow", round(a, 0.5 + 0.2 * k * Math.sin(i), 0.55 + 1.85 * k), [size, size * (1.05 + 0.2 * Math.sin(i * 2)), size], i * 2.1 + down * 1.1 + k * 2, 0.3 * Math.sin(i));
      }
      const CURLS = 7;
      for (let i = 0; i < CURLS; i++) {
        const k = (down * 0.62 + i / CURLS) % 1;
        const size = there * smooth(0, 0.3, k) * smooth(1, 0.65, k);
        smoke.put("wisp", round(Math.PI + 1.35 * Math.sin(i * 2.4), 0.45 + 0.2 * k, 0.75 + 1.5 * k), [size * 1.1, size * 1.15, size * 1.1], i * 1.9 + down * 2.2, 0.2 * Math.sin(i * 1.3 + down * 2));
      }
      const TONGUES = 12;
      for (let i = 0; i < TONGUES; i++) {
        const licks = 0.62 + 0.38 * Math.sin(down * (9 + (i % 3) * 2.3) + i * 2.1);
        const high = 1.5 * there * licks * smooth(2.4, 0.9, down) * (0.75 + 0.35 * Math.sin(i * 1.7));
        smoke.put("tongue", round(Math.PI + (i / (TONGUES - 1) - 0.5) * 4.4, 0.66, 0.66), [0.7 * there + 0.45 * high, high, 0.7 * there + 0.45 * high], i * 1.3 + 0.5 * Math.sin(down * 6 + i), 0.12 * Math.sin(down * 5 + i));
      }
    }
  },
});
