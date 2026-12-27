import { Quaternion, Vector3 } from "three";
import { CASES, PORTER, stanceOf } from "../../../src/levels/foes/porter-stance";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Glow, lerp, type Moment, type Rig, smooth } from "../../arena/creatures/rig";
import { drift, ease, flow, stride, swing } from "./motion";
import { ANKLE, between, KNEE, on, type Placed, placed, puts, SHOULDER, type Side, whereIs, WRIST } from "./porter-rig";
import { SIDES } from "./terror-kit";

/** How the Porter moves. His trunk and the lean of his tower are his rules' own numbers (`stanceOf`); here come legs, hands, and what the luggage does. */

/** What his body has to know of the fight: how many suitcases he still carries, the one in his hands among them. */
export interface Load {
  cases: number;
}

const { heave: HEAVE, leaves: LEAVES, bares: BARES, buried: BURIED } = PORTER;
export const acts: Readonly<Record<string, Act>> = {
  idle: { seconds: 5.2, loops: true }, guard: { seconds: 3.6, loops: true }, walk: { seconds: 0.62, loops: true }, run: { seconds: 0.45, loops: true },
  rise: { seconds: 1.2, loops: false }, heave: { seconds: HEAVE, loops: false }, toss: { seconds: PORTER.toss, loops: false }, rest: { seconds: PORTER.rest, loops: false },
  windup: { seconds: PORTER.windup, loops: false }, ram: { seconds: PORTER.ram, loops: false }, spent: { seconds: PORTER.spent, loops: false }, crash: { seconds: PORTER.crash, loops: false },
  buried: { seconds: BURIED.lasts, loops: false }, flinch: { seconds: 0.3, loops: false }, stagger: { seconds: 1, loops: false }, death: { seconds: 1.4, loops: false },
};
/** Metres of one round of two steps, and the share of it for which each foot stands. */
export const GAITS = { walk: { long: 1.3, stands: 0.56, lift: 0.13 }, run: { long: 1.98, stands: 0.36, lift: 0.2 }, ram: { long: 2.1, stands: 0.34, lift: 0.17 } } as const;

type Curve = readonly (readonly [number, number])[];

// ---------- Legs ----------

interface Step {
  x: number;
  z: number;
  up: number;
  /** Heel up above 0, toes up below. */
  pitch: number;
}
const TOE = 0.19;
/** An ankle that rolls over its toes. */
const rolled = (pitch: number): { z: number; up: number } => (pitch > 0 ? { z: TOE - TOE * Math.cos(pitch) + 0.1 * Math.sin(pitch), up: TOE * Math.sin(pitch) + 0.1 * Math.cos(pitch) - 0.1 } : { z: 0, up: 0 });

