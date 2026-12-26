import { blend, hex, type Look, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part, ring } from "../../arena/creatures/rig";

/** The Queuer's bones and shape, in metres. Numbers are in docs/campaign/reference/views/nightmare-queuer/parts.json. */

export const HIP: Vec3 = [0.095, 0.88, -0.015];
export const KNEE: Vec3 = [0.1, 0.475, -0.006];
export const ANKLE: Vec3 = [0.102, 0.085, -0.01];
/** How far the shoes are turned out, and the ends of a sole along the shoe, from the ankle. */
export const TURNED = 0.42;
export const HEEL = -0.075;
export const TOE = 0.19;
const SHOULDER: Vec3 = [0.225, 1.35, -0.01];
const ELBOW: Vec3 = [0.296, 1.0, -0.022];
export const WRIST: Vec3 = [0.34, 0.63, 0.047];
/** A hand as modelled, for his left: along the fingers, and out of the palm. */
export const HAND = { along: [0.05, -1, 0.1] as Vec3, palm: [-0.88, 0, -0.475] as Vec3 };
/** The way across a hand, from the little finger to the first: fingers bend about it. */
export const ACROSS: Vec3 = [-0.475, 0, 0.88];
/** The two halves of the head turn about this line at its back. */
const HINGE: Vec3 = [0, 1.62, -0.035];
export const PIN: Vec3 = [0.074, 1.302, 0.172];

export const flip = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
/** A point of his left side, on the side asked for. */
const on = (way: number, [x, y, z]: Vec3): Vec3 => [x * way, y, z];

// ---------- The coat ----------

/** Rows of the coat, upwards: up, half width, how far back and how far forward. The first four are where the links of its strands begin and end. */
const COAT = [
  [0.28, 0.28, 0.219, 0.208], [0.52, 0.251, 0.193, 0.2], [0.76, 0.226, 0.174, 0.196], [1.0, 0.214, 0.166, 0.185],
  [1.1, 0.213, 0.171, 0.18], [1.18, 0.226, 0.177, 0.174], [1.26, 0.214, 0.178, 0.167], [1.33, 0.223, 0.171, 0.159], [1.385, 0.244, 0.164, 0.144],
  [1.43, 0.262, 0.155, 0.13], [1.465, 0.229, 0.139, 0.109], [1.505, 0.18, 0.112, 0.083], [1.545, 0.13, 0.08, 0.064],
] as const;
const WAIST = 3;
/** One half of a row, from the front over his left to the middle of the back. Every second point has a strand of its own; those between make the folds. */
const HALF = [
  [-0.03, 1], [0.24, 0.985], [0.5, 0.95], [0.72, 0.8], [0.9, 0.55], [0.985, 0.25], [1, -0.08], [0.96, -0.38], [0.86, -0.64], [0.68, -0.84], [0.46, -0.93], [0.23, -1], [0, -0.96],
] as const;
const COLUMNS = HALF.length * 2 - 1;
const BACK = HALF.length - 1;
/** Where the two front edges are, from the hem up to the waist: below the slit they part, and above it the left one lies over the right. */
const EDGES = { left: [0.062, 0.015, -0.008, -0.007], right: [-0.032, -0.01, 0.008, 0.014] } as const;
/** A point of the coat: its column runs from the left front edge round the back to the right one. */
function onCoat(column: number, row: number): Vec3 {
  const right = column > BACK;
  const [ux, uz] = HALF[right ? COLUMNS - 1 - column : column]!;
  const [up, wide, back, front] = COAT[row]!;
  const edge = column === 0 ? EDGES.left[Math.min(row, WAIST)]! : column === COLUMNS - 1 ? EDGES.right[Math.min(row, WAIST)]! : null;
  // Folds get deeper towards the hem and are lost above the breast.
  const deep = column % 2 && column !== 1 && column !== COLUMNS - 2 ? [0.012, 0.009, 0.005, 0.003, 0.001][row] ?? 0 : 0;
  const x = edge ?? (right ? -ux : ux) * (wide + deep);
  const under = right && column > COLUMNS - 3 ? 0.007 : 0;
  return [x, up + (row === 0 ? (uz > 0 ? 0.03 : 0.02) * uz : 0), uz * (uz > 0 ? front + deep - under : back + deep)];
}

