import { BROKEN } from "../bars";
import { UNCOUPLED_TIMES } from "../foes/stoker-second";
import type { Beat, Gift, Leap, PartOf } from "../world";
import { FIRST, MAIL, onWay, S, TANKS } from "./train-line";
import { CARS, HATCHES, PLANK, ROOF, SHIFT, TORN, VAN_DOOR } from "./train-plan";

/** What happens on the night train, one idea after the other. `train-line.ts` and `train-plan.ts` say where. */

const { sleeperFront, brake, diningRoof, goods, tender } = CARS;
const hatch = (i: number) => ({ x: HATCHES[i]!.x, y: 0, z: HATCHES[i]!.z });
/** Parts by number, for the beats. */
const P = { platform: 0, carriage: 1, roofs: 2, dark: 3, sleeper: 4, burnt: 5, first: 6, dining: 7, goods: 8, open: 9, leaning: 10, over: 11, engine: 12 } as const;

export const PARTS: readonly PartOf[] = [
  { name: "Platform", at: 0, line: "The last train is already pulling out." },
  { name: "Passenger Carriage", at: onWay("van", CARS.passengers[0] + 0.4), line: "Every seat is free tonight." },
  { name: "Roof Run", at: S.roof + 0.6, line: "The only way forward is over the top.", plain: true },
  { name: "The Dark Train", at: S.dark + 0.5, line: "The same train, running without a single light." },
  { name: "Night Sleeper", at: onWay("cross", 53.6), line: "Every berth is taken.", plain: true },
  { name: "Burnt Carriage", at: S.van2 + 1, line: "Ashes where the passengers used to sit." },
  { name: "First Class", at: onWay("van2", 61), line: "Beneath the very roof you ran across.", plain: true },
  { name: "Dining Carriage", at: S.up + 14.4, line: "Someone laid the tables and never cleared them." },
  { name: "Goods Wagon", at: onWay("dine", goods[0] + 0.4), line: "Cold river air, for a fleeting moment.", plain: true },
  { name: "Open Wagon", at: onWay("dine", 170), line: "Hold fast—the station rushes past." },
  { name: "Leaning Car", at: onWay("fire", 221.6), line: "It jumped the rails and never noticed.", plain: true },
  { name: "Burning Roofs", at: S.ridge - 1.5, line: "Back the way you came, and faster." },
  { name: "Engine", at: onWay("crew", tender[0] + 0.5), line: "Full steam ahead—it has never once slowed down.", plain: true },
];

