import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Act, Rig } from "../../arena/creatures/rig";
import { WATCH } from "../../../src/levels/meets/nightwatch";
import { drift, ease } from "./motion";
import { JOINTS } from "./nightwatch-kit";
import { place } from "./terror-kit";

/**
 * Shared rigging kit, act metadata, analytical IK/world-space helpers, and AAA horror motion primitives
 * for Stage 3 of Level 9's final boss ("The Night Watch").
 *
 * Rigging primitives:
 *   - `solveLeg` / `plantBothFeet`: analytical 2-bone leg IK + flat-sole world leveling (zero knee flips, zero foot slide).
 *   - `solveArm`: analytical 2-bone world-space arm IK blended smoothly from `spine`.
 *   - `hangBedframe`: world-vertical gravity leveling for chained iron bedframes + 3-pass smooth floor clearance (y >= 0).
 *   - `floatShutter`: world-space telekinetic placement & orientation for hovering ember shutters (immune to spine pitch/yaw drift).
 *   - `headLockWorld`: world-space gyro-lock / broken-doll snap for the bandaged porcelain head independent of torso wrenching.
 *
 * Horror motion primitives (all pure, C¹/C²-safe, zero-NaN):
 *   - `stutter`: blends smooth time with C² smooth-stepped stop-motion time for eerie doll-like ticks.
 *   - `twitch`: damped C² porcelain-joint micro-spasm burst centered at `at` over `dur` (exact 0 at boundaries).
 *   - `ratchet`: C² smooth staircase/ratcheting hoist or gasping breath curve across `notches`.
 *   - `tremor`: C^∞ non-periodic multi-harmonic shudder in `[-1, 1]` for strained holds and broken-puppet spasms.
 *   - `asym`: shifts time per side to effortlessly break robotic left/right mirror symmetry.
 *
 * Coordinate system: +x creature's left, +y up, +z forward, y = 0 floor.
 */

export const NIGHTWATCH_ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 8.0, loops: true },
  walk: { seconds: 1.6, loops: true },
  rise: { seconds: 2.2, loops: false },
  stagger: { seconds: 2.4, loops: false },
  death: { seconds: 3.2, loops: false },
  bedSweep: { seconds: 3.6, loops: false },
  bedSlam: { seconds: 3.4, loops: false },
  shutterClap: { seconds: 3.2, loops: false },
  bellowsInhale: { seconds: 4.0, loops: false },
  lanternLullaby: { seconds: 3.8, loops: false },
  stiltLunge: { seconds: 3.5, loops: false },
  "nightwatch-wakes": { seconds: WATCH.ends, loops: false },
  rest: { seconds: 1.0, loops: true },
};

export const NIGHTWATCH_ATTACK_ACTS = [
  "bedSweep",
  "bedSlam",
  "shutterClap",
  "bellowsInhale",
  "lanternLullaby",
  "stiltLunge",
] as const;

/** Bones excluded from solid torso shot collision (limbs, drapes, floating shutters, chains). */
export const NIGHTWATCH_LOOSE = /^(arm|fore|hand|thigh|shin|foot|curtain|bedframe|shutter|piece-)/;

// ---------- Analytical 2-Bone Leg IK & Flat-Sole Grounding ----------

export interface LegSpec {
  readonly s: 1 | -1;
  readonly upper: string;
  readonly lower: string;
  readonly foot: string;
  readonly hip: Vec3;
  readonly knee: Vec3;
  readonly ankle: Vec3;
}

export const LEGS: readonly LegSpec[] = [
  { s: 1, upper: "thighL", lower: "shinL", foot: "footL", hip: JOINTS.hipL, knee: JOINTS.kneeL, ankle: JOINTS.ankleL },
  { s: -1, upper: "thighR", lower: "shinR", foot: "footR", hip: JOINTS.hipR, knee: JOINTS.kneeR, ankle: JOINTS.ankleR },
];

export const v3 = (a: Vec3): Vector3 => new Vector3(a[0], a[1], a[2]);
export const basisQuat = (x: Vector3, z: Vector3): Quaternion =>
  new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, new Vector3().crossVectors(z, x), z));

