import { blend, cross, FINE_STROKES, type Look, norm, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Part } from "../../arena/creatures/rig";
import { type Coat, dot, hull, mid, minus, moved, plate, plus, tube } from "./stoker-forge";
import { addMesh, JOINTS, UNCOUPLED } from "./stoker-second-kit";

/**
 * Form 2 of The Stoker ("The Uncoupled Engine"): Legs assembly.
 * Tucked to JOINTS (hip ±0.30, knee ±0.38, wheel ±0.63, foot ±0.40) with dark chamfered iron
 * hip sockets, faceted riveted thigh girders + twist-free twin rear copper pipes, muted dark-bronze
 * knee/ankle hubs, strictly vertical 12-spoke dark-iron locomotive driving wheels with crescent
 * counterweights & heavy dark-gunmetal outer siderods, clean twin parallel gunmetal connecting-rod
 * shins, and wide 40 cm flat-grounded (y = 0) rail-clamp boots with solid squared-off rear heels.
 *
 * Strict DreamAction lighting rule: ALL parts use lit: "plain" only (zero amber/ember glow).
 */

export const LEGS_BONES: readonly Bone[] = [
  { name: "u_hipL", parent: "u_pelvis", at: JOINTS.hipL },
  { name: "u_kneeL", parent: "u_hipL", at: JOINTS.kneeL },
  { name: "u_wheelL", parent: "u_kneeL", at: JOINTS.wheelL },
  { name: "u_footL", parent: "u_kneeL", at: JOINTS.footL },
  { name: "u_hipR", parent: "u_pelvis", at: JOINTS.hipR },
  { name: "u_kneeR", parent: "u_hipR", at: JOINTS.kneeR },
  { name: "u_wheelR", parent: "u_kneeR", at: JOINTS.wheelR },
  { name: "u_footR", parent: "u_kneeR", at: JOINTS.footR },
];

const TAU = Math.PI * 2;

const hash3 = ([x, y, z]: Vec3, seed = 0): number => {
  const v = Math.sin(Math.round(x * 53) * 12.9898 + Math.round(y * 53) * 78.233 + Math.round(z * 53) * 37.719 + seed * 4.1) * 43758.5453;
  return v - Math.floor(v);
};

const lookOf = (color: Rgb): Look => ({ color, skin: Skin.plaster, map: FINE_STROKES });

/** Directional riveted black-iron coat with controlled oxidized rust patina. */
const forgedIron = ({ light = 0, rust = 0.24, worn = 0.54, seed = 0 } = {}): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.43 + light + (hash3(at, seed) - 0.5) * 0.06 + facing[1] * 0.2 + facing[2] * 0.1));
  const base = v < 0.5
    ? blend(UNCOUPLED.ironDark.color, UNCOUPLED.iron.color, v * 2)
    : blend(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, (v - 0.5) * 2 * worn);
  const rusty = blend(base, scale(UNCOUPLED.rustLit.color, 0.52 + v * 0.52), Math.min(0.6, Math.max(0, rust - 0.14) * 1.12));
  return lookOf(rusty);
};

/** Grimy dark gunmetal steel for connecting-rod shins, wheel rail flanges, outer siderod, and claw edges. */
const forgedGunmetal = ({ light = 0, seed = 11 } = {}): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.44 + light + (hash3(at, seed) - 0.5) * 0.05 + facing[1] * 0.18 + facing[2] * 0.12));
  const c = v < 0.55
    ? blend(UNCOUPLED.ironLit.color, UNCOUPLED.steel.color, v / 0.55)
    : blend(UNCOUPLED.steel.color, UNCOUPLED.steelLit.color, (v - 0.55) / 0.45);
  return lookOf(c);
};

/** Muted dark locomotive bronze (strictly plain — understated so ONLY core + orbs carry amber weight). */
const forgedBronze = ({ light = 0, seed = 23 } = {}): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.42 + light + (hash3(at, seed) - 0.5) * 0.06 + facing[1] * 0.18 + facing[2] * 0.1));
  const c = v < 0.52
    ? blend(UNCOUPLED.brassDark.color, UNCOUPLED.brass.color, v / 0.52)
    : blend(UNCOUPLED.brass.color, UNCOUPLED.brassLit.color, (v - 0.52) / 0.48);
  return lookOf(c);
};