export const BEATS: readonly Beat[] = [
  // His own train, by lamplight.
  { id: "platform", part: P.platform, at: 0, idea: "The train will not wait: along a platform that crumbles behind him, into the last open door.", says: "The train won't wait—reach the last open door!", until: { flag: "aboard" } },
  { id: "luggage", part: P.platform, at: 9, idea: "Left luggage: among trunks that stand about, one opens its lid.", comes: [{ who: "trunk", x: -1.5, y: 0, z: 22.6, heading: Math.PI, own: { placed: true } }], then: { removes: ["van door"] } },
  {
    id: "tickets", part: P.carriage, at: onWay("van", 28), idea: "Tickets, please: a narrow aisle, tickets along it, and benches as cover.", says: "Tickets, please. Use the benches for cover.",
    comes: [{ who: "conductor", x: 0, y: 0, z: 43, heading: Math.PI, own: { doors: [{ x: 0, y: 0, z: 43 }, { x: 0, y: 0, z: 46 }, { x: 0, y: 0, z: 49.2 }, { x: 0, y: 0, z: 39.6 }, { x: 0, y: 0, z: 53 }] } }],
  },
  {
    id: "tunnel", part: P.carriage, at: onWay("van", 38), after: "tickets", idea: "Tunnel: the lights go out for six seconds, and only what glows can be seen.", says: "Tunnel ahead—follow the glow in the dark!",
    comes: [{ who: "trunk", x: 2.9, y: 0, z: 49.6, heading: -Math.PI / 2, after: 1.1, own: { placed: true, wakes: 7 } }, { who: "trunk", x: -2.9, y: 0, z: 48.8, heading: Math.PI / 2, after: 5, own: { placed: true, awake: true } }, { who: "clacker", x: 0, y: 0, z: 53, after: 2.4 }], then: { removes: ["carriage door"] },
  },
  { id: "arms", part: P.roofs, at: S.roof + 0.2, idea: "Signal arms: what sticks out of the train is hit. They sweep one of three lanes, and a red light shows which.", says: "Red light marks the lane—step clear!", until: { reach: onWay("roof", sleeperFront[0]) } },
  {
    id: "hatches", part: P.roofs, after: "arms", at: onWay("roof", sleeperFront[0] + 0.5), idea: "Hatch to hatch: the Conductor comes out where he will, and the arms hit him too.", says: "The signal arms spare nobody—not even the Conductor.",
    comes: [{ who: "conductor", ...HATCHES[2]!, heading: Math.PI, own: { doors: HATCHES, hatch: true } }, { who: "tucked", x: 0, y: ROOF, z: 102.4, heading: Math.PI, after: 7 }],
  },
  { id: "robbed", part: P.roofs, after: "hatches", at: onWay("roof", 90), idea: "The other train: one without a lamp comes up beside him, and its hook takes the van that he should have leapt onto.", says: "The dark train stole your car. Leap across at the gold lamp!", until: { reach: S.dark - 2.6 }, first: { adds: ["rear"] } },
  // The dark train, backwards.
  {
    id: "broadside", part: P.dark, at: S.dark + 2, idea: "Broadside: the Conductor stays on the lit roof and throws across the gap, while small ones climb up on this side.", says: "He isn't done with your ticket—watch the gap and the roof edge.",
    comes: [{ who: "conductor", ...HATCHES[2]!, heading: -Math.PI / 2, own: { doors: HATCHES, hatch: true } }, { who: "teeth", x: -14, y: ROOF, z: 89.5, after: 3 }, { who: "teeth", x: -10.6, y: ROOF, z: 91.4, after: 6 }, { who: "teeth", x: -12.6, y: ROOF, z: 87, after: 9 }, { who: "teeth", x: -14.6, y: ROOF, z: 92, after: 12 }, { who: "teeth", x: -10, y: ROOF, z: 86.6, after: 15 }],
    then: { removes: ["dark door"] },
  },
  { id: "porter", part: P.dark, at: S.mail + 1.2, idea: "Heavy luggage: the Porter alone. No shot goes through his cases, but a rack down the middle leaves two aisles to go round him.", says: "His trunks block every shot. Flank him down the twin aisles.", comes: [{ who: "porter", x: X(0), y: 0, z: 63.4, heading: 0 }],
    // Where he cannot see it, his own carriage burns out meanwhile.
    first: { adds: ["burnt", "landing"], removes: ["cabin", "stairs", "stair wall"] } },
  {
    id: "mailhook", part: P.dark, after: "porter", at: S.past - 4, idea: "The mail hook: every four seconds iron reaches in through both side doors, and takes whatever stands between them.", says: "The iron mail hook sweeps between the doors—lure them in.",
    comes: [{ who: "trunk", x: X(0.4), y: 0, z: 57.6, own: { awake: true } }, { who: "latchjaw", x: X(1.6), y: 0, z: 58.2, after: 2.5 }, { who: "trunk", x: X(2.6), y: 0, z: 57.4, after: 6, own: { awake: true } }], then: { removes: ["mail door"] },
  },
  { id: "letters", part: P.dark, after: "mailhook", idea: "Quiet: every pigeonhole holds a letter to the same carriage and the same seat. A star behind the wire of the cage.", until: { reach: onWay("cross", 54.6) } },
  {
    id: "curtains", part: P.sleeper, at: onWay("cross", 52.4), idea: "Behind the curtains: as the train leans, all of them swing open together and show who lies there.", says: "Watch the swaying curtains—not every berth is asleep.",
    comes: [{ who: "rocker", x: X(-3.1), y: 0, z: 45.25, heading: Math.PI / 2, after: 0.6 }, { who: "tucked", x: X(3.1), y: 0, z: 40.75, heading: -Math.PI / 2, after: 5 }],
  },
  {
    id: "cord", part: P.sleeper, after: "curtains", at: onWay("cross", 45.5), idea: "The emergency cord: a shot at one of its amber handles brakes the train, and throws whoever stands. A dive keeps him up.", says: "Shoot an amber brake handle—and dive before the jolt!",
    comes: [{ who: "warder", x: X(0), y: 0, z: 34.4, heading: 0 }, { who: "trunk", x: X(1), y: 0, z: 35, after: 2.4, own: { awake: true } }, { who: "clacker", x: X(-0.6), y: 0, z: 35.6, after: 4.8 }, { who: "trunk", x: X(-1), y: 0, z: 33.6, after: 7.8, own: { awake: true } }], then: { removes: ["sleeper door"] },
  },
  {
    id: "mourning", part: P.sleeper, at: onWay("cross", 28.8), idea: "The mourning van: the Bell-Shroud silences his cards for as long as she sees him; coffins hide him from her, and slide.", says: "Her gaze silences your cards. Hide behind the sliding coffins.",
    comes: [{ who: "mourner", x: X(0), y: 0.3, z: 12.4, heading: 0 }, { who: "teeth", x: X(-1.6), y: 0, z: 18.2, after: 3 }, { who: "teeth", x: X(1.6), y: 0, z: 15.6, after: 4.2 }, { who: "teeth", x: X(0), y: 0, z: 12, after: 6.6 }, { who: "teeth", x: X(-1), y: 0, z: 17, after: 9 }],
  },
  { id: "samedoor", part: P.sleeper, after: "mourning", idea: "The same door: the leap of the beginning once more, now out of the dark, between two masts.", says: "You know that door. Wait for the gold lamp, then leap!", until: { reach: S.again - 0.6 } },
  {
    id: "headporter", part: P.burnt, at: onWay("van2", 28.6), idea: "The Head Porter: the carriage of the tickets, burnt out, is a bare run in which he rams himself fast.", says: "Let him charge past, then strike him from behind.",
    comes: [{ who: "porter", x: 0, y: 0, z: 46.4, heading: Math.PI, own: { throws: false } }, { who: "sootling", x: 2.2, y: 0, z: 52.4, heading: Math.PI, after: 7, own: { hides: false } }, { who: "trunk", x: -1.6, y: 0, z: 52.6, after: 5.4, own: { awake: true } }, { who: "trunk", x: 1.6, y: 0, z: 53, after: 8, own: { awake: true } }, { who: "trunk", x: 0, y: 0, z: 53, after: 11, own: { awake: true } }],
    first: { adds: ["van door", "carriage door"], removes: ["rear"] }, then: { removes: ["carriage door"] },
  },
  { id: "stairsgone", part: P.burnt, after: "headporter", at: onWay("van2", 54.4), idea: "Quiet: the stairs to the roof are burnt, and a door stands behind them. Along the side of the train the engine's fire is to be seen.", until: { reach: onWay("van2", 66) } },
  {
    id: "firstclass", part: P.first, at: onWay("van2", 78), idea: "One door too many: the Conductor uses all doors of first class, and one of them is no door.", says: "Count the doors—one of them isn't real.",
    comes: [{ who: "conductor", x: 0, y: 0, z: 90, heading: Math.PI, own: { doors: [{ x: 0, y: 0, z: 90 }, { x: 3.1, y: 0, z: 86.6 }, { x: -3.1, y: 0, z: 90.4 }, { x: 0, y: 0, z: 80.4 }, { x: -3, y: 0, z: 81 }] } }, { who: "latchjaw", x: 3, y: 0, z: 81.4, heading: Math.PI, after: 1.2 }, { who: "trunk", x: -2.6, y: 0, z: 88.6, after: 4.4, own: { awake: true } }, { who: "trunk", x: 2.6, y: 0, z: 90.6, after: 7.4, own: { awake: true } }, { who: "clacker", x: 0, y: 0, z: 90.4, after: 10.5 }],
  },
  {
    id: "frombelow", part: P.first, after: "firstclass", at: onWay("van2", 86), idea: "The hatches from below: moonlight falls through one of them a second before somebody does.", says: "Moonlight through a hatch means someone is dropping in.",
    comes: [{ who: "teeth", ...hatch(3), after: 1.2 }, { who: "teeth", ...hatch(1), after: 0.8 }, { who: "teeth", ...hatch(0), after: 1.6 }, { who: "tucked", ...hatch(2), after: 3 }, { who: "teeth", ...hatch(1), after: 4.8 }, { who: "teeth", ...hatch(3), after: 6 }, { who: "rocker", ...hatch(0), after: 7.8 }, { who: "teeth", ...hatch(1), after: 9.6 }],
  },
  { id: "gap", part: P.first, after: "frombelow", at: S.up - 1.5, idea: "Two gaps out of step: the van is back; onto it when it swings through the middle, and off it when it swings to the left.", says: "Two leaps across the gap—wait for the gold lamp both times.", until: { reach: S.up + 14.1 }, first: { adds: ["gap"] } },
  {
    id: "curve", part: P.dining, at: S.dineTop + 4.8, idea: "The curve: whatever is loose slides across every five seconds, and crushes.", says: "Hold on to something bolted down—everything loose is sliding!",
    comes: [
      { who: "trunk", x: 2.4, y: 0, z: 136.3, heading: -2.2, own: { placed: true } }, { who: "cloche", x: -2.4, y: 0, z: 139.6, after: 4 },
      { who: "rocker", x: 0, y: 0, z: 141.4, heading: Math.PI, after: 6 }, { who: "cloche", x: 2.2, y: 0, z: 141.6, after: 9.5 }, { who: "trunk", x: -2.4, y: 0, z: 141.6, after: 12.5, own: { awake: true } },
    ],
    then: { removes: ["dining door"] },
  },
  { id: "quiet", part: P.goods, at: onWay("dine", goods[0] + 0.4), idea: "Quiet: doors open on both sides, the river and the town below.", until: { flag: "seen" } },
  {
    id: "uncoupled", part: P.goods, after: "quiet", at: onWay("dine", 160), idea: "The wagon is uncoupled: its floor falls away board by board while he holds the forward door.", says: "Hold the front door until all three lamps catch!",
    comes: [
      { who: "trunk", x: 0, y: 0, z: 152.5, own: { awake: true } }, { who: "wheezer", x: 2.6, y: 0, z: 155.5, after: 3 },
      { who: "conductor", x: 0, y: 0, z: 158, after: 6, own: { doors: [{ x: -3, y: 0, z: 159 }, { x: 3, y: 0, z: 160.5 }, { x: 0, y: 0, z: 162 }, { x: 1.8, y: 0, z: 166.6 }, { x: -1.4, y: 0, z: 166.6 }] } }, { who: "trunk", x: -2.4, y: 0, z: 159.4, after: 9.5, own: { awake: true } },
    ],
    until: { flag: "pin-held" }, first: { removes: ["last gangway"] }, then: { removes: ["goods door"] },
  },
  // Too fast, and on fire.
  { id: "station", part: P.open, at: onWay("dine", 171), idea: "It does not stop here: the station he started from rushes past, and all that hangs over its edge reaches across an open wagon.", says: "Your starting station—and it won't stop here either.", until: { flag: "station-past" }, first: { removes: ["coupling"] } },
  { id: "firetrain", part: P.open, after: "station", at: onWay("dine", 176), idea: "It comes back burning: tanks bar the way, the dark train draws level again, and a side door hangs open.", says: "The way is barred—dive through the side door at the gold lamp!", until: { reach: S.fire - 2.6 }, first: { adds: ["front"] } },
  {
    id: "saloon", part: P.open, at: S.fire - 2, idea: "The smoking saloon: smoke drifts through it that burns. One of its stovepipes is none.", says: "Stay clear of the burning smoke—and watch the stovepipes.",
    comes: [{ who: "sootling", x: X(-3.3), y: 0, z: 191.6, heading: Math.PI / 2, own: { hides: true } }, { who: "clacker", x: X(0), y: 0, z: 196, heading: Math.PI, after: 1 }, { who: "sootling", x: X(3.2), y: 0, z: 195.6, heading: -Math.PI / 2, after: 3, own: { hides: false } }, { who: "clacker", x: X(-1), y: 0, z: 195.8, heading: Math.PI, after: 5 }, { who: "trunk", x: X(2.6), y: 0, z: 183.4, after: 3.6, own: { awake: true } }, { who: "chimekeeper", x: X(0), y: 0, z: 195.4, heading: Math.PI, after: 7, left: 2 }], then: { removes: ["saloon door"] },
  },
  {
    id: "underhook", part: P.open, after: "saloon", at: onWay("fire", 200.6), idea: "Under the hook: a pair of wheels swings over the deck. Shoot its amber pin as the Porter stands below.", says: "Shoot the amber pin when the Porter steps under the wheels.",
    comes: [{ who: "porter", x: X(0), y: 0, z: 206, heading: Math.PI, own: { holds: true } }, { who: "cloche", x: X(2.4), y: 0, z: 212, after: 3.2 }, { who: "teeth", x: X(-2), y: 0, z: 211, after: 5.9 }, { who: "cloche", x: X(-2.4), y: 0, z: 212.4, after: 9.1 }, { who: "teeth", x: X(1), y: 0, z: 212, after: 8 }, { who: "trunk", x: X(0), y: 0, z: 212.4, after: 11, own: { awake: true } }], then: { removes: ["deck door"] },
  },
  {
    id: "leaning", part: P.leaning, at: onWay("fire", 222.4), idea: "The leaning car: everything rolls down to the low side. He fights from the high one, and lets them come up.", says: "Hold the high side and let them climb to you.",
    comes: [{ who: "trunk", x: X(-2.6), y: -0.45, z: 232, own: { awake: true } }, { who: "rocker", x: X(-2), y: -0.35, z: 238, after: 2.2 }, { who: "cloche", x: X(1), y: 0.17, z: 239.6, after: 5.2 }, { who: "trunk", x: X(-2.8), y: -0.5, z: 228.6, after: 6, own: { awake: true } }, { who: "clacker", x: X(0.5), y: 0.08, z: 240, after: 7.4 }, { who: "cloche", x: X(1.6), y: 0.28, z: 226, after: 8.6 }, { who: "trunk", x: X(-1), y: -0.18, z: 239, after: 11, own: { awake: true } }], then: { removes: ["leaning door"] },
  },
  { id: "nobodypulls", part: P.leaning, after: "leaning", at: S.deck + 0.6, idea: "Quiet: the first car of the dark train, and before it only rails. It has no engine.", says: "Nothing ahead but rails. Nothing pulls this train.", until: { reach: S.top - 1 } },
  { id: "bridges", part: P.over, at: S.ridge - 1, idea: "Low bridges: one after the other sweeps every lane at once. Only holes in the roof are deep enough.", says: "Low bridges ahead—drop into the roof holes!", until: { reach: S.ramp - 1.4 } },
  {
    id: "turntable", part: P.over, after: "bridges", at: S.ramp - 0.6, idea: "The crane turns: hold it while its jib comes round by four jerks. What balances it goes round as well, over whoever stands there.", says: "Hold the crane until it swings round—mind the counterweight!",
    comes: [{ who: "mourner", x: X(1), y: 5.2, z: 206.8, heading: 0, after: 0.3 }, { who: "teeth", x: X(3), y: 5.2, z: 209, after: 3 }, { who: "clacker", x: X(-3), y: 5.2, z: 210.6, after: 4.8 }, { who: "teeth", x: X(2), y: 5.2, z: 207, after: 7.2 }, { who: "teeth", x: X(-1), y: 5.2, z: 206, after: 7.8 }, { who: "teeth", x: X(3.4), y: 5.2, z: 210, after: 9 }, { who: "rocker", x: X(-3.4), y: 5.2, z: 207.4, after: 4 }],
    until: { flag: "crane-round" }, then: { adds: ["jib"] },
  },
  { id: "jib", part: P.over, after: "turntable", at: S.high - 1, idea: "What sticks out: masts pass between the trains and strike the jib, and now it is he who sticks out.", says: "Cross the jib between the passing masts.", until: { reach: S.tank - 1 } },
  {
    id: "valves", part: P.over, after: "jib", at: S.tank2 + 0.6, idea: "Steam on the tanks: a shot opens an amber valve, and steam blows across for two seconds.", says: "Shoot the amber valves—scalding steam spares no one.",
    comes: [{ who: "warder", x: 0, y: ROOF, z: 222, heading: Math.PI }, { who: "sootling", x: 1.4, y: ROOF, z: 229, heading: Math.PI, after: 2.2 }, { who: "wheezer", x: 0, y: ROOF, z: 230.4, heading: Math.PI, after: 4 }, { who: "sootling", x: -1.6, y: ROOF, z: 229.6, heading: Math.PI, after: 6.3 }, { who: "warder", x: 1.8, y: ROOF, z: 230.6, heading: Math.PI, after: 8.4 }], then: { removes: ["crew hatch"] },
  },
  { id: "crewcar", part: P.over, after: "valves", at: onWay("crew", TANKS.crew[0] + 1), idea: "Quiet: the car where the Stoker sleeps. A bed of coal, a row of coats nobody fetched, and a door that glows round its edges.", says: "Coals and empty coats. Something wakes behind that glowing door.", until: { seconds: 20 }, then: { removes: ["crew door"] } },
  { id: "stoker", part: P.engine, at: onWay("crew", 172.5 + SHIFT), idea: "The Stoker, on the tender; signals pass over it that hit only whoever is tall.", says: "Duck the signals—the Stoker won't.", comes: [{ who: "stoker", x: 0, y: 0, z: 186.5 + SHIFT, heading: Math.PI }], until: { flag: BROKEN }, first: { removes: ["crew gangway", "front", "jib"] } },
  { id: "stoker-break", part: P.engine, after: "stoker", idea: "The Stoker's boiler cracks apart and lurches back into the roaring furnace as the tender walls blow clear.", until: { seconds: UNCOUPLED_TIMES.breaks.seconds } },
  { id: "stoker-second", part: P.engine, after: "stoker-break", idea: "The Uncoupled Engine: fast on driving-wheel legs across the bare scorched tender under flaring engine vents.", says: "The boiler is cracked—nothing holds the Engine back now!", turns: { x: 0, y: 0, z: 186.5 + SHIFT, heading: Math.PI } },
];
function X(aside: number): number {
  return -12 + aside;
}

