import { blend, cross, hex, type Look, norm, PaintMesh, random, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Lit, loft, type Part } from "../../arena/creatures/rig";

/** The Trunk's bones and shape, in centimetres off docs/campaign/reference/views/nightmare-trunk/parts.json: across to its left, up, and ahead. */

const cm = (x: number, y: number, z: number): Vec3 => [x / 100, y / 100, z / 100];
const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------- Arms ----------

export type Side = 1 | -1;
export interface Arm {
  name: string;
  side: Side;
  front: boolean;
  shoulder: Vec3;
  elbow: Vec3;
  /** Where the hand hangs on; as modelled it lies flat on the ground below it. */
  wrist: Vec3;
  /** Which way the fingers point, from straight ahead towards its left. */
  yaw: number;
}
const arm = (front: boolean, side: Side): Arm => {
  const [s, e, w, yaw] = front ? [[36, 44, 17], [48, 27.4, 30], [44.2, 7.5, 28], 0.6] as const : [[27, 34, -16], [25.5, 20, -32], [19.5, 7.5, -33], 0.72] as const;
  const at = (p: readonly [number, number, number]): Vec3 => cm(p[0] * side, p[1], p[2]);
  return { name: (front ? "F" : "B") + (side > 0 ? "L" : "R"), side, front, shoulder: at(s), elbow: at(e), wrist: at(w), yaw: yaw * side };
};
export const ARMS: readonly Arm[] = [arm(true, 1), arm(true, -1), arm(false, 1), arm(false, -1)];
export const FINGERS = [0, 1, 2, 3] as const;

/** Where a finger grows out of the hand: `n` from the thumb's side outwards. */
const knuckle = (one: Arm, n: number): Vec3 => onHand(one, 7.6 - Math.abs(n - 1.3) * 0.5, (n - 1.5) * 2.3, -3.4);
/** A point of a hand: ahead of the wrist along the fingers, away from the thumb, and up from the wrist. */
function onHand({ wrist, yaw, side }: Arm, forth: number, out: number, up: number): Vec3 {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return plus(wrist, cm(s * forth + c * out * side, up, c * forth - s * out * side));
}

/** Metres it comes in one round of its four hands. */
export const STRIDE = 1.6;
/** The hinge of the lid, and how far it stands open as modelled, in degrees. */
export const HINGE: Vec3 = cm(0, 68.4, -27);
export const AJAR = 9;
const RAGS = { front: cm(14, 70, 28.4), low: cm(14, 64, 29.6), side: cm(37.8, 69.5, 13) } as const;

export const BONES: readonly Bone[] = [
  { name: "case", at: [0, 0.426, 0] },
  { name: "lid", parent: "case", at: HINGE },
  { name: "hasp", parent: "lid", at: cm(0, 82, 28.6) },
  { name: "heap", parent: "case", at: cm(0, 50, 0) },
  { name: "ragF", parent: "case", at: RAGS.front },
  { name: "ragF2", parent: "ragF", at: RAGS.low },
  { name: "ragL", parent: "case", at: RAGS.side },
  { name: "ragR", parent: "case", at: [-RAGS.side[0], RAGS.side[1], RAGS.side[2]] },
  ...ARMS.flatMap((one): Bone[] => [
    { name: `root${one.name}`, parent: "case", at: one.shoulder },
    { name: `arm${one.name}`, parent: `root${one.name}`, at: one.shoulder },
    { name: `fore${one.name}`, parent: `arm${one.name}`, at: one.elbow },
    { name: `hand${one.name}`, parent: `fore${one.name}`, at: one.wrist },
    ...FINGERS.map((n): Bone => ({ name: `finger${one.name}${n}`, parent: `hand${one.name}`, at: knuckle(one, n) })),
  ]),
];

// ---------- Paint ----------

/** Somewhat brighter than in the views: it is met at night, and brown would be a hole in the picture. */
const C = {
  leather: hex("#8f5230"), worn: hex("#b0703f"), dark: hex("#5c3120"), frame: hex("#74402a"), lid: hex("#9a5a35"),
  strap: hex("#473d42"), strapLight: hex("#625459"), brass: hex("#7c6232"), brassLight: hex("#957845"), brassDark: hex("#4a3b1f"), dull: hex("#5f4c2a"), dullLight: hex("#6f5a35"), dullDark: hex("#3b3020"), iron: hex("#2c2226"),
  shirt: hex("#d6d1d2"), shade: hex("#a7a1ae"), fold: hex("#8d87a0"), backShirt: hex("#b1abb4"), glove: hex("#4a4048"), gloveLight: hex("#6a5c66"),
  rag: hex("#2c3a4a"), ragLight: hex("#43566b"), ember: hex("#ff4a22"), coal: hex("#c92f14"), glow: hex("#e23a1a"), wine: hex("#a01c12"), gloom: hex("#4a0f0e"), night: hex("#260a0d"),
  amber: hex("#ff9420"), amberDark: hex("#b04a06"),
};
/** The same facet has the same shade in every run. */
const dice = random(23);
const near = (base: Rgb, by = 0.16, other: Rgb = base, much = 0): Look => {
  const k = 1 + (dice() - 0.5) * 2 * by;
  return { color: scale(blend(base, other, dice() < much ? 0.4 + dice() * 0.5 : 0), k) };
};
type Paint = () => Look;

