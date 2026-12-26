import { DOCK, MOORING, MOORINGS, SCOW, SPINE, STRIPS } from "../../../src/levels/places/bridge-dock";
import { GIRDER, HUB } from "../../../src/levels/places/bridge-plan";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { girder, laced, lanternHead, P, planks, railing, strut, stuffOf, tones } from "./bridge-iron";
import { flat, type Site } from "./bridge-road";

/** Where the Leviathan is beached: the landing in the strips into which it tears, the scow, the drained dock with its lock; and the girder over the two lamps. */

const Z = HUB.z;
const FAR = -1;
const HALF = 7;
/** Below this nobody sees anything, not even in the scene that bares the river. */
const BED = -6;
const { x0, x1, z0, z1, y: LOW, coping, thick, sill, door } = DOCK;
/** Where the lock gate hangs until it falls, above the sill. */
export const HANGS = 4.1;
export const LOCK = { x: SCOW.x, z: z0 - 0.25, wide: door * 2, high: coping + 1.2 - sill } as const;

// ---------- The landing ----------

/** Iron bollards as thick as a man, with turns of rope: along x and z from the middle of the landing. */
const BOLLARDS = [[75, -4.4], [75.5, 4.6], [86.8, -1.9], [88, 2.4]] as const;
/** One strip of the landing around its own middle; its y = 0 is where he walks. */
export function stripMesh(n: number): PaintMesh {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  const { from, to } = STRIPS[n]!;
  const [middle, hw] = [(from + to) / 2, (to - from) / 2];
  planks(mesh, stuff, -hw, hw, -HALF, HALF, 0.018, "z", { wide: 0.46, thick: 0.12, seed: 9 + n, ragged: 0.05 });
  // Iron straps across the planks.
  for (const z of [-4.6, 0, 4.6]) mesh.box(0, 0.012, z, hw * 2 - 0.04, 0.016, 0.16, stuff.dark(z + 5), "b");
  for (const s of [-1, 1]) {
    girder(mesh, [-hw, -0.42, s * (HALF + 0.16)], [hw + (n === 4 ? 0.3 : 0), -0.42, s * (HALF + 0.16)], 0.3, 0.76, stuff.iron, s);
    for (let x = 69.4; x < 93; x += 2.3) {
      const [a, b] = [Math.max(from, x - 0.1), Math.min(to, x + 1.6)];
      if (b - a > 0.2) mesh.box((a + b) / 2 - middle, -0.1, s * (HALF + 0.17), b - a, 0.26, 0.24, stuff.plank(x * 3), "b");
    }
  }
  // What carried it, for whoever sees it from below as it tips.
  for (const z of [-5.5, -2, 2, 5.5]) girder(mesh, [-hw + 0.05, -0.33, z], [hw - 0.05, -0.33, z], 0.24, 0.42, stuff.rust, n + z);
  for (const [end, x] of [[0, -hw - 0.12], [4, hw + 0.16]] as const) if (n === end) {
    for (const [a, b] of n ? [[-HALF, HALF]] as const : [[-HALF, -3.6], [3.6, HALF]] as const) {
      girder(mesh, [x, -0.42, a], [x, -0.42, b], 0.3, 0.76, stuff.iron, 2);
      for (let z = a; z < b - 0.4; z += 2.3) mesh.box(x, -0.1, (z + Math.min(b, z + 1.7)) / 2 + 0.05, 0.24, 0.26, Math.min(b, z + 1.7) - z, stuff.plank(z * 3), "b");
    }
  }
  for (const [at, z] of BOLLARDS) if (at > from && at < to) {
    const x = at - middle;
    mesh.lathe(x, 0, z, [[0.62, 0], [0.62, 0.1], [0.5, 0.16], [0.42, 0.3], [0.4, 1.05], [0.52, 1.2], [0.56, 1.34], [0.46, 1.5], [0, 1.58]], stuff.iron(Math.round(at)), 14);
    for (const [y, r] of [[0.42, 0.47], [0.53, 0.48], [0.64, 0.465]] as const) mesh.lathe(x, y, z, [[r - 0.06, 0], [r, 0.03], [r, 0.08], [r - 0.06, 0.11]], { color: scale(P.rope, 0.8 + r), id: mesh.freshId(), map: FINE_STROKES }, 14);
    for (let i = 0; i < 6; i++) mesh.box(x + Math.sin(i * 1.047) * 0.55, 0.1, z + Math.cos(i * 1.047) * 0.55, 0.09, 0.04, 0.09, stuff.lit(i), "b");
  }
  return mesh;
}
/** Of the landing what stays when it goes: piles, and the lamps on posts of their own. */
export function landing(site: Site): void {
  const { mesh, stuff } = site;
  for (const s of [-1, 1]) for (let x = 69.4; x < 93; x += 2.3) {
    // At the lane he leaps through them.
    if (s > 0 && Math.abs(x - SCOW.x) < 1.6) continue;
    mesh.bar([x, -4, Z + s * (HALF + 0.45)], [x, FAR + 0.35 + ((x * 7) % 3) * 0.12, Z + s * (HALF + 0.45)], 0.19, stuff.plank(x), 8);
    mesh.lathe(x, FAR + 0.1, Z + s * (HALF + 0.45), [[0.22, 0], [0.22, 0.07]], stuff.dark(x), 8);
  }
  for (const [x, z] of BOLLARDS) site.shades.push({ x, z: Z + z, hw: 0.42, hd: 0.42, high: 0.4 });
  // Four masts at its corners, their lanterns swinging in the wind.
  for (const x of [70.6, 91.6]) for (const s of [-1, 1]) {
    const z = Z + s * (HALF + 3.1);
    mesh.bar([x, -4, z], [x, 4.6, z], 0.13, stuff.plank(x + s), 8);
    strut(mesh, [x, 4.2, z + s * 0.2], [x, 4.35, z - s * 2.6], 0.1, 0.12, stuff.plank(2));
    strut(mesh, [x, 3.5, z], [x, 4.25, z - s * 1.4], 0.07, 0.08, stuff.plank(4));
    mesh.wire([[x, 4.3, z - s * 2.4], [x, 3.95, z - s * 2.4]], 0.014, stuff.dark(1), 3);
    lanternHead(mesh, x, 3.68, z - s * 2.4, 0.52, 2.8);
    site.halos.push({ at: [x, 3.66, z - s * 2.4], size: 0.95 });
    site.lamps.push(glim(x, 3.6, z - s * 2.4, "#ffbe70", 1.05, 12));
  }
  // Two low ones in the middle, on posts at the edge: whatever rises there out of the river is lit from below, and they do not stand before its face.
  for (const s of [-1, 1]) {
    const [x, z] = [84, Z + s * (HALF + 0.3)];
    mesh.bar([x, -4, z], [x, -0.1, z], 0.13, stuff.plank(s + 3), 8);
    mesh.box(x, -0.1, z, 0.4, 0.07, 0.4, stuff.dark(1), "");
    lanternHead(mesh, x, 0.24, z, 0.46, 2.6);
    site.halos.push({ at: [x, 0.24, z], size: 0.7 });
    site.lamps.push(glim(x, 0.5, z, "#ffbe70", 1.25, 10));
  }
}

