import * as THREE from "three";
import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/fight";
import { HOUND, hound } from "../../../src/levels/foes/hound";
import { ahead, type Foe, smooth } from "../../../src/levels/world";
import { type Creature, Rig, strike } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { GALLOP } from "./hound-rig";
import { eyeOf, INK, theScratch, theSmudge } from "./hound-shape";

/** The Hound is drawn with charcoal, and rubs off: its circle stays on the floor for a while, and so does the place where it slid. */

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const GROWLS = "teeth-chatter";
const BITES = "teeth-bite";
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.02, "slash", 0.5, 1.7], [0.13, "slash", 0.45, 2], [0.23, "slash", 0.5, 1.5], [0.33, "slash", 0.45, 1.9], [0.44, "boss-creak", 0.8, 1.7], [0.63, "step", 1, 1.1], [0.66, "step", 1, 1.3], [0.8, GROWLS, 0.7, 1.3]],
  // Behind him, it can only be heard: the growl swells until it leaps.
  windup: [[0.02, "step", 1.2, 0.9], [0.05, GROWLS, 1.2, 0.6], [0.2, "windup", 1.2, 0.75], [0.34, GROWLS, 1.5, 0.5]],
  leap: [[0.01, "slash", 1.2, 0.8], [0.4, BITES, 0.9, 1.15], [0.45, "step", 1, 1], [0.48, "step", 1, 1.2]],
  // From the front it barks, twice.
  snarl: [[0.02, "step", 1.2, 0.85], [0.1, GROWLS, 1.1, 0.7], [0.31, BITES, 1.3, 0.55], [0.36, "windup", 0.9, 0.9], [0.47, BITES, 1.4, 0.5], [0.56, GROWLS, 1.3, 0.55]],
  snap: [[0.01, "slash", 1, 1.05], [0.34, BITES, 0.9, 1.25]],
  spring: [[0.28, "step", 0.9, 1], [0.33, "step", 0.9, 1.2], [0.4, "boss-creak", 0.5, 2]],
  recoil: [[0.26, "step", 0.8, 1.1], [0.31, "step", 0.8, 1.3], [0.4, "boss-creak", 0.5, 2]],
  sprawl: [[0.03, "stone", 0.9, 0.7], [0.5, "boss-creak", 1, 1.5], [0.52, "step", 1.1, 0.7], [0.78, "step", 0.5, 1.5], [0.94, "step", 0.5, 1.7], [1.14, "step", 0.45, 1.5], [1.6, "boss-creak", 0.7, 1.8], [1.68, "step", 0.8, 1.1], [1.76, "step", 0.8, 1.3]],
  flinch: [[0.01, "boss-creak", 0.7, 2.1]],
  stagger: [[0.01, "boss-creak", 1.2, 2.3], [0.12, "boss-creak", 0.9, 1.9], [0.3, "step", 1, 0.8], [0.6, "step", 0.7, 1.2]],
};
/** The parts of a stride at which its paws come down, how loud, and how high. */
const BEATS = [[0, 0.75, 1.15], [0.1, 0.6, 1.3], [0.42, 0.9, 0.95], [0.52, 0.7, 1.1]] as const;

interface Rub {
  x: number;
  y: number;
  z: number;
  heading: number;
  /** Compared with the stroke as drawn: how wide, how long. */
  wide: number;
  long: number;
  born: number;
  lasts: number;
  /** Scratched by one claw instead of rubbed off a paw. */
  thin?: boolean;
}
const MOST = 220;
/** The flare beside an eye, from the inside out: metres from, to, and thick. */
const FLARE = [[0, 0.05, 0.036], [0.045, 0.1, 0.028], [0.095, 0.16, 0.02], [0.155, 0.23, 0.013], [0.225, 0.32, 0.007]] as const;

interface Heard {
  act: string;
  t: number;
  beat: number;
  /** Metres it has slid since the last mark. */
  slid: number;
}

