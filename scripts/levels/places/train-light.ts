import { FIXED, CARS, HATCHES, LID, VAN_DOOR } from "../../../src/levels/places/train-plan";
import { bakeField, type Field, type Glim, glim, type Shade, type Storeys } from "../mood";
import { frontLamps, frontShades } from "./train-ablaze";
import { burntLamps } from "./train-burnt";
import { CAR, type Opening, SIDES, spread } from "./train-cars";
import { rearLamps, rearShades } from "./train-dark";
import { firstLamps, firstShades } from "./train-first";

/** Where lamps hang on the night train, and what stands in their way: beside the platform, out in the night, and once his own carriage has burnt out. */

const WARM = "#ffc491";
const { mail, van, passengers, sleeperBack, sleeperFront, brake, stairsDown, dining, goods, tender } = CARS;
/** What only the picture knows about the carriages, shared by what stands and what moves. */
export const LAMPS = { passengers: [29.6, 34.3, 39, 43.7, 48.4, 53], sconces: [] as { side: 1 | -1; z: number }[], dining: [126.7, 131.2, 135.8, 140.3] };
export const BOUNDS = [-20, 14, -24, 308] as const;
export const STOREYS: Storeys = { from: -0.35, each: 3.55, count: 2 };

/** What the light of a carriage does not pass: its walls, but for the doorways at its ends. */
function shades(z0: number, z1: number, high: number, gap?: Opening): Shade[] {
  const box = (x: number, a: number, b: number): Shade => ({ x, z: (a + b) / 2, hw: 0.1, hd: (b - a) / 2, low: -1, high });
  const across = (z: number): Shade[] => SIDES.map((s) => ({ x: s * 2.8, z, hw: 1.4, hd: 0.1, low: -1, high }));
  return [box(CAR.in + 0.1, z0, z1), ...(gap ? [box(-CAR.in - 0.1, z0, gap.z - gap.half), box(-CAR.in - 0.1, gap.z + gap.half, z1)] : [box(-CAR.in - 0.1, z0, z1)]), ...across(z0), ...across(z1)];
}
const row = (z0: number, z1: number, n: number, x: number, y: number, power: number, radius: number, color = WARM): Glim[] => spread(z0, z1, n).map((z) => glim(x, y, z, color, power, radius));

const PLATFORM_LAMPS = (): Glim[] => row(-10, 56, 11, -8, 3, 0.95, 8.5, "#ffc78a");
const SEATS = (): Glim[] => [...LAMPS.passengers.map((z) => glim(0, 2.7, z, WARM, 0.52, 5.5)), ...row(...passengers, 6, 3.4, 2, 0.3, 3.4), ...row(...passengers, 6, -3.4, 2, 0.3, 3.4), glim(0, 2.6, 56, WARM, 0.5, 5)];
/** Under the windows of his own train, on the side that nobody comes near, and on the other as long as there is only the platform. */
const beside = (x: number): Glim[] => [...row(...passengers, 6, x, 0.6, 0.35, 4.5), ...row(...sleeperBack, 4, x, 0.6, 0.3, 4.5), ...row(...sleeperFront, 4, x, 0.6, 0.3, 4.5)];
function always(): Glim[] {
  const fire = "#ff8046";
  const end = tender[0] - 169.5;
  return [
    ...row(...van, 2, 0, 2.8, 0.78, 7.5), glim(0, 2, 11, WARM, 0.35, 4.5), glim(-4.9, 2.3, VAN_DOOR.z, WARM, 0.6, 4),
    ...HATCHES.map(({ x, z }) => glim(x, CAR.roof + 0.9, z + LID.ahead - LID.high / 2, WARM, 0.4, 4)), ...[sleeperBack, sleeperFront].flatMap(([a, c]) => spread(a + 0.5, c - 0.5, 4).flatMap((z) => SIDES.map((s) => glim(s * 3.7, CAR.roof + 0.7, z, WARM, 0.32, 3.2)))),
    glim(0, CAR.roof + 1.6, brake[0], WARM, 0.25, 5), ...firstLamps(),
    glim(0, 2.6, 121.4, WARM, 0.7, 5.5), ...LAMPS.dining.map((z) => glim(0, 2.6, z, WARM, 0.58, 6)), ...FIXED.at.flatMap((z) => [glim(3.3, 1.5, z, "#ffd09a", 0.34, 2.9), glim(-3.3, 1.5, z, "#ffd09a", 0.34, 2.9)]), glim(-2.8, 1.8, 142.6, WARM, 0.35, 3),
    glim(0, 2.5, 153.6, WARM, 1.25, 8.5), glim(0, 2.5, 164, WARM, 1.45, 9), glim(3.2, 1.5, 157.8, WARM, 0.5, 4), glim(-2, 1.8, 166.6, WARM, 0.55, 4), glim(-3, 1.6, 159.6, WARM, 0.35, 4),
    ...[174, 181, 188].flatMap((z) => SIDES.map((s) => glim(s * 3.2, 1.6, z, "#ffc78a", 0.55, 5.5))),
    ...[[2.2, 188.5, 1.6, 14], [1.8, 180, 0.55, 12], [4.6, 187.5, 1.7, 15], [5.4, 199, 0.8, 12], [6, 212, 1.2, 12]].map(([y, z, power, radius]) => glim(0, y!, z! + end, fire, power, radius)), glim(0, 2.4, 171.5 + end, "#c9a0c8", 0.35, 9),
  ];
}
function walls(): Shade[] {
  return [
    ...shades(...van, 3.2, { z: VAN_DOOR.z, half: VAN_DOOR.half, low: 0, high: 2.7 }), ...shades(stairsDown[0], dining[0], 3.2), ...shades(...dining, 3.2), ...shades(...goods, 3.2), ...firstShades(shades),
    { x: 0, z: (mail[0] + mail[1]) / 2, hw: 4.2, hd: (mail[1] - mail[0]) / 2, high: 3.2 },
  ];
}
export type Hour = "platform" | "night" | "burnt";
export const lampsAt = (hour: Hour): Glim[] => [...always(), ...beside(6), ...(hour === "burnt" ? burntLamps() : SEATS()), ...(hour === "platform" ? [...PLATFORM_LAMPS(), ...beside(-6)] : [...rearLamps(), ...frontLamps()])];
export const shadesAt = (hour: Hour): Shade[] => [...walls(), ...(hour === "burnt" ? [] : shades(...passengers, 3.2)), ...(hour === "platform" ? [] : [...rearShades(), ...frontShades()])];
export const bake = (hour: Hour): Field => bakeField(lampsAt(hour), shadesAt(hour), BOUNDS, STOREYS);
