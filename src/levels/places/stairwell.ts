import { meeting } from "../meets/stairwell";
import type { Level } from "../world";
import { at, floors, HOUSE, off, PERCHES, S, TREADS, TURN, walls, way, WHEELS, WINDOW, Y } from "./stairwell-plan";
import { create, HOLD, LEAPS, movers, pilot, step, type Tower } from "./stairwell-rules";

/**
 * From the attic down the inside of the great clock to its dial. Where everything lies is in `stairwell-plan.ts`, and
 * what moves, on the beat of one second, in `stairwell-rules.ts`.
 */

const { c: third } = WHEELS;
const spot = (r: number, deg: number, y: number): { x: number; y: number; z: number } => at(r, deg, y);

export const stairwell: Level<Tower> = {
  name: "stairwell",
  title: "The Clock Tower",
  about: "Down the inside of the great clock, to its dial.",
  parts: [
    { name: "Attic door", at: 0, line: "The only way out is down." },
    { name: "Broken stair", at: S.broken, line: "Nobody has mended it for a hundred years." },
    { name: "Wall of clocks", at: S.clocks, line: "Forty clocks, and all of them are right." },
    { name: "Gear bridge", at: S.gears, line: "The works have no use for a floor." },
    { name: "Hanging stair", at: S.balcony, line: "It hangs on three chains." },
    { name: "The dial", at: S.dial, line: "It is almost twelve." },
  ],
  path: way,
  floors,
  walls,
  movers,
  off: [...Array.from({ length: TREADS }, (_, i) => `tread-${i}`), "leap-ab", "leap-bc"],
  leaps: LEAPS,
  gifts: [
    { what: "star", ...spot(9.8, -136, Y.landing) },
    { what: "heart", ...spot(13.6, -210, Y.landing) },
    { what: "star", ...off({ ...third }, -60, 5) },
    { what: "heart", ...spot(WINDOW.r + 0.2, WINDOW.deg, Y.hanging) },
    { what: "heart", ...spot(14.4, TURN.foot - 14, Y.dial) },
  ],
  abyss: 4.4,
  meeting,
  beats: [
    { id: "down", part: 0, at: 0, idea: "Down: out of the attic and around an endless shaft on a narrow ledge, while the pendulum swings up out of the depth beside him.", until: { reach: S.cuckoo } },
    {
      id: "cuckoo", part: 0, at: S.cuckoo, idea: "Cuckoo: on the stroke twelve little doors open, and only one of them holds something with a beak.", says: "Twelve doors, and one of them is lived in.",
      // Which door it is, the rules decide.
      comes: [0, 4].map((after) => ({ who: "cuckoo" as const, ...spot(13.8, HOUSE.deg, 3), after, left: 0 })),
    },
    { id: "pendulum", part: 1, at: S.broken, idea: "The pendulum: the stair is broken, and it swings through the gap every four seconds. Leap behind it.", says: "It comes back every four seconds.", until: { reach: S.over - 0.5 } },
    {
      id: "winder", part: 1, at: S.over, idea: "It winds down: the first Winder fights fast and then slower and slower, until he stops and winds himself up.", says: "Somebody has wound him up.",
      comes: [{ who: "winder", ...spot(11, -205, Y.landing) }],
    },
    {
      id: "clocks", part: 2, at: S.gallery, idea: "Every clock strikes at once: at each full round of the hand all throw out their birds, until the twelve with hearts of amber that lead them are shot silent.", says: "Twelve of them lead the others.",
      until: { flag: "clocks-silenced" },
      // They come out with the strike, two at a time: the rules say when, and out of which clocks.
      comes: [0, 1, 2, 3].map((i) => ({ who: "cuckoo" as const, ...spot(13.6, -300 - i * 16, Y.gallery + 3), after: 999 })),
    },
    { id: "gears", part: 3, at: S.gears, idea: "Teeth of brass: two great wheels turn into each other; he rides on the rim and changes from one to the other.", says: "Step on, and let it carry you.", until: { flag: "on-wheel" } },
    {
      id: "wheel", part: 3, after: "gears", idea: "Fight on a wheel: the floor turns under everybody, and cover comes round with it.", says: "They were not wound at the same time.",
      comes: [{ who: "winder", ...off(third, 50, 4.6), after: 0 }, { who: "winder", ...off(third, 10, 4.6), after: 4 }],
    },
    { id: "quiet", part: 4, at: S.balcony, idea: "Quiet: the stair hangs in front of the open louvres: the river, the town, midnight not yet.", says: "Not midnight yet.", until: { reach: S.chains } },
    {
      id: "chains", part: 4, at: S.chains, idea: "Chains: fifteen beats until the hatch is down, on a stair that sways like the pendulum, and each chain that a Cuckoo cuts lowers one side.", says: "Keep them off the chains until the hatch is down.",
      until: { seconds: HOLD.seconds }, most: 4,
      comes: [
        // The one ahead of him has nearly done it: before his eyes the stair sinks. Then they keep coming, each to a chain that still holds.
        ...([[2, 0], [1, 3], [0, 5], [1, 8], [2, 10]] as const).map(([chain, after]) => ({ who: "cuckoo" as const, x: PERCHES[chain]!.x, y: PERCHES[chain]!.y, z: PERCHES[chain]!.z, heading: PERCHES[chain]!.turn, after, own: { chain } })),
        { who: "mourner", ...spot(10.5, -396, Y.hanging + 0.3), after: 4 },
      ],
    },
    {
      id: "hands", part: 5, at: S.hands, idea: "Between the hands: on the glass dial the two hands sweep around at knee height: dodge through.", says: "Mind the hands.",
      comes: [{ who: "winder", ...spot(3, TURN.foot - 9, Y.dial), after: 0 }, { who: "tallow", ...spot(8, TURN.foot - 60, Y.dial), after: 5 }, { who: "confessor", ...spot(8, TURN.foot + 50, Y.dial), after: 9 }],
    },
    {
      id: "toll", part: 5, after: "hands", idea: "The Toll: the hands stand still for it, and move on once at each mark.", says: "It has come to strike the hour.",
      comes: [{ who: "bell", ...spot(0, 0, Y.dial), after: 2, own: { home: spot(0, 0, Y.dial) } }],
    },
  ],
  rules: { create, step },
  pilot,
};
