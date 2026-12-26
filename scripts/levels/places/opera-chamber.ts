import { CHAMBER, PIT, STAGE, TROUGHS, WHEEL } from "../../../src/levels/places/opera-plan";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { around, fine, frameAt, L, light, type Look, mask, orb, type Site, tint } from "./opera-kit";
import { pipe } from "./opera-organ";

/** The orchestra's chamber under the stage, and the lift in the boards that goes down to it. */

const { sin, cos, PI, max, min } = Math;
/** How thick the lift is: so deep is the hole in the chamber's floor that it settles into. */
const DEEP = 0.82;

/** The boards of the stage: those that stay, or, in the lift's own metres, those that go down. The strokes run on over the seam. */
export function stageBoards({ mesh: m }: Pick<Site, "mesh">, lift: boolean): void {
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  const [hw, hd] = [PIT.hw - (lift ? 0.015 : 0), PIT.hd - (lift ? 0.015 : 0)];
  const [ox, oz] = lift ? [PIT.x, PIT.z] : [0, 0];
  const lay = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, look: Look): void => {
    if (x1 - x0 > 0.02) m.box((x0 + x1) / 2 - ox, low, (z0 + z1) / 2 - oz, x1 - x0, high - low, z1 - z0, look, "");
  };
  const [x0, x1, z0, z1] = [PIT.x - hw, PIT.x + hw, PIT.z - hd, PIT.z + hd];
  const [front, back] = [STAGE.z - STAGE.hd, STAGE.z + STAGE.hd];
  if (lift) lay(x0, x1, z0, z1, -DEEP, -0.08, L.ink);
  else {
    lay(-STAGE.hw, STAGE.hw, front, z0, -0.9, -0.08, L.ink);
    lay(-STAGE.hw, STAGE.hw, z1, back, -0.9, -0.08, L.ink);
    for (const [a, b] of [[-STAGE.hw, x0], [x1, STAGE.hw]] as const) lay(a, b, z0, z1, -0.9, -0.08, L.ink);
  }
  for (let i = 0; i < 24; i++) {
    const [a, b] = [-14.985 + i * 1.25, -13.765 + i * 1.25];
    const look = { ...tint([L.plum, L.walnut, L.plum][i % 3]!, 1.2 + (i % 2) * 0.12), id: ids[i % 3]! };
    if (lift) lay(max(a, x0), min(b, x1), z0, z1, -0.08, 0, look);
    else {
      lay(a, b, front, z0, -0.08, 0, look);
      lay(a, b, z1, back, -0.08, 0, look);
      lay(a, min(b, x0), z0, z1, -0.08, 0, look);
      lay(max(a, x1), b, z0, z1, -0.08, 0, look);
    }
  }
  if (!lift) return;
  // The rose inlaid where she will stand.
  for (const r of [3.1, 3.3, 7.2, 10.6, 10.8]) m.wire(Array.from({ length: 97 }, (_, j): Vec3 => [r * sin((PI * j) / 48), 0.012, r * cos((PI * j) / 48)]), 0.037, L.gilt);
  around(24, (a) => {
    for (const side of [-1, 1]) m.bar([sin(a) * 10.5, 0.015, cos(a) * 10.5], [sin(a + side * 0.12) * 7.4, 0.015, cos(a + side * 0.12) * 7.4], 0.035, L.bronze);
  });
}

