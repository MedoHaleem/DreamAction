import { OVERHEAD } from "../../../src/levels/places/opera-beyond";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { arch, around, column, fine, frameAt, L, light, orb, type Site, tint } from "./opera-kit";
import { curl, sweep } from "./opera-ground";

/**
 * What lies below the stair around the outside of the ballroom, where every sound stops: a court with a fountain whose water stands
 * still in the air, black cypresses, a wall that keeps the night out; and beside the stair the muses, each with a finger before a
 * face that has no mouth.
 */

const { sin, cos, PI, max } = Math;
const DEG = PI / 180;
const C = { x: OVERHEAD.x, z: OVERHEAD.z, r0: 21.6, r1: 35, from: -4, to: 74, y: -0.4 } as const;
const at = (deg: number, r: number, y: number): Vec3 => [C.x + sin(deg * DEG) * r, y, C.z + cos(deg * DEG) * r];
/** How high the stair is there. */
const stairs = (deg: number): number => 9 - (max(0, deg) / 77) * 9;

function muse(m: PaintMesh, deg: number, kind: number): void {
  const [x, y, z] = at(deg, 22.3, stairs(deg) + 0.1);
  const f = frameAt(m, x, y, z, (deg + 180) * DEG);
  const body = fine(tint(kind % 2 ? L.marble : L.ivory, 0.92));
  // Her pillar comes up from the court; its capital is as high as the rail.
  column(m, x, C.y, z, y - C.y, 0.34, L.marble, 9);
  m.lathe(x, y, z, [[0.5, 0], [0.5, 0.14], [0.36, 0.2], [0.42, 0.5], [0.3, 1.2], [0.2, 1.62], [0.33, 2.05], [0.3, 2.22], [0.09, 2.36], [0.09, 2.46]], body, 10);
  m.lathe(x, y + 2.44, z, [[0.08, 0], [0.19, 0.12], [0.21, 0.28], [0.14, 0.42], [0, 0.47]], body, 9);
  orb(m, ...f.at(0, 2.86, -0.2), 0.12, body, 6);
  // One arm hangs, the other lays a finger where her mouth should be.
  f.bar([0.3, 2.1, 0], [0.42, 1.55, 0.1], 0.075, body, 6);
  f.bar([0.42, 1.55, 0.1], [0.34, 1.05, 0.26], 0.06, body, 6);
  f.bar([-0.3, 2.1, 0], [-0.44, 1.75, 0.24], 0.075, body, 6);
  f.bar([-0.44, 1.75, 0.24], [-0.05, 2.42, 0.3], 0.055, body, 6);
  f.bar([-0.05, 2.42, 0.3], [-0.01, 2.66, 0.23], 0.022, body, 5);
  f.box(0, 2.5, 0.2, 0.16, 0.025, 0.02, L.wine);
}

