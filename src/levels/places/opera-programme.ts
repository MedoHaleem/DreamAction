import { BROKEN } from "../bars";
import { FOES } from "../foes";
import { meeting } from "../meets/opera";
import type { Arrival, Beat, FoeName, Spot } from "../world";
import { RIM, TOP } from "./opera-above";
import { ISLAND, STALLS } from "./opera-below";
import { GLASS_DOOR, SHIP } from "./opera-beyond";
import { BURST, DANCE, FLATS, FORESTS, HOUSE, LIFT_GATE, PIT, round, S } from "./opera-plan";

/**
 * The programme of the night, number by number. Two kinds of players in most of them, three in the hard ones; whoever plays
 * makes him do something that the others do not. After every hard number comes a room in which nobody plays.
 */
export const beats: Beat[] = [];
/** Marks on the floor for the numbers of the programme, where late players may come in as well. */
export const STANDS: Record<string, readonly Spot[]> = {};
let last: string | undefined;

type Player = readonly [who: FoeName, mark: number, own?: Record<string, unknown>];
interface More {
  first?: readonly string[];
  then?: readonly string[];
  until?: Beat["until"];
  /** Its curtain stays down as it ends: something else takes it away. */
  keeps?: boolean;
  /** It has no curtain of its own. */
  open?: boolean;
  /** How many may be left of a line before the next one joins; 2 when left out. */
  left?: number;
  /** Seconds from one line to the next; 3.5 when left out. */
  pace?: number;
}
const spots = (y: number, ...all: readonly (readonly [number, number])[]): Spot[] => all.map(([x, z]) => ({ x, y, z }));
const about = (c: { x: number; z: number }, y: number, ...all: readonly (readonly [deg: number, r: number])[]): Spot[] => all.map(([deg, r]) => round(c, r, deg, y));

/** One number: who plays, line by line, and on which marks. */
function concert(id: string, part: number, at: number, idea: string, says: string, stands: readonly Spot[], lines: readonly (readonly Player[])[], more: More = {}): void {
  STANDS[id] = stands;
  const comes = lines.flatMap((line, row) => line.map(([who, mark, own]): Arrival => {
    const { x, y, z } = stands[mark]!;
    // The Lustre lets itself down out of the dark, unless it hangs there like any other lamp.
    const up = typeof own?.y === "number" ? own.y : who === "lustre" ? null : y + (FOES[who].tune.flies ? 1.8 : 0);
    return { who, x, z, ...(id !== "crossbeat" && up !== null && { y: up }), ...(own && { own }), ...(row && { after: row * (more.pace ?? 3.5), left: more.left ?? (part < 5 ? 3 : 5) }) };
  }));
  const silk = more.open ? [] : [`silk-${id}`];
  beats.push({ id, part, at, ...(last && { after: last }), idea, says, comes, most: 6, ...(more.until && { until: more.until }), first: { adds: [...silk, ...(more.first ?? [])] }, then: { removes: [...(more.keeps ? [] : silk), ...(more.then ?? [])] } });
  last = id;
}
/** Something that happens on the way, or a place where nothing does. */
function passage(id: string, part: number, at: number, idea: string, says: string, until: NonNullable<Beat["until"]>, more: Partial<Beat> = {}): void {
  beats.push({ id, part, at, ...(last && { after: last }), idea, says, until, ...more });
  last = id;
}

// ---------- Overture and gallery ----------

concert("tempo", 0, S.foyer + 1, "A metronome keeps time around the box office, and a second one answers it, under a chandelier on an amber knot", "Shoot the chandelier's amber knot to drop it on them.",
  spots(0, [-5, 243], [-9, 235], [5, 247.5]), [[["metronome", 0]], [["metronome", 1], ["metronome", 2]]], { until: { flag: "tempo" } });
concert("breath", 0, S.stair + 5, "Horns blow across the horseshoe stair while he climbs it, and metronomes come down to meet him", "Horns sweep the grand stair—climb in the rests between blasts.",
  spots(3, [0, 274], [-6, 276], [6, 276], [0, 278]), [[["horn", 0], ["metronome", 1]], [["metronome", 2]]], { pace: 2 });
concert("duet", 0, S.landing + 1, "Two arms of the stair meet: a soloist behind a row of metronomes", "Break through the metronomes for a clear shot at the soloist.",
  spots(3, [-6.5, 279], [0, 279.6], [6.5, 279], [-7, 273.5], [7, 273.5]), [[["metronome", 0], ["horn", 1], ["metronome", 2]], [["horn", 3], ["horn", 4]]]);
