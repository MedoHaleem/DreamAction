import { Matrix4, ShapeUtils, Vector2 } from "three";
import { hex, PaintMesh, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { WeaponName } from "../../../src/arena/weapons";
import { type Creature, facet, loft, type Moment, type Part, type Rig } from "./rig";

/**
 * Sculpted, animated 3D painterly upgrade attachments for all 6 Banisher weapons, plus the exact
 * rigid transform (`LEFT_GRIP_LOCAL`) that mounts a second Lamplighter & its filigree onto `heldL`
 * without inverting winding or offsetting the palm centerline.
 *
 * Every attachment shares the hand bone axes of its base weapon:
 * `+x` = gun up, `+y` = gun along barrel, `+z` = gun left, `(0, 0, 0)` = palm center, `MID = -1.2 cm`.
 */

/**
 * Local rigid matrix (`det = +1`) taking right-hand weapon coordinates into `heldL` coordinates:
 * when `heldL` has `fingers = [0, up, on]` and `palm = [-1, 0, 0]`, `heldL`'s `+x` points gun-down
 * and `+z` points along `palmL` (inward). Rotating 180 deg about `Y` flips `+x` back to gun-up
 * while preserving `+y` along the barrel, and translating `-0.024 m` along `heldL`'s `+z` keeps
 * the weapon centerline (`MID = -0.012 m`) seated at the exact mirror offset inside the left palm.
 */
export const LEFT_GRIP_LOCAL: Matrix4 = new Matrix4()
  .makeTranslation(0, 0, -0.024)
  .multiply(new Matrix4().makeRotationY(Math.PI));

const MID = -1.2;
const SIXTH = Math.PI / 3;
const OCT = Math.PI / 8;

// Painterly Van Gogh night-sky & hammered-gold palette tuned so impasto brushwork stays rich (no flat white blowout).
const BRASS = hex("#c47f28");
const SHINE = hex("#eab540");
const GOLD = hex("#f7c84e");
const GOLD_HI = hex("#ffe89c");
const BRONZE = hex("#7e5622");
const DEEP_NAVY = hex("#1b2a58");
const FLAME = hex("#ff8f24");
const FLAME_HI = hex("#ffd266");
const FLAME_CORE = hex("#fff0b5");
const SILVER = hex("#b6cceb");
const MOON_ICE = hex("#e2eeff");
const COBALT = hex("#3268eb");
const STARLIGHT = hex("#fff3cc");
const PEACH = hex("#ffae5c");
const AQUA = hex("#6ee6ff");
const BUTTERCUP = hex("#ffe066");
const CRIMSON = hex("#c43628");
const CRIMSON_HI = hex("#ee5542");
const CYAN = hex("#3cdfff");
const VIOLET = hex("#9f6eff");

type Flat = readonly [along: number, up: number];
const at = (along: number, up: number, left = MID): Vec3 => [up / 100, along / 100, left / 100];
const tone = (color: Rgb, i: number, glow = 0): Look => ({
  color: scale(color, [1, 1.13, 0.89, 1.06, 0.94][i % 5]!),
  ...(glow > 0 && { glow }),
});

/**
 * Emits a triangle guaranteed to face outward away from `origin` (fixes backface culling / dark contour artifacts
 * on arbitrary closed 3D sculpted solids regardless of axis convention).
 */
function outwardFacet(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, origin: Vec3, look: Look): void {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  const mx = (a[0] + b[0] + c[0]) / 3 - origin[0];
  const my = (a[1] + b[1] + c[1]) / 3 - origin[1];
  const mz = (a[2] + b[2] + c[2]) / 3 - origin[2];
  if (nx * mx + ny * my + nz * mz >= 0) facet(mesh, a, b, c, look);
  else facet(mesh, a, c, b, look);
}

/** Extruded beveled plate in the `(along, up)` plane centered at `middle` along left/right (`z`). */
function plate(
  mesh: PaintMesh,
  outline: readonly Flat[],
  half: number,
  color: Rgb,
  more: { bevel?: number; broad?: number; edge?: Rgb; middle?: number; glow?: number; edgeGlow?: number } = {},
): void {
  const { bevel = 0, edge = color, middle = MID, glow = 0, edgeGlow = glow } = more;
  const broad = more.broad ?? bevel;
  const points = outline.map(([along, up]) => new Vector2(up, along));
  if (ShapeUtils.isClockWise(points)) points.reverse();
  const n = points.length;
  const inner = points.map((p, i) => {
    if (!bevel) return p;
    const [a, b] = [p.clone().sub(points[(i + n - 1) % n]!).normalize(), points[(i + 1) % n]!.clone().sub(p).normalize()];
    const way = new Vector2(-a.y - b.y, a.x + b.x).normalize();
    return p.clone().addScaledVector(way, broad / Math.max(0.6, way.dot(new Vector2(-a.y, a.x))));
  });
  const lay = (ps: readonly Vector2[], left: number): Vec3[] => ps.map((p) => at(p.y, p.x, middle + left));
  const rings = bevel
    ? [lay(inner, -half), lay(points, bevel - half), lay(points, half - bevel), lay(inner, half)]
    : [lay(points, -half), lay(points, half)];
  loft(mesh, rings, (r, i) => tone(bevel && r !== 1 ? edge : color, i, bevel && r !== 1 ? edgeGlow : glow), "none");
  for (const [a, b, c] of ShapeUtils.triangulateShape(inner, []) as [number, number, number][]) {
    const [low, high] = [rings[0]!, rings[rings.length - 1]!];
    facet(mesh, high[a]!, high[b]!, high[c]!, { color, ...(glow > 0 && { glow }) });
    facet(mesh, low[c]!, low[b]!, low[a]!, { color, ...(glow > 0 && { glow }) });
  }
}

/** Faceted toroidal band with guaranteed outward-facing normals around any local axis. */
function torusRing(
  mesh: PaintMesh,
  center: readonly [along: number, up: number, left: number],
  radiusCm: number,
  tubeRCm: number,
  majorSegs: number,
  minorSegs: number,
  axis: "along" | "up" | "left",
  lookAt: (maj: number, min: number) => Look,
): void {
  const [ca, cu, cl] = center;
  const ringCenter = (a: number): Vec3 => {
    const cosA = Math.cos(a), sinA = Math.sin(a);
    if (axis === "along") return at(ca, cu + sinA * radiusCm, cl + cosA * radiusCm);
    if (axis === "up") return at(ca + cosA * radiusCm, cu, cl + sinA * radiusCm);
    return at(ca + cosA * radiusCm, cu + sinA * radiusCm, cl);
  };
  const point = (a: number, b: number): Vec3 => {
    const r = radiusCm + Math.cos(b) * tubeRCm;
    const t = Math.sin(b) * tubeRCm;
    const cosA = Math.cos(a), sinA = Math.sin(a);
    if (axis === "along") return at(ca + t, cu + sinA * r, cl + cosA * r);
    if (axis === "up") return at(ca + cosA * r, cu + t, cl + sinA * r);
    return at(ca + cosA * r, cu + sinA * r, cl + t);
  };
  for (let i = 0; i < majorSegs; i++) {
    const a0 = (i / majorSegs) * Math.PI * 2;
    const a1 = ((i + 1) / majorSegs) * Math.PI * 2;
    const midCenter = ringCenter((a0 + a1) * 0.5);
    for (let j = 0; j < minorSegs; j++) {
      const b0 = (j / minorSegs) * Math.PI * 2;
      const b1 = ((j + 1) / minorSegs) * Math.PI * 2;
      const p00 = point(a0, b0);
      const p10 = point(a1, b0);
      const p11 = point(a1, b1);
      const p01 = point(a0, b1);
      const look = lookAt(i, j);
      outwardFacet(mesh, p00, p10, p11, midCenter, look);
      outwardFacet(mesh, p00, p11, p01, midCenter, look);
    }
  }
}

/** Outward-facing 3D faceted octahedron/bipyramid jewel centered at `(along, up, left)` cm. */
function diamond(
  mesh: PaintMesh,
  along: number,
  up: number,
  left: number,
  rAlong: number,
  rUp: number,
  rLeft: number,
  color: Rgb,
  glow = 1.25,
): void {
  const origin = at(along, up, left);
  const top = at(along, up + rUp, left);
  const bot = at(along, up - rUp, left);
  const mid: Vec3[] = [
    at(along + rAlong, up, left),
    at(along, up, left + rLeft),
    at(along - rAlong, up, left),
    at(along, up, left - rLeft),
  ];
  for (let i = 0; i < 4; i++) {
    const next = mid[(i + 1) % 4]!;
    const look = tone(color, i, glow);
    outwardFacet(mesh, mid[i]!, next, top, origin, look);
    outwardFacet(mesh, next, mid[i]!, bot, origin, look);
  }
}

/** Outward-facing 3D 4-pointed star ornament centered at `(along, up, left)` cm. */
function star3D(
  mesh: PaintMesh,
  along: number,
  up: number,
  left: number,
  outerCm: number,
  innerCm: number,
  thickCm: number,
  plane: "side" | "front",
  color: Rgb,
  glow = 1.35,
): void {
  const origin = at(along, up, left);
  const tips: Vec3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? outerCm : innerCm;
    if (plane === "side") tips.push(at(along + Math.cos(a) * r, up + Math.sin(a) * r, left));
    else tips.push(at(along, up + Math.sin(a) * r, left + Math.cos(a) * r));
  }
  const front = plane === "side" ? at(along, up, left + thickCm) : at(along + thickCm, up, left);
  const back = plane === "side" ? at(along, up, left - thickCm) : at(along - thickCm, up, left);
  for (let i = 0; i < 8; i++) {
    const a = tips[i]!;
    const b = tips[(i + 1) % 8]!;
    const look = tone(color, i, glow);
    outwardFacet(mesh, a, b, front, origin, look);
    outwardFacet(mesh, b, a, back, origin, look);
  }
}

