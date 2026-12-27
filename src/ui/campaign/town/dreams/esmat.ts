import { act, AT_REST, between, glide, mix, ramp, shot, type V3 } from "../ending";
import { C } from "../kit";
import { cross, FINE_STROKES, hex, type Look, norm, PaintMesh, random, scale, Skin, type Vec3 } from "../mesh";
import type { HandPlace, Place } from "../pose";
import type { Elsewhere } from "../view";
import { bricks, type DreamCutscene, DREAMT, hand, light, type Range, type Shot, solid, stamp, workshop } from "./shared";

/**
 * The banisher's own dream, told to Sitt Esmat (`shuttered`):
 * Six storeys of pale-stone galleries around a windowless vertical shaft, lined with locked dream doors,
 * bricked-up window alcoves, breathing wooden shutters, and small ember lanterns. At the very bottom stands
 * a black iron four-poster bed strapped and nailed shut, with one amber watch-lamp burning underneath it.
 * At the top rail stands the banisher, his hand on the banister, never going down to look.
 */

const { PI } = Math;

// ---------- Palette (haunted bruised indigo/violet shaft, sea-green stone rails, slate-violet brick, ember orange) ----------

const WALL_BASE = hex("#373256");
const WALL_DEEP = hex("#1d1a35");
const STONE_PALE = hex("#6c968d");
const STONE_WALK = hex("#455d5d");
const STONE_TRIM = hex("#7fa89d");
const STONE_DARK = hex("#394c54");
const RAIL_CAP = hex("#86b2a6");
const CELLAR_A = "#191a33";
const CELLAR_B = "#222340";
const BRICK_TONES = ["#5a556a", "#676074", "#504b60", "#726a7b", "#484459"].map(hex);
const MORTAR = hex("#211e32");
const IRON_BLACK = hex("#1b1f32");
const WOOD_DOOR = hex("#5c3a27");
const WOOD_PANEL = hex("#43291b");
const WOOD_FRAME = hex("#2e1c12");
const WOOD_SHUTTER = hex("#547e77");
const WOOD_SHUTTER_SLAT = hex("#3b5d5a");
const STRAP_DARK = hex("#362216");
const STRAP_PLANK = hex("#4d321f");
const EMBER_CORE = hex("#ffdb78");
const EMBER_AMBER = hex("#f07a18");
const EMBER_DEEP = hex("#c43c0a");
const EMBER_SLIT = hex("#ff9430");
const SHACKLE_METAL = hex("#b0a480");
const DUST_SAGE = hex("#639488");
const DUST_MIST = hex("#486e6f");
const DUST_INDIGO = hex("#365060");

// ---------- Architectural constants (inside baked light grid x ∈ [-46, 62], z ∈ [-42, 42]) ----------

/** Inner open vertical shaft half-width, and outer perimeter wall half-width, in metres. */
const SHAFT = 3.15;
const OUTER = 4.2;
/** Floor heights: cellar at 0, five upper galleries up to the top gallery where the banisher stands. */
export const GALLERY_YS = [2.7, 5.25, 7.8, 10.35, 12.9] as const;
export const TOP_Y = GALLERY_YS[GALLERY_YS.length - 1]!;
/** High closed windowless ceiling kept well above both Shot 1 top-shaft POV and tall-portrait frustums. */
const CEIL_Y = TOP_Y + 5.5;
const RAIL_H = 0.96;

/** Where the banisher stands on the top gallery, never descending. */
export const BANISHER_AT: Place = { x: 0, y: TOP_Y, z: -(SHAFT + 0.39), heading: 0, scale: 1 };
/** Where the black iron four-poster bed sits on the cellar floor. */
export const BED_AT = { x: 0, y: 0, z: 0, heading: -0.18 } as const;
/** Where the amber watch-lamp burns neatly tucked underneath the bed frame. */
export const WATCH_LAMP_AT: V3 = [0.24, 0.0, 0.62];

// ---------- Hero Prop 1: shuttered-bed (188.6 × 210 × 188.3 cm, docs/campaign/reference/views/shuttered-bed/parts.json) ----------

/** Parabolic height of the arched headboard top rail in cm, matching front.jpg & parts.json [-88,134], [-50,147.3], [0,153.6]. */
const headboardArch = (s: number): number => 153.6 - 19.6 * (s / 88) ** 2;

/**
 * Black iron four-poster bed with non-emissive antique brass finials, 7-bar arched headboard, straight footboard,
 * cushioned night-cream mattress with turned-down sheet cuff & smooth rounded leaning pillows, and tight wooden
 * X-straps + 3 cross-straps bolted/nailed shut with antique brass studs.
 * Origin at ground center (y = 0); +z is the footboard, -z is the headboard.
 */
