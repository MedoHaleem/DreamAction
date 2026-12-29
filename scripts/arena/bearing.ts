import * as THREE from "three";
import { along, RUN_ARM, RUN_DROP } from "../../src/ui/campaign/town/gait";
import { ease, turnTo } from "../../src/ui/campaign/town/motion";
import type { PersonFigure } from "../../src/ui/campaign/town/people-view";
import { type Body, createRig, type HandPlace, pose } from "../../src/ui/campaign/town/pose";
import { BONES, type Bone, JOINT } from "../../src/ui/campaign/town/skeleton";
import { CREATURES } from "./creatures";
import { MIRROR_MUZZLE, MIRROR_SUPPORT } from "./creatures/mirror";
import { NIGHTLIGHT_MUZZLE, NIGHTLIGHT_SUPPORT } from "./creatures/nightlight";
import { BLEND, type Moment } from "./creatures/rig";
import { TOY_MUZZLE, TOY_SUPPORT } from "./creatures/toy";
import { LEFT_GRIP_LOCAL } from "./creatures/weapon-upgrades";
import { createDive, type DiveWeaponContext } from "./dive";
import { createDodgeStep, STEPS } from "./dodge-step";
import { giveWay, HANGS, HOLDS, LOWERED, type Stare, stareAt } from "./midnight/scene-hero";
import { Spring } from "./spring";
import { createSprintGait, sprintCarry } from "./sprint";
import { GENERATED, SPRINT_LEAN } from "../../src/ui/campaign/town/gait-hy";
import { coatLift, SPRINT, sprintTables } from "../../src/ui/campaign/town/gait-sprint";
import { createActor, FALL, swung } from "./acting";
import { carryBody, createFooting, type FootGoal, feetOf, footTurn, setLegs } from "./footing";
import { BRIM, carriedLow, DRAWN, LIES, LIMP, PARTS, reloading, reloadingTwo, RIBS, STOWED } from "./handling";
import { type Hero, HERO, type V3 } from "../../src/arena/banisher";
import { smoothstep } from "../../src/ui/campaign/town/sdf";
import { type Spell, SPELLS } from "../../src/arena/cards";
import { SWITCH, type WeaponName } from "../../src/arena/weapons";

/**
 * How the banisher bears himself: his legs go where he walks while the rest of him keeps to the aim, and over that lie the leap, the
 * fall, the step, the dive and a scene's stare, each on top of the one before. Only his bones are worked out here, so no page is needed.
 */

export type WeaponAct = "idle" | "fire" | "reload" | "empty";

interface WeaponSpec {
  /** Where the barrel ends in `heldR` local metres: [up, along, left]. */
  muzzle: V3;
  /** Right wrist base offset before `reach` forward along the aim ray. */
  rightBase: V3;
  /** How far forward the right wrist reaches while aiming, and how far recoil pulls it back. */
  reach: number;
  kickBack: number;
  /** Forend support target in `heldR` metres `[up, along, left]` for two-handed long guns; null for one-handed pistol grip. */
  support: V3 | null;
}

const WEAPONS: Readonly<Record<WeaponName, WeaponSpec>> = {
  lamplighter: {
    muzzle: [0.066, 0.275, -0.012],
    rightBase: [-0.06, 1.42, 0.02],
    reach: 0.45,
    kickBack: 0.05,
    support: null,
  },
  crescent: {
    muzzle: [0.0565, 0.326, -0.012],
    rightBase: [-0.11, 1.37, 0.02],
    reach: 0.25,
    kickBack: 0.055,
    support: [-0.005, 0.2, -0.012],
  },
  telescope: {
    muzzle: [0.0646, 0.573, -0.012],
    rightBase: [-0.11, 1.38, 0.02],
    reach: 0.28,
    kickBack: 0.045,
    support: [0.01, 0.22, -0.012],
  },
  nightlight: {
    muzzle: NIGHTLIGHT_MUZZLE,
    rightBase: [-0.1, 1.38, 0.02],
    reach: 0.27,
    kickBack: 0.03,
    support: NIGHTLIGHT_SUPPORT,
  },
  toy: {
    muzzle: TOY_MUZZLE,
    rightBase: [-0.12, 1.36, 0.02],
    reach: 0.24,
    kickBack: 0.075,
    support: TOY_SUPPORT,
  },
  mirror: {
    muzzle: MIRROR_MUZZLE,
    rightBase: [-0.06, 1.42, 0.02],
    reach: 0.44,
    kickBack: 0.04,
    support: MIRROR_SUPPORT,
  },
};

