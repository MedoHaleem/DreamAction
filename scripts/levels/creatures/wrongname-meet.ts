import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { CALL } from "../../../src/levels/meets/pharmacy";
import { lerp, type Rig, smooth } from "../../arena/creatures/rig";
import { between, type Jolt, type Key, loosen, type Posture, put, type Three } from "./wrongname-rig";
import { EMBER_BONES, LOOSE_BOXES } from "./wrongname-shape";

/**
 * How he comes in the scene in which one meets him: his boxes slam home in five blows, the head last and the wrong way
 * round. He turns it, strikes the bell, plants a fist on either side of the man and bends down over him; then he draws
 * back to where he fights.
 */

/** Seconds of the act: it begins as the swarm bursts. */
const at = (second: number): number => second - CALL.bursts;
const STACKS = CALL.stacks.map(at) as unknown as readonly [number, number, number, number, number];
export const MEETS = { seconds: 6.45, head: STACKS[4], bottle: at(CALL.bottle), faces: at(CALL.faces), rears: at(CALL.rears), slams: at(CALL.slams), leans: at(CALL.leans), fists: at(CALL.fists[1]), over: at(CALL.over), back: at(CALL.back), lands: at(CALL.lands) } as const;
/** When the name on his face is struck out. */
const STRIKES = [MEETS.back + 0.42, MEETS.back + 0.5, MEETS.back + 0.6] as const;
/** So much larger he is in the counter than where he fights; he shrinks to himself on a cut. Below, all places are in his own metres. */
const GREAT = 1.6;
/** And when he bends over the man he is larger still, which nobody can measure on that cut either. */
const LOOMS = 1.75;
/** From so high above the floor he comes down where he fights. */
const DROP = 1.3;
/** The edge of the counter is so high for him, and the bell so far before him. */
const [EDGE, BELL] = [1.3 / GREAT + 1.06, (180.75 - 178.72) / GREAT];

