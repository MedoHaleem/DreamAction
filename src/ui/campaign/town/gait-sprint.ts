import { RUN_ARM, RUN_CONTACT, RUN_DROP, RUN_SWING, setRunContact } from "./gait";

/**
 * The banisher's sprint, on top of the filmed run in `gait.ts`: the same stride with the knee driven higher, longer in
 * the air and with bigger arms. What is added is set by eye; nothing here comes from a film or a generated take.
 */

export interface Sprint {
  contact: number;
  swing: { ahead: readonly number[]; up: readonly number[]; shin: readonly number[] };
  drop: readonly number[];
  arm: { forward: readonly number[]; bend: readonly number[] };
}

/** How far the front of the coat rides up with each thigh, left and right, in radians: what a thigh is forward of straight down beyond 25 degrees. */
export function coatLift(legs: Float32Array, heading: number, weight: number): [left: number, right: number] {
  const lift = (hip: number): number => {
    const [x, y, z] = [0, 1, 2].map((k) => legs[hip + 3 + k]! - legs[hip + k]!) as [number, number, number];
    const ahead = x * Math.sin(heading) + z * Math.cos(heading);
    return ahead > 0 ? weight * Math.max(0, Math.atan2(Math.hypot(x, z), -y) - (25 * Math.PI) / 180) : 0;
  };
  return [lift(0), lift(9)];
}

/** Something that puts the running tables `weight` of the way from the filmed run, 0, to another sprint, 1. Use one of them only. */
export function sprintTables(sprint: Sprint): (weight: number) => void {
  const tables = (
    [
      [RUN_SWING.ahead, sprint.swing.ahead], [RUN_SWING.up, sprint.swing.up], [RUN_SWING.shin, sprint.swing.shin],
      [RUN_DROP, sprint.drop], [RUN_ARM.forward, sprint.arm.forward], [RUN_ARM.bend, sprint.arm.bend],
    ] as const
  ).map(([live, to]) => ({ live, filmed: [...live], to: [...to] }));
  const contact = RUN_CONTACT;
  return (weight) => {
    const w = Math.max(0, Math.min(1, weight));
    for (const { live, filmed, to } of tables) for (let i = 0; i < live.length; i++) live[i] = filmed[i]! + (to[i]! - filmed[i]!) * w;
    setRunContact(contact + (sprint.contact - contact) * w);
  };
}

const plus = (filmed: readonly number[], more: readonly number[]): number[] => filmed.map((v, i) => v + more[i]!);

/** Read `gait.ts` before anything blends it. */
export const SPRINT: Sprint = {
  contact: 0.26,
  swing: {
    ahead: plus(RUN_SWING.ahead, [0, -0.01, -0.01, 0, 0.02, 0.05, 0.08, 0.1, 0.1, 0.07, 0.03, 0.01, 0]),
    up: plus(RUN_SWING.up, [0, 0, 0, 0.01, 0.02, 0.05, 0.09, 0.13, 0.15, 0.13, 0.08, 0.03, 0]),
    shin: plus(RUN_SWING.shin, [0, 0, 0, -2, -4, -6, -8, -8, -6, -2, 0, 0, 0]),
  },
  drop: plus(RUN_DROP, [0.006, 0.008, 0.01, 0.01, 0.008, 0.004, 0, -0.006, -0.01, -0.01, -0.006, 0]),
  arm: {
    forward: RUN_ARM.forward.map((v) => -26.5 + (v + 26.5) * 1.2),
    bend: plus(RUN_ARM.bend, [-4, -4, -3, -2, 0, 2, 3, 3, 2, 0, -4, -6, -6, -6, -5, -4]),
  },
};
