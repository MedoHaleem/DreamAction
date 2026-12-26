import "../../../src/levels/foes";
import { Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/fight";
import { HUSSAR, runsOf, tin_hussar, type TinHussar } from "../../../src/levels/foes/tin_hussar";
import { ahead, type Bolt, flatGap, type Foe, type World } from "../../../src/levels/world";
import { FINE_STROKES, hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, ring, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { DIES, TEETH } from "./tin_hussar-acts";

/** The lane of the Tin Hussar's charge, his cork, what flies off him, and everything of him that is heard. */

const [EMBER, AMBER, STEEL, CREAM, WINE, DUST, NIGHT] = ["#ff4a22", "#ffb02e", "#dfe6ff", "#d9cfb4", "#93303c", "#aab2cc", "#7a2a18"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];
const { cork: CORK, charge: CHARGE, whirl: WHIRL, beat: BEAT } = HUSSAR;

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const tooth = (at: number, loud = 0.9, pace = 1): Cue => [at, "clock-tick", loud, pace];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.05, "boss-creak", 0.8, 1.6], tooth(0.26, 1, 0.8), tooth(0.47, 1, 0.9), tooth(0.68, 1, 1), [0.9, "stone", 1, 1.2], [1.2, "weapon-switch", 0.7, 1.4], [1.32, "pursuer-step", 0.7, 1.5]],
  wakes: [tooth(0.13, 1.1, 0.7), tooth(0.23, 1.1, 0.8), tooth(0.33, 1.1, 0.9), [0.42, "boss-creak", 0.6, 1.6], [0.7, "stone", 1, 1.3], [0.9, "pursuer-step", 0.8, 1.5]],
  aim: [[0.03, "weapon-switch", 0.8, 1.1], tooth(0.2, 1, 0.9), [0.42, "weapon-switch", 1, 1.4], tooth(0.58, 1.1, 1.2), tooth(0.72, 1.1, 1.4)],
  shoot: [[0, "toy-shot", 1, 1.35], [0.03, "empty", 1.2, 0.7], [0.24, "step", 0.8, 0.8]],
  reload: [[0.3, "stone", 0.5, 1.5], [0.62, "empty", 0.8, 1.1], [0.8, "empty", 0.8, 1.2], [0.98, "empty", 0.9, 1.35], [1.4, "weapon-switch", 0.7, 1.3]],
  // Three taps of the drum, and the third is the last warning.
  windup: [[0.02, "weapon-switch", 0.8, 0.9], [0.2, "pursuer-step", 1, 1.3], [0.4, "pursuer-step", 1.1, 1.45], [0.6, "pursuer-step", 1.3, 1.6], [0.7, "boss-strings", 0.8, 1.5]],
  skid: [[0.01, "boss-creak", 0.9, 1.3], [0.05, "stone", 1, 1]],
  wind: [[0.1, "boss-slump", 0.7, 1.6], ...TEETH.map((at, i) => tooth(at, 1.3, 0.8 + i * 0.06)), [1.6, "weapon-switch", 0.9, 1.3], [1.68, "stone", 0.8, 1.3]],
  whirl: [[0.02, "boss-strings", 1.2, 1.5], [0.06, "boss-whirl", 1.1, 1.5], [0.3, "slash", 0.9, 1.3], [0.55, "slash", 0.9, 1.15], [0.85, "slash", 0.7, 0.95]],
  daze: [[0.1, "stone", 0.6, 1.4], [0.35, "stone", 0.6, 1.5], [0.55, "stone", 0.5, 1.6], [0.7, "stone", 0.4, 1.6], [1, "weapon-switch", 0.9, 1.2]],
  stagger: [[0.01, "teeth-bite", 0.8, 1.2], [0.4, "stone", 0.8, 1.3], [0.62, "stone", 0.6, 1.5]],
  flinch: [[0.01, "stone", 0.6, 1.6]],
  death: [...Array.from({ length: 7 }, (_, i): Cue => tooth(0.03 + 0.045 * i * (1 + i * 0.12), 1, 1.4 - i * 0.1)), [DIES.falls, "boss-creak", 0.7, 1.4], [DIES.lands, "boss-slump", 1.1, 1.3], [DIES.lands + 0.02, "stone", 1.3, 0.9], [DIES.again, "stone", 0.8, 1.3], [DIES.again + 0.12, "stone", 0.4, 1.6]],
};

interface Heard { act: string; t: number }
interface Stood { x: number; y: number; z: number; heading: number; long: number }

