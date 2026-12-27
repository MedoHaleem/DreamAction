import * as THREE from "three";
import { act, eyesOf, glide, lookAt, mix, ramp, shot, type V3 } from "../ending";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type SkinId, STRIDE, type Vec3 } from "../mesh";
import { createRig, pose } from "../pose";
import { blob, limb, merge } from "../sdf";
import { BONES, type Bone, JOINT } from "../skeleton";
import type { Elsewhere } from "../view";
import { bricks, type DreamCutscene, DREAMT, light, solid, workshop } from "./shared";

/**
 * Hamada's dream ("midnight"):
 * 0. "I dream I'm small. A toy, on somebody's table, and over it there's a clock as big as the moon."
 * 1. "It ticks, and everything I pass wakes up and wants something. I go round and round, and I never reach the door."
 * 2. "Who's making it all move?"
 * 3. "I looked up once. Strings, basha. Up and up and up. And nobody holding them. That's worse, isn't it?"
 *
 * Hamada stands at normal ~0.97 scale on y = 0 (the workbench surface); the table, toys, cotton reels,
 * moon-clock, pendulums, marionette cross, and distant workshop door are built oversized around him inside
 * a bruised-indigo / murky-violet / sea-green nocturnal dream void so he reads unmistakably toy-sized.
 */

const { sin, cos, PI, hypot, max, min } = Math;

// ---------- Palette & fine-brushed geometry helpers ----------

const paint = (color: string, skin: SkinId = Skin.wood, extra: Partial<Look> = {}): Look => ({
  color: hex(color), skin, map: FINE_STROKES, ...extra,
});
const fine = (look: Look): Look => ({ ...look, map: FINE_STROKES });
const tint = (look: Look, k: number): Look => ({ ...look, color: scale(look.color, k) });

const PAL = {
  // Workbench & workshop timber (moody moonlit weathered walnut & warm aged oak matching dream_midnight.webp)
  honey: paint("#7c5536", Skin.wood),
  amberwood: paint("#66442c", Skin.wood),
  umber: paint("#4d3124", Skin.wood),
  darkWood: paint("#332019", Skin.wood),
  rafter: paint("#1d1629", Skin.wood),
  limewood: paint("#b08654", Skin.wood),
  limewoodDark: paint("#76502e", Skin.wood),
  // Toys & carousel (tamed cream luminance so canopy never blows out to flat white glare)
  crimson: paint("#8e2934", Skin.plaster),
  candy: paint("#9a2c40", Skin.plaster),
  leather: paint("#98282c", Skin.plaster),
  leatherLit: paint("#b23c38", Skin.plaster),
  leatherSeam: paint("#3d1216", Skin.plaster),
  cream: paint("#d6c9ab", Skin.plaster),
  canopyCream: paint("#8e7f68", Skin.plaster),
  navy: paint("#232d4c", Skin.plaster),
  navyDark: paint("#171e36", Skin.plaster),
  mint: paint("#457d76", Skin.plaster),
  paperBlue: paint("#5a74a8", Skin.plaster),
  berry: paint("#5e336b", Skin.plaster),
  threadWhite: paint("#d5cebc", Skin.plaster),
  threadTeal: paint("#427b7a", Skin.plaster),
  // Metals & glowing accents
  gilt: paint("#d8b668", Skin.plain),
  brass: paint("#b88d3e", Skin.plain),
  pendBrass: { color: hex("#c99c42"), glow: 0.18, map: FINE_STROKES, skin: Skin.plain } as Look,
  pendGilt: { color: hex("#e4c06c"), glow: 0.26, map: FINE_STROKES, skin: Skin.plain } as Look,
  bronze: paint("#764f2c", Skin.plain),
  steel: paint("#6e6a6c", Skin.plain),
  iron: paint("#33354a", Skin.plain),
  ink: paint("#141224", Skin.plain),
  // Nocturnal void, clock, strings & door slit
  voidIndigo: hex("#0c1128"),
  voidCobalt: hex("#17224a"),
  voidViolet: hex("#3f2568"),
  mistTeal: hex("#457f76"),
  mistGlow: hex("#609e8f"),
  ember: { color: hex("#ff9e42"), glow: 1.15, map: FINE_STROKES } as Look,
  emberHalo: { color: hex("#a85828"), glow: 0.42, map: FINE_STROKES } as Look,
  starMote: { color: hex("#efe8c8"), glow: 0.96, map: FINE_STROKES } as Look,
  starHalo: { color: hex("#7284a8"), glow: 0.34, map: FINE_STROKES } as Look,
  moonCenter: hex("#d2e5d8"),
  moonRim: hex("#8aa69b"),
  clockHand: { color: hex("#171c36"), glow: 0.06, map: FINE_STROKES } as Look,
  string: { color: hex("#f2ead6"), glow: 0.72, map: FINE_STROKES } as Look,
  lamp: { color: hex("#ffd78c"), glow: 1.45, map: FINE_STROKES } as Look,
  doorGlow: { color: hex("#ffcb70"), glow: 1.55, map: FINE_STROKES } as Look,
  eyeWhite: { color: hex("#e4ebf8"), glow: 0.42, map: FINE_STROKES } as Look,
} as const;

interface Ring {
  z: number;
  y: number;
  x?: number;
  w: number;
  h: number;
}

/** Smooth closed (or open-cloth when `arc < PI`) loft along an oval-ring spine in the y-z plane. */
function tube(m: PaintMesh, rings: readonly Ring[], look: Look, n = 12, arc = PI): void {
  const named: Look = { ...fine(look), id: look.id ?? m.freshId() };
  const turns = rings.map((_, i) => {
    const [a, b] = [rings[max(0, i - 1)]!, rings[min(rings.length - 1, i + 1)]!];
    const long = hypot(b.z - a.z, b.y - a.y) || 1;
    return [(b.z - a.z) / long, (b.y - a.y) / long] as const;
  });
  const point = (i: number, k: number): [Vec3, Vec3] => {
    const { x = 0, y, z, w, h } = rings[i]!;
    const [tz, ty] = turns[i]!;
    const a = ((k * 2) / n - 1) * arc;
    const [s, c] = [sin(a), cos(a)];
    const long = hypot(s / max(w, 0.005), c / max(h, 0.005)) || 1;
    const [nx, nu] = [(s / max(w, 0.005)) / long, (c / max(h, 0.005)) / long];
    return [[x + s * w, y + c * h * tz, z - c * h * ty], [nx, nu * tz, -nu * ty]];
  };
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const [[a, na], [b, nb], [c, nc], [d, nd]] = [point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k)];
      m.tri(a, d, c, na, nd, nc, named);
      m.tri(a, c, b, na, nc, nb, named);
    }
  }
  if (arc < PI) return;
  for (const end of [0, rings.length - 1]) {
    const [tz, ty] = turns[end]!;
    const way = end ? 1 : -1;
    const normal: Vec3 = [0, ty * way, tz * way];
    const { x = 0, y, z } = rings[end]!;
    for (let k = 0; k < n; k++) {
      const [p, q] = [point(end, k)[0], point(end, k + 1)[0]];
      if (end) m.tri([x, y, z], q, p, normal, normal, normal, named);
      else m.tri([x, y, z], p, q, normal, normal, normal, named);
    }
  }
}

function orb(m: PaintMesh, x: number, y: number, z: number, r: number, look: Look, n = 8): void {
  m.lathe(x, y, z, [[0, -r], [r * 0.72, -r * 0.68], [r, 0], [r * 0.72, r * 0.68], [0, r]], fine(look), n);
}

/** Smooth seamless closed brass torus lying in the XY plane around `(cx, cy, cz)`, turned by `rotY` about Y. */
function torusRing(
  m: PaintMesh, cx: number, cy: number, cz: number, majorR: number, minorR: number,
  rotY: number, look: Look, majorSegs = 24, minorSegs = 10,
): void {
  const named: Look = { ...fine(look), id: look.id ?? m.freshId() };
  const [cyR, syR] = [cos(rotY), sin(rotY)];
  const pt = (i: number, j: number): [Vec3, Vec3] => {
    const a = (i / majorSegs) * PI * 2;
    const b = (j / minorSegs) * PI * 2;
    const ca = cos(a);
    const sa = sin(a);
    const cb = cos(b);
    const sb = sin(b);
    const r = majorR + minorR * cb;
    const lx = ca * r;
    const ly = sa * r;
    const lz = minorR * sb;
    const lnx = ca * cb;
    const lny = sa * cb;
    const lnz = sb;
    return [
      [cx + lx * cyR + lz * syR, cy + ly, cz - lx * syR + lz * cyR],
      [lnx * cyR + lnz * syR, lny, -lnx * syR + lnz * cyR],
    ];
  };
  for (let i = 0; i < majorSegs; i++) {
    for (let j = 0; j < minorSegs; j++) {
      const [[p00, n00], [p10, n10], [p11, n11], [p01, n01]] = [
        pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1),
      ];
      m.tri(p00, p10, p11, n00, n10, n11, named);
      m.tri(p00, p11, p01, n00, n11, n01, named);
    }
  }
}

/** Smooth continuous swept tube along any 3D polyline (outward-facing, zero segmented corner gaps). */
function smoothStrap(m: PaintMesh, pts: readonly Vec3[], r: number, look: Look, sides = 8): void {
  if (pts.length < 2) return;
  const named: Look = { ...fine(look), id: look.id ?? m.freshId() };
  const frames: { p: Vec3; u: Vec3; v: Vec3 }[] = [];
  let prevU: Vec3 = [0, 1, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[max(0, i - 1)]!;
    const b = pts[min(pts.length - 1, i + 1)]!;
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const tz = b[2] - a[2];
    const tl = hypot(tx, ty, tz) || 1;
    const T: Vec3 = [tx / tl, ty / tl, tz / tl];
    if (i === 0) prevU = Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const d = prevU[0] * T[0] + prevU[1] * T[1] + prevU[2] * T[2];
    let ux = prevU[0] - d * T[0];
    let uy = prevU[1] - d * T[1];
    let uz = prevU[2] - d * T[2];
    const ul = hypot(ux, uy, uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    const u: Vec3 = [ux, uy, uz];
    const v: Vec3 = [T[1] * uz - T[2] * uy, T[2] * ux - T[0] * uz, T[0] * uy - T[1] * ux];
    prevU = u;
    frames.push({ p: pts[i]!, u, v });
  }
  const ringPt = (fi: number, si: number): [Vec3, Vec3] => {
    const { p, u, v } = frames[fi]!;
    const a = (si / sides) * PI * 2;
    const ca = cos(a);
    const sa = sin(a);
    const n: Vec3 = [u[0] * ca + v[0] * sa, u[1] * ca + v[1] * sa, u[2] * ca + v[2] * sa];
    return [[p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n];
  };
  for (let i = 0; i < frames.length - 1; i++) {
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      const [p00, n00] = ringPt(i, s);
      const [p10, n10] = ringPt(i + 1, s);
      const [p11, n11] = ringPt(i + 1, sn);
      const [p01, n01] = ringPt(i, sn);
      m.tri(p00, p11, p10, n00, n11, n10, named);
      m.tri(p00, p01, p11, n00, n01, n11, named);
    }
  }
  orb(m, pts[0]![0], pts[0]![1], pts[0]![2], r, named, 6);
  const last = pts[pts.length - 1]!;
  orb(m, last[0], last[1], last[2], r, named, 6);
}

/** Smooth continuous outward-facing helical coil centered on `(cx, cz)` from `y0` to `y1`. */
function helixCoil(
  m: PaintMesh, cx: number, cz: number, y0: number, y1: number, coilR: number, wireR: number,
  turns: number, look: Look, steps = 96, sides = 8, phase = 0,
): void {
  const named: Look = { ...fine(look), id: look.id ?? m.freshId() };
  const rings: [Vec3, Vec3][][] = [];
  const totalH = y1 - y0;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = phase + u * turns * PI * 2;
    const r = u < 0.04 ? mix(coilR * 0.55, coilR, u / 0.04) : u > 0.96 ? mix(coilR * 0.55, coilR, (1 - u) / 0.04) : coilR;
    const px = cx + cos(a) * r;
    const py = y0 + u * totalH;
    const pz = cz + sin(a) * r;
    const tx = -sin(a) * r * turns * PI * 2;
    const ty = totalH;
    const tz = cos(a) * r * turns * PI * 2;
    const tl = hypot(tx, ty, tz) || 1;
    const T: Vec3 = [tx / tl, ty / tl, tz / tl];
    const rx = cos(a);
    const rz = sin(a);
    const rd = rx * T[0] + rz * T[2];
    let nx = rx - rd * T[0];
    let ny = -rd * T[1];
    let nz = rz - rd * T[2];
    const nl = hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const bx = T[1] * nz - T[2] * ny;
    const by = T[2] * nx - T[0] * nz;
    const bz = T[0] * ny - T[1] * nx;
    const ring: [Vec3, Vec3][] = [];
    for (let s = 0; s < sides; s++) {
      const b = (s / sides) * PI * 2;
      const cb = cos(b);
      const sb = sin(b);
      const vn: Vec3 = [nx * cb + bx * sb, ny * cb + by * sb, nz * cb + bz * sb];
      ring.push([[px + vn[0] * wireR, py + vn[1] * wireR, pz + vn[2] * wireR], vn]);
    }
    rings.push(ring);
  }
  for (let i = 0; i < steps; i++) {
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      const [p00, n00] = rings[i]![s]!;
      const [p10, n10] = rings[i + 1]![s]!;
      const [p11, n11] = rings[i + 1]![sn]!;
      const [p01, n01] = rings[i]![sn]!;
      m.tri(p00, p11, p10, n00, n11, n10, named);
      m.tri(p00, p01, p11, n00, n01, n11, named);
    }
  }
}

