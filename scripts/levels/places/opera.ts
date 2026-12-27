import { WALLS } from "../../../src/levels/places/opera-plan";
import { OVERHEAD } from "../../../src/levels/places/opera-beyond";
import type { Glim, Shade } from "../mood";
import type { Place } from "../things";
import { buildAbove } from "./opera-above";
import { buildBelow } from "./opera-below";
import { buildBeyond } from "./opera-beyond";
import { buildCeilings, KEEPS } from "./opera-ceilings";
import { buildChamber } from "./opera-chamber";
import { buildCourt } from "./opera-court";
import { buildDance } from "./opera-dance";
import { buildFront } from "./opera-front";
import { buildHouse } from "./opera-house";
import { buildWalls } from "./opera-dress";
import { siteOf } from "./opera-kit";
import { moves } from "./opera-moves";
import { buildOrgan } from "./opera-organ";
import { buildStage } from "./opera-stage";
import { buildUnder } from "./opera-under";

/** How the Hushed Opera looks. The plan is `src/levels/places/opera-plan.ts`; the blueprint, `docs/arena/levels/OPERA.md`. */

/** Four storeys of light, each beginning right below a floor: the canal; the house from the room of the thunder to the salon; the balcony and the ballroom's ceiling; the dome and the flies. */
const STOREYS = { from: -16.25, each: 11.05, count: 4 } as const;
/** How far up or down a lamp is seen in the next storey as well, so that no wall is cut in two by the light. */
const SPILLS = 4;
function spread(lamps: readonly Glim[]): Glim[] {
  const { from, each, count } = STOREYS;
  return lamps.flatMap((lamp) => {
    const own = Math.max(0, Math.min(count - 1, Math.floor((lamp.y - from) / each)));
    const [floor, top] = [from + own * each, from + (own + 1) * each];
    // The ballroom's own light hardly passes its ceiling: up there it has to be dark.
    const inBall = lamp.y < OVERHEAD.y && Math.hypot(lamp.x - OVERHEAD.x, lamp.z - OVERHEAD.z) < 17;
    return [
      lamp,
      ...(own > 0 && lamp.y - floor < SPILLS ? [{ ...lamp, y: floor - 0.8 }] : []),
      ...(own < count - 1 && top - lamp.y < SPILLS ? [{ ...lamp, y: top + 0.8, power: lamp.power * (inBall ? 0.3 : 1) }] : []),
    ];
  });
}
/** Straight walls keep the lamps of one room out of the next. */
const shades = (): Shade[] => WALLS.flatMap((wall) => {
  if (wall.shape !== "box" || wall.id || wall.tag === "thing") return [];
  const quarters = (wall.turn ?? 0) / (Math.PI / 2);
  if (Math.abs(quarters - Math.round(quarters)) > 0.01) return [];
  const [hw, hd] = Math.round(quarters) % 2 ? [wall.hd, wall.hw] : [wall.hw, wall.hd];
  // What encloses the chamber keeps no light from the stage above it. And the walls of a room below the balcony's height cast
  // nothing in the next storey, though they end in it: else they would grow dark again from there on.
  const border = STOREYS.from + 2 * STOREYS.each;
  const ends = wall.tag === "chamber" ? wall.high : wall.low < border - 0.5 && wall.high < border + 4.6 ? Math.min(wall.high, border) : null;
  return [{ x: wall.x, z: wall.z, hw, hd, ...(ends !== null && { high: ends }) }];
});

export const place: Place = {
  // The finale's singer is taller than the other giants, and her face has to stay in the picture.
  giants: { back: 1.5, up: 0.6 },
  keeps: KEEPS,
  mood: {
    air: "#382449", haze: { clear: 18, each: 0.012, most: 0.8 }, below: "#554767", above: "#767dac", moon: "#aba8e4", from: [-0.4, 0.68, -0.55],
    sky: {
      low: "#934978", high: "#241843", pale: "#c29bcc", dark: "#1e123b", whirls: 0.94, whirl: "#a7afeb", stars: 32, star: "#ffe3c4",
      moon: { heading: -0.54, up: 0.39, size: 0.096, color: "#ffe6cd", ring: "#feaab4", full: false },
    },
  },
  build() {
    const site = siteOf(712);
    for (const put of [buildWalls, buildFront, buildHouse, buildUnder, buildDance, buildOrgan, buildStage, buildChamber, buildBelow, buildBeyond, buildAbove, buildCeilings, buildCourt]) {
      put(site);
      if (new URLSearchParams(globalThis.location?.search ?? "").has("count")) console.log(put.name, site.mesh.triangles, site.mesh.rounds.length, site.lamps.length);
    }
    return { mesh: site.mesh, lamps: spread(site.lamps), shades: shades(), bounds: [-70, 54, 205, 460], storeys: STOREYS };
  },
  create: moves,
};
