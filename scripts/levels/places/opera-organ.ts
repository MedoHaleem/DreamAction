import { MOUTHS, TERRACES } from "../../../src/levels/places/opera-plan";
import { type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { balustrade } from "./opera-front";
import { around, fine, frameAt, L, light, mask, orb, type Site, tint } from "./opera-kit";

/** The great organ stands along the whole east of the house. Three terraces step up before it, and he walks over its music. */

const { sin, cos, PI } = Math;
/** Where a dark face looks out of the case, and how high its terrace lies. */
const TOWERS = [[402, 0], [375.5, 2.5], [350, 5]] as const;

/** One pipe, with its lip and a slit that glows. `turn` is where its mouth looks. */
export function pipe(m: PaintMesh, x: number, y: number, z: number, high: number, r: number, turn = -PI / 2, look = L.silver): void {
  const lip = Math.min(high * 0.3, 2.4);
  m.lathe(x, y, z, [[r * 0.3, 0], [r, lip], [r, high], [r * 0.8, high], [r * 0.8, high - 0.4]], look, 11);
  for (const h of [lip, high - 0.24]) m.lathe(x, y + h, z, [[r, 0], [r * 1.1, 0.05], [r * 1.1, 0.14], [r, 0.19]], L.gilt, 11);
  const f = frameAt(m, x, y, z, turn);
  const [w, up] = [r * 0.46, lip + 0.2];
  f.box(0, up, r * 0.94, w * 2, r * 0.7, 0.06, L.ink);
  f.box(0, up, r * 0.97, w * 1.96, 0.05, 0.06, L.glass);
  // The upper lip is pressed in to a point, with ears at both sides.
  const top = up + r * 0.7;
  f.sheet([[-w, top, r * 1.02], [w, top, r * 1.02], [0, top + r * 1.5, r * 1.01], [-w, top, r * 1.02]], [0, 0, 1], tint(look, 0.62));
  for (const s of [-1, 1]) {
    f.box(s * (w + 0.02), up - 0.04, r * 0.96, 0.045, r * 0.8, 0.14, tint(look, 1.15));
    f.bar([s * w, top, r * 1.02], [0, top + r * 1.5, r * 1.01], 0.018, L.gilt, 4);
  }
}
/** A trumpet that points over the terrace: from here comes the breath. */
function trumpet(site: Site, y: number, z: number): void {
  const { mesh: m } = site;
  const n = 20;
  const rows = [[42.6, 0.2], [42, 0.22], [41.7, 0.26], [41.42, 0.36], [41.2, 0.54], [41.05, 0.8]] as const;
  const at = (row: number, i: number, k = 1): Vec3 => [rows[row]![0], y + rows[row]![1] * k * cos((i * PI * 2) / n), z + rows[row]![1] * k * sin((i * PI * 2) / n)];
  const last = rows.length - 1;
  const out = { ...L.brass, id: m.freshId() };
  // Inside it darkens towards the throat, and the throat is black.
  const inside = [L.ink, tint(L.bronze, 0.35), tint(L.bronze, 0.7), tint(L.bronze, 1.1)].map((look) => ({ ...fine(look), id: m.freshId() }));
  for (let i = 0; i < n; i++) {
    for (let row = 0; row < last; row++) m.quad(at(row, i), at(row + 1, i), at(row + 1, i + 1), at(row, i + 1), out);
    for (let row = 1; row < last; row++) m.quad(at(row, i + 1, 0.97), at(row + 1, i + 1, 0.97), at(row + 1, i, 0.97), at(row, i, 0.97), inside[row - 1]!);
    m.tri([41.74, y, z], at(2, i, 1.02), at(2, i + 1, 1.02), [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], inside[0]!);
    m.tri([41.74, y, z], at(2, i + 1, 1.02), at(2, i, 1.02), [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], inside[0]!);
    m.bar(at(last, i), at(last, i + 1), 0.055, L.gilt, 5);
    if (i % 2 === 0) m.bar(at(3, i, 1.02), at(last, i, 1.01), 0.018, L.gilt, 4);
  }
  // A collar on the wall and a bracket carry it.
  for (const [x, r] of [[41.96, 0.46], [41.86, 0.36]] as const) for (let i = 0; i < n; i++) m.bar([x, y + r * cos((i * PI * 2) / n), z + r * sin((i * PI * 2) / n)], [x, y + r * cos(((i + 1) * PI * 2) / n), z + r * sin(((i + 1) * PI * 2) / n)], 0.06, L.brass, 5);
  const f = frameAt(m, 42, y, z, -PI / 2);
  f.bar([0, -1.2, 0.02], [0, -0.42, 0.62], 0.055, L.gilt, 6);
  f.box(0, -1.34, 0.05, 0.26, 0.3, 0.1, L.brass, { bevel: 0.03 });
}

/** The case that the pipes stand in, one part to each terrace: a chest for the wind, a lattice behind and a carved rail across. */
function organCase({ mesh: m }: Site): void {
  for (const [z0, z1, y] of [[388, 411.2, 0], [363, 388, 2.5], [340.9, 363, 5]] as const) {
    const long = z1 - z0;
    const f = frameAt(m, 42, y, (z0 + z1) / 2, -PI / 2);
    f.box(0, 0, 0.3, long, 0.62, 0.68, tint(L.walnut, 0.9), { bevel: 0.03 });
    f.box(0, 0, 0.33, long, 0.14, 0.76, L.ink, { bevel: 0.03 });
    f.box(0, 0.6, 0.33, long, 0.1, 0.78, L.gilt, { bevel: 0.03 });
    const n = Math.round(long / 1.52);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * long;
      f.box(x, 0.2, 0.65, (long / n) * 0.76, 0.34, 0.04, tint(L.plum, 1.3), { bevel: 0.02 });
      f.box(x, 0.32, 0.68, 0.11, 0.11, 0.03, L.gilt, { tilt: 0.785 });
      f.box(x - long / n / 2, 0.14, 0.66, 0.1, 0.46, 0.06, L.brass, { bevel: 0.02 });
    }
    // Behind the pipes thin laths cross, a shade lighter than the wall.
    const [low, high, step] = [0.7, 4.9, 1.05];
    const lath = [{ ...fine(tint(L.violet, 1.5)), id: m.freshId() }, { ...fine(tint(L.violet, 1.28)), id: m.freshId() }];
    const span = (high - low) * 0.62;
    for (let x = -long / 2; x < long / 2 - span; x += step) for (const s of [0, 1]) {
      const [a, b] = s ? [x + span, x] : [x, x + span];
      f.sheet([[a - 0.045, low, 0.012 + s * 0.012], [a + 0.045, low, 0.012 + s * 0.012], [b + 0.045, high, 0.012 + s * 0.012], [b - 0.045, high, 0.012 + s * 0.012]], [0, 0, 1], lath[s]!);
    }
    // The rail holds the pipes; under it hangs a row of carved points.
    f.box(0, 4.96, 0.44, long, 0.36, 0.86, L.plum, { bevel: 0.04 });
    for (const h of [4.92, 5.28]) f.box(0, h, 0.46, long, 0.08, 0.92, L.gilt, { bevel: 0.02 });
    const teeth = Math.round(long / 0.5);
    const gold = { ...fine(L.brass), id: m.freshId() };
    for (let i = 0; i < teeth; i++) {
      const [x, w] = [((i + 0.5) / teeth - 0.5) * long, long / teeth / 2];
      f.sheet([[x - w, 4.92, 0.88], [x, i % 2 ? 4.7 : 4.56, 0.88], [x + w, 4.92, 0.88], [x - w, 4.92, 0.88]], [0, 0, 1], gold);
      if (i % 3 === 1) f.box(x, 5.08, 0.88, 0.11, 0.11, 0.03, L.gilt, { tilt: 0.785 });
    }
    for (const s of [-1, 1]) f.box(s * (long / 2 - 0.12), 0, 0.4, 0.24, 5.4, 0.86, tint(L.walnut, 0.8), { bevel: 0.04 });
  }
}

