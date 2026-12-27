import { act, between, glide, mix, ramp, shot, type V3 } from "../ending";
import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, random, scale, Skin, type Vec3 } from "../mesh";
import type { Place } from "../pose";
import { limb, merge, type P3, smoothstep } from "../sdf";
import { strideLength } from "../steps";
import type { Elsewhere } from "../view";
import { type DreamCutscene, DREAMT, light, type Shot, solid, stamp, type Thing, workshop } from "./shared";

/**
 * Salma's dream (stairwell): an immense circular stone clock tower whose walls are covered in blank-faced clocks
 * all pointing almost straight up to twelve. A broken cantilevered dark-stone stair winds down past the smooth
 * creeping silhouette shadow of a great cracked bronze bell knocking faster and faster on a glowing plain round
 * glass disc, where five varied faceless watchers turn and tilt their heads upward to stare right at her.
 */

const { PI, sin, cos, atan2, hypot } = Math;
const TAU = PI * 2;
const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A quad oriented to face `towards`. */
function faceQuad(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, towards: Vec3, look: Look): void {
  const n = cross(sub3(c, a), sub3(d, b));
  if (dot3(n, towards) >= 0) mesh.quad(a, b, c, d, look, norm(n));
  else mesh.quad(d, c, b, a, look, norm([-n[0], -n[1], -n[2]]));
}

/** A closed 6-sided stone prism between lower and upper 4-point rings (ordered around the ring). */
function prism(mesh: PaintMesh, low: readonly [Vec3, Vec3, Vec3, Vec3], top: readonly [Vec3, Vec3, Vec3, Vec3], look: Look, skipBottom = false): void {
  const named: Look = { ...look, id: look.id ?? mesh.freshId() };
  const mid: Vec3 = [0, 1, 2].map((k) => ([...low, ...top].reduce((s, p) => s + p[k]!, 0)) / 8) as unknown as Vec3;
  const side = (q: readonly [Vec3, Vec3, Vec3, Vec3]): void => {
    const c: Vec3 = [0, 1, 2].map((k) => (q[0][k]! + q[1][k]! + q[2][k]! + q[3][k]!) / 4) as unknown as Vec3;
    faceQuad(mesh, q[0], q[1], q[2], q[3], sub3(c, mid), named);
  };
  if (!skipBottom) side(low);
  side(top);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    side([low[i]!, low[j]!, top[j]!, top[i]!]);
  }
}

// ============================================================================
// Hero Prop 1: Great Cracked Bronze Tower Bell (264.1 x 280.0 x 264.1 cm)
// Measured from docs/campaign/reference/views/tower-bell/{front,side}.jpg & parts.json
// ============================================================================

const BELL_OUTER_CM: readonly (readonly [number, number])[] = [
  [132.05, 16.8], [132.05, 18.6], [131.6, 20.5], [131.1, 22.5], [131.6, 25.5], [130.9, 28.0],
  [129.3, 30.8], [127.4, 34.0], [124.1, 40.0], [118.2, 46.8], [113.2, 50.8],
  [113.5, 52.0], [111.4, 53.5], [110.2, 54.8], [111.1, 56.2], [108.4, 58.0],
  [104.5, 61.5], [101.3, 65.0], [96.8, 72.5], [93.5, 80.0], [89.8, 90.0],
  [86.8, 100.0], [83.2, 115.0], [80.7, 130.0], [79.0, 150.0], [77.9, 170.0],
  [79.2, 172.4], [77.4, 174.8], [77.2, 177.0], [78.6, 179.0], [77.0, 181.4],
  [76.8, 191.0], [76.5, 200.0],
  [77.8, 202.0], [76.0, 204.2], [75.8, 206.0], [77.0, 207.8], [74.9, 209.8],
  [71.9, 215.0], [67.8, 219.0], [63.0, 222.0], [56.8, 225.2], [49.9, 228.0],
  [41.5, 230.5], [38.2, 232.0], [36.5, 233.2], [0, 233.5],
];

function bellRadiusCm(up: number): number {
  for (let i = 0; i < BELL_OUTER_CM.length - 1; i++) {
    const [r0, y0] = BELL_OUTER_CM[i]!;
    const [r1, y1] = BELL_OUTER_CM[i + 1]!;
    if (up >= y0 && up <= y1) return r0 + ((r1 - r0) * (up - y0)) / (y1 - y0 || 1);
  }
  return BELL_OUTER_CM[0]![0];
}

function sweepCannonLoop(
  mesh: PaintMesh,
  angle: number,
  pts: readonly (readonly [r: number, up: number, hr: number, ht: number])[],
  look: Look,
): void {
  const [ca, sa] = [cos(angle), sin(angle)];
  const named: Look = { map: FINE_STROKES, ...look, id: look.id ?? mesh.freshId() };
  const oct: readonly (readonly [number, number])[] = [
    [1, 0.42], [0.42, 1], [-0.42, 1], [-1, 0.42], [-1, -0.42], [-0.42, -1], [0.42, -1], [1, -0.42],
  ];
  const rings: Vec3[][] = [];
  const norms: Vec3[][] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)]!;
    const next = pts[Math.min(pts.length - 1, i + 1)]!;
    const [r, up, hr, ht] = pts[i]!;
    let [dr, dy] = [next[0] - prev[0], next[1] - prev[1]];
    const len = hypot(dr, dy) || 1;
    dr /= len;
    dy /= len;
    const [nr, ny] = [dy, -dr];
    const ring: Vec3[] = [];
    const nring: Vec3[] = [];
    for (const [on, ot] of oct) {
      const rr = (r + nr * on * hr) / 100;
      const yy = (up + ny * on * hr) / 100;
      const tt = (ot * ht) / 100;
      ring.push([ca * rr - sa * tt, yy, sa * rr + ca * tt]);
      nring.push(norm([ca * (nr * on) - sa * ot, ny * on, sa * (nr * on) + ca * ot]));
    }
    rings.push(ring);
    norms.push(nring);
  }
  const nSides = oct.length;
  for (let i = 0; i < rings.length - 1; i++) {
    const [r0, r1, n0, n1] = [rings[i]!, rings[i + 1]!, norms[i]!, norms[i + 1]!];
    for (let s = 0; s < nSides; s++) {
      const sn = (s + 1) % nSides;
      mesh.tri(r0[s]!, r1[s]!, r1[sn]!, n0[s]!, n1[s]!, n1[sn]!, named);
      mesh.tri(r0[s]!, r1[sn]!, r0[sn]!, n0[s]!, n1[sn]!, n0[sn]!, named);
    }
  }
  const cap = (ring: Vec3[], flip: boolean): void => {
    const c: Vec3 = [0, 1, 2].map((k) => ring.reduce((s, p) => s + p[k]!, 0) / ring.length) as unknown as Vec3;
    for (let s = 0; s < nSides; s++) {
      const [a, b] = [ring[s]!, ring[(s + 1) % nSides]!];
      const n = norm(cross(sub3(a, c), sub3(b, c)));
      if (flip) mesh.tri(c, b, a, [-n[0], -n[1], -n[2]], [-n[0], -n[1], -n[2]], [-n[0], -n[1], -n[2]], named);
      else mesh.tri(c, a, b, n, n, n, named);
    }
  };
  cap(rings[0]!, true);
  cap(rings[rings.length - 1]!, false);
}

/**
 * Great cracked bronze tower bell (264.1 x 280.0 x 264.1 cm).
 * Built to docs/campaign/reference/views/tower-bell/parts.json: unified dark patinated bronze across body,
 * shoulder, and 4-loop crown cannons, twin raised moulding rings, iron clapper to up=0, and blended molten fracture.
 */
