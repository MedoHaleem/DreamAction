import { Vector4 } from "three";
import { CELLAR } from "../../../src/levels/places/pharmacy-rules";
import type { Place } from "../things";
import { aisle, cold, narrow, roundHall, store } from "./pharmacy-back";
import { below, callers, desk } from "./pharmacy-below";
import { hall, shop, street } from "./pharmacy-front";
import { Fitter } from "./pharmacy-kit";
import { NIGHTS, PATCHES, ROOFS } from "./pharmacy-moods";
import { createMoves } from "./pharmacy-moves";
import { BOUNDS, hangCeiling, hangHalos, hangSigns, layGround, layMist, wakeLights } from "./pharmacy-paint";

/** The Endless Pharmacy: a small shop in a blue street, and what lies behind its back wall. */

const fitter = new Fitter();
export const place: Place = {
  mood: NIGHTS[0]!.mood,
  build() {
    for (const room of [street, shop, hall, aisle, narrow, store, cold, roundHall, callers, desk, below]) room(fitter);
    return { mesh: fitter.mesh, lamps: fitter.lamps, shades: fitter.shades, bounds: BOUNDS };
  },
  create(kit) {
    const { view } = kit;
    const uCold = { value: new Vector4(137.4, 165.4, 1, 0) };
    const ceiling = hangCeiling(view, ROOFS);
    layGround(view, PATCHES, fitter.tubes, uCold);
    hangHalos(view, fitter.halos);
    hangSigns(view, fitter.signs);
    layMist(view, [{ x: [-4.3, 4.3], z: [143.4, 147.6], count: 24, y: -1 }, { x: [-8, 8], z: [148.6, 164.6], count: 90, y: -1 }, { x: [-10.5, 10.5], z: [197.5, 218.5], count: 110, y: CELLAR.y }]);
    return createMoves(kit, { ceiling, lights: wakeLights(view, [[137.4, 165.4], [CELLAR.z0 - 0.4, CELLAR.z1 + 1]]), uCold });
  },
};
