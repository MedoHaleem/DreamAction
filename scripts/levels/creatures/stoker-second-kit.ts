import { FINE_STROKES, hex, type Look, PaintMesh, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, type Glow, type Part, type Rig, smooth } from "../../arena/creatures/rig";
import { type Finish, finished } from "./finish";
import { paint, SIDES, T } from "./terror-kit";

/**
 * Shared palette, exact anatomical joint anchors (metres, +z front, +x creature's left, y = 0 floor),
 * triangle budgets, and standalone preview wrapper for Form 2 of The Stoker ("The Uncoupled Engine").
 */

export const UNCOUPLED = {
  // Forged locomotive black/charcoal iron & grimy gunmetal steel
  iron: paint("#242328"),
  ironLit: paint("#424048"),
  ironDark: paint("#141318"),
  steel: paint("#52555e"),
  steelLit: paint("#6e727c"),
  // Oxidized boiler rust & darkened copper steam piping
  rust: paint("#4d2719"),
  rustLit: paint("#6d3822"),
  copper: paint("#7d472e"),
  copperLit: paint("#9a5b3c"),
  copperDark: paint("#522b1b"),
  // Muted dark locomotive bronze rings, elbows & hubs (plain, desaturated so ONLY core + orbs carry amber weight)
  brass: paint("#6a512c"),
  brassLit: paint("#84683b"),
  brassDark: paint("#423119"),
  // Soot & dark firebox hollows
  soot: paint("#0c0b10"),
  // Functional light colours (strict DreamAction rules)
  amber: T.amber,
  amberCore: paint("#ffba3b"),
  amberDeep: paint("#c86614"),
  ember: T.ember,
  emberHot: paint("#ff6e26"),
  emberDark: paint("#8a1c0b"),
} as const;

export const PART_NAMES = ["head", "torso", "back", "arms", "legs", "weapons"] as const;
export type PartName = (typeof PART_NAMES)[number];

/** Per-part triangle budgets summing to 14,500 (leaving 1,500 headroom under the 16,000 boss cap). */
export const BUDGETS: Readonly<Record<PartName, number>> = {
  head: 1800,
  torso: 3400,
  back: 2200,
  arms: 2400,
  legs: 2600,
  weapons: 2100,
};

/** Exact shared 3D anchor coordinates in metres (+x left, +y up, +z forward, y = 0 floor). */
export const JOINTS = {
  root: [0, 0, 0] as Vec3,
  pelvis: [0, 1.88, -0.02] as Vec3,
  spine: [0, 2.24, -0.02] as Vec3,
  chest: [0, 2.74, 0.00] as Vec3,
  core: [0, 2.74, 0.06] as Vec3,
  govL: [0.46, 3.33, 0.22] as Vec3,
  govR: [-0.46, 3.33, 0.22] as Vec3,
  neck: [0, 3.26, 0.04] as Vec3,
  head: [0, 3.36, 0.08] as Vec3,
  stackL: [0.24, 3.44, -0.15] as Vec3,
  stackR: [-0.24, 3.44, -0.15] as Vec3,
  wingRoot: [0, 3.04, -0.28] as Vec3,
  wingL: [0.34, 3.10, -0.30] as Vec3,
  wingR: [-0.34, 3.10, -0.30] as Vec3,
  shoulderL: [0.76, 3.04, 0.00] as Vec3,
  shoulderR: [-0.76, 3.04, 0.00] as Vec3,
  elbowL: [1.04, 2.22, 0.02] as Vec3,
  elbowR: [-0.98, 2.26, 0.02] as Vec3,
  wristL: [1.41, 2.12, 0.14] as Vec3,
  wristR: [-1.02, 1.62, 0.06] as Vec3,
  handL: [1.43, 2.12, 0.16] as Vec3,
  handR: [-1.02, 1.54, 0.06] as Vec3,
  hipL: [0.30, 1.84, -0.02] as Vec3,
  hipR: [-0.30, 1.84, -0.02] as Vec3,
  kneeL: [0.38, 1.04, 0.08] as Vec3,
  kneeR: [-0.38, 1.04, 0.08] as Vec3,
  wheelL: [0.63, 1.04, 0.08] as Vec3,
  wheelR: [-0.63, 1.04, 0.08] as Vec3,
  footL: [0.40, 0.16, 0.04] as Vec3,
  footR: [-0.40, 0.16, 0.04] as Vec3,
  halberd: [1.43, 2.12, 0.16] as Vec3,
  flailChain: [-1.02, 1.48, 0.06] as Vec3,
  flailHead: [-1.02, 0.68, 0.06] as Vec3,
} as const;

/** Keep rim low (< 0.2) for dark riveted iron so black iron stays rich and heavy (`BUILDING.md`). */
export const UNCOUPLED_FINISH: Finish = {
  crease: 55,
  melt: 0.28,
  hollow: 0.72,
  around: 0.34,
  wear: 0.24,
  grain: 0.08,
  ground: 0.12,
  rim: 0.18,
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

/** Wraps one modular part as a standalone Creature so stoker-second-views.mjs can inspect it in flat & painted modes. */
export function standalonePart(
  name: string,
  bones: readonly Bone[],
  build: (list: Part[]) => void,
  finishOpts: Finish = UNCOUPLED_FINISH,
): Creature {
  const raw: Part[] = [];
  build(raw);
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
      const pulse = 0.14 * Math.sin(time * 3.2);
      return { weak: 1.2 + pulse, threat: 1.05, gone: 0 };
    },
  };
  return finished(base, finishOpts);
}

export { SIDES, smooth };
