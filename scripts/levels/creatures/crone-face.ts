import { blend, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Part, smooth } from "../../arena/creatures/rig";
import { black, cm, cord, type Corner, hull, rod, tri, yarn } from "./crone-kit";
import { piece } from "./opera-chamber";
import { SIDES, TURN } from "./terror-kit";

/** The face of the Needle-Crone: a skull with clear planes that yarn has grown over, holes for eyes and nose, and a mouth that will not shut. Centimetres. */

export const NECK: Vec3 = [0, 164, -2], HEAD: Vec3 = [0, 177, 10], JAW: Vec3 = [0, 177, 15];
/** Loose threads hang from here: two bunches at her temples and one behind, each with a tail that comes after. */
const BUNCHES = { "-1": [-15.5, 192, 18], "1": [15.5, 192, 18], back: [0, 186, -3] } as const;
export const headBones: Bone[] = [
  { name: "neck", parent: "chest", at: cm(...NECK) }, { name: "head", parent: "neck", at: cm(...HEAD) }, { name: "jaw", parent: "head", at: cm(...JAW) },
  ...Object.entries(BUNCHES).flatMap(([name, [x, y, z]]): Bone[] => [{ name: `hair${name}`, parent: "head", at: cm(x, y, z) }, { name: `tail${name}`, parent: `hair${name}`, at: cm(x, y - 19, z - (name === "back" ? 7 : 0)) }]),
];

/**
 * Half of her face, read off the front view (across, up) and the side view (forward), and how light each point is. The other half is its
 * mirror picture. Which three points make a facet was worked out once, so that every one of them is as compact as it can be.
 */
// <points>
const POINTS: readonly (readonly [number, number, number, number])[] = [
  [0, 206.4, 27.5, 0.1], [0, 199.4, 33.6, 0.3], [0, 193.2, 35.6, 0.45], [0, 189, 34.3, 0], [0, 185.8, 36.2, 0.4], [0, 183.6, 37.6, 0.55], [0, 178.7, 35.2, 0.2], [0, 176.9,
  35.4, 0.35], [0, 163.2, 32.2, 0.3], [0, 160.6, 30.2, -0.1], [0, 183, 36.2, -1], [1.1, 181.4, 34.6, -1], [1.9, 179.4, 33.8, -1], [0, 179.4, 33.6, -1.3], [0, 181, 30.5,
  -2], [1.5, 183, 36, 0.35], [2.7, 180.2, 34.4, 0.1], [2.3, 178.4, 34.4, 0], [2.4, 187.2, 34, 0.25], [3.7, 191, 35, 0.5], [7.3, 192.6, 34.4, 0.55], [11, 191.2, 31.4, 0.45],
  [12.6, 187.2, 29.2, 0.35], [11.2, 183, 30.2, 0.4], [7.2, 181.5, 32.8, 0.45], [3.6, 183.2, 34.2, 0.3], [3.4, 187.2, 33.1, -0.75], [4.4, 190.2, 34.1, -0.75], [7.3, 191.5,
  33.5, -0.75], [10.3, 190.4, 30.5, -0.75], [11.5, 187.2, 28.3, -0.75], [10.4, 183.8, 29.3, -0.75], [7.2, 182.6, 31.9, -0.75], [4.3, 184, 33.3, -0.75], [4.3, 187.1, 28.5,
  -2], [5.1, 189.5, 29.5, -2], [7.3, 190.5, 28.9, -2], [9.6, 189.6, 25.9, -2], [10.6, 187.1, 23.7, -2], [9.7, 184.5, 24.7, -2], [7.2, 183.6, 27.3, -2], [5, 184.6, 28.7,
  -2], [7.3, 187, 24, -2], [0, 175.8, 35.3, 0.4], [3, 175.4, 34.4, 0.35], [5.1, 172.8, 32.4, 0.25], [5.2, 167.8, 30.4, 0.25], [3.2, 165, 31, 0.35], [0, 164.6, 32, 0.4], [0,
  174.9, 34.5, -0.8], [2.5, 174.6, 33.6, -0.8], [4.2, 172.4, 31.6, -0.8], [4.3, 168.2, 29.6, -0.8], [2.7, 165.9, 30.2, -0.8], [0, 165.5, 31.2, -0.8], [0, 174.2, 28.3, -2],
  [2.1, 173.9, 27.4, -2], [3.6, 172.1, 25.4, -2], [3.6, 168.6, 23.4, -2], [2.2, 166.6, 24, -2], [0, 166.3, 25, -2], [0, 170.6, 20, -2], [4, 197.6, 34.4, 0.3], [8.2, 198.6,
  32.2, 0.3], [12, 196.2, 28.4, 0.2], [14.4, 191.6, 24.6, 0.05], [15.6, 187, 19, -0.1], [6.5, 205.4, 27, 0.05], [12, 202.2, 23.4, -0.05], [15.4, 196, 19, -0.1], [10.6, 180,
  30.6, 0.45], [13.6, 183, 26.4, 0.45], [15.6, 184.2, 20, 0.2], [14.6, 180.6, 21, -0.1], [6.2, 178.4, 33, 0.2], [8.4, 176.4, 28, -0.55], [12, 176.8, 21.6, -0.7], [7.2, 172,
  28.4, -0.35], [9.6, 170.4, 22.4, -0.6], [12.6, 175, 14, -0.5], [6.6, 166.4, 28, -0.05], [8.8, 167.2, 21.4, -0.2], [3.2, 162.6, 31.4, 0.2], [3.6, 160.7, 28.6, -0.1], [6.4,
  163.4, 25, -0.15], [11, 170.8, 14, -0.4],
];
const FACETS = `
  0,1,67, 1,2,62, 1,62,67, 2,3,19, 2,19,62, 3,4,18, 3,18,19, 4,5,15, 4,15,18, 5,10,15, 6,7,17, 6,12,13, 17,12,6, 44,17,7, 7,43,44, 8,9,82, 8,47,48, 82,47,8, 83,82,9,
  14,11,10, 10,11,15, 13,12,11, 11,12,16, 14,13,11, 25,15,11, 11,16,25, 17,16,12, 33,18,15, 15,25,33, 16,17,74, 16,24,25, 74,24,16, 17,44,74, 27,19,18, 18,26,27, 33,26,18,
  28,20,19, 19,20,62, 19,27,28, 29,21,20, 20,21,64, 20,28,29, 63,62,20, 64,63,20, 29,22,21, 21,22,65, 65,64,21, 31,23,22, 22,23,71, 22,29,30, 22,30,31, 66,65,22, 72,66,22,
  22,71,72, 31,24,23, 23,24,70, 23,70,71, 32,25,24, 24,31,32, 74,70,24, 25,32,33, 35,27,26, 26,33,41, 26,34,35, 41,34,26, 36,28,27, 27,35,36, 36,29,28, 37,30,29, 29,36,37,
  39,31,30, 30,37,38, 30,38,39, 39,32,31, 40,33,32, 32,39,40, 33,40,41, 42,35,34, 34,41,42, 42,36,35, 42,37,36, 42,38,37, 42,39,38, 42,40,39, 42,41,40, 50,44,43, 43,49,50,
  50,45,44, 44,45,75, 75,74,44, 45,50,51, 45,51,77, 77,75,45, 53,47,46, 46,47,80, 46,52,53, 77,52,46, 78,77,46, 81,78,46, 46,80,81, 53,48,47, 84,80,47, 47,82,84, 48,53,54,
  56,50,49, 49,55,56, 56,51,50, 58,52,51, 51,52,77, 51,56,57, 51,57,58, 59,53,52, 52,58,59, 59,54,53, 54,59,60, 61,56,55, 61,57,56, 61,58,57, 61,59,58, 61,60,59, 62,63,67,
  63,64,68, 68,67,63, 64,65,69, 69,68,64, 65,66,69, 73,71,70, 76,73,70, 70,74,75, 70,75,76, 73,72,71, 73,76,79, 79,76,75, 75,77,85, 85,79,75, 77,78,85, 78,81,85, 84,81,80,
  82,83,84`;
