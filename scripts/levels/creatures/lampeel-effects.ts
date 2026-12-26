import * as THREE from "three";
import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/fight";
import { footing } from "../../../src/levels/ground";
import { ACTS, doing, type Eel, LAMPEEL, lampOf, WHEN } from "../../../src/levels/foes/lampeel";
import { clamp, type Foe, smooth, type Spot, type World } from "../../../src/levels/world";
import { hex, type Look, PaintMesh, random, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { away } from "./lampeel-shape";

/**
 * What the Lamp Eel does to the deck: it breaks its own hole, and while it swims below, its lamp shines up through the
 * joints, so that whoever looks down sees where it will come up. Its blow is announced by the light of the lantern itself,
 * six panes and the bars between them, which spreads until it fills its edge.
 */

const C = {
  ember: hex("#ff4a22"), deep: hex("#d4321a"), coal: hex("#6a241a"), crust: hex("#3c1a1a"), amber: hex("#ffb02e"),
  plate: hex("#6a7f80"), plateDark: hex("#42565b"), board: hex("#77675a"), boardDark: hex("#4d443f"), hole: hex("#0b1418"),
  foam: hex("#dcefe6"), spray: hex("#9fcac3"), slime: hex("#3f6d4c"), glass: hex("#c9502e"), iron: hex("#3b2d2b"), smoke: hex("#39424e"),
} as const;

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const [SPIT1, SPIT2, SPIT3] = WHEN.spits;
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.02, "boss-creak", 0.9, 1.4], [0.16, "stone", 1.3, 0.7], [0.2, "boss-snap", 1, 0.9], [0.3, "wave", 0.7, 1.6], [WHEN.rise.stands, "boss-creak", 0.5, 2.2], [WHEN.rise.tips + 0.04, "slash", 0.7, 0.8], [WHEN.rise.roars - 0.1, "teeth-chatter", 1.2, 0.45], [WHEN.rise.roars, "boss-hand", 0.8, 1.3]],
  // Three lumps go up its throat: three swallows, each higher.
  windup: [[0.04, "teeth-chatter", 0.8, 0.6], [0.16, "boss-slump", 0.6, 1.6], [0.3, "boss-slump", 0.7, 1.9], [0.44, "boss-slump", 0.8, 2.3], [0.46, "windup", 1.1, 1]],
  spit: [[SPIT1, "slash", 1, 0.7], [SPIT1, "fizzle", 0.8, 1.4], [SPIT2 - 0.1, "boss-slump", 0.5, 2.2], [SPIT2, "slash", 1, 0.76], [SPIT2, "fizzle", 0.8, 1.55], [SPIT3 - 0.1, "boss-slump", 0.5, 2.5], [SPIT3, "slash", 1.2, 0.6], [SPIT3, "fizzle", 1, 1.2], [0.95, "teeth-chatter", 0.5, 0.8]],
  raise: [[0.04, "teeth-bite", 0.7, 0.8], [0.22, "boss-creak", 1.1, 1.1], [0.3, "boss-up", 0.7, 1.5], [WHEN.raise.locks, "windup", 1.2, 0.7]],
  hammer: [[0.01, "boss-sweep", 1.1, 1.3], [0.5, "boss-creak", 0.7, 1.6], [WHEN.hammer.frees, "stone", 1, 1.1], [WHEN.hammer.frees + 0.02, "boss-snap", 0.8, 1.5]],
  rest: [[0.2, "boss-slump", 0.6, 1.5], [0.3, "teeth-chatter", 0.6, 0.5], [0.58, "teeth-chatter", 0.5, 0.45], [0.76, "boss-creak", 0.6, 1.9]],
  flinch: [[0.01, "teeth-chatter", 0.8, 1], [0.16, "teeth-bite", 0.7, 1.1]],
  stagger: [[0.01, "teeth-chatter", 1.3, 0.75], [0.03, "boss-creak", 1.1, 2], [0.28, "boss-slump", 0.6, 1.5]],
  daze: [[WHEN.daze.bursts, "boss-creak", 1, 1.8], [0.2, "boss-slump", 0.5, 2], [1.0, "teeth-chatter", 0.35, 0.4], [WHEN.daze.flaps[0] + 0.14, "boss-slump", 0.8, 1.5], [WHEN.daze.flaps[1] + 0.12, "boss-slump", 0.5, 1.9], [1.88, "teeth-chatter", 0.5, 0.5]],
  sink: [[0.05, "teeth-chatter", 0.9, 0.55], [0.32, "teeth-bite", 0.9, 0.9], [0.5, "wave", 0.7, 1.3], [0.62, "boss-slump", 0.7, 1.2]],
  under: [[0.1, "boss-creak", 0.7, 1.1], [0.55, "stone", 0.5, 1.4], [1, "stone", 0.5, 1.5]],
};

