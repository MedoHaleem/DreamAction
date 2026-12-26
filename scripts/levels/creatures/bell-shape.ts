import { blend, cross, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "../../arena/creatures/rig";

/** The Toll's bones and shape. The left half is written down and mirrored; numbers are in docs/campaign/reference/views/nightmare-bell/parts.json. */

export const SHOULDER: Vec3 = [1.0, 2.58, 0];
export const ELBOW: Vec3 = [1.5, 1.86, 0.02];
/** Where a limb ends as modelled, on its left: what `Rig.reach` takes. */
export const WRIST: Vec3 = [1.77, 1.0, 0.42];
/** The four knuckles stand in a line from the front to the back; about it the fingers open. */
export const KNUCKLES: Vec3 = [2.0, 0.29, 0.745];
export const ACROSS: Vec3 = [0, 0.4229, 0.9062];
export const HIP: Vec3 = [0.55, 1.25, 0];
export const KNEE: Vec3 = [0.63, 0.66, 0.09];
export const ANKLE: Vec3 = [0.61, 0.2, -0.02];
/** The ends of the sole, straight ahead and behind. */
export const HEEL = -0.18;
export const TOE = 0.52;
/** The joint in which the whole bell tips over its legs, its mouth, and where the clapper hangs in it. */
export const TIPS: Vec3 = [0, 1.25, 0];
export const RIM = { y: 0.95, r: 1.31 } as const;
export const CLAPPER: Vec3 = [0, 2.4, 0];
export const BALL: Vec3 = [0, 0.784, 0];
/** Where the yoke rests on its bell, and where its cords hang. */
export const SADDLE: Vec3 = [0, 3.62, 0];
/** The middle of its left hanger; the right one stands inside of where the yoke will break. */
export const HANGER: Vec3 = [0.5, 3.94, 0];
export const CORD: Vec3 = [1.116, 3.6, 0];
/** Pieces of the rope on which the ball flies out; each is modelled this long. */
export const LINKS = 8;
export const LINK = 0.1;

const left: Bone[] = [
  { name: "stub", parent: "bell", at: SHOULDER },
  { name: "arm", parent: "bell", at: SHOULDER },
  { name: "fore", parent: "arm", at: ELBOW },
  { name: "fist", parent: "fore", at: WRIST },
  { name: "grip", parent: "fist", at: KNUCKLES },
  { name: "thigh", parent: "bell", at: HIP },
  { name: "shin", parent: "thigh", at: KNEE },
  { name: "foot", parent: "shin", at: ANKLE },
  { name: "cord", parent: "yoke", at: CORD },
  { name: "tassel", parent: "cord", at: [1.116, 3.32, 0] },
  { name: "eye", parent: "bell", at: [0.37, 2.65, 0.7] },
  { name: "brow", parent: "bell", at: [0.25, 2.72, 0.72] },
];
const middle = new Set(["bell", "yoke"]);
/** `end` is what is slung round an end of the yoke: the right end is a bone of its own, because it breaks off. */
const named = (name: string, side: string): string => (name === "end" ? (side === "L" ? "yoke" : "endR") : middle.has(name) ? name : name + side);
/** Where the yoke will break, and what else comes off or opens: `shard` is a piece of the lip, and the splits wait inside the bronze until they burst out of it. */
export const BREAK = -0.6;
export const SHARD: Vec3 = [-0.35, 1.12, 1.17];
export const SPLIT = { at: [0, 1.95, 0] as Vec3, hidden: 0.93 } as const;

export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "bell", parent: "root", at: TIPS },
  { name: "yoke", parent: "bell", at: SADDLE },
  { name: "endR", parent: "yoke", at: [BREAK, 3.9, 0] },
  { name: "piece-left", parent: "yoke", at: HANGER },
  { name: "piece-right", parent: "yoke", at: [-HANGER[0], HANGER[1], HANGER[2]] },
  { name: "shard", parent: "bell", at: SHARD },
  { name: "split1", parent: "bell", at: SPLIT.at },
  { name: "split2", parent: "bell", at: SPLIT.at },
  // Only for the scene in which he meets it: what closes its crack, and the crack before there is light in it.
  { name: "seal", parent: "bell", at: SPLIT.at },
  { name: "gap", parent: "bell", at: SPLIT.at },
  { name: "clapper", parent: "bell", at: CLAPPER },
  { name: "ball", parent: "root", at: BALL },
  { name: "hot", parent: "ball", at: [BALL[0], BALL[1] + 0.2, BALL[2]] },
  ...Array.from({ length: LINKS }, (_, i): Bone => ({ name: `line${i}`, parent: "root", at: [0, 1.6, 0] })),
  ...["L", "R"].flatMap((side) => left.map(({ name, parent, at }): Bone => ({
    name: name + side, parent: named(parent!, side), at: side === "L" ? at : [-at[0], at[1], at[2]],
  }))),
];

// ---------- Paint ----------

/** Lighter than on the sheet: it stands in the night, and dark bronze would be a hole in the picture. */
const C = {
  bronze: hex("#7c5c34"), shine: hex("#b08a52"), dusk: hex("#46332b"), patina: hex("#5d6a4e"), inside: hex("#1d1420"), throat: hex("#ff3a14"),
  stone: hex("#6b706e"), pale: hex("#8f948d"), slate: hex("#363c50"), claw: hex("#a39e8d"),
  iron: hex("#424653"), edge: hex("#777c8e"), rust: hex("#7a4030"), wood: hex("#6a4938"), split: hex("#2f1f22"), grain: hex("#8a6145"),
  cord: hex("#b99f76"), hemp: hex("#8c7352"), ball: hex("#5b5560"), hot: hex("#8c3c26"),
  amber: hex("#ff8a14"), core: hex("#ffa024"), ember: hex("#ff4a22"), glare: hex("#ff5a2a"),
};
const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
type Paint = (r: number, i: number) => Look;
/** Lighter and darker facets of one colour, some of them leaning to another, as a painter lays them. */
const facets = (base: Rgb, seed: number, other: Rgb = base, much = 0.3, spread = 0.4): Paint => (r, i) => {
  const [a, b] = [dice(r, i, seed), dice(i, r, seed + 3)];
  return { color: scale(blend(base, other, b < much ? 0.7 : b * 0.2), 1 - spread / 2 + a * spread) };
};

// ---------- Forms ----------

type Row = readonly [x: number, y: number, z: number, half: number, deep: number];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (p: Vec3, d: Vec3, k: number): Vec3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];

/** Which way a line of middles runs at each of them, and what lies across it: `v` towards `front`, `u` to the right of that as one looks along it. */
function frames(rows: readonly Row[], front: Vec3): { u: Vec3; v: Vec3 }[] {
  return rows.map((_, r) => {
    const [a, b] = [rows[Math.max(0, r - 1)]!, rows[Math.min(rows.length - 1, r + 1)]!];
    const t = norm(minus([b[0], b[1], b[2]], [a[0], a[1], a[2]]));
    const v = norm(along(front, t, -dot(front, t)));
    return { u: cross(t, v), v };
  });
}
/** A limb along a line of middles: half its size across, and towards `front`. `rough` moves its corners, though never those of its ends. */
function limb(mesh: PaintMesh, rows: readonly Row[], look: Paint | Look, { sides = 8, rough = 0, seed = 1, front = [0, 0, 1], ends = "both", floor = -9 }: { sides?: number; rough?: number; seed?: number; front?: Vec3; ends?: "both" | "first" | "last" | "none"; floor?: number } = {}): void {
  const grow = 1 / Math.cos(Math.PI / sides);
  const across = frames(rows, front);
  loft(mesh, rows.map((row, r) => Array.from({ length: sides }, (_, i): Vec3 => {
    const { u, v } = across[r]!;
    const round = ((i + 0.5) / sides) * Math.PI * 2;
    const k = grow * (1 + (r > 0 && r < rows.length - 1 ? (dice(r, i, seed) - 0.5) * rough : 0));
    const [s, c] = [Math.sin(round) * row[3] * k, Math.cos(round) * row[4] * k];
    return [row[0] + u[0] * s + v[0] * c, Math.max(floor, row[1] + u[1] * s + v[1] * c), row[2] + u[2] * s + v[2] * c];
  })), look, ends);
}
/** A carved block between two places, its edges broken at both ends. */
function chunk(mesh: PaintMesh, a: Vec3, b: Vec3, half: number, deep: number, look: Paint | Look, front?: Vec3): void {
  const at = (k: number, size: number): Row => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, half * size * 0.707, deep * size * 0.707];
  const rows = [at(0, 0.72), at(0.16, 1), at(0.84, 1), at(1, 0.72)];
  limb(mesh, rows, look, { sides: 6, ...(front && { front }) });
}
/** A bolt's round head, looking along `way`. */
function bolt(mesh: PaintMesh, at: Vec3, way: Vec3, r: number, look: Look): void {
  const from = along(at, way, -0.01);
  const [p, q] = [along(at, way, r * 0.45), along(at, way, r * 0.7)];
  limb(mesh, [[...from, r, r], [...p, r * 0.9, r * 0.9], [...q, r * 0.4, r * 0.4]], look, { sides: 6, front: Math.abs(way[2]) > 0.7 ? [0, 1, 0] : [0, 0, 1], ends: "last" });
}

