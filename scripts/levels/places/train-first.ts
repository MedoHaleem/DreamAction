import { CREW, FIRST, TANKS, VALVES } from "../../../src/levels/places/train-line";
import { HATCHES, LID } from "../../../src/levels/places/train-plan";
import { FINE_STROKES, LONG_STROKES, type Look, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Glim, glim, type Shade } from "../mood";
import { type Brush, deco, type Flat, INK, look, shine } from "./train-brush";
import { CAR, carpet, ceiling, endWall, inner, inside, outside, ridge, roofDeck, SIDES, spread, stairs, underframe, windowAt } from "./train-cars";
import { bottle, decoPanel, heap, panel, pendant, sconce, suitcase } from "./train-furniture";

/** What his own train has gained: first class under the roofs that he ran over, the tank wagons, and the car in which the Stoker lives. */

const WARM = "#ffc491";
const [PLUM, PLUM_DEEP, ROSE] = [look("#5c3557", 2), look("#472846", 6), look("#8a4a62", 0, { map: FINE_STROKES })];
const DRESS = { base: INK.wood, field: PLUM_DEEP, rim: INK.gilt, foot: INK.woodDeep };

/** A sofa of rose velvet with a gilt back, 1.1 deep and 2 m long; it looks along +x of its frame. */
function sofa(b: Brush): void {
  b.slab(0, 0.1, 0, 1.04, 0.3, 1.96, 0.05, ROSE, INK.gilt);
  b.slab(0.08, 0.38, 0, 0.8, 0.14, 1.6, 0.06, ROSE);
  b.slab(-0.42, 0.38, 0, 0.2, 0.57, 1.9, 0.07, ROSE, INK.gilt);
  for (const s of SIDES) {
    b.slab(0.04, 0.38, s * 0.87, 0.9, 0.28, 0.2, 0.07, ROSE, INK.gilt);
    for (const x of [-0.42, 0.42]) b.lathe(x, 0, s * 0.86, [[0.03, 0], [0.05, 0.05], [0.035, 0.1]], INK.brass, 6);
    b.in({ x: 0.02, y: 0.5, z: s * 0.55, roll: 0.5 }).slab(0, 0, 0, 0.12, 0.36, 0.36, 0.05, INK.velvetLight, INK.gilt);
  }
  for (let i = 0; i < 5; i++) b.lathe(-0.31, 0.72, -0.64 + i * 0.32, [[0, -0.02], [0.024, 0], [0, 0.02]], INK.brass, 5);
}
const hatchHole = HATCHES.map(({ x, z }) => ({ x, z0: z + LID.ahead - LID.high + 0.02, z1: z + LID.ahead - 0.06, half: LID.half - 0.06 }));

