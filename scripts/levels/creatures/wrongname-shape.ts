import { Euler, Quaternion, Vector3 } from "three";
import { blend, cross, hex, type Look, norm, PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";

/**
 * The Wrong Name as a shape: a terrifying gaunt hunched colossus swarming with 260+ densely stacked, tilted dark
 * bruised-indigo and shadow-slate medicine boxes catching matte cold pharmacy-cyan highlights, crowned by a faceless
 * desaturated midnight-purple swirling smoke-flame head with a deep pinched vertical black void slit and sinuous
 * undulating wisps, long gaunt layered-box arms ending in skeletal five-clawed hands, jagged tumbled rubble-pile legs
 * flaring to the ground, curling pale-cyan prescription slips, an aged scratched-out parchment label, and a small eerie
 * glowing amber bottle recessed deep inside a pitch-black ragged chest hollow.
 * Tables are in centimetres and degrees, matching `docs/campaign/reference/views/nightmare-wrongname/parts.json`.
 */

const CM = 0.01;
const RAD = Math.PI / 180;
export const SIDES = [["L", 1], ["R", -1]] as const;
export type Side = (typeof SIDES)[number][0];

// Matte nocturnal shadow-indigo & muted cold pharmacy-slate palette (no bright plastic cyan or neon toy orange).
const BOX_ABYSS = hex("#100d1e");
const BOX_DARK = hex("#1a172c");
const BOX_MID = hex("#282540");
const BOX_SLATE = hex("#3e3f5c");
const BOX_CYAN = hex("#6b9596");
const BOX_CYAN_HI = hex("#91b5b4");
const PAPER_SLIP = hex("#8fb8b5");
const LABEL_SHEET = hex("#a99b82");
const LABEL_SHADOW = hex("#0f0b1a");
const INSIDE = hex("#08050d");
const HEAD_VOID = hex("#040208");
const HEAD_CORE = hex("#140f26");
const HEAD_MID = hex("#271e42");
const HEAD_WISP = hex("#403166");
const HEAD_TIP = hex("#1a1330");
const CLAW_TIP = hex("#0c0916");
const PRINT_DARK = hex("#110e1d");
/** Deep smouldering burnt-crimson at rest; flares fiery ember-red when threat > 1.5 before a blow. */
const EMBER = hex("#8a2012");
const EMBER_HOT = hex("#b83016");
const RED = hex("#7d1715");
const WARMTH = hex("#5c1c14");
const AMBER = hex("#ffb02e");
const GLASS = hex("#a04e14");
const CAP = hex("#b5a092");

const SHINE_DARK = 0.18;
const SHINE_CYAN = 0.36;
const SHINE_HEAD = 0.22;

type Three = readonly [number, number, number];
type Tone = "abyss" | "dark" | "mid" | "slate" | "cyan" | "cyanHi";

interface ClusterBox {
  off: Three;
  size: Three;
  turn?: Three;
  tone: Tone;
  rim?: boolean;
  print?: boolean;
  warm?: string;
}

interface BoxOf {
  on: string;
  at: Three;
  size: Three;
  turn?: Three;
  pile: readonly ClusterBox[];
}

/** Gaunt towering skeleton matching front.jpg / side.jpg / back.jpg (cm: +x left, +y up, +z front). */
const JOINTS: readonly (readonly [name: string, parent: string | undefined, at: Three])[] = [
  ["hips", undefined, [0, 198, -2]],
  ["belly", "hips", [0, 232, 0]],
  ["chest", "belly", [0, 268, 0]],
  ["head", "chest", [0, 344, 28]],
];
const LIMBS: readonly (readonly [name: string, parent: string, at: Three])[] = [
  ["pad", "chest", [60, 342, 0]],
  ["arm", "chest", [80, 326, 2]],
  ["fore", "arm", [112, 236, 4]],
  ["hand", "fore", [132, 144, 8]],
  ["thigh", "hips", [38, 196, 0]],
  ["shin", "thigh", [64, 112, 2]],
  ["foot", "shin", [80, 48, 2]],
];

/** Center-line clusters: dense chaotic mosaic of small tilted dark boxes on pelvis, waist, spine, and neck. */
const MIDDLE: Readonly<Record<string, BoxOf>> = {
  pelvis: {
    on: "hips", at: [0, 206, -2], size: [116, 40, 66],
    pile: [
      { off: [0, 0, -2], size: [44, 24, 48], turn: [4, 6, -3], tone: "abyss" },
      { off: [-26, 8, 10], size: [26, 20, 28], turn: [-10, 18, 16], tone: "dark", rim: true },
      { off: [26, 4, 12], size: [26, 20, 28], turn: [8, -16, -14], tone: "mid", print: true },
      { off: [-46, -2, 4], size: [28, 26, 34], turn: [8, -18, -22], tone: "dark", rim: true },
      { off: [46, -2, 4], size: [28, 26, 34], turn: [8, 18, 22], tone: "dark", rim: true },
      { off: [-50, 8, -10], size: [24, 22, 28], turn: [-10, 16, -18], tone: "mid" },
      { off: [50, 8, -10], size: [24, 22, 28], turn: [-10, -16, 18], tone: "mid" },
      { off: [-14, -8, 16], size: [22, 18, 24], turn: [12, 14, -18], tone: "dark" },
      { off: [14, -10, 14], size: [22, 18, 24], turn: [-8, -20, 14], tone: "slate", rim: true },
      // Dense chaotic back-pelvis mosaic
      { off: [-28, -4, -18], size: [24, 20, 24], turn: [-12, -16, 14], tone: "dark", rim: true },
      { off: [28, 4, -18], size: [24, 20, 24], turn: [10, 18, -14], tone: "mid" },
      { off: [-8, 10, -22], size: [24, 22, 24], turn: [-14, 12, 12], tone: "abyss" },
      { off: [12, -8, -22], size: [24, 20, 24], turn: [14, -14, -16], tone: "slate" },
    ],
  },
  lowM: {
    on: "belly", at: [0, 242, -2], size: [74, 44, 66],
    pile: [
      { off: [0, 2, -6], size: [44, 34, 46], turn: [3, -6, 4], tone: "abyss" },
      { off: [-18, 8, 14], size: [22, 22, 24], turn: [12, 20, -18], tone: "dark", rim: true },
      { off: [18, 6, 14], size: [22, 22, 24], turn: [-10, -18, 16], tone: "mid" },
      { off: [0, 14, 12], size: [26, 18, 24], turn: [8, 12, -10], tone: "abyss" },
      { off: [0, -8, 16], size: [22, 18, 22], turn: [14, 10, -12], tone: "dark" },
      // Chaotic skewed lumbar boxes on back
      { off: [-22, 12, -20], size: [22, 20, 24], turn: [-14, 18, -16], tone: "dark", rim: true },
      { off: [22, 10, -20], size: [22, 20, 24], turn: [12, -20, 18], tone: "mid" },
      { off: [-8, -6, -22], size: [22, 20, 22], turn: [16, -14, -12], tone: "abyss" },
      { off: [10, 16, -24], size: [22, 22, 22], turn: [-16, 14, 16], tone: "slate", rim: true },
      { off: [-10, 22, -22], size: [20, 18, 22], turn: [10, 22, -14], tone: "dark" },
    ],
  },
  neckM: {
    on: "chest", at: [0, 342, 4], size: [64, 32, 58],
    pile: [
      { off: [0, -2, -6], size: [44, 24, 44], turn: [14, 0, 2], tone: "abyss" },
      { off: [-20, 4, 10], size: [22, 18, 22], turn: [16, 22, -20], tone: "dark", rim: true },
      { off: [20, 6, 10], size: [22, 18, 22], turn: [12, -20, 18], tone: "mid", rim: true },
      { off: [0, 10, -22], size: [30, 24, 26], turn: [-18, 8, -10], tone: "dark" },
      { off: [-16, 14, -28], size: [22, 22, 22], turn: [-22, -16, 16], tone: "slate", rim: true },
      { off: [16, 16, -28], size: [22, 22, 22], turn: [-20, 18, -16], tone: "mid", rim: true },
    ],
  },
  head: {
    on: "head", at: [0, 386, 52], size: [74, 92, 76], turn: [15, 0, 0],
    pile: [],
  },
};

/** Mirrored chaotic dark medicine-box clusters (written once for his left side, +x). */
const TWICE: Readonly<Record<string, BoxOf>> = {
  low: {
    on: "belly", at: [26, 238, -2], size: [28, 34, 58],
    pile: [
      { off: [0, 0, -2], size: [22, 24, 42], turn: [4, -12, 12], tone: "abyss" },
      { off: [6, -8, 12], size: [18, 16, 22], turn: [-12, 20, -16], tone: "dark", rim: true },
      { off: [4, 10, 10], size: [18, 16, 20], turn: [10, -18, 16], tone: "mid" },
      { off: [4, 4, -18], size: [22, 22, 24], turn: [-10, 18, -14], tone: "dark" },
      { off: [-4, 14, -16], size: [18, 18, 22], turn: [14, -22, 18], tone: "slate" },
    ],
  },
  chest: {
    on: "chest", at: [32, 302, -4], size: [36, 78, 76],
    pile: [
      { off: [0, 0, -8], size: [28, 60, 52], turn: [4, -6, 6], tone: "abyss" },
      { off: [8, 26, 16], size: [22, 24, 24], turn: [14, 18, -16], tone: "mid", rim: true, print: true },
      { off: [6, 2, 18], size: [20, 22, 22], turn: [-8, -16, 14], tone: "dark", rim: true },
      { off: [4, -22, 16], size: [22, 20, 24], turn: [10, 20, -12], tone: "slate", rim: true },
      { off: [-2, 34, 18], size: [20, 18, 20], turn: [18, -22, 20], tone: "cyan", rim: true },
      // Dense small skewed back-rib tiles (zero flat grid blocks!)
      { off: [-14, -16, -28], size: [24, 24, 22], turn: [-12, 16, -14], tone: "dark", rim: true },
      { off: [6, -14, -28], size: [22, 24, 22], turn: [10, -18, 16], tone: "abyss" },
      { off: [-12, 8, -30], size: [24, 24, 22], turn: [12, 20, -18], tone: "mid", rim: true },
      { off: [8, 12, -28], size: [22, 26, 22], turn: [-14, -16, 14], tone: "slate", print: true },
      { off: [-8, 26, -30], size: [22, 22, 22], turn: [-16, 14, -20], tone: "dark", rim: true },
    ],
  },
  neck: {
    on: "chest", at: [38, 348, 8], size: [32, 32, 44],
    pile: [
      { off: [0, 0, 0], size: [24, 22, 32], turn: [14, -18, -20], tone: "dark", rim: true },
      { off: [10, 12, -6], size: [20, 20, 24], turn: [-12, 24, -26], tone: "cyan", rim: true, print: true },
      { off: [-4, 14, -14], size: [20, 20, 22], turn: [-16, -16, 16], tone: "mid" },
    ],
  },
  // Predatory hunched back-spine ridge: 15 densely piled, skewed small boxes jutting back to -94 cm!
  hunch: {
    on: "chest", at: [28, 328, -50], size: [58, 98, 68],
    pile: [
      { off: [-4, 0, 2], size: [42, 68, 36], turn: [-10, 6, -8], tone: "abyss" },
      { off: [-16, 30, -14], size: [24, 26, 24], turn: [-24, -18, 16], tone: "dark", rim: true, print: true },
      { off: [14, 26, -18], size: [24, 26, 24], turn: [-20, 22, -20], tone: "mid", rim: true },
      { off: [-2, 16, -26], size: [22, 26, 24], turn: [-26, -14, 18], tone: "slate", rim: true },
      { off: [18, 6, -24], size: [22, 24, 24], turn: [-16, 24, -18], tone: "dark", rim: true },
      { off: [-14, 2, -24], size: [24, 24, 24], turn: [12, -20, 22], tone: "mid" },
      { off: [2, -8, -28], size: [24, 26, 24], turn: [-18, 16, -14], tone: "slate", rim: true },
      { off: [-18, -20, -16], size: [26, 26, 24], turn: [14, 18, -16], tone: "dark" },
      { off: [14, -22, -16], size: [24, 26, 24], turn: [10, -22, 18], tone: "mid" },
      { off: [16, 42, -8], size: [22, 24, 24], turn: [-28, -14, -26], tone: "cyan", rim: true },
      { off: [-8, 44, -12], size: [22, 24, 24], turn: [-24, 20, 18], tone: "slate", rim: true },
      { off: [4, -38, -14], size: [26, 24, 24], turn: [14, -10, 12], tone: "dark" },
      { off: [-10, 12, -36], size: [20, 24, 22], turn: [-22, 24, -22], tone: "cyan", rim: true },
      { off: [12, -2, -34], size: [20, 24, 22], turn: [-18, -26, 20], tone: "dark", rim: true },
      { off: [-4, 34, -30], size: [20, 22, 22], turn: [-30, 14, -16], tone: "mid", rim: true },
    ],
  },
  // Sloped bristling jagged shoulder mosaic
  pad: {
    on: "pad", at: [64, 346, -2], size: [46, 62, 62],
    pile: [
      { off: [0, -2, 0], size: [32, 36, 44], turn: [12, -10, -22], tone: "dark" },
      { off: [10, 18, 10], size: [22, 26, 24], turn: [20, 18, -32], tone: "cyan", rim: true, print: true },
      { off: [-8, 24, -10], size: [22, 26, 24], turn: [-18, -22, -24], tone: "slate", rim: true },
      { off: [14, 0, -14], size: [22, 24, 24], turn: [-12, 24, -18], tone: "cyanHi", rim: true },
      { off: [6, -14, 14], size: [22, 22, 24], turn: [16, -20, 14], tone: "mid", rim: true },
      { off: [16, -12, 2], size: [20, 22, 22], turn: [8, 16, -28], tone: "cyan", rim: true },
      { off: [-6, -8, -18], size: [22, 24, 22], turn: [-14, -14, 18], tone: "abyss" },
      { off: [2, 12, -22], size: [20, 22, 20], turn: [-22, 18, -14], tone: "dark", rim: true },
    ],
  },
  // Dense skewed mosaic upper arm (2x smaller overlapping tiles, muted slate/cyan outer ridges)
  upper: {
    on: "arm", at: [89, 290, 2], size: [36, 62, 38],
    pile: [
      { off: [0, 0, 0], size: [22, 50, 24], turn: [2, -8, 18], tone: "abyss" },
      { off: [8, 20, 7], size: [18, 20, 18], turn: [14, 18, 28], tone: "cyan", rim: true, print: true },
      { off: [6, 4, 9], size: [18, 20, 18], turn: [-12, -16, 22], tone: "mid", rim: true },
      { off: [-7, 14, -8], size: [18, 20, 18], turn: [-14, 20, 16], tone: "dark" },
      { off: [8, -10, -8], size: [18, 20, 18], turn: [10, -20, 24], tone: "slate", rim: true },
      { off: [-6, -10, 8], size: [18, 20, 18], turn: [-8, 14, 14], tone: "dark" },
      { off: [8, -22, 6], size: [18, 18, 18], turn: [16, -14, 20], tone: "cyan", rim: true },
      { off: [-6, -22, -8], size: [18, 18, 18], turn: [-12, -18, 12], tone: "mid" },
      { off: [2, 8, -10], size: [18, 22, 18], turn: [-16, 14, -18], tone: "dark", rim: true },
    ],
  },
  band: {
    on: "arm", at: [106, 250, 4], size: [36, 32, 34],
    pile: [
      { off: [0, 0, 0], size: [22, 24, 22], turn: [4, -12, 18], tone: "dark" },
      { off: [8, 5, 6], size: [18, 18, 18], turn: [14, 20, 24], tone: "cyanHi", rim: true },
      { off: [-5, -4, -6], size: [18, 18, 18], turn: [-12, -16, 12], tone: "mid" },
      { off: [7, -8, -4], size: [16, 16, 18], turn: [8, 18, 20], tone: "slate", rim: true },
      { off: [-4, 6, 8], size: [16, 16, 16], turn: [-10, 14, -14], tone: "dark" },
    ],
  },
  // Lean chaotic layered forearm (elbow [112, 236, 4] -> wrist [132, 144, 8])
  foreA: {
    on: "fore", at: [119, 206, 5], size: [32, 50, 32],
    pile: [
      { off: [0, 0, 0], size: [20, 42, 20], turn: [2, -10, 14], tone: "abyss" },
      { off: [8, 14, 6], size: [16, 18, 18], turn: [12, 16, 20], tone: "cyan", rim: true, print: true },
      { off: [-5, 4, 8], size: [16, 18, 16], turn: [-10, -18, 14], tone: "dark", rim: true },
      { off: [7, -4, -6], size: [16, 18, 18], turn: [-12, 18, 18], tone: "slate", rim: true },
      { off: [-5, -12, -6], size: [16, 18, 16], turn: [8, -14, 10], tone: "mid" },
      { off: [6, -16, 6], size: [16, 16, 16], turn: [14, -16, 16], tone: "dark", rim: true },
      { off: [2, 10, -8], size: [16, 18, 16], turn: [-14, 12, -12], tone: "mid" },
    ],
  },
  foreB: {
    on: "fore", at: [129, 164, 7], size: [28, 42, 30],
    pile: [
      { off: [0, 0, 0], size: [18, 36, 20], turn: [4, -8, 10], tone: "dark" },
      { off: [7, 10, 5], size: [15, 18, 16], turn: [12, 16, 18], tone: "cyanHi", rim: true },
      { off: [-4, 0, 7], size: [15, 18, 15], turn: [-10, -16, 8], tone: "mid", rim: true },
      { off: [6, -8, -5], size: [15, 18, 16], turn: [8, 20, 14], tone: "slate", rim: true },
      { off: [-4, -12, -5], size: [15, 16, 15], turn: [-8, 12, -10], tone: "abyss" },
    ],
  },
  // Narrow skeletal box-palm
  fist: {
    on: "hand", at: [134, 132, 8], size: [26, 28, 24],
    pile: [
      { off: [0, 0, 0], size: [20, 22, 16], turn: [4, 6, 4], tone: "dark" },
      { off: [5, 4, 5], size: [15, 16, 13], turn: [10, -12, 12], tone: "cyan", rim: true },
      { off: [-5, -2, -4], size: [15, 16, 13], turn: [-8, 16, -6], tone: "slate" },
    ],
  },
  // Long angled dark box thigh
  thigh: {
    on: "thigh", at: [54, 154, 1], size: [52, 88, 54],
    pile: [
      { off: [0, 0, 0], size: [32, 72, 36], turn: [2, 10, 18], tone: "abyss" },
      { off: [8, 30, 10], size: [22, 24, 24], turn: [14, -18, 24], tone: "mid", rim: true, print: true },
      { off: [-14, 26, 10], size: [22, 24, 24], turn: [-10, 20, 16], tone: "dark" },
      { off: [10, 6, -10], size: [24, 24, 24], turn: [-12, 18, 22], tone: "slate", rim: true },
      { off: [-10, 4, -12], size: [22, 24, 24], turn: [10, -16, 14], tone: "dark" },
      { off: [10, -12, 14], size: [22, 24, 22], turn: [-14, 20, 24], tone: "cyan", rim: true },
      { off: [-10, -16, 10], size: [22, 24, 24], turn: [12, -16, 14], tone: "mid", rim: true },
      { off: [12, -26, -10], size: [22, 24, 24], turn: [10, 24, 20], tone: "dark" },
      { off: [-6, -26, -12], size: [22, 22, 24], turn: [-8, -20, 18], tone: "abyss" },
      { off: [2, 14, 16], size: [20, 22, 20], turn: [12, 14, -16], tone: "dark", rim: true },
    ],
  },
  // Widening cascading shadow-rubble shin pile (darkened 25% toward ground!)
  shin: {
    on: "shin", at: [73, 82, 2], size: [74, 68, 66],
    pile: [
      { off: [0, 0, 0], size: [42, 54, 42], turn: [2, 8, 14], tone: "abyss" },
      { off: [14, 16, 14], size: [24, 24, 24], turn: [14, -20, 22], tone: "mid", rim: true, print: true },
      { off: [-16, 16, 16], size: [24, 24, 24], turn: [-12, 18, -10], tone: "dark", rim: true },
      { off: [12, 14, -14], size: [24, 24, 24], turn: [-14, 16, 20], tone: "dark" },
      { off: [-16, 12, -16], size: [24, 24, 24], turn: [10, -22, 10], tone: "abyss" },
      { off: [20, -6, 16], size: [26, 24, 24], turn: [16, -18, 22], tone: "mid", rim: true },
      { off: [-22, -6, 16], size: [24, 24, 24], turn: [-12, 22, -18], tone: "dark", rim: true },
      { off: [22, -14, -10], size: [24, 24, 24], turn: [18, 26, -20], tone: "slate", rim: true },
      { off: [-22, -16, -12], size: [24, 24, 24], turn: [-14, -18, 16], tone: "abyss" },
      { off: [2, -20, 18], size: [24, 22, 22], turn: [12, 16, -14], tone: "dark" },
      { off: [-4, -18, -18], size: [24, 22, 22], turn: [-16, -14, 12], tone: "dark" },
    ],
  },
  // Jagged spilled shadow-rubble box mound (pulled back to ~80 cm deep, 22 small irregular tilted boxes, ZERO flat robot slabs or red tops!)
  foot: {
    on: "foot", at: [80, 26, 4], size: [126, 56, 80],
    pile: [
      // Dark irregular inner core (hidden under tumbled outer boxes)
      { off: [0, -8, 0], size: [46, 26, 44], turn: [6, 12, -4], tone: "abyss" },
      // Outer spilled mound (tilted 20-38 deg outward, stepping down to ground, reaching side ~158!)
      { off: [26, 14, 12], size: [24, 22, 24], turn: [18, -22, 26], tone: "mid", rim: true },
      { off: [40, 14, 4], size: [24, 22, 24], turn: [16, -26, -24], tone: "dark", rim: true },
      { off: [28, 12, -12], size: [24, 22, 24], turn: [-20, 26, -22], tone: "dark" },
      { off: [38, -2, 16], size: [24, 22, 24], turn: [22, -28, -24], tone: "dark", rim: true, print: true },
      { off: [44, -8, -12], size: [24, 20, 24], turn: [-18, 24, -28], tone: "mid" },
      { off: [50, -14, 8], size: [22, 18, 22], turn: [16, -32, -22], tone: "abyss", rim: true },
      { off: [60, -15, 2], size: [24, 18, 24], turn: [12, -24, -18], tone: "dark", rim: true },
      { off: [34, -14, -22], size: [22, 18, 22], turn: [-22, 30, -16], tone: "abyss" },
      // Inner spilled mound (stepping inward toward side ~22)
      { off: [-26, 14, 10], size: [24, 22, 24], turn: [-18, 20, -24], tone: "dark", rim: true },
      { off: [-44, 14, 4], size: [24, 22, 24], turn: [-14, 24, 22], tone: "abyss", rim: true },
      { off: [-28, 10, -14], size: [24, 22, 22], turn: [16, -24, 22], tone: "abyss" },
      { off: [-38, -4, 14], size: [24, 22, 24], turn: [20, 28, 24], tone: "mid", rim: true },
      { off: [-42, -10, -12], size: [24, 20, 24], turn: [-18, -24, 22], tone: "abyss" },
      { off: [-50, -14, 4], size: [24, 18, 24], turn: [14, 32, 20], tone: "dark", rim: true },
      { off: [-30, -14, 22], size: [22, 18, 22], turn: [24, -26, 18], tone: "dark" },
      // Forward jagged tumble (pulled back to front ~+42 cm instead of flat snow-boot +56 cm!)
      { off: [6, 6, 22], size: [24, 22, 22], turn: [24, 14, -16], tone: "mid", rim: true },
      { off: [-12, -8, 24], size: [24, 20, 22], turn: [20, -22, 18], tone: "dark" },
      { off: [18, -12, 24], size: [24, 18, 22], turn: [26, 24, -20], tone: "slate", rim: true, print: true },
      { off: [-2, -14, 28], size: [22, 18, 20], turn: [18, -14, 12], tone: "abyss" },
      // Rear jagged tumble (front ~-36 cm)
      { off: [8, 6, -20], size: [24, 22, 22], turn: [-22, -18, 16], tone: "dark" },
      { off: [-12, -8, -22], size: [24, 20, 22], turn: [-24, 22, -18], tone: "abyss" },
      { off: [16, -12, -24], size: [22, 18, 22], turn: [-18, -26, 20], tone: "mid", rim: true },
      { off: [-4, -14, -26], size: [22, 18, 20], turn: [-20, 16, -14], tone: "dark" },
    ],
  },
};

export const FANS: readonly { name: string; on: string; bends: string; at: Three; size: Three }[] = [
  { name: "knee", on: "thigh", bends: "shin", at: [64, 112, 2], size: [26, 12, 26] },
  { name: "elbow", on: "arm", bends: "fore", at: [112, 236, 4], size: [20, 11, 20] },
  { name: "cuff", on: "fore", bends: "hand", at: [132, 144, 8], size: [18, 10, 18] },
];

/** Deep pitch-black ragged chest hollow holding the eerie smaller glowing amber bottle. */
export const CARTON = { on: "chest", at: [0, 298, -2] as Three, size: [46, 66, 68] as Three, deep: 58, flap: 1.4 };
const BOTTLE = { x: 0, low: 274, z: 8 };
export const SPARE: Three = [46, 40, 44];

/** Aged tattered prescription label offset clearly upper-left of the chest hollow, clear of the bottle cap. */
const LABEL_AT: Three = [34, 336, 39];
const LABEL_TURN: Three = [6, 12, -14];

const meters = (p: Three): Vec3 => [p[0] * CM, p[1] * CM, p[2] * CM];
const mirror = (p: Three): Three => [-p[0], p[1], p[2]];
const mirrorTurn = (t?: Three): Three | undefined => (t ? [t[0], -t[1], -t[2]] : undefined);
const mirrorWarm = (w?: string): string | undefined => (w ? w.replace(/[lr]/g, (c) => (c === "l" ? "r" : "l")) : undefined);
const mirrored = (box: BoxOf): BoxOf => ({
  ...box,
  on: `${box.on}R`,
  at: mirror(box.at),
  ...(box.turn && { turn: mirrorTurn(box.turn) }),
  pile: box.pile.map((sub) => ({
    ...sub,
    off: mirror(sub.off),
    ...(sub.turn && { turn: mirrorTurn(sub.turn) }),
    ...(sub.warm && { warm: mirrorWarm(sub.warm) }),
  })),
});
const CARRIES: Readonly<Record<string, string>> = { low: "belly", chest: "chest", neck: "chest", hunch: "chest" };
const sided = (box: BoxOf, name: string, side: Side): BoxOf => {
  const own = side === "L" ? { ...box, on: `${box.on}L` } : mirrored(box);
  return name in CARRIES ? { ...own, on: CARRIES[name]! } : own;
};

export const BOXES: Readonly<Record<string, BoxOf>> = {
  ...MIDDLE,
  ...Object.fromEntries(Object.entries(TWICE).flatMap(([name, box]) => SIDES.map(([side]) => [`${name}${side}`, sided(box, name, side)]))),
};

export const turnOf = ([x, y, z]: Three = [0, 0, 0]): Quaternion => new Quaternion().setFromEuler(new Euler(x * RAD, y * RAD, z * RAD, "ZYX"));

export interface Loose {
  bone: string;
  at: Vec3;
  size: Vec3;
  turn: Quaternion;
}
const fingersAt = (way: number): Three => [way * 134, 96, 10];
const thumbAt = (way: number): Three => [way * 114, 124, 16];
export const LOOSE_BOXES: readonly Loose[] = [
  ...Object.entries(BOXES).map(([name, { at, size, turn }]) => ({ bone: `b-${name}`, at: meters(at), size: meters(size), turn: turnOf(turn) })),
  { bone: "b-carton", at: meters(CARTON.at), size: meters(CARTON.size), turn: turnOf() },
  ...SIDES.flatMap(([side, way]) => [
    { bone: `b-fingers${side}`, at: meters(fingersAt(way)), size: meters([46, 58, 34]), turn: turnOf() },
    { bone: `b-thumb${side}`, at: meters(thumbAt(way)), size: meters([22, 40, 22]), turn: turnOf() },
  ]),
];

/** Deeply recessed internal ember core (5-8 cm narrower than surrounding box shells so only faint hairline coals peek at rest). */
const EMBERS: Readonly<Record<string, readonly { on: string; from: Three; to: Three; wide: readonly [number, number] }[]>> = {
  torso: [
    { on: "chest", from: [0, 260, -8], to: [0, 272, -8], wide: [34, 18] },
    { on: "chest", from: [0, 270, -32], to: [0, 330, -32], wide: [36, 8] },
    { on: "chest", from: [-23, 270, -8], to: [-23, 326, -8], wide: [2.5, 22] },
    { on: "chest", from: [23, 270, -8], to: [23, 326, -8], wide: [2.5, 22] },
    ...[40, -40].map((x) => ({ on: "chest", from: [x, 328, -4] as Three, to: [x, 344, -4] as Three, wide: [14, 18] as const })),
  ],
  belly: [{ on: "belly", from: [0, 218, -6], to: [0, 246, -6], wide: [28, 18] }],
  neck: [{ on: "chest", from: [0, 336, 0], to: [0, 350, 4], wide: [30, 16] }],
};
const LIMB_EMBERS: Readonly<Record<string, readonly { on: string; from: Three; to: Three; wide: readonly [number, number] }[]>> = {
  arm: [{ on: "arm", from: [84, 318, 2], to: [110, 242, 4], wide: [9, 10] }],
  fore: [{ on: "fore", from: [115, 232, 4], to: [130, 152, 8], wide: [9, 10] }],
  hand: [{ on: "hand", from: [132, 142, 8], to: [134, 124, 8], wide: [9, 8] }],
  thigh: [{ on: "thigh", from: [44, 188, 0], to: [64, 118, 2], wide: [14, 16] }],
  shin: [{ on: "shin", from: [65, 110, 2], to: [78, 56, 2], wide: [16, 16] }],
};
export const EMBER_BONES: readonly string[] = [
  ...Object.keys(EMBERS),
  ...SIDES.flatMap(([side]) => Object.keys(LIMB_EMBERS).map((name) => `${name}${side}`)),
].map((name) => `e-${name}`);

export const FLAPS = ["top", "bottom", "L", "R"] as const;
export const LIDS: readonly { box: string; way: 1 | -1; name: string; hinge: Three; axis: Vector3 }[] = ["padL", "padR"].flatMap((box) =>
  ([1, -1] as const).map((way) => {
    const { at, size } = BOXES[box]!;
    const q = turnOf([10, 0, box === "padL" ? -18 : 18]);
    const hinge = new Vector3(0, size[1] / 2 - 6, way * (size[2] / 2 - 10)).applyQuaternion(q);
    return {
      box, way, name: `lid-${box}-${way > 0 ? "fore" : "back"}`,
      hinge: [at[0] + hinge.x, at[1] + hinge.y, at[2] + hinge.z] as Three,
      axis: new Vector3(1, 0, 0).applyQuaternion(q),
    };
  }),
);
const HINGES: Readonly<Record<(typeof FLAPS)[number], Three>> = {
  top: [0, 331, 32], bottom: [0, 265, 32], L: [23, 298, 32], R: [-23, 298, 32],
};

type Place = (p: Vec3) => Vec3;
const placing = (at: Three, turn?: Three): Place => {
  const [q, v] = [turnOf(turn), new Vector3()];
  return (p) => {
    v.set(p[0], p[1], p[2]).applyQuaternion(q);
    return [(v.x + at[0]) * CM, (v.y + at[1]) * CM, (v.z + at[2]) * CM];
  };
};

const PAPER = { x0: -13, x1: 13, y0: -16, y1: 16, pin: [0, 12] } as const;
const SCRATCHES: readonly (readonly { from: readonly [number, number]; to: readonly [number, number]; thick: number }[])[] = [
  [{ from: [-15, -12], to: [14, 11], thick: 1.25 }, { from: [-12, 11], to: [15, -10], thick: 1.15 }],
  [{ from: [-14, -4], to: [15, 8], thick: 1.05 }, { from: [-9, -13], to: [12, 4], thick: 0.9 }],
  [{ from: [-12, 4], to: [13, -7], thick: 0.95 }, { from: [-7, 11], to: [14, -1], thick: 0.8 }],
];

export const onHead = placing(BOXES.head!.at, BOXES.head!.turn);
const onLabel = placing(LABEL_AT, LABEL_TURN);
const onFace = ([x, y]: readonly [number, number], up = 0): Vec3 => onLabel([x, y, up]);

export const CRACKS: readonly { bone: string; box: string; mark: 1 | 2; side: 1 | -1; seed: number }[] = [
  ...([["padL", 1], ["chestR", -1], ["foreBR", 1], ["thighL", -1], ["upperL", 1]] as const).map(([box, side], i) => ({ bone: `crack-${box}`, box, mark: 1 as const, side, seed: 40 + i })),
  ...([["chestL", 1], ["padR", -1], ["fistL", -1], ["foreBL", -1], ["pelvis", 1], ["shinR", 1], ["fistR", 1]] as const).map(([box, side], i) => ({ bone: `crack-${box}`, box, mark: 2 as const, side, seed: 60 + i })),
];

export const FOLDS = [1 / 3, 2 / 3] as const;
export const BONES: readonly Bone[] = [
  ...JOINTS.map(([name, parent, at]): Bone => ({ name, ...(parent && { parent }), at: meters(at) })),
  ...LIMBS.flatMap(([name, parent, at]) => SIDES.map(([side, way]): Bone => ({
    name: `${name}${side}`, parent: parent === "chest" || parent === "hips" ? parent : `${parent}${side}`, at: meters([at[0] * way, at[1], at[2]]),
  }))),
  ...Object.entries(EMBERS).map(([name, [first]]): Bone => ({ name: `e-${name}`, parent: first!.on, at: meters(first!.from) })),
  ...Object.entries(LIMB_EMBERS).flatMap(([name, [first]]) => SIDES.map(([side, way]): Bone => ({
    name: `e-${name}${side}`, parent: `${first!.on}${side}`, at: meters([first!.from[0] * way, first!.from[1], first!.from[2]]),
  }))),
  ...Object.entries(BOXES).map(([name, { on, at }]): Bone => ({ name: `b-${name}`, parent: on, at: meters(at) })),
  ...LIDS.map(({ name, box, hinge }): Bone => ({ name, parent: `b-${box}`, at: meters(hinge) })),
  ...FANS.flatMap(({ name, on, at }) => SIDES.flatMap(([side, way]) => FOLDS.map((_, i): Bone => ({
    name: `c-${name}${side}${i}`, parent: `${on}${side}`, at: meters([at[0] * way, at[1], at[2]]),
  })))),
  { name: "b-carton", parent: CARTON.on, at: meters(CARTON.at) },
  // Parented to `b-carton` so the note flies in with the chest in `meet` instead of floating solo!
  { name: "label", parent: "b-carton", at: onFace(PAPER.pin) },
  ...SCRATCHES.map(([first], i): Bone => ({ name: `scratch${i}`, parent: "label", at: onFace(first!.from) })),
  ...CRACKS.map(({ bone, box }): Bone => ({ name: bone, parent: `b-${box}`, at: meters(BOXES[box]!.at) })),
  { name: "straps", parent: "b-hunchL", at: meters(BOXES.hunchL!.at) },
  { name: "bottle", parent: "b-carton", at: meters([BOTTLE.x, BOTTLE.low + 17, BOTTLE.z]) },
  ...FLAPS.map((name): Bone => ({ name: `flap-${name}`, parent: "b-carton", at: meters(HINGES[name]) })),
  ...SIDES.flatMap(([side, way]): Bone[] => [
    { name: `b-fingers${side}`, parent: `hand${side}`, at: meters([way * 134, 120, 10]) },
    { name: `b-thumb${side}`, parent: `hand${side}`, at: meters([way * 118, 134, 16]) },
    { name: `spare${side}`, parent: `hand${side}`, at: meters([way * 134, 132, 8]) },
  ]),
];

export const WRIST: Vec3 = meters([132, 144, 8]);
export const ANKLE: Vec3 = meters([80, 48, 2]);
export const SOLE = { heel: -0.36, toe: 0.44 };

// ---------- Low-level geometry helpers ----------

function shaded(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, colors: readonly [Rgb, Rgb, Rgb], look: Omit<Look, "color">): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  if (Math.hypot(...n) < 1e-12) return;
  const flat = norm(n);
  [a, b, c].forEach((p, i) => mesh.vertex(p, flat, { ...look, color: colors[i]! }));
}

