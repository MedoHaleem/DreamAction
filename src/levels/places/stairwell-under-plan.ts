import type { Floor, Pose, Spot, Wall, WallBox } from "../ground";
import { across, at, DEG, degTo, DOORWAYS, off, ring, stair, TORN, TOWER, Y } from "./stairwell-plan";

/**
 * Around the tower in the wind, down on the long hand of its backward dial, and in under the glass, to the wheel that makes the beat.
 * In the round of the tower, as the shaft is: degrees fall as he goes on.
 */

// ---------- The ledge ----------

/** From the door as far as the gap, and from there as a broad balcony; the last of it leads to the long hand. */
export const OUT = {
  r0: 16.95, r1: 21.2, path: 19, first: { from: -66, to: -98, low: -16.9 }, gap: [-98, -118], broad: { from: -118, to: -156, r1: 23.2, y: -17.6 }, last: { from: -156, to: -174.3, r1: 22.2, low: -18 },
} as const;
/** Buttresses against the wall. Behind each of them, on the side to which the wind blows, he stands in the lee. */
export const BUTTRESSES = [-76, -90, -128.5, -145] as const;
export const BUTTRESS = { out: 1.55, hw: 0.45, lee: 6.2 } as const;
/** It blows along the wall, the way he goes, and a little outwards: on every fourth beat, for so many beats, with so many to be heard coming. */
export const GUST = { every: 4, warns: 1, lasts: 1.35, along: 3.4, out: 1.9 } as const;

// ---------- The long hand ----------

/** The backward dial on the outside, and the cradle at the tip of its long hand: from twelve down to six, a jerk on every beat. */
export const CRADLE = { x: 0, y: -25.5, z: -20.6, r: 7.5, hw: 2.5, hd: 1.4, step: 15, beats: 12, high: 1 } as const;
export const cradleAt = (deg: number): Spot => ({ x: CRADLE.x + Math.sin(deg * DEG) * CRADLE.r, y: CRADLE.y + Math.cos(deg * DEG) * CRADLE.r, z: CRADLE.z });

// ---------- Under the glass ----------

export const GALLERY = { r0: 8.5, r1: 15.5, y: -33, from: -166, to: -400 } as const;
/** A wreath of gas flames, and below it a wheel whose spokes throw their shadows on the gallery. */
export const WREATH = { r: 6, y: -25 } as const;
export const SPOKES = { count: 6, y: -27, r: 5.2, wide: 24, step: 15 } as const;

// ---------- The quick stair ----------

export const QUICK = { gap: [-450, -470], brink: -35.5, landing: -490, y: -36.4, foot: -560, narrow: { r0: 12.9, r1: 15.8, mid: 14.35 } } as const;
/** The little sister: it swings through that gap, there and back in two beats. */
export const SISTER = { deg: -100, pivot: -23.6, far: 11.5, period: 2, long: Math.hypot(11.5, 11.6), hurried: 1.9, half: { out: 1.2, up: 1.2, thick: 0.13 } } as const;

// ---------- The escapement ----------

/** A ring of brass teeth around the pit, which jerks on by one tooth; a rim of stone around it stands still. */
export const ESCAPEMENT = { y: -41, r0: 6.5, r1: 12.6, path: 11, teeth: 30, step: -12, rim: 15.9 } as const;
/** Where the claws of the anchor come down: the first on the tick, the second on the tock. */
export const CLAWS = [{ deg: 80 }, { deg: -40 }].map(({ deg }) => ({ deg, r: 2.4, ...at(9.8, deg, ESCAPEMENT.y) }));
export const CLAW = { damage: 22, foes: 34, warn: 0.95, push: 6 } as const;
/** Three pins of amber on the wall: each lies bare for as long as the claw beside it is up. */
export const PINS = [{ deg: 58, claw: 0 }, { deg: -62, claw: 1 }, { deg: -2, claw: 0 }].map(({ deg, claw }) => ({ deg, claw, ...at(15.2, deg, ESCAPEMENT.y + 2.6) }));
export const PIN = { health: 36, r: 0.36 } as const;
export const LIFT = { ...at(18.75, DOORWAYS.lift.deg, ESCAPEMENT.y), hw: 1.75, hd: 1.75, top: Y.dial, seconds: 13 } as const;

