import { blend, norm, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { add, bell, blotch, DARK, HAIR, shard, stroke, THROAT, tone, web, WOOD } from "./clacker-paint";
import { EYE, HEAD } from "./clacker-rig";
import { flow } from "./motion";
import { piece } from "./opera-chamber";
import { carve, egg, type Field, limb, melt, slope } from "./sculpt";
import { SIDES } from "./terror-kit";

/** The head of the dummy, carved: in centimetres from the middle of the head at the height of its eyes. The mouth is left open for the jaw (`clacker-mouth.ts`). */

export const put = ([x, y, z]: Vec3): Vec3 => [HEAD[0] + x / 100, HEAD[1] + y / 100, HEAD[2] + z / 100];
/** Half as wide as the gap that the jaw slides in. */
export const GAP = 7.1;
/** The edge of its upper lip: it smiles, whatever it says. */
export const lipLine = (x: number): number => -10.9 + 1.7 * Math.min(1, Math.abs(x) / GAP) ** 1.7;

const field: Field = (side, y, z) => {
  const x = Math.abs(side);
  let d = egg(x, y, z, 0, 5.4, -3.2, 15.9, 16.6, 15.4);
  d = melt(d, egg(x, y, z, 0, -6, 1, 13.4, 16.4, 12), 4);
  // A square jaw on either side of the gap.
  d = melt(d, limb(x, y, z, [8.4, -13, 1], [7.6, -17.4, 4.4], 3.6, 3), 3);
  // Cheeks that a smile pushes up, a square chin's sides below them, a brow, and the round of the upper lip.
  d = melt(d, egg(x, y, z, 8.6, -6.4, 8, 4.4, 3.7, 4.2), 3.4);
  d = carve(d, egg(x, y, z, 15.4, -14.5, 9.5, 3.6, 5, 4.6), 4);
  d = melt(d, limb(x, y, z, [1.6, 6.2, 11.4], [11.2, 5.4, 7.2], 1.5, 1.1), 2.6);
  d = melt(d, egg(x, y, z, 0, -9.6, 9.4, 8.4, 3.6, 5), 2.6);
  d = carve(d, egg(x, y, z, EYE[0], EYE[1] - 0.2, 14.8, 4.7, 4.4, 4.6), 1.7);
  // A turned-up nose with round wings.
  d = melt(d, limb(x, y, z, [0, 3, 11.4], [0, -4.2, 14.7], 1, 1.6), 1.8);
  d = melt(d, egg(x, y, z, 0, -4.7, 15.4, 2.5, 2.1, 2.2), 1);
  d = melt(d, egg(x, y, z, 2.5, -5.5, 13.6, 1.5, 1.45, 1.9), 0.9);
  // The folds from its nose round the smile.
  const fold = Math.abs(x - flow([[-14, 10.4], [-10, 10], [-7.4, 7.2], [-5.2, 3.9]], y)) * smooth(-15, -13, y);
  if (z > 5 && y < -4.6 && y > -15) d += 0.75 * bell(fold, 0, 0.8) * smooth(-4.6, -6, y) * smooth(-15, -12, y);
  return d;
};
/** The skin straight behind x, y as seen from in front, `above` it, and the way it faces there. */
export function on(x: number, y: number, above = 0): [Vec3, Vec3] {
  let z = 22;
  for (let i = 0; i < 70 && z > -6; i++) {
    const d = field(x, y, z);
    if (d < 0.01) break;
    z -= d * 0.7;
  }
  const n = slope(field, [x, y, z], 0.3);
  return [put([x + n[0] * above, y + n[1] * above, z + n[2] * above]), n];
}
/** The skin at a height, `angle` from the front towards its left. */
function round(angle: number, y: number): Vec3 {
  let r = 26;
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  for (let i = 0; i < 70 && r > 1; i++) {
    const d = field(s * r, y, c * r - 2);
    if (d < 0.01) break;
    r -= d * 0.7;
  }
  return [s * r, y, c * r - 2];
}

const DEG = Math.PI / 180;
/** Where its painted hair begins, by the angle round its head: parted on its left, swept over to its right. */
const EDGE = [[-180, -11], [-140, -10], [-114, -5], [-100, 0.6], [-85, -4], [-74, -2.5], [-63, 5.4], [-48, 8.9], [-24, 10.2], [0, 11.6], [14, 13.2], [25, 15.4], [36, 12], [50, 8.6], [63, 5], [74, -2.5], [85, -4], [100, 0.6], [114, -5], [140, -10], [180, -11]] as const;
const edge = (degrees: number): number => flow(EDGE, degrees);

const COLUMNS = [0, 1.7, 3.4, 5.2, GAP] as const;
const HEIGHTS = [16.6, 13.4, 10.4, 7.8, 5.6, 3.6, 1.7, -0.6, -2.7, -4.3, -5.7, -7.3, -9, -10.9, -13.2, -16, -18, -19.8] as const;
const LIP = 13;

function wood([x, y, z]: Vec3): Rgb {
  const [ax, front] = [Math.abs(x), smooth(2, 9, z)];
  const far = Math.hypot(ax - EYE[0], (y - EYE[1]) * 1.04);
  let k = 0.7 + 0.05 * blotch([x / 60, y / 60, z / 60]) + 0.035 * Math.sin(x * 2.1 + Math.sin(y * 0.22) * 2);
  k += front * (0.12 * bell(y, 9.5, 4) * bell(x, 0, 8) + 0.13 * bell(ax, 8.6, 3) * bell(y, -5.2, 2) + 0.14 * bell(ax, 0, 1.4) * bell(y, -3, 4.5));
  k -= front * (0.36 * smooth(6.2, 3.8, far) + 0.2 * bell(ax, 2.4, 1.3) * bell(y, -6.8, 1) + 0.16 * smooth(10.5, 13, ax) * smooth(3, -9, y));
  k -= 0.2 * smooth(6, -6, z) + 0.16 * smooth(-14, -21, y);
  const c = tone(WOOD, k);
  // Rouge, almost rubbed off.
  return blend(c, [c[0] * 1.02, c[1] * 0.72, c[2] * 0.66], 0.42 * front * bell(ax, 9.6, 2.6) * bell(y, -6.6, 2.4));
}

function skin(mesh: PaintMesh): void {
  const rows = HEIGHTS.map((y) => {
    const half = Math.abs(round(85 * DEG, y)[0]);
    const narrow = y > 4 ? Math.min(1, half / 15) : 1;
    const right: Vec3[] = COLUMNS.map((x) => {
      // The rows bend round the smile and are flat again beyond it.
      const bent = y + (lipLine(x) + 10.9) * smooth(-5.2, -10.9, y) * smooth(-21, -10.9, y);
      const p = on(x * narrow, bent)[0];
      return [(p[0] - HEAD[0]) * 100, (p[1] - HEAD[1]) * 100, (p[2] - HEAD[2]) * 100];
    });
    const last = right[right.length - 1]!;
    const from = Math.atan2(last[0], last[2] + 2);
    for (const k of [0.1, 0.22, 0.36, 0.52, 0.68, 0.84, 1]) right.push(round(lerp(from, Math.PI, k), y + (lipLine(GAP) + 10.9) * smooth(-5.2, -10.9, y) * smooth(-21, -10.9, y) * smooth(0.36, 0, k)));
    // From its back over its right side to the front, and on round its left.
    const left = right.slice(1).reverse().map(([x, a, z]): Vec3 => [-x, a, z]);
    return [...left, ...right];
  });
  const middle = rows[0]!.length >> 1;
  const hidden = (r: number, i: number): boolean => {
    const p = rows[r]![i]!;
    return p[1] > edge(Math.atan2(p[0], p[2] + 2) / DEG) + 2.6;
  };
  web(mesh, rows.map((row) => row.map(put)), (_, r, i) => wood(rows[r]![i]!), false, (r, i) => {
    if (r >= LIP && i >= middle - 4 && i < middle + 4) return false;
    return ![[r, i], [r + 1, i], [r, i + 1], [r + 1, i + 1]].every(([a, b]) => hidden(a!, b!));
  });
  // Closed below, about its neck; and the sides of the gap in which the jaw slides.
  const low = rows[rows.length - 1]!.filter((_, i) => i <= middle - 4 || i >= middle + 4);
  const under: Vec3 = [0, -19.6, -1];
  for (let i = 0; i + 1 < low.length; i++) {
    if (low[i]![0] === -GAP && low[i + 1]![0] === GAP) continue;
    shard(mesh, [put(low[i + 1]!), put(low[i]!), put(under)], [tone(WOOD, 0.3), tone(WOOD, 0.3), tone(WOOD, 0.1)]);
  }
  for (const s of SIDES) {
    const wall = rows.slice(LIP).map((row) => row[middle + s * 4]!);
    web(mesh, wall.map((p) => { const line = [put(p), put([p[0], p[1], 1])]; return s > 0 ? line : line.reverse(); }), () => THROAT, true);
  }
}

/** Painted hair: a shell with an edge of its own, combed from the parting. */
function hair(mesh: PaintMesh): void {
  const around = [-180, -150, -122, -101, -90, -79, -70, -61, -48, -35, -21, -7, 6, 16, 22.5, 25.5, 29, 38, 49, 61, 70, 79, 90, 101, 122, 150, 180];
  const PARTING = 15;
  const crown: Vec3 = [3.6, 21.6, -7];
  const steps = [0, 0, 0.1, 0.33, 0.58, 0.8, 1];
  const middle: Vec3 = [0, 4, -4];
  const rows = steps.map((t, r) => around.map((angle, i): Vec3 => {
    const from = round(angle * DEG, edge(angle));
    const a: Vec3 = add(from, middle, -1), b: Vec3 = add(crown, middle, -1);
    const [p, q] = [Math.hypot(...a), Math.hypot(...b)];
    const turn = Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (p * q)));
    const [u, v] = [Math.sin((1 - t) * turn) / Math.sin(turn) / p, Math.sin(t * turn) / Math.sin(turn) / q];
    const d: Vec3 = [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v];
    let far = 26;
    for (let k = 0; k < 60; k++) {
      const gap = field(middle[0] + d[0] * far, middle[1] + d[1] * far, middle[2] + d[2] * far);
      if (gap < 0.01) break;
      far -= gap * 0.8;
    }
    // Fuller where it is swept over the brow; the parting lies on the wood.
    const swept = angle > -75 && angle < 22 ? smooth(-75, -20, angle) * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.12)) : 0;
    const thick = r === 0 ? -0.9 : i === PARTING ? 0.15 : r === 1 ? 0.75 : r === 6 ? 0.5 : 1.05 + 1.15 * swept + 0.2 * Math.sin((i % (around.length - 1)) * 2.6);
    return add(middle, d, far + thick);
  }));
  web(mesh, rows.map((row) => row.map(put)).reverse(), (_, back, i) => {
    const r = steps.length - 1 - back;
    const angle = around[i]!;
    if (r === 0 || i === PARTING) return tone(HAIR, 0.02);
    const shine = 0.34 * bell(steps[r]!, 0.42, 0.2) * smooth(-120, -40, angle) * smooth(80, 10, angle);
    return tone(HAIR, 0.3 + shine + (r === 1 ? -0.14 : 0) + 0.11 * Math.sin(i * 2.4 + r * 0.8) - 0.1 * smooth(90, 170, Math.abs(angle)));
  });
  combed(mesh, rows);
}

