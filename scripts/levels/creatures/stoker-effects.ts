import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { hasPiece } from "../../../src/levels/boss";
import { doorAt, draftOf, flameOf, REACH, rushedBy, type StokerOwn, sweepAt, TIMES, twistAt, type Valve, VALVES } from "../../../src/levels/foes/stoker";
import { hookAngleAt, UNCOUPLED_REACH, UNCOUPLED_TIMES } from "../../../src/levels/foes/stoker-second";
import { footing } from "../../../src/levels/ground";
import { doingOf } from "../../../src/levels/meet";
import { ahead, type Foe, type World, type Zone } from "../../../src/levels/world";
import { blend, hex, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { lerp, loft, type Moment, Rig, smooth } from "../../arena/creatures/rig";
import type { Effects, Kit, Thing } from "../things";
import { ACTS, BLOWS, knocksAt, LIT, pose, STAMPS, WALK, wornAt } from "./stoker-acts";
import { BONES, COALS, J } from "./stoker-body";
import { iron, lump, plain } from "./stoker-forge";

/** The Stoker's fire, coals, steam and smoke, its marks on the floor and its sounds. Ember where it hurts; steam is pale, so its outline stays red. */

const [EMBER, HOT, CORE, SMOKE, SOOT, STEAM, DUST, CRACK, FURROW] = ["#ff4a22", "#ff6a30", "#ffd08a", "#4a5273", "#20223a", "#c9d6e4", "#aab2cc", "#1b1a2c", "#34345e"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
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
const spread = (much: number): number => (Math.random() - 0.5) * 2 * much;

/** Rounds off a mesh: normals run on over its edges, and every corner has a colour of its own, so that no facet shows. */
function softened(mesh: PaintMesh, paint: (at: Vec3, up: number) => Rgb): PaintMesh {
  const { data } = mesh;
  const key = (i: number): string => [0, 1, 2].map((k) => Math.round(data[i + k]! * 2000)).join();
  const sums = new Map<string, [number, number, number]>();
  for (let i = 0; i < data.length; i += 14) {
    const sum = sums.get(key(i)) ?? [0, 0, 0];
    for (const k of [0, 1, 2] as const) sum[k] += data[i + 3 + k]!;
    sums.set(key(i), sum);
  }
  for (let i = 0; i < data.length; i += 14) {
    const sum = sums.get(key(i))!;
    const long = Math.hypot(...sum) || 1;
    const color = paint([data[i]!, data[i + 1]!, data[i + 2]!], sum[1] / long);
    for (const k of [0, 1, 2] as const) [data[i + 3 + k], data[i + 6 + k]] = [sum[k] / long, color[k]];
  }
  return mesh;
}
/** Like a thing of the page, but without the dark line round it: fire and steam have no edge. */
function edgeless(kit: Kit, mesh: PaintMesh, most: number): Pick<Thing, "clear" | "put" | "show"> {
  const still: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } };
  const herd = createHerd(kit.view, {
    name: "stoker-air", height: 1, shadow: 0, bones: [{ name: "all", at: [0, 0, 0] }], parts: () => [{ bone: "all", mesh, thick: 0 }], acts: { idle: { seconds: 1, loops: true } },
    pose: () => {}, glow: () => ({ weak: 1, threat: 1, gone: 0 }),
  }, most);
  return { clear: herd.clear, put: (at, flash) => herd.put(at, still, flash), show: herd.show };
}
/** A tongue of fire on its way along +y, 1 m long: a lick with a bend in it, drawn out to a point. The one inside is pale, the ones round it are ember. */
function tongueMesh(own: number, inside: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const rows = [[-0.5, 0.02], [-0.36, 0.42], [-0.16, 0.74], [0.06, 0.78], [0.28, 0.58], [0.5, 0.34], [0.72, 0.15], [0.95, 0.01]] as const;
  loft(mesh, rows.map(([up, r]) => Array.from({ length: 7 }, (_, i): Vec3 => {
    const a = (i / 7) * Math.PI * 2;
    // Flat like a stroke of a brush, and bent to one side.
    const bow = Math.sin((up + 0.5) * 4.2 + own) * 0.55;
    return [Math.sin(a) * r + bow, up, Math.cos(a) * r * 0.5 + bow * 0.3];
  })), { color: HOT, glow: inside ? 1.3 : 1 });
  const [root, belly, tip] = inside ? [CORE, CORE, HOT] : [HOT, scale(EMBER, 0.85), scale(EMBER, 0.42)];
  return softened(mesh, ([x, y]) => blend(blend(root, belly, smooth(-0.4, -0.05, y)), tip, smooth(0.05, 0.75, y + 0.25 * Math.sin(x * 4 + own))));
}
/** A flame that stands on the floor, 1 m high. */
function flameMesh(own: number): PaintMesh {
  const mesh = new PaintMesh();
  const rows = [[0, 0.2], [0.18, 0.3], [0.42, 0.2], [0.7, 0.1], [1, 0.01]] as const;
  loft(mesh, rows.map(([up, r], row) => Array.from({ length: 6 }, (_, i): Vec3 => {
    const a = ((i + row * 0.4) / 6) * Math.PI * 2;
    const bow = Math.sin(up * 4 + own) * 0.09;
    return [Math.sin(a) * r + bow, up, Math.cos(a) * r * 0.8 + bow * 0.5];
  })), { color: HOT, glow: 1.2 });
  return softened(mesh, ([, y]) => blend(blend(CORE, HOT, smooth(0.05, 0.35, y)), EMBER, smooth(0.3, 0.75, y)));
}
/** A cloud, 1 m to its rim: a few round heads grown together, pale above and cool below. */
function puffMesh(color: Rgb, own: number): PaintMesh {
  const mesh = new PaintMesh();
  const [ROWS, SIDES] = [6, 9];
  const heads = Array.from({ length: 6 }, (_, i): Vec3 => {
    const [up, a] = [1 - (2 * (i + 0.5)) / 6, i * 2.4 + own];
    return [Math.sin(a) * Math.sqrt(1 - up * up), up, Math.cos(a) * Math.sqrt(1 - up * up)];
  });
  loft(mesh, Array.from({ length: ROWS + 1 }, (_, r) => Array.from({ length: SIDES }, (_, i): Vec3 => {
    const [tip, a] = [Math.PI * (1 - (r + 0.12) / (ROWS + 0.24)), ((i + r * 0.5) / SIDES) * Math.PI * 2];
    const way: Vec3 = [Math.sin(tip) * Math.sin(a), Math.cos(tip), Math.sin(tip) * Math.cos(a)];
    const near = Math.max(...heads.map((h) => h[0] * way[0] + h[1] * way[1] + h[2] * way[2]));
    const far = 0.62 + 0.38 * smooth(0.62, 0.98, near);
    return [way[0] * far, way[1] * far * 0.9, way[2] * far];
  })), { color });
  return softened(mesh, (at, up) => {
    const deep = smooth(0.95, 0.6, Math.hypot(...at));
    return scale(blend(color, SMOKE, 0.12 + 0.4 * smooth(0.3, -0.9, up) + 0.3 * deep), 0.92 + 0.22 * up);
  });
}
function coalMesh(): PaintMesh {
  const mesh = new PaintMesh();
  lump(mesh, [0, 0, 0], 0.24, 80, iron({ light: -0.36, rust: 0 }), { mesh, coat: (at, facing) => ({ ...plain("#ff4a22")(at, facing), glow: 1.6 }), share: 0.6 });
  return mesh;
}

