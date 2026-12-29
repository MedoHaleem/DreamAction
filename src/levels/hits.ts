import { SPELLS, UPGRADED_SPELLS } from "../arena/cards";
import { type Bounce, divePostureHeight, GUN, lookOf, type Mark, toDrum, type V3 } from "../arena/banisher";
import type { Row, Shape } from "../arena/shape";
import { WEAPON_UPGRADE_TUNE } from "../arena/upgrades";
import { type Weapon, weaponStats } from "../arena/weapons";
import { isBetween, kindOf } from "./bars";
import { deal } from "./blows";
import { castRay, facing, type Floor, isClear, type Wall } from "./ground";
export { isMoving } from "./minds";
import { type Banisher, type Blow, chance, clamp, type Cluster, floorAt, type Foe, isMark, type ResonanceArc, sees, type Spot, type Volume, type World } from "./world";

/** Where nightmares can be met, and what a shot does to them. */

const NONE: Row = [1, 0, 0, 1, 0, 0, 0];
function rowAt(shape: Shape | undefined, t: number | null): Row {
  if (!shape) return NONE;
  const at = shape.seconds > 0 ? clamp((t ?? 0) / shape.seconds, 0, 1) * (shape.rows.length - 1) : 0;
  const [from, to, k] = [shape.rows[Math.floor(at)]!, shape.rows[Math.ceil(at)]!, at % 1];
  return from.map((v, i) => v + (to[i]! - v) * k) as unknown as Row;
}

/** Its measured shape right now: weak spot up and out, lowest and highest, and how far its three thirds stand out. */
export function rowOf(w: World, foe: Foe): Row {
  const { shapes, doing, tune, swells } = kindOf(foe);
  if (swells) return rowAt(shapes[doing(foe, w).act] ?? shapes.idle, doing(foe, w).t).map((v) => v * swells(foe)) as unknown as Row;
  const { act, t } = doing(foe, w);
  const [still, back] = [shapes[`${act} still`], shapes[`${act} back`]];
  if (!still || !back) return rowAt(shapes[act] ?? shapes.idle, t);
  // What leans into its speed was measured at three of them.
  const fast = foe.pace.ahead / tune.speed;
  const [to, k] = fast >= 0 ? [shapes[act]!, Math.min(1, fast)] : [back, Math.min(1, -fast / 0.5)];
  return still.rows[0]!.map((v, i) => v + (to.rows[0]![i]! - v) * k) as unknown as Row;
}

/** The middle of its weak spot, or of its body while that is hidden. */
export function weakOf(w: World, foe: Foe): V3 {
  const { volumes } = kindOf(foe);
  if (volumes) {
    const list = volumes(foe, w);
    const one = list.find(({ weak, piece }) => weak && piece === undefined) ?? list.find(({ piece }) => piece !== undefined) ?? list.reduce<Volume | null>((a, b) => (!a || b.r > a.r ? b : a), null);
    return one ? [one.x, one.y, one.z] : [foe.x, foe.y + 1, foe.z];
  }
  const [up, out] = rowOf(w, foe);
  return [foe.x + Math.sin(foe.heading) * out, foe.y + up, foe.z + Math.cos(foe.heading) * out];
}

export const isAloft = (foe: Foe): boolean => foe.mood === "rise" || isBetween(foe) || (kindOf(foe).aloft?.(foe) ?? false);

export interface ReachOptions {
  /** Symmetric vertical window `|foe.y - at.y| <= height`. Omit when using `bodySpan` or no height check. */
  height?: number;
  /** Asymmetric vertical check matching blast spheres: `at.y` lies within `[foe.y - radius, foe.y + tall + radius]`. */
  bodySpan?: boolean;
  /** When true (default), adds each foe's `tune.radius` to `radius`. Set false for center-to-center range checks. */
  includeRadius?: boolean;
  /** Fallback direction yaw when a foe sits directly on `at` (`far <= 1e-6`). Defaults to `0`. */
  heading?: number;
}

