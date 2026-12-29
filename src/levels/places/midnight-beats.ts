import { MIDNIGHT } from "../../arena/waves";
import type { Arrival, Beat } from "../world";
import { HELD } from "./midnight-own";
import { HOME } from "./midnight-west-plan";
import { P, S } from "./midnight-way";

/** What happens on the Puppet Causeway: the first turn as far as the still carousel, the second as far as the bell hall, and the third under, behind and above the stage. */

export const hussar = (x: number, z: number, more: Partial<Arrival> = {}): Arrival => ({ who: "tin_hussar", x, z, ...more });
const { ground, upper } = HOME;

const FIRST: readonly Beat[] = [
  { id: "b-wake", part: P.theatre, at: 0, idea: "Rows of puppets hang in the dark wings and turn their heads after him, until the shutter before the stage goes up. One hook among them is empty.", says: "Every puppet turns to watch you—and one hook hangs empty.", first: { adds: ["gate-wings"] }, until: { reach: S.stage + 1 }, then: { removes: ["gate-wings"] } },
  {
    id: "b-limelight", part: P.theatre, at: S.stage + 3, after: "b-wake", idea: "A lamp goes on, and a tin soldier stands in it: in its wandering light every shot counts twice.", says: "His armour deflects stray fire—draw him into the wandering limelight.",
    comes: [hussar(13, -127.5, { own: { frozen: true, wakes: 9, lit: true } }), { who: "cuckoo", x: 6, y: 3.4, z: -125, after: 3, left: 0 }],
  },
  { id: "b-reveal", part: P.theatre, after: "b-limelight", idea: "The great curtain rises, and beyond everything stands the Great Clock. High above the way hang the crosses that all strings run to.", says: "The great curtain rises on the clock—and the strings above.", until: { reach: S.curtain + 3 }, then: { removes: ["curtain"] } },
  { id: "b-pendulums", part: P.walk, at: S.walk, idea: "Three pendulums cross a bridge that climbs and bends, each a beat behind the last.", says: "Time the brass pendulums—wait for the swing, then sprint across.", until: { reach: S.terrace - 6 } },
  {
    id: "b-lured", part: P.walk, at: S.walk + 5, idea: "Two latches hold the gate at the head of the bridge, and spring when a pendulum strikes a nightmare.", says: "Two latches lock the gate—lure nightmares into the swinging pendulums.",
    first: { adds: ["gate-walk"] }, until: { flag: "pendulum-latches" }, then: { removes: ["gate-walk"] },
    comes: [{ who: "teeth", x: -4, z: -88.4, after: 0.8 }, hussar(-7, -87.6, { after: 1.6 }), { who: "teeth", x: -5, z: -86, after: 3.4 }],
  },
  {
    id: "b-duel", part: P.walk, at: S.terrace + 1, after: "b-lured", idea: "A Tin Hussar duels on the terrace while the doors of two tall cuckoo houses fly open.", says: "Let the hussar wind down after charging—shoot his back key.",
    first: { adds: ["gate-duel"] }, then: { removes: ["gate-duel"] },
    comes: [hussar(-22, -88), { who: "cuckoo", x: -21, y: 8.6, z: -82.4, after: 3 }, { who: "cuckoo", x: -17, y: 8.6, z: -91.8, after: 6 }, { who: "stitcher", x: -23, z: -83, after: 9, left: 2 }],
  },
  {
    id: "b-jacks", part: P.bench, at: S.bench + 3, after: "b-duel", idea: "Three jack-in-the-boxes crank themselves up and strike along red lanes, until he jams the crank of each.", says: "Shoot each spinning crank to jam its jack-in-the-box for good.",
    first: { adds: ["gate-bench"] }, until: { flag: "boxes-jammed" }, most: 4,
    comes: [{ who: "clacker", x: -41.5, z: -80 }, hussar(-33.6, -74.6), { who: "stitcher", x: -40, z: -71.4, after: 4, left: 2 }, hussar(-41.4, -83, { after: 9, left: 1 })],
  },
  {
    id: "b-rehearsal", part: P.bench, after: "b-jacks", idea: "Two Hussars march in step between the mask flats: whoever is wound up too far whirls through the other. On the shelf behind them stands a row of nesting dolls, and one has turned round.", says: "Shoot a hussar's spinning key to send him whirling through the rest.",
    then: { removes: ["gate-bench"] },
    comes: [hussar(-34, -76), hussar(-39.6, -72.8, { after: 0.8 }), { who: "cuckoo", x: -36, y: 6.4, z: -91, after: 5 }],
  },
  {
    id: "b-paper", part: P.bench, at: S.gallery + 1, after: "b-rehearsal", idea: "Paper screens cross the gallery: a shadow tells who waits behind, a soldier or a laughing head, and three shots tear them.", says: "Read the shadows behind each paper screen—three shots tear it.",
    first: { adds: ["gate-paper"] }, then: { removes: ["gate-paper"] },
    comes: [hussar(-16.6, -73.4, { heading: -Math.PI / 2, own: { frozen: true, wakes: 4.5 } }), { who: "cuckoo", x: -7.5, y: 6, z: -69, after: 5 }, { who: "clacker", x: -2.6, z: -69, after: 7, left: 1 }],
  },
  { id: "b-still", part: P.bench, at: S.steps, after: "b-paper", idea: "The carousel stands still in the moonlight, with a heart and a star inside its ring.", says: "The painted carousel stands frozen in moonlight—for now.", until: { reach: S.ring + 11 } },
  {
    id: "b-gallop", part: P.carousel, after: "b-still", idea: "The carousel wakes: its horses gallop round, and ride down whoever stands on their track.", says: "Clear the track! Fight inside the ring or outside the rail.", then: { removes: ["gate-west"] }, most: 7,
    comes: [
      { who: "crone", x: 31, z: -68 }, { who: "teeth", x: 24, z: -77.4, after: 0.5 }, hussar(30, -56, { after: 1 }), { who: "teeth", x: 34, z: -62, after: 4 },
      hussar(17, -74, { after: 7, left: 3 }), { who: "teeth", x: 15, z: -60, after: 8, left: 3 }, hussar(31, -74, { after: 10, left: 3 }),
      { who: "crone", x: 31, z: -68, after: 5, left: 4 },
    ],
  },
];

