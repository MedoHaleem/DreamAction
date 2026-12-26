import * as THREE from "three";
import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/fight";
import { cuckoo, CUCKOO, type CuckooOwn } from "../../../src/levels/foes/cuckoo";
import { ahead, chance, floorAt, type Foe, smooth, type Spot, type World } from "../../../src/levels/world";
import { type Creature, Rig, strike } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { C, eyeOf, type Piece, PIECES } from "./cuckoo-shape";

/** Two calls, a whistle, a knock. What is broken off it is clockwork, and rolls away. */

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const BELL = "clock-bell";
/** Its call falls by a minor third, as cuckoos call. */
const [HIGH, LOW] = [1.56, 1.3];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.1, "boss-snap", 0.6, 1.6], [0.16, "slash", 0.6, 1.7], [0.2, BELL, 0.7, HIGH], [0.44, "slash", 0.6, 1.4]],
  windup: [[CUCKOO.calls[0], BELL, 1.2, HIGH], [0.06, "boss-creak", 0.5, 2.2], [0.17, "step", 0.7, 1.6], [CUCKOO.calls[1], BELL, 1.2, LOW], [0.37, "boss-creak", 0.5, 2], [0.49, "windup", 1, 1.35]],
  dive: [[0.01, "slash", 1.2, 0.75], [0.05, "pursuer-charge", 0.45, 1.6]],
  stuck: [[0.01, "boss-strings", 1, 1.6], [0.1, "clock-tick", 0.8, 0.8], [0.5, "boss-creak", 0.6, 1.7], [0.82, "boss-creak", 0.7, 1.9], [1.12, "boss-creak", 0.9, 2.1]],
  nailed: [[0.01, "boss-strings", 1, 1.6], [0.5, "boss-creak", 0.6, 1.7], [0.82, "boss-creak", 0.7, 1.9], [1.12, "boss-creak", 0.9, 2.1]],
  free: [[0.01, "boss-snap", 0.7, 1.7], [0.08, "slash", 0.7, 1.5]],
  off: [[0.01, "boss-snap", 0.7, 1.7], [0.08, "slash", 0.7, 1.5]],
  flinch: [[0.01, "boss-creak", 0.7, 2.2]],
  stagger: [[0.01, "boss-snap", 0.6, 1.5], [0.1, "boss-creak", 0.8, 1.6], [0.5, "clock-tick", 0.8, 1.3], [0.58, "clock-tick", 0.8, 1.4], [0.64, "clock-tick", 0.8, 1.5]],
};

interface Bit {
  kind: Piece;
  at: Spot;
  vx: number;
  vy: number;
  vz: number;
  turn: V3;
  spins: V3;
  t: number;
  lasts: number;
  /** Half of how thick it is, lying on a floor. */
  rests: number;
}
/** A hole its beak has left. */
interface Hole extends Spot {
  t: number;
  turn: number;
}
/** Splinters around a hole. */
const CHIPS = 7;
const MOST = { blade: 48, cog: 8, coil: 8, shingle: 48, roof: 6 } as const;

