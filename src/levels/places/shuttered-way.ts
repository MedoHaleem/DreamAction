import type { Spot } from "../world";
import { ATTIC } from "./shuttered-attic";
import { CISTERN, GRATE, RAMP, Y } from "./shuttered-base";
import { PIT, POOL_FLOOR } from "./shuttered-bath";
import { LANDING } from "./shuttered-corridor";
import { KEYS } from "./shuttered-keys";
import { ENGINE_Y } from "./shuttered-lung";

/** The way through, corner by corner, and what lies at which metre of it. */

const path: Spot[] = [];
const marks: Record<string, number> = {};
let s = 0;
const go = (y: number, ...spots: readonly (readonly [number, number])[]): void => {
  for (const [x, z] of spots) {
    const last = path.at(-1);
    if (last) s += Math.hypot(x - last.x, y - last.y, z - last.z);
    path.push({ x, y, z });
  }
};
const mark = (name: string): void => void (marks[name] = Math.round(s * 10) / 10);

// ---------- Night 1: the house has one corridor more than it has ----------
// The Bricked Vestibule and the top gallery
go(Y.top, [5, -24], [5, -4], [25, -4]);
mark("parlour");
go(Y.top, [25, 16], [20, 16]);
mark("rail");
go(Y.top, [0, 18.5]);
mark("knock");
go(Y.top, [-14, 15], [-38, 15]);
mark("cloak");
go(Y.top, [-38, 5]);
mark("coatsend");
go(Y.top, [-20, 5], [-20, 21.8]);
mark("rope");
// The Same Corridor
go(Y.top, [-42, 22], [-49, 22]);
mark("seven");
go(LANDING.second, [-66, 22], [-68, 22], [-68, 24]);
mark("second");
go(LANDING.third, [-68, 39]);
mark("eighth");
go(LANDING.third, [-68, 45], [-62, 45]);
mark("third");
go(LANDING.fourth, [-52, 45], [-46, 45]);
mark("phone");
go(LANDING.fourth, [-46, 39]);
mark("fourth");
go(LANDING.last, [-46, 25], [-46, 22]);
// Under the roof
mark("loft");
go(ATTIC, [-39, 22], [-39, 8], [-29, 8], [-29, 21], [-21, 21], [-21, 11], [-17, 11]);
mark("beams");
go(ATTIC, [15, 11]);
mark("winding");
go(ATTIC, [27, 11], [27, -2], [22, -8.5]);
mark("doll");
go(ATTIC, [22, -18], [-7, -18]);
mark("backstair");
go(4, [-24, -18], [-28, -18], [-28, -14]);
go(Y.top, [-28, 2]);
// The cloister again, and down
mark("coats");
go(Y.top, [-28, 11], [-20, 21.8], [-20, RAMP.from]);
mark("ramp1");
go(Y.paper, [-20, RAMP.to]);
mark("paper");
go(Y.paper, [-20, 56]);
mark("peeling");
go(Y.paper, [-40, 56], [-40, 72]);
mark("wet");
go(Y.paper, [-20, 72], [-20, 62], [-10, 60]);
mark("screens");
go(Y.paper, [6, 60], [20, 60]);
mark("velvet");
go(Y.paper, [38, 60], [38, 72]);
mark("coat");
go(Y.paper, [30, 72], [30, 52]);
mark("banquet");
go(Y.paper, [38, 44], [28, 44], [33, 37]);
// Where the house does its washing
mark("chute");
go(Y.paper, [33, 19]);
mark("sheets");
go(Y.paper, [40, 14], [40, 0], [23, 0], [23, 12], [17, 12]);
mark("mangle");
go(Y.paper, [-8, 12], [-8, 3]);
mark("boiler");
go(Y.paper, [-8, -8], [5, -9], [5, -22], [14, -22]);
// The rooms to let, and the pantry again
mark("hats");
go(Y.paper, [30, -22], [30, -15], [36, -15]);
mark("board");
go(Y.paper, [50, -15], [50, 14]);
mark("letin");
go(Y.paper, [57.6, 20], [57.6, 23], [50, 29], [50, 31]);
mark("handles");
go(Y.paper, [50, 46], [42, 46]);
mark("table");
go(Y.paper, [36, 47], [28, 50], [20, 50], [20, RAMP.to]);
mark("ramp2");
go(Y.ward, [20, RAMP.from]);

