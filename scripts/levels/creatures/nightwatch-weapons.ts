import { cross, type Look, norm, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part } from "../../arena/creatures/rig";
import { addMesh, JOINTS, NW, SIDES } from "./nightwatch-kit";
import { mix, type Place, place, TURN } from "./terror-kit";

/**
 * Part 6 of Stage 3 ("The Night Watch"):
 * - Pair of chained broken wrought-iron bed footboards (`bedframeL`, `bedframeR`) hanging from the lower
 *   skeletal hands (`JOINTS.bedframeL/R`) on interlocking oval iron chains, with cast-brass corner elbows,
 *   turned brass finials, arched top rail, welded gothic scrollwork truss, 6 collared spindles, chipped rusted
 *   apron, and jagged sheared lower leg stubs hovering safely above the floor (`y >= 0.21 m`).
 * - Pair of hovering ember-rimmed louvered window shutters (`shutterL`, `shutterR`) centered at
 *   `JOINTS.shutterL/R`, angled ~18° inward toward the viewer, with 10 angled 3D louvered slats, open gaps,
 *   forged black iron corner brackets & barrel hinges, brass latch hardware, and crisp `lit: "threat"` outer border.
 */

export const WEAPONS_BONES: readonly Bone[] = [
  { name: "bedframeL", parent: "handLL", at: JOINTS.bedframeL },
  { name: "bedframeR", parent: "handLR", at: JOINTS.bedframeR },
  { name: "shutterL", parent: "spine", at: JOINTS.shutterL },
  { name: "shutterR", parent: "spine", at: JOINTS.shutterR },
];

const span = (a: number, b: number): readonly [number, number] => (a <= b ? [a, b] : [b, a]);
const addV = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const subV = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

interface BoxLooks {
  s?: Look;
  n?: Look;
  e?: Look;
  w?: Look;
  t?: Look;
  b?: Look;
}

/** Oriented flat-shaded box in a right-handed Place frame with optional per-face looks and face skips (n s e w t b). */
function obox(
  mesh: PaintMesh,
  at: Place,
  [x0, x1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  look: Look,
  skip = "",
  faces?: BoxLooks,
): void {
  const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, l: Look): void => {
    facet(mesh, a, b, c, l);
    facet(mesh, a, c, d, l);
  };
  if (!skip.includes("s")) q(at(x0, y0, z1), at(x1, y0, z1), at(x1, y1, z1), at(x0, y1, z1), faces?.s ?? look);
  if (!skip.includes("n")) q(at(x1, y0, z0), at(x0, y0, z0), at(x0, y1, z0), at(x1, y1, z0), faces?.n ?? look);
  if (!skip.includes("e")) q(at(x1, y0, z1), at(x1, y0, z0), at(x1, y1, z0), at(x1, y1, z1), faces?.e ?? look);
  if (!skip.includes("w")) q(at(x0, y0, z0), at(x0, y0, z1), at(x0, y1, z1), at(x0, y1, z0), faces?.w ?? look);
  if (!skip.includes("t")) q(at(x0, y1, z1), at(x1, y1, z1), at(x1, y1, z0), at(x0, y1, z0), faces?.t ?? look);
  if (!skip.includes("b")) q(at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1), faces?.b ?? look);
}

