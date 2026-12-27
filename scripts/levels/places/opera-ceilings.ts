import { PROMPT } from "../../../src/levels/places/opera-below";
import { TURRET } from "../../../src/levels/places/opera-above";
import { HOUSE } from "../../../src/levels/places/opera-plan";
import type { Wall } from "../../../src/levels/world";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { L, type Look, type Site, tint } from "./opera-kit";

/**
 * Ceilings of the rooms round about the house and its stage, and their roofs for whoever looks down on them from the dome, the golden stair or the
 * stair around the outside. The rules know nothing of them; only the camera keeps below. Where there is none the night belongs:
 * over the stage, the terraces, the sea of boards and the stalls.
 */

const { sin, cos, PI, max, round } = Math;
const DEG = PI / 180;
/** Bays with ribs of gilt, or boards on beams. */
type Kind = "bays" | "boards";
interface Lid {
  x: readonly [number, number];
  z: readonly [number, number];
  /** Its underside; and its roof, which closes the wall above a lower door as well. */
  y: number;
  up: number;
  kind: Kind;
  looks: readonly [Look, Look];
}
const lid = (x: Lid["x"], z: Lid["z"], y: number, up: number, kind: Kind, ...looks: [Look, Look]): Lid => ({ x, z, y, up, kind, looks });
const [WINE, TEAL, BLUSH, BOOK, WOOD, RAW] = [
  [tint(L.wine, 1.05), tint(L.plum, 1.1)], [tint(L.teal, 0.72), tint(L.teal, 0.6)], [tint(L.blush, 0.72), tint(L.lilac, 0.8)],
  [tint(L.walnut, 0.95), tint(L.oak, 0.72)], [tint(L.oak, 0.7), tint(L.walnut, 0.82)], [tint(L.pine, 0.5), tint(L.oak, 0.56)],
] as unknown as [Look, Look][] as [[Look, Look], [Look, Look], [Look, Look], [Look, Look], [Look, Look], [Look, Look]];

const LIDS: readonly Lid[] = [
  // The interval: steps, salon, lamp room, mirrors.
  lid([-48.7, -36.7], [310.9, 316.1], 10.4, 10.8, "bays", ...WINE), lid([-67.4, -48.6], [302.6, 321.4], 8.4, 8.8, "bays", ...WINE),
  lid([-62.4, -57.6], [298.2, 302.7], 7.6, 8.8, "boards", ...TEAL), lid([-65.4, -50.6], [283.6, 298.4], 7.6, 8, "boards", ...TEAL),
  lid([-59.4, -54.6], [280.3, 283.7], 7.6, 9.8, "boards", ...TEAL), lid([-66.4, -45.6], [259.6, 280.4], 9.4, 9.8, "bays", ...BLUSH),
  // The wardrobe, with the ramp up to it and the way to the ballroom.
  lid([-37.4, -30.6], [385.4, 398.7], 4.6, 5, "boards", ...RAW), lid([-38.4, -21.6], [398.6, 411.5], 4.6, 5, "boards", ...TEAL), lid([-21.7, -15.9], [400.6, 409.4], 4.6, 7.6, "boards", ...TEAL),
  // The library, the shop, and the machines of the weather.
  lid([-2.6, 2.6], [421.2, 433.7], 4.4, 7.8, "boards", ...RAW), lid([-12.4, 12.4], [433.6, 456.4], 7.4, 8.1, "bays", ...BOOK), lid([-17.8, -12.3], [446, 452], 4.4, 7.8, "boards", ...BOOK),
  lid([-38.4, -17.6], [442.6, 455.4], 5.7, 6.1, "boards", ...WOOD), lid([-53, -47], [401.3, 406.1], 6, 9, "boards", ...RAW), lid([-57.4, -42.6], [382.6, 401.4], 6, 6.4, "boards", ...RAW),
  lid([-52.4, -45.6], [371.2, 382.7], 6, 6.4, "boards", ...RAW), lid([-45.7, -41.3], [371.2, 376.8], 6, 6.4, "boards", ...RAW), lid([-41.4, -16.8], [368.6, 379.4], 6, 6.4, "boards", ...RAW),
  lid([-17, 2.6], [366.8, 388.4], 8.2, 8.6, "boards", ...RAW),
];
/** Walls over doors, up to the ceiling of the higher room: along x or z, from and to, at, low, high. */
const OVER_DOORS: readonly (readonly ["x" | "z", number, number, number, number, number, Look])[] = [
  ["z", 310.9, 316.1, -48.7, 8.4, 10.4, L.plum], ["x", -59.2, -51.4, 259.7, 7.6, 9.4, L.blush], ["z", 445.2, 452.8, -38.4, 5.7, 9, L.navy], ["z", 371.6, 376.4, -16.9, 6, 8.2, L.brick],
  // The shop is higher than its walls: a painted board runs round about.
  ["x", -38.3, -17.7, 442.7, 4.7, 5.7, L.walnut], ["x", -38.3, -17.7, 455.3, 4.7, 5.7, L.walnut], ["z", 442.7, 455.3, -17.7, 4.4, 5.7, L.walnut], ["z", 442.7, 455.3, -38.3, 4.7, 5.7, L.walnut],
];
/** The bent corridor behind the boxes, and the two round stairs. */
const BENT = { r0: 31.2, r1: 38, from: 213.4, to: 267.8, y: 10.4, n: 6 } as const;
const ROUND = [{ ...PROMPT, r: 10.6, y: 7.6, tip: 8 }, { ...TURRET, r: 9.9, y: 20.9, tip: 25.5 }] as const;

