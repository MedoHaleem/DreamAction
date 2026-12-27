import {
  blend,
  cross,
  FINE_STROKES,
  norm,
  type PaintMesh,
  type Rgb,
  Skin,
  type Vec3,
} from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Part } from "../../arena/creatures/rig";
import { type Coat, dot, hull, mid, minus, plate, plus, rings, tube } from "./stoker-forge";
import { addMesh, JOINTS, UNCOUPLED } from "./stoker-second-kit";

/**
 * Form 2 of The Stoker ("The Uncoupled Engine") — Weapons:
 *  1. Clinker-Hook Halberd (`u_halberd`): 4.10 m riveted black-iron shaft grounded at y = 0.00,
 *     muted dark-bronze collars & socket medallions (plain, never amber), slender dark-iron
 *     locomotive spear tip, sweeping ~64 cm curved notched crescent axe blade in unified dark
 *     rusted iron, sturdy 4–5 cm 3D Bezier-swept forged iron clinker hooks with glowing ember-red
 *     inner cutting edges & heated tips (`lit: "threat"`), and curved dark rusted-iron inner barb.
 *  2. Chained Coupling-Head Flail (`u_flailChain`, `u_flailHead`): 6 brutal heavy interlocking
 *     hexagonal-bar iron chain links (`barR = 0.0245 m`) hanging from `JOINTS.handR` / `flailChain`
 *     to a faceted octagonal locomotive coupling mace head with dark-bronze collars, 4 copper exhaust
 *     nubs, 4 radial spikes, bottom spike clear of floor, and delicate hairline irregular molten
 *     veins (`lit: "threat"`).
 */

export const WEAPONS_BONES: readonly Bone[] = [
  { name: "u_halberd", parent: "u_handL", at: JOINTS.halberd },
  { name: "u_flailChain", parent: "u_handR", at: JOINTS.flailChain },
  { name: "u_flailHead", parent: "u_flailChain", at: JOINTS.flailHead },
];