function strides(gait: keyof typeof GAITS, s: Side, { way, trod = way, speed }: Moment): Step {
  const { long, stands, lift } = GAITS[gait];
  const fast = Math.hypot(speed.ahead, speed.left);
  const [forth, aside] = fast < 0.05 ? [1, 0] : [speed.ahead / fast, speed.left / fast];
  const phase = trod / long + (s > 0 ? 0 : 0.5);
  const k = phase - Math.floor(phase);
  const half = (long * stands) / 2;
  if (k < stands) {
    const at = k / stands;
    const pitch = 0.75 * smooth(0.62, 1, at) - 0.22 * (1 - smooth(0, 0.16, at));
    const { z, up } = rolled(pitch);
    const along = half - at * half * 2 + z;
    return { x: along * aside, z: along * forth, up, pitch: pitch * forth };
  }
  const at = (k - stands) / (1 - stands);
  const { z, up } = rolled(0.75);
  const flies = stride(at);
  const along = lerp(-half + z, half, flies.along);
  return { x: along * aside, z: along * forth, up: lerp(up, 0, smooth(0, 0.5, at)) + lift * flies.up, pitch: lerp(0.75, -0.22, smooth(0.05, 0.9, at)) * forth };
}
/** Where each foot goes in an act that stays in its place: forward, up, pitch, aside; his left, then his right. */
const PLACES: Readonly<Record<string, readonly [z: Curve, up: Curve, pitch: Curve, x?: Curve][]>> = {
  guard: [[[[0, 0.13]], [[0, 0]], [[0, 0]], [[0, 0.03]]], [[[0, -0.12]], [[0, 0]], [[0, 0]], [[0, 0.03]]]],
  heave: [
    [[[0, 0.13], [0.36, 0.13], [0.6, 0.17], [1.15, 0.17]], [[0, 0], [0.36, 0], [0.48, 0.07], [0.6, 0]], [[0, 0]], [[0, 0.03], [0.6, 0.07]]],
    [[[0, -0.12], [0.5, -0.12], [0.76, -0.2], [1.15, -0.2]], [[0, 0], [0.5, 0], [0.63, 0.06], [0.76, 0]], [[0, 0]], [[0, 0.03], [0.76, 0.07]]],
  ],
  toss: [
    [[[0, 0.17], [0.1, 0.4], [0.5, 0.4]], [[0, 0], [0.05, 0.08], [0.1, 0]], [[0, 0], [0.05, -0.3], [0.13, 0]], [[0, 0.07]]],
    [[[0, -0.2], [0.5, -0.14]], [[0, 0]], [[0, 0], [0.12, 0.5], [0.3, 0.85], [0.5, 0.5]], [[0, 0.07]]],
  ],
  rest: [
    [[[0, 0.4], [0.32, 0.4], [0.56, 0.13]], [[0, 0], [0.32, 0], [0.44, 0.08], [0.56, 0]], [[0, 0]], [[0, 0.07], [0.6, 0.03]]],
    [[[0, -0.14], [0.2, -0.12]], [[0, 0]], [[0, 0.5], [0.22, 0]], [[0, 0.07], [0.6, 0.03]]],
  ],
  // The front hoof scrapes twice over the floor.
  windup: [
    [[[0, 0.13], [0.42, 0.08], [0.5, 0.2], [0.6, -0.1], [0.68, 0.16], [0.78, -0.08], [0.85, 0.02]], [[0, 0], [0.42, 0.02], [0.5, 0.08], [0.6, 0.012], [0.68, 0.08], [0.78, 0.012], [0.85, 0.03]], [[0, 0], [0.5, 0.1], [0.6, 0.5], [0.68, 0.1], [0.78, 0.5], [0.85, 0.3]], [[0, 0.03]]],
    [[[0, -0.12], [0.2, -0.12], [0.4, -0.42], [0.85, -0.42]], [[0, 0], [0.2, 0], [0.3, 0.08], [0.4, 0]], [[0, 0], [0.4, 0.45], [0.85, 0.5]], [[0, 0.03], [0.4, 0.08]]],
  ],
  spent: [
    [[[0, 0.36], [0.4, 0.36], [0.66, 0.13]], [[0, 0], [0.4, 0], [0.53, 0.08], [0.66, 0]], [[0, -0.25], [0.1, 0]], [[0, 0.06], [1, 0.03]]],
    [[[0, -0.1], [0.12, 0.12], [0.7, 0.12], [0.94, -0.12]], [[0, 0.08], [0.12, 0], [0.7, 0], [0.82, 0.07], [0.94, 0]], [[0, 0.5], [0.12, 0]], [[0, 0.06], [1, 0.03]]],
  ],
  crash: [
    [[[0, 0.2], [0.1, 0.2], [0.26, -0.22], [0.62, -0.22], [0.82, 0.05], [1.2, 0.05], [1.4, 0.13]], [[0, 0], [0.1, 0], [0.18, 0.1], [0.26, 0], [0.62, 0], [0.72, 0.07], [0.82, 0], [1.2, 0], [1.3, 0.05], [1.4, 0]], [[0, 0]], [[0, 0.04], [0.3, 0.1], [1.4, 0.03]]],
    [[[0, 0], [0.24, 0], [0.42, -0.34], [0.9, -0.34], [1.08, -0.12]], [[0, 0], [0.24, 0], [0.33, 0.1], [0.42, 0], [0.9, 0], [0.99, 0.06], [1.08, 0]], [[0, 0]], [[0, 0.04], [0.4, 0.12], [1.4, 0.03]]],
  ],
  buried: [
    [[[0, 0.17], [0.16, 0.17], [0.36, 0.42], [1.8, 0.42], [2.06, 0.1], [2.6, 0]], [[0, 0], [0.16, 0], [0.26, 0.12], [0.36, 0], [1.8, 0], [1.95, 0.06], [2.06, 0]], [[0, 0], [0.16, 0], [0.36, -0.8], [0.6, -0.65], [1.8, -0.65], [2.04, 0]], [[0, 0.07], [0.36, 0.12], [2.6, 0]]],
    [[[0, -0.2], [0.14, -0.2], [0.38, 0.38], [1.7, 0.38], [1.94, -0.1], [2.6, 0]], [[0, 0], [0.14, 0], [0.25, 0.14], [0.38, 0], [1.7, 0], [1.84, 0.08], [1.94, 0]], [[0, 0], [0.14, 0], [0.38, -0.7], [1.7, -0.6], [1.92, 0]], [[0, 0.07], [0.36, 0.16], [2.6, 0]]],
  ],
  stagger: [
    [[[0, 0.1], [0.3, 0.1], [0.5, 0.13]], [[0, 0], [0.3, 0], [0.4, 0.05], [0.5, 0]], [[0, 0], [0.12, -0.35], [0.3, 0]], [[0, 0.03]]],
    [[[0, -0.1], [0.06, -0.1], [0.2, -0.38], [0.6, -0.38], [0.8, -0.12]], [[0, 0], [0.06, 0], [0.13, 0.09], [0.2, 0], [0.6, 0], [0.7, 0.07], [0.8, 0]], [[0, 0]], [[0, 0.03], [0.2, 0.1], [0.8, 0.03]]],
  ],
  death: [
    [[[0, 0.1], [0.3, 0.1], [0.5, 0.02]], [[0, 0]], [[0, 0], [0.34, 0], [0.5, 0.5], [0.9, 1.1]], [[0, 0.04]]],
    [[[0, -0.1], [0.5, -0.18]], [[0, 0]], [[0, 0], [0.3, 0], [0.48, 0.8], [0.9, 1.2]], [[0, 0.06]]],
  ],
};
function stepOf(act: string, s: Side, t: number, moment: Moment): Step {
  if (act === "walk" || act === "run" || act === "ram") return strides(act, s, moment);
  const [z, up, pitch, x = [[0, 0]] as Curve] = (PLACES[act === "flinch" || act === "rise" ? "guard" : act] ?? [[[[0, 0]], [[0, 0]], [[0, 0]]], [[[0, 0]], [[0, 0]], [[0, 0]]]])[s > 0 ? 0 : 1]! as readonly [Curve, Curve, Curve, Curve?];
  const by = flow(pitch, t);
  const heel = rolled(by);
  return { x: s * flow(x, t), z: flow(z, t) + heel.z, up: flow(up, t) + heel.up, pitch: by };
}
function legs(rig: Rig, act: string, t: number, sunk: number, moment: Moment): void {
  const sits = act === "buried" ? smooth(0.12, 0.34, t) * (1 - smooth(1.7, 1.95, t)) : 0;
  for (const s of SIDES) {
    const { x, z, up, pitch } = stepOf(act, s, t, moment);
    const [ax, ay, az] = ANKLE(s);
    const foot: Vec3 = [ax + x, ay + up + sunk, az + z];
    const knee: Vec3 = [KNEE(s)[0] + x * 0.5 + s * (0.12 + 0.2 * sits), 0.5 + sunk + 1.4 * sits, 1.6 - 0.6 * sits];
    rig.reach(`thigh${s}`, `shin${s}`, ANKLE(s), foot, knee);
    rig.turns[rig.at(`foot${s}`)]!.copy(whereIs(rig, `shin${s}`).turn.invert().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitch)));
  }
}