function flat({ mesh: m }: Site, { x: [x0, x1], z: [z0, z1], y, up, kind, looks }: Lid): void {
  const [wide, deep] = [x1 - x0, z1 - z0];
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const under = (a0: number, a1: number, b0: number, b1: number, look: Look, h = y): void => m.quad([a0, h, b0], [a1, h, b0], [a1, h, b1], [a0, h, b1], look, [0, -1, 0]);
  if (kind === "bays") {
    const [nx, nz] = [max(1, round(wide / 3.1)), max(1, round(deep / 3.1))];
    const [w, d] = [wide / nx, deep / nz];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [px, pz] = [x0 + (i + 0.5) * w, z0 + (j + 0.5) * d];
      under(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, looks[(i + j) % 2]!);
      // A star in every bay.
      for (let k = 0; k < 4; k++) {
        const a = (k * PI) / 2;
        const p = (r: number, b: number): Vec3 => [px + sin(b) * r, y - 0.02, pz + cos(b) * r];
        m.quad(p(0, a), p(0.24, a - PI / 4), p(0.85, a), p(0.24, a + PI / 4), L.gilt, [0, -1, 0]);
      }
    }
    for (let i = 0; i <= nx; i++) m.box(x0 + i * w, y - 0.2, cz, 0.24, 0.2, deep, tint(L.gilt, 0.82), "t");
    for (let j = 0; j <= nz; j++) m.box(cx, y - 0.17, z0 + j * d, wide, 0.17, 0.2, tint(L.gilt, 0.82), "t");
  } else {
    const long = wide > deep;
    const n = max(3, round((long ? deep : wide) / 0.75));
    for (let i = 0; i < n; i++) {
      const [a, b] = long ? [z0 + (i * deep) / n, z0 + ((i + 1) * deep) / n] : [x0 + (i * wide) / n, x0 + ((i + 1) * wide) / n];
      if (long) under(x0, x1, a, b, looks[i % 2]!);
      else under(a, b, z0, z1, looks[i % 2]!);
    }
    const beams = max(1, round((long ? wide : deep) / 3.4));
    for (let i = 0; i <= beams; i++) {
      if (long) m.box(x0 + 0.2 + (i * (wide - 0.4)) / beams, y - 0.26, cz, 0.28, 0.26, deep, L.char, "t");
      else m.box(cx, y - 0.26, z0 + 0.2 + (i * (deep - 0.4)) / beams, wide, 0.26, 0.28, L.char, "t");
    }
  }
  // The roof: slates in rows, with a seam of lead between them.
  m.box(cx, y + 0.01, cz, wide, up - y, deep, tint(L.slate, 0.62), "b");
  const rows = round(deep / 2.4);
  for (let i = 1; i < rows; i++) m.box(cx, up, z0 + (i * deep) / rows, wide, 0.07, 0.16, tint(L.silver, 0.55), "b");
}

