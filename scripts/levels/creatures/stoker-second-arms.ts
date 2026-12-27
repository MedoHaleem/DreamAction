import { blend, cross, FINE_STROKES, norm, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Part } from "../../arena/creatures/rig";
import { type Coat, hull, mid, minus, moved, plate, plus, rings, rod, tube } from "./stoker-forge";
import { addMesh, JOINTS, UNCOUPLED } from "./stoker-second-kit";

/**
 * Modular arms for Form 2 of The Stoker ("The Uncoupled Engine"):
 * Beveled pentagonal riveted black-iron pauldrons hugging the upper ribs (y = 2.72..3.21, x = ±0.56..±1.03,
 * clear of collar governor orbs at [±0.46, 3.33, 0.22]), asymmetric dual gunmetal-steel hydraulic piston rods
 * with rear copper steam lines, slim coaxial dark-bronze flywheel elbows (r ~ 0.072 m, width 0.18 m),
 * nearly horizontal left forearm gauntlet gripping the upright halberd at [+1.43, 2.12, 0.16], and shorter,
 * broader chunky right box gauntlet gripping the hanging flail shackle at [-1.02, 1.48, 0.06].
 * All geometry is strictly `lit: "plain"` (zero glow).
 */

export const ARMS_BONES: readonly Bone[] = [
  { name: "u_shoulderL", parent: "u_chest", at: JOINTS.shoulderL },
  { name: "u_elbowL", parent: "u_shoulderL", at: JOINTS.elbowL },
  { name: "u_wristL", parent: "u_elbowL", at: JOINTS.wristL },
  { name: "u_handL", parent: "u_wristL", at: JOINTS.handL },
  { name: "u_shoulderR", parent: "u_chest", at: JOINTS.shoulderR },
  { name: "u_elbowR", parent: "u_shoulderR", at: JOINTS.elbowR },
  { name: "u_wristR", parent: "u_elbowR", at: JOINTS.wristR },
  { name: "u_handR", parent: "u_wristR", at: JOINTS.handR },
];

// ---------- Shared Material Coats (anchored strictly to muted UNCOUPLED palette, zero glow) ----------

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const facetHash = ([x, y, z]: Vec3, seed: number): number => {
  const v = Math.sin(Math.round(x * 43) * 12.9898 + Math.round(y * 43) * 78.233 + Math.round(z * 43) * 37.719 + seed * 5.3) * 43758.5453;
  return v - Math.floor(v);
};

function metalCoat(
  dark: Rgb,
  base: Rgb,
  lit: Rgb,
  id: number,
  opts: { lift?: number; rust?: number; seed?: number } = {},
): Coat {
  const { lift = 0, rust = 0, seed = 1 } = opts;
  return (at, facing) => {
    const t = Math.min(1, Math.max(0, 0.44 + lift + facing[1] * 0.28 + facing[2] * 0.14 + (facetHash(at, seed) - 0.5) * 0.07));
    let color = t < 0.5 ? blend(dark, base, t * 2) : blend(base, lit, (t - 0.5) * 2);
    if (rust > 0) {
      const h = facetHash(at, seed + 17);
      const rMix = h > 0.35 ? Math.min(0.55, rust * (0.45 + 0.8 * h)) : rust * 0.16;
      color = blend(color, blend(UNCOUPLED.rust.color, UNCOUPLED.rustLit.color, t * 0.55), rMix);
    }
    return { color, id, skin: Skin.plaster, map: FINE_STROKES };
  };
}

const ironArmor = (id: number, rust = 0.08, lift = 0.02): Coat =>
  metalCoat(UNCOUPLED.ironDark.color, UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, id, { rust, lift, seed: id });

const ironRim = (id: number, rust = 0.24): Coat =>
  metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.steel.color, id, { rust, lift: 0.06, seed: id + 3 });

const ironDarkCoat = (id: number): Coat =>
  metalCoat(UNCOUPLED.soot.color, UNCOUPLED.ironDark.color, UNCOUPLED.iron.color, id, { rust: 0.04, seed: id + 7 });

const steelCoat = (id: number): Coat =>
  metalCoat(UNCOUPLED.ironLit.color, UNCOUPLED.steel.color, UNCOUPLED.steelLit.color, id, { lift: 0.08, seed: id + 11 });

const bronzeCoat = (id: number, lift = -0.04): Coat =>
  metalCoat(UNCOUPLED.brassDark.color, UNCOUPLED.brass.color, UNCOUPLED.brassLit.color, id, { lift, seed: id + 19 });

const copperCoat = (id: number): Coat =>
  metalCoat(UNCOUPLED.copperDark.color, UNCOUPLED.copper.color, UNCOUPLED.copperLit.color, id, { lift: 0.02, seed: id + 23 });

// ---------- Geometry Helpers ----------

interface Frame {
  o: Vec3;
  u: Vec3;
  axis: Vec3;
  v: Vec3;
}

