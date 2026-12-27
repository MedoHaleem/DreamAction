import { random } from "../../../src/ui/campaign/town/mesh";
import type { Mood } from "../mood";
import type { Place } from "../things";
import { type Lights, siteOf, STOREYS } from "./stairwell-kit";
import { chimes } from "./stairwell-chimes";
import { escapement } from "./stairwell-escapement";
import { foundry } from "./stairwell-foundry";
import { glasses } from "./stairwell-glasses";
import { hours } from "./stairwell-hours";
import { ledge } from "./stairwell-ledge";
import { loft, parade } from "./stairwell-loft";
import { moves } from "./stairwell-moves";
import { outside } from "./stairwell-outside";
import { rooms } from "./stairwell-rooms";
import { shop } from "./stairwell-shop";
import { under } from "./stairwell-under";
import { walls } from "./stairwell-walls";
import { ways } from "./stairwell-ways";

/**
 * The clock tower, painted: plum air, brass, cold stone, candles, and at the bottom of it all the dial, lit from below.
 * The shell is in `stairwell-walls.ts`, what he walks on in `-ways`, what people have put there in `-rooms` with `-shop` and `-hours`, the town
 * outside in `-outside`; `-works` has the models of what moves and `-moves` moves them.
 */

const mood: Mood = {
  air: "#1d1838", haze: { clear: 10, each: 0.018, most: 0.7 }, below: "#30243a", above: "#343750", moon: "#5a6b9c", from: [-0.75, 0.6, 0.4],
  sky: {
    low: "#24487c", high: "#14235a", pale: "#8fb0cc", dark: "#0d1648", whirls: 0.95, whirl: "#a9c1da", stars: 34, star: "#ffe098",
    moon: { heading: Math.PI * 2 - 1.03, up: 0.13, size: 0.095, color: "#ffcf5a", ring: "#e9b95e", full: false },
  },
};

/** At the bottom the night is far away, and the light comes from below. */
const deep: Pick<Mood, "air" | "below" | "above" | "moon"> = { air: "#2a1020", below: "#6a2a1c", above: "#2f2840", moon: "#33375a" };

let halos: Lights["halos"] = [];

export const place: Place = {
  mood,
  build() {
    const site = siteOf(41);
    walls(site);
    ways(site);
    rooms(site);
    shop(site);
    hours(site);
    outside(site);
    for (const [i, build] of [chimes, foundry, glasses, loft, parade, ledge, under, escapement].entries()) build({ ...site, next: random(60 + i) });
    ({ halos } = site);
    return { mesh: site.mesh, lamps: site.lamps, bounds: [-24, 60, -48, 24], storeys: STOREYS };
  },
  create: (kit) => moves(kit, halos, mood, deep),
};
