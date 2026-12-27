import { ATTACKERS } from "../arena/kinds";
import { kindOf, tuneOf } from "./bars";
import {
  type AiDiagnostics,
  type AiTraceEntry,
  type BarkKind,
  boldness,
  chance,
  clamp,
  flatGap,
  type Foe,
  headingTo,
  sees,
  type SenseState,
  turnTo,
  type World,
} from "./world";

/**
 * Tiers 1 & 2 nightmare coordination: observability and 3-tier bark decay, anti-thrashing curves and hysteresis,
 * dual-budget attack coordinator with foreground priority and 8 angular slots, and awareness/last-seen perception.
 */

export const COORDINATOR = {
  maxNear: 3,
  maxFar: 2,
  nearCadence: 0.28,
  farCadence: 0.42,
  slots: 8,
} as const;

/** From how deep in a level one more may attack up close and from afar, and with how many upgrades another may. */
export const BOLDER = { near: 0.3, far: 0.75, owns: { near: [2, 5], far: [3] } } as const;

interface CoordinatorMeta {
  nearAt?: number;
  farAt?: number;
  slotsAt?: number;
  lastStartTick: Record<number, number>;
  lastEndTick: Record<number, number>;
}
const coordinatorMeta = new WeakMap<AiDiagnostics, CoordinatorMeta>();

function metaOf(ai: AiDiagnostics): CoordinatorMeta {
  let meta = coordinatorMeta.get(ai);
  if (!meta) {
    meta = { lastStartTick: {}, lastEndTick: {} };
    coordinatorMeta.set(ai, meta);
  }
  return meta;
}

function pushTrace(ai: AiDiagnostics, entry: AiTraceEntry): void {
  if (ai.maxTrace <= 0) return;
  while (ai.trace.length >= ai.maxTrace) ai.trace.shift();
  ai.trace.push(entry);
}

// ---------- 1. Observability & 3-Tier Bark Decay ----------

export function createAiState(maxTrace = 256): AiDiagnostics {
  return {
    trace: [],
    maxTrace,
    oscillations: 0,
    teleports: 0,
    deflections: 0,
    barks: 0,
    attacks: {},
    toggles: {},
    barkHistory: {},
    nearCadence: 0,
    farCadence: 0,
    grants: {},
    slots: {},
    lastStep: -1,
  };
}

export function ensureAi(w: World): AiDiagnostics {
  return (w.ai ??= createAiState());
}

export function traceReject(w: World, foe: Foe, action: string, reason: string): void {
  const ai = ensureAi(w);
  const last = ai.trace.at(-1);
  if (last && last.kind === "reject" && last.id === foe.id && last.to === action && last.reason === reason && w.time - last.t < 0.4) {
    return;
  }
  pushTrace(ai, {
    t: w.time,
    id: foe.id,
    who: foe.who,
    kind: "reject",
    from: foe.mood,
    to: action,
    reason,
  });
}

export function traceTeleport(w: World, foe: Foe, reason: string): void {
  const ai = ensureAi(w);
  ai.teleports++;
  pushTrace(ai, {
    t: w.time,
    id: foe.id,
    who: foe.who,
    kind: "teleport",
    from: foe.mood,
    to: "teleport",
    reason,
  });
}

export function emitBark(w: World, foe: Foe, bark: BarkKind): 1 | 2 | 3 | null {
  const ai = ensureAi(w);
  const key = `${foe.who}:${bark}`;
  const cooldown = bark === "answer" ? 1.5 : 2.5;
  const prev = ai.barkHistory[key];
  if (prev && w.time - prev.last < cooldown) return null;

  const count = (prev?.count ?? 0) + 1;
  ai.barkHistory[key] = { count, last: w.time };
  const tier: 1 | 2 | 3 = count <= 2 ? 1 : count <= 5 ? 2 : 3;

  w.events.push({ kind: "bark", who: foe.who, id: foe.id, bark, tier, x: foe.x, y: foe.y + 1.2, z: foe.z });
  pushTrace(ai, {
    t: w.time,
    id: foe.id,
    who: foe.who,
    kind: "bark",
    from: foe.mood,
    to: bark,
    reason: `tier-${tier}`,
  });
  ai.barks++;
  return tier;
}

// ---------- 2. Anti-Thrashing Curves & Hysteresis ----------

export const cooldownCurve = (elapsed: number, duration: number): number => clamp(elapsed / Math.max(duration, 1e-4), 0, 1) ** 5;

