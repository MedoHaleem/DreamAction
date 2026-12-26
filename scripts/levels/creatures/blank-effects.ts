import "../../../src/levels/foes";
import * as THREE from "three";
import type { V3 } from "../../../src/arena/fight";
import { BLANK, type Blank, blank, strokeRun } from "../../../src/levels/foes/blank";
import { ahead, type Bolt, type Foe, floorAt, type World, type Zone } from "../../../src/levels/world";
import { blend, cross, hex, type Look, norm, PaintMesh, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, Rig, smooth, strike } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { creature, STRIDE } from "./blank";
import { EDGE, TIP } from "./blank-shape";

/** What the Blank leaves behind: strokes and splashes of white on the floor, paint in the air, drops, and all that is heard of it. */

const { stroke: STROKE, flick: FLICK, fill: FILL } = BLANK;
const [EMBER, WHITE, SHADE, CREAM, AMBER] = ["#ff4a22", "#fbfaf4", "#c9ced4", "#e6e2d6", "#ffb02e"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3];
const dice = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** The stroke goes from its right to its left in so many seconds, and so long does a patch take to dry away. */
const [PAINTS, DRIES] = [0.11, 0.45];
const LANES = 8;
/** The strands of a trail: which corner of the brush they follow, and how wide. */
const [THIN, BROAD] = [[[0, 0.02], [1, 0.035], [2, 0.02]], [[0, 0.055], [1, 0.1], [2, 0.055]]] as const;

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.01, "sight-in", 0.8, 0.75], [0.36, "slash", 0.8, 0.55], [0.64, "boss-snap", 0.9, 0.8], [0.7, "sight-out", 0.6, 1.2], [1.06, "slash", 1.1, 0.7]],
  windup: [[0.02, "boss-creak", 0.9, 1.55], [0.3, "slash", 0.6, 0.55], [0.55, "boss-creak", 0.8, 1.9]],
  stroke: [[0.001, "slash", 1.6, 0.72], [STROKE.hits, "step", 1.4, 0.5]],
  rest: [[0.5, "step", 0.5, 1.4], [0.72, "step", 0.4, 1.6]],
  raise: [[0.14, "step", 1, 0.55], [0.38, "boss-creak", 0.9, 1.75], [0.5, "clock-tick", 0.9, 0.8], [0.76, "slash", 1.4, 1.2]],
  flick: [[0.6, "step", 0.5, 1.4]],
  look: [[0.18, "clock-tick", 0.9, 0.55], [0.5, "boss-snap", 0.45, 1.6]],
  fill: [[0.02, "boss-creak", 0.6, 1.4], [0.32, "step", 1.3, 0.5], [0.52, "wave", 0.6, 1.5], [0.77, "step", 1, 0.62], [1.02, "step", 1.1, 0.74], [1.36, "sight-out", 0.8, 1.35]],
  stagger: [[0.01, "boss-snap", 1.1, 1.1], [0.24, "step", 1, 0.9], [0.5, "boss-creak", 0.8, 1.2]],
  flinch: [[0.01, "boss-creak", 0.7, 2]],
  idle: [],
};

