import * as THREE from "three";
import { SCORE } from "../../../src/levels/foes/scream";
import { CADENZA, STRINGS } from "../../../src/levels/foes/scream-finale";
import { doingOf } from "../../../src/levels/meet";
import type { Zone } from "../../../src/levels/world";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, type Moment, Rig, smooth, through } from "../../arena/creatures/rig";
import { createStrokes, odd, type V } from "../../arena/midnight/scene-strokes";
import { petal } from "../meets/opera-petals";
import type { Mood } from "../mood";
import type { Effects } from "../things";
import { bones, glow, NOTES, pose } from "./scream-acts";
import * as air from "./scream-air";
import { trails } from "./scream-body";

/**
 * The Silent Scream's voice made visible: what gathers before a note, the note itself, its marks on the floor and what it leaves
 * behind. The strokes are in `scream-air.ts`; here is when each of them sounds. Outlines on the floor are the rules' own.
 */

const { EMBER, GOLD, HOT, ICE, PEARL, PINK, VIOLET } = air;
const DARK = { air: "#1d1640", below: "#321a3c", above: "#4a3c74", moon: "#8d78bd", haze: { clear: 9, each: 0.05, most: 0.7 } } satisfies Partial<Mood>;
const FROST = { air: "#8290c8", below: "#584a7c", above: "#a9c2f8", moon: "#f3f8ff", haze: { clear: 9, each: 0.05, most: 0.66 } } satisfies Partial<Mood>;

/** The second of each attack, the sound, how loud, and its pace. */
const SOUNDS: Record<string, readonly (readonly [number, string, number, number])[]> = {
  aria: [[0.02, "boss-strings", 1.35, 0.74], [0.3, "sight-in", 1, 0.55], [SCORE.aria.warn, "phone-blast", 1.42, 0.58], [SCORE.aria.warn + 0.02, "angel-call", 1.1, 0.7]],
  glass: [[0.02, "boss-strings", 1.2, 0.9], [0.4, "mirror-bounce", 0.55, 1.2], [0.65, "mirror-bounce", 0.6, 1.35], [0.9, "mirror-bounce", 0.65, 1.5], [SCORE.glass.warn, "boss-snap", 1.42, 1.23], [SCORE.glass.warn + 0.02, "mirror-shot", 1.1, 0.72]],
  peal: [[0.02, "boss-strings", 1.2, 0.66], [0.38, "clock-tick", 1, 0.6], [0.84, "clock-tick", 1.15, 0.52], [SCORE.peal.warn, "clock-bell", 1.4, 0.62], [SCORE.peal.warn + 0.02, "wave", 1.42, 0.73]],
  trill: [[0.02, "boss-strings", 1.35, 1.17], ...NOTES.trill!.flatMap((note, i) => [[note, "clock-scythe", 1.25, 1.35 + 0.12 * i], [note + 0.01, "mirror-bounce", 0.8, 0.9 + 0.14 * i]] as const)],
  hush: [[0.02, "sight-in", 1.35, 0.74], [0.6, "clock-heart", 1, 0.8], [1.12, "clock-heart", 1.2, 0.74], [SCORE.hush.warn, "boss-snare", 1.42, 0.69], [SCORE.hush.warn + 0.03, "embrace-close", 1, 0.66]],
  slash: [[0.02, "boss-strings", 1.3, 1.05], [0.5, "dodge", 1.1, 0.5], [CADENZA.slash.leaps, "dodge", 1.3, 0.8], [CADENZA.slash.warn, "slash", 1.42, 0.62], [CADENZA.slash.warn + 0.02, "boss-whirl", 1.1, 0.8], [CADENZA.slash.again, "slash", 1.42, 0.52], [CADENZA.slash.again + 0.02, "boss-strings", 1.2, 0.6]],
  gliss: [[0.02, "boss-strings", 1.1, 0.85], ...Array.from({ length: STRINGS.count }, (_, i) => [CADENZA.gliss.warn + i * CADENZA.gliss.every, "boss-strings", 1.35, 1 + 0.16 * i] as const)],
  rondo: [[0.02, "boss-strings", 1.2, 0.95], [0.6, "dodge", 1.1, 0.55], [CADENZA.rondo.warn, "boss-whirl", 1.42, 0.78], [CADENZA.rondo.warn + 0.02, "wave", 1.1, 0.95]],
  tutti: [[0.02, "boss-strings", 1.42, 0.6], [CADENZA.tutti.marks, "sight-in", 1.35, 0.5], [CADENZA.tutti.warn, "phone-blast", 1.42, 0.45], [CADENZA.tutti.warn + 0.02, "clock-bell", 1.4, 0.55], [3.5, "dodge", 1.1, 0.55], [CADENZA.tutti.cross, "boss-whirl", 1.42, 0.72], [CADENZA.tutti.cross + 0.02, "slash", 1.2, 0.66], [6.6, "dodge", 1.1, 0.5], [CADENZA.tutti.echo, "boss-whirl", 1.42, 0.62], [CADENZA.tutti.echo + 0.02, "slash", 1.3, 0.55]],
};

