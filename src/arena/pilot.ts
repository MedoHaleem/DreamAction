import { divePostureHeight, HERO, lookOf, type Orders, STEP, turnTo, type V3 } from "./banisher";
import { SPELLS } from "./cards";
import { advance, type Block, createFight, createRun, type Fight, inSight, shapeOf } from "./fight";
import { KINDS, PURSUER } from "./kinds";
import { bossOf, isAloft } from "./marionette";
import { ATTACKS, handAt } from "./marionette-acts";
import { FLOOR, POSTS } from "./place";
import { WEAPONS, type WeaponName } from "./weapons";

export interface ArenaReport {
  mode: "run" | "endless";
  won: boolean;
  seconds: number;
  felled: number;
  lostHealth: number;
  maxMeleeAttackers: number;
  maxRangedAttackers: number;
  stuckBlocks: number;
  outOfBounds: number;
  bossReached: boolean;
  bossBeaten: boolean;
  waveReached: number;
}

export interface ArenaPilot {
  yaw: number;
  pitch: number;
  luck: number;
  side: 1 | -1;
  switchWait: number;
  sideTimer: number;
}

export function createArenaPilot(f: Fight, seed = 1): ArenaPilot {
  return {
    yaw: f.hero.yaw,
    pitch: 0,
    luck: (seed >>> 0) || 1,
    side: 1,
    switchWait: 0,
    sideTimer: 2,
  };
}

function roll(p: ArenaPilot): number {
  p.luck = (p.luck * 1664525 + 1013904223) >>> 0;
  return p.luck / 4294967296;
}

