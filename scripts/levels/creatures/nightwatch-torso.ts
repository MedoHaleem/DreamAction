import { cross, type Look, norm, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part, ring } from "../../arena/creatures/rig";
import { addMesh, JOINTS, NW, SIDES } from "./nightwatch-kit";
import { mix, place, tube, TURN } from "./terror-kit";

/**
 * Part 2 of Level 9's Stage 3 Final Boss ("The Night Watch"):
 * Sculpted anatomical pelvis with circular hip sockets & compact open obturator foramina,
 * seamlessly articulated cervical/thoracic/lumbar spine with carved dorsal spinous crests,
 * 7 pairs of carved ivory ribs framing an open front sternum window,
 * smoothly arched stitched dark-leather winged shoulder mantle & high open collar with brass rivets,
 * and the suspended hexagonal glowing amber Watch-Lantern weak spot.
 */

export const TORSO_BONES: readonly Bone[] = [
  { name: "pelvis", parent: "root", at: JOINTS.pelvis },
  { name: "spine", parent: "pelvis", at: JOINTS.spine },
  { name: "lantern", parent: "spine", at: JOINTS.lantern },
];

type LookFn = Look | ((r: number, c: number) => Look);
const resolveLook = (look: LookFn, r: number, c: number): Look => (typeof look === "function" ? look(r, c) : look);

function quad(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look): void {
  facet(mesh, a, b, c, look);
  facet(mesh, a, c, d, look);
}

/** Crisp 4-triangle pyramid stud oriented along surface normal `n` (leather rivets & sacral tubercles). */
function stud(mesh: PaintMesh, at: Vec3, n: Vec3, r: number, h: number, look: Look): void {
  const up = norm(n);
  const ref: Vec3 = Math.abs(up[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const u = norm(cross(ref, up));
  const v = norm(cross(up, u));
  const tip: Vec3 = [at[0] + up[0] * h, at[1] + up[1] * h, at[2] + up[2] * h];
  const c: Vec3[] = [
    [at[0] + u[0] * r, at[1] + u[1] * r, at[2] + u[2] * r],
    [at[0] + v[0] * r, at[1] + v[1] * r, at[2] + v[2] * r],
    [at[0] - u[0] * r, at[1] - u[1] * r, at[2] - u[2] * r],
    [at[0] - v[0] * r, at[1] - v[1] * r, at[2] - v[2] * r],
  ];
  for (let i = 0; i < 4; i++) facet(mesh, c[i]!, c[(i + 1) % 4]!, tip, look);
}

/**
 * Closed thick 3D shell between matching `outer[r][c]` and `inner[r][c]` grids.
 * Convention: `r` rises bottom-to-top, `c` sweeps CCW around +y (left-to-right across +z) so normals point outward.
 */
function thickShell(
  mesh: PaintMesh,
  outer: readonly (readonly Vec3[])[],
  inner: readonly (readonly Vec3[])[],
  outerLook: LookFn,
  innerLook: LookFn,
  edgeLook: LookFn,
  closedC = false,
): void {
  const R = outer.length;
  const C = outer[0]!.length;
  const cMax = closedC ? C : C - 1;

  for (let r = 0; r < R - 1; r++) {
    for (let c = 0; c < cMax; c++) {
      const c1 = (c + 1) % C;
      quad(mesh, outer[r]![c]!, outer[r]![c1]!, outer[r + 1]![c1]!, outer[r + 1]![c]!, resolveLook(outerLook, r, c));
      quad(mesh, inner[r]![c]!, inner[r + 1]![c]!, inner[r + 1]![c1]!, inner[r]![c1]!, resolveLook(innerLook, r, c));
    }
  }
  for (let c = 0; c < cMax; c++) {
    const c1 = (c + 1) % C;
    quad(mesh, outer[0]![c]!, inner[0]![c]!, inner[0]![c1]!, outer[0]![c1]!, resolveLook(edgeLook, 0, c));
    quad(mesh, outer[R - 1]![c]!, outer[R - 1]![c1]!, inner[R - 1]![c1]!, inner[R - 1]![c]!, resolveLook(edgeLook, R - 1, c));
  }
  if (!closedC) {
    for (let r = 0; r < R - 1; r++) {
      quad(mesh, outer[r]![0]!, outer[r + 1]![0]!, inner[r + 1]![0]!, inner[r]![0]!, resolveLook(edgeLook, r, 0));
      quad(mesh, outer[r]![C - 1]!, inner[r]![C - 1]!, inner[r + 1]![C - 1]!, outer[r + 1]![C - 1]!, resolveLook(edgeLook, r, C - 1));
    }
  }
}

/** Anatomical S-curve centerline of vertebral bodies in world Z as a function of world Y (2.26..3.50). */
function spineZ(y: number): number {
  const keys: readonly (readonly [number, number])[] = [
    [2.26, -0.135],
    [2.44, -0.142],
    [2.64, -0.175],
    [2.84, -0.215],
    [3.04, -0.228],
    [3.22, -0.175],
    [3.36, -0.095],
    [3.50, -0.025],
  ];
  if (y <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [y0, z0] = keys[i - 1]!;
    const [y1, z1] = keys[i]!;
    if (y <= y1) {
      const k = (y - y0) / (y1 - y0);
      return lerp(z0, z1, k * k * (3 - 2 * k));
    }
  }
  return keys[keys.length - 1]![1];
}

/** Sculpted blunt-tipped triangular-ridge carved bone crest (7 tris per dorsal spinous process). */
function boneRidge(
  mesh: PaintMesh,
  base: Vec3,
  tip: Vec3,
  w0: number,
  h0: number,
  w1: number,
  h1: number,
  lookTop: Look,
  lookBot: Look,
): void {
  const d = norm([tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]]);
  const ref: Vec3 = Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const right = norm(cross(ref, d));
  const up = norm(cross(d, right));
  const mk = (org: Vec3, w: number, h: number): Vec3[] => [
    [org[0] + up[0] * h, org[1] + up[1] * h, org[2] + up[2] * h],
    [org[0] - right[0] * w - up[0] * h * 0.75, org[1] - right[1] * w - up[1] * h * 0.75, org[2] - right[2] * w - up[2] * h * 0.75],
    [org[0] + right[0] * w - up[0] * h * 0.75, org[1] + right[1] * w - up[1] * h * 0.75, org[2] + right[2] * w - up[2] * h * 0.75],
  ];
  const r0 = mk(base, w0, h0);
  const r1 = mk(tip, w1, h1);
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    quad(mesh, r0[i]!, r0[j]!, r1[j]!, r1[i]!, i === 1 ? lookBot : lookTop);
  }
  facet(mesh, r1[0]!, r1[1]!, r1[2]!, lookTop);
}

