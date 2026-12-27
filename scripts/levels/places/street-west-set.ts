import { BALCONY, CATWALK, COURT, DEEP, FIRST, FRONTS, GALLERY, HOISTS, HOUSE, HUMPS, LANE, LIME_DOOR, LOT, PEG_1, PEG_2, PORCH, SECOND, STUMP, VAT, VATS, WEST } from "../../../src/levels/places/street-west-plan";
import { laundry } from "../../../src/ui/campaign/town/buildings";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Set_ } from "./street-kit";
import { hanging, jar, ladder, long, pail, Room, shine, skin, stone, tone, type WallLook } from "./street-rooms";
import { lived } from "./street-walls";

/** What stands still behind the houses of the square: fronts without houses, the limed court, the yard of the dyers, the lot and the plan of a house. */

const { PI, cos, sin } = Math;
/** Turquoise, indigo, rose, violet, leaf green: what the twelve vats are full of, one after another. */
export const DYES = ["#1fb8b0", "#3450c8", "#d8487e", "#7a45c0", "#4fae4a", "#1fb8b0", "#d8487e", "#3450c8", "#4fae4a", "#7a45c0", "#1fa0c8", "#c04a9a"] as const;

const BRICK: WallLook = { body: skin("#5c3f3c", Skin.brick), cap: stone("#7d8a86") };
const PLASTER: WallLook = { body: skin("#5f7472", Skin.plaster), dado: [skin("#3c5557", Skin.plaster), 0.9], cap: stone("#7d8a86") };
const LIMED: WallLook = { body: skin("#a9b0a4", Skin.plaster), dado: [skin("#8f9a92", Skin.plaster), 0.35], cap: stone("#7d8a86") };
const [WOOD, BEAM] = [long("#7a5638"), long("#54402f")];

/** The face of a house that has nothing behind it: a window that is a hole, painted ones full of light, a cornice, and laths at its back. Its foot lies at 0 and it looks along +z. */
export function front(wide: number, high: number, color: string, seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const body: Look = { ...skin(color, seed % 2 ? Skin.plaster : Skin.brick), id: mesh.freshId() };
  // The hole comes to lie where the rules say one may stand.
  const [half, low, top] = [0.82, 2.38, 4.02];
  for (const hand of [-1, 1]) mesh.box((hand * (wide / 2 + half)) / 2, 0, 0, wide / 2 - half, high, 0.14, body, "");
  mesh.box(0, 0, 0, half * 2, low, 0.14, body, "");
  mesh.box(0, top, 0, half * 2, high - top, 0.14, body, "");
  const trim: Look = { ...stone("#a4b0a4"), id: mesh.freshId() };
  for (const x of [-half - 0.05, half + 0.05]) mesh.box(x, low - 0.1, 0, 0.14, top - low + 0.2, 0.26, trim, "");
  for (const y of [low - 0.16, top]) mesh.box(0, y, 0, half * 2 + 0.36, 0.16, 0.3, trim, "");
  mesh.box(0, high, 0, wide + 0.2, 0.2, 0.42, trim, "");
  // The narrow ones beside it are only painted, and yet a lamp burns in each.
  for (const hand of [-1, 1]) for (const [y, tall] of [[0.9, 1.1], [2.55, 1.3]] as const) {
    const x = hand * 1.3;
    mesh.box(x, y, 0.08, 0.5, tall, 0.05, { ...shine((seed + (y > 2 ? 1 : 0) + (hand > 0 ? 1 : 0)) % 2 ? "#ffc06a" : "#9fe8d2", 0.8), id: mesh.freshId() }, "n");
    mesh.box(x, y, 0.12, 0.04, tall, 0.05, trim, "");
    mesh.box(x, y + tall * 0.55, 0.12, 0.5, 0.04, 0.05, trim, "");
    mesh.box(x, y - 0.1, 0.12, 0.64, 0.1, 0.18, trim, "");
  }
  // A door that nobody can open.
  mesh.box(0, 0, 0.09, 0.95, 1.8, 0.06, { ...long("#4d3a34"), id: mesh.freshId() }, "n");
  mesh.box(0.3, 0.9, 0.13, 0.07, 0.07, 0.05, tone("#b58f45"), "");
  const lath: Look = { ...long("#8a6a48"), id: mesh.freshId() };
  for (const x of [-wide / 2 + 0.1, -half - 0.12, half + 0.12, wide / 2 - 0.1]) mesh.box(x, 0, -0.14, 0.1, high, 0.12, lath, "");
  for (const y of [0.3, low - 0.3, high - 0.3]) mesh.box(0, y, -0.14, wide, 0.1, 0.1, lath, "");
  for (const hand of [-1, 1]) mesh.bar([hand * (wide / 2 - 0.1), 0.4, -0.2], [hand * (half + 0.1), high - 0.4, -0.2], 0.035, lath, 4);
  return mesh;
}