export interface Reached {
  foe: Foe;
  /** Flat distance from `at` to `foe`'s center. */
  far: number;
  /** Unit flat vector from `at` to `foe`, or `[sin(heading), 0, cos(heading)]` when `far <= 1e-6`. */
  way: V3;
}

/**
 * Snapshots reachable foes around `at`, excluding held and aloft foes and applying the caller's vertical window.
 * Safe to mutate or remove foes while iterating because `w.foes` is snapshotted first.
 */
export function* foesInReach(w: World, at: Spot, radius: number, opts: ReachOptions = {}): Generator<Reached> {
  const { height, bodySpan = false, includeRadius = true, heading = 0 } = opts;
  for (const foe of [...w.foes]) {
    if (foe.mood === "held" || isAloft(foe)) continue;
    const { tall, radius: foeRadius } = kindOf(foe).tune;
    if (bodySpan) {
      if (at.y < foe.y - radius || at.y > foe.y + tall + radius) continue;
    } else if (height !== undefined && Math.abs(foe.y - at.y) > height) continue;
    const [dx, dz] = [foe.x - at.x, foe.z - at.z];
    const far = Math.hypot(dx, dz);
    if (far > radius + (includeRadius ? foeRadius : 0)) continue;
    yield { foe, far, way: far > 1e-6 ? [dx / far, 0, dz / far] : [Math.sin(heading), 0, Math.cos(heading)] };
  }
}