// ---------- Hands ----------

/** Where a wrist is on its way to: on the side of a suitcase, at a point that goes with his chest, at one that stays in the world, or hanging. */
type Goal = { on: "grip" | "held" | "hang" } | { on: "chest" | "world"; at: Vec3 };
const [GRIP, HELD, HANG]: Goal[] = [{ on: "grip" }, { on: "held" }, { on: "hang" }] as Goal[] as [Goal, Goal, Goal];
const chest = (...at: Vec3): Goal => ({ on: "chest", at });
const world = (...at: Vec3): Goal => ({ on: "world", at });
/** On its way up to his luggage a hand goes round before him, not past his ear. */
const UP = chest(0.62, 1.36, 0.6);
/** For his left hand; the right one does the same, `lags` seconds later. */
const HANDS: Readonly<Record<string, readonly (readonly [number, Goal])[]>> = {
  idle: [[0, HANG!]], guard: [[0, GRIP!]], walk: [[0, GRIP!]], rise: [[0, GRIP!]], windup: [[0, GRIP!]], ram: [[0, GRIP!]],
  heave: [[0, GRIP!], [0.12, GRIP!], [0.36, HELD!]],
  toss: [[0, HELD!], [LEAVES, HELD!], [0.24, chest(0.46, 1.36, 0.76)], [0.36, chest(0.46, 0.94, 0.56)], [0.5, chest(0.52, 0.72, 0.4)]],
  rest: [[0, chest(0.52, 0.72, 0.4)], [0.34, HANG!], [0.56, HANG!], [0.8, UP], [1.05, GRIP!]],
  spent: [[0, GRIP!], [0.1, GRIP!], [0.26, UP], [0.46, chest(0.62, 0.7, 0.4)], [0.62, HANG!], [0.8, HANG!], [1.04, UP], [1.3, GRIP!]],
  crash: [[0, GRIP!], [0.07, GRIP!], [0.26, chest(0.98, 1.42, 0.3)], [0.5, chest(0.82, 1.0, 0.36)], [0.76, chest(0.9, 1.2, 0.2)], [1.05, HANG!], [1.2, HANG!], [1.44, UP], [1.7, GRIP!]],
  buried: [[0, HELD!], [0.14, chest(0.62, 1.85, 0.34)], [0.3, chest(0.38, 1.7, 0.5)], [0.42, chest(0.52, 1.5, 0.52)], [0.66, world(0.86, 0.45, 0.02)], [1.66, world(0.86, 0.42, 0.02)], [1.86, chest(0.44, 1.18, 0.42)], [2.04, chest(0.88, 1.4, 0.44)], [2.34, HANG!]],
  flinch: [[0, GRIP!]],
  stagger: [[0, GRIP!], [0.2, chest(0.86, 1.36, 0.5)], [0.38, chest(0.8, 0.95, 0.35)], [0.54, chest(0.7, 0.86, 0.36)], [0.76, UP], [1, GRIP!]],
  death: [[0, GRIP!], [0.22, chest(0.9, 1.4, 0.3)], [0.5, HANG!], [0.92, world(0.72, 0.16, 0.72)], [1.4, world(0.74, 0.14, 0.76)]],
};
const FISTS: Readonly<Record<string, Curve>> = {
  heave: [[0, 0.25], [0.2, -0.25], [0.36, 0.3]], toss: [[0, 0.3], [LEAVES, 0.2], [0.18, -0.35], [0.5, 0.1]], rest: [[0, 0.1], [0.4, 0.35], [0.7, 0], [1, 0.25]],
  crash: [[0, 0.25], [0.24, -0.4], [0.6, 0], [1.6, 0.25]], stagger: [[0, 0.25], [0.14, -0.4], [0.6, 0.1], [1, 0.25]], buried: [[0, 0.3], [0.12, -0.4], [0.5, 0.2], [1.7, 0.5], [1.95, -0.4], [2.6, 0]], death: [[0, 0.2], [0.15, -0.4], [0.6, 0.3], [1.4, 0]],
};
/** Where he holds a suitcase over his head, and where it leaves his hands: on his chest. */
const LIFTED: [Vec3, Vec3] = [[0, 2.0, 0.44], [-0.12, 0, 0]];
const OUT: [Vec3, Vec3] = [[0, 1.93, 0.62], [0.3, 0, 0]];
/** Up along what he holds, the palm still turned to it. */
const OVER = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI);

