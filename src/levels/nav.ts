import { SPELLS, UPGRADED_SPELLS } from "../arena/cards";
import { kindOf, tuneOf } from "./bars";
import { castRay, type Floor, footing, type Ground, outOf, poseOf } from "./ground";
import { clamp, flatGap, type Foe, headingTo, inZone, lengthOf, type Level, near, pathAt, type Spot, turnTo, type World } from "./world";

const TAU = Math.PI * 2;
const SLOTS = 12;
const SLOT_ANGLE = TAU / SLOTS;

const MAX_NODES = 320;
const MERGE_HORIZONTAL = 2.2;
const MERGE_VERTICAL = 0.5;
const EDGE_RANGE = 8.5;
const EDGE_RISE = 0.65;
const MAX_SEARCH_EXPANSIONS = 64;
const WAYPOINT_SKIP_DISTANCE = 1.2;

const LOW_RAY_UP = 0.55;
const HIGH_RAY_UP = 1.2;
const STEER_HIGH_RAY_UP = 1.15;

export interface NavNode {
  id: number;
  x: number;
  y: number;
  z: number;
  floorId?: string;
  edges: number[];
}

export interface NavGraph {
  nodes: NavNode[];
}

export interface SteerOptions {
  ranged?: boolean;
  waitHeading?: number;
  avoidZones?: boolean;
}

const navGraphCache = new WeakMap<Level, NavGraph>();

function staticGroundOf(level: Level): Ground {
  const movers: Ground["movers"] = {};
  for (const [name, pose] of Object.entries(level.movers ?? {})) {
    movers[name] = { now: { ...pose }, was: { ...pose } };
  }
  return {
    floors: level.floors,
    walls: level.walls,
    movers,
    off: new Set(level.off),
  };
}

interface Candidate {
  x: number;
  y: number;
  z: number;
  floorId?: string;
}

function toWorldFloorSpot(g: Ground, floor: Floor, lx: number, ly: number, lz: number): Spot {
  return floor.mover !== undefined ? outOf(poseOf(g, floor.mover), { x: lx, y: ly, z: lz }) : { x: lx, y: ly, z: lz };
}

function allFloorsGroundOf(staticGround: Ground): Ground {
  return { ...staticGround, off: new Set() };
}

function collectPathCandidates(level: Level, g: Ground): Candidate[] {
  const out: Candidate[] = [];
  if (level.path.length === 0) return out;
  if (level.path.length === 1) {
    const p = level.path[0]!;
    const under = footing(g, { x: p.x, y: p.y + 0.3, z: p.z }, 0.65);
    out.push({ x: p.x, y: p.y, z: p.z, ...(under?.floor.id ? { floorId: under.floor.id } : {}) });
    return out;
  }
  const total = lengthOf(level);
  const step = 5;
  for (let s = 0; s < total; s += step) {
    const p = pathAt(level, s);
    const under = footing(g, { x: p.x, y: p.y + 0.3, z: p.z }, 0.65);
    out.push({ x: p.x, y: p.y, z: p.z, ...(under?.floor.id ? { floorId: under.floor.id } : {}) });
  }
  const end = pathAt(level, total);
  const endUnder = footing(g, { x: end.x, y: end.y + 0.3, z: end.z }, 0.65);
  out.push({ x: end.x, y: end.y, z: end.z, ...(endUnder?.floor.id ? { floorId: endUnder.floor.id } : {}) });
  return out;
}

