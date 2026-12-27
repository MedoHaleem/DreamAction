import type { Look, PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { addMesh, JOINTS, NW, SIDES } from "./nightwatch-kit";
import { sheet, TURN } from "./terror-kit";

/**
 * Part 3 of Level 9's Stage 3 Boss ("The Night Watch"):
 * Twin angled four-poster accordion leather bellows canopy wings, arched wrought-iron
 * headboard with S-scrollwork filigree, rear spine mounting yoke, and layered tattered
 * mourning velvet curtains over torn cream linen sheets.
 *
 * World coordinates: y = 2.40..5.80 m (3.40 m tall), centered on X = 0, headboard at
 * z = -0.34 m with 3D four-poster wings sweeping backward to z = -0.90 m (zero clipping
 * with head at z = +0.11 or arms at z >= -0.02).
 */

export const CANOPY_BONES: readonly Bone[] = [
  { name: "canopyRoot", parent: "spine", at: JOINTS.canopyRoot },
  { name: "headboard", parent: "canopyRoot", at: JOINTS.headboard },
  { name: "wingL", parent: "canopyRoot", at: JOINTS.wingL },
  { name: "wingR", parent: "canopyRoot", at: JOINTS.wingR },
  { name: "curtainL", parent: "wingL", at: JOINTS.curtainL },
  { name: "curtainR", parent: "wingR", at: JOINTS.curtainR },
];

const Y0 = 2.40;
const Z_HB = -0.27;
const POST_X = 0.72;
const STANCHION_X = 0.1755;

/** Raised circular arch curves (crown at y = 4.242 m framing behind the 4.17 m skull crest!). */
const outerArchY = (x: number): number => Y0 + 1.022 + Math.sqrt(Math.max(0.01, 0.82 * 0.82 - x * x));
const innerArchY = (x: number): number => Y0 + 0.822 + Math.sqrt(Math.max(0.01, 0.82 * 0.82 - x * x));

/** Compact 4-sided faceted stud/rivet (8 tris instead of 40) for wrought-iron hardware. */
function rivet(mesh: PaintMesh, at: Vec3, r: number, depth: number, dirZ: number, look: Look): void {
  const tip: Vec3 = [at[0], at[1], at[2] + dirZ * depth];
  const pts: Vec3[] = [
    [at[0] - r, at[1], at[2]],
    [at[0], at[1] - r, at[2]],
    [at[0] + r, at[1], at[2]],
    [at[0], at[1] + r, at[2]],
  ];
  for (let i = 0; i < 4; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % 4]!;
    if (dirZ > 0) facet(mesh, a, b, tip, look);
    else facet(mesh, b, a, tip, look);
  }
}

/** Compact faceted 4-sided turned brass finial ball (24 tris, crisp beveled silhouette). */
function facetedBall(mesh: PaintMesh, at: Vec3, r: number, look: Look, sides = 4): void {
  const rings: Vec3[][] = [
    [-0.95, 0.34],
    [0.0, 1.0],
    [0.95, 0.34],
  ].map(([y, k]) =>
    Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * TURN;
      return [at[0] + Math.sin(a) * r * k!, at[1] + y! * r, at[2] + Math.cos(a) * r * k!];
    }),
  );
  loft(mesh, rings, look, "both");
}

/** Turned brass finial: bronze stem + faceted brass ball oriented along unit axis `dir`. */
function finial(mesh: PaintMesh, base: Vec3, dir: Vec3, neckLen: number, radius: number): void {
  const neckEnd: Vec3 = [base[0] + dir[0] * neckLen, base[1] + dir[1] * neckLen, base[2] + dir[2] * neckLen];
  mesh.bar(base, neckEnd, radius * 0.45, NW.bronze, 4);
  const center: Vec3 = [
    neckEnd[0] + dir[0] * (radius * 0.78),
    neckEnd[1] + dir[1] * (radius * 0.78),
    neckEnd[2] + dir[2] * (radius * 0.78),
  ];
  facetedBall(mesh, center, radius, NW.brass, 4);
}

