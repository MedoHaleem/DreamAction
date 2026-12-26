import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/fight";
import { CASE, PEEK, stanceOf, TRUNK, trunk } from "../../../src/levels/foes/trunk";
import { ahead, type Foe } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { Effects } from "../things";
import { STRIDE } from "./trunk-form";

/** What the Trunk does to the ground, to his coat and to the ear. */

const [EMBER, DUST, BRASS] = [hex("#ff4a22"), hex("#aab2cc"), hex("#b3945a")];
const COAT = [hex("#1f4a94"), hex("#2a5cad"), hex("#183a78")] as const;
const share = (x: number): number => x - Math.floor(x);

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const CLAPS = "teeth-bite";
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  hide: [[PEEK.from, "boss-creak", 0.45, 1.6], [PEEK.to - 0.02, "weapon-switch", 0.5, 0.8]],
  rise: [[0.16, "boss-creak", 0.8, 1.4], [0.72, "pursuer-step", 1.3, 1], [0.74, CLAPS, 0.9, 0.65], [0.92, "step", 0.8, 0.8]],
  wake: [[0.03, "boss-creak", 1.4, 1.35], [0.4, "step", 1.3, 1.1], [0.45, "step", 1.2, 0.95], [0.49, "step", 1.2, 1.2], [0.54, "step", 1.2, 1], [0.55, "boss-creak", 1, 0.9], [0.89, CLAPS, 1.1, 0.75]],
  windup: [[0.01, "windup", 1.2, 1.15], [0.16, "boss-creak", 1.4, 1.15]],
  pounce: [[0.01, "slash", 1.3, 0.65]],
  hold: [[0.17, "boss-creak", 1, 1.6], [0.44, "boss-creak", 1.1, 1.45], [0.71, "boss-creak", 1.3, 1.3]],
  gulp: [[0.05, "boss-creak", 1, 1.5], [0.32, CLAPS, 1.3, 0.7], [0.35, "pursuer-step", 0.8, 1.3], [0.44, CLAPS, 0.6, 0.9], [0.58, "boss-creak", 0.7, 0.7], [0.69, CLAPS, 0.5, 1.1]],
  sprawl: [[0.13, CLAPS, 0.8, 0.6], [0.5, "boss-creak", 0.7, 1.2], [0.84, "step", 1, 0.9], [0.95, "step", 1, 1.1], [1.08, CLAPS, 1.1, 0.75]],
  torn: [[0.12, "boss-creak", 1.1, 1.5], [0.45, "boss-creak", 0.7, 1.6], [0.96, "pursuer-step", 0.8, 1.3], [1.07, CLAPS, 1.1, 0.75]],
  stagger: [[0.02, "boss-creak", 1.1, 1.2], [0.16, "step", 0.9, 1], [0.18, CLAPS, 1, 0.8], [0.28, "step", 0.9, 1.1], [0.32, "boss-creak", 0.8, 1.5], [0.53, "pursuer-step", 1.1, 1.1], [0.66, CLAPS, 0.6, 1]],
};

/** A point of its case now, in the world. */
function onCase(foe: Foe, act: string, t: number, x: number, y: number, z: number): V3 {
  const { up, forth, nod } = stanceOf(act, t);
  const [a, dy] = [(nod * Math.PI) / 180, y - CASE.up];
  const at = ahead(foe, dy * Math.sin(a) + z * Math.cos(a) + forth, x, CASE.up + dy * Math.cos(a) - z * Math.sin(a) + up);
  return [at.x, at.y, at.z];
}

interface Heard {
  act: string;
  t: number;
  bounds: number;
  taps: number;
}

