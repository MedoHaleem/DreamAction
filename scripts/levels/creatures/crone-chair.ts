import { scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Part } from "../../arena/creatures/rig";
import { cm, ebony, hull, type Paint, rod } from "./crone-kit";
import { piece } from "./opera-chamber";
import { SIDES } from "./terror-kit";

/** The rocking chair of the Needle-Crone, black and worn, a little too large for anybody. Centimetres. */

/** The runners are pieces of a circle of this radius, in metres, and run so far round it behind her and before her. */
export const ROUND = 1.56;
export const [BEHIND, BEFORE] = [0.553, 0.445] as const;
export const SEAT = 0.704;

/** A turned leg: how far along, how thick. */
const LEG = [[0, 4], [0.1, 4.3], [0.24, 5.4], [0.33, 3.5], [0.58, 5.1], [0.76, 3.2], [0.88, 5], [1, 4.3]] as const;
const turned = (a: Vec3, b: Vec3, profile: readonly (readonly [number, number])[]): number[][] => profile.map(([k, r]) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, r]);
/** Wear sits on what stands out: the thick places of a turned stick. */
const rubbed = (profile: readonly (readonly [number, number])[]): Paint => { const most = Math.max(...profile.map(([, r]) => r)); return (p, n, along, round) => ebony(0.5 * (profile[Math.round(along * (profile.length - 1))]![1] / most - 0.74) * 2)(p, n, along, round); };

export function chair(list: Part[]): void {
  const mesh = piece(list, "chair");
  const wood = { skin: Skin.wood } as const;
  const stick = (a: Vec3, b: Vec3, profile: readonly (readonly [number, number])[], sides = 6, ends: "both" | "none" = "none"): void => rod(mesh, turned(a, b, profile), rubbed(profile), sides, { ...wood, ends });
  for (const s of SIDES) {
    // Runners: high and narrow, thicker where they curl up at their ends. They stand closer together behind than before.
    const count = 8;
    hull(mesh, Array.from({ length: count + 1 }, (_, i): Vec3[] => {
      const a = -BEHIND + (i / count) * (BEHIND + BEFORE);
      const thick = i === 0 || i === count ? 0.088 : i === 1 || i === count - 1 ? 0.094 : 0.076;
      const at = (r: number, x: number): Vec3 => [s * (0.382 + 0.1 * (i / count)) + x, ROUND - Math.cos(a) * r, Math.sin(a) * r];
      return [at(ROUND, 0.045), at(ROUND - thick * 0.35, 0.06), at(ROUND - thick, 0.042), at(ROUND - thick, -0.042), at(ROUND - thick * 0.35, -0.06), at(ROUND, -0.045)];
    }), (p, n, along, round) => ebony(Math.max(0, n[1]) * 0.3 + 0.8 * Math.max(0, Math.abs(along * 2 - 1) - 0.8) * 3)(p, n, along, round), { ...wood, ends: "both" });
    stick([s * 38.5, 62, 39.5], [s * 46.4, 7, 45], LEG);
    stick([s * 36.4, 62, -37.5], [s * 40.4, 7, -45], LEG.filter((_, i) => i !== 1), 5);
    // One bar a hand higher than the other: the chair was mended once.
    const high = s > 0 ? 36.5 : 41.5;
    stick([s * 41.8, high, 42], [s * 38, high, -41], [[0, 1.7], [0.5, 2.7], [1, 1.7]], 4);
    // Posts, in one piece from the seat to the knob.
    rod(mesh, [[38.6, 62, 35.6, 4], [40, 100, 40.2, 4.2], [41.6, 129, 43.8, 5.5], [43.8, 146, 46, 4.3], [45.2, 160, 47.6, 3.4], [46.4, 175, 49.4, 4.5], [47.8, 190.5, 51, 4.4], [48, 193.4, 51.3, 3.2], [48.3, 198.4, 52, 4.9], [48.5, 203.6, 52.6, 4.7], [48.7, 208.4, 53, 1.8]].map(([x, y, z, r]) => [s * x!, y!, -z!, r!]),
      (p, n, along, round) => ebony(along > 0.7 ? 0.35 : along > 0.1 && along < 0.24 ? 0.4 : 0.05)(p, n, along, round), 6, { ...wood, ends: "last" });
    // An arm rest whose end is rolled under, and one stick to carry it.
    rod(mesh, [[45.6, 104.4, -41, 3.8, 3.6], [47.6, 103.6, -16, 4.4, 3.6], [48.6, 104.4, 12, 5, 3.9], [48.8, 105.6, 33, 5.4, 4], [48.8, 105, 44, 5.4, 4.2], [48.8, 103, 49.4, 5.4, 4.8], [48.8, 101.4, 52.6, 4.9, 3.4]].map(([x, ...rest]) => [s * x!, ...rest]),
      (p, n, along, round) => ebony(0.55 * Math.max(0, n[1]) * (along > 0.4 ? 1 : 0.3) + (along > 0.8 ? 0.25 : 0))(p, n, along, round), 6, { ...wood, ends: "both", up: [0, 1, 0.35] });
    stick([s * 46.4, 68, 38], [s * 48, 103, 36.6], [[0, 3.2], [0.22, 3.9], [0.46, 4.8], [0.58, 3], [0.74, 4.4], [1, 3.1]]);
    for (const [low, high, bow] of [[22.4, 26.6, 0.8], [8.4, 9, -0.6]] as const) rod(mesh, [[s * low, 66, -43.6, 2, 2.2], [s * (low + high + bow) * 0.5, 122, -50.6, 2.3, 2.8], [s * high, 179, -58, 1.9, 2.2]], ebony(0.1), 4, wood);
  }
  stick([-41, 36, 42.4], [41, 35.4, 42.4], [[0, 1.8], [0.3, 2.6], [0.7, 2.8], [1, 1.8]], 5);
  stick([-38, 41, -41], [38, 41.4, -41], [[0, 1.8], [0.5, 2.7], [1, 1.8]], 5);
  // The seat: one thick board with a rolled edge, its corners cut.
  const board = [[49, -41], [43, -47.6], [-43, -47.6], [-49, -41], [-50, 42], [-44, 49.6], [44, 49.6], [50, 42]] as const;
  hull(mesh, ([[60.4, 0.965], [62.6, 1], [67.6, 1], [70.2, 0.968]] as const).map(([y, w]) => board.map(([x, z]) => cm(x * w, y + 0.5 * Math.sin(x * 0.09 + z * 0.05), z * w))), (p, n, along, round) => { const c = ebony(along > 0.5 && along < 1 ? 0.42 : 0.2)(p, n, along, round); return n[1] > 0.8 ? scale(c, 0.6) : c; }, { ...wood, ends: "both" });
  // The crest, with its hump, hollowed a little to hold a head.
  const crest = [[-42.5, 175.6, 190.4], [-31, 174.8, 192.2], [-21.5, 174.4, 197.8], [0, 174, 198.6], [21.5, 174.4, 197.9], [31, 174.8, 192.4], [42.5, 175.6, 190.4]] as const;
  hull(mesh, crest.map(([x, low, high]): Vec3[] => { const z = -57 - 2.4 * Math.cos((x / 42.5) * 1.5); return [cm(x, low, z + 2.6), cm(x, high - 2, z + 0.4), cm(x, high, z - 1.4), cm(x, high - 1.4, z - 4), cm(x, low, z - 2)]; }).reverse(), (p, n, along, round) => ebony(round > 0.35 && round < 0.45 ? 0.5 : 0.12)(p, n, along, round), { ...wood, ends: "both" });
}