function lane(set: Set_): void {
  const room = new Room(set, WEST);
  // A passage right through the row of the square: three metres of it, tiled, with one bulb.
  room.floor([3.8, 7.2], [-0.3, 3], 0.022, [0.7, 0.7], [stone("#7b8a82"), stone("#6c7c78")], 611);
  for (const side of [3.72, 7.28]) room.wall("forth", side, [0, 3], [0, 3], PLASTER);
  room.box(5.5, 2.92, 1.5, 3.8, 0.12, 3, tone("#3f5050"), "");
  room.put(hanging("#ffd9a0", 0.3), 5.5, 2.95, 1.5);
  room.lamp(5.5, 2.3, 1.5, "#ffd0a0", 1.3, 6, 0.4);

  room.floor([LANE.right, LANE.left], [3, 20], 0.012, [0.9, 0.62], [stone("#6d7b74"), stone("#7a857a"), stone("#65736f")], 612);
  room.floor([8.5, 11.4], [12.3, 15.7], 0.012, [0.9, 0.62], [stone("#6d7b74"), stone("#7a857a")], 613);
  // Right: the backs of the houses of the square, with pipes. Left: laths and canvas, for there is nothing behind.
  room.wall("forth", LANE.right - 0.15, [3, 20], [0, 7], BRICK);
  for (const forth of [5.2, 11.8, 18.2]) {
    room.box(LANE.right + 0.08, 0, forth, 0.12, 7, 0.12, tone("#3e565a"));
    for (const y of [1.2, 3.2, 5.2]) room.box(LANE.right + 0.08, y, forth, 0.2, 0.08, 0.2, tone("#597074"), "");
  }
  lived(room, "forth", LANE.right - 0.15, 1, [3, 20], 7, 672, { sill: 5.15, every: 3, awake: 0.5, size: [0.9, 1.2] });
  for (const [a, b] of [[3, 12.3], [15.7, 20]] as const) {
    room.wall("forth", LANE.left + 0.15, [a, b], [0, 7], { body: skin("#8d8a78", Skin.plaster), cap: long("#7a5a3a") });
    for (let forth = a + 0.4; forth < b; forth += 1.5) {
      room.box(LANE.left - 0.04, 0, forth, 0.1, 7, 0.12, WOOD, "");
      if (forth + 1.4 < b) room.mesh.bar([LANE.left - 0.06, 0.4, forth], [LANE.left - 0.06, 3.3, forth + 1.5], 0.035, WOOD, 4);
    }
    for (const y of [0.3, 3.4, 6.6]) room.box(LANE.left - 0.06, y, (a + b) / 2, 0.08, 0.12, b - a, WOOD, "");
  }
  for (const forth of [12.2, 15.8]) room.wall("side", forth, [8.5, 11.5], [0, 6], PLASTER);
  room.wall("forth", 11.5, [12.2, 15.8], [0, 6], PLASTER);
  // Behind the third front somebody has kept his brushes.
  room.box(10.9, 0, 12.9, 0.8, 0.8, 0.6, WOOD);
  room.put(pail("#3f9a8a"), 10.8, 0.8, 12.9); room.put(ladder(3.4), 11.1, 0, 15.1, -PI / 2);
  room.put(hanging("#ffc884", 0.8), 10, 5, 14);
  room.lamp(10, 3.7, 14, "#ffc070", 1.8, 7, 0.55);
  // Struts from the ground up to where the fronts stand.
  for (const { forth, hand } of FRONTS) {
    const side = hand > 0 ? LANE.left - 0.15 : LANE.right + 0.15;
    room.box(side - hand * 0.05, 0, forth - 1.95, 0.24, 0.2, 0.5, stone("#8c9a90"));
    room.box(side - hand * 0.05, 0, forth + 1.95, 0.24, 0.2, 0.5, stone("#8c9a90"));
    room.lamp(6, 4.4, forth, hand > 0 ? "#ffcf90" : "#a4ecd4", 1.15, 6.5);
  }
  // A line of bulbs leads on to the court.
  for (let forth = 4; forth < 19; forth += 2.5) {
    room.mesh.wire([[3.7, 5.6, forth], [6, 5, forth + 1.2], [8.4, 5.6, forth + 2.5]], 0.012, tone("#1b2a30"), 3);
    room.box(6, 4.86, forth + 1.2, 0.1, 0.14, 0.1, shine("#ffdca0", 2.4), "");
  }
  room.done();
}