export function shutteredBed(): PaintMesh {
  const mesh = new PaintMesh();
  const { at, box, pair } = workshop(mesh);
  const iron: Look = { color: IRON_BLACK, map: FINE_STROKES, id: mesh.freshId() };
  const ironEdge: Look = { color: C.metalDark, map: FINE_STROKES, id: mesh.freshId() };
  // Non-emissive antique burnished brass finials with subtle specular crown cap (never glowing like bulbs!)
  const brass: Look = { color: hex("#866832"), map: FINE_STROKES, id: mesh.freshId() };
  const brassSpec: Look = { color: hex("#a88848"), map: FINE_STROKES, id: mesh.freshId() };
  const brassDark: Look = { color: hex("#5f4821"), map: FINE_STROKES, id: mesh.freshId() };
  const studBrass: Look = { color: hex("#9c7a3c"), map: FINE_STROKES, id: mesh.freshId() };
  // Muted night-cream sheets so top surface stays in cool indigo fill (~#cfc5a6) with zero pink-white blowout
  const baseCream: Look = { color: hex("#a9a48a"), map: FINE_STROKES, id: mesh.freshId() };
  const mattressLook: Look = { color: hex("#c4c0a4"), map: FINE_STROKES, id: mesh.freshId() };
  const sheetFold: Look = { color: hex("#cecab0"), map: FINE_STROKES, id: mesh.freshId() };
  const pillowLook: Look = { color: hex("#ccc8ae"), map: FINE_STROKES, id: mesh.freshId() };
  const strap: Look = { color: STRAP_DARK, map: FINE_STROKES, id: mesh.freshId() };
  const plank: Look = { color: STRAP_PLANK, map: FINE_STROKES, id: mesh.freshId() };

  // 1. Four corner posts (side ±90.15, front ±90.0, up 0..198) + flared iron foot pads (exact 188.6 × 188.3 footprint)
  pair((side) => {
    for (const [f0, f1, fPad0, fPad1, fc] of [
      [87.6, 92.4, 86.0, 94.15, 90.0],
      [-92.4, -87.6, -94.15, -86.0, -90.0],
    ] as const) {
      box(side([86.0, 94.3]), [0, 2.2], [fPad0, fPad1], ironEdge);
      box(side([87.0, 93.3]), [2.2, 4.0], [fc - 3.1, fc + 3.1], iron);
      box(side([87.7, 92.6]), [4.0, 198.0], [f0, f1], iron);
      for (const cy of [20.5, 27.0, 94.5, 193.2, 197.4]) {
        box(side([87.2, 93.1]), [cy, cy + 1.3], [fc - 2.9, fc + 2.9], ironEdge);
      }
      // Spherical turned antique brass ball finial (up 198..210 exact) with dark lower collar & small upper specular cap
      const sc = side([90.15, 90.15])[0] / 100;
      const fcm = fc / 100;
      const ballCenter = 0.0785;
      const ballR = 0.0415; // top = 1.98 + 0.0785 + 0.0415 = 2.100 exact; side reach 90.15 + 4.15 = 94.30!
      const mainProf: [number, number][] = [
        [0.031, 0.0],
        [0.034, 0.008],
        [0.022, 0.017],
        [0.018, 0.024],
        [0.025, 0.031],
      ];
      for (let i = 0; i <= 8; i++) {
        const a = -PI * 0.42 + (i / 8) * (PI * 0.72);
        mainProf.push([Math.max(0, Math.cos(a) * ballR), ballCenter + Math.sin(a) * ballR]);
      }
      const capProf: [number, number][] = [];
      for (let i = 0; i <= 4; i++) {
        const a = PI * 0.30 + (i / 4) * (PI * 0.20);
        capProf.push([Math.max(0, Math.cos(a) * ballR), ballCenter + Math.sin(a) * ballR]);
      }
      capProf.push([0, 0.12]);
      mesh.lathe(sc, 1.98, fcm, mainProf, brass, 16);
      mesh.lathe(sc, 1.98, fcm, capProf, brassSpec, 16);
      mesh.lathe(sc, 1.98, fcm, [[0.032, 0], [0.035, 0.007], [0.024, 0.015]], brassDark, 14);
    }
  });

  // 2. Canopy rails (up 194.6..197.4)
  for (const fc of [-90.0, 90.0]) box([-88.0, 88.0], [194.6, 197.4], [fc - 1.5, fc + 1.5], iron);
  pair((side) => box(side([88.6, 91.6]), [194.6, 197.4], [-88.0, 88.0], iron));

  // 3. Bedstead iron frame (up 21.3..27.0) + under-frame iron slats
  for (const fc of [-90.0, 90.0]) box([-88.0, 88.0], [21.3, 27.0], [fc - 2.4, fc + 2.4], iron);
  pair((side) => box(side([87.7, 92.6]), [21.3, 27.0], [-88.0, 88.0], iron));
  for (let f = -76; f <= 76; f += 19) box([-87.7, 87.7], [22.6, 25.0], [f - 2.2, f + 2.2], ironEdge);

  // 4. Straight footboard (+front: 88..92, up 27..94.8) with 7 vertical bars
  const barSides = [-57.8, -38.5, -19.2, 0, 19.2, 38.5, 57.8] as const;
  box([-88.0, 88.0], [91.4, 94.8], [88.0, 92.0], iron);
  for (const s of barSides) {
    box([s - 1.3, s + 1.3], [26.8, 91.6], [88.6, 91.4], iron);
    box([s - 1.8, s + 1.8], [27.0, 28.3], [88.3, 91.7], ironEdge);
    box([s - 1.8, s + 1.8], [90.2, 91.4], [88.3, 91.7], ironEdge);
  }

  // 5. Arched headboard (-front: -92..-88, up 27..153.6) with 7 vertical bars
  const archSteps = 18;
  for (let i = 0; i < archSteps; i++) {
    const s0 = -88 + (i / archSteps) * 176;
    const s1 = -88 + ((i + 1) / archSteps) * 176;
    const [u0, u1] = [headboardArch(s0), headboardArch(s1)];
    const thick = 2.7;
    const [fBack, fFront] = [-92.0, -88.0];
    mesh.quad(at(s0, u0 - thick, fFront), at(s1, u1 - thick, fFront), at(s1, u1, fFront), at(s0, u0, fFront), iron, [0, 0, 1]);
    mesh.quad(at(s1, u1 - thick, fBack), at(s0, u0 - thick, fBack), at(s0, u0, fBack), at(s1, u1, fBack), iron, [0, 0, -1]);
    mesh.quad(at(s0, u0, fFront), at(s1, u1, fFront), at(s1, u1, fBack), at(s0, u0, fBack), iron);
    mesh.quad(at(s1, u1 - thick, fFront), at(s0, u0 - thick, fFront), at(s0, u0 - thick, fBack), at(s1, u1 - thick, fBack), iron);
  }
  for (const s of barSides) {
    const top = headboardArch(s) - 2.2;
    box([s - 1.3, s + 1.3], [26.8, top], [-91.4, -88.6], iron);
    box([s - 1.8, s + 1.8], [27.0, 28.3], [-91.7, -88.3], ironEdge);
    box([s - 1.8, s + 1.8], [top - 1.4, top], [-91.7, -88.3], ironEdge);
  }

  // 6. Box-spring base (up 27..42.5) & smoothly rounded cream mattress (up 42.5..86.6)
  box([-86.6, 86.6], [27.0, 42.0], [-86.6, 86.6], baseCream);
  box([-86.0, 86.0], [41.8, 43.2], [-86.0, 86.0], { color: hex("#99947b"), map: FINE_STROKES, id: mesh.freshId() });

  const roundedRectCCW = (hw: number, hd: number, r: number, seg = 3): [number, number][] => {
    const pts: [number, number][] = [];
    const corners: readonly [number, number, number][] = [
      [hw - r, hd - r, PI / 2],
      [hw - r, -(hd - r), 0],
      [-(hw - r), -(hd - r), -PI / 2],
      [-(hw - r), hd - r, PI],
    ];
    for (const [cx, cz, start] of corners) {
      for (let i = 0; i <= seg; i++) {
        const a = start - (i / seg) * (PI / 2);
        pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
      }
    }
    return pts;
  };
  const mattressProfile: readonly (readonly [number, number, number])[] = [
    [43.0, 86.7, 86.7],
    [73.5, 86.7, 86.7],
    [78.5, 85.4, 85.4],
    [82.2, 82.8, 82.8],
    [84.6, 79.0, 79.0],
    [86.0, 74.2, 74.2],
    [86.6, 68.5, 68.5],
  ];
  const rings = mattressProfile.map(([u, hw, hd]) => ({ u, pts: roundedRectCCW(hw, hd, 6.2, 3) }));
  for (let r = 0; r < rings.length - 1; r++) {
    const [lo, hi] = [rings[r]!, rings[r + 1]!];
    const n = lo.pts.length;
    for (let i = 0; i < n; i++) {
      const [p0, p1] = [lo.pts[i]!, lo.pts[(i + 1) % n]!];
      const [q0, q1] = [hi.pts[i]!, hi.pts[(i + 1) % n]!];
      mesh.quad(at(p0[0], lo.u, p0[1]), at(p1[0], lo.u, p1[1]), at(q1[0], hi.u, q1[1]), at(q0[0], hi.u, q0[1]), mattressLook);
    }
  }
  const topRing = rings[rings.length - 1]!;
  for (let i = 0; i < topRing.pts.length; i++) {
    const [p0, p1] = [topRing.pts[i]!, topRing.pts[(i + 1) % topRing.pts.length]!];
    mesh.tri(at(0, topRing.u, 0), at(p0[0], topRing.u, p0[1]), at(p1[0], topRing.u, p1[1]), [0, 1, 0], [0, 1, 0], [0, 1, 0], mattressLook);
  }

  // Turned-down top sheet cuff wrapping smoothly over the mattress contour (front -52..-21, matching side.jpg)
  const cuffProfile: readonly (readonly [number, number])[] = [
    [43.2, 87.2],
    [73.5, 87.2],
    [78.7, 85.9],
    [82.4, 83.3],
    [84.8, 79.5],
    [86.2, 74.7],
    [87.0, 69.0],
  ];
  const [cuffF0, cuffF1] = [-52.0, -21.0];
  for (let i = 0; i < cuffProfile.length - 1; i++) {
    const [u0, s0] = cuffProfile[i]!;
    const [u1, s1] = cuffProfile[i + 1]!;
    mesh.quad(at(s0, u0, cuffF1), at(s0, u0, cuffF0), at(s1, u1, cuffF0), at(s1, u1, cuffF1), sheetFold);
    mesh.quad(at(-s0, u0, cuffF0), at(-s0, u0, cuffF1), at(-s1, u1, cuffF1), at(-s1, u1, cuffF0), sheetFold);
    for (const sSign of [-1, 1] as const) {
      const a0 = sSign * s0;
      const a1 = sSign * s1;
      const b0 = sSign * (s0 - 0.6);
      const b1 = sSign * (s1 - 0.6);
      if (sSign > 0) {
        mesh.quad(at(b0, u0, cuffF1), at(a0, u0, cuffF1), at(a1, u1, cuffF1), at(b1, u1, cuffF1), sheetFold, [0, 0, 1]);
        mesh.quad(at(a0, u0, cuffF0), at(b0, u0, cuffF0), at(b1, u1, cuffF0), at(a1, u1, cuffF0), sheetFold, [0, 0, -1]);
      } else {
        mesh.quad(at(a0, u0, cuffF1), at(b0, u0, cuffF1), at(b1, u1, cuffF1), at(a1, u1, cuffF1), sheetFold, [0, 0, 1]);
        mesh.quad(at(b0, u0, cuffF0), at(a0, u0, cuffF0), at(a1, u1, cuffF0), at(b1, u1, cuffF0), sheetFold, [0, 0, -1]);
      }
    }
  }
  const topCuffS = cuffProfile[cuffProfile.length - 1]![1];
  const topCuffU = cuffProfile[cuffProfile.length - 1]![0];
  mesh.quad(at(-topCuffS, topCuffU, cuffF1), at(topCuffS, topCuffU, cuffF1), at(topCuffS, topCuffU, cuffF0), at(-topCuffS, topCuffU, cuffF0), sheetFold, [0, 1, 0]);
  mesh.quad(at(-topCuffS, topCuffU - 0.45, cuffF1), at(topCuffS, topCuffU - 0.45, cuffF1), at(topCuffS, topCuffU, cuffF1), at(-topCuffS, topCuffU, cuffF1), sheetFold, [0, 0, 1]);
  mesh.quad(at(topCuffS, topCuffU - 0.45, cuffF0), at(-topCuffS, topCuffU - 0.45, cuffF0), at(-topCuffS, topCuffU, cuffF0), at(topCuffS, topCuffU, cuffF0), sheetFold, [0, 0, -1]);

  // 7. Two plump, smoothly domed rounded pillows leaning ~22° against the headboard (analytic smooth normals, ZERO flat top!)
  const buildPillow = (sCenter: number): void => {
    const [rx, rz, ry] = [30.2, 18.8, 9.6]; // half-width, half-depth, half-thickness in cm
    const [cx, cy, cz] = [sCenter, 92.6, -69.5];
    const tilt = 22 * (PI / 180); // leans back ~22° against headboard bars
    const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
    const [nRings, nSegs] = [14, 24]; // 14 latitude rings x 24 around = smooth rounded ellipsoid cushion!
    const pillowPt = (rIdx: number, sIdx: number): Vec3 => {
      const phi = -PI * 0.46 + (rIdx / nRings) * (PI * 0.96); // -0.46π (tucked underside) .. +0.50π (crown apex)
      const th = (sIdx / nSegs) * PI * 2;
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      // Soft pillow squircle in XZ (rounded corners, NEVER a boxy rectangle!)
      const [cu, su] = [Math.cos(th), Math.sin(th)];
      const sq = Math.pow(Math.pow(Math.abs(cu), 2.8) + Math.pow(Math.abs(su), 2.8), -1 / 2.8);
      const [lx, lz] = [cu * sq * rx * cp, su * sq * rz * cp];
      // Smooth full dome peaking gently at center with subtle natural pillow puffing (NO plateau clamp!)
      const ly = sp * ry * (1.0 - 0.14 * (cu * cu * su * su) * cp * cp);
      // Rotate around X by -tilt so headboard side (-z) rises cleanly against the iron bars (top ~103.9 cm)
      const ryRot = ly * ct - lz * st;
      const rzRot = ly * st + lz * ct;
      return at(cx + lx, Math.max(85.0, cy + ryRot), Math.max(-88.0, cz + rzRot));
    };
    const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const grid: Vec3[][] = [];
    const norms: Vec3[][] = [];
    for (let r = 0; r <= nRings; r++) {
      const row: Vec3[] = [];
      for (let s = 0; s <= nSegs; s++) row.push(pillowPt(r, s % nSegs));
      grid.push(row);
    }
    for (let r = 0; r <= nRings; r++) {
      const nRow: Vec3[] = [];
      const [rLo, rHi] = [Math.max(0, r - 1), Math.min(nRings, r + 1)];
      for (let s = 0; s <= nSegs; s++) {
        if (r === nRings) {
          nRow.push([0, ct, st]);
          continue;
        }
        const [sLo, sHi] = [(s - 1 + nSegs) % nSegs, (s + 1) % nSegs];
        const dR = sub(grid[rHi]![s]!, grid[rLo]![s]!);
        const dS = sub(grid[r]![sHi]!, grid[r]![sLo]!);
        nRow.push(norm(cross(dS, dR)));
      }
      norms.push(nRow);
    }
    for (let r = 0; r < nRings; r++) {
      for (let s = 0; s < nSegs; s++) {
        const [a, b, c, d] = [grid[r]![s]!, grid[r]![s + 1]!, grid[r + 1]![s + 1]!, grid[r + 1]![s]!];
        const [na, nb, nc, nd] = [norms[r]![s]!, norms[r]![s + 1]!, norms[r + 1]![s + 1]!, norms[r + 1]![s]!];
        mesh.tri(a, b, c, na, nb, nc, pillowLook);
        if (r < nRings - 1) mesh.tri(a, c, d, na, nc, nd, pillowLook);
      }
    }
  };
  buildPillow(35.0);
  buildPillow(-35.0);

  // 8. Nailed-shut straps & wooden planks (ALL contoured tightly over the mattress bevels down to the iron frame rails)
  for (const cu of [34, 49, 64] as const) {
    pair((side) => {
      for (const fSign of [-1, 1] as const) {
        const fOuter = fSign * 87.6;
        const fInner = fSign * 67.5;
        const [f0, f1] = fSign > 0 ? [fInner, fOuter] : [fOuter, fInner];
        box(side([86.5, 87.7]), [cu - 2.2, cu + 2.2], [f0, f1], strap);
        box(side([67.5, 87.7]), [cu - 2.2, cu + 2.2], fSign > 0 ? [86.5, 87.7] : [-87.7, -86.5], strap);
        for (const fStud of [fSign * 72.0, fSign * 81.5]) {
          box(side([87.5, 88.2]), [cu - 0.8, cu + 0.8], [fStud - 0.8, fStud + 0.8], studBrass);
        }
        for (const sStud of [72.0, 81.5]) {
          box(side([sStud - 0.8, sStud + 0.8]), [cu - 0.8, cu + 0.8], fSign > 0 ? [87.5, 88.2] : [-88.2, -87.5], studBrass);
        }
      }
    });
  }

  const strapArc: readonly (readonly [number, number])[] = [
    [25.2, 87.2],
    [73.5, 87.2],
    [78.7, 85.9],
    [82.4, 83.3],
    [84.8, 79.5],
    [86.2, 74.7],
    [86.8, 68.5],
  ];
  const drawSideWrap = (sSign: 1 | -1, fCenter: number, hw: number, thick: number, look: Look, nails: boolean): void => {
    for (let i = 0; i < strapArc.length - 1; i++) {
      const [u0, s0] = strapArc[i]!;
      const [u1, s1] = strapArc[i + 1]!;
      const [du, ds] = [u1 - u0, s1 - s0];
      const l = Math.hypot(du, ds) || 1;
      const [ns, nu] = [(du / l) * thick, (-ds / l) * thick];
      const [in0s, in0u] = [sSign * (s0 - 0.4), u0 - 0.2];
      const [in1s, in1u] = [sSign * (s1 - 0.4), u1 - 0.2];
      const [out0s, out0u] = [sSign * (s0 + ns), u0 + nu];
      const [out1s, out1u] = [sSign * (s1 + ns), u1 + nu];
      const [f0, f1] = [fCenter - hw, fCenter + hw];
      if (sSign > 0) {
        mesh.quad(at(out0s, out0u, f1), at(out0s, out0u, f0), at(out1s, out1u, f0), at(out1s, out1u, f1), look);
        mesh.quad(at(in0s, in0u, f1), at(out0s, out0u, f1), at(out1s, out1u, f1), at(in1s, in1u, f1), look, [0, 0, 1]);
        mesh.quad(at(out0s, out0u, f0), at(in0s, in0u, f0), at(in1s, in1u, f0), at(out1s, out1u, f0), look, [0, 0, -1]);
      } else {
        mesh.quad(at(out0s, out0u, f0), at(out0s, out0u, f1), at(out1s, out1u, f1), at(out1s, out1u, f0), look);
        mesh.quad(at(out0s, out0u, f1), at(in0s, in0u, f1), at(in1s, in1u, f1), at(out1s, out1u, f1), look, [0, 0, 1]);
        mesh.quad(at(in0s, in0u, f0), at(out0s, out0u, f0), at(out1s, out1u, f0), at(in1s, in1u, f0), look, [0, 0, -1]);
      }
    }
    if (nails) {
      box(sSign > 0 ? [58.0, 60.0] : [-60.0, -58.0], [87.1, 87.8], [fCenter - 1.0, fCenter + 1.0], studBrass);
      for (const uNail of [26.8, 56.0]) {
        box(sSign > 0 ? [87.8, 88.4] : [-88.4, -87.8], [uNail - 1.0, uNail + 1.0], [fCenter - 1.0, fCenter + 1.0], studBrass);
      }
    }
  };

  for (const cf of [-16, 20, 56] as const) {
    box([-68.8, 68.8], [86.2, 87.2], [cf - 3.2, cf + 3.2], plank);
    drawSideWrap(1, cf, 3.2, 0.9, strap, true);
    drawSideWrap(-1, cf, 3.2, 0.9, strap, true);
  }

  const drawDiagPlank = (a: readonly [number, number], b: readonly [number, number], yBase: number, thick: number, halfW: number): void => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dx, dz) || 1;
    const [lx, lz] = [(dz / len) * halfW, (-dx / len) * halfW];
    const [u0, u1] = [yBase, yBase + thick];
    const p = (x: number, u: number, z: number): Vec3 => at(x, u, z);
    const [aL, aR] = [[a[0] + lx, a[1] + lz], [a[0] - lx, a[1] - lz]] as const;
    const [bL, bR] = [[b[0] + lx, b[1] + lz], [b[0] - lx, b[1] - lz]] as const;
    mesh.quad(p(aR[0], u1, aR[1]), p(bR[0], u1, bR[1]), p(bL[0], u1, bL[1]), p(aL[0], u1, aL[1]), strap, [0, 1, 0]);
    mesh.quad(p(aL[0], u0, aL[1]), p(bL[0], u0, bL[1]), p(bR[0], u0, bR[1]), p(aR[0], u0, aR[1]), strap, [0, -1, 0]);
    mesh.quad(p(aR[0], u0, aR[1]), p(bR[0], u0, bR[1]), p(bR[0], u1, bR[1]), p(aR[0], u1, aR[1]), strap);
    mesh.quad(p(bL[0], u0, bL[1]), p(aL[0], u0, aL[1]), p(aL[0], u1, aL[1]), p(bL[0], u1, bL[1]), strap);
    mesh.quad(p(aL[0], u0, aL[1]), p(aR[0], u0, aR[1]), p(aR[0], u1, aR[1]), p(aL[0], u1, aL[1]), strap);
    mesh.quad(p(bR[0], u0, bR[1]), p(bL[0], u0, bL[1]), p(bL[0], u1, bL[1]), p(bR[0], u1, bR[1]), strap);
    for (const k of [0.04, 0.14, 0.86, 0.96]) {
      const [bx, bz] = [mix(a[0], b[0], k), mix(a[1], b[1], k)];
      box([bx - 1.1, bx + 1.1], [u1 - 0.1, u1 + 0.65], [bz - 1.1, bz + 1.1], studBrass);
    }
  };
  drawDiagPlank([-65, -16], [65, 56], 86.25, 1.0, 3.6);
  drawDiagPlank([65, -16], [-65, 56], 86.45, 1.0, 3.6);
  box([-2.4, 2.4], [87.3, 88.3], [17.6, 22.4], studBrass);

  return mesh;
}