export function buildCourt(site: Site): void {
  const { mesh: m, next } = site;
  // Under the stair a band of stucco with a gilt edge, and arches on slim pillars.
  const n = 30;
  for (let i = 0; i < n; i++) {
    const [a, b] = [-14 + (i * 91) / n, -14 + ((i + 1) * 91) / n];
    const [ya, yb] = [stairs(a), stairs(b)];
    m.quad(at(a, 21.62, ya - 1.1), at(b, 21.62, yb - 1.1), at(b, 21.62, yb + 0.02), at(a, 21.62, ya + 0.02), tint(L.blush, i % 2 ? 0.8 : 0.74));
    m.bar(at(a, 21.68, ya - 1.05), at(b, 21.68, yb - 1.05), 0.09, L.gilt, 5);
    m.bar(at(a, 21.68, ya - 0.05), at(b, 21.68, yb - 0.05), 0.06, L.gilt, 5);
  }
  for (const deg of [-12, 0, 12, 24, 36, 48]) {
    const high = stairs(deg + 6) - 1.3;
    if (deg > 0) column(m, ...at(deg, 21.1, C.y), stairs(deg) - 1.1 - C.y, 0.26, L.marble, 9);
    const f = frameAt(m, ...at(deg + 6, 21.5, 0), (deg + 6) * DEG);
    if (high > 3) arch(f, 0, high - 1.9, 4, 0.02, 0.13, L.gilt, 10, 1.5);
    curl(f, 0, high - 0.1, 0.1, 0.4, L.gilt, 0.08, 1.5);
  }
  for (const [i, deg] of [15, 37, 59].entries()) muse(m, deg, i);

  // The court: rings of flagstones, darker and lighter by turns.
  const ids = [m.freshId(), m.freshId()];
  for (let ring = 0; ring < 9; ring++) for (let i = 0; i < 20; i++) {
    const [ra, rb] = [18 + ring * 1.95, 18 + (ring + 1) * 1.95 - 0.07];
    const [a, b] = [C.from + ((i + (ring % 2) * 0.5) * (C.to - C.from)) / 20, C.from + ((i + 1 + (ring % 2) * 0.5) * (C.to - C.from)) / 20 - 0.18];
    m.quad(at(a, rb, C.y), at(b, rb, C.y), at(b, ra, C.y), at(a, ra, C.y), { ...tint((i + ring) % 2 ? L.slate : L.blue, 0.72 + 0.12 * next()), id: ids[(i + ring) % 2]! }, [0, 1, 0]);
  }
  // Its wall, with a lamp on every other pier; the stars stand right behind it.
  for (let i = 0; i < 12; i++) {
    const [a, b] = [C.from + (i * (C.to - C.from)) / 12, C.from + ((i + 1) * (C.to - C.from)) / 12];
    m.twoSided(at(a, C.r1, C.y - 1), at(b, C.r1, C.y - 1), at(b, C.r1, 2.5), at(a, C.r1, 2.5), tint(L.violet, i % 2 ? 0.74 : 0.8));
    m.bar(at(a, C.r1, 2.55), at(b, C.r1, 2.55), 0.16, L.marble, 6);
    const [x, , z] = at(a, C.r1 - 0.05, 0);
    column(m, x, C.y, z, 3.4, 0.3, L.marble, 8);
    if (i % 2 === 0) continue;
    orb(m, x, 3.35, z, 0.3, L.moonlit, 8);
    light(site, ...at(a, C.r1 - 1.6, 3), "#a9c4ff", 1.2, 9);
  }
  for (const [deg, r, high] of [[4, 32.6, 6.4], [13, 33.2, 7.4], [22, 32.8, 6], [31, 33.4, 7.8], [50, 33.2, 7], [58, 32.6, 6.2], [66, 33.2, 7.6], [8, 25.2, 4.6], [63, 25.4, 4.4]] as const) {
    const [x, , z] = at(deg, r, 0);
    m.lathe(x, C.y, z, [[0.16, 0], [0.16, 0.5], [0.85, 0.7], [0.95, 1.6], [0.62, high * 0.62], [0, high]], tint(L.moss, 0.62 + 0.1 * (r % 1)), 8);
  }

  // The fountain. Its singer has her head thrown back; the water left her and never came down.
  const [fx, , fz] = at(36, 28.2, 0);
  m.lathe(fx, C.y, fz, [[3.4, 0], [3.5, 0.5], [3.3, 0.72], [3.1, 0.72], [3, 0.4], [0, 0.4]], L.marble, 20);
  m.lathe(fx, C.y + 0.42, fz, [[3, 0], [0, 0.02]], { ...tint(L.teal, 1.3), glow: 0.35 }, 20);
  m.lathe(fx, C.y + 0.4, fz, [[0.6, 0], [0.34, 0.5], [0.3, 1.3], [1.5, 1.9], [1.62, 2.1], [1.4, 2.1], [0.3, 1.85]], L.marble, 14);
  m.lathe(fx, C.y + 2.3, fz, [[0.55, 0], [0.42, 0.5], [0.2, 1.2], [0.32, 1.6], [0.09, 1.86], [0.2, 2.06], [0.17, 2.3], [0, 2.4]], L.gilt, 10);
  for (const s of [-1, 1]) m.wire([[0.28, 3.85], [0.75, 4.1], [1, 4.75]].map(([r, y]): Vec3 => [fx + s * r! * cos(36 * DEG), C.y + y!, fz - s * r! * sin(36 * DEG)]), 0.07, L.gilt, 5);
  const water = { ...L.glass, glow: 0.9 };
  around(9, (a, i) => {
    const tall = i % 3 === 0 ? 1.5 : 0.95;
    const p = (k: number): Vec3 => [fx + sin(a) * (0.12 + 2.35 * k), C.y + 4.75 + tall * 4 * k * (1 - k) * 0.9 - 3.6 * k * k, fz + cos(a) * (0.12 + 2.35 * k)];
    // It breaks off half way down: from there on only drops hang in the air.
    m.wire(Array.from({ length: 8 }, (_, k) => p((k / 7) * 0.62)), 0.055, water, 5);
    for (let k = 0; k < 5; k++) orb(m, ...p(0.68 + k * 0.075), 0.085 - k * 0.008, water, 5);
  });
  for (const [r, y] of [[1.1, 1.2], [2, 0.75]] as const) m.wire(sweep({ x: fx, z: fz }, r, 0, 360, 24, C.y + 0.46 + y * 0.01), 0.03, water, 4);
  light(site, fx, 3.4, fz, "#bfe0ff", 2.4, 13);
  light(site, ...at(36, 23.6, 1.6), "#ffcf9a", 1.1, 7);
}
