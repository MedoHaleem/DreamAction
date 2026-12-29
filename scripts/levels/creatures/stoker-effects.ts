import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { hasPiece } from "../../../src/levels/boss";
import { doorAt, draftOf, flameOf, REACH, rushedBy, type StokerOwn, sweepAt, TIMES, twistAt, type Valve, VALVES } from "../../../src/levels/foes/stoker";
import { UNCOUPLED_REACH, UNCOUPLED_TIMES } from "../../../src/levels/foes/stoker-second";
import { footing } from "../../../src/levels/ground";
import { doingOf } from "../../../src/levels/meet";
import { ahead, type Foe, type World, type Zone } from "../../../src/levels/world";
import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, Rig, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { ACTS, BLOWS, knocksAt, LIT, pose, STAMPS, WALK, wornAt } from "./stoker-acts";
import { BONES, COALS, J } from "./stoker-body";
import { bursts, burns, fireOf, lot, spread } from "./stoker-fire";
import { iron, lump, plain } from "./stoker-forge";
import { createEngine, DIES } from "./stoker-second-effects";

/**
 * The Stoker's fire, coals, steam and smoke, its marks on the floor and its sounds. Ember where it hurts; steam is pale, so its outline stays red.
 * Whatever burns or blows is `three.quarks` (`stoker-fire.ts`); boxes only draw the edges of a danger and what stays on the floor.
 */