/** Copies a built model into `into` with arbitrary transform matrix (keeping `rounds.length === 1` and fresh ids). */
function stampMatrix(into: PaintMesh, model: PaintMesh, mat: THREE.Matrix4): void {
  const ids = new Map<number, number>();
  const named = (id: number): number => {
    if (!ids.has(id)) ids.set(id, into.freshId());
    return ids.get(id)!;
  };
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normMat = new THREE.Matrix3().getNormalMatrix(mat);
  const { data } = model;
  for (let i = 0; i < data.length; i += STRIDE) {
    p.set(data[i]!, data[i + 1]!, data[i + 2]!).applyMatrix4(mat);
    n.set(data[i + 3]!, data[i + 4]!, data[i + 5]!).applyMatrix3(normMat).normalize();
    into.data.push(
      p.x, p.y, p.z, n.x, n.y, n.z,
      data[i + 6]!, data[i + 7]!, data[i + 8]!, named(data[i + 9]!),
      data[i + 10]!, data[i + 11]!, data[i + 12]!, data[i + 13]!,
    );
  }
}

const matAt = (x: number, y: number, z: number, turn = 0, uniformScale = 1): THREE.Matrix4 =>
  new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(uniformScale, uniformScale, uniformScale)).setPosition(x, y, z);

/** Flat circular disc facing `+z` (at local `z`), using fine strokes. */
function faceDisc(m: PaintMesh, cx: number, cy: number, cz: number, r0: number, r1: number, look: Look, segs = 36, dir: 1 | -1 = 1): void {
  const named: Look = { ...fine(look), id: look.id ?? m.freshId() };
  const n: Vec3 = [0, 0, dir];
  for (let i = 0; i < segs; i++) {
    const [a0, a1] = [(i / segs) * PI * 2, ((i + 1) / segs) * PI * 2];
    const [p0, p1]: [Vec3, Vec3] = [[cx + cos(a0) * r1, cy + sin(a0) * r1, cz], [cx + cos(a1) * r1, cy + sin(a1) * r1, cz]];
    if (r0 <= 1e-4) {
      if (dir > 0) m.tri([cx, cy, cz], p0, p1, n, n, n, named);
      else m.tri([cx, cy, cz], p1, p0, n, n, n, named);
    } else {
      const [q0, q1]: [Vec3, Vec3] = [[cx + cos(a0) * r0, cy + sin(a0) * r0, cz], [cx + cos(a1) * r0, cy + sin(a1) * r0, cz]];
      if (dir > 0) m.quad(q0, p0, p1, q1, named, n);
      else m.quad(q1, p1, p0, q0, named, n);
    }
  }
}

// ---------- Hero Prop 1: midnight-jackbox (165 x 320 x 165 cm) ----------

/** Adds the harlequin square wooden box, brass corner brackets, hinges, and open lid into `mesh`. */
function buildJackboxBase(mesh: PaintMesh, lidBackOffsetCm = 0, withCrank = false): void {
  const { box } = workshop(mesh);
  const wood = { ...PAL.umber, id: mesh.freshId() };
  const woodRim = { ...PAL.amberwood, id: mesh.freshId() };
  const woodDark = { ...PAL.darkWood, id: mesh.freshId() };
  const brass = { ...PAL.brass, id: mesh.freshId() };
  const bronze = { ...PAL.bronze, id: mesh.freshId() };
  const cream = { ...PAL.cream, id: mesh.freshId() };
  const crimson = { ...PAL.crimson, id: mesh.freshId() };
  const steel = { color: hex("#726c6a"), map: FINE_STROKES, id: mesh.freshId() };

  // Outer wooden box spans [-81.3, 81.3] so brass corner plates & rivets hit exact [-82.5, 82.5] = 165.0 cm!
  const half = 81.3;
  const h = 160;
  const lipH = 164; // subtle raised wooden inner mouth lip matching side.jpg's 160..164 cm top rim!
  const wall = 7.5;
  box([-half, half], [0, 12], [-half, half], wood);
  box([-half + wall, half - wall], [12, 13.5], [-half + wall, half - wall], PAL.ink);
  box([-half, half], [12, h], [half - wall, half], wood);
  box([-half, half], [12, h], [-half, -half + wall], wood);
  box([-half, -half + wall], [12, h], [-half + wall, half - wall], wood);
  box([half - wall, half], [12, h], [-half + wall, half - wall], wood);
  // Subtle recessed inner bevelled mouth lip (160..164 cm, tucked 2 cm inward so corners remain 165 x 165 cm).
  box([-half + 1.5, half - 1.5], [h, lipH], [half - wall, half - 1.5], woodRim);
  box([-half + 1.5, half - 1.5], [h, lipH], [-half + 1.5, -half + wall], woodRim);
  box([-half + 1.5, -half + wall], [h, lipH], [-half + wall, half - wall], woodRim);
  box([half - wall, half - 1.5], [h, lipH], [-half + wall, half - wall], woodRim);

  // Harlequin crimson-and-cream diamond panels on all 4 vertical faces: 4.5 diamonds across x 3 diamonds high.
  const panelHalf = 74.5;
  const panelBot = 6.5;
  const panelTop = 153.5;
  const panelW = panelHalf * 2;
  const panelH = panelTop - panelBot;
  const dw = panelW / 4.5;
  const dh = panelH / 3;

  for (let face = 0; face < 4; face++) {
    const ang = (face * PI) / 2;
    const [cf, sf] = [cos(ang), sin(ang)];
    const toWorld = (u: number, v: number, out: number): Vec3 => [
      (u * cf + out * sf) / 100,
      v / 100,
      (-u * sf + out * cf) / 100,
    ];
    const nOut: Vec3 = [sf, 0, cf];
    const faceZ = half + 0.15;
    mesh.quad(
      toWorld(-panelHalf, panelBot, faceZ),
      toWorld(panelHalf, panelBot, faceZ),
      toWorld(panelHalf, panelTop, faceZ),
      toWorld(-panelHalf, panelTop, faceZ),
      cream, nOut,
    );
    const dZ = faceZ + 0.25;
    const clipPoly = (poly: readonly [number, number][]): [number, number][] => {
      const clipEdge = (pts: readonly [number, number][], inside: (p: [number, number]) => boolean, cut: (a: [number, number], b: [number, number]) => [number, number]): [number, number][] => {
        const out: [number, number][] = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i]!;
          const b = pts[(i + 1) % pts.length]!;
          const ia = inside(a);
          const ib = inside(b);
          if (ia && ib) out.push(b);
          else if (ia && !ib) out.push(cut(a, b));
          else if (!ia && ib) { out.push(cut(a, b)); out.push(b); }
        }
        return out;
      };
      const lerpP = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      let p = [...poly];
      p = clipEdge(p, ([u]) => u >= -panelHalf, (a, b) => lerpP(a, b, (-panelHalf - a[0]) / (b[0] - a[0])));
      p = clipEdge(p, ([u]) => u <= panelHalf, (a, b) => lerpP(a, b, (panelHalf - a[0]) / (b[0] - a[0])));
      p = clipEdge(p, ([, v]) => v >= panelBot, (a, b) => lerpP(a, b, (panelBot - a[1]) / (b[1] - a[1])));
      p = clipEdge(p, ([, v]) => v <= panelTop, (a, b) => lerpP(a, b, (panelTop - a[1]) / (b[1] - a[1])));
      return p;
    };
    for (let ix = 0; ix <= 5; ix++) {
      for (let iy = 0; iy <= 3; iy++) {
        const cx = -panelHalf + (ix - 0.25) * dw;
        const cy = panelBot + iy * dh;
        const clipped = clipPoly([[cx - dw / 2, cy], [cx, cy - dh / 2], [cx + dw / 2, cy], [cx, cy + dh / 2]]);
        for (let k = 1; k + 1 < clipped.length; k++) {
          mesh.tri(
            toWorld(clipped[0]![0], clipped[0]![1], dZ),
            toWorld(clipped[k]![0], clipped[k]![1], dZ),
            toWorld(clipped[k + 1]![0], clipped[k + 1]![1], dZ),
            nOut, nOut, nOut, crimson,
          );
        }
      }
    }
    // 4 L-shaped brass corner plates on each face, outer edges + rivets reach exactly ±82.5 cm.
    for (const sx of [-1, 1] as const) {
      for (const sy of [0, 1] as const) {
        const yEdge = sy === 0 ? 0 : h;
        const yDir = sy === 0 ? 1 : -1;
        const xEdge = sx * 82.4;
        const xIn = sx * (half - 24);
        const yIn = yEdge + yDir * 24;
        const xKnee = sx * (half - 9.5);
        const yKnee = yEdge + yDir * 9.5;
        const plateH = (u0: number, u1: number, v0: number, v1: number): void => {
          const [ua, ub] = u0 < u1 ? [u0, u1] : [u1, u0];
          const [va, vb] = v0 < v1 ? [v0, v1] : [v1, v0];
          const z0 = half - 0.5;
          const z1 = 82.2;
          const c0 = toWorld(ua, va, z1);
          const c1 = toWorld(ub, va, z1);
          const c2 = toWorld(ub, vb, z1);
          const c3 = toWorld(ua, vb, z1);
          mesh.quad(c0, c1, c2, c3, brass, nOut);
          const b0 = toWorld(ua, va, z0);
          const b1 = toWorld(ub, va, z0);
          const b2 = toWorld(ub, vb, z0);
          const b3 = toWorld(ua, vb, z0);
          mesh.quad(b0, b1, c1, c0, bronze);
          mesh.quad(b1, b2, c2, c1, bronze);
          mesh.quad(b2, b3, c3, c2, bronze);
          mesh.quad(b3, b0, c0, c3, bronze);
        };
        plateH(xEdge, xIn, yEdge, yKnee);
        plateH(xEdge, xKnee, yEdge, yIn);
        for (const [ru, rv] of [
          [sx * (half - 4.5), yEdge + yDir * 4.5],
          [sx * (half - 18.5), yEdge + yDir * 4.5],
          [sx * (half - 4.5), yEdge + yDir * 18.5],
        ] as const) {
          const [rx, ry, rz] = toWorld(ru, rv, 81.8);
          orb(mesh, rx, ry, rz, 0.007, bronze, 6);
        }
      }
    }
  }

  // Open hinged lid standing vertically at rear edge (up: 160..287 cm, width: -76..76 cm).
  // In Full mode (`lidBackOffsetCm = 15.5`), total side depth reaches 180.2 cm matching `side.jpg` (180.3 cm) within 0.1 cm!
  const lidBack = -82.5 - lidBackOffsetCm;
  const lidFront = lidBack + (lidBackOffsetCm > 0 ? 25.5 : 20);
  const lidBot = 160;
  const lidTop = 287;
  box([-76, 76], [lidBot, lidTop], [lidBack, lidBack + 5.5], woodDark);
  box([-76, 76], [lidBot, lidBot + 6.5], [lidBack + 5.5, lidFront], woodRim);
  box([-76, 76], [lidTop - 6.5, lidTop], [lidBack + 5.5, lidFront], woodRim);
  box([-76, -69.5], [lidBot + 6.5, lidTop - 6.5], [lidBack + 5.5, lidFront], woodRim);
  box([69.5, 76], [lidBot + 6.5, lidTop - 6.5], [lidBack + 5.5, lidFront], woodRim);
  for (const sx of [-42, 0, 42]) {
    box([sx - 0.6, sx + 0.6], [lidBot + 6.5, lidTop - 6.5], [lidBack + 5.4, lidBack + 6.0], wood);
  }
  for (const sx of [-1, 1] as const) {
    box(sx > 0 ? [65, 76.6] : [-76.6, -65], [lidTop - 9, lidTop + 0.4], [lidBack, lidFront + 0.4], brass);
  }
  for (const hx of [-44, 44]) {
    box([hx - 7.5, hx + 7.5], [156, 164], [lidBack + 3, -half + 6], brass);
    mesh.bar([(hx - 8) / 100, 1.60, (lidBack + 8) / 100], [(hx + 8) / 100, 1.60, (lidBack + 8) / 100], 0.022, bronze, 8);
  }

  if (withCrank) {
    const plateX = half;
    box([plateX - 0.5, plateX + 2.6], [73, 91], [-7.5, 7.5], brass);
    mesh.bar([plateX / 100, 0.82, 0], [1.01, 0.82, 0], 0.028, steel, 8);
    orb(mesh, 1.01, 0.82, 0, 0.032, steel, 8);
    mesh.bar([1.01, 0.82, 0], [1.01, 0.48, 0], 0.027, steel, 8);
    orb(mesh, 1.01, 0.48, 0, 0.032, steel, 8);
    mesh.bar([1.01, 0.48, 0], [1.13, 0.48, 0], 0.024, steel, 8);
    const grip = new PaintMesh();
    grip.lathe(0, 0, 0, [
      [0, 0], [0.030, 0.01], [0.044, 0.06], [0.056, 0.14], [0.058, 0.21], [0.042, 0.255], [0.018, 0.268], [0, 0.27],
    ], woodRim, 14);
    stampMatrix(mesh, grip, new THREE.Matrix4().makeRotationZ(-PI / 2).setPosition(1.115, 0.48, 0));
  }
}

