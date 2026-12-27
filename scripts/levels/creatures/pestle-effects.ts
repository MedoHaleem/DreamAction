import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/banisher";
import { HOP, type Mortar, PESTLE, pestle, stares, strikesOn } from "../../../src/levels/foes/pestle";
import { ahead, type Foe, sees, type World, type Zone } from "../../../src/levels/world";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { createActs, type Cues, stretchOf } from "../cues";
import type { Effects } from "../things";
import { DIES } from "./pestle-acts";
import { createPowder, luck, type Powder } from "./pestle-powder";
import { TURN } from "./terror-kit";

/** The ring that runs from the Pestle's blow, its powder on the floor and in the air, and everything of it that is heard. */

const [EMBER, AMBER, MARBLE, SHADE, MINT, BRONZE] = ["#ff4a22", "#ffb02e", "#e6e4e4", "#8b899a", "#62d3a3", "#93683f"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];
const { stamp, ring, cloud, spill, sneezes, blast } = PESTLE;

const CUES: Cues = {
  idle: [[3.28, "stone", 0.5, 0.8], [3.72, "stone", 0.4, 0.85]],
  rise: [[0, "rise", 0.8, 0.8], [0.1, "boss-creak", 0.7, 0.9], [0.66, "boss-land", 1, 1.1], [0.66, "stone", 1, 0.7]],
  windup: [[0.02, "stone", 0.8, 0.7], [0.24, "boss-creak", 1, 1.1], [0.66, "weapon-switch", 0.6, 0.6]],
  stamp: [[0.01, "slash", 0.9, 0.6]],
  rest: [[0.44, "boss-creak", 0.6, 1.4], [0.76, "boss-snap", 0.7, 0.8], [0.8, "stone", 0.9, 0.9], [1.2, "stone", 0.7, 0.75]],
  grind: [[0.04, "stone", 0.7, 0.9], [0.28, "slash", 0.4, 0.6], [0.48, "stone", 1, 0.6], [0.62, "mirror-bounce", 0.35, 0.4], [0.72, "stone", 0.7, 0.5], [0.92, "stone", 0.8, 0.45], [1.1, "stone", 0.7, 0.5]],
  puff: [[0.1, "blanket-cast", 1, 0.8], [0.1, "stone", 1, 0.6]],
  settle: [[0.24, "stone", 0.5, 1.1], [0.77, "stone", 0.9, 0.75]],
  flinch: [[0.01, "stone", 0.7, 1.4]],
  stagger: [[0.01, "boss-creak", 0.7, 1.2], [0.2, "stone", 0.9, 0.9], [0.64, "stone", 0.7, 0.8]],
  // Two breaths and what comes of them.
  broken: [[0.02, "blanket-cast", 0.9, 1.1], [0.28, "sleeper-gasp", 0.7, 1.3], [0.6, "sleeper-gasp", 0.9, 1.6], [1.5, "stone", 0.7, 0.8], [1.8, "stone", 0.6, 0.9], [2.4, "stone", 0.8, 0.75]],
  death: [[0.02, "boss-creak", 0.9, 0.8], [DIES.falls, "boss-snap", 0.9, 0.7], [DIES.lands, "boss-land", 1.2, 0.9], [DIES.lands + 0.02, "collapse-burst", 1, 0.9], [0.92, "stone", 0.9, 0.6]],
};

/** The powder on a floor, heap by heap: where it lies as a share of the radius, how high in metres, how wide. Low enough that he looks over it. */
const HEAPS = Array.from({ length: 26 }, (_, i) => {
  const rim = i < 14;
  return { a: i * 2.4 + 0.4 * luck(i), far: rim ? 0.72 + 0.2 * luck(i + 3) : 0.62 * Math.sqrt((i - 13) / 13), up: rim ? 0.1 + 0.1 * luck(i + 7) : 0.2 + 0.42 * luck(i + 11), size: rim ? 0.42 + 0.2 * luck(i + 5) : 0.6 + 0.3 * luck(i + 9), way: rim ? 0.12 : i % 2 ? 0.25 : -0.2 };
});

interface Fallen { x: number; y: number; z: number; heading: number; t: number }