// ---------- Flat things on the four walls ----------

/** Turns across, up and outwards of one wall into a place. Across runs to the right of whoever looks at the wall. */
type Wall = (across: number, up: number, out: number) => Vec3;
const HALF = { wide: 37, deep: 26.4 } as const;
const WALLS: readonly { on: Wall; half: number }[] = [
  { on: (u, y, o) => cm(u, y, HALF.deep + o), half: HALF.wide }, { on: (u, y, o) => cm(HALF.wide + o, y, -u), half: HALF.deep },
  { on: (u, y, o) => cm(-u, y, -HALF.deep - o), half: HALF.wide }, { on: (u, y, o) => cm(-HALF.wide - o, y, u), half: HALF.deep },
];
/** The same for the lid, which is written down shut, `up` from the rim, and stands ajar. */
const ajar = (x: number, up: number, z: number): Vec3 => {
  const a = (AJAR * Math.PI) / 180;
  const [y, d] = [up / 100, z / 100 - HINGE[2]];
  return [x / 100, HINGE[1] + y * Math.cos(a) + d * Math.sin(a), HINGE[2] + d * Math.cos(a) - y * Math.sin(a)];
};
const LID = { wide: 38, deep: 27.4 } as const;
const LID_WALLS: readonly { on: Wall; half: number }[] = [
  { on: (u, y, o) => ajar(u, y, LID.deep + o), half: LID.wide }, { on: (u, y, o) => ajar(LID.wide + o, y, -u), half: LID.deep },
  { on: (u, y, o) => ajar(-u, y, -LID.deep - o), half: LID.wide }, { on: (u, y, o) => ajar(-LID.wide - o, y, u), half: LID.deep },
];

/** A plate with many corners, counter-clockwise, between two distances from its wall; its face falls into facets around its middle. */
function plate(mesh: PaintMesh, on: Wall, corners: readonly (readonly [number, number])[], from: number, to: number, face: Paint, edge: Paint, bulge = 0): void {
  const n = corners.length;
  const middle = on(corners.reduce((sum, [u]) => sum + u, 0) / n, corners.reduce((sum, [, y]) => sum + y, 0) / n, to + bulge);
  for (let i = 0; i < n; i++) {
    const [p, q] = [corners[i]!, corners[(i + 1) % n]!];
    facet(mesh, on(...p, to), on(...q, to), middle, face());
    const side = edge();
    facet(mesh, on(...p, from), on(...q, from), on(...q, to), side);
    facet(mesh, on(...p, from), on(...q, to), on(...p, to), side);
  }
}
const strip = (mesh: PaintMesh, on: Wall, u0: number, u1: number, y0: number, y1: number, from: number, to: number, face: Paint, edge: Paint = face, bulge = 0): void =>
  plate(mesh, on, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], from, to, face, edge, bulge);
