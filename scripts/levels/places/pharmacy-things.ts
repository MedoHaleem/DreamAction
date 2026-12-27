import { hex, type Look, PaintMesh, random, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BELT, COUNTER, DRAWER, NARROW, PASSAGE, PRESS, RACK, ROUND, SHAFT, SHOT } from "../../../src/levels/places/pharmacy-rules";
import { drawerWall } from "./pharmacy-back";
import { cross } from "./pharmacy-front";
import { Fitter, fine, type Frame, frame, OWN, type Range, shaded, TINT } from "./pharmacy-kit";

/** Models of all that moves in the pharmacy, each about its own middle. */

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
export const EMBER = hex("#ff4a22");
export const AMBER = hex("#ffb02e");

const made = (seed: number, build: (at: Fitter) => void): PaintMesh => {
  const at = new Fitter(new PaintMesh(), seed);
  build(at);
  return at.mesh;
};
/** A wheel that stands across x, with its middle at a height. */
function wheel(at: Fitter, [x, y, z]: Vec3, r: number, wide: number, color: Rgb = TINT.ink): void {
  const look = fine(color, { id: at.mesh.freshId() });
  const rim = (i: number, side: number): Vec3 => [x + side * wide / 2, y + Math.cos((i / 10) * TAU) * r, z + Math.sin((i / 10) * TAU) * r];
  for (let i = 0; i < 10; i++) {
    at.mesh.quad(rim(i, 1), rim(i, -1), rim(i + 1, -1), rim(i + 1, 1), look, [0, Math.cos(((i + 0.5) / 10) * TAU), Math.sin(((i + 0.5) / 10) * TAU)]);
    for (const side of [-1, 1] as const) at.mesh.tri([x + side * wide / 2, y, z], rim(side > 0 ? i : i + 1, side), rim(side > 0 ? i + 1 : i, side), [side, 0, 0], [side, 0, 0], [side, 0, 0], look);
  }
}

// ---------- Shop and hall ----------