const HASH = ([x, y, z]: Vec3, seed = 0): number => {
  const v =
    Math.sin(
      Math.round(x * 57) * 12.9898 +
        Math.round(y * 57) * 78.233 +
        Math.round(z * 57) * 37.719 +
        seed * 4.3,
    ) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Directional metal coat with FINE_STROKES and smooth continuous rust patina (no binary
 * per-quad rust cliffs that cause alternating dark/brown striping on long plates or blades).
 */
function metalCoat(
  base: Rgb,
  lit: Rgb,
  dark: Rgb,
  id: number,
  { rust = 0, grain = 0.06, seed = 0 }: { rust?: number; grain?: number; seed?: number } = {},
): Coat {
  const rustCol = UNCOUPLED.rust.color;
  return (at, facing) => {
    const h = HASH(at, seed);
    const v = Math.min(
      1,
      Math.max(0, 0.44 + facing[1] * 0.22 + Math.abs(facing[2]) * 0.08 + facing[2] * 0.03 + (h - 0.5) * grain),
    );
    let color = v < 0.5 ? blend(dark, base, v * 2) : blend(base, lit, (v - 0.5) * 2);
    if (rust > 0) {
      // Smooth continuous warm rust patina without harsh face-to-face colour jumps
      const rustMix = rust * (0.65 + 0.35 * h);
      color = blend(color, rustCol, rustMix);
    }
    return { color, skin: Skin.plaster, map: FINE_STROKES, id };
  };
}

/** Threat-glowing coat for white-hot / ember-red forged hook inner edges and hairline molten veins (`lit: "threat"`). */
function threatCoat(hotRatio: number, id: number): Coat {
  const core = UNCOUPLED.emberHot.color;
  const edge = UNCOUPLED.ember.color;
  const deep = UNCOUPLED.emberDark.color;
  return (at, facing) => {
    const h = HASH(at, 19);
    const t = Math.min(1, Math.max(0, hotRatio + facing[1] * 0.1 + (h - 0.5) * 0.12));
    const color = t < 0.35 ? blend(deep, edge, t / 0.35) : blend(edge, core, (t - 0.35) / 0.65);
    return { color, skin: Skin.plaster, map: FINE_STROKES, id };
  };
}

/** Tiny 4-sided pyramid rivet stud (4 tris) — keeps total triangle count crisp under budget. */
function stud(mesh: PaintMesh, at: Vec3, out: Vec3, r: number, h: number, coat: Coat): void {
  const n = norm(out);
  const ref: Vec3 = Math.abs(n[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
  const u = norm(cross(ref, n));
  const v = cross(n, u);
  const tip = plus(at, n, h);
  const b0 = plus(at, u, r);
  const b1 = plus(at, v, r);
  const b2 = plus(at, u, -r);
  const b3 = plus(at, v, -r);
  const look = coat(tip, n);
  facet(mesh, b0, b1, tip, look);
  facet(mesh, b1, b2, tip, look);
  facet(mesh, b2, b3, tip, look);
  facet(mesh, b3, b0, tip, look);
}

/** Evaluates a 2D cubic Bezier curve at parameter `t` in `[0, 1]`. */
function cubic2(
  p0: readonly [number, number],
  p1: readonly [number, number],
  p2: readonly [number, number],
  p3: readonly [number, number],
  t: number,
): readonly [number, number] {
  const u = 1 - t;
  const [b0, b1, b2, b3] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [
    b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
    b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
  ];
}

/**
 * Closed forged chain link: sweeps a 6-sided hexagonal prism around a 6-vertex heavy locomotive
 * oval loop in either XY (`yaw90 = false`) or YZ (`yaw90 = true`). Exact mitered corners, CCW outward.
 * 6 segments * 6 sides * 2 tris = 72 tris per link.
 */
function chainLink(
  mesh: PaintMesh,
  center: Vec3,
  hh: number,
  hw: number,
  barR: number,
  yaw90: boolean,
  coat: Coat,
): void {
  const e1: Vec3 = yaw90 ? [0, 0, 1] : [1, 0, 0];
  const e2: Vec3 = [0, 1, 0];
  const nPlane = cross(e1, e2); // +Z when XY, -X when YZ

  const shoulder = hh * 0.66;
  const local: readonly (readonly [number, number])[] = [
    [0, hh],
    [-hw, shoulder],
    [-hw, -shoulder],
    [0, -hh],
    [hw, -shoulder],
    [hw, shoulder],
  ];
  const pts: Vec3[] = local.map(([u, v]) => plus(plus(center, e1, u), e2, v));
  const m = pts.length;
  const sides = 6;

  const outDirs: Vec3[] = pts.map((_, i) => {
    const prev = pts[(i - 1 + m) % m]!;
    const curr = pts[i]!;
    const next = pts[(i + 1) % m]!;
    const tIn = norm(minus(curr, prev));
    const tOut = norm(minus(next, curr));
    const oIn = cross(tIn, nPlane);
    const oOut = cross(tOut, nPlane);
    const avg = norm(plus(oIn, oOut));
    const miter = Math.min(1.22, 1 / Math.max(0.75, dot(avg, oIn)));
    return [avg[0] * miter, avg[1] * miter, avg[2] * miter] as Vec3;
  });

  const ringPts: Vec3[][] = pts.map((p, i) => {
    const o = outDirs[i]!;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const a = (s / sides) * Math.PI * 2 + Math.PI / 6;
      const c = Math.cos(a) * barR;
      const sn = Math.sin(a) * barR;
      return [p[0] + o[0] * c + nPlane[0] * sn, p[1] + o[1] * c + nPlane[1] * sn, p[2] + o[2] * c + nPlane[2] * sn];
    });
  });

  for (let i = 0; i < m; i++) {
    const rA = ringPts[i]!;
    const rB = ringPts[(i + 1) % m]!;
    for (let s = 0; s < sides; s++) {
      const s2 = (s + 1) % sides;
      plate(mesh, [rA[s]!, rB[s]!, rB[s2]!, rA[s2]!], coat);
    }
  }
}

interface BladeStation {
  /** Back/inner edge point in XY plane. */
  back: readonly [number, number];
  /** Explicit central bevel ridge point in XY plane (keeps bevel faces smooth and planar across notches!). */
  ridge: readonly [number, number];
  /** Sharp cutting/outer edge point in XY plane. */
  edge: readonly [number, number];
  /** Half-thickness at the central ridge (metres). */
  ridgeZ: number;
}

/**
 * Lofted double-beveled forged blade in XY plane centered at `cz`.
 * Uses an explicit smooth central `ridge` spine so bevel faces stay planar and evenly shaded
 * across blade notches without harsh diagonal fold creases.
 */
function loftBlade(
  mesh: PaintMesh,
  cz: number,
  stations: readonly BladeStation[],
  coat: Coat,
  { tip, capStart = true, capEnd = false }: { tip?: readonly [number, number]; capStart?: boolean; capEnd?: boolean } = {},
): void {
  const rings4: Vec3[][] = stations.map(({ back, ridge, edge, ridgeZ }) => [
    [back[0], back[1], cz],
    [ridge[0], ridge[1], cz + ridgeZ],
    [edge[0], edge[1], cz],
    [ridge[0], ridge[1], cz - ridgeZ],
  ]);

  const [b0, e0] = [stations[0]!.back, stations[0]!.edge];
  const b1 = stations[1]!.back;
  const crossZ = (e0[0] - b0[0]) * (b1[1] - b0[1]) - (e0[1] - b0[1]) * (b1[0] - b0[0]);
  const flip = crossZ < 0;

  for (let i = 0; i < rings4.length - 1; i++) {
    const rA = rings4[i]!;
    const rB = rings4[i + 1]!;
    for (let s = 0; s < 4; s++) {
      const s2 = (s + 1) % 4;
      const quad = flip ? [rA[s]!, rB[s]!, rB[s2]!, rA[s2]!] : [rA[s]!, rA[s2]!, rB[s2]!, rB[s]!];
      plate(mesh, quad, coat);
    }
  }

  if (capStart) {
    const r0 = rings4[0]!;
    plate(mesh, flip ? [...r0].reverse() : r0, coat);
  }
  if (tip) {
    const last = rings4.at(-1)!;
    const pTip: Vec3 = [tip[0], tip[1], cz];
    for (let s = 0; s < 4; s++) {
      const s2 = (s + 1) % 4;
      plate(mesh, flip ? [last[s]!, pTip, last[s2]!] : [last[s]!, last[s2]!, pTip], coat);
    }
  } else if (capEnd) {
    const last = rings4.at(-1)!;
    plate(mesh, flip ? last : [...last].reverse(), coat);
  }
}

interface HookStation {
  /** Outer convex heavy forged dark-iron spine back (XY). */
  spine: readonly [number, number];
  /** Exact non-overlapping bevel seam between dark rusted-iron spine and glowing inner cutting edge (XY). */
  seam: readonly [number, number];
  /** Razor-sharp inner concave glowing ember-red cutting edge (XY). */
  hotEdge: readonly [number, number];
  /** Half-thickness (Z) of the sturdy chamfered outer iron spine back (~0.011–0.016 m => 2.2–3.2 cm). */
  spineZ: number;
  /** Half-thickness (Z) at the central forged ridge (~0.020–0.027 m => 4.0–5.4 cm solid 3D forged depth!). */
  ridgeZ: number;
}

/**
 * Heavy 4–5 cm Z-depth 3D forged clinker hook cleanly partitioned along `seam`:
 *  - `plain` thick beveled dark rusted-iron outer spine & body (`spB -> spF` blunt outer forged back +
 *    `spF -> smF` & `smB -> spB` full 3D shaded iron flanks), giving unmistakable metallic mass in
 *    front, back, side, and 3/4 views.
 *  - `hot` glowing ember-red beveled inner curved cutting edge & heated downward talon tip (`lit: "threat"`),
 *    sharing the exact `seam` vertices with ZERO overlap and ZERO z-fighting!
 */
function forgeClinkerHook(
  plainMesh: PaintMesh,
  hotMesh: PaintMesh,
  cz: number,
  stations: readonly HookStation[],
  hotTip: readonly [number, number],
  ironCoat: Coat,
  emberCoat: Coat,
  tipCoat: Coat,
): void {
  const s0 = stations[0]!;
  const s1 = stations[1]!;
  const crossZ =
    (s0.hotEdge[0] - s0.spine[0]) * (s1.spine[1] - s0.spine[1]) -
    (s0.hotEdge[1] - s0.spine[1]) * (s1.spine[0] - s0.spine[0]);
  const flip = crossZ < 0;

  const quadOut = (mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, coat: Coat): void => {
    plate(mesh, flip ? [a, d, c, b] : [a, b, c, d], coat);
  };
  const triOut = (mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, coat: Coat): void => {
    plate(mesh, flip ? [a, c, b] : [a, b, c], coat);
  };

  type RingV = { spF: Vec3; spB: Vec3; smF: Vec3; smB: Vec3; ed: Vec3 };
  const ringsV: RingV[] = stations.map(({ spine, seam, hotEdge, spineZ, ridgeZ }) => ({
    spF: [spine[0], spine[1], cz + spineZ],
    spB: [spine[0], spine[1], cz - spineZ],
    smF: [seam[0], seam[1], cz + ridgeZ],
    smB: [seam[0], seam[1], cz - ridgeZ],
    ed: [hotEdge[0], hotEdge[1], cz],
  }));

  for (let i = 0; i < ringsV.length - 1; i++) {
    const a = ringsV[i]!;
    const b = ringsV[i + 1]!;
    const segHot = i >= ringsV.length - 4 ? tipCoat : emberCoat;
    // Sturdy 4–5 cm thick 3D dark rusted-iron outer spine (back ridge + front/back forged flanks)
    quadOut(plainMesh, a.spB, a.spF, b.spF, b.spB, ironCoat);
    quadOut(plainMesh, a.spF, a.smF, b.smF, b.spF, ironCoat);
    quadOut(plainMesh, a.smB, a.spB, b.spB, b.smB, ironCoat);
    // Glowing ember-red beveled inner curved cutting edge (`lit: "threat"`)
    quadOut(hotMesh, a.smF, a.ed, b.ed, b.smF, segHot);
    quadOut(hotMesh, a.ed, a.smB, b.smB, b.ed, segHot);
  }

  const r0 = ringsV[0]!;
  quadOut(plainMesh, r0.spF, r0.spB, r0.smB, r0.smF, ironCoat);
  triOut(hotMesh, r0.smF, r0.smB, r0.ed, emberCoat);

  // Taper final station smoothly into a glowing white-hot/ember-red talon tip
  const last = ringsV.at(-1)!;
  const pTip: Vec3 = [hotTip[0], hotTip[1], cz];
  triOut(hotMesh, last.spB, last.spF, pTip, tipCoat);
  triOut(hotMesh, last.spF, last.smF, pTip, tipCoat);
  triOut(hotMesh, last.smF, last.ed, pTip, tipCoat);
  triOut(hotMesh, last.ed, last.smB, pTip, tipCoat);
  triOut(hotMesh, last.smB, last.spB, pTip, tipCoat);
}

/** Delicate raised hairline molten vein on a planar facet (`lit: "threat"`). */
function moltenVein(
  mesh: PaintMesh,
  path: readonly Vec3[],
  normal: Vec3,
  width: number,
  lift: number,
  coat: Coat,
): void {
  const n = norm(normal);
  const lifted = path.map((p) => plus(p, n, lift));
  const leftPts: Vec3[] = [];
  const rightPts: Vec3[] = [];
  for (let i = 0; i < lifted.length; i++) {
    const prev = lifted[Math.max(0, i - 1)]!;
    const next = lifted[Math.min(lifted.length - 1, i + 1)]!;
    const tang = norm(minus(next, prev));
    const side = norm(cross(n, tang));
    const taper = i === 0 || i === lifted.length - 1 ? 0.24 : 0.78 + 0.34 * ((i * 7) % 3) * 0.5;
    leftPts.push(plus(lifted[i]!, side, width * taper));
    rightPts.push(plus(lifted[i]!, side, -width * taper));
  }
  for (let i = 0; i < lifted.length - 1; i++) {
    plate(mesh, [leftPts[i]!, rightPts[i]!, rightPts[i + 1]!, leftPts[i + 1]!], coat);
  }
}

/** Swept pipe along a 3D polyline with crisp faceted corners. */
function bentPipe(mesh: PaintMesh, pts: readonly Vec3[], r: number, sides: number, coat: Coat): void {
  const pipeRings: Vec3[][] = [];
  let prevU: Vec3 | null = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const d = norm(minus(b, a));
    const seed: Vec3 = prevU ?? (Math.abs(d[2]) > 0.85 ? [0, 1, 0] : [0, 0, 1]);
    const v = norm(plus(seed, d, -dot(seed, d)));
    const u = cross(d, v);
    prevU = v;
    const p = pts[i]!;
    pipeRings.push(
      Array.from({ length: sides }, (_, s): Vec3 => {
        const ang = (s / sides) * Math.PI * 2;
        return plus(plus(p, u, Math.sin(ang) * r), v, Math.cos(ang) * r);
      }),
    );
  }
  hull(mesh, pipeRings, coat, "none");
}

