import type { Look, PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part, smooth } from "../../arena/creatures/rig";
import { addMesh, JOINTS, NW, SIDES } from "./nightwatch-kit";
import { TURN } from "./terror-kit";

/**
 * Part 1: Head & Neck ("head") of Stage 3 Final Boss ("The Night Watch").
 * World-space anchors:
 *   y = 3.38..4.28 m (height 0.90 m); collar base flange overlaps torso shoulder yoke (3.38..3.52 m).
 *   Collar vertical axis at x = 0, z = 0.04 m (JOINTS.neck); creature faces +z, +x is creature's left.
 * Functional colour grammar:
 *   lit: "threat" (NW.ember / NW.emberDark) ONLY on hollow horizontal eye-slits and weeping tear tracks.
 *   lit: "plain" on all leather, bronze, linen bandages, porcelain mask, sockets, and hairline cracks.
 */

export const HEAD_BONES: readonly Bone[] = [
  { name: "neck", parent: "spine", at: JOINTS.neck },
  { name: "head", parent: "neck", at: JOINTS.head },
];

const Y0 = 3.27;
const Z0 = JOINTS.neck[2]; // 0.04 m

const yAt = (upCm: number): number => Y0 + upCm * 0.01;
/** Shortened neck collar height mapper (20.5 cm tall from y=3.36..3.565 m, nesting the lowered jaw cleanly). */
const yCollar = (upCm: number): number => 3.36 + upCm * (20.5 / 31.6) * 0.01;
const zAt = (frontCm: number): number => Z0 + frontCm * 0.01;
const xAt = (sideCm: number): number => sideCm * 0.01;

/** Piecewise linear interpolation over [key, value] pairs. */
function sampleCurve(keys: readonly (readonly [number, number])[], x: number): number {
  if (x <= keys[0]![0]) return keys[0]![1];
  const last = keys[keys.length - 1]!;
  if (x >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [x0, y0] = keys[i]!;
    const [x1, y1] = keys[i + 1]!;
    if (x <= x1) return lerp(y0, y1, (x - x0) / Math.max(1e-6, x1 - x0));
  }
  return last[1];
}

// ---------- 1. Ribbed Stitched-Leather Neck Collar (bone: "neck") ----------

const COLLAR_R: readonly (readonly [number, number])[] = [
  [0.0, 21.0],
  [1.8, 21.1],
  [2.4, 18.6],
  [5.0, 16.5],
  [8.0, 15.3],
  [10.0, 15.1],
  [14.0, 14.2],
  [17.0, 14.0],
  [20.0, 13.8],
  [24.0, 14.0],
  [28.0, 14.5],
  [31.6, 15.1],
];

/** Gentle saddle height offset (cm) so the upper collar lip cradles chin & occiput while rising at the sides. */
const collarRimLift = (a: number): number =>
  -1.3 * Math.cos(a) * Math.max(0, Math.cos(a)) - 0.7 * Math.cos(a) * Math.min(0, Math.cos(a)) + 0.75 * Math.sin(a) * Math.sin(a);

