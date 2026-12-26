import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { paceOf } from "../../../src/arena/cards";
import { CISTERN, type CisternOwn, jetAngle, jetLine, jetLong, jetOf, slopeOf, whipLag, whirlAt } from "../../../src/levels/foes/cistern";
import { doingOf } from "../../../src/levels/meet";
import { ahead, type Foe, type World, type Zone } from "../../../src/levels/world";
import { blend, cross, hex, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, loft, type Moment, Rig, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { hatchNow, LINKS, nozzleNow, pose } from "./cistern-acts";
import { BONES, TORN } from "./cistern-shape";
import { crownMesh, DEEP, dice, EMBER, FOAM, HOT, pour, RUST, streamSkin, WATER, waveSkin } from "./cistern-water";

/** What the Cistern throws and leaves behind: its jets, wave, drops and puddles, its marks on the roof and its sounds. Water is water; a thin ember line in it says that it hurts. */

const [AMBER, DUST, STONE, CLEFT] = ["#ffb02e", "#aab2cc", "#1b1a2c", "#3a3a66"].map(hex) as [Rgb, Rgb, Rgb, Rgb];

/** A round drop with a ragged tail: its middle at the origin, and its tail towards +y. */
function dropMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const sides = 11;
  const rows = [[-0.42, 0.04], [-0.38, 0.17], [-0.24, 0.33], [-0.06, 0.4], [0.01, 0.41], [0.25, 0.33], [0.42, 0.19], [0.62, 0.1], [0.86, 0.02]] as const;
  loft(mesh, rows.map(([up, r], row) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = ((i + row * 0.5) / sides) * Math.PI * 2;
    const far = r * (0.94 + 0.1 * dice(i, row)) * (row > 5 ? 0.7 + 0.8 * dice(i, 3) : 1);
    return [Math.sin(a) * far, up + (row > 5 ? 0.12 * dice(i, row) : 0), Math.cos(a) * far];
  })), (r, i) => {
    // One ember ring round its middle; dark water in front, and foam that streams off its back.
    const lot = dice(r * 3, i * 7);
    if (r === 3) return { color: HOT, glow: 1.3 };
    if (r > 5) return { color: lot > 0.3 ? FOAM : blend(WATER, FOAM, 0.4) };
    return { color: scale(lot > 0.82 ? blend(WATER, FOAM, 0.6) : r < 2 ? blend(DEEP, WATER, lot) : WATER, 0.85 + 0.35 * dice(i, r)) };
  });
  return mesh;
}
/** A puddle, 1 m to its rim, with rings in it. */
function puddleMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const ring = (r: number, up: number, own: number): Vec3[] => Array.from({ length: 16 }, (_, i): Vec3 => {
    const far = r * (0.9 + 0.12 * Math.sin(i * 2.3 + own) + 0.06 * Math.sin(i * 5.1));
    return [Math.sin((i / 16) * Math.PI * 2) * far, up, Math.cos((i / 16) * Math.PI * 2) * far];
  });
  loft(mesh, [ring(1.03, 0.004, 0), ring(0.95, 0.03, 0), ring(0.72, 0.026, 0.3), ring(0.46, 0.028, 0.6), ring(0.2, 0.026, 1)], (r, i) => ({ color: r === 0 ? FOAM : scale(blend(r % 2 ? WATER : DEEP, FOAM, dice(r, i) > 0.8 ? 0.35 : 0.03), 0.8 + dice(i, r) * 0.5) }), "last");
  return mesh;
}
/** One piece of water that falls: 1 m long, 1 m thick, its thin end up. */
function dripMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const rows = [[-0.5, 0.08], [-0.38, 0.4], [-0.16, 0.5], [0.16, 0.32], [0.5, 0.04]] as const;
  loft(mesh, rows.map(([up, r], row) => Array.from({ length: 5 }, (_, i): Vec3 => {
    const a = ((i + row * 0.5) / 5) * Math.PI * 2;
    return [Math.sin(a) * r, up, Math.cos(a) * r];
  })), (r, i) => ({ color: blend(WATER, FOAM, i % 5 === 1 || r === 0 ? 0.8 : 0.25 + 0.2 * dice(r, i)) }));
  return mesh;
}
/** A crown of water where something fell into it. */
interface Crown { x: number; y: number; z: number; t: number; r: number; seed: number }
interface Scar { x: number; y: number; z: number; t: number; r: number; seed: number }