// ---------- Stone ----------

/** One place along a plate: which row of its limb (parts of rows too), the angle of its middle (0 in front, + to the inside), half its width in radians, and how proud its ridge stands. */
type Station = readonly [row: number, middle: number, half: number, proud: number];
/**
 * A limb as a mason leaves it: a dark core, and long plates on it that leave a groove between them. A plate has two flat
 * planes that meet in a ridge, a worn edge on the one side and a dark one on the other, and runs out like a wedge.
 */
function carved(mesh: PaintMesh, rows: readonly Row[], plates: readonly (readonly Station[])[], seed: number, { front = [0, 0, 1] as Vec3, core = 0.93, sides = 8 } = {}): void {
  const across = frames(rows, front);
  limb(mesh, rows.map(([x, y, z, half, deep]): Row => [x, y, z, half * core * 0.94, deep * core * 0.94]), (r, i) => ({ color: scale(blend(C.slate, C.stone, 0.3), 0.9 + 0.2 * dice(r, i, seed)) }), { sides, front });
  const at = (row: number, angle: number, proud: number): Vec3 => {
    const r = Math.min(rows.length - 2, Math.max(0, Math.floor(row)));
    const k = Math.min(1, Math.max(0, row - r));
    const one = (n: number): Vec3 => {
      const [{ u, v }, [x, y, z, half, deep]] = [across[n]!, rows[n]!];
      const [s, c] = [Math.sin(angle) * (half + proud), Math.cos(angle) * (deep + proud)];
      return [x + u[0] * s + v[0] * c, y + u[1] * s + v[1] * c, z + u[2] * s + v[2] * c];
    };
    const [p, q] = [one(r), one(r + 1)];
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  };
  plates.forEach((plate, n) => {
    const tone = 0.88 + 0.24 * dice(n, seed, 7);
    const lean = (dice(n, seed, 8) - 0.5) * 0.7;
    // Wide enough to lie over the edge of the next one here and there: the grooves are cuts and not gaps.
    const ring = ([row, middle, narrow, proud]: Station): Vec3[] => {
      const half = narrow * 1.16;
      return [at(row, middle - half, -0.045), at(row, middle - half * 0.86, proud * 0.55), at(row, middle + half * lean, proud), at(row, middle + half * 0.86, proud * 0.55), at(row, middle + half, -0.045)];
    };
    const end = ([row, middle, half]: Station, by: number): Vec3[] => [0, 1, 2, 3, 4].map((i) => at(row + by, middle + half * 0.8 * (i / 2 - 1), -0.045));
    const rings = [end(plate[0]!, -0.22), ...plate.map(ring), end(plate.at(-1)!, 0.26)];
    for (let r = 0; r < rings.length - 1; r++) {
      const cap = r === 0 || r === rings.length - 2;
      for (let i = 0; i < 4; i++) {
        const plane = i === 1 || i === 2;
        // The plane towards the front is the lighter one; the worn edge beside it is the lightest.
        const color = scale(plane && !cap ? blend(C.stone, C.pale, i === 1 ? 0.45 : 0.08) : r === 0 || i === 0 ? C.pale : blend(C.stone, C.slate, 0.55), tone * (0.96 + 0.08 * dice(r, i, seed + n)));
        facet(mesh, rings[r]![i]!, rings[r]![i + 1]!, rings[r + 1]![i + 1]!, { color });
        facet(mesh, rings[r]![i]!, rings[r + 1]![i + 1]!, rings[r + 1]![i]!, { color });
      }
    }
  });
}
/** Blocks have each their own value, with a lighter and a darker side. */
const block = (seed: number, light = 0.3): Paint => {
  const tone = 0.86 + 0.28 * dice(seed, 3, 12);
  return (r, i) => ({ color: scale(r === 0 || r > 1 ? blend(C.stone, C.pale, light + 0.5) : blend(C.stone, i % 3 === 1 ? C.slate : C.pale, i % 3 === 1 ? 0.3 : light), tone) });
};
/** A little of the light from above is painted on, so that shapes hold in the dark of the dial; the rest is left to the lamps, for these limbs are swung over its head. */
function weathered(mesh: PaintMesh, dim: number): void {
  const from = norm([0.25, 0.75, 0.55]);
  for (let i = 0; i < mesh.data.length; i += 42) {
    const k = dim * (1 + 0.05 * dot([mesh.data[i + 3]!, mesh.data[i + 4]!, mesh.data[i + 5]!], from));
    for (let c = 0; c < 3; c++) for (let n = 0; n < 3; n++) mesh.data[i + c * 14 + 6 + n]! *= k;
  }
}
/** Seen in a mirror, a triangle turns the other way round, so two of its corners change places. */
function mirrored(mesh: PaintMesh): PaintMesh {
  const out = new PaintMesh();
  for (let i = 0; i < mesh.data.length; i += 42) {
    for (const corner of [0, 2, 1]) {
      const at = mesh.data.slice(i + corner * 14, i + corner * 14 + 14);
      at[0] = -at[0]!;
      at[3] = -at[3]!;
      out.data.push(...at);
    }
  }
  return out;
}

// ---------- The bell ----------

const SIDES = 12;
/** Its outline from the mouth up: radius at the corners, and height. The first four rows are the lip. */
const OUTLINE: readonly (readonly [r: number, y: number])[] = [
  [1.28, 0.95], [1.323, 0.99], [1.298, 1.1], [1.258, 1.35], [1.085, 1.51], [1.102, 1.52], [1.094, 1.575], [1.045, 1.585], [1.035, 1.605], [0.998, 1.665], [1.02, 1.675], [1.012, 1.73], [0.97, 1.74],
  [0.934, 1.8], [0.892, 1.95], [0.858, 2.1], [0.832, 2.25], [0.815, 2.4], [0.8, 2.58], [0.786, 2.8], [0.782, 2.87], [0.804, 2.88], [0.802, 2.95], [0.77, 2.965], [0.766, 3.035], [0.787, 3.045], [0.78, 3.13],
  [0.745, 3.145], [0.735, 3.2], [0.59, 3.3], [0.39, 3.4], [0.2, 3.44],
];
export const radiusAt = (y: number): number => {
  const next = Math.max(1, OUTLINE.findIndex(([, h]) => h >= y));
  const [[r0, y0], [r1, y1]] = [OUTLINE[next - 1]!, OUTLINE[next]!];
  return r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
};
/** A place on the front of the bell's skin, or a little before it. */
function onSkin(x: number, y: number, proud = 0): Vec3 {
  const r = radiusAt(y);
  const step = (Math.PI * 2) / SIDES;
  let i = 0;
  while (i < 2 && Math.abs(x) > r * Math.sin((i + 1) * step)) i++;
  const [a, b] = [i * step, (i + 1) * step];
  const k = (Math.abs(x) - r * Math.sin(a)) / (r * (Math.sin(b) - Math.sin(a)));
  const lean = (a + b) / 2;
  return [x + Math.sign(x) * Math.sin(lean) * proud, y, r * (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * k) + Math.cos(lean) * proud];
}

/** The gap that is broken out of the lip, below the crack: [x, y] on its left and right edge, and its top. */
const NOTCH = { top: [0.262, 1.3], low: [[0.16, 0.95], [0.372, 0.95]], mid: [[0.2, 1.1], [0.32, 1.1]] } as const;

