import { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { glim, type Mood } from "../mood";
import type { Place } from "../things";
import { HUB } from "../../../src/levels/places/bridge-plan";
import { buildGirder } from "./bridge-dockyard";
import { buildFerries } from "./bridge-ferries";
import { buildGraveyard } from "./bridge-graveyard";
import { buildHall } from "./bridge-hall";
import { buildHeights } from "./bridge-heights";
import { buildLight } from "./bridge-light";
import { moves, STOREYS } from "./bridge-moves";
import { buildRiverbed } from "./bridge-riverbed";
import { buildTube } from "./bridge-tube";
import { buildRoad, LAMPLIGHT, type Site, siteOf } from "./bridge-road";
import { buildWaterSide } from "./bridge-water-side";

/** The Storm Bridge: turquoise and petrol, foam and rust, and warm lamps that the river puts out one by one. */

const mood: Mood = {
  air: "#1c464c", haze: { clear: 16, each: 0.0095, most: 0.8 }, below: "#1b353b", above: "#294e54", moon: "#5d8a84", from: [0.45, 0.7, 0.4],
  sky: { low: "#1d4f53", high: "#061e27", pale: "#659a8e", dark: "#072832", whirls: 0.96, whirl: "#7db5a5", stars: 0, star: "#ffe098", moon: null },
};
const BOUNDS = [-22, 114, -16, 162] as const;

let site: Site | null = null;
export const place: Place = {
  mood,
  build() {
    const mesh = new PaintMesh();
    site = siteOf(mesh);
    buildRoad(site);
    buildWaterSide(site);
    buildGirder(site);
    // Lamps on high posts light the ground they stand over, and that is one storey further down.
    for (const lamp of site.lamps) lamp.y = Math.min(lamp.y, 5.7);
    buildFerries(site);
    buildGraveyard(site);
    buildRiverbed(site);
    buildLight(site);
    buildHeights(site);
    buildTube(site);
    buildHall(site);
    site.lamps.push(glim(HUB.x, 4.2, HUB.z, "#ffc070", 1.25, 13));
    // In so dark a night every lamp makes an island on the wet road.
    site.lamps.forEach((lamp) => (lamp.power *= LAMPLIGHT));
    return { mesh, lamps: site.lamps, shades: site.shades, bounds: BOUNDS, storeys: STOREYS };
  },
  create: (kit) => moves(kit, site!, BOUNDS),
};
