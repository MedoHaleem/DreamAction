import { blend, cross, FINE_STROKES, hex, type Look, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet } from "./models";

/** What the third cards put into the world. Metres; everything looks along +z, and what stands has the ground at y = 0. */

const TAU = Math.PI * 2;
const GOLD = hex("#e8b347");
const DEEP = hex("#a8691f");
const PALE = hex("#fff0b8");
const CREAM = hex("#f7e8c4");
const PAPER = hex("#f2cf7a");
const BRASS = hex("#b98a3c");
const WOOD = hex("#7a4a26");
const NAVY = hex("#2c4684");
const TEAL = hex("#56cfcf");
const ROSE = hex("#ffb3a0");
const PLUM = hex("#6b3358");
const shine = (color: Rgb, glow: number, id: number): Look => ({ color, glow, id, map: FINE_STROKES });

/** Three corners that look away from `from`, whichever way round they come. */
function face(mesh: PaintMesh, a: Vec3, b: Vec3, c: Vec3, from: Vec3, look: Look): void {
  const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
  const out = n[0] * (a[0] + b[0] + c[0] - 3 * from[0]) + n[1] * (a[1] + b[1] + c[1] - 3 * from[1]) + n[2] * (a[2] + b[2] + c[2] - 3 * from[2]);
  if (out >= 0) mesh.tri(a, b, c, n, n, n, look);
  else mesh.tri(a, c, b, [-n[0], -n[1], -n[2]], [-n[0], -n[1], -n[2]], [-n[0], -n[1], -n[2]], look);
}
/** A profile of [radius, z] pairs turned about the z axis, for what faces us. */
function spun(mesh: PaintMesh, profile: readonly (readonly [number, number])[], look: (i: number, s: number) => Look, from: Vec3, sides = 32, wide = 1): void {
  for (let i = 0; i < profile.length - 1; i++) for (let s = 0; s < sides; s++) {
    const at = (j: number, k: number): Vec3 => {
      const [r, z] = profile[j]!;
      const a = ((s + k) / sides) * TAU;
      return [Math.cos(a) * r * wide, Math.sin(a) * r, z];
    };
    facet(mesh, [at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0)], from, look(i, s));
  }
}
/** A flat piece that is a little thick, so that it has two good sides: its corners, and how far its middle swells. */
function sheet(mesh: PaintMesh, corners: readonly Vec3[], swell: Vec3, look: (i: number, front: boolean) => Look): void {
  const n = corners.length;
  const middle = corners.reduce<Vec3>((sum, p) => [sum[0] + p[0] / n, sum[1] + p[1] / n, sum[2] + p[2] / n], [0, 0, 0]);
  for (const front of [true, false]) {
    const s = front ? 1 : -1;
    const top: Vec3 = [middle[0] + swell[0] * s, middle[1] + swell[1] * s, middle[2] + swell[2] * s];
    const back: Vec3 = [middle[0] - swell[0] * s * 9, middle[1] - swell[1] * s * 9, middle[2] - swell[2] * s * 9];
    corners.forEach((p, i) => face(mesh, p, corners[(i + 1) % n]!, top, back, look(i, front)));
  }
}