/** One list of keys for each shot in which he stands otherwise than in the one before. */
export interface MeetKeys {
  stacks: readonly Key[];
  looms: readonly Key[];
  backs: readonly Key[];
}
export const postureAt = ({ stacks, looms, backs }: MeetKeys, t: number): Posture => between(t < MEETS.leans - 1e-4 ? stacks : t < MEETS.back - 1e-4 ? looms : backs, t);
export function meetKeys(guard: Posture, open: Posture): MeetKeys {
  const from = (change: Partial<Posture>, base = open): Posture => ({ ...base, ...change });
  const { head, faces, rears, slams, leans, over, back, lands } = MEETS;
  const [feet, trunk, shoulders, arms] = STACKS;
  // ---------- Stacked, and the bell
  /** Its back to him: the label is on the other side. */
  const away: Three = [0.12, 2.75, 0];
  const low = from({ hips: [0, -0.4, 0], lean: [0.1, 0, 0], belly: [0.1, 0, 0], chest: [0.3, 0, 0], head: away, handL: [2, 1.5, 0.5], handR: [-2, 1.5, 0.5], footL: [0.16, 0.12, 0, 0], footR: [0.16, -0.08, 0, 0] });
  /** The left hand lies on the edge of the counter, and carries him. */
  const props: Partial<Posture> = { handL: [1.5, EDGE, 0.9], elbowL: [3, 2.4, -0.2], floor: [1, 1], fistL: [0, 0.2, 0] };
  const tall = from({ hips: [0, 0, -0.06], lean: [-0.02, 0, 0], belly: [-0.04, 0, 0], chest: [-0.06, 0, 0], head: [0.3, 0, 0], handL: [2.3, 2, 0.5], handR: [-2.3, 2, 0.5], shrug: [0.4, 0.4], flaps: [0.3] });
  const high: Three = [-2.5, 5.3, 0.2];
  const down = from({
    ...props, hips: [0, -0.3, 0.2], lean: [0.2, 0, 0], belly: [0.2, 0, 0], chest: [0.3, 0.16, 0], head: [-0.4, -0.06, 0],
    handR: [-0.05, EDGE + 0.06, BELL], elbowR: [-3, 3.6, -0.2], fistR: [0, 0, 0], shrug: [0, -0.3], flaps: [0.6],
  });
  const stacks: Key[] = [
    [0, low], [feet, low],
    [trunk, from({ hips: [0, -0.3, 0], chest: [0.24, 0, 0] }, low)], [shoulders, from({ hips: [0, -0.2, 0], chest: [0.16, 0, 0], shrug: [0.4, 0.4] }, low)],
    [arms, from({ hips: [0, -0.12, 0], chest: [0.1, 0, 0], handL: [2.4, 2, 0.4], handR: [-2.4, 2, 0.4] }, low)],
    // The head comes down on him and presses him together; then he turns it round, too far, and back.
    [head + 0.05, from({ hips: [0, -0.24, 0], chest: [0.16, 0, 0], head: away, handL: [2.3, 1.8, 0.4], handR: [-2.3, 1.8, 0.4], shrug: [-0.2, -0.2] }, low)],
    [at(CALL.turns), from({ head: [0.1, 2.9, 0] }, tall)],
    [faces - 0.03, from({ head: [0.34, -0.16, 0.08] }, tall), "hit"], [faces + 0.1, from({ head: [0.4, 0.05, -0.02] }, tall)], [rears + 0.03, from({ head: [0.42, 0, 0], handR: [-1.7, 1.9, 1.3] }, tall)],
    // Up, up, and out of the picture.
    [at(CALL.up), from({ ...props, hips: [0, -0.02, -0.14], lean: [-0.06, 0, 0], belly: [-0.08, 0, 0], chest: [-0.12, -0.08, -0.1], head: [0.24, -0.16, 0.05], handR: high, elbowR: [-3.6, 3.4, 0], fistR: [-0.3, 0, 0], shrug: [0, 0.9] })],
    [slams - 0.14, from({ ...props, hips: [0, 0, -0.2], lean: [-0.1, 0, 0], belly: [-0.1, 0, 0], chest: [-0.18, -0.12, -0.14], head: [0.28, -0.16, 0.06], handR: [-2.6, 5.5, -0.1], elbowR: [-3.6, 3.4, -0.1], fistR: [-0.4, 0, 0], shrug: [0, 1] })],
    [slams, down, "hit"], [slams + 0.09, from({ handR: [-0.05, EDGE + 0.22, BELL], chest: [0.25, 0.14, 0] }, down)], [slams + 0.22, down],
    [leans + 0.2, from({ hips: [0, -0.24, 0.26], head: [-0.5, -0.04, 0] }, down)],
  ];
  // ---------- Over the counter, a fist on either side of the man
  const [wide, far] = [1.5, 2.62];
  const falls = from({
    hips: [0, -0.05, 0.3], lean: [0.2, 0, 0], belly: [0.2, 0, 0], chest: [0.24, 0, 0], head: [-0.2, 0, 0], footL: [0.2, 0.3, 0, 0], footR: [0.2, -0.2, 0, 0],
    handL: [wide, 2.6, far - 0.3], handR: [-wide - 0.1, 4.3, 2.4], elbowL: [3.6, 3.4, 1], elbowR: [-3.6, 4.4, 0.8], floor: [1, 1], fistL: [0, 0, 0], fistR: [0, 0, 0], shrug: [0.4, 0.8],
  });
  const planted = from({ handL: [wide, 1.06, far], elbowL: [3.6, 2.8, 1.2] }, falls);
  const both = from({ hips: [0, -0.14, 0.4], lean: [0.3, 0, 0], belly: [0.26, 0, 0], chest: [0.3, 0, 0], head: [-0.3, 0, 0], handR: [-wide, 1.06, far], elbowR: [-3.6, 2.8, 1.2] }, planted);
  const bent = from({ hips: [0, -0.3, 0.5], lean: [0.42, 0, 0], belly: [0.4, 0, 0], chest: [0.46, 0, 0], head: [-0.62, 0, 0], shrug: [0.9, 0.9], flaps: [0.5] }, both);
  const looms: Key[] = [
    [leans, falls], [at(CALL.fists[0]), planted, "hit"], [at(CALL.fists[1]), both, "hit"],
    [over, bent],
    // And still nearer, with its head to one side, as one reads a label. There he stays.
    [over + 0.34, from({ hips: [0, -0.32, 0.54], chest: [0.5, 0, 0], head: [-0.62, 0.05, 0.1] }, bent)], [back + 0.2, from({ hips: [0, -0.32, 0.55], chest: [0.51, 0, 0], head: [-0.62, 0.05, 0.11] }, bent)],
  ];
  // ---------- Where he fights
  const leaps = from({ hips: [0, 0.02, -0.2], lean: [-0.08, 0, 0], belly: [-0.08, 0, 0], chest: [-0.16, 0, 0], head: [-0.05, 0, 0], footL: [0.2, 0.1, 0, 0], footR: [0.22, 0.6, 0.75, -0.2], handL: [2.5, 3.2, 0.9], handR: [-2.5, 3.2, 0.9] });
  const landed = from({ hips: [0, -0.68, 0.04], lean: [0.26, 0, 0], belly: [0.2, 0, 0], chest: [0.34, 0, 0], head: [-0.62, 0, 0], footL: [0.12, 0.14, 0, 0], footR: [0.14, -0.2, 0, 0], handL: [2.1, 1.4, 0.8], handR: [-2.1, 1.5, 0.8], flaps: [0.5] });
  const backs: Key[] = [
    [back, leaps], [lands, landed, "hit"],
    [lands + 0.12, from({ hips: [0, -0.74, 0.04], head: [-0.5, 0, 0] }, landed)],
    [lands + 0.42, from({ hips: [0.03, -0.24, -0.08], lean: [0.1, 0, 0], belly: [0.06, 0, 0], chest: [0.18, 0, 0], head: [-0.2, 0, 0], handL: [1.85, 1.3, 0.7], handR: [-1.2, 2.3, 1.3] }, landed)],
    [MEETS.seconds - 0.2, guard], [MEETS.seconds, guard],
  ];
  return { stacks, looms, backs };
}

