import type * as THREE from "three";
import type { Kit, Place } from "../things";
import { buildSanctumFloor, createSanctumWater, type SanctumWater } from "./nightwatch-arena-floor";
import { type Lights, SANCTUM, SANCTUM_MOOD, siteOf } from "./nightwatch-arena-kit";
import { buildSanctumProps, createSanctumShutters, type SanctumShutters } from "./nightwatch-arena-props";
import { buildSanctumWalls, createSanctumMist, createSoftHalos } from "./nightwatch-arena-walls";

/**
 * Stage 3 Boss Arena: "The Flooded Shaft-Well / Sleepless Sanctum" (for The Night Watch).
 * Assembles the three modular PaintMesh builders (floor/jetty/plinth, 3-storey octagonal brick & plaster shaft,
 * deeply sagged forged-iron catenary chains & perimeter wreckage) plus glassy mirror-water, soft VFX lantern halos,
 * drifting cold moonlight mist ribbons, and animated skywell storm shutters.
 */

export interface SanctumBuilt {
  mesh: ReturnType<typeof siteOf>["mesh"];
  lamps: Lights["lamps"];
  halos: Lights["halos"];
  bounds: typeof SANCTUM.bounds;
  storeys: typeof SANCTUM.storeys;
}

export function buildSanctum(): SanctumBuilt {
  const site = siteOf(309);
  buildSanctumFloor(site);
  buildSanctumWalls(site);
  buildSanctumProps(site);
  return {
    mesh: site.mesh,
    lamps: site.lamps,
    halos: site.halos,
    bounds: SANCTUM.bounds,
    storeys: SANCTUM.storeys,
  };
}

export interface SanctumRuntime {
  readonly water: SanctumWater;
  readonly shutters: SanctumShutters;
  readonly haloMesh: THREE.Mesh;
  readonly mist: ReturnType<typeof createSanctumMist>;
}

export function createSanctumRuntime(kit: Kit, built: SanctumBuilt): SanctumRuntime {
  const water = createSanctumWater(kit.view, built.lamps);
  const shutters = createSanctumShutters(kit);
  const haloMesh = createSoftHalos(kit.view, built.halos);
  const mist = createSanctumMist(kit.view);
  haloMesh.visible = true;
  shutters.openAll();
  return { water, shutters, haloMesh, mist };
}

let cachedBuilt: SanctumBuilt | null = null;

/** DreamAction-compatible `Place` export ready to plug directly into Level 9's Stage 3 encounter or standalone preview. */
export const nightwatchArena: Place = {
  mood: SANCTUM_MOOD,
  giants: { back: 1.8, up: 1.1 },
  build() {
    cachedBuilt = buildSanctum();
    return {
      mesh: cachedBuilt.mesh,
      lamps: cachedBuilt.lamps,
      bounds: cachedBuilt.bounds,
      storeys: cachedBuilt.storeys,
    };
  },
  create(kit) {
    const built = cachedBuilt ?? buildSanctum();
    const runtime = createSanctumRuntime(kit, built);
    return {
      show({ dream }) {
        runtime.water.show(dream, 0.92 + 0.16 * Math.sin(dream * 2.2));
        runtime.mist.show(dream, 1.0);
      },
    };
  },
};
