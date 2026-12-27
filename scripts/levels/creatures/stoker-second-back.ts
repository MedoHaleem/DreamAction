import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Part } from "../../arena/creatures/rig";
import { type Coat, dot, mid, minus, moved, plate, plus, tube } from "./stoker-forge";
import { addMesh, JOINTS, UNCOUPLED } from "./stoker-second-kit";

/**
 * Form 2 of The Stoker ("The Uncoupled Engine") — Back Boiler-Wings module.
 * Owns `u_wingRoot`, `u_wingL`, `u_wingR` (budget <= 2,650 tris).
 * Strict colour grammar: concave inner boiler cavity is `lit: "plain"` dark charred/soot iron with subtle
 * dark reddish-rust throat patina so it never overpowers the amber chest core, governor orbs, or weapon hooks;
 * ZERO `lit: "weak"` amber.
 */

export const BACK_BONES: readonly Bone[] = [
  { name: "u_wingRoot", parent: "u_chest", at: JOINTS.wingRoot },
  { name: "u_wingL", parent: "u_wingRoot", at: JOINTS.wingL },
  { name: "u_wingR", parent: "u_wingRoot", at: JOINTS.wingR },
];

// ---------- Unified cohesive palette coats anchored strictly to UNCOUPLED tokens ----------

const C_IRON_DARK = UNCOUPLED.ironDark.color;
const C_IRON = UNCOUPLED.iron.color;
const C_IRON_LIT = UNCOUPLED.ironLit.color;
const C_STEEL = UNCOUPLED.steel.color;
const C_RUST = UNCOUPLED.rust.color;
const C_BRONZE_DARK = UNCOUPLED.brassDark.color;
const C_BRONZE = UNCOUPLED.brass.color;
const C_BRONZE_LIT = UNCOUPLED.brassLit.color;
const C_COPPER_DARK = UNCOUPLED.copperDark.color;
const C_COPPER = UNCOUPLED.copper.color;
const C_COPPER_LIT = UNCOUPLED.copperLit.color;
const C_SOOT = UNCOUPLED.soot.color;

// Muted charred-iron & dark-rust tones for the smooth 12-segment concave boiler interior (`lit: "plain"`)
const C_CHAR_MID = hex("#1b191f");
const C_CHAR_RUST = hex("#381912");

const microHash = ([x, y, z]: Vec3, seed = 0): number => {
  const v = Math.sin(Math.round(x * 37) * 12.9898 + Math.round(y * 37) * 78.233 + Math.round(z * 37) * 37.719 + seed * 4.1) * 43758.5453;
  return v - Math.floor(v);
};

/** Smooth cohesive metal coat — zero checkerboard jitter, subtle continuous lower-edge rust patina. */
function makeMetalCoat(
  dark: Rgb,
  base: Rgb,
  lit: Rgb,
  id: number,
  { rust = 0.08, seed = 0, shift = 0 } = {},
): Coat {
  return (at, facing) => {
    const jitter = (microHash(at, seed) - 0.5) * 0.020;
    const v = Math.min(1, Math.max(0, 0.45 + shift + jitter + facing[1] * 0.20 + facing[2] * 0.09));
    let color = v < 0.5 ? blend(dark, base, v * 2) : blend(base, lit, (v - 0.5) * 2 * 0.74);
    if (rust > 0) {
      const lowBias = Math.max(0, Math.min(1, (3.65 - at[1]) * 0.80));
      const rMix = Math.min(0.36, rust * (0.55 + 0.65 * lowBias));
      color = blend(color, scale(C_RUST, 0.72 + v * 0.40), rMix);
    }
    return { color, id, skin: Skin.plaster, map: FINE_STROKES };
  };
}

/** Emits a quad guaranteed to face along `hintNormal` (eliminates accidental backface culling). */
function orientedQuad(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, hintNormal: Vec3, coat: Coat): void {
  const n = cross(minus(b, a), minus(c, a));
  if (dot(n, hintNormal) < 0) plate(mesh, [a, d, c, b], coat);
  else plate(mesh, [a, b, c, d], coat);
}

/** Emits a single triangle guaranteed to face along `hintNormal`. */
function orientedTri(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, hintNormal: Vec3, coat: Coat): void {
  const fn = cross(minus(b, a), minus(c, a));
  const flip = dot(fn, hintNormal) < 0;
  const [p0, p1, p2] = flip ? [a, c, b] : [a, b, c];
  const center: Vec3 = [(p0[0] + p1[0] + p2[0]) / 3, (p0[1] + p1[1] + p2[1]) / 3, (p0[2] + p1[2] + p2[2]) / 3];
  facet(mesh, p0, p1, p2, coat(center, norm(flip ? scale(fn, -1) : fn)));
}

/** Emits a smooth per-vertex colour-interpolated quad oriented along `hintNormal`. */
function gradientQuad(
  mesh: PaintMesh,
  a: { p: Vec3; n: Vec3; c: Rgb },
  b: { p: Vec3; n: Vec3; c: Rgb },
  c: { p: Vec3; n: Vec3; c: Rgb },
  d: { p: Vec3; n: Vec3; c: Rgb },
  hintNormal: Vec3,
  id: number,
): void {
  const fn = cross(minus(b.p, a.p), minus(c.p, a.p));
  const verts = dot(fn, hintNormal) < 0 ? [a, d, c, b] : [a, b, c, d];
  const emit = (v: { p: Vec3; n: Vec3; c: Rgb }): void => {
    mesh.vertex(v.p, v.n, { color: v.c, id, skin: Skin.plaster, map: FINE_STROKES });
  };
  emit(verts[0]!);
  emit(verts[1]!);
  emit(verts[2]!);
  emit(verts[0]!);
  emit(verts[2]!);
  emit(verts[3]!);
}

