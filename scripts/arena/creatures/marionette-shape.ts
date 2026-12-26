import { PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { along, CROSS, ELBOW, HEAD_STRING, named, onSide, STRINGS, WRIST } from "./marionette-bones";
import { skirt, trunk } from "./marionette-coat";
import { control, thread } from "./marionette-cross";
import { C, lamp, limb, mirrored, type Row, WORLD } from "./marionette-forms";
import { head } from "./marionette-head";
import { limbs } from "./marionette-limbs";
import type { Part } from "./rig";

export * from "./marionette-bones";

/** How strongly cloth is painted light and dark. */
const CLOTH = { low: 0.3, high: 1.42, edge: 0.34 } as const;

/** The whole Marionette. What it has twice is drawn on its left and mirrored. */
export function marionetteParts(): Part[] {
  const side = (part: Part, name: "L" | "R"): Part => {
    const { bend } = part;
    const flip = name === "R" ? -1 : 1;
    return {
      ...part, bone: named(part.bone, name), mesh: name === "R" ? mirrored(part.mesh) : part.mesh,
      ...(bend && { bend: ([x, y, z]: Vec3) => {
        const second = bend([x * flip, y, z]);
        return { bone: named(second.bone, name), share: second.share };
      } }),
    };
  };
  // Hands are held up as often as they hang, so no side of them may be the dark one. Wood has no light of its own.
  const pale = (c: Rgb): boolean => Math.max(...c) > 0.4;
  const looks: readonly (readonly [RegExp, Parameters<typeof lamp>[1]])[] = [
    [/^(head|jaw)/, { low: 0.2, high: 1.05, edge: 0.3, glow: 0.95, shines: pale }], [/^(hand|finger)/, { low: 0.72, high: 1.08, edge: 0, glow: 0.95, shines: pale }],
    [/^(skirt|scarf)/, CLOTH], [/./, { low: 0.35, high: 1.5, edge: 0.4 }],
  ];
  const silver = (c: Rgb): boolean => c[2] > c[0];
  const shaded = (list: Part[]): Part[] => list.map((part) => {
    if (part.lit) return part;
    const metal = !part.bend && !/^(head|jaw|hand|finger|skirt|scarf|hips)/.test(part.bone) && silver([part.mesh.data[6]!, part.mesh.data[7]!, part.mesh.data[8]!]);
    return { ...part, mesh: lamp(part.mesh, part.bend ? CLOTH : metal ? { low: 0.25, high: 2.3, edge: 0.45, glow: 0.8, shines: silver } : looks.find(([name]) => name.test(part.bone))![1]) };
  });
  const both = shaded(limbs());
  return [
    ...shaded([...head(), ...trunk()]), control(), ...thread("Head", "", along(CROSS, HEAD_STRING.from, 1), false),
    ...(["L", "R"] as const).flatMap((name) => {
      const way = name === "L" ? 1 : -1;
      const cords = ([["Elbow", ELBOW], ["Wrist", WRIST]] as const).map(([joint, at]): Part => {
        const mesh = new PaintMesh();
        // The one of the flying hand passes close to his eye, and gets thin there piece by piece.
        const pieces = joint === "Wrist" && name === "R" ? 12 : 1;
        limb(mesh, { ...WORLD, o: onSide(at, way) }, Array.from({ length: pieces + 1 }, (_, i): Row => [i / pieces - 1, 0, 0, 0.02, 0.02]), { color: C.ember }, { sides: 5, ends: "none" });
        return { bone: `stringCord${joint}${name}`, lit: "cord", thick: 0.02 / Math.cos(Math.PI / 5), mesh };
      });
      return [
        ...both.map((part) => side(part, name)), ...shaded(skirt(name)).map((part) => side(part, name)), ...cords,
        ...STRINGS.flatMap(({ name: joint, from, slack }) => thread(joint, name, onSide(along(CROSS, from as Vec3, 1), way), slack)),
      ];
    }),
  ];
}
