import { blend, cross, FINE_STROKES, type Look, norm, PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Part } from "../../arena/creatures/rig";
import { type Coat, dot, hull, mid, minus, moved, plate, plus, rod, tube } from "./stoker-forge";
import { addMesh, JOINTS, UNCOUPLED } from "./stoker-second-kit";

/**
 * Form 2 of The Stoker ("The Uncoupled Engine") — Torso module.
 * Sharp V-pelvis with chunky beveled iliac V-blocks & dark chamfered iron hip sockets,
 * waist piston & 6-segment armored rear spine, steep sloped octagonal collar yoke & notched gorget,
 * 5 pairs of 3D downward-sweeping riveted boiler ribs, smooth 16-segment molten amber firebox core,
 * and 2 compact 12-sided breakable governor orbs wrapped in 4-rib dark-bronze cages.
 */

export const TORSO_BONES: readonly Bone[] = [
  { name: "u_pelvis", parent: "u_root", at: JOINTS.pelvis },
  { name: "u_spine", parent: "u_pelvis", at: JOINTS.spine },
  { name: "u_chest", parent: "u_spine", at: JOINTS.chest },
  { name: "u_core", parent: "u_chest", at: JOINTS.core },
  { name: "piece-governor-left", parent: "u_chest", at: JOINTS.govL },
  { name: "piece-governor-right", parent: "u_chest", at: JOINTS.govR },
];

// ---------- Palette coats grounded in UNCOUPLED tokens ----------

const hash3 = ([x, y, z]: Vec3, seed = 0): number => {
  const v = Math.sin(Math.round(x * 47) * 12.9898 + Math.round(y * 47) * 78.233 + Math.round(z * 47) * 37.719 + seed * 4.7) * 43758.5453;
  return v - Math.floor(v);
};

const lookOf = (color: Rgb): Look => ({ color, skin: Skin.plaster, map: FINE_STROKES });

const ironCoat = (light = 0, rust = 0.14, seed = 1): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.42 + light + (hash3(at, seed) - 0.5) * 0.07 + facing[1] * 0.18 + facing[2] * 0.08));
  const base = v < 0.55
    ? blend(UNCOUPLED.ironDark.color, UNCOUPLED.iron.color, v / 0.55)
    : blend(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, ((v - 0.55) / 0.45) * 0.78);
  const patch = rust > 0 ? Math.min(0.65, Math.max(0, rust + (hash3(at, seed + 13) - 0.52) * 0.34)) : 0;
  return lookOf(patch > 0 ? blend(base, UNCOUPLED.rust.color, patch) : base);
};

const rustCoat = (seed = 7): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.45 + facing[1] * 0.22 + (hash3(at, seed) - 0.5) * 0.16));
  return lookOf(blend(UNCOUPLED.rust.color, UNCOUPLED.rustLit.color, v));
};

const bronzeCoat = (light = 0, seed = 3): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.44 + light + facing[1] * 0.22 + facing[2] * 0.12 + (hash3(at, seed) - 0.5) * 0.08));
  const c = v < 0.50
    ? blend(UNCOUPLED.brassDark.color, UNCOUPLED.brass.color, v / 0.50)
    : blend(UNCOUPLED.brass.color, UNCOUPLED.brassLit.color, (v - 0.50) / 0.50);
  return lookOf(c);
};

const copperCoat = (seed = 5): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.48 + facing[1] * 0.24 + facing[2] * 0.12 + (hash3(at, seed) - 0.5) * 0.08));
  const c = v < 0.46
    ? blend(UNCOUPLED.copperDark.color, UNCOUPLED.copper.color, v / 0.46)
    : blend(UNCOUPLED.copper.color, UNCOUPLED.copperLit.color, (v - 0.46) / 0.54);
  return lookOf(c);
};

const sootCoat: Coat = () => UNCOUPLED.soot;
const rivetIronCoat = ironCoat(0.24, 0.14, 19);
const rivetBronzeCoat = bronzeCoat(0.12, 23);

// ---------- Compact geometric builders ----------