/** Darkened oxidized copper steam/hydraulic piping coat. */
const forgedCopper = ({ light = 0, seed = 37 } = {}): Coat => (at, facing) => {
  const v = Math.min(1, Math.max(0, 0.46 + light + (hash3(at, seed) - 0.5) * 0.06 + facing[1] * 0.2 + facing[2] * 0.12));
  const c = v < 0.5
    ? blend(UNCOUPLED.copperDark.color, UNCOUPLED.copper.color, v * 2)
    : blend(UNCOUPLED.copper.color, UNCOUPLED.copperLit.color, (v - 0.5) * 2);
  return lookOf(c);
};

/** Compact 4-triangle pyramid stud rivet so rivets stay crisp within the 2,600 triangle budget. */
function studRivet(
  mesh: PaintMesh,
  at: Vec3,
  out: Vec3,
  r = 0.017,
  h = 0.012,
  coat: Coat = forgedIron({ light: 0.2, rust: 0.3, worn: 0.8, seed: 5 }),
): void {
  const n = norm(out);
  const hint: Vec3 = Math.abs(n[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
  const u = norm(cross(hint, n));
  const v = cross(n, u);
  const tip = plus(at, n, h);
  const corners: Vec3[] = [
    plus(at, u, r),
    plus(at, v, r),
    plus(at, u, -r),
    plus(at, v, -r),
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i]!;
    const b = corners[(i + 1) % 4]!;
    const midPt: Vec3 = [(a[0] + b[0] + tip[0]) / 3, (a[1] + b[1] + tip[1]) / 3, (a[2] + b[2] + tip[2]) / 3];
    const fn = norm(cross(minus(b, a), minus(tip, a)));
    facet(mesh, a, b, tip, coat(midPt, fn));
  }
}

/** Stepped cylindrical drum aligned along the X axis at `(y, z)` with verified outward radial normals. */
function xDrum(
  mesh: PaintMesh,
  y: number,
  z: number,
  profile: readonly (readonly [x: number, r: number])[],
  sides: number,
  coatFor: (seg: number, side: number) => Coat,
  ends: "both" | "first" | "last" | "none" = "both",
): void {
  const ringList: Vec3[][] = profile.map(([x, r]) =>
    Array.from({ length: sides }, (_, i): Vec3 => {
      const a = ((i + 0.5) / sides) * TAU;
      return [x, y + Math.cos(a) * r, z + Math.sin(a) * r];
    }),
  );
  for (let s = 0; s < ringList.length - 1; s++) {
    const [r0, r1] = [ringList[s]!, ringList[s + 1]!];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      plate(mesh, [r0[i]!, r0[j]!, r1[j]!, r1[i]!], coatFor(s, i));
    }
  }
  if (ends === "both" || ends === "first") plate(mesh, [...ringList[0]!].reverse(), coatFor(0, 0));
  if (ends === "both" || ends === "last") plate(mesh, ringList.at(-1)!, coatFor(ringList.length - 2, 0));
}

/** Smooth twist-free bent hydraulic pipe using parallel-transport framing with outward normals. */
function bentPipe(mesh: PaintMesh, points: readonly Vec3[], r: number, coat: Coat, sides = 5, ends: "both" | "none" = "none"): void {
  let prevV: Vec3 | null = null;
  const ringList: Vec3[][] = points.map((p, idx) => {
    const a = points[Math.max(0, idx - 1)]!;
    const b = points[Math.min(points.length - 1, idx + 1)]!;
    const d = norm(minus(b, a));
    let v: Vec3;
    if (prevV === null) {
      const hint: Vec3 = Math.abs(d[2]) > 0.85 ? [1, 0, 0] : [0, 0, 1];
      v = norm(plus(hint, d, -dot(hint, d)));
    } else {
      v = norm(plus(prevV, d, -dot(prevV, d)));
    }
    const u = cross(d, v);
    prevV = v;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const ang = (s / sides) * TAU;
      return plus(plus(p, u, Math.sin(ang) * r), v, Math.cos(ang) * r);
    });
  });
  hull(mesh, ringList, coat, ends);
}

/** Chamfered octagonal horizontal cross-section ring at height `y`. */
function octRect(y: number, x0: number, x1: number, z0: number, z1: number, cut: number): Vec3[] {
  return [
    [x1 - cut, y, z1],
    [x1, y, z1 - cut],
    [x1, y, z0 + cut],
    [x1 - cut, y, z0],
    [x0 + cut, y, z0],
    [x0, y, z0 + cut],
    [x0, y, z1 - cut],
    [x0 + cut, y, z1],
  ];
}

// ---------- Left Thigh Girder & Dark Chamfered Iron Hip Socket (`u_hipL`) ----------

