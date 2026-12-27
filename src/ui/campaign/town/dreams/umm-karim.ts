import { dish } from "../buildings";
import { act, between, glide, mix, ramp, shot, type V3 } from "../ending";
import { C } from "../kit";
import {
  blend, cross, FINE_STROKES, hex, LONG_STROKES, type Look, norm, PaintMesh, random, sagging, scale, Skin, type Vec3,
} from "../mesh";
import type { HandPlace, Place } from "../pose";
import type { Elsewhere } from "../view";
import { bricks, type DreamCutscene, DREAMT, hand, light, moved, type Range, type Shot, solid, type Thing, workshop } from "./shared";

/**
 * Umm Karim's dream (`rooftops`, 4 shots):
 * 0. Taking in unfamiliar washing on a loose Cairo roof adrift among boat-like roofs under a red moon.
 * 1. Lit louvered shutters banging open and shut; every time she turns to look, they snap still.
 * 2. Eerie wide drift across the empty roof, bare washing line, shut windows, and the tank's looming shadow.
 * 3. Low-angle upward three-quarter reveal of the hulking rusty water tank leaning over her, brimming full to the lid.
 */

const { PI, sin, cos, atan2 } = Math;
const UMM_SCALE = 0.9;

// ---------- Helpers ----------

/** Closed lathe with explicit FINE_STROKES so `mesh.rounds` stays length 1. */
function fineLathe(
  mesh: PaintMesh,
  cx: number,
  y: number,
  cz: number,
  profile: readonly (readonly [number, number])[],
  look: Look,
  segments = 24,
): void {
  mesh.lathe(cx, y, cz, profile, { map: FINE_STROKES, ...look }, segments);
}

/** Sweeps a watertight 4-sided steel strut through a sequence of [up, x0, x1, z0, z1] cm boxes. */
function sweptLeg(
  mesh: PaintMesh,
  rows: readonly (readonly [number, number, number, number, number])[],
  look: Look,
): void {
  const named: Look = { map: FINE_STROKES, ...look, id: look.id ?? mesh.freshId() };
  const corner = (r: readonly [number, number, number, number, number]): [Vec3, Vec3, Vec3, Vec3] => {
    const [u, x0, x1, z0, z1] = r;
    const y = u / 100;
    return [
      [x0 / 100, y, z1 / 100],
      [x1 / 100, y, z1 / 100],
      [x1 / 100, y, z0 / 100],
      [x0 / 100, y, z0 / 100],
    ];
  };
  for (let i = 0; i < rows.length - 1; i++) {
    const a = corner(rows[i]!);
    const b = corner(rows[i + 1]!);
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      mesh.quad(a[k]!, a[n]!, b[n]!, b[k]!, named);
    }
  }
  const bot = corner(rows[0]!);
  const top = corner(rows[rows.length - 1]!);
  mesh.quad(bot[3], bot[2], bot[1], bot[0], named, [0, -1, 0]);
  mesh.quad(top[0], top[1], top[2], top[3], named, [0, 1, 0]);
}

// ---------- Hero Prop 1: Rooftop Water Tank (207.5 x 440 x 207.5 cm) ----------

/**
 * Weathered riveted steel Cairo rooftop water tank on a 4-leg X-braced iron trestle with a single
 * +side standpipe and conical roof. Built in cm directly from `docs/campaign/reference/views/rooftop-tank/parts.json`.
 */
export function rooftopTank(): PaintMesh {
  const mesh = new PaintMesh();
  const { box } = workshop(mesh);

  const footIron: Look = { color: hex("#2d221d"), id: mesh.freshId() };
  const trestleIron: Look = { color: hex("#3b2c25"), id: mesh.freshId() };
  const trestleWeb: Look = { color: hex("#49352b"), id: mesh.freshId() };
  const girderIron: Look = { color: hex("#382821"), id: mesh.freshId() };
  const pipeIron: Look = { color: hex("#3d3330"), id: mesh.freshId() };
  const bellyRust: Look = { color: hex("#5e3628"), id: mesh.freshId() };
  const bandRust: Look = { color: hex("#553023"), id: mesh.freshId() };
  const seamRust: Look = { color: hex("#5b3325"), id: mesh.freshId() };
  const rivetTone: Look = { color: hex("#3d231a"), id: mesh.freshId() };
  const roofRust: Look = { color: hex("#663a2a"), id: mesh.freshId() };
  const roofRib: Look = { color: hex("#522e21"), id: mesh.freshId() };
  const knobRust: Look = { color: hex("#5a3224"), id: mesh.freshId() };

  // 1. Four corner foot plates (up 0..4.5, side/front ±[70, 101]) + anchor bolts.
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const rx: Range = sx > 0 ? [70, 101] : [-101, -70];
      const rz: Range = sz > 0 ? [70, 101] : [-101, -70];
      box(rx, [0, 4.5], rz, footIron);
      for (const bx of [74, 96]) {
        for (const bz of [74, 96]) {
          box(sx > 0 ? [bx - 1.2, bx + 1.2] : [-bx - 1.2, -bx + 1.2], [4.5, 6.2], sz > 0 ? [bz - 1.2, bz + 1.2] : [-bz - 1.2, -bz + 1.2], rivetTone);
        }
      }
    }
  }

  // 2. Four corner slanted steel trestle legs (up 4.5..205) matching parts.json rows.
  const legRows: readonly (readonly [number, number, number])[] = [
    [4.5, 81.8, 92.2],
    [50, 78.1, 87.6],
    [120, 71.5, 81.8],
    [180, 66.4, 76.6],
    [205, 64.0, 74.0],
  ];
  const legRange = (s: 1 | -1, inner: number, outer: number): Range => (s > 0 ? [inner, outer] : [-outer, -inner]);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const swept = legRows.map(([u, inn, out]) => {
        const [x0, x1] = legRange(sx, inn, out);
        const [z0, z1] = legRange(sz, inn, out);
        return [u, x0, x1, z0, z1] as const;
      });
      sweptLeg(mesh, swept, trestleIron);

      const flange = legRows.map(([u, inn, out]) => {
        const mid = (inn + out) / 2;
        const [x0, x1] = legRange(sx, mid - 1.6, mid + 1.6);
        const [z0, z1] = legRange(sz, inn - 0.8, out + 0.8);
        return [u, x0, x1, z0, z1] as const;
      });
      sweptLeg(mesh, flange, trestleWeb);

      box(legRange(sx, 74.4, 83.2), [4.5, 19.5], legRange(sz, 83.5, 90.0), trestleIron);
      box(legRange(sx, 83.5, 90.0), [4.5, 19.5], legRange(sz, 74.4, 83.2), trestleIron);
      box(legRange(sx, 90.5, 93.5), [4.5, 11.5], legRange(sz, 84.0, 91.5), trestleIron);
      box(legRange(sx, 84.0, 91.5), [4.5, 11.5], legRange(sz, 90.5, 93.5), trestleIron);

      box(legRange(sx, 67.5, 75.0), [109, 117.5], legRange(sz, 74.5, 80.5), trestleIron);
      box(legRange(sx, 74.5, 80.5), [109, 117.5], legRange(sz, 67.5, 75.0), trestleIron);

      box(legRange(sx, 59.0, 67.0), [191, 205], legRange(sz, 66.5, 72.5), trestleIron);
      box(legRange(sx, 66.5, 72.5), [191, 205], legRange(sz, 59.0, 67.0), trestleIron);
    }
  }

  // 3. Horizontal tie bars (up 110.7..115.9) and X-braces (up 15.5..200.5, bar thick 4.2 cm) on all 4 faces.
  for (const s of [-1, 1] as const) {
    const faceMid = 77.2;
    const faceR: Range = s > 0 ? [faceMid - 2.1, faceMid + 2.1] : [-faceMid - 2.1, -faceMid + 2.1];
    box([-73.0, 73.0], [110.7, 115.9], faceR, trestleIron);
    box(faceR, [110.7, 115.9], [-73.0, 73.0], trestleIron);

    const [bSpan, tSpan] = [0.785, 0.655];
    const [bOut, tOut] = [0.858 * s, 0.692 * s];
    const [yBot, yTop] = [0.155, 2.005];
    const barR = 0.021;
    mesh.bar([-bSpan, yBot, bOut], [tSpan, yTop, tOut], barR, trestleIron, 6);
    mesh.bar([bSpan, yBot, bOut], [-tSpan, yTop, tOut], barR, trestleIron, 6);
    mesh.bar([bOut, yBot, -bSpan], [tOut, yTop, tSpan], barR, trestleIron, 6);
    mesh.bar([bOut, yBot, bSpan], [tOut, yTop, -tSpan], barR, trestleIron, 6);

    box([-4.2, 4.2], [110.2, 116.4], s > 0 ? [faceMid - 2.8, faceMid + 2.8] : [-faceMid - 2.8, -faceMid + 2.8], rivetTone);
    box(s > 0 ? [faceMid - 2.8, faceMid + 2.8] : [-faceMid - 2.8, -faceMid + 2.8], [110.2, 116.4], [-4.2, 4.2], rivetTone);
  }

  // 4. Support girder frame (up 205..225, flanged steel I-beam perimeter to ±78 cm + cross-beams + cradle saddles).
  for (const [u0, u1, ext] of [[205, 208.4, 78.0], [208.4, 221.8, 75.2], [221.8, 225.2, 78.0]] as const) {
    for (const s of [-1, 1] as const) {
      const strip: Range = s > 0 ? [ext - 10, ext] : [-ext, -ext + 10];
      box([-ext, ext], [u0, u1], strip, u0 === 208.4 ? trestleWeb : girderIron);
      box(strip, [u0, u1], [-ext, ext], u0 === 208.4 ? trestleWeb : girderIron);
    }
  }
  box([-72, 72], [210, 223], [-5, 5], girderIron);
  box([-5, 5], [210, 223], [-72, 72], girderIron);

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const saddle = [
        [225, ...legRange(sx, 48, 59), ...legRange(sz, 48, 59)] as const,
        [239.5, ...legRange(sx, 53, 62), ...legRange(sz, 53, 62)] as const,
      ];
      sweptLeg(mesh, saddle, girderIron);
    }
  }

  // 5. Hemispherical-dish belly & lower frustum skirt (up 193.6..237) matching parts.json rows.
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0, 1.936],
      [0.18, 1.954],
      [0.38, 2.00],
      [0.52, 2.05],
      [0.62, 2.10],
      [0.70, 2.17],
      [0.78, 2.25],
      [0.86, 2.31],
      [0.925, 2.362],
      [0.913, 2.40],
    ],
    bellyRust,
    32,
  );

  // 6. Tank cylindrical drum (up 240..396, radius 91.3 cm) with streaky multi-tier weathered rust patina matching front.jpg.
  const drumStave = (y0: number, y1: number, baseHex: string, seedOffset: number, segs = 32): void => {
    const base = hex(baseHex);
    const darkRust = hex("#4c281c");
    const warmOchre = hex("#8a5236");
    const r = 0.913;
    const tiers: readonly [number, number, number][] = [
      [y0, mix(y0, y1, 0.34), 0.92],
      [mix(y0, y1, 0.34), mix(y0, y1, 0.72), 1.02],
      [mix(y0, y1, 0.72), y1, 0.88],
    ];
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const [ty0, ty1, tierScale] = tiers[tIdx]!;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * PI * 2;
        const a1 = ((i + 1) / segs) * PI * 2;
        const streak = sin(i * 1.9 + seedOffset * 2.3 + tIdx * 0.7);
        const blotch = cos(i * 0.85 - tIdx * 1.4 + seedOffset);
        let col = scale(base, tierScale * (0.94 + 0.10 * blotch));
        if (streak > 0.45) col = blend(col, darkRust, 0.32 * (streak - 0.35));
        else if (streak < -0.5) col = blend(col, warmOchre, 0.24 * (-streak - 0.4));
        const look: Look = { color: col, map: FINE_STROKES, id: 60 + ((i + tIdx * 5 + seedOffset) % 14) };
        const [c0, s0, c1, s1] = [cos(a0), sin(a0), cos(a1), sin(a1)];
        const [p0, p1, q1, q0]: [Vec3, Vec3, Vec3, Vec3] = [
          [c0 * r, ty0, s0 * r],
          [c1 * r, ty0, s1 * r],
          [c1 * r, ty1, s1 * r],
          [c0 * r, ty1, s0 * r],
        ];
        const [n0, n1]: [Vec3, Vec3] = [[c0, 0, s0], [c1, 0, s1]];
        mesh.tri(p0, q1, p1, n0, n1, n1, look);
        mesh.tri(p0, q0, q1, n0, n0, n1, look);
      }
    }
  };
  drumStave(2.40, 3.18, "#6e3f2d", 1, 32);
  drumStave(3.26, 3.96, "#764531", 7, 32);

  // Lower base flange rim + riveted band (up 236.2..246.5, bottom lip r 95.2 cm, band r 93.5 cm).
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0.89, 2.362],
      [0.952, 2.362],
      [0.952, 2.392],
      [0.935, 2.394],
      [0.935, 2.464],
      [0.913, 2.470],
    ],
    bandRust,
    32,
  );

  // Middle riveted circumferential seam band (up 318..326, r 93.5 cm with crisp rolled rims).
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0.913, 3.176],
      [0.942, 3.180],
      [0.942, 3.194],
      [0.935, 3.196],
      [0.935, 3.246],
      [0.942, 3.248],
      [0.942, 3.260],
      [0.913, 3.264],
    ],
    bandRust,
    32,
  );

  // Vertical riveted plate seam strips (staggered between lower and upper courses, matching front.jpg).
  const addVerticalSeam = (angle: number, y0: number, y1: number): void => {
    const [ca, sa] = [cos(angle), sin(angle)];
    const r = 0.919;
    mesh.turnedBox(ca * r, y0, sa * r, 0.016, y1 - y0, 0.064, -angle, seamRust);
    for (let y = y0 + 0.045; y < y1 - 0.03; y += 0.068) {
      mesh.turnedBox(ca * 0.929, y, sa * 0.929, 0.012, 0.016, 0.016, -angle, rivetTone);
    }
  };
  for (let i = 0; i < 4; i++) {
    addVerticalSeam((i * PI) / 2, 2.47, 3.18);
    addVerticalSeam((i * PI) / 2 + PI / 4, 3.26, 3.95);
  }

  // Double-row circumferential rivet studs along both horizontal lap bands.
  for (const bandY of [2.426, 2.456, 3.204, 3.236]) {
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * PI * 2 + (bandY > 3.22 || bandY < 2.44 ? PI / 36 : 0);
      mesh.turnedBox(cos(a) * 0.939, bandY - 0.008, sin(a) * 0.939, 0.012, 0.016, 0.016, -a, rivetTone);
    }
  }

  // 7. Conical riveted steel roof (up 395..427, eaves radius 103.75 cm -> exact 207.5 cm diameter).
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0.913, 3.950],
      [1.0375, 3.950],
      [1.0375, 3.972],
      [0.935, 3.998],
      [0.575, 4.100],
      [0.245, 4.200],
      [0.125, 4.242],
      [0.062, 4.272],
      [0, 4.272],
    ],
    roofRust,
    32,
  );

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + PI / 8;
    const [ca, sa] = [cos(a), sin(a)];
    mesh.bar([ca * 0.065, 4.270, sa * 0.065], [ca * 1.022, 3.972, sa * 1.022], 0.010, roofRib, 4);
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * PI * 2;
    mesh.turnedBox(cos(a) * 0.995, 3.972, sin(a) * 0.995, 0.015, 0.014, 0.015, -a, rivetTone);
  }

  // 8. Top vent knob (up 427..440, cap radius 8.4 cm) welded cleanly into the roof apex collar.
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0.082, 4.264],
      [0.062, 4.276],
      [0.062, 4.356],
      [0.084, 4.362],
      [0.084, 4.384],
      [0.068, 4.395],
      [0.036, 4.399],
      [0, 4.400],
    ],
    knobRust,
    20,
  );

  // 9. Single vertical standpipe on +side (side 96.4..101.6, front -2.6..2.6, up 0..388, elbow at 385..388).
  const px = 0.99;
  fineLathe(mesh, px, 0, 0, [[0.044, 0], [0.044, 0.045], [0.026, 0.045], [0.026, 3.840]], pipeIron, 12);
  mesh.wire(
    [
      [px, 3.836, 0],
      [0.984, 3.860, 0],
      [0.964, 3.872, 0],
      [0.905, 3.872, 0],
    ],
    0.026,
    pipeIron,
    10,
  );
  fineLathe(mesh, px, 3.822, 0, [[0.033, 0], [0.033, 0.024], [0.026, 0.024]], rivetTone, 10);
  box([91.2, 102.6], [241.8, 245.4], [-3.4, 3.4], pipeIron);

  return mesh;
}

