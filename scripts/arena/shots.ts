import * as THREE from "three";
import type { Bounce, Mark, V3 } from "../../src/arena/banisher";
import type { WeaponName } from "../../src/arena/weapons";
import { hex, type Rgb } from "../../src/ui/campaign/town/mesh";
import type { TownView } from "../../src/ui/campaign/town/view";
import type { Boxes } from "./boxes";
import { createQuarksStage, type QuarksStage } from "./vfx/pool";
import { createPrismWeaponVfx } from "./vfx/weapons-prism";
import { createSolarWeaponVfx } from "./vfx/weapons-solar";

/**
 * Weapon-specific 3D projectile, beam, reflection shard, and impact visuals drawn through `Boxes`.
 * Shared by both the arena (`scripts/arena/page.ts`) and levels (`scripts/levels/page.ts`).
 */

// Palette tuned to read vividly against the starry indigo-cobalt Van Gogh world.
const GOLD = hex("#ffd75e");
const AMBER = hex("#ffb02e");
const BRASS = hex("#cf8b32");
const OCHRE = hex("#f2b947");
const CREAM_GOLD = hex("#fff1b8");

// Lamplighter: warm street-lantern flame & glowing wick embers.
const LAMP_CORE = hex("#fff8d8");
const LAMP_FLAME = hex("#ffaa33");
const LAMP_HALO = hex("#ffd066");
const LAMP_EMBER = hex("#ff8828");

// Crescent: lunar brass & moon-silver crescent slivers.
const CRESCENT_GOLD = hex("#ffe17d");
const CRESCENT_SILVER = hex("#e8f0ff");

// Telescope: celestial ivory starlight, cobalt orbital aura, and brass astrolabe rings.
const SCOPE_IVORY = hex("#fff9e6");
const SCOPE_COBALT = hex("#3a6ef0");
const SCOPE_GOLD = hex("#ffd45a");

// Nightlight: nursery-star projector tints cycling gently across shots.
const NIGHT_BUTTERCUP = hex("#ffe985");
const NIGHT_PEACH = hex("#ffbe6b");
const NIGHT_AQUA = hex("#9ef0ff");
const NIGHT_TINTS: readonly Rgb[] = [NIGHT_BUTTERCUP, NIGHT_PEACH, NIGHT_AQUA];

// Favorite Toy: playful painted toy-tin confetti & brass clockwork.
const TOY_CRIMSON = hex("#d9483b");
const TOY_TEAL = hex("#4da6c8");
const TOY_CONFETTI: readonly Rgb[] = [TOY_CRIMSON, TOY_TEAL, OCHRE, CREAM_GOLD];

// Mirror: blazing silver-white core, vivid ice-cyan & violet-lavender prismatic split.
const MIRROR_WHITE = hex("#f4fbff");
const MIRROR_CYAN = hex("#48e5ff");
const MIRROR_VIOLET = hex("#a87cff");
const MIRROR_PALE_GOLD = hex("#ffeeb8");
const MIRROR_SPLINTERS: readonly Rgb[] = [MIRROR_CYAN, MIRROR_WHITE, MIRROR_VIOLET, MIRROR_PALE_GOLD];
const MIRROR_CORES: readonly Rgb[] = [MIRROR_WHITE, hex("#b8f5ff"), hex("#d8c2ff")];

/** Lifetimes in seconds for each weapon's primary projectile/beam effect. */
export const SHOT_DURATIONS: Readonly<Record<WeaponName, number>> = {
  lamplighter: 0.11,
  crescent: 0.115,
  telescope: 0.25,
  nightlight: 0.085,
  toy: 0.115,
  mirror: 0.26,
};

export const SPLASH_DELAY = 0.085;
export const SPLASH_DURATION = 0.36;
export const SHARD_DURATION = 0.32;
export const FLARE_DURATION = 0.26;

const MAX_SHOTS = 36;
const MAX_SPLASHES = 8;
const MAX_SHARDS = 20;
const MAX_FLARES = 28;
const MAX_MOTES = 128;
const MAX_FLASHES = 10;
const MAX_WAVES = 4;
const MAX_ARCS = 16;
/** Hard cap on boxes emitted in a single frame so `Boxes` (512) always has room for arena blocks & rings. */
export const MAX_SHOT_BOXES = 380;

export interface ResonanceLink {
  readonly from: V3;
  readonly to: V3;
}

export interface ShotInput {
  weapon: WeaponName;
  from: V3;
  to: V3;
  hit: Mark["hit"];
  more?: readonly Mark[];
  bounces?: readonly Bounce[];
  /** Whether the firing weapon is upgraded. */
  upgraded?: boolean;
  /** Which hand fired the shot (used by dual-wielding upgraded Lamplighter). */
  hand?: "right" | "left";
  /** Constellation resonance links struck by upgraded Telescope. */
  resonance?: readonly ResonanceLink[];
}

export interface SplashInput {
  x: number;
  y: number;
  z: number;
  radius: number;
  /** How high the floor lies below it; 0 when left out, as in the arena. */
  floorY?: number;
  /** Whether this splash comes from upgraded Favorite Toy (Clockwork Supernova). */
  upgraded?: boolean;
}

export interface ShotVisuals {
  fire(shot: ShotInput): void;
  splash(impact: SplashInput): void;
  show(boxes: Boxes, dt: number, muzzle: V3, eye: V3, pitch: number, yaw: number, floorY?: number, muzzleLeft?: V3): void;
  clear(): void;
  dispose?(): void;
  readonly active: {
    readonly shots: number;
    readonly splashes: number;
    readonly shards: number;
    readonly flares: number;
    readonly motes: number;
  };
}

interface Beam {
  weapon: WeaponName;
  from: [number, number, number];
  to: [number, number, number];
  t: number;
  lasts: number;
  fixed: boolean;
  /** Ricochet depth for `mirror` (0..2), or nursery tint index for `nightlight`. */
  variant: number;
  /** Useful combat span in metres (used by `telescope` to place astrolabe rings through pierced targets). */
  span: number;
  phase: number;
  shattered: boolean;
  upgraded: boolean;
  hand: "right" | "left";
}

interface SplashRing {
  x: number;
  y: number;
  z: number;
  radius: number;
  t: number;
  lasts: number;
  phase: number;
  burstSpawned: boolean;
  upgraded: boolean;
}

interface MirrorShard {
  at: [number, number, number];
  normal: [number, number, number];
  t: number;
  lasts: number;
  phase: number;
  tint: Rgb;
  upgraded: boolean;
}

interface ImpactFlare {
  kind: "lamp" | "crescent" | "scope" | "night";
  at: [number, number, number];
  t: number;
  lasts: number;
  phase: number;
  upgraded: boolean;
  tint?: Rgb;
}

interface CrescentWave {
  from: [number, number, number];
  dir: [number, number, number];
  range: number;
  t: number;
  lasts: number;
  phase: number;
  anchored: boolean;
}

interface LightningArc {
  from: [number, number, number];
  to: [number, number, number];
  t: number;
  lasts: number;
  seed: number;
}

interface Mote {
  kind: "confetti" | "splinter" | "ember" | "firefly";
  at: [number, number, number];
  v: [number, number, number];
  size: number;
  spin: number;
  t: number;
  lasts: number;
  color: Rgb;
  weight: number;
  glow: number;
  phase: number;
}

interface MuzzleFlash {
  weapon: WeaponName;
  at: [number, number, number];
  t: number;
  lasts: number;
  turn: number;
  variant: number;
  anchored: boolean;
  upgraded: boolean;
  hand: "right" | "left";
}

// Reusable scratch math objects so `show()` allocates nothing per frame.
const VA = new THREE.Vector3();
const VB = new THREE.Vector3();
const VDIR = new THREE.Vector3();
const VRIGHT = new THREE.Vector3();
const VUP_ORTHO = new THREE.Vector3();
const VP0 = new THREE.Vector3();
const VP1 = new THREE.Vector3();
const VMID = new THREE.Vector3();
const VSCALE = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const ALT_UP = new THREE.Vector3(1, 0, 0);
const QROT = new THREE.Quaternion();
const EULER = new THREE.Euler();
const MAT = new THREE.Matrix4();
const MAT_PLACE = new THREE.Matrix4();
const MAT_SIZE = new THREE.Matrix4();

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const easeOutCubic = (u: number): number => 1 - (1 - clamp(u, 0, 1)) ** 3;

/** Point along The Favorite Toy's playful parabolic lob arc from `from` to `to` at normalized progress `u` (0..1). */
export function toyArcPoint(from: V3, to: V3, u: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const k = clamp(u, 0, 1);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz);
  const lift = clamp(dist * 0.085, 0.28, 1.05);
  out[0] = from[0] + dx * k;
  out[1] = from[1] + dy * k + 4 * k * (1 - k) * lift;
  out[2] = from[2] + dz * k;
  return out;
}

/** Build an orthonormal basis `(right, upOrtho)` perpendicular to unit `dir`. */
function basisOf(dir: THREE.Vector3, right: THREE.Vector3, upOrtho: THREE.Vector3): void {
  const ref = Math.abs(dir.y) > 0.92 ? ALT_UP : UP;
  right.crossVectors(dir, ref).normalize();
  upOrtho.crossVectors(right, dir).normalize();
}

/** Point on a helical chromatic ribbon around a Mirror beam from `from` to `to`. */
export function mirrorHelixPoint(
  from: V3,
  to: V3,
  u: number,
  angle: number,
  radius: number,
  out: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz) || 1;
  VDIR.set(dx / dist, dy / dist, dz / dist);
  basisOf(VDIR, VRIGHT, VUP_ORTHO);
  const c = Math.cos(angle) * radius;
  const s = Math.sin(angle) * radius;
  out[0] = from[0] + dx * u + VRIGHT.x * c + VUP_ORTHO.x * s;
  out[1] = from[1] + dy * u + VRIGHT.y * c + VUP_ORTHO.y * s;
  out[2] = from[2] + dz * u + VRIGHT.z * c + VUP_ORTHO.z * s;
  return out;
}

/** Point along The Nightlight's fluttering nursery-star dart trajectory from `from` to `to`. */
export function nightlightFlutterPoint(
  from: V3,
  to: V3,
  u: number,
  phase: number,
  out: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const k = clamp(u, 0, 1);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz) || 1;
  VDIR.set(dx / dist, dy / dist, dz / dist);
  basisOf(VDIR, VRIGHT, VUP_ORTHO);
  const env = Math.sin(k * Math.PI);
  const amp = 0.055 * env;
  const w = k * 14 + phase;
  const sx = Math.cos(w) * amp;
  const sy = Math.sin(w * 1.3) * amp;
  out[0] = from[0] + dx * k + VRIGHT.x * sx + VUP_ORTHO.x * sy;
  out[1] = from[1] + dy * k + VRIGHT.y * sx + VUP_ORTHO.y * sy;
  out[2] = from[2] + dz * k + VRIGHT.z * sx + VUP_ORTHO.z * sy;
  return out;
}