/** Adds the coiled steel spring and sculpted stitched crimson leather boxing glove (`up: 215..320 cm`). */
function buildJackboxSpringAndGlove(mesh: PaintMesh, baseY = 12): void {
  const { clay } = workshop(mesh);
  const steel = { color: hex("#726c6a"), map: FINE_STROKES, id: mesh.freshId() };
  const leather = { ...PAL.leather, id: mesh.freshId() };
  const leatherLit = { ...PAL.leatherLit, id: mesh.freshId() };
  const seam = { ...PAL.leatherSeam, id: mesh.freshId() };
  const lace = { ...PAL.cream, id: mesh.freshId() };

  if (baseY < 145) {
    mesh.lathe(0, baseY / 100, 0, [[0, 0], [0.24, 0], [0.22, 0.12], [0.16, 0.18], [0.12, 1.38], [0.19, 1.44], [0, 1.44]], PAL.iron, 12);
  }
  helixCoil(mesh, -0.02, 0.01, 1.50, 2.20, 0.185, 0.026, 6.5, steel, 96, 8, 0.4 + PI);
  mesh.lathe(-0.02, 2.15, 0.01, [[0, 0], [0.21, 0], [0.21, 0.08], [0, 0.08]], PAL.iron, 12);

  // Stitched leather wrist cuff (`up: 215..244 cm`) with collar piping, side strap patch, and inner wrist laces!
  mesh.lathe(-0.01, 2.15, -0.02, [
    [0, 0], [0.225, 0.01], [0.255, 0.04], [0.26, 0.14], [0.255, 0.25], [0.24, 0.29], [0, 0.29],
  ], leatherLit, 20);
  mesh.lathe(-0.01, 2.38, -0.02, [
    [0.24, 0], [0.268, 0.016], [0.268, 0.044], [0.24, 0.054],
  ], leather, 20);
  mesh.lathe(-0.01, 2.16, -0.02, [
    [0.245, 0], [0.264, 0.014], [0.264, 0.032], [0.245, 0.042],
  ], leather, 20);
  // Crisp wrist wrap patch & cream cross-laces visible on BOTH the inner palm wrist (`-z`) and front-side cuff (`+z/-x`).
  mesh.box(-0.01, 2.19, -0.275, 0.14, 0.19, 0.025, seam, "");
  for (let i = 0; i < 3; i++) {
    const ly = 2.21 + i * 0.05;
    mesh.bar([-0.06, ly, -0.285], [0.04, ly + 0.032, -0.285], 0.008, lace, 5);
    mesh.bar([0.04, ly, -0.285], [-0.06, ly + 0.032, -0.285], 0.008, lace, 5);
  }
  // Front-left stitched cuff strap tab & subtle cross-lacing (`side.jpg` / `three-quarter` readable detail!).
  mesh.box(-0.145, 2.21, 0.205, 0.13, 0.16, 0.024, seam, "");
  for (let i = 0; i < 3; i++) {
    const ly = 2.225 + i * 0.045;
    mesh.bar([-0.19, ly, 0.218], [-0.10, ly + 0.028, 0.218], 0.007, lace, 5);
    mesh.bar([-0.10, ly, 0.218], [-0.19, ly + 0.028, 0.218], 0.007, lace, 5);
  }

  // Sculpted padded leather fist & hooked knuckles + tucked side thumb via smooth SDF clay (exact top = 320.0 cm!).
  // Tuned to eliminate the side.jpg lower-knuckle bulge (263-279) while filling the front wrist (241-251).
  const fistShape = merge(0.042,
    // Broad padded upper fist crown peaking right at y = 3.200 m (320.0 cm exact!).
    blob([0.11, 2.922, -0.075], [0.215, 0.246, 0.245]),
    blob([-0.06, 2.925, -0.06], [0.23, 0.242, 0.24]),
    // Full lower palm & wrist transition (fills front wrist 241-251 cm cleanly without bulging outward at 268 cm).
    blob([0.01, 2.53, 0.025], [0.26, 0.185, 0.28]),
    blob([0.03, 2.74, -0.105], [0.255, 0.235, 0.215]),
    // High curled knuckle hook peaking forward at up = 2.95..3.12, leaving clean concave undercut below!
    blob([0.04, 2.985, 0.19], [0.235, 0.135, 0.17]),
    limb([-0.10, 2.96, 0.245], [0.16, 2.96, 0.225], 0.088, 0.085),
    // Tucked thumb curving neatly along the left side (-x out to -42 cm, up = 246..292 cm).
    limb([-0.22, 2.50, 0.09], [-0.305, 2.77, 0.13], 0.108, 0.092),
    blob([-0.285, 2.81, 0.12], [0.125, 0.115, 0.115]),
  );
  clay(fistShape, [-48, 232, -42], [40, 325, 44], 2.4, leather);

  // Sculpted stitched leather piping welt along the thumb-to-palm crook (anchored into wrist collar!) and knuckle crease.
  smoothStrap(mesh, [
    [-0.17, 2.41, 0.18], [-0.195, 2.53, 0.215], [-0.205, 2.66, 0.22], [-0.195, 2.78, 0.21], [-0.235, 2.865, 0.145], [-0.26, 2.885, 0.045],
  ], 0.013, seam, 6);
  smoothStrap(mesh, [
    [-0.18, 2.41, 0.04], [-0.24, 2.58, 0.02], [-0.255, 2.74, 0.01], [-0.25, 2.86, 0.04],
  ], 0.011, seam, 6);
  smoothStrap(mesh, [
    [-0.135, 2.85, 0.26], [0.02, 2.86, 0.292], [0.165, 2.85, 0.242], [0.235, 2.78, 0.148],
  ], 0.012, seam, 6);
}

/**
 * Giant open jack-in-the-box standing upright at `midnight-jackbox/parts.json` size (`165 x 320 x 165 cm`).
 * Registered in `dream.models` for automatic bounds validation.
 */
export function midnightJackbox(): PaintMesh {
  const mesh = new PaintMesh();
  buildJackboxBase(mesh, 0, false);
  buildJackboxSpringAndGlove(mesh, 12);
  return mesh;
}

/** Full jack-in-the-box with right-side crank and rear lid overhang (`221 x 320 x 180 cm`, matching `front.jpg` & `side.jpg`). */
export function midnightJackboxFull(): PaintMesh {
  const mesh = new PaintMesh();
  buildJackboxBase(mesh, 15.5, true);
  buildJackboxSpringAndGlove(mesh, 12);
  return mesh;
}

/** Animated upper spring + boxing glove only, pivoted at the box mouth (`y = 0`) for waking motion in Shot 1. */
function jackboxSpringTop(): PaintMesh {
  const raw = new PaintMesh();
  buildJackboxSpringAndGlove(raw, 148);
  const shifted = new PaintMesh();
  stampMatrix(shifted, raw, new THREE.Matrix4().makeTranslation(0, -1.52, 0));
  return shifted;
}

// ---------- Hero Prop 2: midnight-horse (77 x 274 x 237 cm) ----------

/**
 * Carved midnight-navy wooden carousel horse on a barley-twist brass pole, matching
 * `docs/campaign/reference/views/midnight-horse/parts.json` (`77 x 274 x 237 cm`).
 */