/** Lean 4-triangle tapered bone nub for transverse processes. */
function boneNub(mesh: PaintMesh, base: Vec3, tip: Vec3, w: number, h: number, lookTop: Look, lookBot: Look): void {
  const d = norm([tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]]);
  const ref: Vec3 = Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const right = norm(cross(ref, d));
  const up = norm(cross(d, right));
  const p = (u: number, v: number): Vec3 => [
    base[0] + right[0] * u + up[0] * v,
    base[1] + right[1] * u + up[1] * v,
    base[2] + right[2] * u + up[2] * v,
  ];
  const r0: Vec3[] = [p(0, h), p(-w, 0), p(0, -h), p(w, 0)];
  for (let i = 0; i < 4; i++) facet(mesh, r0[i]!, r0[(i + 1) % 4]!, tip, i === 0 || i === 3 ? lookTop : lookBot);
}

/** Sculpted flat beveled rib blade along a 3D spine path, tall vertically and narrow radially. */
function ribBlade(
  mesh: PaintMesh,
  pts: readonly Vec3[],
  heights: readonly number[],
  thicks: readonly number[],
  side: number,
): void {
  const rings: Vec3[][] = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const tang = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const rawOut: Vec3 = [p[0], 0, p[2] - 0.04];
    const dotT = rawOut[0] * tang[0] + rawOut[1] * tang[1] + rawOut[2] * tang[2];
    const out = norm([rawOut[0] - tang[0] * dotT, rawOut[1] - tang[1] * dotT, rawOut[2] - tang[2] * dotT]);
    const upRaw = cross(tang, out);
    const flip = upRaw[1] < 0 ? -1 : 1;
    const up = norm([upRaw[0] * flip, upRaw[1] * flip, upRaw[2] * flip]);
    const h = heights[i]!;
    const th = thicks[i]!;
    const pts4: Vec3[] = [
      [p[0] + out[0] * th, p[1] + out[1] * th, p[2] + out[2] * th],
      [p[0] + up[0] * h, p[1] + up[1] * h, p[2] + up[2] * h],
      [p[0] - out[0] * th * 0.85, p[1] - out[1] * th * 0.85, p[2] - out[2] * th * 0.85],
      [p[0] - up[0] * h, p[1] - up[1] * h, p[2] - up[2] * h],
    ];
    return side > 0 ? pts4 : [pts4[0]!, pts4[3]!, pts4[2]!, pts4[1]!];
  });
  loft(mesh, rings, (_r, s) => {
    const face = side > 0 ? s : 3 - s;
    if (face === 0) return NW.boneLit;
    if (face === 3) return NW.bone;
    return NW.boneDark;
  }, "both");
}

