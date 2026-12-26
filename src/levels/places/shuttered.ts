import { BROKEN } from "../bars";
import { meeting, second } from "../meets/shuttered";
import type { Level } from "../world";
import { BED, floors, leaps, movers, off, rides, S, UNDER, walls, way, Y } from "./shuttered-plan";
import { create, type House, pilot, step } from "./shuttered-rules";

/**
 * Down through a boarding house without windows, to the bed at the bottom of its shaft. Where everything lies is in
 * `shuttered-plan.ts`, what moves with its breath in `shuttered-rules.ts`, and the blueprint in `docs/arena/levels/SHUTTERED.md`.
 */
export const shuttered: Level<House> = {
  name: "shuttered",
  title: "The Shuttered House",
  about: "Down through a house without windows, to the bed that breathes for it.",
  parts: [
    { name: "The Bricked Vestibule", at: 0, line: "Every window on the street was bricked up from the inside." },
    { name: "The Wallpaper Gallery", at: S.paper, line: "Do not look at the portraits for too long. They count back." },
    { name: "The Curtain Ward", at: S.ward, line: "The draft knows which doors were left unlatched." },
    { name: "The Flue Walk", at: S.flue, line: "When the house draws breath, hold on to the stone." },
    { name: "The Shaft Lift", at: S.linen, line: "Six floors down, something just turned over in bed." },
    { name: "The Kept Bed", at: S.yard, line: "The sheets were nailed down for a reason." },
  ],
  path: way, floors, walls, movers, rides, off, leaps,
  gifts: [
    { what: "star", x: -8.8, y: Y.catwalk, z: 5.4 },
    { what: "heart", x: -13.4, y: Y.paper, z: 41.6 },
    { what: "heart", x: 17.6, y: Y.flue, z: 14.4 },
    { what: "star", x: 11.6, y: Y.flue, z: 5.2 },
    { what: "heart", x: -0.9, y: Y.cistern, z: 37 }, { what: "star", x: 0.9, y: Y.cistern, z: 37 },
  ],
  abyss: 4.6,
  beats: [
    { id: "first-breath", part: 0, at: 0, idea: "The breath: dust and cloth are drawn towards the shaft and let go again, and far down in it stands a bed.", says: "The whole house draws one breath.", until: { reach: S.rail } },
    {
      id: "upside-down", part: 0, at: S.rail, after: "first-breath", idea: "The nurse: one alone, with room, so that the vial on her chart is learnt.", says: "She reads your chart upside down.",
      comes: [{ who: "warder", x: -10.5, y: Y.top, z: 9 }], then: { removes: ["gate-1"] },
    },
    {
      id: "peeling", part: 1, at: S.peeling, idea: "The wall that looks: two brick piers at an angle, from which the Mirror finds the peephole.", says: "Look aside. Shoot the brass peephole, not the eyes.",
      comes: [{ who: "eyewall", x: -2.4, y: Y.paper, z: 39 }],
    },
    {
      id: "sliding-screens", part: 1, after: "peeling", at: S.screens, idea: "Cover that glides: iron screens cross with the breath, and behind them hang the two weights that hold the fire gate.", says: "The screens move with the draft.",
      comes: [{ who: "eyewall", x: 6, y: Y.paper, z: 38.4 }, { who: "eyewall", x: 10.5, y: Y.paper, z: 41.6, after: 3 }, { who: "warder", x: 13.2, y: Y.paper, z: 37.4, after: 5, left: 2 }],
      until: { flag: "transoms-latched" }, then: { removes: ["fire-gate"] },
    },
    {
      id: "lamp-out", part: 2, at: S.lamps, idea: "The dark: at the height of the exhale the lamps go out, soot comes across the ward, and only the lamps under glass stay lit.", says: "Stay near the glass lamps when it breathes out.",
      comes: [{ who: "warder", x: 1.2, y: Y.ward, z: 9.4 }, { who: "warder", x: -5.4, y: Y.ward, z: 7.4, after: 3.5 }], until: { reach: S.unlatched },
    },
    {
      id: "unlatched", part: 2, after: "lamp-out", idea: "Counting steps: the biters come out of the ward's beds in the dark, among nurses that are quicker in it.", says: "Count the footsteps before the light comes back.",
      comes: [{ who: "warder", x: -9.6, y: Y.ward, z: 8 }, { who: "eyewall", x: -12.4, y: Y.ward, z: 10.4, after: 2 }, { who: "teeth", x: 4.4, y: Y.ward, z: 7.6, after: 3.5 }, { who: "teeth", x: -2, y: Y.ward, z: 11.4, after: 4.5 }, { who: "warder", x: 5.4, y: Y.ward, z: 10.6, after: 6, left: 2 }],
      then: { removes: ["gate-3"] },
    },
    {
      id: "ash-ledge", part: 3, at: S.ledge, idea: "Between two breaths: the walk is broken twice, and soot blows across it towards the rail.", says: "Cross while the shaft breathes in.",
      comes: [{ who: "eyewall", x: 0.8, y: Y.flue, z: 36.7, after: 0.5 }, { who: "eyewall", x: 12.8, y: Y.flue, z: 36.4, after: 4 }], until: { reach: S.over },
    },
    {
      id: "inhale-trap", part: 3, after: "ash-ledge", at: S.trap, idea: "The house as a weapon: a wheel shot off opens a flue, and the next inhale drags whatever is near into its grate.", says: "Open the flues, and let the draft take them.",
      comes: [{ who: "pursuer", x: 15.6, y: Y.flue, z: 20, after: 0.6 }, { who: "warder", x: 12.8, y: Y.flue, z: 16.4, after: 2 }, { who: "warder", x: 17.4, y: Y.flue, z: 28, after: 7, left: 2 }],
      until: { flag: "flues-fed-2" }, then: { removes: ["gate-4"] },
    },
    { id: "oculus-quiet", part: 4, at: S.linen, idea: "Quiet: folded linen, and a round glass in the floor, under which the bed lies.", says: "Only one floor left. Keep your voice down.", until: { reach: S.landing } },
    {
      id: "shaft-descent", part: 4, after: "oculus-quiet", at: S.lift, idea: "The lift: eighteen seconds on nine metres of boards, down through the whole shaft.", says: "Hold the platform until the chains touch stone.",
      comes: [{ who: "warder", x: 2.6, z: 20.4, after: 1 }, { who: "eyewall", x: -2.8, z: 20.6, after: 3 }, { who: "phone", x: 3.2, z: 14.8, after: 4.5 }, { who: "warder", x: -3, z: 15, after: 8 }, { who: "intruder", x: 0, z: 21, after: 10, left: 2 }],
      until: { flag: "lift-down" },
    },
    {
      id: "threshold", part: 4, after: "shaft-descent", idea: "The seal: three layers of nailed cloth to be shot down, and the bar behind them.", says: "Cut the mourning cloth.",
      comes: [{ who: "warder", x: -4.6, y: Y.court, z: 20.4 }, { who: "eyewall", x: 5, y: Y.court, z: 20, after: 1.5 }], until: { flag: "seal-cut" }, then: { removes: ["curtain"] },
    },
    {
      id: "kept-bed", part: 5, at: S.yard, idea: "The Kept Bed: it draws in with the house. Curbs of stone hold him, and the dampers in the wall turn the draught against it.", says: "Thirteen straps, and none of them held.",
      comes: [{ who: "sleeper", ...BED }], until: { flag: BROKEN },
    },
    { id: "grate-collapse", part: 5, after: "kept-bed", idea: "Down after it: it has gone through the grate, and the spillway leads to where it lies.", says: "The bed was only holding it down.", until: { reach: S.under } },
    {
      id: "what-slept-under", part: 5, after: "grate-collapse", idea: "What slept under: quick, on four splints, in a dark that it makes itself; the piers keep its song away.", says: "It remembers the dark better than you do.",
      first: { adds: ["cistern-door"] }, turns: UNDER,
    },
  ],
  rules: { create, step },
  meeting, second,
  pilot,
};
