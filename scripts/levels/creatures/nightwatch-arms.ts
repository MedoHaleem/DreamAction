import { cross, type Look, norm, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { addMesh, JOINTS, NW, SIDES, smooth } from "./nightwatch-kit";
import { mix, type Place, place, TURN } from "./terror-kit";

/**
 * Part 4 of Stage 3 ("The Night Watch"):
 * Domed cracked ivory porcelain shoulder pauldrons with riveted leather harness straps & hanging tongues,
 * two glowing amber brass shutter-locks (weak spots on piece-lockL/R), four articulated porcelain-and-wood-splint
 * arms with smooth hourglass shafts, rounded bi-lobed anatomical condyles and bone sockets, and four 5-finger skeletal hands.
 */

export const ARMS_BONES: readonly Bone[] = [
  { name: "piece-lockL", parent: "spine", at: JOINTS.lockL },
  { name: "piece-lockR", parent: "spine", at: JOINTS.lockR },
  { name: "armUL", parent: "spine", at: JOINTS.shoulderUL },
  { name: "foreUL", parent: "armUL", at: JOINTS.elbowUL },
  { name: "handUL", parent: "foreUL", at: JOINTS.wristUL },
  { name: "armUR", parent: "spine", at: JOINTS.shoulderUR },
  { name: "foreUR", parent: "armUR", at: JOINTS.elbowUR },
  { name: "handUR", parent: "foreUR", at: JOINTS.wristUR },
  { name: "armLL", parent: "spine", at: JOINTS.shoulderLL },
  { name: "foreLL", parent: "armLL", at: JOINTS.elbowLL },
  { name: "handLL", parent: "foreLL", at: JOINTS.wristLL },
  { name: "armLR", parent: "spine", at: JOINTS.shoulderLR },
  { name: "foreLR", parent: "armLR", at: JOINTS.elbowLR },
  { name: "handLR", parent: "foreLR", at: JOINTS.wristLR },
];

const addV = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const subV = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Oriented flat-shaded box in a right-handed Place frame (12 tris, or fewer via skip: n s e w t b). */
function obox(mesh: PaintMesh, at: Place, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], look: Look, skip = ""): void {
  const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => {
    facet(mesh, a, b, c, look);
    facet(mesh, a, c, d, look);
  };
  if (!skip.includes("s")) q(at(x0, y0, z1), at(x1, y0, z1), at(x1, y1, z1), at(x0, y1, z1));
  if (!skip.includes("n")) q(at(x1, y0, z0), at(x0, y0, z0), at(x0, y1, z0), at(x1, y1, z0));
  if (!skip.includes("e")) q(at(x1, y0, z1), at(x1, y0, z0), at(x1, y1, z0), at(x1, y1, z1));
  if (!skip.includes("w")) q(at(x0, y0, z0), at(x0, y0, z1), at(x0, y1, z1), at(x0, y1, z0));
  if (!skip.includes("t")) q(at(x0, y1, z1), at(x1, y1, z1), at(x1, y1, z0), at(x0, y1, z0));
  if (!skip.includes("b")) q(at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1));
}

/** Compact faceted joint ball (3 rings -> 6*sides tris). */
function ball(mesh: PaintMesh, at: Vec3, [w, h, d]: Vec3, look: Look, sides = 5): void {
  loft(mesh, [[-1, 0.45], [0, 1.0], [1, 0.45]].map(([y, r]) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * TURN;
    return [at[0] + Math.sin(a) * w * r!, at[1] + y! * h, at[2] + Math.cos(a) * d * r!];
  })), look);
}

/** Open-or-half-capped tube along a curve (saves hidden end-cap triangles where limbs seat inside sockets/palms). */
function limbTube(
  mesh: PaintMesh,
  points: readonly Vec3[],
  radii: readonly number[],
  look: Look | ((ring: number, side: number) => Look),
  sides = 4,
  flat = 1,
  ends: "both" | "first" | "last" | "none" = "last",
): void {
  let u: Vec3 | null = null;
  loft(mesh, points.map((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const from: Vec3 = u ?? (Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]);
    const v = norm(cross(d, from));
    const across = cross(v, d);
    u = across;
    const r = radii[i]!;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const [c, n] = [Math.cos((s / sides) * TURN) * r, Math.sin((s / sides) * TURN) * r * flat];
      return [p[0] + across[0] * c + v[0] * n, p[1] + across[1] * c + v[1] * n, p[2] + across[2] * c + v[2] * n];
    });
  }), look, ends);
}