/**
 * Subtle wet sea-green water brimming right under the roof eaves, thin glistening trickle threads over dark
 * damp rust-stain strips, and organically staggered condensation beads across the curved belly (zero neon cyan!).
 */
function tankWaterOverlay(): PaintMesh {
  const mesh = new PaintMesh();
  const deepWater: Look = { color: hex("#264d56"), glow: 0.34, map: FINE_STROKES, id: mesh.freshId() };
  const meniscus: Look = { color: hex("#669ea2"), glow: 0.58, map: FINE_STROKES, id: mesh.freshId() };
  const dampStain: Look = { color: hex("#2d1b15"), map: FINE_STROKES, id: mesh.freshId() };
  const trickle: Look = { color: hex("#5a9196"), glow: 0.44, map: FINE_STROKES, id: mesh.freshId() };
  const bead: Look = { color: hex("#76aeb0"), glow: 0.56, map: FINE_STROKES, id: mesh.freshId() };
  const bellyWet: Look = { color: hex("#3b2824"), map: FINE_STROKES, id: mesh.freshId() };

  // Heavy dark sea-green brimming water rim tucked snugly under the conical roof eaves (up 390.8..395.2 cm).
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0.916, 3.908],
      [0.926, 3.924],
      [0.933, 3.942],
      [0.924, 3.951],
    ],
    deepWater,
    32,
  );
  // Subtle moonlit wet sea-green meniscus highlight right along the lid line.
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0.931, 3.936],
      [0.937, 3.944],
      [0.931, 3.950],
    ],
    meniscus,
    32,
  );

  // Subtle dark wet sheen across the curved belly underside.
  fineLathe(
    mesh,
    0,
    0,
    0,
    [
      [0.06, 1.934],
      [0.36, 1.996],
      [0.58, 2.085],
    ],
    bellyWet,
    24,
  );

  // Thin wet overflow streaks hugging dark damp rust-stain strips down the riveted steel drum.
  const trickleAngles = [0.42, 1.18, 1.96, 2.65, 3.38, 4.18, 4.92, 5.74];
  trickleAngles.forEach((a, idx) => {
    const botY = 2.54 + ((idx * 37) % 10) * 0.085;
    const steps = 7;
    const wetPts: Vec3[] = [];
    const sheenPts: Vec3[] = [];
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const y = mix(3.938, botY, u);
      const da = a + sin(u * PI * 2.2 + idx * 1.7) * 0.022;
      const rBase = y > 3.17 && y < 3.27 ? 0.939 : 0.917;
      wetPts.push([cos(da) * rBase, y, sin(da) * rBase]);
      sheenPts.push([cos(da) * (rBase + 0.004), y, sin(da) * (rBase + 0.004)]);
    }
    // Wide dark damp rust stain underneath + razor-thin (~1.2 cm) wet sea-green sheen line hugging it!
    mesh.wire(wetPts, 0.016, dampStain, 4);
    mesh.wire(sheenPts, 0.006, trickle, 4);
    // Small swelling eaves lip drop where each trickle begins.
    const [ca, sa] = [cos(a), sin(a)];
    fineLathe(mesh, ca * 0.935, 3.916, sa * 0.935, [[0, 0], [0.011, 0.012], [0.007, 0.028], [0, 0.032]], bead, 7);
  });

  // Organically staggered wet water beads clinging at varied depths/radii across the curved dark belly (NO neat horizontal fairy-light row!).
  const bellyBeads: readonly [number, number, number][] = [
    [0.12, 0.08, 0.038],
    [-0.18, 0.24, 0.044],
    [0.34, -0.16, 0.036],
    [-0.38, -0.12, 0.040],
    [0.08, -0.44, 0.034],
    [-0.06, 0.46, 0.042],
    [0.48, 0.22, 0.035],
    [-0.50, 0.18, 0.036],
    [0.26, 0.48, 0.032],
    [-0.24, -0.48, 0.038],
    [0.56, -0.14, 0.032],
  ];
  for (const [bx, bz, bh] of bellyBeads) {
    const r = Math.hypot(bx, bz);
    const by = 1.936 + r * r * 0.44;
    const rad = bh * 0.34;
    fineLathe(mesh, bx, by - bh, bz, [[0, 0], [rad, bh * 0.32], [rad * 0.65, bh * 0.78], [0, bh]], bead, 7);
  }

  // Two quiet falling teardrops mid-air descending toward the glossy roof puddle.
  for (const [dx, dy, dz] of [[-0.16, 1.38, 0.18], [0.14, 0.72, 0.22]] as const) {
    fineLathe(mesh, dx, dy, dz, [[0, 0], [0.013, 0.016], [0.008, 0.044], [0, 0.056]], bead, 7);
  }
  return mesh;
}

/** Glossy night-indigo water puddle with feathered damp concrete border & soft moonlit sea-green edge sheen under the tank. */
function tankPuddle(): PaintMesh {
  const mesh = new PaintMesh();
  const dampBorder: Look = { color: hex("#1d223c"), glow: 0.04, map: LONG_STROKES, id: mesh.freshId() };
  const deepPool: Look = { color: hex("#132336"), glow: 0.20, map: LONG_STROKES, id: mesh.freshId() };
  const sheen: Look = { color: hex("#234354"), glow: 0.34, map: FINE_STROKES, id: mesh.freshId() };
  const ripple: Look = { color: hex("#4e848c"), glow: 0.48, map: FINE_STROKES, id: mesh.freshId() };
  const y = 0.015;

  const segs = 26;
  const ring = (rx: number, rz: number, yy: number, look: Look, seed: number): void => {
    for (let i = 0; i < segs; i++) {
      const [a0, a1] = [(i / segs) * PI * 2, ((i + 1) / segs) * PI * 2];
      const wob = (a: number): number => 1 + 0.15 * sin(a * 3 + seed) + 0.09 * cos(a * 5 - seed * 0.6);
      const p0: Vec3 = [cos(a0) * rx * wob(a0), yy, sin(a0) * rz * wob(a0)];
      const p1: Vec3 = [cos(a1) * rx * wob(a1), yy, sin(a1) * rz * wob(a1)];
      mesh.tri([0, yy, 0], p1, p0, [0, 1, 0], [0, 1, 0], [0, 1, 0], look);
    }
  };
  // Feathered damp screed halo -> deep glossy night-indigo pool -> soft sea-green moonlit sky reflection.
  ring(1.06, 0.94, y - 0.002, dampBorder, 0.3);
  ring(0.82, 0.72, y, deepPool, 0.5);
  ring(0.46, 0.38, y + 0.003, sheen, 0.9);

  // Subtle concentric ripple rings where belly beads strike the dark pool.
  for (const [cx, cz, r] of [[-0.14, 0.14, 0.14], [-0.14, 0.14, 0.25], [0.16, 0.20, 0.11]] as const) {
    for (let i = 0; i < 16; i++) {
      const [a0, a1] = [(i / 16) * PI * 2, ((i + 1) / 16) * PI * 2];
      const [ri, ro] = [r - 0.008, r + 0.008];
      mesh.quad(
        [cx + cos(a0) * ri, y + 0.006, cz + sin(a0) * ri],
        [cx + cos(a0) * ro, y + 0.006, cz + sin(a0) * ro],
        [cx + cos(a1) * ro, y + 0.006, cz + sin(a1) * ro],
        [cx + cos(a1) * ri, y + 0.006, cz + sin(a1) * ri],
        ripple,
        [0, 1, 0],
      );
    }
  }
  return mesh;
}

// ---------- Hero Prop 2: Laundry Basket (57 x 42 x 51 cm woven Cairo reed basket with soft rounded folded cotton) ----------

/** Softly undulating folded-cotton cushion with gently rounded bevelled corners (soft cloth, NOT square cardstock!). */
function foldedClothPad(
  mesh: PaintMesh,
  cx: number,
  baseY: number,
  cz: number,
  rx: number,
  h: number,
  rz: number,
  yaw: number,
  colorHex: string,
  seed: number,
): void {
  const base = hex(colorHex);
  const topLook: Look = { color: base, map: FINE_STROKES, id: mesh.freshId() };
  const foldLook: Look = { color: scale(base, 0.89), map: FINE_STROKES, id: mesh.freshId() };
  const [cy, sy] = [cos(yaw), sin(yaw)];
  const nx = 8;
  const nz = 7;
  const pt = (ix: number, iz: number, top: boolean): Vec3 => {
    const u = (ix / nx) * 2 - 1;
    const v = (iz / nz) * 2 - 1;
    // Soft superellipse rounding pulls the 4 corners gracefully inward so folded garments feel like soft cotton, not paper squares!
    const cornerSoft = 1 - 0.24 * u * u * v * v;
    const r2 = Math.min(1, (u * u + v * v) * 0.78);
    const dome = Math.sqrt(Math.max(0, 1 - r2 * 0.90));
    const wave = sin(u * 3.8 + seed) * 0.006 + cos(v * 3.4 - seed * 0.7) * 0.005;
    const lx = u * rx * cornerSoft;
    const lz = v * rz * cornerSoft;
    const ly = top ? baseY + h * (0.14 + 0.86 * dome) + wave * dome : baseY + h * (0.12 * (1 - dome));
    return [cx + lx * cy + lz * sy, ly, cz - lx * sy + lz * cy];
  };
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const edgeRing = iz === 0 || iz === nz - 1 || ix === 0 || ix === nx - 1;
      const shade = edgeRing ? foldLook : topLook;
      mesh.quad(pt(ix, iz + 1, true), pt(ix + 1, iz + 1, true), pt(ix + 1, iz, true), pt(ix, iz, true), shade);
      mesh.quad(pt(ix, iz, false), pt(ix + 1, iz, false), pt(ix + 1, iz + 1, false), pt(ix, iz + 1, false), foldLook);
    }
  }
  for (let ix = 0; ix < nx; ix++) {
    mesh.quad(pt(ix, nz, false), pt(ix + 1, nz, false), pt(ix + 1, nz, true), pt(ix, nz, true), foldLook);
    mesh.quad(pt(ix + 1, 0, false), pt(ix, 0, false), pt(ix, 0, true), pt(ix + 1, 0, true), foldLook);
  }
  for (let iz = 0; iz < nz; iz++) {
    mesh.quad(pt(nx, iz, false), pt(nx, iz + 1, false), pt(nx, iz + 1, true), pt(nx, iz, true), foldLook);
    mesh.quad(pt(0, iz + 1, false), pt(0, iz, false), pt(0, iz, true), pt(0, iz + 1, true), foldLook);
  }
}