interface FaceOf {
  u: Vec3;
  v: Vec3;
  n: Vec3;
  light: number;
  name: string;
}
const FACES: readonly FaceOf[] = [
  { name: "front", u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], light: 1.0 },
  { name: "back", u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], light: 0.85 },
  { name: "left", u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], light: 0.74 },
  { name: "right", u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], light: 0.74 },
  { name: "top", u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0], light: 1.12 },
  { name: "bottom", u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], light: 0.32 },
];
const along = (axis: Vec3, size: Three): number => Math.abs(axis[0]) * size[0] + Math.abs(axis[1]) * size[1] + Math.abs(axis[2]) * size[2];

const TONES: Readonly<Record<Tone, { base: Rgb; hi: Rgb; glow: number }>> = {
  abyss: { base: BOX_ABYSS, hi: BOX_DARK, glow: SHINE_DARK * 0.75 },
  dark: { base: BOX_DARK, hi: BOX_MID, glow: SHINE_DARK },
  mid: { base: BOX_MID, hi: BOX_SLATE, glow: SHINE_DARK * 1.12 },
  slate: { base: BOX_SLATE, hi: BOX_CYAN, glow: SHINE_DARK * 1.25 },
  cyan: { base: BOX_CYAN, hi: BOX_CYAN_HI, glow: SHINE_CYAN },
  cyanHi: { base: BOX_CYAN_HI, hi: hex("#aec8c7"), glow: SHINE_CYAN * 1.05 },
};

