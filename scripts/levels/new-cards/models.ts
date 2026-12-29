import { blend, cross, FINE_STROKES, hex, type Look, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";

/** What the new cards put into the world, apart from the sheep and the golden doubles. Metres; what hangs or stands looks along +z, with the ground at y = 0. */

const TAU = Math.PI * 2;
const GOLD = hex("#e8b347");
const PALE = hex("#fff0b8");
const CREAM = hex("#f4e6bd");
const IRON = hex("#22345c");
const EDGE = hex("#3d558a");
const ROSE = hex("#ff9d8c");
const TEAL = hex("#7fe0dc");
const SNOW = hex("#eafcff");

/** A facet that looks away from `from`, whichever way round its corners come. */
export function facet(mesh: PaintMesh, [a, b, c, d]: readonly [Vec3, Vec3, Vec3, Vec3], from: Vec3, look: Look): void {
  const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  const out = n[0] * (a[0] + c[0] - 2 * from[0]) + n[1] * (a[1] + c[1] - 2 * from[1]) + n[2] * (a[2] + c[2] - 2 * from[2]);
  if (out >= 0) mesh.quad(a, b, c, d, look);
  else mesh.quad(d, c, b, a, look);
}

export const MOON = { middle: 1.3, r: 1.28 } as const;

/** Moonstep: a crescent moon nearly closed, thick at one side, that he goes through. */
export function crescentMoon(): PaintMesh {
  const mesh = new PaintMesh();
  const [n, id] = [40, mesh.freshId()];
  const row = (i: number): { out: Vec3; front: Vec3; in: Vec3; back: Vec3; middle: Vec3 } => {
    const u = i / n;
    const a = Math.PI * 0.09 + u * Math.PI * 1.82;
    const fat = Math.sin(Math.PI * u) ** 0.85;
    const [wide, deep] = [0.03 + 0.42 * fat, 0.02 + 0.085 * fat];
    const at = (r: number, z: number): Vec3 => [Math.cos(a) * r, MOON.middle + Math.sin(a) * r, z];
    return { out: at(MOON.r, 0), front: at(MOON.r - wide * 0.45, deep), in: at(MOON.r - wide, 0), back: at(MOON.r - wide * 0.45, -deep), middle: at(MOON.r - wide * 0.45, 0) };
  };
  for (let i = 0; i < n; i++) {
    const [p, q] = [row(i), row(i + 1)];
    const look = (k: number): Look => ({ color: blend(blend(CREAM, PALE, k), GOLD, 0.16 * ((i * 7) % 5) * 0.5), id, glow: 0.74 + 0.1 * ((i * 3 + k * 5) % 3), map: FINE_STROKES });
    const from = p.middle;
    facet(mesh, [p.out, q.out, q.front, p.front], from, look(0.2));
    facet(mesh, [p.front, q.front, q.in, p.in], from, look(0.9));
    facet(mesh, [p.out, q.out, q.back, p.back], from, look(0.1));
    facet(mesh, [p.back, q.back, q.in, p.in], from, look(0.7));
  }
  return mesh;
}

const smooth = (x: number): number => x * x * (3 - 2 * x);

/** Full Moon: a round face of thick strokes with a rim, that stays open behind him. */
export function fullMoon(): PaintMesh {
  const mesh = new PaintMesh();
  const [around, rings] = [44, [0.004, 0.16, 0.34, 0.52, 0.7, 0.87, 1.03, 1.17, 1.28]] as const;
  const seas: readonly Vec3[] = [[-0.42, 0.4, 0.5], [0.4, 0.12, 0.42], [-0.12, -0.52, 0.46], [0.55, 0.68, 0.28]];
  const id = mesh.freshId();
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < around; i++) {
    // Each ring is turned a little against the last, as strokes that swirl round the middle.
    const at = (k: number, r: number): Vec3 => {
      const a = ((i + k) / around) * TAU + r * 0.55;
      return [Math.cos(a) * r, MOON.middle + Math.sin(a) * r, 0.07 * Math.sqrt(Math.max(0, 1 - (r / 1.3) ** 2)) + (r > 1.1 ? 0.045 : 0)];
    };
    const [r0, r1] = [rings[j]!, rings[j + 1]!];
    const corners = [at(0, r0), at(1, r0), at(1, r1), at(0, r1)] as const;
    const [x, y] = [corners[2][0], corners[2][1] - MOON.middle];
    const sea = Math.max(0, ...seas.map(([sx, sy, r]) => 1 - Math.hypot(x - sx, y - sy) / r));
    const color = j === rings.length - 2 ? blend(GOLD, PALE, 0.12 * (i % 2)) : blend(blend(CREAM, PALE, 0.35 + ((i * 5 + j * 3) % 4) / 9), blend(GOLD, PALE, 0.25), smooth(sea) * 0.8);
    const look: Look = { color, id, glow: 0.74 + 0.04 * ((i + j * 2) % 3), map: FINE_STROKES };
    facet(mesh, corners, [0, MOON.middle, -9], look);
    facet(mesh, corners.map(([px, py, pz]) => [px, py, -pz] as Vec3) as unknown as [Vec3, Vec3, Vec3, Vec3], [0, MOON.middle, 9], look);
  }
  return mesh;
}

