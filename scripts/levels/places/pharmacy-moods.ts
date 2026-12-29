import { CELLAR as ROOM, COLD as DIP, PASSAGE, SHAFT } from "../../../src/levels/places/pharmacy-rules";
import { type Mood, NIGHT } from "../mood";
import type { Patch, Roof } from "./pharmacy-paint";
import { GROUND } from "./pharmacy-paint";
import { SOFFIT } from "./pharmacy-works";

/** The nights of the pharmacy: blue outside, green within, ice, and the storm over the round counter. */

const STREET: Mood = {
  ...NIGHT, air: "#234a78", haze: { clear: 10, each: 0.012, most: 0.75 }, below: "#46557f", above: "#5a74aa", moon: "#8fa6d6", from: [-0.55, 0.7, -0.45],
};
const GREEN: Mood = {
  air: "#558c7b", haze: { clear: 11, each: 0.016, most: 0.66 }, below: "#263f37", above: "#42635a", moon: "#36534a", from: [0.2, 0.95, -0.25],
  sky: { low: "#2b5549", high: "#132a24", pale: "#7fb5a2", dark: "#0d1f1a", whirls: 0.85, whirl: "#7fb5a2", stars: 0, star: "#bff4dc", moon: null },
};
const STORE: Mood = { ...GREEN, air: "#356053", haze: { clear: 9, each: 0.017, most: 0.7 }, below: "#29413b", above: "#3f5b52", moon: "#294239" };
const COLD: Mood = { ...GREEN, air: "#74b4bf", haze: { clear: 7, each: 0.022, most: 0.66 }, below: "#46717a", above: "#6a9aa3", moon: "#5a838c" };
const ROUND: Mood = { ...GREEN, air: "#3c6c5e", haze: { clear: 12, each: 0.015, most: 0.6 }, below: "#38564d", above: "#4f776b", moon: "#5d8f7e", from: [-0.3, 0.9, 0.3] };
/** Under the counter it is colder than in the cold room, and nearly night. */
const BELOW: Mood = { ...GREEN, air: "#3f7f92", haze: { clear: 8, each: 0.02, most: 0.68 }, below: "#33596a", above: "#4c7a8a", moon: "#4f7c8e", from: [0.3, 0.9, -0.3] };
export const RAGE = { air: "#4a2a26", below: "#3f3a34", above: "#5a4a40", moon: "#8a4a34" } as const;
export const SKIES = { street: STREET.sky, storm: GREEN.sky, rage: { ...GREEN.sky, low: "#3f1c16", high: "#150a0a", pale: "#b0523a", dark: "#0c0606", whirl: "#a03c26" } } as const;
/** From where on each of them holds, going north; between two of them the air changes over so many metres. */
export const NIGHTS: readonly { mood: Mood; z: number; over: number }[] = [
  { mood: STREET, z: -99, over: 1 }, { mood: GREEN, z: 0.2, over: 2.4 }, { mood: STORE, z: 91.5, over: 5 }, { mood: COLD, z: 135.5, over: 4 }, { mood: ROUND, z: 164.5, over: 4 }, { mood: BELOW, z: 200, over: 5 },
];

