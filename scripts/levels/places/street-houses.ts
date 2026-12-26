import { ALLEY, BENCHES, BOARD, CANVAS, type Frame, FOUNTAIN, HOOPS, PAVING, POLES, put, ROUND, SHEETS, STREET, STROKES, TERRACE, TERRACE_LONG, TUBS, YARD } from "../../../src/levels/places/street-plan";
import { laundry } from "../../../src/ui/campaign/town/buildings";
import { MOSQUE, type Shop } from "../../../src/ui/campaign/town/layout";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { buildTown } from "../../../src/ui/campaign/town/town";
import { glim } from "../mood";
import { block, cable, createSet, GREEN, ground, house, houseAt, type HouseSpec, inPlace, IRON, mover, movedTo, nightly, LEANS, round, type Set_, sceneOf, settle, streetLamp, take, within } from "./street-kit";
import { bench, coffeeHouse, crates, tree } from "./street-objects";
import { blackboard, school } from "./street-school";

/** Everything of the erased street that stands still: ground, houses, lamps, cables, and the pencil drawing under all of it. */

const shut = (at: number, width = 2.8): Shop => ({ at, width, kind: "shutter" });
const door = (at: number): Shop => ({ at, width: 1.3, kind: "door" });
const open = (at: number, width: number, sign: string, awning: readonly [string, string]): Shop => ({ at, width, kind: "open", sign, awning });
const [RED, GREY] = [["#7d3a36", "#b9ad94"], ["#2f5f60", "#a9b7a8"]] as const;

type Row = Omit<HouseSpec, "from" | "to"> & { long: number };
/** Houses side by side along a stretch. */
function terrace(set: Set_, frame: Frame, hand: 1 | -1, edge: number, from: number, rows: readonly Row[]): void {
  let at = from;
  for (const { long, ...spec } of rows) {
    house(set, frame, hand, edge, { ...spec, from: at, to: at + long });
    at += long;
  }
}