export const runtimeCurve = (streak: number, maxStreak = 4): number => 1 - clamp(streak / Math.max(maxStreak, 1), 0, 1) ** 6;

const WAIT_COMMIT = 0.35;

export function shouldCommitWait(foe: Foe, rawWait: boolean, dt: number): boolean {
  const steer = (foe.steer ??= {});
  if (steer.waitMode === undefined) {
    steer.waitMode = rawWait;
    steer.commit = WAIT_COMMIT;
    return rawWait;
  }
  steer.commit = Math.max(0, (steer.commit ?? 0) - dt);
  if (rawWait !== steer.waitMode && steer.commit <= 0) {
    steer.waitMode = rawWait;
    steer.commit = WAIT_COMMIT;
  }
  return steer.waitMode;
}

export function assignReactionJitter(w: World, foe: Foe): number {
  if (flatGap(foe, w.hero) < 3.5) {
    foe.react = 0;
    return 0;
  }
  const peers = w.foes.filter((other) => other !== foe && other.mood === "chase" && flatGap(other, foe) <= 8).length;
  if (peers < 2) {
    foe.react = 0;
    return 0;
  }
  const jitter = 0.18 + chance(w) * 0.2;
  foe.react = jitter;
  return jitter;
}

// ---------- 3. Dual-Budget Attack Coordinator, Token Stealing & Angular Slots ----------

/** How deep into the night the banisher is: 0 in the first part of a level, 1 in the last. */
export const depthOf = (w: World): number => (w.level.parts.length > 1 ? w.part / (w.level.parts.length - 1) : 0);

export function attackBudgets(w: World): { near: number; far: number } {
  if (w.foes.some((foe) => Boolean(kindOf(foe).boss))) return { near: 1, far: 1 };
  const depth = depthOf(w);
  const near = Math.min(COORDINATOR.maxNear, ATTACKERS + (depth >= 0.45 || boldness(w) >= BOLDER.owns.far[0] ? 1 : 0));
  const far = Math.min(COORDINATOR.maxFar, depth >= BOLDER.far || boldness(w) >= BOLDER.owns.far[0] ? 2 : 1);
  return { near, far };
}

export function attackWeight(foe: Foe): number {
  const { tune, boss } = kindOf(foe);
  return !boss && !tune.ranged && tune.heavy ? 2 : 1;
}

function activeAttackWeight(w: World, far: boolean, exclude?: Foe): number {
  let sum = 0;
  for (const foe of w.foes) {
    if (foe === exclude) continue;
    const { boss, tune } = kindOf(foe);
    if (!boss && Boolean(tune.ranged) === far && (foe.mood === "windup" || foe.mood === "lunge")) {
      sum += attackWeight(foe);
    }
  }
  return sum;
}

const slotAngle = (w: World, slot: number): number => w.hero.yaw + (slot + 0.5) * ((Math.PI * 2) / COORDINATOR.slots);

function assignSlots(w: World, ai: AiDiagnostics): void {
  const chasers = w.foes.filter((foe) => !kindOf(foe).boss && foe.mood === "chase");
  const meta = metaOf(ai);
  if (
    meta.slotsAt !== undefined &&
    w.time - meta.slotsAt >= 0 &&
    w.time - meta.slotsAt < 0.1 &&
    chasers.every((foe) => ai.slots[foe.id] !== undefined)
  ) {
    return;
  }
  meta.slotsAt = w.time;
  ai.slots = {};
  chasers.sort((a, b) => flatGap(a, w.hero) - flatGap(b, w.hero) || a.id - b.id);
  const used = new Set<number>();

  for (const foe of chasers) {
    const foeAngle = headingTo(w.hero, foe);
    let bestSlot = 0;
    let bestScore = Infinity;
    for (let slot = 0; slot < COORDINATOR.slots; slot++) {
      if (used.size < COORDINATOR.slots && used.has(slot)) continue;
      const angle = slotAngle(w, slot);
      const angularDistance = Math.abs(turnTo(foeAngle, angle));
      const rearPenalty = 0.35 * Math.abs(turnTo(w.hero.yaw, angle));
      const score = angularDistance + rearPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestSlot = slot;
      }
    }
    used.add(bestSlot);
    ai.slots[foe.id] = bestSlot;
    (foe.steer ??= {}).slot = bestSlot;
  }
}

const STREAK_RESET_SECONDS = 4;

function decayAttackStreak(w: World, foe: Foe): void {
  if (foe.attackStreak && foe.lastAttackAt !== undefined && w.time - foe.lastAttackAt >= STREAK_RESET_SECONDS) {
    foe.attackStreak = 0;
  }
}