/** Hand-woven oval-round Cairo reed laundry basket with vertical ribs, horizontal wicker courses, braided cane handles, and soft folded unfamiliar washing. */
export function laundryBasket(): PaintMesh {
  const mesh = new PaintMesh();
  const { loft } = workshop(mesh);
  const reedBase: Look = { color: hex("#8a5f3e"), id: mesh.freshId() };
  const reedLight: Look = { color: hex("#a8794f"), id: mesh.freshId() };
  const reedDark: Look = { color: hex("#5f3e27"), id: mesh.freshId() };
  const rimCane: Look = { color: hex("#b48456"), id: mesh.freshId() };

  const outerProfile: readonly (readonly [number, number, number])[] = [
    [0.0, 19.2, 16.6],
    [2.0, 20.0, 17.3],
    [7.5, 21.6, 18.7],
    [14.5, 23.4, 20.3],
    [22.5, 25.1, 21.8],
    [30.0, 26.5, 23.0],
    [35.2, 27.3, 23.7],
  ];
  const radiusAt = (u: number): [number, number] => {
    for (let i = 0; i < outerProfile.length - 1; i++) {
      const [u0, x0, z0] = outerProfile[i]!;
      const [u1, x1, z1] = outerProfile[i + 1]!;
      if (u <= u1 || i === outerProfile.length - 2) {
        const k = Math.max(0, Math.min(1, (u - u0) / (u1 - u0 || 1)));
        return [mix(x0, x1, k), mix(z0, z1, k)];
      }
    }
    return [27.3, 23.7];
  };

  const shellRows: readonly (readonly [number, number, number, number])[] = [
    [0.0, 0.1, 0.1, 0],
    ...outerProfile.map(([u, rx, rz]) => [u, rx, rz, 0] as const),
    [36.6, 27.4, 23.8, 0],
    [37.2, 25.8, 22.4, 0],
    [35.0, 24.6, 21.3, 0],
    [22.0, 22.8, 19.8, 0],
    [4.0, 18.2, 15.8, 0],
    [3.8, 0.1, 0.1, 0],
  ];
  loft(shellRows, reedBase, 28);

  for (let i = 0; i < 9; i++) {
    const u = 3.2 + i * 3.6;
    const [rx, rz] = radiusAt(u);
    const proud = i % 2 === 0 ? 0.72 : 0.48;
    loft(
      [
        [u - 1.0, rx - 0.15, rz - 0.15, 0],
        [u, rx + proud, rz + proud, 0],
        [u + 1.0, rx - 0.15, rz - 0.15, 0],
      ],
      i % 2 === 0 ? reedDark : reedLight,
      28,
    );
  }

  loft(
    [
      [34.2, 26.8, 23.3, 0],
      [35.8, 28.0, 24.4, 0],
      [37.2, 27.4, 23.9, 0],
      [37.6, 25.6, 22.3, 0],
      [35.6, 24.5, 21.3, 0],
    ],
    rimCane,
    28,
  );
  loft(
    [
      [0.0, 19.3, 16.7, 0],
      [1.2, 20.4, 17.7, 0],
      [2.6, 20.0, 17.3, 0],
    ],
    reedDark,
    24,
  );

  const ribLook: Look = { color: hex("#6e492e"), map: FINE_STROKES, id: mesh.freshId() };
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    const [ca, sa] = [cos(a), sin(a)];
    const pts: Vec3[] = outerProfile.slice(1).map(([u, rx, rz]) => [
      (ca * (rx + 0.55)) / 100,
      u / 100,
      (sa * (rz + 0.55)) / 100,
    ]);
    mesh.wire(pts, 0.0055, ribLook, 5);
  }

  for (const s of [-1, 1] as const) {
    const segs = 10;
    const pts: Vec3[] = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const z = mix(-0.072, 0.072, u);
      const arch = sin(u * PI);
      const x = s * (0.264 + 0.011 * arch);
      const y = 0.354 + 0.056 * arch;
      pts.push([x, y, z]);
    }
    for (let i = 0; i < segs; i++) {
      const p0 = pts[i]!;
      const p1 = pts[i + 1]!;
      const d = norm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);
      const pad = 0.004;
      mesh.bar(
        [p0[0] - d[0] * pad, p0[1] - d[1] * pad, p0[2] - d[2] * pad],
        [p1[0] + d[0] * pad, p1[1] + d[1] * pad, p1[2] + d[2] * pad],
        0.010,
        rimCane,
        8,
      );
    }
    for (const zOff of [-0.070, 0.070]) {
      mesh.box(s * 0.266, 0.342, zOff, 0.028, 0.028, 0.024, reedDark, "");
    }
  }

  // 4 layered soft-cornered folded cotton garments nestled cleanly inside the basket.
  foldedClothPad(mesh, 0.0, 0.21, 0.0, 0.194, 0.095, 0.166, 0.08, "#dfe4ea", 1.1);
  foldedClothPad(mesh, 0.055, 0.282, -0.02, 0.148, 0.070, 0.128, -0.34, "#c2cfe0", 2.4);
  foldedClothPad(mesh, -0.065, 0.298, 0.025, 0.142, 0.066, 0.120, 0.42, "#d8cee0", 3.7);
  foldedClothPad(mesh, 0.015, 0.338, 0.015, 0.116, 0.048, 0.098, -0.18, "#e6dfd2", 5.2);

  // Soft curved linen corner draping cleanly over the front-left braided rim with rounded bottom edge.
  const drapeCol = hex("#d8cee0");
  const drapeDark = scale(drapeCol, 0.90);
  const drapeLook: Look = { color: drapeCol, map: FINE_STROKES, id: mesh.freshId() };
  const drapeShade: Look = { color: drapeDark, map: FINE_STROKES, id: mesh.freshId() };
  const da = atan2(0.22, -0.11);
  const [radX, radZ] = [cos(da), sin(da)];
  const [tanX, tanZ] = [-radZ, radX];
  const curve: readonly (readonly [number, number])[] = [
    [0.085, 0.342],
    [0.145, 0.365],
    [0.205, 0.378],
    [0.244, 0.376],
    [0.264, 0.364],
    [0.266, 0.340],
    [0.258, 0.310],
    [0.249, 0.278],
    [0.242, 0.252],
  ];
  const cols = 4;
  for (let i = 0; i < curve.length - 1; i++) {
    const [r0, y0] = curve[i]!;
    const [r1, y1] = curve[i + 1]!;
    const pinch = (step: number): number => (step === 0 ? 0.45 : step === 1 ? 0.82 : 1 - (step / curve.length) * 0.24);
    const w0 = 0.056 * pinch(i);
    const w1 = 0.056 * pinch(i + 1);
    for (let k = 0; k < cols; k++) {
      const [u0, u1] = [(k / cols) * 2 - 1, ((k + 1) / cols) * 2 - 1];
      const pt = (r: number, y: number, w: number, u: number, step: number): Vec3 => {
        const pleat = sin(u * PI * 1.4 + step * 0.3) * 0.006;
        const hemRound = step === curve.length - 1 ? -0.014 * (1 - u * u) : 0;
        const rr = r + pleat;
        return [radX * rr + tanX * (u * w), y + hemRound, radZ * rr + tanZ * (u * w)];
      };
      mesh.twoSided(
        pt(r0, y0, w0, u0, i),
        pt(r0, y0, w0, u1, i),
        pt(r1, y1, w1, u1, i + 1),
        pt(r1, y1, w1, u0, i + 1),
        i > 4 ? drapeShade : drapeLook,
      );
    }
  }

  return mesh;
}

// ---------- Scene Layout Constants ----------

const ROOF_SLAB = { x: [-2.85, 4.35] as Range, z: [-3.25, 1.35] as Range };
const HUT_BOUNDS = { x: [-2.78, -1.52] as Range, z: [-2.52, -1.12] as Range, h: 2.04 };
const HUT_WIN = { z0: -2.26, z1: -1.36, y0: 0.78, y1: 1.72 }; // On hut's +X wall (x = -1.52)

/** Hero washing line stretched across the far edge of her detached roof slab. */
const LINE_A: Vec3 = [-1.24, 1.70, -2.12];
const LINE_B: Vec3 = [1.18, 1.70, -2.12];
const LINE_SAG = 0.14;
const lineAt = (u: number): Vec3 => [
  mix(LINE_A[0], LINE_B[0], u),
  mix(LINE_A[1], LINE_B[1], u) - LINE_SAG * 4 * u * (1 - u),
  mix(LINE_A[2], LINE_B[2], u),
];

/** Where the hulking rusty water tank stands solidly inside the rear-right roof bay on stepped concrete plinths. */
const TANK_AT: V3 = [2.62, -0.055, -1.68];
const TANK_TURN = -0.38;
const TANK_LEAN = 0.068; // ~3.9 deg ominous inward lean over the roof
const TANK_LEAN_HEADING = atan2(-2.3, 1.15);

/** Where Umm Karim stands across the 4 shots. */
const UMM_WASH: Place = { x: -0.02, y: 0, z: -1.68, heading: PI, scale: UMM_SCALE };
const BASKET_AT: V3 = [0.34, 0, -1.52];
const UMM_TURN_POS = { x: -0.22, y: 0, z: -1.24 };
const UMM_ALONE_POS = { x: -0.42, y: 0, z: -0.62 };
const UMM_TANK_POS = { x: 0.86, y: 0, z: -1.32 };

/** Matte crimson-rose full moon framed cleanly and unobstructed in s0, s2, and s3 (BOTH wide 16:9 AND tall 390x844!). */
export const RED_MOON_AT: V3 = [2.65, 6.25, -18.2];

// ---------- Procedural Movable Props: Shutters, Window Glows, Washing, Drifting Roofs, Tank Shadow ----------

function shutterLeaf(side: 1 | -1, width: number, height: number, colorHex: string): PaintMesh {
  const mesh = new PaintMesh();
  const base = hex(colorHex);
  const frame: Look = { color: base, map: FINE_STROKES, skin: Skin.wood, id: mesh.freshId() };
  const dark: Look = { color: scale(base, 0.50), map: FINE_STROKES, skin: Skin.wood, id: mesh.freshId() };
  const slat: Look = { color: scale(base, 1.18), map: FINE_STROKES, skin: Skin.wood, id: mesh.freshId() };
  const iron: Look = { color: C.metalDark, map: FINE_STROKES, id: mesh.freshId() };

  const xMid = (side * width) / 2;
  const thick = 0.038;
  mesh.box(xMid, 0, 0, width, height, thick * 0.45, dark, "");
  const stile = width * 0.14;
  mesh.box(side * (stile / 2), 0, 0, stile, height, thick, frame, "");
  mesh.box(side * (width - stile / 2), 0, 0, stile, height, thick, frame, "");
  for (const ry of [0, height * 0.47, height - 0.06]) {
    mesh.box(xMid, ry, 0, width - stile * 1.6, 0.06, thick, frame, "");
  }
  const slats = Math.max(6, Math.round(height / 0.09));
  for (let i = 0; i < slats; i++) {
    const sy = 0.075 + (i / slats) * (height - 0.15);
    if (Math.abs(sy - height * 0.5) < 0.04) continue;
    mesh.box(xMid, sy, 0.015, width - stile * 1.9, 0.038, 0.018, slat, "");
    mesh.box(xMid, sy, -0.015, width - stile * 1.9, 0.038, 0.018, { ...slat, color: scale(base, 0.85) }, "");
  }
  for (const hy of [height * 0.16, height * 0.84]) {
    mesh.box(side * 0.045, hy, 0, 0.09, 0.03, thick + 0.012, iron, "");
  }
  return mesh;
}