function court(set: Set_): void {
  const room = new Room(set, WEST);
  const { left, right, from, to } = COURT;
  room.floor([right, left], [from, to], 0.012, [1.15, 1.15], [stone("#76837b"), stone("#6b7872"), stone("#828b7e")], 621, { bond: false });
  room.wall("side", from - 0.15, [right, LANE.right], [0, 5], PLASTER); room.wall("side", from - 0.15, [LANE.left, left], [0, 5], PLASTER);
  room.wall("forth", right - 0.15, [from, to], [0, 5], BRICK, [[23.4, 24.6, 1.4, 3], [29.2, 30.4, 1.4, 3]]);
  for (const [a, lit] of [[23.4, 0], [29.2, 1]] as const) room.window("forth", right - 0.15, [a, a + 1.2, 1.4, 3], lit ? shine("#ffbf72", 0.9) : tone("#22363c"), tone("#6d8a84"));
  room.wall("forth", left + 0.15, [from, to], [0, 5], BRICK);
  lived(room, "forth", left + 0.15, -1, [from, to], 5, 671, { sill: 1.6, every: 3.2, awake: 0.5 });
  // The back wall: limed again and again, in fields as wide as a brush, with humps where there once was something.
  room.wall("side", to + 0.15, [right - 0.3, left + 0.3], [0, 5], LIMED, [[LIME_DOOR.side - LIME_DOOR.half, LIME_DOOR.side + LIME_DOOR.half, 0, 2.6]]);
  const next = random(622);
  for (let i = 0; i < 46; i++) {
    const [u, y, w, h] = [right + 0.6 + next() * (left - right - 1.6), 0.4 + next() * 4.1, 0.5 + next() * 1.1, 0.24 + next() * 0.3];
    if (Math.abs(u - LIME_DOOR.side) < LIME_DOOR.half + w / 2 + 0.1 && y < 2.8) continue;
    room.box(u, y, to - 0.005, w, h, 0.02, { ...long("#c4c9ba", 0.86 + next() * 0.22), id: room.mesh.freshId() }, "n");
  }
  for (const { side, what } of HUMPS) {
    if (what === "eye") room.mesh.lathe(side, 0.9, to + 0.1, [[0.62, 0], [0.8, 0.5], [0.62, 1.15], [0, 1.3]], tone("#aab1a4"), 14);
    else {
      // A door that is only painted: he reads it from the lack of a shadow.
      room.box(side, 0, to - 0.01, 1.5, 2.3, 0.02, { ...long("#7f9a92"), id: room.mesh.freshId() }, "n");
      for (const [x, w] of [[-0.8, 0.1], [0.8, 0.1]] as const) room.box(side + x, 0, to - 0.015, w, 2.4, 0.03, tone("#5e776f"), "n");
      room.box(side, 2.3, to - 0.015, 1.7, 0.1, 0.03, tone("#5e776f"), "n");
      room.box(side + 0.5, 1.05, to - 0.03, 0.09, 0.09, 0.03, tone("#d9d2b8"), "n");
    }
  }
  room.box(LIME_DOOR.side, 2.62, to - 0.02, LIME_DOOR.half * 2 + 0.6, 0.24, 0.2, BEAM, "");
  // What it was limed with, and a tree in a tub that has got some of it.
  for (const [side, forth] of [[1.9, 33.2], [2.3, 32.6], [13.2, 33.4], [12.7, 21.2]] as const) room.put(pail("#d6dace"), side, 0, forth, next() * 6);
  room.put(ladder(3.8), 13.2, 0, 34.3, PI);
  room.box(1.7, 0, 27, 0.9, 0.5, 0.9, stone("#7e8a80"));
  room.mesh.bar([1.7, 0.4, 27], [1.8, 2.3, 27.1], 0.06, tone("#6a5a46"), 6);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    room.turned(1.8 + sin(a) * (0.25 + next() * 0.5), 1.9 + next() * 1, 27.1 + cos(a) * (0.25 + next() * 0.5), 0.5, 0.26, 0.4, a, { ...tone(i % 3 ? "#4d7a52" : "#b9c4a8"), skin: Skin.foliage });
  }
  room.put(hanging("#d8f4dc", 1), 5.4, 5.4, 31.4);
  room.mesh.bar([1, 5.4, 31.4], [14, 5.4, 31.4], 0.02, tone("#1b2a30"), 3);
  room.lamp(4.6, 3.9, 31.2, "#dcf2d8", 2.3, 9, 0.7);
  room.lamp(10.6, 3.6, 31.6, "#9fe6d0", 1.5, 8);
  room.lamp(4, 3, 23.6, "#ffc27a", 1.2, 7); room.lamp(11, 3.6, 23, "#a4ecd4", 1.1, 8);
  room.done();
}

/** A round stone vat, brim-full; its light comes out of the dye. */
function vat(color: string, seed: number): PaintMesh {
  const mesh = new PaintMesh();
  const { r, high } = VAT;
  const body = stone("#77817a", 0.9 + (seed % 3) * 0.06);
  mesh.lathe(0, 0, 0, [[r + 0.08, 0], [r + 0.02, 0.16], [r - 0.04, 0.2], [r - 0.02, high - 0.16], [r + 0.08, high - 0.12], [r + 0.08, high], [r - 0.14, high]], body, 20);
  mesh.lathe(0, high - 0.07, 0, [[r - 0.13, 0], [0, 0]], shine(color, 1.25), 20);
  // Rings of the last cloth that went in, and what has run over the rim.
  for (const [k, g] of [[0.72, 1.9], [0.38, 2.3]] as const) mesh.lathe(0.1 * (seed % 3), high - 0.062, 0.08, [[r * k, 0], [r * k - 0.09, 0.004]], { ...shine(color, g), color: blend(hex(color), [1, 1, 1], 0.28) }, 18);
  const next = random(seed * 7 + 1);
  for (let i = 0; i < 6; i++) {
    const a = next() * PI * 2;
    const drop = 0.25 + next() * 0.45;
    mesh.turnedBox(sin(a) * (r + 0.05), high - 0.08 - drop, cos(a) * (r + 0.05), 0.1 + next() * 0.12, drop, 0.05, a, { ...shine(color, 0.5), id: mesh.freshId() });
  }
  return mesh;
}
/** A post with an arm, a wheel and its rope, over a vat. */
function hoist(high: number): PaintMesh {
  const mesh = new PaintMesh();
  const wood: Look = { ...BEAM, id: mesh.freshId() };
  const out = VAT.r + 0.45;
  mesh.box(0, 0, out, 0.22, high + 0.5, 0.22, wood);
  mesh.box(0, high + 0.42, out / 2 - 0.2, 0.18, 0.18, out + 0.8, wood, "");
  mesh.bar([0, high - 0.6, out], [0, high + 0.44, out - 1.1], 0.06, wood, 5);
  mesh.box(0, high + 0.24, 0, 0.1, 0.24, 0.24, tone("#5b6f70"), "");
  mesh.box(0.16, 1, out, 0.16, 0.34, 0.34, tone("#5b6f70"), "");
  return mesh;
}

