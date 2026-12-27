import * as THREE from "three";
import { TUBES } from "../../../src/levels/places/stairwell-behind-plan";
import { BARS, BARS_NAMES } from "../../../src/levels/places/stairwell-gates";
import { DIAL, FLIGHTS, STAIR, TURN, WHEELS, Y } from "../../../src/levels/places/stairwell-plan";
import type { Tower } from "../../../src/levels/places/stairwell-rules";
import type { Happening } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { outOfPose } from "../greybox-shapes";
import { mixMood, type Mood } from "../mood";
import type { Scene, Thing } from "../things";
import { chimesMoves } from "./stairwell-chimes";
import { escapementMoves } from "./stairwell-escapement";
import { foundryMoves } from "./stairwell-foundry";
import { glassBelow, river } from "./stairwell-glass";
import { glassesMoves } from "./stairwell-glasses";
import { P } from "./stairwell-kit";
import { ARM, ARM_LAMPS, ledgeMoves } from "./stairwell-ledge";
import { loftMoves } from "./stairwell-loft";
import { type Maker, portcullis } from "./stairwell-mason";
import { underMoves } from "./stairwell-under";
import { flight } from "./stairwell-ways";

/** Everything that moves behind the wall of the tower, outside it and under its dial; the light and the sounds of these places. */

type Air = Partial<Omit<Mood, "sky">>;
/** The rooms are warm and dark, the two glasses lie in moonlight, the loft is dim, outside is the night, and under the dial there is fire. */
const AIRS: Readonly<Record<"rooms" | "glasses" | "loft" | "outside" | "under", Air>> = {
  rooms: { air: "#2a1a26", below: "#4c332e", above: "#443a4c", moon: "#34345a", haze: { clear: 14, each: 0.014, most: 0.5 } },
  glasses: { air: "#1c2a55", below: "#323e68", above: "#4b5c90", moon: "#8494cc", haze: { clear: 14, each: 0.013, most: 0.58 } },
  loft: { air: "#221f3e", below: "#3f3848", above: "#474a68", moon: "#565f8e", haze: { clear: 12, each: 0.014, most: 0.6 } },
  outside: { air: "#1f3e69", below: "#3e4770", above: "#4c6190", moon: "#8396c4", haze: { clear: 9, each: 0.011, most: 0.8 } },
  under: { air: "#35141a", below: "#7c341e", above: "#40283a", moon: "#30244a", haze: { clear: 14, each: 0.015, most: 0.5 } },
};
/** The third wheel while the Overwound runs it: red from below, like something that glows because it is wound too tight. */
const RED: Air = { air: "#4a101c", below: "#d04424", above: "#7c2c38", moon: "#5e2648" };
type Where = keyof typeof AIRS;
const NAMES = Object.keys(AIRS) as Where[];
/** In which of these places something is, or null in the shaft. */
export function whereIs(x: number, y: number, z: number): Where | null {
  const r = Math.hypot(x, z);
  if (r < 16.6) return y < Y.dial - 0.6 ? "under" : null;
  if (x > 19.6 && y < -1 && y > -26) {
    if (z > 4 || (x > 41 && z > -3.6)) return "rooms";
    if (z > -33 && z < -3.6 && x > 20.2) return "glasses";
    if (z <= -33 && x > 21.6) return "loft";
  }
  return "outside";
}