/** Ground that is laid, stone by stone, over its own dark joints: `size` across and along the stretch, every other row shifted when it is `bond`. */
function laid(set: Set_, frame: Frame, [s0, s1]: readonly [number, number], [f0, f1]: readonly [number, number], y: number, size: readonly [number, number], color: string, seed: number, { bond = true, gap = 0.02, vary = 0.3 } = {}): void {
  const next = random(seed);
  const base = hex(color);
  const kinds = [base, blend(base, hex("#8d8670"), 0.35), blend(base, hex("#55706e"), 0.4)] as const;
  ground(set, frame, [s0, s1], [f0, f1], y, { color: scale(base, 0.42), skin: Skin.stone, map: FINE_STROKES });
  const at = (side: number, forth: number): Vec3 => {
    const { x, z } = put(frame, side, forth);
    return [x, y + 0.003, z];
  };
  const [rows, columns] = [Math.max(1, Math.round((f1 - f0) / size[1])), Math.max(1, Math.round((s1 - s0) / size[0]))];
  const [d, w] = [(f1 - f0) / rows, (s1 - s0) / columns];
  for (let k = 0; k < rows; k++) {
    const shift = bond && k % 2 ? 0.5 : 0;
    for (let i = 0; i < columns + (shift ? 1 : 0); i++) {
      const [a, b] = [Math.max(s0, s0 + (i - shift) * w) + gap, Math.min(s1, s0 + (i + 1 - shift) * w) - gap];
      const [p, q] = [f0 + k * d + gap, f0 + (k + 1) * d - gap];
      if (b - a < 0.05) continue;
      // Corners are worn round, and no two alike.
      const jog = (): number => (next() - 0.5) * gap;
      set.mesh.quad(at(a + jog(), q + jog()), at(b + jog(), q + jog()), at(b + jog(), p + jog()), at(a + jog(), p + jog()), { color: scale(kinds[Math.floor(next() * 3)]!, 1 - vary / 2 + next() * vary), skin: Skin.stone, map: FINE_STROKES, id: 1 + ((i * 37 + k * 89 + seed) % 253) }, [0, 1, 0]);
    }
  }
}
function groundOf(set: Set_): void {
  // One road under everything, so that no gap opens where stretches meet at an angle.
  ground(set, CANVAS, [-60, 130], [-45, 240], 0, { color: hex("#6a756a"), skin: Skin.road });
  // The first strokes go from the colour of old paper to that of the street.
  STROKES.forEach(({ forth }, i) => ground(set, CANVAS, [-5, 5], [i ? forth - 1.1 : -4, forth + 1.1], 0.004, { color: blend(hex("#d9bd8a"), hex("#6e7b6f"), i / 6), map: LONG_STROKES }));
  ground(set, CANVAS, [-5, 5], [STROKES.at(-1)!.forth + 1.1, 19.5], 0.004, { color: hex("#6b786c"), skin: Skin.road });

  laid(set, CANVAS, [-3.55, 3.55], [19.6, 34.2], 0.002, [0.5, 0.36], "#707d72", 501);
  laid(set, STREET, [-4.08, 4.08], [0.8, 52.6], 0.002, [0.5, 0.36], "#6c796e", 502);

  const pave: Look = { color: hex("#78857b"), skin: Skin.paving };
  const kerb: Look = { color: hex("#84979a"), skin: Skin.stone, map: FINE_STROKES };
  const walk = (frame: Frame, hand: 1 | -1, inner: number, outer: number, from: number, to: number): void => {
    const [a, b] = hand > 0 ? [inner, outer] : [-outer, -inner];
    ground(set, frame, [a, b], [from, to], 0.022, pave);
    for (let at = from; at < to - 0.05; at += 1.15) ground(set, frame, hand > 0 ? [inner - 0.16, inner] : [-inner, -inner + 0.16], [at + 0.02, Math.min(to, at + 1.13)], 0.026, { ...kerb, color: scale(kerb.color, 0.82 + ((at * 7.3) % 1) * 0.3) });
  };
  walk(CANVAS, 1, 3.75, 5.2, 18, 34.4);
  walk(CANVAS, -1, 3.75, 5.2, 18, 38);
  walk(STREET, 1, 4.25, 5.7, 2.4, 53);
  walk(STREET, -1, 4.25, 5.7, 0.6, 53);
  // Worn marks of the road: a middle line nobody has renewed, patches, manholes, a puddle or two.
  const next = random(91);
  for (let at = 3; at < 50; at += 3.1) if (next() > 0.25) ground(set, STREET, [-0.07, 0.07], [at, at + 1.1 + next() * 0.7], 0.008, { color: hex("#b4bdab"), map: LONG_STROKES });
  for (const [side, forth, w, d] of [[-1.9, 6.5, 1.5, 2.1], [1.5, 22.4, 2.1, 1.2], [-2.6, 34.4, 1.2, 1.8], [2.4, 47.6, 1.8, 2.3]] as const) ground(set, STREET, [side - w / 2, side + w / 2], [forth - d / 2, forth + d / 2], 0.006, { color: hex("#3a4f50"), skin: Skin.road });
  for (const [frame, side, forth] of [[CANVAS, 0.9, 25], [STREET, -1.1, 21.6], [STREET, 1.2, 41.4], [STREET, -5, 58], [ALLEY, 0.3, 11.5]] as const) {
    const at = put(frame, side, forth);
    round(set, at.x, at.z, [0, 0.36], 0.03, { color: hex("#22323a"), map: FINE_STROKES }, 0, Math.PI * 2, 18);
    round(set, at.x, at.z, [0.36, 0.42], 0.032, { color: hex("#61767a"), map: FINE_STROKES }, 0, Math.PI * 2, 18);
  }

  // The square is paved, in rings about its fountain.
  laid(set, STREET, [-12.2, 12.2], [52.6, 88], 0.012, [0.96, 0.72], "#74827a", 503, { gap: 0.022, vary: 0.24 });
  for (const { side, forth } of PAVING) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) {
    const [a, b] = [side - 1.7 + i * 1.14, forth - 0.99 + k];
    ground(set, STREET, [a + 0.02, a + 1.1], [b + 0.02, b + 0.96], 0.02, { color: scale(hex("#8ba49c"), 0.8 + (((i * 5 + k * 3 + forth) * 0.37) % 1) * 0.35), skin: Skin.stone });
  }
  const { x, z } = FOUNTAIN;
  round(set, x, z, [2.3, 3.2], 0.02, { color: hex("#6f8786"), skin: Skin.paving });
  round(set, x, z, [5.6, 6], 0.02, { color: hex("#7d9490"), skin: Skin.stone, map: FINE_STROKES });
  for (let i = 0; i < 8; i++) {
    const a = STREET.turn + ((i + 0.5) / 8) * Math.PI * 2;
    round(set, x, z, [3.2, 5.6], 0.018, { color: hex("#647c7c"), skin: Skin.stone, map: FINE_STROKES }, a - 0.05, a + 0.05, 40);
  }

  laid(set, ALLEY, [-5, 5], [0.5, 27], 0.0145, [0.62, 0.62], "#6a746c", 504);
  ground(set, ALLEY, [-0.17, 0.17], [1, 25], 0.02, { color: hex("#2b3c42"), skin: Skin.stone, map: FINE_STROKES });
  laid(set, YARD, [-11.4, 11.4], [0.6, 32.6], 0.0195, [1.9, 1.9], "#7d7968", 505, { bond: false, gap: 0.018, vary: 0.14 });
  // A ball court that has nearly worn off.
  const old: Look = { color: hex("#7c8f8b"), map: LONG_STROKES };
  for (const side of [-8.6, 8.5]) ground(set, YARD, [side, side + 0.08], [2.4, 30.4], 0.026, old);
  for (const forth of [2.4, 16.3, 30.4]) ground(set, YARD, [-8.6, 8.58], [forth, forth + 0.08], 0.026, old);
  const middle = put(YARD, 0, 16.3);
  round(set, middle.x, middle.z, [2.1, 2.18], 0.027, old, 0, Math.PI * 2, 34);

  laid(set, TERRACE, [-7.4, 7.4], [-1.4, TERRACE_LONG + 0.6], 0.0235, [0.8, 0.52], "#76705f", 506, { vary: 0.24 });
  for (const side of [-3.6, 3.6]) ground(set, TERRACE, [side - 0.12, side + 0.12], [-1, TERRACE_LONG], 0.028, { color: hex("#8d8270"), skin: Skin.stone, map: FINE_STROKES });
  round(set, ROUND.x, ROUND.z, [0, 18], 0.03, { color: hex("#302f2f"), skin: Skin.stone }, 0, Math.PI * 2, 48);
  // The round of the square is laid in rings, as if a stone had fallen into it.
  const lays = random(507);
  for (let r = 0.75; r < 18; r += 0.62) {
    const count = Math.max(8, Math.round((r * Math.PI * 2) / 1.2));
    for (let i = 0; i < count; i++) {
      const [p, q] = [((i + (count % 2) * 0.5) / count) * Math.PI * 2, ((i + 1 + (count % 2) * 0.5) / count) * Math.PI * 2];
      const joint = 0.02 / r;
      round(set, ROUND.x, ROUND.z, [r + 0.018, r + 0.602], 0.032, { color: scale(blend(hex("#716b5e"), hex(lays() < 0.4 ? "#5a6a68" : "#8a7a60"), lays() * 0.4), 0.88 + lays() * 0.22), skin: Skin.stone, map: FINE_STROKES, id: 1 + ((i * 37 + Math.round(r * 10) * 89) % 253) }, p + joint, q - joint, Math.ceil(count * 1.4));
    }
  }
  for (const [r, wide, color] of [[11.7, 0.34, "#8f8470"], [7.6, 0.2, "#7f7768"], [3.4, 0.2, "#7f7768"]] as const) round(set, ROUND.x, ROUND.z, [r, r + wide], 0.036, { color: hex(color), skin: Skin.stone, map: FINE_STROKES }, 0, Math.PI * 2, 48);
  for (let i = 0; i < 12; i++) round(set, ROUND.x, ROUND.z, [3.6, 7.6], 0.034, { color: hex("#77705f"), skin: Skin.stone, map: FINE_STROKES }, (i / 12) * Math.PI * 2 - 0.02, (i / 12) * Math.PI * 2 + 0.02, 60);
}