/** Outward-facing streamlined flame-petal teardrop elongated along +barrel. */
function flamePetal(
  mesh: PaintMesh,
  along: number,
  up: number,
  left: number,
  lengthCm: number,
  widthCm: number,
  color: Rgb,
  glow = 1.35,
): void {
  const origin = at(along, up, left);
  const tip = at(along + lengthCm * 0.68, up, left);
  const tail = at(along - lengthCm * 0.42, up, left);
  const waist: Vec3[] = [
    at(along, up + widthCm, left),
    at(along, up, left + widthCm * 0.78),
    at(along, up - widthCm, left),
    at(along, up, left - widthCm * 0.78),
  ];
  for (let i = 0; i < 4; i++) {
    const next = waist[(i + 1) % 4]!;
    const look = tone(color, i, glow);
    outwardFacet(mesh, waist[i]!, next, tip, origin, look);
    outwardFacet(mesh, next, waist[i]!, tail, origin, look);
  }
}

/** Outward-facing solid cylindrical/conical tube between two `(along, up, left)` endpoints. */
function strut(
  mesh: PaintMesh,
  p0: readonly [number, number, number],
  p1: readonly [number, number, number],
  r0Cm: number,
  r1Cm: number,
  sides: number,
  color: Rgb,
  glow = 0.6,
): void {
  const da = p1[0] - p0[0], du = p1[1] - p0[1], dl = p1[2] - p0[2];
  const len = Math.hypot(da, du, dl) || 1;
  const ax = da / len, ay = du / len, az = dl / len;
  // Build orthonormal perpendicular basis (u, v) in (along, up, left) space.
  const ref = Math.abs(ay) > 0.9 ? ([1, 0, 0] as const) : ([0, 1, 0] as const);
  let ux = ay * ref[2] - az * ref[1];
  let uy = az * ref[0] - ax * ref[2];
  let uz = ax * ref[1] - ay * ref[0];
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen; uy /= uLen; uz /= uLen;
  const vx = ay * uz - az * uy;
  const vy = az * ux - ax * uz;
  const vz = ax * uy - ay * ux;
  const origin = at((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5);
  const ringAt = (p: readonly [number, number, number], rad: number): Vec3[] =>
    Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2;
      const ca = Math.cos(a) * rad, sa = Math.sin(a) * rad;
      return at(p[0] + ux * ca + vx * sa, p[1] + uy * ca + vy * sa, p[2] + uz * ca + vz * sa);
    });
  const rA = ringAt(p0, r0Cm);
  const rB = ringAt(p1, r1Cm);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const look = tone(color, i, glow);
    outwardFacet(mesh, rA[i]!, rA[j]!, rB[j]!, origin, look);
    outwardFacet(mesh, rA[i]!, rB[j]!, rB[i]!, origin, look);
  }
}