// ---------- Hero Prop 2: locked-door ----------

/**
 * Heavy locked wooden dream-room door in a pale-stone surround with keystone lintel,
 * recessed beveled panels, iron strap hinges with rivets, deadbolt hasp, proud forged-metal curved-shackle padlock,
 * and turned brass knob. Origin at bottom-center (y = 0); front faces +z. Height 215 cm.
 */
export function lockedDoor(): PaintMesh {
  const mesh = new PaintMesh();
  const { box, pair } = workshop(mesh);
  const frame: Look = { color: WOOD_FRAME, map: FINE_STROKES, id: mesh.freshId() };
  const jamb: Look = { color: STONE_PALE, skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() };
  const jambHi: Look = { color: STONE_TRIM, skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() };
  const slab: Look = { color: WOOD_DOOR, map: FINE_STROKES, id: mesh.freshId() };
  const panel: Look = { color: WOOD_PANEL, map: FINE_STROKES, id: mesh.freshId() };
  const trim: Look = { color: scale(WOOD_DOOR, 1.18), map: FINE_STROKES, id: mesh.freshId() };
  const groove: Look = { color: WOOD_FRAME, map: FINE_STROKES, id: mesh.freshId() };
  const iron: Look = { color: IRON_BLACK, map: FINE_STROKES, id: mesh.freshId() };
  const brass: Look = { color: hex("#b48c3c"), map: FINE_STROKES, id: mesh.freshId() };
  const shackle: Look = { color: SHACKLE_METAL, map: FINE_STROKES, id: mesh.freshId() };

  // Stone surround jambs, stepped lintel & central keystone (117 × 215 × 17.8 cm)
  pair((side) => {
    box(side([48, 58]), [0, 203], [-8, 8], jamb);
    box(side([47.5, 58.5]), [0, 14], [-8, 9], jambHi);
    box(side([47.5, 58.5]), [195, 203], [-8, 9], jambHi);
  });
  box([-58, 58], [203, 213.5], [-8, 9], jamb);
  box([-11, 11], [202, 215], [-8, 9.8], jambHi);
  box([-56, 56], [0, 2.4], [-8, 8.8], jambHi);

  // Wooden inner casing & solid single-leaf timber door
  pair((side) => box(side([44, 48.5]), [2.2, 203], [-6, 6], frame));
  box([-48.5, 48.5], [198.5, 203.2], [-6, 6], frame);
  box([-44, 44], [2.4, 198.5], [-3.5, 2.5], slab);
  box([-5.5, 5.5], [12, 188], [2.4, 3.3], trim);
  box([-43.5, 43.5], [93, 105], [2.4, 3.3], trim);

  // Four recessed beveled panels (front at 3.85 so iron strap hinges at 4.6 never z-fight)
  pair((side) => {
    for (const [u0, u1] of [[16, 86], [112, 184]] as const) {
      box(side([7, 37]), [u0 - 3, u1 + 3], [2.4, 3.85], trim);
      box(side([9.5, 34.5]), [u0 - 0.5, u1 + 0.5], [2.6, 3.45], groove);
      box(side([11.5, 32.5]), [u0 + 1.5, u1 - 1.5], [2.7, 3.2], panel);
    }
  });

  // Forged iron strap hinges with stud rivets on left side
  for (const hu of [36, 164]) {
    box([-45, -11], [hu - 2.8, hu + 2.8], [3.95, 4.8], iron);
    box([-12, -8], [hu - 1.8, hu + 1.8], [3.95, 4.8], iron);
    box([-46, -42], [hu - 5.2, hu + 5.2], [3.5, 6.4], iron);
    for (const rx of [-36, -24, -14]) box([rx - 0.9, rx + 0.9], [hu - 0.9, hu + 0.9], [4.75, 5.45], brass);
  }

  // Heavy iron lock plate, horizontal bolt hasp, staple eye, brass padlock body, and PROUD visible curved metal shackle!
  box([25, 44.2], [86, 115], [2.5, 4.2], iron);
  box([15, 47.5], [98, 103.5], [4.0, 5.7], iron);
  box([34.5, 37.5], [98.5, 102.5], [5.4, 7.6], iron);
  // Brass padlock body & recessed iron keyhole
  box([30.0, 42.0], [82.0, 94.6], [5.0, 8.6], brass);
  box([34.6, 37.4], [85.6, 91.0], [8.5, 9.2], iron);
  // Bowed U-shackle (~1.4 cm thick in lighter forged steel/pale brass) standing cleanly PROUD at z = 7.2..8.6 cm!
  const shacklePts: Vec3[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = PI * (i / 10);
    shacklePts.push([(36.0 + Math.cos(a) * 3.8) / 100, (94.0 + Math.sin(a) * 9.8) / 100, 0.077]);
  }
  mesh.wire(shacklePts, 0.0072, shackle, 6);
  // Turned brass knob above hasp
  mesh.lathe(0.32, 1.09, 0.068, [[0.015, 0], [0.015, 0.014], [0.032, 0.025], [0.032, 0.04], [0.014, 0.048], [0, 0.05]], brass, 12);
  return mesh;
}

// ---------- Breathing wooden shutter leaf (hinged at x = 0, swings smoothly outward around Y) ----------

/**
 * Single wooden louvre shutter leaf hinged at x = 0 so `turn` opens & shuts it like slow breathing.
 * `side` is 1 (leaf extends +x) or -1 (leaf extends -x). Height 132 cm, width 52 cm.
 */
function shutterLeaf(side: 1 | -1): PaintMesh {
  const mesh = new PaintMesh();
  const { box } = workshop(mesh);
  const frame: Look = { color: WOOD_SHUTTER, map: FINE_STROKES, id: mesh.freshId() };
  const slat: Look = { color: WOOD_SHUTTER_SLAT, map: FINE_STROKES, id: mesh.freshId() };
  const iron: Look = { color: IRON_BLACK, map: FINE_STROKES, id: mesh.freshId() };
  const span = (a: number, b: number): Range => (side > 0 ? [a, b] : [-b, -a]);

  box(span(0, 6.5), [0, 132], [-2.4, 2.4], frame);
  box(span(45.5, 52), [0, 132], [-2.4, 2.4], frame);
  box(span(6, 46), [0, 9], [-2.4, 2.4], frame);
  box(span(6, 46), [62, 70], [-2.4, 2.4], frame);
  box(span(6, 46), [123, 132], [-2.4, 2.4], frame);
  // Solid rear baffle backing the louvre slats so closed shutters seal off the warm amber slit cleanly!
  box(span(5.8, 46.2), [8, 124], [-2.2, -0.6], slat);
  for (const [uStart, count] of [[12, 5], [73, 5]] as const) {
    for (let i = 0; i < count; i++) {
      const u = uStart + i * 9.5;
      box(span(6.2, 45.8), [u, u + 5.0], [-1.8, 2.2], slat);
    }
  }
  for (const hu of [22, 110]) box(span(-1, 13), [hu - 2, hu + 2], [2.2, 3.4], iron);
  return mesh;
}

