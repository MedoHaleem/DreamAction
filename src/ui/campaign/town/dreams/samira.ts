import { act, glide, mix, ramp, shot, type V3 } from "../ending";
import { cross, FINE_STROKES, hex, type Look, norm, PaintMesh, scale, Skin, STRIDE, type Vec3 } from "../mesh";
import type { Place } from "../pose";
import type { Elsewhere } from "../view";
import { bricks, type DreamCutscene, DREAMT, light, type Range, solid, stamp, type Shot, type Thing, workshop } from "./shared";

/**
 * Samira's dream (`opera`, 4 shots): a grand crimson-and-gold Cairo opera house where her empty wine-red
 * petal gown sings alone under golden limelight while every seat is taken by dark faceless figures who
 * lean forward in unison, and Samira watches quietly from the last row in her camel coat.
 */

const { PI, sin, cos, hypot, sqrt, max, min, abs } = Math;

// ---------- Opera Palette ----------

const fine = (color: string, more: Partial<Look> = {}): Look => ({ color: hex(color), map: FINE_STROKES, ...more });
const surface = (color: string, skin: Look["skin"] = Skin.plaster, more: Partial<Look> = {}): Look => ({ color: hex(color), skin, ...more });

const OP = {
  wine: fine("#5a1220"),
  wineBright: fine("#6e1828"),
  wineMid: fine("#480e1a"),
  wineDeep: fine("#2e0911"),
  wineHollow: fine("#1a0409"),
  wineVoid: fine("#0e0205"),
  gold: fine("#c8a248"),
  goldBright: fine("#ddb65a"),
  collarGroove: fine("#8a6a2a"),
  collarInside: fine("#2e0810"),
  brass: fine("#a87d34"),
  bronze: fine("#69471e"),
  amber: fine("#d98a2b", { glow: 0.44 }),
  amberBright: fine("#e69b38", { glow: 0.58 }),
  crimson: surface("#591326", Skin.plaster),
  scarlet: surface("#781c33", Skin.plaster),
  velvetDark: surface("#320b18", Skin.plaster),
  plasterCream: surface("#b8a586", Skin.plaster),
  plasterSage: surface("#6b8072", Skin.plaster),
  marble: surface("#a69686", Skin.stone),
  stageDark: surface("#341b22", Skin.wood),
  stageWarm: surface("#47252a", Skin.wood),
  stageLit: surface("#6e4630", Skin.wood),
  carpet: surface("#461222", Skin.plaster),
  carpetDark: surface("#280a16", Skin.plaster),
  mahogany: fine("#3d1e1a", { skin: Skin.wood }),
  mahoganyDark: fine("#241010", { skin: Skin.wood }),
  wallPlum: surface("#241122", Skin.plaster),
  wallDeep: surface("#160b18", Skin.plaster),
  ceiling: surface("#1d0e20", Skin.plaster),
  watcherCoat: fine("#141c38"),
  watcherMid: fine("#1a2447"),
  watcherShawl: fine("#202c52"),
  watcherFace: fine("#0a0f22"),
  ivory: fine("#e4d8c0"),
  crystal: fine("#cbe3ff", { glow: 0.62 }),
  crystalDrop: fine("#afd2f5", { glow: 0.48 }),
  flame: fine("#ffe4aa", { glow: 2.2 }),
  bulb: fine("#ffd694", { glow: 1.75 }),
  limeCore: fine("#d8a658", { glow: 0.66 }),
  limeMid: fine("#9e6836", { glow: 0.32 }),
  limeEdge: fine("#5e322a", { glow: 0.12 }),
} as const;

const around = (count: number, put: (a: number, i: number) => void): void => {
  for (let i = 0; i < count; i++) put((i * PI * 2) / count, i);
};

/** Lathe guaranteed to keep `mesh.rounds.length === 1` by always providing a stroke mapping. */
const safeLathe = (m: PaintMesh, x: number, y: number, z: number, profile: readonly (readonly [number, number])[], look: Look, segs = 14): void => {
  m.lathe(x, y, z, profile, { map: FINE_STROKES, ...look }, segs);
};

// ---------- Hero Prop 1: Opera Gown (`opera-gown`, 132.8 x 165 x 125.1 cm) ----------

const SKIRT_ENVELOPE: readonly (readonly [number, number])[] = [
  [0, 62.5],
  [6, 62.5],
  [12, 61.2],
  [18, 59.0],
  [30, 54.6],
  [40, 51.8],
  [55, 48.4],
  [65, 44.6],
  [80, 39.9],
  [90, 34.9],
  [100, 28.7],
  [108, 21.6],
  [112, 16.5],
];

function skirtRadiusAt(up: number): number {
  if (up <= SKIRT_ENVELOPE[0]![0]) return SKIRT_ENVELOPE[0]![1];
  const last = SKIRT_ENVELOPE[SKIRT_ENVELOPE.length - 1]!;
  if (up >= last[0]) return last[1];
  for (let i = 0; i < SKIRT_ENVELOPE.length - 1; i++) {
    const [u0, r0] = SKIRT_ENVELOPE[i]!;
    const [u1, r1] = SKIRT_ENVELOPE[i + 1]!;
    if (up >= u0 && up <= u1) return mix(r0, r1, (up - u0) / (u1 - u0));
  }
  return last[1];
}

/** Smoothly samples bodice cross-section [halfSide, front, back] in cm for up in [112, 153]. */
const BODICE_ROWS: readonly (readonly [number, number, number, number])[] = [
  [112, 16.5, 15.3, -15.5],
  [116, 13.7, 14.3, -11.5],
  [121, 12.0, 13.9, -9.1],
  [125, 11.7, 14.2, -8.7],
  [130, 12.9, 15.8, -9.6],
  [135, 14.4, 17.2, -10.6],
  [140, 15.5, 15.0, -11.3],
  [145, 16.2, 12.0, -11.7],
  [149.5, 16.4, 9.6, -11.2],
  [151.8, 15.0, 8.0, -10.7],
  [153, 10.6, 7.0, -10.3],
];

const COLLAR_ROWS: readonly (readonly [number, number, number, number])[] = [
  [153, 10.4, 6.8, -10.1],
  [155.5, 8.8, 5.7, -9.1],
  [158, 7.9, 4.9, -8.3],
  [161.5, 7.0, 3.4, -7.6],
  [164.7, 6.2, 2.0, -7.0],
];

function sampleRing(rows: readonly (readonly [number, number, number, number])[], up: number): [number, number, number] {
  if (up <= rows[0]![0]) return [rows[0]![1], rows[0]![2], rows[0]![3]];
  const last = rows[rows.length - 1]!;
  if (up >= last[0]) return [last[1], last[2], last[3]];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i]!;
    const b = rows[i + 1]!;
    if (up >= a[0] && up <= b[0]) {
      const k = (up - a[0]) / (b[0] - a[0]);
      return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
    }
  }
  return [last[1], last[2], last[3]];
}

/** Point on an elliptical ring with independent front (+z) and back (-z) extents, in metres. */
function ringPoint(halfSide: number, front: number, back: number, angle: number, up: number, radialOffset = 0): Vec3 {
  const c = cos(angle);
  const s = sin(angle);
  const zMid = (front + back) * 0.5;
  const zHalf = (front - back) * 0.5;
  const rx = max(0.2, halfSide + radialOffset);
  const rz = max(0.2, zHalf + radialOffset);
  return [(s * rx) / 100, up / 100, (zMid + c * rz) / 100];
}

/** Builds a smooth lofted tube with outward or inward normals; optionally caps bottom. */
function loftTube(
  mesh: PaintMesh,
  grid: readonly (readonly Vec3[])[],
  look: Look,
  inward = false,
): void {
  const rows = grid.length;
  const cols = grid[0]!.length;
  const named: Look = { ...look, id: look.id ?? mesh.freshId() };
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const pt = (r: number, c: number): Vec3 => grid[max(0, min(rows - 1, r))]![((c % cols) + cols) % cols]!;
  const normal = (r: number, c: number): Vec3 => {
    const du = sub(pt(r + 1, c), pt(r - 1, c));
    const dv = sub(pt(r, c + 1), pt(r, c - 1));
    const n = norm(cross(dv, du));
    return inward ? [-n[0], -n[1], -n[2]] : n;
  };
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols; c++) {
      const c1 = (c + 1) % cols;
      const [pa, pb, pc, pd] = [pt(r, c), pt(r + 1, c), pt(r + 1, c1), pt(r, c1)];
      const [na, nb, nc, nd] = [normal(r, c), normal(r + 1, c), normal(r + 1, c1), normal(r, c1)];
      if (!inward) {
        mesh.tri(pa, pc, pb, na, nc, nb, named);
        mesh.tri(pa, pd, pc, na, nd, nc, named);
      } else {
        mesh.tri(pa, pb, pc, na, nb, nc, named);
        mesh.tri(pa, pc, pd, na, nc, nd, named);
      }
    }
  }
}