function streetOf(set: Set_): void {
  terrace(set, CANVAS, 1, 5, 18, [
    { long: 7.4, floors: 4, wall: "redbrick", seed: 3, shops: [door(1.7), shut(4.9)], ends: "near", deep: 7 },
    { long: 7.6, floors: 5, wall: "plaster", lean: "teal", seed: 5, shops: [shut(2.4), door(5.9)], deep: 5.4 },
  ]);
  terrace(set, CANVAS, -1, 5, 18, [
    { long: 6.4, floors: 3, wall: "plaster", lean: "teal", seed: 8, shops: [shut(2.2, 2.6), door(5.2)], ends: "near", deep: 7 },
    { long: 6.2, floors: 5, wall: "redbrick", seed: 11, shops: [door(1.4), shut(4.1, 2.4)], deep: 7 },
    { long: 6.4, floors: 4, wall: "brick", lean: "umber", seed: 14, shops: [shut(3.2, 3.4)], deep: 7 },
  ]);
  // Where the street bends, the corner between the last house and the next.
  block(set, { ...inPlace(CANVAS, -8.6, 40, 0.3) }, 6.6, 6.4, 5, 31, { tone: "#4a3d46" });
  terrace(set, STREET, 1, 5.5, 3.6, [
    { long: 8.4, floors: 4, wall: "redbrick", seed: 21, shops: [door(1.5), open(5, 3.4, "حلاق", GREY)], ends: "near", deep: 7 },
    { long: 9.2, floors: 5, wall: "brick", seed: 23, shops: [shut(2.4), shut(6.2, 3)], redTop: true },
    { long: 7.6, floors: 4, wall: "plaster", lean: "teal", seed: 25, shops: [shut(2.2), door(5.6)] },
    { long: 8.8, floors: 5, wall: "redbrick", seed: 27, shops: [door(1.6), shut(5.4, 3.4)] },
    { long: 7.8, floors: 3, wall: "blue", lean: "teal", seed: 29, shops: [shut(2.5), door(6)] },
    { long: 7.6, floors: 5, wall: "redbrick", seed: 32, shops: [shut(3.8, 3.4)], ends: "far" },
  ]);
  terrace(set, STREET, -1, 5.5, 1, [
    { long: 8.6, floors: 5, wall: "brick", lean: "plum", seed: 41, shops: [shut(2.6), door(6.3)], ends: "near" },
    { long: 9.4, floors: 4, wall: "plaster", lean: "teal", seed: 43, shops: [door(1.7), shut(5.6, 3.6)] },
    { long: 8, floors: 5, wall: "redbrick", seed: 45, shops: [shut(2.3), door(6.1)], redTop: true },
    { long: 8.8, floors: 4, wall: "brick", lean: "umber", seed: 47, shops: [shut(2.4), shut(6.2)] },
    { long: 8.6, floors: 5, wall: "plaster", lean: "teal", seed: 49, shops: [door(1.8), shut(5.4)], lattice: true },
    { long: 8.6, floors: 4, wall: "redbrick", seed: 51, shops: [shut(2.7), door(6.5)], ends: "far" },
  ]);
}

function squareOf(set: Set_): void {
  // Houses that close the street off on both sides of its mouth, then the two sides of the square.
  terrace(set, STREET, 1, 12, 53, [
    { long: 8, floors: 4, wall: "plaster", lean: "teal", seed: 61, shops: [shut(2.4), door(6)] },
    { long: 8, floors: 5, wall: "redbrick", seed: 63, shops: [open(3, 3.6, "مكتبة", RED), door(6.7)] },
    { long: 8, floors: 4, wall: "brick", seed: 65, shops: [door(1.6), shut(5.2)], ends: "far" },
  ]);
  terrace(set, STREET, -1, 12, 53, [
    { long: 8, floors: 5, wall: "redbrick", seed: 71, shops: [shut(2.6), door(6.4)], redTop: true },
    { long: 8, floors: 4, wall: "plaster", lean: "teal", seed: 73, shops: [door(1.6), shut(5.2, 3.2)] },
    { long: 8, floors: 5, wall: "brick", lean: "umber", seed: 75, shops: [shut(2.4), shut(5.9)], ends: "far" },
  ]);
  // Beyond it, on the far bank of the bare canvas.
  houseAt(set, inPlace(STREET, 15.6, 88.4, Math.PI), 9.6, { from: 0, to: 0, floors: 5, wall: "redbrick", seed: 81, shops: [shut(2.6), door(6.4)] }, ["east"]);
  houseAt(set, inPlace(STREET, 25.4, 88.4, Math.PI), 9.6, { from: 0, to: 0, floors: 4, wall: "plaster", lean: "teal", seed: 83, plain: true });
  // Far enough to the side to leave the court of the alley free, which lies behind it.
  houseAt(set, inPlace(STREET, -21.5, 86.8, Math.PI), 9, { from: 0, to: 0, floors: 4, wall: "plaster", lean: "teal", seed: 85, plain: true, deep: 5 });

  const shade = tree();
  settle(set, sceneOf(shade), inPlace(STREET, -9.4, 56.6, 0.4, 0.02), nightly(0.72, LEANS.teal), null);
  for (const { frame, side, forth } of BENCHES) settle(set, sceneOf(bench()), inPlace(frame, side, forth, side > 0 ? Math.PI : 0, 0.02), nightly(0.9, LEANS.teal));
}