export function buildCeilings(site: Site): void {
  const { mesh: m } = site;
  for (const one of LIDS) flat(site, one);
  for (const [along, from, to, at, low, high, look] of OVER_DOORS) {
    const [mid, long] = [(from + to) / 2, to - from];
    if (along === "x") m.box(mid, low, at, long, high - low, 0.3, look, "");
    else m.box(at, low, mid, 0.3, high - low, long, look, "");
  }
  const { r0, r1, from, to, y } = BENT;
  const at = (deg: number, r: number, h: number): Vec3 => [HOUSE.x + sin(deg * DEG) * r, h, HOUSE.z + cos(deg * DEG) * r];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    m.quad(at(a, r0, y), at(b, r0, y), at(b, r1, y), at(a, r1, y), WINE[i % 2]!, [0, -1, 0]);
    m.quad(at(a, r0, y + 0.3), at(b, r0, y + 0.3), at(b, r1, y + 0.3), at(a, r1, y + 0.3), tint(L.slate, i % 2 ? 0.62 : 0.56), [0, 1, 0]);
    m.bar(at(a, r0 + 0.3, y - 0.05), at(a, r1 - 0.3, y - 0.05), 0.1, tint(L.gilt, 0.82), 5);
  }
  for (const r of [r0 + 0.5, (r0 + r1) / 2, r1 - 0.5]) m.wire(Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, r, y - 0.05)), 0.08, tint(L.gilt, 0.82), 5);
  for (const { x, z, r, y: h, tip } of ROUND) for (let i = 0; i < 24; i++) {
    const [a, b] = [(i * PI) / 12, ((i + 1) * PI) / 12];
    const p = (q: number, c: number, up: number): Vec3 => [x + sin(c) * q, up, z + cos(c) * q];
    m.quad(p(0.1, a, h), p(0.1, b, h), p(r, b, h), p(r, a, h), i % 2 ? tint(L.plum, 1.15) : tint(L.violet, 0.62), [0, -1, 0]);
    m.quad(p(r + 0.3, a, h + 0.05), p(r + 0.3, b, h + 0.05), p(0.1, b, tip), p(0.1, a, tip), tint(L.slate, i % 2 ? 0.66 : 0.58), [0, 1, 0]);
    if (i % 3 === 0) m.bar(p(0.4, a, h - 0.08), p(r, a, h - 0.08), 0.11, tint(L.brass, 0.85), 5);
  }
  // Over the dock the wall of the stair goes on, up to its ceiling.
  for (let i = 0; i < 6; i++) {
    const p = (k: number, up: number): Vec3 => [PROMPT.x + sin((60 + k * 5.6) * DEG) * 10.3, up, PROMPT.z + cos((60 + k * 5.6) * DEG) * 10.3];
    m.twoSided(p(i, -2.9), p(i + 1, -2.9), p(i + 1, 7.7), p(i, 7.7), tint(L.slate, i % 2 ? 0.78 : 0.7));
  }
}

/** What the camera has to stay below. */
export const KEEPS: readonly Wall[] = [
  ...LIDS.map(({ x, z, y, up }): Wall => ({ shape: "box", x: (x[0] + x[1]) / 2, z: (z[0] + z[1]) / 2, hw: (x[1] - x[0]) / 2, hd: (z[1] - z[0]) / 2, low: y - 0.2, high: max(up, y + 0.4) })),
  ...Array.from({ length: BENT.n }, (_, i): Wall => {
    const each = (BENT.to - BENT.from) / BENT.n;
    const [deg, r] = [(BENT.from + (i + 0.5) * each) * DEG, (BENT.r0 + BENT.r1) / 2 + 0.1];
    return { shape: "box", x: HOUSE.x + sin(deg) * r, z: HOUSE.z + cos(deg) * r, hw: BENT.r1 * sin((each / 2) * DEG), hd: 3.3, turn: deg, low: BENT.y - 0.1, high: BENT.y + 0.4 };
  }),
  ...ROUND.map(({ x, z, r, y }): Wall => ({ shape: "post", x, z, r, low: y - 0.1, high: y + 0.4 })),
];
