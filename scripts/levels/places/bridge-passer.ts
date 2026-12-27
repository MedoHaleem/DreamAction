import { PaintMesh, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { headParts, JOINT } from "../creatures/leviathan-head";
import { coilAlong } from "./bridge-coils";

/** Half as wide as its body is, how long it is from nose to tail, and how fast it swims, in metres. */
export const PASSER = { size: 0.52, long: 21, fast: 3.6 } as const;
/**
 * The Leviathan as it swims by behind the panes of the passage, along -z: smaller than it is, so that head, back and belly are
 * all to be seen in one pane. Its head is the one of the creature itself, about the joint of its neck.
 */
export const passerMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  for (const { mesh: part } of headParts()) for (let i = 0; i < part.data.length; i += STRIDE) {
    const one = part.data.slice(i, i + STRIDE);
    // It is modelled as it looks along +z.
    for (const [k, from] of [[0, JOINT.head], [3, [0, 0, 0]]] as const) [one[k], one[k + 1], one[k + 2]] = [-(one[k]! - from[0]), one[k + 1]! - from[1], -(one[k + 2]! - from[2])];
    mesh.data.push(...one);
  }
  const way: Vec3[] = [[0, -0.2, -0.05], [0, -0.62, 0.35], [0, -0.75, 1.3]];
  for (let z = 3; z <= PASSER.long; z += 1.5) way.push([0, -0.45 + 0.42 * Math.sin(z * 0.95 - 3.6), z]);
  coilAlong(mesh, way, (k) => PASSER.size * (k < 0.08 ? 0.72 + k * 3.5 : k < 0.55 ? 1 : 1 - (k - 0.55) * 1.9), (k) => (k < 0.05 ? [0, 0.6, 0.8] : [0, 1, 0]), { piece: 0.55 });
  return mesh;
};