/** The rooms beside the way through the middle have an air of their own: from x to x and z to z, and how far beyond it still counts. */
export interface Aside {
  mood: Mood;
  x: readonly [number, number];
  z: readonly [number, number];
  /** The night itself stands over it, with its stars. */
  open?: boolean;
}
const FILES: Mood = { ...GREEN, air: "#5f7a5c", haze: { clear: 11, each: 0.014, most: 0.6 }, below: "#30402f", above: "#4c5f48", moon: "#4a5a44" };
const TUBE_HALL: Mood = { ...GREEN, air: "#5f8f7c", haze: { clear: 13, each: 0.012, most: 0.55 }, below: "#33483c", above: "#54705c", moon: "#5a6a4a" };
const WORKS: Mood = { ...GREEN, air: "#7f9468", haze: { clear: 11, each: 0.015, most: 0.6 }, below: "#3a4a32", above: "#5c6e4c", moon: "#55663f" };
const WEIGHS: Mood = { ...GREEN, air: "#6b6a48", haze: { clear: 13, each: 0.012, most: 0.55 }, below: "#40392a", above: "#6a5f42", moon: "#a89560", from: [0.05, 0.98, -0.1] };
const LAMPLIT: Mood = { ...GREEN, air: "#7a6844", haze: { clear: 10, each: 0.014, most: 0.55 }, below: "#40351f", above: "#5e4e30", moon: "#5a4a2c" };
const GARDEN: Mood = { ...STREET, air: "#24526a", haze: { clear: 12, each: 0.012, most: 0.62 }, below: "#2f4c54", above: "#4a7470", moon: "#7fc8b0", from: [0.62, 0.6, 0.5] };
const DULL: Mood = { ...STORE, air: "#3f6a66", below: "#2c4442", above: "#44605c" };
export const ASIDES: readonly Aside[] = [
  { mood: FILES, x: [12, 53], z: [74, 103] }, { mood: TUBE_HALL, x: [37, 55], z: [45, 73] }, { mood: WORKS, x: [13.6, 55], z: [15.4, 45] }, { mood: WEIGHS, x: [14.6, 37], z: [-12, 14] }, { mood: LAMPLIT, x: [9.8, 13.6], z: [1, 38.4] },
  { mood: GARDEN, x: [-34.6, -12.6], z: [113, 137], open: true }, { mood: GARDEN, x: [-56, -35.4], z: [114, 133.6], open: true }, { mood: LAMPLIT, x: [-54, -38], z: [134.8, 147] }, { mood: DULL, x: [-36.4, -16.6], z: [139.6, 160] }, { mood: COLD, x: [-15.6, -4.4], z: [143, 160] },
];