/** Tiny 4-faced iron/brass rivet stud protruding along `n` from `at` (4 tris). */
function rivet(mesh: PaintMesh, at: Vec3, n: Vec3, r: number, h: number, look: Look): void {
  const d = norm(n);
  const u = norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
  const v = cross(d, u);
  const base: Vec3[] = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * TURN + Math.PI / 4;
    return [
      at[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * r,
      at[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * r,
      at[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * r,
    ];
  });
  const tip = addV(at, d, h);
  for (let i = 0; i < 4; i++) facet(mesh, base[i]!, base[(i + 1) % 4]!, tip, look);
}

/** Open or capped faceted swept tube along `points` with per-ring `radii` (exact triangle control). */
function sweptTube(
  mesh: PaintMesh,
  points: readonly Vec3[],
  radii: readonly number[],
  look: Look | ((ring: number, side: number) => Look),
  sides = 4,
  ends: "both" | "first" | "last" | "none" = "none",
): void {
  let u: Vec3 | null = null;
  const rings = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)]!;
    const b = points[Math.min(points.length - 1, i + 1)]!;
    const d = norm(subV(b, a));
    const from: Vec3 = u ?? (Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]);
    const v = norm(cross(d, from));
    const across = cross(v, d);
    u = across;
    const r = radii[i]!;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const ang = (s / sides) * TURN;
      const c = Math.cos(ang) * r;
      const n = Math.sin(ang) * r;
      return [p[0] + across[0] * c + v[0] * n, p[1] + across[1] * c + v[1] * n, p[2] + across[2] * c + v[2] * n];
    });
  });
  loft(mesh, rings, look, ends);
}

/** Sculpted bipyramid/faceted diamond collar or bead around local Y axis (only 2*sides tris!). */
function bead(mesh: PaintMesh, at: Place, cx: number, cy: number, cz: number, r: number, h: number, look: Look, sides = 4): void {
  const ringPts = Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * TURN + Math.PI / sides;
    return at(cx + Math.sin(a) * r, cy, cz + Math.cos(a) * r);
  });
  const top = at(cx, cy + h, cz);
  const bot = at(cx, cy - h, cz);
  for (let i = 0; i < sides; i++) {
    const p = ringPts[i]!;
    const q = ringPts[(i + 1) % sides]!;
    facet(mesh, p, q, top, look);
    facet(mesh, q, p, bot, look);
  }
}

/** Crisp beveled wrought-iron band collar around a vertical post (only 4*sides tris, no wasted caps). */
function bandCollar(mesh: PaintMesh, at: Place, cx: number, cy: number, cz: number, rInner: number, rOuter: number, hh: number, look: Look, sides = 5): void {
  const makeRing = (y: number, r: number): Vec3[] =>
    Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * TURN;
      return at(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r);
    });
  loft(mesh, [makeRing(cy - hh, rInner), makeRing(cy - hh * 0.35, rOuter), makeRing(cy + hh * 0.35, rOuter), makeRing(cy + hh, rInner)], look, "none");
}

/** Single continuous turned Victorian brass ball-and-spire finial perched cleanly atop a corner post (35 tris!). */
function turnedFinial(mesh: PaintMesh, at: Place, cx: number, baseY: number, cz: number): void {
  const profile: readonly [number, number][] = [
    [0.022, 0.0],
    [0.014, 0.010],
    [0.030, 0.030],
    [0.027, 0.052],
    [0.008, 0.066],
  ];
  const sides = 5;
  const rings = profile.map(([r, dy]) =>
    Array.from({ length: sides }, (_, i): Vec3 => {
      const a = (i / sides) * TURN;
      return at(cx + Math.sin(a) * r, baseY + dy, cz + Math.cos(a) * r);
    }),
  );
  loft(mesh, rings, (r, i) => (r === 0 || r === 3 ? NW.patina : i % 2 === 0 ? NW.brass : NW.patina), "none");
  // Crisp spire tip cone (5 tris)
  const apex = at(cx, baseY + 0.084, cz);
  const topRing = rings[rings.length - 1]!;
  for (let i = 0; i < sides; i++) facet(mesh, topRing[i]!, topRing[(i + 1) % sides]!, apex, NW.brass);
}

/**
 * Closed forged oval chain link oriented in the `(axis, flat)` plane with `normal = axis x flat`.
 * Built as a 6-segment forged stadium loop with 4-sided diamond cross-section (48 tris, watertight).
 */