/** One strand of cloth: the points where its three links begin and end, and the way out of the coat there. */
export interface Strand {
  bones: readonly [string, string, string];
  column: number;
  points: readonly Vec3[];
  out: readonly [x: number, z: number];
}
export const STRANDS: readonly Strand[] = Array.from({ length: (COLUMNS + 1) / 2 }, (_, i): Strand => {
  const column = i * 2;
  const [a, b] = [onCoat(Math.max(0, column - 2), 2), onCoat(Math.min(COLUMNS - 1, column + 2), 2)];
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const long = Math.hypot(dx, dz);
  return { bones: ["a", "b", "c"].map((link) => `coat${i}${link}`) as [string, string, string], column, points: [3, 2, 1, 0].map((row) => onCoat(column, row)), out: [-dz / long, dx / long] };
});

// ---------- Bones ----------

const twice = (name: string, parent: string, at: Vec3): Bone[] => ([["L", 1], ["R", -1]] as const).map(([side, way]) => ({
  name: `${name}${side}`, parent: /hips|chest|root|head/.test(parent) ? parent : `${parent}${side}`, at: on(way, at),
}));
/** For his left hand: where each finger begins, bends, bends once more without a joint, and ends; and how thick it is. The last one is the thumb. */
const FINGERS: readonly { points: readonly [Vec3, Vec3, Vec3, Vec3]; r: number }[] = [
  { points: [[0.343, 0.53, 0.108], [0.342, 0.457, 0.116], [0.328, 0.42, 0.112], [0.294, 0.392, 0.097]], r: 0.0165 },
  { points: [[0.364, 0.518, 0.084], [0.364, 0.439, 0.09], [0.345, 0.394, 0.084], [0.305, 0.358, 0.068]], r: 0.017 },
  { points: [[0.378, 0.52, 0.056], [0.38, 0.446, 0.058], [0.362, 0.402, 0.052], [0.322, 0.368, 0.038]], r: 0.0165 },
  { points: [[0.386, 0.532, 0.028], [0.39, 0.471, 0.026], [0.374, 0.436, 0.021], [0.338, 0.405, 0.009]], r: 0.0145 },
  { points: [[0.312, 0.588, 0.078], [0.288, 0.526, 0.109], [0.281, 0.495, 0.117], [0.276, 0.462, 0.115]], r: 0.0175 },
];
export const DIGITS = FINGERS.length;
export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "hips", parent: "root", at: [0, 0.94, 0] },
  { name: "chest", parent: "hips", at: [0, 1.06, -0.01] },
  { name: "head", parent: "chest", at: [0, 1.54, 0.045] },
  { name: "faceL", parent: "head", at: HINGE },
  { name: "faceR", parent: "head", at: HINGE },
  { name: "ticket", parent: "chest", at: PIN },
  { name: "curl", parent: "ticket", at: [PIN[0], 1.215, 0.178] },
  ...twice("thigh", "hips", HIP),
  ...twice("shin", "thigh", KNEE),
  ...twice("foot", "shin", ANKLE),
  // The coat's shoulders go up with the arms, though not as far.
  ...twice("yoke", "chest", [0.09, 1.44, -0.02]),
  ...twice("arm", "yoke", SHOULDER),
  ...twice("fore", "arm", ELBOW),
  ...twice("hand", "fore", WRIST),
  ...FINGERS.flatMap(({ points }, i) => [...twice(`digit${i}`, "hand", points[0]), ...twice(`tip${i}`, `digit${i}`, points[1])]),
  ...STRANDS.flatMap(({ bones, points }) => bones.map((name, i): Bone => ({ name, parent: i ? bones[i - 1]! : "hips", at: points[i]! }))),
];

// ---------- Paint ----------