concert("strings", 1, S.ring + 3, "Harps cut the curved balcony from wall to rail, and he has to come past them", "Don't linger among the harps—push past them to the curtain.",
  about(HOUSE, 6, [205, 26.5], [210, 24], [211, 29], [189, 29]), [[["harp", 0], ["harp", 1], ["metronome", 2]], [["metronome", 3]]], { until: { flag: "strings" }, keeps: true });
passage("gap", 1, S.door - 8, "The great chandelier falls and takes a piece of the balcony with it, and its blow bursts a door in the wall", "The great chandelier is falling—step back from the balcony rail!", { flag: "gap" }, { then: { removes: ["piece", BURST, "silk-strings"] } });

// ---------- The first detour ----------

passage("box-numbers", 1, S.boxes, "Behind the boxes somebody knocks on the numbered doors from inside, one after the other, and nobody comes out", "The gap is too wide—find a lower route through the boxes.", { reach: S.salonSteps + 6 });
concert("cold-supper", 1, S.salon + 2, "Supper is laid in the interval: long tables for cover, and silver covers that are not covers", "Intermission supper is laid—watch the silver domes for movement.",
  spots(3, [-57.6, 311.8], [-64.4, 311.4], [-62.4, 319], [-52, 305.4], [-65, 304.6]), [[["cloche", 0], ["cloche", 1]], [["horn", 2], ["cloche", 3]]]);
concert("lamps-down", 2, S.lamps + 5, "Lamps let down to be cleaned, and one of them puts its feet on the ground: the Lustre, alone", "One chandelier walks on its own—shatter the crystal beneath it.",
  spots(3, [-57.4, 288.8]), [[["lustre", 0, { waits: 5.5, y: 4 }]]]);
passage("quarter-turns", 2, S.mirrors, "A hall of mirrors on pivots: on every third tick what was a wall becomes a way, and what was a way a wall", "Pivoting mirrors swap walls and doorways every third beat.", { reach: S.mirrors + 8.5 });
concert("on-three", 2, S.mirrors + 8, "The same hall with players in it: the glass that turns sweeps whoever leans on it off his feet", "Count three beats, then step clear of the turning mirrors.",
  spots(3, [-62, 262.4], [-50, 262.4], [-49, 270], [-63, 270], [-54, 270]), [[["metronome", 0], ["lustre", 4, { stays: { x: -56, z: 270, r: 3.2 } }]], [["horn", 1], ["drum", 2]], [["horn", 3]]], { left: 4, pace: 2 });
passage("prompters", 2, S.prompt + 8, "The prompters lean out of their niches as he comes past, and each whispers one word of the line that she forgot", "Each prompter whispers one fragment of the line she forgot.", { reach: S.dock - 2 });
passage("candelabra", 3, S.dock, "A stage barge under the foyer: candelabra rise from the water, and the red ones sweep over one half of its deck", "Board the barge—switch sides whenever a red candelabrum bows.", { flag: "candelabra" });
concert("props", 3, S.island + 1, "An island of drowned props, and one well among them that is not painted: whoever is thrown against its rim goes in", "That stone well is real—knock the nightmares over its rim.",
  about(ISLAND, -9, [60, 3.4], [150, 4.4], [20, 5], [330, 4.6]), [[["wellwalker", 0], ["horn", 1]], [["wellwalker", 0], ["horn", 2]], [["metronome", 3]]], { open: true, pace: 1.5 });
passage("locks", 3, S.ferry - 3, "The ferry hangs on a chain, and goes under three locks: each hangs on an amber knot, and what is shot too late scrapes over the deck", "Sever the ferry chain, then shoot each lock before impact.", { flag: "locks" });
concert("undertow", 3, S.landing2 + 9, "Something has swum after the ferry and climbs out behind him, while in front the sleeping double bass plucks its last string", "Something swam behind the ferry—watch your back at the landing!",
  spots(-9, [-4.4, 304.4], [4.6, 316.4]), [[["wellwalker", 0], ["harp", 1]]], { open: true });
concert("loose-leaves", 4, S.pit0 - 5, "The musicians' pit: lamp by lamp the stands light up, and small jaws fall out of the bars", "Each music stand wakes snapping jaws—clear them stand by stand.",
  spots(-3.5, [-3, 322], [0, 321.6], [3, 322.4], [6, 321.6], [9, 322], [11.6, 322.2]), [[["teeth", 0], ["teeth", 1], ["teeth", 2]], [["teeth", 3], ["teeth", 4], ["harp", 5]]]);
