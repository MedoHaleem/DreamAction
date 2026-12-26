import { Matrix4, Quaternion, Vector3 } from "three";
import { cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Part, type Rig, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { mix, T, TURN, tube } from "./terror-kit";

/**
 * The braids of the Hair-Locket. Each is a plait, laid along a chain of bones that hang on nothing: the
 * acts say where every joint is, so a braid bends like rope, and it stretches by itself where its joints draw apart.
 */

export interface Braid {
  name: string;
  /** 1 on its left, the side of the lid. */
  s: number;
  /** 0 the pair that lashes, 1 the middle one, 2 the hind one. */
  row: number;
  /** Where it leaves the case, and where its end stands. */
  root: Vec3;
  foot: Vec3;
  /** Its place in the round of steps, 0 to 1. */
  phase: number;
  long: number;
  /** Its joints as modelled, one more than it has links. */
  joints: Vec3[];
}

const HAIR = ["#0a0604", "#1c120b", "#3d2818", "#6b4c30"].map(hex) as [Rgb, Rgb, Rgb, Rgb];
const THREAD = { color: hex("#3a2219"), skin: Skin.awning, map: FINE_STROKES };
const v3 = (p: Vec3): Vector3 => new Vector3(...p);
const away = (a: Vec3, b: Vec3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** Points at equal distances along a line of points. */
export function spread(line: readonly Vec3[], count: number): Vec3[] {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1]! + away(line[i - 1]!, line[i]!));
  const all = far[far.length - 1]!;
  let n = 0;
  return Array.from({ length: count }, (_, i): Vec3 => {
    const at = (all * i) / (count - 1);
    while (n < line.length - 2 && far[n + 1]! < at) n++;
    return mix(line[n]!, line[n + 1]!, Math.min(1, (at - far[n]!) / Math.max(1e-9, far[n + 1]! - far[n]!)));
  });
}
const bent = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n = 20): Vec3[] => Array.from({ length: n + 1 }, (_, i): Vec3 => {
  const k = i / n;
  const [p, q, r, s] = [(1 - k) ** 3, 3 * k * (1 - k) ** 2, 3 * k * k * (1 - k), k ** 3];
  return [0, 1, 2].map((j) => a[j]! * p + b[j]! * q + c[j]! * r + d[j]! * s) as unknown as Vec3;
});
/** How it stands from `root` to `foot`: an arch just so high that its length stays the same, whatever the case above does; reaching too far it
 *  stretches a little and never quite pulls straight. `pull` drags its slack along. */
export function arch(root: Vec3, foot: Vec3, long: number, pull: Vec3 = [0, 0, 0]): Vec3[] {
  const [dx, dz] = [foot[0] - root[0], foot[2] - root[2]];
  const made = (h: number, n?: number): Vec3[] => bent(
    root, [root[0] + dx * 0.42 + pull[0] * 0.6, root[1] + 0.12 + h + pull[1], root[2] + dz * 0.42 + pull[2] * 0.6],
    [root[0] + dx * 0.98 + pull[0], Math.max(root[1], foot[1] + 0.2) * 0.75 + foot[1] * 0.25 + h * 0.62 + pull[1], root[2] + dz * 0.98 + pull[2]], foot, n);
  const near = 1.08 * away(root, foot);
  const goal = near + 0.5 * (long - near + Math.hypot(long - near, 0.16));
  let [low, high] = [-0.12, 2.4];
  for (let i = 0; i < 14; i++) {
    const h = (low + high) / 2;
    const line = made(h, 9);
    let far = 0;
    for (let n = 1; n < line.length; n++) far += away(line[n - 1]!, line[n]!);
    if (far < goal) low = h;
    else high = h;
  }
  return made((low + high) / 2);
}
/** Any other way it lies: a line drawn softly through a few places. */
export function through3(points: readonly Vec3[], n = 24): Vec3[] {
  return Array.from({ length: n + 1 }, (_, i): Vec3 => {
    const at = (i / n) * (points.length - 1);
    const j = Math.min(points.length - 2, Math.floor(at));
    const k = at - j;
    const [a, b, c, d] = [points[Math.max(0, j - 1)]!, points[j]!, points[j + 1]!, points[Math.min(points.length - 1, j + 2)]!];
    return [0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * k + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * k * k + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * k ** 3)) as unknown as Vec3;
  });
}

/** Where its raised hind braid feels about in the air, as on the sheet. */
export const FEELS: readonly Vec3[] = [[-0.34, 0.9, -0.1], [-0.45, 1.15, -0.17], [-0.63, 1.27, -0.24], [-0.77, 1.14, -0.29], [-0.84, 0.97, -0.32]];