/** One lane of a broad stroke, 1 m long from where the brush begins, 1 wide and 1 high: a blunt start, and an end torn by bristles. */
function laneMesh(seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const outline: readonly (readonly [number, number])[] = [
    [0.015, -0.42], [0.3, -0.5], [0.8, -0.47], [0.9 + 0.06 * dice(seed), -0.4], [0.86, -0.18], [1, 0.05], [0.9, 0.16], [0.95 + 0.05 * dice(seed, 2), 0.4], [0.7, 0.5], [0.25, 0.47], [0, 0.36], [0.03, 0],
  ];
  // Its corners run round from +z over +x, as `loft` wants them.
  const at = (k: number, y: number): Vec3[] => [...outline].reverse().map(([x, z]): Vec3 => [0.5 + (x - 0.5) * (1 - (1 - k) * 0.12), y, z * k]);
  loft(mesh, [at(1, 0), at(0.97, 0.7), at(0.6, 1)], (r, i) => ({ color: scale(r === 1 ? blend(WHITE, SHADE, 0.5 * dice(i, seed + 5)) : r ? WHITE : SHADE, 0.9 + 0.12 * dice(i, seed)) }), "last");
  return mesh;
}
/** A splash, 1 m in radius: arms of different length, and drops that flew further than they. */
function splashMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const count = 22;
  const rim = (k: number, y: number): Vec3[] => Array.from({ length: count }, (_, i): Vec3 => {
    const a = (i / count) * Math.PI * 2;
    const r = (i % 2 ? 0.98 - 0.1 * dice(i, 1) : 0.66 + 0.16 * dice(i, 2)) * k;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  });
  loft(mesh, [rim(1, 0), rim(0.94, 0.75), rim(0.62, 1), rim(0.4, 0.7)], (r, i) => ({ color: scale(r === 0 ? SHADE : blend(WHITE, SHADE, 0.45 * dice(i, r + 3)), 0.92 + 0.1 * dice(r, i)) }), "last");
  for (let i = 0; i < 9; i++) {
    const [a, far, r] = [(i + dice(i, 4)) * 0.7, 1.06 + 0.22 * dice(i, 5), 0.03 + 0.04 * dice(i, 6)];
    const drop = (k: number, y: number): Vec3[] => Array.from({ length: 5 }, (_, n): Vec3 => [Math.sin(a) * far + Math.sin((n / 5) * 6.283) * r * k, y, Math.cos(a) * far + Math.cos((n / 5) * 6.283) * r * k]);
    loft(mesh, [drop(1, 0), drop(0.7, 0.8)], () => ({ color: WHITE }), "last");
  }
  return mesh;
}
/** Thick paint in the air, 1.1 m long along +z: blunt lobes before, torn into tails behind, and ember in its belly and down its back. That is what hurts. */
function lumpMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const skin = (rows: readonly (readonly [z: number, r: number, lobes: number, x: number, y: number])[], sides: number, look: (row: number, a: number, k: number) => Look): void => {
    const at = (row: number, i: number): Vec3 => {
      const [z, r, lobes, x, y] = rows[row]!;
      const a = (i / sides) * Math.PI * 2;
      const k = r * (1 + lobes * Math.cos(a * 4 + row * 0.35));
      return [x + Math.sin(a) * k, y + Math.cos(a) * k, z];
    };
    const out = (row: number, i: number): Vec3 => {
      const [p, q, s] = [at(row, i), at(row, i + 1), at(row, i - 1)];
      const [fore, aft] = [at(Math.max(0, row - 1), i), at(Math.min(rows.length - 1, row + 1), i)];
      const n = cross([q[0] - s[0], q[1] - s[1], q[2] - s[2]], [fore[0] - aft[0], fore[1] - aft[1], fore[2] - aft[2]]);
      const [, , , x, y] = rows[row]!;
      return norm((p[0] - x) * n[0] + (p[1] - y) * n[1] < 0 ? [-n[0], -n[1], -n[2]] : n);
    };
    for (let row = 0; row < rows.length - 1; row++) for (let i = 0; i < sides; i++) {
      const [a, b, c, d] = [at(row, i), at(row, i + 1), at(row + 1, i + 1), at(row + 1, i)];
      const [na, nb, nc, nd] = [out(row, i), out(row, i + 1), out(row + 1, i + 1), out(row + 1, i)];
      const paint = look(row, ((i + 0.5) / sides) * Math.PI * 2, dice(row, i));
      mesh.tri(a, b, c, na, nb, nc, paint);
      mesh.tri(a, c, d, na, nc, nd, paint);
    }
  };
  const white = (k: number, low: number): Look => ({ color: scale(blend(WHITE, SHADE, 0.25 * k + 0.45 * low), 0.96) });
  // Angles run from the top over its left. Its belly, at half a round, he sees as it rises, and the streak on its back as it falls on him.
  skin([[0.44, 0.001, 0, 0, 0], [0.43, 0.1, 0.12, 0, 0], [0.36, 0.2, 0.22, 0, 0], [0.24, 0.28, 0.26, 0, 0], [0.08, 0.31, 0.2, 0, 0], [-0.1, 0.27, 0.14, 0, 0.01], [-0.26, 0.19, 0.16, 0, 0.02], [-0.4, 0.09, 0.2, 0, 0.03], [-0.5, 0.001, 0, 0, 0.03]], 16, (row, a, k) => {
    const low = Math.abs(a - Math.PI);
    return low < 1.15 - 0.1 * row + 0.12 * k || (Math.PI - low < 0.34 + 0.2 * k && row > 1) ? { color: EMBER, glow: 1.1 } : white(k, low < 1.9 ? 1 : 0);
  });
  for (const [i, [x, y, long, r]] of ([[0.13, 0.12, 0.42, 0.075], [-0.15, 0.04, 0.3, 0.085], [0.03, -0.12, 0.5, 0.07]] as const).entries()) {
    skin([[-0.14, 0.001, 0, x * 0.6, y * 0.6], [-0.18, r, 0, x * 0.7, y * 0.7], [-0.3 - long * 0.3, r * 0.75, 0.1, x * 1.1, y * 1.1], [-0.3 - long * 0.7, r * 0.3, 0, x * 1.35, y * 1.4], [-0.3 - long * 0.86, r * 0.5, 0, x * 1.4, y * 1.5], [-0.3 - long, 0.001, 0, x * 1.45, y * 1.55]], 7, (_, __, k) => (i === 2 ? { color: EMBER, glow: 1 } : white(k, 0.4)));
  }
  return mesh;
}

