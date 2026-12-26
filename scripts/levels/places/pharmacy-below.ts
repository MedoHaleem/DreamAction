import { hex, type Look, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { CELLAR, DESK, PASSAGE, RELAYS, ROUND, SHAFT } from "../../../src/levels/places/pharmacy-rules";
import { glim } from "../mood";
import { type Fitter, fine, type Frame, frame, type Range, shaded, TINT } from "./pharmacy-kit";

/** What lies under the round counter: the shaft, the passage and the cellar of what nobody has collected; and two smaller things of the same rebuilding, the desk above the belt and the boards that call. */

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
const GOLD = hex("#ffc861");
const STONE = hex("#5f7f86");
/** Its ceiling. */
const TOP = CELLAR.y + CELLAR.high;
const long = SHAFT.z1 - SHAFT.z0;
/** How high the slope in the shaft is, so many metres in from its southern wall. */
export const slopeAt = (o: number): number => (-SHAFT.deep * Math.max(0, Math.min(long, o))) / long;
/** Its tubes can fail, so they are drawn elsewhere. */
export const CELLAR_TUBES = [{ x: 0, z: 200.6 }, { x: -6.7, z: 203.4 }, { x: 6.7, z: 203.4 }, { x: 0, z: 208 }, { x: -6.7, z: 212.4 }, { x: 6.7, z: 212.4 }, { x: 0, z: 215.4 }] as const;
export const TUBES_AT = TOP - 1.15;

/** Tells a block whose underside follows a slope that goes down towards +z. */
const sloping = (x: number, z: number, rise: (o: number) => number): Frame => ({ heading: 0, at: (u, y, o) => [x + u, rise(o) + y, z + o] });

function shaft(at: Fitter): void {
  const { mesh } = at;
  const { half, z0, z1, r, deep } = SHAFT;
  const middle = ROUND.z;
  const rough = (k = 1): Look => ({ color: shaded(STONE, k), skin: Skin.stone, id: mesh.freshId() });
  // The rim: a ring of steel let into the floor of the hall, and the thickness of that floor.
  const n = 32;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    const p = (t: number, out: number, y: number): Vec3 => [Math.sin(t) * out, y, middle + Math.cos(t) * out];
    mesh.quad(p(a, r + 0.2, 0.012), p(b, r + 0.2, 0.012), p(b, r, 0.012), p(a, r, 0.012), fine(TINT.steelPale, { id: 300 }), [0, 1, 0]);
    const f = frame(Math.sin((a + b) / 2) * r, middle + Math.cos((a + b) / 2) * r, (a + b) / 2 + Math.PI);
    const w = r * Math.tan(Math.PI / n);
    at.panel(f, [-w, w], [-0.12, 0.012], 0, fine(i % 2 ? TINT.steel : TINT.steelDark));
    at.panel(f, [-w, w], [-0.36, -0.12], 0.02 * (i % 3), rough(0.7 + (i % 3) * 0.14));
    // Below it the floor reaches from the round hole to the square walls.
    const out = (t: number): Vec3 => {
      const k = (half + 0.05) / Math.max(Math.abs(Math.sin(t)), Math.abs(Math.cos(t)));
      return [Math.sin(t) * k, -0.36, middle + Math.cos(t) * k];
    };
    mesh.quad(p(a, r, -0.36), p(b, r, -0.36), out(b), out(a), fine(shaded(STONE, 0.4)), [0, -1, 0]);
    // Rods that stick out where it broke.
    if (i % 4 === 1) mesh.wire([p(a, r + 0.05, -0.22), p(a, r - 0.22, -0.26), p(a, r - 0.36, -0.5 - at.next() * 0.3)], 0.016, fine(TINT.rust), 4);
  }
  const low = -deep - 1.3;
  at.panel(frame(half, middle, -HALF), [-long / 2, long / 2], [low, -0.34], 0, rough(0.8));
  at.panel(frame(-half, middle, HALF), [-long / 2, long / 2], [low, -0.34], 0, rough(0.75));
  at.panel(frame(0, z0, 0), [-half, half], [low, -0.34], 0, rough(0.6));
  for (const s of [-1, 1] as const) {
    at.panel(frame(0, z1, Math.PI), s < 0 ? [-half, -PASSAGE.half] : [PASSAGE.half, half], [low, -0.34], 0, rough(0.7));
    // Courses of old brick, and the pipes that fed the counter; one of them is torn off.
    const side = frame(s * half, middle, -s * HALF);
    for (let row = 0; row < 7; row++) for (let i = 0; i < 9; i++) {
      if (at.next() < 0.35) continue;
      const [u, y] = [-long / 2 + 0.3 + i * 0.78 + (row % 2) * 0.35, -0.75 - row * 0.4];
      if (u + 0.6 < long / 2) at.slab(side, [u, u + 0.62], [y, y + 0.26], [0, 0.03], fine(shaded(hex("#7a6a63"), 0.6 + at.next() * 0.5)), "k");
    }
    at.pipe([side.at(-3.3, -0.62, 0.14), side.at(1.1, -0.62, 0.14), side.at(1.1, -1.6, 0.14), side.at(3.4, -1.6, 0.14)], 0.09, s < 0 ? TINT.steel : TINT.rust);
    at.pipe([side.at(-3.3, -0.95, 0.1), side.at(-0.4 + s * 0.8, -0.95, 0.1)], 0.055, TINT.iceDark);
  }
  // The floor of the counter lies on what fell before it: tilted plates, boards between them, and dust.
  const slope = sloping(0, z0, slopeAt);
  mesh.quad([-half, slopeAt(0) - 0.05, z0], [-half, slopeAt(long) - 0.05, z1], [half, slopeAt(long) - 0.05, z1], [half, slopeAt(0) - 0.05, z0], rough(0.55), [0, 1, 0]);
  for (let row = 0; row < 7; row++) {
    let u = -half + 0.05 + at.next() * 0.2;
    while (u < half - 0.3) {
      const wide = Math.min(half - 0.04 - u, at.between(0.7, 1.7));
      const o: Range = [row + at.between(0.02, 0.1), row + at.between(0.88, 0.98)];
      const y = at.between(-0.03, 0.015);
      at.slab(slope, [u, u + wide], [y - 0.08, y + 0.02], o, fine(shaded(at.pick([TINT.board, TINT.steel, hex("#6d8f82"), TINT.steelDark]), at.between(0.65, 1.05))), "uk");
      u += wide + at.between(0.03, 0.14);
    }
  }
  // Boxes that went down with it lie along the walls, out of his way.
  for (let i = 0; i < 26; i++) {
    const [s, o] = [i % 2 ? 1 : -1, at.between(1.2, 6.6)];
    const size = at.between(0.16, 0.34);
    at.tumbled([s * at.between(2.75, 3.3), slopeAt(o) + size * 0.42, z0 + o], [size * 1.3, size, size], [at.between(-0.4, 0.5), at.next() * 3, at.between(-0.4, 0.4)]);
  }
}