function buildHipLeft(mesh: PaintMesh): void {
  const [hx, hy, hz] = JOINTS.hipL; // [+0.30, 1.84, -0.02]
  const [kx, ky, kz] = JOINTS.kneeL; // [+0.38, 1.04, +0.08]
  const ironMain = forgedIron({ light: -0.03, rust: 0.24, worn: 0.5, seed: 1 });
  const ironFlange = forgedIron({ light: 0.05, rust: 0.5, worn: 0.62, seed: 2 });
  const ironDark = forgedIron({ light: -0.15, rust: 0.34, worn: 0.36, seed: 3 });
  const ironSocket = forgedIron({ light: -0.08, rust: 0.26, worn: 0.45, seed: 6 });
  const bronzeDark = forgedBronze({ light: -0.1, seed: 4 });
  const copper = forgedCopper({ light: 0.04, seed: 5 });

  // 1. Dark chamfered iron hip joint socket seating cleanly into torso pelvis socket (x = 0.17..0.445)
  //    Zero bright protruding brass pins — beveled dark forged iron collar with recessed dark-bronze cap.
  xDrum(
    mesh,
    hy,
    hz,
    [
      [hx - 0.13, 0.086],
      [hx - 0.06, 0.118],
      [hx + 0.115, 0.128],
      [hx + 0.135, 0.104],
      [hx + 0.15, 0.078],
    ],
    8,
    (seg) => (seg <= 1 ? ironDark : seg === 2 ? ironSocket : bronzeDark),
    "both",
  );

  // 2. Faceted rectangular riveted black-iron thigh girder with chamfered upper-inner transition
  //    into the dark hip socket (tucked smoothly along hipL [0.30, 1.84, -0.02] -> kneeL [0.38, 1.04, 0.08]).
  const top: Vec3 = [hx + 0.012, hy - 0.04, hz];
  const bot: Vec3 = [kx, ky + 0.06, kz];
  tube(
    mesh,
    top,
    bot,
    [
      { k: 0, w: 0.088, d: 0.102, u: 0.018 }, // beveled upper-inner corner easing cleanly into pelvis socket
      { k: 0.14, w: 0.106, d: 0.118 },
      { k: 1, w: 0.1, d: 0.11 },
    ],
    ironMain,
    { sides: 4, cut: 0.022, hint: [0, 0, 1], ends: "both" },
  );

  // 3. Flanged rusty-iron side rails framing both flanks of the thigh girder
  for (const side of [-1, 1] as const) {
    const a: Vec3 = [top[0] + side * 0.098, top[1] - 0.08, top[2] + 0.01];
    const b: Vec3 = [bot[0] + side * 0.094, bot[1] + 0.03, bot[2]];
    tube(
      mesh,
      a,
      b,
      [
        { k: 0, w: 0.017, d: 0.124 },
        { k: 1, w: 0.017, d: 0.118 },
      ],
      ironFlange,
      { sides: 4, hint: [0, 0, 1], ends: "none" },
    );
  }

  // 4. Lower heavy riveted collar strap gripping the thigh-to-knee transition (upper collar omitted to preserve clean hip chamfer)
  tube(
    mesh,
    mid(top, bot, 0.85),
    mid(top, bot, 0.97),
    [
      { k: 0, w: 0.114, d: 0.128 },
      { k: 1, w: 0.114, d: 0.128 },
    ],
    ironDark,
    { sides: 4, hint: [0, 0, 1], ends: "both" },
  );

  // 5. Crisp rivets along front flange edges and outer flank
  for (const k of [0.24, 0.52, 0.78]) {
    const c = mid(top, bot, k);
    studRivet(mesh, [c[0] - 0.072, c[1], c[2] + 0.116], [0, 0, 1], 0.016, 0.012);
    studRivet(mesh, [c[0] + 0.072, c[1], c[2] + 0.116], [0, 0, 1], 0.016, 0.012);
  }
  for (const k of [0.34, 0.66]) {
    const c = mid(top, bot, k);
    studRivet(mesh, [c[0] + 0.118, c[1], c[2]], [1, 0, 0], 0.017, 0.012);
  }

  // 6. Twin smooth curved copper hydraulic pipes running down the rear flank (aligned to tucked thigh)
  const outerPipe: Vec3[] = [
    [hx - 0.04, hy - 0.07, hz - 0.095],
    [hx + 0.04, hy - 0.17, -0.158],
    [hx + 0.11, 1.50, -0.142],
    [kx + 0.045, 1.26, -0.10],
    [kx + 0.035, ky + 0.04, kz - 0.08],
  ];
  bentPipe(mesh, outerPipe, 0.02, copper, 5, "none");

  const innerPipe: Vec3[] = [
    [hx - 0.07, hy - 0.11, hz - 0.075],
    [hx - 0.02, hy - 0.22, -0.15],
    [hx + 0.025, 1.46, -0.134],
    [kx - 0.045, 1.24, -0.092],
    [kx - 0.055, ky + 0.04, kz - 0.07],
  ];
  bentPipe(mesh, innerPipe, 0.018, copper, 5, "none");

  //    Mid-thigh rear iron pipe-clamp bracket binding both copper pipes cleanly to the rear girder face
  tube(
    mesh,
    [hx - 0.01, 1.46, -0.12],
    [hx + 0.145, 1.46, -0.12],
    [
      { k: 0, w: 0.044, d: 0.023 },
      { k: 1, w: 0.044, d: 0.023 },
    ],
    ironFlange,
    { sides: 4, hint: [0, 1, 0], ends: "both" },
  );
}