/** Chamfered octagonal ring collar around a vertical axis. */
function collarRing(
  mesh: PaintMesh,
  cx: number,
  cz: number,
  y0: number,
  y1: number,
  rIn: number,
  rOut: number,
  coat: Coat,
  { sides = 8, sharp = false } = {},
): void {
  if (sharp) {
    tube(
      mesh,
      [cx, y0, cz],
      [cx, y1, cz],
      [
        { k: 0, w: rIn },
        { k: 0.5, w: rOut },
        { k: 1, w: rIn },
      ],
      coat,
      { sides, turn: Math.PI / sides, ends: "none" },
    );
    return;
  }
  const bev = Math.min(0.012, (y1 - y0) * 0.24);
  tube(
    mesh,
    [cx, y0, cz],
    [cx, y1, cz],
    [
      { k: 0, w: rIn },
      { k: bev / (y1 - y0), w: rOut },
      { k: 1 - bev / (y1 - y0), w: rOut },
      { k: 1, w: rIn },
    ],
    coat,
    { sides, turn: Math.PI / sides, ends: "none" },
  );
}

/** Decorative muted dark-bronze boss medallion (`lit: "plain"` — NEVER amber glow). */
function bronzeMedallion(
  mesh: PaintMesh,
  at: Vec3,
  out: Vec3,
  rOuter: number,
  depth: number,
  bronzeCoat: Coat,
  rimCoat: Coat,
): void {
  const n = norm(out);
  const p0 = plus(at, n, -0.004);
  const p1 = plus(at, n, depth * 0.55);
  const p2 = plus(at, n, depth);
  const hint: Vec3 = Math.abs(n[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0];
  tube(mesh, p0, p1, [{ k: 0, w: rOuter * 1.12 }, { k: 1, w: rOuter }], rimCoat, { sides: 6, hint, ends: "none" });
  tube(mesh, p1, p2, [{ k: 0, w: rOuter * 0.86 }, { k: 1, w: rOuter * 0.42 }], bronzeCoat, { sides: 6, hint, ends: "last" });
}

// ---------- Weapon 1: Clinker-Hook Halberd (`u_halberd`) ----------

function buildHalberd(list: Part[]): void {
  const plain = addMesh(list, "u_halberd", "plain");
  const hot = addMesh(list, "u_halberd", "threat");

  // Unified dark rusted forged iron across shaft, socket, hook spines, notched axe fluke & rear barb
  // (smooth continuous warm rust patina — ZERO alternating dark/rust/grey diagonal bands!)
  const ironBody = metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.ironDark.color, plain.freshId(), {
    rust: 0.14,
    grain: 0.05,
    seed: 11,
  });
  const ironForgedBlade = metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.ironDark.color, plain.freshId(), {
    rust: 0.24,
    grain: 0.03,
    seed: 23,
  });
  const ironHookSpine = metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.ironDark.color, plain.freshId(), {
    rust: 0.28,
    grain: 0.04,
    seed: 29,
  });
  const ironDark = metalCoat(UNCOUPLED.ironDark.color, UNCOUPLED.iron.color, UNCOUPLED.soot.color, plain.freshId(), {
    rust: 0.12,
    grain: 0.04,
    seed: 31,
  });
  const bronze = metalCoat(UNCOUPLED.brass.color, UNCOUPLED.brassLit.color, UNCOUPLED.brassDark.color, plain.freshId(), { seed: 41 });
  const bronzeDark = metalCoat(UNCOUPLED.brassDark.color, UNCOUPLED.brass.color, UNCOUPLED.ironDark.color, plain.freshId(), { seed: 47 });
  const emberEdge = threatCoat(0.58, hot.freshId());
  const emberTip = threatCoat(0.88, hot.freshId());

  const [cx, cy, cz] = JOINTS.halberd; // x = +1.43, y = 2.12, z = +0.16

  // 1. Grounded conical beveled dark rusted-iron butt spike (tip touches y = 0.000 cleanly!)
  tube(
    plain,
    [cx, 0.0, cz],
    [cx, 0.195, cz],
    [
      { k: 0.0, w: 0.003 },
      { k: 0.58, w: 0.072 },
      { k: 0.86, w: 0.062 },
      { k: 1.0, w: 0.048 },
    ],
    ironForgedBlade,
    { sides: 8, turn: Math.PI / 8, ends: "none" },
  );

  // 2. Clean 8-sided black riveted iron shaft (y = 0.18..3.28)
  tube(
    plain,
    [cx, 0.18, cz],
    [cx, 3.28, cz],
    [
      { k: 0.0, w: 0.047 },
      { k: 0.5, w: 0.047 },
      { k: 1.0, w: 0.049 },
    ],
    ironBody,
    { sides: 8, turn: Math.PI / 8, ends: "none" },
  );

  // 3. Muted dark-bronze shaft collars flanking JOINTS.halberd (y = 2.12) cleanly
  collarRing(plain, cx, cz, 0.185, 0.245, 0.046, 0.060, bronze);
  collarRing(plain, cx, cz, cy - 0.30, cy - 0.24, 0.046, 0.059, bronze);
  collarRing(plain, cx, cz, cy + 0.24, cy + 0.30, 0.046, 0.059, bronze);
  collarRing(plain, cx, cz, 3.21, 3.28, 0.047, 0.074, bronze);
  collarRing(plain, cx, cz, 3.55, 3.605, 0.044, 0.066, bronze);

  // Subtle dark-iron riveted shaft bands
  collarRing(plain, cx, cz, 1.08, 1.13, 0.046, 0.056, ironDark, { sharp: true });
  collarRing(plain, cx, cz, 2.78, 2.83, 0.046, 0.056, ironDark, { sharp: true });

  // 4. Heavy riveted faceted iron socket block (y = 3.26..3.57)
  tube(
    plain,
    [cx, 3.26, cz],
    [cx, 3.57, cz],
    [
      { k: 0.0, w: 0.070, d: 0.066 },
      { k: 0.15, w: 0.078, d: 0.072 },
      { k: 0.85, w: 0.078, d: 0.072 },
      { k: 1.0, w: 0.068, d: 0.062 },
    ],
    ironBody,
    { sides: 4, cut: 0.018, ends: "both" },
  );

  // Muted dark-bronze decorative socket medallions front & back (`lit: "plain"` — NO amber glow!)
  bronzeMedallion(plain, [cx, 3.415, cz + 0.072], [0, 0, 1], 0.040, 0.020, bronze, bronzeDark);
  bronzeMedallion(plain, [cx, 3.415, cz - 0.072], [0, 0, -1], 0.040, 0.020, bronze, bronzeDark);

  // Socket corner rivets (front & back)
  for (const sz of [-1, 1] as const) {
    for (const sx of [-1, 1] as const) {
      for (const ry of [3.315, 3.515]) {
        stud(plain, [cx + sx * 0.050, ry, cz + sz * 0.072], [0, 0, sz], 0.010, 0.009, bronzeDark);
      }
    }
  }

  // 5. Tall slender narrow-beveled central dark rusted-iron locomotive spear tip (y = 3.58..4.100)
  const spearRings: Vec3[][] = [
    [
      [cx + 0.036, 3.58, cz],
      [cx, 3.58, cz + 0.022],
      [cx - 0.036, 3.58, cz],
      [cx, 3.58, cz - 0.022],
    ],
    [
      [cx + 0.068, 3.69, cz],
      [cx, 3.69, cz + 0.030],
      [cx - 0.068, 3.69, cz],
      [cx, 3.69, cz - 0.030],
    ],
    [
      [cx + 0.038, 3.89, cz],
      [cx, 3.89, cz + 0.018],
      [cx - 0.038, 3.89, cz],
      [cx, 3.89, cz - 0.018],
    ],
  ];
  hull(plain, spearRings, ironForgedBlade, "none");
  const spearTip: Vec3 = [cx, 4.10, cz];
  const topRing = spearRings.at(-1)!;
  for (let i = 0; i < 4; i++) {
    plate(plain, [topRing[i]!, topRing[(i + 1) % 4]!, spearTip], ironForgedBlade);
  }

  // 6. Outer (+x) Sweeping ~64 cm Curved Crescent Notched Axe Blade in Unified Dark Rusted Iron (y = 2.96..3.60)
  tube(
    plain,
    [cx + 0.066, 3.33, cz],
    [cx + 0.066, 3.55, cz],
    [
      { k: 0, w: 0.044, d: 0.040 },
      { k: 0.5, w: 0.056, d: 0.044 },
      { k: 1, w: 0.044, d: 0.040 },
    ],
    bronzeDark,
    { sides: 4, ends: "both" },
  );

  // Smooth monotonic central bevel ridge keeps front & back facets planar and uniformly dark-iron shaded across the notch
  const outerAxeFluke: BladeStation[] = [
    { back: [cx + 0.055, 3.60], ridge: [cx + 0.125, 3.59], edge: [cx + 0.220, 3.57], ridgeZ: 0.028 },
    { back: [cx + 0.055, 3.47], ridge: [cx + 0.128, 3.47], edge: [cx + 0.270, 3.46], ridgeZ: 0.029 },
    { back: [cx + 0.058, 3.35], ridge: [cx + 0.130, 3.35], edge: [cx + 0.215, 3.34], ridgeZ: 0.027 },
    { back: [cx + 0.075, 3.23], ridge: [cx + 0.145, 3.22], edge: [cx + 0.268, 3.20], ridgeZ: 0.026 },
    { back: [cx + 0.115, 3.10], ridge: [cx + 0.175, 3.09], edge: [cx + 0.268, 3.07], ridgeZ: 0.021 },
    { back: [cx + 0.170, 3.02], ridge: [cx + 0.218, 3.015], edge: [cx + 0.270, 3.01], ridgeZ: 0.015 },
  ];
  loftBlade(plain, cz, outerAxeFluke, ironForgedBlade, { tip: [cx + 0.270, 2.96], capStart: true });

  // 7. Heavy 3D Outer (+x) Clinker Hook: thick 4–5 cm beveled dark rusted-iron outer spine (`lit: "plain"`)
  //    + glowing ember-red beveled inner curved cutting edge & heated tip (`lit: "threat"`), 13 smooth Bezier stations!
  const outerN = 12;
  const outerHookStations: HookStation[] = Array.from({ length: outerN + 1 }, (_, i) => {
    const t = i / outerN;
    const spine = cubic2([cx + 0.160, 3.50], [cx + 0.205, 4.02], [cx + 0.455, 4.00], [cx + 0.388, 3.51], t);
    const hotEdge = cubic2([cx + 0.068, 3.55], [cx + 0.135, 3.91], [cx + 0.382, 3.90], [cx + 0.358, 3.51], t);
    // 56% sturdy dark rusted-iron outer spine, 44% beveled glowing ember-red inner cutting edge
    const seam: readonly [number, number] = [
      spine[0] + (hotEdge[0] - spine[0]) * 0.56,
      spine[1] + (hotEdge[1] - spine[1]) * 0.56,
    ];
    // Sturdy 4.0–5.4 cm total Z-depth (ridgeZ = 0.027..0.020 m; spineZ = 0.016..0.011 m)
    const ridgeZ = 0.027 - 0.007 * t * t;
    const spineZ = ridgeZ * 0.58;
    return { spine, seam, hotEdge, spineZ, ridgeZ };
  });
  forgeClinkerHook(plain, hot, cz, outerHookStations, [cx + 0.368, 3.41], ironHookSpine, emberEdge, emberTip);

  // 8. Heavy 3D Inner (-x) Clinker Prong: thick 4–5 cm beveled dark rusted-iron outer spine (`lit: "plain"`)
  //    + glowing ember-red beveled inner curved cutting edge & heated tip (`lit: "threat"`), 11 smooth Bezier stations!
  const innerN = 10;
  const innerHookStations: HookStation[] = Array.from({ length: innerN + 1 }, (_, i) => {
    const t = i / innerN;
    const spine = cubic2([cx - 0.125, 3.54], [cx - 0.155, 4.00], [cx - 0.345, 3.98], [cx - 0.286, 3.55], t);
    const hotEdge = cubic2([cx - 0.062, 3.56], [cx - 0.112, 3.90], [cx - 0.290, 3.89], [cx - 0.260, 3.55], t);
    const seam: readonly [number, number] = [
      spine[0] + (hotEdge[0] - spine[0]) * 0.56,
      spine[1] + (hotEdge[1] - spine[1]) * 0.56,
    ];
    const ridgeZ = 0.025 - 0.006 * t * t;
    const spineZ = ridgeZ * 0.58;
    return { spine, seam, hotEdge, spineZ, ridgeZ };
  });
  forgeClinkerHook(plain, hot, cz, innerHookStations, [cx - 0.270, 3.46], ironHookSpine, emberEdge, emberTip);

  // 9. Stronger Inner/Rear Forged Dark Rusted-Iron Hook Spike with unified smooth bevel ridge
  const innerHookSpike: BladeStation[] = [
    { back: [cx - 0.062, 3.48], ridge: [cx - 0.098, 3.49], edge: [cx - 0.145, 3.50], ridgeZ: 0.025 },
    { back: [cx - 0.062, 3.38], ridge: [cx - 0.128, 3.41], edge: [cx - 0.215, 3.45], ridgeZ: 0.023 },
    { back: [cx - 0.125, 3.35], ridge: [cx - 0.184, 3.37], edge: [cx - 0.256, 3.39], ridgeZ: 0.019 },
    { back: [cx - 0.190, 3.31], ridge: [cx - 0.226, 3.31], edge: [cx - 0.268, 3.31], ridgeZ: 0.014 },
  ];
  loftBlade(plain, cz, innerHookSpike, ironForgedBlade, { tip: [cx - 0.265, 3.21], capStart: true });
}

