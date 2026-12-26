import { Matrix4, Quaternion, Vector3 } from "three";
import { type Place, spineOf, type Stance, type Vec, WHEN } from "../../../src/levels/foes/leviathan";
import { hex, type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, lerp, type Part, type Rig, smooth, through } from "../../arena/creatures/rig";
import { away, C, fin, type Lay, plate, row, tube } from "./leviathan-body";

/**
 * The Leviathan's hind part, tail first: what flies over the deck in its `coil`, falls on it, rolls on and is drawn off
 * again. A creature of its own, drawn with `createHerd`. Its y = 0 is the deck; it looks along +z and lies along x, and
 * the tail goes from -x to +x. Its one act, `crash`, runs on the attack's own seconds (`WHEN.coil`).
 */

const PIECES = 28;
const STEP = 1.2;
const LONG = PIECES * STEP;
/** Metres of tail that hang down beyond the end of the curve once it is over. */
const BEYOND = 2.6;
/** Where a piece of a body is modelled when it lies along no curve: straight up from the ground, head's end above. */
export const straight = (foot: Vec3, k: number, to: number): Lay => (down, left, front) => [foot[0] + left * k, foot[1] + (to - down) * k, foot[2] + front * k];

/** The turn that takes "straight up, belly to the front" to a place's own ways. */
const [matrix, x, y, z] = [new Matrix4(), new Vector3(), new Vector3(), new Vector3()];
export const turnOf = ({ up, belly, left }: Place): Quaternion => new Quaternion().setFromRotationMatrix(matrix.makeBasis(x.set(...left), y.set(...up), z.set(...belly)));

/** The tail thins towards its end. */
const thinned = (down: number): number => lerp(0.16, 1, smooth(-0.6, 4.6, Math.max(0, down)));
/** It is thickest behind: lying, it fills the ground that the rules give it. */
const [BROAD, STOUT] = [1.36, 1.08];
const lay: Lay = (down, left, front) => straight([0, 0, 0], 1, LONG)(down, left * thinned(down) * BROAD, front * thinned(down) * STOUT);
const BONES: readonly Bone[] = Array.from({ length: PIECES + 1 }, (_, i) => ({ name: `c${i}`, at: [0, LONG - i * STEP, 0] as Vec3 }));

/** The curve it runs along: a high bow from the water on one side to that on the other, which then comes down along its whole length at once. */
function bow(t: number): Stance["knots"] {
  const { over, falls, sinks, gone: end } = WHEN.coil;
  const down = through([[falls - 0.22, 0], [falls, 1]], t) ** 1.8;
  const off = smooth(sinks, end, t);
  const bounce = through([[falls, 0], [falls + 0.12, 0.42], [falls + 0.3, 0], [falls + 0.42, 0.12], [falls + 0.55, 0]], t);
  const roll = Math.sin(Math.max(0, t - falls) * 7) * 0.12 * (1 - off) * down;
  // It gathers itself a little higher before it comes down, and is lifted off the planks as it is drawn away.
  const top = lerp(4.6, 5.15, smooth(over - 0.1, falls - 0.22, t));
  const middle = lerp(top, 0.5 + bounce + 0.35 * Math.sin(Math.PI * Math.min(1, off * 1.4)), down);
  const at = (side: number): Vec => {
    const far = Math.abs(side);
    // While it lies it rests on the deck as far as this reaches, and hangs down into the water beyond.
    const lying = far < 0.8 ? middle - far * 0.1 : middle - 2.9 * ((far - 0.8) / 0.2) ** 1.4 - 0.1;
    const high = lerp(-3.6, middle, Math.sqrt(1 - far ** 4)) + Math.sin(side * 3 - t * 5) * 0.12 * (1 - far);
    const ripple = lerp(0.3, 0.1, down) * Math.sin(side * 4.4 + 1 + t * 1.7) * lerp(0.6, 1, down);
    return [side * 9, lerp(high, lying + 0.22 * Math.sin(side * 7 + t * 2) * (1 - far) * down, down), ripple + roll * (1 - far)];
  };
  return [at(-1), at(-0.74), at(-0.38), at(0), at(0.38), at(0.74), at(1)];
}
/** How far the tail has come: 0 still under water, 1 hanging down on the far side. */
function comeOver(t: number): number {
  const { locks, over, sinks, gone: end } = WHEN.coil;
  const k = Math.max(0, Math.min(1, (t - locks) / (over - locks)));
  return lerp(k, k * k * (3 - 2 * k), 0.7) * (1 - Math.max(0, Math.min(1, (t - sinks) / (end - sinks))) ** 1.7);
}
/** Where the joints of all pieces are, the tail's end first. */
function placesAt(t: number): Place[] {
  const spine = spineOf({ knots: bow(t) });
  const back = (1 - comeOver(t)) * (spine.long + BEYOND + 0.6) - BEYOND;
  return BONES.map((_, i) => {
    const down = back + i * STEP;
    const place = spine.at(Math.max(0, down));
    return down >= 0 ? place : { ...place, p: place.p.map((v, n) => v - place.up[n]! * down) as unknown as Vec };
  });
}
/** Where the end of its tail is, in its own metres, and whether it is in the air. */
export const tailAt = (t: number): Vec => placesAt(t)[0]!.p;