// ---------- Small brass & iron oil watch-lamp neatly tucked beneath the bed frame ----------

function watchLamp(): PaintMesh {
  const mesh = new PaintMesh();
  const iron: Look = { color: IRON_BLACK, map: FINE_STROKES, id: mesh.freshId() };
  const brass: Look = { color: hex("#9c7a3c"), map: FINE_STROKES, id: mesh.freshId() };
  const flame: Look = { color: EMBER_CORE, glow: 2.8, map: FINE_STROKES, id: mesh.freshId() };
  const amber: Look = { color: EMBER_AMBER, glow: 2.1, map: FINE_STROKES, id: mesh.freshId() };

  // Low-profile weighted brass base (total height 17.6 cm, tucked cleanly beneath the 21.3 cm iron bed frame)
  mesh.lathe(0, 0, 0, [[0.11, 0], [0.114, 0.014], [0.086, 0.03], [0.094, 0.044], [0.064, 0.052]], brass, 14);
  mesh.lathe(0, 0.05, 0, [[0.058, 0], [0.082, 0.032], [0.084, 0.064], [0.06, 0.092]], amber, 14);
  mesh.lathe(0, 0.064, 0, [[0.022, 0], [0.04, 0.026], [0.03, 0.054], [0, 0.064]], flame, 10);
  mesh.lathe(0, 0.14, 0, [[0.072, 0], [0.064, 0.012], [0.03, 0.028], [0, 0.036]], iron, 12);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4;
    mesh.bar([Math.cos(a) * 0.088, 0.042, Math.sin(a) * 0.088], [Math.cos(a) * 0.066, 0.144, Math.sin(a) * 0.066], 0.0055, iron, 4);
  }
  return mesh;
}

// ---------- Delicate drifting dust motes & gossamer broken hairline wisps spiraling down the shaft ----------

/**
 * 55 tiny drifting dust motes + 3 ultra-fine broken gossamer spiral hairlines (1.0–1.5 cm wide, depth-faded)
 * encircling the lower-to-mid shaft strictly below the camera lens — zero solid teal sickle stickers!
 */
function dustVortex(radius: number, heightSpan: number, glowLevel: number, seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const next = random(seed);
  const id = mesh.freshId();
  const tones = [DUST_SAGE, DUST_MIST, DUST_INDIGO] as const;

  // 1. 58 tiny drifting tilted dust motes distributed along a downward-spiraling helical band
  const motes = 58;
  for (let m = 0; m < motes; m++) {
    const a = (m / motes) * PI * 2 + (next() - 0.5) * 0.35;
    const rr = radius * (0.76 + next() * 0.42);
    const yy = (next() - 0.5) * heightSpan;
    const sz = 0.02 + next() * 0.017; // 2.0..3.7 cm painterly dust flecks!
    const tone = tones[Math.floor(next() * tones.length)]!;
    const look: Look = { color: scale(tone, 0.85 + next() * 0.35), glow: glowLevel * (0.85 + next() * 0.45), map: FINE_STROKES, id };
    const [cx, cz] = [Math.cos(a) * rr, Math.sin(a) * rr];
    const [tx, tz] = [-Math.sin(a) * sz * 1.35, Math.cos(a) * sz * 1.35];
    const [rx, rz] = [Math.cos(a) * sz * 0.65, Math.sin(a) * sz * 0.65];
    const dy = sz * 0.65;
    mesh.twoSided(
      [cx - tx, yy + dy, cz - tz],
      [cx + rx, yy, cz + rz],
      [cx + tx, yy - dy, cz + tz],
      [cx - rx, yy, cz - rz],
      look,
    );
  }

  // 2. Three faint broken gossamer spiral hairlines (~1.4..2.0 cm max width — ~1/5th prior blades — broken into short tapered wisps!)
  for (let r = 0; r < 3; r++) {
    const baseA = (r / 3) * PI * 2 + next() * 0.7;
    const rad0 = radius * (0.9 + next() * 0.18);
    const rad1 = rad0 * 0.84;
    const y0 = (next() - 0.3) * heightSpan * 0.45;
    const y1 = y0 - heightSpan * 0.55;
    // Break each spiral into 3 faint separated hairline dashes so it reads as wispy airborne dust, never solid plastic!
    for (let dash = 0; dash < 3; dash++) {
      const kStart = dash * 0.34 + 0.02;
      const kEnd = kStart + 0.25;
      const segs = 7;
      const maxW = 0.014 + next() * 0.006; // 1.4..2.0 cm gossamer hairline!
      const look: Look = { color: dash % 2 === 0 ? DUST_MIST : DUST_SAGE, glow: glowLevel * 0.95, map: FINE_STROKES, id };
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs;
        const u1 = (i + 1) / segs;
        const w0 = maxW * Math.sin(PI * u0);
        const w1 = maxW * Math.sin(PI * u1);
        if (w0 < 0.0012 && w1 < 0.0012) continue;
        const k0 = mix(kStart, kEnd, u0);
        const k1 = mix(kStart, kEnd, u1);
        const a0 = baseA + k0 * 2.1;
        const a1 = baseA + k1 * 2.1;
        const rr0 = mix(rad0, rad1, k0);
        const rr1 = mix(rad0, rad1, k1);
        const yy0 = mix(y0, y1, k0);
        const yy1 = mix(y0, y1, k1);
        const p0: Vec3 = [Math.cos(a0) * rr0, yy0, Math.sin(a0) * rr0];
        const p1: Vec3 = [Math.cos(a1) * rr1, yy1, Math.sin(a1) * rr1];
        const d0: Vec3 = [Math.cos(a0) * w0 * 0.7, w0 * 0.7, Math.sin(a0) * w0 * 0.7];
        const d1: Vec3 = [Math.cos(a1) * w1 * 0.7, w1 * 0.7, Math.sin(a1) * w1 * 0.7];
        mesh.twoSided(
          [p0[0] - d0[0], p0[1] - d0[1], p0[2] - d0[2]],
          [p1[0] - d1[0], p1[1] - d1[1], p1[2] - d1[2]],
          [p1[0] + d1[0], p1[1] + d1[1], p1[2] + d1[2]],
          [p0[0] + d0[0], p0[1] + d0[1], p0[2] + d0[2]],
          look,
        );
      }
    }
  }
  return mesh;
}

// ---------- Wall ember lantern (graded molten-amber glass + seamless 76 cm vertex-colored warm plaster light pool) ----------

function emberSconce(mesh: PaintMesh, x: number, y: number, z: number, nx: number, nz: number, wallColor: readonly [number, number, number]): void {
  const iron: Look = { color: IRON_BLACK, map: FINE_STROKES, id: mesh.freshId() };
  const glassDeep: Look = { color: EMBER_DEEP, glow: 1.35, map: FINE_STROKES, id: mesh.freshId() };
  const glassMid: Look = { color: EMBER_AMBER, glow: 1.9, map: FINE_STROKES, id: mesh.freshId() };
  const glassTop: Look = { color: hex("#b84a10"), glow: 1.25, map: FINE_STROKES, id: mesh.freshId() };
  const core: Look = { color: EMBER_CORE, glow: 2.55, map: FINE_STROKES, id: mesh.freshId() };
  const plate: Look = { color: IRON_BLACK, map: FINE_STROKES, id: mesh.freshId() };
  const [lx, lz] = [x + nx * 0.23, z + nz * 0.23];

  // Right-handed tangent basis (t × up = +nrm) so the radial plaster light pool & backplate are 100% FRONT-FACING!
  const [tx, tz] = [nz, -nx];
  const wx = x + nx * 0.014;
  const wz = z + nz * 0.014;
  const p = (u: number, v: number, proud = 0): Vec3 => [wx + tx * u + nx * proud, y + v, wz + tz * u + nz * proud];
  const nrm: Vec3 = [nx, 0, nz];

  // Seamless 78 cm radius radial warm amber light pool on the wall plaster (glow: 0, exact wallColor at outer ring -> ZERO seam!)
  const poolId = mesh.freshId();
  const lerpC = (a: readonly [number, number, number], b: readonly [number, number, number], k: number): readonly [number, number, number] =>
    [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const warmCenter = hex("#fca83e");
  const warmMid = hex("#c26e2a");
  const warmOuter = lerpC(wallColor, hex("#8a4f28"), 0.52);
  const c0Look: Look = { color: warmCenter, skin: Skin.plaster, id: poolId };
  const c1Look: Look = { color: warmMid, skin: Skin.plaster, id: poolId };
  const c2Look: Look = { color: warmOuter, skin: Skin.plaster, id: poolId };
  const c3Look: Look = { color: wallColor, skin: Skin.plaster, id: poolId };
  const segs = 16;
  const radii = [0.24, 0.5, 0.78] as const;
  const cy = -0.02;
  const centerPt = p(0, cy, 0);
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * PI * 2;
    const a1 = ((i + 1) / segs) * PI * 2;
    const ringPt = (r: number, a: number): Vec3 => p(Math.cos(a) * r, cy + Math.sin(a) * r, 0);
    const [p1a, p1b] = [ringPt(radii[0], a0), ringPt(radii[0], a1)];
    const [p2a, p2b] = [ringPt(radii[1], a0), ringPt(radii[1], a1)];
    const [p3a, p3b] = [ringPt(radii[2], a0), ringPt(radii[2], a1)];
    // Inner fan
    mesh.vertex(centerPt, nrm, c0Look);
    mesh.vertex(p1a, nrm, c1Look);
    mesh.vertex(p1b, nrm, c1Look);
    // Mid ring
    mesh.vertex(p1a, nrm, c1Look);
    mesh.vertex(p2a, nrm, c2Look);
    mesh.vertex(p2b, nrm, c2Look);
    mesh.vertex(p1a, nrm, c1Look);
    mesh.vertex(p2b, nrm, c2Look);
    mesh.vertex(p1b, nrm, c1Look);
    // Outer fade ring landing on exact wallColor
    mesh.vertex(p2a, nrm, c2Look);
    mesh.vertex(p3a, nrm, c3Look);
    mesh.vertex(p3b, nrm, c3Look);
    mesh.vertex(p2a, nrm, c2Look);
    mesh.vertex(p3b, nrm, c3Look);
    mesh.vertex(p2b, nrm, c2Look);
  }

  // Wrought-iron wall backplate & scroll bracket arm
  mesh.quad(p(-0.045, -0.15, 0.008), p(0.045, -0.15, 0.008), p(0.045, 0.17, 0.008), p(-0.045, 0.17, 0.008), plate, nrm);
  mesh.bar([x, y + 0.14, z], [lx, y + 0.18, lz], 0.016, iron, 4);
  mesh.bar([x, y - 0.12, z], [lx, y + 0.16, lz], 0.012, iron, 4);
  // Hexagonal forged lantern hood & base + 3-band graded ember glass (rich flame tone, never flat yellow!)
  mesh.lathe(lx, y + 0.08, lz, [[0.128, 0], [0.075, 0.06], [0.02, 0.105], [0, 0.125]], iron, 6);
  mesh.lathe(lx, y - 0.165, lz, [[0, 0], [0.07, 0.012], [0.088, 0.042]], iron, 6);
  mesh.lathe(lx, y - 0.125, lz, [[0.072, 0], [0.084, 0.062]], glassDeep, 6);
  mesh.lathe(lx, y - 0.063, lz, [[0.084, 0], [0.098, 0.095]], glassMid, 6);
  mesh.lathe(lx, y + 0.032, lz, [[0.098, 0], [0.106, 0.048]], glassTop, 6);
  mesh.lathe(lx, y - 0.085, lz, [[0.026, 0], [0.046, 0.065], [0, 0.115]], core, 6);
  // Crisp wrought-iron cage ribs & center band framing the glowing glass panes
  mesh.lathe(lx, y - 0.012, lz, [[0.096, 0], [0.099, 0.014]], iron, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    mesh.bar([lx + Math.cos(a) * 0.076, y - 0.125, lz + Math.sin(a) * 0.076], [lx + Math.cos(a) * 0.11, y + 0.082, lz + Math.sin(a) * 0.11], 0.011, iron, 4);
  }
}