/** Tiny 4-faced riveted brass stud protruding along `n` from `at` (4 tris). */
function stud(mesh: PaintMesh, at: Vec3, n: Vec3, r: number, h: number, look: Look = NW.brass): void {
  const dir = norm(n);
  const u = norm(cross(Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], dir));
  const v = cross(dir, u);
  const ringPts: Vec3[] = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * TURN + Math.PI / 4;
    return [
      at[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * r,
      at[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * r,
      at[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * r,
    ];
  });
  const tip = addV(at, dir, h);
  for (let i = 0; i < 4; i++) facet(mesh, ringPts[i]!, ringPts[(i + 1) % 4]!, tip, look);
}

/**
 * Evaluates a point & outward normal on the grand rounded domed porcelain shoulder pauldron.
 * `t` runs 0 (lower flared skirt rim, y≈3.18) -> 1 (high medial collar crest, y≈3.60);
 * `phi` runs 0 (+z front) -> PI/2 (outer +s*x deltoid) -> PI (-z back) -> 3*PI/2 (inner medial -s*x collar).
 */
function domePoint(s: number, t: number, phi: number, lift = 0): { p: Vec3; n: Vec3 } {
  const cx = lerp(0.670, 0.485, t ** 1.15);
  const cy = lerp(3.18, 3.435, Math.sin(t * Math.PI * 0.5) ** 0.88) - 0.026 * smooth(0.82, 1.0, t);
  const cz = 0.012;

  const bell = Math.cos(t * Math.PI * 0.49) ** 0.72;
  const skirtFlare = t < 0.14 ? 1 + (0.14 - t) * 0.48 : 1;
  const rxOut = (0.232 * bell + 0.018) * skirtFlare;
  const rxIn = (0.214 * bell + 0.016) * skirtFlare;
  const rz = (0.220 * bell + 0.018) * skirtFlare;

  const sinP = Math.sin(phi);
  const cosP = Math.cos(phi);
  const rx = sinP >= 0 ? rxOut : rxIn;

  const hemSlope = (1 - t) * (sinP < 0 ? 0.072 * (-sinP) : -0.028 * sinP);
  const x = s * (cx + sinP * rx);
  const y = cy + hemSlope;
  const z = cz + cosP * rz;

  const upBias = 0.18 + 0.82 * t;
  const horiz = Math.sqrt(Math.max(0.04, 1 - upBias * upBias));
  const n = norm([s * sinP * horiz, upBias, cosP * horiz]);
  return { p: addV([x, y, z], n, lift), n };
}

/**
 * Grand domed cracked ivory porcelain shoulder pauldron wrapping generously over JOINTS.shoulderUL/UR
 * with riveted skirt rim, flush medial collar trim, diagonal leather harness strap, hanging tongue & sockets.
 */