const { first, broad, last, gap } = OUT;
const { narrow } = QUICK;
/** Before the last lift is up nobody stands on the sill it leads to: it lies below the inner corner of the balcony, and would catch whoever falls there. */
export const TOP_SILL = "top-sill";
/** Out through a door in the wall, as wide as that. */
const sill = (deg: number, y: number, near: number, far: number): Floor => {
  const { x, z } = at((near + far) / 2, deg, y);
  return { shape: "box", x, z, hw: 1.7, hd: (far - near) / 2, turn: deg * DEG, y, tag: "sill" };
};
export const floors: readonly Floor[] = [
  // Where the wind can take him over the edge it is open; before the gap he stops.
  ring(TORN.to + 366, first.from, TORN.y, OUT.r0, OUT.r1, { tag: "outside" }),
  stair(first.from, -90, TORN.y, TORN.y + (first.low - TORN.y) * 0.75, OUT.r0, OUT.r1, { tag: "outside", open: true }),
  stair(-90, gap[0], TORN.y + (first.low - TORN.y) * 0.75, first.low, OUT.r0, OUT.r1, { tag: "outside" }),
  ring(gap[1], broad.to, broad.y, OUT.r0, broad.r1, { tag: "outside", open: true }),
  stair(last.from, last.to, broad.y, last.low, OUT.r0, last.r1, { tag: "outside" }),
  { shape: "box", x: 0, z: 0, hw: CRADLE.hw, hd: CRADLE.hd, y: 0, mover: "cradle", tag: "cradle" },
  sill(180, GALLERY.y, 14.8, 19.35),
  ring(GALLERY.from, GALLERY.to, GALLERY.y, GALLERY.r0, GALLERY.r1 + 0.45, { tag: "under" }),
  stair(GALLERY.to, QUICK.gap[0], GALLERY.y, QUICK.brink, 9, 15.9, { tag: "under" }),
  ring(QUICK.gap[1], QUICK.landing, QUICK.y, 9, 15.9, { tag: "under" }),
  stair(QUICK.landing, QUICK.foot, QUICK.y, ESCAPEMENT.y, narrow.r0, narrow.r1, { tag: "under" }),
  { shape: "ring", x: 0, z: 0, r0: ESCAPEMENT.r0, r1: ESCAPEMENT.r1, y: 0, mover: "escapement", tag: "teeth" },
  ring(QUICK.foot, QUICK.landing - 360, ESCAPEMENT.y, ESCAPEMENT.r1, ESCAPEMENT.rim, { tag: "rim" }),
  sill(DOORWAYS.lift.deg, ESCAPEMENT.y, 15.4, 17.05),
  { shape: "box", x: 0, z: 0, hw: LIFT.hw, hd: LIFT.hd, y: 0, mover: "lift", tag: "lift" },
  { ...sill(DOORWAYS.top.deg, Y.dial, 15, 17.05), id: TOP_SILL },
];

/** Rails on the open side of a round way, `see` through. */
const railing = (r: number, from: number, to: number, y: number, high = 1): WallBox[] => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / 9));
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = [i, i + 1].map((k) => at(r, from + ((to - from) * k) / n, y)) as [Spot, Spot];
    return { shape: "box", x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hw: 0.06, hd: Math.hypot(b.x - a.x, b.z - a.z) / 2, turn: degTo(a, b) * DEG, low: y, high: y + high, see: true, tag: "rail" };
  });
};
const SKIRT = 9;
const long = QUICK.foot - QUICK.landing;
const cage = (side: -1 | 1): Wall => {
  const p = off(LIFT, DOORWAYS.lift.deg + 90, side * (LIFT.hw + 0.06));
  return { shape: "box", x: p.x, z: p.z, hw: 0.06, hd: LIFT.hd, turn: DOORWAYS.lift.deg * DEG, low: ESCAPEMENT.y, high: Y.dial + 3, see: true, tag: "cage" };
};
const cageEnd = off(LIFT, DOORWAYS.lift.deg, LIFT.hd + 0.06);