export const BRAIDS: readonly Braid[] = ([
  [-1, 0, [-0.1, 0.62, 0.05], [-0.42, 0.055, 0.6], 1.12], [-1, 1, [-0.34, 0.74, -0.02], [-0.75, 0.055, 0.12], 1.22], [-1, 2, FEELS[0]!, [-0.72, 0.055, -0.62], 1.4],
  [1, 0, [0.22, 0.66, 0], [0.84, 0.055, 0.46], 1.3], [1, 1, [0.35, 0.8, -0.06], [0.94, 0.055, -0.14], 1.4], [1, 2, [0.16, 0.66, -0.1], [0.52, 0.055, -0.8], 1.2],
] as [number, number, Vec3, Vec3, number][]).map(([s, row, root, foot, long]) => {
  const links = row === 0 ? 9 : 7;
  return { name: `braid${s}${row}-`, s, row, root, foot, long, phase: (row + (s > 0 ? 1 : 0)) % 2 ? 0.5 : 0, joints: spread(s < 0 && row === 2 ? through3(FEELS) : arch(root, foot, long), links + 1) };
});
export const braidBones: Bone[] = BRAIDS.flatMap(({ name, joints, row }) => [
  ...joints.map((at, i): Bone => ({ name: `${name}${i}`, at })),
  // What is ember on them is modelled small, inside the thread, and grows out of the hair for a blow.
  ...(row === 0 ? [{ name: `${name}ember`, parent: `${name}${joints.length - 1}`, at: joints[joints.length - 1]! }] : []),
]);

// ---------- Laying them ----------

/** A frame at every joint: along the braid, aside, and across both. Aside is the same for the whole braid, across the way it stands, so none of its
 *  joints twists; it must never point the way the braid itself runs. */
function frames(joints: readonly Vec3[], aside: Vec3): Matrix4[] {
  return joints.map((_, i) => {
    const [a, b] = [joints[Math.max(0, i - 1)]!, joints[Math.min(joints.length - 1, i + 1)]!];
    const x = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const side = v3(aside).addScaledVector(x, -x.dot(v3(aside))).normalize();
    return new Matrix4().makeBasis(x, side, x.clone().cross(side));
  });
}
export const asideOf = ({ root, foot }: { root: Vec3; foot: Vec3 }): Vec3 => norm([-(foot[2] - root[2]), 0, foot[0] - root[0]]);
/** How far the loose end of the raised one hangs down where it is modelled. */
const HANGS = 1.25;
const isRaised = ({ s, row }: Braid): boolean => s < 0 && row === 2;
const tipped = (braid: Braid, by: number): Quaternion => new Quaternion().setFromAxisAngle(v3(asideOf(braid)), -by);
const turnOf = (m: Matrix4): Quaternion => new Quaternion().setFromRotationMatrix(m);
const rest = new Map(BRAIDS.map((braid) => [braid.name, frames(braid.joints, asideOf(braid)).map((m) => turnOf(m).invert())]));

/** Puts a braid along its joints. `flat` is how far its loose end lies on the floor as modelled instead of following the braid, tipped down by `drop` as it leaves it; `aside` points across the way it runs. */
export function lay(rig: Rig, braid: Braid, joints: readonly Vec3[], { thick = 1, flat = 1, drop = 0, aside = asideOf(braid) }: { thick?: number; flat?: number; drop?: number; aside?: Vec3 } = {}): void {
  const old = rest.get(braid.name)!;
  const last = joints.length - 1;
  frames(joints, aside).forEach((frame, i) => {
    const n = rig.at(`${braid.name}${i}`);
    const at = braid.joints[i]!;
    rig.moves[n]!.set(joints[i]![0] - at[0], joints[i]![1] - at[1], joints[i]![2] - at[2]);
    const turn = turnOf(frame).multiply(old[i]!);
    if (i === last && flat > 0) turn.slerp(tipped(braid, drop - (isRaised(braid) ? HANGS : 0)), flat);
    rig.turns[n]!.copy(turn);
    const k = i === last ? Math.max(1, thick) : thick;
    rig.sizes[n]!.set(k, k, k);
  });
}

// ---------- Their shape ----------

/** A round skin along a line without its ends, for what sits on something else; it turns its light softly.
 *  What lies on the floor would catch the whole moon: `dim` turns its light to the way it points. */
