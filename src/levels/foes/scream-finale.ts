import type { Attack, BossPlan } from "../boss";
import { face, gapTo } from "../minds";
import { ahead, blow, clamp, type Foe, headingTo, layZone, passes, type Spot, turnTo, type World } from "../world";
import type { Voice } from "./scream-voice";

/**
 * The Final Cadenza: under the stage the robe has come undone, and two harps that were folded in it are her wings.
 * Above she sang at him from afar; here she comes to him, and every string she has strikes along the floor.
 */

/** `lands` is when the swoop is over, `again` the second stroke, `echo` the one that a shot at the jewel takes back. */
export const CADENZA = {
  slash: { seconds: 3.85, warn: 1.3, marks: 0.5, leaps: 0.95, again: 2.15 },
  gliss: { seconds: 3.6, warn: 1.25, every: 0.15 },
  rondo: { seconds: 3.1, warn: 1.1 },
  tutti: { seconds: 8.9, warn: 2.2, marks: 0.9, cross: 4.7, echo: 7.1 },
} as const;
/** Strings of the glissando, and the angle between two of them. */
export const STRINGS = { count: 5, apart: 0.42 } as const;
/** The rows of the great organ: half their width, and from the middle of one to the next. */
export const ROWS = { hw: 1.3, apart: 5.4, long: 13 } as const;
const REACH = { near: 3, sweep: 4.2 } as const;

/** Where her last form belongs: the middle of the arena that the level gives her, or wherever she changed. */
const middleOf = (w: World, foe: Foe): Spot => w.level.beats.find(({ turns }) => turns)?.turns ?? foe.home;
/** Glides to a place; it slows down as it comes near. */
function glide(foe: Foe, to: { x: number; z: number }, quick: number, most: number): void {
  const [dx, dz] = [to.x - foe.x, to.z - foe.z];
  const far = Math.hypot(dx, dz);
  const speed = Math.min(most, far * quick);
  if (far > 0.05) [foe.vx, foe.vz] = [(dx / far) * speed, (dz / far) * speed];
}

// Both wings go up, she swoops to three metres before him, and they close like scissors, twice. Behind her there is nothing.
const slash: Attack<Voice> = {
  ...CADENZA.slash, far: 13, weight: 1.35,
  step(w, foe, at, dt) {
    const { marks, leaps, warn, again } = CADENZA.slash;
    const mark = foe.own.cross;
    if (at < marks) face(foe, headingTo(foe, w.hero), dt, 0.12);
    if (passes(at - dt, dt, marks)) {
      foe.heading = headingTo(foe, w.hero);
      const goes = Math.max(0, gapTo(w, foe) - REACH.near);
      Object.assign(mark, ahead(foe, goes), { heading: foe.heading });
      for (const [turn, when, long, damage] of [[0.3, warn, REACH.sweep, 16], [-0.3, again, REACH.sweep + 1, 18]] as const) {
        const heading = mark.heading + turn;
        layZone(w, foe, ahead({ ...mark, heading: mark.heading }, long / 2 + 0.35), {
          kind: "scream-slash", hw: 2.1, hd: long / 2, turn: heading, tall: 2.6, warn: when - at, lasts: 0.16, damage, push: 5,
        });
      }
    }
    if (at >= leaps && at < warn) {
      const left = Math.max(dt, warn - at);
      [foe.vx, foe.vz] = [(mark.x - foe.x) / left, (mark.z - foe.z) / left];
    }
    if (passes(at - dt, dt, warn) || passes(at - dt, dt, again)) blow(w, foe, ahead(foe, 2.4, 0, 1.6));
  },
};

// The strings of both wings, let go one after another from one side to the other. One stands between two of them.
const gliss: Attack<Voice> = {
  ...CADENZA.gliss, near: 4,
  step(w, foe, at, dt) {
    const { warn, every } = CADENZA.gliss;
    if (at < 0.3) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, 0.3)) {
      foe.heading = headingTo(foe, w.hero);
      for (let i = 0; i < STRINGS.count; i++) {
        const turn = foe.heading + (i - (STRINGS.count - 1) / 2) * STRINGS.apart * foe.side;
        layZone(w, foe, ahead({ ...foe, heading: turn }, 11), { kind: "scream-string", hw: 0.5, hd: 9.8, turn, tall: 3, warn: warn + i * every - at, lasts: 0.14, damage: 15 });
      }
    }
    for (let i = 0; i < STRINGS.count; i++) if (passes(at - dt, dt, warn + i * every)) blow(w, foe, ahead(foe, 1, 0, 3));
    if (at > 2.6 && at - dt <= 2.6) foe.side = foe.side === 1 ? -1 : 1;
  },
};