/** What opens in the lift's boards once it has come down: two troughs of worn iron. Zero is the middle of the chamber's floor. */
export function troughs(m: PaintMesh): void {
  const { lanes, r } = TROUGHS;
  for (const [lane, z] of lanes.entries()) {
    const at = z - CHAMBER.z;
    m.box(0, 0.004, at, CHAMBER.hw * 2 - 0.3, 0.014, r * 2 + 0.24, tint(L.steel, 0.6), "");
    m.box(0, 0.006, at, CHAMBER.hw * 2 - 0.3, 0.016, 0.5, tint(L.iron, 0.9), "");
    for (const side of [-1, 1]) m.box(0, 0.004, at + side * (r + 0.14), CHAMBER.hw * 2 - 0.3, 0.04, 0.12, L.iron, "");
    for (let i = 0; i < 12; i++) for (const side of [-1, 1]) {
      const [x, way] = [-11.6 + i * 2.1, lane ? -1 : 1];
      m.bar([x + way * 0.24, 0.026, at], [x - way * 0.12, 0.026, at + side * 0.42], 0.03, L.brass, 3);
    }
  }
}
/** The ring in the floor: staves of brass on violet wood, and the notes of her song all the way round. */
export function wheel(m: PaintMesh): void {
  const { r0, r1 } = WHEEL;
  const N = 60;
  const p = (a: number, q: number, y = 0): Vec3 => [sin(a) * q, y, cos(a) * q];
  const woods = [tint(L.rose, 0.66), tint(L.violet, 0.85)].map((look): Look => ({ ...look, id: m.freshId() }));
  const [gilt, brass] = [{ ...L.gilt, id: m.freshId() }, { ...L.brass, id: m.freshId() }];
  for (let i = 0; i < N; i++) {
    const [a, b] = [(i * PI * 2) / N, ((i + 1) * PI * 2) / N];
    m.quad(p(a, r1), p(b, r1), p(b, r0), p(a, r0), woods[Math.floor(i / 5) % 2]!, [0, 1, 0]);
    for (const [q, w] of [[r0 + 0.1, 0.1], [r1 - 0.1, 0.1]] as const) m.quad(p(a, q + w, 0.012), p(b, q + w, 0.012), p(b, q - w, 0.012), p(a, q - w, 0.012), gilt, [0, 1, 0]);
    for (let row = 0; row < 5; row++) {
      const q = 4.4 + row * 0.5;
      m.quad(p(a, q + 0.022, 0.01), p(b, q + 0.022, 0.01), p(b, q - 0.022, 0.01), p(a, q - 0.022, 0.01), brass, [0, 1, 0]);
    }
  }
  const ink = { ...fine(L.ivory), id: m.freshId() };
  around(20, (a, i) => {
    const q = 4.4 + ((i * 3) % 5) * 0.5;
    m.lathe(...p(a, q, 0.006), [[0.2, 0], [0.2, 0.012], [0, 0.014]], ink, 8);
    m.bar(p(a + 0.19 / q, q, 0.016), p(a + 0.19 / (q + 0.9), q + 0.9, 0.016), 0.03, ink, 3);
  });
}
/** One of the counterweights that hang over the stage, with zero at its foot. */
export function mass(m: PaintMesh): void {
  for (let i = 0; i < 7; i++) m.box(0, i * 0.17, 0, 2 - (i % 2) * 0.14, 0.155, 1.3, i % 2 ? L.steel : L.iron, "");
  m.box(0, 1.19, 0, 0.36, 0.14, 0.36, L.brass);
  for (const s of [-1, 1]) {
    m.bar([s * 0.8, 1.17, 0], [0, 1.36, 0], 0.06, L.rope);
    m.box(0, 0.4, s * 0.67, 0.7, 0.44, 0.03, L.ivory, "");
  }
}

