import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Bone, Part } from "../../arena/creatures/rig";
import { type Coat, facing, hull, iron, mid, minus, moved, plate, plus, rings, shine, tube } from "./stoker-forge";
import { addMesh, JOINTS, SIDES, UNCOUPLED } from "./stoker-second-kit";

export const HEAD_BONES: readonly Bone[] = [
  { name: "u_neck", parent: "u_chest", at: JOINTS.neck },
  { name: "u_head", parent: "u_neck", at: JOINTS.head },
  { name: "u_stackL", parent: "u_chest", at: JOINTS.stackL },
  { name: "u_stackR", parent: "u_chest", at: JOINTS.stackR },
];

// ---------- Forged Iron, Darkened Copper & Subtle Muted-Bronze Coats ----------

const styled = (color: Rgb): Look => ({ color, skin: Skin.plaster, map: FINE_STROKES });

function metalCoat(dark: Rgb, base: Rgb, lit: Rgb, lift = 0): Coat {
  return (_at, n) => {
    const t = Math.min(1, Math.max(0, 0.46 + lift + n[1] * 0.34 + n[2] * 0.16));
    const c = t < 0.5 ? blend(dark, base, t * 2) : blend(base, lit, (t - 0.5) * 2);
    return styled(c);
  };
}

/** Deterministic forged-iron coat anchored to UNCOUPLED.iron with subtle boiler rust patina (zero floating decals). */
function patinaIron(light: number, rustBase: number, worn: number, seed: number): Coat {
  return (at, n) => {
    const patch = Math.sin(at[0] * 19.3 + at[1] * 13.7 + at[2] * 17.1 + seed) * 0.5 + 0.5;
    const rust = rustBase + (patch > 0.64 ? (patch - 0.64) * 0.65 : 0);
    const forge = iron({ light, rust, worn, seed })(at, n).color;
    return styled(blend(UNCOUPLED.iron.color, forge, 0.68));
  };
}

const DARK_IRON: Coat = patinaIron(-0.14, 0.32, 0.52, 11);
const ARMOR_IRON: Coat = patinaIron(-0.08, 0.36, 0.62, 23);
const IRON_LIT: Coat = metalCoat(UNCOUPLED.ironDark.color, UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, 0.08);
const IRON_TRIM: Coat = metalCoat(UNCOUPLED.ironDark.color, UNCOUPLED.ironLit.color, hex("#595660"), 0.05);
const DEEP_IRON: Coat = metalCoat(UNCOUPLED.soot.color, UNCOUPLED.ironDark.color, UNCOUPLED.iron.color, -0.04);
const HORN_IRON: Coat = metalCoat(UNCOUPLED.soot.color, UNCOUPLED.ironDark.color, UNCOUPLED.ironLit.color, 0.02);
const STACK_IRON: Coat = patinaIron(-0.12, 0.34, 0.56, 41);
const RIVET_IRON: Coat = metalCoat(UNCOUPLED.iron.color, UNCOUPLED.ironLit.color, UNCOUPLED.steel.color, 0.1);
// Muted dark locomotive bronze (ONLY for narrow brow trim strip and smokestack top-lip collar)
const MUTED_BRONZE: Coat = metalCoat(UNCOUPLED.brassDark.color, UNCOUPLED.brass.color, UNCOUPLED.brassLit.color, 0.02);
const DARK_COPPER: Coat = metalCoat(UNCOUPLED.copperDark.color, UNCOUPLED.copper.color, UNCOUPLED.copperLit.color, 0.0);
const SOOT: Coat = () => UNCOUPLED.soot;
const EMBER_OUT: Coat = () => UNCOUPLED.ember;
const EMBER_HOT: Coat = () => UNCOUPLED.emberHot;

// ---------- Compact Forged Helpers ----------

