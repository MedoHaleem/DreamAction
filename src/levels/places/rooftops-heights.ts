import { type Floor, footing, type Spot, type Wall } from "../ground";
import { type Arrival, type Beat, type Gift, layZone, type Leap, type Orders, passes, type PartOf, type World } from "../world";
import { barOf } from "../bars";
import type { CockOwn } from "../foes/weathercock";
import { against, block, drags, type Edges, flat, isLive, LOFT, parapets, post, say, slope, STANDS, swap, walkTo } from "./rooftops-kit";
import { DOVECOTE, upTo } from "./rooftops-way";
import { vane } from "./rooftops-wind";
import type { RoofsOwn } from "./rooftops";

/**
 * The second turn of the Loose Rooftops, where the gap lies beside him: over a fallen aerial into a garden, round the outside of a
 * dovecote, along a ridge, behind a billboard, through a cinema, and down its screen to the roof from which he set out. There the
 * wind has turned.
 */

// ---------- Where everything is ----------

export const AERIAL = { from: { x: 18.8, y: 2.6, z: 58.6 }, to: { x: 12.7, y: 2.2, z: 58.6 }, half: 0.8 } as const;
export const GARDEN: Edges = { x0: 0.6, x1: 13, z0: 56, z1: 67, y: 2.2 };
export const PLANTERS = [{ x: 9.2, z: 62.9, hw: 1.15, hd: 0.45 }, { x: 5.3, z: 58.7, hw: 0.45, hd: 1.3 }, { x: 4.6, z: 65.3, hw: 1.2, hd: 0.45 }, { x: 9.4, z: 57, hw: 1, hd: 0.4 }] as const;
export const HORNS = [{ x: 12.2, z: 65.9 }, { x: 1.6, z: 57.2 }, { x: 7.2, z: 66.2 }] as const;
/** Where he steps on the stair and off it: a winding stair begins at a line, and here are the boards before and behind that. */
export const STAIR_FOOT: Edges = { x0: -6.6, x1: -3.5, z0: 63.7, z1: 66.6, y: 2.2 };
export const STAIR_HEAD: Edges = { x0: -12.3, x1: -8.6, z0: 69.1, z1: 72.6, y: 8.2 };
export const RIDGE: Edges = { x0: -17, x1: -7, z0: 76.4, z1: 96.4, y: 8.2 };
export const RIDGE_STACKS = [{ x: -14.6, z: 83.4, hw: 0.95, hd: 0.55 }, { x: -9.2, z: 90.2, hw: 0.95, hd: 0.55 }] as const;
export const POTS: readonly Edges[] = [{ x0: -13.7, x1: -10.3, z0: 100.3, z1: 103.7, y: 8.4 }, { x0: -11.7, x1: -8.3, z0: 107.3, z1: 110.7, y: 8.6 }];
export const CATWALK: Edges = { x0: -5, x1: 13, z0: 107.4, z1: 110.6, y: 8.6 };
/** Behind the eyes of the giant face, from where something looks in at him. */
export const EYES = [{ x: 0.6, z: 110.1 }, { x: 7.4, z: 110.1 }] as const;
export const CINEMA: Edges = { x0: 1, x1: 15, z0: 82, z1: 98, y: 6.5 };
export const SEATS = [93.6, 91, 88.4].flatMap((z) => [{ x: 4.3, z, hw: 1.9, hd: 0.35 }, { x: 12.3, z, hw: 1.5, hd: 0.35 }]);
/** So high that the arrow of a charging cock sticks in them. */
const SEAT_HIGH = 1.1;
export const PROJECTOR = { x: 5.4, z: 96.7, hw: 0.7, hd: 0.55, high: 1.9 } as const;
export const FOYER = { x: 11.5, z: 98.8, hw: 1.6, hd: 0.12 } as const;
export const SCREEN = { x: 8, z: 82.2, hw: 6.4, hd: 0.14, high: 5.6 } as const;
export const SLIDE = { from: { x: 12.6, y: 6.5, z: 82.1 }, to: { x: 15.5, y: 4, z: 70.2 }, half: 1.6 } as const;
/** The eastern rim of the loft in pieces, which the champion runs off one after another. */
export const BITE = { wide: 1.8, count: 4, holds: 1.9, falls: 1.4 } as const;
export const BITES: readonly { id: string; edges: Edges }[] = Array.from({ length: BITE.count }, (_, i) => {
  const long = (LOFT.z1 - LOFT.z0) / BITE.count;
  return { id: `loft-${i + 1}`, edges: { ...LOFT, x0: LOFT.x1 - BITE.wide, z0: LOFT.z0 + long * i, z1: LOFT.z0 + long * (i + 1) } };
});