const C = {
  coat: hex("#7a7b7c"), light: hex("#a3a29c"), dark: hex("#505257"), lining: hex("#2b2c33"), seam: hex("#34353b"),
  head: hex("#a3a29d"), headLight: hex("#c3c1b8"), headDark: hex("#77777a"), neck: hex("#4b4c52"),
  hand: hex("#94938f"), handLight: hex("#b9b7ae"), handDark: hex("#64656b"),
  trousers: hex("#5d5e64"), trousersLight: hex("#777779"), trousersDark: hex("#404148"), shoe: hex("#717277"), shoeLight: hex("#95958f"), sole: hex("#2c2d33"),
  wound: hex("#7d170e"), woundDark: hex("#3d0d0c"), ember: hex("#ff4a22"), hot: hex("#ff5a2a"), deep: hex("#c42a14"),
  paper: hex("#ee8c16"), paperLight: hex("#fca936"), paperDark: hex("#d2740f"), scorched: hex("#4a3320"), pin: hex("#2c2d33"),
};
const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
type Paint = (row: number, side: number) => Look;
/** Flat facets of one colour: a few lighter, a few darker. */
const facets = (base: Rgb, light: Rgb, dark: Rgb, seed: number): Paint => (r, i) => {
  const a = dice(r, i, seed);
  return { color: scale(a > 0.75 ? blend(base, light, 0.4) : a < 0.25 ? blend(base, dark, 0.35) : base, 0.94 + dice(i, r, seed + 3) * 0.12) };
};
/** Cloth on a limb: each side keeps its own value from end to end. */
const strips = (base: Rgb, light: Rgb, dark: Rgb, seed: number): Paint => (r, i) => {
  const a = dice(i, 1, seed);
  return { color: scale(a > 0.62 ? blend(base, light, 0.45) : a < 0.35 ? blend(base, dark, 0.5) : base, 0.94 + dice(r, i, seed) * 0.12) };
};
/** Long folds: light and dark run down the whole coat, and what sticks out is worn. */
function cloth(row: number, column: number): Look {
  const a = dice(column, 1, 7);
  const fold = a > 0.66 ? blend(C.coat, C.light, 0.38) : a < 0.36 ? blend(C.coat, C.dark, 0.42) : C.coat;
  const worn = row === 0 && dice(column, 5, 2) > 0.5 ? blend(fold, C.light, 0.35) : row >= 8 ? blend(fold, C.light, 0.45) : fold;
  // Under the arms it is always dark.
  const armpit = row >= 3 && row <= 7 && [4, 5, 6, 17, 18, 19].includes(column) ? 0.8 : 1;
  return { color: scale(worn, (0.84 + dice(row, column, 4) * 0.2 + Math.min(row, 9) * 0.012) * armpit) };
}

// ---------- Parts ----------

