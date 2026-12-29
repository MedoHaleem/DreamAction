import { meeting } from "../meets/stairwell";
import type { Level } from "../world";
import { floors as behindFloors, PARADE, rides as behindRides, walls as behindWalls } from "./stairwell-behind-plan";
import { HURRIES } from "./stairwell-behind-rules";
import { barsWalls } from "./stairwell-gates";
import { pilot } from "./stairwell-pilot";
import { at, FLIGHTS, floors, HOUSE, off, PERCHES, TREADS, TURN, walls, WHEELS, WINDOW, Y } from "./stairwell-plan";
import { create, HOLD, LEAPS, movers, step, type Tower } from "./stairwell-rules";
import { floors as underFloors, GALLERY, OUT, QUICK, ESCAPEMENT, rides as underRides, walls as underWalls } from "./stairwell-under-plan";
import { S, way } from "./stairwell-way";

/**
 * From the attic down the inside of the great clock, through the rooms behind its wall where the beat is made, round the outside and in
 * under the glass to the wheel that ticks, and up on to the dial. Where everything lies is in `stairwell-plan.ts` and the two plans
 * beside it, the way in `stairwell-way.ts`, and what moves, on the beat, in `stairwell-rules.ts` and the two beside it.
 */

const { c: third } = WHEELS;
/** Seconds of rest between the hard beats behind the wall: outside the first glass, and between the two. */
const RESTS = { outside: 9, neck: 6 } as const;
const spot = (r: number, deg: number, y: number): { x: number; y: number; z: number } => at(r, deg, y);

