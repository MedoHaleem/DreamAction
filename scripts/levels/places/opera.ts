import { WALLS } from "../../../src/levels/places/opera-plan";
import type { Shade } from "../mood";
import type { Place } from "../things";
import { buildChamber } from "./opera-chamber";
import { buildDance } from "./opera-dance";
import { buildFront } from "./opera-front";
import { buildHouse } from "./opera-house";
import { buildWalls, siteOf } from "./opera-kit";
import { moves } from "./opera-moves";
import { buildOrgan } from "./opera-organ";
import { buildStage } from "./opera-stage";
import { buildUnder } from "./opera-under";

/** How the Hushed Opera looks. The plan is `src/levels/places/opera-plan.ts`; the blueprint, `docs/arena/levels/OPERA.md`. */

/** Two storeys of light, so that the lamps of the orchestra's chamber do not shine through the boards of the stage. */
const STOREYS = { from: -2000.6, each: 2000, count: 2 } as const;
/** Straight walls keep the lamps of one room out of the next. */
const shades = (): Shade[] => WALLS.flatMap((wall) => {
  if (wall.shape !== "box" || wall.id || wall.tag === "thing") return [];
  const quarters = (wall.turn ?? 0) / (Math.PI / 2);
  if (Math.abs(quarters - Math.round(quarters)) > 0.01) return [];
  const [hw, hd] = Math.round(quarters) % 2 ? [wall.hd, wall.hw] : [wall.hw, wall.hd];
  // What encloses the chamber keeps no light from the stage above it.
  return [{ x: wall.x, z: wall.z, hw, hd, ...(wall.tag === "chamber" && { high: wall.high }) }];
});

export const place: Place = {
  // The finale's singer is taller than the other giants, and her face has to stay in the picture.
  giants: { back: 1.5, up: 0.6 },
  mood: {
    air: "#382449", haze: { clear: 18, each: 0.012, most: 0.8 }, below: "#554767", above: "#767dac", moon: "#aba8e4", from: [-0.4, 0.68, -0.55],
    sky: {
      low: "#934978", high: "#241843", pale: "#c29bcc", dark: "#1e123b", whirls: 0.94, whirl: "#a7afeb", stars: 32, star: "#ffe3c4",
      moon: { heading: -0.54, up: 0.39, size: 0.096, color: "#ffe6cd", ring: "#feaab4", full: false },
    },
  },
  build() {
    const site = siteOf(712);
    for (const put of [buildWalls, buildFront, buildHouse, buildUnder, buildDance, buildOrgan, buildStage, buildChamber]) {
      put(site);
      if (new URLSearchParams(globalThis.location?.search ?? "").has("count")) console.log(put.name, site.mesh.triangles, site.mesh.rounds.length, site.lamps.length);
    }
    return { mesh: site.mesh, lamps: site.lamps, shades: shades(), bounds: [-45, 47, 205, 425], storeys: STOREYS };
  },
  create: moves,
};