function dyers(set: Set_): void {
  const room = new Room(set, WEST);
  const tall = 4.5 - DEEP;
  // The ramp down between two walls, and the yard: wet paving with a gutter along its middle.
  room.floor([2.3, 5.7], [34.5, 43], [0.01, DEEP + 0.01], [0.85, 0.42], [stone("#7d8a80"), stone("#6b7a74")], 631);
  for (const side of [2.15, 5.85]) room.wall("forth", side, [34.8, 43], [DEEP, 4.5], BRICK);
  // The neighbours look down on the ramp and over the rim.
  lived(room, "forth", 2.15, 1, [35, 42.8], 4.5, 661, { sill: 1.3, every: 2.6, awake: 0.5 });
  lived(room, "forth", 5.85, -1, [35, 42.8], 4.5, 662, { sill: 1.3, every: 2.6, awake: 0.5 });
  lived(room, "side", 42.85, 1, [-11, 2], 4.5, 663, { sill: 2.75, every: 3.2, awake: 0.35 });
  lived(room, "side", 65.15, -1, [-11, 11], 4.5, 664, { sill: 2.75, every: 3.2, awake: 0.35 });
  lived(room, "forth", 11.15, -1, [43.4, 64.6], 4.5, 665, { sill: 2.75, every: 3.4, awake: 0.35 });
  room.floor([-11, 11], [43, 65], DEEP + 0.012, [1.1, 1.1], [stone("#59696a"), stone("#64736f"), stone("#4e5f64")], 632, { bond: false, vary: 0.34 });
  for (let forth = 43.4; forth < 64.6; forth += 1.4) room.box(2, DEEP, forth, 0.34, 0.022, 1.3, stone("#33464c"), "b");
  const high: WallLook = { body: skin("#6b4540", Skin.brick), dado: [skin("#3d5558", Skin.plaster), 1.1], cap: stone("#87948c") };
  room.wall("side", 42.85, [-11.3, 2.3], [DEEP, 4.5], high, [[-8, -6.4, 0.6, 2.6], [-3, -1.4, 0.6, 2.6]]);
  room.wall("side", 42.85, [5.7, 11.3], [DEEP, 4.5], high);
  room.wall("side", 65.15, [-11.3, 11.3], [DEEP, 4.5], high, [[-8.6, -7, 0.6, 2.6], [-1, 0.6, 0.6, 2.6], [6.4, 8, 0.6, 2.6]]);
  room.wall("forth", 11.15, [43, 65], [DEEP, 4.5], high, [[48, 49.6, 0.6, 2.6], [57, 58.6, 0.6, 2.6]]);
  for (const [axis, at, holes] of [["side", 42.85, [-8, -3]], ["side", 65.15, [-8.6, -1, 6.4]], ["forth", 11.15, [48, 57]]] as const) holes.forEach((a, i) => room.window(axis, at, [a, a + 1.6, 0.6, 2.6], i % 2 ? shine("#ffb765", 0.8) : tone("#22363c"), long("#5f7a70"), 3, 4));
  room.wall("forth", -11.15, [43, 65], [DEEP, 2.2], high, [[55.15, 58.85, DEEP, 2.2]]);
  // Brick piers carry the ground above, and between them hang tools and skeins.
  for (const forth of [45, 50.4, 55.8, 61.2]) room.box(10.8, DEEP, forth, 0.5, tall, 0.8, skin("#74504a", Skin.brick), "b");
  for (const side of [-9.6, -4.6, 3.4, 9.4]) room.box(side, DEEP, 64.8, 0.8, tall, 0.5, skin("#74504a", Skin.brick), "b");

  VATS.forEach(({ side, forth, id }) => {
    const color = DYES[id]!;
    room.put(vat(color, id), side, DEEP, forth, id);
    room.lamp(side, DEEP + 1.35, forth, color, 2.6, 5.6);
    const at = room.spot(side, DEEP + 1.1, forth);
    set.halos.push({ at, size: 1.5, color: scale(hex(color), 0.5) });
    // The dye lies on the wet ground round it.
    room.mesh.lathe(side, DEEP + 0.02, forth, [[VAT.r + 0.62, 0], [VAT.r + 0.05, 0.006]], { ...tone(color, 0.34) }, 18);
  });
  HOISTS.forEach(({ vat: i, high: up }) => room.put(hoist(up), VATS[i]!.side, DEEP, VATS[i]!.forth, i === 4 ? 0.6 : PI - 0.5));

  // Dyed cloth over beams high above, storey over storey, all the way to the second ramp.
  const next = random(633);
  for (const [forth, y] of [[44.6, 1.2], [49.4, 2], [53.4, 3], [58.6, 1.8], [62.8, 2.8]] as const) {
    room.box(0, y, forth, 22, 0.14, 0.14, BEAM, "");
    for (let side = -9.6; side < 10; side += 1.9) {
      if (next() < 0.3) continue;
      const [w, drop, color] = [0.8 + next() * 0.7, 0.9 + next() * 1.5, DYES[Math.floor(next() * DYES.length)]!];
      const cloth: Look = { ...long(color, 0.55 + next() * 0.3), id: room.mesh.freshId(), sway: ([, py]) => (y - py) * 0.03 };
      const waves = 4;
      for (let k = 0; k < waves; k++) {
        const [a, b] = [side - w / 2 + (w * k) / waves, side - w / 2 + (w * (k + 1)) / waves];
        const [p, q] = [0.06 * (k % 2 ? 1 : -1), 0.06 * (k % 2 ? -1 : 1)];
        room.mesh.twoSided([a, y - drop + next() * 0.1, forth + p], [b, y - drop + next() * 0.1, forth + q], [b, y + 0.1, forth + q * 0.4], [a, y + 0.1, forth + p * 0.4], cloth);
      }
    }
  }
  // Sacks, jars of powder, a bench with a scale.
  for (const [side, forth, turn] of [[-10.3, 45.4, 0.4], [-10.4, 51, 1.2], [10.2, 53.2, 0.2], [-5, 64.3, 0], [5.8, 64.2, 0.6]] as const) for (let i = 0; i < 3; i++) {
    room.mesh.lathe(side + sin(turn + i * 2.1) * 0.42, DEEP, forth + cos(turn + i * 2.1) * 0.42, [[0.28, 0], [0.38, 0.24], [0.3, 0.62], [0.16, 0.7]], tone("#8a7657", 0.8 + i * 0.1), 9);
    room.mesh.lathe(side + sin(turn + i * 2.1) * 0.42, DEEP + 0.66, forth + cos(turn + i * 2.1) * 0.42, [[0.2, 0], [0, 0.12]], tone(DYES[(i * 3 + Math.round(forth)) % 12]!), 9);
  }
  room.box(-10.2, DEEP, 62, 0.8, 0.8, 2.2, WOOD);
  for (let i = 0; i < 6; i++) room.put(jar(DYES[i * 2 % 12]!, 0.9, 0.3 + (i % 3) * 0.08), -10.2 + (i % 2) * 0.3, DEEP + 0.8, 61.2 + i * 0.32);
  for (const [side, forth] of [[-10.2, 47.2], [9.9, 63.4]] as const) for (let i = 0; i < 5; i++) room.mesh.bar([side, DEEP, forth + i * 0.2], [side + Math.sign(side) * 0.6, DEEP + 2.6, forth + i * 0.24], 0.03, WOOD, 4);

  // The second ramp, up into the light of a lamp.
  const slope = (side: number): number => DEEP + ((-11 - side) / 8.5) * -DEEP;
  room.mesh.quad([-19.5, slope(-19.5), 58.7], [-11, slope(-11), 58.7], [-11, slope(-11), 55.3], [-19.5, slope(-19.5), 55.3], stone("#39474a"), [0, 1, 0]);
  for (let i = 0; i < 17; i++) {
    const [a, b] = [-11 - i * 0.5, -11 - (i + 1) * 0.5];
    for (let k = 0; k < 4; k++) {
      const [p, q] = [55.32 + k * 0.84, 55.32 + (k + 1) * 0.84 - 0.03];
      room.mesh.quad([b + 0.02, slope(b) + 0.012, q], [a, slope(a) + 0.012, q], [a, slope(a) + 0.012, p], [b + 0.02, slope(b) + 0.012, p], { ...stone("#7d8a80", 0.82 + next() * 0.3), id: room.mesh.freshId() }, [0, 1, 0]);
    }
  }
  for (const forth of [55.15, 58.85]) room.wall("side", forth, [-19.5, -11.3], [DEEP, 2.2], BRICK);
  lived(room, "side", 55.15, 1, [-19.3, -11.5], 2.2, 666, { sill: 0.75, every: 2.6, awake: 0.6, size: [0.8, 1] });
  lived(room, "side", 58.85, -1, [-19.3, -11.5], 2.2, 667, { sill: 0.75, every: 2.6, awake: 0.6, size: [0.8, 1] });
  room.box(-19.2, 0, 59.4, 0.14, 3.6, 0.14, tone("#2c4048"));
  room.put(hanging("#ffd9a0", 0.3), -18.8, 3.7, 59.2);
  room.lamp(-18.6, 3, 58.4, "#ffc884", 2.4, 9, 0.8);
  room.lamp(4, 0.4, 39, "#8fe0cc", 1.2, 7);
  room.done({ least: 0.9, area: 1 });
}