/** Seconds until a lump falls to a floor at that height, from how it flies now. */
const fallsIn = ({ y, vy, weight }: Bolt, floor: number): number => (vy + Math.sqrt(Math.max(0, vy * vy + 2 * weight * (y - floor)))) / weight;

interface Heard { act: string; t: number; feet: number }
interface Drop { x: number; y: number; z: number; vy: number; floor: number; t: number }

export const effects: Effects = (kit) => {
  const { quick, burst, sound, shake } = kit;
  const lanes = [0, 1, 2].map((seed) => kit.thing(laneMesh(seed), 48));
  const [splashes, lumps] = [kit.thing(splashMesh(), 14), kit.thing(lumpMesh(), 24)];
  const [place, turn, spin, size, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const rig = new Rig(creature.bones);
  const heard = new Map<number, Heard>();
  const drops: Drop[] = [];

  const put = (thing: { put(at: THREE.Matrix4): void }, at: Vec3 | V3, [x, y, z]: V3, [w, h, d]: V3): void => thing.put(place.compose(pos.set(at[0], at[1], at[2]), spin.setFromEuler(turn.set(x, y, z)), size.set(w, h, d)));

  const listen = (foe: Foe, act: string, t: number | null, dt: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act && (t === null || t >= last.t - 0.05);
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    const since = !same && now > 0.1 ? now - dt : from;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (since < when && now >= when) sound(name, foe, loud, pace * (0.96 + 0.08 * dice(foe.id, Math.floor(now * 9))));
    // Its own arm, twice.
    const [round, was] = [now % 4.4, since % 4.4];
    if (act === "idle") for (const when of [1.75, 2.8]) if (was < when && round >= when) sound("slash", foe, 0.35, 0.5);
    const feet = act === "walk" ? Math.floor((foe.way / STRIDE) * 2 + foe.id * 0.74) : 0;
    if (same && feet !== last.feet) sound("step", foe, 0.55, 1.35 + 0.15 * (Math.abs(feet) % 2));
    heard.set(foe.id, { act, t: now, feet });
    return now;
  };
  /** A point of its brush at a second of an act, in the world. */
  const brushAt = (foe: Foe, act: string, t: number, p: Vec3, back = 0): V3 => {
    strike(creature, rig, { act, t, time: t, seed: foe.id, way: foe.way, speed: foe.pace });
    const [x, y, z] = rig.point("tips", p);
    const at = ahead(foe, z - back, x, y);
    return [at.x, at.y, at.z];
  };

  /** What a stroke will cover, for as long as it can still be left: its outline, and how far the time has run, the way the brush will go. */
  const warning = (foe: Foe<Blank>, act: string, t: number, clock: number): void => {
    const { mark } = foe.own;
    if (!mark || (act === "windup" ? t < 0.14 : t >= STROKE.hits)) return;
    const { wide, deep, windup } = STROKE;
    const near = act === "windup" ? smooth(0.14, 0.34, t) : 1;
    const gone = act === "windup" ? Math.max(0, (t - 0.2) / (windup + STROKE.hits - 0.2)) : (windup + t - 0.2) / (windup + STROKE.hits - 0.2);
    const on = (forth: number, left: number): V3 => {
      const at = ahead({ ...mark, heading: mark.turn }, forth, left, 0.035);
      return [at.x, at.y, at.z];
    };
    const burns = t > windup * BLANK.aims || act === "stroke" ? 1.6 + 0.4 * Math.sin(clock * 42) : 1;
    for (const side of [-1, 1]) {
      quick.beam(on(side * deep, -wide), on(side * deep, -wide + 2 * wide * near), 0.06, EMBER, burns);
      quick.beam(on(-deep * near, side * wide), on(deep * near, side * wide), 0.06, EMBER, burns);
    }
    // Lanes that fill up from its right.
    for (let i = 0; i < 5; i++) {
      const forth = ((i + 0.5) / 5 - 0.5) * 2 * (deep - 0.05);
      const to = -wide + 2 * wide * Math.min(1, gone + 0.05 * (dice(i, foe.id) - 0.5));
      if (to > -wide + 0.02) quick.beam(on(forth, -wide + 0.04), on(forth, to), 0.022, EMBER, 0.8 + 0.5 * gone);
    }
  };

  /** While it holds its brush up, the edge that will come down burns. */
  const edge = (foe: Foe, act: string, t: number, clock: number): void => {
    const lasts = act === "windup" ? STROKE.windup : FLICK.windup;
    const burns = smooth(0.32, 0.46, t);
    if (burns < 0.05) return;
    const [a, b] = EDGE.map((p) => brushAt(foe, act, t, p)) as [V3, V3];
    quick.beam(a, b, 0.05 * burns, EMBER, 1.1 + 0.5 * smooth(lasts * BLANK.aims, lasts, t) * (1 + Math.sin(clock * 42)));
  };
  /** Paint that follows the brush through the air. */
  const trail = (foe: Foe<Blank>, act: string, t: number): void => {
    const [from, to] = act === "stroke" ? [0.05, 0.38] : [-0.09, 0.2];
    if (t < from || t > to) return;
    const whips = act === "flick";
    const count = whips ? 14 : 9;
    const long = 0.085;
    const past = Array.from({ length: count }, (_, i) => t - (i / (count - 1)) * long).filter((s) => whips || s >= 0);
    const line = past.map((s) => ([EDGE[0], TIP, EDGE[1]] as const).map((p) => brushAt(foe, whips && s < 0 ? "raise" : act, whips && s < 0 ? FLICK.windup + s : s, p, whips ? 0 : (foe.own.mark?.run ?? 0) * (strokeRun(t) - strokeRun(s)))));
    for (let i = 0; i < line.length - 1; i++) {
      const left = (1 - i / count) * (1 - smooth(to - 0.12, to, t));
      if (left <= 0.03) continue;
      for (const [k, wide] of whips ? THIN : BROAD) quick.beam(line[i]![k]!, line[i + 1]![k]!, wide * left, k === 1 ? WHITE : CREAM, 0.55);
      if (i % 3 === 1) quick.beam(line[i]![2]!, line[i + 1]![2]!, 0.03 * left, EMBER, 1.8 * left);
    }
  };

  const patch = (zone: Zone): void => {
    const left = zone.warn + zone.lasts - zone.t;
    if (zone.r !== undefined) {
      const grows = 0.35 + 0.65 * smooth(0, 0.09, zone.t) + 0.1 * Math.sin(Math.PI * smooth(0.06, 0.26, zone.t));
      const wide = (zone.r / 1.02) * grows * smooth(-0.05, DRIES, left);
      put(splashes, [zone.x, zone.y + 0.004, zone.z], [0, zone.id * 1.7, 0], [wide, 0.028, wide]);
      return;
    }
    const [hw, hd, heading] = [zone.hw!, zone.hd!, zone.turn ?? 0];
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    for (let i = 0; i < LANES; i++) {
      const lag = 0.03 * dice(i, zone.id);
      const on = smooth(-0.03 + lag, PAINTS + lag, zone.t);
      const dry = smooth(0, DRIES, left - 0.12 * dice(i, zone.id + 3));
      if (on * dry < 0.02) continue;
      const lane = (hd * 2) / LANES;
      const off = 0.09 * dice(i, zone.id + 1);
      const [x, z] = [-hw + off + (1 - dry) * hw, -hd + lane * (i + 0.5)];
      put(lanes[(i + zone.id) % 3]!, [zone.x + x * c + z * s, zone.y + 0.004 + 0.002 * (i % 2), zone.z - x * s + z * c], [0, heading, 0], [Math.max(0.02, (2 * hw - off) * on * dry), 0.024 + 0.008 * dice(i, 8), lane * 1.12]);
    }
  };

  /** A lump, the drops that follow it, and the ring where it will come down. */
  const flying = (w: World, bolt: Bolt, k: number): void => {
    const at = [bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k] as const;
    const flat = Math.hypot(bolt.vx, bolt.vz);
    const way = Math.atan2(bolt.vx, bolt.vz);
    const wobble = 1 + 0.1 * Math.sin(bolt.t * 21);
    const born = smooth(-0.05, 0.1, bolt.t);
    put(lumps, at, [-Math.atan2(bolt.vy, flat), way, 0.35 * Math.sin(bolt.t * 7)], [0.95 * wobble * born, (0.95 / wobble) * born, (1.15 + 0.12 * Math.sin(bolt.t * 13)) * born]);
    for (const [i, late] of [0.07, 0.13, 0.2].entries()) {
      if (bolt.t < late) continue;
      const [vy, aside] = [bolt.vy + bolt.weight * late, 0.09 * (i - 1)];
      const small = 0.36 - i * 0.08;
      put(lumps, [at[0] - bolt.vx * late + Math.cos(way) * aside, at[1] - bolt.vy * late - (bolt.weight * late * late) / 2, at[2] - bolt.vz * late - Math.sin(way) * aside], [-Math.atan2(vy, flat), way, i * 2], [small, small, small * 1.5]);
    }
    const floor = floorAt(w, { ...bolt, y: w.hero.y + 0.5 }, 1);
    const left = fallsIn(bolt, floor + 0.1);
    if (!Number.isFinite(left) || left <= 0) return;
    const near = bolt.t / (bolt.t + left);
    const goal: V3 = [bolt.x + bolt.vx * left, floor + 0.035, bolt.z + bolt.vz * left];
    // Whoever stands in the ember ring is hit; as far as the pale strokes the floor will be white.
    const hits = FLICK.r + 0.28;
    quick.hoop(goal, hits, 0.07, EMBER, 1.3 + 0.6 * near, 26);
    quick.hoop(goal, Math.max(0.05, hits * near), 0.05, EMBER, 1, 18);
    quick.hoop(goal, FLICK.splash, 0.03, WHITE, 0.5, 14);
  };

  /** White that runs in over the floor from all sides and up into it, in gulps. */
  const drinks = (foe: Foe<Blank>, t: number, clock: number): void => {
    const flows = smooth(FILL.begins - 0.05, FILL.begins + 0.15, t) * (1 - smooth(FILL.lasts - 0.4, FILL.lasts - 0.2, t));
    if (flows < 0.03) return;
    const goals = [brushAt(foe, "fill", t, TIP), at3(foe, 0.34, 0.36), at3(foe, 0.3, 0.12), at3(foe, -0.42, -0.02)];
    const [strands, links] = [10, 7];
    for (let i = 0; i < strands; i++) {
      const goal = goals[i % goals.length]!;
      const a = (i / strands) * Math.PI * 2 + foe.id;
      const far = 1 + 0.35 * dice(i, foe.id);
      const line = Array.from({ length: links + 1 }, (_, n): V3 => {
        const q = n / links;
        const r = far * (1 - q) ** 1.2;
        const bend = a + 0.9 * q * (i % 2 ? 1 : -1);
        // The last of it climbs.
        const climbs = 0.42 * smooth(0.72, 1, q);
        return [goal[0] + Math.sin(bend) * r, foe.y + 0.025 + climbs, goal[2] + Math.cos(bend) * r];
      });
      for (let n = 0; n < links; n++) {
        const gulp = 0.45 + 0.55 * Math.max(0, Math.sin((n / links - clock * 2.6 + i * 0.13) * Math.PI * 2));
        const thin = flows * gulp * (0.35 + 0.65 * Math.sin((Math.PI * (n + 0.7)) / (links + 0.6)));
        quick.beam(line[n]!, line[n + 1]!, 0.05 * thin, n % 3 === i % 3 ? CREAM : WHITE, 0.8);
      }
    }
  };
  const at3 = (foe: Foe, forth: number, left: number): V3 => {
    const at = ahead(foe, forth, left);
    return [at.x, at.y, at.z];
  };

  const drip = (foe: Foe, act: string, t: number, dt: number): void => {
    const often = act === "rest" || act === "windup" ? 5 : act === "walk" || act === "look" || act === "idle" ? 1.4 : 0;
    if (drops.length > 24 || Math.random() > often * dt) return;
    const [x, y, z] = brushAt(foe, act, t, EDGE[Math.random() < 0.5 ? 0 : 1]);
    drops.push({ x, y, z, vy: 0, floor: foe.y, t: 0 });
  };

  return {
    draws: ["blank-patch", "blank-paint"],
    show({ w, k, clock, dt }) {
      for (const thing of [...lanes, splashes, lumps]) thing.clear();
      for (const id of heard.keys()) if (!w.foes.some((foe) => foe.id === id)) {
        heard.delete(id);
      }
      for (const zone of w.zones) if (zone.kind === "blank-patch") patch(zone);
      for (const bolt of w.bolts) if (bolt.kind === "blank-paint") flying(w, bolt, k);
      for (const one of w.foes) {
        if (one.who !== "blank") continue;
        const foe = one as Foe<Blank>;
        const { act, t } = blank.doing(foe, w);
        const now = listen(foe, act, t, dt);
        // Drawn where it is drawn, between two steps.
        const seen = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        if (act === "windup" || act === "stroke") warning(seen, act, now, clock);
        if (act === "windup" || act === "raise") edge(seen, act, now, clock);
        if (act === "stroke" || act === "flick") trail(seen, act, now);
        if (act === "raise" && now > FLICK.windup - 0.08) trail(seen, "flick", now - FLICK.windup);
        if (act === "fill") drinks(seen, now, clock);
        drip(seen, act, now, dt);
        if (act === "rise" && now < 1.1) {
          // It gets up out of a puddle of white.
          const wide = 0.62 * smooth(0, 0.12, now) * (1 - smooth(0.8, 1.1, now));
          if (wide > 0.02) put(splashes, [foe.x, foe.y + 0.004, foe.z], [0, foe.id, 0], [wide, 0.02, wide]);
        }
      }
      for (const drop of [...drops]) {
        drop.t += dt;
        if (drop.y > drop.floor + 0.01) {
          drop.vy -= 9 * dt;
          drop.y = Math.max(drop.floor + 0.01, drop.y + drop.vy * dt);
          quick.box([drop.x, drop.y, drop.z], [0.022, 0.05, 0.022], WHITE, 0.4);
        } else {
          const flat = 0.09 * (1 - smooth(1.4, 2, drop.t));
          quick.box([drop.x, drop.floor + 0.012, drop.z], [flat, 0.012, flat * 0.8], WHITE, 0.3, [0, drop.x * 9, 0]);
          if (drop.t > 2) drops.splice(drops.indexOf(drop), 1);
        }
      }
      for (const thing of [...lanes, splashes, lumps]) thing.show();
    },
    happen(event, w) {
      if (event.kind === "bolt" && event.bolt === "blank-paint") {
        if (event.what === "thrown") return true;
        burst([event.x, event.y + 0.1, event.z], 14, WHITE, 3.6, 0.09, 9);
        burst([event.x, event.y + 0.1, event.z], 4, EMBER, 3, 0.05);
        sound("step", event, 1.6, 0.45);
        sound("stone", event, 0.7, 0.6);
        return true;
      }
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "blank";
      if (event.kind === "attack" && event.who === "blank") {
        const hit = w.foes.some(({ id, struck }) => id === event.id && struck);
        burst([event.x, event.y + 0.35, event.z], 12, WHITE, 3.8, 0.08, 9);
        shake(hit ? 0.8 : 0.25);
        return true;
      }
      if (event.kind === "fall" && event.who === "blank") {
        burst([event.x, event.y + 1.4, event.z], 8, AMBER, 2.6, 0.07, 4);
        burst([event.x, event.y + 0.9, event.z], 12, WHITE, 2.4, 0.09, 7);
        sound("slash", event, 0.9, 0.45);
        return false;
      }
      return event.kind === "own" && event.what === "blank drinks";
    },
  };
};