/** 1. Sculpted Pelvis: Curved Sacrum, broad butterfly Iliac Wings (with integrated rolled crests), clean Acetabular Sockets & compact Pubic/Ischial Arch. */
function buildPelvis(list: Part[]): void {
  const m = addMesh(list, "pelvis");

  // A. Sacrum & coccyx (y = 1.968..2.338, curved posteriorly into anatomical greater sciatic arch)
  const sacrumRows: readonly (readonly [number, number, number, number])[] = [
    [1.968, -0.145, 0.016, 0.014],
    [2.055, -0.190, 0.058, 0.028],
    [2.155, -0.196, 0.106, 0.038],
    [2.265, -0.172, 0.138, 0.044],
    [2.338, -0.138, 0.084, 0.044],
  ];
  loft(
    m,
    sacrumRows.map(([y, z, rx, rz]) => ring([0, y, z], rx, rz, 6)),
    (r, s) => {
      if (s === 3) return NW.boneLit;
      if (r === 2 && (s === 0 || s === 5)) return NW.boneLit;
      return NW.bone;
    },
    "both",
  );
  // Dorsal sacral spinous ridge & anterior sacral foramina accents
  for (const [y, z] of [[2.27, -0.206], [2.19, -0.228], [2.11, -0.226]] as const) {
    stud(m, [0, y, z], [0, -0.18, -1], 0.017, 0.024, NW.boneLit);
  }
  for (const [y, x, z] of [[2.22, 0.050, -0.148], [2.14, 0.040, -0.158], [2.07, 0.028, -0.156]] as const) {
    for (const s of SIDES) stud(m, [s * x, y, z], [0, 0, 1], 0.011, 0.008, NW.boneDark);
  }

  // B. Pubic symphysis central bridge (y = 1.896..1.976, z = +0.056)
  loft(
    m,
    [
      ring([0, 1.896, 0.048], 0.036, 0.022, 6),
      ring([0, 1.936, 0.058], 0.042, 0.026, 6),
      ring([0, 1.976, 0.054], 0.032, 0.020, 6),
    ],
    (_r, s) => (s === 0 || s === 5 ? NW.boneLit : NW.bone),
    "both",
  );
  stud(m, [0, 1.936, 0.080], [0, 0, 1], 0.012, 0.008, NW.boneDark);

  // C. Bilateral Iliac Wings, Acetabular Hip Sockets & Compact Pubic/Ischial Loops
  for (const s of SIDES) {
    // 1. Broad organic butterfly iliac wing flaring wide at top (±36.6 cm) with seamless rolled crest
    const wingOuter: Vec3[][] = [];
    const wingInner: Vec3[][] = [];
    const rowSpec: readonly (readonly [number, number, number, number, number])[] = [
      [2.045, 0.145, 0.270, 0.034, 0.030],
      [2.135, 0.112, 0.304, 0.068, 0.024],
      [2.225, 0.092, 0.362, 0.095, 0.020],
      [2.295, 0.096, 0.366, 0.082, 0.022],
      [2.340, 0.118, 0.336, 0.044, 0.027],
    ];
    const cols = 5;
    for (let r = 0; r < rowSpec.length; r++) {
      const [yBase, xMed, xLat, zFront, halfTBase] = rowSpec[r]!;
      const rv = r / (rowSpec.length - 1);
      const oRow: Vec3[] = [];
      const iRow: Vec3[] = [];
      for (let ci = 0; ci < cols; ci++) {
        const c = s > 0 ? ci : cols - 1 - ci;
        const cv = c / (cols - 1);
        const earArch = Math.sin(Math.PI * Math.pow(cv, 0.88));
        const yDrop = r === 4 ? (1 - earArch) * 0.046 : r === 3 ? (1 - earArch) * 0.016 : 0;
        const y = yBase - yDrop;
        const x = s * lerp(xMed, xLat, Math.pow(cv, 0.80));
        const zBack = lerp(-0.145, -0.172, rv);
        const zSweep = lerp(zBack, zFront, Math.pow(cv, 0.90));
        const dish = -0.026 * Math.sin(Math.PI * cv) * Math.sin(Math.PI * rv);
        const zMid = zSweep + dish;
        const halfT = halfTBase * (r === 4 ? 1.05 : 1 - 0.25 * Math.sin(Math.PI * cv) * Math.sin(Math.PI * rv));
        const nx = -s * 0.34;
        const nz = 0.94;
        oRow.push([x + nx * halfT, y, zMid + nz * halfT]);
        iRow.push([x - nx * halfT, y, zMid - nz * halfT]);
      }
      wingOuter.push(oRow);
      wingInner.push(iRow);
    }
    thickShell(
      m,
      wingOuter,
      wingInner,
      (r, c) => (r >= 3 ? NW.boneLit : r >= 1 && r <= 2 && c >= 1 && c <= 2 ? NW.porcelainShade : NW.bone),
      (r) => (r >= 3 ? NW.boneLit : NW.bone),
      NW.boneLit,
    );

    // 2. Sculpted Circular Acetabular Hip Socket seated flush on pelvic column to mate JOINTS.hipL/R = [±0.32, 2.02, -0.02]
    const atSocket = place([s * 0.276, 2.018, -0.02], [0.10, 0, -s * (Math.PI / 2 - 0.20)]);
    const socketProfile: readonly (readonly [number, number, Look])[] = [
      [-0.055, 0.068, NW.bone],
      [0.018, 0.074, NW.boneLit],
      [0.024, 0.052, NW.boneDark],
      [-0.012, 0.038, NW.hollow],
    ];
    loft(
      m,
      socketProfile.map(([ly, r]) =>
        Array.from({ length: 8 }, (_, i): Vec3 => {
          const a = (i / 8) * TURN;
          return atSocket(Math.sin(a) * r, ly, Math.cos(a) * r);
        }),
      ),
      (r) => socketProfile[Math.min(r + 1, socketProfile.length - 1)]![2],
      "both",
    );

    // 3. Thick Anterior Pelvic Pillar + Superior Pubic Ramus (terminates cleanly behind socket wall — zero cup clipping!)
    tube(
      m,
      [
        [s * 0.032, 1.954, 0.058],
        [s * 0.095, 1.976, 0.050],
        [s * 0.168, 2.008, 0.028],
        [s * 0.218, 2.028, 0.006],
      ],
      [0.024, 0.026, 0.036, 0.042],
      NW.bone,
      4,
    );

    // 4. Inferior Pubic Ramus -> Ischial Tuberosity (y=1.840) -> Sturdy Ascending Ischial Column (zero cup clipping!)
    tube(
      m,
      [
        [s * 0.032, 1.906, 0.048],
        [s * 0.088, 1.870, 0.014],
        [s * 0.145, 1.870, -0.028],
        [s * 0.194, 1.908, -0.052],
        [s * 0.214, 1.968, -0.044],
        [s * 0.222, 2.022, -0.024],
      ],
      [0.022, 0.025, 0.031, 0.038, 0.042, 0.042],
      (r) => (r === 2 || r === 3 ? NW.boneLit : NW.bone),
      4,
    );
  }
}