function arms(rig: Rig, act: string, t: number, sunk: number, cases: number, held: number | null, { time, seed, trod = 0 }: Moment): void {
  const bodied = whereIs(rig, "chest").turn;
  for (const s of SIDES) {
    const late = act in PLACES && act !== "heave" && act !== "toss" && s < 0 ? t - 0.05 : t;
    const own = ((): { at: Vector3; turn: Quaternion | null; much?: number } => {
      const place = (goal: Goal): { at: Vector3; turn: Quaternion | null } => {
        const which = goal.on === "held" ? held : goal.on === "grip" && cases > 0 ? Math.min(1, cases - 1) : null;
        if (which !== null && (goal.on === "held" || goal.on === "grip")) {
          const { x, y, z, hw } = CASES[which]!;
          // From below, so that the long fingers lie along its side.
          const wide = goal.on === "grip" && which === 1 ? CASES[0].hw : hw;
          const one = on(rig, `case${which}`, [x + s * (wide + 0.1), y - (goal.on === "held" ? 0.2 : 0.24), z + 0.04]);
          return { at: one.at, turn: one.turn.multiply(OVER) };
        }
        if (goal.on === "held") {
          // It has just left them.
          const { hw } = CASES[Math.min(cases, CASES.length - 1)]!;
          const left = act === "toss" ? on(rig, "chest", ...OUT) : on(rig, "chest", ...LIFTED);
          return { at: left.at.clone().add(new Vector3(s * (hw + 0.1), -0.2, 0.04).applyQuaternion(left.turn)), turn: left.turn.clone().multiply(OVER) };
        }
        if (goal.on === "world") return { at: new Vector3(s * goal.at[0], goal.at[1] + sunk, goal.at[2]), turn: null };
        if (goal.on === "chest") return { at: new Vector3(...rig.point("chest", [s * goal.at[0], goal.at[1], goal.at[2]])), turn: null };
        // They hang from his shoulders, wherever these are, and drift a little.
        const [a, b] = [SHOULDER(s), WRIST(s)];
        const shoulder = new Vector3(...rig.point("chest", a));
        const straight = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const falls = straight.clone().lerp(straight.clone().applyQuaternion(bodied), 0.35);
        // Without anything to hold he makes fists before his breast.
        if (goal.on === "grip") return { at: new Vector3(...rig.point("chest", [s * 0.5, 0.98, 0.46])), turn: null };
        return { at: shoulder.add(falls).add(new Vector3(0.012 * drift(time, seed + s, 0.25), 0, 0.03 * drift(time, seed + 2 + s, 0.22))), turn: null };
      };
      if (act === "run") {
        const pump = Math.sin((trod / GAITS.run.long + (s > 0 ? 0.5 : 0)) * Math.PI * 2);
        return { at: new Vector3(...rig.point("chest", [s * (0.56 - 0.08 * Math.max(0, pump)), 0.94 + 0.2 * Math.max(0, pump), 0.24 + 0.36 * pump])), turn: null };
      }
      const keys = HANDS[act] ?? HANDS.idle!;
      const next = keys.findIndex(([at]) => at > late);
      if (next === 0 || keys.length === 1) return place(keys[0]![1]);
      if (next < 0) return place(keys[keys.length - 1]![1]);
      const [[t0, a], [t1, b]] = [keys[next - 1]!, keys[next]!];
      const [p, q, k] = [place(a), place(b), smooth(t0, t1, late)];
      const at = p.at.lerp(q.at, k);
      return p.turn && q.turn ? { at, turn: p.turn.slerp(q.turn, k) } : { at, turn: p.turn ?? q.turn, much: p.turn ? 1 - k : k };
    })();
    // Nobody's arm gets longer: the last of it is only leant into.
    const from = new Vector3(...rig.point("chest", SHOULDER(s)));
    const reach = own.at.clone().sub(from);
    const [far, most] = [reach.length(), 0.84];
    if (far > most * 0.9) own.at.copy(from).add(reach.multiplyScalar((most * 0.9 + most * 0.1 * (1 - Math.exp(-(far - most * 0.9) / (most * 0.1)))) / far));
    const elbow = new Vector3(s * 1.4, 0.9, -0.5).applyQuaternion(bodied).add(from);
    rig.reach(`arm${s}`, `fore${s}`, WRIST(s), [own.at.x, own.at.y, own.at.z], [elbow.x, elbow.y, elbow.z]);
    // However the forearm is turned about itself, the hand goes on along it.
    const joint = whereIs(rig, `fore${s}`);
    const [e, w] = [rig.bones[rig.at(`fore${s}`)]!.at, WRIST(s)];
    const [model, now] = [new Vector3(w[0] - e[0], w[1] - e[1], w[2] - e[2]).normalize(), own.at.clone().sub(joint.at).normalize()];
    const along = new Quaternion().setFromUnitVectors(model, now);
    rig.turns[rig.at(`hand${s}`)]!.copy(joint.turn.invert().multiply(own.turn ? along.slerp(own.turn, own.much ?? 1) : along));
    const curl = act === "run" ? 1.1 : act === "idle" ? 0.12 + 0.14 * Math.max(0, drift(time, seed + s * 3, 0.4)) : cases === 0 && !FISTS[act] ? 1.1 : FISTS[act] ? flow(FISTS[act], t) : 0.22;
    rig.turn(`fist${s}`, 0, 0, -s * curl);
  }
}