/** Crisp 4-triangle pyramidal beveled forged-iron rivet (4 tris total, zero hidden caps). */
function pyRivet(mesh: PaintMesh, at: Vec3, out: Vec3, r = 0.0095, coat: Coat = RIVET_IRON): void {
  const n = norm(out);
  const hint: Vec3 = Math.abs(n[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0];
  const v = norm(plus(hint, n, -(hint[0] * n[0] + hint[1] * n[1] + hint[2] * n[2])));
  const u = cross(n, v);
  const base = plus(at, n, -0.002);
  const tip = plus(at, n, r * 0.74);
  const c0 = plus(base, u, r);
  const c1 = plus(base, v, r);
  const c2 = plus(base, u, -r);
  const c3 = plus(base, v, -r);
  const inside = plus(at, n, -0.02);
  facing(mesh, inside, [c0, c1, tip], coat);
  facing(mesh, inside, [c1, c2, tip], coat);
  facing(mesh, inside, [c2, c3, tip], coat);
  facing(mesh, inside, [c3, c0, tip], coat);
}

/** 3-sided darkened copper steam pipe path (6 tris/segment). */
function pipePath(mesh: PaintMesh, pts: readonly Vec3[], r: number, coat: Coat = DARK_COPPER): void {
  const ringList: Vec3[][] = [];
  let prevV: Vec3 | null = null;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const d = norm(minus(b, a));
    const seed: Vec3 = prevV ?? (Math.abs(d[1]) > 0.88 ? [0, 0, 1] : [0, 1, 0]);
    const v = norm(plus(seed, d, -(seed[0] * d[0] + seed[1] * d[1] + seed[2] * d[2])));
    const u = cross(d, v);
    prevV = v;
    const rad = r * 1.12;
    ringList.push(Array.from({ length: 3 }, (_, k): Vec3 => {
      const ang = (k / 3) * Math.PI * 2;
      return plus(plus(p, u, Math.sin(ang) * rad), v, Math.cos(ang) * rad);
    }));
  }
  hull(mesh, ringList, coat, "both");
}

// ---------- Neck (`u_neck`) ----------

function buildNeck(list: Part[]): void {
  const m = addMesh(list, "u_neck");
  const cz = 0.04;
  // Dark inner throat sleeve (y = 3.16..3.44) sealing neck cavity on head turns/nods
  tube(m, [0, 3.16, cz], [0, 3.44, cz], [
    { k: 0, w: 0.110 },
    { k: 1, w: 0.106 },
  ], SOOT, { sides: 6, ends: "last" });

  // Narrowed forged dark-iron neck cylinder descending cleanly into torso collar yoke (y = 3.06..3.32)
  tube(m, [0, 3.16, cz], [0, 3.43, cz], [
    { k: 0, w: 0.126 },
    { k: 0.45, w: 0.124 },
    { k: 1, w: 0.118 },
  ], DARK_IRON, { sides: 8, ends: "both" });

  // Forged iron collar ring tucked cleanly beneath the helmet skirt
  tube(m, [0, 3.24, cz], [0, 3.285, cz], [
    { k: 0, w: 0.125 },
    { k: 0.25, w: 0.135 },
    { k: 0.75, w: 0.135 },
    { k: 1, w: 0.124 },
  ], IRON_TRIM, { sides: 8, ends: "none" });

  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    const out: Vec3 = [Math.sin(a), 0, Math.cos(a)];
    pyRivet(m, [out[0] * 0.126, 3.205, cz + out[2] * 0.126], out, 0.009);
  }
}

// ---------- Helmet (`u_head`) ----------

interface DomeLevel {
  yFront: number;
  ySide: number;
  yRear: number;
  rx: number;
  zFront: number;
  zBack: number;
}

const DOME_CZ = 0.020;
const DOME_SIDES = 10;

function domePoint(lvl: DomeLevel, angle: number): Vec3 {
  const sx = Math.sin(angle);
  const cz = Math.cos(angle);
  const z = cz >= 0 ? cz * lvl.zFront : cz * lvl.zBack;
  const sideW = sx * sx;
  const frontW = cz > 0 ? cz * cz : 0;
  const rearW = cz < 0 ? cz * cz : 0;
  const y = lvl.ySide * sideW + lvl.yFront * frontW + lvl.yRear * rearW;
  return [sx * lvl.rx, y, DOME_CZ + z];
}

function domeRing(lvl: DomeLevel, sides = DOME_SIDES): Vec3[] {
  return Array.from({ length: sides }, (_, i) => domePoint(lvl, (i / sides) * Math.PI * 2));
}

