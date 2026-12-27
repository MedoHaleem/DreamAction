import { cross, type Look, norm, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { addMesh, JOINTS, NW, SIDES } from "./nightwatch-kit";
import { mix, TURN } from "./terror-kit";

/**
 * Part 5 of Level 9's Stage 3 Final Boss ("The Night Watch"):
 * Ball-jointed porcelain hips seating solidly into the pelvis acetabula (JOINTS.hipL/R),
 * cracked ivory femurs with flared trochanters and bicondylar knees,
 * splintered dark wood splint planks bound by double buckled leather thigh straps and brass buckles,
 * prominent porcelain patellae over dark articular knee recesses,
 * flanking knee-brace wood splints and buckled upper-calf leather straps,
 * dual-bone shins (triangular-crested tibia + slender lateral fibula with interosseous daylight gap),
 * and planted 5-toed skeletal feet (talus, calcaneus heel, arched tarsals, 5 spread toes flat on y = 0.000 m).
 */

export const LEGS_BONES: readonly Bone[] = [
  { name: "thighL", parent: "pelvis", at: JOINTS.hipL },
  { name: "shinL", parent: "thighL", at: JOINTS.kneeL },
  { name: "footL", parent: "shinL", at: JOINTS.ankleL },
  { name: "thighR", parent: "pelvis", at: JOINTS.hipR },
  { name: "shinR", parent: "thighR", at: JOINTS.kneeR },
  { name: "footR", parent: "shinR", at: JOINTS.ankleR },
];

function quad(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look): void {
  facet(mesh, a, b, c, look);
  facet(mesh, a, c, d, look);
}

/** Smooth cubic interpolation through `[y, value]` keyframes. */
function sampleCurve(keys: readonly (readonly [number, number])[], y: number): number {
  if (y <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [y0, v0] = keys[i - 1]!;
    const [y1, v1] = keys[i]!;
    if (y <= y1) {
      const t = (y - y0) / (y1 - y0);
      return lerp(v0, v1, t * t * (3 - 2 * t));
    }
  }
  return keys[keys.length - 1]![1];
}

/** Anatomical centerline of the femur shaft (from knee condyles y=1.09 up to trochanteric base y=2.01). */
function femurCenter(y: number, s: number): Vec3 {
  const x = sampleCurve(
    [
      [1.09, 0.296],
      [1.18, 0.298],
      [1.32, 0.332],
      [1.46, 0.356],
      [1.62, 0.376],
      [1.78, 0.392],
      [1.92, 0.402],
      [2.02, 0.410],
    ],
    y,
  );
  const z = sampleCurve(
    [
      [1.09, 0.142],
      [1.18, 0.130],
      [1.36, 0.098],
      [1.60, 0.054],
      [1.84, 0.012],
      [2.02, -0.020],
    ],
    y,
  );
  return [s * x, y, z];
}

/** Anatomical centerline of the tibia shaft (from distal ankle malleolus y=0.128 up to tibial plateau y=1.102). */
function tibiaCenter(y: number, s: number): Vec3 {
  const x = sampleCurve(
    [
      [0.12, 0.304],
      [0.24, 0.305],
      [0.45, 0.305],
      [0.75, 0.304],
      [0.96, 0.300],
      [1.10, 0.300],
    ],
    y,
  );
  const z = sampleCurve(
    [
      [0.12, -0.018],
      [0.26, -0.002],
      [0.52, 0.042],
      [0.80, 0.088],
      [1.00, 0.122],
      [1.10, 0.136],
    ],
    y,
  );
  return [s * x, y, z];
}

/**
 * Horizontal upright-axis ring with guaranteed CCW (+z -> +x -> -z -> -x) outward winding on BOTH sides.
 * `lat(a)` is +1 on the lateral (outer) edge and -1 on the medial (inner) edge; `fwd(a)` is +1 anterior, -1 posterior.
 */
function boneRing(
  center: Vec3,
  sides: number,
  s: number,
  shape: (lat: number, fwd: number) => { rx: number; rz: number; dy?: number },
): Vec3[] {
  return Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * TURN;
    const sx = Math.sin(a);
    const cz = Math.cos(a);
    const { rx, rz, dy = 0 } = shape(s * sx, cz);
    return [center[0] + sx * rx, center[1] + dy, center[2] + cz * rz];
  });
}

/**
 * Ring around an arbitrary forward direction `dir` (with `u x v = dir`) so `loft` along `+dir` has 100% outward normals.
 */