function sleeve(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], look: (ring: number) => Look, dim?: Vec3): void {
  const middles = rings.map((ring) => [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k]!, 0) / ring.length) as unknown as Vec3);
  const sides = rings[0]!.length;
  const put = (r: number, i: number): void => { const [p, m] = [rings[r]![i % sides]!, middles[r]!]; const n = norm([p[0] - m[0], p[1] - m[1] + 0.002, p[2] - m[2]]); mesh.vertex(p, dim ? norm([n[0] + dim[0] * 0.5, n[1] * 0.12, n[2] + dim[2] * 0.5]) : n, look(r)); };
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < sides; i++) for (const [a, b] of [[r, i], [r, i + 1], [r + 1, i + 1], [r, i], [r + 1, i + 1], [r + 1, i]] as const) put(a, b);
}
/** How far apart the lobes of one side of a plait lie, as measured on the sheet. */
const PITCH = 0.098;
/** Round a lobe, from past the middle of the front over the edge to past the middle of the back. */
const ROUND = [-0.4, 0.72, 1.57, 2.42, 3.54];
/** Along a lobe: where, how thick, how bright, and how far its light leans. It comes out from under the one before and lies over the one after. */
const SWELL = [[0, 0.6, 0, -0.9], [0.45, 1, 3, 0.1], [1, 0.72, 0, 1.1]] as const;
/** What one sees of three plaited locks: plump lobes, left and right by turns, each slanting down from the edge to the middle, before and behind.
 *  With `only` it is that one pair of lobes. */
function plait(put: (k: number) => PaintMesh, line: (k: number) => { at: Vec3; side: Vec3; up: Vec3; on: Vec3 }, long: number, broad: (k: number) => number, only?: number): void {
  const count = Math.round(long / PITCH);
  for (let n = only ?? -1; n < (only === undefined ? count : only + 1); n++) for (const q of [1, -1]) {
    const from = (n + (q > 0 ? 0 : 0.5)) / count;
    const tone = 0.9 + 0.3 * (Math.abs(Math.sin(n * 12.7 + q * 5.1)) % 1);
    const corner = (j: number, i: number): { p: Vec3; n: Vec3; c: Rgb } => {
      const [a, [along, thick, bright, leans]] = [ROUND[j]!, SWELL[i]!];
      const tucked = j === 0 || j === 4;
      const k = from + (along * 1.6 + 0.85 * (1 - Math.sin(a))) / count;
      const { at, side, up, on } = line(Math.min(1, Math.max(0, k)));
      const w = broad(Math.min(1, Math.max(0, k))) * thick * (tucked ? 0.74 : 1);
      const [x, z] = [Math.sin(a) * q, Math.cos(a)];
      return {
        p: [0, 1, 2].map((m) => at[m]! + side[m]! * x * w + up[m]! * z * w * 0.86) as unknown as Vec3,
        n: norm([0, 1, 2].map((m) => side[m]! * x + up[m]! * z + on[m]! * leans) as unknown as Vec3),
        c: scale(HAIR[tucked ? (bright ? 1 : 0) : bright && j !== 2 ? 2 : bright]!, tone),
      };
    };
    const mesh = put(Math.min(1, Math.max(0, from + 1.1 / count)));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      const [a, b, c, d] = [corner(j, i), corner(j + 1, i), corner(j + 1, i + 1), corner(j, i + 1)];
      for (const three of [[a, b, c], [a, c, d]] as const) {
        const [p, r, s] = three.map((one) => one.p) as [Vec3, Vec3, Vec3];
        const face = cross([r[0] - p[0], r[1] - p[1], r[2] - p[2]], [s[0] - p[0], s[1] - p[1], s[2] - p[2]]);
        if (Math.hypot(...face) < 1e-9) continue;
        const outward = face.reduce((sum, f, m) => sum + f * three.reduce((all, one) => all + one.n[m]!, 0), 0) > 0;
        for (const one of outward ? three : [three[0], three[2], three[1]]) mesh.vertex(one.p, one.n, { color: one.c, skin: Skin.wood, map: FINE_STROKES });
      }
    }
  }
}

/** One pair of lobes along z, a metre from it to the next: laid one after another they are a braid of any length. */
export function plaitLink(): PaintMesh {
  const mesh = new PaintMesh();
  plait(() => mesh, (k) => ({ at: [0, 0, k * 4], side: [1, 0, 0], up: [0, 1, 0], on: [0, 0, 1] }), 4 * PITCH, () => 0.062, 0);
  return mesh;
}