/** Crisp, matte painterly faceted dark medicine carton with optional floor clamp (`floor0`) and ground shadow darkening. */
function medBox(
  mesh: PaintMesh,
  at: Three,
  size: Three,
  turn: Three | undefined,
  tone: Tone,
  seed: number,
  { rim = false, print = false, warm = "", skip = "", floor0 = false, shadow = 1 }: { rim?: boolean; print?: boolean; warm?: string; skip?: string; floor0?: boolean; shadow?: number } = {},
): void {
  const [rawPlace, roll, id] = [placing(at, turn), random(seed), mesh.freshId()];
  const place: Place = floor0
    ? (p) => {
      const v = rawPlace(p);
      return [v[0], Math.max(0.002, v[1]), v[2]];
    }
    : rawPlace;
  const { base, hi, glow } = TONES[tone];
  const look = { id, glow: glow * shadow };
  const vary = (0.9 + roll() * 0.18) * shadow;
  for (const face of FACES) {
    if (skip.includes(face.name)) continue;
    const { u, v, n, name } = face;
    const [hw, hh, out] = [along(u, size) / 2, along(v, size) / 2, along(n, size) / 2];
    const on = (x: number, y: number, lift = 0): Vec3 => place([
      u[0] * x + v[0] * y + n[0] * (out + lift),
      u[1] * x + v[1] * y + n[1] * (out + lift),
      u[2] * x + v[2] * y + n[2] * (out + lift),
    ]);
    const isTop = name === "top";
    const isBot = name === "bottom";
    const warms = (isTop && warm.includes("t")) || (isBot && warm.includes("b"))
      || (name === "left" && warm.includes("l")) || (name === "right" && warm.includes("r")) ? 0.08 : 0;
    const coolMix = rim ? (isTop ? 0.42 : name === "front" || name === "back" ? 0.18 : 0.12) : isTop ? 0.12 : 0;
    const main = blend(scale(blend(base, hi, coolMix), face.light * vary), WARMTH, warms);
    const lowShade = blend(scale(base, face.light * vary * 0.64), WARMTH, warms);
    const hiShade = blend(scale(blend(base, BOX_CYAN_HI, rim ? 0.30 : 0.10), face.light * vary * 1.04), WARMTH, warms * 0.3);
    const [a, b, c, d] = [on(-hw, -hh), on(hw, -hh), on(hw, hh), on(-hw, hh)];
    if (roll() < 0.5) {
      shaded(mesh, a, b, c, [lowShade, lowShade, hiShade], look);
      shaded(mesh, a, c, d, [lowShade, hiShade, main], look);
    } else {
      shaded(mesh, a, b, d, [lowShade, main, hiShade], look);
      shaded(mesh, b, c, d, [main, hiShade, hiShade], look);
    }
    if (print && (name === "front" || name === "back") && hw > 6 && hh > 6) {
      const stripId = mesh.freshId();
      const sLook = { id: stripId, glow: SHINE_DARK * 0.85 * shadow };
      const ink = scale(PRINT_DARK, face.light);
      const band = scale(BOX_CYAN, face.light * 0.78 * shadow);
      const [bx0, bx1, by0, by1] = [-hw * 0.54, hw * 0.48, -hh * 0.16, hh * 0.36];
      shaded(mesh, on(bx0, by0, 0.35), on(bx1, by0, 0.35), on(bx1, by1, 0.35), [band, band, band], { id: stripId, glow: SHINE_CYAN * 0.72 * shadow });
      shaded(mesh, on(bx0, by0, 0.35), on(bx1, by1, 0.35), on(bx0, by1, 0.35), [band, band, band], { id: stripId, glow: SHINE_CYAN * 0.72 * shadow });
      for (const frac of [0.20, 0.02]) {
        const [ly0, ly1] = [hh * frac, hh * (frac + 0.07)];
        shaded(mesh, on(bx0 + 1.6, ly0, 0.6), on(bx1 - 2.4, ly0, 0.6), on(bx1 - 2.4, ly1, 0.6), [ink, ink, ink], sLook);
        shaded(mesh, on(bx0 + 1.6, ly0, 0.6), on(bx1 - 2.4, ly1, 0.6), on(bx0 + 1.6, ly1, 0.6), [ink, ink, ink], sLook);
      }
    }
  }
}