export function towerBell(): PaintMesh {
  const mesh = new PaintMesh();
  const toM = (profile: readonly (readonly [number, number])[]): [number, number][] => profile.map(([r, y]) => [r / 100, y / 100]);

  const bronzeLip: Look = { color: hex("#433529"), map: FINE_STROKES, id: mesh.freshId() };
  const bronze: Look = { color: hex("#392d23"), map: FINE_STROKES, id: mesh.freshId() };
  const bronzeShoulder: Look = { color: hex("#45372b"), map: FINE_STROKES, id: mesh.freshId() };
  const bronzeCrown: Look = { color: hex("#423428"), map: FINE_STROKES, id: mesh.freshId() };
  const bronzeRim: Look = { color: hex("#524132"), map: FINE_STROKES, id: mesh.freshId() };
  const bronzeDark: Look = { color: hex("#221a15"), map: FINE_STROKES, id: mesh.freshId() };
  const iron: Look = { color: hex("#241e1d"), map: FINE_STROKES, id: mesh.freshId() };

  const lipIdx = BELL_OUTER_CM.findIndex(([, y]) => y >= 50.8);
  const shIdx = BELL_OUTER_CM.findIndex(([, y]) => y >= 200);
  const lipOuter: [number, number][] = [[116.0, 16.8], ...BELL_OUTER_CM.slice(0, lipIdx + 1).map(([r, y]): [number, number] => [r, y])];
  const midOuter: [number, number][] = BELL_OUTER_CM.slice(lipIdx, shIdx + 1).map(([r, y]): [number, number] => [r, y]);
  const topOuter: [number, number][] = BELL_OUTER_CM.slice(shIdx).map(([r, y]): [number, number] => [r, y]);
  mesh.lathe(0, 0, 0, toM(lipOuter), bronzeLip, 44);
  mesh.lathe(0, 0, 0, toM(midOuter), bronze, 44);
  mesh.lathe(0, 0, 0, toM(topOuter), bronzeShoulder, 44);

  const innerProfile: readonly (readonly [number, number])[] = [
    [0, 224.0], [36, 222.5], [58, 215.0], [66, 198.0], [69, 165.0], [75, 115.0], [92, 62.0], [112, 26.0], [116.0, 16.8],
  ];
  mesh.lathe(0, 0, 0, toM(innerProfile), bronzeDark, 32);

  const ringBand = (up0: number, up1: number, pad: number): void => {
    const r0 = bellRadiusCm(up0) + pad;
    const r1 = bellRadiusCm(up1) + pad;
    const rm = Math.max(r0, r1) + 0.45;
    const um = (up0 + up1) / 2;
    mesh.lathe(0, 0, 0, toM([[r0 - 0.5, up0], [rm, um], [r1 - 0.5, up1]]), bronzeRim, 44);
  };
  ringBand(51.4, 53.0, 0.2);
  ringBand(55.4, 57.0, 0.2);
  ringBand(171.6, 173.4, 0.18);
  ringBand(178.2, 180.0, 0.18);
  ringBand(201.2, 203.0, 0.18);
  ringBand(207.0, 208.8, 0.18);

  const clapperProfile: readonly (readonly [number, number])[] = [
    [0, 0], [6.2, 1.0], [8.9, 2.0], [13.3, 5.0], [17.7, 10.0], [20.5, 15.0],
    [21.4, 17.0], [20.8, 20.5], [19.0, 24.5], [14.2, 29.0], [8.2, 34.0],
    [6.0, 44.0], [5.5, 185.0], [5.5, 223.0], [0, 223.8],
  ];
  mesh.lathe(0, 0, 0, toM(clapperProfile), iron, 24);

  const stemProfile: readonly (readonly [number, number])[] = [
    [22.5, 231.0], [19.5, 233.2], [16.5, 235.5], [12.6, 240.0], [10.8, 245.5],
    [10.2, 250.5], [9.8, 258.0], [10.6, 264.0], [12.2, 270.0], [12.0, 274.5],
    [9.6, 277.0], [6.0, 278.8], [2.4, 279.7], [0, 280.0],
  ];
  mesh.lathe(0, 0, 0, toM(stemProfile), bronzeCrown, 20);

  const loopPath: readonly (readonly [number, number, number, number])[] = [
    [29.8, 230.0, 7.9, 6.2],
    [29.8, 235.0, 7.6, 5.8],
    [30.2, 240.0, 7.2, 5.6],
    [32.0, 246.0, 7.4, 5.6],
    [33.8, 250.5, 7.6, 5.6],
    [35.4, 256.0, 7.7, 5.6],
    [35.8, 260.2, 7.7, 5.8],
    [35.1, 264.0, 7.4, 5.8],
    [31.4, 267.1, 6.6, 5.8],
    [24.5, 267.9, 6.3, 5.7],
    [16.0, 267.9, 6.2, 5.5],
    [5.0, 267.8, 5.8, 5.2],
  ];
  for (let k = 0; k < 4; k++) sweepCannonLoop(mesh, (k * PI) / 2, loopPath, bronzeCrown);

  // Softly blended deep bronze fracture (narrower warm-bronze lip around waist rings 51..58 so it melts cleanly into the bronze!)
  const crackPts: readonly (readonly [up: number, side: number, wLip: number, wGlow: number])[] = [
    [16.8, 9.2, 2.5, 1.25],
    [21.0, 7.2, 2.8, 1.55],
    [26.5, 8.1, 2.7, 1.5],
    [32.0, 5.0, 3.2, 1.95],
    [37.5, 5.8, 3.1, 1.85],
    [44.0, 2.2, 3.5, 2.3],
    [51.0, 2.9, 3.0, 2.15],
    [54.8, 0.8, 3.2, 2.35],
    [58.5, -1.6, 4.0, 2.95],
    [65.5, -1.0, 4.3, 3.2],
    [73.0, -5.8, 4.7, 3.55],
    [81.0, -7.2, 4.4, 3.2],
    [89.0, -6.4, 4.0, 2.7],
    [97.5, -10.4, 3.7, 2.25],
    [106.0, -10.0, 3.2, 1.8],
    [114.5, -13.2, 2.7, 1.4],
    [123.0, -12.4, 2.1, 1.0],
    [131.5, -14.8, 1.6, 0.68],
    [139.0, -14.2, 1.1, 0.4],
    [146.5, -15.8, 0.65, 0.2],
    [152.0, -16.0, 0.24, 0.06],
  ];
  const onFront = (up: number, side: number, lift: number): Vec3 => {
    const safeLift = up < 28 ? Math.min(lift, 0.24 * (lift / 0.78)) : lift;
    const r = bellRadiusCm(up) + safeLift;
    const f = Math.min(132.05, Math.sqrt(Math.max(1, r * r - side * side)));
    return [side / 100, up / 100, f / 100];
  };
  const ribbon = (halfAt: (row: (typeof crackPts)[number]) => number, lift: number, look: Look): void => {
    const named: Look = { map: FINE_STROKES, ...look, id: look.id ?? mesh.freshId() };
    for (let i = 0; i < crackPts.length - 1; i++) {
      const [a, b] = [crackPts[i]!, crackPts[i + 1]!];
      const [ha, hb] = [halfAt(a), halfAt(b)];
      const [al, ar] = [onFront(a[0], a[1] - ha, lift), onFront(a[0], a[1] + ha, lift)];
      const [bl, br] = [onFront(b[0], b[1] - hb, lift), onFront(b[0], b[1] + hb, lift)];
      faceQuad(mesh, al, ar, br, bl, [0, 0.15, 1], named);
    }
  };
  // Warm dark-bronze scorched bezel -> deep burnt ember -> molten orange-amber -> glowing gold core
  ribbon((r) => r[2], 0.22, { color: hex("#32251c") });
  ribbon((r) => r[3] * 1.1, 0.42, { color: hex("#c94c12"), glow: 1.4 });
  ribbon((r) => r[3] * 0.74, 0.58, { color: hex("#ff7f1e"), glow: 2.0 });
  ribbon((r) => r[3] * 0.34, 0.74, { color: hex("#ffcb4c"), glow: 2.5 });

  const lip = crackPts[0]!;
  const lipF = Math.sqrt(Math.max(1, 131.6 * 131.6 - lip[1] * lip[1]));
  const notchLook: Look = { color: hex("#ff8820"), glow: 1.9, map: FINE_STROKES, id: mesh.freshId() };
  mesh.box(lip[1] / 100, 0.168, (lipF - 4.8) / 100, 0.032, 0.01, 0.09, notchLook, "");

  return mesh;
}

/** Molten-amber heart flare seated strictly inside the central fracture (pulses brightly on each bell strike!). */
function bellCrackFlare(): PaintMesh {
  const mesh = new PaintMesh();
  const flarePts: readonly (readonly [up: number, side: number, hw: number])[] = [
    [46.0, 2.4, 0.85], [52.0, 2.4, 1.05], [58.5, -1.6, 1.35], [65.5, -1.0, 1.5],
    [73.0, -5.8, 1.65], [81.0, -7.2, 1.45], [89.0, -6.4, 1.15], [97.5, -10.4, 0.85], [106.0, -10.0, 0.5],
  ];
  const onFront = (up: number, side: number): Vec3 => {
    const r = bellRadiusCm(up) + 0.82;
    const f = Math.sqrt(Math.max(1, r * r - side * side));
    return [side / 100, up / 100, f / 100];
  };
  const look: Look = { color: hex("#ffae32"), glow: 2.4, map: FINE_STROKES, id: mesh.freshId() };
  for (let i = 0; i < flarePts.length - 1; i++) {
    const [a, b] = [flarePts[i]!, flarePts[i + 1]!];
    faceQuad(mesh, onFront(a[0], a[1] - a[2]), onFront(a[0], a[1] + a[2]), onFront(b[0], b[1] + b[2]), onFront(b[0], b[1] - b[2]), [0, 0.15, 1], look);
  }
  return mesh;
}

/** Swinging forged-iron clapper peeking cleanly inside the lifted bell mouth during peak tolling strikes (never clipping the outer shell!). */
function bellStrikeClapper(): PaintMesh {
  const mesh = new PaintMesh();
  const iron: Look = { color: hex("#262022"), map: FINE_STROKES, id: mesh.freshId() };
  // Pivoted high inside crown (0, 2.0, 0), hanging cleanly inside the bronze sound-bow mouth
  const prof: readonly (readonly [number, number])[] = [
    [0, 0.02], [0.11, 0.06], [0.18, 0.14], [0.19, 0.22], [0.14, 0.3], [0.06, 0.38], [0.048, 1.9], [0, 1.95],
  ];
  mesh.lathe(0, 0, 0, prof, iron, 20);
  return mesh;
}

// ============================================================================
// Hero Prop 2: Blank-Faced Wall Clock (90 cm diameter x 18 cm deep, vintage moulded rim)
// ============================================================================