// ---------- Bricked-up window alcove (deeply recessed slate-violet brick masonry inside thick stone jambs) ----------

function brickedAlcove(mesh: PaintMesh, cx: number, yBase: number, cz: number, nx: number, nz: number, seed: number, shadeK = 1): void {
  const next = random(seed);
  const [tx, tz] = [-nz, nx];
  const stone: Look = { color: scale(STONE_TRIM, shadeK), skin: Skin.stone, id: mesh.freshId() };
  const stoneDark: Look = { color: scale(STONE_DARK, shadeK), skin: Skin.stone, id: mesh.freshId() };
  const mortarLook: Look = { color: scale(MORTAR, shadeK), skin: Skin.brick, id: mesh.freshId() };
  const [halfW, h] = [0.62, 1.44];

  const boxOnWall = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, look: Look): void => {
    const midU = (u0 + u1) / 2;
    const midD = (d0 + d1) / 2;
    const wx = cx + tx * midU + nx * midD;
    const wz = cz + tz * midU + nz * midD;
    const alongX = Math.abs(tx) > 0.5;
    mesh.box(wx, y0, wz, alongX ? u1 - u0 : d1 - d0, y1 - y0, alongX ? d1 - d0 : u1 - u0, look, "");
  };

  boxOnWall(-halfW - 0.14, halfW + 0.14, yBase - 0.13, yBase, -0.02, 0.17, stone);
  boxOnWall(-halfW - 0.13, halfW + 0.13, yBase + h, yBase + h + 0.15, -0.02, 0.16, stone);
  for (const s of [-1, 1]) boxOnWall(s * halfW - (s > 0 ? 0 : 0.12), s * halfW + (s > 0 ? 0.12 : 0), yBase, yBase + h, -0.02, 0.14, stoneDark);
  boxOnWall(-halfW, halfW, yBase, yBase + h, -0.02, 0.015, mortarLook);

  const courses = 10;
  const ch = h / courses;
  for (let row = 0; row < courses; row++) {
    const y0 = yBase + row * ch + 0.014;
    const y1 = yBase + (row + 1) * ch - 0.014;
    const stagger = (row % 2) * 0.15;
    let u = -halfW + 0.016 - stagger;
    while (u < halfW - 0.02) {
      const bw = 0.24 + next() * 0.12;
      const b0 = Math.max(-halfW + 0.016, u);
      const b1 = Math.min(halfW - 0.016, u + bw - 0.02);
      if (b1 - b0 > 0.06) {
        const proud = 0.028 + next() * 0.024;
        const tone = BRICK_TONES[Math.floor(next() * BRICK_TONES.length)]!;
        boxOnWall(b0, b1, y0, y1, 0.01, proud, { color: scale(tone, (0.86 + next() * 0.24) * shadeK), skin: Skin.brick, map: FINE_STROKES });
      }
      u += bw;
    }
  }
  boxOnWall(-halfW, halfW, yBase + h - 0.06, yBase + h, 0.01, 0.13, stoneDark);
}

// ---------- Recessed alcove frame for breathing shutters (vivid warm #ff9430 amber slit behind the swinging leaves!) ----------

function shutterAlcoveFrame(mesh: PaintMesh, cx: number, yBase: number, cz: number, nx: number, nz: number): void {
  const [tx, tz] = [-nz, nx];
  const stone: Look = { color: STONE_TRIM, skin: Skin.stone, id: mesh.freshId() };
  const dark: Look = { color: hex("#141326"), id: mesh.freshId() };
  const [halfW, h] = [0.54, 1.36];

  const boxOnWall = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, look: Look): void => {
    const midU = (u0 + u1) / 2;
    const midD = (d0 + d1) / 2;
    const wx = cx + tx * midU + nx * midD;
    const wz = cz + tz * midU + nz * midD;
    const alongX = Math.abs(tx) > 0.5;
    mesh.box(wx, y0, wz, alongX ? u1 - u0 : d1 - d0, y1 - y0, alongX ? d1 - d0 : u1 - u0, look, "");
  };

  boxOnWall(-halfW - 0.12, halfW + 0.12, yBase - 0.11, yBase, -0.02, 0.12, stone);
  boxOnWall(-halfW - 0.11, halfW + 0.11, yBase + h, yBase + h + 0.12, -0.02, 0.11, stone);
  for (const s of [-1, 1]) boxOnWall(s * halfW - (s > 0 ? 0 : 0.1), s * halfW + (s > 0 ? 0.1 : 0), yBase, yBase + h, -0.02, 0.09, stone);
  // Deep dark reveal flanking a vivid warm #ff9430 amber slit revealed whenever the shutters breathe wide open!
  boxOnWall(-halfW, halfW, yBase, yBase + h, -0.02, 0.02, dark);
  boxOnWall(-0.24, 0.24, yBase + 0.06, yBase + h - 0.06, 0.014, 0.026, { color: EMBER_DEEP, glow: 1.25, map: FINE_STROKES, id: mesh.freshId() });
  boxOnWall(-0.14, 0.14, yBase + 0.08, yBase + h - 0.08, 0.022, 0.032, { color: EMBER_SLIT, glow: 2.15, map: FINE_STROKES, id: mesh.freshId() });
}

// ---------- Breathing shutter placements along the vertical shaft ----------

interface ShutterMount {
  readonly id: string;
  readonly side: 1 | -1;
  readonly at: V3;
  readonly baseTurn: number;
  readonly phase: number;
}

const SHUTTER_MOUNTS: readonly ShutterMount[] = [
  // North wall (directly beneath Banisher's top rail — HERO uncropped breathing shutters on storeys 1, 2, 3!)
  { id: "shutterN3L", side: 1, at: [-0.52, GALLERY_YS[3] + 0.36, -OUTER + 0.06], baseTurn: 0, phase: 0.0 },
  { id: "shutterN3R", side: -1, at: [0.52, GALLERY_YS[3] + 0.36, -OUTER + 0.06], baseTurn: 0, phase: 0.0 },
  { id: "shutterN2L", side: 1, at: [-0.52, GALLERY_YS[2] + 0.36, -OUTER + 0.06], baseTurn: 0, phase: 0.25 },
  { id: "shutterN2R", side: -1, at: [0.52, GALLERY_YS[2] + 0.36, -OUTER + 0.06], baseTurn: 0, phase: 0.25 },
  { id: "shutterN1L", side: 1, at: [-0.52, GALLERY_YS[1] + 0.36, -OUTER + 0.06], baseTurn: 0, phase: 0.5 },
  { id: "shutterN1R", side: -1, at: [0.52, GALLERY_YS[1] + 0.36, -OUTER + 0.06], baseTurn: 0, phase: 0.5 },
  // South wall (storeys 1, 2, 3)
  { id: "shutterS1L", side: 1, at: [0.52, GALLERY_YS[0] + 0.36, OUTER - 0.06], baseTurn: PI, phase: 0.2 },
  { id: "shutterS1R", side: -1, at: [-0.52, GALLERY_YS[0] + 0.36, OUTER - 0.06], baseTurn: PI, phase: 0.2 },
  { id: "shutterS2L", side: 1, at: [0.52, GALLERY_YS[1] + 0.36, OUTER - 0.06], baseTurn: PI, phase: 0.45 },
  { id: "shutterS2R", side: -1, at: [-0.52, GALLERY_YS[1] + 0.36, OUTER - 0.06], baseTurn: PI, phase: 0.45 },
  { id: "shutterS3L", side: 1, at: [0.52, GALLERY_YS[2] + 0.36, OUTER - 0.06], baseTurn: PI, phase: 0.7 },
  { id: "shutterS3R", side: -1, at: [-0.52, GALLERY_YS[2] + 0.36, OUTER - 0.06], baseTurn: PI, phase: 0.7 },
  // East wall (flanking the right side of the shaft on storeys 1, 2, 3, 4)
  { id: "shutterE1L", side: 1, at: [OUTER - 0.06, GALLERY_YS[0] + 0.36, -0.52], baseTurn: -PI / 2, phase: 0.1 },
  { id: "shutterE1R", side: -1, at: [OUTER - 0.06, GALLERY_YS[0] + 0.36, 0.52], baseTurn: -PI / 2, phase: 0.1 },
  { id: "shutterE2L", side: 1, at: [OUTER - 0.06, GALLERY_YS[1] + 0.36, -0.52], baseTurn: -PI / 2, phase: 0.35 },
  { id: "shutterE2R", side: -1, at: [OUTER - 0.06, GALLERY_YS[1] + 0.36, 0.52], baseTurn: -PI / 2, phase: 0.35 },
  { id: "shutterE3L", side: 1, at: [OUTER - 0.06, GALLERY_YS[2] + 0.36, -0.52], baseTurn: -PI / 2, phase: 0.6 },
  { id: "shutterE3R", side: -1, at: [OUTER - 0.06, GALLERY_YS[2] + 0.36, 0.52], baseTurn: -PI / 2, phase: 0.6 },
  { id: "shutterE4L", side: 1, at: [OUTER - 0.06, GALLERY_YS[3] + 0.36, -0.52], baseTurn: -PI / 2, phase: 0.15 },
  { id: "shutterE4R", side: -1, at: [OUTER - 0.06, GALLERY_YS[3] + 0.36, 0.52], baseTurn: -PI / 2, phase: 0.15 },
  // West wall (flanking the left side of the shaft on storeys 2, 3)
  { id: "shutterW2L", side: 1, at: [-OUTER + 0.06, GALLERY_YS[1] + 0.36, 0.52], baseTurn: PI / 2, phase: 0.3 },
  { id: "shutterW2R", side: -1, at: [-OUTER + 0.06, GALLERY_YS[1] + 0.36, -0.52], baseTurn: PI / 2, phase: 0.3 },
  { id: "shutterW3L", side: 1, at: [-OUTER + 0.06, GALLERY_YS[2] + 0.36, 0.52], baseTurn: PI / 2, phase: 0.55 },
  { id: "shutterW3R", side: -1, at: [-OUTER + 0.06, GALLERY_YS[2] + 0.36, -0.52], baseTurn: PI / 2, phase: 0.55 },
];

// ---------- 6-Storey Windowless Shuttered House Shaft Room ----------