export const effects: Effects = ({ thing, quick, burst, sound, shake }) => {
  const acts = createActs<{ hops: number }>(sound, CUES);
  const powder = createPowder({ thing });
  let falls: Fallen[] = [];

  /** Slabs of the floor that jump up along the ring, and its edge, which is where it strikes. Behind a wall there is none of it. */
  const waves = (w: World, zone: Zone, dt: number, k: number): void => {
    const r = Math.min(ring.reach, zone.r! + ring.fast * k * (1 / 60));
    const left = 1 - 0.55 * smooth(ring.reach * 0.55, ring.reach, r);
    const count = Math.min(44, Math.ceil(10 + r * 7));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TURN;
      const at = (far: number, up: number): V3 => [zone.x + Math.sin(a) * far, zone.y + up, zone.z + Math.cos(a) * far];
      const [x, , z] = at(r, 0);
      if (!sees(w, zone, { x, y: zone.y, z }, 0.3)) continue;
      const long = ((TURN * r) / count) * 0.94;
      const high = (0.2 + 0.16 * luck(i + 3)) * left;
      quick.box(at(r - 0.03, 0.05), [long, 0.09, 0.09], EMBER, 1.7 * left, [0, a, 0]);
      quick.box(at(r - 0.18, high * 0.45), [long * 0.82, high, 0.1], i % 3 ? MARBLE : SHADE, 0.4, [0.5 + 0.3 * luck(i), a, 0.25 * (luck(i + 9) - 0.5)]);
      if (Math.random() < dt * 2.2) burst(at(r - 0.2, 0.1), 1, SHADE, 1.6, 0.05);
    }
  };
  /** Where a cloud will be: a rim that closes, and fills as its time comes. Then the powder itself. */
  const lies = (zone: Zone, clock: number, what: Powder): void => {
    const [r, over] = [zone.r!, zone.warn + zone.lasts];
    const harms = what === "mint";
    const on = smooth(zone.warn - 0.06, zone.warn + 0.3, zone.t);
    const goes = smooth(over, over - 0.9, zone.t);
    const near = zone.warn > 0 ? Math.min(1, zone.t / zone.warn) : 1;
    if (harms) {
      // It grows thin at its end instead of dark: an ember that does not shine is black.
      if (goes > 0.1) quick.hoop([zone.x, zone.y + 0.03, zone.z], r, 0.07 * goes, EMBER, on > 0 ? 0.75 : 1.2 + 0.3 * Math.sin(clock * 24), 24);
      if (near < 1) quick.hoop([zone.x, zone.y + 0.03, zone.z], Math.max(0.1, r * near), 0.05, EMBER, 1.5, 18);
      // Before it is there, it trickles down on him.
      for (let i = 0; i < 9 && near < 1; i++) {
        const [a, fall] = [i * 2.4 + clock, (clock * 1.1 + luck(i)) % 1];
        const far = r * Math.sqrt(luck(i + 5));
        quick.box([zone.x + Math.sin(a) * far, zone.y + 2.1 * (1 - fall), zone.z + Math.cos(a) * far], [0.045, 0.045, 0.045], MINT, 0.5, [clock * 3 + i, i, 0]);
      }
    }
    if (on <= 0) return;
    HEAPS.forEach(({ a, far, up, size, way }, i) => {
      const there = on * smooth(0, 1, goes * 1.6 - 0.6 * luck(i + 30));
      const turn = a + clock * way;
      const out = far * r * (0.4 + 0.6 * smooth(0, 0.5, zone.t - zone.warn));
      const s = size * there * (0.72 + 0.28 * (r / cloud.r)) * (1 + 0.08 * Math.sin(clock * 1.5 + i * 2.1));
      powder.put(what, [zone.x + Math.sin(turn) * out, zone.y + up * there + 0.05 * Math.sin(clock + i * 1.7), zone.z + Math.cos(turn) * out], s, s * 0.7, i * 1.9 + clock * (i % 2 ? 0.4 : -0.35));
    });
  };

  const listen = (foe: Foe<Mortar>, act: string, t: number | null, dt: number, clock: number): void => {
    const heard = acts.hear(foe, act, t, dt, { round: act === "idle" ? 5.2 : undefined });
    const { now, passes, own } = heard;
    const over = (up: number, forth = 0): Vec3 => { const p = ahead(foe, forth); return [p.x, foe.y + up, p.z]; };
    if (act === "hop") {
      const hops = Math.floor(foe.own.trod / HOP.long);
      if (own.hops !== undefined && hops > own.hops) {
        sound("pursuer-step", foe, 0.95, 0.75);
        sound("stone", foe, 0.5, 0.7);
        burst(over(0.05), 5, SHADE, 1.8, 0.05);
      }
      own.hops = hops;
    }
    if (act === "rise" && passes(0.66)) {
      burst(over(0.06), 16, SHADE, 3, 0.07);
      powder.throws("mint", over(1.7), 4, { fast: 0.8, up: 0.9, big: 0.35 });
      shake(0.25);
    }
    if (act === "windup") {
      // Where the pestle will come down.
      const at = strikesOn(foe);
      const done = Math.min(1, now / stamp.warn);
      quick.hoop([at.x, foe.y + 0.03, at.z], 0.3, 0.07, EMBER, 1 + done, 12);
      quick.hoop([at.x, foe.y + 0.03, at.z], 0.3 + 0.9 * (1 - done), 0.05, EMBER, 0.5 + 1.2 * done, 20);
    }
    if (act === "rest" && passes(0.8)) {
      const at = strikesOn(foe);
      burst([at.x, foe.y + 0.05, at.z], 8, MARBLE, 2.2, 0.05);
    }
    if (act === "grind" && now > 0.5 && Math.random() < dt * 9) powder.throws("mint", over(1.6), 1, { fast: 0.5, up: 0.7, big: 0.28, lasts: 0.6 });
    if (stares(foe)) {
      // Its look goes forwards: this is the way to its eye.
      const eye = ahead(foe, 0.8, 0, 0.97);
      if (Math.random() < dt * 14) burst([eye.x, eye.y, eye.z], 1, AMBER, 1.2, 0.035);
      quick.hoop([eye.x, foe.y + 0.03, eye.z], 0.16 + 0.03 * Math.sin(clock * 16), 0.03, AMBER, 1.2, 10);
    }
    if ((act === "puff" && passes(0.1)) || (act === "grind" && foe.mood === "lunge" && passes(0.62))) powder.throws("mint", over(1.7), 7, { fast: 1.5, up: 2.2, big: 0.5, lasts: 0.7 });
    // It draws the powder up before it sneezes.
    if (act === "broken" && now < sneezes && Math.random() < dt * 16) powder.throws("pale", over(1.5, 0.5), 1, { fast: 0.7, up: 0.8, big: 0.35, lasts: 0.5 });
  };

  return {
    draws: [ring.kind, cloud.kind, spill.kind],
    show({ w, k, clock, dt, eye }) {
      acts.keep(w.foes);
      powder.begin([eye[0], eye[1], eye[2]]);
      for (const zone of w.zones) {
        if (zone.kind === ring.kind) waves(w, zone, dt, k);
        if (zone.kind === cloud.kind) lies(zone, clock, "mint");
        if (zone.kind === spill.kind) lies(zone, clock, "pale");
      }
      for (const one of w.foes) {
        if (one.who !== "pestle") continue;
        const foe = one as Foe<Mortar>;
        const { act, t } = pestle.doing(foe, w);
        listen(foe, act, t, dt, clock);
      }
      for (const fallen of falls) {
        const stretch = stretchOf(fallen.t, (fallen.t += dt));
        acts.play("death", fallen, stretch);
        if (!stretch.passes(DIES.lands)) continue;
        // It lies on its right side, and what was in it runs out there.
        const at = ahead(fallen, 0, -1.1, 0.25);
        powder.throws("pale", [at.x, at.y, at.z], 14, { fast: 2.4, up: 0.8, big: 0.75, lasts: 1.2 });
        burst([at.x, at.y, at.z], 14, MARBLE, 3.6, 0.09);
        burst([at.x, at.y, at.z], 6, BRONZE, 3, 0.06);
        shake(0.45);
      }
      falls = falls.filter(({ t }) => t < DIES.seconds);
      powder.end(dt);
    },
    happen(event) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "pestle";
      if (event.kind === "fall" && event.who === "pestle" && event.by !== "away") {
        falls.push({ x: event.x, y: event.y, z: event.z, heading: event.heading, t: 0 });
        return false;
      }
      if (event.kind === "attack" && event.who === "pestle") {
        burst([event.x, event.y + 0.05, event.z], 16, MARBLE, 4.2, 0.08);
        burst([event.x, event.y + 0.05, event.z], 10, EMBER, 4.6, 0.05);
        sound("sleeper-slam", event, 1.1, 1.2);
        sound("pursuer-slam", event, 1, 0.8);
        shake(0.7);
        return true;
      }
      if (event.kind !== "own" || !event.what.startsWith("pestle ")) return false;
      const at: Vec3 = [event.x, event.y, event.z];
      if (event.what === "pestle clinks") {
        burst(at, 4, MARBLE, 3, 0.035);
        sound("stone", event, 0.8, 1.5 + 0.2 * Math.random());
      } else if (event.what === "pestle breaks") {
        burst(at, 22, AMBER, 5, 0.06);
        powder.throws("pale", [at[0], at[1] + 0.7, at[2]], 12, { fast: 2, up: 1, big: 0.7, lasts: 1 });
        sound("weak", event, 1.3, 0.7);
        shake(0.4);
      } else if (event.what === "pestle sneezes") {
        powder.throws("pale", at, 16, { fast: blast.r * 1.9, up: 0.6, big: 0.7, lasts: 0.9 });
        burst(at, 14, MINT, 6, 0.06);
        sound("phone-blast", event, 0.9, 1.3);
        sound("collapse-burst", event, 1, 1.3);
        shake(0.5);
      }
      return true;
    },
  };
};
