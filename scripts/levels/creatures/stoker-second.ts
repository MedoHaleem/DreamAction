import { type Bone, type Creature, type Part } from "../../arena/creatures/rig";
import { finished } from "./finish";
import { glowUncoupled, poseUncoupled, UNCOUPLED_ACTS } from "./stoker-second-acts";
import { ARMS_BONES, buildArms } from "./stoker-second-arms";
import { BACK_BONES, buildBack } from "./stoker-second-back";
import { buildHead, HEAD_BONES } from "./stoker-second-head";
import { JOINTS, type PartName, standalonePart, UNCOUPLED_FINISH } from "./stoker-second-kit";
import { buildLegs, LEGS_BONES } from "./stoker-second-legs";
import { buildTorso, TORSO_BONES } from "./stoker-second-torso";
import { buildWeapons, WEAPONS_BONES } from "./stoker-second-weapons";

/**
 * Form 2 of The Stoker ("The Uncoupled Engine"): 4.1 m locomotive piston-revenant.
 * Assembles the six independently reviewed parts onto one unified 33-bone skeleton.
 */

export const STOKER_SECOND_BONES: readonly Bone[] = [
  { name: "u_root", at: JOINTS.root },
  ...TORSO_BONES,
  ...HEAD_BONES,
  ...BACK_BONES,
  ...ARMS_BONES,
  ...LEGS_BONES,
  ...WEAPONS_BONES,
];

const BODY_BONES: readonly Bone[] = [
  { name: "u_root", at: JOINTS.root },
  ...TORSO_BONES,
  ...HEAD_BONES,
  ...BACK_BONES,
  ...ARMS_BONES,
  ...LEGS_BONES,
];

export const buildUncoupledParts = (): Part[] => {
  const list: Part[] = [];
  buildTorso(list);
  buildHead(list);
  buildBack(list);
  buildArms(list);
  buildLegs(list);
  buildWeapons(list);
  return list;
};

export { glowUncoupled, poseUncoupled, UNCOUPLED_ACTS } from "./stoker-second-acts";

export const uncoupledCreature: Creature = finished({
  name: "stoker-second",
  height: 4.1,
  shadow: 1.45,
  bones: STOKER_SECOND_BONES,
  parts: buildUncoupledParts,
  acts: { rest: { seconds: 1, loops: true }, idle: { seconds: 4, loops: true }, ...UNCOUPLED_ACTS },
  pose: (rig, act, t, moment) => poseUncoupled(rig, act === "idle" ? "uncoupled-idle" : act, t, moment),
  glow: (act, t, moment) => glowUncoupled(act === "idle" ? "uncoupled-idle" : act, t, moment),
}, UNCOUPLED_FINISH);

export const uncoupledBodyOnly: Creature = finished({
  name: "stoker-second-body",
  height: 4.1,
  shadow: 1.4,
  bones: BODY_BONES,
  parts() {
    const list: Part[] = [];
    buildTorso(list);
    buildHead(list);
    buildBack(list);
    buildArms(list);
    buildLegs(list);
    return list;
  },
  acts: { rest: { seconds: 1, loops: true }, idle: { seconds: 4, loops: true } },
  pose: () => {},
  glow: (act, t, moment) => glowUncoupled(act === "idle" ? "uncoupled-idle" : act, t, moment),
}, UNCOUPLED_FINISH);

export const PREVIEW_TARGETS: Readonly<Record<PartName | "stoker-second" | "stoker-second-body", () => Creature>> = {
  head: () => standalonePart("stoker-second-head", HEAD_BONES, buildHead),
  torso: () => standalonePart("stoker-second-torso", TORSO_BONES, buildTorso),
  back: () => standalonePart("stoker-second-back", BACK_BONES, buildBack),
  arms: () => standalonePart("stoker-second-arms", ARMS_BONES, buildArms),
  legs: () => standalonePart("stoker-second-legs", LEGS_BONES, buildLegs),
  weapons: () => standalonePart("stoker-second-weapons", WEAPONS_BONES, buildWeapons),
  "stoker-second-body": () => uncoupledBodyOnly,
  "stoker-second": () => uncoupledCreature,
};