/** Smooth non-negative part of `x` (C² around 0, normalized so `softPos(1) === 1`). */
export const softPos = (x: number, eps = 0.16): number => {
  const raw = Math.max(0, 0.5 * (x + Math.sqrt(x * x + eps * eps)) - 0.5 * eps);
  const unit = 0.5 * (1 + Math.sqrt(1 + eps * eps)) - 0.5 * eps;
  return raw / unit;
};

/** Envelope 0 -> 1 -> 0 over an act so every non-looping act starts and ends smoothly at neutral. */
export const envelope = (t: number, dur: number, fadeIn = 0.2, fadeOut = 0.3): number =>
  ease(0, fadeIn, t) * (1 - ease(dur - fadeOut, dur, t));

/**
 * Analytical 2-bone IK from `pelvis` world matrix so legs NEVER flip near full extension or deep crouch.
 * Solves `thigh` + `shin` so `ankle` reaches `target` with knee pointing along `pole` (world direction),
 * then sets `foot` rotation so the sole stays dead flat on y = 0 (with optional local pitch/yaw/roll).
 */
export function solveLeg(
  rig: Rig,
  leg: LegSpec,
  target: Vec3,
  pole: Vec3,
  footEuler: readonly [number, number, number] = [0, 0, 0],
): void {
  const pelvisWorld = rig.world("pelvis", new Matrix4());
  const back = pelvisWorld.clone().invert();
  const pelvisAt = v3(rig.bones[rig.at("pelvis")]!.at);
  const hipLocal = v3(leg.hip).sub(pelvisAt);

  const restThigh = v3(leg.knee).sub(v3(leg.hip));
  const restShin = v3(leg.ankle).sub(v3(leg.knee));
  const [p, q] = [restThigh.length(), restShin.length()];

  const goalLocal = v3(target).applyMatrix4(back);
  const way = goalLocal.sub(hipLocal);
  const minDist = Math.abs(p - q) + 0.04;
  const maxDist = (p + q) * 0.996;
  const far = Math.min(Math.max(way.length(), minDist), maxDist);
  way.normalize();

  const side = v3(pole).transformDirection(back);
  side.addScaledVector(way, -side.dot(way));
  if (side.lengthSq() < 1e-7) side.set(0, 0, 1).addScaledVector(way, -way.z);
  side.normalize();

  const along = (p * p - q * q + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, p * p - along * along));
  const thighDir = way.clone().multiplyScalar(along).addScaledVector(side, out);
  const shinDir = way.clone().multiplyScalar(far).sub(thighDir);

  const across = new Vector3().crossVectors(way, side).normalize();
  const restChord = restThigh.clone().add(restShin);
  const restOut = restThigh.clone().addScaledVector(restChord.clone().normalize(), -restThigh.dot(restChord.clone().normalize()));
  const restAcross = new Vector3().crossVectors(restChord, restOut).normalize();

  const upperQ = basisQuat(thighDir.clone().normalize(), across).multiply(basisQuat(restThigh.clone().normalize(), restAcross).invert());
  const lowerQ = basisQuat(shinDir.clone().normalize(), across).multiply(basisQuat(restShin.clone().normalize(), restAcross).invert());

  rig.turns[rig.at(leg.upper)]!.copy(upperQ);
  rig.turns[rig.at(leg.lower)]!.copy(upperQ.clone().invert().multiply(lowerQ));

  const shinWorld = rig.world(leg.lower, new Matrix4());
  const levelQ = new Quaternion().setFromRotationMatrix(shinWorld).invert();
  const [fx, fy, fz] = footEuler;
  if (fx || fy || fz) {
    levelQ.multiply(new Quaternion().setFromEuler(new Euler(fx, fy, fz, "ZYX")));
  }
  rig.turns[rig.at(leg.foot)]!.copy(levelQ);
}