const UPPER: readonly Bone[] = ["chest", "head", "armL", "foreL", "handL", "heldL", "armR", "foreR", "handR", "heldR"];
/** How far his hips may turn away from the aim, in radians; beyond it he walks backwards. */
const TWIST = 1.05;
/** Where his left hand goes for a card: skyward, eyes, outstretched, thrusting shockwave, chest anchor, or clawing pull; then sending off, flung aside, drawing a thread, held up flat, planting, and pointing down the lane; then turning the clock back, sending up, pointing at the sky, holding the string, warming, and winding. */
const CARD: Readonly<Record<Spell, HandPlace>> = {
  angel: { at: [0.3, 1.86, 0.2], fingers: [0.1, 0.97, 0.2], palm: [-0.15, -0.2, 0.97] },
  sight: { at: [0.16, 1.62, 0.4], fingers: [-0.35, 0.9, 0.25], palm: [-0.1, -0.25, 0.96] },
  embrace: { at: [0.26, 1.42, 0.5], fingers: [0.1, 0.5, 0.86], palm: [-0.3, 0.83, -0.46] },
  stand: { at: [0.28, 1.56, 0.54], fingers: [0.08, 0.94, 0.33], palm: [-0.12, -0.32, 0.94] },
  blanket: { at: [0.02, 1.44, 0.28], fingers: [-0.87, 0.48, 0.1], palm: [-0.1, 0.02, -0.99] },
  collapse: { at: [0.24, 1.76, 0.42], fingers: [0.08, -0.45, 0.89], palm: [-0.18, -0.88, -0.44] },
  walker: { at: [0.2, 1.4, 0.55], fingers: [0.05, 0.12, 0.99], palm: [0, -0.99, 0.12] },
  moon: { at: [0.44, 1.5, 0.36], fingers: [0.55, 0.45, 0.7], palm: [-0.62, -0.1, 0.55] },
  thread: { at: [0.34, 1.68, 0.36], fingers: [0.2, 0.85, 0.48], palm: [-0.75, 0.1, 0.4] },
  catcher: { at: [0.2, 1.52, 0.55], fingers: [-0.15, 0.96, 0.22], palm: [-0.08, -0.22, 0.97] },
  lamp: { at: [0.26, 1.24, 0.5], fingers: [0.05, 0.3, 0.95], palm: [-0.2, 0.93, -0.3] },
  sheep: { at: [0.3, 1.58, 0.54], fingers: [0.02, 0.06, 0.99], palm: [-0.55, -0.82, 0.05] },
  minutes: { at: [0.3, 1.66, 0.44], fingers: [-0.6, 0.7, 0.35], palm: [-0.1, -0.35, 0.93] },
  cranes: { at: [0.34, 1.78, 0.3], fingers: [0.25, 0.9, 0.35], palm: [-0.2, 0.3, 0.9] },
  wish: { at: [0.26, 1.92, 0.3], fingers: [0.05, 0.86, 0.5], palm: [-0.6, -0.4, 0.68] },
  kite: { at: [0.22, 1.7, 0.46], fingers: [-0.3, 0.8, 0.5], palm: [-0.75, -0.1, -0.35] },
  milk: { at: [0.2, 1.14, 0.5], fingers: [0, -0.1, 0.99], palm: [0, -0.99, -0.1] },
  musicbox: { at: [0.3, 1.4, 0.5], fingers: [0.1, 0.2, 0.97], palm: [-0.4, 0.88, -0.2] },
};
const PALM = new THREE.Vector3();
// Prototype: `?sprint=hy` in the address swaps in the generated sprint, while developing only. Its licence is undecided; see `gait-hy.ts`.
const HY = import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).get("sprint") === "hy" ? { sprint: GENERATED, lean: SPRINT_LEAN } : null;

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const mixed = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const between = (a: HandPlace, b: HandPlace, k: number): HandPlace => {
  const wa = a.weight ?? 1;
  const wb = b.weight ?? 1;
  if (wa === 0 && wb === 0) return a;
  if (wb === 0) return { ...a, weight: mix(wa, 0, k) };
  if (wa === 0) return { ...b, weight: mix(0, wb, k) };
  return { at: mixed(a.at, b.at, k), fingers: mixed(a.fingers, b.fingers, k), palm: mixed(a.palm, b.palm, k), weight: mix(wa, wb, k) };
};

const blendSprint = sprintTables(HY?.sprint ?? SPRINT);

/** What a level adds to the arena's hero, as far as it can be seen. */
type Leaper = Hero & { leap?: { t: number; lasts: number } | null; on?: unknown; vy?: number };
const UP = new THREE.Vector3(0, 1, 0);

/** Where his feet are in the air, `k` of the way through a leap or, falling, hanging under him: from the hips' own place on the ground. */
function airborne(k: number | null, lead: 0 | 1, at: { x: number; z: number }, heading: number): FootGoal[] {
  const way = (a: number, b: number, c: number): number => (k === null ? b : k < 0.45 ? mix(a, b, smoothstep(0, 0.45, k)) : mix(b, c, smoothstep(0.45, 1, k)));
  return ([0, 1] as const).map((i) => {
    const out = i === 0 ? 0.1 : -0.1;
    const [ahead, high, tip] = i === lead
      ? [way(0.12, k === null ? 0.2 : 0.4, 0.3), way(0.2, k === null ? 0.3 : 0.5, 0.13), way(-20, -12, 10)]
      : [way(-0.42, k === null ? -0.24 : -0.46, -0.08), way(0.17, k === null ? 0.24 : 0.42, 0.26), way(-48, -52, -24)];
    const [s, c] = [Math.sin(heading), Math.cos(heading)];
    return { at: new THREE.Vector3(at.x + c * out + s * ahead, high, at.z - s * out + c * ahead), turn: footTurn(heading, (tip * Math.PI) / 180) };
  });
}

const mirrored = ({ at, fingers, palm }: HandPlace): HandPlace => ({ at: [-at[0], at[1], at[2]], fingers: [-fingers[0], fingers[1], fingers[2]], palm: [-palm[0], palm[1], palm[2]] });

/** Turns the upper half of a posed body about the line through his hips. */
export function twist(bones: Float32Array, x: number, z: number, turn: number): void {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (const bone of UPPER) {
    const from = BONES.indexOf(bone) * 16;
    for (let col = 0; col < 4; col++) {
      const i = from + col * 4;
      const [px, pz] = col === 3 ? [x, z] : [0, 0];
      const [dx, dz] = [bones[i]! - px, bones[i + 2]! - pz];
      bones[i] = px + dx * c + dz * s;
      bones[i + 2] = pz - dx * s + dz * c;
    }
  }
}

/** Which way his hips point for a way of walking, both relative to the aim, and whether his feet go backwards. */
export function hipsFor(way: number): { turn: number; back: boolean } {
  const back = Math.abs(way) > 1.9;
  const turn = back ? turnTo(0, way + Math.PI) : way;
  return { turn: Math.max(-TWIST, Math.min(TWIST, turn)), back };
}

/** Optional post-pose overlay (e.g. a diving jump controller) applied after base posing and waist twist. */
export interface GunmanOverlay {
  readonly active: boolean;
  readonly landed?: boolean;
  apply(bones: Float32Array, legs: Float32Array, hero: Hero, at: { x: number; z: number }, dt: number, ctx?: DiveWeaponContext): void;
}

export interface GunmanUpgrades {
  /** Set of owned upgrade IDs (weapon names such as `"lamplighter"` enable 3D weapon upgrades & dual-wielding). */
  readonly owned?: ReadonlySet<string>;
  /** Remaining recoil impulse for the left-hand dual-wield weapon, 0..1. */
  readonly kickLeft?: number;
  /** Multiplier for weapon fire bloom; smaller keeps a close boss visible. */
  readonly flash?: number;
}