function buildSkullDome(m: PaintMesh): void {
  // Tall, narrow forged-iron helmet dome (x = -0.20..+0.20, y = 3.26..3.82) curving down to flared rear neck guard
  const levels: readonly DomeLevel[] = [
    { yFront: 3.315, ySide: 3.340, yRear: 3.356, rx: 0.194, zFront: 0.180, zBack: 0.246 }, // 0: flared rear sallet brim
    { yFront: 3.400, ySide: 3.412, yRear: 3.424, rx: 0.180, zFront: 0.195, zBack: 0.196 }, // 1: waist above rear flare
    { yFront: 3.515, ySide: 3.525, yRear: 3.534, rx: 0.190, zFront: 0.212, zBack: 0.196 }, // 2: ear hub / occiput midline
    { yFront: 3.648, ySide: 3.652, yRear: 3.652, rx: 0.184, zFront: 0.232, zBack: 0.184 }, // 3: brow / upper temple
    { yFront: 3.760, ySide: 3.760, yRear: 3.754, rx: 0.136, zFront: 0.164, zBack: 0.138 }, // 4: tall vaulted upper dome
    { yFront: 3.816, ySide: 3.818, yRear: 3.814, rx: 0.044, zFront: 0.056, zBack: 0.048 }, // 5: narrow crown apex
  ];
  const dome = levels.map((lvl) => domeRing(lvl));
  hull(m, dome, DARK_IRON, "last");

  // Shadowed soot interior floor sealing the bottom of the flared helmet cavity around the neck
  const innerSkirt = domeRing({ yFront: 3.326, ySide: 3.348, yRear: 3.362, rx: 0.178, zFront: 0.168, zBack: 0.228 });
  plate(m, [...innerSkirt].reverse(), SOOT);

  // Forged black-iron riveted rim band around lower cheeks and flared rear sallet neck guard (NO loud brass!)
  const trimLo = domeRing({ yFront: 3.310, ySide: 3.334, yRear: 3.348, rx: 0.200, zFront: 0.184, zBack: 0.256 });
  const trimHi = domeRing({ yFront: 3.338, ySide: 3.364, yRear: 3.378, rx: 0.192, zFront: 0.190, zBack: 0.240 });
  const domeCenter: Vec3 = [0, 3.57, 0.02];
  for (let i = 2; i < 8; i++) {
    const j = (i + 1) % DOME_SIDES;
    facing(m, domeCenter, [trimLo[i]!, trimLo[j]!, trimHi[j]!, trimHi[i]!], IRON_TRIM);
    facing(m, [0, 3.50, 0.02], [dome[0]![i]!, dome[0]![j]!, trimLo[j]!, trimLo[i]!], DEEP_IRON);
  }
  for (const i of [3, 4, 5, 6, 7]) {
    const p = mid(trimLo[i]!, trimHi[i]!, 0.5);
    pyRivet(m, p, [p[0], -0.25, p[2] - DOME_CZ], 0.0085, RIVET_IRON);
  }

  // Rear riveted horizontal iron armor lame across lower occiput (`back.jpg`)
  const lameLo = domeRing({ yFront: 3.405, ySide: 3.418, yRear: 3.430, rx: 0.186, zFront: 0.196, zBack: 0.204 });
  const lameHi = domeRing({ yFront: 3.470, ySide: 3.482, yRear: 3.492, rx: 0.192, zFront: 0.206, zBack: 0.204 });
  for (let i = 3; i < 7; i++) {
    facing(m, domeCenter, [lameLo[i]!, lameLo[i + 1]!, lameHi[i + 1]!, lameHi[i]!], ARMOR_IRON);
  }

  // Central forged-iron riveted skull ridge strap hugging the tall vaulted dome (y up to 3.825)
  const spineSurf: readonly [Vec3, Vec3, number][] = [
    [[0, 3.652, DOME_CZ + 0.232], [0, 0.24, 0.97], 0.026],
    [[0, 3.760, DOME_CZ + 0.164], [0, 0.64, 0.77], 0.028],
    [[0, 3.816, DOME_CZ + 0.056], [0, 0.95, 0.30], 0.028],
    [[0, 3.822, DOME_CZ + 0.004], [0, 1.00, 0.00], 0.027],
    [[0, 3.814, DOME_CZ - 0.048], [0, 0.96, -0.28], 0.028],
    [[0, 3.754, DOME_CZ - 0.138], [0, 0.62, -0.78], 0.030],
    [[0, 3.652, DOME_CZ - 0.184], [0, 0.22, -0.97], 0.030],
    [[0, 3.534, DOME_CZ - 0.196], [0, 0.04, -1.00], 0.030],
    [[0, 3.424, DOME_CZ - 0.196], [0, -0.10, -0.99], 0.030],
    [[0, 3.362, DOME_CZ - 0.246], [0, -0.24, -0.97], 0.032],
  ];
  const strapH = 0.010;
  const topPts: [Vec3, Vec3][] = [];
  const basePts: [Vec3, Vec3][] = [];
  for (const [p, nRaw, w] of spineSurf) {
    const n = norm(nRaw);
    const raised = plus(p, n, strapH);
    const seated = plus(p, n, -0.005);
    topPts.push([[w, raised[1], raised[2]], [-w, raised[1], raised[2]]]);
    basePts.push([[w * 1.18, seated[1], seated[2]], [-w * 1.18, seated[1], seated[2]]]);
  }
  for (let i = 0; i < spineSurf.length - 1; i++) {
    const [aL, aR] = topPts[i]!;
    const [bL, bR] = topPts[i + 1]!;
    const [baL, baR] = basePts[i]!;
    const [bbL, bbR] = basePts[i + 1]!;
    facing(m, domeCenter, [aL, aR, bR, bL], ARMOR_IRON);
    facing(m, domeCenter, [baL, aL, bL, bbL], IRON_TRIM);
    facing(m, domeCenter, [aR, baR, bbR, bR], IRON_TRIM);
  }
  for (const idx of [0, 1, 4, 6, 8]) {
    const [p, n] = spineSurf[idx]!;
    const up = plus(p, norm(n), strapH);
    for (const s of SIDES) {
      pyRivet(m, [s * 0.017, up[1], up[2]], n, 0.0075, RIVET_IRON);
    }
  }
}