function buildPauldron(mesh: PaintMesh, s: number): void {
  const segs = 10;
  const makeRing = (t: number, lift: number, yDrop = 0, inset = 1): Vec3[] =>
    Array.from({ length: segs }, (_, i): Vec3 => {
      const worldA = (i / segs) * TURN;
      const phi = s > 0 ? worldA : -worldA;
      const { p } = domePoint(s, t, phi, lift);
      if (inset === 1 && yDrop === 0) return p;
      const cx = s * 0.69;
      return [lerp(cx, p[0], inset), p[1] + yDrop, lerp(0.012, p[2], inset)];
    });

  // Ring 0: recessed underside leather lining -> Ring 1: lower skirt lip -> Rings 2..5: bold rounded porcelain dome curving neatly down onto mantle
  const domeRings: Vec3[][] = [
    makeRing(0.06, -0.024, 0.07, 0.72),
    makeRing(0.0, 0.0, 0.0, 1.0),
    makeRing(0.16, 0.004, 0.0, 1.0),
    makeRing(0.46, 0.008, 0.0, 1.0),
    makeRing(0.78, 0.004, 0.0, 1.0),
    makeRing(0.99, -0.004, 0.0, 1.0),
  ];

  loft(mesh, domeRings, (r, i) => {
    if (r === 0) return NW.leatherDark;
    if (r === 1) return NW.leather;
    const worldA = ((i + 0.5) / segs) * TURN;
    const phi = s > 0 ? worldA : TURN - worldA;
    const isFront = Math.cos(phi) > 0.25;
    const isOuter = Math.sin(phi) > 0.1;
    if (r === 2 && isFront) return NW.porcelainShade;
    if (r >= 3 && isOuter) return NW.porcelainLit;
    if (r === 4) return NW.porcelainLit;
    return NW.porcelain;
  }, "last");

  // Brass rivets around the dark leather lower skirt band
  for (const phi of [-0.55, 0.05, 0.68, 1.38, 2.1, 2.8]) {
    const { p, n } = domePoint(s, 0.07, phi, 0.010);
    stud(mesh, p, n, 0.0095, 0.009, NW.brass);
  }

  // Flush curved medial collar leather trim hugging the inner crest cleanly (zero protruding horn tip!)
  const collarPhis = [-0.62, -1.06, -1.55, -2.04, -2.48];
  const collarPts = collarPhis.map((phi, idx) => {
    const t = lerp(0.22, 0.70, Math.sin((idx / (collarPhis.length - 1)) * Math.PI));
    return domePoint(s, t, phi, 0.004).p;
  });
  limbTube(mesh, collarPts, [0.012, 0.018, 0.020, 0.018, 0.012], (_, side) => (side % 2 === 0 ? NW.leatherRidge : NW.leather), 4, 0.62, "none");
  for (const idx of [1, 2, 3]) {
    const phi = collarPhis[idx]!;
    const t = lerp(0.22, 0.70, Math.sin((idx / (collarPhis.length - 1)) * Math.PI));
    const { p, n } = domePoint(s, t, phi, 0.016);
    stud(mesh, p, n, 0.0085, 0.008, NW.brass);
  }

  // Diagonal riveted dark-brown leather harness strap sweeping across front & back dome through JOINTS.lockL/R
  const strapPath: readonly [number, number][] = [
    [0.16, -0.44],
    [0.36, 0.16],
    [0.62, 0.88],
    [0.54, 1.72],
    [0.34, 2.48],
    [0.16, 3.04],
  ];
  const strapPts = strapPath.map(([t, phi]) => domePoint(s, t, phi, 0.009).p);
  limbTube(mesh, strapPts, [0.022, 0.028, 0.030, 0.028, 0.026, 0.020], (_, side) => (side % 2 === 0 ? NW.leather : NW.leatherDark), 4, 0.45, "none");
  for (const [t, phi] of [[0.56, 0.58], [0.60, 1.25], [0.46, 2.08], [0.26, 2.74]] as const) {
    const { p, n } = domePoint(s, t, phi, 0.019);
    stud(mesh, p, n, 0.009, 0.009, NW.brass);
  }

  // Hanging pointed leather strap tongue draping cleanly from under front-medial rim beside inner shoulder
  const tonguePts: Vec3[] = [
    [s * 0.62, 3.24, 0.142],
    [s * 0.59, 3.12, 0.134],
    [s * 0.57, 3.00, 0.115],
    [s * 0.56, 2.91, 0.094],
  ];
  limbTube(mesh, tonguePts, [0.028, 0.024, 0.018, 0.006], NW.leather, 4, 0.38, "last");

  // Branching hairline porcelain glaze cracks etched onto front & top dome
  mesh.wire([
    domePoint(s, 0.80, 0.45, 0.004).p,
    domePoint(s, 0.58, 0.65, 0.004).p,
    domePoint(s, 0.36, 0.95, 0.004).p,
    domePoint(s, 0.22, 0.72, 0.004).p,
  ], 0.0044, NW.boneDark, 3);
  mesh.wire([
    domePoint(s, 0.58, 0.65, 0.004).p,
    domePoint(s, 0.50, 0.22, 0.004).p,
    domePoint(s, 0.30, -0.05, 0.004).p,
  ], 0.0038, NW.boneDark, 3);

  // Sculpted leather & wrought-iron scapular harness bracket mechanically anchoring lower arm sockets into the pauldron underside
  const shU = s > 0 ? JOINTS.shoulderUL : JOINTS.shoulderUR;
  const shL = s > 0 ? JOINTS.shoulderLL : JOINTS.shoulderLR;
  ball(mesh, [shU[0], shU[1] - 0.03, shU[2]], [0.114, 0.104, 0.108], NW.leatherDark, 6);
  // Curved dark-leather axillary saddle & wrought-iron brace struts tying pauldron dome -> lower socket cuff
  limbTube(mesh, [[s * 0.62, 3.29, -0.02], [s * 0.56, 3.19, -0.03], [shL[0], shL[1] + 0.01, shL[2] - 0.02]], [0.108, 0.094, 0.086], NW.leather, 6, 0.88, "none");
  mesh.bar([s * 0.68, 3.31, -0.06], [shL[0] + s * 0.02, shL[1] + 0.03, shL[2] - 0.05], 0.020, NW.iron, 4);
  mesh.bar([s * 0.50, 3.24, -0.10], [shL[0] - s * 0.04, shL[1] + 0.01, shL[2] - 0.04], 0.018, NW.ironLit, 4);
  // Bronze hinge socket collar clasping the lower humeral ball cleanly
  mesh.lathe(shL[0], shL[1] - 0.03, shL[2], [[0.088, 0.0], [0.098, 0.025], [0.098, 0.065], [0.084, 0.085]], NW.bronze, 6);
  ball(mesh, shL, [0.082, 0.082, 0.082], NW.porcelainShade, 5);
}