// ---------- The scow ----------

/** A flat barge for stones, around the middle of its deck. That it lists is done by whoever puts it. */
export function scowMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  const [hw, hd] = [SCOW.hw, SCOW.hd];
  const side: Look = { color: hex("#7a3f33"), skin: Skin.wood, id: mesh.freshId() };
  planks(mesh, stuff, -hw, hw, -hd, hd, 0.016, "z", { wide: 0.34, thick: 0.1, seed: 44, ragged: 0.04 });
  // Its sides lean in towards the keel.
  const [low, deep] = [-1.5, 0.5];
  for (const s of [-1, 1]) {
    mesh.twoSided([s * (hw - deep), low, -hd + deep], [s * (hw - deep), low, hd - deep], [s * hw, -0.06, hd], [s * hw, -0.06, -hd], side);
    mesh.twoSided([-hw + deep, low, s * (hd - deep)], [hw - deep, low, s * (hd - deep)], [hw, -0.06, s * hd], [-hw, -0.06, s * hd], side);
    strut(mesh, [s * (hw + 0.05), -0.02, -hd - 0.1], [s * (hw + 0.05), -0.02, hd + 0.1], 0.16, 0.18, stuff.lit(s + 1));
    strut(mesh, [-hw - 0.1, -0.07, s * (hd + 0.05)], [hw + 0.1, -0.07, s * (hd + 0.05)], 0.16, 0.16, stuff.iron(s + 1));
    // Old tyres keep it off the wall.
    for (const x of [-1.7, 1.7]) for (let i = 0; i < 10; i++) {
      const at = (k: number): Vec3 => [x + Math.sin((k / 10) * Math.PI * 2) * 0.27, -0.42 + Math.cos((k / 10) * Math.PI * 2) * 0.27, s * (hd + 0.14)];
      mesh.bar(at(i), at(i + 1), 0.09, stuff.dark(1), 6);
    }
  }
  // Iron straps, a coil of rope, a cleat at every corner: nothing over which he could stumble.
  for (const z of [-1.1, 1.1]) mesh.box(0, 0.012, z, hw * 2, 0.014, 0.12, stuff.dark(3), "b");
  for (let i = 0; i < 3; i++) mesh.lathe(-hw + 0.5, i * 0.06, 0.4, [[0.16, 0.02], [0.3 - i * 0.03, 0], [0.32 - i * 0.03, 0.04], [0.16, 0.06]], { color: scale(P.rope, 0.9 + (i % 2) * 0.2), id: mesh.freshId(), map: FINE_STROKES }, 12);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    mesh.lathe(x * (hw - 0.12), 0, z * (hd - 0.14), [[0.09, 0], [0.07, 0.2], [0.12, 0.26], [0, 0.3]], stuff.iron(x + z), 8);
  }
  return mesh;
}