function buildBrowAndEyes(m: PaintMesh, threat: PaintMesh): void {
  const half = new PaintMesh();
  const eyeHalf = new PaintMesh();
  const inside: Vec3 = [0.05, 3.61, 0.13];

  // Narrow, steep angular V-brow overhanging the recessed eyes (forged black iron)
  const browFrontLo: Vec3[] = [
    [0.0, 3.612, 0.312],
    [0.150, 3.652, 0.244],
    [0.194, 3.616, 0.134],
  ];
  const browFrontHi: Vec3[] = [
    [0.0, 3.668, 0.284],
    [0.144, 3.694, 0.222],
    [0.188, 3.654, 0.118],
  ];
  const browBackHi: Vec3[] = [
    [0.0, 3.672, 0.208],
    [0.132, 3.696, 0.162],
    [0.174, 3.654, 0.088],
  ];
  const browUnder: Vec3[] = [
    [0.0, 3.606, 0.240],
    [0.140, 3.642, 0.192],
    [0.174, 3.610, 0.100],
  ];

  for (let i = 0; i < 2; i++) {
    facing(half, inside, [browFrontLo[i]!, browFrontLo[i + 1]!, browFrontHi[i + 1]!, browFrontHi[i]!], ARMOR_IRON);
    facing(half, inside, [browFrontHi[i]!, browFrontHi[i + 1]!, browBackHi[i + 1]!, browBackHi[i]!], DARK_IRON);
    facing(half, inside, [browUnder[i]!, browUnder[i + 1]!, browFrontLo[i + 1]!, browFrontLo[i]!], DEEP_IRON);
  }
  facing(half, inside, [browFrontLo[2]!, browUnder[2]!, browBackHi[2]!, browFrontHi[2]!], DARK_IRON);

  // Subtle narrow muted-bronze brow strip ONLY above the ember eye slits (`UNCOUPLED.brass`)
  const trimA: Vec3[] = [
    [0.0, 3.609, 0.316],
    [0.153, 3.648, 0.248],
    [0.196, 3.613, 0.138],
  ];
  const trimB: Vec3[] = [
    [0.0, 3.621, 0.310],
    [0.151, 3.660, 0.243],
    [0.195, 3.624, 0.134],
  ];
  for (let i = 0; i < 2; i++) {
    facing(half, inside, [trimA[i]!, trimA[i + 1]!, trimB[i + 1]!, trimB[i]!], MUTED_BRONZE);
  }

  // Solid 3D forged-iron nose-bridge wedge sealing orbital center cleanly (zero see-through pinhole in side.png)
  const nBot0: Vec3 = [0.0, 3.550, 0.306];
  const nBot1: Vec3 = [0.030, 3.556, 0.292];
  const nTop1: Vec3 = [0.024, 3.614, 0.296];
  const nTop0: Vec3 = [0.0, 3.614, 0.310];
  const nBackBot: Vec3 = [0.026, 3.548, 0.244];
  const nBackTop: Vec3 = [0.020, 3.618, 0.244];
  facing(half, [0, 3.58, 0.18], [nBot0, nBot1, nTop1, nTop0], ARMOR_IRON);
  facing(half, [0, 3.58, 0.27], [nBot1, nBackBot, nBackTop, nTop1], DEEP_IRON);

  // Fully sealed deep black soot orbital recess + iron temple closure wall
  facing(half, [0.05, 3.59, 0.12], [
    [0.012, 3.535, 0.256],
    [0.178, 3.558, 0.194],
    [0.178, 3.658, 0.184],
    [0.012, 3.630, 0.254],
  ], SOOT);
  facing(half, [0.07, 3.59, 0.14], [
    [0.152, 3.554, 0.228],
    [0.190, 3.562, 0.126],
    [0.190, 3.628, 0.126],
    [0.152, 3.646, 0.228],
  ], DARK_IRON);

  // Lower forged-iron orbital cheek rim (NO brass!)
  facing(half, [0.07, 3.56, 0.17], [
    [0.028, 3.554, 0.293],
    [0.144, 3.574, 0.238],
    [0.142, 3.586, 0.233],
    [0.028, 3.567, 0.286],
  ], IRON_TRIM);

  // EMBER EYE SLIT (`lit: "threat"` ONLY — ZERO `weak` amber!)
  const eIn: Vec3 = [0.036, 3.578, 0.285];
  const eOut: Vec3 = [0.135, 3.624, 0.241];
  const eTopM: Vec3 = [0.088, 3.624, 0.270];
  const eBotM: Vec3 = [0.083, 3.586, 0.273];
  facing(eyeHalf, [0.07, 3.59, 0.14], [eIn, eBotM, eOut, eTopM], EMBER_OUT);
  const hIn = plus(mid(eIn, eOut, 0.14), [0.1, 0, 0.99], 0.004);
  const hOut = plus(mid(eIn, eOut, 0.86), [0.2, 0, 0.98], 0.004);
  const hTop = plus(mid(eTopM, eBotM, 0.26), [0.14, 0, 0.99], 0.005);
  const hBot = plus(mid(eTopM, eBotM, 0.72), [0.14, 0, 0.99], 0.005);
  facing(eyeHalf, [0.07, 3.59, 0.14], [hIn, hBot, hOut, hTop], EMBER_HOT);

  m.take(half);
  m.take(moved(half, "mirror"));
  threat.take(eyeHalf);
  threat.take(moved(eyeHalf, "mirror"));
}

