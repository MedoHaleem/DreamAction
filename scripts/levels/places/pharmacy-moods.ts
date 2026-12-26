import { CELLAR as ROOM, COLD as DIP, PASSAGE, SHAFT } from "../../../src/levels/places/pharmacy-rules";
import { type Mood, NIGHT } from "../mood";
import type { Patch, Roof } from "./pharmacy-paint";
import { GROUND } from "./pharmacy-paint";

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

export const ROOFS: readonly Roof[] = [
  { x: [-9.2, 9.2], z: [9.3, 43.8], y: 7.6, arch: 1.1, dark: "#12291f", pale: "#93c6b2" },
  { x: [-5.1, 5.1], z: [43.8, 64.9], y: 6.5, arch: 0.9, dark: "#12291f", pale: "#93c6b2" },
  { x: [-5.7, 5.7], z: [64.8, 92.8], y: 6.45, arch: 0.5, dark: "#10241c", pale: "#7fb09d" },
  { x: [-9.3, 9.3], z: [92.6, 137.2], y: 8.1, arch: 0.9, dark: "#0f211b", pale: "#6c9a89" },
  { x: [-4.7, 4.7], z: [136.9, 148.2], y: 5.4, arch: 0.25, dark: "#1d4552", pale: "#9fd0da" },
  { x: [-8.8, 8.8], z: [148.2, 165.3], y: 5.78, arch: 0.4, dark: "#1b414e", pale: "#94c8d3" },
  { x: [-11.6, 11.6], z: [196.6, 219.6], y: 2.1, arch: 0.35, dark: "#123240", pale: "#5f97a8" },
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
  // Below it: the passage, and the cellar.
  { x: [-PASSAGE.half, PASSAGE.half], z: [PASSAGE.z0, PASSAGE.foot], y: -SHAFT.deep, rise: ROOM.y + SHAFT.deep, color: "#5d8089", kind: GROUND.wet, wet: 0.7 },
  { x: [-PASSAGE.half, PASSAGE.half], z: [PASSAGE.foot, ROOM.z0], y: ROOM.y, color: "#5d8089", kind: GROUND.wet, wet: 0.8 },
  { x: [-11.6, 11.6], z: [ROOM.z0, ROOM.z1 + 0.6], y: ROOM.y, color: "#5c848f", kind: GROUND.slabs, wet: 0.85 },
];
