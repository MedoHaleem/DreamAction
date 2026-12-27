import { act, between, glide, mix, ramp, shot, type V3, walkAt, type Walk } from "../ending";
import { C } from "../kit";
import { FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, Skin, type Vec3 } from "../mesh";
import type { HandPlace, Place } from "../pose";
import type { Elsewhere } from "../view";
import {
  bricks, type DreamCutscene, DREAMT, hand, light, moved, type Range, type Shot, solid, stamp, type Thing, workshop,
} from "./shared";

/**
 * Sayed's dream (`train`, 4 shots): an endless night train where he carries his trays down the aisle
 * toward an open iron oven; each loaf he throws in makes the train run faster and shakes heavy steamer
 * trunks down off the overhead racks, and there is no brake on the wall.
 */

const { PI, cos, sin, sqrt } = Math;

// ---------- Hero prop 1: riveted cast-iron train oven (183.4 x 210 x 217.3 cm) ----------

/**
 * Enormous riveted black cast-iron round oven/firebox on a stepped plinth, with a flanged chimney,
 * 5 grate bars across its roaring open mouth, and a heavy round hinged door swung open forward-right.
 * Built in centimetres around the origin (`+x` left/side, `+y` up, `+z` front) to match
 * `docs/campaign/reference/views/train-oven/parts.json`.
 */