function buildGrateVisorAndCheeks(m: PaintMesh): void {
  // Tall, narrow angular V-prow forged-iron jaw grate (y = 3.26..3.556, x = ±0.142, z = +0.21..+0.33)
  const jawTop = (u: number, dz = 0): Vec3 => [u * 0.142, 3.556 - u * 0.044, 0.314 - u * 0.088 + dz];
  const jawBot = (u: number, dz = 0): Vec3 => [u * 0.134, 3.258 + u * 0.074, 0.328 - u * 0.112 + dz];
  const inside: Vec3 = [0, 3.41, 0.12];

  const half = new PaintMesh();

  // Deep black soot interior jaw cavity behind the 7 grate bars (`UNCOUPLED.soot`)
  const cavTop0 = jawTop(0, -0.050);
  const cavTop1 = jawTop(1, -0.042);
  const cavBot0 = jawBot(0, -0.050);
  const cavBot1 = jawBot(1, -0.042);
  facing(half, inside, [cavBot0, cavBot1, cavTop1, cavTop0], SOOT);
  facing(half, inside, [jawBot(0, -0.004), jawBot(1, -0.004), cavBot1, cavBot0], SOOT);
  facing(half, inside, [cavTop0, cavTop1, jawTop(1, -0.004), jawTop(0, -0.004)], SOOT);

  // Upper V-peaked forged riveted iron visor arch (NO loud brass!)
  const topOuter0 = jawTop(0, 0.005);
  const topOuter1 = jawTop(1, 0.005);
  const topLo0 = plus(topOuter0, [0, -0.022, 0.002]);
  const topLo1 = plus(topOuter1, [0, -0.020, 0.002]);
  facing(half, inside, [topLo0, topLo1, topOuter1, topOuter0], IRON_TRIM);
  facing(half, inside, [topOuter0, topOuter1, jawTop(1, -0.030), jawTop(0, -0.030)], ARMOR_IRON);

  // Lower V-pointed forged riveted iron chin rim (NO loud brass!)
  const botOuter0 = jawBot(0, 0.005);
  const botOuter1 = jawBot(1, 0.005);
  const botHi0 = plus(botOuter0, [0, 0.024, -0.002]);
  const botHi1 = plus(botOuter1, [0, 0.022, -0.002]);
  facing(half, inside, [botOuter0, botOuter1, botHi1, botHi0], IRON_TRIM);
  facing(half, inside, [jawBot(0, -0.040), jawBot(1, -0.040), botOuter1, botOuter0], DARK_IRON);

  // Outer jaw stile closing the grate sides
  const stileInTop = jawTop(0.89, 0.002);
  const stileInBot = jawBot(0.89, 0.002);
  const stileOutTop = jawTop(1.03, -0.004);
  const stileOutBot = jawBot(1.03, -0.004);
  facing(half, inside, [stileInBot, stileOutBot, stileOutTop, stileInTop], ARMOR_IRON);
  facing(half, inside, [stileOutBot, jawBot(1.03, -0.040), jawTop(1.03, -0.040), stileOutTop], DARK_IRON);

  // Forged iron rivets along jaw visor & chin frame
  pyRivet(half, mid(topLo0, topOuter1, 0.45), [0.35, 0.1, 0.93], 0.0075, RIVET_IRON);
  pyRivet(half, mid(botOuter0, botHi1, 0.45), [0.35, -0.1, 0.93], 0.0075, RIVET_IRON);

  // 3 vertical iron grate bars on +x side (+ 3 mirrored + 1 center prow = 7 bars total!)
  for (const u of [0.24, 0.48, 0.72]) {
    const tP = plus(jawTop(u, -0.004), [0, -0.017, 0]);
    const bP = plus(jawBot(u, -0.004), [0, 0.021, 0]);
    tube(half, bP, tP, [
      { k: 0, w: 0.0068, d: 0.010 },
      { k: 1, w: 0.0068, d: 0.010 },
    ], IRON_LIT, { sides: 4, hint: [0.48, 0, 0.88], ends: "none" });
  }

  // Narrow faceted forged-iron cheek armor plates connecting jaw to ear hub & flared lower rim
  const cTopFront = jawTop(1.0, -0.006);
  const cBotFront = jawBot(1.0, -0.008);
  const cTopBack: Vec3 = [0.190, 3.562, 0.098];
  const cMidBack: Vec3 = [0.194, 3.458, 0.088];
  const cBotBack: Vec3 = [0.192, 3.346, 0.092];
  const cMidFront: Vec3 = [0.158, 3.442, 0.204];
  facing(half, inside, [cMidFront, cMidBack, cTopBack, cTopFront], DARK_IRON);
  facing(half, inside, [cBotFront, cBotBack, cMidBack, cMidFront], ARMOR_IRON);

  // Forged iron diagonal cheek bevel strip & lower cheek rim (NO brass!)
  const dA = plus(cTopFront, [0.003, -0.004, 0.003]);
  const dB = plus(cTopBack, [0.004, -0.006, 0.002]);
  facing(half, inside, [plus(dA, [0, -0.016, 0]), plus(dB, [0, -0.016, 0]), dB, dA], IRON_TRIM);

  const rA = plus(cBotFront, [0.003, 0.002, 0.002]);
  const rB = plus(cBotBack, [0.005, -0.004, 0.0]);
  facing(half, inside, [rA, rB, plus(rB, [0, 0.022, 0]), plus(rA, [0, 0.020, 0])], IRON_TRIM);

  // 3 crisp angled recessed soot vent slots framed in forged iron bezels (NO brass, NO glow!)
  const ventAt = (k: number, up: number, out: number): Vec3 =>
    plus(mid(cBotFront, cBotBack, k), [out, 0.068 + up + k * 0.008, out * 0.45]);
  facing(half, inside, [ventAt(0.10, -0.008, 0.007), ventAt(0.82, -0.008, 0.008), ventAt(0.82, 0.044, 0.007), ventAt(0.10, 0.044, 0.006)], IRON_TRIM);
  facing(half, inside, [ventAt(0.14, -0.002, 0.010), ventAt(0.78, -0.002, 0.011), ventAt(0.78, 0.038, 0.010), ventAt(0.14, 0.038, 0.009)], SOOT);
  for (const k of [0.34, 0.56]) {
    facing(half, inside, [
      ventAt(k, -0.003, 0.013),
      ventAt(k + 0.06, -0.003, 0.013),
      ventAt(k + 0.03, 0.039, 0.012),
      ventAt(k - 0.03, 0.039, 0.012),
    ], IRON_LIT);
  }

  m.take(half);
  m.take(moved(half, "mirror"));

  // Center prow vertical iron grate bar (7th bar)
  const cTop = plus(jawTop(0, -0.001), [0, -0.018, 0]);
  const cBot = plus(jawBot(0, -0.001), [0, 0.022, 0]);
  tube(m, cBot, cTop, [
    { k: 0, w: 0.0095, d: 0.013 },
    { k: 1, w: 0.0095, d: 0.013 },
  ], IRON_LIT, { sides: 4, hint: [0, 0, 1], ends: "none" });
  shine(m, plus(cBot, [0, 0.004, 0.013]), plus(cTop, [0, -0.004, 0.013]), [0, 0, 1], 0.0045, 0.45);
}

