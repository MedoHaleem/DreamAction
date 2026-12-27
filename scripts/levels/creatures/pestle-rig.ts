// The list goes first: a foe that is loaded before the list of all foes finds it half made.
import "../../../src/levels/foes";
import { Matrix4, Quaternion, Vector3 } from "three";
import { cross, norm, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, lerp, type Rig } from "../../arena/creatures/rig";
import { SIDES } from "./terror-kit";

/** The bones of the Pestle, and how its hands and feet find their places. Metres; measured in `docs/campaign/reference/views/nightmare-pestle/parts.json`. */

export const HIGH = 2;
/** The point the bowl tips about, low in its foot, and the one its powder heaps up from. */
export const BOWL: Vec3 = [0, 0.4, 0];
export const HEAP: Vec3 = [0, 1.38, 0];
/** The middle of the eyeball; its lids turn about it. */
export const EYE: Vec3 = [0, 0.97, 0.55];

export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: Vec3, b: Vec3): Vec3 => add(a, b, -1);
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------- The pestle, and hands that hold something ----------

/** Where the pestle stands as modelled: its lower tip. */
export const STAFF: Vec3 = [0.79, 0, 0.55];
/**
 * A hand from what it holds: `out` leads from there to its palm, `forth` is the way its fingers go before they close.
 * Its wrist lies `WRIST` from the middle of its grip.
 */
export interface Grip { at: Vec3; out: Vec3; forth: Vec3 }
export const WRIST = { out: 0.15, back: 0.2 } as const;
export const wristOf = ({ at, out, forth }: Grip): Vec3 => add(add(at, out, WRIST.out), forth, -WRIST.back);

interface Arm { shoulder: Vec3; elbow: Vec3; wrist: Vec3; grip: Grip }
const SHOULDER = (s: number): Vec3 => [s * 0.79, 1.035, 0];
const held: Grip = { at: [STAFF[0], 1.25, STAFF[2]], out: [1, 0, 0], forth: [0, 0, 1] };
/** The right hand hangs, closed, a little before its side. */
export const HANGS = { wrist: [-0.955, 0.46, 0.06] as Vec3, out: [-1, 0, 0] as Vec3, forth: norm([0.06, -0.93, 0.36]) };
export const ARMS: Readonly<Record<1 | -1, Arm>> = {
  1: { shoulder: SHOULDER(1), elbow: [1, 0.9, -0.23], wrist: wristOf(held), grip: held },
  [-1]: { shoulder: SHOULDER(-1), elbow: [-0.9, 0.73, -0.1], wrist: HANGS.wrist, grip: { at: add(add(HANGS.wrist, HANGS.out, -WRIST.out), HANGS.forth, WRIST.back), out: HANGS.out, forth: HANGS.forth } },
};
const far = (a: Vec3, b: Vec3): number => Math.hypot(...sub(a, b));
/** From shoulder to elbow; from elbow to wrist with the rod pushed home, and how much further it slides out of its cuff. */
export const UPPER = far(ARMS[-1].shoulder, ARMS[-1].elbow);
export const FORE = 0.37;
export const SLIDES = 0.48;

// ---------- Legs ----------

export interface Paw { name: string; turn: number; hip: Vec3; ankle: Vec3 }
const about = (turn: number, r: number, y: number): Vec3 => [Math.sin(turn) * r, y, Math.cos(turn) * r];
/** Two in front and one behind. */
export const PAWS: readonly Paw[] = ([["1", 0.96], ["-1", -0.96], ["0", Math.PI]] as const).map(([name, turn]) => ({ name, turn, hip: about(turn, 0.36, 0.47), ankle: about(turn, 0.44, 0.09) }));