/** 2. Seamlessly Articulated Cervical, Thoracic & Lumbar Spine (14 vertebrae fused flush via dark intervertebral discs — zero green slits!). */
function buildSpine(list: Part[]): void {
  const m = addMesh(list, "spine");

  interface VertSpec {
    y: number;
    rx: number;
    rz: number;
    h: number;
    transX: number;
    spinLen: number;
    spinDrop: number;
  }

  const verts: VertSpec[] = [
    // 4 broad Lumbar vertebrae (y = 2.34..2.58, prominently visible between pelvis and ribs)
    { y: 2.34, rx: 0.064, rz: 0.048, h: 0.058, transX: 0.102, spinLen: 0.072, spinDrop: 0.016 },
    { y: 2.42, rx: 0.062, rz: 0.046, h: 0.058, transX: 0.104, spinLen: 0.076, spinDrop: 0.018 },
    { y: 2.50, rx: 0.060, rz: 0.045, h: 0.058, transX: 0.100, spinLen: 0.078, spinDrop: 0.020 },
    { y: 2.58, rx: 0.058, rz: 0.044, h: 0.058, transX: 0.094, spinLen: 0.080, spinDrop: 0.024 },
    // 7 Thoracic vertebrae (y = 2.66..3.20; covered dorsal crests trimmed to <= 0.046 m so zero poke-through behind iron escutcheon!)
    { y: 2.66, rx: 0.055, rz: 0.043, h: 0.064, transX: 0.082, spinLen: 0.048, spinDrop: 0.024 },
    { y: 2.75, rx: 0.054, rz: 0.042, h: 0.066, transX: 0.082, spinLen: 0.044, spinDrop: 0.026 },
    { y: 2.84, rx: 0.053, rz: 0.042, h: 0.066, transX: 0.082, spinLen: 0.042, spinDrop: 0.026 },
    { y: 2.93, rx: 0.052, rz: 0.041, h: 0.066, transX: 0.082, spinLen: 0.042, spinDrop: 0.026 },
    { y: 3.02, rx: 0.052, rz: 0.041, h: 0.066, transX: 0.080, spinLen: 0.042, spinDrop: 0.026 },
    { y: 3.11, rx: 0.051, rz: 0.040, h: 0.066, transX: 0.078, spinLen: 0.044, spinDrop: 0.024 },
    { y: 3.20, rx: 0.050, rz: 0.040, h: 0.064, transX: 0.076, spinLen: 0.046, spinDrop: 0.020 },
    // 3 Cervical vertebrae (y = 3.295..3.475, clearly visible inside open front collar)
    { y: 3.295, rx: 0.052, rz: 0.038, h: 0.060, transX: 0.082, spinLen: 0.054, spinDrop: 0.014 },
    { y: 3.385, rx: 0.050, rz: 0.037, h: 0.060, transX: 0.080, spinLen: 0.046, spinDrop: 0.010 },
    { y: 3.475, rx: 0.047, rz: 0.036, h: 0.056, transX: 0.076, spinLen: 0.036, spinDrop: 0.008 },
  ];

  verts.forEach((v, idx) => {
    const zc = spineZ(v.y);
    const halfH = v.h * 0.5;
    // Anchor bottom of dark intervertebral disc solidly inside previous vertebra's top (4 mm overlap -> ZERO green air slits!)
    const prevTop = idx > 0 ? verts[idx - 1]!.y + verts[idx - 1]!.h * 0.5 - 0.004 : 2.295;
    const discY = Math.min(v.y - halfH - 0.014, prevTop);
    const rings: Vec3[][] = [
      ring([0, discY, spineZ(discY)], v.rx * 0.88, v.rz * 0.88, 5),
      ring([0, v.y - halfH, zc], v.rx * 1.04, v.rz * 1.04, 5),
      ring([0, v.y, zc], v.rx * 0.84, v.rz * 0.88, 5),
      ring([0, v.y + halfH, zc], v.rx * 1.04, v.rz * 1.04, 5),
    ];
    const ends = idx === 0 ? "first" : idx === verts.length - 1 ? "last" : "none";
    loft(
      m,
      rings,
      (r, s) => {
        if (r === 0) return NW.boneDark;
        if (s === 0 || s === 4 || s === 2) return NW.boneLit;
        return NW.bone;
      },
      ends,
    );

    // Sculpted carved dorsal spinous ridge (7 tris each, anatomical blunt crest!)
    boneRidge(
      m,
      [0, v.y + halfH * 0.12, zc - v.rz * 0.72],
      [0, v.y - v.spinDrop, zc - v.rz - v.spinLen],
      0.018,
      0.026,
      0.010,
      0.016,
      NW.boneLit,
      NW.boneDark,
    );

    // Lateral transverse processes on exposed lumbar & cervical vertebrae
    if (idx < 4 || idx >= 11) {
      for (const s of SIDES) {
        boneNub(
          m,
          [s * v.rx * 0.72, v.y, zc - 0.010],
          [s * v.transX, v.y + (idx >= 11 ? 0.008 : -0.004), zc - 0.022],
          0.013,
          0.015,
          NW.boneLit,
          NW.bone,
        );
      }
    }
  });
}