// ---------- Luggage ----------

/** Where they come to lie around him, the lowest first; the topmost one sits on his cap. */
const HEAP: readonly Placed[] = [placed([0.68, 0.55, -0.16], [0, 0.35, 1.36]), placed([-0.05, 0.4, 0.62], [0.12, 0.16, -0.06]), placed([-0.78, 0.14, 0.26], [0, 0.9, 0.02])];

function luggage(rig: Rig, act: string, t: number, cases: number, held: number | null, heaves: number): void {
  if (held !== null) {
    const stood = whereIs(rig, `case${held}`);
    const drawn = on(rig, "chest", ...LIFTED);
    if (act === "heave") {
      const k = ease(0.17, 0.5, t);
      const one = between(stood, drawn, k);
      one.at.y += 0.16 * Math.sin(Math.PI * smooth(0.14, 0.48, t));
      // At the top it still trembles in his hands.
      one.turn.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.02 * smooth(0.6, 0.8, t) * Math.sin(t * 47)));
      puts(rig, `case${held}`, one);
    } else puts(rig, `case${held}`, between(drawn, on(rig, "chest", ...OUT), smooth(0, LEAVES, t)));
  }
  if (act !== "buried") return;
  for (let i = 0; i < cases; i++) {
    const stood = i === cases - 1 && cases > 0 ? between(whereIs(rig, `case${i}`), on(rig, "chest", ...LIFTED), 1 - smooth(0, 0.08, t)) : whereIs(rig, `case${i}`);
    const lies = i === 3 ? on(rig, "head", [0.02, 1.61, 0.42], [-0.1, 0.2, 0.1]) : HEAP[i]!;
    const [from, to] = [0.03 + 0.035 * (cases - 1 - i), 0.3 + 0.035 * (cases - 1 - i)];
    const k = smooth(from, to, t) ** 1.5;
    const one = between(stood, lies, k);
    one.at.y += 0.2 * Math.sin(Math.PI * k) + 0.05 * Math.abs(Math.sin((t - to) * 14)) * Math.exp(-Math.max(0, t - to) * 9) * (t > to ? 1 : 0);
    // What leans on him goes with him.
    if (i < 2) one.turn.premultiply(new Quaternion().setFromAxisAngle(new Vector3(i, 0, 1 - i), (i ? -0.09 : -0.1) * heaves * k));
    if (i < 2) one.at.y += 0.045 * heaves * k;
    // And off with it: outwards and up, until it bursts.
    const off = smooth(1.82, BURIED.off, t) ** 2;
    one.at.add(new Vector3([0.5, 0.05, -0.5, 0][i]! * off, [0.25, 0.3, 0.3, 0.5][i]! * off, [0, 0.5, 0.15, 0.1][i]! * off));
    puts(rig, `case${i}`, one);
  }
}

