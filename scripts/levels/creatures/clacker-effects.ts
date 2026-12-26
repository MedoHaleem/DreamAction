import { FOES } from "../../../src/levels/foes";
import { clacker } from "../../../src/levels/foes/clacker";
import { timing } from "./clacker-rig";
import { leapLane, voiced } from "./terror-kit";

/** What the Clack-Dummy sounds like, and the laugh that comes from the wrong side. */

export const effects = voiced({
  who: "clacker", timing,
  cues: {
    walk: [[0.02, "step", 0.4, 0.7], [0.12, "teeth-chatter", 0.18, 1.5], [0.27, "step", 0.4, 0.62]], idle: [[0.72, "boss-creak", 0.3, 1.9], [1.76, "clock-tick", 0.6, 1.5], [1.9, "clock-tick", 0.6, 1.4]],
    rise: [[0, "blanket-cast", 0.8, 0.6], [0.5, "boss-creak", 0.6, 1.4], [0.8, "clock-tick", 0.8, 1.3]],
    windup: [[0.1, "clock-tick", 0.8, 1.3], [0.3, "boss-strings", 0.7, 1.5], [0.46, "boss-snap", 0.6, 1.5]],
    slap: [[0, "blanket-cast", 0.9, 1.3], [0.12, "strike", 0.9, 1.2], [0.17, "teeth-bite", 0.8, 1.2], [0.2, "strike", 0.8, 1.05]], rest: [[0.3, "boss-creak", 0.4, 1.6]],
    broken: [[0.3, "blanket-cast", 0.7, 1.1], [0.55, "stone", 0.5, 1.7], [0.95, "blanket-cast", 0.7, 1.2], [1.4, "blanket-cast", 0.7, 1], [1.85, "boss-creak", 0.7, 1.4]],
  },
  breaks: [[0, "boss-snap", 1, 1.2], [0.0, "teeth-chatter", 0.9, 0.6]],
  warns: (quick, foe, done) => leapLane(quick, foe, clacker.tune, done),
  more: ({ sound }) => {
    const laughs = new Map<number, number>();
    return {
      show({ w, hero }) {
        for (const foe of w.foes) {
          if (foe.who !== "clacker") continue;
          const { act, t } = FOES.clacker.doing(foe, w);
          const [last, now] = [laughs.get(foe.id) ?? -1, act === "windup" ? (t ?? 0) : -1];
          // Its laugh comes from behind him, and lies.
          const behind = { x: hero.x - Math.sin(hero.yaw) * 3, y: hero.y + 1.6, z: hero.z - Math.cos(hero.yaw) * 3 };
          for (const [at, pace, loud] of [[0, 1.25, 1], [0.24, 1.05, 0.9]] as const) if (last < at && now >= at) sound("teeth-chatter", behind, loud, pace);
          laughs.set(foe.id, now);
        }
        for (const id of laughs.keys()) if (!w.foes.some((foe) => foe.id === id)) laughs.delete(id);
      },
    };
  },
});
