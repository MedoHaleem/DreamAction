import { blend, FINE_STROKES, hex, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Creature, Moment, Part, Rig } from "../../arena/creatures/rig";
import { cover, curve, egg, type Field, grid, limb, melt, open, skin, strand } from "../creatures/sculpt";

/**
 * Counting Sheep: a sheep of cloud, 0.95 m high, and the great ram that goes before the endless flock. Wool is a crowd of balls that melt
 * into each other; face and legs are dark, as in the picture on the card. They gallop: both fore legs, then both hind legs, and a leap between.
 */

const WOOL = hex("#f2e6c4");
const SHADE = hex("#4a5a96");
const FACE = hex("#2a2f52");
const HORN = hex("#e0ab48");
const GOLD = hex("#ffd36a");
const TAU = Math.PI * 2;

const BODY = { y: 0.6, z: 0, wide: 0.235, high: 0.225, long: 0.37 } as const;
/** Metres of ground to one leap. */
export const STRIDE_OF = 1.9;

const LEGS = { foreL: [0.13, 0.42, 0.24], foreR: [-0.13, 0.42, 0.24], hindL: [0.13, 0.42, -0.26], hindR: [-0.13, 0.42, -0.26] } as const satisfies Record<string, Vec3>;
const bones = [
  { name: "body", at: [0, BODY.y, 0] as Vec3 },
  { name: "head", parent: "body", at: [0, 0.74, 0.36] as Vec3 },
  { name: "earL", parent: "head", at: [0.1, 0.86, 0.46] as Vec3 },
  { name: "earR", parent: "head", at: [-0.1, 0.86, 0.46] as Vec3 },
  { name: "tail", parent: "body", at: [0, 0.66, -0.42] as Vec3 },
  ...Object.entries(LEGS).map(([name, at]) => ({ name, parent: "body", at: at as Vec3 })),
];

/** Balls of wool, evenly strewn over an egg. */
function woolly(balls: readonly (readonly [number, number, number, number])[], core: Field): Field {
  return (x, y, z) => {
    let far = core(x, y, z);
    for (const [bx, by, bz, r] of balls) far = melt(far, Math.hypot(Math.abs(x) - bx, y - by, z - bz) - r, 0.03);
    return far;
  };
}
const strewn = (n: number, [cx, cy, cz]: Vec3, [rx, ry, rz]: Vec3, r: number, seed: number): [number, number, number, number][] =>
  Array.from({ length: n }, (_, i): [number, number, number, number] => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const flat = Math.sqrt(1 - y * y);
    const a = i * 2.39996 + seed;
    return [cx + Math.cos(a) * flat * rx, cy + y * ry, cz + Math.sin(a) * flat * rz, r * (0.82 + 0.36 * Math.abs(Math.sin(i * 12.9 + seed)))];
  }).filter(([x]) => x > -0.015).map(([x, ...rest]) => [Math.max(0, x), ...rest]);
/** Cream where it is open, blue in its folds, and lit a little by itself, for it is a cloud. */
const wool = (field: Field) => (p: Vec3, n: Vec3): Rgb => scale(blend(SHADE, WOOL, Math.min(1, Math.max(0, open(field, p, n, 0.13) * 1.5 - 0.42) + 0.16 * Math.max(0, n[1]))), 0.7);

function fleece(part: PaintMesh, field: Field, [x, y0, y1, z0, z1]: readonly [number, number, number, number, number], gap: number): void {
  cover(part, skin(field, grid(gap / 2, x, () => gap), grid(y0, y1, () => gap), grid(z0, z1, () => gap)), wool(field));
}

