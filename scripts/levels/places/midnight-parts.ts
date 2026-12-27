import { Matrix4, Vector3 } from "three";
import { ARENA_POSTS, ARENA_RADIUS, HALL, PENDULUMS, PIERS, WINGS } from "../../../src/levels/places/midnight-plan";
import { FINE_STROKES, hex, type Look, PaintMesh, random, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim, type Shade } from "../mood";
import { buildCarousel } from "./midnight-carousel";
import { layHall } from "./midnight-floor";
import { buildCellar } from "./midnight-cellar";
import { buildCrosses } from "./midnight-crosses";
import { buildHouse } from "./midnight-house";
import { buildDolls } from "./midnight-omens";
import { buildSea } from "./midnight-sea";
import { buildShop } from "./midnight-shop";
import { buildStation } from "./midnight-station";
import { buildWorks } from "./midnight-works";
import type { Site } from "./midnight-kit";
import { buildBench, buildGallery } from "./midnight-workshop";
import { buildNight, buildQuay } from "./midnight-quay";
import { buildTheatre, buildWalk } from "./midnight-theatre";

/**
 * What stands still on the Puppet Causeway. Here: the gantries, the mask flats, the bell hall and the round clock face
 * at (0, 0, 0). The rooms on the way there are in `midnight-theatre.ts`, `-workshop.ts`, `-carousel.ts` and `-quay.ts`.
 */

const { sin, cos, PI } = Math;
const PARTS = 72;
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const ringAt = (turn: number, r: number, y: number): Vec3 => [sin(turn) * r, y, cos(turn) * r];

function slab(mesh: PaintMesh, [a, b]: readonly [number, number], [near, far]: readonly [number, number], y: number, look: Look): void {
  mesh.quad(ringAt(a, far, y), ringAt(b, far, y), ringAt(b, near, y), ringAt(a, near, y), look, [0, 1, 0]);
}

export interface BuiltMidnight {
  mesh: PaintMesh;
  lamps: Glim[];
  shades: Shade[];
  bounds: readonly [number, number, number, number];
  storeys: { from: number; each: number; count: number };
}