const SECOND: readonly Beat[] = [
  { id: "b-slack", part: P.carousel, at: S.station - 8, after: "b-gallop", idea: "Behind the bars of the pier the wooden hand hangs limp: its string runs away over the void to a great key far in the west. The gate to the toy station opens.", says: "The wooden hand hangs limp—follow its string west to the station.", until: { reach: S.station + 1 } },
  {
    id: "b-first-doll", part: P.carousel, at: S.station + 2, after: "b-slack", idea: "A single nesting doll stands behind the luggage scales. It falls open into two, and each of these into two again: the first meeting, with nobody else there.", says: "Crack one open and two more step out—never turn your back.",
    comes: [{ who: "nestdoll", x: 49.6, z: -64.4, heading: 0.4, own: { stands: true, wakes: 7 } }],
  },
  {
    id: "b-train", part: P.carousel, at: S.train - 4, after: "b-first-doll", idea: "A clockwork train carries him off on two open wagons. At three little halts passengers stand like toys, and whoever he has not shot from the wagon climbs on.", says: "Pick off the waiting passengers before they board your train!",
    first: { adds: ["gate-west"] }, until: { reach: S.paint - 7 }, most: 4,
    comes: [
      { who: "teeth", x: 65.2, y: 5.1, z: -75.4, after: HELD }, { who: "teeth", x: 66.8, y: 5.1, z: -76.2, after: HELD }, { who: "clacker", x: 72.4, y: 4.1, z: -80, after: HELD }, { who: "cuckoo", x: 79, y: 5.6, z: -90.6, after: HELD },
    ],
  },
  { id: "b-tunnel", part: P.carousel, at: S.train + 31, after: "b-first-doll", idea: "The line dips through a tunnel of leaning books. It is dark but for his own light, and rows of wooden heads without faces look down from the shelves.", says: "Rows of blank wooden heads stare down from the bookshelves.", until: { reach: S.paint - 7 } },
  {
    id: "b-line", part: P.shop, at: S.paint + 1, idea: "Blank dolls ride past under a row of brushes, and each that gets a face wakes up. Three amber paint pots feed the brushes: break them, and the line stands still.", says: "Shatter all three amber paint pots before more dolls wake up!",
    first: { adds: ["gate-shop"] }, most: 7,
    comes: [
      { who: "nestdoll", x: 80.3, z: -119, heading: Math.PI / 2, after: HELD }, { who: "nestdoll", x: 80.3, z: -119, heading: Math.PI / 2, after: HELD },
      { who: "stitcher", x: 91, z: -113.6, after: 1.5 }, { who: "clacker", x: 94, z: -121, after: 4 }, { who: "stitcher", x: 81.4, z: -112.4, after: 9, left: 4 }, { who: "clacker", x: 94.6, z: -111.6, after: 11, left: 4 },
      { who: "stitcher", x: 91, z: -113.6, after: 6.5, left: 4 },
    ],
  },
  {
    id: "b-varnish", part: P.shop, after: "b-line", idea: "The broken pots have run out over the floor. On the wet colour nobody can stop: a Hussar who charges there slides on and into whatever stands in his way.", says: "Spilled paint slicks the floor—let charging hussars skid out of control.",
    then: { removes: ["gate-shop"] }, most: 7,
    comes: [
      hussar(92.4, -120.4, { own: { only: "charge" } }), hussar(80.6, -125.6, { after: 0.8 }), { who: "teeth", x: 91, z: -111.4, after: 2 }, { who: "teeth", x: 82, z: -112.4, after: 4 },
      { who: "nestdoll", x: 94.6, z: -126, after: 6, left: 3 }, hussar(81.4, -112.4, { after: 8, left: 3 }), { who: "teeth", x: 94.6, z: -111.6, after: 9, left: 4 }, hussar(94.6, -126, { after: 13, left: 3 }),
      hussar(92.4, -120.4, { after: 5, left: 4 }), hussar(80.6, -125.6, { after: 5.8, left: 4 }),
    ],
  },
  { id: "b-tins", part: P.shop, at: S.tins, after: "b-varnish", idea: "Three open paint tins stand in the night like stepping stones: he leaps from lid to lid while each one sinks slowly under his weight.", says: "Don't linger—the paint tins sink fast beneath your boots.", until: { reach: S.house - 5 } },
  { id: "b-at-home", part: P.house, at: S.house - 0.8, idea: "The doll’s house: for the first time table, kettle and chair fit him. The long wall towards the void is missing, and outside a huge painted eye goes slowly past.", says: "Everything is your size here. That's the worst part.", until: { reach: S.house + 11 } },
  {
    id: "b-mouseholes", part: P.house, at: S.house + 15.5, after: "b-at-home", idea: "Between kitchen and parlour the wall has mouse holes. The large doll must take the door; what is small enough runs through the holes and comes from the other side.", says: "Big dolls need the doorway—small ones slip through the mouseholes.",
    first: { adds: ["gate-stair"] }, then: { removes: ["gate-stair"] }, most: 7,
    comes: [
      { who: "nestdoll", x: 101, z: -61.4, y: ground }, { who: "teeth", x: 96.6, z: -79.4, y: ground, after: 1 }, { who: "teeth", x: 103.6, z: -78, y: ground, after: 1.8 }, { who: "latchjaw", x: 103.6, z: -63, y: ground, after: 4, left: 4 },
      { who: "nestdoll", x: 98, z: -80, y: ground, after: 8, left: 4, own: { size: "middle" } }, { who: "teeth", x: 104, z: -79, y: ground, after: 9, left: 4 }, { who: "latchjaw", x: 98, z: -61, y: ground, after: 12, left: 4 }, { who: "nestdoll", x: 103, z: -80, y: ground, after: 13, left: 4, own: { size: "middle" } },
      { who: "nestdoll", x: 101, z: -61.4, y: ground, after: 5, left: 4, own: { size: "middle" } }, { who: "teeth", x: 96.6, z: -79.4, y: ground, after: 6, left: 4 },
    ],
  },
  {
    id: "b-folding-stair", part: P.house, at: S.stair - 2, after: "b-mouseholes", idea: "Every few seconds the steps clap flat with a rattle and the stair is a slide: whoever is on it, he or they, goes down to the bottom.", says: "Climb when the treads lock flat—they collapse into a slide.",
    until: { reach: S.nursery + 0.5 }, comes: [{ who: "clacker", x: 107.4, y: upper, z: -76.4, after: 1 }],
  },
  {
    id: "b-humps", part: P.house, at: S.nursery + 1, after: "b-folding-stair", idea: "Three beds in the nursery, each with a hump under the blanket. Two of them breathe, and the third is a pillow with a star before it.", says: "Three tucked-in beds—only two of them are breathing.",
    first: { adds: ["gate-nursery"] }, then: { removes: ["gate-nursery"] }, most: 7,
    comes: [
      { who: "tucked", x: 97.4, z: -83, y: upper }, { who: "cuckoo", x: 100, z: -86.6, y: upper + 3, after: 1.5 }, { who: "tucked", x: 105, z: -83, y: upper, after: 2.5 }, { who: "nestdoll", x: 96.6, z: -76, y: upper, after: 4, own: { size: "small" } }, { who: "nestdoll", x: 107.6, z: -84.6, y: upper, after: 4.6, own: { size: "small" } },
      { who: "cuckoo", x: 104, z: -86.6, y: upper + 3, after: 8, left: 4 }, { who: "nestdoll", x: 96.4, z: -79, y: upper, after: 10, left: 4, own: { size: "middle" } }, { who: "nestdoll", x: 107.6, z: -80, y: upper, after: 12, left: 4, own: { size: "middle" } },
      { who: "nestdoll", x: 100, z: -76, y: upper, after: 6, left: 4, own: { size: "small" } }, { who: "cuckoo", x: 100, z: -86.6, y: upper + 3, after: 6.5, left: 4 },
    ],
  },
  { id: "b-window", part: P.house, at: S.window + 3, after: "b-humps", idea: "The bedroom is open to the night: far off the carousel stands dark, the limp hand beside it, and behind both the Great Clock shows almost ten. A heart lies on the sill.", says: "Nearly ten on the Great Clock—and the hand still hangs slack.", until: { reach: S.works - 3 } },
  { id: "b-barrel", part: P.works, at: S.works + 4, idea: "The bridge is the barrel of a giant music box. Rows of brass pins come over it one after another, each row with one gap, and each plays a note as it passes the comb.", says: "Slip through the missing pin in each turning brass row.", until: { reach: S.key - 3 } },
  {
    id: "b-wind", part: P.works, at: S.key + 2, after: "b-barrel", idea: "The key only turns while he stands on its plate, and runs back when he is driven off. They come from both sides to push him down; four turns wind the whole works.", says: "Hold the key plate steady for four full turns to wind it.",
    first: { adds: ["gate-key"] }, until: { flag: "wound" }, then: { removes: ["gate-key"] }, most: 7,
    comes: [
      hussar(55.4, -45), { who: "teeth", x: 69.6, z: -36.6, after: 1 }, { who: "cuckoo", x: 62, z: -31.6, y: 11.6, after: 2 }, hussar(68, -46, { after: 3.5 }), { who: "teeth", x: 56, z: -45, after: 5 }, { who: "latchjaw", x: 56, z: -36, after: 6 },
      { who: "cuckoo", x: 69, z: -45, y: 11.6, after: 8 }, hussar(55.4, -45, { after: 9 }), { who: "teeth", x: 62, z: -47.6, after: 10 }, { who: "latchjaw", x: 68.6, z: -36, after: 13 }, hussar(68, -46, { after: 14 }), { who: "teeth", x: 56, z: -36, after: 16 }, hussar(55.4, -45, { after: 19 }), { who: "cuckoo", x: 62, z: -31.6, y: 11.6, after: 20 },
      hussar(55.4, -45, { after: 5, left: 4 }), { who: "teeth", x: 69.6, z: -36.6, after: 6, left: 4 }, { who: "cuckoo", x: 62, z: -31.6, y: 11.6, after: 7, left: 4 },
    ],
  },
  { id: "b-tune", part: P.works, at: S.ribbon - 1, after: "b-wind", idea: "He goes down the long punched ribbon of the tune he has wound. Its holes light up in time under his feet, the hand rises on its string, and the carousel begins to turn, the wrong way round.", says: "The music plays backward—and the wooden hand begins to rise.", first: { removes: ["gate-ribbon"] }, until: { reach: S.ribbon + 13 } },
  {
    id: "b-major", part: P.backwards, at: S.again - 1, idea: "The carousel again, its roof in rags and its lamps red, the horses galloping backwards and faster. A Hussar in gold braid charges across their track: led into their way he lies there, and then every shot counts.", says: "Lure the Drum Major onto the track—let his horses trample him.",
    first: { adds: ["gate-ribbon", "gate-west"] }, then: { removes: ["gate-gallop"] }, most: 7,
    comes: [
      hussar(17, -74), { who: "crone", x: 24, z: -53.6, after: 2 }, { who: "nestdoll", x: 12.6, z: -61, after: 4 }, { who: "cuckoo", x: 24, z: -78, y: 9.6, after: 6 },
      { who: "nestdoll", x: 31, z: -75, after: 14, left: 4 }, { who: "cuckoo", x: 34, z: -60, y: 9.6, after: 16, left: 4 }, { who: "crone", x: 14, z: -72, after: 18, left: 3 },
      { who: "cuckoo", x: 14, y: 9.6, z: -60, after: 9, left: 4 },
    ],
  },
  { id: "b-hand", part: P.backwards, at: S.pier - 1, after: "b-major", idea: "The open wooden hand, wound up by himself this time, carries him through the night past the face of the clock.", says: "Step onto the wooden hand—it's wound and ready to carry you.", until: { reach: S.quay } },
  { id: "b-face", part: P.backwards, at: S.hand + 25, after: "b-major", idea: "Halfway across the clock strikes, the hand stops for a breath, and over the lit dial goes the shadow of something large that hangs on strings.", says: "A vast shadow on strings drifts across the lit clockface.", until: { reach: S.quay } },
  {
    id: "b-quay", part: P.dominoes, at: S.quay + 1.5, after: "b-hand", idea: "On the quay a Hussar stands like a toy before ten dominoes, his back to the hand, and a Hair-Locket behind him draws the hurt ones to itself.", says: "Smash the ticking locket first—it mends every wounded puppet.", most: 6,
    comes: [
      hussar(-38.4, -53.6, { heading: -1.5, own: { frozen: true, wakes: 4 } }), { who: "locket", x: -37.6, z: -48.4, after: 1 }, { who: "cuckoo", x: -36, z: -59.5, y: 5.6, after: 2.5 }, hussar(-32.2, -56.6, { after: 4 }),
      { who: "cuckoo", x: -30, z: -50, y: 5.6, after: 7, left: 3 }, hussar(-38.8, -56.6, { after: 9, left: 3 }),
      hussar(-38.4, -53.6, { after: 5, left: 4 }),
    ],
  },
  { id: "b-dominoes", part: P.dominoes, after: "b-quay", idea: "He leans on the first domino, and they fall, one after another, and lie as a bridge.", says: "Press against the first domino—one push builds your bridge.", until: { flag: "dominoes-lie" } },
  {
    id: "b-file", part: P.dominoes, at: S.dominoes + 5, after: "b-dominoes", idea: "The fallen dominoes are a bare spine over the void, and Cuckoos dive at whoever crosses it.", says: "Don't stop to fight on the dominoes—sprint straight across!", until: { reach: S.hall - 1 },
    comes: [{ who: "cuckoo", x: -22, y: 5.4, z: -44 }, { who: "cuckoo", x: -14, y: 5, z: -31, after: 1.5 }, { who: "cuckoo", x: -20, y: 5.4, z: -30, after: 3.5 }],
  },
  {
    id: "b-bell-hall", part: P.dominoes, at: S.hall + 1, after: "b-file", idea: "A Hussar charges under the bells, across the widest pendulum of all. The gate to the clock stands before him, and stays shut.", says: "The clock gate stays sealed—mind the great pendulum overhead.",
    first: { adds: ["arena-gate"] }, most: 6,
    comes: [
      hussar(-4, -24), { who: "cuckoo", x: 5, z: -27, y: 3.5 }, { who: "clacker", x: 4, z: -20, after: 1.5 }, hussar(4.6, -38.4, { after: 4 }),
      { who: "chimekeeper", x: -4, z: -20, after: 7, left: 3, own: { first: "cogs" } }, { who: "cuckoo", x: -5, z: -36, y: 3.5, after: 8, left: 3 }, hussar(4, -20, { after: 10, left: 3 }),
      hussar(-4, -24, { after: 5, left: 4 }),
    ],
  },
];