function alleyOf(set: Set_): void {
  terrace(set, ALLEY, 1, 2.5, 1, [{ long: 7, floors: 5, wall: "redbrick", seed: 91, shops: [door(2), shut(5, 2.4)], ends: "both", deep: 7 }]);
  terrace(set, ALLEY, 1, 4.5, 8, [{ long: 11, floors: 4, wall: "brick", seed: 93, shops: [shut(2.6), door(5.6), shut(8.6, 2.6)], deep: 6 }]);
  terrace(set, ALLEY, 1, 2.5, 19, [{ long: 5.6, floors: 5, wall: "plaster", lean: "teal", seed: 95, shops: [door(2.8)], ends: "both", deep: 2.2 }]);
  block(set, inPlace(ALLEY, 7.3, 20.2), 5, 3, 5, 96, { tone: "#46605c" });
  terrace(set, ALLEY, -1, 2.5, 3.4, [{ long: 4.6, floors: 4, wall: "plaster", lean: "teal", seed: 97, shops: [door(2.3)], ends: "both", deep: 7 }]);
  terrace(set, ALLEY, -1, 4.5, 8, [{ long: 11, floors: 5, wall: "redbrick", seed: 99, shops: [door(1.6), shut(4.6), door(8.4)], deep: 6 }]);
  terrace(set, ALLEY, -1, 2.5, 19, [{ long: 6.2, floors: 4, wall: "brick", lean: "umber", seed: 101, plain: true, shops: [shut(3.2, 2.6)], ends: "both", deep: 7 }]);
  // Washing on every storey, from house to house.
  const next = random(8);
  for (const [forth, half, y] of [[2.6, 2.3, 5.4], [5.6, 2.3, 7.6], [9.4, 4.3, 5.2], [11.6, 4.3, 8.3], [14.6, 4.3, 5.8], [16.4, 4.3, 9], [21, 2.3, 5.4], [23.2, 2.3, 7.4]] as const) {
    const cloths = new PaintMesh();
    const [a, b] = [put(ALLEY, half, forth), put(ALLEY, -half, forth + next() * 0.8)];
    laundry(cloths, [a.x, y, a.z], [b.x, y + next() * 0.5 - 0.2, b.z], 1, next);
    const toned = new PaintMesh();
    toned.take(movedTo(cloths, { x: 0, z: 0, heading: 0 }));
    settle(set, sceneOf(toned), { x: 0, z: 0, heading: 0 }, nightly(0.72, forth === 9.4 || forth === 14.6 || forth === 21 ? LEANS.umber : LEANS.teal), { least: 0.3, area: 0.12 });
  }
  // The lines on which the large sheets hang, and what stands about below them.
  for (const { forth, hw } of SHEETS) {
    const [a, b] = [put(ALLEY, hw + 0.1, forth), put(ALLEY, -hw - 0.1, forth)];
    cable(set, [a.x, 2.62, a.z], [b.x, 2.62, b.z], 0.12, 0.016);
  }
  const tub = new PaintMesh();
  tub.lathe(0, 0, 0, [[0.3, 0], [0.42, 0.34], [0.45, 0.36], [0.4, 0.37], [0.37, 0.3], [0, 0.28]], { color: hex("#5f8f92"), map: FINE_STROKES }, 14);
  for (const { side, forth } of TUBS) settle(set, sceneOf(tub), inPlace(ALLEY, side, forth, 0, 0.02));
  settle(set, sceneOf(crates(4, 1, 0.9, 0.8)), inPlace(ALLEY, -3.85, 18.2, 0.1, 0.02), nightly(0.8, LEANS.umber));
}