/** Keeps both feet strictly planted flat at modelled floor positions after pelvis transforms. */
export function plantBothFeet(
  rig: Rig,
  kneeSpread = 0.08,
  footOffsetL: Vec3 = [0, 0, 0],
  footOffsetR: Vec3 = [0, 0, 0],
  footTurnL: readonly [number, number, number] = [0, 0, 0],
  footTurnR: readonly [number, number, number] = [0, 0, 0],
): void {
  const offs = [footOffsetL, footOffsetR] as const;
  const turns = [footTurnL, footTurnR] as const;
  for (let i = 0; i < 2; i++) {
    const leg = LEGS[i]!;
    const o = offs[i]!;
    const target: Vec3 = [leg.ankle[0] + o[0], Math.max(0.15, leg.ankle[1] + o[1]), leg.ankle[2] + o[2]];
    const pole: Vec3 = [leg.s * kneeSpread, 0.08, 1.0];
    solveLeg(rig, leg, target, pole, turns[i]!);
  }
}

/**
 * Analytical 2-bone world-space arm IK blended smoothly into an upper/lower arm chain from `spine`.
 * Used for exact spatial silhouettes (e.g. chest-level X-scissor cross and hands pressing behind shutters).
 */
export function solveArm(
  rig: Rig,
  upper: string,
  lower: string,
  shoulder: Vec3,
  elbow: Vec3,
  wrist: Vec3,
  targetWorld: Vec3,
  poleWorld: Vec3,
  weight: number,
): void {
  const w = Math.min(1, Math.max(0, weight));
  if (w <= 1e-4) return;
  const spineWorld = rig.world("spine", new Matrix4());
  const back = spineWorld.clone().invert();
  const spineAt = v3(rig.bones[rig.at("spine")]!.at);
  const shLocal = v3(shoulder).sub(spineAt);

  const restUpper = v3(elbow).sub(v3(shoulder));
  const restLower = v3(wrist).sub(v3(elbow));
  const [p, q] = [restUpper.length(), restLower.length()];

  const goalLocal = v3(targetWorld).applyMatrix4(back);
  const way = goalLocal.sub(shLocal);
  const minDist = Math.abs(p - q) + 0.06;
  const maxDist = (p + q) * 0.992;
  const far = Math.min(Math.max(way.length(), minDist), maxDist);
  way.normalize();

  const poleLocal = v3(poleWorld).applyMatrix4(back).sub(shLocal);
  poleLocal.addScaledVector(way, -poleLocal.dot(way));
  if (poleLocal.lengthSq() < 1e-6) poleLocal.set(shoulder[0] > 0 ? 1 : -1, 0, -0.5).addScaledVector(way, -way.z);
  poleLocal.normalize();

  const along = (p * p - q * q + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, p * p - along * along));
  const uDir = way.clone().multiplyScalar(along).addScaledVector(poleLocal, out);
  const lDir = way.clone().multiplyScalar(far).sub(uDir);

  const across = new Vector3().crossVectors(way, poleLocal).normalize();
  const restChord = restUpper.clone().add(restLower);
  const restUnit = restChord.clone().normalize();
  let restOut = restUpper.clone().addScaledVector(restUnit, -restUpper.dot(restUnit));
  if (restOut.lengthSq() < 1e-6) restOut = new Vector3(0, 0, -1);
  const restAcross = new Vector3().crossVectors(restChord, restOut).normalize();

  const ikUpper = basisQuat(uDir.clone().normalize(), across).multiply(basisQuat(restUpper.clone().normalize(), restAcross).invert());
  const ikLower = basisQuat(lDir.clone().normalize(), across).multiply(basisQuat(restLower.clone().normalize(), restAcross).invert());
  const ikLowerLocal = ikUpper.clone().invert().multiply(ikLower);

  if (w >= 0.9999) {
    rig.turns[rig.at(upper)]!.copy(ikUpper);
    rig.turns[rig.at(lower)]!.copy(ikLowerLocal);
  } else {
    rig.turns[rig.at(upper)]!.slerp(ikUpper, w);
    rig.turns[rig.at(lower)]!.slerp(ikLowerLocal, w);
  }
}

// ---------- World-Space Rig Primitives for Chained Bedframes & Hovering Shutters ----------

