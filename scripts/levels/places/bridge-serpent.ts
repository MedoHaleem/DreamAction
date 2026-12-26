import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Quaternion, Matrix4, Vector3 } from "three";
import type { Creature, Part } from "../../arena/creatures/rig";
import { fin, type Lay, plate, row, tube } from "../creatures/leviathan-body";

/**
 * An arch of the Leviathan that stands out of the river beside the way, y = 0 being the water and +z the way it swims. Its
 * body runs through the arch all the time: the pieces slide along it by the length of two, and then it looks as it did before.
 */

const R = 2.75;
const DEEP = 2.6;
const PIECE = 0.78;
const LONG = Math.PI * R + DEEP * 2;
/** One pair more than what is seen, for those that slide in. */
const PIECES = Math.ceil(LONG / PIECE) + 2;
const TALL = PIECES * PIECE;
/** So far down the body all pieces have the girth of its middle. */
const GIRTH = 9;
const lay: Lay = (down, left, front) => [left, TALL - (down - GIRTH), front];

/** A place on the arch, from where the body goes down in front back to where it comes up. */
function place(s: number): { p: Vector3; up: Vector3; belly: Vector3 } {
  const lean = (y: number): number => 0.09 * Math.max(0, y) ** 1.5;
  const [p, up] = [new Vector3(), new Vector3()];
  const a = Math.max(0, Math.min(Math.PI, (s - DEEP) / R));
  // `up` points to the head's end, which is where the body goes.
  if (s < DEEP) {
    p.set(0, s - DEEP, R);
    up.set(0, -1, 0);
  } else if (s > DEEP + Math.PI * R) {
    p.set(0, DEEP + Math.PI * R - s, -R);
    up.set(0, 1, 0);
  } else {
    p.set(0, Math.sin(a) * R * 1.06, Math.cos(a) * R);
    up.set(0, -Math.cos(a) * 1.06, Math.sin(a)).normalize();
  }
  const belly = new Vector3(0, -Math.sin(a), -Math.cos(a));
  p.x += lean(p.y) + 0.16 * Math.sin(s * 0.8);
  belly.addScaledVector(up, -belly.dot(up)).normalize();
  return { p, up, belly };
}

export const arch: Creature = {
  name: "bridge-arch", height: 4.6, shadow: 0,
  bones: Array.from({ length: PIECES + 1 }, (_, i) => ({ name: `a${i}`, at: [0, TALL - i * PIECE, 0] as Vec3 })),
  parts() {
    const parts: Part[] = [];
    for (let i = 0; i < PIECES; i++) {
      const [skin, fins] = [new PaintMesh(), new PaintMesh()];
      const [from, own] = [GIRTH + i * PIECE, i % 2];
      tube(skin, lay, from, from + PIECE, 1);
      plate(skin, lay, from, from + PIECE * 0.5, own * 2);
      plate(skin, lay, from + PIECE * 0.5, from + PIECE, own * 2 + 1);
      row(skin, lay, from + PIECE * 0.24, PIECE * 0.62, 7, true, own * 2 + 4, 1.4);
      row(skin, lay, from + PIECE * 0.74, PIECE * 0.62, 7, false, own * 2 + 5, 1.4);
      fin(fins, lay, from, from + PIECE * 0.55, 0, 0.62 + own * 0.12, 0.92, own * 2, 0.1);
      fin(fins, lay, from + PIECE * 0.5, from + PIECE * 1.04, 0, 0.5 - own * 0.08, 0.92, own * 2 + 1, 0.1);
      const bend = ([, high]: Vec3): { bone: string; share: number } => ({ bone: `a${i + 1}`, share: Math.max(0, Math.min(1, (TALL - i * PIECE - high) / PIECE)) });
      parts.push({ bone: `a${i}`, mesh: skin, bend }, { bone: `a${i}`, lit: "threat", mesh: fins, bend });
    }
    return parts;
  },
  acts: { idle: { seconds: 1.5, loops: true } },
  pose(rig, _act, t) {
    const slides = (t / 1.5) * PIECE * 2;
    const matrix = new Matrix4();
    for (let i = 0; i <= PIECES; i++) {
      const { p, up, belly } = place(i * PIECE - slides);
      const name = `a${i}`;
      rig.move(name, p.x, p.y - (TALL - i * PIECE), p.z);
      rig.turns[rig.at(name)]!.copy(new Quaternion().setFromRotationMatrix(matrix.makeBasis(new Vector3().crossVectors(up, belly), up, belly)));
    }
  },
  glow: (_act, _t, { time, seed }) => ({ weak: 1, threat: 0.95 + 0.25 * Math.sin(time * 2.1 + seed * 1.7), gone: 0 }),
};
/** Where on both sides of its middle the arch meets the water. */
export const FEET = R;