const makePart = (bone: string, build: (mesh: PaintMesh) => void, lit?: Part["lit"]): Part => {
  const mesh = new PaintMesh();
  build(mesh);
  return { bone, mesh, ...(lit && { lit }) };
};

// =================================================================================================
// 1. LAMPLIGHTER UPGRADE: Twin Gold-Rimmed Lantern-Flame Filigree Aura (mounted on BOTH guns!)
// =================================================================================================

const LAMP_BARREL = 6.6;
const LAMP_AXLE = 4.9;
const LAMP_MUZZLE = 27.5;

const lamplighterUpgrade: Creature = {
  name: "lamplighter-upgrade",
  height: 0.32,
  shadow: 0.1,
  bones: [
    { name: "body", at: [0, 0, 0] },
    { name: "auraA", parent: "body", at: at(18.0, LAMP_BARREL, MID) },
    { name: "auraB", parent: "body", at: at(25.8, LAMP_BARREL, MID) },
  ],
  parts(): Part[] {
    return [
      makePart("body", (mesh) => {
        // Sleek hammered-gold barrel top filigree spine & ornate front sight fin.
        plate(
          mesh,
          [
            [9.2, 8.1],
            [12.0, 9.5],
            [17.8, 9.15],
            [23.5, 9.7],
            [26.6, 9.4],
            [27.6, 8.3],
            [25.2, 8.05],
            [9.4, 8.0],
          ],
          0.48,
          GOLD,
          { bevel: 0.18, edge: GOLD_HI, glow: 0.35, edgeGlow: 0.85 },
        );
        // Sculpted hammered-gold lantern filigree collar framing the glowing glass cylinder.
        torusRing(mesh, [3.55, LAMP_AXLE, MID], 4.05, 0.44, 14, 5, "along", (i) =>
          tone(i % 2 === 0 ? GOLD : BRASS, i, 0.55),
        );
        // Sleek fluted 4-fin golden lantern crown hugging the muzzle tip (no chunky spiky clutter).
        torusRing(mesh, [LAMP_MUZZLE - 1.2, LAMP_BARREL, MID], 2.25, 0.42, 12, 5, "along", (i) =>
          tone(i % 2 === 0 ? GOLD_HI : GOLD, i, 0.85),
        );
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const up = LAMP_BARREL + Math.sin(a) * 2.45;
          const left = MID + Math.cos(a) * 2.45;
          flamePetal(mesh, LAMP_MUZZLE + 0.3, up, left, 3.2, 0.62, i % 2 === 0 ? GOLD : SHINE, 0.95);
        }
        // Gilded walnut grip pommel cap.
        diamond(mesh, -7.1, -8.3, MID, 1.5, 1.2, 1.1, GOLD, 0.85);
      }),
      makePart("auraA", (mesh) => {
        // Two graceful sweeping golden-amber lantern-flame filigree ribbons orbiting tightly along the barrel.
        for (let i = 0; i < 6; i++) {
          const a = i * SIXTH;
          const along = 11.8 + (i % 3) * 4.5;
          const r = 3.1 + (i % 2) * 0.45;
          const up = LAMP_BARREL + Math.sin(a) * r;
          const left = MID + Math.cos(a) * r;
          flamePetal(mesh, along, up, left, 4.2, 0.72, i % 2 === 0 ? FLAME_HI : FLAME, 1.45);
        }
      }, "weak"),
      makePart("auraB", (mesh) => {
        // Sleek luminous golden lantern halo orbiting cleanly near the muzzle.
        torusRing(mesh, [25.6, LAMP_BARREL, MID], 3.35, 0.34, 14, 4, "along", (i) =>
          tone(i % 2 === 0 ? FLAME_HI : FLAME, i, 1.35),
        );
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          diamond(mesh, 26.0, LAMP_BARREL + Math.sin(a) * 3.7, MID + Math.cos(a) * 3.7, 1.15, 0.72, 0.72, FLAME_CORE, 1.65);
        }
      }, "weak"),
    ];
  },
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: 0.24, loops: false },
    reload: { seconds: 1.1, loops: false },
    empty: { seconds: 0.2, loops: false },
  },
  pose(rig: Rig, act: string, t: number, moment: Moment): void {
    const spin = moment.time * 2.6 + moment.seed * 1.1;
    const flare = act === "fire" ? 1 + 0.3 * Math.exp(-t / 0.06) : 1;
    rig.turn("auraA", 0, spin, 0);
    rig.size("auraA", flare, 1 + (flare - 1) * 0.35, flare);
    rig.turn("auraB", 0, -spin * 1.35, 0);
    const breath = 1 + 0.05 * Math.sin(moment.time * 6.5);
    rig.size("auraB", flare * breath, 1, flare * breath);
  },
  glow(act: string, t: number, moment: Moment) {
    const pulse = 0.9 + 0.16 * Math.sin(moment.time * 4.0 + moment.seed);
    const kick = act === "fire" ? 2.0 * Math.exp(-t / 0.07) : 0;
    return { weak: pulse + kick, threat: 0, gone: 0 };
  },
};

