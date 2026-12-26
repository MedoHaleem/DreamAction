import { CADENZA } from "../../../src/levels/foes/scream-finale";
import { DEATH, STAGGER } from "../../../src/levels/foes/scream";
import { blend, hex, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Bone, type Moment, type Part, type Rig, smooth, through } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { curve, strand } from "./sculpt";

/**
 * The Silent Scream's last form. Face, bodice and jewel stay as they are; the robe is drawn up into a calyx, ribbons fall
 * out of it, and two harps unfold behind her shoulders: a whole harp from shoulder to wrist, and beyond it loose strings
 * like the pinions of a wing. While she still wears her robe all of it lies hidden in her chest, too small to be seen.
 */

const SIDES = [["L", 1], ["R", -1]] as const;
const JOINTS = { harp: [0.62, 2.75, -0.38], fore: [2.2, 4.55, -0.62], tip: [4, 5, -0.72] } as const satisfies Record<string, Vec3>;
/** Ribbons by the heading at which they leave her waist, and how long they are. In front they are short, so that she does not tread on them. */
const RIBBONS = [[0.42, 0.72], [1.02, 0.86], [1.62, 1.05], [2.2, 1.3], [2.78, 1.62], [-2.92, 1.5], [-2.36, 1.4], [-1.78, 1.1], [-1.16, 0.9], [-0.56, 0.68], [0, 0.6]] as const;
const HANG = [[0.3, 1.62, 0.12, 0.03], [0.46, 1.25, 0.2, 0.032], [0.62, 0.85, 0.235, 0.03], [0.86, 0.45, 0.235, 0.026], [1.3, 0.16, 0.2, 0.022], [1.9, 0.07, 0.13, 0.016], [2.45, 0.05, 0.05, 0.012], [2.75, 0.045, 0.008, 0.008]] as const;
const HIDDEN = 1e-3;

export const finaleBones: Bone[] = [
  ...SIDES.flatMap(([name, s]): Bone[] => {
    const at = ([x, y, z]: Vec3): Vec3 => [x * s, y, z];
    return [{ name: `harp${name}`, parent: "bust", at: at(JOINTS.harp) }, { name: `fore${name}`, parent: `harp${name}`, at: at(JOINTS.fore) }, { name: `tipping${name}`, parent: `fore${name}`, at: at(JOINTS.tip) }];
  }),
  { name: "train", parent: "root", at: [0, 1.4, 0] },
  ...RIBBONS.flatMap(([a], i): Bone[] => [
    { name: `ribbon${i}`, parent: "train", at: [Math.sin(a) * 0.3, 1.62, Math.cos(a) * 0.27] },
    { name: `ribbon${i}b`, parent: `ribbon${i}`, at: [Math.sin(a) * 0.86, 0.45, Math.cos(a) * 0.79] },
  ]),
];