function ovalLink(
  mesh: PaintMesh,
  center: Vec3,
  axis: Vec3,
  flat: Vec3,
  outerLen: number,
  outerWid: number,
  r: number,
  look: Look,
  highlight: Look,
): void {
  const aDir = norm(axis);
  const fDir = norm(flat);
  const nDir = norm(cross(aDir, fDir));
  const hl = Math.max(0.004, outerLen * 0.5 - outerWid * 0.5);
  const rw = Math.max(r * 1.18, outerWid * 0.5 - r);

  const pts: readonly [number, number, number, number][] = [
    [hl + rw, 0, 1, 0],
    [hl * 0.78 + rw * 0.42, rw * 0.90, 0.42, 0.91],
    [-hl * 0.78 - rw * 0.42, rw * 0.90, -0.42, 0.91],
    [-hl - rw, 0, -1, 0],
    [-hl * 0.78 - rw * 0.42, -rw * 0.90, -0.42, -0.91],
    [hl * 0.78 + rw * 0.42, -rw * 0.90, 0.42, -0.91],
  ];

  const rings: Vec3[][] = pts.map(([la, lf, ra, rf]) => {
    const p: Vec3 = [
      center[0] + aDir[0] * la + fDir[0] * lf,
      center[1] + aDir[1] * la + fDir[1] * lf,
      center[2] + aDir[2] * la + fDir[2] * lf,
    ];
    const rad: Vec3 = norm([aDir[0] * ra + fDir[0] * rf, aDir[1] * ra + fDir[1] * rf, aDir[2] * ra + fDir[2] * rf]);
    return [addV(p, rad, r), addV(p, nDir, -r), addV(p, rad, -r), addV(p, nDir, r)];
  });

  const n = rings.length;
  for (let i = 0; i < n; i++) {
    const a = rings[i]!;
    const b = rings[(i + 1) % n]!;
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      const mat = k === 0 || k === 3 ? highlight : look;
      facet(mesh, a[k]!, a[k2]!, b[k2]!, mat);
      facet(mesh, a[k]!, b[k2]!, b[k]!, mat);
    }
  }
}

/**
 * Builds one hovering ember-rimmed wooden louvered shutter (`0.66 m × 1.28 m × 0.075 m`)
 * centered at `JOINTS.shutterL/R`, yawed ~18° inward toward the viewer.
 */