// ---------- Night 2: it moves light and water ----------
mark("ward");
go(Y.ward, [20, 22]);
mark("glass");
go(Y.ward, [38, 22], [38, 14.6], [40, 14], [46, 14]);
mark("palm");
go(Y.ward, [50, 14], [50, 24], [57, 24], [57, 8], [63, 6]);
mark("dark");
go(Y.ward, [68, 6], [81, 6], [81, -6], [76, -8], [76, -13]);
mark("snuff");
go(KEYS, [76, -24], [76, -28], [70, -28]);
mark("keys");
go(KEYS, [62, -29], [62, -21.5], [50, -21.5], [50, -31], [42, -28]);
mark("lockstair");
go(Y.ward, [34, -28]);
mark("locks");
go(Y.ward, [28, -32], [18, -24], [12, -28]);
mark("confess");
go(Y.ward, [-10, -28], [-10, -20]);
mark("robing");
go(Y.ward, [-10, -8.5], [2, -8.5]);
mark("ears");
go(Y.ward, [31, -8.5], [31, 4]);
mark("glassback");
go(Y.ward, [31, 8], [22, 7], [18, 15]);
mark("lamps");
go(Y.ward, [4, 11]);
mark("unlatched");
go(Y.ward, [-16, 11], [-24, 11]);
mark("nursery");
go(Y.ward, [-42, 11], [-42, 22], [-28, 22]);
mark("flood");
go(Y.ward, [-33, 25]);
mark("again");
go(Y.ward, [-33, 50], [-25, 55.5]);
mark("empty");
go(Y.ward, [0, 55.5], [0, 58.5]);
mark("theatre");
go(PIT, [0, 65], [-6, 71], [-4, 79], [5, 79], [6, 73.5], [10.5, 73.5]);
go(Y.ward, [19, 73.5]);
mark("jars");
go(Y.ward, [26, 66], [34, 70], [33, 86]);
mark("tubs");
go(Y.ward, [33, 101], [26, 101], [26, 90], [18, 90], [18, 100], [9, 97]);
mark("plunge");
go(POOL_FLOOR, [4, 97], [-4, 90.6], [-11, 99], [-20, 95]);
go(Y.ward, [-25, 95]);
mark("needles");
go(Y.ward, [-46, 95]);
mark("drain");
go(Y.ward, [-54, 100], [-65, 98], [-65, 88], [-58, 83]);
mark("wrong");
go(Y.ward, [-54, 76], [-63.6, 68], [-54, 58], [-58, 45]);
mark("chart");
go(Y.ward, [-54, 38], [-61, 31], [-60, 22]);
mark("lung");
go(Y.ward, [-60, 17.5], [-68.5, 9], [-60, 0.5], [-60, -5]);
mark("boots");
go(Y.ward, [-60, -14], [-34, -14], [-34, 2]);
mark("still");
go(Y.ward, [-32.4, 14], [-27, 22.5], [-20, 23], [-20, RAMP.from]);
mark("ramp3");
go(Y.flue, [-20, RAMP.to]);

// Part 3: Broken Ash Rim, Sunken Wax Chapel, Great Flue Foundry
mark("flue");
go(Y.flue, [-20, 54.8]);
mark("ledge");
go(Y.flue, [-12, 54.8], [14, 54.8]);
mark("over");
go(Y.flue, [21, 54.8], [21, 58]);
go(Y.chapel, [21, 68]);
mark("chapel");
go(Y.chapel, [14, 79], [-14, 79], [-14, 90], [26, 90], [33, 82], [33, 68]);
go(Y.foundry, [33, 56]);
mark("foundry");
go(Y.foundry, [36, 48], [22, 42], [22, 28]);
mark("gauntlet");
go(Y.foundry, [30, 27.2], [36, 24], [36, 16]);

// ---------- Night 3: it is looking for him ----------
mark("throat");
go(Y.foundry, [36, -9]);
mark("drift");
go(Y.foundry, [36, -14.6], [33, -21], [42, -21], [47, -14.6], [48.6, -20], [51, -20]);
mark("hung");
go(Y.foundry, [60.6, -20], [75.4, -20], [75.4, -4]);
mark("breathing");
go(Y.foundry, [80, 0], [80, 3]);
go(ENGINE_Y, [80, 11.8], [78.6, 24], [80, 36.2]);
go(Y.foundry, [80, 45]);
mark("hush");
go(Y.foundry, [80, 66], [66, 66]);
mark("cinder");
go(Y.foundry, [58, 66], [54.5, 67.6], [47.6, 66], [47.6, 58], [47, 52]);
mark("coal");
// The foundry again, cold
go(Y.foundry, [38, 52], [30, 47], [23, 40], [23, 26], [21, 16]);
go(Y.linen, [21, 4]);

