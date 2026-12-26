import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { COUNTER, ROUND } from "../../../src/levels/places/pharmacy-rules";
import { Fitter, fine, frame, OWN, shaded, TINT } from "../places/pharmacy-kit";

/** What the scene of the Wrong Name has of its own: slips of paper, the bell on the counter, small drawers, and what puts the lamps out. */

const TAU = Math.PI * 2;
const made = (seed: number, build: (at: Fitter) => void): PaintMesh => {
  const at = new Fitter(new PaintMesh(), seed);
  build(at);
  return at.mesh;
};
const PAPER = hex("#f3efdc");
const INK = hex("#26324a");
export const RED = hex("#d81c14");

/** "Mariam", as one writes it by hand: each letter in one go, from the line up, in shares of the height of a small one. */
const HERS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0], [0.25, 2.3], [0.9, 0.7], [1.6, 2.35], [1.9, 0]],
  [[3.15, 0.9], [2.75, 1.05], [2.4, 0.6], [2.5, 0.08], [2.85, 0.05], [3.15, 0.45], [3.2, 1.05], [3.2, 0.12], [3.45, 0]],
  [[3.75, 1.05], [3.8, 0], [3.82, 0.6], [4.1, 1.02], [4.45, 1]], [[4.85, 1], [4.85, 0.1], [5.1, 0]], [[4.82, 1.55], [4.9, 1.62]],
  [[6.1, 0.9], [5.7, 1.05], [5.35, 0.6], [5.45, 0.08], [5.8, 0.05], [6.1, 0.45], [6.15, 1.05], [6.15, 0.12], [6.4, 0]],
  [[6.7, 1.05], [6.72, 0], [6.75, 0.6], [7.05, 1.02], [7.25, 0.8], [7.27, 0], [7.3, 0.6], [7.6, 1.02], [7.82, 0.8], [7.85, 0.1], [8.1, 0]],
];
/** A slip of paper, 1 wide and 0.58 high, that looks along +z and back; somebody has written on it, and somebody has struck it out. Without that stroke it is hers, and can be read. */
export const slip = (seed: number, struck = true): PaintMesh => made(seed, (fit) => {
  const { mesh } = fit;
  const [w, h] = [0.5, 0.29];
  const bend = 0.05 + 0.05 * fit.next();
  // Paper is never flat: it is bent once along its middle.
  const at = (x: number, y: number, o = 0): Vec3 => [x, y, bend * (1 - (x / w) ** 2) + o];
  const cuts = [-w, -w * 0.4, w * 0.4, w];
  const paper = fine(PAPER, { glow: 0.62, id: 3 });
  for (let i = 0; i < 3; i++) {
    const [a, b] = [cuts[i]!, cuts[i + 1]!];
    mesh.quad(at(a, -h), at(b, -h), at(b, h), at(a, h), paper);
    mesh.quad(at(b, -h, -0.012), at(a, -h, -0.012), at(a, h, -0.012), at(b, h, -0.012), fine(shaded(PAPER, 0.8), { glow: 0.42, id: 4 }));
  }
  const line = (from: readonly [number, number], to: readonly [number, number], thick: number, color: Rgb, o: number, glow = 0.5): void => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / long) * thick, (dx / long) * thick];
    const look = fine(color, { glow, id: 5 });
    mesh.quad(at(from[0] - nx, from[1] - ny, o), at(to[0] - nx * 0.6, to[1] - ny * 0.6, o), at(to[0] + nx * 0.6, to[1] + ny * 0.6, o), at(from[0] + nx, from[1] + ny, o), look);
  };
  if (!struck) for (const letter of HERS) for (let i = 1; i < letter.length; i++) {
    const [p, q] = [letter[i - 1]!, letter[i]!].map(([x, y]) => [-0.4 + x * 0.098 + y * 0.008, -0.09 + y * 0.118] as const) as [readonly [number, number], readonly [number, number]];
    line(p, q, 0.0135, INK, 0.012);
  }
  // Or a name in a hand that nobody can read: up, down and on.
  else {
    const hand: (readonly [number, number])[] = [[-0.38, -0.09], [-0.345, 0.14], [-0.295, -0.02], [-0.24, 0.15], [-0.215, -0.07]];
    const [loops, each] = [5, 7];
    const highs = Array.from({ length: loops + 1 }, () => fit.between(0.035, 0.06));
    highs[1 + Math.floor(fit.next() * 3)] = 0.13;
    for (let i = 1; i <= loops * each; i++) {
      const [s, a] = [i / (loops * each), (i / each) * TAU];
      const high = highs[Math.floor(i / each)]!;
      hand.push([-0.215 + 0.56 * s - 0.03 * Math.sin(a), -0.07 + high * (1 - Math.cos(a))]);
    }
    for (let i = 1; i < hand.length; i++) line(hand[i - 1]!, hand[i]!, 0.0105, INK, 0.012);
  }
  line([-0.38, -0.19], [0.36, -0.18], 0.006, shaded(INK, 1.8), 0.012);
  if (struck) {
    line([-0.45, -0.09], [0.43, 0.12], 0.026, RED, 0.022, 0.9);
    if (seed % 2) line([-0.4, 0.06], [0.45, -0.02], 0.018, RED, 0.026, 0.9);
  }
});
/** The stroke through her name: it grows from its left end. */
export const stroke = (seed: number): PaintMesh => made(seed, (fit) => {
  const { mesh } = fit;
  const look = fine(RED, { glow: 1.25, id: 7 });
  const steps = 7;
  const edge = (i: number, side: number): Vec3 => [i / steps, side * (0.042 - 0.024 * (i / steps)) + 0.012 * Math.sin(i * 2.1 + seed), 0];
  for (let i = 0; i < steps; i++) mesh.quad(edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), edge(i, 1), look);
  for (let i = 0; i < 3; i++) {
    const [x, y] = [0.9 + 0.12 * fit.next(), (fit.next() - 0.5) * 0.12];
    mesh.quad([x, y, 0], [x + 0.05, y, 0], [x + 0.05, y + 0.02, 0], [x, y + 0.02, 0], look);
  }
});