/**
 * Ornate bronze/brass shutter-lock housing (lit: "plain") framing a bright glowing rectangular
 * amber crystal/keyhole weak-spot plate (lit: "weak") bolted seamlessly flush onto the curved dome at JOINTS.lockL/R.
 */
function buildShutterLock(housing: PaintMesh, crystal: PaintMesh, s: number): void {
  const lockAt = s > 0 ? JOINTS.lockL : JOINTS.lockR;
  // Seat completely flush against the lower-mid front dome curve with matching back-pitch (-0.48 rad -> zero side-view gap!)
  const surf = domePoint(s, 0.35, 0.16, -0.004);
  const pos: Vec3 = [lerp(lockAt[0], surf.p[0], 0.72), lerp(lockAt[1], surf.p[1], 0.72), surf.p[2] - 0.006];
  const at = place(pos, [-0.48, s * 0.22, -s * 0.46]);

  // Deep bronze mounting backplate embedded cleanly into the curved dome & diagonal strap
  obox(housing, at, [-0.094, 0.094], [-0.076, 0.076], [-0.044, 0.006], NW.bronze, "n");

  // Four raised sculpted brass bezel rails forming the ornate lock-buckle frame
  const [bw, bh, rt, z0, z1] = [0.088, 0.072, 0.022, 0.004, 0.034];
  obox(housing, at, [-bw, bw], [bh - rt, bh], [z0, z1], NW.brass, "n");
  obox(housing, at, [-bw, bw], [-bh, -bh + rt], [z0, z1], NW.brass, "n");
  obox(housing, at, [-bw, -bw + rt], [-bh + rt, bh - rt], [z0, z1], NW.brass, "n");
  obox(housing, at, [bw - rt, bw], [-bh + rt, bh - rt], [z0, z1], NW.brass, "n");

  // Buckle latch pin crossing from inner stile over bezel edge
  obox(housing, at, [-bw + 0.006, -bw + 0.042], [-0.010, 0.010], [z1 - 0.004, z1 + 0.014], NW.patina, "n");

  // Four corner brass rivets
  for (const cx of [-0.072, 0.072]) {
    for (const cy of [-0.056, 0.056]) {
      const p = at(cx, cy, z1);
      const n = subV(at(cx, cy, z1 + 0.05), p);
      stud(housing, p, n, 0.009, 0.009, NW.brass);
    }
  }

  // Glowing rectangular amber crystal / keyhole plate (ONLY lit: "weak" surface in arms!)
  const backRing: Vec3[] = [
    at(-0.064, -0.048, 0.006),
    at(0.064, -0.048, 0.006),
    at(0.064, 0.048, 0.006),
    at(-0.064, 0.048, 0.006),
  ];
  const frontRing: Vec3[] = [
    at(-0.051, -0.037, 0.031),
    at(0.051, -0.037, 0.031),
    at(0.051, 0.037, 0.031),
    at(-0.051, 0.037, 0.031),
  ];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    facet(crystal, backRing[i]!, backRing[j]!, frontRing[j]!, NW.amber);
    facet(crystal, backRing[i]!, frontRing[j]!, frontRing[i]!, NW.amber);
  }
  facet(crystal, frontRing[0]!, frontRing[1]!, frontRing[2]!, NW.amberCore);
  facet(crystal, frontRing[0]!, frontRing[2]!, frontRing[3]!, NW.amberCore);
}