function directedRing(center: Vec3, dir: Vec3, rx: number, ry: number, sides: number, upHint: Vec3 = [0, 1, 0]): Vec3[] {
  const d = norm(dir);
  const hint = Math.abs(d[0] * upHint[0] + d[1] * upHint[1] + d[2] * upHint[2]) > 0.92 ? ([0, 0, 1] as Vec3) : upHint;
  const u = norm(cross(hint, d));
  const v = norm(cross(d, u));
  return Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * TURN;
    const c = Math.cos(a) * rx;
    const sn = Math.sin(a) * ry;
    return [center[0] + u[0] * c + v[0] * sn, center[1] + u[1] * c + v[1] * sn, center[2] + u[2] * c + v[2] * sn];
  });
}

/**
 * Rectangular flat-faced weathered wood splint plank tapering to jagged splintered ends.
 * Uses true axis-aligned plank cross-sections (CCW from +y: FL -> FR -> BR -> BL) so planks sit
 * flush against the bone with crisp wood faces instead of diamond-rotated needle edges.
 */
function woodSplint(
  mesh: PaintMesh,
  pts: readonly Vec3[],
  widths: readonly number[],
  depths: readonly number[],
  s: number,
): void {
  const rings = pts.map((p, idx) => {
    const w = widths[idx]!;
    const d = depths[idx]!;
    return [
      [p[0] - w, p[1], p[2] + d],
      [p[0] + w, p[1], p[2] + d],
      [p[0] + w, p[1], p[2] - d],
      [p[0] - w, p[1], p[2] - d],
    ] as Vec3[];
  });
  loft(
    mesh,
    rings,
    (_r, i) => {
      // i=0 front (+z), i=1 right (+x), i=2 back (-z), i=3 left (-x)
      if (i === 0) return NW.woodLit;
      if (i === 2) return NW.woodDark;
      return (s > 0 ? i === 1 : i === 3) ? NW.wood : NW.woodDark;
    },
    "both",
  );
}

/**
 * Dimensional closed leather strap wrapping snugly around bone + flush wood splints,
 * with raised leather edges, an open 4-bar weathered brass buckle + central prong,
 * and a flat curved rectangular-rounded leather strap tongue (never a spiky cone!).
 */