export const BEDFRAME_CORNERS: Readonly<Record<"L" | "R", readonly Vec3[]>> = {
  L: (() => {
    const at = place([1.65, 1.02, 0.31], [0.08, -0.38, -0.225]);
    return [at(0.02, -0.63, 0), at(0.87, -0.63, 0), at(0.02, 0.08, 0), at(0.87, 0.08, 0), [1.48, 1.15, 0.28]];
  })(),
  R: (() => {
    const at = place([-1.65, 1.02, 0.31], [0.08, 0.38, 0.225]);
    return [at(-0.02, -0.63, 0), at(-0.87, -0.63, 0), at(-0.02, 0.08, 0), at(-0.87, 0.08, 0), [-1.48, 1.15, 0.28]];
  })(),
};

/**
 * Levels a chained iron bedframe to hang naturally downward under world gravity (canceling rigid lower-arm
 * rotation), applies world-space pendulum swing `(swingX, swingY, swingZ)`, and smoothly lifts any corner
 * approaching `y = minClearance` so iron leg stubs never penetrate the floor.
 */
export function hangBedframe(
  rig: Rig,
  side: 1 | -1,
  swingX = 0,
  swingY = 0,
  swingZ = 0,
  minClearance = 0.06,
): void {
  const tag = side > 0 ? "L" : "R";
  const bone = `bedframe${tag}`;
  const parentBone = `handL${tag}`;
  const pivot = side > 0 ? JOINTS.bedframeL : JOINTS.bedframeR;
  const pts = BEDFRAME_CORNERS[tag];

  const parentQ = new Quaternion().setFromRotationMatrix(rig.world(parentBone, new Matrix4()));
  const parentInv = parentQ.clone().invert();
  const desiredWorldQ = new Quaternion().setFromEuler(new Euler(swingX, swingY, swingZ, "ZYX"));
  rig.turns[rig.at(bone)]!.copy(parentInv.clone().multiply(desiredWorldQ));

  // Three smooth world-space upward lift passes guarantee all four corners of the 0.88 m wide frame clear y = 0.
  for (let pass = 0; pass < 3; pass++) {
    const wPivot = v3(rig.point(bone, pivot));
    let lowPt = wPivot;
    let minY = Infinity;
    for (const p of pts) {
      const wp = v3(rig.point(bone, p));
      if (wp.y < minY) {
        minY = wp.y;
        lowPt = wp;
      }
    }
    const deficit = softPos(minClearance + 0.04 - minY, 0.04);
    if (deficit <= 1e-4) break;

    const r = lowPt.clone().sub(wPivot);
    const R = Math.max(0.55, r.length());
    const axis = new Vector3().crossVectors(r, new Vector3(0, 1, 0));
    if (axis.lengthSq() < 0.04) axis.set(-1, 0, side * 0.25);
    axis.normalize();

    const alpha = Math.min(1.45, Math.asin(Math.min(0.96, (deficit * 1.15) / R)));
    const qLiftWorld = new Quaternion().setFromAxisAngle(axis, alpha);
    const localQ = rig.turns[rig.at(bone)]!.clone();
    rig.turns[rig.at(bone)]!.copy(parentInv.clone().multiply(qLiftWorld).multiply(parentQ).multiply(localQ));
  }
}

/**
 * Places and orients a hovering telekinetic shutter in creature world space relative to its neutral rest
 * anchor (`JOINTS.shutterL/R`), eliminating unwanted drops/whips inherited from spine pitch and yaw.
 * Note: the shutter mesh already carries `-s * 0.314 rad` inward yaw at rest, so `rotY = 0` stays front-readable.
 */
export function floatShutter(
  rig: Rig,
  side: 1 | -1,
  worldOffset: readonly [number, number, number],
  worldEuler: readonly [number, number, number] = [0, 0, 0],
): void {
  const tag = side > 0 ? "L" : "R";
  const bone = `shutter${tag}`;
  const restAt = side > 0 ? JOINTS.shutterL : JOINTS.shutterR;
  const restOffset = v3(restAt).sub(v3(JOINTS.spine));

  const spineWorld = rig.world("spine", new Matrix4());
  const spineInv = spineWorld.clone().invert();
  const spineQ = new Quaternion().setFromRotationMatrix(spineWorld);

  const desiredWorldPos = new Vector3(
    restAt[0] + worldOffset[0],
    Math.max(0.75, restAt[1] + worldOffset[1]),
    restAt[2] + worldOffset[2],
  );
  const localPos = desiredWorldPos.applyMatrix4(spineInv);
  rig.move(bone, localPos.x - restOffset.x, localPos.y - restOffset.y, localPos.z - restOffset.z);

  const desiredWorldQ = new Quaternion().setFromEuler(new Euler(worldEuler[0], worldEuler[1], worldEuler[2], "ZYX"));
  rig.turns[rig.at(bone)]!.copy(spineQ.invert().multiply(desiredWorldQ));
}