function makeFrame(o: Vec3, axisDir: Vec3, hint: Vec3): Frame {
  const axis = norm(axisDir);
  const proj = plus(hint, axis, -dot(hint, axis));
  const v = norm(Math.hypot(...proj) > 1e-5 ? proj : Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
  const u = norm(cross(axis, v));
  return { o, u, axis, v };
}

const atFrame = (f: Frame, x: number, y: number, z: number): Vec3 => [
  f.o[0] + f.u[0] * x + f.axis[0] * y + f.v[0] * z,
  f.o[1] + f.u[1] * x + f.axis[1] * y + f.v[1] * z,
  f.o[2] + f.u[2] * x + f.axis[2] * y + f.v[2] * z,
];

/** Low-tri 4-sided raised forged rivet stud (4 tris), inset slightly into surface so it never floats. */
function stud(mesh: PaintMesh, at: Vec3, outDir: Vec3, r = 0.013, h = 0.010, coat: Coat = steelCoat(91)): void {
  const n = norm(outDir);
  const hint: Vec3 = Math.abs(n[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
  const u = norm(cross(hint, n));
  const v = norm(cross(n, u));
  const base = plus(at, n, -0.004);
  const tip = plus(at, n, h);
  const corners: readonly Vec3[] = [
    plus(base, u, r),
    plus(base, v, r),
    plus(base, u, -r),
    plus(base, v, -r),
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i]!;
    const b = corners[(i + 1) % 4]!;
    const fn = norm(cross(minus(b, a), minus(tip, a)));
    facet(mesh, a, b, tip, coat(mid(mid(a, b), tip, 0.4), fn));
  }
}

/** Places a rivet strictly flush on the exact center of a quad facet (zero floating). */
function studOnQuad(
  mesh: PaintMesh,
  a: Vec3,
  b: Vec3,
  c: Vec3,
  d: Vec3,
  interior: Vec3,
  r = 0.013,
  h = 0.009,
  coat: Coat = steelCoat(91),
): void {
  const center: Vec3 = [
    (a[0] + b[0] + c[0] + d[0]) * 0.25,
    (a[1] + b[1] + c[1] + d[1]) * 0.25,
    (a[2] + b[2] + c[2] + d[2]) * 0.25,
  ];
  let n = norm(cross(minus(c, a), minus(d, b)));
  if (dot(n, minus(center, interior)) < 0) n = scale(n, -1);
  stud(mesh, center, n, r, h, coat);
}

/** Faceted polyhedral ball (6 sides × 3 bands = 48 tris) for inner shoulder socket. */
function socketBall(mesh: PaintMesh, center: Vec3, rx: number, ry: number, rz: number, coat: Coat, sides = 6): void {
  const levels: readonly [number, number][] = [[-0.95, 0.36], [-0.46, 0.94], [0.46, 0.94], [0.95, 0.36]];
  const list = levels.map(([ly, lr]) =>
    Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * Math.PI * 2;
      return [center[0] + Math.sin(a) * rx * lr, center[1] + ly * ry, center[2] + Math.cos(a) * rz * lr];
    }),
  );
  hull(mesh, list, coat, "both");
}

/** Compact multi-segment curved pipe/hose along a 3D polyline. */
function curvedPipe(mesh: PaintMesh, pts: readonly Vec3[], r: number, coat: Coat, sides = 5): void {
  if (pts.length < 2) return;
  let prevV: Vec3 | null = null;
  const ringList: Vec3[][] = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const d = norm(minus(b, a));
    const hint: Vec3 = prevV ?? (Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
    const v = norm(plus(hint, d, -dot(hint, d)));
    const u = norm(cross(d, v));
    prevV = v;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const ang = (s / sides) * Math.PI * 2;
      return plus(plus(p, u, Math.sin(ang) * r), v, Math.cos(ang) * r);
    });
  });
  hull(mesh, ringList, coat, "none");
}

/** Articulated bent iron finger (3 segments, 4-sided bar, 26 tris) with guaranteed outward winding. */
function addArmoredFinger(
  mesh: PaintMesh,
  joints: readonly Vec3[],
  widths: readonly [number, number][],
  widthDir: Vec3,
  coat: Coat,
): void {
  const u = norm(widthDir);
  const ringList: Vec3[][] = joints.map((p, i) => {
    const a = joints[Math.max(0, i - 1)]!;
    const b = joints[Math.min(joints.length - 1, i + 1)]!;
    const seg = norm(minus(b, a));
    const v = norm(cross(u, seg));
    const [hw, ht] = widths[i]!;
    return [
      plus(plus(p, u, hw), v, ht),
      plus(plus(p, u, hw), v, -ht),
      plus(plus(p, u, -hw), v, -ht),
      plus(plus(p, u, -hw), v, ht),
    ];
  });
  const cMid = mid(joints[0]!, joints[1]!);
  const q0 = ringList[0]![0]!;
  const q1 = ringList[0]![1]!;
  const q3 = ringList[1]![0]!;
  const nTest = cross(minus(q1, q0), minus(q3, q0));
  const outVec = minus(mid(q0, q1), cMid);
  const ordered = dot(nTest, outVec) >= 0 ? ringList : ringList.map((r) => [...r].reverse());
  hull(mesh, ordered, coat, "last");
}

// ---------- Beveled Pentagonal Left Pauldron Hugging Upper Ribs (mirrored cleanly to Right) ----------