export function wallClock(withHands = true, minuteAngle = 0.22, hourAngle = 0.46): PaintMesh {
  const mesh = new PaintMesh();
  const R = 45.0;
  const cy = R;
  const segs = 44;
  const caseDark: Look = { color: hex("#262235"), map: FINE_STROKES, id: mesh.freshId() };
  const caseLook: Look = { color: hex("#3b344a"), map: FINE_STROKES, id: mesh.freshId() };
  const rimLook: Look = { color: hex("#524861"), map: FINE_STROKES, id: mesh.freshId() };
  const brassRim: Look = { color: hex("#8f7447"), map: FINE_STROKES, id: mesh.freshId() };
  const faceOuter: Look = { color: hex("#92a49f"), map: FINE_STROKES, id: mesh.freshId() };
  const faceMid: Look = { color: hex("#bec8be"), map: FINE_STROKES, id: mesh.freshId() };
  const faceCore: Look = { color: hex("#d3dcd0"), map: FINE_STROKES, id: mesh.freshId() };
  const handLook: Look = { color: hex("#171825"), map: FINE_STROKES, id: mesh.freshId() };

  const bezel: readonly (readonly [number, number])[] = [
    [0, -9.0], [41.6, -9.0], [43.8, -7.8], [45.0, -4.8], [45.0, -1.2], [43.4, 0.6],
    [44.4, 2.8], [43.8, 5.4], [41.8, 7.8], [39.4, 9.0], [37.4, 8.8], [36.4, 7.2], [35.4, 4.2],
  ];
  const pt = (r: number, a: number, f: number): Vec3 => [(cos(a) * r) / 100, (cy + sin(a) * r) / 100, f / 100];
  for (let i = 0; i < bezel.length - 1; i++) {
    const [r0, f0] = bezel[i]!;
    const [r1, f1] = bezel[i + 1]!;
    const look = i >= 9 ? brassRim : i >= 6 ? rimLook : i >= 3 ? caseLook : caseDark;
    for (let s = 0; s < segs; s++) {
      const [a0, a1] = [(s / segs) * TAU, ((s + 1) / segs) * TAU];
      const [p00, p10, p11, p01] = [pt(r0, a0, f0), pt(r0, a1, f0), pt(r1, a1, f1), pt(r1, a0, f1)];
      const midA = (a0 + a1) / 2;
      const [dr, df] = [r1 - r0, f1 - f0];
      const outN: Vec3 = [cos(midA) * df, sin(midA) * df, -dr];
      if (r0 === 0) mesh.tri(p00, p11, p01, [0, 0, -1], [0, 0, -1], [0, 0, -1], look);
      else faceQuad(mesh, p00, p10, p11, p01, outN, look);
    }
  }

  const fDial = 4.2;
  for (let s = 0; s < segs; s++) {
    const [a0, a1] = [(s / segs) * TAU, ((s + 1) / segs) * TAU];
    faceQuad(mesh, pt(35.4, a0, fDial), pt(35.4, a1, fDial), pt(31.2, a1, fDial + 0.14), pt(31.2, a0, fDial + 0.14), [0, 0, 1], faceOuter);
    faceQuad(mesh, pt(31.2, a0, fDial + 0.14), pt(31.2, a1, fDial + 0.14), pt(23.5, a1, fDial + 0.24), pt(23.5, a0, fDial + 0.24), [0, 0, 1], faceMid);
    mesh.tri(pt(0, 0, fDial + 0.3), pt(23.5, a0, fDial + 0.24), pt(23.5, a1, fDial + 0.24), [0, 0, 1], [0, 0, 1], [0, 0, 1], faceCore);
  }

  const hubSegs = 16;
  for (let s = 0; s < hubSegs; s++) {
    const [a0, a1] = [(s / hubSegs) * TAU, ((s + 1) / hubSegs) * TAU];
    const outN: Vec3 = [cos((a0 + a1) / 2), sin((a0 + a1) / 2), 0.35];
    faceQuad(mesh, pt(3.2, a0, fDial + 0.26), pt(3.2, a1, fDial + 0.26), pt(2.5, a1, fDial + 1.45), pt(2.5, a0, fDial + 1.45), outN, handLook);
    faceQuad(mesh, pt(2.5, a0, fDial + 1.45), pt(2.5, a1, fDial + 1.45), pt(1.9, a1, fDial + 1.55), pt(1.9, a0, fDial + 1.55), [0, 0, 1], handLook);
    faceQuad(mesh, pt(1.9, a0, fDial + 1.55), pt(1.9, a1, fDial + 1.55), pt(1.5, a1, fDial + 2.75), pt(1.5, a0, fDial + 2.75), outN, brassRim);
    mesh.tri(pt(0, 0, fDial + 2.95), pt(1.5, a0, fDial + 2.75), pt(1.5, a1, fDial + 2.75), [0, 0, 1], [0, 0, 1], [0, 0, 1], brassRim);
  }

  if (withHands) {
    addClockHand(mesh, 0, cy, fDial + 0.95, 22.0, 1.9, hourAngle, handLook);
    addClockHand(mesh, 0, cy, fDial + 1.65, 32.0, 1.4, minuteAngle, handLook);
  }
  return mesh;
}

function addClockHand(mesh: PaintMesh, cx: number, cy: number, fz: number, len: number, width: number, angle: number, look: Look): void {
  const [sa, ca] = [sin(angle), cos(angle)];
  const p = (u: number, v: number, z: number): Vec3 => [
    (cx + u * ca - v * sa) / 100,
    (cy + u * sa + v * ca) / 100,
    (fz + z) / 100,
  ];
  const stations: readonly (readonly [number, number])[] = [
    [-len * 0.24, 0.08],
    [-len * 0.16, width * 0.72],
    [-len * 0.05, width * 0.42],
    [0, width * 0.92],
    [len * 0.12, width * 0.58],
    [len * 0.68, width * 0.4],
    [len * 0.79, width * 0.96],
    [len * 0.89, width * 0.34],
    [len, 0.06],
  ];
  const thick = 0.5;
  for (let i = 0; i < stations.length - 1; i++) {
    const [v0, w0] = stations[i]!;
    const [v1, w1] = stations[i + 1]!;
    const [fl0, fr0, fl1, fr1] = [p(-w0, v0, thick), p(w0, v0, thick), p(-w1, v1, thick), p(w1, v1, thick)];
    const [bl0, br0, bl1, br1] = [p(-w0, v0, 0), p(w0, v0, 0), p(-w1, v1, 0), p(w1, v1, 0)];
    faceQuad(mesh, fl0, fr0, fr1, fl1, [0, 0, 1], look);
    faceQuad(mesh, bl0, bl1, br1, br0, [0, 0, -1], look);
    faceQuad(mesh, bl0, fl0, fl1, bl1, [-ca, -sa, 0], look);
    faceQuad(mesh, br0, br1, fr1, fr0, [ca, sa, 0], look);
  }
  const [vt, wt] = stations[0]!;
  faceQuad(mesh, p(-wt, vt, 0), p(wt, vt, 0), p(wt, vt, thick), p(-wt, vt, thick), [sa, -ca, 0], look);
  const [vn, wn] = stations[stations.length - 1]!;
  faceQuad(mesh, p(-wn, vn, 0), p(-wn, vn, thick), p(wn, vn, thick), p(wn, vn, 0), [-sa, ca, 0], look);
}

function animatedHand(lenCm: number, widthCm: number, zOffCm: number, scaleFactor: number): PaintMesh {
  const mesh = new PaintMesh();
  const handLook: Look = { color: hex("#151624"), map: FINE_STROKES, id: mesh.freshId() };
  addClockHand(mesh, 0, 0, zOffCm * scaleFactor, lenCm * scaleFactor, widthCm * scaleFactor, 0, handLook);
  return mesh;
}

// ============================================================================
// Circular Stone Clock-Tower Stairwell Geometry
// ============================================================================

const R_WALL = 6.4;
const R_DISC = 3.15;
const R_INNER = 4.68;
const R_WALK = 5.45;
const TOWER_TOP = 14.6;
const STAIR_TOP = 6.8;
const STAIR_BOT = 0.16;
const STAIR_STEPS = 54;
const THETA_START = -0.95;
const THETA_END = -8.35;
/** Bell crack faces WSW (-0.98 rad) so it blazes directly toward ALL 4 cameras including oblique Shot 2! */
const BELL_TURN = -0.98;
/** Smooth giant creeping bell shadow climbs the opposite ENE curved wall. */
const SHADOW_AZ = BELL_TURN + PI;

const polar = (r: number, theta: number, y: number): Vec3 => [sin(theta) * r, y, cos(theta) * r];

export function stairAt(s: number, r = R_WALK): { x: number; y: number; z: number; theta: number; heading: number } {
  const k = Math.max(0, Math.min(1, s));
  const theta = mix(THETA_START, THETA_END, k);
  const y = mix(STAIR_TOP, STAIR_BOT, k);
  const heading = theta - PI / 2;
  return { x: sin(theta) * r, y, z: cos(theta) * r, theta, heading };
}

// ============================================================================
// Faceless Watchers at the Base (ALL 5 facing Salma, tilted unmistakably UP with cold-teal rim glint!)
// ============================================================================

interface WatcherSpec {
  id: string;
  x: number;
  z: number;
  height: number;
  wide: number;
  kind: "mother" | "professor" | "seller" | "flank";
  coatHex: string;
  shawlHex: string;
  restYaw: number;
  turnStart: number;
}

// Salma stops solidly on the wide flared lower stone steps (s=0.935, y=0.59 m, r=3.74 m -> 100% unobstructed view of ALL 5 watchers + full bell!)
const STOP_POS = stairAt(0.935, 3.74);
export const SALMA_STOP_AT: V3 = [STOP_POS.x, STOP_POS.y, STOP_POS.z];
const SALMA_STOP_EYES: V3 = [SALMA_STOP_AT[0], SALMA_STOP_AT[1] + 1.51 * 0.92, SALMA_STOP_AT[2]];

// Wide-open unobstructed semi-circle of 5 distinct dark faceless watchers between Salma & the bell, facing & tilting UP toward her!
export const WATCHERS: readonly WatcherSpec[] = [
  { id: "flankL", x: -1.55, z: -3.22, height: 0.98, wide: 0.94, kind: "flank", coatHex: "#0b1326", shawlHex: "#152340", restYaw: 0.9, turnStart: 1.4 },
  // Mother: shorter (0.92x), soft draped headscarf & folded shawl, first to turn upward!
  { id: "mother", x: -0.96, z: -3.48, height: 0.92, wide: 1.0, kind: "mother", coatHex: "#0c152a", shawlHex: "#182848", restYaw: 0.55, turnStart: 0.4 },
  // The Professor: noticeably TALL & lanky (1.15x) in structured dark overcoat, second to turn!
  { id: "prof", x: -0.26, z: -3.62, height: 1.15, wide: 0.89, kind: "professor", coatHex: "#0a1122", shawlHex: "#13203d", restYaw: 0.2, turnStart: 0.8 },
  // Man who sold her the calculator: stockier broader shoulders (1.16x wide), shorter dark jacket + trousers!
  { id: "seller", x: 0.48, z: -3.58, height: 0.99, wide: 1.16, kind: "seller", coatHex: "#0b1428", shawlHex: "#162444", restYaw: -0.15, turnStart: 1.15 },
  { id: "flankR", x: 1.24, z: -3.36, height: 1.04, wide: 0.96, kind: "flank", coatHex: "#0b1326", shawlHex: "#14213e", restYaw: -0.48, turnStart: 1.6 },
];

const neckYOf = (h: number): number => 1.38 * h;