export const effects: Effects = (kit) => {
  const { quick } = kit;
  const [drops, puddles, splashes, drips] = [kit.thing(dropMesh(), 12), kit.thing(puddleMesh(), 20), kit.thing(crownMesh(), 40), kit.thing(dripMesh(), 60)];
  const COLUMNS = 21;
  const [streams, sheet, threads, gushes, waves] = [streamSkin(kit, 27, 4, 10), streamSkin(kit, 19, 1, 26, { winds: false, rough: 0.05, falls: true }), streamSkin(kit, 15, 16, 6, { ember: false, winds: false, rough: 0.16 }), streamSkin(kit, 19, 1, 16, { ember: false, winds: false, rough: 0.05, falls: true }), waveSkin(kit, COLUMNS)];
  const things = [drops, puddles, splashes, drips, streams, sheet, threads, gushes, waves];
  const rig = new Rig(BONES);
  const [place, spin, size, pos] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const [upward, way] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
  let scars: Scar[] = [];
  let crowns: Crown[] = [];
  let eye: V3 = [0, 0, 0];
  let drawn = 0;
  /** It has fallen: where, and for how long; its rules' creature is gone by then. */
  let dying: { x: number; y: number; z: number; heading: number; t: number; id: number } | null = null;
  let spilled = 0;
  /** How the floor under it leans: metres higher for each metre to +x and to +z. What is left of it lies on the same slope. */
  let slope = { x: 0, z: 0 };
  /** How high the floor lies at a place, as seen from another one on it. */
  const lies = (from: { x: number; y: number; z: number }, x: number, z: number): number => from.y + (x - from.x) * slope.x + (z - from.z) * slope.z;
  /** A ring on the floor. */
  const circle = (at: { x: number; y: number; z: number }, r: number, wide: number, color: Rgb, glow: number, count = 28, from = 0, to = Math.PI * 2): void => {
    if (!slope.x && !slope.z) return quick.hoop([at.x, at.y + 0.03, at.z], r, wide, color, glow, count, from, to);
    const point = (i: number): V3 => {
      const a = lerp(from, to, i / count);
      const [x, z] = [at.x + Math.sin(a) * r, at.z + Math.cos(a) * r];
      return [x, lies(at, x, z) + 0.02, z];
    };
    for (let i = 0; i < count; i++) quick.beam(point(i + 0.04), point(i + 0.96), wide, color, glow);
  };
  const shear = new THREE.Matrix4();
  const puddle = (at: { x: number; y: number; z: number }, up: number, turn: number, r: number): void => {
    if (r <= 0) return;
    place.compose(pos.set(0, 0, 0), spin.setFromAxisAngle(upward, turn), size.setScalar(r));
    shear.set(1, 0, 0, at.x, slope.x, 1, slope.z, at.y + up, 0, 0, 1, at.z, 0, 0, 0, 1);
    puddles.put(place.premultiply(shear));
  };
  /** Water that jumps up in points around a place: how far out it reaches, and how high. */
  const splash = (x: number, y: number, z: number, wide: number, high: number, turn: number): void => {
    if (wide > 0.02 && high > 0.02) splashes.put(place.compose(pos.set(x, y, z), spin.setFromAxisAngle(upward, turn), size.set(wide, high, wide)));
  };
  /** For what splashes all the time: it jumps to another turn and height some fifteen times a second. */
  const jumps = (x: number, y: number, z: number, wide: number, high: number, clock: number, seed: number): void => {
    const n = Math.floor(clock * 15 + seed);
    splash(x, y, z, wide * (0.8 + 0.4 * dice(n, seed)), high * (0.65 + 0.6 * dice(seed, n)), n * 2.4);
  };

  /** The outline of a round place, and how much of its warning is over. */
  const round = (zone: Zone, clock: number): void => {
    const near = Math.min(1, zone.t / Math.max(0.01, zone.warn));
    const r = zone.r!;
    const glow = 0.8 + near * 1.1 + (near > 0.75 ? 0.4 * Math.sin(clock * 45) : 0);
    circle(zone, r, 0.1, EMBER, glow, Math.min(40, Math.ceil(r * 12)));
    circle(zone, r * near, 0.06, HOT, glow * 0.8, Math.min(30, 10 + Math.ceil(r * 5)));
  };
  const lane = (zone: Zone): void => {
    const near = Math.min(1, zone.t / zone.warn);
    const [c, s] = [Math.cos(zone.turn!), Math.sin(zone.turn!)];
    const at = (x: number, z: number): V3 => {
      const [px, pz] = [zone.x + x * c + z * s, zone.z - x * s + z * c];
      return [px, lies(zone, px, pz) + 0.03, pz];
    };
    const long = CISTERN.flood.runs * smooth(0, 0.6, near);
    for (const side of [-1, 1]) quick.beam(at(side * zone.hw!, 0), at(side * zone.hw!, long), 0.09, EMBER, 0.8 + near);
    quick.beam(at(-zone.hw!, long), at(zone.hw!, long), 0.07, EMBER, 0.7 + near * 0.6);
    // Chevrons run the way that the water will take.
    for (let i = 0; i < 6; i++) {
      const z = ((i / 6 + zone.t * 0.9) % 1) * long;
      for (const side of [-1, 1]) quick.beam(at(side * 1.7, z - 0.8), at(0, z), 0.07, HOT, 0.3 + near * 1.1);
    }
    quick.beam(at(-zone.hw! * near, 0), at(zone.hw! * near, 0), 0.16, EMBER, 1 + near);
  };
  const wave = (zone: Zone, clock: number): void => {
    const on = zone.t - zone.warn;
    const left = zone.lasts - on;
    const [c, s] = [Math.cos(zone.turn!), Math.sin(zone.turn!)];
    const grown = smooth(0, 0.14, on + 0.04) * (0.2 + 0.8 * smooth(0, 0.45, left));
    waves.put(Array.from({ length: COLUMNS }, (_, i) => {
      const side = (i / (COLUMNS - 1)) * 2 - 1;
      const x = side * zone.hw!;
      // Highest in the middle while it spreads. Neighbours never differ much, or it would be a row of blocks.
      const swell = 0.05 * Math.sin(clock * 5.2 + i * 0.75) + 0.035 * Math.sin(clock * 8.3 - i * 1.3);
      const high = (0.92 + 0.5 * (1 - smooth(0, 0.7, on)) + swell) * (1 - 0.2 * side * side) * grown * (0.4 + 0.6 * smooth(0, 0.16, 1 - Math.abs(side)));
      const z = -0.45 * side * side * (zone.hw! / CISTERN.flood.lane) + 0.07 * Math.sin(clock * 4.4 + i * 0.6);
      const floor = lies(zone, zone.x + x * c + z * s, zone.z - x * s + z * c);
      if (Math.random() < 0.09) kit.burst([zone.x + x * c + (z + 0.5) * s, floor + high, zone.z - x * s + (z + 0.5) * c], 1, FOAM, 2.4, 0.07);
      // It leans further over as it runs, and rights itself again and again.
      const curl = 1 + 0.12 * Math.sin(clock * 6 + i * 0.5);
      return { at: [zone.x + x * c + z * s, floor, zone.z - x * s + z * c] as V3, way: [c, 0, -s] as V3, across: [s, 0, c] as V3, wide: curl * (0.75 + 0.25 * grown), deep: high };
    }));
  };
  /** Lies across a line of water so that its ember side looks at whoever watches. */
  const across = (a: V3, b: V3): V3 => cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [eye[0] - (a[0] + b[0]) / 2, eye[1] - (a[1] + b[1]) / 2, eye[2] - (a[2] + b[2]) / 2]);
  /** Thin and smooth out of the pipe, wider towards its end. */
  const stream = (line: (k: number) => V3, thick: number, clock: number, long: number): void => {
    if (thick < 0.03 || long < 0.3) return;
    pour(streams, line, (k) => {
      const wide = thick * (0.72 + 0.75 * k) * (1 + 0.07 * Math.sin(clock * 38 - k * 21));
      return [wide, wide];
    }, across(line(0), line(1)), (clock * 15) / 0.6);
  };
  /** Plain water that runs out of it and hurts nobody: one ribbon that gets thinner on its way down, and splashes there. */
  const trickle = (from: Vec3, reach: V3, floor: number, thick: number, clock: number, seed: number): void => {
    if (thick < 0.012) return;
    const fall = Math.max(0.2, from[1] - floor);
    const line = (k: number): V3 => {
      const sway = 0.03 * Math.sin(clock * 7 + seed * 5 + k * 5) * k;
      return [from[0] + reach[0] * k + sway, from[1] - fall * k ** 1.7, from[2] + reach[2] * k + sway];
    };
    pour(threads, line, (k) => {
      const wide = thick * 0.62 * (1 - 0.6 * k) * (1 + 0.16 * Math.sin(clock * 11 - k * 13 + seed));
      return [wide, wide * 0.8];
    }, across(line(0), line(1)), clock * 13 + seed * 2);
    const end = line(1);
    jumps(end[0], floor + 0.03, end[2], thick * 1.9, thick * 1.7, clock, seed + 60);
    if (Math.random() < 0.25) kit.burst(line(0.98), 1, FOAM, 1.2, 0.045);
  };
  /** A leak: pieces of water, one after the other, that get longer and thinner as they fall. */
  const leak = (from: V3, under: { x: number; y: number; z: number }, thick: number, clock: number, seed: number): void => {
    const floor = lies(under, from[0], from[2]);
    const high = from[1] - floor;
    if (high < 0.3 || thick < 0.01) return;
    const PIECES = 5;
    for (let i = 0; i < PIECES; i++) {
      const run = (clock * 5) / (high * 1.45) + (i + 0.45 * dice(i, seed)) / PIECES;
      const [k, own] = [run % 1, dice(i, Math.floor(run) + seed)];
      const long = lerp(0.15, 0.35, k) * (0.8 + 0.4 * own);
      const wide = lerp(thick, thick * 0.47, k);
      const sway = 0.05 * (own - 0.5);
      drips.put(place.compose(pos.set(from[0] + sway, from[1] - high * k ** 1.45, from[2] - sway), spin.identity(), size.set(wide, long, wide)));
    }
    jumps(from[0], floor + 0.01, from[2], 0.16, 0.13, clock, seed + 40);
  };
  const scar = ({ x, y, z }: { x: number; y: number; z: number }, r: number): void => void (scars = [...scars.slice(-2), { x, y, z, t: 0, r, seed: Math.random() * 99 }]);

  /** What runs out of its open belly, and the light that the crack throws on the floor in front. */
  const bleed = (foe: Foe, rig: Rig, world: (p: Vec3) => V3, much: number, clock: number, many: number): void => {
    const ends: readonly Vec3[] = [[0.03, 1.84, 0.72], [0.3, 1.94, 0.86], [-0.2, 2.06, 1.0]];
    ends.slice(0, many).forEach((end, i) => {
      const out = foe.heading + [0.05, 0.6, -0.55][i]!;
      const far = [0.55, 0.75, 0.7][i]! * (1 + 0.12 * Math.sin(clock * 5.4 + i));
      const from = world(rig.point("base", end));
      const reach: V3 = [Math.sin(out) * far, 0, Math.cos(out) * far];
      trickle(from, reach, lies(foe, from[0] + reach[0], from[2] + reach[2]), [0.24, 0.14, 0.12][i]! * much, clock, i * 1.3);
    });
    const pool = ahead(foe, 1.25);
    const wet = 1.5 * much * (many > 1 ? 1 : 0.7);
    pool.y = lies(foe, pool.x, pool.z);
    puddle(pool, 0.006, foe.id, wet);
    const wets = (a: number, r: number): V3 => [pool.x + Math.sin(a) * r, lies(pool, pool.x + Math.sin(a) * r, pool.z + Math.cos(a) * r) + 0.045, pool.z + Math.cos(a) * r];
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + dice(i, 41) * 0.3;
      const [r0, r1] = [wet * (0.25 + 0.2 * dice(i, 42)), wet * (0.5 + 0.32 * dice(i, 43)) * (0.92 + 0.08 * Math.sin(clock * 5.4 + i))];
      if (r1 <= r0) continue;
      quick.beam(wets(a, r0), wets(a, r1), 0.045, AMBER, (i % 3 ? 0.6 : 1.1) * much);
    }
  };

  const own = (foe: Foe<CisternOwn>, w: World, dream: number, clock: number, dt: number, hero: { x: number; z: number }): void => {
    const { act, t: at } = doingOf(foe, w);
    const t = at ?? dream;
    if (foe.mood === "rise" && t < 0.9) return;
    rig.reset();
    const moment: Moment = { act, t, time: dream, seed: foe.id, way: foe.way, speed: foe.pace };
    pose(rig, act, t, moment);
    const world = ([x, y, z]: Vec3): V3 => {
      const p = ahead(foe, z, x, y);
      return [p.x, p.y, p.z];
    };
    const pipes = (["L", "R"] as const).map((side) => world(nozzleNow(rig, side)));
    const hatch = world(hatchNow(rig));

    if (act === "jets") {
      const { aims, from, to, out, over } = CISTERN.jets;
      const now = t < from ? out : jetAngle(t);
      if (t > aims && t < to) {
        const near = Math.min(1, (t - aims) / (from - aims));
        const glow = 0.85 + near * 0.6 + (t < from && near > 0.75 ? 0.35 * Math.sin(clock * 45) : 0);
        for (const side of [1, -1] as const) {
          // All that this pipe will sweep, as far as the water will really come; what it has passed is wiped out.
          const STEPS = 12;
          const rays = Array.from({ length: STEPS + 1 }, (_, i) => {
            const { a, way: [x, , z], free } = jetLine(w, foe, lerp(now, over, i / STEPS), side);
            const far = free * Math.hypot(x, z);
            const long = Math.hypot(x, z) || 1;
            const on = (r: number): V3 => {
              const [px, pz] = [a.x + (x / long) * r, a.z + (z / long) * r];
              return [px, lies(foe, px, pz) + 0.03, pz];
            };
            return { far, on };
          });
          const [first, last] = [rays[0]!, rays[STEPS]!];
          // The side it begins on stands out: from there it comes.
          if (t < from) quick.beam(first.on(1.6), first.on(lerp(1.6, first.far, smooth(0, 0.4, near))), 0.12, HOT, glow + 0.3);
          quick.beam(last.on(1.6), last.on(lerp(1.6, last.far, smooth(0, 0.4, near))), 0.09, EMBER, glow);
          const arc = (r: number, wide: number, bright: number): void => {
            for (let i = 0; i < STEPS; i++) {
              const [p, q] = [rays[i]!, rays[i + 1]!];
              const [m, n] = [Math.min(r, p.far), Math.min(r, q.far)];
              // Behind a wall there is nothing to mark.
              if (r < 11 && (p.far < r || q.far < r)) continue;
              quick.beam(p.on(m), q.on(n), wide, EMBER, bright);
            }
          };
          arc(CISTERN.jets.range, 0.09, glow);
          // It fills from outside to inside as the time runs out.
          [10.5, 8, 5.5, 3].forEach((r, i) => {
            if (near >= (i + 1) / 4.3) arc(r, 0.06, 0.85);
          });
          if (t < from && Math.random() < 0.2 + near * 0.5) kit.burst(pipes[side === 1 ? 0 : 1]!, 1, FOAM, 0.8 + near, 0.05, 5);
        }
      }
      if (jetLong(t) > 0) {
        const ends = ([1, -1] as const).map((side, i): V3 => {
          const { b } = jetOf(w, foe, t, side);
          const [a, end] = [pipes[i]!, [b.x, b.y, b.z] as V3];
          const long = Math.hypot(end[0] - a[0], end[1] - a[1], end[2] - a[2]);
          stream((k) => [lerp(a[0], end[0], k), lerp(a[1], end[1], k) + 0.35 * k * (1 - k), lerp(a[2], end[2], k)], 0.17, clock, long);
          // Where it is low enough to hit him, a thin line on the floor goes along with it.
          const near: V3 = [lerp(a[0], end[0], 0.18), 0, lerp(a[2], end[2], 0.18)];
          quick.beam([near[0], lies(foe, near[0], near[2]) + 0.03, near[2]], [end[0], lies(foe, end[0], end[2]) + 0.03, end[2]], 0.07, HOT, 1.4);
          jumps(end[0], end[1], end[2], 0.62, 0.6, clock, i);
          if (Math.random() < 0.8) kit.burst([end[0], end[1] + 0.1, end[2]], 2, Math.random() < 0.8 ? FOAM : WATER, 3.6, 0.08);
          return end;
        });
        // Where the two meet they burst against one another.
        const inward = -jetAngle(t);
        if (inward > 0.05 && ends.length === 2) {
          const far = (2.05 - Math.sin(inward) * 1.02) / Math.tan(inward) + 0.85;
          const k = far / CISTERN.jets.range;
          if (k < 0.95) {
            const meet = ahead(foe, far, 0);
            meet.y = lies(foe, meet.x, meet.z) + lerp(2.3, 0, k) + 0.1;
            jumps(meet.x, meet.y, meet.z, 0.8, 0.8, clock, 3);
            jumps(meet.x, meet.y, meet.z, 0.45, 1.2, clock, 5);
            kit.burst([meet.x, meet.y, meet.z], 3, FOAM, 4.5, 0.1);
          }
        }
      }
      if (t > to + 0.15 && t < to + 1.3) pipes.forEach((pipe, i) => leak(pipe, foe, 0.13 * (1 - smooth(to + 0.6, to + 1.3, t)), clock, i));
    }
    if (act === "flood" && t > CISTERN.flood.pours - 0.1 && t < CISTERN.flood.ends + 0.25) {
      const { pours, ends, start } = CISTERN.flood;
      const much = smooth(pours - 0.1, pours + 0.02, t) * (1 - smooth(ends - 0.35, ends + 0.25, t));
      const foot = ahead(foe, start + 0.95 + 0.06 * Math.sin(clock * 9), 0);
      foot.y = lies(foe, foot.x, foot.z) + 0.02;
      const long = smooth(pours - 0.1, pours + 0.06, t);
      // One falling sheet: as wide as the hatch where it leaves it, and twice as wide as him on the floor.
      pour(sheet, (k) => {
        const s = k * long;
        return [lerp(hatch[0], foot.x, s ** 0.8), lerp(hatch[1], foot.y, s ** 1.9), lerp(hatch[2], foot.z, s ** 0.8)];
      }, (k) => [(0.29 + 0.4 * smooth(0, 0.22, k) + 0.42 * k) * (0.3 + 0.7 * much) * (1 + 0.04 * Math.sin(clock * 21 - k * 11)), (0.2 - 0.05 * k + 0.05 * Math.sin(clock * 16 - k * 14)) * much + 0.01], [Math.cos(foe.heading), 0, -Math.sin(foe.heading)], (clock * 8) / 0.3);
      if (Math.random() < 0.9) kit.burst(world([(Math.random() - 0.5) * 2.4, 0.15, start + 1]), 3, Math.random() < 0.75 ? FOAM : WATER, 3.6, 0.09);
      for (let i = 0; i < 4; i++) {
        const p = ahead(foe, start + 1.1, (i - 1.5) * 0.62);
        jumps(p.x, lies(foe, p.x, p.z), p.z, 0.5 * much, 0.42 * much, clock, 11 + i);
      }
    }
    // What is left of it runs over the edge of the walkway.
    if (act === "flood" && t > 2.65 && t < 4) for (const [i, x] of [-0.28, 0.05, 0.3].entries()) leak(world(rig.point("tank", [x, 2.58, 1.66])), foe, [0.09, 0.13, 0.08][i]! * (1 - smooth(3.1, 4, t)), clock, i * 5 + 2);
    if (act === "squat") {
      const { marks, from, to, r } = CISTERN.squat;
      if (t > marks && t < from) {
        // Two bows run round in the ring the way it will spin, each from where a pipe points.
        const zone = w.zones.find(({ by, kind }) => by === foe.id && kind === "cistern-whirl");
        const near = (t - marks) / (from - marks);
        if (zone) for (const side of [1, -1]) {
          const begins = foe.heading + (side * Math.PI) / 2;
          for (const far of [2.9, 4.05]) circle(zone, far, 0.07, HOT, 0.5 + near * 0.8, 12, begins, begins + 2.6 * near);
        }
      }
      if (t > from - 0.12 && t < to + 0.1) {
        const much = smooth(from - 0.12, from + 0.02, t) * (1 - smooth(to - 0.1, to + 0.1, t));
        for (const [i, side] of ([1, -1] as const).entries()) {
          const start = pipes[i]!;
          const r0 = Math.hypot(start[0] - foe.x, start[2] - foe.z);
          // Each piece of the water flies on from where the pipe was when it left it, so all of it is one bow.
          const line = (k: number): V3 => {
            const far = r0 + (r - r0) * k;
            const a = foe.heading + whirlAt(t - whipLag(far)) + (side * Math.PI) / 2;
            const stray = (1 - k) ** 3;
            const [x, z] = [lerp(foe.x + Math.sin(a) * far, start[0], stray), lerp(foe.z + Math.cos(a) * far, start[2], stray)];
            return [x, lerp(lies(foe, x, z) + 0.05, start[1], 1 - k ** 1.7), z];
          };
          stream(line, 0.2 * much, clock, r - r0);
          const goal = line(1);
          if (much > 0.3) for (let n = 0; n < 4; n++) {
            // It leaves water jumping behind it on the floor, which dies down.
            const a = foe.heading + whirlAt(t - whipLag(r) - n * 0.045) + (side * Math.PI) / 2;
            const [x, z] = [foe.x + Math.sin(a) * (r - 0.1), foe.z + Math.cos(a) * (r - 0.1)];
            jumps(x, lies(foe, x, z), z, 0.5 - n * 0.07, 0.6 * (1 - n / 4.5), clock, 20 + i * 5 + n);
          }
          if (Math.random() < 0.8) kit.burst(goal, 2, FOAM, 3.4, 0.08);
        }
      }
      if (t > to + 0.12 && t < 3.3) pipes.forEach((pipe, i) => leak(pipe, foe, 0.1 * (1 - smooth(2.8, 3.3, t)), clock, i));
    }
    if (act === "gulp") {
      const { opens, sucks, bites, mouth, r, full, shuts } = CISTERN.gulp;
      if (t > opens - 0.45 && t < bites) {
        const jaws = ahead(foe, mouth);
        jaws.y = lies(foe, jaws.x, jaws.z);
        const near = Math.min(1, (t - opens + 0.45) / (sucks - opens + 0.45));
        circle(jaws, r, 0.11, EMBER, 0.9 + near + 0.3 * Math.sin(clock * 30), 20);
        // Everything runs towards the mouth: streaks of air along the floor, and up into it.
        const much = smooth(sucks - 0.1, sucks + 0.4, t) * (1 - smooth(bites - 0.2, bites, t));
        for (let i = 0; i < 40 * much; i++) {
          const life = (dice(i, 3) + clock * (0.55 + 0.3 * dice(i, 4))) % 1;
          const a = foe.heading + (dice(i, 1) - 0.5) * 2.5;
          const far = (3 + 10 * dice(i, 2)) * (1 - life) ** 1.5;
          const high = 0.15 + dice(i, 5) * 1.5;
          const on = (extra: number): V3 => {
            const d = far + extra;
            const lift = Math.exp(-d * 0.9);
            const [x, z] = [jaws.x + (hatch[0] - jaws.x) * lift + Math.sin(a + 0.5 * (1 - life)) * d, jaws.z + (hatch[2] - jaws.z) * lift + Math.cos(a + 0.5 * (1 - life)) * d];
            return [x, lerp(lies(foe, x, z) + high, hatch[1], lift), z];
          };
          const [head, tail] = [on(0), on(Math.min(0.8, 0.25 + far * 0.1))];
          // It is air: thin, and never right before his eyes.
          if ([head, tail].some(([x, y, z]) => Math.hypot(x - hero.x, z - hero.z) < 1.5 || Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < 2.5)) continue;
          const hot = i % 8 === 0;
          quick.beam(head, tail, 0.012 + 0.008 * (1 - life), hot ? HOT : FOAM, hot ? 0.9 : 0.75);
        }
        // Rings run in to the place that it will bite.
        for (let i = 0; i < 2 && much > 0.5; i++) {
          const run = (clock * 1.1 + i / 2) % 1;
          circle(jaws, r + (5.5 - r) * (1 - run), 0.05 * smooth(0, 0.6, run), HOT, 0.7, 30);
        }
      }
      if (t > full && t < shuts + 0.1) bleed(foe, rig, world, smooth(full, full + 0.15, t) * (1 - smooth(shuts - 0.8, shuts + 0.1, t)), clock, 3);
    }
    if (act === "stagger" && t < 2.2) bleed(foe, rig, world, smooth(0.1, 0.4, t) * (1 - smooth(1.9, 2.2, t)), clock, 1);
    // Every part of the fight leaves it leaking from the edge of its walkway, between the legs.
    const leaks = foe.mood === "rise" || act === "squat" ? 0 : Math.round(foe.own.worn) * 2;
    for (let i = 0; i < leaks; i++) {
      const a = [1.45, -1.7, 2.95, -2.95][i]!;
      leak(world(rig.point("tank", [Math.sin(a) * 1.65, 2.58, Math.cos(a) * 1.65])), foe, 0.085, clock, i * 3 + 1);
    }
    // From the holes in its wall it spits now and then, and its broken pipe drips.
    for (const [i, { at: [x, y, z], out: [ox, , oz] }] of TORN.entries()) {
      if (foe.own.worn > i + 0.5 && Math.random() < dt * 9) kit.burst(world(rig.point("tank", [x + ox * 0.15, y, z + oz * 0.15])), 1, FOAM, 1.6, 0.06);
    }
    if (foe.own.worn > 1.5 && (act === "idle" || act === "walk" || act === "stomp")) leak(pipes[1]!, foe, 0.06, clock, 17);
    if (foe.own.worn > 1.5 && Math.random() < dt * 10) {
      // Steam from under the lid, which lies askew.
      const steam = world(rig.point("lid", [0.9 - 1.8 * Math.random(), 4.4, 1.1]));
      kit.burst(steam, 1, blend(DUST, FOAM, 0.5), 1.1, 0.1, -1.5);
    }
    if (act === "rise") {
      // Each foot that comes out from under it knocks on the roof; at the end it calls, and water flies from its pipes.
      const first = (second: number): boolean => t >= second && t - dt < second;
      for (const [i, when] of [1.4, 1.9, 2.15, 1.65].entries()) {
        if (!first(when)) continue;
        const foot = ahead(foe, [2.15, 2.15, -2.15, -2.15][i]!, [2.05, -2.05, 2.05, -2.05][i]!);
        kit.sound("pursuer-slam", foot, 1.2, 0.8 + i * 0.05);
        kit.burst([foot.x, foot.y + 0.08, foot.z], 10, DUST, 3.6, 0.11);
        kit.shake(0.55);
      }
      if (first(0.95)) {
        kit.sound("boss-creak", foe, 1.6, 0.6);
        for (let i = 0; i < 10; i++) kit.burst(world(rig.point("tank", [Math.sin(i * 0.63) * 1.35, 4.35, Math.cos(i * 0.63) * 1.35])), 2, DUST, 1, 0.09);
      }
      if (first(2.45)) {
        for (let i = 0; i < 14; i++) kit.burst([foe.x + Math.sin(i * 0.45) * 1.6, foe.y + 0.1, foe.z + Math.cos(i * 0.45) * 1.6], 2, DUST, 4, 0.13);
        kit.sound("boss-up", foe, 2, 0.6);
        kit.shake(1);
      }
      if (first(3.4)) {
        kit.sound("phone-blast", foe, 2, 0.42);
        kit.sound("boss-rise", foe, 2.2, 0.5);
        kit.sound("wave", foe, 1.6, 0.8);
        kit.shake(1.8);
        kit.burst(world(rig.point("tank", [0, 4.5, 0.6])), 30, FOAM, 6.5, 0.1);
      }
      if (t > 3.4 && t < 3.75) for (const pipe of pipes) kit.burst(pipe, 3, Math.random() < 0.6 ? FOAM : WATER, 5, 0.1);
    }
    if (act === "stagger" && Math.random() < dt * 14) kit.burst([hatch[0], hatch[1] - 0.2, hatch[2]], 2, FOAM, 1.8, 0.07);
  };

  /** Its end: the leg breaks, the tank comes down on that corner, and all its water runs out. */
  const die = (at: NonNullable<typeof dying>, dt: number): void => {
    const before = at.t;
    at.t += dt;
    const first = (second: number): boolean => before < second && at.t >= second;
    const leg = ahead(at, 2.15, 2.05, 0.9);
    // The rules have let go of it; its body still moves, and its water comes from where its mouth is drawn.
    rig.reset();
    pose(rig, "death", Math.min(3.55, at.t), { act: "death", t: at.t, time: drawn, seed: at.id, way: 0, speed: { ahead: 0, left: 0 } });
    const mouth = ((): V3 => {
      const [x, y, z] = rig.point("tank", [0, 3.4, 1.28]);
      const p = ahead(at, z, x, y);
      return [p.x, p.y, p.z];
    })();
    const gush = smooth(1.3, 1.46, at.t) * (1 - smooth(1.9, 2.9, at.t));
    if (gush > 0.05) {
      const runs = ahead({ x: 0, y: 0, z: 0, heading: at.heading }, 1);
      const far = 0.5 + 0.9 * gush;
      const line = (k: number): V3 => [mouth[0] + runs.x * far * k ** 0.8, lerp(mouth[1], lies(at, mouth[0] + runs.x * far, mouth[2] + runs.z * far) + 0.02, k ** 1.8), mouth[2] + runs.z * far * k ** 0.8];
      pour(gushes, line, (k) => [0.27 * gush * (0.9 + 0.5 * k), 0.13 * gush * (1 + 0.2 * Math.sin(at.t * 23 - k * 9))], [Math.cos(at.heading), 0, -Math.sin(at.heading)], at.t * 13);
      const end = line(1);
      jumps(end[0], end[1], end[2], 0.7 * gush, 0.5 * gush, at.t, 71);
      if (Math.random() < 0.7 * gush) kit.burst([end[0], end[1] + 0.1, end[2]], 2, FOAM, 3.4, 0.09);
    }
    if (first(0.02)) kit.sound("boss-creak", at, 2.2, 0.5);
    if (first(0.56)) {
      kit.sound("boss-snap", leg, 2.4, 0.7);
      kit.sound("stone", leg, 1.6, 0.5);
      kit.burst([leg.x, leg.y + 0.5, leg.z], 24, RUST, 5, 0.11);
      kit.shake(0.9);
    }
    for (const [second, loud, much] of [[0.86, 1.6, 1.2], [1.42, 2.6, 2.2], [1.78, 1, 0.5]] as const) {
      if (!first(second)) continue;
      kit.sound("boss-land", at, loud, 0.55);
      kit.sound("pursuer-slam", at, loud * 0.7, 0.5);
      for (let i = 0; i < 12; i++) kit.burst([at.x + Math.sin(i * 0.52) * 1.5, at.y + 0.1, at.z + Math.cos(i * 0.52) * 1.5], 3, i % 3 ? DUST : FOAM, 3 + much, 0.12);
      kit.shake(much);
    }
    if (first(1.44)) {
      kit.sound("wave", at, 2.4, 0.7);
      crowns.push({ ...ahead(at, 0.4), t: 0, r: 2, seed: 3 }, { ...ahead(at, 0.4), t: -0.1, r: 2.7, seed: 8 });
      for (let i = 0; i < 16; i++) kit.burst([at.x + Math.sin(i * 0.39) * 1.9, at.y + 0.2, at.z + Math.cos(i * 0.39) * 1.9], 2, i % 3 ? FOAM : WATER, 6.5, 0.12);
    }
    const spread = smooth(1.42, 2.3, at.t) * (1 - smooth(3.4, 4.2, at.t));
    if (spread > 0) for (const [forth, left, r] of [[0.7, 0.3, 2.9], [2.3, 1.3, 1.6], [1.6, -1.7, 1.5], [-1.2, 1.7, 1.3]] as const) {
      const pool = ahead(at, forth * (0.4 + 0.6 * spread), left * (0.4 + 0.6 * spread));
      pool.y = lies(at, pool.x, pool.z);
      puddle(pool, 0.005 + r * 0.001, r * 7, r * spread);
    }
    if (at.t > 4.3) dying = null;
  };

  return {
    draws: ["cistern-stomp", "cistern-wave", "cistern-whirl", "cistern-splash", "cistern-puddle", "cistern-drop"],
    show({ w, k, hero, eye: seen, clock, dream }) {
      eye = seen;
      // Pictures may be left out, so it goes by the dream's own clock.
      const dt = dream < drawn ? 0 : Math.min(1, dream - drawn);
      drawn = dream;
      const pace = paceOf(w);
      for (const thing of things) thing.clear();
      const stands = w.foes.find(({ who }) => who === "cistern");
      if (stands) slope = slopeOf(stands);
      for (const zone of w.zones) {
        if (zone.kind === "cistern-stomp" || (zone.kind === "cistern-splash" && zone.t < zone.warn) || (zone.kind === "cistern-whirl" && zone.t < zone.warn + zone.lasts * 0.8)) round(zone, clock);
        else if (zone.kind === "cistern-wave") {
          if (zone.t < zone.warn) lane(zone);
          else wave(zone, clock);
        } else if (zone.kind === "cistern-puddle") puddle(zone, 0.004, zone.id * 1.7, zone.r! * (smooth(-0.05, 0.22, zone.t) - 0.9 * smooth(zone.lasts - 0.7, zone.lasts, zone.t)));
      }
      for (const bolt of w.bolts) {
        if (bolt.kind !== "cistern-drop") continue;
        way.set(-bolt.vx, -bolt.vy, -bolt.vz).normalize();
        const wobble = 1 + 0.12 * Math.sin(bolt.t * 22);
        place.compose(pos.set(bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k), spin.setFromUnitVectors(upward, way), size.set(1.1 / wobble, 1.1 * wobble, 1.1 / wobble));
        drops.put(place);
        if (Math.random() < 0.4) kit.burst([pos.x, pos.y, pos.z], 1, Math.random() < 0.6 ? FOAM : WATER, 0.8, 0.06, 6);
      }
      for (const mark of scars) {
        mark.t += dt;
        const left = 1 - smooth(1.2, 2, mark.t);
        for (let i = 0; i < 6; i++) {
          // From the middle outwards, once bent, and thinner all the way.
          const a = (i / 6) * Math.PI * 2 + dice(i, mark.seed) * 0.6;
          const far = mark.r * (0.6 + 0.5 * dice(mark.seed, i)) * smooth(-0.02, 0.1, mark.t);
          const places = [0.05, 0.35, 0.68, 1].map((k, n): V3 => {
            const bend = a + (dice(i * 5 + n, mark.seed + 2) - 0.5) * 0.55 * Math.min(1, n);
            const [x, z] = [mark.x + Math.sin(bend) * far * k, mark.z + Math.cos(bend) * far * k];
            return [x, lies(mark, x, z) + 0.012, z];
          });
          for (let n = 0; n < 3; n++) quick.beam(places[n]!, places[n + 1]!, [0.06, 0.036, 0.016][n]! * left, CLEFT);
        }
      }
      scars = scars.filter(({ t }) => t < 2);
      for (const crown of crowns) {
        crown.t += dt;
        if (crown.t < 0) continue;
        // It jumps up and falls back into the floor as it stands; it never lies flat.
        const [up, out] = [Math.sin(Math.min(1, crown.t / 0.3) * Math.PI * 0.5), crown.r * (0.45 + 0.6 * smooth(0, 0.45, crown.t))];
        const [low, high] = [up * (0.5 + 0.35 * crown.r), up * (0.75 + 0.45 * crown.r)];
        const sinks = Math.max(0, (crown.t - 0.2) / 0.35) ** 2;
        splash(crown.x, crown.y - low * sinks, crown.z, out, low, crown.seed);
        splash(crown.x, crown.y - high * sinks, crown.z, out * 0.55, high, crown.seed + 1);
      }
      crowns = crowns.filter(({ t }) => t < 0.55);
      if (dying) die(dying, dt);
      for (const foe of w.foes) {
        if (foe.who !== "cistern") continue;
        LINKS.set(foe.id, { foe, k, dream, pace, hero });
        own(foe as Foe<CisternOwn>, w, dream, clock, dt, hero);
      }
      for (const thing of things) thing.show();
    },
    happen(event, w) {
      if (event.kind === "fall" && event.who === "cistern") {
        dying = { x: event.x, y: event.y, z: event.z, heading: event.heading, t: 0, id: event.id };
        return;
      }
      if (event.kind === "attack" && event.who === "cistern") {
        const { attack, blow } = event;
        const at = { x: event.x, y: event.y, z: event.z };
        const ground: V3 = [event.x, event.y + 0.1, event.z];
        if (!blow) {
          // Each begins with a sound of its own, for whoever does not look at it.
          kit.sound("boss-creak", at, 1.8, { stomp: 0.8, jets: 1.15, flood: 0.62, squat: 0.95, lob: 0.72, gulp: 0.52 }[attack] ?? 0.7);
          const [name, pace] = ({ stomp: ["boss-up", 0.6], jets: ["clock-tick", 0.7], flood: ["boss-rise", 0.55], squat: ["boss-sweep", 0.7], lob: ["windup", 0.8], gulp: ["windup", 0.5] } as Record<string, [string, number]>)[attack] ?? ["windup", 0.6];
          kit.sound(name, at, 1.2, pace);
          return true;
        }
        if (attack === "stomp") {
          kit.sound("pursuer-slam", at, 2, 0.72);
          kit.sound("stone", at, 1.5, 0.6);
          kit.burst(ground, 26, DUST, 6, 0.13);
          kit.burst(ground, 8, STONE, 4, 0.16);
          kit.shake(1.3);
          scar(event, CISTERN.stomp.r);
        } else if (attack === "jets") {
          kit.sound("wave", at, 2, 1.15);
          kit.sound("boss-whirl", at, 1.6, 0.8);
          kit.shake(0.7);
        } else if (attack === "flood") {
          kit.sound("wave", at, 2.6, 0.62);
          kit.sound("boss-land", at, 1.4, 0.6);
          kit.burst(ground, 34, FOAM, 6, 0.11);
          crowns.push({ x: event.x, y: event.y, z: event.z, t: 0, r: 1.5, seed: 5 });
          kit.shake(1.5);
        } else if (attack === "squat") {
          kit.sound("boss-whirl", at, 2.2, 0.6);
          kit.sound("wave", at, 1.6, 1);
          kit.shake(0.8);
        } else if (attack === "lob") {
          kit.sound("phone-blast", at, 1.4, 0.55 + 0.08 * (spilled++ % 4));
          kit.burst([event.x, event.y, event.z], 14, FOAM, 3.6, 0.08);
          kit.shake(0.45);
        } else {
          kit.sound("boss-sweep", at, 2, 0.45);
          kit.sound("sight-in", at, 1.6, 0.5);
        }
        return true;
      }
      if (event.kind === "own" && event.what.startsWith("cistern-")) {
        const at: V3 = [event.x, event.y, event.z];
        if (event.what === "cistern-step") {
          kit.sound("pursuer-step", event, 0.9 + (event.loud ?? 0.3), 0.62);
          kit.burst([at[0], at[1] + 0.05, at[2]], 5, DUST, 2, 0.08);
          kit.shake(0.18);
        } else if (event.what === "cistern-drop") {
          kit.sound("boss-land", event, 2.2, 0.6);
          kit.sound("pursuer-slam", event, 1.4, 0.6);
          for (let i = 0; i < 10; i++) kit.burst([at[0] + Math.sin(i * 0.63) * 1.3, at[1] + 0.1, at[2] + Math.cos(i * 0.63) * 1.3], 3, DUST, 5, 0.13);
          kit.shake(1.6);
          scar(event, 1.7);
        } else if (event.what === "cistern-bite") {
          kit.sound("boss-snap", event, 2.4, 0.5);
          kit.sound("teeth-bite", event, 2, 0.5);
          kit.burst(at, 14, HOT, 4, 0.08);
          kit.shake(1.2);
        } else if (event.what === "cistern-strain") {
          kit.sound("boss-creak", event, 2.4, 0.45);
          kit.sound("windup", event, 1.6, 0.6);
        } else {
          // Something gives: water, a plate that flies off, and a bang.
          kit.sound("boss-snap", event, 2.4, 0.6);
          kit.sound("phone-blast", event, 2, 0.5);
          kit.sound("wave", event, 1.8, 1.2);
          kit.burst(at, 40, FOAM, 7, 0.12);
          kit.burst(at, 18, RUST, 6, 0.17);
          kit.burst(at, 10, HOT, 5, 0.08);
          kit.shake(2.2);
        }
        return true;
      }
      if (event.kind === "piece" && event.who === "cistern") {
        // The band flies apart, and the belly lets go of the breath it held.
        const at: V3 = [event.x, event.y, event.z];
        kit.sound("boss-snap", event, 2.4, 0.85);
        kit.burst(at, 16, RUST, 6, 0.16);
        kit.burst(at, 12, FOAM, 3.5, 0.08);
        return;
      }
      if (event.kind === "bolt" && event.bolt === "cistern-drop") {
        if (event.what === "thrown") return true;
        kit.sound("wave", event, 0.9, 1.6);
        kit.sound("stone", event, 0.7, 0.8);
        // It is a crown only where it falls into the roof. Broken in the air, or on him, it is spray.
        const floor = lies(w.foes.find(({ who }) => who === "cistern") ?? w.hero, event.x, event.z);
        if (event.y - floor < 0.5) {
          kit.burst([event.x, floor + 0.1, event.z], 12, FOAM, 4, 0.08);
          crowns.push({ x: event.x, y: floor, z: event.z, t: 0, r: CISTERN.lob.r, seed: Math.random() * 50 });
        } else for (const color of [FOAM, WATER]) kit.burst([event.x, event.y, event.z], 10, color, 5, 0.08);
        return true;
      }
      return event.kind === "zone" && event.zone.startsWith("cistern-") ? true : undefined;
    },
  };
};