/**
 * Builds one anatomically sculpted cracked porcelain bone segment with a smooth hourglass diaphysis waist,
 * smoothly rounded bi-lobed porcelain condyle knuckles at BOTH ends (no sharp trumpet cuts!),
 * flush-clamped dark wood carpentry splints (zero daylight gaps!), two proud buckled leather straps,
 * hairline porcelain cracks, and a pale bone joint socket ball.
 */
function buildSplintedBone(
  mesh: PaintMesh,
  from: Vec3,
  to: Vec3,
  s: number,
  cfg: {
    rProx: number;
    rMid: number;
    rDist: number;
    condyleWide: number;
    socketR: number;
    flat?: number;
    splintW: number;
    splintT: number;
    straps: readonly [number, number];
    proxLobe?: number;
  },
): void {
  const { rProx, rMid, rDist, condyleWide, socketR, flat = 0.88, splintW, splintT, straps, proxLobe = 0.22 } = cfg;
  const d = norm(subV(to, from));
  const u = norm(cross([0, 0, 1], d));
  const v = norm(cross(d, u));
  const atSeg = (k: number, su: number, sv: number): Vec3 => [
    lerp(from[0], to[0], k) + u[0] * su + v[0] * sv,
    lerp(from[1], to[1], k) + u[1] * su + v[1] * sv,
    lerp(from[2], to[2], k) + u[2] * su + v[2] * sv,
  ];

  // 1. Sculpted 6-ring x 8-sided hourglass porcelain bone with smoothly rounded proximal & distal condyle crowns (ends="none" -> 80 tris!)
  const stops: readonly { k: number; rx: number; ry: number; pinch: number; bow: number }[] = [
    { k: 0.005, rx: rProx * 0.72, ry: rProx * flat * 0.76, pinch: proxLobe * 0.4, bow: 0.0 },
    { k: 0.085, rx: rProx * 1.15, ry: rProx * flat * 1.06, pinch: proxLobe, bow: 0.004 },
    { k: 0.34, rx: rMid * 0.89, ry: rMid * flat * 0.92, pinch: 0.0, bow: 0.013 },
    { k: 0.68, rx: rMid * 0.91, ry: rMid * flat * 0.94, pinch: 0.04, bow: 0.010 },
    { k: 0.91, rx: condyleWide * 0.53, ry: rDist * 1.15, pinch: 0.34, bow: -0.002 },
    { k: 0.992, rx: condyleWide * 0.33, ry: rDist * 0.82, pinch: 0.14, bow: -0.003 },
  ];
  const boneRings: Vec3[][] = stops.map(({ k, rx, ry, pinch, bow }) =>
    Array.from({ length: 6 }, (_, i): Vec3 => {
      const a = (i / 6) * TURN;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const lobe = 1 - pinch * (1 - ca * ca) ** 2 + pinch * 0.24 * ca * ca;
      return atSeg(k, ca * rx + s * bow, sa * ry * lobe);
    }),
  );
  loft(mesh, boneRings, (r, i) => {
    if (r === 0 || r === 4) {
      if (i === 4 || i === 5) return NW.porcelainShade;
      return NW.porcelainLit;
    }
    if (i === 1 || i === 2) return NW.porcelainLit;
    if (i === 4 || i === 5) return NW.porcelainShade;
    return NW.porcelain;
  }, "none");

  // Distal pale-bone articulated socket ball nestled cleanly between the rounded twin condyle crowns
  ball(mesh, to, [socketR, socketR, socketR], NW.bone, 5);

  // 2. Twin dark-wood carpentry splint battens seated 100% FLUSH into the bone flanks (ZERO daylight sliver!)
  for (const flank of SIDES) {
    const offU = flank * (rMid * 0.78 + splintT * 0.40);
    const p0 = atSeg(0.17, offU, 0);
    const p1 = atSeg(0.79, offU, 0);
    const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const ht = splintT * 0.5;
    const hw = splintW * 0.5;
    const mid = mix(p0, p1, 0.5);
    const batten: Place = (lx, ly, lz) => [
      mid[0] + u[0] * lx + v[0] * ly + d[0] * lz,
      mid[1] + u[1] * lx + v[1] * ly + d[1] * lz,
      mid[2] + u[2] * lx + v[2] * ly + d[2] * lz,
    ];
    const skipInner = flank > 0 ? "w" : "e";
    obox(mesh, batten, [-ht, ht], [-hw, hw], [-segLen * 0.5, segLen * 0.5], flank * s > 0 ? NW.wood : NW.woodDark, skipInner);
  }

  // 3. Two snug dark-brown leather cinch straps tightly binding wood splints & porcelain shaft + brass buckle studs
  for (const k of straps) {
    const strapHalf = 0.036;
    const rx = rMid * 0.96 + splintT * 0.98;
    const ry = rMid * flat * 1.12 + 0.012;
    const bandRings = [k - strapHalf, k + strapHalf].map((kk) =>
      Array.from({ length: 6 }, (_, i): Vec3 => {
        const a = (i / 6) * TURN;
        return atSeg(kk, Math.cos(a) * rx, Math.sin(a) * ry);
      }),
    );
    loft(mesh, bandRings, (_, i) => (i === 1 || i === 2 ? NW.leatherRidge : NW.leatherDark), "both");
    stud(mesh, atSeg(k, s * rMid * 0.28, ry + 0.002), v, 0.0125, 0.011, NW.brass);
  }
}