function watcherBody(spec: WatcherSpec): PaintMesh {
  const mesh = new PaintMesh();
  const { at, loft, clay } = workshop(mesh);
  const [h, w] = [spec.height, spec.wide];
  const coat: Look = { color: hex(spec.coatHex), id: mesh.freshId() };
  const top: Look = { color: hex(spec.shawlHex), id: mesh.freshId() };
  const handLook: Look = { color: hex("#131c32"), id: mesh.freshId() };
  const s = (v: number): number => v * w;
  const u = (v: number): number => v * h;
  const seg = (a: P3, b: P3): [P3, P3] => [at(s(a[0]), u(a[1]), a[2]) as P3, at(s(b[0]), u(b[1]), b[2]) as P3];

  if (spec.kind === "seller") {
    for (const side of [-1, 1] as const) {
      const leg = limb(...seg([side * 10.5, 2, 0.5], [side * 11.0, 82, 0.0]), 0.082 * w, 0.105 * w);
      clay(leg, [Math.min(side * 2, side * 24) * w, 0, -14], [Math.max(side * 2, side * 24) * w, u(88), 14], 3.8, coat);
    }
    loft([
      [u(64), s(24.0), s(18.5), 0.0], [u(74), s(24.8), s(19.2), -0.2], [u(100), s(23.2), s(18.2), -0.4],
      [u(122), s(26.2), s(17.4), -0.8], [u(133), s(24.4), s(16.0), -0.8], [u(138), s(14.0), s(12.4), -0.5], [u(141), 0.1, 0.1, -0.4],
    ], top, 16);
  } else {
    const hemW = spec.kind === "mother" ? 29.0 : spec.kind === "professor" ? 24.5 : 26.8;
    const shW = spec.kind === "professor" ? 25.4 : 23.6;
    loft([
      [0, 0.1, 0.1, 0.4], [0, s(hemW), s(24.2), 0.4], [u(4), s(hemW + 0.6), s(24.8), 0.4],
      [u(36), s(hemW - 3.0), s(22.0), 0.3], [u(72), s(21.6), s(19.2), 0.0], [u(100), s(19.4), s(16.8), -0.4],
      [u(120), s(shW - 1.2), s(16.2), -1.0], [u(130), s(shW), s(15.6), -1.4], [u(136.5), s(16.8), s(13.2), -1.0],
      [u(140.5), s(10.0), s(9.8), -0.4], [u(142.5), 0.1, 0.1, -0.4],
    ], coat, 16);

    if (spec.kind === "mother" || spec.kind === "flank") {
      loft([
        [u(104), s(22.2), s(17.2), -0.5], [u(115), s(28.0), s(20.4), -0.8], [u(125), s(27.2), s(19.4), -1.4],
        [u(134), s(21.5), s(16.4), -1.8], [u(139), s(13.6), s(13.0), -0.8], [u(141.5), 0.1, 0.1, -0.5],
      ], top, 16);
    } else {
      loft([
        [u(116), s(21.5), s(16.0), -0.6], [u(128), s(26.8), s(16.6), -1.0], [u(135), s(23.2), s(15.2), -1.0],
        [u(139.5), s(13.2), s(12.0), -0.5], [u(142.5), s(10.2), s(9.8), -0.4], [u(144), 0.1, 0.1, -0.4],
      ], top, 16);
    }
  }

  for (const side of [-1, 1] as const) {
    const elbowOut = spec.kind === "seller" ? 27.5 : 24.8;
    const wristOut = spec.kind === "mother" ? 14.5 : spec.kind === "professor" ? 23.0 : 25.5;
    const wristFwd = spec.kind === "mother" ? 15.5 : 3.5;
    const wristUp = spec.kind === "mother" ? 82 : 70;
    const sleeve = merge(0.012,
      limb(...seg([side * 21.5, 127, -1.5], [side * elbowOut, 98, -0.5]), 0.058 * w, 0.056 * w),
      limb(...seg([side * elbowOut, 98, -0.5], [side * wristOut, wristUp, wristFwd]), 0.054 * w, 0.044 * w),
    );
    const x0 = Math.min(side * 6, side * 38) * w;
    const x1 = Math.max(side * 6, side * 38) * w;
    clay(sleeve, [x0, u(56), -14], [x1, u(138), 26], 3.8, spec.kind === "seller" ? top : coat);
    const palm = limb(...seg([side * wristOut, wristUp - 1, wristFwd + 0.5], [side * (wristOut - 1.5), wristUp - 11, wristFwd + 3.0]), 0.03 * w, 0.022 * w);
    clay(palm, [Math.min(side * 4, side * 35) * w, u(48), -6], [Math.max(side * 4, side * 35) * w, u(92), 28], 2.5, handLook);
  }
  return mesh;
}

/** Combined static bodies of all 5 semi-circle watchers — EVERY torso turns directly toward Salma! */
function watchersBodies(): PaintMesh {
  const mesh = new PaintMesh();
  WATCHERS.forEach((w, idx) => {
    const yawToSalma = atan2(SALMA_STOP_AT[0] - w.x, SALMA_STOP_AT[2] - w.z);
    // All 5 torsos turn squarely toward Salma (tiny +/-0.05 rad organic variation) so their collective focus locks onto her!
    const bodyYaw = yawToSalma + (idx - 2) * 0.035;
    stamp(mesh, watcherBody(w), { x: w.x, y: 0.04, z: w.z, heading: bodyYaw });
  });
  return mesh;
}

/** Faceless watcher head pivoted at neck (0, 0, 0), facing +z: sculpted upturned skull/chin/headscarf silhouette with subtle un-glowed glass-disc under-chin shading (zero neon ring!). */
function watcherHead(kind: WatcherSpec["kind"], shawlHex: string): PaintMesh {
  const mesh = new PaintMesh();
  const { at, loft } = workshop(mesh);
  const shawl = kind === "mother" || kind === "flank";
  const headLook: Look = { color: hex(shawlHex), id: mesh.freshId() };
  const darkFace: Look = { color: hex("#040713"), map: FINE_STROKES, id: mesh.freshId() };
  // Soft painterly un-glowed underside-chin catchlight (natural shade() — never a glowing Squid-Game circle!)
  const chinShade: Look = { color: hex("#264357"), map: FINE_STROKES, id: mesh.freshId() };

  // Sculpted neck -> distinct jutting chin/jaw -> brow -> crown (headscarf wrap for Mother/flankers, slim tall head for Professor, cropped squared crown for Seller)
  const hood: readonly (readonly [number, number, number, number])[] = shawl
    ? [
      [-4, 0.1, 0.1, 0], [-3, 12.2, 13.0, -0.8], [2, 14.8, 16.5, -0.4], [8, 15.0, 17.6, 0.4],
      [15, 14.8, 18.0, 0.6], [23, 13.6, 16.6, 0.5], [29, 10.6, 12.6, 0.4], [33.5, 5.4, 6.2, 0.3], [35.0, 0.1, 0.1, 0.2],
    ]
    : kind === "professor"
      ? [
        [-4, 0.1, 0.1, 0], [-3, 7.6, 8.2, -0.4], [2, 7.8, 8.8, 0.2], [7, 9.8, 13.4, 1.8],
        [14, 11.2, 14.4, 1.4], [22, 11.8, 14.8, 0.8], [29, 10.4, 13.0, 0.4], [34.0, 5.0, 6.2, 0.2], [35.8, 0.1, 0.1, 0.0],
      ]
      : [
        [-4, 0.1, 0.1, 0], [-3, 9.2, 9.6, -0.3], [2, 9.8, 10.6, 0.2], [7, 11.4, 14.2, 1.4],
        [14, 12.6, 14.8, 1.0], [22, 12.8, 15.0, 0.6], [28, 11.6, 13.4, 0.3], [32.2, 6.8, 7.8, 0.1], [33.6, 0.1, 0.1, 0.0],
      ];
  loft(hood, headLook, 18);

  const [rings, spokes] = [3, 20];
  const [rx, ryTop, ryBot, midY] = shawl ? [9.4, 10.4, 11.8, 16.6] : [8.6, 9.6, 11.2, 16.2];
  const opening = (out: number, spoke: number, lift = 0.45): Vec3 => {
    const a = (spoke / spokes) * TAU;
    const [side, up] = [rx * out * cos(a), midY + (a < PI ? ryTop : ryBot) * out * sin(a)];
    const above = Math.max(2, hood.findIndex(([row], i) => i > 1 && row >= up));
    const [low, high] = [hood[above - 1]!, hood[above]!];
    const t = Math.max(0, Math.min(1, (up - low[0]) / (high[0] - low[0] || 1)));
    const wide = mix(low[1], high[1], t);
    const deep = mix(low[2], high[2], t);
    const midZ = mix(low[3], high[3], t);
    return at(side, up, midZ + deep * Math.sqrt(Math.max(0.02, 1 - Math.min(0.96, (side / wide) ** 2))) + lift);
  };
  for (let ring = 0; ring < rings; ring++) for (let i = 0; i < spokes; i++) {
    const [a, b, c, d] = [opening(ring / rings, i), opening((ring + 1) / rings, i), opening((ring + 1) / rings, i + 1), opening(ring / rings, i + 1)];
    const fwd: Vec3 = [0, 0, 1];
    mesh.tri(a, b, c, fwd, fwd, fwd, darkFace);
    if (ring > 0) mesh.tri(a, c, d, fwd, fwd, fwd, darkFace);
  }
  // Soft painterly under-chin crescent only on the lower jaw (a in [PI*1.15 .. PI*1.85]), catching sea-green floor light naturally without glowing!
  for (let i = 0; i < spokes; i++) {
    const aMid = ((i + 0.5) / spokes) * TAU;
    if (aMid > PI * 1.18 && aMid < PI * 1.82) {
      const [a, b, c, d] = [opening(0.92, i, 0.35), opening(1.12, i, 0.15), opening(1.12, i + 1, 0.15), opening(0.92, i + 1, 0.35)];
      const downFwd = norm([0, -0.55, 0.84]);
      mesh.tri(a, b, c, downFwd, downFwd, downFwd, chinShade);
      mesh.tri(a, c, d, downFwd, downFwd, downFwd, chinShade);
    }
  }
  return mesh;
}