function collectFloorCandidates(level: Level, g: Ground): Candidate[] {
  const out: Candidate[] = [];
  const push = (s: Spot, id?: string): void => {
    out.push({ x: s.x, y: s.y, z: s.z, ...(id !== undefined ? { floorId: id } : {}) });
  };

  for (const floor of level.floors) {
    if (floor.shape === "box") {
      const { x, y, z, hw, hd, turn = 0, rise = 0, id } = floor;
      const [c, s] = turn ? [Math.cos(turn), Math.sin(turn)] : [1, 0];
      const inX = Math.min(0.6, hw * 0.25);
      const inZ = Math.min(0.6, hd * 0.25);
      const xSpan = Math.max(0, hw - inX);
      const zSpan = Math.max(0, hd - inZ);
      const nx = xSpan > 4.5 ? Math.max(3, Math.ceil((2 * xSpan) / 4.5) + 1) : hw > 2 ? 3 : 1;
      const nz = zSpan > 4.5 ? Math.max(3, Math.ceil((2 * zSpan) / 4.5) + 1) : hd > 2 ? 3 : 1;

      const xs = nx === 1 ? [0] : Array.from({ length: nx }, (_, i) => -xSpan + (2 * xSpan * i) / (nx - 1));
      const zs = nz === 1 ? [0] : Array.from({ length: nz }, (_, i) => -zSpan + (2 * zSpan * i) / (nz - 1));
      for (const lx of xs) {
        for (const lz of zs) {
          const wx = x + lx * c + lz * s;
          const wz = z - lx * s + lz * c;
          const wy = y + (rise ? (rise * (lz + hd)) / (2 * hd) : 0);
          push(toWorldFloorSpot(g, floor, wx, wy, wz), id);
        }
      }
      continue;
    }

    const { x, y, z, r0, r1, from = 0, to = TAU, rise = 0, id } = floor;
    const span = Math.max(0.01, to - from);
    const full = span >= TAU - 0.05;
    if (full && r0 < 0.5) {
      push(toWorldFloorSpot(g, floor, x, y, z), id);
    }
    const radialWidth = Math.max(0, r1 - r0);
    const inR = Math.min(0.6, radialWidth * 0.25);
    const rMin = r0 + inR;
    const rMax = Math.max(rMin, r1 - inR);
    const nr = rMax - rMin > 4 ? Math.max(2, Math.ceil((rMax - rMin) / 4.5) + 1) : r1 > 2.5 ? 2 : 1;
    const rs = nr === 1 ? [(r0 + r1) * 0.5] : Array.from({ length: nr }, (_, i) => rMin + ((rMax - rMin) * i) / (nr - 1));

    for (const r of rs) {
      const arcLen = Math.max(1, r * span);
      const na = Math.max(full ? 4 : 3, Math.min(16, Math.ceil(arcLen / 4.5) + (full ? 0 : 1)));
      for (let i = 0; i < na; i++) {
        const frac = full ? i / na : na > 1 ? i / (na - 1) : 0.5;
        const a = from + span * frac;
        const wy = y + (rise ? rise * frac : 0);
        push(toWorldFloorSpot(g, floor, x + Math.sin(a) * r, wy, z + Math.cos(a) * r), id);
      }
    }
  }
  return out;
}

function deduplicateCandidates(candidates: readonly Candidate[], horiz: number, vert: number): Candidate[] {
  const accepted: Candidate[] = [];
  const h2 = horiz * horiz;
  for (const c of candidates) {
    let dup = false;
    for (let i = accepted.length - 1; i >= 0; i--) {
      const a = accepted[i]!;
      if (a.floorId !== c.floorId) continue;
      if (Math.abs(a.y - c.y) >= vert) continue;
      const dx = a.x - c.x;
      const dz = a.z - c.z;
      if (dx * dx + dz * dz < h2) {
        dup = true;
        break;
      }
    }
    if (!dup) accepted.push(c);
  }
  return accepted;
}

function clearEdge(g: Ground, a: Spot, b: Spot): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) return true;
  return castRay(g, [a.x, a.y + LOW_RAY_UP, a.z], [dx / len, dy / len, dz / len], len, { solid: true, floors: false }).what === null;
}

function walkedEdgeFloor(allFloors: Ground, a: NavNode, b: NavNode, flatDist: number): boolean {
  if (flatDist < 1.8) return true;
  const steps = Math.max(1, Math.floor(flatDist / 1.8));
  for (let k = 1; k <= steps; k++) {
    const t = k / (steps + 1);
    const mx = a.x + (b.x - a.x) * t;
    const my = a.y + (b.y - a.y) * t;
    const mz = a.z + (b.z - a.z) * t;
    const under = footing(allFloors, { x: mx, y: my + 0.35, z: mz }, 0.65);
    if (under === null || Math.abs(under.y - my) > EDGE_RISE) return false;
    if (under.floor.id !== undefined && under.floor.id !== a.floorId && under.floor.id !== b.floorId) return false;
  }
  return true;
}

