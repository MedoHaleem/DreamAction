import "../../../src/levels/foes";
import * as THREE from "three";
import type { V3 } from "../../../src/arena/fight";
import { actOf, BEAM, type Dish, EYE, lensOf, onBody, onHead, PLATE, type Stance, STANCES, WATCH } from "../../../src/levels/foes/dish";
import { castRay, footing } from "../../../src/levels/ground";
import { ahead, type Foe, flatGap, type Spot, type World } from "../../../src/levels/world";
import { hex, PaintMesh, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";

/** The red light that the Dishwatcher looks with, the beam it shoots, its smoke and sparks, and all that is heard of it. */

const [EMBER, HOT, WHITE, DUST, SMOKE, AMBER] = ["#ff4a22", "#ff4f28", "#ffd2b0", "#aab2cc", "#545a76", "#ffb02e"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];
const share = (x: number): number => x - Math.floor(x);
const dice = (a: number, b = 0): number => share(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.02, "boss-creak", 1.1, 0.8], [0.42, "stone", 0.9, 0.7], [0.7, "pursuer-step", 1.1, 1.3], [0.86, "pursuer-step", 1.1, 1.45], [1.02, "pursuer-step", 1.2, 1.2], [1.08, "boss-creak", 1, 1.3], [1.32, "clock-tick", 1.2, 0.8], [1.4, "clock-tick", 1, 1.1]],
  // Quicker and higher, until it is sure of him.
  windup: [[0.01, "sight-in", 0.9, 1.5], [0.03, "clock-tick", 1.1, 0.9], [0.22, "clock-tick", 1.1, 1.05], [0.37, "clock-tick", 1.2, 1.2], [0.49, "clock-tick", 1.3, 1.35], [0.59, "clock-tick", 1.4, 1.5], [0.67, "clock-tick", 1.5, 1.6], [0.74, "clock-tick", 1.6, 1.6]],
  beam: [[0.02, "phone-blast", 1.5, 0.8], [0.05, "boss-whirl", 1, 1.6], [0.45, "wave", 0.7, 1.6], [0.9, "wave", 0.6, 1.5], [1.3, "fizzle", 0.9, 0.8]],
  rest: [[0.18, "boss-slump", 0.6, 1.5], [0.4, "boss-slump", 0.35, 1.8], [0.7, "weapon-switch", 1.1, 0.7], [1.04, "boss-creak", 0.8, 1.7], [1.14, "boss-creak", 0.6, 1.8], [1.44, "clock-tick", 1, 0.8]],
  puzzled: [[0.01, "sight-out", 0.8, 1.5], [0.2, "boss-creak", 0.6, 1.7], [0.52, "boss-creak", 0.6, 1.9]],
  flinch: [[0.01, "boss-snap", 0.6, 1.4], [0.04, "boss-creak", 0.9, 1.5]],
  stagger: [[0.01, "boss-snap", 1.2, 0.9], [0.05, "fizzle", 1.1, 0.7], [0.46, "boss-slump", 0.8, 1.3], [1.16, "boss-creak", 0.9, 1.5], [1.3, "clock-tick", 1, 0.9]],
};

/** One stroke of light, 60 cm long, without any thickness: so it has no dark line around it, as things have. */
function strokeMesh(hot: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const spine: readonly (readonly [x: number, z: number, half: number])[] = [[-0.3, -0.012, 0.004], [-0.19, 0.006, 0.026], [-0.02, 0.012, 0.034], [0.15, 0.002, 0.024], [0.3, -0.02, 0.003]];
  spine.slice(1).forEach(([x1, z1, h1], i) => {
    const [x0, z0, h0] = spine[i]!;
    const look = hot ? { color: scale(HOT, 0.8 + 0.25 * dice(i, 2)), glow: 0.8 } : { color: scale(EMBER, 0.55 + 0.3 * dice(i, 1)), glow: 0.5 };
    mesh.quad([x0, 0, z0 + h0], [x1, 0, z1 + h1], [x1, 0, z1 - h1], [x0, 0, z0 - h0], look);
  });
  return mesh;
}

interface Heard { act: string; t: number; lands: number[]; turns: number }
interface Scorch extends Spot { t: number; turn: number; size: number }
interface Dying extends Spot { t: number }