// </points>
const facets = FACETS.trim().split(/\s+/).map((one) => one.split(",").filter(Boolean).map(Number) as [number, number, number]);

/** The jaw hangs by itself: it takes along what lies below the corners of the mouth. */
const jawed = ([, y]: Vec3): { bone: string; share: number } => ({ bone: "jaw", share: smooth(1.738, 1.684, y) });

/** The crown, wound round and round: [up, half its breadth, middle, how deep in front, how deep behind]. */
const CROWN = [[209.6, 5.5, 14, 6, 6.5], [207, 10.6, 14, 12.6, 12], [201.4, 14.8, 14, 17, 15.6], [194, 16.2, 14, 15, 17], [186.6, 15.9, 13, 8, 16], [179, 13.6, 11, 4, 12], [173.4, 9.4, 9, 4, 7]] as const;
const crown = (y: number, a: number, lift = 0): Vec3 => {
  const n = Math.max(0, Math.min(CROWN.length - 2, CROWN.findIndex(([h]) => h <= y) - 1)), [p, q] = [CROWN[n]!, CROWN[n + 1]!];
  const k = (p[0] - y) / (p[0] - q[0]);
  const [w, z, before, behind] = [1, 2, 3, 4].map((i) => p[i]! + (q[i]! - p[i]!) * k) as [number, number, number, number];
  const c = Math.cos(a);
  return cm(Math.sin(a) * (w + lift), y, z + c * ((c > 0 ? before : behind) + lift));
};