/** Builds (and caches per Level reference) a waypoint graph along path and floor portals. */
export function getNavGraph(level: Level): NavGraph {
  const cached = navGraphCache.get(level);
  if (cached) return cached;

  const staticGround = staticGroundOf(level);
  const allFloors = allFloorsGroundOf(staticGround);
  const raw = [...collectPathCandidates(level, allFloors), ...collectFloorCandidates(level, staticGround)];

  let merged = deduplicateCandidates(raw, MERGE_HORIZONTAL, MERGE_VERTICAL);
  if (merged.length > MAX_NODES) {
    for (const spacing of [3.0, 3.8, 4.6, 5.5]) {
      merged = deduplicateCandidates(merged, spacing, MERGE_VERTICAL);
      if (merged.length <= MAX_NODES) break;
    }
  }
  if (merged.length > MAX_NODES) {
    const strided: Candidate[] = [];
    for (let i = 0; i < MAX_NODES; i++) {
      strided.push(merged[Math.floor((i * merged.length) / MAX_NODES)]!);
    }
    merged = strided;
  }

  const nodes: NavNode[] = merged.map((candidate, id) => ({
    id,
    x: candidate.x,
    y: candidate.y,
    z: candidate.z,
    ...(candidate.floorId !== undefined ? { floorId: candidate.floorId } : {}),
    edges: [],
  }));

  const rangeSq = EDGE_RANGE * EDGE_RANGE;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!;
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j]!;
      if (Math.abs(a.y - b.y) > EDGE_RISE) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      if (Math.abs(dx) > EDGE_RANGE || Math.abs(dz) > EDGE_RANGE) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 > rangeSq) continue;
      if (walkedEdgeFloor(allFloors, a, b, Math.sqrt(d2)) && clearEdge(staticGround, a, b)) {
        a.edges.push(b.id);
        b.edges.push(a.id);
      }
    }
  }

  const graph: NavGraph = { nodes };
  navGraphCache.set(level, graph);
  return graph;
}

function findNearestNode(w: World, graph: NavGraph, spot: Spot, checkFromSpot: boolean): NavNode | null {
  let bestClear: NavNode | null = null;
  let bestClearDist = Infinity;
  let bestAny: NavNode | null = null;
  let bestAnyDist = Infinity;

  for (const node of graph.nodes) {
    if (node.floorId !== undefined && w.off.has(node.floorId)) continue;
    const dy = Math.abs(node.y - spot.y);
    if (dy > 2.5) continue;
    const dist = Math.hypot(node.x - spot.x, node.z - spot.z) + dy * 1.5;
    if (dist > 18) continue;
    if (dist < bestAnyDist) {
      bestAnyDist = dist;
      bestAny = node;
    }
    if (dist < bestClearDist) {
      const clear = checkFromSpot ? clearEdge(w, spot, node) : clearEdge(w, node, spot);
      if (clear) {
        bestClearDist = dist;
        bestClear = node;
      }
    }
  }
  return bestClear ?? bestAny;
}

/** Bounded A* (<= 64 node expansions) over the level navgraph, skipping inactive floors and blocked edges. */
export function navWayTo(w: World, foe: Foe, target: Spot): number | null {
  const graph = getNavGraph(w.level);
  if (graph.nodes.length === 0) return null;

  const start = findNearestNode(w, graph, foe, true);
  const goal = findNearestNode(w, graph, target, false);
  if (!start || !goal) return null;

  if (start.id === goal.id) {
    if (flatGap(foe, start) > WAYPOINT_SKIP_DISTANCE) return headingTo(foe, start);
    return clearEdge(w, foe, target) ? headingTo(foe, target) : null;
  }

  const costTo = new Map<number, number>([[start.id, 0]]);
  const cameFrom = new Map<number, number>();
  const closed = new Set<number>();
  const open: Array<{ id: number; rank: number }> = [{ id: start.id, rank: flatGap(start, goal) }];

  let expansions = 0;
  let reached = false;

  while (open.length > 0 && expansions < MAX_SEARCH_EXPANSIONS) {
    let bestIndex = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i]!.rank < open[bestIndex]!.rank) bestIndex = i;
    }
    const currentId = open[bestIndex]!.id;
    open.splice(bestIndex, 1);

    if (closed.has(currentId)) continue;
    closed.add(currentId);
    expansions++;

    if (currentId === goal.id) {
      reached = true;
      break;
    }

    const current = graph.nodes[currentId]!;
    const currentCost = costTo.get(currentId)!;
    for (const nextId of current.edges) {
      if (closed.has(nextId)) continue;
      const next = graph.nodes[nextId]!;
      if (next.floorId !== undefined && w.off.has(next.floorId)) continue;
      if (!clearEdge(w, current, next)) continue;
      const stepCost = Math.hypot(next.x - current.x, next.y - current.y, next.z - current.z);
      const nextCost = currentCost + stepCost;
      if (nextCost < (costTo.get(nextId) ?? Infinity)) {
        cameFrom.set(nextId, currentId);
        costTo.set(nextId, nextCost);
        open.push({ id: nextId, rank: nextCost + flatGap(next, goal) });
      }
    }
  }

  if (!reached) return null;

  const path: NavNode[] = [];
  let cursor: number | undefined = goal.id;
  while (cursor !== undefined) {
    path.push(graph.nodes[cursor]!);
    cursor = cameFrom.get(cursor);
  }
  path.reverse();

  // String-pull forward along the path so a nightmare never backtracks to a start node behind it.
  for (let i = path.length - 1; i >= 1; i--) {
    const waypoint = path[i]!;
    if (flatGap(foe, waypoint) > WAYPOINT_SKIP_DISTANCE && clearEdge(w, foe, waypoint)) {
      return headingTo(foe, waypoint);
    }
  }
  if (path.length > 1 && flatGap(path[0]!, goal) > flatGap(foe, goal) + 0.8) {
    return headingTo(foe, path[1]!);
  }
  for (const waypoint of path) {
    if (flatGap(foe, waypoint) > WAYPOINT_SKIP_DISTANCE) {
      return headingTo(foe, waypoint);
    }
  }
  return clearEdge(w, foe, target) ? headingTo(foe, target) : null;
}