// ============================================================================
// Hero Wall Clocks (ALL 100% FLUSH ON CURVED MASONRY WALL!)
// ============================================================================

interface HeroClockMount {
  id: string;
  x: number;
  y: number;
  z: number;
  facing: number;
  scale: number;
  baseMin: number;
  baseHour: number;
}

// Placed strictly in masonry bays between pilasters, flush at r = R_WALL - 0.12 = 6.28 m!
export const HERO_CLOCKS: readonly HeroClockMount[] = [
  // Shot 0 & Shot 1 animated wall clocks on north & east bays
  { id: "c0", x: sin(2.68) * 6.28, y: 7.45, z: cos(2.68) * 6.28, facing: 2.68 - PI, scale: 1.5, baseMin: 0.3, baseHour: 0.54 },
  { id: "c1", x: sin(1.12) * 6.28, y: 6.75, z: cos(1.12) * 6.28, facing: 1.12 - PI, scale: 1.45, baseMin: 0.26, baseHour: 0.5 },
  { id: "c2", x: sin(0.32) * 6.28, y: 8.1, z: cos(0.32) * 6.28, facing: 0.32 - PI, scale: 1.55, baseMin: 0.24, baseHour: 0.48 },
  // Shot 2 monumental 2.2 m flush wall clock on ENE bay (theta=1.88, cleanly clear ABOVE stairs & looming big in tight oblique Shot 2!)
  { id: "cHero", x: sin(1.88) * 6.26, y: 5.45, z: cos(1.88) * 6.26, facing: 1.88 - PI, scale: 2.45, baseMin: 0.14, baseHour: 0.34 },
];

// 8 slim pilasters rotated so every hero clock sits squarely centered in its own masonry bay!
const PILASTER_ANGLES: readonly number[] = Array.from({ length: 8 }, (_, p) => 1.88 + ((p + 0.5) / 8) * TAU);

function stampScaled(into: PaintMesh, model: PaintMesh, x: number, y: number, z: number, heading: number, s: number): void {
  const scaled = new PaintMesh();
  const { data } = model;
  for (let i = 0; i < data.length; i += 14) {
    scaled.data.push(
      data[i]! * s, data[i + 1]! * s, data[i + 2]! * s,
      data[i + 3]!, data[i + 4]!, data[i + 5]!,
      ...data.slice(i + 6, i + 14),
    );
  }
  stamp(into, scaled, { x, y, z, heading });
}

/** Smooth continuous curved bell-silhouette shadow mesh hugging the cylindrical tower wall (replaces blocky brick-grid shadow!). */
function addSmoothBellShadow(mesh: PaintMesh): void {
  // Smooth silhouette half-width in radians vs height y (0.04..10.4 m, grounded flush into dark floor apron!)
  const profile: readonly (readonly [y: number, hw: number, shift: number])[] = [
    [0.04, 0.47, -0.06],
    [0.9, 0.44, -0.04],
    [1.6, 0.4, -0.02],
    [2.3, 0.34, 0.0],
    [3.1, 0.29, 0.03],
    [4.0, 0.26, 0.06],
    [5.0, 0.24, 0.1],
    [6.0, 0.22, 0.14],
    [6.8, 0.19, 0.17],
    [7.4, 0.14, 0.19],
    [7.9, 0.09, 0.21],
    [8.4, 0.125, 0.22], // crown ear arches bulge!
    [9.0, 0.12, 0.24],
    [9.5, 0.08, 0.25],
    [10.0, 0.042, 0.26],
    [10.4, 0.012, 0.27],
  ];
  const coreLook: Look = { color: hex("#0e0e24"), skin: Skin.stone, id: mesh.freshId() };
  const softLook: Look = { color: hex("#1a1e3c"), skin: Skin.stone, id: mesh.freshId() };
  const strips = 10;
  const drawLayer = (hwScale: number, rOff: number, look: Look): void => {
    const r = R_WALL - rOff;
    for (let i = 0; i < profile.length - 1; i++) {
      const [y0, w0, s0] = profile[i]!;
      const [y1, w1, s1] = profile[i + 1]!;
      for (let k = 0; k < strips; k++) {
        const u0 = -1 + (2 * k) / strips;
        const u1 = -1 + (2 * (k + 1)) / strips;
        const a00 = SHADOW_AZ + s0 + u0 * w0 * hwScale;
        const a01 = SHADOW_AZ + s0 + u1 * w0 * hwScale;
        const a10 = SHADOW_AZ + s1 + u0 * w1 * hwScale;
        const a11 = SHADOW_AZ + s1 + u1 * w1 * hwScale;
        const midA = (a00 + a01 + a10 + a11) / 4;
        faceQuad(mesh, polar(r, a00, y0), polar(r, a01, y0), polar(r, a11, y1), polar(r, a10, y1), [-sin(midA), 0, -cos(midA)], look);
      }
    }
  };
  // Soft outer penumbra first (1 cm closer to wall), crisp deep-indigo core 1.2 cm in front of it
  drawLayer(1.18, 0.075, softLook);
  drawLayer(0.95, 0.088, coreLook);
}

/** Tests if (az, y) lies inside the central smooth bell shadow spire so wall clocks frame it cleanly instead of covering it. */
function inBellShadowCore(azimuth: number, y: number): boolean {
  if (y < 1.6 || y > 9.8) return false;
  const shift = mix(-0.02, 0.25, (y - 1.6) / 8.2);
  const hw = y < 6.4 ? mix(0.36, 0.2, (y - 1.6) / 4.8) : 0.14;
  const dAng = Math.abs(Math.atan2(sin(azimuth - (SHADOW_AZ + shift)), cos(azimuth - (SHADOW_AZ + shift))));
  return dAng < hw * 0.9;
}