export const effectsOf = (creature: Creature): Effects => ({ thing, quick, burst, sound, shake }) => {
  const rig = new Rig(creature.bones);
  const kinds = Object.keys(PIECES) as Piece[];
  const things = Object.fromEntries(kinds.map((kind) => [kind, thing(PIECES[kind], MOST[kind])])) as Record<Piece, ReturnType<typeof thing>>;
  let bits: Bit[] = [];
  let holes: Hole[] = [];
  const heard = new Map<number, { act: string; t: number; wing: number }>();
  const trails = new Map<number, V3[]>();
  const spinning = new Set<number>();
  const place = new THREE.Matrix4();
  const [euler, quaternion, where, size] = [new THREE.Euler(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];

  // Only for looks: a dice of its own, so that the picture never changes the fight.
  const luck = { luck: 7 } as World;
  const some = (from: number, to: number): number => from + chance(luck) * (to - from);
  const fling = (kind: Piece, at: Spot, way: V3, wild: number, lasts = some(1.6, 2.4)): void => {
    bits.push({
      kind, at: { ...at }, vx: way[0] + some(-wild, wild), vy: way[1] + some(0, wild), vz: way[2] + some(-wild, wild), turn: [some(0, 6), some(0, 6), some(0, 6)], spins: [some(-14, 14), some(-9, 9), some(-14, 14)], t: 0, lasts,
      rests: { blade: 0.02, cog: 0.03, coil: 0.04, shingle: 0.02, roof: 0.1 }[kind],
    });
    if (bits.length > 90) bits.shift();
  };
  const shatter = (at: Spot, way: V3, withCog: boolean): void => {
    for (let i = 0; i < 8; i++) fling("blade", at, way, 2.8);
    for (let i = 0; i < 6; i++) fling("shingle", at, way, 2.6);
    fling("coil", at, way, 2.4);
    fling("roof", at, way, 1.4, 2.2);
    if (withCog) fling("cog", at, way, 2, 2.6);
    burst([at.x, at.y, at.z], 10, C.wood, 3.4, 0.07, 6);
    burst([at.x, at.y, at.z], 8, C.woodLight, 2.8, 0.05, 6);
  };

  const listen = (foe: Foe, act: string, t: number | null, dt: number, dream: number): number => {
    const last = heard.get(foe.id);
    const from = last?.act === act ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when) sound(name, foe, loud, pace);
    // One beat of its wings in three is heard, on the tick.
    const wing = Math.floor(dream);
    if (last && wing !== last.wing && (act === "fly" || act === "idle")) sound("clock-tick", foe, 0.45, 1.6);
    heard.set(foe.id, { act, t: now, wing });
    return now;
  };

  /** Where it will go through. From its second call a thin ring goes along with him; then it is fixed, and another draws together on to it. */
  const marks = (foe: Foe<CuckooOwn>, w: World, hero: Spot): void => {
    const { aim } = foe.own;
    const at = foe.mood === "windup" ? foe.t : foe.t + cuckoo.tune.windup;
    const [from, until] = [CUCKOO.calls[1], cuckoo.tune.windup + CUCKOO.falls];
    if (at < from || at > until + 0.05) return;
    const { x, y, z } = aim ?? hero;
    const on = floorAt(w, { x, y: y + 0.1, z }) + 0.035;
    const k = Math.min(1, (at - from) / (until - from));
    quick.hoop([x, on, z], CUCKOO.meets, aim ? 0.1 : 0.035, C.ember, aim ? 1.8 : 1.2, 16);
    quick.hoop([x, on, z], CUCKOO.meets * (2.3 - 1.3 * k), 0.04, C.ember, 0.7 + k, 16);
  };
  /** Its eyes flash up as it takes aim: a star at each, seen from far below. */
  const stares = (foe: Foe, eyes: readonly Spot[], k: number, eye: V3): void => {
    if (k === 0) return;
    for (const { x, y, z } of eyes) {
      const [dx, dy, dz] = [eye[0] - x, eye[1] - y, eye[2] - z];
      const far = Math.hypot(dx, dy, dz) || 1;
      const at: V3 = [x + (dx / far) * 0.05, y + (dy / far) * 0.05, z + (dz / far) * 0.05];
      const [side, long] = [[dz / far, -dx / far], 0.085 * k * (1 + 0.12 * Math.sin(foe.t * 60 + foe.id))] as const;
      // Four long rays and four short ones, in the plane that he sees flat.
      for (let i = 0; i < 4; i++) {
        const [c, s] = [Math.cos((i * Math.PI) / 4) * long * (i % 2 ? 0.55 : 1), Math.sin((i * Math.PI) / 4) * long * (i % 2 ? 0.55 : 0.8)];
        quick.beam([at[0] - side[0]! * c, at[1] - s, at[2] - side[1]! * c], [at[0] + side[0]! * c, at[1] + s, at[2] + side[1]! * c], 0.024 * k, C.ember, 2.6);
      }
    }
  };

  return {
    show({ w, k, dream, dt, hero, eye }) {
      const mine = w.foes.filter(({ who }) => who === "cuckoo") as Foe<CuckooOwn>[];
      for (const id of heard.keys()) if (!mine.some((foe) => foe.id === id)) {
        heard.delete(id);
        trails.delete(id);
        spinning.delete(id);
      }
      for (const foe of mine) {
        const { act, t } = cuckoo.doing(foe, w);
        const now = listen(foe, act, t, dt, dream);
        const seen: Foe = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        if (act === "windup" || act === "dive") marks(foe, w, hero);
        if (act === "spin") {
          const middle = { x: seen.x, y: seen.y + 0.4, z: seen.z };
          if (!spinning.has(foe.id)) {
            // Its gear is shot out of its breast, and rolls off on its own.
            spinning.add(foe.id);
            const { x, y, z } = foe.own.way;
            fling("cog", middle, [x * 0.45, y + 1.5, z * 0.45], 1, 2.8);
            fling("shingle", middle, [x * 0.5, y, z * 0.5], 2);
            burst([middle.x, middle.y, middle.z], 12, C.amber, 5, 0.06, 5);
            sound("boss-snap", foe, 1.1, 1.3);
            sound("boss-strings", foe, 1, 1.9);
            sound(BELL, foe, 0.8, 0.85);
          }
          if (some(0, 1) < dt * 22) burst([middle.x, middle.y, middle.z], 1, some(0, 1) < 0.5 ? C.brassLight : C.woodLight, 1.6, 0.05, 5);
        }
        const flies = act === "dive" || (act === "stuck" && now < 0.1);
        if (!flies) trails.delete(foe.id);
        if (act === "windup" || act === "dive") {
          // The herd leads over from one act to the next, and the eyes with it.
          strike(creature, rig, { act, t: now, time: dream, seed: foe.id, way: 0, speed: { ahead: 0, left: 0 }, since: now, ...(act === "dive" && { before: { act: "windup", t: cuckoo.tune.windup } }) });
          const eyes = [1, -1].map((side) => {
            const [left, up, forth] = rig.point("head", eyeOf(side));
            return ahead(seen, forth, left, up);
          });
          stares(foe, eyes, act === "windup" ? smooth(CUCKOO.calls[1], 0.6, now) : 1 - 0.4 * smooth(0.1, 0.3, now), eye);
          if (act === "dive") {
            const trail = trails.get(foe.id) ?? [];
            for (const { x, y, z } of eyes) trail.push([x, y, z]);
            while (trail.length > 24) trail.shift();
            trails.set(foe.id, trail);
          }
        }
        const trail = trails.get(foe.id) ?? [];
        for (let i = 2; i < trail.length; i++) quick.beam(trail[i - 2]!, trail[i]!, 0.04 * (i / trail.length), C.ember, 2.2);
      }
      for (const hole of holes) {
        hole.t += dt;
        const there = smooth(0, 0.05, hole.t) * (1 - smooth(2.2, 3, hole.t));
        if (there === 0) continue;
        // Dark in the middle, and around it what its beak has broken up, all of it standing out of the floor.
        for (const turn of [0, Math.PI / 4]) quick.box([hole.x, hole.y + 0.008, hole.z], [0.13 * there, 0.012, 0.13 * there], C.black, 0, [0, hole.turn + turn, 0]);
        for (let i = 0; i < CHIPS; i++) {
          const a = hole.turn + ((i + 0.3 * Math.sin(i * 7)) / CHIPS) * Math.PI * 2;
          const long = 0.075 + 0.05 * Math.abs(Math.sin(i * 3.7));
          const steep = 0.45 + 0.4 * Math.abs(Math.cos(i * 2.9));
          const out = 0.07 + Math.cos(steep) * long * 0.5;
          quick.box([hole.x + Math.sin(a) * out, hole.y + Math.sin(steep) * long * 0.45 * there, hole.z + Math.cos(a) * out], [0.05 + 0.02 * Math.sin(i * 5), 0.022, long * there], i % 3 ? C.shingle : C.shingleLight, 0, [-steep, a, 0]);
        }
      }
      holes = holes.filter(({ t }) => t < 3);
      for (const kind of kinds) things[kind].clear();
      bits = bits.filter((bit) => (bit.t += dt) < bit.lasts);
      for (const bit of bits) {
        bit.vy -= 12 * dt;
        const next = { x: bit.at.x + bit.vx * dt, y: bit.at.y + bit.vy * dt, z: bit.at.z + bit.vz * dt };
        const floor = floorAt(w, bit.at, 0.1);
        if (next.y < floor + bit.rests && floor < bit.at.y + 0.05 && bit.vy < 0) {
          // Up again, but not far; then it lies flat, and only a wheel goes on.
          if (bit.vy < -2.2) sound(bit.kind === "blade" || bit.kind === "cog" ? "clock-tick" : "step", next, 0.35, some(1.2, 1.7));
          next.y = floor + bit.rests;
          bit.vy = bit.vy < -1 ? -bit.vy * 0.35 : 0;
          const drag = bit.kind === "cog" ? 0.85 : 0.5;
          [bit.vx, bit.vz] = [bit.vx * drag, bit.vz * drag];
          bit.spins = [bit.spins[0] * 0.3, bit.spins[1] * 0.6, bit.spins[2] * 0.3];
          const flat = bit.kind === "cog" ? Math.PI / 2 : 0;
          bit.turn = [flat + (bit.turn[0] - flat) * 0.25, bit.turn[1], bit.turn[2] * 0.25];
        }
        bit.at = next;
        bit.turn = [bit.turn[0] + bit.spins[0] * dt, bit.turn[1] + bit.spins[1] * dt, bit.turn[2] + bit.spins[2] * dt];
        const left = 1 - smooth(bit.lasts - 0.4, bit.lasts, bit.t);
        things[bit.kind].put(place.compose(where.set(next.x, next.y, next.z), quaternion.setFromEuler(euler.set(...bit.turn)), size.set(left, left, left)));
      }
      for (const kind of kinds) things[kind].show();
    },
    happen(event) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "cuckoo";
      if (event.kind === "fall" && event.who === "cuckoo") {
        if (event.by !== "embrace" && event.by !== "away") {
          shatter({ x: event.x, y: event.y + 0.45, z: event.z }, [0, 1.5, 0], !spinning.has(event.id));
          sound("boss-snap", event, 0.9, 1.2);
          sound("boss-strings", event, 0.9, 2);
        }
        return false;
      }
      if (event.kind !== "own" || !event.what.startsWith("cuckoo-")) return false;
      const at: V3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "cuckoo-stuck":
          holes.push({ x: event.x, y: event.y, z: event.z, t: 0, turn: event.x * 9 });
          sound("stone", event, 1.3, 0.8);
          sound("pursuer-slam", event, 0.35, 1.7);
          burst([at[0], at[1] + 0.05, at[2]], 12, C.woodLight, 3.4, 0.06, 7);
          burst([at[0], at[1] + 0.05, at[2]], 6, C.steel, 2.4, 0.045, 7);
          shake(0.28);
          return true;
        case "cuckoo-nailed":
          sound("stone", event, 1.3, 1);
          burst(at, 12, C.woodLight, 3, 0.06, 7);
          shake(0.2);
          return true;
        case "cuckoo-bounce":
          sound("hit", event, 1.2, 1.2);
          sound("boss-strings", event, 0.8, 1.7);
          burst(at, 7, C.brassLight, 3, 0.05, 5);
          return true;
        case "cuckoo-rings":
          sound("clock-tick", event, 1.2, 1.9);
          burst(at, 5, C.steelLight, 3.6, 0.035, 6);
          return true;
        case "cuckoo-smash":
          sound("stone", event, 1.4, 0.7);
          sound("pursuer-slam", event, 0.5, 1.5);
          burst(at, 14, C.brassLight, 5, 0.06, 6);
          shake(0.35);
          return true;
        default: return false;
      }
    },
  };
};
