import { type Bone, type Creature, type Part } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { glowNightwatch, NIGHTWATCH_ACTS, NIGHTWATCH_LOOSE, poseNightwatch } from "./nightwatch-anim";
import { ARMS_BONES, buildArms } from "./nightwatch-arms";
import { buildCanopy, CANOPY_BONES } from "./nightwatch-canopy";
import { buildHead, HEAD_BONES } from "./nightwatch-head";
import { JOINTS, NIGHTWATCH_FINISH, type PartName, standalonePart } from "./nightwatch-kit";
import { buildLegs, LEGS_BONES } from "./nightwatch-legs";
import { buildTorso, TORSO_BONES } from "./nightwatch-torso";
import { buildWeapons, WEAPONS_BONES } from "./nightwatch-weapons";

/**
 * Stage 3 of Level 9's final boss ("The Night Watch" / "The Sleepless Keeper").
 * Assembles the six independently reviewed parts onto one unified 36-bone skeleton
 * and binds the full procedural locomotion, lifecycle, and 6-attack animation suite.
 */

export const NIGHTWATCH_BONES: readonly Bone[] = [
  { name: "root", at: JOINTS.root },
  ...TORSO_BONES,
  ...HEAD_BONES,
  ...CANOPY_BONES,
  ...ARMS_BONES,
  ...LEGS_BONES,
  ...WEAPONS_BONES,
];

const BODY_BONES: readonly Bone[] = [
  { name: "root", at: JOINTS.root },
  ...TORSO_BONES,
  ...HEAD_BONES,
  ...CANOPY_BONES,
  ...ARMS_BONES,
  ...LEGS_BONES,
];

export const loose = NIGHTWATCH_LOOSE;

/** Full assembled Stage 3 boss WITH chained iron bedframes, hovering ember shutters, and all 12 acts. */
export const creature: Creature = finished({
  name: "nightwatch",
  height: 5.8,
  shadow: 1.85,
  bones: NIGHTWATCH_BONES,
  parts() {
    const list: Part[] = [];
    buildTorso(list);
    buildHead(list);
    buildCanopy(list);
    buildArms(list);
    buildLegs(list);
    buildWeapons(list);
    return list;
  },
  acts: NIGHTWATCH_ACTS,
  pose: poseNightwatch,
  glow: glowNightwatch,
  blend: (act, before) => (act === "rest" || before === "rest" ? 0 : act === "stagger" || act === "death" ? 0.24 : 0.12),
}, NIGHTWATCH_FINISH);

/** Clean body-only assembly (without floating shutters/chained bedframes) for 1:1 orthographic compare-views.py. */
export const bodyOnly: Creature = finished({
  name: "nightwatch-body",
  height: 5.8,
  shadow: 1.65,
  bones: BODY_BONES,
  parts() {
    const list: Part[] = [];
    buildTorso(list);
    buildHead(list);
    buildCanopy(list);
    buildArms(list);
    buildLegs(list);
    return list;
  },
  acts: NIGHTWATCH_ACTS,
  pose: poseNightwatch,
  glow: glowNightwatch,
  blend: (act, before) => (act === "rest" || before === "rest" ? 0 : act === "stagger" || act === "death" ? 0.24 : 0.12),
}, NIGHTWATCH_FINISH);

/** Standalone preview targets so each part can be independently photographed and reviewed. */
export const PREVIEW_TARGETS: Readonly<Record<PartName | "nightwatch" | "nightwatch-body", () => Creature>> = {
  head: () => standalonePart("nightwatch-head", HEAD_BONES, buildHead),
  torso: () => standalonePart("nightwatch-torso", TORSO_BONES, buildTorso),
  canopy: () => standalonePart("nightwatch-canopy", CANOPY_BONES, buildCanopy),
  arms: () => standalonePart("nightwatch-arms", ARMS_BONES, buildArms),
  legs: () => standalonePart("nightwatch-legs", LEGS_BONES, buildLegs),
  weapons: () => standalonePart("nightwatch-weapons", WEAPONS_BONES, buildWeapons),
  "nightwatch-body": () => bodyOnly,
  nightwatch: () => creature,
};