/** Whom he is posed with: the page's own figure with all its paint, or bones alone. */
export interface Puppet {
  readonly bones: Float32Array;
  readonly legs: Float32Array;
  /** Which way his coat trails. */
  readonly drag: THREE.Vector3;
  /** Puts his bones into a gait, which everything else then changes. */
  show: PersonFigure["show"];
}
/** Bones that nobody sees. */
export function barePuppet(): Puppet {
  const [rig, drag] = [createRig(), new THREE.Vector3()];
  return { bones: rig.bones, legs: rig.legs, drag, show: (place, input, _, { x, z }) => {
    pose(rig, place, input);
    drag.set(x, 0, z);
  } };
}

/** A weapon in one of his hands: where, and what it does. */
export interface Held { grip: THREE.Matrix4; moment: Moment }
/** What a picture needs of him besides his bones. */
export interface Borne {
  weapon: WeaponName;
  upgraded: boolean;
  /** Left out where that hand has none, or is up for a card. */
  held: readonly Held[];
  /** How far his thighs lift the front of his coat. */
  coat: ReturnType<typeof coatLift>;
}

export interface Bearing {
  /** `at` is where he is drawn, `kick` how much of the last recoil is left, 0..1. */
  /** `midnight` is the second of that scene, in which he does not aim but lowers his weapon and stares; null in the fight. Another scene hands over its own stare. */
  show(hero: Hero, at: { x: number; z: number }, kick: number, time: number, dt: number, midnight?: number | Stare | null, upgrades?: GunmanUpgrades | null): Borne;
  /** Triggers a weapon animation act (`idle`, `fire`, `reload`, `empty`), preserving `before` for `BLEND`. */
  act(name: WeaponAct, duration?: number): void;
  /** Tells him where a blow came from, before it is shown; without this he goes by the push it gave him. */
  struck(from: { x: number; z: number }): void;
  /** Triggers an independent animation act on the left-hand dual-wield weapon. */
  actLeft(name: WeaponAct, duration?: number): void;
  /** Where the barrel ends, as last shown. */
  muzzle(): V3;
  /** Where the left-hand barrel ends when dual-wielding, or `muzzle()` otherwise. */
  muzzleLeft(): V3;
  /** The open palm of his left hand, as last shown. */
  palm(): V3;
  /** Where his chest bone has taken him, as last shown: a matrix by columns, from him standing at 0, 0 and facing +z. */
  chest(): ArrayLike<number>;
  /** Whether a foot came down in the last picture. */
  readonly landed: boolean;
}

// Left-arm rest skeleton constants for dual-wield Max Payne shootdodge IK.
const SHO_L = new THREE.Vector3(...JOINT.shoulder);
const ELB_L = new THREE.Vector3(...JOINT.elbow);
const WRI_L = new THREE.Vector3(...JOINT.wrist);
const ARM_L1 = SHO_L.distanceTo(ELB_L);
const ARM_L2 = ELB_L.distanceTo(WRI_L);
const REST_UPPER_L = ELB_L.clone().sub(SHO_L).normalize();
const REST_LOWER_L = WRI_L.clone().sub(ELB_L).normalize();
const FINGERS_L_REST = new THREE.Vector3(0.407, -0.914, 0).normalize();
const PALM_L_REST = new THREE.Vector3(-0.72, -0.321, -0.616).normalize();
const BONE_CHEST = BONES.indexOf("chest") * 16;
const BONE_ARM_L = BONES.indexOf("armL") * 16;
const BONE_FORE_L = BONES.indexOf("foreL") * 16;
const BONE_HAND_L = BONES.indexOf("handL") * 16;
const BONE_HELD_L = BONES.indexOf("heldL") * 16;
const BONE_HELD_R = BONES.indexOf("heldR") * 16;

// Reusable scratch math for dual-wield dive left-arm IK (zero per-frame allocations).
const D_CHEST = new THREE.Matrix4();
const D_HELD_R = new THREE.Matrix4();
const D_HAND_L = new THREE.Matrix4();
const D_SHO_L = new THREE.Vector3();
const D_WRIST_L = new THREE.Vector3();
const D_ELB_L = new THREE.Vector3();
const D_CHEST_LEFT = new THREE.Vector3();
const D_CHEST_UP = new THREE.Vector3();
const D_CHEST_FWD = new THREE.Vector3();
const D_AIM_ALONG = new THREE.Vector3();
const D_AIM_UP = new THREE.Vector3();
const D_AIM_LEFT = new THREE.Vector3();
const D_WRIST_R_POS = new THREE.Vector3();
const D_POLE = new THREE.Vector3();
const D_TMP1 = new THREE.Vector3();
const D_TMP2 = new THREE.Vector3();
const D_TMP3 = new THREE.Vector3();
const D_Q1 = new THREE.Quaternion();
const D_Q2 = new THREE.Quaternion();
const D_M1 = new THREE.Matrix4();
const D_M2 = new THREE.Matrix4();

function writeBoneFromJoint(bones: Float32Array, offset: number, restJoint: THREE.Vector3, worldPos: THREE.Vector3, rot: THREE.Matrix4): void {
  const e = rot.elements;
  const ox = worldPos.x - (e[0]! * restJoint.x + e[4]! * restJoint.y + e[8]! * restJoint.z);
  const oy = worldPos.y - (e[1]! * restJoint.x + e[5]! * restJoint.y + e[9]! * restJoint.z);
  const oz = worldPos.z - (e[2]! * restJoint.x + e[6]! * restJoint.y + e[10]! * restJoint.z);
  bones[offset] = e[0]!; bones[offset + 1] = e[1]!; bones[offset + 2] = e[2]!; bones[offset + 3] = 0;
  bones[offset + 4] = e[4]!; bones[offset + 5] = e[5]!; bones[offset + 6] = e[6]!; bones[offset + 7] = 0;
  bones[offset + 8] = e[8]!; bones[offset + 9] = e[9]!; bones[offset + 10] = e[10]!; bones[offset + 11] = 0;
  bones[offset + 12] = ox; bones[offset + 13] = oy; bones[offset + 14] = oz; bones[offset + 15] = 1;
}