export function midnightHorse(poleTopCm = 274, coat: Look = PAL.navy, trim: Look = PAL.gilt): PaintMesh {
  const m = new PaintMesh();
  const dark = tint(coat, 0.65);
  const PX = 2.74 / 1024;
  const ring = (px: number, py: number, w: number, h: number, x = 0): Ring => ({
    z: (512 - px) * PX, y: (1024 - py) * PX, w: w * PX, h: h * PX, x: x * PX,
  });
  const s = (px: number, py: number, x: number): Vec3 => [x * PX, (1024 - py) * PX, (512 - px) * PX];

  // Sculpted torso barrel, arched neck, and head.
  tube(m, [
    ring(826, 540, 26, 42), ring(806, 530, 78, 84), ring(754, 518, 112, 100),
    ring(656, 530, 122, 106), ring(536, 540, 126, 116), ring(438, 538, 124, 120),
    ring(348, 524, 114, 110), ring(288, 514, 90, 88), ring(258, 524, 42, 44),
  ], coat, 16);
  tube(m, [
    ring(342, 496, 80, 90), ring(326, 418, 64, 74), ring(312, 338, 52, 60),
    ring(296, 266, 45, 52), ring(276, 218, 42, 46),
  ], coat, 14);
  tube(m, [
    ring(292, 206, 36, 36), ring(258, 222, 52, 56), ring(220, 258, 52, 50),
    ring(176, 308, 38, 40), ring(140, 342, 34, 36), ring(114, 352, 22, 22),
  ], coat, 14);

  // Pointed ears, subtly recessed pale almond eyes in dark eye sockets, seamless gilded bridle & rosettes.
  for (const side of [-1, 1] as const) {
    m.lathe(...s(248, 182, side * 42), [[17 * PX, 0], [20 * PX, 24 * PX], [0, 68 * PX]], fine(coat), 7);
    orb(m, ...s(215, 244, side * 41.5), 11 * PX, dark, 8);
    orb(m, ...s(213, 244, side * 43.2), 8.5 * PX, PAL.eyeWhite, 8);
    smoothStrap(m, [s(272, 174, side * 44), s(272, 230, side * 53), s(174, 340, side * 39)], 6.5 * PX, trim, 7);
    smoothStrap(m, [s(272, 230, side * 53), s(274, 326, side * 50)], 6 * PX, trim, 7);
    smoothStrap(m, [s(174, 340, side * 39), s(152, 316, side * 37)], 5.5 * PX, trim, 7);
    orb(m, ...s(272, 230, side * 54), 14 * PX, trim, 8);
  }
  smoothStrap(m, [s(174, 340, -39), s(152, 316, 0), s(174, 340, 39)], 6 * PX, trim, 7);

  // Mid-gallop legs with dark carved hooves and gilt coronet bands.
  const leg = (x: number, rows: readonly (readonly [number, number, number])[]): void => {
    tube(m, rows.map(([px, py, r]) => ring(px, py, r * 0.92, r, x)), coat, 10);
    const [a, b] = [rows[rows.length - 2]!, rows[rows.length - 1]!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = hypot(dx, dy) || 1;
    tube(m, [
      ring(b[0], b[1], 24, 24, x),
      ring(b[0] + (dx / long) * 20, b[1] + (dy / long) * 20, 29, 27, x),
      ring(b[0] + (dx / long) * 38, b[1] + (dy / long) * 38, 32, 30, x),
    ], dark, 10);
    tube(m, [
      ring(b[0] + (dx / long) * 35, b[1] + (dy / long) * 35, 34, 32, x),
      ring(b[0] + (dx / long) * 42, b[1] + (dy / long) * 42, 34, 32, x),
    ], trim, 10);
  };
  leg(-62, [[328, 580, 53], [268, 616, 37], [194, 622, 32], [174, 682, 22], [160, 742, 20], [166, 774, 21]]);
  leg(60, [[364, 592, 54], [312, 658, 38], [244, 704, 32], [268, 774, 22], [298, 842, 20], [322, 888, 21]]);
  leg(64, [[686, 586, 74], [696, 658, 54], [746, 734, 32], [696, 800, 22], [652, 844, 20], [642, 864, 21]]);
  leg(-64, [[748, 578, 80], [786, 658, 52], [828, 722, 32], [792, 814, 22], [774, 876, 20], [778, 902, 21]]);

  // Flowing gilded mane & streaming tail.
  const locks: readonly (readonly [number, number])[][] = [
    [[260, 166], [224, 174], [194, 204], [182, 238]],
    [[272, 164], [326, 188], [358, 248], [356, 328], [374, 400]],
    [[298, 168], [368, 212], [400, 288], [404, 368], [436, 458]],
    [[328, 188], [402, 244], [434, 328], [454, 408], [448, 450]],
  ];
  locks.forEach((lock, i) => {
    const xOff = i === 0 ? 0 : -(30 + i * 7);
    tube(m, lock.map(([px, py], k) => ring(px, py, 20, k === 0 || k === lock.length - 1 ? 10 : 24, xOff)), tint(trim, 0.88 + i * 0.07), 8);
  });
  for (const [i, off] of [-15, 2, 17].entries()) {
    tube(m, [
      ring(804, 468, 13, 13, off * 0.4),
      ring(856, 446 + i * 6, 21, 23, off),
      ring(908, 484 + i * 10, 23, 27, off),
      ring(906 - i * 10, 580, 21, 26, off),
      ring(928 - i * 8, 662, 17, 21, off),
      ring(986 - i * 16, 710 - i * 10, 6, 7, off),
    ], tint(trim, 0.84 + i * 0.1), 8);
  }

  // Ornate saddle cloth (77.0 cm wide exact!), saddle seat, piping, and clean breastcollar/crupper harness with chest boss.
  tube(m, [
    ring(684, 532, 132, 116), ring(670, 532, 143, 120),
    ring(450, 540, 143, 130), ring(438, 540, 132, 126),
  ], PAL.navyDark, 16, 1.9);
  for (const px of [686, 434]) {
    tube(m, [
      ring(px + 7, px > 500 ? 532 : 540, 144, px > 500 ? 122 : 132),
      ring(px - 7, px > 500 ? 532 : 540, 144, px > 500 ? 122 : 132),
    ], trim, 16, 1.9);
  }
  tube(m, [ring(570, 540, 132, 122), ring(546, 540, 132, 122)], PAL.brass, 16);
  tube(m, [
    ring(702, 348, 44, 15), ring(680, 382, 64, 22), ring(646, 422, 80, 27),
    ring(568, 438, 96, 30), ring(498, 416, 80, 28), ring(472, 382, 54, 22), ring(460, 354, 28, 12),
  ], dark, 12);
  for (const side of [-1, 1] as const) {
    smoothStrap(m, [
      s(704, 344, side * 34), s(680, 378, side * 62), s(646, 418, side * 80),
      s(568, 436, side * 96), s(498, 414, side * 80), s(472, 378, side * 54), s(460, 350, side * 24),
    ], 10 * PX, trim, 7);
    // Smoothly contoured chest breastcollar meeting cleanly at the front chest rosette (outer shoulders clear of coat!).
    smoothStrap(m, [
      s(438, 448, side * 116), s(368, 488, side * 126), s(300, 526, side * 96), s(262, 542, side * 34), s(256, 544, 0),
    ], 10 * PX, trim, 7);
    smoothStrap(m, [
      s(446, 560, side * 132), s(362, 568, side * 126), s(292, 558, side * 84), s(258, 546, 0),
    ], 9.5 * PX, trim, 7);
    smoothStrap(m, [
      s(684, 536, side * 122), s(748, 544, side * 114), s(798, 542, side * 84), s(826, 536, side * 26), s(830, 534, 0),
    ], 10.5 * PX, trim, 7);
    smoothStrap(m, [
      s(740, 434, side * 72), s(744, 488, side * 112), s(748, 544, side * 114),
    ], 8.5 * PX, trim, 7);
  }
  // Sculpted gilded chest harness rosette neatly unifying the front Y-junction & martingale!
  orb(m, ...s(255, 545, 0), 21 * PX, PAL.brass, 10);
  orb(m, ...s(250, 545, 0), 14 * PX, trim, 10);
  smoothStrap(m, [s(258, 552, 0), s(280, 610, 0), s(340, 640, 0)], 10 * PX, trim, 7);

  // Bold double-strand barley-twist brass carousel pole running cleanly from y = 0 up to poleTopCm.
  const poleH = poleTopCm / 100;
  const poleR = 0.028;
  m.lathe(0, 0, 0, [[0, 0], [poleR, 0], [poleR, poleH], [0, poleH]], PAL.bronze, 10);
  const poleTurns = Math.round(poleH * 7);
  helixCoil(m, 0, 0, 0.015, poleH - 0.015, 0.022, 0.016, poleTurns, PAL.brass, 96, 6, 0);
  helixCoil(m, 0, 0, 0.015, poleH - 0.015, 0.022, 0.016, poleTurns, PAL.gilt, 96, 6, PI);
  return m;
}

// ---------- Hero Prop 3: marionette-cross (92.5 x 45.0 x 92.5 cm) ----------

/**
 * Symmetric carved dark walnut marionette control cross with bevelled octagonal crossbars, central hub with brass
 * corner pins, turned baluster top peg + brass hanging ring, and 4 brass screw-eye rings underneath the 4 bar ends.
 * Matches `docs/campaign/reference/views/marionette-cross/parts.json` (`92.5 x 45.0 x 92.5 cm`).
 */
export function marionetteCross(topRingRotY = PI / 4, topRingGlow = 0): PaintMesh {
  const m = new PaintMesh();
  const { box } = workshop(m);
  const wood = { ...PAL.darkWood, id: m.freshId() };
  const woodBevel = { ...PAL.umber, id: m.freshId() };
  const brass = { ...PAL.brass, id: m.freshId() };
  const gilt = { color: hex("#cca555"), map: FINE_STROKES, id: m.freshId() };
  const topRingLook: Look = topRingGlow > 0
    ? { color: hex("#f0d484"), glow: topRingGlow, map: FINE_STROKES, id: m.freshId() }
    : gilt;

  const barAlong = (axis: "x" | "z"): void => {
    const piece = new PaintMesh();
    const cy = 0.166;
    const halfH = 0.042;
    const ch = 0.011;
    const profile: readonly [number, number][] = [
      [-halfH + ch, -halfH], [halfH - ch, -halfH],
      [halfH, -halfH + ch], [halfH, halfH - ch],
      [halfH - ch, halfH], [-halfH + ch, halfH],
      [-halfH, halfH - ch], [-halfH, -halfH + ch],
    ];
    const xStations: readonly [number, number][] = [
      [-0.4625, 0.64], [-0.445, 1.0], [0.445, 1.0], [0.4625, 0.64],
    ];
    const pt = (si: number, pi: number): Vec3 => {
      const [x, sc] = xStations[si]!;
      const [pz, py] = profile[pi]!;
      return [x, cy + py * sc, pz * sc];
    };
    for (let si = 0; si < xStations.length - 1; si++) {
      const look = si === 1 ? wood : woodBevel;
      for (let pi = 0; pi < profile.length; pi++) {
        const pn = (pi + 1) % profile.length;
        piece.quad(pt(si, pi), pt(si + 1, pi), pt(si + 1, pn), pt(si, pn), look);
      }
    }
    for (const [si, nx] of [[0, -1], [3, 1]] as const) {
      const center: Vec3 = [xStations[si]![0], cy, 0];
      const n: Vec3 = [nx, 0, 0];
      for (let pi = 0; pi < profile.length; pi++) {
        const pn = (pi + 1) % profile.length;
        if (nx > 0) piece.tri(center, pt(si, pn), pt(si, pi), n, n, n, woodBevel);
        else piece.tri(center, pt(si, pi), pt(si, pn), n, n, n, woodBevel);
      }
    }
    if (axis === "x") stampMatrix(m, piece, new THREE.Matrix4());
    else stampMatrix(m, piece, new THREE.Matrix4().makeRotationY(PI / 2));
  };
  barAlong("x");
  barAlong("z");

  // Central dark walnut hub with bevelled raised medallions & 8 brass corner pins.
  box([-6.2, 6.2], [11.3, 22.7], [-5.4, 5.4], wood);
  box([-5.4, 5.4], [11.3, 22.7], [-6.2, 6.2], wood);
  box([-5.4, 5.4], [10.5, 23.5], [-5.4, 5.4], woodBevel);
  for (let i = 0; i < 4; i++) {
    const boss = new PaintMesh();
    const wb = workshop(boss);
    wb.box([-3.6, 3.6], [13.0, 20.2], [5.4, 6.5], woodBevel);
    wb.box([-2.2, 2.2], [14.4, 18.8], [6.2, 6.8], wood);
    stampMatrix(m, boss, new THREE.Matrix4().makeRotationY((i * PI) / 2));
  }
  for (const sx of [-1, 1] as const) {
    for (const sy of [11.9, 21.3] as const) {
      for (const sz of [-1, 1] as const) {
        orb(m, (sx * 5.8) / 100, sy / 100, (sz * 5.8) / 100, 0.011, brass, 8);
      }
    }
  }

  // Turned walnut baluster top peg + brass ferrule + single seamless brass top hanging ring (`up: 38.6..45.0 cm`).
  m.lathe(0, 0.235, 0, [
    [0, 0], [0.036, 0], [0.035, 0.012], [0.025, 0.025], [0.033, 0.052],
    [0.033, 0.078], [0.024, 0.112], [0.033, 0.135], [0.033, 0.146], [0.020, 0.155], [0, 0.155],
  ], wood, 20);
  m.lathe(0, 0.382, 0, [[0, 0], [0.014, 0], [0.014, 0.018], [0, 0.018]], brass, 12);
  torusRing(m, 0, 0.418, 0, 0.025, 0.007, topRingRotY, topRingLook, 28, 10);

  // 4 threaded brass screw-eye rings at (±39.1, 0) and (0, ±39.1), reaching exact y = 0.000!
  const eyeAt: readonly [number, number, number][] = [
    [-0.391, 0, PI / 4],
    [0.391, 0, -PI / 4],
    [0, -0.391, PI / 4],
    [0, 0.391, -PI / 4],
  ];
  for (const [ex, ez, rotY] of eyeAt) {
    m.lathe(ex, 0.060, ez, [[0, 0], [0.009, 0], [0.009, 0.068], [0, 0.068]], brass, 12);
    for (let r = 0; r < 5; r++) {
      m.lathe(ex, 0.088 + r * 0.0075, ez, [[0.009, 0], [0.012, 0.0025], [0.009, 0.005]], gilt, 12);
    }
    torusRing(m, ex, 0.0335, ez, 0.025, 0.0085, rotY, gilt, 28, 10);
  }
  return m;
}

const CROSS_SCALE = 1.48;
/**
 * Scene-scale floating marionette cross (1.37 m span) whose SINGLE hollow brass top hanging ring (`○`) is oriented
 * face-on to Shot 3b so dark starry night air shines cleanly through the empty ring — "And nobody holding them"!
 */
function sceneMarionetteCross(): PaintMesh {
  const m = new PaintMesh();
  // `crossTurn = 1.05 + PI/4 = 1.835`, Shot 3b camera azimuth = `+0.197` -> local `-1.64` opens the single brass ring (`○`) face-on!
  stampMatrix(m, marionetteCross(-1.64, 0.48), matAt(0, 0, 0, 0, CROSS_SCALE));
  return m;
}

// ---------- Standalone Cotton Reel (180 cm) & Blank Wall Clock (90 cm) ----------

/** Standalone giant wooden cotton reel (`180 cm` high, finely wound thread coils, grounded at `y = 0`). */
export function cottonReel(threadLook: Look = PAL.threadWhite): PaintMesh {
  return buildCottonReel(1.80, 0.68, threadLook);
}

/** Giant wooden cotton reel helper with fine closely-wound thread bands (no bellows grooves!). */
function buildCottonReel(heightM: number, radiusM: number, threadLook: Look): PaintMesh {
  const m = new PaintMesh();
  const wood = { ...PAL.limewood, id: m.freshId() };
  const woodDark = { ...PAL.limewoodDark, id: m.freshId() };
  const flangeH = heightM * 0.105;
  const coreR = radiusM * 0.77;
  // Turned bottom & top wooden flanges with crisp bevelled shoulders.
  m.lathe(0, 0, 0, [
    [0, 0], [radiusM * 0.93, 0], [radiusM, flangeH * 0.24], [radiusM, flangeH * 0.72],
    [radiusM * 0.86, flangeH], [coreR, flangeH * 1.04], [0, flangeH * 1.04],
  ], wood, 24);
  m.lathe(0, heightM - flangeH, 0, [
    [0, 0], [coreR, 0], [radiusM * 0.86, flangeH * 0.08], [radiusM, flangeH * 0.28],
    [radiusM, flangeH * 0.76], [radiusM * 0.93, flangeH], [0, flangeH],
  ], wood, 24);
  // Subtle turned wood bevel ring & clean recessed spindle bore hole (offset cleanly above flange top — zero coplanar z-fighting!).
  m.lathe(0, heightM - 0.001, 0, [[radiusM * 0.25, 0], [radiusM * 0.25, 0.003], [radiusM * 0.13, 0.003], [radiusM * 0.13, 0]], woodDark, 16);
  m.lathe(0, heightM + 0.001, 0, [[radiusM * 0.13, 0], [0, 0.0015]], PAL.ink, 14);

  // 24 fine, closely-wound thread bands with subtle organic barrel swell (authentic wound cotton spool!).
  const coils = 24;
  const bodyH = heightM - flangeH * 2;
  const bandH = bodyH / coils;
  for (let i = 0; i < coils; i++) {
    const y0 = flangeH + i * bandH;
    const t = (i + 0.5) / coils;
    const belly = 1 + 0.032 * sin(t * PI);
    const rLow = coreR * belly;
    const rPeak = rLow + radiusM * 0.022;
    const shade = 0.91 + 0.06 * sin(i * 1.9) + (i % 2) * 0.035;
    m.lathe(0, y0, 0, [
      [rLow, 0], [rPeak, bandH * 0.35], [rPeak, bandH * 0.65], [rLow, bandH],
    ], tint(threadLook, shade), 22);
  }
  return m;
}

/**
 * Clean closed extruded gothic lancet clock hand pivoted at `(0, 0, 0)`, pointing straight up (`+y`) when `tip = 0`.
 * Zero jagged step artifacts — continuous front/back faces and perimeter side walls.
 */
function clockHand(lengthM: number, widthM: number, thickM = 0.048): PaintMesh {
  const m = new PaintMesh();
  const handLook = { ...PAL.clockHand, id: m.freshId() };
  const brass = { ...PAL.brass, id: m.freshId() };
  const tail = lengthM * 0.17;
  const d = thickM;

  // Clean symmetric 2D gothic spade-needle polygon (counter-clockwise in XY plane!).
  const poly: readonly [number, number][] = [
    [-widthM * 0.42, -tail],
    [widthM * 0.42, -tail],
    [widthM * 0.72, 0],
    [widthM * 0.44, lengthM * 0.72],
    [widthM * 0.96, lengthM * 0.83],
    [0, lengthM],
    [-widthM * 0.96, lengthM * 0.83],
    [-widthM * 0.44, lengthM * 0.72],
    [-widthM * 0.72, 0],
  ];
  // Extrude perimeter side walls cleanly around the entire contour.
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i]!;
    const [x1, y1] = poly[(i + 1) % poly.length]!;
    m.quad([x0, y0, -d], [x1, y1, -d], [x1, y1, d], [x0, y0, d], handLook);
  }
  // Convex-strip triangulated front (+d) and back (-d) faces (zero self-overlap!).
  const strips: readonly [Vec3, Vec3, Vec3, Vec3][] = [
    [[-widthM * 0.42, -tail, d], [widthM * 0.42, -tail, d], [widthM * 0.72, 0, d], [-widthM * 0.72, 0, d]],
    [[-widthM * 0.72, 0, d], [widthM * 0.72, 0, d], [widthM * 0.44, lengthM * 0.72, d], [-widthM * 0.44, lengthM * 0.72, d]],
    [[-widthM * 0.44, lengthM * 0.72, d], [widthM * 0.44, lengthM * 0.72, d], [widthM * 0.96, lengthM * 0.83, d], [-widthM * 0.96, lengthM * 0.83, d]],
  ];
  for (const [a, b, c, e] of strips) {
    m.quad(a, b, c, e, handLook, [0, 0, 1]);
    m.quad([e[0], e[1], -d], [c[0], c[1], -d], [b[0], b[1], -d], [a[0], a[1], -d], handLook, [0, 0, -1]);
  }
  m.tri([-widthM * 0.96, lengthM * 0.83, d], [widthM * 0.96, lengthM * 0.83, d], [0, lengthM, d], [0, 0, 1], [0, 0, 1], [0, 0, 1], handLook);
  m.tri([widthM * 0.96, lengthM * 0.83, -d], [-widthM * 0.96, lengthM * 0.83, -d], [0, lengthM, -d], [0, 0, -1], [0, 0, -1], [0, 0, -1], handLook);

  // Turned brass center hub boss cap.
  const hub = new PaintMesh();
  hub.lathe(0, 0, 0, [
    [0, -d * 1.1], [widthM * 1.15, -d * 1.1], [widthM * 1.25, 0], [widthM * 1.15, d * 1.3], [widthM * 0.65, d * 1.8], [0, d * 1.9],
  ], brass, 14);
  stampMatrix(m, hub, new THREE.Matrix4().makeRotationX(PI / 2));
  return m;
}

