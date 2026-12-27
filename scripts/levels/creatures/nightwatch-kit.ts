import { FINE_STROKES, hex, type Look, PaintMesh, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, type Glow, type Part, type Rig, smooth } from "../../arena/creatures/rig";
import { type Finish, finished } from "./finish";
import { paint, SIDES, T } from "./terror-kit";

/**
 * Shared palette, exact anatomical joint anchors (metres, +z front, +x creature's left, y = 0 floor),
 * and standalone part-preview wrapper for Stage 3 of Level 9's final boss ("The Night Watch").
 */

export const NW = {
  // Cracked ivory porcelain & pale bone
  porcelain: paint("#e6dfd0"),
  porcelainLit: paint("#f6eedc"),
  porcelainShade: paint("#b5a894"),
  bone: paint("#dfd6c5"),
  boneLit: paint("#f0e7d6"),
  boneDark: paint("#988977"),
  // Linen bandages & tattered sheets
  linen: paint("#cac4b8", Skin.awning),
  linenLit: paint("#e3ddd0", Skin.awning),
  linenDark: paint("#8a837b", Skin.awning),
  // Stitched leather bellows & straps
  leather: paint("#4a3630"),
  leatherRidge: paint("#725344"),
  leatherDark: paint("#2c1f1e"),
  thread: paint("#c6ae8f"),
  // Wrought iron, headboard, bedframes & shutters
  iron: paint("#393742"),
  ironLit: paint("#66626f"),
  ironRust: paint("#533b33"),
  // Mourning velvet curtains
  velvet: paint("#312a40", Skin.awning),
  velvetLit: paint("#504664", Skin.awning),
  velvetDark: paint("#1f1b2c", Skin.awning),
  // Wood splints & shutter slats
  wood: paint("#654736", Skin.wood),
  woodLit: paint("#8d6748", Skin.wood),
  woodDark: paint("#3c2a24", Skin.wood),
  // Brass & bronze hardware
  brass: paint("#a87d45"),
  bronze: paint("#6b4c35"),
  patina: paint("#8b6c4c"),
  // Functional light colours (strict DreamAction rules)
  amber: T.amber,
  amberCore: paint("#ffdd78"),
  amberSmoke: paint("#d67824"),
  ember: T.ember,
  emberDark: paint("#b32c14"),
  hollow: paint("#18131d"),
} as const;

export const PART_NAMES = ["head", "torso", "canopy", "arms", "legs", "weapons"] as const;
export type PartName = (typeof PART_NAMES)[number];

/** Shared anchor coordinates in metres so every modular part mates cleanly at assembly. */
export const JOINTS = {
  root: [0, 0, 0] as Vec3,
  pelvis: [0, 2.08, -0.02] as Vec3,
  spine: [0, 2.34, -0.04] as Vec3,
  chest: [0, 3.00, 0.00] as Vec3,
  lantern: [0, 3.24, 0.10] as Vec3,
  neck: [0, 3.48, 0.04] as Vec3,
  head: [0, 3.64, 0.10] as Vec3,
  canopyRoot: [0, 3.44, -0.20] as Vec3,
  headboard: [0, 3.48, -0.27] as Vec3,
  wingL: [0.42, 3.46, -0.23] as Vec3,
  wingR: [-0.42, 3.46, -0.23] as Vec3,
  curtainL: [1.56, 4.92, -0.44] as Vec3,
  curtainR: [-1.56, 4.92, -0.44] as Vec3,
  shoulderUL: [0.72, 3.38, 0.02] as Vec3,
  shoulderUR: [-0.72, 3.38, 0.02] as Vec3,
  lockL: [0.76, 3.44, 0.14] as Vec3,
  lockR: [-0.76, 3.44, 0.14] as Vec3,
  elbowUL: [1.44, 2.74, 0.05] as Vec3,
  elbowUR: [-1.44, 2.74, 0.05] as Vec3,
  wristUL: [2.04, 2.12, 0.14] as Vec3,
  wristUR: [-2.04, 2.12, 0.14] as Vec3,
  shoulderLL: [0.54, 3.10, -0.02] as Vec3,
  shoulderLR: [-0.54, 3.10, -0.02] as Vec3,
  elbowLL: [0.94, 2.36, 0.08] as Vec3,
  elbowLR: [-0.94, 2.36, 0.08] as Vec3,
  wristLL: [1.24, 1.64, 0.22] as Vec3,
  wristLR: [-1.24, 1.64, 0.22] as Vec3,
  handLL: [1.30, 1.44, 0.25] as Vec3,
  handLR: [-1.30, 1.44, 0.25] as Vec3,
  bedframeL: [1.31, 1.43, 0.28] as Vec3,
  bedframeR: [-1.31, 1.43, 0.28] as Vec3,
  shutterL: [2.58, 3.08, 0.56] as Vec3,
  shutterR: [-2.58, 3.08, 0.56] as Vec3,
  hipL: [0.286, 2.022, -0.02] as Vec3,
  hipR: [-0.286, 2.022, -0.02] as Vec3,
  kneeL: [0.298, 1.12, 0.14] as Vec3,
  kneeR: [-0.298, 1.12, 0.14] as Vec3,
  ankleL: [0.316, 0.15, -0.02] as Vec3,
  ankleR: [-0.316, 0.15, -0.02] as Vec3,
} as const;

