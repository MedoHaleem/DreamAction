import * as THREE from "three";
import { CALL } from "../../../src/levels/meets/pharmacy";
import { ROUND } from "../../../src/levels/places/pharmacy-rules";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { DUST, LIGHT, odd, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import type { Kit } from "../things";
import { held, mix, smooth } from "./camera";
import { ALL_DRAWERS } from "./pharmacy-hall";
import { slip } from "./pharmacy-models";

/** The slips of paper: they fly up out of the drawers, circle under the dome in three arms, hang still like stars, close over the counter like a fist, and are blown away. */

const HIM = { x: 0, z: 176 } as const;
const PAPERS = 1060;
/** So many of them are modelled and written on; the others are strokes. */
const MODELLED = 230;
const ARMS = 3;

/** The clock of the swarm: it gathers speed, and stops on the instant. */
export const whirlAt = (t: number): number => Math.min(t, CALL.stops) + 0.012 * Math.max(0, Math.min(t, CALL.bursts) - CALL.stops);
/** Radians by which the arms have turned by a second of that clock. */
const turned = (u: number): number => {
  const k = Math.max(0, u - CALL.drawers[2]);
  return 0.5 * k + 0.2 * k * k;
};
/** How wide the swarm may be at a height: the glass closes over it. */
const roomAt = (y: number): number => (y < 7 ? 11.8 : 12.4 * Math.sqrt(Math.max(0.01, 1 - ((y - 7) / 6.2) ** 2)) - 0.6);

interface Paper {
  from: V;
  born: number;
  /** 0 beside him on the floor, 1 under the lantern. */
  up: number;
  arm: number;
  off: number;
  wide: number;
  size: number;
}
const papers: readonly Paper[] = Array.from({ length: PAPERS }, (_, i) => {
  const { at, opens } = ALL_DRAWERS[Math.floor(odd(i, 1) * ALL_DRAWERS.length)]!;
  const [dx, dz] = [-at[0] / ROUND.r, (ROUND.z - at[2]) / ROUND.r];
  return {
    from: [at[0] + dx * 0.4, at[1] + 0.1, at[2] + dz * 0.4], born: opens + 0.05 + 0.55 * odd(i, 2) ** 1.5, up: odd(i, 3), arm: i % ARMS,
    off: (odd(i, 4) + odd(i, 5) + odd(i, 6) - 1.5) * 0.38, wide: (odd(i, 7) + odd(i, 8) - 1) * 0.9, size: 0.75 + 0.6 * odd(i, 9),
  };
});
/** A point on an arm: from beside him it winds up and out along the wall, and in again under the glass. */
export function onArm(arm: number, up: number, u: number, off = 0, wide = 0): V {
  const y = 0.7 + 11.7 * up ** 1.08;
  // Under the glass it winds in again, to the middle.
  const r = Math.max(0.7, Math.min(roomAt(y), 2.1 + 12.5 * up ** 0.8) * (1 - 0.8 * smooth(0.62, 1, up)) + wide * (0.5 + 1.1 * up) * (1 - 0.5 * smooth(0.7, 1, up)));
  const a = (arm / ARMS) * TAU + 7.4 * up + turned(u) * (1.5 - 0.5 * up) + off;
  // Its foot stands around him, its top under the lantern.
  const lean = smooth(0, 0.62, up);
  return [Math.sin(a) * r, y, mix(HIM.z, ROUND.z, lean) + Math.cos(a) * r];
}
function placeOf({ from, born, up, arm, off, wide }: Paper, u: number): V | null {
  const age = u - born;
  if (age <= 0) return null;
  const goal = onArm(arm, up, u, off, wide);
  const joins = smooth(0, 0.95, age);
  if (joins >= 1) return goal;
  // Out of the drawer it shoots towards the middle and up, then the wind has it.
  const out = 1 - Math.exp(-age * 3.2);
  const [fx, fy, fz] = [mix(from[0], from[0] * 0.55, out), from[1] + 1.7 * out, mix(from[2], ROUND.z + (from[2] - ROUND.z) * 0.55, out)];
  // Round the hall and never straight through it.
  const [a0, r0] = [Math.atan2(fx, fz - ROUND.z), Math.hypot(fx, fz - ROUND.z)];
  const [a1, r1] = [Math.atan2(goal[0], goal[2] - ROUND.z), Math.hypot(goal[0], goal[2] - ROUND.z)];
  const way = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
  const [a, r] = [a0 + way * joins, mix(r0, r1, joins)];
  return [Math.sin(a) * r, mix(fy, goal[1], joins), ROUND.z + Math.cos(a) * r];
}
/** His face, while he stands in the counter, and that of the banisher. Nothing flies between them and the lens. */
const FACE: V = [0, 6.4, 179.9];
const HEAD: V = [HIM.x, 1.72, HIM.z];
function clearOf(face: V, [x, y, z]: V, eye: V, near: number, far: number, behind: number): number {
  const [dx, dy, dz] = [face[0] - eye[0], face[1] - eye[1], face[2] - eye[2]];
  const k = ((x - eye[0]) * dx + (y - eye[1]) * dy + (z - eye[2]) * dz) / (dx * dx + dy * dy + dz * dz);
  return k > behind ? 1 : smooth(near, far, Math.hypot(x - eye[0] - dx * k, y - eye[1] - dy * k, z - eye[2] - dz * k) / Math.max(0.4, k));
}
/** In the held breath each has its own place: rows of them, one ring over another, as stars would be if somebody had put them up. */
const STARS: readonly V[] = (() => {
  const list: V[] = [];
  for (let level = 0; level < 10; level++) {
    const y = 2.1 + level;
    for (let r = 2.6 + (level % 2) * 0.9; r < roomAt(y) - 0.2; r += 2) {
      const count = Math.round((TAU * r) / 2);
      for (let i = 0; i < count; i++) {
        const a = ((i + (level % 2) / 2) / count) * TAU;
        const at: V = [Math.sin(a) * r, y, ROUND.z + Math.cos(a) * r];
        // The one that falls has room around it, and so has he.
        if (Math.hypot(at[0], at[2] - 177.2) > 1.7) list.push(at);
      }
    }
  }
  // Mixed, so that those which are modelled hang everywhere.
  return list.map((at, i) => ({ at, by: odd(i, 16) })).sort((a, b) => a.by - b.by).map(({ at }) => at).slice(0, PAPERS);
})();
const FIST: V = [0, 2.2, 180.75];
/** On its way into the fist: round and round, closer and closer, faster and faster. `k` is 0..1. */
export function closing([x, y, z]: V, k: number, i: number): V {
  const e = held(k * 1.12 - 0.12 * odd(i, 17));
  const [r, a] = [Math.hypot(x, z - FIST[2]), Math.atan2(x, z - FIST[2])];
  const [near, turn] = [mix(r, 0.35 + 0.9 * odd(i, 18), e ** 2.1), a + 3.6 * e ** 1.7];
  return [Math.sin(turn) * near, mix(y, FIST[1] + 1.6 * (odd(i, 19) - 0.5), e ** 1.5), FIST[2] + Math.cos(turn) * near];
}
const CLOSES = CALL.clench - CALL.bursts;
/** As his head comes down on him, all that flies drops dead. */
const DROPS = CALL.stacks[4];
/** What lies on the floor `far` metres from a blow leaps up as it comes by, once: its height, and how far it is carried on. */
function leaps(t: number, far: number, hard: number, i: number): readonly [up: number, on: number] {
  const since = t - far / 15;
  if (since <= 0) return [0, 0];
  const up = (2.4 + 4.4 * odd(i, 14)) * hard * since - 5.6 * since * since;
  return [Math.max(0, up), 0.9 * odd(i, 24) * hard * (1 - Math.exp(-Math.min(since, 1.1) * 2.5))];
}
/** Where the blow has thrown it by then: away from the counter and up; and from `DROPS` on straight down. A few stick to the wall. */
function blown(p: V, t: number, i: number): V {
  const falls = Math.max(0, t - DROPS - 0.09 * odd(i, 25));
  const since = t - CALL.clench - falls;
  const [dx, dy, dz] = [p[0], p[1] - 1.2, p[2] - FIST[2]];
  const far = Math.hypot(dx, dy, dz) || 1;
  const out = (5 + 8 * odd(i, 11)) * (1 - Math.exp(-since * 4.2));
  const turn = 0.5 * (1 - Math.exp(-since * 1.6));
  const [x, z] = [dx * (1 + out / far), dz * (1 + out / far)];
  const a = Math.atan2(x, z) + turn;
  const high = Math.min(12.4, p[1] + (0.35 + 0.65 * (dy / far)) * out * 0.8 - (0.2 + 0.36 * odd(i, 12)) * since ** 1.6);
  const room = Math.min(12.4, Math.hypot(x, z), roomAt(high) + 0.4);
  if (falls > 0 && room > 9.5 && high > 1.4 && high < 6 && i % 3 === 0) {
    const r = mix(room, 12.95, smooth(0, 0.14, falls));
    return [Math.sin(a) * r, high - 0.12 * falls, ROUND.z + Math.cos(a) * r];
  }
  const y = Math.max(0.04, high - 2.5 * falls - 11 * falls * falls);
  if (y > 0.04) return [Math.sin(a) * room, y, ROUND.z + Math.cos(a) * room];
  const spot: V = [Math.sin(a) * room, y, ROUND.z + Math.cos(a) * room];
  // The ring of the bell goes through it, and then he comes down on the floor.
  const [rung, on] = leaps(t - CALL.slams, Math.hypot(spot[0], spot[2] - 178.7), 1, i);
  const [shaken] = leaps(t - CALL.lands, Math.hypot(spot[0], spot[2] - 188.9), 0.55, i + 7);
  const wide = Math.min(12.4, room + on);
  return [Math.sin(a) * wide, y + rung + shaken, ROUND.z + Math.cos(a) * wide];
}

const WHITE = hex("#f1f4ff");
const CREAM = hex("#ffe9b8");
const SHADE = hex("#7f9fd6");
/** After the blow it is ash and embers, and no longer paper. */
const ASHES: readonly Rgb[] = ["#7a2526", "#4a2030", "#98341e", "#3f2a3e", "#66282e", "#8a6f6c"].map(hex);

/** Where each of them is in the fist: from there it is thrown. */
const hung: readonly (V | null)[] = papers.map((_, i) => (STARS[i] ? closing(STARS[i]!, 1, i) : null));
/** Where a slip is at a second of the scene. */
function slipAt(i: number, t: number): V | null {
  if (t < CALL.still) return placeOf(papers[i]!, whirlAt(t));
  const star = STARS[i];
  if (!star || t < CALL.bursts) return star ?? null;
  return t < CALL.clench ? closing(star, (t - CALL.bursts) / CLOSES, i) : blown(hung[i]!, t, i);
}

export function createFlock(kit: Kit): { lay(to: Strokes, t: number, eye: V): void; hide(): void } {
  const kinds = [31, 32, 33, 34].map((seed) => kit.thing(slip(seed), Math.ceil(MODELLED / 4) + 2));
  const [at, spin, turn, place, scale] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    lay(to, t, eye) {
      for (const one of kinds) one.clear();
      const u = whirlAt(t);
      const since = t - CALL.bursts;
      const left = 1 - smooth(CALL.lands + 0.3, CALL.ends - 0.03, t);
      const hangs = t >= CALL.still && since <= 0;
      const thrown = t - CALL.clench;
      // Of what is modelled only some goes on after that cut: white paper is too bright for his dark.
      const modelled = thrown >= 0 ? 70 : MODELLED;
      const dead = smooth(DROPS, DROPS + 0.4, t);
      const lamps = t < CALL.back ? 0 : smooth(CALL.lands + 0.1, CALL.ends - 0.3, t);
      if (u > CALL.drawers[0] && left > 0) papers.forEach((paper, i) => {
        const p = slipAt(i, t);
        if (!p) return;
        // Where it was a moment ago; across a cut it was nowhere.
        const before = hangs ? null : slipAt(i, Math.max(t - 0.05, t < CALL.still ? 0 : t < CALL.clench ? CALL.bursts : CALL.clench));
        const q: V = hangs ? [p[0], p[1] - 0.1, p[2]] : before ?? paper.from;
        const [vx, vy, vz] = [(p[0] - q[0]) / 0.05, (p[1] - q[1]) / 0.05, (p[2] - q[2]) / 0.05];
        const fresh = held((u - paper.born) * 9);
        const still = t >= CALL.stops ? 1 : 0;
        const gap = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
        // Whatever would cover the lens is left out, and what would hang before the name.
        if (t >= CALL.leans && t < CALL.back && Math.abs(p[0]) < 2.4 && p[1] > 0.4 && p[2] < 179) return;
        if (t >= CALL.back && Math.abs(p[0] + 0.6) < 2 && p[1] > 1.2 && p[2] > 184) return;
        const clear = t > CALL.turns && t < CALL.back ? Math.min(smooth(3, 6, gap), clearOf(FACE, p, eye, 0.8, 1.4, 1.05)) : hangs ? smooth(4, 7, gap) : since > 0 ? smooth(3, 6, gap) : t > CALL.face && t < CALL.below ? Math.min(smooth(0.9, 2.2, gap), clearOf(HEAD, p, eye, 0.45, 0.8, 3)) : smooth(0.9, 2.2, gap);
        if (clear <= 0) return;
        // Those far up under the glass are made larger, or nobody would see them turn.
        const grown = since > 0 ? 1 : 1 + 0.75 * smooth(4, 11, p[1]);
        const size = 0.34 * paper.size * fresh * left * clear * grown;
        if (i < modelled && hangs) {
          // Upright, and its back to the dark.
          at.compose(place.set(...p), spin.setFromEuler(turn.set(0, Math.atan2(eye[0] - p[0], eye[2] - p[2]) + 0.5 * (odd(i, 13) - 0.5), 0, "XYZ")), scale.setScalar(size));
          kinds[i % 4]!.put(at);
          return;
        }
        const lies = p[1] < 0.05;
        if (i < modelled && thrown >= 0) {
          // Down on the floor it lies flat.
          const [own, up] = [i * 2.4 + 9 * (1 - Math.exp(-thrown * 1.5)), smooth(0.04, 0.4, p[1])];
          const tips = Math.atan2(Math.sin(own + i + Math.PI / 2), Math.cos(own + i + Math.PI / 2));
          at.compose(place.set(...p), spin.setFromEuler(turn.set(-Math.PI / 2 + tips * up, i * 2.1, 0, "YXZ")), scale.setScalar(size * 1.15));
          kinds[i % 4]!.put(at);
          return;
        }
        if (i < modelled) {
          const own = i * 2.4 + 5 * turned(u) * (0.6 + odd(i, 13)) + (since > 0 ? 9 * (1 - Math.exp(-since * 2)) : 0);
          at.compose(place.set(...p), spin.setFromEuler(turn.set(own * 0.7 + i, Math.atan2(vx, vz) + 1.2 + 0.4 * Math.sin(own), own * 0.4 + i * 2, "XYZ")), scale.setScalar(size * 1.15));
          kinds[i % 4]!.put(at);
          return;
        }
        // A stroke along its flight; when all stands still each lies in the air as it was.
        const speed = Math.hypot(vx, vy, vz) || 1;
        const long = hangs ? 0.24 : still && since <= 0 ? 0.5 : thrown > 0 ? 0.42 + 0.9 * Math.exp(-thrown * 4) : since > 0 ? 0.42 + Math.min(1.1, speed * 0.05) : 0.4 + Math.min(0.85, speed * 0.045);
        // Blown away it flies on along its way; then it sinks flat, and rocks.
        const [sinks, round] = [lies ? 1 : smooth(0.5, 1, thrown) * (1 - dead) + 0.75 * smooth(CALL.slams, CALL.slams + 0.1, t), i * 2.4];
        const rocks = lies ? 0 : 0.45 * Math.sin(i + since * 5);
        const gone = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1;
        const [wx, wy, wz] = since > 0 ? [mix((p[0] - q[0]) / gone, Math.cos(round), sinks), mix((p[1] - q[1]) / gone, rocks, sinks), mix((p[2] - q[2]) / gone, Math.sin(round), sinks)] : [vx, vy, vz];
        const by = Math.hypot(wx, wy, wz) || 1;
        const half = long * paper.size * 0.5 * fresh * left * grown;
        const flap = hangs || lies ? 0 : 0.12 * Math.sin(i * 1.7 + 11 * u);
        const side: V = [(wx / by) * half, (wy / by) * half + flap * half, (wz / by) * half];
        const near = 1 - smooth(1.5, 6, Math.hypot(p[0] - HIM.x, p[2] - HIM.z) + p[1] * 0.6);
        const color: Rgb = hangs ? (i % 3 ? SHADE : WHITE) : thrown > 0 ? (lamps > 0.5 && i % 3 ? SHADE : ASHES[i % 6]!) : since > 0 ? (i % 6 ? ASHES[i % 5]! : CREAM) : near > 0.35 && i % 3 ? CREAM : i % 5 === 0 ? SHADE : WHITE;
        const wide = (hangs ? 0.045 : still ? 0.085 : 0.07) * paper.size * fresh * left * clear * grown;
        to.add([p[0] - side[0], p[1] - side[1], p[2] - side[2]], [p[0], p[1] + 0.05 * flap, p[2]], [p[0] + side[0], p[1] + side[1], p[2] + side[2]], wide, color, thrown > 0 ? mix(0.95 + 0.7 * Math.exp(-thrown * 4), lies ? 0.3 : 0.6, dead) + 0.25 * lamps : since > 0 ? 1.2 : hangs ? 0.7 + 0.5 * odd(i, 20) + 0.25 * Math.sin(t * 5 + i * 2.4) : 0.95 + 0.25 * near, i, LIGHT, 0.85);
      });
      for (const one of kinds) one.show();
    },
    hide() {
      for (const one of kinds) {
        one.clear();
        one.show();
      }
    },
  };
}