export function head(list: Part[]): void {
  const mesh = piece(list, "head", "plain", jawed);
  for (const s of SIDES) {
    const corner = (i: number): Corner => {
      const [x, y, z, shade] = POINTS[i]!;
      const p = cm(s * x, y, z);
      const c = yarn(p, [0, 0.3, 0.9], shade * 1.35 + 0.18);
      return { p, color: shade <= -1.2 ? black : shade < -0.6 && y < 196 && !(Math.abs(x) > 7.6 && y < 180) ? blend(scale(c, 0.4), black, 0.5) : c };
    };
    for (const [a, b, c] of facets) { if (s > 0) tri(mesh, corner(a), corner(b), corner(c)); else tri(mesh, corner(a), corner(c), corner(b)); }
  }
  // Under the jaw, back to the throat.
  const under = [[0, 160.6, 30.2], [3.6, 160.7, 28.6], [6.4, 163.4, 25], [8.8, 167.2, 21.4], [11, 170.8, 14], [12.6, 175, 14]] as const;
  for (const s of SIDES) under.slice(0, -1).forEach((p, i) => {
    const three = [p, under[i + 1]!, [0, 171, 14] as const].map(([x, y, z]): Corner => ({ p: cm(s * x, y, z), color: scale(yarn(cm(s * x, y, z), [0, -1, 0], -0.5), 0.7) }));
    if (s > 0) tri(mesh, three[0]!, three[2]!, three[1]!); else tri(mesh, three[0]!, three[1]!, three[2]!);
  });
  hull(mesh, CROWN.map(([y]) => Array.from({ length: 13 }, (_, i) => crown(y, (i / 13) * TURN))).reverse(), (p, n) => yarn(p, n, -0.32), { ends: "last", hole: ([, y, z]) => z > 0.262 && y < 2.02 });
  // Cords over the crown: some cross upon her brow, the rest run about the back of her head.
  for (const [y0, a0, y1, a1, bow, wide, light] of [
    [187, -1.5, 207, 0.9, 2, 2.4, 0.5], [189, 1.45, 206.4, -1, 2, 2.4, 0.3], [197, -1.25, 200.4, 1.35, 3.5, 2, 0.1], [201, 1.3, 196, -1.3, 4.5, 2, 0.4], [208, 0.9, 199, -1.6, 1, 2.2, 0.2], [195.5, 1.3, 191.5, -1.25, 1.2, 1.9, 0.3],
    [181, 1.75, 192, 4.6, 6, 2.6, 0.25], [190, 1.6, 184, 4.7, 5, 2.6, 0], [199, 1.5, 190, 4.8, 5, 2.5, 0.3], [178, 2, 199, 4.5, 2, 2.6, 0.1], [204, 1.6, 202, 4.6, 4, 2.4, 0.15],
  ] as const) {
    const steps = 8;
    const line = Array.from({ length: steps + 1 }, (_, i) => { const k = i / steps; return crown(y0 + (y1 - y0) * k + bow * Math.sin(k * Math.PI), a0 + (a1 - a0) * k, 0.7); });
    cord(mesh, line, ([x, y, z]) => [x, y - 1.92, z - 0.13], wide, 1.3, light);
  }
  hair(list);
}

/** Threads that have come loose. Each ends blunt, as if bitten off. */
const LOOSE: readonly [keyof typeof BUNCHES, readonly (readonly [number, number, number])[]][] = [
  ["-1", [[-13, 203, 16], [-16.6, 194, 16], [-17, 186, 15], [-21, 177.6, 16]]], ["-1", [[-13, 203, 21], [-16.8, 192, 21], [-17.4, 176, 21.6], [-18.4, 159, 20.6]]], ["-1", [[-11, 202, 26], [-14.8, 191, 25.4], [-13.9, 171, 25], [-14.9, 147.6, 24]]],
  ["1", [[13, 203, 13], [17, 194, 12], [19.4, 180, 11.6], [21.4, 168.6, 12.6]]], ["1", [[11, 202, 26], [15.8, 192, 25], [15.2, 178, 25.6], [14.6, 161.4, 24.6]]], ["1", [[13, 203, 20], [17.4, 192, 19.4], [17, 171, 19], [18, 149, 18]]], ["1", [[12, 203, 8], [16.8, 192, 5], [16.4, 178, 6], [16.8, 165, 5]]],
  ["back", [[-9, 190, -3], [-10, 178, -5.6], [-11, 168, -13], [-12.6, 154, -21]]], ["back", [[-3.4, 190, -4.6], [-4, 176, -7.6], [-3.4, 167, -17.6], [-5, 145, -30.4]]], ["back", [[1.6, 190, -4.6], [2, 177, -8], [1, 167.6, -18], [2, 139, -31.6]]], ["back", [[6.6, 190, -4], [6.4, 176, -7], [7.6, 167, -17], [7, 149, -28]]], ["back", [[10.4, 190, -2], [11.6, 178, -4.6], [12.4, 168, -11.6], [13.6, 151, -22.4]]],
];
function hair(list: Part[]): void {
  LOOSE.forEach(([bunch, line], n) => {
    const top = BUNCHES[bunch][1];
    const mesh = piece(list, `hair${bunch}`, "plain", ([, y]) => ({ bone: `tail${bunch}`, share: smooth(top / 100 - 0.08, top / 100 - 0.3, y) }));
    rod(mesh, line.map(([x, y, z], i) => [x, y, z, [0.7, 0.85, 0.75, 0.6][i]!]), (p, q, along) => yarn(p, q, 0.15 + 0.12 * Math.sin(n * 2.4) - 0.2 * along), 4, { ends: "last" });
  });
}