const needsOffscreenCourtesy = (w: World, foe: Foe): boolean =>
  w.foes.length > 1 && offscreenScale(w, foe) > 1 && foe.mood === "chase" && foe.t < 0.75;

function isCandidateReady(w: World, foe: Foe, far: boolean): boolean {
  const { tune, boss } = kindOf(foe);
  if (boss || Boolean(tune.ranged) !== far || foe.mood !== "chase") return false;
  if (foe.react && foe.react > 0) return false;
  if (foe.who === "phone" && foe.t <= 0.8) return false;
  if (needsOffscreenCourtesy(w, foe)) return false;
  if (flatGap(foe, w.hero) >= tune.near) return false;
  if (Math.abs(w.hero.y - foe.y) >= 1.6 && !tune.flies && !tune.ranged) return false;
  return sees(w, foe, w.hero, Math.max(1.2, tune.tall * 0.75));
}

function candidateScore(w: World, foe: Foe): number {
  const { tune } = kindOf(foe);
  const gap = flatGap(foe, w.hero);
  const inRange = gap <= tune.near;
  const proximity = clamp(1 - gap / Math.max(tune.near * 2, 4), 0, 1);
  const cameraAngle = turnTo(w.hero.yaw, headingTo(w.hero, foe));
  const sinceLast = foe.lastAttackAt !== undefined ? Math.max(0, w.time - foe.lastAttackAt) : 2.5;
  const streak = foe.attackStreak ?? 0;
  const opportunity = w.hero.snared > 0 || w.hero.pinned !== null || w.hero.draped > 0 ? 0.7 : 0;

  return (
    (inRange ? 2.0 : 0) +
    proximity +
    0.6 * Math.cos(cameraAngle) +
    0.5 * cooldownCurve(sinceLast, 2.5) +
    0.4 * runtimeCurve(streak) +
    opportunity
  );
}

export function stepCoordinator(w: World, dt: number): void {
  const ai = ensureAi(w);
  ai.nearCadence = Math.max(0, ai.nearCadence - dt);
  ai.farCadence = Math.max(0, ai.farCadence - dt);

  for (const foe of w.foes) decayAttackStreak(w, foe);
  assignSlots(w, ai);

  ai.grants = {};
  ai.lastStep = w.time;

  if (w.hero.diving?.phase === "air" || w.embrace !== null) return;

  const budgets = attackBudgets(w);
  for (const far of [false, true]) {
    const budget = far ? budgets.far : budgets.near;
    const activeWeight = activeAttackWeight(w, far);
    const remaining = Math.max(0, budget - activeWeight);
    if (remaining <= 0) continue;

    const ready = w.foes
      .filter((foe) => isCandidateReady(w, foe, far))
      .map((foe) => ({ foe, score: candidateScore(w, foe) }))
      .sort((a, b) => b.score - a.score || a.foe.id - b.foe.id);

    let spent = 0;
    for (const { foe, score } of ready) {
      const weight = attackWeight(foe);
      if ((activeWeight === 0 && spent === 0) || spent + weight <= remaining) {
        ai.grants[foe.id] = score;
        spent += weight;
      }
    }

    // Grant spare budget only after all directly ready foes have been served, so long-range secondary acts
    // (such as a lobbed throw over low cover) still work without ever starving an in-range peer.
    if (spent < remaining) {
      const secondary = w.foes
        .filter((foe) => {
          const { tune, boss } = kindOf(foe);
          return (
            !boss &&
            Boolean(tune.ranged) === far &&
            foe.mood === "chase" &&
            ai.grants[foe.id] === undefined &&
            !(foe.react && foe.react > 0) &&
            !needsOffscreenCourtesy(w, foe) &&
            (foe.who !== "phone" || foe.t > 0.8) &&
            flatGap(foe, w.hero) < Math.max(tune.near, 14)
          );
        })
        .map((foe) => ({ foe, score: candidateScore(w, foe) }))
        .sort((a, b) => b.score - a.score || a.foe.id - b.foe.id);

      for (const { foe, score } of secondary) {
        const weight = attackWeight(foe);
        if ((activeWeight === 0 && spent === 0) || spent + weight <= remaining) {
          ai.grants[foe.id] = score;
          spent += weight;
        }
      }
    }
  }
}

const channelCadence = (w: World, far: boolean): number => {
  const depth = depthOf(w);
  return far ? COORDINATOR.farCadence - 0.08 * depth : COORDINATOR.nearCadence - 0.06 * depth;
};