export const bones: readonly Bone[] = [
  { name: "bowl", at: BOWL }, { name: "heap", parent: "bowl", at: HEAP }, { name: "eye", parent: "bowl", at: EYE },
  { name: "lid1", parent: "eye", at: EYE }, { name: "lid-1", parent: "eye", at: EYE },
  { name: "pestle", at: STAFF },
  ...SIDES.flatMap((s): Bone[] => {
    const { shoulder, elbow, wrist } = ARMS[s];
    return [{ name: `arm${s}`, parent: "bowl", at: shoulder }, { name: `fore${s}`, parent: `arm${s}`, at: elbow }, { name: `sleeve${s}`, parent: `fore${s}`, at: wrist }, { name: `rod${s}`, parent: `fore${s}`, at: wrist }, { name: `hand${s}`, parent: `rod${s}`, at: wrist }];
  }),
  ...PAWS.flatMap(({ name, hip, ankle }): Bone[] => [{ name: `leg${name}`, parent: "bowl", at: hip }, { name: `shin${name}`, parent: `leg${name}`, at: ankle }, { name: `paw${name}`, at: ankle }]),
];

// ---------- Turning bones to where they shall point ----------

const v3 = (p: Vec3): Vector3 => new Vector3(...p);
/** A frame of two directions: the first is kept, the second only as far as it stands across it. */
function frame(way: Vec3, side: Vec3): Quaternion {
  const x = v3(way).normalize();
  const z = x.clone().cross(v3(side)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
}
const turnOf = (rig: Rig, bone: string | number): Quaternion => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(rig.world(bone)));
/** Turns a bone so that what was modelled along `from` and `beside` lies along `to` and `toSide` in the creature's own metres. */
function lead(rig: Rig, bone: string, from: Vec3, beside: Vec3, to: Vec3, toSide: Vec3): void {
  const parent = rig.bones[rig.at(bone)]!.parent;
  const world = frame(to, toSide).multiply(frame(from, beside).invert());
  rig.turns[rig.at(bone)]!.copy(parent === undefined ? world : turnOf(rig, parent).invert().multiply(world));
}

/** Brings a hand to its grip: shoulder and elbow bend, and the rod slides out of its cuff as far as it is needed. `pole` is where the elbow points. */
export function reachFor(rig: Rig, s: 1 | -1, grip: Grip, pole: Vec3 = [s * 0.8, 0, -0.9]): void {
  const { shoulder, elbow, wrist, grip: own } = ARMS[s];
  const e = rig.world(`arm${s}`).elements;
  const root: Vec3 = [e[12]!, e[13]!, e[14]!];
  const goal = wristOf(grip);
  const way = sub(goal, root);
  const gap = Math.hypot(...way);
  // Soft, so that nothing clicks as the rod begins to slide.
  const need = gap / 0.94 - UPPER - FORE;
  const fore = FORE + Math.min(SLIDES, 0.5 * (need + Math.hypot(need, 0.09)));
  const reach = Math.min(Math.max(gap, Math.abs(fore - UPPER) + 0.02), (UPPER + fore) * 0.995);
  const on = norm(way);
  const side = norm(add(pole, on, -dot(pole, on)));
  const along = (UPPER * UPPER - fore * fore + reach * reach) / (2 * reach);
  const bend = add([on[0] * along, on[1] * along, on[2] * along], side, Math.sqrt(Math.max(0, UPPER * UPPER - along * along)));
  const rest = sub([on[0] * reach, on[1] * reach, on[2] * reach], bend);
  const [first, second] = [sub(elbow, shoulder), sub(wrist, elbow)];
  const out: Vec3 = [s, 0, 0];
  const across = norm(cross(on, side));
  const beside = norm(cross(norm(sub(wrist, shoulder)), norm(sub(elbow, shoulder))));
  lead(rig, `arm${s}`, first, Math.hypot(...beside) > 0.1 ? beside : out, bend, across);
  lead(rig, `fore${s}`, second, beside, rest, across);
  const more = fore - Math.hypot(...second);
  const n = norm(second);
  // The thinner tube comes first, and draws the other after it.
  rig.move(`rod${s}`, n[0] * more, n[1] * more, n[2] * more);
  const drawn = Math.min(0.29, 0.52 * more);
  rig.move(`sleeve${s}`, n[0] * drawn, n[1] * drawn, n[2] * drawn);
  lead(rig, `hand${s}`, own.forth, own.out, grip.forth, grip.out);
}