function passage(at: Fitter): void {
  const { mesh } = at;
  const { half, z0, z1, foot, high } = PASSAGE;
  const roof = CELLAR.y + high;
  const middle = (z0 + z1) / 2;
  for (const s of [-1, 1] as const) {
    const f = frame(s * half, middle, -s * HALF);
    const reach = (z1 - z0) / 2;
    at.panel(f, [-reach, reach], [CELLAR.y - 0.1, -0.2], 0, { color: shaded(STONE, 0.85), skin: Skin.plaster, id: mesh.freshId() });
    // Flat ribs, and between them slips of those who were asked to come again.
    for (let i = 0; i < 5; i++) {
      const u = -reach + 0.6 + i * 2.6;
      at.slab(f, [u, u + 0.18], [CELLAR.y - 0.1, -0.2], [0, 0.045], fine(TINT.iceDark), "k");
      const floor = Math.max(CELLAR.y, -SHAFT.deep + ((CELLAR.y + SHAFT.deep) * Math.min(foot - z0, Math.max(0, s * (u + 1.4) + middle - z0))) / (foot - z0));
      for (let k = 0; k < 9; k++) {
        const [a, y] = [u + 0.4 + (k % 3) * 0.62 + at.between(-0.05, 0.05), floor + 1.05 + Math.floor(k / 3) * 0.34];
        if (y > -1.2 || a + 0.4 > reach) continue;
        at.panel(f, [a, a + 0.36], [y, y + 0.24], 0.012 + 0.002 * k, fine(shaded(TINT.paper, at.between(0.6, 0.95))));
        at.panel(f, [a + 0.05, a + 0.26], [y + 0.12, y + 0.15], 0.034, fine(TINT.greyDark));
      }
    }
    const along = (z: number): number => s * (z - middle);
    at.pipe([f.at(along(z0), -0.52, 0.12), f.at(along(foot), roof - 0.14, 0.12), f.at(along(z1), roof - 0.14, 0.12)], 0.08, TINT.ice);
    at.shade(s < 0 ? [-CELLAR.half, -half] : [half, CELLAR.half], [z1 - 0.4, z1]);
  }
  // Its ceiling comes down with the floor.
  const dark = fine(shaded(STONE, 0.45));
  mesh.quad([-half, -0.36, z0 - 0.02], [half, -0.36, z0 - 0.02], [half, roof, foot], [-half, roof, foot], dark, [0, -1, 0]);
  mesh.quad([-half, roof, foot], [half, roof, foot], [half, roof, z1], [-half, roof, z1], dark, [0, -1, 0]);
  icicles(at, [-half + 0.2, roof, z1 - 1.6], [half - 0.2, roof, z1 - 1.6], 9, 0.4);
  icicles(at, [-half + 0.2, roof, z1 - 0.6], [half - 0.2, roof, z1 - 0.6], 11, 0.5);
}