function buildBackYoke(list: Part[]): void {
  const m = addMesh(list, "canopyRoot", "plain");

  // Horizontal wrought-iron yoke crossbeam (y_ref = 0.442..0.578 -> 2.842..2.978)
  const beamY = Y0 + 0.444;
  const beamH = 0.132;
  m.box(0, beamY, Z_HB, POST_X * 2, beamH, 0.062, NW.iron, "");
  m.box(0, beamY + beamH - 0.014, Z_HB, POST_X * 2 - 0.02, 0.018, 0.074, NW.ironLit, "");
  m.box(0, beamY - 0.004, Z_HB, POST_X * 2 - 0.02, 0.018, 0.074, NW.ironLit, "");

  // Sculpted central back mounting escutcheon (y_ref = 0.261..0.610, x = +-0.224 -> +-0.124)
  // Projects cleanly forward to z = -0.245 so it mates solidly into the boss's back yoke as ONE forged casting
  const escRows: readonly (readonly [number, number, number, number])[] = [
    [Y0 + 0.261, 0.124, Z_HB + 0.072, Z_HB - 0.052],
    [Y0 + 0.355, 0.145, Z_HB + 0.088, Z_HB - 0.056],
    [Y0 + 0.425, 0.222, Z_HB + 0.092, Z_HB - 0.058],
    [Y0 + 0.610, 0.224, Z_HB + 0.082, Z_HB - 0.056],
  ];
  loft(
    m,
    escRows.map(([y, hw, zf, zb]): Vec3[] => [
      [-hw, y, zf],
      [hw, y, zf],
      [hw, y, zb],
      [-hw, y, zb],
    ]),
    (_r, side) => (side === 0 ? NW.ironLit : NW.iron),
  );

  // Front vertical flutes & carved twin volute curls seated cleanly on the escutcheon's front face (matching front.jpg)
  for (const fx of [-0.048, 0, 0.048]) {
    m.bar([fx, Y0 + 0.278, Z_HB + 0.092], [fx, Y0 + 0.592, Z_HB + 0.092], 0.011, NW.iron, 4);
  }
  for (const s of SIDES) {
    const volute: Vec3[] = Array.from({ length: 6 }, (_, i) => {
      const a = 0.2 + i * 0.92;
      const r = 0.046 * (1 - i * 0.11);
      return [s * (0.148 + Math.cos(a) * r), Y0 + 0.542 + Math.sin(a) * r, Z_HB + 0.094];
    });
    m.wire(volute, 0.010, NW.ironLit, 4);
    rivet(m, [s * 0.156, Y0 + 0.468, Z_HB + 0.092], 0.014, 0.012, 1, NW.brass);

    // Back riveted side flange plates & rivets (matching back.jpg)
    m.box(s * 0.185, Y0 + 0.432, Z_HB - 0.060, 0.052, 0.175, 0.014, NW.ironLit, "");
    rivet(m, [s * 0.185, Y0 + 0.472, Z_HB - 0.067], 0.012, 0.010, -1, NW.brass);
    rivet(m, [s * 0.185, Y0 + 0.568, Z_HB - 0.067], 0.012, 0.010, -1, NW.brass);
    rivet(m, [s * 0.082, Y0 + 0.305, Z_HB - 0.056], 0.013, 0.011, -1, NW.brass);

    // Side crossbeam bolted end brackets at headboard posts
    m.box(s * (POST_X - 0.048), beamY + 0.004, Z_HB - 0.036, 0.064, beamH - 0.008, 0.016, NW.ironLit, "");
    rivet(m, [s * (POST_X - 0.048), Y0 + 0.472, Z_HB - 0.044], 0.011, 0.009, -1, NW.brass);
    rivet(m, [s * (POST_X - 0.048), Y0 + 0.548, Z_HB - 0.044], 0.011, 0.009, -1, NW.brass);
  }

  // Twin slim forged vertical gusset bars tying spine yoke cleanly to headboard (leaves curved filigree open behind the head!)
  for (const s of SIDES) {
    m.box(s * 0.08, 3.16, Z_HB + 0.055, 0.040, 0.20, 0.095, NW.iron, "");
    m.bar([s * STANCHION_X, Y0 + 0.56, Z_HB + 0.04], [s * STANCHION_X, JOINTS.canopyRoot[1] - 0.04, Z_HB + 0.095], 0.020, NW.iron, 4);
    m.bar([s * STANCHION_X, JOINTS.canopyRoot[1] - 0.04, Z_HB + 0.095], [s * STANCHION_X, JOINTS.canopyRoot[1] + 0.06, Z_HB], 0.020, NW.iron, 4);
    // Diagonal forged brace struts tying the outer headboard crossbeam cleanly back into the central spine escutcheon (no dangling legs!)
    m.bar([s * POST_X, beamY + 0.02, Z_HB], [s * 0.16, Y0 + 0.28, Z_HB + 0.05], 0.022, NW.iron, 5);
  }
}