// ---------- The dock ----------

const wetStone = blend(P.stoneDark, hex("#2c4a50"), 0.45);
/** A wall of the dock from one corner to another, its face on the left of that way: courses that grow darker and greener towards the ground. */
function wall({ edge: { mesh, stuff } }: Site, ax: number, az: number, bx: number, bz: number, seed: number): void {
  const long = Math.hypot(bx - ax, bz - az);
  const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
  const [ox, oz] = [-dz, dx];
  const along = Math.abs(dx) > 0.5;
  const rows = 5;
  const step = (coping - 0.2 - LOW) / rows;
  const box = (k: number, w: number, y: number, h: number, out: number, deep: number, look: Look): void => {
    const [x, z] = [ax + dx * k - ox * (deep / 2 - out), az + dz * k - oz * (deep / 2 - out)];
    mesh.box(x, y, z, along ? w : deep, h, along ? deep : w, look, "b");
  };
  mesh.box(ax + (dx * long) / 2 - ox * (thick / 2 + 0.02), BED, az + (dz * long) / 2 - oz * (thick / 2 + 0.02), along ? long : thick - 0.04, coping - 0.2 - BED, along ? thick - 0.04 : long, { ...stuff.stoneDark(seed), color: blend(P.stoneDark, P.moss, 0.3) }, "b");
  for (let r = 0; r < rows; r++) {
    const count = Math.max(1, Math.round(long / 1.7));
    const w = long / count;
    const off = r % 2 ? 0.5 : 0;
    for (let i = -(r % 2); i < count; i++) {
      const [a, b] = [Math.max(0, (i + off) * w), Math.min(long, (i + 1 + off) * w)];
      if (b - a < 0.05) continue;
      const tone = r < 2 ? { ...stuff.stoneDark(i * 3 + r + seed), color: blend(wetStone, P.moss, r === 0 ? 0.42 : 0.24) } : r === 2 ? stuff.stoneDark(i * 2 + seed) : stuff.stone(i * 3 + r + seed);
      box((a + b) / 2, b - a - 0.035, LOW + r * step + 0.015, step - 0.03, 0, 0.25, tone);
    }
  }
  // Coping stones, and iron rings under them.
  const caps = Math.max(1, Math.round(long / 2.1));
  for (let i = 0; i < caps; i++) box(((i + 0.5) * long) / caps, long / caps - 0.04, coping - 0.2, 0.2, 0.03, thick + 0.1, stuff.stoneLit(i + seed));
  for (let k = 2.6; k < long - 1; k += 4.4) {
    const [x, z] = [ax + dx * k + ox * 0.05, az + dz * k + oz * 0.05];
    for (let i = 0; i < 8; i++) {
      const at = (n: number): Vec3 => [x + dx * Math.sin((n / 4) * Math.PI) * 0.17, coping - 0.75 + Math.cos((n / 4) * Math.PI) * 0.17, z + dz * Math.sin((n / 4) * Math.PI) * 0.17];
      mesh.bar(at(i), at(i + 1), 0.03, stuff.rust(i + seed), 5);
    }
  }
}
/** Gutters along the dock, in which the last water stands: from x to x. */
export const GUTTERS = [[86.4, 87.1], [92.9, 93.6]] as const;