// Whoever stands at her hem is caught in the ribbons as she turns.
const rondo: Attack<Voice> = {
  ...CADENZA.rondo, far: 6.8, weight: 1.2,
  step(w, foe, at, dt) {
    if (passes(at - dt, dt, 0.1)) layZone(w, foe, foe, { kind: "scream-rondo", r: 5.2, warn: CADENZA.rondo.warn - at, lasts: 0.3, damage: 16, push: 7, tall: 2.4 });
    if (passes(at - dt, dt, CADENZA.rondo.warn)) blow(w, foe);
  },
};

// The whole orchestra: three rows of the organ, then the crossed chord on his mark, and its echo on the gaps, unless the jewel is struck while it flares.
const tutti: Attack<Voice> = {
  ...CADENZA.tutti,
  may: (_, { own }) => own.calls,
  step(w, foe, at, dt) {
    const { marks, warn, cross, echo } = CADENZA.tutti;
    const { own } = foe;
    const middle = middleOf(w, foe);
    if (passes(at - dt, dt, dt)) own.calls = false;
    if (at < marks + 0.6) glide(foe, middle, 5, 14);
    face(foe, headingTo(foe, w.hero), dt, at < cross ? 0.08 : 0.03);
    if (passes(at - dt, dt, marks)) {
      // Along the hall the first time, across it the second. One row lies where he stands.
      const across = own.phase > 1;
      const him = across ? w.hero.z - middle.z : w.hero.x - middle.x;
      const first = him - Math.round(him / ROWS.apart) * ROWS.apart;
      for (const row of [-1, 0, 1]) {
        const off = clamp(first, -2.7, 2.7) + row * ROWS.apart;
        layZone(w, foe, { x: middle.x + (across ? 0 : off), y: foe.y, z: middle.z + (across ? off : 0) }, {
          kind: "scream-row", hw: ROWS.hw, hd: ROWS.long, turn: across ? Math.PI / 2 : 0, tall: 3, warn: warn - at, lasts: 0.4, damage: 18,
        });
      }
      blow(w, foe, { x: middle.x, y: foe.y + 4, z: middle.z });
    }
    if (passes(at - dt, dt, warn)) blow(w, foe, { x: middle.x, y: foe.y + 1, z: middle.z });
    const mark = own.cross;
    if (passes(at - dt, dt, cross - 1.3)) {
      Object.assign(mark, { x: w.hero.x, y: foe.y, z: w.hero.z, heading: foe.heading });
      for (const side of [-1, 1]) layZone(w, foe, mark, { kind: "scream-cross", hw: 1.04, hd: 16, turn: mark.heading + (side * Math.PI) / 4, warn: cross - at, lasts: 0.2, damage: 20 });
    }
    if (passes(at - dt, dt, cross)) {
      own.flare = true;
      blow(w, foe);
      for (const side of [-1, 1]) {
        const line = { ...mark, heading: mark.heading + (side * Math.PI) / 4 };
        for (const offset of [-3.7, 3.7]) layZone(w, foe, ahead(line, 0, offset), { kind: "scream-echo", hw: 1.68, hd: 16, turn: line.heading, warn: echo - at, lasts: 0.2, damage: 14 });
      }
    }
    if (passes(at - dt, dt, echo) && own.flare) blow(w, foe);
    if (at >= echo) own.flare = null;
  },
};

/** While the echo hangs in the air, the jewel lies open for it. */
export const flares = (foe: Foe<Voice>): boolean => foe.attack === "tutti" && foe.own.flare === true;
/** Struck in that moment, she loses the echo. */
export function quieten(w: World, foe: Foe<Voice>): void {
  foe.own.flare = false;
  w.zones = w.zones.filter(({ by, kind }) => by !== foe.id || kind !== "scream-echo");
  w.events.push({ kind: "own", what: "scream-quiet", ...ahead(foe, 0.9, 0, 2.9) });
}

export const finale: BossPlan<Voice> = {
  attacks: { slash, gliss, rondo, tutti }, keeps: 6.5, pause: [0.75, 0.6, 0.55], turns: 0.1, falters: 600, hide: 0.46,
  changes: (_, { own }) => void (own.calls = true),
  // The robe comes undone while the stage carries her down, and she lets herself be carried to its middle.
  breaks(w, foe, dt) {
    if (foe.t > 0.5) glide(foe, middleOf(w, foe), 1.4, 5);
    const way = headingTo(foe, w.hero);
    if (Math.abs(turnTo(foe.heading, way)) > 0.02) face(foe, way, dt, 0.04);
  },
};
/** What has not been heard yet goes first, so that nobody misses any of it; a mark on the bar calls for the orchestra before anything else. */
for (const [name, attack] of Object.entries(finale.attacks)) if (name !== "tutti") attack.may = (w, foe) => {
  const { calls, heard, last } = foe.own;
  if (calls && last !== "tutti") return false;
  const gap = gapTo(w, foe);
  return !heard[name] || Object.entries(finale.attacks).every(([other, { near = 0, far = 99 }]) => other === "tutti" || heard[other] || gap < near || gap > far);
};
