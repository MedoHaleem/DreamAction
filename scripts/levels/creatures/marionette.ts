import { Quaternion, Vector3 } from "three";
import { BAR, barAt, isLow, type Spool, SPOOLS } from "../../../src/levels/foes/marionette-bar";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { marionette } from "../../arena/creatures/marionette";
import { ACTS, cutAt, mix, MORE, postureAt, wakeAt } from "../../arena/creatures/marionette-acts";
import { C, limb, soften, turned, wood, WORLD } from "../../arena/creatures/marionette-forms";
import "../../arena/creatures/marionette-low";
import { type Cut, type Posture, take } from "../../arena/creatures/marionette-rig";
import { free, tornAt, wear, wornAt } from "../../arena/creatures/marionette-wear";
import { BLEND, type Bone, type Creature, type Moment, type Part, type Rig, smooth, through } from "../../arena/creatures/rig";

/**
 * The Marionette of its level: the arena's body, and low over it a wooden bar with a spool for each limb, which can be shot
 * off. When the bar comes down it lies on its back, and torn strings hang from it. Where the bar and its spools are, the
 * rules say (`barAt`); what the body does on all fours is in `marionette-low.ts`.
 */

const AT: Vec3 = [0, BAR.up, BAR.out];
const NAMES = Object.keys(SPOOLS) as Spool[];
/** Torn strings on the bar: where each one is tied, and which way it trails. */
const LASHES = [-1.3, 1.3, -0.3, 0.3] as const;
const LONG = 1.25;
const BONES: readonly Bone[] = [
  ...marionette.bones,
  { name: "bar", at: AT },
  ...NAMES.map((name): Bone => ({ name: `piece-${name}`, parent: "bar", at: [AT[0] + SPOOLS[name][0], AT[1], AT[2]] })),
  ...LASHES.flatMap((x, i): Bone[] => [{ name: `lash${i}`, at: [x, AT[1], AT[2]] }, { name: `lash${i}end`, parent: `lash${i}`, at: [x, AT[1] - LONG, AT[2]] }]),
];

function bar(): Part {
  const mesh = new PaintMesh();
  const [plain, iron] = [wood(7), { color: C.iron }];
  // A long beam, thick in the middle, with a short one across it for a hand to hold: worn oak, bound with iron.
  turned(mesh, AT, [1, 0, 0], [[-1.5, 0.05], [-1.46, 0.085], [-1.32, 0.06], [-0.8, 0.072], [-0.3, 0.085], [-0.2, 0.12], [0.2, 0.12], [0.3, 0.085], [0.8, 0.072], [1.32, 0.06], [1.46, 0.085], [1.5, 0.05]], plain, 8);
  turned(mesh, AT, [0, 0, 1], [[-0.62, 0.05], [-0.58, 0.085], [-0.4, 0.06], [0, 0.075], [0.3, 0.06], [0.42, 0.085], [0.46, 0.05]], plain, 8);
  for (const x of [-0.24, 0.24, -0.76, 0.76]) turned(mesh, [x, AT[1], AT[2]], [1, 0, 0], [[-0.03, 0.105], [0.03, 0.105]], iron, 8);
  return { bone: "bar", mesh: soften(mesh, 40) };
}
/** Two dark cheeks and between them a fat winding that glows: here he can shoot. */
function spool(name: Spool): Part {
  const mesh = new PaintMesh();
  const middle: Vec3 = [AT[0] + SPOOLS[name][0], AT[1], AT[2]];
  const [cheek, silk, dark] = [{ color: C.grain }, { color: hex("#ffb02e"), glow: 1.25 }, { color: hex("#e08a18"), glow: 0.95 }];
  for (const side of [-1, 1]) turned(mesh, [middle[0] + side * 0.17, middle[1], middle[2]], [1, 0, 0], [[-0.03, 0.2], [-0.015, 0.235], [0.015, 0.235], [0.03, 0.2]], cheek, 12);
  // Wound turn beside turn.
  const rows = Array.from({ length: 9 }, (_, i) => [-0.14 + i * 0.035, i % 2 ? 0.2 : 0.178] as const);
  turned(mesh, middle, [1, 0, 0], rows, (r) => (r % 2 ? dark : silk), 12, "none");
  return { bone: `piece-${name}`, mesh };
}
const lashes = (): Part[] => LASHES.map((x, i): Part => {
  const mesh = new PaintMesh();
  const steps = 8;
  limb(mesh, { ...WORLD, o: [x, AT[1], AT[2]] }, Array.from({ length: steps + 1 }, (_, k) => [-2 * LONG * (1 - k / steps), 0, 0, 0.014, 0.014] as const), { color: C.string, glow: 1.3 }, { sides: 3, ends: "none" });
  return { bone: `lash${i}`, lit: "thread", thick: 0.028, mesh, bend: ([, y]) => ({ bone: `lash${i}end`, share: smooth(-0.35, 0.35, (AT[1] - y) / LONG - 1) }) };
});