/** Turned by twelfths, a mark on the front lies as well on any other side of the bell. */
const round = ([x, y, z]: Vec3, twelfths: number): Vec3 => {
  const [s, c] = [Math.sin((twelfths * Math.PI) / 6), Math.cos((twelfths * Math.PI) / 6)];
  return [x * c + z * s, y, z * c - x * s];
};
/** Three hundred years of weather and one long fall: gouges with a bright lip, green where the rain has run, and chips out of the rim. */
function wear(mesh: PaintMesh): void {
  const lay = (points: readonly (readonly [number, number])[], twelfths: number, proud: number, color: Rgb): void => {
    const at = points.map(([x, y]) => round(onSkin(x, y, proud), twelfths));
    for (let i = 1; i < at.length - 1; i++) facet(mesh, at[0]!, at[i]!, at[i + 1]!, { color });
  };
  // [twelfth, x, y, how long, leaning, how wide]: x is from the middle of that field's left edge.
  for (const [n, x, y, long, lean, wide] of [[1, 0.24, 1.98, 0.2, 0.5, 0.016], [1, 0.3, 1.9, 0.12, 0.7, 0.012], [10, 0.2, 2.35, 0.24, -0.35, 0.014], [2, 0.22, 2.32, 0.17, -0.6, 0.013], [4, 0.2, 2.1, 0.26, 0.4, 0.016], [5, 0.24, 2.36, 0.22, 0.3, 0.016], [6, 0.2, 2.02, 0.2, -0.7, 0.014], [7, 0.22, 2.24, 0.26, -0.45, 0.017], [7, 0.3, 2.12, 0.14, -0.3, 0.012], [9, 0.24, 1.96, 0.2, 0.6, 0.014], [11, 0.12, 1.42, 0.12, 0.8, 0.013], [2, 0.32, 1.42, 0.13, -0.8, 0.013], [6, 0.3, 1.42, 0.12, 0.5, 0.013], [8, 0.3, 1.2, 0.14, 0.3, 0.014], [10, 0.34, 1.18, 0.12, -0.4, 0.014]] as const) {
    const [dx, dy] = [Math.sin(lean) * long * 0.5, Math.cos(lean) * long * 0.5];
    const [wx, wy] = [Math.cos(lean) * wide, -Math.sin(lean) * wide];
    lay([[x - dx, y - dy], [x + wx, y + wy], [x + dx, y + dy], [x - wx, y - wy]], n, 0.006, scale(C.dusk, 0.6));
    lay([[x - dx, y - dy], [x + wx * 2.1, y + wy * 2.1], [x + dx, y + dy], [x + wx, y + wy]], n, 0.007, scale(C.shine, 1.05));
  }
  // Streaks below the upper band, longest where nothing wipes them off.
  for (let n = 1; n < 12; n++) {
    for (const k of [0, 1]) {
      if (dice(n, k, 21) < 0.3) continue;
      const x = 0.06 + 0.17 * k + 0.1 * dice(n, k, 22);
      const [half, long] = [0.018 + 0.026 * dice(n, k, 23), 0.14 + 0.42 * dice(n, k, 24)];
      const [top, low] = [2.79, 2.79 - long];
      lay([[x - half, top], [x - half * 0.7, (top + low) / 2], [x + half * 0.2, low], [x + half * 0.8, (top + low) / 2], [x + half, top]], n, 0.004, scale(blend(C.bronze, C.patina, 0.55), 0.72 + 0.2 * Math.cos((n * Math.PI) / 6)));
    }
  }
  // Bronze shines where the rim is knocked.
  for (const [n, x, long, high] of [[11, 0.35, 0.16, 0.07], [1, 0.4, 0.12, 0.05], [3, 0.3, 0.2, 0.06], [5, 0.2, 0.14, 0.08], [7, 0.44, 0.17, 0.06], [9, 0.25, 0.13, 0.07]] as const) lay([[x - long / 2, 0.992], [x + long / 2, 0.992], [x + long * 0.2, 0.992 + high], [x - long * 0.3, 0.992 + high * 0.6]], n, 0.005, scale(C.shine, 1.0));
}

/** The piece that breaks out of the lip at the last mark: at each height its right and its left edge, as x. All of it lies on one field of the bell. */
const HOLE: readonly (readonly [y: number, from: number, to: number])[] = [[0.95, -0.56, -0.13], [0.99, -0.57, -0.12], [1.1, -0.49, -0.18], [1.2, -0.54, -0.23], [1.28, -0.42, -0.31], [1.35, -0.37, -0.37]];
/** The wall is an eighth thick. */
const deep = ([x, y, z]: Vec3): Vec3 => [x * 0.88, y, z * 0.88];

function bell(): Part[] {
  const [mesh, shard] = [new PaintMesh(), new PaintMesh()];
  const ringAt = ([r, y]: readonly [number, number]): Vec3[] => Array.from({ length: SIDES }, (_, i): Vec3 => {
    const a = (i / SIDES) * Math.PI * 2;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  });
  /** Bronze as it is painted: bright bands, a lit front, a dusky mouth, and a little green where rain runs off. */
  const skin: Paint = (r, i) => {
    const [[r0, y0], [r1, y1]] = [OUTLINE[r]!, OUTLINE[Math.min(r + 1, OUTLINE.length - 1)]!];
    const up = r0 > r1 && r0 - r1 > (y1 - y0) * 0.9;
    const under = r1 > r0 + 0.005;
    const facing = 0.5 + 0.5 * Math.cos(((i + 0.5) / SIDES) * Math.PI * 2 - 0.35);
    const light = 0.7 + 0.44 * facing + (dice(i, y0 > 1.8 && y0 < 2.8 ? 1 : r, 2) - 0.5) * 0.2;
    const base = under ? blend(C.bronze, C.dusk, 0.75) : up ? blend(C.bronze, C.shine, 0.75) : y0 < 1.3 ? blend(C.bronze, C.dusk, 0.35) : C.bronze;
    return { color: scale(blend(base, C.patina, dice(i, r, 9) < 0.12 ? 0.22 : 0), light) };
  };
  const rings = OUTLINE.map(ringAt);
  // The lip's two fields to the left of the middle are open where the gap is, so they are laid by hand.
  loft(mesh, rings.slice(3), (r, i) => skin(r + 3, i), "last");
  for (let r = 0; r < 3; r++) {
    for (let i = 1; i < SIDES - 1; i++) {
      const [a, b] = [rings[r]!, rings[r + 1]!];
      const j = (i + 1) % SIDES;
      facet(mesh, a[i]!, a[j]!, b[j]!, skin(r, i));
      facet(mesh, a[i]!, b[j]!, b[i]!, skin(r, i));
    }
  }
  const four = (into: PaintMesh, a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look): void => {
    facet(into, a, b, c, look);
    facet(into, a, c, d, look);
  };
  // The field with the piece in it: what stays on both sides of it, the piece, and the edges that show when it is gone.
  const [fresh, gloom] = [{ color: scale(C.shine, 0.95) }, { color: C.inside }];
  for (let n = 0; n < HOLE.length - 1; n++) {
    const [[y0, from0, to0], [y1, from1, to1]] = [HOLE[n]!, HOLE[n + 1]!];
    const look = skin(Math.min(2, n), SIDES - 1);
    const at = (x: number, y: number): Vec3 => onSkin(x, y);
    const edge = (y: number): number => -radiusAt(y) / 2;
    for (const [into, a, b, c, d] of [[mesh, at(edge(y0), y0), at(from0, y0), at(from1, y1), at(edge(y1), y1)], [shard, at(from0, y0), at(to0, y0), at(to1, y1), at(from1, y1)], [mesh, at(to0, y0), at(0, y0), at(0, y1), at(to1, y1)]] as const) {
      four(into, a, b, c, d, look);
      four(into, deep(b), deep(a), deep(d), deep(c), gloom);
      if (n === 0) four(into, deep(a), deep(b), b, a, { color: scale(C.bronze, 0.6) });
    }
    const [p, q, u, v] = [at(from0, y0), at(from1, y1), at(to0, y0), at(to1, y1)];
    four(mesh, p, deep(p), deep(q), q, fresh);
    four(mesh, deep(u), u, v, deep(v), fresh);
    four(shard, deep(p), p, q, deep(q), fresh);
    four(shard, u, deep(u), deep(v), v, fresh);
  }
  const { top, low, mid } = NOTCH;
  const [apex, l0, r0, l1, r1] = [onSkin(top[0], top[1]), onSkin(low[0][0], low[0][1]), onSkin(low[1][0], low[1][1]), onSkin(mid[0][0], mid[0][1]), onSkin(mid[1][0], mid[1][1])];
  const [c0, c1, c2, c3] = [0, 1, 2, 3].map((r) => [rings[r]![0]!, rings[r]![1]!] as const) as [readonly [Vec3, Vec3], readonly [Vec3, Vec3], readonly [Vec3, Vec3], readonly [Vec3, Vec3]];
  const fan = (points: readonly Vec3[], look: Look): void => {
    for (let i = 1; i < points.length - 1; i++) facet(mesh, points[0]!, points[i]!, points[i + 1]!, look);
  };
  fan([c0[0], l0, l1, c2[0], c1[0]], skin(1, 0));
  fan([c2[0], l1, apex, c3[0]], skin(2, 0));
  fan([r0, c0[1], c1[1], c2[1], r1], skin(1, 0));
  fan([r1, c2[1], c3[1], apex], skin(2, 0));
  facet(mesh, apex, c3[1], c3[0], skin(2, 0));
  // The broken edge is as thick as the bell.
  const broken = { color: scale(C.shine, 0.75) };
  for (const [a, b] of [[l0, l1], [l1, apex], [apex, r1], [r1, r0]] as const) {
    facet(mesh, a, deep(a), deep(b), broken);
    facet(mesh, a, deep(b), b, broken);
  }
  // Inside: a dark throat, seen when it tips.
  const lip = ringAt([1.28, 0.95]);
  const walls = [lip, ringAt([1.15, 0.96]), ringAt([1.12, 1.35]), ringAt([0.86, 1.75]), ringAt([0.7, 2.5]), ringAt([0.3, 2.9])];
  for (let r = 0; r < walls.length - 1; r++) {
    for (let i = 0; i < SIDES; i++) {
      if (r < 2 && (i === 0 || i === SIDES - 1)) continue;
      const [a, b, j] = [walls[r]!, walls[r + 1]!, (i + 1) % SIDES];
      const look = { color: r === 0 ? scale(C.bronze, 0.6) : scale(blend(C.inside, C.hot, r * 0.16), 0.8 + 0.4 * dice(r, i, 5)) };
      facet(mesh, a[i]!, b[i]!, b[j]!, look);
      facet(mesh, a[i]!, b[j]!, a[j]!, look);
    }
  }
  const [w0, w1, w2] = [walls[1]!, walls[2]!, walls[2]!];
  const dark = { color: C.inside };
  fan([w0[0]!, w1[0]!, [apex[0] * 0.88, 1.3, apex[2] * 0.88], deep(l0)], dark);
  fan([w0[1]!, deep(r0), [apex[0] * 0.88, 1.3, apex[2] * 0.88], w2[1]!], dark);
  facet(mesh, w1[0]!, w1[1]!, [apex[0] * 0.88, 1.3, apex[2] * 0.88], dark);
  wear(mesh);
  // The crown on which it hangs.
  for (let i = 0; i < 4; i++) {
    const [s, c] = [Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2)];
    const on = (r: number, y: number, w: number): Row => [s * r, y, c * r, w, w * 0.85];
    limb(mesh, [on(0.25, 3.36, 0.075), on(0.31, 3.5, 0.068), on(0.312, 3.61, 0.064), on(0.24, 3.71, 0.064), on(0.06, 3.73, 0.064)], facets(C.bronze, 14 + i, C.shine, 0.35), { sides: 6, front: [c, 0, -s], ends: "none" });
  }
  limb(mesh, [[0, 3.4, 0, 0.1, 0.1], [0, 3.8, 0, 0.09, 0.09]], facets(C.bronze, 19, C.dusk, 0.6), { sides: 6, ends: "none" });
  return [{ bone: "bell", mesh }, { bone: "shard", mesh: shard }];
}