/** Smooth radial moon-pale impasto dial (18 seamless concentric gradient rings sharing one paint id — zero steps!). */
function paintMoonDial(m: PaintMesh, cx: number, cy: number, cz: number, r: number, segs: number): void {
  const dialId = m.freshId();
  const rings = 18;
  for (let i = 0; i < rings; i++) {
    const u0 = i / rings;
    const u1 = (i + 1) / rings;
    const uMid = (u0 + u1) * 0.5;
    const falloff = uMid * uMid;
    const look: Look = {
      color: blend(PAL.moonCenter, PAL.moonRim, falloff * 0.92),
      glow: mix(1.02, 0.72, falloff),
      skin: Skin.plaster,
      map: FINE_STROKES,
      id: dialId,
    };
    faceDisc(m, cx, cy, cz, r * u0, r * u1, look, segs);
  }
}

/** Standalone blank-faced wall clock (`90 cm` tall, grounded at `y = 0`, matching the dream's blank moon-clock motif). */
export function wallClock(): PaintMesh {
  const m = new PaintMesh();
  const r = 0.388;
  const bezel = 0.040;
  const outerR = r + bezel * 1.12;
  const cy = outerR;
  const rim = new PaintMesh();
  rim.lathe(0, 0, 0, [
    [0, -0.05], [r + bezel, -0.05], [outerR, -0.02], [outerR, 0.02],
    [r + bezel * 0.45, 0.045], [r - 0.01, 0.038], [r - 0.01, 0.0], [0, 0.0],
  ], PAL.darkWood, 36);
  rim.lathe(0, 0.004, 0, [
    [r + bezel * 0.85, 0.02], [r + bezel * 0.48, 0.048], [r - 0.004, 0.042], [r - 0.01, 0.025],
  ], PAL.brass, 36);
  stampMatrix(m, rim, new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, cy, 0));
  paintMoonDial(m, 0, cy, 0.012, r * 0.99, 36);
  m.lathe(0, cy + outerR - 0.01, 0, [[0.032, 0], [0.036, 0.012], [0.016, 0.026], [0, 0.028]], PAL.brass, 12);
  torusRing(m, 0, 0.880, 0, 0.014, 0.006, 0, PAL.gilt, 24, 8);
  stampMatrix(m, clockHand(0.22, 0.018, 0.005), new THREE.Matrix4().makeRotationZ(0.32).setPosition(0, cy, 0.022));
  stampMatrix(m, clockHand(0.32, 0.015, 0.005), new THREE.Matrix4().makeRotationZ(0.07).setPosition(0, cy, 0.032));
  return m;
}

// ---------- Giant Moon Clock, Swinging Brass Pendulums, Carousel, Towering Door & Nocturnal Dream Void ----------

function buildMoonClock(m: PaintMesh, cx: number, cy: number, cz: number, r: number): void {
  const segs = 44;
  const bezel = r * 0.095;
  const rim = new PaintMesh();
  rim.lathe(0, 0, 0, [
    [0, -0.45], [r + bezel, -0.45], [r + bezel * 1.12, -0.2], [r + bezel * 1.12, 0.14],
    [r + bezel * 0.5, 0.34], [r - 0.08, 0.28], [r - 0.08, 0.0], [0, 0.0],
  ], PAL.darkWood, segs);
  rim.lathe(0, 0.02, 0, [
    [r + bezel * 0.85, 0.14], [r + bezel * 0.52, 0.36], [r - 0.02, 0.32], [r - 0.08, 0.18],
  ], PAL.brass, segs);
  stampMatrix(m, rim, new THREE.Matrix4().makeRotationX(PI / 2).setPosition(cx, cy, cz));

  // Luminous blank moon-like face with smooth radial impasto gradient (zero hard concentric step rings, NO numbers!).
  paintMoonDial(m, cx, cy, cz + 0.06, r * 0.99, segs);

  // Turned brass hanging crown & suspension rod rising up into the dark void.
  m.lathe(cx, cy + r + bezel * 0.9, cz, [[0.45, 0], [0.55, 0.2], [0.28, 0.55], [0.22, 0.75], [0, 0.8]], PAL.brass, 12);
  torusRing(m, cx, cy + r + bezel * 1.0 + 1.05, cz, 0.55, 0.11, 0, PAL.gilt, 24, 8);
  m.bar([cx, cy + r + bezel * 1.0 + 1.55, cz], [cx, cy + r + 8.5, cz], 0.085, PAL.iron, 6);
}

function brassPendulum(lengthM: number, bobRadiusM: number): PaintMesh {
  const m = new PaintMesh();
  const rod = { ...PAL.pendBrass, id: m.freshId() };
  const gilt = { ...PAL.pendGilt, id: m.freshId() };
  const bronze = { ...PAL.bronze, id: m.freshId() };
  orb(m, 0, 0, 0, 0.14, bronze, 8);
  m.bar([0, 0, 0], [0, -lengthM + bobRadiusM * 0.6, 0], 0.062, rod, 8);
  // Gleaming bevelled antique brass pendulum lens with stepped bronze rim, recessed gilt ring & central boss!
  const bob = new PaintMesh();
  bob.lathe(0, 0, 0, [
    [0, -bobRadiusM * 0.34], [bobRadiusM * 0.52, -bobRadiusM * 0.30], [bobRadiusM * 0.86, -bobRadiusM * 0.19],
    [bobRadiusM, -bobRadiusM * 0.08], [bobRadiusM, bobRadiusM * 0.08],
    [bobRadiusM * 0.86, bobRadiusM * 0.19], [bobRadiusM * 0.52, bobRadiusM * 0.30], [0, bobRadiusM * 0.34],
  ], rod, 26);
  bob.lathe(0, 0, 0, [
    [bobRadiusM * 0.90, -bobRadiusM * 0.14], [bobRadiusM * 1.06, -bobRadiusM * 0.06],
    [bobRadiusM * 1.06, bobRadiusM * 0.06], [bobRadiusM * 0.90, bobRadiusM * 0.14],
  ], bronze, 26);
  // Gleaming front & back gilt bezel rings + turned center medallion bosses so brass luster catches moonlight!
  for (const s of [-1, 1] as const) {
    bob.lathe(0, 0, 0, [
      [bobRadiusM * 0.66, s * bobRadiusM * 0.25], [bobRadiusM * 0.78, s * bobRadiusM * 0.27],
      [bobRadiusM * 0.84, s * bobRadiusM * 0.21], [bobRadiusM * 0.72, s * bobRadiusM * 0.21],
    ], gilt, 24);
    orb(bob, 0, s * bobRadiusM * 0.31, 0, bobRadiusM * 0.19, gilt, 10);
  }
  stampMatrix(m, bob, new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, -lengthM, 0));
  m.lathe(0, -lengthM - bobRadiusM - 0.24, 0, [[0, 0], [0.09, 0.08], [0.06, 0.26], [0, 0.26]], bronze, 8);
  return m;
}

/**
 * Enclosing bruised-indigo / murky-violet / swirling sea-green nocturnal dream cyclorama (`dream_midnight.webp` palette).
 * Uses ONE shared paint id across the dome (zero vertical facet seams!) with swirling diagonal plum-violet and
 * sickly sea-green cloud bands + softly haloed painterly starlight & amber ember motes!
 */
function buildNocturnalVoid(m: PaintMesh): void {
  const next = random(77);
  const cx = 1.0;
  const cz = -1.5;
  const rx = 25.5;
  const rz = 21.5;
  const yBase = -11;
  const yPeak = 31.0;
  const cols = 52;
  const rows = 28;
  const grid = (ci: number, ri: number): Vec3 => {
    const a = (ci / cols) * PI * 2;
    const el = (ri / rows) * (PI * 0.55) - 0.12;
    const rad = cos(max(0, el));
    const y = el < 0 ? mix(yBase, 0, (el + 0.12) / 0.12) : sin(el) * yPeak;
    return [cx + cos(a) * rx * rad, y, cz + sin(a) * rz * rad];
  };
  // Single continuous sky id eliminates ALL vertical polygon seam edges across the curved dome!
  const skyId = m.freshId();
  for (let ri = 0; ri < rows; ri++) {
    const vMid = (ri + 0.5) / rows;
    for (let ci = 0; ci < cols; ci++) {
      const aMid = ((ci + 0.5) / cols) * PI * 2;
      // Rich swirling diagonal dream-night cloud vortices (`dream_midnight.webp`): deep bruised indigo zenith,
      // prominent murky plum-violet billowing bands, and sickly sea-green nebula curls behind the moon-clock & cross!
      const spiral1 = sin(aMid * 2.0 + vMid * 8.5 + 1.1 * cos(aMid * 3.0 - vMid * 4.5));
      const spiral2 = cos(aMid * 3.0 - vMid * 6.8 + 0.8 * sin(aMid * 4.0 + vMid * 3.2));
      const mistWave = Math.exp(-(((vMid - (0.20 + 0.08 * sin(aMid * 2.5 + 0.7))) / 0.14) ** 2)) * (0.55 + 0.45 * spiral1);
      const highTeal = Math.exp(-(((vMid - (0.54 + 0.09 * sin(aMid * 2.0 + 2.1))) / 0.16) ** 2)) * max(0, 0.35 + 0.65 * spiral2);
      const violetBand = Math.exp(-(((vMid - (0.38 + 0.10 * cos(aMid * 2.0 - 0.4))) / 0.18) ** 2)) * (0.5 + 0.5 * spiral2);
      const zenithViolet = Math.exp(-(((vMid - (0.68 + 0.07 * sin(aMid * 3.0 + 0.5))) / 0.15) ** 2)) * max(0, 0.4 + 0.6 * spiral1);
      let col = blend(PAL.voidIndigo, PAL.voidCobalt, 0.28 + 0.36 * (0.5 + 0.5 * spiral1) * (1 - vMid * 0.45));
      col = blend(col, PAL.voidViolet, min(1, violetBand * 0.92 + zenithViolet * 0.68));
      col = blend(col, PAL.mistTeal, min(1, mistWave * 0.76 + highTeal * 0.46));
      col = blend(col, PAL.mistGlow, mistWave * max(0, spiral1) * 0.25);
      col = blend(col, PAL.voidIndigo, ramp(0.68, 0.96, vMid) * 0.62);
      const look: Look = {
        color: col,
        glow: 0.14 + mistWave * 0.20 + violetBand * 0.15 + highTeal * 0.13 + zenithViolet * 0.10,
        skin: Skin.plaster,
        map: FINE_STROKES,
        id: skyId,
      };
      const p00 = grid(ci, ri);
      const p10 = grid(ci + 1, ri);
      const p11 = grid(ci + 1, ri + 1);
      const p01 = grid(ci, ri + 1);
      m.quad(p00, p10, p11, p01, look);
    }
  }
  // Soft painterly glowing starlight & warm amber dream motes (soft halo ring around a delicate luminous core!).
  for (let i = 0; i < 36; i++) {
    const a = -PI * 0.96 + next() * PI * 1.15;
    const el = 0.12 + next() * 0.92;
    const rad = cos(el) * 0.91;
    const sx = cx + cos(a) * rx * rad;
    const sy = 2.4 + sin(el) * (yPeak - 4.4);
    const sz = cz + sin(a) * rz * rad;
    if (Math.abs(sx - 0.2) < 2.5 && sy > 11.2 && sy < 15.2 && sz < -10) continue;
    const isEmber = i % 3 === 0 && sy < 14;
    const coreR = isEmber ? 0.055 + next() * 0.035 : 0.042 + next() * 0.025;
    // Soft feathered halo oriented gently inward + bright pinprick core so stars read painterly, not hard 4-px dots!
    orb(m, sx, sy, sz, coreR * 2.1, isEmber ? PAL.emberHalo : PAL.starHalo, 6);
    orb(m, sx * 0.985, sy, sz * 0.985, coreR, isEmber ? PAL.ember : PAL.starMote, 6);
  }
}