export function trainOven(): PaintMesh {
  const mesh = new PaintMesh();
  const { at, box, cut, pair } = workshop(mesh);
  const iron: Look = { color: hex("#232833"), id: mesh.freshId() };
  const ironDark: Look = { color: hex("#1b202b"), id: mesh.freshId() };
  const ironBand: Look = { color: hex("#303746"), id: mesh.freshId() };
  const collarIron: Look = { color: hex("#3b4354"), id: mesh.freshId() };
  const doorFace: Look = { color: hex("#333b4a"), id: mesh.freshId() };
  const rivetLook: Look = { color: hex("#636e84"), id: mesh.freshId() };
  const bore: Look = { color: hex("#141720"), id: mesh.freshId() };
  const flameDeep: Look = { color: hex("#8a2f10"), glow: 1.25, id: mesh.freshId() };
  const flameMid: Look = { color: hex("#d45614"), glow: 1.95, id: mesh.freshId() };
  const flameBright: Look = { color: hex("#ff8f22"), glow: 2.6, id: mesh.freshId() };
  const flameCore: Look = { color: hex("#ffbf4a"), glow: 2.95, id: mesh.freshId() };

  const cy = 90.4;
  const fine = (look: Look): Look => ({ map: FINE_STROKES, ...look });

  /** Horizontal surface of revolution around the front (+z) axis at `(side = 0, up = cy)`. */
  const drum = (profile: readonly (readonly [front: number, radius: number])[], look: Look, around = 36): void => {
    const named = fine(look);
    for (let i = 0; i < profile.length - 1; i++) {
      const [z0, r0] = profile[i]!;
      const [z1, r1] = profile[i + 1]!;
      const dz = z1 - z0;
      const dr = r1 - r0;
      const len = Math.hypot(dz, dr) || 1;
      // Outward normal for increasing z along exterior: radial = +dz/len, axial = -dr/len.
      const nr = dz / len;
      const nz = -dr / len;
      for (let s = 0; s < around; s++) {
        const a0 = (s / around) * PI * 2;
        const a1 = ((s + 1) / around) * PI * 2;
        const [c0, s0, c1, s1] = [cos(a0), sin(a0), cos(a1), sin(a1)];
        const p00 = at(c0 * r0, cy + s0 * r0, z0);
        const p10 = at(c1 * r0, cy + s1 * r0, z0);
        const p11 = at(c1 * r1, cy + s1 * r1, z1);
        const p01 = at(c0 * r1, cy + s0 * r1, z1);
        const n0: Vec3 = [c0 * nr, s0 * nr, nz];
        const n1: Vec3 = [c1 * nr, s1 * nr, nz];
        if (r0 > 0.01) mesh.tri(p00, p10, p11, n0, n1, n1, named);
        if (r1 > 0.01) mesh.tri(p00, p11, p01, n0, n1, n0, named);
      }
    }
  };

  /** Small rounded rivet stud at `(side, up, front)` extending along unit direction `dir`. */
  const rivet = (sx: number, sy: number, sz: number, dir: Vec3, r = 1.05, h = 1.15, look = rivetLook): void => {
    const a = at(sx - dir[0] * 0.4, sy - dir[1] * 0.4, sz - dir[2] * 0.4);
    const b = at(sx + dir[0] * h, sy + dir[1] * h, sz + dir[2] * h);
    mesh.bar(a, b, r / 100, fine(look), 5);
  };

  // --- Plinth (stepped iron base plate + saddle tucked cleanly inside the lower drum curve) ---
  box([-67.1, 67.1], [0, 4.4], [-75.6, 85.4], ironDark);
  box([-60.8, 60.8], [4.4, 22.0], [-69.4, 79.4], iron);
  // Sloped inner cradle shoulders rising smoothly from the saddle top (y=22) into the drum curve.
  pair((side) => {
    cut(side([46.0, 60.8]), [[-68.0, 21.6], [-62.0, 26.8], [64.0, 26.8], [73.0, 21.6]], iron);
  });
  box([-48.0, 48.0], [18.0, 31.0], [-66.0, 68.0], ironDark);

  // --- Boiler drum body (horizontal cylinder with 3 raised riveted bands & dished front head) ---
  drum([
    [-78.6, 0],
    [-78.4, 46.0],
    [-77.4, 65.5],
    [-75.4, 76.2],
    [-73.2, 78.8],
  ], iron, 40);
  // Rear raised riveted band (radius 80.3 + rivets to 81.2)
  drum([
    [-73.2, 78.8],
    [-72.4, 80.3],
    [-66.6, 80.3],
    [-65.8, 78.6],
  ], ironBand, 40);
  // Rear cylinder barrel
  drum([
    [-65.8, 78.6],
    [-28.0, 78.6],
  ], iron, 40);
  // Prominent mid-rear double-riveted raised boiler strap
  drum([
    [-28.0, 78.6],
    [-27.2, 80.5],
    [-16.2, 80.5],
    [-15.4, 78.6],
  ], ironBand, 40);
  // Front cylinder barrel
  drum([
    [-15.4, 78.6],
    [57.2, 78.6],
  ], iron, 40);
  // Front raised riveted band
  drum([
    [57.2, 78.6],
    [58.0, 80.3],
    [63.8, 80.3],
    [64.6, 78.8],
  ], ironBand, 40);
  // Dished front boiler head curving down cleanly into the firebox collar at r = 44.
  drum([
    [64.6, 78.8],
    [68.6, 75.8],
    [72.2, 68.8],
    [75.0, 57.2],
    [76.4, 44.0],
  ], iron, 40);

  // Back inspection cover plate & radial seam straps (matching back.jpg).
  drum([
    [-79.0, 0],
    [-79.0, 34.0],
    [-78.6, 34.2],
    [-78.6, 44.0],
    [-77.8, 44.4],
  ], collarIron, 30);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    rivet(cos(a) * 39.0, cy + sin(a) * 39.0, -78.6, [0, 0, -1], 1.5, 0.8, rivetLook);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2;
    rivet(cos(a) * 31.5, cy + sin(a) * 31.5, -78.9, [0, 0, -1], 0.85, 0.55, rivetLook);
  }
  for (const ang of [PI / 2, -PI / 6, (-5 * PI) / 6]) {
    const [ca, sa] = [cos(ang), sin(ang)];
    mesh.bar(at(ca * 44.5, cy + sa * 44.5, -77.0), at(ca * 74.0, cy + sa * 74.0, -75.0), 0.022, fine(ironBand), 5);
    for (let k = 0; k < 5; k++) {
      const r = 48 + k * 6;
      rivet(ca * r, cy + sa * r, -77.6 + k * 0.35, [0, 0, -1], 0.9, 0.65, rivetLook);
    }
  }
  box([-2.4, 2.4], [cy + 44, cy + 73], [71.0, 75.4], ironBand);

  // Perimeter rivets around front & rear flanges, mid-rear double band, and front/back inner rings.
  for (let i = 0; i < 52; i++) {
    const a = (i / 52) * PI * 2;
    const [ca, sa] = [cos(a), sin(a)];
    // Studs around front & rear bands reaching radius 81.2 cm (matching 162.4 cm diameter!)
    rivet(ca * 80.1, cy + sa * 80.1, 60.9, [ca, sa, 0], 1.05, 1.05, rivetLook);
    rivet(ca * 80.1, cy + sa * 80.1, -69.5, [ca, sa, 0], 1.05, 1.05, rivetLook);
    if (i % 2 === 0) {
      rivet(ca * 80.2, cy + sa * 80.2, -24.4, [ca, sa, 0], 0.95, 0.9, rivetLook);
      rivet(ca * 80.2, cy + sa * 80.2, -19.0, [ca, sa, 0], 0.95, 0.9, rivetLook);
      rivet(ca * 70.0, cy + sa * 70.0, 71.8, [0, 0, 1], 1.0, 0.75, rivetLook);
      rivet(ca * 70.0, cy + sa * 70.0, -76.4, [0, 0, -1], 1.0, 0.75, rivetLook);
    }
  }

  // --- Chimney (centred at side=0, front=+19.8, up=165..210) ---
  const chZ = 19.8;
  mesh.lathe(0, 1.65, chZ / 100, [
    [0.245, 0],
    [0.215, 0.025],
    [0.175, 0.06],
    [0.152, 0.10],
    [0.149, 0.415],
    [0.169, 0.418],
    [0.169, 0.446],
    [0.164, 0.45],
    [0.128, 0.45],
    [0.126, 0.35],
    [0, 0.35],
  ], fine(iron), 22);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    rivet(cos(a) * 20.5, 168.5, chZ + sin(a) * 20.5, [cos(a) * 0.6, 0.8, sin(a) * 0.6], 1.1, 0.9, rivetLook);
  }
  for (let u = 177; u <= 204; u += 4.5) {
    rivet(-1.5, u, chZ + 14.8, [0, 0, 1], 0.75, 0.65, rivetLook);
    rivet(1.5, u, chZ + 14.8, [0, 0, 1], 0.75, 0.65, rivetLook);
    rivet(-1.5, u, chZ - 14.8, [0, 0, -1], 0.75, 0.65, rivetLook);
    rivet(1.5, u, chZ - 14.8, [0, 0, -1], 0.75, 0.65, rivetLook);
  }

  // --- Bolted firebox collar & recessed roaring firebox mouth ---
  drum([
    [75.6, 44.0],
    [80.2, 44.0],
    [80.8, 42.6],
    [80.8, 34.4],
    [79.6, 33.8],
    [62.0, 33.8],
  ], collarIron, 32);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2 + PI / 10;
    rivet(cos(a) * 39.2, cy + sin(a) * 39.2, 80.7, [0, 0, 1], 1.75, 1.0, rivetLook);
  }

  // Recessed glowing firebox wall + solidly anchored volumetric flame beds (zero LOOSE pieces!).
  const disc = (r: number, z: number, look: Look, segs = 28): void => {
    const named = fine(look);
    const ctr = at(0, cy, z);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * PI * 2;
      const a1 = ((i + 1) / segs) * PI * 2;
      mesh.tri(ctr, at(cos(a0) * r, cy + sin(a0) * r, z), at(cos(a1) * r, cy + sin(a1) * r, z), [0, 0, 1], [0, 0, 1], [0, 0, 1], named);
    }
  };
  disc(34.2, 62.2, bore, 28);
  disc(34.0, 62.8, flameDeep, 28);

  /** Flame relief layer extruded forward from `zBack` to `zFront` so every layer is physically joined to the hearth. */
  const flameLayer = (pts: readonly Range[], zBack: number, zFront: number, look: Look): void => {
    const named = fine(look);
    const p0 = at(pts[0]![0], cy + pts[0]![1], zFront);
    for (let i = 1; i < pts.length - 1; i++) {
      mesh.tri(p0, at(pts[i]![0], cy + pts[i]![1], zFront), at(pts[i + 1]![0], cy + pts[i + 1]![1], zFront), [0, 0, 1], [0, 0, 1], [0, 0, 1], named);
    }
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i]!;
      const [x1, y1] = pts[(i + 1) % pts.length]!;
      mesh.quad(at(x0, cy + y0, zBack), at(x1, cy + y1, zBack), at(x1, cy + y1, zFront), at(x0, cy + y0, zFront), named);
    }
  };
  flameLayer([
    [0, -32], [25, -21], [31, -4], [27, 7], [17, 13], [8, 16], [0, 19], [-10, 15], [-21, 10], [-29, 0], [-25, -21],
  ], 62.5, 65.5, flameMid);
  flameLayer([
    [0, -32], [22, -23], [27, -10], [19, -2], [9, 3], [-2, 4], [-13, 0], [-24, -10], [-21, -24],
  ], 65.2, 68.2, flameBright);
  flameLayer([
    [0, -31], [15, -26], [19, -17], [10, -11], [0, -9], [-11, -12], [-18, -18], [-14, -26],
  ], 67.8, 70.6, flameCore);

  // 5 dark iron horizontal grate bars spanning the lower half of the firebox opening.
  for (const barUp of [62.4, 68.3, 74.2, 80.1, 86.0]) {
    const dy = barUp - cy;
    const half = sqrt(Math.max(1, 34.5 * 34.5 - dy * dy));
    box([-half, half], [barUp - 1.15, barUp + 1.15], [75.0, 78.2], ironDark);
  }

  // --- Hinged cast-iron firebox door (swung open forward-right, matching both front.jpg 183.4 & side.jpg 217.3 cm!) ---
  const [hx, hz] = [42.0, 79.5];
  for (const u of [78.4, 102.4]) {
    box([37.5, 44.5], [u - 3.0, u + 3.0], [77.5, 81.8], ironBand);
    mesh.bar(at(hx, u - 5.2, hz), at(hx, u + 5.2, hz), 0.018, fine(rivetLook), 8);
  }

  // Door local frame: `u` runs along the open door face away from the hinge, `v` runs up, `w` is door normal.
  // Tuned to `theta = 44.0 deg`, `doorRx = 35.6`, `doorRy = 42.5` -> hits `wide = 183.4 cm` and `deep = 217.3 cm`!
  const theta = (44.0 * PI) / 180;
  const [ct, st] = [cos(theta), sin(theta)];
  const [doorRx, doorRy] = [35.6, 42.5];
  const doorCenterU = 35.6;
  const doorPt = (u: number, v: number, w: number): Vec3 =>
    at(hx + u * ct - w * st, cy + v, hz + u * st + w * ct);
  const nIn: Vec3 = [-st, 0, ct];
  const nOut: Vec3 = [st, 0, -ct];

  // Solid thick cast-iron door with outer bevelled lip & inner recessed rim.
  const doorSegs = 36;
  const doorLayers: readonly [scaleR: number, w: number][] = [
    [0, -3.1],
    [0.89, -3.1],
    [0.94, -2.1],
    [1.0, -1.9],
    [1.0, 2.2],
    [0.94, 2.8],
    [0.88, 2.8],
    [0.86, 1.4],
    [0, 1.4],
  ];
  for (let i = 0; i < doorLayers.length - 1; i++) {
    const [k0, w0] = doorLayers[i]!;
    const [k1, w1] = doorLayers[i + 1]!;
    const [rx0, ry0, rx1, ry1] = [doorRx * k0, doorRy * k0, doorRx * k1, doorRy * k1];
    const dw = w1 - w0;
    const dr = (rx1 - rx0 + ry1 - ry0) / 2;
    const len = Math.hypot(dw, dr) || 1;
    const nr = dw / len;
    const nw = -dr / len;
    const layerLook = fine(i === 3 || i === 4 ? ironBand : doorFace);
    for (let s = 0; s < doorSegs; s++) {
      const a0 = (s / doorSegs) * PI * 2;
      const a1 = ((s + 1) / doorSegs) * PI * 2;
      const [c0, s0, c1, s1] = [cos(a0), sin(a0), cos(a1), sin(a1)];
      const p00 = doorPt(doorCenterU + c0 * rx0, s0 * ry0, w0);
      const p10 = doorPt(doorCenterU + c1 * rx0, s1 * ry0, w0);
      const p11 = doorPt(doorCenterU + c1 * rx1, s1 * ry1, w1);
      const p01 = doorPt(doorCenterU + c0 * rx1, s0 * ry1, w1);
      const normOf = (c: number, sv: number): Vec3 => [c * ct * nr - st * nw, sv * nr, c * st * nr + ct * nw];
      const na = normOf(c0, s0);
      const nb = normOf(c1, s1);
      if (k0 > 0.01) mesh.tri(p00, p11, p10, na, nb, nb, layerLook);
      if (k1 > 0.01) mesh.tri(p00, p01, p11, na, na, nb, layerLook);
    }
  }

  // Vertical centre seam strap, hinge straps & perimeter rivets on the visible inner door face (`w = +1.4`).
  const doorBox = (u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, look: Look): void => {
    const named = fine(look);
    const p = (u: number, v: number, w: number): Vec3 => doorPt(u, v, w);
    mesh.quad(p(u0, v0, w1), p(u1, v0, w1), p(u1, v1, w1), p(u0, v1, w1), named, nIn);
    mesh.quad(p(u1, v0, w0), p(u0, v0, w0), p(u0, v1, w0), p(u1, v1, w0), named, nOut);
    mesh.quad(p(u0, v1, w1), p(u1, v1, w1), p(u1, v1, w0), p(u0, v1, w0), named, [0, 1, 0]);
    mesh.quad(p(u0, v0, w0), p(u1, v0, w0), p(u1, v0, w1), p(u0, v0, w1), named, [0, -1, 0]);
    mesh.quad(p(u1, v0, w1), p(u1, v0, w0), p(u1, v1, w0), p(u1, v1, w1), named, [ct, 0, st]);
    mesh.quad(p(u0, v0, w0), p(u0, v0, w1), p(u0, v1, w1), p(u0, v1, w0), named, [-ct, 0, -st]);
  };
  doorBox(doorCenterU - 2.1, doorCenterU + 2.1, -36.0, 36.0, 1.3, 2.2, ironBand);
  for (const v of [-12.0, 12.0]) {
    doorBox(-2.0, 21.5, v - 2.5, v + 2.5, 1.3, 3.0, collarIron);
    for (const u of [8.0, 17.0]) {
      const q = doorPt(u, v, 2.8);
      mesh.bar(q, [q[0] + nIn[0] * 0.009, q[1], q[2] + nIn[2] * 0.009], 0.011, fine(rivetLook), 5);
    }
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2;
    const q = doorPt(doorCenterU + cos(a) * (doorRx * 0.78), sin(a) * (doorRy * 0.78), 1.3);
    mesh.bar(q, [q[0] + nIn[0] * 0.01, q[1], q[2] + nIn[2] * 0.01], 0.009, fine(rivetLook), 5);
  }

  // Two latch lugs embedded solidly into the curved door edge + continuous gap-free S-shaped cast-iron handle.
  for (const v of [-16.5, 16.5]) {
    const rimU = doorCenterU + doorRx * sqrt(1 - (v / doorRy) ** 2);
    doorBox(rimU - 3.0, rimU + 2.8, v - 2.1, v + 2.1, -1.7, 2.1, ironBand);
  }
  const edgeU = doorCenterU + doorRx;
  const handleAnchors: readonly [number, number][] = [
    [edgeU - 1.5, 1.5],
    [edgeU + 2.0, 0.8],
    [edgeU + 4.4, -0.5],
    [edgeU + 5.6, -3.2],
    [edgeU + 6.4, -6.5],
    [edgeU + 8.4, -9.8],
    [edgeU + 10.2, -13.0],
    [edgeU + 9.6, -15.6],
    [edgeU + 8.6, -17.6],
  ];
  // Build continuous miter-free swept tube segments with overlapping joint collars so zero cracks appear.
  for (let i = 0; i < handleAnchors.length - 1; i++) {
    const [u0, v0] = handleAnchors[i]!;
    const [u1, v1] = handleAnchors[i + 1]!;
    const [du, dv] = [u1 - u0, v1 - v0];
    const len = Math.hypot(du, dv) || 1;
    const pad = 0.65 / len;
    mesh.bar(
      doorPt(u0 - du * pad, v0 - dv * pad, 0.2),
      doorPt(u1 + du * pad, v1 + dv * pad, 0.2),
      0.0155,
      fine(ironBand),
      8,
    );
  }

  return mesh;
}

// ---------- Hero prop 2: vintage steamer trunk (placeholder until ref-steward delivers steamer-trunk) ----------