/** The glow that hangs in the throat, above the clapper. */
function throat(): Part {
  const mesh = new PaintMesh();
  const n = 10;
  for (let i = 0; i < n; i++) {
    const at = (k: number, r: number, y: number): Vec3 => [Math.sin((k / n) * Math.PI * 2) * r, y, Math.cos((k / n) * Math.PI * 2) * r];
    facet(mesh, at(i + 1, 0.42, 2.3), at(i, 0.42, 2.3), [0, 2.62, 0], { color: scale(C.throat, 0.8 + 0.3 * dice(i, 1, 3)) });
  }
  return { bone: "bell", lit: "threat", mesh };
}

// ---------- The crack ----------

type Vein = readonly (readonly [x: number, y: number, half: number])[];
/** From where the crack forks down, it is as wide as it must be to be seen from the far side of the dial. */
const wider = (line: Vein): Vein => line.map(([x, y, half]) => [x, y, half * (1 + 0.45 * Math.min(1, Math.max(0, (2.2 - y) / 0.25)))]);
const VEINS: readonly Vein[] = ([
  [[0.071, 2.6, 0.001], [0.04, 2.42, 0.013], [0.012, 2.28, 0.018], [-0.044, 2.18, 0.03], [-0.062, 2.12, 0.04]],
  [[-0.05, 2.14, 0.034], [-0.175, 2.085, 0.036], [-0.205, 2.05, 0.036], [-0.215, 1.915, 0.03], [-0.262, 1.795, 0.036], [-0.332, 1.616, 0.034], [-0.455, 1.497, 0.018], [-0.52, 1.335, 0.001]],
  [[-0.19, 2.08, 0.018], [-0.289, 2.152, 0.01], [-0.383, 2.215, 0.001]],
  [[-0.045, 2.15, 0.03], [0.014, 1.965, 0.028], [0.095, 1.874, 0.03], [0.125, 1.735, 0.029], [0.165, 1.616, 0.028], [0.243, 1.497, 0.031], [0.258, 1.36, 0.028], [0.262, 1.27, 0.022]],
] satisfies Vein[]).map(wider);
/** Two bands along a line on the skin: bent over every edge of the bell that it crosses. */
function vein(mesh: PaintMesh, line: Vein, proud: number, more: number, look: (i: number) => Look): void {
  const fine: [number, number, number][] = [];
  line.forEach(([x, y, w], i) => {
    const last = line[i - 1];
    if (last) {
      // Every edge between two bands, and the upright one between two fields.
      const beside = (k: number): number => Math.abs(last[0] + (x - last[0]) * k) - radiusAt(last[1] + (y - last[1]) * k) / 2;
      const upright = beside(0) * beside(1) < 0 ? [beside(0) / (beside(0) - beside(1))] : [];
      const between = [...OUTLINE.map(([, h]) => (h - last[1]) / (y - last[1])), ...upright].filter((k) => k > 0.03 && k < 0.97).sort((a, b) => a - b);
      for (const k of between) fine.push([last[0] + (x - last[0]) * k, last[1] + (y - last[1]) * k, last[2] + (w - last[2]) * k]);
    }
    fine.push([x, y, w]);
  });
  const edges = fine.map(([x, y, w], i) => {
    const [a, b] = [fine[Math.max(0, i - 1)]!, fine[Math.min(fine.length - 1, i + 1)]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const wide = w + more * Math.min(1, w * 60);
    // Straight across where the line runs down, so that it lies on the edges of the bands.
    const steep = Math.abs(b[1] - a[1]) / long > 0.55;
    const [sx, sy] = steep ? [-Math.sign(b[1] - a[1]) * wide, 0] : [(-(b[1] - a[1]) / long) * wide, ((b[0] - a[0]) / long) * wide];
    return [onSkin(x + sx, y + sy, proud), onSkin(x, y, proud + w * 0.25), onSkin(x - sx, y - sy, proud)] as const;
  });
  for (let i = 0; i < edges.length - 1; i++) {
    for (const k of [0, 1] as const) {
      const [p, q, s, u] = [edges[i]![k], edges[i]![k + 1]!, edges[i + 1]![k + 1]!, edges[i + 1]![k]];
      facet(mesh, p, q, u!, look(i + k));
      facet(mesh, u!, q, s, look(i + k));
    }
  }
}
/** What each mark on its bar adds to them: the crack gapes wider, and branches run on over the front and round the shoulders. */
const gaping = (much: number): Vein[] => VEINS.map((line) => line.map(([x, y, half]) => [x, y, half * much]));
const SPLITS: readonly (readonly Vein[])[] = [
  [
    ...gaping(1.4),
    [[0.115, 1.76, 0.03], [0.25, 1.82, 0.028], [0.36, 1.775, 0.03], [0.46, 1.87, 0.024], [0.6, 1.85, 0.001]],
    [[-0.25, 1.81, 0.03], [-0.36, 1.88, 0.03], [-0.47, 1.85, 0.03], [-0.6, 1.95, 0.024], [-0.7, 1.92, 0.001]],
    [[0.03, 2.38, 0.02], [0.12, 2.44, 0.022], [0.2, 2.39, 0.022], [0.32, 2.44, 0.001]],
    [[0.235, 1.49, 0.03], [0.36, 1.45, 0.03], [0.44, 1.36, 0.026], [0.58, 1.31, 0.001]],
  ],
  [
    ...gaping(1.6),
    [[-0.32, 1.63, 0.034], [-0.46, 1.64, 0.036], [-0.58, 1.56, 0.034], [-0.74, 1.62, 0.028], [-0.88, 1.56, 0.001]],
    [[-0.27, 2.14, 0.022], [-0.4, 2.22, 0.028], [-0.5, 2.17, 0.028], [-0.62, 2.29, 0.022], [-0.7, 2.27, 0.001]],
    [[0.08, 1.89, 0.034], [0.2, 2.0, 0.034], [0.3, 1.97, 0.034], [0.41, 2.12, 0.028], [0.54, 2.09, 0.024], [0.65, 2.23, 0.001]],
    [[0.16, 1.63, 0.03], [0.32, 1.62, 0.032], [0.45, 1.56, 0.03], [0.6, 1.63, 0.026], [0.8, 1.57, 0.001]],
  ],
];
/** Drawn a little nearer to the middle of the bell, inside its wall: the bone brings it out. */
function hidden(mesh: PaintMesh): PaintMesh {
  for (let i = 0; i < mesh.data.length; i += 14) for (const k of [0, 2]) mesh.data[i + k]! *= SPLIT.hidden;
  return mesh;
}
function crack(): Part[] {
  const veins = (lines: readonly Vein[], proud: number): [PaintMesh, PaintMesh] => {
    const [dark, glow] = [new PaintMesh(), new PaintMesh()];
    lines.forEach((line, n) => {
      vein(dark, line, proud + 0.006 + n * 0.0007, 0.024, () => ({ color: scale(C.dusk, 0.35) }));
      vein(glow, line, proud + 0.014 + n * 0.001, 0, (i) => ({ color: i % 3 ? C.amber : C.core }));
    });
    return [dark, glow];
  };
  const [dark, glow] = veins(VEINS, 0);
  const [seal, gap] = [new PaintMesh(), new PaintMesh()];
  VEINS.forEach((line, n) => {
    vein(seal, line, 0.026 + n * 0.0007, 0.03, (i) => ({ color: scale(C.bronze, 0.92 + 0.16 * dice(i, n, 51)) }));
    vein(gap, line, 0.03 + n * 0.0007, 0.02, () => ({ color: hex("#05030a") }));
  });
  return [{ bone: "bell", mesh: dark }, { bone: "bell", lit: "weak", mesh: glow }, { bone: "seal", mesh: hidden(seal) }, { bone: "gap", mesh: hidden(gap) }, ...SPLITS.flatMap((lines, n): Part[] => {
    const [soot, amber] = veins(lines, 0.006 + n * 0.008);
    return [{ bone: `split${n + 1}`, mesh: hidden(soot) }, { bone: `split${n + 1}`, lit: "weak", mesh: hidden(amber) }];
  })];
}

// ---------- The yoke ----------

function yoke(): Part[] {
  const [mesh, off] = [new PaintMesh(), new PaintMesh()];
  const beam = [[-1.243, 3.65, 4.03, 0.11], [-1.21, 3.61, 4.077, 0.14], [-0.68, 3.61, 4.105, 0.15], [BREAK, 3.67, 4.116, 0.159], [-0.5, 3.735, 4.13, 0.17], [-0.3, 3.745, 4.15, 0.185], [0, 3.76, 4.184, 0.185], [0.3, 3.745, 4.15, 0.185], [0.5, 3.735, 4.13, 0.17], [0.68, 3.61, 4.105, 0.15], [1.21, 3.61, 4.077, 0.14], [1.243, 3.65, 4.03, 0.11]] as const;
  // Two pieces, though nobody sees it until it breaks: then splinters stand out of both.
  for (const [into, rows, first] of [[off, beam.slice(0, 4), 0], [mesh, beam.slice(3), 3]] as const) loft(into, rows.map(([x, low, high, d]): Vec3[] => {
    const b = 0.035;
    return [[x, low, d - b], [x, low, b - d], [x, low + b, -d], [x, high - b, -d], [x, high, b - d], [x, high, d - b], [x, high - b, d], [x, low + b, d]];
  }), (r, i) => ({ color: scale(blend(C.wood, i === 4 ? C.grain : C.split, i === 4 ? 0.5 : i === 0 ? 0.55 : dice(r + first, i, 31) * 0.35), 0.86 + 0.3 * dice(i, r + first, 32)) }));
  for (const [y, z, long, wide] of [[4.03, 0.07, 0.2, 0.07], [3.95, -0.06, 0.27, 0.08], [3.86, 0.08, 0.13, 0.075], [3.8, -0.05, 0.19, 0.07], [3.74, 0.04, 0.1, 0.06], [3.98, 0.0, 0.11, 0.08]] as const) {
    for (const [into, way] of [[mesh, -1], [off, 1]] as const) {
      const x = BREAK - way * 0.02;
      const corners = [0, 1, 2, 3].map((i): Vec3 => [x, y + (way > 0 ? -0.03 : 0) + Math.cos(i * 1.571) * wide, z * way + Math.sin(i * 1.571) * wide * 0.7]);
      const tip: Vec3 = [x + way * long, y + 0.02, z * way];
      corners.forEach((p, i) => {
        const q = corners[(i + 1) % 4]!;
        facet(into, way > 0 ? p : q, way > 0 ? q : p, tip, { color: scale(C.grain, 1.1 + 0.35 * dice(i, y, 33)) });
      });
    }
  }
  // Splits in the wood, dark and thin, and two notches.
  const split = (x: number, y: number, long: number, wide: number): void => {
    for (const side of [1, -1]) {
      const z = (Math.abs(x) < 0.5 ? 0.189 : Math.abs(x) < 0.7 ? 0.168 : 0.153) * side;
      const [a, b, c, d]: Vec3[] = [[x - long, y, z], [x, y - wide, z], [x + long, y + 0.01, z], [x + long * 0.2, y + wide, z]];
      const points = side > 0 ? [a!, b!, c!, d!] : [d!, c!, b!, a!];
      const into = x < BREAK ? off : mesh;
      facet(into, points[0]!, points[1]!, points[2]!, { color: C.split });
      facet(into, points[0]!, points[2]!, points[3]!, { color: C.split });
    }
  };
  for (const [x, y, long, wide] of [[-0.82, 3.95, 0.12, 0.009], [-0.8, 3.76, 0.13, 0.011], [-0.84, 3.86, 0.1, 0.006], [0.8, 3.7, 0.13, 0.009], [0.79, 3.93, 0.12, 0.011], [0.82, 3.82, 0.11, 0.006], [0.0, 3.89, 0.26, 0.01], [-0.06, 4.05, 0.22, 0.008], [0.02, 3.81, 0.2, 0.007], [0.38, 3.99, 0.09, 0.009], [-0.42, 3.9, 0.1, 0.01], [-0.6, 4.02, 0.06, 0.03], [0.6, 3.86, 0.06, 0.028], [-0.6, 3.82, 0.07, 0.008], [0.6, 4.02, 0.07, 0.008]] as const) split(x, y, long, wide);
  // The year rings of the sawn ends, split from the middle.
  for (const side of [1, -1]) {
    const end = (y: number, z: number): Vec3 => [side * 1.2465, y, z];
    const fan = (points: Vec3[], color: Rgb): void => {
      const at = side > 0 ? points : [...points].reverse();
      for (let i = 1; i < at.length - 1; i++) facet(side > 0 ? mesh : off, at[0]!, at[i]!, at[i + 1]!, { color });
    };
    const oval = (ry: number, rz: number, off: number): Vec3[] => Array.from({ length: 8 }, (_, i) => {
      const [x, y, z] = end(3.84 + Math.cos((i / 8) * Math.PI * 2 + 0.3) * ry, 0.005 + Math.sin((i / 8) * Math.PI * 2 + 0.3) * rz);
      return [x + side * off, y, z];
    });
    fan(oval(0.15, 0.085, 0), scale(C.wood, 0.72));
    fan(oval(0.115, 0.062, 0.001), scale(C.grain, 0.85));
    fan(oval(0.075, 0.04, 0.002), scale(C.wood, 0.7));
    fan(oval(0.04, 0.02, 0.003), scale(C.grain, 0.9));
    fan([[side * 1.251, 3.85, 0.004], [side * 1.251, 3.9, -0.012], [side * 1.251, 4.0, 0.03], [side * 1.251, 3.91, 0.008]], C.split);
  }
  for (const side of [1, -1]) {
    // Plates before and behind, a third over the top, and bolts.
    const strap = (mesh: PaintMesh, x0: number, x1: number, low: number, high: number, z: number, wide: number): void => {
      const iron = facets(C.iron, 41, C.edge, 0.3);
      const at = (x: number, y: number, zz: number): Vec3 => [x * side, y, zz];
      const slab = (a: Vec3[], b: Vec3[], seed: number): void => loft(mesh, side > 0 ? [a, b] : [[...a].reverse(), [...b].reverse()], (r, i) => iron(r + seed, i));
      for (const face of [1, -1]) {
        const [n, f] = face > 0 ? [z, z + 0.04] : [-z - 0.04, -z];
        slab([at(x1 - wide, low, f), at(x1 + wide, low, f), at(x1 + wide, low, n), at(x1 - wide, low, n)], [at(x0 - wide, high, f), at(x0 + wide, high, f), at(x0 + wide, high, n), at(x0 - wide, high, n)], 3 + face);
        for (const k of [0.2, 0.8]) bolt(mesh, at(x1 + (x0 - x1) * k, low + (high - low) * k, face > 0 ? f : n), [0, 0, face], 0.028, { color: C.edge });
      }
      slab([at(x0 - wide, high - 0.035, z + 0.04), at(x0 + wide, high - 0.035, z + 0.04), at(x0 + wide, high - 0.035, -z - 0.04), at(x0 - wide, high - 0.035, -z - 0.04)], [at(x0 - wide, high, z + 0.03), at(x0 + wide, high, z + 0.03), at(x0 + wide, high, -z - 0.03), at(x0 - wide, high, -z - 0.03)], 9);
    };
    strap(side > 0 ? mesh : off, 0.965, 0.965, 3.577, 4.12, 0.148, 0.052);
    strap(mesh, 0.3, 0.155, 3.56, 4.185, 0.19, 0.052);
    bolt(mesh, [0.31 * side, 4.18, 0.19], [0, 1, 0], 0.028, { color: C.edge });
    bolt(mesh, [0.31 * side, 4.18, -0.19], [0, 1, 0], 0.028, { color: C.edge });
  }
  return [{ bone: "yoke", mesh }, { bone: "endR", mesh: off }];
}

/** The two hangers in which the yoke is held: an iron clasp over the beam, with a lump of amber in it before and behind. */
function hangers(): Part[] {
  return ([1, -1] as const).map((side): Part => {
    const mesh = new PaintMesh();
    const iron = facets(C.iron, 43, C.edge, 0.3);
    const [cx, cy] = [HANGER[0] * side, HANGER[1]];
    const slab = (y0: number, y1: number, half: number, deep: number, seed: number): void => loft(mesh, [y0, y1].map((y): Vec3[] => [[cx + half, y, deep], [cx + half, y, -deep], [cx - half, y, -deep], [cx - half, y, deep]]), (r, i) => iron(r + seed, i));
    // The clasp: a foot under the beam, two cheeks, and a head over it with a ring to lift it by.
    slab(3.66, 3.73, 0.12, 0.25, 1);
    slab(4.15, 4.23, 0.15, 0.25, 4);
    slab(4.23, 4.28, 0.08, 0.12, 6);
    for (const face of [1, -1]) {
      // Taller than it is wide: two round ones would look like a second pair of eyes.
      const at = (r: number, out: number): Vec3[] => ([[0, 1], [-0.6, 0.5], [-0.6, -0.5], [0, -1], [0.6, -0.5], [0.6, 0.5]] as const).map(([x, y]): Vec3 => [cx + x * r * face, cy + y * r, out * face]);
      loft(mesh, [at(0.3, 0.17), at(0.3, 0.24), at(0.25, 0.275), at(0.235, 0.25)], (r, i) => iron(r + 8 + face, i));
      loft(mesh, [at(0.24, 0.24), at(0.2, 0.31), at(0.1, 0.345)], (r, i) => ({ color: scale(dice(r, i, 44) > 0.45 ? C.core : C.amber, 0.9 + 0.2 * dice(i, r, 45)), glow: 0.8 }));
      for (const way of [1, -1]) bolt(mesh, [cx + way * 0.2, cy, face * 0.24], [0, 0, face], 0.028, { color: C.edge });
    }
    return { bone: side > 0 ? "piece-left" : "piece-right", mesh };
  });
}

// ---------- What it has twice ----------

/** Where each toe leaves the foot and where it ends: x, z, x, z. */
const TOES = [[0.6, 0.2, 0.645, 0.45], [0.73, 0.2, 0.82, 0.43], [0.83, 0.13, 0.965, 0.31]] as const;

function leftParts(): Part[] {
  const parts: Part[] = [];
  const add = (bone: string, draw: (mesh: PaintMesh) => void, lit?: Part["lit"]): void => {
    const mesh = new PaintMesh();
    draw(mesh);
    parts.push({ bone, mesh, ...(lit && { lit }) });
  };
  const carve = (bone: string, dim: number, draw: (mesh: PaintMesh) => void): void => add(bone, (mesh) => {
    draw(mesh);
    weathered(mesh, dim);
  });

  // The eye is a slit in the bronze: a dark hollow, a glow that can narrow, and the brow above it.
  const eyeAt = (points: readonly (readonly [number, number])[], proud: number): Vec3[] => points.map(([x, y]) => onSkin(x, y, proud));
  /** A flat shape on the skin, bent where the bell has its edge. */
  const slit = (mesh: PaintMesh, points: readonly (readonly [number, number])[], proud: number, look: (outer: boolean, i: number) => Look): void => {
    const edge = 0.3985;
    for (const outer of [false, true]) {
      const kept: [number, number][] = [];
      points.forEach(([x, y], i) => {
        const [nx, ny] = points[(i + 1) % points.length]!;
        if (x > edge === outer) kept.push([x, y]);
        if (x > edge !== nx > edge) kept.push([edge, y + ((ny - y) * (edge - x)) / (nx - x)]);
      });
      const at = eyeAt(kept, proud);
      for (let i = 1; i < at.length - 1; i++) facet(mesh, at[0]!, at[i]!, at[i + 1]!, look(outer, i));
    }
  };
  add("bell", (mesh) => {
    slit(mesh, [[0.153, 2.598], [0.381, 2.535], [0.54, 2.625], [0.593, 2.757], [0.4, 2.742], [0.332, 2.727]], 0.006, () => ({ color: scale(C.dusk, 0.25) }));
    // The hollow of the cheek below.
    const [a, b, c, d] = eyeAt([[0.17, 2.585], [0.392, 2.4], [0.53, 2.6], [0.392, 2.53]], 0.005) as [Vec3, Vec3, Vec3, Vec3];
    facet(mesh, a, b, d, { color: scale(C.bronze, 0.6) });
    facet(mesh, b, c, d, { color: scale(C.bronze, 0.42) });
  });
  add("eye", (mesh) => {
    slit(mesh, [[0.205, 2.6], [0.352, 2.572], [0.481, 2.628], [0.53, 2.722], [0.361, 2.706]], 0.012, () => ({ color: C.ember }));
    slit(mesh, [[0.27, 2.61], [0.36, 2.596], [0.45, 2.638], [0.47, 2.68], [0.365, 2.675]], 0.02, () => ({ color: C.glare }));
  }, "threat");
  add("brow", (mesh) => {
    const [a, b, c, d, e] = [onSkin(0.13, 2.6, 0.004), onSkin(0.375, 2.745, 0.004), onSkin(0.6, 2.775, 0.002), onSkin(0.37, 2.86, 0.002), onSkin(0.13, 2.73, 0.002)];
    const [p, q] = [onSkin(0.15, 2.655, 0.075), onSkin(0.375, 2.785, 0.085)];
    const [lit, dim] = [{ color: scale(C.shine, 0.9) }, { color: scale(C.dusk, 0.8) }];
    for (const [x, y, z, look] of [[a, b, q, dim], [a, q, p, dim], [b, c, q, dim], [q, c, d, lit], [p, q, d, lit], [p, d, e, lit], [a, p, e, dim]] as const) facet(mesh, x, y, z, look);
  });

  // An iron collar on the shoulder, with studs.
  add("bell", (mesh) => {
    const iron = facets(C.iron, 51, C.rust, 0.25);
    const on = (x: number, r: number): Row => [x, 2.6, 0, r, r];
    limb(mesh, [on(0.7, 0.24), on(0.85, 0.25)], facets(C.dusk, 52), { sides: 10, ends: "none" });
    limb(mesh, [on(0.845, 0.24), on(0.85, 0.3), on(0.865, 0.318), on(0.95, 0.318), on(0.965, 0.3), on(0.968, 0.235)], (r, i) => (r === 1 || r === 3 ? { color: C.edge } : iron(r, i)), { sides: 12, ends: "none" });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const out: Vec3 = [0, c, s];
      if (i % 2) bolt(mesh, [0.907, 2.6 + c * 0.318, s * 0.318], out, 0.03, { color: C.edge });
      else limb(mesh, [[0.907, 2.6 + c * 0.305, s * 0.305, 0.042, 0.042], [0.907, 2.6 + c * 0.35, s * 0.35, 0.004, 0.004]], { color: C.edge }, { sides: 4, front: [1, 0, 0], ends: "none" });
    }
  });

  // The arm: a boulder on the shoulder, muscle in long wedges, and a boulder in the elbow so that no bend shows a gap.
  // What runs on into the bell slides with the arm but does not turn with it, or it would come out of the wall.
  carve("stub", 0.6, (mesh) => limb(mesh, [[0.66, 2.59, 0, 0.17, 0.17], [0.7, 2.59, 0, 0.2, 0.2], [1.0, 2.6, 0, 0.2, 0.2], [1.08, 2.6, 0, 0.12, 0.12]], block(60)));
  // The arms sit on an iron axle, which is seen when the turn pulls them out.
  add("stub", (mesh) => {
    const iron = facets(C.iron, 54, C.rust, 0.4);
    limb(mesh, [[-0.12, 2.6, 0, 0.115, 0.115], [0.7, 2.6, 0, 0.115, 0.115]], iron, { sides: 8 });
    for (const x of [0.02, 0.22, 0.42, 0.62]) limb(mesh, [[x - 0.04, 2.6, 0, 0.115, 0.115], [x - 0.025, 2.6, 0, 0.16, 0.16], [x + 0.025, 2.6, 0, 0.16, 0.16], [x + 0.04, 2.6, 0, 0.115, 0.115]], (r, i) => (r === 1 ? { color: C.edge } : iron(r, i)), { sides: 8, ends: "none" });
  });
  carve("arm", 1, (mesh) => carved(mesh, [[0.84, 2.6, 0, 0.14, 0.14], [0.95, 2.6, 0, 0.205, 0.205], [1.12, 2.585, -0.01, 0.235, 0.25], [1.24, 2.42, -0.02, 0.24, 0.25], [1.33, 2.2, 0, 0.23, 0.235], [1.41, 2.02, 0.01, 0.235, 0.225], [1.48, 1.89, 0.02, 0.22, 0.22], [1.52, 1.82, 0.02, 0.14, 0.15]], [
    // Biceps, triceps, the inside and the back, and the two halves of the shoulder over them.
    [[2.9, 0.45, 0.5, 0.0], [3.8, 0.35, 0.66, 0.045], [4.9, 0.25, 0.55, 0.035], [5.7, 0.2, 0.3, 0.01]],
    [[2.8, -1.35, 0.5, 0.0], [3.8, -1.2, 0.62, 0.035], [4.8, -1.3, 0.55, 0.03], [5.8, -1.45, 0.35, 0.02]],
    [[1.6, 1.7, 0.5, 0.0], [3.2, 1.65, 0.5, 0.02], [5.3, 1.6, 0.42, 0.015]],
    [[1.5, -2.95, 0.55, 0.01], [3.2, -2.9, 0.68, 0.04], [5.4, -2.85, 0.45, 0.02]],
    [[1.4, -2.55, 0.4, 0.02], [2.2, -2.5, 0.5, 0.05], [3.3, -2.35, 0.24, 0.03]],
    [[1.3, -0.15, 0.62, 0.02], [2.1, -0.2, 0.7, 0.06], [2.7, -0.3, 0.62, 0.05], [3.4, -0.5, 0.25, 0.03]],
    [[1.3, -1.6, 0.66, 0.02], [2.1, -1.62, 0.72, 0.06], [2.8, -1.7, 0.6, 0.05], [3.5, -1.75, 0.28, 0.03]],
  ], 61));
  carve("fore", 1, (mesh) => {
    carved(mesh, [[1.45, 1.99, 0, 0.16, 0.16], [1.5, 1.88, 0.01, 0.24, 0.24], [1.59, 1.68, 0.06, 0.3, 0.28], [1.665, 1.48, 0.13, 0.31, 0.3], [1.72, 1.27, 0.24, 0.29, 0.3], [1.765, 1.08, 0.37, 0.26, 0.27], [1.78, 0.96, 0.44, 0.22, 0.22]], [
      // They run round it from the elbow behind to the wrist in front.
      [[1.1, 0.75, 0.42, 0.01], [2.1, 0.7, 0.5, 0.045], [3.2, 0.75, 0.46, 0.04], [4.6, 0.85, 0.34, 0.02]],
      [[1.0, 1.75, 0.45, 0.01], [2.3, 1.75, 0.5, 0.035], [4.9, 1.85, 0.42, 0.02]],
      [[1.0, 2.85, 0.5, 0.02], [2.3, 2.85, 0.56, 0.04], [5.0, 2.95, 0.46, 0.025]],
      [[0.8, -2.3, 0.4, 0.03], [2.0, -2.15, 0.48, 0.055], [3.4, -2.05, 0.44, 0.045], [5.1, -2.15, 0.34, 0.02]],
      [[2.4, -2.62, 0.2, 0.02], [3.4, -2.62, 0.42, 0.045], [4.6, -2.68, 0.36, 0.03], [5.3, -2.7, 0.2, 0.02]],
      [[0.7, -1.35, 0.36, 0.02], [1.8, -1.2, 0.46, 0.06], [3.0, -1.0, 0.44, 0.055], [4.4, -0.95, 0.22, 0.03]],
      [[1.0, -0.3, 0.38, 0.01], [2.0, -0.25, 0.46, 0.055], [2.9, -0.15, 0.36, 0.045], [3.6, -0.05, 0.14, 0.02]],
      [[3.1, -0.35, 0.2, 0.02], [3.9, -0.15, 0.5, 0.04], [5.2, -0.1, 0.55, 0.03]],
      [[2.7, -1.5, 0.26, 0.02], [3.9, -1.45, 0.44, 0.04], [5.3, -1.3, 0.5, 0.03]],
    ], 64);
    // The point of the elbow.
    chunk(mesh, [1.52, 2.0, -0.12], [1.6, 1.74, -0.2], 0.2, 0.17, block(65), [0, 0, -1]);
  });
  carve("fist", 1, (mesh) => {
    const across = ACROSS;
    carved(mesh, [[1.75, 1.1, 0.36, 0.19, 0.19], [1.78, 0.97, 0.45, 0.27, 0.28], [1.83, 0.78, 0.56, 0.28, 0.33], [1.88, 0.56, 0.67, 0.27, 0.36], [1.89, 0.42, 0.72, 0.2, 0.33]], [
      // The back of the hand, in three planes that fan out from the wrist to the knuckles; and its two edges.
      [[0.7, -2.05, 0.3, 0.02], [2.0, -2.02, 0.32, 0.05], [3.5, -2.05, 0.3, 0.035]],
      [[0.6, -1.5, 0.26, 0.02], [2.0, -1.45, 0.27, 0.06], [3.5, -1.45, 0.26, 0.04]],
      [[0.7, -0.95, 0.3, 0.02], [2.0, -0.88, 0.32, 0.05], [3.5, -0.85, 0.3, 0.035]],
      [[0.7, -0.05, 0.6, 0.01], [2.0, -0.05, 0.55, 0.03], [3.2, -0.05, 0.5, 0.02]],
      [[0.7, 3.05, 0.62, 0.01], [2.0, 3.05, 0.6, 0.03], [3.4, 3.05, 0.55, 0.02]],
    ], 71, { sides: 8 });
    for (let i = 0; i < 4; i++) {
      const k = (1.5 - i) * 0.182;
      const at = (x: number, y: number, z: number): Vec3 => along([x, y, z], across, k);
      const small = i === 3 ? 0.88 : 1;
      chunk(mesh, at(2.0, 0.6, 0.66), at(1.97, 0.235, 0.75), 0.2 * small, 0.115, block(72 + i, 0.35), across);
    }
    chunk(mesh, [1.78, 0.98, 0.72], [1.46, 0.79, 0.9], 0.17, 0.16, block(84, 0.5));
    chunk(mesh, [1.5, 0.85, 0.89], [1.375, 0.55, 0.93], 0.14, 0.15, block(85, 0.4));
    chunk(mesh, [1.385, 0.6, 0.93], [1.41, 0.35, 0.9], 0.13, 0.14, block(86, 0.2));
  });

  // Four fingers side by side from the front to the back, the first one highest, bent in over the palm.
  carve("grip", 1, (mesh) => {
    for (let i = 0; i < 4; i++) {
      const at = (x: number, y: number, z: number): Vec3 => along([x, y, z], ACROSS, (1.5 - i) * 0.182);
      const small = i === 3 ? 0.88 : 1;
      chunk(mesh, at(2.02, 0.31, 0.745), at(1.5, 0.36, 0.72), 0.19 * small, 0.115, block(76 + i, 0.1), ACROSS);
      chunk(mesh, at(1.54, 0.33, 0.72), at(1.56, 0.62, 0.66), 0.17 * small, 0.112, block(80 + i, 0.25), ACROSS);
    }
  });

  // The leg: short and thick, with a kneecap, and a gargoyle's foot.
  carve("thigh", 0.72, (mesh) => carved(mesh, [[0.53, 1.42, -0.02, 0.15, 0.16], [0.55, 1.25, 0, 0.2, 0.21], [0.6, 0.98, 0.05, 0.215, 0.215], [0.64, 0.78, 0.08, 0.2, 0.19], [0.64, 0.62, 0.08, 0.16, 0.16]], [
    [[0.8, 0.55, 0.45, 0.0], [2.0, 0.55, 0.52, 0.03], [3.3, 0.5, 0.3, 0.02]],
    [[0.8, -0.5, 0.45, 0.0], [2.0, -0.5, 0.5, 0.035], [3.4, -0.45, 0.28, 0.02]],
    [[0.8, -1.65, 0.5, 0.0], [2.0, -1.65, 0.6, 0.03], [3.5, -1.6, 0.4, 0.01]],
    [[0.8, 1.65, 0.5, 0.0], [2.0, 1.65, 0.55, 0.02], [3.5, 1.6, 0.4, 0.01]],
    [[0.8, 3.14, 0.7, 0.0], [2.0, 3.14, 0.75, 0.03], [3.5, 3.14, 0.5, 0.01]],
  ], 91));
  carve("shin", 0.82, (mesh) => {
    carved(mesh, [[0.635, 0.74, 0.07, 0.15, 0.16], [0.625, 0.6, 0.07, 0.185, 0.18], [0.612, 0.44, 0.04, 0.172, 0.165], [0.608, 0.3, 0.02, 0.145, 0.15], [0.61, 0.14, -0.03, 0.15, 0.14]], [
      [[1.0, 0.45, 0.4, 0.01], [2.0, 0.42, 0.46, 0.03], [3.6, 0.45, 0.5, 0.015]],
      [[1.0, -0.5, 0.4, 0.01], [2.0, -0.5, 0.46, 0.03], [3.6, -0.5, 0.44, 0.015]],
      [[0.7, -1.7, 0.6, 0.01], [1.8, -1.7, 0.66, 0.035], [3.5, -1.65, 0.55, 0.01]],
      [[0.7, 1.7, 0.6, 0.01], [1.8, 1.7, 0.6, 0.025], [3.5, 1.65, 0.5, 0.01]],
      [[0.6, 3.14, 0.6, 0.02], [1.6, 3.14, 0.66, 0.045], [3.4, 3.14, 0.4, 0.015]],
    ], 92);
    chunk(mesh, [0.645, 0.78, 0.17], [0.635, 0.52, 0.18], 0.2, 0.13, block(93, 0.5));
  });
  carve("foot", 0.88, (mesh) => {
    const up = { front: [0, 1, 0] as Vec3, floor: 0 };
    const hide: Paint = (r, i) => ({ color: scale(blend(C.stone, i % 7 === 0 ? C.pale : C.slate, i % 7 === 0 ? 0.5 : i === 1 || i === 6 ? 0.12 : 0.5), 0.94 + 0.12 * dice(r, i, 94)) });
    limb(mesh, [[0.545, 0.08, -0.19, 0.1, 0.07], [0.565, 0.11, -0.1, 0.155, 0.115], [0.62, 0.13, 0.05, 0.19, 0.135], [0.69, 0.1, 0.2, 0.22, 0.105], [0.735, 0.07, 0.3, 0.17, 0.06]], hide, { ...up });
    for (const [n, [bx, bz, tx, tz]] of TOES.entries()) {
      const at = (k: number, y: number, w: number, d: number): Row => [bx + (tx - bx) * k, y, bz + (tz - bz) * k, w, d];
      // Two joints to a toe, with a crease between them.
      limb(mesh, [at(0, 0.09, 0.075, 0.07), at(0.38, 0.115, 0.082, 0.085), at(0.56, 0.095, 0.066, 0.062), at(0.68, 0.1, 0.082, 0.082), at(0.9, 0.08, 0.078, 0.074), at(1.04, 0.06, 0.05, 0.045)], (r, i) => ({ color: scale(r === 1 || r === 2 ? blend(C.stone, C.slate, 0.6) : blend(C.stone, C.pale, i === 0 || i === 5 ? 0.6 : 0.05), 0.92 + 0.12 * dice(n, r, 95)) }), { ...up, sides: 6 });
    }
  });
  add("foot", (mesh) => {
    for (const [bx, bz, tx, tz] of TOES) {
      const at = (k: number, y: number, w: number): Row => [bx + (tx - bx) * k, y, bz + (tz - bz) * k, w, w];
      limb(mesh, [at(0.95, 0.075, 0.044), at(1.3, 0.055, 0.03), at(1.56, 0.004, 0.004)], (_, i) => ({ color: scale(C.claw, i % 2 ? 0.75 : 1) }), { front: [0, 1, 0], floor: 0, sides: 4 });
    }
  });

  // A cord slung round the end of the yoke, and its frayed tail.
  const twist: Paint = (r) => ({ color: r % 2 ? C.cord : C.hemp });
  add("end", (mesh) => {
    const [x, d, low, high] = [1.116, 0.158, 3.585, 4.1];
    const points: Vec3[] = [[x, low, 0], [x, low, d - 0.04], [x, low + 0.06, d], [x, 3.72, d], [x, 3.84, d], [x, 3.96, d], [x, high - 0.05, d], [x, high, d - 0.05], [x, high, 0], [x, high, 0.05 - d], [x, high - 0.05, -d], [x, 3.84, -d], [x, low + 0.06, -d], [x, low, 0.04 - d], [x, low, 0]];
    limb(mesh, points.map((p): Row => [...p, 0.026, 0.026]), twist, { sides: 5, front: [1, 0, 0], ends: "none" });
  });
  const rows = (from: number, to: number, n: number, r: number): Row[] => Array.from({ length: n + 1 }, (_, i): Row => [1.116, from + ((to - from) * i) / n, 0, r, r]);
  add("cord", (mesh) => limb(mesh, rows(3.61, 3.31, 5, 0.026), twist, { sides: 5 }));
  add("tassel", (mesh) => {
    limb(mesh, rows(3.33, 3.22, 2, 0.026), twist, { sides: 5 });
    limb(mesh, [[1.116, 3.24, 0, 0.03, 0.03], [1.116, 3.215, 0, 0.05, 0.05], [1.116, 3.18, 0, 0.05, 0.05], [1.116, 3.155, 0, 0.026, 0.026]], { color: C.cord }, { sides: 6 });
    for (const [x, z, y] of [[0.034, 0.01, 3.05], [-0.036, 0.012, 3.06], [0.002, -0.035, 3.035], [0.008, 0.03, 3.08]] as const) limb(mesh, [[1.116, 3.17, 0, 0.018, 0.018], [1.116 + x * 0.7, 3.11, z * 0.7, 0.014, 0.014], [1.116 + x, y, z, 0.003, 0.003]], { color: C.hemp }, { sides: 4 });
  });
  return parts;
}