export function buildChamber(site: Site): void {
  const { mesh: m } = site;
  const { x, z, hw, hd, y } = CHAMBER;
  // The floor around the hole for the lift, and the hole.
  m.box(x, y - DEEP - 0.5, z, PIT.hw * 2 + 0.1, 0.42, PIT.hd * 2 + 0.1, L.char, "t");
  const ids = [m.freshId(), m.freshId()];
  const rim = (hw - PIT.hw) / 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++) m.box(x - hw + ((i + 0.5) * hw) / 10, y - 1, z + s * (PIT.hd + rim), hw / 10 - 0.03, 1, rim * 2, { ...tint(L.walnut, 0.95 + 0.14 * (i % 2)), id: ids[i % 2]! }, "");
    for (let i = 0; i < 17; i++) m.box(x + s * (PIT.hw + rim), y - 1, z - PIT.hd + ((i + 0.5) * PIT.hd * 2) / 17, rim * 2, 1, (PIT.hd * 2) / 17 - 0.03, { ...tint(L.walnut, 0.95 + 0.14 * (i % 2)), id: ids[i % 2]! }, "");
    m.box(x, y + 0.004, z + s * (PIT.hd + 0.1), PIT.hw * 2 + 0.36, 0.02, 0.14, L.gilt, "");
    m.box(x + s * (PIT.hw + 0.1), y + 0.004, z, 0.14, 0.02, PIT.hd * 2 + 0.08, L.gilt, "");
  }
  // Four ranks of the great organ stand in the walls: silver to the north and south, bronze to the east and west.
  for (let side = 0; side < 4; side++) {
    const turn = (side * PI) / 2 + PI;
    const f = frameAt(m, x - sin(turn) * hw, y, z - cos(turn) * hd, turn);
    const long = hw * 2;
    const high = -0.9 - y;
    f.box(0, 0, -0.85, long + 1.4, high, 0.1, tint(L.violet, 0.75));
    f.box(0, 0, -0.29, long + 0.6, 0.5, 0.56, tint(L.walnut, 0.9), { bevel: 0.03 });
    f.box(0, 0.5, -0.28, long + 0.6, 0.08, 0.6, L.gilt, { bevel: 0.03 });
    f.box(0, high - 0.34, -0.25, long + 0.6, 0.34, 0.6, L.plum, { bevel: 0.05 });
    f.box(0, high - 0.4, -0.22, long + 0.6, 0.07, 0.62, L.gilt, { bevel: 0.02 });
    const n = 33;
    for (let i = 0; i < n; i++) {
      const px = ((i + 0.5) / n - 0.5) * (long - 0.5);
      const wave = 0.5 + 0.5 * cos((i - 16) * 0.39);
      if (Math.abs(i - 16) < 2) continue;
      const [ax, ay, az] = f.at(px, 0.58, -0.42);
      pipe(m, ax, ay, az, 2 + wave * 1.05, 0.21 + wave * 0.06, turn, side % 2 ? (i % 2 ? L.bronze : tint(L.bronze, 1.25)) : i % 2 ? L.silver : tint(L.silver, 0.86));
    }
    // A face looks out of every rank; it has waited all night.
    f.box(0, 0.58, -0.6, 2.6, high - 0.9, 0.3, tint(L.wine, 0.9), { bevel: 0.04 });
    mask(m, f, 0, 2, -0.42, side, 3);
    for (const s of [-1, 1]) {
      m.lathe(...f.at(s * 1.42, 0.58, -0.3), [[0.17, 0], [0.17, 0.12], [0.1, 0.2], [0.09, 2.6], [0.18, 2.76], [0.18, 2.94]], fine(L.gilt), 9);
      m.lathe(...f.at(s * 6.6, high - 0.95, 0.1), [[0, 0], [0.13, 0.1], [0.13, 0.34], [0.05, 0.42]], L.glass, 7);
      f.bar([s * 6.6, high - 0.53, 0.1], [s * 6.6, high - 0.3, -0.05], 0.03, L.brass, 4);
      const [lx, , lz] = f.at(s * 6.6, 0, 1.4);
      light(site, lx, y + 2.4, lz, side % 2 ? "#ffb98c" : "#c9b4ff", 1.5, 9.5);
    }
    // Under the boards that are left of the stage: joists, and the edge from which the curtain hangs.
    for (let i = 0; i < 13; i++) f.box(-12 + i * 2, high - 0.16, 1, 0.16, 0.16, 2, L.char);
    f.box(0, high - 0.02, 2.04, long - 4, 0.9, 0.08, L.plum);
    f.box(0, high - 0.02, 2.09, long - 4, 0.12, 0.06, L.gilt);
    // Desks of the players lean in the corners of the ceiling's shadow, flat against the case.
    for (const s of [-1, 1]) for (const [k, px] of [3.6, 9.2].entries()) {
      f.sheet([[s * px - 0.34, 0.62, 0.015], [s * px + 0.34, 0.62, 0.015], [s * px + 0.34, 1.08, -0.02], [s * px - 0.34, 1.08, -0.02]], [0, 0, 1], fine(k ? L.ivory : L.blush));
      for (let line = 0; line < 4; line++) f.bar([s * px - 0.27, 0.7 + line * 0.09, 0.02], [s * px + 0.27, 0.7 + line * 0.09, 0.02], 0.007, L.ink, 3);
    }
  }
  light(site, x, y + 3.2, z, "#e9c4ff", 1.1, 12);
  // Mouths in the walls where the thunder comes from, and goes to.
  for (const lane of TROUGHS.lanes) for (const s of [-1, 1]) {
    const f = frameAt(m, x + s * (hw + 0.1), y, lane, (-s * PI) / 2);
    f.box(0, 0, -0.1, 2.1, 1.75, 0.34, L.iron, { bevel: 0.05 });
    for (let i = 0; i < 12; i++) f.sheet([[0, 0.8, 0.09], [0.78 * sin((i * PI) / 6), 0.8 + 0.76 * cos((i * PI) / 6), 0.09], [0.78 * sin(((i + 1) * PI) / 6), 0.8 + 0.76 * cos(((i + 1) * PI) / 6), 0.09], [0, 0.8, 0.09]], [0, 0, 1], L.ink);
    m.wire(Array.from({ length: 13 }, (_, i) => f.at(0.84 * sin((i * PI) / 6), max(0.04, 0.8 + 0.82 * cos((i * PI) / 6)), 0.1)), 0.08, L.brass, 6);
    orb(m, ...f.at(0, 1.6, 0.12), 0.1, L.steel, 6);
  }
}