// Part 4: Quiet Linen Vault (Oculus bay opens north as lookout), Dry Well Courtyard & Lift
mark("linen");
go(Y.linen, [21, -4], [10.5, -4], [10.5, 5], [8, 2], [4, 2]);
go(Y.well, [-12, 2]);
mark("well");
go(Y.well, [-24, 2], [-24, -8], [-18, -8], [-18, -12.5]);
// Nobody comes without being rung for
mark("nolift");
go(Y.well, [-18, -19], [-29, -19]);
mark("frames");
go(Y.well, [-32.5, -24], [-36, -29], [-39.5, -24], [-43, -19], [-53, -21]);
mark("one");
go(Y.well, [-58, -23.6], [-58, -17], [-63, -15], [-63, -12.5]);
mark("asleep");
go(Y.well, [-62, -9], [-62, 20]);
mark("ring");
go(Y.well, [-63, 24], [-69, 27], [-69, 35], [-63, 39], [-63, 42]);
mark("madeup");
go(Y.well, [-61.9, 48], [-61.9, 57], [-63, 64.5]);
mark("bones");
go(Y.well, [-63, 68], [-70, 69], [-67.4, 80], [-58, 84], [-56, 95], [-46, 94]);
mark("heap");
go(Y.well + 2.6, [-36, 94]);
go(Y.well, [-26, 94]);
mark("three");
go(Y.well, [-16, 88], [4.6, 85], [-4, 70], [-4, 60]);
mark("bars");
go(Y.well, [10, 56], [-21, 56], [-21, 52]);
mark("bearers");
go(Y.well, [-21, 20], [-16, 15]);
mark("choir");
go(Y.well, [-4, 15], [0, 15], [0, 20]);
mark("lift");
go(Y.well, [0, 26]);
go(Y.court, [0, 26]);
mark("sunk");
go(Y.court, [0, 32.8]);
mark("cloth");
go(Y.court, [0, 35.4]);

// Part 5: Great Courtyard, Spillway Chute & Flooded Sub-Cistern
mark("yard");
go(Y.court, [0, GRATE.z0]);
go(Y.cistern, [0, CISTERN.z0]);
mark("cistern");
go(Y.cistern, [0, 64]);
mark("under");
go(Y.cistern, [0, 78]);

export const way: readonly Spot[] = path;
export const S = marks as Readonly<
  Record<
    | "rail"
    | "parlour"
    | "knock"
    | "cloak"
    | "coatsend"
    | "rope"
    | "seven"
    | "second"
    | "eighth"
    | "third"
    | "phone"
    | "fourth"
    | "loft"
    | "beams"
    | "winding"
    | "doll"
    | "backstair"
    | "coats"
    | "ramp1"
    | "wet"
    | "coat"
    | "chute"
    | "sheets"
    | "mangle"
    | "boiler"
    | "hats"
    | "board"
    | "letin"
    | "handles"
    | "table"
    | "ramp2"
    | "paper"
    | "peeling"
    | "screens"
    | "velvet"
    | "banquet"
    | "ward"
    | "palm"
    | "dark"
    | "snuff"
    | "keys"
    | "lockstair"
    | "locks"
    | "confess"
    | "robing"
    | "ears"
    | "glassback"
    | "flood"
    | "again"
    | "empty"
    | "theatre"
    | "jars"
    | "tubs"
    | "plunge"
    | "needles"
    | "drain"
    | "wrong"
    | "chart"
    | "lung"
    | "boots"
    | "still"
    | "ramp3"
    | "glass"
    | "lamps"
    | "unlatched"
    | "nursery"
    | "throat"
    | "drift"
    | "hung"
    | "breathing"
    | "hush"
    | "cinder"
    | "coal"
    | "nolift"
    | "frames"
    | "one"
    | "asleep"
    | "ring"
    | "madeup"
    | "bones"
    | "heap"
    | "three"
    | "bars"
    | "bearers"
    | "flue"
    | "ledge"
    | "over"
    | "chapel"
    | "foundry"
    | "gauntlet"
    | "linen"
    | "well"
    | "choir"
    | "lift"
    | "sunk"
    | "cloth"
    | "yard"
    | "cistern"
    | "under",
    number
  >
>;
export const LONG = s;