/** Point along Upgraded Nightlight's sweeping shooting-star meteor arc from `from` to `to`. */
export function nightlightMeteorPoint(
  from: V3,
  to: V3,
  u: number,
  phase: number,
  out: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const k = clamp(u, 0, 1);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz) || 1;
  VDIR.set(dx / dist, dy / dist, dz / dist);
  basisOf(VDIR, VRIGHT, VUP_ORTHO);
  const arch = Math.sin(k * Math.PI);
  const curveAmp = clamp(dist * 0.11, 0.3, 0.78);
  const side = Math.cos(phase) * curveAmp * arch;
  const lift = (0.35 + 0.75 * Math.abs(Math.sin(phase * 0.85 + 0.4))) * curveAmp * arch;
  out[0] = from[0] + dx * k + VRIGHT.x * side + VUP_ORTHO.x * lift;
  out[1] = from[1] + dy * k + VRIGHT.y * side + VUP_ORTHO.y * lift;
  out[2] = from[2] + dz * k + VRIGHT.z * side + VUP_ORTHO.z * lift;
  return out;
}

/** Deterministic fast PRNG for reproducible confetti, embers, fireflies & splinter bursts. */
function makeRng(seed = 1337): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createShotEffects(seed = 4201, view?: TownView, sharedStage?: QuarksStage): ShotVisuals {
  if (view !== undefined || sharedStage !== undefined) {
    const stage = sharedStage ?? createQuarksStage(view!.vfx);
    const ownsStage = sharedStage === undefined;
    const solar = createSolarWeaponVfx(stage);
    const prism = createPrismWeaponVfx(stage);
    let disposed = false;

    const clear = (): void => {
      solar.clear();
      prism.clear();
      if (ownsStage) stage.clear();
    };

    return {
      fire(shot) {
        if (disposed) return;
        solar.fire(shot);
        prism.fire(shot);
      },
      splash(impact) {
        if (disposed) return;
        prism.splash(impact);
      },
      show(_boxes, dt, muzzle, eye, pitch, yaw, floorY = 0, muzzleLeft) {
        if (disposed) return;
        solar.update(dt, { muzzle, muzzleLeft, eye, pitch, yaw, floorY });
        prism.update(dt, { muzzle, eye, pitch, yaw, floorY });
        if (ownsStage) stage.update(dt);
      },
      clear,
      dispose() {
        if (disposed) return;
        clear();
        disposed = true;
        if (ownsStage) stage.dispose();
      },
      get active() {
        const sa = solar.active;
        const pa = prism.active;
        return {
          shots: sa.shots + pa.shots,
          splashes: pa.splashes,
          shards: pa.shards,
          flares: sa.flares + pa.flares,
          motes: sa.motes + pa.motes,
        };
      },
    };
  }

  const rand = makeRng(seed);
  let beams: Beam[] = [];
  let splashes: SplashRing[] = [];
  let shards: MirrorShard[] = [];
  let flares: ImpactFlare[] = [];
  let motes: Mote[] = [];
  let flashes: MuzzleFlash[] = [];
  let waves: CrescentWave[] = [];
  let arcs: LightningArc[] = [];
  let nightIndex = 0;
  let lastToyUpgraded = false;

  const pushBeam = (beam: Beam): void => {
    if (beams.length >= MAX_SHOTS) beams.shift();
    beams.push(beam);
  };

  const pushMote = (mote: Mote): void => {
    if (motes.length >= MAX_MOTES) motes.shift();
    motes.push(mote);
  };

  const pushFlare = (
    kind: ImpactFlare["kind"],
    at: V3,
    lasts = FLARE_DURATION,
    delay = 0,
    upgraded = false,
    tint?: Rgb,
  ): void => {
    if (flares.length >= MAX_FLARES) flares.shift();
    flares.push({
      kind,
      at: [at[0], at[1], at[2]],
      t: -delay,
      lasts,
      phase: rand() * Math.PI * 2,
      upgraded,
      ...(tint && { tint }),
    });
  };

  const pushShard = (at: V3, normal: V3, tint: Rgb, upgraded = false): void => {
    for (const existing of shards) {
      if (Math.hypot(existing.at[0] - at[0], existing.at[1] - at[1], existing.at[2] - at[2]) < 0.25 && existing.t < 0.05) {
        return;
      }
    }
    const len = Math.hypot(normal[0], normal[1], normal[2]) || 1;
    if (shards.length >= MAX_SHARDS) shards.shift();
    shards.push({
      at: [at[0], at[1], at[2]],
      normal: [normal[0] / len, normal[1] / len, normal[2] / len],
      t: 0,
      lasts: upgraded ? SHARD_DURATION * 1.35 : SHARD_DURATION,
      phase: rand() * Math.PI * 2,
      tint,
      upgraded,
    });
  };

  const pushWave = (from: V3, to: V3): void => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const dist = Math.hypot(dx, dy, dz) || 1;
    if (waves.length >= MAX_WAVES) waves.shift();
    waves.push({
      from: [from[0], from[1], from[2]],
      dir: [dx / dist, dy / dist, dz / dist],
      range: clamp(dist, 4.5, 11),
      t: 0,
      lasts: 0.24,
      phase: rand() * Math.PI * 2,
      anchored: false,
    });
  };

  const pushArc = (from: V3, to: V3): void => {
    if (arcs.length >= MAX_ARCS) arcs.shift();
    arcs.push({
      from: [from[0], from[1], from[2]],
      to: [to[0], to[1], to[2]],
      t: 0,
      lasts: 0.34,
      seed: rand() * 100,
    });
  };

  const spawnSplinters = (from: V3, to: V3, count: number): void => {
    for (let i = 0; i < count; i++) {
      const k = 0.12 + 0.82 * rand();
      const angle = rand() * Math.PI * 2;
      const speed = 0.9 + rand() * 2.1;
      const upSpeed = 0.4 + rand() * 1.4;
      pushMote({
        kind: "splinter",
        at: [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k],
        v: [Math.cos(angle) * speed, upSpeed, Math.sin(angle) * speed],
        size: 0.055 + rand() * 0.06,
        spin: (rand() - 0.5) * 18,
        t: 0,
        lasts: 0.32 + rand() * 0.28,
        color: MIRROR_SPLINTERS[i % MIRROR_SPLINTERS.length]!,
        weight: 2.2,
        glow: 2.2,
        phase: rand() * Math.PI * 2,
      });
    }
  };

  const spawnConfetti = (x: number, y: number, z: number, count: number, spread: number): void => {
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + (rand() - 0.5) * 0.5;
      const speed = spread * (0.45 + rand() * 0.85);
      const lift = 2.4 + rand() * 3.2;
      pushMote({
        kind: "confetti",
        at: [x + (rand() - 0.5) * 0.25, y + rand() * 0.2, z + (rand() - 0.5) * 0.25],
        v: [Math.cos(angle) * speed, lift, Math.sin(angle) * speed],
        size: 0.08 + rand() * 0.065,
        spin: (rand() > 0.5 ? 1 : -1) * (9 + rand() * 12),
        t: 0,
        lasts: 0.48 + rand() * 0.36,
        color: TOY_CONFETTI[i % TOY_CONFETTI.length]!,
        weight: 7.5,
        glow: 1.7,
        phase: rand() * Math.PI * 2,
      });
    }
  };

  const spawnEmbers = (at: V3, count: number): void => {
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const speed = 0.6 + rand() * 1.4;
      pushMote({
        kind: "ember",
        at: [at[0] + (rand() - 0.5) * 0.16, at[1] + (rand() - 0.5) * 0.16, at[2] + (rand() - 0.5) * 0.16],
        v: [Math.cos(angle) * speed, 1.4 + rand() * 1.6, Math.sin(angle) * speed],
        size: 0.045 + rand() * 0.04,
        spin: (rand() - 0.5) * 14,
        t: 0,
        lasts: 0.3 + rand() * 0.25,
        color: i % 3 === 0 ? LAMP_CORE : i % 2 === 0 ? LAMP_HALO : LAMP_EMBER,
        weight: -1.8, // buoyant rising streetlamp embers
        glow: 2.5,
        phase: rand() * Math.PI * 2,
      });
    }
  };

  const spawnFireflies = (at: V3, count: number, tint: Rgb): void => {
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const speed = 0.45 + rand() * 0.9;
      pushMote({
        kind: "firefly",
        at: [at[0] + (rand() - 0.5) * 0.18, at[1] + (rand() - 0.5) * 0.16, at[2] + (rand() - 0.5) * 0.18],
        v: [Math.cos(angle) * speed, 0.7 + rand() * 0.7, Math.sin(angle) * speed],
        size: 0.04 + rand() * 0.025,
        spin: (rand() - 0.5) * 10,
        t: 0,
        lasts: 0.22 + rand() * 0.14,
        color: i % 2 === 0 ? tint : LAMP_CORE,
        weight: -0.9, // gentle floating nursery firefly drift
        glow: 2.4,
        phase: rand() * Math.PI * 2,
      });
    }
  };

  const fire = ({ weapon, from, to, hit, more = [], bounces = [], upgraded = false, hand = "right", resonance = [] }: ShotInput): void => {
    const baseLasts = SHOT_DURATIONS[weapon];
    const lasts = upgraded
      ? weapon === "telescope"
        ? 0.36
        : weapon === "mirror"
          ? 0.34
          : weapon === "nightlight"
            ? 0.14
            : weapon === "toy"
              ? 0.145
              : weapon === "lamplighter"
                ? 0.15
                : 0.145
      : baseLasts;
    const phase = rand() * Math.PI * 2;
    const variant = weapon === "nightlight" ? nightIndex++ % NIGHT_TINTS.length : 0;
    if (weapon === "toy") lastToyUpgraded = upgraded;

    if (weapon === "telescope") {
      // One commanding celestial beam from muzzle to the furthest point along the piercing line.
      let farTo: V3 = to;
      let maxDist = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      let furthestHit = hit !== "air" ? maxDist : 0;
      for (const extra of more) {
        const d = Math.hypot(extra.to[0] - from[0], extra.to[1] - from[1], extra.to[2] - from[2]);
        if (d > maxDist) {
          maxDist = d;
          farTo = extra.to;
        }
        if (extra.hit !== "air" && d > furthestHit) furthestHit = d;
      }
      // Keep astrolabe rings concentrated across the visible combat span (through all pierced targets).
      const span = furthestHit > 0 ? clamp(furthestHit + 2.5, 6, Math.min(maxDist, 22)) : Math.min(maxDist, 18);
      pushBeam({
        weapon,
        from: [from[0], from[1], from[2]],
        to: [farTo[0], farTo[1], farTo[2]],
        t: 0,
        lasts,
        fixed: false,
        variant: 0,
        span,
        phase,
        shattered: false,
        upgraded,
        hand,
      });
      if (hit !== "air") pushFlare("scope", to, upgraded ? 0.36 : 0.28, 0, upgraded);
      for (const extra of more) {
        if (extra.hit !== "air") pushFlare("scope", extra.to, upgraded ? 0.36 : 0.28, 0, upgraded);
      }
      for (const link of resonance) {
        pushArc(link.from, link.to);
        pushFlare("scope", link.to, 0.34, 0.02, true);
      }
    } else {
      pushBeam({
        weapon,
        from: [from[0], from[1], from[2]],
        to: [to[0], to[1], to[2]],
        t: 0,
        lasts,
        fixed: false,
        variant,
        span: 0,
        phase,
        shattered: false,
        upgraded,
        hand,
      });

      if (weapon === "crescent") {
        if (upgraded) pushWave(from, to);
        let slashCount = 0;
        if (hit !== "air") {
          pushFlare("crescent", to, upgraded ? 0.26 : 0.18, 0.04, upgraded);
          slashCount++;
        }
        for (const extra of more) {
          pushBeam({
            weapon,
            from: [from[0], from[1], from[2]],
            to: [extra.to[0], extra.to[1], extra.to[2]],
            t: 0,
            lasts,
            fixed: false,
            variant: 0,
            span: 0,
            phase: rand() * Math.PI * 2,
            shattered: false,
            upgraded,
            hand,
          });
          if (extra.hit !== "air" && slashCount < (upgraded ? 8 : 6)) {
            pushFlare("crescent", extra.to, upgraded ? 0.26 : 0.18, 0.04, upgraded);
            slashCount++;
          }
        }
      } else {
        for (const extra of more) {
          pushBeam({
            weapon,
            from: [from[0], from[1], from[2]],
            to: [extra.to[0], extra.to[1], extra.to[2]],
            t: 0,
            lasts,
            fixed: false,
            variant,
            span: 0,
            phase: rand() * Math.PI * 2,
            shattered: false,
            upgraded,
            hand,
          });
        }
      }
    }

    if (weapon === "lamplighter" && hit !== "air") {
      pushFlare("lamp", to, upgraded ? 0.32 : 0.24, 0.045, upgraded);
      spawnEmbers(to, upgraded ? 13 : 7);
    } else if (weapon === "nightlight" && hit !== "air") {
      const tint = NIGHT_TINTS[variant]!;
      spawnFireflies(to, upgraded ? 8 : 4, tint);
      if (upgraded) pushFlare("night", to, 0.28, 0.04, true, tint);
    } else if (weapon === "mirror") {
      const inDx = from[0] - to[0];
      const inDy = from[1] - to[1];
      const inDz = from[2] - to[2];
      const inLen = Math.hypot(inDx, inDy, inDz) || 1;
      if (hit !== "air" || bounces.length > 0) {
        let nx = inDx / inLen;
        let ny = inDy / inLen;
        let nz = inDz / inLen;
        if (bounces.length > 0) {
          const b0 = bounces[0]!;
          const outDx = b0.to[0] - b0.from[0];
          const outDy = b0.to[1] - b0.from[1];
          const outDz = b0.to[2] - b0.from[2];
          const outLen = Math.hypot(outDx, outDy, outDz) || 1;
          nx += outDx / outLen;
          ny += outDy / outLen;
          nz += outDz / outLen;
        }
        pushShard(to, [nx, ny, nz], MIRROR_CYAN, upgraded);
      }

      for (let i = 0; i < bounces.length; i++) {
        const bounce = bounces[i]!;
        pushBeam({
          weapon: "mirror",
          from: [bounce.from[0], bounce.from[1], bounce.from[2]],
          to: [bounce.to[0], bounce.to[1], bounce.to[2]],
          t: 0,
          lasts: lasts * (1 + (i + 1) * 0.08),
          fixed: true,
          variant: i + 1,
          span: 0,
          phase: rand() * Math.PI * 2,
          shattered: false,
          upgraded,
          hand,
        });
        const segDx = bounce.from[0] - bounce.to[0];
        const segDy = bounce.from[1] - bounce.to[1];
        const segDz = bounce.from[2] - bounce.to[2];
        const segLen = Math.hypot(segDx, segDy, segDz) || 1;
        pushShard(bounce.from, [segDx / segLen, segDy / segLen, segDz / segLen], MIRROR_CYAN, upgraded);
        pushShard(
          bounce.to,
          [segDx / segLen, segDy / segLen, segDz / segLen],
          i % 2 === 0 ? MIRROR_VIOLET : MIRROR_PALE_GOLD,
          upgraded,
        );
        spawnSplinters(bounce.from, bounce.to, upgraded ? 8 : 5);
      }
      spawnSplinters(from, to, upgraded ? 10 : 6);
    } else if (weapon === "toy") {
      spawnConfetti(to[0], to[1], to[2], upgraded ? 12 : 6, upgraded ? 3.2 : 2.2);
    }

    if (flashes.length >= MAX_FLASHES) flashes.shift();
    const flashLasts: Readonly<Record<WeaponName, number>> = {
      lamplighter: upgraded ? 0.14 : 0.095,
      crescent: upgraded ? 0.18 : 0.14,
      telescope: upgraded ? 0.22 : 0.16,
      nightlight: upgraded ? 0.11 : 0.075,
      toy: upgraded ? 0.18 : 0.14,
      mirror: upgraded ? 0.18 : 0.12,
    };
    flashes.push({
      weapon,
      at: [from[0], from[1], from[2]],
      t: 0,
      lasts: flashLasts[weapon],
      turn: rand() * Math.PI,
      variant,
      anchored: false,
      upgraded,
      hand,
    });
  };

  const splash = ({ x, y, z, radius, floorY = 0, upgraded }: SplashInput): void => {
    const safeY = Math.max(floorY + 0.18, y);
    const isUp = upgraded ?? lastToyUpgraded;
    if (splashes.length >= MAX_SPLASHES) splashes.shift();
    splashes.push({
      x,
      y: safeY,
      z,
      radius: Math.max(0.5, radius),
      t: -SPLASH_DELAY,
      lasts: isUp ? SPLASH_DURATION * 1.45 : SPLASH_DURATION,
      phase: rand() * Math.PI * 2,
      burstSpawned: false,
      upgraded: isUp,
    });
  };

  const show = (
    boxes: Boxes,
    dt: number,
    muzzle: V3,
    eye: V3,
    pitch: number,
    yaw: number,
    floorY = 0,
    muzzleLeft?: V3,
  ): void => {
    let emitted = 0;
    const emit = (matrix: THREE.Matrix4, color: Rgb, glow: number): void => {
      if (emitted >= MAX_SHOT_BOXES) return;
      boxes.add(matrix, color, glow);
      emitted++;
    };
    const originFor = (hand: "right" | "left"): V3 => (hand === "left" && muzzleLeft ? muzzleLeft : muzzle);

    const drawSegment = (p0: THREE.Vector3, p1: THREE.Vector3, width: number, color: Rgb, glow: number): void => {
      const len = p0.distanceTo(p1);
      if (len < 0.02 || width <= 0.001) return;
      VDIR.subVectors(p1, p0).divideScalar(len);
      QROT.setFromUnitVectors(UP, VDIR);
      VMID.addVectors(p0, p1).multiplyScalar(0.5);
      VSCALE.set(width, len, width);
      MAT.compose(VMID, QROT, VSCALE);
      emit(MAT, color, glow);
    };

    // 1. Bespoke weapon muzzle flashes.
    for (const fl of flashes) {
      if (!fl.anchored) {
        const orig = originFor(fl.hand);
        fl.at[0] = orig[0];
        fl.at[1] = orig[1];
        fl.at[2] = orig[2];
        fl.anchored = true;
      }
      const u = clamp(fl.t / fl.lasts, 0, 1);
      fl.t += dt;
      const fade = Math.max(0.2, 1 - u);

      if (fl.weapon === "lamplighter") {
        // Warm amber streetlamp flare halo + crisp wrought-iron cross spark (upgraded: sleek double star-ring!).
        const upMul = fl.upgraded ? 1.2 : 1;
        const haloR = (0.09 + easeOutCubic(u) * 0.2) * upMul;
        const thick = (fl.upgraded ? 0.03 : 0.04) * fade;
        const sides = fl.upgraded ? 8 : 6;
        const segLen = (Math.PI * 2 * haloR) / sides;
        MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, fl.turn + u * 1.1, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2;
          MAT_SIZE.makeRotationZ(a + Math.PI / 2).setPosition(Math.cos(a) * haloR, Math.sin(a) * haloR, 0);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          MAT_SIZE.makeScale(segLen * 0.92, thick, thick);
          MAT.multiply(MAT_SIZE);
          emit(MAT, i % 2 === 0 ? LAMP_HALO : LAMP_FLAME, (fl.upgraded ? 2.9 : 2.7) * fade);
        }
        // Crisp slender streetlamp cross spark (+ sleek diagonal gold star-cross when upgraded).
        const cross = 0.36 * upMul * fade;
        const barW = (fl.upgraded ? 0.026 : 0.042) * fade;
        MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, 0, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(cross, barW, barW));
        emit(MAT, LAMP_CORE, 3.3 * fade);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(barW, cross * 1.15, barW));
        emit(MAT, LAMP_CORE, 3.3 * fade);
        if (fl.upgraded) {
          MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, Math.PI / 4 + u * 1.4, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(cross * 0.82, 0.022 * fade, 0.022 * fade));
          emit(MAT, GOLD, 3.0 * fade);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.022 * fade, cross * 0.82, 0.022 * fade));
          emit(MAT, GOLD, 3.0 * fade);
        }
        EULER.order = "XYZ";
      } else if (fl.weapon === "crescent") {
        // Twin opposing expanding golden brass & moon-silver crescent blast arcs "(" and ")" (seamless overlapping segments).
        const upMul = fl.upgraded ? 1.12 : 1;
        const spreadR = (0.1 + easeOutCubic(u) * 0.24) * upMul;
        const arcR = (0.19 + easeOutCubic(u) * 0.18) * upMul;
        const thick = (fl.upgraded ? 0.044 : 0.048) * fade;
        MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, 0, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 5; i++) {
            const frac = (i / 4) * 2 - 1; // -1..1
            const ang = frac * 1.05;
            const cx = side * (spreadR + Math.cos(ang) * arcR * 0.42);
            const cy = Math.sin(ang) * arcR;
            const cz = easeOutCubic(u) * 0.2;
            const segLen = arcR * 0.72 * (1 - Math.abs(frac) * 0.18);
            MAT_SIZE.makeRotationZ(side * (-ang + Math.PI / 2)).setPosition(cx, cy, cz);
            MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
            MAT_SIZE.makeScale(segLen, thick, thick * 0.75);
            MAT.multiply(MAT_SIZE);
            emit(MAT, i === 2 ? CRESCENT_SILVER : CRESCENT_GOLD, (fl.upgraded ? 3.1 : 2.8) * fade);
          }
        }
        if (fl.upgraded) {
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.42 * fade, 0.06 * fade, 0.05 * fade));
          emit(MAT, CRESCENT_SILVER, 3.4 * fade);
        }
        EULER.order = "XYZ";
      } else if (fl.weapon === "telescope") {
        // Crisp golden brass lens-aperture ring + pinpoint celestial star-flash (upgraded: dual concentric rings!).
        const upMul = fl.upgraded ? 1.6 : 1;
        const lensR = (0.1 + easeOutCubic(u) * 0.24) * upMul;
        const thick = (fl.upgraded ? 0.048 : 0.036) * fade;
        const segLen = (Math.PI * 2 * lensR) / 8;
        MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, u * 1.6, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          MAT_SIZE.makeRotationZ(a + Math.PI / 2).setPosition(Math.cos(a) * lensR, Math.sin(a) * lensR, 0);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          MAT_SIZE.makeScale(segLen * 0.88, thick, thick);
          MAT.multiply(MAT_SIZE);
          emit(MAT, i % 2 === 0 ? SCOPE_GOLD : fl.upgraded ? SCOPE_COBALT : BRASS, (fl.upgraded ? 3.2 : 2.7) * fade);
        }
        const star = 0.44 * upMul * fade;
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(star, 0.04 * fade, 0.04 * fade));
        emit(MAT, SCOPE_IVORY, 3.5 * fade);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.04 * fade, star, 0.04 * fade));
        emit(MAT, SCOPE_IVORY, 3.5 * fade);
        if (fl.upgraded) {
          const innerR = lensR * 0.56;
          const innerSeg = (Math.PI * 2 * innerR) / 6;
          MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, -u * 2.8, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            MAT_SIZE.makeRotationZ(a + Math.PI / 2).setPosition(Math.cos(a) * innerR, Math.sin(a) * innerR, 0.06);
            MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
            MAT_SIZE.makeScale(innerSeg * 0.9, 0.036 * fade, 0.036 * fade);
            MAT.multiply(MAT_SIZE);
            emit(MAT, i % 2 === 0 ? SCOPE_IVORY : SCOPE_COBALT, 3.3 * fade);
          }
        }
        EULER.order = "XYZ";
      } else if (fl.weapon === "nightlight") {
        // Compact rotating projected 4-point nursery star-stencil glint (upgraded: dual pastel constellation star!).
        const tint = NIGHT_TINTS[fl.variant % NIGHT_TINTS.length]!;
        const nextTint = NIGHT_TINTS[(fl.variant + 1) % NIGHT_TINTS.length]!;
        const span = (fl.upgraded ? 0.38 : 0.24 + u * 0.08) * fade;
        const thin = (fl.upgraded ? 0.046 : 0.036) * fade;
        MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, fl.turn + u * 3.2, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(span, thin, 0.03));
        emit(MAT, tint, 3.1 * fade);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(thin, span, 0.03));
        emit(MAT, tint, 3.1 * fade);
        if (fl.upgraded) {
          MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, fl.turn + Math.PI / 4 - u * 4.0, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(span * 0.82, thin * 0.85, 0.03));
          emit(MAT, nextTint, 3.2 * fade);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(thin * 0.85, span * 0.82, 0.03));
          emit(MAT, LAMP_CORE, 3.3 * fade);
        }
        EULER.order = "XYZ";
      } else if (fl.weapon === "toy") {
        // Expanding puffed brass clockwork ring around the cannon bell-mouth (upgraded: double supernova blast rings!).
        const upMul = fl.upgraded ? 1.55 : 1;
        const ringR = (0.09 + easeOutCubic(u) * 0.34) * upMul;
        const thick = (fl.upgraded ? 0.072 : 0.055) * (1 - u * 0.75);
        const segLen = (Math.PI * 2 * ringR) / 8;
        MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, fl.turn + u * 2.2, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const cx = Math.cos(a) * ringR;
          const cy = Math.sin(a) * ringR;
          MAT_SIZE.makeRotationZ(a + Math.PI / 2).setPosition(cx, cy, 0);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          MAT_SIZE.makeScale(segLen * 0.9, thick, thick);
          MAT.multiply(MAT_SIZE);
          emit(MAT, i % 2 === 0 ? OCHRE : TOY_CRIMSON, (fl.upgraded ? 3.0 : 2.4) * fade);
        }
        if (fl.upgraded) {
          const star = 0.56 * fade;
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(star, 0.06 * fade, 0.06 * fade));
          emit(MAT, CREAM_GOLD, 3.4 * fade);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.06 * fade, star, 0.06 * fade));
          emit(MAT, GOLD, 3.4 * fade);
        }
        EULER.order = "XYZ";
      } else {
        // Mirror: razor-sharp diamond prismatic aperture flare (upgraded: 6-ray kaleidoscope aperture!).
        const upMul = fl.upgraded ? 1.55 : 1;
        const span = (0.42 + u * 0.16) * upMul * fade;
        const thin = (fl.upgraded ? 0.048 : 0.036) * fade;
        const tilt = fl.turn + u * 1.4;
        const rays = fl.upgraded ? 6 : 4;
        for (let i = 0; i < rays; i++) {
          MAT_PLACE.makeRotationFromEuler(EULER.set(pitch, yaw, tilt + (i * Math.PI) / rays, "YXZ")).setPosition(fl.at[0], fl.at[1], fl.at[2]);
          const long = i % 2 === 0 ? span : span * 0.72;
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(long, thin, 0.04));
          emit(MAT, i === 0 ? MIRROR_WHITE : i % 3 === 1 ? MIRROR_CYAN : i % 3 === 2 ? MIRROR_VIOLET : MIRROR_PALE_GOLD, 3.4 * fade);
        }
        EULER.order = "XYZ";
      }
    }
    flashes = flashes.filter((fl) => fl.t < fl.lasts);

    // 2. Bespoke projectiles & beams for all 6 weapons.
    const arcPos: [number, number, number] = [0, 0, 0];
    const arcPrev: [number, number, number] = [0, 0, 0];
    const h0: [number, number, number] = [0, 0, 0];
    const h1: [number, number, number] = [0, 0, 0];

    for (const beam of beams) {
      if (beam.t === 0 && !beam.fixed) {
        const orig = originFor(beam.hand);
        beam.from[0] = orig[0];
        beam.from[1] = orig[1];
        beam.from[2] = orig[2];
      }
      const u = clamp(beam.t / beam.lasts, 0, 1);
      beam.t += dt;
      VA.set(beam.from[0], beam.from[1], beam.from[2]);
      VB.set(beam.to[0], beam.to[1], beam.to[2]);
      const far = VA.distanceTo(VB);
      if (far < 0.12) continue;

      if (beam.weapon === "lamplighter") {
        // Street-Lantern Flame Bolt & Wick Embers (upgraded: sleek blazing double-helix twin-lantern ribbons!).
        const leadU = beam.upgraded ? Math.max(u, 0.24) : u;
        const headU = clamp(leadU * 1.18, 0, 1);
        const tailU = clamp(headU - Math.min(beam.upgraded ? 0.92 : 0.62, (beam.upgraded ? 7.5 : 4.2) / far), 0, headU);
        const fade = 1 - u * 0.52;
        VDIR.subVectors(VB, VA).divideScalar(far);
        QROT.setFromUnitVectors(UP, VDIR);

        // Sleek glowing core ribbon trailing the flame bolt.
        VP0.lerpVectors(VA, VB, tailU);
        VP1.lerpVectors(VA, VB, headU);
        drawSegment(VP0, VP1, (beam.upgraded ? 0.042 : 0.038) * fade, beam.upgraded ? LAMP_CORE : LAMP_FLAME, (beam.upgraded ? 3.1 : 2.5) * fade);

        if (beam.upgraded) {
          // Twin counter-twisting smooth 10-segment double-helix lantern-flame ribbons wrapping the shot!
          const segs = 10;
          const helixR = 0.095 + u * 0.055;
          const turns = Math.min(2.8, Math.max(1.4, far * 0.38)) * Math.PI * 2;
          for (const [sign, color, glow] of [[1, LAMP_HALO, 2.9], [-1, LAMP_EMBER, 2.7]] as const) {
            for (let s = 0; s < segs; s++) {
              const u0 = tailU + ((headU - tailU) * s) / segs;
              const u1 = tailU + ((headU - tailU) * (s + 1)) / segs;
              const a0 = sign * (u0 * turns - beam.t * 16) + beam.phase + (sign < 0 ? Math.PI : 0);
              const a1 = sign * (u1 * turns - beam.t * 16) + beam.phase + (sign < 0 ? Math.PI : 0);
              const r0 = helixR * Math.sin(((s + 0.5) / segs) * Math.PI);
              const r1 = helixR * Math.sin(((s + 1.5) / segs) * Math.PI);
              mirrorHelixPoint(beam.from, beam.to, u0, a0, r0, h0);
              mirrorHelixPoint(beam.from, beam.to, u1, a1, r1, h1);
              VP0.set(h0[0], h0[1], h0[2]);
              VP1.set(h1[0], h1[1], h1[2]);
              drawSegment(VP0, VP1, 0.028 * fade, color, glow * fade);
            }
          }
          VP1.lerpVectors(VA, VB, headU);
        }

        // Sleek streamlined teardrop lantern-flame bolt head (no boxy brick).
        const flicker = 0.88 + 0.2 * Math.sin(beam.t * 68 + beam.phase);
        const upMul = beam.upgraded ? 1.12 : 1;
        const boltScale = fade * flicker * upMul;
        MAT.compose(VP1, QROT, VSCALE.set(0.068 * boltScale, 0.34 * boltScale, 0.068 * boltScale));
        emit(MAT, LAMP_CORE, 3.4);

        MAT_PLACE.compose(VP1, QROT, VSCALE.set(1, 1, 1));
        MAT_SIZE.makeRotationY(Math.PI / 4 + beam.t * 10);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
        MAT.scale(VSCALE.set(0.105 * boltScale, 0.42 * boltScale, 0.105 * boltScale));
        emit(MAT, LAMP_FLAME, 2.8);

        // Warm deep-orange flame tail immediately behind the spearhead.
        VMID.copy(VP1).addScaledVector(VDIR, -0.22 * upMul);
        MAT.compose(VMID, QROT, VSCALE.set(0.072 * boltScale, 0.28 * boltScale, 0.072 * boltScale));
        emit(MAT, LAMP_EMBER, 2.5 * fade);

        // Rising warm flame flecks drifting upward behind the bolt along its wick wake.
        const fleckCount = beam.upgraded ? 8 : 6;
        for (let i = 0; i < fleckCount; i++) {
          const frac = (i + 1) / fleckCount;
          const ku = headU - frac * (headU - tailU) * 1.05;
          if (ku <= 0.02) continue;
          const rise = frac * (0.14 + u * 0.34);
          const sway = Math.sin(ku * 18 + beam.phase + i * 1.7) * (beam.upgraded ? 0.13 : 0.08);
          const px = beam.from[0] + (beam.to[0] - beam.from[0]) * ku + sway;
          const py = beam.from[1] + (beam.to[1] - beam.from[1]) * ku + rise;
          const pz = beam.from[2] + (beam.to[2] - beam.from[2]) * ku + Math.cos(ku * 15 + i) * 0.07;
          const fleck = ((beam.upgraded ? 0.072 : 0.07) - frac * 0.03) * fade;
          MAT_PLACE.makeRotationFromEuler(EULER.set(beam.t * 14 + i, i * 1.1, 0)).setPosition(px, py, pz);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(fleck, fleck * 1.6, fleck));
          emit(MAT, i % 2 === 0 ? LAMP_HALO : LAMP_EMBER, (beam.upgraded ? 2.8 : 2.6) * fade);
        }
      } else if (beam.weapon === "crescent") {
        // Sharp tumbling miniature gold-and-moon-silver crescent buckshot sliver + distance-tapering wake.
        const headU = clamp(u * 1.15, 0, 1);
        const tailU = clamp(headU - Math.min(beam.upgraded ? 0.48 : 0.38, (beam.upgraded ? 3.2 : 2.4) / far), 0, headU);
        const distFade = clamp(1.15 - (headU * far) / 14, 0.35, 1);
        const fade = (1 - u * 0.55) * distFade;
        VP0.lerpVectors(VA, VB, tailU);
        VP1.lerpVectors(VA, VB, headU);

        // Short tapered amber-gold / moon-silver wake.
        drawSegment(VP0, VP1, (beam.upgraded ? 0.042 : 0.028) * fade, beam.upgraded ? CRESCENT_GOLD : AMBER, (beam.upgraded ? 2.8 : 2.3) * fade);

        // Tumbling miniature crescent moon-blade sliver (two angled curved blade halves).
        const spin = beam.t * 20 + beam.phase;
        const sc = (beam.upgraded ? 0.21 : 0.14) * (0.55 + 0.45 * distFade);
        MAT_PLACE.makeRotationFromEuler(EULER.set(spin * 0.7, spin, beam.phase)).setPosition(VP1.x, VP1.y, VP1.z);
        MAT_SIZE.makeRotationZ(0.42).setPosition(-sc * 0.18, sc * 0.34, 0);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
        MAT.scale(VSCALE.set(sc * 0.36, sc * 0.9, sc * 0.18));
        emit(MAT, CRESCENT_GOLD, (beam.upgraded ? 3.3 : 2.9) * fade);

        MAT_SIZE.makeRotationZ(-0.42).setPosition(-sc * 0.18, -sc * 0.34, 0);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
        MAT.scale(VSCALE.set(sc * 0.32, sc * 0.85, sc * 0.16));
        emit(MAT, CRESCENT_SILVER, (beam.upgraded ? 3.4 : 3.0) * fade);
      } else if (beam.weapon === "telescope") {
        // Commanding Celestial Brass-Orrery Star-Beam (upgraded: Colossal Singularity Rail-Lance + Nested Astrolabes!).
        const fade = 1 - u * u;
        const back = Math.min(0.35, Math.max(0, (u - 0.65) / 0.35) * 0.35);
        VDIR.subVectors(VB, VA).divideScalar(far);
        basisOf(VDIR, VRIGHT, VUP_ORTHO);
        QROT.setFromUnitVectors(UP, VDIR);

        // Luminous starlight-ivory core beam (+ royal-cobalt plasma sheath when upgraded).
        VP0.lerpVectors(VA, VB, back);
        drawSegment(VP0, VB, (beam.upgraded ? 0.095 : 0.052) * (0.5 + 0.5 * fade), SCOPE_IVORY, (beam.upgraded ? 3.8 : 3.5) * fade);
        if (beam.upgraded) {
          drawSegment(VP0, VB, 0.155 * (0.45 + 0.55 * fade), SCOPE_COBALT, 2.4 * fade);
        }

        // Swirling celestial cobalt & gold plasma helices flanking the core.
        const auraSegs = beam.upgraded ? 8 : 6;
        const auraR = (beam.upgraded ? 0.16 : 0.085) + u * (beam.upgraded ? 0.11 : 0.06);
        const auraTurns = Math.min(3.2, Math.max(1.2, far * 0.18)) * Math.PI * 2;
        const strands: readonly (readonly [number, Rgb, number, number])[] = beam.upgraded
          ? [
              [1, SCOPE_COBALT, 2.9, 0],
              [-1, SCOPE_GOLD, 3.1, Math.PI],
              [1.3, MIRROR_CYAN, 2.8, Math.PI * 0.5],
            ]
          : [
              [1, SCOPE_COBALT, 2.5, 0],
              [-1, SCOPE_GOLD, 2.6, Math.PI],
            ];
        for (const [sign, color, glow, offset] of strands) {
          for (let s = 0; s < auraSegs; s++) {
            const u0 = back + ((1 - back) * s) / auraSegs;
            const u1 = back + ((1 - back) * (s + 1)) / auraSegs;
            const a0 = sign * (u0 * auraTurns - beam.t * 8) + beam.phase + offset;
            const a1 = sign * (u1 * auraTurns - beam.t * 8) + beam.phase + offset;
            mirrorHelixPoint(beam.from, beam.to, u0, a0, auraR, h0);
            mirrorHelixPoint(beam.from, beam.to, u1, a1, auraR, h1);
            VP0.set(h0[0], h0[1], h0[2]);
            VP1.set(h1[0], h1[1], h1[2]);
            drawSegment(VP0, VP1, (beam.upgraded ? 0.042 : 0.026) * fade, color, glow * fade);
          }
        }

        // Slowly spinning golden brass astrolabe/orrery rings threaded cleanly along the visible combat span.
        const ringSpan = beam.span > 0 ? Math.min(far, beam.span) : Math.min(far, 16);
        const rings = beam.upgraded ? 6 : 5;
        for (let r = 0; r < rings; r++) {
          const distAlong = 1.4 + ((ringSpan - 2.0) * r) / Math.max(1, rings - 1);
          if (distAlong < far * back || distAlong > far) continue;
          const centerX = beam.from[0] + VDIR.x * distAlong;
          const centerY = beam.from[1] + VDIR.y * distAlong;
          const centerZ = beam.from[2] + VDIR.z * distAlong;
          const ringR = ((beam.upgraded ? 0.42 : 0.24) + (r % 2) * 0.12 + u * 0.22) * (0.75 + 0.25 * fade);
          const spin = beam.t * (r % 2 === 0 ? 3.8 : -3.1) + beam.phase + r * 1.1;
          const tilt = r % 2 === 0 ? 0.42 : -0.38;
          MAT_PLACE.compose(VMID.set(centerX, centerY, centerZ), QROT, VSCALE.set(1, 1, 1));
          MAT_SIZE.makeRotationFromEuler(EULER.set(tilt, spin, tilt * 0.6));
          MAT_PLACE.multiply(MAT_SIZE);

          const sides = beam.upgraded ? 8 : 6;
          const segLen = (Math.PI * 2 * ringR) / sides;
          const thick = (beam.upgraded ? 0.036 : 0.024) * fade;
          for (let s = 0; s < sides; s++) {
            const sa = (s / sides) * Math.PI * 2;
            MAT_SIZE.makeRotationY(-sa + Math.PI / 2).setPosition(Math.cos(sa) * ringR, 0, Math.sin(sa) * ringR);
            MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
            MAT.scale(VSCALE.set(segLen * 0.92, thick, thick));
            emit(MAT, s % 2 === 0 ? SCOPE_GOLD : BRASS, (beam.upgraded ? 3.1 : 2.6) * fade);
          }

          if (beam.upgraded) {
            // Nested counter-tilted cobalt-and-ivory inner gimbal ring!
            const innerR = ringR * 0.62;
            const innerSeg = (Math.PI * 2 * innerR) / 6;
            MAT_PLACE.compose(VMID.set(centerX, centerY, centerZ), QROT, VSCALE.set(1, 1, 1));
            MAT_SIZE.makeRotationFromEuler(EULER.set(-tilt * 1.2, -spin * 1.4, -tilt));
            MAT_PLACE.multiply(MAT_SIZE);
            for (let s = 0; s < 6; s++) {
              const sa = (s / 6) * Math.PI * 2;
              MAT_SIZE.makeRotationY(-sa + Math.PI / 2).setPosition(Math.cos(sa) * innerR, 0, Math.sin(sa) * innerR);
              MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
              MAT.scale(VSCALE.set(innerSeg * 0.92, 0.028 * fade, 0.028 * fade));
              emit(MAT, s % 2 === 0 ? SCOPE_COBALT : SCOPE_IVORY, 3.2 * fade);
            }
          }

          // Orbiting constellation star-dot on each astrolabe ring.
          const dotA = spin * 2.2;
          const dotR = ringR * 1.18;
          MAT_SIZE.makeRotationFromEuler(EULER.set(dotA, dotA, 0)).setPosition(Math.cos(dotA) * dotR, 0, Math.sin(dotA) * dotR);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          const dotSize = (beam.upgraded ? 0.11 : 0.075) * fade;
          MAT.scale(VSCALE.set(dotSize, dotSize, dotSize));
          emit(MAT, SCOPE_IVORY, 3.4 * fade);
        }
      } else if (beam.weapon === "nightlight") {
        // Nursery-Star Projector Darts (upgraded: Meteor Shower with vivid curved pastel ribbons!).
        const tint = NIGHT_TINTS[beam.variant % NIGHT_TINTS.length]!;
        const nextTint = NIGHT_TINTS[(beam.variant + 1) % NIGHT_TINTS.length]!;
        const headU = clamp(u * 1.15, 0, 1);
        const fade = 1 - u * 0.45;
        if (beam.upgraded) {
          // Distinct sweeping pastel meteor lanes using clean 60-deg stepped golden-angle spread so shots fan visibly!
          const laneAngles = [0.25, 1.35, 2.45, 3.65, 4.75, 5.65] as const;
          const arcPhase = laneAngles[beam.variant % laneAngles.length]! + (beam.phase % 0.55);
          nightlightMeteorPoint(beam.from, beam.to, headU, arcPhase, arcPos);
          // Radiant 6-point spinning shooting-star meteor head!
          const star = 0.24 * fade;
          const spin = beam.t * 26 + beam.phase;
          MAT_PLACE.makeRotationFromEuler(EULER.set(spin * 0.6, spin, beam.phase)).setPosition(arcPos[0], arcPos[1], arcPos[2]);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(star, star * 0.24, star * 0.24));
          emit(MAT, tint, 2.65 * fade);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(star * 0.24, star, star * 0.24));
          emit(MAT, LAMP_CORE, 2.85 * fade);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(star * 0.24, star * 0.24, star));
          emit(MAT, nextTint, 2.55 * fade);

          // Continuous curved pastel shooting-star ribbon tail (saturated buttercup/peach/aqua, zero white blowout).
          const segs = 8;
          const tailSpan = Math.min(0.82, 5.6 / far);
          for (let s = 0; s < segs; s++) {
            const u0 = headU - (tailSpan * s) / segs;
            const u1 = headU - (tailSpan * (s + 1)) / segs;
            if (u0 <= 0.01 || u1 <= 0.0) continue;
            nightlightMeteorPoint(beam.from, beam.to, u0, arcPhase, arcPos);
            nightlightMeteorPoint(beam.from, beam.to, u1, arcPhase, arcPrev);
            VP0.set(arcPos[0], arcPos[1], arcPos[2]);
            VP1.set(arcPrev[0], arcPrev[1], arcPrev[2]);
            const taper = 1 - s / segs;
            const segColor = s === 0 ? LAMP_CORE : s % 2 === 1 ? tint : nextTint;
            drawSegment(VP0, VP1, (0.044 * taper + 0.014) * fade, segColor, (2.35 - s * 0.12) * fade);
          }
        } else {
          nightlightFlutterPoint(beam.from, beam.to, headU, beam.phase, arcPos);

          // Zippy tumbling 4-point glowing nursery-star dart (2 crossed glowing star bars).
          const star = 0.16 * fade;
          const spin = beam.t * 24 + beam.phase;
          MAT_PLACE.makeRotationFromEuler(EULER.set(spin * 0.6, spin, beam.phase)).setPosition(arcPos[0], arcPos[1], arcPos[2]);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(star, star * 0.28, star * 0.28));
          emit(MAT, tint, 3.0 * fade);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(star * 0.28, star, star * 0.28));
          emit(MAT, LAMP_CORE, 3.2 * fade);

          // 4 dotted twinkling firefly-mote breadcrumbs trailing behind instead of a solid beam.
          for (let i = 0; i < 4; i++) {
            const ku = headU - (i + 1) * Math.min(0.13, 0.9 / far);
            if (ku <= 0.01) continue;
            nightlightFlutterPoint(beam.from, beam.to, ku, beam.phase, arcPos);
            const twinkle = 0.72 + 0.28 * Math.sin(beam.t * 36 + i * 2.1 + beam.phase);
            const dot = (0.068 - i * 0.011) * twinkle * fade;
            MAT_PLACE.makeRotationFromEuler(EULER.set(spin + i, i, 0)).setPosition(arcPos[0], arcPos[1], arcPos[2]);
            MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(dot, dot, dot));
            emit(MAT, i % 2 === 0 ? tint : nextTint, 2.7 * fade);
          }
        }
      } else if (beam.weapon === "toy") {
        // Chunky, visibly traveling, tumbling golden clockwork star-marble (upgraded: Blazing Clockwork Supernova Comet!).
        const cometU = beam.upgraded ? Math.max(u, 0.16) : u;
        toyArcPoint(beam.from, beam.to, cometU, arcPos);
        const tumble = beam.t * 24 + beam.phase;
        const upMul = beam.upgraded ? 1.2 : 1;
        const shrink = (u > 0.85 ? 1 - ((u - 0.85) / 0.15) * 0.35 : 1) * upMul;

        MAT_PLACE.makeRotationFromEuler(EULER.set(tumble, tumble * 0.77, tumble * 1.15)).setPosition(arcPos[0], arcPos[1], arcPos[2]);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.14 * shrink, 0.14 * shrink, 0.14 * shrink));
        emit(MAT, CREAM_GOLD, 3.2);

        const rayLong = 0.32 * shrink;
        const rayThin = 0.075 * shrink;
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(rayLong, rayThin, rayThin));
        emit(MAT, GOLD, 2.8);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(rayThin, rayLong, rayThin));
        emit(MAT, AMBER, 2.7);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(rayThin, rayThin, rayLong));
        emit(MAT, OCHRE, 2.7);

        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.22 * shrink, 0.042 * shrink, 0.22 * shrink));
        emit(MAT, TOY_CRIMSON, 2.1);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.042 * shrink, 0.22 * shrink, 0.22 * shrink));
        emit(MAT, BRASS, 1.9);

        if (beam.upgraded) {
          // Smooth blazing golden-crimson comet ribbon tail following the parabolic arc!
          const segs = 7;
          for (let s = 0; s < segs; s++) {
            const u0 = cometU - (0.58 * s) / segs;
            const u1 = cometU - (0.58 * (s + 1)) / segs;
            if (u0 <= 0.01 || u1 <= 0.0) continue;
            toyArcPoint(beam.from, beam.to, u0, arcPos);
            toyArcPoint(beam.from, beam.to, u1, arcPrev);
            VP0.set(arcPos[0], arcPos[1], arcPos[2]);
            VP1.set(arcPrev[0], arcPrev[1], arcPrev[2]);
            const taper = 1 - s / segs;
            drawSegment(VP0, VP1, 0.092 * taper + 0.022, s % 2 === 0 ? GOLD : TOY_CRIMSON, 2.85 * taper);
          }
        }

        // Corkscrewing spiral trail of playful toy-tin confetti & spinning golden clockwork gears.
        VDIR.subVectors(VB, VA).divideScalar(far);
        basisOf(VDIR, VRIGHT, VUP_ORTHO);
        const trailCount = beam.upgraded ? 16 : 12;
        const trailSpan = beam.upgraded ? 0.85 : 0.72;
        for (let i = 0; i < trailCount; i++) {
          const frac = (i + 1) / trailCount;
          const ku = u - frac * trailSpan;
          if (ku <= 0.01) continue;
          toyArcPoint(beam.from, beam.to, ku, arcPos);
          const helixR = (beam.upgraded ? 0.14 : 0.08) + frac * (beam.upgraded ? 0.34 : 0.22);
          const ang = ku * 24 + beam.phase + i * 0.85;
          const cx = arcPos[0] + (VRIGHT.x * Math.cos(ang) + VUP_ORTHO.x * Math.sin(ang)) * helixR;
          const cy = arcPos[1] + (VRIGHT.y * Math.cos(ang) + VUP_ORTHO.y * Math.sin(ang)) * helixR;
          const cz = arcPos[2] + (VRIGHT.z * Math.cos(ang) + VUP_ORTHO.z * Math.sin(ang)) * helixR;
          const puff = ((beam.upgraded ? 0.175 : 0.135) - frac * 0.065) * (1 - u * 0.25);
          MAT_PLACE.makeRotationFromEuler(EULER.set(ang * 1.3, ang * 0.8, ang)).setPosition(cx, cy, cz);
          if (beam.upgraded && i % 3 === 0) {
            // Spinning golden clockwork gear silhouette!
            MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(puff * 1.7, puff * 0.35, puff * 1.7));
            emit(MAT, GOLD, 2.7 * (1 - frac * 0.3));
          } else {
            MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(puff * 1.5, puff * 0.52, puff));
            emit(MAT, TOY_CONFETTI[i % TOY_CONFETTI.length]!, (beam.upgraded ? 2.5 : 2.1) * (1 - frac * 0.38));
          }
        }
      } else {
        // Mirror: razor-sharp blazing silver-white core beam (upgraded: Kaleidoscope Sovereign triple rainbow helices + forked rays!).
        const fade = 1 - u * u;
        const back = Math.min(0.45, Math.max(0, (u - 0.55) / 0.45) * 0.45);
        const coreColor = MIRROR_CORES[Math.min(beam.variant, MIRROR_CORES.length - 1)]!;

        VP0.lerpVectors(VA, VB, back);
        drawSegment(VP0, VB, (beam.upgraded ? 0.062 : 0.036) * (0.45 + 0.55 * fade), coreColor, (beam.upgraded ? 3.8 : 3.4) * fade);

        const segs = beam.upgraded ? 12 : 8;
        const turns = Math.min(3.8, Math.max(1.5, far * 0.36)) * Math.PI * 2;
        const helixR = (beam.upgraded ? 0.14 : 0.11) + u * (beam.upgraded ? 0.18 : 0.15);
        const ribbonW = (beam.upgraded ? 0.036 : 0.034) * (0.4 + 0.6 * fade);
        const helices: readonly (readonly [number, Rgb, number, number])[] = beam.upgraded
          ? [
              [1, MIRROR_CYAN, 2.85, 0],
              [-1, MIRROR_VIOLET, 2.75, (Math.PI * 2) / 3],
              [1.25, MIRROR_PALE_GOLD, 2.8, (Math.PI * 4) / 3],
            ]
          : [
              [1, MIRROR_CYAN, 2.6, 0],
              [-1, MIRROR_VIOLET, 2.5, Math.PI],
            ];
        for (const [sign, color, glow, offset] of helices) {
          for (let s = 0; s < segs; s++) {
            const u0 = back + ((1 - back) * s) / segs;
            const u1 = back + ((1 - back) * (s + 1)) / segs;
            const a0 = sign * (u0 * turns - beam.t * 16) + beam.phase + offset;
            const a1 = sign * (u1 * turns - beam.t * 16) + beam.phase + offset;
            const r0 = helixR * Math.sin(u0 * Math.PI);
            const r1 = helixR * Math.sin(u1 * Math.PI);
            mirrorHelixPoint(beam.from, beam.to, u0, a0, r0, h0);
            mirrorHelixPoint(beam.from, beam.to, u1, a1, r1, h1);
            VP0.set(h0[0], h0[1], h0[2]);
            VP1.set(h1[0], h1[1], h1[2]);
            drawSegment(VP0, VP1, ribbonW, color, glow * fade);
          }
        }

        if (beam.upgraded) {
          // Forked prismatic diffraction filaments splitting cleanly off mid-beam!
          VDIR.subVectors(VB, VA).divideScalar(far);
          basisOf(VDIR, VRIGHT, VUP_ORTHO);
          for (const side of [-1, 1]) {
            const forkU = 0.35 + (side > 0 ? 0.22 : 0);
            VP0.lerpVectors(VA, VB, forkU);
            const ang = beam.phase + side * 1.1;
            const spread = 0.52 + u * 0.45;
            VP1.lerpVectors(VA, VB, Math.min(1, forkU + 0.32))
              .addScaledVector(VRIGHT, Math.cos(ang) * spread)
              .addScaledVector(VUP_ORTHO, Math.sin(ang) * spread * 0.7);
            drawSegment(VP0, VP1, 0.028 * fade, side > 0 ? MIRROR_CYAN : MIRROR_VIOLET, 3.1 * fade);
          }
        }

        if (!beam.shattered && u >= 0.45) {
          beam.shattered = true;
          spawnSplinters(beam.from, beam.to, beam.upgraded ? 7 : 4);
        }
      }
    }
    beams = beams.filter((beam) => beam.t < beam.lasts);

    // 2b. Upgraded Crescent: Massive sweeping golden-silver Eclipse Crescent Energy Wave!
    for (const wave of waves) {
      if (!wave.anchored) {
        wave.from[0] = muzzle[0];
        wave.from[1] = muzzle[1];
        wave.from[2] = muzzle[2];
        wave.anchored = true;
      }
      const u = clamp(wave.t / wave.lasts, 0, 1);
      wave.t += dt;
      const fade = 1 - u * u;
      const dist = 0.8 + easeOutCubic(u) * wave.range;
      const arcRadius = 0.78 + easeOutCubic(u) * 2.1;
      VDIR.set(wave.dir[0], wave.dir[1], wave.dir[2]).normalize();
      basisOf(VDIR, VRIGHT, VUP_ORTHO);

      const cx = wave.from[0] + VDIR.x * dist;
      const cy = wave.from[1] + VDIR.y * dist;
      const cz = wave.from[2] + VDIR.z * dist;

      // Dense 14-segment sweeping curved lunar crescent scythe with sculpted 3D volume (reads unmistakably from side & player view!).
      const segs = 14;
      const halfAngle = 1.24;
      const roll = 0.34; // dramatic diagonal slash tilt so the crescent curve reads vividly from side and 3/4 angles!
      const cr = Math.cos(roll), sr = Math.sin(roll);
      for (let s = 0; s < segs; s++) {
        const f0 = (s / segs) * 2 - 1;
        const f1 = ((s + 1) / segs) * 2 - 1;
        const a0 = f0 * halfAngle;
        const a1 = f1 * halfAngle;
        const fMid = (f0 + f1) * 0.5;
        const taper = Math.max(0.16, Math.cos(fMid * Math.PI * 0.48));
        // Outer razor moon-silver crescent arc (boldly bowed forward along VDIR & tilted in 3D).
        const bow0 = (Math.cos(a0) - Math.cos(halfAngle)) * arcRadius * 1.15;
        const bow1 = (Math.cos(a1) - Math.cos(halfAngle)) * arcRadius * 1.15;
        const lat0 = Math.sin(a0) * arcRadius;
        const lat1 = Math.sin(a1) * arcRadius;
        const r0 = lat0 * cr, u0 = lat0 * sr;
        const r1 = lat1 * cr, u1 = lat1 * sr;

        VP0.set(
          cx + VRIGHT.x * r0 + VUP_ORTHO.x * u0 + VDIR.x * bow0,
          cy + VRIGHT.y * r0 + VUP_ORTHO.y * u0 + VDIR.y * bow0,
          cz + VRIGHT.z * r0 + VUP_ORTHO.z * u0 + VDIR.z * bow0,
        );
        VP1.set(
          cx + VRIGHT.x * r1 + VUP_ORTHO.x * u1 + VDIR.x * bow1,
          cy + VRIGHT.y * r1 + VUP_ORTHO.y * u1 + VDIR.y * bow1,
          cz + VRIGHT.z * r1 + VUP_ORTHO.z * u1 + VDIR.z * bow1,
        );
        drawSegment(VP0, VP1, 0.115 * taper * fade, CRESCENT_SILVER, 3.6 * fade);

        // Thick hammered-gold inner crescent body tucked tightly inside the silver razor edge!
        const backOff = 0.24 * taper;
        VP0.addScaledVector(VDIR, -backOff);
        VP1.addScaledVector(VDIR, -backOff);
        drawSegment(VP0, VP1, 0.165 * taper * fade, CRESCENT_GOLD, 2.9 * fade);

        // Secondary twin upper/lower lunar aura edge for rich 3D curved scythe volume!
        if (Math.abs(fMid) < 0.78) {
          VP0.addScaledVector(VUP_ORTHO, 0.16 * taper).addScaledVector(VDIR, -0.14 * taper);
          VP1.addScaledVector(VUP_ORTHO, 0.16 * taper).addScaledVector(VDIR, -0.14 * taper);
          drawSegment(VP0, VP1, 0.068 * taper * fade, AMBER, 2.45 * fade);
        }
      }
    }
    waves = waves.filter((w) => w.t < w.lasts);

    // 2c. Upgraded Telescope: Crackling Constellation Resonance Lightning Arcs!
    for (const arc of arcs) {
      const u = clamp(arc.t / arc.lasts, 0, 1);
      arc.t += dt;
      const fade = 1 - u * u;
      VA.set(arc.from[0], arc.from[1], arc.from[2]);
      VB.set(arc.to[0], arc.to[1], arc.to[2]);
      const dist = VA.distanceTo(VB);
      if (dist < 0.08) continue;
      VDIR.subVectors(VB, VA).divideScalar(dist);
      basisOf(VDIR, VRIGHT, VUP_ORTHO);

      const segs = 7;
      const flickerStep = Math.floor(arc.t * 30);
      const jitterAmp = clamp(dist * 0.09, 0.12, 0.42);
      VP0.copy(VA);
      for (let s = 1; s <= segs; s++) {
        const k = s / segs;
        if (s === segs) {
          VP1.copy(VB);
        } else {
          const env = Math.sin(k * Math.PI);
          const hA = Math.sin(arc.seed + s * 12.9898 + flickerStep * 78.233) * 43758.5453;
          const hB = Math.sin(arc.seed + s * 93.9898 + flickerStep * 41.131) * 24634.6345;
          const j1 = (hA - Math.floor(hA) - 0.5) * 2 * jitterAmp * env;
          const j2 = (hB - Math.floor(hB) - 0.5) * 2 * jitterAmp * env;
          VP1.lerpVectors(VA, VB, k).addScaledVector(VRIGHT, j1).addScaledVector(VUP_ORTHO, j2);
        }
        drawSegment(VP0, VP1, 0.048 * fade, SCOPE_IVORY, 3.7 * fade);
        drawSegment(VP0, VP1, 0.092 * fade, SCOPE_COBALT, 2.7 * fade);
        VP0.copy(VP1);
      }
    }
    arcs = arcs.filter((a) => a.t < a.lasts);

    // 3. The Favorite Toy: expanding 3D painted starburst shock-ring (upgraded: Clockwork Supernova Dome!).
    for (const sp of splashes) {
      sp.t += dt;
      if (sp.t < 0) continue;
      if (!sp.burstSpawned) {
        sp.burstSpawned = true;
        spawnConfetti(sp.x, sp.y, sp.z, sp.upgraded ? 36 : 22, (sp.upgraded ? 4.8 : 3.6) + sp.radius * 0.85);
      }
      const u = clamp(sp.t / sp.lasts, 0, 1);
      const fade = 1 - u * u;
      const maxR = sp.upgraded ? sp.radius * 1.25 : sp.radius;
      const ringR = 0.25 + easeOutCubic(u) * (maxR - 0.25);
      const spin = sp.phase + sp.t * 3.4;

      const rays = sp.upgraded ? 16 : 12;
      for (let i = 0; i < rays; i++) {
        const a = spin + (i / rays) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const rayLen = ((sp.upgraded ? 0.42 : 0.28) + 0.48 * (1 - u * 0.45)) * (i % 2 === 0 ? 1.2 : 0.8);
        const rayThick = (sp.upgraded ? 0.095 : 0.075) * fade;
        const rMid = Math.max(0.15, ringR - rayLen * 0.35);
        const liftY = sp.y + Math.sin(u * Math.PI) * (sp.upgraded ? 0.26 : 0.14) * (i % 2 === 0 ? 1 : -0.4);
        MAT_PLACE.makeRotationFromEuler(EULER.set(0, -a, 0.22 * (1 - u))).setPosition(sp.x + ca * rMid, liftY, sp.z + sa * rMid);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(rayLen, rayThick * 1.15, rayThick));
        emit(MAT, i % 2 === 0 ? OCHRE : CREAM_GOLD, (sp.upgraded ? 3.2 : 2.6) * fade);

        const segLen = (Math.PI * 2 * ringR) / rays;
        MAT_PLACE.makeRotationFromEuler(EULER.set(0, -a + Math.PI / 2, 0)).setPosition(sp.x + ca * ringR, sp.y + 0.04, sp.z + sa * ringR);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(segLen * (sp.upgraded ? 1.04 : 0.78), (sp.upgraded ? 0.095 : 0.065) * fade, (sp.upgraded ? 0.095 : 0.065) * fade));
        emit(MAT, TOY_CONFETTI[i % TOY_CONFETTI.length]!, (sp.upgraded ? 2.9 : 2.2) * fade);
      }

      if (sp.upgraded) {
        // Colossal multi-ring firework supernova dome: layered golden/crimson shock-rings + smooth rising firework arcs + star-burst streaks!
        const innerR = ringR * 0.62;
        const innerSeg = (Math.PI * 2 * innerR) / 14;
        for (let i = 0; i < 14; i++) {
          const a = -spin * 1.3 + (i / 14) * Math.PI * 2;
          MAT_PLACE.makeRotationFromEuler(EULER.set(0, -a + Math.PI / 2, 0)).setPosition(
            sp.x + Math.cos(a) * innerR,
            sp.y + 0.45 + Math.sin(u * Math.PI) * 0.55,
            sp.z + Math.sin(a) * innerR,
          );
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(innerSeg * 0.96, 0.075 * fade, 0.075 * fade));
          emit(MAT, i % 2 === 0 ? GOLD : TOY_CRIMSON, 3.1 * fade);
        }
        // Rising upper supernova crown halo ring!
        const crownR = ringR * 0.38;
        const crownY = sp.y + 0.95 + easeOutCubic(u) * 0.95;
        const crownSeg = (Math.PI * 2 * crownR) / 10;
        for (let i = 0; i < 10; i++) {
          const a = spin * 1.6 + (i / 10) * Math.PI * 2;
          MAT_PLACE.makeRotationFromEuler(EULER.set(0, -a + Math.PI / 2, 0)).setPosition(
            sp.x + Math.cos(a) * crownR,
            crownY,
            sp.z + Math.sin(a) * crownR,
          );
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(crownSeg * 0.92, 0.058 * fade, 0.058 * fade));
          emit(MAT, i % 2 === 0 ? CREAM_GOLD : TOY_TEAL, 3.2 * fade);
        }
        // 16 explosive firework-supernova rays bursting upward & outward in a full 3D hemisphere!
        const burstR = ringR * 0.88;
        const burstH = ringR * 0.78;
        for (let i = 0; i < 16; i++) {
          const az = spin * 0.4 + (i / 16) * Math.PI * 2;
          const elev = 0.25 + ((i * 5) % 7) * 0.16; // distributed across hemisphere elevation
          const rStart = burstR * 0.35;
          const rEnd = burstR * (0.78 + (i % 3) * 0.14);
          const ce = Math.cos(elev);
          const se = Math.sin(elev);
          VP0.set(sp.x + Math.cos(az) * rStart * ce, sp.y + 0.25 + rStart * se, sp.z + Math.sin(az) * rStart * ce);
          VP1.set(sp.x + Math.cos(az) * rEnd * ce, sp.y + 0.25 + burstH * se, sp.z + Math.sin(az) * rEnd * ce);
          drawSegment(VP0, VP1, (0.072 - (i % 2) * 0.018) * fade, i % 3 === 0 ? CREAM_GOLD : TOY_CONFETTI[i % TOY_CONFETTI.length]!, 3.2 * fade);
          // Sparkling firework star-tip at the end of every ray!
          const tip = 0.16 * fade;
          MAT_PLACE.makeRotationFromEuler(EULER.set(spin + i, az, 0)).setPosition(VP1.x, VP1.y, VP1.z);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(tip, tip, tip));
          emit(MAT, i % 2 === 0 ? GOLD : CREAM_GOLD, 3.4 * fade);
        }
      }

      if (u < (sp.upgraded ? 0.55 : 0.42)) {
        const pop = 1 - u / (sp.upgraded ? 0.55 : 0.42);
        const core = (sp.upgraded ? 1.05 : 0.55) * pop;
        MAT_PLACE.makeRotationFromEuler(EULER.set(spin, spin * 1.3, 0)).setPosition(sp.x, sp.y + (sp.upgraded ? 0.35 : 0.15), sp.z);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(core, core * 0.28, core * 0.28));
        emit(MAT, CREAM_GOLD, 3.5 * pop);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(core * 0.28, core, core * 0.28));
        emit(MAT, GOLD, 3.3 * pop);
        if (sp.upgraded) {
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(core * 0.28, core * 0.28, core));
          emit(MAT, TOY_CRIMSON, 3.2 * pop);
        }
      }
    }
    splashes = splashes.filter((sp) => sp.t < sp.lasts);

    // 4. The Mirror: floating, spinning diamond silver-glass reflection shards (upgraded: Shattered Portal Diamonds!).
    for (const sh of shards) {
      const u = clamp(sh.t / sh.lasts, 0, 1);
      sh.t += dt;
      // Start visibly popped (0.45) even on frame 0 so bounce portal diamonds gleam immediately on impact!
      const pop = u < 0.14 ? (sh.upgraded ? 0.45 + 0.55 * (u / 0.14) : u / 0.14) : 1 - ((u - 0.14) / 0.86) ** 1.4;
      const scale = Math.max(0.01, pop) * (sh.upgraded ? 1.55 : 1);
      const rot = sh.phase + sh.t * 4.5;

      // Offset upgraded mirror portal diamonds cleanly toward the viewer & orient to face the camera from any angle!
      VDIR.set(eye[0] - sh.at[0], eye[1] - sh.at[1], eye[2] - sh.at[2]).normalize();
      const px = sh.upgraded ? sh.at[0] + VDIR.x * 0.46 : sh.at[0] + sh.normal[0] * 0.24;
      const py = sh.upgraded ? sh.at[1] + 0.42 + VDIR.y * 0.14 : sh.at[1] + 0.22 + sh.normal[1] * 0.14;
      const pz = sh.upgraded ? sh.at[2] + VDIR.z * 0.46 : sh.at[2] + sh.normal[2] * 0.24;

      if (sh.upgraded) {
        const faceYaw = Math.atan2(eye[0] - px, eye[2] - pz);
        MAT_PLACE.makeRotationFromEuler(EULER.set(0, faceYaw, rot * 0.45, "YXZ")).setPosition(px, py, pz);
        EULER.order = "XYZ";
      } else {
        VDIR.set(sh.normal[0], sh.normal[1], sh.normal[2]).normalize();
        QROT.setFromUnitVectors(UP, VDIR);
        MAT_PLACE.compose(VMID.set(px, py, pz), QROT, VSCALE.set(1, 1, 1));
        MAT_SIZE.makeRotationY(rot);
        MAT_PLACE.multiply(MAT_SIZE);
      }

      MAT_SIZE.makeRotationZ(Math.PI / 4);
      MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
      MAT.scale(VSCALE.set(0.54 * scale, 0.54 * scale, 0.045 * scale));
      emit(MAT, MIRROR_WHITE, (sh.upgraded ? 3.4 : 2.8) * pop);

      MAT_SIZE.makeRotationZ(Math.PI / 4 + 0.38);
      MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
      MAT.scale(VSCALE.set(0.66 * scale, 0.66 * scale, 0.03 * scale));
      emit(MAT, sh.tint, (sh.upgraded ? 3.1 : 2.4) * pop);

      if (sh.upgraded) {
        // Shattered floating glass portal octagonal diamond frame surrounding the bounce vertex!
        const portalR = (0.72 + u * 0.28) * pop;
        const pSeg = (Math.PI * 2 * portalR) / 8;
        for (let i = 0; i < 8; i++) {
          const a = -rot * 1.1 + (i / 8) * Math.PI * 2;
          MAT_SIZE.makeRotationZ(a + Math.PI / 2).setPosition(Math.cos(a) * portalR, Math.sin(a) * portalR, 0.04);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          MAT.scale(VSCALE.set(pSeg * 0.9, 0.068 * pop, 0.05 * pop));
          emit(MAT, i % 3 === 0 ? MIRROR_CYAN : i % 3 === 1 ? MIRROR_VIOLET : MIRROR_PALE_GOLD, 3.3 * pop);
        }
      }

      const orbit = (sh.upgraded ? 0.64 : 0.36) + u * 0.46;
      const orbiterCount = sh.upgraded ? 6 : 2;
      for (let k = 0; k < orbiterCount; k++) {
        const oa = rot * 1.4 + (k / orbiterCount) * Math.PI * 2;
        const side = k % 2 === 0 ? 1 : -1;
        MAT_SIZE.makeRotationFromEuler(EULER.set(oa, oa * 0.7, side * 0.6)).setPosition(
          Math.cos(oa) * orbit,
          Math.sin(oa) * orbit * (sh.upgraded ? 0.75 : 0.2),
          side * 0.14 * u,
        );
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
        MAT.scale(VSCALE.set(0.24 * scale, 0.08 * scale, 0.035 * scale));
        emit(MAT, k % 3 === 0 ? MIRROR_CYAN : k % 3 === 1 ? MIRROR_VIOLET : MIRROR_PALE_GOLD, 3.0 * pop);
      }
    }
    shards = shards.filter((sh) => sh.t < sh.lasts);

    // 5. Impact flares (Lamplighter lantern halo, Crescent lunar slash, Telescope supernova star, Nightlight firework).
    for (const fl of flares) {
      fl.t += dt;
      if (fl.t < 0) continue;
      const u = clamp(fl.t / fl.lasts, 0, 1);
      const pop = u < 0.15 ? u / 0.15 : 1 - ((u - 0.15) / 0.85) ** 1.3;
      const scale = Math.max(0.01, pop);
      // Offset slightly toward the viewer so flares bloom crisply in front of enemy bodies.
      VDIR.set(eye[0] - fl.at[0], eye[1] - fl.at[1], eye[2] - fl.at[2]).normalize();
      const fx = fl.at[0] + VDIR.x * 0.25;
      const fy = fl.at[1] + 0.08 + VDIR.y * 0.1;
      const fz = fl.at[2] + VDIR.z * 0.25;

      if (fl.kind === "lamp") {
        // Crisp 4-point warm streetlamp star bloom (+ fiery lantern-burst halo ring when upgraded!).
        const upMul = fl.upgraded ? 1.48 : 1;
        const ray = (0.48 + u * 0.22) * upMul * scale;
        const thin = (fl.upgraded ? 0.068 : 0.055) * scale;
        MAT_PLACE.makeRotationFromEuler(EULER.set(0, yaw, fl.t * 1.2)).setPosition(fx, fy, fz);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(ray, thin, thin));
        emit(MAT, LAMP_CORE, 3.4 * scale);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(thin, ray * 1.25, thin));
        emit(MAT, LAMP_HALO, 3.2 * scale);
        MAT_SIZE.makeRotationZ(Math.PI / 4);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
        MAT.scale(VSCALE.set(0.28 * upMul * scale, 0.28 * upMul * scale, 0.05 * scale));
        emit(MAT, LAMP_FLAME, 2.8 * scale);
        if (fl.upgraded) {
          const ringR = 0.26 + easeOutCubic(u) * 0.44;
          const seg = (Math.PI * 2 * ringR) / 8;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + fl.t * 2.2;
            MAT_SIZE.makeRotationZ(a + Math.PI / 2).setPosition(Math.cos(a) * ringR, Math.sin(a) * ringR, 0);
            MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
            MAT.scale(VSCALE.set(seg * 0.85, 0.052 * scale, 0.052 * scale));
            emit(MAT, i % 2 === 0 ? LAMP_HALO : LAMP_EMBER, 3.1 * scale);
          }
        }
      } else if (fl.kind === "crescent") {
        // Sharp slashing moon-glint cross-sparks (+ sweeping golden-silver lunar arc when upgraded!).
        const upMul = fl.upgraded ? 1.55 : 1;
        const slash = (0.46 + u * 0.18) * upMul * scale;
        const thin = (fl.upgraded ? 0.052 : 0.036) * scale;
        MAT_PLACE.makeRotationFromEuler(EULER.set(0, yaw, fl.phase)).setPosition(fx, fy, fz);
        MAT_SIZE.makeRotationZ(0.65);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
        MAT.scale(VSCALE.set(slash, thin, thin));
        emit(MAT, CRESCENT_SILVER, 3.4 * scale);
        MAT_SIZE.makeRotationZ(-0.65);
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
        MAT.scale(VSCALE.set(slash * 0.9, thin, thin));
        emit(MAT, CRESCENT_GOLD, 3.2 * scale);
        if (fl.upgraded) {
          MAT_SIZE.makeRotationZ(0);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          MAT.scale(VSCALE.set(slash * 1.25, thin * 0.9, thin));
          emit(MAT, CRESCENT_SILVER, 3.5 * scale);
        }
      } else if (fl.kind === "night") {
        // Upgraded Nightlight: multi-burst pastel starlight firework bloom!
        const tint = fl.tint ?? NIGHT_BUTTERCUP;
        const burstR = 0.14 + easeOutCubic(u) * 0.62;
        MAT_PLACE.makeRotationFromEuler(EULER.set(0, yaw, fl.phase + fl.t * 2.4)).setPosition(fx, fy, fz);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const spokeLen = (0.28 + 0.18 * (1 - u)) * scale;
          MAT_SIZE.makeRotationZ(a).setPosition(Math.cos(a) * burstR, Math.sin(a) * burstR, 0);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          MAT.scale(VSCALE.set(spokeLen, 0.048 * scale, 0.048 * scale));
          emit(MAT, i % 3 === 0 ? LAMP_CORE : i % 3 === 1 ? tint : NIGHT_AQUA, 3.3 * scale);
        }
      } else {
        // Telescope: bright celestial compass-star flare at every pierce/resonance point!
        const upMul = fl.upgraded ? 1.5 : 1;
        const ray = (0.52 + u * 0.28) * upMul * scale;
        const thin = (fl.upgraded ? 0.062 : 0.048) * scale;
        const points = fl.upgraded ? 8 : 5;
        MAT_PLACE.makeRotationFromEuler(EULER.set(0, yaw, fl.phase + fl.t * 2.2)).setPosition(fx, fy + 0.1, fz);
        for (let i = 0; i < points; i++) {
          const a = (i / points) * Math.PI * 2;
          MAT_SIZE.makeRotationZ(a).setPosition(Math.cos(a) * ray * 0.42, Math.sin(a) * ray * 0.42, 0);
          MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE);
          MAT.scale(VSCALE.set(ray * 0.85, thin, thin));
          emit(MAT, i % 2 === 0 ? SCOPE_IVORY : SCOPE_GOLD, (fl.upgraded ? 3.6 : 3.3) * scale);
        }
        // Subtle cobalt-gold celestial nucleus.
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(0.24 * upMul * scale, 0.24 * upMul * scale, 0.24 * upMul * scale));
        emit(MAT, SCOPE_COBALT, 2.9 * scale);
      }
    }
    flares = flares.filter((fl) => fl.t < fl.lasts);

    // 6. Drifting motes (Toy confetti, Mirror splinters, Lamplighter rising embers, Nightlight floating fireflies).
    for (const mote of motes) {
      mote.t += dt;
      mote.v[1] -= mote.weight * dt;
      const dragRate = mote.kind === "firefly" ? 3.2 : mote.kind === "ember" ? 2.4 : mote.kind === "confetti" ? 1.8 : 2.6;
      const drag = Math.exp(-dragRate * dt);
      mote.v[0] *= drag;
      mote.v[2] *= drag;
      for (let i = 0; i < 3; i++) mote.at[i]! += mote.v[i]! * dt;
      if (mote.at[1] < floorY + 0.03 && mote.v[1] < 0) {
        mote.at[1] = floorY + 0.03;
        mote.v[1] = Math.abs(mote.v[1]) * (mote.kind === "confetti" ? 0.45 : 0.25);
      }
      const left = Math.max(0, 1 - mote.t / mote.lasts);
      const nearEye = clamp(Math.hypot(mote.at[0] - eye[0], mote.at[1] - eye[1], mote.at[2] - eye[2]) - 0.65, 0, 1);
      const twinkle = mote.kind === "firefly" ? 0.72 + 0.28 * Math.sin(mote.t * 30 + mote.phase) : 1;
      const s = mote.size * Math.sqrt(left) * nearEye * twinkle;
      if (s <= 0.002) continue;
      MAT_PLACE.makeRotationFromEuler(EULER.set(mote.t * mote.spin, mote.t * mote.spin * 0.8, mote.t * mote.spin * 0.4)).setPosition(
        mote.at[0],
        mote.at[1],
        mote.at[2],
      );
      if (mote.kind === "splinter") {
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(s * 2.2, s * 0.75, s * 0.14));
      } else if (mote.kind === "confetti") {
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(s * 1.4, s * 0.24, s * 1.1));
      } else if (mote.kind === "ember") {
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(s * 0.85, s * 1.7, s * 0.85));
      } else {
        // Soft firefly star-dust mote.
        MAT.multiplyMatrices(MAT_PLACE, MAT_SIZE.makeScale(s * 1.15, s * 1.15, s * 1.15));
      }
      emit(MAT, mote.color, mote.glow * left);
    }
    motes = motes.filter((m) => m.t < m.lasts);
  };

  const clear = (): void => {
    beams = [];
    splashes = [];
    shards = [];
    flares = [];
    motes = [];
    flashes = [];
    waves = [];
    arcs = [];
    lastToyUpgraded = false;
  };

  return {
    fire,
    splash,
    show,
    clear,
    dispose: clear,
    get active() {
      return {
        shots: beams.length,
        splashes: splashes.length,
        shards: shards.length,
        flares: flares.length,
        motes: motes.length,
      };
    },
  };
}