// ---------- Shared Secondary Motion & Subtle Idle Layer ----------

export interface IdleBase {
  air: number;
  sway: number;
  headYaw: number;
  headRoll: number;
  lanternX: number;
  lanternZ: number;
  curtainX: number;
  curtainZ: number;
  shutterBob: number;
}

export function sampleIdle(time: number, seed: number, weight = 1): IdleBase {
  const air = Math.sin(time * (Math.PI / 4)) * weight;
  return {
    air,
    sway: drift(time, seed + 1.1, 0.22) * weight,
    headYaw: drift(time, seed + 2.7, 0.19) * 0.11 * weight,
    headRoll: drift(time, seed + 4.3, 0.16) * 0.08 * weight,
    lanternX: Math.sin(time * 2.1 + seed) * 0.06 * weight,
    lanternZ: Math.cos(time * 1.7 + seed) * 0.08 * weight,
    curtainX: (0.06 * air + 0.04 * drift(time, seed + 5.9, 0.35)) * weight,
    curtainZ: Math.sin(time * 1.55 + seed) * 0.05 * weight,
    shutterBob: Math.sin(time * 2.2 + seed) * 0.12 * weight,
  };
}

// ---------- AAA Horror Motion Primitives (Pure, C¹/C²-Safe, Zero-NaN) ----------

/**
 * Selectively blends smooth time `t` with C² smooth-stepped stop-motion time at `fps` (typically 6–12 fps)
 * for uncanny Silent-Hill / doll-like head or hand ticks. Each step holds flat for 30% of the step period
 * and snaps cleanly over the middle 70% via quintic smoothstep so velocity and acceleration stay finite.
 */
export function stutter(t: number, fps: number, blend = 1): number {
  if (!Number.isFinite(t)) return 0;
  if (!Number.isFinite(fps) || fps <= 0) return t;
  const b = Math.min(1, Math.max(0, Number.isFinite(blend) ? blend : 1));
  if (b <= 0) return t;
  const u = t * fps;
  const k = Math.floor(u);
  const f = u - k;
  const stepped = (k + ease(0.15, 0.85, f)) / fps;
  return t + (stepped - t) * b;
}

/**
 * Damped uncanny porcelain-joint micro-spasm burst centered at `at` over `dur` seconds.
 * Returns exact `0` (with zero 1st and 2nd derivatives) outside `[at - dur / 2, at + dur / 2]` so act
 * boundaries never pop. `freq` is angular frequency in rad/s (default 26 rad/s ≈ 4.1 Hz).
 */
export function twitch(t: number, at: number, dur: number, amp: number, freq = 26): number {
  if (!Number.isFinite(t) || !Number.isFinite(at) || !Number.isFinite(dur) || dur <= 1e-6 || !Number.isFinite(amp) || amp === 0) {
    return 0;
  }
  const half = dur * 0.5;
  const start = at - half;
  const end = at + half;
  if (t <= start || t >= end) return 0;
  const u = (t - start) / dur;
  // C² attack & damped release peaking at 1.0 near u = 0.45, exact 0 with zero 1st/2nd derivatives at boundaries.
  const env = ease(0, 0.45, u) * (1 - ease(0.45, 1, u)) * Math.exp(-1.8 * (u - 0.45));
  const w = Number.isFinite(freq) ? freq : 26;
  const rel = t - at;
  // Phase-locked to `at` so the main snap reliably reaches ~0.9*amp in the sign of `amp` for any `dur` and `freq`.
  const wave = 0.78 * Math.cos(w * rel) + 0.22 * Math.cos(w * 1.63 * rel - 0.35);
  return amp * env * wave;
}

/**
 * Smooth C² staircase / ratcheting curve from `0` at `t <= from` to `1` at `t >= to` in `notches` eerie
 * mechanical or gasping hitches (haul -> brief pawl catch -> haul), landing cleanly on `1` at `t = to`.
 */
