import { norm, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { HEAD_AT, LIMBS } from "./tallow-limbs";
import { nodded } from "./tallow-rig";
import { look } from "./tallow-wax";
import { mix, SIDES } from "./terror-kit";

/**
 * The cold that creeps over him when his flame goes out: white crusts on his skin, patch after patch, with cracks between them.
 * They are modelled SMALL times as narrow, as upright lines without breadth within him, so that no picture shows them before the pose widens their `cold-` bones.
 */

const WHITE: Rgb = [0.5, 0.56, 0.66], SHADE: Rgb = [0.12, 0.15, 0.25], CRACK: Rgb = [0.02, 0.022, 0.04];
const patchy = ([x, y, z]: Vec3): number => 0.5 + 0.3 * Math.sin(x * 21 + 2.4 * Math.sin(y * 11)) + 0.2 * Math.sin(y * 27 - z * 19 + 1.3);

export const SMALL = 1000;
/** Bones that a crust of their own hangs on. */
const SKINNED = /^(chest|head|hips|arm|fore|thigh)/;
export function frost(parts: readonly Part[], bones: readonly Bone[]): Part[] {
  const made: Part[] = cracks();
  for (const { bone, mesh: { data }, bend, lit } of parts) {
    if (lit === "sculpt" || !SKINNED.test(bone)) continue;
    const meshes: Record<string, PaintMesh> = {};
    for (let i = 0; i < data.length; i += 42) {
      const corners = [0, 14, 28].map((k) => ({ p: [data[i + k]!, data[i + k + 1]!, data[i + k + 2]!] as Vec3, n: [data[i + k + 3]!, data[i + k + 4]!, data[i + k + 5]!] as Vec3 }));
      const c = [0, 1, 2].map((k) => (corners[0]!.p[k]! + corners[1]!.p[k]! + corners[2]!.p[k]!) / 3) as unknown as Vec3;
      const wax = data[i + 6]! + data[i + 20]! + data[i + 34]! > 1.1;
      const n = corners[0]!.n;
      // Only on wax, where it is seen: in front, above and at the sides.
      if (!wax || n[2] < -0.45 || patchy(c) < 0.91 || (bone === "head" && c[1] > 1.32) || (bone === "chest" && Math.abs(c[0]) < 0.05 && c[1] < 0.9)) continue;
      // Every crust hangs on one bone; where the skin bends between two there is none.
      const by = bend?.(c) ?? { bone, share: 0 };
      if (by.share > 0.2 && by.share < 0.8) continue;
      const on = by.share > 0.5 ? by.bone : bone;
      if (!SKINNED.test(on)) continue;
      const mesh = (meshes[on] ??= piece([], on));
      const comes = 0.15 + 0.7 * (1 - Math.min(1, Math.max(0, (patchy(c) - 0.4) / 0.6))) + 0.12 * Math.sin(c[1] * 40) ** 2;
      for (const { p, n: m } of corners) mesh.vertex([p[0] + m[0] * 0.003, p[1] + m[1] * 0.003, p[2] + m[2] * 0.003], m, look(mix(SHADE, WHITE, Math.min(1, Math.max(0, 0.42 + 0.4 * m[1] + 0.3 * m[2]))), comes));
    }
    for (const [on, mesh] of Object.entries(meshes)) made.push({ bone: `cold-${on}`, lit: "crack", mesh });
  }
  for (const { bone, mesh: { data } } of made) {
    const { at } = bones.find(({ name }) => name === bone)!;
    for (let i = 0; i < data.length; i += 14) for (const k of [0, 2]) data[i + k] = at[k]! + (data[i + k]! - at[k]!) / SMALL;
  }
  return made;
}
/** Black lines that run zigzag through the crust. */
function cracks(): Part[] {
  const made: Part[] = [];
  const line = (bone: string, on: (lift: number) => readonly Vec3[]): void => {
    const mesh = piece([], bone);
    const [points, above] = [on(0.007), on(0.017)];
    points.slice(1).forEach((b, i) => {
      const a = points[i]!;
      const [d, out] = [[0, 1, 2].map((k) => b[k]! - a[k]!), norm([0, 1, 2].map((k) => above[i]![k]! - a[k]!) as unknown as Vec3)] as [number[], Vec3];
      const across = norm([d[1]! * out[2] - d[2]! * out[1], d[2]! * out[0] - d[0]! * out[2], d[0]! * out[1] - d[1]! * out[0]]);
      const beside = (p: Vec3, k: number): Vec3 => [p[0] + across[0] * k, p[1] + across[1] * k, p[2] + across[2] * k];
      mesh.quad(beside(a, -0.0045), beside(a, 0.0045), beside(b, 0.0045), beside(b, -0.0045), look(CRACK, 0.5 + 0.1 * i), out);
    });
    made.push({ bone, lit: "crack", mesh });
  };
  for (const s of SIDES) {
    const { arm, leg } = LIMBS[s]!;
    line(`cold-arm${s}`, (lift) => [0.1, 0.17, 0.23, 0.31, 0.38, 0.45].map((u, i) => arm.at(u, (i % 2 ? 0.35 : -0.3) + 0.1 * i, lift)));
    line(`cold-fore${s}`, (lift) => [0.55, 0.63, 0.72, 0.8, 0.9].map((u, i) => arm.at(u, i % 2 ? -0.3 : 0.4, lift)));
    line(`cold-thigh${s}`, (lift) => [0.1, 0.15, 0.2, 0.25, 0.3].map((u, i) => leg.at(u, i % 2 ? 1.9 : 1.3, lift)));
  }
  line("cold-head", (lift) => [[0.55, 1.31], [0.35, 1.27], [0.5, 1.24], [0.2, 1.21], [0.35, 1.17]].map(([a, y]) => nodded(HEAD_AT(a!, y!, lift))));
  line("cold-head", (lift) => [[-0.7, 1.3], [-0.45, 1.25], [-0.62, 1.2], [-0.4, 1.15]].map(([a, y]) => nodded(HEAD_AT(a!, y!, lift))));
  return made;
}