/** A strip in several pieces of uneven length, as old wood wears. */
function worn(mesh: PaintMesh, on: Wall, u0: number, u1: number, y0: number, y1: number, to: number, pieces: number): void {
  const along = u1 - u0 > y1 - y0;
  const cuts = Array.from({ length: pieces + 1 }, (_, i) => (i === 0 || i === pieces ? i / pieces : (i + (dice() - 0.5) * 0.5) / pieces));
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [cuts[i]!, cuts[i + 1]!];
    const out = to - dice() * 0.25;
    const look: Paint = () => near(C.frame, 0.16, C.worn, 0.22);
    if (along) strip(mesh, on, u0 + (u1 - u0) * a, u0 + (u1 - u0) * b, y0, y1, -0.4, out, look, () => near(C.dark));
    else strip(mesh, on, u0, u1, y0 + (y1 - y0) * a, y0 + (y1 - y0) * b, -0.4, out, look, () => near(C.dark));
  }
}
/** A wall of leather, in a few large facets that are not quite flat. */
function hide(mesh: PaintMesh, on: Wall, half: number, y0: number, y1: number, cols: number, rows: number, base: Rgb): void {
  const grid = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c): Vec3 => {
    const inside = r > 0 && r < rows && c > 0 && c < cols;
    const [du, dy] = inside ? [(dice() - 0.5) * 9, (dice() - 0.5) * 7] : [0, 0];
    return on(-half + (c / cols) * half * 2 + du, y0 + (r / rows) * (y1 - y0) + dy, inside ? 0.2 + dice() * 0.5 : 0);
  }));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [a, b, d, e] = [grid[r]![c]!, grid[r]![c + 1]!, grid[r + 1]![c + 1]!, grid[r + 1]![c]!];
      // Darker towards the ground, where dirt and shade are.
      const low = blend(C.dark, base, 0.45 + (r / rows) * 0.55);
      facet(mesh, a, b, d, near(low, 0.1));
      facet(mesh, a, d, e, near(low, 0.1));
    }
  }
}
const brass: Paint = () => near(C.brass, 0.22, C.brassLight, 0.35);
const brassEdge: Paint = () => near(C.brassDark, 0.12);
/** Whatever sits near the lock is darker, so that nothing there can be taken for it. */
const dull: Paint = () => near(C.dull, 0.18, C.dullLight, 0.3);
const dullEdge: Paint = () => near(C.dullDark, 0.12);
function rivet(mesh: PaintMesh, on: Wall, u: number, y: number, out: number): void {
  plate(mesh, on, [[u - 0.8, y], [u, y - 0.8], [u + 0.8, y], [u, y + 0.8]], out, out + 0.45, () => near(C.brassLight, 0.1), brassEdge, 0.2);
}
/** Brass over one corner of a wall. `u` and `y` are the corner, `du` and `dy` say which way the plate runs from it. */
function corner(mesh: PaintMesh, on: Wall, u: number, y: number, du: Side, dy: Side, wide: number, high: number, out: number): void {
  const shape = [[-0.9, -0.25], [1, -0.25], [0.86, 0.3], [0.42, 0.84], [-0.9 / 10, 1]].map(([a, b], i): [number, number] => [u + (i === 0 || i === 4 ? -0.8 : a! * wide) * du, y + (b! < 0 ? -0.5 : b! * high) * dy]);
  plate(mesh, on, du * dy > 0 ? shape : shape.reverse(), -0.2, out, brass, brassEdge, 0.35);
  for (const [a, b] of [[0.72, 0.17], [0.14, 0.72]] as const) rivet(mesh, on, u + a * wide * du, y + b * high * dy, out + 0.1);
}

// ---------- The case ----------

const STRAP = { at: 19, half: 2.4 } as const;