function windowPaneProp(width: number, height: number, lit: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const paneLook: Look = lit
    ? { color: hex("#ff8828"), glow: 2.25, map: FINE_STROKES, id: mesh.freshId() }
    : { color: hex("#261510"), glow: 0.12, map: FINE_STROKES, id: mesh.freshId() };
  const frame: Look = { color: C.woodDark, map: FINE_STROKES, id: mesh.freshId() };
  mesh.box(0, 0, 0, 0.025, height, width, paneLook, "");
  mesh.box(0.018, 0, 0, 0.022, height, 0.036, frame, "");
  mesh.box(0.018, height * 0.52, 0, 0.022, 0.034, width, frame, "");
  return mesh;
}

/**
 * Smooth watertight 9 mm thick draped hanging garment (shirt, sheet, or trousers) with vertical fabric folds
 * and clean curved bottom hems (ZERO zero-thickness twoSided Z-fighting spikes!).
 */
function garmentProp(kind: "shirt" | "sheet" | "trousers", colorHex: string): PaintMesh {
  const mesh = new PaintMesh();
  const base = hex(colorHex);
  const clothId = mesh.freshId();
  const pin: Look = { color: C.cane, map: FINE_STROKES, id: mesh.freshId() };
  const halfT = 0.005;

  // Watertight thin-shell cloth grid: front (+Z) and back (-Z) separated by 10 mm so WebGL2 depth never Z-fights!
  const drapeShell = (x0: number, x1: number, yTop: number, yBot: number, cols = 10, rows = 6, phase = 0, belly = 0.08): void => {
    const pt = (ic: number, ir: number, dz: number): Vec3 => {
      const u = ic / cols;
      const v = ir / rows;
      const midX = (x0 + x1) / 2;
      const halfX = ((x1 - x0) / 2) * (1 + 0.025 * sin(v * PI));
      const x = midX + (u * 2 - 1) * halfX + 0.010 * sin(v * PI);
      const hemCurve = -0.014 * sin(u * PI) * v;
      const y = mix(yTop, yBot, v) + hemCurve;
      const fold = sin(u * PI * 2.0 + phase) * 0.012 * (0.2 + 0.8 * v);
      const windPush = belly * sin(v * PI * 0.85) * (0.65 + 0.35 * sin(u * PI));
      return [x, y, fold + windPush + dz];
    };
    const edgeLook: Look = { color: scale(base, 0.88), map: FINE_STROKES, id: clothId };
    for (let ic = 0; ic < cols; ic++) {
      const uMid = (ic + 0.5) / cols;
      const k = 0.89 + 0.11 * (0.5 + 0.5 * cos(uMid * PI * 2.0 + phase));
      const colLook: Look = { color: scale(base, k), map: FINE_STROKES, id: clothId };
      for (let ir = 0; ir < rows; ir++) {
        // Explicit smooth front (+Z) and back (-Z) normals prevent jagged dark faceted shadows along the curved hem!
        mesh.quad(pt(ic, ir, halfT), pt(ic, ir + 1, halfT), pt(ic + 1, ir + 1, halfT), pt(ic + 1, ir, halfT), colLook, [0, 0, 1]);
        mesh.quad(pt(ic, ir, -halfT), pt(ic + 1, ir, -halfT), pt(ic + 1, ir + 1, -halfT), pt(ic, ir + 1, -halfT), colLook, [0, 0, -1]);
      }
      // Top & bottom closed hems with explicit outward normals.
      mesh.quad(pt(ic, 0, -halfT), pt(ic, 0, halfT), pt(ic + 1, 0, halfT), pt(ic + 1, 0, -halfT), edgeLook, [0, 1, 0]);
      mesh.quad(pt(ic, rows, halfT), pt(ic, rows, -halfT), pt(ic + 1, rows, -halfT), pt(ic + 1, rows, halfT), edgeLook, [0, -1, 0]);
    }
    // Left & right closed edges with explicit outward normals.
    for (let ir = 0; ir < rows; ir++) {
      mesh.quad(pt(0, ir, -halfT), pt(0, ir + 1, -halfT), pt(0, ir + 1, halfT), pt(0, ir, halfT), edgeLook, [-1, 0, 0]);
      mesh.quad(pt(cols, ir, halfT), pt(cols, ir + 1, halfT), pt(cols, ir + 1, -halfT), pt(cols, ir, -halfT), edgeLook, [1, 0, 0]);
    }
  };

  if (kind === "shirt") {
    drapeShell(-0.22, 0.22, 0, -0.54, 8, 5, 0.3, 0.060);
    const sleeveLook: Look = { color: scale(base, 0.90), map: FINE_STROKES, id: clothId };
    for (const s of [-1, 1] as const) {
      const sPt = (u: number, v: number, dz: number): Vec3 => [
        s * (0.21 + u * 0.15 - v * 0.045),
        -0.02 - u * 0.14 - v * 0.12,
        0.016 * sin(u * PI) + 0.030 * v + dz,
      ];
      for (let iu = 0; iu < 3; iu++) {
        for (let iv = 0; iv < 2; iv++) {
          const [a, b, c, d] = [
            sPt(iu / 3, iv / 2, halfT),
            sPt((iu + 1) / 3, iv / 2, halfT),
            sPt((iu + 1) / 3, (iv + 1) / 2, halfT),
            sPt(iu / 3, (iv + 1) / 2, halfT),
          ];
          const [ab, bb, cb, db] = [
            sPt(iu / 3, iv / 2, -halfT),
            sPt((iu + 1) / 3, iv / 2, -halfT),
            sPt((iu + 1) / 3, (iv + 1) / 2, -halfT),
            sPt(iu / 3, (iv + 1) / 2, -halfT),
          ];
          if (s > 0) {
            mesh.quad(a, d, c, b, sleeveLook);
            mesh.quad(ab, bb, cb, db, sleeveLook);
          } else {
            mesh.quad(a, b, c, d, sleeveLook);
            mesh.quad(ab, db, cb, bb, sleeveLook);
          }
        }
      }
    }
    for (const px of [-0.14, 0.14]) mesh.box(px, -0.01, 0, 0.022, 0.058, 0.024, pin, "");
  } else if (kind === "sheet") {
    drapeShell(-0.37, 0.37, 0, -0.74, 12, 6, 1.1, 0.095);
    for (const px of [-0.28, 0.28]) mesh.box(px, -0.01, 0, 0.022, 0.058, 0.024, pin, "");
  } else {
    // Seamless watertight 10 mm thick trousers: continuous waist stitched flush into two smooth draped trouser legs!
    const waistLook: Look = { color: scale(base, 0.94), map: FINE_STROKES, id: clothId };
    const legL: Look = { color: scale(base, 0.98), map: FINE_STROKES, id: clothId };
    const legR: Look = { color: scale(base, 0.89), map: FINE_STROKES, id: clothId };
    const edgeLook: Look = { color: scale(base, 0.82), map: FINE_STROKES, id: clothId };
    const strip = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look: Look): void => {
      const rows = 5;
      const zAt = (v: number): number => mix(z0, z1, v) + 0.036 * sin(v * PI);
      for (let r = 0; r < rows; r++) {
        const [v0, v1] = [r / rows, (r + 1) / rows];
        const [ya, yb] = [mix(y0, y1, v0), mix(y0, y1, v1)];
        const [za, zb] = [zAt(v0), zAt(v1)];
        mesh.quad([x0, ya, za + halfT], [x0, yb, zb + halfT], [x1, yb, zb + halfT], [x1, ya, za + halfT], look, [0, 0, 1]);
        mesh.quad([x0, ya, za - halfT], [x1, ya, za - halfT], [x1, yb, zb - halfT], [x0, yb, zb - halfT], look, [0, 0, -1]);
        mesh.quad([x0, ya, za - halfT], [x0, yb, zb - halfT], [x0, yb, zb + halfT], [x0, ya, za + halfT], edgeLook, [-1, 0, 0]);
        mesh.quad([x1, ya, za + halfT], [x1, yb, zb + halfT], [x1, yb, zb - halfT], [x1, ya, za - halfT], edgeLook, [1, 0, 0]);
      }
      const zb = zAt(1);
      mesh.quad([x0, y1, zb + halfT], [x0, y1, zb - halfT], [x1, y1, zb - halfT], [x1, y1, zb + halfT], edgeLook, [0, -1, 0]);
    };
    strip(-0.18, 0.18, 0, -0.22, 0, 0.015, waistLook);
    strip(-0.18, -0.018, -0.21, -0.66, 0.015, 0.045, legL);
    strip(0.018, 0.18, -0.21, -0.66, 0.015, 0.032, legR);
    for (const px of [-0.12, 0.12]) mesh.box(px, -0.01, 0, 0.022, 0.058, 0.024, pin, "");
  }
  return mesh;
}

/**
 * A drifting neighbouring Cairo rooftop raft with stairwell hut, dish placed clear of sightlines, aerial,
 * and torn rebar underside. `lit = false` extinguishes & shuts its window completely for silent Shots 2 & 3!
 */
function neighbourRoof(
  seed: number,
  w: number,
  d: number,
  wallHex: string,
  hasShutters: boolean,
  litWindowFace: "+x" | "-x" | "+z",
  lit = true,
): PaintMesh {
  const mesh = new PaintMesh();
  const next = random(seed);
  const wallCol = hex(wallHex);
  const slab: Look = { color: hex("#3b3f5e"), skin: Skin.stone, id: mesh.freshId() };
  const wall: Look = { color: wallCol, skin: Skin.plaster, id: mesh.freshId() };
  const cap: Look = { color: hex("#5e5b7d"), skin: Skin.stone, id: mesh.freshId() };
  const darkUnder: Look = { color: hex("#181b36"), skin: Skin.brick, id: mesh.freshId() };
  const rebar: Look = { color: C.rust, map: FINE_STROKES, id: mesh.freshId() };

  const hullH = 1.65;
  mesh.box(0, -hullH, 0, w - 0.12, hullH, d - 0.12, wall, "b");
  mesh.box(0, -hullH - 0.24, 0, w - 0.34, 0.24, d - 0.34, darkUnder, "");
  for (let i = 0; i < 8; i++) {
    const rx = (next() - 0.5) * (w - 0.5);
    const rz = (next() - 0.5) * (d - 0.5);
    mesh.bar([rx, -hullH - 0.1, rz], [rx + (next() - 0.5) * 0.24, -hullH - 0.62 - next() * 0.42, rz + (next() - 0.5) * 0.24], 0.015, rebar, 4);
  }

  mesh.box(0, -0.14, 0, w + 0.12, 0.18, d + 0.12, slab, "");
  const ph = 0.48;
  const pt = 0.20;
  mesh.box(0, 0.04, -d / 2 + pt / 2, w, ph, pt, wall);
  mesh.box(0, 0.04, d / 2 - pt / 2, w, ph, pt, wall);
  mesh.box(-w / 2 + pt / 2, 0.04, 0, pt, ph, d - pt * 2, wall);
  mesh.box(w / 2 - pt / 2, 0.04, 0, pt, ph, d - pt * 2, wall);
  mesh.box(0, 0.04 + ph, -d / 2 + pt / 2, w + 0.06, 0.07, pt + 0.06, cap, "");
  mesh.box(0, 0.04 + ph, d / 2 - pt / 2, w + 0.06, 0.07, pt + 0.06, cap, "");
  mesh.box(-w / 2 + pt / 2, 0.04 + ph, 0, pt + 0.06, 0.07, d - pt * 2, cap, "");
  mesh.box(w / 2 - pt / 2, 0.04 + ph, 0, pt + 0.06, 0.07, d - pt * 2, cap, "");

  const hx = -w * 0.14;
  const hz = -d * 0.10;
  const hutW = Math.min(1.50, w * 0.48);
  const hutD = Math.min(1.50, d * 0.48);
  mesh.box(hx, 0.04, hz, hutW, 1.54, hutD, { color: scale(wallCol, 0.90), skin: Skin.plaster });
  mesh.box(hx, 1.58, hz, hutW + 0.12, 0.10, hutD + 0.12, cap, "");
  if (!hasShutters && litWindowFace === "+x") {
    const hwx = hx + hutW / 2;
    const hwy0 = 0.42;
    const hwh = 0.86;
    const hww = 0.76;
    mesh.box(hwx + 0.03, hwy0 - 0.06, hz, 0.12, 0.06, hww + 0.16, cap, "");
    mesh.box(hwx + 0.02, hwy0 + hwh, hz, 0.09, 0.06, hww + 0.14, cap, "");
    for (const s of [-1, 1] as const) {
      mesh.box(hwx + 0.02, hwy0, hz + s * (hww / 2 + 0.03), 0.08, hwh, 0.06, cap, "");
    }
    dish(mesh, hx - 0.25, 1.68, hz - 0.25, 0.34);
  } else {
    // Keep dish on the hut rear roof clear of silhouette sightlines.
    dish(mesh, hx - 0.18, 1.68, hz - 0.20, 0.32);
  }
  const ax = -w * 0.28;
  const az = d * 0.24;
  const metal: Look = { color: C.metal, map: FINE_STROKES, id: mesh.freshId() };
  mesh.bar([ax, 0.04, az], [ax, 1.95, az], 0.018, metal, 4);
  mesh.bar([ax - 0.48, 1.82, az], [ax + 0.48, 1.82, az], 0.012, metal, 3);
  for (let i = 0; i < 4; i++) {
    const mx = ax - 0.34 + i * 0.22;
    mesh.bar([mx, 1.82, az - 0.24], [mx, 1.82, az + 0.24], 0.009, metal, 3);
  }

  // Hull window: warm glowing amber when `lit`, dark shuttered slate when extinguished in Shots 2 & 3!
  const paneLook: Look = lit
    ? { color: hex("#ff8a28"), glow: 1.95, map: FINE_STROKES, id: mesh.freshId() }
    : { color: hex("#232944"), map: FINE_STROKES, id: mesh.freshId() };
  const frame: Look = { color: C.woodDark, map: FINE_STROKES, id: mesh.freshId() };
  const shutterOpen = lit ? 0.55 : 0.02;
  const winY = -1.18;
  const winH = 0.88;
  const winW = 0.84;
  if (litWindowFace === "+x") {
    const wx = (w - 0.12) / 2;
    mesh.box(wx + 0.01, winY, 0, 0.04, winH, winW, paneLook, "");
    mesh.box(wx + 0.03, winY + winH * 0.5, 0, 0.03, 0.04, winW, frame, "");
    mesh.box(wx + 0.03, winY, 0, 0.03, winH, 0.04, frame, "");
    mesh.box(wx + 0.04, winY - 0.08, 0, 0.14, 0.08, winW + 0.16, cap, "");
    if (hasShutters) {
      for (const s of [-1, 1] as const) {
        mesh.turnedBox(wx + (lit ? 0.12 : 0.05), winY, s * (winW * (lit ? 0.42 : 0.23)), 0.03, winH, winW * 0.46, s * shutterOpen, { color: C.shutterGreen, map: FINE_STROKES });
      }
    }
  } else if (litWindowFace === "-x") {
    const wx = -(w - 0.12) / 2;
    mesh.box(wx - 0.01, winY, 0, 0.04, winH, winW, paneLook, "");
    mesh.box(wx - 0.03, winY + winH * 0.5, 0, 0.03, 0.04, winW, frame, "");
    mesh.box(wx - 0.03, winY, 0, 0.03, winH, 0.04, frame, "");
    mesh.box(wx - 0.04, winY - 0.08, 0, 0.14, 0.08, winW + 0.16, cap, "");
    if (hasShutters) {
      for (const s of [-1, 1] as const) {
        mesh.turnedBox(wx - (lit ? 0.12 : 0.05), winY, s * (winW * (lit ? 0.42 : 0.23)), 0.03, winH, winW * 0.46, -s * shutterOpen, { color: C.shutterBlue, map: FINE_STROKES });
      }
    }
  } else {
    const wz = (d - 0.12) / 2;
    mesh.box(0, winY, wz + 0.01, winW, winH, 0.04, paneLook, "");
    mesh.box(0, winY + winH * 0.5, wz + 0.03, winW, 0.04, 0.03, frame, "");
    mesh.box(0, winY, wz + 0.03, 0.04, winH, 0.03, frame, "");
    mesh.box(0, winY - 0.08, wz + 0.04, winW + 0.16, 0.08, 0.14, cap, "");
    if (hasShutters) {
      for (const s of [-1, 1] as const) {
        mesh.turnedBox(s * (winW * (lit ? 0.42 : 0.23)), winY, wz + (lit ? 0.12 : 0.05), winW * 0.46, winH, 0.03, s * (lit ? 0.45 : 0.02), { color: hex("#7a5236"), map: FINE_STROKES });
      }
    }
  }
  return mesh;
}

