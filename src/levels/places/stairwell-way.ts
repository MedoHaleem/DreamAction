import type { Spot } from "../ground";
import { LEADS, NECK, PARADE, UPPER } from "./stairwell-behind-plan";
import { at, DOORWAYS, inHut, HUT, LAST, LEDGE, MEET, NOTCH, off, RIDE, STAIR, TORN, TURN, type Wheel, WHEELS, WINDOW, Y } from "./stairwell-plan";
import { cradleAt, CRADLE, ESCAPEMENT, GALLERY, LIFT, OUT, QUICK } from "./stairwell-under-plan";

/** The way through the whole of the clock tower, corner by corner, and the metres along it at which something begins. */

const { a: A, b: B, c: C } = WHEELS;
const path: Spot[] = [];
/** Metres along the way, by name. */
const marks: Record<string, number> = {};
let s = 0;
function go(...spots: Spot[]): void {
  for (const spot of spots) {
    const last = path.at(-1);
    if (last) s += Math.hypot(spot.x - last.x, spot.y - last.y, spot.z - last.z);
    path.push(spot);
  }
}
const p = (x: number, y: number, z: number): Spot => ({ x, y, z });
const mark = (name: string): void => void (marks[name] = s);
/** Along the winding way, in corners of some six degrees. */
function wind(from: number, to: number, r: number, high: number, low = high): void {
  const n = Math.max(1, Math.round(Math.abs(to - from) / 6));
  for (let i = 0; i <= n; i++) go(at(r, from + ((to - from) * i) / n, high + ((low - high) * i) / n));
}
function rim({ x, y, z }: Wheel, from: number, to: number, r = RIDE): void {
  const n = Math.max(1, Math.round(Math.abs(to - from) / 15));
  for (let i = 0; i <= n; i++) go(off({ x, y, z }, from + ((to - from) * i) / n, r));
}
const { mid } = STAIR;

// The shaft: from the attic to the third wheel, and out on to the balcony.
go(inHut(-0.65, 0.45), inHut(-HUT.hw - 0.8, 0.25));
wind(LEDGE.from, 10, LEDGE.mid, Y.attic);
wind(-4, -22, 11.6, Y.attic);
mark("cuckoo");
wind(-28, -34, 11.6, Y.attic);
wind(-40, TURN.head, mid, Y.attic);
wind(TURN.head - 2, TURN.head - 4, mid, Y.attic - 0.11, Y.attic - 0.22);
mark("broken");
wind(TURN.lip, TURN.gap[0], mid, Y.landing);
mark("gap");
wind(TURN.gap[1], TURN.gap[1] - 6, mid, Y.landing);
mark("over");
wind(TURN.gap[1] - 12, TURN.landing, mid, Y.landing);
mark("clocks");
wind(TURN.gallery[0], TURN.gallery[0] - 11, mid, Y.gallery);
mark("gallery");
wind(TURN.gallery[0] - 16, TURN.gallery[0] - 20, mid, Y.gallery);
wind(NOTCH.from, NOTCH.to, 12.7, Y.gallery);
wind(NOTCH.to - 6, TURN.gallery[1], mid, Y.gallery);
go(at(mid, TURN.gallery[1] - 4, Y.gallery - 0.26));
mark("gears");
wind(TURN.stage[0], TURN.stage[1] + 3, mid, Y.gears);
mark("stage");
rim(A, MEET.on, MEET.ab - 360);
mark("mesh");
rim(B, MEET.ab - 180, MEET.bc);
mark("mesh-c");
rim(C, MEET.bc - 180, MEET.bc - 172, 4.5);
mark("wheel");
rim(C, MEET.bc - 165, MEET.off, 4.5);
go(off(C, MEET.off, 6));
wind(TURN.balcony[0] - 2.5, TURN.balcony[0] - 4, 11.6, Y.gears);
mark("balcony");

// Behind the wall.
go(at(13, 62, Y.gears), at(15.4, DOORWAYS.works.deg, Y.gears), at(18.6, DOORWAYS.works.deg, Y.gears), p(20.4, -12, 11));
mark("chimes");
go(p(23.5, -12, 14.4), p(29, -12, 11.6), p(33.5, -12, 14), p(35, -12, 14));
go(p(42, -14, 14), p(43.8, -14, 14.6));
mark("foundry");
go(p(46, -14, 16.6), p(50.2, -14, 16), p(53.8, -14, 16), p(54.8, -14, 13));
go(p(53.5, -14, 9.6), p(53.5, -14, 7));
mark("numerals");
go(p(47.5, -14, 5.6), p(45.5, -14, 0.2), p(50, -14, -0.8), p(50.2, -14, -3));
mark("glasses");
// Round the outside of the first glass, along the wall of the hall, and in on its far side.
go(p(50.2, -14, -5.9), p(43.4, -14, -5.9), p(40.8, -14, -7.2), p(40.4, -14, -10));
go(off({ x: UPPER.x, y: UPPER.from, z: UPPER.z }, -60, 9));
mark("sandglass");
go(p(47.4, -14, -13.4), p(51, -14, -14));
mark("sinks");
go(p(51, -18.5, -16), NECK.from);
mark("neck");
go(NECK.to, p(36.6, -18.5, -18.9));
mark("rises");
go(p(30.5, -18.5, -17.5), p(30.2, -14.5, -22), p(30.5, -14.5, -28.8));
mark("weights");
const [one, two] = LEADS as readonly [(typeof LEADS)[number], (typeof LEADS)[number]];
go(p(30.9, -14.5, -33.2), p(33.4, -14.5, -36), one, p(one.x, one.y + one.lifts, one.z), p(30.9, two.y, -40.8), two, p(two.x, two.y + two.lifts, two.z), p(23.6, -8.5, -41), p(21.6, -8.5, -40.2), p(17.4, -8.5, -35));
mark("figures");
for (const deg of [150, 180, 210, 240, 270, 300, 330]) go(off({ x: PARADE.x, y: PARADE.y, z: PARADE.z }, deg, 3.1));
go(p(12.2, -8.5, -24.2));
mark("gangway");
go(p(17, -10.4, -16.2), at(20.4, DOORWAYS.wheel.deg, Y.gears), at(14.6, DOORWAYS.wheel.deg, Y.gears));