/** Warm Milk: a big enamel cup, full to the brim. With honey it has a dipper in it, and drops run down its side. */
export const CUP = { high: 0.42, r: 0.33 } as const;
export function cup(honey: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const { high, r } = CUP;
  const enamel = shine(honey ? blend(GOLD, CREAM, 0.35) : CREAM, 0.62, 70);
  mesh.lathe(0, 0, 0, [[r * 0.82, 0], [r * 0.9, 0.03], [r * 0.96, high * 0.4], [r, high]], enamel, 22);
  // Its blue rim, and the foot it stands on.
  mesh.lathe(0, high - 0.02, 0, [[r + 0.004, 0], [r + 0.022, 0.018], [r + 0.012, 0.04], [r - 0.022, 0.036], [r - 0.03, 0.005]], shine(NAVY, 0.25, 71), 22);
  mesh.lathe(0, 0, 0, [[r * 0.88, 0], [r * 0.92, 0.02], [r * 0.88, 0.035]], shine(NAVY, 0.2, 71), 22);
  // Milk that shines like a small moon, in rounds of strokes.
  const rings = [0.002, 0.1, 0.2, r - 0.025];
  for (let i = 0; i < rings.length - 1; i++) mesh.lathe(0, high - 0.035 + 0.012 * (2 - i), 0, [[rings[i + 1]!, -0.012], [rings[i]!, 0]], shine(i === 1 && honey ? GOLD : blend(PALE, hex("#ffffff"), 0.4 - 0.2 * i), 1.15 - 0.1 * i, 72 + i), 18);
  const ear = Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = -1.35 + (i / 8) * 2.7;
    return [r * 0.93 + Math.cos(a) * 0.15, high * 0.52 + Math.sin(a) * 0.135, 0];
  });
  mesh.wire(ear, 0.026, shine(honey ? GOLD : CREAM, 0.55, 76), 6);
  if (!honey) return mesh;
  for (const [a, long] of [[0.5, 0.2], [1.1, 0.11], [2.2, 0.25], [3.4, 0.14], [4.4, 0.22], [5.3, 0.1]] as const) {
    const at = (y: number, out: number): Vec3 => [Math.cos(a) * (r + out), y, Math.sin(a) * (r + out)];
    mesh.bar(at(high, 0.012), at(high - long, -0.002), 0.024, shine(hex("#ffb52e"), 0.9, 77), 6);
    const [x, y, z] = at(high - long, 0);
    mesh.lathe(x, y - 0.04, z, [[0, 0], [0.034, 0.03], [0.022, 0.07]], shine(hex("#ffc24a"), 1, 77), 7);
  }
  const lean = (k: number): Vec3 => [-0.05 - 0.2 * k, high - 0.12 + 0.62 * k, 0.03];
  mesh.bar(lean(0), lean(1), 0.017, shine(blend(WOOD, GOLD, 0.35), 0.4, 78), 6);
  return mesh;
}

/** Paper Cranes: the folded body with neck and tail, and one wing, whose fold lies on the z axis. */
/** `gold`: the ones that come once the card is awake. */
export function craneBody(gold = false): PaintMesh {
  const mesh = new PaintMesh();
  const paper = (k: number): Look => shine(gold ? blend(DEEP, GOLD, 0.35 + 0.65 * k) : blend(PAPER, CREAM, k), 0.62 + 0.22 * k, 80);
  const [front, back, top, keel]: Vec3[] = [[0, 0.01, 0.13], [0, 0.01, -0.13], [0, 0.075, 0], [0, -0.075, 0]];
  for (const s of [-1, 1]) {
    const side: Vec3 = [0.05 * s, 0, 0];
    for (const [a, b, k] of [[front, top, 0.9], [back, top, 0.75], [front, keel, 0.25], [back, keel, 0.1]] as const) face(mesh, a!, b!, side, [0, 0, 0], paper(k));
  }
  /** A long folded point: narrow, with a crease along its top. */
  const point = (from: Vec3, to: Vec3, wide: number, k: number): void => {
    const under: Vec3 = [0, from[1] - 0.055, from[2] * 0.82];
    for (const s of [-1, 1]) {
      const edge: Vec3 = [wide * s, from[1] - 0.012, from[2]];
      face(mesh, from, to, edge, [0, from[1] - 0.02, from[2]], paper(k));
      face(mesh, edge, to, under, [0, from[1] - 0.02, from[2]], paper(k * 0.4));
    }
  };
  point([0, 0.04, 0.09], [0, 0.2, 0.25], 0.032, 0.9);
  point([0, 0.04, -0.09], [0, 0.21, -0.33], 0.034, 0.7);
  // The beak is folded down.
  for (const s of [-1, 1]) face(mesh, [0, 0.205, 0.24], [0, 0.15, 0.345], [0.016 * s, 0.165, 0.25], [0, 0.17, 0.26], paper(1));
  return mesh;
}
export function craneWing(side: 1 | -1, gold = false): PaintMesh {
  const mesh = new PaintMesh();
  const at = (x: number, y: number, z: number): Vec3 => [x * side, y, z];
  const look = (k: number, id: number) => (i: number, front: boolean): Look => shine(gold ? blend(DEEP, GOLD, front ? 0.4 + 0.6 * k : 0.3) : blend(PAPER, CREAM, front ? k : k * 0.35), front ? 0.8 : 0.5, id + (i > 9 ? 1 : 0));
  // Two folds: the near one broad, the outer one bent down a little.
  sheet(mesh, [at(0, 0, 0.12), at(0.24, 0.035, 0.05), at(0.24, 0.035, -0.09), at(0, 0, -0.12)], [0, 0.007, 0], look(0.75, 82));
  sheet(mesh, [at(0.24, 0.035, 0.05), at(0.46, 0.012, -0.075), at(0.24, 0.035, -0.09)], [0, 0.006, 0], look(1, 83));
  return mesh;
}