function buildHeadboard(list: Part[]): void {
  const m = addMesh(list, "headboard", "plain");

  // Main vertical wrought-iron headboard side posts (terminate cleanly on crossbeam at y_ref = 0.444; no dangling legs!)
  for (const s of SIDES) {
    const px = s * POST_X;
    m.bar([px, Y0 + 0.444, Z_HB], [px, Y0 + 1.84, Z_HB], 0.028, NW.iron, 5);
    m.lathe(
      px,
      Y0 + 0.42,
      Z_HB,
      [
        [0.022, 0.0],
        [0.036, 0.016],
        [0.026, 0.040],
      ],
      NW.ironLit,
      5,
    );
    // Bolted side clamp plates at y_ref = 1.06 and 1.32
    for (const cy of [1.06, 1.32]) {
      m.box(px, Y0 + cy, Z_HB, 0.072, 0.046, 0.070, NW.ironLit, "");
      rivet(m, [px - 0.022, Y0 + cy, Z_HB - 0.036], 0.009, 0.008, -1, NW.brass);
      rivet(m, [px + 0.022, Y0 + cy, Z_HB - 0.036], 0.009, 0.008, -1, NW.brass);
    }
    // Stepped brass top collar where wing frame meets the side post (y_ref = 1.815..1.88)
    m.lathe(
      px,
      Y0 + 1.815,
      Z_HB,
      [
        [0.028, 0.0],
        [0.044, 0.016],
        [0.044, 0.040],
        [0.035, 0.062],
      ],
      NW.brass,
      5,
    );

    // Rear 3D structural depth struts tying solidly into the swept wing frame
    m.bar([px, Y0 + 0.54, Z_HB - 0.02], [px, Y0 + 1.56, Z_HB - 0.30], 0.017, NW.iron, 4);
    m.bar([px, Y0 + 1.14, Z_HB - 0.02], [px, Y0 + 1.62, Z_HB - 0.30], 0.015, NW.iron, 4);
    m.bar([s * STANCHION_X, Y0 + 1.50, Z_HB - 0.02], [s * STANCHION_X, Y0 + 1.94, Z_HB - 0.30], 0.016, NW.iron, 4);
  }

  // Concentric double curved arch crest (8 segments, R = 0.82 m)
  const archPts = (fn: (x: number) => number, steps: number): Vec3[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const x = lerp(-POST_X, POST_X, i / steps);
      return [x, fn(x), Z_HB];
    });
  m.wire(archPts(outerArchY, 8), 0.023, NW.iron, 4);
  m.wire(archPts(innerArchY, 8), 0.019, NW.iron, 4);

  // 7 vertical wrought-iron bars inside the headboard arch
  for (const bx of [0, -0.351, 0.351, -0.533, 0.533]) {
    m.bar([bx, Y0 + 0.56, Z_HB], [bx, innerArchY(bx) + 0.01, Z_HB], 0.017, NW.iron, 4);
  }
  for (const s of SIDES) {
    const sx = s * STANCHION_X;
    m.bar([sx, Y0 + 0.56, Z_HB], [sx, Y0 + 1.945, Z_HB], 0.022, NW.iron, 4);
    m.box(sx, Y0 + 1.90, Z_HB, 0.056, 0.032, 0.056, NW.bronze, "");
  }

  // Smooth forged wrought-iron S-scrollwork & crown heart filigree between inner & outer arches (raised +0.34 m with arch!)
  const spiralCurl = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps: number, s: number): Vec3[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const k = i / steps;
      const a = lerp(a0, a1, k);
      const shrink = 1 - 0.38 * k * k;
      return [s * (cx + Math.cos(a) * rx * shrink), Y0 + cy + Math.sin(a) * ry * shrink, Z_HB];
    });
  for (const s of SIDES) {
    m.wire(spiralCurl(0.082, 1.745, 0.080, 0.086, Math.PI * 1.15, -Math.PI * 0.55, 5, s), 0.013, NW.ironLit, 4);
    const midLeft = spiralCurl(0.280, 1.695, 0.086, 0.072, Math.PI * 0.92, -Math.PI * 0.28, 4, s);
    const midRight = spiralCurl(0.445, 1.595, 0.084, 0.068, Math.PI * 0.85, -Math.PI * 0.72, 4, s);
    m.wire([...midLeft, ...midRight], 0.013, NW.ironLit, 4);
    m.wire(spiralCurl(0.618, 1.455, 0.078, 0.068, Math.PI * 0.85, -Math.PI * 0.85, 4, s), 0.012, NW.ironLit, 4);
  }
}