function buildEarsAndPipes(m: PaintMesh): void {
  const half = new PaintMesh();

  // Compact forged-iron circular ear hinge hub flush within x <= +0.205 (y = 3.525, z = 0.050, NO brass!)
  tube(half, [0.174, 3.525, 0.050], [0.197, 3.525, 0.050], [
    { k: 0, w: 0.070 },
    { k: 0.72, w: 0.067 },
    { k: 1, w: 0.060 },
  ], DARK_IRON, { sides: 8, hint: [0, 1, 0], ends: "none" });

  // Raised riveted forged-iron outer bezel ring + deeply recessed soot-iron dish
  tube(half, [0.192, 3.525, 0.050], [0.205, 3.525, 0.050], [
    { k: 0, w: 0.059 },
    { k: 0.72, w: 0.056 },
    { k: 1, w: 0.046 },
  ], IRON_TRIM, { sides: 8, hint: [0, 1, 0], ends: "none" });

  const cupInner = rings([0.204, 3.525, 0.050], [0.192, 3.525, 0.050], [
    { k: 0, w: 0.046 },
    { k: 1, w: 0.037 },
  ], { sides: 8, hint: [0, 1, 0] });
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    facing(half, [0.225, 3.525, 0.050], [cupInner[0]![i]!, cupInner[0]![j]!, cupInner[1]![j]!, cupInner[1]![i]!], DEEP_IRON);
  }
  plate(half, cupInner[1]!, DEEP_IRON);

  // Central forged-iron axle boss inside cup
  tube(half, [0.192, 3.525, 0.050], [0.204, 3.525, 0.050], [
    { k: 0, w: 0.025 },
    { k: 0.75, w: 0.023 },
    { k: 1, w: 0.018 },
  ], ARMOR_IRON, { sides: 8, hint: [0, 1, 0], ends: "last" });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    pyRivet(half, [0.203, 3.525 + Math.sin(a) * 0.051, 0.050 + Math.cos(a) * 0.051], [1, 0, 0], 0.006, RIVET_IRON);
  }

  // Subtle darkened copper steam pipes tucked tightly inside the narrow x <= 0.202 helmet profile
  pipePath(half, [
    [0.191, 3.585, 0.062],
    [0.184, 3.686, 0.098],
    [0.156, 3.700, 0.194],
    [0.105, 3.690, 0.240],
  ], 0.0065, DARK_COPPER);

  pipePath(half, [
    [0.192, 3.468, 0.088],
    [0.178, 3.384, 0.158],
    [0.148, 3.388, 0.208],
  ], 0.0065, DARK_COPPER);

  // Rear horizontal darkened-copper manifold pipe hugging the narrow occiput
  pipePath(half, [
    [0.188, 3.520, -0.004],
    [0.172, 3.520, -0.128],
    [0.102, 3.520, -0.178],
    [0.036, 3.520, -0.184],
  ], 0.0075, DARK_COPPER);
  tube(half, [0.082, 3.506, -0.181], [0.082, 3.536, -0.181], [
    { k: 0, w: 0.012 },
    { k: 1, w: 0.012 },
  ], IRON_TRIM, { sides: 6, ends: "both" });

  m.take(half);
  m.take(moved(half, "mirror"));
}