function buildCollar(list: Part[]): void {
  const m = addMesh(list, "neck", "plain");
  const sides = 10;

  const profile: readonly (readonly [number, number, number, number])[] = [
    [0.0, 21.0, 0.0, 0.0],
    [1.8, 21.1, 0.0, 0.0],
    [2.4, 18.6, 0.0, 0.15],
    [6.2, 16.0, 0.0, 0.25],
    [13.0, 14.4, 0.1, 0.3],
    [20.2, 13.8, 0.25, 0.3],
    [26.8, 14.3, 0.65, 0.2],
    [31.5, 15.4, 1.0, 0.0],
    [31.6, 13.5, 1.0, 0.0],
    [27.2, 12.2, 0.4, 0.0],
  ];

  const rings: Vec3[][] = profile.map(([up, r, sw, flute]) =>
    Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * TURN;
      const rr = r - flute * Math.abs(Math.sin(a * 4));
      const y = up + sw * collarRimLift(a);
      return [xAt(Math.sin(a) * rr), yCollar(y), zAt(Math.cos(a) * rr)];
    }),
  );

  loft(
    m,
    rings,
    (r, s) => {
      if (r === 0) return NW.leatherDark;
      if (r === 1 || r === 6 || r === 7) return NW.leatherRidge;
      if (r >= 8) return NW.hollow;
      return s % 2 === 0 ? NW.leather : NW.leatherDark;
    },
    "both",
  );

  // Three horizontal aged-bronze clamping hoops (warm brass upper catchlight, bronze body, dark shadow underside)
  const hoops: readonly (readonly [number, number, number])[] = [
    [10.0, 16.05, 0.62],
    [17.0, 14.95, 0.58],
    [24.0, 14.75, 0.58],
  ];
  for (const [up, rOut, halfH] of hoops) {
    const rIn = sampleCurve(COLLAR_R, up) - 0.35;
    const dip = (a: number): number => -0.25 * Math.cos(a * 2);
    const hoopProfile: readonly (readonly [number, number])[] = [
      [up - halfH * 0.95, rIn],
      [up, rOut],
      [up + halfH * 0.95, rIn],
    ];
    const hoopRings = hoopProfile.map(([yBase, rr]) =>
      Array.from({ length: sides }, (_, i): Vec3 => {
        const a = (i / sides) * TURN;
        return [xAt(Math.sin(a) * rr), yCollar(yBase + dip(a)), zAt(Math.cos(a) * rr)];
      }),
    );
    loft(m, hoopRings, (r) => (r === 1 ? NW.brass : NW.bronze), "none");
  }

  // 8 vertical ribbed leather stays/cords flanking front, back, and side seams
  const cordAnglesDeg = [-156, -120, -60, -24, 24, 60, 120, 156];
  const cordHeights = [2.4, 17.0, 31.1];
  for (const deg of cordAnglesDeg) {
    const a = (deg * Math.PI) / 180;
    const da = 0.055;
    const leftEdge: Vec3[] = [];
    const crest: Vec3[] = [];
    const rightEdge: Vec3[] = [];
    for (const h of cordHeights) {
      const y = h + (h > 25 ? 0.9 * collarRimLift(a) : 0);
      const rBase = sampleCurve(COLLAR_R, h) - 0.1;
      const rCrest = rBase + 0.72;
      leftEdge.push([xAt(Math.sin(a - da) * rBase), yCollar(y), zAt(Math.cos(a - da) * rBase)]);
      crest.push([xAt(Math.sin(a) * rCrest), yCollar(y), zAt(Math.cos(a) * rCrest)]);
      rightEdge.push([xAt(Math.sin(a + da) * rBase), yCollar(y), zAt(Math.cos(a + da) * rBase)]);
    }
    for (let i = 0; i < cordHeights.length - 1; i++) {
      facet(m, leftEdge[i]!, crest[i]!, crest[i + 1]!, NW.leatherRidge);
      facet(m, leftEdge[i]!, crest[i + 1]!, leftEdge[i + 1]!, NW.leatherRidge);
      facet(m, crest[i]!, rightEdge[i]!, rightEdge[i + 1]!, NW.leather);
      facet(m, crest[i]!, rightEdge[i + 1]!, crest[i + 1]!, NW.leather);
    }
  }

  // Subtle recessed surgical cross-stitching on front & back center seams (zero bright zipper contrast under chin!)
  const stitchSeams: readonly (readonly [number, readonly number[], Look])[] = [
    [0, [5.4, 13.4, 20.8], NW.leatherRidge],
    [Math.PI, [5.4, 13.4, 20.8, 26.8], NW.thread],
  ];
  for (const [a, heights, stitchLook] of stitchSeams) {
    const [sx, sz] = [Math.sin(a), Math.cos(a)];
    const [tx, tz] = [Math.cos(a), -Math.sin(a)];
    for (const h of heights) {
      const r = sampleCurve(COLLAR_R, h) + 0.14;
      const halfW = 0.36;
      const halfH = 0.16;
      const cx = sx * r;
      const cz = sz * r;
      const p0: Vec3 = [xAt(cx - tx * halfW), yCollar(h - halfH), zAt(cz - tz * halfW)];
      const p1: Vec3 = [xAt(cx + tx * halfW), yCollar(h - halfH), zAt(cz + tz * halfW)];
      const p2: Vec3 = [xAt(cx + tx * halfW), yCollar(h + halfH), zAt(cz + tz * halfW)];
      const p3: Vec3 = [xAt(cx - tx * halfW), yCollar(h + halfH), zAt(cz - tz * halfW)];
      facet(m, p0, p1, p2, stitchLook);
      facet(m, p0, p2, p3, stitchLook);
    }
  }
}

// ---------- 2. Bandaged Cranium & Layered Linen Wraps (bone: "head") ----------