function buildShutter(woodMesh: PaintMesh, threatMesh: PaintMesh, s: number): void {
  const anchor = s > 0 ? JOINTS.shutterL : JOINTS.shutterR;
  const at = place(anchor, [0, -s * 0.314, 0]);

  const hw = 0.312; // 62.4 cm outer wood (+ 1.8 cm ember rim each side = 66.0 cm)
  const hh = 0.624; // 124.8 cm outer wood (+ 1.8 cm ember rim top/bot = 128.4 cm)
  const hd = 0.0375; // 7.5 cm wood frame depth
  const sw = 0.088; // vertical outer stile width
  const rh = 0.062; // top/bottom rail height matching reference shutter bay opening
  const innerX = hw - sw; // 0.224 m
  const innerY = hh - rh; // 0.562 m

  // 1. Dark weathered gothic wooden outer stiles & top/bottom rails
  const stileFaces: BoxLooks = { s: NW.woodDark, n: NW.woodDark, e: NW.woodDark, w: NW.woodDark, t: NW.wood, b: NW.woodDark };
  obox(woodMesh, at, [-hw, -innerX], [-hh, hh], [-hd, hd], NW.woodDark, "", stileFaces);
  obox(woodMesh, at, [innerX, hw], [-hh, hh], [-hd, hd], NW.woodDark, "", stileFaces);
  obox(woodMesh, at, [-innerX, innerX], [innerY, hh], [-hd, hd], NW.woodDark, "ew", { s: NW.woodDark, n: NW.woodDark, t: NW.wood, b: NW.woodDark });
  obox(woodMesh, at, [-innerX, innerX], [-hh, -innerY], [-hd, hd], NW.woodDark, "ew", { s: NW.woodDark, n: NW.woodDark, t: NW.wood, b: NW.woodDark });

  // 2. Ten sculpted angled 3D louvered wooden slats calibrated to exact reference open-slit rhythm
  const slatCount = 10;
  const chord = 0.104;
  const thick = 0.015;
  const tilt = 0.69; // ~39.5° downward-front pitch for crisp 2.6 cm open gothic louver slits
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // Dark weathered gothic timber: NW.wood upper blade, crisp NW.woodLit leading drip lip, NW.woodDark underside
  const slatFaces: BoxLooks = { t: NW.wood, s: NW.woodLit, b: NW.woodDark, n: NW.woodDark };
  for (let i = 0; i < slatCount; i++) {
    const k = i / (slatCount - 1);
    const cy = lerp(-innerY + 0.068, innerY - 0.056, k);
    const atSlat: Place = (lx, ly, lz) => {
      const y = cy + ly * ct - lz * st;
      const z = 0.005 + ly * st + lz * ct;
      return at(lx, y, z);
    };
    obox(
      woodMesh,
      atSlat,
      [-innerX - 0.004, innerX + 0.004],
      [-thick * 0.5, thick * 0.5],
      [-chord * 0.5, chord * 0.5],
      NW.wood,
      "ew",
      slatFaces,
    );
  }

  // 3. Forged black iron L-shaped corner strap brackets on front & back faces + corner rivets
  const strapLen = 0.142;
  const strapW = 0.030;
  const strapT = 0.008;
  const edgePad = 0.016;
  const frontNorm = subV(at(0, 0, 1), at(0, 0, 0));
  for (const sx of SIDES) {
    for (const sy of SIDES) {
      const xOut = sx * (hw - edgePad);
      const xIn = sx * (hw - edgePad - strapW);
      const xArm = sx * (hw - edgePad - strapLen);
      const yOut = sy * (hh - edgePad);
      const yIn = sy * (hh - edgePad - strapW);
      const yArm = sy * (hh - edgePad - strapLen);

      obox(woodMesh, at, span(xOut, xArm), span(yOut, yIn), [hd, hd + strapT], NW.iron, "n", { s: NW.ironLit });
      obox(woodMesh, at, span(xOut, xIn), span(yIn, yArm), [hd, hd + strapT], NW.iron, "n", { s: NW.ironLit });
      obox(woodMesh, at, span(xOut, xArm), span(yOut, yIn), [-hd - strapT * 0.85, -hd], NW.iron, "sb");
      rivet(woodMesh, at(sx * (hw - edgePad - strapW * 0.5), sy * (hh - edgePad - strapW * 0.5), hd + strapT), frontNorm, 0.008, 0.007, NW.ironLit);
    }
  }

  // 4. Forged black iron barrel hinges integrated cleanly with the top & bottom outer corner L-brackets (uninterrupted ember rim!)
  for (const hy of [-0.472, 0.472]) {
    // Slender forged pintle leaf emerging cleanly from behind the outer stile edge into the proud hinge barrel
    obox(woodMesh, at, span(s * (hw - 0.022), s * (hw + 0.026)), [hy - 0.018, hy + 0.018], [-0.010, 0.010], NW.iron, "ew");
    const bx = s * (hw + 0.031);
    sweptTube(
      woodMesh,
      [at(bx, hy - 0.048, 0), at(bx, hy + 0.048, 0)],
      [0.014, 0.014],
      (_, side) => (side % 2 === 0 ? NW.ironLit : NW.iron),
      5,
      "both",
    );
  }

  // 5. Forged brass latch & sliding bolt hardware mounted on the inner stile mid-height
  const ix = -s * (hw - sw * 0.5);
  obox(woodMesh, at, [ix - 0.022, ix + 0.022], [-0.072, 0.072], [hd, hd + 0.010], NW.bronze, "n", { s: NW.patina });
  obox(woodMesh, at, span(-s * (hw + 0.006), ix + s * 0.012), [-0.013, 0.013], [hd + 0.008, hd + 0.024], NW.brass, "n");
  bead(woodMesh, at, ix + s * 0.010, 0, hd + 0.028, 0.016, 0.022, NW.brass, 4);

  // 6. Crisp glowing EMBER-RED outer threat border (`lit: "threat"`, `NW.ember`)
  const inW = hw - 0.010;
  const inH = hh - 0.010;
  const outW = hw + 0.018;
  const outH = hh + 0.018;
  const zLip = hd + 0.0055;
  const zOut = hd - 0.002;
  const zWood = hd - 0.001;
  const corners: readonly [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const borderRings: Vec3[][] = corners.map(([cx, cy]) => [
    at(cx * inW, cy * inH, zWood),
    at(cx * inW, cy * inH, zLip),
    at(cx * outW, cy * outH, zOut),
    at(cx * outW, cy * outH, -zOut),
    at(cx * inW, cy * inH, -zLip),
    at(cx * inW, cy * inH, -zWood),
  ]);
  for (let i = 0; i < 4; i++) {
    const a = borderRings[i]!;
    const b = borderRings[(i + 1) % 4]!;
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6;
      facet(threatMesh, a[k]!, b[k]!, b[k2]!, NW.ember);
      facet(threatMesh, a[k]!, b[k2]!, a[k2]!, NW.ember);
    }
  }
}