/** Compact 12-tri forged iron bar between `a` and `b`. */
function ironBar(mesh: PaintMesh, a: Vec3, b: Vec3, w: number, d: number, coat: Coat, hint: Vec3 = [0, 0, 1]): void {
  tube(mesh, a, b, [{ k: 0, w, d }, { k: 1, w, d }], coat, { sides: 4, hint, ends: "both" });
}

/** Solid 8-corner trapezoidal forged iron block between quad `a[0..3]` and quad `b[0..3]`. */
function forgedBlock(mesh: PaintMesh, a: readonly [Vec3, Vec3, Vec3, Vec3], b: readonly [Vec3, Vec3, Vec3, Vec3], coat: Coat): void {
  let [cx, cy, cz] = [0, 0, 0];
  for (const p of [...a, ...b]) {
    cx += p[0] / 8;
    cy += p[1] / 8;
    cz += p[2] / 8;
  }
  const midOf = (pts: readonly Vec3[]): Vec3 => [
    pts.reduce((s, p) => s + p[0], 0) / pts.length,
    pts.reduce((s, p) => s + p[1], 0) / pts.length,
    pts.reduce((s, p) => s + p[2], 0) / pts.length,
  ];
  const outFrom = (pts: readonly Vec3[]): Vec3 => minus(midOf(pts), [cx, cy, cz]);
  orientedQuad(mesh, a[0], a[1], a[2], a[3], outFrom(a), coat);
  orientedQuad(mesh, b[0], b[1], b[2], b[3], outFrom(b), coat);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const face = [a[i]!, a[j]!, b[j]!, b[i]!] as const;
    orientedQuad(mesh, face[0], face[1], face[2], face[3], outFrom(face), coat);
  }
}