function leatherStrap(
  mesh: PaintMesh,
  center: Vec3,
  rx: number,
  rz: number,
  bandH: number,
  thick: number,
  tiltLateralY: number,
  tailOut: number,
  s: number,
  segs = 6,
): void {
  const halfH = bandH * 0.5;
  const outBot: Vec3[] = [];
  const outTop: Vec3[] = [];
  const inBot: Vec3[] = [];
  const inTop: Vec3[] = [];

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * TURN;
    const sx = Math.sin(a);
    const cz = Math.cos(a);
    const lat = s * sx;
    const yTilt = lat * tiltLateralY;
    const rxi = Math.max(0.01, rx - thick);
    const rzi = Math.max(0.01, rz - thick);
    outBot.push([center[0] + sx * rx, center[1] + yTilt - halfH, center[2] + cz * rz]);
    outTop.push([center[0] + sx * rx, center[1] + yTilt + halfH, center[2] + cz * rz]);
    inBot.push([center[0] + sx * rxi, center[1] + yTilt - halfH * 0.94, center[2] + cz * rzi]);
    inTop.push([center[0] + sx * rxi, center[1] + yTilt + halfH * 0.94, center[2] + cz * rzi]);
  }

  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    const aMid = ((i + 0.5) / segs) * TURN;
    const frontFace = Math.cos(aMid) > -0.15;
    quad(mesh, outBot[i]!, outBot[j]!, outTop[j]!, outTop[i]!, frontFace ? NW.leather : NW.leatherDark);
    quad(mesh, outTop[i]!, outTop[j]!, inTop[j]!, inTop[i]!, NW.leatherRidge);
    quad(mesh, inBot[i]!, inBot[j]!, outBot[j]!, outBot[i]!, NW.leatherDark);
    quad(mesh, inTop[i]!, inTop[j]!, inBot[j]!, inBot[i]!, NW.leatherDark);
  }

  // Open rectangular 4-bar weathered brass buckle + central prong on the front-lateral aspect
  const bAng = s * 0.36;
  const bx = center[0] + Math.sin(bAng) * (rx + 0.007);
  const bz = center[2] + Math.cos(bAng) * (rz + 0.007);
  const by = center[1] + Math.sin(Math.abs(bAng)) * tiltLateralY;
  const tx = Math.cos(bAng);
  const tz = -Math.sin(bAng);
  const bw = 0.022;
  const bh = halfH + 0.007;
  const rBar = 0.0062;
  const ptB = (u: number, v: number, out = 0): Vec3 => [
    bx + tx * u + Math.sin(bAng) * out,
    by + v + s * tx * u * (tiltLateralY / Math.max(0.05, rx)),
    bz + tz * u + Math.cos(bAng) * out,
  ];
  const tl = ptB(-bw, bh);
  const tr = ptB(bw, bh);
  const br = ptB(bw, -bh);
  const bl = ptB(-bw, -bh);
  mesh.bar(tl, tr, rBar, NW.brass, 3);
  mesh.bar(tr, br, rBar, NW.brass, 3);
  mesh.bar(br, bl, rBar, NW.bronze, 3);
  mesh.bar(bl, tl, rBar, NW.brass, 3);
  mesh.bar(ptB(0, bh * 0.9, 0.002), ptB(0, -bh * 0.9, 0.002), rBar * 0.72, NW.bronze, 3);

  // Flat, gently drooping rectangular-rounded leather belt tongue (tall in Y, thin in Z)
  if (tailOut > 0.005) {
    const x0 = center[0] + s * (rx - 0.008);
    const y0 = center[1] + tiltLateralY;
    const z0 = center[2] + rz * 0.16;
    const x1 = center[0] + s * (rx + tailOut * 0.60);
    const y1 = y0 + tiltLateralY * 0.28 - 0.022;
    const z1 = z0 - 0.006;
    const x2 = center[0] + s * (rx + tailOut);
    const y2 = y0 + tiltLateralY * 0.45 - 0.045;
    const z2 = z0 - 0.012;
    const beltRing = (x: number, y: number, z: number, hh: number, hd: number): Vec3[] => {
      // Cross-section along direction +s*x: CCW looking back along -s*x!
      // For s > 0 (dir = +x): u = +z, v = +y -> u x v = (+z) x (+y) = -x (flipped!). So u = -z, v = +y -> (-z)x(+y) = +x!
      // Explicitly verify (p1 - p0) x (+s*x):
      // For s > 0: (+z, -y) -> (+z, +y) -> (-z, +y) -> (-z, -y):
      //   p0->p1 is +y; (+y) x (+x) = -z (inward!). Reverse it!
      //   (+z, +y) -> (+z, -y) -> (-z, -y) -> (-z, +y):
      //   p0->p1 is -y; (-y) x (+x) = +z (OUTWARD FRONT!).
      //   p1->p2 is -z; (-z) x (+x) = -y (OUTWARD BOTTOM!).
      //   p2->p3 is +y; (+y) x (+x) = -z (OUTWARD BACK!).
      //   p3->p0 is +z; (+z) x (+x) = +y (OUTWARD TOP!).
      const pts: Vec3[] = [
        [x, y + hh, z + hd],
        [x, y - hh, z + hd],
        [x, y - hh, z - hd],
        [x, y + hh, z - hd],
      ];
      return s > 0 ? pts : [pts[0]!, pts[3]!, pts[2]!, pts[1]!];
    };
    loft(
      mesh,
      [
        beltRing(x0, y0, z0, halfH * 0.88, 0.008),
        beltRing(x1, y1, z1, halfH * 0.84, 0.007),
        beltRing(x2, y2, z2, halfH * 0.62, 0.005),
      ],
      (_r, i) => {
        const face = s > 0 ? i : (3 - i);
        if (face === 3) return NW.leatherRidge;
        if (face === 0) return NW.leather;
        return NW.leatherDark;
      },
      "last",
    );
  }
}