/** Builds the skirt, hourglass bodice, and hollow jewelled collar of Samira's singing gown. */
function addGownBody(mesh: PaintMesh): void {
  const { at } = workshop(mesh);
  const segs = 32;

  // 1. Pleated dark wine underskirt dome (curved cleanly inside the arched petal hem so bottom corners match reference!)
  const underLook: Look = { ...OP.wineDeep, id: mesh.freshId() };
  const underGrid: Vec3[][] = [];
  const underUps = [4.6, 9, 16, 28, 42, 56, 70, 84, 96, 106, 112.5];
  for (const up of underUps) {
    const hemTuck = up < 16 ? mix(0.76, 0.96, (up - 4.6) / 11.4) : 0.955;
    const baseR = skirtRadiusAt(up) * hemTuck;
    const ring: Vec3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2;
      const pleat = 0.85 * cos(a * 16) * (1 - up / 120);
      const r = max(14, baseR + pleat);
      ring.push(at(sin(a) * r, up, cos(a) * r));
    }
    underGrid.push(ring);
  }
  loftTube(mesh, underGrid, underLook, false);
  const bottomCenter = at(0, 4.6, 0);
  const bottomRing = underGrid[0]!;
  const underCapLook: Look = { ...OP.wineVoid, id: mesh.freshId() };
  for (let i = 0; i < segs; i++) {
    const a = bottomRing[i]!;
    const b = bottomRing[(i + 1) % segs]!;
    mesh.tri(bottomCenter, b, a, [0, -1, 0], [0, -1, 0], [0, -1, 0], underCapLook);
  }

  // 2. Three overlapping tiers of sculpted wine-red lotus petals with crisp antique gold lace borders
  const addPetalTier = (
    count: number,
    phase: number,
    yTop: number,
    tipAt: (angle: number) => number,
    halfAngle: number,
    rLift: number,
    tipFlare: number,
    cloth: Look,
  ): void => {
    const rows = 8;
    const cols = 6;
    const petalId = mesh.freshId();
    const trimId = mesh.freshId();
    const backId = mesh.freshId();
    const goldBrightLook: Look = { ...OP.goldBright, id: trimId };
    const backLook: Look = { ...OP.wineDeep, id: backId };

    for (let p = 0; p < count; p++) {
      const centerAngle = phase + (p * PI * 2) / count;
      const yTip = tipAt(centerAngle);
      const pts: Vec3[][] = [];
      for (let r = 0; r <= rows; r++) {
        const v = r / rows; // 0 = top, 1 = sharp pointed tip
        const up = mix(yTop, yTip, v);
        // Lotus petal width profile: broad shoulders tapering cleanly to a refined ogive point
        const span = halfAngle * (1 - v ** 1.75) * (0.88 + 0.12 * sin(v * PI));
        const baseR = skirtRadiusAt(up);
        // Keep top edge tucked inside the inner skirt so every petal intersects the core cleanly (zero LOOSE!)
        const tuck = r === 0 ? -1.4 : r === 1 ? -0.4 : 0;
        const lift = rLift + tipFlare * (v * v) + tuck;
        const rowPts: Vec3[] = [];
        for (let c = 0; c <= cols; c++) {
          const u = (c / cols) * 2 - 1; // -1 .. +1
          const a = centerAngle + u * span;
          const puff = (1 - u * u) * (1.25 * (1 - 0.65 * v)) + 0.35 * cos(u * PI * 2) * (1 - v);
          const rad = baseR + lift + puff;
          rowPts.push(at(sin(a) * rad, up, cos(a) * rad));
        }
        pts.push(rowPts);
      }

      // Render outer sculpted velvet faces + dark shadow backing (wine velvet all the way to the point!)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const [a, b, d, e] = [pts[r]![c]!, pts[r + 1]![c]!, pts[r + 1]![c + 1]!, pts[r]![c + 1]!];
          const midU = ((c + 0.5) / cols) * 2 - 1;
          const shadeK = 0.85 + 0.25 * (1 - abs(midU));
          const faceLook: Look = { ...cloth, color: scale(cloth.color, shadeK), id: petalId };
          mesh.quad(a, b, d, e, faceLook);
          mesh.quad(e, d, b, a, backLook);
        }
      }

      // Refined 3D antique gold lace piping sitting flush ON both petal edges down to the sharp point
      const leftEdge = pts.map((row) => row[0]!);
      const rightEdge = pts.map((row) => row[cols]!);
      mesh.wire(leftEdge, 0.005, goldBrightLook, 5);
      mesh.wire(rightEdge, 0.005, goldBrightLook, 5);
    }
  };

  // Tier 1 (Bottom hem petals): flared cleanly along the bottom 0..16 cm bell curve so corners match front.jpg & side.jpg!
  addPetalTier(
    8,
    0,
    58,
    (a) => {
      const sideAmt = abs(sin(a));
      return 0.5 + 4.4 * (sideAmt ** 1.55);
    },
    (PI / 8) * 1.24,
    -1.5,
    1.15,
    OP.wineMid,
  );
  // Tier 2 (Middle knee petals): 8 petals centered at 0, 45... dipping to y = 31.5..38 cm
  addPetalTier(8, 0, 88, (a) => 31.5 + 6.5 * abs(sin(a)), (PI / 8) * 1.15, -1.2, 1.7, OP.wine);
  // Tier 3 (Upper hip petals): 8 staggered petals at 22.5, 67.5... parting cleanly from the Basque waist V
  addPetalTier(8, PI / 8, 113.8, () => 63.0, (PI / 8) * 1.15, -0.8, 1.4, OP.wineBright);

  // 3. Fitted hourglass bodice (y = 110.5 .. 153 cm, slightly overlapping skirt top -> watertight!)
  const bustCurve = (up: number, a: number): number =>
    up >= 131 && up <= 141 ? 0.55 * max(0, cos(a)) * (1 - abs(up - 135) / 7) : 0;
  const bSegs = 28;
  const bodiceOuter: Vec3[][] = [];
  const bodiceExtended: readonly (readonly [number, number, number, number])[] = [[110.5, 17.6, 16.5, -16.6], ...BODICE_ROWS];
  for (const [up, hs, fr, bk] of bodiceExtended) {
    const ring: Vec3[] = [];
    for (let i = 0; i < bSegs; i++) {
      const a = (i / bSegs) * PI * 2;
      ring.push(ringPoint(hs, fr + bustCurve(up, a), bk, a, up));
    }
    bodiceOuter.push(ring);
  }
  loftTube(mesh, bodiceOuter, { ...OP.wine, id: mesh.freshId() }, false);

  // Inner hollow dark cavity inside the bodice (y = 125 .. 153 cm), visible when looking down into the collar!
  const bodiceInner: Vec3[][] = [];
  for (const [up, hs, fr, bk] of BODICE_ROWS.filter(([u]) => u >= 125)) {
    const ring: Vec3[] = [];
    for (let i = 0; i < bSegs; i++) {
      const a = (i / bSegs) * PI * 2;
      ring.push(ringPoint(hs, fr, bk, a, up, -1.1));
    }
    bodiceInner.push(ring);
  }
  loftTube(mesh, bodiceInner, { ...OP.wineVoid, id: mesh.freshId() }, true);
  // Dark floor deep inside the empty waist cavity (y = 125 cm, completely invisible unless staring straight down)
  const cavityFloor = at(0, 125, 1.5);
  for (let i = 0; i < bSegs; i++) {
    const a = bodiceInner[0]![i]!;
    const b = bodiceInner[0]![(i + 1) % bSegs]!;
    mesh.tri(cavityFloor, a, b, [0, 1, 0], [0, 1, 0], [0, 1, 0], { ...OP.wineVoid, id: mesh.freshId() });
  }

  // Front bodice gold embroidery, U-scoop yoke, and Basque waist V-trim (hugging exact bust curve -> zero clipping & zero LOOSE!)
  const bodicePt = (up: number, a: number, out = 0.22): Vec3 => {
    const [hs, fr, bk] = sampleRing(BODICE_ROWS, up);
    return ringPoint(hs, fr + bustCurve(up, a), bk, a, up, out);
  };
  const goldTrim: Look = { ...OP.goldBright, id: mesh.freshId() };
  const goldPiping: Look = { ...OP.gold, id: mesh.freshId() };
  // Basque waist V-trim down front & back
  const waistVFront: Vec3[] = [];
  const waistVBack: Vec3[] = [];
  for (let i = -6; i <= 6; i++) {
    const t = i / 6;
    const up = mix(108.5, 117.5, abs(t));
    waistVFront.push(bodicePt(max(112, up), t * 1.08, 0.25));
    waistVBack.push(bodicePt(max(112, up), PI + t * 1.05, 0.25));
  }
  waistVFront[6] = at(0, 108.5, 17.5);
  waistVBack[6] = at(0, 108.8, -17.3);
  mesh.wire(waistVFront, 0.006, goldTrim, 5);
  mesh.wire(waistVBack, 0.0055, goldPiping, 4);

  // Front princess seams & center embroidered gold panel
  for (const s of [-1, 1]) {
    const centerLine: Vec3[] = [];
    const princess: Vec3[] = [];
    for (let k = 0; k <= 8; k++) {
      const up = mix(111, 141.5, k / 8);
      centerLine.push(bodicePt(up, s * 0.11, 0.22));
      princess.push(bodicePt(up, s * (0.28 + 0.24 * (k / 8)), 0.20));
    }
    mesh.wire(centerLine, 0.005, goldTrim, 4);
    mesh.wire(princess, 0.0045, goldPiping, 4);
  }
  // Center front gold embroidery scroll medallions (embedded into bodice center!)
  for (let k = 0; k < 7; k++) {
    const up = 114 + k * 4.2;
    const p = bodicePt(up, 0, -0.15);
    safeLathe(mesh, p[0], p[1] - 0.008, p[2], [[0, 0], [0.0085, 0.008], [0, 0.016]], goldTrim, 6);
  }

  // Front dark recessed U-scoop yoke (y = 141..152.5 cm) & gold neckline border
  const scoopFront: Vec3[] = [];
  const scoopBack: Vec3[] = [];
  for (let i = -8; i <= 8; i++) {
    const t = i / 8;
    const upF = mix(141.5, 152.2, t * t);
    const upB = mix(143.5, 152.2, t * t);
    scoopFront.push(bodicePt(upF, t * 0.78, 0.25));
    scoopBack.push(bodicePt(upB, PI + t * 0.72, 0.25));
  }
  mesh.wire(scoopFront, 0.0055, goldTrim, 5);
  mesh.wire(scoopBack, 0.0055, goldPiping, 5);
  // Fill front U-scoop interior with rich dark velvet shadow (embedded slightly into front bodice)
  const yokeLook: Look = { ...OP.wineDeep, id: mesh.freshId() };
  for (let i = 0; i < scoopFront.length - 1; i++) {
    const a = scoopFront[i]!;
    const b = scoopFront[i + 1]!;
    const t0 = (i / (scoopFront.length - 1)) * 2 - 1;
    const t1 = ((i + 1) / (scoopFront.length - 1)) * 2 - 1;
    const c = bodicePt(152.8, t1 * 0.76, 0.16);
    const d = bodicePt(152.8, t0 * 0.76, 0.16);
    mesh.quad(a, b, c, d, yokeLook);
  }

  // Back corset placket + criss-cross antique gold lacing down the spine (matching back.jpg!)
  const placketLook: Look = { ...OP.wineHollow, id: mesh.freshId() };
  const laceColsL: Vec3[] = [];
  const laceColsR: Vec3[] = [];
  for (let k = 0; k <= 8; k++) {
    const up = mix(111, 143.5, k / 8);
    const spread = mix(0.14, 0.34, k / 8);
    laceColsL.push(bodicePt(up, PI + spread, 0.22));
    laceColsR.push(bodicePt(up, PI - spread, 0.22));
    if (k < 8) {
      const upNext = mix(111, 143.5, (k + 1) / 8);
      const spreadNext = mix(0.14, 0.34, (k + 1) / 8);
      mesh.quad(
        bodicePt(up, PI - spread, 0.12),
        bodicePt(up, PI + spread, 0.12),
        bodicePt(upNext, PI + spreadNext, 0.12),
        bodicePt(upNext, PI - spreadNext, 0.12),
        placketLook,
      );
    }
  }
  mesh.wire(laceColsL, 0.005, goldPiping, 4);
  mesh.wire(laceColsR, 0.005, goldPiping, 4);
  for (let k = 0; k < 8; k++) {
    mesh.bar(laceColsL[k]!, laceColsR[k + 1]!, 0.004, goldTrim, 4);
    mesh.bar(laceColsR[k]!, laceColsL[k + 1]!, 0.004, goldTrim, 4);
  }

  // 4. Burnished-gold standing jewelled collar (#c8a248 outer, #8a6a2a recessed filigree bands, thick rolled lip, deep wine #2e0810 hollow!)
  const cSegs = 32;
  const collarOuter: Vec3[][] = [];
  const collarInner: Vec3[][] = [];
  const collarUpAt = (baseUp: number, angle: number): number => {
    if (baseUp < 160) return baseUp;
    const frontFactor = max(0, cos(angle)) ** 3;
    const t = (baseUp - 158) / 6.7;
    return baseUp - 2.6 * frontFactor * t;
  };
  const collarExtended: readonly (readonly [number, number, number, number])[] = [[152.2, 11.1, 7.1, -10.4], ...COLLAR_ROWS];
  for (const [up, hs, fr, bk] of collarExtended) {
    const outRing: Vec3[] = [];
    const inRing: Vec3[] = [];
    for (let i = 0; i < cSegs; i++) {
      const a = (i / cSegs) * PI * 2;
      const y = collarUpAt(up, a);
      outRing.push(ringPoint(hs, fr, bk, a, y, 0.05));
      inRing.push(ringPoint(hs, fr, bk, a, y, -1.05));
    }
    collarOuter.push(outRing);
    collarInner.push(inRing);
  }
  // Entire outer collar in burnished antique gold (#c8a248) — zero brown lampshade panels!
  loftTube(mesh, collarOuter, { ...OP.gold, id: mesh.freshId() }, false);
  // Deep luminous wine-velvet hollow interior (#2e0810) so the empty throat reads unmistakably at a glance!
  loftTube(mesh, collarInner, { ...OP.collarInside, id: mesh.freshId() }, true);

  // Two subtle recessed antique-gold horizontal filigree grooves (#8a6a2a) near base & crown of collar
  const grooveLook: Look = { ...OP.collarGroove, id: mesh.freshId() };
  for (const gUp of [154.6, 162.8] as const) {
    const [hs0, fr0, bk0] = sampleRing(COLLAR_ROWS, gUp - 0.55);
    const [hs1, fr1, bk1] = sampleRing(COLLAR_ROWS, gUp + 0.55);
    const gBand: Vec3[][] = [[], []];
    for (let i = 0; i < cSegs; i++) {
      const a = (i / cSegs) * PI * 2;
      gBand[0]!.push(ringPoint(hs0, fr0, bk0, a, collarUpAt(gUp - 0.55, a), 0.14));
      gBand[1]!.push(ringPoint(hs1, fr1, bk1, a, collarUpAt(gUp + 0.55, a), 0.14));
    }
    loftTube(mesh, gBand, grooveLook, false);
  }

  // Thick sculpted rolled gold top lip (~0.8 cm continuous rounded torus around the hollow mouth at y = 165.0 cm!)
  const rimLook: Look = { ...OP.goldBright, id: mesh.freshId() };
  const lipRadius = 0.42; // 0.84 cm diameter rolled collar lip
  const lipRingSegs = 8;
  const lipMidPts: Vec3[] = [];
  const lipOutDirs: Vec3[] = [];
  const [topHs, topFr, topBk] = COLLAR_ROWS[COLLAR_ROWS.length - 1]!.slice(1) as [number, number, number];
  for (let i = 0; i < cSegs; i++) {
    const a = (i / cSegs) * PI * 2;
    const pMid = ringPoint(topHs, topFr, topBk, a, collarUpAt(164.6, a), -0.45);
    lipMidPts.push(pMid);
    lipOutDirs.push(norm([sin(a), 0, cos(a)]));
  }
  const lipGrid: Vec3[][] = [];
  for (let s = 0; s <= lipRingSegs; s++) {
    const phi = (s / lipRingSegs) * PI * 2;
    const ring: Vec3[] = [];
    for (let i = 0; i < cSegs; i++) {
      const m = lipMidPts[i]!;
      const d = lipOutDirs[i]!;
      const dr = (cos(phi) * lipRadius) / 100;
      const dy = (sin(phi) * lipRadius) / 100;
      ring.push([m[0] + d[0] * dr, m[1] + dy, m[2] + d[2] * dr]);
    }
    lipGrid.push(ring);
  }
  loftTube(mesh, lipGrid, rimLook, true);

  // Smooth raised oval amber cabochons (#d98a2b, r ~1.2 cm, proud ~0.6 cm) in burnished gold bezels
  const addCabochon = (center: Vec3, outDir: Vec3, r: number, h: number, proud: number, bezelLook: Look, gemLook: Look): void => {
    const bp: Vec3 = [center[0] + outDir[0] * (proud - 0.004), center[1], center[2] + outDir[2] * (proud - 0.004)];
    safeLathe(mesh, bp[0], bp[1] - h * 0.56, bp[2], [
      [0, 0], [r * 0.96, h * 0.22], [r * 1.18, h * 0.56], [r * 0.96, h * 0.90], [0, h * 1.12],
    ], bezelLook, 10);
    const gp: Vec3 = [center[0] + outDir[0] * proud, center[1], center[2] + outDir[2] * proud];
    safeLathe(mesh, gp[0], gp[1] - h * 0.46, gp[2], [
      [0, 0], [r * 0.86, h * 0.20], [r, h * 0.46], [r * 0.86, h * 0.72], [0, h * 0.92],
    ], gemLook, 10);
  };

  // 10 raised amber cabochons circling the standing gold collar mid-band
  const collarBezel: Look = { ...OP.collarGroove, id: mesh.freshId() };
  const collarGem: Look = { ...OP.amberBright, id: mesh.freshId() };
  const [cHs, cFr, cBk] = sampleRing(COLLAR_ROWS, 158.8);
  for (let i = 0; i < 10; i++) {
    if (i === 0) continue; // keep front V-notch crisp
    const a = (i / 10) * PI * 2;
    const p = ringPoint(cHs, cFr, cBk, a, 158.8, 0.0);
    addCabochon(p, norm([sin(a), 0, cos(a)]), 0.0115, 0.032, 0.0055, collarBezel, collarGem);
  }
  // Regal necklace ring of 12 proud raised amber cabochons (r = 1.2 cm, proud 0.6 cm) framing the collar base!
  const bibCount = 12;
  const bibRimLook: Look = { ...OP.goldBright, id: mesh.freshId() };
  const bibGemLook: Look = { ...OP.amber, id: mesh.freshId() };
  const bibChain: Vec3[] = [];
  for (let i = 0; i < bibCount; i++) {
    const a = (i / bibCount) * PI * 2;
    const isCenter = i === 0 || i === bibCount / 2;
    const drop = isCenter ? 150.8 : 152.1 + 0.7 * abs(sin(a));
    const [hs, fr, bk] = sampleRing(BODICE_ROWS, drop);
    const p = ringPoint(hs, fr, bk, a, drop, 0.0);
    bibChain.push(p);
    addCabochon(p, norm([sin(a), 0, cos(a)]), isCenter ? 0.0135 : 0.012, isCenter ? 0.036 : 0.028, 0.006, bibRimLook, bibGemLook);
  }
  mesh.wire([...bibChain, bibChain[0]!], 0.0042, bibRimLook, 5);
  // Ground the lowest hem tip to exact y = 0.000 m so both `operaGown()` and stage placement sit flush on the boards.
  let minY = Infinity;
  for (let i = 1; i < mesh.data.length; i += STRIDE) if (mesh.data[i]! < minY) minY = mesh.data[i]!;
  if (Number.isFinite(minY) && minY !== 0) {
    for (let i = 1; i < mesh.data.length; i += STRIDE) mesh.data[i] = mesh.data[i]! - minY;
  }
}

