import { BENCHES, CARS, DECOYS, FIXED, HATCHES, LID, SLIDES, TORN, VAN_DOOR } from "../../../src/levels/places/train-plan";
import { bicycle } from "./train-hung";
import { type Glim, glim, type Shade } from "../mood";
import type { Place } from "../things";
import { Brush, deco, INK, look } from "./train-brush";
import {
  bellows, CAR, carpet, ceiling, endWall, gangway, inner, inside, type Opening, outside, painted, parquet, plankFloor, ridge, roofDeck, SALOON, SIDES, spread, stairs, underframe, windowAt,
} from "./train-cars";
import { engine, tender } from "./train-engine";
import { plank, tornRoof } from "./train-open";
import { bench, hatbox, pendant, rack, sconce, suitcase, trunk, windowTable } from "./train-furniture";
import { createMoving, LAMPS, LIKE_IT } from "./train-moving";
import { MOOD } from "./train-night";

/**
 * How the night train looks: plum lacquer and old gilt outside, warm wood within, on a viaduct over a sea of clouds.
 * Here is all that stands still; `train-moving.ts` has the rest, `train-night.ts` the sky and the clouds.
 */

const WARM = "#ffc491";
const { mail, van, passengers, stairsUp, sleeperBack, sleeperFront, brake, diningRoof, stairsDown, dining, goods, tender: coal } = CARS;
const lit = (salt: number) => (i: number) => ((i * 5 + salt) % 7 < 3 ? INK.window : (i * 5 + salt) % 7 < 4 ? INK.windowDim : INK.pane);

/** What the light of a carriage does not pass: its walls, but for the doorways at its ends. */
function shades(z0: number, z1: number, high: number, gap?: Opening): Shade[] {
  const box = (x: number, a: number, b: number): Shade => ({ x, z: (a + b) / 2, hw: 0.1, hd: (b - a) / 2, low: -1, high });
  const across = (z: number): Shade[] => SIDES.map((s) => ({ x: s * 2.8, z, hw: 1.4, hd: 0.1, low: -1, high }));
  return [box(CAR.in + 0.1, z0, z1), ...(gap ? [box(-CAR.in - 0.1, z0, gap.z - gap.half), box(-CAR.in - 0.1, gap.z + gap.half, z1)] : [box(-CAR.in - 0.1, z0, z1)]), ...across(z0), ...across(z1)];
}