/** Clouds and marks know the second of the dream they began in, so that they are the same however often pictures come. */
interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; born: number; lasts: number; size: number; grows: number; smoke: boolean; seed: number }
interface Scar { x: number; y: number; z: number; born: number; r: number; seed: number; holds: readonly number[] }
/** Where the plough went, from one place to another; and where the fire touched the floor. */
interface Furrow { foe: number; from: V3; to: V3; heading: number; born: number; seed: number; }
interface Scorch { at: V3; turn: number; born: number }
interface Dying { id: number; phase: number; x: number; y: number; z: number; heading: number; born: number; t: number }
/** What it was at in the last picture, so that a sound comes once. */
interface Last { act: string; t: number; phase: number; steps: number; idle: number }

export const effects: Effects = (kit) => {
  const { quick } = kit;
  const [licks, hearts, flamesA, flamesB, coals, steam, smoke] = [
    edgeless(kit, tongueMesh(1, false), 200), edgeless(kit, tongueMesh(4, true), 90), edgeless(kit, flameMesh(1), 80), edgeless(kit, flameMesh(3), 80), kit.thing(coalMesh(), 16), edgeless(kit, puffMesh(STEAM, 1), 240), edgeless(kit, puffMesh(SMOKE, 2), 50),
  ];
  const all = [licks, hearts, flamesA, flamesB, coals, steam, smoke];
  const rig = new Rig(BONES);
  const [place, turn, spin, size, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const [upward, way, roll] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Quaternion()];
  let puffs: Puff[] = [];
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

  const puff = (at: V3, speed: V3, own: Pick<Puff, "lasts" | "size" | "grows" | "smoke">): void => {
    if (puffs.length < 140) puffs.push({ x: at[0], y: at[1], z: at[2], vx: speed[0], vy: speed[1], vz: speed[2], born: second, seed: Math.random() * 9, ...own });
  };
  const fire = (x: number, y: number, z: number, high: number, wide: number, clock: number, seed: number): void => {
    const lick = 1 + 0.28 * Math.sin(clock * 13 + seed * 5) + 0.14 * Math.sin(clock * 23 + seed * 9);
    place.compose(pos.set(x, y, z), spin.setFromEuler(turn.set(0.14 * Math.sin(clock * 7 + seed), seed * 2.3 + clock, 0.14 * Math.cos(clock * 8 + seed * 2))), size.set(wide, high * lick, wide));
    (Math.floor(seed) % 2 ? flamesA : flamesB).put(place);
  };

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
    for (let i = 0; i < 7; i++) {
      const [a, far] = [dice(i, zone.id) * 6.28, i === 0 ? 0 : zone.r! * (0.25 + 0.55 * dice(zone.id, i))];
      fire(zone.x + Math.sin(a) * far, zone.y, zone.z + Math.cos(a) * far, (0.95 - 0.5 * (far / zone.r!)) * left + 0.01, 0.9 * left + 0.01, clock, zone.id + i);
    }
  };
  /** The blow runs outwards through the ground: a wall of short flames, low enough to leap over. */
  const wave = (zone: Zone, clock: number): void => {
    const r = (zone.r! + zone.inner!) / 2;
    const left = 1 - smooth(zone.lasts - 0.3, zone.lasts, zone.t - zone.warn);
    hoop([zone.x, zone.y + 0.04, zone.z], zone.r!, 0.12, EMBER, 1.7 * left, 34);
    hoop([zone.x, zone.y + 0.03, zone.z], zone.inner!, 0.07, HOT, 1.1 * left, 26);
    const count = Math.min(54, Math.round(10 + r * 6));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + zone.id;
      if (holds(zone.x + Math.sin(a) * r, zone.y, zone.z + Math.cos(a) * r)) fire(zone.x + Math.sin(a) * r, zone.y, zone.z + Math.cos(a) * r, (0.55 + 0.25 * dice(i, zone.id)) * left + 0.01, 0.9, clock, i);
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
      // Form 2 ("The Uncoupled Engine"): ambient smokestack/wing steam, driving-wheel footsteps, and attack trails/SFX.
      const floor = foe.y + 0.03;
      const stackL = ahead(foe, -0.25, 0.34, 3.92);
      const stackR = ahead(foe, -0.25, -0.34, 3.92);
      const coreAt = ahead(foe, 0.25, 0, 2.74);
      const busy = act === "meltdownVent" || act === "railCharge" || act === "cinderBarrage" || act === "uncoupled-stagger" ? 2.4 : 1.1;
      if (Math.random() < dt * 7 * busy) {
        const s = Math.random() < 0.5 ? stackL : stackR;
        puff([s.x, s.y, s.z], [spread(0.35), 1.45 + Math.random() * 0.65 * busy, spread(0.35)], { lasts: 1.25, size: 0.12, grows: 0.38, smoke: Math.random() < 0.65 });
      }
      if (Math.random() < dt * 4 * busy) {
        const s = Math.random() < 0.5 ? stackL : stackR;
        kit.burst([s.x, s.y, s.z], 1, HOT, 2.1, 0.055, 1);
      }
      const rolling = act === "uncoupled-walk" || (act === "railCharge" && t > UNCOUPLED_TIMES.railCharge.goes && t < UNCOUPLED_TIMES.railCharge.sticks);
      const steps = rolling ? Math.floor(foe.way / 1.1) : (old?.steps ?? 0);
      if (old && old.act === act && steps !== old.steps && rolling) {
        const fast = act === "railCharge";
        sound("pursuer-step", foe, fast ? 1.85 : 1.2, fast ? 0.92 : 0.72);
        kit.burst([foe.x + spread(0.55), floor + 0.08, foe.z + spread(0.55)], fast ? 6 : 3, fast ? HOT : DUST, fast ? 4.2 : 2.1, 0.07);
        kit.shake(fast ? 0.42 : 0.16);
      }
      if (act === "hookSweep") {
        const { sweep, ends } = UNCOUPLED_TIMES.hookSweep;
        if (t >= sweep && t < ends + 0.12) {
          const head = hookAngleAt(t);
          const tail = hookAngleAt(Math.max(sweep, t - 0.08));
          const thin = 1 - smooth(ends, ends + 0.12, t);
          for (let i = 0; i < 4; i++) {
            quick.hoop([foe.x, foe.y + 1.45 + i * 0.16, foe.z], UNCOUPLED_REACH.hook.far - 0.2 - i * 0.28, (0.18 - i * 0.03) * thin, i % 2 ? CORE : HOT, 1.5 * thin, 10, foe.heading + Math.min(head, tail), foe.heading + Math.max(head, tail));
          }
          const tip = ahead(foe, Math.cos(head) * UNCOUPLED_REACH.hook.far, Math.sin(head) * UNCOUPLED_REACH.hook.far, 1.6);
          if (Math.random() < 0.85) kit.burst([tip.x, tip.y, tip.z], 2, HOT, 3.8, 0.07);
        }
      } else if (act === "railCharge") {
        const { goes, sticks } = UNCOUPLED_TIMES.railCharge;
        if (now(goes)) sound("pursuer-charge", foe, 1.9, 0.85);
        if (t > goes && t < sticks) {
          const spark = ahead(foe, 0.2, spread(0.65), 0.12);
          kit.burst([spark.x, spark.y, spark.z], 2, HOT, 4.8, 0.07);
        }
        if (now(sticks)) {
          sound("stone", foe, 1.6, 0.65);
          kit.burst([foe.x, floor + 0.1, foe.z], 16, HOT, 5.2, 0.09);
        }
      } else if (act === "pistonVault") {
        const { jumps, lands } = UNCOUPLED_TIMES.pistonVault;
        if (now(jumps)) {
          sound("boss-rise", foe, 1.6, 1.05);
          kit.burst([foe.x, floor + 0.12, foe.z], 18, STEAM, 5.4, 0.12);
          kit.shake(0.55);
        }
        if (t > jumps && t < lands && Math.random() < dt * 35) kit.burst([coreAt.x, coreAt.y, coreAt.z], 2, HOT, 3.6, 0.07);
      } else if (act === "meltdownVent") {
        const { bursts } = UNCOUPLED_TIMES.meltdownVent;
        if (now(0.25)) sound("windup", foe, 1.6, 0.55);
        if (t < bursts && Math.random() < dt * 36) kit.burst([coreAt.x + spread(0.6), coreAt.y + spread(0.6), coreAt.z + spread(0.6)], 2, CORE, 3.2, 0.06);
      } else if (act === "uncoupled-stagger") {
        if (now(0.08)) {
          sound("boss-land", foe, 1.6, 0.75);
          kit.burst([coreAt.x, coreAt.y, coreAt.z], 18, CORE, 5.4, 0.09);
        }
        if (t < 2.2 && Math.random() < dt * 14) puff([coreAt.x, coreAt.y, coreAt.z], [spread(0.6), 1.4, spread(0.6)], { lasts: 0.9, size: 0.14, grows: 0.42, smoke: false });
      }
      before.set(foe.id, { act, t, phase: foe.own.phase, steps, idle: 0 });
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
      p.box.forEach((at, i) => fire(at[0], at[1], at[2], (0.5 + 0.35 * dice(i, 4)) * high, 0.75 * high, clock, i + 0.4));
      fire(p.chimney[0], p.chimney[1] - 0.06, p.chimney[2], 0.55 * high, 0.55 * high, clock, 7);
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
          const [head, tail] = [sweepAt(t), sweepAt(t - 0.075)];
          const thin = 1 - smooth(ends, ends + 0.1, t);
          for (let i = 0; i < 4; i++) quick.hoop([foe.x, p.edge[1] + 0.04 + i * 0.13, foe.z], REACH.shovel - 0.2 - i * 0.22, (0.16 - i * 0.03) * thin, i % 2 ? CORE : HOT, 1.3 * thin, 9, foe.heading + tail - 0.12, foe.heading + head);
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
            if (much > 0.03) jet(foe, side, smooth(blasts - 0.02, blasts + 0.07, t), much, clock);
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
          way.set(Math.sin(foe.heading), 0, Math.cos(foe.heading));
          spin.setFromUnitVectors(upward, way);
          lanes.forEach((lane, i) => {
            const pale = i % 3 === 1;
            for (let k = 0; k < 17; k++) {
              const forth = from + 0.4 + ((k + dice(i, 3) + clock * 14) % 17);
              if (forth > from + (lane.far - from) * out - 0.4) continue;
              const lot = dice(k, i);
              // It goes out tongue by tongue.
              if (dice(k + 5, i) > left) continue;
              const spreads = Math.min(1, 0.25 + forth / 5);
              const [x, y, z] = at(lane.left * spreads, forth, lerp(1.35, 0.35 + 1.3 * lot, spreads));
              const thick = (0.3 + 0.2 * lot) * (0.6 + 0.4 * left);
              place.compose(pos.set(x, y, z), spin, size.set(thick, 1.3 + 0.7 * lot, thick));
              (pale ? hearts : licks).put(place);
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
        const { burns, ends } = TIMES.blaze;
        const [side, half] = [act === "blaze-left" ? 1 : -1, REACH.blaze.half];
        if (t < burns) {
          const near = t / burns;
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
          const out = far * Math.min(1, smooth(burns - 0.05, burns + 0.2, t) * 1.05) * (1 - smooth(ends - 0.05, ends + 0.12, t) * 0.8);
          const end: V3 = [start.x + Math.sin(heading) * out, start.y - drop * out, start.z + Math.cos(heading) * out];
          stream(p.mouth, end, clock);
          const under: V3 = [end[0], foe.y + 0.05, end[2]];
          if (out > 2 && !scorched.some(({ at: [x, , z] }) => Math.hypot(x - end[0], z - end[2]) < 0.4)) scorched = [...scorched.slice(-40), { at: [end[0], foe.y + 0.012, end[2]], turn: heading, born: second }];
          if (Math.random() < 0.8) kit.burst(end, 2, Math.random() < 0.5 ? HOT : EMBER, 3.6, 0.1, 2);
          for (let i = 0; i < 3; i++) fire(under[0] + spread(0.4), foe.y, under[2] + spread(0.4), 0.7, 0.9, clock, i);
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
    before.set(foe.id, { act, t, phase: foe.own.phase, steps, idle });
  };

  /** Fire on its way: tongues that race along it. Two metres from the door it is as wide as it hurts. */
  function stream(a: V3, b: V3, clock: number): void {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (long < 0.3) return;
    way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).divideScalar(long);
    const side = [way.z, -way.x] as const;
    // Five strands of ember wind round two pale ones, and each is a row of licks that overlap.
    const step = 0.56;
    const run = (clock * 15) % (step * 8);
    const count = Math.min(20, Math.ceil(long / step));
    for (let strand = 0; strand < 7; strand++) for (let i = 0; i <= count; i++) {
      const inside = strand > 4;
      const at = (i * step + (strand / 7) * step + run) % ((count + 1) * step);
      if (at > long) continue;
      const k = at / long;
      const lot = dice(i + strand * 31, 2);
      const wide = REACH.blaze.wide * smooth(-0.3, 2.2, at);
      const [angle, off] = [at * 0.9 - clock * 9 + strand * 1.26, wide * (inside ? 0.16 : 0.5 + 0.4 * lot)];
      const [left, up] = [Math.sin(angle) * off, Math.cos(angle) * off * 0.9];
      pos.set(a[0] + way.x * at + side[0] * left, a[1] + way.y * at + up, a[2] + way.z * at + side[1] * left);
      const thick = (0.08 + wide * (inside ? 0.34 : 0.22 + 0.16 * lot)) * (1 - 0.6 * smooth(0.85, 1, k));
      place.compose(pos, spin.setFromUnitVectors(upward, way).multiply(roll.setFromAxisAngle(upward, angle + lot)), size.set(thick, (1.1 + 0.9 * lot) * smooth(-0.8, 1.6, at), thick));
      (inside ? hearts : licks).put(place);
    }
  }
  /** Steam out of one side, thick from the valve on: strokes that fan out over the whole of the hot box, and sink to the floor. */
  function jet(foe: Foe, side: number, out: number, much: number, clock: number): void {
    const { from: start, long, half, ahead: forth } = REACH.steam;
    for (let i = 0; i < 64; i++) {
      const life = (clock * (1.5 + 0.5 * dice(i, 1)) + dice(i, 2)) % 1;
      // Every sixth crawls over the floor beside the lane before the door, where the others fly past.
      const low = i % 6 === 0;
      const aside = start + 0.15 + (low ? 0.05 + 1.2 * dice(i, 5) : (long - 0.45) * life ** 0.8) * out;
      // The valves blow forwards, so it does not lie beside the boiler alone.
      const along = low ? forth + lerp(0.2, half - 0.25, (i / 6 / 11 + life * 0.25) % 1) : lerp(0.1, forth + (dice(i, 3) * 2 - 1) * (half - 0.3), life ** 0.15);
      const up = low ? 0.25 + 0.3 * life : lerp(1.5, i % 3 ? 0.9 + 1.1 * dice(i, 4) : 0.2 + 0.4 * dice(i, 4), life ** 0.4);
      const r = (low ? 0.42 * Math.sin(Math.PI * (0.15 + 0.7 * life)) : (0.3 + 0.3 * life) * (1 - smooth(0.88, 1, life))) * (0.4 + 0.6 * much) * (0.3 + 0.7 * out);
      if (r < 0.02 || much < 0.03) continue;
      const at = ahead(foe, along, side * aside, up);
      place.compose(pos.set(at.x, at.y, at.z), spin.setFromEuler(turn.set(i + clock * 1.5, foe.heading + i * 2.1, i * 2)), size.set(r * 1.2, r * 0.95, r * 1.2));
      steam.put(place);
    }
  }

  return {
    draws: [
      "stoker-coal", "stoker-ember", "stoker-fist", "stoker-ring", "stoker-lane", "stoker-steam", "stoker-draft",
      "uncoupled-cinder", "uncoupled-slag", "uncoupled-hook", "uncoupled-flail", "uncoupled-vault", "uncoupled-charge", "uncoupled-nova", "uncoupled-ring",
    ],
    show({ w, k, clock, dream, dt }) {
      for (const thing of all) thing.clear();
      second = dream;
      stands = w;
      for (const zone of w.zones) {
        if (zone.kind === "stoker-fist" || zone.kind === "uncoupled-hook" || zone.kind === "uncoupled-flail" || zone.kind === "uncoupled-vault" || zone.kind === "uncoupled-nova") round(zone, clock);
        else if (zone.kind === "stoker-ring" || zone.kind === "uncoupled-ring") wave(zone, clock);
        else if (zone.kind === "stoker-lane" || zone.kind === "uncoupled-charge") lane(zone, clock);
        else if (zone.kind === "stoker-steam") scald(zone, clock);
        else if (zone.kind === "stoker-ember" || zone.kind === "uncoupled-slag") ember(zone, clock);
      }
      for (const bolt of w.bolts) {
        if (bolt.kind !== "stoker-coal" && bolt.kind !== "uncoupled-cinder") continue;
        place.compose(pos.set(bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k), spin.setFromEuler(turn.set(bolt.t * 9 + bolt.id, bolt.id, bolt.t * 6)), size.set(1.15, 1.15, 1.15));
        coals.put(place);
        way.set(bolt.vx, bolt.vy, bolt.vz).normalize();
        for (let i = 1; i < 4; i++) quick.beam([pos.x - way.x * i * 0.22, pos.y - way.y * i * 0.22, pos.z - way.z * i * 0.22], [pos.x - way.x * (i * 0.22 + 0.2), pos.y - way.y * (i * 0.22 + 0.2), pos.z - way.z * (i * 0.22 + 0.2)], 0.22 - i * 0.05, i < 2 ? HOT : EMBER, 1.6 - i * 0.35);
        if (Math.random() < dt * 9) puff([pos.x, pos.y, pos.z], [spread(0.2), 0.3, spread(0.2)], { lasts: 0.7, size: 0.1, grows: 0.3, smoke: true });
      }
      for (const foe of w.foes) if (foe.who === "stoker") body(foe as Foe<StokerOwn>, w, dream, clock, dt);
      for (const one of dying) {
        const was = one.t;
        one.t = dream - one.born;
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
      dying = dying.filter(({ t }) => t < ACTS.death!.seconds);

      puffs = puffs.filter(({ born, lasts }) => dream - born < lasts && dream >= born);
      for (const one of puffs) {
        const t = dream - one.born;
        // The air stops it soon, and then it only rises.
        const half = one.smoke ? 0.35 : 0.13;
        const gone = (half / Math.LN2) * (1 - 2 ** (-t / half));
        const up = one.smoke ? 1.1 : 0.8;
        const age = t / one.lasts;
        const r = (one.size + one.grows * Math.sqrt(age)) * (1 - smooth(0.55, 1, age));
        place.compose(pos.set(one.x + one.vx * gone, one.y + one.vy * gone + up * (t - gone), one.z + one.vz * gone), spin.setFromEuler(turn.set(one.seed, one.seed * 3 + t, one.seed * 2)), size.set(Math.max(0.01, r), Math.max(0.01, r * 0.8), Math.max(0.01, r)));
        (one.smoke ? smoke : steam).put(place);
      }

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
      for (const thing of all) thing.show();
    },
    happen(event, w) {
      if (event.kind === "piece" && event.who === "stoker") {
        if (event.piece in VALVES) {
          vents.push({ foe: event.id, side: VALVES[event.piece as Valve], born: second });
        } else {
          // Brass collar governor orb shattered in Form 2: bright amber shards & steam vent!
          kit.burst([event.x, event.y, event.z], 24, CORE, 6.5, 0.09);
          kit.shake(1.1);
          for (let i = 0; i < 10; i++) puff([event.x, event.y, event.z], [spread(3.2), 2.0 + Math.random() * 1.5, spread(3.2)], { lasts: 0.85, size: 0.16, grows: 0.45, smoke: false });
        }
        kit.sound("wave", event, 1.6, 1.5);
        // The page has the rest: amber glass, and a jolt.
        return false;
      }
      if (event.kind === "fall" && event.who === "stoker") {
        dying.push({ id: event.id, phase: before.get(event.id)?.phase ?? 0, x: event.x, y: event.y, z: event.z, heading: event.heading, born: second, t: 0 });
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
      if (!event.blow) {
        kit.sound("boss-creak", event, 1.6, { shovel: 0.8, coals: 0.95, slam: 0.65, rush: 0.7, steam: 1.1, blaze: 0.55, backdraft: 0.45, boils: 0.5, hookSweep: 0.85, flailWhip: 0.95, pistonVault: 0.72, cinderBarrage: 0.78, railCharge: 0.68, meltdownVent: 0.52 }[event.attack] ?? 0.8);
        return true;
      }
      switch (event.attack) {
        case "hookSweep":
          kit.sound("boss-sweep", event, 2.0, 0.9);
          kit.burst(ground, 14, HOT, 5.2, 0.08);
          kit.shake(0.65);
          break;
        case "flailWhip":
          kit.sound("pursuer-slam", event, 2.1, 0.78);
          kit.sound("boss-snap", event, 1.4, 0.85);
          kit.burst(ground, 24, HOT, 6.2, 0.11);
          kit.burst(ground, 16, DUST, 5.4, 0.12);
          kit.shake(1.45);
          scars = [...scars.slice(-5), { x: event.x, y: event.y, z: event.z, born: second, ...cracks(w, event, UNCOUPLED_REACH.flail.r) }];
          break;
        case "pistonVault":
          kit.sound("pursuer-slam", event, 2.3, 0.58);
          kit.sound("phone-blast", event, 1.35, 0.52);
          kit.burst(ground, 32, DUST, 7.2, 0.14);
          kit.burst(ground, 20, HOT, 6.5, 0.11);
          kit.shake(1.85);
          scars = [...scars.slice(-5), { x: event.x, y: event.y, z: event.z, born: second, ...cracks(w, event, UNCOUPLED_REACH.vault.r) }];
          break;
        case "cinderBarrage":
          kit.sound("boss-whirl", event, 1.7, 0.9);
          kit.sound("phone-blast", event, 1.15, 0.75);
          kit.burst([event.x, event.y, event.z], 16, HOT, 6.0, 0.1);
          kit.shake(0.65);
          break;
        case "railCharge":
          kit.sound("boss-land", event, 2.0, 0.72);
          kit.sound("stone", event, 1.7, 0.65);
          kit.burst(ground, 26, HOT, 6.0, 0.12);
          kit.shake(1.4);
          break;
        case "meltdownVent":
          kit.sound("phone-blast", event, 2.3, 0.48);
          kit.sound("boss-roar", event, 1.9, 0.62);
          kit.burst([event.x, event.y, event.z], 38, CORE, 8.8, 0.12);
          kit.burst([event.x, event.y, event.z], 24, EMBER, 8.2, 0.11);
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