/** Wing frame coordinate mapper for side s (+1 = left wing, -1 = right wing). */
function wingSpace(s: number) {
  const ox = s * STANCHION_X;
  const oy = Y0 + 1.94;
  const oz = Z_HB;
  const vL: Vec3 = [s * 1.010, 1.360, -0.260];
  const vW: Vec3 = [s * 0.545, -0.420, 0.0];
  const vD: Vec3 = [0, 0, -0.30];
  const lenL = Math.hypot(vL[0], vL[1], vL[2]);
  const lenW = Math.hypot(vW[0], vW[1], vW[2]);
  const uL: Vec3 = [vL[0] / lenL, vL[1] / lenL, vL[2] / lenL];
  const uW: Vec3 = [vW[0] / lenW, vW[1] / lenW, vW[2] / lenW];
  const pt = (t: number, w: number, d: number): Vec3 => [
    ox + t * vL[0] + w * vW[0] + d * vD[0],
    oy + t * vL[1] + w * vW[1] + d * vD[1],
    oz + t * vL[2] + w * vW[2] + d * vD[2],
  ];
  return { pt, uL, uW };
}

function buildWing(list: Part[], s: number): void {
  const m = addMesh(list, s > 0 ? "wingL" : "wingR", "plain");
  const { pt, uL, uW } = wingSpace(s);
  const negW: Vec3 = [-uW[0], -uW[1], -uW[2]];

  // 1. Rigid 3D wrought-iron four-poster frame (4 long rails + end frames + depth crossbars)
  for (const d of [0, 1]) {
    m.bar(pt(-0.01, 0, d), pt(1.015, 0, d), 0.023, NW.iron, 5);
    m.bar(pt(-0.01, 1, d), pt(1.015, 1, d), 0.023, NW.iron, 5);
    m.bar(pt(0, -0.055, d), pt(0, 1.02, d), 0.021, NW.iron, 4);
    m.bar(pt(1, -0.055, d), pt(1, 1.08, d), 0.022, NW.iron, 4);

    // Compact corner iron collars (skip hidden top/bottom faces = 8 tris each)
    for (const t of [0, 1]) {
      for (const w of [0, 1]) {
        const c = pt(t, w, d);
        m.box(c[0], c[1] - 0.028, c[2], 0.056, 0.056, 0.056, NW.ironLit, "tb");
      }
    }

    // Turned brass finials at outer/top four-poster corners (omit hidden inner rear corner finial behind headboard)
    finial(m, pt(1.008, 0, d), uL, 0.056, 0.030);
    finial(m, pt(1.0, -0.045, d), negW, 0.052, 0.029);
    finial(m, pt(1.0, 1.06, d), uW, 0.060, 0.031);
    if (d === 0) finial(m, pt(0.0, -0.048, d), negW, 0.048, 0.028);
  }

  // Depth tie-bars connecting front & back posters at bottom, mid, and top
  for (const t of [0, 0.5, 1]) {
    const r = t === 0.5 ? 0.014 : 0.020;
    m.bar(pt(t, 0, 0), pt(t, 0, 1), r, NW.iron, 4);
    m.bar(pt(t, 1, 0), pt(t, 1, 1), r, NW.iron, 4);
  }
  for (const t of [0.025, 0.975]) {
    m.bar(pt(t, 0.05, 0.05), pt(t, 0.95, 0.05), 0.015, NW.leatherDark, 4);
    m.bar(pt(t, 0.05, 0.95), pt(t, 0.95, 0.95), 0.015, NW.leatherDark, 4);
  }

  // 2. 9 bold zigzag pleated dark-brown accordion leather bellows folds (matches concept's ~9-10 broad pleats!)
  const FOLDS = 9;
  const STEPS = FOLDS * 2;
  const rings: Vec3[][] = [];
  for (let k = 0; k <= STEPS; k++) {
    const t = lerp(0.028, 0.972, k / STEPS);
    const isPeak = k % 2 === 1;
    const w0 = isPeak ? 0.042 : 0.112;
    const w1 = isPeak ? 0.958 : 0.888;
    const d0 = isPeak ? 0.025 : 0.245;
    const d1 = isPeak ? 0.975 : 0.755;
    const p00 = pt(t, w0, d0);
    const p10 = pt(t, w1, d0);
    const p11 = pt(t, w1, d1);
    const p01 = pt(t, w0, d1);
    rings.push(s > 0 ? [p00, p10, p11, p01] : [p00, p01, p11, p10]);
  }
  loft(
    m,
    rings,
    (r, side): Look => {
      const isFrontOrBack = s > 0 ? side === 0 || side === 2 : side === 1 || side === 3;
      if (!isFrontOrBack) return r % 2 === 0 ? NW.leatherDark : NW.leather;
      return r % 2 === 0 ? NW.leatherDark : NW.leatherRidge;
    },
    "both",
  );

  // 3. Refined front saddle-stitching dashes along every bellows fold ridge
  for (let k = 1; k < STEPS; k += 2) {
    const tPeak = lerp(0.028, 0.972, k / STEPS);
    const dt = 0.0018;
    const dVal = 0.020;
    const outSign = 1;
    const dashCount = 2;
    for (let j = 0; j < dashCount; j++) {
      const wa = lerp(0.14, 0.86, (j + 0.16) / dashCount);
      const wb = lerp(0.14, 0.86, (j + 0.72) / dashCount);
      const a = pt(tPeak - dt, wa, dVal);
      const b = pt(tPeak - dt, wb, dVal);
      const c = pt(tPeak + dt, wb, dVal);
      const d = pt(tPeak + dt, wa, dVal);
      if ((s > 0 && outSign > 0) || (s < 0 && outSign < 0)) {
        facet(m, a, b, c, NW.thread);
        facet(m, a, c, d, NW.thread);
      } else {
        facet(m, a, c, b, NW.thread);
        facet(m, a, d, c, NW.thread);
      }
    }
  }
}

