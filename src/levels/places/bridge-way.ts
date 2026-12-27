import type { Spot } from "../world";
import { dockPath } from "./bridge-dock";
import { HUB } from "./bridge-plan";

/**
 * The way over the Storm Bridge, and the names of its corners: it passes over, under and beside itself, so that a place on it
 * is told by the corner before it and metres, and not by where it is.
 */

/** The lighthouse in the crook of the bridge: its axis, the winding stair and the gallery. Degrees run from +z towards +x. */
export const TOWER = { x: 46, z: 52, foot: -0.4, top: 9, wall: 4.6, stair: 6.3, out: 7.9, from: 160, to: 500, lamp: 2.4, walk: 4.6, rim: 8.6, rock: 10.5 } as const;
export const round = (degrees: number, r: number, y: number): Spot => ({ x: TOWER.x + r * Math.sin((degrees * Math.PI) / 180), y, z: TOWER.z + r * Math.cos((degrees * Math.PI) / 180) });
/** How high its stair is at so many degrees. */
export const stairAt = (degrees: number): number => TOWER.foot + ((TOWER.top - TOWER.foot) * (degrees - TOWER.from)) / (TOWER.to - TOWER.from);

const SUNK = -2.1;
const DRY = -1.3;
const DEEP = -9;
const Z = HUB.z;
type Corner = readonly [x: number, y: number, z: number, name?: string];
const of = ({ x, y, z }: Spot, name?: string): Corner => [x, y, z, name];

const corners: readonly Corner[] = [
  // The road, up to where it is torn.
  [0, 0, -8, "start"], [0, 0, 61.5], [-0.95, 0, 64.4], [-0.95, 0, 66.1], [0.6, 0, 69.2, "torn"],
  // Down to the barges, through the hole in the left railing.
  [0.9, 0, 71.3], [4.3, 0, 71.3], [6.4, -0.15, 70], [13, -0.9, 70, "coal"], [25, -0.9, 69.4], [25, -0.9, 66.3], [25, -0.9, 62, "winch"], [27.4, -0.9, 57], [27.4, -0.9, 50], [24, -0.9, 44.7], [24, -0.9, 41, "third"], [24, -0.9, 27.2],
  // The graveyard of ships, through a steamer on her side, and up on her bow.
  [24, DRY, 22, "strand"], [14.5, DRY, 13, "below"], [12.5, DRY, 2], [24, DRY, 2.3, "hull"], [37.5, DRY, 2.8], [43.5, 1, 2.8, "bow"], [50, 1, 4.9],
  // The bed of the river, from hump to hump.
  [51.5, 1, 4.9, "ladder"], [57.5, -1.75, 4.9], [58.8, -1.75, 6.6], [58.9, -2.6, 9, "bed"], [58.5, DRY, 17.5, "hump1"], [60, -2.6, 23], [57.5, DRY, 31, "hump2"], [53.4, -2.6, 37.4, "arch"], [50.4, -0.4, 42.6, "rock"],
  // Round the tower, and out onto its gallery.
  ...Array.from({ length: 11 }, (_, i) => of(round(TOWER.from + 34 * i, TOWER.stair, stairAt(TOWER.from + 34 * i)), i === 0 ? "stair" : i === 10 ? "gallery" : undefined)),
  ...[172, 205, 238, 270].map((degrees) => of(round(degrees, 6.2, TOWER.top), degrees === 270 ? "west" : undefined)),
  // The signalman's bridge, the top of the girders, and down with the one that hangs.
  [37.5, 9, 52, "wire"], [1.5, 6.9, 52], [0, 6.9, 52, "above"], [0, 6.9, 73.9, "edge"], [-0.8, 5.5, 76, "hanger"], [-0.8, 5.5, 77.2], [-0.8, 0, 77.3], [-0.8, 0, 79.3], [0.6, -0.4, 82.4, "tip"], [0.6, -0.7, 90.8], [0, 0, 94, "across"],
  [0, 0, Z, "hub"], [20.4, 0, Z, "yard"],
  // Down beside the hut, through the tram's tube, and up again on its other side.
  [20.4, 0, 120.5, "down"], [20.4, DEEP, 143, "stop"], [21.5, DEEP, 149], [26, DEEP, 150], [32, DEEP, 150, "tube"], [57, DEEP, 150, "door"], [62.5, DEEP, 142, "wheels"], [62, DEEP, 137, "panes"], [62, DEEP, 109], [59, DEEP, 106], [44, DEEP, 106, "up"],
  [22, 0, 106], [20.4, 0, 107.4, "out"], [20.4, 0, 115.2], [21.5, 0, Z, "slope"],
  // From wreck to wreck, and over the landing into the dock.
  [27, SUNK, Z, "sunk"], [31.7, DRY, Z - 1], [38.2, DRY, Z + 2], [44, DRY, Z - 1.6], [48, SUNK, Z], [51, -1, Z, "gate"], ...dockPath.map((spot, i) => of(spot, i === 0 ? "lane" : undefined)),
];
export const path: readonly Spot[] = corners.map(([x, y, z]) => ({ x, y, z }));

const metres: number[] = [0];
path.slice(1).forEach((to, i) => metres.push(metres[i]! + Math.hypot(to.x - path[i]!.x, to.y - path[i]!.y, to.z - path[i]!.z)));
const marks = new Map(corners.flatMap(([, , , name], i) => (name === undefined ? [] : [[name, metres[i]!] as const])));
/** Metres along the way of a corner that has a name, and so many more. */
export function at(name: string, more = 0): number {
  const metre = marks.get(name);
  if (metre === undefined) throw new Error(`No corner of the way is called ${name}`);
  return metre + more;
}