function buildTowerRoom(): Elsewhere {
  const mesh = new PaintMesh();
  const next = random(73);

  // 1. Plain glowing round glass disc at y=0 (quite plain, smooth sea-green glow, zero marks, warm amber spill under crack!)
  const discSegs = 48;
  const discRings: readonly (readonly [r: number, color: string, glow: number])[] = [
    [0.0, "#97ddd0", 1.06],
    [0.95, "#8fd6c9", 1.03],
    [1.85, "#82cbc0", 0.99],
    [2.62, "#74beb4", 0.95],
    [3.0, "#68b0a7", 0.9],
    [R_DISC, "#569692", 0.82],
  ];
  const amber = hex("#eb9438");
  const crackDirX = sin(BELL_TURN);
  const crackDirZ = cos(BELL_TURN);
  const discPt = (r: number, i: number): Vec3 => [sin((i / discSegs) * TAU) * r, 0, cos((i / discSegs) * TAU) * r];
  for (let ri = 0; ri < discRings.length - 1; ri++) {
    const [r0, c0, g0] = discRings[ri]!;
    const [r1, c1, g1] = discRings[ri + 1]!;
    const baseCol = blend(hex(c0), hex(c1), 0.5);
    const baseGlow = (g0 + g1) / 2;
    const ringId = mesh.freshId();
    for (let s = 0; s < discSegs; s++) {
      const midA = ((s + 0.5) / discSegs) * TAU;
      const midR = (r0 + r1) / 2;
      const mx = sin(midA) * midR;
      const mz = cos(midA) * midR;
      const dx = mx - crackDirX * 1.48;
      const dz = mz - crackDirZ * 1.48;
      const spill = Math.exp(-(dx * dx + dz * dz) / 0.95);
      const look: Look = {
        color: blend(baseCol, amber, spill * 0.54),
        glow: baseGlow + spill * 0.28,
        map: FINE_STROKES,
        id: spill > 0.14 ? mesh.freshId() : ringId,
      };
      if (r0 === 0) {
        mesh.tri([0, 0, 0], discPt(r1, s), discPt(r1, s + 1), [0, 1, 0], [0, 1, 0], [0, 1, 0], look);
      } else {
        mesh.quad(discPt(r0, s), discPt(r1, s), discPt(r1, s + 1), discPt(r0, s + 1), look, [0, 1, 0]);
      }
    }
  }

  // 2. Dark weathered stone bezel curb & deep indigo-slate outer floor ring around the glass disc
  const floorSegs = 32;
  const curbLook: Look = { color: hex("#26304a"), skin: Skin.stone, id: mesh.freshId() };
  const floorA = hex("#1b213a");
  const floorB = hex("#222a47");
  for (let s = 0; s < floorSegs; s++) {
    const [a0, a1] = [(s / floorSegs) * TAU, ((s + 1) / floorSegs) * TAU];
    prism(mesh,
      [polar(R_DISC - 0.04, a0, -0.05), polar(R_DISC + 0.28, a0, -0.05), polar(R_DISC + 0.28, a1, -0.05), polar(R_DISC - 0.04, a1, -0.05)],
      [polar(R_DISC, a0, 0.05), polar(R_DISC + 0.24, a0, 0.07), polar(R_DISC + 0.24, a1, 0.07), polar(R_DISC, a1, 0.05)],
      curbLook, true);
    const tileCol = s % 2 ? floorA : floorB;
    mesh.quad(polar(R_DISC + 0.24, a0, 0.04), polar(R_WALL + 0.3, a0, 0.04), polar(R_WALL + 0.3, a1, 0.04), polar(R_DISC + 0.24, a1, 0.04), { color: tileCol, skin: Skin.stone, id: mesh.freshId() }, [0, 1, 0]);
  }

  // 3. Solid deep bruised-indigo backing cylinder
  const wallSegs = 32;
  const mortarLook: Look = { color: hex("#171932"), skin: Skin.stone, id: mesh.freshId() };
  for (let s = 0; s < wallSegs; s++) {
    const [a0, a1] = [(s / wallSegs) * TAU, ((s + 1) / wallSegs) * TAU];
    const [p0, p1, p2, p3] = [polar(R_WALL + 0.14, a0, -0.3), polar(R_WALL + 0.14, a1, -0.3), polar(R_WALL + 0.14, a1, TOWER_TOP + 0.8), polar(R_WALL + 0.14, a0, TOWER_TOP + 0.8)];
    faceQuad(mesh, p0, p1, p2, p3, [-sin((a0 + a1) / 2), 0, -cos((a0 + a1) / 2)], mortarLook);
  }

  // 4. Coursed 3D ashlar stonework (clean masonry relief without blocky pixel-brick shadow!)
  const courses = 26;
  const courseH = (TOWER_TOP + 0.2) / courses;
  const seaStone = hex("#4f8080");
  const midStone = hex("#384366");
  const highStone = hex("#212445");
  for (let c = 0; c < courses; c++) {
    const y0 = -0.1 + c * courseH;
    const y1 = y0 + courseH - 0.024;
    const hShare = c / courses;
    const offset = (c % 2) * (0.5 / wallSegs) * TAU;
    for (let s = 0; s < wallSegs; s++) {
      const a0 = offset + (s / wallSegs) * TAU + 0.002;
      const a1 = offset + ((s + 1) / wallSegs) * TAU - 0.002;
      const base = hShare < 0.36
        ? blend(seaStone, midStone, hShare / 0.36)
        : blend(midStone, highStone, (hShare - 0.36) / 0.64);
      const varied = scale(base, 0.86 + next() * 0.28);
      const rIn = R_WALL - 0.015 + (next() - 0.5) * 0.055;
      const rOut = R_WALL + 0.14;
      prism(mesh,
        [polar(rIn, a0, y0), polar(rOut, a0, y0), polar(rOut, a1, y0), polar(rIn, a1, y0)],
        [polar(rIn, a0, y1), polar(rOut, a0, y1), polar(rOut, a1, y1), polar(rIn, a1, y1)],
        { color: varied, skin: Skin.stone, id: mesh.freshId() });
    }
  }

  // 4b. Smooth continuous curved monumental bell shadow hugging the cylindrical wall (replaces blocky Tetris bricks!)
  addSmoothBellShadow(mesh);

  // 5. Eight slim vertical stone pilasters (with shadow-darkened lower shaft on pilaster inside bell shadow!) + vaulted ceiling dome
  const pilasterLook: Look = { color: hex("#262b48"), skin: Skin.stone, id: mesh.freshId() };
  const shadowPilasterLook: Look = { color: hex("#111329"), skin: Skin.stone, id: mesh.freshId() };
  const domeLook: Look = { color: hex("#14152c"), skin: Skin.stone, id: mesh.freshId() };
  for (let pIdx = 0; pIdx < PILASTER_ANGLES.length; pIdx++) {
    const a = PILASTER_ANGLES[pIdx]!;
    const da = 0.026;
    if (pIdx === 0) {
      // Lower shaft sits inside the looming bell shadow so the shadow wraps across it cleanly!
      prism(mesh,
        [polar(R_WALL - 0.14, a - da, 0), polar(R_WALL + 0.1, a - da, 0), polar(R_WALL + 0.1, a + da, 0), polar(R_WALL - 0.14, a + da, 0)],
        [polar(R_WALL - 0.14, a - da, 9.8), polar(R_WALL + 0.1, a - da, 9.8), polar(R_WALL + 0.1, a + da, 9.8), polar(R_WALL - 0.14, a + da, 9.8)],
        shadowPilasterLook, true);
      prism(mesh,
        [polar(R_WALL - 0.14, a - da, 9.8), polar(R_WALL + 0.1, a - da, 9.8), polar(R_WALL + 0.1, a + da, 9.8), polar(R_WALL - 0.14, a + da, 9.8)],
        [polar(R_WALL - 0.14, a - da, TOWER_TOP), polar(R_WALL + 0.1, a - da, TOWER_TOP), polar(R_WALL + 0.1, a + da, TOWER_TOP), polar(R_WALL - 0.14, a + da, TOWER_TOP)],
        pilasterLook, true);
    } else {
      prism(mesh,
        [polar(R_WALL - 0.14, a - da, 0), polar(R_WALL + 0.1, a - da, 0), polar(R_WALL + 0.1, a + da, 0), polar(R_WALL - 0.14, a + da, 0)],
        [polar(R_WALL - 0.14, a - da, TOWER_TOP), polar(R_WALL + 0.1, a - da, TOWER_TOP), polar(R_WALL + 0.1, a + da, TOWER_TOP), polar(R_WALL - 0.14, a + da, TOWER_TOP)],
        pilasterLook, true);
    }
    mesh.bar(polar(R_WALL - 0.14, a, TOWER_TOP - 0.2), [0, TOWER_TOP + 1.5, 0], 0.15, pilasterLook, 6);
  }
  for (let s = 0; s < wallSegs; s++) {
    const [a0, a1] = [(s / wallSegs) * TAU, ((s + 1) / wallSegs) * TAU];
    mesh.tri([0, TOWER_TOP + 1.55, 0], polar(R_WALL + 0.2, a1, TOWER_TOP), polar(R_WALL + 0.2, a0, TOWER_TOP), [0, -1, 0], [0, -1, 0], [0, -1, 0], domeLook);
  }

  // 6. Seamless dark-slate top landing (compact inner edge rEdge=4.54 so bell is unblocked!) + 54 tapered medieval stone steps (NO flowerpot blocks!)
  const stepTop = hex("#454b68");
  const stepSide = hex("#292d46");
  const stepRim = hex("#616e86");
  const emberLook: Look = { color: hex("#f07c26"), glow: 1.75, map: FINE_STROKES, id: mesh.freshId() };

  const landId = mesh.freshId();
  const landRimId = mesh.freshId();
  const landTopLook: Look = { color: hex("#464d6a"), skin: Skin.stone, id: landId };
  const landRimLook: Look = { color: hex("#5f6d85"), skin: Skin.stone, id: landRimId };
  const landSegs = 8;
  for (let i = 0; i < landSegs; i++) {
    const a0 = mix(-0.08, THETA_START, i / landSegs);
    const a1 = mix(-0.08, THETA_START, (i + 1) / landSegs);
    const rEdge = 4.54;
    // Sleek tapered underside anchoring smoothly into wall root (thick 0.42 m at wall -> 0.18 m at inner cliff edge)
    prism(mesh,
      [polar(rEdge + 0.08, a0, STAIR_TOP - 0.2), polar(R_WALL + 0.08, a0, STAIR_TOP - 0.46), polar(R_WALL + 0.08, a1, STAIR_TOP - 0.46), polar(rEdge + 0.08, a1, STAIR_TOP - 0.2)],
      [polar(rEdge, a0, STAIR_TOP), polar(R_WALL + 0.08, a0, STAIR_TOP), polar(R_WALL + 0.08, a1, STAIR_TOP), polar(rEdge, a1, STAIR_TOP)],
      landTopLook);
    prism(mesh,
      [polar(rEdge - 0.04, a0, STAIR_TOP - 0.08), polar(rEdge + 0.1, a0, STAIR_TOP - 0.08), polar(rEdge + 0.1, a1, STAIR_TOP - 0.08), polar(rEdge - 0.04, a1, STAIR_TOP - 0.08)],
      [polar(rEdge - 0.04, a0, STAIR_TOP + 0.012), polar(rEdge + 0.1, a0, STAIR_TOP + 0.012), polar(rEdge + 0.1, a1, STAIR_TOP + 0.012), polar(rEdge - 0.04, a1, STAIR_TOP + 0.012)],
      landRimLook);
  }

  // 54 weathered dark-stone cantilevered treads: tapered underside thick at wall root (0.38 m) -> slim chipped cliff edge (0.16 m) — zero hanging flowerpot chunks!
  for (let i = 0; i < STAIR_STEPS; i++) {
    const s0 = i / STAIR_STEPS;
    const s1 = (i + 1) / STAIR_STEPS;
    const a0 = mix(THETA_START, THETA_END, s0);
    const a1 = mix(THETA_START, THETA_END, s1) - 0.014;
    const am = (a0 + a1) / 2;
    const yTop = mix(STAIR_TOP, STAIR_BOT, (s0 + s1) / 2);
    const deepBreak = i === 7 || i === 15 || i === 29 || i === 39 ? 0.3 : 0;
    const chip = (next() - 0.5) * 0.14 + deepBreak;
    // Lower steps (s > 0.82) flare gracefully inward into a broad curved stone base apron (r=3.40) where Salma stops in Shot 3!
    const bottomFlare = smoothstep(0.82, 0.94, s0) * 1.24;
    const rIn = R_INNER - bottomFlare + chip;
    const edgeThick = 0.15 + next() * 0.03;
    const wallThick = 0.4 + next() * 0.05;
    const seaTint = 1 - smoothstep(0.0, 4.6, yTop);
    const col = blend(scale(blend(stepSide, stepTop, 0.58), 0.82 + next() * 0.32), seaStone, seaTint * 0.28);

    // Tapered cantilevered masonry stone wedge (sloped underside runs smoothly back into the tower wall!)
    prism(mesh,
      [polar(rIn + 0.08, a0, Math.max(0, yTop - edgeThick)), polar(R_WALL + 0.08, a0, Math.max(0, yTop - wallThick)), polar(R_WALL + 0.08, a1, Math.max(0, yTop - wallThick)), polar(rIn + 0.08, a1, Math.max(0, yTop - edgeThick))],
      [polar(rIn, a0, yTop), polar(R_WALL + 0.08, a0, yTop), polar(R_WALL + 0.08, a1, yTop), polar(rIn, a1, yTop)],
      { color: col, skin: Skin.stone });
    if (!deepBreak) {
      const rimCol = blend(stepRim, seaStone, seaTint * 0.25);
      prism(mesh,
        [polar(rIn - 0.03, a0, yTop - 0.06), polar(rIn + 0.12, a0, yTop - 0.06), polar(rIn + 0.12, a1, yTop - 0.06), polar(rIn - 0.03, a1, yTop - 0.06)],
        [polar(rIn - 0.03, a0, yTop + 0.01), polar(rIn + 0.12, a0, yTop + 0.01), polar(rIn + 0.12, a1, yTop + 0.01), polar(rIn - 0.03, a1, yTop + 0.01)],
        { color: rimCol, skin: Skin.stone });
    }
    if (i === 7 || i === 15 || i === 29 || i === 39) {
      const pCrack = polar(rIn + 0.16, am, yTop - 0.08);
      mesh.box(pCrack[0], pCrack[1], pCrack[2], 0.2, 0.03, 0.075, emberLook, "");
    }
  }

  // 7. Dense wall of blank-faced wall clocks — ALL 100% FLUSH ON CURVED MASONRY!
  const bareClock = wallClock(false);
  for (const hc of HERO_CLOCKS) {
    stampScaled(mesh, bareClock, hc.x, hc.y - 0.45 * hc.scale, hc.z, hc.facing, hc.scale);
  }
  const clockVariants = [
    wallClock(true, 0.15, 0.41),
    wallClock(true, 0.21, 0.47),
    wallClock(true, 0.11, 0.35),
    wallClock(true, 0.27, 0.52),
    wallClock(true, 0.18, 0.44),
  ];
  const tiers: readonly { y: number; perBay: number; sMin: number; sMax: number }[] = [
    { y: 1.9, perBay: 1, sMin: 0.72, sMax: 0.98 },
    { y: 3.35, perBay: 2, sMin: 0.78, sMax: 1.18 },
    { y: 4.95, perBay: 2, sMin: 0.85, sMax: 1.35 },
    { y: 6.75, perBay: 2, sMin: 0.92, sMax: 1.48 },
    { y: 8.55, perBay: 2, sMin: 0.95, sMax: 1.56 },
    { y: 10.45, perBay: 2, sMin: 0.92, sMax: 1.5 },
    { y: 12.35, perBay: 1, sMin: 0.88, sMax: 1.38 },
  ];
  const placedClocks: { x: number; y: number; z: number; r: number }[] = HERO_CLOCKS.map((h) => ({ x: h.x, y: h.y, z: h.z, r: 0.5 * h.scale }));
  let ci = 0;
  for (let ti = 0; ti < tiers.length; ti++) {
    const tier = tiers[ti]!;
    for (let bay = 0; bay < PILASTER_ANGLES.length; bay++) {
      const aStart = PILASTER_ANGLES[bay]!;
      const aSpan = TAU / PILASTER_ANGLES.length;
      for (let sub = 0; sub < tier.perBay; sub++) {
        const frac = tier.perBay === 1 ? 0.5 + (next() - 0.5) * 0.22 : (sub + 0.5) / tier.perBay + (next() - 0.5) * 0.08;
        const a = aStart + frac * aSpan;
        const sc = tier.sMin + next() * (tier.sMax - tier.sMin);
        const radiusM = 0.46 * sc;
        const angHalf = radiusM / R_WALL + 0.055;
        if (frac * aSpan < angHalf || (1 - frac) * aSpan < angHalf) continue;
        const cy = tier.y + (next() - 0.5) * 0.55;
        const cx = sin(a) * (R_WALL - 0.11);
        const cz = cos(a) * (R_WALL - 0.11);
        if (placedClocks.some((o) => hypot(o.x - cx, o.y - cy, o.z - cz) < o.r + radiusM + 0.24)) continue;
        let blockedByStair = false;
        for (let wrap = -1; wrap <= 1; wrap++) {
          const aa = a + wrap * TAU;
          const sHere = (THETA_START - aa) / (THETA_START - THETA_END);
          if (sHere >= -0.14 && sHere <= 1.05) {
            const stairY = mix(STAIR_TOP, STAIR_BOT, Math.max(0, Math.min(1, sHere)));
            if (Math.abs(cy - stairY) < radiusM + 0.34) blockedByStair = true;
          }
        }
        if (blockedByStair) continue;
        if (inBellShadowCore(a, cy)) continue;
        placedClocks.push({ x: cx, y: cy, z: cz, r: radiusM });
        const variant = clockVariants[ci++ % clockVariants.length]!;
        stampScaled(mesh, variant, cx, cy - 0.45 * sc, cz, a - PI, sc);
      }
    }
  }

  // Extra subtle portrait-visible wall clocks on far N/NW bays so Shot 0 tall portrait also shows a dense wall of clocks!
  const portraitExtras: readonly (readonly [a: number, y: number, sc: number])[] = [
    [2.72, 4.95, 1.05],
    [2.98, 6.25, 1.15],
    [3.12, 3.65, 0.92],
  ];
  for (const [a, cy, sc] of portraitExtras) {
    const cx = sin(a) * (R_WALL - 0.11);
    const cz = cos(a) * (R_WALL - 0.11);
    const radiusM = 0.46 * sc;
    if (!placedClocks.some((o) => hypot(o.x - cx, o.y - cy, o.z - cz) < o.r + radiusM + 0.2)) {
      placedClocks.push({ x: cx, y: cy, z: cz, r: radiusM });
      stampScaled(mesh, clockVariants[ci++ % clockVariants.length]!, cx, cy - 0.45 * sc, cz, a - PI, sc);
    }
  }

  // 8. Dramatic bruised-indigo & eerie sea-green tower lighting
  const stairLamps = Array.from({ length: 6 }, (_, i) => {
    const s = 0.22 + (i / 5) * 0.55;
    const p = stairAt(s, 4.4);
    return light(p.x, p.y + 1.3, p.z, s > 0.55 ? "#69bcb6" : "#5a70a0", s > 0.55 ? 0.38 : 0.28, 5.0);
  });
  const heroClock = HERO_CLOCKS.find((c) => c.id === "cHero")!;

  return {
    mesh,
    river: false,
    lamps: [
      light(0, 0.85, 0, "#75cfc4", 1.08, 7.0),
      light(crackDirX * 1.55, 1.05, crackDirZ * 1.55, "#ffaa4a", 0.92, 5.2),
      light(-2.45, STAIR_TOP + 1.65, 3.65, "#9cb8de", 0.68, 4.8),
      light(SALMA_STOP_AT[0] + 0.35, SALMA_STOP_AT[1] + 1.5, SALMA_STOP_AT[2] + 0.35, "#94bfd8", 0.68, 4.6),
      light(-1.2, 1.35, -2.55, "#67beb8", 0.58, 5.0),
      light(heroClock.x + sin(heroClock.facing) * 1.6, heroClock.y + 0.4, heroClock.z + cos(heroClock.facing) * 1.6, "#b8d0e4", 0.76, 5.2),
      ...stairLamps,
    ],
    walls: [
      solid([-7.4, 7.4], [-7.4, -7.0], 15),
      solid([-7.4, 7.4], [7.0, 7.4], 15),
      solid([-7.4, -7.0], [-7.0, 7.0], 15),
      solid([7.0, 7.4], [-7.0, 7.0], 15),
    ],
  };
}