function theCase(): PaintMesh {
  const mesh = new PaintMesh();
  const [low, high] = [22.9, 68.2];
  WALLS.forEach(({ on, half }, side) => {
    const long = side % 2 === 0;
    hide(mesh, on, half, low, high, long ? 5 : 3, 3, C.leather);
    // Frame: along the bottom and the top, and up both ends.
    worn(mesh, on, -half, half, low, low + 4.7, 0.9, long ? 5 : 3);
    worn(mesh, on, -half, half, high - 4.8, high, 0.9, long ? 5 : 3);
    for (const end of [-1, 1]) worn(mesh, on, end < 0 ? -half : half - 4.6, end < 0 ? -half + 4.6 : half, low + 4.7, high - 4.8, 0.7, 3);
    for (const end of [1, -1] as const) {
      corner(mesh, on, half * end, low, -end as Side, 1, 10, 10.6, 1.5);
      corner(mesh, on, half * end, high + 0.2, -end as Side, -1, 10, 9.8, 1.4);
    }
    if (!long) return;
    for (const x of [-STRAP.at, STRAP.at]) {
      const leather: Paint = () => near(C.strap, 0.16, C.strapLight, 0.25);
      for (let i = 0; i < 4; i++) strip(mesh, on, x - STRAP.half, x + STRAP.half, low - 0.3 + (i * (high + 0.3 - low)) / 4, low - 0.3 + ((i + 1) * (high + 0.3 - low)) / 4, -0.2, 1.5, leather, () => near(C.iron));
      if (side !== 0) continue;
      // The loose end, its loop and its buckle.
      plate(mesh, on, [[x - 2.1, 41], [x - 1, 38.2], [x + 1, 38.2], [x + 2.1, 41], [x + 2.2, 51], [x - 2.2, 51]], 1.4, 2.5, leather, () => near(C.iron), 0.3);
      strip(mesh, on, x - 3, x + 3, 48.4, 50.3, 1.3, 3, leather, () => near(C.iron));
      for (const s of [-1, 1]) strip(mesh, on, x + s * 2.5 - 0.5, x + s * 2.5 + 0.5, 51.6, 57.2, 1.3, 2.7, dull, dullEdge);
      strip(mesh, on, x - 3, x + 3, 56.4, 57.5, 1.3, 2.8, dull, dullEdge);
      strip(mesh, on, x - 3, x + 3, 51.2, 52.3, 1.3, 2.8, dull, dullEdge);
      strip(mesh, on, x - 0.35, x + 0.35, 52, 57.6, 2.5, 3.2, dull, dullEdge);
      for (const y of [45.5, 61.5, 65]) plate(mesh, on, [[x - 0.5, y], [x, y - 0.6], [x + 0.5, y], [x, y + 0.6]], y < 50 ? 2.6 : 1.5, y < 50 ? 2.75 : 1.65, () => ({ color: C.iron }), () => ({ color: C.iron }));
    }
  });
  // Hinges, their lower halves.
  const { on } = WALLS[2]!;
  for (const x of [-STRAP.at, STRAP.at]) {
    strip(mesh, on, x - 4.7, x + 4.7, 63.6, 67.6, 1.2, 2.2, brass, brassEdge, 0.1);
    for (const u of [-3.4, 3.4]) rivet(mesh, on, x + u, 65.4, 2.2);
    mesh.bar(on(x - 4.9, 68.4, 1.9), on(x + 4.9, 68.4, 1.9), 0.0105, near(C.brassLight, 0.05), 6);
  }
  // Its underside, and the edge of its walls around the opening.
  const [w, d] = [HALF.wide, HALF.deep];
  facet(mesh, cm(-w, low, -d), cm(w, low, -d), cm(w, low, d), near(C.dark));
  facet(mesh, cm(-w, low, -d), cm(w, low, d), cm(-w, low, d), near(C.dark));
  const inner = 2.4;
  const rim = (p: number, q: number): Vec3 => cm(p, high, q);
  const out = [[-w - 0.8, d + 0.8], [w + 0.8, d + 0.8], [w + 0.8, -d - 0.8], [-w - 0.8, -d - 0.8]] as const;
  out.forEach(([x, z], i) => {
    const [p, q] = out[(i + 1) % 4]!;
    const within = (a: number, b: number): Vec3 => rim(a - Math.sign(a) * inner, b - Math.sign(b) * inner);
    facet(mesh, rim(x, z), rim(p, q), within(p, q), near(C.worn, 0.12));
    facet(mesh, rim(x, z), within(p, q), within(x, z), near(C.worn, 0.12));
  });
  return mesh;
}

/** What burns inside: walls that get darker towards the rim, and a heap that is all coals and old clothes. */
function lining(): PaintMesh {
  const mesh = new PaintMesh();
  const [w, d] = [HALF.wide - 1.7, HALF.deep - 1.7];
  const levels = [[30, C.ember], [47, C.ember], [60, C.glow], [68.2, C.wine]] as const;
  const ring = [[-w, d], [w, d], [w, -d], [-w, -d]] as const;
  for (let l = 1; l < levels.length; l++) {
    const [[y0, deep], [y1, rim]] = [levels[l - 1]!, levels[l]!];
    ring.forEach(([x, z], i) => {
      const [p, q] = ring[(i + 1) % 4]!;
      const cuts = i % 2 ? 2 : 4;
      for (let c = 0; c < cuts; c++) {
        const at = (k: number, y: number): Vec3 => cm(x + ((p - x) * k) / cuts, y, z + ((q - z) * k) / cuts);
        facet(mesh, at(c + 1, y0), at(c, y0), at(c, y1), near(deep, 0.2, rim, 0.5));
        facet(mesh, at(c + 1, y0), at(c, y1), at(c + 1, y1), near(rim, 0.2, deep, 0.3));
      }
    });
  }
  return mesh;
}
function heap(): PaintMesh {
  const mesh = new PaintMesh();
  const [cols, rows] = [6, 4];
  const top = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c): Vec3 => {
    const [x, z] = [(c / cols) * 2 - 1, (r / rows) * 2 - 1];
    const edge = Math.max(Math.abs(x), Math.abs(z)) === 1;
    return cm(x * 35, edge ? 42 : 47 + dice() * 9, -z * 24);
  }));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [a, b, d, e] = [top[r]![c]!, top[r]![c + 1]!, top[r + 1]![c + 1]!, top[r + 1]![c]!];
      facet(mesh, a, b, d, near(C.ember, 0.25, C.coal, 0.4));
      facet(mesh, a, d, e, near(C.coal, 0.25, C.ember, 0.35));
    }
  }
  return mesh;
}

// ---------- The lid ----------