export const effectsOf = (creature: Creature): Effects => ({ thing, quick, burst, sound, shake }) => {
  const rig = new Rig(creature.bones);
  const [smudge, scratch] = [thing(theSmudge(), MOST), thing(theScratch(), MOST)];
  const heard = new Map<number, Heard>();
  /** Where its eyes were in the last pictures, for the streaks behind them. */
  const trails = new Map<number, V3[]>();
  let rubs: Rub[] = [];
  const place = new THREE.Matrix4();
  const [turn, spin, where, size] = [new THREE.Euler(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];

  const rub = (foe: Foe, born: number, side: number, forth: number, more: Partial<Rub> = {}): void => {
    const at = ahead(foe, forth, side);
    rubs.push({ x: at.x, y: foe.y, z: at.z, heading: foe.heading, wide: 0.65 + 0.35 * Math.abs(Math.sin(born * 31)), long: 0.6 + 0.4 * Math.abs(Math.sin(born * 17)), born, lasts: 2.6, ...more });
    if (rubs.length > MOST) rubs.shift();
  };

  const listen = (foe: Foe, act: string, t: number | null, dt: number, dream: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act;
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when) sound(name, foe, loud, pace);
    const stride = foe.way / GALLOP.stride + foe.id * 0.37;
    const beat = Math.floor(stride) * BEATS.length + BEATS.filter(([at]) => stride - Math.floor(stride) >= at).length;
    if (act.startsWith("run") && last && beat !== last.beat) {
      const which = (beat - 1 + BEATS.length) % BEATS.length;
      const [, loud, pace] = BEATS[which]!;
      sound("step", foe, loud, pace);
      const front = which > 1;
      rub(foe, dream, which % 2 ? 0.1 : -0.1, front ? 0.3 : -0.3, { long: front ? 0.28 : 0.36, wide: front ? 0.75 : 0.95 });
      if (which === 0) burst([foe.x, foe.y + 0.05, foe.z], 1, INK.smudge, 1.2, 0.04, 4);
    }
    let slid = 0;
    if (act === "sprawl" && now < HOUND.skids) {
      slid = (last?.slid ?? 0) + Math.hypot(foe.vx, foe.vz) * dt;
      if (slid > 0.16) {
        slid = 0;
        // Its paws scratch four lines beside each other, thinner as it comes to rest.
        const heading = Math.atan2(foe.vx, foe.vz);
        for (const [i, aside] of [-0.21, -0.08, 0.05, 0.19].entries()) {
          const [across, forth] = [aside + 0.015 * Math.sin(dream * 50 + i * 2), 0.05 * Math.sin(dream * 37 + i * 4)];
          const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
          rubs.push({ x: foe.x + cos * across + sin * forth, y: foe.y, z: foe.z - sin * across + cos * forth, heading, wide: 1.2 - 0.6 * (now / HOUND.skids), long: 1, born: dream, lasts: 4, thin: true });
        }
        burst([foe.x, foe.y + 0.06, foe.z], 1, INK.smudge, 1.8, 0.06, 4);
      }
    }
    heard.set(foe.id, { act, t: now, beat, slid });
    return now;
  };

  /** The lines it is drawn with run together on the floor before it gets up. */
  const sketch = (foe: Foe, t: number, dream: number): void => {
    const goes = 1 - smooth(0.5, 0.75, t);
    for (let i = 0; i < 9 && goes > 0; i++) {
      const come = smooth(i * 0.035, i * 0.035 + 0.12, t);
      if (come === 0) continue;
      const a = i * 2.4 + foe.id;
      const out = 0.75 + 0.45 * (1 - come);
      const [side, forth] = [Math.sin(a) * out * 0.62, Math.cos(a) * out];
      const at = ahead(foe, forth, side);
      put({ x: at.x, y: foe.y, z: at.z, heading: foe.heading + a + Math.PI / 2 + 0.2 * Math.sin(dream * 14 + i), wide: 0.9, long: 1, born: 0, lasts: 1 }, come * goes);
    }
  };
  const put = ({ x, y, z, heading, wide, long, thin }: Rub, k: number): void => {
    (thin ? scratch : smudge).put(place.compose(where.set(x, y + 0.012, z), spin.setFromEuler(turn.set(0, heading, 0)), size.set(wide * k, 1, long * (0.5 + 0.5 * k))));
  };

  return {
    show({ w, k, dream, dt }) {
      const mine = w.foes.filter(({ who }) => who === "hound");
      for (const id of heard.keys()) if (!mine.some((foe) => foe.id === id)) {
        heard.delete(id);
        trails.delete(id);
      }
      smudge.clear();
      scratch.clear();
      // A new dream has another clock.
      rubs = rubs.filter(({ born, lasts }) => dream >= born && dream - born < lasts);
      for (const one of rubs) put(one, 1 - smooth(one.lasts * 0.35, one.lasts, dream - one.born));
      for (const foe of mine) {
        const { act, t } = hound.doing(foe, w);
        const now = listen(foe, act, t, dt, dream);
        const seen: Foe = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        if (act === "rise") sketch(seen, now, dream);
        const warns = act === "windup" || act === "snarl";
        const leaps = act === "leap" || act === "snap";
        if (!warns && !leaps) {
          trails.delete(foe.id);
          continue;
        }
        strike(creature, rig, { act, t: now, time: dream, seed: foe.id, way: foe.way, speed: { ahead: 0, left: 0 } });
        const eyes = [1, -1].map((side): V3 => {
          const [left, up, forth] = rig.point("head", eyeOf(side));
          const at = ahead(seen, forth, left, up);
          return [at.x, at.y, at.z];
        });
        if (warns) {
          // Its eyes flare up to the sides, thick at the lid and thin at the end, and then stand still until it leaps.
          const flare = smooth(0.12, 0.25, now);
          const [across, along] = [Math.cos(foe.heading), -Math.sin(foe.heading)];
          for (const [i, [x, y, z]] of eyes.entries()) {
            const out = (i ? -1 : 1) * flare;
            const on = (far: number): V3 => [x + across * out * far * 0.92, y + (0.2 * far + 0.9 * far * far) * flare, z + along * out * far * 0.92];
            for (const [from, to, wide] of FLARE) quick.beam(on(from), on(to), wide * flare, INK.ember, 2.4);
          }
          continue;
        }
        // It still comes out of its crouch, and its head is not where the leap begins.
        if (now < 0.1) continue;
        const trail = trails.get(foe.id) ?? [];
        trail.push(eyes[0]!, eyes[1]!);
        while (trail.length > 8) trail.shift();
        trails.set(foe.id, trail);
        for (let i = 2; i < trail.length; i++) {
          const fresh = (i - 1) / (trail.length - 1);
          quick.beam(trail[i - 2]!, trail[i]!, 0.012 * fresh, INK.ember, 2.2 * fresh);
        }
      }
      smudge.show();
      scratch.show();
    },
    happen(event, w) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "hound";
      if (event.kind === "fall" && event.who === "hound") {
        // One last yelp, and what everybody gets.
        sound("boss-creak", event, 1.2, 1.8);
        burst([event.x, event.y + 0.5, event.z], 5, INK.smudge, 2.2, 0.06, 5);
        return false;
      }
      if (event.kind !== "own" || !event.what.startsWith("hound-")) return false;
      const at: V3 = [event.x, event.y, event.z];
      if (event.what === "hound-bites") {
        sound(BITES, event, 1.7, 0.75);
        sound("slash", event, 1, 0.6);
        burst(at, 6, INK.smudge, 2.6, 0.06, 5);
        burst([w.hero.x, w.hero.y + 0.9, w.hero.z], 3, INK.canvas, 2, 0.07, 4);
      } else {
        sound("boss-slump", event, 0.9, 1.7);
        burst([at[0], at[1] + 0.3, at[2]], 5, INK.canvas, 2.6, 0.08, 3);
        burst([at[0], at[1] + 0.06, at[2]], 9, INK.smudge, 3, 0.07, 5);
        shake(0.2);
      }
      return true;
    },
  };
};