/** A place on a wall: metres along it to the right of whoever faces it, up, and out of it. */
type Onto = (u: number, y: number, out: number) => Vec3;
const i_ = (u: number): number => Math.round(Math.abs(u) * 10);
/** One field of the yard's wall: whitewash, a border, and what children paint. Old and pale, so that nobody takes it for the chalk that lives. */
function painted(mesh: PaintMesh, onto: Onto, half: number, seed: number): void {
  const next = random(seed * 17 + 3);
  const [y0, y1] = [0.62, 2.42];
  const ids = Array.from({ length: 12 }, (_, i) => 1 + (((seed + 3) * 29 + i * 53) % 253));
  const paint = (color: string, i: number): Look => ({ color: scale(hex(color), 0.86), map: FINE_STROKES, id: ids[i % 12]! });
  /** Any outline without a dent, counter-clockwise. */
  const shape = (points: readonly (readonly [number, number])[], look: Look, out: number): void => {
    const at = points.map(([u, y]) => onto(u, y, out));
    for (let i = 1; i < at.length - 1; i += 2) mesh.quad(at[0]!, at[i]!, at[i + 1]!, at[Math.min(i + 2, at.length - 1)]!, look);
  };
  const disc = (u: number, y: number, rx: number, ry: number, look: Look, out: number, n = 14): void => shape(Array.from({ length: n + 1 }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * rx, y + Math.sin((i / n) * Math.PI * 2) * ry] as const), look, out);
  const line = (points: readonly (readonly [number, number])[], wide: number, look: Look, out: number): void => {
    points.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = points[i]!;
      const far = Math.hypot(bx - ax, by - ay) || 1;
      const [nx, ny] = [(-(by - ay) / far) * wide, ((bx - ax) / far) * wide];
      shape([[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]], look, out);
    });
  };
  const [sky, white, blue, green, red, sand, dark] = ["#7ea3a6", "#b9c2ad", "#3f6f8c", "#4d7a56", "#a0594a", "#b8965a", "#33474a"] as const;
  shape([[-half, y0], [half, y0], [half, y1], [-half, y1]], paint(seed % 3 === 1 ? "#a39a78" : sky, 0), 0.006);
  line([[-half, y0], [half, y0], [half, y1], [-half, y1], [-half, y0]], 0.05, paint(white, 1), 0.012);
  const kind = seed % 7;
  if (kind === 0 || kind === 5) {
    // The river with its boats.
    shape([[-half + 0.06, y0 + 0.06], [half - 0.06, y0 + 0.06], [half - 0.06, 1.12], [-half + 0.06, 1.12]], paint(blue, 2), 0.009);
    for (let i = 0; i < 6; i++) line(Array.from({ length: 5 }, (_, k) => [-half + 0.25 + ((i * 0.77) % (half * 2 - 1)) + k * 0.12, 0.76 + (i % 3) * 0.12 + (k % 2) * 0.03] as const), 0.012, paint(white, 3), 0.013);
    for (const [u, k] of [[-half * 0.45, 1], [half * 0.5, 0.72]] as const) {
      shape([[u - 0.42 * k, 1.16], [u - 0.28 * k, 1.0], [u + 0.28 * k, 1.0], [u + 0.46 * k, 1.18]], paint(red, 4), 0.014);
      line([[u, 1.16], [u - 0.02, 1.16 + 0.95 * k]], 0.018, paint(dark, 5), 0.014);
      shape([[u + 0.04, 1.24], [u + 0.52 * k, 1.3], [u + 0.02, 1.16 + 0.95 * k]], paint(white, 6), 0.015);
    }
    disc(half * 0.08, 2.02, 0.17, 0.17, paint(sand, 7), 0.012);
  } else if (kind === 1 || kind === 6) {
    // Palms, and a house with a door in the middle.
    shape([[-half + 0.06, y0 + 0.06], [half - 0.06, y0 + 0.06], [half - 0.06, 0.9], [-half + 0.06, 0.9]], paint(green, 2), 0.009);
    shape([[-0.42, 0.88], [0.42, 0.88], [0.42, 1.5], [-0.42, 1.5]], paint(white, 3), 0.013);
    shape([[-0.54, 1.5], [0.54, 1.5], [0, 1.95]], paint(red, 4), 0.014);
    shape([[-0.11, 0.88], [0.11, 0.88], [0.11, 1.24], [-0.11, 1.24]], paint(blue, 5), 0.015);
    for (const u of [-half * 0.68, half * 0.68]) {
      line([[u, 0.86], [u + 0.05, 1.3], [u + 0.02, 1.75]], 0.045, paint("#7a5a3a", 6), 0.013);
      for (let i = 0; i < 7; i++) {
        const a = -0.35 + (i / 6) * (Math.PI + 0.7);
        line([[u + 0.02, 1.75], [u + 0.02 + Math.cos(a) * 0.26, 1.8 + Math.sin(a) * 0.24], [u + 0.02 + Math.cos(a) * 0.45, 1.72 + Math.sin(a) * 0.2]], 0.03, paint(green, 7 + (i % 2)), 0.014);
      }
    }
  } else if (kind === 2) {
    // Fishes, one after the other.
    for (let i = 0; i < 5; i++) {
      const [u, y, k] = [-half + 0.45 + (i * (half * 2 - 0.9)) / 4, 1.1 + (i % 2) * 0.62 + next() * 0.12, 0.8 + next() * 0.4];
      const look = paint([red, sand, blue, green, white][i]!, 2 + i);
      disc(u, y, 0.27 * k, 0.14 * k, look, 0.013);
      shape([[u - 0.22 * k, y], [u - 0.42 * k, y + 0.14 * k], [u - 0.42 * k, y - 0.14 * k]], look, 0.013);
      disc(u + 0.15 * k, y + 0.03, 0.025, 0.025, paint(dark, 9), 0.016, 6);
    }
  } else if (kind === 3) {
    // Kites on long strings.
    for (const [i, u] of [-half * 0.6, 0.05, half * 0.62].entries()) {
      const y = 1.78 + (i % 2) * 0.2;
      const colors = [[red, sand], [blue, white], [green, sand]][i]!;
      shape([[u, y - 0.36], [u + 0.22, y], [u, y + 0.24]], paint(colors[0]!, 2 + i), 0.013);
      shape([[u, y - 0.36], [u, y + 0.24], [u - 0.22, y]], paint(colors[1]!, 5 + i), 0.013);
      line([[u, y - 0.36], [u + 0.1, y - 0.6], [u - 0.06, y - 0.8], [u + 0.04, 0.72]], 0.01, paint(dark, 8), 0.012);
    }
  } else {
    // Hands, dipped in paint and pressed against the wall.
    for (let i = 0; i < 12; i++) {
      const [u, y] = [-half + 0.32 + ((i % 6) * (half * 2 - 0.64)) / 5 + (next() - 0.5) * 0.1, 1.05 + Math.floor(i / 6) * 0.7 + (next() - 0.5) * 0.16];
      const look = paint([red, blue, green, sand, dark, white][(i * 5 + seed) % 6]!, 2 + (i % 8));
      disc(u, y, 0.085, 0.1, look, 0.013, 8);
      for (let k = 0; k < 5; k++) {
        const a = 0.25 + k * 0.52 + (next() - 0.5) * 0.1;
        line([[u + Math.cos(a) * 0.07, y + Math.sin(a) * 0.08], [u + Math.cos(a) * 0.19, y + Math.sin(a) * (k === 0 || k === 4 ? 0.14 : 0.22)]], 0.018, look, 0.013);
      }
    }
  }
  // Where the plaster has come off, the brick shows.
  for (let i = 0; i < 3; i++) {
    const [u, y, r] = [(next() - 0.5) * half * 1.9, i ? 0.55 + next() * 0.3 : 2.2 + next() * 0.3, 0.13 + next() * 0.2];
    shape(Array.from({ length: 9 }, (_, k) => [u + Math.cos((k / 8) * Math.PI * 2) * r * (1.2 + 0.5 * Math.sin(k * 5 + seed)), y + Math.sin((k / 8) * Math.PI * 2) * r * 0.6] as const), { color: hex("#7c5a4a"), skin: Skin.brick, id: ids[10]! }, 0.017);
  }
}
function yardOf(set: Set_): void {
  const wall = scale(hex("#8f8a78"), 0.72);
  const [body, cap]: [Look, Look] = [{ color: wall, skin: Skin.plaster }, { color: hex("#7f9492"), skin: Skin.stone, map: FINE_STROKES }];
  const run = (side: number, forth: number, hw: number, hd: number, seed: number): void => {
    const placing = inPlace(YARD, side, forth);
    const mesh = new PaintMesh();
    mesh.box(0, 0, 0, hw * 2, 2.62, hd * 2, body);
    mesh.box(0, 0, 0, hw * 2 + 0.06, 0.42, hd * 2 + 0.06, { color: hex("#3f5c5c"), skin: Skin.plaster });
    mesh.box(0, 2.62, 0, hw * 2 + 0.14, 0.18, hd * 2 + 0.14, cap);
    const [long, across] = [Math.max(hw, hd) * 2, hd > hw];
    for (let at = -long / 2 + 0.2; at <= long / 2 - 0.1; at += (long - 0.4) / Math.max(1, Math.round(long / 3.4))) mesh.box(across ? 0 : at, 0, across ? at : 0, 0.46, 2.74, 0.52, body);
    // Towards the yard it is painted, field by field, by those who go to school here.
    const onto: Onto = across ? (u, y, out) => [hw + out, y, -u] : forth > 16 ? (u, y, out) => [-u, y, -hd - out] : (u, y, out) => [u, y, hd + out];
    const fields = Math.max(1, Math.round(long / 3.4));
    for (let i = 0; i < fields; i++) {
      const each = (long - 0.4) / fields;
      const u = -long / 2 + 0.2 + (i + 0.5) * each;
      painted(mesh, (x, y, out) => onto(u + x, y, out), each / 2 - 0.34, seed + i);
    }
    const next = random(seed * 31 + 5);
    for (let u = -long / 2 + 0.3; u < long / 2 - 0.5; u += 0.62) {
      // Tiles lie across its top, some of them slipped, some gone.
      if (next() < 0.07) continue;
      const [a, b, lift] = [u + next() * 0.02, u + 0.58, next() * 0.02];
      const tone: Look = { color: scale(hex("#8a6a58"), 0.7 + next() * 0.4), skin: Skin.stone, id: 1 + ((i_(u) * 37) % 253) };
      const deep = (across ? hw : hd) + 0.12;
      const corner = (x: number, y: number, out: number): Vec3 => onto(x, y, out - (across ? hw : hd));
      mesh.quad(corner(a, 2.79 + lift, deep), corner(b, 2.79 + lift, deep), corner(b, 2.96 + lift, 0), corner(a, 2.96 + lift, 0), tone);
      mesh.quad(corner(a, 2.74 + lift, deep), corner(b, 2.74 + lift, deep), corner(b, 2.79 + lift, deep), corner(a, 2.79 + lift, deep), { ...tone, color: scale(tone.color, 0.7) });
      mesh.quad(corner(b, 2.79 + lift, -deep), corner(a, 2.79 + lift, -deep), corner(a, 2.96 + lift, 0), corner(b, 2.96 + lift, 0), tone);
    }
    settle(set, sceneOf(mesh), placing);
  };
  for (const hand of [1, -1]) {
    if (hand < 0) run(hand * 11.2, 16.6, 0.2, 15.8, 0);
    run(hand * 6.9, 0.8, 4.3, 0.2, hand > 0 ? 10 : 13);
    run(hand * 6.4, 32.4, 4.8, 0.2, hand > 0 ? 3 : 6);
    // Gate posts with a ball on top.
    for (const [frame, side, forth, high] of [[YARD, 1.86, 32.35, 3], [ALLEY, 2.42, 25.2, 3]] as const) {
      const post = new PaintMesh();
      post.box(0, 0, 0, 0.44, high, 0.44, { color: hex("#5f7776"), skin: Skin.stone });
      post.box(0, high, 0, 0.58, 0.12, 0.58, cap);
      post.lathe(0, high + 0.12, 0, [[0.1, 0], [0.2, 0.1], [0.23, 0.22], [0.16, 0.38], [0, 0.44]], cap, 10);
      settle(set, sceneOf(post), inPlace(frame, hand * side, forth));
    }
  }
  // Pages of an exercise book, and leaves from somebody's tree.
  const next = random(66);
  for (let i = 0; i < 46; i++) {
    const [side, forth, a, page] = [(next() - 0.5) * 21, 1.6 + next() * 30, next() * 6.3, i % 3 === 0];
    const { at } = mover(inPlace(YARD, side, forth, a, 0.03));
    const [w, d, up] = page ? [0.13, 0.18, 0.012] : [0.05 + next() * 0.05, 0.09, 0.03];
    set.mesh.quad(at([-w, up * next(), d]), at([w, up, d * 0.8]), at([w * 0.9, up * next(), -d]), at([-w, up, -d]), { color: page ? hex("#b9beb0") : hex(["#7a5a34", "#6a4438", "#7d7444"][i % 3]!), map: FINE_STROKES }, [0, 1, 0]);
  }
  // The school stands on his left, instead of a wall, and homes look over the one on his right.
  settle(set, school(31.4, 5), inPlace(YARD, 11.08, 0.9, -Math.PI / 2), nightly(0.95, [1.08, 1, 0.84]), { least: 0.5, area: 0.5 });
  settle(set, sceneOf(blackboard(BOARD.hw)), { ...inPlace(YARD, BOARD.side, BOARD.forth, 0, 0.02), heading: BOARD.turn }, undefined, { least: 0.3, area: 0.1 });
  terrace(set, YARD, -1, 12.6, 2, [
    { long: 13.4, floors: 3, wall: "plaster", lean: "teal", seed: 111, dark: 0.72 },
    { long: 13.4, floors: 3, wall: "plaster", lean: "teal", seed: 113, dark: 0.72, ends: "far" },
  ]);
  // A hoop without its net at each end.
  for (const { side, forth } of HOOPS) {
    const way = forth < 16 ? 1 : -1;
    const mesh = new PaintMesh();
    const iron: Look = { ...IRON, id: mesh.freshId() };
    mesh.bar([0, 0, 0], [0, 3, 0], 0.07, iron, 7);
    mesh.bar([0, 2.7, 0], [0, 3.1, way * 0.7], 0.045, iron, 6);
    mesh.box(0, 2.75, way * 0.74, 1.5, 0.95, 0.05, { color: hex("#8da19c"), map: LONG_STROKES }, "");
    mesh.wire(Array.from({ length: 13 }, (_, i): Vec3 => [Math.sin((i / 12) * Math.PI * 2) * 0.23, 2.95, way * (1.02 + Math.cos((i / 12) * Math.PI * 2) * 0.23)]), 0.016, { color: hex("#9a5240"), map: FINE_STROKES }, 4);
    settle(set, sceneOf(mesh), inPlace(YARD, side, forth));
  }
}