function eyeOf(f: Fight, yaw: number, pitch: number): V3 {
  const [x, y, z] = lookOf(yaw, pitch);
  const up = 0.68 + 0.92 * divePostureHeight(f.hero.diving) + (f.hero.diving?.y ?? 0);
  return [f.hero.x - x * 3 - Math.cos(yaw) * 0.55, up - y * 3, f.hero.z - z * 3 + Math.sin(yaw) * 0.55];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function pointToLineDist(px: number, pz: number, lx: number, lz: number, heading: number): number {
  return Math.abs((px - lx) * Math.cos(heading) - (pz - lz) * Math.sin(heading));
}

function aimPoint(f: Fight, block: Block): V3 {
  const [weakUp, weakOut, low, high] = shapeOf(block);
  const [sin, cos] = [Math.sin(block.heading), Math.cos(block.heading)];
  const [dx, dz] = [block.x - f.hero.x, block.z - f.hero.z];
  const gap = Math.hypot(dx, dz) || 1;
  const faces = KINDS[block.kind].faces;
  const open = faces === 0 || ((dx / gap) * sin + (dz / gap) * cos) * faces < 0.05;
  if (open) return [block.x + sin * weakOut, weakUp, block.z + cos * weakOut];
  return [block.x, (low + high) * 0.55, block.z];
}

function pickTarget(f: Fight): Block | null {
  const { hero } = f;
  const active = f.blocks.filter((b) => b.mood !== "rise" && b.mood !== "held" && !isAloft(b));
  if (active.length === 0) return null;
  let best: Block | null = null;
  let bestScore = Infinity;
  for (const b of active) {
    const gap = Math.hypot(b.x - hero.x, b.z - hero.z);
    const visible = inSight(hero, b);
    const urgent = (b.mood === "windup" || b.mood === "lunge") && b.kind !== "phone" && gap < 8 ? -4.5 : 0;
    const bossBias = b.kind === "marionette" ? (b.mood === "stagger" ? -3 : 0.5) : 0;
    const kindBias = b.kind === "teeth" && gap < 6 ? -1.5 : 0;
    const score = gap + (visible ? 0 : 7) + urgent + bossBias + kindBias;
    if (score < bestScore) {
      bestScore = score;
      best = b;
    }
  }
  return best;
}

function pickWeapon(f: Fight, target: Block, gap: number): WeaponName {
  const { hero } = f;
  const nearbyCluster = f.blocks.filter((b) => b !== target && b.mood !== "rise" && Math.hypot(b.x - target.x, b.z - target.z) < 2.6).length;
  if (target.kind === "pursuer") return "telescope";
  if (target.kind === "marionette") {
    if (target.mood === "stagger") return gap < 12 ? "mirror" : "telescope";
    return gap > 10 ? "telescope" : "mirror";
  }
  if (gap < 4.2 && target.kind !== "phone" && hero.rounds.crescent > 0) return "crescent";
  if (nearbyCluster >= 2) return "toy";
  if (target.kind === "teeth") return gap < 7 ? "nightlight" : "lamplighter";
  if (gap > 11) return "telescope";
  return f.blocks.length >= 4 && gap < 10 ? "mirror" : "lamplighter";
}

function pickMoveHeading(f: Fight, p: ArenaPilot, target: Block | null): { heading: number | null; sprint: boolean } {
  const { hero, boss } = f;
  const safeRim = FLOOR - 2.0;
  let bestHeading: number | null = null;
  let bestScore = -Infinity;

  for (let i = 0; i < 12; i++) {
    const h = (i * Math.PI * 2) / 12;
    const ux = Math.sin(h);
    const uz = Math.cos(h);
    const stepX = hero.x + ux * 1.4;
    const stepZ = hero.z + uz * 1.4;
    const out = Math.hypot(stepX, stepZ);

    let score = 0;
    if (out > safeRim) score -= 40 + (out - safeRim) * 25;
    for (const post of POSTS) {
      const postGap = Math.hypot(stepX - post.x, stepZ - post.z);
      const minDistance = post.r + HERO.radius + 0.85;
      if (postGap < minDistance) score -= 35 * (1 - postGap / minDistance) + 10;
    }
    for (const ring of f.rings) {
      const rx = stepX - ring.x;
      const rz = stepZ - ring.z;
      const ringGap = Math.hypot(rx, rz);
      if (ringGap < 4.0) {
        const align = (rx * Math.sin(ring.heading) + rz * Math.cos(ring.heading)) / (ringGap || 1);
        if (align > 0.6) score -= 24 * (1 - ringGap / 4.0);
      }
    }
    if (boss) {
      for (const lane of boss.lanes) {
        const laneDistance = pointToLineDist(stepX, stepZ, lane.x, lane.z, lane.heading);
        if (laneDistance < ATTACKS.strings.wide + 0.8) score -= 32;
      }
      const bossBlock = bossOf(f);
      if (bossBlock?.attack === "drop" && (bossBlock.at ?? 0) > ATTACKS.drop.up && (bossBlock.at ?? 0) < ATTACKS.drop.lands) {
        const dropDistance = Math.hypot(stepX - boss.target.x, stepZ - boss.target.z);
        if (dropDistance < ATTACKS.drop.radius + 1.0) score -= 45;
      }
      if (bossBlock?.attack === "whirl" && (bossBlock.at ?? 0) > ATTACKS.whirl.spins[0]) {
        const whirlDistance = Math.hypot(stepX - bossBlock.x, stepZ - bossBlock.z);
        if (whirlDistance < ATTACKS.whirl.reach + 1.6) score -= 30;
      }
    }
    for (const b of f.blocks) {
      if (b.mood === "rise" || isAloft(b)) continue;
      const blockGap = Math.hypot(stepX - b.x, stepZ - b.z);
      const keep = b.kind === "marionette" ? 4.5 : b.kind === "phone" ? 3.5 : 3.2;
      if (blockGap < keep) score -= 12 * (1 - blockGap / keep);
      if ((b.mood === "windup" || b.mood === "lunge") && b.kind !== "phone" && blockGap < 4.5) score -= 16;
    }
    if (target) {
      const targetGap = Math.hypot(target.x - hero.x, target.z - hero.z);
      const nextGap = Math.hypot(target.x - stepX, target.z - stepZ);
      const wish = target.kind === "marionette" ? 7.5 : target.kind === "pursuer" ? 8.0 : 6.2;
      const err = Math.abs(nextGap - wish);
      score -= err * 1.4;
      if (!inSight(hero, target) && nextGap < targetGap) score += 2.2;
      const toTarget = Math.atan2(target.x - hero.x, target.z - hero.z);
      const orbitHeading = toTarget + (p.side * Math.PI) / 2;
      score += Math.cos(h - orbitHeading) * 1.8;
    } else {
      score -= out * 0.5;
    }

    if (score > bestScore) {
      bestScore = score;
      bestHeading = h;
    }
  }

  const targetGap = target ? Math.hypot(target.x - hero.x, target.z - hero.z) : 0;
  const sprint = targetGap > 8.5 && f.rings.length === 0;
  return { heading: bestHeading, sprint };
}

function shouldDodge(f: Fight): { dodge: boolean; dirHeading: number | null } {
  const { hero, boss } = f;
  if (hero.dodging !== null || hero.dodgeWait > 0) return { dodge: false, dirHeading: null };
  if (hero.tangled > 0) return { dodge: true, dirHeading: null };

  for (const ring of f.rings) {
    const dx = hero.x - ring.x;
    const dz = hero.z - ring.z;
    const gap = Math.hypot(dx, dz);
    if (gap < 2.6) {
      const dot = (dx * Math.sin(ring.heading) + dz * Math.cos(ring.heading)) / (gap || 1);
      if (dot > 0.78) return { dodge: true, dirHeading: ring.heading + Math.PI / 2 };
    }
  }

  for (const b of f.blocks) {
    if (b.kind === "marionette" || b.kind === "phone" || b.mood === "rise") continue;
    const own = KINDS[b.kind];
    const gap = Math.hypot(hero.x - b.x, hero.z - b.z);
    if (b.mood === "lunge" && gap < own.reach + 2.2) {
      return { dodge: true, dirHeading: b.heading + Math.PI / 2 };
    }
    const windLen = b.kind === "pursuer" && b.slams ? PURSUER.raise : own.windup;
    if (b.mood === "windup" && b.t >= windLen * 0.72 && gap < own.near + 0.9) {
      return { dodge: true, dirHeading: Math.atan2(hero.x - b.x, hero.z - b.z) + Math.PI / 2 };
    }
  }

  if (boss) {
    const bossBlock = bossOf(f);
    if (bossBlock && bossBlock.attack) {
      const at = bossBlock.at ?? 0;
      const gap = Math.hypot(hero.x - bossBlock.x, hero.z - bossBlock.z);
      if (bossBlock.attack === "sweep" && at >= ATTACKS.sweep.blow[0] - 0.12 && at <= ATTACKS.sweep.blow[1] && gap < ATTACKS.sweep.reach + HERO.radius + 0.5) {
        return { dodge: true, dirHeading: Math.atan2(hero.x - bossBlock.x, hero.z - bossBlock.z) };
      }
      if (bossBlock.attack === "drop" && at >= ATTACKS.drop.lands - 0.35 && at <= ATTACKS.drop.lands && Math.hypot(hero.x - boss.target.x, hero.z - boss.target.z) < ATTACKS.drop.radius + 0.6) {
        return { dodge: true, dirHeading: Math.atan2(hero.x - boss.target.x, hero.z - boss.target.z) };
      }
      if (bossBlock.attack === "hand") {
        const far = handAt(at, boss.reach);
        if (far !== null) {
          const hx = bossBlock.x + Math.sin(bossBlock.heading) * far;
          const hz = bossBlock.z + Math.cos(bossBlock.heading) * far;
          if (Math.hypot(hero.x - hx, hero.z - hz) < ATTACKS.hand.radius + 1.5) {
            return { dodge: true, dirHeading: bossBlock.heading + Math.PI / 2 };
          }
        }
      }
      if (bossBlock.attack === "whirl" && at >= ATTACKS.whirl.spins[0] && gap < ATTACKS.whirl.reach + 0.9) {
        return { dodge: true, dirHeading: Math.atan2(hero.x - bossBlock.x, hero.z - bossBlock.z) };
      }
    }
    for (const lane of boss.lanes) {
      if (lane.t >= ATTACKS.strings.falls - 0.22 && lane.t <= ATTACKS.strings.falls + 0.05 && pointToLineDist(hero.x, hero.z, lane.x, lane.z, lane.heading) < ATTACKS.strings.wide + 0.6) {
        return { dodge: true, dirHeading: lane.heading + Math.PI / 2 };
      }
    }
    if (boss.snare && !boss.snare.caught) {
      const dx = hero.x - boss.snare.x;
      const dz = hero.z - boss.snare.z;
      const gap = Math.hypot(dx, dz);
      if (gap < 2.6) {
        const dot = (dx * Math.sin(boss.snare.heading) + dz * Math.cos(boss.snare.heading)) / (gap || 1);
        if (dot > 0.75) return { dodge: true, dirHeading: boss.snare.heading + Math.PI / 2 };
      }
    }
  }

  return { dodge: false, dirHeading: null };
}

function pickDiveVector(f: Fight, preferredHeading: number | null, fallbackYaw: number): { ahead: number; right: number } {
  const { hero } = f;
  const base = preferredHeading ?? fallbackYaw;
  let best = base;
  let bestScore = -Infinity;
  for (let i = 0; i < 8; i++) {
    const h = base + (i * Math.PI) / 4;
    const endX = hero.x + Math.sin(h) * 3.8;
    const endZ = hero.z + Math.cos(h) * 3.8;
    const out = Math.hypot(endX, endZ);
    let score = Math.cos(h - base) * 2;
    if (out > FLOOR - 1.0) score -= 25;
    for (const post of POSTS) {
      if (Math.hypot(endX - post.x, endZ - post.z) < post.r + HERO.radius + 0.6) score -= 18;
    }
    if (score > bestScore) {
      bestScore = score;
      best = h;
    }
  }
  const rel = best - fallbackYaw;
  return { ahead: Math.cos(rel), right: -Math.sin(rel) };
}

export function steerArena(f: Fight, p: ArenaPilot): Orders {
  const { hero } = f;
  p.switchWait = Math.max(0, p.switchWait - STEP);
  if ((p.sideTimer -= STEP) <= 0) {
    p.sideTimer = 2.5 + roll(p) * 2.5;
    if (roll(p) < 0.45) p.side = p.side === 1 ? -1 : 1;
  }

  const target = pickTarget(f);
  let desiredYaw = p.yaw;
  let desiredPitch = 0;
  let targetPos: V3 | null = null;

  if (target) {
    targetPos = aimPoint(f, target);
    let [aimYaw, aimPitch] = [Math.atan2(targetPos[0] - hero.x, targetPos[2] - hero.z), 0];
    for (let i = 0; i < 4; i++) {
      const eye = eyeOf(f, aimYaw, aimPitch);
      aimYaw = Math.atan2(targetPos[0] - eye[0], targetPos[2] - eye[2]);
      aimPitch = -Math.atan2(targetPos[1] - eye[1], Math.hypot(targetPos[0] - eye[0], targetPos[2] - eye[2]));
    }
    desiredYaw = aimYaw;
    desiredPitch = clamp(aimPitch, -1.1, 1.1);
  }

  const dyaw = turnTo(p.yaw, desiredYaw);
  const dpitch = desiredPitch - p.pitch;
  p.yaw += clamp(dyaw, -12 * STEP, 12 * STEP);
  p.pitch = clamp(p.pitch + clamp(dpitch, -8 * STEP, 8 * STEP), -1.1, 1.1);

  const orders: Orders = {
    ahead: 0,
    right: 0,
    yaw: p.yaw,
    pitch: p.pitch,
    eye: eyeOf(f, p.yaw, p.pitch),
    aim: false,
    fire: false,
    dodge: false,
    reload: false,
    sprint: false,
    cast: null,
    weapon: null,
  };

  const move = pickMoveHeading(f, p, target);
  if (move.heading !== null) {
    const rel = move.heading - p.yaw;
    orders.ahead = Math.cos(rel);
    orders.right = -Math.sin(rel);
    orders.sprint = move.sprint;
  }

  const danger = shouldDodge(f);
  if (danger.dodge) {
    orders.dodge = true;
    const diveVec = pickDiveVector(f, danger.dirHeading, p.yaw);
    orders.ahead = diveVec.ahead;
    orders.right = diveVec.right;
    orders.sprint = false;
  }

  const gun = WEAPONS[hero.weapon];
  if (target && targetPos) {
    const gap = Math.hypot(target.x - hero.x, target.z - hero.z);
    const wants = pickWeapon(f, target, gap);
    if (wants !== hero.weapon && p.switchWait === 0 && hero.drawing === 0 && hero.reloading === 0 && hero.cool === 0) {
      orders.weapon = wants;
      p.switchWait = 1.2;
    }

    const aimErr = Math.hypot(turnTo(p.yaw, desiredYaw), p.pitch - desiredPitch);
    const clear = inSight(hero, target);
    if (aimErr < 0.09 && clear && hero.drawing === 0 && !orders.dodge) {
      orders.fire = true;
      orders.sprint = false;
    }
    const minThreatGap = f.blocks.reduce((m, b) => (b.mood === "rise" ? m : Math.min(m, Math.hypot(b.x - hero.x, b.z - hero.z))), Infinity);
    if (hero.shots === 0 || (hero.shots <= 1 && gun.shots > 2 && minThreatGap > 4.5 && !orders.fire)) {
      orders.reload = true;
    }
  } else if (hero.shots < gun.shots) {
    orders.reload = true;
  }

  if (!hero.casting && hero.dodging === null && !orders.dodge && target) {
    const stars = hero.lucidity;
    const bossBlock = bossOf(f);
    const nearCount = f.blocks.filter((b) => b.mood !== "rise" && !isAloft(b) && Math.hypot(b.x - hero.x, b.z - hero.z) < SPELLS.stand.radius - 0.5).length;
    const clusterCount = f.blocks.filter((b) => b.mood !== "rise" && !isAloft(b) && Math.hypot(b.x - target.x, b.z - target.z) < 5.0).length;

    if ((hero.bound > 0 || hero.tangled > 0 || hero.health <= 62) && stars >= SPELLS.blanket.cost && !f.blanket) {
      orders.cast = "blanket";
    } else if (stars >= SPELLS.embrace.cost && !f.embrace && Math.hypot(target.x - hero.x, target.z - hero.z) < SPELLS.embrace.reach - 0.5 && inSight(hero, target) && (target.kind !== "marionette" || target.mood === "stagger") && (hero.health < 78 || target.kind === "pursuer" || target.kind === "marionette")) {
      orders.cast = "embrace";
    } else if (stars >= SPELLS.angel.cost && !f.angel && (clusterCount >= 2 || (bossBlock !== undefined && bossBlock.mood !== "rise" && bossBlock.mood !== "stagger" && !isAloft(bossBlock)))) {
      orders.cast = "angel";
    } else if (stars >= SPELLS.collapse.cost && !f.collapse && (clusterCount >= 2 || (bossBlock !== undefined && bossBlock.mood !== "rise" && !isAloft(bossBlock)))) {
      orders.cast = "collapse";
    } else if (stars >= SPELLS.stand.cost && !f.stand && (nearCount >= 2 || f.rings.length >= 2 || (bossBlock !== undefined && (bossBlock.attack === "whirl" || bossBlock.attack === "sweep") && Math.hypot(bossBlock.x - hero.x, bossBlock.z - hero.z) < SPELLS.stand.radius))) {
      orders.cast = "stand";
    }
  }

  return orders;
}

interface BlockTrack {
  refX: number;
  refZ: number;
  time: number;
}

function runLoop(f: Fight, p: ArenaPilot, mode: "run" | "endless", maxSeconds: number): ArenaReport {
  const steps = Math.round(maxSeconds / STEP);
  let maxMeleeAttackers = 0;
  let maxRangedAttackers = 0;
  let outOfBounds = 0;
  let bossReached = Boolean(f.boss);
  let bossBeaten = false;
  let waveReached = f.run?.wave ?? 0;
  let lostHealth = 0;
  let prevHealth = f.hero.health;
  const tracks = new Map<number, BlockTrack>();
  const stuckIds = new Set<number>();

  for (let i = 0; i < steps && !f.over; i++) {
    advance(f, steerArena(f, p));

    if (f.hero.health < prevHealth) lostHealth += prevHealth - f.hero.health;
    prevHealth = f.hero.health;

    if (f.boss) bossReached = true;
    if (f.won !== null) bossBeaten = true;
    if (f.run && f.run.wave > waveReached && f.run.wave < 4) waveReached = f.run.wave;

    let melee = 0;
    let ranged = 0;
    for (const b of f.blocks) {
      if (b.mood === "windup" || b.mood === "lunge") {
        if (b.kind === "phone") ranged++;
        else if (b.kind !== "marionette") melee++;
      }
      if (!isAloft(b)) {
        const r = KINDS[b.kind].radius;
        if (Math.hypot(b.x, b.z) >= FLOOR) outOfBounds++;
        for (const post of POSTS) {
          if (Math.hypot(b.x - post.x, b.z - post.z) < post.r + r - 0.02) outOfBounds++;
        }
      }
      const speed = Math.hypot(b.pace.ahead, b.pace.left);
      if (b.mood === "chase" && speed > 0.35) {
        const track = tracks.get(b.id);
        if (!track) {
          tracks.set(b.id, { refX: b.x, refZ: b.z, time: 0 });
        } else if (Math.hypot(b.x - track.refX, b.z - track.refZ) >= 0.35) {
          track.refX = b.x;
          track.refZ = b.z;
          track.time = 0;
        } else {
          track.time += STEP;
          if (track.time >= 2.5) stuckIds.add(b.id);
        }
      } else {
        tracks.delete(b.id);
      }
    }

    if (Math.hypot(f.hero.x, f.hero.z) >= FLOOR) outOfBounds++;
    for (const post of POSTS) {
      if (Math.hypot(f.hero.x - post.x, f.hero.z - post.z) < post.r + HERO.radius - 0.02) outOfBounds++;
    }

    maxMeleeAttackers = Math.max(maxMeleeAttackers, melee);
    maxRangedAttackers = Math.max(maxRangedAttackers, ranged);
  }

  return {
    mode,
    won: f.won !== null || (mode === "endless" && !f.over),
    seconds: f.time,
    felled: f.felled,
    lostHealth,
    maxMeleeAttackers,
    maxRangedAttackers,
    stuckBlocks: stuckIds.size,
    outOfBounds,
    bossReached,
    bossBeaten,
    waveReached,
  };
}

export function playArenaEndless(opts?: { seed?: number; seconds?: number; dream?: boolean }): ArenaReport {
  const seed = opts?.seed ?? 1;
  const seconds = opts?.seconds ?? 45;
  const dream = opts?.dream ?? true;
  const f = createFight(seed, dream);
  const p = createArenaPilot(f, seed);
  return runLoop(f, p, "endless", seconds);
}

export function playArenaRun(opts?: { seed?: number; maxSeconds?: number }): ArenaReport {
  const seed = opts?.seed ?? 1;
  const maxSeconds = opts?.maxSeconds ?? 240;
  const f = createRun(seed);
  const p = createArenaPilot(f, seed);
  return runLoop(f, p, "run", maxSeconds);
}