export const door = (): PaintMesh => made(3, (at) => {
  const [leaf, rail] = [fine(hex("#2c5a4b")), fine(hex("#8a7a4c"))];
  // Its hinge is at 0; it hangs towards +x.
  at.slab(OWN, [0, 1.66], [0.02, 0.62], [-0.03, 0.03], leaf);
  at.slab(OWN, [0, 0.13], [0.62, 2.38], [-0.03, 0.03], leaf);
  at.slab(OWN, [1.53, 1.66], [0.62, 2.38], [-0.03, 0.03], leaf);
  at.slab(OWN, [0.13, 1.53], [2.24, 2.38], [-0.03, 0.03], leaf);
  at.slab(OWN, [0.13, 1.53], [1.42, 1.46], [-0.02, 0.02], leaf);
  for (const o of [-1, 1] as const) {
    at.slab(OWN, [0.2, 1.46], [0.14, 0.52], o < 0 ? [-0.045, -0.03] : [0.03, 0.045], fine(shaded(hex("#2c5a4b"), 1.5)));
    at.mesh.bar([1.45, 0.95, o * 0.09], [1.45, 1.35, o * 0.09], 0.018, rail, 5);
  }
});
export const bell = (): PaintMesh => made(4, (at) => {
  at.mesh.lathe(0, -0.2, 0, [[0.11, 0], [0.085, 0.04], [0.065, 0.13], [0.03, 0.18], [0, 0.19]], fine(hex("#b08a3e")), 9);
  at.mesh.lathe(0, -0.24, 0, [[0, 0], [0.025, 0.02], [0, 0.06]], fine(TINT.ink), 5);
  at.mesh.bar([0, -0.02, 0], [0, 0.1, 0], 0.01, fine(TINT.ink), 3);
});
/** Half of one of the shop's back walls: shelves on wheels, as high as the hall behind them needs them. The first is stocked as the shop is, the second only with brown bottles, and the third has nearly been sold out. */
export const backWall = (seed: number, nth: 0 | 1 | 2): PaintMesh => made(seed, (at) => {
  const [hw, hd] = [2.36, 0.22];
  const f = frame(0, hd - 0.02, Math.PI);
  at.shelf(f, { u: [-hw, hw], y: [0.16, 5.4], deep: hd * 2 - 0.02, pitch: [0.52, 0.44, 0.75][nth]!, bay: 1.18, kind: (["mixed", "bottles", "boxes"] as const)[nth], full: [0.9, 0.97, 0.16][nth]! });
  at.panel(frame(0, hd, 0), [-hw, hw], [0.1, 5.4], 0, fine(TINT.steelDark));
  at.slab(OWN, [-hw, hw], [0.1, 0.2], [-hd, hd], fine(TINT.steelDark));
  for (const x of [-1.9, -0.7, 0.7, 1.9]) wheel(at, [x, 0.08, 0], 0.08, 0.05);
});
/** What makes a door one of a cold room: pressed sheets, a porthole in a bolted ring, two strap hinges, a lever, a dial, and the frost that has crept in from its edges. */
function frozen(at: Fitter, f: Frame, hw: number, hd: number, high: number): void {
  const next = random(Math.round(hw * 100));
  const [sheet, steel, dark, frost] = [hex("#5f97a8"), hex("#8fb9c4"), hex("#2b5563"), hex("#e4f6f8")];
  const look = (color: Rgb, id: number, glow = 0): Look => fine(color, { id, glow });
  const [mid, face] = [2.1, hd * 0.72];
  // Two sheets, above and below a dark band, each with ribs pressed into it.
  const [u0, u1] = [-hw + 0.33, hw - 0.33];
  for (const [y0, y1, tone] of [[1.02, 2.8, sheet], [0.38, 0.72, shaded(sheet, 0.8)], [2.98, high - 0.36, shaded(sheet, 0.9)]] as const) {
    at.panel(f, [u0, u1], [y0, y1], face + 0.004, { color: tone, skin: Skin.plaster, id: 140 });
    const ribs = Math.round((u1 - u0) / 0.2);
    for (let i = 0; i <= ribs; i++) {
      const u = u0 + ((u1 - u0) * i) / ribs;
      const gap = Math.sqrt(Math.max(0, 0.62 ** 2 - u * u));
      const pieces: readonly Range[] = y1 - y0 > 1 && gap > 0 ? [[y0 + 0.08, mid - gap], [mid + gap, y1 - 0.08]] : [[y0 + 0.04, y1 - 0.04]];
      for (const [a, b] of pieces) {
        if (b - a < 0.06) continue;
        at.slab(f, [u - 0.028, u + 0.012], [a, b], [face, face + 0.02], look(steel, 141), "k");
        at.panel(f, [u + 0.012, u + 0.034], [a, b], face + 0.007, look(dark, 142));
      }
    }
  }
  const ring = (r0: number, r1: number, o: number, one: Look, n = 22): void => {
    for (let i = 0; i < n; i++) {
      const p = (k: number, r: number): Vec3 => f.at(Math.sin((k / n) * TAU) * r, mid + Math.cos((k / n) * TAU) * r, o);
      at.mesh.quad(p(i, r1), p(i, r0), p(i + 1, r0), p(i + 1, r1), one, [Math.sin(f.heading), 0, Math.cos(f.heading)]);
    }
  };
  ring(0.38, 0.6, hd * 0.985, look(dark, 143));
  ring(0.4, 0.55, hd + 0.012, look(steel, 144));
  ring(0.38, 0.41, hd + 0.016, look(frost, 145));
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    const [u, y] = [Math.sin(a) * 0.475, mid + Math.cos(a) * 0.475];
    at.slab(f, [u - 0.024, u + 0.024], [y - 0.024, y + 0.024], [hd + 0.012, hd + 0.036], look(dark, 146), "k");
  }
  // Ice grows over the glass from its rim, like ferns.
  const prick = (u: number, y: number, a: number, long: number, wide: number, o: number, one: Look): void => {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const n: Vec3 = [Math.sin(f.heading), 0, Math.cos(f.heading)];
    at.mesh.tri(f.at(u + c * wide, y - s * wide, o), f.at(u + s * long, y + c * long, o), f.at(u - c * wide, y + s * wide, o), n, n, n, one);
  };
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + next() * 0.1;
    prick(Math.sin(a) * 0.385, mid + Math.cos(a) * 0.385, a + Math.PI + (next() - 0.5) * 0.5, 0.08 + next() * 0.17, 0.03, hd * 0.99, look(frost, 147, 0.5));
  }
  for (const u of [-0.13, 0.13]) at.slab(f, [u - 0.013, u + 0.013], [mid - 0.36, mid + 0.36], [hd, hd + 0.018], look(dark, 148), "k");
  // Straps from its hinges, with bolts, and the barrels they turn on.
  for (const y of [0.8, 2.86]) {
    at.slab(f, [-hw + 0.02, hw - 0.75], [y - 0.02, y + 0.13], [hd * 0.7, hd + 0.02], look(dark, 149), "k");
    at.slab(f, [-hw + 0.04, hw - 0.78], [y + 0.005, y + 0.105], [hd, hd + 0.03], look(steel, 150), "k");
    for (let u = -hw + 0.35; u < hw - 0.85; u += 0.34) at.slab(f, [u - 0.028, u + 0.028], [y + 0.027, y + 0.083], [hd + 0.03, hd + 0.05], look(dark, 151), "k");
    at.mesh.bar(f.at(-hw + 0.1, y - 0.1, hd + 0.02), f.at(-hw + 0.1, y + 0.21, hd + 0.02), 0.055, look(steel, 152), 8);
  }
  // The lever on its plate, and a red mark for shut.
  at.slab(f, [hw - 0.66, hw - 0.36], [1.04, 1.86], [face, hd + 0.02], look(dark, 153), "k");
  at.slab(f, [hw - 0.63, hw - 0.39], [1.07, 1.83], [hd, hd + 0.028], look(steel, 154), "k");
  at.mesh.bar(f.at(hw - 0.51, 1.68, hd), f.at(hw - 0.51, 1.68, hd + 0.13), 0.05, look(dark, 155), 8);
  at.mesh.wire([f.at(hw - 0.51, 1.68, hd + 0.12), f.at(hw - 0.52, 1.45, hd + 0.13), f.at(hw - 0.6, 1.22, hd + 0.15), f.at(hw - 0.62, 1.1, hd + 0.15)], 0.03, look(dark, 156), 7);
  at.panel(f, [hw - 0.55, hw - 0.47], [1.14, 1.22], hd + 0.031, look(hex("#a8505a"), 157));
  // A plate with a snow crystal under the glass.
  at.slab(f, [-hw + 0.42, -hw + 0.86], [1.12, 1.56], [face, hd], look(hex("#2c6f8c"), 158), "k");
  const [su, sy] = [-hw + 0.64, 1.34];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const tip = (r: number, t = 0): Vec3 => f.at(su + Math.sin(a + t) * r, sy + Math.cos(a + t) * r, hd + 0.006);
    at.mesh.bar(tip(0), tip(0.17), 0.011, look(frost, 159), 4);
    for (const t of [-0.42, 0.42]) at.mesh.bar(tip(0.09), tip(0.15, t), 0.009, look(frost, 159), 4);
  }
  // Frost from below and out of the upper corners, thick where the cold leaks; a few icicles on the straps.
  for (let i = 0; i < 64; i++) {
    const u = -hw + 0.06 + next() * (hw * 2 - 0.12);
    const edge = Math.abs(u) / hw;
    prick(u, 0.05, (next() - 0.5) * 0.7, 0.14 + next() * (0.16 + 0.5 * edge ** 3), 0.05 + next() * 0.05, hd + 0.004 + (i % 5) * 0.001, look(frost, 160 + (i % 3)));
  }
  for (let i = 0; i < 34; i++) {
    const s = i % 2 ? 1 : -1;
    const down = next() ** 1.6;
    prick(s * (hw - 0.02), high - 0.05 - down * 1.1, -s * (Math.PI / 2 + 0.35) + (next() - 0.5) * 0.7, (0.12 + next() * 0.34) * (1.1 - down * 0.7), 0.05, hd + 0.004 + (i % 5) * 0.001, look(frost, 163 + (i % 2)));
  }
  for (let i = 0; i < 9; i++) prick(-hw + 0.3 + next() * (hw * 2 - 1.2), i % 2 ? 0.79 : 2.85, Math.PI, 0.09 + next() * 0.2, 0.018, hd + 0.022, look(frost, 165));
}
/** A door that slides into the wall. The colder what lies behind it, the thicker. */
export const gate = (hw: number, hd: number, kind: "hall" | "steel" | "cold"): PaintMesh => made(kind.length + hw * 10, (at) => {
  const cold = kind === "cold";
  const [leaf, pale, dark] = cold ? [TINT.ice, TINT.icePale, TINT.iceDark] : kind === "steel" ? [TINT.steelDark, TINT.steelPale, TINT.ink] : [TINT.board, TINT.wallPale, TINT.trim];
  const high = 3.6;
  at.slab(OWN, [-hw, hw], [0.03, high], [-hd * 0.7, hd * 0.7], { color: leaf, skin: Skin.plaster });
  for (const h of [0, Math.PI]) {
    const f = frame(0, 0, h);
    const o: Range = [hd * 0.7, hd];
    at.border(f, [-hw + 0.16, hw - 0.16], [0.2, high - 0.17], o, 0.16, fine(shaded(leaf, 1.25)));
    if (kind === "hall") {
      for (const s of [-1, 1] as const) {
        const u: Range = s < 0 ? [-hw + 0.28, -0.1] : [0.1, hw - 0.28];
        at.panel(f, u, [1.5, 3], hd * 0.75, fine(hex("#8fe0bd"), { glow: 0.55 }));
        at.border(f, u, [1.5, 3], [hd * 0.7, hd * 0.95], 0.06, fine(pale));
        at.slab(f, u, [0.45, 1.2], [hd * 0.7, hd * 0.9], fine(dark), "k");
        for (const v of [(u[0] + u[1]) / 2]) at.slab(f, [v - 0.025, v + 0.025], [1.5, 3], [hd * 0.7, hd * 0.92], fine(pale), "k");
      }
      at.slab(f, [-0.06, 0.06], [0.2, high - 0.17], o, fine(shaded(leaf, 1.25)), "k");
    } else {
      for (const y of cold ? [0.75, 2.85] : [0.55, 1.25, 1.95, 2.65]) at.slab(f, [-hw + 0.2, hw - 0.2], [y, y + 0.1], [hd * 0.7, hd * 0.96], fine(shaded(leaf, 0.7)), "k");
      const round = (r0: number, r1: number, off: number, color: Rgb, glow: number): void => {
        for (let i = 0; i < 14; i++) {
          const p = (t: number, r: number): Vec3 => f.at(Math.sin(t) * r, 2.1 + Math.cos(t) * r, off);
          const [a, b] = [(i / 14) * TAU, ((i + 1) / 14) * TAU];
          at.mesh.quad(p(a, r1), p(a, r0), p(b, r0), p(b, r1), fine(color, { glow, id: 60 + Math.round(r1 * 10) }), [Math.sin(h), 0, Math.cos(h)]);
        }
      };
      if (cold) {
        round(0, 0.38, hd * 0.98, hex("#7fcfe8"), 0.8);
        frozen(at, f, hw, hd, high);
      } else {
        for (let u = -hw + 0.2; u < hw - 0.35; u += 0.5) at.mesh.quad(f.at(u, 0.22, hd), f.at(u + 0.24, 0.22, hd), f.at(u + 0.48, 0.5, hd), f.at(u + 0.24, 0.5, hd), fine(TINT.cream));
        cross(at, frame(0, 0, h), 2.25, 0.42, hd * 0.99, TINT.steelPale, 0.5);
      }
    }
  }
});
/** The shelf that rolls between him and the line: seen from both sides, stocked on both, and nothing to be seen through it. */
export const rack = (): PaintMesh => made(11, (at) => {
  const { hd, high } = RACK;
  for (const h of [HALF, -HALF]) at.shelf(frame(0, 0, h), { u: [-hd, hd], y: [0.24, high - 0.32], deep: 0.35, pitch: 0.56, bay: 1.25, kind: "mixed", top: true, full: 0.96 });
  for (const h of [0, Math.PI]) {
    const f = frame(0, 0, h);
    at.slab(f, [-0.35, 0.35], [0.12, high - 0.3], [hd - 0.04, hd], fine(TINT.steel));
    at.slab(f, [-0.22, 0.22], [1.4, 1.8], [hd, hd + 0.02], fine(TINT.paper), "k");
    at.mesh.bar(f.at(-0.24, 1.1, hd + 0.05), f.at(0.24, 1.1, hd + 0.05), 0.022, fine(TINT.steelPale), 5);
  }
  at.slab(OWN, [-0.33, 0.33], [0.14, 0.24], [-hd, hd], fine(TINT.steelDark));
  for (const z of [-0.8, 0.8].map((k) => k * hd)) for (const x of [-0.24, 0.24]) wheel(at, [x, 0.11, z], 0.11, 0.05);
});
/** One stroke of a number, 1 long, that lies along x. */
export const segment = (lit: boolean): PaintMesh => made(5, ({ mesh }) => {
  const look = lit ? fine(hex("#a8ffd2"), { glow: 2.6 }) : fine(hex("#1d4336"));
  const [a, b, c] = [0.42, 0.5, 0.075];
  mesh.quad([-a, -c, 0], [a, -c, 0], [a, c, 0], [-a, c, 0], look, [0, 0, 1]);
  mesh.tri([a, -c, 0], [b, 0, 0], [a, c, 0], [0, 0, 1], [0, 0, 1], [0, 0, 1], look);
  mesh.tri([-a, c, 0], [-b, 0, 0], [-a, -c, 0], [0, 0, 1], [0, 0, 1], [0, 0, 1], look);
});