// ---------- Left Knee Housing & Clean Twin Connecting-Rod Shins (`u_kneeL`) ----------

function buildKneeLeft(mesh: PaintMesh): void {
  const [kx, ky, kz] = JOINTS.kneeL; // [+0.38, 1.04, +0.08]
  const [wx] = JOINTS.wheelL; // +0.63
  const [fx, fy, fz] = JOINTS.footL; // [+0.40, 0.16, +0.04]
  const ironMain = forgedIron({ light: 0.0, rust: 0.34, worn: 0.56, seed: 10 });
  const ironDark = forgedIron({ light: -0.15, rust: 0.38, worn: 0.35, seed: 11 });
  const ironGuard = forgedIron({ light: 0.05, rust: 0.42, worn: 0.68, seed: 12 });
  const ironWornBevel = forgedIron({ light: 0.14, rust: 0.28, worn: 0.8, seed: 16 });
  const bronze = forgedBronze({ light: -0.04, seed: 13 });
  const gunmetal = forgedGunmetal({ light: -0.02, seed: 14 });
  const gunmetalRod = forgedGunmetal({ light: 0.04, seed: 15 });

  // 1. Heavy horizontal iron knee axle housing (r = 0.14, x = 0.195..0.595 reaching cleanly into wheelL = 0.63)
  //    Inner cap uses muted dark bronze so nothing pulls focus from the amber chest core.
  xDrum(
    mesh,
    ky,
    kz,
    [
      [kx - 0.185, 0.074],
      [kx - 0.152, 0.106],
      [kx - 0.132, 0.14],
      [kx + 0.132, 0.14],
      [kx + 0.152, 0.098],
      [wx - 0.032, 0.094],
    ],
    8,
    (seg) => (seg <= 1 ? bronze : seg === 2 ? ironMain : ironDark),
    "first",
  );

  // 2. Contoured beveled front knee guard plate
  const gLeft = kx - 0.118;
  const gRight = kx + 0.118;
  const gBackZ = kz + 0.112;
  const gMidZ = kz + 0.162;
  const gKeelZ = kz + 0.176;
  const guardBack: Vec3[] = [
    [gLeft, ky - 0.10, gBackZ],
    [gRight, ky - 0.10, gBackZ],
    [gRight, ky + 0.10, gBackZ],
    [gLeft, ky + 0.10, gBackZ],
  ];
  const guardFront: Vec3[] = [
    [gLeft + 0.024, ky - 0.082, gMidZ],
    [gRight - 0.024, ky - 0.082, gMidZ],
    [gRight - 0.024, ky + 0.082, gMidZ],
    [gLeft + 0.024, ky + 0.082, gMidZ],
  ];
  const keelBot: Vec3 = [kx, ky - 0.086, gKeelZ];
  const keelTop: Vec3 = [kx, ky + 0.086, gKeelZ];
  plate(mesh, [guardFront[0]!, keelBot, keelTop, guardFront[3]!], ironGuard);
  plate(mesh, [keelBot, guardFront[1]!, guardFront[2]!, keelTop], ironGuard);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    plate(mesh, [guardBack[i]!, guardBack[j]!, guardFront[j]!, guardFront[i]!], i === 2 ? ironWornBevel : ironDark);
  }
  studRivet(mesh, [kx - 0.06, ky + 0.048, gMidZ + 0.004], [0, 0, 1], 0.014, 0.01);
  studRivet(mesh, [kx + 0.06, ky + 0.048, gMidZ + 0.004], [0, 0, 1], 0.014, 0.01);

  // 3. Dark-iron rear brace backing the knee housing and receiving the twin rear copper pipes
  tube(
    mesh,
    [kx, ky + 0.115, kz - 0.105],
    [kx, ky - 0.12, kz - 0.085],
    [
      { k: 0, w: 0.105, d: 0.042 },
      { k: 1, w: 0.11, d: 0.042 },
    ],
    ironDark,
    { sides: 4, hint: [0, 0, 1], ends: "both" },
  );

  // 4. Upper shin mounting lugs + horizontal gunmetal steel cross-pin at y = 0.915
  const yokeY = 0.915;
  const rodZTop = 0.06;
  const rodZBot = fz; // +0.04
  const rodOffsets = [-0.095, 0.095] as const;

  for (const dx of [-0.142, 0.142]) {
    tube(
      mesh,
      [kx + dx, ky - 0.05, rodZTop],
      [kx + dx, yokeY - 0.032, rodZTop],
      [
        { k: 0, w: 0.02, d: 0.044 },
        { k: 1, w: 0.018, d: 0.04 },
      ],
      ironDark,
      { sides: 4, hint: [0, 0, 1], ends: "both" },
    );
  }
  xDrum(mesh, yokeY, rodZTop, [[kx - 0.145, 0.024], [kx + 0.145, 0.024]], 6, () => gunmetal, "none");

  // 5. Clean uninterrupted twin parallel grimy-gunmetal hydraulic connecting-rod shins
  //    (no mid-shin horizontal bar — reads clean from knee hub straight down to ankle hub as in front.jpg!)
  for (const dx of rodOffsets) {
    const xTop = kx + dx;
    const xBot = fx + dx;
    // Upper forged bearing eye collar
    tube(
      mesh,
      [xTop, yokeY + 0.042, rodZTop],
      [xTop, yokeY - 0.052, rodZTop],
      [
        { k: 0, w: 0.046, d: 0.052 },
        { k: 1, w: 0.044, d: 0.048 },
      ],
      ironMain,
      { sides: 4, hint: [0, 0, 1], ends: "both" },
    );
    // Grimy dark gunmetal steel cylindrical piston rod (r = 0.040, 8-sided smoothed by finish.ts)
    tube(
      mesh,
      [xTop, yokeY - 0.042, rodZTop],
      [xBot, fy + 0.055, rodZBot],
      [
        { k: 0, w: 0.04 },
        { k: 1, w: 0.04 },
      ],
      gunmetalRod,
      { sides: 8, hint: [0, 0, 1], ends: "none" },
    );
    // Lower forged clevis grip seating cleanly onto the dark-bronze ankle axle collar
    tube(
      mesh,
      [xBot, fy + 0.072, rodZBot],
      [xBot, fy - 0.022, rodZBot],
      [
        { k: 0, w: 0.046, d: 0.052 },
        { k: 1, w: 0.048, d: 0.056 },
      ],
      ironMain,
      { sides: 4, hint: [0, 0, 1], ends: "both" },
    );
  }
}