function buildLeftPauldron(): PaintMesh {
  const m = new PaintMesh();
  const cArmor = ironArmor(11, 0.10, 0.03);
  const cBevel = ironRim(12, 0.24);
  const cSkirt = ironArmor(13, 0.16, -0.02);
  const cDark = ironDarkCoat(14);
  const cStud = steelCoat(19);

  // 1. Inner shoulder joint sphere seated flush inside inner socket wall (x = +0.58..+0.76, mates cleanly to torso)
  socketBall(m, [0.67, 2.95, 0.00], 0.090, 0.092, 0.092, cDark, 6);

  // 2. Bold beveled PENTAGONAL iron pauldron hugging the upper ribs (matching whole-body front.jpg & back.jpg):
  //    Spans x = +0.56..+1.03, y = 2.72..3.21 (extended ~9 cm lower & inward over the shoulder block),
  //    z = -0.22..+0.22 with sculpted front-to-back cupola arch. Top-inner peak at [0.61, 3.21, 0] /
  //    front bevel [0.62, 3.17, 0.155] leaves >20 cm clearance from JOINTS.govL = [0.46, 3.33, 0.22].
  const interior: Vec3 = [0.76, 2.94, 0.00];

  const makePentRing = (z: number, inset: number, xShift = 0, yShift = 0): Vec3[] => {
    const base: readonly [number, number][] = [
      [0.61, 3.21], // P0: top-inner peak (strictly y <= 3.21, clear of govL)
      [0.56, 2.92], // P4: inner-medial rib edge (strictly x >= 0.56)
      [0.64, 2.74], // P3: inner-bottom rib-hugging corner
      [1.03, 2.72], // P2: outer-bottom armored corner
      [0.92, 3.06], // P1: top-outer beveled shoulder knee
    ];
    const cx = 0.77;
    const cy = 2.92;
    return base.map(([px, py]): Vec3 => {
      const dx = px - cx;
      const dy = py - cy;
      const k = 1 - inset;
      return [cx + dx * k + xShift, cy + dy * k + yShift, z];
    });
  };

  const rBackFace = makePentRing(-0.215, 0.18, 0.01, -0.032);
  const rBackBevel = makePentRing(-0.155, 0.05, 0.0, -0.014);
  const rMidCrown = makePentRing(0.00, 0.00, 0.015, 0.008);
  const rFrontBevel = makePentRing(0.155, 0.05, 0.0, -0.014);
  const rFrontFace = makePentRing(0.215, 0.18, 0.01, -0.032);

  const emitBand = (a: readonly Vec3[], b: readonly Vec3[], coat: Coat): void => {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const q = [a[i]!, a[j]!, b[j]!, b[i]!] as const;
      const midPt = mid(mid(q[0], q[2]), mid(q[1], q[3]));
      const n = cross(minus(q[1], q[0]), minus(q[3], q[0]));
      plate(m, dot(n, minus(midPt, interior)) >= 0 ? q : [q[0], q[3], q[2], q[1]], coat);
    }
  };

  emitBand(rBackFace, rBackBevel, cBevel);
  emitBand(rBackBevel, rMidCrown, cArmor);
  emitBand(rMidCrown, rFrontBevel, cArmor);
  emitBand(rFrontBevel, rFrontFace, cBevel);

  // Faceted beveled pentagonal front & back armor shield faces converging on a crisp raised center crest
  const capFace = (ring: readonly Vec3[], peak: Vec3, coat: Coat): void => {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % ring.length]!;
      const triMid: Vec3 = [(a[0] + b[0] + peak[0]) / 3, (a[1] + b[1] + peak[1]) / 3, (a[2] + b[2] + peak[2]) / 3];
      const n = cross(minus(b, a), minus(peak, a));
      const pts: readonly Vec3[] = dot(n, minus(triMid, interior)) >= 0 ? [a, b, peak] : [b, a, peak];
      plate(m, pts, coat);
    }
  };
  capFace(rFrontFace, [0.78, 2.91, 0.236], cArmor);
  capFace(rBackFace, [0.78, 2.91, -0.236], cArmor);

  // Heavy lower dark-iron armor skirt flange rim hugging bottom of pentagon where upper pistons emerge
  tube(
    m,
    [0.64, 2.73, 0.00],
    [1.01, 2.71, 0.00],
    [
      { k: 0.0, w: 0.135, d: 0.032 },
      { k: 0.5, w: 0.155, d: 0.036 },
      { k: 1.0, w: 0.138, d: 0.032 },
    ],
    cSkirt,
    { sides: 4, hint: [0, 1, 0], cut: 0.012, ends: "both" },
  );

  // Flush steel rivets strictly centered on the beveled pentagonal perimeter border (front, back, and outer crown)
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    studOnQuad(m, rFrontBevel[i]!, rFrontBevel[j]!, rFrontFace[j]!, rFrontFace[i]!, interior, 0.012, 0.009, cStud);
    studOnQuad(m, rBackFace[i]!, rBackFace[j]!, rBackBevel[j]!, rBackBevel[i]!, interior, 0.012, 0.009, cStud);
  }
  studOnQuad(m, rMidCrown[3]!, rMidCrown[4]!, rFrontBevel[4]!, rFrontBevel[3]!, interior, 0.013, 0.009, cStud);
  studOnQuad(m, rBackBevel[3]!, rBackBevel[4]!, rMidCrown[4]!, rMidCrown[3]!, interior, 0.013, 0.009, cStud);
  studOnQuad(m, rMidCrown[4]!, rMidCrown[0]!, rFrontBevel[0]!, rFrontBevel[4]!, interior, 0.013, 0.009, cStud);
  studOnQuad(m, rBackBevel[4]!, rBackBevel[0]!, rMidCrown[0]!, rMidCrown[4]!, interior, 0.013, 0.009, cStud);

  return m;
}