/** Giant striped toy carousel canopy & round painted platform with 2 static horses (3rd hero horse animates as a `Thing`). */
function buildCarouselSet(m: PaintMesh, cx: number, cz: number): void {
  const r = 2.65;
  const deckY = 0.52;
  const roofLow = 3.85;
  const roofHigh = 5.45;
  m.lathe(cx, 0, cz, [
    [0, 0], [r + 0.16, 0], [r + 0.16, 0.14], [r + 0.04, 0.22],
    [r + 0.04, deckY - 0.06], [r + 0.1, deckY], [0, deckY],
  ], PAL.crimson, 28);
  m.lathe(cx, deckY - 0.12, cz, [[r + 0.05, 0], [r + 0.12, 0.04], [r + 0.12, 0.11], [r + 0.04, 0.12]], PAL.gilt, 28);
  m.lathe(cx, deckY, cz, [[0, 0], [r - 0.04, 0], [r - 0.04, 0.02], [0, 0.02]], PAL.canopyCream, 28);

  const drumR = 0.72;
  m.lathe(cx, deckY, cz, [[0, 0], [drumR + 0.08, 0], [drumR + 0.08, 0.18], [drumR, 0.24], [drumR, roofLow - deckY], [0, roofLow - deckY]], PAL.berry, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    m.bar([cx + cos(a) * (drumR + 0.03), deckY + 0.18, cz + sin(a) * (drumR + 0.03)], [cx + cos(a) * (drumR + 0.03), roofLow, cz + sin(a) * (drumR + 0.03)], 0.045, PAL.gilt, 6);
  }

  // Crimson & muted antique-ivory striped canopy (rich painted brush texture, zero white glare!).
  const stripes = 18;
  const rimR = r + 0.22;
  const p = (a: number, rad: number, y: number): Vec3 => [cx + sin(a) * rad, y, cz + cos(a) * rad];
  for (let i = 0; i < stripes; i++) {
    const [a0, a1] = [(i / stripes) * PI * 2, ((i + 1) / stripes) * PI * 2];
    const mid = (a0 + a1) / 2;
    const topLook = i % 2 ? PAL.candy : PAL.canopyCream;
    const underLook = tint(topLook, 0.68);
    const nUp: Vec3 = [sin(mid) * 0.55, 0.83, cos(mid) * 0.55];
    const nDn: Vec3 = [-sin(mid) * 0.4, -0.91, -cos(mid) * 0.4];
    const tiers = [[rimR, roofLow], [rimR * 0.58, mix(roofLow, roofHigh, 0.46)], [0.16, roofHigh]] as const;
    for (let k = 0; k < 2; k++) {
      const [[r0, y0], [r1, y1]] = [tiers[k]!, tiers[k + 1]!];
      m.quad(p(a0, r0, y0), p(a1, r0, y0), p(a1, r1, y1), p(a0, r1, y1), topLook, nUp);
      m.quad(p(a1, r0, y0 - 0.04), p(a0, r0, y0 - 0.04), p(a0, r1, y1 - 0.04), p(a1, r1, y1 - 0.04), underLook, nDn);
    }
    const valY = roofLow - 0.34;
    m.twoSided(p(a0, rimR, valY), p(a1, rimR, valY), p(a1, rimR, roofLow + 0.02), p(a0, rimR, roofLow + 0.02), i % 2 ? PAL.brass : PAL.crimson);
    if (i % 2 === 0) orb(m, ...p(a0, rimR + 0.04, roofLow - 0.16), 0.075, PAL.lamp, 7);
  }
  m.lathe(cx, roofHigh - 0.05, cz, [[0.28, 0], [0.34, 0.12], [0.16, 0.36], [0.22, 0.5], [0.05, 0.68], [0.04, 1.35], [0, 1.4]], PAL.gilt, 10);
  m.twoSided([cx, roofHigh + 0.95, cz], [cx + 0.95, roofHigh + 1.08, cz + 0.15], [cx + 0.88, roofHigh + 1.24, cz + 0.12], [cx, roofHigh + 1.32, cz], PAL.candy);

  const staticHorse = midnightHorse(335, PAL.navy, PAL.gilt);
  const secondHorse = midnightHorse(335, PAL.crimson, PAL.cream);
  const trackR = 1.72;
  for (const [ang, horseMesh] of [[PI * 0.85, staticHorse], [-PI * 0.62, secondHorse]] as const) {
    stampMatrix(m, horseMesh, matAt(cx + sin(ang) * trackR, deckY, cz + cos(ang) * trackR, ang + PI / 2, 0.98));
  }
  for (const ang of [PI * 0.15, -PI * 0.25]) {
    const px = cx + sin(ang) * (r - 0.14);
    const pz = cz + cos(ang) * (r - 0.14);
    m.lathe(px, deckY, pz, [[0.09, 0], [0.09, 0.08], [0.045, 0.14], [0.045, roofLow - deckY]], PAL.brass, 8);
  }
}

/** Towering unreachable workshop door anchored seamlessly into the dark right workshop wall (`~9.2 m` tall). */
function buildToweringDoor(m: PaintMesh, x: number, z: number, heading: number): void {
  const door = new PaintMesh();
  const frame = { ...PAL.darkWood, id: door.freshId() };
  const panel = { ...PAL.umber, id: door.freshId() };
  const recess = { ...PAL.amberwood, id: door.freshId() };
  const brass = { ...PAL.gilt, id: door.freshId() };
  const wallDark = { ...PAL.rafter, id: door.freshId() };
  const W = 4.6;
  const H = 9.2;
  const T = 0.45;
  // Wide dark workshop wall capped cleanly with a cornice just above the door lintel so high night sky stays open in Shot 3b!
  const wallH = H + 1.8;
  door.box(-W / 2 - 2.6, -2, -0.35, 5.2, wallH + 2, 0.85, wallDark, "");
  door.box(W / 2 + 8.0, -2, -0.35, 16.0, wallH + 2, 0.85, wallDark, "");
  door.box(0, H + 0.45, -0.35, W + 0.2, wallH - H - 0.45, 0.85, wallDark, "");
  // Clean vertical timber corner post & top timber cornice along the door wall.
  door.box(-W / 2 - 5.15, -2, -0.05, 0.42, wallH + 2.1, 0.95, frame, "");
  door.box(2.5, wallH, -0.1, W + 21.8, 0.42, 1.1, frame, "");
  // Moulded timber jambs, lintel, golden slit leak, shut panelled leaf, and unreachable doorknob at y = 4.35 m!
  door.box(-W / 2 - 0.22, 0, 0, 0.48, H + 0.5, 0.78, frame, "");
  door.box(W / 2 + 0.22, 0, 0, 0.48, H + 0.5, 0.78, frame, "");
  door.box(0, H, 0, W + 0.96, 0.52, 0.84, frame, "");
  door.box(0, 0.01, 0.26, W + 0.06, 0.12, 0.08, PAL.doorGlow, "");
  door.box(-W / 2 + 0.03, 0.02, 0.26, 0.09, H - 0.04, 0.08, PAL.doorGlow, "");
  door.box(W / 2 - 0.03, 0.02, 0.26, 0.09, H - 0.04, 0.08, PAL.doorGlow, "");
  door.box(0, H - 0.06, 0.26, W + 0.06, 0.1, 0.08, PAL.doorGlow, "");
  door.box(0, 0.06, -0.05, W - 0.14, H - 0.14, T, panel, "");
  for (const sx of [-1, 1]) {
    for (const [y0, y1] of [[0.7, 3.8], [4.6, 8.3]] as const) {
      door.box(sx * 1.02, y0, 0.18, 1.55, y1 - y0, 0.12, recess, "");
      door.box(sx * 1.02, y0 + 0.18, 0.25, 1.22, y1 - y0 - 0.36, 0.06, frame, "");
    }
  }
  door.box(-1.68, 3.82, 0.22, 0.34, 1.08, 0.08, PAL.brass, "");
  door.bar([-1.68, 4.35, 0.24], [-1.68, 4.35, 0.56], 0.085, PAL.bronze, 8);
  orb(door, -1.68, 4.35, 0.64, 0.22, brass, 12);
  door.box(-1.68, 4.02, 0.27, 0.08, 0.18, 0.04, PAL.doorGlow, "");
  stampMatrix(m, door, matAt(x, 0, z, heading, 1));
}

// ---------- Exact Bone-Anchored Taut Unbroken Puppet Strings (Wrists & BOTH Knees -> Empty Marionette Cross!) ----------

/** High enough (`15.4 m`) that Shots 0–2 NEVER spoil the marionette cross in either 16:9 or 390×844 portrait! */
const CROSS_Y = 15.4;

/** Single taut unbroken pale puppet cord from `(0, 0, 0)` up to `(0, lengthM, 0)`, with neat wrist/knee tie cuff. */
function singlePuppetString(lengthM: number): PaintMesh {
  const m = new PaintMesh();
  const cord: Look = { color: hex("#f2ead6"), glow: 0.72, map: FINE_STROKES };
  // `r = 0.0102 m` (~2.0 cm diam) renders 100% solid & unbroken even in distant 390×844 portrait (`s0-tall`/`s1-tall`)!
  m.bar([0, 0, 0], [0, lengthM, 0], 0.0102, cord, 6);
  torusRing(m, 0, 0.004, 0, 0.016, 0.0055, 0, cord, 12, 6);
  return m;
}

const STRING_RIG = createRig();
const BONE_INDEX = Object.fromEntries(BONES.map((name, i) => [name, i])) as Record<Bone, number>;
const CROSS_Q = new THREE.Quaternion();
const CROSS_SPIN = new THREE.Quaternion();
const CROSS_AXIS = new THREE.Vector3();
const CROSS_PT = new THREE.Vector3();

/** Samples a resting-pose point on a posed skeleton bone in world space (millimetre exact with WebGL2 rendering!). */
function boneWorld(bone: Bone, local: readonly [number, number, number]): V3 {
  const o = BONE_INDEX[bone] * 16;
  const b = STRING_RIG.bones;
  return [
    b[o]! * local[0] + b[o + 4]! * local[1] + b[o + 8]! * local[2] + b[o + 12]!,
    b[o + 1]! * local[0] + b[o + 5]! * local[1] + b[o + 9]! * local[2] + b[o + 13]!,
    b[o + 2]! * local[0] + b[o + 6]! * local[1] + b[o + 10]! * local[2] + b[o + 14]!,
  ];
}

/** Aims a `+y`-axis `Thing` straight from `from` into `to` (exact Rodrigues orientation matching `view.ts`). */
function aimedString(model: string, from: V3, to: V3): { model: string; at: V3; heading: number; tip: number } {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  return {
    model,
    at: from,
    heading: Math.atan2(dx, dz),
    tip: Math.atan2(hypot(dx, dz), max(0.1, dy)),
  };
}

// ---------- The Giant Workbench Room ----------

const CLOCK_AT: V3 = [0.2, 7.2, -13.4];
const JACKBOX_AT = { x: -4.95, z: 0.25, heading: 0.52 } as const;
const CAROUSEL_AT = { x: -2.4, z: -5.3 } as const;
const HERO_HORSE_BASE: V3 = [CAROUSEL_AT.x + sin(0.55) * 1.72, 0.52, CAROUSEL_AT.z + cos(0.55) * 1.72];
const DOOR_AT = { x: 13.4, z: -5.2, heading: -1.18 } as const;
// Pendulums suspended far above & outside Shot 3b's frustum (`x ∈ [-10.7, +7.8]` at `z = -10.5`) so NEITHER enters Shot 3b!
const PENDULUM_L: V3 = [-12.2, 29.0, -10.5];
const PENDULUM_R: V3 = [8.6, 29.0, -10.5];