const EAR = [[0.6, 5.7], [2.8, 5.5], [4.2, 3], [3.7, -0.6], [2.2, -3.8], [0.5, -5.6], [-0.5, -3], [-0.6, 2]] as const;
function ear(mesh: PaintMesh, s: number): void {
  // Its own directions: back and out along the ear, up, and the way it faces.
  const [out, up, face]: [Vec3, Vec3, Vec3] = [[s * 0.66, 0.1, -0.74], [s * 0.1, 0.99, 0.05], [s * 0.74, -0.05, 0.66]];
  const root: Vec3 = [s * 14.3, -4.4, -0.4];
  const rows = [[0.72, -1.9], [1, -0.7], [1.02, 0.2], [0.84, 0.75], [0.62, -0.1], [0.3, -0.75]].map(([k, f]) =>
    EAR.map(([x, y]) => put(add(add(add(root, out, 1.4 + (x - 1.4) * k!), up, y * k!), face, f!))));
  const shades = [0.34, 0.52, 0.78, 0.74, 0.32, 0.2];
  const closed = rows.map((row) => [...row, row[0]!]);
  web(mesh, closed, (_, r, i) => tone(WOOD, shades[r]! + (i % EAR.length > 5 ? -0.08 : 0)), s < 0);
  const inside = rows[rows.length - 1]!;
  const hole = inside.reduce<Vec3>((sum, p) => add(sum, p, 1 / inside.length), [0, 0, 0]);
  inside.forEach((p, i) => { const q = inside[(i + 1) % inside.length]!; shard(mesh, s > 0 ? [q, p, hole] : [p, q, hole], [tone(WOOD, 0.2), tone(WOOD, 0.2), DARK]); });
}

