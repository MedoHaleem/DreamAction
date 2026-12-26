import { FINE_STROKES, type Look, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Creature } from "../../arena/creatures/rig";
import { TINT } from "./rooftops-props";

/** Washing. Every piece hangs from its own top edge: x runs along the rope, y is 0 at it, and z is where the wind goes. */

export type Garment = "shirt" | "trousers" | "towel" | "socks" | "dress" | "sheet";
/** How far down each reaches, and how wide it is on the rope. */
export const SIZE: Readonly<Record<Garment, readonly [wide: number, long: number]>> = {
  shirt: [0.92, 0.86], trousers: [0.56, 1.05], towel: [0.62, 0.9], socks: [0.34, 0.42], dress: [0.8, 1.15], sheet: [1.7, 1.92],
};
/** Outlines from the rope down, as [half width, or left and right of a leg] at each height. */
const CUT: Readonly<Record<Exclude<Garment, "sheet">, readonly (readonly (readonly [number, number, number])[])[]>> = {
  // [height, left, right] rows for each separate piece of cloth.
  shirt: [[[0, -0.2, 0.2], [0.1, -0.28, 0.28], [0.3, -0.25, 0.25], [0.6, -0.26, 0.26], [0.86, -0.29, 0.29]], [[0.01, 0.18, 0.32], [0.2, 0.26, 0.42], [0.52, 0.32, 0.46]], [[0.01, -0.32, -0.18], [0.2, -0.42, -0.26], [0.52, -0.46, -0.32]]],
  trousers: [[[0, -0.26, 0.26], [0.14, -0.27, 0.27], [0.34, -0.28, 0.28]], [[0.34, -0.28, -0.01], [0.7, -0.27, -0.06], [1.05, -0.27, -0.08]], [[0.34, 0.01, 0.28], [0.7, 0.06, 0.27], [1.0, 0.08, 0.27]]],
  towel: [[[0, -0.31, 0.31], [0.3, -0.3, 0.3], [0.6, -0.31, 0.29], [0.9, -0.3, 0.31]]],
  socks: [[[0, -0.16, -0.05], [0.26, -0.15, -0.05], [0.42, -0.19, -0.05]], [[0, 0.05, 0.16], [0.24, 0.05, 0.15], [0.4, 0.02, 0.15]]],
  dress: [[[0, -0.17, 0.17], [0.16, -0.21, 0.21], [0.4, -0.16, 0.16], [0.75, -0.3, 0.3], [1.15, -0.4, 0.4]]],
};
/** Folds: how far a point stands out of the cloth's own plane. */
const fold = (x: number, down: number): number => (Math.sin(x * 15 + 1) * 0.028 + Math.sin(x * 31) * 0.012) * (0.35 + down * 1.1);

function weave(mesh: PaintMesh, rows: readonly (readonly [number, number, number])[], columns: number, color: Rgb, sway: number): void {
  const id = mesh.freshId();
  const at = ([down, left, right]: readonly [number, number, number], t: number): Vec3 => {
    const x = left + (right - left) * t;
    return [x, -down, fold(x, down)];
  };
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < columns; i++) {
    const [t0, t1] = [i / columns, (i + 1) / columns];
    const lean = at(rows[r + 1]!, t1)[2] - at(rows[r + 1]!, t0)[2];
    // The turned side of each fold lies in shadow: a cloth of one colour would be a board.
    const look: Look = { color: scale(color, Math.max(0.6, Math.min(1.22, 1 - lean * 9)) * (r === 0 ? 0.92 : 1)), id, map: FINE_STROKES, sway: ([, y]) => Math.max(0, -y) * sway };
    // Two faces a hair apart: the dark line around a thing needs to know which side is out.
    const [a, b, c, d] = [at(rows[r + 1]!, t0), at(rows[r + 1]!, t1), at(rows[r]!, t1), at(rows[r]!, t0)];
    const off = ([x, y, z]: Vec3, by: number): Vec3 => [x, y, z + by];
    mesh.quad(off(a, 0.007), off(b, 0.007), off(c, 0.007), off(d, 0.007), look);
    mesh.quad(off(d, -0.007), off(c, -0.007), off(b, -0.007), off(a, -0.007), look);
  }
}
export function garment(kind: Garment, color: Rgb, sway = 0.13): PaintMesh {
  const mesh = new PaintMesh();
  const [wide, long] = SIZE[kind];
  if (kind === "sheet") {
    const rows = Array.from({ length: 9 }, (_, i): [number, number, number] => [0.02 + (i / 8) * (long - 0.02), -wide / 2 + (i % 2) * 0.012, wide / 2 - (i % 3) * 0.01]);
    weave(mesh, rows, 12, color, sway);
    // The hem, and the edge folded over the rope.
    weave(mesh, [[-0.03, -wide / 2, wide / 2], [0.12, -wide / 2 - 0.004, wide / 2 + 0.004]], 12, scale(color, 0.84), 0);
    weave(mesh, [[long - 0.09, -wide / 2 - 0.004, wide / 2 + 0.004], [long + 0.003, -wide / 2 - 0.004, wide / 2 + 0.004]], 12, scale(color, 1.12), sway);
  } else for (const rows of CUT[kind]) weave(mesh, rows, rows[0]![2] - rows[0]![1] > 0.3 ? 5 : 2, color, sway);
  const pegs = kind === "sheet" ? [-0.8, -0.28, 0.28, 0.8] : kind === "socks" ? [-0.1, 0.1] : [-0.18, 0.18];
  for (const x of pegs) mesh.box(x * (kind === "towel" ? 1.5 : 1), -0.07, 0, 0.024, 0.13, 0.05, { color: TINT.plank, map: FINE_STROKES }, "");
  return mesh;
}