const CUTS: Readonly<Record<Spool, readonly string[]>> = { armL: ["WristL", "ElbowL"], armR: ["WristR", "ElbowR"], legL: ["KneeL"], legR: ["KneeR"] };
const cutBy = (broken: readonly string[], cut: Cut): Cut => (broken.length === 0 ? cut : (name) => (NAMES.some((spool) => broken.includes(spool) && CUTS[spool].includes(name)) ? 1 : cut(name)));
/** An arm that nothing holds any more hangs, except while it strikes. */
function hangs(p: Posture, act: string, t: number, seconds: number, broken: readonly string[]): Posture {
  const loose = free(act, t, seconds) * 0.92;
  if (loose === 0) return p;
  const arm = (w: 1 | -1): Partial<Posture> => {
    const [hand, elbow] = [[w * 0.82 + 0.4 * p.hips[0], 1.5, 0.34 - 0.4 * p.chest[1] * w], [w * 1.5, 1.9, -0.6]] as const;
    return w > 0 ? { handL: mix(p.handL, hand, loose), elbowL: mix(p.elbowL, elbow, loose) } : { handR: mix(p.handR, hand, loose), elbowR: mix(p.elbowR, elbow, loose) };
  };
  return { ...p, ...(broken.includes("armL") && arm(1)), ...(broken.includes("armR") && arm(-1)) };
}

/** Dying on all fours it does not first stand up again. */
const actual = ({ act, phase }: Moment, name = act): string => (name === "death" && phase === 2 ? "death-low" : name);

const DOWN = new Vector3(0, -1, 0);
function lash(rig: Rig, act: string, t: number, time: number): void {
  const there = isLow(act) || act === "death-low" ? 1 : act === "crash" ? smooth(0.4, 0.7, t) : 0;
  const whips = act === "flail" ? smooth(0.6, 0.95, t) * (1 - smooth(2.3, 2.6, t)) : 0;
  LASHES.forEach((x, i) => {
    const w = Math.sign(x);
    const bone = rig.at(`lash${i}`);
    if (there === 0) {
      rig.size(`lash${i}`, 1e-3);
      return;
    }
    const tied = rig.point("bar", [x * (1 - 0.8 * whips), AT[1], AT[2]]);
    rig.moves[bone]!.set(tied[0] - x, tied[1] - AT[1], tied[2] - AT[2]);
    // It trails over the floor, or goes round flat with all the others.
    const trails = [new Vector3(w * 0.42, -0.86, -0.2 - 0.16 * (i % 3)), new Vector3(w * 0.45 + 0.25 * Math.sin(time * 2 + i), -0.12, -0.9 + 0.2 * (i % 2))];
    const round = t * 14 + (i * Math.PI) / 2;
    const flies = [new Vector3(Math.sin(round), 0.02 + 0.1 * Math.sin(t * 9 + i), Math.cos(round)), new Vector3(Math.sin(round - 0.7), -0.16, Math.cos(round - 0.7))];
    const [one, two] = [0, 1].map((k) => trails[k]!.clone().normalize().lerp(flies[k]!, whips).normalize());
    const first = new Quaternion().setFromUnitVectors(DOWN, one!);
    rig.turns[bone]!.copy(first);
    rig.turns[rig.at(`lash${i}end`)]!.copy(first.clone().invert().multiply(new Quaternion().setFromUnitVectors(DOWN, two!)));
  });
}