/** Its middle parting, the comb's furrows and a gloss that has yellowed: strands from the parting to the ear, one over the other. */
function combed(mesh: PaintMesh, rows: readonly (readonly Vec3[])[]): void {
  const at = (c: number, r: number): Vec3 => {
    const [i, k] = [Math.min(rows[0]!.length - 2, Math.floor(c)), Math.min(rows.length - 2, Math.floor(r))];
    const [u, v] = [c - i, r - k];
    return [0, 1, 2].map((n) => lerp(lerp(rows[k]![i]![n]!, rows[k]![i + 1]![n]!, u), lerp(rows[k + 1]![i]![n]!, rows[k + 1]![i + 1]![n]!, u), v)) as unknown as Vec3;
  };
  const strand = (from: [number, number], to: [number, number], tint: number, wide: number): void => stroke(mesh, [0, 0.33, 0.67, 1].map((k) => {
    const p = at(lerp(from[0], to[0], k), lerp(from[1], to[1], k) + 0.35 * Math.sin(Math.PI * k));
    const up = norm(add(p, [0, 4, -4], -1));
    return [put(add(p, up, 0.75)), up] as const;
  }), (k) => wide * Math.sin(Math.PI * (0.08 + 0.86 * k)), tone(HAIR, tint));
  for (let i = 0; i < 9; i++) strand([14.4 - 0.1 * i, 2 + i * 0.42], [13 - i * 1.15, 1.25 + (i % 3) * 0.25], i % 2 ? 0.96 : 0.05, i % 2 ? 0.0042 : 0.003);
  for (let i = 0; i < 3; i++) strand([16.6, 2.4 + i * 0.8], [18.6 + i, 1.3 + 0.2 * i], i % 2 ? 0.05 : 0.8, 0.003);
}