/** Small rooms along a passage, then an open one, under the same windows that shine on the way over the roofs. */
export function firstClass(b: Brush, z0Back: readonly [number, number], z0Front: readonly [number, number]): void {
  const { rooms, salon, partitions, from, sofas, ramp } = FIRST;
  for (const [car, [z0, z1]] of [[z0Back, rooms], [z0Front, salon]] as const) {
    const openings = spread(car[0] + 0.6, car[1] - 0.6, 9).map((z) => windowAt(z, 0.62)).filter(({ z }) => z < z1 - 0.7 && z > z0 + 0.7);
    for (const side of SIDES) inside(b, { side, z0, z1, openings }, { drapes: true, paper: PLUM, dress: DRESS });
    endWall(b, z0, 1, true);
    if (z1 === rooms[1]) endWall(b, z1, -1, true);
    b.quad([-CAR.in, 0, z1], [CAR.in, 0, z1], [CAR.in, 0, z0], [-CAR.in, 0, z0], INK.parquet);
    for (const s of SIDES) for (let i = 0; i < 12; i++) b.box(s * 2.85, 0.002, z0 + ((i + 0.5) * (z1 - z0)) / 12, 1.9, 0.008, 0.05, INK.parquetDeep, "b");
  }
  carpet(b, rooms[0] + 0.2, rooms[1] - 0.2, 1.35, look("#6a2f4c", 0, { map: LONG_STROKES }), INK.gilt);
  carpet(b, salon[0] + 0.2, ramp.z[0] - 0.3, 2, look("#6a2f4c", 0, { map: LONG_STROKES }), INK.gilt);
  ceiling(b, ...rooms, spread(...rooms, 7), INK.cream, INK.ceilingRib, INK.paperLight);
  salonCeiling(b);
  // The end wall, with nothing in it but a mirror that shows somebody else's sky.
  const end = b.in({ z: salon[1], turn: Math.PI });
  end.plate(-4, 4, 0, 0.9, [], INK.wood);
  end.plate(-4, 4, 0.9, CAR.ceiling, [], PLUM);
  for (const s of SIDES) {
    decoPanel(end.in({ x: s * 2.7, y: 1.9 }), 2, 1.5, 1, PLUM_DEEP, INK.woodLight);
    panel(end.in({ x: s * 2.7, y: 0.45 }), 2, 0.6, PLUM_DEEP, INK.gilt, 0.05);
  }
  // Partitions of wood and etched glass; between them a room for two, its beds folded away, its number over the way in.
  partitions.forEach((z, i) => {
    for (const s of SIDES) {
      const [x, w] = [s * ((CAR.in + from) / 2), CAR.in - from];
      b.box(x, 0, z, w, 1, 0.14, INK.wood, "b");
      b.box(x, 2.35, z, w, CAR.ceiling - 2.35, 0.14, INK.wood);
      for (const u of [-w / 2 + 0.06, w / 2 - 0.06, 0]) b.box(x + u, 1, z, 0.1, 1.35, 0.14, INK.woodLight, "tb");
      b.box(x, 1, z, w - 0.1, 1.35, 0.03, INK.frost);
      for (const way of SIDES) {
        const f = b.in({ x, z: z + way * 0.02, turn: way > 0 ? 0 : Math.PI });
        for (const u of SIDES) deco(f.in({ x: u * w * 0.24, y: 1.68 }), w * 0.38, 1.1, INK.frostLine, 1, 0.022);
        panel(f.in({ y: 0.5, z: 0.055 }), w - 0.3, 0.7, PLUM_DEEP, INK.gilt, 0.05);
        f.box(0, 0.98, 0.06, w, 0.05, 0.05, INK.gilt, "n");
        deco(f.in({ y: 2.82, z: 0.055 }), w - 0.3, 0.5, INK.gilt, 0, 0.035);
      }
      b.lathe(s * from, 0, z, [[0.1, 0], [0.07, 0.12], [0.07, 2.9], [0.12, 3], [0.12, CAR.ceiling]], INK.brass, 9);
      const next = partitions[i + 1];
      if (next === undefined) continue;
      const m = (z + next) / 2;
      const f = inner(b, s, m);
      // What folds out of the wall is folded in: a bed above, a seat below, a wash-basin with a mirror.
      f.slab(-0.5, 2.36, 0.12, 1.9, 0.5, 0.2, 0.04, ROSE, INK.gilt);
      f.slab(-0.5, 0.5, 0.1, 1.9, 0.5, 0.16, 0.04, ROSE, INK.gilt);
      f.in({ x: 1.25, y: 0.9, z: 0.08 }).lathe(0, 0, 0.06, [[0.05, -0.2], [0.17, 0], [0.19, 0.02], [0.13, -0.02], [0, -0.05]], INK.linen, 12);
      f.box(0, CAR.ceiling - 0.45, 0.02, 0.4, 0.2, 0.03, INK.brass, "n");
      if (i % 2) suitcase(b.in({ x: s * 3.72, y: 0, z: m - 1.1, turn: Math.PI / 2 }), 0.6, 0.4, 0.22, i + (s > 0 ? 1 : 3));
    }
  });
  for (const z of [61.7, 64.4, 68, 71.6, 77, 80.6, 87, 93]) pendant(b.in({ y: CAR.ceiling, z }), 0.36);
  for (const [x, z] of sofas) sofa(b.in({ x, z, turn: x > 0 ? Math.PI : 0 }));
  // A piano that nobody plays would stand in his way; a gramophone on the wall does not.
  const g = inner(b, -1, 93.4, 1.15);
  g.slab(0, 0, 0.2, 0.7, 0.07, 0.4, 0.02, INK.woodLight, INK.brass);
  g.slab(0, 0.07, 0.2, 0.42, 0.18, 0.34, 0.02, INK.wood, INK.brass);
  g.in({ y: 0.45, z: 0.22, nod: 0.9 }).lathe(0, 0, 0, [[0.03, -0.18], [0.04, 0], [0.09, 0.14], [0.27, 0.34], [0.3, 0.35]], INK.brass, 14);
}
/** Over the open room: hatches with their lids above them, and the way that a ramp will take, framed. */
function salonCeiling(b: Brush): void {
  const { salon: [z0, z1], ramp } = FIRST;
  const h = CAR.ceiling;
  const holes = [...hatchHole.map(({ x, z0: a, z1: c, half }) => ({ x0: x - half, x1: x + half, y0: a, y1: Math.min(c, z1) })), { x0: -ramp.half, x1: ramp.half, y0: ramp.z[0], y1: z1 }];
  // Seen from below: the frame's y runs along the train.
  b.in({ y: h, nod: Math.PI / 2 }).plate(-CAR.in + 0.35, CAR.in - 0.35, z0, z1, holes, INK.cream);
  for (const s of SIDES) {
    const [p, q, r, t]: Vec3[] = [[s * 4, h - 0.32, z0], [s * 3.65, h, z0], [s * 3.65, h, z1], [s * 4, h - 0.32, z1]];
    if (s > 0) b.quad(p!, t!, r!, q!, INK.paperLight);
    else b.quad(q!, r!, t!, p!, INK.paperLight);
    b.box(s * 3.62, h - 0.05, (z0 + z1) / 2, 0.07, 0.05, z1 - z0, INK.gilt, "tns");
    b.box(s * (ramp.half + 0.06), h - 0.09, (ramp.z[0] + z1) / 2, 0.12, 0.09, z1 - ramp.z[0], INK.gilt, "t");
  }
  b.box(0, h - 0.09, ramp.z[0] - 0.06, ramp.half * 2 + 0.24, 0.09, 0.12, INK.gilt, "t");
  for (const { x, z0: a, z1: c, half } of hatchHole) {
    const end = Math.min(c, z1 - 0.02);
    for (const s of SIDES) b.box(x + s * (half + 0.04), h - 0.05, (a + end) / 2, 0.09, 0.35, end - a + 0.16, INK.gilt);
    for (const z of [a - 0.04, end + 0.04]) b.box(x, h - 0.05, z, half * 2, 0.35, 0.09, INK.gilt);
  }
}
export { sofa, hatchHole };