/** One band between two posts of the queue, 1 long from its post towards +x: it runs back into it. */
export const band = (): PaintMesh => made(25, (at) => {
  for (const y of [0.5, 0.84]) {
    at.slab(OWN, [0, 1], [y, y + 0.075], [-0.008, 0.008], fine(hex("#a4553f")));
    at.slab(OWN, [0, 1], [y + 0.026, y + 0.049], [-0.012, 0.012], fine(TINT.cream), "tu");
  }
});

// ---------- The aisle that narrows ----------

/** A shelf on rails: stocked towards the way (-x), and at both ends a wheel that somebody turns. */
export const mobile = (seed: number): PaintMesh => made(seed, (at) => {
  const { hw, high, long } = NARROW;
  const hd = long / 2 - 0.02;
  at.shelf(frame(hw, 0, -HALF), { u: [-hd, hd], y: [0.2, high], deep: hw * 2, pitch: [0.6, 0.68, 0.53][seed % 3]!, bay: 1.12, kind: seed % 3 === 1 ? "big" : "mixed", back: false, full: 0.95, ends: true });
  // Deep inside there is nothing to be seen but dark.
  at.panel(frame(-hw + 0.5, 0, -HALF), [-hd, hd], [0.2, high], 0, fine(TINT.back));
  at.slab(OWN, [-hw, hw], [0.06, 0.2], [-hd, hd], fine(TINT.steelDark));
  // Its top, on which he comes back.
  for (let i = 0; i < 6; i++) at.slab(OWN, [-hw + (i * hw) / 3 + 0.015, -hw + ((i + 1) * hw) / 3 - 0.015], [high - 0.05, high], [-hd, hd], fine(shaded(hex("#6f6a4e"), 0.8 + at.next() * 0.4)));
  for (const h of [0, Math.PI]) {
    const f = frame(0, 0, h);
    endOf(at, f, hw, high, hd, seed);
  }
});
const DIGITS = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"] as const;
/** Its end, which he walks up to: pressed steel in two coats of paint, a number, a window on what lies inside, a plate for the wheel, stripes at the foot. */
export function endOf(at: Fitter, f: Frame, hw: number, high: number, hd: number, seed: number): void {
  const [deep, pale] = [hex("#3f6a5c"), hex("#7da491")];
  const out = (o: number): Range => [hd - 0.004, hd + o];
  at.panel(f, [-hw, hw], [0.2, 1.62], hd - 0.005, { color: deep, skin: Skin.plaster });
  at.panel(f, [-hw, hw], [1.62, high], hd - 0.005, { color: pale, skin: Skin.plaster });
  at.slab(f, [-hw, hw], [1.6, 1.655], out(0.014), fine(TINT.cream), "k");
  at.border(f, [-hw + 0.09, hw - 0.09], [0.29, high - 0.09], out(0.02), 0.09, fine(TINT.steelDark));
  // Ribs pressed into the sheet, with light along one side of each.
  const ribs = Math.round((hw * 2 - 0.4) / 0.24);
  for (let i = 0; i <= ribs; i++) {
    const u = -hw + 0.2 + (i * (hw * 2 - 0.4)) / ribs;
    for (const [y0, y1, color] of [[0.62, 1.52, deep], [3.3, high - 0.2, pale]] as const) {
      if (y1 - y0 < 0.2 || (y0 < 1 && Math.abs(u) < 0.52)) continue;
      at.slab(f, [u - 0.045, u + 0.02], [y0, y1], out(0.012), fine(shaded(color, 1.35)), "k");
      at.panel(f, [u + 0.02, u + 0.05], [y0, y1], hd + 0.002, fine(shaded(color, 0.5)));
    }
  }
  for (const s of [-1, 1]) for (let y = 0.45; y < high - 0.1; y += 0.42) at.slab(f, [s * (hw - 0.05) - 0.018, s * (hw - 0.05) + 0.018], [y, y + 0.036], out(0.032), fine(TINT.steelPale), "k");
  // The window: a wire pane, and bottles behind it.
  const [w0, w1] = [-hw + 0.24, -0.16];
  at.panel(f, [w0, w1], [1.86, 3.06], hd + 0.004, fine(TINT.deep));
  for (const y of [1.92, 2.5]) {
    at.panel(f, [w0, w1], [y - 0.04, y], hd + 0.007, fine(TINT.board));
    for (let u = w0 + 0.07; u < w1 - 0.12; ) {
      const [wide, tall, bottle] = [at.between(0.07, 0.15), at.between(0.18, 0.4), at.next() < 0.5];
      const color = at.pick(bottle ? [TINT.brown, TINT.brownPale] : [TINT.steelPale, TINT.paper, TINT.steel]);
      at.panel(f, [u, u + wide], [y, y + tall * (bottle ? 0.72 : 1)], hd + 0.008, fine(color));
      if (bottle) at.panel(f, [u + wide * 0.3, u + wide * 0.7], [y + tall * 0.72, y + tall], hd + 0.008, fine(TINT.cream));
      u += wide + 0.025;
    }
  }
  for (let u = w0 + 0.13; u < w1; u += 0.16) at.panel(f, [u, u + 0.012], [1.86, 3.06], hd + 0.011, fine(TINT.steelPale));
  at.border(f, [w0, w1], [1.86, 3.06], out(0.036), 0.055, fine(TINT.steelPale));
  // Its number, as a stencil leaves it, and a card with what should be inside.
  const digit = (n: number, u: number, y: number): void => {
    const [w, h, t] = [0.13, 0.24, 0.045];
    const bars: Record<string, readonly [Range, Range]> = {
      a: [[-w, w], [2 * h - t, 2 * h]], d: [[-w, w], [0, t]], g: [[-w, w], [h - t / 2, h + t / 2]],
      f: [[-w - t, -w - 0.012], [h + 0.03, 2 * h - 0.02]], b: [[w + 0.012, w + t], [h + 0.03, 2 * h - 0.02]], e: [[-w - t, -w - 0.012], [0.02, h - 0.03]], c: [[w + 0.012, w + t], [0.02, h - 0.03]],
    };
    for (const one of DIGITS[n]!) at.panel(f, [u + bars[one]![0][0], u + bars[one]![0][1]], [y + bars[one]![1][0], y + bars[one]![1][1]], hd + 0.006, fine(TINT.ink));
  };
  digit(Math.floor((seed * 7) / 10) % 10, 0.24, 2.52);
  digit((seed * 7) % 10, 0.68, 2.52);
  at.slab(f, [0.1, 0.84], [1.92, 2.3], out(0.022), fine(TINT.steelDark), "k");
  at.panel(f, [0.13, 0.81], [1.95, 2.27], hd + 0.024, fine(TINT.paper));
  for (let i = 0; i < 3; i++) at.panel(f, [0.18, 0.42 + at.next() * 0.34], [2.02 + i * 0.08, 2.05 + i * 0.08], hd + 0.027, fine(TINT.trim));
  // Where the wheel sits.
  const round = (r0: number, r1: number, o: number, color: Rgb): void => {
    const look = fine(color, { id: 70 + Math.round(r1 * 20) });
    for (let i = 0; i < 18; i++) {
      const p = (k: number, r: number): Vec3 => f.at(Math.sin((k / 18) * TAU) * r, 1.1 + Math.cos((k / 18) * TAU) * r, hd + o);
      at.mesh.quad(p(i, r1), p(i, r0), p(i + 1, r0), p(i + 1, r1), look, [Math.sin(f.heading), 0, Math.cos(f.heading)]);
    }
  };
  round(0, 0.46, 0.012, TINT.steelDark);
  round(0.41, 0.46, 0.016, TINT.steelPale);
  round(0, 0.1, 0.02, TINT.rust);
  // Stripes at the foot, and paint that boots and trolleys have knocked off.
  at.panel(f, [-hw + 0.1, hw - 0.1], [0.3, 0.52], hd + 0.004, fine(TINT.ink));
  for (let u = -hw + 0.12; u < hw - 0.45; u += 0.36) at.mesh.quad(f.at(u, 0.3, hd + 0.007), f.at(u + 0.17, 0.3, hd + 0.007), f.at(u + 0.33, 0.52, hd + 0.007), f.at(u + 0.16, 0.52, hd + 0.007), fine(shaded(TINT.cream, 0.8)));
  for (let i = 0; i < 7; i++) {
    const [u, y, w, h] = [at.between(-hw + 0.2, hw - 0.3), at.between(0.55, 1.5), at.between(0.03, 0.12), at.between(0.02, 0.07)];
    if (Math.abs(u) > 0.5) at.panel(f, [u, u + w], [y, y + h], hd + 0.015, fine(TINT.rust));
  }
}
export const handWheel = (): PaintMesh => made(6, ({ mesh }) => {
  const look = fine(TINT.wallPale, { id: 3 });
  const p = (i: number, r: number): Vec3 => [Math.sin((i / 12) * TAU) * r, Math.cos((i / 12) * TAU) * r, 0];
  for (let i = 0; i < 12; i++) mesh.bar(p(i, 0.34), p(i + 1, 0.34), 0.028, look, 5);
  for (let i = 0; i < 12; i += 4) {
    mesh.bar([0, 0, 0], p(i, 0.34), 0.022, look, 4);
    mesh.bar(p(i, 0.4), [p(i, 0.4)[0], p(i, 0.4)[1], 0.02], 0.045, fine(TINT.ink), 5);
  }
});
/** Comes out of the shelf towards -x. */
export const shot = (): PaintMesh => made(8, (at) => {
  const { hw, hd, high } = SHOT;
  const f = frame(0, 0, -HALF);
  const tin = fine(TINT.steel);
  at.slab(f, [-hd, hd], [0, high], [hw - 0.06, hw + 0.045], fine(TINT.steelPale));
  at.border(f, [-hd + 0.05, hd - 0.05], [0.05, high - 0.05], [hw + 0.045, hw + 0.06], 0.05, fine(TINT.steel));
  at.slab(f, [-0.2, 0.2], [high * 0.55, high * 0.62], [hw + 0.045, hw + 0.11], fine(TINT.ink));
  at.panel(f, [-0.17, 0.17], [high * 0.18, high * 0.42], hw + 0.05, fine(TINT.paper));
  for (const s of [-1, 1] as const) at.slab(f, s < 0 ? [-hd, -hd + 0.04] : [hd - 0.04, hd], [0, high - 0.06], [-hw, hw - 0.06], tin);
  at.slab(f, [-hd, hd], [0, 0.04], [-hw, hw - 0.06], tin);
  for (let i = 0; i < 7; i++) at.tumbled(f.at(at.between(-0.36, 0.36), high - 0.14 + at.next() * 0.06, -hw + 0.22 + i * 0.22), [at.between(0.2, 0.34), 0.14, at.between(0.14, 0.2)], [at.next() * 0.3, at.next() * 6, at.next() * 0.3]);
});