/** True when a low obstacle blocks waist-height sight within min(gap, 12) while upper-body sight is clear. */
export function hasLowCover(w: World, foe: Foe, target: Spot): boolean {
  const gap = flatGap(foe, target);
  if (gap < 1e-6) return false;
  const { tune } = kindOf(foe);
  const lowUp = Math.min(LOW_RAY_UP, Math.max(0.18, tune.tall * 0.4));
  const highUp = Math.min(HIGH_RAY_UP, Math.max(lowUp, tune.tall - 0.12));
  const dx = target.x - foe.x;
  const dy = target.y - foe.y;
  const dz = target.z - foe.z;
  const len = Math.hypot(dx, dy, dz);
  const dir: [number, number, number] = [dx / len, dy / len, dz / len];
  const range = Math.min(gap, 12);

  const lowHit = castRay(w, [foe.x, foe.y + lowUp, foe.z], dir, range, { solid: true, floors: false });
  if (lowHit.what === null) return false;
  const highHit = castRay(w, [foe.x, foe.y + highUp, foe.z], dir, range, { solid: true, floors: false });
  return highHit.what === null;
}

function hazardSignature(w: World): number {
  let key = (w.collapse ? 1 : 0) + (w.angel ? 2 : 0) + w.zones.length * 8;
  for (const zone of w.zones) key += zone.id * 31;
  return key;
}