function distToSegment(p: V3, a: V3, b: V3): number {
  const [abx, aby, abz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-8) return Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
  const t = clamp(((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / lenSq, 0, 1);
  return Math.hypot(p[0] - (a[0] + abx * t), p[1] - (a[1] + aby * t), p[2] - (a[2] + abz * t));
}

export interface ClearBoltsOptions {
  /** Emit `{ kind: "bolt", what: "broken" }` for each cleared bolt. */
  announce?: boolean;
  /** Optional symmetric vertical window `|bolt.y - at.y| <= height` (radial mode only). */
  height?: number;
  /** Include each bolt's radius `bolt.r` in the clear threshold. */
  includeRadius?: boolean;
  /** Clear bolts within `radius` (+ `bolt.r` when `includeRadius`) of this 3D line segment instead of flat distance to `at`. */
  segment?: readonly [V3, V3];
}

/** Removes enemy bolts, but none of the level's marks, within `radius` of `at` (or of `segment`), optionally emitting `"broken"` events. */
export function clearBolts(w: World, at: Spot, radius: number, opts: ClearBoltsOptions = {}): void {
  const { announce = false, height, includeRadius = false, segment } = opts;
  const kept = [];
  for (const bolt of w.bolts) {
    const limit = radius + (includeRadius ? bolt.r : 0);
    const hit = !isMark(bolt) && (segment
      ? distToSegment([bolt.x, bolt.y, bolt.z], segment[0], segment[1]) <= limit
      : Math.hypot(bolt.x - at.x, bolt.z - at.z) <= limit && (height === undefined || Math.abs(bolt.y - at.y) <= height));
    if (hit) {
      if (announce) w.events.push({ kind: "bolt", bolt: bolt.kind, what: "broken", x: bolt.x, y: bolt.y, z: bolt.z });
    } else {
      kept.push(bolt);
    }
  }
  w.bolts = kept;
}

function toBall(o: V3, d: V3, { x, y, z }: { x: number; y: number; z: number }, r: number): number {
  const [ox, oy, oz] = [o[0] - x, o[1] - y, o[2] - z];
  const c = ox * ox + oy * oy + oz * oz - r * r;
  if (c < 0) return 0;
  const b = ox * d[0] + oy * d[1] + oz * d[2];
  const root = b * b - c;
  if (root < 0) return Infinity;
  const t = -b - Math.sqrt(root);
  return t >= 0 ? t : Infinity;
}

interface Met {
  far: number;
  weak: boolean;
  worth: number;
  piece: string | null;
}
/** Where a ray meets one nightmare. */
function meets(w: World, foe: Foe, from: V3, way: V3, wider: number): Met {
  const { tune, volumes, veils } = kindOf(foe);
  const best: Met = { far: Infinity, weak: false, worth: 1, piece: null };
  if (volumes) {
    let weak = Infinity;
    let piece: string | null = null;
    for (const ball of volumes(foe, w)) {
      const far = toBall(from, way, ball, ball.r + wider);
      if ((ball.weak || ball.piece !== undefined) && far < weak) [weak, piece] = [far, ball.piece ?? null];
      if (far < best.far) Object.assign(best, { far, worth: ball.worth ?? 1 });
    }
    // A weak spot counts when it lies on the ray, unless something that shots bounce off lies well before it.
    if (weak < Infinity && (weak <= best.far + 0.5 || best.worth > 0)) Object.assign(best, { far: Math.min(weak, best.far), weak: true, worth: 1, piece });
    return best;
  }
  const [weakUp, weakOut, low, high, ...thirds] = rowOf(w, foe);
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const tall = (high - low) / 3;
  const body = Math.min(...thirds.map((out, i) => toDrum(from, way, foe.x + sin * out, foe.z + cos * out, tune.radius + wider, foe.y + low + tall * i, foe.y + low + tall * (i + 1) + (i === 2 ? wider : 0))));
  const open = (foe.lit ?? 0) > w.time || (!veils?.(foe) && (tune.faces === 0 || (way[0] * sin + way[2] * cos) * tune.faces < 0.1));
  const weak = open ? toBall(from, way, { x: foe.x + sin * weakOut, y: foe.y + weakUp, z: foe.z + cos * weakOut }, tune.weakRadius + wider) : Infinity;
  return { far: Math.min(body, weak), weak: weak < Infinity, worth: 1, piece: null };
}

interface Hit extends Met {
  foe: Foe | null;
  bolt: number | null;
  stone: boolean;
  what: Floor | Wall | null;
}
function trace(w: World, foes: readonly Foe[], from: V3, way: V3, range: number, wider = 0): Hit {
  const { far, what } = castRay(w, from, way, range);
  const hit: Hit = { far, foe: null, bolt: null, weak: false, worth: 1, piece: null, stone: what !== null, what };
  for (const foe of foes) {
    if (isAloft(foe)) continue;
    const met = meets(w, foe, from, way, wider);
    if (met.far < hit.far) Object.assign(hit, met, { foe, stone: false });
  }
  for (const bolt of w.bolts) {
    if (bolt.health === null) continue;
    const met = toBall(from, way, bolt, bolt.r + wider + 0.1);
    if (met < hit.far) Object.assign(hit, { far: met, foe: null, bolt: bolt.id, stone: false, weak: true, worth: 1, piece: null });
  }
  return hit;
}

/** Radians by which his shots stray at most while his hands shake. */
const SHAKEN = 0.05;

/** Metres a shot of the Mirror still flies after each wall it goes off. */
const BANK = 16;

/** Where a shot leaves the barrel. */
export function muzzleOf({ x, y, z, yaw, pitch, diving }: Banisher, hand: "right" | "left" = "right"): V3 {
  const [fx, fy, fz] = lookOf(yaw, pitch);
  const up = 0.48 + 1.02 * divePostureHeight(diving) + (diving?.y ?? 0);
  const side = hand === "left" ? 1 : -1;
  return [x + fx * 0.85 + side * Math.cos(yaw) * 0.12, y + up + fy * 0.85, z + fz * 0.85 - side * Math.sin(yaw) * 0.12];
}

/** Where one grain goes: the last place, and before it everybody it went through. */
function flight(w: World, start: V3, from: V3, way: V3, own: Weapon): { to: V3; hit: Hit }[] {
  const on = (o: V3, d: V3, far: number): V3 => [o[0] + d[0] * far, o[1] + d[1] * far, o[2] + d[2] * far];
  const list: { to: V3; hit: Hit }[] = [];
  let left: readonly Foe[] = w.foes;
  for (;;) {
    let hit = trace(w, left, start, way, GUN.range);
    // A near miss counts for the player, though never as a shot at the weak spot and never through stone.
    if (!hit.foe && hit.bolt === null && own.forgive && list.length === 0) {
      const almost = trace(w, left, start, way, GUN.range, own.forgive);
      if (almost.foe) hit = { ...almost, weak: false };
      else if (almost.bolt !== null) hit = almost;
    }
    let to = on(start, way, hit.far);
    // Close to the barrel something may stand in the way that the camera looks past.
    const gap: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const far = Math.hypot(...gap) || 1;
    const straight: V3 = [gap[0] / far, gap[1] / far, gap[2] / far];
    const first = trace(w, left, from, straight, Math.min(far - 0.05, GUN.muzzleReach));
    if (first.foe || first.stone) {
      hit = first;
      to = on(from, straight, first.far);
    }
    list.push({ to, hit });
    if (!hit.foe || !own.pierces) return list;
    if (own.pierceRange !== undefined && hit.far > own.pierceRange) return list;
    left = left.filter((foe) => foe !== hit.foe);
  }
}

/** What a burst does to the pieces of a boss that lie in it: all of them at once, which nothing else can. */
function burstOn(w: World, foe: Foe, [x, y, z]: V3, radius: number, points: number, but: string | null = null): Record<string, number> | null {
  const { boss, volumes } = kindOf(foe);
  if (!boss || !volumes) return null;
  const pieces: Record<string, number> = {};
  for (const ball of volumes(foe, w)) {
    if (ball.piece === undefined || ball.piece === but) continue;
    const far = Math.max(0, Math.hypot(ball.x - x, ball.y - y, ball.z - z) - ball.r);
    if (far <= radius) pieces[ball.piece] = Math.max(pieces[ball.piece] ?? 0, points * (1 - 0.4 * (far / radius)));
  }
  return Object.keys(pieces).length > 0 ? pieces : null;
}

function applyRadialDamage(
  w: World,
  sx: number,
  sy: number,
  sz: number,
  radius: number,
  damage: number,
  push: number,
  middle: V3,
  exclude?: Foe | null,
  taper = true,
): { landed: boolean; stars: number } {
  const { body } = SPELLS.gain;
  const from: V3 = [sx - middle[0] * 0.12, sy - middle[1] * 0.12, sz - middle[2] * 0.12];
  let landed = false;
  let stars = 0;
  const flat = Math.hypot(middle[0], middle[2]) || 1;
  const heading = Math.atan2(middle[0], middle[2]);
  for (const { foe, far, way } of foesInReach(w, { x: sx, y: sy, z: sz }, radius, { bodySpan: true, heading })) {
    const { boss, tune } = kindOf(foe);
    if (foe === exclude) continue;
    // Walls and floors keep it off: it takes a clear way to his middle or to his head.
    if (![0.5, 0.9].some((high) => isClear(w, from, [foe.x, foe.y + tune.tall * high, foe.z]))) continue;
    landed = true;
    const frac = taper ? 0.6 - 0.4 * Math.min(1, far / radius) : 1;
    const nx = far > 1e-6 ? way[0] : middle[0] / flat;
    const nz = far > 1e-6 ? way[2] : middle[2] / flat;
    const raw = damage * frac;
    const pieces = burstOn(w, foe, [sx, sy, sz], radius, damage);
    const pushed = push > 0 ? push * (0.5 + 0.5 * (1 - Math.min(1, far / radius))) : null;
    const { points } = deal(w, foe, "burst", { points: raw, way: [nx, 0, nz], ...(pushed !== null && { push: pushed }), ...(pieces && { pieces }) });
    stars += points * body * (boss ? 0.33 : 1);
  }
  return { landed, stars };
}

/** Detonate an upgraded Favorite Toy clockwork sub-munition. */
export function detonateCluster(w: World, cluster: Cluster): void {
  const { x, y, z, radius, damage } = cluster;
  w.events.push({ kind: "splash", x, y, z, radius });
  w.events.push({ kind: "cluster", x, y, z, radius });
  const { stars } = applyRadialDamage(w, x, y + 0.15, z, radius, damage, 1.4, [0, 0, 1], null, false);
  gain(w, Math.min(SPELLS.gain.most, stars));
}

export function shoot(w: World, eye: V3): void {
  const { hero } = w;
  const upgraded = w.upgrades.has(hero.weapon);
  let own = weaponStats(hero.weapon, upgraded);
  const middle = lookOf(hero.yaw, hero.pitch);
  const hand: "right" | "left" | undefined = hero.weapon === "lamplighter" && upgraded ? (hero.hand ?? "right") : undefined;
  if (hand) hero.hand = hand === "right" ? "left" : "right";
  const from = muzzleOf(hero, hand ?? "right");
  if (hero.weapon === "nightlight" && upgraded) {
    hero.nightlightShots = (hero.nightlightShots ?? 0) + 1;
    if (hero.nightlightShots % WEAPON_UPGRADE_TUNE.nightlight.volleyEvery === 0) {
      own = {
        ...own,
        grains: WEAPON_UPGRADE_TUNE.nightlight.volleyGrains,
        spread: WEAPON_UPGRADE_TUNE.nightlight.volleySpread,
        damage: WEAPON_UPGRADE_TUNE.nightlight.volleyDamage,
      };
    }
  }
  const sightWeakMult = w.sight?.upgraded ? UPGRADED_SPELLS.sight.weakBonus : 1;
  // Whatever stands between the camera and his back is not in his way.
  const shoulderY = hero.y + 0.48 + 0.92 * divePostureHeight(hero.diving) + (hero.diving?.y ?? 0);
  const skip = Math.max(0, (hero.x - eye[0]) * middle[0] + (shoulderY - eye[1]) * middle[1] + (hero.z - eye[2]) * middle[2]) + 0.35;
  const start: V3 = [eye[0] + middle[0] * skip, eye[1] + middle[1] * skip, eye[2] + middle[2] * skip];
  const blows = new Map<Foe, Blow>();
  const weakSpots = new Map<Foe, V3>();
  const hitOrder: { foe: Foe; pos: V3 }[] = [];
  const broken = new Map<number, number>();
  const marks: Mark[] = [];
  const hits: { to: V3; hit: Hit }[] = [];
  /** Notes what a grain does to whom it met. */
  const lands = ({ foe, weak, piece }: Hit, points: number): void => {
    const blow = blows.get(foe!) ?? { points: 0, weak: false, by: "shot" as const, ...(own.pierces ? { bypasses: true } : {}) };
    if (piece === null) blows.set(foe!, { ...blow, points: blow.points + points, weak: blow.weak || weak });
    else blows.set(foe!, { ...blow, pieces: { ...blow.pieces, [piece]: (blow.pieces?.[piece] ?? 0) + points } });
  };
  const strays = hero.shaken > 0 ? SHAKEN * chance(w) : 0;
  const turn = own.grains > 1 || own.spread > 0 || strays > 0 ? chance(w) * Math.PI * 2 : 0;
  for (let i = 0; i < own.grains; i++) {
    // One in the middle and the others around it for scatter; single-grain spread jitters within the cone.
    const singleSpread = own.grains === 1 && own.spread > 0;
    const round = singleSpread || own.grains === 1 ? turn : turn + (i / (own.grains - 1 || 1)) * Math.PI * 2;
    const out = (singleSpread ? own.spread * chance(w) : i === 0 ? 0 : own.spread * (0.45 + 0.55 * chance(w))) + strays;
    const way = out === 0 ? middle : lookOf(hero.yaw + Math.cos(round) * out, hero.pitch + Math.sin(round) * out);
    for (const { to, hit } of flight(w, start, from, way, own)) {
      const { foe, bolt, weak, stone, far, worth } = hit;
      marks.push({ to, hit: foe ? (worth === 0 ? "stone" : weak ? "weak" : "block") : bolt !== null ? "weak" : stone ? "stone" : "air", id: foe && worth > 0 ? foe.id : null });
      hits.push({ to, hit });
      const left = own.fades ? 1 - 0.75 * clamp((far - own.fades[0]) / (own.fades[1] - own.fades[0]), 0, 1) : 1;
      if (bolt !== null) broken.set(bolt, (broken.get(bolt) ?? 0) + own.damage * left);
      if (!foe) continue;
      if (worth > 0 && foe.mood !== "held" && !hitOrder.some((entry) => entry.foe === foe)) {
        hitOrder.push({ foe, pos: [foe.x, foe.y + kindOf(foe).tune.tall * 0.55, foe.z] });
      }
      if (weak) weakSpots.set(foe, to);
      lands(hit, own.damage * left * (weak ? own.weak * sightWeakMult : worth));
    }
  }
  const bounceList: Bounce[] = [];
  const bounceHits: { foe: Foe; points: number; way: V3 }[] = [];
  let bounces = own.bounces ?? 0;
  const straight = hits[0];
  if (bounces > 0 && straight?.hit.stone && straight.hit.what && !hits.some(({ hit }) => hit.foe)) {
    // Off walls and floors as light goes off a mirror: that is how one shoots at a back that is turned to the wall.
    let [at, way, what]: [V3, V3, Floor | Wall | null] = [straight.to, middle, straight.hit.what];
    while (bounces > 0 && what) {
      const out = facing(w, what, at, way);
      const into = way[0] * out[0] + way[1] * out[1] + way[2] * out[2];
      way = [way[0] - 2 * into * out[0], way[1] - 2 * into * out[1], way[2] - 2 * into * out[2]];
      const from: V3 = [at[0] + out[0] * 0.02, at[1] + out[1] * 0.02, at[2] + out[2] * 0.02];
      // Which side of a nightmare lies bare is asked from where the shot comes, not from where he stands.
      const hit = trace({ ...w, hero: { ...hero, x: at[0], z: at[2] } }, w.foes, from, way, BANK);
      const to: V3 = [from[0] + way[0] * hit.far, from[1] + way[1] * hit.far, from[2] + way[2] * hit.far];
      bounces--;
      bounceList.push({ from: at, to, hit: hit.foe ? (hit.weak ? "weak" : "block") : hit.stone ? "stone" : "air", id: hit.foe?.id ?? -1 });
      if (hit.foe) {
        hits.push({ to, hit });
        lands(hit, own.damage * (hit.weak ? own.weak * sightWeakMult : hit.worth));
      }
      [at, what] = [to, hit.foe ? null : hit.what];
    }
  }
  if (bounces > 0) {
    const primary = hits.find(({ hit }) => hit.foe !== null);
    if (primary?.hit.foe) {
      const bounceRange = own.bounceRange ?? 6.5;
      const bounceDecay = own.bounceDecay ?? 0.7;
      const seen = new Set<Foe>(blows.keys());
      const findNext = (fromFoe: Foe): Foe | null => {
        let nearest: Foe | null = null;
        let least = bounceRange;
        for (const { foe: cand, far } of foesInReach(w, fromFoe, bounceRange, { height: 5, includeRadius: false })) {
          if (seen.has(cand) || (nearest !== null && far >= least) || !sees(w, fromFoe, cand)) continue;
          nearest = cand;
          least = far;
        }
        return nearest;
      };
      let curFoe = primary.hit.foe;
      let curFrom = primary.to;
      const basePoints = blows.get(curFoe)!.points;
      let prevPoints = basePoints;
      let forkFoe: Foe | null = null;
      let forkFrom: V3 | null = null;
      for (let b = 0; b < bounces; b++) {
        let nearest = findNext(curFoe);
        if (!nearest && forkFoe && forkFrom) {
          curFoe = forkFoe;
          curFrom = forkFrom;
          forkFoe = null;
          forkFrom = null;
          nearest = findNext(curFoe);
        }
        if (!nearest) break;
        seen.add(nearest);
        prevPoints *= bounceDecay;
        const to: V3 = [nearest.x, nearest.y + kindOf(nearest).tune.tall * 0.5, nearest.z];
        const way: V3 = [to[0] - curFrom[0], to[1] - curFrom[1], to[2] - curFrom[2]];
        bounceList.push({ from: curFrom, to, hit: "block", id: nearest.id });
        bounceHits.push({ foe: nearest, points: prevPoints, way });
        if (b === 0 && hero.weapon === "mirror" && upgraded && WEAPON_UPGRADE_TUNE.mirror.forkOnFirst) {
          const second = findNext(primary.hit.foe);
          if (second) {
            seen.add(second);
            const to2: V3 = [second.x, second.y + kindOf(second).tune.tall * 0.5, second.z];
            const way2: V3 = [to2[0] - primary.to[0], to2[1] - primary.to[1], to2[2] - primary.to[2]];
            bounceList.push({ from: primary.to, to: to2, hit: "block", id: second.id });
            bounceHits.push({ foe: second, points: basePoints * bounceDecay, way: way2 });
            forkFoe = second;
            forkFrom = to2;
          }
        }
        curFoe = nearest;
        curFrom = to;
      }
    }
  }
  const resonance: ResonanceArc[] = [];
  const resonanceFoes: Foe[] = [];
  if (hero.weapon === "telescope" && upgraded && hitOrder.length > 0) {
    const { resonanceRange, resonanceExtra } = WEAPON_UPGRADE_TUNE.telescope;
    const inConstellation = new Set<Foe>(hitOrder.map((entry) => entry.foe));
    for (let i = 1; i < hitOrder.length; i++) {
      resonance.push({ from: hitOrder[i - 1]!.pos, to: hitOrder[i]!.pos });
    }
    const bestLinks = new Map<Foe, { anchorPos: V3; foe: Foe; pos: V3; dist: number }>();
    for (const anchor of hitOrder) {
      for (const { foe: cand, far: dist } of foesInReach(w, anchor.foe, resonanceRange, { height: 5, includeRadius: false })) {
        if (inConstellation.has(cand)) continue;
        const prev = bestLinks.get(cand);
        if (prev && dist > prev.dist) continue;
        if (!sees(w, anchor.foe, cand)) continue;
        bestLinks.set(cand, { anchorPos: anchor.pos, foe: cand, pos: [cand.x, cand.y + kindOf(cand).tune.tall * 0.55, cand.z], dist });
      }
    }
    const foeOrder = new Map(w.foes.map((f, i) => [f, i]));
    const extraLinks = [...bestLinks.values()];
    extraLinks.sort((a, b) => a.dist - b.dist || foeOrder.get(a.foe)! - foeOrder.get(b.foe)!);
    for (const link of extraLinks.slice(0, resonanceExtra)) {
      inConstellation.add(link.foe);
      resonance.push({ from: link.anchorPos, to: link.pos });
    }
    if (resonance.length > 0) resonanceFoes.push(...inConstellation);
  }
  const value = { weak: 3, block: 2, stone: 1, air: 0 };
  const best = marks.reduce((a, b) => (value[b.hit] > value[a.hit] ? b : a));
  w.fired++;
  w.events.push({
    kind: "shot", weapon: hero.weapon, from, ...best,
    more: marks.filter((mark) => mark !== best),
    ...(bounceList.length > 0 ? { bounces: bounceList } : {}),
    ...(hand ? { hand } : {}),
    ...(resonance.length > 0 ? { resonance } : {}),
    ...(upgraded ? { upgraded: true } : {}),
  });
  for (const [id, points] of broken) {
    const bolt = w.bolts.find((one) => one.id === id);
    if (!bolt || (bolt.health! -= points) > 0) continue;
    w.bolts.splice(w.bolts.indexOf(bolt), 1);
    w.events.push({ kind: "bolt", bolt: bolt.kind, what: "broken", x: bolt.x, y: bolt.y, z: bolt.z });
    gain(w, 0.12);
  }
  let landed = blows.size + broken.size > 0;
  const { body, weak: open, most } = SPELLS.gain;
  let stars = 0;
  for (const [foe, blow] of blows) {
    if (foe.mood === "held") continue; // the arms have it, and it cannot get away
    const points = strike(w, foe, blow, middle);
    stars += points * (blow.weak || blow.pieces ? open : body) * (kindOf(foe).boss ? 0.33 : 1);
    if (blow.weak && hero.weapon === "lamplighter" && upgraded) {
      const [fx, fy, fz] = weakSpots.get(foe) ?? [foe.x, foe.y + kindOf(foe).tune.tall * 0.7, foe.z];
      const { flareRadius, flareDamage } = WEAPON_UPGRADE_TUNE.lamplighter;
      w.events.push({ kind: "splash", x: fx, y: fy, z: fz, radius: flareRadius });
      const flare = applyRadialDamage(w, fx, fy, fz, flareRadius, flareDamage, 0.9, middle, foe, false);
      stars += flare.stars;
    }
  }
  for (const { foe, points, way } of bounceHits) {
    if (foe.mood === "held" || !w.foes.includes(foe)) continue;
    const dealt = strike(w, foe, { points, weak: false, bypasses: true }, way);
    stars += dealt * body * (kindOf(foe).boss ? 0.33 : 1);
  }
  if (resonanceFoes.length > 0) {
    const { resonanceDamage } = WEAPON_UPGRADE_TUNE.telescope;
    for (const foe of resonanceFoes) {
      if (foe.mood === "held" || !w.foes.includes(foe)) continue;
      const { points } = deal(w, foe, "burst", { points: resonanceDamage, way: middle });
      stars += points * body * (kindOf(foe).boss ? 0.33 : 1);
    }
  }
  if (own.splash) {
    const impact = hits.find(({ hit }) => hit.foe !== null || hit.stone);
    if (impact) {
      const [sx, sy, sz] = impact.to;
      const radius = own.splash;
      w.events.push({ kind: "splash", x: sx, y: sy, z: sz, radius });
      const splash = applyRadialDamage(w, sx, sy, sz, radius, own.damage, own.push, middle, impact.hit.foe, true);
      if (splash.landed) landed = true;
      stars += splash.stars;
      const struck = impact.hit.foe;
      const pieces = struck && w.foes.includes(struck) && struck.mood !== "held" ? burstOn(w, struck, impact.to, radius, own.damage, impact.hit.piece) : null;
      if (struck && pieces) stars += strike(w, struck, { points: impact.hit.piece === null ? 0 : own.damage * 0.6, weak: false, bypasses: true, pieces }, middle) * body * 0.33;
      if (hero.weapon === "toy" && upgraded) {
        const { clusterCount, clusterFuse, clusterRadius, clusterDamage, clusterSpeed, clusterUp } = WEAPON_UPGRADE_TUNE.toy;
        const baseAngle = chance(w) * Math.PI * 2;
        const bx = sx - middle[0] * 0.15;
        const bz = sz - middle[2] * 0.15;
        const by = Math.max(floorAt(w, { x: bx, y: sy + 0.3, z: bz }, 0.8) + 0.2, sy);
        for (let i = 0; i < clusterCount; i++) {
          const a = baseAngle + (i / clusterCount) * Math.PI * 2;
          w.clusters.push({
            x: bx,
            y: by,
            z: bz,
            vx: Math.sin(a) * clusterSpeed,
            vy: clusterUp,
            vz: Math.cos(a) * clusterSpeed,
            t: 0,
            fuse: clusterFuse,
            radius: clusterRadius,
            damage: clusterDamage,
          });
        }
      }
    }
  }
  if (landed) w.landed++;
  gain(w, Math.min(most, stars));
}
export function gain(w: World, stars: number): void {
  w.hero.lucidity = Math.min(SPELLS.stars, w.hero.lucidity + stars);
}

/** What one blow of his own weapon does. The answer is how many points it cost. */
export function strike(w: World, foe: Foe, { points, weak, bypasses, pieces }: Omit<Blow, "by">, way: V3): number {
  const weapon = weaponStats(w.hero.weapon, w.upgrades.has(w.hero.weapon));
  const push = (weak ? 1.7 : 1) * weapon.push * Math.min(1, points / weapon.damage / Math.max(1, weapon.grains / 2));
  return deal(w, foe, "shot", { points, way, push, weak, breaks: weak || points >= weapon.breaks, ...(bypasses && { bypasses }), ...(pieces && { pieces }) }).points;
}