// ---------- Left Spoked Locomotive Driving Wheel + Outer Siderod (`u_wheelL`) ----------

function buildWheelLeft(mesh: PaintMesh): void {
  const [wx, wy, wz] = JOINTS.wheelL; // [+0.63, 1.04, +0.08]
  const ironRim = forgedIron({ light: -0.04, rust: 0.28, worn: 0.48, seed: 20 });
  const ironTread = forgedIron({ light: -0.02, rust: 0.26, worn: 0.45, seed: 25 }); // darkened grimy iron tread (no pale silver!)
  const ironSpoke = forgedIron({ light: -0.06, rust: 0.26, worn: 0.46, seed: 21 });
  const ironWeight = forgedIron({ light: -0.08, rust: 0.48, worn: 0.5, seed: 22 });
  const gunmetalFlange = forgedGunmetal({ light: -0.06, seed: 23 });
  const gunmetalRod = forgedGunmetal({ light: -0.01, seed: 26 });
  const bronze = forgedBronze({ light: -0.04, seed: 24 });

  // 1. Strictly vertical 18-segment locomotive wheel rim centered on wheelL.x = 0.63 (x = 0.575..0.685)
  //    Outer tire r = 0.48 (y = 0.56..1.52, z = -0.40..+0.56), thin dark-gunmetal inner rail flange r = 0.50.
  const xInRim = wx - 0.055; // 0.575
  const xOutRim = wx + 0.055; // 0.685
  const segs = 18;
  const profile: readonly (readonly [x: number, r: number])[] = [
    [xInRim, 0.40],
    [xInRim, 0.48],
    [xInRim - 0.012, 0.50],
    [xInRim + 0.012, 0.48],
    [xOutRim, 0.48],
    [xOutRim, 0.40],
  ];
  const m = profile.length;
  const pt = (pIdx: number, sIdx: number): Vec3 => {
    const [px, pr] = profile[pIdx]!;
    const a = (sIdx / segs) * TAU;
    return [px, wy + Math.cos(a) * pr, wz + Math.sin(a) * pr];
  };
  for (let s = 0; s < segs; s++) {
    const sn = (s + 1) % segs;
    for (let p = 0; p < m; p++) {
      const pn = (p + 1) % m;
      const coat = p === 1 || p === 2 ? gunmetalFlange : p === 3 ? ironTread : ironRim;
      plate(mesh, [pt(p, s), pt(p, sn), pt(pn, sn), pt(pn, s)], coat);
    }
  }

  // 2. Muted dark-bronze center axle hub (r = 0.13, 10-sided smooth, lit: "plain" — NO glow!)
  xDrum(
    mesh,
    wy,
    wz,
    [
      [xInRim - 0.004, 0.132],
      [xOutRim - 0.008, 0.132],
      [xOutRim + 0.004, 0.114],
      [xOutRim + 0.036, 0.094],
    ],
    10,
    (seg) => (seg === 0 ? ironRim : bronze),
    "last",
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    studRivet(mesh, [xOutRim + 0.022, wy + Math.cos(a) * 0.084, wz + Math.sin(a) * 0.084], [1, 0, 0], 0.016, 0.014, bronze);
  }

  // 3. 12 tapered dark-iron radial spokes (lean 4-sided bars embedded into hub & rim)
  const spokeCount = 12;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * TAU;
    const cy = Math.cos(a);
    const sz = Math.sin(a);
    const p0: Vec3 = [wx - 0.004, wy + cy * 0.12, wz + sz * 0.12];
    const p1: Vec3 = [wx - 0.004, wy + cy * 0.412, wz + sz * 0.412];
    tube(
      mesh,
      p0,
      p1,
      [
        { k: 0, w: 0.025, d: 0.032 },
        { k: 1, w: 0.014, d: 0.022 },
      ],
      ironSpoke,
      { sides: 4, hint: [1, 0, 0], ends: "none" },
    );
  }

  // 4. Heavy crescent cast-iron locomotive counterweight sector centered cleanly along the bottom arc
  //    (132°..228° around bottom 180°, staying well below the y = 0.88 horizontal siderod).
  const cwSteps = 6;
  const aStart = (132 * Math.PI) / 180;
  const aEnd = (228 * Math.PI) / 180;
  const xIn = xInRim + 0.015;
  const xOut = xOutRim - 0.005;
  const cwInR = (t: number): number => 0.405 - 0.112 * Math.sin(t * Math.PI);
  const cwPt = (x: number, t: number, outer: boolean): Vec3 => {
    const a = aStart + (aEnd - aStart) * t;
    const r = outer ? 0.406 : cwInR(t);
    return [x, wy + Math.cos(a) * r, wz + Math.sin(a) * r];
  };
  for (let i = 0; i < cwSteps; i++) {
    const t0 = i / cwSteps;
    const t1 = (i + 1) / cwSteps;
    const oA0 = cwPt(xOut, t0, true);
    const oA1 = cwPt(xOut, t1, true);
    const oB0 = cwPt(xOut, t0, false);
    const oB1 = cwPt(xOut, t1, false);
    const iA0 = cwPt(xIn, t0, true);
    const iA1 = cwPt(xIn, t1, true);
    const iB0 = cwPt(xIn, t0, false);
    const iB1 = cwPt(xIn, t1, false);
    plate(mesh, [oA0, oA1, oB1, oB0], ironWeight);
    plate(mesh, [iA0, iB0, iB1, iA1], ironWeight);
    plate(mesh, [oB0, oB1, iB1, iB0], ironRim);
  }

  // 5. Horizontal locomotive siderod spanning symmetrically INSIDE the wheel rim diameter on u_wheelL/R:
  //    Dead level at y = 0.88 m (16 cm below wheel center 1.04 — never crosses central axle hub!),
  //    anchored squarely onto twin chunky dark-brass crankpin bosses at z = wz ± 0.22 (+0.30 / -0.14 m,
  //    both r = 0.272 m solidly inside the r = 0.40 m inner bore, zero overhang past the wheel rim!).
  const pinY = wy - 0.16; // 0.88 m
  const pinFrontZ = wz + 0.22; // +0.30 m
  const pinRearZ = wz - 0.22; // -0.14 m
  const rodX = xOutRim + 0.036; // +0.721 m

  for (const pz of [pinFrontZ, pinRearZ] as const) {
    // Forged cast-iron crank-web arm seating each crankpin boss solidly to the central hub
    tube(
      mesh,
      [xOutRim - 0.015, wy, wz],
      [xOutRim - 0.015, pinY, pz],
      [
        { k: 0, w: 0.062, d: 0.022 },
        { k: 1, w: 0.048, d: 0.022 },
      ],
      ironRim,
      { sides: 4, hint: [1, 0, 0], ends: "both" },
    );
    // Chunky 8-sided dark-brass cylindrical crankpin boss anchored to the outer wheel face
    xDrum(mesh, pinY, pz, [[xOutRim - 0.008, 0.048], [xOutRim + 0.066, 0.042]], 8, () => bronze, "last");
  }

  // Horizontal grimy-gunmetal locomotive siderod bridging front & rear crankpin bosses inside the rim
  tube(
    mesh,
    [rodX, pinY, pinFrontZ + 0.026],
    [rodX, pinY, pinRearZ - 0.026],
    [
      { k: 0, w: 0.034, d: 0.02 },
      { k: 0.14, w: 0.024, d: 0.017 },
      { k: 0.86, w: 0.024, d: 0.017 },
      { k: 1, w: 0.034, d: 0.02 },
    ],
    gunmetalRod,
    { sides: 4, hint: [1, 0, 0], ends: "both" },
  );
}