/** Half of a room without its house: wallpaper up to where it is torn off. */
function paper(room: Room, along: "side" | "forth", at: number, from: number, to: number, y: number, tall: number, color: string, facing: 1 | -1, seed: number): void {
  const next = random(seed);
  const wide = 0.62;
  for (let u = from; u < to - 0.1; u += wide) {
    const high = tall * (0.45 + next() * 0.55);
    const w = Math.min(wide, to - u);
    const look: Look = { ...long(color, 0.86 + next() * 0.24), id: room.mesh.freshId() };
    if (along === "side") room.box(u + w / 2, y, at + facing * 0.17, w - 0.01, high, 0.02, look, "");
    else room.box(at + facing * 0.17, y, u + w / 2, 0.02, high, w - 0.01, look, "");
  }
}

function lot(set: Set_): void {
  const room = new Room(set, WEST);
  const { left, right, from, to } = LOT;
  // Bare earth and old slabs; along the white the ground is canvas, which the painter of the street does.
  room.floor([right, left], [from, to], 0.008, [1.7, 1.3], [stone("#6e7568"), stone("#7b7d6c"), stone("#646f6a")], 641, { vary: 0.36, gap: 0.03 });
  room.wall("forth", left + 0.15, [from, to], [0, 5], BRICK, [[55.15, 58.85, 0, 5]]);
  room.wall("side", to + 0.15, [right - 0.2, left + 0.3], [0, 5], BRICK); room.wall("forth", right - 0.15, [from, to], [0, 5], BRICK);
  room.wall("side", from, [HOUSE.left, left + 0.3], [0, 5], PLASTER);
  lived(room, "forth", left + 0.15, -1, [from, to], 5, 668, { sill: 1.7, every: 3, awake: 0.45, leaves: [[54.8, 59.2]] });
  lived(room, "forth", right - 0.15, 1, [from, to], 5, 669, { sill: 1.7, every: 3, awake: 0.45 });
  lived(room, "side", to + 0.15, -1, [right, left], 5, 670, { sill: 3.45, every: 3.4, awake: 0.4, size: [0.95, 1.1] });
  // On the back wall one sees the rooms that were here: three colours of wallpaper, and the zigzag of a stair.
  paper(room, "side", to + 0.15, -38, -33.4, 0.4, 2.6, "#a06a62", -1, 642); paper(room, "side", to + 0.15, -33, -27.6, 0.4, 2.6, "#6f9a92", -1, 643); paper(room, "side", to + 0.15, -27.2, -22, 0.4, 2.6, "#b39a62", -1, 644);
  room.box(-30, 3.2, to - 0.02, 16.5, 0.16, 0.1, long("#5a4636"), "");
  for (let i = 0; i < 9; i++) room.box(-26 + i * 0.36, 3.4 + i * 0.17, to - 0.02, 0.36, 0.1, 0.06, tone("#8f8f7c"), "");

  // The stump of a wall: behind it stands the peg.
  room.put(((): PaintMesh => {
    const mesh = new PaintMesh();
    const next = random(645);
    for (let k = 0; k < 5; k++) for (let i = 0; i < 6; i++) if (k < 3 || next() > 0.4) mesh.box(0, k * 0.22, -STUMP.hd + 0.22 + i * 0.43 + (k % 2) * 0.1, STUMP.hw * 2, 0.21, 0.41, { ...skin("#7d4d42", Skin.brick, 0.8 + next() * 0.4), id: mesh.freshId() }, k ? "b" : "");
    return mesh;
  })(), STUMP.side, 0, STUMP.forth, STUMP.askew);
  peg(room, PEG_1.side, 0, PEG_1.forth);

  // A porch without a house: four posts, a small roof of tiles, a mat and one lamp.
  const { side, forth, hw, hd, high } = PORCH;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    room.mesh.bar([side + a * (hw - 0.12), 0, forth + b * (hd - 0.12)], [side + a * (hw - 0.12), high, forth + b * (hd - 0.12)], 0.09, WOOD, 7);
    room.box(side + a * (hw - 0.12), 0, forth + b * (hd - 0.12), 0.34, 0.16, 0.34, stone("#8d9a8e"));
  }
  room.box(side, high, forth, hw * 2, 0.16, hd * 2, BEAM, "");
  for (let i = 0; i < 6; i++) for (const hand of [1, -1]) {
    const [y0, y1] = [high + 0.16, high + 0.62];
    const [a, b] = [side - hw - 0.15 + (i * (hw * 2 + 0.3)) / 6, side - hw - 0.15 + ((i + 1) * (hw * 2 + 0.3)) / 6 - 0.02];
    const [near, ridge] = [forth + hand * (hd + 0.2), forth];
    const look: Look = { ...skin("#8a4f40", Skin.stone, 0.82 + ((i * 5) % 4) * 0.1), id: room.mesh.freshId() };
    if (hand > 0) room.mesh.quad([a, y0, near], [b, y0, near], [b, y1, ridge], [a, y1, ridge], look);
    else room.mesh.quad([b, y0, near], [a, y0, near], [a, y1, ridge], [b, y1, ridge], look);
  }
  room.box(side, 0.01, forth, 1.5, 0.02, 1.1, tone("#7c5470"), "b");
  room.put(hanging("#ffcf8a", 0.35), side, high, forth);
  room.lamp(side, 2, forth, "#ffc070", 2.4, 8, 0.7);
  // What was carried out of the house, and never fetched.
  room.box(-22, 0, 66.6, 1.9, 0.5, 0.9, tone("#7a4a52")); room.box(-22, 0.5, 67, 1.9, 0.5, 0.24, tone("#7a4a52"), "");
  room.box(-24.6, 0, 67.4, 0.9, 1.9, 0.5, long("#6a4a34")); room.box(-27.2, 0, 67.8, 0.7, 0.75, 0.7, WOOD);
  room.put(pail("#c0584a"), -38.6, 0, 50.6); room.put(ladder(3), -39.6, 0, 65, PI / 2);
  room.lamp(-30, 5.6, 58, "#a8cdd8", 1.7, 14); room.lamp(-24, 4, 64, "#8fd8c8", 1.2, 9); room.lamp(-34, 4.5, 52, "#b8d4d0", 1.2, 9);
  room.done();
}
/** An iron peg with a ring, and a stone it is driven in beside. */
export function peg(room: Room, side: number, y: number, forth: number): void {
  room.mesh.lathe(side, y, forth, [[0.34, 0], [0.3, 0.09], [0, 0.11]], stone("#8a948a"), 10);
}