// ---------- The conveyor store ----------

/** One board of a belt, across the way it runs, which is +z; its top at 0. */
export const slat = (wide: number): PaintMesh => made(9, (at) => {
  at.slab(OWN, [-wide / 2, wide / 2], [-0.05, 0], [-0.235, 0.235], { color: hex("#5f8270"), skin: Skin.stone }, "u");
  at.slab(OWN, [-wide / 2, wide / 2], [-0.05, 0.004], [-0.235, -0.185], fine(hex("#3f5f50")), "u");
  const pale = fine(hex("#a9cdb9"));
  // An arrow in the middle of each, so that one sees at once which way it goes.
  for (let u = -wide / 2 + 1; u < wide / 2; u += 1.75) at.mesh.tri([u - 0.34, 0.007, -0.15], [u, 0.007, 0.17], [u + 0.34, 0.007, -0.15], [0, 1, 0], [0, 1, 0], [0, 1, 0], pale);
});
/** A box as big as a wardrobe: tape, corners, two arrows. */
export const parcel = (kind: number): PaintMesh => made(20 + kind, (at) => {
  const { half, high } = BELT.box;
  const color = [hex("#b9c7ba"), hex("#9db3a5"), hex("#c9d2c2")][kind]!;
  at.slab(OWN, [-half, half], [0, high], [-half, half], { color, skin: Skin.plaster });
  const [tape, ink] = [fine(TINT.board), fine(TINT.trim)];
  at.slab(OWN, [-0.1, 0.1], [high - 0.005, high + 0.006], [-half - 0.006, half + 0.006], tape);
  for (let n = 0; n < 4; n++) {
    const f = frame(0, 0, n * HALF);
    if (n % 2 === 0) for (const y of [[high - 0.38, high], [0, 0.24]] as const) at.panel(f, [-0.1, 0.1], y, half + 0.007, tape);
    at.panel(f, [-half, half], [high / 2 - 0.012, high / 2 + 0.012], half + 0.004, fine(shaded(color, 0.62)));
    for (const s of [-1, 1] as const) at.slab(f, s < 0 ? [-half, -half + 0.05] : [half - 0.05, half], [0, high], [half - 0.02, half + 0.012], fine(shaded(color, 0.8)), "k");
    if (n % 2 === 0) for (const u of [-0.42, 0.3]) {
      at.panel(f, [u + 0.05, u + 0.12], [0.86, 1.06], half + 0.007, ink);
      at.mesh.tri(f.at(u - 0.02, 1.06, half + 0.007), f.at(u + 0.19, 1.06, half + 0.007), f.at(u + 0.085, 1.24, half + 0.007), [Math.sin(f.heading), 0, Math.cos(f.heading)], [Math.sin(f.heading), 0, Math.cos(f.heading)], [Math.sin(f.heading), 0, Math.cos(f.heading)], ink);
    } else {
      at.panel(f, [-0.4, 0.4], [0.9, 1.32], half + 0.006, fine(TINT.paper));
      for (let i = 0; i < 3; i++) at.panel(f, [-0.33, -0.05 + at.next() * 0.34], [0.99 + i * 0.1, 1.03 + i * 0.1], half + 0.01, ink);
    }
  }
});
const CARD = ["#c9d8cd", "#a9bdb0", "#dfe9dd", "#8fa89a", "#a88c66", "#8a6f4e", "#5f8f86", "#d9cfae"].map(hex);
/** Goods in a cube of one metre, each unlike the next: a carton with its label and tape, a crate, a stack of flat boxes, a tin chest, a bale in string. */
export const carton = (seed: number): PaintMesh => made(seed, (at) => {
  const kind = seed % 6;
  const sides = [0, HALF, Math.PI, -HALF].map((heading) => frame(0, 0, heading));
  const [paper, ink] = [fine(hex("#dfe6d2"), { id: 31 }), fine(hex("#3f5d52"), { id: 32 })];
  const print = (f: Frame, y: number, w: number): void => {
    at.panel(f, [-w, w], [y - 0.13, y + 0.13], 0.507, paper);
    at.panel(f, [-w + 0.05, -w + 0.09], [y - 0.09, y + 0.09], 0.511, ink);
    at.panel(f, [-w + 0.02, -w + 0.12], [y - 0.02, y + 0.02], 0.512, ink);
    for (const [k, long] of [[0.06, 0.9], [0, 0.6], [-0.06, 0.75]] as const) at.panel(f, [-w + 0.17, -w + 0.17 + (w * 2 - 0.23) * long], [y + k - 0.013, y + k + 0.013], 0.511, ink);
  };
  if (kind === 1) {
    // A crate: planks between two frames, and a cross painted on it.
    const wood = [hex("#8a6a48"), hex("#75583c"), hex("#9a7a55")];
    at.slab(OWN, [-0.46, 0.46], [-0.46, 0.46], [-0.46, 0.46], fine(hex("#2f2a20")));
    for (const [i, f] of sides.entries()) {
      for (let k = 0; k < 5; k++) at.slab(f, [-0.49, 0.49], [-0.49 + k * 0.197, -0.49 + k * 0.197 + 0.18], [0.44, 0.475], { color: wood[(k + i) % 3]!, skin: Skin.wood }, "k");
      for (const u of [-0.44, 0.44]) at.slab(f, [u - 0.06, u + 0.06], [-0.5, 0.5], [0.47, 0.5], { color: wood[1]!, skin: Skin.wood }, "k");
    }
    for (let k = 0; k < 5; k++) at.slab(OWN, [-0.49 + k * 0.197, -0.49 + k * 0.197 + 0.18], [0.45, 0.485], [-0.5, 0.5], { color: wood[(k + 1) % 3]!, skin: Skin.wood });
    for (const f of sides) {
      at.panel(f, [-0.045, 0.045], [-0.17, 0.17], 0.4765, paper);
      at.panel(f, [-0.17, 0.17], [-0.045, 0.045], 0.477, paper);
    }
    return;
  }
  if (kind === 2) {
    // Flat boxes, one on the other, none quite in line.
    for (let k = 0; k < 4; k++) {
      const [y0, y1, shift, color] = [-0.5 + k * 0.25, -0.5 + (k + 1) * 0.25 - 0.012, at.between(0.01, 0.06), at.pick(CARD)];
      const f = frame(at.between(-0.02, 0.02), 0, 0);
      at.slab(f, [-0.5 + shift, 0.5 - shift], [y0, y1], [-0.5 + shift, 0.5 - shift], fine(color));
      for (const g of sides) {
        at.panel(g, [-0.34, 0.1], [y0 + 0.06, y1 - 0.06], 0.505 - shift + 0.02, fine(shaded(color, color[0] > 0.3 ? 0.5 : 1.7)));
        at.panel(g, [0.2, 0.34], [y0 + 0.05, y1 - 0.05], 0.505 - shift + 0.02, paper);
      }
    }
    return;
  }
  if (kind === 3) {
    // A tin chest with a lid, worn at its edges.
    const tin = hex("#4f8279");
    at.slab(OWN, [-0.47, 0.47], [-0.5, 0.32], [-0.47, 0.47], fine(tin));
    at.slab(OWN, [-0.5, 0.5], [0.3, 0.5], [-0.5, 0.5], fine(shaded(tin, 1.35)));
    for (const f of sides) {
      at.panel(f, [-0.44, 0.44], [-0.44, -0.4], 0.475, fine(shaded(tin, 0.55)));
      at.slab(f, [-0.07, 0.07], [0.16, 0.36], [0.47, 0.525], fine(hex("#b9b58a")), "k");
      print(f, -0.12, 0.3);
    }
    return;
  }
  const color = kind === 0 ? at.pick(CARD.slice(0, 3)) : kind === 4 ? CARD[4]! : CARD[3]!;
  at.slab(OWN, [-0.5, 0.5], [-0.5, 0.5], [-0.5, 0.5], fine(color));
  if (kind === 5) {
    // A parcel tied both ways.
    for (const f of sides) {
      at.slab(f, [-0.02, 0.02], [-0.5, 0.5], [0.5, 0.515], fine(hex("#d2c79c")), "k");
      at.slab(f, [-0.5, 0.5], [0.06, 0.1], [0.5, 0.515], fine(hex("#d2c79c")), "k");
      at.panel(f, [0.1, 0.42], [-0.36, -0.12], 0.507, paper);
    }
    for (const f of [OWN, frame(0, 0, HALF)]) at.slab(f, [-0.02, 0.02], [0.5, 0.515], [-0.5, 0.5], fine(hex("#d2c79c")), "u");
    return;
  }
  const band = shaded(color, kind === 4 ? 0.62 : 0.7);
  for (const f of sides) {
    at.panel(f, [-0.5, 0.5], [-0.47, -0.36], 0.504, fine(band));
    print(f, 0.02, 0.33);
    at.panel(f, [-0.06, 0.06], [0.36, 0.5], 0.506, fine(hex("#cbbf95")));
  }
  at.slab(OWN, [-0.07, 0.07], [0.49, 0.507], [-0.5, 0.5], fine(hex("#cbbf95")), "u");
});
/** The stamp, and the four rods that hold it. */
export const press = (): PaintMesh => made(12, (at) => {
  const { half, hd } = PRESS;
  const steel = TINT.steel;
  at.slab(OWN, [-half + 0.03, half - 0.03], [0.32, 2.7], [-hd + 0.12, hd - 0.12], { color: steel, skin: Skin.stone });
  at.slab(OWN, [-half + 0.02, half - 0.02], [0.02, 0.34], [-hd, hd], fine(TINT.steelPale));
  at.slab(OWN, [-half + 0.02, half - 0.02], [2.66, 3], [-hd, hd], fine(shaded(steel, 0.8)));
  // Its foot is a rubber stamp: letters that nobody can read from below.
  at.slab(OWN, [-half + 0.1, half - 0.1], [-0.02, 0.03], [-hd + 0.08, hd - 0.08], fine(hex("#4c6a5d")));
  for (const h of [0, Math.PI]) {
    const f = frame(0, 0, h);
    for (let u = -half + 0.08; u < half - 0.3; u += 0.44) at.mesh.quad(f.at(u, 0.06, hd + 0.006), f.at(u + 0.2, 0.06, hd + 0.006), f.at(u + 0.4, 0.3, hd + 0.006), f.at(u + 0.2, 0.3, hd + 0.006), fine(TINT.ink));
    for (const u of [-1.55, -0.52, 0.52, 1.55]) {
      at.slab(f, [u - 0.09, u + 0.09], [0.34, 2.66], [hd - 0.12, hd - 0.02], fine(TINT.steelPale), "k");
      for (const y of [0.5, 1.2, 1.9, 2.5]) at.slab(f, [u - 0.05, u + 0.05], [y - 0.05, y + 0.05], [hd - 0.02, hd + 0.01], fine(TINT.ink), "k");
    }
    cross(at, f, 1.55, 0.4, hd - 0.1, TINT.steelPale, 0.35);
  }
});
export const piston = (): PaintMesh => made(13, ({ mesh }) => {
  mesh.lathe(0, 0, 0, [[0.62, 0], [0.62, 0.35], [0.4, 0.42], [0.4, 7]], fine(TINT.steelPale), 14);
  for (const [x, z] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]] as const) mesh.lathe(x, 0, z, [[0.13, 0], [0.13, 7]], fine(TINT.wallPale), 8);
});
/** A cogwheel that looks along +z. */
export const cog = (r: number, teeth: number): PaintMesh => made(14, (at) => {
  const { mesh } = at;
  const [face, rim, hub] = [fine(TINT.steel, { id: 2 }), fine(shaded(TINT.steel, 0.65), { id: 3 }), fine(TINT.steelPale, { id: 4 })];
  const p = (a: number, k: number, o: number): Vec3 => [Math.sin(a) * k, Math.cos(a) * k, o];
  for (let i = 0; i < teeth; i++) {
    const [a, b, c] = [(i / teeth) * TAU, ((i + 0.5) / teeth) * TAU, ((i + 1) / teeth) * TAU];
    for (const [from, to, k] of [[a, b, r], [b, c, r * 0.84]] as const) {
      mesh.quad(p(from, r * 0.5, 0.14), p(to, r * 0.5, 0.14), p(to, k, 0.14), p(from, k, 0.14), face, [0, 0, 1]);
      mesh.quad(p(from, k, 0.14), p(to, k, 0.14), p(to, k, 0), p(from, k, 0), rim, p((from + to) / 2, 1, 0));
    }
    for (const [at_, s] of [[b, 1], [a, -1]] as const) mesh.quad(p(at_, r * 0.84, 0.14), p(at_, r, 0.14), p(at_, r, 0), p(at_, r * 0.84, 0), rim, [Math.cos(at_) * s, -Math.sin(at_) * s, 0]);
  }
  for (let i = 0; i < 5; i++) mesh.bar(p((i / 5) * TAU, r * 0.1, 0.08), p((i / 5) * TAU, r * 0.56, 0.08), r * 0.07, hub, 4);
  for (let i = 0; i < 10; i++) mesh.quad(p((i / 10) * TAU, 0, 0.18), p((i / 10) * TAU, r * 0.18, 0.18), p(((i + 1) / 10) * TAU, r * 0.18, 0.18), p(((i + 1) / 10) * TAU, 0, 0.18), hub, [0, 0, 1]);
});