/** 12-direction Context Steering combining interest, max-combined danger, hysteresis, and subslot interpolation. */
export function contextSteer(w: World, foe: Foe, goalHeading: number, options?: SteerOptions): number {
  const hazardKey = hazardSignature(w);
  if (
    w.time > 0 &&
    foe.steer?.heading !== undefined &&
    foe.steer.tick !== undefined &&
    foe.steer.hazardKey === hazardKey &&
    foe.lost === 0 &&
    w.time - foe.steer.tick >= 0 &&
    w.time - foe.steer.tick < 0.08 &&
    options?.waitHeading === undefined &&
    Math.abs(turnTo(foe.steer.heading, goalHeading)) < 0.65
  ) {
    return foe.steer.heading;
  }
  const { tune } = kindOf(foe);
  const lowUp = Math.min(LOW_RAY_UP, Math.max(0.18, tune.tall * 0.4));
  const highUp = Math.min(STEER_HIGH_RAY_UP, Math.max(lowUp, tune.tall - 0.12));
  const rayRange = tune.radius <= 0.28 ? tune.radius + 0.7 : tune.radius + 1.0;
  const probeDistance = tune.radius + 0.85;
  const avoidZones = options?.avoidZones !== false;
  const grounded = !tune.flies && !tune.ghost;

  const collapseRadius = w.collapse ? (w.collapse.upgraded ? UPGRADED_SPELLS.collapse.radius : SPELLS.collapse.radius) + tune.radius : 0;
  const angelRadius = w.angel ? (w.angel.upgraded ? UPGRADED_SPELLS.angel.radius : SPELLS.angel.radius) + tune.radius : 0;

  if (options?.waitHeading === undefined) {
    let fireBlocked = false;
    if (options?.ranged) {
      const toHero = headingTo(foe, w.hero);
      const heroDistance = flatGap(foe, w.hero);
      if (heroDistance > 0.2) {
        const heroSin = Math.sin(toHero);
        const heroCos = Math.cos(toHero);
        for (const other of w.foes) {
          if (other === foe || other.mood === "rise" || Math.abs(other.y - foe.y) >= 1.8) continue;
          const offsetX = other.x - foe.x;
          const offsetZ = other.z - foe.z;
          const along = offsetX * heroSin + offsetZ * heroCos;
          if (along > 0.1 && along < heroDistance - 0.1 && Math.abs(offsetX * heroCos - offsetZ * heroSin) < tune.radius + tuneOf(other).radius + 0.25) {
            fireBlocked = true;
            break;
          }
        }
      }
    }
    let hazardNear = fireBlocked;
    if (avoidZones) {
      if (w.collapse && flatGap(foe, w.collapse) <= Math.max(5, collapseRadius + 2)) hazardNear = true;
      else if (w.angel && flatGap(foe, w.angel) <= Math.max(5, angelRadius + 2)) hazardNear = true;
      else {
        for (const zone of w.zones) {
          if (zone.damage <= 0 && (zone.slows ?? 1) >= 0.7) continue;
          const zoneExtent = zone.r ?? Math.max(zone.hw ?? 0, zone.hd ?? 0);
          if (flatGap(foe, zone) <= Math.max(5, zoneExtent + tune.radius + 2)) {
            hazardNear = true;
            break;
          }
        }
      }
    }

    if (!hazardNear) {
      const goalSin = Math.sin(goalHeading);
      const goalCos = Math.cos(goalHeading);
      // Its whole width has to pass, not only its middle, so wide nightmares do not wedge a shoulder on a post.
      const clearAt = (angle: number): boolean =>
        castRay(w, [foe.x, foe.y + lowUp, foe.z], [Math.sin(angle), 0, Math.cos(angle)], rayRange, { solid: true, floors: false }).what === null;
      const lowClear = clearAt(goalHeading) && clearAt(goalHeading + 0.35) && clearAt(goalHeading - 0.35);
      const highClear = lowClear && castRay(w, [foe.x, foe.y + highUp, foe.z], [goalSin, 0, goalCos], rayRange, { solid: true, floors: false }).what === null;

      let floorClear = true;
      if (highClear && grounded) {
        const under = footing(w, { x: foe.x + goalSin * probeDistance, y: foe.y, z: foe.z + goalCos * probeDistance }, 0.65);
        floorClear = under !== null && foe.y - under.y <= 0.65;
      }

      if (highClear && floorClear) {
        let peerAhead = false;
        for (const other of w.foes) {
          if (other === foe || other.mood === "rise" || Math.abs(other.y - foe.y) >= 1.8) continue;
          const otherTune = tuneOf(other);
          if (otherTune.flies || otherTune.ghost) continue;
          const distance = flatGap(foe, other);
          if (distance < 1.8 && distance > 1e-4 && Math.abs(turnTo(goalHeading, headingTo(foe, other))) < 0.7) {
            peerAhead = true;
            break;
          }
        }
        if (!peerAhead) {
          foe.steer = { ...foe.steer, heading: goalHeading, tick: w.time, hazardKey };
          return goalHeading;
        }
      }
    }
  }

  const interest = new Array<number>(SLOTS).fill(0);
  const danger = new Array<number>(SLOTS).fill(0);

  for (let i = 0; i < SLOTS; i++) {
    const angle = i * SLOT_ANGLE;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);

    const goalInterest = Math.max(0, Math.cos(angle - goalHeading));
    interest[i] = options?.waitHeading !== undefined
      ? clamp(goalInterest * 0.5 + Math.max(0, Math.cos(angle - options.waitHeading)) * 0.5, 0, 1)
      : goalInterest;

    const lowRay = castRay(w, [foe.x, foe.y + lowUp, foe.z], [sin, 0, cos], rayRange, { solid: true, floors: false });
    if (lowRay.what !== null) danger[i] = Math.max(danger[i]!, 1 - lowRay.far / rayRange);
    const highRay = castRay(w, [foe.x, foe.y + highUp, foe.z], [sin, 0, cos], rayRange, { solid: true, floors: false });
    if (highRay.what !== null) danger[i] = Math.max(danger[i]!, 1 - highRay.far / rayRange);

    const probeSpot: Spot = { x: foe.x + sin * probeDistance, y: foe.y, z: foe.z + cos * probeDistance };

    if (grounded) {
      const under = footing(w, probeSpot, 0.65);
      if (under === null || foe.y - under.y > 0.65) {
        danger[i] = Math.max(danger[i]!, 1.0);
      }
    }

    if (avoidZones) {
      for (const zone of w.zones) {
        if ((zone.damage > 0 || (zone.slows ?? 1) < 0.7) && inZone(zone, probeSpot, tune.radius)) {
          danger[i] = Math.max(danger[i]!, 0.9);
          break;
        }
      }
      if (w.collapse && Math.hypot(probeSpot.x - w.collapse.x, probeSpot.z - w.collapse.z) < collapseRadius && Math.abs(probeSpot.y - w.collapse.y) < 3) {
        danger[i] = Math.max(danger[i]!, 0.9);
      }
      if (w.angel && Math.hypot(probeSpot.x - w.angel.x, probeSpot.z - w.angel.z) < angelRadius && Math.abs(probeSpot.y - w.angel.y) < 3) {
        danger[i] = Math.max(danger[i]!, 0.9);
      }
    }
  }

  const toHero = headingTo(foe, w.hero);
  const heroDistance = flatGap(foe, w.hero);
  const heroSin = Math.sin(toHero);
  const heroCos = Math.cos(toHero);

  for (const other of w.foes) {
    if (other === foe || other.mood === "rise" || Math.abs(other.y - foe.y) >= 1.8) continue;
    const otherTune = tuneOf(other);
    const peerDistance = flatGap(foe, other);

    if (!otherTune.flies && !otherTune.ghost && peerDistance < 1.8 && peerDistance > 1e-4) {
      const peerHeading = headingTo(foe, other);
      for (let i = 0; i < SLOTS; i++) {
        if (Math.abs(turnTo(i * SLOT_ANGLE, peerHeading)) < 0.65) {
          danger[i] = Math.max(danger[i]!, 0.45);
        }
      }
    }

    if (options?.ranged && heroDistance > 0.2) {
      const offsetX = other.x - foe.x;
      const offsetZ = other.z - foe.z;
      const along = offsetX * heroSin + offsetZ * heroCos;
      if (along > 0.1 && along < heroDistance - 0.1) {
        const across = offsetX * heroCos - offsetZ * heroSin;
        const blockDistance = tune.radius + otherTune.radius + 0.25;
        if (Math.abs(across) < blockDistance) {
          const peerHeading = headingTo(foe, other);
          const clearSide = across === 0 ? foe.side : across > 0 ? -1 : 1;
          const sidestepHeading = toHero + clearSide * (Math.PI / 2);
          for (let i = 0; i < SLOTS; i++) {
            const angle = i * SLOT_ANGLE;
            if (Math.abs(turnTo(angle, peerHeading)) < 0.65 || Math.abs(turnTo(angle, toHero)) < 0.55) {
              danger[i] = Math.max(danger[i]!, 0.8);
            }
            const sideAlign = Math.max(0, Math.cos(angle - sidestepHeading));
            interest[i] = clamp(Math.max(interest[i]!, 0.85 * sideAlign), 0, 1);
          }
        }
      }
    }
  }

  let minDanger = Infinity;
  for (let i = 0; i < SLOTS; i++) {
    if (danger[i]! < minDanger) minDanger = danger[i]!;
  }
  const maskLimit = minDanger + 0.35;

  const prevMap = foe.steer?.map;
  const hasPrev = Array.isArray(prevMap) && prevMap.length === SLOTS;
  const score = new Array<number>(SLOTS);
  for (let i = 0; i < SLOTS; i++) {
    const raw = danger[i]! >= maskLimit ? 0 : interest[i]! * (1 - danger[i]!);
    score[i] = hasPrev ? raw * 0.65 + prevMap[i]! * 0.35 : raw;
  }

  let bestSlot = -1;
  let bestScore = -1;
  for (let i = 0; i < SLOTS; i++) {
    if (danger[i]! >= maskLimit) continue;
    if (score[i]! > bestScore) {
      bestScore = score[i]!;
      bestSlot = i;
    }
  }

  let heading: number;
  if (bestSlot < 0) {
    heading = goalHeading;
  } else if (bestScore <= 1e-5) {
    // When forward slots are all masked, pick the safest tangential slot with a slight side tiebreak.
    let fallbackSlot = bestSlot;
    let fallbackRank = -Infinity;
    for (let i = 0; i < SLOTS; i++) {
      if (danger[i]! >= maskLimit) continue;
      const angle = i * SLOT_ANGLE;
      const rank = Math.cos(angle - goalHeading) + 0.05 * foe.side * Math.sin(angle - goalHeading);
      if (rank > fallbackRank) {
        fallbackRank = rank;
        fallbackSlot = i;
      }
    }
    heading = turnTo(0, fallbackSlot * SLOT_ANGLE);
  } else {
    const leftIndex = (bestSlot - 1 + SLOTS) % SLOTS;
    const rightIndex = (bestSlot + 1) % SLOTS;
    const left = danger[leftIndex]! >= maskLimit ? 0 : score[leftIndex]!;
    const mid = score[bestSlot]!;
    const right = danger[rightIndex]! >= maskLimit ? 0 : score[rightIndex]!;
    const denominator = 2 * (left - 2 * mid + right);
    let offset = Math.abs(denominator) > 1e-6 ? clamp((left - right) / denominator, -0.5, 0.5) : 0;
    if (offset < 0 && danger[leftIndex]! >= maskLimit) offset = 0;
    if (offset > 0 && danger[rightIndex]! >= maskLimit) offset = 0;
    heading = turnTo(0, (bestSlot + offset) * SLOT_ANGLE);
  }

  foe.steer = { ...foe.steer, map: score, heading, tick: w.time, hazardKey };
  return heading;
}