function luggageVan(b: Brush): void {
  const door: Opening = { z: VAN_DOOR.z, half: VAN_DOOR.half, low: -1, high: 2.7 };
  const small = (z: number): Opening => ({ z, half: 0.5, low: 1.5, high: 2.25 });
  const openings = [small(11.7), small(14.2), door, small(20.6), small(23.2)];
  outside(b, { side: -1, z0: van[0], z1: van[1], openings });
  outside(b, { side: 1, z0: van[0], z1: van[1], openings: [] });
  inside(b, { side: -1, z0: van[0], z1: van[1], openings }, { drapes: false, lamps: false, paper: INK.planksDeep });
  inside(b, { side: 1, z0: van[0], z1: van[1], openings: [small(12.5), small(17.5), small(22.5)] }, { drapes: false, lamps: false, paper: INK.planksDeep });
  endWall(b, van[0], 1, true, false, "van");
  endWall(b, van[1], -1, true, true, "van");
  plankFloor(b, ...van, CAR.in);
  bicycle(b.in({ x: 0.1, y: 1.72, z: van[0] + 0.24, scale: 1.12 }));
  // Fields for the luggage in white paint, worn away where people walk.
  const line = (x0: number, z0: number, x1: number, z1: number): void => b.box((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.07, 0.006, Math.abs(z1 - z0) + 0.07, INK.linenShade, "b");
  for (const [side, from, to] of [[1, 10.7, 24.3], [-1, 10.7, 15.5], [-1, 19.5, 24.3]] as const) {
    const n = Math.round((to - from) / 2.3);
    line(side * 2.35, from, side * 2.35, to);
    for (let i = 0; i <= n; i++) line(side * 2.35, from + (i * (to - from)) / n, side * 3.9, from + (i * (to - from)) / n);
  }
  ceiling(b, ...van, spread(...van, 5), INK.wood);
  // The door that was pushed aside, and the light over the way in.
  const leaf = b.in({ x: -CAR.out - 0.16, z: VAN_DOOR.z + 3, turn: -Math.PI / 2 });
  leaf.box(0, -0.25, 0, 2.8, 3, 0.08, INK.bodyDeep);
  for (const x of [-1.32, 0, 1.32]) leaf.box(x, -0.25, 0.05, 0.14, 3, 0.05, INK.bodyLight, "n");
  deco(leaf.in({ x: -0.66, y: 1.25, z: 0.04 }), 1, 2.4, INK.gilt, 1);
  deco(leaf.in({ x: 0.66, y: 1.25, z: 0.04 }), 1, 2.4, INK.gilt, 1);
  b.box(-CAR.out - 0.16, 2.8, VAN_DOOR.z + 1.4, 0.1, 0.09, 6, INK.iron);
  b.box(-CAR.out - 0.24, -0.34, VAN_DOOR.z, 0.42, 0.1, 2.9, INK.brass);
  for (const s of SIDES) sconce(b.in({ x: -CAR.out - 0.02, y: 2.15, z: VAN_DOOR.z + s * 1.66, turn: -Math.PI / 2 }));
  // Racks above his head on both sides, full of what nobody fetched.
  for (const [side, z, long] of [[1, 13.4, 5.6], [1, 21, 6.4], [-1, 13, 4.6], [-1, 22, 4.8]] as const) {
    const f = inner(b, side, z, 2.42);
    f.box(0, -0.06, 0.26, long, 0.05, 0.52, INK.woodLight);
    for (const x of [-long / 2, 0, long / 2]) f.wire([[x, -0.5, 0], [x, -0.06, 0.46]], 0.03, INK.iron, 5);
    f.bar([-long / 2, 0.2, 0.5], [long / 2, 0.2, 0.5], 0.02, INK.brass);
    const n = Math.floor(long / 0.95);
    for (let i = 0; i < n; i++) {
      const at = f.in({ x: -long / 2 + ((i + 0.5) * long) / n, z: 0.26 });
      const kind = (i * 3 + Math.round(z)) % 5;
      if (kind === 3) hatbox(at, 0.21, 0.32, i);
      else if (kind === 1) suitcase(at, 0.72, 0.4, 0.34, i + 1);
      else trunk(at, 0.8, 0.46, 0.44, kind + i);
    }
  }
  for (const z of [14.5, 21.4]) pendant(b.in({ y: CAR.ceiling, z }), 0.2);
  // Trunks on the floor. Some of them are more than they seem (`LIKE_IT`); all carry something on top.
  DECOYS.forEach(([x, z, turn], i) => {
    const f = b.in({ x, z, turn: Math.abs(turn) > 1 ? -Math.sign(x) * Math.PI / 2 + (Math.abs(turn) - 1.57) : Math.PI + turn });
    if (!(LIKE_IT as readonly number[]).includes(i)) trunk(f, 0.94, i % 2 ? 0.64 : 0.92, 0.58, i);
    if (i % 2) suitcase(f.in({ y: 0.64, x: 0.04, turn: 0.1 }), 0.7, 0.28, 0.42, i + 2);
    else if ((LIKE_IT as readonly number[]).includes(i)) hatbox(f.in({ y: 0.63, x: 0.1 }), 0.2, 0.28, i);
  });
  underframe(b, ...van);
  roofDeck(b, ...van, { pattern: false });
  ridge(b, van[0] + 1, van[1] - 1, lit(2));
}

function mailCar(b: Brush): void {
  outside(b, { side: -1, z0: mail[0], z1: mail[1], openings: spread(...mail, 9).map((z) => windowAt(z, 0.55)) }, lit(1));
  outside(b, { side: 1, z0: mail[0], z1: mail[1], openings: [] });
  for (const [z, way] of [[mail[0], -1], [mail[1], 1]] as const) endWall(b, z, way, false, false);
  underframe(b, ...mail);
  roofDeck(b, ...mail, { pattern: false });
  ridge(b, mail[0] + 1.5, mail[1] - 1.5, lit(4));
}

function passengerCar(b: Brush): void {
  const [z0, z1] = passengers;
  const openings = spread(z0 + 0.6, z1 - 0.6, 12).map((z) => windowAt(z));
  for (const side of SIDES) {
    outside(b, { side, z0, z1, openings });
    inside(b, { side, z0, z1, openings }, { glass: false });
    for (let i = 0; i < 11; i++) LAMPS.sconces.push({ side, z: (openings[i]!.z + openings[i + 1]!.z) / 2 });
    for (let i = 0; i < 6; i++) rack(inner(b, side, z0 + 0.6 + ((i + 0.5) * (z1 - z0 - 1.2)) / 6, 2.68), 3.6, [(i * 2 + side + 1) % 5, (i * 3 + 2) % 7 === 0 ? -1 : (i + 3) % 5, (i * 5 + side + 2) % 6 - 1]);
  }
  endWall(b, z0, 1, true);
  endWall(b, z1, -1, true);
  endWall(b, z1, 1, false);
  plankFloor(b, z0, z1, CAR.in);
  carpet(b, z0 + 0.3, z1 - 0.3, 1.15);
  ceiling(b, z0, z1, spread(z0, z1, 12));
  for (const [x, z] of BENCHES.at) bench(b.in({ x, z }), BENCHES.half, BENCHES.seat.hd, BENCHES.seat.high, BENCHES.back.high);
  for (const z of LAMPS.passengers) pendant(b.in({ y: CAR.ceiling, z }), 0.38, null);
  underframe(b, z0, z1);
  roofDeck(b, z0, z1, { pattern: false });
  ridge(b, z0 + 1.5, z1 - 1.5, lit(0));
  bellows(b, van[1] + 0.1, passengers[0] - 0.1, 1.42, 2.56);
}

/** The open end of the carriage, from which stairs lead up to the roofs. */
function openDeck(b: Brush, z0: number, z1: number): void {
  const zc = (z0 + z1) / 2;
  b.box(0, CAR.sill, zc, CAR.out * 2, 0.22, z1 - z0, INK.planksDeep, "b");
  for (const s of SIDES) {
    b.box(s * CAR.out, CAR.sill, zc, 0.12, 0.3, z1 - z0, INK.edge);
    b.bar([s * 4.12, 0.95, z0], [s * 4.12, 0.95, z1], 0.035, INK.brass, 6);
    b.bar([s * 4.12, 0.5, z0], [s * 4.12, 0.5, z1], 0.022, INK.ironLight, 5);
    for (let i = 0; i <= 5; i++) b.lathe(s * 4.12, -0.1, z0 + 0.1 + (i * (z1 - z0 - 0.2)) / 5, [[0.05, 0], [0.03, 0.1], [0.03, 1.02], [0.06, 1.07], [0, 1.14]], INK.ironLight, 7);
    trunk(b.in({ x: s * 2.95, y: -0.1, z: zc + 1.1, turn: s * 0.3 }), 1.3, 0.8, 0.8, s > 0 ? 1 : 3);
    suitcase(b.in({ x: s * 2.85, y: 0.7, z: zc + 1.1, turn: s * 0.1 }), 0.8, 0.26, 0.46, s > 0 ? 2 : 0);
    b.lathe(s * 3.2, -0.1, zc - 1.2, [[0.32, 0], [0.4, 0.3], [0.4, 0.55], [0.32, 0.9], [0, 0.9]], INK.wood, 12);
    for (const y of [0.05, 0.62]) b.lathe(s * 3.2, y, zc - 1.2, [[0.385, 0], [0.41, 0.02], [0.41, 0.08], [0.385, 0.1]], INK.iron, 12);
  }
  underframe(b, z0, z1);
}

function sleepers(b: Brush): Glim[] {
  const lamps: Glim[] = [];
  const holes = HATCHES.map(({ x, z }) => ({ x, z0: z + LID.ahead - LID.high + 0.02, z1: z + LID.ahead - 0.06, half: LID.half - 0.06 }));
  for (const [[z0, z1], back, front, n] of [[sleeperBack, false, true, 9], [sleeperFront, true, true, 9]] as const) {
    for (const side of SIDES) outside(b, { side, z0, z1, openings: spread(z0 + 0.6, z1 - 0.6, n).map((z) => windowAt(z, 0.62)) }, lit(z0 > 70 ? 3 : 6));
    roofDeck(b, z0, z1, { holes: holes.filter((hole) => hole.z0 > z0 && hole.z1 < z1), back, front });
    endWall(b, z0, -1, false, false);
    endWall(b, z1, 1, false, false);
    underframe(b, z0, z1);
  }
  // Where the stairs arrive there is no slope, only an edge.
  b.box(0, CAR.slope - 0.2, sleeperBack[0] + 0.03, CAR.eaves * 2, CAR.roof - CAR.slope + 0.2, 0.08, INK.edge, "nt");
  gangway(b, sleeperBack[1], sleeperFront[0], 1.7, CAR.roof + 0.004);
  // Under each hatch a shaft with light in it, a ladder, and the pattern of a carpet far down.
  for (const { x, z0, z1, half } of holes) {
    const [y0, y1, zc] = [CAR.roof - 1.5, CAR.roof, (z0 + z1) / 2];
    const glow = look("#d98f52", 0, { glow: 0.85 });
    const deep = look("#9c5a3a", 0, { glow: 0.7 });
    b.quad([x - half, y0, z1], [x + half, y0, z1], [x + half, y0, z0], [x - half, y0, z0], INK.lamp);
    b.quad([x - half, y0, z0], [x - half, y1, z0], [x - half, y1, z1], [x - half, y0, z1], glow);
    b.quad([x + half, y0, z1], [x + half, y1, z1], [x + half, y1, z0], [x + half, y0, z0], glow);
    b.quad([x + half, y0, z1], [x - half, y0, z1], [x - half, y1, z1], [x + half, y1, z1], deep);
    b.quad([x - half, y0, z0], [x + half, y0, z0], [x + half, y1, z0], [x - half, y1, z0], deep);
    for (const s of SIDES) b.bar([x + s * 0.22, y0, z1 - 0.1], [x + s * 0.22, y1 - 0.04, z1 - 0.1], 0.025, INK.woodDeep, 5);
    for (let i = 0; i < 5; i++) b.bar([x - 0.22, y0 + 0.2 + i * 0.28, z1 - 0.1], [x + 0.22, y0 + 0.2 + i * 0.28, z1 - 0.1], 0.02, INK.woodDeep, 5);
    for (const s of SIDES) b.box(x + s * (half + 0.05), y1 - 0.02, zc, 0.1, 0.04, z1 - z0 + 0.2, INK.gilt, "b");
    for (const z of [z0 - 0.05, z1 + 0.05]) b.box(x, y1 - 0.02, z, half * 2 + 0.2, 0.04, 0.1, INK.gilt, "b");
    lamps.push(glim(x, CAR.roof + 0.9, zc, WARM, 0.4, 4));
  }
  // Small skylights along the edges, lit from below: they show how wide the roof is.
  for (const [z0, z1] of [sleeperBack, sleeperFront]) for (const z of spread(z0 + 0.5, z1 - 0.5, 4)) for (const s of SIDES) {
    const f = b.in({ x: s * 3.52, y: CAR.roof, z, nod: -Math.PI / 2 });
    f.quad([-0.17, -0.55, 0.012], [0.17, -0.55, 0.012], [0.17, 0.55, 0.012], [-0.17, 0.55, 0.012], (Math.round(z) + s) % 3 ? INK.window : INK.windowDim);
    f.band([[-0.2, -0.58], [0.2, -0.58], [0.2, 0.58], [-0.2, 0.58]], 0.07, INK.gilt, 0.018, true);
    for (const y of [-0.18, 0.18]) f.band([[-0.18, y], [0.18, y]], 0.04, INK.giltDark, 0.018);
    lamps.push(glim(s * 3.7, CAR.roof + 0.7, z, WARM, 0.32, 3.2));
  }
  return lamps;
}

function diningCar(b: Brush): void {
  const [z0, z1] = dining;
  const all = [diningRoof[0], z1] as const;
  const openings = spread(z0 + 0.6, z1 - 0.6, 8).map((z) => windowAt(z));
  for (const side of SIDES) {
    outside(b, { side, z0: all[0], z1: all[1], openings });
    inside(b, { side, z0, z1, openings }, { drapes: "half", paper: INK.cream, dress: SALOON });
    FIXED.at.forEach((z, i) => windowTable(b.in({ x: side * FIXED.x, z, turn: side > 0 ? Math.PI : 0 }), FIXED.hw, FIXED.hd, i + (side > 0 ? 0 : 2)));
    // The stair well: panelled walls, open to the sky.
    inside(b, { side, z0: diningRoof[1], z1: z0, openings: [] }, { drapes: false, lamps: false });
    b.box(side * 4.1, CAR.ceiling, (stairsDown[0] + stairsDown[1]) / 2, 0.34, 0.12, stairsDown[1] - stairsDown[0], INK.edge);
    sconce(inner(b, side, 121.2, 1.9).in({ z: 0.05 }));
    // Bottles in a rack beside the stairs, as they stand in a dining carriage's own passage.
    const shelf = inner(b, side, 121.4, 0);
    shelf.box(0, 0, 0.35, 3.4, 1, 0.7, INK.woodDeep);
    shelf.slab(0, 1, 0.36, 3.5, 0.06, 0.76, 0.02, INK.woodLight, INK.brass);
    for (let i = 0; i < 9; i++) shelf.lathe(-1.4 + i * 0.35, 1.06, 0.3 + (i % 2) * 0.16, [[0.05, 0], [0.055, 0.2], [0.02, 0.28], [0.022, 0.36], [0, 0.37]], look(["#3f6a5e", "#7a3a52", "#4b5a8c"][i % 3]!, 0, { map: 201 }), 7);
  }
  tornRoof(b);
  roofDeck(b, TORN.end, diningRoof[1], { back: false, front: false, pattern: false });
  plank(b);
  b.box(0, CAR.slope - 0.2, diningRoof[1] - 0.03, CAR.eaves * 2, CAR.roof - CAR.slope + 0.2, 0.08, INK.edge, "st");
  roofDeck(b, z0, z1, { pattern: false });
  ridge(b, z0 + 1, z1 - 1, lit(5));
  endWall(b, diningRoof[0], -1, false, false);
  endWall(b, z0, -1, false);
  endWall(b, z0, 1, true, true, "saloon");
  endWall(b, z1, -1, true, true, "saloon");
  endWall(b, z1, 1, false);
  stairs(b, stairsDown[0], stairsDown[1], CAR.roof, 0, 1.5);
  plankFloor(b, diningRoof[1], z0, CAR.in);
  parquet(b, z0, z1, CAR.in);
  ceiling(b, z0, z1, spread(z0, z1, 5), INK.cream, INK.gilt, INK.creamLight);
  painted(b, z0, z1, spread(z0, z1, 5));
  // A gilt rose over each chandelier.
  for (const z of LAMPS.dining) {
    const rose = b.in({ y: CAR.ceiling - 0.012, z, nod: Math.PI / 2 });
    rose.band(Array.from({ length: 20 }, (_, i): [number, number] => [Math.cos((i / 10) * Math.PI) * 0.78, Math.sin((i / 10) * Math.PI) * 0.78]), 0.06, INK.gilt, 0, true);
    rose.band(Array.from({ length: 16 }, (_, i): [number, number] => [Math.cos((i / 8) * Math.PI) * (i % 2 ? 0.34 : 0.62), Math.sin((i / 8) * Math.PI) * (i % 2 ? 0.34 : 0.62)]), 0.045, INK.gilt, 0, true);
  }
  // Brass rails in the floor: here the tables run. Two rows have points at one end, from which a second pair leads further forward.
  for (const { z, hd, slanted } of SLIDES.rows) for (const s of SIDES) {
    b.box(0, 0.004, z + s * hd * 0.42, SLIDES.out * 2 + 1.1, 0.02, 0.07, INK.brass, "b");
    for (const e of SIDES) b.slab(e * (SLIDES.out + 0.62), 0, z + s * hd * 0.42, 0.1, 0.07, 0.16, 0.02, INK.brass);
    if (!slanted) continue;
    const [long, turn] = [SLIDES.out * 2 + 1.1, Math.atan2(SLIDES.slant, SLIDES.out * 2)];
    b.in({ z: z + SLIDES.slant / 2 + s * hd * 0.42, turn }).box(0, 0.007, 0, long, 0.02, 0.07, INK.giltDark, "b");
  }
  underframe(b, all[0], all[1]);
  bellows(b, dining[1] + 0.1, goods[0] - 0.1, 1.42, 2.56);
}

export const place: Place = {
  mood: MOOD,
  build() {
    LAMPS.sconces.length = 0;
    const b = new Brush();
    mailCar(b);
    luggageVan(b);
    passengerCar(b);
    openDeck(b, stairsUp[0] + 0.1, stairsUp[1]);
    stairs(b, stairsUp[0] + 0.1, stairsUp[1], 0, CAR.roof, 1.5);
    const roofs = sleepers(b);
    diningCar(b);
    tender(b, ...coal);
    engine(b, coal[1]);
    const row = (z0: number, z1: number, n: number, x: number, y: number, power: number, radius: number, color = WARM): Glim[] => spread(z0, z1, n).map((z) => glim(x, y, z, color, power, radius));
    const fire = "#ff8046";
    const lamps: Glim[] = [
      // Along the platform; it slides away under them, and by then nobody looks.
      ...row(-10, 56, 11, -8, 3, 0.95, 8.5, "#ffc78a"),
      ...row(...van, 2, 0, 2.8, 0.78, 7.5), glim(0, 2, 11, WARM, 0.35, 4.5), glim(-4.9, 2.3, VAN_DOOR.z, WARM, 0.6, 4),
      ...LAMPS.passengers.map((z) => glim(0, 2.7, z, WARM, 0.52, 5.5)), ...row(...passengers, 6, 3.4, 2, 0.3, 3.4), ...row(...passengers, 6, -3.4, 2, 0.3, 3.4),
      glim(0, 2.6, 56, WARM, 0.5, 5), ...roofs, glim(0, CAR.roof + 1.6, brake[0], WARM, 0.25, 5),
      glim(0, 2.6, 121.4, WARM, 0.7, 5.5), ...LAMPS.dining.map((z) => glim(0, 2.6, z, WARM, 0.58, 6)), ...FIXED.at.flatMap((z) => [glim(3.3, 1.5, z, "#ffd09a", 0.34, 2.9), glim(-3.3, 1.5, z, "#ffd09a", 0.34, 2.9)]), glim(-2.8, 1.8, 142.6, WARM, 0.35, 3),
      glim(0, 2.5, 153.6, WARM, 1.25, 8.5), glim(0, 2.5, 164, WARM, 1.45, 9), glim(3.2, 1.5, 157.8, WARM, 0.5, 4), glim(-2, 1.8, 166.6, WARM, 0.55, 4), glim(-3, 1.6, 159.6, WARM, 0.35, 4),
      ...[...row(...passengers, 6, 6, 0.6, 0.35, 4.5), ...row(...passengers, 6, -6, 0.6, 0.35, 4.5), ...row(...sleeperBack, 4, 6, 0.6, 0.3, 4.5), ...row(...sleeperBack, 4, -6, 0.6, 0.3, 4.5), ...row(...sleeperFront, 4, 6, 0.6, 0.3, 4.5), ...row(...sleeperFront, 4, -6, 0.6, 0.3, 4.5)],
      glim(0, 2.2, 188.5, fire, 1.6, 14), glim(0, 1.8, 180, fire, 0.55, 12), glim(0, 2.4, 171.5, "#c9a0c8", 0.35, 9), glim(0, 4.6, 187.5, fire, 1.7, 15), glim(0, 5.4, 199, fire, 0.8, 12), glim(0, 6, 212, fire, 1.2, 12),
    ];
    return {
      mesh: b.mesh, lamps,
      shades: [
        ...shades(...van, 3.2, { z: VAN_DOOR.z, half: VAN_DOOR.half, low: 0, high: 2.7 }), ...shades(...passengers, 3.2), ...shades(stairsDown[0], dining[0], 3.2), ...shades(...dining, 3.2), ...shades(...goods, 3.2),
        { x: 0, z: (mail[0] + mail[1]) / 2, hw: 4.2, hd: (mail[1] - mail[0]) / 2, high: 3.2 }, { x: 0, z: (sleeperBack[0] + sleeperBack[1]) / 2, hw: 4.2, hd: 11, high: 3.2 }, { x: 0, z: (sleeperFront[0] + sleeperFront[1]) / 2, hw: 4.2, hd: (sleeperFront[1] - sleeperFront[0]) / 2, high: 3.2 },
      ],
      bounds: [-14, 14, -24, 222], storeys: { from: -0.35, each: 3.55, count: 2 },
    };
  },
  create: createMoving,
};