export interface Beyond {
  things: readonly Thing[];
  show(scene: Scene, tower: Tower): void;
  /** The light of the place in which his eye is, eased from one to the next. */
  mood(own: Mood, eye: readonly [number, number, number], dt: number): { mood: Mood; key: string };
  happen(event: Happening): boolean | void;
}
export function beyond(maker: Maker): Beyond {
  const { kit, thing } = maker;
  const all = [chimesMoves, foundryMoves, glassesMoves, loftMoves, ledgeMoves, underMoves, escapementMoves].map((make) => make(maker));
  const gates = BARS_NAMES.map((name) => ({ name, one: thing(({ mesh }) => portcullis(mesh, BARS[name].hw, BARS[name].high)) }));
  const flights = Array.from({ length: FLIGHTS }, (_, i) => thing((site) => {
    const at = (k: number, a: number, b: number): number => a + ((b - a) * k) / FLIGHTS;
    const [from, to] = [TURN.balcony[1], TURN.near[0]];
    flight(site, { from: at(i, from, to), to: at(i + 1, from, to), high: at(i, Y.gears, Y.hanging), low: at(i + 1, Y.gears, Y.hanging), r0: STAIR.r0, r1: STAIR.r1 - 0.3, line: STAIR.mid, arms: 0, ragged: 0.3 });
  }));
  const pane = glassBelow(kit.view, DIAL.r + 0.3);
  river(kit.view, ARM.line, ARM.wide, ARM_LAMPS);
  const m = new THREE.Matrix4();
  const lies = Object.fromEntries(NAMES.map((name) => [name, 0])) as Record<Where, number>;
  let last: readonly [number, number, number] | null = null;
  let [red, wound] = [0, false];
  const stalks = { beat: -1, from: 0, to: 0 };
  return {
    things: [...all.flatMap(({ things }) => things), ...gates.map(({ one }) => one), ...flights],
    show(scene, tower) {
      const { w, mover } = scene;
      wound = w.foes.some((foe) => foe.beat === "overwound" && foe.who === "winder");
      const near = (from: number, to: number): boolean => w.s > from - 6 && w.s < to + 6;
      for (const one of all) if (near(one.from, one.to)) one.show(scene, tower);
      for (const { name, one } of gates) {
        const pose = mover(`bars-${name}`);
        if (Math.hypot(pose.x - scene.hero.x, pose.z - scene.hero.z) < 45) one.put(outOfPose(pose, m));
      }
      for (const [i, one] of flights.entries()) {
        const out = tower.flights[i]!;
        if (out <= 0) continue;
        const [x, , z] = P((1 - out) * 6.6, TURN.balcony[1] + ((TURN.near[0] - TURN.balcony[1]) * (i + 0.5)) / FLIGHTS, 0);
        one.put(m.makeTranslation(x, out >= 1 ? 0 : Math.sin(out * 40) * 0.015, z));
      }
      // Up there the Toll is waiting, a quarter of the round ahead of him, where the wreath does not hide it: a step on every beat, so that whoever looks up sees the beat on which the claws fall.
      const beat = Math.floor(tower.t);
      if (beat !== stalks.beat) {
        const across = Math.atan2(scene.hero.x, scene.hero.z) - 1.5 + (beat % 2 ? 0.08 : -0.08);
        const left = Math.atan2(Math.sin(across - stalks.to), Math.cos(across - stalks.to));
        Object.assign(stalks, { beat, from: stalks.to, to: stalks.to + Math.max(-0.5, Math.min(0.5, left)) });
      }
      const turn = stalks.from + (stalks.to - stalks.from) * Math.min(1, (tower.t % 1) / 0.35);
      const [px, pz] = [Math.sin(turn) * 11.6, Math.cos(turn) * 11.6];
      pane.walks(px, pz, Math.atan2(scene.hero.x - px, scene.hero.z - pz), tower.t);
      // The bell on the axle of the third wheel shivers when it is struck.
      const { struck } = tower.works;
      if (struck !== null && struck < 1.2) {
        const { x, y, z } = WHEELS.c;
        for (let i = 0; i < 3; i++) kit.quick.hoop([x, y + 2.4, z], 0.5 + i * 0.35 + struck * 1.5, 0.05, hex("#ffd75e"), 1.6 * (1 - struck / 1.2), 18);
      }
    },
    mood(own, eye, dt) {
      const now = whereIs(...eye);
      const jumps = last === null || Math.hypot(eye[0] - last[0], eye[1] - last[1], eye[2] - last[2]) > 6;
      last = [eye[0], eye[1], eye[2]];
      let mood = own;
      let key = "";
      for (const name of NAMES) {
        const wish = name === now ? 1 : 0;
        lies[name] = jumps ? wish : wish > lies[name] ? Math.min(1, lies[name] + dt * 1.1) : Math.max(0, lies[name] - dt * 1.1);
        const k = Math.round(lies[name] * 48) / 48;
        key += `${k} `;
        if (k > 0) mood = mixMood(mood, AIRS[name], k);
      }
      red = wound ? Math.min(1, red + dt * 0.8) : Math.max(0, red - dt * 0.5);
      const glow = Math.round(red * 48) / 48;
      if (glow > 0) mood = mixMood(mood, RED, glow);
      return { mood, key: `${key}${glow}` };
    },
    happen(event) {
      if (event.kind !== "own") return;
      const { what } = event;
      const at = { x: event.x, y: event.y, z: event.z };
      const spot = (up = 0): [number, number, number] => [at.x, at.y + up, at.z];
      const play = (sound: string, loud: number, pace = 1): true => {
        kit.sound(sound, at, loud, pace);
        return true;
      };
      const SAND = hex("#c9b48a");
      if (what.startsWith("tube-")) {
        // Shorter ones ring higher.
        const i = Number(what.slice(5));
        if (TUBES[i]) return play("clock-bell", 0.75, [1.05, 1.26, 1.5, 1.88, 1.41, 1.68, 1.12, 2.1][i]!);
      }
      switch (what) {
        case "bars-rise": return play("boss-creak-2", 1.1, 1.1);
        case "bars-fall":
          kit.shake(0.4);
          return play("pursuer-slam", 0.8, 1.6);
        case "pours": return play("fizzle", 0.8, 0.55);
        case "clock-mad":
          kit.sound("teeth-chatter", at, 0.9, 1.3);
          return play("windup", 1, 1.6);
        case "sand-sinks":
        case "sand-rises":
          kit.shake(0.5);
          return play("boss-slump", 1, 0.55);
        case "buried": return play("fizzle", 0.6, 0.7);
        case "unburied":
          kit.burst(spot(0.3), 16, SAND, 3.4, 0.09);
          return play("rise", 0.8, 1.3);
        case "sack-falls":
          kit.burst(spot(), 18, SAND, 3, 0.09);
          return play("boss-slump", 0.9, 1.5);
        case "lead-rises":
          kit.shake(0.4);
          return play("boss-creak-1", 1.3, 0.7);
        case "axle-bell":
          kit.shake(1);
          return play("clock-bell", 1.4, 0.55);
        case "gust-comes": return play("clock-scythe", 0.8, 0.5);
        case "gust":
          kit.sound("fall-2", at, 0.5, 0.6);
          return play("clock-scythe", 1.3, 0.38);
        case "gust-throws":
          kit.burst(spot(0.4), 8, hex("#aab2cc"), 3, 0.07);
          return play("hit-2", 0.8, 0.8);
        case "hand-lets-go":
          kit.shake(1);
          return play("boss-snap", 1.3, 0.7);
        case "hand-jerks":
          kit.shake(0.35);
          return play("clock-heart", 0.9, 0.75);
        case "sister-whoosh": return play("clock-scythe", 0.8, 1.15);
        case "claw-tick":
        case "claw-tock":
          kit.shake(0.5);
          kit.burst(spot(0.1), 6, hex("#ffd75e"), 4, 0.045);
          kit.sound("clock-tick", at, 1, what === "claw-tick" ? 0.7 : 0.55);
          return play("pursuer-slam", 0.75, what === "claw-tick" ? 1.25 : 1.05);
        case "claw-hits": return play("hit-3", 1.1, 0.8);
        case "pin-breaks":
          kit.shake(0.9);
          kit.burst(spot(), 26, hex("#ffb02e"), 5, 0.08);
          return play("weak-2", 1.4, 0.8);
        case "wheel-stops":
          kit.shake(1.6);
          return play("boss-snap", 1.7, 0.5);
        case "lift-starts":
          kit.shake(0.5);
          return play("boss-creak-3", 1.2, 0.8);
        case "lift-stops":
          kit.shake(0.7);
          return play("pursuer-slam", 0.9, 1.1);
      }
      return undefined;
    },
  };
}