/** Soft, elongated architectural shadow cast by the huge water tank & legs across the dark screed roof floor. */
function tankFloorShadow(): PaintMesh {
  const mesh = new PaintMesh();
  const penumbra: Look = { color: hex("#1a1d38"), map: LONG_STROKES, id: mesh.freshId() };
  const umbra: Look = { color: hex("#12142b"), map: LONG_STROKES, id: mesh.freshId() };
  const y0 = 0.009;
  const y1 = 0.013;

  const dirX = -0.82;
  const dirZ = 0.56;
  const legBases: readonly [number, number][] = [[-0.82, -0.78], [0.82, -0.78], [-0.82, 0.78], [0.82, 0.78]];
  for (const [bx, bz] of legBases) {
    const ex = bx + dirX * 1.95;
    const ez = bz + dirZ * 1.95;
    const px = -dirZ * 0.09;
    const pz = dirX * 0.09;
    mesh.quad([bx - px, y0, bz - pz], [bx + px, y0, bz + pz], [ex + px, y0, ez + pz], [ex - px, y0, ez - pz], penumbra, [0, 1, 0]);
  }

  const poly = (pts: readonly (readonly [number, number])[], y: number, look: Look): void => {
    const cx = pts.reduce((s, [x]) => s + x, 0) / pts.length;
    const cz = pts.reduce((s, [, z]) => s + z, 0) / pts.length;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i]!;
      const [bx, bz] = pts[(i + 1) % pts.length]!;
      mesh.tri([cx, y, cz], [bx, y, bz], [ax, y, az], [0, 1, 0], [0, 1, 0], [0, 1, 0], look);
    }
  };
  poly(
    [
      [-1.05, 0.35],
      [-2.15, 0.65],
      [-3.35, 1.45],
      [-3.55, 2.05],
      [-2.75, 2.48],
      [-1.55, 2.22],
      [-0.75, 1.42],
    ],
    y0,
    penumbra,
  );
  poly(
    [
      [-1.35, 0.65],
      [-2.15, 0.92],
      [-3.05, 1.52],
      [-3.15, 1.92],
      [-2.52, 2.22],
      [-1.65, 1.98],
      [-1.08, 1.38],
    ],
    y1,
    umbra,
  );
  return mesh;
}

// ---------- Static Rooftop Room (`Elsewhere`) ----------