// =================================================================================================
// 2. CRESCENT UPGRADE: Twin Sculpted Crescent-Moon Blades + Dark-Core Golden Eclipse Sight Halo
// =================================================================================================

const CRES_BARREL = 5.65;

const CRESCENT_UPPER_BLADE: readonly Flat[] = [
  [12.0, 5.2],
  [16.8, 9.2],
  [23.5, 11.4],
  [30.5, 11.6],
  [36.5, 9.5],
  [39.8, 6.4],
  [36.6, 7.8],
  [30.8, 9.2],
  [24.0, 8.8],
  [18.2, 6.9],
  [14.5, 4.4],
];

const CRESCENT_LOWER_BLADE: readonly Flat[] = [
  [17.5, 3.0],
  [22.5, 0.8],
  [28.5, -0.2],
  [34.5, 0.6],
  [39.8, 3.4],
  [36.0, 2.5],
  [30.5, 1.8],
  [25.0, 2.0],
  [20.5, 3.2],
];

const crescentUpgrade: Creature = {
  name: "crescent-upgrade",
  height: 0.42,
  shadow: 0.14,
  bones: [
    { name: "body", at: [0, 0, 0] },
    { name: "bladeL", parent: "body", at: at(22, CRES_BARREL, MID + 5.0) },
    { name: "bladeR", parent: "body", at: at(22, CRES_BARREL, MID - 5.0) },
    { name: "eclipse", parent: "body", at: at(21.5, 13.0, MID) },
  ],
  parts(): Part[] {
    return [
      makePart("body", (mesh) => {
        // Sculpted hammered-brass blade brackets connecting the twin barrels to the flanking lunar scythes.
        for (const side of [1, -1] as const) {
          plate(
            mesh,
            [
              [14.2, 4.4],
              [21.2, 4.8],
              [23.2, 6.6],
              [15.8, 6.3],
            ],
            0.55,
            BRONZE,
            { bevel: 0.18, edge: GOLD, middle: MID + side * 4.3, glow: 0.2, edgeGlow: 0.55 },
          );
        }
        // Sculpted brass pedestal supporting the Golden Eclipse Sight Halo above the breech.
        plate(
          mesh,
          [
            [19.4, 7.6],
            [23.6, 7.6],
            [22.4, 9.6],
            [20.6, 9.6],
          ],
          0.65,
          BRASS,
          { bevel: 0.2, edge: GOLD, glow: 0.25, edgeGlow: 0.7 },
        );
        // Deep starry-navy eclipse shadow core inside the golden halo so the eclipse silhouette reads crisply!
        const disc = (along: number, r: number): Vec3[] =>
          Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return at(along, 13.0 + Math.sin(a) * r, MID + Math.cos(a) * r);
          });
        loft(mesh, [disc(21.1, 2.35), disc(21.9, 2.35)], () => ({ color: DEEP_NAVY }), "both");
      }),
      makePart("bladeL", (mesh) => {
        // Hammered-brass body with luminous moon-silver beveled cutting edge (rich impasto shading, zero white washout).
        plate(mesh, CRESCENT_UPPER_BLADE, 0.52, BRASS, {
          bevel: 0.26,
          edge: MOON_ICE,
          middle: MID + 5.6,
          glow: 0.35,
          edgeGlow: 1.25,
        });
        plate(mesh, CRESCENT_LOWER_BLADE, 0.44, SILVER, {
          bevel: 0.22,
          edge: GOLD_HI,
          middle: MID + 5.3,
          glow: 0.45,
          edgeGlow: 1.2,
        });
        diamond(mesh, 38.6, 7.4, MID + 5.6, 1.8, 1.0, 0.65, MOON_ICE, 1.5);
      }, "weak"),
      makePart("bladeR", (mesh) => {
        plate(mesh, CRESCENT_UPPER_BLADE, 0.52, BRASS, {
          bevel: 0.26,
          edge: MOON_ICE,
          middle: MID - 5.6,
          glow: 0.35,
          edgeGlow: 1.25,
        });
        plate(mesh, CRESCENT_LOWER_BLADE, 0.44, SILVER, {
          bevel: 0.22,
          edge: GOLD_HI,
          middle: MID - 5.3,
          glow: 0.45,
          edgeGlow: 1.2,
        });
        diamond(mesh, 38.6, 7.4, MID - 5.6, 1.8, 1.0, 0.65, MOON_ICE, 1.5);
      }, "weak"),
      makePart("eclipse", (mesh) => {
        // Hammered-gold solar eclipse corona ring + glowing silver crescent sight arc rotating around the navy eclipse disc.
        torusRing(mesh, [21.5, 13.0, MID], 4.2, 0.58, 16, 6, "along", (i) =>
          tone(i % 2 === 0 ? GOLD : SHINE, i, 1.05),
        );
        torusRing(mesh, [21.5, 13.0, MID], 2.85, 0.38, 14, 5, "along", (i) =>
          tone(i < 7 ? MOON_ICE : GOLD_HI, i, i < 7 ? 1.55 : 0.9),
        );
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          diamond(mesh, 21.5, 13.0 + Math.sin(a) * 5.05, MID + Math.cos(a) * 5.05, 0.72, 1.15, 1.15, GOLD_HI, 1.45);
        }
      }, "weak"),
    ];
  },
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: 0.32, loops: false },
    reload: { seconds: 1.25, loops: false },
    empty: { seconds: 0.2, loops: false },
  },
  pose(rig: Rig, act: string, t: number, moment: Moment): void {
    const breathe = 0.035 * Math.sin(moment.time * 3.1);
    const flare = act === "fire" ? 0.24 * Math.exp(-t / 0.08) : 0;
    const open = act === "reload" ? 0.22 * Math.sin(Math.min(1, t / 1.25) * Math.PI) : 0;
    rig.turn("bladeL", -(breathe + flare + open), 0, 0);
    rig.move("bladeL", 0, 0, (flare + open) * 0.035);
    rig.turn("bladeR", breathe + flare + open, 0, 0);
    rig.move("bladeR", 0, 0, -(flare + open) * 0.035);
    rig.turn("eclipse", 0, moment.time * 2.1 + flare * 3, 0);
    const haloScale = 1 + flare * 0.85;
    rig.size("eclipse", haloScale, 1, haloScale);
  },
  glow(act: string, t: number, moment: Moment) {
    const base = 0.85 + 0.14 * Math.sin(moment.time * 3.4);
    return { weak: base + (act === "fire" ? 1.8 * Math.exp(-t / 0.09) : 0), threat: 0, gone: 0 };
  },
};