/**
 * Dual-wield Max Payne shootdodge left-arm IK: mirrors the right gun's aim ray onto the left hand
 * with independent `kickLeft` recoil whenever the left hand is not bracing on the floor during recovery.
 */
function applyDualDiveLeftArm(bones: Float32Array, kickLeft: number, kickBack: number): void {
  D_HAND_L.fromArray(bones, BONE_HAND_L);
  D_TMP1.copy(WRI_L).applyMatrix4(D_HAND_L);
  // Leave grounded push-up recovery brace untouched so the Banisher still pushes off the floor cleanly.
  if (D_TMP1.y < 0.22) return;

  D_CHEST.fromArray(bones, BONE_CHEST);
  D_HELD_R.fromArray(bones, BONE_HELD_R);
  D_SHO_L.copy(SHO_L).applyMatrix4(D_CHEST);

  // Extract chest orientation and right-hand gun basis (`heldR`: +x = gun up, +y = gun along, +z = gun left).
  D_CHEST_LEFT.set(D_CHEST.elements[0]!, D_CHEST.elements[1]!, D_CHEST.elements[2]!).normalize();
  D_CHEST_UP.set(D_CHEST.elements[4]!, D_CHEST.elements[5]!, D_CHEST.elements[6]!).normalize();
  D_CHEST_FWD.set(D_CHEST.elements[8]!, D_CHEST.elements[9]!, D_CHEST.elements[10]!).normalize();

  D_AIM_UP.set(D_HELD_R.elements[0]!, D_HELD_R.elements[1]!, D_HELD_R.elements[2]!).normalize();
  D_AIM_ALONG.set(D_HELD_R.elements[4]!, D_HELD_R.elements[5]!, D_HELD_R.elements[6]!).normalize();
  D_AIM_LEFT.set(D_HELD_R.elements[8]!, D_HELD_R.elements[9]!, D_HELD_R.elements[10]!).normalize();

  // Apply independent left-hand muzzle kick pitch around `D_AIM_LEFT`.
  if (kickLeft > 1e-4) {
    D_Q1.setFromAxisAngle(D_AIM_LEFT, -kickLeft * 0.22);
    D_AIM_ALONG.applyQuaternion(D_Q1).normalize();
    D_AIM_UP.applyQuaternion(D_Q1).normalize();
  }

  // Place left wrist beside the right gun's aim line, spaced cleanly across the shoulders.
  D_WRIST_R_POS.set(D_HELD_R.elements[12]!, D_HELD_R.elements[13]!, D_HELD_R.elements[14]!)
    .addScaledVector(D_AIM_ALONG, -0.128)
    .addScaledVector(D_AIM_LEFT, -0.029);
  D_WRIST_L.copy(D_WRIST_R_POS)
    .addScaledVector(D_AIM_LEFT, 0.28)
    .addScaledVector(D_AIM_ALONG, -kickLeft * kickBack);
  // Clamp within left arm reach and safe floor clearance.
  D_TMP1.subVectors(D_WRIST_L, D_SHO_L);
  const maxReach = (ARM_L1 + ARM_L2) * 0.96;
  const dist = D_TMP1.length();
  if (dist > maxReach) D_WRIST_L.copy(D_SHO_L).addScaledVector(D_TMP1.divideScalar(dist), maxReach);
  if (D_WRIST_L.y < 0.14) D_WRIST_L.y = 0.14;

  // Solve 2-bone left arm IK.
  D_TMP1.subVectors(D_WRIST_L, D_SHO_L);
  const d = Math.min(Math.max(D_TMP1.length(), 0.08), ARM_L1 + ARM_L2 - 1e-4);
  D_TMP2.copy(D_TMP1).normalize();
  const xAlong = (d * d + ARM_L1 * ARM_L1 - ARM_L2 * ARM_L2) / (2 * d);
  const yOut = Math.sqrt(Math.max(0, ARM_L1 * ARM_L1 - xAlong * xAlong));
  D_POLE.copy(D_CHEST_LEFT).multiplyScalar(0.75).addScaledVector(D_CHEST_UP, -0.45).addScaledVector(D_CHEST_FWD, -0.35);
  D_POLE.addScaledVector(D_TMP2, -D_POLE.dot(D_TMP2));
  if (D_POLE.lengthSq() < 1e-6) D_POLE.set(0, 1, 0).addScaledVector(D_TMP2, -D_TMP2.y);
  D_POLE.normalize();
  D_ELB_L.copy(D_SHO_L).addScaledVector(D_TMP2, xAlong).addScaledVector(D_POLE, yOut);
  if (D_ELB_L.y < 0.1) D_ELB_L.y = 0.1;

  // Upper arm & forearm rotations.
  D_TMP1.subVectors(D_ELB_L, D_SHO_L).normalize();
  D_Q1.setFromUnitVectors(REST_UPPER_L, D_TMP1);
  D_M1.makeRotationFromQuaternion(D_Q1);
  writeBoneFromJoint(bones, BONE_ARM_L, SHO_L, D_SHO_L, D_M1);

  D_TMP2.subVectors(D_WRIST_L, D_ELB_L).normalize();
  D_Q2.setFromUnitVectors(REST_LOWER_L, D_TMP2);
  D_M1.makeRotationFromQuaternion(D_Q2);
  writeBoneFromJoint(bones, BONE_FORE_L, ELB_L, D_ELB_L, D_M1);

  // Left hand grip rotation: fingers along `D_AIM_ALONG`, palm facing right (`-D_AIM_LEFT`).
  const palmTarget = D_TMP1.copy(D_AIM_LEFT).negate();
  const xTarget = D_TMP2.crossVectors(D_AIM_ALONG, palmTarget).normalize();
  const zTarget = D_TMP3.crossVectors(xTarget, D_AIM_ALONG).normalize();
  D_M1.makeBasis(xTarget, D_AIM_ALONG, zTarget);

  const rx = new THREE.Vector3().crossVectors(FINGERS_L_REST, PALM_L_REST).normalize();
  const rz = new THREE.Vector3().crossVectors(rx, FINGERS_L_REST).normalize();
  D_M2.makeBasis(rx, FINGERS_L_REST, rz).transpose();
  D_M1.multiply(D_M2);
  writeBoneFromJoint(bones, BONE_HAND_L, WRI_L, D_WRIST_L, D_M1);

  // Carried `heldL` matrix matching `pose.ts` `carried()`.
  D_M2.makeBasis(xTarget, D_AIM_ALONG, zTarget);
  D_TMP1.copy(D_WRIST_L).addScaledVector(D_AIM_ALONG, 0.128).addScaledVector(palmTarget, 0.029);
  D_M2.setPosition(D_TMP1);
  bones.set(D_M2.elements, BONE_HELD_L);
}