// ---------- Left Wide 40 cm Rail-Clamp Boot + Solid Squared Heel (`u_footL`) ----------

function buildFootLeft(mesh: PaintMesh): void {
  const [fx, fy, fz] = JOINTS.footL; // [+0.40, 0.16, +0.04]
  const ironMain = forgedIron({ light: -0.02, rust: 0.36, worn: 0.56, seed: 30 });
  const ironDark = forgedIron({ light: -0.15, rust: 0.42, worn: 0.36, seed: 31 });
  const ironClaw = forgedIron({ light: 0.02, rust: 0.34, worn: 0.66, seed: 32 });
  const ironClawEdge = forgedIron({ light: 0.12, rust: 0.24, worn: 0.82, seed: 35 });
  const gunmetalTip = forgedGunmetal({ light: -0.06, seed: 33 });
  const bronze = forgedBronze({ light: -0.05, seed: 34 });

  // 1. Muted dark-bronze circular ankle hub straddling JOINTS.footL (r = 0.104, y = 0.056..0.264)
  xDrum(
    mesh,
    fy,
    fz,
    [
      [fx - 0.162, 0.104],
      [fx - 0.096, 0.104],
      [fx - 0.088, 0.078],
      [fx + 0.088, 0.078],
      [fx + 0.096, 0.104],
      [fx + 0.162, 0.104],
    ],
    8,
    (seg) => (seg === 2 ? ironDark : bronze),
    "both",
  );

  // 2. Broad riveted black-iron rail-clamp boot body sitting EXACTLY flush on y = 0.00
  //    Bounds: x = +0.175..+0.675 (50 cm splayed rail-clamp stance matching front.jpg), y = 0.00..0.265, z = -0.22..+0.46.
  const soleRing = octRect(0.0, fx - 0.22, fx + 0.265, -0.145, 0.255, 0.045);
  const midRing = octRect(0.10, fx - 0.195, fx + 0.235, -0.125, 0.225, 0.050);
  const collarRing = octRect(0.205, fx - 0.128, fx + 0.142, -0.065, 0.145, 0.042);
  hull(mesh, [soleRing, midRing, collarRing], ironMain, "both");

  // Rivets across the sloped instep collar
  for (const rx of [fx - 0.095, fx, fx + 0.095]) {
    studRivet(mesh, [rx, 0.155, 0.188], [0, 0.5, 0.86], 0.015, 0.011);
  }

  // 3. Three thickened, splayed forged-iron front rail claws spread across the FULL 40 cm boot width
  //    (x = +0.200 .. +0.600, z = +0.185 .. +0.46, flat tips strictly at y = 0.00).
  const buildFrontClaw = (xRoot: number, xTip: number, zTip: number, halfWRoot: number, halfWTip: number): void => {
    const zRoot = 0.185;
    const zKnee = zTip - 0.095;
    const xKnee = xRoot + (xTip - xRoot) * 0.56;
    const hwKnee = halfWRoot * 0.9;
    const r0: Vec3[] = [
      [xRoot - halfWRoot, 0.0, zRoot],
      [xRoot + halfWRoot, 0.0, zRoot],
      [xRoot + halfWRoot * 0.82, 0.142, zRoot],
      [xRoot - halfWRoot * 0.82, 0.142, zRoot],
    ];
    const r1: Vec3[] = [
      [xKnee - hwKnee, 0.0, zKnee],
      [xKnee + hwKnee, 0.0, zKnee],
      [xKnee + hwKnee * 0.8, 0.098, zKnee],
      [xKnee - hwKnee * 0.8, 0.098, zKnee],
    ];
    const r2: Vec3[] = [
      [xTip - halfWTip, 0.0, zTip],
      [xTip + halfWTip, 0.0, zTip],
      [xTip + halfWTip * 0.78, 0.042, zTip - 0.016],
      [xTip - halfWTip * 0.78, 0.042, zTip - 0.016],
    ];
    for (let s = 0; s < 2; s++) {
      const a = s === 0 ? r0 : r1;
      const b = s === 0 ? r1 : r2;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        const coat = i === 0 ? ironDark : s === 1 && i === 2 ? ironClawEdge : ironClaw;
        plate(mesh, [a[i]!, a[j]!, b[j]!, b[i]!], coat);
      }
    }
    plate(mesh, [r2[0]!, r2[1]!, r2[2]!, r2[3]!], gunmetalTip);
  };

  // Center claw (straight forward to z = +0.46)
  buildFrontClaw(fx + 0.012, fx + 0.015, 0.46, 0.058, 0.050);
  // Inner splayed claw (outer left edge reaches x = +0.175)
  buildFrontClaw(fx - 0.118, fx - 0.175, 0.43, 0.054, 0.050);
  // Outer splayed claw (outer right edge reaches x = +0.675 matching front.jpg boot spread)
  buildFrontClaw(fx + 0.142, fx + 0.225, 0.43, 0.054, 0.050);

  // 4. Compact, solid squared-off armored rear heel clamp sitting dead flush on y = 0.00
  //    (replaces upward-spiking rear fin with a chunky rail-lock heel bumper block!)
  const heelBase: Vec3[] = [
    [fx - 0.145, 0.0, -0.095],
    [fx + 0.145, 0.0, -0.095],
    [fx + 0.132, 0.125, -0.095],
    [fx - 0.132, 0.125, -0.095],
  ];
  const heelBack: Vec3[] = [
    [fx - 0.128, 0.0, -0.22],
    [fx + 0.128, 0.0, -0.22],
    [fx + 0.114, 0.102, -0.22],
    [fx - 0.114, 0.102, -0.22],
  ];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    plate(mesh, [heelBack[i]!, heelBack[j]!, heelBase[j]!, heelBase[i]!], i === 0 ? ironDark : ironMain);
  }
  plate(mesh, [heelBack[0]!, heelBack[3]!, heelBack[2]!, heelBack[1]!], ironDark);

  // Squared armored rear heel clamp bumper strap sitting flush at y = 0.00..0.118 on the back face
  tube(
    mesh,
    [fx - 0.11, 0.058, -0.218],
    [fx + 0.11, 0.058, -0.218],
    [
      { k: 0, w: 0.022, d: 0.058 },
      { k: 1, w: 0.022, d: 0.058 },
    ],
    ironClaw,
    { sides: 4, hint: [0, 1, 0], ends: "both" },
  );
  studRivet(mesh, [fx - 0.068, 0.065, -0.24], [0, 0, -1], 0.015, 0.011);
  studRivet(mesh, [fx + 0.068, 0.065, -0.24], [0, 0, -1], 0.015, 0.011);
}

// ---------- Entry Point ----------

export function buildLegs(list: Part[]): void {
  const hipL = new PaintMesh();
  const kneeL = new PaintMesh();
  const wheelL = new PaintMesh();
  const footL = new PaintMesh();

  buildHipLeft(hipL);
  buildKneeLeft(kneeL);
  buildWheelLeft(wheelL);
  buildFootLeft(footL);

  const pairs: readonly (readonly [string, PaintMesh])[] = [
    ["u_hip", hipL],
    ["u_knee", kneeL],
    ["u_wheel", wheelL],
    ["u_foot", footL],
  ];
  for (const [prefix, leftMesh] of pairs) {
    addMesh(list, `${prefix}L`, "plain").take(leftMesh);
    addMesh(list, `${prefix}R`, "plain").take(moved(leftMesh, "mirror"));
  }
}
