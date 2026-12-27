import { BOARDS, CARTONS, GALLERY, RAMP, SHELF, TOPS, beamAt } from "../../../src/levels/places/pharmacy-tops";
import { hex, Skin } from "../../../src/ui/campaign/town/mesh";
import { type Fitter, fine, frame, shaded, TINT } from "./pharmacy-kit";
import { BRASS, HALF, rail, reading } from "./pharmacy-rooms";

/** Over the heads of the first visit: the gallery along the wall of the hall, the boards on top of the long aisle, the beams between the shelves. All that stands still. */

const PLANK = ["#6f6a4e", "#7d7657", "#65614a", "#857c5a"].map(hex);
/** Planks beside each other, a little uneven, over a box from x to x and z to z; their top lies at `y`. */
function planks(at: Fitter, [x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number], y: number, along: "x" | "z" = "z"): void {
  const [from, to] = along === "z" ? [x0, x1] : [z0, z1];
  const count = Math.max(1, Math.round((to - from) / 0.3));
  const wide = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const look = fine(shaded(at.pick(PLANK), 0.85 + at.next() * 0.3));
    const middle = from + (i + 0.5) * wide;
    if (along === "z") at.mesh.box(middle, y - 0.07 - at.next() * 0.012, (z0 + z1) / 2, wide - 0.02, 0.07, z1 - z0, look, "");
    else at.mesh.box((x0 + x1) / 2, y - 0.07 - at.next() * 0.012, middle, x1 - x0, 0.07, wide - 0.02, look, "");
  }
}

export function gallery(at: Fitter): void {
  const { mesh } = at;
  const y = GALLERY.y;
  const steel = fine(TINT.steelDark);
  // Along the wall, and across to the hole in the wall over the gate.
  planks(at, [RAMP.x0, RAMP.x1], [RAMP.z1, GALLERY.z1], y, "x");
  planks(at, [RAMP.x1, -2.2], [GALLERY.cross, GALLERY.z1], y);
  mesh.box(RAMP.x1 - 0.06, y - 0.3, (RAMP.z1 + GALLERY.z1) / 2, 0.12, 0.23, GALLERY.z1 - RAMP.z1, steel, "");
  mesh.box((RAMP.x1 - 2.2) / 2, y - 0.3, GALLERY.cross + 0.06, -2.2 - RAMP.x1, 0.23, 0.12, steel, "");
  // It hangs from the roof on rods, so that nothing stands in the hall.
  for (const z of [RAMP.z1 + 0.1, 31.6, 36]) {
    mesh.box((RAMP.x0 + RAMP.x1) / 2, y - 0.26, z, 3, 0.18, 0.12, steel, "");
    mesh.bar([RAMP.x1 - 0.06, y, z], [RAMP.x1 - 0.06, 9, z], 0.03, steel, 5);
  }
  stump(at);
  rail(at, [RAMP.x1 - 0.06, y, RAMP.z1], [RAMP.x1 - 0.06, y, GALLERY.cross], BRASS);
  rail(at, [RAMP.x1, y, GALLERY.cross + 0.05], [-2.2, y, GALLERY.cross + 0.05], BRASS);
  reading(at, [-8.7, y, 30.2], 0.7, 5);
  for (let i = 0; i < 9; i++) at.tumbled([-8.7 + at.next() * 0.4, y + 0.16, 32 + i * 0.8 + at.next() * 0.3], [at.between(0.3, 0.5), 0.3, at.between(0.3, 0.45)], [0, at.next() * 6, 0]);
}

