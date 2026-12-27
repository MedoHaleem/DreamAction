import * as THREE from "three";
import { CROSSING_LINES, LOFT, MASTS, PEN, RIM_TIMES, RIMS, rooftops, type RoofsOwn, SHEETS, SLAB, SLABS, TAUT, TIPPING, TOP, TOWER, UPPER_ROPE, WIND } from "../../../src/levels/places/rooftops";
import type { Pose, World } from "../../../src/levels/world";
import { HANGING } from "../../../src/levels/places/rooftops-under";
import type { AirName } from "../../../src/levels/places/rooftops-wind";
import { WALLS } from "../../../src/ui/campaign/town/kit";
import { FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, type Rgb, scale, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd, type Herd } from "../../arena/creatures/herd";
import type { Moment } from "../../arena/creatures/rig";
import { CREATURES } from "../creatures";
import { createThing, type Kit, type Scene, type Shown, type Thing } from "../things";
import { createBirds } from "./rooftops-birds";
import { clothOf, flutter, type Garment, linked } from "./rooftops-cloth";
import { driftingRoof, type RoofName, ropeGate, stump } from "./rooftops-drift";
import { blot, brokenEdge, lies, parapet, roofFloor, settle, STONE } from "./rooftops-house";
import { type Built, LOFT_HOUSE, type Perch, PIVOT, rawSlab } from "./rooftops-parts";
import { aerial, fence, plain, rebar, TINT, type Yard } from "./rooftops-props";
import { heightsMoves, type Tools } from "./rooftops-heights-moves";
import { underMoves } from "./rooftops-under-moves";
import { hangHalos, SEA } from "./rooftops-sky";

/** All that moves on the rooftops: cloth, planks, roofs that drift, floors that give way, doors, birds and wind. */

const [EMBER, GOLD, DUST, PALE] = [hex("#ff4a22"), hex("#ffd75e"), hex("#a9a6ae"), hex("#b9c9e4")];
const ease = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
/** Goes a little too far before it stays. */
const settles = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 1.5) * (1 - t) ** 1.4);
const chance = (i: number, k: number): number => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Makes what was modelled for the still picture fit to move. There the walls take their colour from patterns, and the
 * rooms behind lit windows from a note; a thing that moves knows only the colour of each corner.
 */
function loosen(mesh: PaintMesh, dim = 0.8): PaintMesh {
  settle(mesh);
  const { data } = mesh;
  for (let at = 0; at < data.length; at += STRIDE * 3) {
    const skin = data[at + 12]!;
    const tone = 0.93 + chance(Math.floor(at / (STRIDE * 6)), 1) * 0.14;
    for (let i = 0; i < 3; i++) {
      const c = at + i * STRIDE + 6;
      if (skin === Skin.room) {
        const warm = data[c + 2]! < 0.8;
        [data[c], data[c + 1], data[c + 2]] = warm ? [1, 0.55, 0.14] : [0.5, 0.72, 1];
        data[c + 5] = 0.95;
      } else if (!data[c + 5]) {
        // Whatever is painted as a body gets a blue sheen where one looks along it: on a floor that lies over all other colour.
        // The least glow damps it, together with all other light, and a stronger colour makes up for that.
        const flat = data[at + i * STRIDE + 4]! > 0.9;
        for (let k = 0; k < 3; k++) data[c + k]! *= dim * tone * (flat ? 0.72 * 2.3 : 1);
        if (flat) data[c + 5] = 0.15;
      }
    }
  }
  return mesh;
}