export const floors: readonly Floor[] = [
  slope(AERIAL.from, AERIAL.to, AERIAL.half, { id: "aerial", tag: "aerial", open: true }),
  flat(GARDEN),
  { shape: "ring", tag: "stair", open: true, x: DOVECOTE.x, z: DOVECOTE.z, r0: DOVECOTE.r0, r1: DOVECOTE.r1, from: DOVECOTE.from, to: DOVECOTE.to, y: DOVECOTE.y, rise: DOVECOTE.rise },
  flat(STAIR_FOOT), flat(STAIR_HEAD),
  { shape: "ring", x: DOVECOTE.x, z: DOVECOTE.z, r0: 0, r1: DOVECOTE.r0 + 0.1, y: DOVECOTE.y + DOVECOTE.rise },
  flat(RIDGE, { tag: "ridge", open: true }),
  ...POTS.map((edges) => flat(edges, { tag: "pot", open: true })),
  flat(CATWALK, { tag: "catwalk", open: true }),
  slope({ x: 11.5, y: CATWALK.y, z: 107.5 }, { x: 11.5, y: CINEMA.y, z: 97.9 }, 1.5),
  flat(CINEMA, { tag: "cinema", open: true }),
  slope(SLIDE.from, SLIDE.to, SLIDE.half, { id: "slide", tag: "slide", open: true }),
  flat({ ...LOFT, x1: LOFT.x1 - BITE.wide }, { tag: "loft-roof", open: true }),
  ...BITES.map(({ id, edges }) => flat(edges, { id, tag: "loft-roof", open: true })),
];

const tower: Wall = { shape: "post", tag: "dovecote", x: DOVECOTE.x, z: DOVECOTE.z, r: DOVECOTE.r0 - 0.05, low: -4, high: DOVECOTE.y + DOVECOTE.rise - 0.62 };
export const walls: readonly Wall[] = [
  ...parapets(GARDEN, [["x1", 57.4, 59.8], ["x0", 62.5, 65.5]]),
  ...PLANTERS.map(({ x, z, hw, hd }) => block("planter", x, z, hw, hd, GARDEN.y, 1.5)),
  ...HORNS.map(({ x, z }) => post("horn", x, z, 0.3, GARDEN.y, 2.1)),
  post("pot", 11.2, 64, 0.4, GARDEN.y, 1),
  tower,
  post("spike", DOVECOTE.x, DOVECOTE.z - 1.4, 0.12, 8.2, 3),
  ...RIDGE_STACKS.map(({ x, z, hw, hd }) => block("chimney", x, z, hw, hd, RIDGE.y, 2.5)),
  // The back of the giant face, all along the boards.
  { shape: "box", tag: "poster", x: 3.2, z: 110.75, hw: 8.2, hd: 0.12, low: CATWALK.y - 3, high: CATWALK.y + 5.6 },
  ...parapets(CATWALK, [["z0", -99, 99], ["z1", -5, 11.4], ["x0", -99, 999]]),
  ...parapets(CINEMA, [["z1", 9.9, 13.1], ["z0", 1.6, 14.4], ["x0", 84, 95.5]]),
  ...SEATS.map(({ x, z, hw, hd }) => block("seats", x, z, hw, hd, CINEMA.y, SEAT_HIGH)),
  block("projector", PROJECTOR.x, PROJECTOR.z, PROJECTOR.hw, PROJECTOR.hd, CINEMA.y, PROJECTOR.high),
  { shape: "box", id: "screen", tag: "screen", x: SCREEN.x, z: SCREEN.z, hw: SCREEN.hw, hd: SCREEN.hd, low: CINEMA.y - 0.1, high: CINEMA.y + SCREEN.high },
  // The doors of the foyer fall shut as the screen comes to life.
  { shape: "box", id: "foyer", tag: "foyer", ...FOYER, low: CINEMA.y - 0.1, high: CINEMA.y + 2.4 },
  // As he comes the first time there is a wall on this side.
  { shape: "box", id: "loft-east", tag: "parapet", x: LOFT.x1 - 0.15, z: (LOFT.z0 + LOFT.z1) / 2, hw: 0.15, hd: (LOFT.z1 - LOFT.z0) / 2, low: LOFT.y - 0.2, high: LOFT.y + 0.55 },
];