/** Maps horizontal distance x onto the outer rail's Z center (between front rail -0.34..-0.60 and back rail -0.64..-0.90). */
const railMidZAtX = (x: number): number => {
  const t = Math.max(0, Math.min(1, (x - POST_X) / 1.01));
  return Z_HB - 0.15 - 0.26 * t;
};

interface DrapeCol {
  x: number;
  top: number;
  bot: number;
  pleat: number;
  /** Z-shift at bottom tip (gentle flutter backward/outward). */
  flutter?: number;
}

/**
 * Builds one double-sided draped strip/panel with smooth catenary swag curves along its rows
 * and optional sharp jagged bottom vertices directly defined by `cols`.
 */
function buildDrapePanel(
  mesh: PaintMesh,
  s: number,
  cols: readonly DrapeCol[],
  rowFracs: readonly number[],
  zBias: number,
  pleatAmp: number,
  billowBack: number,
  swagBow: number,
  palette: readonly [Look, Look, Look],
  innerLook: Look,
): void {
  const n = cols.length;
  const rows: Vec3[][] = rowFracs.map((f) =>
    cols.map((c, idx): Vec3 => {
      const u = n > 1 ? idx / (n - 1) : 0.5;
      // Gentle sweeping swag dip along mid rows so fold shading flows gracefully between gather points
      const sag = swagBow * Math.sin(Math.PI * u) * Math.sin(Math.PI * f);
      const y = Y0 + lerp(c.top, c.bot, f) - sag;
      const zCenter = railMidZAtX(c.x) + zBias;
      const ripple = c.pleat * pleatAmp * (0.28 + 0.72 * Math.sin(Math.PI * 0.5 * f));
      const swayZ = -billowBack * f * f + (c.flutter ?? 0) * f;
      const swayX = s * (0.012 * c.pleat * f);
      return [s * c.x + swayX, y, zCenter + ripple + swayZ];
    }),
  );

  sheet(
    mesh,
    rows,
    (r, i) => {
      const pl = (cols[i]!.pleat + cols[i + 1]!.pleat) * 0.5;
      if (pl > 0.25) return palette[1];
      if (pl < -0.25) return palette[2];
      return r === 0 ? palette[2] : palette[0];
    },
    innerLook,
  );
}

