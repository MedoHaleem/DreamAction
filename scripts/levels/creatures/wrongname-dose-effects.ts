import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { AMPOULES, DISPENSE, isDark, OVERDOSE, SHEARS, type WrongOwn } from "../../../src/levels/foes/wrongname-dose";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Foe, Happening, World, Zone } from "../../../src/levels/world";
import { smooth } from "../../arena/creatures/rig";
import type { Kit } from "../things";
import { DOSE_DEATH } from "./wrongname-dose-acts";

/** What the thing without its boxes leaves on the floor and in the air, and what all of it sounds like: glass, foil, a light that buzzes. */

const [EMBER, HOT, DEEP, AMBER, FOIL, MINT, DUST] = [hex("#ff4a22"), hex("#ff3814"), hex("#b0200f"), hex("#ffb02e"), hex("#c6d3dc"), hex("#8cc4b9"), hex("#8c96b8")];
export const DOSE_DRAWS = ["wrong-way", "wrong-strip", "wrong-vial"] as const;
export const DOSE_CUES: Readonly<Record<string, readonly (readonly [second: number, sound: string, loud: number, pace: number])[]>> = {
  dispense: [[0.05, "windup", 0.9, 1.5], [DISPENSE.dark, "sight-out", 1.2, 0.8], [DISPENSE.dark + 0.12, "pursuer-step", 0.9, 1.7], [DISPENSE.dark + 0.34, "pursuer-step", 0.9, 1.8], [DISPENSE.dark + 0.56, "pursuer-step", 0.9, 1.7], [DISPENSE.dark + 0.78, "pursuer-step", 0.9, 1.8], [DISPENSE.light + 0.1, "crescent-reload", 1.3, 0.7], [DISPENSE.opens, "boss-slump", 0.8, 1.5]],
  ampoules: [[AMPOULES.shows, "mirror-reload", 1.1, 1.3], [AMPOULES.throws - 0.25, "windup", 0.9, 1.6]],
  shears: [[0.25, "crescent-reload", 1.3, 0.6], [SHEARS.closes - 0.2, "windup", 1, 1.7], [SHEARS.springs[1], "pursuer-step", 1, 1.2]],
  overdose: [[0.3, "boss-whirl", 1, 1.5], [0.75, "boss-creak", 1.1, 1.9], [OVERDOSE.bursts + 0.8, "boss-slump", 0.9, 1.3]],
  shows: [[0, "boss-fall", 1.1, 1.3], [0.4, "boss-snap", 1.4, 1.3], [0.62, "boss-up", 1.4, 1.35]],
};

/** A glass ampoule, thirty centimetres long, its neck ahead: with ember in it, for it hurts. */
function vial(): PaintMesh {
  const mesh = new PaintMesh();
  const [id, sides] = [mesh.freshId(), 6];
  const rings = [[-0.15, 0], [-0.14, 0.05], [0.04, 0.056], [0.075, 0.022], [0.1, 0.028], [0.16, 0.006]] as const;
  const at = (k: number, i: number): Vec3 => [Math.sin((i / sides) * Math.PI * 2) * rings[k]![1], Math.cos((i / sides) * Math.PI * 2) * rings[k]![1], rings[k]![0]];
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) mesh.quad(at(k - 1, i + 1), at(k - 1, i), at(k, i), at(k, i + 1), k === 2 ? { color: i % 3 ? EMBER : HOT, id, glow: 1.2 } : { color: MINT, id, glow: 0.5 });
  return mesh;
}

export interface DoseEffects {
  /** Another world, or the same one again. */
  clear(): void;
  /** Before every picture. */
  begin(): void;
  foe(foe: Foe<WrongOwn>, at: V3, dream: number): void;
  zone(zone: Zone): void;
  bolt(at: V3, way: V3, t: number, id: number): void;
  done(): void;
  /** True when the event was its. */
  happen(event: Happening, w: World, then: (second: number, what: () => void) => void): boolean;
}