// ---------- All of him ----------

const RISES: Curve = [[0, -2.5], [0.2, -2.1], [0.78, 0.02], [0.9, 0]];
const clampTo = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, trod = moment.way, turning = 0, surge } = moment;
  const load = moment.own as Load | undefined;
  const gone = act === "run" ? 0 : (act === "toss" && t >= LEAVES) ? 3 : act === "buried" && t >= BURIED.off ? 0 : 4;
  const cases = load?.cases ?? gone;
  const held = cases > 0 && (act === "heave" || (act === "toss" && t < LEAVES)) ? cases - 1 : null;
  const stance = stanceOf(act, t);
  const sunk = act === "rise" ? flow(RISES, t) : 0;
  const goes = act === "walk" || act === "run" || act === "ram" ? GAITS[act] : null;
  const phase = goes ? (trod / goes.long) * Math.PI * 2 : 0;
  const breath = Math.sin(time * 1.9 + seed);

  // Every so often he hitches it all up again, from the knees.
  const hitch = act === "idle" ? flow([[3.1, 0], [3.42, 1], [3.6, -0.5], [3.8, 0.12], [4.05, 0]], t % 5.2) : 0;
  const settles = act === "rise" ? flow([[0.74, 0], [0.92, -0.11], [1.2, 0]], t) : 0;
  // Under his luggage he heaves at it, three times, each time harder.
  const heaves = act === "buried" ? flow([[0.62, 0], [0.8, 0.5], [0.98, 0], [1.1, 0.8], [1.3, 0], [1.42, 1.1], [1.64, 0]], t) : 0;
  const weight = act === "heave" ? 0.004 * Math.sin(t * 51) * smooth(0.6, 0.8, t) : act === "windup" ? 0.006 * Math.sin(t * 44) * smooth(0.45, 0.6, t) : 0;
  const bob = goes ? (act === "walk" ? -0.045 : -0.05) - (act === "walk" ? 0.022 : 0.035) * Math.cos(phase * 2 - 0.9) : 0;
  const up = stance.up + sunk + settles + bob - 0.07 * Math.max(0, hitch) + 0.02 * Math.max(0, -hitch) + 0.075 * heaves + (goes ? 0 : 0.006 * breath);
  const roll = goes ? (act === "walk" ? 0.055 : 0.04) * Math.sin(phase + 0.5) : 0.012 * drift(time, seed, 0.18);
  const twist = goes ? 0.09 * Math.sin(phase + 1.6) : 0.02 * drift(time, seed + 4, 0.15);
  const push = surge ? clampTo(surge.ahead * 0.008, 0.1) : 0;
  rig.move("hips", goes ? 0.022 * Math.sin(phase + 0.4) : 0.01 * drift(time, seed + 1, 0.2), up, stance.forth + weight);
  rig.turn("hips", stance.lean + push * 0.5 + 0.05 * Math.max(0, hitch), twist * 0.6, roll + 0.07 * heaves * Math.sin(t * 5));
  rig.turn("chest", stance.chest + push + 0.018 * breath * (goes ? 0 : 1) + 0.1 * Math.max(0, hitch) - 0.05 * Math.max(0, -hitch) - 0.1 * heaves, -twist * 1.5, -roll * 0.5 + weight);

  // The tower is late for everything he does, and the higher the later.
  const total = (at: number): number => {
    const one = stanceOf(act, at);
    return one.lean + one.chest;
  };
  const drag = acts[act]?.loops ? 0 : clampTo(swing(total, t, { hz: 2.1, damp: 0.34 }) - total(t), 0.5);
  const [sway, nods] = goes ? [0.045 * Math.sin(phase - 0.5), 0.03 * Math.sin(phase * 2 + 0.6)] : [0.014 * drift(time, seed + 6, 0.24), 0];
  rig.turn("rack", stance.rack + drag * 0.22 + nods - push * 1.4 + 0.05 * hitch, 0, sway - clampTo(turning * 0.03, 0.08));
  for (let i = 0; i < CASES.length; i++) {
    const above = i + 1;
    if (i >= cases) {
      // Those above it go with it.
      rig.size(`case${i}`, i === cases ? 1e-4 : 1);
      continue;
    }
    const hops = i > 0 ? 0.012 * above * Math.max(0, -hitch) + (goes ? 0.007 * Math.max(0, Math.sin(phase * 2 + 0.2 * i)) : 0) : 0;
    rig.move(`case${i}`, 0, hops, 0);
    rig.turn(`case${i}`, drag * 0.07 + nods * 0.3 + 0.012 * hitch * above, 0.02 * drift(time, seed + 9 + i, 0.2), sway * 0.35 + (goes ? 0.012 * Math.sin(phase - 0.6 - i * 0.7) : 0));
  }

  // Whatever his back does, he looks out from under it.
  const bent = stance.lean + stance.chest;
  const looks = act === "guard" ? 0.3 * drift(time, seed + 11, 0.16) : act === "idle" ? 0.22 * drift(time, seed + 11, 0.1) : 0;
  const falls = act === "buried" ? flow([[0.2, 0], [0.42, 0.5], [0.6, 0.25], [1.75, 0.35], [1.95, -0.3], [2.4, 0]], t) : act === "death" ? flow([[0.1, -0.4], [0.5, 0.5], [1.4, 0.7]], t) : act === "crash" || act === "stagger" ? 0.4 * flow([[0, 0], [0.12, -1], [0.35, 1], [0.6, -0.4], [0.9, 0]], t) : 0;
  rig.turn("head", -bent * (act === "death" ? 0.2 : 0.5) + falls + 0.02 * breath + 0.1 * Math.max(0, hitch), looks, 0.03 * drift(time, seed + 12, 0.2) + (act === "crash" || act === "buried" ? 0.12 * Math.sin(t * 5) * (1 - smooth(1.2, 1.7, t)) : 0));
  rig.turn("cap", act === "crash" || act === "stagger" || act === "buried" ? 0.22 * smooth(0.05, 0.2, t) * (1 - smooth(1.1, 1.6, t)) : 0);

  // Only now, for one of them comes to lie on his head.
  luggage(rig, act, t, cases, held, heaves);

  // The coat hangs down from his belt however far he bends, and spreads on the floor when he sits.
  const high = 0.8 + up - sunk;
  const lags = goes ? 0.06 * Math.sin(phase * 2 + 2) + (act === "walk" ? 0.05 : 0.2) : act === "toss" ? -0.2 * smooth(0.05, 0.2, t) * (1 - smooth(0.3, 0.5, t)) : 0;
  rig.turn("skirt", -stance.lean * 0.78 + lags, -twist * 0.6, -roll * 0.6 + (goes ? 0.03 * Math.sin(phase - 0.8) : 0));
  legs(rig, act, t, sunk, moment);
  // His knees push it out before him, so that no leg comes through the cloth.
  const skirt = whereIs(rig, "skirt");
  const back = skirt.turn.clone().invert();
  const pushed = SIDES.map((s) => {
    const thigh = new Vector3(...rig.point(`shin${s}`, KNEE(s))).sub(skirt.at).applyQuaternion(back);
    return (thigh.z + 0.19) / 0.375;
  });
  // Softly the larger of the three, or the hem would jump from one knee to the other.
  const deep = Math.log(Math.exp(9) + Math.exp(9 * pushed[0]!) + Math.exp(9 * pushed[1]!)) / 9;
  // Longer by half of that and forward by the other half, so that nothing sticks out behind him.
  const long = Math.min(1.4, 1 + (deep - 1) / 2);
  // Where it leans, one side of the hem is lower than its middle.
  const leant = Math.sin(Math.abs(stance.lean * 0.22 + lags)) * 0.44 * long;
  const tall = Math.min(1, Math.max(0.2, (high - 0.035 - leant) / 0.5));
  const spread = 1 + (1 - tall) * 0.3;
  rig.size("skirt", spread, tall, Math.max(spread, long));
  rig.move("skirt", 0, 0, 0.375 * (long - 1));

  arms(rig, act, t, sunk, cases, held, moment);
}