/** Applies turn-overshoot speed scaling and fitted acceleration/braking during chase only. */
export function shapeMotion(foe: Foe, dt: number): void {
  const { tune, boss } = kindOf(foe);
  if (foe.mood !== "chase" || boss || tune.rooted || tune.flies || dt <= 0) return;

  let targetVx = foe.vx;
  let targetVz = foe.vz;
  const targetSpeed = Math.hypot(targetVx, targetVz);

  if (targetSpeed > 1e-4) {
    const moveHeading = Math.atan2(targetVx, targetVz);
    const angleOff = Math.abs(turnTo(foe.heading, moveHeading));
    if (angleOff > 0.55 && angleOff < 1.75) {
      const scale = clamp(Math.cos(angleOff), 0.35, 1);
      targetVx *= scale;
      targetVz *= scale;
    }
  }

  const prevVx = foe.steer?.smoothedVx ?? targetVx;
  const prevVz = foe.steer?.smoothedVz ?? targetVz;
  const prevSpeed = Math.hypot(prevVx, prevVz);
  const desiredSpeed = Math.hypot(targetVx, targetVz);

  const braking = desiredSpeed < prevSpeed;
  const half = tune.heavy ? (braking ? 0.04 : 0.14) : braking ? 0.05 : 0.07;

  let nextVx = near(prevVx, targetVx, half, dt);
  let nextVz = near(prevVz, targetVz, half, dt);

  if (desiredSpeed < 1e-4 && Math.hypot(nextVx, nextVz) <= Math.max(0.05 * Math.max(tune.speed, 1), prevSpeed * 0.05)) {
    nextVx = 0;
    nextVz = 0;
  }

  foe.steer = { ...foe.steer, smoothedVx: nextVx, smoothedVz: nextVz };
  foe.vx = nextVx;
  foe.vz = nextVz;
}

/** Perceptual LOD update interval: 1 (60 Hz) for bosses, active attacks, close (<14 m), or in-view; 3/5 off-screen. */
export function lodInterval(w: World, foe: Foe): number {
  if (kindOf(foe).boss) return 1;
  if (foe.mood === "windup" || foe.mood === "lunge") return 1;
  const gap = flatGap(w.hero, foe);
  if (gap <= 14) return 1;
  if (Math.abs(turnTo(w.hero.yaw, headingTo(w.hero, foe))) < 1.15) return 1;
  return gap <= 24 ? 3 : 5;
}