// For the second time: over the third wheel, and now the stair is there.
mark("overwound");
go(p(C.x + 3.6, C.y, C.z - 1.6), off(C, 35, 3.6), off(C, MEET.off, 6));
wind(TURN.balcony[0] - 2.5, TURN.balcony[0] - 4, 11.6, Y.gears);
mark("again");
wind(TURN.balcony[1] + 4, TURN.balcony[1], mid, Y.gears);
wind(TURN.near[0], TURN.near[1] + 1, 11.4, Y.hanging);
// Out to the second louvre, and from there across the boards towards the last of the chains, so that he sees who is at it.
go(at(WINDOW.r, WINDOW.deg, Y.hanging));
mark("window");
go(at(13, WINDOW.deg - 3, Y.hanging));
mark("chains");
go(at(10.4, WINDOW.deg - 11, Y.hanging), at(10.2, WINDOW.deg - 20, Y.hanging), at(12.4, TURN.far[0] - 2, Y.hanging));
wind(TURN.far[0] - 6, TURN.far[1], LAST.mid, Y.hanging);
go(at(LAST.mid, -405, Y.hanging + ((TORN.y - Y.hanging) * 3) / 12));

// Out into the wind.
mark("ledge");
go(at(LAST.mid, TORN.from, TORN.y), at(LAST.mid, -420, TORN.y), at(18.6, -420, TORN.y));
const { first, broad, last, gap, path: far } = OUT;
wind(first.from, gap[0], far, TORN.y, first.low);
mark("brink");
go(at(far, gap[1], broad.y));
mark("gusts");
wind(gap[1] - 6, broad.to, 19.6, broad.y);
wind(broad.to - 6, last.to + 4, 20.4, broad.y - 0.1, last.low);
go(cradleAt(0));
mark("hand");
for (let i = 1; i <= CRADLE.beats; i++) go(cradleAt(i * CRADLE.step));

// Under the glass.
go(at(17.5, 180, GALLERY.y));
mark("lantern");
wind(-184, -256, 12, GALLERY.y);
mark("shadows");
wind(-262, GALLERY.to, 12, GALLERY.y);
mark("quick");
wind(GALLERY.to - 6, QUICK.gap[0], 12, GALLERY.y + ((QUICK.brink - GALLERY.y) * 6) / 50, QUICK.brink);
mark("sister");
wind(QUICK.gap[1], QUICK.landing + 14, 12.4, QUICK.y);
go(at(QUICK.narrow.mid, QUICK.landing + 7, QUICK.y));
wind(QUICK.landing, QUICK.foot, QUICK.narrow.mid, QUICK.y, ESCAPEMENT.y);
mark("foot");
wind(QUICK.foot - 6, QUICK.foot - 10, 13.6, ESCAPEMENT.y);
mark("escapement");
wind(QUICK.foot - 18, -716, ESCAPEMENT.path, ESCAPEMENT.y);
mark("unhook");
wind(-722, -836, ESCAPEMENT.path, ESCAPEMENT.y);
go(at(13.6, -840, ESCAPEMENT.y), at(16.4, -840, ESCAPEMENT.y));
mark("lift");
go({ ...LIFT, y: LIFT.y }, { ...LIFT, y: LIFT.top }, at(14.6, -480, Y.dial));

// The dial.
mark("dial");
wind(TURN.foot, TURN.foot - 3, LAST.mid, Y.dial);
go(at(12, TURN.foot - 9, Y.dial));
mark("hands");
go(at(4, TURN.foot - 9, Y.dial), at(5, TURN.foot + 171, Y.dial));

export const way: readonly Spot[] = path.map(({ x, y, z }) => ({ x, y, z }));
export const S = marks as Readonly<Record<
  "cuckoo" | "broken" | "gap" | "over" | "clocks" | "gallery" | "gears" | "stage" | "mesh" | "mesh-c" | "wheel" | "balcony" | "chimes" | "foundry" | "numerals" | "glasses" | "sandglass" | "sinks" | "neck" | "rises"
  | "weights" | "figures" | "gangway" | "overwound" | "again" | "window" | "chains" | "ledge" | "brink" | "gusts" | "hand" | "lantern" | "shadows" | "quick" | "sister" | "foot" | "escapement" | "unhook" | "lift" | "dial" | "hands", number>>;