function buildHorns(m: PaintMesh): void {
  const half = new PaintMesh();

  // Hexagonal forged-iron base collar seated on tall upper temple (NO loud brass!)
  tube(half, [0.112, 3.702, 0.108], [0.138, 3.752, 0.128], [
    { k: 0, w: 0.046 },
    { k: 0.5, w: 0.043 },
    { k: 1, w: 0.036 },
  ], IRON_TRIM, { sides: 6, hint: [0, 0, 1], ends: "both" });

  // Sleek curved faceted 6-sided black-iron horns sweeping gracefully up to y = 3.96
  const spine: readonly [Vec3, number, number][] = [
    [[0.128, 3.732, 0.118], 0.033, 0.038],
    [[0.166, 3.796, 0.130], 0.029, 0.033],
    [[0.178, 3.856, 0.108], 0.021, 0.024],
    [[0.160, 3.912, 0.092], 0.012, 0.014],
    [[0.142, 3.962, 0.094], 0.002, 0.002],
  ];

  const hornRings: Vec3[][] = spine.map(([center, rx, rz], idx) => {
    const a = spine[Math.max(0, idx - 1)]![0];
    const b = spine[Math.min(spine.length - 1, idx + 1)]![0];
    const dir = norm(minus(b, a));
    const v = norm(plus([0, 0, 1], dir, -dir[2]));
    const u = cross(dir, v);
    return Array.from({ length: 6 }, (_, i): Vec3 => {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      return plus(plus(center, u, Math.sin(ang) * rx), v, Math.cos(ang) * rz);
    });
  });

  hull(half, hornRings, HORN_IRON, "both");

  m.take(half);
  m.take(moved(half, "mirror"));
}

// ---------- Twin Angled Smokestacks (`u_stackL`, `u_stackR`) ----------

