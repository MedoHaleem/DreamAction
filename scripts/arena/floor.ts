import type { Lamp, Solid } from "../../src/ui/campaign/town/layout";
import { FINE_STROKES, hex, type Look, PaintMesh, random, Skin, type Vec3 } from "../../src/ui/campaign/town/mesh";
import type { Elsewhere } from "../../src/ui/campaign/town/view";
import { POSTS, TUNE } from "../../src/arena/fight";

/** The grey arena: a round stone floor under the painted sky, marked like the face of a clock. */

const { sin, cos, PI } = Math;
/** Corners of the circle; every ring of stones has a count that divides it. */
const PARTS = 72;
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const at = (turn: number, r: number, y: number): Vec3 => [sin(turn) * r, y, cos(turn) * r];

/** A flat piece between two angles and two radii. */
function slab(mesh: PaintMesh, [a, b]: readonly [number, number], [near, far]: readonly [number, number], y: number, look: Look): void {
  mesh.quad(at(a, far, y), at(b, far, y), at(b, near, y), at(a, near, y), look, [0, 1, 0]);
}

/** What the camera must not go through. */
export const POST_SOLIDS: readonly Solid[] = POSTS.map(({ x, z, r, h }) => ({ kind: "post", x, z, r, h }));

export function arenaFloor(): Elsewhere {
  const mesh = new PaintMesh();
  const next = random(12);
  const stones = ["#8f93a4", "#9da0ad", "#83889c"].map((color): Look => ({ color: hex(color), skin: Skin.stone, id: mesh.freshId() }));
  const rings = [0, 1.6, 3.4, 5.4, 7.6, 9.8, 12, TUNE.floor];
  for (let ring = 0; ring < rings.length - 1; ring++) {
    const [near, far] = [rings[ring]!, rings[ring + 1]!];
    const count = 12 * (ring < 2 ? 1 : ring < 5 ? 2 : 3);
    for (let i = 0; i < count; i++) {
      const [a, b] = [(i / count) * PI * 2, ((i + 1) / count) * PI * 2];
      const look = stones[Math.floor(next() * stones.length)]!;
      // Every ring is cut at the same angles, or the sky would show through between two of them.
      const cuts = PARTS / count;
      for (let k = 0; k < cuts; k++) slab(mesh, [mix(a, b, k / cuts), mix(a, b, (k + 1) / cuts)], [near, far], 0, look);
    }
  }
  // The twelve hours, and the edge, which has to be seen at a glance.
  const hour: Look = { color: hex("#d8a64a"), glow: 0.75, id: mesh.freshId(), map: FINE_STROKES };
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * PI * 2;
    const half = i % 3 ? 0.008 : 0.018;
    slab(mesh, [turn - half, turn + half], [i % 3 ? 12.5 : 11.9, 13.3], 0.012, hour);
  }
  const edge: Look = { color: hex("#4a5273"), skin: Skin.stone, id: mesh.freshId() };
  const under: Look = { color: hex("#333a58"), skin: Skin.stone, id: mesh.freshId() };
  for (let i = 0; i < PARTS; i++) {
    const [a, b] = [(i / PARTS) * PI * 2, ((i + 1) / PARTS) * PI * 2];
    const [near, far, top] = [TUNE.floor - 0.25, TUNE.floor + 0.25, 0.22];
    slab(mesh, [a, b], [near, far], top, edge);
    const middle = (a + b) / 2;
    mesh.quad(at(b, near, 0), at(a, near, 0), at(a, near, top), at(b, near, top), edge, [-sin(middle), 0, -cos(middle)]);
    const deep = -1.4 - next() * 1.6;
    mesh.quad(at(a, far, deep), at(b, far, deep), at(b, far, top), at(a, far, top), under, [sin(middle), 0, cos(middle)]);
  }
  for (const { x, z, r, h } of POSTS) {
    mesh.lathe(x, 0, z, [[r, 0], [r, 0.18], [r * 0.86, 0.24], [r * 0.86, h - 0.2], [r, h - 0.14], [r, h], [0, h]], { color: hex("#8790ad"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES }, 14);
  }
  const lamps = Array.from({ length: 6 }, (_, i): Lamp => {
    const [x, y, z] = at((i / 6) * PI * 2 + 0.26, 10.5, 4.2);
    return { x, y, z, color: "#ffd9a0", power: 0.8, radius: 12, post: "none", halo: 0 };
  });
  return { mesh, lamps, walls: [], river: false };
}