function cluster(mesh: PaintMesh, box: BoxOf, seed: number, floor0 = false, shadow = 1): void {
  const [ax, ay, az] = box.at;
  box.pile.forEach((sub, i) => {
    const at: Three = [ax + sub.off[0], ay + sub.off[1], az + sub.off[2]];
    medBox(mesh, at, sub.size, sub.turn, sub.tone, seed + i * 19, { rim: sub.rim, print: sub.print, warm: sub.warm, floor0, shadow });
  });
}

// ---------- Sculpted Swirling Void-Flame Head ----------

/**
 * Faceless desaturated midnight-purple swirling smoke-flame cowl hunched forward, with a narrow, deeply recessed
 * pitch-black vertical void slit down the front and 10 sinuous S-curved smoke tendrils streaming smoothly upward,
 * backward, and toward his left like painted night wisps.
 */
function voidHead(mesh: PaintMesh): void {
  const id = mesh.freshId();
  const look = { id, glow: SHINE_HEAD };
  // Hunched forward (+8 cm in z0) with deeply pinched narrow face slit (slitW ~0.30..0.34, recessed 32-36 cm deep!)
  const rings: readonly { y: number; z0: number; rx: number; rz: number; slit: number; slitW: number; shiftX: number }[] = [
    { y: 338, z0: 56, rx: 10, rz: 14, slit: 6, slitW: 0.14, shiftX: 0 },
    { y: 350, z0: 58, rx: 21, rz: 24, slit: 20, slitW: 0.25, shiftX: 0 },
    { y: 366, z0: 57, rx: 31, rz: 33, slit: 33, slitW: 0.31, shiftX: 0 },
    { y: 382, z0: 54, rx: 35, rz: 36, slit: 36, slitW: 0.33, shiftX: 1 },
    { y: 398, z0: 49, rx: 34, rz: 38, slit: 28, slitW: 0.29, shiftX: 3 },
    { y: 414, z0: 40, rx: 29, rz: 35, slit: 14, slitW: 0.20, shiftX: 7 },
    { y: 428, z0: 28, rx: 19, rz: 26, slit: 4, slitW: 0.10, shiftX: 13 },
    { y: 440, z0: 14, rx: 8, rz: 14, slit: 0, slitW: 0.05, shiftX: 20 },
  ];
  const segs = 22;
  const rows: { p: Vec3; c: Rgb; glow: number }[][] = rings.map((r, ri) =>
    Array.from({ length: segs }, (_, si) => {
      const a = (si / segs) * Math.PI * 2;
      const frontDiff = Math.atan2(Math.sin(a), Math.cos(a));
      const inSlit = Math.exp(-((frontDiff / Math.max(0.06, r.slitW)) ** 2));
      const ridge = Math.exp(-(((Math.abs(frontDiff) - r.slitW * 1.52) / 0.22) ** 2)) * (r.slit > 5 ? 1 : 0);
      const flute = Math.sin(a * 6 + ri * 0.78) * 3.2 * (1 - inSlit);
      const sx = Math.sin(a) * (r.rx + flute + ridge * 4.2);
      const sz = Math.cos(a) * (r.rz + flute * 0.75 + ridge * 5.8) - inSlit * r.slit;
      const p = meters([r.shiftX + sx, r.y + Math.cos(a) * -3 + flute * 0.35, r.z0 + sz]);
      let c = blend(HEAD_CORE, HEAD_MID, 0.24 + 0.46 * Math.max(0, Math.sin(a * 6 + ri * 0.78)));
      if (ridge > 0.28) c = blend(c, HEAD_WISP, ridge * 0.68);
      if (inSlit > 0.16) c = blend(c, HEAD_VOID, Math.min(1, inSlit * 1.8));
      if (ri >= 5) c = blend(c, HEAD_WISP, (ri - 4) * 0.13 * (1 - inSlit));
      return { p, c, glow: inSlit > 0.28 ? 0.01 : SHINE_HEAD };
    }),
  );
  for (let ri = 0; ri < rows.length - 1; ri++) {
    const [lo, hi] = [rows[ri]!, rows[ri + 1]!];
    for (let si = 0; si < segs; si++) {
      const nj = (si + 1) % segs;
      const [a, b, c, d] = [lo[si]!, lo[nj]!, hi[nj]!, hi[si]!];
      const g = Math.min(a.glow, b.glow, c.glow, d.glow);
      shaded(mesh, a.p, b.p, c.p, [a.c, b.c, c.c], { id, glow: g });
      shaded(mesh, a.p, c.p, d.p, [a.c, c.c, d.c], { id, glow: g });
    }
  }
  const chin = { p: meters([0, 332, 54]), c: HEAD_CORE };
  const top = { p: meters([24, 446, 2]), c: HEAD_WISP };
  for (let si = 0; si < segs; si++) {
    const nj = (si + 1) % segs;
    shaded(mesh, rows[0]![nj]!.p, rows[0]![si]!.p, chin.p, [rows[0]![nj]!.c, rows[0]![si]!.c, chin.c], look);
    shaded(mesh, rows[rows.length - 1]![si]!.p, rows[rows.length - 1]![nj]!.p, top.p, [rows[rows.length - 1]![si]!.c, rows[rows.length - 1]![nj]!.c, top.c], look);
  }

  // Deep pitch-black inner void backing behind the pinched narrow slit (12-14 cm wide).
  const slitId = mesh.freshId();
  const slitPts: readonly Vec3[] = [
    meters([0, 348, 62]), meters([6.5, 368, 60]), meters([6, 396, 54]),
    meters([0, 412, 48]), meters([-6, 396, 54]), meters([-6.5, 368, 60]),
  ];
  const centerVoid = meters([0, 380, 52]);
  for (let i = 0; i < slitPts.length; i++) {
    shaded(mesh, slitPts[i]!, slitPts[(i + 1) % slitPts.length]!, centerVoid, [HEAD_VOID, HEAD_VOID, HEAD_VOID], { id: slitId, glow: 0.005 });
  }

  // Sinuous S-curved smoky flame ribbons with smooth 8-point undulating bends tapering to razor wisps!
  const wisp = (pts: readonly (readonly [x: number, y: number, z: number, rx: number, ry: number])[], tint: Rgb): void => {
    const tid = mesh.freshId();
    const tLook = { id: tid, glow: SHINE_HEAD * 1.15 };
    const ringOf = ([x, y, z, rx, ry]: readonly [number, number, number, number, number], k: number): { p: Vec3; c: Rgb }[] => {
      const dark = blend(HEAD_CORE, HEAD_TIP, k);
      const lit = blend(tint, HEAD_WISP, Math.sin(k * Math.PI) * 0.65);
      // Twist cross-section slightly along the S-curve for flowing ribbon volume!
      const twist = k * 1.6;
      const [c, s] = [Math.cos(twist), Math.sin(twist)];
      return [
        { p: meters([x + s * ry * 0.4, y + c * ry, z]), c: lit },
        { p: meters([x + rx * 0.65, y - s * rx * 0.3, z + rx]), c: dark },
        { p: meters([x - s * ry * 0.4, y - c * ry, z]), c: HEAD_CORE },
        { p: meters([x - rx * 0.65, y + s * rx * 0.3, z - rx]), c: lit },
      ];
    };
    const all = pts.map((pt, i) => ringOf(pt, i / (pts.length - 1)));
    for (let i = 0; i < all.length - 1; i++) {
      const [lo, hi] = [all[i]!, all[i + 1]!];
      for (let j = 0; j < 4; j++) {
        const nj = (j + 1) % 4;
        shaded(mesh, lo[j]!.p, lo[nj]!.p, hi[nj]!.p, [lo[j]!.c, lo[nj]!.c, hi[nj]!.c], tLook);
        shaded(mesh, lo[j]!.p, hi[nj]!.p, hi[j]!.p, [lo[j]!.c, hi[nj]!.c, hi[j]!.c], tLook);
      }
    }
  };

  // 1. Primary S-curved Starry-Night crest plume sweeping up to 460 cm, curling up-down-up to +102 left & -72 back!
  wisp([
    [4, 412, 30, 11, 9.5], [14, 428, 18, 9.5, 8.2], [30, 442, 0, 7.8, 6.6], [48, 444, -18, 6.0, 5.0],
    [66, 440, -34, 4.4, 3.6], [82, 449, -50, 2.8, 2.4], [94, 458, -62, 1.4, 1.2], [102, 460, -72, 0.35, 0.35],
  ], HEAD_WISP);
  // 2. High curling S-wave upper filament arching over the brow
  wisp([
    [-10, 414, 36, 9.5, 8], [-2, 434, 24, 8, 6.8], [14, 448, 8, 6.4, 5.2], [32, 454, -10, 4.8, 4.0],
    [50, 448, -26, 3.2, 2.6], [66, 454, -42, 1.8, 1.5], [78, 458, -54, 0.9, 0.8], [86, 454, -62, 0.3, 0.3],
  ], HEAD_MID);
  // 3. Mid-left undulating smoke ribbon curving smoothly out and upward at its tip
  wisp([
    [14, 398, 26, 9.5, 8], [28, 412, 12, 8, 6.6], [46, 424, -6, 6.2, 5.0], [64, 422, -24, 4.2, 3.4],
    [80, 430, -40, 2.4, 2.0], [92, 436, -52, 1.0, 0.9], [98, 434, -58, 0.3, 0.3],
  ], HEAD_WISP);
  // 4. Lower undulating cheek wisp curling gently upward
  wisp([
    [18, 382, 28, 8.5, 7], [34, 394, 14, 6.8, 5.5], [50, 404, -4, 4.8, 3.8], [64, 402, -18, 2.8, 2.2],
    [76, 408, -32, 1.2, 1.0], [82, 406, -38, 0.3, 0.3],
  ], HEAD_MID);
  // 5. Right-brow rising S-curl sweeping up and over the crown
  wisp([
    [-18, 396, 38, 9, 7.5], [-26, 418, 28, 7.2, 6.0], [-18, 436, 14, 5.4, 4.4], [-2, 446, -2, 3.8, 3.0],
    [16, 448, -16, 2.2, 1.8], [32, 454, -30, 1.0, 0.8], [42, 452, -38, 0.3, 0.3],
  ], HEAD_WISP);
  // 6. Slender right-temple curling flame lick
  wisp([
    [-26, 384, 40, 7, 6], [-34, 404, 34, 5.6, 4.6], [-30, 424, 22, 3.8, 3.2],
    [-20, 438, 10, 2.0, 1.6], [-8, 446, -2, 0.8, 0.7], [0, 444, -8, 0.25, 0.25],
  ], HEAD_MID);
  // 7. Dorsal smoke tail sweeping straight back (matches side.jpg's back plume!)
  wisp([
    [2, 394, 16, 10, 8.5], [12, 408, -6, 8.5, 7], [24, 422, -28, 6.4, 5.2], [38, 426, -46, 4.0, 3.2],
    [52, 434, -62, 1.8, 1.5], [60, 438, -72, 0.35, 0.35],
  ], HEAD_CORE);
  // 8. Fine sinuous fork curling off the main plume
  wisp([
    [26, 430, 6, 5.5, 4.5], [44, 436, -12, 4.0, 3.4], [62, 434, -28, 2.6, 2.2],
    [76, 442, -44, 1.2, 1.0], [88, 446, -54, 0.3, 0.3],
  ], HEAD_WISP);
  // 9. High crown eddy tendril
  wisp([
    [-4, 422, 22, 6.5, 5.5], [10, 440, 6, 5.0, 4.2], [28, 452, -12, 3.4, 2.8],
    [48, 458, -30, 1.8, 1.4], [64, 456, -44, 0.3, 0.3],
  ], HEAD_MID);
}