/** The plan of the house on the ground, and all of it that never went away. */
function house(set: Set_): void {
  const room = new Room(set, WEST);
  const { left, right, from, to } = HOUSE;
  // Tiles as they lay in its rooms: hall, kitchen, the room at the front.
  room.floor([right, -33.6], [from, to], 0.012, [0.6, 0.6], [stone("#8b8574"), stone("#6d6f68")], 651, { bond: false, vary: 0.2 });
  room.floor([-33.6, -27], [from, to], 0.012, [0.6, 0.6], [stone("#6f8a86"), stone("#8f9a8c")], 652, { bond: false, vary: 0.2 });
  room.boards([-27, left], [from, to], 0.012, "#7a5a40", 653);
  // Its walls as somebody has drawn them: a hand's breadth wide, with gaps for the doors.
  const chalk = tone("#d9ddd0");
  for (const [a, b] of [[31.2, 35], [36.4, 43], [44.4, 48.8]] as const) for (const side of [-33.6, -27]) room.box(side, 0.012, (a + b) / 2, 0.1, 0.01, b - a, chalk, "b");
  for (const [a, b] of [[-38.8, -35], [-33.4, -29], [-27.8, -22.2]] as const) room.box((a + b) / 2, 0.012, 40.4, b - a, 0.01, 0.1, chalk, "b");
  room.wall("forth", right - 0.15, [from, to], [0, 3.4], BRICK); room.wall("forth", left + 0.15, [from, to], [0, 3.4], BRICK); room.wall("side", from - 0.15, [right - 0.3, left + 0.3], [0, 3.4], BRICK, [[-31.2, -29.6, 1.1, 2.6]]);
  room.window("side", from - 0.15, [-31.2, -29.6, 1.1, 2.6], shine("#ffb765", 0.7), long("#5f7a70"));
  paper(room, "forth", right - 0.15, 32, 40, 0.1, 2.9, "#6f9a92", 1, 654); paper(room, "forth", left + 0.15, 33, 47, 0.1, 2.9, "#a8806a", -1, 655);
  // A table is still laid below; nobody has eaten.
  room.box(-24.4, 0.72, 36.4, 1.7, 0.08, 1, WOOD, ""); for (const [a, b] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]] as const) room.box(-24.4 + a, 0, 36.4 + b, 0.08, 0.72, 0.08, WOOD);
  for (const a of [-0.45, 0.45]) room.mesh.lathe(-24.4 + a, 0.8, 36.4, [[0.16, 0], [0.2, 0.03], [0, 0.03]], tone("#c8cfc4"), 10);
  room.lamp(-24.6, 2.4, 36.6, "#ffb765", 1.8, 7); room.lamp(-36, 2.8, 45, "#a9d4d8", 1.3, 8); room.lamp(-30, 2.4, 44, "#9fd8cc", 1.2, 8);

  // The first floor by its own light, and the second open to the sky.
  room.lamp(-35.6, FIRST + 2, 33, "#ffb765", 2.6, 8, 0.6); room.lamp(-26, FIRST + 2.2, 35, "#e8d2a0", 1.4, 8);
  room.lamp(-30, SECOND + 2.8, 41, "#a8cdd8", 1.7, 11); room.lamp(-24.6, SECOND + 2, 46, "#a0e4d0", 1.2, 6);
  room.done();
}