/** Loose locks past the thread that ties a braid: they sweep out over the floor and lift at their ends. `hang` turns them about where they begin. */
function ends(mesh: PaintMesh, end: Vec3, way: Vec3, hang: Quaternion): void {
  const from: Vec3 = [0, 0.055, 0];
  const side: Vec3 = [way[2], 0, -way[0]];
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.17 + 0.05 * Math.sin(i * 7.3);
    const far = [0.21, 0.27, 0.31, 0.25, 0.2][i]!;
    const at = (k: number, up: number, turn: number, r: number): Vec3[] => {
      const [c, s] = [Math.cos(turn * k), Math.sin(turn * k) * 1.15];
      const lies = new Vector3((way[0] * c + side[0] * s) * far * k, up - from[1], (way[2] * c + side[2] * s) * far * k);
      return [2.62, 0.52, -1.57].map((b): Vec3 => { const v = lies.clone().add(new Vector3(-side[0] * Math.cos(b) * r, Math.sin(b) * r * 0.9, -side[2] * Math.cos(b) * r)).applyQuaternion(hang); return [end[0] + v.x, end[1] + v.y, end[2] + v.z]; });
    };
    const lift = [0.03, 0.012, 0.045, 0.015, 0.05][i]!;
    const look = (n: number): Look => ({ color: HAIR[([[0, 1, 2, 0], [0, 2, 1, 0], [1, 3, 2, 0], [0, 2, 1, 0], [0, 1, 2, 0]] as const)[i]![n]!]!, skin: Skin.wood, map: FINE_STROKES });
    sleeve(mesh, [at(0, from[1] + 0.005, a, 0.036), at(0.34, 0.046, a * 1.1, 0.046), at(0.72, 0.026, a * 1.5, 0.028), at(1.08, 0.012 + lift, a * 2.5, 0.002)], look, way);
  }
}

/** Half as broad as a braid is, from its root to its end. */
const wide = (k: number): number => 0.08 - 0.01 * smooth(0, 0.5, k) - 0.026 * smooth(0.7, 1, k);

export function braidParts(list: Part[]): void {
  for (const braid of BRAIDS) {
    const { name, joints, row, root, foot } = braid;
    const links = joints.length - 1;
    const rows = links * 3;
    const line = isRaised(braid) ? through3(FEELS, 48) : arch(root, foot, braid.long);
    const dense = spread(line, rows + 1);
    const frame = frames(dense, asideOf(braid)).map((m) => m.elements);
    const parts = Array.from({ length: links }, (_, i) => {
      const [a, b] = [joints[i]!, joints[i + 1]!];
      const far = away(a, b) ** 2;
      return piece(list, `${name}${i}`, "sculpt", (p) => ({ bone: `${name}${i + 1}`, share: Math.min(1.5, Math.max(-0.5, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]) + (p[2] - a[2]) * (b[2] - a[2])) / far)) }));
    });
    plait((k) => parts[Math.min(links - 1, Math.floor(k * links))]!, (k) => {
      const i = Math.min(rows - 1, Math.floor(k * rows));
      const [d, e, by] = [frame[i]!, frame[i + 1]!, k * rows - i];
      const along = (n: number): Vec3 => norm(mix([d[n]!, d[n + 1]!, d[n + 2]!], [e[n]!, e[n + 1]!, e[n + 2]!], by));
      return { at: mix(dense[i]!, dense[i + 1]!, by), side: along(4), up: along(8), on: along(0) };
    }, isRaised(braid) ? braid.long * 0.8 : braid.long, wide);
    const end = joints[links]!;
    const tail = piece(list, `${name}${links}`, "sculpt");
    const [p, q] = [joints[links - 1]!, end];
    const d = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    const by = (k: number): Vec3 => [end[0] + d[0] * k, end[1] + d[1] * k, end[2] + d[2] * k];
    const e = frame[rows]!;
    sleeve(tail, [[-0.024, 0.045], [0, 0.056], [0.024, 0.04]].map(([k, r]) => Array.from({ length: 5 }, (_, i): Vec3 => { const a = (i / 5) * TURN; const c = by(k!); return [0, 1, 2].map((q) => c[q]! + (e[4 + q]! * Math.cos(a) + e[8 + q]! * Math.sin(a)) * r!) as unknown as Vec3; })), () => THREAD);
    const out = norm([foot[0] - root[0] * 0.4, 0, foot[2] - root[2] * 0.4]);
    ends(tail, end, out, isRaised(braid) ? tipped(braid, HANGS) : new Quaternion());
    if (row > 0) continue;
    const ember = piece(list, `${name}ember`, "threat");
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TURN + 0.5;
      const at = (k: number, r: number): Vec3 => [end[0] + out[0] * k + Math.cos(a) * r, end[1] + Math.sin(a) * r * 0.5, end[2] + out[2] * k + Math.cos(a) * r];
      tube(ember, [at(0.004, 0.004), at(0.022, 0.012), at(0.05, 0.002)], [0.0025, 0.0045, 0.0003], T.ember, 3);
    }
  }
}