export const leaps: readonly Leap[] = [
  { id: "leap-stair", from: { x: GARDEN.x0, y: GARDEN.y, z: 64 }, to: { x: -4.6, y: STAIR_FOOT.y, z: 64.4 }, wide: 1.4 },
  { from: { x: -11, y: STAIR_HEAD.y, z: STAIR_HEAD.z1 }, to: { x: -11.4, y: RIDGE.y, z: 77.5 }, wide: 2.2 },
  { from: { x: -12, y: RIDGE.y, z: RIDGE.z1 }, to: { x: -12, y: POTS[0]!.y, z: 101.4 }, wide: 1.6 },
  { from: { x: -11.4, y: POTS[0]!.y, z: POTS[0]!.z1 }, to: { x: -10.3, y: POTS[1]!.y, z: 108.4 }, wide: 1.6 },
  { from: { x: POTS[1]!.x1, y: POTS[1]!.y, z: 109 }, to: { x: -3.9, y: CATWALK.y, z: 109 }, wide: 1.5 },
  { id: "leap-loft", from: { x: 15.4, y: 4.1, z: 70.5 }, to: { x: 19.7, y: LOFT.y, z: 66.9 }, wide: 1.7 },
];

export const gifts: readonly Gift[] = [
  { what: "star", x: DOVECOTE.x, y: 8.2, z: DOVECOTE.z },
  { what: "star", x: 4, y: CINEMA.y, z: 86.2 },
];
export const off = ["foyer", "aerial", "slide", "leap-stair", "leap-loft"] as const;

// ---------- Beats ----------