// ---------- Skeletal Five-Clawed Hands ----------

function clawFinger(mesh: PaintMesh, p0: Three, p1: Three, p2: Three, tip: Three, thick: number, way: 1 | -1, seed: number): void {
  const roll = random(seed);
  const id = mesh.freshId();
  const pts: readonly Three[] = [
    [p0[0] * way, p0[1], p0[2]],
    [p1[0] * way, p1[1], p1[2]],
    [p2[0] * way, p2[1], p2[2]],
    [tip[0] * way, tip[1], tip[2]],
  ];
  const radii: readonly [number, number, number, number] = [thick, thick * 0.72, thick * 0.44, 0.65];
  for (let s = 0; s < 3; s++) {
    const [a, b] = [pts[s]!, pts[s + 1]!];
    const dir = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (dir.length() < 0.8) continue;
    dir.normalize();
    const ref = Math.abs(dir.z) < 0.8 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
    const u = new Vector3().crossVectors(dir, ref).normalize();
    const v = new Vector3().crossVectors(dir, u).normalize();
    const ring = (p: Three, r: number): Vec3[] => ([
      [1, 0], [0, 1], [-1, 0], [0, -1],
    ] as const).map(([cu, cv]) => meters([
      p[0] + (u.x * cu + v.x * cv) * r,
      p[1] + (u.y * cu + v.y * cv) * r,
      p[2] + (u.z * cu + v.z * cv) * r,
    ]));
    const [lo, hi] = [ring(a, radii[s]!), ring(b, radii[s + 1]!)];
    const outer = s === 0 ? blend(BOX_CYAN, BOX_SLATE, 0.4 + roll() * 0.2) : s === 1 ? BOX_SLATE : BOX_MID;
    const inner = s === 0 ? BOX_DARK : CLAW_TIP;
    const tipC = s === 2 ? CLAW_TIP : BOX_MID;
    const look = { id, glow: s === 0 ? SHINE_CYAN * 0.75 : SHINE_DARK };
    for (let i = 0; i < 4; i++) {
      const ni = (i + 1) % 4;
      const c0 = i === 0 || i === 3 ? outer : inner;
      const c1 = i === 0 || i === 3 ? tipC : CLAW_TIP;
      shaded(mesh, lo[i]!, lo[ni]!, hi[ni]!, [c0, c0, c1], look);
      shaded(mesh, lo[i]!, hi[ni]!, hi[i]!, [c0, c1, c1], look);
    }
  }
}