/** A flat piece that looks the way of `out`, whichever way round its corners are told. */
function face(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look, [x, y, z]: Vec3): void {
  const from: Vec3 = [(a[0] + c[0]) / 2 - x * 9, (a[1] + c[1]) / 2 - y * 9, (a[2] + c[2]) / 2 - z * 9];
  away(mesh, from, a, b, c, look);
  away(mesh, from, a, c, d, look);
}

/** Slabs of the deck that it has pushed up around itself, and the dark between them. */
function theHole(): PaintMesh {
  const mesh = new PaintMesh();
  const next = random(41);
  const count = 11;
  const on = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = 0; i < 16; i++) facet(mesh, on((i / 16) * Math.PI * 2, 0.62, 0.012), on(((i + 1) / 16) * Math.PI * 2, 0.62, 0.012), [0, 0.012, 0], { color: C.hole, id: 1 });
  for (let i = 0; i < count; i++) {
    const a = ((i + next() * 0.35) / count) * Math.PI * 2;
    const wide = 0.2 + next() * 0.12;
    const [inner, outer] = [0.43 + next() * 0.05, 0.72 + next() * 0.2];
    const high = 0.12 + next() * 0.2;
    // Boards lie under the plates of the road, and stick out further.
    const board = i % 3 === 1;
    const [light, dark] = board ? [C.board, C.boardDark] : [C.plate, C.plateDark];
    const thick = board ? 0.03 : 0.055;
    const top = [on(a - wide, inner, high), on(a + wide * 0.7, inner + 0.04, high * 0.86), on(a + wide * 0.8, outer, 0.02), on(a - wide * 0.7, outer * 0.96, 0.02)] as const;
    const low = top.map(([x, y, z], n): Vec3 => (n < 2 ? [x * 0.97, y - thick * 1.6, z * 0.97] : [x, -0.02, z])) as unknown as typeof top;
    const look = (color: Rgb, id: number) => ({ color, id });
    face(mesh, top[0], top[3], top[2], top[1], look(light, 2 + i), [0, 1, 0]);
    // The broken edge that looks at the eel, and the two sides.
    face(mesh, top[0], top[1], low[1], low[0], look(dark, 20 + i), [-Math.sin(a), 0.1, -Math.cos(a)]);
    face(mesh, top[1], top[2], low[2], low[1], look(dark, 21 + i), [Math.cos(a), 0, -Math.sin(a)]);
    face(mesh, top[3], top[0], low[0], low[3], look(dark, 22 + i), [-Math.cos(a), 0, Math.sin(a)]);
    if (i % 2) continue;
    // Crumbs beside it.
    const at = on(a + 0.25, outer + 0.12 + next() * 0.1, 0.02);
    const r = 0.03 + next() * 0.03;
    for (let n = 0; n < 4; n++) facet(mesh, [at[0] + Math.sin(n * 1.57) * r, 0.005, at[2] + Math.cos(n * 1.57) * r], [at[0] + Math.sin((n + 1) * 1.57) * r, 0.005, at[2] + Math.cos((n + 1) * 1.57) * r], [at[0], r * 1.3, at[2]], look(n % 2 ? light : dark, 40));
  }
  return mesh;
}
/** Where the deck is under water, a collar of foam instead. */
function theFoam(): PaintMesh {
  const mesh = new PaintMesh();
  const count = 18;
  const on = (i: number, r: number, y: number): Vec3 => [Math.sin((i / count) * Math.PI * 2) * r, y, Math.cos((i / count) * Math.PI * 2) * r];
  for (let i = 0; i < count; i++) {
    const [r, s] = [0.6 + 0.07 * Math.sin(i * 2.3), 0.6 + 0.07 * Math.sin((i + 1) * 2.3)];
    const color = i % 3 ? C.foam : C.spray;
    face(mesh, on(i, 0.4, 0.05), on(i, r, 0.02), on(i + 0.86, s, 0.02), on(i + 0.86, 0.4, 0.05), { color, id: 1 + (i % 4) }, [0, 1, 0]);
    if (i % 2) face(mesh, on(i, r + 0.13, 0.015), on(i, r + 0.19, 0.012), on(i + 0.7, s + 0.19, 0.012), on(i + 0.7, s + 0.13, 0.015), { color: C.spray, id: 6 }, [0, 1, 0]);
  }
  return mesh;
}
/** The light of a lantern on the floor: six panes, 1 m wide, in three strokes each. */
function thePool(): PaintMesh {
  const mesh = new PaintMesh();
  const on = (a: number, r: number): Vec3 => [Math.sin(a) * r, 0.02, Math.cos(a) * r];
  for (let i = 0; i < 6; i++) for (const [from, to, glow] of [[0.14, 0.42, 0.9], [0.48, 0.7, 0.9], [0.76, 0.93, 0.8]] as const) {
    const [a, b] = [(i + 0.09) * (Math.PI / 3), (i + 0.91) * (Math.PI / 3)];
    const look = { color: C.ember, glow, id: 1 + (i % 2) };
    const middle = (a + b) / 2;
    face(mesh, on(a, from), on(a, to), on(middle, to), on(middle, from), look, [0, 1, 0]);
    face(mesh, on(middle, from), on(middle, to), on(b, to), on(b, from), look, [0, 1, 0]);
  }
  return mesh;
}
/** A piece of burning coal: ember red, for amber is where one shoots, with dark flakes in front that do not close over it. It flies along +z. */
function theEmber(): PaintMesh {
  const mesh = new PaintMesh();
  const tip = (r: number, z: number, n: number, off = 0): Vec3[] => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * Math.PI * 2 + off) * r, Math.cos((i / n) * Math.PI * 2 + off) * r, z]);
  const around = (rows: readonly Vec3[][], color: (i: number, row: number) => Rgb, glow: number, id: number): void => rows.slice(0, -1).forEach((a, row) => {
    const b = rows[row + 1]!;
    a.forEach((p, i) => {
      const j = (i + 1) % a.length;
      const look = { color: color(i, row), glow, id };
      if (p[0] || p[1]) away(mesh, [0, 0, 0], p, b[i]!, a[j]!, look);
      if (b[i]![0] || b[i]![1]) away(mesh, [0, 0, 0], a[j]!, b[i]!, b[j]!, look);
    });
  });
  const [nose, tail] = [0.2, -0.3].map((z) => Array.from({ length: 6 }, (): Vec3 => [0, 0, z])) as [Vec3[], Vec3[]];
  around([nose, tip(0.095, 0.11, 6), tip(0.125, -0.02, 6, 0.3), tail], (i, row) => (row === 0 && i % 2 ? C.deep : C.ember), 0.9, 1);
  // Flakes with fire in the joints between them: three over its nose, two behind those, four further back.
  const flake = (a: number, corners: readonly (readonly [turn: number, r: number, z: number])[], color: Rgb, tilt: number): void => {
    const [p, q, r, s] = corners.map(([turn, far, z]): Vec3 => [Math.sin(a + turn) * far, Math.cos(a + turn) * far, z]) as [Vec3, Vec3, Vec3, Vec3];
    face(mesh, p, q, r, s, { color, id: 3 }, [Math.sin(a), Math.cos(a), tilt]);
  };
  for (let i = 0; i < 3; i++) flake(i * 2.094 + 0.3, [[-0.5, 0.034, 0.184], [0.6, 0.03, 0.186], [0.72, 0.118, 0.1], [-0.66, 0.112, 0.108]], i % 2 ? C.coal : C.crust, 1);
  for (let i = 0; i < 2; i++) flake(i * 2.8 + 1.4, [[-0.5, 0.122, 0.085], [0.45, 0.124, 0.075], [0.5, 0.146, -0.03], [-0.4, 0.15, -0.04]], i % 2 ? C.crust : C.coal, 0);
  for (let i = 0; i < 4; i++) flake(i * 1.571 + 0.5, [[-0.62, 0.128, -0.05], [0.56, 0.132, -0.04], [0.37, 0.1, -0.17], [-0.43, 0.095, -0.19]], i % 2 ? C.crust : C.coal, 0);
  return mesh;
}