/** From the front over the top to the back, shut: ahead, and up from the rim; and how much of its width is left there. */
const ARCH = [[27.4, 0, 1], [27.4, 6.6, 0.992], [26, 12.6, 0.97], [20.5, 16.6, 0.945], [9, 18.3, 0.925], [-9, 18.3, 0.925], [-20.5, 16.6, 0.945], [-26, 12.6, 0.97], [-27.4, 6.6, 0.992], [-27.4, 0, 1]] as const;
const STATIONS = [-1, -0.8, -0.42, 0, 0.42, 0.8, 1] as const;
const crown = (x: number): number => 2.9 * (1 - Math.min(1, Math.abs(x) / 0.95));
const onArch = (i: number, x: number, out = 0): Vec3 => {
  const [z, up, wide] = ARCH[i]!;
  // Outwards is away from the middle of the arch.
  const long = Math.hypot(z, up + 4);
  const grow = out / long;
  return ajar(x * LID.wide * wide, up + (up / 18.3) * crown(x) + (up > 1 ? (up + 4) * grow : 0), z * (1 + grow));
};

function lid(): PaintMesh {
  const mesh = new PaintMesh();
  const n = ARCH.length;
  for (let s = 0; s < STATIONS.length - 1; s++) {
    const [x0, x1] = [STATIONS[s]!, STATIONS[s + 1]!];
    for (let i = 0; i < n - 1; i++) {
      const base = blend(C.lid, C.worn, i > 2 && i < 6 ? 0.35 : 0);
      facet(mesh, onArch(i, x0), onArch(i, x1), onArch(i + 1, x1), near(base, 0.12, C.worn, 0.12));
      facet(mesh, onArch(i, x0), onArch(i + 1, x1), onArch(i + 1, x0), near(base, 0.12, C.leather, 0.25));
    }
  }
  // Bands over the arch: the frame at both ends, and the straps.
  const band = (x0: number, x1: number, out: number, look: Paint, edge: Paint): void => {
    for (let i = 0; i < n - 1; i++) {
      const [a, b, c, d] = [onArch(i, x0, out), onArch(i, x1, out), onArch(i + 1, x1, out), onArch(i + 1, x0, out)];
      const own = look();
      facet(mesh, a, b, c, own);
      facet(mesh, a, c, d, own);
      for (const [p, q, x] of [[d, a, x0], [b, c, x1]] as const) {
        const [u, v] = x === x0 ? [onArch(i, x), onArch(i + 1, x)] : [onArch(i + 1, x), onArch(i, x)];
        facet(mesh, p, q, u, edge());
        facet(mesh, p, u, v, edge());
      }
    }
  };
  const wood: Paint = () => near(C.frame, 0.16, C.worn, 0.3);
  band(-1, -0.86, 0.9, wood, () => near(C.dark));
  band(0.86, 1, 0.9, wood, () => near(C.dark));
  for (const x of [-STRAP.at, STRAP.at]) band((x - STRAP.half) / LID.wide / 0.96, (x + STRAP.half) / LID.wide / 0.96, 1.1, () => near(C.strap, 0.16, C.strapLight, 0.3), () => near(C.iron));
  // The ends: an arch of wood with leather let into it.
  for (const s of [-1, 1] as const) {
    const at = (i: number, k: number, deep: number): Vec3 => {
      const [z, up, wide] = ARCH[i]!;
      return ajar(s * (LID.wide * (wide + (1 - wide) * (1 - k)) - deep), 7.5 + (up - 7.5) * k, z * k);
    };
    const face = (a: Vec3, b: Vec3, c: Vec3, look: Look): void => (s < 0 ? facet(mesh, a, b, c, look) : facet(mesh, a, c, b, look));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face(at(i, 1, 0), at(j, 1, 0), at(j, 0.76, 0), near(C.frame, 0.15, C.worn, 0.2));
      face(at(i, 1, 0), at(j, 0.76, 0), at(i, 0.76, 0), near(C.frame, 0.15, C.worn, 0.2));
      face(at(i, 0.76, 0), at(j, 0.76, 0), at(j, 0.7, 0.9), near(C.dark, 0.1));
      face(at(i, 0.76, 0), at(j, 0.7, 0.9), at(i, 0.7, 0.9), near(C.dark, 0.1));
      face(at(i, 0.7, 0.9), at(j, 0.7, 0.9), at(0, 0, 0.7), near(C.leather, 0.14, C.dark, 0.2));
    }
  }
  LID_WALLS.forEach(({ on, half }, side) => {
    worn(mesh, on, -half - 0.6, half + 0.6, -0.1, 3.2, 0.7, side % 2 ? 3 : 5);
    for (const end of [1, -1] as const) corner(mesh, on, half * end, 0.1, -end as Side, 1, 9.6, 8.8, 1);
  });
  const { on: front } = LID_WALLS[0]!;
  strip(mesh, front, -4.6, 4.6, 1.2, 4.6, 0.8, 1.9, dull, dullEdge, 0.1);
  for (const u of [-3.4, 3.4]) rivet(mesh, front, u, 2.9, 1.9);
  const { on: behind } = LID_WALLS[2]!;
  for (const x of [-STRAP.at, STRAP.at]) {
    strip(mesh, behind, x - 4.7, x + 4.7, 0.9, 5.2, 0.4, 1.5, brass, brassEdge, 0.1);
    for (const u of [-3.4, 3.4]) rivet(mesh, behind, x + u, 3.2, 1.5);
  }
  return mesh;
}
/** Inside the lid: cloth that the embers light from below, ember red at the hinge and darker towards its front rim. */
function roof(): PaintMesh {
  const mesh = new PaintMesh();
  const at = (i: number, x: number): Vec3 => {
    const [z, up, wide] = ARCH[i]!;
    return ajar(x * (LID.wide * wide - 1.8), Math.max(0, up - 1.8), z * 0.93);
  };
  const n = ARCH.length;
  const xs = [-1, -0.62, -0.2, 0.2, 0.62, 1];
  for (let s = 0; s < xs.length - 1; s++) {
    for (let i = 0; i < n - 1; i++) {
      // Brighter the nearer it is to the hinge, where the embers shine up.
      const base = blend(C.wine, C.ember, [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1, 1, 1][i]!);
      facet(mesh, at(i, xs[s + 1]!), at(i, xs[s]!), at(i + 1, xs[s]!), near(base, 0.14));
      facet(mesh, at(i, xs[s + 1]!), at(i + 1, xs[s]!), at(i + 1, xs[s + 1]!), near(base, 0.14, C.wine, 0.25));
    }
  }
  for (const x of [-1, 1]) {
    for (let i = 0; i < n - 1; i++) {
      const [a, b, c] = [at(i, x), at(i + 1, x), ajar(x * (LID.wide - 1.8), 0, 0)];
      facet(mesh, ...(x < 0 ? [a, c, b] as const : [a, b, c] as const), near(C.glow, 0.2, C.wine, 0.5));
    }
  }
  return mesh;
}
/** The edge of the lid's walls, seen from below when it opens. */
function brim(): PaintMesh {
  const mesh = new PaintMesh();
  const ring = [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const;
  ring.forEach(([x, z], i) => {
    const [p, q] = ring[(i + 1) % 4]!;
    const at = (a: number, b: number, k: number): Vec3 => ajar(a * (LID.wide + k), -0.1, b * (LID.deep + k));
    facet(mesh, at(p, q, 0.8), at(x, z, 0.8), at(x, z, -1.9), near(C.frame, 0.15, C.worn, 0.3));
    facet(mesh, at(p, q, 0.8), at(x, z, -1.9), at(p, q, -1.9), near(C.frame, 0.15, C.worn, 0.3));
  });
  return mesh;
}

/** The hasp's tongue, which falls over the lock when it shuts. */
function tongue(): PaintMesh {
  const mesh = new PaintMesh();
  const on: Wall = (u, y, o) => cm(u, y, 28.6 + o);
  plate(mesh, on, [[-2.5, 73.4], [-1.3, 72], [1.3, 72], [2.5, 73.4], [2.5, 82], [-2.5, 82]], 0, 0.9, dull, dullEdge, 0.15);
  plate(mesh, on, [[-0.7, 73.8], [0.7, 73.8], [0.7, 76.4], [-0.7, 76.4]], 0.95, 1.15, () => ({ color: C.iron }), () => ({ color: C.iron }));
  return mesh;
}
const LOCK = { up: 57.7, out: HALF.deep } as const;
const round = (r: number, out: number, sides = 10): Vec3[] => Array.from({ length: sides }, (_, i): Vec3 => {
  const a = ((i + 0.5) / sides) * Math.PI * 2;
  return cm(Math.cos(a) * r, LOCK.up + Math.sin(a) * r, LOCK.out + out);
});
function lock(): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, [round(7, -0.2), round(7, 2.2), round(6.4, 3), round(5.5, 3), round(5.2, 2.2)], (r) => (r === 0 ? near(C.brassDark) : near(C.brass, 0.25, C.brassLight, 0.4)), "none");
  return mesh;
}
function keyhole(): PaintMesh {
  const mesh = new PaintMesh();
  const back = round(5.3, 2.25);
  back.forEach((p, i) => facet(mesh, p, back[(i + 1) % back.length]!, cm(0, LOCK.up, LOCK.out + 2.6), near(C.amber, 0.08)));
  const hole = round(1.5, 3, 8).map((p) => plus(p, cm(0, 0.9, 0)));
  hole.forEach((p, i) => facet(mesh, p, hole[(i + 1) % hole.length]!, cm(0, LOCK.up + 0.9, LOCK.out + 3.1), { color: C.amberDark }));
  facet(mesh, cm(-1.4, LOCK.up - 2.8, LOCK.out + 2.9), cm(1.4, LOCK.up - 2.8, LOCK.out + 2.9), cm(0, LOCK.up + 1.2, LOCK.out + 3.05), { color: C.amberDark });
  return mesh;
}