/** An outline with flat sides: +z first, then towards his left, as `loft` wants it. */
function oval(up: number, inner: number, outer: number, back: number, front: number, sides: number, square = 0.75): Vec3[] {
  const [x, z, w, d] = [(inner + outer) / 2, (back + front) / 2, (outer - inner) / 2, (front - back) / 2];
  const bend = (v: number): number => Math.sign(v) * Math.abs(v) ** square;
  return Array.from({ length: sides }, (_, i): Vec3 => {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    return [x + bend(Math.sin(a)) * w, up, z + bend(Math.cos(a)) * d];
  });
}
type Row = readonly [up: number, inner: number, outer: number, back: number, front: number];
/** A limb on his left or right, from its lowest row up; numbers in centimetres. */
function limb(mesh: PaintMesh, way: number, rows: readonly Row[], sides: number, look: Paint, ends: "both" | "first" | "last" | "none" = "both", square?: number): void {
  loft(mesh, rows.map(([up, a, b, back, front]) => (way > 0 ? oval(up / 100, a / 100, b / 100, back / 100, front / 100, sides, square) : oval(up / 100, -b / 100, -a / 100, back / 100, front / 100, sides, square))), look, ends);
}
const step = (from: number, to: number, v: number): number => {
  const k = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** Head: ten rows of up, half width, back and front, and where the crack runs through them: the edge of his right half, and of his left. */
const HEAD: readonly (readonly [up: number, wide: number, back: number, front: number, right: number, left: number])[] = [
  [1.485, 0.016, 0.135, 0.174, 0.001, 0.003], [1.505, 0.044, 0.105, 0.188, -0.002, 0.009], [1.53, 0.066, 0.07, 0.2, -0.001, 0.016], [1.575, 0.093, 0.015, 0.214, -0.011, 0.007], [1.62, 0.107, -0.032, 0.222, -0.009, 0.011],
  [1.665, 0.112, -0.049, 0.219, 0.003, 0.028], [1.71, 0.107, -0.049, 0.209, -0.008, 0.019], [1.75, 0.093, -0.033, 0.189, -0.016, 0.009], [1.78, 0.066, -0.006, 0.156, -0.005, 0.013], [1.8, 0.024, 0.03, 0.11, -0.004, 0.014],
];
const ARC = 7;
/** Half a row of the head from the crack to the back, `much` of its size; the crack's edge stays where it is. */
function halfRow(row: number, way: number, much = 1): Vec3[] {
  const [up, wide, back, front, right, left] = HEAD[row]!;
  const [middle, deep] = [(back + front) / 2, ((front - back) / 2) * much];
  const edge = way > 0 ? left : right;
  const from = Math.asin(Math.max(-0.9, Math.min(0.9, (edge * way) / (wide * much))));
  return Array.from({ length: ARC + 1 }, (_, i): Vec3 => {
    const a = lerp(from, Math.PI, i / ARC);
    return [i === ARC ? 0 : Math.sin(a) * wide * much * way, 1.645 + (up - 1.645) * (much === 1 ? 1 : much + 0.03), middle + Math.cos(a) * deep];
  });
}
function halfHead(way: 1 | -1): PaintMesh {
  const mesh = new PaintMesh();
  const shell = facets(C.head, C.headLight, C.headDark, way > 0 ? 11 : 17);
  const wall = (r: number): Look => ({ color: r % 2 ? C.wound : blend(C.wound, C.ember, 0.35), glow: 0.35 });
  const face = (a: Vec3, b: Vec3, c: Vec3, look: Look): void => (way > 0 ? facet(mesh, a, b, c, look) : facet(mesh, a, c, b, look));
  for (let r = 0; r < HEAD.length - 1; r++) {
    const [low, high] = [halfRow(r, way), halfRow(r + 1, way)];
    const [inLow, inHigh] = [halfRow(r, way, 0.84), halfRow(r + 1, way, 0.84)];
    for (let i = 0; i < ARC; i++) {
      face(low[i]!, low[i + 1]!, high[i + 1]!, shell(r, i));
      face(low[i]!, high[i + 1]!, high[i]!, shell(r, i));
      // Its inside, for when it stands open.
      face(inLow[i + 1]!, inLow[i]!, inHigh[i + 1]!, { color: C.woundDark });
      face(inHigh[i + 1]!, inLow[i]!, inHigh[i]!, { color: C.woundDark });
    }
    face(inLow[0]!, low[0]!, high[0]!, wall(r));
    face(inLow[0]!, high[0]!, inHigh[0]!, wall(r));
  }
  for (const [row, up] of [[0, false], [HEAD.length - 1, true]] as const) {
    const [rim, inner] = [halfRow(row, way), halfRow(row, way, 0.84)];
    for (let i = 0; i < ARC; i++) {
      const [a, b, c, d] = up ? [rim[i]!, rim[i + 1]!, inner[i + 1]!, inner[i]!] : [rim[i + 1]!, rim[i]!, inner[i]!, inner[i + 1]!];
      face(a, b, c, shell(row, i));
      face(a, c, d, shell(row, i));
    }
  }
  return mesh;
}
/** What burns in it. */
function core(): PaintMesh {
  const mesh = new PaintMesh();
  const rows = HEAD.map(([up, wide, back, front], r): Vec3[] => {
    const [middle, deep] = [(back + front) / 2, ((front - back) / 2) * 0.8];
    return Array.from({ length: 10 }, (_, i): Vec3 => {
      const a = ((i + 0.5) / 10) * Math.PI * 2;
      return [Math.sin(a) * wide * 0.76, 1.645 + (up - 1.645) * 0.83, middle + Math.cos(a) * deep * (0.96 + 0.08 * dice(r, i, 5))];
    });
  });
  loft(mesh, rows, (r, i) => {
    // One narrow ridge in front, hotter than the rest and unbroken from chin to crown.
    if (i === 9) return { color: C.hot };
    return { color: i === 0 || i === 8 ? scale(C.ember, 0.9 + 0.1 * dice(r, i, 6)) : C.deep };
  });
  return mesh;
}

/** Corners of the coat's skirt know their strand by where they are. */
const spot = ([x, y, z]: Vec3): string => [x, y, z].map((v) => Math.round(v * 1e5)).join();

function skirt(parts: Part[]): void {
  for (let i = 0; i < STRANDS.length - 1; i++) {
    for (let link = 0; link < 3; link++) {
      const [top, bottom] = [WAIST - link, WAIST - link - 1];
      const share = new Map<string, number>();
      const at = (column: number, row: number): Vec3 => {
        const p = onCoat(column, row);
        share.set(spot(p), (column - i * 2) / 2);
        return p;
      };
      const [outside, inside] = [new PaintMesh(), new PaintMesh()];
      for (const column of [i * 2, i * 2 + 1]) {
        const [a, b, c, d] = [at(column, bottom), at(column + 1, bottom), at(column + 1, top), at(column, top)];
        const [look, lining] = [cloth(bottom, column), { color: scale(C.lining, 0.8 + 0.4 * dice(column, bottom, 9)) }];
        // Which way a square is cut makes the folds twist a little.
        for (const [p, q, r] of (column + bottom) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]] as const) {
          facet(outside, p!, q!, r!, look);
          facet(inside, q!, p!, r!, lining);
        }
      }
      const bend = (p: Vec3): { bone: string; share: number } => ({ bone: STRANDS[i + 1]!.bones[link]!, share: share.get(spot(p)) ?? 0 });
      parts.push({ bone: STRANDS[i]!.bones[link]!, mesh: outside, bend }, { bone: STRANDS[i]!.bones[link]!, mesh: inside, bend });
    }
  }
}