// ---------- Upper Arm Twin Hydraulic Pistons + Rear Copper Steam Line (exact per-side JOINTS alignment) ----------

function buildUpperArmPistons(m: PaintMesh, shoulder: Vec3, elbow: Vec3, sideSign: 1 | -1, idBase: number): void {
  const cDark = ironDarkCoat(idBase);
  const cSteel = steelCoat(idBase + 1);
  const cSleeve = ironArmor(idBase + 2, 0.06, 0.14);
  const cCopper = copperCoat(idBase + 3);
  const cBronze = bronzeCoat(idBase + 4, 0.0);

  // Anchor top of piston manifold solidly inside the deeper pentagonal pauldron underside and run dead-center into `elbow`
  const pTop: Vec3 = [shoulder[0] + sideSign * 0.055, shoulder[1] - 0.20, shoulder[2]];
  const pBot: Vec3 = elbow;
  const armDir = norm(minus(pBot, pTop));
  const rawLat = norm(cross([0, 0, 1], armDir));
  const outLat: Vec3 = rawLat[0] * sideSign >= 0 ? rawLat : scale(rawLat, -1);
  const fwdTmp = norm(cross(armDir, outLat));
  const zOut: Vec3 = fwdTmp[2] >= 0 ? fwdTmp : scale(fwdTmp, -1);

  // Upper dark-iron cylinder manifold block tucked solidly under the lower pauldron rim
  tube(
    m,
    plus(pTop, armDir, -0.08),
    plus(pTop, armDir, 0.08),
    [
      { k: 0, w: 0.104, d: 0.072 },
      { k: 1, w: 0.092, d: 0.062 },
    ],
    cDark,
    { sides: 4, hint: zOut, ends: "last" },
  );

  // Twin parallel gunmetal-steel hydraulic cylinders (sep = 0.108 m center-to-center, rod r = 0.030 m -> clean air gap)
  const sep = 0.054;
  for (const s of [-1, 1] as const) {
    const off = scale(outLat, s * sep);
    const a = plus(pTop, off);
    const b = plus(pBot, off);
    const sleeveEnd = mid(a, b, 0.44);
    const rodEnd = mid(a, b, 0.94);

    // Upper gunmetal cylinder barrel + stepped lower sealing gland collar (8-sided smooth)
    tube(
      m,
      plus(a, armDir, 0.02),
      sleeveEnd,
      [
        { k: 0.00, w: 0.042 },
        { k: 0.84, w: 0.046 },
        { k: 1.00, w: 0.038 },
      ],
      cSleeve,
      { sides: 8, hint: zOut, ends: "last" },
    );

    // Machined gunmetal-steel hydraulic piston rod (r = 0.030 m, 8-sided smooth)
    tube(
      m,
      plus(sleeveEnd, armDir, -0.015),
      rodEnd,
      [
        { k: 0, w: 0.030 },
        { k: 1, w: 0.030 },
      ],
      cSteel,
      { sides: 8, hint: zOut, ends: "none" },
    );

    // Tight dark-iron clevis collar seating cleanly into the slimmed r = 0.072 m dark-bronze elbow drum
    tube(
      m,
      plus(rodEnd, armDir, -0.042),
      plus(b, armDir, -0.010),
      [
        { k: 0, w: 0.035 },
        { k: 1, w: 0.037 },
      ],
      cDark,
      { sides: 6, hint: zOut, ends: "first" },
    );
  }

  // Cross-yoke tie-bar bridging both hydraulic cylinder sleeves with front/back dark-bronze cross-bolts
  const yokeCenter = mid(pTop, pBot, 0.40);
  tube(
    m,
    plus(yokeCenter, outLat, -0.100),
    plus(yokeCenter, outLat, 0.100),
    [
      { k: 0, w: 0.022, d: 0.036 },
      { k: 1, w: 0.022, d: 0.036 },
    ],
    cDark,
    { sides: 4, hint: zOut, ends: "both" },
  );
  stud(m, plus(yokeCenter, zOut, 0.036), zOut, 0.013, 0.010, cBronze);
  stud(m, plus(yokeCenter, zOut, -0.036), scale(zOut, -1), 0.013, 0.010, cBronze);

  // Single curved rear-outer copper steam line exiting cleanly from under the pauldron skirt into elbow top (flat rear pauldron face stays 100% unbroken)
  const rearPipe: Vec3[] = [
    [sideSign * 0.80, 2.78, -0.055],
    plus(plus(mid(pTop, pBot, 0.30), outLat, 0.098), zOut, -0.064),
    plus(plus(mid(pTop, pBot, 0.66), outLat, 0.086), zOut, -0.046),
    plus(plus(mid(pTop, pBot, 0.92), outLat, 0.048), zOut, -0.020),
  ];
  curvedPipe(m, rearPipe, 0.015, cCopper, 5);
}