/** 3. Open Sculpted Ribcage: 7 pairs of curved carved ivory ribs framing the glowing Watch-Lantern. */
function buildRibcage(list: Part[]): void {
  const m = addMesh(list, "spine");

  interface RibSpec {
    yBack: number;
    yFront: number;
    halfW: number;
    gapX: number;
    zFront: number;
    h: number;
    th: number;
    tipLift: number;
  }

  const ribSpecs: readonly RibSpec[] = [
    { yBack: 3.21, yFront: 3.04, halfW: 0.415, gapX: 0.145, zFront: 0.275, h: 0.022, th: 0.012, tipLift: 0.015 },
    { yBack: 3.13, yFront: 2.95, halfW: 0.448, gapX: 0.165, zFront: 0.325, h: 0.023, th: 0.012, tipLift: 0.018 },
    { yBack: 3.04, yFront: 2.86, halfW: 0.466, gapX: 0.185, zFront: 0.355, h: 0.024, th: 0.013, tipLift: 0.016 },
    { yBack: 2.95, yFront: 2.76, halfW: 0.470, gapX: 0.195, zFront: 0.365, h: 0.024, th: 0.013, tipLift: 0.012 },
    { yBack: 2.86, yFront: 2.66, halfW: 0.456, gapX: 0.205, zFront: 0.355, h: 0.023, th: 0.012, tipLift: 0.005 },
    { yBack: 2.76, yFront: 2.57, halfW: 0.425, gapX: 0.235, zFront: 0.315, h: 0.021, th: 0.011, tipLift: -0.014 },
    { yBack: 2.66, yFront: 2.48, halfW: 0.382, gapX: 0.295, zFront: 0.245, h: 0.019, th: 0.010, tipLift: -0.030 },
  ];

  for (const spec of ribSpecs) {
    const zBack = spineZ(spec.yBack) - 0.012;
    const zCenter = (zBack + spec.zFront) * 0.5;
    const zRad = (spec.zFront - zBack) * 0.5;

    for (const s of SIDES) {
      const steps = 6;
      const pts: Vec3[] = [];
      const heights: number[] = [];
      const thicks: number[] = [];

      const endAngle = Math.asin(Math.min(0.92, spec.gapX / spec.halfW));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const ang = lerp(Math.PI * 0.96, endAngle, Math.pow(u, 0.96));
        const backDip = -0.044 * Math.sin(Math.PI * Math.min(1, u * 2.1)) * (1 - u);
        const x = s * Math.sin(ang) * spec.halfW;
        const z = zCenter + Math.cos(ang) * zRad + backDip;
        const dropCurve = Math.sin(u * Math.PI * 0.62) * 0.88 + u * 0.12;
        const curl = u > 0.75 ? spec.tipLift * ((u - 0.75) / 0.25) ** 2 : 0;
        const y = lerp(spec.yBack, spec.yFront, dropCurve) + curl;

        pts.push([x, y, z]);
        const taper = u < 0.14 ? lerp(0.76, 1.0, u / 0.14) : u > 0.76 ? lerp(1.0, 0.42, (u - 0.76) / 0.24) : 1.0;
        heights.push(spec.h * taper);
        thicks.push(spec.th * taper);
      }
      ribBlade(m, pts, heights, thicks, s);
    }
  }
}

