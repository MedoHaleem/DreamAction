import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part, Skin } from "../../arena/creatures/rig";
import bones from "./shuttered-sleeper-bones.json";
import url from "./shuttered-sleeper-skin.webp?url";

/**
 * The two bodies of the Kept Bed as they were modelled: corners on their bones, and one picture for both. The numbers lie in
 * `shuttered-sleeper-skin.json`, twenty bytes for each corner that differs, and are asked for only where the boss is.
 */

interface Packed {
  span: number;
  different: number;
  corners: number;
  data: string;
}
/** Numbers for a corner: place, normal, the way its outline grows, place on the picture, two bones, the share of the second, whether it shines. */
export const WIDE = 15;
const BYTES = 20;

export const BED_BONES = bones.bed as unknown as readonly Bone[];
export const UNDER_BONES = bones.under as unknown as readonly Bone[];

function unpack(packed: Packed): Float32Array {
  const bytes = Uint8Array.from(atob(packed.data), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const all = new Float32Array(packed.corners * WIDE);
  for (let i = 0; i < packed.corners; i++) {
    const at = view.getUint16(packed.different * BYTES + i * 2, true) * BYTES;
    const short = (k: number): number => (view.getInt16(at + k * 2, true) / 32767) * packed.span;
    const way = (k: number): number => view.getInt8(at + 6 + k) / 127;
    all.set([
      short(0), short(1), short(2), way(0), way(1), way(2), way(3), way(4), way(5), view.getUint16(at + 12, true) / 65535, view.getUint16(at + 14, true) / 65535,
      view.getUint8(at + 16), view.getUint8(at + 17), view.getUint8(at + 18) / 255, view.getUint8(at + 19),
    ], i * WIDE);
  }
  return all;
}
let [unpacked, image]: [Float32Array | undefined, HTMLImageElement | undefined] = [undefined, undefined];
const corners = (): Float32Array => {
  if (!unpacked) throw new Error("Nobody has waited for the skin of the Kept Bed");
  return unpacked;
};
export const skin: Skin = {
  async load() {
    // Tests have no pictures.
    const seen = typeof Image === "undefined" ? undefined : new Image();
    if (seen) seen.src = url;
    const [{ default: packed }] = await Promise.all([import("./shuttered-sleeper-skin.json"), seen?.decode()]);
    [unpacked, image] = [unpacked ?? unpack(packed as unknown as Packed), seen];
  },
  corners, picture: () => image!, gain: 1,
};

/** The same corners as parts, for whoever measures the body: one for each bone, in no order of triangles. Nothing draws them. */
export function parts(bones: readonly Bone[]): Part[] {
  const all = corners();
  const sorted = new Map<string, { bone: string; lit: boolean; at: number[] }>();
  for (let i = 0; i < all.length; i += WIDE) {
    const [bone, lit] = [bones[all[i + 11]!]!.name, all[i + 14]! > 0.5];
    const key = `${bone}${lit}`;
    if (!sorted.has(key)) sorted.set(key, { bone, lit, at: [] });
    sorted.get(key)!.at.push(i);
  }
  return [...sorted.values()].map(({ bone, lit, at }) => {
    const mesh = new PaintMesh();
    const second = new Map<string, { bone: string; share: number }>();
    for (const i of at) {
      const p: Vec3 = [all[i]!, all[i + 1]!, all[i + 2]!];
      mesh.data.push(...p, all[i + 3]!, all[i + 4]!, all[i + 5]!, 0.5, 0.5, 0.5, 0, 0, 0, 0, 0);
      second.set(p.join(), { bone: bones[all[i + 12]!]!.name, share: all[i + 13]! });
    }
    return { bone, lit: lit && !bone.startsWith("piece") ? "weak" : "sculpt", mesh, bend: (p) => second.get(p.join()) ?? { bone, share: 0 } };
  });
}
