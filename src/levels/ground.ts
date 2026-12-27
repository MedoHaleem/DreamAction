import type { V3 } from "../arena/banisher";

/**
 * What a level is made of underfoot and around: floors with heights, which may lie one above the other, walls, and
 * movers, which carry both. Metres and radians; headings run from +z towards +x, and y is up.
 */

export interface Spot {
  x: number;
  y: number;
  z: number;
}
/** Where a mover is, and how far it is turned. */
export interface Pose extends Spot {
  turn: number;
}

interface Common {
  /** By this name a beat or a rule takes it away and puts it back. */
  id?: string;
  /** What carries it: then its place is told from there. */
  mover?: string;
}
interface Underfoot extends Common {
  /** One may step or be pushed off its edge. All others keep whoever stands on them. */
  open?: boolean;
  /** For the level's own rules: what it is made of. */
  tag?: string;
  /** The height of its top; with `rise`, that at its near end (at -z of its own, or at `from`), and how much higher the other end is. */
  y: number;
  rise?: number;
}
export interface FloorBox extends Underfoot {
  shape: "box";
  x: number;
  z: number;
  hw: number;
  hd: number;
  turn?: number;
}
/** A round floor, a ring, or a piece of one between two headings; with `rise` it is a winding stair. At most one round. */
export interface FloorRing extends Underfoot {
  shape: "ring";
  x: number;
  z: number;
  r0: number;
  r1: number;
  from?: number;
  to?: number;
}
export type Floor = FloorBox | FloorRing;

interface Upright extends Common {
  low: number;
  high: number;
  /** Shots and looks go through it: a railing, a counter's glass. The camera takes no notice of it either. */
  see?: boolean;
  tag?: string;
}
export interface WallBox extends Upright {
  shape: "box";
  x: number;
  z: number;
  hw: number;
  hd: number;
  turn?: number;
}
export interface WallPost extends Upright {
  shape: "post";
  x: number;
  z: number;
  r: number;
}
export type Wall = WallBox | WallPost;

export interface Ground {
  floors: readonly Floor[];
  walls: readonly Wall[];
  /** Where each mover is now, and where it was a step ago. */
  movers: Record<string, { now: Pose; was: Pose }>;
  /** The names of floors and walls that are not there at present. */
  off: Set<string>;
}

const TAU = Math.PI * 2;
const NOWHERE: Pose = { x: 0, y: 0, z: 0, turn: 0 };

export const poseOf = (g: Ground, mover: string | undefined): Pose => (mover === undefined ? NOWHERE : (g.movers[mover]?.now ?? NOWHERE));
export const isThere = (g: Ground, { id }: { id?: string }): boolean => id === undefined || !g.off.has(id);

/** From a mover's own metres into the world, and back. */
export function outOf(p: Pose, at: Spot): Spot {
  const [c, s] = [Math.cos(p.turn), Math.sin(p.turn)];
  return { x: p.x + at.x * c + at.z * s, y: p.y + at.y, z: p.z - at.x * s + at.z * c };
}
export function into(p: Pose, at: Spot): Spot {
  const [c, s, dx, dz] = [Math.cos(p.turn), Math.sin(p.turn), at.x - p.x, at.z - p.z];
  return { x: dx * c - dz * s, y: at.y - p.y, z: dx * s + dz * c };
}
const wayInto = (turn: number, [x, y, z]: V3): V3 => [x * Math.cos(turn) - z * Math.sin(turn), y, x * Math.sin(turn) + z * Math.cos(turn)];

/** The height of a floor at a place told in its mover's metres, or null beside it. */
function heightAt(floor: Floor, x: number, z: number): number | null {
  const rise = floor.rise ?? 0;
  if (floor.shape === "box") {
    const { hw, hd, turn = 0 } = floor;
    const [dx, dz] = [x - floor.x, z - floor.z];
    const [c, s] = turn ? [Math.cos(turn), Math.sin(turn)] : [1, 0];
    const [lx, lz] = [dx * c - dz * s, dx * s + dz * c];
    if (Math.abs(lx) > hw || Math.abs(lz) > hd) return null;
    return floor.y + (rise ? (rise * (lz + hd)) / (2 * hd) : 0);
  }
  const { r0, r1, from = 0, to = TAU } = floor;
  const [dx, dz] = [x - floor.x, z - floor.z];
  const r = Math.hypot(dx, dz);
  if (r < r0 || r > r1) return null;
  const a = (((Math.atan2(dx, dz) - from) % TAU) + TAU) % TAU;
  if (a > to - from + 1e-9) return null;
  return floor.y + (rise ? (rise * a) / (to - from) : 0);
}

