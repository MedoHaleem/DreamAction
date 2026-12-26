import { CARS, COAL, HALF, PLANK, TORN } from "../../../src/levels/places/train-plan";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Brush, deco, INK, look } from "./train-brush";
import { CAR, inner, SIDES } from "./train-cars";

/** What has come open on the train: the sides of the tender, which fall away in the last third of the fight, the torn end of the dining roof, and the plank beside its stairs. */

/** The bunkers of the tender come in so many pieces a side. */
export const BUNKERS = 5;
const LONG = (CARS.tender[1] - CARS.tender[0]) / BUNKERS;
export const bunkerAt = (i: number): number => CARS.tender[0] + LONG * (i + 0.5);
/** Half the width of the tender's floor, which is what is left. */
export const EDGE = 5;

/** One piece of the left side, with its middle at 0 and the edge of the floor at x 0: plates with ribs, and coal behind and on them. */
export function bunker(b: Brush): void {
  const side = COAL.side - EDGE;
  b.box(side + 0.05, 0, 0, 0.1, COAL.sideHigh, LONG, INK.iron);
  b.box(side + 0.06, COAL.sideHigh - 0.05, 0, 0.2, 0.09, LONG, INK.ironLight);
  const f = b.in({ x: side, turn: -Math.PI / 2 });
  for (const x of [-LONG / 2 + 0.05, 0]) f.box(x, 0, 0.004, 0.09, COAL.sideHigh - 0.05, 0.03, INK.ironLight, "n");
  deco(f.in({ x: LONG / 4, y: 0.52 }), 1.7, 0.7, INK.giltDark, 1, 0.03);
  const g = b.in({ x: 0.55, turn: Math.PI / 2 });
  g.plate(-LONG / 2, LONG / 2, CAR.sill, 1.08, [], INK.body);
  for (const s of SIDES) deco(g.in({ x: (s * LONG) / 4, y: 0.5 }), LONG / 2 - 0.4, 1, INK.gilt, s > 0 ? 1 : 0);
  b.box(0.55, 1.04, 0, 0.12, 0.1, LONG, INK.edge);
  b.quad([-0.4, 0.98, LONG / 2], [0.5, 1.04, LONG / 2], [0.5, 1.04, -LONG / 2], [-0.4, 0.98, -LONG / 2], INK.coal);
  // What is inside is only seen once they tip over.
  for (const s of SIDES) b.sheet([side, CAR.sill, (s * LONG) / 2], [0.55, CAR.sill, (s * LONG) / 2], [0.55, 1.03, (s * LONG) / 2], [side, 1, (s * LONG) / 2], INK.ironDeep);
  b.sheet([side, 0, LONG / 2], [0.55, CAR.sill, LONG / 2], [0.55, CAR.sill, -LONG / 2], [side, 0, -LONG / 2], INK.ironDeep);
  for (let i = 0; i < 14; i++) {
    const k = (i * 13) % 23;
    const size = 0.14 + 0.016 * (k % 7);
    b.in({ x: -0.24 + 0.2 * ((i * 7) % 4), y: 0.9 + 0.02 * (k % 4), z: -LONG / 2 + 0.16 + (i * (LONG - 0.32)) / 13, turn: k }).slab(0, 0, 0, size * 1.4, size * 0.9, size * 1.1, size * 0.25, i % 3 ? INK.coal : INK.coalLight, INK.coalLight);
  }
}

/** The bare edge under the bunkers: a kerb that holds a boot, stumps of the ribs, and pale stripes, so that nobody has to look for where the floor ends. */
export function bareEdge(b: Brush): void {
  const [z0, z1] = CARS.tender;
  const [zc, long] = [(z0 + z1) / 2, z1 - z0];
  const pale = look("#e0d8ea", 0, { glow: 0.55 });
  for (const s of SIDES) {
    b.box(s * EDGE, CAR.sill, zc, 0.16, 0.1 - CAR.sill, long, INK.ironLight);
    b.box(s * 4.9, 0, zc, 0.07, 0.016, long, pale, "b");
    const n = Math.round(long / 0.7);
    for (let i = 0; i < n; i++) {
      const z = z0 + ((i + 0.5) * long) / n;
      const at = (x: number, slip: number): Vec3 => [s * x, 0.012, z + slip];
      const [a, c, d, e] = [at(4.58, 0.1), at(4.84, -0.22), at(4.84, 0.02), at(4.58, 0.34)];
      if (s > 0) b.quad(e, d, c, a, pale);
      else b.quad(a, c, d, e, pale);
      // Rivets where the plates were torn off, and here and there a piece of a rib.
      if (i % 3) b.lathe(s * EDGE, 0.1, z, [[0.045, 0], [0.03, 0.02], [0, 0.025]], INK.steel, 5);
      else b.in({ x: s * EDGE, y: 0.08, z, roll: -s * (0.35 + 0.2 * Math.sin(i * 2.3)), turn: 0.2 * Math.sin(i) }).box(0, 0, 0, 0.05, 0.14 + 0.1 * Math.abs(Math.sin(i * 1.7)), 0.12, INK.iron);
    }
  }
}

