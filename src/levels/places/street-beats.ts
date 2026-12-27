import type { Beat, Gift, PartOf, Spot } from "../world";
import { arrive, arriveAt } from "./street-common";
import { ALLEY, BASIN, CANVAS, PAVING, put, ROUND, STAIR, STREET, TERRACE, YARD } from "./street-plan";
import { HALL_Y, HIGH, LAB_Y, PEGS, school } from "./street-school-plan";
import { HIDES, TIED } from "./street-town";
import { atCorner, type Leg, onLeg } from "./street-way";
import { DEEP, FIRST, PEG_1, PEG_2, SECOND, VATS, west, WEST } from "./street-west-plan";

/** What happens on the erased street, one thing after another, and where each begins: always told by a leg of the way, for two places are walked twice. */

const on = (leg: Leg, frame: typeof STREET, side: number, forth: number): number => onLeg(leg, put(frame, side, forth));
const W = (leg: "out" | "up", side: number, forth: number, y = 0): number => onLeg(leg, west(side, forth, y));
const E = (side: number, forth: number, y = 0): number => onLeg("school", school(side, forth, y));

export const PART = { white: 0, cars: 1, square: 2, fronts: 3, dyers: 4, house: 5, again: 6, alley: 7, yard: 8, school: 9, map: 10, roof: 11, leads: 12, coffee: 13 } as const;
/** On the first floor that has just come back: the last place from which it is not too far to the square, nor too far from the vats. */
const UPSTAIRS = W("up", -34, 37, FIRST) + 8;
export const PARTS: readonly PartOf[] = [
  { name: "The white", at: 0, line: "Nobody has painted this yet." },
  { name: "Parked cars", at: on("street", STREET, 0, 2), line: "Nobody comes back for these.", plain: true },
  { name: "Small square", at: on("street", STREET, -2, 54.5), line: "The fountain has been dry for years." },
  { name: "Behind the fronts", at: W("out", 5.5, 4), line: "Every window is lit. Nobody ever lived here.", plain: true },
  { name: "Dyers' yard", at: W("out", 4, 36, -0.5), line: "Twelve colours, and the white stays away from them." },
  { name: "Rubbed-out house", at: UPSTAIRS, line: "Somebody's house was here. The plan is still on the ground.", plain: true },
  { name: "White square", at: atCorner("square", 0) + 0.4, line: "He knows this place. It does not know him any more." },
  { name: "Laundry alley", at: atCorner("alley", 0) - 2.6, line: "Monday is washing day.", plain: true },
  { name: "School yard", at: atCorner("yard", 0) - 1.8, line: "The bell has rung. Nobody went in." },
  { name: "The school", at: E(0, 1), line: "Forty names in the register, and his is not among them.", plain: true },
  { name: "Map room", at: E(7.5, 63, LAB_Y + 0.2), line: "A country that is forgetting itself." },
  { name: "School roof", at: E(33, 29, HIGH), line: "Two kites, and nobody who holds them.", plain: true },
  { name: "Only the chalk", at: atCorner("leads", 0) - 1.4, line: "What was drawn has stayed." },
  { name: "Coffee house", at: atCorner("terrace", 0) - 2.4, line: "One lamp is still lit.", plain: true },
];

const kite = (peg: Spot, at: Spot, more: Record<string, unknown> = {}) => arriveAt("kite", { ...at, y: peg.y + 3.4 }, { own: { peg, ...more } });
const peg = (i: 0 | 1): Spot => school(PEGS[i].side, PEGS[i].forth, HIGH);

/**
 * `left: n` alone also holds at the first moment, when nobody has come yet, and a second wave would come with the first. So
 * whoever waits for the others to be few comes only after the last of them who does not wait.
 */
const inWaves = (beat: Beat): Beat => {
  if (!beat.comes?.some(({ left }) => left !== undefined)) return beat;
  const first = Math.max(...beat.comes.map(({ left, after }) => (left === undefined ? (after ?? 0) : 0)));
  return { ...beat, comes: beat.comes.map((one) => (one.left === undefined ? one : { ...one, after: first + 0.5 + (one.after ?? 0) })) };
};