const HEAD_HALF_W: readonly (readonly [number, number])[] = [
  [28.5, 8.8],
  [30.5, 13.6],
  [34.0, 16.1],
  [38.0, 16.6],
  [42.0, 17.7],
  [46.0, 18.9],
  [50.0, 20.5],
  [54.0, 21.4],
  [58.0, 21.2],
  [62.0, 21.4],
  [66.0, 21.2],
  [70.0, 20.9],
  [75.0, 20.1],
  [80.0, 18.3],
  [85.0, 14.2],
  [88.0, 9.0],
  [90.0, 0.5],
];

const HEAD_BACK_Z: readonly (readonly [number, number])[] = [
  [28.5, -13.6],
  [31.0, -14.8],
  [34.0, -16.1],
  [38.0, -15.5],
  [42.0, -17.6],
  [46.0, -20.2],
  [50.0, -22.9],
  [54.0, -24.6],
  [58.0, -25.8],
  [62.0, -26.2],
  [66.0, -25.9],
  [70.0, -25.5],
  [75.0, -24.4],
  [80.0, -21.8],
  [85.0, -16.6],
  [88.0, -10.9],
  [90.0, -1.2],
];

const HEAD_FRONT_Z: readonly (readonly [number, number])[] = [
  [28.5, 16.5],
  [30.5, 20.4],
  [34.0, 20.6],
  [38.0, 18.6],
  [42.0, 16.8],
  [48.0, 17.0],
  [54.0, 18.0],
  [58.0, 19.6],
  [62.0, 22.1],
  [66.0, 22.1],
  [70.0, 21.8],
  [75.0, 20.8],
  [80.0, 18.8],
  [85.0, 13.9],
  [88.0, 8.7],
  [90.0, -0.2],
];

/** Evaluates a point on the bandaged skull envelope at height `upCm`, azimuth `a` (0=+z front, pi/2=+x left), with radial offset `drCm`. */
function craniumPoint(upCm: number, a: number, drCm = 0): Vec3 {
  const u = Math.max(28.5, Math.min(90.0, upCm));
  const rx = sampleCurve(HEAD_HALF_W, u);
  const fz = sampleCurve(HEAD_FRONT_Z, u);
  const bz = sampleCurve(HEAD_BACK_Z, u);
  const zc = (fz + bz) * 0.5;
  const rz = Math.max(0.4, (fz - bz) * 0.5);
  const sa = Math.sin(a);
  const ca = Math.cos(a);
  const chinPinch = ca > 0 && u < 46 ? 1 - 0.22 * smooth(46, 30, u) * ca * ca : 1;
  const wx = Math.max(0.3, rx * chinPinch + drCm);
  const wz = Math.max(0.3, rz + drCm);
  return [xAt(sa * wx), yAt(u), zAt(zc + ca * wz)];
}

/**
 * Builds a raised, beveled linen bandage ribbon hugging the cranium surface.
 * Open bands smoothly tuck their endpoints inward into the core so no sharp paper tabs poke at the silhouette.
 */
function wrapBand(
  mesh: PaintMesh,
  {
    aStart,
    aEnd,
    steps,
    upAt,
    halfW,
    lift,
    mainLook,
    edgeLook = NW.linenDark,
    closed = false,
  }: {
    aStart: number;
    aEnd: number;
    steps: number;
    upAt: (a: number) => number;
    halfW: number;
    lift: number;
    mainLook: Look;
    edgeLook?: Look;
    closed?: boolean;
  },
): void {
  const profile: readonly (readonly [number, number])[] = [
    [-halfW, -0.68],
    [-halfW * 0.84, 0],
    [halfW * 0.84, 0],
    [halfW, -0.68],
  ];

  const rows: Vec3[][] = profile.map(([du, edgeDrop]) =>
    Array.from({ length: closed ? steps : steps + 1 }, (_, i) => {
      const t = i / steps;
      const a = lerp(aStart, aEnd, t);
      const endTuck = closed ? 0 : -0.95 * (1 - smooth(0, 0.22, t) * smooth(1, 0.78, t));
      const dr = lift + edgeDrop + endTuck;
      return craniumPoint(upAt(a) + du, a, dr);
    }),
  );

  for (let r = 0; r < rows.length - 1; r++) {
    const look = r === 1 ? mainLook : edgeLook;
    for (let i = 0; i < steps; i++) {
      const j = closed ? (i + 1) % steps : i + 1;
      facet(mesh, rows[r]![i]!, rows[r]![j]!, rows[r + 1]![j]!, look);
      facet(mesh, rows[r]![i]!, rows[r + 1]![j]!, rows[r + 1]![i]!, look);
    }
  }
}