/**
 * Expressive 5-finger skeletal hand built directly in an anatomical wrist frame:
 * sculpted 3D carpal/metacarpal palm, 4 dorsal metacarpal bone ridges, and 5 articulated bony digits
 * with pronounced knuckle nodes and organic staggered curl.
 */
function buildSkeletalHand(
  mesh: PaintMesh,
  wrist: Vec3,
  downDir: Vec3,
  palmHint: Vec3,
  s: number,
  cfg: { palm: number; width: number; long: number; r: number; spread: number; curl: number; thumbCurl: number; thumbSpread: number; thick?: number },
): void {
  const { palm, width, long, r, spread, curl, thumbCurl, thumbSpread, thick = 1.45 } = cfg;
  const dn = norm(downDir);
  const yUp: Vec3 = [-dn[0], -dn[1], -dn[2]];
  const xM = norm(cross(yUp, palmHint));
  const zPalm = norm(cross(xM, yUp));
  const medialSign = xM[0] * s >= 0 ? -1 : 1;
  const at: Place = (lx, ly, lz) => [
    wrist[0] + xM[0] * lx + yUp[0] * ly + zPalm[0] * lz,
    wrist[1] + xM[1] * lx + yUp[1] * ly + zPalm[1] * lz,
    wrist[2] + xM[2] * lx + yUp[2] * ly + zPalm[2] * lz,
  ];

  // 1. Sculpted 3D carpal wrist + cupped metacarpal palm (thickened cleanly so side view reads solid!)
  const palmStops: readonly [number, number, number, number][] = [
    [-palm, width * 0.56, r * (thick * 0.92), 0.011],
    [-palm * 0.48, width * 0.50, r * (thick * 1.12), 0.006],
    [0.016, width * 0.34, r * (thick * 1.05), 0.0],
  ];
  const palmRings: Vec3[][] = palmStops.map(([y, hw, hd, cup]) =>
    Array.from({ length: 6 }, (_, i): Vec3 => {
      const a = (i / 6) * TURN;
      const sx = Math.sin(a) * hw;
      const sz = Math.cos(a) * hd + cup * (1 - Math.abs(Math.sin(a)));
      return at(sx, y, sz);
    }),
  );
  loft(mesh, palmRings, (ringIdx, side) => (ringIdx === 1 ? NW.bone : side === 3 ? NW.porcelainShade : NW.porcelain), "both");

  // 2. Four dorsal metacarpal bone ridges + articulated 3-phalange fingers with bony knuckle swell & staggered organic curl
  const fingerRatios = [0.89, 1.0, 0.94, 0.75] as const;
  const curlBias = [0.86, 0.98, 1.08, 1.18] as const;
  for (let i = 0; i < 4; i++) {
    const uIdx = medialSign * (1.5 - i);
    const xBase = uIdx * width * 0.14;
    const xKnuckle = uIdx * width * 0.31;
    const yKnuckle = -palm * (0.94 + 0.06 * Math.sin(((i + 0.5) / 4) * Math.PI));
    mesh.bar(at(xBase, -palm * 0.10, -r * thick * 0.78), at(xKnuckle, yKnuckle, -r * 0.42), r * 0.68, NW.porcelainLit, 3);

    const lean = uIdx * spread;
    const fLen = long * fingerRatios[i]!;
    const fCurl = curl * curlBias[i]!;
    let [fx, fy, fz] = [xKnuckle, yKnuckle, 0];
    const pts: Vec3[] = [at(fx, fy, fz)];
    const segFracs = [0.43, 0.33, 0.24] as const;
    for (let j = 0; j < 3; j++) {
      const l = fLen * segFracs[j]!;
      const c = fCurl * (0.42 + j * 0.88);
      fx += Math.sin(lean) * l * Math.cos(c);
      fy -= Math.cos(lean) * l * Math.cos(c);
      fz += Math.sin(c) * l;
      pts.push(at(fx, fy, fz));
    }
    // Knuckle-swollen bony phalange profile: pronounced metacarpal knuckle -> interphalangeal ridge -> tapered claw tip
    limbTube(mesh, pts, [r * 1.28, r * 1.06, r * 0.88, r * 0.42], (seg) => (seg === 0 ? NW.porcelainLit : seg === 1 ? NW.porcelain : NW.bone), 4, 1, "last");
  }

  // 3. Opposable skeletal thumb
  let [tx, ty, tz] = [medialSign * width * 0.44, -palm * 0.34, r * 0.72];
  const tPts: Vec3[] = [at(tx, ty, tz)];
  const tLen = long * 0.72;
  const tLean = medialSign * thumbSpread;
  for (let j = 0; j < 3; j++) {
    const l = tLen * [0.44, 0.32, 0.24][j]!;
    const c = thumbCurl * (0.38 + j * 0.75);
    tx += Math.sin(tLean) * l * Math.cos(c);
    ty -= Math.cos(tLean) * l * Math.cos(c);
    tz += Math.sin(c) * l;
    tPts.push(at(tx, ty, tz));
  }
  limbTube(mesh, tPts, [r * 1.30, r * 1.08, r * 0.88, r * 0.46], (seg) => (seg === 0 ? NW.porcelainLit : NW.porcelain), 4, 1, "last");
}