/** The ends of her two harps, as they are modelled. */
const WINGTIPS = [["tippingL", 1], ["tippingR", -1]] as const;

/** What is heard while she changes: the second, the sound, how loud, and its pace. */
const BREAKS = [[0.02, "mirror-shot", 1.3, 0.5], [0.05, "angel-call", 1.2, 0.5], [1, "dodge", 1.1, 0.5], [1.5, "boss-strings", 1.2, 0.5], [2.4, "dodge", 1, 0.42], [3.6, "boss-strings", 1.1, 0.75], [4.6, "boss-creak-1", 0.9, 1.2], [5.4, "boss-strings", 1.2, 1]] as const;

/** A splinter of glass that points ahead, 1 m long: pale planes round a hot edge. */
function shard(): PaintMesh {
  const mesh = new PaintMesh();
  const sides = 5;
  const row = (z: number, r: number, turn: number): Vec3[] => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * Math.PI * 2 + turn;
    const own = r * (i % 2 ? 1.25 : 0.8);
    return [Math.cos(a) * own, Math.sin(a) * own * 0.7, z];
  });
  const cut = [PEARL, EMBER, ICE, VIOLET, HOT];
  loft(mesh, [row(-0.4, 0.01, 0), row(-0.2, 0.11, 0), row(0.02, 0.15, 0.3), row(0.75, 0.006, 0.3)], (ring, side) =>
    ({ color: cut[(side + ring * 2) % 5]!, glow: ring === 2 ? 1.45 : 1.2, id: 1 + ring }));
  return mesh;
}
/** A quaver that falls out of the air, 1 m high: it lands on its head. */
function quaver(): PaintMesh {
  const mesh = new PaintMesh();
  const hot = { color: EMBER, glow: 1.5, id: 1 }, pale = { color: HOT, glow: 1.5, id: 2 };
  loft(mesh, [[-0.02, 0.02], [0.05, 0.15], [0.15, 0.2], [0.25, 0.15], [0.32, 0.02]].map(([y, r]) => Array.from({ length: 8 }, (_, i): Vec3 => {
    const a = (i / 8) * Math.PI * 2;
    return [Math.sin(a) * r! * 1.25, y! + Math.sin(a) * r! * 0.35, Math.cos(a) * r! * 0.8];
  })), (ring) => (ring < 2 ? hot : pale));
  mesh.bar([0.21, 0.2, 0], [0.21, 1.05, 0], 0.035, pale);
  mesh.bar([0.21, 1.03, 0], [0.42, 0.8, 0], 0.05, hot);
  mesh.bar([0.42, 0.8, 0], [0.4, 0.56, 0], 0.03, hot);
  return mesh;
}