/** Builds a smooth vertical-diagonal cheek/temple bandage strap with clean radial separation (zero clipping notches). */
function cheekStrap(mesh: PaintMesh, s: number, zShiftDeg: number, hwDeg: number, lift: number, look: Look): void {
  const segs = 6;
  const profile: readonly (readonly [number, number])[] = [
    [-hwDeg, -0.52],
    [-hwDeg * 0.78, 0],
    [hwDeg * 0.78, 0],
    [hwDeg, -0.52],
  ];
  const rows: Vec3[][] = profile.map(([daDeg, edgeDrop]) =>
    Array.from({ length: segs + 1 }, (_, i) => {
      const t = i / segs;
      const up = lerp(31.8, 65.0, t);
      const endTuck = -0.88 * (1 - smooth(0, 0.22, t) * smooth(1, 0.78, t));
      const aCenterDeg = lerp(38 + zShiftDeg, 72 + zShiftDeg, t);
      const a = (s * (aCenterDeg + daDeg) * Math.PI) / 180;
      return craniumPoint(up, a, lift + edgeDrop + endTuck);
    }),
  );
  for (let r = 0; r < rows.length - 1; r++) {
    const faceLook = r === 1 ? look : NW.linenDark;
    for (let i = 0; i < segs; i++) {
      const a0 = rows[r]![i]!;
      const a1 = rows[r]![i + 1]!;
      const b1 = rows[r + 1]![i + 1]!;
      const b0 = rows[r + 1]![i]!;
      if (s > 0) {
        facet(mesh, a0, b0, b1, faceLook);
        facet(mesh, a0, b1, a1, faceLook);
      } else {
        facet(mesh, a0, a1, b1, faceLook);
        facet(mesh, a0, b1, b0, faceLook);
      }
    }
  }
}

function buildCraniumAndWraps(list: Part[]): void {
  const m = addMesh(list, "head", "plain");

  // 1. Inner wrapped linen cranium core (hugs crown dome smoothly to 89.9 cm)
  const coreHeights = [28.6, 32.0, 38.0, 46.0, 54.0, 62.0, 70.0, 78.0, 84.5, 88.2, 89.95];
  const coreSides = 10;
  const coreRings: Vec3[][] = coreHeights.map((up, idx) =>
    Array.from({ length: coreSides }, (_, i) => {
      const recess = idx >= coreHeights.length - 2 ? -0.1 : -0.95;
      return craniumPoint(up, (i / coreSides) * TURN, recess);
    }),
  );
  loft(m, coreRings, (r) => (r >= coreHeights.length - 3 ? NW.linen : r % 2 === 0 ? NW.linenDark : NW.linen), "both");

  // 2. Cleanly tiered vertical-diagonal cheek/temple wraps (wide clearance prevents temple dark notches!)
  for (const s of SIDES) {
    cheekStrap(m, s, -9, 13.0, -0.45, NW.linen);
    cheekStrap(m, s, 12, 13.5, 0.04, NW.linenLit);
  }

  // 3. Lower jaw/nape wrap cradling chin & rear skull base
  wrapBand(m, {
    aStart: 0,
    aEnd: TURN,
    steps: 10,
    upAt: (a) => 33.4 - 2.3 * Math.cos(a) + 1.4 * Math.sin(a),
    halfW: 3.1,
    lift: 0.24,
    mainLook: NW.linenLit,
    closed: true,
  });

  // 4. Lower occiput rear band right above collar/nape
  wrapBand(m, {
    aStart: Math.PI * 0.52,
    aEnd: Math.PI * 1.48,
    steps: 7,
    upAt: (a) => 42.5 + 4.2 * Math.sin(a),
    halfW: 4.1,
    lift: -0.25,
    mainLook: NW.linen,
  });

  // 5. Back & temple crisscross mummy bands — tucked inside +/-94 deg so zero side overhang sliver in back.png!
  wrapBand(m, {
    aStart: Math.PI * 0.5,
    aEnd: Math.PI * 1.5,
    steps: 8,
    upAt: (a) => 53.5 + 8.4 * Math.sin(a),
    halfW: 4.2,
    lift: -0.26,
    mainLook: NW.linen,
  });
  wrapBand(m, {
    aStart: Math.PI * 0.5,
    aEnd: Math.PI * 1.5,
    steps: 8,
    upAt: (a) => 54.0 - 8.6 * Math.sin(a),
    halfW: 4.2,
    lift: 0.26,
    mainLook: NW.linenLit,
  });

  // 6. Upper forehead UNDER-band (tucked well beneath foreground brow ribbon — zero dark clip ticks in side.png!)
  wrapBand(m, {
    aStart: 0,
    aEnd: TURN,
    steps: 12,
    upAt: (a) => 72.4 - 5.0 * Math.sin(a) + 0.5 * Math.cos(a),
    halfW: 4.1,
    lift: -0.18,
    mainLook: NW.linen,
    closed: true,
  });

  // 7. Foreground dominant forehead diagonal brow wrap (low viewer's left -> high viewer's right, generous clearance!)
  wrapBand(m, {
    aStart: 0,
    aEnd: TURN,
    steps: 12,
    upAt: (a) => 67.6 + 5.5 * Math.sin(a) - 1.4 * Math.cos(a),
    halfW: 4.2,
    lift: 0.48,
    mainLook: NW.linenLit,
    closed: true,
  });

  // 8. High cranial wraps encircling upper dome smoothly
  wrapBand(m, {
    aStart: 0,
    aEnd: TURN,
    steps: 10,
    upAt: (a) => 80.2 - 3.0 * Math.sin(a) - 0.8 * Math.cos(a),
    halfW: 3.8,
    lift: 0.05,
    mainLook: NW.linen,
    closed: true,
  });
  wrapBand(m, {
    aStart: 0,
    aEnd: TURN,
    steps: 10,
    upAt: (a) => 84.5 + 2.3 * Math.sin(a) + 0.5 * Math.cos(a),
    halfW: 3.0,
    lift: 0.36,
    mainLook: NW.linenLit,
    closed: true,
  });
}

