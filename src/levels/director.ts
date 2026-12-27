import { HERO } from "../arena/banisher";
import { kindOf } from "./bars";
import { clamp, type DirectorState, flatGap, type World } from "./world";

/**
 * Frequency-based pacing director: tracks combat intensity and cycles
 * buildup -> sustain -> fade -> relax with an explicit static opt-out for deterministic trials.
 */

export const DIRECTOR = {
  peakAt: 0.72,
  sustain: 3.5,
  fadeFloor: 0.35,
  relax: 5.0,
  relaxAdvance: 10,
  decayRate: 0.14,
} as const;

export function createDirector(isStatic = false): DirectorState {
  return {
    phase: "buildup",
    intensity: 0,
    timer: 0,
    peakCount: 0,
    lastHealth: HERO.health,
    lastProgress: 0,
    static: isStatic,
  };
}

export function ensureDirector(w: World): DirectorState {
  if (!w.director) {
    const state = createDirector(false);
    state.lastHealth = w.hero.health;
    state.lastProgress = w.s;
    w.director = state;
  }
  return w.director;
}

export function stepDirector(w: World, dt: number): void {
  const director = ensureDirector(w);
  if (director.static) return;

  const healthLoss = Math.max(0, director.lastHealth - w.hero.health);
  director.lastHealth = w.hero.health;

  const attacking = w.foes.filter((foe) => foe.mood === "windup" || foe.mood === "lunge").length;
  const activeNonBoss = w.foes.filter((foe) => !kindOf(foe).boss).length;
  const nearbyFalls = w.events.filter((event) => event.kind === "fall" && flatGap(event, w.hero) <= 6).length;

  const rise =
    healthLoss / 45 +
    (w.hero.health < 40 ? 0.08 * dt : 0) +
    attacking * 0.06 * dt +
    nearbyFalls * 0.08;
  // Never decay intensity while attackers are winding up or lunging.
  const decay = attacking === 0 ? DIRECTOR.decayRate * dt : 0;
  director.intensity = clamp(director.intensity + rise - decay, 0, 1);

  switch (director.phase) {
    case "buildup":
      if (director.intensity >= DIRECTOR.peakAt) {
        director.phase = "sustain";
        director.timer = DIRECTOR.sustain;
        director.peakCount++;
      }
      break;
    case "sustain":
      director.timer -= dt;
      if (director.timer <= 0) {
        director.phase = "fade";
        director.timer = 0;
      }
      break;
    case "fade":
      if (director.intensity <= DIRECTOR.fadeFloor || (activeNonBoss === 0 && director.intensity <= 0.5)) {
        director.phase = "relax";
        director.timer = DIRECTOR.relax;
        director.lastProgress = w.s;
      }
      break;
    case "relax":
      director.timer -= dt;
      if (director.timer <= 0 || w.s - director.lastProgress >= DIRECTOR.relaxAdvance) {
        director.phase = "buildup";
        director.timer = 0;
      }
      break;
  }
}

export function canTrickle(w: World, beatId: string, maxConcurrent: number): boolean {
  const beatFoes = w.foes.filter((foe) => foe.beat === beatId);
  const here = beatFoes.length;
  if (here === 0) return true;

  const director = ensureDirector(w);
  if (director.static) return here < maxConcurrent;

  const threatWeight = beatFoes.reduce((sum, foe) => sum + (kindOf(foe).tune.heavy ? 2 : 1), 0);
  if (threatWeight >= maxConcurrent + 2) return false;

  const hasBoss = beatFoes.some((foe) => Boolean(kindOf(foe).boss));
  if ((director.phase === "fade" || director.phase === "relax") && here >= Math.max(3, Math.ceil(maxConcurrent * 0.6)) && !hasBoss) return false;

  return true;
}