/** The badge flares as he bares it. What glows in the seams of his luggage says when it is going to hurt. */
export function glow(act: string, t: number): Glow {
  const flares = 1.9 + 0.35 * Math.sin(t * 19);
  const weak = act === "heave" ? lerp(0.8, flares, smooth(BARES - 0.1, BARES + 0.08, t)) : act === "toss" ? lerp(2, 1.2, smooth(LEAVES, 0.3, t)) : act === "buried" ? 1.7 + 0.3 * Math.sin(t * 9) : act === "rest" || act === "spent" || act === "crash" || act === "stagger" ? 1.35 : act === "guard" || act === "walk" || act === "windup" || act === "ram" ? 0.7 : 1.05;
  const threat = act === "heave" ? 1.6 * smooth(0.4, HEAVE, t) : act === "toss" ? 1.4 * (1 - smooth(0.1, 0.3, t)) : act === "windup" ? 1.9 * smooth(0.2, 0.7, t) : act === "ram" ? 1.9 : act === "spent" ? 1.9 * (1 - smooth(0, 0.3, t)) : 0.08;
  const gone = act === "death" ? smooth(0.55, 1.4, t) : 0;
  return { weak: weak * (1 - gone), threat: threat * (1 - gone), gone };
}
/** Long where he calms down, next to nothing where an act goes on in the one after it. */
const LEADS: Readonly<Record<string, number>> = { idle: 0.35, guard: 0.32, walk: 0.3, run: 0.3, heave: 0.16, windup: 0.16, toss: 0.03, ram: 0.1, rest: 0.06, spent: 0.08, crash: 0.08, buried: 0.07, flinch: 0.12, stagger: 0.1, death: 0.14, rise: 0.05 };
export const blend = (act: string): number => LEADS[act] ?? 0.12;