/** The edge of its left half goes on down to the hem, link by link. */
function edge(parts: Part[]): void {
  const { bones, points } = STRANDS[0]!;
  bones.forEach((bone, link) => {
    const mesh = new PaintMesh();
    const [a, b] = [points[link]!, points[link + 1]!];
    mesh.bar([a[0] - 0.001, a[1], a[2] + 0.002], [b[0] - 0.001, b[1], b[2] + 0.002], 0.0032, { color: C.seam }, 4);
    parts.push({ bone, mesh });
  });
}

/** Waist to shoulders. The skirt goes on where it ends, column by column. */
function body(parts: Part[]): void {
  const [low, high, seam] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const rows = COAT.map((_, row) => Array.from({ length: COLUMNS }, (_, column) => onCoat(column, row)));
  const last = COAT.length - 1;
  for (let r = WAIST; r < last; r++) {
    const mesh = r < 7 ? low : high;
    for (let i = 0; i < COLUMNS; i++) {
      const j = (i + 1) % COLUMNS;
      const [a, b, c, d] = [rows[r]![i]!, rows[r]![j]!, rows[r + 1]![j]!, rows[r + 1]![i]!];
      // Between the last column and the first the left half ends, over the right one.
      const look = j === 0 ? { color: C.seam } : cloth(r, i);
      facet(mesh, a, b, c, look);
      facet(mesh, a, c, d, look);
    }
  }
  const top = rows[last]!;
  const middle: Vec3 = [0, COAT[last]![0], 0];
  top.forEach((p, i) => facet(high, p, top[(i + 1) % top.length]!, middle, { color: C.seam }));
  // The edge of the left half, as dark as a drawn line.
  const line = [1.0, 1.1, 1.18, 1.26, 1.33, 1.385, 1.43].map((up, i): Vec3 => [-0.008, up, COAT[WAIST + i]![3] + 0.002]);
  seam.wire(line, 0.0032, { color: C.seam }, 4);
  // The cape seam over his back.
  seam.wire([9, 10, 11, 12, 13, 14, 15].map((c): Vec3 => { const [x, y, z] = onCoat(c, 7); return [x, y + 0.012 * Math.abs(c - 12) * 0.5 - 0.01, z - 0.004]; }), 0.003, { color: C.dark }, 4);
  parts.push(
    { bone: "hips", mesh: low, bend: ([, y]) => ({ bone: "chest", share: step(1.0, 1.16, y) }) },
    { bone: "chest", mesh: high, bend: ([x, y]) => ({ bone: x > 0 ? "yokeL" : "yokeR", share: step(0.09, 0.2, Math.abs(x)) * step(1.3, 1.4, y) }) },
    { bone: "chest", mesh: seam },
  );
}
/** Neck and collar: it stands up behind his head and is open in front. */
function collar(parts: Part[]): void {
  const mesh = new PaintMesh();
  loft(mesh, [ring([0, 1.44, 0.03], 0.062, 0.06, 8), ring([0, 1.52, 0.04], 0.056, 0.058, 8), ring([0, 1.6, 0.045], 0.05, 0.052, 8)], (_, i) => ({ color: scale(C.neck, 0.8 + 0.4 * dice(i, 3, 3)) }));
  const count = 14;
  // From his left front, round the back, to his right front.
  const line = (up: (k: number) => number, wide: number, back: number, front: number): Vec3[] => Array.from({ length: count + 1 }, (_, i): Vec3 => {
    const a = lerp(0.36, Math.PI * 2 - 0.36, i / count);
    const k = Math.abs(i / count - 0.5) * 2; // 0 behind, 1 in front
    return [Math.sin(a) * wide, up(k), Math.cos(a) > 0 ? Math.cos(a) * front : -Math.cos(a) * back];
  });
  const top = (k: number): number => 1.592 - 0.02 * k - 0.075 * k ** 4;
  const rows = [line((k) => 1.5 - 0.055 * k ** 3, 0.142, -0.098, 0.112), line((k) => 1.545 - 0.055 * k ** 3, 0.112, -0.068, 0.1), line(top, 0.094, -0.045, 0.088)];
  const inner = [line((k) => 1.49 - 0.055 * k ** 3, 0.1, -0.06, 0.08), line(top, 0.082, -0.034, 0.078)];
  const paint = facets(C.coat, C.light, C.dark, 21);
  const strip = (a: readonly Vec3[], b: readonly Vec3[], look: (i: number) => Look, turned = false): void => {
    for (let i = 0; i < count; i++) {
      if (turned) {
        facet(mesh, a[i + 1]!, a[i]!, b[i + 1]!, look(i));
        facet(mesh, b[i + 1]!, a[i]!, b[i]!, look(i));
      } else {
        facet(mesh, a[i]!, a[i + 1]!, b[i + 1]!, look(i));
        facet(mesh, a[i]!, b[i + 1]!, b[i]!, look(i));
      }
    }
  };
  strip(rows[0]!, rows[1]!, (i) => paint(0, i));
  strip(rows[1]!, rows[2]!, (i) => paint(1, i));
  strip(rows[2]!, inner[1]!, () => ({ color: C.light }));
  strip(inner[0]!, inner[1]!, (i) => ({ color: scale(C.lining, 0.9 + 0.3 * dice(i, 1, 1)) }), true);
  // Its two front ends are as thick as the cloth.
  for (const i of [0, count]) {
    const corners = [rows[0]![i]!, rows[1]![i]!, rows[2]![i]!, inner[1]![i]!, inner[0]![i]!];
    for (let n = 1; n < corners.length - 1; n++) {
      if (i) facet(mesh, corners[0]!, corners[n + 1]!, corners[n]!, { color: C.dark });
      else facet(mesh, corners[0]!, corners[n]!, corners[n + 1]!, { color: C.dark });
    }
  }
  parts.push({ bone: "chest", mesh });
}