/** Crisp 4-triangle raised diamond rivet stud (outward-guaranteed winding). */
function stud(mesh: PaintMesh, at: Vec3, out: Vec3, r = 0.016, coat: Coat = rivetIronCoat): void {
  const n = norm(out);
  const ref: Vec3 = Math.abs(n[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
  const u = norm(cross(ref, n));
  const v = cross(n, u);
  const base = plus(at, n, -0.004);
  const tip = plus(at, n, r * 0.82);
  const corners: Vec3[] = [
    plus(base, u, r),
    plus(base, v, r),
    plus(base, u, -r),
    plus(base, v, -r),
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i]!;
    const b = corners[(i + 1) % 4]!;
    const fn = norm(cross(minus(b, a), minus(tip, a)));
    facet(mesh, a, b, tip, coat(tip, fn));
  }
}

/** 10-triangle flat-capped square bolt head for hero fasteners. */
function boltHead(mesh: PaintMesh, at: Vec3, out: Vec3, r = 0.018, coat: Coat = rivetBronzeCoat): void {
  const n = norm(out);
  const hint: Vec3 = Math.abs(n[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
  tube(mesh, plus(at, n, -0.004), plus(at, n, r * 0.7), [{ k: 0, w: r }, { k: 1, w: r * 0.62 }], coat, {
    sides: 4, hint, ends: "last",
  });
}

/** Smooth continuous pipe along 3D waypoints with mitered rings so elbows stay sealed. */
function pipeChain(
  mesh: PaintMesh,
  pts: readonly Vec3[],
  r: number,
  coat: Coat,
  sides = 5,
  ends: "both" | "first" | "last" | "none" = "none",
): void {
  let prevU: Vec3 | null = null;
  const ringList: Vec3[][] = pts.map((p, idx) => {
    const t0 = idx > 0 ? norm(minus(p, pts[idx - 1]!)) : norm(minus(pts[1]!, p));
    const t1 = idx < pts.length - 1 ? norm(minus(pts[idx + 1]!, p)) : t0;
    const t = norm(plus(t0, t1));
    const ref = prevU ?? (Math.abs(t[1]) > 0.88 ? ([0, 0, 1] as Vec3) : ([0, 1, 0] as Vec3));
    const v = norm(plus(ref, t, -dot(ref, t)));
    const u = cross(t, v);
    prevU = v;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const a = (s / sides) * Math.PI * 2;
      return plus(plus(p, u, Math.sin(a) * r), v, Math.cos(a) * r);
    });
  });
  hull(mesh, ringList, coat, ends);
}

/** Closed faceted polygon ring around Y axis at height y, centered at (cx, cz). */
const yPoly = (y: number, rx: number, rz: number, sides: number, cx = 0, cz = 0, phase = Math.PI / sides): Vec3[] =>
  Array.from({ length: sides }, (_, i): Vec3 => {
    const a = phase + (i / sides) * Math.PI * 2;
    return [cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz];
  });

// ---------- 1. Sharp Faceted V-Pelvis with Chunky Beveled Iliac V-Blocks (`u_pelvis`) ----------

function buildPelvis(mesh: PaintMesh): void {
  const bodyIron = ironCoat(-0.04, 0.18, 11);
  const darkIron = ironCoat(-0.16, 0.08, 12);
  const shieldIron = ironCoat(0.03, 0.24, 13);
  const rustCrestIron = ironCoat(0.02, 0.56, 14);

  // Sleek faceted V-pelvis core block (narrow keel at y = 1.68, crisp compact waist saddle at y = 1.98)
  hull(mesh, [
    yPoly(1.68, 0.095, 0.115, 8, 0, -0.015),
    yPoly(1.78, 0.175, 0.155, 8, 0, -0.015),
    yPoly(1.91, 0.195, 0.160, 8, 0, -0.020),
    yPoly(1.98, 0.135, 0.125, 8, 0, -0.020),
  ], bodyIron, "both");

  // Sharp V-chamfered center front codpiece shield plate (y = 1.68..1.97, z = +0.10..+0.19)
  hull(mesh, [
    [[-0.070, 1.68, 0.135], [0.070, 1.68, 0.135], [0.090, 1.69, 0.085], [-0.090, 1.69, 0.085]],
    [[-0.105, 1.79, 0.185], [0.105, 1.79, 0.185], [0.130, 1.79, 0.105], [-0.130, 1.79, 0.105]],
    [[-0.125, 1.94, 0.185], [0.125, 1.94, 0.185], [0.140, 1.94, 0.100], [-0.140, 1.94, 0.100]],
    [[-0.090, 1.975, 0.145], [0.090, 1.975, 0.145], [0.110, 1.975, 0.090], [-0.110, 1.975, 0.090]],
  ], shieldIron, "both");
  for (const [x, y] of [[-0.075, 1.76], [0.075, 1.76], [-0.092, 1.90], [0.092, 1.90]] as const) {
    boltHead(mesh, [x, y, 0.186], [0, 0, 1], 0.016, rivetIronCoat);
  }

  // Rear beveled pelvis armor plate (matching back.jpg)
  hull(mesh, [
    [[-0.090, 1.69, -0.11], [0.090, 1.69, -0.11], [0.072, 1.68, -0.165], [-0.072, 1.68, -0.165]],
    [[-0.130, 1.79, -0.11], [0.130, 1.79, -0.11], [0.110, 1.79, -0.205], [-0.110, 1.79, -0.205]],
    [[-0.135, 1.94, -0.11], [0.135, 1.94, -0.11], [0.120, 1.94, -0.205], [-0.120, 1.94, -0.205]],
    [[-0.100, 1.975, -0.10], [0.100, 1.975, -0.10], [0.085, 1.975, -0.160], [-0.085, 1.975, -0.160]],
  ], shieldIron, "both");
  for (const [x, y] of [[-0.075, 1.77], [0.075, 1.77], [-0.085, 1.90], [0.085, 1.90]] as const) {
    stud(mesh, [x, y, -0.206], [0, 0, -1], 0.015, rivetIronCoat);
  }

  // Mirrored left-side dark chamfered iron hip socket + chunky beveled iliac V-block
  const leftSide = new PaintMesh();

  // Horizontal dark chamfered iron hip-axle receiver sleeve aligned squarely along y = 1.84 (JOINTS.hipL = [+0.30, 1.84, -0.02])
  // Eliminates downward-angled flange overlap across the horizontal hip bar so an open gap reads cleanly below the iliac horns!
  const hipA: Vec3 = [0.14, 1.840, -0.02];
  const hipB: Vec3 = [0.27, 1.840, -0.02];
  tube(leftSide, hipA, hipB, [
    { k: 0.0, w: 0.092 },
    { k: 0.55, w: 0.096 },
    { k: 1.0, w: 0.084 },
  ], darkIron, { sides: 8, hint: [0, 0, 1], ends: "last" });
  const hipDir = norm(minus(hipB, hipA));
  const hipU = norm(cross([0, 0, 1], hipDir));
  const hipV = cross(hipDir, hipU);
  const boreCenter = plus(hipB, hipDir, 0.004);
  plate(
    leftSide,
    Array.from({ length: 8 }, (_, i): Vec3 => {
      const a = (i / 8) * Math.PI * 2;
      return plus(plus(boreCenter, hipU, Math.cos(a) * 0.060), hipV, Math.sin(a) * 0.060);
    }),
    sootCoat,
  );

  // Chunky beveled forged-iron iliac V-block seated solely into the central waist saddle (y >= 2.025 along outer flanks)
  // Leaves a crisp, unmistakable open horizontal gap above the y = 1.84 hip axle beam!
  // Verified outward CCW ring order along +x: [0]=top-back, [1]=top-front, [2]=bot-front, [3]=bot-back
  const iliacBlockRings: Vec3[][] = [
    [[0.095, 2.020, -0.095], [0.095, 2.020, 0.095], [0.105, 1.945, 0.090], [0.105, 1.945, -0.090]],
    [[0.220, 2.120, -0.092], [0.220, 2.120, 0.096], [0.235, 2.025, 0.090], [0.235, 2.025, -0.086]],
    [[0.355, 2.215, -0.084], [0.355, 2.215, 0.090], [0.370, 2.115, 0.084], [0.370, 2.115, -0.078]],
    [[0.398, 2.200, -0.064], [0.398, 2.200, 0.070], [0.405, 2.135, 0.066], [0.405, 2.135, -0.060]],
  ];
  for (let r = 0; r < iliacBlockRings.length - 1; r++) {
    const [a, b] = [iliacBlockRings[r]!, iliacBlockRings[r + 1]!];
    for (let f = 0; f < 4; f++) {
      const nf = (f + 1) % 4;
      const coat = f === 0 && r < 2 ? rustCrestIron : bodyIron;
      plate(leftSide, [a[f]!, a[nf]!, b[nf]!, b[f]!], coat);
    }
  }
  plate(leftSide, iliacBlockRings.at(-1)!, bodyIron);

  // Bold rivets along front & back faces of the chunky forged-iron iliac V-block
  stud(leftSide, [0.228, 2.075, 0.094], [0.1, 0.2, 1], 0.015, rivetIronCoat);
  stud(leftSide, [0.335, 2.165, 0.088], [0.2, 0.2, 1], 0.015, rivetIronCoat);
  stud(leftSide, [0.228, 2.075, -0.090], [0.1, 0.2, -1], 0.015, rivetIronCoat);
  stud(leftSide, [0.335, 2.165, -0.082], [0.2, 0.2, -1], 0.015, rivetIronCoat);

  mesh.take(leftSide);
  mesh.take(moved(leftSide, "mirror"));
}

// ---------- 2. Waist & Armored Rear Spine (`u_spine`, anchor [0, 2.24, -0.02]) ----------

function buildSpine(mesh: PaintMesh): void {
  const spineIron = ironCoat(0.01, 0.20, 21);
  const darkColumn = ironCoat(-0.18, 0.06, 22);
  const bronze = bronzeCoat(0.0, 23);

  // Central waist piston column connecting pelvis (y = 1.94) to firebox funnel (y = 2.34)
  tube(mesh, [0, 1.94, -0.02], [0, 2.34, -0.02], [
    { k: 0.0, w: 0.070 },
    { k: 0.16, w: 0.056 },
    { k: 0.84, w: 0.056 },
    { k: 1.0, w: 0.068 },
  ], darkColumn, { sides: 8, hint: [0, 0, 1], ends: "none" });

  // Two horizontal muted-bronze clamp rings with clean waist spacing & bolted lugs
  for (const [y0, y1, r] of [[1.995, 2.058, 0.092], [2.128, 2.190, 0.095]] as const) {
    const ym = (y0 + y1) * 0.5;
    tube(mesh, [0, y0, -0.02], [0, y1, -0.02], [
      { k: 0.0, w: r * 0.86 },
      { k: 0.5, w: r },
      { k: 1.0, w: r * 0.86 },
    ], bronze, { sides: 8, hint: [0, 0, 1], ends: "both" });
    for (const s of [-1, 1] as const) {
      tube(mesh, [s * (r - 0.014), ym, -0.02], [s * (r + 0.018), ym, -0.02], [
        { k: 0, w: 0.026, d: 0.034 },
        { k: 1, w: 0.020, d: 0.028 },
      ], bronze, { sides: 4, hint: [0, 1, 0], ends: "last" });
    }
    stud(mesh, [-0.034, ym, -0.02 + r], [-0.3, 0, 1], 0.013, rivetBronzeCoat);
    stud(mesh, [0.034, ym, -0.02 + r], [0.3, 0, 1], 0.013, rivetBronzeCoat);
    stud(mesh, [0, ym, -0.02 - r], [0, 0, -1], 0.013, rivetBronzeCoat);
  }

  // Flanking dark soot piston struts tucked cleanly behind the waist column
  for (const s of [-1, 1] as const) {
    rod(mesh, [s * 0.050, 1.95, -0.088], [s * 0.050, 2.33, -0.088], 0.019, sootCoat, 4);
  }

  // Internal dorsal girder backing column smoothly tapering forward into the waist column
  hull(mesh, [
    [[-0.052, 2.20, -0.08], [0.052, 2.20, -0.08], [0.048, 2.20, -0.170], [-0.048, 2.20, -0.170]],
    [[-0.088, 2.40, -0.16], [0.088, 2.40, -0.16], [0.088, 2.40, -0.265], [-0.088, 2.40, -0.265]],
    [[-0.110, 3.16, -0.17], [0.110, 3.16, -0.17], [0.110, 3.16, -0.280], [-0.110, 3.16, -0.280]],
  ], darkColumn, "both");

  // Heavy 6-segment armored riveted iron vertebral spine strip (y = 2.20..3.15, x = -0.14..+0.14, z = -0.35..-0.21)
  const segCount = 6;
  for (let i = 0; i < segCount; i++) {
    const k = i / (segCount - 1);
    const y0 = 2.20 + i * 0.156;
    const y1 = y0 + 0.152;
    const yMid = (y0 + y1) * 0.5;
    const w = i === 0 ? 0.092 : 0.112 + 0.025 * Math.sin(k * Math.PI * 0.85 + 0.2);
    const zPeak = i === 0 ? -0.295 : -0.348 - 0.008 * Math.sin(k * Math.PI);
    const zSide = i === 0 ? -0.242 : -0.270;
    const zIn = i === 0 ? -0.172 : -0.210;

    const ringAt = (y: number, scaleW: number, zShift: number): Vec3[] => [
      [0, y, zPeak + zShift],
      [-w * scaleW, y, zSide + zShift],
      [-w * scaleW * 0.85, y, zIn + (i === 0 ? zShift * 0.6 : 0)],
      [0, y, zIn + 0.01 + (i === 0 ? zShift * 0.6 : 0)],
      [w * scaleW * 0.85, y, zIn + (i === 0 ? zShift * 0.6 : 0)],
      [w * scaleW, y, zSide + zShift],
    ];
    const botScale = i === 0 ? 0.58 : 0.86;
    const botZShift = i === 0 ? 0.092 : 0.020;
    hull(mesh, [
      ringAt(y0, botScale, botZShift),
      ringAt(yMid + 0.024, 1.02, -0.003),
      ringAt(y1, 0.90, 0.014),
    ], i % 2 === 0 ? spineIron : ironCoat(0.04, 0.30, 30 + i), i === 0 ? "first" : i === segCount - 1 ? "last" : "none");

    const rx = w * 0.54;
    const rz = (zPeak + zSide) * 0.5 - 0.004;
    stud(mesh, [rx, yMid + 0.01, rz], [0.55, 0, -0.85], 0.014, rivetIronCoat);
    stud(mesh, [-rx, yMid + 0.01, rz], [-0.55, 0, -0.85], 0.014, rivetIronCoat);
  }

  // Muted-bronze rib-hinge socket knuckles flanking the spine (5 pairs matching the 5 rib back heights)
  const knuckleYs = [2.520, 2.665, 2.802, 2.936, 3.058] as const;
  const leftKnuckles = new PaintMesh();
  for (const ky of knuckleYs) {
    tube(leftKnuckles, [0.098, ky, -0.265], [0.165, ky, -0.270], [
      { k: 0, w: 0.032, d: 0.032 },
      { k: 1, w: 0.025, d: 0.026 },
    ], bronze, { sides: 4, hint: [0, 1, 0], ends: "last" });
  }
  mesh.take(leftKnuckles);
  mesh.take(moved(leftKnuckles, "mirror"));
}

// ---------- 3. Smooth 16-Segment Molten Amber Firebox Core (`u_core`, anchor [0, 2.74, 0.06]) ----------

function buildCore(plainMesh: PaintMesh, weakMesh: PaintMesh): void {
  const darkBronze = bronzeCoat(-0.08, 41);
  const deepBronze = bronzeCoat(-0.18, 42);
  const copper = copperCoat(43);
  const cz = 0.06;

  // Lower dark-bronze funnel bowl seating cleanly onto waist column (y = 2.225..2.355)
  hull(plainMesh, [
    yPoly(2.225, 0.072, 0.072, 8, 0, -0.01),
    yPoly(2.280, 0.118, 0.118, 8, 0, 0.025),
    yPoly(2.355, 0.182, 0.182, 8, 0, cz),
  ], deepBronze, "first");

  // Thicker riveted dark-bronze bottom end-ring (16 smooth sides, height 0.08 m: y = 2.345..2.425, r = 0.212)
  hull(plainMesh, [
    yPoly(2.345, 0.182, 0.182, 16, 0, cz),
    yPoly(2.385, 0.212, 0.212, 16, 0, cz),
    yPoly(2.425, 0.182, 0.182, 16, 0, cz),
  ], darkBronze, "last");

  // Thicker riveted dark-bronze top end-ring (16 smooth sides, height 0.08 m: y = 2.950..3.030, r = 0.212)
  hull(plainMesh, [
    yPoly(2.950, 0.182, 0.182, 16, 0, cz),
    yPoly(2.990, 0.212, 0.212, 16, 0, cz),
    yPoly(3.030, 0.182, 0.182, 16, 0, cz),
  ], darkBronze, "first");

  // Upper dark-iron firebox cap dome sealing top end-ring cleanly into collar yoke underside
  hull(plainMesh, [
    yPoly(3.025, 0.178, 0.178, 8, 0, cz),
    yPoly(3.130, 0.138, 0.138, 8, 0, 0.025),
  ], ironCoat(-0.15, 0.10, 44), "none");

  // Rivets along front/sides of both thick dark-bronze lantern end-rings
  for (const ry of [2.385, 2.990] as const) {
    boltHead(plainMesh, [0, ry, cz + 0.208], [0, 0, 1], 0.016, rivetBronzeCoat);
    for (const deg of [-60, 60] as const) {
      const a = (deg * Math.PI) / 180;
      const out: Vec3 = [Math.sin(a), 0, Math.cos(a)];
      stud(plainMesh, [out[0] * 0.208, ry, cz + out[2] * 0.208], out, 0.015, rivetBronzeCoat);
    }
  }

  // 4 slender vertical dark-bronze lantern cage bars (r = 0.017, lit: "plain")
  for (const deg of [-36, 36, -142, 142] as const) {
    const a = (deg * Math.PI) / 180;
    const bx = Math.sin(a) * 0.176;
    const bz = cz + Math.cos(a) * 0.176;
    rod(plainMesh, [bx, 2.418, bz], [bx, 2.958, bz], 0.017, darkBronze, 5);
  }

  // Two short curved lower copper feed pipes wrapping tightly from funnel bowl into rear spine
  const leftPipe = new PaintMesh();
  pipeChain(leftPipe, [
    [0.105, 2.285, 0.025],
    [0.195, 2.300, -0.020],
    [0.215, 2.360, -0.135],
    [0.175, 2.405, -0.225],
    [0.095, 2.415, -0.240],
  ], 0.019, copper, 5, "none");
  plainMesh.take(leftPipe);
  plainMesh.take(moved(leftPipe, "mirror"));

  // Smooth 16-segment blazing molten-amber firebox core (r = 0.155 m, lit: "weak" ONLY!)
  // Warm molten amber #ffb02e / #c86614 (never pale canary-yellow!)
  const coreRings: Vec3[][] = [
    yPoly(2.415, 0.154, 0.154, 16, 0, cz),
    yPoly(2.535, 0.156, 0.156, 16, 0, cz),
    yPoly(2.840, 0.156, 0.156, 16, 0, cz),
    yPoly(2.960, 0.154, 0.154, 16, 0, cz),
  ];
  const amberCoreCoat: Coat = (at, facing) => {
    const dy = Math.min(1, Math.abs(at[1] - 2.688) / 0.275);
    const frontAlign = Math.max(0, facing[2]);
    // Deep furnace gradient: #c86614 near end-rings/sides -> rich warm #ffb02e body -> restrained #ffba3b heart
    const heat = Math.pow(Math.max(0, 1 - dy), 1.3) * (0.28 + 0.72 * frontAlign);
    if (heat > 0.56) {
      return lookOf(blend(UNCOUPLED.amber.color, UNCOUPLED.amberCore.color, Math.min(0.68, (heat - 0.56) / 0.44)));
    }
    return lookOf(blend(UNCOUPLED.amberDeep.color, UNCOUPLED.amber.color, Math.max(0.14, heat / 0.56)));
  };
  hull(weakMesh, coreRings, amberCoreCoat, "none");
}

// ---------- 4. Sloped Octagonal Collar Yoke & 5 Pairs of 3D Downward-Sweeping Boiler Ribs (`u_chest`) ----------

/**
 * Sweeps one curved beveled-strap boiler rib on the left (+x) side along a genuine 3D downward arc:
 * slopes steadily downward 9–10 cm from the rear spine forward to a tapered, slightly inward-curled riveted front tip.
 */
function buildLeftRib(
  mesh: PaintMesh,
  spec: { yBack: number; yMid: number; yFront: number; rx: number; zBack: number; zFront: number; xEnd: number; h: number; t: number },
  seed: number,
): void {
  const outerCoat = ironCoat(0.01, 0.18, seed);
  const topCoat = ironCoat(0.11, 0.24, seed + 1);
  const bottomCoat = ironCoat(-0.24, 0.08, seed + 2);
  const innerRust = rustCoat(seed + 3);

  const steps = 7;
  const pts: Vec3[] = [];
  const outs: Vec3[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const aStart = Math.PI - Math.asin(Math.min(0.95, 0.138 / spec.rx));
    const aEnd = Math.asin(Math.min(0.95, spec.xEnd / spec.rx));
    const a = aStart + (aEnd - aStart) * u;

    const x = Math.sin(a) * spec.rx;
    const zCenter = (spec.zBack + spec.zFront) * 0.5;
    const zAmp = (spec.zFront - spec.zBack) * 0.5;
    // Slight inward curl at the front tip (u > 0.72) framing the glowing core window
    const curlIn = u > 0.72 ? 0.024 * ((u - 0.72) / 0.28) ** 2 : 0;
    const z = zCenter + Math.cos(a) * zAmp - curlIn;
    // Smooth 3D downward arc from rear spine (high) down through outer flank to front tip (9–10 cm lower!)
    const y = (1 - u) * (1 - u) * spec.yBack + 2 * (1 - u) * u * spec.yMid + u * u * spec.yFront;

    pts.push([x, y, z]);
    outs.push(norm([Math.sin(a) * zAmp, 0.08, Math.cos(a) * spec.rx]));
  }

  const ringList: Vec3[][] = pts.map((p, i) => {
    const t0 = i > 0 ? norm(minus(p, pts[i - 1]!)) : norm(minus(pts[1]!, p));
    const t1 = i < pts.length - 1 ? norm(minus(pts[i + 1]!, p)) : t0;
    const tangent = norm(plus(t0, t1));
    const rawOut = outs[i]!;
    const nOut = norm(plus(rawOut, tangent, -dot(rawOut, tangent)));
    const bUp = norm(cross(tangent, nOut));
    // Sculpted forged taper toward the inward-curled front tip
    const endTaper = i === 0 ? 0.88 : i === steps ? 0.68 : i === steps - 1 ? 0.86 : 1.0;
    const hw = spec.t * 0.5 * endTaper;
    const hh = spec.h * 0.5 * endTaper;
    return [
      plus(plus(p, bUp, hh), nOut, hw),
      plus(plus(p, bUp, hh), nOut, -hw),
      plus(plus(p, bUp, -hh), nOut, -hw),
      plus(plus(p, bUp, -hh), nOut, hw),
    ];
  });

  const faceCoats: readonly Coat[] = [topCoat, innerRust, bottomCoat, outerCoat];
  for (let r = 0; r < ringList.length - 1; r++) {
    const [a, b] = [ringList[r]!, ringList[r + 1]!];
    for (let f = 0; f < 4; f++) {
      const nf = (f + 1) % 4;
      plate(mesh, [a[f]!, a[nf]!, b[nf]!, b[f]!], faceCoats[f]!);
    }
  }
  plate(mesh, ringList.at(-1)!, outerCoat);

  // 4 bold rivets cleanly distributed along the downward-sweeping outer face (including near the curled tip!)
  for (const idx of [1, 3, 5, 6] as const) {
    const p = pts[idx]!;
    const n = outs[idx]!;
    stud(mesh, plus(p, n, spec.t * 0.47), n, 0.015, rivetIronCoat);
  }
}

function buildChest(mesh: PaintMesh): void {
  const yokeIron = ironCoat(-0.02, 0.24, 51);
  const yokeTop = ironCoat(0.05, 0.26, 52);
  const gorgetIron = ironCoat(-0.05, 0.16, 53);
  const darkBronze = bronzeCoat(-0.06, 54);
  const copper = copperCoat(55);

  // 1. Steeply sloped octagonal iron collar yoke & front gorget breastplate apron!
  // Front collar lip drops steeply ~11 cm downward as a faceted armored gorget (eliminating flat shelf look!).
  const slopedOcta = (rX: number, rZ: number, yRear: number, yFrontDrop: number, cz = 0.01): Vec3[] =>
    Array.from({ length: 8 }, (_, i): Vec3 => {
      const a = Math.PI / 8 + (i / 8) * Math.PI * 2;
      const cosA = Math.cos(a);
      // Smoothly drop the front vertices downward to build a steep faceted octagonal breastplate cowl
      const frontFactor = Math.max(0, cosA);
      const y = yRear - yFrontDrop * frontFactor ** 1.15;
      return [Math.sin(a) * rX, y, cz + cosA * rZ];
    });

  hull(mesh, [
    slopedOcta(0.285, 0.265, 3.095, 0.075), // Bottom front lip drops sharply to y = 3.020!
    slopedOcta(0.360, 0.312, 3.135, 0.090), // Steep flared front-angled gorget ridge (y = 3.045 in front!)
    slopedOcta(0.355, 0.292, 3.215, 0.055), // Mid sloped collar cowl (y = 3.160 in front)
    slopedOcta(0.305, 0.250, 3.255, 0.020), // Upper collar base seating into gorget ring
  ], yokeIron, "both");

  // Front & rear beveled yoke apron rivets seated flush along the steeply dropped collar facets
  for (const [x, y, z] of [
    [-0.175, 3.085, 0.278], [-0.068, 3.058, 0.292], [0.068, 3.058, 0.292], [0.175, 3.085, 0.278],
  ] as const) {
    stud(mesh, [x, y, z], [x * 0.45, -0.35, 0.92], 0.015, rivetIronCoat);
  }
  for (const [x, y] of [[-0.175, 3.145], [-0.068, 3.125], [0.068, 3.125], [0.175, 3.145]] as const) {
    stud(mesh, [x, y, -0.278], [x * 0.4, -0.15, -1], 0.015, rivetIronCoat);
  }

  // 2. Raised octagonal neck gorget ring with steep front V-notch cradling JOINTS.neck ([0, 3.26, 0.04])
  const gorgetSides = 8;
  const gCenterZ = 0.02;
  const gorgetRing = (r: number, yBase: number, yFrontDip: number): Vec3[] =>
    Array.from({ length: gorgetSides }, (_, i): Vec3 => {
      const a = Math.PI / gorgetSides + (i / gorgetSides) * Math.PI * 2;
      const cosA = Math.cos(a);
      const dip = cosA > 0.7 ? yFrontDip : cosA > 0.2 ? yFrontDip * 0.35 : 0;
      return [Math.sin(a) * r, yBase - dip, gCenterZ + cosA * r];
    });

  const gOuterBot = gorgetRing(0.326, 3.215, 0.045);
  const gOuterTop = gorgetRing(0.280, 3.400, 0.145);
  const gInnerTop = gorgetRing(0.236, 3.390, 0.145);
  const gInnerBot = gorgetRing(0.230, 3.195, 0.0);

  hull(mesh, [gOuterBot, gOuterTop], gorgetIron, "none");
  hull(mesh, [gOuterTop, gInnerTop], yokeTop, "none");
  hull(mesh, [gInnerTop, gInnerBot], sootCoat, "none");
  plate(mesh, gInnerBot, sootCoat);

  // Gorget rivets interpolated directly from exact outer wall face midpoints
  for (let i = 0; i < gorgetSides; i++) {
    const j = (i + 1) % gorgetSides;
    const pBot = mid(gOuterBot[i]!, gOuterBot[j]!);
    const pTop = mid(gOuterTop[i]!, gOuterTop[j]!);
    if (pBot[2] - gCenterZ > 0.27 && Math.abs(pBot[0]) < 0.05) continue;
    const at = mid(pBot, pTop, 0.46);
    const faceOut = norm(cross(minus(gOuterBot[j]!, gOuterBot[i]!), minus(gOuterTop[i]!, gOuterBot[i]!)));
    stud(mesh, at, faceOut, 0.014, rivetIronCoat);
  }

  // 3. Mirrored Left Sloped Collar Wing, Upright Governor Pedestal Boss, Shoulder Mounting Flange, Pipes & 5 Ribs
  const leftChest = new PaintMesh();

  // Steeply sloped armored collar shoulder wing (front lip angles sharply downward ~10 cm; no flat horizontal shelf!)
  // Verified outward CCW ring order along +x: [0]=top-back, [1]=top-front, [2]=bot-front, [3]=bot-back
  const wingRings: Vec3[][] = [
    [[0.22, 3.245, -0.248], [0.22, 3.185, 0.268], [0.22, 3.045, 0.265], [0.22, 3.100, -0.248]],
    [[0.38, 3.225, -0.236], [0.38, 3.165, 0.285], [0.37, 3.042, 0.272], [0.37, 3.100, -0.226]],
    [[0.54, 3.192, -0.200], [0.54, 3.135, 0.265], [0.52, 3.048, 0.245], [0.52, 3.095, -0.188]],
    [[0.62, 3.155, -0.165], [0.62, 3.105, 0.180], [0.595, 3.058, 0.162], [0.595, 3.095, -0.155]],
  ];
  hull(leftChest, wingRings, yokeIron, "last");

  // Wing armor perimeter rivets seated flush along sloped front, rear & top armor faces
  stud(leftChest, [0.35, 3.105, 0.276], [0, -0.25, 0.96], 0.015, rivetIronCoat);
  stud(leftChest, [0.49, 3.095, 0.262], [0.15, -0.25, 0.95], 0.015, rivetIronCoat);
  stud(leftChest, [0.35, 3.155, -0.234], [0, -0.05, -1], 0.015, rivetIronCoat);
  stud(leftChest, [0.49, 3.145, -0.204], [0.15, -0.05, -1], 0.015, rivetIronCoat);
  stud(leftChest, [0.51, 3.182, -0.04], [0.15, 0.96, 0.22], 0.015, rivetIronCoat);

  // Heavy shoulder mounting flange reaching x = +0.69, y = 3.04 to mate seamlessly with arms pauldron
  tube(leftChest, [0.49, 3.065, 0.0], [0.69, 3.04, 0.0], [
    { k: 0.0, w: 0.068, d: 0.082 },
    { k: 0.55, w: 0.060, d: 0.070 },
    { k: 1.0, w: 0.050, d: 0.058 },
  ], ironCoat(-0.12, 0.12, 56), { sides: 8, hint: [0, 1, 0], ends: "last" });

  // Upright dark-iron & dark-bronze collar pedestal boss rising cleanly from the sloped wing under JOINTS.govL ([+0.46, 3.33, 0.22])
  // Stands proudly clear of boiler-wing drum rims and pauldrons (>= 3 cm); leaves torn bronze socket when orb breaks!
  const gx = JOINTS.govL[0];
  const gz = JOINTS.govL[2];
  hull(leftChest, [
    yPoly(3.120, 0.074, 0.074, 8, gx, gz),
    yPoly(3.215, 0.064, 0.064, 8, gx, gz),
  ], ironCoat(-0.08, 0.18, 57), "none");
  hull(leftChest, [
    yPoly(3.210, 0.060, 0.060, 8, gx, gz),
    yPoly(3.255, 0.048, 0.048, 8, gx, gz),
  ], darkBronze, "last");
  plate(leftChest, yPoly(3.257, 0.032, 0.032, 6, gx, gz), sootCoat);
  for (const [dx, dz] of [[0.054, 0.032], [-0.054, 0.032], [0, -0.060]] as const) {
    stud(leftChest, [gx + dx, 3.225, gz + dz], [dx, 0.35, dz], 0.010, rivetBronzeCoat);
  }

  // Upper copper steam manifold pipe + dark-bronze T-junction + vertical rib tie strut
  pipeChain(leftChest, [
    [0.34, 3.10, 0.02],
    [0.29, 3.01, 0.05],
    [0.20, 2.98, 0.06],
    [0.14, 3.01, 0.06],
  ], 0.019, copper, 5, "none");
  pipeChain(leftChest, [
    [0.20, 2.98, 0.06],
    [0.20, 2.97, -0.14],
    [0.11, 2.98, -0.23],
  ], 0.018, copper, 5, "none");
  tube(leftChest, [0.20, 2.94, 0.072], [0.20, 3.025, 0.072], [
    { k: 0, w: 0.028 },
    { k: 1, w: 0.028 },
  ], darkBronze, { sides: 6, hint: [0, 0, 1], ends: "both" });
  rod(leftChest, [0.195, 2.34, 0.088], [0.195, 2.945, 0.072], 0.017, copper, 5);

  // 5 symmetrical 3D downward-sweeping riveted iron boiler ribs per side (10 ribs total)
  // Outer flanks of ribs 1–4 lifted +4.3–5.1 cm toward the collar while preserving the 11 cm downward sweep to curled front tips!
  const ribSpecs = [
    { yBack: 3.058, yMid: 3.048, yFront: 2.948, rx: 0.495, zBack: -0.27, zFront: 0.27, xEnd: 0.172, h: 0.056, t: 0.040 },
    { yBack: 2.936, yMid: 2.932, yFront: 2.822, rx: 0.515, zBack: -0.28, zFront: 0.29, xEnd: 0.165, h: 0.058, t: 0.041 },
    { yBack: 2.802, yMid: 2.796, yFront: 2.690, rx: 0.520, zBack: -0.29, zFront: 0.29, xEnd: 0.165, h: 0.058, t: 0.041 },
    { yBack: 2.665, yMid: 2.658, yFront: 2.555, rx: 0.490, zBack: -0.28, zFront: 0.28, xEnd: 0.165, h: 0.056, t: 0.040 },
    { yBack: 2.520, yMid: 2.515, yFront: 2.410, rx: 0.440, zBack: -0.26, zFront: 0.26, xEnd: 0.172, h: 0.054, t: 0.038 },
  ] as const;

  ribSpecs.forEach((spec, idx) => buildLeftRib(leftChest, spec, 60 + idx * 5));

  mesh.take(leftChest);
  mesh.take(moved(leftChest, "mirror"));
}

// ---------- 5. Compact 12-Sided Governor Orbs with 4-Rib Dark-Bronze Cages (`piece-governor-left/right`) ----------

function buildGovernorOrb(plainMesh: PaintMesh, weakMesh: PaintMesh, anchor: Vec3): void {
  const [cx, , cz] = anchor;
  const cy = 3.345; // Centered squarely on updated JOINTS.govL/R = [±0.46, 3.33, 0.22], proudly clear of drum rims
  const rGlass = 0.084; // 20% smaller smooth 12-sided warm amber sphere
  const darkBronze = bronzeCoat(-0.08, 81);
  const deepBronze = bronzeCoat(-0.18, 82);

  // Crisp dark tarnished-bronze base collar & bezel ring seating onto u_chest pedestal boss (y = 3.242..3.274)
  hull(plainMesh, [
    yPoly(3.242, 0.052, 0.052, 8, cx, cz),
    yPoly(3.258, 0.046, 0.046, 8, cx, cz),
    yPoly(3.274, 0.068, 0.068, 8, cx, cz),
  ], deepBronze, "last");

  // 4 clear dark tarnished-bronze meridian cage bars (45°, 135°, 225°, 315°) wrapping +1.1 cm proud of glass!
  for (const deg of [45, 135, 225, 315] as const) {
    const a = (deg * Math.PI) / 180;
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const cageR = rGlass + 0.011;
    const pts: Vec3[] = [-72, -36, 0, 36, 72].map((latDeg): Vec3 => {
      const phi = (latDeg * Math.PI) / 180;
      return [cx + dx * Math.cos(phi) * cageR, cy + Math.sin(phi) * cageR, cz + dz * Math.cos(phi) * cageR];
    });
    pipeChain(plainMesh, pts, 0.010, darkBronze, 4, "none");
  }

  // Crisp dark tarnished-bronze top cap ring + stepped finial (y = 3.412..3.470, lit: "plain")
  hull(plainMesh, [
    yPoly(3.412, 0.062, 0.062, 8, cx, cz),
    yPoly(3.430, 0.046, 0.046, 8, cx, cz),
    yPoly(3.446, 0.028, 0.028, 8, cx, cz),
    yPoly(3.470, 0.018, 0.018, 8, cx, cz),
  ], darkBronze, "last");

  // Smooth 12-sided warm amber glass sphere (r = 0.084 m, lit: "weak" ONLY — warm #ffb02e, never canary-yellow!)
  const lats = [-74, -38, 0, 38, 74] as const;
  const orbRings = lats.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    return yPoly(cy + Math.sin(rad) * rGlass, Math.cos(rad) * rGlass, Math.cos(rad) * rGlass, 12, cx, cz);
  });
  const orbAmber: Coat = (at, facing) => {
    const dy = Math.min(1, Math.abs(at[1] - cy) / rGlass);
    const frontAlign = Math.max(0, facing[2]);
    const heat = Math.pow(Math.max(0, 1 - dy), 1.25) * (0.28 + 0.72 * frontAlign);
    if (heat > 0.58) {
      return lookOf(blend(UNCOUPLED.amber.color, UNCOUPLED.amberCore.color, Math.min(0.65, (heat - 0.58) / 0.42)));
    }
    return lookOf(blend(UNCOUPLED.amberDeep.color, UNCOUPLED.amber.color, Math.max(0.18, heat / 0.58)));
  };
  hull(weakMesh, orbRings, orbAmber, "both");
}

// ---------- Exported Torso Builder ----------

export function buildTorso(list: Part[]): void {
  const pelvis = addMesh(list, "u_pelvis", "plain");
  buildPelvis(pelvis);

  const spine = addMesh(list, "u_spine", "plain");
  buildSpine(spine);

  const chest = addMesh(list, "u_chest", "plain");
  buildChest(chest);

  const coreFrame = addMesh(list, "u_core", "plain");
  const coreGlass = addMesh(list, "u_core", "weak");
  buildCore(coreFrame, coreGlass);

  const govLFrame = addMesh(list, "piece-governor-left", "plain");
  const govLGlass = addMesh(list, "piece-governor-left", "weak");
  buildGovernorOrb(govLFrame, govLGlass, JOINTS.govL);

  const govRFrame = addMesh(list, "piece-governor-right", "plain");
  const govRGlass = addMesh(list, "piece-governor-right", "weak");
  buildGovernorOrb(govRFrame, govRGlass, JOINTS.govR);
}