// =================================================================================================
// 3. TELESCOPE UPGRADE: Solid Beveled Concentric Brass-and-Starlight Astrolabe Gimbal Rings
// =================================================================================================

const SCOPE_CENTER_ALONG = 35.0;
const SCOPE_CENTER_UP = 7.4;

const telescopeUpgrade: Creature = {
  name: "telescope-upgrade",
  height: 0.6,
  shadow: 0.16,
  bones: [
    { name: "body", at: [0, 0, 0] },
    { name: "ringOuter", parent: "body", at: at(SCOPE_CENTER_ALONG, SCOPE_CENTER_UP, MID) },
    { name: "ringMid", parent: "body", at: at(SCOPE_CENTER_ALONG, SCOPE_CENTER_UP, MID) },
    { name: "ringFront", parent: "body", at: at(51.5, 6.46, MID) },
  ],
  parts(): Part[] {
    return [
      makePart("body", (mesh) => {
        // Sculpted celestial brass finial crown atop the telescopic sight housing.
        plate(
          mesh,
          [
            [17.5, 12.1],
            [21.0, 14.9],
            [24.5, 16.2],
            [28.0, 14.6],
            [30.5, 12.1],
            [27.0, 12.6],
            [24.5, 13.9],
            [21.5, 12.6],
          ],
          0.65,
          GOLD,
          { bevel: 0.24, edge: GOLD_HI, glow: 0.45, edgeGlow: 0.95 },
        );
        diamond(mesh, 24.5, 14.6, MID, 1.45, 1.45, 1.25, COBALT, 1.5);
        star3D(mesh, 24.5, 17.4, MID, 2.0, 0.72, 0.6, "side", STARLIGHT, 1.65);
      }),
      makePart("ringOuter", (mesh) => {
        // Bold museum-grade hammered-brass astrolabe meridian ring with 8 starlight compass pips.
        torusRing(mesh, [SCOPE_CENTER_ALONG, SCOPE_CENTER_UP, MID], 9.5, 0.72, 20, 6, "along", (i) =>
          tone(i % 2 === 0 ? GOLD : BRASS, i, 0.75),
        );
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const up = SCOPE_CENTER_UP + Math.sin(a) * 10.1;
          const left = MID + Math.cos(a) * 10.1;
          diamond(mesh, SCOPE_CENTER_ALONG, up, left, 1.0, 1.25, 1.25, i % 2 === 0 ? STARLIGHT : GOLD_HI, 1.55);
        }
      }, "weak"),
      makePart("ringMid", (mesh) => {
        // Counter-rotating royal-cobalt & gold ecliptic gimbal ring nested inside the outer ring.
        torusRing(mesh, [SCOPE_CENTER_ALONG, SCOPE_CENTER_UP, MID], 7.1, 0.64, 18, 5, "along", (i) =>
          tone(i % 2 === 0 ? COBALT : GOLD_HI, i, 1.15),
        );
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + OCT;
          star3D(
            mesh,
            SCOPE_CENTER_ALONG,
            SCOPE_CENTER_UP + Math.sin(a) * 7.7,
            MID + Math.cos(a) * 7.7,
            1.75,
            0.62,
            0.52,
            "front",
            i % 2 === 0 ? STARLIGHT : COBALT,
            1.65,
          );
        }
      }, "weak"),
      makePart("ringFront", (mesh) => {
        // Forward muzzle starlight-and-brass focusing orrery collar.
        torusRing(mesh, [51.5, 6.46, MID], 5.6, 0.58, 16, 5, "along", (i) =>
          tone(i % 2 === 0 ? GOLD : COBALT, i, 1.1),
        );
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          diamond(mesh, 52.8, 6.46 + Math.sin(a) * 6.1, MID + Math.cos(a) * 6.1, 1.75, 0.95, 0.95, STARLIGHT, 1.65);
        }
      }, "weak"),
    ];
  },
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: 0.45, loops: false },
    reload: { seconds: 1.5, loops: false },
    empty: { seconds: 0.2, loops: false },
  },
  pose(rig: Rig, act: string, t: number, moment: Moment): void {
    const time = moment.time;
    const surge = act === "fire" ? Math.exp(-t / 0.12) : 0;
    rig.turn("ringOuter", 0.42 * Math.sin(time * 0.9), time * 1.4 + surge * 2.2, 0.32 * Math.cos(time * 0.7));
    rig.turn("ringMid", -0.58 * Math.cos(time * 1.15), -time * 2.2 - surge * 3.0, 0.48 * Math.sin(time * 0.85));
    rig.turn("ringFront", 0, time * 3.4 + surge * 4.5, 0);
    const pulse = 1 + surge * 0.25;
    rig.size("ringFront", pulse, 1, pulse);
  },
  glow(act: string, t: number, moment: Moment) {
    const base = 0.9 + 0.15 * Math.sin(moment.time * 2.6);
    return { weak: base + (act === "fire" ? 2.1 * Math.exp(-t / 0.11) : 0), threat: 0, gone: 0 };
  },
};

// =================================================================================================
// 4. NIGHTLIGHT UPGRADE: Domed Miniature Brass Star-Carousel Crown + Chunky Pastel Constellations
// =================================================================================================

const NIGHT_CAROUSEL_ALONG = 16.5;
const NIGHT_CAROUSEL_UP = 13.6;