/** A feather that hangs from `top`: two rows of facets along a quill, bent a little. */
function feather(mesh: PaintMesh, top: Vec3, long: number, lean: number, tint: Rgb): void {
  const [n, wide] = [6, long * 0.2];
  const id = mesh.freshId();
  const at = (k: number, side: number): Vec3 => [top[0] + lean * k * k + side * wide * Math.sin(Math.PI * (0.12 + 0.88 * k)) ** 0.7, top[1] - long * (k + 0.05 * Math.abs(side)), top[2] + 0.05 * Math.sin(k * 2.4)];
  // It has a belly to both sides: the dark line round it would show through a sheet.
  const quill = (k: number, z: number): Vec3 => {
    const [x, y, zz] = at(k, 0);
    return [x, y, zz + z * long * 0.05];
  };
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) for (const z of [-1, 1]) {
    const [a, b] = [i / n, (i + 1) / n];
    const color = blend(SNOW, tint, Math.min(1, 0.1 + b * 0.9 - (i % 2) * 0.1));
    facet(mesh, [quill(a, z), quill(b, z), at(b, side), at(a, side)], [quill(a, 0)[0], quill(a, 0)[1], quill(a, 0)[2] - z], { color, id, glow: 0.42, map: FINE_STROKES });
  }
  mesh.wire([0, 0.35, 0.7, 1].map((k) => at(k, 0)), 0.006, { color: GOLD, glow: 0.5 }, 3);
}

/** Dreamcatcher: half a metre is its hoop's own radius everywhere, so that the page can stretch it to the width of the web. */
export const HOOP = { middle: 1.62, wide: 1.5, high: 1.12 } as const;
export function dreamcatcher(dawn: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const [wide, high] = dawn ? [2.3, 1.42] : [HOOP.wide, HOOP.high];
  const middle = dawn ? 1.86 : HOOP.middle;
  const at = (a: number, r: number, z = 0): Vec3 => [Math.sin(a) * wide * r, middle + Math.cos(a) * high * r, z];
  const bend = 44;
  const hoop = Array.from({ length: bend + 1 }, (_, i) => at((i / bend) * TAU, 1));
  for (let i = 0; i < bend; i++) mesh.bar(hoop[i]!, hoop[i + 1]!, 0.045 + 0.008 * (i % 2), { color: blend(GOLD, scale(GOLD, 0.62), (i % 3) / 2), glow: 0.42, id: 40 }, 6);
  // A cord wound about the wood.
  for (let i = 0; i < 22; i++) {
    const a = ((i + 0.5) / 22) * TAU;
    mesh.bar(at(a, 0.965, -0.05), at(a + 0.05, 1.035, 0.05), 0.013, { color: PALE, glow: 0.55, id: 41 }, 4);
  }
  // The web: every round of loops hangs from the middles of the one before.
  const points = 16;
  const rounds = dawn ? [1, 0.84, 0.69, 0.56, 0.45] : [1, 0.8, 0.62, 0.46, 0.32, 0.2];
  for (let j = 0; j < rounds.length - 1; j++) for (let i = 0; i < points; i++) {
    const [from, to] = [((i + j / 2) / points) * TAU, ((i + (j + 1) / 2) / points) * TAU];
    const next = ((i + 1 + j / 2) / points) * TAU;
    const look: Look = { color: blend(PALE, dawn ? ROSE : GOLD, j / rounds.length), glow: 0.95, id: 42 };
    mesh.bar(at(from, rounds[j]!), at(to, rounds[j + 1]!), 0.0065, look, 3);
    mesh.bar(at(next, rounds[j]!), at(to, rounds[j + 1]!), 0.0065, look, 3);
  }
  const last = rounds.at(-1)!;
  const heart = Array.from({ length: 25 }, (_, i) => at((i / 24) * TAU, last));
  mesh.wire(heart, dawn ? 0.026 : 0.014, { color: dawn ? PALE : GOLD, glow: 0.9 }, 5);
  // Beads where threads cross.
  for (let i = 0; i < 9; i++) {
    const [x, y] = at(((i * 5 + 0.5) / points) * TAU, rounds[1]!);
    mesh.lathe(x, y - 0.025, 0, [[0, 0], [0.024, 0.025], [0, 0.05]], { color: i % 2 ? TEAL : dawn ? ROSE : GOLD, glow: 0.9 }, 6);
  }
  const hangs = dawn ? [-2.62, -2.3, -1.98, -1.72, 1.72, 1.98, 2.3, 2.62] : [-2.5, -2.12, -1.8, 1.8, 2.12, 2.5];
  hangs.forEach((a, i) => {
    const [x, y] = at(a, 1);
    const drop = 0.1 + 0.05 * (i % 2);
    mesh.bar([x, y, 0], [x, y - drop, 0], 0.008, { color: PALE, glow: 0.5 }, 3);
    feather(mesh, [x, y - drop, 0], Math.min(0.62, y - drop - 0.12), Math.sign(x) * 0.07, i % 3 === 1 ? hex("#3fb6c6") : TEAL);
  });
  return mesh;
}