/** The near end of the dining roof. From its right edge to `TORN.to` a branch or an arm has taken it off: there the room under it lies open, dark. */
export function tornRoof(b: Brush): void {
  const [z0, z1] = [CARS.diningRoof[0], TORN.end];
  const [y, e, s, l, zb] = [CAR.roof, CAR.eaves, CAR.slope, CAR.fascia, CARS.diningRoof[0] - 0.42];
  const long = z1 - z0;
  // The whole side.
  const n = 5;
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [TORN.to + (i * (HALF - TORN.to)) / n, TORN.to + ((i + 1) * (HALF - TORN.to)) / n];
    b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], i === n - 1 ? INK.roofLight : i % 2 ? INK.roof : INK.roofDeep);
  }
  b.quad([HALF, y, z1], [e, s, z1], [e, s, zb], [HALF, y, z0], INK.roofLight);
  b.quad([e, s, z1], [e, l, z1], [e, l, zb], [e, s, zb], INK.edge);
  b.quad([e, l, z1], [CAR.out, l, z1], [CAR.out, l, zb], [e, l, zb], INK.bodyDeep);
  b.bar([HALF, y, z0], [HALF, y, z1], 0.035, INK.edge, 6);
  b.quad([HALF, y, z0], [e, s, zb], [TORN.to, s, zb], [TORN.to, y, z0], INK.roofLight);
  b.quad([e, s, zb], [e, l, zb], [TORN.to, l, zb], [TORN.to, s, zb], INK.edge);
  b.bar([TORN.to, y, z0], [HALF, y, z0], 0.035, INK.edge, 6);
  deco(b.in({ x: (TORN.to + HALF) / 2, y: (y + s) / 2, z: (z0 + zb) / 2, turn: Math.PI, nod: -0.918 }), 3.2, 0.5, INK.gilt, 0, 0.045);
  // The room under the hole: walls that go down into the dark.
  const [dark, deep] = [look("#2a2036"), look("#171226")];
  const [low, mid] = [-0.3, 1.9];
  for (const [y0, y1, one] of [[low, mid, deep], [mid, y - 0.12, dark]] as const) {
    b.sheet([-HALF, y0, z1], [TORN.to, y0, z1], [TORN.to, y1, z1], [-HALF, y1, z1], one);
    b.sheet([TORN.to, y0, z0], [TORN.to, y0, z1], [TORN.to, y1, z1], [TORN.to, y1, z0], one);
    b.sheet([-HALF, y0, z0], [-HALF, y0, z1], [-HALF, Math.min(y1, l), z1], [-HALF, Math.min(y1, l), z0], one);
    b.sheet([-HALF, y0, z0], [TORN.to, y0, z0], [TORN.to, Math.min(y1, l), z0], [-HALF, Math.min(y1, l), z0], one);
  }
  b.sheet([-HALF, low, z1], [TORN.to, low, z1], [TORN.to, low, z0], [-HALF, low, z0], deep);
  // The rim: the thickness of the boards, pale where they broke, and their teeth.
  const teeth = (count: number, at: (k: number, out: number, y: number) => Vec3, salt: number): void => {
    for (let i = 0; i < count; i++) {
      const tooth = 0.08 + 0.3 * Math.abs(Math.sin((i + salt) * 2.7 + 0.6));
      const [a, c, m] = [i / count, (i + 1) / count, (i + 0.25 + 0.5 * Math.abs(Math.sin(i * 1.9 + salt))) / count];
      b.sheet(at(a, 0, y - 0.12), at(c, 0, y - 0.12), at(c, 0, y), at(a, 0, y), INK.woodDeep);
      b.sheet(at(a, 0, y - 0.004), at(c, 0, y - 0.004), at(m, tooth, y - 0.03), at(m, tooth, y - 0.03), INK.woodLight);
    }
  };
  teeth(12, (k, out, up) => [-HALF + k * (TORN.to + HALF), up, z1 - out], 0);
  teeth(4, (k, out, up) => [TORN.to - out, up, z0 + k * long], 5);
  // One rafter is still there, bent down; and the bare top of the wall.
  b.wire([[-1.9, y - 0.1, z1], [-1.95, y - 0.25, z1 - 0.7], [-2.1, y - 0.8, z1 - 1.05]], 0.05, INK.ironLight, 6);
  b.box(-(HALF + 0.1), l - 0.04, (z0 + z1) / 2, 0.24, 0.05, long, INK.woodLight);
  b.box((TORN.to - HALF) / 2, l - 0.04, z0 + 0.02, TORN.to + HALF, 0.05, 0.16, INK.woodLight);
  // Two poles for the lamps that say when to leap.
  for (const x of LANDS) b.wire([[x, y, z1 - 0.2], [x, y + 0.72, z1 - 0.2]], 0.03, INK.brass, 6);
}
/** Where the lamps for the second leap stand, on both sides of where he lands. */
export const LANDS = [0.5, 3.75] as const;

/** Two long boards over the stairs, along their left wall, on three laths. Not quite straight: somebody was in a hurry. */
export function plank(b: Brush): void {
  const { x, half, from, to } = PLANK;
  for (const s of SIDES) {
    b.in({ x: x + s * half * 0.5, z: (from + to) / 2, turn: s * 0.006 }).slab(0, CAR.roof - 0.06, 0, half - 0.03, 0.06, to - from + (s > 0 ? 0 : 0.16), 0.012, s > 0 ? INK.woodLight : INK.wood, INK.woodLight);
    for (const z of [from + 0.35, to - 0.45]) b.lathe(x + s * half * 0.5, CAR.roof, z, [[0.03, 0], [0.02, 0.012], [0, 0.014]], INK.steel, 5);
  }
  for (const z of [from + 0.5, (from + to) / 2, to - 0.6]) b.box(x + 0.12, CAR.roof - 0.13, z, half * 2 + 0.2, 0.07, 0.14, INK.woodDeep);
  // Props down to the panelling, so that it does not hang in the air.
  for (const z of [from + 0.5, (from + to) / 2, to - 0.6]) inner(b, 1, z).bar([0, 2.7, 0.02], [0, CAR.roof - 0.13, 0.85], 0.045, INK.woodDeep, 5);
}