export function createMoves(kit: Kit, { perches, crown, east }: Pick<Built, "perches" | "crown" | "east">): Shown & { draws: readonly string[] } {
  const place = new THREE.Matrix4();
  const [turnBy, spin, pos, size] = [new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  const at = (x: number, y: number, z: number, heading = 0, pitch = 0, roll = 0): THREE.Matrix4 => place.compose(pos.set(x, y, z), spin.setFromEuler(turnBy.set(pitch, heading, roll)), size);
  const by = ({ x, y, z, turn }: Pose): THREE.Matrix4 => at(x, y, z, turn);
  const yard = (seed: number): Yard => ({ mesh: new PaintMesh([[0, 0, 0, 0]], { next: seed }), next: random(seed), lamps: [], halos: [] });
  const thing = ({ mesh }: Pick<Yard, "mesh">, most = 1, dim?: number): Thing => createThing(kit.view, loosen(mesh, dim), most);
  const things: Thing[] = [];
  const known = (one: Thing): Thing => {
    things.push(one);
    return one;
  };
  const roofsOwn = (w: World): RoofsOwn => w.own as RoofsOwn;

  // ---------- Cloth ----------

  const still: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, reach: 1 };
  const clothHerd = (kind: Garment, color: Rgb, most: number): Herd => createHerd(kit.view, linked(clothOf(kind, scale(color, 0.92)), kind), most);
  const sheets = [hex("#d3dae2"), hex("#b7c7dc"), hex("#ded5c4")].map((color) => clothHerd("sheet", color, 4));
  const small = ([["shirt", TINT.rose], ["trousers", TINT.slate], ["towel", TINT.ochre], ["towel", TINT.olive], ["dress", hex("#a5607f")], ["shirt", TINT.cloth], ["socks", TINT.rose], ["trousers", TINT.rose]] as const).map(([kind, color]) => clothHerd(kind, color, 16));
  /** Small washing, a cloth each: which one, where its rope is, and which way the wind takes it. */
  interface Hung {
    herd: Herd;
    at: Vec3;
    heading: number;
    /** On one of the roofs that drift, whose place its own is counted from. */
    on?: RoofName;
    windy: boolean;
  }
  const hung: Hung[] = [];
  const hang = (a: Vec3, b: Vec3, count: number, { windy = false, heading, seed = 0 }: { windy?: boolean; heading?: number; seed?: number } = {}): void => {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.35 + chance(i, seed + 4) * 0.35) / count;
      hung.push({
        herd: small[Math.floor(chance(i, seed + 9) * small.length)]!, at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.02, a[2] + (b[2] - a[2]) * t], heading: heading ?? Math.atan2(-(b[2] - a[2]), b[0] - a[0]), windy,
      });
    }
  };
  // Between the sheets, out of the lane.
  hang([-5.3, 2.29, 4], [-4.9, 2.29, 4], 1, { seed: 3 });
  hang([4.75, 2.29, 11], [5.3, 2.29, 11], 1, { seed: 8 });
  hang([-5.2, 2.29, 7.5], [-4.4, 2.29, 7.5], 1, { seed: 5 });
  // The loft's washing tells the wind: it all blows towards -x, over the open side.
  const dry = LOFT.y + 2.35;
  hang([33.3, dry, 57], [33.3, dry, 69], 13, { windy: true, heading: -Math.PI / 2, seed: 20 });
  hang([18.3, dry, 57.2], [18.3, dry, 69], 11, { windy: true, heading: -Math.PI / 2, seed: 41 });

  // The largest roof that drifts is full of it, over his head: the ropes on which Washing comes are the empty ones below.
  for (const [n, [a, b, spots]] of ([[0, 2, [0.2, 0.31, 0.43, 0.67, 0.78]], [1, 3, [0.19, 0.3, 0.58, 0.7, 0.81]], [0, 1, [0.2, 0.36, 0.62, 0.79]], [3, 2, [0.17, 0.27, 0.44, 0.66, 0.8]]] as const).entries()) {
    const [[ax, az], [bx, bz]] = [MASTS[a], MASTS[b]];
    for (const [i, t] of spots.entries()) hung.push({ herd: small[(n * 3 + i * 5 + (i > 2 ? 1 : 0)) % small.length]!, at: [ax + (bx - ax) * t, UPPER_ROPE - 0.02, az + (bz - az) * t], heading: Math.atan2(az - bz, bx - ax), on: "roof-c", windy: false });
  }
  /** Which way its washing swings, and how fast: it lags behind the roof, and overshoots when that stops. */
  const swing = { x: 0, z: 0, vx: 0, vz: 0 };
  const beats = { gusty: 0, ride: 0 };
  const swings = (w: World, dt: number): void => {
    const { now, was } = w.movers["roof-c"]!;
    const goes = (v: number): number => (Math.abs(v) < 0.2 ? -v * 60 * 0.13 : 0);
    swing.vx += ((goes(now.x - was.x) + 0.05 - swing.x) * 10 - swing.vx * 1.7) * dt;
    swing.vz += ((goes(now.z - was.z) + 0.06 - swing.z) * 10 - swing.vz * 1.7) * dt;
    [swing.x, swing.z] = [swing.x + swing.vx * dt, swing.z + swing.vz * dt];
    beats.ride += dt * flutter(Math.min(0.7, Math.hypot(swing.x, swing.z)));
  };

  // ---------- Planks ----------

  const boards = [1, 2].map((seed) => {
    const one = yard(seed * 17);
    one.mesh.box(0, -0.06, 0, 1, 0.06, 0.31, { color: scale(TINT.plank, seed === 1 ? 1 : 0.82), skin: Skin.wood, map: LONG_STROKES }, "");
    one.mesh.box(0, -0.004, 0.04, 0.96, 0.006, 0.02, { color: scale(TINT.dark, 1), map: FINE_STROKES }, "");
    for (const s of [-0.42, 0.42]) one.mesh.box(s, -0.002, 0, 0.02, 0.008, 0.05, { color: TINT.iron, map: FINE_STROKES }, "");
    return known(thing(one, 60, 0.95));
  });
  const posts = known(thing((() => {
    const one = yard(5);
    const wood = plain(one.mesh, scale(TINT.wood, 0.8), Skin.wood);
    one.mesh.lathe(0, -0.5, 0, [[0.09, 0], [0.085, 1.45], [0.06, 1.52], [0, 1.52]], wood, 7);
    for (let i = 0; i < 3; i++) one.mesh.lathe(0, 0.72 + i * 0.035, 0, [[0.09, 0], [0.105, 0.015], [0.09, 0.03]], plain(one.mesh, TINT.rope), 7);
    return one;
  })(), 16));
  /** Where each plank begins and ends, and how wide it is. */
  const PLANKS = Object.fromEntries((["plank-1", "plank-2", "plank-3", "plank-4"] as const).map((id) => {
    const floor = rooftops.floors.find((one) => one.id === id)!;
    if (floor.shape !== "box") throw new Error(`${id} is no plank`);
    const home = floor.mover ? rooftops.movers![floor.mover]! : { x: floor.x, y: floor.y, z: floor.z, turn: 0 };
    const [s, c] = [Math.sin(home.turn), Math.cos(home.turn)];
    const end = (way: 1 | -1): Vec3 => [home.x + s * floor.hd * way, home.y + (way > 0 ? (floor.rise ?? 0) : 0), home.z + c * floor.hd * way];
    return [id, { from: end(-1), to: end(1), wide: floor.hw * 2, turn: home.turn, garments: id === "plank-2" ? 6 : 0 }];
  }));
  /** Seconds that a plank has been falling, once it is gone again. */
  const falling = new Map<string, number>();
  const seen = new Set<string>();
  /** The last plank stands on end at the edge of the tower's roof, for all to see that the way is shut; it falls when he may come. */
  const UPRIGHT = 1.7;
  const FALLS = 0.75;
  const bridge = { landed: true };
  const showUpright = ({ w }: Scene, t: number | null): void => {
    const { from, to, wide } = PLANKS["plank-4"]!;
    const long = Math.hypot(to[2] - from[2], to[1] - from[1]);
    const down = -Math.atan2(to[1] - from[1], to[2] - from[2]);
    const k = Math.min(1, (t ?? 0) / FALLS);
    const after = Math.max(0, (t ?? 0) - FALLS);
    const a = UPRIGHT + (down - UPRIGHT) * k ** 2.4 + 0.13 * Math.abs(Math.sin(after * 9)) * Math.exp(-after * 6) + (t === null ? 0.012 * Math.sin(w.time * 1.3) : 0);
    if (t !== null && k >= 1 && !bridge.landed) {
      kit.sound("boss-slump", { x: to[0], y: to[1], z: to[2] }, 1.3, 1.1);
      kit.sound("stone", { x: from[0], y: from[1], z: from[2] }, 1.2, 0.6);
      kit.burst([from[0], from[1] + 0.05, from[2] - 0.2], 16, DUST, 2.4, 0.1);
      kit.shake(0.7);
    }
    bridge.landed = t !== null && k >= 1;
    const on = (r: number, side: number, up = 0): Vec3 => [to[0] + side, to[1] + Math.sin(a) * r + Math.cos(a) * up, to[2] - Math.cos(a) * r + Math.sin(a) * up];
    const count = Math.round(long / 0.36);
    for (let i = 0; i < count; i++) {
      size.set(wide * (0.97 + chance(i, 7) * 0.05), 1, 1.02);
      const [x, y, z] = on(((i + 0.5) / count) * long, 0);
      boards[i % 3 === 1 ? 1 : 0]!.put(at(x, y, z, 0, a, 0));
      size.set(1, 1, 1);
    }
    for (const s of [-1, 1]) {
      kit.quick.beam(on(0, s * wide * 0.36, -0.11), on(long, s * wide * 0.36, -0.11), 0.09, scale(TINT.wood, 0.8));
      const top: Vec3 = [to[0] + s * (wide / 2 + 0.1), to[1] + 0.86, to[2]];
      posts.put(at(top[0], to[1], to[2]));
      kit.quick.beam(top, on(long * 0.92, (s * wide) / 2), 0.026, scale(TINT.rope, 0.8));
    }
  };
  const showPlanks = (scene: Scene, dt: number): void => {
    const { w, hero, clock } = scene;
    const { laid, bends } = roofsOwn(w);
    for (const [id, { from, to, wide, turn, garments }] of Object.entries(PLANKS)) {
      const t = laid[id] ?? null;
      if (t !== null) {
        seen.add(id);
        falling.delete(id);
      } else if (seen.has(id)) falling.set(id, (falling.get(id) ?? 0) + dt);
      const drop = falling.get(id);
      if (id === "plank-4" && drop === undefined && (t === null ? w.part >= 7 : t < FALLS + 0.7)) {
        // While he meets the boss it is gone for everybody, as it is for whoever walked over it: it would stand before the lens and the moon.
        if (t !== null || !w.meet) showUpright(scene, t);
        continue;
      }
      if (t === null && (drop === undefined || drop > 2)) continue;
      const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
      const [ux, uz] = [(to[0] - from[0]) / long, (to[2] - from[2]) / long];
      const count = Math.round(long / 0.36);
      // It hangs like a string that he stands on: lowest under his feet, and level at both ends.
      const his = Math.max(0.03, Math.min(0.97, ((hero.x - from[0]) * ux + (hero.z - from[2]) * uz) / long));
      const sag = (u: number): number => (id === "plank-2" ? bends * Math.min(u / his, (1 - u) / (1 - his)) : 0);
      const point = (u: number, side: number, up: number): Vec3 => [from[0] + ux * long * u + uz * side, from[1] + (to[1] - from[1]) * u - sag(u) + up, from[2] + uz * long * u - ux * side];
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        // They come up out of the dark one after the other and lie down.
        const comes = t === null ? 1 : settles((t - i * 0.045) / 0.42);
        if (comes <= 0) continue;
        const [x, y, z] = point(u, 0, 0);
        const off = drop === undefined ? 0 : Math.max(0, drop - chance(i, 2) * 0.35);
        const tip = (1 - comes) * 2.4 * (i % 2 ? 1 : -1) + off * (chance(i, 3) - 0.5) * 7;
        const rattle = id === "plank-2" && bends > 0.02 ? 0.02 * Math.sin(clock * 17 + i * 2.1) * Math.exp(-Math.abs(u - his) * 7) : 0;
        size.set(wide * (0.97 + chance(i, 7) * 0.05), 1, 1.02);
        boards[i % 3 === 1 ? 1 : 0]!.put(at(x + uz * (chance(i, 5) - 0.5) * 0.06, y - (1 - comes) * 2.6 - 5 * off * off, z - ux * (chance(i, 5) - 0.5) * 0.06, turn, tip, (chance(i, 8) - 0.5) * 0.02 + rattle));
        size.set(1, 1, 1);
      }
      if (drop !== undefined) continue;
      const high = 0.86;
      const taut = t === null ? 1 : ease((t - 0.1) / 0.5);
      for (const s of [-1, 1]) {
        for (const u of [0.01, 0.99]) {
          const [x, y, z] = point(u, s * (wide / 2 + 0.1), 0);
          posts.put(at(x, y - (1 - taut) * 1.6, z));
        }
        // The long bridge swings from two ropes on each side; short planks have one.
        for (const [up, dip] of id === "plank-2" ? ([[high, 0.42], [0.02, 0.05]] as const) : ([[high, 0.2]] as const)) {
          const steps = id === "plank-2" ? 9 : 4;
          for (let i = 0; i < steps; i++) {
            const on = (k: number): Vec3 => point(k, s * (wide / 2 + 0.1), up - dip * 4 * k * (1 - k) + (1 - taut) * -1.5);
            kit.quick.beam(on(i / steps), on((i + 1) / steps), 0.026, scale(TINT.rope, 0.8));
          }
        }
        for (let i = 0; i < garments / 2; i++) {
          const u = (i + 0.6 + (s > 0 ? 0.35 : 0)) / (garments / 2 + 0.4);
          const [x, y, z] = point(u, s * (wide / 2 + 0.12), 0);
          small[(i * 3 + (s > 0 ? 1 : 0)) % small.length]!.put(at(x, y - 0.02, z, 0), { ...still, time: clock, seed: i * 3 + s, speed: { ahead: 0.06, left: 0 } });
        }
      }
    }
  };

  // ---------- Roofs that drift ----------

  const roofThings = (["roof-a", "roof-b", "roof-c"] as const).map((name, i) => {
    const one = yard(300 + i * 37);
    driftingRoof(one, name);
    return [name, known(thing(one, 1, 0.82))] as const;
  });
  const gateHalf = rooftops.walls.find(({ id }) => id === "rope-back")!;
  if (gateHalf.shape !== "box") throw new Error("The rope is no wall");
  const ropes = known(thing((() => {
    const one = yard(340);
    ropeGate(one, gateHalf.hw, gateHalf.high);
    return one;
  })(), 2, 0.95));
  /** How far each rope across an opening of the largest roof has been drawn up, 0..1. */
  const drawn: Record<string, number> = { "rope-front": 0, "rope-back": 0 };
  const showGates = ({ w, mover }: Scene, dt: number): void => {
    const now = mover("roof-c");
    for (const wall of rooftops.walls) {
      if (!wall.id || !(wall.id in drawn)) continue;
      const up = !w.off.has(wall.id);
      const k = (drawn[wall.id] = Math.max(0, Math.min(1, drawn[wall.id]! + (up ? dt / 0.45 : -dt / 0.3))));
      if (k > 0) ropes.put(at(now.x + wall.x, now.y - (1 - (up ? settles(k) : k)) * 1.35, now.z + wall.z));
    }
  };

  // ---------- Slabs, the tipping floor, and the rims of the last roof ----------

  /** What the builders left on a bare floor, all of it flat: spilt cement, chalk lines, old cracks and some boards. */
  const workmen = ({ mesh, next }: Yard, half: number, count: number): void => {
    const flat = (color: Rgb): Look => ({ color, map: FINE_STROKES, id: mesh.freshId() });
    const some = (): number => (next() - 0.5) * 2 * (half - 0.8);
    for (let i = 0; i < count; i++) blot(mesh, [some(), 0.006 + i * 0.0004, some()], 0.25 + next() * 0.6, flat(scale(TINT.concrete, i % 3 ? 0.6 + next() * 0.15 : 1.3)), next);
    for (const s of [-1, 1]) lies(mesh, [s * half * 0.62, 0, -half + 0.2], [s * half * 0.62, 0, half - 0.2], 0.018, flat(TINT.pale), 0.012);
    for (let i = 0; i < Math.ceil(count / 2); i++) {
      let [x, z, a] = [some(), some(), next() * 6];
      for (let k = 0; k < 5; k++) {
        const [p, q] = [x + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32];
        if (Math.max(Math.abs(p), Math.abs(q)) > half - 0.1) break;
        lies(mesh, [x, 0, z], [p, 0, q], 0.02 - k * 0.003, flat(scale(TINT.concrete, 0.3)), 0.011);
        [x, z, a] = [p, q, a + (next() - 0.5) * 1.5];
      }
    }
    for (let i = 0; i < Math.floor(count / 3); i++) mesh.turnedBox(some(), 0.004, some(), 0.2, 0.03, 1.5 + next() * 0.8, next() * 3, { ...flat(scale(TINT.plank, 0.8 + next() * 0.4)), map: LONG_STROKES });
  };
  const slab = known(thing((() => {
    const one = yard(410);
    rawSlab(one, 0, 0, 0, SLAB.half, SLAB.half, { thick: 0.34 });
    workmen(one, SLAB.half, 3);
    return one;
  })(), 8, 0.8));
  const tipping = known(thing((() => {
    const one = yard(433);
    rawSlab(one, 0, 0, 0, TIPPING.half, TIPPING.half, { thick: 0.38 });
    workmen(one, TIPPING.half, 9);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      one.mesh.box(x * (TIPPING.half - 0.06), -0.42, z * (TIPPING.half - 0.06), 0.4, 0.46, 0.4, { color: scale(TINT.concrete, 0.72), skin: Skin.stone }, "");
      rebar(one, x * (TIPPING.half + 0.02), 0, z * (TIPPING.half + 0.02), 0.1, 0.55, 3);
    }
    return one;
  })(), 1, 0.8));
  // It must be one roof with the rest until it breaks, so these two are painted as what stands still is, and not as a body.
  const rims = RIMS.map(({ id, edges: whole, out }, i) => {
    const one = yard(450 + i * 11);
    const edges = { x0: 0, x1: whole.x1 - whole.x0, z0: 0, z1: whole.z1 - whole.z0, y: 0 };
    roofFloor(one.mesh, edges, 460 + i, scale(STONE.roof, 0.96));
    rooftops.walls.forEach((wall, n) => wall.id === id && parapet(one.mesh, wall, n));
    const [w, d] = [edges.x1 - edges.x0, edges.z1 - edges.z0];
    one.mesh.box((edges.x0 + edges.x1) / 2, -0.34, (edges.z0 + edges.z1) / 2, w, 0.33, d, { color: TINT.concrete, skin: Skin.stone }, "t");
    brokenEdge(one.mesh, { x: [edges.x0 + 0.1, edges.x1 - 0.1], z: [edges.z0 + 0.1, edges.z1 - 0.1] }, -0.3, WALLS.redbrick, one.next, 1.1);
    // On the last one stands an aerial, outside its wall, and goes down with it.
    if (i === 2) aerial(one, edges.x1 + 0.3, 0, 15, 4.6, 0.4, 3);
    const prop = kit.view.prop(settle(one.mesh));
    let [seen, there] = ["", false];
    return [id, (to: Vec3 | null, tip = 0): void => {
      // Each move writes all its corners anew.
      const next = String(to && [...to, tip]);
      if (there && next === seen) return;
      [seen, there] = [next, true];
      prop.put(to, tip, Math.atan2(out.x, out.z));
    }] as const;
  });
  const stumps = rooftops.walls.flatMap((wall) => (wall.tag === "stump" && wall.shape === "box" ? [wall] : []));
  const broken = known(thing((() => {
    const one = yard(462);
    stump(one, 0.95, stumps[0]!.high - TOWER.y);
    return one;
  })(), stumps.length, 0.85));
  /** The last house, in one piece: it turns about the middle of its roof, as far as the rules have it. */
  const lastHouse = kit.view.prop(crown.mesh);
  const glows = hangHalos(kit.view, crown.halos);
  const [turned, leaning, spot] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];
  let leans = -1;
  const showCrown = (steep: number): void => {
    const angle = Math.atan(steep);
    if (angle === leans) return;
    leans = angle;
    lastHouse.put(PIVOT, angle, 0);
    turned.makeRotationX(angle).setPosition(...PIVOT).multiply(leaning.makeTranslation(-PIVOT[0], -PIVOT[1], -PIVOT[2]));
    glows(crown.halos.map(({ at: [x, y, z] }): Vec3 => {
      spot.set(x, y, z).applyMatrix4(turned);
      return [spot.x, spot.y, spot.z];
    }));
  };
  /** Where the rims tear off: a jagged line along each seam, with branches into the piece that goes. */
  const seams = RIMS.map(({ out }, i) => {
    const [from, to] = out.x ? [TOP.z0 + 0.3, TOP.z1] : [TOP.x0, TOP.x1 - 0.3];
    const edge = out.x < 0 ? TOP.x0 : out.x > 0 ? TOP.x1 : TOP.z1;
    const point = (u: number, off: number): Vec3 => (out.x ? [edge - out.x * off, TOWER.y + 0.02, u] : [u, TOWER.y + 0.02, edge - off]);
    const steps = 26;
    return { along: out.x ? ("z" as const) : ("x" as const), line: Array.from({ length: steps + 1 }, (_, k): readonly [number, Vec3, Vec3] => {
      const u = from + ((to - from) * k) / steps;
      return [u, point(u, (chance(k, 21 + i) - 0.5) * 0.36), point(u + (chance(k, 5) - 0.5) * 1.2, -0.5 - chance(k, 6) * 0.9)];
    }) };
  });
  const showSeam = ({ hero, clock }: Scene, i: number, t: number): void => {
    const { along, line } = seams[i]!;
    const his = Math.max(line[0]![0], Math.min(line[line.length - 1]![0], hero[along]));
    for (let k = 0; k + 1 < line.length; k++) {
      // It runs both ways from where he stands.
      const late = t - Math.abs(line[k]![0] - his) / 17;
      if (late <= 0) continue;
      const wide = Math.min(1, late / 0.9);
      const [, a, twig] = line[k]!;
      const b = line[k + 1]![1];
      kit.quick.beam(a, b, 0.05 + 0.08 * wide, hex("#0b1030"));
      const glow = 1.1 + 0.4 * Math.sin(clock * 22 + k);
      kit.quick.beam([a[0], a[1] + 0.03, a[2]], [b[0], b[1] + 0.03, b[2]], 0.02 + 0.035 * wide, EMBER, glow);
      if (k % 2 === 0) kit.quick.beam(a, [a[0] + (twig[0] - a[0]) * wide, a[1], a[2] + (twig[2] - a[2]) * wide], 0.045, hex("#0b1030"));
    }
  };
  const chunk = known(thing((() => {
    const one = yard(470);
    for (let i = 0; i < 9; i++) one.mesh.turnedBox((chance(i, 1) - 0.5) * 0.55, (chance(i, 2) - 0.5) * 0.45, (chance(i, 3) - 0.5) * 0.5, 0.26, 0.12, 0.17, chance(i, 4) * 0.5, { color: scale(TINT.brick, 0.7 + chance(i, 5) * 0.55), map: FINE_STROKES });
    one.mesh.box(0.05, -0.12, 0, 0.42, 0.2, 0.36, { color: TINT.concrete, map: FINE_STROKES }, "");
    return one;
  })(), 90, 0.85));
  /** Whether something that large would stick in a floor, or stand on it. */
  const inWay = ([x, y, z, big]: readonly [number, number, number, number]): boolean => [
    ...rooftops.floors.flatMap((floor) => (floor.mover ? [] : [floor.shape === "box" ? { x: floor.x, z: floor.z, r: Math.hypot(floor.hw, floor.hd), y: floor.y } : { x: floor.x, z: floor.z, r: floor.r1, y: floor.y + 6 }])),
    ...Object.values(HANGING).map((one) => ({ ...one, r: 5 })),
  ].some((one) => Math.hypot(x - one.x, z - one.z) < one.r + big && y > one.y - 9 && y < one.y + 9);
  /** Pieces of the houses that never fell: under every roof and in the gaps between. */
  const floats = Array.from({ length: 170 }, (_, i): readonly [number, number, number, number] => {
    const path = rooftops.path;
    const n = 2 + Math.floor((i / 170) * (path.length - 3));
    const [p, q] = [path[n]!, path[Math.min(path.length - 1, n + 1)]!];
    const t = chance(i, 1);
    const side = (chance(i, 2) > 0.5 ? 1 : -1) * (5.5 + chance(i, 3) * 11);
    return [p.x + (q.x - p.x) * t + side, p.y - 3 - chance(i, 4) * 10, p.z + (q.z - p.z) * t + (chance(i, 5) - 0.5) * 9, 0.6 + chance(i, 6) * 1.5];
  }).filter((one) => !inWay(one));
  /** What broke off and is still on its way down. */
  let falls: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; big: number; seed: number }[] = [];
  const crumble = (x: number, y: number, z: number, hw: number, hd: number, count: number): void => {
    for (let i = 0; i < count; i++) falls.push({ x: x + (Math.random() - 0.5) * 2 * hw, y: y - 0.2, z: z + (Math.random() - 0.5) * 2 * hd, vx: (Math.random() - 0.5) * 2.4, vy: Math.random() * 1.6, vz: (Math.random() - 0.5) * 2.4, t: 0, big: 0.5 + Math.random() * 1.1, seed: Math.random() * 9 });
    falls = falls.slice(-34);
  };

  /** Cracks of a slab, as branches from its middle: each a chain of points. */
  const CRACKS = Array.from({ length: 7 }, (_, i): [number, number][] => {
    let [a, x, z] = [(i / 7) * Math.PI * 2 + chance(i, 1) * 0.5, 0, 0];
    return Array.from({ length: 5 }, (_, k): [number, number] => {
      if (k > 0) {
        a += (chance(i * 9 + k, 2) - 0.5) * 1.1;
        x = Math.max(-0.98, Math.min(0.98, x + Math.sin(a) * 0.3));
        z = Math.max(-0.98, Math.min(0.98, z + Math.cos(a) * 0.3));
      }
      return [x, z];
    });
  });
  const crack = ({ x, y, z, turn }: Pose, hw: number, hd: number, open: number, glow: number): void => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const on = ([a, b]: readonly [number, number]): Vec3 => [x + a * hw * c + b * hd * s, y + 0.022, z - a * hw * s + b * hd * c];
    for (const chain of CRACKS) for (let k = 0; k + 1 < chain.length; k++) {
      const share = Math.min(1, open * 4 - k);
      if (share <= 0) break;
      const [p, q] = [on(chain[k]!), on(chain[k + 1]!)];
      kit.quick.beam(p, [p[0] + (q[0] - p[0]) * share, p[1], p[2] + (q[2] - p[2]) * share], 0.032 + 0.026 * open, EMBER, glow);
    }
  };
  const showFloors = (scene: Scene): void => {
    const { w, mover, clock } = scene;
    const own = roofsOwn(w);
    for (const [id, home] of Object.entries(SLABS)) {
      const t = own.slabs[id] ?? null;
      const now = mover(id);
      if (t !== null && w.off.has(id)) {
        // The rules have lost sight of it; it still has a long way down.
        const f = t - SLAB.holds;
        now.y = home.y - 5 * f * f;
        if (now.y > SEA) slab.put(at(now.x, now.y, now.z, 0.12 * f * f, f * 0.5, -f * 0.35));
        continue;
      }
      const shakes = t !== null && t < SLAB.holds ? (t > 1.1 ? 0.016 : 0.006) * Math.sin(clock * 71) : 0;
      slab.put(at(now.x, now.y + shakes, now.z, now.turn, shakes * 0.4, shakes * 0.3));
      if (t !== null && t < SLAB.holds + SLAB.falls) crack(now, SLAB.half, SLAB.half, Math.min(1, 0.25 + (t / SLAB.holds) * 0.75), 0.9 + t * 0.9 + 0.3 * Math.sin(clock * 24));
    }
    // It leans as a whole, exactly as the rules have it: a floor that is sheared, not turned.
    const { x, z } = own.tilt;
    if (!w.off.has("tipping")) {
      place.identity().setPosition(TIPPING.x, TIPPING.y, TIPPING.z);
      place.elements[1] = x;
      place.elements[9] = z;
      tipping.put(place);
    }
    showCrown(own.lean.steep);
    for (const wall of stumps) {
      const { id, out } = RIMS[Number(wall.id!.slice(-1)) - 1]!;
      const t = own.rims[id] ?? null;
      if (t === null || w.off.has(wall.id!)) continue;
      // The edge heaves up as the piece tears away from it.
      size.set(Math.max(wall.hw, wall.hd) / 0.95, 1, 1);
      broken.put(leaning.multiplyMatrices(turned, at(wall.x, TOWER.y - 0.5 * (1 - settles((t - RIM_TIMES.holds - chance(wall.x + wall.z, 3) * 0.15) / 0.4)), wall.z, Math.atan2(out.x, out.z), 0, (chance(wall.x * 3 + wall.z, 8) - 0.5) * 0.07)));
      size.set(1, 1, 1);
    }
    for (const [i, [id, put]] of rims.entries()) {
      const t = own.rims[id] ?? null;
      if (t !== null && t < RIM_TIMES.holds) showSeam(scene, i, t);
      const now = mover(id);
      if (t !== null && w.off.has(id)) {
        const f = t - RIM_TIMES.holds;
        now.y = TOWER.y - 6 * f * f;
        if (now.y < SEA) {
          put(null);
          continue;
        }
      }
      const shakes = t !== null && t < RIM_TIMES.holds ? 0.02 * Math.sin(clock * 67) : 0;
      const f = t === null ? 0 : Math.max(0, t - RIM_TIMES.holds);
      put([now.x, now.y + shakes, now.z], f * f * 0.05);
    }
  };

  // ---------- The loft ----------

  const door = [1, -1].map((s) => {
    const one = yard(500 + s);
    // The hinge is the origin, and the leaf lies along x towards the middle.
    for (let i = 0; i < 6; i++) one.mesh.box(-s * (0.155 + i * 0.306), 0.03, 0, 0.29, 2.42, 0.06, { color: scale(TINT.wood, 0.85 + chance(i, 3 + s) * 0.35), skin: Skin.wood, map: LONG_STROKES }, "");
    for (const y of [0.3, 0.92, 1.54, 2.16]) one.mesh.box(-s * 0.92, y, -0.05, 1.76, 0.14, 0.05, { color: scale(TINT.wood, 0.55), skin: Skin.wood }, "");
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      const [x, y] = [-s * (0.32 + i * 0.42), 0.52 + row * 0.62];
      one.mesh.box(x, y, -0.04, 0.24, 0.3, 0.03, { color: hex("#141a33"), map: FINE_STROKES }, "");
      one.mesh.box(x, y - 0.04, -0.07, 0.32, 0.04, 0.1, { color: scale(TINT.wood, 1.25), map: FINE_STROKES }, "");
      one.mesh.box(x, y + 0.29, -0.05, 0.3, 0.04, 0.05, { color: scale(TINT.plank, 1), map: FINE_STROKES }, "");
    }
    return known(thing(one, 1, 1));
  });
  const flap = [1, -1].map((s) => {
    const one = yard(520 + s);
    const { x: half, low, high } = LOFT_HOUSE.hatch;
    for (let i = 0; i < 5; i++) one.mesh.box(-s * (half / 10 + (i * half) / 5), 0, 0, half / 5 - 0.012, high - low, 0.05, { color: scale(TINT.wood, 0.95 + chance(i, 6 + s) * 0.3), skin: Skin.wood, map: LONG_STROKES }, "");
    for (const y of [0.2, high - low - 0.34]) one.mesh.box((-s * half) / 2, y, -0.045, half - 0.06, 0.13, 0.05, { color: scale(TINT.wood, 0.55), skin: Skin.wood }, "");
    return known(thing(one, 1, 1));
  });
  const gate = [1, -1].map((s) => {
    const one = yard(540 + s);
    fence(one.mesh, -s * 1.97, PEN.high);
    return known(thing(one, 1, 1));
  });
  const showLoft = ({ w, clock }: Scene, dt: number): void => {
    const shut = !w.off.has("loft-door");
    const { pigeons, wind } = roofsOwn(w);
    opened = shut ? 0 : pigeons === null ? opened + dt : Math.max(pigeons + 0.35, opened);
    if (shut) opened = 0;
    // Each gust throws itself against them, and they give a little more.
    const rattles = shut ? wind.force * wind.gusts * (0.055 + 0.045 * Math.sin(clock * 31)) : 0;
    const swing = opened > 6 ? 1 : settles(opened / 0.75) + rattles;
    for (const [i, s] of [1, -1].entries()) {
      // Inwards, along the walls of the passage: on the roof they would come between him and the eye that follows him.
      door[i]!.put(at(26 + s * 1.84, LOFT.y, 69.6, s * 1.5 * swing));
      gate[i]!.put(at(s > 0 ? PEN.x1 - 0.07 : PEN.x0 + 0.07, LOFT.y, PEN.z, s * 1.56 * swing));
      flap[i]!.put(at(26 + s * LOFT_HOUSE.hatch.x, LOFT_HOUSE.hatch.low, LOFT_HOUSE.z + 0.02, s * 2.2 * swing));
    }
  };
  let opened = 0;

  // ---------- Wind ----------

  /** Where each wind is to be seen: the middle of it, how far across, and whether it goes along with him. */
  const FIELDS: Record<AirName, { x: number; y: number; z: number; across: number; his?: true }> = {
    loft: { x: 23, y: LOFT.y, z: 62.7, across: 6.7 }, back: { x: 27, y: LOFT.y, z: 62.7, across: 6.7 }, aloft: { x: 0, y: 0, z: 0, across: 5, his: true }, ridge: { x: -12, y: 8.2, z: 86.4, across: 9 },
    cinema: { x: 8, y: 6.5, z: 90, across: 7.5 }, scales: { x: 0, y: 0, z: 0, across: 5, his: true }, yard: { x: 64.7, y: 11, z: 178, across: 7.5 },
  };
  const showWind = ({ w, clock, eye, hero }: Scene): void => {
    const { sign, force, on, t: round, place: where, way } = roofsOwn(w).wind;
    if (!on || !where) return;
    const field = FIELDS[where];
    const mid = field.his ? { x: hero.x, y: hero.y, z: hero.z } : field;
    const [ux, uz] = [Math.sin(way), Math.cos(way)];
    /** `run` metres along the wind from the middle, `side` metres across it. */
    const on_ = (run: number, up: number, side: number): Vec3 => [mid.x + ux * run - uz * side, mid.y + up, mid.z + uz * run + ux * side];
    // Close before the eye a stroke would be a pipe and no air.
    const thin = (x: number, z: number): number => Math.min(1, Math.max(0, (Math.hypot(x - eye[0], z - eye[2]) - 3.4) / 1.6));
    // Long pale strokes: thin ones ahead of the gust, and then the gust itself.
    const count = Math.round(8 * sign + 22 * force);
    for (let i = 0; i < count; i++) {
      const run = (clock * (0.42 + 0.3 * chance(i, 1)) * (0.7 + 0.6 * force) + chance(i, 2)) % 1;
      const [far, up, side] = [run * 30 - 15, 0.35 + chance(i, 3) * 3 + 0.25 * Math.sin(run * 9 + i), (chance(i, 4) * 2 - 1) * field.across];
      const long = (0.7 + 1.5 * force) * Math.sin(run * Math.PI);
      const [a, b] = [on_(far, up, side), on_(far + long, up + 0.12 * Math.sin(run * 9 + i + 0.8), side)];
      kit.quick.beam(a, b, (0.014 + 0.016 * force) * thin((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), PALE, 0.55);
    }
    // In the gust itself the air is painted as the sky is: strokes that run along the roof and roll up into a curl.
    // Each gust tears a few pieces off somebody's line and carries them over the roof and away.
    const since = round < WIND.sign ? round + WIND.every - WIND.blows : round - WIND.blows;
    for (let i = 0; i < 4; i++) {
      const run = (since - 0.18 * i + 0.1) / 1.7;
      if (run <= 0 || run >= 1) continue;
      const [x, y, z] = on_(run * 27 - 13, 1.7 + 0.7 * chance(i, 21) + 1.1 * Math.sin(run * 5 + i * 2) * run + run * 1.2, i * 1.1 - 2.5 + run * 2.5);
      small[[2, 5, 3, 0][i]!]!.put(at(x, y, z, way + Math.PI / 2 + 1.2 * Math.sin(clock * 3 + i) - 1.2, 0.9 + 0.9 * Math.sin(clock * 6 + i * 2), clock * (i % 2 ? 5 : -4) + i), { ...still, time: beats.gusty, seed: i * 2.3, speed: { ahead: 0.9, left: 0 } });
    }
    if (force < 0.1) return;
    for (let i = 0; i < 14; i++) {
      const run = (clock * (0.5 + 0.22 * chance(i, 11)) + chance(i, 12)) % 1;
      const [far, up, side] = [run * 22 - 11, 0.5 + chance(i, 13) * 2.4, (chance(i, 14) * 2 - 1) * field.across * 0.86];
      const [x, , z] = on_(far, up, side);
      const [r, much] = [0.28 + 0.34 * chance(i, 15), force * thin(x, z) * Math.sin(run * Math.PI)];
      if (much < 0.05) continue;
      const curl = (k: number): Vec3 => {
        if (k < 4) return on_(far - 0.8 * (4 - k), up - r + 0.05 * Math.sin(k * 1.7 + i) * (4 - k), side);
        const a = (k - 4) * 0.45;
        const own = r * (1 - a * 0.12);
        return on_(far + Math.sin(a) * own, up - Math.cos(a) * own, side);
      };
      for (let k = 0; k < 16; k++) kit.quick.beam(curl(k), curl(k + 1), (0.016 + 0.034 * Math.sin(((k + 1) / 17) * Math.PI)) * much, i % 3 ? PALE : hex("#6f93d6"), 0.6);
    }
  };

  // ---------- Where he can go ----------

  const showWays = ({ w, clock, hero }: Scene): void => {
    for (const { id, from, to, wide } of w.level.leaps ?? []) {
      if ((id && w.off.has(id)) || (w.foes.length > 0 && !id?.startsWith("leap-pocket")) || Math.hypot(from.x - hero.x, from.z - hero.z) > 13) continue;
      const long = Math.hypot(to.x - from.x, to.z - from.z);
      const [ux, uz] = [(to.x - from.x) / long, (to.z - from.z) / long];
      // Three gold angles run towards the edge, and a line shines where he comes down.
      for (let i = 0; i < 3; i++) {
        const run = (clock * 0.8 + i / 3) % 1;
        const [x, z] = [from.x - ux * (1.7 - run * 1.6), from.z - uz * (1.7 - run * 1.6)];
        const glow = 1.7 * Math.sin(run * Math.PI);
        for (const s of [-1, 1]) kit.quick.beam([x, from.y + 0.03, z], [x - ux * 0.32 + uz * s * 0.36, from.y + 0.03, z - uz * 0.32 - ux * s * 0.36], 0.06, GOLD, glow);
      }
      const half = Math.min(wide ?? 1.2, 1.2);
      kit.quick.beam([to.x + uz * half, to.y + 0.03, to.z - ux * half], [to.x - uz * half, to.y + 0.03, to.z + ux * half], 0.05, GOLD, 1 + 0.4 * Math.sin(clock * 4));
    }
  };
  /** Ropes from the far masts tighten while the great roof comes to rest between them, washing and all. */
  const showRopes = ({ w, mover, clock }: Scene): void => {
    const { carries } = roofsOwn(w);
    if (carries === null || w.part !== 7) return;
    const taut = settles((carries - TAUT) / 1.1);
    const c = mover("roof-c");
    const home = CROSSING_LINES[0]![0];
    for (const [n, [far, near_]] of CROSSING_LINES.slice(3).entries()) {
      const end: Vec3 = [near_.x - home.x + c.x + MASTS[0][0], c.y + near_.y - home.y + 2.3, near_.z - home.z + c.z + MASTS[0][1]];
      // Slack, it hangs deep between the houses; then it comes up out of the dark.
      const deep = 0.35 + (1 - taut) * 5.5;
      const on = (t: number): Vec3 => [far.x + (end[0] - far.x) * t, far.y + (end[1] - far.y) * t - deep * 4 * t * (1 - t), far.z + (end[2] - far.z) * t];
      for (let i = 0; i < 10; i++) kit.quick.beam(on(i / 10), on((i + 1) / 10), 0.024, scale(TINT.rope, 0.95));
      const heading = Math.atan2(far.z - end[2], end[0] - far.x);
      for (let i = 0; i < 5; i++) {
        const [x, y, z] = on(0.36 + i * 0.09 + chance(i, 30 + n) * 0.03);
        small[(i * 3 + n * 2 + 1) % small.length]!.put(at(x, y - 0.02, z, heading), { ...still, time: beats.ride, seed: i * 1.7 + n, speed: { ahead: 0.1 + (1 - taut) * 0.3, left: 0 } });
      }
      // One sheet among them is on its way already. It is the first that comes, once he has landed.
      const run = carries - TAUT - 0.6;
      if (n === 0 && run > 0 && w.beats["washing-day"]!.done === null && !w.foes.some(({ who }) => who === "washing") && (w.beats["washing-day"]!.queue.length > 1 || run < 3)) {
        const [x, y, z] = on(0.02 + 0.26 * Math.min(1, ease(run / 2.9)));
        sheets[0]!.put(at(x, y, z, heading), { ...still, time: beats.ride, seed: 3, way: 0.18 + 0.12 * Math.sin(clock * 7), speed: { ahead: 0.35, left: 0 } });
      }
    }
  };

  // ---------- The second turn and the third ----------

  const tools: Tools = {
    kit, yard, crumble, chance, settles, thing: (one, most, dim) => known(thing(one, most, dim)),
    at(x, y, z, heading, pitch, roll, sized) {
      if (sized) size.set(...sized);
      const all = at(x, y, z, heading, pitch, roll);
      size.set(1, 1, 1);
      return all;
    },
  };
  const others = [heightsMoves(tools, east), underMoves(tools, kit.level, tipping)];

  // ---------- The tower that has not turned round yet ----------

  const cistern = createHerd(kit.view, CREATURES.cistern, 1);

  // Pigeons sit on whatever wall is free of him.
  const sitting: Perch[] = [...perches];
  const windy: Perch[] = [];
  for (const [i, [x, y, z]] of ([
    [-6, 0.55, 5.4], [-6, 0.55, 5.9], [6, 0.55, 8.8], [6, 0.55, 9.3], [2.9, 0.55, 12.9], [-6.4, 0.95, 21.2], [-6.4, 0.95, 26.6], [4.4, 0.95, 29.9], [4.9, 0.95, 29.9], [6.4, 0.95, 20.6], [-3.9, 1.45, 37], [-3.9, 1.45, 43.4], [-3.9, 1.45, 43.9],
    [25.1, 2.62, 68.1], [25.6, 2.62, 68.6], [26.5, 2.62, 68], [27, 2.62, 68.5], [26.2, 2.62, 68.9], [24, 3.47, 68.2], [28, 3.47, 68.7], [5.8, 1.45, 50.9], [6.3, 1.45, 50.9], [12.9, 1.45, 40.2], [22.1, 1.95, 51], [29.9, 1.95, 46.2], [29.9, 1.95, 46.7], [31.4, 3.75, 77], [28.9, 3.75, 80.5], [22.2, 3.75, 80.5], [17.3, 3.6, 131.8], [23.4, 6.35, 148.1], [18.5, 6.35, 141], [18.5, 6.35, 141.5], [18.7, 2.05, 40.55], [20.35, 2.05, 38.4],
  ] as Vec3[]).entries()) sitting.push({ at: [x, y, z], heading: chance(i, 1) * 6 });
  for (let i = 0; i < 16; i++) windy.push({ at: i < 10 ? [33.33, LOFT.y + 0.55, 56.7 + i * 1.25 + chance(i, 2) * 0.5] : [19 + (i - 10) * 0.7, LOFT.y + 0.55, i % 2 ? 69.43 : 55.78], heading: Math.PI / 2 + (chance(i, 3) - 0.5) * 2 });
  const birds = createBirds(kit, sitting, windy);

  let last = 0;
  /** Which way the water tower looks before it wakes. */
  let watches = Math.PI;
  return {
    show(scene) {
      const { w, clock, hero, eye, mover } = scene;
      const own = roofsOwn(w);
      if (w.time < last) {
        [falls, opened] = [[], 0];
        Object.assign(drawn, { "rope-front": 0, "rope-back": 0 });
        falling.clear();
        seen.clear();
        for (const one of others) one.forget();
      }
      const step = Math.max(0, w.time - last);
      last = w.time;
      for (const one of things) one.clear();
      for (const herd of [...sheets, ...small, cistern]) herd.clear();

      if (hero.z < 60 && w.part < 3) for (const [i, { id, x, z }] of SHEETS.entries()) {
        const parted = own.sheets[id] ?? 0;
        sheets[i % 3]!.put(at(x, 2.3, z), { ...still, time: scene.dream, seed: i * 2.3, way: ease(parted), reach: hero.x > x ? -1 : 1, speed: { ahead: 0.05, left: 0 } });
      }
      // The washing of the loft knows only the winds of the loft; the second of them blows the other way.
      const aired = own.wind.place === "loft" || own.wind.place === "back";
      const wind = 0.08 + (aired ? own.wind.sign * 0.45 + own.wind.force * 0.62 : 0);
      const turned = own.wind.place === "back" ? -1 : 1;
      beats.gusty += step * flutter(wind);
      swings(w, step);
      for (const [i, one] of hung.entries()) {
        const base = one.on ? mover(one.on) : { x: 0, y: 0, z: 0 };
        const [x, y, z] = [one.at[0] + base.x, one.at[1] + base.y, one.at[2] + base.z];
        if (Math.hypot(x - eye[0], z - eye[2]) > 48 || (one.windy && x > 31.7 && w.off.has("loft-east"))) continue;
        // Where he stands at the edge and the eye beyond the rope, nothing hangs between them.
        if (one.windy && (x - eye[0]) * (x - hero.x) < 0 && Math.abs(z - (eye[2] + hero.z) / 2) < 2.4) continue;
        const gust = one.windy ? wind * turned : one.on ? Math.max(-0.7, Math.min(0.7, swing.x * Math.sin(one.heading) + swing.z * Math.cos(one.heading))) : 0.05;
        one.herd.put(at(x, y, z, one.heading), { ...still, time: one.windy ? beats.gusty : one.on ? beats.ride : scene.dream, seed: i * 1.9, speed: { ahead: gust, left: 0 } });
      }
      showPlanks(scene, step);
      for (const [name, one] of roofThings) {
        const now = mover(name);
        one.put(at(now.x, now.y, now.z, now.turn, 0, 0));
      }
      if (w.part === 7) showGates(scene, step);
      showFloors(scene);
      if (hero.z > 20 && hero.z < 135) showLoft(scene, step);
      for (const one of others) one.show(scene, step);
      for (const [i, [x, y, z, big]] of floats.entries()) {
        if (Math.abs(z - hero.z) > 60) continue;
        size.set(big, big, big);
        chunk.put(at(x, y + 0.35 * Math.sin(clock * 0.5 + i), z, clock * 0.1 + i, 0.3 * Math.sin(clock * 0.23 + i * 2), 0.4 * Math.sin(clock * 0.19 + i)));
      }
      for (const one of falls) {
        one.t += step;
        one.vy -= 9 * step;
        [one.x, one.y, one.z] = [one.x + one.vx * step, one.y + one.vy * step, one.z + one.vz * step];
        size.set(one.big, one.big, one.big);
        chunk.put(at(one.x, one.y, one.z, one.seed + one.t * 3, one.t * 4, one.seed));
      }
      falls = falls.filter(({ y }) => y > SEA);
      size.set(1, 1, 1);
      showWind(scene);
      showWays(scene);
      showRopes(scene);
      if (w.beats.cistern!.begun === null) {
        // From the crane yard on it has seen him, and turns its hatch after him, a little late; as he arrives it looks his way as it always did.
        const [dx, dz] = [hero.x - 13.7, hero.z - 177];
        const wish = w.part >= 10 && w.part < 13 && hero.y > 6 ? Math.atan2(dx, dz) : Math.PI;
        watches += Math.atan2(Math.sin(wish - watches), Math.cos(wish - watches)) * Math.min(1, step * 0.9);
        cistern.put(by({ x: 13.7, y: TOWER.y, z: 177, turn: watches }), { ...still, act: "rise", time: clock });
      }
      for (const one of things) one.show();
      for (const herd of [...sheets, ...small, cistern]) herd.show();
      birds.show(scene);
    },
    draws: ["sack", "brake", "reel", "jet", "bricks", "rim"],
    happen(event, w) {
      if (event.kind !== "own") return;
      if (others.some((one) => one.happen(event))) return true;
      const { what, x, y, z } = event;
      const here = { x, y, z };
      switch (what) {
        case "sheet":
          kit.sound("dodge", here, 0.45, 0.8);
          return true;
        case "plank":
          if (z > 159) {
            kit.sound("boss-creak", here, 1.2, 0.8);
            return true;
          }
          kit.sound("stone", here, 0.9, 0.7);
          kit.sound("stone", here, 0.7, 1.1);
          return true;
        case "plank-off":
          kit.sound("boss-slump", here, 0.8, 1.2);
          return true;
        case "creak":
          kit.sound("boss-creak", here, 1, 0.8);
          return true;
        case "wind-rises":
          kit.sound("sight-in", here, 0.6, 0.55);
          return true;
        case "wind":
          kit.sound("boss-whirl", here, 0.9, 0.6);
          if (roofsOwn(w).wind.place !== "loft") return true;
          // The doors of the loft strain, and feathers come through the cracks.
          kit.sound("boss-creak", { x: 26, y: LOFT.y + 1.3, z: 69.4 }, 1.2, 1.1);
          kit.burst([26, LOFT.y + 1.6, 69.1], 12, hex("#d8dde6"), 2.2, 0.06, 1);
          return true;
        case "blown":
        case "slides-off":
          kit.burst([x, y + 0.5, z], 10, DUST, 3, 0.1);
          kit.sound("fall", here, 1, 1.2);
          return true;
        case "pigeons":
          for (const pace of [0.9, 1.15, 1.4]) kit.sound("dodge", here, 1.2, pace);
          kit.sound("sight-out", here, 1, 0.8);
          kit.shake(0.5);
          kit.burst([26, LOFT.y + 1.6, 69.2], 40, hex("#d8dde6"), 4.5, 0.07, 1.2);
          kit.burst([26, 6.3, 69.2], 30, hex("#d8dde6"), 4.5, 0.07, 1.2);
          return true;
        case "near":
          kit.sound("sight-in", here, 0.5, 1.5);
          return true;
        case "taut":
          kit.sound("boss-creak", here, 1.6, 1.25);
          kit.sound("dodge", here, 1.4, 0.55);
          return true;
        case "casts-off":
        case "docks":
          kit.sound("boss-creak", here, 1.2, 0.6);
          kit.sound("stone", here, 1, 0.5);
          kit.shake(0.6);
          return true;
        case "crack":
          kit.sound("stone", here, 1.1, 0.9);
          kit.burst([x, y + 0.05, z], 8, DUST, 1.6, 0.08);
          return true;
        case "breaks": {
          const wide = z > 160;
          kit.sound("boss-slump", here, 1.6, 0.8);
          kit.sound("stone", here, 1.4, 0.6);
          kit.shake(wide ? 1.4 : 0.8);
          kit.burst([x, y, z], 26, DUST, 3.4, 0.16);
          const along = wide && (x < TOP.x0 || x > TOP.x1);
          crumble(x, y, z, wide ? (along ? 1 : 10) : 2, wide ? (along ? 10 : 1) : 2, wide ? 18 : 8);
          return true;
        }
        case "mends":
          kit.sound("boss-up", here, 0.5, 1.3);
          return true;
        case "groans":
          kit.sound("boss-creak", here, 2.4, 0.38);
          kit.sound("boss-rise", here, 1.2, 0.4);
          kit.shake(0.7);
          return true;
        case "leans":
          kit.sound("boss-slump", here, 2.4, 0.5);
          kit.sound("boss-creak", here, 2, 0.45);
          kit.sound("stone", here, 1.6, 0.45);
          kit.shake(1.6);
          for (let i = 0; i < 10; i++) kit.burst([TOP.x0 + 1 + i * 2, y, TOP.z0 + 0.4], 4, DUST, 2.4, 0.12);
          return true;
        case "settles":
          kit.sound("boss-land", here, 1.8, 0.45);
          kit.shake(1.2);
          crumble(x, y - 1.2, z, 10, 0.4, 14);
          return true;
        case "shakes-off":
          kit.burst([x, y + 0.6, z], 14, DUST, 3.2, 0.1);
          return true;
        case "tips":
          kit.sound("boss-creak", here, 1.3, 0.55);
          return true;
        default:
          return;
      }
    },
  };
}
