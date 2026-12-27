import "../../../src/levels/foes";
import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { castRay, footing } from "../../../src/levels/ground";
import { ARMS, GEM, holdOf, HUB, LUSTRE, lustre, type LustreOwn, onAxis, TIPS } from "../../../src/levels/foes/lustre";
import { ahead, clamp, type Foe, near, smooth, type Spot } from "../../../src/levels/world";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { lerp } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects } from "../things";
import { createShine, type Shine } from "./lustre-light";
import { type Candles, createRoomLight, GOES } from "./lustre-room";
import { C, crystalMesh, LINK, linkMesh } from "./lustre-shape";
import { ease } from "./motion";
import { T } from "./terror-kit";

/** Its chain, its light, its crystals on their way down and what is left of them, and what one hears of brass and cut glass. */

const CUES: Cues = {
  idle: [[0.6, "boss-creak", 0.28, 1.9], [2.7, "clock-tick", 0.3, 2.4]],
  creep: [[0.1, "clock-tick", 0.42, 2.1], [0.42, "boss-creak", 0.3, 2.3], [0.75, "clock-tick", 0.36, 2.5]],
  rise: [[0.02, "boss-strings", 0.5, 1.5], [0.3, "teeth-chatter", 0.6, 2], [0.86, "clock-bell", 0.35, 2.6]],
  wake: [[0.05, "teeth-chatter", 0.8, 1.9], [0.2, "boss-creak", 0.8, 1.5], [0.62, "boss-creak", 0.7, 1.8], [0.95, "clock-bell", 0.4, 2.3]],
  windup: [[0.02, "boss-creak", 0.7, 1.4], [0.18, "windup", 0.9, 1.6], [0.5, "teeth-chatter", 0.7, 2.2], [0.86, "clock-bell", 0.55, 2.1]],
  rest: [[0.2, "boss-creak", 0.6, 1.2], [0.6, "clock-tick", 0.4, 2]],
  lie: [[0.35, "teeth-chatter", 0.8, 1.6], [1, "boss-creak", 0.6, 1.7], [1.7, "clock-tick", 0.6, 1.8], [2.4, "teeth-chatter", 0.9, 1.8]],
  right: [[0.05, "boss-creak", 0.9, 1.3], [0.58, "step", 1, 0.9]],
  climb: [[0.1, "boss-strings", 0.6, 1.8], [0.35, "boss-creak", 0.7, 1.7], [0.85, "boss-creak", 0.7, 1.9], [1.3, "clock-bell", 0.4, 2.5]],
};
const ROUNDS: Readonly<Record<string, number>> = { idle: 4, creep: 1.1 };

const [EMBER, GLASS, SHADE]: readonly Rgb[] = [T.ember.color, hex("#eaf4ff"), hex("#9fb2c6")];
/** Metres of chain that are drawn where no ceiling holds it: above that it is lost in the dark. */
const CHAIN = 4.2;
const SPACED = LINK * 0.86;
/** How strongly its candles light the room, as a lamp of a level would, and in how many directions it is asked where the walls are. */
const [ROOM, RAYS] = [3, 40];

interface Seen {
  /** The lower end of its chain, and how fast that is, and where the chain comes from. */
  end: Spot;
  fast: { x: number; z: number };
  over: { x: number; z: number };
  loose: number;
  ceiling: number;
  asked: number;
  /** How far its candles shine in each direction before a wall stops them, and which was measured last. */
  free: number[];
  round: number;
}
interface Fallen extends Spot { since: number; turn: number; lean: number }