/** The paper: it hangs on one pin, and its lower half curls away from the coat. */
function ticket(parts: Part[]): void {
  const [paper, dark] = [new PaintMesh(), new PaintMesh()];
  const [left, right] = [0.004, 0.142];
  const rows = [[1.309, 0.179], [1.268, 0.183], [1.215, 0.192], [1.172, 0.207], [1.138, 0.223]] as const;
  const across = 4;
  const at = (r: number, i: number, back = 0): Vec3 => {
    const [y, z] = rows[r]!;
    // Torn below, and a little askew.
    const torn = r === rows.length - 1 ? 0.012 * dice(i, 2, 2) - 0.004 : 0;
    const x = lerp(left, right, i / across);
    return [x + (y - 1.3) * 0.03, y + torn + (x - 0.074) * 0.03, z - back - 0.004 * (2 * i / across - 1) ** 2];
  };
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < across; i++) {
      const [a, b, c, d] = [at(r, i), at(r + 1, i), at(r + 1, i + 1), at(r, i + 1)];
      // Brightest in the middle, brown where hands have worn it.
      const look = { color: scale(r === 3 ? blend(C.paper, C.paperDark, 0.6) : r === 1 || (r === 2 && (i === 1 || i === 2)) ? C.paperLight : blend(C.paper, C.paperLight, 0.4), 0.96 + 0.08 * dice(r, i, 8)) };
      facet(paper, a, b, c, look);
      facet(paper, a, c, d, look);
      const [e, f, g, h] = [at(r, i, 0.003), at(r + 1, i, 0.003), at(r + 1, i + 1, 0.003), at(r, i + 1, 0.003)];
      facet(paper, e, g, f, { color: C.paperDark });
      facet(paper, e, h, g, { color: C.paperDark });
    }
  }
  // Below it the coat has gone dark: it has hung there for a long time.
  const patch = [[-0.003, 1.313, 0.1655], [-0.004, 1.128, 0.1795], [0.15, 1.124, 0.1735], [0.151, 1.316, 0.1585]] as const;
  facet(dark, patch[0], patch[1], patch[2], { color: C.scorched });
  facet(dark, patch[0], patch[2], patch[3], { color: C.scorched });
  dark.box(PIN[0], PIN[1] - 0.006, PIN[2] + 0.006, 0.03, 0.011, 0.012, { color: C.pin }, "");
  parts.push({ bone: "ticket", lit: "weak", mesh: paper, bend: ([, y]) => ({ bone: "curl", share: step(1.25, 1.19, y) }) }, { bone: "chest", mesh: dark });
}