/** Low-tri 4-sided raised forged iron rivet dome (4 tris each; smoothed nicely under crease:55). */
function studRivet(mesh: PaintMesh, at: Vec3, out: Vec3, r = 0.017, h = 0.012, id = 254): void {
  const n = norm(out);
  const hint: Vec3 = Math.abs(n[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
  const u = norm(cross(hint, n));
  const v = cross(n, u);
  const base = plus(at, n, -0.003);
  const tip = plus(at, n, h);
  const pts: Vec3[] = [
    plus(base, u, r),
    plus(base, v, r),
    plus(base, u, -r),
    plus(base, v, -r),
  ];
  const look: Look = { color: blend(C_IRON_LIT, C_STEEL, 0.38), id, skin: Skin.plaster, map: FINE_STROKES };
  for (let i = 0; i < 4; i++) {
    facet(mesh, pts[i]!, pts[(i + 1) % 4]!, tip, look);
  }
}

/** Smoothly sweeps a closed cross-section along an arbitrary 3D polyline with per-segment coats. */
function curvedPipe(
  mesh: PaintMesh,
  nodes: readonly { p: Vec3; r: number; coat: Coat }[],
  sides = 8,
  endCaps: "none" | "last" | "both" = "last",
): void {
  const ringList: Vec3[][] = [];
  let prevU: Vec3 | null = null;
  for (let idx = 0; idx < nodes.length; idx++) {
    const cur = nodes[idx]!.p;
    const prev = nodes[Math.max(0, idx - 1)]!.p;
    const next = nodes[Math.min(nodes.length - 1, idx + 1)]!.p;
    const tangent = norm(minus(next, prev));
    let u: Vec3;
    if (!prevU) {
      const hint: Vec3 = Math.abs(tangent[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
      u = norm(cross(hint, tangent));
    } else {
      u = norm(plus(prevU, tangent, -dot(prevU, tangent)));
    }
    const v = cross(tangent, u);
    prevU = u;
    const r = nodes[idx]!.r;
    const ring: Vec3[] = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      ring.push(plus(plus(cur, u, Math.cos(a) * r), v, Math.sin(a) * r));
    }
    ringList.push(ring);
  }
  for (let i = 0; i < ringList.length - 1; i++) {
    const a = ringList[i]!;
    const b = ringList[i + 1]!;
    const coat = nodes[i]!.coat;
    for (let s = 0; s < sides; s++) {
      const ns = (s + 1) % sides;
      plate(mesh, [a[s]!, a[ns]!, b[ns]!, b[s]!], coat);
    }
  }
  if (endCaps === "both") plate(mesh, [...ringList[0]!].reverse(), nodes[0]!.coat);
  if (endCaps === "both" || endCaps === "last") plate(mesh, ringList.at(-1)!, nodes.at(-1)!.coat);
}

/** Places a crisp cylindrical collar/flange ring around point `center` aligned with `axisDir`. */
function collarRing(
  mesh: PaintMesh,
  center: Vec3,
  axisDir: Vec3,
  r: number,
  halfLen: number,
  coat: Coat,
  sides = 8,
  caps: "none" | "both" = "both",
): void {
  const dir = norm(axisDir);
  const a = plus(center, dir, -halfLen);
  const b = plus(center, dir, halfLen);
  tube(mesh, a, b, [{ k: 0, w: r }, { k: 1, w: r }], coat, {
    sides,
    hint: Math.abs(dir[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0],
    ends: caps,
  });
}

// ---------- Shared Wing Drum Frame (41 deg outward cant, -6 cm slimmer radius, clears pauldron peaks y <= 3.21 by 6+ cm, z >= -0.95 m) ----------

// Outward tilt: atan2(0.648, 0.746) = 41.0 deg; radius slimmed -6 cm (0.292 -> 0.232 m) to remove pair-front outer overhang.
// Lower-front outer rim corner sits at y ≈ 3.273 m over pauldron x = 0.56..1.03 (+6.3 cm clear above pauldron peak y = 3.21!).
// Rearmost outer dome collar sits at z ≈ -0.83 m (strictly >= -0.95 m!).
const WING_P0: Vec3 = [0.62, 3.38, -0.50];
const WING_A: Vec3 = norm([0.648, 0.746, -0.150]);
const WING_F: Vec3 = norm(plus([-0.08, 0.22, 0.972], WING_A, -dot([-0.08, 0.22, 0.972], WING_A)));
const WING_S: Vec3 = cross(WING_A, WING_F);
const WING_R_OUT = 0.232;
const WING_R_IN = 0.194;

const wingCyl = (s: number, r: number, theta: number): Vec3 => {
  const cf = Math.cos(theta);
  const cs = Math.sin(theta);
  return [
    WING_P0[0] + WING_A[0] * s + (WING_F[0] * cf + WING_S[0] * cs) * r,
    WING_P0[1] + WING_A[1] * s + (WING_F[1] * cf + WING_S[1] * cs) * r,
    WING_P0[2] + WING_A[2] * s + (WING_F[2] * cf + WING_S[2] * cs) * r,
  ];
};
const wingRadial = (theta: number): Vec3 => [
  WING_F[0] * Math.cos(theta) + WING_S[0] * Math.sin(theta),
  WING_F[1] * Math.cos(theta) + WING_S[1] * Math.sin(theta),
  WING_F[2] * Math.cos(theta) + WING_S[2] * Math.sin(theta),
];
const wingLocal = (s: number, fCoord: number, sCoord: number): Vec3 => [
  WING_P0[0] + WING_A[0] * s + WING_F[0] * fCoord + WING_S[0] * sCoord,
  WING_P0[1] + WING_A[1] * s + WING_F[1] * fCoord + WING_S[1] * sCoord,
  WING_P0[2] + WING_A[2] * s + WING_F[2] * fCoord + WING_S[2] * sCoord,
];

// ---------- Central Dorsal Yoke & Shortened Collared Dorsal Copper Struts (u_wingRoot) ----------

function buildDorsalYoke(list: Part[]): void {
  const mesh = addMesh(list, "u_wingRoot");
  const yokeId = mesh.freshId();
  const hingeId = mesh.freshId();
  const strutId = mesh.freshId();
  const collarId = mesh.freshId();
  const rivetId = mesh.freshId();

  const yokeIron = makeMetalCoat(C_IRON_DARK, C_IRON, C_IRON_LIT, yokeId, { rust: 0.14, seed: 11 });
  const yokeDark = makeMetalCoat(C_IRON_DARK, C_IRON, C_IRON_LIT, hingeId, { rust: 0.10, seed: 12, shift: -0.06 });
  const copperCoat = makeMetalCoat(C_COPPER_DARK, C_COPPER, C_COPPER_LIT, strutId, { rust: 0.02, seed: 13, shift: 0.06 });
  const brassCollar = makeMetalCoat(C_BRONZE_DARK, C_BRONZE, C_BRONZE_LIT, collarId, { rust: 0.04, seed: 14, shift: 0.06 });

  // 1. Solid thick (~12 cm) dark-iron dorsal spine block & backing manifold (y = 2.86..3.22, x = -0.42..+0.42) — zero sky gap!
  ironBar(mesh, [-0.42, 3.04, -0.305], [0.42, 3.04, -0.305], 0.175, 0.058, yokeDark);

  // 2. Central riveted spine manifold column bolting squarely onto torso's rear armored spine (z = -0.38..-0.23)
  tube(
    mesh,
    [0, 2.86, -0.305],
    [0, 3.28, -0.305],
    [
      { k: 0, w: 0.076, d: 0.066 },
      { k: 0.10, w: 0.096, d: 0.080 },
      { k: 0.90, w: 0.096, d: 0.080 },
      { k: 1, w: 0.076, d: 0.066 },
    ],
    yokeIron,
    { sides: 4, hint: [0, 0, 1], ends: "both" },
  );
  studRivet(mesh, [0, 3.21, -0.385], [0, 0, -1], 0.022, 0.014, rivetId);
  studRivet(mesh, [0, 3.07, -0.385], [0, 0, -1], 0.020, 0.013, rivetId);
  studRivet(mesh, [0, 2.93, -0.385], [0, 0, -1], 0.022, 0.014, rivetId);

  // 3. Heavy upper & lower proud horizontal yoke frame rails
  ironBar(mesh, [-0.40, 3.20, -0.335], [0.40, 3.20, -0.335], 0.044, 0.046, yokeIron);
  ironBar(mesh, [-0.40, 2.90, -0.335], [0.40, 2.90, -0.335], 0.044, 0.046, yokeIron);

  // 4. Twin heavy iron hinge knuckles at JOINTS.wingL/R + shortened collared dorsal copper struts (flush on solid bracket, NEVER crossing rim band!)
  for (const side of [1, -1] as const) {
    const hx = side * JOINTS.wingL[0];
    const hy = JOINTS.wingL[1];
    const hz = JOINTS.wingL[2];

    tube(
      mesh,
      [hx, hy - 0.22, hz - 0.018],
      [hx, hy + 0.16, hz - 0.018],
      [
        { k: 0, w: 0.056 },
        { k: 0.14, w: 0.072 },
        { k: 0.86, w: 0.072 },
        { k: 1, w: 0.056 },
      ],
      yokeDark,
      { sides: 6, hint: [0, 0, 1], ends: "both" },
    );
    studRivet(mesh, [hx, hy + 0.09, hz - 0.088], [0, 0, -1], 0.018, 0.012, rivetId);
    studRivet(mesh, [hx, hy - 0.13, hz - 0.088], [0, 0, -1], 0.018, 0.012, rivetId);

    // Shortened diagonal copper dorsal strut (r = 0.032 m) terminating strictly on exterior underside base cap (s = -0.042 < 0.00):
    // Fitted with tarnished-brass flange collars at BOTH spine exit AND drum base socket; NEVER crosses outer riveted girth band!
    const drumBaseSocketL = wingLocal(-0.042, -0.10, -0.05);
    const sA: Vec3 = [side * 0.20, 3.01, -0.378];
    const sB: Vec3 = [side * drumBaseSocketL[0], drumBaseSocketL[1], drumBaseSocketL[2]];
    const strutDir = norm(minus(sB, sA));

    tube(
      mesh,
      plus(sA, strutDir, -0.015),
      plus(sB, strutDir, 0.006),
      [{ k: 0, w: 0.032 }, { k: 1, w: 0.032 }],
      copperCoat,
      { sides: 8, hint: [0, 0, 1], ends: "none" },
    );
    collarRing(mesh, plus(sA, strutDir, 0.022), strutDir, 0.050, 0.024, brassCollar, 8, "both");
    collarRing(mesh, plus(sB, strutDir, -0.024), strutDir, 0.050, 0.024, brassCollar, 8, "both");
    collarRing(mesh, mid(sA, sB, 0.50), strutDir, 0.039, 0.015, brassCollar, 8, "both");
  }
}

// ---------- Left Boiler-Drum Wing (u_wingL), mirrored identically to u_wingR ----------

function buildSingleWing(): PaintMesh {
  const plainMesh = new PaintMesh();

  const shellId = plainMesh.freshId();
  const strapId = plainMesh.freshId();
  const rimId = plainMesh.freshId();
  const innerId = plainMesh.freshId();
  const bracketId = plainMesh.freshId();
  const nozzleId = plainMesh.freshId();
  const pipeId = plainMesh.freshId();
  const flangeId = plainMesh.freshId();
  const rivetId = plainMesh.freshId();

  // Cohesive dark forged riveted black iron across outer barrel, dome, straps, brackets, and mouth lip
  const shellIron = makeMetalCoat(C_IRON_DARK, C_IRON, C_IRON_LIT, shellId, { rust: 0.14, seed: 21 });
  const baseIron = makeMetalCoat(C_IRON_DARK, C_IRON, C_IRON_LIT, shellId, { rust: 0.18, seed: 22, shift: -0.04 });
  const strapIron = makeMetalCoat(C_IRON, C_IRON_LIT, C_STEEL, strapId, { rust: 0.12, seed: 23, shift: 0.04 });
  const lipIron = makeMetalCoat(C_IRON, C_IRON_LIT, C_STEEL, rimId, { rust: 0.08, seed: 24, shift: 0.07 });
  const seamIron = makeMetalCoat(C_IRON_DARK, C_IRON, C_IRON_LIT, strapId, { rust: 0.16, seed: 25, shift: 0.03 });
  const bracketIron = makeMetalCoat(C_IRON_DARK, C_IRON, C_IRON_LIT, bracketId, { rust: 0.14, seed: 31, shift: -0.02 });
  const nozzleIron = makeMetalCoat(C_IRON_DARK, C_IRON, C_IRON_LIT, nozzleId, { rust: 0.10, seed: 26, shift: 0.04 });
  const nozzleBronze = makeMetalCoat(C_BRONZE_DARK, C_BRONZE, C_BRONZE_LIT, nozzleId, { rust: 0.04, seed: 30 });
  // Uniform warm tarnished copper for pipes + crisp dark-bronze junction flanges & subtle thin groove rings
  const pipeCopper = makeMetalCoat(C_COPPER_DARK, C_COPPER, C_COPPER_LIT, pipeId, { rust: 0.02, seed: 27, shift: 0.06 });
  const pipeGroove = makeMetalCoat(C_BRONZE_DARK, C_BRONZE, C_BRONZE_LIT, flangeId, { rust: 0.04, seed: 28, shift: -0.06 });
  const pipeFlange = makeMetalCoat(C_BRONZE_DARK, C_BRONZE, C_BRONZE_LIT, flangeId, { rust: 0.06, seed: 29, shift: 0.02 });

  const R_OUT = WING_R_OUT;
  const R_IN = WING_R_IN;

  // ---- 0. Solid 12 cm Thick Dark-Iron Riveted Wing-Root Mounting Bracket (ZERO green sky gap in back.png, sized to slimmer drum!) ----
  const brkDrumFrontLo = wingLocal(-0.040, 0.02, 0.03);
  const brkDrumFrontHi = wingLocal(-0.040, 0.02, -0.17);
  const brkDrumBackHi = wingLocal(-0.040, -0.14, -0.17);
  const brkDrumBackLo = wingLocal(-0.040, -0.14, 0.03);

  forgedBlock(
    plainMesh,
    [
      [0.24, 2.86, -0.25],
      [0.24, 3.22, -0.25],
      [0.24, 3.22, -0.38],
      [0.24, 2.86, -0.38],
    ],
    [brkDrumFrontLo, brkDrumFrontHi, brkDrumBackHi, brkDrumBackLo],
    bracketIron,
  );
  // Upper-inner riveted cheek gusset seated flush beneath drum base cap (s = -0.042 -> zero cavity pierce!)
  forgedBlock(
    plainMesh,
    [
      [0.22, 3.10, -0.26],
      [0.22, 3.26, -0.26],
      [0.22, 3.26, -0.37],
      [0.22, 3.10, -0.37],
    ],
    [
      wingLocal(-0.042, 0.00, -0.06),
      wingLocal(-0.042, 0.00, -0.18),
      wingLocal(-0.042, -0.13, -0.18),
      wingLocal(-0.042, -0.13, -0.06),
    ],
    bracketIron,
  );
  studRivet(plainMesh, [0.36, 3.22, -0.44], [0, 0, -1], 0.015, 0.011, rivetId);
  studRivet(plainMesh, [0.45, 3.13, -0.48], [0, 0, -1], 0.015, 0.011, rivetId);
  studRivet(plainMesh, [0.43, 3.29, -0.48], [0, 0, -1], 0.014, 0.010, rivetId);

  // ---- 1. Smooth 12-Segment Half-Cylinder Boiler Barrel with Chamfered Top 9 cm Rim (ZERO side fin notch beside nozzle!) ----
  // Straight half-cylinder (theta = 66..294 deg) runs s = 0.00..0.48, then top 9 cm (s = 0.48..0.57) chamfers cleanly back
  // to the semicircular rear dome collar (theta = 94..266 deg, f = -0.016) so side.png transitions smoothly into the dome!
  const ARC_SEGS = 12;
  const TH_OPEN_DEG = 66;
  const TH_TOP_DEG = 94;
  const th0 = (TH_OPEN_DEG * Math.PI) / 180;
  const thSpan = ((360 - 2 * TH_OPEN_DEG) * Math.PI) / 180;
  const thTop0 = (TH_TOP_DEG * Math.PI) / 180;
  const thTopSpan = ((360 - 2 * TH_TOP_DEG) * Math.PI) / 180;

  // Barrel tiers: [s, thStart, thWidth]
  const BARREL_TIERS: readonly (readonly [number, number, number])[] = [
    [0.00, th0, thSpan],
    [0.24, th0, thSpan],
    [0.48, th0, thSpan],         // Top of straight front rim wall
    [0.57, thTop0, thTopSpan],   // 9 cm smooth backward chamfer meeting semicircular dome collar!
  ];

  const outerArcs: Vec3[][] = [];
  const innerArcs: Vec3[][] = [];
  const arcThetas: number[][] = [];
  for (let t = 0; t < BARREL_TIERS.length; t++) {
    const [sv, tStart, tWidth] = BARREL_TIERS[t]!;
    const oRow: Vec3[] = [];
    const iRow: Vec3[] = [];
    const thRow: number[] = [];
    for (let k = 0; k <= ARC_SEGS; k++) {
      const th = tStart + (k / ARC_SEGS) * tWidth;
      thRow.push(th);
      oRow.push(wingCyl(sv, R_OUT, th));
      iRow.push(wingCyl(sv, R_IN, th));
    }
    outerArcs.push(oRow);
    innerArcs.push(iRow);
    arcThetas.push(thRow);
  }

  // Smooth per-vertex dark charred/soot iron with subtle dark reddish-rust throat patina (`lit: "plain"`)
  const charredVertexColor = (sVal: number, theta: number): Rgb => {
    const axial = Math.max(0, Math.min(1, 1 - sVal / 0.46)) ** 1.35;
    const angCenter = Math.max(0, Math.cos(Math.min(Math.PI * 0.5, Math.abs(theta - Math.PI) * 0.85)));
    const sideCatch = 1 - angCenter;
    const sootBase = blend(C_SOOT, C_CHAR_MID, 0.28 + 0.55 * sideCatch);
    return blend(sootBase, C_CHAR_RUST, axial * (0.28 + 0.55 * angCenter));
  };

  for (let t = 0; t < BARREL_TIERS.length - 1; t++) {
    const sA = BARREL_TIERS[t]![0];
    const sB = BARREL_TIERS[t + 1]![0];
    for (let k = 0; k < ARC_SEGS; k++) {
      plate(plainMesh, [outerArcs[t]![k]!, outerArcs[t]![k + 1]!, outerArcs[t + 1]![k + 1]!, outerArcs[t + 1]![k]!], shellIron);

      const thA0 = arcThetas[t]![k]!;
      const thB0 = arcThetas[t]![k + 1]!;
      const thA1 = arcThetas[t + 1]![k]!;
      const thB1 = arcThetas[t + 1]![k + 1]!;
      const midTh = (thA0 + thB0 + thA1 + thB1) * 0.25;
      gradientQuad(
        plainMesh,
        { p: innerArcs[t]![k]!, n: scale(wingRadial(thA0), -1), c: charredVertexColor(sA, thA0) },
        { p: innerArcs[t]![k + 1]!, n: scale(wingRadial(thB0), -1), c: charredVertexColor(sA, thB0) },
        { p: innerArcs[t + 1]![k + 1]!, n: scale(wingRadial(thB1), -1), c: charredVertexColor(sB, thB1) },
        { p: innerArcs[t + 1]![k]!, n: scale(wingRadial(thA1), -1), c: charredVertexColor(sB, thA1) },
        scale(wingRadial(midTh), -1),
        innerId,
      );
    }
  }

  // ---- 2. Smooth Curved Concave Charred-Iron Bottom Bowl & Compact Outer Boiler Base (clears pauldron y <= 3.21 by 6+ cm!) ----
  const baseOuterRow: Vec3[] = [];
  const bowlCurveRow: Vec3[] = [];
  for (let k = 0; k <= ARC_SEGS; k++) {
    const th = th0 + (k / ARC_SEGS) * thSpan;
    baseOuterRow.push(wingCyl(-0.040, R_OUT * 0.88, th));
    bowlCurveRow.push(wingCyl(-0.014, R_IN * 0.56, th));
  }
  const fMouthEdge = R_OUT * Math.cos(th0);
  const fMouthEdgeIn = R_IN * Math.cos(th0);
  const botCapCenter = wingLocal(-0.046, -0.04, 0);
  const innerDishCenter = wingLocal(-0.020, -0.035, 0);
  const sillFrontOut = wingLocal(0.014, fMouthEdge + 0.014, 0);
  const sillFrontIn = wingLocal(0.014, fMouthEdgeIn + 0.009, 0);
  const sillBotOut = wingLocal(-0.040, fMouthEdge * 0.88 + 0.008, 0);

  const charredDishColor = blend(C_SOOT, C_CHAR_RUST, 0.72);
  const emitCharTri = (a: { p: Vec3; n: Vec3; c: Rgb }, b: { p: Vec3; n: Vec3; c: Rgb }, c: { p: Vec3; n: Vec3; c: Rgb }): void => {
    const fn = cross(minus(b.p, a.p), minus(c.p, a.p));
    const verts = dot(fn, WING_A) < 0 ? [a, c, b] : [a, b, c];
    for (const v of verts) plainMesh.vertex(v.p, v.n, { color: v.c, id: innerId, skin: Skin.plaster, map: FINE_STROKES });
  };
  const dishCenterVert = { p: innerDishCenter, n: WING_A, c: charredDishColor };

  for (let k = 0; k < ARC_SEGS; k++) {
    plate(plainMesh, [baseOuterRow[k]!, baseOuterRow[k + 1]!, outerArcs[0]![k + 1]!, outerArcs[0]![k]!], baseIron);
    orientedTri(plainMesh, baseOuterRow[k]!, baseOuterRow[k + 1]!, botCapCenter, scale(WING_A, -1), baseIron);

    const thA = th0 + (k / ARC_SEGS) * thSpan;
    const thB = th0 + ((k + 1) / ARC_SEGS) * thSpan;
    const vTopA = { p: innerArcs[0]![k]!, n: norm(plus(WING_A, scale(wingRadial(thA), -0.65))), c: charredVertexColor(0, thA) };
    const vTopB = { p: innerArcs[0]![k + 1]!, n: norm(plus(WING_A, scale(wingRadial(thB), -0.65))), c: charredVertexColor(0, thB) };
    const vMidA = { p: bowlCurveRow[k]!, n: norm(plus(WING_A, scale(wingRadial(thA), -0.25))), c: blend(charredVertexColor(0, thA), charredDishColor, 0.55) };
    const vMidB = { p: bowlCurveRow[k + 1]!, n: norm(plus(WING_A, scale(wingRadial(thB), -0.25))), c: blend(charredVertexColor(0, thB), charredDishColor, 0.55) };
    gradientQuad(plainMesh, vTopA, vTopB, vMidB, vMidA, WING_A, innerId);
    emitCharTri(vMidA, vMidB, dishCenterVert);
  }
  orientedQuad(plainMesh, outerArcs[0]![0]!, sillFrontOut, sillBotOut, baseOuterRow[0]!, WING_F, baseIron);
  orientedQuad(plainMesh, sillFrontOut, outerArcs[0]![ARC_SEGS]!, baseOuterRow[ARC_SEGS]!, sillBotOut, WING_F, baseIron);
  orientedTri(plainMesh, baseOuterRow[0]!, sillBotOut, botCapCenter, scale(WING_A, -1), baseIron);
  orientedTri(plainMesh, sillBotOut, baseOuterRow[ARC_SEGS]!, botCapCenter, scale(WING_A, -1), baseIron);

  const sillInVert = { p: sillFrontIn, n: WING_A, c: blend(C_SOOT, C_CHAR_MID, 0.55) };
  const innerEdge0 = { p: innerArcs[0]![0]!, n: WING_A, c: charredVertexColor(0, th0) };
  const innerEdgeN = { p: innerArcs[0]![ARC_SEGS]!, n: WING_A, c: charredVertexColor(0, th0 + thSpan) };
  const bowlEdge0 = { p: bowlCurveRow[0]!, n: WING_A, c: blend(charredVertexColor(0, th0), charredDishColor, 0.55) };
  const bowlEdgeN = { p: bowlCurveRow[ARC_SEGS]!, n: WING_A, c: blend(charredVertexColor(0, th0 + thSpan), charredDishColor, 0.55) };
  emitCharTri(innerEdge0, sillInVert, bowlEdge0);
  emitCharTri(sillInVert, innerEdgeN, bowlEdgeN);
  emitCharTri(bowlEdge0, sillInVert, dishCenterVert);
  emitCharTri(sillInVert, bowlEdgeN, dishCenterVert);

  // Lower proud riveted dark-iron girth strap wrapping cleanly around lower curved barrel (s = 0.004..0.080)
  const R_STRAP = R_OUT + 0.018;
  const strapLo = Array.from({ length: ARC_SEGS + 1 }, (_, k) => wingCyl(0.004, R_OUT, th0 + (k / ARC_SEGS) * thSpan));
  const strapMidLo = Array.from({ length: ARC_SEGS + 1 }, (_, k) => wingCyl(0.015, R_STRAP, th0 + (k / ARC_SEGS) * thSpan));
  const strapMidHi = Array.from({ length: ARC_SEGS + 1 }, (_, k) => wingCyl(0.068, R_STRAP, th0 + (k / ARC_SEGS) * thSpan));
  const strapHi = Array.from({ length: ARC_SEGS + 1 }, (_, k) => wingCyl(0.080, R_OUT, th0 + (k / ARC_SEGS) * thSpan));
  for (let k = 0; k < ARC_SEGS; k++) {
    plate(plainMesh, [strapLo[k]!, strapLo[k + 1]!, strapMidLo[k + 1]!, strapMidLo[k]!], strapIron);
    plate(plainMesh, [strapMidLo[k]!, strapMidLo[k + 1]!, strapMidHi[k + 1]!, strapMidHi[k]!], strapIron);
    plate(plainMesh, [strapMidHi[k]!, strapMidHi[k + 1]!, strapHi[k + 1]!, strapHi[k]!], strapIron);
  }
  for (const k of [0, 3, 6, 9, 11]) {
    const th = th0 + ((k + 0.5) / ARC_SEGS) * thSpan;
    studRivet(plainMesh, wingCyl(0.042, R_STRAP, th), wingRadial(th), 0.015, 0.010, rivetId);
  }

  // ---- 3. Full 12-Segment Semicircular Rear Boiler Dome Cap (s = 0.57..0.682 — flush into nozzle, ZERO side fin!) ----
  // Curves smoothly backward from the chamfered semicircular collar (f = -0.016..-0.232) right into the dome apex (f = -0.065)
  const domeMidOut: Vec3[] = [];
  const domeMidIn: Vec3[] = [];
  const domeTopOut: Vec3[] = [];
  const domeTopIn: Vec3[] = [];
  for (let k = 0; k <= ARC_SEGS; k++) {
    const th = thTop0 + (k / ARC_SEGS) * thTopSpan;
    const f0 = R_OUT * Math.cos(th);
    const s0 = R_OUT * Math.sin(th);
    const f0In = R_IN * Math.cos(th);
    const s0In = R_IN * Math.sin(th);
    domeMidOut.push(wingLocal(0.628, -0.040 + (f0 + 0.040) * 0.74, s0 * 0.74));
    domeTopOut.push(wingLocal(0.666, -0.056 + (f0 + 0.056) * 0.36, s0 * 0.36));
    domeMidIn.push(wingLocal(0.598, -0.040 + (f0In + 0.040) * 0.74, s0In * 0.74));
    domeTopIn.push(wingLocal(0.634, -0.056 + (f0In + 0.056) * 0.36, s0In * 0.36));
  }
  const domeApex = wingLocal(0.682, -0.064, 0);
  const domeApexIn = wingLocal(0.648, -0.064, 0);
  const sootCeilingCoat: Coat = () => ({ color: blend(C_SOOT, C_CHAR_MID, 0.25), id: innerId, skin: Skin.plaster, map: FINE_STROKES });

  for (let k = 0; k < ARC_SEGS; k++) {
    plate(plainMesh, [outerArcs[3]![k]!, outerArcs[3]![k + 1]!, domeMidOut[k + 1]!, domeMidOut[k]!], shellIron);
    plate(plainMesh, [domeMidOut[k]!, domeMidOut[k + 1]!, domeTopOut[k + 1]!, domeTopOut[k]!], shellIron);
    orientedTri(plainMesh, domeTopOut[k]!, domeTopOut[k + 1]!, domeApex, WING_A, shellIron);

    plate(plainMesh, [innerArcs[3]![k]!, domeMidIn[k]!, domeMidIn[k + 1]!, innerArcs[3]![k + 1]!], sootCeilingCoat);
    plate(plainMesh, [domeMidIn[k]!, domeTopIn[k]!, domeTopIn[k + 1]!, domeMidIn[k + 1]!], sootCeilingCoat);
    orientedTri(plainMesh, domeTopIn[k]!, domeTopIn[k + 1]!, domeApexIn, scale(WING_A, -1), sootCeilingCoat);
  }

  // ---- 4. Upper Riveted Dark-Iron Dome Shoulder Band + 2 Vertical Rear Boiler Seam Straps ----
  const domeBandLo = Array.from({ length: ARC_SEGS + 1 }, (_, k) => wingCyl(0.528, R_OUT + 0.014, thTop0 + (k / ARC_SEGS) * thTopSpan));
  const domeBandHi = Array.from({ length: ARC_SEGS + 1 }, (_, k) => wingCyl(0.576, R_OUT + 0.014, thTop0 + (k / ARC_SEGS) * thTopSpan));
  for (let k = 0; k < ARC_SEGS; k++) {
    plate(plainMesh, [domeBandLo[k]!, domeBandLo[k + 1]!, domeBandHi[k + 1]!, domeBandHi[k]!], strapIron);
  }
  for (const deg of [148, 212]) {
    const th = (deg * Math.PI) / 180;
    const dth = 0.064;
    const rs = R_OUT + 0.011;
    const sVals = [0.078, 0.30, 0.530];
    for (let j = 0; j < sVals.length - 1; j++) {
      plate(plainMesh, [
        wingCyl(sVals[j]!, rs, th - dth),
        wingCyl(sVals[j]!, rs, th + dth),
        wingCyl(sVals[j + 1]!, rs, th + dth),
        wingCyl(sVals[j + 1]!, rs, th - dth),
      ], seamIron);
    }
    for (const sv of [0.19, 0.35, 0.46]) {
      studRivet(plainMesh, wingCyl(sv, rs, th), wingRadial(th), 0.014, 0.010, rivetId);
    }
  }
  for (const k of [1, 5, 7, 10]) {
    const th = thTop0 + ((k + 0.5) / ARC_SEGS) * thTopSpan;
    studRivet(plainMesh, wingCyl(0.552, R_OUT + 0.014, th), wingRadial(th), 0.014, 0.010, rivetId);
  }

  // ---- 5. Watertight Thick Dark-Iron Rim Flange Lip (smooth top 9 cm chamfer into dome collar — zero side fin!) ----
  const mouthOut: Vec3[] = [
    sillFrontOut,
    outerArcs[0]![0]!,
    outerArcs[1]![0]!,
    outerArcs[2]![0]!,
    outerArcs[3]![0]!,
    domeMidOut[0]!,
    domeTopOut[0]!,
    domeApex,
    domeTopOut[ARC_SEGS]!,
    domeMidOut[ARC_SEGS]!,
    outerArcs[3]![ARC_SEGS]!,
    outerArcs[2]![ARC_SEGS]!,
    outerArcs[1]![ARC_SEGS]!,
    outerArcs[0]![ARC_SEGS]!,
  ];
  const mouthIn: Vec3[] = [
    sillFrontIn,
    innerArcs[0]![0]!,
    innerArcs[1]![0]!,
    innerArcs[2]![0]!,
    innerArcs[3]![0]!,
    domeMidIn[0]!,
    domeTopIn[0]!,
    domeApexIn,
    domeTopIn[ARC_SEGS]!,
    domeMidIn[ARC_SEGS]!,
    innerArcs[3]![ARC_SEGS]!,
    innerArcs[2]![ARC_SEGS]!,
    innerArcs[1]![ARC_SEGS]!,
    innerArcs[0]![ARC_SEGS]!,
  ];

  const mouthCenter = wingLocal(0.32, fMouthEdge, 0);
  const lipDir = norm(plus(WING_F, WING_A, 0.14));
  const mouthProud: Vec3[] = [];
  const mouthLipIn: Vec3[] = [];
  const mouthOutDirs: Vec3[] = [];

  for (let i = 0; i < mouthOut.length; i++) {
    const pO = mouthOut[i]!;
    const pI = mouthIn[i]!;
    const outDir = norm(minus(pO, mouthCenter));
    mouthOutDirs.push(outDir);
    const isApex = i === 7;
    const isTopArch = i >= 5 && i <= 9;
    // Sleek chamfered rim flare along upper dome arch so side.png profile flows flush into the dome collar with ZERO fin!
    const oFlare = isApex ? 0.002 : isTopArch ? 0.007 : 0.015;
    const fFlare = isApex ? 0.003 : isTopArch ? 0.008 : 0.014;
    mouthProud.push(plus(plus(pO, outDir, oFlare), lipDir, fFlare));
    mouthLipIn.push(plus(pI, lipDir, isApex ? 0.002 : isTopArch ? 0.006 : 0.012));
  }

  for (let i = 0; i < mouthOut.length; i++) {
    const j = (i + 1) % mouthOut.length;
    const avgOut = norm(plus(mouthOutDirs[i]!, mouthOutDirs[j]!));
    orientedQuad(plainMesh, mouthOut[i]!, mouthOut[j]!, mouthProud[j]!, mouthProud[i]!, avgOut, lipIron);
    orientedQuad(plainMesh, mouthProud[i]!, mouthProud[j]!, mouthLipIn[j]!, mouthLipIn[i]!, lipDir, lipIron);
    orientedQuad(plainMesh, mouthLipIn[i]!, mouthLipIn[j]!, mouthIn[j]!, mouthIn[i]!, scale(avgOut, -1), lipIron);
  }
  for (const idx of [2, 3, 5, 9, 11, 12]) {
    const p = mid(mouthProud[idx]!, mouthLipIn[idx]!, 0.45);
    studRivet(plainMesh, p, lipDir, 0.012, 0.008, rivetId);
  }

  // ---- 6. Bold Heavy Flanged Locomotive Steam Dome Cap Nozzle (centered on slimmed semicircular dome!) ----
  const nozBase = wingLocal(0.640, -0.088, 0.00);
  const nozDir = norm([0.65, 0.75, -0.12]);
  const nozTip = plus(nozBase, nozDir, 0.205);
  curvedPipe(
    plainMesh,
    [
      { p: nozBase, r: 0.108, coat: nozzleIron },
      { p: plus(nozBase, nozDir, 0.032), r: 0.100, coat: nozzleBronze },
      { p: plus(nozBase, nozDir, 0.052), r: 0.070, coat: nozzleIron },
      { p: plus(nozBase, nozDir, 0.124), r: 0.070, coat: nozzleIron },
      { p: plus(nozBase, nozDir, 0.138), r: 0.104, coat: nozzleIron },
      { p: plus(nozBase, nozDir, 0.176), r: 0.102, coat: nozzleIron },
      { p: nozTip, r: 0.076, coat: nozzleIron },
    ],
    8,
    "last",
  );

  // ---- 7. Uniform Warm Tarnished-Copper C-Curve Shoulder Pipe (-6 cm tighter mid-arc, lands on OUTER-SIDE BEVEL of pauldron!) ----
  // Mid-arc hugs -6 cm inward (x = 1.145 vs 1.205) to match the slimmer drum.
  // Pauldron end shifts +10 cm forward (+z) and +8 cm outward (+x) to land cleanly on the outer-side bevel at [±0.94, 2.92, -0.05]
  // so ZERO copper stub protrudes behind the flat rear pauldron face (z <= -0.14)!
  const flankDeep = wingCyl(0.14, R_OUT - 0.010, (84 * Math.PI) / 180);
  const pOut1: Vec3 = [1.055, 3.285, -0.390];
  const pOut2: Vec3 = [1.145, 3.175, -0.285]; // -6 cm inward mid-arc peak hugging slimmer drum!
  const pApex: Vec3 = [1.140, 3.040, -0.175]; // clears rear pauldron plane outside x > 1.07
  const pTurn: Vec3 = [1.085, 2.950, -0.095]; // sweeps forward onto outer-side bevel plane
  const pIn1: Vec3 = [1.020, 2.925, -0.062];  // penultimate tangent squarely aligned to outer-side bevel
  const pEnd: Vec3 = [0.940, 2.920, -0.050];  // exact outer-side pauldron bevel landing [±0.94, 2.92, -0.05]

  const pipePts: readonly Vec3[] = [flankDeep, pOut1, pOut2, pApex, pTurn, pIn1, pEnd];
  const PIPE_R = 0.064;

  curvedPipe(
    plainMesh,
    pipePts.map((p) => ({ p, r: PIPE_R, coat: pipeCopper })),
    8,
    "both",
  );

  // Flush dark-bronze flange collar seated squarely on drum outer flank
  const drumFlangeDir = norm(minus(pOut1, flankDeep));
  const drumFlangeAt = plus(flankDeep, drumFlangeDir, 0.044);
  collarRing(plainMesh, drumFlangeAt, drumFlangeDir, PIPE_R + 0.024, 0.024, pipeFlange, 8, "both");

  // Flush dark-bronze flange collar seated squarely on pauldron outer-side bevel at [±0.94, 2.92, -0.05]
  const shoulderFlangeDir = norm(minus(pEnd, pIn1));
  const shoulderFlangeAt = plus(pEnd, shoulderFlangeDir, -0.016);
  collarRing(plainMesh, shoulderFlangeAt, shoulderFlangeDir, PIPE_R + 0.022, 0.020, pipeFlange, 8, "both");

  // 3 subtle thin dark-bronze groove rings (1.6 cm thin — zero zebra stripes)
  const ringSpecs: readonly (readonly [Vec3, Vec3])[] = [
    [pOut1, pOut2],
    [pOut2, pApex],
    [pTurn, pIn1],
  ];
  for (const [a, b] of ringSpecs) {
    collarRing(plainMesh, mid(a, b, 0.5), minus(b, a), PIPE_R + 0.007, 0.008, pipeGroove, 8, "both");
  }

  return plainMesh;
}

export function buildBack(list: Part[]): void {
  buildDorsalYoke(list);

  const leftWing = buildSingleWing();

  // Left wing (+x) — strictly `lit: "plain"` dark charred/soot interior so chest core, governor orbs & weapons stay dominant!
  list.push({ bone: "u_wingL", lit: "plain", mesh: leftWing });

  // Right wing (-x): exact mirrored copy with reversed triangle winding via moved(..., "mirror")
  list.push({ bone: "u_wingR", lit: "plain", mesh: moved(leftWing, "mirror") });
}
