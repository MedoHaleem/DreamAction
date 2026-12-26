import type { V3 } from "../../../src/arena/banisher";
import { FORM } from "../../../src/levels/bars";
import { BARS, BREAKS, GASP, LATCH_AT, pullOf, STOMP } from "../../../src/levels/foes/sleeper";
import { isDark, LULLABY, POUNCE, SCISSOR, type SleeperOwn, UNDER_AT } from "../../../src/levels/foes/sleeper-under";
import type { Foe, World } from "../../../src/levels/world";
import { hex, PaintMesh } from "../../../src/ui/campaign/town/mesh";
import * as THREE from "three";
import { lerp, smooth } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects } from "../things";
import { tube } from "./terror-kit";

const [EMBER, HOT, DEEP, AMBER, LINEN, DUST, AIR, IRON, GOLD] = [hex("#ff4a22"), hex("#ff3814"), hex("#b0200f"), hex("#ffb02e"), hex("#c6c4c0"), hex("#8c93a8"), hex("#a9b6cf"), hex("#676d88"), hex("#e8c987")];
const wave = (v: number): number => Math.abs(Math.sin(v * 127.1) * 43758.5) % 1;
/** The air of the place while it has breathed the light out. */
const NIGHT = { air: "#04070f", below: "#0a0e1a", above: "#141c30", moon: "#3c4a6e" } as const;

const CUES: Cues = {
  rise: [[0.05, "boss-creak", 1.4, 0.6], [0.6, "pursuer-slam", 1, 0.8], [1.12, "pursuer-slam", 1, 0.95], [1.7, "boss-rise", 1.5, 0.75], [2.05, "pursuer-slam", 1.4, 0.65]],
  stomp: [[0.1, "sleeper-iron", 1, 1], [STOMP.lands + 0.7, "boss-creak", 0.7, 1]],
  gasp: [[0.1, "sleeper-iron", 0.9, 0.8], [GASP.draws - 0.3, "sleeper-gasp", 1.6, 0.8], [2.1, "sleeper-gasp", 1.5, 0.65], [GASP.bites, "sleeper-slam", 1.6, 1.1], [GASP.bites + 0.04, "pursuer-slam", 1.1, 0.9]],
  slats: [[0.15, "sleeper-crackle", 1.2, 0.8], [0.6, "windup", 1, 0.8], [BARS.seconds - 0.5, "boss-creak", 0.7, 1.3]],
  stagger: [[0.05, "sleeper-wail", 1.5, 0.85], [0.6, "boss-fall", 1.3, 0.85], [2.25, "boss-up", 0.9, 0.8]],
  breaks: [[0.05, "sleeper-iron", 1.5, 0.8], [BREAKS.leaps, "sleeper-scream", 1.7, 0.8], [BREAKS.crashes, "sleeper-slam", 1.9, 0.75], [BREAKS.crashes + 0.03, "pursuer-slam", 1.8, 0.5], [2.4, "stone", 1.4, 0.6], [2.8, "stone", 1.1, 0.7]],
  shows: [[0.05, "boss-snap", 1.2, 0.9], [0.42, "sleeper-bones", 1.2, 1], [0.75, "sleeper-scream", 1.6, 1], [1.05, "stone", 1, 1.2]],
  "under-stagger": [[0.05, "sleeper-cry", 1.6, 1.05], [0.5, "boss-slump", 1.3, 1.1]],
  pounce: [[0.2, "sleeper-crackle", 1.2, 1.15], [POUNCE.dark, "fizzle", 1.4, 0.6], [POUNCE.dark + 0.08, "sleeper-gasp", 1.3, 1.2], [POUNCE.light, "sleeper-cry", 1.7, 1.1]],
  scissor: [[0.15, "sleeper-bones", 1.3, 1.1], [SCISSOR.marks + 0.2, "windup", 1, 1.4]],
  lullaby: [[0.15, "sleeper-hum", 1.6, 1.05]],
  death: [[0.05, "sleeper-scream", 1.7, 0.72], [0.95, "boss-slump", 1.5, 0.85], [1.3, "sleeper-crackle", 1.2, 0.8], [2.2, "sleeper-hum", 1.1, 0.7]],
};

