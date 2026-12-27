import type { LevelName, Spot, World } from "./world";
import { WHEEL, WHEELS } from "./places/bridge-sluices";
import type { BridgeOwn } from "./places/bridge-plan";
import { DEEP } from "./places/bridge-tram";
import { KEY } from "./places/midnight-west-plan";
import { PLATE } from "./places/opera-above";
import { WINGS } from "./places/opera-plan";
import { BELL } from "./places/pharmacy-watched";
import { CARS } from "./places/train-plan";
import { CRANE } from "./places/train-line";

/**
 * What he has to do in the beats that no fall and no metre ends, but a flag: the line for the pause screen and the
 * waypoint. `objective.ts` finds the words for all others by itself, and `objective.test.ts` misses whoever is not here.
 */
export interface Task {
  does: string;
  /** Where he has to stand for it, or null when it is done wherever he is. Without it: the nearest mark he can shoot, else a nightmare of the beat, else the way on. */
  at?(w: World): Spot | null;
  /** Only marks of this kind count, where others hang about. */
  aims?: string;
  /** The way on is what counts, whoever stands in it. */
  onward?: boolean;
}
const here = (): null => null;

export const TASKS: Readonly<Record<LevelName, Readonly<Record<string, Task>>>> = {
  train: {
    platform: { does: "Run along the platform and jump onto the train", onward: true },
    quiet: { does: "Go on through the goods wagon", onward: true },
    uncoupled: { does: "Hold the front door until its three lamps are lit", at: () => ({ x: 0, y: 0, z: CARS.goods[1] - 0.8 }) },
    station: { does: "Stay clear of the station until the train is past it", at: here },
    turntable: { does: "Hold the turntable until the crane has come round", at: () => ({ x: CRANE.x, y: CRANE.y, z: CRANE.z }) },
  },
  street: {
    drawn: { does: "Walk on, and let the street paint itself", onward: true },
    paint: { does: "Shoot the hanging paint buckets, and clear the street" },
    whitewash: { does: "Shoot the lime off the wall to find the door" },
    lime: { does: "Fell the Blank with the brush, then clear the court" },
    house: { does: "Shoot the paint pails to put the house back" },
    ceiling: { does: "Shoot the last pail for a roof, and clear the house" },
    own: { does: "Wait while the paving is laid", at: here },
    sheets: { does: "Clear whoever hides behind the washing" },
    chalk: { does: "Cross the yard, and fell the chalk dogs" },
    sponge: { does: "Get past the sponge, and clear the room" },
    absent: { does: "Get to the far end of the classroom", onward: true },
    terrace: { does: "Clear the terrace" },
  },
  pharmacy: {
    "the bell over the door": { does: "Go into the shop", onward: true },
    "now serving": { does: "Shoot the three relays of the number board" },
    "under the shelves": { does: "Fell what runs under the shelves" },
    "turn the wheel": { does: "Shoot the amber hand wheel to move the stacks" },
    "the rolling stairs": { does: "Shoot the amber brakes to roll the stairs" },
    "heads below": { does: "Climb the fallen shelf to the gallery", onward: true },
    "the last one sinks": { does: "Ride the shelf down to the grille", onward: true },
    "the press": { does: "Lure two nightmares under the stamp" },
    "name, please": { does: "Ring the bell on the counter", at: () => ({ x: BELL.x, y: BELL.y - 1.2, z: BELL.z }) },
    "quiet, and cold": { does: "Find the drawer with Mariam's name", onward: true },
    "the wall of drawers": { does: "Shoot the knobs of the open drawers" },
    "cold-collapse": { does: "Go down into the cellar", onward: true },
  },
  rooftops: {
    wind: { does: "Clear the roof, and hold out against the wind" },
    drift: { does: "Leap from one drifting roof to the next", onward: true },
    "turns-over": { does: "Hold on until the house has turned over", at: here },
    scales: { does: "Shoot the sacks of ballast off the scales" },
    hook: { does: "Ride the slab down", at: here },
  },
  stairwell: {
    clocks: { does: "Shoot the amber hearts of the clocks", aims: "clock-heart" },
    gears: { does: "Step onto the great wheel, and ride it", onward: true },
    hand: { does: "Stay in the cradle until it is down", at: here },
    unhook: { does: "Shoot the three amber pins of the weight" },
    lift: { does: "Ride the lift up", at: here },
  },
  bridge: {
    "under-the-lamps": { does: "Get out from under the lamps", onward: true },
    "rides-down": { does: "Leap onto the girder, and ride it down", onward: true },
    turns: { does: "Hold out until the bridge has turned", at: here },
    sluices: {
      does: "Stand at each of the three wheels until it is open",
      at(w) {
        const { wheels } = (w as World<BridgeOwn>).own.hall;
        const left = WHEELS.filter((_, i) => wheels[i]! < WHEEL.seconds);
        const [first] = left.sort((a, b) => Math.hypot(a.x - w.hero.x, a.z - w.hero.z) - Math.hypot(b.x - w.hero.x, b.z - w.hero.z));
        return first ? { x: first.x, y: DEEP, z: first.z } : null;
      },
    },
    hammer: { does: "Let the Crab charge the jammed gate" },
    "span-collapse": { does: "Run for the water, and leap", onward: true },
  },
  midnight: {
    "b-lured": { does: "Lure nightmares under the pendulums, until both latches spring" },
    "b-jacks": { does: "Shoot the cranks to jam the three boxes", aims: "crank" },
    "b-wind": { does: "Stand on the key for four turns", at: () => ({ x: KEY.x, y: 9, z: KEY.z }) },
    "b-dominoes": { does: "Lean on the first domino", onward: true },
  },
  opera: {
    tempo: { does: "Shoot the amber knot to drop the chandelier on them", aims: "knot" },
    strings: { does: "Get past the harps to the curtain", onward: true },
    gap: { does: "Stay away from the edge until the chandelier is down", at: here },
    candelabra: { does: "Ride the barge, and change sides when a red candelabrum bows", at: here },
    locks: { does: "Shoot the chain, then each lock before it reaches you" },
    crossbeat: { does: "Hold out until the lift stops", at: here },
    countertime: { does: "Lure two drums into the way of the thunder" },
    mask: { does: "Break the three mirrors", aims: "glass" },
    unmasked: { does: "Stay on the turning floor until the waltz is over", at: here },
    pipes: { does: "Shoot the three bellows between the pipes", aims: "bellows" },
    fortissimo: { does: "Shoot down the counterweight over the back row" },
    counterweight: { does: "Step on the plate, and ride it down", at: (w) => ({ x: PLATE.x, y: w.movers.plate!.now.y, z: PLATE.z }) },
    wings: { does: "Wait under the call light until it turns gold", at: () => ({ x: WINGS.x, y: WINGS.y, z: WINGS.z }) },
    "curtain-drop": { does: "Hold on while the stage goes down", at: here },
  },
  shuttered: {
    counterweight: { does: "Cut the three ropes while the house holds its breath" },
    "sliding-screens": { does: "Break the three weights behind the screens" },
    "boiler-cocks": { does: "Shoot open the four steam cocks" },
    "still-key": { does: "Shoot down the one key that hangs still" },
    "great-drain": { does: "Shoot the three wheels of the drain" },
    "great-flues": { does: "Shoot the flue wheels, and let the draught take them" },
    "iron-lung": { does: "Shoot the four amber bolts as the lung breathes out" },
    "first-night-bell": { does: "Hit the bell three times within one breath" },
    "nursery-of-doors": { does: "Ring the bell between the three Doorways" },
    "third-night-bell": { does: "Keep clear of the bell, and lead them into it" },
    "shaft-descent": { does: "Hold the platform until the lift is down", at: here },
    "mourning-threshold": { does: "Shoot the six mourning cloths off the seal" },
  },
};