/** 4. Smoothly Arched Stitched Dark-Leather Winged Shoulder Mantle, Clean Under-Gussets, High Open Collar, Rounded Rear Flaps, Seam Stitches & Brass Rivets. */
function buildYoke(list: Part[]): void {
  const m = addMesh(list, "spine");

  // Gracefully arched gothic leather cape rising smoothly into the collar walls (fills up=156..166, ±22..38 cm with zero hat-brim step!)
  const mantlePoint = (theta: number, rv: number): { p: Vec3; n: Vec3 } => {
    const sT = Math.sin(theta);
    const cT = Math.cos(theta);
    const s2 = sT * sT;
    const frontK = (cT + 1) * 0.5;

    // Continuous leather shoulder mantle tucking 5-6 cm seamlessly beneath both porcelain pauldron domes (zero neck-shoulder daylight gap!)
    const wingBoost = 1 + 0.06 * Math.pow(s2, 1.25);
    const hemX = 0.500 * sT * wingBoost;
    const collarX = 0.215 * sT;
    const x = lerp(hemX, collarX, Math.pow(rv, 0.88));

    // Z depth: front gorget (+0.205 m) drapes over rib 1, back (-0.238 m) clears headboard bars at Z_HB=-0.27
    const hemZ = cT >= 0 ? 0.205 * Math.pow(cT, 0.82) : -0.238 * Math.pow(-cT, 0.82);
    const collarZ = cT >= 0 ? 0.165 * cT : -0.155 * -cT;
    const z = lerp(hemZ, collarZ, Math.pow(rv, 0.88)) + 0.018 * rv;

    // Sweeps up cleanly under pauldron dome rims (y = 3.405 at sides, eliminating vertical white crescent shelf)
    const yFrontBack = lerp(3.225, 3.165, frontK);
    const hemY = lerp(yFrontBack, 3.405, Math.pow(s2, 1.45));
    const collarFrontBack = lerp(3.410, 3.320, Math.pow(frontK, 1.25));
    const collarY = lerp(collarFrontBack, 3.418, s2 * 0.85);
    const arch = 0.014 * Math.sin(Math.PI * Math.pow(rv, 0.72)) * (0.30 + 0.70 * s2);
    const y = lerp(hemY, collarY, Math.pow(rv, 0.82)) + arch;

    const n = norm([sT * 0.36, 0.82, cT * 0.44]);
    return { p: [x, y, z], n };
  };

  // A. Main smoothly arched shoulder gorget (closed 14-segment wrap-around x 3 radial rows)
  const segs = 14;
  const rows = 3;
  const mOuter: Vec3[][] = [];
  const mInner: Vec3[][] = [];
  for (let r = 0; r < rows; r++) {
    const rv = r / (rows - 1);
    const oRow: Vec3[] = [];
    const iRow: Vec3[] = [];
    for (let c = 0; c < segs; c++) {
      const theta = (c / segs) * TURN;
      const { p, n } = mantlePoint(theta, rv);
      const t = r === 0 ? 0.015 : 0.012;
      oRow.push([p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t]);
      iRow.push([p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t]);
    }
    mOuter.push(oRow);
    mInner.push(iRow);
  }
  thickShell(
    m,
    mOuter,
    mInner,
    (r) => (r === 0 ? NW.leatherRidge : NW.leather),
    NW.leatherDark,
    NW.leatherRidge,
    true,
  );

  // B. Under-mantle dark leather side gussets seated STRICTLY BELOW mantle underside (zero top poke-through!)
  for (const s of SIDES) {
    const gOuter: Vec3[][] = [];
    const gInner: Vec3[][] = [];
    const gRows = 3;
    const gCols = 3;
    for (let r = 0; r < gRows; r++) {
      const rv = r / (gRows - 1);
      const oRow: Vec3[] = [];
      const iRow: Vec3[] = [];
      for (let ci = 0; ci < gCols; ci++) {
        const c = s > 0 ? ci : gCols - 1 - ci;
        const cv = c / (gCols - 1);
        const theta = s * lerp(0.75, 2.25, cv);
        const sT = Math.sin(theta);
        const cT = Math.cos(theta);
        const x = sT * lerp(0.392, 0.422, rv);
        const z = cT * lerp(0.195, 0.210, rv) - 0.010;
        const lowDip = Math.sin(Math.PI * cv);
        const y = lerp(3.195 - 0.045 * lowDip, 3.275 + 0.045 * lowDip, rv);
        const n = norm([sT * 0.85, 0.20, cT * 0.48]);
        oRow.push([x + n[0] * 0.009, y + n[1] * 0.009, z + n[2] * 0.009]);
        iRow.push([x - n[0] * 0.009, y - n[1] * 0.009, z - n[2] * 0.009]);
      }
      gOuter.push(oRow);
      gInner.push(iRow);
    }
    thickShell(m, gOuter, gInner, NW.leatherDark, NW.leatherDark, NW.leather);
  }

  // C. Low Folded Leather Gorget Lip centered around JOINTS.neck (z = +0.036) cradling head's ribbed collar (zero double-collar clash!)
  const collarCols = 8;
  const collarRows = 2;
  const cOuter: Vec3[][] = [];
  const cInner: Vec3[][] = [];
  const openHalf = 0.42;
  for (let r = 0; r < collarRows; r++) {
    const rv = r / (collarRows - 1);
    const oRow: Vec3[] = [];
    const iRow: Vec3[] = [];
    for (let c = 0; c < collarCols; c++) {
      const cv = c / (collarCols - 1);
      const theta = lerp(openHalf, TURN - openHalf, cv);
      const sT = Math.sin(theta);
      const cT = Math.cos(theta);
      const backK = (1 - cT) * 0.5;

      const rx = lerp(0.226, 0.208, rv);
      const rz = lerp(0.214, 0.196, rv);
      const zOff = lerp(0.028, 0.036, rv);
      const x = sT * rx;
      const z = cT * rz + zOff;

      const yBase = lerp(3.320, 3.390, Math.pow(backK, 0.65));
      const yTop = lerp(3.395, 3.445, Math.pow(backK, 0.58));
      const y = lerp(yBase, yTop, rv);

      const n = norm([sT, 0.12, cT]);
      const t = 0.012;
      oRow.push([x + n[0] * t, y + n[1] * t, z + n[2] * t]);
      iRow.push([x - n[0] * t, y - n[1] * t, z - n[2] * t]);
    }
    cOuter.push(oRow);
    cInner.push(iRow);
  }
  thickShell(
    m,
    cOuter,
    cInner,
    (r) => (r === collarRows - 1 ? NW.leatherRidge : NW.leather),
    NW.leatherDark,
    NW.leatherRidge,
    false,
  );

  // D. Two Rounded Curved Rear Scapular Leather Flaps hugging upper back ribs cleanly (matches back.jpg!)
  for (const s of SIDES) {
    const fOuter: Vec3[][] = [];
    const fInner: Vec3[][] = [];
    const flapRows = 3;
    const flapCols = 4;
    for (let r = 0; r < flapRows; r++) {
      const rv = r / (flapRows - 1);
      const oRow: Vec3[] = [];
      const iRow: Vec3[] = [];
      for (let ci = 0; ci < flapCols; ci++) {
        const c = s > 0 ? flapCols - 1 - ci : ci;
        const cv = c / (flapCols - 1);
        const roundBottom = Math.sin(Math.PI * cv);
        const y = lerp(3.025 + (1 - roundBottom) * 0.055, 3.260, rv);
        const wShrink = lerp(0.55, 1.0, Math.pow(rv, 0.65));
        const xMid = 0.255;
        const halfSpan = 0.125 * wShrink;
        const x = s * lerp(xMid - halfSpan, xMid + halfSpan, cv);
        // Pulled forward 6-7 cm so rear scapular flaps sit cleanly in front of the Z_HB = -0.27 headboard bars!
        const z = lerp(-0.205, -0.232, rv) + 0.030 * Math.pow(cv - 0.35, 2);
        oRow.push([x, y, z - 0.008]);
        iRow.push([x, y, z + 0.008]);
      }
      fOuter.push(oRow);
      fInner.push(iRow);
    }
    thickShell(m, fOuter, fInner, NW.leather, NW.leatherDark, NW.leatherRidge);
  }

  // E. Four Bold Diagonal Whip-Stitched Panel Seams prominently across vaulted front & back shoulder slopes
  for (const s of SIDES) {
    for (const isBack of [false, true]) {
      const theta0 = isBack ? Math.PI - s * 0.56 : s * 0.50;
      const theta1 = isBack ? Math.PI - s * 0.86 : s * 0.84;
      const seamPts: Vec3[] = [];
      for (let i = 0; i <= 3; i++) {
        const k = i / 3;
        const { p, n } = mantlePoint(lerp(theta1, theta0, k), lerp(0.10, 0.88, k));
        seamPts.push([p[0] + n[0] * 0.016, p[1] + n[1] * 0.016, p[2] + n[2] * 0.016]);
      }
      tube(m, seamPts, [0.007, 0.008, 0.008, 0.007], NW.leatherDark, 3);
      for (let i = 0; i < 3; i++) {
        const mid = mix(seamPts[i]!, seamPts[i + 1]!, 0.5);
        const d = norm([seamPts[i + 1]![0] - seamPts[i]![0], seamPts[i + 1]![1] - seamPts[i]![1], seamPts[i + 1]![2] - seamPts[i]![2]]);
        const perp = norm(cross(d, [0, 1, 0]));
        const a: Vec3 = [mid[0] - perp[0] * 0.025, mid[1] - perp[1] * 0.025 + 0.006, mid[2] - perp[2] * 0.025];
        const b: Vec3 = [mid[0] + perp[0] * 0.025, mid[1] + perp[1] * 0.025 + 0.006, mid[2] + perp[2] * 0.025];
        tube(m, [a, b], [0.006, 0.006], NW.thread, 3);
      }
    }
  }

  // F. 16 Weathered Brass Rivets studded prominently along lower gorget, wing & back perimeter
  const rivetCount = 16;
  for (let i = 0; i < rivetCount; i++) {
    const theta = (i / rivetCount) * TURN;
    const { p, n } = mantlePoint(theta, 0.16);
    stud(m, [p[0] + n[0] * 0.015, p[1] + n[1] * 0.015, p[2] + n[2] * 0.015], n, 0.018, 0.013, NW.brass);
  }
}