export const effects: Effects = ({ thing, quick, burst, sound, shake }) => {
  const [dim, bright] = [thing(strokeMesh(false), 640), thing(strokeMesh(true), 420)];
  const place = new THREE.Matrix4();
  const [across, out, up, size] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const heard = new Map<number, Heard>();
  const cooked = new Map<number, number>();
  const scorches: Scorch[] = [];
  const dying: Dying[] = [];

  const listen = (foe: Foe<Dish>, act: string, t: number | null, dt: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act;
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when) sound(name, foe, loud, pace);
    const { legs } = foe.own.body;
    legs.forEach((leg, i) => {
      if (!last || leg.lands <= last.lands[i]!) return;
      const stamps = act === "windup" || act === "stagger" || act === "flinch";
      sound("pursuer-step", leg, stamps ? 0.9 : 0.42, stamps ? 1.35 + 0.12 * i : 1.5 + 0.1 * i);
      burst([leg.x, leg.y + 0.04, leg.z], stamps ? 6 : 3, DUST, stamps ? 2.2 : 1.1, 0.06, 5);
      if (stamps) shake(0.16);
    });
    if (act === "rise") [0.7, 0.86, 1.02].forEach((when, i) => {
      if (from >= when || now < when) return;
      const foot = [[0, 0.75], [0.75, -0.75], [-0.75, -0.75]][i]!;
      const at = ahead(foe, foot[1]!, foot[0]!, 0.05);
      burst([at.x, at.y, at.z], 8, DUST, 2.6, 0.08, 5);
      shake(0.22);
    });
    // Its motor clicks over at either end of its way.
    const turns = Math.floor((foe.own.sweep / WATCH.round) * 2);
    if (last && last.turns !== turns && (act === "idle" || act === "walk")) {
      sound("weapon-switch", foe, 0.5, 0.6);
      sound("boss-creak", foe, 0.3, 1.9);
    }
    heard.set(foe.id, { act, t: now, lands: legs.map(({ lands }) => lands), turns });
    return now;
  };

  const lay = (hot: boolean, x: number, y: number, z: number, turn: number, long: number, wide = long): void => {
    place.makeRotationY(turn).scale(size.set(long, 1, wide)).setPosition(x, y, z);
    (hot ? bright : dim).put(place);
  };
  /** Light on something upright: its strokes stand on the wall, a little before it. */
  const hang = (hot: boolean, x: number, y: number, z: number, way: number, long: number): void => {
    out.set(-Math.sin(way), 0, -Math.cos(way));
    across.crossVectors(out, up.set(0, 1, 0));
    place.makeBasis(across, out, up).scale(size.set(long, 1, long)).setPosition(x + out.x * 0.05, y, z + out.z * 0.05);
    (hot ? bright : dim).put(place);
  };

  const RAYS = 13;
  const CELL = 0.29;
  /** Its cone as it lies on roofs and walls: strokes that belong to the place, and are seen while the light is on them. */
  const cone = (w: World, foe: Foe<Dish>, eye: Spot, at: Spot, nearness: number, dream: number): void => {
    const { own } = foe;
    const shines = own.shines;
    if (shines < 0.05) return;
    const yaw = foe.heading + own.look;
    const half = WATCH.half + 0.012;
    const chest = Math.max(foe.y - 1, Math.min(foe.y + 2, w.hero.y)) + 1.2;
    const range = 1.3 + (WATCH.range - 1.3) * shines;
    // How far it sees, for one ray beside the other: whatever stands there throws a shadow.
    const reach = Array.from({ length: RAYS }, (_, i) => {
      const way = yaw + ((i / (RAYS - 1)) * 2 - 1) * half;
      const [dx, dy, dz] = [at.x + Math.sin(way) * WATCH.range - eye.x, chest - eye.y, at.z + Math.cos(way) * WATCH.range - eye.z];
      const long = Math.hypot(dx, dy, dz);
      const { far, what } = castRay(w, [eye.x, eye.y, eye.z], [dx / long, dy / long, dz / long], long);
      const hit: V3 = [eye.x + (dx / long) * far, eye.y + (dy / long) * far, eye.z + (dz / long) * far];
      const flat = Math.hypot(hit[0] - at.x, hit[2] - at.z);
      if (what && flat < range && i % 2 === 0) for (const high of [0.35, 0.8, 1.25, 1.7, 2.1]) hang(nearness > 0.6, hit[0], foe.y + high + 0.12 * (dice(i, high) - 0.5), hit[2], way, 0.75 + 0.4 * dice(i, high * 3));
      return what ? flat : WATCH.range;
    });
    const seen = (aside: number): number => reach[Math.round(((aside / half + 1) / 2) * (RAYS - 1))] ?? 0;
    const floor = (x: number, z: number): number | null => {
      const under = footing(w, { x, y: at.y + 1, z }, 0.6);
      return under && Math.abs(under.y - at.y) < 1.6 ? under.y + 0.035 : null;
    };
    const ends = [-half, 0, half].flatMap((a) => [1, range].map((d) => [at.x + Math.sin(yaw + a) * d, at.z + Math.cos(yaw + a) * d] as const));
    const [x0, x1, z0, z1] = [Math.min(...ends.map(([x]) => x)), Math.max(...ends.map(([x]) => x)), Math.min(...ends.map(([, z]) => z)), Math.max(...ends.map(([, z]) => z))];
    const gap = flatGap(at, w.hero);
    for (let i = Math.floor(x0 / CELL); i <= x1 / CELL; i++) for (let j = Math.floor(z0 / CELL); j <= z1 / CELL; j++) {
      const [x, z] = [(i + 0.2 + 0.6 * dice(i, j)) * CELL, (j + 0.2 + 0.6 * dice(j, i + 7)) * CELL];
      const [dx, dz] = [x - at.x, z - at.z];
      const far = Math.hypot(dx, dz);
      const own = Math.atan2(dx, dz);
      const aside = Math.atan2(Math.sin(own - yaw), Math.cos(own - yaw));
      const inside = (half - Math.abs(aside)) * far;
      if (inside < 0.02 || far < WATCH.blind || far > Math.min(range, seen(aside) - 0.1)) continue;
      const y = floor(x, z);
      if (y === null) continue;
      // The light runs along the cone towards him, and is with him when the beam comes.
      const hot = nearness > 0 && far < 1 + gap * nearness * 1.05;
      const big = smooth(0, 0.22, inside) * (0.72 + 0.5 * dice(i + 3, j)) * (0.9 + 0.12 * Math.sin(dream * 5 + i * 2 + j)) * (hot ? 1.05 : 1);
      lay(hot, x, y, z, own + 0.25 * (dice(i, j + 5) - 0.5), Math.max(0.3, big), Math.max(0.3, big * 0.95));
    }
    // Where it ends: he can stand on this side of the line.
    const glow = 1;
    for (const side of [-1, 1]) {
      const way = yaw + side * half;
      const long = Math.min(range, seen(side * half));
      for (let far = WATCH.blind + 0.1; far < long - 0.2; far += 0.8) {
        const to = Math.min(long, far + 0.74);
        const [a, b] = [floor(at.x + Math.sin(way) * far, at.z + Math.cos(way) * far), floor(at.x + Math.sin(way) * to, at.z + Math.cos(way) * to)];
        if (a !== null && b !== null) quick.beam([at.x + Math.sin(way) * far, a, at.z + Math.cos(way) * far], [at.x + Math.sin(way) * to, b, at.z + Math.cos(way) * to], 0.028 + 0.022 * nearness, EMBER, glow);
      }
      // The light in the air comes down on that edge before him, where he sees both meet.
      const air = Math.min(long, Math.max(WATCH.blind, gap * 0.55));
      const [x, z] = [at.x + Math.sin(way) * air, at.z + Math.cos(way) * air];
      quick.beam([eye.x, eye.y, eye.z], [x, (floor(x, z) ?? at.y - 0.6) + 0.005, z], 0.007, EMBER, 0.55 * (1 - 0.67 * smooth(0, 0.2, nearness)));
    }
    const last = Array.from({ length: 6 }, (_, i) => ((i + 0.5) / 6) * 2 - 1);
    if (shines > 0.9) for (const k of last) {
      if (seen(k * half) < WATCH.range) continue;
      const way = yaw + k * half;
      const [x, z] = [at.x + Math.sin(way) * WATCH.range, at.z + Math.cos(way) * WATCH.range];
      const y = floor(x, z);
      if (y !== null) quick.box([x, y, z], [0.42, 0.02, 0.03], EMBER, glow, [0, way, 0]);
    }
    // Dust that drifts through it.
    for (let i = 0; i < 12; i++) {
      const life = share(dream * 0.21 + i * 0.381);
      const aside = (dice(i, Math.floor(dream * 0.21 + i * 0.381)) * 2 - 1) * half * 0.85;
      const far = 1.6 + life * 7.5;
      if (far > seen(aside) - 0.2) continue;
      const down = eye.y + (at.y + 0.3 - eye.y) * (far / WATCH.range) + 0.3 * Math.sin(i * 5 + dream * 1.3) * (far / WATCH.range);
      const wide = 0.026 * Math.sin(Math.PI * life);
      quick.box([at.x + Math.sin(yaw + aside) * far, down, at.z + Math.cos(yaw + aside) * far], [wide, wide, wide], HOT, 0.9, [i, dream * 2 + i, 0]);
    }
  };

  /** Metres between the lens and the beam. */
  const CLEAR = 0.25;
  const beam = (w: World, foe: Foe<Dish>, eye: Spot, t: number, dream: number, dt: number): void => {
    if (t < BEAM.from * 0.6 || t > BEAM.until) return;
    const [x, y, z] = foe.own.ends;
    const wide = smooth(BEAM.from * 0.6, BEAM.from, t) * (1 - smooth(BEAM.until - 0.12, BEAM.until, t));
    const from: V3 = [eye.x, eye.y, eye.z];
    const way = new THREE.Vector3(x - eye.x, y - eye.y, z - eye.z);
    const long = way.length() || 1;
    way.divideScalar(long);
    const side = new THREE.Vector3(way.z, 0, -way.x).normalize();
    const high = new THREE.Vector3().crossVectors(way, side);
    // It begins before the lens, joined to it by a thread only: the eye is where to shoot now, and has to be seen.
    const starts = Math.min(CLEAR, long * 0.5);
    const on = (far: number): V3 => [eye.x + way.x * far, eye.y + way.y * far, eye.z + way.z * far];
    quick.beam(from, on(starts), 0.016 * wide, EMBER, 1.6);
    quick.beam(on(starts), [x, y, z], (0.055 + 0.012 * Math.sin(dream * 90)) * wide, WHITE, 2.6);
    // Two strands wind about it, and knots of light run down along it.
    const parts = Math.min(22, Math.ceil((long - starts) / 0.5));
    for (const strand of [0, Math.PI]) {
      const winds = (i: number): V3 => {
        const far = starts + (i / parts) * (long - starts);
        const a = strand + far * 2.6 - dream * 24;
        const r = 0.085 * wide * smooth(starts, starts + 0.5, far);
        return [eye.x + way.x * far + (side.x * Math.cos(a) + high.x * Math.sin(a)) * r, eye.y + way.y * far + high.y * Math.sin(a) * r, eye.z + way.z * far + (side.z * Math.cos(a) + high.z * Math.sin(a)) * r];
      };
      for (let i = 0; i < parts; i++) quick.beam(winds(i), winds(i + 1.05), 0.034 * wide, EMBER, 1.2);
    }
    for (let i = 0; i < 5; i++) {
      quick.box(on(starts + share(dream * 2.2 + i / 5) * (long - starts)), [0.15 * wide, 0.15 * wide, 0.15 * wide], EMBER, 1.2, [dream * 11 + i, dream * 9, i]);
    }
    // Where it ends the roof burns, and what it has crossed glows on for a while.
    const waits = (cooked.get(foe.id) ?? 0) - dt;
    cooked.set(foe.id, waits > 0 ? waits : 0.045);
    if (waits > 0) return;
    burst([x, y + 0.03, z], 2, dice(dream) < 0.5 ? HOT : EMBER, 3.2, 0.05);
    const under = footing(w, { x, y: y + 0.2, z }, 0.4);
    if (under && Math.abs(under.y - y) < 0.2) scorches.push({ x: x + (dice(dream, 1) - 0.5) * 0.14, y: under.y + 0.04, z: z + (dice(dream, 2) - 0.5) * 0.14, t: 0, turn: dice(dream, 3) * Math.PI, size: 0.8 + 0.5 * dice(dream, 4) });
    if (scorches.length > 90) scorches.shift();
  };

  const smokes = (from: V3, much: number, dream: number, seed: number): void => {
    for (let i = 0; i < 6; i++) {
      const life = share(dream * 0.75 + i / 6 + seed);
      const wide = (0.05 + 0.13 * life) * much * Math.sin(Math.PI * Math.min(1, life * 1.15));
      if (wide > 0.01) quick.box([from[0] + 0.12 * Math.sin(i * 2.1 + life * 3), from[1] + life * 0.85, from[2] + 0.12 * Math.cos(i * 1.7 + life * 2)], [wide, wide * 0.8, wide], scale(SMOKE, 0.8 + 0.5 * dice(i)), 0, [life * 2 + i, i, life]);
    }
  };

  return {
    show({ w, k, dream, dt }) {
      dim.clear();
      bright.clear();
      const here = w.foes.filter(({ who }) => who === "dish") as Foe<Dish>[];
      for (const id of heard.keys()) if (!here.some((foe) => foe.id === id)) heard.delete(id);
      for (const foe of here) {
        const act = actOf(foe);
        const t = listen(foe, act, act === "puzzled" ? foe.own.lost : act === "idle" || act === "walk" ? null : foe.t, dt);
        const seen: Foe<Dish> = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        const stance: Stance | undefined = STANCES.get(foe.id)?.(act, t);
        const eye = lensOf(seen, w);
        if (foe.mood === "chase" || foe.mood === "windup") cone(w, foe, eye, seen, foe.mood === "windup" ? smooth(0.06, WATCH.holds, foe.t) : 0, dream);
        if (act === "windup" && t > 0.4 && Math.sin(dream * 70) > -0.4) {
          const way = foe.heading + foe.own.look;
          const far = flatGap(foe, w.hero);
          quick.beam([eye.x, eye.y, eye.z], [seen.x + Math.sin(way) * far, w.hero.y + 0.9, seen.z + Math.cos(way) * far], 0.012 + 0.028 * smooth(0.4, 0.8, t), HOT, 0.95);
        }
        if (act === "beam") beam(w, foe, eye, t, dream, dt);
        if (!stance) continue;
        const spot = (p: V3): V3 => {
          const at = ahead(seen, p[2], p[0], p[1]);
          return [at.x, at.y, at.z];
        };
        if (act === "rest") smokes(spot(onHead(stance, EYE)), 1 - 0.6 * smooth(0.6, 0.8, t) - 0.4 * smooth(1, 1.5, t), dream, foe.id * 0.31);
        if (act === "stagger" || act === "flinch") {
          const waits = (cooked.get(foe.id) ?? 0) - dt;
          cooked.set(foe.id, waits > 0 ? waits : 0.09);
          if (waits <= 0 && t < 1.1) burst(spot(act === "flinch" || dice(dream) < 0.4 ? onBody(stance, PLATE) : onHead(stance, EYE)), 3, AMBER, 2.8, 0.045);
          if (act === "stagger") smokes(spot(onHead(stance, EYE)), smooth(0.1, 0.4, t) * (1 - smooth(1.1, 1.4, t)), dream, 0.2);
        }
      }
      for (let i = scorches.length - 1; i >= 0; i--) {
        const one = scorches[i]!;
        one.t += dt;
        if (one.t > 1.7) scorches.splice(i, 1);
        else lay(one.t < 0.6, one.x, one.y, one.z, one.turn, one.size * (1 - smooth(0.5, 1.7, one.t)) + 0.05);
      }
      for (let i = dying.length - 1; i >= 0; i--) {
        const one = dying[i]!;
        const was = one.t;
        one.t += dt;
        if (was < 0.55 && one.t >= 0.55) {
          sound("pursuer-slam", one, 0.8, 1.35);
          sound("boss-slump", one, 1, 1.1);
          burst([one.x, one.y + 0.1, one.z], 18, DUST, 4, 0.1, 5);
          shake(0.6);
        }
        if (was < 0.79 && one.t >= 0.79) sound("stone", one, 1, 0.7);
        if (one.t > 1) dying.splice(i, 1);
      }
      dim.show();
      bright.show();
    },
    happen(event) {
      if (event.kind === "fall" && event.who === "dish") {
        if (event.by !== "away") dying.push({ x: event.x, y: event.y, z: event.z, t: 0 });
        return false;
      }
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "dish";
      if (event.kind !== "own" || !event.what.startsWith("dish-")) return false;
      if (event.what === "dish-clang") sound("weapon-switch", event, 0.7, 1.6);
      if (event.what === "dish-breaks") {
        burst([event.x, event.y, event.z], 22, AMBER, 5, 0.07);
        sound("weak", event, 1.2, 0.7);
        shake(0.5);
      }
      return true;
    },
  };
};