function arm(parts: Part[], way: 1 | -1): void {
  const side = way > 0 ? "L" : "R";
  const [sleeve, inside, hand] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const paint = strips(C.coat, C.light, C.dark, 31 + way);
  limb(sleeve, way, [
    [64, 26.8, 40, -2, 11], [70, 26.8, 39.2, -2.8, 10], [80, 26.4, 37.7, -4.2, 8.2], [90, 25.4, 36, -6.2, 5.8], [96.5, 24.7, 35.4, -7.9, 4], [99.5, 23.9, 35.8, -8.9, 3.9], [102.5, 23.7, 34.4, -8.3, 3.4], [109, 22.6, 32.6, -8.5, 4.4],
    [117, 21.8, 31, -8.7, 5.6], [125, 20.6, 30, -8.8, 6.5], [131, 18.4, 29.4, -8.7, 6.8], [136.5, 17, 28.5, -7.9, 6], [141, 18, 26.6, -5.8, 4], [144, 20.4, 24.6, -2.8, 1.2],
  ], 8, (r, i) => {
    const look = paint(r, i);
    const inner = way > 0 ? i > 3 : i < 4;
    return { color: scale(r === 0 ? blend(look.color, C.dark, 0.3) : r > 9 ? blend(look.color, C.light, 0.3) : look.color, inner ? 0.74 : 1.02) };
  }, "last");
  // The dark in the cuff, and the joint that fills a bent sleeve.
  limb(inside, way, [[65, 27.6, 39.2, -1.2, 10.2], [71, 28.5, 38, -1, 8.6]], 8, () => ({ color: C.lining }), "last");
  loft(hand, [[0.62, 0.029, 0.034, 0.345, 0.05], [0.68, 0.025, 0.028, 0.336, 0.038]].map(([up, w, d, x, z]) => ring([x! * way, up!, z!], w!, d!, 6)), () => ({ color: C.handDark }));
  const bones = facets(C.hand, C.handLight, C.handDark, 41 + way);
  // The palm, turned with the row of its knuckles: `u` across it, from the little finger to the first, and `w` through it.
  const slab = (up: number, x: number, z: number, u: number, w: number): Vec3[] => {
    const corners = [[-0.92, 1], [0.92, 1], [1, 0.3], [0.86, -1], [-0.86, -1], [-1, 0.3]].map(([a, b]): Vec3 => {
      const [across, out] = [a! * u, b! * w];
      return on(way, [x + ACROSS[0] * across + 0.88 * out, up, z + ACROSS[2] * across + 0.475 * out]);
    });
    return way > 0 ? corners.reverse() : corners;
  };
  loft(hand, [slab(0.507, 0.366, 0.068, 0.054, 0.0165), slab(0.535, 0.364, 0.069, 0.06, 0.02), slab(0.58, 0.352, 0.06, 0.052, 0.023), slab(0.622, 0.343, 0.052, 0.036, 0.023), slab(0.655, 0.341, 0.048, 0.029, 0.022)], bones);
  parts.push(
    { bone: `arm${side}`, mesh: sleeve, bend: ([, y]) => ({ bone: `fore${side}`, share: step(1.05, 0.95, y) }) }, { bone: `fore${side}`, mesh: inside }, { bone: `hand${side}`, mesh: hand },
  );
  FINGERS.forEach(({ points: [a, b, c, d], r }, i) => {
    const [first, second] = [new PaintMesh(), new PaintMesh()];
    // A bone between two knuckles: thick, thin, thick.
    const bone = (mesh: PaintMesh, from: Vec3, to: Vec3, thick: readonly number[], seed: number): void => {
      const [p, q] = [on(way, from), on(way, to)];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      const [dx, dy, dz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long, (q[2] - p[2]) / long];
      const [ux, uy, uz] = [0, -dz, dy].map((v) => v / Math.hypot(dy, dz)) as [number, number, number];
      const [vx, vy, vz] = [dy * uz - dz * uy, dz * ux - dx * uz, dx * uy - dy * ux];
      const rows = thick.map((t, n): Vec3[] => Array.from({ length: 5 }, (_, s): Vec3 => {
        const [k, turn] = [(n / (thick.length - 1)) * long, (s / 5) * Math.PI * 2];
        const [co, si] = [Math.cos(turn) * t * r, Math.sin(turn) * t * r];
        return [p[0] + dx * k + ux * co + vx * si, p[1] + dy * k + uy * co + vy * si, p[2] + dz * k + uz * co + vz * si];
      }));
      loft(mesh, rows, (n, s) => bones(n + seed, s + i * 7));
    };
    bone(first, a, b, [1.25, 0.86, 1.18], 1);
    bone(second, b, c, [1.18, 0.95], 4);
    bone(second, c, d, [0.98, 0.8, 0.4], 6);
    parts.push({ bone: `digit${i}${side}`, mesh: first }, { bone: `tip${i}${side}`, mesh: second });
  });
}