function icicles(at: Fitter, a: Vec3, b: Vec3, count: number, most: number): void {
  const look = fine(hex("#8fd2e6"), { glow: 0.22, id: at.mesh.freshId() });
  for (let i = 0; i < count; i++) {
    const k = (i + at.next() * 0.8) / count;
    const l = most * (0.25 + at.next() ** 2);
    const r = 0.022 + l * 0.05;
    at.mesh.lathe(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - l, a[2] + (b[2] - a[2]) * k, [[0, 0], [r * 0.5, l * 0.45], [r, l]], look, 5);
  }
}

/** One side of the cellar: shelves behind the line of the wall, stocked with what was put aside, and pipes white with cold above them. */
function shelves(at: Fitter, f: Frame, [u0, u1]: Range, kinds: readonly ("cold" | "big" | "boxes")[]): void {
  const { mesh } = at;
  const deep = 0.56;
  const count = Math.max(1, Math.round((u1 - u0) / 3.2));
  const step = (u1 - u0) / count;
  const own: Frame = { heading: f.heading, at: (u, y, o) => f.at(u, y, o - deep) };
  at.panel(own, [u0, u1], [0, CELLAR.high], 0, { color: hex("#365f6b"), skin: Skin.plaster, id: mesh.freshId() });
  for (let i = 0; i < count; i++) {
    const u = u0 + i * step;
    const kind = kinds[i % kinds.length]!;
    at.shelf(own, { u: [u + 0.14, u + step - 0.14], y: [0.24, 4.3], deep, pitch: kind === "big" ? 0.82 : 0.62, bay: 1.45, cold: true, kind, full: kind === "cold" ? 0.72 : 0.86 });
    at.slab(own, [u - 0.14, u + 0.14], [0, CELLAR.high], [0, deep + 0.03], { color: hex("#7fafba"), skin: Skin.stone, id: mesh.freshId() }, "k");
    at.sign(own, u + step / 2, 4.42, deep + 0.03, 0.7, 0.3, `${(i * 7 + Math.round(Math.abs(f.at(0, 0, 0)[0] + f.at(0, 0, 0)[2]))) % 90 + 9}`, "#123a52", "#cfeef4", 0.35);
    icicles(at, own.at(u + 0.2, 4.26, deep - 0.03), own.at(u + step - 0.2, 4.26, deep - 0.03), 8, 0.42);
  }
  at.slab(own, [u0, u1], [0, 0.22], [0, deep], fine(TINT.iceDark), "k");
  at.slab(own, [u0, u1], [4.34, CELLAR.high], [0, deep], { color: hex("#4f7f8b"), skin: Skin.stone, id: mesh.freshId() }, "k");
}

