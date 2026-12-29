import { expect, test } from "vitest";
import { footing, pushOut } from "../../../src/levels/ground";
import { pharmacy } from "../../../src/levels/places/pharmacy";
import { path } from "../../../src/levels/places/pharmacy-way";
import { createWorld } from "../../../src/levels/play";
import { STRIDE } from "../../../src/ui/campaign/town/mesh";
import { place } from "./pharmacy";
import { PATCHES } from "./pharmacy-moods";

test("the still scenery of the pharmacy stays within what a frame can carry", () => {
  const { mesh } = place.build(pharmacy);
  expect(mesh.triangles).toBeLessThanOrEqual(650_000);
});

/** Where he walks there has to be something under his feet that is drawn: a patch of floor, or a face of the scenery that looks up. */
test("the way through the pharmacy has a floor that can be seen, from one side to the other", () => {
  const { data } = place.build(pharmacy).mesh;
  const CELL = 2;
  const faces = new Map<string, number[][]>();
  for (let i = 0; i < data.length; i += STRIDE * 3) {
    const [a, b, c] = [0, 1, 2].map((k) => data.slice(i + k * STRIDE, i + k * STRIDE + 3)) as [number[], number[], number[]];
    // Twice its size as seen from above; what does not look up is of no use here.
    if ((b[2]! - a[2]!) * (c[0]! - a[0]!) - (b[0]! - a[0]!) * (c[2]! - a[2]!) < 0.02) continue;
    const [xs, zs] = [[a[0]!, b[0]!, c[0]!], [a[2]!, b[2]!, c[2]!]];
    for (let x = Math.floor(Math.min(...xs) / CELL); x <= Math.max(...xs) / CELL; x++) for (let z = Math.floor(Math.min(...zs) / CELL); z <= Math.max(...zs) / CELL; z++) {
      const key = `${x} ${z}`;
      faces.set(key, [...(faces.get(key) ?? []), [...a, ...b, ...c]]);
    }
  }
  const isFace = (x: number, y: number, z: number): boolean => (faces.get(`${Math.floor(x / CELL)} ${Math.floor(z / CELL)}`) ?? []).some(([ax, ay, az, bx, by, bz, cx, cy, cz]) => {
    const side = (px: number, pz: number, qx: number, qz: number): number => (qz - pz) * (x - px) - (qx - px) * (z - pz);
    const [u, v, w] = [side(bx!, bz!, cx!, cz!), side(cx!, cz!, ax!, az!), side(ax!, az!, bx!, bz!)];
    return u >= 0 && v >= 0 && w >= 0 && Math.abs((ay! * u + by! * v + cy! * w) / (u + v + w) - y) < 0.4;
  });
  const isPatch = (x: number, y: number, z: number): boolean => PATCHES.some(({ x: [x0, x1], z: [z0, z1], y: low = 0, rise = 0, across, disc, hole = 0 }) => {
    const far = Math.hypot(x - (x0 + x1) / 2, z - (z0 + z1) / 2);
    if (disc ? far > (x1 - x0) / 2 || far < hole : x < x0 || x > x1 || z < z0 || z > z1) return false;
    return Math.abs(low + rise * (across ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0)) - y) < 0.35;
  });
  const w = createWorld(pharmacy, { part: 0 });
  const bare = new Set<string>();
  // Between two planks there is a finger's width of nothing.
  const JOINT = [[0, 0], [0.04, 0], [-0.04, 0], [0, 0.04], [0, -0.04]] as const;
  let looked = 0;
  for (const [i, to] of path.entries()) {
    const from = path[i - 1];
    if (!from) continue;
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    for (let far = 0; far < long; far += 0.2) for (let side = -2; side <= 2; side += 0.2) {
      const k = far / long;
      const at = { x: from.x + (to.x - from.x) * k + ((to.z - from.z) / long) * side, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k - ((to.x - from.x) / long) * side };
      const under = footing(w, at, 0.5);
      // What moves is drawn where it is, and not here.
      if (!under || under.floor.mover !== undefined || under.floor.id !== undefined || Math.abs(under.y - at.y) > 0.5 || pushOut(w, { ...at, y: under.y }, 0.1, 1.6)) continue;
      looked++;
      if (!isPatch(at.x, under.y, at.z) && !JOINT.some(([dx, dz]) => isFace(at.x + dx, under.y, at.z + dz))) bare.add(`${at.x.toFixed(0)} ${under.y.toFixed(0)} ${at.z.toFixed(0)}`);
    }
  }
  expect(looked).toBeGreaterThan(20_000);
  expect([...bare]).toEqual([]);
});