/** A bar of the headboard, red with heat: a metre along x, upright knobs at both ends. */
function flyingBar(): PaintMesh {
  const mesh = new PaintMesh();
  tube(mesh, [[-0.78, 0, 0], [-0.7, 0, 0], [-0.66, 0, 0], [-0.6, 0, 0], [0.6, 0, 0], [0.66, 0, 0], [0.7, 0, 0], [0.78, 0, 0]], [0.01, 0.06, 0.06, 0.036, 0.036, 0.06, 0.06, 0.01], (r) => ({ color: r === 3 ? IRON : EMBER, glow: r === 3 ? 0.15 : 1.2 }), 7);
  return mesh;
}

/** What the bed and what slept under it do to the floor, the air and the light. */
export const effects: Effects = (kit) => {
  const { quick, burst, sound, shake } = kit;
  const bars = kit.thing(flyingBar(), 10);
  let acts = createActs<{ step?: number }>(sound, CUES);
  let [world, dream]: [World | null, number] = [null, 0];
  const [place, turn, spot, one] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  const beside = ({ x, y, z, heading }: Pick<Foe, "x" | "y" | "z" | "heading">, left: number, up: number, on: number): V3 => [x + Math.cos(heading) * left + Math.sin(heading) * on, y + up, z - Math.sin(heading) * left + Math.cos(heading) * on];
  const clockOf = (foe: Foe): readonly [string, number] =>
    foe.own.between ? ["breaks", foe.t] : foe.own.shows > 0 ? ["shows", FORM.shows - foe.own.shows] : foe.mood === "rise" ? ["rise", foe.t] : foe.mood === "stagger" ? [foe.own.form ? "under-stagger" : "stagger", foe.t] : [foe.attack ?? "", foe.attack === null ? 0 : foe.at];

  const passing = (foe: Foe<SleeperOwn>, at: V3, eye: V3): void => {
    const here = { x: at[0], y: at[1], z: at[2], heading: foe.heading };
    if (foe.attack === "gasp" && foe.at > 0.35 && foe.at < GASP.bites) {
      const k = smooth(0.35, GASP.draws, foe.at);
      const half = pullOf(foe);
      // The edges of the cone on the floor, and what the air carries along between them.
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
        const far = 1.9 + i * 0.95;
        quick.box([here.x + Math.sin(foe.heading + s * half) * far, here.y + 0.035, here.z + Math.cos(foe.heading + s * half) * far], [0.07, 0.03, 0.55], EMBER, (0.7 + 0.6 * k) * (1 - i / 11), [0, foe.heading + s * half, 0]);
      }
      if (foe.at > GASP.draws - 0.2) for (let i = 0; i < 34; i++) {
        const [a, up] = [foe.heading + (wave(i * 1.3) * 2 - 1) * half * 0.95, 0.2 + 2 * wave(i * 2.7)];
        const on = 1 - ((dream * (0.9 + 0.5 * wave(i * 3.1)) + wave(i * 5.3)) % 1);
        const far = 1.6 + 9.4 * on * on;
        const long = 0.25 + 0.7 * on;
        const p: V3 = [here.x + Math.sin(a) * far, here.y + lerp(2.5, up, smooth(1.6, 6, far)), here.z + Math.cos(a) * far];
        if (Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) > 1.4) quick.box(p, [0.018, 0.018, long], i % 4 ? AIR : LINEN, 0.45 * Math.min(1, (1 - on) * 6), [0, a, 0]);
      }
      // Where it will bite.
      const left = (foe.at - 0.35) / (GASP.bites - 0.35);
      quick.hoop([here.x, here.y + 0.045, here.z], GASP.near + 0.4, 0.08, EMBER, 0.8 + left, 18, foe.heading - GASP.cone, foe.heading + GASP.cone);
      quick.hoop([here.x, here.y + 0.035, here.z], (GASP.near + 0.4) * (0.45 + 0.5 * left), 0.5, DEEP, 0.25 + 0.5 * left, 12, foe.heading - GASP.cone, foe.heading + GASP.cone);
    }
    if (foe.attack === "slats" && foe.at > 0.3 && foe.at < BARS.throws) {
      // Four lines on the floor, with room between them.
      const k = smooth(0.3, BARS.throws, foe.at);
      const shift = (foe.own.last === "slats" && foe.side > 0 ? 1 : 0) + 1;
      for (let i = 0; i < BARS.count; i++) quick.box(beside(here, (i - shift) * BARS.apart, 0.035, BARS.from + 5 * k), [0.12, 0.03, 10 * k], EMBER, 0.7 + 0.7 * k, [0, foe.heading, 0]);
    }
    if (foe.attack === "lullaby" && foe.at > 0.5 && foe.at < LULLABY.sings + 0.5) {
      const k = foe.at - 0.5;
      const sings = foe.at > LULLABY.sings;
      const heart = beside(here, 0, 2, 0.6);
      for (let i = 0; i < 3; i++) {
        const r = sings ? 1 + (foe.at - LULLABY.sings) * 26 - i * 1.2 : 1.5 - ((k * 1.6 + i / 3) % 1) * 1.3;
        if (r > 0.1) quick.hoop([heart[0], sings ? here.y + 0.6 + i * 0.5 : heart[1] - 0.4 + i * 0.3, heart[2]], r, 0.05, sings ? EMBER : AIR, sings ? 1.4 * (1 - (foe.at - LULLABY.sings) / 0.5) : 0.6 + k, sings ? 40 : 16);
      }
      // Whoever it can see is told so on the floor at his feet.
      if (!sings && world) quick.hoop([world.hero.x, world.hero.y + 0.04, world.hero.z], 1.5 - k * 1.1, 0.07, EMBER, 0.8 + k, 20);
    }
    // Its lantern draws a thread through the dark.
    if (isDark(foe)) for (let i = 1; i < 9; i++) {
      const back = beside(here, 0.12 * Math.sin(dream * 9 - i), 1.25 + 0.06 * Math.sin(dream * 13 - i * 1.3), 0.1 - i * 0.22);
      quick.box(back, [0.06 - i * 0.005, 0.06 - i * 0.005, 0.2], AMBER, 1.5 * (1 - i / 9), [0, foe.heading, 0]);
    }
    if (isDark(foe)) kit.mood?.(NIGHT, smooth(POUNCE.dark, POUNCE.dark + 0.18, foe.at) * (1 - smooth(POUNCE.light - 0.15, POUNCE.light, foe.at)));
  };
  /** What an act shakes out of the floor at its seconds. */
  const beats = (foe: Foe, name: string, passes: (second: number) => boolean): void => {
    const { x, y, z } = foe;
    const dust = (count: number, much: number, r = 1.4): void => {
      for (let i = 0; i < 4; i++) burst([x + Math.sin(i * 1.57 + 0.6) * r, y + 0.12, z + Math.cos(i * 1.57 + 0.6) * r * 1.2], count, DUST, 3.6, 0.16);
      shake(much);
    };
    if (name === "rise") for (const [at, much] of [[0.6, 0.6], [1.12, 0.6], [2.05, 1.1]] as const) if (passes(at)) dust(5, much);
    if (name === "stagger" && passes(0.6)) dust(7, 0.9);
    if (name === "gasp" && passes(GASP.bites)) {
      burst(beside(foe, 0, 1.6, 2.4), 16, LINEN, 4, 0.1);
      shake(1);
    }
    if (name === "breaks") {
      if (passes(BREAKS.leaps)) dust(5, 0.6);
      if (passes(BREAKS.crashes)) {
        dust(11, 1.9, 2);
        burst([x, y + 1.6, z], 30, LINEN, 7, 0.16);
        burst([x, y + 1.6, z], 18, IRON, 8, 0.12);
      }
    }
    if (name === "shows") {
      // The wreck flies apart, and it stands in it.
      if (passes(0.02)) {
        burst([x, y + 0.9, z], 34, LINEN, 6.5, 0.18);
        burst([x, y + 0.9, z], 22, IRON, 7.5, 0.13);
        dust(6, 1);
      }
      if (passes(1.05)) shake(0.6);
    }
    if (name === "under-stagger" && passes(0.5)) dust(5, 0.6, 1);
    if (name === "pounce") {
      if (passes(POUNCE.dark)) burst(beside(foe, 0, 1.2, 0.9), 22, DUST, 5, 0.2);
      if (passes(POUNCE.arrives)) dust(6, 1.1, 1.1);
    }
  };

  return {
    draws: ["sleeper-stomp", "sleeper-ring", "sleeper-bar", "sleeper-lane", "sleeper-sweep"],
    show({ w, k, dream: now, dt, eye }) {
      if (w !== world || now < dream) [world, acts] = [w, createActs(sound, CUES)];
      dream = now;
      bars.clear();
      for (const foe of w.foes) if (foe.who === "sleeper") {
        passing(foe as Foe<SleeperOwn>, [lerp(foe.was.x, foe.x, k), lerp(foe.was.y, foe.y, k), lerp(foe.was.z, foe.z, k)], eye);
        // In a scene it is heard as the scene says.
        const [name, second] = w.meet ? ["", 0] as const : clockOf(foe);
        const { passes, own } = acts.hear(foe, name, second, dt);
        if (name) beats(foe, name, passes);
        // Crutches on stone, or splints.
        const step = Math.floor((foe.way / (foe.own.form ? 2.5 : 1.9)) * 2);
        if (own.step !== undefined && step !== own.step && !name) sound("stone", foe, foe.own.form ? 0.5 : 0.9, (foe.own.form ? 1.7 : 0.75) + 0.1 * (step % 3));
        own.step = step;
      }
      for (const { kind, x, y, z, r = 1, inner = 0, t, warn, lasts, hw = 1, hd = 1, turn: way = 0 } of w.zones) {
        const share = Math.min(1, t / Math.max(0.01, warn));
        if (kind === "sleeper-stomp" || kind === "sleeper-sweep") {
          if (t >= warn) continue;
          quick.hoop([x, y + 0.045, z], r, 0.09, EMBER, 0.9 + 0.7 * share, 26);
          for (const ring of [0.3, 0.62]) quick.hoop([x, y + 0.03, z], r * ring * (0.4 + 0.6 * share), r * 0.3 * share, DEEP, 0.3 + 0.5 * share, 18);
          quick.hoop([x, y + 0.05, z], Math.max(0.05, r * share), 0.05, HOT, 1.2, 22);
        } else if (kind === "sleeper-ring") {
          // It runs out over the floor, and one jumps over it.
          const fades = 1 - smooth(warn + lasts - 0.2, warn + lasts, t);
          quick.hoop([x, y + 0.05, z], r, 0.1, HOT, 1.5 * fades, 40);
          quick.hoop([x, y + 0.03, z], (r + inner) / 2, Math.max(0.05, r - inner), DEEP, 0.8 * fades, 36);
          for (let i = 0; i < 26; i++) {
            const a = (i / 26) * Math.PI * 2 + 0.1 * wave(i);
            const high = (0.18 + 0.3 * wave(i + Math.floor(t * 20))) * fades;
            quick.box([x + Math.sin(a) * r, y + high / 2, z + Math.cos(a) * r], [0.09, high, 0.05], i % 3 ? EMBER : DUST, i % 3 ? 1.1 : 0, [0, a, 0]);
          }
        } else if (kind === "sleeper-lane") {
          const [c, s] = [Math.cos(way), Math.sin(way)];
          const at = (left: number, on: number): V3 => [x + c * left + s * on, y + 0.035, z - s * left + c * on];
          const hot = t >= warn;
          for (const side of [-1, 1]) quick.box(at(side * hw, 0), [0.07, 0.03, hd * 2], EMBER, hot ? 1.6 : 0.8 + 0.6 * share, [0, way, 0]);
          quick.box(at(0, hd), [hw * 2, 0.03, 0.07], EMBER, 0.8 + 0.6 * share, [0, way, 0]);
          quick.box(at(0, hd * (share - 1)), [hw * 1.8, 0.022, hd * 2 * share], DEEP, hot ? 1.1 : 0.25 + 0.35 * share, [0, way, 0]);
          for (let i = 0; i < 4; i++) quick.box(at(0, -hd + ((t * 5 + i * hd * 0.5) % (hd * 2))), [hw * 1.1, 0.03, 0.08], HOT, 0.9, [0, way, 0]);
        }
      }
      for (const { id, kind, was, x, y, z, vx, vz, t } of w.bolts) if (kind === "sleeper-bar") {
        const at: V3 = [lerp(was.x, x, k), lerp(was.y, y, k), lerp(was.z, z, k)];
        const way = Math.atan2(vx, vz);
        // Each turns over about its own middle, end over end, upright.
        turn.setFromEuler(new THREE.Euler(t * 17 + id, way, Math.PI / 2, "YXZ"));
        bars.put(place.compose(spot.set(...at), turn, one));
        for (let i = 1; i < 6; i++) quick.box([at[0] - Math.sin(way) * i * 0.3, at[1] + 0.05 * Math.sin(i + t * 30), at[2] - Math.cos(way) * i * 0.3], [0.1 - i * 0.014, 0.1 - i * 0.014, 0.28], i % 2 ? EMBER : HOT, 1.3 - i * 0.18, [0, way, 0]);
        quick.box([at[0], w.hero.y + 0.03, at[2]], [0.14, 0.02, 1.1], DEEP, 0.7, [0, way, 0]);
      }
      bars.show();
    },
    happen(event, w) {
      if (event.kind === "piece" && event.who === "sleeper") {
        const foe = w.foes.find(({ id }) => id === event.id);
        const spotOf = LATCH_AT[event.piece as keyof typeof LATCH_AT];
        const at: V3 = !foe ? [event.x, event.y, event.z] : spotOf ? beside(foe, spotOf[0], spotOf[1], spotOf[2]) : beside(foe, event.piece === "shoulderL" ? UNDER_AT.shoulder.left : -UNDER_AT.shoulder.left, UNDER_AT.shoulder.high, UNDER_AT.shoulder.forth);
        burst(at, 20, AMBER, 6, 0.1);
        burst(at, 14, spotOf ? IRON : LINEN, 5, 0.13);
        sound("boss-snap", event, 1.6, spotOf ? 0.9 : 1.4);
        sound("sleeper-cry", event, 1.5, spotOf ? 0.75 : 1.05);
        shake(0.7);
        return true;
      }
      if (event.kind === "attack" && event.who === "sleeper") {
        if (!event.blow) return true;
        const { x, y, z, attack } = event;
        switch (attack) {
          case "stomp":
            sound("sleeper-slam", event, 1.8, 0.85);
            sound("stone", event, 1.3, 0.6);
            burst([x, y + 0.15, z], 22, DUST, 6, 0.14);
            shake(1.4);
            break;
          case "slats":
            sound("boss-snap", event, 1.6, 0.8);
            sound("slash", event, 1.3, 0.7);
            burst([x, y + 2.3, z], 14, EMBER, 5, 0.09);
            shake(0.8);
            break;
          case "pounce":
            sound("slash", event, 1.5, 0.7);
            sound("sleeper-slam", event, 1.1, 1.5);
            break;
          case "scissor":
            sound("boss-sweep", event, 1.4, 1.3);
            burst([x, y + 0.8, z], 10, DUST, 4, 0.1);
            shake(0.6);
            break;
          case "lullaby":
            sound("sleeper-scream", event, 1.8, 1.15);
            shake(0.7);
            break;
        }
        return true;
      }
      if (event.kind === "fall" && event.who === "sleeper") burst([event.x, event.y + 1.2, event.z], 24, GOLD, 3, 0.09, 2);
      return false;
    },
  };
};