/** Stands a paw at a place, its toes lifted by `nod`, and leads the leg down to it: the shin slides out of the mane. */
export function stand(rig: Rig, { name, turn, hip, ankle }: Paw, [x, y, z]: Vec3, nod = 0): void {
  const own = `paw${name}`;
  rig.move(own, x, y, z);
  const tip = new Quaternion().setFromAxisAngle(new Vector3(Math.cos(turn), 0, -Math.sin(turn)), nod);
  rig.turns[rig.at(own)]!.copy(tip);
  const e = rig.world(`leg${name}`).elements;
  const goal = add(ankle, [x, y, z]);
  const way = sub(goal, [e[12]!, e[13]!, e[14]!]);
  const side: Vec3 = [Math.cos(turn), 0, -Math.sin(turn)];
  const first = sub(ankle, hip);
  lead(rig, `leg${name}`, first, side, way, side);
  const more = Math.hypot(...way) - Math.hypot(...first);
  const n = norm(first);
  rig.move(`shin${name}`, n[0] * more, n[1] * more, n[2] * more);
}

/** Puts the pestle's lower tip at a place, leaned by `x` forwards and `z` to its right, as `Rig.turn` does. */
export function carry(rig: Rig, at: Vec3, x: number, y: number, z: number): void {
  rig.move("pestle", at[0] - STAFF[0], at[1] - STAFF[1], at[2] - STAFF[2]).turn("pestle", x, y, z);
}
/** The left hand about the pestle, `up` metres above its tip; `roll` turns the palm about it, 0 with the palm on its left. */
export function holds(rig: Rig, up: number, roll = 0): Grip {
  const at = rig.point("pestle", add(STAFF, [0, up, 0]));
  const to = (p: Vec3): Vec3 => norm(sub(rig.point("pestle", add(add(STAFF, [0, up, 0]), p)), at));
  return { at, out: to([Math.cos(roll), 0, -Math.sin(roll)]), forth: to([Math.sin(roll), 0, Math.cos(roll)]) };
}
/** The right hand as it hangs, moved by `shift` and swung forwards by `swing`. */
export function hangs(rig: Rig, shift: Vec3, swing = 0): Grip {
  const [c, s] = [Math.cos(swing), Math.sin(swing)];
  const turned = ([x, y, z]: Vec3): Vec3 => [x, y * c + z * s, z * c - y * s];
  const [forth, out] = [turned(HANGS.forth), HANGS.out];
  const top = ARMS[-1].shoulder;
  const e = rig.world("arm-1").elements;
  const wrist = add(add([e[12]!, e[13]!, e[14]!], turned(sub(HANGS.wrist, top))), shift);
  return { at: add(add(wrist, out, -WRIST.out), forth, WRIST.back), out, forth };
}
/** The right hand about its own rim, `turn` radians from the front to its right. */
export function clutches(rig: Rig, turn: number): Grip {
  const out: Vec3 = [-Math.sin(turn), 0, Math.cos(turn)];
  const p: Vec3 = [out[0] * 0.665, 1.375, out[2] * 0.665];
  const at = rig.point("bowl", p);
  return { at, out: norm(sub(rig.point("bowl", add(p, out)), at)), forth: norm(sub(rig.point("bowl", add(p, [0, 1, 0])), at)) };
}
/** From one grip to another, `k` of the way. */
export const between = (a: Grip, b: Grip, k: number): Grip => {
  const to = (p: Vec3, q: Vec3): Vec3 => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
  return { at: to(a.at, b.at), out: norm(to(a.out, b.out)), forth: norm(to(a.forth, b.forth)) };
};