const RAIL: WallLook = { body: skin("#5f6f70", Skin.plaster), cap: stone("#94a298") };
/** The long gallery of wet paint; three pieces of its floor are the show's. */
function gallery(set: Set_, stays: (side: number, forth: number) => boolean): void {
  const room = new Room(set, WEST);
  const { left, right, from, to } = GALLERY;
  const next = random(661);
  // Broad strokes of a wet brush for a floor, thick and shining.
  const paints = ["#3f7f86", "#4c5f98", "#7d5a86", "#4c8a72"] as const;
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) {
    const [s0, f0] = [right + (c * (left - right)) / 3, from + (r * (to - from)) / 3];
    if (!stays(s0 + 2.3, f0 + 3)) continue;
    wet(room, [s0, s0 + (left - right) / 3], [f0, f0 + 6], SECOND, paints, next);
  }
  // Below it stands the empty shell of the house: walls with holes for windows.
  const shell: WallLook = { body: skin("#6b4540", Skin.brick) };
  const holes = [15, 19.6, 24.2, 28].map((a) => [a, a + 1.5, 3.6, 5.6] as const);
  room.wall("forth", right - 0.1, [from, to], [0, SECOND - 0.3], shell, holes); room.wall("forth", left + 0.1, [from, to], [0, SECOND - 0.3], shell, holes);
  room.wall("side", from - 0.05, [right, left], [0, SECOND - 0.3], shell, [[-31, -29, 0, 2.6]]);
  for (const side of [right - 0.1, left + 0.1]) room.wall("forth", side, [from, to], [SECOND - 0.3, SECOND + 1], RAIL);
  room.wall("side", from - 0.05, [right, BALCONY.right], [SECOND - 0.3, SECOND + 1], RAIL); room.wall("side", from - 0.05, [BALCONY.left, left], [SECOND - 0.3, SECOND + 1], RAIL);
  room.floor([right, left], [from, to], 0.004, [2, 2], [stone("#3c4a4c"), stone("#465252")], 662);
  // Posts with nothing on them, and the ropes on which the cans hang.
  for (const forth of [16, 22, 28]) {
    for (const side of [right + 0.1, left - 0.1]) room.box(side, SECOND, forth, 0.16, 3.7, 0.16, BEAM);
    room.box((left + right) / 2, SECOND + 3.6, forth, left - right, 0.12, 0.12, BEAM, "");
  }
  for (const [side, forth, color] of [[-36.4, 14, "#4c5f98"], [-23.6, 30, "#4c8a72"], [-23.7, 24.6, "#7d5a86"]] as const) room.put(pail(color), side, SECOND, forth);
  room.put(ladder(2.4), -36.6, SECOND, 24.4, PI / 2);
  room.lamp(-30, SECOND + 3.2, 28, "#a8cdd8", 1.7, 10); room.lamp(-33.4, SECOND + 2.6, 20, "#9fe6d0", 1.5, 9, 0.5); room.lamp(-26, SECOND + 2.6, 16, "#ffc884", 1.8, 9, 0.6);

  // The balcony, the empty windows, and boards down to the square.
  room.boards([BALCONY.right, BALCONY.left], [BALCONY.from - 0.05, BALCONY.to], SECOND + 0.01, "#7d5c40", 663);
  room.box(-30, SECOND - 0.3, 8.1, 5, 0.26, 9.9, BEAM, "");
  for (const [side, a, b] of [[BALCONY.right - 0.1, 3.2, 13], [BALCONY.left + 0.1, 7.1, 13]] as const) {
    for (let forth = a + 0.1; forth <= b; forth += 0.42) room.box(side, SECOND, forth, 0.05, 0.95, 0.05, tone("#3f5a5c"), "");
    room.box(side, SECOND + 0.95, (a + b) / 2, 0.12, 0.08, b - a, WOOD, "");
  }
  for (const [side, forth] of [[-32.2, 4], [-32.2, 12], [-27.8, 12]] as const) room.box(side, 0, forth, 0.3, SECOND - 0.3, 0.3, BEAM);
  room.lamp(-30, SECOND + 2.2, 6, "#ffc884", 1.6, 8, 0.5);
  const { from: f0, to: f1, top, middle, foot } = CATWALK;
  const planks = (a: number, b: number, y0: number, y1: number): void => {
    const count = Math.round(Math.abs(b - a) / 0.3);
    for (let i = 0; i < count; i++) {
      const [p, q, y, z] = [a + ((b - a) * i) / count, a + ((b - a) * (i + 0.93)) / count, y0 + ((y1 - y0) * i) / count, y0 + ((y1 - y0) * (i + 1)) / count];
      const look: Look = { ...long("#8a6646", 0.8 + next() * 0.34), id: room.mesh.freshId() };
      room.mesh.quad([p, y, f1], [q, z, f1], [q, z, f0], [p, y, f0], look, [0, 1, 0]);
      room.mesh.quad([p, y - 0.09, f0], [q, z - 0.09, f0], [q, z - 0.09, f1], [p, y - 0.09, f1], { ...look, color: scale(look.color, 0.5) }, [0, -1, 0]);
      room.mesh.quad([p, y - 0.09, f1], [q, z - 0.09, f1], [q, z, f1], [p, y, f1], look);
      if (i % 5 === 0) for (const forth of [f0 + 0.1, f1 - 0.1]) {
        room.box(p + 0.1, 0, forth, 0.12, y, 0.12, BEAM);
        room.box(p + 0.1, y, forth, 0.07, 0.95, 0.07, WOOD);
      }
      if (i % 5 === 0 && i + 5 <= count) for (const forth of [f0 + 0.1, f1 - 0.1]) {
        const far = y0 + ((y1 - y0) * (i + 5)) / count;
        room.mesh.bar([p + 0.1, y + 0.92, forth], [a + ((b - a) * (i + 5)) / count + 0.1, far + 0.92, forth], 0.04, WOOD, 4);
      }
    }
  };
  planks(top, middle[0], SECOND + 0.01, FIRST + 0.01); planks(middle[0], middle[1], FIRST + 0.01, FIRST + 0.01); planks(middle[1], foot, FIRST + 0.01, 0.02);
  room.lamp(-19.5, FIRST + 2.4, 5.1, "#ffd9a0", 1.8, 7, 0.6); room.lamp(-12.6, 3, 5.1, "#9fe6d0", 1.2, 7);
  // Through the row of the square again.
  room.floor([-10.2, -6.8], [-0.3, 7], 0.022, [0.7, 0.7], [stone("#7b8a82"), stone("#6c7c78")], 664);
  room.wall("forth", -6.7, [0, 7.1], [0, 7], PLASTER); room.wall("forth", -10.28, [0, 3], [0, 3], PLASTER);
  room.box(-8.5, 2.92, 1.5, 3.8, 0.12, 3, tone("#3f5050"), "");
  room.put(hanging("#ffd9a0", 0.3), -8.5, 2.95, 1.5);
  room.lamp(-8.5, 2.3, 1.6, "#ffd0a0", 1.4, 6, 0.4);
  peg(room, PEG_2.side, FIRST, PEG_2.forth);
  room.done();
}
/** A piece of floor made of nothing but paint: overlapping strokes, each with a ridge along its edge. */
export function wet(room: Room, [s0, s1]: readonly [number, number], [f0, f1]: readonly [number, number], y: number, paints: readonly string[], next: () => number): void {
  room.box((s0 + s1) / 2, y - 0.16, (f0 + f1) / 2, s1 - s0, 0.155, f1 - f0, long("#2f4c56"), "");
  const count = Math.round((f1 - f0) / 0.42);
  for (let i = 0; i < count; i++) {
    const [a, b] = [f0 + ((f1 - f0) * i) / count, f0 + ((f1 - f0) * (i + 1)) / count];
    let side = s0;
    while (side < s1 - 0.05) {
      const end = Math.min(s1, side + 0.9 + next() * 2);
      const look: Look = { color: scale(hex(paints[Math.floor(next() * paints.length)]!), 0.72 + next() * 0.4), map: FINE_STROKES, id: room.mesh.freshId() };
      const lift = 0.004 + next() * 0.008;
      room.mesh.quad([side, y + lift, b], [end, y + lift, b], [end, y + lift, a], [side, y + lift, a], look, [0, 1, 0]);
      room.mesh.quad([side, y + lift, b], [end, y + lift, b], [end, y + 0.03, b - 0.05], [side, y + 0.03, b - 0.05], { ...look, color: blend(look.color, [1, 1, 1], 0.24) }, [0, 1, 0]);
      side = end;
    }
  }
}

/** Washing over the lot and the lane, so that the sky is not empty. */
function lines(set: Set_): void {
  const room = new Room(set, WEST);
  const next = random(671);
  for (const [a, b] of [[[3.6, 6.4, 8], [8.4, 6.2, 9]], [[1, 4.7, 26], [14, 4.8, 24.6]]] as const) laundry(room.mesh, a as unknown as Vec3, b as unknown as Vec3, 1, next);
  room.done({ least: 0.3, area: 0.12 });
}

export function westSet(set: Set_, stays: (side: number, forth: number) => boolean): void {
  lane(set); court(set); dyers(set); lot(set); house(set); gallery(set, stays); lines(set);
}