// ---------- 3. Sculpted Cracked Ivory Porcelain Face Mask (bone: "head") ----------

const MASK_ROWS: readonly (readonly [number, number])[] = [
  [32.0, 7.6],   // 0: chin base tucked into jaw wrap
  [34.4, 10.6],  // 1: chin tip
  [36.6, 12.1],  // 2: mentolabial cleft
  [38.6, 12.9],  // 3: lower lip crest
  [40.1, 13.5],  // 4: parted mouth line
  [41.8, 14.1],  // 5: upper lip / cupid's bow
  [44.6, 14.9],  // 6: philtrum / under nose
  [47.8, 15.6],  // 7: nose tip & nostrils
  [50.6, 16.3],  // 8: lower nose bridge & zygomatic arch
  [53.4, 16.7],  // 9: lower orbital rim
  [56.2, 16.9],  // 10: eye socket center & nasal root
  [58.8, 16.7],  // 11: upper orbital rim
  [61.6, 16.3],  // 12: brow ridge
  [65.4, 15.0],  // 13: mid forehead
  [69.4, 10.6],  // 14: upper forehead apex peeking under diagonal brow bandage
];

const MASK_CENTER_Z: readonly (readonly [number, number])[] = [
  [32.0, 19.6],
  [34.4, 21.3],
  [36.6, 20.5],
  [38.6, 21.9],
  [40.1, 21.3],
  [41.8, 22.4],
  [44.6, 21.9],
  [47.8, 22.0],
  [50.6, 21.8],
  [53.4, 21.6],
  [56.2, 21.4],
  [58.8, 21.6],
  [61.6, 22.2],
  [65.4, 21.8],
  [69.4, 20.8],
];

const MASK_COLS: readonly number[] = [-1, -0.84, -0.66, -0.46, -0.26, -0.11, 0, 0.11, 0.26, 0.46, 0.66, 0.84, 1];

const gauss = (d: number, s: number): number => Math.exp(-(d * d) / (2 * s * s));