export function buildMidnightScene(): BuiltMidnight {
  const mesh = new PaintMesh();
  const next = random(73);
  const lamps: Glim[] = [];
  const shades: Shade[] = [];

  // Shared painted looks with stable ids so brush strokes stay coherent per surface.
  const stones = ["#8f93a4", "#9da0ad", "#83889c"].map((c): Look => ({ color: hex(c), skin: Skin.stone, id: mesh.freshId() }));
  const floorDark: Look = { color: hex("#5f647c"), skin: Skin.stone, id: mesh.freshId() };
  const floorMid: Look = { color: hex("#7c8097"), skin: Skin.stone, id: mesh.freshId() };
  const curb: Look = { color: hex("#4a5273"), skin: Skin.stone, id: mesh.freshId() };
  const under: Look = { color: hex("#2d3350"), skin: Skin.stone, id: mesh.freshId() };
  const woodDark: Look = { color: hex("#3b2824"), skin: Skin.wood, id: mesh.freshId() };
  const brass: Look = { color: hex("#b89146"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const brassDark: Look = { color: hex("#7d602f"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const iron: Look = { color: hex("#34394d"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  const velvet: Look = { color: hex("#6e1f33"), skin: Skin.plaster, id: mesh.freshId() };
  const velvetDark: Look = { color: hex("#4a1426"), skin: Skin.plaster, id: mesh.freshId() };
  const plasterCream: Look = { color: hex("#b8ab9a"), skin: Skin.plaster, id: mesh.freshId() };
  const goldGlow: Look = { color: hex("#d8a64a"), glow: 0.78, id: mesh.freshId(), map: FINE_STROKES };
  const emberLine: Look = { color: hex("#e8492a"), glow: 0.85, id: mesh.freshId(), map: FINE_STROKES };
  const lanternGlass: Look = { color: hex("#ffdf94"), glow: 1.5, id: mesh.freshId(), map: FINE_STROKES };

  // Helper: tiled stone deck with bevelled curbs and rugged hanging underside.
  const deck = (z0: number, z1: number, hw: number, tileW = 2.6, tileD = 2.8, trim?: Look, bare = false): void => {
    const nx = Math.max(1, Math.round((hw * 2) / tileW));
    const nz = Math.max(1, Math.round((z1 - z0) / tileD));
    const [dx, dz] = [(hw * 2) / nx, (z1 - z0) / nz];
    for (let j = 0; j < nz; j++) {
      const [za, zb] = [z0 + j * dz, z0 + (j + 1) * dz];
      for (let i = 0; i < nx; i++) {
        const [xa, xb] = [-hw + i * dx, -hw + (i + 1) * dx];
        const look = stones[Math.floor(next() * stones.length)]!;
        if (!bare) mesh.quad([xa, 0, zb], [xb, 0, zb], [xb, 0, za], [xa, 0, za], look, [0, 1, 0]);
      }
    }
    // Thick bevelled curbs & hanging stone skirts along left/right edges.
    for (const side of [-1, 1]) {
      const cx = side * (hw - 0.14);
      mesh.box(cx, 0, (z0 + z1) / 2, 0.34, 0.22, z1 - z0, trim ?? curb);
      mesh.box(side * (hw - 0.08), -0.95, (z0 + z1) / 2, 0.24, 0.95, z1 - z0, under);
      // Hanging underside buttresses for silhouette depth over the abyss.
      const count = Math.max(2, Math.round((z1 - z0) / 5.5));
      for (let k = 0; k <= count; k++) {
        const bz = mix(z0 + 0.6, z1 - 0.6, k / count);
        const deep = 1.4 + next() * 1.4;
        mesh.box(side * (hw - 0.25), -deep, bz, 0.65, deep, 0.72, under);
      }
    }
    // Front/back stone apron skirts.
    mesh.box(0, -1.1, z0 + 0.12, hw * 2, 1.1, 0.28, under);
    mesh.box(0, -1.1, z1 - 0.12, hw * 2, 1.1, 0.28, under);
    // Floor underside closing cap.
    mesh.quad([-hw, -1.0, z0], [hw, -1.0, z0], [hw, -1.0, z1], [-hw, -1.0, z1], under, [0, -1, 0]);
  };

  // Helper: turned lantern post with brass arm and warm glass lantern.
  const lanternPost = (x: number, z: number, height = 3.6, power = 1.0, radius = 11): void => {
    mesh.lathe(x, 0, z, [
      [0.24, 0], [0.24, 0.16], [0.16, 0.28], [0.11, 0.36], [0.09, height - 0.5], [0.14, height - 0.44], [0.08, height - 0.38], [0.07, height], [0, height + 0.12],
    ], iron, 10);
    const side = x > 0 ? -1 : 1;
    mesh.box(x + side * 0.24, height - 0.16, z, 0.52, 0.08, 0.08, brassDark);
    const lx = x + side * 0.44;
    mesh.lathe(lx, height - 0.58, z, [[0.04, 0], [0.17, 0.06], [0.19, 0.36], [0.24, 0.4], [0.05, 0.54], [0, 0.6]], brassDark, 8);
    mesh.box(lx, height - 0.48, z, 0.22, 0.28, 0.22, lanternGlass);
    lamps.push(glim(lx, height - 0.2, z, "#ffd896", power, radius));
  };

  // Diamond plaque lying flush on a vertical cylindrical surface at outward angle `a` (tangent-plane quad).
  const surfaceDiamond = (cx: number, cy: number, cz: number, a: number, radial: number, half: number, look: Look): void => {
    const [ox, oz] = [sin(a), cos(a)];
    const [tx, tz] = [cos(a), -sin(a)];
    const [px, pz] = [cx + ox * radial, cz + oz * radial];
    mesh.quad(
      [px, cy - half, pz],
      [px + tx * half, cy, pz + tz * half],
      [px, cy + half, pz],
      [px - tx * half, cy, pz - tz * half],
      look, [ox, 0, oz],
    );
  };

  // Helper: fluted stone colonnade pier with cream plinth, crimson ribbon, gilt plaque and carved capital.
  const pier = (x: number, z: number, r: number, h: number, ornate = true): void => {
    const capH = Math.min(0.78, h * 0.12);
    const baseH = Math.min(0.68, h * 0.1);
    const shaftTop = h - capH;
    const shaft0 = baseH - 0.04;
    const shaftR = r * 0.84;
    // Stepped cream plinth, torus moulding, and brass collar.
    mesh.lathe(x, 0, z, [
      [r * 1.18, 0], [r * 1.18, baseH * 0.32], [r * 1.08, baseH * 0.42], [r * 1.08, baseH * 0.56],
      [r * 1.0, baseH * 0.66], [r * 1.02, baseH * 0.78], [r * 0.92, baseH * 0.88], [shaftR, baseH],
    ], { ...plasterCream, map: FINE_STROKES }, 14);
    mesh.lathe(x, baseH - 0.02, z, [
      [shaftR * 0.99, 0], [shaftR * 1.05, 0.03], [shaftR * 1.05, 0.09], [shaftR * 0.99, 0.12],
    ], brass, 14);
    // Recessed darker shaft core with raised fluted ribs.
    mesh.lathe(x, shaft0, z, [
      [shaftR, 0], [shaftR * 0.96, (shaftTop - shaft0) * 0.5], [shaftR * 0.92, shaftTop - shaft0],
    ], { ...floorDark, map: FINE_STROKES }, 14);
    const flutes = ornate ? 12 : 8;
    for (let k = 0; k < flutes; k++) {
      const a = (k / flutes) * PI * 2 + PI / flutes;
      mesh.bar(
        [x + sin(a) * shaftR * 0.99, shaft0 + 0.16, z + cos(a) * shaftR * 0.99],
        [x + sin(a) * shaftR * 0.95, shaftTop - 0.12, z + cos(a) * shaftR * 0.95],
        0.04, floorMid, 4,
      );
    }
    // Crimson ribbon, gilded trims, and diamond plaque facing the walkway.
    const ribbonH = Math.min(0.36, h * 0.08);
    const ribbonY = Math.max(baseH + 0.35, Math.min(shaftTop - ribbonH - 0.9, 2.05));
    if (ornate) {
      mesh.lathe(x, ribbonY - 0.04, z, [[shaftR * 0.99, 0], [shaftR * 1.03, 0.02], [shaftR * 1.03, 0.04]], brass, 14);
      mesh.lathe(x, ribbonY, z, [
        [shaftR * 1.0, 0], [shaftR * 1.06, 0.02], [shaftR * 1.06, ribbonH - 0.02], [shaftR * 1.0, ribbonH],
      ], { ...velvet, map: FINE_STROKES }, 14);
      mesh.lathe(x, ribbonY + ribbonH, z, [[shaftR * 1.03, 0], [shaftR * 1.03, 0.02], [shaftR * 0.99, 0.04]], brass, 14);
      surfaceDiamond(x, ribbonY + ribbonH / 2, z, Math.atan2(-x, 0), shaftR * 1.08, 0.15, goldGlow);
    }
    // Stacked drum seams along the shaft.
    for (let sy = baseH + 1.15; sy < shaftTop - 0.9; sy += 1.55) {
      if (ornate && Math.abs(sy - (ribbonY + ribbonH / 2)) < 0.55) continue;
      mesh.lathe(x, sy, z, [
        [shaftR * 0.93, 0], [shaftR * 1.01, 0.03], [shaftR * 0.98, 0.07], [shaftR * 0.93, 0.1],
      ], { ...floorMid, map: FINE_STROKES }, 14);
    }
    // Gilded necking ring, flared cream echinus and square abacus with gilded cap.
    mesh.lathe(x, shaftTop - 0.12, z, [
      [shaftR * 0.96, 0], [shaftR * 1.05, 0.03], [shaftR * 1.05, 0.07], [shaftR * 0.95, 0.1],
    ], brass, 14);
    mesh.lathe(x, shaftTop, z, [
      [shaftR * 0.94, 0], [shaftR * 1.02, capH * 0.26], [r * 1.1, capH * 0.54], [r * 1.18, capH * 0.78],
      [r * 1.18, capH * 0.88], [r * 1.06, capH * 0.92],
    ], { ...plasterCream, map: FINE_STROKES }, 14);
    const abacusH = Math.max(0.06, capH * 0.18 - 0.04);
    mesh.turnedBox(x, h - capH * 0.18, z, r * 2.46, abacusH, r * 2.46, Math.atan2(x, z), { ...plasterCream, map: FINE_STROKES });
    mesh.turnedBox(x, h - 0.04, z, r * 1.24, 0.04, r * 1.24, Math.atan2(x, z) + PI / 4, goldGlow);
  };

  // Riveted lattice gantry: twin iron chords joined by brass-braced rungs, a brass-capped foot plinth, top gusset,
  // layered girder crosshead with gold rivet studs, bearing drum, and hanging velvet tassels.
  const trussLeg = (side: number, z: number, footX: number, topX: number, topY: number, chordR: number, braceR: number, depth: number, plinth: number): void => {
    const footY = plinth * 0.54 + 0.2;
    const chord = (k: number, dz: number): Vec3 => [
      mix(footX, topX, k) * side, mix(footY, topY, k), mix(z + dz, z + dz * 0.42, k),
    ];
    for (const dz of [-depth, depth]) mesh.bar(chord(0, dz), chord(1, dz), chordR, iron, 6);
    const bays = Math.max(4, Math.round((topY - footY) / 1.05));
    for (let i = 0; i <= bays; i++) {
      const k = i / bays;
      const [a, b] = [chord(k, -depth), chord(k, depth)];
      mesh.bar(a, b, braceR, iron, 4);
      if (i === bays) break;
      const k2 = (i + 1) / bays;
      const [c, d] = [chord(k2, -depth), chord(k2, depth)];
      mesh.bar(a, d, braceR * 0.85, brassDark, 4);
      mesh.bar(b, c, braceR * 0.85, brassDark, 4);
    }
    // Foot pedestal, brass collar, and bracket tying it into the deck curb.
    mesh.box(side * footX, 0, z, plinth, plinth * 0.42, plinth, curb);
    mesh.box(side * footX, plinth * 0.42, z, plinth * 0.84, 0.12, plinth * 0.84, brassDark);
    mesh.box(side * footX, plinth * 0.42 + 0.12, z, plinth * 0.64, 0.08, plinth * 0.64, brass);
    mesh.box(side * (footX - plinth * 0.55), 0.1, z, plinth * 0.9, 0.16, plinth * 0.5, iron);
    // Top gusset joining the chords under the crosshead.
    mesh.box(side * topX, topY - 0.12, z, 0.5, 0.32, depth * 2 + 0.34, brassDark);
  };
  const crosshead = (z: number, pivotY: number, halfW: number, thick: number, drumR: number): void => {
    // Iron girder core with brass flanges and rows of gold rivet studs.
    mesh.box(0, pivotY + 0.22, z, halfW * 2, 0.36, thick, iron);
    mesh.box(0, pivotY + 0.14, z, halfW * 2 + 0.24, 0.1, thick + 0.16, brass);
    mesh.box(0, pivotY + 0.58, z, halfW * 2 + 0.24, 0.12, thick + 0.16, brass);
    const studs = Math.max(5, Math.round((halfW * 2) / 0.85));
    for (let i = 0; i <= studs; i++) {
      const sx = mix(-halfW + 0.35, halfW - 0.35, i / studs);
      for (const dz of [-1, 1]) mesh.box(sx, pivotY + 0.34, z + dz * (thick * 0.5 + 0.02), 0.08, 0.08, 0.05, goldGlow);
    }
    // End brackets with brass ferrules and hanging crimson velvet tassels.
    for (const side of [-1, 1]) {
      const ex = side * (halfW + 0.18);
      mesh.box(ex, pivotY + 0.06, z, 0.24, 0.66, thick + 0.2, brassDark);
      mesh.box(ex, pivotY + 0.72, z, 0.36, 0.14, thick + 0.32, brass);
      for (const dz of [-thick * 0.3, thick * 0.3]) {
        mesh.lathe(ex, pivotY - 0.62, z + dz, [
          [0.03, 0], [0.09, 0.08], [0.12, 0.26], [0.08, 0.38], [0.11, 0.46], [0.11, 0.54], [0, 0.58],
        ], velvet, 8);
        mesh.lathe(ex, pivotY - 0.34, z + dz, [[0.1, 0], [0.13, 0.03], [0.13, 0.09], [0.1, 0.12]], brass, 8);
      }
    }
    // Layered clockwork bearing drum around the pivot.
    mesh.lathe(0, pivotY - drumR * 0.72, z, [
      [drumR * 0.42, 0], [drumR * 0.74, drumR * 0.16], [drumR, drumR * 0.38],
      [drumR, drumR * 0.78], [drumR * 0.74, drumR], [drumR * 0.42, drumR * 1.18], [0, drumR * 1.22],
    ], brassDark, 12);
    mesh.lathe(0, pivotY - drumR * 0.18, z, [
      [drumR * 1.04, 0], [drumR * 1.13, 0.04], [drumR * 1.13, 0.12], [drumR * 1.04, 0.16],
    ], brass, 12);
  };
  const laneMarker = (z: number, halfW: number, depth: number): void => {
    mesh.box(0, 0.006, z, halfW * 2, 0.014, depth, iron);
    const count = Math.max(3, Math.floor((halfW * 2) / 1.05));
    for (let i = 0; i < count; i++) {
      const sx = mix(-halfW + 0.55, halfW - 0.55, i / (count - 1));
      mesh.box(sx, 0.018, z, 0.52, 0.012, depth * 0.42, emberLine);
    }
  };

  /** Moves whatever `draw` adds to the mesh: these pieces are drawn around x = 0, z = 0. */
  const shifted = (place: Matrix4, draw: () => void): void => {
    const start = mesh.data.length;
    draw();
    const [p, n] = [new Vector3(), new Vector3()];
    const { data } = mesh;
    for (let i = start; i < data.length; i += STRIDE) {
      p.set(data[i]!, data[i + 1]!, data[i + 2]!).applyMatrix4(place);
      n.set(data[i + 3]!, data[i + 4]!, data[i + 5]!).transformDirection(place);
      [data[i], data[i + 1], data[i + 2], data[i + 3], data[i + 4], data[i + 5]] = [p.x, p.y, p.z, n.x, n.y, n.z];
    }
  };

  // ---------- The gantries over the Pendulum Walk ----------
  for (const plan of PENDULUMS.slice(0, 3)) {
    shifted(new Matrix4().makeRotationY(plan.turn).setPosition(plan.x, plan.y, plan.z), () => {
      for (const side of [-1, 1]) trussLeg(side, 0, 3.95, 2.15, plan.pivot + 0.42, 0.11, 0.055, 0.17, 0.96);
      crosshead(0, plan.pivot, 2.95, 0.44, 0.44);
      laneMarker(0, 3.1, 0.56);
    });
    lamps.push(glim(plan.x, plan.y + 4.4, plan.z, "#ffaa70", 0.9, 10));
  }

  // ---------- The mask flats ----------
  // Four carved theatre wing flats (match `WINGS` in `midnight-plan.ts`): gilded arch framing a midnight niche with a
  // painted Venetian mask, feather crown, corner pilasters, dentil cornice and stepped plinth.
  const wingNight: Look = { color: hex("#162347"), skin: Skin.plaster, id: mesh.freshId(), map: FINE_STROKES };
  const wingIvory: Look = { color: hex("#e9ddc4"), skin: Skin.plaster, id: mesh.freshId(), map: FINE_STROKES };
  const wingIvoryShade: Look = { color: hex("#c4ae87"), skin: Skin.plaster, id: mesh.freshId(), map: FINE_STROKES };
  const maskRed: Look = { color: hex("#b0233d"), skin: Skin.plaster, id: mesh.freshId(), map: FINE_STROKES };
  const maskDark: Look = { color: hex("#12182e"), skin: Skin.plaster, id: mesh.freshId(), map: FINE_STROKES };
  type WingSpec = (typeof WINGS)[number];
  const wingPoint = (w: WingSpec, s: number, lx: number, ly: number, zOff: number): Vec3 => [w.x + lx, ly, w.z + s * (w.hd + zOff)];
  // Points are CCW as seen from +z; reversed for the -z face so the relief shows on both sides.
  const wingQuad = (w: WingSpec, s: number, p: readonly [number, number][], zOff: number, look: Look): void => {
    const [a, b, c, d] = p.map(([lx, ly]) => wingPoint(w, s, lx, ly, zOff)) as [Vec3, Vec3, Vec3, Vec3];
    if (s > 0) mesh.quad(a, b, c, d, look, [0, 0, 1]);
    else mesh.quad(d, c, b, a, look, [0, 0, -1]);
  };
  const wingRect = (w: WingSpec, s: number, x0: number, x1: number, y0: number, y1: number, zOff: number, look: Look): void =>
    wingQuad(w, s, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], zOff, look);
  const wingTri = (w: WingSpec, s: number, p: readonly [number, number][], zOff: number, look: Look): void => {
    const [a, b, c] = p.map(([lx, ly]) => wingPoint(w, s, lx, ly, zOff)) as [Vec3, Vec3, Vec3];
    const n: Vec3 = [0, 0, s];
    if (s > 0) mesh.tri(a, b, c, n, n, n, look);
    else mesh.tri(c, b, a, n, n, n, look);
  };
  const wingDiamond = (w: WingSpec, s: number, cx: number, cy: number, r: number, zOff: number, look: Look): void =>
    wingQuad(w, s, [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], zOff, look);
  const wingFan = (w: WingSpec, s: number, cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, zOff: number, look: Look, segs = 16): void => {
    const c = wingPoint(w, s, cx, cy, zOff);
    const n: Vec3 = [0, 0, s];
    const p = (a: number): Vec3 => wingPoint(w, s, cx + cos(a) * rx, cy + sin(a) * ry, zOff);
    for (let i = 0; i < segs; i++) {
      const [ta, tb] = [mix(a0, a1, i / segs), mix(a0, a1, (i + 1) / segs)];
      if (s > 0) mesh.tri(c, p(ta), p(tb), n, n, n, look);
      else mesh.tri(c, p(tb), p(ta), n, n, n, look);
    }
  };
  const wingEllipse = (w: WingSpec, s: number, cx: number, cy: number, rx: number, ry: number, zOff: number, look: Look, rot = 0, segs = 16): void => {
    const c = wingPoint(w, s, cx, cy, zOff);
    const n: Vec3 = [0, 0, s];
    const [cr, sr] = [cos(rot), sin(rot)];
    const p = (a: number): Vec3 => {
      const [u, v] = [cos(a) * rx, sin(a) * ry];
      return wingPoint(w, s, cx + u * cr - v * sr, cy + u * sr + v * cr, zOff);
    };
    for (let i = 0; i < segs; i++) {
      const [ta, tb] = [(i / segs) * PI * 2, ((i + 1) / segs) * PI * 2];
      if (s > 0) mesh.tri(c, p(ta), p(tb), n, n, n, look);
      else mesh.tri(c, p(tb), p(ta), n, n, n, look);
    }
  };
  const wingArc = (w: WingSpec, s: number, cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, zOff: number, look: Look, segs = 12): void => {
    const n: Vec3 = [0, 0, s];
    const p = (a: number, r: number): Vec3 => wingPoint(w, s, cx + cos(a) * r, cy + sin(a) * r, zOff);
    for (let i = 0; i < segs; i++) {
      const [ta, tb] = [mix(a0, a1, i / segs), mix(a0, a1, (i + 1) / segs)];
      const [i0, o0, i1, o1] = [p(ta, r0), p(ta, r1), p(tb, r0), p(tb, r1)];
      if (s > 0) mesh.quad(i0, o0, o1, i1, look, n);
      else {
        const tri = (a: Vec3, b: Vec3, c: Vec3): void => mesh.tri(a, b, c, n, n, n, look);
        tri(i1, o1, o0);
        tri(i1, o0, i0);
      }
    }
  };
  const wingStroke = (w: WingSpec, s: number, x0: number, y0: number, x1: number, y1: number, wide: number, zOff: number, look: Look): void => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const long = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / long) * (wide / 2), (dx / long) * (wide / 2)];
    wingQuad(w, s, [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]], zOff, look);
  };
  let maskVariant = 0;
  for (const w of WINGS) {
    const variant = maskVariant++ % 2;
    const start = mesh.data.length;
    const [crack, tear] = [variant ? 1 : -1, variant ? -1 : 1];
    mesh.box(w.x, 0, w.z, w.hw * 2, w.high, w.hd * 2, velvetDark);
    // Wrapping corner pilasters with gilded base and capital blocks.
    for (const sx of [-1, 1] as const) {
      mesh.box(w.x + sx * (w.hw - 0.11), 0.44, w.z, 0.26, 3.5, w.hd * 2 + 0.2, plasterCream);
      mesh.box(w.x + sx * (w.hw - 0.11), 0.3, w.z, 0.36, 0.14, w.hd * 2 + 0.28, brass);
      mesh.box(w.x + sx * (w.hw - 0.11), 3.94, w.z, 0.36, 0.14, w.hd * 2 + 0.28, brass);
    }
    // Stepped plinth, dark cornice and gilded crown.
    mesh.box(w.x, 0, w.z, w.hw * 2 + 0.2, 0.36, w.hd * 2 + 0.22, woodDark);
    mesh.box(w.x, 0.36, w.z, w.hw * 2 + 0.1, 0.08, w.hd * 2 + 0.16, brass);
    mesh.box(w.x, 4.04, w.z, w.hw * 2 + 0.12, 0.3, w.hd * 2 + 0.24, woodDark);
    mesh.box(w.x, 4.34, w.z, w.hw * 2 + 0.28, 0.2, w.hd * 2 + 0.36, brass);
    for (const s of [-1, 1] as const) {
      for (let d = -3; d <= 3; d++) mesh.box(w.x + d * 0.44, 3.94, w.z + s * (w.hd + 0.12), 0.2, 0.12, 0.12, plasterCream);
      wingDiamond(w, s, 0, 4.22, 0.2, 0.21, goldGlow);
      // Arched plaster surround and deep midnight niche.
      wingRect(w, s, -1.42, 1.42, 0.62, 2.42, 0.03, plasterCream);
      wingFan(w, s, 0, 2.42, 1.42, 1.42, 0, PI, 0.03, plasterCream, 18);
      wingRect(w, s, -1.16, 1.16, 0.86, 2.42, 0.055, wingNight);
      wingFan(w, s, 0, 2.42, 1.16, 1.16, 0, PI, 0.055, wingNight, 18);
      // Gilded arch moulding, jambs, sill and keystone.
      wingArc(w, s, 0, 2.42, 1.17, 1.39, 0, PI, 0.085, brass, 20);
      wingRect(w, s, -1.38, -1.17, 0.86, 2.42, 0.085, brass);
      wingRect(w, s, 1.17, 1.38, 0.86, 2.42, 0.085, brass);
      wingRect(w, s, -1.42, 1.42, 0.62, 0.86, 0.085, brassDark);
      wingRect(w, s, -0.22, 0.22, 3.6, 3.92, 0.1, brass);
      wingDiamond(w, s, 0, 3.76, 0.13, 0.125, goldGlow);
      // Stars scattered in the midnight niche.
      for (const [sx, sy, sr] of [
        [-0.92, 2.95, 0.055], [0.88, 3.02, 0.06], [-0.58, 3.28, 0.045], [0.62, 3.34, 0.05], [-0.95, 2.08, 0.05],
        [0.96, 2.15, 0.045], [-0.62, 1.08, 0.05], [0.66, 1.02, 0.055], [0, 3.44, 0.055],
      ] as const) wingDiamond(w, s, sx, sy, sr, 0.075, goldGlow);
      // Gilded feather crown radiating above the mask.
      for (const [ang, len] of [[-0.78, 0.52], [-0.4, 0.62], [0, 0.72], [0.4, 0.62], [0.78, 0.52]] as const) {
        const [dx, dy] = [sin(ang), cos(ang)];
        const [nx, ny] = [dy, -dx];
        const [bx, by] = [dx * 0.05, 2.82];
        const [mx, my] = [bx + dx * len * 0.44, by + dy * len * 0.44];
        const wdt = Math.abs(ang) < 0.1 ? 0.125 : 0.095;
        wingQuad(w, s, [
          [bx, by], [mx + nx * wdt, my + ny * wdt], [bx + dx * len, by + dy * len], [mx - nx * wdt, my - ny * wdt],
        ], 0.07, Math.abs(ang) > 0.1 ? goldGlow : brass);
      }
      // Layered Venetian mask: shadow rim, ivory face, hollow sockets, long nose, and a grim stitched or wailing mouth.
      wingEllipse(w, s, 0, 2.08, 0.64, 0.85, 0.06, velvetDark, 0, 20);
      wingEllipse(w, s, 0, 2.08, 0.55, 0.76, 0.085, wingIvory, 0, 20);
      // Asymmetric sockets, one a little higher and wider, with pinprick gold eyes deep inside.
      wingEllipse(w, s, -0.23, 2.2 + (variant ? 0.02 : 0), variant ? 0.18 : 0.21, 0.11, 0.105, maskDark, -0.3, 14);
      wingEllipse(w, s, 0.23, 2.24 - (variant ? 0.02 : 0), variant ? 0.16 : 0.19, 0.1, 0.105, maskDark, 0.24, 14);
      wingEllipse(w, s, -0.21 + (variant ? 0.025 : -0.02), 2.2 + (variant ? 0.02 : 0), 0.03, 0.032, 0.112, goldGlow, 0, 8);
      wingEllipse(w, s, 0.21 + (variant ? -0.02 : 0.025), 2.24 - (variant ? 0.02 : 0), 0.03, 0.032, 0.112, goldGlow, 0, 8);
      // Brows slope down towards the nose, making the mask stern rather than welcoming.
      wingStroke(w, s, -0.44, 2.39, -0.06, 2.3, 0.042, 0.108, maskDark);
      wingStroke(w, s, 0.06, 2.3, 0.44, 2.41, 0.042, 0.108, maskDark);
      // Long sharpened nose, with a shadow down one side.
      wingTri(w, s, [[0, 2.32], [-0.075, 2.0], [0, 1.86]], 0.106, wingIvoryShade);
      wingTri(w, s, [[0, 2.32], [0, 1.86], [0.075, 2.0]], 0.106, wingIvory);
      wingStroke(w, s, 0.05, 2.14, 0.035, 1.9, 0.022, 0.108, maskDark);
      // A hairline crack across the temple, and one dark red tear from the opposite eye.
      wingStroke(w, s, crack * 0.37, 2.36, crack * 0.47, 2.19, 0.022, 0.112, maskDark);
      wingStroke(w, s, crack * 0.47, 2.19, crack * 0.4, 2.1, 0.018, 0.112, maskDark);
      wingStroke(w, s, tear * 0.31, 2.1, tear * 0.34, 1.88, 0.028, 0.106, maskRed);
      wingEllipse(w, s, tear * 0.345, 1.86, 0.035, 0.055, 0.107, maskRed, 0, 8);
      if (variant) {
        // Open, dark wail.
        wingEllipse(w, s, 0, 1.82, 0.12, 0.18, 0.105, maskDark, 0, 18);
        wingEllipse(w, s, 0, 1.8, 0.065, 0.105, 0.108, maskRed, 0, 12);
      } else {
        // Mouth sewn shut with red thread.
        wingStroke(w, s, -0.23, 1.83, -0.14, 1.86, 0.04, 0.106, maskDark);
        wingStroke(w, s, -0.14, 1.86, 0.14, 1.86, 0.04, 0.106, maskDark);
        wingStroke(w, s, 0.14, 1.85, 0.23, 1.82, 0.04, 0.106, maskDark);
        for (const x of [-0.11, 0, 0.11]) wingStroke(w, s, x, 1.8, x, 1.92, 0.022, 0.108, maskRed);
      }
      wingDiamond(w, s, 0, 2.62, 0.07, 0.11, goldGlow);
    }
    for (let i = start + 1; i < mesh.data.length; i += STRIDE) mesh.data[i]! += w.y;
    shades.push({ x: w.x, z: w.z, hw: w.hw, hd: w.hd, low: w.y, high: w.y + w.high });
  }
  // ---------- Part 4: The Bell Hall (z = -42 .. -13) ----------
  deck(HALL.z - HALL.hd, HALL.z + HALL.hd, HALL.hw, 2.5, 2.5, undefined, true);
  layHall(mesh);
  // Seamless apron bridge meeting the round clock face.
  deck(-16.4, -11.6, 3.9, 1.95, 1.6);
  // Structural piers (matching `PIERS`).
  for (const p of PIERS) pier(p.x, p.z, p.r, p.h);
  // Twin hanging bronze bells mounted on a strapped timber beam between the hall piers: each with a V-yoke hanger,
  // iron staple crown, flared lip, embossed waist bands, dark recessed mouth and swinging clapper.
  const bellBronze: Look = { color: hex("#b1833d"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const bellBronzeDark: Look = { color: hex("#65481f"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const bellBright: Look = { color: hex("#e6bc63"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const bellInner: Look = { color: hex("#241b12"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  for (const side of [-1, 1]) {
    mesh.box(side * 6.8, 6.2, -29, 0.52, 0.45, 15.0, woodDark);
    mesh.box(side * 6.8, 6.14, -36.62, 0.64, 0.57, 0.22, brass);
    mesh.box(side * 6.8, 6.14, -21.38, 0.64, 0.57, 0.22, brass);
    for (let sz = -35; sz <= -23; sz += 2.4) {
      mesh.box(side * 6.8, 6.16, sz, 0.6, 0.53, 0.14, iron);
      mesh.box(side * (6.8 + 0.31), 6.38, sz, 0.06, 0.08, 0.08, goldGlow);
    }
    for (const bz of [-33, -25]) {
      const bx = side * 5.2;
      const by = 3.88;
      // Forged iron V-yoke from the beam and staple loop gripping the bell crown.
      for (const dz of [-0.46, 0.46]) mesh.bar([side * 6.8, 6.16, bz + dz], [bx, 5.62, bz + dz * 0.26], 0.055, iron, 6);
      mesh.bar([bx, 5.62, bz - 0.12], [bx, 5.62, bz + 0.12], 0.05, iron, 6);
      for (const dz of [-0.1, 0.1]) mesh.bar([bx, 5.62, bz + dz], [bx, 5.5, bz + dz], 0.045, iron, 6);
      mesh.box(bx, 5.58, bz, 0.16, 0.08, 0.3, brassDark);
      // Bronze bell body: thick flared lip, curving waist and rounded shoulder.
      mesh.lathe(bx, by, bz, [
        [0.86, 0], [0.92, 0.06], [0.92, 0.16], [0.84, 0.26], [0.74, 0.42], [0.63, 0.62],
        [0.53, 0.86], [0.45, 1.08], [0.38, 1.24], [0.31, 1.36], [0.24, 1.44], [0.2, 1.52],
        [0.14, 1.58], [0, 1.62],
      ], bellBronze, 16);
      // Dark recessed interior mouth nested just above the lip so the bell reads hollow from below.
      mesh.lathe(bx, by + 0.2, bz, [[0, 0.16], [0.22, 0.11], [0.55, 0.04], [0.84, 0]], bellInner, 14);
      // Raised gilded lip, waist, shoulder and crown bands.
      mesh.lathe(bx, by + 0.01, bz, [[0.93, 0], [0.96, 0.04], [0.96, 0.12], [0.92, 0.18]], bellBright, 16);
      mesh.lathe(bx, by + 0.7, bz, [[0.57, 0], [0.62, 0.04], [0.62, 0.12], [0.57, 0.16]], bellBronzeDark, 16);
      mesh.lathe(bx, by + 0.72, bz, [[0.6, 0], [0.64, 0.03], [0.64, 0.06], [0.6, 0.09]], bellBright, 16);
      mesh.lathe(bx, by + 1.2, bz, [[0.4, 0], [0.44, 0.03], [0.44, 0.09], [0.4, 0.12]], bellBronzeDark, 16);
      mesh.lathe(bx, by + 1.42, bz, [[0.26, 0], [0.3, 0.03], [0.26, 0.07]], bellBright, 14);
      mesh.lathe(bx, by + 1.58, bz, [[0.16, 0], [0.23, 0.05], [0.16, 0.11], [0.12, 0.18], [0, 0.22]], brass, 12);
      // Embossed diamond maker's bosses conforming to the bell's taper (top leans inward with the bowl).
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * PI * 2 + PI / 4;
        const [ox, oz] = [sin(a), cos(a)];
        const [tx, tz] = [cos(a), -sin(a)];
        const boss = (h: number, rad: number, side: number): [number, number, number] => [
          bx + ox * rad + tx * side, by + h, bz + oz * rad + tz * side,
        ];
        mesh.quad(
          boss(0.36, 0.795, 0),
          boss(0.45, 0.748, 0.095),
          boss(0.54, 0.7, 0),
          boss(0.45, 0.748, -0.095),
          brassDark, [ox, 0, oz],
        );
      }
      // Swinging clapper hanging clear beneath the lip.
      mesh.bar([bx, by + 0.76, bz], [bx, by + 0.05, bz], 0.045, iron, 6);
      mesh.lathe(bx, by - 0.33, bz, [[0.02, 0], [0.1, 0.04], [0.17, 0.14], [0.17, 0.24], [0.1, 0.33], [0.02, 0.37]], bellBronzeDark, 10);
      lamps.push(glim(bx, by + 0.95, bz, "#ffd27a", 0.5, 6));
    }
    lamps.push(glim(side * 5.0, 4.2, -29, "#ffd182", 1.15, 13));
  }
  // Wide hall pendulum gantry (`pendulum-3` at z = -29): scaled-up lattice truss and clockwork bearing drum.
  const hallPend = PENDULUMS[3]!;
  for (const side of [-1, 1]) trussLeg(side, hallPend.z, 7.2, 6.0, hallPend.pivot + 0.42, 0.17, 0.075, 0.27, 1.28);
  crosshead(hallPend.z, hallPend.pivot, 7.75, 0.58, 0.62);
  laneMarker(hallPend.z, 6.6, 0.72);
  // Grand Brass Portcullis Arch at z = -14.2 framing the round clock-face arena.
  mesh.box(0, 6.3, -14.2, 10.6, 0.95, 1.25, woodDark);
  mesh.box(0, 7.25, -14.2, 11.2, 0.34, 1.55, brass);
  mesh.box(0, 5.95, -14.2, 8.6, 0.26, 0.95, brassDark);
  mesh.lathe(0, 7.55, -14.4, [[0.72, 0], [0.82, 0.5], [0.46, 0.95], [0, 1.25]], goldGlow, 12);
  lanternPost(-5.2, -16.5, 3.8, 1.2, 13);
  lanternPost(5.2, -16.5, 3.8, 1.2, 13);
  lamps.push(glim(0, 5.4, -15.5, "#ffd994", 1.2, 14));

  // ---------- Part 5: The Clock-Face Arena (`(0, 0, 0)`, exact `scripts/arena/floor.ts`) ----------
  const rings = [0, 1.6, 3.4, 5.4, 7.6, 9.8, 12, ARENA_RADIUS];
  for (let ring = 0; ring < rings.length - 1; ring++) {
    const [near, far] = [rings[ring]!, rings[ring + 1]!];
    const count = 12 * (ring < 2 ? 1 : ring < 5 ? 2 : 3);
    for (let i = 0; i < count; i++) {
      const [a, b] = [(i / count) * PI * 2, ((i + 1) / count) * PI * 2];
      const look = stones[Math.floor(next() * stones.length)]!;
      const cuts = PARTS / count;
      for (let k = 0; k < cuts; k++) slab(mesh, [mix(a, b, k / cuts), mix(a, b, (k + 1) / cuts)], [near, far], 0, look);
    }
  }
  // Twelve glowing golden hour ticks around the clock face.
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * PI * 2;
    const half = i % 3 ? 0.008 : 0.018;
    slab(mesh, [turn - half, turn + half], [i % 3 ? 12.5 : 11.9, 13.3], 0.012, goldGlow);
  }
  // Rim curb and hanging underside around the floating clock face (leave the apron entrance open).
  for (let i = 0; i < PARTS; i++) {
    const [a, b] = [(i / PARTS) * PI * 2, ((i + 1) / PARTS) * PI * 2];
    const [near, far, top] = [ARENA_RADIUS - 0.25, ARENA_RADIUS + 0.25, 0.22];
    const middle = (a + b) / 2;
    const atEntry = cos(middle) < 0 && Math.abs(sin(middle) * ARENA_RADIUS) <= 3.95;
    if (!atEntry) {
      slab(mesh, [a, b], [near, far], top, curb);
      mesh.quad(ringAt(b, near, 0), ringAt(a, near, 0), ringAt(a, near, top), ringAt(b, near, top), curb, [-sin(middle), 0, -cos(middle)]);
    }
    const deep = -1.4 - next() * 1.6;
    mesh.quad(ringAt(a, far, deep), ringAt(b, far, deep), ringAt(b, far, atEntry ? 0 : top), ringAt(a, far, atEntry ? 0 : top), under, [sin(middle), 0, cos(middle)]);
  }
  // Five carved stone cover pillars (`POSTS` in `src/arena/place.ts`): plinth, fluted shaft, crimson ribbon, gilded
  // diamond plaque facing the dial, and a flared capital with square abacus.
  const pillarStone: Look = { color: hex("#7883a2"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  const pillarTop: Look = { color: hex("#9ca6c4"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  const pillarGroove: Look = { color: hex("#57617f"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  const pillarRib: Look = { color: hex("#a9b3d1"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  for (const { x, z, r, h } of ARENA_POSTS) {
    const tall = h > 2;
    const capH = Math.min(0.42, h * 0.24);
    const baseH = Math.min(0.48, h * 0.34);
    const shaftTop = h - capH;
    const shaft0 = baseH - 0.02;
    const shaftR = r * 0.86;
    // Plinth, torus moulding, and base collar.
    mesh.lathe(x, 0, z, [
      [r * 1.16, 0], [r * 1.16, baseH * 0.3], [r * 1.06, baseH * 0.4],
      [r * 1.06, baseH * 0.54], [r * 0.98, baseH * 0.66], [r * 1.0, baseH * 0.78],
      [r * 0.9, baseH * 0.88], [shaftR, baseH],
    ], pillarStone, 16);
    // Deep-shadowed shaft core so the fluted ribs catch the light.
    mesh.lathe(x, shaft0, z, [
      [shaftR, 0], [shaftR * 0.975, (shaftTop - shaft0) * 0.5], [shaftR * 0.94, shaftTop - shaft0],
    ], pillarGroove, 16);
    // Twelve fluted ribs around the shaft.
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * PI * 2 + PI / 12;
      mesh.bar(
        [x + sin(a) * shaftR * 0.99, shaft0 + 0.04, z + cos(a) * shaftR * 0.99],
        [x + sin(a) * shaftR * 0.955, shaftTop - 0.03, z + cos(a) * shaftR * 0.955],
        0.04, pillarRib, 4,
      );
    }
    // Stacked masonry drum seams on the tall pillars.
    if (tall) {
      for (const sy of [0.95, 2.02, 2.46]) {
        if (sy > shaftTop - 0.3) continue;
        mesh.lathe(x, sy, z, [
          [shaftR * 0.96, 0], [shaftR * 1.03, 0.025], [shaftR * 1.0, 0.055], [shaftR * 0.96, 0.08],
        ], pillarStone, 16);
      }
    }
    // Crimson velvet ribbon with gilded trim bands.
    const ribbonY = tall ? 1.5 : baseH + 0.14;
    const ribbonH = tall ? 0.3 : 0.24;
    mesh.lathe(x, ribbonY - 0.03, z, [[shaftR * 0.99, 0], [shaftR * 1.03, 0.015], [shaftR * 1.03, 0.03]], brass, 16);
    mesh.lathe(x, ribbonY, z, [
      [shaftR * 1.0, 0], [shaftR * 1.06, 0.015], [shaftR * 1.06, ribbonH - 0.015], [shaftR * 1.0, ribbonH],
    ], { ...velvet, map: FINE_STROKES }, 16);
    mesh.lathe(x, ribbonY + ribbonH, z, [[shaftR * 1.03, 0], [shaftR * 1.03, 0.015], [shaftR * 0.99, 0.03]], brass, 16);
    // Gilded diamond plaque lying flush on the face toward the dial.
    surfaceDiamond(x, ribbonY + ribbonH / 2, z, Math.atan2(-x, -z), shaftR * 1.075, 0.15, goldGlow);
    // Gilded necking ring, flared echinus, and square abacus.
    mesh.lathe(x, shaftTop - 0.08, z, [
      [shaftR * 0.96, 0], [shaftR * 1.05, 0.025], [shaftR * 1.05, 0.055], [shaftR * 0.95, 0.08],
    ], brass, 16);
    mesh.lathe(x, shaftTop, z, [
      [shaftR * 0.94, 0], [shaftR * 1.02, capH * 0.28], [r * 1.1, capH * 0.55],
      [r * 1.17, capH * 0.78], [r * 1.17, capH * 0.88], [r * 1.08, capH * 0.92],
    ], pillarTop, 16);
    const abacusH = capH * 0.16 - 0.035;
    mesh.turnedBox(x, h - capH * 0.16, z, r * 2.42, abacusH, r * 2.42, Math.atan2(x, z), pillarTop);
    mesh.turnedBox(x, h - 0.035, z, r * 1.12, 0.035, r * 1.12, Math.atan2(x, z) + PI / 4, goldGlow);
  }
  // Arena overhead warm lamp ring (matches `scripts/arena/floor.ts`).
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = ringAt((i / 6) * PI * 2 + 0.26, 10.5, 4.2);
    lamps.push(glim(x, y, z, "#ffd9a0", 0.85, 12));
  }
  // Soft center key light for the opening walk-on.
  lamps.push(glim(0, 5.2, -4, "#ffe0aa", 0.65, 11));
  // Subtle underside brass rim framing the clock face as a giant floating dial.
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2;
    const b = ((i + 1) / 24) * PI * 2;
    mesh.bar(ringAt(a, ARENA_RADIUS + 0.35, -0.35), ringAt(b, ARENA_RADIUS + 0.35, -0.35), 0.12, floorDark);
  }

  // Everything before the hall is a room of its own.
  const site: Site = { mesh, lamps, next: random(91) };
  for (const put of [buildTheatre, buildWalk, buildBench, buildGallery, buildCarousel, buildStation, buildShop, buildHouse, buildWorks, buildSea, buildCellar, buildCrosses, buildDolls, buildQuay, buildNight]) put(site);
  // The storeys of the light: sea and cellar, the way from theatre to carousel with the ground floor of the house, the works, the crosses.
  return { mesh, lamps: lamps.map((lamp) => (lamp.y > 6.4 && lamp.y < 14 && lamp.x < 45 ? { ...lamp, y: 6.4 } : lamp)), shades, bounds: [-56, 120, -160, 24], storeys: { from: -9.2, each: 8, count: 4 } };
}