// ============================================================================
// Motion & Tolling Strike Energy Helpers
// ============================================================================

/** Heavy asymmetric bell tolling swing (rocking cleanly on its lip!) + molten crack flare + swinging iron clapper strike! */
function bellKnockThings(t: number, mode: "slow" | "faster" | "reverb" | "still"): Thing[] {
  const active = 1 - ramp(14, 17, t);
  let tip = 0;
  let heading = BELL_TURN + PI / 2;
  let strike = 0;
  let clapperSwing = 0;
  if (mode === "slow") {
    const s = Math.sin(t * 2.1);
    tip = 0.052 * s * active;
    strike = Math.max(0, Math.abs(s) - 0.72) * 3.0 * active;
  } else if (mode === "faster") {
    const u = Math.min(t, 14);
    const phase = 2.2 * u + 0.18 * u * u;
    const s = Math.sin(phase);
    tip = 0.098 * Math.sign(s) * Math.abs(s) ** 0.7 * active;
    strike = Math.pow(Math.abs(s), 2.5) * active;
    clapperSwing = -tip * 3.6;
  } else if (mode === "reverb") {
    const u = Math.min(t, 14);
    // Phased so mid-shot captures (t~2.4) catch a dramatic ~7.5 deg mid-strike rock lifting the sound-bow & exposing the swinging clapper!
    const s = Math.sin(u * 3.2 - 0.6);
    tip = (s * 0.132 + Math.sin(u * 14.5) * 0.015) * active;
    heading = BELL_TURN + PI / 2 + 0.2 * Math.sin(u * 1.1);
    strike = (0.45 + 0.55 * Math.pow(Math.abs(s), 2)) * active;
    clapperSwing = -Math.sign(s || 1) * (0.28 + 0.08 * Math.abs(s)) * active;
  }
  // Smooth C1 lip-rocking lift so the lower lip stays grounded on the unmarked plain glass disc while the opposite edge lifts cleanly!
  const yLift = 0.02 + 5.2 * tip * tip;
  const out: Thing[] = [{ model: "bell", at: [0, yLift, 0], turn: BELL_TURN, tip, heading, middle: 0.14 }];
  if (strike > 0.35) {
    out.push({ model: "crackFlare", at: [0, yLift, 0], turn: BELL_TURN, tip, heading, middle: 0.14 });
  }
  if ((mode === "reverb" || mode === "faster") && Math.abs(clapperSwing) > 0.18 && active > 0.1) {
    // Pivots from inner crown (y=2.0) swinging the heavy iron clapper ball visibly against the lifted sound-bow lip!
    out.push({ model: "strikeClapper", at: [0, 1.98 + yLift, 0], turn: BELL_TURN, tip: clapperSwing, heading, middle: 1.98 });
  }
  return out;
}

function heroHands(t: number, creepShare: number, shudder = false): Thing[] {
  const settle = 1 - ramp(14, 16, t);
  const out: Thing[] = [];
  for (const hc of HERO_CLOCKS) {
    const creep = Math.max(0, Math.min(1, creepShare));
    const tick = shudder ? 0.008 * Math.sin(t * 14) * settle : 0.012 * Math.sin(t * 4.2) * settle;
    const minAng = Math.max(0.03, mix(hc.baseMin, 0.04, creep) + tick);
    const hourAng = Math.max(0.08, mix(hc.baseHour, 0.13, creep));
    const normalOff = 0.052 * hc.scale;
    const pivot: V3 = [hc.x + sin(hc.facing) * normalOff, hc.y, hc.z + cos(hc.facing) * normalOff];
    const axisHeading = hc.facing - PI / 2;
    out.push(
      { model: `${hc.id}_h`, at: pivot, turn: hc.facing, tip: hourAng, heading: axisHeading },
      { model: `${hc.id}_m`, at: pivot, turn: hc.facing, tip: minAng, heading: axisHeading },
    );
  }
  return out;
}