/** Evaluates sculpted porcelain mask depth (cm relative to Z0) at face coordinates (xCm, yCm). */
function maskDepthCm(xCm: number, yCm: number): number {
  const hw = Math.max(4.0, sampleCurve(MASK_ROWS, yCm));
  const u = Math.min(1.05, Math.abs(xCm) / hw);
  const baseCenter = sampleCurve(MASK_CENTER_Z, yCm);
  const curveDrop = (baseCenter - 9.8) * (1 - Math.sqrt(Math.max(0.04, 1 - u * u * 0.92)));
  let z = baseCenter - curveDrop;

  // 1. Sculpted Grecian nose bridge & crisp projecting tip (+4.5 cm at y = 47.8 cm -> z = 26.4 cm)
  if (yCm >= 44.2 && yCm <= 59.5) {
    const bridgeProfile =
      yCm < 47.8
        ? smooth(44.6, 47.7, yCm) * 4.45
        : lerp(4.45, 0.35, smooth(47.8, 58.2, yCm) ** 0.82);
    const noseHalfW = lerp(1.9, 1.25, smooth(47.5, 56.5, yCm));
    const ridge = bridgeProfile * gauss(xCm, noseHalfW);
    const wing = 1.15 * gauss(Math.abs(xCm) - 2.15, 0.95) * gauss(yCm - 47.0, 1.15);
    z += ridge + wing;
  }

  // 2. Deeply recessed elliptical eye sockets (centered at x = ±7.2 cm, y = 56.2 cm)
  const dxEye = (Math.abs(xCm) - 7.2) / 4.25;
  const dyEye = (yCm - 56.2) / 2.8;
  const eyeR2 = dxEye * dxEye + dyEye * dyEye;
  if (eyeR2 < 2.5) {
    z -= 4.05 * Math.exp(-eyeR2 * 1.35);
  }

  // 3. Supraorbital brow arches overhanging sockets
  z += 1.2 * gauss(Math.abs(xCm) - 7.1, 4.3) * gauss(yCm - 60.9, 1.85);

  // 4. Sculpted cheekbones & gaunt lower cheek hollows
  z += 1.5 * gauss(Math.abs(xCm) - 10.2, 3.2) * gauss(yCm - 50.6, 2.5);
  z -= 0.95 * gauss(Math.abs(xCm) - 9.0, 3.0) * gauss(yCm - 42.6, 3.1);

  // 5. Classical sculpted parted lips & rounded chin pad
  const mouthEnv = gauss(xCm, 3.6);
  const cupid = 1 - 0.18 * gauss(xCm, 0.85);
  z += 1.25 * cupid * mouthEnv * gauss(yCm - 41.8, 0.9);
  z -= 0.78 * gauss(xCm, 3.4) * gauss(yCm - 40.1, 0.45);
  z += 1.2 * gauss(xCm, 3.1) * gauss(yCm - 38.5, 0.95);
  z += 0.75 * gauss(xCm, 3.4) * gauss(yCm - 34.4, 1.6);

  return z;
}

function maskPoint(xCm: number, yCm: number, outCm = 0): Vec3 {
  return [xAt(xCm), yAt(yCm), zAt(maskDepthCm(xCm, yCm) + outCm)];
}

/** Traces a thin dark porcelain fracture ribbon hugging the mask skin (strictly +z outward winding). */
function crackRibbon(mesh: PaintMesh, pts: readonly (readonly [number, number])[], widthCm: number, look: Look): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const rx = (dy / len) * (widthCm * 0.5);
    const ry = (-dx / len) * (widthCm * 0.5);
    const w0 = i === 0 ? 0.85 : 1.0;
    const w1 = i === pts.length - 2 ? 0.25 : 1.0;
    const a = maskPoint(x0 + rx * w0, y0 + ry * w0, 0.22);
    const b = maskPoint(x1 + rx * w1, y1 + ry * w1, 0.22);
    const c = maskPoint(x1 - rx * w1, y1 - ry * w1, 0.22);
    const d = maskPoint(x0 - rx * w0, y0 - ry * w0, 0.22);
    facet(mesh, a, b, c, look);
    facet(mesh, a, c, d, look);
  }
}

/** Evaluates a smooth almond contour point for the sculpted orbital socket cups. */
function almondPoint(cx: number, cy: number, a: number, rx: number, ry: number, outCm: number): Vec3 {
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const arch = 1 - 0.16 * ca * ca + (sa > 0 ? 0.14 * sa : 0);
  return maskPoint(cx + ca * rx, cy + sa * ry * arch, outCm);
}