function room(): Elsewhere {
  const mesh = new PaintMesh();
  const brick = bricks(mesh);
  const next = random(31);

  // Enclosing bruised-indigo / violet / swirling sea-green dream void (no bright daytime cyan, no pergola rafters!).
  buildNocturnalVoid(mesh);

  // Giant weathered wooden workbench planks (`x in [-16, 17]`, `z in [-11.5, 9.5]`, tabletop surface at `y = 0`).
  const [x0, x1, z0, z1] = [-16, 17, -11.5, 9.5];
  const plankCount = 13;
  const plankD = (z1 - z0) / plankCount;
  const tones = [PAL.honey, PAL.amberwood, tint(PAL.honey, 1.08), tint(PAL.amberwood, 0.9)];
  // Solid dark sub-table board beneath all plank seams so void never peeks through any butt-joint.
  brick([x0, x1], [-0.58, -0.03], [z0, z1], PAL.darkWood, "");
  for (let i = 0; i < plankCount; i++) {
    const pz0 = z0 + i * plankD;
    const pz1 = pz0 + plankD - 0.045;
    const cut = x0 + 7 + next() * 18;
    for (const [ax, bx, seg] of [[x0, cut - 0.04, 0], [cut, x1, 1]] as const) {
      const look = { ...tint(tones[(i + seg) % tones.length]!, 0.92 + next() * 0.14), id: mesh.freshId() };
      brick([ax, bx], [-0.55, 0], [pz0, pz1], look, "");
    }
    brick([x0, x1], [-0.55, -0.02], [pz1, pz1 + 0.045], PAL.darkWood, "");
  }
  // Bench apron, giant table legs descending into the dark below, and front-left carpenter's vice.
  brick([x0 - 0.25, x1 + 0.25], [-1.7, -0.55], [z1 - 0.35, z1 + 0.15], PAL.umber, "");
  brick([x0 - 0.25, x1 + 0.25], [-1.7, -0.55], [z0 - 0.15, z0 + 0.35], PAL.umber, "");
  brick([x0 - 0.2, x0 + 0.3], [-1.7, -0.55], [z0, z1], PAL.umber, "");
  brick([x1 - 0.3, x1 + 0.2], [-1.7, -0.55], [z0, z1], PAL.umber, "");
  for (const lx of [x0 + 1.8, x1 - 1.8]) {
    for (const lz of [z0 + 1.8, z1 - 1.8]) {
      brick([lx - 0.75, lx + 0.75], [-12, -1.7], [lz - 0.75, lz + 0.75], PAL.darkWood, "");
    }
  }
  brick([-9.8, -6.2], [-2.5, 0.08], [z1 + 0.12, z1 + 0.92], PAL.darkWood, "");
  mesh.lathe(-8.0, -1.2, z1 + 0.92, [[0, 0], [0.46, 0], [0.46, 0.36], [0, 0.4]], PAL.umber, 12);
  mesh.bar([-9.5, -1.2, z1 + 1.16], [-6.5, -1.2, z1 + 1.16], 0.11, PAL.amberwood, 8);

  // Subtle wood scratches, giant buttons, and stacked wooden toy blocks on the edges.
  for (let i = 0; i < 18; i++) {
    const gx = x0 + 2 + next() * 28;
    const gz = z0 + 1.5 + next() * 17;
    brick([gx, gx + 1.2 + next() * 2.4], [0.002, 0.008], [gz, gz + 0.05], PAL.darkWood, "");
  }
  for (const [bx, bz, br, look] of [
    [-7.2, 4.2, 0.54, PAL.candy],
    [-6.0, 5.1, 0.40, PAL.paperBlue],
    [4.6, 5.5, 0.46, PAL.mint],
    [8.6, 3.8, 0.50, PAL.berry],
    [9.4, 2.7, 0.38, PAL.paperBlue],
  ] as const) {
    mesh.lathe(bx, 0, bz, [[0, 0], [br, 0], [br, 0.08], [br * 0.84, 0.11], [br * 0.76, 0.07], [0, 0.07]], fine(look), 16);
    for (let h = 0; h < 4; h++) {
      const a = (h * PI) / 2 + PI / 4;
      mesh.lathe(bx + cos(a) * br * 0.28, 0.072, bz + sin(a) * br * 0.28, [[br * 0.11, 0], [0, 0.006]], PAL.ink, 6);
    }
  }
  // Vintage dark walnut carpenter's mallet & brass-bound wood-planing block on the left bench edge (replaces pastel blocks!).
  const mallet = new PaintMesh();
  mallet.lathe(0, 0, 0, [
    [0, 0], [0.46, 0.02], [0.54, 0.14], [0.58, 0.72], [0.54, 1.30], [0.46, 1.42], [0, 1.44],
  ], PAL.darkWood, 16);
  mallet.lathe(0, 0.18, 0, [[0.56, 0], [0.59, 0.04], [0.59, 0.12], [0.56, 0.16]], PAL.brass, 16);
  mallet.lathe(0, 1.10, 0, [[0.56, 0], [0.59, 0.04], [0.59, 0.12], [0.56, 0.16]], PAL.brass, 16);
  mallet.bar([0, 0.72, 0], [0, 0.72, 3.1], 0.14, PAL.amberwood, 10);
  orb(mallet, 0, 0.72, 3.1, 0.16, PAL.darkWood, 8);
  const malletMat = new THREE.Matrix4()
    .makeRotationZ(PI / 2)
    .premultiply(new THREE.Matrix4().makeRotationY(0.52))
    .setPosition(-8.6, 0.56, 1.6);
  stampMatrix(mesh, mallet, malletMat);
  // Vintage bevelled walnut wood-plane resting beside the mallet.
  const plane = new PaintMesh();
  plane.box(0, 0, 0, 0.92, 0.58, 2.35, PAL.umber, "");
  plane.box(0, 0.52, -0.35, 0.68, 0.36, 0.52, PAL.darkWood, "");
  plane.bar([0, 0.58, 0.18], [0, 1.28, -0.42], 0.12, PAL.steel, 6);
  plane.lathe(0, 0.58, 0.78, [[0, 0], [0.16, 0.06], [0.18, 0.24], [0.12, 0.42], [0, 0.46]], PAL.darkWood, 10);
  stampMatrix(mesh, plane, matAt(-9.1, 0, 3.4, -0.34, 1));

  // Enormous glowing blank-faced moon-clock hanging directly behind the workbench!
  buildMoonClock(mesh, CLOCK_AT[0], CLOCK_AT[1], CLOCK_AT[2], 4.85);

  // Giant harlequin jack-in-the-box base (animated waking spring+glove is a `Thing`).
  const jackBase = new PaintMesh();
  buildJackboxBase(jackBase, 15.5, true);
  stampMatrix(mesh, jackBase, matAt(JACKBOX_AT.x, 0, JACKBOX_AT.z, JACKBOX_AT.heading, 1));

  // Giant striped toy carousel on the back-left of the bench.
  buildCarouselSet(mesh, CAROUSEL_AT.x, CAROUSEL_AT.z);

  // Giant finely-wound wooden cotton reels on the right side of the bench (tightened slightly for crisp portrait framing!).
  stampMatrix(mesh, buildCottonReel(2.75, 1.02, PAL.threadWhite), matAt(5.2, 0, -2.6, 0.3, 1));
  stampMatrix(mesh, buildCottonReel(3.65, 1.24, PAL.threadWhite), matAt(7.6, 0, -4.7, -0.4, 1));
  stampMatrix(mesh, buildCottonReel(2.15, 0.86, PAL.threadTeal), matAt(9.5, 0, -1.5, 0.8, 1));
  // One fallen cotton reel lying on its side with a smooth curving loose thread coiled neatly on the right (clear of Shot 2!).
  const fallenReel = buildCottonReel(2.2, 0.86, PAL.threadWhite);
  const fallenMat = new THREE.Matrix4()
    .makeRotationZ(PI / 2)
    .premultiply(new THREE.Matrix4().makeRotationY(0.42))
    .setPosition(8.1, 0.86, 0.75);
  stampMatrix(mesh, fallenReel, fallenMat);
  const looseThread: Vec3[] = Array.from({ length: 28 }, (_, i) => {
    const u = i / 27;
    const x = 7.45 + u * 1.65 + 0.65 * sin(u * PI * 1.5);
    const z = 1.25 + u * 2.05 + 0.35 * sin(u * PI * 2.2);
    const y = i < 4 ? mix(0.24, 0.032, i / 3) : 0.032;
    return [x, y, z];
  });
  smoothStrap(mesh, looseThread, 0.030, PAL.threadWhite, 7);

  // Towering unreachable workshop door anchored seamlessly into the dark right workshop wall.
  buildToweringDoor(mesh, DOOR_AT.x, DOOR_AT.z, DOOR_AT.heading);

  return {
    mesh,
    river: false,
    lamps: [
      // Focused warm workbench pool centered over Hamada's path so he and his tray pop against the dark nocturnal void.
      light(0.6, 3.4, 2.5, "#ffd490", 1.02, 9.2),
      // Gentle cool sea-green moonlight spill from the giant blank clock (kept soft so carousel ivory stripes never blow out!).
      light(0.6, 4.6, -6.4, "#88c8c0", 0.80, 12.5),
      // Soft low amber accent on the jack-in-the-box & carousel lower deck (below canopy roof!).
      light(-4.8, 2.1, 0.4, "#f4af6a", 0.65, 7.8),
      // Crisp cool-blue moonlight rim right above the empty floating marionette cross (`y = 15.4 m`)!
      light(0.8, 16.5, 2.4, "#c6ddff", 1.52, 11.5),
      // Warm amber spill near the giant cotton reels & golden-slit distant door.
      light(9.2, 4.0, -3.4, "#ffc070", 0.96, 10.8),
    ],
    walls: [
      solid([-16.4, -15.6], [-11.5, 9.5], 12),
    ],
  };
}

// ---------- Smooth capped time & Hamada's futile circular loop ----------

/** Advances linearly through `t = 0..18`, smoothly decelerates across `18..24`, and holds constant for `AT_REST` (60 == 61). */
function smoothTime(t: number): number {
  const clamped = max(0, t);
  if (clamped <= 18) return clamped;
  if (clamped >= 24) return 21;
  const u = (clamped - 18) / 6;
  return 18 + 6 * (u - u * u * u + 0.5 * u * u * u * u);
}

/** Mechanical ticking step once per second: snaps cleanly over 0.14s, then rests until the next tick. */
function tickPhase(t: number): number {
  const s = smoothTime(t);
  const whole = Math.floor(s);
  return whole + ramp(0.0, 0.15, s - whole);
}

function timeRate(t: number): number {
  return 1 - ramp(18, 24, max(0, t));
}

const LOOP_CENTER = { x: 0.75, z: 1.35 } as const;

interface LoopPose {
  x: number;
  z: number;
  heading: number;
  speed: number;
  stride: number;
}

/** Hamada hurrying in a tight futile oval loop on the workbench, never getting closer to the towering door. */
function hamadaLoop(t: number, rx: number, rz: number, omega: number, phase0: number): LoopPose {
  const s = smoothTime(t);
  const rate = timeRate(t);
  const a = phase0 + s * omega;
  const x = LOOP_CENTER.x + cos(a) * rx;
  const z = LOOP_CENTER.z + sin(a) * rz;
  const vx = -sin(a) * rx * omega;
  const vz = cos(a) * rz * omega;
  const rawSpeed = hypot(vx, vz);
  const heading = Math.atan2(vx, vz);
  // Constant mean-speed stride phase integration so wrists & knees never jerk at oval turns!
  const meanSpeed = hypot(rx, rz) * 0.72 * omega;
  const stride = ((s * meanSpeed) / 0.92) % 1;
  return { x, z, heading, speed: rawSpeed * rate, stride };
}

/**
 * Shared animated background props + 4 individual taut unbroken puppet strings anchored to Hamada's EXACT animated
 * wrist & knee rig bones (`foreL` outer wrist/forearm behind tray angling back-left away from tray, `handR` outer
 * right wrist cuff, and BOTH outer-front trouser knees visibly below his red apron hem!) rising straight into the 4
 * brass screw-eye rings of the rocking empty marionette cross (`y = 13.2 m`)!
 */
