import { blend, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { among, blot, cap, DOWN, NECK, net, rings, tones, WAX } from "./earhorn-rig";
import { piece } from "./opera-chamber";
import { place, TURN } from "./terror-kit";
import { curve } from "./sculpt";

/** The head of the Eavesdropper: a horn of twelve beaten brass petals, the curled pipe it grows from, and the wax cylinder that plays in its throat. */

const PETALS = 12;
/** Along the horn's own line from its neck, upwards. */
export const along = place(NECK, [DOWN, 0, 0]);
const brass = tones("#191108", "#3a2811", "#5f4520", "#866532", "#ae8b48", "#dabd78", "#f0dca4");
const verdigris = tones("#4c4a33")[0]!, soot = tones("#0f0b07")[0]!, warm = tones("#6a3a17")[0]!;

/** How wide it is at each place along its line, read off the side view. */
const OUTSIDE = [[-0.084, 0.095], [0, 0.111], [0.036, 0.113], [0.048, 0.134], [0.074, 0.137], [0.086, 0.118], [0.11, 0.118], [0.12, 0.132], [0.138, 0.13], [0.15, 0.12], [0.228, 0.156], [0.306, 0.203], [0.384, 0.281], [0.45, 0.381], [0.51, 0.458]] as const;
const INSIDE = [[0.554, 0.471], [0.51, 0.426], [0.432, 0.323], [0.336, 0.205], [0.216, 0.131], [0.024, 0.095]] as const;

/** A petal has four lines: its seam, and three on its belly. How far each arches, and where it lies between two seams. */
const ARCH = [0, 0.8, 1, 0.8] as const, LIES = [0, 0.17, 0.5, 0.83] as const;
const FULL = 48, HALF = 24;
/** A ring about the horn's line. Towards the rim the petals arch, each in a measure of its own, and two are bent. */
const about = (z: number, r: number, columns: number): Vec3[] => Array.from({ length: columns }, (_, i) => {
  const at = i * (FULL / columns), n = Math.floor(at / 4), full = ARCH[at % 4]!, a = ((n + LIES[at % 4]!) / PETALS) * TURN;
  const flared = smooth(0.19, 0.54, z), dent = n === 4 ? -0.014 * flared : n === 9 ? 0.01 * flared : 0;
  const out = r * (1 + flared * (0.045 * full - 0.032 + 0.01 * Math.sin(n * 4.1))) + dent;
  return along(Math.sin(a) * out, Math.cos(a) * out, z + flared * (0.008 * full + 0.018 * Math.sin(a * 2 + 0.7)) + dent * 0.8);
});
/** Beaten metal: light on the bellies and where it is worn, dark in the seams, with patches gone dull and brown. */
const metal = (p: Vec3, bright: number): Rgb => {
  const old = blot(p, 0.4, 2), beaten = blot(p, 0.13, 5);
  return blend(among(brass, bright + 0.13 * beaten + 0.1 * old), verdigris, 0.55 * smooth(0.3, 0.8, -old) * smooth(0.8, 0.5, bright));
};
/** Two petals below and one above catch the moon. */
const glint = (n: number): number => [0.1, 0, 0.02, 0, 0.16, 0.2, 0.04, 0.22, 0.05, 0, 0.03, 0.12][n]!;

export function horn(list: Part[]): void {
  const bell = piece(list, "horn");
  const out = OUTSIDE.map(([z, r]) => about(z, r, HALF));
  // Seen from the neck the rows run away from it. The lower side lies in the shade; streaks run along it as it was rubbed.
  net(bell, out, (p, r, i) => {
    const top = smooth(0.12, -0.12, Math.abs(i / HALF - 0.12) - 0.1), shade = 0.16 * Math.cos((i / HALF - 0.1) * TURN);
    return metal(p, (r < 3 ? 0.24 : r < 10 ? [0.55, 0.7, 0.24, 0.26, 0.6, 0.66, 0.26][r - 3]! : (i % 2 ? 0.46 : 0.24)) + shade + 0.14 * top * (i % 2));
  });
  // The rim is rolled over a wire and rubbed bright.
  const [last, first] = [about(0.48, 0.413, FULL), about(...INSIDE[0]!, FULL)];
  const over = about(0.542, 0.484, FULL), front = about(0.565, 0.48, FULL);
  net(bell, [last, over, front, first], (p, r, i) => metal(p, [0.26, 0.6, 0.93, 0.5][r]! - (i % 4 ? 0 : 0.2)));
  net(bell, INSIDE.map(([z, r]) => about(z, r, FULL)), (p, r, i) => {
    const [z] = INSIDE[r]!, k = i % 4, n = Math.floor(i / 4);
    // Light falls into the lower half; towards its throat all of it is black, but for the glow of the wax.
    const low = smooth(0.14, -0.3, p[1] - 1.5), lit = lerp(0.36, 0.54, low) + (k ? 0.04 * k + (r < 3 && k > 1 ? glint(n) : 0) : -0.34);
    return blend(blend(metal(p, lit), warm, 0.7 * smooth(0.45, 0.32, z)), soot, smooth(0.42, 0.2, z));
  });
  cap(bell, about(0.024, 0.095, FULL).filter((_, i) => i % 4 === 0), along(0, 0, 0), () => soot);
  curl(list);
  cylinder(list);
}

/** What it grows from: a pipe that winds like a snail in the mouth of the cowl, comes out of it low, and curves up into the neck of the horn. */
function curl(list: Part[]): void {
  const pipe = piece(list, "hood");
  const line = curve([[0, 1.385, 0.35, 0.106], [0.004, 1.335, 0.275, 0.1], [0.012, 1.24, 0.255, 0.09], [0.025, 1.165, 0.31, 0.076], [0.04, 1.155, 0.395, 0.06], [0.048, 1.21, 0.435, 0.046], [0.054, 1.238, 0.385, 0.033]], 2) as [number, number, number, number][];
  const skin = rings(line, 7, [1, 0, 0]);
  net(pipe, skin, (p, r, i) => metal(p, 0.44 + 0.2 * Math.cos((i / 7) * TURN) - 0.015 * r));
  cap(pipe, skin[skin.length - 1]!, [0.055, 1.232, 0.365], () => soot);
}

const wax = tones("#8a3f08", "#d97a12", "#ffb02e", "#ffd27a");
/** The cylinder stands upright on its spindle, cut with grooves, and one thin arm lays a needle to it. */
function cylinder(list: Part[]): void {
  const [R, H] = [0.062, 0.084];
  const at = place(WAX);
  const ring = (y: number, r: number, n = 14): Vec3[] => Array.from({ length: n }, (_, i) => at(Math.sin((i / n) * TURN) * r, y, Math.cos((i / n) * TURN) * r));
  const roll = piece(list, "wax", "weak");
  const profile = [[H + 0.012, R * 0.62], [H + 0.004, R * 0.93], [H - 0.01, R], [0.034, R], [0.028, R * 0.93], [0.008, R * 0.93], [0.002, R], [-0.022, R], [-0.028, R * 0.93], [-0.044, R * 0.93], [-0.05, R], [-H, R]] as const;
  const groove = [3, 2, 2, 2, 1, 1, 2, 2, 1, 1, 2, 1];
  // One scratch runs down it: so its turning shows.
  net(roll, profile.map(([y, r]) => ring(y, r)), (_, r, i) => (i === 0 || (i === 1 && r > 5) ? wax[0]! : blend(blend(wax[groove[r]!]!, wax[2]!, 0.45), wax[0]!, 0.05 * r + (i % 7 === 4 ? 0.2 : 0))));
  cap(roll, ring(H + 0.012, R * 0.62), at(0, H + 0.013, 0), () => wax[3]!, true);
  const works = piece(list, "horn");
  const [dark, light] = [tones("#38291a")[0]!, tones("#a5854e")[0]!];
  const rod = (line: readonly (readonly [number, number, number, number])[], sides = 5): void => net(works, rings(line, sides, [1, 0, 0.2]), (_, r) => blend(dark, light, r % 2 ? 0.8 : 0.35));
  rod([[...at(0, H + 0.075, 0), 0.007], [...at(0, H + 0.03, 0), 0.009], [...at(0, H + 0.008, 0), 0.022]]);
  rod([[...at(0, -H + 0.002, 0), 0.046], [...at(0, -H - 0.012, 0), 0.044], [...at(0, -H - 0.02, 0), 0.012], [...at(0, -H - 0.07, 0), 0.01]], 8);
  rod([[...at(0.105, 0.075, -0.05), 0.011], [...at(0.1, 0.05, 0.025), 0.008], [...at(0.066, 0.03, 0.045), 0.012], [...at(0.036, 0.018, 0.046), 0.003]]);
}
