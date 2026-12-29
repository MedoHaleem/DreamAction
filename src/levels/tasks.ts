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
    platform: { does: "Sprint down the platform and leap aboard the train", onward: true },
    quiet: { does: "Make your way through the goods wagon", onward: true },
    uncoupled: { does: "Hold the front door until all three lamps light up", at: () => ({ x: 0, y: 0, z: CARS.goods[1] - 0.8 }) },
    station: { does: "Keep clear of the station until the train pulls past", at: here },
    turntable: { does: "Hold the turntable until the crane swings around", at: () => ({ x: CRANE.x, y: CRANE.y, z: CRANE.z }) },
  },
  street: {
    drawn: { does: "Keep walking as the street paints itself ahead", onward: true },
    paint: { does: "Shoot down the hanging paint buckets and clear the street" },
    whitewash: { does: "Shoot the whitewash off the wall to uncover the door" },
    lime: { does: "Banish the Blank holding the brush, then clear the courtyard" },
    house: { does: "Shoot the paint pails to restore the house" },
    ceiling: { does: "Shoot the last pail to raise the roof, then clear the house" },
    own: { does: "Wait as the paving stones settle into place", at: here },
    sheets: { does: "Banish whatever hides behind the hanging sheets" },
    chalk: { does: "Cross the yard and banish the chalk hounds" },
    sponge: { does: "Slip past the sponge and clear the room" },
    absent: { does: "Reach the far end of the classroom", onward: true },
    terrace: { does: "Clear the terrace of nightmares" },
  },
  pharmacy: {
    "the bell over the door": { does: "Step inside the pharmacy", onward: true },
    "now serving": { does: "Shoot the three relays on the number board" },
    "under the shelves": { does: "Banish whatever skitters beneath the shelves" },
    "turn the wheel": { does: "Shoot the amber handwheel to part the shelves" },
    "the rolling stairs": { does: "Shoot the amber brakes to set the rolling stairs free" },
    "heads below": { does: "Climb the fallen shelf up to the gallery", onward: true },
    "the last one sinks": { does: "Ride the sinking shelf down to the grille", onward: true },
    "the press": { does: "Lure two nightmares beneath the stamp" },
    "name, please": { does: "Ring the service bell on the counter", at: () => ({ x: BELL.x, y: BELL.y - 1.2, z: BELL.z }) },
    "quiet, and cold": { does: "Find the drawer marked with Mariam's name", onward: true },
    "the wall of drawers": { does: "Shoot the knobs on the open drawers" },
    "cold-collapse": { does: "Descend into the cellar", onward: true },
  },
  rooftops: {
    wind: { does: "Clear the rooftop and brace against the gale" },
    drift: { does: "Leap from one drifting rooftop to the next", onward: true },
    "turns-over": { does: "Hold fast until the house turns upside down", at: here },
    scales: { does: "Shoot the ballast sacks off the scales" },
    hook: { does: "Ride the concrete slab down", at: here },
  },
  stairwell: {
    clocks: { does: "Shoot the amber hearts inside the clocks", aims: "clock-heart" },
    gears: { does: "Step onto the great gear wheel and ride it across", onward: true },
    hand: { does: "Hold steady in the cradle until it reaches bottom", at: here },
    unhook: { does: "Shoot the three amber pins holding the weight" },
    lift: { does: "Ride the lift upward", at: here },
  },
  bridge: {
    "under-the-lamps": { does: "Escape from beneath the streetlamps", onward: true },
    "rides-down": { does: "Leap onto the girder and ride it down", onward: true },
    turns: { does: "Hold your ground until the bridge swings shut", at: here },
    sluices: {
      does: "Stand by each of the three sluice wheels until it opens",
      at(w) {
        const { wheels } = (w as World<BridgeOwn>).own.hall;
        const left = WHEELS.filter((_, i) => wheels[i]! < WHEEL.seconds);
        const [first] = left.sort((a, b) => Math.hypot(a.x - w.hero.x, a.z - w.hero.z) - Math.hypot(b.x - w.hero.x, b.z - w.hero.z));
        return first ? { x: first.x, y: DEEP, z: first.z } : null;
      },
    },
    hammer: { does: "Lure the Crab into charging the jammed gate" },
    "span-collapse": { does: "Sprint for the water's edge and leap", onward: true },
  },
  midnight: {
    "b-lured": { does: "Lure nightmares under the pendulums to spring both latches" },
    "b-jacks": { does: "Shoot the spinning cranks to jam all three boxes", aims: "crank" },
    "b-wind": { does: "Stand on the winding key for four full turns", at: () => ({ x: KEY.x, y: 9, z: KEY.z }) },
    "b-dominoes": { does: "Push against the first domino", onward: true },
  },
  opera: {
    tempo: { does: "Shoot the amber knot to drop the chandelier", aims: "knot" },
    strings: { does: "Slip past the harps toward the curtain", onward: true },
    gap: { does: "Keep clear of the railing until the chandelier crashes down", at: here },
    candelabra: { does: "Ride the barge and switch sides when a red candelabrum bows", at: here },
    locks: { does: "Sever the chain, then shoot each lock before it reaches you" },
    crossbeat: { does: "Survive on the descending stage until it stops", at: here },
    countertime: { does: "Lure two drums into the path of the rolling thunder" },
    mask: { does: "Shatter the three mirrors", aims: "glass" },
    unmasked: { does: "Hold your footing on the spinning floor until the waltz ends", at: here },
    pipes: { does: "Shoot the three bellows between the organ pipes", aims: "bellows" },
    fortissimo: { does: "Shoot down the counterweight hanging over the back row" },
    counterweight: { does: "Step onto the counterweight plate and ride it down", at: (w) => ({ x: PLATE.x, y: w.movers.plate!.now.y, z: PLATE.z }) },
    wings: { does: "Wait beneath the call light until it turns gold", at: () => ({ x: WINGS.x, y: WINGS.y, z: WINGS.z }) },
    "curtain-drop": { does: "Hold fast as the stage sinks into the pit", at: here },
  },
  shuttered: {
    counterweight: { does: "Shoot the three counterweight ropes while the house holds its breath" },
    "sliding-screens": { does: "Shatter the three weights behind the sliding screens" },
    "boiler-cocks": { does: "Shoot open the four steam valves" },
    "still-key": { does: "Shoot down the single key hanging motionless" },
    "great-drain": { does: "Shoot the three drain wheels" },
    "great-flues": { does: "Open the flue wheels and let the draught drag them in" },
    "iron-lung": { does: "Shoot the four amber bolts as the iron lung exhales" },
    "first-night-bell": { does: "Strike the night bell three times in a single breath" },
    "nursery-of-doors": { does: "Ring the bell amid the three Doorways" },
    "third-night-bell": { does: "Keep clear of the swinging bell and lure nightmares into its path" },
    "shaft-descent": { does: "Defend the lift platform until it reaches bottom", at: here },
    "mourning-threshold": { does: "Shoot down the six mourning cloths to break the seal" },
  },
};