/** What is left of the loading ramp: its upper end, broken off in the air. The tall shelf falls against it. */
function stump(at: Fitter): void {
  const long = Math.hypot(RAMP.z1 - RAMP.z0, RAMP.y);
  const [sin, cos] = [RAMP.y / long, (RAMP.z1 - RAMP.z0) / long];
  const lean = -Math.asin(sin);
  const middle = (RAMP.x0 + RAMP.x1) / 2;
  const half = (RAMP.x1 - RAMP.x0) / 2;
  const place = (k: number, deep: number): [y: number, z: number] => [k * sin - deep * cos, RAMP.z0 + k * cos + deep * sin];
  const count = Math.round((long - SHELF.long) / 0.42);
  const each = (long - SHELF.long) / count;
  for (let i = 0; i < count; i++) {
    const [y, z] = place(SHELF.long + (i + 0.5) * each, 0.04);
    // The lowest boards are splintered, each at another length.
    const short = i < 2 ? at.between(0.2, 0.9) : 0;
    at.tumbled([middle - short / 2 + (i === 1 ? short : 0), y, z], [half * 2 - 0.06 - short, 0.07, each - 0.025], [lean, 0, 0], fine(shaded(at.pick(PLANK), 0.85 + at.next() * 0.35)), false);
    if (i % 2 === 0) {
      const [up, back] = place(SHELF.long + (i + 0.5) * each, -0.012);
      at.tumbled([middle, up, back], [half * 2 - 0.3, 0.025, 0.05], [lean, 0, 0], fine(BRASS), false);
    }
  }
  for (const s of [-1, 1] as const) {
    const [y, z] = place((SHELF.long + long) / 2 - 0.1, 0.2);
    at.tumbled([middle + s * half, y, z], [0.09, 0.28, long - SHELF.long + 0.2], [lean, 0, 0], fine(TINT.steelDark), false);
    const [low, front] = place(SHELF.long + 0.5, 0.1);
    at.mesh.bar([middle + s * (half - 0.05), low, front], [middle + s * (half - 0.05), 9, front], 0.03, fine(TINT.steelDark), 5);
  }
}

export function boards(at: Fitter): void {
  const { mesh } = at;
  const { y, west, east, z0, west1, east0, z1, cross } = BOARDS;
  planks(at, west, [z0, west1], y);
  planks(at, east, [east0, z1], y);
  planks(at, [west[1], east[0]], [cross, z1 - 0.2], y, "x");
  rail(at, [west[1] - 0.03, y, z0 + 0.4], [west[1] - 0.03, y, 53.8], BRASS, 0.9);
  rail(at, [east[0] + 0.03, y, 57], [east[0] + 0.03, y, cross], BRASS, 0.9);
  // Where he has to leap: a tongue of planks on either side, and paint that somebody has put there.
  for (const s of [-1, 1] as const) for (let i = 0; i < 4; i++) mesh.box(s * 2.24, y + 0.004, 54.55 + i * 0.5, 0.34, 0.012, 0.26, fine(shaded(BRASS, 1.4), { glow: 0.5 }));
  // Cartons as the rules have them, and smaller ones at the back where nobody walks.
  for (const [a, b, c, d] of CARTONS) for (const [low, high] of [[0, 0.58], [0.6, 1.1]] as const) {
    const f = frame((a + b) / 2, (c + d) / 2, low > 0 ? 0.06 : 0, y);
    at.slab(f, [-(b - a) / 2 + 0.02, (b - a) / 2 - 0.02], [low, high], [-(d - c) / 2 + 0.02, (d - c) / 2 - 0.02], fine(hex("#a08a5e")), "u");
    at.slab(f, [-(b - a) / 2, (b - a) / 2], [low + 0.24, low + 0.3], [-(d - c) / 2, (d - c) / 2], fine(TINT.cream), "u");
  }
  for (const [x, from, to] of [[4.5, 44.6, 52.8], [-4.5, 57.8, 64]] as const) for (let z = from; z < to; z += at.between(0.45, 0.8)) at.tumbled([x + at.between(-0.25, 0.25), y + 0.2, z], [at.between(0.36, 0.7), 0.38, at.between(0.3, 0.5)], [0, at.next() * 6, 0]);
  for (const s of [-1, 1] as const) {
    const wall = frame(s * 4.9, (z0 + z1) / 2, -s * HALF, y);
    at.panel(wall, [-(z1 - z0) / 2, (z1 - z0) / 2], [0, 4], 0.002, { color: hex("#47685c"), skin: Skin.plaster, id: mesh.freshId() });
  }
  reading(at, [-4.6, y, 46.2], 0.8, 5);
  reading(at, [4.6, y, 57.6], 0.8, 5);
  // The beams between the pairs, painted so that he sees where to stand.
  for (let i = 0; i < TOPS.pairs; i++) {
    const z = beamAt(i);
    mesh.box(0, TOPS.y - 0.24, z, 11.2, 0.23, TOPS.beam * 2, fine(TINT.steelDark), "");
    for (let x = -2.8; x < 3; x += 0.7) mesh.box(x, TOPS.y - 0.012, z, 0.34, 0.016, TOPS.beam * 1.7, fine(shaded(BRASS, 1.3), { glow: 0.3 }));
  }
}