const nightlightUpgrade: Creature = {
  name: "nightlight-upgrade",
  height: 0.38,
  shadow: 0.12,
  bones: [
    { name: "body", at: [0, 0, 0] },
    { name: "carousel", parent: "body", at: at(NIGHT_CAROUSEL_ALONG, NIGHT_CAROUSEL_UP, MID) },
    { name: "halo", parent: "body", at: at(31.2, 5.6, MID) },
  ],
  parts(): Part[] {
    return [
      makePart("body", (mesh) => {
        // Sturdy turned brass pedestal collar seated flush atop the lantern hood.
        const r = (up: number, rad: number): Vec3[] =>
          Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return at(NIGHT_CAROUSEL_ALONG + Math.cos(a) * rad, up, MID + Math.sin(a) * rad);
          });
        loft(
          mesh,
          [r(8.9, 2.35), r(9.9, 1.85), r(11.4, 1.35), r(13.6, 1.55), r(15.8, 1.15), r(17.8, 0.55), r(19.2, 0.15)],
          (row, i) => tone(row >= 4 ? GOLD : BRASS, i, row >= 5 ? 0.8 : 0.3),
          "both",
        );
        // Sculpted glowing buttercup star finial crowning the carousel roof.
        star3D(mesh, NIGHT_CAROUSEL_ALONG, 20.0, MID, 2.25, 0.85, 0.72, "side", BUTTERCUP, 1.65);
      }),
      makePart("carousel", (mesh) => {
        // Domed ornate brass carousel canopy cupola + rim ring.
        const dome = (up: number, rad: number): Vec3[] =>
          Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return at(NIGHT_CAROUSEL_ALONG + Math.cos(a) * rad, up, MID + Math.sin(a) * rad);
          });
        loft(
          mesh,
          [dome(NIGHT_CAROUSEL_UP + 1.0, 5.9), dome(NIGHT_CAROUSEL_UP + 2.2, 4.6), dome(NIGHT_CAROUSEL_UP + 3.4, 2.5), dome(NIGHT_CAROUSEL_UP + 4.1, 0.8)],
          (row, i) => tone((row + i) % 2 === 0 ? GOLD : DEEP_NAVY, i, (row + i) % 2 === 0 ? 0.65 : 0.15),
          "both",
        );
        torusRing(mesh, [NIGHT_CAROUSEL_ALONG, NIGHT_CAROUSEL_UP + 0.8, MID], 5.9, 0.56, 16, 5, "up", (i) =>
          tone(i % 2 === 0 ? GOLD : SHINE, i, 0.9),
        );
        // 6 chunky luminous pastel constellation charms (buttercup, peach, aqua) dangling cleanly on solid brass rods!
        const tints: readonly Rgb[] = [BUTTERCUP, PEACH, AQUA];
        for (let i = 0; i < 6; i++) {
          const a = i * SIXTH;
          const ca = Math.cos(a), sa = Math.sin(a);
          const sx = NIGHT_CAROUSEL_ALONG + ca * 5.65;
          const sz = MID + sa * 5.65;
          const drop = i % 2 === 0 ? 2.0 : 2.75;
          const starY = NIGHT_CAROUSEL_UP + 0.5 - drop;
          // Solid miniature hanging brass rod from canopy rim down to the glowing star charm.
          strut(mesh, [sx, NIGHT_CAROUSEL_UP + 0.6, sz], [sx, starY + 0.9, sz], 0.24, 0.2, 5, GOLD, 0.6);
          const tint = tints[i % tints.length]!;
          // Chunky 3D faceted bipyramid star-jewel that reads vividly from every angle!
          diamond(mesh, sx, starY, sz, 1.35, 1.55, 1.35, tint, 1.75);
          // Glowing pastel bead crowning each canopy arch.
          diamond(mesh, sx, NIGHT_CAROUSEL_UP + 1.75, sz, 0.78, 0.95, 0.78, i % 2 === 0 ? AQUA : BUTTERCUP, 1.6);
        }
      }, "weak"),
      makePart("halo", (mesh) => {
        // Forward constellation projector halo spinning around the flared lens muzzle.
        torusRing(mesh, [31.2, 5.6, MID], 5.2, 0.48, 14, 5, "along", (i) =>
          tone(i % 2 === 0 ? AQUA : BUTTERCUP, i, 1.45),
        );
        for (let i = 0; i < 6; i++) {
          const a = i * SIXTH;
          const tint = [BUTTERCUP, PEACH, AQUA][i % 3]!;
          diamond(mesh, 31.6, 5.6 + Math.sin(a) * 5.5, MID + Math.cos(a) * 5.5, 1.05, 1.05, 1.05, tint, 1.7);
        }
      }, "weak"),
    ];
  },
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: 0.14, loops: false },
    reload: { seconds: 1.2, loops: false },
    empty: { seconds: 0.2, loops: false },
  },
  pose(rig: Rig, act: string, t: number, moment: Moment): void {
    const fast = act === "fire" ? 2.4 : 1.0;
    const spin = moment.time * 2.4 * fast;
    rig.turn("carousel", spin, 0, 0);
    rig.turn("halo", 0, -spin * 1.4, 0);
    if (act === "fire") {
      const pop = 1 + 0.18 * Math.exp(-t / 0.05);
      rig.size("halo", pop, 1, pop);
    }
  },
  glow(act: string, t: number, moment: Moment) {
    const twinkle = 0.95 + 0.18 * Math.sin(moment.time * 5.0);
    return { weak: twinkle + (act === "fire" ? 1.6 * Math.exp(-t / 0.05) : 0), threat: 0, gone: 0 };
  },
};

// =================================================================================================
// 5. FAVORITE TOY UPGRADE: Solid Oversized Spinning Golden Wind-Up Key + Flared Brass Firework Crown
// =================================================================================================

const TOY_BARREL = 6.2;
const TOY_MUZZLE = 37.0;
const KEY_ALONG = 10.0;
const KEY_UP = 11.4;
const KEY_LEFT = MID + 5.8;