export function buildDock(site: Site): void {
  const { mesh, stuff } = site;
  const next = random(2606);
  const ground = tones(mesh, blend(P.paving, hex("#4f6a6d"), 0.5), { skin: Skin.stone }, 0.17, 7);
  flat(mesh, x0, x1, z0, z1, LOW - 0.02, { color: hex("#1c2f35"), id: mesh.freshId() });
  // Flagstones in rows, no two rows alike.
  const lanes = [[x0, GUTTERS[0][0]], [GUTTERS[0][1], GUTTERS[1][0]], [GUTTERS[1][1], x1]] as const;
  for (const [lane, [from, to]] of lanes.entries()) {
    const rows = Math.round((z1 - z0) / 1.25);
    for (let r = 0; r < rows; r++) {
      const [a, b] = [z0 + ((z1 - z0) * r) / rows + 0.025, z0 + ((z1 - z0) * (r + 1)) / rows - 0.025];
      for (let x: number = from; x < to - 0.05;) {
        const w = Math.min(to - x, 1.1 + next() * 1.1);
        const end = to - x - w < 0.6 ? to : x + w;
        const under = lane === 1 && x > SPINE.x - SPINE.hw && end < SPINE.x + SPINE.hw && a > SPINE.z0 && b < SPINE.z1;
        if (!under) flat(mesh, x + 0.025, end - 0.025, a, b, LOW + next() * 0.012 - 0.006, next() < 0.14 ? { color: blend(P.stoneDark, P.moss, 0.5), skin: Skin.stone, id: mesh.freshId() } : ground(Math.floor(next() * 7)));
        x = end;
      }
    }
    if (lane < 2) {
      const [a, b] = GUTTERS[lane]!;
      flat(mesh, a, b, z0, z1, LOW - 0.012, { color: hex("#15262c"), id: mesh.freshId() });
      for (let z = z0 + 0.6; z < z1; z += 1.2) for (const x of [a + 0.06, b - 0.06]) mesh.box(x, LOW - 0.01, z, 0.12, 0.024, 1.16, stuff.kerb(z * 3 + x), "b");
    }
  }
  // The keel blocks along the middle, on which ships once stood dry: pale, so that he finds them when the water comes.
  const { x, hw, y, z0: from, z1: to } = SPINE;
  const blocks = 10;
  const dry = tones(mesh, hex("#a9a48a"), { skin: Skin.stone }, 0.12);
  for (let i = 0; i < blocks; i++) {
    const [a, b] = [from + ((to - from) * i) / blocks, from + ((to - from) * (i + 1)) / blocks];
    mesh.box(x, LOW, (a + b) / 2, hw * 2 - 0.1, y - LOW - 0.1, b - a - 0.02, stuff.stoneDark(i), "b");
    mesh.box(x, y - 0.12, (a + b) / 2, hw * 2, 0.12, b - a - 0.04, dry(i * 3), "b");
    for (const s of [-1, 1]) mesh.box(x + s * (hw - 0.09), y - 0.004, (a + b) / 2, 0.09, 0.012, b - a - 0.3, { color: P.mark, id: mesh.freshId(), map: FINE_STROKES }, "b");
  }
  for (const [i, at] of MOORINGS.entries()) {
    const { r, high } = MOORING;
    mesh.lathe(at.x, LOW, at.z, [[r + 0.25, 0], [r + 0.22, 0.1], [r, 0.2], [r - 0.08, 0.36], [r - 0.1, 1.1], [r, 1.26], [r + 0.03, 1.4], [r - 0.1, high - 0.02], [r - 0.3, high + 0.04], [0, high + 0.05]], stuff.iron(i), 18);
    // A pale band, by which one knows them from afar.
    mesh.lathe(at.x, LOW + 0.74, at.z, [[r - 0.09, 0], [r - 0.06, 0.02], [r - 0.06, 0.2], [r - 0.09, 0.22]], { color: P.mark, id: mesh.freshId(), map: FINE_STROKES }, 18);
    for (const h of [0.4, 0.5, 0.6]) mesh.lathe(at.x, LOW + h, at.z, [[r - 0.1, 0], [r - 0.02, 0.03], [r - 0.02, 0.07], [r - 0.1, 0.1]], { color: scale(P.rope, 0.6 + h * 0.7), id: mesh.freshId(), map: FINE_STROKES }, 16);
    site.shades.push({ x: at.x, z: at.z, hw: 0.4, hd: 0.4, high: LOW + high });
  }
  // The walls, their faces inwards. In the one towards the river is the way in.
  wall(site, x0, z1 + thick, x0, z0 - thick, 1);
  wall(site, x1, z0 - thick, x1, z1 + thick, 4);
  wall(site, x1, z1, x0, z1, 7);
  wall(site, x0, z0, LOCK.x - door, z0, 9);
  wall(site, LOCK.x + door, z0, x1, z0, 12);
  mesh.box(LOCK.x, BED, z0 - 0.25, door * 2, sill - BED, 0.5, stuff.stoneDark(3), "b");
  mesh.box(LOCK.x, sill - 0.1, z0 - 0.25, door * 2, 0.1, 0.56, stuff.stoneLit(3), "b");
  lockFrame(site);
  // The quay reaches over to it from the bank.
  mesh.box((x1 + thick + 106) / 2, BED, (z0 + z1) / 2, 106 - x1 - thick, -0.66 - BED, z1 - z0 + 2 * thick, stuff.stoneDark(5), "b");
  // Lanterns on its walls, and what lies about there.
  for (const [lx, lz] of [[x0 - 0.45, z0 + 5], [x0 - 0.45, z1 - 4.5], [x1 + 0.45, z0 + 6], [x1 + 0.45, z1 - 5], [90, z1 + 0.45]] as const) {
    site.edge.mesh.lathe(lx, coping, lz, [[0.2, 0], [0.2, 0.12], [0.09, 0.2], [0.07, 2.2], [0.11, 2.25]], site.edge.stuff.dark(lx), 8);
    lanternHead(site.edge.mesh, lx, coping + 2.5, lz, 0.5, 2.8);
    site.halos.push({ at: [lx, coping + 2.5, lz], size: 0.85 });
    const [ix, iz] = [Math.max(x0 + 1.6, Math.min(x1 - 1.6, lx)), Math.min(z1 - 1.6, lz)];
    site.lamps.push(glim(ix, 1.4, iz, "#ffbe70", 1.2, 11));
  }
  for (const [i, [cx, cz]] of [[x0 - 0.45, 148], [96, z1 + 0.45], [83, z1 + 0.45]].entries()) for (let k = 0; k < 3; k++) mesh.lathe(cx!, coping + k * 0.08, cz!, [[0.18, 0.02], [0.34, 0], [0.36, 0.04], [0.34, 0.08], [0.18, 0.06]], { color: scale(P.rope, 0.7 + ((k + i) % 3) * 0.2), id: mesh.freshId(), map: FINE_STROKES }, 12);
  // An iron ladder that ends too high for him, and the outlets through which it was pumped dry.
  const [lx, lz] = [x1 - 0.12, 153.4];
  for (const s of [-0.24, 0.24]) strut(mesh, [lx, -1.1, lz + s], [lx, coping + 0.5, lz + s], 0.05, 0.05, stuff.rust(s * 9), [1, 0, 0]);
  for (let h = -1; h < coping; h += 0.32) strut(mesh, [lx, h, lz - 0.24], [lx, h, lz + 0.24], 0.04, 0.04, stuff.rust(h * 5));
  for (const cz of [139.5, 147.5]) mesh.lathe(x0 + 0.02, LOW + 0.28, cz, [[0.01, 0], [0.3, 0.02], [0.3, 0.5], [0.01, 0.52]], stuff.dark(1), 10);
}
/** Two posts with grooves, a beam, and the wheel over which the chains of the lock gate run. */
function lockFrame({ edge: { mesh, stuff } }: Site): void {
  const { x, z, wide, high } = LOCK;
  const top = sill + HANGS + high + 0.5;
  for (const s of [-1, 1]) {
    const px = x + s * (wide / 2 + 0.24);
    strut(mesh, [px, sill, z], [px, top, z], 0.42, 0.62, stuff.iron(s + 1), [0, 0, 1]);
    strut(mesh, [px - s * 0.22, sill, z - 0.22], [px - s * 0.22, top, z - 0.22], 0.06, 0.1, stuff.lit(s), [0, 0, 1]);
    strut(mesh, [px - s * 0.22, sill, z + 0.22], [px - s * 0.22, top, z + 0.22], 0.06, 0.1, stuff.lit(s), [0, 0, 1]);
    strut(mesh, [px + s * 1.5, coping, z], [px, top - 1, z], 0.18, 0.2, stuff.rust(s + 2), [0, 0, 1]);
    mesh.bar([x + s * 1.3, top + 0.25, z - 0.3], [x + s * 1.3, top + 0.25, z + 0.3], 0.34, stuff.dark(s), 12);
  }
  laced(mesh, [x - wide / 2 - 0.5, top, z], [x + wide / 2 + 0.5, top, z], 0.4, 0.5, stuff.iron, 3);
}
/** The lock gate: riveted plates behind beams, chamfered at its foot. Its y = 0 is its lower edge. */
export function lockMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  const { wide, high } = LOCK;
  const plate = tones(mesh, hex("#4c6a6b"), { map: FINE_STROKES }, 0.14);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) mesh.box(-wide / 2 + ((i + 0.5) * wide) / 4, (k * high) / 3, 0, wide / 4 - 0.02, high / 3 - 0.02, 0.16, plate(i * 2 + k), "");
  for (const s of [-1, 1]) {
    for (const y of [0.16, high * 0.5, high - 0.16]) girder(mesh, [-wide / 2, y, s * 0.15], [wide / 2, y, s * 0.15], 0.2, 0.3, stuff.iron, s + 2);
    for (const x of [-wide / 2 + 0.12, 0, wide / 2 - 0.12]) strut(mesh, [x, 0, s * 0.16], [x, high, s * 0.16], 0.18, 0.14, stuff.rust(x + s), [0, 0, 1]);
    for (let i = 0; i < 12; i++) mesh.box(-wide / 2 + 0.25 + i * 0.39, high * 0.5 - 0.04, s * 0.26, 0.07, 0.08, 0.04, stuff.lit(i), "");
    for (const y of [0.8, 1.9]) mesh.box(-wide * 0.27, y, s * 0.09, 0.7, 0.4, 0.02, stuff.rust(y * 5), "");
  }
  for (const x of [-1.3, 1.3]) mesh.lathe(x, high, 0, [[0.1, 0], [0.1, 0.12], [0.04, 0.2]], stuff.dark(1), 8);
  return mesh;
}