export function ratchet(t: number, from: number, to: number, notches = 3): number {
  if (!Number.isFinite(t) || !Number.isFinite(from) || !Number.isFinite(to)) return 0;
  if (to <= from) return t >= to ? 1 : 0;
  if (t <= from) return 0;
  if (t >= to) return 1;
  const n = Math.max(1, Math.round(Number.isFinite(notches) ? notches : 3));
  const u = (t - from) / (to - from);
  if (n === 1) return ease(0, 1, u);
  // Distribute `n` smooth hauls (`p`) and `n - 1` pawl-lock catches (`c = 0.55 * p`) cleanly across [0, 1].
  const catchRatio = 0.55;
  const p = 1 / (n + (n - 1) * catchRatio);
  const step = p * (1 + catchRatio);
  const k = Math.min(n - 1, Math.floor(u / step));
  const f = (u - k * step) / p;
  return (k + ease(0, 1, f)) / n;
}

/**
 * Gyro-stabilizes or unnaturally snaps/cocks the bandaged porcelain `head` in creature world space
 * independent of `pelvis`/`spine`/`neck` wrenching, using `Rig.turn`'s ZYX Euler convention
 * (`+worldPitch` nods forward, `+worldYaw` turns left, `+worldRoll` tilts left side up; e.g. ±1.05..1.65 rad for 60–95° doll cock).
 * Call AFTER posing `pelvis`, `spine`, `neck` (and any base `head` turn when `lockWeight < 1`).
 */
export function headLockWorld(
  rig: Rig,
  worldPitch: number,
  worldYaw: number,
  worldRoll: number,
  lockWeight = 1,
): void {
  const w = Math.min(1, Math.max(0, Number.isFinite(lockWeight) ? lockWeight : 1));
  if (w <= 1e-5) return;
  const px = Number.isFinite(worldPitch) ? worldPitch : 0;
  const py = Number.isFinite(worldYaw) ? worldYaw : 0;
  const pz = Number.isFinite(worldRoll) ? worldRoll : 0;

  const neckWorldQ = new Quaternion();
  rig.world("neck", new Matrix4()).decompose(new Vector3(), neckWorldQ, new Vector3());
  const desiredWorldQ = new Quaternion().setFromEuler(new Euler(px, py, pz, "ZYX"));
  const lockedLocalQ = neckWorldQ.invert().multiply(desiredWorldQ).normalize();

  const headTurn = rig.turns[rig.at("head")]!;
  if (w >= 0.9999) {
    headTurn.copy(lockedLocalQ);
  } else {
    headTurn.slerp(lockedLocalQ, w);
  }
}

/**
 * Smooth C^∞ non-periodic multi-harmonic shudder in `[-1, 1]` for strained holds, gasps, and broken-puppet spasms.
 * Scales three incommensurate sub-harmonics from `hz` (default 16 -> ~4.6, 7.5, 11.7 Hz) so tremor reads
 * crisply at 30/60 fps with zero Nyquist aliasing and bounded 60 Hz joint jolts.
 */
export function tremor(t: number, seed: number, hz = 16): number {
  if (!Number.isFinite(t) || !Number.isFinite(seed) || !Number.isFinite(hz) || hz <= 0) return 0;
  const a = t * hz * Math.PI * 2;
  return (
    0.50 * Math.sin(a * 0.29 + seed * 13.7) +
    0.32 * Math.sin(a * 0.47 + seed * 7.9) +
    0.18 * Math.sin(a * 0.73 + seed * 3.3)
  );
}

/**
 * Breaks robotic left/right mirror symmetry by shifting time for one side:
 * for `lag >= 0`, left (`side > 0`) runs at `t` while right (`side < 0`) lags at `Math.max(0, t - lag)`;
 * negative `lag` reverses which side leads.
 */
export function asym(t: number, side: 1 | -1, lag = 0.08): number {
  if (!Number.isFinite(t)) return 0;
  if (!Number.isFinite(lag) || lag === 0) return t;
  if (lag > 0) return side > 0 ? t : Math.max(0, t - lag);
  return side > 0 ? Math.max(0, t + lag) : t;
}