/** Heavy curved-lid vintage steamer trunk with flush riveted hardwood battens, antique brass corners, buckles & side handles (~84.6 x 50 x 50 cm). */
export function steamerTrunk(): PaintMesh {
  const mesh = new PaintMesh();
  const { at, box, cut, pair } = workshop(mesh);
  const fine = (look: Look): Look => ({ map: FINE_STROKES, ...look });
  const leather: Look = { color: hex("#523426"), id: mesh.freshId() };
  const lidLeather: Look = { color: hex("#603d2c"), id: mesh.freshId() };
  const batten: Look = { color: hex("#342018"), id: mesh.freshId() };
  const strap: Look = { color: hex("#261915"), id: mesh.freshId() };
  // Tarnished antique bronze-brass (non-emissive so furnace fire stays the hottest accent in frame).
  const brass: Look = { color: hex("#866835"), id: mesh.freshId() };
  const brassSpec: Look = { color: hex("#a68446"), id: mesh.freshId() };
  const brassDark: Look = { color: hex("#5c4625"), id: mesh.freshId() };
  const iron: Look = { color: C.metalDark, id: mesh.freshId() };

  // Lower trunk chest (side [-37.5, 37.5], up [0, 36.5], front [-22.5, 22.5]) + base feet pads.
  box([-37.5, 37.5], [1.2, 36.5], [-22.5, 22.5], leather);
  box([-38.0, 38.0], [0, 1.8], [-23.0, 23.0], batten);
  box([-38.4, 38.4], [35.4, 38.2], [-23.3, 23.3], batten);

  // Gracefully arched dome lid (up 37.0 -> 49.4 across front [-22.5, 22.5]) via smooth 16-step curved `cut`.
  const lidProfile = (rF: number, yBase: number, yCrown: number): readonly Range[] => {
    const pts: Range[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * PI;
      pts.push([cos(a) * rF, yBase + sin(a) * (yCrown - yBase)]);
    }
    return pts;
  };
  cut([-37.6, 37.6], lidProfile(22.5, 37.0, 49.3), lidLeather);
  // End-cap wooden arched frames enclosing the dome lid cleanly (outer radius 23.2, crown 50.0).
  pair((side) => {
    cut(side([35.2, 38.3]), lidProfile(23.2, 36.8, 50.0), batten);
  });

  // Horizontal hardwood slat battens wrapping the lower chest + 4 recessed arched dome slats sitting strictly INSIDE end caps!
  for (const u of [[11.0, 14.0], [23.8, 26.8]] as const) box([-38.2, 38.2], u, [-23.1, 23.1], batten);
  for (const angDeg of [32, 66, 114, 148]) {
    const a = (angDeg * PI) / 180;
    const f = cos(a) * 21.8;
    const u = 37.0 + sin(a) * 11.7;
    // Outer bar surface reaches 21.8 + 0.9 = 22.7 < 23.2 end-cap arch, and x stops at ±35.2 flush inside end caps!
    mesh.bar(at(-35.2, u, f), at(35.2, u, f), 0.009, fine(batten), 6);
  }

  // Twin leather cinch straps wrapping cleanly around the chest AND over the curved dome lid + antique brass buckles.
  pair((side) => {
    const sr = side([17.8, 22.8]);
    box(sr, [0.4, 37.8], [-23.5, 23.5], strap);
    cut(sr, lidProfile(23.1, 37.0, 49.8), strap);
    const [s0, s1] = sr;
    const sm = (s0 + s1) / 2;
    box([sm - 3.1, sm + 3.1], [27.0, 32.8], [23.0, 24.4], brass);
    box([sm - 1.6, sm + 1.6], [28.4, 31.4], [23.8, 24.6], strap);
    box([sm - 2.8, sm + 2.8], [33.8, 40.6], [22.9, 24.5], brass);
    box([sm - 1.4, sm + 1.4], [36.0, 38.4], [24.2, 24.9], brassDark);
    box([sm - 2.6, sm + 2.6], [33.6, 40.2], [-24.1, -22.8], brass);
    mesh.bar(at(sm - 2.6, 36.9, -24.1), at(sm + 2.6, 36.9, -24.1), 0.009, fine(brassDark), 6);

    for (const u of [[0, 6.4], [32.8, 39.0]] as const) {
      for (const f of [[-23.5, -17.6], [17.6, 23.5]] as const) box(side([32.6, 38.6]), u, f, brass);
    }
    const dir = side([1, 2])[0] > 0 ? 1 : -1;
    const hx = dir * 38.2;
    for (const f of [-6.8, 6.8]) box(side([37.4, 39.6]), [18.5, 24.5], [f - 1.6, f + 1.6], brass);
    mesh.wire([
      at(hx - dir * 0.4, 21.5, -6.8),
      at(hx + dir * 2.0, 21.5, -5.0),
      at(hx + dir * 2.6, 21.2, 0),
      at(hx + dir * 2.0, 21.5, 5.0),
      at(hx - dir * 0.4, 21.5, 6.8),
    ], 0.015, fine(strap), 6);
  });

  // Centre antique brass keyhole hasp lock plate + subtle burnished highlight edge & tack rivets.
  box([-4.4, 4.4], [31.2, 41.2], [22.8, 24.2], brass);
  box([-3.6, 3.6], [40.2, 41.2], [23.6, 24.3], brassSpec);
  box([-1.8, 1.8], [32.6, 39.4], [24.0, 24.8], brassDark);
  box([-0.6, 0.6], [33.8, 35.8], [24.7, 25.0], iron);
  for (const sx of [-30, -10, 10, 30]) {
    mesh.bar(at(sx, 36.8, 23.2), at(sx, 36.8, 23.9), 0.008, fine(brassSpec), 5);
    mesh.bar(at(sx, 36.8, -23.9), at(sx, 36.8, -23.2), 0.008, fine(brassSpec), 5);
  }
  return mesh;
}

// ---------- Round domed Egyptian baladi loaves (single thrown loaf + stacked rack crown) ----------

/** Adds one sculpted round domed baladi loaf (radius `r` m, dome `h` m) at `(cx, cy, cz)`. */
function addDomedLoaf(mesh: PaintMesh, cx: number, cy: number, cz: number, r = 0.115, h = 0.056, furnaceLit = false): void {
  // Warm golden-terracotta bread crust with generous warm glow so cool sea-green ceiling light NEVER shifts bread olive!
  const crust: Look = { color: hex(furnaceLit ? "#d87a2c" : "#e49456"), glow: furnaceLit ? 0.78 : 0.74, map: FINE_STROKES, id: mesh.freshId() };
  const crown: Look = { color: hex(furnaceLit ? "#f2a650" : "#f6c08a"), glow: furnaceLit ? 0.90 : 0.86, map: FINE_STROKES, id: mesh.freshId() };
  const char: Look = { color: hex(furnaceLit ? "#703014" : "#964622"), glow: furnaceLit ? 0.30 : 0.38, map: FINE_STROKES, id: mesh.freshId() };
  // Plump rounded dome profile (14 segments around — never a flat hexagon!).
  mesh.lathe(cx, cy, cz, [
    [0, 0], [r * 0.84, 0], [r, h * 0.34], [r * 0.96, h * 0.62], [r * 0.74, h * 0.88], [r * 0.38, h * 0.98], [0, h],
  ], crust, 14);
  if (furnaceLit) {
    // Bright orange furnace-glow under-rim & bottom catch-light so airborne loaves read warm toasted ochre-orange!
    mesh.lathe(cx, cy - 0.002, cz, [
      [0, 0], [r * 0.88, 0.002], [r * 1.03, h * 0.30], [r * 0.98, h * 0.50],
    ], { color: hex("#ff8822"), glow: 1.35, map: FINE_STROKES, id: mesh.freshId() }, 14);
  }
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const [a0, a1] = [(i / segs) * PI * 2, ((i + 1) / segs) * PI * 2];
    mesh.tri(
      [cx, cy + h + 0.002, cz],
      [cx + cos(a0) * r * 0.68, cy + h * 0.90, cz + sin(a0) * r * 0.68],
      [cx + cos(a1) * r * 0.68, cy + h * 0.90, cz + sin(a1) * r * 0.68],
      [0, 1, 0], [0, 1, 0], [0, 1, 0], crown,
    );
  }
  // Toasted oven blister marks across the domed top.
  for (const [dx, dz, sr] of [[0.30, 0.22, 0.19], [-0.34, -0.15, 0.17], [0.06, -0.36, 0.15]] as const) {
    for (let i = 0; i < 6; i++) {
      const [a0, a1] = [(i / 6) * PI * 2, ((i + 1) / 6) * PI * 2];
      mesh.tri(
        [cx + dx * r, cy + h + 0.0025, cz + dz * r],
        [cx + (dx + cos(a0) * sr) * r, cy + h * 0.95, cz + (dz + sin(a0) * sr) * r],
        [cx + (dx + cos(a1) * sr) * r, cy + h * 0.95, cz + (dz + sin(a1) * sr) * r],
        [0, 1, 0], [0, 1, 0], [0, 1, 0], char,
      );
    }
  }
}

/** A warm toasted round domed Egyptian baladi loaf (⌀ 24 cm) lit from below by furnace orange for mid-air throws. */
function flatLoaf(): PaintMesh {
  const mesh = new PaintMesh();
  addDomedLoaf(mesh, 0, 0, 0, 0.122, 0.062, true);
  return mesh;
}

/**
 * Stacked 2–3-high mound of plump 14-segment domed round baladi loaves (⌀ ~23 cm) crowning Sayed's wooden head rack,
 * covering the baked rack's angular upper slabs and matching `dream_train.webp`'s generous piled loaves.
 */
function rackLoafPile(): PaintMesh {
  const mesh = new PaintMesh();
  const loaves: readonly [x: number, y: number, z: number, r: number, h: number][] = [
    // Perimeter ring enveloping the lower/mid rack loaves smoothly
    [-0.18, 0.068, -0.32, 0.118, 0.058],
    [0.02, 0.070, -0.33, 0.118, 0.058],
    [0.18, 0.068, -0.31, 0.116, 0.056],
    [-0.19, 0.070, -0.10, 0.120, 0.058],
    [0.17, 0.070, -0.09, 0.118, 0.058],
    [-0.19, 0.068, 0.12, 0.118, 0.058],
    [0.17, 0.068, 0.13, 0.118, 0.058],
    [-0.18, 0.070, 0.32, 0.116, 0.056],
    [0.02, 0.068, 0.33, 0.118, 0.058],
    [0.18, 0.070, 0.31, 0.116, 0.056],
    // Second plump tier capping the upper baked slabs cleanly (y = 0.116..0.174)
    [-0.10, 0.116, -0.22, 0.118, 0.058],
    [0.11, 0.118, -0.20, 0.118, 0.058],
    [-0.11, 0.120, 0.01, 0.120, 0.058],
    [0.11, 0.116, 0.02, 0.118, 0.058],
    [-0.09, 0.118, 0.22, 0.118, 0.058],
    [0.11, 0.116, 0.21, 0.116, 0.056],
    // Third stacked crown tier (y = 0.162..0.222, matching dream_train.webp's lush domed mound!)
    [-0.02, 0.160, -0.11, 0.115, 0.058],
    [0.02, 0.162, 0.10, 0.115, 0.058],
  ];
  for (const [x, y, z, r, h] of loaves) addDomedLoaf(mesh, x, y, z, r, h, false);
  return mesh;
}