// ---------- The girder over the two lamps ----------

/** What is left of a gantry beside the pier: whoever climbs it has the fight below him, and a star. */
export function buildGirder(site: Site): void {
  const { mesh, edge } = site;
  const stuff = stuffOf(mesh);
  const { x0: a, x1: b, z0: from, z1: to, y } = GIRDER;
  const middle = (a + b) / 2;
  planks(mesh, stuff, a + 0.05, b - 0.05, from + 0.03, to - 0.03, y + 0.016, "x", { wide: 0.3, thick: 0.08, seed: 71, ragged: 0.07 });
  for (const x of [a + 0.14, b - 0.14]) girder(mesh, [x, y - 0.36, from], [x, y - 0.36, to], 0.28, 0.56, stuff.iron, Math.round(x));
  for (let z = from + 0.2; z < to; z += 1.52) strut(mesh, [a + 0.2, y - 0.3, z], [b - 0.2, y - 0.3, z], 0.12, 0.2, stuff.rust(z));
  // It stands on trestles beside the deck, with one foot in the river.
  for (const z of [from + 0.9, to - 0.9]) {
    laced(edge.mesh, [b - 0.2, -4, z], [b - 0.2, y - 0.6, z], 0.3, 0.4, edge.stuff.iron, Math.round(z), [0, 0, 1]);
    strut(mesh, [a + 0.35, -0.75, z], [b - 0.3, y - 0.7, z], 0.14, 0.16, stuff.rust(z), [0, 0, 1]);
    strut(mesh, [a + 0.2, -0.5, z], [a + 0.2, y - 0.6, z], 0.2, 0.2, stuff.iron(z), [0, 0, 1]);
  }
  railing(edge.mesh, edge.stuff, [b - 0.04, y, from], [b - 0.04, y, to], { seed: 73, high: 1, gone: [[0.55, 0.7]] });
  railing(edge.mesh, edge.stuff, [a + 0.05, y, to - 0.04], [b - 0.04, y, to - 0.04], { seed: 74, high: 1, every: 0.85 });
  // Pale edges where one leaps up and down.
  mesh.box(middle, y + 0.012, from + 0.1, b - a - 0.1, 0.014, 0.14, { color: P.mark, id: mesh.freshId(), map: FINE_STROKES }, "b");
  lanternHead(edge.mesh, b - 0.1, y + 1.45, to - 0.05, 0.42, 2.6);
  edge.mesh.bar([b - 0.1, y + 0.9, to - 0.05], [b - 0.1, y + 1.3, to - 0.05], 0.03, edge.stuff.dark(1), 5);
  site.halos.push({ at: [b - 0.1, y + 1.45, to - 0.05], size: 0.6 });
  site.lamps.push(glim(b - 0.9, y + 1.4, to - 0.9, "#ffbe70", 0.6, 6));
}
/** One metre of the chain on which the lock gate hangs, upwards. */
export function chainMesh(): PaintMesh {
  const mesh = new PaintMesh();
  mesh.bar([0, 0, 0], [0, 1, 0], 0.045, { color: P.ironDark, id: 7 }, 5);
  return mesh;
}