function buildFingers(mesh: PaintMesh, way: 1 | -1, seed: number): void {
  const specs: readonly { p0: Three; p1: Three; p2: Three; tip: Three; thick: number }[] = [
    { p0: [124, 124, 14], p1: [122, 106, 18], p2: [118, 90, 16], tip: [112, 76, 10], thick: 4.0 },
    { p0: [131, 122, 12], p1: [132, 104, 16], p2: [128, 86, 14], tip: [120, 72, 8], thick: 4.3 },
    { p0: [138, 122, 8], p1: [142, 106, 11], p2: [138, 90, 8], tip: [130, 76, 2], thick: 3.9 },
    { p0: [143, 126, 3], p1: [148, 112, 5], p2: [146, 98, 2], tip: [138, 86, -4], thick: 3.4 },
  ];
  specs.forEach((f, i) => clawFinger(mesh, f.p0, f.p1, f.p2, f.tip, f.thick, way, seed + i * 11));
}

function buildThumb(mesh: PaintMesh, way: 1 | -1, seed: number): void {
  clawFinger(mesh, [126, 140, 14], [116, 134, 18], [110, 120, 18], [112, 104, 14], 4.4, way, seed);
}

// ---------- Curled Prescription Paper Slips ----------

function paperSlip(mesh: PaintMesh, at: Three, turn: Three, len: number, wide: number, curl: number): void {
  const place = placing(at, turn);
  const id = mesh.freshId();
  const look = { id, glow: SHINE_CYAN * 1.1 };
  const steps = 5;
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps;
    const x = (k - 0.15) * len;
    const y = Math.sin(k * Math.PI * 1.25) * curl + k * k * curl * 0.45;
    const z = Math.cos(k * Math.PI * 0.95) * curl * 0.4;
    const hw = wide * 0.5 * (1 - 0.12 * k);
    return [place([x, y, z - hw]), place([x, y, z + hw])] as const;
  });
  for (let i = 0; i < steps; i++) {
    const [[a0, a1], [b0, b1]] = [rows[i]!, rows[i + 1]!];
    const front = scale(PAPER_SLIP, 0.9 + i * 0.04);
    const back = scale(BOX_SLATE, 0.85);
    shaded(mesh, a0, b0, b1, [front, front, front], look);
    shaded(mesh, a0, b1, a1, [front, front, front], look);
    shaded(mesh, a1, b1, b0, [back, back, back], look);
    shaded(mesh, a1, b0, a0, [back, back, back], look);
  }
}

/** 10 clearly readable curled prescription receipt strips peeling off thighs, shins, feet, and shoulders. */
const SLIPS: readonly { bone: string; at: Three; turn: Three; len: number; wide: number; curl: number }[] = [
  { bone: "b-thighR", at: [-68, 186, 24], turn: [20, -34, -64], len: 38, wide: 11, curl: 11 },
  { bone: "b-thighR", at: [-26, 146, 22], turn: [24, 26, -78], len: 46, wide: 11, curl: 13 },
  { bone: "b-shinR", at: [-88, 108, 26], turn: [16, -28, -58], len: 40, wide: 11, curl: 11 },
  { bone: "b-shinR", at: [-54, 76, 30], turn: [-14, 34, -48], len: 38, wide: 11, curl: 10 },
  { bone: "b-footR", at: [-146, 60, 18], turn: [12, -18, 22], len: 44, wide: 13, curl: 13 },
  { bone: "b-footL", at: [108, 82, 24], turn: [-16, 22, -26], len: 40, wide: 11, curl: 11 },
  { bone: "b-footL", at: [72, 16, 36], turn: [8, 14, 10], len: 40, wide: 11, curl: 10 },
  { bone: "b-thighL", at: [64, 168, -22], turn: [-18, 24, -52], len: 38, wide: 10, curl: 10 },
  { bone: "b-shinL", at: [84, 96, -24], turn: [14, -22, 46], len: 36, wide: 10, curl: 10 },
  { bone: "b-padR", at: [-76, 330, -24], turn: [-22, 18, -36], len: 36, wide: 10, curl: 10 },
];

// ---------- Sheets, Wells, Lids, Embers, Label, Cracks, Bottle ----------

function sheet(mesh: PaintMesh, corners: readonly [Three, Three, Three, Three], thick: number, outer: Rgb, inner: Rgb, place: Place = (p) => meters(p as Three)): void {
  const look = { id: mesh.freshId(), glow: SHINE_DARK * 1.1 };
  const [a, b, c, d] = corners.map(place) as [Vec3, Vec3, Vec3, Vec3];
  const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]));
  const back = (p: Vec3): Vec3 => [p[0] - n[0] * thick * CM, p[1] - n[1] * thick * CM, p[2] - n[2] * thick * CM];
  const [e, f, g, h] = [back(a), back(b), back(c), back(d)];
  const [dim, dark] = [scale(outer, 0.84), scale(inner, 0.8)];
  shaded(mesh, a, b, c, [outer, outer, dim], look);
  shaded(mesh, a, c, d, [outer, dim, dim], look);
  shaded(mesh, f, e, h, [inner, inner, dark], look);
  shaded(mesh, f, h, g, [inner, dark, dark], look);
  for (const [p, q, r, t] of [[b, a, e, f], [c, b, f, g], [d, c, g, h], [a, d, h, e]] as const) mesh.quad(p, q, r, t, { color: dim, ...look });
}

function well(shell: PaintMesh, fire: PaintMesh, { at, size }: BoxOf, side: 1 | -1): void {
  const place = placing(at, [10, 0, -18 * side]);
  const [w, d, top] = [size[0] / 2 - 4, size[2] / 2 - 6, size[1] / 2 - 6];
  const [iw, id_, deep] = [w - 4, d - 4, 18];
  const floor = fire.freshId();
  const [hot, cool] = [EMBER_HOT, scale(EMBER, 0.55)];
  const heart = place([0, top - deep + 4, 0]);
  const inner = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([a, b]) => [a * iw, b * id_] as const);
  inner.forEach(([x, z], i) => {
    const [nx, nz] = inner[(i + 1) % 4]!;
    shaded(fire, place([x, top - deep, z]), place([nx, top - deep, nz]), heart, [cool, cool, hot], { id: floor });
  });
  void shell;
}

function lid(mesh: PaintMesh, box: BoxOf, way: 1 | -1, side: 1 | -1): void {
  const { size } = box;
  const [w, y, z] = [size[0] / 2 - 5, size[1] / 2 - 5, size[2] / 2 - 10];
  const reach = way > 0 ? 1 : -0.6;
  const [near, far] = [way * z, -reach];
  const corners: readonly [Three, Three, Three, Three] = way > 0
    ? [[-w, y, near], [w, y, near], [w - 1, y + 1.2, far], [-w + 2, y + 0.5, far]]
    : [[w, y, near], [-w, y, near], [-w + 1, y, -far], [w - 1, y, -far]];
  sheet(mesh, corners, 1.3, BOX_MID, BOX_ABYSS, placing(box.at, [10, 0, -18 * side]));
}