export function createDoseEffects({ quick, burst, sound, shake, thing }: Kit): DoseEffects {
  const vials = thing(vial(), 8);
  const [place, turn, spot, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(1.25, 1.25, 1.25)];
  /** Where its bottle was in the dark, for the streak behind it. */
  let trail: { at: V3; since: number }[] = [];
  const beside = ([x, y, z]: V3, heading: number, left: number, up: number, on: number): V3 => [x + Math.cos(heading) * left + Math.sin(heading) * on, y + up, z - Math.sin(heading) * left + Math.cos(heading) * on];
  const wedge = (at: V3, heading: number, reach: number, wide: number, k: number): void => {
    quick.hoop([at[0], at[1] + 0.04, at[2]], reach, 0.09, EMBER, 1 + 0.7 * k, 16, heading - wide, heading + wide);
    for (const side of [-1, 1]) {
      const a = heading + side * wide;
      quick.beam([at[0] + Math.sin(a) * 0.7, at[1] + 0.04, at[2] + Math.cos(a) * 0.7], [at[0] + Math.sin(a) * reach, at[1] + 0.04, at[2] + Math.cos(a) * reach], 0.06, EMBER, 1 + 0.6 * k);
      // It fills from both sides, as the shears will close.
      const goes = heading + side * wide * (1 - k);
      const [lo, hi] = side > 0 ? [goes, a] : [a, goes];
      if (hi - lo > 0.05) for (const r of [1.2, 2.1]) quick.hoop([at[0], at[1] + 0.03, at[2]], r, 0.8, DEEP, 0.3 + 0.4 * k, 9, lo, hi);
    }
  };
  return {
    clear: () => void (trail = []),
    begin: () => vials.clear(),
    foe(foe, at, dream) {
      const { attack, at: second, heading } = foe;
      // In the dark one sees the way that its bottle takes.
      if (isDark(foe)) trail.push({ at: beside(at, heading, 0, 1.75, 0.25), since: dream });
      trail = trail.filter(({ since }) => dream - since < 0.55);
      for (let i = 1; i < trail.length; i++) {
        const k = 1 - (dream - trail[i]!.since) / 0.55;
        quick.beam(trail[i - 1]!.at, trail[i]!.at, 0.13 * k, AMBER, 1.4 * k);
      }
      if (attack === "shears" && second > 0.12 && second < SHEARS.closes) wedge(at, heading, SHEARS.reach, SHEARS.wide, smooth(0.12, SHEARS.closes, second));
      if (attack === "dispense") {
        // The line along which the needle will come, for as long as it gathers itself, and the air that it tears.
        const { light, lunges, arrives, long, wide } = DISPENSE;
        if (second > light && second < lunges) {
          const k = smooth(light, lunges, second);
          for (const side of [-1, 1]) quick.beam(beside(at, heading, side * wide * 0.8, 0.04, 0.8), beside(at, heading, side * wide * 0.8, 0.04, long + 1.4), 0.06, EMBER, 0.9 + 0.8 * k);
          quick.beam(beside(at, heading, 0, 0.03, 0.8), beside(at, heading, 0, 0.03, 0.8 + (long + 0.6) * k), 0.5, DEEP, 0.4 + 0.5 * k);
          for (let n = 0; n < 3; n++) {
            const on = 1 + ((second * 7 + (n * long) / 3) % long);
            for (const side of [-1, 1]) quick.beam(beside(at, heading, 0, 0.05, on + 0.35), beside(at, heading, side * 0.4, 0.05, on), 0.07, HOT, 1.3 * k);
          }
        }
        if (second >= lunges && second < arrives + 0.18) {
          const k = 1 - smooth(arrives, arrives + 0.18, second);
          for (const [left, up] of [[0, 1.35], [0.32, 1.05], [-0.32, 1.05], [0.18, 1.6], [-0.18, 0.7]] as const) quick.beam(beside(at, heading, left, up, 1.6), beside(at, heading, left * 1.4, up, -1.8 - Math.abs(left) * 2), 0.05 * k, up > 1.3 ? EMBER : FOIL, 1.2 * k);
        }
      }
      if (attack === "overdose" && second > OVERDOSE.bursts && second < OVERDOSE.bursts + 0.4) {
        // The strips that unroll from it, one down the middle of each warned line.
        const k = smooth(OVERDOSE.bursts, OVERDOSE.bursts + 0.14, second);
        const fades = 1 - smooth(OVERDOSE.bursts + 0.22, OVERDOSE.bursts + 0.4, second);
        for (let i = 0; i < OVERDOSE.strips; i++) {
          const a = heading + ((i + 0.5) / OVERDOSE.strips) * Math.PI * 2;
          for (let n = 0; n < 9 * k; n++) {
            const on = OVERDOSE.from + n + 0.5;
            const up = 0.35 + 0.25 * Math.sin(n * 1.1 - second * 30) * fades;
            quick.box([at[0] + Math.sin(a) * on, at[1] + up, at[2] + Math.cos(a) * on], [0.42 * fades, 0.05, 0.96], n % 2 ? FOIL : MINT, 0.6, [0.2 * Math.cos(n * 1.1 - second * 30), a, 0]);
            quick.box([at[0] + Math.sin(a) * on, at[1] + up + 0.08, at[2] + Math.cos(a) * on], [0.2 * fades, 0.16 * fades, 0.2], EMBER, 1.5 * fades, [0, a + n, 0]);
          }
        }
      }
      // The vials it holds behind its ear, until it lets go of them.
      if (attack === "ampoules" && second > 0.12 && second < AMPOULES.throws - 0.02) for (const i of [-1, 0, 1]) {
        const comes = smooth(0.12, 0.35, second);
        turn.setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.25, heading, i * 0.28, "YXZ"));
        vials.put(place.compose(spot.set(...beside(at, heading, -0.78 + i * 0.12, 2.5, -0.42)), turn, new THREE.Vector3(comes, comes, comes)));
      }
    },
    zone({ kind, x, y, z, turn: way = 0, hw = 0.5, hd = 1, t, warn, lasts }) {
      const k = Math.min(1, t / Math.max(0.01, warn));
      const [c, s] = [Math.cos(way), Math.sin(way)];
      const at = (left: number, on: number, up = 0.035): V3 => [x + c * left + s * on, y + up, z - s * left + c * on];
      if (kind === "wrong-way") {
        // A dotted line that runs the way the glass will.
        const fades = t < warn ? 1 : 1 - smooth(lasts * 0.6, lasts, t - warn);
        const count = Math.max(1, Math.round((hd * 2) / 0.7));
        for (let i = 0; i < count; i++) {
          const on = -hd + ((i + ((t * 1.8) % 1)) / count) * hd * 2;
          const reach = (on + hd) / (hd * 2);
          if (reach < k * 1.6) quick.box(at(0, on), [0.1, 0.03, 0.42], EMBER, (1 + 0.7 * k) * fades, [0, way, 0]);
        }
        quick.box(at(0, 0, 0.025), [0.035, 0.02, hd * 2], DEEP, 0.7 * fades, [0, way, 0]);
      } else if (kind === "wrong-strip") {
        const hot = t >= warn;
        for (const side of [-1, 1]) quick.box(at(side * hw, 0), [0.07, 0.03, hd * 2], EMBER, hot ? 1.7 : 0.9 + 0.7 * k, [0, way, 0]);
        quick.box(at(0, hd), [hw * 2, 0.03, 0.07], EMBER, 0.9 + 0.7 * k, [0, way, 0]);
        // Pill after pill lights up in it, from the middle outwards.
        for (let i = 0; i < 9; i++) {
          const lit = smooth(i / 11, i / 11 + 0.2, k);
          if (lit > 0.02) quick.box(at(0, -hd + ((i + 0.5) / 9) * hd * 2, 0.03), [hw * 1.1 * lit, 0.03, 0.5 * lit], hot ? HOT : DEEP, hot ? 1.7 : 0.4 + 0.7 * lit, [0, way, 0]);
        }
      }
    },
    bolt(at, way, t, id) {
      const fast = Math.hypot(...way) || 1;
      const heading = Math.atan2(way[0], way[2]);
      turn.setFromEuler(new THREE.Euler(0, heading, t * 16 + id, "YXZ"));
      vials.put(place.compose(spot.set(...at), turn, size));
      const back = (far: number): V3 => [at[0] - (way[0] / fast) * far, at[1] - (way[1] / fast) * far, at[2] - (way[2] / fast) * far];
      quick.beam(back(0.15), back(1.3), 0.06, EMBER, 1.5);
      quick.beam(back(0.15), back(0.6), 0.12, HOT, 1.2);
      quick.hoop([at[0], at[1] - AMPOULES.up + 0.03, at[2]], 0.2, 0.09, EMBER, 1.2, 8);
    },
    done: () => vials.show(),
    happen(event, w, then) {
      if (event.kind === "fall" && event.who === "wrongname") {
        const at = { x: event.x, y: event.y, z: event.z };
        sound("boss-creak", at, 1.2, 1.7);
        then(DOSE_DEATH.offers - 0.5, () => sound("boss-slump", at, 1, 1.4));
        then(DOSE_DEATH.lets + 0.1, () => {
          sound("boss-strings", at, 1.1, 1.5);
          burst([at.x, at.y + 0.8, at.z], 26, FOIL, 3, 0.1);
        });
        then(DOSE_DEATH.lets + 0.42, () => sound("weak", { ...at }, 1.3, 0.55));
        then(DOSE_DEATH.lies, () => burst([at.x, at.y + 0.2, at.z], 14, DUST, 3, 0.16));
        then(DOSE_DEATH.burns, () => sound("boss-free", at, 1.3, 1));
        return true;
      }
      if (event.kind === "attack" && event.who === "wrongname") {
        const { x, y, z, attack, blow } = event;
        const at = { x, y, z };
        if (!(attack in DOSE_CUES) || attack === "shows") return false;
        if (!blow) return true;
        if (attack === "dispense") {
          sound("crescent-shot", at, 1.4, 0.7);
          sound("boss-sweep", at, 1.3, 1.5);
          shake(0.6);
        } else if (attack === "ampoules") {
          sound("mirror-shot", at, 1.2, 1.2);
        } else if (attack === "shears") {
          sound("clock-scythe", at, 1.3, 1.4);
          sound("slash", at, 1.4, 1.1);
          burst([x, y + 1.3, z], 14, FOIL, 6, 0.07);
          shake(0.8);
        } else {
          sound("boss-snap", at, 1.6, 1.2);
          sound("collapse-burst", at, 0.8, 1.4);
          burst([x, y + 1.4, z], 40, FOIL, 9, 0.12);
          burst([x, y + 1.2, z], 18, MINT, 7, 0.1);
          shake(1.2);
        }
        return true;
      }
      if (event.kind === "bolt" && event.bolt === "wrong-vial") {
        const { x, y, z, what } = event;
        if (what === "thrown") return true;
        sound("mirror-bounce", event, 1.1, what === "broken" ? 1.3 : 0.9);
        burst([x, y, z], 12, MINT, 4, 0.06);
        burst([x, y, z], 5, EMBER, 3.5, 0.07);
        return true;
      }
      if (event.kind === "zone" && (event.zone === "wrong-way" || event.zone === "wrong-strip")) {
        if (event.zone === "wrong-strip") for (const far of [-3, 0, 3]) {
          const own = w.zones.find((one) => one.kind === event.zone && one.x === event.x && one.z === event.z);
          const way = own?.turn ?? 0;
          burst([event.x + Math.sin(way) * far, event.y + 0.3, event.z + Math.cos(way) * far], 4, EMBER, 4, 0.08);
        }
        return true;
      }
      return false;
    },
  };
}