const [ink, wood, violet, bronze, brass, gold, ivory] = ["#1a1128", "#3a2246", "#6d4a7c", "#563629", "#a87a3c", "#e0b45c", "#f6e6c4"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const [wine, plum, rose] = ["#6d2039", "#3a1026", "#b45a6c"].map(hex) as [Rgb, Rgb, Rgb];

export function finaleParts(parts: Part[]): void {
  for (const [name, s] of SIDES) {
    const [harp, fore, tip] = ["harp", "fore", "tipping"].map((bone) => piece(parts, `${bone}${name}`, "sculpt")) as [ReturnType<typeof piece>, ReturnType<typeof piece>, ReturnType<typeof piece>];
    const line = (points: readonly (readonly number[])[], steps: number): number[][] => curve(points.map(([x, ...rest]) => [x! * s, ...rest]), steps);
    // Carved wood with a gilt edge along the top of it.
    const carved = (_: number, round: number): Rgb => {
      const top = Math.sin(round * Math.PI * 2);
      return top > 0.4 ? blend(violet, gold, smooth(0.4, 0.95, top)) : blend(ink, blend(wood, violet, 0.5), smooth(-0.9, 0.4, top));
    };
    const front = (): Vec3 => [0, 0.55, 1];
    const neck = line([[0.42, 2.45, -0.34, 0.1, 0.12], [0.72, 2.95, -0.42, 0.13, 0.13], [1.12, 3.65, -0.5, 0.14, 0.12], [1.62, 4.25, -0.57, 0.13, 0.11], [2.24, 4.6, -0.62, 0.11, 0.1]], 2);
    const board = line([[0.5, 2.34, -0.36, 0.08, 0.1], [1.1, 1.98, -0.4, 0.13, 0.11], [1.8, 1.94, -0.46, 0.12, 0.1], [2.48, 2.24, -0.55, 0.075, 0.07], [2.62, 2.56, -0.58, 0.02, 0.03]], 2);
    strand(harp, neck, front, carved, 6);
    strand(harp, board, front, carved, 6);
    // The pillar that closes the frame, and the scroll at the wrist.
    strand(harp, line([[2.24, 4.6, -0.62, 0.07, 0.07], [2.5, 3.6, -0.6, 0.06, 0.06], [2.5, 2.3, -0.56, 0.065, 0.065]], 2), front, (_, round) => blend(bronze, gold, smooth(-0.6, 0.8, Math.sin(round * Math.PI * 2))), 5);
    strand(harp, line([[2.1, 4.5, -0.52, 0.06, 0.05], [2.42, 4.78, -0.5, 0.07, 0.055], [2.6, 4.98, -0.5, 0.06, 0.05], [2.42, 5.1, -0.5, 0.045, 0.04], [2.3, 4.96, -0.48, 0.02, 0.02]], 2), front, () => gold, 5);
    const between = (row: number[][], k: number): number[] => {
      const at = k * (row.length - 1), i = Math.min(row.length - 2, Math.floor(at));
      return row[i]!.map((v, n) => v + (row[i + 1]![n]! - v) * (at - i));
    };
    for (let i = 0; i < 9; i++) {
      const k = 0.16 + i * 0.093;
      const [a, b] = [between(neck, k), between(board, k * 0.98 + 0.02)];
      strand(harp, [[a[0]!, a[1]!, a[2]! + 0.05, 0.024, 0.024], [b[0]!, b[1]!, b[2]! + 0.05, 0.024, 0.024]], front, () => (i % 3 ? gold : ivory), 3);
    }
    const spars = [line([[2.16, 4.55, -0.62, 0.11, 0.1], [2.9, 4.95, -0.68, 0.1, 0.08], [3.5, 5.08, -0.7, 0.085, 0.07], [4.05, 5, -0.72, 0.07, 0.06]], 2), line([[3.95, 5.02, -0.72, 0.075, 0.06], [4.55, 4.8, -0.74, 0.06, 0.05], [5.05, 4.3, -0.76, 0.035, 0.035], [5.3, 3.6, -0.78, 0.006, 0.008]], 2)] as const;
    // Loose strings hang from both, broad enough to be seen as the feathers of a wing, the longest in the middle of it.
    for (const [mesh, spar, count, long] of [[fore, spars[0], 6, 2.35], [tip, spars[1], 5, 1.95]] as const) {
      strand(mesh, spar, front, carved, 6);
      for (let i = 0; i < count; i++) {
        const k = (i + 0.55) / count;
        const [x, y, z] = between(spar, k) as [number, number, number];
        const far = long * (1 - 0.35 * (mesh === tip ? k : 1 - k));
        const out = s * (0.12 + 0.2 * k + (mesh === tip ? 0.2 : 0));
        strand(mesh, [[x, y, z + 0.02, 0.035, 0.02], [x + out * 0.35, y - far * 0.4, z, 0.085, 0.022], [x + out * 0.8, y - far * 0.8, z - 0.05, 0.075, 0.018], [x + out * 1.2, y - far, z - 0.12, 0.008, 0.008]], front,
          (along, round) => blend(blend(brass, gold, 0.5 + 0.5 * Math.sin(round * Math.PI * 2)), along > 0.6 ? violet : ivory, along > 0.6 ? 0.75 * smooth(0.6, 1, along) : 0.55 * smooth(0, 0.4, along)), 4);
      }
    }
  }
  RIBBONS.forEach(([a, long], i) => {
    const [c, d] = [Math.sin(a), Math.cos(a)];
    const swirl = i % 2 ? 0.17 : -0.13;
    const cloth = piece(parts, `ribbon${i}`, "sculpt", (p) => ({ bone: `ribbon${i}b`, share: smooth(0.62, 1.5, Math.hypot(p[0], p[2])) }));
    const line = curve(HANG.map(([r, y, wide, thick], n) => {
      const far = r > 0.62 ? 0.62 + (r - 0.62) * long : r;
      const turn = a + swirl * Math.sin(n * 1.3);
      return [Math.sin(turn) * far, y, Math.cos(turn) * far * 0.92, wide, thick];
    }), 2);
    strand(cloth, line, () => [c, 0.75, d], (along, round) => {
      const top = Math.sin(round * Math.PI * 2);
      return blend(blend(plum, wine, smooth(-0.4, 0.5, top)), i % 2 ? rose : gold, (0.5 * smooth(0.75, 1, Math.abs(Math.cos(round * Math.PI * 2))) + 0.18 * smooth(0.6, 1, along)) * (i % 2 ? 1 : 0.8));
    }, 4);
  });
}

// ---------- Acts ----------

export const FINALE: Readonly<Record<string, Act>> = {
  breaks: { seconds: 7.4, loops: false }, shows: { seconds: 1.4, loops: false },
  float: { seconds: 6, loops: true }, glide: { seconds: 2.6, loops: true }, falter: { seconds: STAGGER, loops: false },
  ...Object.fromEntries(Object.entries(CADENZA).map(([name, { seconds }]) => [name, { seconds, loops: false }])),
};
/** How far she is in her last form, 0..1. She can only fall in it. */
export const turnedInto = (act: string, t: number): number => (act === "breaks" ? smooth(0.9, 2.9, t) : act === "death" || act in FINALE ? 1 : 0);

type Keys = readonly (readonly [second: number, value: number])[];
/** What a wing does: goes up, closes before her, folds at the wrist; and by how much her left one leads. */
interface Wing { up: number; close: number; fold: number }
const { slash, gliss, rondo, tutti } = CADENZA;
const REST: Wing = { up: 0, close: 0, fold: 0.12 };
const WINGS: Readonly<Record<string, { both?: Partial<Record<keyof Wing, Keys>>; left?: Partial<Record<keyof Wing, Keys>>; right?: Partial<Record<keyof Wing, Keys>> }>> = {
  breaks: { both: { up: [[0, -0.5], [3, -0.3], [4.4, 0], [7.4, 0.05]], close: [[0, 0.5], [3, 0.5], [7.4, 0.3]], fold: [[0, 1.5], [3.2, 1.45], [7.4, 1.25]] } },
  shows: { both: { up: [[0, 0.05], [0.22, -0.4], [0.62, 0.7], [0.95, 0.45], [1.4, 0]], close: [[0, 0.3], [0.25, 0.75], [0.65, -0.45], [1.4, 0]], fold: [[0, 1.25], [0.3, 1.4], [0.7, -0.1], [1.4, 0.12]] } },
  // Both high and back; the left one cuts, then the right one; and she bows between them with her wings on the floor.
  slash: {
    both: { up: [[0, 0], [0.5, 0.62], [0.95, 0.72], [slash.warn - 0.08, 0.6]], fold: [[0, 0.12], [0.55, -0.12], [slash.warn, -0.05], [slash.again + 0.25, 0.1], [2.75, 0.5], [3.3, 0.45], [3.85, 0.12]] },
    left: { close: [[0, 0], [0.55, -0.55], [slash.warn - 0.12, -0.6], [slash.warn + 0.12, 1.35], [1.75, 1.1], [2.1, 0.2], [2.7, 0.35], [3.85, 0]], up: [[slash.warn - 0.1, 0.6], [slash.warn + 0.12, -0.42], [1.8, -0.2], [2.2, 0.2], [2.7, -0.5], [3.3, -0.45], [3.85, 0]] },
    right: { close: [[0, 0], [0.55, -0.55], [1.7, -0.45], [slash.again - 0.12, -0.75], [slash.again + 0.12, 1.45], [2.6, 0.7], [3.3, 0.35], [3.85, 0]], up: [[slash.warn, 0.6], [slash.again - 0.1, 0.7], [slash.again + 0.12, -0.45], [2.7, -0.5], [3.3, -0.45], [3.85, 0]] },
  },
  // They come round before her like two harps before a player, and open again string by string.
  gliss: { both: { up: [[0, 0], [0.6, -0.12], [gliss.warn - 0.1, -0.05], [gliss.warn + 0.7, 0.3], [2.6, 0.1], [3.6, 0]], close: [[0, 0], [0.7, 0.85], [gliss.warn - 0.1, 0.95], [gliss.warn + 0.1, 0.55], [gliss.warn + 0.7, -0.35], [2.6, -0.1], [3.6, 0]], fold: [[0, 0.12], [0.7, 0.55], [gliss.warn, 0.5], [gliss.warn + 0.6, -0.1], [3.6, 0.12]] } },
  rondo: { both: { up: [[0, 0], [0.75, -0.55], [rondo.warn - 0.05, -0.6], [rondo.warn + 0.16, 0.25], [1.9, 0.1], [3.1, 0]], close: [[0, 0], [0.8, 0.9], [rondo.warn - 0.05, 1], [rondo.warn + 0.16, -0.5], [2, -0.2], [3.1, 0]], fold: [[0, 0.12], [0.8, 0.9], [rondo.warn + 0.16, -0.15], [3.1, 0.12]] } },
  // She conducts with them: one beat for the organ, one for the chord, one for its echo, and the last bow.
  tutti: {
    both: {
      up: [[0, 0], [1.3, 0.75], [tutti.warn - 0.1, 0.85], [tutti.warn + 0.14, -0.35], [3.2, 0.1], [tutti.cross - 0.1, 0.8], [tutti.cross + 0.14, -0.3], [5.6, 0.25], [tutti.echo - 0.1, 0.55], [tutti.echo + 0.15, -0.55], [8.2, -0.5], [8.9, 0]],
      close: [[0, 0], [1.4, -0.4], [tutti.warn + 0.14, 0.7], [3.2, 0], [tutti.cross - 0.1, -0.55], [tutti.cross + 0.14, 1.15], [5.5, -0.35], [tutti.echo - 0.1, -0.5], [tutti.echo + 0.15, 0.7], [8.2, 0.4], [8.9, 0]],
      fold: [[0, 0.12], [1.4, -0.15], [tutti.warn + 0.2, 0.3], [3.6, 0], [tutti.cross + 0.2, 0.35], [5.6, -0.1], [tutti.echo + 0.2, 0.45], [8.9, 0.12]],
    },
  },
  falter: { both: { up: [[0, 0], [0.2, 0.5], [0.65, -0.75], [1.8, -0.7], [2.7, 0]], close: [[0, 0], [0.65, 0.35], [1.8, 0.3], [2.7, 0]], fold: [[0, 0.12], [0.2, -0.1], [0.7, 0.8], [1.8, 0.7], [2.7, 0.12]] } },
  death: { both: { up: [[0, 0], [0.43, 0.8], [1.44, 0.7], [2.1, -0.75], [DEATH, -0.95]], close: [[0, 0], [0.43, -0.5], [1.44, -0.4], [2.2, 0.7], [DEATH, 1.2]], fold: [[0, 0.12], [1.44, -0.1], [2.3, 1], [DEATH, 1.5]] } },
};

/** `swing` turns her train and what hangs on it, `lash` throws the ribbons out, `k` is how far she is in this form. */
export function poseFinale(rig: Rig, act: string, t: number, moment: Moment, { swing, lash }: { swing: number; lash: number }, k = turnedInto(act, t)): void {
  if (k <= 0) {
    for (const [name] of SIDES) rig.size(`harp${name}`, HIDDEN);
    rig.move("train", 0, 1.4, 0).size("train", HIDDEN);
    return;
  }
  const { time } = moment;
  const moves = WINGS[act];
  const calm = act === "float" || act === "glide" ? 1 : 0.35;
  const beat = act === "glide" ? 0.16 * Math.sin(moment.way * 1.9) : 0.08 * Math.sin(time * 1.35);
  const bare = act === "breaks" ? smooth(1.7, 3, t) : 1;
  for (const [name, s] of SIDES) {
    const wing = { ...REST };
    const own = s > 0 ? moves?.left : moves?.right;
    for (const key of ["up", "close", "fold"] as const) {
      const both = moves?.both?.[key], alone = own?.[key];
      // A wing with keys of its own takes over where they begin.
      wing[key] = alone && (!both || t >= alone[0]![0]) ? through(alone, t) : both ? through(both, t) : REST[key];
    }
    const up = wing.up + calm * beat, fold = wing.fold + calm * 0.05 * Math.sin(time * 1.35 - 0.9);
    rig.size(`harp${name}`, Math.max(HIDDEN, bare));
    rig.turn(`harp${name}`, 0.12 * Math.max(0, wing.close), -s * wing.close, s * up * 0.62);
    rig.turn(`fore${name}`, 0, -s * (fold * 0.3 + 0.35 * Math.max(0, wing.close)), s * (up * 0.42 - fold * 0.95));
    rig.turn(`tipping${name}`, 0, -s * (fold * 0.25 + 0.25 * wing.close), s * (up * 0.5 - fold * 0.75 + 0.06 * Math.sin(time * 1.35 - 1.6)));
  }
  rig.move("train", 0, 0.35 * (1 - k), 0).turn("train", 0, swing).size("train", Math.max(HIDDEN, k), Math.max(HIDDEN, k), Math.max(HIDDEN, k));
  RIBBONS.forEach(([a], i) => {
    const wave = time * (1.5 + 0.12 * i) + i * 1.9;
    // A ribbon that is thrown out swings about the way it hangs, and leaves the floor.
    const out = Math.max(0, lash) + 0.05 + 0.05 * Math.sin(wave);
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const drag = 0.09 * moment.speed.left * c - 0.09 * moment.speed.ahead * d;
    rig.turn(`ribbon${i}`, -0.42 * out * c, 0.1 * Math.sin(wave) - swing * 0.05 + drag, 0.42 * out * d);
    const flick = 0.35 * out + 0.12 * (1 + Math.sin(wave - 1.2)) * (0.4 + out);
    rig.turn(`ribbon${i}b`, -flick * c, 0.22 * Math.sin(wave - 1) - 0.5 * Math.max(-1, Math.min(1, swing % 1)) * lash, flick * d);
  });
}
