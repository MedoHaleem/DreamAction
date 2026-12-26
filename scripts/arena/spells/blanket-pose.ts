import type { V3 } from "../../../src/arena/banisher";
import type { SpellScene } from "./spell";

/**
 * Weighted Blanket timing, envelopes, breathing rhythm, and aiming-corridor clearance.
 * Everything is pure and deterministic from `(t, scene)` so animation stays smooth and testable.
 */

export const BLANKET_SPEC = { lasts: 6.0, radius: 3.5, enter: 0.35, leave: 0.6, upgradedLasts: 9.0, upgradedRadius: 5.5, pulseInterval: 1.5 } as const;

export const TAU = Math.PI * 2;

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

export const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};

/** Deterministic value in [0, 1) for a stroke or mote index and salt. */
export const chance = (n: number, salt: number): number => {
  const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

/** Whether the sanctuary is active at elapsed spell time `t`. */
export const activeAt = (t: number, lasts: number = BLANKET_SPEC.lasts): boolean => Number.isFinite(t) && t >= 0 && t < lasts;

/** Smooth 0..1 entry curve across the first `enter` seconds. */
export const enterAt = (t: number): number => (t <= 0 ? 0 : smooth(0, BLANKET_SPEC.enter, t));

/** Smooth 0..1 exit curve across the final `leave` seconds. */
export const leaveAt = (t: number, lasts: number = BLANKET_SPEC.lasts): number =>
  t >= lasts ? 1 : smooth(lasts - BLANKET_SPEC.leave, lasts, t);

/** Overall visibility & strength envelope: 0 at edges, smoothly 1 across the sustained sanctuary. */
export const envelopeAt = (t: number, lasts: number = BLANKET_SPEC.lasts): number =>
  activeAt(t, lasts) ? enterAt(t) * (1 - leaveAt(t, lasts)) : 0;

/** Unfolding sanctuary radius in metres: settles cleanly to `maxRadius` (3.5m base, 5.5m upgraded) after `enter`. */
export const radiusAt = (
  t: number,
  lasts: number = BLANKET_SPEC.lasts,
  maxRadius: number = BLANKET_SPEC.radius,
): number => {
  if (!activeAt(t, lasts)) return 0;
  return maxRadius * (0.9 + 0.1 * enterAt(t)) * (1 - 0.05 * leaveAt(t, lasts));
};

/** Elapsed seconds since the latest soothing starlight pulse wave (returns -1 when none active). */
export const pulseAgeAt = (t: number, clock: number, pulseAt?: number): number => {
  if (pulseAt !== undefined && Number.isFinite(pulseAt)) {
    const age = clock - pulseAt;
    return age >= 0 && age < 0.9 ? age : -1;
  }
  // Auto-pulse every 1.5s when `pulseAt` is omitted (e.g. standalone preview).
  if (t < 0.35) return -1;
  const age = (t - 0.35) % BLANKET_SPEC.pulseInterval;
  return age < 0.9 ? age : -1;
};

/** Continuous phase combining spell elapsed time and un-slowed arena clock. */
export const phaseAt = (t: number, clock: number): number => {
  const c = Number.isFinite(clock) ? clock : 0;
  return t * 0.65 + c * 0.35;
};

/** Slow, calming weighted breath in [0, 1]. */
export const breatheAt = (t: number, clock: number): number => 0.5 + 0.5 * Math.sin(phaseAt(t, clock) * 2.1);

/** Gentle rotation angle (radians) for the floor stitch-arcs and sanctuary canopy. */
export const ringSpinAt = (t: number, clock: number): number => phaseAt(t, clock) * 0.24;

/** Edge warmth overlay opacity in [0, 1], peaking smoothly after `enter` and fading over `leave`. */
export const warmthAt = (t: number, clock: number, lasts: number = BLANKET_SPEC.lasts): number => {
  const env = envelopeAt(t, lasts);
  if (env <= 0) return 0;
  return env * (0.86 + 0.14 * breatheAt(t, clock));
};

/**
 * Keeps the player's crosshair center unobstructed: returns 0 inside the forward aiming corridor
 * or right in front of the camera lens, rising smoothly to 1 everywhere else.
 */
export function aimClearance(x: number, y: number, z: number, hero: SpellScene["hero"], eye: V3): number {
  const [ex, ey, ez] = [x - eye[0], y - eye[1], z - eye[2]];
  const camDist = Math.hypot(ex, ey, ez);
  const nearCam = smooth(0.75, 1.5, camDist);

  const [fx, fz] = [Math.sin(hero.yaw), Math.cos(hero.yaw)];
  const [dx, dz] = [x - hero.x, z - hero.z];
  const ahead = dx * fx + dz * fz;
  const side = Math.abs(dx * fz - dz * fx);

  // Forward sight cone at upper-body / aiming elevation in front of the hero.
  const inFront = smooth(0.05, 0.5, ahead);
  const atEyeBand = smooth(0.65, 1.0, y) * (1 - smooth(2.05, 2.45, y));
  const outOfCone = smooth(0.32, 0.85, side);
  const frontClear = 1 - inFront * atEyeBand * (1 - outOfCone);

  // Also clear the narrow ray from camera eye forward along hero's look line.
  const eyeAhead = ex * fx + ez * fz;
  const eyeSide = Math.abs(ex * fz - ez * fx);
  const eyeVertical = Math.abs(ey);
  const rayTube = smooth(0.25, 0.68, Math.hypot(eyeSide, eyeVertical * 1.15));
  const onRay = smooth(0.1, 0.8, eyeAhead) * (1 - smooth(5.5, 7.5, eyeAhead));
  const rayClear = 1 - onRay * (1 - rayTube);

  return nearCam * frontClear * rayClear;
}