/**
 * Sleeve profile from `parts.json` (`rows [side, low up, high up]`):
 * Spread singing arm flaring into an open hollow bell cuff with antique gold lace trim.
 * Outer cuff rim lands at exact side ±66.4 cm (`wide = 132.8 cm`).
 */
const SLEEVE_ROWS: readonly (readonly [number, number, number, number])[] = [
  // [side_cm, low_up_cm, high_up_cm, depth_half_cm]
  [12.0, 138.0, 151.5, 6.2],
  [16.0, 137.5, 152.2, 6.8],
  [20.0, 137.5, 151.2, 6.5],
  [27.5, 134.8, 147.2, 6.1],
  [35.0, 131.0, 142.7, 6.0],
  [42.5, 123.5, 139.6, 6.8],
  [50.0, 115.2, 137.2, 8.2],
  [56.0, 108.5, 135.4, 9.8],
  [60.0, 104.8, 134.2, 11.2],
  [63.2, 108.2, 131.0, 10.6],
  [65.9, 112.4, 126.2, 9.4],
];

function addGownSleeve(mesh: PaintMesh, side: 1 | -1, pivotCm: readonly [number, number, number] = [0, 0, 0]): void {
  const segs = 20;
  const pt = (x: number, y: number, z: number): Vec3 => [(x - pivotCm[0]) / 100, (y - pivotCm[1]) / 100, (z - pivotCm[2]) / 100];

  const outerGrid: Vec3[][] = [];
  for (const [sDist, lo, hi, halfD] of SLEEVE_ROWS) {
    const midY = (lo + hi) * 0.5;
    const radY = (hi - lo) * 0.5;
    // Slight cuff diagonal slant so the dark hollow bell opening reads clearly from front & three-quarter!
    const mouthTwist = sDist >= 56 ? (sDist - 56) / 10.0 : 0;
    const ring: Vec3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2;
      // Pull front-side of the cuff slightly inward so the dark inner wall peeks out in front view (like front.jpg!)
      const frontSlant = mouthTwist * 2.8 * max(0, cos(a));
      const x = side * (sDist - frontSlant);
      const y = midY + sin(a) * radY;
      const z = -0.6 + cos(a) * halfD + mouthTwist * 1.4;
      ring.push(pt(x, y, z));
    }
    outerGrid.push(ring);
  }
  // Verified winding: for side > 0 (+x), du=(+1,0,0), dv=(0,+1,0) at front => cross(dv,du)=(0,0,-1) inward -> pass inward=true!
  loftTube(mesh, outerGrid, { ...OP.wine, id: mesh.freshId() }, side > 0);

  // Smooth rounded shoulder cap tucked inside the bodice so animating sleeves never reveals a seam gap
  const capRing = outerGrid[0]!;
  const capCenter = pt(side * 9.5, 144.6, -0.6);
  const capLook: Look = { ...OP.wineMid, id: mesh.freshId() };
  for (let i = 0; i < segs; i++) {
    const a = capRing[i]!;
    const b = capRing[(i + 1) % segs]!;
    if (side > 0) mesh.tri(capCenter, a, b, [-side, 0, 0], [-side, 0, 0], [-side, 0, 0], capLook);
    else mesh.tri(capCenter, b, a, [-side, 0, 0], [-side, 0, 0], [-side, 0, 0], capLook);
  }

  // Hollow dark burgundy interior inside the flared bell cuff (from s = 35..65.9 cm), unmistakably EMPTY!
  const innerRows = SLEEVE_ROWS.slice(4);
  const innerGrid: Vec3[][] = [];
  for (const [sDist, lo, hi, halfD] of innerRows) {
    const midY = (lo + hi) * 0.5;
    const radY = max(2.2, (hi - lo) * 0.5 - 0.85);
    const mouthTwist = sDist >= 56 ? (sDist - 56) / 10.0 : 0;
    const ring: Vec3[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2;
      const frontSlant = mouthTwist * 2.8 * max(0, cos(a));
      const x = side * (sDist - frontSlant);
      const y = midY + sin(a) * radY;
      const z = -0.6 + cos(a) * max(2.0, halfD - 0.85) + mouthTwist * 1.4;
      ring.push(pt(x, y, z));
    }
    innerGrid.push(ring);
  }
  // Inner hollow wall faces INWARD into the bell opening (opposite winding of outer sleeve!)
  loftTube(mesh, innerGrid, { ...OP.wineHollow, id: mesh.freshId() }, side < 0);
  // Deep inner sleeve shadow plug at elbow (s = 35 cm, facing outward toward the cuff opening)
  const deepRing = innerGrid[0]!;
  const deepCenter = pt(side * 34.5, 136.8, -0.6);
  const voidLook: Look = { ...OP.wineVoid, id: mesh.freshId() };
  for (let i = 0; i < segs; i++) {
    const a = deepRing[i]!;
    const b = deepRing[(i + 1) % segs]!;
    if (side > 0) mesh.tri(deepCenter, b, a, [side, 0, 0], [side, 0, 0], [side, 0, 0], voidLook);
    else mesh.tri(deepCenter, a, b, [side, 0, 0], [side, 0, 0], [side, 0, 0], voidLook);
  }

  // Refined gold embroidered lace rim connecting outer cuff mouth to hollow inner cuff wall (outermost x = ±66.4 cm!)
  const cuffOut = outerGrid[outerGrid.length - 1]!;
  const cuffIn = innerGrid[innerGrid.length - 1]!;
  const goldLip: Look = { ...OP.goldBright, id: mesh.freshId() };
  for (let i = 0; i < segs; i++) {
    const i1 = (i + 1) % segs;
    if (side > 0) mesh.quad(cuffOut[i1]!, cuffOut[i]!, cuffIn[i]!, cuffIn[i1]!, goldLip);
    else mesh.quad(cuffOut[i]!, cuffOut[i1]!, cuffIn[i1]!, cuffIn[i]!, goldLip);
  }
  mesh.wire([...cuffOut, cuffOut[0]!], 0.005, goldLip, 5);
}

/** Complete standing hollow opera gown (`132.8 x 165 x 125.1 cm`) matching `opera-gown/parts.json`. */
export function operaGown(): PaintMesh {
  const mesh = new PaintMesh();
  addGownBody(mesh);
  addGownSleeve(mesh, 1);
  addGownSleeve(mesh, -1);
  return mesh;
}

const SHOULDER_PIVOT_CM: readonly [number, number, number] = [15.5, 144.4, -0.6];

function gownTorsoOnly(): PaintMesh {
  const mesh = new PaintMesh();
  addGownBody(mesh);
  return mesh;
}

function gownSleeveOnly(side: 1 | -1): PaintMesh {
  const mesh = new PaintMesh();
  addGownSleeve(mesh, side, [side * SHOULDER_PIVOT_CM[0], SHOULDER_PIVOT_CM[1], SHOULDER_PIVOT_CM[2]]);
  return mesh;
}

// ---------- Hero Prop 2: Opera Chandelier (`opera-chandelier`, 336 x 420 x 336 cm) ----------

const CHANDELIER_HOOPS = [
  { low: 115, high: 126, r: 153, lamps: 12, lampR: 165.8, phase: PI / 12 },
  { low: 218, high: 229, r: 82, lamps: 8, lampR: 96, phase: PI / 8 },
  { low: 335, high: 343, r: 35, lamps: 0, lampR: 0, phase: PI / 8 },
] as const;

/**
 * Grand crystal-and-brass opera chandelier (`336 x 420 x 336 cm`, zero at bottom crystal drop)
 * matching `docs/campaign/reference/views/opera-chandelier/parts.json`.
 */