function ember(mesh: PaintMesh, from: Three, to: Three, [wide, deep]: readonly [number, number], color: Rgb): void {
  const id = mesh.freshId();
  const ring = ([x, y, z]: Three): Vec3[] => [
    meters([x - wide / 2, y, z + deep / 2]), meters([x + wide / 2, y, z + deep / 2]),
    meters([x + wide / 2, y, z - deep / 2]), meters([x - wide / 2, y, z - deep / 2]),
  ];
  const [low, high] = from[1] < to[1] ? [ring(from), ring(to)] : [ring(to), ring(from)];
  const roll = random(Math.round(Math.abs(from[0] * 7 + from[1] * 13 + wide)) + 1);
  const side = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, light: number): void => {
    const [u, v] = [0.5 + (roll() - 0.5) * 0.25, 0.5 + (roll() - 0.5) * 0.25];
    const heart = [0, 1, 2].map((i) => (a[i]! * (1 - u) + b[i]! * u) * (1 - v) + (d[i]! * (1 - u) + c[i]! * u) * v) as unknown as Vec3;
    const hot = blend(scale(color, light), EMBER_HOT, 0.35);
    const edge = [a, b, c, d];
    const dark = edge.map(() => scale(color, light * (0.38 + roll() * 0.2)));
    edge.forEach((p, i) => shaded(mesh, p, edge[(i + 1) % 4]!, heart, [dark[i]!, dark[(i + 1) % 4]!, hot], { id }));
  };
  for (let i = 0; i < 4; i++) side(low[i]!, low[(i + 1) % 4]!, high[(i + 1) % 4]!, high[i]!, i % 2 ? 0.72 : 0.95);
  side(high[0]!, high[1]!, high[2]!, high[3]!, 0.95);
  side(low[3]!, low[2]!, low[1]!, low[0]!, 0.65);
}

type Letters = readonly (readonly (readonly [number, number])[])[];
/** Aged weathered parchment prescription note, offset clear of the bottle cap. */
function label(paper: PaintMesh, { written, sheet: sheetGlow = 0.42, ink = hex("#2e263b") }: { written?: Letters; sheet?: number; ink?: Rgb } = {}): void {
  const roll = random(77);
  const [cols, rows, id] = [4, 4, paper.freshId()];
  const { x0, x1, y0, y1 } = PAPER;
  const nodes = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => {
    const [u, v] = [i / cols, j / rows];
    const rim = i === 0 || i === cols || j === 0 || j === rows;
    const [x, y] = [x0 + (x1 - x0) * u + (roll() - 0.5) * (rim ? 1.4 : 2.0), y0 + (y1 - y0) * v + (roll() - 0.5) * (rim ? 1.4 : 2.0)];
    return onFace([x, y], 1.0 + (rim ? roll() * 0.5 : 0.4 + roll() * 0.9));
  }));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const [a, b, c, d] = [nodes[j]![i]!, nodes[j]![i + 1]!, nodes[j + 1]![i + 1]!, nodes[j + 1]![i]!];
    const tone = (): Rgb => scale(LABEL_SHEET, 0.85 + roll() * 0.16);
    const look = { id, glow: sheetGlow };
    const [one, two] = [tone(), tone()];
    if (i === 0 && j === rows - 1) {
      const fold = onFace([x0 + 6.5, y1 - 7.5], 4);
      const grey = hex("#7d715c");
      shaded(paper, a, b, c, [one, one, one], look);
      shaded(paper, a, fold, c, [grey, scale(grey, 0.8), grey], look);
      continue;
    }
    shaded(paper, a, b, c, [one, one, one], look);
    shaded(paper, a, c, d, [two, two, two], look);
  }
  const flat = (points: readonly (readonly [number, number])[], up: number, color: Rgb, own: number): void => {
    const at = points.map((p) => onFace(p, up));
    for (let i = 1; i < at.length - 1; i++) shaded(paper, at[0]!, at[i]!, at[i + 1]!, [color, color, color], { id: own, glow: sheetGlow * 0.85 });
  };
  flat([[x0 + 2.0, y0 - 2.0], [x1 + 1.8, y0 - 2.0], [x1 + 1.8, y1 - 2.4], [x0 + 2.0, y1 - 2.4]], 0.25, LABEL_SHADOW, paper.freshId());
  const inkId = paper.freshId();
  const lines: readonly (readonly (readonly [number, number])[])[] = [
    [[-9.5, 4.2], [8.5, 4.2], [8.5, 6.0], [-9.5, 6.0]],
    [[-8.5, -1.0], [9.5, -1.0], [9.5, 0.8], [-8.5, 0.8]],
    [[-7.5, -6.2], [5.5, -6.2], [5.5, -4.5], [-7.5, -4.5]],
  ];
  for (const points of written ?? lines) flat(points, 2.5, ink, inkId);
}

const MARIAN: readonly { x: number; leans: number; lines: readonly (readonly (readonly [number, number])[])[] }[] = (() => {
  const a = [[[0.6, 5.6], [2.2, 7.2], [6.4, 7.2], [8, 5.6], [8, 0]], [[8, 4.2], [2, 4.2], [0, 2.8], [0, 1.4], [1.6, 0], [5.4, 0], [8, 1.6]]] as const;
  return [
    { x: -37, leans: 0.06, lines: [[[0, 0], [0, 13], [6, 4.5], [12, 13], [12, 0]]] },
    { x: -20.8, leans: -0.09, lines: a },
    { x: -7.6, leans: 0.05, lines: [[[0, 0], [0, 7.2]], [[0, 4.4], [2, 6.8], [4, 7.2]]] },
    { x: 4, leans: -0.03, lines: [[[0, 0], [0, 7.2]], [[0, 10.2], [0, 12]]] },
    { x: 10.4, leans: 0.07, lines: a },
    { x: 24.6, leans: -0.09, lines: [[[0, 0], [0, 7.2]], [[0, 4.8], [2.4, 7.2], [6, 7.2], [8, 5.2], [8, 0]]] },
  ];
})();
export function misread(): PaintMesh {
  const [mesh, low, high, thick] = [new PaintMesh(), -5.0, 0.8, 0.68];
  const written = MARIAN.flatMap(({ x, leans, lines }) => lines.flatMap((line) => line.slice(1).map((to, i) => {
    const [[ax, ay], [bx, by]] = [line[i]!, to].map(([u, v]) => [(x + u * 1.1 + v * leans * 2) * 0.34, low + v * high + (u - 4) * leans * 0.34] as const) as [readonly [number, number], readonly [number, number]];
    const long = Math.hypot(bx - ax, by - ay);
    const [ux, uy] = [((bx - ax) / long) * thick, ((by - ay) / long) * thick];
    return [[ax - ux * 0.8 + uy, ay - uy * 0.8 - ux], [bx + ux * 0.8 + uy, by + uy * 0.8 - ux], [bx + ux * 0.8 - uy, by + uy * 0.8 + ux], [ax - ux * 0.8 - uy, ay - uy * 0.8 + ux]] as const;
  })));
  label(mesh, { written, sheet: 1.25, ink: hex("#1c1430") });
  return mesh;
}

function scratch(mesh: PaintMesh, i: number): void {
  const roll = random(170 + i);
  const id = mesh.freshId();
  for (const { from, to, thick } of SCRATCHES[i]!) {
    const n = 6;
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(dx, dy);
    const [ox, oy] = [-dy / long, dx / long];
    const edge = Array.from({ length: n + 1 }, (_, j) => {
      const k = j / n;
      const half = thick * (0.2 + 0.8 * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.06)) ** 0.5) * (0.78 + roll() * 0.4);
      const bow = 1.1 * Math.sin(Math.PI * k) * (i - 1) * 0.5;
      const [x, y] = [from[0] + dx * k + ox * bow, from[1] + dy * k + oy * bow];
      return [onFace([x + ox * half, y + oy * half], 3.2 + i * 0.3), onFace([x - ox * half, y - oy * half], 3.2 + i * 0.3)] as const;
    });
    for (let j = 0; j < n; j++) {
      const color = scale(RED, 0.84 + roll() * 0.24);
      const [a, b, c, d] = [edge[j]![1], edge[j + 1]![1], edge[j + 1]![0], edge[j]![0]];
      shaded(mesh, a, b, c, [color, color, color], { id, glow: 0.48 });
      shaded(mesh, a, c, d, [color, color, color], { id, glow: 0.48 });
    }
  }
}

/** Subtle scarred phase-damage fissures (dark obsidian splits with deep burnt-crimson glow only when phases break). */
function crack(card: PaintMesh, fire: PaintMesh, { box, side, seed }: (typeof CRACKS)[number]): void {
  const { at, size, turn } = BOXES[box]!;
  const [place, roll] = [placing(at, turn), random(seed)];
  const [w, h, front] = [size[0] / 2, size[1] / 2, size[2] / 2];
  const [id, lipId] = [fire.freshId(), card.freshId()];
  const small = Math.min(1, h / 38);
  const run = (from: readonly [number, number], to: readonly [number, number], thick: number, steps: number): void => {
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const k = i / steps;
      const [x, y] = [from[0] + (to[0] - from[0]) * k + (i > 0 && i < steps ? (i % 2 ? 1 : -1) * (1.2 + roll() * 1.4) : 0), from[1] + (to[1] - from[1]) * k];
      const half = thick * (1 - k * 0.85) * (0.75 + roll() * 0.45);
      return [x - half, x + half, y] as const;
    });
    for (let i = 0; i < steps; i++) {
      const [[a0, a1, ay], [b0, b1, by]] = [rows[i]!, rows[i + 1]!];
      const quad = (mesh: PaintMesh, x0: number, x1: number, x2: number, x3: number, up0: number, up1: number, colors: readonly [Rgb, Rgb], own: number, glow?: number): void => {
        const [a, b, c, d] = [place([x0, by, front + up0]), place([x1, by, front + up1]), place([x2, ay, front + up1]), place([x3, ay, front + up0])];
        const look = { id: own, ...(glow !== undefined && { glow }) };
        shaded(mesh, a, b, c, [colors[0], colors[1], colors[1]], look);
        shaded(mesh, a, c, d, [colors[0], colors[1], colors[0]], look);
      };
      quad(fire, b0, b1, a1, a0, 0.7, 0.7, [EMBER, EMBER_HOT], id);
      quad(card, b0 - 1.4, b0, a0, a0 - 1.4, 0.6, 1.6, [BOX_DARK, INSIDE], lipId, SHINE_DARK);
      quad(card, b1, b1 + 1.2, a1 + 1.2, a1, 1.2, 0.6, [INSIDE, BOX_DARK], lipId, SHINE_DARK);
    }
  };
  const x = side * w * (0.14 + roll() * 0.2);
  run([x, h * 0.72], [x - side * w * 0.3, -h * 0.35], 1.7 * Math.max(0.55, small), 4);
}