export const parts: readonly PartOf[] = [
  { name: "Hanging Garden", at: upTo(12.6, 2.2, 58.6, 0.2), plain: true, line: "Speak softly—the flowers are listening." },
  { name: "Ridge Roof", at: upTo(-12, 8.2, 77.6, 0.1), line: "No parapet left to show which way the wind blows." },
  { name: "Billboard and Cinema", at: upTo(-4.4, 8.6, 109, 0.3), plain: true, line: "Tonight's feature: the way you came." },
  { name: "The Turning Wind", at: upTo(19.8, 2.6, 66.8, 0.1), line: "You have been on this roof before. The wind has not." },
];
/** The champion feels so much of each shot: it is worth one and a half of its kind. */
export const CHAMPION = 0.65;
export const beats: readonly Beat[] = [
  { id: "mast", part: 2, after: "wind", idea: "The fallen aerial: a lattice mast over the gap that rolls in every gust; he waits for the calm, and then he runs.", says: "The aerial rolls in every gust—sprint during the lull!", until: { reach: upTo(12.6, 2.2, 58.6, -0.2) } },
  {
    id: "garden", part: 3, at: upTo(12.6, 2.2, 58.6, 1), idea: "Everything he says: a horn among the flower horns keeps each of his shots and plays it back; the planters take the echo.", says: "The ear-horns replay every shot—make each one count.",
    // Between two horns: many small ones ask for many shots, and both horns keep them.
    comes: [
      { who: "earhorn", x: 2.4, z: 59.8, y: GARDEN.y }, { who: "sootling", x: 10.4, z: 65.4, y: GARDEN.y, own: { hides: true }, after: 2 }, { who: "teeth", x: 11.4, z: 57.6, y: GARDEN.y, after: 3 }, { who: "teeth", x: 7, z: 65, y: GARDEN.y, after: 3.4 },
      { who: "sootling", x: 3, z: 57.6, y: GARDEN.y, after: 5 }, { who: "teeth", x: 11.4, z: 65, y: GARDEN.y, after: 5.5 }, { who: "earhorn", x: 11.6, z: 61.4, y: GARDEN.y, after: 4 }, { who: "washing", x: 3, z: 64.8, y: GARDEN.y + 1.6, after: 3 }, { who: "washing", x: 11.4, z: 58, y: GARDEN.y + 1.6, after: 6 },
      { who: "teeth", x: 3, z: 57.6, y: GARDEN.y, after: 6.5, left: 6 }, { who: "teeth", x: 11.4, z: 57.6, y: GARDEN.y, after: 7, left: 6 },
    ], most: 9,
    then: { adds: ["leap-stair"] },
  },
  { id: "dovecote", part: 3, after: "garden", at: upTo(-5, 2.2, 64, -1), idea: "Round the outside: the wind keeps its way and he does not, so here it presses him to the wall and there it pulls him off.", says: "Hold steady against the wind around the dovecote wall.", until: { reach: upTo(-12, 8.2, 71, -0.6) } },
  { id: "crown", part: 3, after: "dovecote", idea: "The empty spike: the way he came and the way he has to go lie below him, and the cock is not in its place.", until: { seconds: 3 } },
  {
    id: "cock", part: 4, at: upTo(-12, 8.2, 77.6, 1.5), idea: "Read the arrow: alone with him on a roof without a wall, it runs where its arrow points, and over the edge if nobody stands in its way.", says: "It charges where its vane points—sidestep near the edge!",
    // Whoever saw the first one go over by chance sees it done once more, and does it.
    comes: [{ who: "weathercock", x: -12, z: 91.5, y: RIDGE.y, heading: Math.PI, own: { wind: vane } }, { who: "weathercock", x: -10.4, z: 94, y: RIDGE.y, heading: Math.PI, own: { wind: vane }, after: 3, left: 0 }],
  },
  {
    id: "ringing", part: 4, after: "cock", at: upTo(-12, 8.2, 96, -7), idea: "Two calls over the gap: a phone waits where each leap comes down, and in the air he cannot shoot.", says: "Silence the ringing phones before you leap!",
    comes: [{ who: "phone", x: -12.4, z: 102.6, y: POTS[0]!.y }, { who: "phone", x: -9.4, z: 109.6, y: POTS[1]!.y, after: 1.5 }],
  },
  {
    id: "poster", part: 5, at: upTo(-4.4, 8.6, 109, 0.5), idea: "Behind the billboard: something looks through the two eyes of the poster, and only sees him while the bulbs burn.", says: "Wait for the bulbs to flicker dark—don't meet its gaze!",
    comes: [
      ...EYES.map(({ x, z }, i): Arrival => ({ who: "eyewall", x, z, y: CATWALK.y + 0.4, heading: Math.PI, own: { hangs: true }, after: i * 0.5 })),
      ...[2.5, 3.1, 7, 7.6, 11].map((after): Arrival => ({ who: "teeth", x: 11.6, z: 109, y: CATWALK.y, after })),
    ],
  },
  { id: "newsreel", part: 5, after: "poster", at: upTo(11.5, 6.5, 98, 0.4), idea: "Newsreel: an empty cinema shows the water tower from above, and in the last picture it is not where it was.", says: "Watch the newsreel—the water tower isn't where it used to be.", until: { seconds: 4 } },
  {
    id: "matinee", part: 5, after: "newsreel", at: upTo(11.5, 6.5, 98, 1.4), first: { adds: ["foyer"] }, idea: "The screen comes down: the projector throws the arrow large on the screen, and then the screen itself has eyes.", says: "Read the weathervane's shadow across the screen—and dodge!",
    comes: [
      { who: "weathercock", x: 8.4, z: 85, y: CINEMA.y, heading: 0, own: { wind: vane } },
      { who: "washing", x: 4.4, z: 83, y: CINEMA.y + 1.4, after: 2.7 }, { who: "washing", x: 11.8, z: 83, y: CINEMA.y + 1.4, after: 3.4 }, { who: "washing", x: 8, z: 83, y: CINEMA.y + 1.4, after: 5 }, { who: "weathercock", x: 12.6, z: 96, y: CINEMA.y, own: { wind: vane }, after: 4.6 }, { who: "washing", x: 2.6, z: 86.4, y: CINEMA.y + 1.4, after: 3.6 }, { who: "washing", x: 4.4, z: 83, y: CINEMA.y + 1.4, after: 7 }, { who: "teeth", x: 8.4, z: 90, y: CINEMA.y, after: 5.9 }, { who: "teeth", x: 8.4, z: 92, y: CINEMA.y, after: 6.2 }, { who: "washing", x: 11.8, z: 83, y: CINEMA.y + 1.4, after: 9 },
      // Somebody comes from behind, by the doors; the last ones wait until there is room between the rows.
      { who: "rocker", x: 12.6, z: 88, y: CINEMA.y, after: 4 }, { who: "washing", x: 2.6, z: 86.4, y: CINEMA.y + 1.4, after: 8, left: 6 }, { who: "teeth", x: 8.4, z: 90, y: CINEMA.y, after: 9, left: 6 }, { who: "teeth", x: 8.4, z: 92, y: CINEMA.y, after: 9.3, left: 7 }], most: 9,
    then: { removes: ["screen"], adds: ["slide", "leap-loft"] },
  },
  { id: "slide", part: 5, after: "matinee", idea: "Down the screen: it lies aslant to the roof where he began, and reels of film come rolling after him.", says: "Slide down the fallen screen and dodge the rolling reels!", until: { reach: upTo(19.8, 2.6, 66.8, -0.6) } },
  {
    id: "champion", part: 6, at: upTo(19.8, 2.6, 66.8, 0.6), idea: "The wind has turned: the same roof with the lee on the other side and no wall in the east, where the great cock breaks the rim off wherever it stops.", says: "The same roof, a fierce new wind—and it shatters the edge!",
    first: { removes: ["loft-east", "aerial"] }, then: { removes: ["loft-door", "pen-gate"] },
    comes: [{ who: "weathercock", x: 28.6, z: 59.4, y: LOFT.y, own: { wind: vane, holds: true } }, { who: "rocker", x: 24.5, z: 57.4, y: LOFT.y, after: 9999 }, { who: "teeth", x: 20, z: 63, y: LOFT.y, after: 9999 }, { who: "teeth", x: 20, z: 65, y: LOFT.y, after: 9999 }, { who: "washing", x: 22, z: 68.4, y: LOFT.y + 1.6, after: 9999 }],
  },
  { id: "quiet", part: 6, after: "champion", idea: "Quiet: the great cock went through the doors, and hundreds of pigeons fly against the moon.", until: { seconds: 6 } },
];