/** The bell on the counter, without its button; its foot is at 0. */
export const bell = (): PaintMesh => made(71, ({ mesh }) => {
  const [brass, pale, dark] = [fine(hex("#c9a24a"), { glow: 0.16 }), fine(hex("#f2dc9a"), { glow: 0.3 }), fine(hex("#3a3226"))];
  mesh.lathe(0, 0, 0, [[0.2, 0], [0.21, 0.025], [0.16, 0.045]], dark, 18);
  mesh.lathe(0, 0.05, 0, [[0.175, 0], [0.18, 0.02], [0.165, 0.065], [0.125, 0.115], [0.07, 0.142], [0.025, 0.15]], brass, 18);
  mesh.lathe(0, 0.062, 0, [[0.183, 0], [0.186, 0.008], [0.182, 0.016]], pale, 18);
});
export const button = (): PaintMesh => made(72, ({ mesh }) => {
  mesh.lathe(0, 0, 0, [[0.013, -0.05], [0.013, 0.02], [0.034, 0.028], [0.04, 0.042], [0.028, 0.054], [0, 0.058]], fine(hex("#f2dc9a"), { glow: 0.3 }), 10);
});

/** One of the small drawers of the round wall, as `drawerWall` has them: its front lies at z 0 and it comes out along +z. */
export const DRAWERS = { columns: 4, rows: 7, low: 1.2, high: 3.2 / 7 } as const;
const HALF = ROUND.r * Math.tan(Math.PI / ROUND.pieces);
export const drawerSpot = (column: number, row: number): readonly [aside: number, up: number] => {
  const wide = (HALF * 2 - 0.12) / DRAWERS.columns;
  return [-HALF + 0.06 + (column + 0.5) * wide, DRAWERS.low + (row + 0.5) * DRAWERS.high];
};
export const smallDrawer = (seed: number): PaintMesh => made(seed, (at) => {
  const [hw, hh] = [(HALF * 2 - 0.12) / DRAWERS.columns / 2 - 0.022, DRAWERS.high / 2 - 0.022];
  const color = hex(["#74b49b", "#66a68e", "#82c0a8"][seed % 3]!);
  // Its front catches the light of the others: an open one is told from the wall at a glance.
  at.slab(OWN, [-hw, hw], [-hh, hh], [-0.03, 0.012], fine(color, { glow: 0.3 }));
  at.panel(OWN, [-hw * 0.5, hw * 0.5], [hh * 0.12, hh * 0.72], 0.017, fine(TINT.paper));
  at.slab(OWN, [-0.03, 0.03], [-hh * 0.45, -hh * 0.45 + 0.06], [0.01, 0.06], fine(TINT.ink), "k");
  // The box behind it, and what is left in it.
  for (const s of [-1, 1] as const) at.slab(OWN, s < 0 ? [-hw + 0.03, -hw + 0.06] : [hw - 0.06, hw - 0.03], [-hh + 0.03, hh * 0.55], [-0.6, -0.03], fine(hex("#ffdf9c"), { glow: 1.15 }));
  at.slab(OWN, [-hw + 0.04, hw - 0.04], [-hh + 0.02, -hh + 0.06], [-0.6, -0.03], fine(hex("#ffc262"), { glow: 1 }));
  for (let i = 0; i < 4; i++) at.panel(OWN, [-hw * 0.7 + at.next() * 0.06, hw * 0.7 - at.next() * 0.06], [-hh * 0.6, hh * (0.4 + 0.25 * at.next())], -0.1 - i * 0.11, fine(PAPER, { glow: 0.95 }));
});

/** What lies over the tubes: dark when they are out, ember when they burn for him. Each is told from the middle of the hall. */
export const CROWN = { pieces: 12, r: 3.1, y: 8.2 } as const;
const over = (burns: boolean): ReturnType<typeof fine> => (burns ? fine(hex("#ff3a18"), { glow: 1.3 }) : fine(hex("#1d3040")));
export const crownPiece = (burns: boolean): PaintMesh => made(74, ({ mesh }) => {
  const p = (t: number): Vec3 => [Math.sin(t) * CROWN.r, CROWN.y, Math.cos(t) * CROWN.r];
  mesh.bar(p(-0.004), p(TAU / CROWN.pieces + 0.004), burns ? 0.13 : 0.12, over(burns), 6);
});
export const cornicePiece = (burns: boolean): PaintMesh => made(75, (at) => at.slab(frame(0, ROUND.r + 0.05, Math.PI), [-0.33, 0.33], [6.47, 6.93], [0.01, 0.05], over(burns), "k"));
export const counterPiece = (burns: boolean): PaintMesh => made(76, (at) => {
  const hw = (COUNTER.r + 0.3) * Math.tan(Math.PI / COUNTER.pieces);
  const out = COUNTER.r - 0.3 + 0.6 * 0.86;
  const look = burns ? fine(hex("#a3200c"), { glow: 0.5 }) : fine(hex("#24404a"));
  for (const [a, b] of [[-0.82, -0.32], [-0.28, 0.28], [0.32, 0.82]] as const) at.slab(frame(0, 0, 0), [a * hw, b * hw], [0.3, 1.0], [out + 0.012, out + 0.03], look, "k");
});