export interface Footing {
  y: number;
  floor: Floor;
}
/** The highest floor under a place that lies no higher than `up` above it. */
export function footing(g: Ground, at: Spot, up = 0.6): Footing | null {
  let best: Footing | null = null;
  for (const floor of g.floors) {
    if (floor.mover === undefined) {
      const wide = floor.shape === "box" ? floor.hw + floor.hd : floor.r1;
      if (Math.abs(at.x - floor.x) > wide || Math.abs(at.z - floor.z) > wide) continue;
    }
    if (!isThere(g, floor)) continue;
    const pose = poseOf(g, floor.mover);
    const own = floor.mover === undefined ? at : into(pose, at);
    const high = heightAt(floor, own.x, own.z);
    if (high === null) continue;
    const y = high + pose.y;
    if (y <= at.y + up && (!best || y > best.y)) best = { y, floor };
  }
  return best;
}

/** Pushes an upright body out of every wall it overlaps. The answer says whether one was in its way. */
export function pushOut(g: Ground, at: Spot, r: number, tall: number, over = 0.35): boolean {
  let met = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const wall of g.walls) {
      if (wall.mover === undefined) {
        const wide = r + (wall.shape === "box" ? wall.hw + wall.hd : wall.r);
        if (Math.abs(at.x - wall.x) >= wide || Math.abs(at.z - wall.z) >= wide) continue;
      }
      if (!isThere(g, wall)) continue;
      const pose = poseOf(g, wall.mover);
      if (at.y + over >= wall.high + pose.y || at.y + tall <= wall.low + pose.y) continue;
      const own = wall.mover === undefined ? at : into(pose, at);
      let [dx, dz] = [own.x - wall.x, own.z - wall.z];
      const turn = (wall.shape === "box" ? (wall.turn ?? 0) : 0) + pose.turn;
      let [px, pz] = [0, 0];
      if (wall.shape === "post") {
        const [reach, gap] = [r + wall.r, Math.hypot(dx, dz)];
        if (gap >= reach) continue;
        const k = gap > 1e-6 ? (reach - gap) / gap : 0;
        [px, pz] = gap > 1e-6 ? [dx * k, dz * k] : [reach, 0];
      } else {
        const own_ = wall.turn ?? 0;
        if (own_) [dx, dz] = [dx * Math.cos(own_) - dz * Math.sin(own_), dx * Math.sin(own_) + dz * Math.cos(own_)];
        const [cx, cz] = [Math.max(-wall.hw, Math.min(wall.hw, dx)), Math.max(-wall.hd, Math.min(wall.hd, dz))];
        const [ox, oz] = [dx - cx, dz - cz];
        const gap = Math.hypot(ox, oz);
        if (gap >= r) continue;
        if (gap > 1e-6) [px, pz] = [(ox / gap) * (r - gap), (oz / gap) * (r - gap)];
        else if (wall.hw - Math.abs(dx) < wall.hd - Math.abs(dz)) px = Math.sign(dx || 1) * (wall.hw - Math.abs(dx) + r);
        else pz = Math.sign(dz || 1) * (wall.hd - Math.abs(dz) + r);
      }
      met = true;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      at.x += px * c + pz * s;
      at.z += -px * s + pz * c;
    }
  }
  return met;
}