export const ROOFS: readonly Roof[] = [
  { x: [-9.2, 9.2], z: [9.3, 43.8], y: 8.8, arch: 1.1, dark: "#12291f", pale: "#93c6b2" },
  { x: [-5.1, 5.1], z: [43.8, 64.9], y: 9, arch: 0.9, dark: "#12291f", pale: "#93c6b2" },
  { x: [-5.7, 5.7], z: [64.8, 92.8], y: 8.7, arch: 0.5, dark: "#10241c", pale: "#7fb09d" },
  { x: [-9.3, 9.3], z: [92.6, 137.2], y: 8.1, arch: 0.9, dark: "#0f211b", pale: "#6c9a89" },
  { x: [-4.7, 4.7], z: [136.9, 148.2], y: 5.4, arch: 0.25, dark: "#1d4552", pale: "#9fd0da" },
  { x: [-8.8, 8.8], z: [148.2, 165.3], y: 5.78, arch: 0.4, dark: "#1b414e", pale: "#94c8d3" },
  { x: [-11.6, 11.6], z: [196.6, 219.6], y: 2.1, arch: 0.35, dark: "#123240", pale: "#5f97a8" },
  // Where he seeks.
  { x: [9, 14.1], z: [92.7, 96.1], y: 3.55, arch: 0, dark: "#0f211b", pale: "#6c9a89" }, { x: [13.8, 40.2], z: [86.8, 101.6], y: 6.55, arch: 1.1, dark: "#1a2a20", pale: "#9db08c" },
  { x: [40, 52.3], z: [74.2, 102.3], y: 9.5, arch: 0.9, dark: "#1a2a20", pale: "#9db08c" }, { x: [44.2, 47.8], z: [70.8, 74.6], y: 8.6, arch: 0.1, dark: "#12291f", pale: "#93c6b2" },
  { x: [37.8, 54.2], z: [49.8, 71.2], y: 9.35, arch: 1, dark: "#1b3230", pale: "#b0c79a" }, { x: [43.8, 48.2], z: [36.8, 50.2], y: 8.5, arch: 0.4, dark: "#12291f", pale: "#93c6b2" },
  { x: [37.8, 54.2], z: [19.8, 37.2], y: 5.95, arch: 1.1, dark: "#1c2c1e", pale: "#b2c08e" }, { x: [27.8, 38.2], z: [20.4, 27.6], y: 4.75, arch: 0.2, dark: "#1c2c1e", pale: "#b2c08e" },
  { x: [13.8, 28.2], z: [15.8, 32.2], y: 5.55, arch: 0.9, dark: "#1c2c1e", pale: "#b2c08e" }, { x: [19.2, 22.8], z: [SOFFIT.jars - 0.05, 16], y: 3.65, arch: 0.1, dark: "#2a2418", pale: "#b09a68" },
  { x: [9.6, SOFFIT.windows + 0.05], z: [1.8, 8.6], y: 3.55, arch: 0.1, dark: "#2a2418", pale: "#b09a68" }, { x: [9.6, 13.7], z: [8.5, 38.2], y: 3.55, arch: 0.1, dark: "#2a2418", pale: "#b09a68" },
  // Where he collects; the houses of glass have no roof but the night.
  { x: [-14.2, -9], z: [129.7, 133.1], y: 3.55, arch: 0.1, dark: "#0f211b", pale: "#6c9a89" }, { x: [-37.65, -34], z: [117.2, 120.8], y: 3.55, arch: 0.1, dark: "#0f211b", pale: "#6c9a89" },
  { x: [-47.8, -44.2], z: [132.88, 134.8], y: 3.55, arch: 0.1, dark: "#0f211b", pale: "#6c9a89" }, { x: [-53.2, -38.8], z: [134.4, 146.2], y: 5.15, arch: 1.3, dark: "#241a10", pale: "#8f6f48" },
  { x: [-39, -35.8], z: [140.8, 144.2], y: 3.45, arch: 0, dark: "#241a10", pale: "#8f6f48" }, { x: [-36.2, -16.8], z: [139.8, 159.2], y: 5.55, arch: 0.8, dark: "#10221f", pale: "#6f9a90" },
  { x: [-17, -13.6], z: [155.2, 158.8], y: 3.35, arch: 0, dark: "#1d4552", pale: "#9fd0da" }, { x: [-14, -10.2], z: [143.6, 158.8], y: 2.95, arch: 0.15, dark: "#1d4552", pale: "#9fd0da" }, { x: [-10.6, -4.6], z: [143.6, 147.2], y: 2.95, arch: 0.1, dark: "#1d4552", pale: "#9fd0da" },
];
export const PATCHES: readonly Patch[] = [
  { x: [-8, 8], z: [-36, -3.84], color: "#5b6a94", kind: GROUND.road, wet: 0.55 },
  { x: [-8, 8], z: [-3.84, 0.35], y: 0.001, color: "#8088a4", kind: GROUND.paving, wet: 0.4 },
  { x: [-4.9, 4.9], z: [0.35, 9.4], color: "#93ab9f", kind: GROUND.tiles, wet: 0.55 },
  { x: [-9.5, 9.5], z: [9.4, 43.8], color: "#6a8c7e", kind: GROUND.slabs, wet: 0.9 },
  { x: [-5.3, 5.3], z: [43.8, 64.9], color: "#6d8f81", kind: GROUND.wet, wet: 1 },
  { x: [-5.8, 5.8], z: [64.9, 92.7], color: "#6b8b7e", kind: GROUND.wet, wet: 1 },
  { x: [-9.5, 9.5], z: [92.7, 137.2], color: "#688478", kind: GROUND.slabs, wet: 0.85 },
  { x: [-5, 5], z: [137.2, DIP.down[0]], color: "#6f979f", kind: GROUND.frost, wet: 0.5 },
  { x: [-5, 5], z: [DIP.down[0], DIP.down[1]], rise: DIP.y, color: "#7ba3aa", kind: GROUND.frost, wet: 0.6 },
  { x: [-5, 5], z: [DIP.down[1], 148.1], y: DIP.y, color: "#6f979f", kind: GROUND.frost, wet: 0.5 },
  { x: [-8.9, 8.9], z: [148.1, DIP.up[0]], y: DIP.y, color: "#678e97", kind: GROUND.frost, wet: 0.5 },
  { x: [-8.9, 8.9], z: [DIP.up[0], DIP.up[1]], y: DIP.y, rise: -DIP.y, color: "#7ba3aa", kind: GROUND.frost, wet: 0.6 },
  { x: [-8.9, 8.9], z: [DIP.up[1], 165.3], color: "#678e97", kind: GROUND.frost, wet: 0.5 },
  { x: [-2, 2], z: [165.3, 168.6], y: 0.002, color: "#5f9480", kind: GROUND.wet, wet: 0.8 },
  { x: [-14.6, 14.6], z: [166.9, 196.1], color: "#6d8f82", kind: GROUND.round, wet: 0.5, disc: true, hole: SHAFT.r },
  // Where he seeks: archive, stairs, tubes, laboratory, scales, passage.
  { x: [9.3, 14], z: [92.9, 95.9], color: "#688478", kind: GROUND.slabs, wet: 0.7 }, { x: [14, 40], z: [87, 101.4], color: "#7f8f72", kind: GROUND.slabs, wet: 0.6 },
  { x: [40, 52], z: [89, 102], color: "#7f8f72", kind: GROUND.slabs, wet: 0.6 }, { x: [40, 52], z: [83, 89], y: 2.5, color: "#7a6f52", kind: GROUND.paving, wet: 0.15 }, { x: [40, 52], z: [74.5, 79], y: 5, color: "#7a6f52", kind: GROUND.paving, wet: 0.15 },
  { x: [44.4, 47.6], z: [71, 74.5], y: 5, color: "#6a8c7e", kind: GROUND.tiles, wet: 0.6 }, { x: [38, 54], z: [50, 71], y: 5, color: "#7a9a8c", kind: GROUND.tiles, wet: 0.9 },
  { x: [44, 48], z: [37, 50], rise: 5, color: "#8ba89a", kind: GROUND.wet, wet: 0.2 }, { x: [38, 54], z: [20, 37], color: "#93a886", kind: GROUND.tiles, wet: 0.8 },
  { x: [28, 38], z: [20.6, 27.4], color: "#8a9a72", kind: GROUND.tiles, wet: 0.8 }, { x: [14, 28], z: [16, 32], color: "#8ea386", kind: GROUND.slabs, wet: 0.8 },
  { x: [19.4, 22.6], z: [9, 16], color: "#8a7a58", kind: GROUND.slabs, wet: 0.4 }, { x: [14.2, 35.8], z: [-10.8, 10.8], y: 0.002, color: "#7f8c72", kind: GROUND.round, wet: 0.6, disc: true },
  { x: [10, 16], z: [2, 5.95], color: "#9a7f58", kind: GROUND.paving, wet: 0.2 }, { x: [10, 13.4], z: [5.95, 38], color: "#9a7f58", kind: GROUND.paving, wet: 0.25 }, { x: [9, 10], z: [34.5, 37.5], color: "#6a8c7e", kind: GROUND.slabs, wet: 0.6 },
  // Where he collects: gravel and earth, boards, dull slabs, ice.
  { x: [-14, -9], z: [129.9, 132.9], color: "#688478", kind: GROUND.slabs, wet: 0.7 }, { x: [-34, -14], z: [114, 136], color: "#77806a", kind: GROUND.paving, wet: 0.5 }, { x: [-39.6, -34], z: [117.4, 120.6], color: "#77806a", kind: GROUND.paving, wet: 0.4 },
  { x: [-55.2, -36.8], z: [114.8, 133.2], y: 0.002, color: "#5f7358", kind: GROUND.wet, wet: 0.5, disc: true }, { x: [-47.6, -44.4], z: [132.6, 134.7], y: 0.004, color: "#77806a", kind: GROUND.paving, wet: 0.3 },
  { x: [-53, -39], z: [134.6, 146], color: "#8f7048", kind: GROUND.paving, wet: 0.15 }, { x: [-39, -36], z: [141, 144], color: "#8f7048", kind: GROUND.paving, wet: 0.15 }, { x: [-36, -17], z: [140, 159], color: "#6a8c86", kind: GROUND.slabs, wet: 0.95 },
  // The slope from the watched shelves down into the duct.
  { x: [-17, -13.75], z: [155.4, 158.6], rise: DIP.y, across: true, color: "#7ba3aa", kind: GROUND.frost, wet: 0.6 },
  { x: [-14, -10.4], z: [143.8, 158.6], y: DIP.y, color: "#7ba3aa", kind: GROUND.frost, wet: 0.7 }, { x: [-10.4, -4.6], z: [143.8, 147], y: DIP.y, color: "#7ba3aa", kind: GROUND.frost, wet: 0.7 },
  // Below it: the passage, and the cellar.
  { x: [-PASSAGE.half, PASSAGE.half], z: [PASSAGE.z0, PASSAGE.foot], y: -SHAFT.deep, rise: ROOM.y + SHAFT.deep, color: "#5d8089", kind: GROUND.wet, wet: 0.7 },
  { x: [-PASSAGE.half, PASSAGE.half], z: [PASSAGE.foot, ROOM.z0], y: ROOM.y, color: "#5d8089", kind: GROUND.wet, wet: 0.8 },
  { x: [-11.6, 11.6], z: [ROOM.z0, ROOM.z1 + 0.6], y: ROOM.y, color: "#5c848f", kind: GROUND.slabs, wet: 0.85 },
];