// ---------- Slim Coaxial Dark-Bronze Flywheel Elbow (r ~ 0.072 m, width 0.18 m) + Rear Hinged Strap ----------

function buildBronzeElbow(
  m: PaintMesh,
  center: Vec3,
  axleDir: Vec3,
  strapDir: Vec3,
  idBase: number,
  studBothEnds: boolean,
): void {
  const axle = norm(axleDir);
  const strap = norm(plus(strapDir, axle, -dot(strapDir, axle)));
  const cBronze = bronzeCoat(idBase, -0.04);
  const cBronzeDark = bronzeCoat(idBase + 1, -0.18);
  const cBronzeLit = bronzeCoat(idBase + 2, 0.04);
  const cStud = bronzeCoat(idBase + 3, 0.08);

  const halfW = 0.090; // exact slim width 0.18 m
  const a = plus(center, axle, -halfW);
  const b = plus(center, axle, halfW);

  // Slim stepped dark-bronze flywheel drum (barrel r = 0.068 m, outer flywheel flanges r = 0.076 m, avg ~ 0.072 m)
  tube(
    m,
    a,
    b,
    [
      { k: 0.00, w: 0.074 },
      { k: 0.18, w: 0.076 },
      { k: 0.24, w: 0.068 },
      { k: 0.76, w: 0.068 },
      { k: 0.82, w: 0.076 },
      { k: 1.00, w: 0.074 },
    ],
    cBronze,
    { sides: 8, hint: strap, ends: "both" },
  );

  // Raised hexagonal dark-bronze end-cap bolt bosses & flywheel face studs
  for (const endSign of [-1, 1] as const) {
    const face = plus(center, axle, endSign * halfW);
    const out = scale(axle, endSign);
    tube(
      m,
      plus(face, out, -0.002),
      plus(face, out, 0.020),
      [
        { k: 0.0, w: 0.040 },
        { k: 1.0, w: 0.032 },
      ],
      cBronzeLit,
      { sides: 6, hint: strap, ends: "last" },
    );
    if (studBothEnds || endSign === -1) {
      const sideU = norm(cross(out, strap));
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const p = plus(plus(face, sideU, Math.cos(ang) * 0.056), strap, Math.sin(ang) * 0.056);
        stud(m, p, out, 0.0085, 0.007, cStud);
      }
    }
  }

  // Compact hinged dark-bronze knuckle strap wrapping across rear/exterior of elbow drum
  const strapTang = norm(cross(axle, strap));
  const strapCenter = plus(center, strap, 0.071);
  for (const s of [-1, 1] as const) {
    const p0 = plus(strapCenter, strapTang, s * 0.008);
    const p1 = plus(plus(strapCenter, strapTang, s * 0.050), strap, -0.012);
    tube(
      m,
      p0,
      p1,
      [
        { k: 0, w: 0.040, d: 0.011 },
        { k: 1, w: 0.036, d: 0.010 },
      ],
      cBronzeDark,
      { sides: 4, hint: strap, ends: "last" },
    );
  }
  rod(
    m,
    plus(plus(strapCenter, strap, 0.004), axle, -0.048),
    plus(plus(strapCenter, strap, 0.004), axle, 0.048),
    0.013,
    cBronzeLit,
    6,
  );
}

// ---------- Tapered Riveted Octagonal-Box Forearm Gauntlet ----------