/** What flies out of his musket: tapered, with a dark head. */
function corkMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const rows = [[-0.11, 0.05], [-0.03, 0.075], [0.07, 0.095], [0.1, 0.085]] as const;
  loft(mesh, rows.map(([y, r]) => ring([0, y, 0], r, r, 9)), (r, i) => ({ color: hex(r === 0 ? "#8a6238" : i % 2 ? "#d2a470" : "#b98b5c"), map: FINE_STROKES }));
  return mesh;
}

export const effects: Effects = ({ thing, quick, burst, sound, shake }) => {
  const heard = new Map<number, Heard>();
  /** Where he stood as his charge began, and how long his lane is. */
  const stood = new Map<number, Stood>();
  /** The last places of every cork, for its trail. */
  const trails = new Map<number, V3[]>();
  const falls: { x: number; y: number; z: number; heading: number; t: number }[] = [];
  const corks = thing(corkMesh(), 10);
  let beats = 0;

  const plays = (act: string, at: { x: number; y: number; z: number }, from: number, now: number): void => {
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when) sound(name, at, loud, pace);
  };
  const dust = (at: { x: number; y: number; z: number }, count: number, fast = 2.6): void => burst([at.x, at.y + 0.04, at.z], count, DUST, fast, 0.07);

  const listen = (foe: Foe<TinHussar>, act: string, t: number | null, dt: number): number => {
    const last = heard.get(foe.id);
    const from = last?.act === act && (t === null || t >= last.t) ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    plays(act, foe, from, now);
    const passes = (when: number): boolean => from < when && now >= when;
    if (act === "rise" && now < 0.75 && Math.random() < 0.5) dust(ahead(foe, -0.4 - Math.random() * 0.8, (Math.random() - 0.5) * 0.7), 2);
    if ((act === "rise" && passes(0.9)) || (act === "wakes" && passes(0.7)) || (act === "wind" && passes(1.68))) dust(foe, 10);
    if (act === "shoot" && passes(0)) {
      const mouth = ahead(foe, CORK.from.ahead, CORK.from.left, CORK.from.up);
      burst([mouth.x, mouth.y, mouth.z], 9, DUST, 3, 0.08);
      burst([mouth.x, mouth.y, mouth.z], 5, EMBER, 3.6, 0.045);
    }
    if (act === "charge" && Math.random() < 0.5) dust(ahead(foe, -0.4), 1, 2);
    if (act === "skid" && now < 0.26 && Math.random() < 0.8) {
      dust(ahead(foe, 0.3), 1, 3.2);
      burst([foe.x, foe.y + 0.04, foe.z], 1, STEEL, 3, 0.03);
    }
    if (act === "wind") for (const at of TEETH) if (passes(at)) {
      const hole = ahead(foe, -0.3, 0, 1.25);
      burst([hole.x, hole.y, hole.z], 3, AMBER, 1.6, 0.035);
    }
    if (act === "whirl" && Math.random() < 0.5) burst([foe.x, foe.y + 0.04, foe.z], 1, STEEL, 3, 0.035);
    heard.set(foe.id, { act, t: now });
    return now;
  };

  /** The lane he will come down, as wide and as long as it is: it fills by thirds, one for every tap of his drum. */
  const lanes = (foe: Foe<TinHussar>, act: string, t: number, w: World, clock: number): void => {
    if (act !== "windup" && act !== "charge") return;
    if (act === "windup") stood.set(foe.id, { x: foe.x, y: foe.y, z: foe.z, heading: foe.heading, long: runsOf(flatGap(foe, w.hero)) + CHARGE.reach });
    const lane = stood.get(foe.id);
    if (!lane) return;
    if (act === "charge") lane.long = foe.own.runs + CHARGE.reach;
    const at = (forth: number, aside: number, up = 0.03): V3 => {
      const place = ahead(lane, forth, aside, up);
      return [place.x, place.y, place.z];
    };
    const share = act === "charge" ? 1 : Math.min(1, t / CHARGE.warn);
    const fixed = act === "charge" || share > CHARGE.aims;
    const burns = fixed ? 1.5 + 0.35 * Math.sin(clock * 40) : 0.85;
    // What lies behind him is over.
    const start = act === "charge" ? Math.max(0.4, foe.own.run) : 0.4;
    if (start >= lane.long) return;
    for (const side of [-1, 1]) quick.beam(at(start, side * CHARGE.wide), at(lane.long, side * CHARGE.wide), 0.06, EMBER, burns);
    quick.beam(at(lane.long, -CHARGE.wide), at(lane.long, CHARGE.wide), 0.06, EMBER, burns);
    const taps = act === "charge" ? 3 : t < 0.2 ? 0 : t < 0.4 ? 1 : t < 0.6 ? 2 : 3;
    const count = Math.max(3, Math.round(lane.long / 0.9));
    for (let i = 0; i < count; i++) {
      const forth = 0.5 + ((lane.long - 0.8) * (i + 0.5)) / count;
      if (forth < start) continue;
      const lit = i / count < taps / 3;
      for (const side of [-1, 1]) quick.beam(at(forth, side * CHARGE.wide * 0.72, 0.025), at(forth + 0.34, 0, 0.025), lit ? 0.09 : 0.05, lit ? EMBER : NIGHT, lit ? burns : 0.4);
    }
  };
  /** Where his musket points while he aims: a row of dashes that comes to rest before he fires. */
  const sights = (foe: Foe<TinHussar>, act: string, t: number, clock: number): void => {
    if (act !== "aim" || t < 0.42) return;
    const still = t > CORK.warn * CORK.aims;
    const from = ahead(foe, CORK.from.ahead, CORK.from.left, CORK.from.up);
    const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    for (let i = 0; i < 6; i++) {
      const [a, b] = [0.45 + i * 0.5 + (still ? 0 : (clock * 3) % 0.5), 0.62 + i * 0.5 + (still ? 0 : (clock * 3) % 0.5)];
      const fall = 0.05;
      quick.beam([from.x + sin * a, from.y - a * fall, from.z + cos * a], [from.x + sin * b, from.y - b * fall, from.z + cos * b], 0.03 * (1 - i / 8), EMBER, still ? 1.8 : 0.9);
    }
    quick.hoop([from.x, from.y, from.z], 0.05 + 0.12 * (1 - smooth(0.42, CORK.warn, t)), 0.02, EMBER, 1.6, 8);
  };
  /** What his bayonet and his stick leave in the air as he whirls. It hurts only his own kind, so nothing of it is ember. */
  const whirls = (foe: Foe, t: number): void => {
    const left = smooth(0.05, 0.2, t) * (1 - smooth(WHIRL.lasts - 0.4, WHIRL.lasts, t));
    if (left <= 0) return;
    for (const [side, r, high, color] of [[-1, WHIRL.reach - 0.15, 1.15, STEEL], [1, 0.95, 1.25, CREAM], [-1, 1.3, 1.1, AMBER]] as const) {
      let last: V3 | null = null;
      for (let i = 0; i <= 14; i++) {
        const way = foe.heading - 1.5 * (1 - i / 14) + (side * Math.PI) / 2;
        const now: V3 = [foe.x + Math.sin(way) * r, foe.y + high, foe.z + Math.cos(way) * r];
        if (last) quick.beam(last, now, 0.05 * (i / 14) * left, color, 1);
        last = now;
      }
    }
    quick.hoop([foe.x, foe.y + 0.035, foe.z], WHIRL.reach, 0.04, STEEL, 0.7 * left, 30);
  };
  const flies = (bolt: Bolt, k: number, clock: number): void => {
    const mix = (a: number, b: number): number => a + (b - a) * k;
    const at: V3 = [mix(bolt.was.x, bolt.x), mix(bolt.was.y, bolt.y), mix(bolt.was.z, bolt.z)];
    const line = trails.get(bolt.id) ?? [];
    const [head] = line;
    if (!head || Math.hypot(at[0] - head[0], at[1] - head[1], at[2] - head[2]) > 0.16) line.unshift(at);
    line.length = Math.min(line.length, 8);
    trails.set(bolt.id, line);
    const place = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(bolt.vx, bolt.vy, bolt.vz).normalize()));
    // After its bounce it tumbles.
    if (bolt.kind === "cork-back") place.multiply(new Matrix4().makeRotationX(clock * 17));
    corks.put(place.scale(new Vector3(1.35, 1.35, 1.35)).setPosition(...at));
    const way = Math.atan2(bolt.vx, bolt.vz);
    // A ring of ember about it, upright to its way, so that it is seen from the front.
    const count = 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + clock * 10;
      const [side, up] = [Math.sin(a) * bolt.r, Math.cos(a) * bolt.r];
      quick.box([at[0] + Math.cos(way) * side, at[1] + up, at[2] - Math.sin(way) * side], [0.1, 0.035, 0.035], EMBER, 1.9, [0, way, -a]);
    }
    let last = at;
    line.forEach((place, i) => {
      quick.beam(last, place, 0.07 * (1 - i / 8), EMBER, 1.5 * (1 - i / 9));
      last = place;
    });
  };

  return {
    draws: ["cork", "cork-back"],
    show({ w, k, hero, clock, dream, dt }) {
      for (const id of heard.keys()) if (!w.foes.some((foe) => foe.id === id)) {
        heard.delete(id);
        stood.delete(id);
      }
      for (const id of trails.keys()) if (!w.bolts.some((bolt) => bolt.id === id)) trails.delete(id);
      corks.clear();
      for (const bolt of w.bolts) if (bolt.kind === "cork" || bolt.kind === "cork-back") flies(bolt, k, clock);
      corks.show();
      for (const fallen of [...falls]) {
        const from = fallen.t;
        fallen.t += dt;
        plays("death", fallen, from, fallen.t);
        for (const [when, count] of [[DIES.lands, 16], [DIES.again, 6]] as const) if (from < when && fallen.t >= when) {
          // Along his whole length, with flakes of his paint.
          for (const far of [0.5, 1.1, 1.7]) {
            const place = ahead(fallen, 0, far, 0.06);
            burst([place.x, place.y, place.z], Math.ceil(count / 3), DUST, 2.8, 0.08);
            burst([place.x, place.y + 0.1, place.z], Math.ceil(count / 4), far > 1 ? WINE : CREAM, 3, 0.045);
          }
          if (count > 10) shake(0.3);
        }
        if (fallen.t > 2) falls.splice(falls.indexOf(fallen), 1);
      }
      let [first, near]: [Foe | null, number] = [null, Infinity];
      let marching = 0;
      for (const one of w.foes) {
        if (one.who !== "tin_hussar") continue;
        const foe = one as Foe<TinHussar>;
        const { act, t } = tin_hussar.doing(foe, w);
        const now = listen(foe, act, t, dt);
        lanes(foe, act, now, w, clock);
        sights(foe, act, now, clock);
        if (act === "whirl") whirls(foe, now);
        if (act !== "walk" && act !== "marks") continue;
        marching++;
        const far = Math.hypot(foe.x - hero.x, foe.z - hero.z);
        if (far < near) [first, near] = [foe, far];
      }
      // They march on one beat, so one drum is heard, and it is louder the more there are.
      const beat = Math.floor(dream / BEAT - 0.17);
      if (beat !== beats && first) {
        sound("pursuer-step", first, Math.min(0.75, 0.32 + marching * 0.1), beat % 4 === 0 ? 1.35 : beat % 2 ? 1.6 : 1.5);
        if (beat % 2 === 0) sound("stone", first, 0.22, 1.5);
      }
      beats = beat;
    },
    happen(event, w: World) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "tin_hussar";
      if (event.kind === "fall" && event.who === "tin_hussar" && event.by !== "away") {
        falls.push({ x: event.x, y: event.y, z: event.z, heading: event.heading, t: 0 });
        return false;
      }
      if (event.kind === "attack" && event.who === "tin_hussar") {
        burst([event.x, event.y, event.z], 8, EMBER, 3.6, 0.05);
        sound("slash", event, 1.2, 1.2);
        shake(0.8);
        return true;
      }
      if (event.kind === "bolt" && (event.bolt === "cork" || event.bolt === "cork-back")) {
        if (event.what === "burst") {
          burst([event.x, event.y, event.z], 6, EMBER, 2.6, 0.045);
          burst([event.x, event.y, event.z], 5, CREAM, 2.2, 0.04);
          sound("empty", event, 0.9, 0.9);
        }
        return true;
      }
      if (event.kind !== "own" || !event.what.startsWith("hussar ")) return false;
      const at: V3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "hussar drum": {
          // Off his drum, towards whoever shot: this is not where to shoot.
          const [x, z] = [w.hero.x - event.x, w.hero.z - event.z];
          const far = Math.hypot(x, z) || 1;
          burst([at[0] + (x / far) * 0.5, at[1] - 0.2, at[2] + (z / far) * 0.5], 4, STEEL, 3.6, 0.035);
          burst([at[0] + (x / far) * 0.5, at[1] - 0.2, at[2] + (z / far) * 0.5], 2, CREAM, 2.6, 0.04);
          sound("pursuer-step", event, 0.9, 1.5 + 0.1 * Math.random());
          return true;
        }
        case "hussar wild":
          burst(at, 22, AMBER, 5, 0.06);
          sound("weak", event, 1.3, 0.8);
          shake(0.5);
          return true;
        case "hussar mows":
          burst(at, 10, STEEL, 4, 0.05);
          sound("hit", event, 1.2, 0.9);
          shake(0.35);
          return true;
        case "hussar bounce":
          burst(at, 6, EMBER, 3, 0.045);
          sound("mirror-bounce", event, 0.7, 0.7);
          return true;
        case "hussar bumps":
          dust(event, 8, 3);
          sound("boss-land", event, 0.7, 1.5);
          shake(0.3);
          return true;
        default: return true;
      }
    },
  };
};