export function skull(list: Part[]): void {
  const mesh = piece(list, "head");
  skin(mesh);
  hair(mesh);
  for (const crack of [[[-3.2, 12.4], [-2.5, 10.6], [-3.5, 9], [-3, 7.4]], [[9.6, -1.4], [10.4, -3.2], [9.9, -5], [10.8, -7]]]) stroke(mesh, crack.map(([x, y]) => on(x!, y!, 0.2)), (k) => 0.0022 * (1 - 0.85 * k), DARK);
  for (const s of SIDES) {
    ear(mesh, s);
    // Nostrils, the fold round the smile, and the slot of the jaw drawn on down the cheek.
    stroke(mesh, [on(s * 1.1, -6.5, 0.12), on(s * 1.9, -6.75, 0.12), on(s * 2.6, -6.5, 0.12)], 0.0055, DARK);
    stroke(mesh, [[3.9, -5.4], [5.6, -6.2], [7.4, -7.5], [9, -9.2], [9.9, -11.4]].map(([x, y]) => on(s * x!, y!, 0.42)), (k) => 0.0045 * Math.sin(Math.PI * (0.12 + 0.8 * k)), tone(WOOD, 0.08));
    // Bags under its eyes, and cracks in the varnish of its brow and cheek.
    stroke(mesh, [[2.9, -3.4], [5.4, -4.5], [8.4, -4.2], [10.4, -2.6]].map(([x, y]) => on(s * x!, y!, 0.24)), (k) => 0.0026 * Math.sin(Math.PI * (0.1 + 0.8 * k)), tone(WOOD, 0.16));
    const brow = piece(list, `brow${s}`);
    const lift = s > 0 ? 0.7 : 0;
    stroke(brow, [[2.7, 5.5], [4.2, 7], [6.4, 7.9], [8.8, 7.6], [10.8, 5.9]].map(([x, y]) => on(s * x!, y! + lift, 0.3)), (k) => 0.0062 * Math.sin(Math.PI * (0.16 + 0.8 * k)) ** 0.7, (k) => tone(HAIR, 0.2 + 0.25 * k));
  }
}