/** The Kite: a diamond of golden cloth, bowed towards who flies it. Its string leaves from `KITE_KNOT`. */
export const KITE_KNOT: Vec3 = [0, 0.05, 0.34];
export function diamondKite(): PaintMesh {
  const mesh = new PaintMesh();
  const [top, left, right, foot, middle]: Vec3[] = [[0, 0.62, 0], [-0.52, 0.17, -0.07], [0.52, 0.17, -0.07], [0, -0.8, 0], [0, 0.17, 0.05]];
  const quarters = [[top, left, 0.75], [top, right, 0.25], [foot, left, 0.05], [foot, right, 0.6]] as const;
  quarters.forEach(([a, b, k], i) => {
    const cloth = (glow: number): Look => shine(blend(GOLD, PALE, k), glow, 85 + i);
    face(mesh, a!, b!, middle!, [0, 0, -9], cloth(0.72));
    face(mesh, a!, b!, [0, 0.17, 0.02], [0, 0, 9], cloth(0.5));
  });
  mesh.bar([0, 0.64, 0.03], [0, -0.82, 0.02], 0.017, shine(DEEP, 0.35, 89), 5);
  mesh.wire([left!, [-0.26, 0.17, 0.0], [0, 0.17, 0.07], [0.26, 0.17, 0.0], right!], 0.015, shine(DEEP, 0.35, 89), 5);
  mesh.wire([top!, left!, foot!, right!, top!], 0.012, shine(PALE, 0.9, 90), 4);
  for (const from of [top!, foot!] as const) mesh.bar([from[0], from[1] * 0.8, 0.02], KITE_KNOT, 0.006, shine(PALE, 0.8, 91), 3);
  return mesh;
}
/** The Dragon Kite: its head, and one of the rounds of silk that its long body is made of. */
export function dragonHead(): PaintMesh {
  const mesh = new PaintMesh();
  const silk = (color: Rgb, glow: number, id: number) => (): Look => shine(color, glow, id);
  spun(mesh, [[0.02, 0.66], [0.13, 0.63], [0.17, 0.5], [0.16, 0.34], [0.27, 0.2], [0.33, 0], [0.25, -0.2], [0.05, -0.28]], (i, s) => shine(i < 3 ? blend(GOLD, PALE, 0.35) : (s + i) % 3 ? GOLD : blend(GOLD, DEEP, 0.4), 0.62, 92), [0, 0, 0.15], 10, 1.05);
  // The open jaw, with a tongue of rose.
  sheet(mesh, [[-0.13, -0.17, 0.1], [0.13, -0.17, 0.1], [0.08, -0.25, 0.52], [-0.08, -0.25, 0.52]], [0, 0.03, 0], silk(blend(GOLD, DEEP, 0.3), 0.5, 93));
  sheet(mesh, [[-0.05, -0.16, 0.2], [0.05, -0.16, 0.2], [0, -0.2, 0.68]], [0, 0.012, 0], silk(ROSE, 0.9, 94));
  for (const s of [-1, 1]) {
    mesh.lathe(0.17 * s, 0.16, 0.24, [[0, -0.02], [0.075, 0.04], [0.06, 0.1], [0, 0.13]], shine(hex("#ffffff"), 1.1, 95), 8);
    mesh.lathe(0.2 * s, 0.19, 0.3, [[0, -0.01], [0.03, 0.02], [0, 0.05]], shine(NAVY, 0.2, 96), 6);
    mesh.wire([[0.12 * s, 0.26, 0.02], [0.2 * s, 0.46, -0.12], [0.33 * s, 0.6, -0.3], [0.3 * s, 0.76, -0.44]], 0.032, shine(PALE, 0.8, 97), 6);
    mesh.wire([[0.1 * s, -0.02, 0.62], [0.32 * s, 0.05, 0.66], [0.5 * s, -0.1, 0.5], [0.62 * s, -0.04, 0.28]], 0.012, shine(PALE, 1, 98), 4);
    // A mane of ribbons.
    for (let i = 0; i < 5; i++) {
      const a = 0.25 + i * 0.55;
      const [x, y] = [Math.sin(a) * s, Math.cos(a)];
      sheet(mesh, [[x * 0.27 - y * 0.06 * s, y * 0.27 + 0.05, -0.08], [x * 0.27 + y * 0.06 * s, y * 0.27 - 0.05, -0.08], [x * 0.58, y * 0.56, -0.46]], [0, 0, 0.012], silk(i % 2 ? TEAL : hex("#2f9fb4"), 0.6, 99 + (i % 2)));
    }
  }
  return mesh;
}
export function dragonRound(): PaintMesh {
  const mesh = new PaintMesh();
  spun(mesh, [[0.02, 0.09], [0.12, 0.085], [0.22, 0.05], [0.28, 0], [0.22, -0.05], [0.02, -0.06]], (i, s) => shine(i === 0 ? PALE : i === 2 ? TEAL : s % 2 ? GOLD : blend(GOLD, PALE, 0.4), 0.6, 101 + (i === 2 ? 1 : 0)), [0, 0, 0], 12);
  // Fins above and to both sides.
  for (const [x, y] of [[0, 1], [-1, 0], [1, 0]] as const) sheet(mesh, [[x * 0.26 + y * 0.08, y * 0.26 + x * 0.08, 0], [x * 0.26 - y * 0.08, y * 0.26 - x * 0.08, 0], [x * 0.46, y * 0.46, -0.1]], [0, 0, 0.012], () => shine(y ? TEAL : hex("#2f9fb4"), 0.65, 103));
  return mesh;
}