export const BEATS: readonly Beat[] = ([
  { id: "drawn", part: PART.white, at: 0, idea: "The street paints itself, a few metres ahead of his feet.", says: "Walk. The street will follow.", until: { flag: "street" } },
  {
    id: "faceless", part: PART.white, after: "drawn", at: 19, idea: "The first Blank steps out of the canvas and wipes the lamp post beside it away.", says: "It has no face, and wants none near.",
    comes: [arrive("blank", CANVAS, -3, 30.4, { heading: Math.PI })], then: { adds: ["street-2"] },
  },
  {
    id: "cover", part: PART.cars, at: on("street", STREET, 0, 5), idea: "Every stroke of a brush takes a piece of the car he stands behind.", says: "Nothing here lasts.",
    comes: HIDES.map(({ side, forth }, i) => arrive("blank", STREET, side, forth, { after: i * 0.8 })), then: { removes: ["cart"] },
  },
  { id: "run", part: PART.cars, after: "cover", idea: "The white leaps ahead: through rows of cars, with gaps that change sides.", says: "Run.", until: { reach: on("street", STREET, 0, 49) } },
  {
    id: "dogs", part: PART.square, after: "run", at: on("street", STREET, -4, 57), idea: "Two Hounds circle and only come from behind; the fountain keeps his back free.", says: "Keep something at your back.",
    comes: [arrive("hound", STREET, 8.5, 66), arrive("hound", STREET, -9.5, 72, { after: 0.8 })],
  },
  {
    id: "paint", part: PART.square, after: "dogs", idea: "Four hanging buckets hold the paint for the bridge that leads out.", says: "There is still paint in the buckets.",
    until: { flag: "paved" }, then: { adds: PAVING.map(({ id }) => id) },
  },
  {
    id: "taken", part: PART.square, after: "paint", at: atCorner("taken", 0) - 0.7, idea: "One stroke wipes his bridge away as he sets foot on it, and a door opens in a house that is none.", says: "It has taken it back.",
    first: { removes: PAVING.map(({ id }) => id) }, until: { seconds: 2.6 }, then: { removes: ["row-door-out"] },
  },
  { id: "fronts", part: PART.fronts, after: "taken", at: W("out", 5.5, 2.5), idea: "Behind him the white pushes flat fronts over: whoever is under one stands where its window falls.", says: "Only fronts. Mind where the windows fall.", until: { reach: W("out", 6.4, 21) } },
  { id: "whitewash", part: PART.fronts, after: "fronts", idea: "Now he takes away: shots knock lime off the wall, and an old door shows.", says: "Something is under the lime.", until: { flag: "vine" } },
  {
    id: "lime", part: PART.fronts, after: "whitewash", idea: "A Blank limes the door shut as often as he frees it; one of the humps beside it looks back.", says: "It limes it shut again. The brush first.",
    comes: [arrive("blank", WEST, 11.4, 31.6), arrive("eyewall", WEST, 8.4, 34, { y: 0.3, heading: WEST.turn + Math.PI, own: { hangs: true }, after: 0.6 }), arrive("teeth", WEST, 2.4, 22.4, { left: 1 }), arrive("teeth", WEST, 12.6, 22.4, { left: 1, after: 0.8 })],
    until: { flag: "freed" }, then: { removes: ["lime-door"] },
  },
  { id: "colours", part: PART.dyers, after: "lime", at: W("out", 4, 40, -2), idea: "Quiet: twelve vats light the yard, each in its own colour, and the white stops at its rim.", until: { reach: W("out", -1, 51.2, DEEP) } },
  {
    id: "vat", part: PART.dyers, after: "colours", idea: "Two cloths come out of their vats by themselves; the hoists above can drop wet weight on them.", says: "Heavy when wet. The hooks are loose.",
    most: 9,
    comes: [arriveAt("washing", west(VATS[4]!.side, VATS[4]!.forth, DEEP + 1.2)), arriveAt("washing", west(VATS[11]!.side, VATS[11]!.forth, DEEP + 1.2), { after: 1.4 }), arriveAt("hound", west(-8.6, 62, DEEP), { after: 4 }), arriveAt("hound", west(2.4, 64, DEEP), { after: 7 }), arriveAt("phone", west(-9.4, 58.6, DEEP), { after: 6 }), arriveAt("teeth", west(-8.6, 62, DEEP), { left: 4 }), arriveAt("teeth", west(2.4, 64, DEEP), { left: 4, after: 1 }), arriveAt("hound", west(-8.6, 62, DEEP), { left: 5 }), arriveAt("clacker", west(2.4, 64, DEEP), { left: 4 }), arriveAt("hound", west(2.4, 64, DEEP), { left: 4, after: 2 }), arriveAt("hound", west(-8.6, 62, DEEP), { left: 5 }), arriveAt("teeth", west(2.4, 64, DEEP), { left: 5, after: 1 }), arriveAt("phone", west(-9.4, 58.6, DEEP), { left: 5, after: 2 })],
  },
  {
    id: "kite", part: PART.dyers, after: "vat", at: W("out", -23.6, 59), idea: "The first Kite, alone under an open sky; its string leads to a peg, and a porch without a house is the only roof.", says: "Nobody holds the string. Follow it down.",
    comes: [kite(west(PEG_1.side, PEG_1.forth), west(-32, 58.6))],
  },
  { id: "house", part: PART.dyers, after: "kite", idea: "Now he puts back: each pail returns a piece of the house whose plan lies on the ground.", says: "The plan is still there. It wants paint.", until: { flag: "house" } },
  {
    id: "ceiling", part: PART.house, after: "house", at: UPSTAIRS + 0.6, idea: "The third pail is the ceiling: painted in time, it is cover from the Kite above.", says: "No roof yet. There is one more pail.",
    comes: [kite(west(PEG_2.side, PEG_2.forth, FIRST), west(-30, 36), { after: 2.6 }), arriveAt("teeth", west(-36, 47, 0.4), { after: 1.5 }), arriveAt("teeth", west(-23.6, 38.6, FIRST), { after: 3.5 }), arriveAt("teeth", west(-37.6, 32.6, FIRST), { left: 2 }), arriveAt("hound", west(-23.6, 38.6, FIRST), { left: 3 })],
    most: 5, until: { flag: "roofed" },
  },
  {
    id: "turpentine", part: PART.house, after: "ceiling", at: W("up", -30, 32, SECOND), idea: "Cans of turpentine wash the wet floor away below them, with whoever stands there, and it stays away.", says: "The floor is still wet. That up there is turpentine.",
    most: 9,
    comes: [arriveAt("hound", west(-34.8, 27, SECOND), { after: 0.2 }), arriveAt("hound", west(-25, 21, SECOND), { after: 0.8 }), arriveAt("blank", west(-34.6, 16.6, SECOND), { after: 1.5 }), arriveAt("phone", west(-30, 14.6, SECOND), { after: 3 }), arriveAt("teeth", west(-25, 28, SECOND), { after: 5 }), arriveAt("teeth", west(-35, 21, SECOND), { after: 6 }), arriveAt("hound", west(-34.8, 27, SECOND), { left: 5 }), arriveAt("hound", west(-25, 21, SECOND), { left: 5, after: 1 }), arriveAt("clacker", west(-34.8, 16, SECOND), { left: 5 }), arriveAt("hound", west(-25, 21, SECOND), { left: 4 }), arriveAt("teeth", west(-35, 21, SECOND), { left: 4, after: 1 }), arriveAt("hound", west(-34.8, 27, SECOND), { left: 5 }), arriveAt("teeth", west(-25, 21, SECOND), { left: 5, after: 1 }), arriveAt("phone", west(-30, 14.6, SECOND), { left: 5, after: 2 })],
  },
  { id: "windows", part: PART.house, after: "turpentine", at: W("up", -30, 9, SECOND), idea: "Quiet: through empty windows he looks down on the square, wiped to its outlines, where somebody sweeps.", until: { reach: W("up", -10.6, 5.1, 0.5) }, then: { removes: ["row-door-back"], adds: ["row-door-out"] } },
  {
    id: "sweeper", part: PART.again, after: "windows", at: atCorner("square", 1) - 3.4, idea: "Champion: a Blank on bare canvas shows only by its steps, until it is lured under a pail and wears the paint.", says: "White on white. Get some paint on it.",
    most: 6,
    comes: [arrive("blank", STREET, 6.4, 69.4), arrive("hound", STREET, 9.4, 58, { after: 3 }), arrive("hound", STREET, -9.6, 73, { after: 6 }), arrive("teeth", STREET, 9.4, 58, { left: 2 }), arrive("teeth", STREET, -9.6, 73, { left: 2, after: 2 }), arrive("hound", STREET, 9.4, 58, { left: 3, after: 1 }), arrive("clacker", STREET, -9.6, 73, { left: 3, after: 3 }), arrive("hound", STREET, -9.6, 73, { left: 2, after: 4 })],
  },
  { id: "own", part: PART.again, after: "sweeper", idea: "Quiet: the fountain runs with paint, and what he has painted twice stays.", says: "What is painted twice, stays.", until: { flag: "laid" } },
  {
    id: "sheets", part: PART.alley, after: "own", at: on("alley", ALLEY, 0, 3) - 1.4, idea: "Shadows on the washing show who comes, and a shot tears a sheet down.", says: "Someone is hanging behind the washing.",
    comes: [arrive("blank", ALLEY, 1.6, 11.4), arrive("eyewall", ALLEY, -4.25, 15.1, { y: 0.3, heading: ALLEY.turn + Math.PI / 2, own: { hangs: true } }), arrive("teeth", ALLEY, 1, 8, { left: 2 }), arrive("hound", ALLEY, -1, 16, { left: 2 }), arrive("teeth", ALLEY, -1, 14, { left: 3 }), arrive("clacker", ALLEY, -1, 14, { left: 2 }), arrive("hound", ALLEY, 1, 8, { left: 2, after: 2 })], until: { flag: "hung" }, then: { removes: ["yard-gate"] },
  },
  { id: "quiet", part: PART.yard, after: "sheets", at: atCorner("yard", 0) - 1.2, idea: "Quiet: chalk drawings that move a little, and an old man on a chair.", until: { reach: on("yard", YARD, 7.9, 16.5) } },
  {
    id: "chalk", part: PART.yard, after: "quiet", idea: "Drawn dogs step out of the ground when he crosses their leads.", says: "Mind their leads.",
    comes: [arrive("earhorn", YARD, -8, 30.7)], until: { flag: "yard" },
  },
  { id: "nothing", part: PART.yard, after: "chalk", at: atCorner("gate", 0) - 0.8, idea: "Quiet: the gate opens on nothing but white, with one lamp in it; beside it a small door lets out light.", says: "Nothing behind the gate. There is a light in the school.", until: { seconds: 2.4 }, then: { removes: ["school-door"] } },
  { id: "register", part: PART.school, after: "nothing", at: E(0, 1.5), idea: "Forty names are rubbed out as he passes them, and the last line has none.", says: "Forty names. And one line without.", until: { reach: E(0, 15.4) } },
  {
    id: "sponge", part: PART.school, after: "register", idea: "A sponge on a rail takes his colour, and a pail of blue gives it back.", says: "It wipes whatever has colour.",
    comes: [arriveAt("teeth", school(-2.4, 28.4)), arriveAt("teeth", school(4.6, 28.6), { after: 0.8 })], until: { flag: "sponge" },
  },
  { id: "absent", part: PART.school, after: "sponge", at: E(1, 32), idea: "Desks open their lids at whoever has colour; for him who has none they stay shut.", says: "Forty desks. They wait for somebody they can see.", until: { flag: "absent" } },
  {
    id: "blue", part: PART.school, after: "absent", at: E(1, 55.8, LAB_Y), idea: "A Blank takes his blue and wears it; whoever fells it gives it back to him.", says: "It wants his blue.",
    most: 9,
    comes: [arriveAt("blank", school(0.4, 62.6, LAB_Y)), arriveAt("formalin", school(-3.6, 68, LAB_Y), { after: 1.2 }), arriveAt("teeth", school(5, 60, LAB_Y), { after: 4 }), arriveAt("phone", school(5, 68.6, LAB_Y), { after: 6 }), arriveAt("teeth", school(-4.4, 61, LAB_Y), { after: 5 }), arriveAt("hound", school(5, 60, LAB_Y), { left: 5 }), arriveAt("hound", school(-4.4, 61, LAB_Y), { left: 4 }), arriveAt("clacker", school(0.4, 62.6, LAB_Y), { left: 5 }), arriveAt("hound", school(5, 60, LAB_Y), { left: 4 }), arriveAt("teeth", school(-4.4, 61, LAB_Y), { left: 4, after: 1 }), arriveAt("hound", school(5, 60, LAB_Y), { left: 5 }), arriveAt("teeth", school(-4.4, 61, LAB_Y), { left: 5, after: 1 }), arriveAt("phone", school(5, 68.6, LAB_Y), { left: 5, after: 2 })],
  },
  {
    id: "map", part: PART.map, after: "blue", at: E(18, 64.4, HIGH), idea: "The floor is a map, and its provinces are forgotten one after another; only the river stays.", says: "The river stays. It always has.",
    most: 9,
    comes: [arriveAt("hound", school(28.6, 68.6, HIGH)), arriveAt("hound", school(20, 58, HIGH), { after: 0.8 }), arriveAt("clacker", school(27.6, 58, HIGH), { after: 5 }), arriveAt("hound", school(30, 69.6, HIGH), { after: 3 }), arriveAt("phone", school(31, 57, HIGH), { after: 6 }), arriveAt("teeth", school(20, 58, HIGH), { left: 5 }), arriveAt("hound", school(28.6, 68.6, HIGH), { left: 5, after: 1 }), arriveAt("clacker", school(20, 58, HIGH), { left: 5 }), arriveAt("teeth", school(28.6, 68.6, HIGH), { left: 5 }), arriveAt("hound", school(28.6, 68.6, HIGH), { left: 4 }), arriveAt("hound", school(20, 58, HIGH), { left: 4, after: 2 }), arriveAt("hound", school(28.6, 68.6, HIGH), { left: 5 }), arriveAt("teeth", school(20, 58, HIGH), { left: 5, after: 1 }), arriveAt("phone", school(31, 57, HIGH), { left: 5, after: 2 })],
  },
  {
    id: "shadow", part: PART.map, after: "map", at: E(26, 53.6, HIGH), idea: "White light throws his shadow far, and the Stitcher nails it down: who has no colour has no shadow.", says: "In this light, his shadow is easy to catch.",
    most: 7,
    comes: [arriveAt("stitcher", school(26, 44, HIGH)), arriveAt("clacker", school(26, 38, HIGH), { after: 3 }), arriveAt("hound", school(27.6, 40, HIGH), { after: 5 }), arriveAt("phone", school(24.6, 37.4, HIGH), { after: 6 }), arriveAt("hound", school(26, 38, HIGH), { left: 5 }), arriveAt("teeth", school(26, 44, HIGH), { left: 5, after: 1 }), arriveAt("hound", school(26, 38, HIGH), { left: 4 }), arriveAt("teeth", school(26, 44, HIGH), { left: 4 }), arriveAt("clacker", school(26, 38, HIGH), { left: 4, after: 1 })],
  },
  { id: "third", part: PART.map, after: "shadow", at: E(26.2, 34, HIGH), idea: "Quiet: Kamal's class room, a teacher's chair pushed back.", until: { reach: E(31.8, 29, HIGH) } },
  {
    id: "strings", part: PART.roof, after: "third", at: E(37, 30.6, HIGH), idea: "Two Kites cross: the peg of each stands within the circle of the other.", says: "Two strings, and they cross.",
    most: 7,
    comes: [kite(peg(0), school(42, 30, HIGH)), kite(peg(1), school(46, 30, HIGH)), arriveAt("phone", school(50.6, 37.6, HIGH), { after: 7 }), arriveAt("teeth", school(38, 26, HIGH), { after: 5 }), arriveAt("hound", school(38, 32, HIGH), { left: 4 }), arriveAt("teeth", school(38, 26, HIGH), { left: 4 }), arriveAt("clacker", school(38, 32, HIGH), { left: 4, after: 2 }), arriveAt("hound", school(38, 32, HIGH), { left: 5 }), arriveAt("teeth", school(38, 26, HIGH), { left: 5, after: 1 })],
  },
  { id: "pencil", part: PART.roof, after: "strings", at: E(44.2, 21.5, HIGH), idea: "A pencil draws the way down before him and a rubber takes it away behind; it draws two, and crosses one out.", says: "Wait for the line.", until: { reach: E(24, 12.8, HALL_Y) } },
  {
    id: "bell", part: PART.roof, after: "pencil", idea: "All three at once: a dog hunts colour, the Stitcher needs a shadow, the Blank steals the blue; a sponge on the left, a pail on the right.", says: "Everybody out.",
    most: 6,
    comes: [arriveAt("hound", school(15, 5, HALL_Y)), arriveAt("stitcher", school(14.4, 13.6, HALL_Y), { after: 1 }), arriveAt("blank", school(17.4, 4.4, HALL_Y), { after: 7 }), arriveAt("hound", school(22.6, 4, HALL_Y), { after: 3 }), arriveAt("phone", school(23.6, 14.4, HALL_Y), { after: 5 }), arriveAt("hound", school(15, 5, HALL_Y), { left: 4 }), arriveAt("teeth", school(22.6, 4, HALL_Y), { left: 3 }), arriveAt("clacker", school(15, 5, HALL_Y), { left: 2 })],
    then: { removes: ["stoop-door"] },
  },
  { id: "leads", part: PART.leads, after: "bell", at: atCorner("leads", 0) - 1, idea: "The yard is gone, and the swaying leads of the dogs are the ground he walks on.", says: "Only the chalk is left. Stay on it.", until: { reach: onLeg("leads", put(YARD, 5.4, 26.8)) }, then: { removes: ["far-gate"] } },
  { id: "gone", part: PART.leads, after: "leads", idea: "The chair in the child's drawing is empty; chalk soles lead away from it to the gate.", says: "Somebody has got up.", until: { reach: atCorner("soles", 0) + 1 } },
  {
    id: "terrace", part: PART.coffee, after: "gone", at: on("terrace", TERRACE, 0, 2), idea: "The white on both sides leaves eight metres between the tables, and a Kite is tied to the last of them.", says: "It is coming in from the sides.",
    comes: [arrive("blank", TERRACE, 1.7, 12.4), arrive("latchjaw", TERRACE, -2, 15, { after: 0.8 }), { ...kite(TIED, put(TERRACE, 0, 12)), left: 1 }], until: { flag: "dusk" },
  },
  { id: "set", part: PART.coffee, after: "terrace", at: on("terrace", TERRACE, 0, 14.6), idea: "Quiet: a table laid for two, tea still warm, and the round square is drawn once around.", says: "A table, laid for two.", until: { seconds: 5 }, then: { adds: ["round"] } },
  { id: "chair", part: PART.coffee, after: "set", at: on("terrace", TERRACE, 0, 18.5), idea: "The Empty Chair, on a round square that the white makes smaller.", says: "Somebody kept this seat for you.", comes: [arrive("chair", TERRACE, 0, 33, { own: { middle: ROUND } })] },
] satisfies readonly Beat[]).map(inWaves);

/** What lies about. `from` names the beat before which it is not there yet, where a place is walked twice. */
export const GIFTS: readonly (Gift & { from?: string })[] = [
  { what: "star", ...put(STREET, 9.5, 69) },
  { what: "star", ...west(10, 14) },
  { what: "star", ...put(STREET, 3.3, 66), y: -BASIN.deep, from: "own" },
  { what: "star", ...put(ALLEY, 7, 17.4), y: STAIR.high },
  { what: "star", ...school(6.6, 44.9) },
  { what: "heart", ...put(YARD, -5, 18.9), from: "leads" },
  { what: "heart", ...put(TERRACE, 3.4, 15.6), from: "set" },
  { what: "star", ...put(TERRACE, -3.4, 15.6), from: "set" },
];