// ---------- Cloth ----------

/** A rag seen from both sides: rows of points downwards, the last one torn into tips. */
function cloth(rows: readonly (readonly Vec3[])[]): PaintMesh {
  const mesh = new PaintMesh();
  for (let r = 0; r < rows.length - 1; r++) {
    for (let c = 0; c < rows[r]!.length - 1; c++) {
      const [a, b, d, e] = [rows[r + 1]![c]!, rows[r + 1]![c + 1]!, rows[r]![c + 1]!, rows[r]![c]!];
      for (const [p, q, s] of [[a, b, d], [a, d, e]] as const) {
        const look = near(C.rag, 0.25, C.ragLight, 0.35);
        facet(mesh, p, q, s, look);
        facet(mesh, p, s, q, look);
      }
    }
  }
  return mesh;
}
function rags(): Part[] {
  const xs = [8, 10.4, 12.8, 15.2, 17.8, 20.8];
  const tips = [64.5, 58.5, 62.5, 55.5, 61.5, 60];
  const front = cloth([
    xs.map((x) => cm(x, 65, 23)), xs.map((x, i) => cm(x, 69.6 + (i % 2) * 0.9, 25.6)), xs.map((x, i) => cm(x, 68.6 + (i % 2) * 0.5, 28.8 + (i % 2) * 0.5)),
    xs.map((x, i) => cm(x + 0.4, 65.5, 28.9 + (i % 2) * 1.1)), xs.map((x, i) => cm(x + (i % 2 ? 0.8 : -0.2), tips[i]!, 29.3 + (i % 2) * 0.9)),
  ]);
  const at = (s: Side): PaintMesh => {
    const zs = [20, 16.5, 13, 9.5, 6];
    const ends = [[41, 63], [44.2, 58.4], [41, 63.5], [43.4, 60], [40, 65.5]];
    const rows = [zs.map((z) => cm(32 * s, 64, z)), zs.map((z, i) => cm(36 * s, 70.2 + (i % 2) * 0.6, z)), zs.map((z, i) => cm((39.2 + (i % 2)) * s, 69 + (i % 2) * 0.8, z)), zs.map((z, i) => cm(ends[i]![0]! * s, ends[i]![1]!, z + (i % 2 ? 1 : 0)))];
    return cloth(s > 0 ? rows : rows.map((row) => [...row].reverse()));
  };
  return [
    { bone: "ragF", mesh: front, bend: ([, y]) => ({ bone: "ragF2", share: Math.min(1, Math.max(0, (0.685 - y) / 0.08)) }) },
    { bone: "ragL", mesh: at(1) }, { bone: "ragR", mesh: at(-1) },
  ];
}