/** 1. Hip Ball Joint, Trochanter, Cracked Porcelain Femur, Wood Splints, Double Straps & Patella (`thighL`/`thighR`). */
function buildThigh(list: Part[], s: number): void {
  const m = addMesh(list, s > 0 ? "thighL" : "thighR");

  // A. Smooth Spherical Porcelain Femoral Head Ball seated squarely into pelvis acetabulum (JOINTS.hipL/R = [±0.286, 2.022, -0.02])
  const headCenter: Vec3 = [s * 0.286, 2.022, -0.020];
  const headRings: Vec3[][] = [
    [-0.072, 0.56, 0.56],
    [-0.024, 0.98, 0.98],
    [0.032, 0.96, 0.96],
    [0.078, 0.50, 0.50],
  ].map(([dy, kx, kz]) =>
    boneRing([headCenter[0], headCenter[1] + dy!, headCenter[2]], 8, s, (lat, fwd) => ({
      rx: 0.068 * kx! * (lat < -0.5 ? 1.04 : 1.0),
      rz: 0.068 * kz! * (fwd > 0.3 ? 1.03 : 1.0),
    })),
  );
  loft(
    m,
    headRings,
    (r, i) => {
      if (r >= 1 && (i === 0 || i === 7)) return NW.porcelainLit;
      if (r === 0) return NW.porcelainShade;
      return NW.porcelain;
    },
    "both",
  );

  // Smooth Broad Femoral Neck saddle bridging medially into seated femoral head
  const neckA: Vec3 = [s * 0.415, 1.985, -0.018];
  const neckB: Vec3 = [s * 0.288, 2.018, -0.020];
  const neckDir: Vec3 = [neckB[0] - neckA[0], neckB[1] - neckA[1], neckB[2] - neckA[2]];
  loft(
    m,
    [
      directedRing(neckA, neckDir, 0.056, 0.062, 5),
      directedRing(mix(neckA, neckB, 0.50), neckDir, 0.048, 0.054, 5),
      directedRing(neckB, neckDir, 0.054, 0.058, 5),
    ],
    (_r, i) => (i === 1 || i === 2 ? NW.porcelainLit : i === 4 ? NW.porcelainShade : NW.porcelain),
    "none",
  );

  // Organic Greater Trochanter shoulder curving smoothly into the femoral neck (x out to ±0.495 m at y = 2.02..2.08 m)
  loft(
    m,
    [
      boneRing([s * 0.436, 1.964, -0.018], 5, s, () => ({ rx: 0.048, rz: 0.048 })),
      boneRing([s * 0.448, 2.032, -0.018], 5, s, () => ({ rx: 0.050, rz: 0.052 })),
      boneRing([s * 0.428, 2.094, -0.018], 5, s, () => ({ rx: 0.032, rz: 0.034 })),
    ],
    (r, i) => (r >= 1 && (i === 0 || i === 4) ? NW.porcelainLit : i === 2 ? NW.porcelainShade : NW.porcelain),
    "both",
  );

  // B. Sculpted Cracked Porcelain Femur Shaft + Graceful Supracondylar Flare + Bicondylar Knee (y = 1.092..2.008 m)
  const shaftSpecs: readonly (readonly [number, number, number, number, number, number])[] = [
    // [y, rxLat, rxMed, rzFront, rzBack, bicondylarNotch]
    [1.092, 0.082, 0.088, 0.048, 0.060, 0.024], // rounded lower articular surface of femoral condyles
    [1.158, 0.098, 0.104, 0.064, 0.072, 0.024], // balanced gothic epicondyles (sleek knee-to-shin ratio)
    [1.255, 0.072, 0.080, 0.056, 0.058, 0.010], // graceful supracondylar flare
    [1.375, 0.050, 0.052, 0.048, 0.050, 0.0], // lower shaft
    [1.540, 0.047, 0.047, 0.046, 0.047, 0.0], // mid shaft
    [1.760, 0.049, 0.049, 0.048, 0.049, 0.0], // upper shaft
    [1.915, 0.062, 0.065, 0.055, 0.062, 0.0], // subtrochanteric flare
    [2.008, 0.080, 0.064, 0.056, 0.056, 0.0], // broad trochanteric crest junction
  ];

  const femurRings = shaftSpecs.map(([y, rxL, rxM, rzF, rzB, notch]) => {
    const c = femurCenter(y, s);
    return boneRing(c, 8, s, (lat, fwd) => {
      const rx = lat >= 0 ? rxL : rxM;
      let rz = fwd >= 0 ? rzF : rzB;
      let dy = 0;
      if (notch > 0) {
        const centerFactor = Math.max(0, 1 - Math.abs(lat) * 2.1);
        const lobeFactor = Math.max(0, 1 - Math.abs(Math.abs(lat) - 0.68) * 2.5);
        if (fwd < -0.1) rz = rz - notch * centerFactor + notch * 0.78 * lobeFactor;
        if (y < 1.11) dy = centerFactor * 0.014 - lobeFactor * 0.008;
      } else if (fwd < -0.75) {
        rz += 0.008;
      }
      return { rx, rz, dy };
    });
  });

  loft(
    m,
    femurRings,
    (r, i) => {
      const aMid = ((i + 0.5) / 8) * TURN;
      const fwd = Math.cos(aMid);
      if (r === 0) return NW.porcelainShade;
      if (fwd > 0.55) return r <= 1 || r >= 6 ? NW.porcelainLit : NW.porcelain;
      if (fwd < -0.55) return r <= 1 ? NW.porcelainShade : NW.bone;
      return NW.porcelain;
    },
    "both",
  );

  // C. Compact porcelain glaze crack on anterior distal femur
  const fCrack = (y: number, latOff: number, fwdOff: number): Vec3 => {
    const c = femurCenter(y, s);
    return [c[0] + s * latOff, y, c[2] + fwdOff];
  };
  m.wire([fCrack(1.33, 0.012, 0.052), fCrack(1.24, -0.016, 0.059)], 0.0036, NW.boneDark, 3);

  // D. Flush Flat-Board Dark Wood Thigh Splints clamped tightly against lateral & medial femur flanks (ZERO air gap!)
  const latSplintPts: Vec3[] = [
    [femurCenter(1.315, s)[0] + s * 0.052, 1.315, femurCenter(1.315, s)[2] + 0.002],
    [femurCenter(1.460, s)[0] + s * 0.048, 1.460, femurCenter(1.460, s)[2] + 0.002],
    [femurCenter(1.660, s)[0] + s * 0.050, 1.660, femurCenter(1.660, s)[2] + 0.001],
    [femurCenter(1.835, s)[0] + s * 0.062, 1.835, femurCenter(1.835, s)[2] - 0.004],
  ];
  woodSplint(m, latSplintPts, [0.008, 0.019, 0.020, 0.006], [0.010, 0.026, 0.026, 0.008], s);

  const medSplintPts: Vec3[] = [
    [femurCenter(1.295, s)[0] - s * 0.052, 1.295, femurCenter(1.295, s)[2] - 0.002],
    [femurCenter(1.460, s)[0] - s * 0.048, 1.460, femurCenter(1.460, s)[2] + 0.001],
    [femurCenter(1.640, s)[0] - s * 0.050, 1.640, femurCenter(1.640, s)[2] + 0.001],
    [femurCenter(1.775, s)[0] - s * 0.056, 1.775, femurCenter(1.775, s)[2] - 0.003],
  ];
  woodSplint(m, medSplintPts, [0.007, 0.018, 0.018, 0.006], [0.009, 0.024, 0.024, 0.008], s);

  // E. Snug Double Buckled Dark-Brown Leather Thigh Straps (clean flush brass buckles, zero protruding shark-fin tails!)
  const upperC = femurCenter(1.610, s);
  leatherStrap(m, upperC, 0.079, 0.055, 0.044, 0.014, -0.020, 0, s, 6);

  const lowerC = femurCenter(1.458, s);
  leatherStrap(m, lowerC, 0.078, 0.055, 0.042, 0.014, -0.016, 0, s, 6);

  // F. Sculpted Porcelain Patella (Rounded Kneecap Shield overlapping the anterior knee joint line!)
  const patCenter: Vec3 = [s * 0.298, 1.120, 0.194];
  const patRings: Vec3[][] = [
    [-0.054, 0.44, 0.44, -0.014],
    [-0.016, 0.96, 0.90, 0.005],
    [0.024, 0.98, 0.92, 0.003],
    [0.054, 0.50, 0.48, -0.012],
  ].map(([dy, kw, kd, dz]) =>
    boneRing([patCenter[0], patCenter[1] + dy!, patCenter[2] + dz!], 6, s, (_lat, fwd) => ({
      rx: 0.058 * kw!,
      rz: 0.044 * kd! * (fwd > 0 ? 1.12 : 0.78),
    })),
  );
  loft(
    m,
    patRings,
    (r, i) => {
      if (r === 1 && (i === 0 || i === 5)) return NW.porcelainLit;
      if (r === 0 || i === 2 || i === 3) return NW.porcelainShade;
      return NW.porcelain;
    },
    "both",
  );
}