concert("applause", 4, S.stalls + 1, "The stalls he has looked down on: the audience claps, row after row, and the wave strikes him and the players alike", "Waves of applause sweep the rows—dodge through, trap them inside.",
  about(HOUSE, STALLS, [190, 15], [203, 20], [240, 20], [238, 12], [214, 11]), [[["drum", 0], ["drum", 2]], [["horn", 1], ["horn", 3]], [["lustre", 4], ["drum", 2]]], { open: true, left: 2 });
passage("crown", 4, S.crown - 6, "Four amber bolts hold the wreck of the great chandelier down: free of them it rises with him to the edge he could not reach", "Break the four amber bolts and ride the chandelier back up.", { reach: S.caught + 1 });
concert("downbeat", 4, S.caught + 1.5, "The balcony is a keyboard: red keys strike on the downbeat", "Red keys hammer on the downbeat—lure the harps onto them.",
  about(HOUSE, 6, [245, 24], [246, 29], [249.5, 26.5], [236, 23.2]), [[["harp", 0], ["harp", 1]], [["horn", 2], ["harp", 3]], [["horn", 0]]], { left: 4, pace: 2 });

// ---------- Under the stage, and the masquerade ----------

concert("fugue", 5, S.bend + 1, "Around the last bend, two keys at once with one open interval", "Two keys strike together—hold the safe interval and cut them down.",
  [...about(HOUSE, 6, [264, 24], [265, 29]), ...spots(6, [-26.5, 327], [-23.4, 324], [-29.6, 324])], [[["horn", 3], ["harp", 2]], [["horn", 4], ["harp", 0]], [["horn", 1]]]);
concert("roll", 5, S.deck + 1, "Drums charge across the rope deck between swinging sacks of sand", "Bait the drums into charging straight through the swinging sandbags.",
  spots(6, [-29, 347], [-34, 343], [-23.5, 347]), [[["drum", 0], ["horn", 2]], [["drum", 1]], [["drum", 2]]], { pace: 2.5 });
concert("crossbeat", 5, S.ride - 0.8, "The floor of the fight is a lift on its way down under the stage", "The stage lift is dropping—hold your ground until it lands.",
  spots(6, [-26, 362], [-34, 362], [-30, 362.6], [-34.4, 354], [-25.6, 354]), [[["horn", 2], ["harp", 1]], [["metronome", 0], ["metronome", 3], ["horn", 4]], [["metronome", 0], ["harp", 1]]], { first: [LIFT_GATE], until: { flag: "crossbeat" }, pace: 2 });
concert("countertime", 5, S.trap + 2, "Iron thunder rolls through two troughs in the floor, and bowls over whoever stands in them", "Iron balls thunder down the troughs—lure two drums into their path.",
  spots(-5, [-34.5, 380], [-28.5, 381.6], [-22, 373.5], [-35.6, 373.4], [-20.6, 367]), [[["drum", 0], ["drum", 2]], [["horn", 4], ["drum", 1]], [["horn", 3], ["drum", 0]]], { until: { flag: "countertime" }, pace: 2.5 });
concert("mask", 6, S.wardrobe + 1.5, "Masks look out of three mirrors among the costumes: the rails hide him from them, and them from him", "Use the costume racks for cover and shatter all three mirrors.",
  spots(0, [-24, 409], [-24.5, 401.4], [-36, 409.2]), [[["masque", 0], ["masque", 1], ["stitcher", 2]]], { until: { flag: "mask" } });
concert("unmasked", 6, S.dance + 4, "The dancing floor turns under everybody", "The ballroom floor spins—keep your footing until the waltz ends.",
  spots(0, [9, 409], [9, 401], [12.6, 405], [2, 417.6], [2, 392.4]), [[["masque", 0], ["drum", 2]], [["masque", 1], ["horn", 4]], [["metronome", 3]]], { until: { flag: "unmasked" }, pace: 2 });
concert("canon", 6, S.dance + 4, "Scenery rises out of the floor, which now turns the other way", "The floor reverses! Shelter behind the painted trees from the horns.",
  spots(0, [11, 412], [11, 398], [13, 405], [-3, 418], [-3, 392]), [[["horn", 0], ["horn", 1], ["masque", 2]], [["locket", 3], ["masque", 4]]], { pace: 1.5, first: FLATS.map(({ id }) => id), then: [...FLATS.map(({ id }) => id), GLASS_DOOR.id] });