/** Eerie small glowing amber medicine bottle (~34 cm tall x 15 cm diameter) floating deep inside the pitch-black cavity. */
function bottle(glass: PaintMesh, cap: PaintMesh): void {
  const { x, low, z } = BOTTLE;
  const id = glass.freshId();
  const sides = 10;
  const profile: readonly (readonly [number, number, number])[] = [
    [6.0, 0, 0.62], [7.4, 2.0, 0.85], [7.6, 9, 1.08], [7.6, 16, 1.22], [7.4, 22, 1.02], [5.8, 26, 0.76], [4.2, 28.5, 0.56],
  ];
  const at = (i: number, r: number, h: number): Vec3 => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    return meters([x + Math.sin(a) * r, low + h, z + Math.cos(a) * r]);
  };
  const tint = (i: number, share: number): Rgb => {
    const face = Math.max(0, Math.cos(((i + 0.5) / sides) * Math.PI * 2));
    return scale(blend(GLASS, AMBER, Math.min(1, face ** 2.1 * share)), 0.5 + 0.72 * share * (0.35 + 0.65 * face));
  };
  for (let k = 0; k < profile.length - 1; k++) {
    const [[r0, h0, s0], [r1, h1, s1]] = [profile[k]!, profile[k + 1]!];
    for (let i = 0; i < sides; i++) {
      const [a, b, c, d] = [at(i, r0, h0), at(i + 1, r0, h0), at(i + 1, r1, h1), at(i, r1, h1)];
      const colors = [tint(i, s0), tint(i + 1, s0), tint(i + 1, s1), tint(i, s1)] as const;
      shaded(glass, a, b, c, [colors[0], colors[1], colors[2]], { id });
      shaded(glass, a, c, d, [colors[0], colors[2], colors[3]], { id });
    }
  }
  const shine = { color: hex("#fff2cf"), id: glass.freshId() };
  glass.quad(meters([-4.2, low + 5, z + 6.9]), meters([-2.7, low + 5, z + 7.4]), meters([-2.7, low + 19, z + 7.2]), meters([-4.2, low + 19, z + 6.7]), shine);
  const ring: readonly (readonly [number, number])[] = [[4.2, 28], [5.6, 28.5], [5.6, 33.5], [4.8, 34.5], [0, 35]];
  const capId = cap.freshId();
  for (let k = 0; k < ring.length - 1; k++) for (let i = 0; i < sides; i++) {
    const [[r0, h0], [r1, h1]] = [ring[k]!, ring[k + 1]!];
    const color = scale(CAP, (i % 2 ? 0.86 : 1) * (k === 3 ? 1.1 : 0.95));
    shaded(cap, at(i, r0, h0), at(i + 1, r0, h0), at(i + 1, r1, h1), [color, color, color], { id: capId });
    if (r1 > 0) shaded(cap, at(i, r0, h0), at(i + 1, r1, h1), at(i, r1, h1), [color, color, color], { id: capId });
  }
}

/** Deep pitch-black ragged ribcage void framing the recessed glowing amber bottle. */
function opened(shell: PaintMesh, glow: PaintMesh): void {
  const { at, size, deep } = CARTON;
  const [w, h, d] = [size[0] / 2, size[1] / 2, size[2] / 2];
  medBox(shell, at, size, undefined, "abyss", 5, { skip: "front" });
  const [z1, z0] = [at[2] + d, at[2] + d - deep];
  const [x, low, high] = [w - 2.0, at[1] - h + 2.0, at[1] + h - 2.0];
  const id = shell.freshId();
  const corner = (sx: number, y: number, z: number): Vec3 => meters([sx * x, y, z]);
  const [dark, lit] = [HEAD_VOID, INSIDE];
  const inside = (points: readonly [Vec3, Vec3, Vec3, Vec3], colors: readonly [Rgb, Rgb, Rgb, Rgb]): void => {
    shaded(shell, points[0], points[1], points[2], [colors[0], colors[1], colors[2]], { id, glow: 0.04 });
    shaded(shell, points[0], points[2], points[3], [colors[0], colors[2], colors[3]], { id, glow: 0.04 });
  };
  inside([corner(-1, low, z0), corner(1, low, z0), corner(1, high, z0), corner(-1, high, z0)], [lit, lit, dark, dark]);
  inside([corner(-1, low, z1), corner(-1, low, z0), corner(-1, high, z0), corner(-1, high, z1)], [lit, lit, dark, dark]);
  inside([corner(1, low, z0), corner(1, low, z1), corner(1, high, z1), corner(1, high, z0)], [lit, lit, dark, dark]);
  inside([corner(-1, high, z0), corner(1, high, z0), corner(1, high, z1), corner(-1, high, z1)], [dark, dark, dark, dark]);
  const floor = hex("#c76b22");
  const floorId = glow.freshId();
  shaded(glow, corner(-1, low, z1), corner(1, low, z1), corner(1, low, z0), [scale(floor, 0.35), scale(floor, 0.35), scale(floor, 0.12)], { id: floorId });
  shaded(glow, corner(-1, low, z1), corner(1, low, z0), corner(-1, low, z0), [scale(floor, 0.35), scale(floor, 0.12), scale(floor, 0.12)], { id: floorId });
  // Jagged torn dark rim boxes creating an organic broken hollow silhouette around the cavity.
  medBox(shell, [-19, at[1] + 25, z1 - 1], [18, 16, 16], [14, 18, -28], "abyss", 511);
  medBox(shell, [19, at[1] + 27, z1 - 1], [18, 16, 16], [10, -16, 24], "dark", 512);
  medBox(shell, [-18, at[1] - 26, z1 - 1], [18, 16, 16], [-12, -20, 26], "dark", 513);
  medBox(shell, [18, at[1] - 26, z1 - 1], [18, 16, 16], [-10, 16, -26], "abyss", 514);
  medBox(shell, [0, at[1] - 31, z1 - 1], [18, 14, 16], [16, 8, -14], "abyss", 515);
}

function flap(mesh: PaintMesh, name: (typeof FLAPS)[number]): void {
  const [x, y, z] = HINGES[name];
  const { flap: thick } = CARTON;
  if (name === "top") sheet(mesh, [[-18, y, z], [18, y, z], [15, y + 7, z + 9], [-14, y + 8, z + 8]], thick, BOX_DARK, BOX_ABYSS);
  else if (name === "bottom") sheet(mesh, [[-15, y - 9, z + 8], [15, y - 8, z + 9], [18, y, z], [-18, y, z]], thick, BOX_DARK, BOX_ABYSS);
  else {
    const way = name === "L" ? 1 : -1;
    const [near, far]: [Three, Three] = [[x, y - 22, z], [x + way * 7, y - 20, z + 10]];
    const [nearUp, farUp]: [Three, Three] = [[x, y + 22, z], [x + way * 8, y + 19, z + 11]];
    if (way > 0) sheet(mesh, [near, far, farUp, nearUp], thick, BOX_DARK, BOX_ABYSS);
    else sheet(mesh, [far, near, nearUp, farUp], thick, BOX_DARK, BOX_ABYSS);
  }
}

function straps(mesh: PaintMesh, at: Three, [w, h, d]: Three, turn?: Three): void {
  const place = placing(at, turn);
  const id = mesh.freshId();
  const block = (x: number, y: number, z: number): void => {
    const corner = (i: number, side: number): Vec3 => place([[-x, x, x, -x][i % 4]!, side * y, [z, z, -z, -z][i % 4]!]);
    const look = { color: EMBER_HOT, id, glow: 0.95 };
    for (let i = 0; i < 4; i++) mesh.quad(corner(i, -1), corner(i + 1, -1), corner(i + 1, 1), corner(i, 1), look);
    mesh.quad(corner(0, 1), corner(1, 1), corner(2, 1), corner(3, 1), look);
    mesh.quad(corner(3, -1), corner(2, -1), corner(1, -1), corner(0, -1), look);
  };
  block(2.0, h / 2 + 0.9, d / 2 + 0.9);
  block(w / 2 + 0.9, 2.0, d / 2 + 0.9);
}

export function looseBox(size: Three, seed: number, _marks = "tape", warm = "tblr", strapped = false): PaintMesh {
  const mesh = new PaintMesh();
  const tone: Tone = seed % 3 === 0 ? "cyan" : seed % 2 === 0 ? "slate" : "mid";
  medBox(mesh, [0, 0, 0], size, undefined, tone, seed, { rim: true, print: true, warm });
  if (strapped) straps(mesh, [0, 0, 0], size);
  return mesh;
}

export function wrongnameParts(): Part[] {
  const parts: Part[] = [];
  const part = (bone: string, lit?: Part["lit"]): PaintMesh => {
    const mesh = new PaintMesh();
    parts.push({ bone, ...(lit && { lit }), mesh });
    return mesh;
  };
  Object.entries(BOXES).forEach(([name, box], i) => {
    const mesh = part(`b-${name}`);
    if (name === "head") {
      voidHead(mesh);
      return;
    }
    const isFoot = name.startsWith("foot");
    const isShin = name.startsWith("shin");
    // Ground-shadow darkening on bottom 70 cm of legs/feet so they anchor like dark tumbled shadow-rubble.
    const shadow = isFoot ? 0.74 : isShin ? 0.86 : 1;
    cluster(mesh, box, 11 + i * 37, isFoot, shadow);
    const opens = LIDS.filter((one) => one.box === name);
    if (opens.length) {
      const side: 1 | -1 = name.endsWith("L") ? 1 : -1;
      well(mesh, part(`b-${name}`, "threat"), box, side);
      for (const { name: own, way } of opens) lid(part(own), box, way, side);
    }
  });
  for (const s of SLIPS) paperSlip(part(s.bone), s.at, s.turn, s.len, s.wide, s.curl);

  label(part("label"));
  SCRATCHES.forEach((_, i) => scratch(part(`scratch${i}`), i));
  for (const one of CRACKS) crack(part(one.bone), part(one.bone, "threat"), one);
  straps(part("straps"), BOXES.hunchL!.at, BOXES.hunchL!.size, BOXES.hunchL!.turn);

  for (const [i, [side, way]] of SIDES.entries()) {
    buildFingers(part(`b-fingers${side}`), way, 400 + i * 50);
    buildThumb(part(`b-thumb${side}`), way, 430 + i * 50);
    const spare = part(`spare${side}`);
    const tiny: Three = [SPARE[0] * 0.36, SPARE[1] * 0.36, SPARE[2] * 0.36];
    medBox(spare, [way * 134, 132, 8], tiny, undefined, "slate", 460 + i, { rim: true, print: true });
    straps(spare, [way * 134, 132, 8], tiny);
  }
  FANS.forEach(({ name, at, size }, k) => SIDES.forEach(([side, way]) => FOLDS.forEach((_, i) => {
    medBox(part(`c-${name}${side}${i}`), [at[0] * way, at[1], at[2]], size, undefined, "abyss", 500 + k * 9 + i + way);
  })));
  opened(part("b-carton"), part("b-carton", "weak"));
  const glass = part("bottle", "weak");
  bottle(glass, part("bottle"));
  for (const name of FLAPS) flap(part(`flap-${name}`), name);
  for (const [name, list] of Object.entries(EMBERS)) for (const { from, to, wide } of list) ember(part(`e-${name}`, "threat"), from, to, wide, EMBER);
  for (const [name, list] of Object.entries(LIMB_EMBERS)) for (const { from, to, wide } of list) for (const [side, way] of SIDES) {
    ember(part(`e-${name}${side}`, "threat"), [from[0] * way, from[1], from[2]], [to[0] * way, to[1], to[2]], wide, EMBER);
  }
  return parts;
}