function buildForearmGauntlet(
  m: PaintMesh,
  elbow: Vec3,
  wrist: Vec3,
  hintDir: Vec3,
  tStart: number,
  tEnd: number,
  topSize: [number, number],
  botSize: [number, number],
  idBase: number,
): void {
  const cArmor = ironArmor(idBase, 0.12, 0.02);
  const cRim = ironRim(idBase + 1, 0.26);
  const cDark = ironDarkCoat(idBase + 2);
  const cStud = steelCoat(idBase + 3);

  const aNeck = mid(elbow, wrist, 0.01);
  const aTop = mid(elbow, wrist, tStart);
  const aBot = mid(elbow, wrist, tEnd);
  const axis = norm(minus(wrist, elbow));

  // Snug beveled dark-iron elbow socket collar bridging cleanly into the r = 0.072 m bronze drum
  tube(
    m,
    aNeck,
    plus(aTop, axis, 0.02),
    [
      { k: 0, w: 0.060, d: 0.056 },
      { k: 1, w: 0.072, d: 0.068 },
    ],
    cDark,
    { sides: 8, hint: hintDir, ends: "none" },
  );

  // Flared riveted top elbow cuff rim
  const [tw, td] = topSize;
  const [bw, bd] = botSize;
  const topLipEnd = mid(aTop, aBot, 0.15);
  const botLipStart = mid(aTop, aBot, 0.85);

  tube(
    m,
    aTop,
    topLipEnd,
    [
      { k: 0.0, w: tw + 0.012, d: td + 0.011 },
      { k: 0.85, w: tw + 0.012, d: td + 0.011 },
      { k: 1.0, w: tw, d: td },
    ],
    cRim,
    { sides: 4, hint: hintDir, cut: 0.018, ends: "first" },
  );

  // Tapered octagonal-box forearm armor body
  tube(
    m,
    topLipEnd,
    botLipStart,
    [
      { k: 0, w: tw, d: td },
      { k: 1, w: bw, d: bd },
    ],
    cArmor,
    { sides: 4, hint: hintDir, cut: 0.016, ends: "none" },
  );

  // Flared riveted bottom wrist cuff rim
  tube(
    m,
    botLipStart,
    aBot,
    [
      { k: 0.0, w: bw, d: bd },
      { k: 0.15, w: bw + 0.011, d: bd + 0.010 },
      { k: 1.0, w: bw + 0.010, d: bd + 0.009 },
    ],
    cRim,
    { sides: 4, hint: hintDir, cut: 0.016, ends: "last" },
  );

  // Lateral dark-iron armor strakes + flush cuff rivets
  const f = makeFrame(aTop, axis, hintDir);
  const len = Math.hypot(...minus(aBot, aTop));
  for (const s of [-1, 1] as const) {
    const rA = atFrame(f, s * (tw + 0.001), len * 0.14, 0);
    const rB = atFrame(f, s * (bw + 0.001), len * 0.86, 0);
    tube(
      m,
      rA,
      rB,
      [
        { k: 0, w: 0.010, d: 0.017 },
        { k: 1, w: 0.009, d: 0.015 },
      ],
      cDark,
      { sides: 4, hint: f.v, ends: "none" },
    );
  }

  for (const [frac, rw, rd] of [[0.075, tw + 0.012, td + 0.011], [0.925, bw + 0.010, bd + 0.009]] as const) {
    for (const zSign of [-1, 1] as const) {
      for (const xFrac of [-0.46, 0.46] as const) {
        const p = atFrame(f, rw * xFrac, len * frac, zSign * rd);
        stud(m, p, scale(f.v, zSign), 0.010, 0.008, cStud);
      }
    }
  }
}

// ---------- Left Wrist & Clenched Halberd-Gripping Fist (JOINTS.handL = [+1.43, 2.12, 0.16]) ----------

function buildLeftWristAndHand(wristMesh: PaintMesh, handMesh: PaintMesh): void {
  const cDark = ironDarkCoat(41);
  const cRim = ironRim(42, 0.22);
  const cArmor = ironArmor(43, 0.10, 0.03);
  const cFinger = ironArmor(44, 0.08, 0.07);
  const cBronze = bronzeCoat(45, -0.04);
  const cStud = steelCoat(46);

  // Level left wrist swivel + dark-bronze clamp ring bridging horizontal forearm cuff into halberd fist
  const wA = mid(JOINTS.elbowL, JOINTS.wristL, 0.72);
  const wB = plus(JOINTS.handL, [-0.042, 0.004, -0.018]);
  tube(
    wristMesh,
    wA,
    wB,
    [
      { k: 0.0, w: 0.056, d: 0.054 },
      { k: 1.0, w: 0.058, d: 0.056 },
    ],
    cDark,
    { sides: 8, hint: [0, 1, 0], ends: "none" },
  );
  tube(
    wristMesh,
    mid(wA, wB, 0.34),
    mid(wA, wB, 0.62),
    [
      { k: 0, w: 0.064, d: 0.062 },
      { k: 1, w: 0.064, d: 0.062 },
    ],
    cBronze,
    { sides: 8, hint: [0, 1, 0], ends: "none" },
  );

  // Left Fist tightly gripping upright halberd shaft at JOINTS.handL ([+1.43, 2.12, 0.16])
  const [hx, hy, hz] = JOINTS.handL;

  // 1. Solid beveled forged-iron dorsal metacarpal armor shell covering back (-z) of hand
  hull(
    handMesh,
    rings(
      [hx - 0.086, hy + 0.006, hz - 0.050],
      [hx + 0.064, hy - 0.002, hz - 0.040],
      [
        { k: 0.0, w: 0.028, d: 0.068 },
        { k: 0.62, w: 0.038, d: 0.084 },
        { k: 1.0, w: 0.026, d: 0.080 },
      ],
      { sides: 4, hint: [0, 1, 0], cut: 0.010 },
    ),
    cArmor,
    "both",
  );

  // Heavy riveted outer knuckle bridge wrapping smoothly along +x outer edge of halberd shaft
  tube(
    handMesh,
    [hx + 0.054, hy + 0.082, hz - 0.004],
    [hx + 0.054, hy - 0.082, hz - 0.004],
    [
      { k: 0, w: 0.028, d: 0.054 },
      { k: 1, w: 0.028, d: 0.054 },
    ],
    cRim,
    { sides: 4, hint: [0, 0, 1], ends: "both" },
  );

  // Solid dark inner palm core
  tube(
    handMesh,
    [hx - 0.044, hy + 0.076, hz + 0.006],
    [hx - 0.044, hy - 0.076, hz + 0.006],
    [
      { k: 0, w: 0.026, d: 0.052 },
      { k: 1, w: 0.026, d: 0.052 },
    ],
    cDark,
    { sides: 4, hint: [0, 0, 1], ends: "none" },
  );

  // 2. Four cohesive rolled-iron fingers wrapping across the FRONT (+z) of the halberd shaft
  const fingerYs = [0.058, 0.019, -0.019, -0.058] as const;
  const fingerWidths = [0.019, 0.0195, 0.0185, 0.0175] as const;
  for (let i = 0; i < 4; i++) {
    const fy = hy + fingerYs[i]!;
    const fw = fingerWidths[i]!;
    const outX = hx + 0.060 - i * 0.0015;
    const pts: Vec3[] = [
      [outX, fy, hz - 0.006],
      [outX + 0.006, fy, hz + 0.040],
      [hx - 0.006, fy, hz + 0.058],
      [hx - 0.046, fy, hz + 0.032],
    ];
    addArmoredFinger(
      handMesh,
      pts,
      [[fw, 0.0185], [fw, 0.0185], [fw * 0.96, 0.017], [fw * 0.88, 0.0145]],
      [0, 1, 0],
      cFinger,
    );
  }

  // 3. Sturdy opposing armored thumb locking down over front-top of the halberd shaft & index finger
  const thumbPts: Vec3[] = [
    [hx - 0.056, hy + 0.050, hz + 0.002],
    [hx - 0.044, hy + 0.092, hz + 0.042],
    [hx + 0.006, hy + 0.088, hz + 0.064],
    [hx + 0.042, hy + 0.064, hz + 0.058],
  ];
  addArmoredFinger(
    handMesh,
    thumbPts,
    [[0.023, 0.021], [0.022, 0.019], [0.019, 0.0175], [0.0165, 0.0145]],
    [0, 1, 0],
    cRim,
  );

  // Flush dorsal hand plate rivets
  stud(handMesh, [hx + 0.012, hy + 0.044, hz - 0.078], [0, 0, -1], 0.011, 0.0085, cStud);
  stud(handMesh, [hx + 0.012, hy - 0.044, hz - 0.078], [0, 0, -1], 0.011, 0.0085, cStud);
}