/** Dual-wield low-ready sprint carry for twin Lamplighters, counter-pumping with the campaign run cadence. */
function dualSprintCarry(stride: number): Record<1 | -1, HandPlace> {
  const drop = along(RUN_DROP, stride * 2, true) - 0.063;
  const pumpR = (along(RUN_ARM.forward, stride + 0.5, true) + 26.5) / 33.5;
  const pumpL = (along(RUN_ARM.forward, stride, true) + 26.5) / 33.5;
  return {
    [-1]: {
      at: [-0.24, 1.09 - drop * 0.45 + pumpR * 0.03, 0.22 + pumpR * 0.07],
      fingers: [0.14, -0.38 + pumpR * 0.1, 0.91],
      palm: [0.95, 0.16, -0.24],
      weight: 1,
    },
    1: {
      at: [0.24, 1.09 - drop * 0.45 + pumpL * 0.03, 0.22 + pumpL * 0.07],
      fingers: [-0.14, -0.38 + pumpL * 0.1, 0.91],
      palm: [-0.95, 0.16, -0.24],
      weight: 1,
    },
  };
}

export function createBearing(puppet: Puppet, dive: GunmanOverlay = createDive()): Bearing {
  const { bones, legs } = puppet;
  let currentWeapon: WeaponName = "lamplighter";
  let currentAct: WeaponAct = "idle";
  let actTime = 0;
  let before: Moment["before"] = undefined;
  let pacedSeconds: number | null = null;

  let leftAct: WeaponAct = "idle";
  let leftActTime = 0;
  let leftBefore: Moment["before"] = undefined;
  let leftPacedSeconds: number | null = null;

  let wasReloading = false;

  let hips = 0;
  /** How far the gun is tipped for loading, and the speed at which his ordinary legs go. */
  let [loading, gait] = [0, 0];
  const step = createDodgeStep();
  const sprintGait = createSprintGait();
  let stepping = false;
  const actor = createActor();
  const footing = createFooting();
  /** Seconds in the air, how far the feet are there, which foot goes first, and how fast he last came down. */
  let [aired, flies, lead, sinks]: [number, number, 0 | 1, number] = [0, 0, 0, 0];
  /** How much his thighs lift the front of the coat; a dodge and a dive have their own way with it. */
  let rides = 1;
  /** Where he was last drawn, and the share of his speed that he gets on by. */
  let stood = { x: 0, z: 0 };
  let frees = 1;
  /** His feet when his knees gave. */
  let fellFrom: FootGoal[] | null = null;
  let [landed, dodged]: [boolean, number] = [false, 0];
  /** How far his hand is up for a card, and which one it was last. */
  let [raised, drawn, card]: [number, number, Spell] = [0, 0, "sight"];
  const throwing = new Spring(3.6, 0.62);
  const grip = new THREE.Matrix4();
  const gripL = new THREE.Matrix4();
  const end = new THREE.Vector3();
  const endLeft = new THREE.Vector3();

  const startAct = (next: WeaponAct, duration?: number): void => {
    before = { act: currentAct, t: actTime };
    currentAct = next;
    actTime = 0;
    pacedSeconds = next === "reload" && duration && duration > 0 ? duration : null;
    if (next === "reload" && pacedSeconds !== null) wasReloading = true;
  };

  const startActLeft = (next: WeaponAct, duration?: number): void => {
    leftBefore = { act: leftAct, t: leftActTime };
    leftAct = next;
    leftActTime = 0;
    leftPacedSeconds = next === "reload" && duration && duration > 0 ? duration : null;
  };

  const setWeapon = (name: WeaponName): void => {
    if (name === currentWeapon) return;
    currentWeapon = name;
    currentAct = "idle";
    actTime = 0;
    before = undefined;
    pacedSeconds = null;
    leftAct = "idle";
    leftActTime = 0;
    leftBefore = undefined;
    leftPacedSeconds = null;
    wasReloading = false;
  };

  return {
    act: startAct,
    actLeft: startActLeft,
    struck: actor.struck,
    muzzle: () => [end.x, end.y, end.z],
    muzzleLeft: () => [endLeft.x, endLeft.y, endLeft.z],
    palm: () => [PALM.x, PALM.y, PALM.z],
    chest: () => bones.subarray(BONE_CHEST, BONE_CHEST + 16),
    get landed() {
      return landed;
    },
    show(hero, { x, z }, kick, time, dt, midnight = null, upgrades = null) {
      const stare = typeof midnight === "number" ? stareAt(midnight, { x, z }, hero.yaw, time) : midnight;
      const yaw = stare ? hero.yaw + stare.turn : hero.yaw;
      if (stare) [x, z] = [x + Math.sin(yaw) * stare.ahead, z + Math.cos(yaw) * stare.ahead];
      // He lowers the one he has, and comes up again with the other.
      if (hero.drawing < SWITCH * 0.5) setWeapon(hero.weapon);
      const down = Math.sin(Math.PI * Math.min(1, hero.drawing / SWITCH)) ** 1.5;
      const spec = WEAPONS[currentWeapon];
      const creature = CREATURES[currentWeapon]!;
      const owned = upgrades?.owned;
      const isUpgraded = Boolean(owned?.has(currentWeapon));
      const dualWield = currentWeapon === "lamplighter" && isUpgraded;
      const kickLeft = dualWield ? Math.max(0, upgrades?.kickLeft ?? 0) : 0;

      // Against a wall his legs do no more than he gets on.
      const means = Math.hypot(hero.vx, hero.vz);
      if (dt > 0) {
        const gets = Math.hypot(x - stood.x, z - stood.z) / dt;
        frees = ease(frees, means < 0.5 || gets > means * 0.7 ? 1 : gets / means, 0.05, dt);
        stood = { x, z };
      }
      const speed = Math.max(means * frees, stare ? stare.treads : 0);
      const way = speed > 0.3 && !stare ? turnTo(hero.yaw, Math.atan2(hero.vx, hero.vz)) : 0;
      const diving = Boolean(hero.diving || dive.active);
      const dodging = hero.dodging !== null && !hero.diving;
      // The step begins from the pose he was last drawn in.
      if (dodging && !stepping) step.begin(bones, hero.step, hero.dx, hero.dz);
      stepping = dodging;
      // While he dodges or dives he faces the aim, and his ordinary legs come to a stand beneath the step.
      const { turn, back } = dodging || diving ? { turn: 0, back: false } : hipsFor(way);
      gait = step.active ? ease(gait, dodging ? 0 : speed, 0.035, dt) : speed;
      const sprint = sprintGait.update({
        sprinting: hero.sprinting,
        speed: step.active ? gait : speed,
        back,
        dodging,
        aiming: hero.aiming,
        firing: hero.cool > 0 || kick > 0.25 || kickLeft > 0.25,
        reloading: hero.reloading > 0,
        casting: hero.casting !== null,
        diving,
        staring: stare !== null,
        dt,
      });
      // Prototype: `?sprint=hy` in the address swaps in the generated sprint as he reaches sprinting speed.
      const drives = sprint.blend * smoothstep(HERO.run, HERO.sprint - 0.3, speed);
      blendSprint(drives);
      const hy = HY ? drives : 0;

      const { leap, on: floor, vy = 0 } = hero as Leaper;
      const dead = hero.health <= 0;
      const flying = !diving && !dead && (Boolean(leap) || (floor === null && aired > 0.09));
      if (leap || floor === null) {
        if (aired === 0) lead = sprint.stride < 0.5 ? 1 : 0;
        [aired, sinks] = [aired + dt, Math.min(sinks, vy)];
      } else {
        if (aired > 0.12 && !diving) actor.landed(Math.max(0.3, Math.min(1, -sinks / 9)));
        [aired, sinks] = [0, 0];
      }
      flies = ease(flies, flying ? 1 : 0, flying ? 0.045 : 0.035, dt);

      const stands = speed < 0.35 && !sprint.halt && !sprint.launch && !diving && !dodging && !step.active && !stare && !flying && !dead;
      const faces = footing.turn(bones, { x, z }, yaw, hips, stands, dt);
      if (faces === null) hips += (turn - hips) * (1 - Math.exp((-0.693147 * dt) / (dodging || diving ? 0.035 : 0.06)));
      else hips = turnTo(yaw, faces);

      // The left foot lands at 0 and the right one at 0.5; in a dodge the reaching foot is the one to hear.
      landed = sprint.landed || footing.landed;
      const lands = STEPS.reach[hero.step];
      if (dodging && dodged < lands && hero.dodging! >= lands) landed = true;
      dodged = dodging ? hero.dodging! : 0;
      if (hero.casting) card = hero.casting.spell;
      raised = Math.max(0, throwing.step(hero.casting && hero.casting.t > 0.07 && hero.casting.t < SPELLS.hand - 0.1 ? 1 : 0, dt));
      drawn = ease(drawn, hero.casting && hero.casting.t <= 0.07 ? 1 : 0, 0.025, dt);
      loading = ease(loading, hero.reloading > 0.12 ? 1 : 0, 0.07, dt);

      const acting = actor.update(hero, {
        yaw, time, dt, kick, kickLeft, sprint: sprint.blend, stride: sprint.stride, reload: currentAct === "reload" ? actTime : null, loading,
        still: stands ? 1 : 0, weight: stare || diving || step.active ? 0 : 1, heavy: currentWeapon,
      });
      const { calm, sight, fallen } = acting;

      const pitch = hero.pitch - kick * 0.12;
      const [up, on] = [-Math.sin(pitch), Math.cos(pitch)];
      const reach = (from: V3, far: number): V3 => [from[0], from[1] + up * far, from[2] + on * far];
      const near = spec.reach - kick * spec.kickBack;

      let aim: Record<1 | -1, HandPlace>;
      if (dualWield) {
        // Symmetric two-gun gunslinger stance with independent left & right recoil kickback and slight toe-in.
        const pitchR = hero.pitch - kick * 0.14;
        const [upR, onR] = [-Math.sin(pitchR), Math.cos(pitchR)];
        const pitchL = hero.pitch - kickLeft * 0.14;
        const [upL, onL] = [-Math.sin(pitchL), Math.cos(pitchL)];
        const nearR = spec.reach - kick * spec.kickBack;
        const nearL = spec.reach - kickLeft * spec.kickBack;
        const rightAt: V3 = [-0.145, 1.4 + upR * nearR, 0.04 + onR * nearR];
        const leftAt: V3 = [0.145, 1.4 + upL * nearL, 0.04 + onL * nearL];
        aim = {
          [-1]: { at: rightAt, fingers: [0.035, upR, onR], palm: [1, 0, 0] },
          1: { at: leftAt, fingers: [-0.035, upL, onL], palm: [-1, 0, 0] },
        };
      } else {
        const rightAt = reach([spec.rightBase[0] + 0.02 * sight, spec.rightBase[1] + 0.05 * sight, spec.rightBase[2]], near);
        let leftAim: HandPlace;
        if (spec.support) {
          const [supUp, supAlong, supLeft] = spec.support;
          // `heldR` sits 0.128 m along fingers and 0.029 m along palm from the right wrist; +x is gun up, +y is gun along, +z is gun left.
          const sx = rightAt[0] + 0.029 + supLeft;
          const sy = rightAt[1] + (0.128 + supAlong) * up + supUp * on;
          const sz = rightAt[2] + (0.128 + supAlong) * on - supUp * up;
          const fingersL: V3 = [-0.62, up * 0.78, on * 0.78];
          const palmL: V3 = [-0.25, on * 0.94, -up * 0.94];
          leftAim = {
            at: [sx - fingersL[0] * 0.095 - palmL[0] * 0.024, sy - fingersL[1] * 0.095 - palmL[1] * 0.024, sz - fingersL[2] * 0.095 - palmL[2] * 0.024],
            fingers: fingersL,
            palm: palmL,
          };
        } else {
          leftAim = { at: reach([0.045 + 0.02 * sight, 1.375 + 0.05 * sight, 0.03], near - 0.01), fingers: [-0.45, up * 0.9, on * 0.9], palm: [-0.9, -0.1, -0.42] };
        }
        aim = {
          [-1]: { at: rightAt, fingers: [0, up, on], palm: [1, 0, 0] },
          1: leftAim,
        };
      }

      const loaded = currentAct === "reload" ? actTime : 9;
      const load = dualWield ? reloadingTwo(loaded) : reloading(currentWeapon, loaded, spec.support);
      const carry = dualWield ? dualSprintCarry(sprint.stride) : sprintCarry(currentWeapon, sprint.stride, spec.support);
      const goes = Math.min(1, speed / 3);
      const low = spec.support ? sprintCarry(currentWeapon, sprint.stride, spec.support) : carriedLow(sprint.stride, goes);
      if (dualWield) low[1] = mirrored(low[-1]);
      const lets = fallen === null ? 0 : smoothstep(0.08, 0.5, fallen);
      const gives = fallen === null ? 0 : smoothstep(FALL.gives, FALL.knees, fallen) ** 1.4;
      const lies = fallen === null ? 0 : smoothstep(FALL.tips, FALL.lies, fallen);
      const placed = (side: 1 | -1): HandPlace => {
        // The gun lags behind the aim, and both hands with it; what else he does with them only rides along.
        let now = swung(aim[side], acting.gun, acting.shift);
        const rides = (one: HandPlace, share = 0.4): HandPlace => swung(one, [acting.gun[0] * share, acting.gun[1] * share, acting.gun[2] * share], acting.shift);
        now = between(now, rides(low[side]), calm * (1 - drawn));
        if (side === 1 && !spec.support && !dualWield) now = between(between(now, BRIM, acting.hat), RIBS, acting.ribs);
        now = between(now, side === 1 && !dualWield ? PARTS : side === 1 ? mirrored(STOWED) : STOWED, down);
        now = between(now, rides(load[side], 0.5), loading);
        if (side === 1) now = between(between(now, DRAWN, drawn * (1 - raised)), rides(CARD[card], 0.5), raised);
        // Blend into tactical low-ready sprint carry (keeping reload/card/stare priority).
        if (sprint.blend > 0) now = between(now, carry[side], sprint.blend * (1 - loading) * (side === 1 ? 1 - Math.min(1, raised) : 1));
        if (lets > 0) {
          const one = between(between(now, LIMP[side], lets), LIES[side], lies);
          // They go down with him.
          now = { ...one, at: [one.at[0], one.at[1] - 0.425 * gives, one.at[2] + 0.3 * gives] };
        }
        if (!stare || stare.off === 0) return now;
        return between(now, side === 1 ? between(HANGS, stare.holds ?? HOLDS, stare.hat) : LOWERED, stare.off);
      };

      // In a dodge to the side the coat trails less, or his legs would come through it.
      const sideways = dodging && hero.step !== "back" ? 0.35 : 1;
      // During sprint, let the torso turn mostly with the running hips and preserve the campaign run's forward lean.
      const counterTwist = diving ? 0 : -hips * (1 - sprint.blend * 0.7);
      const maxKick = Math.max(kick, kickLeft);
      const runBow = -maxKick * 0.02 - (back ? 0.12 : 0.04 * (1 - sprint.blend)) + 0.29 * sprint.blend + (stare ? stare.bow : 0)
        // The running pose already leans 11.5 degrees of its own, and 0.29 rad more in a sprint.
        + hy * (((HY?.lean ?? 11.5) - 11.5) * (Math.PI / 180) - 0.29);
      const { body } = acting;
      const slump = gives * (1 - lies);
      const acts: Body = {
        ...body,
        at: [body.at[0], body.at[1] - footing.lift - 0.425 * gives - 0.04 * flies + (fallen === null ? 0 : 0.03 * Math.sin(Math.PI * Math.min(1, Math.max(0, (fallen - FALL.knees) / 0.16)))), body.at[2] + 0.3 * gives],
        chest: [body.chest[0] + 0.3 * slump + 0.14 * flies, body.chest[1] + 0.12 * lies, body.chest[2] + (fallen === null ? 0 : 0.07 * Math.sin(fallen * 5) * slump)],
        head: [body.head[0] + 0.55 * slump - 0.25 * lies, body.head[1] + 1.05 * lies, body.head[2] + 0.12 * slump],
      };
      const before_ = fallen !== null && !fellFrom ? bones.slice() : bones;
      puppet.show(
        { x, y: 0, z, heading: yaw + hips, scale: 1 },
        {
          time,
          speed: step.active ? Math.min(gait, 5.2) : sprint.poseSpeed,
          stride: sprint.stride,
          surge: sprint.surge,
          ...(sprint.launch && { launch: sprint.launch }),
          ...(sprint.halt && { halt: sprint.halt }),
          rest: "act",
          hands: { 1: placed(1), [-1]: placed(-1) },
          look: { yaw: stare ? stare.look.yaw : -hips * sprint.blend * 0.55, nod: hero.pitch * 0.55 * (1 - sprint.blend * 0.4) + loading * 0.3 + (stare ? stare.look.nod : 0) },
          talking: 0,
          bow: runBow * (1 - gives),
          body: acts,
        },
        { ...acting.face, ...(fallen !== null && fallen > FALL.knees && { blink: 1, mouth: 0.4 }), ease: 0 },
        stare ? stare.drag : { x: acting.drag.x * sideways, z: acting.drag.z * sideways },
      );
      // The tables are everybody's: whoever is posed next runs as he always did.
      blendSprint(0);
      // The pose knows nothing of a waist that turns, nor of a hand that is closed while he stands.
      if (counterTwist !== 0) twist(bones, x, z, counterTwist);
      const heading = yaw + hips;
      if (diving || stare || dead || step.active || flying) footing.rest();
      else footing.apply(bones, legs, heading, dt);
      if (flies > 0.002 && !dead) {
        const air = airborne(leap ? leap.t / leap.lasts : null, lead, { x, z }, heading);
        setLegs(bones, legs, feetOf(bones).map((one, i) => ({ at: one.at.lerp(air[i]!.at, flies), turn: one.turn.slerp(air[i]!.turn, flies) })), heading);
      }
      if (fallen === null) fellFrom = null;
      else {
        fellFrom ??= feetOf(before_);
        // On his knees his toes stay behind him; then he goes over them, a little to the side of the gun.
        const toes = ([0.13, -0.13] as const).map((out): FootGoal => ({
          at: new THREE.Vector3(x + Math.cos(heading) * out - Math.sin(heading) * 0.09, 0.13, z - Math.sin(heading) * out - Math.cos(heading) * 0.09),
          turn: footTurn(heading, -1.35),
        }));
        const goals = fellFrom.map(({ at: from, turn: was }, i) => ({ at: from.clone().lerp(toes[i]!.at, gives), turn: was.clone().slerp(toes[i]!.turn, gives) }));
        const tips = Math.min(1, Math.max(0, (fallen - FALL.tips) / (FALL.lies - FALL.tips)));
        const over = 1.44 * tips ** 2.3 - 0.05 * Math.sin(Math.PI * Math.min(1, Math.max(0, (fallen - FALL.lies) / 0.2)));
        const falls = new THREE.Vector3(Math.sin(heading - 0.3 * tips), 0, Math.cos(heading - 0.3 * tips));
        const knees = new THREE.Vector3(x + Math.sin(heading) * 0.31, 0.07, z + Math.cos(heading) * 0.31);
        carryBody(bones, new THREE.Matrix4().makeTranslation(knees).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3().crossVectors(UP, falls).normalize(), over)).multiply(new THREE.Matrix4().makeTranslation(knees.clone().negate())));
        setLegs(bones, legs, goals, heading, falls.clone().multiplyScalar(1 - 0.9 * tips).addScaledVector(UP, -0.9 * gives));
      }
      step.apply(bones, legs, { x, z, yaw: hero.yaw }, dt);
      if (hero.diving || dive.active) {
        dive.apply(bones, legs, hero, { x, z }, dt, {
          support: spec.support,
          reach: spec.reach,
          kickBack: spec.kickBack,
          kick,
          down,
          drag: puppet.drag,
        });
        if (dualWield) applyDualDiveLeftArm(bones, kickLeft, spec.kickBack);
        if (dive.landed) landed = true;
      }
      if (stare && stare.shies !== null) giveWay(bones, legs, yaw, stare.ahead, stare.shies);
      rides = ease(rides, dodging || diving || dead || stare ? 0 : 1, 0.04, dt);

      // Sync weapon act state from hero reload (rising edge) and advance animation time smoothly.
      if (hero.reloading > 0) {
        if (!wasReloading) {
          const reloadDur = Math.max(hero.reloading, 0.1);
          if (currentAct !== "reload") startAct("reload", reloadDur);
          if (dualWield && leftAct !== "reload") startActLeft("reload", reloadDur);
        }
        wasReloading = true;
      } else {
        wasReloading = false;
      }

      const advanceAct = (
        actName: WeaponAct,
        t: number,
        prev: Moment["before"],
        paced: number | null,
      ): { act: WeaponAct; t: number; before: Moment["before"]; paced: number | null } => {
        const info = creature.acts[actName] ?? creature.acts.idle!;
        const rate = actName === "reload" && paced ? info.seconds / paced : 1;
        let nextT = t + dt * rate;
        let nextAct = actName;
        let nextBefore = prev;
        let nextPaced = paced;
        if (info.loops) {
          if (info.seconds > 0) nextT %= info.seconds;
        } else if (actName === "reload" && paced !== null && hero.reloading > 0) {
          nextT = Math.min(nextT, info.seconds);
        } else if (nextT >= info.seconds) {
          nextBefore = { act: actName, t: info.seconds };
          nextAct = "idle";
          nextT = 0;
          nextPaced = null;
        }
        if (nextAct === "idle" && nextBefore && nextT >= BLEND) nextBefore = undefined;
        return { act: nextAct, t: nextT, before: nextBefore, paced: nextPaced };
      };

      const rightState = advanceAct(currentAct, actTime, before, pacedSeconds);
      currentAct = rightState.act;
      actTime = rightState.t;
      before = rightState.before;
      pacedSeconds = rightState.paced;

      const leftState = advanceAct(leftAct, leftActTime, leftBefore, leftPacedSeconds);
      leftAct = leftState.act;
      leftActTime = leftState.t;
      leftBefore = leftState.before;
      leftPacedSeconds = leftState.paced;

      gripL.fromArray(bones, BONE_HELD_L);
      PALM.setFromMatrixPosition(gripL);
      grip.fromArray(bones, BONE_HELD_R);
      if (dualWield) gripL.multiply(LEFT_GRIP_LOCAL);

      const rightMoment: Moment = {
        act: currentAct,
        t: actTime,
        ...(before && { before }),
        time,
        seed: 1,
        way: 0,
        speed: { ahead: 0, left: 0 },
        ...(upgrades?.flash !== undefined && { flash: upgrades.flash }),
      };
      const leftMoment: Moment = {
        act: leftAct,
        t: leftActTime,
        ...(leftBefore && { before: leftBefore }),
        time,
        seed: 2,
        way: 0,
        speed: { ahead: 0, left: 0 },
        ...(upgrades?.flash !== undefined && { flash: upgrades.flash }),
      };

      const [mx, my, mz] = spec.muzzle;
      end.set(mx, my, mz).applyMatrix4(grip);
      if (dualWield) endLeft.set(mx, my, mz).applyMatrix4(gripL);
      else endLeft.copy(end);
      return {
        weapon: currentWeapon, upgraded: isUpgraded, coat: coatLift(legs, heading, rides),
        held: [{ grip, moment: rightMoment }, ...(dualWield && raised < 0.7 ? [{ grip: gripL, moment: leftMoment }] : [])],
      };
    },
  };
}