function coffeeOf(set: Set_): void {
  settle(set, coffeeHouse(), inPlace(TERRACE, 0, 44.6), nightly(1, [1.1, 0.96, 0.84]));
  houseAt(set, inPlace(TERRACE, 16.3, 45.2, Math.PI), 9.2, { from: 0, to: 0, floors: 5, wall: "redbrick", seed: 131, plain: true, shops: [shut(2.6), door(6.2)], lean: "umber" });
  houseAt(set, inPlace(TERRACE, -7, 45.2, Math.PI), 9.2, { from: 0, to: 0, floors: 5, wall: "brick", seed: 133, plain: true, shops: [door(1.8), shut(5.6)], lean: "umber" });
  // Around the round square, turned towards its middle.
  for (const [angle, seed, floors, wall] of [[1.0, 135, 4, "plaster"], [-1.0, 137, 4, "plaster"], [1.57, 139, 5, "redbrick"], [-1.57, 141, 5, "brick"]] as const) {
    const a = TERRACE.turn + angle;
    const [c, long] = [{ x: ROUND.x + Math.sin(a) * 16.6, z: ROUND.z + Math.cos(a) * 16.6 }, 9.8];
    const heading = a + Math.PI;
    houseAt(set, { x: c.x - (Math.cos(heading) * long) / 2, z: c.z + (Math.sin(heading) * long) / 2, heading }, long, { from: 0, to: 0, floors, wall, seed, plain: true, lean: wall === "plaster" ? "teal" : "umber", shops: [shut(2.6), door(6.6)] });
  }
  // Beside the terrace stand houses that are drawn, but not painted any more.
  terrace(set, TERRACE, 1, 9.4, 8, [{ long: 8.4, floors: 4, wall: "redbrick", seed: 151, plain: true, shops: [shut(3), door(6.4)], ends: "near" }]);
  terrace(set, TERRACE, -1, 9.4, 1, [{ long: 7, floors: 3, wall: "brick", seed: 155, plain: true, shops: [shut(3)], ends: "near" }, { long: 8, floors: 4, wall: "redbrick", seed: 157, plain: true, shops: [door(2), shut(5.6)] }]);
  // Chairs lie where they fell, and a string of bulbs leads on to the light.
  const next = random(77);
  const chair = cane();
  for (const [side, forth] of [[4.9, 3.6], [-4.7, 6], [4.8, 9.2], [-4.9, 11.6], [5, 14.4]] as const) settle(set, sceneOf(chair), inPlace(TERRACE, side, forth, next() * 6, 0.02), undefined, { least: 0.3, area: 0.05 });
}
/** A cane chair of the coffee house, lying on its back. */
function cane(): PaintMesh {
  const mesh = new PaintMesh();
  const wood: Look = { color: hex("#7a5232"), map: FINE_STROKES, id: 40 };
  for (const x of [-0.2, 0.2]) {
    mesh.bar([x, 0.04, -0.5], [x, 0.04, 0.44], 0.022, wood, 5);
    mesh.bar([x, 0.44, 0.44], [x, 0.05, 0.4], 0.022, wood, 5);
    mesh.bar([x, 0.44, 0], [x, 0.04, 0.02], 0.022, wood, 5);
  }
  mesh.box(0, 0.05, 0.02, 0.44, 0.42, 0.035, { color: hex("#a8783f"), map: FINE_STROKES }, "");
  for (const z of [-0.46, -0.3, -0.14]) mesh.bar([-0.2, 0.05, z], [0.2, 0.05, z], 0.016, wood, 4);
  return mesh;
}