const [EMBER, HOT, SOOT, DUST, CRACK, FURROW] = ["#ff4a22", "#ff6a30", "#20223a", "#aab2cc", "#1b1a2c", "#34345e"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const dice = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Into how many lanes the backdraft is cut, for what stands in its way. */
const LANES = 9;
/** Which way a crack goes. */
const crackAt = (i: number, seed: number): number => (i / 8) * Math.PI * 2 + dice(i, seed) * 0.5;
/** Eight cracks round a blow, and how much of each has ground under it, 0 to 1. One that would run out over an edge ends before it. */
function cracks(w: World, at: { x: number; y: number; z: number }, r: number): Pick<Scar, "r" | "seed" | "holds"> {
  const seed = Math.random() * 99;
  const holds = Array.from({ length: 8 }, (_, i) => {
    const far = [1, 0.75, 0.5, 0.3].find((k) => [k, k * 0.6].every((part) => footing(w, { x: at.x + Math.sin(crackAt(i, seed)) * r * 1.2 * part, y: at.y, z: at.z + Math.cos(crackAt(i, seed)) * r * 1.2 * part }, 0.6)));
    return far ?? 0;
  });
  return { r, seed, holds };
}
const i5 = (): number => Math.floor(Math.random() * 5);

function coalMesh(): PaintMesh {
  const mesh = new PaintMesh();
  lump(mesh, [0, 0, 0], 0.24, 80, iron({ light: -0.36, rust: 0 }), { mesh, coat: (at, facing) => ({ ...plain("#ff4a22")(at, facing), glow: 1.6 }), share: 0.6 });
  return mesh;
}

/** Marks know the second of the dream they began in, so that they are the same however often pictures come. */
interface Scar { x: number; y: number; z: number; born: number; r: number; seed: number; holds: readonly number[] }
/** Where the plough went, from one place to another; and where the fire touched the floor. */
interface Furrow { foe: number; from: V3; to: V3; heading: number; born: number; seed: number; }
interface Scorch { at: V3; turn: number; born: number }
interface Dying { id: number; form: number; phase: number; x: number; y: number; z: number; heading: number; born: number; t: number }
/** What it was at in the last picture, so that a sound comes once. */
interface Last { act: string; t: number; form: number; phase: number; steps: number; idle: number }

export const effects: Effects = (kit) => {
  const { quick } = kit;
  const coals = kit.thing(coalMesh(), 16);
  const fire = fireOf(kit);
  const { flame, jet, core, spark, steam, smoke } = fire;
  const engine = createEngine(kit, fire);
  const rig = new Rig(BONES);
  const [place, turn, spin, size, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  let scars: Scar[] = [];
  let furrows: Furrow[] = [];
  let scorched: Scorch[] = [];
  let dying: Dying[] = [];
  /** The world whose floors its fire lies on. */
  let stands: World | null = null;
  /** Valves shot off: their pipes blow off steam for as long as its doors stand open. */
  let vents: { foe: number; side: 1 | -1; born: number }[] = [];
  const before = new Map<number, Last>();
  let second = 0;
  /** Seconds since the last picture, and where the stream of fire ended in it. */
  let since = 0;
  let ended: V3 | null = null;

  const puff = (at: V3, speed: V3, own: { lasts: number; size: number; grows: number; smoke: boolean }): void =>
    (own.smoke ? smoke : steam).add(at, speed, own.lasts, (own.size + own.grows) * 2.1, Math.random() * 6);

  // ---------- Marks on the floor ----------

  /** Marks lie only where there is a floor: beyond the sides of a narrow place nothing burns in the air. */
  const holds = (x: number, y: number, z: number): boolean => stands === null || footing(stands, { x, y, z }, 0.6) !== null;
  const hoop = (at: V3, r: number, wide: number, color: Rgb, glow: number, count: number, from = 0, to = Math.PI * 2): void => {
    const each = (to - from) / count;
    for (let i = 0; i < count; i++) {
      const a = from + (i + 0.5) * each;
      if (holds(at[0] + Math.sin(a) * r, at[1], at[2] + Math.cos(a) * r)) quick.hoop(at, r, wide, color, glow, 1, a - each / 2, a + each / 2);
    }
  };
  const line = (from: V3, to: V3, wide: number, color: Rgb, glow: number): void => {
    if (holds(...from) && holds(...to)) return quick.beam(from, to, wide, color, glow);
    const n = Math.max(2, Math.ceil(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.5));
    const at = (k: number): V3 => [lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k)];
    for (let i = 0; i < n; i++) if (holds(...at((i + 0.5) / n))) quick.beam(at(i / n), at((i + 1) / n), wide, color, glow);
  };
  const nearOf = (zone: Zone): number => Math.min(1, zone.t / Math.max(0.01, zone.warn));
  const shine = (near: number, clock: number): number => 0.8 + near * 1.1 + (near > 0.75 ? 0.4 * Math.sin(clock * 45) : 0);
  const round = (zone: Zone, clock: number): void => {
    const near = nearOf(zone);
    const r = zone.r!;
    hoop([zone.x, zone.y + 0.03, zone.z], r, 0.1, EMBER, shine(near, clock), Math.ceil(r * 14));
    hoop([zone.x, zone.y + 0.03, zone.z], r * near, 0.07, HOT, shine(near, clock) * 0.8, Math.ceil(r * 10));
  };
  /** A place on a turned box: `x` to its left, `z` ahead. */
  const inBox = (zone: Zone, x: number, z: number, up = 0.03): V3 => {
    const [c, s] = [Math.cos(zone.turn!), Math.sin(zone.turn!)];
    return [zone.x + x * c + z * s, zone.y + up, zone.z - x * s + z * c];
  };
  const box = (zone: Zone, glow: number): void => {
    const [w, d] = [zone.hw!, zone.hd!];
    for (const side of [-1, 1]) {
      line(inBox(zone, side * w, -d), inBox(zone, side * w, d), 0.09, EMBER, glow);
      line(inBox(zone, -w, side * d), inBox(zone, w, side * d), 0.09, EMBER, glow);
    }
  };
  const lane = (zone: Zone, clock: number): void => {
    const near = Math.min(1, zone.t / (TIMES.rush.goes - TIMES.rush.locks));
    box(zone, shine(near, clock));
    const [w, d] = [zone.hw!, zone.hd!];
    // Chevrons run ahead of it, and a bar fills the lane until it starts.
    for (let i = 0; i < 6; i++) {
      const z = -d + ((i / 6 + zone.t * 0.55) % 1) * d * 2;
      for (const side of [-1, 1]) line(inBox(zone, side * w * 0.8, Math.max(-d, z - 0.7)), inBox(zone, 0, z), 0.07, HOT, 0.4 + near);
    }
    if (near < 1) line(inBox(zone, -w, -d + 2 * d * near), inBox(zone, w, -d + 2 * d * near), 0.13, HOT, 1.6);
  };
  const scald = (zone: Zone, clock: number): void => {
    const near = nearOf(zone);
    box(zone, zone.t < zone.warn ? shine(near, clock) : 1.5);
    if (zone.t >= zone.warn) return;
    // It fills from the boiler outwards; which side that is, the place of the other one tells.
    for (const side of [-1, 1]) line(inBox(zone, side * zone.hw! * near, -zone.hd!), inBox(zone, side * zone.hw! * near, zone.hd!), 0.07, HOT, 0.5 + near);
  };
  const ember = (zone: Zone, clock: number): void => {
    if (zone.t < zone.warn) return round(zone, clock);
    const on = zone.t - zone.warn;
    const left = smooth(0, 0.15, on) * (1 - smooth(zone.lasts - 0.7, zone.lasts, on));
    hoop([zone.x, zone.y + 0.02, zone.z], zone.r!, 0.09, EMBER, 0.9 * left, 12);
    if (left < 0.03) return;
    core.add([zone.x, zone.y + 0.15, zone.z], [0, 0.2, 0], 0.2, zone.r! * 1.7 * left, 0, 0.3);
    for (let i = 0; i < 7; i++) {
      const [a, far] = [dice(i, zone.id) * 6.28, i === 0 ? 0 : zone.r! * (0.25 + 0.55 * dice(zone.id, i))];
      burns(fire, [zone.x + Math.sin(a) * far, zone.y, zone.z + Math.cos(a) * far], (1.05 - 0.5 * (far / zone.r!)) * left, 0.5, since);
    }
  };
  /** The blow runs outwards through the ground: a wall of short flames, low enough to leap over. */
  const wave = (zone: Zone): void => {
    const r = (zone.r! + zone.inner!) / 2;
    const left = 1 - smooth(zone.lasts - 0.3, zone.lasts, zone.t - zone.warn);
    hoop([zone.x, zone.y + 0.04, zone.z], zone.r!, 0.12, EMBER, 1.7 * left, 34);
    hoop([zone.x, zone.y + 0.03, zone.z], zone.inner!, 0.07, HOT, 1.1 * left, 26);
    if (left < 0.03) return;
    // The flames run with it. None goes on for longer than it hurts, and none runs out over an edge.
    const fast = zone.grows ?? 0;
    const more = zone.warn + zone.lasts - zone.t;
    for (let i = lot(90 + r * 95, since); i > 0; i--) {
      const [a, out, size] = [Math.random() * Math.PI * 2, lerp(zone.inner!, zone.r!, Math.random()), (0.75 + 0.5 * Math.random()) * (0.4 + 0.6 * left)];
      const lasts = Math.min(more + 0.05, 0.16 + Math.random() * 0.14);
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const at: V3 = [zone.x + s * out, zone.y + size * 0.36, zone.z + c * out];
      if (!holds(at[0], zone.y, at[2])) continue;
      const runs = holds(at[0] + s * fast * lasts, zone.y, at[2] + c * fast * lasts) ? fast : 0;
      flame.add(at, [s * runs, 0.8 + Math.random() * 0.8, c * runs], lasts, size, spread(0.3));
      if (i % 4 === 0) spark.add(at, [s * (runs * 0.7 + 1), 2 + Math.random() * 2.4, c * (runs * 0.7 + 1)], 0.3 + Math.random() * 0.25, 0.08);
      if (i % 6 === 0) core.add(at, [s * runs, 0, c * runs], lasts, 0.9, 0, 0.45);
    }
  };

  // ---------- The body ----------

  /** Where the parts of it that smoke, burn and cut are now. */
  const placesOf = (foe: Pick<Foe, "x" | "y" | "z" | "heading">, act: string, t: number, dream: number, id: number, phase: number, moved: Pick<Foe, "way" | "pace">): Record<"chimney" | "mouth" | "valveL" | "valveR" | "edge" | "fist" | "load" | "crack", V3> & { box: V3[] } => {
    rig.reset();
    pose(rig, act, t, { act, t, time: dream, seed: id, phase, way: moved.way, speed: moved.pace });
    const world = (bone: string, at: Vec3): V3 => {
      const [x, y, z] = rig.point(bone, at);
      const p = ahead(foe, z, x, y);
      return [p.x, p.y, p.z];
    };
    return {
      chimney: world("stack", [0, 3.42, -0.06]), mouth: world("belly", [0, 1.5, 0.95]), valveL: world("belly", [0.9, 1.5, 0.29]), valveR: world("belly", [-0.9, 1.5, 0.29]),
      edge: world("shovel", [J.handR[0], 0.02, J.handR[2]]), fist: world("handL", [1.32, 0.05, 0]), load: world("coal2", COALS[2]!), crack: world("belly", [0.64, 1.62, 0.44]),
      box: ([[-0.36, 3.02, -0.4], [0.02, 3.06, -0.34], [0.38, 3.02, -0.46], [-0.2, 3.04, -0.86], [0.24, 3.04, -0.9]] as const).map((at) => world("box", at)),
    };
  };
  /** The second form tears open, comes down, and goes out. */
  const engineDies = (one: Dying, was: number, dream: number, dt: number): void => {
    const now = (sec: number): boolean => was < sec && one.t >= sec;
    engine.dies(one, one.id, one.t, now, dream, dt);
    if (now(DIES.tears)) {
      sound("phone-blast", one, 2, 0.7);
      sound("boss-land", one, 1.6, 0.6);
      sound("boss-snap", one, 1.8, 0.6);
      kit.shake(2);
    }
    if (now(1.95)) sound("boss-creak", one, 1.2, 0.5);
    if (now(DIES.falls)) {
      sound("pursuer-slam", one, 1.6, 0.6);
      kit.burst([one.x, one.y + 0.1, one.z], 14, DUST, 4, 0.1);
      kit.shake(0.9);
    }
    if (now(DIES.out)) {
      sound("fizzle", one, 1.6, 0.6);
      sound("boss-slump", one, 1.4, 0.8);
    }
  };
  const sound = (name: string, foe: { x: number; y?: number; z: number }, loud: number, pace: number): void => kit.sound(name, { x: foe.x, y: foe.y ?? 0, z: foe.z }, loud, pace);
  const spout = (at: V3, heading: number, side: number, much: number): void => {
    // Out to the side in a cone, and up at its end.
    const out = [Math.cos(heading) * side, -Math.sin(heading) * side] as const;
    const fast = (5 + Math.random() * 17) * much;
    const along = spread(0.9);
    puff(at, [out[0] * fast + Math.sin(heading) * along, spread(0.8) - 0.5, out[1] * fast + Math.cos(heading) * along], { lasts: 0.45 + Math.random() * 0.35, size: 0.1, grows: 0.5, smoke: false });
  };

  const body = (foe: Foe<StokerOwn>, w: World, dream: number, clock: number, dt: number): void => {
    const { act, t: at } = doingOf(foe, w);
    const t = at ?? dream;
    const old = before.get(foe.id);
    const from = old?.act === act && old.t <= t ? old.t : 0;
    const now = (sec: number): boolean => at !== undefined && from < sec && t >= sec;
    if (foe.own.form === 1) {
      const rolling = act === "uncoupled-walk" || (act === "railCharge" && t > UNCOUPLED_TIMES.railCharge.goes && t < UNCOUPLED_TIMES.railCharge.sticks);
      const steps = rolling ? Math.floor(foe.way / 1.1) : (old?.steps ?? 0);
      if (old && old.act === act && steps !== old.steps && rolling) {
        const fast = act === "railCharge";
        sound("pursuer-step", foe, fast ? 1.85 : 1.2, fast ? 0.92 : 0.72);
        kit.burst([foe.x + spread(0.55), foe.y + 0.11, foe.z + spread(0.55)], fast ? 6 : 3, fast ? HOT : DUST, fast ? 4.2 : 2.1, 0.07);
        kit.shake(fast ? 0.42 : 0.16);
      }
      engine.show(foe, act, t, now, dream, dt);
      before.set(foe.id, { act, t, form: 1, phase: foe.own.phase, steps, idle: 0 });
      return;
    }
    const p = placesOf(foe, act, t, dream, foe.id, foe.own.phase, foe);
    const kind = act.replace(/-.*/, "");
    const floor = foe.y + 0.03;
    const onFloor = (angle: number, r: number): V3 => [foe.x + Math.sin(foe.heading + angle) * r, floor, foe.z + Math.cos(foe.heading + angle) * r];

    // Smoke, thicker when the fire is up.
    const cold = act === "rise" && t < LIT;
    const worn = wornAt(act, t, foe.own);
    const busy = (1 + 0.5 * worn) * (kind === "blaze" || kind === "steam" || kind === "rush" || act === "stagger" || kind === "boils" ? 2.2 : 1);
    if (!cold && Math.random() < dt * 6 * busy) puff(p.chimney, [spread(0.25), 1.2 + Math.random() * 0.6 * busy, spread(0.25)], { lasts: 1.5, size: 0.13, grows: 0.36, smoke: true });
    if (!cold && Math.random() < dt * 3 * busy) kit.burst(p.chimney, 1, HOT, 1.4, 0.05, 1);
    // What its marks have opened: steam hisses out of the cracks, and in the end its coal is on fire, and the chimney too.
    if (worn > 0.5 && Math.random() < dt * 3 * worn) puff(p.crack, [Math.sin(foe.heading + 0.95) * 3 + spread(0.4), 0.3, Math.cos(foe.heading + 0.95) * 3 + spread(0.4)], { lasts: 0.5, size: 0.05, grows: 0.22, smoke: false });
    if (worn > 1) {
      const high = smooth(1, 2, worn);
      p.box.forEach((at, i) => burns(fire, at, (0.6 + 0.35 * dice(i, 4)) * high, 0.4, dt));
      burns(fire, p.chimney, 0.7 * high, 0.25, dt);
      if (Math.random() < dt * 5) kit.burst(p.box[i5()]!, 1, HOT, 1.8, 0.06, 1);
    }
    const drags = worn > 1.5 && (act === "walk" || act === "idle") && foe.pace.ahead > 0.4;
    if (drags && Math.random() < dt * 34) kit.burst([p.edge[0], floor, p.edge[2]], 1, HOT, 2.4, 0.05);

    // Its weight: each foot that comes down.
    const running = act === "rush" && t > TIMES.rush.goes && t < TIMES.rush.sticks;
    const stamping = act === "steam" && t < TIMES.steam.stands && foe.pace.ahead > 1;
    const heavy = running || stamping;
    const steps = running ? Math.floor((rushedBy(t) + 1) / 1.25) : stamping ? Math.floor(foe.way / 1.15) : act === "walk" ? Math.floor(foe.way / (WALK.stride / 2) + foe.id * 0.74) : (old?.steps ?? 0);
    if (old && old.act === act && steps !== old.steps && (heavy || act === "walk")) {
      if (drags && steps % 2) sound("slash", foe, 0.45, 0.4);
      sound("pursuer-step", foe, heavy ? 1.7 : 1.15 + 0.15 * worn, running ? 0.8 : stamping ? 0.7 : 0.62);
      kit.burst([foe.x + spread(0.5), foe.y + 0.08, foe.z + spread(0.5)], heavy ? 5 : 3, DUST, heavy ? 3 : 1.6, 0.09);
      kit.shake(heavy ? 0.35 : 0.16 + 0.04 * worn);
    }

    for (const { foe: whose, side, born } of vents) {
      const much = whose === foe.id ? 1 - smooth(TIMES.vents - 1, TIMES.vents, dream - born) : 0;
      for (let i = 0; i < 3; i++) if (Math.random() < dt * 40 * much) spout(side > 0 ? p.valveL : p.valveR, foe.heading + twistAt(act, t), side, 0.35 + 0.5 * much);
    }

    let idle = 0;
    switch (kind) {
      case "idle":
        idle = knocksAt(dream, foe.id);
        if (old?.act === act && idle > old.idle) sound("stone", foe, 0.6, 0.8);
        break;
      case "rise": {
        const mound = (count: number, fast: number): void => kit.burst([foe.x + spread(0.5), foe.y + 0.12, foe.z + spread(0.5)], count, SOOT, fast, 0.2);
        if (now(0.02)) sound("stone", foe, 1.6, 0.45);
        if (t < 1.36 && Math.random() < dt * 40) kit.burst([foe.x + spread(1), foe.y + 0.1, foe.z + spread(1)], 3, Math.random() < 0.7 ? SOOT : DUST, 4, 0.14);
        // The chimney coughs itself free.
        if (now(0.26)) {
          sound("fizzle", foe, 1.3, 0.6);
          for (let i = 0; i < 8; i++) puff(p.chimney, [spread(1.4), 2 + spread(1), spread(1.4)], { lasts: 1.1, size: 0.12, grows: 0.5, smoke: true });
          kit.burst(p.chimney, 10, SOOT, 4, 0.1, 6);
        }
        if (now(0.44)) {
          sound("stone", foe, 1.8, 0.7);
          mound(16, 6);
        }
        if (now(0.62)) {
          sound("pursuer-slam", foe, 1.3, 0.85);
          kit.burst(p.fist, 14, DUST, 4.5, 0.12);
          kit.shake(0.6);
        }
        if (now(0.72) || now(1.06)) {
          sound("boss-creak", foe, 1.4, t < 1 ? 0.6 : 0.5);
          mound(14, 5);
        }
        if (now(1.42)) {
          sound("pursuer-step", foe, 2, 0.55);
          kit.burst([foe.x, foe.y + 0.1, foe.z], 18, DUST, 5, 0.12);
          kit.shake(0.8);
        }
        if (now(LIT)) {
          sound("boss-rise", foe, 1.8, 0.7);
          kit.burst(p.chimney, 14, HOT, 4, 0.08, 4);
        }
        if (now(STAMPS)) {
          sound("pursuer-slam", foe, 2, 0.7);
          sound("boss-land", foe, 1.4, 0.8);
          sound("pursuer-charge", foe, 1.6, 0.55);
          kit.burst(p.edge, 16, DUST, 5, 0.12);
          kit.burst(p.mouth, 22, HOT, 6, 0.1);
          kit.burst(p.chimney, 18, HOT, 6, 0.09, 3);
          kit.shake(1.2);
        }
        if (t > STAMPS && t < STAMPS + 0.4 && Math.random() < dt * 60) for (const side of [1, -1]) spout(side > 0 ? p.valveL : p.valveR, foe.heading, side, 0.55);
        break;
      }
      case "boils":
      case "breaks": {
        const { bursts } = TIMES.boils;
        if (t < bursts || kind === "breaks") {
          for (const side of [1, -1]) if (Math.random() < dt * 36 * Math.min(1.5, t + 0.3)) spout(side > 0 ? p.valveL : p.valveR, foe.heading, side, 0.45 * Math.min(1.4, t + 0.2));
          if (Math.random() < dt * 30) kit.burst([foe.x + spread(0.8), floor, foe.z + spread(0.8)], 1, DUST, 1.6, 0.07);
        }
        if (now(0.3)) sound("windup", foe, 1.4, 0.6);
        if (now(bursts)) {
          sound("boss-snap", foe, 2, 0.7);
          sound("phone-blast", foe, 1.6, 0.8);
          kit.burst(p.crack, 16, HOT, 6, 0.1);
          kit.burst(p.mouth, 14, HOT, 5, 0.1);
          kit.burst(p.chimney, 26, HOT, 7, 0.1, 3);
          kit.burst(p.load, 12, SOOT, 6, 0.16);
          kit.shake(1.5);
          for (let i = 0; i < 18; i++) {
            const [a, up] = [(i / 18) * Math.PI * 2, 1.2 + Math.random() * 1.6];
            puff([foe.x + Math.sin(a) * 0.8, foe.y + up, foe.z + Math.cos(a) * 0.8], [Math.sin(a) * 8, 1.5 + spread(1), Math.cos(a) * 8], { lasts: 0.6 + Math.random() * 0.4, size: 0.12, grows: 0.42, smoke: i % 3 === 0 });
          }
        }
        if (now(bursts + 0.16)) sound("boss-rise", foe, 1.7, 0.8 - 0.12 * worn);
        if (now(1.48)) {
          sound("pursuer-step", foe, 1.6, 0.6);
          kit.shake(0.5);
        }
        break;
      }
      case "stagger":
        if (now(0.08)) {
          sound("boss-land", foe, 1.6, 0.65);
          kit.burst(p.mouth, 18, HOT, 5, 0.1);
        }
        // The knee, then the fist; and once more when its arm gives way.
        if (now(0.5)) sound("pursuer-step", foe, 1.5, 0.6);
        if (now(0.68) || now(2.22)) {
          const first = t < 1;
          sound("pursuer-slam", foe, first ? 1.6 : 1, first ? 0.8 : 1);
          kit.burst(p.fist, first ? 16 : 8, DUST, 4, 0.12);
          kit.burst(p.load, first ? 9 : 3, HOT, 3.5, 0.09, 4);
          kit.shake(first ? 0.9 : 0.45);
        }
        if (now(1.72)) sound("boss-creak", foe, 1.2, 0.6);
        if (t < 2.4 && Math.random() < dt * 9) puff(p.mouth, [spread(0.3), 1.1, spread(0.3)], { lasts: 1, size: 0.12, grows: 0.4, smoke: true });
        break;
      case "shovel": {
        const { sweep, ends } = TIMES.shovel;
        const [a, b] = REACH.sweep;
        if (t < sweep) {
          // The whole sweep on the floor, filling the way that the blade will go.
          const near = t / sweep;
          const glow = shine(near, clock);
          quick.hoop([foe.x, floor, foe.z], REACH.shovel, 0.1, EMBER, glow, 26, foe.heading + a, foe.heading + b);
          for (const edge of [a, b]) quick.beam(onFloor(edge, 0.9), onFloor(edge, REACH.shovel), 0.08, EMBER, glow);
          quick.hoop([foe.x, floor, foe.z], REACH.shovel * 0.72, 0.09, HOT, glow * 0.9, 20, foe.heading + a, foe.heading + a + (b - a) * near);
          quick.beam(onFloor(a + (b - a) * near, 0.9), onFloor(a + (b - a) * near, REACH.shovel), 0.06, HOT, glow * 0.8);
        } else if (t < ends + 0.1) {
          // What the blade leaves in the air.
          const [head, tail] = [sweepAt(t), sweepAt(t - Math.max(dt, 1 / 60))];
          const goes = Math.sign(head - tail);
          for (let i = lot(120 * (1 - smooth(ends, ends + 0.1, t)), dt) + Math.ceil(Math.abs(head - tail) * 34); i > 0; i--) {
            const angle = foe.heading + tail + (head - tail) * Math.random();
            const r = REACH.shovel - 0.15 - 1.2 * Math.random() ** 1.6;
            const at: V3 = [foe.x + Math.sin(angle) * r, p.edge[1] + 0.25 + spread(0.2), foe.z + Math.cos(angle) * r];
            const along = [Math.cos(angle) * goes, -Math.sin(angle) * goes] as const;
            jet.add(at, [along[0] * 3, 0.4, along[1] * 3], 0.14 + Math.random() * 0.14, 0.35 + Math.random() * 0.3);
            if (i % 2) spark.add(at, [along[0] * (5 + Math.random() * 5), 1 + spread(1.4), along[1] * (5 + Math.random() * 5)], 0.25 + Math.random() * 0.3, 0.08);
          }
          if (Math.random() < 0.8) kit.burst(p.edge, 2, HOT, 3, 0.06);
        }
        if (now(1.86)) {
          sound("stone", foe, 1.7, 0.55);
          kit.burst(p.edge, 14, DUST, 3.5, 0.1);
          kit.burst(p.edge, 6, HOT, 4, 0.06);
          kit.shake(0.4);
        }
        // It drags it home over the floor.
        if (now(2.6)) sound("slash", foe, 0.8, 0.45);
        if (t > 2.56 && t < 2.9 && Math.random() < dt * 45) kit.burst([p.edge[0], floor, p.edge[2]], 1, HOT, 2.4, 0.05);
        break;
      }
      case "coals":
        if (now(0.5)) sound("fall", foe, 0.8, 1.3);
        if (now(0.8)) sound("stone", foe, 1.3, 1.1);
        if (t > 0.5 && t < TIMES.coals.throws && Math.random() < dt * 18) kit.burst(p.load, 1, HOT, 1.4, 0.06);
        break;
      case "slam":
        if (now(1.0)) sound("slash", foe, 1.4, 0.5);
        break;
      case "rush": {
        const { goes, sticks, free } = TIMES.rush;
        if (now(0.62) || now(0.76)) {
          sound("stone", foe, 0.9, 0.9);
          kit.burst(onFloor(Math.PI, 0.7), 6, DUST, 3, 0.09);
        }
        if (now(goes)) sound("pursuer-charge", foe, 1.8, 0.75);
        if (t > goes && t < sticks) {
          kit.burst(p.edge, 2, Math.random() < 0.6 ? HOT : DUST, 4.5, 0.08);
          const mine = furrows.find((one) => one.foe === foe.id && second - one.born < 2);
          const nose = ahead(foe, REACH.rush.front + 0.3);
          if (mine) mine.to = [nose.x, foe.y, nose.z];
          else furrows = [...furrows.slice(-2), { foe: foe.id, from: [nose.x, foe.y, nose.z], to: [nose.x, foe.y, nose.z], heading: foe.heading, born: second, seed: Math.random() * 9 }];
          if (Math.random() < dt * 30) for (const side of [1, -1]) puff(side > 0 ? p.valveL : p.valveR, [spread(0.6), 0.8, spread(0.6)], { lasts: 0.6, size: 0.1, grows: 0.35, smoke: false });
        }
        if (now(2.7) || now(3.24) || now(3.95)) {
          sound("boss-creak", foe, 1.3, 0.8);
          kit.burst(p.edge, 5, DUST, 2, 0.08);
        }
        if (now(free)) {
          sound("boss-snap", foe, 1.6, 0.8);
          kit.burst(p.edge, 16, DUST, 5, 0.12);
        }
        break;
      }
      case "steam": {
        const { blasts, ends } = TIMES.steam;
        const much = t < blasts ? 0.25 * smooth(0.4, blasts, t) : 1 - smooth(ends - 0.25, ends + 0.15, t);
        const sides = Object.entries(VALVES).filter(([valve]) => hasPiece(foe, valve)).map(([, side]) => side);
        for (const side of sides) {
          const valve = side > 0 ? p.valveL : p.valveR;
          if (t > blasts) {
            if (much > 0.03) scalds(foe, side, smooth(blasts - 0.02, blasts + 0.07, t), much, dt);
          } else if (Math.random() < dt * 60 * much) spout(valve, foe.heading, side, much);
        }
        // What is left of it lets go of the ground and rises: the place is safe again.
        if (now(ends)) for (const side of sides) for (let i = 0; i < 12; i++) {
          const from = ahead(foe, REACH.steam.ahead + spread(REACH.steam.half * 0.8), side * (REACH.steam.from + REACH.steam.long * ((i + 0.5) / 12)), 0.4 + Math.random() * 1.3);
          puff([from.x, from.y, from.z], [spread(0.5), 0.4, spread(0.5)], { lasts: 0.8 + Math.random() * 0.4, size: 0.34, grows: 0.34, smoke: false });
        }
        if (now(ends)) sound("fizzle", foe, 1.2, 0.7);
        if (now(0.95)) sound("windup", foe, 1.2, 0.8);
        if (now(blasts + 0.5)) sound("wave", foe, 1, 1.2);
        break;
      }
      case "backdraft": {
        const { locks, blasts, ends } = TIMES.backdraft;
        const { from, half } = REACH.backdraft;
        const at = (left: number, forth: number, up = 0.03): V3 => {
          const one = ahead(foe, forth, left, up);
          return [one.x, one.y, one.z];
        };
        // Lane by lane, each as far as it comes: what stands in it leaves its shadow free, and that is the place to be.
        const lanes = Array.from({ length: LANES }, (_, i) => {
          const left = half * ((2 * (i + 0.5)) / LANES - 1);
          return { left, far: draftOf(w, foe, left) };
        });
        const wide = half / LANES;
        if (t < blasts) {
          const near = smooth(0, blasts, t);
          const glow = shine(near, clock);
          for (const side of [-1, 1]) line(at(side * half, from), at(side * half, lanes[side < 0 ? 0 : LANES - 1]!.far), 0.1, EMBER, glow);
          lanes.forEach(({ left, far }, i) => {
            line(at(left - wide, far), at(left + wide, far), 0.1, EMBER, glow);
            const next = lanes[i + 1];
            if (next && Math.abs(next.far - far) > 0.4) line(at(left + wide, Math.min(far, next.far)), at(left + wide, Math.max(far, next.far)), 0.09, EMBER, glow);
            // Bars run in to its belly, as the wind does.
            for (let r = 0; r < 9; r++) {
              const forth = far - ((r * 2 + t * 7) % 18) + Math.abs(left) * 0.5;
              if (forth > from && forth < far) line(at(left - wide, forth - (left < 0 ? -wide : wide) * 0.5), at(left + wide, forth + (left < 0 ? -wide : wide) * 0.5), 0.06, HOT, 0.35 + near);
            }
          });
          if (t > locks) for (let i = 0; i < 3; i++) if (Math.random() < dt * 45) {
            const start = at(spread(half * 1.6), 3 + Math.random() * 4, 0.3 + Math.random() * 2);
            puff(start, [(p.mouth[0] - start[0]) * 5, (p.mouth[1] - start[1]) * 5, (p.mouth[2] - start[2]) * 5], { lasts: 0.5, size: 0.08, grows: 0.05, smoke: false });
          }
        } else if (t < ends + 0.25) {
          const [out, left] = [smooth(blasts - 0.04, blasts + 0.16, t), 1 - smooth(ends - 0.05, ends + 0.25, t)];
          const [sx, cz] = [Math.sin(foe.heading), Math.cos(foe.heading)];
          lanes.forEach((lane) => {
            // Each tongue starts somewhere on its lane and dies where the lane ends: behind a heap of coal nothing burns.
            const long = (lane.far - from) * out;
            for (let n = lot((22 + long * 8) * left, dt); n > 0; n--) {
              const off = long * Math.random();
              const [forth, fast] = [from + off, 13 + Math.random() * 5];
              const spreads = Math.min(1, 0.25 + forth / 5);
              const size = Math.min(1.15, 0.5 + forth * 0.13) * (0.75 + Math.random() * 0.5);
              const tongue = at(lane.left * spreads + spread(wide * 0.6), forth, lerp(1.35, 0.35 + 1.3 * Math.random(), spreads));
              const lasts = Math.min(0.2 + Math.random() * 0.16, Math.max(0.05, (long - off - size * 0.3) / fast));
              jet.add(tongue, [sx * fast, 0.2, cz * fast], lasts, size, Math.random() * 6);
              if (n % 3 === 0) core.add(tongue, [sx * fast, 0, cz * fast], lasts, size * 1.2, 0, 0.6);
              if (n % 3 === 1) spark.add(tongue, [sx * fast * 1.2, 1 + spread(1.5), cz * fast * 1.2], lasts, 0.11);
            }
            // It breaks on what stops it.
            if (out > 0.9 && t < ends && Math.random() < dt * 40) kit.burst(at(lane.left, lane.far - 0.1, 0.4 + Math.random()), 2, HOT, 4, 0.09, 2);
            for (const side of [-1, 1]) if (Math.abs(lane.left) > half - wide * 1.5 && Math.sign(lane.left) === side) line(at(side * half, from), at(side * half, lane.far), 0.1, EMBER, 1.6 * left);
          });
        }
        if (now(locks)) sound("windup", foe, 1.5, 0.45);
        if (now(ends + 0.25)) {
          sound("boss-slump", foe, 1.3, 0.8);
          for (let i = 0; i < 9; i++) puff(p.mouth, [Math.sin(foe.heading) * 2 + spread(0.8), 0.7 + spread(0.4), Math.cos(foe.heading) * 2 + spread(0.8)], { lasts: 1.2, size: 0.17, grows: 0.55, smoke: true });
        }
        break;
      }
      case "blaze": {
        const { burns: lights, ends } = TIMES.blaze;
        const [side, half] = [act === "blaze-left" ? 1 : -1, REACH.blaze.half];
        if (t < lights) {
          const near = t / lights;
          const glow = shine(near, clock);
          for (const edge of [-half, half]) line(onFloor(edge, 1.3), onFloor(edge, REACH.blaze.far), 0.09, EMBER, glow);
          hoop([foe.x, floor, foe.z], REACH.blaze.far, 0.1, EMBER, glow, 26, foe.heading - half, foe.heading + half);
          // Chevrons say which way it will go.
          for (let i = 0; i < 4; i++) {
            const a = side * half * (((i / 4 + t * 0.7) % 1) * 2 - 1);
            for (const r of [5.2, 8.5]) for (const way of [-0.6, 0.6]) line(onFloor(a - (side * 0.68) / r, r + way), onFloor(a, r), 0.09, HOT, 0.4 + near);
          }
          if (t > 0.9 && Math.random() < dt * 40) {
            // It draws breath.
            const far = ahead({ ...foe }, 2.4 + Math.random(), spread(1), 0.6 + Math.random() * 1.6);
            puff([far.x, far.y, far.z], [(p.mouth[0] - far.x) * 2.6, (p.mouth[1] - far.y) * 2.6, (p.mouth[2] - far.z) * 2.6], { lasts: 0.35, size: 0.07, grows: 0.05, smoke: false });
          }
        } else if (t < ends + 0.12) {
          const { heading, from: start, far, drop } = flameOf(w, foe);
          // What it has yet to sweep stays drawn, with its end; behind it the floor goes dark and is safe.
          const [here, last] = [twistAt(act, Math.min(t, ends)), side * half];
          const open = Math.abs(last - here);
          if (t < ends && open > 0.02) {
            const glow = shine(0.7, clock);
            line(onFloor(last, 1.3), onFloor(last, REACH.blaze.far), 0.09, EMBER, glow);
            hoop([foe.x, floor, foe.z], REACH.blaze.far, 0.1, EMBER, glow, Math.max(2, Math.ceil((open / half) * 13)), foe.heading + Math.min(here, last), foe.heading + Math.max(here, last));
            for (const more of [0.24, 0.42]) if (more < open - 0.06) for (const r of [5.2, 8.5]) for (const way of [-0.6, 0.6]) line(onFloor(here + side * (more - 0.68 / r), r + way), onFloor(here + side * more, r), 0.09, HOT, 1.2);
          }
          const out = far * Math.min(1, smooth(lights - 0.05, lights + 0.2, t) * 1.05) * (1 - smooth(ends - 0.05, ends + 0.12, t) * 0.8);
          const end: V3 = [start.x + Math.sin(heading) * out, start.y - drop * out, start.z + Math.cos(heading) * out];
          stream(p.mouth, end, dt);
          const under: V3 = [end[0], foe.y + 0.05, end[2]];
          if (out > 2 && !scorched.some(({ at: [x, , z] }) => Math.hypot(x - end[0], z - end[2]) < 0.4)) scorched = [...scorched.slice(-40), { at: [end[0], foe.y + 0.012, end[2]], turn: heading, born: second }];
          if (Math.random() < 0.8) kit.burst(end, 2, Math.random() < 0.5 ? HOT : EMBER, 3.6, 0.1, 2);
          for (let i = 0; i < 3; i++) burns(fire, [under[0] + spread(0.4), foe.y, under[2] + spread(0.4)], 0.8, 0.5, dt);
        }
        if (now(0.75)) sound("boss-snap", foe, 1.3, 0.7);
        if (now(2.1) || now(2.95)) sound("pursuer-charge", foe, 1.1, 0.6);
        if (now(ends + 0.2)) {
          sound("boss-slump", foe, 1.1, 1);
          for (let i = 0; i < 7; i++) puff(p.mouth, [Math.sin(foe.heading) * 2 + spread(0.6), 0.6 + spread(0.4), Math.cos(foe.heading) * 2 + spread(0.6)], { lasts: 1.1, size: 0.16, grows: 0.55, smoke: true });
        }
        break;
      }
      default:
    }
    // The door bangs whenever it falls shut.
    if (old?.act === act && at !== undefined && kind !== "idle" && act !== "rise" && doorAt(act, from) > 0.3 && doorAt(act, t) <= 0.3 && t > 2) sound("stone", foe, 1.2, 0.7);
    before.set(foe.id, { act, t, form: 0, phase: foe.own.phase, steps, idle });
  };

  /** Fire on its way: tongues that race along it. Two metres from the door it is as wide as it hurts. */
  function stream(a: V3, b: V3, dt: number): void {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const long = Math.hypot(dx, dy, dz);
    // Its far end swings round with the door, and what is already in the air swings with it: the fire is where it hurts.
    const swing: V3 = ended && dt > 0 ? [(b[0] - ended[0]) / dt, 0, (b[2] - ended[2]) / dt] : [0, 0, 0];
    ended = b;
    if (long < 0.3) return;
    const [sx, sy, sz] = [dx / long, dy / long, dz / long];
    const carried = Math.hypot(swing[0], swing[2]) < 14 ? 1 : 0;
    for (let n = lot(90 + long * 55, dt); n > 0; n--) {
      const at = long * Math.random();
      const [k, fast] = [at / long, 13 + Math.random() * 5];
      const wide = REACH.blaze.wide * smooth(-0.3, 2.2, at);
      const [angle, off] = [Math.random() * Math.PI * 2, wide * 0.7 * Math.sqrt(Math.random())];
      const [left, up] = [Math.sin(angle) * off, Math.cos(angle) * off * 0.9];
      const place: V3 = [a[0] + dx * k + sz * left, a[1] + dy * k + up, a[2] + dz * k - sx * left];
      const speed: V3 = [sx * fast + swing[0] * k * carried, sy * fast, sz * fast + swing[2] * k * carried];
      const lasts = Math.min(0.16 + Math.random() * 0.14, Math.max(0.05, (long - at) / fast));
      const size = 0.3 + wide * (0.9 + 0.6 * Math.random());
      jet.add(place, speed, lasts, size, Math.random() * 6);
      if (n % 3 === 0) core.add([a[0] + dx * k, a[1] + dy * k, a[2] + dz * k], speed, lasts, size * 0.9, 0, 0.8);
      if (n % 5 === 0) spark.add(place, [speed[0], speed[1] + 1 + spread(2), speed[2]], 0.25 + Math.random() * 0.2, 0.1);
    }
  }
  /** Steam out of one side, thick from the valve on: it fans out over the whole of the hot box, and sinks to the floor. */
  function scalds(foe: Foe, side: number, out: number, much: number, dt: number): void {
    const { from: start, long, half, ahead: forth } = REACH.steam;
    const [aside, fast] = [[Math.cos(foe.heading) * side, -Math.sin(foe.heading) * side] as const, 7];
    for (let n = lot(210 * much, dt); n > 0; n--) {
      // Every fourth crawls over the floor, also beside the lane before the door, where the others fly past.
      const low = n % 4 === 0;
      const far = (long - 0.4) * Math.random() * out;
      // The valves blow forwards, so it does not lie beside the boiler alone.
      const along = low ? forth + spread(half - 0.35) : lerp(0.1, forth + spread(half - 0.35), Math.min(1, 0.35 + far));
      const up = low ? 0.35 : lerp(1.5, 0.35 + 1.5 * Math.random(), Math.min(1, far / 1.5));
      const at = ahead(foe, along, side * (start + 0.15 + far), up);
      const lasts = 0.24 + Math.random() * 0.2;
      const speed = low ? 1 : Math.min(fast, (long - 0.4 - far) / (lasts * 0.45));
      steam.add([at.x, at.y, at.z], [aside[0] * speed, -0.4, aside[1] * speed], lasts, (0.75 + 0.6 * Math.random()) * (0.5 + 0.5 * much), Math.random() * 6);
    }
  }

  return {
    draws: [
      "stoker-coal", "stoker-ember", "stoker-fist", "stoker-ring", "stoker-lane", "stoker-steam", "stoker-draft",
      "uncoupled-cinder", "uncoupled-slag", "uncoupled-hook", "uncoupled-flail", "uncoupled-vault", "uncoupled-charge", "uncoupled-nova", "uncoupled-ring",
    ],
    show({ w, k, clock, dream, dt }) {
      coals.clear();
      second = dream;
      since = dt;
      stands = w;
      for (const zone of w.zones) {
        if (zone.kind === "stoker-fist" || zone.kind === "uncoupled-hook" || zone.kind === "uncoupled-flail" || zone.kind === "uncoupled-vault" || zone.kind === "uncoupled-nova") round(zone, clock);
        else if (zone.kind === "stoker-ring" || zone.kind === "uncoupled-ring") wave(zone);
        else if (zone.kind === "stoker-lane" || zone.kind === "uncoupled-charge") lane(zone, clock);
        else if (zone.kind === "stoker-steam") scald(zone, clock);
        else if (zone.kind === "stoker-ember" || zone.kind === "uncoupled-slag") ember(zone, clock);
      }
      for (const bolt of w.bolts) {
        if (bolt.kind !== "stoker-coal" && bolt.kind !== "uncoupled-cinder") continue;
        place.compose(pos.set(bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k), spin.setFromEuler(turn.set(bolt.t * 9 + bolt.id, bolt.id, bolt.t * 6)), size.set(1.15, 1.15, 1.15));
        coals.put(place);
        // The page draws its streak; here is what the coal sheds: fire that stays behind, and smoke.
        const shed: V3 = [bolt.vx * 0.25, bolt.vy * 0.25 + 0.5, bolt.vz * 0.25];
        for (let i = lot(46, dt); i > 0; i--) jet.add([pos.x + spread(0.08), pos.y + spread(0.08), pos.z + spread(0.08)], shed, 0.2 + Math.random() * 0.18, 0.55 + Math.random() * 0.3, Math.random() * 6);
        for (let i = lot(9, dt); i > 0; i--) puff([pos.x, pos.y, pos.z], [spread(0.4), 0.3, spread(0.4)], { lasts: 0.8, size: 0.1, grows: 0.3, smoke: true });
        for (let i = lot(14, dt); i > 0; i--) core.add([pos.x, pos.y, pos.z], [bolt.vx, bolt.vy, bolt.vz], 0.12, 1, 0, 0.7);
      }
      for (const foe of w.foes) if (foe.who === "stoker") body(foe as Foe<StokerOwn>, w, dream, clock, dt);
      if (!w.foes.some((foe) => foe.who === "stoker" && foe.attack === "blaze")) ended = null;
      for (const one of dying) {
        const was = one.t;
        one.t = dream - one.born;
        if (one.form === 1) {
          engineDies(one, was, dream, dt);
          continue;
        }
        const p = placesOf(one, "death", Math.min(one.t, ACTS.death!.seconds - 0.01), dream, one.id, one.phase, { way: 0, pace: { ahead: 0, left: 0 } });
        const now = (second: number): boolean => was < second && one.t >= second;
        const thud = (forth: number, left: number, loud: number, pace: number): void => {
          const at = ahead(one, forth, left);
          sound("stone", at, loud, pace);
          kit.burst([at.x, at.y + 0.1, at.z], 10, DUST, 3.5, 0.1);
          kit.shake(0.35);
        };
        if (now(BLOWS)) {
          sound("phone-blast", one, 2, 0.7);
          sound("boss-land", one, 1.6, 0.6);
          sound("boss-snap", one, 1.8, 0.6);
          kit.burst(p.mouth, 44, HOT, 10, 0.14);
          bursts(fire, p.mouth, 2, 40);
          kit.burst(p.mouth, 18, SOOT, 7, 0.18);
          kit.burst(p.chimney, 26, HOT, 9, 0.12, 5);
          kit.shake(2);
          for (let i = 0; i < 26; i++) puff(p.mouth, [Math.sin(one.heading) * 7 + spread(8), 2 + spread(5), Math.cos(one.heading) * 7 + spread(8)], { lasts: 0.7 + Math.random() * 0.7, size: 0.1, grows: 0.36, smoke: i % 2 > 0 });
        }
        // Its coal goes up with it, comes down all round and dies there. It hurts nobody any more.
        const flies = one.t - BLOWS;
        if (flies > 0 && one.t < 3.6) for (let i = 0; i < 10; i++) {
          const [a, out, up] = [i * 0.63 + 0.3, 1.6 + 2.2 * dice(i, 6), 5 + 3.4 * dice(i, 7)];
          const lands = (up + Math.sqrt(up * up + 2 * 12 * 2.9)) / 12;
          const s = Math.min(flies, lands);
          const left = 1 - smooth(lands + 0.3, lands + 1.1, flies);
          if (left <= 0.02) continue;
          const at = ahead(one, -0.5 + Math.cos(a) * out * s, Math.sin(a) * out * s, 3 + up * s - 6 * s * s);
          place.compose(pos.set(at.x, at.y + 0.1, at.z), spin.setFromEuler(turn.set(s * 8 + i, i, s * 5)), size.set(left, left, left));
          coals.put(place);
          if (flies > lands && was - BLOWS <= lands) kit.burst([at.x, at.y + 0.1, at.z], 4, HOT, 2.4, 0.06);
        }
        if (now(BLOWS + 0.56)) thud(-0.7, -2.2, 1.3, 0.7);
        if (now(BLOWS + 0.62)) thud(3.35, 1.15, 1.9, 0.55);
        if (now(BLOWS + 0.7)) thud(-0.2, 2.35, 1.3, 0.8);
        if (now(1.95)) sound("boss-creak", one, 1.2, 0.5);
        if (now(2.92) || now(3.28)) {
          sound("pursuer-slam", one, 1.3, one.t < 3.1 ? 0.75 : 0.6);
          kit.burst([one.x, one.y + 0.1, one.z], 12, DUST, 4, 0.1);
          kit.shake(0.6);
        }
        if (now(3.32)) {
          // The fire goes out, and a last ring of smoke comes from the chimney.
          sound("fizzle", one, 1.6, 0.6);
          sound("boss-slump", one, 1.4, 0.8);
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            puff([p.chimney[0] + Math.sin(a) * 0.14, p.chimney[1] + 0.1, p.chimney[2] + Math.cos(a) * 0.14], [Math.sin(a) * 1.5, 1.3, Math.cos(a) * 1.5], { lasts: 1.2, size: 0.09, grows: 0.16, smoke: true });
          }
          for (let i = 0; i < 6; i++) puff(p.mouth, [Math.sin(one.heading) * 1.6 + spread(0.6), 0.8, Math.cos(one.heading) * 1.6 + spread(0.6)], { lasts: 1.1, size: 0.12, grows: 0.4, smoke: true });
        }
        if (one.t > 0.4 && one.t < BLOWS) for (const side of [1, -1]) if (Math.random() < dt * 26) spout(side > 0 ? p.valveL : p.valveR, one.heading, side, 0.4 * one.t);
        if (one.t > BLOWS && one.t < 3.2 && Math.random() < dt * 18) puff(one.t < 2 ? p.chimney : p.mouth, [spread(0.5), 1.4, spread(0.5)], { lasts: 1.4, size: 0.16, grows: 0.45, smoke: true });
      }
      dying = dying.filter(({ t, form }) => t < (form === 1 ? UNCOUPLED_TIMES.death : ACTS.death!.seconds));

      for (const mark of scars) {
        const t = dream - mark.born;
        const left = 1 - smooth(3, 4, t);
        for (let i = 0; i < 8; i++) {
          const a = crackAt(i, mark.seed);
          const [r0, r1] = [mark.r * 0.2, mark.r * (0.7 + 0.5 * dice(mark.seed, i)) * smooth(-0.02, 0.1, t) * mark.holds[i]!];
          if (r1 <= r0) continue;
          const bend = a + (dice(i, mark.seed + 2) - 0.5) * 0.5;
          const middle: V3 = [mark.x + Math.sin(a) * r1 * 0.6, mark.y + 0.012, mark.z + Math.cos(a) * r1 * 0.6];
          quick.beam([mark.x + Math.sin(a) * r0, mark.y + 0.012, mark.z + Math.cos(a) * r0], middle, 0.08 * left, CRACK);
          quick.beam(middle, [mark.x + Math.sin(bend) * r1, mark.y + 0.01, mark.z + Math.cos(bend) * r1], 0.05 * left, CRACK);
        }
      }
      for (const { from, to, heading, born, seed } of furrows) {
        const left = 1 - smooth(4.2, 5.4, dream - born);
        const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
        const at = (side: number, forth: number): V3 => [from[0] + Math.sin(heading) * forth + Math.cos(heading) * side, from[1] + 0.012, from[2] + Math.cos(heading) * forth - Math.sin(heading) * side];
        // Three grooves, and clods thrown out on both sides.
        for (const side of [-0.34, 0.02, 0.36]) quick.beam(at(side, 0), at(side, long), 0.09 * left, FURROW);
        for (let z = 0.3; z < long; z += 0.62) for (const side of [-1, 1]) {
          const [k, more] = [dice(z, seed + side), dice(z + 3, seed - side)];
          quick.beam(at(side * 0.46, z), at(side * (0.62 + 0.4 * k), z + 0.12 + 0.3 * more), (0.06 + 0.05 * more) * left, FURROW);
        }
      }
      furrows = furrows.filter(({ born }) => dream - born < 5.4);
      for (const { at, turn: heading, born } of scorched) {
        const left = 1 - smooth(1.8, 3, dream - born);
        // Soot in short strokes, none like the next, so that they grow together into one dark arc.
        for (let i = 0; i < 4; i++) {
          const lot = dice(at[0] * 3 + i, at[2]);
          const [a, long] = [heading + Math.PI / 2 + (lot - 0.5) * 1.5, 0.2 + 0.32 * dice(i, at[0])];
          const [x, z] = [at[0] - Math.sin(heading) * (i * 0.2 - 0.1), at[2] - Math.cos(heading) * (i * 0.2 - 0.1)];
          quick.beam([x - Math.sin(a) * long, at[1] + i * 0.002, z - Math.cos(a) * long], [x + Math.sin(a) * long, at[1] + i * 0.002, z + Math.cos(a) * long], (0.07 + 0.09 * lot) * left, i % 2 ? FURROW : CRACK);
        }
      }
      scorched = scorched.filter(({ born }) => dream - born < 3);
      scars = scars.filter(({ born }) => dream - born < 4);
      vents = vents.filter(({ born }) => dream - born < TIMES.vents);
      coals.show();
    },
    happen(event, w) {
      if (event.kind === "piece" && event.who === "stoker") {
        if (event.piece in VALVES) {
          vents.push({ foe: event.id, side: VALVES[event.piece as Valve], born: second });
        } else {
          // Brass collar governor orb shattered in Form 2: bright amber shards & steam vent!
          engine.pops([event.x, event.y, event.z]);
          kit.shake(1.1);
        }
        kit.sound("wave", event, 1.6, 1.5);
        // The page has the rest: amber glass, and a jolt.
        return false;
      }
      if (event.kind === "fall" && event.who === "stoker") {
        dying.push({ id: event.id, form: before.get(event.id)?.form ?? 0, phase: before.get(event.id)?.phase ?? 0, x: event.x, y: event.y, z: event.z, heading: event.heading, born: second, t: 0 });
        before.delete(event.id);
        // The page has to answer too: it is the one that lets the body fall.
        return false;
      }
      if (event.kind === "zone" && (event.zone.startsWith("stoker-") || event.zone.startsWith("uncoupled-"))) return true;
      if (event.kind === "bolt" && (event.bolt === "stoker-coal" || event.bolt === "uncoupled-cinder")) {
        if (event.what === "thrown") return true;
        kit.sound("stone", event, 0.8, 0.9);
        kit.burst([event.x, event.y + 0.1, event.z], 8, HOT, 4, 0.09);
        kit.burst([event.x, event.y + 0.1, event.z], 5, SOOT, 3, 0.11);
        return true;
      }
      if (event.kind !== "attack" || event.who !== "stoker") return false;
      const ground: V3 = [event.x, event.y + 0.1, event.z];
      if (event.blow) engine.blow(event.attack, [event.x, event.y, event.z]);
      if (!event.blow) {
        kit.sound("boss-creak", event, 1.6, { shovel: 0.8, coals: 0.95, slam: 0.65, rush: 0.7, steam: 1.1, blaze: 0.55, backdraft: 0.45, boils: 0.5, hookSweep: 0.85, flailWhip: 0.95, pistonVault: 0.72, cinderBarrage: 0.78, railCharge: 0.68, meltdownVent: 0.52 }[event.attack] ?? 0.8);
        return true;
      }
      switch (event.attack) {
        case "hookSweep":
          kit.sound("boss-sweep", event, 2.0, 0.9);
          kit.shake(0.65);
          break;
        case "flailWhip":
          kit.sound("pursuer-slam", event, 2.1, 0.78);
          kit.sound("boss-snap", event, 1.4, 0.85);
          kit.burst(ground, 16, DUST, 5.4, 0.12);
          kit.shake(1.45);
          scars = [...scars.slice(-5), { x: event.x, y: event.y, z: event.z, born: second, ...cracks(w, event, UNCOUPLED_REACH.flail.r) }];
          break;
        case "pistonVault":
          kit.sound("pursuer-slam", event, 2.3, 0.58);
          kit.sound("phone-blast", event, 1.35, 0.52);
          kit.burst(ground, 32, DUST, 7.2, 0.14);
          kit.shake(1.85);
          scars = [...scars.slice(-5), { x: event.x, y: event.y, z: event.z, born: second, ...cracks(w, event, UNCOUPLED_REACH.vault.r) }];
          break;
        case "cinderBarrage":
          kit.sound("boss-whirl", event, 1.7, 0.9);
          kit.sound("phone-blast", event, 1.15, 0.75);
          kit.shake(0.65);
          break;
        case "railCharge":
          kit.sound("boss-land", event, 2.0, 0.72);
          kit.sound("stone", event, 1.7, 0.65);
          kit.shake(1.4);
          break;
        case "meltdownVent":
          kit.sound("phone-blast", event, 2.3, 0.48);
          kit.sound("pursuer-charge", event, 1.9, 0.62);
          kit.shake(2.0);
          break;
        case "shovel":
          kit.sound("boss-sweep", event, 2, 0.8);
          kit.shake(0.5);
          break;
        case "coals":
          kit.sound("boss-whirl", event, 1.6, 0.8);
          kit.burst(ground, 12, HOT, 5, 0.1);
          break;
        case "slam":
          kit.sound("pursuer-slam", event, 2.2, 0.65);
          kit.sound("phone-blast", event, 1, 0.5);
          kit.burst(ground, 26, DUST, 6, 0.14);
          kit.burst(ground, 12, HOT, 5, 0.1);
          kit.shake(1.6);
          scars = [...scars.slice(-5), { x: event.x, y: event.y, z: event.z, born: second, ...cracks(w, event, REACH.fist.r * 1.2) }];
          break;
        case "rush":
          kit.sound("boss-land", event, 2, 0.8);
          kit.sound("stone", event, 1.8, 0.6);
          kit.burst(ground, 24, DUST, 6, 0.14);
          kit.shake(1.4);
          if (footing(w, event, 0.6)) scars = [...scars.slice(-5), { x: event.x, y: event.y, z: event.z, born: second, ...cracks(w, event, 0.9) }];
          break;
        case "steam":
          kit.sound("wave", event, 2, 1.5);
          kit.sound("boss-whirl", event, 1.4, 1.3);
          kit.shake(0.7);
          break;
        case "blaze":
          kit.sound("phone-blast", event, 1.7, 0.6);
          kit.sound("pursuer-charge", event, 1.8, 0.6);
          kit.shake(0.8);
          break;
        case "backdraft":
          kit.sound("phone-blast", event, 2.2, 0.45);
          kit.sound("pursuer-charge", event, 1.8, 0.45);
          kit.sound("boss-land", event, 1.4, 0.6);
          kit.shake(1.8);
          break;
        default:
          return false;
      }
      return true;
    },
  };
};