/**
 * Builds one chained broken wrought-iron bed footboard (`~0.88 m × 0.62 m`) hanging outward and down
 * from `JOINTS.bedframeL/R` on a `~0.55 m` interlocking oval iron chain, hovering safely above `y >= 0.21 m`.
 */
function buildChainedBedframe(mesh: PaintMesh, s: number): void {
  const grip = s > 0 ? JOINTS.bedframeL : JOINTS.bedframeR; // [±1.30, 1.44, 0.25]
  const attach: Vec3 = [s * 1.65, 1.02, 0.31]; // 0.550 m chain length outward & down

  // 1. Heavy forged interlocking oval iron chain (6 arc-length-spaced links canted ±45° -> continuous solid overlap, zero gaps!)
  const chainVec = subV(attach, grip);
  const chainAxis = norm(chainVec);
  const baseA = norm(cross([0, 0, 1], chainAxis));
  const baseB = norm(cross(chainAxis, baseA));
  // Rotate basis 45° around chainAxis so alternating links face +45° and -45° instead of razor-edge-on!
  const diagA = norm(addV(baseA, baseB, 1));
  const diagB = norm(addV(baseA, baseB, -1));
  const chainKs = [0, 0.15, 0.31, 0.50, 0.725, 1] as const;
  for (let i = 0; i < chainKs.length; i++) {
    const k = chainKs[i]!;
    const p = mix(grip, attach, k);
    const center: Vec3 = [p[0], p[1] - 0.075 * 4 * k * (1 - k), p[2]];
    const kNext = Math.min(1, k + 0.08);
    const kPrev = Math.max(0, k - 0.08);
    const pNext = mix(grip, attach, kNext);
    const pPrev = mix(grip, attach, kPrev);
    const tan = norm([
      pNext[0] - pPrev[0],
      pNext[1] - 0.075 * 4 * kNext * (1 - kNext) - (pPrev[1] - 0.075 * 4 * kPrev * (1 - kPrev)),
      pNext[2] - pPrev[2],
    ]);
    const planeU = norm(cross(tan, i % 2 === 0 ? diagB : diagA));
    const isEnd = i === 0 || i === chainKs.length - 1;
    ovalLink(
      mesh,
      center,
      tan,
      planeU,
      0.168,
      0.064,
      isEnd ? 0.0135 : 0.0128,
      i % 3 === 1 ? NW.ironRust : NW.iron,
      NW.ironLit,
    );
  }

  // 2. Tilted broken wrought-iron bed footboard frame (`0.88 m` wide × `0.62 m` tall)
  const at = place(attach, [0.08, -s * 0.38, -s * 0.225]);
  const xIn = s * 0.024;
  const xOut = s * 0.856; // 88.0 cm outer post-to-post width
  const xMid = s * 0.440;

  // Forged iron shackle clevis bolted cleanly onto the inner brass corner elbow where Link 6 loops through
  mesh.bar(at(xIn, -0.055, 0), at(xIn - s * 0.032, -0.018, 0), 0.013, NW.ironLit, 4);
  bead(mesh, at, xIn - s * 0.026, -0.024, 0, 0.021, 0.021, NW.iron, 4);

  // 3. Vertical wrought-iron corner posts, collars, curved brass corner elbows, turned finials & ragged sheared leg stubs
  for (let pIdx = 0; pIdx < 2; pIdx++) {
    const px = pIdx === 0 ? xIn : xOut;
    const isOuter = pIdx === 1;
    const postInward = isOuter ? -s : s;

    // Cohesive dark wrought-iron corner post shaft (consistent metallic shading without harsh horizontal stripes)
    sweptTube(
      mesh,
      [at(px, -0.525, 0), at(px, -0.115, 0)],
      [0.024, 0.024],
      (_, side) => (side === 1 || side === 2 ? NW.ironLit : NW.iron),
      5,
      "none",
    );

    // Sculpted forged iron collar bands at upper spindle rail (-0.115) and lower leg ferrule (-0.515)
    bandCollar(mesh, at, px, -0.115, 0, 0.022, 0.032, 0.019, NW.ironLit, 5);
    bandCollar(mesh, at, px, -0.515, 0, 0.022, 0.033, 0.021, NW.ironLit, 5);

    // Ornate curved cast-brass corner elbow sweeping smoothly from vertical post into the arched top rail
    sweptTube(
      mesh,
      [
        at(px, -0.112, 0),
        at(px + postInward * 0.008, -0.068, 0),
        at(px + postInward * 0.038, -0.036, 0),
        at(px + postInward * 0.088, -0.028, 0),
      ],
      [0.027, 0.030, 0.027, 0.019],
      (_, side) => (side === 0 || side === 1 ? NW.brass : NW.patina),
      5,
      "none",
    );
    // Single continuous turned Victorian brass ball-and-spire finial seated cleanly atop the brass corner shoulder
    turnedFinial(mesh, at, px + postInward * 0.006, -0.038, 0);

    // Ragged sheared lower iron leg stub: jagged hollow-post fracture with asymmetric torn iron fangs (-0.522 to -0.624)
    const tipMain = isOuter ? -0.622 : -0.608;
    const tipSub = isOuter ? -0.578 : -0.588;
    const outEdge = isOuter ? s * 0.013 : -s * 0.011;
    const inEdge = isOuter ? -s * 0.012 : s * 0.012;
    const leanZ = isOuter ? 0.010 : -0.008;
    // Fractured hollow-post neck just beneath ferrule before splitting into twin torn fangs
    sweptTube(
      mesh,
      [at(px, -0.520, 0), at(px + outEdge * 0.45, -0.556, leanZ * 0.4), at(px + outEdge * 1.1, tipMain, leanZ)],
      [0.023, 0.017, 0.004],
      (r) => (r >= 1 ? NW.ironRust : NW.iron),
      4,
      "last",
    );
    // Secondary bent splintered iron tear on opposite wall of the broken tube (ragged silhouette!)
    sweptTube(
      mesh,
      [at(px + inEdge, -0.522, -leanZ * 0.3), at(px + inEdge * 1.35, -0.556, -leanZ * 0.9), at(px + inEdge * 1.05, tipSub, -leanZ * 1.5)],
      [0.012, 0.009, 0.003],
      NW.ironLit,
      3,
      "last",
    );
  }

  // 4. Gently arched raised top wrought-iron rail spanning seamlessly between the two curved brass elbows
  const topArchPts: Vec3[] = Array.from({ length: 5 }, (_, i) => {
    const k = i / 4;
    const x = lerp(xIn + s * 0.082, xOut - s * 0.082, k);
    return at(x, -0.028 + 0.028 * Math.sin(k * Math.PI), 0);
  });
  sweptTube(mesh, topArchPts, [0.016, 0.015, 0.016, 0.015, 0.016], (_, side) => (side === 0 || side === 1 ? NW.ironLit : NW.iron), 4, "none");

  // Straight horizontal upper spindle cross-rail connecting both post collars at ly = -0.115
  mesh.bar(at(xIn, -0.115, 0), at(xOut, -0.115, 0), 0.014, NW.iron, 4);

  // 5. Smooth welded gothic wrought-iron scrollwork truss sweeping cleanly between top arch & upper spindle rail
  mesh.bar(at(xMid, -0.001, 0), at(xMid, -0.115, 0), 0.009, NW.ironLit, 4);
  bead(mesh, at, xMid, -0.056, 0, 0.021, 0.024, NW.patina, 4);
  for (const dir of SIDES) {
    // Continuous smooth swept S-scroll springing from central clasp -> kissing top arch -> welding onto spindle rail -> curled volute eye
    const scrollPts: Vec3[] = [
      at(xMid + s * dir * 0.010, -0.054, 0),
      at(xMid + s * dir * 0.058, -0.024, 0),
      at(xMid + s * dir * 0.125, -0.028, 0),
      at(xMid + s * dir * 0.185, -0.072, 0),
      at(xMid + s * dir * 0.238, -0.108, 0),
      at(xMid + s * dir * 0.292, -0.084, 0),
      at(xMid + s * dir * 0.278, -0.048, 0),
    ];
    sweptTube(mesh, scrollPts, [0.0085, 0.008, 0.008, 0.008, 0.008, 0.0075, 0.006], NW.patina, 3, "last");
  }

  // 6. Six vertical iron spindles with crisp forged upper diamond bead collars
  const spindleCount = 6;
  for (let i = 1; i <= spindleCount; i++) {
    const k = i / (spindleCount + 1);
    const sx = lerp(xIn, xOut, k);
    const bendX = i === 5 ? s * 0.015 : 0;
    const bendZ = i === 5 ? 0.014 : 0;
    if (i === 5) {
      mesh.wire([at(sx, -0.115, 0), at(sx + bendX, -0.275, bendZ), at(sx, -0.430, 0)], 0.010, NW.ironRust, 4);
    } else {
      mesh.bar(at(sx, -0.115, 0), at(sx, -0.430, 0), 0.010, i % 3 === 0 ? NW.ironLit : NW.iron, 4);
    }
    bead(mesh, at, sx + bendX * 0.15, -0.142, bendZ * 0.15, 0.016, 0.014, NW.ironLit, 4);
  }

  // 7. Heavy weathered rusted bottom apron rail with sculpted diagonal chipped corrosion notch (matching front.jpg!)
  const apronTop = -0.425;
  const apronBot = -0.505;
  const apronD = 0.018;
  obox(mesh, at, span(xIn, xOut), [apronTop - 0.026, apronTop], [-apronD - 0.004, apronD + 0.004], NW.iron, "ew", { t: NW.ironLit });
  const notchA = lerp(xIn, xOut, 0.15);
  const notchMid = lerp(xIn, xOut, 0.21);
  const notchB = lerp(xIn, xOut, 0.27);
  obox(mesh, at, span(xIn, notchA), [apronBot, apronTop - 0.024], [-apronD, apronD], NW.ironRust, "t");
  // Sloped rusted bite bridging notchA -> notchMid -> notchB instead of a boxy square cutout
  obox(mesh, at, span(notchA, notchMid), [apronBot + 0.018, apronTop - 0.024], [-apronD, apronD], NW.iron, "t");
  obox(mesh, at, span(notchMid, notchB), [apronBot + 0.008, apronTop - 0.024], [-apronD, apronD], NW.ironRust, "t");
  obox(mesh, at, span(notchB, xOut), [apronBot, apronTop - 0.024], [-apronD, apronD], NW.ironRust, "t", { s: NW.ironRust, n: NW.iron });
}

export function buildWeapons(list: Part[]): void {
  for (const s of SIDES) {
    const tag = s > 0 ? "L" : "R";

    // Pair of chained broken wrought-iron bedframes (`lit: "plain"` ONLY)
    const bed = addMesh(list, `bedframe${tag}`, "plain");
    buildChainedBedframe(bed, s);

    // Pair of hovering ember-rimmed louvered shutters (`lit: "plain"` wood/iron/brass + `lit: "threat"` outer border ONLY)
    const shutter = addMesh(list, `shutter${tag}`, "plain");
    const threat = addMesh(list, `shutter${tag}`, "threat");
    buildShutter(shutter, threat, s);
  }
}