function stampCadence(w: World, ai: AiDiagnostics, far: boolean, preserveLonger: boolean): CoordinatorMeta {
  const cadence = channelCadence(w, far);
  if (far) ai.farCadence = preserveLonger ? Math.max(ai.farCadence, cadence) : cadence;
  else ai.nearCadence = preserveLonger ? Math.max(ai.nearCadence, cadence) : cadence;

  const meta = metaOf(ai);
  if (far) meta.farAt = w.time;
  else meta.nearAt = w.time;
  return meta;
}

export function coordinatorMayAttack(w: World, foe: Foe): boolean {
  const own = kindOf(foe);
  if (own.boss) return true;

  const ai = ensureAi(w);
  if (ai.lastStep !== w.time) stepCoordinator(w, 0);

  if (w.hero.diving?.phase === "air" || w.embrace !== null) {
    traceReject(w, foe, "attack", "finisher-grace");
    return false;
  }

  const far = Boolean(own.tune.ranged);
  const budgets = attackBudgets(w);
  const budget = far ? budgets.far : budgets.near;
  const activeWeight = activeAttackWeight(w, far, foe);
  const weight = attackWeight(foe);
  if (budget < 1 || (activeWeight > 0 && activeWeight + weight > budget)) {
    traceReject(w, foe, "attack", "budget");
    return false;
  }

  const cadence = far ? ai.farCadence : ai.nearCadence;
  const scale = offscreenScale(w, foe);
  const meta = coordinatorMeta.get(ai);
  const lastAt = far ? meta?.farAt : meta?.nearAt;
  const scaledWait = channelCadence(w, far) * scale;
  // Off-screen rear-angle courtesy: warn the banisher audibly before a blind-side attack during multi-foe fights.
  if (needsOffscreenCourtesy(w, foe)) {
    emitBark(w, foe, "flank");
    traceReject(w, foe, "attack", "offscreen-courtesy");
    return false;
  }
  if (cadence > 0 || (scale > 1 && lastAt !== undefined && w.time - lastAt < scaledWait)) {
    traceReject(w, foe, "attack", "cadence");
    return false;
  }

  if (ai.grants[foe.id] === undefined) {
    traceReject(w, foe, "attack", "priority");
    return false;
  }

  return true;
}

export function recordAttackStart(w: World, foe: Foe, attackName?: string): void {
  const ai = ensureAi(w);
  const meta = metaOf(ai);
  if (meta.lastStartTick[foe.id] === w.time) return;
  meta.lastStartTick[foe.id] = w.time;

  decayAttackStreak(w, foe);
  stampCadence(w, ai, Boolean(kindOf(foe).tune.ranged), false);

  const key = attackName ?? foe.who;
  ai.attacks[key] = (ai.attacks[key] ?? 0) + 1;
  foe.lastAttackAt = w.time;
  foe.attackStreak = (foe.attackStreak ?? 0) + 1;
}

export function recordAttackEnd(w: World, foe: Foe): void {
  const ai = ensureAi(w);
  const meta = metaOf(ai);
  if (meta.lastEndTick[foe.id] === w.time) return;
  meta.lastEndTick[foe.id] = w.time;

  stampCadence(w, ai, Boolean(kindOf(foe).tune.ranged), true);
  foe.lastAttackAt = w.time;
}

export function slotHeading(w: World, foe: Foe): { heading: number; slot: number } {
  const ai = ensureAi(w);
  const slot = ai.slots[foe.id] ?? foe.steer?.slot ?? (foe.id % COORDINATOR.slots);
  const ring = kindOf(foe).tune.ring;
  const angle = slotAngle(w, slot);
  const targetX = w.hero.x + Math.sin(angle) * ring;
  const targetZ = w.hero.z + Math.cos(angle) * ring;

  const ownAngle = headingTo(w.hero, foe);
  const crowdedSameSide = w.foes.some(
    (other) =>
      other !== foe &&
      !kindOf(other).boss &&
      other.side === foe.side &&
      Math.abs(turnTo(ownAngle, headingTo(w.hero, other))) < 0.55,
  );
  if (crowdedSameSide) foe.side = (foe.side === 1 ? -1 : 1) as 1 | -1;

  return { heading: headingTo(foe, { x: targetX, z: targetZ }), slot };
}

// ---------- 4. Awareness / Last-Seen Perception & Off-Screen Fairness ----------

export const offscreenScale = (w: World, foe: Foe): number =>
  Math.abs(turnTo(w.hero.yaw, headingTo(w.hero, foe))) > 1.35 && flatGap(foe, w.hero) > 3.2 ? 2.0 : 1.0;