function cellarRoom(at: Fitter): void {
  const { mesh } = at;
  const { y, z0, z1, half, high, posts, belts } = CELLAR;
  const middle = (z0 + z1) / 2;
  const reach = (z1 - z0) / 2;
  for (const s of [-1, 1] as const) {
    shelves(at, frame(s * half, middle, -s * HALF, y), [-reach, reach], s < 0 ? ["big", "cold", "boxes"] : ["cold", "big", "cold"]);
    shelves(at, frame(0, z0, 0, y), s < 0 ? [-half, -PASSAGE.half - 0.5] : [PASSAGE.half + 0.5, half], ["boxes", "cold", "big"]);
    at.shade(s < 0 ? [-half - 1, -half] : [half, half + 1], [z0, z1]);
  }
  shelves(at, frame(0, z1, Math.PI, y), [-half, half], ["cold", "boxes", "cold", "big"]);
  // The way in: a frame of steel in which the shutter runs, a lintel, and what the room is called.
  const door = frame(0, z0, 0, y);
  const steel = fine(TINT.ice);
  for (const s of [-1, 1] as const) at.slab(door, s < 0 ? [-PASSAGE.half - 0.5, -PASSAGE.half] : [PASSAGE.half, PASSAGE.half + 0.5], [0, high], [-0.4, 0], { color: hex("#7fafba"), skin: Skin.stone, id: mesh.freshId() });
  at.slab(door, [-PASSAGE.half, PASSAGE.half], [PASSAGE.high, high], [-0.4, 0], { color: hex("#4f7f8b"), skin: Skin.stone, id: mesh.freshId() });
  at.border(door, [-PASSAGE.half, PASSAGE.half], [0, PASSAGE.high], [0, 0.05], 0.12, steel, false);
  at.sign(door, 0, PASSAGE.high + 0.35, 0.03, 3.6, 0.6, "الاسم الصحيح فقط", "#123a52", "#cfeef4", 0.5);
  const north = frame(0, z1, Math.PI, y);
  at.slab(north, [-3.2, 3.2], [4.5, 5.6], [0, 0.12], fine(TINT.iceDeep), "k");
  at.border(north, [-3.12, 3.12], [4.58, 5.52], [0.12, 0.17], 0.06, fine(TINT.iceTube, { glow: 1.2 }));
  at.sign(north, 0, 4.72, 0.14, 5.8, 0.66, "لم يستلمه أحد · UNCLAIMED", "#1d4553", "#dff6fb", 0.9);
  // Four pillars, turned so that whoever walks past slides off them.
  for (const z of posts.z) for (const s of [-1, 1] as const) {
    const h = posts.half;
    const f = frame(s * posts.x, z, Math.PI / 4, y);
    at.slab(f, [-h + 0.03, h - 0.03], [0, high], [-h + 0.03, h - 0.03], { color: hex("#6f9fab"), skin: Skin.stone, id: mesh.freshId() }, "tu");
    at.slab(f, [-h - 0.03, h + 0.03], [0, 0.34], [-h - 0.03, h + 0.03], fine(TINT.iceDark), "u");
    at.slab(f, [-h - 0.05, h + 0.05], [4.9, 5.3], [-h - 0.05, h + 0.05], fine(TINT.ice));
    for (const [n, g] of [0, HALF, Math.PI, -HALF].map((t) => frame(s * posts.x + Math.sin(Math.PI / 4 + t) * h, z + Math.cos(Math.PI / 4 + t) * h, Math.PI / 4 + t, y)).entries()) {
      for (const u of [-h + 0.06, h - 0.06]) at.slab(g, [u - 0.05, u + 0.05], [0.34, 4.9], [-0.03, 0.012], fine(TINT.icePale), "k");
      if (n % 2 === (s > 0 ? 0 : 1)) at.sign(g, 0, 2.3, 0.002, 0.7, 0.7, `${(z > 208 ? 2 : 0) + (s > 0 ? 1 : 2)}`, "#2c6f8c", "#dff6fb", 0.3);
      // Frost climbs it from the floor.
      for (let i = 0; i < 9; i++) {
        const [u, up, wide] = [at.between(-h + 0.08, h - 0.08), at.between(0.15, 0.75), at.between(0.04, 0.09)];
        const normal: Vec3 = [Math.sin(g.heading), 0, Math.cos(g.heading)];
        mesh.tri(g.at(u - wide, 0.34, 0.006), g.at(u + wide, 0.34, 0.006), g.at(u, 0.34 + up, 0.006), normal, normal, normal, fine(hex("#e4f6f8"), { id: 305 + (i % 2) }));
      }
    }
  }
  // Two belts that carry nothing any more, each in its own trough, with a hood in the shelves at either end.
  for (const s of [-1, 1] as const) {
    const [x0, x1] = [s * belts.from, s * belts.to];
    const [mid, wide] = [(x0 + x1) / 2, belts.to - belts.from];
    for (const x of [x0, x1]) mesh.box(x, y, (belts.z0 + belts.z1) / 2, 0.1, belts.up + 0.015, belts.z1 - belts.z0, fine(TINT.ice));
    for (const z of [belts.z0, belts.z1]) mesh.bar([mid - wide / 2, y + 0.07, z], [mid + wide / 2, y + 0.07, z], 0.085, fine(TINT.icePale), 8);
    // Arrows beside it say which way it runs.
    for (let i = 0; i < 5; i++) {
      const [z, way] = [belts.z0 + 1.6 + i * 3.2, s];
      const x = s * (belts.from - 0.34);
      mesh.tri([x - 0.16, y + 0.012, z - way * 0.2], [x, y + 0.012, z + way * 0.24], [x + 0.16, y + 0.012, z - way * 0.2], [0, 1, 0], [0, 1, 0], [0, 1, 0], fine(TINT.icePale));
      mesh.tri([x + 0.16, y + 0.012, z - way * 0.2], [x, y + 0.012, z + way * 0.24], [x - 0.16, y + 0.012, z - way * 0.2], [0, 1, 0], [0, 1, 0], [0, 1, 0], fine(TINT.icePale));
    }
  }
  // Overhead: girders on the pillars, pipes that sweat ice, and the tubes, which others draw.
  for (const z of [...posts.z, z0 + 1.6, z1 - 1.6]) at.truss([-half, TOP - 0.62, z], [half, TOP - 0.62, z], 0.5, TINT.iceDark);
  for (const x of [-9.4, -4.9, 4.9, 9.4]) {
    at.pipe([[x, TOP - 0.85, z0 + 0.1], [x, TOP - 0.85, z1 - 0.1]], Math.abs(x) > 6 ? 0.16 : 0.1, Math.abs(x) > 6 ? TINT.ice : TINT.icePale);
    icicles(at, [x, TOP - 0.95, z0 + 1], [x, TOP - 0.95, z1 - 1], 16, 0.55);
  }
  for (const { x, z } of CELLAR_TUBES) {
    at.tube(x, TUBES_AT, z, 2.6, { cold: true, radius: 9, across: true, hang: 0.55, lit: false });
    at.lamps.push(glim(x, TUBES_AT - 0.3, z, "#a6dceb", 0.82, 9));
  }
  // A few parcels that fell out of the shelves lie in the corners.
  for (let i = 0; i < 30; i++) {
    const [sx, sz] = [i % 2 ? 1 : -1, i % 4 < 2 ? 1 : -1];
    const size = at.between(0.16, 0.36);
    at.tumbled([sx * at.between(8.8, 10.7), y + size * 0.45, middle + sz * at.between(9.2, 10.8)], [size * 1.4, size, size], [at.between(-0.3, 0.3), at.next() * 3, at.between(-0.3, 0.3)]);
  }
}
export function below(at: Fitter): void {
  shaft(at);
  passage(at);
  cellarRoom(at);
}