/** 5. Ornate Hexagonal Glowing Amber Watch-Lantern suspended from JOINTS.lantern = [0, 3.24, 0.10]. */
function buildWatchLantern(list: Part[]): void {
  const metal = addMesh(list, "lantern", "plain");
  const glass = addMesh(list, "lantern", "weak");

  const lx = 0;
  const lz = 0.118;
  const hexTurn = Math.PI / 6; // Wide flat glass pane facing dead-forward (+z), matching front.jpg!

  // A. Bronze mounting strap anchored solidly into underside of front leather gorget via JOINTS.lantern [0, 3.24, 0.10]
  tube(
    metal,
    [
      [lx, 3.285, 0.125],
      [lx, 3.215, 0.122],
      [lx, 3.120, 0.118],
    ],
    [0.024, 0.022, 0.019],
    NW.bronze,
    4,
    0.55,
  );
  stud(metal, [lx, 3.165, 0.128], [0, 0, 1], 0.012, 0.010, NW.brass);

  // Heavy circular bronze suspension ring clearly exposed below front leather gorget (y = 3.03..3.13)
  const ringSegs = 7;
  const ringCy = 3.082;
  const ringR = 0.048;
  const ringPts: Vec3[] = Array.from({ length: ringSegs + 1 }, (_, i): Vec3 => {
    const a = (i / ringSegs) * TURN;
    return [lx + Math.sin(a) * ringR, ringCy + Math.cos(a) * ringR, lz];
  });
  tube(metal, ringPts, ringPts.map(() => 0.014), NW.patina, 4);

  // B. Tiered Hexagonal Bronze Crown Dome & Projecting Roof Cornice (y = 2.912..3.042)
  const crownProfile: readonly (readonly [number, number, Look])[] = [
    [2.912, 0.160, NW.bronze],
    [2.932, 0.178, NW.patina],
    [2.984, 0.114, NW.bronze],
    [3.014, 0.054, NW.patina],
    [3.042, 0.028, NW.brass],
  ];
  loft(
    metal,
    crownProfile.map(([y, r]) => ring([lx, y, lz], r, r, 6, hexTurn)),
    (r) => crownProfile[Math.min(r + 1, crownProfile.length - 1)]![2],
    "both",
  );

  // C. Glowing Hexagonal Amber Glass Core (crisp 6-facet lantern panes, lit: "weak" ONLY!)
  const hexGlassRing = (y: number, r: number): Vec3[] =>
    Array.from({ length: 6 }, (_, k): Vec3 => {
      const a0 = hexTurn + (k / 6) * TURN;
      return [lx + Math.sin(a0) * r, y, lz + Math.cos(a0) * r];
    });
  const glassSpec: readonly (readonly [number, number])[] = [
    [2.626, 0.132],
    [2.676, 0.148],
    [2.864, 0.148],
    [2.914, 0.132],
  ];
  loft(
    glass,
    glassSpec.map(([y, r]) => hexGlassRing(y, r)),
    (r, s) => {
      if (r === 0 || r === 2) return NW.amberSmoke;
      return s % 2 === 1 ? NW.amberCore : NW.amber;
    },
    "none",
  );

  // D. 6 Slender Vertical Bronze Cage Bars + Pointed Gothic Window Corner Spandrels (lit: "plain")
  for (let k = 0; k < 6; k++) {
    const a0 = hexTurn + (k / 6) * TURN;
    const a1 = hexTurn + ((k + 1) / 6) * TURN;
    const rBar = 0.156;
    const bx = lx + Math.sin(a0) * rBar;
    const bz = lz + Math.cos(a0) * rBar;
    tube(
      metal,
      [
        [bx, 2.616, bz],
        [bx, 2.926, bz],
      ],
      [0.014, 0.014],
      NW.bronze,
      4,
    );

    const rArch = 0.150;
    const c0: Vec3 = [lx + Math.sin(a0) * rArch, 0, lz + Math.cos(a0) * rArch];
    const c1: Vec3 = [lx + Math.sin(a1) * rArch, 0, lz + Math.cos(a1) * rArch];
    const m0 = mix(c0, c1, 0.36);
    const m1 = mix(c0, c1, 0.64);
    facet(metal, [c0[0], 2.914, c0[2]], [c0[0], 2.860, c0[2]], [m0[0], 2.914, m0[2]], NW.bronze);
    facet(metal, [c1[0], 2.914, c1[2]], [m1[0], 2.914, m1[2]], [c1[0], 2.860, c1[2]], NW.bronze);
    facet(metal, [c0[0], 2.628, c0[2]], [m0[0], 2.628, m0[2]], [c0[0], 2.676, c0[2]], NW.bronze);
    facet(metal, [c1[0], 2.628, c1[2]], [c1[0], 2.676, c1[2]], [m1[0], 2.628, m1[2]], NW.bronze);
  }

  // E. Stepped Hexagonal Bronze Base Bowl & Turned Finial Drop (y = 2.488..2.630)
  const baseProfile: readonly (readonly [number, number, Look])[] = [
    [2.488, 0.008, NW.bronze],
    [2.524, 0.028, NW.patina],
    [2.552, 0.022, NW.bronze],
    [2.596, 0.136, NW.bronze],
    [2.616, 0.176, NW.patina],
    [2.630, 0.160, NW.bronze],
  ];
  loft(
    metal,
    baseProfile.map(([y, r]) => ring([lx, y, lz], r, r, 6, hexTurn)),
    (r) => baseProfile[Math.min(r + 1, baseProfile.length - 1)]![2],
    "both",
  );
}

export function buildTorso(list: Part[]): void {
  buildPelvis(list);
  buildSpine(list);
  buildRibcage(list);
  buildYoke(list);
  buildWatchLantern(list);
}