export const effects: Effects = ({ quick, burst, sound, shake }) => {
  const heard = new Map<number, Heard>();
  const mine = (w: { foes: readonly Foe[] }): readonly Foe[] => w.foes.filter(({ who }) => who === "trunk");
  const dust = (at: { x: number; y: number; z: number }, count: number, fast: number): void => {
    for (const [x, z] of [[0.45, 0.3], [-0.45, 0.3], [0.45, -0.3], [-0.45, -0.3]] as const) burst([at.x + x, at.y + 0.06, at.z + z], count, DUST, fast, 0.1, 5);
  };

  const listen = (foe: Foe, act: string, t: number | null, dt: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act;
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    // What waits goes round and round.
    const [a, b] = act === "hide" ? [share(from / PEEK.round) * PEEK.round, share(now / PEEK.round) * PEEK.round] : [from, now];
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (a < when && b >= when) sound(name, foe, loud, pace);
    if (act === "rise" && a < 0.735 && b >= 0.735) {
      dust(foe, 5, 2.6);
      shake(0.35);
    }
    const bounds = Math.floor((foe.way / STRIDE + foe.id * 0.37) * 2);
    if (act === "scuttle" && same && bounds !== last.bounds) {
      sound("step", foe, 1.1, 0.85 + 0.3 * (bounds % 2 ? 1 : 0));
      burst([foe.x, foe.y + 0.05, foe.z], 2, DUST, 1.2, 0.06, 4);
    }
    // Its fingers on the floor, each time one of them falls.
    const round = share(now / 2.4 + foe.id * 0.37);
    const taps = act === "idle" && round > 0.4 && round < 0.86 ? Math.floor((round - 0.38) / 0.04) : -1;
    if (taps >= 0 && taps !== last?.taps && taps % 4 !== 3) sound("step", foe, 0.35, 1.5);
    heard.set(foe.id, { act, t: now, bounds, taps });
    return now;
  };

  /** The skirt of his coat, from its hem into the shut mouth: narrow folds that fan out and hang through between two hauls. */
  const FOLDS = 6;
  const coat = (foe: Foe, act: string, t: number, hero: { x: number; y: number; z: number }, dream: number): void => {
    const [bx, , bz] = onCase(foe, act, t, 0, 0.68, 0.2);
    const [dx, dz] = [hero.x - bx, hero.z - bz];
    const far = Math.hypot(dx, dz) || 1;
    const slack = 0.6 + 0.4 * Math.cos((t - TRUNK.snaps) * 23);
    for (let i = 0; i < FOLDS; i++) {
      const across = i / (FOLDS - 1) - 0.5;
      const from: V3 = [hero.x - (dx / far) * 0.17 + (dz / far) * across * 0.2, hero.y + 0.65 + 0.025 * (i % 2), hero.z - (dz / far) * 0.17 - (dx / far) * across * 0.2];
      const to = onCase(foe, act, t, -across * 0.6, 0.69, 0.19);
      const at = (k: number): V3 => {
        const hangs = 4 * k * (1 - k) * (0.06 * slack + 0.012 * Math.sin(dream * 50 + i * 2));
        return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - hangs, from[2] + (to[2] - from[2]) * k];
      };
      for (let n = 0; n < 4; n++) quick.beam(at(n / 4), at((n + 1.08) / 4), 0.05, i % 2 ? COAT[2] : COAT[0]);
    }
  };

  return {
    show({ w, k, hero, dream, dt }) {
      const here = mine(w);
      for (const id of heard.keys()) if (!here.some((foe) => foe.id === id)) heard.delete(id);
      for (const foe of here) {
        const { act, t } = trunk.doing(foe, w);
        const now = listen(foe, act, t, dt);
        const seen: Foe = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        if (act === "windup" || act === "pounce" || act === "sprawl" || act === "torn") {
          // Embers fly up out of it as long as it stands open.
          const { gape } = stanceOf(act, now);
          const many = gape > 40 ? (act === "windup" || act === "pounce" ? 9 : 4) : 0;
          for (let i = 0; i < many; i++) {
            const life = share(dream * (1.1 + (i % 3) * 0.35) + i * 0.37);
            const [x, , z] = [Math.sin(i * 2.4 + Math.floor(dream * 1.1 + i * 0.37)) * 0.3, 0, Math.cos(i * 1.9) * 0.16];
            const [px, py, pz] = onCase(seen, act, now, x + 0.05 * Math.sin(dream * 7 + i), 0.66, z);
            const size = 0.036 * Math.sin(Math.PI * life);
            quick.box([px, py + life * 0.75, pz], [size, size * 1.7, size], EMBER, 2.2, [dream * 5 + i, i, 0]);
          }
        }
        if (act === "hold" && now >= TRUNK.snaps) {
          coat(seen, act, now, hero, dream);
        }
        if (act === "torn" || (act === "gulp" && now < 0.31)) {
          // What it got of it.
          const size = act === "gulp" ? 1 + now : 1;
          for (const [i, color] of COAT.entries()) {
            const a = onCase(seen, act, now, 0.02 + i * 0.07, 0.7, 0.29);
            const flap = Math.sin(dream * 17 + i * 1.7);
            const b = onCase(seen, act, now, 0.03 + i * 0.09 + flap * 0.03, 0.7 - 0.13 * size, 0.34 + 0.03 * flap);
            quick.beam(a, b, 0.075 * size, color);
          }
        }
      }
    },
    happen(event, w) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "trunk";
      if (event.kind !== "own" || !event.what.startsWith("trunk-")) return false;
      const at: V3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "trunk-clang":
          burst(at, 6, BRASS, 3.4, 0.05);
          sound("weapon-switch", event, 1.1, 1.5);
          break;
        case "trunk-bites":
          sound(CLAPS, event, 1.7, 0.8);
          sound("boss-snare", event, 1.1, 1.2);
          burst(at, 7, COAT[1], 2.4, 0.07, 6);
          break;
        case "trunk-torn":
          sound("slash", event, 1.3, 0.55);
          burst([w.hero.x, w.hero.y + 0.8, w.hero.z], 5, COAT[1], 2.4, 0.09, 4);
          burst(at, 9, COAT[0], 3, 0.09, 4);
          break;
        case "trunk-lands":
          sound("pursuer-step", event, 1.6, 0.85);
          sound("boss-slump", event, 0.8, 1.4);
          dust(event, 5, 3.2);
          shake(0.5);
          break;
        default:
      }
      return true;
    },
  };
};