// ---------- The cold room ----------

/** Hers: it comes out towards -x. In it lies what she came for. */
export const herDrawer = (): PaintMesh => made(15, (at) => {
  const f = frame(0, 0, -HALF);
  const [hw, hd, low, high] = [0.55, 0.42, 0.75, 1.2];
  at.slab(f, [-hd - 0.06, hd + 0.06], [low - 0.02, high + 0.03], [hw - 0.03, hw + 0.03], fine(hex("#d9eef0")));
  at.border(f, [-hd, hd], [low + 0.05, high - 0.04], [hw + 0.03, hw + 0.045], 0.04, fine(TINT.icePale));
  at.slab(f, [-0.16, 0.16], [low + 0.09, low + 0.13], [hw + 0.03, hw + 0.09], fine(TINT.steelDark));
  at.panel(f, [-0.2, 0.2], [low + 0.2, low + 0.34], hw + 0.036, fine(TINT.paper, { glow: 0.6 }));
  for (const s of [-1, 1] as const) at.slab(f, s < 0 ? [-hd, -hd + 0.03] : [hd - 0.03, hd], [low, high - 0.08], [-hw, hw - 0.03], fine(TINT.ice));
  at.slab(f, [-hd, hd], [low, low + 0.04], [-hw, hw - 0.03], fine(TINT.ice));
  at.panel(f, [-hd + 0.03, hd - 0.03], [low, low + 0.01], hw - 0.04, fine(TINT.ice));
  // A small white box with a ribbon of paper, a photograph, and one tooth-white pill bottle.
  const box = frame(0.15, 0.02, -HALF + 0.25);
  at.slab(box, [-0.13, 0.13], [low + 0.04, low + 0.17], [-0.08, 0.08], fine(hex("#f4fbf4"), { glow: 0.55 }));
  at.slab(box, [-0.02, 0.02], [low + 0.04, low + 0.174], [-0.084, 0.084], fine(hex("#b4524a")));
  at.bottle([-0.15, low + 0.04, 0.2], 0.06, 0.2, TINT.brownPale, TINT.paper);
  at.slab(frame(-0.2, -0.15, -HALF - 0.3), [-0.09, 0.09], [low + 0.05, low + 0.06], [-0.12, 0.12], fine(TINT.cream));
});
/** A pair of tubes across the room, that may be lit or not. */
export const coldTube = (lit: boolean): PaintMesh => made(16, (at) => {
  for (const o of [-0.09, 0.09]) at.slab(OWN, [-1.25, 1.25], [-0.02, 0.06], [o - 0.045, o + 0.045], lit ? fine(TINT.iceTube, { glow: 3.6 }) : fine(TINT.iceDark), "t");
});
export const blades = (): PaintMesh => made(17, ({ mesh }) => {
  for (let i = 0; i < 4; i++) {
    const p = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r];
    const a = (i / 4) * TAU;
    mesh.twoSided(p(a, 0.07, 0.03), p(a - 0.1, 0.42, 0.05), p(a + 0.7, 0.42, -0.03), p(a + 0.5, 0.07, -0.03), fine(TINT.iceDark));
  }
  mesh.lathe(0, -0.06, 0, [[0, 0], [0.08, 0.02], [0.08, 0.1]], fine(TINT.steelPale), 7);
});