// ---------- The second detour ----------

passage("behind", 7, S.behind + 0.5, "The way to the organ stays shut, and a mirror swings open: from behind, the mirrors are windows into the dark ballroom", "The organ curtain stays shut—slip through the swinging mirror door.", { reach: S.library - 1 });
concert("silence-please", 7, S.library + 1, "Something listens in the music library and gives every shot back, faster the more he has fired", "It echoes your gunfire—conserve your shots and use the bookshelves.",
  spots(0, [4, 448.6], [-8.6, 454], [8.6, 454]), [[["earhorn", 0], ["drum", 1]], [["drum", 2]]], { pace: 5 });
concert("staves", 7, S.library + 2, "The stacks run on rails like the lines of a stave: a shot at the amber brake sends one over whoever stands in its alley", "Shoot an amber brake to roll a bookcase—stay out of its lane!",
  spots(0, [8.6, 454], [-8.6, 454], [0, 448.6], [9, 443.6], [-4, 448.6]), [[["drum", 0], ["metronome", 2]], [["drum", 1], ["metronome", 3]], [["drum", 4], ["metronome", 2]]], { pace: 1.5 });
concert("dummies", 7, S.dummies + 3, "Coats and wooden heads in rows: the laugh comes from behind him, the blow from in front", "Don't trust your ears—watch which coat actually stirs.",
  spots(0, [-31, 448.6], [-35.6, 453], [-25.4, 453.6]), [[["clacker", 0], ["clacker", 1], ["horn", 2]], [["clacker", 2]]], { pace: 1.5 });
passage("boards", 8, S.sea - 1, "Rows of wooden waves roll from side to side: he walks in the troughs, and changes rows where two crests part", "Wait in the troughs and cross when two wave crests part.", { reach: S.ship });
concert("shipwreck", 8, S.ship + 1, "A painted ship in the middle of that sea: its deck tips from end to end, and everything loose slides along", "The ship pitches end to end—hold the high ground as they slide.",
  spots(SHIP.y, [-52.6, 421.4], [-47.2, 421.6], [-53, 427.6], [-47, 420.6], [-46.6, 428]), [[["drum", 0], ["horn", 1]], [["drum", 3], ["horn", 2]], [["drum", 4], ["horn", 1]], [["drum", 0]]]);
passage("noises", 8, S.noises, "The machines that make weather play by themselves as he goes past: rain in a drum, wind in a cloth", "Rain, wind, and thunder machines grind away with nobody at the cranks.", { reach: S.over });
passage("over-thunder", 8, S.over + 8, "He walks over the ceiling of the thunder room: boards leap up in the line in which a ball rolls below", "Watch the floorboards—iron thunder still rolls underneath your feet.", { reach: S.overEnd - 0.5 }, {
  comes: [{ who: "metronome", x: -30.6, y: 1.2, z: 377 }, { who: "metronome", x: -21.6, y: 1.2, z: 371.4, after: 1 }],
});
concert("listener", 9, S.store + 1, "The Ear-Horn of the house stands more than any other, but two weights hang over the store, and their knots light up while it stands below", "This Ear-Horn is armoured—lure it beneath a counterweight and shoot the knot.",
  spots(0, [-3.4, 383], [0.4, 369.6], [-13.8, 385.6]), [[["earhorn", 0], ["metronome", 1]], [["warder", 1], ["metronome", 2]], [["warder", 2]]], { pace: 2.5 });
passage("golden-stair", 9, S.revue, "A golden stair that leads up to nothing: from it he sees the glass rose from behind, and the empty stage through it", "Climb the golden stair toward the inverted ballroom overhead.", { reach: S.revue + 20 });
passage("encore", 9, S.revue + 22, "Every golden step sounds under his feet: the stair knows her aria by heart, and breaks off one note before its end", "Each step sings her aria—breaking off just before the final note.", { reach: S.overhead - 1 });
concert("limelight", 10, S.overhead + 5, "The ballroom on its own ceiling, dark but for one beam that goes round: only whoever stands in it can be hurt fully", "Strike them inside the sweeping spotlight—the shadows shield them.",
  about(DANCE, 9, [200, 11.5], [330, 11.5], [270, 4], [90, 11.5]), [[["masque", 0], ["warder", 2], ["horn", 1]], [["masque", 3], ["warder", 0]], [["horn", 1], ["warder", 1]]], { pace: 1.5 });