function room(): Elsewhere {
  const mesh = new PaintMesh();
  const brick = bricks(mesh);
  const wallDeep: Look = { color: WALL_DEEP, skin: Skin.plaster, id: mesh.freshId() };
  const beamLook: Look = { color: hex("#1f1d38"), skin: Skin.stone, id: mesh.freshId() };

  // 1. Subdivided smooth vertex-colored cellar stone floor (36×36 grid, ONE unified id -> seamless organic amber glow!)
  {
    const N = 36;
    const span = OUTER * 2;
    const step = span / N;
    const floorId = mesh.freshId();
    const coldA = hex(CELLAR_A);
    const coldB = hex(CELLAR_B);
    const warmUmber = hex("#7a4a24");
    const warmAmber = hex("#e88a24");
    const warmHot = hex("#ffce56");
    const lerpRgb = (a: readonly [number, number, number], b: readonly [number, number, number], k: number): readonly [number, number, number] =>
      [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
    const colorAt = (vx: number, vz: number): readonly [number, number, number] => {
      const dist = Math.hypot(vx - WATCH_LAMP_AT[0], vz - WATCH_LAMP_AT[2]);
      const subtle = 0.5 + 0.5 * Math.sin(vx * 2.1) * Math.cos(vz * 2.1);
      const base = lerpRgb(coldA, coldB, subtle * 0.55);
      const wideFall = Math.exp(-(dist * dist) / 2.2);
      const midFall = Math.exp(-(dist * dist) / 0.95);
      const hotCore = Math.exp(-(dist * dist) / 0.26);
      return lerpRgb(lerpRgb(lerpRgb(base, warmUmber, wideFall * 0.78), warmAmber, midFall * 0.85), warmHot, hotCore * 0.92);
    };
    const up: Vec3 = [0, 1, 0];
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < N; k++) {
        const [x0, x1] = [-OUTER + i * step, -OUTER + (i + 1) * step];
        const [z0, z1] = [-OUTER + k * step, -OUTER + (k + 1) * step];
        const [c00, c10, c11, c01] = [colorAt(x0, z1), colorAt(x1, z1), colorAt(x1, z0), colorAt(x0, z0)];
        const l00: Look = { color: c00, skin: Skin.stone, id: floorId };
        const l10: Look = { color: c10, skin: Skin.stone, id: floorId };
        const l11: Look = { color: c11, skin: Skin.stone, id: floorId };
        const l01: Look = { color: c01, skin: Skin.stone, id: floorId };
        mesh.vertex([x0, 0, z1], up, l00);
        mesh.vertex([x1, 0, z1], up, l10);
        mesh.vertex([x1, 0, z0], up, l11);
        mesh.vertex([x0, 0, z1], up, l00);
        mesh.vertex([x1, 0, z0], up, l11);
        mesh.vertex([x0, 0, z0], up, l01);
      }
    }
  }
  brick([-OUTER - 0.3, OUTER + 0.3], [-0.3, -0.01], [-OUTER - 0.3, OUTER + 0.3], wallDeep, "");

  // 2. Towering outer windowless walls built in vertical bands with progressive depth darkening into bruised indigo
  const T = 0.3;
  const bandYs = [0, ...GALLERY_YS, CEIL_Y] as const;
  const bandColor = (b: number): readonly [number, number, number] => {
    const k = b / (bandYs.length - 2);
    return [mix(WALL_DEEP[0], WALL_BASE[0], 0.22 + 0.78 * k), mix(WALL_DEEP[1], WALL_BASE[1], 0.22 + 0.78 * k), mix(WALL_DEEP[2], WALL_BASE[2], 0.22 + 0.78 * k)];
  };
  for (let b = 0; b < bandYs.length - 1; b++) {
    const [y0, y1] = [bandYs[b]!, bandYs[b + 1]!];
    const wLook: Look = { color: bandColor(b), skin: Skin.plaster, id: mesh.freshId() };
    brick([-OUTER - T, OUTER + T], [y0, y1], [-OUTER - T, -OUTER], wLook, "");
    brick([-OUTER - T, OUTER + T], [y0, y1], [OUTER, OUTER + T], wLook, "");
    brick([-OUTER - T, -OUTER], [y0, y1], [-OUTER, OUTER], wLook, "");
    brick([OUTER, OUTER + T], [y0, y1], [-OUTER, OUTER], wLook, "");
  }
  // Solid closed windowless ceiling high above the top gallery
  brick([-OUTER - T, OUTER + T], [CEIL_Y, CEIL_Y + 0.3], [-OUTER - T, OUTER + T], wallDeep, "");
  for (const x of [-SHAFT, 0, SHAFT]) brick([x - 0.18, x + 0.18], [CEIL_Y - 0.28, CEIL_Y], [-OUTER, OUTER], beamLook, "");
  for (const z of [-SHAFT, 0, SHAFT]) brick([-OUTER, OUTER], [CEIL_Y - 0.28, CEIL_Y], [z - 0.18, z + 0.18], beamLook, "");

  // Corner piers & cellar columns
  const cellarStone: Look = { color: scale(STONE_DARK, 0.72), skin: Skin.stone, id: mesh.freshId() };
  const cellarCol: Look = { color: scale(STONE_PALE, 0.62), skin: Skin.stone, id: mesh.freshId() };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      brick([sx * OUTER - (sx > 0 ? 0.24 : 0), sx * OUTER + (sx > 0 ? 0 : 0.24)], [0, CEIL_Y], [sz * OUTER - (sz > 0 ? 0.24 : 0), sz * OUTER + (sz > 0 ? 0 : 0.24)], cellarStone, "");
      brick([sx * (SHAFT + 0.18) - 0.16, sx * (SHAFT + 0.18) + 0.16], [0, GALLERY_YS[0]], [sz * (SHAFT + 0.18) - 0.16, sz * (SHAFT + 0.18) + 0.16], cellarCol, "");
    }
  }

  // Cellar stone wainscot/dado — cleanly broken ±0.64 m around every ground-floor door jamb (doors at ±1.92)
  for (const [x0, x1] of [[-OUTER, -2.56], [-1.28, 1.28], [2.56, OUTER]] as const) {
    brick([x0, x1], [0, 0.88], [-OUTER, -OUTER + 0.08], cellarStone, "");
  }
  brick([-OUTER, OUTER], [0, 0.88], [OUTER - 0.08, OUTER], cellarStone, "");
  for (const [z0, z1] of [[-OUTER, -2.56], [-1.28, 1.28], [2.56, OUTER]] as const) {
    brick([OUTER - 0.08, OUTER], [0, 0.88], [z0, z1], cellarStone, "");
  }
  brick([-OUTER, -OUTER + 0.08], [0, 0.88], [-OUTER, -2.2], cellarStone, "");
  brick([-OUTER, -OUTER + 0.08], [0, 0.88], [1.1, OUTER], cellarStone, "");

  // 3. Five upper wrap-around galleries with progressive vertical depth darkening & sickly sea-green rim highlights
  const doorModel = lockedDoor();
  const buildBalustradeSpan = (x0: number, z0: number, x1: number, z1: number, floorY: number, shadeK: number): void => {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const len = alongX ? x1 - x0 : z1 - z0;
    const thick = 0.11;
    const curb = 0.13;
    const railTop = floorY + RAIL_H;
    const curbLook: Look = { color: scale(STONE_DARK, shadeK), skin: Skin.stone, id: mesh.freshId() };
    const capLook: Look = { color: scale(RAIL_CAP, 0.65 + 0.35 * shadeK), skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() };
    const rimLook: Look = { color: scale(STONE_TRIM, 0.62 + 0.38 * shadeK), skin: Skin.stone, id: mesh.freshId() };
    const balLook: Look = { color: scale(STONE_PALE, 0.56 + 0.44 * shadeK), skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() };
    if (alongX) {
      brick([x0, x1], [floorY, floorY + curb], [z0 - thick / 2, z0 + thick / 2], curbLook, "");
      brick([x0, x1], [railTop - 0.08, railTop], [z0 - 0.075, z0 + 0.075], capLook, "");
      brick([x0, x1], [railTop - 0.12, railTop - 0.08], [z0 - 0.055, z0 + 0.055], rimLook, "");
    } else {
      brick([x0 - thick / 2, x0 + thick / 2], [floorY, floorY + curb], [z0, z1], curbLook, "");
      brick([x0 - 0.075, x0 + 0.075], [railTop - 0.08, railTop], [z0, z1], capLook, "");
      brick([x0 - 0.055, x0 + 0.055], [railTop - 0.12, railTop - 0.08], [z0, z1], rimLook, "");
    }
    const count = Math.max(2, Math.round(len / 0.24));
    for (let i = 1; i < count; i++) {
      const k = i / count;
      const bx = mix(x0, x1, k);
      const bz = mix(z0, z1, k);
      brick([bx - 0.028, bx + 0.028], [floorY + curb, railTop - 0.11], [bz - 0.028, bz + 0.028], balLook, "");
    }
  };

  GALLERY_YS.forEach((gy, level) => {
    const shadeK = 0.58 + (level / (GALLERY_YS.length - 1)) * 0.42;
    const wCol = bandColor(level + 1);
    const stoneSlab: Look = { color: scale(STONE_WALK, shadeK), skin: Skin.stone, id: mesh.freshId() };
    const stoneTrim: Look = { color: scale(STONE_TRIM, 0.65 + 0.35 * shadeK), skin: Skin.stone, id: mesh.freshId() };
    const stoneDark: Look = { color: scale(STONE_DARK, shadeK), skin: Skin.stone, id: mesh.freshId() };
    const railCap: Look = { color: scale(RAIL_CAP, 0.68 + 0.32 * shadeK), skin: Skin.stone, map: FINE_STROKES, id: mesh.freshId() };

    const slabThick = 0.2;
    brick([-OUTER, OUTER], [gy - slabThick, gy], [-OUTER, -SHAFT], stoneSlab, "");
    brick([-OUTER, OUTER], [gy - slabThick, gy], [SHAFT, OUTER], stoneSlab, "");
    brick([SHAFT, OUTER], [gy - slabThick, gy], [-SHAFT, SHAFT], stoneSlab, "");
    // West walkway with clean stairwell opening (z ∈ [-2.2, 1.05], x ∈ [-OUTER, -3.26])
    brick([-OUTER, -SHAFT], [gy - slabThick, gy], [-SHAFT, -2.2], stoneSlab, "");
    brick([-OUTER, -SHAFT], [gy - slabThick, gy], [1.05, SHAFT], stoneSlab, "");
    brick([-3.28, -SHAFT], [gy - slabThick, gy], [-2.2, 1.05], stoneSlab, "");

    // Sickly sea-green luminous inner fascia lip framing the nested shaft opening
    brick([-SHAFT - 0.11, SHAFT + 0.11], [gy - slabThick - 0.05, gy + 0.02], [-SHAFT - 0.05, -SHAFT + 0.05], stoneTrim, "");
    brick([-SHAFT - 0.11, SHAFT + 0.11], [gy - slabThick - 0.05, gy + 0.02], [SHAFT - 0.05, SHAFT + 0.05], stoneTrim, "");
    brick([-SHAFT - 0.05, -SHAFT + 0.05], [gy - slabThick - 0.05, gy + 0.02], [-SHAFT, SHAFT], stoneTrim, "");
    brick([SHAFT - 0.05, SHAFT + 0.05], [gy - slabThick - 0.05, gy + 0.02], [-SHAFT, SHAFT], stoneTrim, "");

    buildBalustradeSpan(-SHAFT, -SHAFT, SHAFT, -SHAFT, gy, shadeK);
    buildBalustradeSpan(-SHAFT, SHAFT, SHAFT, SHAFT, gy, shadeK);
    buildBalustradeSpan(-SHAFT, -SHAFT, -SHAFT, SHAFT, gy, shadeK);
    buildBalustradeSpan(SHAFT, -SHAFT, SHAFT, SHAFT, gy, shadeK);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const [px, pz] = [sx * SHAFT, sz * SHAFT];
        brick([px - 0.095, px + 0.095], [gy, gy + RAIL_H + 0.06], [pz - 0.095, pz + 0.095], stoneTrim, "");
        mesh.lathe(px, gy + RAIL_H + 0.06, pz, [[0.085, 0], [0.06, 0.04], [0.072, 0.09], [0.05, 0.13], [0, 0.15]], railCap, 10);
      }
    }

    // Pilasters dividing bays cleanly between center window/shutter and flanking locked doors
    for (const u of [-2.64, -0.82, 0.82, 2.64]) {
      brick([u - 0.09, u + 0.09], [gy, gy + 2.34], [-OUTER, -OUTER + 0.09], stoneDark, "");
      brick([u - 0.09, u + 0.09], [gy, gy + 2.34], [OUTER - 0.09, OUTER], stoneDark, "");
      brick([OUTER - 0.09, OUTER], [gy, gy + 2.34], [u - 0.09, u + 0.09], stoneDark, "");
      brick([-OUTER, -OUTER + 0.09], [gy, gy + 2.34], [u - 0.09, u + 0.09], stoneDark, "");
    }

    // North wall: 2 locked doors; TOP gallery has hero bricked-up window behind Banisher; storeys 1–3 have hero breathing shutters!
    stamp(mesh, doorModel, { x: -1.92, y: gy, z: -OUTER + 0.08, heading: 0 });
    stamp(mesh, doorModel, { x: 1.92, y: gy, z: -OUTER + 0.08, heading: 0 });
    if (level >= 1 && level <= 3) {
      shutterAlcoveFrame(mesh, 0, gy + 0.36, -OUTER + 0.02, 0, 1);
    } else {
      brickedAlcove(mesh, 0, gy + 0.62, -OUTER + 0.02, 0, 1, 100 + level * 17, shadeK);
    }
    const northLampX = level === GALLERY_YS.length - 1 ? 3.04 : 1.08;
    emberSconce(mesh, -northLampX, gy + 1.56, -OUTER + 0.02, 0, 1, wCol);
    emberSconce(mesh, northLampX, gy + 1.56, -OUTER + 0.02, 0, 1, wCol);

    // South wall: 2 locked doors + breathing shutters on storeys 0..2 + bricked alcoves on storeys 3..4
    stamp(mesh, doorModel, { x: -1.92, y: gy, z: OUTER - 0.08, heading: PI });
    stamp(mesh, doorModel, { x: 1.92, y: gy, z: OUTER - 0.08, heading: PI });
    if (level <= 2) {
      shutterAlcoveFrame(mesh, 0, gy + 0.36, OUTER - 0.02, 0, -1);
    } else {
      brickedAlcove(mesh, 0, gy + 0.62, OUTER - 0.02, 0, -1, 200 + level * 23, shadeK);
    }
    emberSconce(mesh, -1.08, gy + 1.56, OUTER - 0.02, 0, -1, wCol);
    emberSconce(mesh, 1.08, gy + 1.56, OUTER - 0.02, 0, -1, wCol);

    // East wall: 2 locked doors + breathing shutters on storeys 0..3 + hero bricked alcove on Top Gallery (visible in s0!)
    stamp(mesh, doorModel, { x: OUTER - 0.08, y: gy, z: -1.92, heading: -PI / 2 });
    stamp(mesh, doorModel, { x: OUTER - 0.08, y: gy, z: 1.92, heading: -PI / 2 });
    if (level <= 3) {
      shutterAlcoveFrame(mesh, OUTER - 0.02, gy + 0.36, 0, -1, 0);
    } else {
      brickedAlcove(mesh, OUTER - 0.02, gy + 0.62, 0, -1, 0, 300 + level * 29, shadeK);
    }
    emberSconce(mesh, OUTER - 0.02, gy + 1.56, -1.08, -1, 0, wCol);
    emberSconce(mesh, OUTER - 0.02, gy + 1.56, 1.08, -1, 0, wCol);

    // West wall: locked doors at North/South ends + breathing shutters on storeys 1, 2 + bricked windows on storeys 0, 3, 4
    stamp(mesh, doorModel, { x: -OUTER + 0.08, y: gy, z: -3.05, heading: PI / 2 });
    stamp(mesh, doorModel, { x: -OUTER + 0.08, y: gy, z: 2.25, heading: PI / 2 });
    if (level === 1 || level === 2) {
      shutterAlcoveFrame(mesh, -OUTER + 0.02, gy + 0.36, 0, 1, 0);
    } else {
      brickedAlcove(mesh, -OUTER + 0.02, gy + 0.62, 0, 1, 0, 400 + level * 31, shadeK);
    }
    emberSconce(mesh, -OUTER + 0.02, gy + 1.56, -1.38, 1, 0, wCol);
    emberSconce(mesh, -OUTER + 0.02, gy + 1.56, 1.28, 1, 0, wCol);
  });

  // 4. Architectural descending West stone staircase: continuous sloped stringer carriage + smooth inclined soffit,
  // 4 cm overhanging pale-stone tread nosings, and ONE single straight sloped iron handrail on seated vertical balusters!
  const stairLevels = [0, ...GALLERY_YS] as const;
  const ironRailLook: Look = { color: IRON_BLACK, map: FINE_STROKES, id: mesh.freshId() };
  for (let f = 0; f < stairLevels.length - 1; f++) {
    const shadeK = 0.52 + (f / (stairLevels.length - 1)) * 0.48;
    const stepLook: Look = { color: scale(STONE_WALK, shadeK), skin: Skin.stone, id: mesh.freshId() };
    const noseLook: Look = { color: scale(STONE_TRIM, 0.68 + 0.32 * shadeK), skin: Skin.stone, id: mesh.freshId() };
    const stringerLook: Look = { color: scale(STONE_DARK, 0.72 + 0.28 * shadeK), skin: Skin.stone, id: mesh.freshId() };
    const [yBot, yTop] = [stairLevels[f]!, stairLevels[f + 1]!];
    const [zStart, zEnd] = [-2.2, 1.05];
    const [xWall, xInner, xStrOut] = [-OUTER + 0.02, -3.36, -3.24];
    const steps = 12;

    // Continuous solid sloped architectural stair soffit & inner stringer beam (ZERO stacked floating boxes!)
    const soffitDrop = 0.26;
    const topFront: Vec3 = [xInner, yTop - 0.04, zStart];
    const botFront: Vec3 = [xInner, yBot - 0.02, zEnd];
    const topBack: Vec3 = [xWall, yTop - 0.04, zStart];
    const botBack: Vec3 = [xWall, yBot - 0.02, zEnd];
    const topSofIn: Vec3 = [xInner, yTop - soffitDrop, zStart];
    const botSofIn: Vec3 = [xInner, yBot - soffitDrop + 0.04, zEnd];
    const topSofOut: Vec3 = [xWall, yTop - soffitDrop, zStart];
    const botSofOut: Vec3 = [xWall, yBot - soffitDrop + 0.04, zEnd];
    // Smooth inclined underside soffit
    mesh.quad(topSofOut, topSofIn, botSofIn, botSofOut, stringerLook);
    // Continuous sloped stone stringer beam along the open inner edge (x ∈ [xInner, xStrOut])
    const sTopHi = yTop + 0.08;
    const sBotHi = yBot + 0.08;
    const sTopLo = yTop - soffitDrop;
    const sBotLo = yBot - soffitDrop + 0.04;
    // Outer exposed cheek facing the shaft (+x)
    mesh.quad([xStrOut, sTopLo, zStart], [xStrOut, sTopHi, zStart], [xStrOut, sBotHi, zEnd], [xStrOut, sBotLo, zEnd], stringerLook, [1, 0, 0]);
    // Inner cheek facing the treads (-x)
    mesh.quad([xInner, sTopHi, zStart], [xInner, sTopLo, zStart], [xInner, sBotLo, zEnd], [xInner, sBotHi, zEnd], stringerLook, [-1, 0, 0]);
    // Sloped stringer top cap (CCW from +Y so 100% upward/front-facing where balusters anchor!)
    mesh.quad([xInner, sTopHi, zStart], [xInner, sBotHi, zEnd], [xStrOut, sBotHi, zEnd], [xStrOut, sTopHi, zStart], noseLook);
    // Sloped stringer bottom face
    mesh.quad([xStrOut, sTopLo, zStart], [xInner, sTopLo, zStart], [xInner, sBotLo, zEnd], [xStrOut, sBotLo, zEnd], stringerLook);
    // Vertical end caps closing stringer cleanly into top & bottom slabs
    mesh.quad([xInner, sTopLo, zStart], [xStrOut, sTopLo, zStart], [xStrOut, sTopHi, zStart], [xInner, sTopHi, zStart], stringerLook, [0, 0, -1]);
    mesh.quad([xStrOut, sBotLo, zEnd], [xInner, sBotLo, zEnd], [xInner, sBotHi, zEnd], [xStrOut, sBotHi, zEnd], stringerLook, [0, 0, 1]);
    // Close solid triangular stair carriage back/front seams cleanly
    mesh.quad(topFront, topBack, topSofOut, topSofIn, stringerLook, [0, 0, -1]);
    mesh.quad(botBack, botFront, botSofIn, botSofOut, stringerLook, [0, 0, 1]);

    // 12 carved stone treads seated on top of the continuous carriage with crisp 4 cm overhanging pale-stone nosings!
    for (let s = 0; s < steps; s++) {
      const k0 = s / steps;
      const k1 = (s + 1) / steps;
      const stepY = mix(yTop, yBot, k1);
      const stepZ0 = mix(zStart, zEnd, k0);
      const stepZ1 = mix(zStart, zEnd, k1);
      brick([xWall, xInner], [stepY - 0.24, stepY - 0.04], [stepZ0, stepZ1], stepLook, "");
      // 4 cm thick overhanging pale-stone tread nosing (+4 cm lip over riser)
      brick([xWall, xInner], [stepY - 0.04, stepY], [stepZ0 - 0.01, stepZ1 + 0.04], noseLook, "");
    }

    // Grounded top & bottom iron newel posts + ONE clean straight sloped iron handrail (ZERO horizontal stubs or V-brackets!)
    const railX = (xInner + xStrOut) / 2;
    mesh.bar([railX, yTop - 0.04, zStart], [railX, yTop + 0.9, zStart], 0.03, ironRailLook, 6);
    mesh.bar([railX, yBot - 0.04, zEnd], [railX, yBot + 0.9, zEnd], 0.03, ironRailLook, 6);
    mesh.bar([railX, yTop + 0.88, zStart], [railX, yBot + 0.88, zEnd], 0.024, ironRailLook, 6);
    // Evenly spaced vertical balusters (1 per tread) seated firmly inside the sloped stone stringer cap up to the sloped rail!
    for (let s = 1; s < steps; s++) {
      const k = s / steps;
      const sy = mix(yTop, yBot, k);
      const sz = mix(zStart, zEnd, k);
      mesh.bar([railX, sy + 0.02, sz], [railX, sy + 0.88, sz], 0.014, ironRailLook, 5);
    }
  }

  // Cellar doors (proud at ±(OUTER - 0.09), 100% clear of broken dado), bricked alcoves, & ember sconces
  const cellarWallCol = bandColor(0);
  stamp(mesh, doorModel, { x: -1.92, y: 0, z: -OUTER + 0.09, heading: 0 });
  stamp(mesh, doorModel, { x: 1.92, y: 0, z: -OUTER + 0.09, heading: 0 });
  stamp(mesh, doorModel, { x: OUTER - 0.09, y: 0, z: -1.92, heading: -PI / 2 });
  stamp(mesh, doorModel, { x: OUTER - 0.09, y: 0, z: 1.92, heading: -PI / 2 });
  brickedAlcove(mesh, 0, 0.88, -OUTER + 0.02, 0, 1, 501, 0.65);
  brickedAlcove(mesh, OUTER - 0.02, 0.88, 0, -1, 0, 502, 0.65);
  brickedAlcove(mesh, -OUTER + 0.02, 0.88, 0, 1, 0, 503, 0.65);
  emberSconce(mesh, -1.08, 1.82, -OUTER + 0.02, 0, 1, cellarWallCol);
  emberSconce(mesh, 1.08, 1.82, -OUTER + 0.02, 0, 1, cellarWallCol);
  emberSconce(mesh, OUTER - 0.02, 1.82, -1.08, -1, 0, cellarWallCol);
  emberSconce(mesh, OUTER - 0.02, 1.82, 1.08, -1, 0, cellarWallCol);

  // 5. Hero bed & tucked amber watch-lamp standing at the very bottom of the shaft
  stamp(mesh, shutteredBed(), BED_AT);
  stamp(mesh, watchLamp(), { x: WATCH_LAMP_AT[0], y: WATCH_LAMP_AT[1], z: WATCH_LAMP_AT[2], heading: 0.35 });

  // 6. Atmospheric nocturnal lighting field (tight low-power under-bed watch-lamp so sheet top & brass finials NEVER blow out!)
  return {
    mesh,
    river: false,
    lamps: [
      // Tight localized amber watch-lamp under bed frame: lights the floor directly under the bed while mattress top stays cool indigo-cream!
      light(WATCH_LAMP_AT[0], 0.15, WATCH_LAMP_AT[2], "#ffae36", 0.44, 1.85),
      // Very subtle bruised-indigo corner bounce so iron bedstead silhouettes cleanly against dark nocturnal walls
      light(-2.3, 1.1, -2.2, "#3c3768", 0.36, 2.2),
      light(2.3, 1.1, -2.2, "#3c3768", 0.36, 2.2),
      light(-2.3, 1.1, 2.2, "#3c3768", 0.36, 2.2),
      light(2.3, 1.1, 2.2, "#3c3768", 0.36, 2.2),
      // Top gallery warm ember sconce pools (illuminates plaster halos, adjacent jambs, and Banisher's rim)
      light(-3.04, TOP_Y + 1.65, -OUTER + 0.42, "#ff9836", 0.95, 2.1),
      light(0.0, TOP_Y + 1.65, -OUTER + 0.48, "#ff9f40", 0.65, 1.95),
      light(3.04, TOP_Y + 1.65, -OUTER + 0.42, "#ff9836", 0.95, 2.1),
      // Mid-shaft moody ember-orange sconce light along perimeter galleries
      light(OUTER - 0.42, 8.6, -1.1, "#ff8b2c", 0.85, 2.0),
      light(OUTER - 0.42, 8.6, 1.1, "#ff8b2c", 0.85, 2.0),
      light(-OUTER + 0.42, 8.6, -1.1, "#ff8b2c", 0.85, 2.0),
      light(-OUTER + 0.42, 8.6, 1.1, "#ff8b2c", 0.85, 2.0),
      light(-1.1, 8.6, OUTER - 0.42, "#ff8b2c", 0.85, 2.0),
      light(1.1, 8.6, OUTER - 0.42, "#ff8b2c", 0.85, 2.0),
    ],
    walls: [
      solid([-OUTER - T, OUTER + T], [-OUTER - T, -OUTER], CEIL_Y),
      solid([-OUTER - T, OUTER + T], [OUTER, OUTER + T], CEIL_Y),
      solid([-OUTER - T, -OUTER], [-OUTER, OUTER], CEIL_Y),
      solid([OUTER, OUTER + T], [-OUTER, OUTER], CEIL_Y),
    ],
  };
}