/** Metres along a ray to a box or a drum, both upright, or infinity. From inside it is 0. */
function toWall(wall: Wall, o: Spot, d: V3): number {
  if (wall.shape === "post") {
    const [ox, oz] = [o.x - wall.x, o.z - wall.z];
    const [a, b, c] = [d[0] * d[0] + d[2] * d[2], ox * d[0] + oz * d[2], ox * ox + oz * oz - wall.r * wall.r];
    if (c < 0 && o.y >= wall.low && o.y <= wall.high) return 0;
    let best = Infinity;
    const root = b * b - a * c;
    if (a > 1e-9 && root >= 0) {
      const t = (-b - Math.sqrt(root)) / a;
      const y = o.y + d[1] * t;
      if (t >= 0 && y >= wall.low && y <= wall.high) best = t;
    }
    if (Math.abs(d[1]) > 1e-9) {
      for (const cap of [wall.low, wall.high]) {
        const t = (cap - o.y) / d[1];
        if (t >= 0 && t < best && Math.hypot(ox + d[0] * t, oz + d[2] * t) <= wall.r) best = t;
      }
    }
    return best;
  }
  const turn = wall.turn ?? 0;
  let [ox, oz] = [o.x - wall.x, o.z - wall.z];
  let way = d;
  if (turn) {
    [ox, oz] = [ox * Math.cos(turn) - oz * Math.sin(turn), ox * Math.sin(turn) + oz * Math.cos(turn)];
    way = wayInto(turn, d);
  }
  let [near, far] = [0, Infinity];
  for (const [from, v, lo, hi] of [[ox, way[0], -wall.hw, wall.hw], [o.y, way[1], wall.low, wall.high], [oz, way[2], -wall.hd, wall.hd]] as const) {
    if (Math.abs(v) < 1e-9) {
      if (from < lo || from > hi) return Infinity;
      continue;
    }
    const [a, b] = [(lo - from) / v, (hi - from) / v];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : Infinity;
}

/** Metres along a ray to a floor, from above or from below. */
function toFloor(floor: Floor, o: Spot, d: V3, range: number): number {
  const rise = floor.rise ?? 0;
  if (!rise) {
    if (Math.abs(d[1]) < 1e-9) return Infinity;
    const t = (floor.y - o.y) / d[1];
    return t > 1e-6 && t < range && heightAt(floor, o.x + d[0] * t, o.z + d[2] * t) !== null ? t : Infinity;
  }
  if (floor.shape === "box") {
    // A slope is a plane: its height runs evenly along the box.
    const [c, s] = [Math.cos(floor.turn ?? 0), Math.sin(floor.turn ?? 0)];
    const steep = rise / (2 * floor.hd);
    const lz = (o.x - floor.x) * s + (o.z - floor.z) * c;
    const down = d[1] - steep * (d[0] * s + d[2] * c);
    if (Math.abs(down) < 1e-9) return Infinity;
    const t = (floor.y + steep * (lz + floor.hd) - o.y) / down;
    return t > 1e-6 && t < range && heightAt(floor, o.x + d[0] * t, o.z + d[2] * t) !== null ? t : Infinity;
  }
  // A winding stair has no such plane: look along the ray for where it goes through.
  const [lo, hi] = [Math.min(floor.y, floor.y + rise) - 0.2, Math.max(floor.y, floor.y + rise) + 0.2];
  const [a, b] = Math.abs(d[1]) < 1e-9 ? (o.y > lo && o.y < hi ? [0, range] : [1, 0]) : [(lo - o.y) / d[1], (hi - o.y) / d[1]];
  const [from, to] = [Math.max(0, Math.min(a, b)), Math.min(range, Math.max(a, b))];
  if (from >= to) return Infinity;
  const over = (t: number): number | null => {
    const high = heightAt(floor, o.x + d[0] * t, o.z + d[2] * t);
    return high === null ? null : o.y + d[1] * t - high;
  };
  const steps = Math.max(8, Math.min(120, Math.ceil((to - from) / 0.25)));
  let was = over(from);
  for (let i = 1; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps;
    const now = over(t);
    if (was !== null && now !== null && was * now < 0) return t - ((to - from) / steps) * (Math.abs(now) / (Math.abs(now) + Math.abs(was)));
    was = now;
  }
  return Infinity;
}

export interface Struck {
  far: number;
  /** What it was, or null when nothing stood in the way. */
  what: Floor | Wall | null;
}
/** The first wall or floor on a ray. What one can see through is left out, unless `solid` asks for it. */
export function castRay(g: Ground, from: V3, way: V3, range: number, { solid = false, floors = true }: { solid?: boolean; floors?: boolean } = {}): Struck {
  const best: Struck = { far: range, what: null };
  const o: Spot = { x: from[0], y: from[1], z: from[2] };
  const local = (mover: string | undefined): [Spot, V3] => {
    if (mover === undefined) return [o, way];
    const pose = poseOf(g, mover);
    return [into(pose, o), wayInto(pose.turn, way)];
  };
  // Most walls lie nowhere near the ray: a glance at how far it reaches spares the sum.
  const [ex, ey, ez] = [o.x + way[0] * range, o.y + way[1] * range, o.z + way[2] * range];
  const [x0, x1, y0, y1, z0, z1] = [Math.min(o.x, ex), Math.max(o.x, ex), Math.min(o.y, ey), Math.max(o.y, ey), Math.min(o.z, ez), Math.max(o.z, ez)];
  for (const wall of g.walls) {
    if (wall.mover === undefined) {
      const wide = wall.shape === "box" ? wall.hw + wall.hd : wall.r;
      if (wall.high < y0 || wall.low > y1 || wall.x + wide < x0 || wall.x - wide > x1 || wall.z + wide < z0 || wall.z - wide > z1) continue;
    }
    if ((wall.see && !solid) || !isThere(g, wall)) continue;
    const far = toWall(wall, ...local(wall.mover));
    if (far < best.far) Object.assign(best, { far, what: wall });
  }
  if (floors) {
    for (const floor of g.floors) {
      if (!isThere(g, floor)) continue;
      const far = toFloor(floor, ...local(floor.mover), best.far);
      if (far < best.far) Object.assign(best, { far, what: floor });
    }
  }
  return best;
}

/** Which way the surface looks that a ray has met at a place. */
export function facing(g: Ground, what: Floor | Wall, at: V3, way: V3): V3 {
  if (!("low" in what)) return [0, way[1] > 0 ? -1 : 1, 0];
  const pose = poseOf(g, what.mover);
  const own = into(pose, { x: at[0], y: at[1], z: at[2] });
  const [low, high] = [own.y - what.low, what.high - own.y];
  const [dx, dz] = [own.x - what.x, own.z - what.z];
  const turn = pose.turn + (what.shape === "box" ? (what.turn ?? 0) : 0);
  const out = (x: number, z: number): V3 => [x * Math.cos(turn) + z * Math.sin(turn), 0, -x * Math.sin(turn) + z * Math.cos(turn)];
  if (what.shape === "post") {
    const far = Math.hypot(dx, dz);
    if (Math.min(low, high) < Math.abs(what.r - far)) return [0, low < high ? -1 : 1, 0];
    return out(dx / (far || 1), dz / (far || 1));
  }
  const [lx, , lz] = wayInto(what.turn ?? 0, [dx, 0, dz]);
  const sides = [what.hw - Math.abs(lx), what.hd - Math.abs(lz), low, high];
  const least = sides.indexOf(Math.min(...sides));
  return least === 0 ? out(Math.sign(lx), 0) : least === 1 ? out(0, Math.sign(lz)) : [0, least === 2 ? -1 : 1, 0];
}

/** Whether nothing stands between two points. */
export function isClear(g: Ground, a: V3, b: V3): boolean {
  const way: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const far = Math.hypot(...way);
  return far < 1e-6 || castRay(g, a, [way[0] / far, way[1] / far, way[2] / far], far).what === null;
}

/** A body that walks: it keeps to its floor, slides along edges, climbs what is low and falls where it may. */
export interface Walker extends Spot {
  /** Metres a second downwards is below 0. Only while it is in the air. */
  vy: number;
  /** What it stands on, or null in the air. */
  on: Floor | null;
}
const STEP_UP = 0.6;
const GRAVITY = 18;

/** Takes a walker along with whatever carries it. */
export function carry(g: Ground, body: Walker): void {
  const mover = body.on?.mover;
  if (mover === undefined || !g.movers[mover]) return;
  const { was, now } = g.movers[mover];
  Object.assign(body, outOf(now, into(was, body)));
}

/** One step. `brave` ones may leave a floor that is open at its edge. */
export function walk(g: Ground, body: Walker, vx: number, vz: number, r: number, tall: number, dt: number, brave = false): void {
  const from = { x: body.x, z: body.z };
  if (body.on) {
    const may = (x: number, z: number): boolean => {
      const next = footing(g, { x, y: body.y, z }, STEP_UP);
      return (next !== null && next.y >= body.y - STEP_UP) || (brave && body.on!.open === true);
    };
    const long = Math.hypot(vx, vz) * dt;
    if (long > 1e-9) {
      const way = Math.atan2(vx, vz);
      // Along an edge it slides: the nearest way that still has ground under it.
      for (const aside of [0, 0.35, -0.35, 0.8, -0.8, 1.2, -1.2, 1.5, -1.5]) {
        const go = long * Math.cos(aside);
        const [x, z] = [body.x + Math.sin(way + aside) * go, body.z + Math.cos(way + aside) * go];
        if (!may(x, z)) continue;
        [body.x, body.z] = [x, z];
        break;
      }
    }
    if (pushOut(g, body, r, tall) && !may(body.x, body.z)) [body.x, body.z] = [from.x, from.z];
    const under = footing(g, body, STEP_UP);
    if (under && under.y >= body.y - STEP_UP) [body.y, body.on, body.vy] = [under.y, under.floor, 0];
    else [body.on, body.vy] = [null, 0];
    return;
  }
  body.x += vx * dt;
  body.z += vz * dt;
  pushOut(g, body, r, tall);
  const before = body.y;
  body.vy -= GRAVITY * dt;
  body.y += body.vy * dt;
  const under = footing(g, { x: body.x, y: before, z: body.z }, 0.05);
  if (under && under.y >= body.y) [body.y, body.on, body.vy] = [under.y, under.floor, 0];
}

/** Lies a body this wide wholly on floors that stay where they are? Then it is a place to come back to. */
export function isSteady(g: Ground, at: Spot, wide = 0.7): boolean {
  return [[0, 0], [wide, 0], [-wide, 0], [0, wide], [0, -wide]].every(([dx, dz]) => {
    const under = footing(g, { x: at.x + dx!, y: at.y, z: at.z + dz! });
    return under !== null && Math.abs(under.y - at.y) < 0.7 && under.floor.mover === undefined && under.floor.id === undefined;
  });
}