function room(): Elsewhere {
  const mesh = new PaintMesh();
  const brick = bricks(mesh);
  const next = random(31);

  // 1. Deep abyssal midnight-indigo void sea spanning cleanly under the entire sky enclosure (inside X ∈ [-46, 62], Z ∈ [-42, 42]).
  const seaY = -5.4;
  const seaCols = ["#040717", "#060b22", "#030614", "#08122c", "#0b1a36"];
  const gx = 20;
  const gz = 20;
  const [sx0, sx1, sz0, sz1] = [-45, 60, -34, 34];
  const waveY = (x: number, z: number): number =>
    seaY + sin(x * 0.28 + z * 0.18) * 0.58 + cos(x * 0.16 - z * 0.31) * 0.42;
  for (let ix = 0; ix < gx; ix++) {
    for (let iz = 0; iz < gz; iz++) {
      const [xa, xb] = [mix(sx0, sx1, ix / gx), mix(sx0, sx1, (ix + 1) / gx)];
      const [za, zb] = [mix(sz0, sz1, iz / gz), mix(sz0, sz1, (iz + 1) / gz)];
      const a: Vec3 = [xa, waveY(xa, zb), zb];
      const b: Vec3 = [xb, waveY(xb, zb), zb];
      const c: Vec3 = [xb, waveY(xb, za), za];
      const d: Vec3 = [xa, waveY(xa, za), za];
      const crest = (a[1] + b[1] + c[1] + d[1]) / 4 - seaY;
      const col = hex(seaCols[(ix * 3 + iz * 5) % seaCols.length]!);
      const tinted = crest > 0.34 ? blend(col, hex("#163846"), 0.36) : col;
      mesh.quad(a, b, c, d, {
        color: tinted,
        glow: crest > 0.34 ? 0.10 : 0.03,
        skin: Skin.road,
        map: LONG_STROKES,
        id: 20 + ((ix + iz * 2) % 9),
      });
    }
  }

  // 2. Full enclosed Van Gogh midnight sky vault (`x ∈ [-44, 58]`, `z ∈ [-28, 32]`, `y ∈ [-6.2, 36]`, inside light grid!):
  //    The entire wide forward sweep (`-86°` to `+85°`, covering 100% of all 4 shots wide & tall) carries uniform normal `[0, 0, 1]`,
  //    so `PAINT` renders crisp HORIZONTAL sweeping Van Gogh `LONG_STROKES` with ZERO barcode streaks, ZERO UV-plane flip seam,
  //    ZERO hard-edged paper cutout ribbons, and ZERO daytime skybox leak from any angle!
  const buildNightSky = (): void => {
    const [mx, my, mz] = RED_MOON_AT;
    const skyId = mesh.freshId();
    const moonDir = norm([mx, my - 1.2, mz]);
    const moonRight = norm(cross([0, 1, 0], moonDir));
    const moonUp = cross(moonDir, moonRight);

    const skyLookAt = (p: Vec3): Look => {
      const [px, py, pz] = p;
      const dir = norm([px, py - 1.2, pz]);
      const az = atan2(px, -pz);
      const el = Math.asin(Math.max(-1, Math.min(1, dir[1])));
      const dotM = Math.max(-1, Math.min(1, dir[0] * moonDir[0] + dir[1] * moonDir[1] + dir[2] * moonDir[2]));
      const angM = Math.acos(dotM);
      const tx = dir[0] * moonRight[0] + dir[1] * moonRight[1] + dir[2] * moonRight[2];
      const ty = dir[0] * moonUp[0] + dir[1] * moonUp[1] + dir[2] * moonUp[2];
      const thetaM = atan2(ty, tx);

      // Dark abyssal horizon lifting smoothly into rich bruised indigo, swirling murky violet & painterly sea-green cloud bands!
      const skyLift = Math.max(0, Math.min(1, (py + 2.2) / 10.0));
      const flow = el * 8.4 + sin(az * 2.8 + 0.5) * 0.92 + cos(az * 4.6 - el * 4.0) * 0.50;
      const violetBand = Math.pow(0.5 + 0.5 * sin(flow + 0.35), 1.45);
      const seaGreenBand = Math.pow(0.5 + 0.5 * sin(flow * 1.45 - 1.65 + sin(az * 3.8) * 0.65), 1.85);
      const eddy = 0.5 + 0.5 * sin(az * 5.5 + el * 9.5 + cos(az * 2.2 - el * 5.2) * 1.6);
      // Expressive swirling Van Gogh violet + sea-green halo orbiting the red moon like `dream_rooftops.jpg`!
      const moonSwirlEnv = Math.exp(-(angM * angM) / 0.22) * Math.min(1, angM / 0.085);
      const moonVortexV = moonSwirlEnv * Math.pow(0.5 + 0.5 * sin(angM * 18.0 - thetaM * 2.0), 1.4);
      const moonVortexG = moonSwirlEnv * Math.pow(0.5 + 0.5 * sin(angM * 15.0 - thetaM * 2.0 + 2.2), 1.7);

      let col = blend(hex("#070b20"), hex("#12173c"), skyLift);
      col = blend(col, hex("#4b277a"), Math.min(1, (0.68 * violetBand + 0.58 * moonVortexV) * skyLift));
      col = blend(col, hex("#4aa094"), Math.min(1, (0.64 * seaGreenBand * (0.45 + 0.55 * eddy) + 0.68 * moonVortexG) * skyLift));
      // Soft borderless crimson-plum atmospheric bloom seamlessly blended into the dome right behind `RED_MOON_AT`!
      const moonBloom = Math.exp(-(angM * angM) / 0.022);
      const moonAura = Math.exp(-(angM * angM) / 0.075);
      col = blend(col, hex("#6a2448"), 0.48 * moonAura);
      col = blend(col, hex("#b23a52"), 0.78 * moonBloom);

      const glow = 0.14
        + 0.48 * skyLift * (0.28 + 0.46 * violetBand + 0.56 * seaGreenBand * eddy + 0.40 * moonVortexG)
        + 0.26 * moonAura
        + 0.52 * moonBloom;
      return { color: col, glow, map: LONG_STROKES, id: skyId };
    };

    const emitPatch = (pt: (ic: number, ir: number) => Vec3, cols: number, rows: number, normal: Vec3): void => {
      for (let ic = 0; ic < cols; ic++) {
        for (let ir = 0; ir < rows; ir++) {
          const a = pt(ic, ir);
          const b = pt(ic + 1, ir);
          const c = pt(ic + 1, ir + 1);
          const d = pt(ic, ir + 1);
          const [la, lb, lc, ld] = [skyLookAt(a), skyLookAt(b), skyLookAt(c), skyLookAt(d)];
          mesh.vertex(a, normal, la);
          mesh.vertex(b, normal, lb);
          mesh.vertex(c, normal, lc);
          mesh.vertex(a, normal, la);
          mesh.vertex(c, normal, lc);
          mesh.vertex(d, normal, ld);
        }
      }
    };

    const [y0, y1] = [-6.2, 36.0];
    // Wide curved front sky sweep from (-45, +2.8) through (7, -28) to (+59, +2.8) -> covers >180° (-91°..+91°!) with horizontal LONG_STROKES!
    const frontPt = (ic: number, ir: number): Vec3 => {
      const u = (ic / 64) * 2 - 1; // -1..1
      const v = ir / 24;
      const x = mix(-45, 59, ic / 64);
      const y = mix(y0, y1, v);
      const z = -28.0 + u * u * 30.8;
      return [x, y, z];
    };
    emitPatch(frontPt, 64, 24, [0, 0, 1]);

    // Closed rear-left, rear-right, rear-back & zenith cap behind/above the cameras so ZERO daytime skybox ever leaks!
    emitPatch((ic, ir) => [-45, mix(y0, y1, ir / 8), mix(34, 2.8, ic / 8)], 8, 8, [1, 0, 0]);
    emitPatch((ic, ir) => [59, mix(y0, y1, ir / 8), mix(2.8, 34, ic / 8)], 8, 8, [-1, 0, 0]);
    emitPatch((ic, ir) => [mix(59, -45, ic / 8), mix(y0, y1, ir / 8), 34], 8, 8, [0, 0, -1]);
    emitPatch((ic, ir) => [mix(-45, 59, ic / 12), y1, mix(-28, 34, ir / 10)], 12, 10, [0, -1, 0]);
  };
  buildNightSky();

  // 3. Matte Painterly Crimson-Rose Full Moon (`RED_MOON_AT`) melting softly into the dome's borderless crimson-plum bloom!
  const buildRedMoon = (): void => {
    const [mx, my, mz] = RED_MOON_AT;
    const facing = norm([-mx * 0.12, -my * 0.14, 20]);
    const right = norm(cross([0, 1, 0], facing));
    const up = cross(facing, right);
    const moonId = mesh.freshId();
    const disc = (ox: number, oy: number, r: number, zPush: number, colorHex: string, glow: number, segs = 34): void => {
      const centre: Vec3 = [
        mx + right[0] * ox + up[0] * oy + facing[0] * zPush,
        my + right[1] * ox + up[1] * oy + facing[1] * zPush,
        mz + right[2] * ox + up[2] * oy + facing[2] * zPush,
      ];
      const look: Look = { color: hex(colorHex), glow, map: FINE_STROKES, id: moonId };
      for (let i = 0; i < segs; i++) {
        const [a0, a1] = [(i / segs) * PI * 2, ((i + 1) / segs) * PI * 2];
        const pt = (a: number): Vec3 => [
          centre[0] + (right[0] * cos(a) + up[0] * sin(a)) * r,
          centre[1] + (right[1] * cos(a) + up[1] * sin(a)) * r,
          centre[2] + (right[2] * cos(a) + up[2] * sin(a)) * r,
        ];
        mesh.tri(centre, pt(a0), pt(a1), facing, facing, facing, look);
      }
    };
    // Soft warm rose inner edge + velvety coral-crimson full moon disc & dusky lunar maria (zero harsh dark outline ring!).
    disc(0, 0, 1.60, -0.05, "#b63c4c", 1.24, 34);
    disc(0, 0, 1.46, 0, "#d84850", 1.46, 34);
    disc(0.20, 0.18, 0.98, 0.03, "#ea6e64", 1.58, 24);
    disc(0.32, 0.24, 0.54, 0.05, "#f28474", 1.66, 20);
    disc(-0.40, 0.30, 0.42, 0.07, "#b23442", 1.14, 18);
    disc(0.14, -0.46, 0.38, 0.07, "#b83846", 1.18, 18);
    disc(-0.36, -0.24, 0.26, 0.07, "#a42e3c", 1.08, 16);
    disc(0.48, -0.16, 0.22, 0.07, "#be3c48", 1.20, 14);
  };
  buildRedMoon();

  // 4. Umm Karim's loose floating Cairo rooftop raft (`ROOF_SLAB`, floor at y = 0).
  const { x: [rx0, rx1], z: [rz0, rz1] } = ROOF_SLAB;
  const plaster: Look = { color: hex("#3d3a58"), skin: Skin.plaster, id: mesh.freshId() };
  const concreteEdge: Look = { color: hex("#2c2e48"), skin: Skin.stone, id: mesh.freshId() };
  const coping: Look = { color: hex("#575374"), skin: Skin.stone, id: mesh.freshId() };
  const brickWall: Look = { color: hex("#5e413a"), skin: Skin.brick, id: mesh.freshId() };
  const rebar: Look = { color: C.rust, map: FINE_STROKES, id: mesh.freshId() };

  // Weathered dark Cairo rooftop screed concrete (soft organic tonal slabs, zero loud checkerboard).
  const screedTones = ["#2a2e4c", "#2f3352", "#262a46", "#333657", "#2c2f4e"].map(hex);
  const [nxFloor, nzFloor] = [6, 4];
  for (let ix = 0; ix < nxFloor; ix++) {
    for (let iz = 0; iz < nzFloor; iz++) {
      const [xa, xb] = [mix(rx0 + 0.18, rx1 - 0.18, ix / nxFloor), mix(rx0 + 0.18, rx1 - 0.18, (ix + 1) / nxFloor)];
      const [za, zb] = [mix(rz0 + 0.18, rz1 - 0.18, iz / nzFloor), mix(rz0 + 0.18, rz1 - 0.18, (iz + 1) / nzFloor)];
      const edgeDark = ix === 0 || ix === nxFloor - 1 || iz === 0 ? 0.88 : 1.0;
      const tone = scale(screedTones[(ix * 2 + iz * 3) % screedTones.length]!, edgeDark);
      mesh.quad([xa, 0, zb], [xb, 0, zb], [xb, 0, za], [xa, 0, za], {
        color: tone,
        skin: Skin.plaster,
        map: LONG_STROKES,
        id: 11 + ((ix + iz * 2) % 3),
      }, [0, 1, 0]);
    }
  }
  brick([rx0, rx1], [-0.48, -0.008], [rz0, rz1], concreteEdge, "");
  brick([rx0 + 0.28, rx1 - 0.28], [-0.96, -0.48], [rz0 + 0.28, rz1 - 0.28], { color: hex("#181b34"), skin: Skin.brick }, "");
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const px = mix(rx0 + 0.3, rx1 - 0.3, t);
    const pz = i % 2 === 0 ? rz0 + 0.24 + next() * 0.3 : rz1 - 0.24 - next() * 0.3;
    mesh.bar([px, -0.46, pz], [px + (next() - 0.5) * 0.28, -1.20 - next() * 0.45, pz + (next() - 0.5) * 0.28], 0.015, rebar, 4);
  }

  const [ph, pt] = [0.44, 0.20];
  brick([rx0, rx1], [0, ph], [rz0, rz0 + pt], plaster);
  brick([rx0, rx1], [0, ph], [rz1 - pt, rz1], plaster);
  brick([rx0, rx0 + pt], [0, ph], [rz0 + pt, rz1 - pt], plaster);
  brick([rx1 - pt, rx1], [0, ph], [rz0 + pt, rz1 - pt], plaster);
  brick([rx0 - 0.04, rx1 + 0.04], [ph, ph + 0.07], [rz0 - 0.04, rz0 + pt + 0.04], coping, "");
  brick([rx0 - 0.04, rx1 + 0.04], [ph, ph + 0.07], [rz1 - pt - 0.04, rz1 + 0.04], coping, "");
  brick([rx0 - 0.04, rx0 + pt + 0.04], [ph, ph + 0.07], [rz0 + pt, rz1 - pt], coping, "");
  brick([rx1 - pt - 0.04, rx1 + 0.04], [ph, ph + 0.07], [rz0 + pt, rz1 - pt], coping, "");

  // Grounded concrete foundation pad & stepped masonry plinth piers right under ALL 4 tilted tank footpads + standpipe!
  const plinthLook: Look = { color: hex("#3b3c58"), skin: Skin.stone, id: mesh.freshId() };
  const plinthCap: Look = { color: hex("#4d4d6b"), skin: Skin.stone, id: mesh.freshId() };
  mesh.quad(
    [TANK_AT[0] - 1.38, 0.004, TANK_AT[2] + 1.38],
    [TANK_AT[0] + 1.38, 0.004, TANK_AT[2] + 1.38],
    [TANK_AT[0] + 1.38, 0.004, TANK_AT[2] - 1.38],
    [TANK_AT[0] - 1.38, 0.004, TANK_AT[2] - 1.38],
    { color: hex("#202440"), skin: Skin.stone, id: mesh.freshId() },
    [0, 1, 0],
  );
  const footWorld = (lx: number, lz: number): Vec3 => {
    const [ct, st] = [cos(TANK_TURN), sin(TANK_TURN)];
    const [rx, rz] = [lx * ct + lz * st, -lx * st + lz * ct];
    const [ch, sh] = [cos(TANK_LEAN_HEADING), sin(TANK_LEAN_HEADING)];
    const along = rx * sh + rz * ch;
    const wy = TANK_AT[1] - along * sin(TANK_LEAN);
    return [TANK_AT[0] + rx, wy, TANK_AT[2] + rz];
  };
  for (const [fx, fz, hw] of [
    [-0.855, -0.855, 0.24],
    [0.855, -0.855, 0.24],
    [-0.855, 0.855, 0.24],
    [0.855, 0.855, 0.24],
    [0.99, 0.0, 0.14],
  ] as const) {
    const [wx, wy, wz] = footWorld(fx, fz);
    const pierTop = Math.max(0.055, wy + 0.028);
    brick([wx - hw, wx + hw], [0, pierTop - 0.02], [wz - hw, wz + hw], plinthLook);
    brick([wx - hw - 0.02, wx + hw + 0.02], [pierTop - 0.02, pierTop], [wz - hw - 0.02, wz + hw + 0.02], plinthCap, "");
  }

  // 5. Compact rooftop stairwell penthouse hut (left-rear) with recessed paneled timber door & recessed shuttered window!
  const { x: [hx0, hx1], z: [hz0, hz1], h: hh } = HUT_BOUNDS;
  const hutWall: Look = { color: hex("#3b3856"), skin: Skin.plaster, id: mesh.freshId() };
  brick([hx0, hx1], [0, hh], [hz0, hz1], hutWall);
  brick([hx0 - 0.07, hx1 + 0.07], [hh, hh + 0.12], [hz0 - 0.07, hz1 + 0.07], coping, "");

  const [dx0, dx1, dy1] = [hx0 + 0.22, hx1 - 0.22, 1.78];
  const doorFrame: Look = { color: hex("#232d44"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  const doorLeaf: Look = { color: hex("#2a3f5c"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  const doorPanel: Look = { color: hex("#1d2e45"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  brick([dx0 - 0.06, dx1 + 0.06], [0, 0.07], [hz1, hz1 + 0.14], coping, "");
  brick([dx0 - 0.05, dx0 + 0.03], [0.07, dy1 + 0.05], [hz1, hz1 + 0.075], doorFrame, "");
  brick([dx1 - 0.03, dx1 + 0.05], [0.07, dy1 + 0.05], [hz1, hz1 + 0.075], doorFrame, "");
  brick([dx0 - 0.05, dx1 + 0.05], [dy1 - 0.02, dy1 + 0.06], [hz1, hz1 + 0.08], doorFrame, "");
  brick([dx0 + 0.03, dx1 - 0.03], [0.07, dy1 - 0.02], [hz1, hz1 + 0.035], doorLeaf, "");
  brick([dx0 + 0.12, dx1 - 0.12], [0.18, 0.78], [hz1 + 0.032, hz1 + 0.048], doorPanel, "");
  brick([dx0 + 0.12, dx1 - 0.12], [0.92, 1.62], [hz1 + 0.032, hz1 + 0.048], doorPanel, "");
  brick([dx1 - 0.16, dx1 - 0.11], [0.80, 0.96], [hz1 + 0.036, hz1 + 0.050], { color: C.brass, map: FINE_STROKES }, "");
  mesh.bar([dx1 - 0.21, 0.88, hz1 + 0.075], [dx1 - 0.13, 0.88, hz1 + 0.075], 0.013, { color: C.brass });

  const { z0: wz0, z1: wz1, y0: wy0, y1: wy1 } = HUT_WIN;
  const winMidZ = (wz0 + wz1) / 2;
  brick([hx1, hx1 + 0.14], [wy0 - 0.07, wy0], [wz0 - 0.08, wz1 + 0.08], coping, "");
  brick([hx1, hx1 + 0.10], [wy1, wy1 + 0.09], [wz0 - 0.08, wz1 + 0.08], coping, "");
  brick([hx1, hx1 + 0.075], [wy0, wy1], [wz0 - 0.07, wz0 + 0.01], coping, "");
  brick([hx1, hx1 + 0.075], [wy0, wy1], [wz1 - 0.01, wz1 + 0.07], coping, "");

  dish(mesh, hx0 + 0.56, hh + 0.12, hz0 + 0.45, 0.36);
  const aerialMetal: Look = { color: C.metal, map: FINE_STROKES, id: mesh.freshId() };
  const [amx, amz] = [hx0 + 0.20, hz0 + 0.24];
  mesh.bar([amx, hh + 0.12, amz], [amx, hh + 1.48, amz], 0.015, aerialMetal, 4);
  mesh.bar([amx - 0.42, hh + 1.36, amz], [amx + 0.42, hh + 1.36, amz], 0.010, aerialMetal, 3);
  for (let i = 0; i < 4; i++) {
    const ax = amx - 0.30 + i * 0.20;
    mesh.bar([ax, hh + 1.36, amz - 0.18], [ax, hh + 1.36, amz + 0.18], 0.008, aerialMetal, 3);
  }

  // 6. Washing-line posts & bare sagging rope.
  const postLook: Look = { color: C.woodDark, map: FINE_STROKES, skin: Skin.wood, id: mesh.freshId() };
  for (const [px, py, pz] of [LINE_A, LINE_B]) {
    mesh.bar([px, 0, pz], [px, py + 0.12, pz], 0.032, postLook, 6);
    brick([px - 0.07, px + 0.07], [0, 0.08], [pz - 0.07, pz + 0.07], concreteEdge, "");
  }
  mesh.wire(sagging(LINE_A, LINE_B, LINE_SAG, 12), 0.009, { color: hex("#d9d5c8"), map: FINE_STROKES, id: mesh.freshId() }, 4);
  for (const u of [0.22, 0.78]) {
    const p = lineAt(u);
    mesh.box(p[0], p[1] - 0.02, p[2], 0.02, 0.055, 0.022, { color: C.cane, map: FINE_STROKES }, "");
  }

  // 7. Small Cairo rooftop details.
  fineLathe(mesh, -2.25, 0, 0.78, [[0.12, 0], [0.16, 0.26], [0.18, 0.29], [0.15, 0.29], [0.12, 0.22]], { color: hex("#7c3d2d") }, 12);
  brick([3.25, 3.75], [0, 0.13], [0.68, 0.98], brickWall);
  brick([3.32, 3.68], [0.13, 0.25], [0.72, 0.92], brickWall);

  return {
    mesh,
    river: false,
    lamps: [
      light(hx1 + 0.42, 1.38, winMidZ, "#ff902e", 1.35, 5.4),
      light(0.6, 5.2, -6.4, "#d44650", 0.28, 15),
      light(-0.3, 3.0, 1.8, "#6a94d0", 0.32, 9.5),
      light(1.0, 2.4, 0.4, "#749fd6", 0.48, 8.8),
      light(3.8, 4.4, -3.4, "#da605c", 0.42, 8.5),
      light(-5.5, 0.2, -1.0, "#ff9434", 0.95, 6.2),
      light(5.2, -0.2, -6.4, "#ff8e32", 0.80, 6.2),
      light(-3.8, -0.4, -7.2, "#ff8e32", 0.72, 6.2),
    ],
    walls: [
      solid(HUT_BOUNDS.x, HUT_BOUNDS.z, HUT_BOUNDS.h),
    ],
  };
}

// ---------- Motion Helpers ----------

/**
 * Gentle boat-like bobbing & drifting apart of 7 neighbouring rooftops (including tilted mid-back and lower
 * foreground rafts so 3+ drifting boat-roofs read unmistakably in BOTH 16:9 wide AND 390x844 tall portrait!).
 * `lit = false` selects the dark shuttered variants so ZERO stray lit windows appear in Shots 2 & 3!
 */
function driftingRoofs(t: number, spread = 0, lit = true): Thing[] {
  const s = Math.min(t, 42);
  const fade = 1 - ramp(36, 44, t);
  const drift = ramp(0, 14, t);
  const suf = lit ? "" : "Dark";
  const configs: readonly {
    model: string;
    base: V3;
    away: readonly [number, number];
    phase: number;
    turn: number;
    bob: number;
    roll: number;
    baseTilt: number;
  }[] = [
    // Close left boat-roof (visible beside her roof in Shots 0, 1 & 2, with animated shutters on its hut +X wall!).
    { model: `roofNearL${suf}`, base: [-5.55, -0.22, -1.05], away: [-0.85, 0.22], phase: 0.4, turn: 0.16, bob: 0.16, roll: 0.048, baseTilt: 0.068 },
    // Mid-left background floating boat-roof shifted cleanly clear of Umm Karim's elbow in Shot 1!
    { model: `roofFarL${suf}`, base: [-5.65, -0.35, -7.2], away: [-1.05, -0.75], phase: 1.9, turn: -0.26, bob: 0.22, roll: 0.065, baseTilt: 0.095 },
    // Center-back tilted boat-roof riding slightly higher so it clearly floats over the sea behind the washing line even in narrow 390x844 portrait!
    { model: `roofMidBack${suf}`, base: [-1.15, 0.15, -7.6], away: [-0.45, -1.05], phase: 2.5, turn: 0.34, bob: 0.24, roll: 0.072, baseTilt: 0.12 },
    // Right-back tilted boat-roof clearly visible behind/beside the tank in both wide and tall!
    { model: `roofMidR${suf}`, base: [4.6, -0.25, -7.8], away: [1.0, -0.75], phase: 3.1, turn: -0.26, bob: 0.20, roll: 0.062, baseTilt: 0.095 },
    // Foreground-right lower drifting boat-roof hovering over the deep cobalt void.
    { model: `roofNearR${suf}`, base: [6.4, -1.55, 1.4], away: [0.9, 0.55], phase: 4.5, turn: 0.30, bob: 0.18, roll: 0.055, baseTilt: 0.085 },
    // Far-right background boat-roof drifting out into the abyss.
    { model: `roofFarR${suf}`, base: [9.4, -1.75, -3.4], away: [1.2, -0.45], phase: 5.3, turn: -0.18, bob: 0.22, roll: 0.068, baseTilt: 0.09 },
    // Lower foreground tilted boat-roof floating in the deep abyss right beneath her detached front parapet (visible in portrait s0_t & s2_t!).
    { model: `roofFrontLow${suf}`, base: [0.85, -3.15, 3.6], away: [0.45, 0.85], phase: 0.9, turn: -0.32, bob: 0.18, roll: 0.068, baseTilt: 0.11 },
  ];
  return configs.map(({ model, base, away, phase, turn, bob, roll, baseTilt }) => {
    const push = drift * 0.55 + spread;
    const x = base[0] + away[0] * push;
    const y = base[1] + sin(s * 0.85 + phase) * bob * fade;
    const z = base[2] + away[1] * push;
    const tip = baseTilt + sin(s * 0.72 + phase + 0.9) * roll * fade;
    const heading = phase + s * 0.07 * fade;
    return { model, at: [x, y, z], turn: turn + sin(s * 0.4 + phase) * 0.03 * fade, tip, heading };
  });
}

function nearLeftRoofAt(t: number, spread = 0, lit = true): Thing {
  return driftingRoofs(t, spread, lit)[0]!;
}

function shuttersAt(t: number, activity: number, closedGap = 0.0, spread = 0, litWindow = activity > 0.05): Thing[] {
  const s = Math.min(t, 42);
  const bang = (phase: number, speed: number): number => {
    const wave = 0.5 + 0.5 * sin(s * speed + phase);
    const open = 0.24 + 0.88 * (wave * (0.76 + 0.24 * sin(s * (speed * 0.5) + phase)));
    return closedGap + activity * open;
  };
  const { z0, z1, y0 } = HUT_WIN;
  const winMidZ = (z0 + z1) / 2;
  const hx = HUT_BOUNDS.x[1] + 0.032;
  const openH1 = bang(-0.6, 6.0);
  const openH2 = bang(-0.2, 5.8);

  const nr = nearLeftRoofAt(t, spread, litWindow);
  const nt = nr.turn ?? 0;
  const [nc, ns] = [cos(nt), sin(nt)];
  const onNear = (lx: number, ly: number, lz: number): V3 => [
    nr.at[0] + lx * nc + lz * ns,
    nr.at[1] + ly,
    nr.at[2] - lx * ns + lz * nc,
  ];
  const openN1 = bang(-0.4, 6.4);
  const openN2 = bang(0.1, 6.2);

  return [
    { model: litWindow ? "hutPaneLit" : "hutPaneDim", at: [HUT_BOUNDS.x[1] + 0.004, y0 + 0.02, winMidZ] },
    { model: litWindow ? "neighPaneLit" : "neighPaneDim", at: onNear(0.342, 0.44, -0.28), turn: nt },
    { model: "hutShutterA", at: [hx, y0, z0], turn: -PI / 2 + openH1 },
    { model: "hutShutterB", at: [hx, y0, z1], turn: -PI / 2 - openH2 },
    { model: "neighShutterA", at: onNear(0.372, 0.42, -0.66), turn: nt - PI / 2 + openN1 },
    { model: "neighShutterB", at: onNear(0.372, 0.42, 0.10), turn: nt - PI / 2 - openN2 },
  ];
}

/** Hands tucked cleanly inside Umm Karim's torso/skirt centerline so street-model carried props stay 100% occluded from ALL angles (rear & side profile!). */
function quietHands(place: Place): Partial<Record<1 | -1, HandPlace>> {
  const [c, s] = [cos(place.heading), sin(place.heading)];
  const pt = (side: number, up: number, fwd: number): V3 => [
    place.x + (side * c + fwd * s),
    place.y + up,
    place.z + (-side * s + fwd * c),
  ];
  return {
    1: hand(place, 1, pt(0.02, 0.58, 0.0), [0.0, -1.0, 0.0], [-0.92, 0.0, -0.38]),
    [-1]: hand(place, -1, pt(-0.02, 0.58, 0.0), [0.0, -1.0, 0.0], [-0.92, 0.0, -0.38]),
  };
}

function tankThings(showWater: boolean): Thing[] {
  const base: Thing = { model: "tank", at: TANK_AT, tip: TANK_LEAN, heading: TANK_LEAN_HEADING, turn: TANK_TURN };
  if (!showWater) return [base];
  return [
    base,
    { model: "tankWater", at: TANK_AT, tip: TANK_LEAN, heading: TANK_LEAN_HEADING, turn: TANK_TURN },
    { model: "tankPuddle", at: [TANK_AT[0] - 0.12, 0, TANK_AT[2] + 0.18] },
  ];
}

// ---------- Cutscene Timing & Helper Exports (for unit tests) ----------

export function shutterBeat(t: number): { activity: number; looking: number } {
  const look1 = ramp(2.1, 3.0, t) * (1 - ramp(4.4, 5.2, t));
  const look2 = ramp(6.1, 7.0, t);
  const looking = Math.max(look1, look2);
  const stop1 = ramp(2.45, 2.75, t) * (1 - ramp(4.75, 5.15, t));
  const stop2 = ramp(6.45, 6.75, t);
  const activity = Math.max(0, 1 - Math.max(stop1, stop2));
  return { activity, looking };
}

// ---------- The 4 Shots ----------

const SHOTS: readonly Shot[] = [
  // Shot 0: "She's on the roof, taking in the washing. It isn't hers. And all the roofs have come loose, like boats."
  (t, tall) => {
    const s = Math.min(t, 42);
    const swayFade = 1 - ramp(38, 44, t);
    const lift = ramp(0.4, 1.8, t);
    const lower = ramp(2.4, 4.3, t);
    const nextReach = ramp(5.0, 6.6, t);

    const pinPt = lineAt(0.52);
    const basketTop: V3 = [BASKET_AT[0], BASKET_AT[1] + 0.42, BASKET_AT[2]];
    const nextPinPt = lineAt(0.66);

    // Smooth turn slightly toward the basket as she lowers the gathered garment — keeps arms natural & street props completely hidden behind her torso & pale cloth!
    const heading = UMM_WASH.heading + 0.34 * lower * (1 - nextReach);
    const washPlace: Place = { ...UMM_WASH, heading };

    // Smooth continuous path carrying the unfamiliar pale shirt straight from its clothespeg down into the woven basket (zero jumps!).
    const clothStart: V3 = [pinPt[0], pinPt[1] - 0.02 * lift, pinPt[2]];
    const clothEnd: V3 = [BASKET_AT[0] - 0.06, basketTop[1] + 0.18, BASKET_AT[2] - 0.04];
    const clothAt: V3 = between(clothStart, clothEnd, lower);
    const clothTip = lower * 0.58 + (1 - lower) * sin(s * 2.1) * 0.08 * swayFade;

    // Left hand stays cleanly tucked at her front waist (`quietHands` orientation -> ZERO blue lump by her cheek or elbow!).
    const qL = quietHands(washPlace)[1]!;
    // Right hand reaches smoothly upward directly behind the hanging white shirt (`clothAt`), then lowers it tight across her front
    // with fingers tucked inward (`[-0.86, 0.18, -0.48]`) so her street bag stays 100% occluded behind her dress & the white garment!
    const qR = quietHands(washPlace)[-1]!;
    const reachUpR: HandPlace = hand(washPlace, -1, [clothStart[0] + 0.02, clothStart[1] - 0.14, clothStart[2] + 0.08], [-0.32, 0.86, 0.38], [-0.78, 0.10, -0.60]);
    const lowerR: HandPlace = hand(washPlace, -1, [clothEnd[0] - 0.15, clothEnd[1] + 0.12, clothEnd[2] - 0.02], [-0.86, 0.18, -0.48], [-0.25, -0.88, -0.40]);
    const reachNextR: HandPlace = hand(washPlace, -1, [nextPinPt[0] - 0.12, nextPinPt[1] - 0.16, nextPinPt[2] + 0.10], [-0.30, 0.86, 0.38], [-0.78, 0.10, -0.60]);
    const handR = t < 2.4
      ? moved(qR, reachUpR, lift)
      : t < 5.0
        ? moved(reachUpR, lowerR, lower)
        : moved(lowerR, reachNextR, nextReach);

    const sway = (phase: number): number => (0.10 + 0.07 * sin(s * 2.3 + phase)) * swayFade;
    const clothes: Thing[] = [
      { model: "clothShirt1", at: lineAt(0.18), tip: sway(0.2), heading: 0.15 },
      ...(lower < 0.96 ? [{ model: "clothTaken", at: clothAt, tip: clothTip, heading: 0.22, turn: lower * 0.30 }] : []),
      { model: "clothSheet", at: lineAt(0.70), tip: sway(1.7), heading: -0.1 },
      { model: "clothTrousers", at: lineAt(0.89), tip: sway(2.9), heading: 0.12 },
    ];

    const lookAtTarget: V3 = t < 2.4 ? pinPt : t < 5.0 ? between(pinPt, basketTop, lower) : between(basketTop, nextPinPt, nextReach);

    return {
      ...DREAMT,
      camera: glide(
        shot(tall ? [-0.30, 3.85, 8.15] : [-1.10, 3.75, 7.35], [tall ? 0.55 : 0.45, tall ? 1.05 : 1.30, -2.05], tall ? 52 : 52),
        shot(tall ? [-0.08, 3.55, 7.45] : [-0.62, 3.45, 6.65], [tall ? 0.62 : 0.52, tall ? 1.12 : 1.38, -2.15], tall ? 50 : 50),
        12,
        t,
      ),
      cast: {
        umm_karim: act("umm_karim", t, {
          at: UMM_WASH,
          heading: washPlace.heading,
          rest: "act",
          bow: 0.06 + 0.16 * lower * (1 - nextReach),
          hands: { 1: qL, [-1]: handR },
          watch: lookAtTarget,
        }),
      },
      things: [
        ...driftingRoofs(t, 0, true),
        ...shuttersAt(t, 0.14, 0.16, 0, true),
        ...tankThings(false),
        { model: "basket", at: BASKET_AT, turn: -0.3 },
        ...clothes,
      ],
    };
  },

  // Shot 1: "Shutters bang, and behind every one somebody's crying. She turns round to look, and they stop. Every time, they stop."
  (t, tall) => {
    const { activity, looking } = shutterBeat(t);
    const hutWinCentre: V3 = [HUT_BOUNDS.x[1], mix(HUT_WIN.y0, HUT_WIN.y1, 0.55), mix(HUT_WIN.z0, HUT_WIN.z1, 0.5)];
    const lineLook: V3 = [0.65, 1.50, -2.05];

    const heading = mix(PI - 0.20, PI + 1.32, looking);
    const place: Place = { ...UMM_TURN_POS, heading, scale: UMM_SCALE };
    const watch = between(lineLook, hutWinCentre, ramp(0.05, 0.85, looking));

    const s = Math.min(t, 42);
    const swayFade = 1 - ramp(38, 44, t);
    const sway = (phase: number): number => (0.09 + 0.06 * sin(s * 2.1 + phase)) * swayFade;

    return {
      ...DREAMT,
      // Wide & portrait framed so banging shutters, Umm Karim, AND her basket all sit cleanly inside frame & above the dialogue band!
      camera: glide(
        shot(tall ? [2.40, 1.72, 3.40] : [2.52, 1.48, 2.28], [tall ? -1.32 : -1.42, tall ? 1.15 : 1.00, -1.55], tall ? 54 : 50),
        shot(tall ? [2.18, 1.66, 3.08] : [2.28, 1.44, 1.98], [tall ? -1.35 : -1.45, tall ? 1.18 : 1.04, -1.58], tall ? 52 : 48),
        10,
        t,
      ),
      cast: {
        umm_karim: act("umm_karim", t, {
          at: UMM_TURN_POS,
          heading: place.heading,
          rest: "act",
          hands: quietHands(place),
          bow: 0.04,
          watch,
        }),
      },
      things: [
        ...driftingRoofs(t, 0.12, activity > 0.05),
        ...shuttersAt(t, activity, 0.0, 0.12, activity > 0.05),
        ...tankThings(false),
        { model: "basket", at: BASKET_AT, turn: -0.3 },
        { model: "clothSheet", at: lineAt(0.68), tip: sway(1.2), heading: -0.1 },
        { model: "clothTrousers", at: lineAt(0.89), tip: sway(2.5), heading: 0.1 },
      ],
    };
  },

  // Shot 2: "Is anybody up there with her?"
  // Eerie high wide drifting shot across the empty roof, bare washing line, ALL shutters dark & shut, drifting boat-roofs, red moon & tank shadow.
  (t, tall) => {
    const spread = 0.72 + 0.45 * ramp(0, 12, t);
    const heading = mix(PI + 0.72, PI + 0.20, ramp(1.5, 6.5, t));
    const place: Place = { ...UMM_ALONE_POS, heading, scale: UMM_SCALE };
    const watchFar: V3 = between([-6.5, 1.2, -3.5], [1.6, 2.2, -4.0], ramp(1.8, 7.0, t));
    return {
      ...DREAMT,
      camera: glide(
        shot(tall ? [-1.55, 3.95, 7.85] : [-2.95, 3.45, 5.85], [tall ? 0.55 : 0.65, tall ? 1.28 : 1.72, -1.75], tall ? 52 : 50),
        shot(tall ? [-1.05, 3.65, 7.25] : [-1.95, 3.18, 5.25], [tall ? 0.65 : 0.85, tall ? 1.38 : 1.80, -1.85], tall ? 50 : 48),
        12,
        t,
      ),
      cast: {
        umm_karim: act("umm_karim", t, {
          at: UMM_ALONE_POS,
          heading: place.heading,
          rest: "act",
          hands: quietHands(place),
          watch: watchFar,
        }),
      },
      things: [
        // ALL neighbour roofs dark & shuttered (zero stray yellow windows anywhere in Shot 2!).
        ...driftingRoofs(t, spread, false),
        ...shuttersAt(t, 0, 0.0, spread, false),
        ...tankThings(false),
        { model: "tankShadow", at: [TANK_AT[0], 0, TANK_AT[2]] },
        { model: "basket", at: BASKET_AT, turn: -0.3 },
      ],
    };
  },

  // Shot 3: "The water tank. Fat old thing on legs. It heard all of it, and it never said a word, and it's full, son. Up to the lid."
  // True dramatic LOW-ANGLE UPWARD reveal (`eye.y ≈ 0.92 m`, pitched UP toward the monumental 4.4 m leaning water tank & red moon!),
  // keeping Umm Karim's full figure (feet to scarf!) + basket cleanly above the bottom dialogue zone (`y > -0.55`) in BOTH wide & tall!
  (t, tall) => {
    const rimWatch: V3 = [TANK_AT[0] - 0.15, 3.92, TANK_AT[2] + 0.15];
    const headTurn = ramp(0.4, 2.8, t);
    const toTank = atan2(TANK_AT[0] - UMM_TANK_POS.x, TANK_AT[2] - UMM_TANK_POS.z);
    const heading = mix(toTank - 0.22, toTank, headTurn);
    const place: Place = { ...UMM_TANK_POS, heading, scale: UMM_SCALE };

    return {
      ...DREAMT,
      // Dramatic low-angle waist-height eye (`y = 0.92..1.00`, ~2.5 m LOWER than Shot 2!) pitched UPWARD toward the leaning tower & unobstructed red moon!
      camera: glide(
        shot(tall ? [0.05, 0.94, 4.15] : [-1.65, 0.92, 3.95], [tall ? 1.55 : 1.62, tall ? 1.70 : 1.56, -1.62], tall ? 52 : 56),
        shot(tall ? [0.18, 1.00, 3.80] : [-1.45, 0.96, 3.62], [tall ? 1.62 : 1.68, tall ? 1.76 : 1.60, -1.66], tall ? 50 : 54),
        11,
        t,
      ),
      cast: {
        umm_karim: act("umm_karim", t, {
          at: UMM_TANK_POS,
          heading: place.heading,
          rest: "act",
          hands: quietHands(place),
          bow: -0.05,
          watch: rimWatch,
        }),
      },
      things: [
        ...driftingRoofs(t, 0.85, false),
        ...shuttersAt(t, 0, 0.0, 0.85, false),
        ...tankThings(true),
        { model: "tankShadow", at: [TANK_AT[0], 0, TANK_AT[2]] },
        { model: "basket", at: [0.22, 0, -1.42], turn: -0.3 },
      ],
    };
  },
];

// ---------- Exported Dream Cutscene ----------

export const dream: DreamCutscene = {
  shots: SHOTS,
  room,
  things: {
    tank: rooftopTank,
    tankWater: tankWaterOverlay,
    tankPuddle,
    tankShadow: tankFloorShadow,
    basket: laundryBasket,
    clothShirt1: () => garmentProp("shirt", "#c0b4d4"),
    clothTaken: () => garmentProp("shirt", "#d8dee6"),
    clothSheet: () => garmentProp("sheet", "#dde2e8"),
    clothTrousers: () => garmentProp("trousers", "#728ca8"),
    hutPaneLit: () => windowPaneProp(HUT_WIN.z1 - HUT_WIN.z0 - 0.06, HUT_WIN.y1 - HUT_WIN.y0 - 0.04, true),
    hutPaneDim: () => windowPaneProp(HUT_WIN.z1 - HUT_WIN.z0 - 0.06, HUT_WIN.y1 - HUT_WIN.y0 - 0.04, false),
    neighPaneLit: () => windowPaneProp(0.72, 0.82, true),
    neighPaneDim: () => windowPaneProp(0.72, 0.82, false),
    hutShutterA: () => shutterLeaf(1, (HUT_WIN.z1 - HUT_WIN.z0) / 2, HUT_WIN.y1 - HUT_WIN.y0, "#3f7a6b"),
    hutShutterB: () => shutterLeaf(-1, (HUT_WIN.z1 - HUT_WIN.z0) / 2, HUT_WIN.y1 - HUT_WIN.y0, "#3f7a6b"),
    neighShutterA: () => shutterLeaf(1, 0.38, 0.86, "#3d6a9c"),
    neighShutterB: () => shutterLeaf(-1, 0.38, 0.86, "#3d6a9c"),
    // Lit drifting neighbour roofs (Shot 0 & banging beats of Shot 1).
    roofNearL: () => neighbourRoof(11, 3.0, 2.8, "#4c496c", false, "+x", true),
    roofFarL: () => neighbourRoof(23, 3.4, 3.0, "#41466a", true, "+z", true),
    roofMidBack: () => neighbourRoof(29, 3.1, 2.8, "#47486c", true, "+z", true),
    roofMidR: () => neighbourRoof(37, 3.2, 2.9, "#48466a", true, "-x", true),
    roofNearR: () => neighbourRoof(53, 2.9, 2.6, "#3e4466", true, "-x", true),
    roofFarR: () => neighbourRoof(67, 3.1, 2.7, "#3a4062", true, "-x", true),
    roofFrontLow: () => neighbourRoof(79, 3.0, 2.6, "#383d5e", true, "+z", true),
    // Extinguished, shuttered drifting neighbour roofs (silent stopped beats & Shots 2 & 3).
    roofNearLDark: () => neighbourRoof(11, 3.0, 2.8, "#4c496c", false, "+x", false),
    roofFarLDark: () => neighbourRoof(23, 3.4, 3.0, "#41466a", true, "+z", false),
    roofMidBackDark: () => neighbourRoof(29, 3.1, 2.8, "#47486c", true, "+z", false),
    roofMidRDark: () => neighbourRoof(37, 3.2, 2.9, "#48466a", true, "-x", false),
    roofNearRDark: () => neighbourRoof(53, 2.9, 2.6, "#3e4466", true, "-x", false),
    roofFarRDark: () => neighbourRoof(67, 3.1, 2.7, "#3a4062", true, "-x", false),
    roofFrontLowDark: () => neighbourRoof(79, 3.0, 2.6, "#383d5e", true, "+z", false),
  },
  models: [
    { name: "rooftop-tank", build: rooftopTank },
  ],
};