function leg(parts: Part[], way: 1 | -1): void {
  const side = way > 0 ? "L" : "R";
  const [trouser, shoe] = [new PaintMesh(), new PaintMesh()];
  const paint = strips(C.trousers, C.trousersLight, C.trousersDark, 51 + way);
  limb(trouser, way, [
    [8.4, 3.1, 16.4, -9.2, 7.8], [11.5, 3.2, 16.9, -9, 7.4], [14, 3.5, 16.6, -8.5, 5.8], [25, 3.6, 16.8, -8.3, 6.2], [38, 3.1, 16.8, -8.5, 6.8], [44, 2.8, 16.8, -8.7, 7.1], [47.5, 2.6, 16.8, -8.8, 7.2], [51, 2.4, 16.9, -8.9, 7.3],
    [60, 2.1, 17, -9.2, 7.5], [74, 1.4, 17.5, -10, 8], [88, 0.8, 16.6, -10, 7.4], [94, 3, 14, -6, 5],
  ], 8, paint);
  // Along the shoe: how far, how high, half as wide; from the heel to the toe, and turned out as a whole.
  const out = way * TURNED;
  const at = (x: number, y: number, z: number): Vec3 => [way * ANKLE[0] + x * Math.cos(out) + z * Math.sin(out), y, ANKLE[2] - x * Math.sin(out) + z * Math.cos(out)];
  const slices = [[-0.079, 0.066, 0.03], [-0.06, 0.1, 0.044], [0.02, 0.1, 0.048], [0.075, 0.072, 0.05], [0.14, 0.05, 0.051], [0.185, 0.036, 0.042], [0.204, 0.024, 0.024]] as const;
  const outline = (z: number, high: number, w: number): Vec3[] => [at(w, 0.016, z), at(w * 0.94, lerp(0.016, high, 0.6), z), at(w * 0.5, high, z), at(-w * 0.5, high, z), at(-w * 0.94, lerp(0.016, high, 0.6), z), at(-w, 0.016, z)];
  loft(shoe, slices.map(([z, high, w]) => outline(z, high, w)), facets(C.shoe, C.shoeLight, C.trousersDark, 61 + way));
  const sole = (z: number, w: number): Vec3[] => [at(w, 0, z), at(w, 0.019, z), at(-w, 0.019, z), at(-w, 0, z)];
  loft(shoe, slices.map(([z, , w]) => sole(z + (z > 0.1 ? 0.004 : z < 0 ? -0.003 : 0), w + 0.004)), () => ({ color: C.sole }));
  parts.push(
    { bone: `thigh${side}`, mesh: trouser, bend: ([, y]) => ({ bone: `shin${side}`, share: step(0.525, 0.425, y) }) },
    { bone: `foot${side}`, mesh: shoe },
  );
}

export function queuerParts(): Part[] {
  const parts: Part[] = [{ bone: "faceL", mesh: halfHead(1) }, { bone: "faceR", mesh: halfHead(-1) }, { bone: "head", lit: "threat", mesh: core() }];
  body(parts);
  skirt(parts);
  edge(parts);
  collar(parts);
  ticket(parts);
  for (const way of [1, -1] as const) {
    arm(parts, way);
    leg(parts, way);
  }
  return parts;
}