export const NIGHTWATCH_FINISH: Finish = {
  crease: 58,
  melt: 0.42,
  hollow: 0.65,
  around: 0.36,
  wear: 0.28,
  grain: 0.09,
  ground: 0.14,
  rim: 0.32,
};

export function addMesh(list: Part[], bone: string, lit: Part["lit"] = "plain"): PaintMesh {
  const mesh = new PaintMesh();
  list.push({ bone, lit, mesh });
  return mesh;
}

export function flatLook(color: string, skin: Look["skin"] = Skin.plaster): Look {
  return { color: hex(color), skin, map: FINE_STROKES };
}

/** Shifts a set of parts so its lowest point sits at y = 0 and X/Z are centered for standalone workshop inspection. */
export function normalizeForPreview(parts: readonly Part[], bones: readonly Bone[]): { parts: Part[]; bones: Bone[]; height: number; shadow: number } {
  let [minX, maxX, minY, maxY, minZ, maxZ] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const { mesh: { data } } of parts) {
    for (let i = 0; i < data.length; i += 14) {
      const [x, y, z] = [data[i]!, data[i + 1]!, data[i + 2]!];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  }
  if (!Number.isFinite(minY)) return { parts: [...parts], bones: [...bones], height: 1, shadow: 0.5 };
  const dx = (minX + maxX) / 2;
  const dy = minY;
  const dz = (minZ + maxZ) / 2;
  const shiftedParts = parts.map((p) => {
    const mesh = new PaintMesh();
    const src = p.mesh.data;
    for (let i = 0; i < src.length; i += 14) {
      mesh.data.push(
        src[i]! - dx, src[i + 1]! - dy, src[i + 2]! - dz,
        src[i + 3]!, src[i + 4]!, src[i + 5]!,
        src[i + 6]!, src[i + 7]!, src[i + 8]!,
        src[i + 9]!, src[i + 10]!, src[i + 11]!, src[i + 12]!, src[i + 13]!,
      );
    }
    return { ...p, mesh };
  });
  const shiftedBones = bones.map((b) => ({ ...b, at: [b.at[0] - dx, b.at[1] - dy, b.at[2] - dz] as Vec3 }));
  const height = Math.max(0.25, maxY - minY);
  const shadow = Math.max(0.3, Math.hypot(maxX - minX, maxZ - minZ) * 0.35);
  return { parts: shiftedParts, bones: shiftedBones, height, shadow };
}

/** Wraps one modular part as a standalone Creature so nightwatch-views.mjs can inspect it in flat & painted modes. */
export function standalonePart(
  name: string,
  bones: readonly Bone[],
  build: (list: Part[]) => void,
  finishOpts: Finish = NIGHTWATCH_FINISH,
): Creature {
  const raw: Part[] = [];
  build(raw);
  // Filter to only bones referenced or their ancestors, re-parenting top bones to root if needed.
  const keptNames = new Set(bones.map((b) => b.name));
  const localBones: Bone[] = bones.map((b) => (b.parent && keptNames.has(b.parent) ? b : { name: b.name, at: b.at }));
  const norm = normalizeForPreview(raw, localBones);
  const base: Creature = {
    name,
    height: norm.height,
    shadow: norm.shadow,
    bones: norm.bones,
    parts: () => norm.parts,
    acts: { idle: { seconds: 4, loops: true }, rest: { seconds: 1, loops: true } },
    pose(_rig: Rig, _act: string, _t: number) {
      // Hold modelled rest pose cleanly for review inspection.
    },
    glow(_act: string, _t: number, { time }): Glow {
      const pulse = 0.15 * Math.sin(time * 3);
      return { weak: 1.15 + pulse, threat: 1.0, gone: 0 };
    },
  };
  return finished(base, finishOpts);
}

export { SIDES, smooth };