export function operaChandelier(scaleFactor = 1): PaintMesh {
  const mesh = new PaintMesh();
  const c = scaleFactor / 100;
  const at = (a: number, r: number, up: number): Vec3 => [sin(a) * r * c, up * c, cos(a) * r * c];

  // Bottom faceted crystal drop (0 .. 30 cm, overlapping stem cleanly at 28..30 cm!)
  safeLathe(mesh, 0, 0, 0, [[0, 0], [9 * c, 10 * c], [4.2 * c, 25 * c], [1.8 * c, 30 * c], [0, 30.5 * c]], OP.crystal, 8);
  // Single continuous turned brass central column (28 .. 372 cm) — watertight, zero LOOSE sections!
  const brassStem: Look = { ...OP.brass, id: mesh.freshId() };
  const giltCrown: Look = { ...OP.goldBright, id: mesh.freshId() };
  safeLathe(mesh, 0, 0, 0, ([
    [0, 28], [2.8, 36], [5.8, 42], [3.4, 50], [7.8, 56], [4.8, 60], [7.4, 88], [5.4, 106], [14.5, 110], [14.5, 117],
    [6.5, 124], [7.4, 150], [5.4, 166], [8.8, 172], [5.4, 178], [6.8, 205], [7.5, 222], [5.6, 230],
    [8.4, 240], [7.2, 254], [4.8, 272], [8.4, 281], [4.8, 288], [7.2, 300], [5.6, 338], [7.5, 344],
  ] as const).map(([r, h]) => [r * c, h * c]), brassStem, 12);
  // Ornate fluted canopy crown overlapping stem top (340 .. 372 cm)
  safeLathe(mesh, 0, 0, 0, ([[7.2, 340], [4.8, 352], [10.0, 360], [18.5, 369], [18.5, 372], [0, 372]] as const).map(([r, h]) => [r * c, h * c]), giltCrown, 12);

  // Interlocking brass suspension chain embedded into canopy (368 cm) and reaching exact 420.0 cm (watertight!)
  const chainLook: Look = { ...OP.brass, id: mesh.freshId() };
  mesh.bar([0, 369 * c, 0], [0, 376 * c, 0], 0.018 * scaleFactor, giltCrown, 6);
  const links: readonly (readonly [number, number])[] = [[373, 386], [385, 397], [396, 408], [407, 419.1]];
  links.forEach(([y0, y1], i) => {
    const spread = 3.0;
    const perp = i % 2 === 0;
    const lPt = (u: number, y: number): Vec3 => (perp ? [u * c, y * c, 0] : [0, y * c, u * c]);
    mesh.wire([
      lPt(-spread, y0 + 1.5), lPt(-spread, y1 - 1.5), lPt(0, y1), lPt(spread, y1 - 1.5),
      lPt(spread, y0 + 1.5), lPt(0, y0), lPt(-spread, y0 + 1.5),
    ], 0.010 * scaleFactor, chainLook, 4);
    // Brass pin where consecutive perpendicular chain links interlock -> guaranteed connected geometry!
    if (i > 0) mesh.bar([0, (y0 - 1.2) * c, 0], [0, (y0 + 2.2) * c, 0], 0.012 * scaleFactor, chainLook, 5);
  });

  const hoopLook: Look = { ...OP.brass, id: mesh.freshId() };
  const armLook: Look = { ...OP.goldBright, id: mesh.freshId() };
  const beadLook: Look = { ...OP.crystal, id: mesh.freshId() };
  const dropLook: Look = { ...OP.crystalDrop, id: mesh.freshId() };
  const candleLook: Look = { ...OP.ivory, id: mesh.freshId() };
  const flameLook: Look = { ...OP.flame, id: mesh.freshId() };

  const catenary = (a: Vec3, b: Vec3, sagCm: number, t: number): Vec3 => [
    mix(a[0], b[0], t),
    mix(a[1], b[1], t) - sagCm * c * 4 * t * (1 - t),
    mix(a[2], b[2], t),
  ];

  const beadSwag = (a: Vec3, b: Vec3, sagCm: number, steps = 5): void => {
    const pts = Array.from({ length: steps + 1 }, (_, i) => catenary(a, b, sagCm, i / steps));
    mesh.wire(pts, 0.012 * scaleFactor, beadLook, 4);
  };

  for (const [tierIdx, { low, high, r, lamps, lampR, phase }] of CHANDELIER_HOOPS.entries()) {
    const mid = (low + high) * 0.5;
    safeLathe(
      mesh, 0, 0, 0,
      ([[r - 5, low], [r, low], [r + 1.5, mid], [r, high], [r - 5, high], [r - 5, low]] as const).map(([q, h]) => [q * c, h * c]),
      hoopLook,
      24,
    );
    // 4 radial support spokes running from stem core (r=0) right into hoop body (r-1) -> watertight!
    around(4, (a) => mesh.bar(at(a, 0, mid), at(a, r - 1, mid), 0.024 * scaleFactor, hoopLook, 4));

    const nodes = lamps || 8;
    around(nodes, (rawA) => {
      const a = rawA + phase;
      const b = a + (PI * 2) / nodes;
      beadSwag(at(a, r - 1, low + 1), at(b, r - 1, low + 1), tierIdx === 2 ? 14 : 26);
      const dropBottom = at(a, r - 1, low - 25);
      // Teardrop reaches up into hoop bottom (low + 2) so it connects watertight!
      safeLathe(mesh, dropBottom[0], dropBottom[1], dropBottom[2], [[0, 0], [0.036 * scaleFactor, 0.08 * scaleFactor], [0.008 * scaleFactor, 0.27 * scaleFactor]], dropLook, 6);
      if (!lamps) return;
      // Curved candle arm starting inside hoop (r-2) -> outward to bobeche -> ivory candle -> glowing flame
      const armStart = at(a, r - 2, low + 4);
      const armDip = at(a, (r + lampR) * 0.5, low - 2);
      const cupBase = at(a, lampR, low + 6);
      mesh.wire([armStart, armDip, cupBase], 0.022 * scaleFactor, armLook, 4);
      safeLathe(mesh, cupBase[0], cupBase[1] - 0.01 * scaleFactor, cupBase[2], [[0.022 * scaleFactor, 0], [0.032 * scaleFactor, 0.05 * scaleFactor], [0.08 * scaleFactor, 0.12 * scaleFactor], [0, 0.12 * scaleFactor]], armLook, 8);
      safeLathe(mesh, cupBase[0], cupBase[1] + 0.10 * scaleFactor, cupBase[2], [[0.033 * scaleFactor, 0], [0.033 * scaleFactor, 0.21 * scaleFactor], [0, 0.21 * scaleFactor]], candleLook, 7);
      safeLathe(mesh, cupBase[0], cupBase[1] + 0.30 * scaleFactor, cupBase[2], [[0, 0], [0.038 * scaleFactor, 0.06 * scaleFactor], [0, 0.19 * scaleFactor]], flameLook, 6);
    });
  }

  // Sweeping upper-to-middle and middle-to-lower crystal garlands anchored INSIDE the hoops (zero LOOSE!)
  around(8, (rawA) => {
    const a = rawA + PI / 8;
    beadSwag(at(a, 34, 336), at(a, 81, 228), 18, 6);
    beadSwag(at(a + 0.18, 81, 219), at(a + 0.18, 151, 125), 16, 6);
  });
  // Full crystal bead basket under lower hoop (115 -> 31 cm) with hanging prism teardrops anchored RIGHT ON the swags!
  around(12, (rawA) => {
    const a = rawA + PI / 12;
    const pOuter = at(a, 151, 116);
    const pStem = at(a, 8, 108);
    beadSwag(pOuter, pStem, 76, 7);
    const pMid = at(a + 0.24, 118, 62);
    beadSwag(at(a + 0.24, 151, 116), pMid, 6, 3);
    beadSwag(pMid, at(a + 0.24, 8, 106), 34, 5);
    // Attach crystal teardrops directly along the sweeping basket swag (overlapping wire by 2 cm -> watertight!)
    for (const t of [0.36, 0.56]) {
      const anchor = catenary(pOuter, pStem, 76, t);
      safeLathe(mesh, anchor[0], anchor[1] - 0.17 * scaleFactor, anchor[2], [[0, 0], [0.028 * scaleFactor, 0.055 * scaleFactor], [0.008 * scaleFactor, 0.185 * scaleFactor]], dropLook, 5);
    }
  });

  return mesh;
}

// ---------- Opera Seat (sculpted Cairo Khedivial velvet-and-gilt opera chair; ~61 x 95 x 50 cm) ----------