// ---------- Right Wrist & Clenched Flail-Gripping Fist (JOINTS.handR = [-1.02, 1.54, 0.06]) ----------

function buildRightWristAndHand(wristMesh: PaintMesh, handMesh: PaintMesh): void {
  const cDark = ironDarkCoat(51);
  const cRim = ironRim(52, 0.22);
  const cArmor = ironArmor(53, 0.10, 0.03);
  const cFinger = ironArmor(54, 0.08, 0.07);
  const cBronze = bronzeCoat(55, -0.04);
  const cStud = steelCoat(56);

  // Sturdy right wrist swivel + dark-bronze collar ring bridging broadened right box gauntlet into fist
  const wA = mid(JOINTS.elbowR, JOINTS.wristR, 0.87);
  const wB = plus(JOINTS.handR, [0, 0.044, 0]);
  tube(
    wristMesh,
    wA,
    wB,
    [
      { k: 0.0, w: 0.060, d: 0.056 },
      { k: 1.0, w: 0.064, d: 0.060 },
    ],
    cDark,
    { sides: 8, hint: [0, 0, 1], ends: "none" },
  );
  tube(
    wristMesh,
    mid(wA, wB, 0.34),
    mid(wA, wB, 0.62),
    [
      { k: 0, w: 0.070, d: 0.066 },
      { k: 1, w: 0.070, d: 0.066 },
    ],
    cBronze,
    { sides: 8, hint: [0, 0, 1], ends: "none" },
  );

  // Forged-iron Right Fist seated cleanly at JOINTS.handR ([-1.02, 1.54, 0.06]),
  // curled tightly around top flail shackle at JOINTS.flailChain ([-1.02, 1.48, 0.06])
  const [hx, hy, hz] = JOINTS.handR;
  const gripCenter: Vec3 = [hx, hy - 0.055, hz]; // [-1.02, 1.485, 0.06]
  const dOut: Vec3 = [-Math.cos(0.48), 0, Math.sin(0.48)];
  const fAlong: Vec3 = norm(cross([0, 1, 0], dOut));

  const pt = (along: number, up: number, out: number): Vec3 => [
    gripCenter[0] + fAlong[0] * along + dOut[0] * out,
    gripCenter[1] + up,
    gripCenter[2] + fAlong[2] * along + dOut[2] * out,
  ];

  // 1. Broad faceted iron dorsal metacarpal armor block proportioned to chunky right box gauntlet
  tube(
    handMesh,
    pt(0, 0.114, 0.010),
    pt(0, -0.008, 0.058),
    [
      { k: 0.0, w: 0.070, d: 0.038 },
      { k: 0.58, w: 0.086, d: 0.048 },
      { k: 1.0, w: 0.082, d: 0.042 },
    ],
    cArmor,
    { sides: 4, hint: dOut, cut: 0.011, ends: "both" },
  );

  // Raised armored knuckle crest bar across lower dorsal rim
  tube(
    handMesh,
    pt(-0.078, -0.006, 0.072),
    pt(0.078, -0.006, 0.072),
    [
      { k: 0, w: 0.024, d: 0.026 },
      { k: 1, w: 0.024, d: 0.026 },
    ],
    cRim,
    { sides: 4, hint: dOut, ends: "both" },
  );

  // Solid dark inner palm core above the flail shackle pocket
  tube(
    handMesh,
    pt(0, 0.096, -0.015),
    pt(0, 0.016, -0.026),
    [
      { k: 0, w: 0.064, d: 0.032 },
      { k: 1, w: 0.070, d: 0.036 },
    ],
    cDark,
    { sides: 4, hint: dOut, ends: "none" },
  );

  // 2. Four broad articulated curled iron fingers wrapping snugly around [-1.02, 1.48, 0.06]
  const fOffsets = [0.057, 0.019, -0.019, -0.057] as const;
  const fWidths = [0.019, 0.0195, 0.0185, 0.0175] as const;
  for (let i = 0; i < 4; i++) {
    const al = fOffsets[i]!;
    const fw = fWidths[i]!;
    const drop = i === 1 ? 0.004 : i === 3 ? -0.004 : 0;
    const pts: Vec3[] = [
      pt(al, -0.004, 0.070),
      pt(al, -0.046 - drop, 0.060),
      pt(al, -0.054 - drop, -0.004),
      pt(al, -0.018, -0.050),
    ];
    addArmoredFinger(
      handMesh,
      pts,
      [[fw, 0.019], [fw, 0.0185], [fw * 0.96, 0.0175], [fw * 0.88, 0.015]],
      fAlong,
      cFinger,
    );
  }

  // 3. Opposing armored thumb clamping firmly across front of index/middle fingers
  const thumbPts: Vec3[] = [
    pt(0.064, 0.062, -0.034),
    pt(0.086, 0.016, -0.038),
    pt(0.082, -0.028, -0.004),
    pt(0.060, -0.036, 0.042),
  ];
  addArmoredFinger(
    handMesh,
    thumbPts,
    [[0.024, 0.021], [0.022, 0.0195], [0.020, 0.018], [0.0175, 0.015]],
    fAlong,
    cRim,
  );

  // Flush dorsal hand plate rivets
  stud(handMesh, pt(0.040, 0.046, 0.082), dOut, 0.012, 0.009, cStud);
  stud(handMesh, pt(-0.040, 0.046, 0.082), dOut, 0.012, 0.009, cStud);
}