/** Burst of 10 bright orange-gold sparks & flour motes erupting from the oven mouth as a loaf enters. */
function loafTrail(): PaintMesh {
  const mesh = new PaintMesh();
  const flour: Look = { color: hex("#f5e4c8"), glow: 1.2, map: FINE_STROKES, id: mesh.freshId() };
  const spark: Look = { color: hex("#ff9624"), glow: 2.9, map: FINE_STROKES, id: mesh.freshId() };
  const hot: Look = { color: hex("#ffd05c"), glow: 3.2, map: FINE_STROKES, id: mesh.freshId() };
  for (const [x, y, z, s, k] of [
    [-0.20, 0.11, 0.06, 0.024, 2],
    [0.21, 0.14, 0.10, 0.022, 1],
    [-0.11, 0.23, 0.16, 0.022, 2],
    [0.12, -0.09, 0.14, 0.023, 1],
    [-0.25, -0.04, 0.22, 0.021, 1],
    [0.26, 0.03, 0.24, 0.022, 2],
    [-0.06, 0.16, 0.28, 0.021, 2],
    [0.09, 0.24, 0.34, 0.020, 1],
    [-0.15, -0.11, 0.32, 0.020, 0],
    [0.17, 0.08, 0.40, 0.021, 2],
  ] as const) {
    mesh.box(x, y, z, s, s, s * 2.8, k === 2 ? hot : k === 1 ? spark : flour, "");
  }
  return mesh;
}

/** Layered smooth curved purple night clouds and 8-10 tapered speed-bent star streaks per window. */
function nightStreaks(side: -1 | 1): PaintMesh {
  const mesh = new PaintMesh();
  const next = random(side > 0 ? 73 : 137);
  const nx = -side;
  const quadOut = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look): void => {
    const named: Look = { map: LONG_STROKES, ...look, id: look.id ?? mesh.freshId() };
    if (side > 0) mesh.quad(a, b, c, d, named, [nx, 0, 0]);
    else mesh.quad(b, a, d, c, named, [nx, 0, 0]);
  };
  // Continuous vertical night-sky gradient backdrop (bruised indigo -> cobalt -> misty dusk violet, zero harsh black!).
  const skyBands: readonly [y0: number, y1: number, col: string, g: number][] = [
    [-0.4, 0.95, "#191c4a", 0.36],
    [0.95, 1.32, "#24245e", 0.44],
    [1.32, 1.66, "#312b74", 0.50],
    [1.66, 2.08, "#252460", 0.44],
    [2.08, 4.2, "#161a44", 0.32],
  ];
  for (const [y0, y1, col, g] of skyBands) {
    quadOut([side * 1.68, y0, -36], [side * 1.68, y0, 36], [side * 1.68, y1, 36], [side * 1.68, y1, -36], { color: hex(col), glow: g });
  }
  // Smooth 14-segment nested soft curved billowing cloud streams (outer misty violet + inner lavender crest, zero sharp triangles!).
  const segs = 14;
  const bandPairs: readonly [outer: string, inner: string][] = [
    ["#3e2d7d", "#6a4db0"],
    ["#4d3690", "#8262c8"],
    ["#332870", "#5b449e"],
  ];
  for (let i = 0; i < 64; i++) {
    const z0 = -34 + i * 1.04 + (next() - 0.5) * 0.35;
    const len = 3.2 + next() * 2.8;
    const yBase = 0.96 + (i % 5) * 0.21 + (next() - 0.5) * 0.08;
    const maxH = 0.24 + next() * 0.20;
    const amp = 0.09 + next() * 0.09;
    const phase = next() * PI * 2;
    const [oCol, iCol] = bandPairs[i % bandPairs.length]!;
    const xOut = side * (1.42 - (i % 4) * 0.09);
    const xIn = side * (1.36 - (i % 4) * 0.09);
    const outerLook: Look = { color: hex(oCol), glow: 0.52, id: mesh.freshId() };
    const innerLook: Look = { color: hex(iCol), glow: 0.72, id: mesh.freshId() };
    for (let s = 0; s < segs; s++) {
      const [u0, u1] = [s / segs, (s + 1) / segs];
      const [za, zb] = [z0 + len * u0, z0 + len * u1];
      const [ya, yb] = [yBase + amp * sin(u0 * PI * 1.5 + phase), yBase + amp * sin(u1 * PI * 1.5 + phase)];
      const [e0, e1] = [sin(u0 * PI), sin(u1 * PI)];
      const [ha, hb] = [maxH * e0, maxH * e1];
      quadOut([xOut, ya - ha * 0.5, za], [xOut, yb - hb * 0.5, zb], [xOut, yb + hb * 0.5, zb], [xOut, ya + ha * 0.5, za], outerLook);
      const [ia, ib] = [ha * 0.42, hb * 0.42];
      quadOut([xIn, ya + ha * 0.08 - ia * 0.5, za], [xIn, yb + hb * 0.08 - ib * 0.5, zb], [xIn, yb + hb * 0.08 + ib * 0.5, zb], [xIn, ya + ha * 0.08 + ia * 0.5, za], innerLook);
    }
  }
  // Abundant tapered speed-bent star streaks (8-10 visible per window!) curving gently with the train's velocity.
  const starWarm: Look = { color: hex("#ffebb3"), glow: 2.25 };
  const starPale: Look = { color: hex("#e4e0ff"), glow: 2.05 };
  for (let i = 0; i < 240; i++) {
    const z = -34 + i * 0.28 + (next() - 0.5) * 0.18;
    const y = 0.96 + next() * 0.98;
    const len = 0.18 + next() * 0.42;
    const thick = 0.008 + next() * 0.007;
    const bend = (next() - 0.3) * 0.055;
    const x = side * (0.60 + (i % 4) * 0.08);
    const look = i % 3 === 0 ? starWarm : starPale;
    const [z1, z2, z3] = [z + len * 0.25, z + len * 0.75, z + len];
    const [y1, y2, y3] = [y + bend * 0.4, y + bend * 0.9, y + bend];
    // Tapered 3-part needle streak (pointed ends, wider luminous core)
    quadOut([x, y, z], [x, y1 - thick * 0.5, z1], [x, y1 + thick * 0.5, z1], [x, y + 0.002, z], look);
    quadOut([x, y1 - thick * 0.5, z1], [x, y2 - thick * 0.45, z2], [x, y2 + thick * 0.45, z2], [x, y1 + thick * 0.5, z1], look);
    quadOut([x, y2 - thick * 0.45, z2], [x, y3, z3], [x, y3 + 0.002, z3], [x, y2 + thick * 0.45, z2], look);
  }
  return mesh;
}

/** Layered rounded furnace flame plume & rising sparks pulsing inside the firebox (behind the grate bars). */
function fireSurge(): PaintMesh {
  const mesh = new PaintMesh();
  const { at } = workshop(mesh);
  const bright: Look = { color: hex("#ffb540"), glow: 2.9, map: FINE_STROKES, id: mesh.freshId() };
  const hot: Look = { color: hex("#ff741a"), glow: 2.4, map: FINE_STROKES, id: mesh.freshId() };
  const fan = (pts: readonly Range[], z: number, look: Look): void => {
    const p0 = at(pts[0]![0], pts[0]![1], z);
    for (let i = 1; i < pts.length - 1; i++) {
      mesh.tri(p0, at(pts[i]![0], pts[i]![1], z), at(pts[i + 1]![0], pts[i + 1]![1], z), [0, 0, 1], [0, 0, 1], [0, 0, 1], look);
    }
  };
  fan([[0, 0], [22, 6], [28, 22], [18, 36], [7, 42], [-2, 46], [-13, 38], [-25, 24], [-21, 7]], 0, hot);
  fan([[0, 2], [16, 8], [19, 20], [9, 30], [0, 34], [-10, 29], [-18, 19], [-14, 7]], 1.4, bright);
  // Floating glowing sparks drifting out past the firebox throat.
  for (const [ex, ey, ez] of [[-16, 36, 12], [14, 42, 16], [-5, 48, 10], [20, 28, 18], [-21, 22, 15], [6, 32, 22]] as const) {
    mesh.box(ex / 100, ey / 100, ez / 100, 0.022, 0.022, 0.022, bright, "");
  }
  return mesh;
}

// ---------- Train carriage room ----------

/** Carriage interior coordinates in metres (`-z` is forward toward the oven, `+z` stretches endlessly back). */
export const CAR = {
  halfW: 1.75,
  wallH: 2.46,
  roofH: 3.14,
  zFront: -8.0,
  zBack: 14.0,
  ovenZ: -6.95,
  aisleHalf: 0.72,
  rackY: 2.32,
  brakeAt: [-1.72, 1.42, -2.18] as V3,
} as const;

/** Oven firebox mouth in world metres (where Sayed's loaves land). */
export const OVEN_MOUTH: V3 = [0, 0.905, CAR.ovenZ + 0.82];

const WINDOW_BAYS = [-4.6, -2.6, -0.6, 1.4, 3.4, 5.4, 7.4, 9.4, 11.4] as const;