// ---------- The desk above the belt ----------

/** A ramp of ribbed steel. `foot` is where it begins, `top` where it meets the desk. */
function ramp(at: Fitter, foot: number, top: number): void {
  const { mesh } = at;
  const { x0, y, ramp: { x1 } } = DESK;
  const way = Math.sign(top - foot);
  const far = Math.abs(top - foot);
  const high = (o: number): number => (y * o) / far;
  const f: Frame = { heading: 0, at: (u, up, o) => [x0 + u, high(o) + up, foot + way * o] };
  const wide = x1 - x0;
  const corners = [f.at(0, 0, 0), f.at(wide, 0, 0), f.at(wide, 0, far), f.at(0, 0, far)] as const;
  mesh.quad(corners[0], corners[1], corners[2], corners[3], { color: shaded(TINT.steel, 0.8), skin: Skin.stone, id: mesh.freshId() }, [0, 1, 0]);
  mesh.quad(corners[3], corners[2], corners[1], corners[0], { color: shaded(TINT.steel, 0.8), skin: Skin.stone, id: mesh.freshId() }, [0, 1, 0]);
  for (let o = 0.3; o < far - 0.1; o += 0.42) {
    const [a, b] = [f.at(0.12, 0.035, o), f.at(wide - 0.12, 0.035, o)];
    mesh.bar([a[0], a[1] - 0.02, a[2]], [b[0], b[1] - 0.02, b[2]], 0.03, fine(TINT.steelPale), 4);
  }
  // Its cheeks, down to the floor, with a line of paint along the top.
  for (const [x, n] of [[x0, -1], [x1, 1]] as const) {
    const normal: Vec3 = [n, 0, 0];
    const [p, q, r]: [Vec3, Vec3, Vec3] = [[x, 0, foot], [x, 0, top], [x, y, top]];
    const look = { color: shaded(TINT.board, 0.8), skin: Skin.stone, id: mesh.freshId() };
    mesh.tri(p, q, r, normal, normal, normal, look);
    mesh.tri(p, r, q, normal, normal, normal, look);
    mesh.bar([x, 0.03, foot], [x, y + 0.03, top], 0.045, fine(TINT.cream), 5);
  }
}
export function desk(at: Fitter): void {
  const { mesh } = at;
  const { x0, x1, y, z0, z1, ramp: foot } = DESK;
  const reach = (z1 - z0) / 2;
  const middle = (z0 + z1) / 2;
  ramp(at, foot.z0, z0);
  ramp(at, foot.z1, z1);
  // Planks, worn pale where he stood who read what was written.
  for (let i = 0; i < 16; i++) {
    const [a, b] = [z0 + (i * reach * 2) / 16, z0 + ((i + 1) * reach * 2) / 16];
    mesh.box((x0 + x1) / 2, y - 0.09, (a + b) / 2, x1 - x0, 0.09, b - a - 0.015, { color: shaded(hex("#7d6648"), at.between(0.75, 1.1)), skin: Skin.wood, id: mesh.freshId() });
  }
  // Its face to the belt: a chemist's drawers above the tin of the machine.
  const f = frame(x0, middle, -HALF);
  at.panel(f, [-reach, reach], [0, y - 0.08], 0, fine(TINT.back));
  for (let i = 0; i < 14; i++) for (const [k, low] of [1.24, 1.56].entries()) {
    const [a, b] = [-reach + (i * reach * 2) / 14 + 0.02, -reach + ((i + 1) * reach * 2) / 14 - 0.02];
    at.slab(f, [a, b], [low, low + 0.29], [0, 0.035], fine(shaded(at.pick([TINT.board, hex("#437c68"), hex("#5c9a83")]), at.between(0.8, 1.1))), "k");
    at.panel(f, [a + 0.12, b - 0.12], [low + 0.14, low + 0.24], 0.04, fine(shaded(TINT.paper, (i + k) % 5 ? 0.9 : 0.6)));
    at.slab(f, [(a + b) / 2 - 0.03, (a + b) / 2 + 0.03], [low + 0.05, low + 0.1], [0.035, 0.07], fine(TINT.ink), "k");
  }
  at.slab(f, [-reach, reach], [y - 0.1, y + 0.02], [-0.02, 0.07], fine(TINT.steelPale), "k");
  // A rail of brass along the belt and at both ends beside the ramps.
  const brass = fine(hex("#8a7a4c"));
  const rail = (a: Vec3, b: Vec3): void => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.2));
    for (let i = 0; i <= n; i++) mesh.bar([a[0] + ((b[0] - a[0]) * i) / n, y, a[2] + ((b[2] - a[2]) * i) / n], [a[0] + ((b[0] - a[0]) * i) / n, y + 1, a[2] + ((b[2] - a[2]) * i) / n], 0.03, brass, 6);
    for (const [h, r] of [[1, 0.04], [0.55, 0.022]] as const) mesh.bar([a[0], y + h, a[2]], [b[0], y + h, b[2]], r, brass, 6);
  };
  rail([x0, 0, z0], [x0, 0, z1]);
  for (const [z, h] of [[z0 - 0.06, Math.PI], [z1 + 0.06, 0]] as const) {
    rail([foot.x1 + 0.05, 0, z], [x1, 0, z]);
    const end = frame((foot.x1 + x1) / 2, h ? z0 : z1, h);
    at.panel(end, [-(x1 - foot.x1) / 2, (x1 - foot.x1) / 2], [0, y - 0.08], 0, { color: shaded(TINT.board, 0.75), skin: Skin.stone, id: mesh.freshId() });
  }
  // What was handed in and never read: slips from the floor up to where nobody reaches.
  const wall = frame(x1, middle, -HALF);
  at.border(wall, [-reach + 0.3, reach - 0.3], [y + 0.5, y + 3], [0, 0.04], 0.09, fine(TINT.steelPale));
  at.panel(wall, [-reach + 0.3, reach - 0.3], [y + 0.5, y + 3], 0.008, fine(shaded(TINT.board, 0.7)));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) {
    if (at.next() < 0.12) continue;
    const [u, up, tone] = [-reach + 0.45 + i * 0.69 + at.between(-0.04, 0.04), y + 0.6 + row * 0.8 + at.between(-0.03, 0.03), at.between(0.55, 0.9)];
    at.panel(wall, [u, u + 0.5], [up, up + 0.68], 0.014 + ((i + row) % 4) * 0.004, fine(shaded(TINT.paper, tone)));
    for (const [k, w] of [[0.52, 0.22], [0.36, 0.38], [0.24, 0.3], [0.1, 0.16]] as const) at.panel(wall, [u + 0.06, u + 0.06 + w], [up + k, up + k + 0.045], 0.034, fine(TINT.greyDark));
  }
  at.sign(f, 0, 1.3, 0.08, 3.6, 0.5, "الوصفات · PRESCRIPTIONS", "#0e261f", "#aef0cf", 0.9);
  at.sign(frame((x0 + foot.x1) / 2, foot.z0 + 0.6, Math.PI), 0, 3, 0, 1.9, 0.46, "الوصفات ↑", "#0e261f", "#aef0cf", 0.8);
  for (const x of [x0 + 0.3, foot.x1 - 0.3]) mesh.bar([x, 3.46, foot.z0 + 0.62], [x, 7.2, foot.z0 + 0.62], 0.018, fine(TINT.steelDark), 4);
  // Two lamps with green shades still burn over it.
  for (const z of [z0 + 2.4, z1 - 2.4]) {
    at.pendant(7, 4.75, z, 2.5, "#ffd9a0", 0.75, 6);
    mesh.lathe(7, 4.75, z, [[0.36, 0], [0.3, 0.1], [0.12, 0.26], [0, 0.3]], fine(hex("#2f6b56")), 10);
  }
}