interface Heard { act: string; t: number }
/** A hole that is left behind and closes. */
interface Scar extends Spot { heading: number; wet: boolean; left: number }
const CLOSES = 1.6;
/** Metres of water over a sunken deck, and a hand more for its waves. */
const DEEP = 0.62;

export const effectsOf: () => Effects = () => ({ thing, quick, burst, sound, shake }) => {
  const [hole, foam, pool, ember] = [thing(theHole(), 14), thing(theFoam(), 14), thing(thePool(), 6), thing(theEmber(), 20)];
  const heard = new Map<number, Heard>();
  const trails = new Map<number, V3[]>();
  /** The hole of each that is up. */
  const opened = new Map<number, Scar>();
  let scars: Scar[] = [];
  const [place, turn, spin, where, size] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];

  const isWet = (foe: Foe): boolean => foe.on?.tag === "water";
  /** Whether there is water over a place of the floor: a wreck beside its hole is dry. */
  const isDeep = (w: World, at: Spot): boolean => footing(w, at, 0.3)?.floor.tag === "water";
  const putHole = ({ x, y, z, heading, wet }: Scar, k: number, high = k): void => {
    if (k <= 0.02) return;
    (wet ? foam : hole).put(place.compose(where.set(x, y, z), spin.setFromEuler(turn.set(0, heading, 0)), size.set(k, Math.max(0.05, high), k)));
  };
  const listen = (foe: Eel, act: string, t: number): void => {
    const last = heard.get(foe.id);
    const from = last?.act === act && t >= last.t ? last.t : -1e-3;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && t >= when) sound(name, foe, loud, pace);
    if (act === "rise" && from < 0.2 && t >= 0.2) breaksUp(foe);
    if (act === "hammer" && from < WHEN.hammer.frees && t >= WHEN.hammer.frees) burst(over(lampOf(foe), 0.1), 7, C.plate, 2.6, 0.06, 6);
    if (act === "spit") for (const when of WHEN.spits) if (from < when && t >= when) {
      const { x, y, z } = lampOf(foe);
      burst([x + Math.sin(foe.heading) * 0.2, y, z + Math.cos(foe.heading) * 0.2], 5, C.ember, 2.4, 0.045, 4);
    }
    heard.set(foe.id, { act, t });
  };
  /** The lamp flares: its light stands out between the bars of the lantern, longer with every lump that arrives. */
  const flares = (foe: Eel, much: number, clock: number): void => {
    if (much <= 0.02) return;
    const { x, y, z } = lampOf(foe);
    const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (Math.PI / 4) + 0.06 * Math.sin(clock * 13 + i);
      const on = (far: number): V3 => [x + cos * Math.sin(a) * far + sin * 0.16, y + Math.cos(a) * far, z - sin * Math.sin(a) * far + cos * 0.16];
      const long = (i % 2 ? 0.5 : 0.8) * much * (1 + 0.14 * Math.sin(clock * 31 + i * 1.9));
      quick.beam(on(0.27), on(0.27 + long * 0.6), 0.08 * much, C.ember, 1.6 * much);
      quick.beam(on(0.27 + long * 0.6), on(0.27 + long), 0.04 * much, C.ember, 1.3 * much);
    }
  };
  const over = ({ x, y, z }: Spot, up: number): V3 => [x, y + up, z];
  const breaksUp = (foe: Eel): void => {
    const wet = isWet(foe);
    if (wet) burst(over(foe, DEEP + 0.1), 14, C.spray, 5, 0.05, 8);
    burst(over(foe, 0.15 + (wet ? DEEP : 0)), wet ? 16 : 9, wet ? C.foam : C.plate, wet ? 4.2 : 4, wet ? 0.06 : 0.1, 7);
    burst(over(foe, 0.2), 8, wet ? C.spray : C.board, 3.2, 0.07, 7);
    burst(over(foe, 0.7), 8, C.spray, 2.4, 0.045, 7);
    shake(0.22);
  };

  /** Light that comes up through the joints of the deck, `k` strong. It shivers, and is longest the way it swims. */
  const shine = (at: Spot, way: number, k: number, wide: number, clock: number, seed: number): void => {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898 + seed;
      const [r, s] = [wide * (0.22 + 0.1 * Math.sin(i * 5.1)), wide * (0.7 + 0.3 * Math.sin(i * 3.7 + seed))];
      const bright = k * (1.3 + 0.5 * Math.sin(clock * 9 + i * 2.1));
      if (bright <= 0.05) continue;
      const on = (turned: number, far: number): V3 => {
        const [across, along] = [Math.sin(a + turned) * far, Math.cos(a + turned) * far * 1.25];
        return [at.x + Math.cos(way) * across + Math.sin(way) * along, at.y + 0.025, at.z - Math.sin(way) * across + Math.cos(way) * along];
      };
      // A joint of the road runs crooked.
      const [p, q, e] = [on(0, r), on(0.26 * (i % 2 ? 1 : -1), (r + s) / 2), on(0.05, s)];
      quick.beam(p, q, 0.075 * k, C.ember, bright * 1.4);
      quick.beam(q, e, 0.045 * k, C.ember, bright);
    }
  };
  const swims = (foe: Eel, clock: number): void => {
    const { from, to, since, swims: long } = foe.own;
    const k = clamp(since / long, 0, 1);
    const up = isWet(foe) ? DEEP : 0;
    const way = Math.atan2(to.x - from.x, to.z - from.z);
    const gap = Math.hypot(to.x - from.x, to.z - from.z);
    // It winds from side to side below the deck.
    const on = (share: number): Spot => {
      const aside = Math.sin(share * gap * 1.5) * 0.45 * Math.min(1, share * 5, (1 - share) * 5);
      return { x: from.x + (to.x - from.x) * share + Math.cos(way) * aside, y: from.y + (to.y - from.y) * share + up, z: from.z + (to.z - from.z) * share - Math.sin(way) * aside };
    };
    shine(on(k), way, 0.8 + 0.2 * k, 0.8, clock, Math.floor(k * gap * 1.6));
    // What it has passed glows on for a moment.
    for (let i = 1; i < 9; i++) {
      const share = k - (i * 0.32) / (gap || 1);
      if (share < 0) break;
      const [p, q] = [on(share), on(share + 0.2 / (gap || 1))];
      quick.beam(over(p, 0.022), over(q, 0.022), 0.09 * (1 - i / 9), C.ember, 1.4 * (1 - i / 9));
    }
  };

  const drawEmbers = (w: World, k: number, dream: number): void => {
    for (const id of trails.keys()) if (!w.bolts.some((bolt) => bolt.id === id)) trails.delete(id);
    for (const bolt of w.bolts) {
      if (bolt.kind !== "lampeel-ember") continue;
      const at: V3 = [bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k];
      const trail = trails.get(bolt.id) ?? [];
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]) > 0.13) trail.push(at);
      while (trail.length > 7) trail.shift();
      trails.set(bolt.id, trail);
      for (let i = 1; i < trail.length; i++) quick.beam(trail[i - 1]!, trail[i]!, 0.012 + 0.05 * (i / trail.length) * (1 + 0.35 * Math.sin(dream * 40 + i * 2)), C.ember, 1.1 * (i / trail.length));
      // It goes out in the last half second of its life.
      const own = Math.min(1, (bolt.lasts - bolt.t) / 0.5) * (1 + 0.1 * Math.sin(dream * 21 + bolt.id));
      const flat = Math.hypot(bolt.vx, bolt.vz);
      ember.put(place.compose(where.set(...at), spin.setFromEuler(turn.set(-Math.atan2(bolt.vy, flat), Math.atan2(bolt.vx, bolt.vz), dream * 4 + bolt.id * 2)), size.setScalar(Math.max(0.1, own) * (bolt.r / 0.17) * smooth(-0.05, 0.12, bolt.t))));
    }
  };
  const drawMarks = (w: World, clock: number): void => {
    for (const zone of w.zones) {
      if (zone.kind !== "lampeel-blow") continue;
      const [r, k] = [zone.r ?? LAMPEEL.strikes, clamp(zone.t / zone.warn, 0, 1)];
      const stands = zone.t > WHEN.raise.locks;
      const y = zone.y + (isDeep(w, zone) ? DEEP : 0);
      // Its true edge stands from the first moment, and the light reaches it when the lamp does.
      quick.hoop([zone.x, y + 0.03, zone.z], r - 0.03, stands ? 0.075 : 0.05, C.ember, stands ? 2.2 + 0.6 * Math.sin(clock * 40) : 1.3, 24);
      pool.at(zone.x, y, zone.z, stands ? 0 : 0.12 * Math.sin(clock * 5), r * (0.18 + 0.82 * smooth(0, 1, k)));
    }
  };

  return {
    draws: ["lampeel-ember", "lampeel-blow"],
    show({ w, k, dream, clock, dt }) {
      for (const one of [hole, foam, pool, ember]) one.clear();
      const mine = w.foes.filter(({ who }) => who === "lampeel") as Eel[];
      for (const [id, open] of opened) if (!mine.some((foe) => foe.id === id)) {
        // Whoever fell leaves an open hole behind.
        scars.push({ ...open, left: CLOSES + ACTS.death.seconds });
        opened.delete(id);
        heard.delete(id);
      }
      scars = scars.filter((one) => (one.left -= dt) > 0 && Math.hypot(one.x - w.hero.x, one.z - w.hero.z) < 60);
      for (const one of scars) putHole(one, smooth(0, CLOSES * 0.8, one.left), smooth(0, CLOSES, one.left));
      for (const foe of mine) {
        const { act, t } = doing(foe);
        listen(foe, act, t);
        if (act === "under") {
          const open = opened.get(foe.id);
          if (open) scars.push({ ...open, left: CLOSES });
          opened.delete(foe.id);
          swims(foe, clock);
          continue;
        }
        const own: Scar = { x: foe.x, y: foe.y + (isWet(foe) ? DEEP : 0), z: foe.z, heading: foe.id * 1.7, wet: isWet(foe), left: CLOSES };
        if (act === "rise") {
          const warns = smooth(0, 0.12, t) * (1 - smooth(0.24, 0.5, t));
          if (warns > 0) shine(own, 0, warns, 0.85, clock, foe.id);
          const pops = smooth(0.17, 0.28, t);
          // The slabs fly up further than they stay.
          putHole(own, pops, pops * (1 + 0.9 * Math.sin(Math.PI * clamp((t - 0.17) / 0.4, 0, 1))));
          if (pops > 0.1) opened.set(foe.id, own);
        } else {
          putHole(own, own.wet ? 1 + 0.06 * Math.sin(dream * 3.1) : 1);
          opened.set(foe.id, own);
        }
        if (act === "windup") flares(foe, smooth(0.16, 0.6, t), clock);
        else if (act === "spit") flares(foe, Math.max(...WHEN.spits.map((when) => smooth(when - 0.14, when, t) * (1 - smooth(when, when + 0.12, t)))), clock);
        else if (act === "raise") flares(foe, 0.6 * smooth(0.35, 0.7, t), clock);
        if ((act === "daze" && t > 0.1 && t < WHEN.daze.wakes) || foe.own.dark) {
          // A lamp that was put out smokes.
          const from = lampOf(foe);
          for (let i = 0; i < 5; i++) {
            const age = (dream * 0.7 + i / 5) % 1;
            const wide = 0.07 + age * 0.17;
            quick.box([from.x + 0.12 * Math.sin(age * 6 + i) * age, from.y + 0.25 + age * 0.95, from.z + 0.12 * Math.cos(age * 5 + i * 2) * age], [wide * (1 - age), wide * 1.8 * (1 - age), wide * (1 - age)], C.smoke, 0, [age * 3, i, 0]);
          }
        }
      }
      drawEmbers(w, k, dream);
      drawMarks(w, clock);
      for (const one of [hole, foam, pool, ember]) one.show();
    },
    happen(event, w) {
      switch (event.kind) {
        case "rise": case "windup": case "lunge": return event.who === "lampeel";
        case "fall": {
          if (event.who !== "lampeel") return false;
          sound("boss-creak", event, 1.2, 1.3);
          sound("teeth-chatter", event, 1.3, 0.35);
          burst([event.x, event.y + 2, event.z], 6, C.spray, 2.4, 0.06, 6);
          return false;
        }
        case "bolt": {
          if (event.bolt !== "lampeel-ember") return false;
          if (event.what === "thrown") return true;
          const broken = event.what === "broken";
          sound(broken ? "stone" : "fizzle", event, broken ? 0.9 : 0.7, broken ? 1.9 : 1.2);
          burst([event.x, event.y, event.z], 7, broken ? C.coal : C.ember, broken ? 2.6 : 1.8, 0.05, 5);
          burst([event.x, event.y, event.z], 4, C.ember, 1.4, 0.03, 3);
          return true;
        }
        case "zone": return event.zone === "lampeel-blow";
        case "own": break;
        default: return false;
      }
      const at: V3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "lampeel-blow":
          sound("boss-land", event, 1.1, 1.25);
          sound("stone", event, 1.4, 0.6);
          sound("weak", event, 0.6, 0.6);
          if (isDeep(w, event)) {
            sound("wave", event, 0.9, 1.5);
            burst([at[0], at[1] + DEEP, at[2]], 16, C.foam, 4.6, 0.06, 7);
          } else burst([at[0], at[1] + 0.1, at[2]], 10, C.plate, 4, 0.08, 7);
          burst([at[0], at[1] + 0.25, at[2]], 9, C.ember, 3.4, 0.045, 5);
          shake(0.4);
          return true;
        case "lampeel-out":
          sound("crescent-shot", event, 0.5, 2);
          sound("stone", event, 1.3, 2.1);
          sound("fizzle", event, 1.2, 0.7);
          burst(at, 14, C.glass, 4.4, 0.05, 6);
          burst(at, 5, C.amber, 2.6, 0.035, 3);
          return true;
        case "lampeel-falls":
          sound("boss-slump", event, 1.4, 0.95);
          sound("step", event, 1.2, 0.5);
          burst([at[0], at[1] + 0.1, at[2]], 9, C.spray, 2.6, 0.06, 6);
          shake(0.3);
          return true;
        case "lampeel-wakes":
          sound("windup", event, 0.8, 1.4);
          sound("teeth-chatter", event, 1, 0.55);
          burst(at, 6, C.ember, 1.9, 0.035, 2);
          return true;
        case "lampeel-hurt":
          burst(at, 5, C.slime, 2.4, 0.05, 6);
          return true;
        case "lampeel-sinks": return true;
        default: return false;
      }
    },
  };
};