/** Sculpted crimson-velvet and burnished-gilt Cairo opera theatre chair with seamless curved backrest & S-scroll mahogany sides. */
export function operaSeat(): PaintMesh {
  const mesh = new PaintMesh();
  const { at, box, cut, pair } = workshop(mesh);
  const velvet: Look = { ...OP.crimson, map: FINE_STROKES, id: mesh.freshId() };
  const velvetPlush: Look = { ...OP.scarlet, map: FINE_STROKES, id: mesh.freshId() };
  const velvetDeep: Look = { ...OP.velvetDark, map: FINE_STROKES, id: mesh.freshId() };
  const wood: Look = { ...OP.mahogany, id: mesh.freshId() };
  const woodDark: Look = { ...OP.mahoganyDark, id: mesh.freshId() };
  const gilt: Look = { ...OP.brass, id: mesh.freshId() };
  const giltBright: Look = { ...OP.gold, id: mesh.freshId() };

  // Softly bevelled plush seat cushion & carved mahogany under-apron (up 35..46.4 cm)
  box([-24.2, 24.2], [38.6, 44.6], [-20, 21.5], velvetPlush);
  box([-23.2, 23.2], [44.2, 46.2], [-18.5, 20.2], velvet);
  box([-21.8, 21.8], [45.8, 46.6], [-16.5, 18.2], velvetPlush);
  box([-25.0, 25.0], [35.0, 38.8], [-21.0, 22.0], wood);
  mesh.bar(at(-24.8, 37.0, 22.2), at(24.8, 37.0, 22.2), 0.007, gilt, 5);

  // Unified smoothly curved velvet backrest cushion (40..93.6 cm, 20 smooth columns x 10 rows -> ZERO diagonal crease!)
  const archCols = 20;
  const archRows = 10;
  const backZ0 = -26.2;
  const backZ1 = -18.6;
  const backMidZ = (backZ0 + backZ1) * 0.5;
  const topYAt = (u: number): number => 81.2 + 12.4 * sqrt(max(0, 1 - u * u));
  const frontGrid: Vec3[][] = [];
  const backGrid: Vec3[][] = [];
  for (let r = 0; r <= archRows; r++) {
    const v = r / archRows; // 0 = bottom (40 cm), 1 = arched top crown
    const fRow: Vec3[] = [];
    const bRow: Vec3[] = [];
    for (let c = 0; c <= archCols; c++) {
      const u = (c / archCols) * 2 - 1;
      const x = u * 24.0;
      const y = mix(40.0, topYAt(u), v);
      // Gentle pillowed cushion swell (smooth normals across entire front & back, no flat-fan transition crease!)
      const swell = 1.35 * sin(v * PI) * (1 - u * u * 0.7);
      fRow.push(at(x, y, backZ1 + swell));
      bRow.push(at(x, y, backZ0 - swell * 0.35));
    }
    frontGrid.push(fRow);
    backGrid.push(bRow);
  }
  const subV = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const smoothGrid = (grid: readonly (readonly Vec3[])[], look: Look, flip: boolean): void => {
    const nr = grid.length;
    const nc = grid[0]!.length;
    const pt = (r: number, c: number): Vec3 => grid[max(0, min(nr - 1, r))]![max(0, min(nc - 1, c))]!;
    const nAt = (r: number, c: number): Vec3 => {
      const n = norm(cross(subV(pt(r, c + 1), pt(r, c - 1)), subV(pt(r + 1, c), pt(r - 1, c))));
      return flip ? [-n[0], -n[1], -n[2]] : n;
    };
    for (let r = 0; r < nr - 1; r++) {
      for (let c = 0; c < nc - 1; c++) {
        const [a, b, d, e] = [pt(r, c), pt(r, c + 1), pt(r + 1, c + 1), pt(r + 1, c)];
        const [na, nb, nd, ne] = [nAt(r, c), nAt(r, c + 1), nAt(r + 1, c + 1), nAt(r + 1, c)];
        if (!flip) {
          mesh.tri(a, b, d, na, nb, nd, look);
          mesh.tri(a, d, e, na, nd, ne, look);
        } else {
          mesh.tri(a, d, b, na, nd, nb, look);
          mesh.tri(a, e, d, na, ne, nd, look);
        }
      }
    }
  };
  smoothGrid(frontGrid, velvetPlush, false);
  smoothGrid(backGrid, velvet, true);
  // Subtle dark recessed velvet center panel on the rear back
  box([-18.5, 18.5], [45.0, 79.0], [backZ0 - 0.65, backZ0 + 0.1], velvetDeep);
  // Stitch perimeter edges of backrest cushion cleanly
  for (let c = 0; c < archCols; c++) {
    mesh.quad(backGrid[archRows]![c]!, frontGrid[archRows]![c]!, frontGrid[archRows]![c + 1]!, backGrid[archRows]![c + 1]!, velvet);
    mesh.quad(frontGrid[0]![c]!, backGrid[0]![c]!, backGrid[0]![c + 1]!, frontGrid[0]![c + 1]!, velvetDeep);
  }
  for (let r = 0; r < archRows; r++) {
    mesh.quad(backGrid[r]![0]!, backGrid[r + 1]![0]!, frontGrid[r + 1]![0]!, frontGrid[r]![0]!, velvet);
    mesh.quad(frontGrid[r]![archCols]!, frontGrid[r + 1]![archCols]!, backGrid[r + 1]![archCols]!, backGrid[r]![archCols]!, velvet);
  }

  // Continuous miter-free 28-segment curved burnished-brass tubular arch frame (ZERO segment ticks!)
  const spinePts: Vec3[] = [
    at(-24.4, 40.5, backMidZ),
    at(-24.4, 62.0, backMidZ),
    ...Array.from({ length: 25 }, (_, i) => {
      const a = PI - (i / 24) * PI;
      return at(cos(a) * 24.4, 81.2 + sin(a) * 12.6, backMidZ);
    }),
    at(24.4, 62.0, backMidZ),
    at(24.4, 40.5, backMidZ),
  ];
  const tubeSides = 8;
  const tubeR = 0.0115;
  const tubeRings: Vec3[][] = [];
  for (let i = 0; i < spinePts.length; i++) {
    const prev = spinePts[max(0, i - 1)]!;
    const next = spinePts[min(spinePts.length - 1, i + 1)]!;
    const tan = norm(subV(next, prev));
    const uAxis = norm(cross(tan, [0, 0, 1]));
    const vAxis: Vec3 = [0, 0, 1];
    const p = spinePts[i]!;
    const ring: Vec3[] = [];
    for (let s = 0; s < tubeSides; s++) {
      const a = (s / tubeSides) * PI * 2;
      const ca = cos(a) * tubeR;
      const sa = sin(a) * tubeR;
      ring.push([p[0] + uAxis[0] * ca + vAxis[0] * sa, p[1] + uAxis[1] * ca + vAxis[1] * sa, p[2] + uAxis[2] * ca + vAxis[2] * sa]);
    }
    tubeRings.push(ring);
  }
  loftTube(mesh, tubeRings, gilt, true);
  // Carved antique-brass crown crest finial (93.0..95.0 cm)
  safeLathe(mesh, 0, 0.930, backMidZ / 100, [[0.030, 0], [0.022, 0.011], [0, 0.020]], giltBright, 8);

  // Smooth Victorian S-curved mahogany side stanchions (28 smooth outline points, zero jagged polygons!)
  const sCurveOutline: Range[] = [
    [-25.5, 0], [22.0, 0],
    // Front smooth S-curve rising from scrolled foot up to armrest bracket (y = 0..60 cm)
    ...Array.from({ length: 12 }, (_, i): Range => {
      const t = (i + 1) / 12;
      const y = t * 60.0;
      const f = 18.2 - 3.6 * sin(t * PI * 1.45) + 2.8 * (1 - t) ** 2;
      return [f, y];
    }),
    [18.5, 60.5],
    [-24.2, 63.5],
    // Rear smooth S-curve descending from armrest down to rear foot
    ...Array.from({ length: 12 }, (_, i): Range => {
      const t = (i + 1) / 12;
      const y = 63.5 * (1 - t);
      const f = -23.5 + 2.8 * sin(t * PI) - 2.0 * t * t;
      return [f, y];
    }),
  ];
  pair((side) => {
    cut(side([25.2, 29.2]), sCurveOutline, woodDark);
    box(side([24.6, 30.0]), [0, 4.2], [-26.2, 22.8], wood);
    const outerX = side([29.1, 29.1])[0] / 100;
    safeLathe(mesh, outerX, 0.25, -0.03, [[0, 0], [0.016, 0.08], [0, 0.16]], gilt, 6);
    box(side([24.5, 30.4]), [59.5, 63.4], [-22.5, 19.8], velvetPlush);
    box(side([25.2, 29.7]), [63.2, 64.4], [-21.5, 18.8], velvet);
    mesh.bar(at(side([27.4, 27.4])[0], 61.5, -21.5), at(side([27.4, 27.4])[0], 61.5, 20.0), 0.011, gilt, 6);
  });
  return mesh;
}

// ---------- Dark Faceless Seated Audience Figures ----------

/**
 * Adds one dark faceless seated audience silhouette (upper body + shoulders + bowed-ready head)
 * with its waist pivot at y = 0 (mounted at seat hip height in world space so tipping the row
 * leans every figure forward cleanly from the hips without detaching!).
 */
function addSeatedWatcher(mesh: PaintMesh, x: number, z: number, variant: number, coatLook: Look, shawlLook: Look, faceLook: Look): void {
  const leanHeight = 0.94 + ((variant * 37) % 11) * 0.008; // subtle realistic height variation
  const shoulderW = 0.215 + ((variant * 19) % 7) * 0.005;
  const hScale = leanHeight;
  // Torso from lap/hips (-0.06 m below pivot so tipping never leaves a gap) up to shoulders & collar
  const torso: [number, number][] = [
    [0.20, -0.06],
    [0.215, 0.08],
    [shoulderW, 0.28],
    [shoulderW * 1.04, 0.45 * hScale],
    [shoulderW * 0.78, 0.54 * hScale],
    [0.085, 0.60 * hScale],
    [0.078, 0.65 * hScale],
  ];
  safeLathe(mesh, x, 0, z, torso, coatLook, 10);
  // Shawl / broad dark evening collar drape around shoulders
  safeLathe(mesh, x, 0, z, [
    [shoulderW * 0.98, 0.36 * hScale],
    [shoulderW * 1.12, 0.46 * hScale],
    [shoulderW * 0.85, 0.56 * hScale],
    [0.095, 0.62 * hScale],
  ], shawlLook, 10);
  // Faceless oval head (dark silhouette with subtle evening-coif / hat variation)
  const headY = 0.63 * hScale;
  safeLathe(mesh, x, headY, z, [
    [0.065, 0],
    [0.098, 0.06],
    [0.106, 0.14],
    [0.094, 0.22],
    [0.052, 0.27],
    [0, 0.285],
  ], variant % 3 === 0 ? shawlLook : coatLook, 10);
  // Dark shadowed front face recess (pointing toward stage -z)
  mesh.quad(
    [x - 0.06, headY + 0.06, z - 0.102],
    [x + 0.06, headY + 0.06, z - 0.102],
    [x + 0.055, headY + 0.20, z - 0.102],
    [x - 0.055, headY + 0.20, z - 0.102],
    faceLook,
    [0, 0, -1],
  );
  // Folded forearms resting toward lap/knees
  for (const s of [-1, 1]) {
    mesh.bar([x + s * shoulderW * 0.95, 0.44 * hScale, z], [x + s * 0.17, 0.14, z - 0.12], 0.048, coatLook, 5);
    mesh.bar([x + s * 0.17, 0.14, z - 0.12], [x + s * 0.08, 0.06, z - 0.24], 0.04, shawlLook, 5);
  }
}

// ---------- Auditorium Layout Constants ----------

/** Stage deck elevation and centre-stage gown anchor. */
export const STAGE = { y: 0.92, zFront: -2.55, zBack: -8.9, halfW: 6.8 } as const;
export const GOWN_AT: V3 = [0, STAGE.y, -4.85];

/** 5 raked stalls rows packed wall-to-wall (13 seats across, x in [-4.8, +4.8]) + tight elevated last row! */
export const ROWS = [
  { z: -0.95, y: 0.0, seats: 13, span: 9.4 },
  { z: 0.20, y: 0.18, seats: 13, span: 9.45 },
  { z: 1.38, y: 0.38, seats: 13, span: 9.5 },
  { z: 2.58, y: 0.60, seats: 13, span: 9.55 },
  { z: 3.84, y: 0.86, seats: 13, span: 9.6 },
] as const;

export const LAST_ROW = { z: 4.95, y: 1.18, seats: 12, span: 9.4 } as const;
/** Two balanced 6-seat blocks in the last row flanking a narrow centre entry aisle (every single seat taken!). */
const LAST_ROW_XS: readonly number[] = [-4.68, -3.90, -3.12, -2.34, -1.56, -0.78, 0.78, 1.56, 2.34, 3.12, 3.90, 4.68];
/** Samira's seat in the last row (right-hand aisle seat, angled gently toward centre stage matching dream_opera.webp!). */
export const SAMIRA_SEAT_X = 0.78;
export const SAMIRA_PLACE: Place = { x: SAMIRA_SEAT_X, y: LAST_ROW.y, z: LAST_ROW.z - SAMIRA_SEAT_X * SAMIRA_SEAT_X * 0.015, heading: PI + 0.18, scale: 0.94 };

/** Prominent mid-foreground seat in Row 3 that visibly scrapes/nudges sideways right before the whole hall leans forward! */
const SCRAPER_ROW = 3;
const SCRAPER_SEAT = 5;

function seatXs(count: number, span: number): number[] {
  return Array.from({ length: count }, (_, i) => -span / 2 + (i * span) / (count - 1));
}

/** Builds a row of seated dark faceless audience figures around local y = 0 (row hip pivot). */
function buildAudienceRow(rowIndex: number, excludeSeat = -1): PaintMesh {
  const mesh = new PaintMesh();
  const xs = rowIndex < ROWS.length ? seatXs(ROWS[rowIndex]!.seats, ROWS[rowIndex]!.span) : LAST_ROW_XS;
  const coats = [OP.watcherCoat, OP.watcherMid, OP.watcherShawl];
  const faceLook: Look = { ...OP.watcherFace, id: mesh.freshId() };
  xs.forEach((sx, idx) => {
    if (idx === excludeSeat) return;
    if (rowIndex === ROWS.length && abs(sx - SAMIRA_SEAT_X) < 0.42) return;
    const coat: Look = { ...coats[(rowIndex * 5 + idx * 3) % coats.length]!, id: mesh.freshId() };
    const shawl: Look = { ...coats[(rowIndex * 3 + idx * 5 + 1) % coats.length]!, id: mesh.freshId() };
    const curveZ = -(sx * sx) * 0.015;
    addSeatedWatcher(mesh, sx, curveZ, rowIndex * 13 + idx, coat, shawl, faceLook);
  });
  return mesh;
}

/** Single scraping chair + its seated watcher (for the subtle chair-scrape beat in Shot 1). */
function buildScrapingChair(): PaintMesh {
  const mesh = new PaintMesh();
  stamp(mesh, operaSeat(), { x: 0, y: 0, z: 0, heading: PI });
  const coat: Look = { ...OP.watcherCoat, id: mesh.freshId() };
  const shawl: Look = { ...OP.watcherShawl, id: mesh.freshId() };
  const face: Look = { ...OP.watcherFace, id: mesh.freshId() };
  // Mounted at hip height above floor (0.45 m)
  const fig = new PaintMesh();
  addSeatedWatcher(fig, 0, 0, 29, coat, shawl, face);
  stamp(mesh, fig, { x: 0, y: 0.45, z: -0.02, heading: 0 });
  return mesh;
}

// ---------- Grand Cairo Opera Auditorium Room ----------