export const creature: Creature = {
  ...marionette,
  bones: BONES,
  parts: () => [...marionette.parts(), bar(), ...NAMES.map(spool), ...lashes()],
  acts: Object.fromEntries([...Object.entries(ACTS), ...Object.entries(MORE)].map(([name, { seconds, loops }]) => [name, { seconds, loops }])),
  pose(rig, asked, t, given) {
    const act = actual(given, asked);
    const moment: Moment = { ...given, act: actual(given) };
    const broken = given.broken ?? [];
    const worn = wornAt(moment);
    const posture = postureAt(act, t, moment, (p, name, at, seconds) => {
      const own = wear(p, name, at, seconds, worn, moment);
      return broken.length && (!MORE[name] || MORE[name]!.limp) ? hangs(own, name, at, seconds, broken) : own;
    });
    take(rig, posture, moment.time, cutBy(broken, tornAt(worn, cutAt(act, t))), wakeAt(act, t, moment));
    const { before, since = given.t } = moment;
    const [now, old] = [barAt(act, t), before && since < BLEND ? barAt(before.act, before.t + since) : null];
    const k = old ? smooth(0, BLEND, since) : 1;
    const part = (name: "up" | "out" | "tip" | "roll"): number => (old ? old[name] + (now[name] - old[name]) * k : now[name]);
    // Let down out of the sky, and snatched up into it, it goes with the body; at the end back up into the clouds.
    const high = act === "death" ? through([[2, 0], [2.8, 9]], t) : Math.max(0, posture.lift[0] - (act === "rise" ? 0 : 0.45));
    rig.move("bar", 0, part("up") + high - AT[1], part("out") - AT[2]).turn("bar", part("tip"), 0, part("roll"));
    lash(rig, act, t, moment.time);
  },
  glow(asked, t, moment) {
    const act = actual(moment, asked);
    if (!MORE[act]) return marionette.glow(act, t, moment);
    const { time } = moment;
    const { cracks = 0, weak: usual } = marionette.glow("idle", t, moment);
    const until = (warn: number, over: number): number => 0.5 + 1.5 * smooth(0.1, warn, t) * (1 - smooth(over, over + 0.4, t)) + (t > warn - 0.3 && t < over ? 0.2 * Math.sin(time * 40) : 0);
    const open = (from: number, to: number): number => usual + 0.75 * smooth(from - 0.3, from, t) * (1 - smooth(to, to + 0.4, t));
    switch (act) {
      case "hand-left": return { weak: usual, threat: until(0.95, 2.05), gone: 0, cracks };
      case "flail": return { weak: usual, threat: until(0.85, 2.4), gone: 0, cracks };
      case "pounce": return { weak: usual, threat: until(0.7, 2.05), gone: 0, cracks };
      case "pluck": return { weak: usual, threat: until(0.35, 2.1), gone: 0, cracks };
      case "slip": return { weak: open(0.35, 1.7), threat: 0.3, gone: 0, cracks };
      case "sprawl": return { weak: open(0.45, 2.2), threat: 0.1, gone: 0, cracks };
      case "crash": return { weak: open(0.6, 2.3), threat: through([[0, 0.5], [0.5, 0], [2, 0], [2.6, 1.6], [3, 0.6]], t), gone: 0, cracks };
      case "death-low": return { ...marionette.glow("death", t, moment), cracks };
      default: return { weak: usual, threat: 0.8, gone: 0, cracks };
    }
  },
};
/** What a shot does not meet as a body: strings, cloth, and the bar, whose spools are met on their own. */
export const loose = /^(cross|string|skirt|scarf|bar|piece|lash)/;
/** It comes down on him from above. */
export const leaps = true;