export const LEAPS: readonly Leap[] = [
  { id: "van", from: { x: -5, y: 0, z: VAN_DOOR.z }, to: { x: -1.8, y: 0, z: VAN_DOOR.z }, wide: 1.2, high: 0.4 },
  { id: "over", from: { x: -3.5, y: ROOF, z: 100 }, to: { x: -8.8, y: ROOF, z: 100 }, wide: 3.4, lasts: 0.75 },
  { id: "back", from: { x: -8.4, y: 0, z: VAN_DOOR.z }, to: { x: -2.8, y: 0, z: VAN_DOOR.z }, wide: 1.2, lasts: 0.75, high: 0.4 },
  { id: "gap", from: { x: 0, y: ROOF, z: sleeperFront[1] - 0.6 }, to: { x: 0, y: ROOF, z: brake[0] + 0.6 }, wide: 3.6, lasts: 0.75 },
  // Only from where the whole side of the roof lies before him: anywhere else the edge of the van holds him.
  { from: { x: 2, y: ROOF, z: brake[1] - 0.4 }, to: { x: (TORN.to + 4) / 2, y: ROOF, z: diningRoof[0] + 0.9 }, wide: 1.4, lasts: 0.75 },
  { id: "fire", from: { x: -3.5, y: 0, z: 186 }, to: { x: -9.2, y: 0, z: 186 }, wide: 1.2, lasts: 0.75, high: 0.4 },
];