const toyUpgrade: Creature = {
  name: "toy-upgrade",
  height: 0.42,
  shadow: 0.14,
  bones: [
    { name: "body", at: [0, 0, 0] },
    { name: "windKey", parent: "body", at: at(KEY_ALONG, KEY_UP, KEY_LEFT) },
    { name: "crown", parent: "body", at: at(TOY_MUZZLE - 0.8, TOY_BARREL, MID) },
  ],
  parts(): Part[] {
    return [
      makePart("body", (mesh) => {
        // Chunky brass-and-crimson gear boss mounted flush against the upper-left clockwork drum.
        strut(mesh, [KEY_ALONG, TOY_BARREL + 2.4, MID + 2.2], [KEY_ALONG, KEY_UP, KEY_LEFT - 0.8], 1.5, 1.35, 8, BRASS, 0.4);
        torusRing(mesh, [KEY_ALONG, KEY_UP, KEY_LEFT - 1.2], 2.2, 0.65, 12, 5, "left", (i) =>
          tone(i % 2 === 0 ? GOLD : CRIMSON, i, 0.55),
        );
      }),
      makePart("windKey", (mesh) => {
        // Solid hammered-gold butterfly wind-up key shaft + twin gleaming outward-facing heart-bow loops!
        strut(mesh, [KEY_ALONG, KEY_UP, KEY_LEFT - 1.5], [KEY_ALONG, KEY_UP, KEY_LEFT + 2.6], 0.95, 1.3, 8, GOLD, 0.7);
        for (const dir of [-1, 1] as const) {
          torusRing(mesh, [KEY_ALONG + dir * 3.7, KEY_UP, KEY_LEFT + 2.1], 3.1, 0.88, 14, 6, "left", (i) =>
            tone(i % 2 === 0 ? GOLD_HI : GOLD, i, 0.95),
          );
          diamond(mesh, KEY_ALONG + dir * 3.7, KEY_UP, KEY_LEFT + 2.1, 1.35, 1.35, 0.95, CRIMSON_HI, 1.45);
        }
        star3D(mesh, KEY_ALONG, KEY_UP, KEY_LEFT + 3.2, 2.25, 0.85, 0.65, "side", FLAME_CORE, 1.65);
      }, "weak"),
      makePart("crown", (mesh) => {
        // Solid flared brass firework-mortar star crown hugging the bell-mouth cannon muzzle.
        torusRing(mesh, [TOY_MUZZLE - 0.8, TOY_BARREL, MID], 6.3, 0.72, 16, 6, "along", (i) =>
          tone(i % 2 === 0 ? GOLD : CRIMSON, i, 0.8),
        );
        // 8 outward-flaring brass & crimson firework-mortar star petals with guaranteed outward normals.
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const sinA = Math.sin(a), cosA = Math.cos(a);
          const sinT = Math.cos(a), cosT = -Math.sin(a);
          const pt = (alongOff: number, rad: number, tan: number): Vec3 =>
            at(TOY_MUZZLE + alongOff, TOY_BARREL + sinA * rad + sinT * tan, MID + cosA * rad + cosT * tan);
          const origin = pt(1.2, 7.6, 0);
          const b0 = pt(-1.6, 5.7, -1.25);
          const b1 = pt(-1.6, 5.7, 1.25);
          const m0 = pt(1.5, 8.1, -1.6);
          const m1 = pt(1.5, 8.1, 1.6);
          const tip = pt(4.6, 9.6, 0);
          const ridgeOut = pt(1.4, 9.0, 0);
          const ridgeIn = pt(1.4, 7.1, 0);
          const col = i % 2 === 0 ? GOLD : CRIMSON_HI;
          const glow = i % 2 === 0 ? 1.15 : 0.95;
          outwardFacet(mesh, b0, b1, ridgeOut, origin, tone(col, i, glow));
          outwardFacet(mesh, b0, ridgeOut, m0, origin, tone(col, i + 1, glow));
          outwardFacet(mesh, b1, m1, ridgeOut, origin, tone(col, i + 2, glow));
          outwardFacet(mesh, m0, ridgeOut, tip, origin, tone(GOLD_HI, i, 1.4));
          outwardFacet(mesh, ridgeOut, m1, tip, origin, tone(GOLD_HI, i + 1, 1.4));
          outwardFacet(mesh, b1, b0, ridgeIn, origin, tone(BRASS, i, 0.55));
          outwardFacet(mesh, b0, m0, ridgeIn, origin, tone(BRASS, i + 1, 0.55));
          outwardFacet(mesh, b1, ridgeIn, m1, origin, tone(BRASS, i + 2, 0.55));
          outwardFacet(mesh, m0, tip, ridgeIn, origin, tone(GOLD, i, 0.95));
          outwardFacet(mesh, m1, ridgeIn, tip, origin, tone(GOLD, i + 1, 0.95));
        }
      }, "weak"),
    ];
  },
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: 0.4, loops: false },
    reload: { seconds: 1.4, loops: false },
    empty: { seconds: 0.2, loops: false },
  },
  pose(rig: Rig, act: string, t: number, moment: Moment): void {
    const surge = act === "fire" ? Math.exp(-t / 0.14) : 0;
    const keySpin = moment.time * 3.8 + surge * 7.5;
    rig.turn("windKey", 0, 0, keySpin);
    rig.turn("crown", 0, -moment.time * 1.6 - surge * 2.4, 0);
    const bloom = 1 + surge * 0.24;
    rig.size("crown", bloom, 1 + surge * 0.1, bloom);
  },
  glow(act: string, t: number, moment: Moment) {
    const base = 0.9 + 0.16 * Math.sin(moment.time * 3.8);
    return { weak: base + (act === "fire" ? 2.1 * Math.exp(-t / 0.12) : 0), threat: 0, gone: 0 };
  },
};

// =================================================================================================
// 6. MIRROR UPGRADE: Solid Floating Silver-Prism Mirror Shards + Radiant Prismatic Halo
// =================================================================================================

const MIR_AXIS = 6.4;