function buildPorcelainMask(list: Part[]): void {
  const m = addMesh(list, "head", "plain");

  // 1. Silky sculpted antique porcelain face grid (smooth tonal transitions, zero horizontal striping!)
  const grid: Vec3[][] = MASK_ROWS.map(([up, hw], r) =>
    MASK_COLS.map((u) => {
      const x = u * hw;
      const yShift = r === MASK_ROWS.length - 1 ? 1.8 * u : r === MASK_ROWS.length - 2 ? 0.9 * u : 0;
      const y = up + yShift;
      const edgeTuck = Math.abs(u) === 1 || r === 0 || r === MASK_ROWS.length - 1 ? -0.55 : 0;
      return maskPoint(x, y, edgeTuck);
    }),
  );

  for (let r = 0; r < MASK_ROWS.length - 1; r++) {
    const yMid = (MASK_ROWS[r]![0] + MASK_ROWS[r + 1]![0]) * 0.5;
    for (let c = 0; c < MASK_COLS.length - 1; c++) {
      const uMid = (MASK_COLS[c]! + MASK_COLS[c + 1]!) * 0.5;
      const xMid = uMid * ((MASK_ROWS[r]![1] + MASK_ROWS[r + 1]![1]) * 0.5);

      const dxEye = (Math.abs(xMid) - 7.2) / 4.5;
      const dyEye = (yMid - 56.2) / 3.0;
      const eyeD2 = dxEye * dxEye + dyEye * dyEye;

      let look: Look = NW.porcelain;
      if (eyeD2 < 1.2) {
        look = NW.porcelainShade;
      } else if (c === 0 || c === MASK_COLS.length - 2 || r === 0) {
        look = NW.porcelainShade;
      } else if (r === 2 && Math.abs(xMid) < 3.6) {
        // Subtle mentolabial shadow crescent right under the plump lower lip
        look = NW.porcelainShade;
      } else if (
        (Math.abs(xMid) < 1.5 && yMid >= 47.4 && yMid <= 56.2) ||
        (Math.abs(Math.abs(xMid) - 10.2) < 2.3 && yMid >= 49.4 && yMid <= 52.4) ||
        (Math.abs(xMid) < 3.0 && (r === 1 || r === 3)) ||
        (r >= 12 && Math.abs(xMid) < 9.5)
      ) {
        look = NW.porcelainLit;
      }

      const p00 = grid[r]![c]!;
      const p01 = grid[r]![c + 1]!;
      const p11 = grid[r + 1]![c + 1]!;
      const p10 = grid[r + 1]![c]!;
      facet(m, p00, p01, p11, look);
      facet(m, p00, p11, p10, look);
    }
  }

  // 2. Seamless deeply-recessed 12-gon almond orbital eye caves (snug rim = zero cheek notches!)
  for (const s of SIDES) {
    const cx = s * 7.2;
    const cy = 56.2;
    const n = 12;
    const rimRing = Array.from({ length: n }, (_, i) => almondPoint(cx, cy, (i / n) * TURN, 4.75, 2.7, 0.14));
    const darkRing = Array.from({ length: n }, (_, i) => almondPoint(cx, cy, (i / n) * TURN, 3.55, 1.9, 0.28));
    const deepCenter = maskPoint(cx, cy, 0.2);

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      facet(m, rimRing[i]!, rimRing[j]!, darkRing[j]!, NW.porcelainShade);
      facet(m, rimRing[i]!, darkRing[j]!, darkRing[i]!, NW.porcelainShade);
      facet(m, deepCenter, darkRing[i]!, darkRing[j]!, NW.hollow);
    }
  }

  // 3. Classical sculpted parted lips: bright ivory Cupid's-bow upper lip, graceful dark parting line, lit lower lip pillow
  const mouthXs = [-4.6, -3.1, -1.5, 0, 1.5, 3.1, 4.6];
  const mouthHalfH = [0.04, 0.18, 0.3, 0.26, 0.3, 0.18, 0.04];
  const mouthCurveY = [-0.26, -0.06, 0.15, 0.01, 0.15, -0.06, -0.26];
  const upperArchH = [0.06, 0.52, 1.05, 0.72, 1.05, 0.52, 0.06];
  const lowerPadH = [0.06, 0.55, 1.0, 1.15, 1.0, 0.55, 0.06];
  for (let i = 0; i < mouthXs.length - 1; i++) {
    const x0 = mouthXs[i]!;
    const x1 = mouthXs[i + 1]!;
    const y0 = 40.15 + mouthCurveY[i]!;
    const y1 = 40.15 + mouthCurveY[i + 1]!;
    const h0 = mouthHalfH[i]!;
    const h1 = mouthHalfH[i + 1]!;
    // Slender parted mouth cleft
    const b0 = maskPoint(x0, y0 - h0, 0.24);
    const b1 = maskPoint(x1, y1 - h1, 0.24);
    const t1 = maskPoint(x1, y1 + h1, 0.24);
    const t0 = maskPoint(x0, y0 + h0, 0.24);
    facet(m, b0, b1, t1, NW.hollow);
    facet(m, b0, t1, t0, NW.hollow);
    // Sculpted upper Cupid's-bow lip plane (ivory porcelain catching top rim light!)
    const u0 = maskPoint(x0, y0 + h0 + upperArchH[i]!, 0.18);
    const u1 = maskPoint(x1, y1 + h1 + upperArchH[i + 1]!, 0.18);
    facet(m, t0, t1, u1, NW.porcelain);
    facet(m, t0, u1, u0, NW.porcelain);
    // Plump sculpted lower lip pillow (lit ivory)
    const l0 = maskPoint(x0, y0 - h0 - lowerPadH[i]!, 0.18);
    const l1 = maskPoint(x1, y1 - h1 - lowerPadH[i + 1]!, 0.18);
    facet(m, l0, l1, b1, NW.porcelainLit);
    facet(m, l0, b1, b0, NW.porcelainLit);
  }

  // 4. Delicate sculpted nostril hollows tucked under nose tip
  for (const s of SIDES) {
    const n0 = maskPoint(s * 0.75, 46.3, 0.12);
    const n1 = maskPoint(s * 1.95, 46.45, 0.12);
    const n2 = maskPoint(s * 1.35, 46.95, 0.22);
    if (s > 0) facet(m, n0, n1, n2, NW.hollow);
    else facet(m, n1, n0, n2, NW.hollow);
  }

  // 5. Hairline fracture cracks across forehead, cheeks, and jaw
  const cracks: readonly (readonly [number, readonly (readonly [number, number])[]])[] = [
    [0.3, [[1.8, 69.0], [0.2, 66.2], [1.6, 63.8], [-0.8, 61.2], [-2.2, 58.6]]],
    [0.2, [[0.2, 66.2], [3.6, 64.6], [6.4, 65.4]]],
    [0.28, [[-10.4, 53.8], [-12.2, 51.2], [-14.2, 48.4], [-15.0, 45.6]]],
    [0.2, [[-12.2, 51.2], [-9.4, 48.2], [-6.8, 46.6]]],
    [0.28, [[10.5, 54.0], [12.4, 50.8], [13.8, 47.8], [14.4, 44.4]]],
    [0.2, [[12.4, 50.8], [9.6, 47.2], [8.0, 43.2]]],
    [0.22, [[4.6, 39.6], [7.2, 38.0], [10.4, 37.2]]],
  ];
  for (const [w, path] of cracks) {
    crackRibbon(m, path, w, NW.hollow);
  }

  // 6. Threat-emissive glowing ember eye slits & weeping red tear tracks (STRICT DreamAction lit: "threat" ONLY here!)
  const threat = addMesh(list, "head", "threat");
  for (const s of SIDES) {
    const cx = s * 7.2;
    const cy = 56.2;
    const eyeSegs = 10;

    // Outer dark-ember halo nestled deep inside dark hollow
    const haloRing: Vec3[] = Array.from({ length: eyeSegs }, (_, i) => almondPoint(cx, cy, (i / eyeSegs) * TURN, 2.65, 0.62, 0.54));
    const haloCenter = maskPoint(cx, cy, 0.7);
    for (let i = 0; i < eyeSegs; i++) {
      facet(threat, haloCenter, haloRing[i]!, haloRing[(i + 1) % eyeSegs]!, NW.emberDark);
    }

    // Inner razor-bright ember slit core
    const coreRing: Vec3[] = Array.from({ length: eyeSegs }, (_, i) => almondPoint(cx, cy, (i / eyeSegs) * TURN, 1.95, 0.24, 0.84));
    const coreCenter = maskPoint(cx, cy, 0.94);
    for (let i = 0; i < eyeSegs; i++) {
      facet(threat, coreCenter, coreRing[i]!, coreRing[(i + 1) % eyeSegs]!, NW.ember);
    }

    // Delicate vertical weeping crimson tear track emerging cleanly from lower orbital hollow
    const tearBottom = s < 0 ? 41.2 : 43.0;
    const tearSteps = 6;
    for (let i = 0; i < tearSteps; i++) {
      const t0 = i / tearSteps;
      const t1 = (i + 1) / tearSteps;
      const yTop = lerp(54.45, tearBottom, t0);
      const yBot = lerp(54.45, tearBottom, t1);
      const hwTop = lerp(0.35, 0.06, t0 ** 0.75);
      const hwBot = lerp(0.35, 0.06, t1 ** 0.75);
      const outTop = lerp(0.32, 0.24, t0);
      const outBot = lerp(0.32, 0.24, t1);
      const xTop = s * (7.25 + 0.24 * Math.sin(t0 * Math.PI));
      const xBot = s * (7.25 + 0.24 * Math.sin(t1 * Math.PI));
      const bl = maskPoint(xBot - hwBot, yBot, outBot);
      const br = maskPoint(xBot + hwBot, yBot, outBot);
      const tr = maskPoint(xTop + hwTop, yTop, outTop);
      const tl = maskPoint(xTop - hwTop, yTop, outTop);
      facet(threat, bl, br, tr, NW.emberDark);
      facet(threat, bl, tr, tl, NW.emberDark);
    }
  }
}

export function buildHead(list: Part[]): void {
  buildCollar(list);
  buildCraniumAndWraps(list);
  buildPorcelainMask(list);
}