function buildSmokestack(list: Part[], side: 1 | -1): void {
  const m = addMesh(list, side === 1 ? "u_stackL" : "u_stackR");
  const joint = side === 1 ? JOINTS.stackL : JOINTS.stackR;

  // Anchored cleanly through updated JOINTS.stackL/R ([±0.24, 3.44, -0.15]); top lip strictly <= 3.94 m (394 cm)
  const base: Vec3 = [joint[0] - side * 0.030, joint[1] - 0.095, joint[2] + 0.018];
  const crown: Vec3 = [joint[0] + side * 0.130, 3.890, joint[2] - 0.158];
  const hint: Vec3 = [0, 0, 1];
  const sides = 8;

  // Classic locomotive black-iron barrel (NO mid-height ring) flaring outward at the top mouth
  tube(m, base, crown, [
    { k: 0.0, w: 0.056 },
    { k: 0.08, w: 0.056 },
    { k: 0.12, w: 0.044 },
    { k: 0.78, w: 0.049 },
    { k: 0.91, w: 0.058 },
    { k: 1.0, w: 0.065 },
  ], STACK_IRON, { sides, hint, ends: "first" });

  // Rolled top rim & inward-facing deep black soot interior throat
  const rimPts = rings(base, crown, [
    { k: 1.0, w: 0.067 },
    { k: 0.992, w: 0.053 },
    { k: 0.72, w: 0.040 },
  ], { sides, hint });
  const throatAxisMid = mid(base, crown, 0.86);
  const rimUpAnchor = plus(crown, norm(minus(crown, base)), -0.06);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    facing(m, rimUpAnchor, [rimPts[0]![i]!, rimPts[0]![j]!, rimPts[1]![j]!, rimPts[1]![i]!], MUTED_BRONZE);
    const segMid = mid(mid(rimPts[1]![i]!, rimPts[1]![j]!, 0.5), mid(rimPts[2]![i]!, rimPts[2]![j]!, 0.5), 0.5);
    const outsideRef = plus(segMid, minus(segMid, throatAxisMid), 3);
    facing(m, outsideRef, [rimPts[1]![i]!, rimPts[1]![j]!, rimPts[2]![j]!, rimPts[2]![i]!], SOOT);
  }
  facing(m, base, rimPts[2]!, SOOT);

  // Dark-bronze flared collar ring positioned right at the TOP LIP RIM (k = 0.90..1.00; mid-height ring removed!)
  tube(m, mid(base, crown, 0.90), crown, [
    { k: 0, w: 0.059 },
    { k: 0.25, w: 0.066 },
    { k: 0.85, w: 0.069 },
    { k: 1, w: 0.067 },
  ], MUTED_BRONZE, { sides, hint, ends: "none" });

  // Forged iron base collar seated against upper back/chest
  tube(m, mid(base, crown, 0.04), mid(base, crown, 0.13), [
    { k: 0, w: 0.058 },
    { k: 0.5, w: 0.057 },
    { k: 1, w: 0.047 },
  ], IRON_TRIM, { sides, hint, ends: "none" });

  // 5 forged-iron rivets spaced around the top-lip dark-bronze collar ring
  const lipRing = rings(base, crown, [{ k: 0.955, w: 0.069 }], { sides: 5, hint })[0]!;
  const lipMid = mid(base, crown, 0.955);
  for (const p of lipRing) {
    pyRivet(m, p, minus(p, lipMid), 0.0075, RIVET_IRON);
  }

  // Short darkened-copper rear manifold stub linking stack base down into upper back (`back.jpg`)
  pipePath(m, [
    [base[0] - side * 0.005, base[1] + 0.045, base[2] - 0.025],
    [base[0] - side * 0.045, base[1] - 0.005, base[2] - 0.062],
    [base[0] - side * 0.062, base[1] - 0.080, base[2] - 0.052],
  ], 0.014, DARK_COPPER);
  tube(m, [base[0] - side * 0.055, base[1] - 0.048, base[2] - 0.057], [base[0] - side * 0.062, base[1] - 0.085, base[2] - 0.052], [
    { k: 0, w: 0.020 },
    { k: 1, w: 0.020 },
  ], IRON_TRIM, { sides: 6, ends: "both" });
}

// ---------- Entry Point ----------

export function buildHead(list: Part[]): void {
  buildNeck(list);

  const head = addMesh(list, "u_head", "plain");
  const eyes = addMesh(list, "u_head", "threat");
  buildSkullDome(head);
  buildBrowAndEyes(head, eyes);
  buildGrateVisorAndCheeks(head);
  buildEarsAndPipes(head);
  buildHorns(head);

  for (const side of SIDES) {
    buildSmokestack(list, side);
  }
}