// ---------- What moves ----------

/** Seconds of one round of the bulbs of the billboard, and for how many of them they burn. */
export const BULBS = { every: 5.6, burns: 3.4 } as const;
/** Reels that roll down the fallen screen. */
export const REEL = { every: 2.1, r: 0.5, speed: 5.4, aside: 0.8, damage: 8 } as const;
export interface HeightsOwn {
  /** Seconds the bulbs have burnt in this round. */
  bulbs: number;
  reels: { t: number; count: number };
  /** Seconds since each piece of the loft's rim began to break, or null. */
  bites: Record<string, number | null>;
  /** To which side the aerial rolls. */
  rolls: 1 | -1;
}
export const createHeights = (): HeightsOwn => ({ bulbs: 0, reels: { t: 1, count: 0 }, bites: Object.fromEntries(BITES.map(({ id }) => [id, null])), rolls: 1 });
export const burns = ({ heights: { bulbs } }: Pick<RoofsOwn, "heights">): boolean => bulbs < BULBS.burns;

const middleOf = ({ x0, x1, z0, z1, y }: Edges): Spot => ({ x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 });
function moveBites(w: World<RoofsOwn>, dt: number): void {
  const { bites } = w.own.heights;
  const cock = w.foes.find(({ beat, who }) => beat === "champion" && who === "weathercock");
  if (cock) {
    cock.guard = CHAMPION;
    // Somebody comes to help it, once half of it is gone.
    const state = w.beats.champion!;
    if (cock.health <= barOf(cock).health / 2) state.queue = state.queue.map((one) => (one.after === 9999 ? { ...one, after: w.time - state.begun! + 0.4 } : one));
  }
  // Felled in one go from more than half: nobody comes to help it any more, or the beat would never end.
  else if (isLive(w, "champion")) {
    const state = w.beats.champion!;
    if (!state.queue.some(({ who }) => who === "weathercock")) state.queue = state.queue.filter(({ after }) => after !== 9999);
  }
  for (const { id, edges } of BITES) {
    const { x0, x1, z0, z1 } = edges;
    const was = bites[id]!;
    const here = cock !== undefined && cock.x > x0 - 0.3 && cock.z >= z0 && cock.z < z1;
    if (was === null) {
      if (!here || (cock.own as CockOwn).how !== "brink") continue;
      bites[id] = 0;
      layZone(w, null, middleOf(edges), { kind: "rim", hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, warn: BITE.holds, lasts: 0.05, damage: 0, slows: 0.65 });
      say(w, "crack", middleOf(edges), 1.6);
      continue;
    }
    // It holds until the cock has clawed itself back from it.
    if (was < BITE.holds && was + dt >= BITE.holds && here) continue;
    if (passes(was, dt, BITE.holds)) {
      say(w, "breaks", middleOf(edges), 1.5);
      swap(w, id, false);
    }
    bites[id] = was + dt;
  }
}