/** Heavy pleated stage velvet curtain running between x0 and x1 with smooth sinusoidal hem & curved braided gold cord tieback. */
function velvetCurtain(mesh: PaintMesh, x0: number, x1: number, y0: number, y1: number, z: number, folds: number, gatherSide: -1 | 0 | 1): void {
  const slices = folds * 6;
  const tones = [OP.velvetDark, OP.crimson, OP.scarlet, OP.crimson, OP.velvetDark, OP.crimson] as const;
  const ids = tones.map(() => mesh.freshId());
  const goldId = mesh.freshId();
  const rows = 9;

  const pt = (i: number, r: number): Vec3 => {
    const u = i / slices;
    const v = r / rows; // 0 = bottom, 1 = top
    const y = mix(y0, y1, v);
    const pull = gatherSide === 0 ? 0 : sin(v * PI) ** 1.18 * 0.88 * (gatherSide < 0 ? u : 1 - u);
    const x = mix(x0, x1, u) + gatherSide * pull;
    const swell = 0.12 * (1 - 0.35 * v) * cos(u * folds * PI * 2);
    return [x, y, z + swell];
  };

  for (let i = 0; i < slices; i++) {
    const toneIdx = i % tones.length;
    const look: Look = { ...tones[toneIdx]!, id: ids[toneIdx]! };
    for (let r = 0; r < rows; r++) {
      mesh.twoSided(pt(i, r), pt(i + 1, r), pt(i + 1, r + 1), pt(i, r + 1), look);
    }
    // Refined slender antique-gold brocade hem braid following smooth curtain curves (no chunky sawtooth!)
    mesh.bar(pt(i, 0), pt(i + 1, 0), 0.018, { ...OP.brass, id: goldId }, 4);
  }
  // Curved braided golden tie-back cord + hanging bullion tassels cinching the velvet waist!
  if (gatherSide !== 0) {
    const tieY = mix(y0, y1, 0.44);
    const outerX = gatherSide < 0 ? x0 : x1;
    const innerX = gatherSide < 0 ? x1 - 0.86 : x0 + 0.86;
    const cordPts = Array.from({ length: 11 }, (_, k): Vec3 => {
      const t = k / 10;
      const sag = 0.18 * sin(t * PI);
      const bow = 0.22 * sin(t * PI);
      return [mix(outerX, innerX, t), tieY + 0.14 * (1 - t) - sag, z + 0.12 + bow];
    });
    mesh.wire(cordPts, 0.028, OP.gold, 6);
    // Twin draped bullion tassels hanging beside the gathered waist
    const tx = mix(outerX, innerX, 0.78);
    const ty = tieY - 0.11;
    const tz = z + 0.27;
    for (const [dx, drop] of [[0, 0.34], [gatherSide * 0.09, 0.42]] as const) {
      mesh.bar([tx, ty, tz], [tx + dx, ty - drop * 0.42, tz + 0.02], 0.014, OP.gold, 4);
      safeLathe(mesh, tx + dx, ty - drop, tz + 0.02, [[0.032, 0], [0.044, 0.09], [0.024, 0.17], [0.036, 0.21], [0, 0.23]], OP.goldBright, 7);
    }
  }
}

/** One scalloped velvet valance swag between two X points at top of proscenium or box. */
function velvetSwag(mesh: PaintMesh, x0: number, x1: number, yTop: number, sag: number, z: number, outZ: number, steps = 12): void {
  const layers = [OP.scarlet, OP.crimson, OP.velvetDark] as const;
  layers.forEach((look, row) => {
    const named: Look = { ...look, id: mesh.freshId() };
    const k0 = row / layers.length;
    const k1 = (row + 1) / layers.length;
    const at = (i: number, k: number): Vec3 => {
      const t = i / steps;
      const drop = (sag * 0.45 + sag * 0.55 * k) * 4 * t * (1 - t);
      return [mix(x0, x1, t), yTop - drop, z + outZ * (0.04 + 0.10 * k * sin(t * PI))];
    };
    for (let i = 0; i < steps; i++) {
      mesh.twoSided(at(i, k1), at(i + 1, k1), at(i + 1, k0), at(i, k0), named);
    }
    if (row === layers.length - 1) {
      mesh.wire(Array.from({ length: steps + 1 }, (_, i) => at(i, 1)), 0.026, OP.gold, 5);
    }
  });
}

/** Curved antique-brass clam-shell footlight hood shielding a soft warm amber glass bulb along the stage lip. */
function addFootlight(mesh: PaintMesh, x: number, y: number, z: number): void {
  const outerHood: Look = { ...OP.brass, id: mesh.freshId() };
  const innerCavity: Look = { ...OP.bronze, id: mesh.freshId() };
  const amberBulb: Look = { color: hex("#ffaa3b"), glow: 1.55, map: FINE_STROKES, id: mesh.freshId() };
  const segs = 7;
  const r = 0.115;
  const depth = 0.10;
  // Curved scalloped dome hood shielding the bulb from the auditorium (+z) and opening toward the stage (-z)
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * PI;
    const a1 = ((i + 1) / segs) * PI;
    const p0: Vec3 = [x - cos(a0) * r, y + sin(a0) * r * 1.15, z + 0.08];
    const p1: Vec3 = [x - cos(a1) * r, y + sin(a1) * r * 1.15, z + 0.08];
    const q0: Vec3 = [x - cos(a0) * r * 1.08, y + sin(a0) * r * 1.25, z + 0.08 - depth];
    const q1: Vec3 = [x - cos(a1) * r * 1.08, y + sin(a1) * r * 1.25, z + 0.08 - depth];
    mesh.quad(p0, p1, q1, q0, outerHood);
    mesh.quad(q0, q1, p1, p0, innerCavity);
    // Close auditorium-facing curved back of clam-shell hood cleanly
    mesh.tri([x, y, z + 0.095], p1, p0, [0, 0, 1], [0, 0, 1], [0, 0, 1], outerHood);
  }
  // Base mounting plate + warm rounded amber glass filament bulb nested inside the hood
  safeLathe(mesh, x, y + 0.015, z + 0.01, [[0.032, 0], [0.044, 0.045], [0.038, 0.082], [0, 0.102]], amberBulb, 8);
}