const WINDS: readonly Rgb[] = ["#2f6fb0", "#1f4f96", "#5fa8c8", "#2a86a0", "#8fc7e8", "#1b3a78"].map(hex);
const REDS: readonly Rgb[] = ["#b01a28", "#5c0f22", "#e8481e", "#7a1426", "#c23020", "#2c0a1c"].map(hex);
/** The wind itself, in broad strokes along the same arms: the whole hall turns. In the held breath there is none. */
export function layWind(to: Strokes, t: number): void {
  const [u, since] = [whirlAt(t), Math.max(0, t - CALL.bursts)];
  const calm = t < CALL.bursts ? 1 - smooth(CALL.stops, CALL.stops + 0.14, t) : 1;
  const comes = smooth(CALL.above - 0.25, CALL.above + 0.7, t) * calm * (1 - smooth(DROPS - 0.05, DROPS + 0.3, t));
  if (comes <= 0) return;
  const closes = held(since / CLOSES);
  const count = 430;
  for (let i = 0; i < count; i++) {
    // They run along the arm and are drawn anew behind it.
    const speed = 0.05 + 0.05 * odd(i, 21);
    const run = odd(i, 22) + turned(u) * speed + since * 0.34;
    const up = 0.03 + 0.97 * (run - Math.floor(run));
    const ends = Math.sin(Math.PI * held(up)) ** 0.5;
    const off = (i % 2 ? 0.55 : 0) + (odd(i, 23) - 0.5) * 1.15;
    const wide = 0.5 + 0.9 * odd(i, 24);
    const swirl = u + since * 1.7;
    const whirls = (d: number): V => onArm(i % ARMS, held(up + d), swirl, off + d * 2.5, wide);
    const at = closes > 0 && closes < 1 ? (d: number): V => closing(whirls(d), closes, i) : whirls;
    const long = 0.035 + 0.03 * odd(i, 25);
    const thick = (0.07 + 0.17 * odd(i, 26) ** 2) * comes * ends * (closes < 1 ? 1 : 0.8);
    const red = t >= CALL.bursts;
    // Once he stands there the storm is behind him, and nothing hangs between him and the lens.
    if (closes >= 1 && at(0)[2] < 182.5) continue;
    to.add(at(-long), at(0), at(long), thick, (red ? REDS : WINDS)[i % 6]!, red ? 0.8 : 0.62, i + 2000, i % 3 ? LIGHT : DUST, 0.6);
  }
}
