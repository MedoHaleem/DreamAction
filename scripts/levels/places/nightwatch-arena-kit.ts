import { FINE_STROKES, hex, type Look, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Mood } from "../mood";
import { face, type Four, type Frame, frameAt, type Lights, mixTone, type Site, siteOf } from "./stairwell-kit";

/**
 * Shared architectural dimensions, anchors, palette, and lighting mood for Stage 3's boss arena:
 * "The Flooded Shaft-Well / Sleepless Sanctum" (Final Pass — muted damp masonry, crisp moonlight & ink water).
 */

export const SANCTUM = {
  /** Apothem (center to flat octagon inner gallery face). */
  rInner: 14.4,
  /** Radius to corner brick pier centers (apothem / cos(pi/8) ≈ 15.59 m). */
  rCorner: 14.4 / Math.cos(Math.PI / 8),
  /** Outer recessed boarding-house corridor wall apothem. */
  rWall: 16.0,
  /** Balcony deck cantilever inner edge apothem. */
  rBalcony: 13.45,
  /** Three stacked boarding-house gallery elevations. */
  tiers: [0.0, 4.1, 8.2] as const,
  /** Height of each storey. */
  storeyH: 4.1,
  /** Top of 3rd-storey cornice opening to the swirling Starry Night sky. */
  roofY: 12.4,
  /** Flooded mirror-water surface elevation (cleanly below y = 0 dry jetty & watch-dial face). */
  waterY: -0.032,
  /** Deep sunken stone basin bed beneath water. */
  basinY: -0.55,
  /** Banisher standing anchor at the tip of the broken foreground jetty. */
  hero: { x: 0, y: 0, z: -10.2, heading: 0 } as const,
  /** Night Watch standing anchor on the flooded sanctum watch-dial plinth. */
  boss: { x: 0, y: 0, z: 4.2, heading: Math.PI } as const,
  /** Lightmap bounds [x0, x1, z0, z1]. */
  bounds: [-20, 20, -20, 20] as readonly [number, number, number, number],
  /** Single open-shaft lightmap storey covering the entire vertical courtyard (zero horizontal seams). */
  storeys: { from: -2.0, each: 32.0, count: 1 } as const,
} as const;

/**
 * Desaturated damp soot-stained brick & aged walnut timber palette so warm glowing lantern halos,
 * thin crimson water runes, the full moon, and The Night Watch command 100% of the visual focus.
 */
export const PAL = {
  brickWarm: hex("#3b2a2a"),
  brickMid: hex("#2e2326"),
  brickDark: hex("#20191f"),
  brickEdge: hex("#493636"),
  plaster: hex("#5f6c80"),
  plasterCream: hex("#7e848a"),
  plasterShade: hex("#344054"),
  plasterDeep: hex("#151e2e"),
  timber: hex("#322826"),
  timberLit: hex("#473b37"),
  timberDark: hex("#1a1518"),
  cobble: hex("#414a59"),
  cobbleLit: hex("#596374"),
  cobbleWet: hex("#202836"),
  mossWet: hex("#182324"),
  basin: hex("#080d16"),
  iron: hex("#1e2431"),
  ironLit: hex("#434d62"),
  brass: hex("#755d37"),
  brassLit: hex("#a8894c"),
  linen: hex("#808892"),
  linenShade: hex("#545c68"),
  ember: hex("#ff4a22"),
  amber: hex("#ffb02e"),
  flame: hex("#ffe6b4"),
  glass: hex("#ffc86e"),
  windowWarm: hex("#8a5d2c"),
} as const;

export const fine = (color: Rgb, more: Partial<Look> = {}): Look => ({ color, map: FINE_STROKES, ...more });
export const vary = (next: () => number, color: Rgb, much = 0.10): Rgb => scale(color, 1 + (next() - 0.5) * 2 * much);

/**
 * Deep brooding midnight indigo sky with delicate pinpoint stars and a cleanly framed full moon
 * above the collapsed north parapet (`heading: 0.02, up: 0.485`).
 */
export const SANCTUM_MOOD: Mood = {
  air: "#050c1b",
  haze: { clear: 13, each: 0.018, most: 0.76 },
  below: "#090f1c",
  above: "#182640",
  moon: "#82a4d0",
  from: [0.02, 0.74, 0.67],
  sky: {
    low: "#0c1e3a",
    high: "#050f24",
    pale: "#355378",
    dark: "#030816",
    whirls: 0.44,
    whirl: "#496c94",
    stars: 14,
    star: "#d4c490",
    moon: { heading: 0.02, up: 0.515, size: 0.090, color: "#fbf5df", ring: "#5882b2", full: true },
  },
};

export const OCT_SIDE_ANGLE = (side: number): number => (side * Math.PI) / 4;
export const OCT_CORNER_ANGLE = (corner: number): number => ((corner - 0.5) * Math.PI) / 4;

export function octCorner(rCorner: number, corner: number, y: number): Vec3 {
  const a = OCT_CORNER_ANGLE(corner);
  return [Math.sin(a) * rCorner, y, Math.cos(a) * rCorner];
}

export const octSpan = (rApothem: number): number => 2 * rApothem * Math.tan(Math.PI / 8);

export function sideFrame(mesh: PaintMesh, side: number, rApothem: number, y: number): Frame {
  const a = OCT_SIDE_ANGLE(side);
  return frameAt(mesh, Math.sin(a) * rApothem, y, Math.cos(a) * rApothem, a + Math.PI);
}

export { face, type Four, type Frame, frameAt, type Lights, mixTone, scale, type Site, siteOf, Skin };