export const GIFTS: readonly Gift[] = [
  { what: "star", x: 3, y: 0, z: 35.5 }, { what: "star", x: 2.6, y: ROOF, z: 74 }, { what: "star", x: -15.1, y: 0, z: MAIL.cage.z[1] - 0.8 },
  { what: "heart", x: 2.6, y: 0, z: 12 }, { what: "star", x: 4.6, y: 0, z: 58.4 }, { what: "heart", x: 2.9, y: 0, z: FIRST.partitions[2] + 1.8 }, { what: "star", x: PLANK.x, y: ROOF, z: PLANK.to - 0.6 }, 
  { what: "heart", x: -2.7, y: 0, z: 165.9 }, { what: "heart", x: -14, y: 0, z: 207 }, { what: "star", x: -14.9, y: 0, z: 177.4 }, { what: "heart", x: -14.8, y: 0, z: 247.6 }, { what: "star", x: -12.6, y: 0, z: 251.3 },
  { what: "heart", x: -14.6, y: ROOF, z: 219.6 }, { what: "star", x: 0, y: ROOF, z: 195 }, { what: "heart", x: 1.6, y: ROOF, z: 231 }, { what: "heart", x: 3, y: 0, z: 253.6 }, { what: "heart", x: 3.6, y: 0, z: 272.6 }, { what: "star", x: 2.8, y: 0, z: 246 },
];
/** On the train as it is when he comes the first time there is neither: a heart in the van that was not there, and a star where the stairs were. */
export const LATER = { van: 3, landing: 4 } as const;