const THIRD: readonly Beat[] = [
  { id: "b-trap", part: P.dominoes, at: S.hall + 6, after: "b-bell-hall", idea: "It is a stage after all: the boards behind the hall are a trap, and sink with him, slowly and creaking, out of sight of the clock.", says: "The stage trapdoor is sinking beneath your boots.", until: { reach: S.trap + 6.4 } },
  { id: "b-waves", part: P.sea, at: S.sea - 1, idea: "The sea behind the theatre: five rows of cut-out waves slide to and fro on rollers. Each has one gap, and a wave that meets him or them sweeps them along.", says: "Cut-out waves slide past—thread the gap in each rolling row.", until: { reach: S.pits - 3 } },
  {
    id: "b-pits", part: P.sea, at: S.pits - 2, after: "b-waves", idea: "Two of the dark places in the paper sea walk. A Well-Crawler swallows whoever is thrown against its rim, and a wave throws well.", says: "Watch the painted sea—two of those dark holes are alive.",
    first: { adds: ["gate-ship"] }, then: { removes: ["gate-ship"] }, most: 7,
    comes: [
      { who: "wellwalker", x: -0.6, z: -81 }, { who: "teeth", x: 10.6, z: -78, after: 0.6 }, { who: "wellwalker", x: 10, z: -84, after: 1.2 }, { who: "teeth", x: 6, z: -85.4, after: 1.8 }, { who: "teeth", x: 11.6, z: -77, after: 3 },
      { who: "nestdoll", x: 5, z: -84.6, after: 6, left: 5 }, { who: "teeth", x: 0, z: -85, after: 8, left: 5 }, { who: "teeth", x: 11, z: -84, after: 9, left: 5 },
      { who: "teeth", x: -0.6, z: -78, after: 5, left: 4 }, { who: "teeth", x: 10.6, z: -78, after: 5.6, left: 4 },
    ],
  },
  {
    id: "b-cannon", part: P.sea, at: S.ship + 4.5, after: "b-pits", idea: "On the deck a toy cannon turns slowly from side to side. A shot at its amber fuse fires it along the line in which it points just then.", says: "Wait for the cannon to aim, then shoot its amber fuse.",
    first: { adds: ["gate-mole"] }, then: { removes: ["gate-mole"] }, most: 7,
    comes: [
      hussar(-2.6, -100.4), { who: "teeth", x: 2.6, z: -101.6, after: 0.8 }, { who: "winder", x: -1, z: -101.6, after: 2 }, { who: "teeth", x: -4, z: -97, after: 2.6 }, hussar(2.8, -101.6, { after: 4 }),
      { who: "teeth", x: 2.8, z: -90.4, after: 6, left: 3 }, { who: "teeth", x: -4, z: -89.8, after: 7, left: 3 }, hussar(-3.6, -101, { after: 9, left: 3 }),
      hussar(-2.6, -100.4, { after: 5, left: 4 }), { who: "teeth", x: 2.6, z: -101.6, after: 5.8, left: 4 },
    ],
  },
  { id: "b-model", part: P.sea, at: S.mole + 4, after: "b-cannon", idea: "Before the cellar stands a model of this whole theatre with a lamp in it, and in the model a small man in a blue coat who moves when he moves. A star lies beside it.", says: "Inside the tiny model theatre, a figure in blue mirrors you.", until: { reach: S.cellar - 2 } },
  {
    id: "b-thunder", part: P.cellar, at: S.cellar + 1, idea: "Here thunder is made: iron balls run down three wooden troughs across the cellar, one after another, and roll over whoever stands in the way.", says: "Listen for the rumble—step between the chutes before the iron rolls.",
    first: { adds: ["gate-back"] }, then: { removes: ["gate-back"] }, most: 7,
    comes: [
      { who: "latchjaw", x: 8, z: -131 }, hussar(21, -130.4, { after: 0.8 }), { who: "clacker", x: 6.4, z: -130.6, after: 2 }, hussar(6.4, -125.6, { after: 4 }),
      { who: "latchjaw", x: 22, z: -126, after: 7, left: 3 }, { who: "clacker", x: 14, z: -135.2, after: 8, left: 3 }, hussar(21, -130.4, { after: 10, left: 3 }),
      { who: "latchjaw", x: 8, z: -131, after: 5, left: 4 },
    ],
  },
  { id: "b-sandbags", part: P.cellar, at: S.back + 2, after: "b-thunder", idea: "The way up behind the scenery. Sandbags fall on the ramp, each where a round shadow grows; at its head a hole in the canvas shows the clock again.", says: "Sandbags drop from the rigging—dodge every widening shadow.", until: { reach: S.flats - 1 } },
  {
    id: "b-scene", part: P.cellar, at: S.flats + 2, after: "b-sandbags", idea: "Backs of painted flats in grooves. A small bell rings, they all slide, and the room is another room: who was behind canvas stands before him, and his cover is gone.", says: "When the stage bell chimes, the scenery slides—watch your cover.",
    first: { adds: ["gate-hooks"] }, then: { removes: ["gate-hooks", "wing-door"] }, most: 7,
    comes: [
      { who: "clacker", x: 12, z: -153.6 }, { who: "stitcher", x: 19, z: -146, after: 0.8 }, { who: "nestdoll", x: 28, z: -153.6, after: 3 }, { who: "clacker", x: 31, z: -147, after: 4 },
      { who: "stitcher", x: 3, z: -147, after: 7, left: 4 }, { who: "nestdoll", x: 8, z: -149.6, after: 9, left: 4 }, { who: "clacker", x: 20, z: -149.6, after: 10, left: 4 },
      { who: "clacker", x: 12, z: -153.6, after: 5, left: 4 },
    ],
  },
  { id: "b-hooks", part: P.wings, at: S.hooks + 3, idea: "The wings where he woke, from the other side: every hook is empty now, and on the one that was free from the beginning hang four strings in his size.", says: "Every hook is bare—save the one holding strings in your size.", first: { adds: ["curtain"] }, until: { reach: S["again-stage"] + 0.5 } },
  {
    id: "b-benefit", part: P.wings, at: S["again-stage"] + 3, after: "b-hooks", idea: "The same stage, before a full house of puppets. This time the limelight goes after him: whoever stands in it is struck harder, he too, so he leads it over them and steps out.", says: "The spotlight tracks you now—sweep its beam across the puppets.",
    first: { adds: ["gate-wings"] }, most: 7,
    comes: [
      { who: "winder", x: 8, z: -129 }, hussar(17, -121.4, { after: 0.8 }), { who: "cuckoo", x: 6, z: -124, y: 3.6, after: 2 }, hussar(22, -134, { after: 4 }), { who: "nestdoll", x: 5, z: -134, after: 6 },
      hussar(4, -121.4, { after: 10, left: 4 }), { who: "nestdoll", x: 22, z: -121, after: 12, left: 4 }, { who: "cuckoo", x: 22, z: -124, y: 3.6, after: 14, left: 4 },
      { who: "winder", x: 8, z: -129, after: 5, left: 4 }, hussar(17, -121.4, { after: 5.8, left: 4 }),
    ],
  },
  { id: "b-cloud", part: P.wings, after: "b-benefit", idea: "A painted cloud on ropes comes down to fetch the hero, as it does at the end of every old play, and lifts him out through the open roof.", says: "A painted stage cloud lowers to lift you into the rafters.", first: { adds: ["cloud"] }, until: { reach: S.above - 1 } },
  { id: "b-above", part: P.wings, at: S.above + 2, after: "b-cloud", idea: "He stands on the crosses that he has seen since the curtain rose. Below him lies the whole way, bridge, bench, carousel and hand, and nobody holds the strings.", says: "Every string from the stage below ends right at your feet.", until: { reach: S.knots } },
  {
    id: "b-knots", part: P.crosses, at: S.knots + 1.2, idea: "Up here even nightmares hang on strings, from something higher still. An amber knot sits above each head: shot through, it drops its puppet into the night.", says: "Shoot the amber knots overhead to cut their puppets loose.",
    first: { adds: ["gate-cross"] }, then: { removes: ["gate-cross"] }, most: 7,
    comes: [
      hussar(-9.6, -86), { who: "teeth", x: -2, z: -85.4, after: 0.4 }, hussar(-5, -84, { after: 1.2 }), { who: "teeth", x: -11, z: -89.6, after: 1.8 }, { who: "crone", x: -8.4, z: -84.2, after: 2.5 }, { who: "teeth", x: -2, z: -93, after: 4 },
      hussar(-10, -94, { after: 6, left: 4 }), { who: "teeth", x: -11.4, z: -87, after: 7, left: 4 }, { who: "crone", x: -6, z: -83.6, after: 9, left: 4 }, hussar(-1.4, -87, { after: 10, left: 4 }),
      hussar(-9.6, -86, { after: 5, left: 4 }), { who: "teeth", x: -2, z: -85.4, after: 5.4, left: 4 },
    ],
  },
  {
    id: "b-spool", part: P.crosses, at: S.spool + 1, after: "b-knots", idea: "On the second cross a great reel winds the strings in. The floor round it turns, and every few seconds the threads on it pull everybody one step nearer to the drum.", says: "The spool reels everything inward—fight the pull toward the drum.", most: 7,
    comes: [
      { who: "stitcher", x: -8, z: -60 }, { who: "cuckoo", x: -16, z: -58, y: 18.6, after: 1.2 }, { who: "nestdoll", x: -12, z: -58.4, after: 2 }, { who: "stitcher", x: -17, z: -62, after: 5 }, { who: "cuckoo", x: -6, z: -66, y: 18.6, after: 6 },
      { who: "nestdoll", x: -12, z: -70, after: 10, left: 4 }, { who: "stitcher", x: -7, z: -64, after: 11, left: 4 },
      { who: "stitcher", x: -8, z: -60, after: 5, left: 4 },
    ],
  },
  { id: "b-last-string", part: P.crosses, at: S.lowered - 5, after: "b-spool", idea: "The last string lets him down out of the dark into the bell hall, slowly, turning a little, as the Marionette will be let down after him.", says: "One last rigging rope lowers you back to the bell hall.", until: { reach: S.call - 0.4 } },
  {
    id: "b-curtain-call", part: P.crosses, at: S.call, after: "b-last-string", idea: "The last call: Teeth, a Phone, a Hussar and the largest doll before the portcullis, with the wandering limelight and the pendulum to use against them.", says: "Final curtain call—use the wandering limelight and swinging pendulum.",
    then: { removes: ["arena-gate"] }, most: 7,
    comes: [
      { who: "teeth", x: -3, z: -20 }, { who: "phone", x: 2.6, z: -16.5, after: 0.4 }, hussar(-3.6, -18, { after: 0.8 }), { who: "teeth", x: 4, z: -22, after: 1.6 }, { who: "nestdoll", x: 0, z: -17, after: 3 },
      hussar(4, -38, { after: 6, left: 5 }), { who: "teeth", x: -4, z: -38, after: 7, left: 5 }, { who: "nestdoll", x: -3, z: -37, after: 12, left: 4 }, hussar(-3.6, -18, { after: 14, left: 4 }),
      { who: "teeth", x: -3, z: -20, after: 5, left: 4 }, { who: "teeth", x: 2.6, z: -16.5, after: 9, left: 4 },
    ],
  },
  { id: "b-hush", part: P.midnight, at: S.hush - 0.4, idea: "The bells hang still, the gate goes up without a sound, and a heart and a star lie on the threshold of the clock face.", says: "The bells fall silent—the clock strikes twelve in seconds.", until: { reach: S.gate } },
  {
    id: "b-midnight", part: P.midnight, at: S.gate + 0.2, after: "b-hush", idea: "The portcullis seals, the clock strikes twelve, and the Marionette descends into the arena.",
    first: { adds: ["arena-gate"] },
    until: { flag: "marionette-fell" },
    // `rules.step` / `finishMidnight` spawns the boss at `MIDNIGHT.rises` so it never doubles up.
    comes: [{ who: "marionette", x: MIDNIGHT.boss.x, z: MIDNIGHT.boss.z, heading: Math.PI, after: HELD }],
  },
];
export const BEATS: readonly Beat[] = [...FIRST, ...SECOND, ...THIRD];