function lightsOf(set: Set_): void {
  POLES.forEach(({ frame, side, forth }, i) => take(set, streetLamp(set, frame, side, forth, { lean: 0.06, on: i !== 5, power: i > 5 ? 2 : 1.55 }), { least: 0.3, area: 0.02 }));
  const iron = IRON;
  // Wall lamps where no pole has room.
  const bracket = (frame: Frame, side: number, forth: number, y: number, color: string, power: number, radius: number): void => {
    const mesh = new PaintMesh();
    const hand = Math.sign(side);
    mesh.wire([[0, y - 0.3, 0], [-hand * 0.3, y + 0.1, 0], [-hand * 0.75, y + 0.12, 0]], 0.028, { ...iron, id: 1 }, 5);
    mesh.lathe(-hand * 0.75, y - 0.12, 0, [[0.2, 0], [0.24, 0.02], [0.1, 0.16], [0.04, 0.24]], { color: hex("#4c676c"), map: FINE_STROKES, id: 2 }, 10);
    mesh.lathe(-hand * 0.75, y - 0.22, 0, [[0, 0], [0.09, 0.03], [0.1, 0.12]], { color: blend(hex(color), [1, 1, 1], 0.4), glow: 2.6, map: FINE_STROKES, id: 3 }, 8);
    const placing = inPlace(frame, side, forth);
    settle(set, sceneOf(mesh), placing);
    const at = mover(placing).at([-hand * 0.75, y - 0.2, 0]);
    set.lamps.push(glim(...at, color, power, radius));
    set.halos.push({ at, size: 0.62, color: hex(color) });
  };
  bracket(ALLEY, 2.45, 5, 3.9, GREEN, 1.2, 7);
  bracket(ALLEY, -4.45, 12.2, 4.1, GREEN, 1.2, 8);
  bracket(ALLEY, 2.45, 23.6, 3.8, "#c8f0c0", 2, 10);
  bracket(YARD, -10.95, 9.4, 3.4, GREEN, 1.5, 11);
  bracket(YARD, 10.95, 22, 3.4, GREEN, 1.6, 12);
  // What falls out of the classroom, and over the door.
  for (const [side, forth, y, color, power, radius] of [[9.6, 20.4, 4.6, "#ffc070", 1.5, 7], [10.2, 14.5, 4.2, "#d8e6b8", 1.3, 8]] as const) {
    const { x, z } = put(YARD, side, forth);
    set.lamps.push(glim(x, y, z, color, power, radius));
  }
  bracket(YARD, -10.95, 29, 3.4, GREEN, 1.2, 8);
  // Where the drawn dogs run: they are charcoal, and need a paler ground.
  for (const [side, forth, power, radius] of [[-3.5, 18.5, 1.25, 10], [3, 25.5, 1.25, 10]] as const) {
    const { x, z } = put(YARD, side, forth);
    set.lamps.push(glim(x, 5, z, "#b9d8c4", power, radius));
  }
  // The coffee house is the one warm place there is.
  for (const [side, forth, y, power, radius] of [[-3.2, 42.4, 2.7, 3.4, 12], [3.2, 42.4, 2.7, 3.4, 12], [0, 39.6, 3.6, 2.4, 13], [0, 33, 4.6, 1.6, 11], [-7, 30, 4.4, 1.2, 9], [7, 30, 4.4, 1.2, 9]] as const) {
    const { x, z } = put(TERRACE, side, forth);
    set.lamps.push(glim(x, y, z, "#ffb765", power, radius));
  }
  for (const [side, forth] of [[0, 4], [0, 12]] as const) {
    const { x, z } = put(TERRACE, side, forth);
    set.lamps.push(glim(x, 4, z, "#d8c9a0", 1.5, 9));
  }
  // A shop that forgot to put its light out, on the way and on the square.
  for (const [frame, side, forth] of [[STREET, 4.6, 8.4], [STREET, 11, 64]] as const) {
    const { x, z } = put(frame, side, forth);
    set.lamps.push(glim(x, 2.3, z, "#ffbf78", 1.5, 6));
  }
  set.lamps.push(glim(-0.4, 4.6, 27, GREEN, 1, 7), glim(0, 5, 4, "#ffe2b4", 1.5, 10), glim(0, 5, 12, "#cfe6d0", 1.1, 9));

  // Cables from house to house, as they have grown over the years.
  const next = random(19);
  const across = (frame: Frame, forth: number, half: number, y: number, lean = 0): void => {
    const [a, b] = [put(frame, half, forth), put(frame, -half, forth + lean)];
    cable(set, [a.x, y + next() * 0.8, a.z], [b.x, y - 0.4 + next() * 0.9, b.z], 0.35 + next() * 0.5);
  };
  for (const [forth, y] of [[20, 7], [24, 8.6], [27, 6.4], [31, 9.4]] as const) across(CANVAS, forth, 5, y, 3);
  for (let forth = 6; forth < 52; forth += 4.6) for (let i = 0; i < 2; i++) across(STREET, forth + next() * 2, 5.5, 6 + next() * 5, (next() - 0.5) * 9);
  for (let forth = 3; forth < 24; forth += 4) across(ALLEY, forth, forth > 8 && forth < 19 ? 4.5 : 2.5, 8 + next() * 3, 1);
  for (const [forth, y] of [[56, 8], [70, 7.4], [75, 6.4]] as const) across(STREET, forth, 12, y, 2);
  for (const [i, k] of [[1, 3], [3, 5], [2, 4]] as const) {
    const [p, q] = [POLES[i]!, POLES[k]!].map(({ frame, side, forth }) => put(frame, side, forth));
    cable(set, [p!.x, 5.2, p!.z], [q!.x, 5.2, q!.z], 0.5);
  }
}