export function buildArms(list: Part[]): void {
  for (const s of SIDES) {
    const tag = s > 0 ? "L" : "R";

    // 1. Grand Domed Porcelain Pauldron + Upper Outer Arm (armUL / armUR)
    const upperU = addMesh(list, `armU${tag}`);
    buildPauldron(upperU, s);
    buildSplintedBone(upperU, s > 0 ? JOINTS.shoulderUL : JOINTS.shoulderUR, s > 0 ? JOINTS.elbowUL : JOINTS.elbowUR, s, {
      rProx: 0.080,
      rMid: 0.060,
      rDist: 0.082,
      condyleWide: 0.192,
      socketR: 0.068,
      flat: 0.90,
      splintW: 0.038,
      splintT: 0.024,
      straps: [0.27, 0.70],
      proxLobe: 0.10,
    });

    // 2. Glowing Amber Brass Shutter-Lock (piece-lockL / piece-lockR)
    const lockHousing = addMesh(list, `piece-lock${tag}`, "plain");
    const lockCrystal = addMesh(list, `piece-lock${tag}`, "weak");
    buildShutterLock(lockHousing, lockCrystal, s);

    // 3. Upper Outer Forearm (foreUL / foreUR)
    const foreU = addMesh(list, `foreU${tag}`);
    buildSplintedBone(foreU, s > 0 ? JOINTS.elbowUL : JOINTS.elbowUR, s > 0 ? JOINTS.wristUL : JOINTS.wristUR, s, {
      rProx: 0.076,
      rMid: 0.050,
      rDist: 0.062,
      condyleWide: 0.144,
      socketR: 0.055,
      flat: 0.84,
      splintW: 0.032,
      splintT: 0.022,
      straps: [0.26, 0.74],
      proxLobe: 0.24,
    });

    // 4. Upper Outer Spread Commanding Hand (handUL / handUR) reaching outward to ~[±2.28, 1.88, 0.18]
    const handU = addMesh(list, `handU${tag}`);
    const wristU = s > 0 ? JOINTS.wristUL : JOINTS.wristUR;
    buildSkeletalHand(handU, wristU, [s * 0.24, -0.24, 0.04], [-s * 0.14, 0.12, 0.98], s, {
      palm: 0.128,
      width: 0.142,
      long: 0.218,
      r: 0.0155,
      spread: 0.20,
      curl: 0.28,
      thumbCurl: 0.34,
      thumbSpread: 0.62,
      thick: 1.50,
    });

    // 5. Lower Inner Upper Arm (armLL / armLR)
    const upperL = addMesh(list, `armL${tag}`);
    buildSplintedBone(upperL, s > 0 ? JOINTS.shoulderLL : JOINTS.shoulderLR, s > 0 ? JOINTS.elbowLL : JOINTS.elbowLR, s, {
      rProx: 0.064,
      rMid: 0.047,
      rDist: 0.068,
      condyleWide: 0.160,
      socketR: 0.058,
      flat: 0.90,
      splintW: 0.030,
      splintT: 0.020,
      straps: [0.26, 0.70],
      proxLobe: 0.10,
    });

    // 6. Lower Inner Forearm (foreLL / foreLR)
    const foreL = addMesh(list, `foreL${tag}`);
    buildSplintedBone(foreL, s > 0 ? JOINTS.elbowLL : JOINTS.elbowLR, s > 0 ? JOINTS.wristLL : JOINTS.wristLR, s, {
      rProx: 0.062,
      rMid: 0.041,
      rDist: 0.052,
      condyleWide: 0.122,
      socketR: 0.046,
      flat: 0.84,
      splintW: 0.026,
      splintT: 0.018,
      straps: [0.27, 0.74],
      proxLobe: 0.22,
    });

    // 7. Lower Inner Grasping Hand (handLL / handLR) curled around JOINTS.handLL/LR [±1.30, 1.44, 0.25]
    const handL = addMesh(list, `handL${tag}`);
    const wristL = s > 0 ? JOINTS.wristLL : JOINTS.wristLR;
    buildSkeletalHand(handL, wristL, [s * 0.06, -0.20, 0.03], [-s * 0.42, 0.06, 0.90], s, {
      palm: 0.120,
      width: 0.126,
      long: 0.200,
      r: 0.0138,
      spread: 0.14,
      curl: 0.92,
      thumbCurl: 1.05,
      thumbSpread: 0.56,
      thick: 1.65,
    });
  }
}