/** Five More Minutes: an old alarm clock, its middle at the origin, and its two hands, which turn about the z axis. */
export const CLOCK = { r: 0.62 } as const;
export function alarmClock(): PaintMesh {
  const mesh = new PaintMesh();
  const { r } = CLOCK;
  spun(mesh, [[r * 0.86, 0.12], [r * 0.94, 0.17], [r * 1.05, 0.13], [r * 1.08, 0], [r * 1.02, -0.16], [r * 0.7, -0.22], [0.01, -0.24]], (i, s) => shine(blend(BRASS, i < 2 ? PALE : DEEP, i < 2 ? 0.45 : 0.18 * ((s + i) % 3)), 0.42, 110), [0, 0, -0.04], 34);
  // Its face is strokes that swirl round the middle.
  spun(mesh, [[0.004, 0.1], [r * 0.3, 0.1], [r * 0.6, 0.1], [r * 0.87, 0.1]], (i, s) => shine(blend(CREAM, i === 1 ? GOLD : PALE, 0.12 + 0.1 * ((s * 5 + i) % 4)), 0.82, 111), [0, 0, -9], 34);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const [sin, cos, far] = [Math.sin(a), Math.cos(a), i % 3 ? 0.73 : 0.66];
    mesh.bar([sin * r * far, cos * r * far, 0.115], [sin * r * 0.82, cos * r * 0.82, 0.115], i % 3 ? 0.012 : 0.02, shine(hex("#5a3a1c"), 0.1, 112), 4);
  }
  for (const s of [-1, 1]) {
    const [x, y] = [0.33 * s, r * 0.98];
    mesh.lathe(x, y, 0, [[0.215, 0], [0.205, 0.07], [0.15, 0.15], [0.06, 0.19], [0, 0.2]], shine(blend(BRASS, GOLD, 0.6), 0.5, 113), 14);
    mesh.lathe(x, y, 0, [[0, 0.01], [0.21, 0]], shine(DEEP, 0.2, 114), 14);
    mesh.lathe(x, y + 0.19, 0, [[0.03, 0], [0.036, 0.03], [0, 0.06]], shine(PALE, 0.7, 115), 6);
    mesh.bar([x * 0.95, y + 0.01, 0], [x * 0.8, y - 0.1, 0], 0.03, shine(BRASS, 0.3, 116), 5);
    mesh.bar([0.4 * s, -r * 0.86, 0], [0.52 * s, -r * 1.2, 0.02], 0.036, shine(BRASS, 0.35, 116), 6);
  }
  mesh.bar([0, r * 1.02, 0], [0, r * 1.24, 0], 0.018, shine(BRASS, 0.4, 117), 5);
  mesh.bar([-0.07, r * 1.24, 0], [0.07, r * 1.24, 0], 0.035, shine(GOLD, 0.5, 117), 6);
  return mesh;
}
export function clockHand(long: number): PaintMesh {
  const mesh = new PaintMesh();
  const wide = long > 0.4 ? 0.026 : 0.036;
  const ink = (): Look => shine(hex("#3a2412"), 0.08, 118);
  sheet(mesh, [[-wide, 0, 0.14], [0, -0.09, 0.14], [wide, 0, 0.14], [wide * 1.3, long * 0.7, 0.14], [0, long, 0.14], [-wide * 1.3, long * 0.7, 0.14]], [0, 0, 0.012], ink);
  return mesh;
}