/** Each of the last lamps keeps to its own third of the floor, so that no two of them hang behind one another. */
const OWN = [210, 320, 90].map((deg) => ({ ...round(DANCE, 8.6, deg), r: 3.6 }));
concert("last-lamps", 10, S.overhead + 6, "The beam goes out, and the only light left is that of three Lustres: every one that falls makes the room safer and darker", "Three chandeliers remain—snuff them out one by one.",
  about(DANCE, 9, [210, 9.5], [320, 9.5], [90, 9], [150, 12.4], [30, 12.4]), [[["lustre", 0, { stays: OWN[0] }], ["horn", 3]], [["lustre", 1, { stays: OWN[1] }], ["horn", 4]], [["lustre", 2, { stays: OWN[2] }], ["horn", 3]]], { left: 3 });
passage("soundless", 10, S.round + 1, "On the stair around the outside every sound of the house stops: what used to be heard now has to be seen", "Every sound dies out here—rely on your eyes alone.", { reach: S.terrace + 3 });

// ---------- The organ ----------

concert("pipes", 11, S.terrace + 5, "The first terrace: the organ breathes across it, and its child throws notes over his head", "Dust warns of each blast—shoot the three bellows between the pipes.",
  spots(0, [38, 396], [27, 395], [39, 408], [27, 408.6]), [[["organ", 0], ["horn", 3]], [["organ", 1], ["horn", 2]]], { until: { flag: "pipes" }, left: 1 });
concert("fortissimo", 11, S.second + 1, "The second terrace: a counterweight over the back row", "Wait for the amber knot to glow, then drop the counterweight.",
  spots(2.5, [27, 378], [31, 370], [38, 371], [24.5, 372], [36, 381.5], [30, 382]), [[["drum", 0], ["organ", 1]], [["drum", 2], ["horn", 3]], [["drum", 4], ["organ", 5]]], { until: { flag: "fortissimo" }, pace: 1.5 });
concert("tutti", 12, S.third + 1, "The third terrace: the whole orchestra, in three lines", "The full orchestra awaits—keep your nerve for the final chord.",
  spots(5, [35, 344], [30, 345.5], [38.5, 349], [24.5, 346], [39.5, 356], [32, 343.4]), [[["horn", 0], ["drum", 1], ["drum", 2]], [["harp", 3], ["harp", 4], ["metronome", 5]], [["organ", 5], ["lustre", 2], ["organ", 1]]], { left: 4, pace: 3 });

// ---------- The third detour ----------

passage("inside", 12, S.turret + 5, "Up through the inside of the organ: pipe after pipe opens its mouth across the stair, from the bottom to the top, like a scale", "Climb inside the organ—follow right behind each opening pipe.", { reach: S.turret + 30 });
passage("all-stops", 12, S.turret + 32, "The scale breaks off, and then every mouth in the tower opens at once: one chord, and no room but between two pipes", "Stand between two pipes—every mouth is about to sound at once!", { reach: S.rimIn - 1 });
concert("angels", 13, S.dome + 5, "Painted angels on the rim of the dome, and some of them are not paint: they shake the hand of whoever stares back", "Some painted angels blink—don't linger in their line of sight.",
  about(RIM, TOP, [116, 23.6], [138, 23.6], [160, 23.6], [152, 21]), [[["eyewall", 0, { hangs: true }], ["horn", 3]], [["eyewall", 1, { hangs: true }], ["eyewall", 2, { hangs: true }]], [["eyewall", 3]]], { pace: 2 });
concert("trumpets", 13, S.dome + 36, "Carved angels blow their trumpets across the rim: behind a rib he feels nothing, and whoever flies is blown out over the house", "Shelter behind a dome rib when the trumpets glow—leave nightmares exposed.",
  about(RIM, TOP, [200, 23], [218, 22], [230, 23], [184, 21]), [[["horn", 0], ["horn", 1]], [["eyewall", 2], ["horn", 3]], [["horn", 0], ["eyewall", 1]]], { pace: 3 });