export const effects: Effects = ({ view, thing, quick, burst, sound, shake }) => {
  const acts = createActs(sound, CUES);
  const [crystal, link] = [thing(crystalMesh(), 24), thing(linkMesh(), 160)];
  const shine = createShine(view);
  const room = createRoomLight(view);
  const seen = new Map<number, Seen>();
  let fallen: Fallen[] = [];
  let now = 0;
  const [place, turn, tilt, size, at] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const [down, way, upright] = [new THREE.Vector3(0, -1, 0), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];

  /** The chain hangs from above, late and in a slight bow, and every other link stands across. */
  const hangs = (one: Seen): void => {
    const long = Math.min(CHAIN, one.ceiling - one.end.y);
    for (let i = 0; i * SPACED < long && i < 40; i++) {
      const k = (i * SPACED) / CHAIN;
      const [x, z] = [lerp(one.end.x, one.over.x, k * (2 - k)), lerp(one.end.z, one.over.z, k * (2 - k))];
      const thin = one.ceiling - one.end.y > CHAIN ? 1 - smooth(0.55, 1, k) : 1;
      link.put(place.compose(at.set(x, one.end.y + (i + 0.45) * SPACED, z), turn.setFromAxisAngle(upright, (i % 2) * 1.57 + 0.3), size.setScalar(Math.max(0.05, thin))));
    }
  };

  return {
    draws: ["lustre-fall"],
    show({ w, k, dream, dt }) {
      now = dream;
      const mine = w.foes.filter(({ who }) => who === "lustre") as Foe<LustreOwn>[];
      const lights: Shine[] = [];
      const candles: Candles[] = [];
      for (const one of [crystal, link]) one.clear();
      acts.keep(mine, (id) => seen.delete(id));
      const floorNear = (y: number) => (x: number, z: number): number | null => footing(w, { x, y: y + 0.5, z }, 0.2)?.y ?? null;

      for (const foe of mine) {
        const { own } = foe;
        const { act, t } = lustre.doing(foe, w);
        const { passes } = acts.hear(foe, act, t, dt, ROUNDS[act] ? { round: ROUNDS[act]! } : {});
        const drawn = { heading: foe.heading, x: lerp(foe.was.x, foe.x, k), y: lerp(foe.was.y, foe.y, k), z: lerp(foe.was.z, foe.z, k) };
        const hold = holdOf(act, t ?? 0);
        if (act === "rise") hold.up += 1.5 * (1 - ease(0.05, 0.85, t!));

        // ---- Its chain.
        const hook = onAxis(drawn, hold, HUB + 0.52);
        const one: Seen = seen.get(foe.id) ?? { end: { ...hook }, fast: { x: 0, z: 0 }, over: { x: hook.x, z: hook.z }, loose: 0, ceiling: 0, asked: -9, free: [], round: 0 };
        seen.set(foe.id, one);
        if (dream - one.asked > 0.4) {
          [one.asked, one.ceiling] = [dream, hook.y + castRay(w, [drawn.x, drawn.y + 1, drawn.z], [0, 1, 0], 14).far - (hook.y - drawn.y - 1)];
        }
        const off = act === "stagger" || act === "lie" || act === "right";
        one.loose = off ? one.loose + dt : 0;
        one.over.x = near(one.over.x, drawn.x, 0.35, dt);
        one.over.z = near(one.over.z, drawn.z, 0.35, dt);
        if (off) {
          // Rid of its weight it leaps up, whips about and comes to rest.
          const [wx, wz] = [0.5 * Math.sin(one.loose * 7) * Math.exp(-one.loose * 1.1), 0.3 * Math.cos(one.loose * 6) * Math.exp(-one.loose * 1.3)];
          const high = Math.min(one.ceiling - 0.3, (own.light?.y ?? foe.y) + 3.3);
          one.end = { x: one.over.x + wx, y: near(one.end.y, high + 0.4 * Math.exp(-one.loose * 3) * Math.sin(one.loose * 12), 0.07, dt), z: one.over.z + wz };
        } else {
          const taken = act === "climb" ? smooth(0, 0.3, t!) : 1;
          one.end = taken >= 1 ? { ...hook } : { x: near(one.end.x, hook.x, 0.05, dt), y: lerp(one.end.y, hook.y, taken), z: near(one.end.z, hook.z, 0.05, dt) };
        }
        hangs(one);

        // ---- Its light. On its back it only glimmers.
        const lit = act === "stagger" || act === "lie" || act === "right" ? 0.25 : act === "lamp" ? 0.75 : act === "rise" ? smooth(0.4, 1, t!) : 1;
        const flickers = 1 + 0.06 * Math.sin(dream * 13 + foe.id) + 0.04 * Math.sin(dream * 23.7);
        if (own.light) {
          const gem = onAxis(drawn, hold, GEM);
          const { x, y, z } = own.light;
          lights.push({
            from: [gem.x, gem.y, gem.z], at: [x, y, z], r: lerp(2.3, LUSTRE.strikes, own.gathers), much: (0.34 + 0.36 * own.gathers) * lit * flickers, gathered: own.gathers,
            shaft: 0.42 * smooth(0.15, 0.9, own.gathers) * lit * flickers, floor: floorNear(y),
          });
        }

        // As its light gathers on one place, the room gets less of it.
        const floor = own.light?.y ?? foe.y - 2.4;
        const burns = { x: drawn.x, y: drawn.y + 0.7, z: drawn.z };
        for (let i = one.free.length ? RAYS - 4 : 0; i < RAYS; i++) {
          one.round = (one.round + 1) % RAYS;
          const a = (one.round / RAYS) * Math.PI * 2;
          one.free[one.round] = castRay(w, [burns.x, burns.y, burns.z], [Math.sin(a), 0, Math.cos(a)], GOES + 1, { floors: false }).far;
        }
        candles.push({ ...burns, y: Math.max(burns.y, floor + 2.2), floor, power: ROOM * (1 - 0.35 * own.gathers) * lit * flickers, free: one.free });

        // ---- What it lets fall: a place that fills, and the crystal on its way there.
        for (const { zone: id, arm } of own.falls) {
          const zone = w.zones.find((some) => some.id === id);
          if (!zone) continue;
          const go = clamp((zone.t + k / 60 - (zone.warn - LUSTRE.lets)) / LUSTRE.lets, 0, 1);
          const done = clamp(zone.t / zone.warn, 0, 1);
          quick.hoop([zone.x, zone.y + 0.05, zone.z], LUSTRE.strikes, 0.06 + 0.04 * done, EMBER, 1 + 0.9 * done, 26);
          if (done > 0.12) quick.hoop([zone.x, zone.y + 0.045, zone.z], LUSTRE.strikes * done, 0.05, EMBER, 0.7 + done, 16);
          if (go <= 0 || go >= 1) continue;
          const tip = ahead({ ...drawn, heading: drawn.heading + ARMS[arm]! }, TIPS, 0, 0.6);
          const fell = go * go;
          way.set(zone.x - tip.x, 2 * go * (zone.y - tip.y) - 0.4, zone.z - tip.z).normalize();
          turn.setFromUnitVectors(down, way).multiply(tilt.setFromAxisAngle(upright, dream * 9));
          crystal.put(place.compose(at.set(lerp(tip.x, zone.x, go), lerp(tip.y, zone.y, fell), lerp(tip.z, zone.z, go)), turn, size.setScalar(1.35)));
          // A thin glint runs after it.
          const then = Math.max(0, go - 0.3);
          quick.beam([lerp(tip.x, zone.x, then), lerp(tip.y, zone.y, then * then) + 0.55, lerp(tip.z, zone.z, then)], [at.x - way.x * 0.5, at.y - way.y * 0.5, at.z - way.z * 0.5], 0.014, GLASS, 0.9);
        }
        if (act === "lie" && [0.02, 0.9, 1.8, 2.6].some((s) => passes(s))) burst([drawn.x, drawn.y + 0.5, drawn.z], 3, GLASS, 1.6, 0.04, 6);
      }

      // What has struck stands in the floor for a moment, and falls to pieces.
      for (const one of fallen) {
        const t = dream - one.since;
        const left = 1 - smooth(0.9, 1.3, t);
        turn.setFromAxisAngle(way.set(Math.cos(one.turn), 0, -Math.sin(one.turn)), one.lean + 0.12 * Math.exp(-t * 9) * Math.sin(t * 60));
        crystal.put(place.compose(at.set(one.x, one.y - 0.1, one.z), turn, size.set(1.35, 1.35 * left, 1.35)));
        lights.push({ from: [one.x, one.y + 0.3, one.z], at: [one.x, one.y, one.z], r: LUSTRE.strikes * (0.7 + 0.5 * smooth(0, 0.3, t)), much: 0.5 * Math.exp(-t * 6), gathered: 0, shaft: 0, floor: floorNear(one.y) });
      }
      fallen = fallen.filter(({ since }) => dream - since < 1.3 && dream >= since);
      shine.show(lights);
      room.show(candles);
      crystal.show();
      link.show();
    },
    happen(event) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "lustre";
      if (event.kind === "zone" && event.zone === "lustre-fall") {
        const spot: V3 = [event.x, event.y + 0.1, event.z];
        burst(spot, 12, GLASS, 4, 0.055, 9);
        burst(spot, 6, SHADE, 2.6, 0.08, 9);
        sound("boss-snap", event, 0.9, 2);
        sound("clock-bell", event, 0.4, 2.9);
        shake(0.06);
        const heading = Math.sin(event.x * 91 + event.z * 37) * 3;
        fallen.push({ x: event.x, y: event.y, z: event.z, since: now, turn: heading, lean: 0.2 });
        if (fallen.length > 8) fallen.shift();
        return true;
      }
      if (event.kind === "fall" && event.who === "lustre") {
        if (event.by === "embrace" || event.by === "away") return false;
        const spot: V3 = [event.x, event.y + 0.7, event.z];
        burst(spot, 20, GLASS, 4.4, 0.06, 8);
        burst(spot, 10, C.brass.color, 3.4, 0.07, 9);
        burst([spot[0], spot[1] + 0.4, spot[2]], 10, T.amber.color, 3.6, 0.06, 6);
        sound("boss-snap", event, 1, 1.5);
        sound("teeth-chatter", event, 0.9, 1.4);
        return false;
      }
      if (event.kind !== "own" || !event.what.startsWith("lustre-")) return false;
      const spot: V3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "lustre-lets":
          burst(spot, 4, GLASS, 1.4, 0.04, 5);
          sound("clock-bell", event, 0.5, 2.4);
          return true;
        case "lustre-cracks":
          burst(spot, 7, T.amber.color, 3, 0.045, 5);
          sound("weak", event, 0.8, 1.3);
          return true;
        case "lustre-snaps":
          burst(spot, 8, C.brassLight.color, 3.4, 0.05, 7);
          sound("boss-snap", event, 1.2, 1.1);
          sound("boss-strings", event, 0.9, 1.7);
          return true;
        case "lustre-lands":
          burst([spot[0], spot[1] + 0.2, spot[2]], 14, GLASS, 3.8, 0.05, 8);
          burst([spot[0], spot[1] + 0.1, spot[2]], 8, C.wax.color, 2.6, 0.06, 8);
          sound("boss-land", event, 0.8, 1.4);
          sound("teeth-chatter", event, 1, 1.2);
          shake(0.25);
          return true;
        case "lustre-climbs": case "lustre-cuts": return true;
        default: return false;
      }
    },
  };
};