/** What of a cloth's movement a moment carries, in fields that a nightmare has other uses for. */
export interface Blown {
  /** 0 still .. 1 a gust, and to which side of the cloth it blows. */
  gust: number;
  /** 0 hanging .. 1 drawn aside along the rope, and to which side. */
  parted: number;
  side: number;
}
/** How much faster a cloth beats in such a gust. */
export const flutter = (gust: number): number => 1 + Math.abs(gust) * 4.3;
/** A cloth as something that moves: a chain of bones from the rope down, along which every swing travels. */
export function clothOf(kind: Garment, color: Rgb): Creature {
  const [, long] = SIZE[kind];
  const links = kind === "sheet" ? 5 : 3;
  const bones = Array.from({ length: links }, (_, i) => ({ name: `c${i}`, ...(i > 0 && { parent: `c${i - 1}` }), at: [0, -(i / links) * long, 0] as Vec3 }));
  return {
    name: kind, height: 1, shadow: 0, bones, acts: { idle: { seconds: 1, loops: true } },
    parts: () => [{
      bone: "c0", mesh: garment(kind, color, 0),
      bend: () => ({ bone: "c0", share: 0 }),
    }],
    pose(rig, _act, _t, { time, seed, way, speed, reach = 1 }) {
      const [gust, parted] = [speed.ahead, way];
      rig.size("c0", 1 - 0.68 * parted, 1, 1 + parted * 1.6).move("c0", parted * 0.62 * reach, 0, 0);
      for (let i = 0; i < links; i++) {
        // Whoever hangs it up lets its time run faster in the wind: see `flutter`.
        const beat = time * 1.5 - i * 0.9 + seed * 1.7;
        const calm = 0.05 * Math.sin(beat) + 0.02 * Math.sin(beat * 2.3 + seed);
        const blown = -(0.52 - i * 0.05) * gust * 1.25 + 0.2 * gust * Math.sin(beat);
        rig.turn(`c${i}`, i === 0 ? calm * 0.6 + blown * 0.9 : calm + blown * 0.28, 0, (0.02 + gust * 0.05) * Math.sin(beat * 0.7 + i) + parted * 0.05 * reach);
      }
    },
    glow: () => ({ weak: 0, threat: 0, gone: 0 }),
  };
}
/** Splits a cloth over its bones, row by row: `bend` can only ask about points, so each link gets a part of its own. */
export function linked(cloth: Creature, kind: Garment): Creature {
  const [, long] = SIZE[kind];
  const links = cloth.bones.length;
  return {
    ...cloth,
    parts: () => cloth.parts().map((part) => ({
      ...part, bone: "c0",
    })).flatMap(({ mesh }) => {
      // Every triangle goes to the link its middle hangs on; its corners lean over to the neighbours.
      const pieces = Array.from({ length: links }, () => new PaintMesh());
      for (let at = 0; at < mesh.data.length; at += 42) {
        const middle = -(mesh.data[at + 1]! + mesh.data[at + 15]! + mesh.data[at + 29]!) / 3;
        const link = Math.max(0, Math.min(links - 1, Math.floor((middle / long) * links)));
        for (let k = 0; k < 42; k++) pieces[link]!.data.push(mesh.data[at + k]!);
      }
      return pieces.flatMap((piece, i) => (piece.data.length ? [{
        bone: `c${i}`, mesh: piece,
        bend: ([, y]: Vec3) => {
          const on = (-y / long) * links - i;
          // Halfway between two links a point follows both alike, whichever piece it belongs to.
          return on < 0.5 ? { bone: `c${Math.max(0, i - 1)}`, share: i === 0 ? 0 : Math.max(0, 0.5 - on) } : { bone: `c${Math.min(links - 1, i + 1)}`, share: i === links - 1 ? 0 : Math.max(0, on - 0.5) };
        },
      }] : []));
    }),
  };
}