/** Whether a point is inside of it while it falls: told in its own metres, as left, up and front. */
export const within = (t: number, [left, up, front]: Vec, much = 1): boolean => placesAt(t).some(({ p }, i, all) => {
  const next = all[Math.min(all.length - 1, i + 1)]!.p;
  return [0, 0.5].some((k) => Math.hypot(lerp(p[0], next[0], k) - left, lerp(p[1], next[1], k) - up, lerp(p[2], next[2], k) - front) < much);
});

/** The end of the tail: two torn blades on ribs, as red as the frills. */
function fluke(mesh: PaintMesh): void {
  const [red, dark, rib]: Look[] = [{ color: hex("#b5432f"), id: 30 }, { color: hex("#6e211c"), id: 31 }, { color: C.scale[2], id: 20 }] as Look[];
  const at = (side: number, up: number, out: number, thick = 0): Vec3 => [thick, LONG + up, side * out];
  for (const side of [1, -1]) {
    const line = [at(side, -0.9, 0.12), at(side, -0.5, 0.62), at(side, 0.1, 0.55), at(side, 0.75, 0.86), at(side, 0.8, 0.42), at(side, 1.5, 0.5), at(side, 0.95, 0.02)];
    for (let i = 0; i < line.length - 1; i++) for (const face of [1, -1]) away(mesh, [-face * 3, LONG, 0], at(side, -0.2, 0.05, face * 0.05), line[i]!, line[i + 1]!, i % 2 ? dark! : red!);
    for (const [up, out] of [[-0.5, 0.62], [0.75, 0.86], [1.5, 0.5]] as const) for (const face of [1, -1]) {
      away(mesh, [-face * 3, LONG, 0], at(side, -0.45, 0.06, face * 0.07), at(side, -0.25, 0.1, face * 0.07), at(side, up, out, face * 0.02), rib!);
    }
  }
}

export const coil: Creature = {
  name: "leviathan-coil", height: 5, shadow: 2, bones: BONES,
  parts() {
    const parts: Part[] = [];
    for (let i = 0; i < PIECES; i++) {
      const [skin, fins] = [new PaintMesh(), new PaintMesh()];
      const from = i * STEP;
      tube(skin, lay, from, from + STEP, 1, i === 0 ? "high" : "none");
      plate(skin, lay, from, from + STEP * 0.5, i * 2);
      plate(skin, lay, from + STEP * 0.5, from + STEP, i * 2 + 1);
      row(skin, lay, from + STEP * 0.24, STEP * 0.6, 7, i % 2 === 0, i * 2, 1.5);
      row(skin, lay, from + STEP * 0.74, STEP * 0.6, 7, i % 2 !== 0, i * 2 + 1, 1.5);
      const tall = lerp(0.5, 1, smooth(0, 5, from));
      fin(fins, lay, from, from + STEP * 0.52, 0, (0.36 + (i % 3) * 0.05) * tall, 0.86, i * 2);
      fin(fins, lay, from + STEP * 0.5, from + STEP * 1.02, 0, (0.3 + (i % 2) * 0.09) * tall, 0.86, i * 2 + 1);
      if (i === 0) fluke(skin);
      const bend = ([, high]: Vec3): { bone: string; share: number } => ({ bone: `c${i + 1}`, share: Math.max(0, Math.min(1, (LONG - from - high) / STEP)) });
      parts.push({ bone: `c${i}`, mesh: skin, bend }, { bone: `c${i}`, lit: "threat", mesh: fins, bend });
    }
    return parts;
  },
  acts: { crash: { seconds: WHEN.coil.gone, loops: false } },
  pose: (rig, _, t) => lie(rig, placesAt(t)),
  glow: (_, t) => ({ weak: 1, threat: 0.15 + 1.6 * smooth(WHEN.coil.locks, WHEN.coil.over, t) * (1 - smooth(WHEN.coil.sinks - 0.3, WHEN.coil.gone, t)), gone: 0 }),
};

/** Lays all bones at their places: its back is up, whichever way it runs, and rolls a little from piece to piece. */
function lie(rig: Rig, places: readonly Place[]): void {
  const [up, back] = [new Vector3(), new Vector3()];
  places.forEach((place, i) => {
    up.set(...place.up);
    back.set(0, 1, 0).addScaledVector(up, -up.y);
    // Where it goes straight up or down, its back is on the outside of the bow.
    if (back.lengthSq() < 0.02) back.set(Math.sign(place.p[0]), 0, 0).addScaledVector(up, -Math.sign(place.p[0]) * up.x);
    const belly = back.normalize().applyAxisAngle(up, 0.28 * Math.sin(i * 1.3)).negate();
    const left = up.clone().cross(belly);
    const { at, name } = BONES[i]!;
    rig.move(name, place.p[0] - at[0], place.p[1] - at[1], place.p[2] - at[2]);
    rig.turns[rig.at(name)]!.copy(turnOf({ ...place, belly: belly.toArray() as unknown as Vec, left: left.toArray() as unknown as Vec }));
  });
}