export function moveHeights(w: World<RoofsOwn>, dt: number): void {
  const { hero, own } = w;
  const { heights, wind } = own;
  // The aerial rolls to one side in a gust, and to the other in the next.
  if (hero.on?.tag === "aerial" && !hero.leap && wind.force > 0.05) drags(hero, 0, heights.rolls * 2.4 * wind.force, 0.09, dt);
  if (wind.t < 0.1) heights.rolls = wind.gusts % 2 ? 1 : -1;
  if (isLive(w, "poster")) {
    const was = heights.bulbs;
    heights.bulbs = (was + dt) % BULBS.every;
    if (passes(was, dt, BULBS.burns)) say(w, "bulbs-out", { x: 4, y: CATWALK.y + 3, z: 110 });
    if (heights.bulbs < was) say(w, "bulbs-on", { x: 4, y: CATWALK.y + 3, z: 110 });
    // In the dark they see nothing to stare at.
    if (!burns(own)) for (const foe of w.foes) if (foe.who === "eyewall" && foe.beat === "poster") {
      if (foe.mood === "chase") foe.t = Math.min(foe.t, 0.4);
      (foe.own as { seen: number }).seen = 0;
    }
  }
  if (isLive(w, "slide")) {
    const { reels } = heights;
    if ((reels.t += dt) >= REEL.every) {
      reels.t -= REEL.every;
      const side = reels.count++ % 2 ? -REEL.aside : REEL.aside;
      const [dx, dz] = [SLIDE.to.x - SLIDE.from.x, SLIDE.to.z - SLIDE.from.z];
      const long = Math.hypot(dx, dz);
      layZone(w, null, { x: SLIDE.from.x - (dz / long) * side, y: SLIDE.from.y, z: SLIDE.from.z + (dx / long) * side }, {
        kind: "reel", r: REEL.r, warn: 0.3, lasts: (long + 2) / REEL.speed, damage: REEL.damage, push: 2, vx: (dx / long) * REEL.speed, vz: (dz / long) * REEL.speed,
      });
      say(w, "reel", SLIDE.from);
    }
  }
  for (const zone of w.zones) if (zone.kind === "reel") zone.y = footing(w, { x: zone.x, y: zone.y, z: zone.z }, 0.3)?.y ?? zone.y - 4 * dt;
  moveBites(w, dt);
}