function worldThings(
  t: number, wakeAmount: number, acting: ReturnType<typeof act>, crossRockScale = 1,
): { model: string; at: V3; turn?: number; tip?: number; heading?: number; middle?: number }[] {
  const s = smoothTime(t);
  const ticks = tickPhase(t);
  const clockAngleHr = -0.32 + ticks * 0.0014;
  const clockAngleMin = -0.07 + ticks * 0.014;
  const swingL = sin(s * 1.45) * 0.17;
  const swingR = sin(s * 1.18 + 1.9) * 0.16;
  const jackBob = wakeAmount * (0.28 + 0.14 * sin(s * 3.8));
  const jackLean = wakeAmount * (0.14 + 0.12 * sin(s * 2.6));
  const horseLift = wakeAmount * (0.18 + 0.16 * sin(s * 3.1));
  const horseRock = wakeAmount * (0.12 * sin(s * 3.1 + 0.8));

  const { place, speed, stride, rest, leaving, bow } = acting;
  const hx = place.x;
  const hz = place.z;
  const crossTurn = place.heading + PI / 4;
  const crossRock = (0.095 * sin(s * 1.15) + 0.045 * cos(s * 0.72)) * crossRockScale;
  const crossRockDir = 0.4 + 0.35 * sin(s * 0.45);

  // Evaluate Hamada's exact WebGL2 rig pose so every single puppet string ties directly to his moving wrists & knees!
  pose(STRING_RIG, place, {
    time: s, speed, stride, rest, leaving, talking: 0, look: lookAt(acting, eyesOf("hamada")),
    ...(bow !== undefined && { bow }),
  });
  // Left outer forearm/wrist cuff cleanly BEHIND the tea tray, rising back-outward toward `crossEye(+arm, 0)` (zero tray clipping!).
  const wristL = boneWorld("foreL", [
    mix(JOINT.elbow[0], JOINT.wrist[0], 0.14) + 0.025,
    mix(JOINT.elbow[1], JOINT.wrist[1], 0.14) + 0.005,
    mix(JOINT.elbow[2], JOINT.wrist[2], 0.14) - 0.032,
  ]);
  // Actual outer-front right wrist joint (`handR`, ~y = 0.85 m, visibly clear of his right sleeve & hip!).
  const wristR = boneWorld("handR", [-JOINT.wrist[0] - 0.024, JOINT.wrist[1] - 0.015, JOINT.wrist[2] + 0.026]);
  // Snugly flush on front-outer trouser kneecaps (`shinL`/`shinR`, y ≈ 0.48 m, touching pants cleanly & clear of red apron!).
  const kneeL = boneWorld("shinL", [JOINT.knee[0] + 0.044, JOINT.knee[1] - 0.02, JOINT.knee[2] + 0.088]);
  const kneeR = boneWorld("shinR", [-(JOINT.knee[0] + 0.044), JOINT.knee[1] - 0.02, JOINT.knee[2] + 0.088]);

  // Exact rocked world coordinates of the 4 brass screw-eye ring bottoms under the floating cross (matching `view.ts`!):
  //   (0, +arm)  -> front-left  (left trouser knee, rising cleanly outside the apron!)
  //   (-arm, 0)  -> front-right (right trouser knee, rising cleanly outside the apron!)
  //   (+arm, 0)  -> back-left   (left wrist/forearm cuff, angling back-outward AWAY from the tea tray!)
  //   (0, -arm)  -> back-right  (right wrist cuff!)
  const arm = 0.391 * CROSS_SCALE;
  const eyeY = 0.024 * CROSS_SCALE;
  CROSS_Q.setFromAxisAngle(CROSS_AXIS.set(cos(crossRockDir), 0, -sin(crossRockDir)), crossRock);
  CROSS_Q.multiply(CROSS_SPIN.setFromAxisAngle(CROSS_AXIS.set(0, 1, 0), crossTurn));
  const crossEye = (lx: number, lz: number): V3 => {
    CROSS_PT.set(lx, eyeY, lz).applyQuaternion(CROSS_Q);
    return [hx + CROSS_PT.x, CROSS_Y + CROSS_PT.y, hz + CROSS_PT.z];
  };

  return [
    { model: "clockHour", at: [CLOCK_AT[0], CLOCK_AT[1], CLOCK_AT[2] + 0.26], heading: PI / 2, tip: clockAngleHr },
    { model: "clockMinute", at: [CLOCK_AT[0], CLOCK_AT[1], CLOCK_AT[2] + 0.36], heading: PI / 2, tip: clockAngleMin },
    { model: "pendulumL", at: PENDULUM_L, heading: PI / 2, tip: swingL },
    { model: "pendulumR", at: PENDULUM_R, heading: PI / 2, tip: swingR },
    {
      model: "jackSpring",
      at: [JACKBOX_AT.x, 1.52 + jackBob, JACKBOX_AT.z],
      turn: JACKBOX_AT.heading,
      heading: Math.atan2(hx - JACKBOX_AT.x, hz - JACKBOX_AT.z),
      tip: jackLean,
    },
    {
      model: "heroHorse",
      at: [HERO_HORSE_BASE[0], HERO_HORSE_BASE[1] + 1.2 + horseLift, HERO_HORSE_BASE[2]],
      turn: 0.55 + PI / 2,
      heading: Math.atan2(hx - HERO_HORSE_BASE[0], hz - HERO_HORSE_BASE[2]),
      tip: horseRock,
      middle: 1.2,
    },
    aimedString("strWristL", wristL, crossEye(arm, 0)),
    aimedString("strWristR", wristR, crossEye(0, -arm)),
    aimedString("strKneeL", kneeL, crossEye(0, arm)),
    aimedString("strKneeR", kneeR, crossEye(-arm, 0)),
    { model: "cross", at: [hx, CROSS_Y, hz], turn: crossTurn, heading: crossRockDir, tip: crossRock },
  ];
}

// ---------- The 4 Cutscene Shots ----------

const SHOTS: readonly ((t: number, tall: boolean) => ReturnType<DreamCutscene["shots"][number]>)[] = [
  // Shot 0: "I dream I'm small. A toy, on somebody's table, and over it there's a clock as big as the moon."
  // Toy-sized Hamada hurrying with his tray across the huge planks (feet safely above y = -0.45 clear of subtitles!),
  // flanked by the giant jack-in-the-box, striped carousel, and towering cotton reels under the glowing moon-clock.
  // Low tall camera shrinks empty foreground planks (~18%) so toys, cotton reels & moon clock pack dynamically in portrait!
  (t, tall) => {
    const walk = hamadaLoop(t, 2.0, 0.9, 0.34, -2.5);
    const hamada = act("hamada", t, {
      at: { x: walk.x, y: 0, z: walk.z },
      heading: walk.heading,
      speed: walk.speed,
      stride: walk.stride,
      rest: "tray",
      bow: 0.08,
      watch: [walk.x + sin(walk.heading) * 3, 1.55, walk.z + cos(walk.heading) * 3],
    });
    const cam = glide(
      shot(tall ? [0.45, 1.85, 12.6] : [0.85, 2.45, 11.8], [0.2, tall ? 3.35 : 2.55, -2.4], tall ? 50 : 52),
      shot(tall ? [0.35, 1.78, 11.9] : [0.55, 2.35, 10.9], [0.2, tall ? 3.25 : 2.45, -2.6], tall ? 48 : 50),
      10, t,
    );
    return {
      ...DREAMT,
      camera: cam,
      cast: { hamada },
      things: worldThings(t, 0.15, hamada, 0.8),
    };
  },

  // Shot 1: "It ticks, and everything I pass wakes up and wants something. I go round and round, and I never reach the door."
  // Dynamic wide/portrait angle across the waking workbench: ticking moon-clock, gleaming brass pendulums, springing
  // jack-in-the-box leaning toward him, rocking carousel horse, Hamada hurrying round and round in his tight futile
  // loop (cleanly above y = -0.48!), giant cotton reels, and the towering golden-slit unreachable door!
  (t, tall) => {
    const walk = hamadaLoop(t, 1.80, 1.22, 0.38, -1.8);
    const wake = ramp(0.4, 1.8, t);
    const hamada = act("hamada", t, {
      at: { x: walk.x, y: 0, z: walk.z },
      heading: walk.heading,
      speed: walk.speed,
      stride: walk.stride,
      rest: "tray",
      bow: 0.12,
      watch: cos(smoothTime(t) * 0.38 - 1.8) > 0.25
        ? [DOOR_AT.x, 2.6, DOOR_AT.z]
        : [walk.x + sin(walk.heading) * 3, 1.45, walk.z + cos(walk.heading) * 3],
    });
    const cam = glide(
      shot(tall ? [-4.2, 1.75, 12.2] : [-5.7, 3.05, 11.9], [tall ? 4.55 : 2.8, tall ? 3.25 : 2.05, -2.4], tall ? 50 : 52),
      shot(tall ? [-3.7, 1.82, 11.5] : [-5.1, 3.12, 11.2], [tall ? 4.95 : 3.0, tall ? 3.35 : 2.15, -2.6], tall ? 48 : 50),
      11, t,
    );
    return {
      ...DREAMT,
      camera: cam,
      cast: { hamada },
      things: worldThings(t, wake, hamada, 1.0),
    };
  },

  // Shot 2: "Who's making it all move?"
  // DISTINCT closer side-3/4 puppet-driven MID-HURRY shot! Hamada pitches forward (`bow = 0.20`) striding briskly
  // across-right (`heading = 1.52`), front knee visibly yanked forward-up by its taut knee string while his tray extends
  // cleanly to screen-right with clear air from his wrist string, eyes locked ahead (NOT looking up yet)!
  (t, tall) => {
    const s = smoothTime(t);
    const rate = timeRate(t);
    const travel = 0.52 * sin(s * 0.38);
    const hx = 1.25 + travel;
    const hz = 1.65 - 0.15 * travel;
    const heading = 1.52;
    const hamada = act("hamada", t, {
      at: { x: hx, y: 0, z: hz },
      heading,
      speed: 1.35 * rate,
      // Timed so at t = 2.5 his front knee is right at peak puppet-yanked forward stride lift!
      stride: (0.18 + s * 0.62) % 1,
      rest: "tray",
      bow: 0.20,
      watch: [hx + 5.0, 1.35, hz + 0.3],
    });
    // ~20% closer low upward-tilting angle from front-right (`+x, +z`): Hamada fills ~42% height (feet cleanly > -0.48),
    // tray separates cleanly to screen-right, and all 4 wrist+knee strings dominate the frame shooting upward!
    const cam = glide(
      shot(tall ? [3.95, 0.78, 5.45] : [4.45, 0.72, 5.45], [1.25, tall ? 1.02 : 0.94, 1.65], tall ? 46 : 50),
      shot(tall ? [3.80, 0.85, 5.25] : [4.28, 0.80, 5.25], [1.30, tall ? 1.08 : 0.96, 1.60], tall ? 45 : 49),
      8, t,
    );
    return {
      ...DREAMT,
      camera: cam,
      cast: { hamada },
      things: worldThings(t, 0.35, hamada, 1.0),
    };
  },

  // Shot 3: "I looked up once. Strings, basha. Up and up and up. And nobody holding them. That's worse, isn't it?"
  // Stage 3a (t = 0..0.9): Close low upward angle (`3.9 m`) — Hamada fills ~45% frame height (feet > -0.48!), frozen dead
  // still facing slightly right (`heading = 0.72`) so his tea tray extends cleanly clear of his left wrist string, shoulders
  // pitched back (`bow = -0.22`) & chin craned strongly straight up along the 4 luminous wrist+knee strings!
  // Stage 3b (t = 0.9..14.1 -> AT_REST): Smooth continuous vertical glide UP AND UP AND UP into pure starry bruised-indigo
  // + swirling violet/sea-green clouds (ZERO pendulum rods, ZERO chopped door-wall edge!), revealing the empty carved walnut
  // marionette cross rocking alone with its gleaming hollow circular brass top ring (`○`) open face-on to the camera!
  (t, tall) => {
    const hx = 0.95;
    const hz = 1.55;
    const heading = 1.05;
    const hamada = act("hamada", t, {
      at: { x: hx, y: 0, z: hz },
      heading,
      speed: 0,
      stride: 0,
      rest: "tray",
      bow: -0.22,
      // Craning strongly straight up overhead along the strings!
      watch: [hx + 0.12, 26, hz + 0.12],
    });
    // Smooth nearly-vertical glide over 13.2 s: Δ = 14.3 m -> peak speed 1.5*14.3/13.2 = 1.62 m/s = 0.054 m/frame (< 0.06)!
    const rise = ramp(0.9, 14.1, t);
    const startCam = shot(tall ? [1.95, 0.78, 5.45] : [2.15, 0.74, 5.55], [0.95, tall ? 1.04 : 0.96, 1.55], tall ? 46 : 50);
    // Finishes tightly framed on the empty rocking cross against pure swirling starry sky (ZERO pendulums, ZERO door wall!).
    const endCam = shot(tall ? [1.55, 15.02, 4.95] : [1.55, 14.96, 4.55], [0.95, 15.62, 1.55], tall ? 40 : 38);
    const cam = shot(
      [mix(startCam.eye[0], endCam.eye[0], rise), mix(startCam.eye[1], endCam.eye[1], rise), mix(startCam.eye[2], endCam.eye[2], rise)],
      [mix(startCam.at[0], endCam.at[0], rise), mix(startCam.at[1], endCam.at[1], rise), mix(startCam.at[2], endCam.at[2], rise)],
      mix(startCam.fov, endCam.fov, rise),
    );
    return {
      ...DREAMT,
      camera: cam,
      cast: { hamada },
      things: worldThings(t, 0.2, hamada, 1.4),
    };
  },
];

export const dream: DreamCutscene = {
  shots: SHOTS,
  room,
  things: {
    clockHour: () => clockHand(2.85, 0.25, 0.048),
    clockMinute: () => clockHand(4.15, 0.20, 0.044),
    pendulumL: () => brassPendulum(24.5, 0.95),
    pendulumR: () => brassPendulum(23.1, 0.78),
    jackSpring: jackboxSpringTop,
    heroHorse: () => midnightHorse(335, PAL.navy, PAL.gilt),
    strWristL: () => singlePuppetString(14.42),
    strWristR: () => singlePuppetString(14.74),
    strKneeL: () => singlePuppetString(15.08),
    strKneeR: () => singlePuppetString(15.08),
    cross: sceneMarionetteCross,
  },
  models: [
    { name: "midnight-jackbox", build: midnightJackbox },
    { name: "midnight-horse", build: () => midnightHorse(274) },
    { name: "marionette-cross", build: () => marionetteCross() },
  ],
};