interface Petal { at: V; v: V; age: number; lasts: number; turn: number; size: number }
/** Something that goes on after its moment: how it is drawn, `s` seconds after it began. */
interface Echo { born: number; lasts: number; draw(s: number): void }

export const effects: Effects = (kit) => {
  const { burst, shake } = kit;
  // What lies on the floor has a layer of its own, so that no storm in the air can ever crowd out a warning.
  const [floor, sky] = [createStrokes(kit.view), createStrokes(kit.view)];
  const [shards, quavers, petals] = [kit.thing(shard(), 30), kit.thing(quaver(), 4), kit.thing(petal(), 80)];
  const all = [shards, quavers, petals];
  const rig = new Rig(bones);
  const [place, spin, size, turn] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Euler(0, 0, 0, "YXZ")];
  const put = (thing: (typeof all)[number], at: V, yaw: number, pitch: number, roll: number, scale: number): void =>
    thing.put(place.compose(new THREE.Vector3(...at), spin.setFromEuler(turn.set(pitch, yaw, roll)), size.setScalar(scale)));

  let echoes: Echo[] = [];
  let leaves: Petal[] = [];
  const heard = new Set<number>();
  const tips: V[][] = trails.map(() => []);
  const wings: V[][] = WINGTIPS.map(() => []);
  let [now, wait, phase, before, begun] = [0, 0, 0, "", -1];
  let gone: { stand: air.Stand; born: number } | null = null;
  let blown = 0;
  /** The floor on which petals come to lie. */
  let ground = 0;

  const echo = (lasts: number, draw: Echo["draw"], late = 0): void => void echoes.push({ born: now + late, lasts, draw });
  const drop = (at: V, v: V, lasts: number): void => {
    if (leaves.length < 78) leaves.push({ at: [...at], v, age: 0, lasts, turn: Math.random() * 9, size: 0.6 + Math.random() * 0.8 });
  };
  const wild = (much: number): number => (Math.random() - 0.5) * 2 * much;
  const shatter = (at: V, much: number): void => echo(0.4, (s) => {
    const [open, left] = [1 - Math.exp(-s * 14), 1 - smooth(0.1, 0.4, s)];
    for (let i = 0; i < 12; i++) {
      const [a, up, long] = [odd(i, 61) * 6.28, odd(i, 62) * 2 - 0.7, (0.5 + 0.8 * odd(i, 63)) * much];
      const way = (u: number): V => [at[0] + Math.sin(a) * u * long, at[1] + up * u * long * 0.7, at[2] + Math.cos(a) * u * long];
      sky.strokes.add(way(0.3 * open), way(0.65 * open), way(open), 0.06 * left * much, i % 3 ? (i % 2 ? ICE : PEARL) : HOT, 1.8, i, 0, 0.2);
    }
  });

  /** The marks of the rules on the floor, and what stands up from them when they strike. */
  function mark(zone: Zone): void {
    const at: V = [zone.x, zone.y, zone.z];
    const near = Math.min(1, zone.t / Math.max(0.01, zone.warn));
    const on = zone.t >= zone.warn;
    const s = zone.t - zone.warn;
    const seed = (zone.id % 40) * 7;
    const first = on && !heard.has(zone.id);
    if (first) heard.add(zone.id);
    switch (zone.kind) {
      case "scream-aria": case "scream-cross": case "scream-echo": {
        const lane: air.Lane = { x: zone.x, y: zone.y, z: zone.z, heading: zone.turn!, half: zone.hw!, long: zone.hd! };
        const from = zone.kind === "scream-aria" ? -1 : 0;
        air.stave(floor.strokes, lane, near, on, zone.t, seed, from, zone.hw! > 1.2 ? 5 : 3);
        if (!first) break;
        const main = zone.kind === "scream-aria" && zone.hw! > 1.2;
        echo(from ? 0.8 : 0.6, (since) => air.pipes(sky.strokes, lane, since, from ? 0.8 : 0.6, seed, main ? 1.1 : zone.kind === "scream-aria" ? 1.7 : 1.5, from));
        if (!from) echo(0.5, (since) => air.slash(sky.strokes, lane, since, 0.5, seed, seed % 2 ? 1 : -1, zone.kind === "scream-cross" ? PINK : VIOLET));
        break;
      }
      case "scream-slash": case "scream-string": case "scream-row": {
        const lane: air.Lane = { x: zone.x, y: zone.y, z: zone.z, heading: zone.turn!, half: zone.hw!, long: zone.hd! };
        air.stave(floor.strokes, lane, near, on, zone.t, seed, -1, zone.kind === "scream-string" ? 1 : zone.kind === "scream-row" ? 5 : 3);
        if (!first) break;
        if (zone.kind === "scream-slash") echo(0.5, (since) => air.crescent(sky.strokes, lane, since, 0.5, seed, seed % 2 ? 1 : -1));
        else if (zone.kind === "scream-string") echo(0.75, (since) => air.pluck(sky.strokes, lane, since, 0.75, seed));
        else echo(1.1, (since) => air.pipes(sky.strokes, lane, since, 1.1, seed, 3.4, -1));
        break;
      }
      case "scream-rondo":
        air.target(floor.strokes, at, zone.r!, near, on, zone.t, seed);
        if (first) echo(0.9, (since) => air.whirl(sky.strokes, at, zone.r!, since, seed));
        break;
      case "scream-trill": {
        if (!on) {
          air.target(floor.strokes, at, zone.r!, near, false, zone.t, seed);
          // The note itself comes down, slowly at first, and is on the floor at the second it hurts.
          const high = 6.5 * (1 - near ** 2.6);
          put(quavers, [at[0], at[1] + high, at[2]], zone.t * 2.2, 0, 0.12 * Math.sin(zone.t * 8), 1.5);
          for (let i = 0; i < 3; i++) sky.strokes.add([at[0] + (i - 1) * 0.16, at[1] + high + 1.5, at[2]], [at[0] + (i - 1) * 0.18, at[1] + high + 2.1, at[2]], [at[0] + (i - 1) * 0.12, at[1] + high + 2.6 + near, at[2]], 0.05 + 0.05 * near, i === 1 ? HOT : PINK, 1.4, seed + i, 0, 0.2);
        } else air.target(floor.strokes, at, zone.r!, 1, true, zone.t, seed);
        if (first) echo(0.75, (since) => air.chime(sky.strokes, at, zone.r!, since, seed));
        break;
      }
      case "scream-hush":
        air.darkBand(floor.strokes, at, zone.r!, zone.inner ?? 0, near, on ? Math.max(0.001, s) : 0, zone.t, seed);
        if (first) echo(0.75, (since) => { if (since > 0.2) air.darkBand(sky.strokes, at, zone.r!, zone.inner ?? 0, 1, since, zone.warn + since, seed); });
        break;
      case "scream-peal":
        air.toll(floor.strokes, at, zone.r!, zone.inner ?? 0, 1 - smooth(zone.lasts - 0.5, zone.lasts, s), zone.t, seed);
        break;
    }
  }

  function drift(dt: number, eye: V, mouth: V | null, draws: number): void {
    leaves = leaves.filter((one) => (one.age += dt) < one.lasts);
    for (const one of leaves) {
      const { at, v } = one;
      if (mouth && draws > 0) {
        const way = [mouth[0] - at[0], mouth[1] - at[1], mouth[2] - at[2]];
        const far = Math.max(0.8, Math.hypot(...way));
        for (const i of [0, 1, 2] as const) v[i] += (way[i]! / far) * 13 * draws * dt;
      }
      const slow = Math.exp(-1.5 * dt);
      const flutter = Math.sin(one.age * 5 + one.turn);
      v[0] = v[0] * slow + flutter * 0.9 * dt;
      v[1] = v[1] * slow - (one.v[1] > -1 ? 1.5 : 0) * dt;
      v[2] = v[2] * slow + Math.cos(one.age * 4 + one.turn) * 0.9 * dt;
      for (const i of [0, 1, 2] as const) at[i] += v[i] * dt;
      if (at[1] < ground + 0.05) [at[1], v[1]] = [ground + 0.05, 0];
      const lens = smooth(0.7, 2.2, Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]));
      // Nothing hangs before her face; what she breathes in is gone at her lips.
      const clear = mouth ? smooth(0.7, 1.7, Math.hypot(at[0] - mouth[0], at[1] - mouth[1] - 0.35, at[2] - mouth[2])) : 1;
      const big = one.size * lens * clear * smooth(0, 0.2, one.age) * (1 - smooth(one.lasts - 0.5, one.lasts, one.age));
      if (big > 0.05) put(petals, at, one.turn + one.age * 1.3, at[1] <= ground + 0.05 ? 1.5 : one.age * 2.4 + one.turn, flutter * 0.8, big);
    }
  }

  return {
    draws: ["scream-slash", "scream-string", "scream-rondo", "scream-row", "scream-glass", "scream-aria", "scream-cross", "scream-echo", "scream-trill", "scream-hush", "scream-peal"],
    show({ w, k, dream, hero, eye, dt }) {
      now = dream;
      for (const thing of all) thing.clear();
      floor.strokes.clear();
      sky.strokes.clear();
      const foe = w.foes.find(({ who }) => who === "scream");
      if (!foe && !gone) {
        [echoes, leaves, phase, begun, before] = [[], [], 0, -1, ""];
        heard.clear();
        for (const line of [...tips, ...wings]) line.length = 0;
      }
      let mouth: V | null = null;
      let draws = 0;
      // Her entrance has pictures of its own.
      if (foe && !w.meet) {
        const stand: air.Stand = { x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.y, z: foe.was.z + (foe.z - foe.was.z) * k, heading: foe.heading };
        const out = air.outOf(stand);
        const { act, t: at } = doingOf(foe, w);
        const t = at ?? dream;
        const moment: Moment = { act, t, time: dream, seed: foe.id, way: foe.way, speed: foe.pace };
        rig.reset();
        pose(rig, act, t, moment);
        const on = (bone: string, p: Vec3): V => out(...rig.point(bone, p));
        mouth = on("head", [0, 3.84, 0.52]);
        const jewel = on("jewel", [0, 2.9, 0.82]);
        const own: number = foe.own.phase;
        ground = foe.y;
        if (act !== before) [before, begun] = [act, -1];
        const from = begun;
        begun = t;
        /** Whether this picture is the first after a second of the act. */
        const comes = (second: number): boolean => at !== null && from < second && t >= second;

        // What is always about her.
        air.mist(sky.strokes, stand, foe.vx, foe.vz, dream, own);
        air.flare(sky.strokes, out, jewel, dream, act === "stagger" || act === "falter" ? 1 : smooth(1.38, 1.72, glow(act, t, moment).weak));
        wait -= dt * (act === "walk" || act === "glide" ? 11 : 6) * (1 + 0.5 * own);
        if (wait < 0 && dt > 0) {
          wait = 1;
          const a = wild(Math.PI);
          drop(on("hair", [Math.sin(a) * 1.1, 4.5 + wild(0.5), -0.3 + Math.cos(a) * 0.4]), [wild(0.7) - foe.vx * 0.2, 0.5 + wild(0.4), wild(0.7) - foe.vz * 0.2], 3.4);
        }
        if (own > phase) {
          // The next movement begins.
          echo(1.5, (s) => air.rose(sky.strokes, out, s));
          for (let i = 0; i < 40; i++) drop(out(wild(1.2), 2 + Math.random() * 3, wild(0.6)), [wild(6), 1 + Math.random() * 4, wild(6)], 3);
          kit.sound("boss-rise", foe, 1.5, 0.9);
          kit.sound("embrace-burst", foe, 1, 0.8);
          shake(0.9);
        }
        phase = own;

        const notes = NOTES[act];
        let charge = 0;
        if (notes) {
          const next = notes.find((note) => t < note);
          const last = notes[notes.length - 1]!;
          if (next !== undefined) charge = smooth(next === notes[0] ? 0.12 : next - 0.6, next - 0.12, t);
          const flies = smooth(last, last + 0.45, t);
          air.halo(sky.strokes, out, dream, next === undefined || next !== notes[0] ? 1 : charge, flies, own);
          if (act === "hush") air.steal(sky.strokes, out, jewel, dream, charge);
          else air.breathIn(sky.strokes, out, mouth, dream, charge * (act === "trill" ? 0.6 : 1));
          draws = charge * (act === "hush" ? 0.5 : 1);
          for (const [i, note] of notes.entries()) {
            const s = t - note;
            const much = act === "trill" ? 0.55 : act === "glass" ? 0.8 : 1;
            air.outcry(sky.strokes, out, mouth, s, much);
            air.floorDust(sky.strokes, out, s, act === "peal" ? 1.35 : much);
            if (!comes(note)) continue;
            // Every petal in the air feels it.
            for (const one of leaves) {
              const way = [one.at[0] - stand.x, one.at[1] - 2.6, one.at[2] - stand.z];
              const far = Math.max(0.7, Math.hypot(...way));
              for (const j of [0, 1, 2] as const) one.v[j] += (way[j]! / far) * (15 * much) / (0.6 + far * 0.22);
            }
            for (let j = 0; j < 12 * much; j++) drop(on("hair", [wild(1.2), 4.6, -0.2]), [Math.sin(stand.heading) * 5 + wild(5), 1.5 + wild(2), Math.cos(stand.heading) * 5 + wild(5)], 2.4);
            burst(mouth, Math.round(12 * much), i % 2 ? PINK : VIOLET, 5, 0.07);
            shake(act === "trill" ? 0.3 : act === "peal" ? 1 : 0.7);
          }
          if (act === "aria") {
            const s = t - SCORE.aria.warn;
            air.voice(sky.strokes, out, mouth, s, 0.95);
            if (s > 0 && s < 0.75) shake(0.22);
          } else if (act === "peal") {
            const s = Math.max(0, t - SCORE.peal.warn);
            const swing = s > 0 ? 0.5 * Math.sin((s * Math.PI * 2) / 0.86) * Math.exp(-1.1 * s) : through([[0, 0], [0.38, 0.3], [0.84, -0.42], [1.24, 0.3], [1.45, 0]], t);
            air.bell(sky.strokes, out, smooth(0.1, 0.95, t) * (1 - smooth(2.5, 3.3, t)), swing, s > 0 ? Math.exp(-1.9 * s) : 0, dream);
          } else if (act === "glass" && t < SCORE.glass.warn) {
            // The splinters grow in the air about her head, turn towards him, and rush together to be thrown.
            const count = 2 + own;
            const rush = smooth(SCORE.glass.warn - 0.15, SCORE.glass.warn, t);
            for (let i = -count; i <= count; i++) {
              const born = smooth(0.22 + 0.09 * (i + count), 0.42 + 0.09 * (i + count), t);
              const a = (i * 1.35) / count;
              const [away, goal] = [out(Math.sin(a) * 2.7, 4.35 + Math.cos(a) * 1.5 + 0.08 * Math.sin(dream * 4 + i), 0.7), out(0, 3.7, 1.2)];
              const here = away.map((v, j) => v + (goal[j]! - v) * rush) as V;
              const [dx, dy, dz] = [hero.x - here[0], hero.y + 1 - here[1], hero.z - here[2]];
              put(shards, here, Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz)), dream * 3 + i, (i ? 1 : 1.5) * born * (1 + 0.3 * Math.sin(born * Math.PI)));
            }
          }
          for (const [second, name, loud, pace] of SOUNDS[act]!) if (comes(second)) kit.sound(name, foe, loud, pace);
          // The house lights go down for every phrase, and the note lights it.
          const since = Math.min(...notes.map((note) => (t >= note ? t - note : 9)));
          const flash = Math.exp(-since * 6) * (act === "trill" ? 0.22 : 0.42);
          if (flash > 0.02) kit.mood?.(FROST, flash);
          else if (charge > 0.02) kit.mood?.(DARK, charge * (act === "hush" ? 0.62 : 0.42));
        }
        sky.strokes.thins = [...eye];
        air.motes(sky.strokes, out, dream, Math.max(own / 2, charge));

        // The ribbons write in the air whenever they are quick.
        trails.forEach((line, i) => {
          const end = line[line.length - 2]!;
          const tip = on(`tip${i}`, [end[0], end[1], end[2]]);
          const past = tips[i]!;
          if (dt > 0) past.unshift(tip);
          if (past.length > 17) past.length = 17;
          const fast = past.length > 4 ? Math.hypot(tip[0] - past[4]![0], tip[1] - past[4]![1], tip[2] - past[4]![2]) : 0;
          air.wake(sky.strokes, past, 0.8 * smooth(0.12, 0.6, fast), i === 1 ? PINK : VIOLET, 1100 + i * 10);
        });

        // Her harps draw their own way through the air.
        WINGTIPS.forEach(([bone, s], i) => {
          const past = wings[i]!;
          if (!foe.own.form && act !== "breaks") return void (past.length = 0);
          const tip = on(bone, [5.2 * s, 3.7, -0.78]);
          if (dt > 0) past.unshift(tip);
          if (past.length > 15) past.length = 15;
          const fast = past.length > 4 ? Math.hypot(tip[0] - past[4]![0], tip[1] - past[4]![1], tip[2] - past[4]![2]) : 0;
          air.wake(sky.strokes, past, 0.7 * smooth(0.3, 1.2, fast), i ? ICE : PEARL, 1500 + i * 10);
        });
        sky.strokes.thins = null;
        // The change: the robe comes undone while the stage goes down, and the harps open with one chord.
        if (act === "breaks") {
          air.unlace(sky.strokes, out, (t - 1) / 2.6);
          air.steal(sky.strokes, out, jewel, dream, smooth(3.4, 5, t) * (1 - smooth(6.9, 7.4, t)));
          if (dt > 0 && t > 1 && t < 3.6 && Math.random() < 0.5) drop(out(wild(1.2), 0.8 + Math.random() * 1.8, wild(1)), [wild(3), 1 + Math.random() * 2, wild(3)], 3.4);
          for (const [second, name, loud, pace] of BREAKS) if (comes(second)) kit.sound(name, foe, loud, pace);
          if (comes(0.05)) {
            burst(mouth, 30, GOLD, 5, 0.09);
            burst(jewel, 24, PEARL, 5, 0.09);
            shake(1);
          }
        } else if (act === "shows") {
          if (comes(0.02)) kit.sound("boss-strings", foe, 1.3, 0.7);
          if (comes(0.6)) {
            echo(1.5, (s) => air.rose(sky.strokes, out, s));
            echo(0.9, (s) => air.whirl(sky.strokes, out(0, 0, 0), 5.5, s, 300));
            for (let i = 0; i < 40; i++) drop(out(wild(1.5), 1.5 + Math.random() * 3, wild(0.8)), [wild(7), 1 + Math.random() * 4, wild(7)], 3);
            for (const [name, loud, pace] of [["boss-rise", 1.5, 0.75], ["angel-call", 1.3, 0.55], ["boss-strings", 1.42, 1.2]] as const) kit.sound(name, foe, loud, pace);
            shake(1);
          }
        }

        if ((act === "stagger" || act === "falter") && comes(0.03)) {
          // The porcelain gives: gold flies from its seams, and the stave behind her falls to pieces.
          burst(mouth, 26, GOLD, 5, 0.09);
          burst(jewel, 16, PEARL, 4, 0.08);
          echo(0.5, (s) => air.halo(sky.strokes, out, s, 1, smooth(0, 0.5, s), own));
          for (let i = 0; i < 24; i++) drop(out(wild(1), 3 + Math.random() * 2, wild(0.6)), [wild(4), wild(2), wild(4)], 2.8);
          kit.sound("mirror-shot", foe, 1.1, 0.55);
          shake(0.8);
        }
      }
      if (gone) {
        const s = dream - gone.born;
        const out = air.outOf(gone.stand);
        air.farewell(sky.strokes, out, s);
        air.rose(sky.strokes, out, s - 1.9);
        if (s < 3.4 && dt > 0 && blown < s * 26) {
          blown++;
          drop(out(wild(1.6), 0.4 + Math.random() * 3.5 * (1 - s / 5), wild(0.9)), [wild(1.6), 2 + Math.random() * 2.5, wild(1.6)], 3.6);
        }
        if (s > 6 || s < 0) [gone, blown] = [null, 0];
      }

      for (const zone of w.zones) if (zone.kind.startsWith("scream-")) mark(zone);
      if (heard.size > 60) heard.clear();
      echoes = echoes.filter(({ born, lasts }) => dream - born <= lasts && dream >= born - 5);
      for (const { born, draw } of echoes) if (dream >= born) draw(dream - born);

      for (const bolt of w.bolts) {
        if (bolt.kind !== "scream-glass") continue;
        const { was, r, t } = bolt;
        const at: V = [was.x + (bolt.x - was.x) * k, was.y + (bolt.y - was.y) * k, was.z + (bolt.z - was.z) * k];
        put(shards, at, Math.atan2(bolt.vx, bolt.vz), -Math.atan2(bolt.vy, Math.hypot(bolt.vx, bolt.vz)), t * 9, r * 3.2);
        const back = (s: number, off: number): V => [at[0] - bolt.vx * s + off * Math.cos(t * 20 + s * 60) * 0.1, at[1] - bolt.vy * s + off * Math.sin(t * 20 + s * 60) * 0.1, at[2] - bolt.vz * s];
        for (let i = 0; i < 3; i++) sky.strokes.add(back(0.02, i), back(0.06, i), back(0.1 + 0.03 * i, i), r * (0.36 - 0.08 * i), [HOT, VIOLET, ICE][i]!, 1.5, bolt.id + i, 0, 0.1);
        if (bolt.health !== null) air.prize(sky.strokes, at, Math.atan2(bolt.vx, bolt.vz), t);
      }
      if (w.hero.bound > 0 && foe) air.stitched(sky.strokes, [hero.x, hero.y, hero.z], dream, Math.min(1, w.hero.bound * 3));
      drift(dt, [...eye], mouth, draws);
      for (const thing of all) thing.show();
      floor.show();
      sky.show();
    },
    happen(event) {
      if (event.kind === "bolt" && event.bolt === "scream-glass") {
        if (event.what === "thrown") return true;
        shatter([event.x, event.y, event.z], event.what === "broken" ? 1.3 : 0.9);
        return;
      }
      if (event.kind === "zone" && event.zone.startsWith("scream-")) return true;
      if (event.kind === "fall" && event.who === "scream") {
        gone = { stand: { x: event.x, y: event.y, z: event.z, heading: event.heading }, born: now };
        blown = 0;
        kit.sound("angel-call", event, 1.2, 0.6);
        return;
      }
      if (event.kind === "own" && event.what === "scream-quiet") {
        const at: V = [event.x, event.y, event.z];
        shatter(at, 1.8);
        burst(at, 26, GOLD, 6, 0.09);
        kit.sound("mirror-shot", event, 1.42, 0.8);
        kit.sound("clock-bell", event, 1.1, 1.4);
        return;
      }
      // Her sounds follow the picture, note by note.
      if (event.kind === "attack" && event.who === "scream") return true;
    },
  };
};