// ---------- The tank wagons ----------

const [TANK, TANK_LIGHT, TANK_DEEP] = [look("#45446a", 8, { map: LONG_STROKES }), look("#65638c", 8, { map: FINE_STROKES }), look("#2f2e4e", 8, { map: LONG_STROKES })];
/** Each a barrel with its back planed off, so that one can walk on it. */
export function tanks(b: Brush): void {
  const { top: [z0, z1], half, domes, r } = TANKS;
  const each = (z1 - z0) / 3;
  const outline: Flat[] = [[-half, CAR.roof], ...Array.from({ length: 13 }, (_, i): Flat => {
    const a = Math.PI + (i / 12) * Math.PI;
    return [Math.cos(a) * 4.15, 1.75 + Math.sin(a) * 1.95 + (i === 0 || i === 12 ? 0.6 : 0)];
  }), [half, CAR.roof]];
  for (let n = 0; n < 3; n++) {
    const [a, c] = [z0 + n * each + 0.12, z0 + (n + 1) * each - 0.12];
    const zc = (a + c) / 2;
    b.prism(outline, a, c, TANK, true, true);
    b.quad([-half, CAR.roof - 0.012, c], [half, CAR.roof - 0.012, c], [half, CAR.roof - 0.012, a], [-half, CAR.roof - 0.012, a], TANK_DEEP);
    // Straps with rivets, and the grating that holds a boot, down the middle and along both edges.
    for (let i = 0; i <= 4; i++) {
      const z = a + 0.25 + (i * (c - a - 0.5)) / 4;
      b.prism(outline.map(([x, y]): Flat => [x * 1.012, y > 3 ? y : y - 0.04]), z - 0.09, z + 0.09, TANK_LIGHT, false, true);
      b.box(0, CAR.roof - 0.01, z, half * 2, 0.02, 0.18, TANK_LIGHT, "b");
      for (let k = 0; k <= 12; k++) b.lathe(-half + 0.15 + (k * (half * 2 - 0.3)) / 12, CAR.roof + 0.008, z, [[0.035, 0], [0, 0.014]], INK.steel, 5);
    }
    for (let i = 0; i < Math.round((c - a) / 0.3); i++) {
      const z = a + 0.2 + i * 0.3;
      b.box(0, CAR.roof - 0.012, z, 2.3, 0.02, 0.09, INK.iron, "b");
      for (const s of SIDES) if (i % 2) b.box(s * 2.7, CAR.roof - 0.012, z, 0.9, 0.018, 0.05, INK.iron, "b");
    }
    for (const s of SIDES) {
      b.box(s * 1.2, CAR.roof - 0.012, zc, 0.07, 0.03, c - a, INK.brass, "b");
      b.box(s * (half - 0.05), CAR.roof - 0.01, zc, 0.12, 0.05, c - a, INK.brass, "b");
      const f = b.in({ x: s * 4.2, y: 1.75, z: zc, turn: (s * Math.PI) / 2 });
      deco(f, c - a - 1.4, 0.8, INK.giltDark, n % 2 ? 0 : 2, 0.06);
      // A ladder nobody needs, and pipes that carry steam from wagon to wagon.
      b.wire([[s * 3.85, 3.2, a - 0.2], [s * 4.1, 3, a + 0.4], [s * 4.1, 3, c - 0.4], [s * 3.85, 3.2, c + 0.2]], 0.07, INK.brass, 6);
    }
    underframe(b, a, c);
  }
  // The end that bars the way: a dished plate as high as the car, a wheel, a warning.
  const f = b.in({ z: z0 + 0.1, turn: Math.PI });
  f.in({ y: 1.8, nod: Math.PI / 2 }).lathe(0, 0, 0, [[2.05, -0.1], [2, 0.06], [1.4, 0.22], [0.7, 0.3], [0, 0.32]], TANK_LIGHT, 28);
  for (let i = 0; i < 24; i++) f.in({ x: Math.cos(i * 0.2618) * 1.9, y: 1.8 + Math.sin(i * 0.2618) * 1.7, z: 0.08, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.05, 0], [0, 0.04]], INK.steel, 6);
  f.in({ y: 1.8, z: 0.34, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.5, 0], [0.54, 0.04], [0.5, 0.08], [0.46, 0.04], [0.5, 0]], look("#a83a34"), 18);
  for (let i = 0; i < 3; i++) f.in({ y: 1.8, z: 0.36, roll: (i * Math.PI) / 3 }).box(0, -0.04, 0, 0.98, 0.07, 0.05, look("#a83a34"));
  for (const [x, z] of domes) {
    b.lathe(x, CAR.roof, z, [[r + 0.1, 0], [r + 0.08, 0.08], [r, 0.12], [r, 0.9], [r * 0.86, 1.2], [r * 0.4, 1.42], [0, 1.5]], TANK_LIGHT, 18);
    for (const y of [0.12, 0.86]) b.lathe(x, CAR.roof + y, z, [[r, 0], [r + 0.04, 0.02], [r + 0.04, 0.07], [r, 0.09]], INK.brass, 18);
    for (let i = 0; i < 12; i++) b.lathe(x + Math.cos(i * 0.5236) * (r + 0.06), CAR.roof + 0.08, z + Math.sin(i * 0.5236) * (r + 0.06), [[0.03, 0], [0, 0.025]], INK.steel, 5);
  }
  // Under each valve its pipe; the wheel itself comes and goes (`train-beside.ts`).
  for (const [x, z] of VALVES.at) {
    const s = Math.sign(x);
    b.wire([[s * 3.95, 2.9, z], [s * 3.75, 3.5, z], [x, 3.7, z], [x, VALVES.y - 0.12, z]], 0.09, INK.brass, 8);
    b.lathe(x, CAR.roof, z, [[0.2, 0], [0.2, 0.06], [0.13, 0.1]], INK.iron, 10);
    for (let i = 0; i < 6; i++) b.in({ x: -s * i * 1.1 + s * 2.6, y: CAR.roof + 0.004, z, turn: s * 0.7 }).box(0, 0, 0, 0.34, 0.008, 0.07, look("#a3834e"), "b");
  }
  stairs(b, ...TANKS.stairs, CAR.roof, 0, 1.5);
  const [s0, s1] = TANKS.stairs;
  b.box(0, CAR.sill, (s0 + s1) / 2, 8.4, 0.3, s1 - s0, INK.planksDeep, "b");
  underframe(b, s0, s1);
  for (const s of SIDES) {
    b.bar([s * 4.1, 0.95, s0], [s * 4.1, 0.95, s1], 0.035, INK.ironLight, 6);
    for (let i = 0; i <= 4; i++) b.bar([s * 4.1, 0, s0 + 0.2 + i * 1.27], [s * 4.1, 0.95, s0 + 0.2 + i * 1.27], 0.03, INK.ironLight, 5);
    heap(b.in({ x: s * 2.95, z: 234.6 }), 0.8, 1, s + 2, 70);
  }
}