/** 2. Articular Knee Recess, Tibial Plateau, Flush Knee-Brace Splints, Calf Strap, Dual-Bone Tibia & Fibula (`shinL`/`shinR`). */
function buildShin(list: Part[], s: number): void {
  const m = addMesh(list, s > 0 ? "shinL" : "shinR");

  // A. Recessed Dark-Bone Articular Joint Core bridging condyles & tibial plateau
  loft(
    m,
    [
      boneRing([s * 0.299, 1.076, 0.136], 5, s, () => ({ rx: 0.086, rz: 0.054 })),
      boneRing([s * 0.298, 1.110, 0.140], 5, s, () => ({ rx: 0.086, rz: 0.054 })),
    ],
    NW.boneDark,
    "none",
  );

  // B. Sculpted Triangular-Crest Porcelain Tibia with rounded medial ankle malleolus clasping the talus!
  const tibiaSpecs: readonly (readonly [number, number, number, number, number])[] = [
    // [y, rxLat, rxMed, rzFront, rzBack]
    [0.124, 0.046, 0.058, 0.042, 0.042], // rounded distal medial malleolus lip clasping the talus!
    [0.172, 0.058, 0.068, 0.048, 0.046], // bulbous medial malleolus + ankle syndesmosis
    [0.295, 0.054, 0.058, 0.046, 0.042], // lower distal tibial flare
    [0.560, 0.046, 0.048, 0.048, 0.042], // stronger mid-shin tibia (eliminates twig-shin jump!)
    [0.815, 0.052, 0.054, 0.052, 0.046], // upper shaft
    [0.975, 0.072, 0.076, 0.060, 0.054], // tibial tuberosity & condylar flare
    [1.064, 0.096, 0.100, 0.062, 0.058], // balanced tibial plateau cupping femoral condyles
    [1.096, 0.082, 0.084, 0.054, 0.052], // curved upper articular rim seamlessly meeting condyles
  ];

  const tibiaRings = tibiaSpecs.map(([y, rxL, rxM, rzF, rzB]) => {
    const c = tibiaCenter(y, s);
    return boneRing(c, 6, s, (lat, fwd) => {
      const rx = lat >= 0 ? rxL : rxM;
      const crest = fwd > 0.75 && y > 0.22 && y < 0.98 ? 0.008 : 0;
      const rz = (fwd >= 0 ? rzF : rzB) + crest;
      // Medial malleolus dips slightly lower on the inner edge (lat < -0.5) at bottom ring
      const dy = y < 0.14 && lat < -0.4 ? -0.008 : 0;
      return { rx, rz, dy };
    });
  });

  loft(
    m,
    tibiaRings,
    (r, i) => {
      if (r === 6) return NW.porcelainShade; // subtle shadow right below joint crease
      if (i === 0 || i === 5) return r >= 5 || r === 1 ? NW.porcelainLit : NW.porcelain;
      if (i === 2 || i === 3) return NW.porcelainShade;
      return NW.porcelain;
    },
    "both",
  );

  // Subtle vertical porcelain fracture crack down the anterior tibia crest
  const tCrack = (y: number, latOff: number): Vec3 => {
    const c = tibiaCenter(y, s);
    return [c[0] + s * latOff, y, c[2] + 0.049];
  };
  m.wire([tCrack(0.84, 0.006), tCrack(0.68, -0.010), tCrack(0.50, 0.006)], 0.0035, NW.boneDark, 3);

  // C. Slender Lateral Fibula Strut with rounded low lateral malleolus clasping the ankle!
  const fibSpecs: readonly (readonly [number, number, number, number, number])[] = [
    // [y, xAbs, z, rx, rz]
    [0.112, 0.394, -0.024, 0.020, 0.020], // rounded tip of lateral malleolus clasping lateral talus/calcaneus!
    [0.152, 0.402, -0.026, 0.031, 0.032], // bulbous lateral malleolus swell (outer edge ±43.3 cm)
    [0.265, 0.378, -0.004, 0.020, 0.021], // distal syndesmosis tucking close to distal tibia
    [0.540, 0.376, 0.032, 0.017, 0.018], // slender mid-shaft with clear daylight gap from tibia
    [0.820, 0.386, 0.076, 0.019, 0.020],
    [0.985, 0.392, 0.106, 0.027, 0.028], // knobby fibular head tucked snug under lateral tibial condyle
  ];
  const fibRings = fibSpecs.map(([y, xa, z, rx, rz]) =>
    boneRing([s * xa, y, z], 5, s, () => ({ rx, rz })),
  );
  loft(
    m,
    fibRings,
    (_r, i) => (i === 0 || i === 4 ? NW.porcelainLit : i === 2 ? NW.porcelainShade : NW.porcelain),
    "both",
  );

  // D. Flush Flat-Board Knee-Brace Wood Splints aligned strictly along knee/shin axis (zero forward jut in side.png!)
  const latKneeSplint: Vec3[] = [
    [s * 0.388, 0.835, 0.072],
    [s * 0.398, 0.945, 0.094],
    [s * 0.402, 1.072, 0.112],
    [s * 0.408, 1.182, 0.114],
  ];
  woodSplint(m, latKneeSplint, [0.007, 0.017, 0.017, 0.006], [0.009, 0.024, 0.024, 0.008], s);

  const medKneeSplint: Vec3[] = [
    [s * 0.252, 0.855, 0.088],
    [s * 0.222, 0.945, 0.104],
    [s * 0.198, 1.066, 0.120],
    [s * 0.194, 1.138, 0.122],
  ];
  woodSplint(m, medKneeSplint, [0.006, 0.016, 0.016, 0.006], [0.008, 0.022, 0.020, 0.008], s);

  // E. Snug Buckled Dark-Brown Leather Upper-Calf Strap wrapping tibia, fibula & flush knee splints (zero fin tail!)
  leatherStrap(m, [s * 0.312, 0.942, 0.104], 0.103, 0.060, 0.042, 0.014, -0.008, 0, s, 6);
}