// ---------- The clapper ----------

function clapper(): Part[] {
  const [rod, ball, hot, link] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  limb(rod, [[0, 2.45, 0, 0.05, 0.05], [0, 1.2, 0, 0.055, 0.055]], facets(C.iron, 101, C.rust, 0.5), { sides: 6 });
  const rows = [[-0.232, 0.04], [-0.2, 0.12], [-0.115, 0.2], [0, 0.232], [0.115, 0.2], [0.19, 0.13], [0.225, 0.07]] as const;
  limb(ball, rows.map(([y, r]): Row => [0, BALL[1] + y, 0, r, r]), (r, i) => ({ color: scale(blend(C.ball, C.hot, r < 2 ? 0.75 : r === 2 ? 0.35 : 0.05), 0.85 + 0.3 * dice(r, i, 103)) }), { sides: 10 });
  limb(hot, [[0, BALL[1] + 0.2, 0, 0.075, 0.075], [0, BALL[1] + 0.29, 0, 0.06, 0.06], [0, BALL[1] + 0.5, 0, 0.05, 0.05]], (r) => ({ color: r ? scale(C.throat, 0.7) : C.ember }), { sides: 6 });
  limb(link, [0, 1, 2, 3, 4].map((i): Row => [0, 1.6 - (LINK * i) / 4, 0, 0.036, 0.036]), (r) => ({ color: r % 2 ? C.cord : C.hemp }), { sides: 5 });
  return [
    { bone: "clapper", mesh: rod }, { bone: "ball", mesh: ball }, { bone: "hot", lit: "threat", mesh: hot },
    ...Array.from({ length: LINKS }, (_, i): Part => ({ bone: `line${i}`, mesh: link })),
  ];
}

export function bellParts(): Part[] {
  const both = leftParts().flatMap((part) => ["L", "R"].map((side): Part => ({ ...part, bone: named(part.bone, side), mesh: side === "R" ? mirrored(part.mesh) : part.mesh })));
  return [...bell(), throat(), ...crack(), ...yoke(), ...hangers(), ...clapper(), ...both];
}

/** What has broken off, by itself, about its own middle: the end of the yoke, and the piece of the lip. */
export function pieceOf(bone: "endR" | "shard"): PaintMesh {
  const out = new PaintMesh();
  const middle: Vec3 = bone === "shard" ? SHARD : [-0.93, 3.85, 0];
  for (const { mesh } of bellParts().filter((part) => part.bone === bone)) {
    for (let i = 0; i < mesh.data.length; i += 14) {
      const corner = mesh.data.slice(i, i + 14);
      for (const k of [0, 1, 2] as const) corner[k]! -= middle[k];
      out.data.push(...corner);
    }
  }
  return out;
}