// ---------- The car in which the Stoker lives ----------

const SOOT = [look("#4d3a42", 6), look("#3a2c37", 6), look("#5c464a", 6)] as const;
export function crewCar(b: Brush, lit: (i: number) => Look): void {
  const [z0, z1] = TANKS.crew;
  const openings = [240.6, 246.4, 252.4].map((z) => windowAt(z, 0.6));
  for (const side of SIDES) {
    outside(b, { side, z0, z1, openings }, lit);
    inside(b, { side, z0, z1, openings }, { drapes: false, lamps: false, paper: SOOT[1], dress: { base: SOOT[0], field: SOOT[1], rim: SOOT[2], foot: SOOT[1] } });
  }
  endWall(b, z0, 1, true, true, "goods");
  endWall(b, z0, -1, false);
  endWall(b, z1, -1, true, true, "goods");
  endWall(b, z1, 1, false);
  for (let i = 0; i < 16; i++) b.quad([-4 + i * 0.5, 0, z1], [-3.52 + i * 0.5, 0, z1], [-3.52 + i * 0.5, 0, z0], [-4 + i * 0.5, 0, z0], SOOT[(i * 2) % 3]!);
  ceiling(b, z0, z1, spread(z0, z1, 6), SOOT[1], SOOT[0], SOOT[0]);
  roofDeck(b, z0, z1, { pattern: false });
  ridge(b, z0 + 1.5, z1 - 1.5, lit);
  underframe(b, z0, z1);
  // His bed: an iron frame, coal instead of straw, hollow where he lies, and still warm.
  const { bed, stove, table } = CREW;
  const f = b.in({ x: bed.x, z: bed.z });
  for (const s of SIDES) {
    f.box(s * 0.97, 0.12, 0, 0.07, 0.3, 3.9, INK.iron);
    for (const e of SIDES) f.lathe(s * 0.95, 0, e * 1.93, [[0.05, 0], [0.04, 0.1], [0.04, e < 0 ? 1.15 : 0.7], [0.08, e < 0 ? 1.2 : 0.75], [0, e < 0 ? 1.3 : 0.85]], INK.ironLight, 8);
  }
  for (let i = 0; i < 6; i++) f.bar([-0.75 + i * 0.3, 0.3, -1.93], [-0.75 + i * 0.3, 1.1, -1.93], 0.02, INK.ironLight, 5);
  f.bar([-0.95, 1.1, -1.93], [0.95, 1.1, -1.93], 0.035, INK.ironLight, 6);
  f.box(0, 0.2, 0, 1.86, 0.18, 3.8, INK.coal);
  for (let i = 0; i < 150; i++) {
    const [u, v] = [((i * 0.618) % 1) * 1.8 - 0.9, ((i * 0.382 + 0.1) % 1) * 3.7 - 1.85];
    const lies = Math.exp(-((u / 0.45) ** 2)) * (Math.abs(v) < 1.5 ? 1 : 0);
    f.in({ x: u, y: 0.36 + 0.2 * (1 - lies) * (0.6 + 0.4 * Math.sin(i)), z: v, turn: i, roll: i * 0.7 }).slab(0, -0.08, 0, 0.24, 0.17, 0.2, 0.05, lies > 0.6 && i % 3 === 0 ? shine("#c8401f", 1) : i % 4 ? INK.coal : INK.coalLight);
  }
  f.slab(0, 0.44, -1.55, 1.2, 0.2, 0.5, 0.06, INK.linenShade);
  // A stove, a pan as large as a wheel, a table with one plate; and along the walls the coats of all who worked here before.
  b.lathe(stove.x, 0, stove.z, [[0.42, 0], [0.5, 0.12], [0.5, 1.05], [0.42, 1.2], [0.14, 1.3], [0.14, CAR.ceiling]], INK.ironDeep, 14);
  for (const y of [0.16, 0.98]) b.lathe(stove.x, y, stove.z, [[0.5, 0], [0.54, 0.02], [0.54, 0.07], [0.5, 0.09]], INK.iron, 14);
  b.box(stove.x - 0.5, 0.4, stove.z, 0.06, 0.34, 0.4, INK.fire);
  for (let i = 0; i < 4; i++) b.box(stove.x - 0.54, 0.38, stove.z - 0.15 + i * 0.1, 0.03, 0.38, 0.03, INK.ironDeep);
  const t = b.in({ x: table.x, z: table.z });
  t.slab(0, 0.7, 0, 1.1, 0.09, 1.6, 0.02, INK.woodLight, INK.wood);
  for (const s of SIDES) for (const e of SIDES) t.box(s * 0.45, 0, e * 0.7, 0.11, 0.7, 0.11, INK.wood);
  t.lathe(-0.1, 0.79, 0.1, [[0.1, 0], [0.24, 0.03], [0.25, 0.05], [0.1, 0.02], [0, 0.02]], INK.steel, 14);
  for (let i = 0; i < 4; i++) t.in({ x: -0.1 + 0.07 * Math.cos(i * 2), y: 0.82, z: 0.1 + 0.07 * Math.sin(i * 2), turn: i }).slab(0, 0, 0, 0.09, 0.07, 0.08, 0.02, INK.coalLight);
  bottle(t.in({ x: 0.25, y: 0.79, z: -0.45 }), 1, 1);
  for (const s of SIDES) for (let i = 0; i < 5; i++) {
    const z = s > 0 ? 250.9 + i * 0.5 : 248.2 + i * 0.86;
    if (z > z1 - 0.7) continue;
    coat(inner(b, s, z, 1.95), i + (s > 0 ? 5 : 0));
  }
  // Shovels in a row, each with a notch for every night.
  for (let i = 0; i < 3; i++) {
    const g = inner(b, 1, 239.2 + i * 0.45, 0).in({ z: 0.1, roll: 0.05 * (i - 1) });
    g.bar([0, 0.5, 0], [0, 1.9, 0], 0.024, INK.woodLight, 5);
    g.slab(0, 0.05, 0, 0.3, 0.46, 0.05, 0.02, INK.steel, INK.ironLight);
  }
  for (let i = 0; i < 44; i++) inner(b, -1, 238.6 + (i % 22) * 0.09, 1.7 - Math.floor(i / 22) * 0.22).in({ z: 0.012, roll: i % 5 === 4 ? 1 : 0 }).box(0, 0, 0, 0.015, 0.16, 0.01, INK.linenShade, "n");
  sconce(inner(b, 1, 245, 2.1).in({ z: 0.02 }));
}
/** A long coat on a nail; nobody is in it. */
function coat(f: Brush, seed: number): void {
  const one = [look("#33416a", 0, { map: LONG_STROKES }), look("#453a52", 0, { map: LONG_STROKES }), look("#3b4b56", 0, { map: LONG_STROKES })][seed % 3]!;
  f.lathe(0, 0.08, 0.05, [[0.03, 0], [0, 0.05]], INK.brass, 6);
  const fold: Flat[] = [[-0.16, 0], [0.16, 0], [0.24, -0.14], [0.27, -1.2], [-0.27, -1.2], [-0.24, -0.14]];
  f.in({ z: 0.04 }).prism([...fold].reverse(), 0, 0.13, one);
  for (const s of SIDES) f.in({ x: s * 0.25, y: -0.1, z: 0.1, roll: s * 0.09 }).slab(0, -0.75, 0, 0.13, 0.74, 0.14, 0.04, one);
  for (let i = 0; i < 4; i++) f.in({ x: 0.03, y: -0.25 - i * 0.2, z: 0.175, nod: Math.PI / 2 }).lathe(0, 0, 0, [[0.022, 0], [0, 0.012]], INK.brass, 6);
  if (seed % 2) f.in({ y: 0.12, z: 0.12 }).lathe(0, 0, 0, [[0.15, 0], [0.13, 0.09], [0, 0.11]], one, 10);
}