export const hearingRangeScale = (w: World, foe: Foe): number =>
  Math.abs(turnTo(w.hero.yaw, headingTo(w.hero, foe))) > 1.35 && flatGap(foe, w.hero) > 3.5 ? 0.5 : 1.0;

const INTUITION_WINDOW = 2.5;
const SEARCH_PUSH_DISTANCE = 5;

export function stepPerception(w: World, foe: Foe, dt: number): SenseState {
  const { hero } = w;
  const visible = sees(w, foe, hero);

  if (!foe.sense) {
    const inCombatSpawn = flatGap(foe, hero) <= 18 || visible;
    foe.sense = inCombatSpawn
      ? {
          lastSeen: { x: hero.x, y: hero.y, z: hero.z },
          seenAt: w.time,
          awareness: 1,
          alert: "alert",
          firsthand: true,
          searchTime: 0,
        }
      : {
          lastSeen: null,
          seenAt: -Infinity,
          awareness: 0,
          alert: "calm",
          firsthand: false,
          searchTime: 0,
        };
  }

  const sense = foe.sense;
  const tune = tuneOf(foe);

  if (visible) {
    const prevAlert = sense.alert;
    sense.lastSeen = { x: hero.x, y: hero.y, z: hero.z };
    sense.seenAt = w.time;
    sense.firsthand = true;
    sense.searchTime = 0;

    if (flatGap(foe, hero) <= 5 || foe.health < tune.health || prevAlert === "alert") {
      sense.awareness = 1;
    } else {
      const inFront = Math.abs(turnTo(foe.heading, headingTo(foe, hero))) < 0.9;
      const rate = inFront ? 1.8 : 0.7;
      sense.awareness = clamp(sense.awareness + rate * dt, 0, 1);
    }

    sense.alert = sense.awareness >= 0.75 ? "alert" : "wary";
    if (prevAlert !== "alert" && sense.alert === "alert") emitBark(w, foe, "alert");
    return sense;
  }

  // Non-telepathic peer relay: off-screen nightmares hear relays at half range.
  const relayRange = 10 * hearingRangeScale(w, foe);
  const relayPeer = w.foes.find(
    (other) =>
      other !== foe &&
      flatGap(other, foe) <= relayRange &&
      other.sense?.alert === "alert" &&
      other.sense.firsthand &&
      other.sense.lastSeen !== null &&
      w.time - other.sense.seenAt <= INTUITION_WINDOW &&
      (sense.lastSeen === null || other.sense.seenAt > sense.seenAt),
  );
  if (relayPeer?.sense?.lastSeen) {
    const prevAlert = sense.alert;
    sense.lastSeen = { ...relayPeer.sense.lastSeen };
    sense.seenAt = relayPeer.sense.seenAt;
    sense.firsthand = false;
    sense.awareness = Math.max(sense.awareness, 0.8);
    sense.searchTime = 0;
    sense.alert = "alert";
    if (prevAlert !== "alert") emitBark(w, foe, "answer");
    return sense;
  }

  const sinceSeen = w.time - sense.seenAt;
  const distanceFromLastSeen = sense.lastSeen ? flatGap(hero, sense.lastSeen) : Infinity;
  if (sense.lastSeen !== null && sinceSeen <= INTUITION_WINDOW && distanceFromLastSeen <= SEARCH_PUSH_DISTANCE) {
    // Decay from peak awareness toward sustained level while intuition still holds.
    sense.awareness = Math.max(0.75, sense.awareness - 0.1 * dt);
    return sense;
  }

  sense.searchTime += dt;
  sense.awareness = Math.max(0, sense.awareness - 0.25 * dt);
  if (sense.alert === "alert") {
    sense.alert = "search";
    emitBark(w, foe, "lost");
  } else if (sense.awareness <= 0) {
    sense.alert = "calm";
  }

  return sense;
}

export function firstShotMissOffset(w: World, foe: Foe): number {
  const sense = (foe.sense ??= {
    lastSeen: { x: w.hero.x, y: w.hero.y, z: w.hero.z },
    seenAt: w.time,
    awareness: 1,
    alert: "alert",
    firsthand: true,
    searchTime: 0,
  });
  if (sense.openedFire) return 0;
  sense.openedFire = true;
  const offscreen = Math.abs(turnTo(w.hero.yaw, headingTo(w.hero, foe))) > 1.2;
  if (!offscreen || !kindOf(foe).tune.ranged) return 0;
  return foe.side * 0.14;
}