// ---------- The machine that plays it ----------

const leeward = (w: World<RoofsOwn>, far: number): boolean => {
  const { hero, own: { wind: { way } } } = w;
  return footing(w, { x: hero.x + Math.sin(way) * far, y: hero.y, z: hero.z + Math.cos(way) * far }) !== null;
};
export function pilotHeights(w: World<RoofsOwn>, draft: Orders): Orders | null {
  const { hero, own: { wind } } = w;
  const tag = hero.on?.tag;
  // Wherever the wind could carry him off, he leans against it.
  if (wind.on && wind.sign > 0.5 && !wind.sheltered && ["stair", "loft-roof", "ridge", "cinema", "yard"].includes(tag ?? "") && !leeward(w, tag === "loft-roof" ? 4 : 3)) return against(draft, wind.way + Math.PI);
  // Before the aerial he waits for the calm, a little inside the edge.
  if (isLive(w, "mast") && tag === "loft-roof" && !w.foes.length && !(wind.t > 0.35 && wind.t < 1.9)) return walkTo(w, draft, { x: 20.2, z: 58.6 }, 0.3);
  // Not on into the cinema while something still looks through the poster.
  if (isLive(w, "poster") && hero.x > 9 && hero.z < 106.5) return walkTo(w, draft, { x: hero.z < 98 && hero.z > 88.2 ? hero.x : 11.5, z: 109 });
  // Along the edge first, and then over it where the screen lies.
  if (isLive(w, "slide") && tag === "cinema" && !w.foes.length && Math.abs(hero.x - 12.6) > 0.8) {
    // Through the rows by the aisle.
    if (hero.z > 88.2) {
      const between = [94.7, 92.3, 89.7].reduce((a, b) => (Math.abs(b - hero.z) < Math.abs(a - hero.z) ? b : a));
      if (Math.abs(hero.x - 8.4) < 1.4) return walkTo(w, draft, { x: 8.4, z: 86 });
      return walkTo(w, draft, { x: Math.abs(hero.z - between) > 0.5 ? hero.x : 8.4, z: between }, 0);
    }
    return walkTo(w, draft, { x: 12.6, z: 84.4 });
  }
  // He leaves the slide where it is nearest to the loft.
  if (tag === "slide" && hero.z < 72.5) return walkTo(w, draft, { x: 18, z: 68.2 });
  // Out from behind the flower horn in the corner of the garden.
  if (w.part === 3 && hero.on?.tag !== "stair" && hero.x > 11.6 && hero.x < GARDEN.x1 && hero.z > 65.3 && hero.z < GARDEN.z1) return walkTo(w, draft, { x: 11.2, z: hero.z }, 0);
  if (isLive(w, "crown") && tag !== "stair") return { ...draft, ...STANDS };
  return null;
}