export function firstLamps(): Glim[] {
  return [
    ...[61.7, 64.4, 68, 71.6, 77, 80.6, 87, 93].map((z) => glim(0, 2.7, z, WARM, 0.6, 5.2)), ...[64.4, 68, 71.6].flatMap((z) => SIDES.map((s) => glim(s * 3, 2, z, "#ffd0a0", 0.45, 2.8))), glim(0, 2.6, 99, "#a9b6ee", 0.75, 5),
    ...[240.4, 244.6, 249.5].map((z) => glim(0, 2.6, z, "#ffa364", 0.55, 5)), glim(CREW.stove.x - 1, 1.2, CREW.stove.z, "#ff7c3a", 0.9, 4), glim(CREW.bed.x + 0.6, 1.2, CREW.bed.z, "#ff6a2c", 0.6, 3), glim(0, 1.6, 254.7, "#ff7c3a", 0.8, 3.4),
    ...[198, 206, 214, 222, 230].map((z) => glim(0, CAR.roof + 2.2, z, "#a7a3dc", 0.4, 7)), glim(0, 2.4, 235, "#ffb070", 0.6, 5),
  ];
}
export function firstShades(shades: (z0: number, z1: number, high: number) => Shade[]): Shade[] {
  return [
    ...shades(...FIRST.rooms, 3.2), ...shades(...FIRST.salon, 3.2), ...FIRST.partitions.flatMap((z) => SIDES.map((s): Shade => ({ x: s * 2.85, z, hw: 1.1, hd: 0.06, low: -1, high: 1 }))), ...shades(...TANKS.crew, 3.2),
    { x: 0, z: (TANKS.top[0] + TANKS.top[1]) / 2, hw: 4, hd: (TANKS.top[1] - TANKS.top[0]) / 2, high: 3.2 },
  ];
}