function room(): Elsewhere {
  const mesh = new PaintMesh();
  const brick = bricks(mesh);
  const { cut } = workshop(mesh);
  const { halfW, wallH, roofH, zFront, zBack, ovenZ, rackY } = CAR;

  // Cool indigo / sea-green carriage shell so blazing orange furnace fire creates vivid warm-vs-cold contrast!
  const plankA: Look = { color: hex("#1a2730"), skin: Skin.wood, id: mesh.freshId() };
  const plankB: Look = { color: hex("#22323d"), skin: Skin.wood, id: mesh.freshId() };
  const aisleRun: Look = { color: hex("#293b46"), skin: Skin.wood, id: mesh.freshId() };
  const wallLower: Look = { color: hex("#1d313a"), skin: Skin.wood, id: mesh.freshId() };
  const wallUpper: Look = { color: hex("#2a444e"), skin: Skin.plaster, id: mesh.freshId() };
  const trimWood: Look = { color: hex("#392620"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  const trimDark: Look = { color: hex("#241815"), skin: Skin.wood, map: FINE_STROKES, id: mesh.freshId() };
  const ceiling: Look = { color: hex("#223244"), skin: Skin.plaster, id: mesh.freshId() };
  const ceilingRib: Look = { color: hex("#304358"), map: FINE_STROKES, id: mesh.freshId() };
  const cushion: Look = { color: hex("#2d3e4c"), map: FINE_STROKES, id: mesh.freshId() };
  const cushionShade: Look = { color: hex("#22303c"), map: FINE_STROKES, id: mesh.freshId() };
  const cushionPiping: Look = { color: hex("#425868"), map: FINE_STROKES, id: mesh.freshId() };
  const iron: Look = { color: hex("#202836"), map: FINE_STROKES, id: mesh.freshId() };
  const bulkheadPlate: Look = { color: hex("#192130"), skin: Skin.stone, id: mesh.freshId() };
  const bulkheadRib: Look = { color: hex("#273244"), map: FINE_STROKES, id: mesh.freshId() };
  const rackWood: Look = { color: hex("#34251e"), map: FINE_STROKES, id: mesh.freshId() };
  const rackRail: Look = { color: hex("#524436"), map: FINE_STROKES, id: mesh.freshId() };
  const brass: Look = { color: hex("#7c6236"), map: FINE_STROKES, id: mesh.freshId() };
  const lampGlass: Look = { color: hex("#e8b672"), glow: 0.95, map: FINE_STROKES, id: mesh.freshId() };

  // --- Wooden carriage floor planks running down the endless aisle (naturally lit by the blazing furnace lamps!) ---
  const strips = 10;
  const sw = (halfW * 2) / strips;
  for (let i = 0; i < strips; i++) {
    const x0 = -halfW + i * sw;
    const look = i >= 3 && i <= 6 ? (i % 2 ? aisleRun : plankB) : (i % 2 ? plankA : plankB);
    mesh.quad([x0, 0, zBack + 8], [x0 + sw, 0, zBack + 8], [x0 + sw, 0, zFront], [x0, 0, zFront], look, [0, 1, 0]);
  }
  // Sub-floor slab so no light bleeds underneath.
  brick([-halfW - 0.16, halfW + 0.16], [-0.14, -0.005], [zFront - 0.2, zBack + 8.2], { color: hex("#141c28") }, "");

  // --- Vaulted arched carriage ceiling + transverse structural ribs ---
  const archPts: readonly [number, number][] = [
    [-halfW, wallH], [-1.52, 2.76], [-1.04, 3.00], [-0.45, 3.12], [0.45, 3.12], [1.04, 3.00], [1.52, 2.76], [halfW, wallH],
  ];
  for (let i = 0; i < archPts.length - 1; i++) {
    const [x0, y0] = archPts[i]!;
    const [x1, y1] = archPts[i + 1]!;
    const [dx, dy] = [x1 - x0, y1 - y0];
    const len = Math.hypot(dx, dy) || 1;
    // Inward-downward normal
    const n: Vec3 = [dy / len, -dx / len, 0];
    mesh.quad([x0, y0, zFront], [x1, y1, zFront], [x1, y1, zBack + 8], [x0, y0, zBack + 8], ceiling, n);
  }
  // Transverse curved ribs every 2 m + muted warm ceiling globes down the centreline.
  for (let z = -7.6; z <= 13.6; z += 2.0) {
    for (let i = 0; i < archPts.length - 1; i++) {
      const [x0, y0] = archPts[i]!;
      const [x1, y1] = archPts[i + 1]!;
      mesh.bar([x0 * 0.985, y0 - 0.03, z], [x1 * 0.985, y1 - 0.03, z], 0.036, ceilingRib, 5);
    }
    if (z >= -4.6 && z <= 10.6 && Math.round((z + 4.6) / 2) % 2 === 0) {
      mesh.lathe(0, roofH - 0.16, z, [[0, 0], [0.075, 0.02], [0.095, 0.08], [0.07, 0.13]], lampGlass, 10);
      mesh.lathe(0, roofH - 0.04, z, [[0.11, 0], [0.11, 0.03], [0, 0.03]], { map: FINE_STROKES, ...brass }, 10);
    }
  }
  // Longitudinal roof ventilator rails.
  for (const x of [-0.46, 0.46]) mesh.bar([x, roofH - 0.04, zFront], [x, roofH - 0.04, zBack + 8], 0.026, ceilingRib, 5);

  // --- Side walls with large mullioned carriage windows ---
  // Note: the pier around `z = -2.18` on the left wall (`x = -halfW`) is widened slightly to host the empty brake spot!
  const [sill, head] = [0.94, 1.88];
  for (const side of [-1, 1] as const) {
    const xIn = side * halfW;
    const xOut = side * (halfW + 0.14);
    const xr: Range = side < 0 ? [xOut, xIn] : [xIn, xOut];
    // Lower wainscoted dado wall & upper frieze above windows.
    brick(xr, [0, sill], [zFront, zBack], wallLower);
    brick(xr, [head, wallH + 0.05], [zFront, zBack], wallUpper, "");
    // Dado moulding & skirting rail along the interior wall face.
    const trimX: Range = side < 0 ? [xIn, xIn + 0.035] : [xIn - 0.035, xIn];
    brick(trimX, [sill - 0.05, sill + 0.02], [zFront, zBack], trimWood);
    brick(trimX, [0, 0.12], [zFront, zBack], trimDark);

    // Solid wall piers between windows (left pier at z = -2.18 is extra broad for the empty brake wall!).
    const openings: Range[] = WINDOW_BAYS.map((cz) => {
      if (side < 0 && Math.abs(cz - (-2.6)) < 0.01) return [-3.42, -2.56];
      if (side < 0 && Math.abs(cz - (-0.6)) < 0.01) return [-1.72, -0.02];
      return [cz - 0.68, cz + 0.68];
    });
    const edges = [zFront, ...openings.flat(), zBack];
    for (let i = 0; i < edges.length; i += 2) brick(xr, [sill, head], [edges[i]!, edges[i + 1]!], wallUpper);

    // Window frames, mullions, and upper transom bars (matching dream_train.webp).
    const frameX: Range = side < 0 ? [xIn - 0.06, xIn + 0.025] : [xIn - 0.025, xIn + 0.06];
    for (const [z0, z1] of openings) {
      brick(frameX, [sill, sill + 0.045], [z0, z1], trimWood, "");
      brick(frameX, [head - 0.045, head], [z0, z1], trimWood, "");
      brick(frameX, [1.58, 1.625], [z0, z1], trimWood, "");
      brick(frameX, [sill, head], [z0, z0 + 0.05], trimWood, "");
      brick(frameX, [sill, head], [z1 - 0.05, z1], trimWood, "");
      // Subtle centre mullion bar across the upper transom
      brick(frameX, [1.62, head], [(z0 + z1) / 2 - 0.02, (z0 + z1) / 2 + 0.02], trimWood, "");
    }
  }

  // --- Unmistakably EMPTY Emergency Brake Mounting Spot on the bare left wall pier (x = -1.72, z = -2.18) ---
  // NO inner gold panel, NO nameplate, NO overhead sconce: ONLY a hollow weathered perimeter frame directly over bare
  // carriage plaster, pale scrape marks, 4 dark empty recessed bolt holes, and a sheared-off 6 cm iron pipe stub!
  const [bx, by, bz] = CAR.brakeAt;
  const darkHole: Look = { color: hex("#0d1218"), map: FINE_STROKES, id: mesh.freshId() };
  const boltRim: Look = { color: hex("#424d5c"), map: FINE_STROKES, id: mesh.freshId() };
  const scrapeMark: Look = { color: hex("#5a747c"), map: FINE_STROKES, id: mesh.freshId() };
  // Hollow 4-strip perimeter frame mounted directly onto the bare cool-slate wall (zero inner panel!)
  brick([bx - 0.02, bx + 0.016], [by + 0.22, by + 0.26], [bz - 0.17, bz + 0.17], trimWood, "");
  brick([bx - 0.02, bx + 0.016], [by - 0.26, by - 0.22], [bz - 0.17, bz + 0.17], trimWood, "");
  brick([bx - 0.02, bx + 0.016], [by - 0.22, by + 0.22], [bz - 0.17, bz - 0.135], trimWood, "");
  brick([bx - 0.02, bx + 0.016], [by - 0.22, by + 0.22], [bz + 0.135, bz + 0.17], trimWood, "");
  // Pale diagonal scrape & chisel marks across the bare slate plaster where a brake lever was never bolted
  mesh.bar([bx - 0.015, by + 0.08, bz - 0.08], [bx - 0.015, by - 0.07, bz + 0.07], 0.008, scrapeMark, 4);
  mesh.bar([bx - 0.015, by + 0.03, bz - 0.09], [bx - 0.015, by - 0.11, bz + 0.04], 0.006, scrapeMark, 4);
  mesh.bar([bx - 0.015, by + 0.12, bz - 0.02], [bx - 0.015, by + 0.01, bz + 0.08], 0.006, scrapeMark, 4);
  // Four stark dark recessed empty bolt holes at the mounting corners (zero handle, zero bolts!)
  for (const dy of [-0.145, 0.145]) for (const dz of [-0.085, 0.085]) {
    mesh.bar([bx - 0.022, by + dy, bz + dz], [bx - 0.006, by + dy, bz + dz], 0.021, boltRim, 8);
    mesh.bar([bx - 0.022, by + dy, bz + dz], [bx + 0.002, by + dy, bz + dz], 0.014, darkHole, 8);
  }
  // Dead dark cast-iron air-brake conduit pipe descending from ceiling, ending in a sheared-off 6 cm raw iron stub!
  const stubBright: Look = { color: hex("#6a7788"), map: FINE_STROKES, id: mesh.freshId() };
  mesh.bar([bx + 0.010, by + 0.25, bz], [bx + 0.010, wallH, bz], 0.018, iron, 6);
  brick([bx - 0.015, bx + 0.022], [by + 0.145, by + 0.215], [bz - 0.035, bz + 0.035], boltRim, "");
  // Sheared-off 6.5 cm iron stub jutting awkwardly from the dead mounting collar where the lever shaft would have hung
  mesh.bar([bx + 0.005, by + 0.18, bz], [bx + 0.072, by + 0.155, bz + 0.018], 0.016, stubBright, 7);
  mesh.bar([bx + 0.062, by + 0.158, bz + 0.015], [bx + 0.076, by + 0.152, bz + 0.020], 0.010, darkHole, 6);

  // --- Dark riveted cast-iron locomotive bulkhead behind the open iron oven (z = zFront) ---
  brick([-halfW - 0.1, halfW + 0.1], [0, roofH + 0.05], [zFront - 0.18, zFront], bulkheadPlate);
  // Heavy riveted steel vertical boiler stiffeners & horizontal plate seams flanking the oven (dark iron, never brown!).
  for (const x of [-1.42, -1.04, 1.04, 1.42]) {
    brick([x - 0.055, x + 0.055], [0, wallH + 0.35], [zFront, zFront + 0.07], bulkheadRib);
  }
  for (const y of [0.68, 1.48, 2.22]) {
    brick([-halfW, halfW], [y - 0.038, y + 0.038], [zFront, zFront + 0.06], bulkheadRib);
  }
  // Smoke flue collar connecting the top of trainOven's chimney (`y = 2.08, z = ovenZ + 0.198`) up into the vaulted roof.
  mesh.lathe(0, 2.08, ovenZ + 0.198, [[0.172, 0], [0.165, 0.14], [0.162, 1.00]], { map: FINE_STROKES, ...iron }, 18);

  // Stamp the hero trainOven squarely at the far end of the aisle, facing +Z toward Sayed!
  stamp(mesh, trainOven(), { x: 0, y: 0, z: ovenZ, heading: 0 });

  // --- Trailing vestibule & receding next carriage (z = zBack..zBack+8) so the train looks endless ---
  const doorway = 0.62;
  brick([-halfW, -doorway], [0, roofH], [zBack, zBack + 0.16], wallLower);
  brick([doorway, halfW], [0, roofH], [zBack, zBack + 0.16], wallLower);
  brick([-doorway, doorway], [2.05, roofH], [zBack, zBack + 0.16], wallLower, "");
  brick([-doorway - 0.05, -doorway], [0, 2.08], [zBack - 0.03, zBack + 0.19], trimWood);
  brick([doorway, doorway + 0.05], [0, 2.08], [zBack - 0.03, zBack + 0.19], trimWood);
  brick([-doorway - 0.05, doorway + 0.05], [2.04, 2.11], [zBack - 0.03, zBack + 0.19], trimWood, "");
  // Darkened trailing car walls extending behind the open vestibule doorway.
  const darkCar: Look = { color: hex("#1d2b3b"), skin: Skin.plaster, id: mesh.freshId() };
  brick([-halfW - 0.1, -halfW], [0, wallH], [zBack + 0.16, zBack + 8.0], darkCar);
  brick([halfW, halfW + 0.1], [0, wallH], [zBack + 0.16, zBack + 8.0], darkCar);
  brick([-halfW, halfW], [0, roofH], [zBack + 7.9, zBack + 8.1], { color: hex("#162030") });

  // --- Paired sculpted vintage passenger benches with 6 cm bevelled cushions & curved wooden armrests ---
  const benchZs = [-3.55, -1.65, 0.35, 2.35, 4.35, 6.35, 8.35, 10.35, 12.35];
  for (const bzPos of benchZs) {
    const zCm = bzPos * 100;
    for (const side of [-1, 1] as const) {
      // Leave open floor space right beside the empty brake wall pier on the left (`side = -1, z = -1.65`).
      if (side < 0 && Math.abs(bzPos - (-1.65)) < 0.05) continue;
      const xOut = side * (halfW - 0.04);
      const xIn = side * 0.78;
      const bxR: Range = side < 0 ? [xOut, xIn] : [xIn, xOut];
      const padR: Range = side < 0 ? [xOut + 0.02, xIn - 0.055] : [xIn + 0.055, xOut - 0.02];
      const padCm: Range = [padR[0] * 100, padR[1] * 100];
      // Solid wooden centre partition spine + moulded curved top crest rail
      brick(bxR, [0.24, 1.03], [bzPos - 0.042, bzPos + 0.042], trimDark);
      mesh.bar([bxR[0], 1.06, bzPos], [bxR[1], 1.06, bzPos], 0.046, trimWood, 7);
      // Cast-iron bench end-frame with arched curved armrests & rounded scroll front noses (no chunky bricks!)
      const ax0 = side < 0 ? xIn - 0.055 : xIn;
      const ax1 = side < 0 ? xIn : xIn + 0.055;
      const axMid = (ax0 + ax1) / 2;
      const axCm: Range = [ax0 * 100, ax1 * 100];
      // Grounded cast-iron floor runner + sculpted curved lower side apron
      brick([ax0 - 0.008, ax1 + 0.008], [0, 0.045], [bzPos - 0.42, bzPos + 0.42], iron);
      cut(axCm, [
        [zCm - 38, 4.5], [zCm - 42, 34], [zCm - 36, 44], [zCm + 36, 44], [zCm + 42, 34], [zCm + 38, 4.5],
      ], trimDark);
      // Two front & rear upright armrest posts + gracefully curved rounded wooden armrest bar with scrolled tips
      for (const dir of [-1, 1] as const) {
        mesh.bar([axMid, 0.42, bzPos + dir * 0.36], [axMid, 0.61, bzPos + dir * 0.39], 0.020, iron, 6);
        mesh.bar([axMid, 0.62, bzPos + dir * 0.42], [axMid, 0.59, bzPos + dir * 0.455], 0.028, trimWood, 7);
      }
      mesh.bar([axMid, 0.625, bzPos - 0.42], [axMid, 0.625, bzPos + 0.42], 0.030, trimWood, 8);
      // Twin deeply sculpted 6 cm bevelled seat cushions + contoured curved lumbar backrests (`cut` profiles!)
      for (const dir of [-1, 1] as const) {
        const s = dir;
        // Solid timber seat box apron under cushion
        brick(padR, [0.27, 0.34], [dir < 0 ? bzPos - 0.41 : bzPos + 0.042, dir < 0 ? bzPos - 0.042 : bzPos + 0.41], trimDark, "");
        // Sculpted 6 cm bevelled upholstered seat cushion (chamfered front knee nose + crowned top pad)
        cut(padCm, [
          [zCm + s * 4.2, 34],
          [zCm + s * 42.5, 34],
          [zCm + s * 47.0, 39.5],
          [zCm + s * 46.2, 44.5],
          [zCm + s * 40.5, 49.0],
          [zCm + s * 10.0, 48.0],
          [zCm + s * 4.2, 45.5],
        ], cushion);
        // Sculpted contoured lumbar & shoulder backrest cushion with 6 cm top bevel
        cut(padCm, [
          [zCm + s * 4.2, 46.5],
          [zCm + s * 16.5, 49.5],
          [zCm + s * 18.0, 64.0],
          [zCm + s * 14.5, 81.0],
          [zCm + s * 13.0, 96.0],
          [zCm + s * 7.5, 102.0],
          [zCm + s * 4.2, 101.0],
        ], cushionShade);
        // Subtle piped upholstery seam bar dividing lower lumbar bolster from upper backrest
        mesh.bar([padR[0], 0.78, bzPos + s * 0.155], [padR[1], 0.78, bzPos + s * 0.155], 0.015, cushionPiping, 6);
      }
    }
  }

  // --- Overhead slatted luggage racks raised high (`rackY = 2.26`, `xEdge = ±1.26`) with matte dark rails (zero glow!) ---
  const rackZ0 = -5.4;
  const rackZ1 = 13.4;
  for (const side of [-1, 1] as const) {
    const xWall = side * (halfW - 0.02);
    const xEdge = side * 1.26;
    for (let k = 0; k < 5; k++) {
      const rx = mix(xWall, xEdge, (k + 0.5) / 5);
      mesh.bar([rx, rackY, rackZ0], [rx, rackY, rackZ1], 0.013, k === 4 ? rackRail : rackWood, 4);
    }
    mesh.bar([xEdge, rackY + 0.052, rackZ0], [xEdge, rackY + 0.052, rackZ1], 0.014, rackRail, 5);
    // Compact curved iron brackets tucked cleanly into the upper wall-ceiling junction
    for (let z = -5.2; z <= 13.0; z += 2.0) {
      mesh.bar([xWall, rackY - 0.015, z], [xEdge, rackY - 0.008, z], 0.016, iron, 4);
      mesh.bar([xWall, rackY - 0.16, z], [mix(xWall, xEdge, 0.54), rackY - 0.008, z], 0.014, iron, 4);
      mesh.bar([xEdge, rackY - 0.008, z], [xEdge, rackY + 0.052, z], 0.013, rackRail, 4);
    }
  }

  // Stationary overhead steamer trunks along the far-right and rear luggage racks (forward-left rack stays clear above Sayed's tray!).
  const trunk = steamerTrunk();
  const staticTrunks: readonly [x: number, y: number, z: number, heading: number][] = [
    [1.48, rackY + 0.012, -4.55, -PI / 2 - 0.04],
    [-1.48, rackY + 0.012, 0.9, PI / 2 - 0.06],
    [1.48, rackY + 0.012, 1.2, -PI / 2 + 0.07],
    [-1.48, rackY + 0.012, 3.6, PI / 2 + 0.04],
    [1.48, rackY + 0.012, 4.1, -PI / 2 - 0.05],
    [-1.48, rackY + 0.012, 6.8, PI / 2 - 0.03],
    [1.48, rackY + 0.012, 7.2, -PI / 2 + 0.04],
  ];
  for (const [tx, ty, tz, th] of staticTrunks) stamp(mesh, trunk, { x: tx, y: ty, z: tz, heading: th });

  return {
    mesh,
    river: false,
    lamps: [
      // Focused blazing orange furnace firelight warming the oven, Sayed, and front aisle without washing the whole car!
      light(0, 0.96, ovenZ + 0.92, "#ff6014", 3.9, 7.4),
      light(0, 1.18, ovenZ + 2.25, "#ff8224", 1.50, 5.6),
      // Cool sea-green / indigo moonlight along the carriage windows & ceiling vault for rich warm-vs-cold contrast!
      light(-1.46, 1.54, -3.6, "#3a6e8c", 0.48, 4.0),
      light(1.46, 1.54, -3.6, "#3a6e8c", 0.48, 4.0),
      light(-1.32, 1.56, -2.18, "#4c7890", 0.36, 2.8),
      light(-1.46, 1.54, -0.2, "#356684", 0.50, 4.4),
      light(1.46, 1.54, -0.2, "#356684", 0.50, 4.4),
      light(0, 2.76, -2.2, "#2f5374", 0.34, 5.2),
      light(0, 2.76, 2.4, "#2c4e6e", 0.32, 5.2),
      // Subtle dim warm pool down the receding rear aisle
      light(0, 2.72, 6.0, "#7c5a3c", 0.14, 4.0),
    ],
    walls: [
      solid([-halfW - 0.2, halfW + 0.2], [zFront - 0.25, zFront - 0.05], roofH),
    ],
  };
}

// ---------- Dynamic staging helpers & 4 shots ----------

/** Damps oscillation smoothly to zero well before `AT_REST` so static frames settle cleanly. */
const settle = (t: number): number => 1 - ramp(14, 18, t);

/** Exterior streaking clouds & starlight gliding backward (`+z`) past the carriage windows at safe speed (< 1.65 m/s). */
function streaksAt(t: number, boost = 0): Thing[] {
  // Integrate smooth speed: base 0.96 m/s + smooth acceleration after first loaf lands (~+0.54 m/s, max < 1.65 m/s).
  const clamped = Math.min(t, 16);
  const afterThrow = Math.max(0, clamped - 2.82);
  const travel = clamped * 0.96 + boost * afterThrow * 0.48;
  const z = -6.0 + Math.min(20.0, travel);
  return [
    { model: "streakL", at: [-CAR.halfW - 0.65, 0, z] },
    { model: "streakR", at: [CAR.halfW + 0.65, 0, z] },
  ];
}

/** One tumbling steamer trunk: starts on an overhead rack, rocks, tips off, falls (<1.65 m/s) and settles in the aisle. */
interface FallTrunk {
  model: string;
  side: -1 | 1;
  rackZ: number;
  landX: number;
  landZ: number;
  landTurn: number;
  landTip: number;
  start: number;
  dur: number;
}

const FALLING_TRUNKS: readonly FallTrunk[] = [
  // trunk0 drops from the left rack into the wide-open brake-wall bay (clear of Sayed, oven, and benches!).
  { model: "trunk0", side: -1, rackZ: -2.75, landX: -0.26, landZ: -2.80, landTurn: 0.36, landTip: 0, start: 2.35, dur: 2.32 },
  // trunk1 drops from the right rack cleanly down beside the far aisle (already low below oven sightline by t=4.4!).
  { model: "trunk1", side: 1, rackZ: -3.38, landX: 0.34, landZ: -3.45, landTurn: -0.42, landTip: 0, start: 2.75, dur: 2.34 },
  // trunk2 tumbles dramatically off the left rack mid-air at t=4.4 completely clear of Sayed and the oven!
  { model: "trunk2", side: -1, rackZ: -1.92, landX: -0.22, landZ: -2.02, landTurn: 0.58, landTip: 0, start: 3.45, dur: 2.34 },
];

const TRUNK_MID = 0.25;

function fallingTrunk(cfg: FallTrunk, t: number): Thing {
  const startAt: V3 = [cfg.side * 1.48, CAR.rackY + TRUNK_MID + 0.01, cfg.rackZ];
  const edgeX = startAt[0] - cfg.side * 0.16;
  const endAt: V3 = [cfg.landX, TRUNK_MID + 0.005, cfg.landZ];
  const slide = ramp(cfg.start - 0.55, cfg.start, t);
  const k = ramp(cfg.start, cfg.start + cfg.dur, t);
  if (k <= 0) {
    const tremor = (sin(t * 9.5 + cfg.rackZ) * 0.07 * slide * (1 - slide)) || 0;
    return {
      model: cfg.model,
      at: [mix(startAt[0], edgeX, slide), startAt[1], startAt[2]],
      turn: cfg.side > 0 ? -PI / 2 : PI / 2,
      tip: tremor + 0.18 * slide,
      heading: cfg.side > 0 ? -PI / 2 : PI / 2,
      middle: TRUNK_MID,
    };
  }
  // Smooth C1 fall clear of bench edges, capped safely below 1.55 m/s (< 0.052 m/frame).
  const x = mix(edgeX, endAt[0], k) - cfg.side * 0.18 * sin(PI * k);
  const y = mix(startAt[1], endAt[1], k) + 0.05 * sin(PI * k) * (1 - k);
  const z = mix(startAt[2], endAt[2], k);
  const startTurn = cfg.side > 0 ? -PI / 2 : PI / 2;
  const tumble = k < 1 ? mix(0.18, 1.25, sin(PI * k * 0.85)) : cfg.landTip;
  return {
    model: cfg.model,
    at: [x, y, z],
    turn: mix(startTurn, cfg.landTurn, k),
    tip: mix(tumble, cfg.landTip, ramp(0.78, 1.0, k)),
    heading: cfg.side > 0 ? -PI / 2 + 0.25 * k : PI / 2 - 0.25 * k,
    middle: TRUNK_MID,
  };
}

/** Sayed's walk down the middle of the aisle in Shot 0. */
const AISLE_WALK: Walk = { from: { x: 0.02, z: -0.95 }, to: { x: -0.02, z: -3.55 }, pace: 0.48 };

/** Sayed's throwing stance in Shot 1 (braced slightly left, angled so his +X right throwing arm & face read cleanly!). */
const THROWER: Place = { x: -0.30, y: 0, z: -4.02, heading: PI - 0.28, scale: 0.99 };
/** Sayed's frozen stance in Shot 2 (between the tumbled trunk pile and the roaring firebox!). */
const FROZEN: Place = { x: -0.34, y: 0, z: -4.85, heading: PI + 0.06, scale: 0.99 };
/** Sayed standing closer to aisle centre in Shot 3 (55+ cm horizontal & 25 cm vertical air clear of left rack!). */
const AT_BRAKE: Place = { x: -0.22, y: 0, z: -2.42, heading: -0.92, scale: 0.99 };

/**
 * Left hand pressing cleanly flush UNDER the wooden bread rack slats (zero slat penetration, tighter over head-ring!).
 * In `pose.ts` `carried()`, `heldL.p = handL.p + fingers * 0.128 + palm * 0.029`, so wrist `[0.14, 1.672, 0.01]` puts
 * the rack underside squarely at `[0.14, 1.800, 0.039]` resting on his cloth head-ring with fingertips flush beneath.
 */
function holdRackLeft(): HandPlace {
  return { at: [0.14, 1.672, 0.01], fingers: [0, 1, 0], palm: [0, 0, 1] };
}

/** Tracks Sayed's exact `heldL` bone world origin so the 14-segment domed baladi loaf mound crowns his rack flush! */
function rackLoavesOn(at: { x: number; z: number }, heading: number, scale = 0.99): Thing {
  const [c, s] = [cos(heading), sin(heading)];
  return {
    model: "rackLoaves",
    at: [at.x + (0.14 * c + 0.039 * s) * scale, 1.800 * scale, at.z + (-0.14 * s + 0.039 * c) * scale],
    turn: heading,
  };
}

/** One loaf-throw cycle: reach up to rack -> wind back -> whip forward -> release loaf straight into the firebox! */
interface ThrowBeat {
  model: string;
  grab: number;
  wind: number;
  release: number;
  land: number;
}

const THROWS: readonly ThrowBeat[] = [
  { model: "loaf0", grab: 0.42, wind: 0.96, release: 1.48, land: 2.90 },
  { model: "loaf1", grab: 4.12, wind: 4.66, release: 5.18, land: 6.60 },
];

/**
 * Right-hand world targets (in metres) during a loaf throw from `THROWER`.
 * Since `THROWER` faces `-z` (`heading ≈ PI`), Sayed's RIGHT side is `+x` in world space.
 */
const GRAB_AT: V3 = [THROWER.x + 0.14, 1.82, THROWER.z - 0.02];
const WIND_AT: V3 = [THROWER.x + 0.42, 1.38, THROWER.z + 0.16];
const RELEASE_AT: V3 = [THROWER.x + 0.30, 1.10, THROWER.z - 0.38];
const FOLLOW_AT: V3 = [THROWER.x + 0.24, 1.00, THROWER.z - 0.44];
const READY_AT: V3 = [THROWER.x + 0.28, 0.94, THROWER.z - 0.04];

function throwRightHand(t: number): HandPlace {
  // Natural relaxed downward-hanging arm between throws (no stiff palm-up waiter pose!).
  const ready = hand(THROWER, -1, READY_AT, [0.12, -0.94, 0.32], [-0.92, -0.18, 0.34]);
  const grab = hand(THROWER, -1, GRAB_AT, [-0.12, 0.88, 0.45], [-0.85, 0.1, -0.5]);
  const wind = hand(THROWER, -1, WIND_AT, [0.42, 0.18, 0.88], [-0.25, 0.92, -0.28]);
  const release = hand(THROWER, -1, RELEASE_AT, [0.06, 0.04, 0.99], [-0.20, 0.86, -0.46]);
  // Relaxed downward-angled follow-through after letting the loaf fly into the fire.
  const follow = hand(THROWER, -1, FOLLOW_AT, [-0.10, -0.34, 0.93], [-0.52, -0.82, -0.22]);

  const beat = (b: ThrowBeat): HandPlace | null => {
    if (t < b.grab - 0.45 || t > b.release + 1.15) return null;
    if (t < b.grab) return moved(ready, grab, ramp(b.grab - 0.45, b.grab, t));
    if (t < b.wind) return moved(grab, wind, ramp(b.grab, b.wind, t));
    if (t < b.release) return moved(wind, release, ramp(b.wind, b.release, t));
    if (t < b.release + 0.42) return moved(release, follow, ramp(b.release, b.release + 0.42, t));
    return moved(follow, ready, ramp(b.release + 0.42, b.release + 1.15, t));
  };
  return beat(THROWS[0]!) ?? beat(THROWS[1]!) ?? ready;
}

/** Shot 3 free right hand: lifted open in disbelief beside the empty brake wall, then drops naturally as Sayed turns. */
function brakeRightHand(t: number, turnBack: number): HandPlace {
  // Local coordinates for Sayed's right hand (`side = -1`): open palm lifted forward-right toward the empty brake wall.
  const gesture: HandPlace = {
    at: [-0.26, 1.34, 0.42],
    fingers: [-0.32, 0.28, 0.90],
    palm: [-0.28, 0.92, -0.26],
    weight: 1 - turnBack,
  };
  const drop: HandPlace = {
    at: [-0.24, 0.92, 0.08],
    fingers: [-0.12, -0.95, 0.28],
    palm: [0.92, -0.18, 0.34],
    weight: Math.max(0, 1 - turnBack * 1.4),
  };
  return moved(gesture, drop, ramp(3.4, 5.2, t));
}

/** Loaf lands dead-centre INSIDE the roaring firebox grate (`side 0, up 88 cm, front 74 cm` inside `trainOven`). */
const LOAF_LAND: V3 = [0, 0.88, CAR.ovenZ + 0.74];

function thrownLoaf(b: ThrowBeat, t: number): Thing | null {
  if (t < b.grab || t >= b.land + 0.06) return null;
  if (t < b.release) {
    const w = ramp(b.grab, b.wind, t);
    const r = ramp(b.wind, b.release, t);
    const pos: V3 = r > 0 ? between(WIND_AT, RELEASE_AT, r) : between(GRAB_AT, WIND_AT, w);
    return { model: b.model, at: pos, tip: 0.36 * w + 0.30 * r, heading: PI, turn: r * 1.2, middle: 0.031 };
  }
  // Low crisp trajectory plunging dead-centre INTO the grate (`~40 cm` in front of collar at grate height around k=0.74),
  // pitched ~40° (`0.70 rad`) straight into the fire mouth!
  const k = Math.min(1, (t - b.release) / (b.land - b.release));
  const at: V3 = [
    mix(RELEASE_AT[0], LOAF_LAND[0], k) + 0.015 * sin(PI * k),
    mix(RELEASE_AT[1], LOAF_LAND[1], k) + 0.065 * sin(PI * k),
    mix(RELEASE_AT[2], LOAF_LAND[2], k),
  ];
  return { model: b.model, at, tip: 0.68 + 0.06 * k, heading: PI, turn: 1.2 + k * 4.2, middle: 0.031 };
}

/** Burst of 10 glowing orange-gold sparks erupting forward out of the roaring firebox mouth as each loaf arrives. */
function activeTrail(t: number): Thing | null {
  for (const b of THROWS) {
    if (t < b.land - 0.55 || t > b.land + 0.65) continue;
    const u = Math.max(0, Math.min(1, (t - (b.land - 0.55)) / 1.2));
    return {
      model: "loafTrail",
      at: [0, OVEN_MOUTH[1] + 0.02 + 0.06 * sin(PI * u), OVEN_MOUTH[2] - 0.02 + u * 0.42],
      turn: u * 0.6,
    };
  }
  return null;
}

/** Furnace flame flare recessed safely behind the 5 iron grate bars (`z = CAR.ovenZ + 0.71`). */
function ovenFlare(t: number): Thing | null {
  const pulse = THROWS.reduce((best, b) => {
    const a = ramp(b.land - 0.12, b.land + 0.14, t) * (1 - ramp(b.land + 0.14, b.land + 0.78, t));
    return Math.max(best, a);
  }, 0);
  if (pulse < 0.04) return null;
  return { model: "fireSurge", at: [0, 0.62 + 0.04 * pulse, CAR.ovenZ + 0.71] };
}

/**
 * Tumbled, non-overlapping steamer trunks in Shot 2 (≥11 cm pure air between every pair!):
 * - `trunk0`: upended standing on its narrow end (`tip = PI/2`, flush on `y = 0`)
 * - `trunk1`: tipped `25°` (`tip = 0.44`) leaning against the left bench edge (`flush on y = 0`)
 * - `trunk2`: fallen angled across the foreground aisle, cleanly above the bottom dialogue bar (`y > -0.50`)!
 */
export const SHOT2_TRUNKS: readonly Thing[] = [
  { model: "trunk0", at: [0.34, 0.423, -4.15], turn: 0.20, tip: PI / 2, heading: -PI / 2, middle: TRUNK_MID },
  { model: "trunk1", at: [-0.42, 0.332, -3.34], turn: PI / 2 + 0.12, tip: 0.44, heading: -PI / 2, middle: TRUNK_MID },
  { model: "trunk2", at: [0.22, 0.252, -2.42], turn: 0.32, tip: 0, heading: 0, middle: TRUNK_MID },
];

const SHOTS: readonly Shot[] = [
  // 0. "A train. I'm carrying my trays down the middle of it, and at the far end there's an oven with its door open."
  (t, tall) => {
    const walk = walkAt(AISLE_WALK, t);
    const glance = t > 2.4 && t < 3.9;
    const sway = (0.018 * sin(t * 2.1) * settle(t)) || 0;
    const base = glide(
      shot(tall ? [0.44, 1.62, 1.95] : [0.56, 1.56, 1.45], tall ? [-0.18, 1.16, -6.2] : [-0.04, 1.16, -6.2], tall ? 50 : 48),
      shot(tall ? [0.38, 1.54, -0.55] : [0.48, 1.48, -1.02], tall ? [-0.14, 1.14, -6.2] : [-0.02, 1.14, -6.2], tall ? 47 : 44),
      9.5,
      t,
    );
    return {
      ...DREAMT,
      camera: { ...base, up: [sway, 1, 0] },
      cast: {
        sayed: act("sayed", t, {
          at: walk,
          heading: PI,
          speed: walk.speed,
          stride: walk.stride,
          rest: "act",
          hands: { 1: holdRackLeft() },
          watch: glance ? [-1.8, 1.48, walk.z - 1.2] : OVEN_MOUTH,
        }),
      },
      things: [
        ...streaksAt(t, 0),
        rackLoavesOn(walk, PI),
        ...FALLING_TRUNKS.map((cfg) => fallingTrunk(cfg, 0)),
      ],
    };
  },

  // 1. "I throw in a loaf, and it goes faster. The trunks come down off the racks behind me. So I throw in another."
  (t, tall) => {
    const surge = ramp(THROWS[0]!.land, THROWS[0]!.land + 1.5, t);
    const sway = ((0.016 + 0.024 * surge) * sin(t * (2.4 + 1.4 * surge)) * settle(t)) || 0;
    const bowThrow = THROWS.reduce((sum, b) => sum + 0.22 * ramp(b.wind, b.release, t) * (1 - ramp(b.release + 0.1, b.release + 0.85, t)), 0);
    const lookBack = t > 2.95 && t < 3.95;
    const base = glide(
      shot(tall ? [0.92, 1.58, 0.02] : [1.02, 1.50, -0.70], [-0.10, 1.16, -4.45], tall ? 52 : 48),
      shot(tall ? [0.84, 1.50, -0.60] : [0.94, 1.44, -1.24], [-0.08, 1.12, -4.68], tall ? 49 : 46),
      9.0,
      t,
    );
    const loaves = THROWS.map((b) => thrownLoaf(b, t)).filter((x): x is Thing => x !== null);
    const trail = activeTrail(t);
    const flare = ovenFlare(t);
    return {
      ...DREAMT,
      camera: { ...base, up: [sway, 1, 0] },
      cast: {
        sayed: act("sayed", t, {
          at: THROWER,
          heading: THROWER.heading,
          rest: "act",
          bow: 0.06 + bowThrow,
          hands: { 1: holdRackLeft(), [-1]: throwRightHand(t) },
          watch: lookBack ? [-0.30, 0.72, -2.4] : OVEN_MOUTH,
        }),
      },
      things: [
        ...streaksAt(t, surge),
        rackLoavesOn(THROWER, THROWER.heading),
        ...FALLING_TRUNKS.map((cfg) => fallingTrunk(cfg, t)),
        ...loaves,
        ...(trail ? [trail] : []),
        ...(flare ? [flare] : []),
      ],
    };
  },

  // 2. "And if you stop throwing?" — Elevated aim down past tumbled non-overlapping trunks & frozen Sayed to blazing oven.
  (t, tall) => {
    const sway = (0.030 * sin(t * 3.1) * settle(t)) || 0;
    const base = glide(
      shot(tall ? [0.34, 1.58, 1.35] : [0.38, 1.56, 1.15], [-0.04, 0.50, -5.40], tall ? 50 : 50),
      shot(tall ? [0.28, 1.50, 0.55] : [0.32, 1.50, 0.45], [-0.02, 0.52, -5.70], tall ? 47 : 47),
      8.5,
      t,
    );
    return {
      ...DREAMT,
      camera: { ...base, up: [sway, 1, 0] },
      cast: {
        sayed: act("sayed", t, {
          at: FROZEN,
          heading: FROZEN.heading,
          rest: "act",
          hands: { 1: holdRackLeft() },
          bow: 0.08,
          watch: OVEN_MOUTH,
        }),
      },
      things: [
        ...streaksAt(t, 1),
        rackLoavesOn(FROZEN, FROZEN.heading),
        ...SHOT2_TRUNKS,
        { model: "fireSurge", at: [0, 0.62 + ((0.03 * sin(t * 5.2) * settle(t)) || 0), CAR.ovenZ + 0.71] },
      ],
    };
  },

  // 3. "I looked for the brake, my friend. There isn't one. Whoever built it didn't think anybody would ask."
  (t, tall) => {
    const turnBack = ramp(3.8, 6.4, t);
    const sway = (0.018 * sin(t * 2.5) * settle(t)) || 0;
    const headingNow = mix(AT_BRAKE.heading, -2.84, turnBack);
    const base = glide(
      shot(
        tall ? [1.32, 1.52, 1.65] : [1.22, 1.50, 0.45],
        tall ? [-0.45, 1.32, -2.35] : [-0.72, 1.32, -3.05],
        tall ? 54 : 48,
      ),
      shot(
        tall ? [0.95, 1.48, 0.55] : [0.92, 1.46, -0.35],
        tall ? [-0.22, 1.24, -4.40] : [-0.34, 1.22, -4.45],
        tall ? 51 : 47,
      ),
      6.5,
      Math.max(0, t - 2.0),
    );
    const lookTarget: V3 = between(CAR.brakeAt, OVEN_MOUTH, turnBack);
    return {
      ...DREAMT,
      camera: { ...base, up: [sway, 1, 0] },
      cast: {
        sayed: act("sayed", t, {
          at: AT_BRAKE,
          heading: headingNow,
          rest: "act",
          hands: { 1: holdRackLeft(), [-1]: brakeRightHand(t, turnBack) },
          bow: 0.04 * (1 - turnBack),
          watch: lookTarget,
        }),
      },
      things: [
        ...streaksAt(t, 0.8),
        rackLoavesOn(AT_BRAKE, headingNow),
        { model: "trunk1", at: [0.36, TRUNK_MID + 0.005, -3.85], turn: -0.34, tip: 0, heading: 0, middle: TRUNK_MID },
        { model: "trunk2", at: [-0.28, TRUNK_MID + 0.005, -4.60], turn: 0.48, tip: 0, heading: 0, middle: TRUNK_MID },
      ],
    };
  },
];

export const dream: DreamCutscene = {
  shots: SHOTS,
  room,
  things: {
    trunk0: steamerTrunk,
    trunk1: steamerTrunk,
    trunk2: steamerTrunk,
    loaf0: flatLoaf,
    loaf1: flatLoaf,
    rackLoaves: rackLoafPile,
    loafTrail,
    streakL: () => nightStreaks(-1),
    streakR: () => nightStreaks(1),
    fireSurge,
  },
  models: [
    { name: "train-oven", build: trainOven },
  ],
};