function operaHouseRoom(): Elsewhere {
  const mesh = new PaintMesh();
  const brick = bricks(mesh);

  const hallW = 7.4; // x in [-7.4, 7.4]
  const zBackWall = 6.95;
  const zStageBack = STAGE.zBack; // -8.9
  const ceilY = 8.2;

  // 1. Exterior shell (walls + ceiling + gilded pilasters along rear auditorium wall)
  brick([-hallW - 0.25, hallW + 0.25], [-0.2, ceilY + 0.2], [zStageBack - 0.25, zStageBack], OP.wallDeep);
  brick([-hallW - 0.25, hallW + 0.25], [-0.2, ceilY + 0.2], [zBackWall, zBackWall + 0.25], OP.wallPlum);
  // Decorative gilded pilasters & crimson tapestry panels across the back auditorium wall (visible behind last row in Shot 3!)
  for (let i = -3; i <= 3; i++) {
    const px = i * 2.1;
    brick([px - 0.16, px + 0.16], [LAST_ROW.y, ceilY], [zBackWall - 0.12, zBackWall], OP.marble);
    brick([px - 0.20, px + 0.20], [LAST_ROW.y + 3.2, LAST_ROW.y + 3.4], [zBackWall - 0.16, zBackWall], OP.gold);
    if (i < 3) {
      brick([px + 0.28, px + 1.82], [LAST_ROW.y + 0.75, LAST_ROW.y + 3.1], [zBackWall - 0.06, zBackWall], OP.velvetDark);
      brick([px + 0.24, px + 1.86], [LAST_ROW.y + 3.1, LAST_ROW.y + 3.18], [zBackWall - 0.09, zBackWall], OP.brass);
    }
  }
  for (const s of [-1, 1] as const) {
    const xRange: Range = s < 0 ? [-hallW - 0.25, -hallW] : [hallW, hallW + 0.25];
    brick(xRange, [-0.2, ceilY + 0.2], [zStageBack, zBackWall], OP.wallPlum);
  }
  brick([-hallW - 0.2, hallW + 0.2], [ceilY, ceilY + 0.25], [zStageBack - 0.2, zBackWall + 0.2], OP.ceiling, "");

  // Ornate gilded coffered ceiling beams radiating toward the chandelier medallion at [0, ceilY, -1.25]
  const medZ = -1.25;
  safeLathe(mesh, 0, ceilY - 0.24, medZ, [[1.75, 0.24], [1.50, 0.12], [0.80, 0.05], [0.22, 0]], OP.gold, 16);
  around(8, (a) => {
    mesh.bar([sin(a) * 1.5, ceilY - 0.12, medZ + cos(a) * 1.5], [sin(a) * 6.8, ceilY - 0.12, medZ + cos(a) * 6.4], 0.08, OP.brass, 4);
  });

  // 2. Raised timber opera stage (z = -8.9 .. -2.55, y = 0.92 m) with rich warm amber-wood limelight pool (never neon yellow!)
  const plankCount = 16;
  const plankD = (STAGE.zFront - zStageBack) / plankCount;
  const stageBase = hex("#2a131a");
  const stageGlowCol = hex("#8f5932");
  for (let i = 0; i < plankCount; i++) {
    const pz0 = zStageBack + i * plankD;
    const pz1 = pz0 + plankD;
    const pzMid = (pz0 + pz1) * 0.5;
    const segsX = 28;
    const xStep = (STAGE.halfW * 2) / segsX;
    for (let j = 0; j < segsX; j++) {
      const px0 = -STAGE.halfW + j * xStep;
      const px1 = px0 + xStep;
      const pxMid = (px0 + px1) * 0.5;
      const dist = hypot((pxMid - GOWN_AT[0]) / 2.45, (pzMid - GOWN_AT[2]) / 2.05);
      const spot = max(0, 1 - dist * dist) ** 1.65;
      const plankAlt = i % 2 === 0 ? 0.90 : 1.10;
      const col: readonly [number, number, number] = [
        mix(stageBase[0] * plankAlt, stageGlowCol[0], spot * 0.90),
        mix(stageBase[1] * plankAlt, stageGlowCol[1], spot * 0.90),
        mix(stageBase[2] * plankAlt, stageGlowCol[2], spot * 0.90),
      ];
      const look: Look = { color: col, skin: Skin.wood, id: 60 + (i % 2) };
      mesh.quad([px0, STAGE.y, pz1], [px1, STAGE.y, pz1], [px1, STAGE.y, pz0], [px0, STAGE.y, pz0], look, [0, 1, 0]);
    }
  }
  // Stage front apron fascia + burnished brass moulding + 9 curved antique-brass clam-shell footlights
  brick([-STAGE.halfW, STAGE.halfW], [0, STAGE.y], [STAGE.zFront - 0.14, STAGE.zFront], OP.crimson);
  brick([-STAGE.halfW, STAGE.halfW], [STAGE.y - 0.08, STAGE.y + 0.02], [STAGE.zFront - 0.06, STAGE.zFront + 0.04], OP.brass);
  brick([-STAGE.halfW, STAGE.halfW], [0.06, 0.15], [STAGE.zFront - 0.04, STAGE.zFront + 0.03], OP.bronze);
  for (let i = -4; i <= 4; i++) {
    addFootlight(mesh, i * 0.92, STAGE.y, STAGE.zFront + 0.05);
  }

  // 3. Pleated rear stage velvet cyclorama WITH luminous warm-champagne volumetric spotlight cone (zero olive mud!)
  const rayZ = zStageBack + 0.16;
  const cycSlices = 68;
  const cycRows = 14;
  const cycIndigo = hex("#170d26");
  const cycViolet = hex("#301842");
  const cycRoseWarm = hex("#8a4842");
  const cycChampagne = hex("#f5d89a");
  const cycId = mesh.freshId();
  const cycPt = (i: number, r: number): Vec3 => {
    const u = i / cycSlices;
    const v = r / cycRows;
    const x = mix(-6.6, 6.6, u);
    const y = mix(STAGE.y, ceilY - 0.1, v);
    // Smoothly flatten curtain fold amplitude at floor contact (v -> 0) so stage back edge is strictly straight, never lumpy hills!
    const bottomDamp = min(1, v / 0.22);
    const fold = 0.14 * bottomDamp * (1 - 0.35 * v) * cos(u * 28 * PI);
    return [x, y, rayZ + fold];
  };
  for (let i = 0; i < cycSlices; i++) {
    const uMid = (i + 0.5) / cycSlices;
    const xMid = mix(-6.6, 6.6, uMid);
    const foldShade = 0.66 + 0.44 * (0.5 + 0.5 * cos(uMid * 28 * PI));
    for (let r = 0; r < cycRows; r++) {
      const vMid = (r + 0.5) / cycRows;
      // Crisp volumetric limelight shaft widening from upper proscenium down around the singing gown
      const coneHalf = mix(2.75, 0.56, vMid);
      const normX = abs(xMid) / coneHalf;
      const beam = normX < 1 ? ((1 - normX * normX) ** 1.7) * (0.78 + 0.22 * vMid) : 0;
      const rayShimmer = 0.94 + 0.06 * cos(xMid * 7.5 + vMid * 1.5);
      // Two-stage warmth interpolation (indigo-violet -> warm rose-amber -> luminous champagne) avoids muddy olive greens!
      const darkCol: readonly [number, number, number] = [
        mix(cycIndigo[0], cycViolet[0], foldShade * 0.72),
        mix(cycIndigo[1], cycViolet[1], foldShade * 0.72),
        mix(cycIndigo[2], cycViolet[2], foldShade * 0.72),
      ];
      let litCol: readonly [number, number, number];
      if (beam < 0.42) {
        const k = beam / 0.42;
        litCol = [mix(darkCol[0], cycRoseWarm[0], k), mix(darkCol[1], cycRoseWarm[1], k), mix(darkCol[2], cycRoseWarm[2], k)];
      } else {
        const k = (beam - 0.42) / 0.58;
        litCol = [
          mix(cycRoseWarm[0], cycChampagne[0] * rayShimmer, k),
          mix(cycRoseWarm[1], cycChampagne[1] * rayShimmer, k),
          mix(cycRoseWarm[2], cycChampagne[2] * rayShimmer, k),
        ];
      }
      const look: Look = { color: litCol, skin: Skin.plaster, glow: mix(0.24, 1.05, beam), id: cycId };
      mesh.quad(cycPt(i, r), cycPt(i + 1, r), cycPt(i + 1, r + 1), cycPt(i, r + 1), look, [0, 0, 1]);
    }
  }
  // Crisp straight dark-mahogany & burnished-brass theatre stage baseboard across the cyclorama foot (razor-straight horizon line!)
  brick([-6.6, 6.6], [STAGE.y, STAGE.y + 0.13], [rayZ + 0.02, rayZ + 0.12], OP.mahoganyDark);
  brick([-6.6, 6.6], [STAGE.y + 0.12, STAGE.y + 0.155], [rayZ + 0.02, rayZ + 0.13], OP.brass);
  // Subtle tucked limelight housing high in the fly-loft (never pokes as a bright white disc behind the chandelier!)
  safeLathe(mesh, 0, ceilY - 0.32, -5.85, [[0.24, 0], [0.20, 0.22], [0.12, 0.32]], OP.bronze, 10);

  // Side stage wing curtains (legs) framing the stage depth
  for (const s of [-1, 1] as const) {
    velvetCurtain(mesh, s < 0 ? -6.4 : 3.6, s < 0 ? -3.6 : 6.4, STAGE.y, ceilY - 0.4, -5.8, 4, 0);
    velvetCurtain(mesh, s < 0 ? -6.4 : 4.0, s < 0 ? -4.0 : 6.4, STAGE.y, ceilY - 0.4, -7.4, 4, 0);
  }

  // 4. Grand Crimson-and-Gold Proscenium Arch (z = -2.85) + Parted Velvet Stage Curtains
  const archZ = -2.85;
  const openHalf = 4.35;
  const archSpring = 5.15;
  for (const s of [-1, 1] as const) {
    const xInner = s * openHalf;
    const xOuter = s * hallW;
    const xr: Range = s < 0 ? [xOuter, xInner] : [xInner, xOuter];
    brick(xr, [0, ceilY], [archZ - 0.35, archZ + 0.35], OP.wallPlum);
    const px = s * (openHalf + 0.36);
    brick([px - 0.45, px + 0.45], [0, 1.05], [archZ - 0.2, archZ + 0.58], OP.marble);
    safeLathe(mesh, px, 1.05, archZ + 0.26, [[0.38, 0], [0.34, 0.3], [0.30, 3.85], [0.38, 4.08], [0.46, 4.25]], OP.plasterCream, 12);
    for (const ringY of [1.1, 1.42, 4.95, 5.22]) {
      safeLathe(mesh, px, ringY, archZ + 0.26, [[0.34, 0], [0.44, 0.08], [0.42, 0.16], [0.34, 0.20]], OP.goldBright, 12);
    }
    const sx = s * (openHalf + 1.45);
    brick([sx - 0.14, sx + 0.14], [3.15, 3.72], [archZ + 0.34, archZ + 0.42], OP.gold);
    safeLathe(mesh, sx, 3.52, archZ + 0.56, [[0.03, 0], [0.09, 0.10], [0.07, 0.22]], OP.bulb, 8);
  }
  brick([-openHalf - 0.4, openHalf + 0.4], [archSpring + 1.55, ceilY], [archZ - 0.35, archZ + 0.35], OP.wallPlum);
  const archPts = (yOff: number, zOff: number): Vec3[] =>
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * PI;
      return [cos(a) * (openHalf + 0.2), archSpring + yOff + sin(a) * 1.85, archZ + zOff];
    });
  mesh.wire(archPts(0, 0.24), 0.30, OP.crimson, 8);
  mesh.wire(archPts(-0.24, 0.42), 0.095, OP.goldBright, 6);
  mesh.wire(archPts(0.26, 0.40), 0.11, OP.brass, 6);
  safeLathe(mesh, 0, archSpring + 1.92, archZ + 0.46, [[0, -0.32], [0.40, -0.14], [0.45, 0.08], [0.26, 0.32], [0, 0.40]], OP.goldBright, 8);
  velvetCurtain(mesh, -openHalf - 0.05, -2.55, STAGE.y, archSpring + 1.35, archZ - 0.38, 7, -1);
  velvetCurtain(mesh, 2.55, openHalf + 0.05, STAGE.y, archSpring + 1.35, archZ - 0.38, 7, 1);
  velvetSwag(mesh, -openHalf, -1.45, archSpring + 1.25, 0.80, archZ - 0.18, 1);
  velvetSwag(mesh, -1.45, 1.45, archSpring + 1.65, 0.88, archZ - 0.18, 1);
  velvetSwag(mesh, 1.45, openHalf, archSpring + 1.25, 0.80, archZ - 0.18, 1);

  // 5. Raked Auditorium Floor + Stalls Opera Seats (Rows 0..4, 13 seats wall-to-wall!) + Elevated Last Row (Row 5)
  brick([-hallW, hallW], [-0.2, 0.0], [STAGE.zFront, -0.35], OP.carpetDark);
  ROWS.forEach((row, idx) => {
    const z0 = idx === 0 ? -1.55 : (ROWS[idx - 1]!.z + row.z) * 0.5;
    const z1 = idx === ROWS.length - 1 ? 4.42 : (row.z + ROWS[idx + 1]!.z) * 0.5;
    brick([-hallW, hallW], [-0.2, row.y], [z0, z1], idx % 2 === 0 ? OP.carpet : OP.carpetDark);
  });
  // Dark plum carpeted last-row platform with sleek low mahogany step lip (NO flat grey slab or empty red bench-back!)
  const darkStep: Look = { color: hex("#261224"), skin: Skin.plaster, id: mesh.freshId() };
  brick([-hallW, hallW], [-0.2, LAST_ROW.y], [4.42, zBackWall], darkStep);
  brick([-5.25, 5.25], [LAST_ROW.y - 0.34, LAST_ROW.y + 0.03], [4.38, 4.46], OP.mahoganyDark);
  brick([-5.25, 5.25], [LAST_ROW.y + 0.01, LAST_ROW.y + 0.045], [4.37, 4.47], OP.brass);

  // Stamp sculpted Cairo opera seats across all 5 stalls rows (13 across -> zero bare risers!) + last row
  const seatMesh = operaSeat();
  ROWS.forEach((row, rIdx) => {
    const xs = seatXs(row.seats, row.span);
    xs.forEach((sx, sIdx) => {
      if (rIdx === SCRAPER_ROW && sIdx === SCRAPER_SEAT) return;
      const curveZ = -(sx * sx) * 0.015;
      stamp(mesh, seatMesh, { x: sx, y: row.y, z: row.z + curveZ, heading: PI });
    });
  });
  for (const sx of LAST_ROW_XS) {
    const curveZ = -(sx * sx) * 0.015;
    stamp(mesh, seatMesh, { x: sx, y: LAST_ROW.y, z: LAST_ROW.z + curveZ, heading: PI });
  }

  // 6. Two Ornate Tiers of Side Opera Boxes (curved gilded baroque swags, warm rear box glow, & 3 seated spectators in EVERY box!)
  const boxWatcher = new PaintMesh();
  addSeatedWatcher(boxWatcher, 0, 0, 7, OP.watcherCoat, OP.watcherShawl, OP.watcherFace);
  const boxRearWarm: Look = { color: hex("#6e2a2c"), glow: 0.32, skin: Skin.plaster, id: mesh.freshId() };
  for (const tier of [{ y: 2.30, h: 2.45 }, { y: 4.90, h: 2.55 }] as const) {
    for (const s of [-1, 1] as const) {
      const innerX = s * 5.15;
      const outerX = s * hallW;
      const xr: Range = s < 0 ? [outerX, innerX] : [innerX, outerX];
      brick(xr, [tier.y - 0.22, tier.y], [-2.4, zBackWall], OP.wallPlum, "");
      // Warm dimly backlit crimson wallpaper inside the rear of each opera box so dark box spectators read crisply in silhouette!
      const rearX: Range = s < 0 ? [outerX + 0.05, outerX + 0.14] : [outerX - 0.14, outerX - 0.05];
      brick(rearX, [tier.y + 0.2, tier.y + tier.h - 0.2], [-2.3, zBackWall - 0.1], boxRearWarm);
      const f0 = s < 0 ? innerX - 0.14 : innerX;
      const f1 = s < 0 ? innerX : innerX + 0.14;
      brick([f0, f1], [tier.y, tier.y + 0.80], [-2.4, zBackWall], OP.plasterSage);
      brick([f0 - 0.03, f1 + 0.03], [tier.y + 0.80, tier.y + 0.94], [-2.4, zBackWall], OP.crimson);
      brick([f0 - 0.04, f1 + 0.04], [tier.y - 0.04, tier.y + 0.05], [-2.4, zBackWall], OP.brass);
      brick([f0 - 0.04, f1 + 0.04], [tier.y + 0.74, tier.y + 0.80], [-2.4, zBackWall], OP.gold);

      for (let b = 0; b < 4; b++) {
        const bz0 = -2.2 + b * 2.2;
        const bz1 = bz0 + 2.2;
        const bzMid = bz0 + 1.1;
        brick(xr, [tier.y, tier.y + tier.h], [bz0 - 0.07, bz0 + 0.07], OP.velvetDark);
        safeLathe(mesh, innerX - s * 0.08, tier.y + 0.94, bz0, [[0.07, 0], [0.06, tier.h - 1.12], [0.10, tier.h - 0.94]], OP.gold, 8);
        // Sculpted gilt medallion + smooth 9-point curved baroque swags on each box front (zero sharp zig-zag W!)
        const mx = innerX - s * 0.09;
        safeLathe(mesh, mx, tier.y + 0.42, bzMid, [[0, -0.20], [0.075, -0.06], [0.08, 0.06], [0, 0.20]], OP.goldBright, 8);
        for (const sideDir of [-1, 1]) {
          const swagPts = Array.from({ length: 9 }, (_, k): Vec3 => {
            const t = k / 8;
            const zPt = mix(bzMid + sideDir * 0.94, bzMid + sideDir * 0.16, t);
            const drop = 0.28 * sin(t * PI);
            const yPt = mix(tier.y + 0.64, tier.y + 0.50, t) - drop;
            return [mx - s * 0.02 * sin(t * PI), yPt, zPt];
          });
          mesh.wire(swagPts, 0.022, OP.gold, 5);
        }
        // Draped crimson box curtains & curved top valance
        const curX: Range = s < 0 ? [innerX - 0.04, innerX + 0.22] : [innerX - 0.22, innerX + 0.04];
        brick(curX, [tier.y + 0.94, tier.y + tier.h - 0.1], [bz0 + 0.08, bz0 + 0.34], OP.crimson);
        brick(curX, [tier.y + tier.h - 0.42, tier.y + tier.h - 0.08], [bz0 + 0.08, bz1 - 0.08], OP.scarlet);
        safeLathe(mesh, innerX - s * 0.16, tier.y + 1.55, bz0 + 0.12, [[0, 0], [0.055, 0.065], [0, 0.13]], OP.bulb, 6);
        // 3 clearly readable dark faceless spectators seated right at the rail in EVERY box across both tiers!
        for (const [dz, dxOff] of [[-0.56, 0.28], [0.04, 0.32], [0.64, 0.36]] as const) {
          stamp(mesh, boxWatcher, {
            x: innerX + s * dxOff,
            y: tier.y + 0.64,
            z: bzMid + dz,
            heading: s < 0 ? -PI * 0.65 : PI * 0.65,
          });
        }
      }
    }
  }

  // 7. Grand Crystal Chandelier (`opera-chandelier`, 0.84x -> 3.53 m tall, hanging at z = -1.25 from y = 8.2 down to 4.67 m!)
  const chandScale = 0.84;
  const chand = operaChandelier(chandScale);
  stamp(mesh, chand, { x: 0, y: ceilY - 4.2 * chandScale, z: medZ, heading: 0 });

  return {
    mesh,
    river: false,
    lamps: [
      // Balanced cinematic warm-champagne limelight (preserves rich burgundy wine velvet & antique gold without neon blow-out!)
      light(0, 3.0, -4.6, "#f5cf96", 0.58, 5.2),
      light(0, 1.9, -3.3, "#e8a862", 0.30, 4.6),
      // Warm footlight glow washing the stage apron & proscenium pilasters
      light(-2.5, 1.45, -2.8, "#d88c48", 0.28, 4.6),
      light(2.5, 1.45, -2.8, "#d88c48", 0.28, 4.6),
      // Grand chandelier warm golden radiance illuminating the proscenium & upper stalls
      light(0, 5.4, medZ, "#f2c482", 0.68, 8.8),
      // Subtle warm atmospheric side-box glow so crimson balconies & silhouettes read with rich depth
      light(-5.3, 3.4, 1.8, "#a86848", 0.36, 6.2),
      light(5.3, 3.4, 1.8, "#a86848", 0.36, 6.2),
      // Subtle deep amber side-rim for Samira so her wool coat stays rich warm camel (never bleached cream!)
      light(2.25, 2.55, 4.45, "#b87030", 0.16, 3.4),
    ],
    walls: [
      solid([-hallW - 0.25, hallW + 0.25], [zStageBack - 0.25, zStageBack], ceilY),
      solid([-hallW - 0.25, hallW + 0.25], [zBackWall, zBackWall + 0.25], ceilY),
      solid([-hallW - 0.25, -hallW], [zStageBack, zBackWall], ceilY),
      solid([hallW, hallW + 0.25], [zStageBack, zBackWall], ceilY),
    ],
  };
}