function parts(ram: boolean): Part[] {
  const list: Part[] = [];
  const piece = (bone: string, lit: Part["lit"] = "sculpt"): PaintMesh => {
    const mesh = new PaintMesh();
    list.push({ bone, lit, mesh });
    return mesh;
  };
  const core: Field = (x, y, z) => egg(x, y, z, 0, BODY.y, BODY.z, BODY.wide, BODY.high, BODY.long);
  const coat = woolly(strewn(62, [0, BODY.y, 0], [BODY.wide, BODY.high, BODY.long], 0.088, 0.4), core);
  fleece(piece("body"), coat, [0.4, 0.22, 0.98, -0.56, 0.56], 0.042);
  const stub = woolly(strewn(9, [0, 0.66, -0.47], [0.05, 0.06, 0.05], 0.045, 1), (x, y, z) => egg(x, y, z, 0, 0.66, -0.47, 0.06, 0.07, 0.06));
  fleece(piece("tail"), stub, [0.16, 0.5, 0.82, -0.62, -0.33], 0.032);

  // The face: a long dark egg with a blunt nose, and a cap of wool on top.
  const face: Field = (x, y, z) => melt(limb(x, y, z, [0, 0.83, 0.43], [0, 0.68, 0.62], 0.088, 0.054), egg(x, y, z, 0, 0.84, 0.44, 0.092, 0.1, 0.1), 0.05);
  const head = piece("head");
  cover(head, skin(face, grid(0.012, 0.15, () => 0.024), grid(0.58, 0.98, () => 0.024), grid(0.3, 0.72, () => 0.024)), (p) => blend(FACE, scale(FACE, 0.5), Math.max(0, (p[2] - 0.6) * 9)));
  const cap = woolly(strewn(14, [0, 0.94, 0.42], [0.075, 0.045, 0.08], 0.05, 2), (x, y, z) => egg(x, y, z, 0, 0.93, 0.41, 0.085, 0.05, 0.085));
  fleece(head, cap, [0.17, 0.82, 1.08, 0.26, 0.58], 0.03);
  const eyes = piece("head", "plain");
  for (const side of [1, -1]) {
    eyes.lathe(side * 0.078, 0.8, 0.5, [[0, 0], [0.019, 0.015], [0.019, 0.026], [0, 0.041]], { color: GOLD, glow: 1.1, id: 7 }, 7);
    eyes.box(side * 0.094, 0.813, 0.512, 0.012, 0.012, 0.02, { color: hex("#0b0e22"), id: 8 }, "");
    const ear = piece(side > 0 ? "earL" : "earR", "plain");
    const at = (k: number, w: number): Vec3 => [side * (0.09 + 0.15 * k), 0.87 - 0.05 * k * k + w * 0.032 * Math.sin(Math.PI * (0.15 + 0.8 * k)), 0.45 - 0.02 * k];
    for (let i = 0; i < 4; i++) ear.twoSided(at(i / 4, -1), at((i + 1) / 4, -1), at((i + 1) / 4, 1), at(i / 4, 1), { color: scale(FACE, 1 + 0.2 * i), id: 9, map: FINE_STROKES });
  }
  for (const [name, [x, y, z]] of Object.entries(LEGS)) {
    const leg = piece(name, "plain");
    leg.lathe(x, 0.06, z, [[0.032, 0], [0.03, 0.14], [0.038, 0.17], [0.034, 0.2], [0.05, y - 0.06]], { color: FACE, id: 10, map: FINE_STROKES }, 7);
    leg.lathe(x, 0, z + 0.008, [[0.045, 0], [0.034, 0.065]], { color: scale(FACE, 0.45), id: 11, map: FINE_STROKES }, 7);
  }
  // A bell at the throat; the ram's is a great one.
  const [big, bell] = [ram ? 1.5 : 1, piece("head", "plain")];
  bell.lathe(0, 0.56 - 0.055 * big, 0.45, [[0, 0.012], [0.034, 0], [0.036, 0.012], [0.024, 0.045], [0.012, 0.06], [0, 0.063]].map(([r, h]) => [r! * big, h! * big] as const), { color: GOLD, glow: 0.7, id: 12, map: FINE_STROKES }, 9);
  if (!ram) return list;
  // Horns that wind once and a half round, ribbed and golden.
  for (const side of [1, -1]) {
    const line = curve(Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      const [a, r, thick] = [1.9 + u * 7.4, 0.2 * (1 - u * 0.62), 0.062 * (1 - u * 0.84)];
      return [side * (0.075 + 0.055 + 0.17 * u ** 1.1), 0.87 + Math.sin(a) * r, 0.36 + Math.cos(a) * r, thick, thick * 0.86];
    }), 4);
    strand(piece("head"), line, () => [side, 0, 0], (along) => scale(blend(HORN, hex("#7a4c1d"), 0.5 + 0.5 * Math.sin(along * 120)), 1.15), 8);
  }
  const mane = woolly(strewn(20, [0, 0.72, 0.27], [0.21, 0.2, 0.1], 0.08, 3), (x, y, z) => egg(x, y, z, 0, 0.72, 0.27, 0.2, 0.2, 0.11));
  fleece(piece("body"), mane, [0.36, 0.42, 1.04, 0.06, 0.5], 0.042);
  return list;
}

/** One leap to every `STRIDE_OF` metres: it pushes off behind, flies, and lands on its fore legs. */
function pose(rig: Rig, _act: string, _t: number, { way, time, seed }: Moment): void {
  const u = (((way / STRIDE_OF + seed * 0.37) % 1) + 1) % 1;
  const leap = Math.max(0, Math.sin(u * TAU));
  const pitch = -Math.cos(u * TAU) * 0.2;
  rig.move("body", 0, 0.24 * leap - 0.035 * Math.max(0, -Math.sin(u * TAU)), 0).turn("body", pitch, 0, 0.03 * Math.sin(time * 5 + seed));
  rig.turn("head", -pitch * 0.8 + 0.1 * Math.sin(u * TAU + 0.6), 0.06 * Math.sin(time * 2 + seed));
  const swing = Math.cos(u * TAU);
  for (const [name, side] of [["foreL", 0], ["foreR", 0.35], ["hindL", 0.1], ["hindR", 0.45]] as const) {
    const fore = name.startsWith("fore");
    const reach = Math.cos(u * TAU - side);
    // In the air all four are stretched out: fore legs ahead, hind legs behind.
    rig.turn(name, (fore ? -1 : 1) * (0.72 * leap + 0.3) * (0.6 + 0.4 * Math.abs(reach)) + swing * (fore ? 0.35 : -0.35) - pitch * 0.5);
  }
  for (const [name, side] of [["earL", 1], ["earR", -1]] as const) rig.turn(name, 0, 0, side * (0.5 * leap - 0.25));
  rig.turn("tail", 0, 0.35 * Math.sin(time * 14 + seed), 0);
}

const creatureOf = (name: string, ram: boolean): Creature => ({
  name, height: ram ? 1.12 : 1.02, shadow: 0.4, bones, parts: () => parts(ram), acts: { run: { seconds: 1, loops: true } }, pose, glow: () => ({ weak: 1, threat: 1, gone: 0 }), rim: 0.5,
});
export const sheep = creatureOf("sheep", false);
export const ram = creatureOf("ram", true);
/** How much greater the ram is than a sheep of its build. */
export const RAM_SIZE = 1.75;