passage("whole-house", 13, S.dome + 62, "The west of the rim, and everything lies below him; on the stage stands a small white figure that was not there before", "Far below on the empty stage, a figure in white looks up.", { reach: S.flies });
concert("scene-change", 14, S.flies + 4, "Backcloths are let down and flown right through the fight: a forest, a sea and a palace are walls by turns", "Backdrops drop on the bell—something stalks behind the painted trees.",
  spots(TOP, [-20.6, 341], [-15, 344], [-21.6, 336], [-14.4, 332.4]), [[["latchjaw", 0], ["horn", 1]], [["latchjaw", 2], ["horn", 3]], [["horn", 1]]], { pace: 1.5 });
passage("ropes", 14, S.bridge - 1, "One long bridge over the stage: a Lustre goes along above it and cuts rope after rope, and plank after plank tips away", "It's cutting the bridge ropes! Leap the gaps or shoot it down!", { reach: S.bridgeEnd + 1 }, { comes: [{ who: "lustre", x: -7.2, y: TOP + 2.5, z: 342 }] });
passage("counterweight", 14, S.weight - 5, "He steps on the plate of the great curtain, the curtain goes up beside him, and he sinks past everything he has crossed", "Step onto the counterweight plate—ride it down as the curtain rises.", { flag: "counterweight" });

// ---------- The last aria ----------

const backdrop = `silk-${meeting.beat}`;
beats.push({ id: "wings", part: 15, at: S.weight + 18.5, after: "counterweight", idea: "Quiet in the wings: a dressing table, and a call light that turns gold when the curtain rises", says: "The house is packed—wait in the wings for your cue.", first: { adds: ["silk-wings"] }, then: { removes: ["silk-wings"] }, until: { flag: "wings" } });
beats.push({ id: meeting.beat, part: 15, at: S.stage + 5, after: "wings", idea: "The soprano takes back her voice, between painted forests and under two counterweights", first: { adds: [backdrop] }, comes: [{ who: "scream", x: 0, y: 0, z: 350, heading: Math.PI }], until: { flag: BROKEN } });
beats.push({
  id: "curtain-drop", part: 15, after: meeting.beat, idea: "The curtain falls around them both, and the middle of the stage goes down to the musicians", says: "The curtain drops—down into the pit where the orchestra waited.",
  first: { removes: FORESTS.map(({ id }) => id) }, until: { flag: "pit" },
});
beats.push({ id: "last-cadenza", part: 15, after: "curtain-drop", idea: "The Final Cadenza: two harps for wings, thunder in the floor, and the whole orchestra", turns: { x: PIT.x, y: PIT.foot, z: PIT.z, heading: Math.PI } });

export const PARTS = [
  { name: "Overture", at: 0, line: "Somewhere beyond these doors, a wedding singer lost her voice." },
  { name: "The String Gallery", at: S.balcony, line: "The stage lies in sight, yet every path winds around the house.", plain: true },
  { name: "The Rehearsal", at: S.lamps, line: "They've rehearsed this whole act without you." },
  { name: "The Drowned House", at: S.dock, line: "Beneath every grand opera house, dark water waits.", plain: true },
  { name: "The Stalls", at: S.landing2 + 0.5, line: "The finest seats in the house—and every one is taken." },
  { name: "Under the Stage", at: S.bend - 2, line: "Counterweights, sandbags, and iron thunder—how stage miracles are made.", plain: true },
  { name: "The Masquerade", at: S.ramp, line: "Behind every painted mask hides another stolen voice." },
  { name: "The Library", at: S.behind, line: "Every aria ever sung here sits shelved in dead silence.", plain: true },
  { name: "The Sea of Boards", at: S.sea - 1.5, line: "A painted storm at sea, cranked by unseen hands." },
  { name: "The Scenery Store", at: S.over + 22, line: "Stacked forests, canvas palaces—and something listening in the dark.", plain: true },
  { name: "The Ballroom Overhead", at: S.overhead, line: "The waltz never stopped—it simply moved onto the ceiling." },
  { name: "The Great Organ", at: S.terrace, line: "Every stolen voice gathered into a single, roaring breath.", plain: true },
  { name: "The Full Orchestra", at: S.third - 1, line: "Every section plays at once, yet nobody sings a note." },
  { name: "The Dome", at: S.dome, line: "Forty painted angels ring the vault—count them again carefully.", plain: true },
  { name: "The Flies", at: S.flies, line: "High above the boards, whole skies hang from hemp ropes." },
  { name: "The Last Aria", at: S.weight + 18, line: "The curtain rises, and the whole hall holds its breath.", plain: true },
];