/** The floor of a terrace is a page of music: five lines in brass, bars, and notes that he can step on. */
function page(site: Site, i: number): void {
  const { mesh: m } = site;
  const { x, z, hw, hd, y } = TERRACES[i]!;
  const ids = [m.freshId(), m.freshId()];
  const n = Math.round((hd * 2) / 1.2);
  const ground = [tint(L.violet, 0.92), tint(L.wine, 1.35), tint(L.navy, 1.4)][i]!;
  for (let j = 0; j < n; j++) m.box(x, y - 0.1, z - hd + ((j + 0.5) * hd * 2) / n, hw * 2, 0.1, (hd * 2) / n - 0.03, { ...tint(ground, j % 2 ? 0.92 : 1.04), id: ids[j % 2]! }, "");
  m.box(x, y - 0.6, z, hw * 2, 0.5, hd * 2, L.ink, "");
  for (const mouth of MOUTHS[i]!) {
    // A paler strip shows where each row of pipes will breathe, always; the ember comes on top of it.
    m.box(x, y, mouth, hw * 2 - 0.4, 0.018, 1.8, tint(i === 1 ? L.crimson : i ? L.blue : L.lilac, i === 1 ? 0.95 : i ? 1 : 0.62));
    for (const side of [-1, 1]) m.box(x, y, mouth + side * 0.93, hw * 2 - 0.4, 0.03, 0.06, L.brass);
    trumpet(site, y + 3.4, mouth);
  }
  const lines = [-0.9, -0.45, 0, 0.45, 0.9].map((k) => x - 1 + k * 2.4);
  for (const lx of lines) m.box(lx, y + 0.004, z, 0.055, 0.034, hd * 2 - 0.6, L.gilt);
  for (let j = 0; j < 7; j++) {
    const [nx, nz] = [lines[(j * 3 + i) % 5]! + (j % 2 ? 0.54 : 0), z - hd + 1.4 + (j * (hd * 2 - 2.8)) / 6];
    m.lathe(nx, y + 0.004, nz, [[0.42, 0], [0.42, 0.04], [0, 0.042]], L.ivory, 12);
    m.box(nx + 0.38, y + 0.004, nz + (j % 2 ? 0.95 : -0.95), 0.08, 0.04, 1.9, L.ivory);
  }
}