/**
 * Helper for a 4-sided arch-topped, FLAT-SOLED bone cross-section progressing along `+z`.
 * Guarantees outward normals for `loft(..., rings)` along `+z` AND strict floor contact (`yBot >= 0`).
 */
function footRing(cx: number, yBot: number, yTop: number, halfW: number, z: number): Vec3[] {
  const yb = Math.max(0, yBot);
  const yt = Math.max(yb + 0.008, yTop);
  const ym = lerp(yb, yt, 0.44);
  return [
    [cx + halfW, ym, z],
    [cx, yt, z],
    [cx - halfW, ym, z],
    [cx, yb, z],
  ];
}

/** 6-sided flat-bottomed cross-section progressing along `+z` for the calcaneus heel & arched midfoot. */
function soleRing(cx: number, yBot: number, yTop: number, halfWBot: number, halfWTop: number, z: number): Vec3[] {
  const yb = Math.max(0, yBot);
  const yt = Math.max(yb + 0.012, yTop);
  const yMid = lerp(yb, yt, 0.54);
  return [
    [cx + halfWBot, yb, z],
    [cx + halfWTop * 1.06, yMid, z],
    [cx + halfWTop * 0.60, yt, z],
    [cx - halfWTop * 0.60, yt, z],
    [cx - halfWTop * 1.06, yMid, z],
    [cx - halfWBot, yb, z],
  ];
}