/** Where the lamp's flames are, from its foot: one, or three for Every Light On. */
export const FLAMES: Readonly<Record<"one" | "three", readonly Vec3[]>> = { one: [[0, 2.75, 0]], three: [[0, 3.02, 0], [0.56, 2.46, 0], [-0.56, 2.46, 0]] };

function lantern(mesh: PaintMesh, [x, y, z]: Vec3, size: number): void {
  const s = size;
  const lathe = (profile: readonly (readonly [number, number])[], look: Look, from: number, sides = 6): void => mesh.lathe(x, y + from * s, z, profile.map(([r, h]) => [r * s, h * s] as const), look, sides);
  lathe([[0.03, 0], [0.1, 0.05], [0.12, 0.09]], { color: IRON, id: 51 }, -0.33);
  // The glass is wider at the top, and it is all light.
  lathe([[0.115, 0], [0.19, 0.42]], { color: hex("#ffc94f"), glow: 1.15, id: 52, map: FINE_STROKES }, -0.24);
  lathe([[0.035, 0], [0.075, 0.12], [0.012, 0.28]], { color: PALE, glow: 1.6, id: 53 }, -0.16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    mesh.bar([x + Math.cos(a) * 0.12 * s, y - 0.24 * s, z + Math.sin(a) * 0.12 * s], [x + Math.cos(a) * 0.197 * s, y + 0.19 * s, z + Math.sin(a) * 0.197 * s], 0.014 * s, { color: EDGE, id: 54 }, 4);
  }
  lathe([[0.235, 0], [0.225, 0.045], [0.1, 0.17], [0.07, 0.19], [0.05, 0.27], [0, 0.29]], { color: IRON, id: 55 }, 0.18);
  lathe([[0, 0], [0.032, 0.04], [0, 0.13]], { color: GOLD, glow: 0.5, id: 56 }, 0.46, 5);
}

/** Leave the Light On: a street lamp that grows out of the floor. Its post is twisted like roots, as if it had been a tree. */
export function streetLamp(heads: "one" | "three"): PaintMesh {
  const mesh = new PaintMesh();
  const [top] = FLAMES[heads];
  const high = top![1] - 0.33;
  mesh.lathe(0, 0, 0, [[0.25, 0], [0.24, 0.07], [0.15, 0.13], [0.13, 0.34], [0.085, 0.42]], { color: IRON, id: 50 }, 10);
  mesh.lathe(0, 0.42, 0, [[0.052, 0], [0.04, high - 0.42]], { color: scale(IRON, 0.85), id: 50 }, 7);
  for (let i = 0; i < 4; i++) {
    const a0 = (i / 4) * TAU;
    // Roots that come out of the floor and wind up the post.
    const line = Array.from({ length: 15 }, (_, k): Vec3 => {
      const u = k / 14;
      const [a, r] = [a0 + u * 5.2, 0.052 + 0.33 * (1 - Math.min(1, u * 5.5)) ** 2];
      return [Math.cos(a) * r, Math.max(0.015, high * 0.93 * u ** 1.25), Math.sin(a) * r];
    });
    mesh.wire(line, 0.021, { color: blend(IRON, EDGE, 0.3 + 0.5 * (i % 2)), id: 57 }, 5);
  }
  mesh.lathe(0, high - 0.12, 0, [[0.05, 0], [0.085, 0.04], [0.05, 0.08]], { color: GOLD, glow: 0.35, id: 58 }, 8);
  if (heads === "three") for (const [x] of FLAMES.three.slice(1)) {
    const side = Math.sign(x);
    mesh.wire([0, 0.2, 0.45, 0.7, 0.9, 1].map((k): Vec3 => [side * 0.56 * Math.sin((k * Math.PI) / 2), 1.86 + 0.28 * k * k - 0.13 * Math.sin(k * Math.PI), 0]), 0.024, { color: EDGE, id: 59 }, 5);
    mesh.wire(Array.from({ length: 9 }, (_, k): Vec3 => [side * (0.17 + 0.09 * Math.cos(k * 0.7) * (1 - k * 0.07)), 2.02 + 0.09 * Math.sin(k * 0.7) * (1 - k * 0.07), 0]), 0.013, { color: GOLD, glow: 0.3, id: 60 }, 4);
  }
  for (const at of FLAMES[heads]) lantern(mesh, at, heads === "one" ? 1.12 : at === top ? 1.05 : 0.86);
  return mesh;
}