export const stairwell: Level<Tower> = {
  name: "stairwell",
  title: "The Clock Tower",
  about: "Salma's great clock never misses a beat. Descend through its grinding works, outpace the pendulum, and silence the dial at midnight.",
  parts: [
    { name: "Attic Door", at: 0, line: "The only way out is straight down." },
    { name: "Broken Stair", at: S.broken, line: "Nobody has mended it in a hundred years.", plain: true },
    { name: "Wall of Clocks", at: S.clocks, line: "Forty clocks, and every last one is right." },
    { name: "Gear Bridge", at: S.gears, line: "The works have no use for a floor.", plain: true },
    { name: "Behind the Wall", at: S.balcony, line: "This is where the hours are forged." },
    { name: "The Two Glasses", at: S.glasses, line: "What drains from one side fills the other.", plain: true },
    { name: "Weights and Figures", at: S.weights, line: "Something must drop for you to rise." },
    { name: "The Third Wheel", at: S.gangway, line: "It runs backwards now.", plain: true },
    { name: "Hanging Stair", at: S.again, line: "Suspended on three iron chains." },
    { name: "The Ledge", at: S.ledge, line: "Outside, the clock falls quiet—only the wind speaks.", plain: true },
    { name: "Under the Dial", at: S.lantern, line: "So this is where the light pours from." },
    { name: "The Escapement", at: S.foot, line: "Tick on the left. Tock on the right.", plain: true },
    { name: "The Dial", at: S.lift, line: "It is almost twelve." },
    { name: "Twelve", at: S.hands + 4, line: "The tower has come to strike the hour.", plain: true },
  ],
  path: way,
  floors: [...floors, ...behindFloors, ...underFloors],
  walls: [...walls, ...behindWalls, ...underWalls, ...barsWalls],
  movers,
  rides: { ...behindRides, ...underRides },
  off: [...Array.from({ length: TREADS }, (_, i) => `tread-${i}`), ...Array.from({ length: FLIGHTS }, (_, i) => `flight-${i}`), "leap-ab", "leap-bc", "leap-wind"],
  leaps: LEAPS,
  gifts: [
    { what: "star", ...spot(9.8, -136, Y.landing) },
    { what: "heart", ...spot(13.6, -210, Y.landing) },
    { what: "star", ...off({ ...third }, -60, 5) },
    // Tucked away: behind the longest of the tubes, on a beam of the loft, and in a dark corner under the dial.
    { what: "star", x: 33.8, y: Y.gears, z: 7.2 },
    { what: "heart", x: 40, y: -14, z: -6 },
    { what: "heart", x: 40.7, y: -18.5, z: -18.6 },
    { what: "star", x: 23.4, y: -11.5, z: -37.4 },
    { what: "heart", x: 14.6, y: -9.4, z: -20.4 },
    { what: "heart", ...spot(WINDOW.r + 0.2, WINDOW.deg, Y.hanging) },
    { what: "heart", ...spot(OUT.r0 + 0.8, -131.5, OUT.broad.y) },
    { what: "heart", ...spot(12.4, -254, GALLERY.y) },
    { what: "star", ...spot(14.9, -312, GALLERY.y) },
    { what: "heart", ...spot(12.6, -480, QUICK.y) },
    { what: "heart", ...spot(14.6, -676, ESCAPEMENT.y) },
    { what: "heart", ...spot(16.1, -480, ESCAPEMENT.y) },
    { what: "heart", ...spot(14.4, TURN.foot - 14, Y.dial) },
  ],
  abyss: 4.4,
  meeting,
  beats: [
    { id: "down", part: 0, at: 0, idea: "Down: out of the attic and around an endless shaft on a narrow ledge, while the pendulum swings up out of the depth beside him.", until: { reach: S.cuckoo } },
    {
      id: "cuckoo", part: 0, at: S.cuckoo, idea: "Cuckoo: on the stroke twelve little doors open, and only one of them holds something with a beak.", says: "Twelve little doors—only one holds something with a beak.",
      // Which door it is, the rules decide.
      comes: [0, 4].map((after) => ({ who: "cuckoo" as const, ...spot(13.8, HOUSE.deg, 3), after, left: 0 })),
    },
    { id: "pendulum", part: 1, at: S.broken, idea: "The pendulum: the stair is broken, and it swings through the gap every four seconds. Leap behind it.", says: "The pendulum sweeps the gap every four seconds—leap behind it!", until: { reach: S.over - 0.5 } },
    {
      id: "winder", part: 1, at: S.over, idea: "It winds down: the first Winder fights fast and then slower and slower, until he stops and winds himself up.", says: "Strike while it winds down—before it coils itself tight again.",
      comes: [{ who: "winder", ...spot(11, -205, Y.landing) }],
    },
    {
      id: "runaway", part: 2, at: S.clocks + 0.5, idea: "One is missing: the flights of the stair come out of the wall, one on each beat, and up them comes a clock that has walked off its wall.", says: "A runaway clock is climbing the stairs to fetch you!",
      comes: [{ who: "metronome", ...spot(12, -280, Y.gallery + 0.5), after: 5 }],
    },
    {
      id: "clocks", part: 2, at: S.gallery, idea: "Every clock strikes at once: at each full round of the hand all throw out their birds, until the twelve with hearts of amber that lead them are shot silent.", says: "Shoot the twelve amber-hearted clocks to silence the strike!",
      until: { flag: "clocks-silenced" },
      // They come out with the strike, two at a time: the rules say when, and out of which clocks.
      comes: [0, 1, 2, 3].map((i) => ({ who: "cuckoo" as const, ...spot(13.6, -300 - i * 16, Y.gallery + 3), after: 999 })).concat([{ who: "metronome" as const, ...spot(12, -352, Y.gallery), after: 6 }, { who: "metronome" as const, ...spot(11, -300, Y.gallery), after: 17 }] as never[]),
    },
    { id: "gears", part: 3, at: S.gears, idea: "Teeth of brass: two great wheels turn into each other; he rides on the rim and changes from one to the other.", says: "Step onto the brass rim and ride the turning gears.", until: { flag: "on-wheel" } },
    {
      id: "wheel", part: 3, after: "gears", idea: "Fight on a wheel: the floor turns under everybody, and cover comes round with it.", says: "The whole floor turns—use the rotating cover!",
      most: 6, comes: [{ who: "winder", ...off(third, 50, 4.6), after: 0 }, { who: "winder", ...off(third, 10, 4.6), after: 2 }, { who: "metronome", ...off(third, 90, 4.6), after: 4 }, { who: "metronome", ...off(third, 130, 4.6), after: 5.5 }, { who: "winder", ...off(third, -40, 4.6), after: 8, left: 5 }, { who: "metronome", ...off(third, 180, 4.6), after: 10, left: 5 }, { who: "winder", ...off(third, 90, 4.6), after: 13, left: 3 }],
    },
    { id: "torn", part: 4, at: S.balcony, idea: "The stair is gone: he sees the hanging stair, eight metres away, and the flights between have gone back into the wall. Beside him a door to the works swings open.", says: "The stairs pulled back—step inside where the ticks are made.", until: { reach: S.chimes } },
    {
      id: "chimes", part: 4, at: S.chimes, idea: "A tune of eight: tall tubes ring over and over in the same order, one on each beat, and the sound runs over the floor. A shot rings a tube early, under whoever hangs beside it.", says: "Always the same chime—shoot a tube early to catch them!",
      most: 7, comes: [{ who: "mourner", x: 31.5, y: -11.7, z: 13, after: 0.6 }, { who: "cuckoo", x: 25, y: -8.6, z: 8, after: 1.8 }, { who: "metronome", x: 33, y: -12, z: 17.6, after: 3.6 }, { who: "cuckoo", x: 32, y: -8.6, z: 18, after: 5.4 }],
    },
    {
      id: "foundry", part: 4, at: S.foundry, idea: "Where the hands are cast: molten brass runs through four gutters, two on one beat and two on the next, and the bellows of the furnace have a mouth that draws him over them.", says: "Molten brass alternates two by two—resist the furnace pull!",
      most: 7, comes: [{ who: "wheezer", x: 55.4, y: -14, z: 17.4 }, { who: "metronome", x: 50.2, y: -14, z: 21.8, after: 0.9 }, { who: "metronome", x: 50.2, y: -14, z: 10, after: 1.8 }, { who: "chimekeeper", x: 45, y: -14, z: 21.6, after: 3.2, left: 2, own: { first: "cogs" } }],
    },
    {
      id: "numerals", part: 4, at: S.numerals, idea: "The hours walk by: cast numerals, taller than he is, ride through the hall on a chain and stand still on every fourth beat: cover that moves, on a lane swept by corks.", says: "Use the marching numerals as shifting cover from the corks!",
      most: 7, comes: [{ who: "tin_hussar", x: 45, y: -14, z: -0.8, own: { only: "cork" } }, { who: "tin_hussar", x: 55.6, y: -14, z: -1.2, after: 0.9 }, { who: "winder", x: 46.5, y: -14, z: 0.4, after: 2.2 }, { who: "metronome", x: 56, y: -14, z: 0.6, after: 3.2 }, { who: "tin_hussar", x: 44, y: -14, z: 1, after: 4.5, left: 5, own: { only: "charge" } }],
    },
    {
      id: "outside", part: 5, at: S.glasses, idea: "Round the outside: a gallery on the wall of the hall leads past both glasses, the full one and the empty one, and nobody is there. A heart, and time to see through them what he will walk through, before the door in the glass goes up.", says: "One hourglass is full, one empty—study what waits inside.",
      until: { seconds: RESTS.outside },
    },
    {
      id: "sandglass", part: 5, at: S.sandglass, after: "outside", idea: "Somebody else's time: one thin servant stands behind a clock that was lost in the sand, and that runs like mad for as long as its sand does: so he sees what it does before it does it to anybody.", says: "It speeds up everything near it—break its hourglass!",
      comes: [{ who: "sandglass", x: 53.7, y: -14, z: -20.3, own: { stays: true, raises: false } }],
    },
    {
      id: "sinks", part: 5, at: S.sinks, after: "sandglass", idea: "The floor runs out: the plug is drawn, the sand sinks under him, and what was buried in it comes to light; it can be hit before it is free.", says: "The sand is draining—strike what surfaces before it breaks free!",
      most: 8, comes: [{ who: "winder", x: 47.2, z: -19.5, after: 0.6 }, { who: "winder", x: 54.6, z: -20.5, after: 1.8 }, { who: "sandglass", x: 51.5, z: -23, after: 2.4 }, { who: "metronome", x: 45, z: -14, after: 3 }, { who: "metronome", x: 56.5, z: -13, after: 5.4, left: 5 }, { who: "winder", x: 50, z: -23.4, after: 7, left: 5 }, { who: "metronome", x: 47, z: -12, after: 8, left: 5 }, { who: "winder", x: 55, z: -14.5, after: 9, left: 5 }, { who: "tallow", x: 46, z: -21, after: 10, left: 6 }, { who: "wheezer", x: 56, z: -20, after: 13, left: 4 }],
    },
    { id: "neck", part: 5, at: S.neck, after: "sinks", idea: "The neck of the glass: clear walls, the sand hisses past, and nothing ticks. Behind him the glass he was in, before him the one he goes into, still shut for a few breaths.", until: { seconds: RESTS.neck } },
    {
      id: "rises", part: 5, at: S.rises, after: "neck", idea: "What fell gets up: now the same sand pours in and lifts him, and as long as the glass servant stands it calls the fallen out of it again.", says: "Shatter the Sandglass servant, or the fallen rise again!",
      most: 8, comes: [{ who: "metronome", x: 28, z: -25, after: 0.6 }, { who: "metronome", x: 25, z: -18, after: 1.2 }, { who: "sandglass", x: 26, z: -22, after: 1.8 }, { who: "tallow", x: 31, z: -26, after: 3.6 }, { who: "metronome", x: 30, z: -13, after: 4.2 }, { who: "metronome", x: 36, z: -25, after: 6.6 }, { who: "tallow", x: 25, z: -23, after: 8, left: 5 }, { who: "metronome", x: 33, z: -14, after: 10, left: 5 }, { who: "metronome", x: 27, z: -27, after: 12, left: 6 }, { who: "wheezer", x: 35, z: -17, after: 15, left: 4 }],
    },
    { id: "weights", part: 6, at: S.weights, idea: "Heavier than he is: lead weights over one wheel. He is too light, until he shoots the sacks off the one across from him.", says: "You're too light to lift the wheel—shoot the counterweight sacks!", until: { reach: S.figures - 7 } },
    {
      id: "figures", part: 6, at: S.figures - 7, after: "weights", idea: "The noon parade: painted figures ride round on a stage under the sky and stand still on every fourth beat. Three of them breathe.", says: "Nine parade figures—watch closely, three of them breathe.",
      most: 8, comes: [...[1, 2, 3].map(() => ({ who: "tin_hussar" as const, x: PARADE.x, y: PARADE.y, z: PARADE.z - 4.9, own: { frozen: true, wakes: 5.5 } })), { who: "cuckoo", x: 9, y: -5, z: -26, after: 1.4 }, { who: "metronome", x: 15, y: -8.5, z: -34, after: 2.2 }, { who: "metronome", x: 8, y: -8.5, z: -27, after: 4.1 }, { who: "metronome", x: 12, y: -8.5, z: -35.6, after: 6.8, left: 6 }, { who: "winder", x: 12, y: -8.5, z: -24.8, after: 8, left: 5 }, { who: "tin_hussar", x: 7, y: -8.5, z: -30, after: 10, left: 5, own: { only: "charge" } }, { who: "winder", x: 14, y: -8.5, z: -33, after: 11, left: 5 }],
    },
    {
      id: "overwound", part: 7, at: S.overwound, idea: "The Overwound: the wheel runs backwards, in red light. Every third blow of his goes into the bell on the axle, and its ring runs out over the wheel. At half his health somebody comes to hurry him.", says: "Wound too tight—mind the third strike ringing off the axle!",
      most: 7, comes: [{ who: "winder", ...off(third, -60, 3.6) }, { who: "sandglass", ...off(third, -100, 4.6), after: HURRIES }, { who: "metronome", ...off(third, 80, 4.6), after: HURRIES + 1 }, { who: "metronome", ...off(third, 180, 4.6), after: HURRIES + 5 }, { who: "metronome", ...off(third, 120, 4.6), after: 5 }, { who: "metronome", ...off(third, 20, 4.6), after: 7.5 }, { who: "metronome", ...off(third, -20, 4.6), after: HURRIES + 3 }],
    },
    { id: "quiet", part: 8, at: S.again, after: "overwound", idea: "Quiet: the clock stands still, and for the first time nothing ticks. The flights come out for him; before the open louvres lie the river and the town, midnight not yet.", says: "Nothing ticks. The city waits below—not midnight yet.", until: { reach: S.chains } },
    {
      id: "chains", part: 8, at: S.chains, idea: "Chains: his first step on the boards sets the clock going again, and now it hurries. Twenty beats until the hatch is down, on a stair that sways like the pendulum, and each chain that a Cuckoo cuts lowers one side.", says: "Keep the Cuckoos off the three chains until the hatch lowers!",
      until: { seconds: HOLD.seconds }, most: 7,
      comes: [
        // The one ahead of him has nearly done it: before his eyes the stair sinks. Then they keep coming, each to a chain that still holds.
        ...([[2, 0], [1, 3], [0, 5], [1, 8], [2, 10]] as const).map(([chain, after]) => ({ who: "cuckoo" as const, x: PERCHES[chain]!.x, y: PERCHES[chain]!.y, z: PERCHES[chain]!.z, heading: PERCHES[chain]!.turn, after, own: { chain } })),
        { who: "mourner", ...spot(10.5, -396, Y.hanging + 0.3), after: 2 }, { who: "metronome", ...spot(12, -396, Y.hanging), after: 5 }, { who: "metronome", ...spot(12, -344, Y.hanging), after: 8 }, { who: "mourner", ...spot(10.5, -344, Y.hanging + 0.3), after: 11 },
      ],
    },
    { id: "wind", part: 9, at: S.ledge + 3, idea: "The wind keeps time too: a ledge around the outside, and a gust along it on every fourth beat. Behind the buttresses he is out of it, and with it in his back he leaps a gap that is too wide without.", says: "Shelter behind the buttresses, then leap with the fourth-beat gust!", until: { reach: S.gusts } },
    {
      id: "gusts", part: 9, at: S.gusts + 3, idea: "Birds in the wind: the gust throws everything that flies against the stone, where it hangs for a moment.", says: "Let the gale pin them to the stone, then shoot!",
      most: 8, comes: [{ who: "cuckoo", ...spot(21, -150, OUT.broad.y + 3.2) }, { who: "mourner", ...spot(21, -152, OUT.broad.y + 0.3), after: 0.9 }, { who: "cuckoo", ...spot(22, -128, OUT.broad.y + 3.4), after: 2.2 }, { who: "cuckoo", ...spot(21.6, -146, OUT.broad.y + 3.2), after: 2.9 }, { who: "mourner", ...spot(21, -124, OUT.broad.y + 0.3), after: 4.9 }, { who: "metronome", ...spot(20, -152, OUT.broad.y), after: 3 }, { who: "metronome", ...spot(20, -153, OUT.broad.y), after: 5.5 }, { who: "cuckoo", ...spot(22, -140, OUT.broad.y + 3.4), after: 8, left: 5 }, { who: "metronome", ...spot(20, -124, OUT.broad.y), after: 9, left: 6 }, { who: "mourner", ...spot(21, -138, OUT.broad.y + 0.3), after: 10, left: 6 }, { who: "metronome", ...spot(20, -146, OUT.broad.y), after: 13, left: 4 }],
    },
    {
      id: "hand", part: 9, at: S.hand - 3, after: "gusts", idea: "On the long hand: a second dial on the outside runs backwards. From the tip of its hand hangs a cradle that lets him down from twelve to six, a jerk on each beat, past little doors that open on him.", says: "Step into the cradle and watch the little doors on the descent.",
      until: { flag: "let-down" }, comes: [{ who: "cuckoo", x: 1, y: -21, z: -19, after: 5 }, { who: "cuckoo", x: 3, y: -26, z: -19, after: 7 }, { who: "cuckoo", x: 1, y: -27, z: -19, after: 9 }],
    },
    { id: "lantern", part: 10, at: S.lantern, idea: "Behind the light: he stands under the glass, beneath the wreath of flames that he has seen since the attic. On the other side something large goes to and fro.", says: "Beneath the dial's ring of flame—something vast paces above.", until: { reach: S.shadows } },
    {
      id: "shadows", part: 10, at: S.shadows, idea: "Hemmed to the floor: a spoked wheel throws bars of shadow over the gallery, which move on with the beat. What is sewn to a shadow comes loose in the light.", says: "Pinned in the dark—wait for the spoked light to cut you free.",
      most: 7, comes: [{ who: "stitcher", ...spot(12, -308, GALLERY.y) }, { who: "confessor", ...spot(12.5, -384, GALLERY.y), after: 1.4 }, { who: "stitcher", ...spot(12, -345, GALLERY.y), after: 1.8 }, { who: "metronome", ...spot(12, -262, GALLERY.y), after: 2.7 }, { who: "metronome", ...spot(12, -375, GALLERY.y), after: 4.5, left: 4 }, { who: "stitcher", ...spot(12, -300, GALLERY.y), after: 6.3, left: 4 }, { who: "mourner", ...spot(11, -330, GALLERY.y + 0.3), after: 6.8, left: 4 }, { who: "metronome", ...spot(12, -290, GALLERY.y), after: 9, left: 4 }, { who: "confessor", ...spot(12, -270, GALLERY.y), after: 10.5, left: 3 }, { who: "metronome", ...spot(12, -345, GALLERY.y), after: 12, left: 4 }],
    },
    {
      id: "sister", part: 10, at: S.quick + 1, after: "shadows", idea: "The little sister: a smaller pendulum, twice as quick, has cut this stair, and somebody across the gap hurries it. Shoot the glass, then leap.", says: "Shatter the Sandglass across the gap to slow the pendulum, then leap!",
      comes: [{ who: "sandglass", ...spot(12.4, -480, QUICK.y), own: { stays: true, raises: false } }],
    },
    {
      id: "escapement", part: 11, at: S.escapement, idea: "Tick, and tock: the floor is the wheel that makes the beat. Over it rocks the anchor, and its claws fall by turns in the same two places, on him and on them alike.", says: "The anchor claws fall in two spots only—lure nightmares underneath!",
      most: 7, comes: [{ who: "tin_hussar", ...spot(12, -640, ESCAPEMENT.y) }, { who: "tin_hussar", ...spot(14, -668, ESCAPEMENT.y), after: 0.9 }, { who: "wheezer", ...spot(14.2, -700, ESCAPEMENT.y), after: 2.2 }, { who: "metronome", ...spot(13, -590, ESCAPEMENT.y), after: 2.7 }, { who: "tin_hussar", ...spot(13, -610, ESCAPEMENT.y), after: 4.5, left: 3, own: { only: "charge" } }, { who: "metronome", ...spot(13, -700, ESCAPEMENT.y), after: 5.4, left: 3 }, { who: "wheezer", ...spot(14, -590, ESCAPEMENT.y), after: 7.5, left: 4 }, { who: "chimekeeper", ...spot(13, -720, ESCAPEMENT.y), after: 10.5, left: 3 }],
    },
    {
      id: "unhook", part: 11, at: S.unhook - 4, after: "escapement", idea: "Stop the clock: three pins of amber hold the last weight, and each lies bare only while the claw beside it is up. With each that breaks the wheel goes faster, and at the third it stands.", says: "Shoot all three amber pins while the claws swing clear!",
      until: { flag: "clock-stopped" }, most: 6,
      comes: [{ who: "winder", ...spot(13, -790, ESCAPEMENT.y), after: 0.4 }, { who: "stitcher", ...spot(13, -640, ESCAPEMENT.y), after: 3.2 }, { who: "metronome", ...spot(13, -800, ESCAPEMENT.y), after: 1.8 }, { who: "winder", ...spot(13, -650, ESCAPEMENT.y), after: 4.5 }, { who: "metronome", ...spot(13, -650, ESCAPEMENT.y), after: 8.1 }, { who: "metronome", ...spot(13, -790, ESCAPEMENT.y), after: 9.8 }, { who: "stitcher", ...spot(13, -800, ESCAPEMENT.y), after: 12.8 }],
    },
    { id: "lift", part: 12, at: S.lift, idea: "The last lift: slowly up beside the wall, past everything that he came down through. The beat falls back to one a second: whoever is up there keeps his own time.", says: "Going up at last—into the stillness above the works.", until: { flag: "lift-up" } },
    {
      id: "hands", part: 12, at: S.hands, idea: "Between the hands: on the glass dial the two hands sweep around at knee height: dodge through.", says: "Time your dodges over the sweeping clock hands!",
      most: 7, comes: [{ who: "winder", ...spot(3, TURN.foot - 9, Y.dial), after: 0 }, { who: "tallow", ...spot(8, TURN.foot - 60, Y.dial), after: 0.9 }, { who: "confessor", ...spot(8, TURN.foot + 50, Y.dial), after: 2.2 }, { who: "sandglass", ...spot(8, TURN.foot + 171, Y.dial), after: 3.6 }, { who: "metronome", ...spot(8, TURN.foot + 120, Y.dial), after: 4.1 }, { who: "metronome", ...spot(8, TURN.foot + 200, Y.dial), after: 5.8, left: 4 }, { who: "winder", ...spot(8, TURN.foot + 90, Y.dial), after: 7.2, left: 3 }, { who: "tallow", ...spot(8, TURN.foot + 30, Y.dial), after: 10.5, left: 3 }, { who: "metronome", ...spot(8, TURN.foot - 60, Y.dial), after: 10.5, left: 4 }, { who: "confessor", ...spot(8, TURN.foot + 250, Y.dial), after: 13.5, left: 3 }],
    },
    {
      id: "toll", part: 13, after: "hands", idea: "The Toll: the hands stand still for it, and move on once at each mark.", says: "The Toll awakens to strike the final hour.",
      comes: [{ who: "bell", ...spot(0, 0, Y.dial), after: 2, own: { home: spot(0, 0, Y.dial) } }],
    },
  ],
  rules: { create, step },
  pilot,
};