/** 3. Planted 5-Toed Skeletal Foot: Talus, Chunky Calcaneus Heel, High Tarsal Arch & 5 Arched Toes strictly flat on y = 0.000 m (`footL`/`footR`). */
function buildFoot(list: Part[], s: number): void {
  const m = addMesh(list, s > 0 ? "footL" : "footR");

  // A. Sculpted Talus Dome clasped tightly between the medial & lateral malleoli (y = 0.098..0.172 m)
  loft(
    m,
    [
      boneRing([s * 0.332, 0.098, -0.008], 5, s, () => ({ rx: 0.064, rz: 0.066 })),
      boneRing([s * 0.332, 0.142, -0.014], 5, s, () => ({ rx: 0.060, rz: 0.058 })),
      boneRing([s * 0.330, 0.172, -0.018], 5, s, () => ({ rx: 0.046, rz: 0.046 })),
    ],
    (r, i) => (i === 0 || i === 4 ? NW.porcelainLit : r === 0 ? NW.porcelainShade : NW.porcelain),
    "both",
  );

  // B. Chunky Calcaneus (Heel Bone) -> High Hollow Plantar Arch -> Sloped Tarsal Instep (z = -0.168..+0.130 m)
  const heelAndArch: readonly (readonly [number, number, number, number, number, number])[] = [
    // [z, cxAbs, yBot, yTop, halfWBot, halfWTop]
    [-0.168, 0.332, 0.030, 0.094, 0.026, 0.036], // rounded posterior Achilles heel bulb
    [-0.120, 0.332, 0.000, 0.112, 0.042, 0.052], // FLAT ground-planted calcaneal tuberosity (y = 0.000!)
    [-0.046, 0.334, 0.000, 0.126, 0.044, 0.058], // FLAT anterior calcaneus sole rising into ankle
    [0.038, 0.344, 0.044, 0.132, 0.054, 0.072], // HIGH hollow longitudinal arch (4.4 cm arch daylight!) + high instep
    [0.128, 0.362, 0.044, 0.106, 0.078, 0.092], // sloped tarsometatarsal fan bridge (x: ±27.0..45.4 cm)
  ];
  loft(
    m,
    heelAndArch.map(([z, cx, yb, yt, wb, wt]) => soleRing(s * cx, yb, yt, wb, wt, z)),
    (r, i) => {
      if (i === 2) return r >= 2 ? NW.porcelainLit : NW.porcelain;
      if (i === 5) return NW.boneDark;
      return i === 0 || i === 4 ? NW.porcelainShade : NW.porcelain;
    },
    "both",
  );

  // C. 5 Chunky Arched Metatarsals & Knuckled Skeletal Toes — EVERY ball-of-foot knuckle & toe tip plants strictly on y = 0.000 m!
  const toes: readonly {
    baseX: number;
    knuckleX: number;
    tipX: number;
    baseZ: number;
    knuckleZ: number;
    tipZ: number;
    baseYBot: number;
    baseYTop: number;
    rShaft: number;
    rKnuckle: number;
    rTip: number;
  }[] = [
    { baseX: 0.282, knuckleX: 0.278, tipX: 0.286, baseZ: 0.108, knuckleZ: 0.244, tipZ: 0.368, baseYBot: 0.052, baseYTop: 0.108, rShaft: 0.020, rKnuckle: 0.026, rTip: 0.019 },
    { baseX: 0.326, knuckleX: 0.344, tipX: 0.358, baseZ: 0.114, knuckleZ: 0.248, tipZ: 0.372, baseYBot: 0.054, baseYTop: 0.104, rShaft: 0.015, rKnuckle: 0.020, rTip: 0.015 },
    { baseX: 0.364, knuckleX: 0.394, tipX: 0.414, baseZ: 0.112, knuckleZ: 0.236, tipZ: 0.348, baseYBot: 0.048, baseYTop: 0.096, rShaft: 0.014, rKnuckle: 0.019, rTip: 0.014 },
    { baseX: 0.398, knuckleX: 0.438, tipX: 0.458, baseZ: 0.106, knuckleZ: 0.218, tipZ: 0.316, baseYBot: 0.042, baseYTop: 0.086, rShaft: 0.013, rKnuckle: 0.018, rTip: 0.013 },
    { baseX: 0.428, knuckleX: 0.474, tipX: 0.494, baseZ: 0.098, knuckleZ: 0.194, tipZ: 0.276, baseYBot: 0.036, baseYTop: 0.076, rShaft: 0.012, rKnuckle: 0.016, rTip: 0.012 },
  ];

  for (const t of toes) {
    const midMetaX = lerp(t.baseX, t.knuckleX, 0.50);
    const midMetaZ = lerp(t.baseZ, t.knuckleZ, 0.50);
    const midToeX = lerp(t.knuckleX, t.tipX, 0.52);
    const midToeZ = lerp(t.knuckleZ, t.tipZ, 0.52);
    const midBot = lerp(t.baseYBot, 0.014, 0.48);
    const midTop = midBot + t.rShaft * 2.15;
    const rings: Vec3[][] = [
      // 1. High arched metatarsal base seated into tarsal instep
      footRing(s * t.baseX, t.baseYBot, t.baseYTop, t.rShaft * 1.25, t.baseZ),
      // 2. Sloping arched metatarsal shaft (clear midfoot daylight arch underneath!)
      footRing(s * midMetaX, midBot, midTop, t.rShaft * 0.90, midMetaZ),
      // 3. Chunky bulbous metatarsal head / ball-of-foot knuckle (strictly flat on y = 0.000!)
      footRing(s * t.knuckleX, 0.000, t.rKnuckle * 2.30, t.rKnuckle, t.knuckleZ),
      // 4. Stepped arched proximal phalanx & IP knuckle
      footRing(s * midToeX, 0.010, 0.010 + t.rKnuckle * 1.75, t.rShaft * 0.92, midToeZ),
      // 5. Planted distal skeletal toe pad (strictly flat on y = 0.000!)
      footRing(s * t.tipX, 0.000, t.rTip * 1.75, t.rTip * 1.02, t.tipZ),
    ];
    loft(
      m,
      rings,
      (r, i) => {
        if (i === 0 || i === 1) return r === 2 || r === 0 ? NW.porcelainLit : NW.porcelain;
        return r === 2 || r === 4 ? NW.boneDark : NW.porcelainShade;
      },
      "last",
    );
  }
}

export function buildLegs(list: Part[]): void {
  for (const s of SIDES) {
    buildThigh(list, s);
    buildShin(list, s);
    buildFoot(list, s);
  }
}