/** Music Box: a chest of dark wood with golden scrolls, open, all light inside. Who dances on it turns on her own, from `STAGE` up. */
export const STAGE = 0.5;
export function musicBox(): PaintMesh {
  const mesh = new PaintMesh();
  const [w, h, d] = [1.12, 0.42, 0.78];
  const trim = shine(GOLD, 0.55, 121);
  mesh.box(0, 0.06, 0, w, h - 0.06, d, { ...shine(WOOD, 0.3, 120) }, "bt");
  for (const y of [0.05, h - 0.045]) mesh.box(0, y, 0, w + 0.06, 0.055, d + 0.06, trim, "");
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    mesh.lathe((x * w) / 2, 0, (z * d) / 2, [[0.03, 0], [0.075, 0.03], [0.05, 0.08]], trim, 8);
    mesh.bar([(x * w) / 2, 0.08, (z * d) / 2], [(x * w) / 2, h, (z * d) / 2], 0.032, trim, 6);
  }
  // Scrolls on every side.
  const scroll = (at: (u: number, v: number) => Vec3, from: number, way: number): void => mesh.wire(Array.from({ length: 15 }, (_, i): Vec3 => {
    const [a, r] = [i * 0.62, 0.125 * (1 - i / 17)];
    return at(from + way * (0.03 + Math.cos(a) * r), 0.235 + Math.sin(a) * r * 0.85);
  }), 0.011, shine(PALE, 0.75, 122), 4);
  for (const z of [-1, 1]) for (const x of [-0.36, -0.12, 0.12, 0.36]) scroll((u, v) => [u, v, z * (d / 2 + 0.01)], x, x < 0 ? -1 : 1);
  for (const x of [-1, 1]) for (const z of [-0.17, 0.17]) scroll((u, v) => [x * (w / 2 + 0.01), v, u], z, z < 0 ? -1 : 1);
  // The lit floor she dances on, in rounds.
  const rounds = [0.02, 0.16, 0.3];
  mesh.box(0, h - 0.03, 0, w - 0.06, 0.05, d - 0.06, shine(hex("#ffc759"), 0.95, 123), "nsewb");
  for (let i = 0; i < 2; i++) mesh.lathe(0, h + 0.022 + 0.03 * (1 - i), 0, [[rounds[i + 1]!, -0.03], [rounds[i + 1]!, 0], [rounds[i]!, 0.002]], shine(i ? GOLD : PALE, 1, 124 + i), 18);
  // The lid leans back; its inside is plum silk in a golden frame, so that she stands out before it.
  const lid = (x: number, up: number, out = 0): Vec3 => [x, h + 0.02 + up * 0.93 + out * 0.36, -d / 2 - up * 0.36 + out * 0.93];
  const [half, tall] = [w / 2, 0.74];
  facet(mesh, [lid(-half, 0, 0.05), lid(half, 0, 0.05), lid(half, tall, 0.05), lid(-half, tall, 0.05)], lid(0, 0.3, -1), shine(PLUM, 0.3, 126));
  facet(mesh, [lid(-half, 0, -0.05), lid(half, 0, -0.05), lid(half, tall, -0.05), lid(-half, tall, -0.05)], lid(0, 0.3, 1), shine(WOOD, 0.26, 127));
  mesh.wire([lid(-half, 0), lid(-half, tall), lid(half, tall), lid(half, 0)], 0.05, trim, 6);
  for (let i = 0; i < 5; i++) mesh.wire([lid(0, 0.04, 0.055), lid((i - 2) * 0.12, 0.36, 0.055), lid((i - 2) * 0.23, 0.66, 0.055)], 0.012, shine(PALE, 0.6, 128), 4);
  // Its crank.
  mesh.wire([[half, 0.24, 0.12], [half + 0.13, 0.24, 0.12], [half + 0.13, 0.36, 0.12], [half + 0.22, 0.36, 0.12]], 0.02, trim, 5);
  return mesh;
}
/** She stands on one toe. `pair` gives her a partner. */
export function dancer(pair: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const light = (color: Rgb, glow: number, id: number): Look => shine(color, glow, id);
  const [skin, silk] = [light(PALE, 1.05, 130), light(blend(GOLD, PALE, 0.55), 0.95, 131)];
  const her = pair ? -0.12 : 0;
  mesh.bar([her, 0, 0], [her, 0.3, 0], 0.02, skin, 6);
  mesh.wire([[her, 0.31, 0], [her - 0.09, 0.24, -0.06], [her - 0.03, 0.15, -0.03]], 0.018, skin, 5);
  mesh.lathe(her, 0.3, 0, [[0.21, 0], [0.225, 0.015], [0.13, 0.045], [0.045, 0.07]], silk, 16);
  mesh.lathe(her, 0.27, 0, [[0.05, 0.05], [0.18, 0.012], [0.2, 0.025]], light(ROSE, 0.8, 132), 16);
  mesh.lathe(her, 0.36, 0, [[0.042, 0], [0.036, 0.04], [0.052, 0.1], [0.045, 0.14], [0.016, 0.165], [0.016, 0.19]], silk, 10);
  mesh.lathe(her, 0.54, 0, [[0, 0], [0.036, 0.02], [0.04, 0.045], [0.026, 0.075], [0, 0.085]], skin, 9);
  mesh.lathe(her - 0.012, 0.61, -0.015, [[0, 0], [0.022, 0.015], [0, 0.04]], light(GOLD, 0.7, 133), 7);
  // One arm in a bow over her head, the other out.
  mesh.wire([[her - 0.045, 0.5, 0], [her - 0.12, 0.6, 0.01], [her - 0.09, 0.71, 0.02], [her - 0.01, 0.76, 0.02]], 0.0135, skin, 5);
  mesh.wire(pair ? [[her + 0.045, 0.5, 0], [her + 0.1, 0.47, 0.05], [her + 0.18, 0.5, 0.03]] : [[her + 0.045, 0.5, 0], [her + 0.13, 0.46, 0.03], [her + 0.24, 0.49, 0.05]], 0.0135, skin, 5);
  if (!pair) return mesh;
  const his = 0.12;
  const coat = light(blend(GOLD, DEEP, 0.3), 0.8, 134);
  for (const s of [-1, 1]) mesh.bar([his + 0.026 * s, 0, 0.012 * s], [his + 0.02 * s, 0.3, 0], 0.023, coat, 6);
  mesh.lathe(his, 0.24, 0, [[0.085, 0], [0.06, 0.1], [0.045, 0.14], [0.068, 0.27], [0.055, 0.31], [0.018, 0.33], [0.018, 0.36]], coat, 10);
  mesh.lathe(his, 0.59, 0, [[0, 0], [0.036, 0.02], [0.04, 0.045], [0.026, 0.075], [0, 0.085]], skin, 9);
  mesh.wire([[his - 0.06, 0.53, 0], [his - 0.13, 0.44, 0.06], [her + 0.03, 0.42, 0.05]], 0.016, coat, 5);
  mesh.wire([[his + 0.06, 0.53, 0], [his + 0.14, 0.6, 0.02], [his + 0.22, 0.7, 0.03]], 0.016, coat, 5);
  return mesh;
}

/** Make a Wish: a star with five points, thick in the middle. */
export function wishStar(): PaintMesh {
  const mesh = new PaintMesh();
  const at = (i: number): Vec3 => {
    const [a, r] = [(i / 10) * TAU, i % 2 ? 0.3 : 0.72];
    return [Math.sin(a) * r, Math.cos(a) * r, 0];
  };
  for (let i = 0; i < 10; i++) for (const z of [0.24, -0.24]) {
    const [a, b, top]: Vec3[] = [at(i), at(i + 1), [0, 0, z]];
    face(mesh, a!, b!, top!, [0, 0, -z], shine((i + (z > 0 ? 0 : 1)) % 2 ? PALE : hex("#ffd669"), 1.25, 140));
  }
  return mesh;
}