/** Salma's downhill spiral sprint kinematics for Shot 1: sneakers planted cleanly on the stone treads! */
export function salmaRunAt(t: number): { s: number; k: number; speed: number; stride: number; x: number; y: number; z: number; theta: number; heading: number } {
  const s0 = 0.29;
  const s1 = 0.61;
  const dur = 4.8;
  const u = Math.max(0, Math.min(1, t / dur));
  const k = u < 0.1
    ? (u / 0.1) ** 2 * 0.05
    : u < 0.86
      ? 0.05 + ((u - 0.1) / 0.76) * 0.86
      : 0.91 + (1 - ((1 - u) / 0.14) ** 2) * 0.09;
  const dkdu = u < 0.1
    ? (2 * u) / (0.1 * 0.1) * 0.05
    : u < 0.86
      ? 0.86 / 0.76
      : (2 * (1 - u)) / (0.14 * 0.14) * 0.09;
  const s = mix(s0, s1, k);
  const arcTotal = Math.abs(THETA_END - THETA_START) * R_WALK * (s1 - s0);
  const speed = t >= dur ? 0 : (arcTotal * dkdu) / dur;
  const dist = arcTotal * k;
  const stride = (dist / strideLength(3.0)) % 1;
  const p = stairAt(s, R_WALK);
  // Subtle -0.04 m foot seating so running sneakers plant squarely on the stone steps instead of hovering!
  return { s, k, speed, stride, x: p.x, y: p.y - 0.04, z: p.z, theta: p.theta, heading: p.heading };
}

/** Watcher head orientation in Shot 3: turns directly at Salma and tilts +24..30 deg UPWARD to stare at her! */
export function watcherHeadAt(spec: WatcherSpec, t: number): { yaw: number; pitchUp: number; thing: Thing } {
  const k = ramp(spec.turnStart, spec.turnStart + 1.05, t);
  const [dx, dy, dz] = [SALMA_STOP_EYES[0] - spec.x, SALMA_STOP_EYES[1] - (neckYOf(spec.height) + 0.18), SALMA_STOP_EYES[2] - spec.z];
  const targetYaw = atan2(dx, dz);
  const targetPitchUp = Math.max(0.42, atan2(dy, hypot(dx, dz)) + 0.28);
  let dYaw = targetYaw - spec.restYaw;
  while (dYaw > PI) dYaw -= TAU;
  while (dYaw < -PI) dYaw += TAU;
  const yaw = spec.restYaw + dYaw * k;
  const pitchUp = mix(-0.1, targetPitchUp, k);
  return {
    yaw,
    pitchUp,
    thing: {
      model: `head_${spec.id}`,
      at: [spec.x, neckYOf(spec.height) + 0.04, spec.z],
      turn: yaw,
      tip: -pitchUp,
      heading: yaw,
    },
  };
}

// ============================================================================
// 4-Shot Cutscene Choreography (matching STAIRWELL.questions id="dream")
// ============================================================================

const TOP_POS = polar(4.62, -0.58, STAIR_TOP);
const SALMA_TOP: Place = { x: TOP_POS[0], y: TOP_POS[1], z: TOP_POS[2], heading: 2.38, scale: 0.92 };
const BELL_FOCUS: V3 = [0, 1.45, 0];

const SHOTS: readonly Shot[] = [
  // 0: "Clocks. A whole wall of them, and every one says it's nearly time. I'm at the top of a tower, and the only way out is down."
  (t, tall) => {
    const lookWall = ramp(1.4, 3.0, t) * (1 - ramp(4.4, 6.0, t));
    const watch = between([0.0, 1.2, 0.0], [4.2, 6.8, -4.2], lookWall);
    return {
      ...DREAMT,
      camera: glide(
        // Positioned high above & slightly behind Salma over the tighter rEdge=4.54 rim so full bell & Salma both frame cleanly!
        shot(tall ? [-3.32, 9.95, 4.48] : [-3.65, 9.88, 4.35], tall ? [0.15, 3.65, -0.15] : [0.32, 3.72, -0.22], tall ? 54 : 58),
        shot(tall ? [-3.12, 9.72, 4.25] : [-3.42, 9.65, 4.12], tall ? [0.14, 3.45, -0.12] : [0.28, 3.52, -0.18], tall ? 52 : 56),
        10,
        t,
      ),
      cast: {
        // Natural `clasp` hands held calmly in front (zero stiff splayed knife-hand!)
        salma: act("salma", t, { at: SALMA_TOP, heading: SALMA_TOP.heading, rest: "clasp", bow: 0.14, watch }),
      },
      things: [...bellKnockThings(t, "slow"), ...heroHands(t, ramp(0, 10, t) * 0.35)],
    };
  },

  // 1: "Something at the bottom is knocking out the hour. I run, and it counts faster. It's always almost twelve."
  (t, tall) => {
    const run = salmaRunAt(t);
    const track = run.k;
    // Pulled cleanly back/lower so BOTH Salma's downhill sprint AND the FULL bronze bell lip sit cleanly ABOVE y=-0.52!
    const eye = between(
      tall ? [-2.75, 5.15, 5.25] : [-3.22, 4.55, 5.18],
      tall ? [-5.25, 3.85, 2.25] : [-5.35, 3.68, 2.45],
      track,
    );
    const lookTarget: [number, number, number] = [
      run.x * (tall ? 0.44 : 0.22),
      mix(2.32, 1.78, track),
      run.z * (tall ? 0.44 : 0.22),
    ];
    return {
      ...DREAMT,
      camera: shot(eye, lookTarget, tall ? 58 : 68),
      cast: {
        salma: act("salma", t, {
          at: { x: run.x, y: run.y, z: run.z },
          heading: run.heading,
          speed: run.speed,
          stride: run.stride,
          rest: "hang",
          bow: run.speed > 0.2 ? 0.22 : 0.08,
          watch: BELL_FOCUS,
        }),
      },
      things: [...bellKnockThings(t, "faster"), ...heroHands(t, 0.35 + ramp(0, 7.6, t) * 0.52)],
    };
  },

  // 2: "And at twelve?" -> Distinct tighter oblique vertical composition past huge nearly-12:00 ENE clock onto rocking mid-strike bell on plain unmarked glass disc!
  (t, tall) => {
    const camFrom = tall
      ? shot([-5.88, 3.24, 0.92], [1.35, 1.78, -0.45], 50)
      : shot([-5.82, 3.12, 0.88], [1.35, 1.62, -0.45], 58);
    const camTo = tall
      ? shot([-5.58, 3.12, 0.84], [1.28, 1.72, -0.42], 48)
      : shot([-5.52, 3.0, 0.8], [1.28, 1.56, -0.42], 56);
    return {
      ...DREAMT,
      camera: glide(camFrom, camTo, 9, t),
      cast: {},
      things: [...bellKnockThings(t, "reverb"), ...heroHands(t, 0.88 + ramp(0, 7, t) * 0.12, true)],
    };
  },

  // 3: "At twelve they all look at me. My mother, the professor, the man who sold me the calculator. And I have to say it."
  (t, tall) => {
    const gazeAt = t < 1.3
      ? [WATCHERS[1]!.x, 1.45, WATCHERS[1]!.z] as const
      : t < 2.6
        ? [WATCHERS[2]!.x, 1.65, WATCHERS[2]!.z] as const
        : [WATCHERS[3]!.x, 1.5, WATCHERS[3]!.z] as const;
    const heads = WATCHERS.map((w) => watcherHeadAt(w, t).thing);
    return {
      ...DREAMT,
      camera: glide(
        // Unobstructed corridor framing: Salma (left), ALL 5 distinct upturned watchers (wide-open center), ENTIRE bronze bell incl. right rim (right), zero occlusion in wide & tall!
        shot(tall ? [-5.42, 2.02, 3.05] : [-4.82, 1.98, 3.85], tall ? [-0.94, 1.02, -0.95] : [-0.75, 1.04, -1.05], tall ? 72 : 56),
        shot(tall ? [-5.3, 1.98, 2.98] : [-4.68, 1.94, 3.72], tall ? [-0.92, 1.0, -0.96] : [-0.76, 1.02, -1.06], tall ? 71.5 : 54),
        10,
        t,
      ),
      cast: {
        salma: act("salma", t, {
          at: { x: SALMA_STOP_AT[0], y: SALMA_STOP_AT[1], z: SALMA_STOP_AT[2] },
          heading: 2.15,
          rest: "clasp",
          bow: 0.08,
          watch: gazeAt,
        }),
      },
      things: [...bellKnockThings(t, "still"), ...heroHands(t, 0.99, false), { model: "watchers", at: [0, 0, 0] }, ...heads],
    };
  },
];

// ============================================================================
// Things & Models Registry
// ============================================================================

const THINGS: Record<string, () => PaintMesh> = {
  bell: towerBell,
  crackFlare: bellCrackFlare,
  strikeClapper: bellStrikeClapper,
  watchers: watchersBodies,
  ...Object.fromEntries(HERO_CLOCKS.flatMap((hc) => [
    [`${hc.id}_h`, () => animatedHand(22.0, 1.9, 0.85, hc.scale)],
    [`${hc.id}_m`, () => animatedHand(32.0, 1.4, 1.55, hc.scale)],
  ])),
  ...Object.fromEntries(WATCHERS.map((w) => [`head_${w.id}`, () => watcherHead(w.kind, w.shawlHex)])),
};

export const dream: DreamCutscene = {
  shots: SHOTS,
  room: buildTowerRoom,
  things: THINGS,
  models: [
    { name: "tower-bell", build: towerBell },
  ],
};