// ---------- Breathing shutters, swirling downward dust motes, & Banisher pose helpers ----------

/** Smooth breathing cycle for shutters + delicate sea-green dust motes spiraling downward in sync with each inhale! */
function breathingHouse(t: number, amplitude: number, showDust = false) {
  const settle = 1 - ramp(AT_REST - 6, AT_REST - 1, t);
  const baseOpen = amplitude > 0.4 ? 0.04 : 0.08;
  const shutters = SHUTTER_MOUNTS.map(({ id, side, at, baseTurn, phase }) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.45 + phase);
    const swing = -(baseOpen + amplitude * pulse * settle) * side;
    return { model: id, at, turn: baseTurn + swing };
  });
  if (!showDust) return shutters;
  // Delicate motes & gossamer wisps spiral DOWNWARD toward the bed in sync with the shutter inhale, staying strictly below camera height!
  const spin = Math.min(t, AT_REST - 2) * 0.24;
  const inhale = (0.5 + 0.5 * Math.sin(t * 1.45)) * settle;
  const driftDown = 0.48 * ramp(0, 12.6, t);
  const dust = [
    { model: "dustHigh", at: [0, 5.15 - driftDown - 0.24 * inhale, 0] as V3, turn: spin },
    { model: "dustMid", at: [0, 3.6 - driftDown * 0.9 - 0.28 * inhale, 0] as V3, turn: spin * 1.25 + 1.1 },
    { model: "dustLow", at: [0, 2.05 - driftDown * 0.7 - 0.22 * inhale, 0] as V3, turn: spin * 1.5 + 2.3 },
  ];
  return [...shutters, ...dust];
}