// ---------- Arms ----------

/** A sleeve along a line: rows of [centimetres along it, radius], its facets lighter and darker in folds. */
function sleeve(mesh: PaintMesh, from: Vec3, to: Vec3, rows: readonly (readonly [number, number])[], base: Rgb, sides = 8): void {
  const d = norm([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  const u = norm(cross(d, Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1]));
  const v = cross(d, u);
  const rings = rows.map(([along, r], n) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = ((i + (n % 2) * 0.35) / sides) * Math.PI * 2;
    // Folds: every second corner stands out where the cloth is full.
    const own = (r + (r > 5.5 ? ((i + n) % 2 ? 0.5 : -0.35) : 0)) / 100;
    return plus(plus(plus(from, d, along / 100), u, Math.cos(a) * own), v, Math.sin(a) * own);
  }));
  loft(mesh, rings, (r, i) => near(blend(base, C.fold, (i + r * 3) % 5 === 0 ? 0.55 : (i + r) % 3 === 0 ? 0.25 : 0), 0.09), "both");
}
const span = (a: Vec3, b: Vec3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 100;

function armOf(one: Arm): Part[] {
  const { name, front, shoulder, elbow, wrist, yaw, side } = one;
  const [upper, fore, hand, patch] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const shirt = front ? C.shirt : C.backShirt;
  const [p, q] = [span(shoulder, elbow), span(elbow, wrist)];
  const fat = front ? 1 : 0.86;
  sleeve(upper, shoulder, elbow, [[-6, 4.5], [-2, 7.6 * fat], [p * 0.42, 7.7 * fat], [p * 0.78, 5.9 * fat], [p + 1.5, 5.6 * fat], [p + 5, 3]], shirt);
  sleeve(fore, elbow, wrist, [[-5, 3.2], [-1.5, 5.6 * fat], [q * 0.38, 6.8 * fat], [q * 0.62, 6.5 * fat], [q * 0.72, 4.6], [q * 0.78, 4.9], [q + 0.6, 4.5]], shirt);
  const glove: Paint = () => near(C.glove, 0.2, C.gloveLight, 0.3);
  const at = (forth: number, out: number, up: number): Vec3 => onHand(one, forth, out, up);
  // Rings across the fingers' line; seen from the finger tips they run round the same way on both sides.
  const across = (forth: number, wide: number, up: number, high: number, shift = 0): Vec3[] => {
    const ring = [[-1, -0.5], [-0.8, 0.6], [0, 1], [0.8, 0.6], [1, -0.5], [0, -1]].map(([a, b]) => at(forth, a! * wide + shift, up + b! * high));
    return side > 0 ? ring.reverse() : ring;
  };
  loft(hand, [across(-2.6, 2.6, -0.4, 2), across(-0.5, 3.1, -1.4, 2.6), across(3, 4.1, -3.4, 2.5), across(6.4, 4.6, -4, 2.2), across(8.2, 4.4, -4.6, 1.6)], glove);
  const digit = (mesh: PaintMesh, points: readonly Vec3[], radii: readonly number[]): void => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    loft(mesh, points.map((o, i) => {
      const next = points[Math.min(points.length - 1, i + 1)]!;
      const last = points[Math.max(0, i - 1)]!;
      const d = norm([next[0] - last[0], next[1] - last[1], next[2] - last[2]]);
      const flat = norm(cross([0, 1, 0], d));
      const up = cross(d, Math.hypot(...flat) > 0.1 ? flat : [c, 0, -s]);
      const r = radii[i]! / 100;
      return [0, 1, 2, 3, 4].map((k): Vec3 => {
        const a = (k / 5) * Math.PI * 2 + 0.3;
        return plus(plus(o, flat, Math.cos(a) * r), up, Math.sin(a) * r);
      });
    }), glove);
  };
  digit(hand, [at(0.4, -2.6, -3.4), at(2.4, -5.8, -4.4), at(4.4, -8.4, -6.2)], [1.8, 1.45, 0.95]);
  const parts: Part[] = [{ bone: `arm${name}`, mesh: upper }, { bone: `fore${name}`, mesh: fore }, { bone: `hand${name}`, mesh: hand }];
  for (const n of FINGERS) {
    const finger = new PaintMesh();
    const root = knuckle(one, n);
    const long = [6.4, 7.6, 7.3, 5.6][n]!;
    const spread = (n - 1.5) * 0.09;
    const tip = (k: number, y: number): Vec3 => {
      const [s, c] = [Math.sin(yaw + spread * side), Math.cos(yaw + spread * side)];
      return [root[0] + (s * long * k) / 100, y / 100, root[2] + (c * long * k) / 100];
    };
    digit(finger, [tip(-0.18, 3.6), tip(0.12, 4.3), tip(0.55, 3.2), tip(0.98, 0.85)], [1.2, 1.35, 1.15, 0.75]);
    parts.push({ bone: `finger${name}${n}`, mesh: finger });
  }
  if (front) {
    // The hole it has torn into the leather.
    const { on } = WALLS[side > 0 ? 1 : 3]!;
    const edge = Array.from({ length: 9 }, (_, i): [number, number] => {
      const [a, r] = [(i / 9) * Math.PI * 2, i % 2 ? 9.6 : 8.2];
      return [-side * 16.5 + Math.cos(a) * r * 0.92, 43 + Math.sin(a) * r];
    });
    plate(patch, on, edge, 0.3, 1.3, () => near(C.dark, 0.2, C.iron, 0.4), () => near(C.worn, 0.15));
    parts.push({ bone: `root${name}`, mesh: patch });
  }
  return parts;
}

export function theParts(): Part[] {
  const lit = (bone: string, mesh: PaintMesh, how: Lit): Part => ({ bone, lit: how, mesh });
  return [
    { bone: "case", mesh: theCase() }, { bone: "case", mesh: lock() }, lit("case", keyhole(), "weak"), lit("case", lining(), "threat"), lit("heap", heap(), "threat"),
    { bone: "lid", mesh: lid() }, { bone: "lid", mesh: brim() }, lit("lid", roof(), "threat"), { bone: "hasp", mesh: tongue() },
    ...rags(), ...ARMS.flatMap(armOf),
  ];
}