function buildCurtain(list: Part[], s: number): void {
  const m = addMesh(list, s > 0 ? "curtainL" : "curtainR", "plain");

  // 1. UPPER MOURNING VELVET SWAG (dramatic double-scallop cloak matching front.jpg's iconic violet-over-cream arch!)
  // Sweeps low across the inner bay (y = 0.84..1.24), then curves HIGH up over the outer tattered linen peak (y = 1.82..2.06)
  // before plunging down into the dark outer mourning tail at x = 1.60..1.77!
  const velvetSwagCols: readonly DrapeCol[] = [
    { x: 0.742, top: 1.54, bot: 0.84, pleat: -0.6 },
    { x: 0.805, top: 1.53, bot: 0.94, pleat: 0.85 },
    { x: 0.875, top: 1.58, bot: 1.04, pleat: -0.9 },
    { x: 0.960, top: 1.72, bot: 1.08, pleat: 0.95 },
    { x: 1.050, top: 1.92, bot: 1.18, pleat: -0.9 },
    { x: 1.145, top: 2.09, bot: 1.38, pleat: 0.85 },
    { x: 1.245, top: 2.22, bot: 1.64, pleat: -0.75 }, // mid-rail gather pinch: velvet swoops high!
    { x: 1.335, top: 2.33, bot: 1.92, pleat: 0.85 },  // exposes tall bright tattered cream linen peak beneath!
    { x: 1.425, top: 2.43, bot: 2.04, pleat: -0.9 },
    { x: 1.515, top: 2.46, bot: 1.90, pleat: 0.85 },
    { x: 1.595, top: 2.62, bot: 1.52, pleat: -0.9 },  // curves sharply down into the outer velvet tail!
    { x: 1.685, top: 2.79, bot: 1.44, pleat: 0.85 },
    { x: 1.765, top: 2.89, bot: 1.54, pleat: -0.5 },
  ];
  buildDrapePanel(
    m,
    s,
    velvetSwagCols,
    [0, 0.5, 1],
    0.0,
    0.064,
    0.04,
    0.035,
    [NW.velvet, NW.velvetLit, NW.velvetDark],
    NW.velvetDark,
  );

  // 2. OUTER TATTERED VELVET TAIL (x = 1.575..1.768, plunges cleanly down to y_ref = 0.74)
  const outerVelvetTail: readonly DrapeCol[] = [
    { x: 1.575, top: 1.58, bot: 1.26, pleat: -0.7, flutter: -0.02 },
    { x: 1.610, top: 1.54, bot: 0.96, pleat: 0.75, flutter: -0.04 },
    { x: 1.640, top: 1.50, bot: 0.74, pleat: -0.8, flutter: -0.05 }, // longest outer velvet dagger!
    { x: 1.672, top: 1.48, bot: 1.08, pleat: 0.75, flutter: -0.03 },
    { x: 1.706, top: 1.48, bot: 1.12, pleat: -0.7, flutter: -0.04 }, // outer side tooth!
    { x: 1.742, top: 1.52, bot: 1.42, pleat: 0.55, flutter: -0.02 },
    { x: 1.768, top: 1.58, bot: 1.52, pleat: -0.35, flutter: 0.0 },
  ];
  buildDrapePanel(
    m,
    s,
    outerVelvetTail,
    [0, 1],
    -0.005,
    0.060,
    0.05,
    0.0,
    [NW.velvet, NW.velvetLit, NW.velvetDark],
    NW.velvetDark,
  );

  // 3. TORN CREAM LINEN UNDERSHEET (13 flowing drapery columns — soft heavy cloth folds instead of origami icicles!)
  const innerLinenCols: readonly DrapeCol[] = [
    { x: 0.750, top: 0.90, bot: 0.36, pleat: -0.55, flutter: -0.02 },
    { x: 0.812, top: 0.99, bot: 0.46, pleat: 0.65, flutter: -0.03 },
    { x: 0.870, top: 1.06, bot: 0.12, pleat: -0.75, flutter: -0.05 },
    { x: 0.930, top: 1.11, bot: 0.50, pleat: 0.70, flutter: -0.02 },
    { x: 0.995, top: 1.15, bot: 0.06, pleat: -0.80, flutter: -0.06 },
    { x: 1.070, top: 1.27, bot: 0.58, pleat: 0.70, flutter: -0.03 },
    { x: 1.155, top: 1.46, bot: 0.72, pleat: -0.65, flutter: -0.04 },
    { x: 1.245, top: 1.70, bot: 0.84, pleat: 0.65, flutter: -0.03 },
    { x: 1.325, top: 1.94, bot: 1.10, pleat: -0.60, flutter: -0.02 },
    { x: 1.390, top: 2.04, bot: 0.96, pleat: 0.65, flutter: -0.02 },
    { x: 1.430, top: 2.07, bot: 0.80, pleat: -0.75, flutter: -0.05 },
    { x: 1.500, top: 1.96, bot: 1.22, pleat: 0.65, flutter: -0.03 },
    { x: 1.568, top: 1.72, bot: 1.42, pleat: -0.55, flutter: -0.02 },
  ];
  buildDrapePanel(
    m,
    s,
    innerLinenCols,
    [0, 0.5, 1],
    -0.008,
    0.050,
    0.045,
    0.0,
    [NW.linen, NW.linenLit, NW.linenDark],
    NW.linenDark,
  );
}

export function buildCanopy(list: Part[]): void {
  buildBackYoke(list);
  buildHeadboard(list);
  for (const s of SIDES) {
    buildWing(list, s);
    buildCurtain(list, s);
  }
}