/** Banisher's hands pulled naturally inward and planted solidly over the top banister lip (zero hover!). */
const handOnRail = (side: 1 | -1): HandPlace =>
  hand(BANISHER_AT, side, [BANISHER_AT.x + side * 0.19, TOP_Y + RAIL_H + 0.002, -SHAFT + 0.02], [-0.08, -0.45, 0.89], [-0.05, -0.89, -0.45]);

/** Banisher standing motionless at the top gallery rail, hands resting over the banister, looking down into the shaft. */
const banisherAtTop = (t: number, watch: V3 = [0, 0.5, 0], bow = 0.16) => ({
  banisher: act("banisher", t, {
    at: BANISHER_AT,
    heading: 0,
    rest: "act",
    bow,
    hands: { [-1]: handOnRail(-1), 1: handOnRail(1) },
    watch,
  }),
});

/** Smooth delayed S-curve camera glide (holds establishing breath, then glides smoothly at <0.05 m/frame). */
const delayedGlide = (from: ReturnType<typeof shot>, to: ReturnType<typeof shot>, startAt: number, endAt: number, t: number) => {
  const k = ramp(startAt, endAt, t);
  return { eye: between(from.eye, to.eye, k), at: between(from.at, to.at, k), fov: mix(from.fov, to.fov, k) };
};

// ---------- 4 Shots (one per line of SHUTTERED.questions id="dream") ----------

const SHOTS: readonly Shot[] = [
  // 0. "It has no windows. I bricked them up myself. Every dream I take from somebody gets a room there, and I lock the door."
  // High shaft establishing shot: Banisher at the top gallery rail overlooking nested sea-green galleries descending into
  // deep bruised indigo, locked wooden doors, deeply recessed slate-violet bricked windows, and warm-halo ember sconces.
  (t, tall) => ({
    ...DREAMT,
    camera: glide(
      shot(tall ? [-2.3, TOP_Y + 2.0, 2.55] : [-2.75, TOP_Y + 2.08, 2.45], [0.2, TOP_Y + 0.22, -2.5], tall ? 46 : 48),
      shot(tall ? [-1.98, TOP_Y + 1.88, 2.2] : [-2.38, TOP_Y + 1.94, 2.1], [0.16, TOP_Y + 0.06, -2.55], tall ? 45 : 46),
      11,
      t,
    ),
    cast: banisherAtTop(t, [0.25, TOP_Y - 7.5, 0.3], 0.15),
    things: breathingHouse(t, 0.1, false),
  }),

  // 1. "It breathes. Some nights I hear its shutters from across a street. And at the very bottom there's a bed, nailed shut."
  // Iconic dream_shuttered.jpg high-shaft composition: Banisher's blue coat, sleeves, and hands gripping the pale sea-green top
  // banister along the top center edge; full uncropped breathing shutter pair dead-center in the upper third swinging ≥45°
  // open↔shut over a vivid #ff9430 amber slit; delicate drifting motes spiraling downward; bed & amber glow cleanly above y=-0.52;
  // then smoothly glides deep down the shaft to reveal the nailed-shut bed up close.
  (t, tall) => ({
    ...DREAMT,
    camera: delayedGlide(
      shot([0.0, 17.05, 2.75], [0.0, 6.05, -3.05], tall ? 60 : 76),
      shot(tall ? [0.38, 8.25, 1.95] : [0.42, 7.65, 1.85], [0.0, 0.45, -0.08], 48),
      3.0,
      12.6,
      t,
    ),
    cast: banisherAtTop(t, [0, 0.4, 0], 0.18),
    things: breathingHouse(t, 0.78, true),
  }),

  // 2. "Who's in the bed?"
  // Quiet cellar push-in framing ALL 4 iron posts + non-emissive antique brass finials, cool night-cream strapped mattress,
  // smooth leaning pillows, and the warm amber watch-lamp & localized under-bed floor glow cleanly above y = -0.52.
  (t, tall) => ({
    ...DREAMT,
    camera: glide(
      shot(tall ? [1.14, 1.56, 3.98] : [1.48, 1.5, 3.98], [tall ? -0.08 : 0.0, tall ? 0.72 : 0.86, 0.0], tall ? 61 : 52),
      shot(tall ? [1.04, 1.52, 3.86] : [1.32, 1.44, 3.8], [tall ? -0.06 : 0.02, tall ? 0.7 : 0.84, 0.02], tall ? 60 : 50),
      10,
      t,
    ),
    cast: banisherAtTop(t, [0, 0.4, 0], 0.18),
    things: breathingHouse(t, 0.12, false),
  }),

  // 3. "I've never gone down to look. I send people to face things, Sitt Esmat. I'm very good at sending people."
  // High gallery shot beside the motionless Banisher: full torso & shoulders framed inside 390x844 tall AND 16:9 wide,
  // warm-pool sconce clear of his fedora/collar, hands seated firmly over the rail lip, gazing deep down past the stone stairs.
  (t, tall) => ({
    ...DREAMT,
    camera: glide(
      shot(tall ? [2.2, TOP_Y + 1.82, -0.95] : [2.24, TOP_Y + 1.68, -1.78], [tall ? -0.14 : -0.42, TOP_Y + 0.94, tall ? -3.28 : -3.18], tall ? 48 : 46),
      shot(tall ? [1.98, TOP_Y + 1.76, -1.14] : [1.96, TOP_Y + 1.62, -1.96], [tall ? -0.18 : -0.46, TOP_Y + 0.9, tall ? -3.3 : -3.2], tall ? 46 : 44),
      10,
      t,
    ),
    cast: banisherAtTop(t, [0, -1.5, -0.4], 0.18),
    things: breathingHouse(t, 0.14, false),
  }),
];

export const dream: DreamCutscene = {
  shots: SHOTS,
  room,
  things: {
    ...Object.fromEntries(SHUTTER_MOUNTS.map(({ id, side }) => [id, () => shutterLeaf(side)])),
    dustHigh: () => dustVortex(2.1, 1.4, 0.13, 701),
    dustMid: () => dustVortex(1.65, 1.35, 0.19, 702),
    dustLow: () => dustVortex(1.22, 1.2, 0.25, 703),
  },
  models: [{ name: "shuttered-bed", build: shutteredBed }],
};
