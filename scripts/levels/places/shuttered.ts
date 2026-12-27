import type { Mood } from "../mood";
import type { Place } from "../things";
import { STOREYS } from "./shuttered-kit";
import { moves } from "./shuttered-moves";
import { rooms } from "./shuttered-rooms";
import { shell } from "./shuttered-shell";
import { upstairs } from "./shuttered-upstairs";
import { downstairs } from "./shuttered-downstairs";
import { furnished } from "./shuttered-furnished";
import { landmarks } from "./shuttered-landmarks";
import { bathSide } from "./shuttered-bath-rooms";
import { deep } from "./shuttered-deep";
import { bellSide } from "./shuttered-bells-rooms";
import { lungSide } from "./shuttered-lung-rooms";
import { chapelSide } from "./shuttered-keys-rooms";
import { siteOf } from "./stairwell-kit";
import type { Hooded } from "./shuttered-kit";

/**
 * The Shuttered House, painted: bone and slate as high as the gaslight reaches, Prussian ink above it, and the moon straight
 * down the shaft. The shell is in `shuttered-shell.ts`, what stands in the rooms in `-rooms`, what moves in `-moves` with `-works`.
 */
const mood: Mood = {
  air: "#0b1526", haze: { clear: 13, each: 0.013, most: 0.74 }, below: "#23283a", above: "#353e52", moon: "#7c88a4", from: [-0.16, 0.95, 0.2],
  sky: {
    low: "#16304f", high: "#0e1f42", pale: "#86a6bd", dark: "#081230", whirls: 0.95, whirl: "#a4bccb", stars: 34, star: "#ffe9b0",
    moon: { heading: 0.35, up: 1.05, size: 0.12, color: "#f1ead0", ring: "#b8c4cf", full: true },
  },
};

let lights: Hooded = { lamps: [], halos: [], hooded: [], flames: [] };

export const place: Place = {
  mood,
  giants: { back: 1.6, up: 0.9 },
  build() {
    const site = Object.assign(siteOf(97), { hooded: [] as Hooded["hooded"], flames: [] as Hooded["flames"] });
    shell(site);
    rooms(site);
    upstairs(site);
    downstairs(site);
    furnished(site);
    landmarks(site);
    chapelSide(site);
    bathSide(site);
    deep(site);
    lungSide(site);
    bellSide(site);
    lights = site;
    return { mesh: site.mesh, lamps: site.lamps, bounds: BOUNDS, storeys: STOREYS };
  },
  create: (kit) => moves(kit, lights, mood, BOUNDS),
};
const BOUNDS: readonly [number, number, number, number] = [-77, 94, -38, 105];
