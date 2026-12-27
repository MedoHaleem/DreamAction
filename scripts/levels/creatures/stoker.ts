import type { BossOwn } from "../../../src/levels/boss";
import type { Foe } from "../../../src/levels/world";
import type { Creature, Rig } from "../../arena/creatures/rig";
import { ACTS, glow, pose } from "./stoker-acts";
import { BONES, COALS, J, stokerParts } from "./stoker-body";
import { glowUncoupled, poseUncoupled, STOKER_SECOND_BONES, UNCOUPLED_ACTS, uncoupledCreature } from "./stoker-second";
import { UNCOUPLED_CORE_AT } from "./stoker-second-acts";

export { effects } from "./stoker-effects";

const FORM2_ACT_SET = new Set(Object.keys(UNCOUPLED_ACTS));
const isForm2Act = (act: string, own: unknown): boolean => FORM2_ACT_SET.has(act) || (own === 1 && act !== "breaks" && act !== "rise");

function hideForm1(rig: Rig, to: readonly [number, number, number]): void {
  rig.size("hips", 1e-4).move("hips", to[0] - J.hips[0], to[1] - J.hips[1], to[2] - J.hips[2]);
  COALS.forEach((at, i) => {
    rig.size(`coal${i}`, 1e-4).move(`coal${i}`, to[0] - at[0], to[1] - at[1], to[2] - at[2]);
  });
}

function hideForm2(rig: Rig, to: readonly [number, number, number]): void {
  rig.size("u_root", 1e-4).move("u_root", to[0], to[1], to[2]);
}

/** Exposes active form (`0` Form 1 Boiler, `1` Form 2 Uncoupled Engine) to `pose` / `glow`. */
export const tells = (foe: Foe): number => (foe.own as BossOwn).form;
/** Form 2 vaults high during `pistonVault`, so the camera makes room overhead. */
export const leaps = true;

/** The Stoker (Form 1) and The Uncoupled Engine (Form 2): one dual-form actor seamlessly sharing both rigs. */
export const creature: Creature = {
  name: "stoker",
  height: 4.1,
  shadow: 1.4,
  bones: [...BONES, ...STOKER_SECOND_BONES],
  parts: () => [...stokerParts(), ...uncoupledCreature.parts()],
  acts: Object.fromEntries([
    ...Object.entries(ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }]),
    ...Object.entries(UNCOUPLED_ACTS).map(([name, { seconds, loops }]) => [name, { seconds, loops }]),
  ]),
  blend: (act, before) => (act === "shows" || act === "uncoupled-wakes" || before === "breaks" ? 0 : 0.12),
  pose(rig, act, t, moment) {
    if (isForm2Act(act, moment.own)) {
      const form2Act = act === "idle" ? "uncoupled-idle" : act === "walk" ? "uncoupled-walk" : act === "stagger" ? "uncoupled-stagger" : act === "death" ? "uncoupled-death" : act;
      poseUncoupled(rig, form2Act, t, moment);
      hideForm1(rig, rig.point("u_core", UNCOUPLED_CORE_AT));
      return;
    }
    pose(rig, act, t, moment);
    hideForm2(rig, rig.point("belly", [0, 1.5, 0.35]));
  },
  glow(act, t, moment) {
    if (isForm2Act(act, moment.own)) {
      const form2Act = act === "idle" ? "uncoupled-idle" : act === "walk" ? "uncoupled-walk" : act === "stagger" ? "uncoupled-stagger" : act === "death" ? "uncoupled-death" : act;
      return glowUncoupled(form2Act, t, moment);
    }
    return glow(act, t, moment);
  },
  // From the top down.
  burns: [4.1, 0],
};

/** What a shot does not meet as a body: Form 1 appendages/coals/valves and Form 2 arms/weapons/wings/governor orbs. */
export const loose = /arm|fore|hand|shovel|cyl|rod|coal|door|heat|box|plate|valve|flame|gleam|^u_(shoulder|elbow|wrist|hand|halberd|flail|wing)|^piece-governor/;