// ---------- Weapon 2: Chained Locomotive Coupling-Head Flail (`u_flailChain`, `u_flailHead`) ----------

function buildFlail(list: Part[]): void {
  const chainMesh = addMesh(list, "u_flailChain", "plain");
  const headPlain = addMesh(list, "u_flailHead", "plain");
  const headHot = addMesh(list, "u_flailHead", "threat");

  const chainIron = metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.ironDark.color, chainMesh.freshId(), { rust: 0.16, seed: 61 });
  const headIron = metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.ironDark.color, headPlain.freshId(), { rust: 0.22, seed: 71 });
  const spikeIron = metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.ironDark.color, headPlain.freshId(), { rust: 0.14, seed: 79 });
  const bronze = metalCoat(UNCOUPLED.brass.color, UNCOUPLED.brassLit.color, UNCOUPLED.brassDark.color, headPlain.freshId(), { seed: 83 });
  const bronzeDark = metalCoat(UNCOUPLED.brassDark.color, UNCOUPLED.brass.color, UNCOUPLED.ironDark.color, headPlain.freshId(), { seed: 89 });
  const copper = metalCoat(UNCOUPLED.copper.color, UNCOUPLED.copperLit.color, UNCOUPLED.copperDark.color, headPlain.freshId(), { seed: 97 });
  const molten = threatCoat(0.74, headHot.freshId());

  const [chainX, chainY, chainZ] = JOINTS.flailChain; // [-1.02, 1.48, 0.06]
  const [fx, fy, fz] = JOINTS.flailHead; // [-1.02, 0.68, 0.06]

  // 1. Six brutal, heavy interlocking forged-iron hexagonal-bar chain links (`barR = 0.0245 m`)
  const pitch = 0.118;
  const hh = 0.081;
  const hw = 0.044;
  const barR = 0.0245;
  const topOuterY = chainY + 0.065; // 1.545 m, cleanly inside JOINTS.handR (1.54 m)
  const topLinkCenterY = topOuterY - (hh + barR); // 1.4395 m
  for (let i = 0; i < 6; i++) {
    const yc = topLinkCenterY - i * pitch;
    chainLink(chainMesh, [chainX, yc, chainZ], hh, hw, barR, i % 2 === 1, chainIron);
  }

  const yOff = fy - 0.62; // +0.06 m

  // 2. Heavy Forged Coupling-Head Bail Arch (XY plane, r = 0.021 m matching the brutal chain!)
  bentPipe(
    headPlain,
    [
      [fx - 0.068, 0.678 + yOff, fz],
      [fx - 0.056, 0.736 + yOff, fz],
      [fx, 0.752 + yOff, fz],
      [fx + 0.056, 0.736 + yOff, fz],
      [fx + 0.068, 0.678 + yOff, fz],
    ],
    0.021,
    5,
    headIron,
  );

  // 3. Tapered dark-iron top cap & muted dark-bronze upper collar
  tube(
    headPlain,
    [fx, 0.654 + yOff, fz],
    [fx, 0.690 + yOff, fz],
    [
      { k: 0, w: 0.118 },
      { k: 1, w: 0.094 },
    ],
    headIron,
    { sides: 8, turn: Math.PI / 8, ends: "last" },
  );
  collarRing(headPlain, fx, fz, 0.622 + yOff, 0.664 + yOff, 0.112, 0.152, bronze);

  // 4. Heavy faceted octagonal dark-iron locomotive coupling head body (r = 0.166)
  const bodySections = [
    { k: 0.0, w: 0.104 },
    { k: 0.47, w: 0.166 },
    { k: 0.65, w: 0.166 },
    { k: 1.0, w: 0.132 },
  ];
  const bodyRings = rings([fx, 0.388 + yOff, fz], [fx, 0.628 + yOff, fz], bodySections, { sides: 8, turn: Math.PI / 8 });
  hull(headPlain, bodyRings, headIron, "none");

  // Muted dark-bronze bottom collar + bottom cap
  collarRing(headPlain, fx, fz, 0.344 + yOff, 0.394 + yOff, 0.086, 0.112, bronze);
  tube(
    headPlain,
    [fx, 0.344 + yOff, fz],
    [fx, 0.356 + yOff, fz],
    [
      { k: 0, w: 0.090 },
      { k: 1, w: 0.096 },
    ],
    bronzeDark,
    { sides: 8, turn: Math.PI / 8, ends: "first" },
  );

  // 5. Four short angled darkened-copper exhaust nubs on the 4 exposed diagonal shoulders
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    bentPipe(
      headPlain,
      [
        [fx + dx * 0.116, 0.628 + yOff, fz + dz * 0.116],
        [fx + dx * 0.158, 0.618 + yOff, fz + dz * 0.158],
        [fx + dx * 0.158, 0.568 + yOff, fz + dz * 0.158],
        [fx + dx * 0.138, 0.558 + yOff, fz + dz * 0.138],
      ],
      0.012,
      4,
      copper,
    );
  }

  // 6. Vertical dark-bronze reinforcement straps on the 4 cardinal faces connecting collar to spike sockets
  const eqY = 0.522 + yOff; // 0.582 m
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    tube(
      headPlain,
      [fx + dx * 0.125, 0.624 + yOff, fz + dz * 0.125],
      [fx + dx * 0.154, 0.554 + yOff, fz + dz * 0.154],
      [
        { k: 0, w: 0.025, d: 0.014 },
        { k: 1, w: 0.030, d: 0.015 },
      ],
      bronze,
      { sides: 4, hint: [dx, 0, dz], ends: "none" },
    );
  }

  // Rivets around upper and lower dark-bronze collars
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    stud(headPlain, [fx + dx * 0.150, 0.644 + yOff, fz + dz * 0.150], [dx, 0, dz], 0.010, 0.008, bronzeDark);
    stud(headPlain, [fx + dx * 0.110, 0.369 + yOff, fz + dz * 0.110], [dx, 0, dz], 0.0085, 0.007, bronzeDark);
  }

  // 7. Four angular forged dark-iron radial spikes at ±X / ±Z (reach 0.255 m -> clean 3.5 cm clearance from wheelR)
  const radialDirs: readonly Vec3[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  for (const dir of radialDirs) {
    const [dx, , dz] = dir;
    const baseAt: Vec3 = [fx + dx * 0.140, eqY, fz + dz * 0.140];
    const collarAt: Vec3 = [fx + dx * 0.172, eqY, fz + dz * 0.172];
    const tipAt: Vec3 = [fx + dx * 0.255, eqY, fz + dz * 0.255];
    tube(headPlain, baseAt, collarAt, [{ k: 0, w: 0.052, d: 0.052 }, { k: 1, w: 0.042, d: 0.042 }], bronze, {
      sides: 6,
      hint: [0, 1, 0],
      ends: "none",
    });
    const spikeRings = rings(collarAt, mid(collarAt, tipAt, 0.60), [{ k: 0, w: 0.039, d: 0.046 }, { k: 1, w: 0.017, d: 0.021 }], {
      sides: 4,
      hint: [0, 1, 0],
    });
    hull(headPlain, spikeRings, spikeIron, "none");
    const lastR = spikeRings[1]!;
    for (let s = 0; s < 4; s++) {
      plate(headPlain, [lastR[s]!, lastR[(s + 1) % 4]!, tipAt], spikeIron);
    }
  }

  // 8. Fierce tapered bottom iron spike ending cleanly at y = 0.270 (clear of floor!)
  const botTip: Vec3 = [fx, 0.210 + yOff, fz]; // 0.270 m
  const botRings = rings([fx, 0.350 + yOff, fz], [fx, 0.265 + yOff, fz], [{ k: 0, w: 0.046 }, { k: 1, w: 0.023 }], {
    sides: 4,
    turn: Math.PI / 4,
  });
  hull(headPlain, botRings, spikeIron, "none");
  const botLast = botRings[1]!;
  for (let s = 0; s < 4; s++) {
    plate(headPlain, [botLast[s]!, botLast[(s + 1) % 4]!, botTip], spikeIron);
  }

  // 9. Delicate Irregular Hairline Molten Veins (`lit: "threat"`) across dark octagonal iron facets
  const veinSeeds: readonly (readonly [number, number, number, number, number])[] = [
    [0.64, 0.38, 0.56, 0.32, 0.46],
    [0.36, 0.62, 0.44, 0.68, 0.52],
    [0.58, 0.28, 0.48, 0.62, 0.42],
    [0.42, 0.70, 0.54, 0.34, 0.58],
    [0.66, 0.46, 0.34, 0.54, 0.40],
    [0.34, 0.56, 0.68, 0.42, 0.56],
    [0.60, 0.36, 0.52, 0.66, 0.48],
    [0.40, 0.66, 0.42, 0.30, 0.52],
  ];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const [u0, u1, u2, u3, u4] = veinSeeds[i]!;
    const loA = bodyRings[0]![i]!;
    const loB = bodyRings[0]![j]!;
    const loC = bodyRings[1]![j]!;
    const loD = bodyRings[1]![i]!;
    const loN = norm(cross(minus(loB, loA), minus(loD, loA)));
    const loPt = (u: number, v: number): Vec3 => mid(mid(loA, loB, u), mid(loD, loC, u), v);

    moltenVein(
      headHot,
      [
        loPt(u0, 0.96),
        loPt(u1, 0.72),
        loPt(u2, 0.48),
        loPt(u3, 0.24),
        loPt(u4, 0.05),
      ],
      loN,
      0.0046,
      0.005,
      molten,
    );

    if (i % 2 === 0) {
      moltenVein(
        headHot,
        [
          loPt(u2, 0.48),
          loPt(Math.min(0.88, Math.max(0.12, u2 + (i % 4 === 0 ? 0.22 : -0.22))), 0.34),
          loPt(Math.min(0.92, Math.max(0.08, u2 + (i % 4 === 0 ? 0.30 : -0.30))), 0.18),
        ],
        loN,
        0.0034,
        0.005,
        molten,
      );

      const eqA = bodyRings[1]![i]!;
      const eqB = bodyRings[1]![j]!;
      const eqC = bodyRings[2]![j]!;
      const eqD = bodyRings[2]![i]!;
      const eqN = norm(cross(minus(eqB, eqA), minus(eqD, eqA)));
      const eqPt = (u: number, v: number): Vec3 => mid(mid(eqA, eqB, u), mid(eqD, eqC, u), v);
      moltenVein(
        headHot,
        [eqPt(u0, 0.04), eqPt(0.5 + (u1 - 0.5) * 0.8, 0.50), eqPt(0.30 + (i % 4) * 0.08, 0.96)],
        eqN,
        0.0042,
        0.0052,
        molten,
      );

      const upA = bodyRings[2]![i]!;
      const upB = bodyRings[2]![j]!;
      const upC = bodyRings[3]![j]!;
      const upD = bodyRings[3]![i]!;
      const upN = norm(cross(minus(upB, upA), minus(upD, upA)));
      const upPt = (u: number, v: number): Vec3 => mid(mid(upA, upB, u), mid(upD, upC, u), v);
      const baseU = 0.28 + (i % 4) * 0.07;
      moltenVein(
        headHot,
        [
          upPt(baseU, 0.04),
          upPt(baseU - 0.10, 0.34),
          upPt(baseU + 0.08, 0.66),
          upPt(baseU - 0.04, 0.92),
        ],
        upN,
        0.0040,
        0.005,
        molten,
      );
    }
  }
}

export function buildWeapons(list: Part[]): void {
  buildHalberd(list);
  buildFlail(list);
}