/** Guaranteed outward-facing faceted diamond-mirror shard crystal hovering at `(along, up, left)` cm. */
function prismShard(
  mesh: PaintMesh,
  along: number,
  up: number,
  left: number,
  lenCm: number,
  wideCm: number,
  thickCm: number,
  edgeColor: Rgb,
): void {
  const origin = at(along, up, left);
  const tipF = at(along + lenCm, up, left);
  const tipB = at(along - lenCm, up, left);
  const top = at(along, up + wideCm, left);
  const bot = at(along, up - wideCm, left);
  const out = at(along, up, left + thickCm);
  const inn = at(along, up, left - thickCm);
  const faces: readonly [Vec3, Vec3, Vec3, Rgb, number][] = [
    [tipF, top, out, MOON_ICE, 1.55],
    [top, tipB, out, edgeColor, 1.45],
    [tipB, bot, out, SILVER, 1.35],
    [bot, tipF, out, edgeColor, 1.5],
    [top, tipF, inn, MOON_ICE, 1.55],
    [tipB, top, inn, edgeColor, 1.45],
    [bot, tipB, inn, SILVER, 1.35],
    [tipF, bot, inn, edgeColor, 1.5],
  ];
  faces.forEach(([a, b, c, col, glow], i) => outwardFacet(mesh, a, b, c, origin, tone(col, i, glow)));
  // Hammered-gold filigree diamond band hugging the mirror crystal waist.
  diamond(mesh, along, up, left, lenCm * 0.34, wideCm * 0.56, thickCm * 1.4, GOLD_HI, 1.25);
}

const mirrorUpgrade: Creature = {
  name: "mirror-upgrade",
  height: 0.36,
  shadow: 0.12,
  bones: [
    { name: "body", at: [0, 0, 0] },
    { name: "shardA", parent: "body", at: at(19.5, MIR_AXIS, MID) },
    { name: "shardB", parent: "body", at: at(19.5, MIR_AXIS, MID) },
    { name: "halo", parent: "body", at: at(27.8, MIR_AXIS, MID) },
  ],
  parts(): Part[] {
    return [
      makePart("body", (mesh) => {
        // Gleaming cyan-and-gold filigree ring framing the suspended core crystal.
        torusRing(mesh, [10.0, MIR_AXIS, MID], 4.8, 0.44, 14, 5, "along", (i) =>
          tone(i % 2 === 0 ? CYAN : GOLD_HI, i, 1.15),
        );
      }, "weak"),
      makePart("shardA", (mesh) => {
        // Floating upper-left solid crystalline silver-cyan mirror prism shard + companion sliver.
        prismShard(mesh, 19.5, MIR_AXIS + 3.2, MID + 9.0, 5.6, 2.8, 1.05, CYAN);
        diamond(mesh, 25.4, MIR_AXIS + 5.6, MID + 7.6, 1.7, 1.0, 0.72, CYAN, 1.65);
      }, "weak"),
      makePart("shardB", (mesh) => {
        // Floating upper-right solid crystalline silver-violet mirror prism shard + companion sliver (both clearly visible!).
        prismShard(mesh, 19.5, MIR_AXIS + 3.2, MID - 9.0, 5.6, 2.8, 1.05, VIOLET);
        diamond(mesh, 25.4, MIR_AXIS + 5.6, MID - 7.6, 1.7, 1.0, 0.72, VIOLET, 1.65);
      }, "weak"),
      makePart("halo", (mesh) => {
        // Radiant solid beveled prismatic halo framing the forward focal emitter with cyan/violet/gold crystals.
        torusRing(mesh, [27.8, MIR_AXIS, MID], 7.1, 0.56, 16, 6, "along", (i) => {
          const palette: readonly Rgb[] = [CYAN, MOON_ICE, VIOLET, GOLD_HI];
          return tone(palette[i % palette.length]!, i, 1.45);
        });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const up = MIR_AXIS + Math.sin(a) * 7.8;
          const left = MID + Math.cos(a) * 7.8;
          const col = i % 3 === 0 ? CYAN : i % 3 === 1 ? VIOLET : GOLD_HI;
          diamond(mesh, 28.4, up, left, 1.45, 1.15, 1.15, col, 1.65);
        }
      }, "weak"),
    ];
  },
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: 0.28, loops: false },
    reload: { seconds: 1.2, loops: false },
    empty: { seconds: 0.2, loops: false },
  },
  pose(rig: Rig, act: string, t: number, moment: Moment): void {
    const time = moment.time;
    const flare = act === "fire" ? Math.exp(-t / 0.08) : 0;
    const bob = Math.sin(time * 3.4) * 0.012;
    rig.turn("shardA", 0.16 * Math.sin(time * 2.2), time * 1.9 + flare * 2.4, 0.18 * Math.cos(time * 1.8));
    rig.move("shardA", bob, flare * 0.025, 0);
    rig.turn("shardB", -0.16 * Math.cos(time * 2.2), -time * 1.75 - flare * 2.4, -0.18 * Math.sin(time * 1.8));
    rig.move("shardB", -bob, flare * 0.025, 0);
    rig.turn("halo", 0, time * 2.6 + flare * 3.8, 0);
    const haloScale = 1 + flare * 0.28;
    rig.size("halo", haloScale, 1, haloScale);
  },
  glow(act: string, t: number, moment: Moment) {
    const shimmer = 0.95 + 0.18 * Math.sin(moment.time * 4.5);
    return { weak: shimmer + (act === "fire" ? 2.0 * Math.exp(-t / 0.08) : 0), threat: 0, gone: 0 };
  },
};

/** Sculpted 3D upgrade attachment creatures keyed by weapon name. */
export const WEAPON_UPGRADES: Readonly<Record<WeaponName, Creature>> = {
  lamplighter: lamplighterUpgrade,
  crescent: crescentUpgrade,
  telescope: telescopeUpgrade,
  nightlight: nightlightUpgrade,
  toy: toyUpgrade,
  mirror: mirrorUpgrade,
};