// ---------- Main Export ----------

export function buildArms(list: Part[]): void {
  // 1. Symmetric Beveled Pentagonal Pauldrons hugging upper ribs (clear of govL/R)
  //    + Asymmetric per-side Upper Arm Hydraulic Pistons aligned strictly to updated JOINTS
  const leftPauldron = buildLeftPauldron();
  const shoulderL = addMesh(list, "u_shoulderL", "plain");
  shoulderL.take(leftPauldron);
  buildUpperArmPistons(shoulderL, JOINTS.shoulderL, JOINTS.elbowL, 1, 15);

  const shoulderR = addMesh(list, "u_shoulderR", "plain");
  shoulderR.take(moved(leftPauldron, "mirror"));
  buildUpperArmPistons(shoulderR, JOINTS.shoulderR, JOINTS.elbowR, -1, 61);

  // 2. Left Elbow (coaxial dark bronze) + Nearly Horizontal Forearm Gauntlet (elbowL 2.22 -> wristL 2.12)
  const elbowL = addMesh(list, "u_elbowL", "plain");
  const uL = norm(minus(JOINTS.elbowL, JOINTS.shoulderL));
  const fL = norm(minus(JOINTS.wristL, JOINTS.elbowL));
  const axleL = norm(cross(uL, fL)); // strictly perpendicular to swing plane
  const strapL = norm(minus(uL, fL)); // exterior bend of the elbow
  buildBronzeElbow(elbowL, JOINTS.elbowL, axleL, strapL, 21, true);
  buildForearmGauntlet(elbowL, JOINTS.elbowL, JOINTS.wristL, axleL, 0.14, 0.78, [0.084, 0.080], [0.066, 0.062], 26);

  // 3. Left Wrist & Clenched Halberd-Gripping Fist at JOINTS.handL ([+1.43, 2.12, 0.16])
  const wristL = addMesh(list, "u_wristL", "plain");
  const handL = addMesh(list, "u_handL", "plain");
  buildLeftWristAndHand(wristL, handL);

  // 4. Right Elbow (tucked at -0.98, 2.26) + Shorter, Broader Chunky Forged-Iron Box Gauntlet (-> wristR -1.02, 1.62)
  const elbowR = addMesh(list, "u_elbowR", "plain");
  const uR = norm(minus(JOINTS.elbowR, JOINTS.shoulderR));
  const fR = norm(minus(JOINTS.wristR, JOINTS.elbowR));
  const avgR = norm(plus(uR, fR));
  const axleR = norm(cross(avgR, [0, 0, 1])); // horizontal coaxial across right arm with natural ~7° elbow stance
  buildBronzeElbow(elbowR, JOINTS.elbowR, axleR, [0, 0, -1], 31, false);
  buildForearmGauntlet(elbowR, JOINTS.elbowR, JOINTS.wristR, [0, 0, 1], 0.12, 0.90, [0.092, 0.086], [0.072, 0.068], 36);

  // 5. Right Wrist & Clenched Flail-Gripping Fist seated at JOINTS.handR ([-1.02, 1.54, 0.06])
  const wristR = addMesh(list, "u_wristR", "plain");
  const handR = addMesh(list, "u_handR", "plain");
  buildRightWristAndHand(wristR, handR);
}