// ---------- Cutscene Motion Helpers ----------

/** Smoothly damps singing oscillation before `AT_REST` so reduced-motion stills settle gracefully. */
const singingEnvelope = (t: number): number => 1 - ramp(18, 26, t);

/** Builds the 3 synchronized gown parts with lyrical singing breath (sleeves rising +6..10 deg & collar lifting ~1.3 cm on ~3 s aria cycle!). */
function singingGownThings(t: number, intensity = 1): Thing[] {
  const calm = singingEnvelope(t) * intensity;
  const aria = 0.5 + 0.5 * sin(t * 2.05 - 0.3); // ~3.06 s lyrical operatic breath cycle
  const sway = 0.032 * sin(t * 1.15) * calm + 0;
  const turn = 0.055 * sin(t * 0.78 + 0.4) * calm + 0;
  // Graceful lifted singing pose: rises +6..+10 deg on crescendo, settling to a poised +5 deg aria hold at AT_REST (never scarecrow-flat!)
  const breath = (0.085 + 0.095 * (aria * 2 - 1) * calm) + 0;
  const liftY = (0.014 * aria * calm) + 0;
  const [gx, gy, gz] = GOWN_AT;

  const shoulderPos = (side: 1 | -1): V3 => {
    const sx = (side * SHOULDER_PIVOT_CM[0]) / 100;
    const sy = SHOULDER_PIVOT_CM[1] / 100;
    const sz = SHOULDER_PIVOT_CM[2] / 100;
    const rx = sx * cos(turn) + sz * sin(turn);
    const rz = -sx * sin(turn) + sz * cos(turn);
    return [gx + rx + sin(sway) * sy, gy + liftY + sy * cos(sway), gz + rz];
  };

  return [
    { model: "gownBody", at: [gx, gy + liftY, gz], turn, tip: sway, heading: PI / 2 },
    { model: "gownSleeveL", at: shoulderPos(1), turn, tip: sway - breath + 0, heading: PI / 2 },
    { model: "gownSleeveR", at: shoulderPos(-1), turn, tip: sway + breath + 0, heading: PI / 2 },
  ];
}

/**
 * Builds all 5 packed stalls rows + last-row neighbours + the scraping chair.
 * Accepts per-row `leanAt(rowIndex)` so Shot 1 can stagger a chilling 0.07 s ripple wave right after the scrape,
 * pitching every single row from tall upright (+0.12 rad) sharply forward (-0.68 rad, Δy -17 cm, Δz -24 cm) in unison!
 */
function audienceThings(leanAt: (rowIndex: number) => number, scrape: number): Thing[] {
  const scraperX = seatXs(ROWS[SCRAPER_ROW]!.seats, ROWS[SCRAPER_ROW]!.span)[SCRAPER_SEAT]!;
  const scraperRow = ROWS[SCRAPER_ROW]!;
  const scraperCurveZ = -(scraperX * scraperX) * 0.015;
  const things: Thing[] = ROWS.map((row, idx) => {
    const l = leanAt(idx);
    return {
      model: `row${idx}`,
      at: [0, row.y + 0.45 + mix(0.06, -0.15, l), row.z - 0.02 + mix(0.06, -0.24, l)],
      tip: mix(0.12, -0.68, l),
      heading: 0,
    };
  });
  const lastL = leanAt(ROWS.length);
  things.push({
    model: "rowLast",
    at: [0, LAST_ROW.y + 0.45 + mix(0.06, -0.15, lastL), LAST_ROW.z - 0.02 + mix(0.06, -0.24, lastL)],
    tip: mix(0.12, -0.68, lastL),
    heading: 0,
  });
  const scraperL = leanAt(SCRAPER_ROW);
  things.push({
    model: "scraper",
    at: [scraperX - 0.08 * scrape, scraperRow.y, scraperRow.z + scraperCurveZ + 0.09 * scrape],
    turn: 0.16 * scrape,
    tip: mix(0.06, -0.24, scraperL),
    heading: 0,
  });
  return things;
}

const samiraSeated = (t: number) =>
  act("samira", t, {
    at: SAMIRA_PLACE,
    heading: SAMIRA_PLACE.heading,
    rest: "lap",
    watch: [GOWN_AT[0], GOWN_AT[1] + 1.45, GOWN_AT[2]],
  });

// ---------- The 4 Dream Shots ----------

/**
 * 0. "My gown. Singing."
 * 1. "Every seat is taken. A chair scrapes, and they all lean forward. I'm in the last row, in my coat."
 * 2. "Who's in the gown?"
 * 3. "Nobody. They haven't noticed. She's very good."
 */
const SHOTS: readonly Shot[] = [
  // Shot 0: Grand crimson-and-gold Cairo opera stage bathed in warm champagne limelight; wine-red petal gown breathing/singing under the chandelier.
  (t, tall) => ({
    ...DREAMT,
    camera: glide(
      shot(tall ? [-0.52, 2.34, 2.95] : [-0.72, 2.28, 2.45], [0, tall ? 2.66 : 2.86, GOWN_AT[2]], tall ? 48 : 52),
      shot(tall ? [-0.22, 2.26, 2.05] : [-0.28, 2.22, 1.55], [0, tall ? 2.52 : 2.66, GOWN_AT[2]], tall ? 46 : 48),
      10,
      t,
    ),
    cast: { samira: samiraSeated(t) },
    things: [...singingGownThings(t, 1), ...audienceThings(() => 0.2, 0)],
  }),

  // Shot 1: Over-the-shoulder from the last row past Samira (rich camel coat clearly above subtitle band, pink lower hem cropped cleanly!);
  // a chair scrapes and every dark spectator across all rows ripples forward in chilling unison!
  (t, tall) => {
    const scrape = ramp(0.95, 1.55, t);
    const leanAt = (rowIdx: number): number => {
      const delay = abs(rowIdx - SCRAPER_ROW) * 0.08;
      return ramp(1.40 + delay, 2.65 + delay, t);
    };
    return {
      ...DREAMT,
      camera: glide(
        shot(tall ? [0.64, 2.46, 6.38] : [0.22, 2.41, 6.22], [tall ? 0.38 : 0.06, tall ? 1.94 : 1.84, GOWN_AT[2]], tall ? 46 : 48),
        shot(tall ? [0.64, 2.46, 6.14] : [0.26, 2.41, 6.06], [tall ? 0.36 : 0.05, tall ? 1.92 : 1.82, GOWN_AT[2]], tall ? 45 : 46),
        11,
        t,
      ),
      cast: { samira: samiraSeated(t) },
      things: [...singingGownThings(t, 0.9), ...audienceThings(leanAt, scrape)],
    };
  },

  // Shot 2: "Who's in the gown?" Elevated ~12 deg downward & ~14 deg off-axis push-in showing straight INTO the hollow gold collar AND empty flared cuff!
  (t, tall) => ({
    ...DREAMT,
    camera: glide(
      shot(tall ? [0.64, 3.04, -1.02] : [0.78, 3.04, -1.52], [0, 2.22, GOWN_AT[2]], tall ? 46 : 43),
      shot(tall ? [0.54, 3.16, -1.84] : [0.66, 3.16, -2.38], [0, 2.34, GOWN_AT[2]], tall ? 42 : 39),
      9,
      t,
    ),
    cast: { samira: samiraSeated(t) },
    things: [...singingGownThings(t, 1), ...audienceThings(() => 1, 1)],
  }),

  // Shot 3: "Nobody. They haven't noticed. She's very good."
  // Close elevated reveal straight into the burnished-gold & amber hollow collar, framing the packed dark leaning audience AND lone Samira in the last row!
  (t, tall) => ({
    ...DREAMT,
    camera: glide(
      shot(tall ? [0.20, 2.96, -5.68] : [0.24, 2.83, -5.74], [0.06, tall ? 2.40 : 2.52, GOWN_AT[2] + 0.14], tall ? 46 : 45),
      shot(tall ? [0.08, 3.00, -5.78] : [0.12, 2.86, -5.84], [0.06, tall ? 2.38 : 2.50, GOWN_AT[2] + 0.16], tall ? 43 : 42),
      10,
      t,
    ),
    cast: { samira: samiraSeated(t) },
    things: [...singingGownThings(t, 0.85), ...audienceThings(() => 1, 1)],
  }),
];

export const dream: DreamCutscene = {
  shots: SHOTS,
  room: operaHouseRoom,
  things: {
    gownBody: gownTorsoOnly,
    gownSleeveL: () => gownSleeveOnly(1),
    gownSleeveR: () => gownSleeveOnly(-1),
    row0: () => buildAudienceRow(0),
    row1: () => buildAudienceRow(1),
    row2: () => buildAudienceRow(2),
    row3: () => buildAudienceRow(3, SCRAPER_SEAT),
    row4: () => buildAudienceRow(4),
    rowLast: () => buildAudienceRow(ROWS.length),
    scraper: buildScrapingChair,
  },
  models: [
    { name: "opera-gown", build: operaGown },
    { name: "opera-chandelier", build: operaChandelier },
  ],
};