/** Nobody has painted the last square yet: rings and spokes in pencil, and an empty chair in the middle. */
function plansOf(set: Set_): void {
  const at = (side: number, forth: number): Vec3 => {
    const { x, z } = put(TERRACE, side, 28 + forth);
    return [x, 0.05, z];
  };
  const draw = (points: readonly (readonly [number, number])[], wide = 1): void => points.slice(1).forEach((to, i) => set.pencil.push({ a: at(...points[i]!), b: at(...to), flat: true, wide }));
  for (const [r, wide] of [[11.7, 1.3], [7.6, 1], [7.4, 0.7], [3.4, 1]] as const) for (let i = 0; i < 36; i++) {
    // Each arc runs on a little beyond the next, as with a pair of compasses set down anew.
    const [a, b] = [(i / 36) * Math.PI * 2, ((i + 1.25) / 36) * Math.PI * 2];
    draw([[Math.sin(a) * r, Math.cos(a) * r], [Math.sin(b) * (r + 0.05), Math.cos(b) * (r + 0.05)]], wide);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    draw([[Math.sin(a) * 3.2, Math.cos(a) * 3.2], [Math.sin(a) * 8, Math.cos(a) * 8]]);
  }
  // Drawn long, so that it stands upright for whoever looks at it from the terrace.
  const chair: readonly (readonly (readonly [number, number])[])[] = [
    [[-1, -3.1], [-1, 0], [1, 0], [1, -3.1]], [[-1, 0], [-0.65, 1.1], [1.35, 1.1], [1, 0]], [[-0.65, 1.1], [-0.65, -1.6]], [[1.35, 1.1], [1.35, -1.6]],
    [[-0.65, 1.1], [-0.8, 5.6], [1.5, 5.6], [1.35, 1.1]], [[-0.72, 3], [1.4, 3]], [[-0.75, 4.2], [1.44, 4.2]], [[0.3, 3], [0.32, 4.2]],
  ];
  for (const stroke of chair) for (const [dx, dy, wide] of [[0, 0, 1.7], [0.06, 0.1, 0.9]] as const) draw(stroke.map(([x, y]) => [-(x + dx), y - 0.8 + dy] as const), wide);
}

function skylineOf(set: Set_): void {
  const next = random(303);
  const tones = ["#3b3040", "#33464c", "#45363c", "#2f4048"];
  const far = (frame: Frame, side: number, forth: number, floors: number, w = 11, d = 10, sketch = true): void => block(set, inPlace(frame, side, forth, (next() - 0.5) * 0.3), w, d, floors, Math.floor(next() * 900), { tone: tones[Math.floor(next() * 4)]!, awake: 0.13, sketch });
  // Over the first houses, behind the street on both sides, and around the square.
  for (const [side, forth, floors] of [[18, 22, 6], [-17, 20, 5], [-18, 32, 7]] as const) far(CANVAS, side, forth, floors);
  for (const [side, forth, floors] of [[21, 22, 6], [-20, 14, 7], [-20, 28, 6], [-21, 43, 7], [27, 58, 6], [27, 72, 7], [28, 82, 6], [-28, 81, 6], [-27, 56, 6], [-27, 70, 7]] as const) far(STREET, side, forth, floors);
  for (const [side, forth, floors] of [[21, 100, 7], [34, 102, 6]] as const) far(STREET, side, forth, floors);
  for (const [side, forth, floors] of [[25.6, -3, 6], [30, 8, 7], [28, 20, 7], [-30, 8, 6], [-30, 24, 7], [-19, 38, 5], [-31, 42, 7]] as const) far(YARD, side, forth, floors);
  for (const [side, forth, floors] of [[0, 62, 7], [13, 60, 6], [-13, 60, 8], [26, 52, 7], [-26, 52, 6], [32, 36, 7], [-32, 36, 6], [27, 14, 6], [-24, 14, 7]] as const) far(TERRACE, side, forth, floors, 11, 9);
  // The minaret stands at the end of the street and can be seen from nearly everywhere.
  const { x, z } = MOSQUE.minaret;
  const tower = within(buildTown().mesh, [x - 2.6, x + 2.6], [0.05, 60], [z - 2.6, z + 2.6], [x, 0, z]);
  settle(set, sceneOf(tower), inPlace(STREET, 13, 118, 0, 0, 1.25), nightly(0.7, LEANS.teal));
}

let made: Set_ | null = null;
/** Builds it once; the drawing and the lamps are needed again when things begin to move. */
export function streetSet(): Set_ {
  if (made) return made;
  const set = createSet();
  groundOf(set);
  streetOf(set);
  squareOf(set);
  alleyOf(set);
  yardOf(set);
  coffeeOf(set);
  plansOf(set);
  lightsOf(set);
  skylineOf(set);
  return (made = set);
}