export const walls: readonly Wall[] = [
  ...BUTTRESSES.map((deg): Wall => {
    const { x, z } = at(TOWER.foot + 0.8 + BUTTRESS.out / 2, deg, 0);
    return { shape: "box", x, z, hw: BUTTRESS.hw, hd: BUTTRESS.out / 2, turn: deg * DEG, low: -23, high: -11.5, tag: "buttress" };
  }),
  ...railing(last.r1 - 0.1, last.from, last.to + 6, broad.y),
  // Around the cradle, open on both sides where he steps in and out: its floor keeps him there.
  { shape: "box", x: 0, z: -CRADLE.hd, hw: CRADLE.hw, hd: 0.05, low: 0, high: CRADLE.high, mover: "cradle", see: true, tag: "cradle" },
  ...[-1, 1].map((side): Wall => ({ shape: "box", x: 1.55 * side + (side > 0 ? 0.9 : 0.35), z: CRADLE.hd, hw: 0.05, hd: 0.05, low: 0, high: CRADLE.high, mover: "cradle", see: true, tag: "cradle" })),
  ...railing(GALLERY.r0 + 0.1, GALLERY.from, GALLERY.to, GALLERY.y),
  across(GALLERY.from + 0.4, GALLERY.r0, GALLERY.r1 + 0.5, GALLERY.y, GALLERY.y + 4, { tag: "under" }),
  // Stone below the narrow half of the stair, so that nobody walks where it is too low.
  ...Array.from({ length: SKIRT }, (_, i): Wall => {
    const deg = QUICK.landing + (long * (i + 0.5)) / SKIRT;
    const { x, z } = at(narrow.r0 + 0.14, deg, 0);
    return { shape: "box", x, z, hw: narrow.r0 * Math.tan((Math.abs(long) * DEG) / SKIRT / 2) + 0.05, hd: 0.13, turn: deg * DEG, low: ESCAPEMENT.y, high: QUICK.y + ((ESCAPEMENT.y - QUICK.y) * (i + 1)) / SKIRT, tag: "skirt" };
  }).filter((wall) => wall.high > wall.low + 0.2),
  across(QUICK.landing - 0.4, narrow.r0, narrow.r1 + 0.2, ESCAPEMENT.y, QUICK.y - 0.4, { tag: "skirt" }),
  cage(-1), cage(1), { shape: "box", x: cageEnd.x, z: cageEnd.z, hw: LIFT.hw, hd: 0.06, turn: DOORWAYS.lift.deg * DEG, low: ESCAPEMENT.y, high: Y.dial + 3, see: true, tag: "cage" },
  // The claws themselves, as high as they are at the time.
  { shape: "box", x: 0, z: 0, hw: SISTER.half.thick, hd: SISTER.half.out, low: -SISTER.half.up, high: SISTER.half.up, mover: "sister", tag: "blade" },
];

export const movers: Readonly<Record<string, Pose>> = {
  cradle: { ...cradleAt(0), turn: 0 }, sister: { x: 0, y: SISTER.pivot - SISTER.long, z: 0, turn: SISTER.deg * DEG },
  escapement: { x: 0, y: ESCAPEMENT.y, z: 0, turn: 0 }, lift: { x: LIFT.x, y: LIFT.y, z: LIFT.z, turn: DOORWAYS.lift.deg * DEG },
};
export const rides: Readonly<Record<string, readonly Spot[]>> = {
  cradle: Array.from({ length: CRADLE.beats + 1 }, (_, i) => cradleAt(i * CRADLE.step)),
  lift: Array.from({ length: 10 }, (_, i) => ({ x: LIFT.x, y: LIFT.y + ((LIFT.top - LIFT.y) * i) / 9, z: LIFT.z })),
};