// ---------- The round counter ----------

export const wall = (): PaintMesh => made(18, drawerWall);
/** A drawer of the round wall, for somebody to crawl out of: towards -z. */
export const bigDrawer = (): PaintMesh => made(19, (at) => {
  const { hw, hd, high, knob } = DRAWER;
  const f = frame(0, 0, Math.PI);
  const [wood, dark, edge] = [fine(hex("#5c9a83")), fine(TINT.deep), fine(TINT.steelPale)];
  at.slab(f, [-hw, hw], [0.03, high], [hd - 0.07, hd], wood);
  at.border(f, [-hw + 0.1, hw - 0.1], [0.13, high - 0.1], [hd, hd + 0.035], 0.09, edge);
  at.panel(f, [-0.42, 0.42], [0.22, 0.42], hd + 0.005, fine(TINT.paper));
  for (let i = 0; i < 2; i++) at.panel(f, [-0.34, 0.1 + i * 0.16], [0.27 + i * 0.07, 0.3 + i * 0.07], hd + 0.01, fine(TINT.trim));
  at.mesh.lathe(...f.at(0, knob - 0.09, hd + 0.06), [[0, 0], [0.09, 0.05], [0.09, 0.13], [0, 0.18]], fine(hex("#8a7a4c")), 8);
  for (const s of [-1, 1] as const) {
    const u: Range = s < 0 ? [-hw, -hw + 0.06] : [hw - 0.06, hw];
    at.slab(f, u, [0.03, high - 0.1], [-hd - 0.9, hd - 0.07], wood);
  }
  at.slab(f, [-hw, hw], [0.02, 0.07], [-hd - 0.9, hd - 0.07], dark);
  at.panel(f, [-hw, hw], [0.05, high - 0.1], -hd - 0.88, dark);
  for (let i = 0; i < 12; i++) at.tumbled(f.at(at.between(-0.75, 0.75), 0.12 + at.next() * 0.1, at.between(-0.6, 0.6)), [at.between(0.18, 0.34), 0.1, at.between(0.12, 0.2)], [at.next() * 0.3, at.next() * 6, at.next() * 0.3]);
});
/** A tube that stands over one of the large drawers, up to the cornice: it says from afar which of them is about to open. Told from the middle of the wall. */
export const column = (lit: boolean): PaintMesh => made(26, (at) => {
  const f = frame(0, ROUND.r / Math.cos(Math.PI / ROUND.pieces) - 0.02, Math.PI);
  at.slab(f, [-0.17, 0.17], [1.14, 6.06], [-0.1, 0.05], fine(TINT.steelDark), "k");
  for (const y of [1.2, 2.8, 4.4, 5.9]) at.slab(f, [-0.21, 0.21], [y - 0.05, y + 0.05], [-0.1, 0.16], fine(TINT.steelPale), "k");
  at.slab(f, [-0.055, 0.055], [1.25, 5.85], [0.05, 0.13], lit ? fine(EMBER, { glow: 3.4 }) : fine(shaded(TINT.tube, 0.8), { glow: 0.35 }), "k");
});
/** Rolling ladders before the wall, so that somebody could reach what is up there. */
export const ladder = (): PaintMesh => made(27, (at) => {
  const f = frame(0, ROUND.r - 0.06, Math.PI);
  const brass = fine(hex("#8a7a4c"));
  for (const u of [-0.26, 0.26]) at.mesh.bar(f.at(u, 0.06, 0.28), f.at(u, 5.95, 0.1), 0.034, brass, 5);
  for (let y = 0.35; y < 5.8; y += 0.36) at.mesh.bar(f.at(-0.26, y, 0.28 - ((y - 0.06) / 5.89) * 0.18), f.at(0.26, y, 0.28 - ((y - 0.06) / 5.89) * 0.18), 0.022, brass, 4);
  for (const u of [-0.26, 0.26]) wheel(at, f.at(u, 0.08, 0.29), 0.08, 0.05);
});
/** What falls before the way in as the wall turns: slats, told from the middle of the wall and seen from within. */
export const shutter = (): PaintMesh => made(24, (at) => {
  const f = frame(0, -ROUND.r, 0);
  const w = ROUND.r * Math.tan(Math.PI / ROUND.pieces) + 0.03;
  for (let i = 0; i < 22; i++) at.slab(f, [-w, w], [i * 0.276, i * 0.276 + 0.25], [-0.06, i % 2 ? 0 : 0.02], fine(shaded(TINT.steelDark, 0.85 + at.next() * 0.35)), "k");
  at.slab(f, [-w, w], [0, 0.16], [-0.06, 0.07], fine(TINT.steelPale), "k");
  for (const s of [-1, 1] as const) at.slab(f, s < 0 ? [-w, -w + 0.1] : [w - 0.1, w], [0, 6.06], [-0.06, 0.09], fine(TINT.steel), "k");
  at.slab(f, [-0.62, 0.62], [2.2, 2.85], [0, 0.05], fine(TINT.cream), "k");
  for (let i = 0; i < 3; i++) at.panel(f, [-0.46, 0.1 + at.next() * 0.36], [2.34 + i * 0.15, 2.41 + i * 0.15], 0.055, fine(TINT.ink));
});
/** The knob while it can be shot. */
export const knob = (): PaintMesh => made(21, ({ mesh }) => {
  mesh.lathe(0, -0.17, 0, [[0, 0], [0.12, 0.05], [0.17, 0.13], [0.17, 0.21], [0.12, 0.29], [0, 0.34]].map(([r, y]) => [r! * 1.75, y! * 1.75 - 0.13] as const), fine(AMBER, { glow: 3.2 }), 12);
});
/** One of eight pieces of the counter; whoever stands before it looks along -z. */
export const counterPiece = (): PaintMesh => made(22, (at) => {
  const { high, r, pieces } = COUNTER;
  const hw = (r + 0.3) * Math.tan(Math.PI / pieces);
  const small = (r - 0.3) * Math.tan(Math.PI / pieces);
  const { mesh } = at;
  // Between two rings of eight sides: wider without than within.
  const p = (u: number, y: number, k: number): Vec3 => [u * (small + (hw - small) * k), y, -0.3 + 0.6 * k];
  const body = fine(TINT.steelPale);
  const slice = (y0: number, y1: number, k0: number, k1: number, look = body): void => {
    mesh.quad(p(-1, y0, k1), p(1, y0, k1), p(1, y1, k1), p(-1, y1, k1), look);
    mesh.quad(p(1, y0, k0), p(-1, y0, k0), p(-1, y1, k0), p(1, y1, k0), look);
    mesh.quad(p(-1, y1, k1), p(1, y1, k1), p(1, y1, k0), p(-1, y1, k0), look);
    for (const s of [-1, 1]) mesh.quad(p(s, y0, k0), p(s, y0, k1), p(s, y1, k1), p(s, y1, k0), look, [s, 0, 0]);
  };
  slice(0, 0.16, 0.05, 0.95, fine(TINT.steelDark));
  slice(0.16, 1.14, 0.1, 0.86);
  slice(1.14, high, 0, 1.03, fine(TINT.wallPale));
  const out = -0.3 + 0.6 * 0.86;
  const [u0, u1] = [-hw * 0.82, hw * 0.82];
  // The front is a dim glass display case: shelves of medicine behind a cool green sheen, not a blank lightbox.
  at.panel(OWN, [u0, u1], [0.3, 1.0], out + 0.008, fine(shaded(TINT.deep, 1.1)));
  for (const [y0, y1] of [[0.55, 0.58], [0.76, 0.79]] as const) at.panel(OWN, [u0, u1], [y0, y1], out + 0.018, fine(TINT.steelDark));
  const bays: readonly Range[] = [[u0 + 0.04, -0.3 * hw - 0.035], [-0.3 * hw + 0.035, 0.3 * hw - 0.035], [0.3 * hw + 0.035, u1 - 0.04]];
  const stock = [TINT.paper, TINT.cream, TINT.bottlePale, TINT.brownPale, TINT.icePale, TINT.steelPale] as const;
  const labels = [TINT.steelDark, TINT.brown, TINT.bottle, TINT.ink] as const;
  for (const [row, top] of [[0.61, 0.75], [0.82, 0.98]] as const) {
    for (const [b0, b1] of bays) {
      for (let u = b0 + 0.025; u < b1 - 0.09;) {
        const wide = Math.min(b1 - u, 0.09 + at.next() * 0.13);
        if (at.next() < 0.86) {
          const tall = 0.07 + at.next() * (top - row - 0.085);
          at.slab(OWN, [u, u + wide - 0.014], [row, row + tall], [out + 0.011, out + 0.03], fine(at.pick(stock)));
          if (wide > 0.14) at.panel(OWN, [u + 0.014, u + wide - 0.028], [row + tall * 0.35, row + tall * 0.55], out + 0.033, fine(at.pick(labels)));
        }
        u += wide;
      }
    }
  }
  at.panel(OWN, [u0 + 0.04, u0 + 0.11], [0.33, 0.97], out + 0.038, fine(TINT.icePale, { glow: 0.1 }));
  at.panel(OWN, [u1 - 0.12, u1 - 0.09], [0.33, 0.97], out + 0.038, fine(TINT.ice, { glow: 0.12 }));
  at.border(OWN, [u0, u1], [0.3, 1.0], [out, out + 0.055], 0.06, fine(TINT.steel));
  for (const u of [-0.3, 0.3]) at.slab(OWN, [u * hw - 0.02, u * hw + 0.02], [0.3, 1.0], [out, out + 0.04], fine(TINT.steel), "k");
});