// ---------- The boards that call ----------

/** How far a small board is turned from looking straight down the hall. */
export const relayTurn = (x: number): number => Math.sign(x) * 0.62;
/** The housing of a small board, looking towards -z: a black pane for its number above, a niche for its relay below. */
export function callers(at: Fitter): void {
  for (const { x, y, z } of RELAYS) {
    // Turned to the middle of the hall, so that its number can be read from there.
    const turn = Math.PI + relayTurn(x);
    const f = frame(x + 0.12 * Math.sin(relayTurn(x)), z + 0.12 * Math.cos(relayTurn(x)), turn, y);
    const middle = x === 0;
    // Under the great board there is no room for a pane of its own.
    const top = middle ? 0.36 : 1.18;
    at.slab(f, [-0.62, 0.62], [-0.42, top], [-0.12, 0], fine(TINT.steelDark));
    at.border(f, [-0.56, 0.56], [-0.36, top - 0.06], [0, 0.05], 0.06, fine(TINT.steelPale));
    at.panel(f, [-0.34, 0.34], [-0.32, 0.32], 0.006, fine(TINT.deep));
    if (middle) continue;
    at.panel(f, [-0.5, 0.5], [0.42, 1.08], 0.006, fine(hex("#0e261f")));
    for (const u of [-0.45, 0.45]) at.mesh.bar(f.at(u, top, -0.06), [f.at(u, 0, -0.06)[0], 7.4, f.at(u, 0, -0.06)[2]], 0.022, fine(TINT.steelDark), 4);
    // The cable by which it is told whom to call.
    at.mesh.wire([f.at(0, top, -0.06), [x * 0.96, y + 2.4, z + 0.5], [x * 0.6, 6.9, 41.5], [x > 0 ? 2.8 : -2.8, 6.6, 43]], 0.02, fine(TINT.ink), 4);
  }
}
export const WAY = GOLD as Rgb;