/** On which blow each box comes home, and how much before it: none of them after. */
const LANDS: readonly (readonly [bones: RegExp, blow: number])[] = [
  [/foot|shin|thigh/, 0], [/pelvis|low|belly|torso|chest|carton/, 1], [/neck|hunch|pad/, 2], [/upper|arm|band|fore|fist|hand|finger|thumb/, 3], [/head/, 4],
];
const odd = (i: number, n: number): number => {
  const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const landsAt = (bone: string): number => STACKS[LANDS.find(([bones]) => bones.test(bone))![1]]!;
const FLIES = 0.5;
/** Knocks run up through him at every blow, and later whenever he strikes. */
export const MEET_JOLTS: readonly Jolt[] = [
  ...STACKS.map((t, i) => ({ t, much: 0.05 + 0.015 * i, from: [0, 1.5, 3, 2.5, 4.6][i]! })), { t: MEETS.faces, much: 0.05, from: 4.6 },
  { t: MEETS.slams, much: 0.15, from: 1.5 }, ...CALL.fists.map((second) => ({ t: at(second), much: 0.07, from: 2.5 })), { t: MEETS.lands, much: 0.17, from: 0 },
];
/** From far round the hall inwards: slow at first, and it slams home. */
function inwards(i: number, k: number, to: Vector3): Vector3 {
  const e = k ** 2.6;
  const [r0, y0] = [3.6 + 2.2 * odd(i, 1), 1 + 4.2 * odd(i, 2)];
  const [r1, a1] = [Math.hypot(to.x, to.z), Math.atan2(to.x, to.z)];
  const [r, a] = [lerp(r0, r1, e), a1 - (1.2 + odd(i, 3)) * (1 - k) ** 0.9];
  return new Vector3(Math.sin(a) * r, lerp(y0, to.y, e) + 0.6 * Math.sin(Math.PI * k) * (1 - k), Math.cos(a) * r);
}
/** All that is not yet fastened to him, and how large he is; call it last. */
export function gather(rig: Rig, t: number): void {
  for (const [i, second] of STRIKES.entries()) rig.size(`scratch${i}`, Math.max(0.001, smooth(second - 0.03, second + 0.06, t)));
  if (t < MEETS.head) {
    loosen(rig, (i, body) => {
      const { bone } = LOOSE_BOXES[i]!;
      const k = 1 - (landsAt(bone) - 0.045 * odd(i, 7) - t) / FLIES;
      if (k >= 1) return null;
      const late = Math.max(0, k);
      const spin = new Quaternion().setFromEuler(new Euler((odd(i, 4) - 0.5) * 9 * (1 - late), (odd(i, 5) - 0.5) * 12 * (1 - late), (odd(i, 6) - 0.5) * 7 * (1 - late)));
      return { at: inwards(i, late, body.at), turn: body.turn.clone().multiply(spin) };
    }, smooth(STACKS[1], STACKS[3], t));
    for (const { bone } of LOOSE_BOXES) rig.size(bone, Math.max(0.001, smooth(landsAt(bone) - FLIES, landsAt(bone) - FLIES + 0.12, t)));
    for (const bone of EMBER_BONES) rig.size(bone, Math.max(0.001, smooth(landsAt(bone) - 0.03, landsAt(bone) + 0.05, t)));
  }
  if (t < MEETS.bottle) lacks(rig, t);
  // All of him hangs on his hips, and grows from the floor between his feet.
  if (t >= MEETS.back - 1e-4) {
    // He drops in from above, faster and faster.
    if (t < MEETS.lands) rig.moves[rig.at("hips")]!.y += DROP * (1 - ((t - MEETS.back) / (MEETS.lands - MEETS.back)) ** 2);
    return;
  }
  const [hips, { at: [x, y, z] }] = [rig.at("hips"), rig.bones[rig.at("hips")]!];
  const move = rig.moves[hips]!;
  const great = t < MEETS.leans - 1e-4 ? GREAT : LOOMS;
  move.set(great * (x + move.x) - x, great * (y + move.y) - y, great * (z + move.z) - z);
  rig.sizes[hips]!.setScalar(great);
}
/** What he lacks comes in a bow from high on his left. */
function lacks(rig: Rig, t: number): void {
  const k = 1 - (MEETS.bottle - t) / 0.4;
  if (k <= 0) return void rig.size("bottle", 0.001);
  const [seat, turn] = [new Vector3(), new Quaternion()];
  rig.world("bottle", new Matrix4()).decompose(seat, turn, new Vector3());
  const e = k ** 1.8;
  const way = new Vector3(-2.6, 4.6, 3.4).lerp(seat, e);
  way.z += 1.2 * Math.sin(Math.PI * Math.min(1, e)) * (1 - e);
  put(rig, "bottle", way, turn.multiply(new Quaternion().setFromEuler(new Euler(7 * (1 - k), 0, 9 * (1 - k)))));
  rig.size("bottle", Math.max(0.001, smooth(0, 0.12, k)));
}
