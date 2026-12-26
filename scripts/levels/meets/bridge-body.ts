import { Matrix4, Quaternion, Vector3 } from "three";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Creature, Part } from "../../arena/creatures/rig";
import { fin, type Lay, plate, row, tube } from "../creatures/leviathan-body";
import type { P3 } from "./camera";

/** All of the Leviathan that is not its neck: a body without end that runs along any path, piece after piece, its back away from the path's middle. */

const PIECES = 40;
const PIECE = 1.2;
/** So far down the body all pieces have the girth of its middle. */
const GIRTH = 9;
const TALL = PIECES * PIECE;
/** Metres of it that one of them covers when it is drawn at its own size. */
export const LONG = TALL;
const lay: Lay = (down, left, front) => [left, TALL - (down - GIRTH), front];

export interface Path {
  long: number;
  /** The place `far` metres from its beginning, and which way its back looks there. */
  at(far: number): { p: P3; back: P3 };
}
/** A path through many points that lie close to one another. */
export function pathOf(count: number, point: (k: number) => { p: P3; back: P3 }): Path {
  const all = Array.from({ length: count + 1 }, (_, i) => point(i / count));
  const fars = [0];
  for (let i = 1; i <= count; i++) fars.push(fars[i - 1]! + Math.hypot(...([0, 1, 2] as const).map((n) => all[i]!.p[n] - all[i - 1]!.p[n])));
  const long = fars[count]!;
  return {
    long,
    at(far) {
      let [low, high] = [0, count];
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (fars[middle]! <= far) low = middle;
        else high = middle;
      }
      const [a, b] = [all[low]!, all[high]!];
      // Beyond its ends it goes on straight.
      const k = (far - fars[low]!) / Math.max(1e-6, fars[high]! - fars[low]!);
      const mix = (p: P3, q: P3): P3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
      return { p: mix(a.p, b.p), back: far < 0 || far > long ? a.back : mix(a.back, b.back) };
    },
  };
}

/** Where the next one that is put lies: its foremost end `far` along the path, `size` times as thick as in the fight; `nose` metres of it run out to a point, and all of it `low` metres deeper. */
export const course: { path: Path | null; far: number; size: number; nose: number; low: number } = { path: null, far: 0, size: 1, nose: 0, low: 0 };

export const body: Creature = {
  name: "leviathan-body", height: 4, shadow: 0, rim: 0.42,
  bones: Array.from({ length: PIECES + 1 }, (_, i) => ({ name: `b${i}`, at: [0, TALL - i * PIECE, 0] as Vec3 })),
  parts() {
    const parts: Part[] = [];
    for (let i = 0; i < PIECES; i++) {
      const [skin, fins] = [new PaintMesh(), new PaintMesh()];
      const [from, own] = [GIRTH + i * PIECE, i % 4];
      tube(skin, lay, from, from + PIECE, 1, i === 0 ? "high" : "none");
      plate(skin, lay, from, from + PIECE * 0.5, own * 2);
      plate(skin, lay, from + PIECE * 0.5, from + PIECE, own * 2 + 1);
      row(skin, lay, from + PIECE * 0.24, PIECE * 0.6, 7, i % 2 === 0, own * 2 + 4, 1.5);
      row(skin, lay, from + PIECE * 0.74, PIECE * 0.6, 7, i % 2 !== 0, own * 2 + 5, 1.5);
      fin(fins, lay, from, from + PIECE * 0.55, 0, 0.74 + (own % 2) * 0.16, 0.92, own * 2, 0.1);
      fin(fins, lay, from + PIECE * 0.5, from + PIECE * 1.04, 0, 0.6 - (own % 2) * 0.08, 0.92, own * 2 + 1, 0.1);
      const bend = ([, high]: Vec3): { bone: string; share: number } => ({ bone: `b${i + 1}`, share: Math.max(0, Math.min(1, (TALL - i * PIECE - high) / PIECE)) });
      parts.push({ bone: `b${i}`, mesh: skin, bend }, { bone: `b${i}`, lit: "threat", mesh: fins, bend });
    }
    return parts;
  },
  acts: { idle: { seconds: 1, loops: true } },
  pose(rig) {
    const { path, far, size, nose, low } = course;
    const [up, belly, left, matrix] = [new Vector3(), new Vector3(), new Vector3(), new Matrix4()];
    for (let i = 0; i <= PIECES; i++) {
      const name = `b${i}`;
      const here = far - i * PIECE * size;
      if (!path) {
        rig.size(name, 1e-4);
        continue;
      }
      const { p, back } = path.at(here);
      const [ahead, behind] = [path.at(here + 0.4).p, path.at(here - 0.4).p];
      up.set(ahead[0] - behind[0], ahead[1] - behind[1], ahead[2] - behind[2]).normalize();
      belly.set(-back[0], -back[1], -back[2]);
      belly.addScaledVector(up, -belly.dot(up)).normalize();
      rig.move(name, p[0], p[1] - low - (TALL - i * PIECE), p[2]);
      rig.turns[rig.at(name)]!.copy(new Quaternion().setFromRotationMatrix(matrix.makeBasis(left.crossVectors(up, belly), up, belly)));
      const thin = nose > 0 ? Math.sqrt(Math.max(0.0025, Math.min(1, (i * PIECE * size) / nose))) : 1;
      rig.size(name, size * thin, size, size * thin);
    }
  },
  // `reach` is how far its fins glow.
  glow: (_act, _t, { reach = 1 }) => ({ weak: 1, threat: reach, gone: 0 }),
};