export function buildOrgan(site: Site): void {
  const { mesh: m } = site;
  TERRACES.forEach((_, i) => page(site, i));
  organCase(site);
  // Its pipes: a front row of silver that rises and sinks in waves, and giants of dark bronze behind.
  for (let i = 0; i < 46; i++) {
    const z = 341.6 + i * 1.52;
    const wave = 0.5 + 0.5 * cos((i - 4) * 0.42);
    // Where a face looks out of a tower, they end under its ledge.
    const tower = TOWERS.some(([at]) => Math.abs(at - z) < 1.4);
    if (!MOUTHS.flat().some((mouth) => Math.abs(mouth - z) < 0.62)) pipe(m, 41.72, z > 388 ? 0 : z > 363 ? 2.5 : 5, z, tower ? 5 : (z > 388 ? 7.5 : z > 363 ? 6.4 : 5.4) + wave * 4.5, 0.36 + wave * 0.1, -PI / 2, i % 2 ? L.silver : tint(L.silver, 0.86));
    if (i % 2 === 0) pipe(m, 43.6, -2, z, 17 + 8 * cos((i - 4) * 0.21) ** 2, 0.88, -PI / 2, i % 4 ? L.bronze : tint(L.bronze, 1.2));
  }
  // Three towers with a dark face on each, and a clock of stops between them.
  for (const [z, y] of TOWERS) {
    const f = frameAt(m, 42, y + 5.4, z, -PI / 2);
    f.box(0, -0.52, 0.42, 3, 0.5, 1.3, L.plum, { bevel: 0.08 });
    f.box(0, -0.06, 0.45, 3.1, 0.1, 1.4, L.gilt, { bevel: 0.03 });
    f.box(0, 0, 0.12, 2.7, 3, 0.9, tint(L.wine, 0.8), { bevel: 0.04 });
    for (const s of [-1, 1]) m.lathe(...f.at(s * 1.24, 0.04, 0.72), [[0.2, 0], [0.2, 0.14], [0.12, 0.2], [0.11, 2.62], [0.2, 2.76], [0.22, 2.96]], fine(L.gilt), 10);
    f.box(0, 3, 0.4, 3, 0.4, 1.25, L.gilt, { bevel: 0.08 });
    for (const s of [-1, 1]) f.sheet([[s * 1.5, 3.4, 0.9], [0, 3.4, 0.9], [0, 4.3, 0.9], [s * 1.5, 3.4, 0.9]], [0, 0, 1], tint(L.brass, 0.9));
    orb(m, ...f.at(0, 4.4, 0.7), 0.24, L.gilt, 8);
    mask(m, f, 0, 1.4, 0.6, 1, 3.6);
    light(site, 38.5, y + 4, z, "#c9a6ff", 1.5, 11);
  }
  // His child's desk on the first terrace: four manuals, stops like teeth, pedals, and an open book.
  const d = frameAt(m, 24.7, 0, 397.4, PI / 2);
  d.box(0, 0, 0.1, 3, 1, 1, L.walnut, { bevel: 0.05 });
  d.box(0, 1, -0.24, 3, 1.4, 0.3, L.walnut, { bevel: 0.05 });
  for (let i = 0; i < 3; i++) {
    d.box(0, 1 + i * 0.13, 0.36 - i * 0.18, 2.1, 0.07, 0.24, L.ivory, { bevel: 0.01 });
    for (let k = 0; k < 14; k++) if (k % 7 !== 2 && k % 7 !== 6) d.box(-0.97 + k * 0.15, 1.07 + i * 0.13, 0.31 - i * 0.18, 0.07, 0.035, 0.13, L.ink);
  }
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) d.bar([side * (1.18 + (i % 3) * 0.12), 1.3 + Math.floor(i / 3) * 0.2, -0.08], [side * (1.18 + (i % 3) * 0.12), 1.3 + Math.floor(i / 3) * 0.2, 0.06], 0.035, L.ivory, 6);
  d.sheet([[-0.5, 1.62, 0.02], [0, 1.58, 0.08], [0, 2.1, -0.02], [-0.5, 2.14, -0.06]], [0, 0, 1], fine(L.ivory));
  d.sheet([[0, 1.58, 0.08], [0.5, 1.62, 0.02], [0.5, 2.14, -0.06], [0, 2.1, -0.02]], [0, 0, 1], fine(L.ivory));
  light(site, 26.4, 2, 397.4, "#ffd9a0", 1.1, 6);

  // The flights are octaves: white steps, with black ones on them at the sides.
  const stairs = (x: number, z0: number, z1: number, y0: number, y1: number): void => {
    const n = Math.round(Math.abs(z1 - z0) / 0.34);
    const [white, dark] = [{ ...tint(L.ivory, 0.8), id: m.freshId() }, { ...L.ink, id: m.freshId() }];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const [y, z] = [y0 + (y1 - y0) * k, z0 + (z1 - z0) * k];
      m.box(x, y - 0.19, z, 6, 0.2, Math.abs(z1 - z0) / n - 0.012, white, "b");
      if (![2, 6].includes(i % 7)) for (const side of [-1, 1]) m.box(x + side * 2.5, y + 0.005, z, 1, 0.03, 0.2, dark);
    }
    for (const side of [-1, 1]) {
      const low = Math.min(y0, y1);
      m.quad([x + side * 3, low - 0.4, z0], [x + side * 3, low - 0.4, z1], [x + side * 3, y1, z1], [x + side * 3, y0, z0], L.plum, [side, 0, 0]);
      const line = Array.from({ length: 5 }, (_, i): Vec3 => [x + side * 3.08, y0 + ((y1 - y0) * i) / 4, z0 + ((z1 - z0) * i) / 4]);
      if (!(x > 36 && side > 0)) balustrade(m, line, { body: L.lilac, rail: L.brass, each: 0.5 });
      for (const [z, y] of [[z0, y0], [z1, y1]] as const) {
        m.lathe(x + side * 3.08, y, z, [[0.24, 0], [0.24, 0.16], [0.14, 0.24], [0.12, 1.1], [0.24, 1.2], [0, 1.24]], fine(L.lilac), 9);
        orb(m, x + side * 3.08, y + 1.42, z, 0.2, L.lamp, 8);
      }
    }
    light(site, x - 2, Math.max(y0, y1) + 1.6, z0 + (z1 - z0) * 0.3, "#ffd3a2", 1.1, 8);
  };
  stairs(38, 392, 384, 0, 2.5);
  stairs(26, 367, 359, 2.5, 5);
  stairs(25, 341, 331, 5, 0);
  // Rails where a terrace ends in the air. From the west ones he looks down on the stage.
  const rails: readonly (readonly [ax: number, az: number, bx: number, bz: number, y: number])[] = [
    [24.2, 392.2, 35, 392.2, 0], [22.2, 384, 22.2, 367.1, 2.5], [22.2, 384, 34.9, 384, 2.5], [29.1, 367.1, 41, 367.1, 2.5],
    [22.2, 359, 22.2, 341.1, 5], [29.1, 359, 41, 359, 5], [22.3, 359, 22.9, 359, 5],
  ];
  for (const [ax, az, bx, bz, y] of rails) balustrade(m, [[ax, y, az], [bx, y, bz]], { body: L.lilac, rail: L.brass, each: 0.5 });
  // Under the terraces: bellows as big as beds, and the trunks that carry wind to the pipes.
  for (const [x, z, y] of [[29, 388, -0.6], [35, 363, 1.9]] as const) {
    for (let i = 0; i < 6; i++) m.box(x, y - 2 + i * 0.3, z, 8 - (i % 2) * 0.5, 0.28, 5.6 - (i % 2) * 0.4, i % 2 ? L.wine : L.walnut);
    m.box(x, y - 0.2, z, 8.2, 0.16, 5.8, L.oak);
    m.bar([x + 4, y - 1, z], [43, y - 1, z], 0.5, L.steel, 9);
  }
  for (const { x, z, hw, hd, y } of TERRACES.slice(1)) for (const [px, pz] of [[-hw + 0.5, -hd + 0.5], [-hw + 0.5, hd - 0.5], [-hw + 0.5, 0]] as const) m.lathe(x + px, y - 7, z + pz, [[0.5, 0], [0.4, 6], [0.7, 6.5]], fine(L.shade), 9);
  for (const [x, z, y] of [[29, 402, 0], [35, 397, 0], [28, 377, 2.5], [35, 371, 2.5], [28, 352, 5], [36, 346, 5]] as const) light(site, x, y + 3.4, z, "#d6b4ff", 1.1, 9);
  for (const [x, z, y] of [[24.8, 408.4, 0], [23, 371, 2.5], [23, 350, 5]] as const) {
    m.lathe(x, y, z, [[0.26, 0], [0.1, 0.12], [0.06, 1.4], [0.2, 1.5]], L.brass, 9);
    around(3, (a) => {
      m.bar([x, y + 1.4, z], [x + sin(a) * 0.34, y + 1.7, z + cos(a) * 0.34], 0.03, L.brass);
      m.lathe(x + sin(a) * 0.34, y + 1.7, z + cos(a) * 0.34, [[0.04, 0], [0.04, 0.24], [0, 0.26]], L.ivory, 6);
      m.lathe(x + sin(a) * 0.34, y + 1.95, z + cos(a) * 0.34, [[0, 0], [0.04, 0.05], [0, 0.17]], L.flame, 5);
    });
    light(site, x + 0.8, y + 2.2, z, "#ffc98f", 1.3, 8);
  }
}