/** One of the pieces of the floor inside the counter: a wedge with its point at the middle of the hall, looking along +z. Boards within, tiles without. */
export const counterFloor = (pieces: number): PaintMesh => made(74, ({ mesh }) => {
  const half = Math.PI / pieces;
  const [r, inner] = [SHAFT.r - 0.01, COUNTER.r - 0.32];
  const p = (t: number, out: number, y = 0): Vec3 => [Math.sin(t) * out, y, Math.cos(t) * out];
  const up: Vec3 = [0, 1, 0];
  const [board, tile, dark] = [fine(TINT.board, { id: 330 }), fine(hex("#64867a"), { id: 331 }), fine(TINT.ink, { id: 332 })];
  mesh.tri(p(0, 0), p(-half, inner), p(half, inner), up, up, up, board);
  for (const [a, b] of [[-half, 0], [0, half]] as const) mesh.quad(p(a, inner), p(a, r), p(b, r), p(b, inner), a < 0 ? tile : fine(shaded(hex("#64867a"), 0.8), { id: 333 }), up);
  // Joints, a hatch ring, and what it is made of, seen when it tips.
  for (const out of [0.9, 1.6]) mesh.quad(p(-half, out - 0.02, 0.002), p(-half, out + 0.02, 0.002), p(half, out + 0.02, 0.002), p(half, out - 0.02, 0.002), dark, up);
  mesh.quad(p(-half, inner - 0.05, 0.003), p(-half, inner + 0.05, 0.003), p(half, inner + 0.05, 0.003), p(half, inner - 0.05, 0.003), fine(TINT.steelPale, { id: 334 }), up);
  mesh.quad(p(-half, r, -0.16), p(half, r, -0.16), p(half, r, 0), p(-half, r, 0), dark);
  for (const s of [-1, 1] as const) {
    const [a, b, c, d] = [p(s * half, 0, -0.16), p(s * half, r, -0.16), p(s * half, r, 0), p(s * half, 0, 0)];
    mesh.quad(a, b, c, d, dark);
    mesh.quad(d, c, b, a, dark);
  }
  mesh.tri(p(0, 0, -0.16), p(half, r, -0.16), p(-half, r, -0.16), [0, -1, 0], [0, -1, 0], [0, -1, 0], dark);
});
/** What falls before the passage: slats of steel, thick with frost, seen from both sides. Its foot is at 0. */
export const steelShutter = (): PaintMesh => made(75, (at) => {
  const { half, high } = PASSAGE;
  for (let y = 0; y < high; y += 0.24) at.slab(OWN, [-half + 0.02, half - 0.02], [y + 0.012, Math.min(high, y + 0.24)], [-0.06, 0.06], fine(shaded(TINT.ice, at.between(0.65, 0.95))));
  at.slab(OWN, [-half + 0.02, half - 0.02], [-0.01, 0.14], [-0.09, 0.09], fine(TINT.iceDark));
  for (let u = -half + 0.1; u < half - 0.3; u += 0.44) at.mesh.quad([u, 0.01, 0.096], [u + 0.2, 0.01, 0.096], [u + 0.36, 0.13, 0.096], [u + 0.16, 0.13, 0.096], fine(TINT.cream));
});
/** The amber of a small board: a glass bulb between two clamps, looking along +z. */
export const relay = (): PaintMesh => made(76, ({ mesh }) => {
  const [glass, steel] = [fine(AMBER, { glow: 3.2, id: 340 }), fine(TINT.steelPale, { id: 341 })];
  mesh.lathe(0, -0.2, 0.05, [[0, 0], [0.1, 0.03], [0.17, 0.12], [0.18, 0.22], [0.13, 0.33], [0.06, 0.39], [0, 0.4]], glass, 10);
  for (const y of [-0.3, 0.19]) mesh.lathe(0, y, 0.05, [[0.07, 0], [0.11, 0.03], [0.11, 0.09], [0.06, 0.12], [0, 0.12]], steel, 8);
});
/** Half of the lid that slides before it. */
export const relayCover = (): PaintMesh => made(77, (at) => {
  at.slab(OWN, [-0.17, 0.17], [-0.33, 0.33], [0.25, 0.29], fine(TINT.steel));
  for (const y of [-0.2, 0, 0.2]) at.slab(OWN, [-0.12, 0.12], [y - 0.03, y + 0.03], [0.29, 0.305], fine(TINT.steelDark), "k");
});
