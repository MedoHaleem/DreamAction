import { blend, cross, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part, ring } from "../../arena/creatures/rig";

/** The Conductor's bones and shape, in metres. Numbers are in docs/campaign/reference/views/nightmare-conductor/parts.json. */

export const HIP = 0.98;
export const ANKLE: Vec3 = [0.105, 0.105, -0.05];
export const KNEE: Vec3 = [0.105, 0.55, -0.03];
/** How far his shoes are turned out, and the ends of a sole along the shoe, from the ankle. */
export const TURNED = 0.855;
export const HEEL = -0.055;
export const TOE = 0.3;
/** Where the hands begin, and the way they point as modelled: along the fingers, and out of the flat of what they hold. */
export const WRIST_L: Vec3 = [0.447, 0.655, 0.005];
export const WRIST_R: Vec3 = [-0.452, 0.655, 0.2];
const [FAN_TURN, PUNCH_TURN] = [0.44, 0.6];
export const FAN = { along: [0, -1, 0] as Vec3, flat: [-Math.sin(FAN_TURN), 0, Math.cos(FAN_TURN)] as Vec3 };
export const PUNCH_ALONG: Vec3 = norm([0, -1, 0.3]);
export const PUNCH = { along: PUNCH_ALONG, flat: norm(cross([Math.cos(PUNCH_TURN), 0, Math.sin(PUNCH_TURN)], PUNCH_ALONG).map((v) => -v) as unknown as Vec3) };
/** The angles of the four tickets, as modelled. */
export const SPREAD = [-0.46, -0.12, 0.22, 0.56] as const;
/** The jaws' end, for whoever wants to know how far a blow comes. */
export const JAWS: Vec3 = [-0.47, 0.2, 0.34];
/** Behind him, where he steps into the dark: there he becomes as flat as a picture. */
export const DARK = -1;

const BOLT: Vec3 = [-0.462, 0.405, 0.2735];
const PIVOT: Vec3 = [0.495, 0.53, 0.035];
const DIAL: Vec3 = [0, 1.415, 0.185];

// ---------- The strands of the coat ----------

/** Rows of the skirt, downwards: up, half width, how far back and how far forward. The three links of a strand end at the last three. */
const SKIRT = [[1.2, 0.164, 0.133, 0.143], [0.98, 0.189, 0.152, 0.149], [0.8, 0.214, 0.173, 0.159], [0.6, 0.24, 0.195, 0.168], [0.43, 0.257, 0.213, 0.178]] as const;
/** Where the strands stand in a row, from the front over his left, and over his right, to the back. The left half laps over the right. */
const HALVES = {
  L: [[-0.42, 0.99], [-0.05, 1.03], [0.3, 0.96], [0.66, 0.82], [0.93, 0.42], [1, -0.08], [0.86, -0.56], [0.66, -0.86], [0.4, -0.9], [0.2, -1], [0.012, -0.94]],
  R: [[0.05, 0.87], [-0.2, 0.9], [-0.45, 0.93], [-0.66, 0.82], [-0.93, 0.42], [-1, -0.08], [-0.86, -0.56], [-0.66, -0.86], [-0.4, -0.9], [-0.2, -1], [-0.012, -0.94]],
} as const;
/** The row at which each link begins, and the one where the last ends. */
const LINKS = [0, 2, 3, 4] as const;
/** One strand of cloth: the points where its links begin and end, and the way out of the coat there. */
export interface Strand { bones: readonly [string, string, string]; side: "L" | "R"; column: number; points: readonly Vec3[]; out: readonly [x: number, z: number] }
const onSkirt = (side: "L" | "R", column: number, row: number): Vec3 => {
  const [x, z] = HALVES[side][column]!;
  const [y, wide, back, front] = SKIRT[row]!;
  // The hem dips a little in the middle.
  return [x * wide, y + (row === 4 ? 0.034 * Math.abs(x) - 0.02 : 0), z * (z > 0 ? front : back)];
};
export const STRANDS: readonly Strand[] = (["L", "R"] as const).flatMap((side) => HALVES[side].map((_, column): Strand => {
  const [a, b] = [onSkirt(side, Math.max(0, column - 1), 2), onSkirt(side, Math.min(HALVES[side].length - 1, column + 1), 2)];
  const [dx, dz, way] = [b[0] - a[0], b[2] - a[2], side === "L" ? 1 : -1];
  const long = Math.hypot(dx, dz);
  return {
    bones: [0, 1, 2].map((link) => `coat${side}${column}${"abc"[link]}`) as [string, string, string], side, column,
    points: LINKS.map((row) => onSkirt(side, column, row)), out: [(-dz / long) * way, (dx / long) * way],
  };
}));

const twice = (name: string, parent: string, at: Vec3): Bone[] => [["L", 1], ["R", -1]].map(([side, way]) => ({
  name: `${name}${side}`, parent: /hips|chest/.test(parent) ? parent : `${parent}${side}`, at: [at[0] * (way as number), at[1], at[2]],
}));
export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 1.25, DARK] },
  { name: "hips", parent: "root", at: [0, 1.0, 0] },
  { name: "chest", parent: "hips", at: [0, 1.25, 0] },
  { name: "head", parent: "chest", at: [0, 1.72, 0] },
  { name: "cap", parent: "head", at: [0, 2.06, 0.02] },
  { name: "watch", parent: "chest", at: [0, 1.56, 0.15] },
  { name: "hour", parent: "watch", at: DIAL },
  { name: "minute", parent: "watch", at: DIAL },
  ...twice("thigh", "hips", [0.105, HIP, -0.045]),
  ...twice("shin", "thigh", KNEE),
  // His shoes stand by themselves: they are still there when nobody is left in them.
  { name: "footL", parent: "root", at: ANKLE }, { name: "footR", parent: "root", at: [-ANKLE[0], ANKLE[1], ANKLE[2]] },
  ...twice("arm", "chest", [0.25, 1.6, -0.035]),
  { name: "foreL", parent: "armL", at: [0.352, 1.13, -0.058] },
  { name: "foreR", parent: "armR", at: [-0.352, 1.13, -0.015] },
  { name: "handL", parent: "foreL", at: WRIST_L },
  { name: "handR", parent: "foreR", at: WRIST_R },
  { name: "jaw", parent: "handR", at: BOLT },
  ...SPREAD.map((_, i): Bone => ({ name: `fan${i}`, parent: "handL", at: PIVOT })),
  ...STRANDS.flatMap(({ bones, points }) => bones.map((name, i): Bone => ({ name, parent: i ? bones[i - 1]! : "hips", at: points[i]! }))),
];

// ---------- Paint ----------

const C = {
  coat: hex("#5a3c74"), light: hex("#7f5b96"), deep: hex("#35224e"), lining: hex("#1f1436"), seam: hex("#2b1c4a"),
  trousers: hex("#34323f"), shoe: hex("#3a3844"), sole: hex("#1f1d26"), shine: hex("#6d6f82"),
  cap: hex("#3b3a47"), capLight: hex("#5b5b6c"), brass: hex("#b08a45"), brassDark: hex("#6e5428"), brassLight: hex("#d8b668"),
  iron: hex("#85878f"), ironDark: hex("#4c4d57"), ironLight: hex("#b4b6bd"), skin: hex("#d8a68c"), skinDark: hex("#9c6b5c"),
  paper: hex("#f0dcb8"), paperDark: hex("#c9ab84"), crease: hex("#8a6a48"), ember: hex("#ff4a22"), flame: hex("#ff5e2c"), flameCore: hex("#ffb080"), glass: hex("#a81f14"), sooty: hex("#5c1210"),
  amber: hex("#ffb02e"), amberLight: hex("#ffd070"), rim: hex("#a85c1c"), rimLight: hex("#d98a34"), ink: hex("#3a1d0c"),
};
const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
type Paint = (row: number, side: number) => Look;
/** Lighter and darker facets of one colour, some of them leaning to another. */
const facets = (base: Rgb, seed: number, other: Rgb = base, much = 0.3): Paint => (r, i) => {
  const [a, b] = [dice(r, i, seed), dice(i, r, seed + 3)];
  return { color: scale(blend(base, other, b < much ? 0.7 : b * 0.2), 0.8 + a * 0.4) };
};
/** Cloth that hangs: light and dark run down each fold, and every third fold catches the moon. */
const folds = (base: Rgb, seed: number, light: Rgb, dark: Rgb): Paint => (r, c) => {
  const a = dice(c, 1, seed);
  return { color: scale(a > 0.62 ? blend(base, light, 0.55) : a < 0.3 ? blend(base, dark, 0.6) : base, 0.88 + dice(r, c, seed) * 0.2 - r * 0.02) };
};

// ---------- Forms ----------

/** A limb: rows of [up, middle x, middle z, half width, half depth], lowest first. */
type Row = readonly [up: number, x: number, z: number, wide: number, deep: number];
function limb(mesh: PaintMesh, rows: readonly Row[], look: Paint | Look, ends: "both" | "none" | "first" | "last" = "both", sides = 8): void {
  const grow = 1 / Math.cos(Math.PI / sides);
  loft(mesh, rows.map(([y, x, z, w, d]) => ring([x, y, z], w * grow, d * grow, sides, Math.PI / sides)), look, ends);
}
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Cloth with a thickness: rows run downwards, columns from the front over his left to the back. `same` hears of the inner twin of each point. */
function sheet(mesh: PaintMesh, grid: readonly (readonly Vec3[])[], thick: number, look: Paint, inside: Paint | Look, same?: (inner: Vec3, row: number, col: number) => void): void {
  const [rows, cols] = [grid.length, grid[0]!.length];
  const inner = grid.map((row, r) => row.map((p, c): Vec3 => {
    const across = minus(row[Math.min(c + 1, cols - 1)]!, row[Math.max(c - 1, 0)]!);
    const down = minus(grid[Math.min(r + 1, rows - 1)]![c]!, grid[Math.max(r - 1, 0)]![c]!);
    const q = plus(p, norm(cross(down, across)), -thick);
    same?.(q, r, c);
    return q;
  }));
  const under = typeof inside === "function" ? inside : () => inside;
  const four = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, paint: Look): void => {
    facet(mesh, a, b, c, paint);
    facet(mesh, a, c, d, paint);
  };
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      four(grid[r + 1]![c]!, grid[r + 1]![c + 1]!, grid[r]![c + 1]!, grid[r]![c]!, look(r, c));
      four(inner[r + 1]![c + 1]!, inner[r + 1]![c]!, inner[r]![c]!, inner[r]![c + 1]!, under(r, c));
      if (r === 0) four(grid[0]![c]!, grid[0]![c + 1]!, inner[0]![c + 1]!, inner[0]![c]!, look(r, c));
      if (r === rows - 2) four(inner[r + 1]![c]!, inner[r + 1]![c + 1]!, grid[r + 1]![c + 1]!, grid[r + 1]![c]!, look(r, c));
    }
    const e = cols - 1;
    four(inner[r + 1]![0]!, grid[r + 1]![0]!, grid[r]![0]!, inner[r]![0]!, look(r, 0));
    four(grid[r + 1]![e]!, inner[r + 1]![e]!, inner[r]![e]!, grid[r]![e]!, look(r, e));
  }
}
/** Seen in a mirror, a triangle turns the other way round. */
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
const share = (from: number, to: number, x: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)));
const drawn = (draw: (mesh: PaintMesh) => void): PaintMesh => {
  const mesh = new PaintMesh();
  draw(mesh);
  return mesh;
};
/** A flat outline with a thickness: `at` puts its two numbers into space, `out` is the way its front looks. */
function plate(mesh: PaintMesh, outline: readonly (readonly [number, number])[], at: (a: number, b: number) => Vec3, out: Vec3, thick: number, look: Paint): void {
  loft(mesh, [outline.map(([a, b]) => plus(at(a, b), out, -thick / 2)), outline.map(([a, b]) => plus(at(a, b), out, thick / 2))], look);
}

// ---------- Coat ----------

const power = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.8;
/** Up, half width, how far back and how far forward. */
const BODICE = [[1.17, 0.171, 0.139, 0.147], [1.21, 0.166, 0.135, 0.145], [1.3, 0.181, 0.144, 0.147], [1.4, 0.2, 0.16, 0.146], [1.49, 0.216, 0.173, 0.139], [1.58, 0.238, 0.166, 0.13], [1.655, 0.262, 0.144, 0.118], [1.705, 0.145, 0.12, 0.112]] as const;
const bodiceAt = (y: number): readonly [number, number, number] => {
  const next = Math.max(1, BODICE.findIndex(([up]) => up >= y));
  const [a, b] = [BODICE[next - 1]!, BODICE[next]!];
  const k = share(a[0], b[0], y);
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
};
/** A point of the coat's front at this place, `proud` of it. */
function onChest(x: number, y: number, proud = 0): Vec3 {
  const [w, , front] = bodiceAt(y);
  const s = Math.min(0.98, Math.abs(x) / w) ** 1.25;
  return [x, y, power(Math.sqrt(1 - s * s)) * front + proud];
}

function bodice(): Part[] {
  const mesh = new PaintMesh();
  const cloth = facets(C.coat, 1, C.light, 0.22);
  const shade = facets(C.deep, 2, C.coat, 0.4);
  const n = 16;
  loft(mesh, BODICE.map(([y, w, back, front]) => Array.from({ length: n }, (_, i): Vec3 => {
    const [s, c] = [power(Math.sin((i / n) * Math.PI * 2)), power(Math.cos((i / n) * Math.PI * 2))];
    return [s * w, y, c * (c > 0 ? front : back)];
  })), (r, i) => {
    // Below the arms the cloth turns away from the light; on the shoulders it lies in it.
    if (r >= 5) return { color: scale(C.light, 0.85 + 0.25 * dice(r, i, 3)) };
    return (i === 3 || i === 4 || i === 11 || i === 12) ? shade(r, i) : cloth(r, i);
  }, "both");
  // The edge of the upper breast: from the collar out to his right shoulder and down to the waist.
  const edge = [[-0.022, 1.69], [-0.148, 1.625], [-0.152, 1.6], [-0.118, 1.38], [-0.1, 1.175]] as const;
  for (let i = 0; i < edge.length - 1; i++) {
    const [[x0, y0], [x1, y1]] = [edge[i]!, edge[i + 1]!];
    const long = Math.hypot(x1 - x0, y1 - y0);
    const [nx, ny] = [((y1 - y0) / long) * 0.011, (-(x1 - x0) / long) * 0.011];
    const lay = (from: number, to: number, proudFrom: number, proudTo: number, color: Rgb): void => {
      const at = (x: number, y: number, k: number, proud: number): Vec3 => onChest(x + nx * k, y + ny * k, proud);
      const [a, b, c, d] = [at(x0, y0, from, proudFrom), at(x0, y0, to, proudTo), at(x1, y1, to, proudTo), at(x1, y1, from, proudFrom)];
      facet(mesh, a, b, c, { color });
      facet(mesh, a, c, d, { color });
      facet(mesh, c, b, a, { color });
      facet(mesh, d, c, a, { color });
    };
    lay(-1.2, 0.2, 0.004, 0.014, C.light);
    lay(0.2, 1.1, 0.014, 0.003, C.seam);
  }
  // Three seams down the back.
  for (const x of [-0.085, 0, 0.085]) {
    const line = [1.66, 1.5, 1.33, 1.18].map((y): Vec3 => {
      const [w, back] = bodiceAt(y);
      const u = x * (1.12 - (1.66 - y) * 0.7);
      return [u, y, -back * power(Math.sqrt(1 - (Math.abs(u) / w) ** 2.5)) - 0.003];
    });
    for (let i = 0; i < 3; i++) {
      const [p, q] = [line[i]!, line[i + 1]!];
      const [a, b, c, d]: Vec3[] = [[p[0] + 0.005, p[1], p[2]], [p[0] - 0.005, p[1], p[2]], [q[0] - 0.005, q[1], q[2]], [q[0] + 0.005, q[1], q[2]]];
      facet(mesh, a!, c!, b!, { color: C.seam });
      facet(mesh, a!, d!, c!, { color: C.seam });
    }
  }
  const bend = ([, y]: Vec3): { bone: string; share: number } => ({ bone: "chest", share: share(1.19, 1.4, y) });
  const buttons = drawn((brass) => {
    for (const [x, y] of [[-0.11, 1.57], [0.108, 1.57], [-0.07, 1.287], [0.07, 1.287], [-0.058, 1.2], [0.058, 1.2]] as const) {
      const [px, py, pz] = onChest(x, y);
      const round = (r: number, z: number): Vec3[] => Array.from({ length: 7 }, (_, i): Vec3 => [px + Math.cos((i / 7) * Math.PI * 2) * r, py + Math.sin((i / 7) * Math.PI * 2) * r, z]);
      loft(brass, [round(0.0175, pz - 0.004), round(0.0165, pz + 0.01), round(0.008, pz + 0.017)], facets(C.brass, 7 + x, C.brassLight, 0.4), "last");
    }
  });
  return [{ bone: "hips", mesh, bend }, { bone: "hips", mesh: buttons, bend }];
}

function collar(): Part {
  const mesh = new PaintMesh();
  const [top, foot]: Vec3[][] = [
    [[0.047, 1.755, 0.156], [0.112, 1.782, 0.135], [0.156, 1.8, 0.05], [0.146, 1.812, -0.06], [0.082, 1.817, -0.117], [0, 1.818, -0.129]],
    [[0.02, 1.645, 0.123], [0.092, 1.665, 0.112], [0.14, 1.69, 0.035], [0.132, 1.7, -0.055], [0.07, 1.705, -0.105], [0, 1.706, -0.12]],
  ];
  const half = new PaintMesh();
  const middle = top!.map((p, i): Vec3 => plus(plus(p, minus(foot![i]!, p), 0.5), [0, 0, 0]));
  sheet(half, [top!, middle, foot!], 0.014, facets(C.coat, 11, C.light, 0.4), facets(C.lining, 12, C.deep, 0.3));
  mesh.take(half);
  mesh.take(mirrored(half));
  // Between its wings there is nobody: only the dark.
  loft(mesh, [ring([0, 1.66, 0], 0.12, 0.105, 8), ring([0, 1.715, 0], 0.118, 0.105, 8)], { color: scale(C.lining, 0.6) }, "last");
  return { bone: "chest", mesh };
}

/** Every point of the skirt hangs on the link of its strand that ends there. */
function skirt(): Part[] {
  return (["L", "R"] as const).map((side): Part => {
    const mesh = new PaintMesh();
    const hangs = new Map<string, string>();
    const count = HALVES[side].length;
    const bone = (r: number, c: number): string => (r === 0 ? "hips" : `coat${side}${c}${"aabc"[r - 1]}`);
    const grid = SKIRT.map((_, r) => HALVES[side].map((__, c): Vec3 => {
      const p = onSkirt(side, c, r);
      hangs.set(p.join(), bone(r, c));
      return p;
    }));
    const paint = folds(C.coat, side === "L" ? 21 : 22, C.light, C.deep);
    const line = (list: readonly (readonly Vec3[])[], half: PaintMesh, flip: boolean): void => sheet(half, list, 0.013, (r, c) => (!flip && c === 0 ? { color: scale(C.deep, 1.1 - 0.08 * r) } : paint(r, flip ? count - 2 - c : c)), facets(C.lining, 24, C.deep, 0.3), (p, r, c) => hangs.set(p.join(), bone(r, flip ? count - 1 - c : c)));
    // On his right the columns run the other way round, so that the outside stays outside.
    if (side === "L") line(grid, mesh, false);
    else line(grid.map((row) => [...row].reverse()), mesh, true);
    return { bone: "hips", mesh, bend: (p) => ({ bone: hangs.get(p.join()) ?? "hips", share: 1 }) };
  });
}

// ---------- Limbs ----------

function legs(): Part[] {
  const [sin, cos] = [Math.sin(TURNED), Math.cos(TURNED)];
  const cloth = facets(C.trousers, 31, C.shine, 0.12);
  const thigh = drawn((mesh) => limb(mesh, [[0.44, 0.105, -0.04, 0.047, 0.052], [0.5, 0.105, -0.036, 0.049, 0.054], [0.55, 0.105, -0.034, 0.052, 0.056], [0.6, 0.105, -0.036, 0.053, 0.056], [0.78, 0.105, -0.042, 0.06, 0.064], [1.02, 0.1, -0.045, 0.066, 0.072]], cloth, "last"));
  const shin = drawn((mesh) => limb(mesh, [[0.125, 0.105, -0.05, 0.053, 0.058], [0.15, 0.105, -0.05, 0.053, 0.058], [0.3, 0.105, -0.046, 0.048, 0.053], [0.46, 0.105, -0.041, 0.046, 0.051]], (r, i) => (r === 0 ? { color: scale(C.trousers, 0.6) } : cloth(r, i)), "first"));
  const shoe = drawn((mesh) => {
    // Along the shoe from the heel, across it, and up: his long toes point outwards.
    const at = (s: number, a: number, y: number): Vec3 => [ANKLE[0] + sin * s + cos * a, y, ANKLE[2] + cos * s - sin * a];
    const section = (s: number, w: number, high: number, low = 0.02): Vec3[] => [at(s, w, low), at(s, w * 0.95, low + (high - low) * 0.55), at(s, w * 0.45, high), at(s, -w * 0.45, high), at(s, -w * 0.95, low + (high - low) * 0.55), at(s, -w, low)];
    loft(mesh, [section(-0.062, 0.034, 0.1), section(-0.04, 0.045, 0.135), section(0.025, 0.05, 0.14), section(0.075, 0.049, 0.112), section(0.15, 0.05, 0.074), section(0.24, 0.047, 0.056), section(0.31, 0.036, 0.046), section(0.342, 0.02, 0.035)], (r, i) => ({ color: i === 2 && r > 1 ? scale(C.shine, 0.75 + 0.3 * dice(r, i, 5)) : scale(C.shoe, 0.8 + 0.4 * dice(r, i, 6)) }));
    loft(mesh, [[-0.062, 0.036, 0], [0.018, 0.047, 0], [0.018, 0.047, 0.02], [0.05, 0.05, 0.012], [0.31, 0.038, 0.004], [0.342, 0.022, 0.008]].map(([s, w, low]) => section(s!, w!, 0.024, low!)), { color: C.sole });
  });
  const bend = ([, y]: Vec3): number => share(0.66, 0.46, y);
  return [
    ...["L", "R"].map((side): Part => ({ bone: `thigh${side}`, mesh: side === "L" ? thigh : mirrored(thigh), bend: (p) => ({ bone: `shin${side}`, share: bend(p) }) })),
    ...["L", "R"].map((side): Part => ({ bone: `shin${side}`, mesh: side === "L" ? shin : mirrored(shin) })),
    ...["L", "R"].map((side): Part => ({ bone: `foot${side}`, mesh: side === "L" ? shoe : mirrored(shoe) })),
  ];
}

function sleeves(): Part[] {
  /** Up, middle x and z, half width and depth; the right arm hangs further forward below the shoulder. */
  const rows: readonly Row[] = [
    [0.648, 0.446, 0.004, 0.0685, 0.067], [0.67, 0.443, 0.001, 0.069, 0.067], [0.8, 0.418, -0.018, 0.065, 0.066], [0.98, 0.381, -0.043, 0.0585, 0.066], [1.06, 0.366, -0.053, 0.057, 0.065], [1.13, 0.352, -0.058, 0.0565, 0.065],
    [1.2, 0.336, -0.056, 0.0575, 0.069], [1.3, 0.311, -0.05, 0.057, 0.076], [1.44, 0.279, -0.041, 0.055, 0.083], [1.55, 0.256, -0.036, 0.053, 0.08], [1.62, 0.245, -0.035, 0.046, 0.062], [1.662, 0.236, -0.035, 0.025, 0.035],
  ];
  const forward = (y: number): number => (y > 1.13 ? 0.043 * share(1.6, 1.13, y) : lerp(0.043, 0.195, share(1.13, 0.655, y)));
  return ["L", "R"].flatMap((side): Part[] => {
    const way = side === "L" ? 1 : -1;
    const own = rows.map(([y, x, z, w, d]): Row => [y, way * x, z + (side === "R" ? forward(y) : 0), w, d]);
    const paint = folds(C.coat, side === "L" ? 41 : 42, C.light, C.deep);
    const mesh = drawn((cloth) => {
      loft(cloth, own.map(([y, x, z, w, d]) => ring([x, y, z], w * 1.08, d * 1.08, 8, Math.PI / 8)), (r, i) => (r === 0 ? { color: C.seam } : paint(r * 0.5, i)), "last");
      // Inside the cuff it is dark.
      const [y, x, z, w, d] = own[0]!;
      loft(cloth, [ring([x, y + 0.05, z], w * 0.9, d * 0.9, 8, Math.PI / 8), ring([x, y, z], w * 1.08, d * 1.08, 8, Math.PI / 8)].reverse(), { color: C.lining }, "last");
    });
    return [{ bone: `arm${side}`, mesh, bend: ([, up]) => ({ bone: `fore${side}`, share: share(1.24, 1.03, up) }) }];
  });
}

/** Four pale tickets in a thin hand. */
function fan(): Part[] {
  const [sin, cos] = [Math.sin(FAN_TURN), Math.cos(FAN_TURN)];
  /** In the plane of the fan: outwards, up, and out of it. */
  const at = (u: number, v: number, out = 0): Vec3 => [PIVOT[0] + cos * u - sin * out, PIVOT[1] + v, PIVOT[2] + sin * u + cos * out];
  const tickets = SPREAD.flatMap((turn, i): Part[] => {
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const layer = 0.013 - i * 0.01;
    const on = (a: number, b: number, more = 0): Vec3 => at(a * c + b * s, a * s - b * c, layer + more);
    // Two notches in the end of each, where others have already been.
    const outline = [[0.044, 0.02], [-0.044, 0.02], [-0.044, 0.252], [-0.032, 0.252], [-0.025, 0.238], [-0.013, 0.238], [-0.0085, 0.252], [0.0085, 0.252], [0.013, 0.238], [0.025, 0.238], [0.032, 0.252], [0.044, 0.252]] as const;
    const paper = drawn((mesh) => {
      plate(mesh, outline, (a, b) => on(a, b), FAN.flat, 0.005, (r, k) => ({ color: scale(blend(C.paper, C.paperDark, 0.1), (i % 2 ? 0.84 : 1) * (0.97 + 0.06 * dice(r, k, i))) }));
      // A dark edge along the side that lies on the next one.
      for (const [way, a, b] of [[1, 0.0375, 0.044], [-1, -0.044, -0.0375]] as const) {
        const [p, q, r, t] = [on(a, 0.024, 0.0032 * way), on(b, 0.024, 0.0032 * way), on(b, 0.251, 0.0032 * way), on(a, 0.251, 0.0032 * way)];
        if (way > 0) { facet(mesh, r, q, p, { color: C.crease }); facet(mesh, t, r, p, { color: C.crease }); } else { facet(mesh, p, q, r, { color: C.crease }); facet(mesh, p, r, t, { color: C.crease }); }
      }
    });
    const edge = drawn((mesh) => {
      for (const side of [1, -1]) {
        for (const a of [-0.036, -0.018, 0, 0.018]) {
          const [p, q, r, t] = [on(a, 0.2, 0.004 * side), on(a + 0.013, 0.2, 0.004 * side), on(a + 0.013, 0.208, 0.004 * side), on(a, 0.208, 0.004 * side)];
          if (side < 0) { facet(mesh, p, q, r, { color: C.ember }); facet(mesh, p, r, t, { color: C.ember }); } else { facet(mesh, r, q, p, { color: C.ember }); facet(mesh, t, r, p, { color: C.ember }); }
        }
      }
    });
    return [{ bone: `fan${i}`, mesh: paper }, { bone: `fan${i}`, lit: "threat", mesh: edge }];
  });
  const hand = drawn((mesh) => {
    const skin = facets(C.skin, 51, C.skinDark, 0.3);
    limb(mesh, [[0.555, 0.482, 0.012, 0.034, 0.03], [0.6, 0.472, 0.01, 0.04, 0.028], [0.655, 0.45, 0.005, 0.03, 0.026], [0.7, 0.442, 0.0, 0.028, 0.026]], skin, "both", 6);
    const finger = (points: readonly Vec3[], r: number, seed: number): void => {
      loft(mesh, points.map((p, i): Vec3[] => {
        const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
        const d = norm(minus(a, b));
        const u = norm(cross([0, 0, 1], d));
        const v = cross(d, u);
        const w = r * (1 - 0.13 * i);
        return Array.from({ length: 5 }, (_, k) => plus(plus(p, u, Math.sin((k / 5) * Math.PI * 2) * w), v, Math.cos((k / 5) * Math.PI * 2) * w));
      }), facets(C.skin, 52 + seed, C.skinDark, 0.35));
    };
    // The thumb lies in front, the four fingers behind, and each ends a little lower than the next.
    finger([at(-0.05, 0.075, 0.02), at(-0.045, 0.03, 0.04), at(-0.012, -0.03, 0.032), at(-0.004, -0.075, 0.026)], 0.017, 0);
    for (let i = 0; i < 4; i++) finger([at(-0.035 + i * 0.022, 0.05, -0.012), at(-0.03 + i * 0.03, 0.005, -0.045), at(-0.02 + i * 0.031, -0.045 + i * 0.008, -0.04), at(-0.012 + i * 0.03, -0.075 + i * 0.011, -0.03)], 0.0145, i + 1);
  });
  return [{ bone: "handL", mesh: hand }, ...tickets];
}

/** Two heavy crossed levers on a bolt; both edges of each are read off the front view, in its own pixels. */
function punch(): Part[] {
  const [sin, cos] = [Math.sin(PUNCH_TURN), Math.cos(PUNCH_TURN)];
  const at = (px: number, py: number): Vec3 => {
    const [u, y] = [(px - 313) * 0.00225, (1002 - py) * 0.00225];
    return [BOLT[0] + u * cos, y, BOLT[2] + u * sin + (BOLT[1] - y) * 0.3];
  };
  type Rib = readonly [x: number, y: number, x2: number, y2: number, thick: number];
  const lever = (ribs: readonly Rib[], layer: number, seed: number): PaintMesh => drawn((mesh) => {
    loft(mesh, ribs.map(([x, y, x2, y2, thick]): Vec3[] => {
      const point = (k: number, out: number): Vec3 => plus(at(lerp(x, x2, k), lerp(y, y2, k)), PUNCH.flat, layer + out * thick);
      // Six corners: flat in front and behind, with a bevel along each edge.
      return [point(0, 0.12), point(0.2, -0.5), point(0.8, -0.5), point(1, -0.12), point(0.8, 0.5), point(0.2, 0.5)];
    }), (r, i) => {
      // The bevels catch the light or lose it; the flat of the iron lies between.
      const k = 0.88 + 0.24 * dice(r, i, seed);
      return { color: i === 0 || i === 5 ? scale(C.ironLight, k) : i === 2 || i === 3 ? scale(C.ironDark, k * 0.9) : scale(blend(C.iron, C.ironDark, 0.25), k) };
    });
  });
  const fixed = lever([
    [292, 690, 319, 690, 0.036], [288, 716, 321, 722, 0.042], [270, 775, 314, 775, 0.056], [276, 810, 318, 794, 0.066], [291, 827, 340, 813, 0.07],
    [310, 852, 351, 853, 0.07], [308, 884, 340, 891, 0.07], [297, 888, 336, 896, 0.068], [294, 913, 322, 916, 0.06],
  ], 0.014, 61);
  const free = lever([
    [340, 731, 371, 735, 0.046], [331, 760, 366, 762, 0.056], [317, 790, 360, 795, 0.066], [300, 806, 328, 842, 0.07],
    [276, 812, 302, 848, 0.07], [254, 831, 291, 852, 0.07], [246, 870, 283, 877, 0.07], [248, 885, 289, 886, 0.068], [257, 907, 283, 910, 0.06],
  ], -0.014, 62);
  // Where the jaws meet the iron is hot: that is what bites.
  const tooth = (x: number, y: number, x2: number, y2: number, layer: number): PaintMesh => drawn((mesh) => {
    const point = (px: number, py: number, out: number): Vec3 => plus(at(px, py), PUNCH.flat, layer + out);
    const [dx, dy] = [(y2 - y) * 0.14, (x - x2) * 0.14];
    loft(mesh, [[x, y], [x2, y2]].map(([px, py]) => [point(px! - dx, py! - dy, -0.03), point(px! + dx, py! + dy, -0.02), point(px! + dx, py! + dy, 0.02), point(px! - dx, py! - dy, 0.03)]), { color: C.ember });
  });
  const bolt = drawn((mesh) => {
    const round = (r: number, out: number): Vec3[] => Array.from({ length: 7 }, (_, i) => plus(at(313 + Math.cos((i / 7) * Math.PI * 2) * r, 822 - Math.sin((i / 7) * Math.PI * 2) * r), PUNCH.flat, out));
    loft(mesh, [round(9, -0.062), round(12, -0.048), round(12, 0.048), round(9, 0.062)], facets(C.ironLight, 63, C.ironDark, 0.3));
  });
  return [{ bone: "handR", mesh: fixed }, { bone: "jaw", mesh: free }, { bone: "handR", mesh: bolt },
    { bone: "handR", lit: "threat", mesh: tooth(296, 891, 294, 911, 0.014) }, { bone: "jaw", lit: "threat", mesh: tooth(289, 889, 284, 908, -0.014) }];
}

// ---------- Head and watch ----------

const LAMP = 0.022;
function lantern(): Part[] {
  const eight = (y: number, r: number): Vec3[] => ring([0, y, LAMP], r, r, 8, Math.PI / 8);
  const brass = facets(C.brass, 71, C.brassLight, 0.25);
  const body = drawn((mesh) => {
    loft(mesh, [eight(1.7, 0.088), eight(1.77, 0.1), eight(1.802, 0.1), eight(1.846, 0.064), eight(1.853, 0.072), eight(1.883, 0.072), eight(1.888, 0.06)], (r, i) => (r === 3 ? { color: C.brassDark } : brass(r, i)));
    loft(mesh, [eight(2.024, 0.069), eight(2.034, 0.073), eight(2.052, 0.073), eight(2.085, 0.05)], brass);
    // The little wheel that turns up the wick.
    mesh.bar([0, 1.81, LAMP + 0.075], [0, 1.812, LAMP + 0.112], 0.019, { color: C.brassLight }, 6);
    facet(mesh, [-0.016, 1.802, LAMP + 0.112], [0.016, 1.802, LAMP + 0.112], [0, 1.829, LAMP + 0.112], { color: C.brassDark });
    // A square cage: four bars at the corners, each with a foot and a shoulder.
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const corner = (r: number, y: number, thick: number): Vec3[] => ring([sx * r, y, LAMP + sz * r], thick * Math.SQRT1_2, thick * Math.SQRT1_2, 4, Math.PI / 4);
      const post = facets(C.brass, 72 + sx + sz * 2, sz > 0 ? C.brassLight : C.brassDark, 0.5);
      loft(mesh, [corner(0.126, 1.826, 0.031), corner(0.13, 1.85, 0.034), corner(0.105, 2.055, 0.032), corner(0.092, 2.085, 0.028)], post);
      loft(mesh, [corner(0.066, 1.782, 0.026), corner(0.126, 1.834, 0.03)], post, "none");
    }
  });
  const glass = drawn((mesh) => {
    const rows = [[1.886, 0.066], [1.918, 0.083], [1.955, 0.089], [1.992, 0.083], [2.028, 0.068]] as const;
    // Dark red glass, sooty at the top; its facets hardly differ, or it would be a chessboard.
    loft(mesh, rows.map(([y, r]) => eight(y, r)), (r, i) => ({ color: scale(blend(C.glass, C.sooty, r / 3), 0.96 + 0.08 * dice(r, i, 9)) }), "none");
    /** On the pane in front or behind, a little proud of it. */
    const on = (x: number, y: number, way: number, proud: number): Vec3 => {
      const next = Math.max(1, rows.findIndex(([up]) => up >= y));
      const [[y0, r0], [y1, r1]] = [rows[next - 1]!, rows[next]!];
      return [x * way, y, LAMP + way * (lerp(r0, r1, share(y0, y1, y)) * Math.cos(Math.PI / 8) + proud)];
    };
    // One flame, low in the middle: a drop within a drop.
    const drop = [[0, 1], [0.42, 0.62], [0.82, 0.18], [1, -0.28], [0.8, -0.72], [0.36, -1], [-0.36, -1], [-0.8, -0.72], [-1, -0.28], [-0.82, 0.18], [-0.42, 0.62]] as const;
    for (const way of [1, -1]) {
      for (const [wide, high, low, proud, color] of [[0.033, 0.052, 1.944, 0.003, C.ember], [0.024, 0.04, 1.934, 0.006, C.flame], [0.012, 0.022, 1.922, 0.009, C.flameCore]] as const) {
        const points = drop.map(([x, y]) => on(x * wide, low + y * high, way, proud));
        const middle = on(0, low - high * 0.2, way, proud + 0.002);
        points.forEach((p, i) => facet(mesh, middle, points[(i + 1) % points.length]!, p, { color }));
      }
    }
  });
  return [{ bone: "head", mesh: body }, { bone: "head", lit: "threat", mesh: glass }];
}

function cap(): Part {
  const mesh = new PaintMesh();
  const oval = (y: number, wide: number, deep: number, falls: number, z = 0.02): Vec3[] => ring([0, y, z], wide, deep, 12, Math.PI / 12).map(([x, up, zz]): Vec3 => [x, up + (zz - z) * falls, zz]);
  const black = facets(C.cap, 81, C.capLight, 0.2);
  loft(mesh, [oval(2.048, 0.116, 0.113, 0.02), oval(2.052, 0.119, 0.116, 0.02), oval(2.095, 0.119, 0.116, 0.14), oval(2.11, 0.123, 0.12, 0.16), oval(2.151, 0.157, 0.152, 0.25), oval(2.165, 0.15, 0.146, 0.25), oval(2.178, 0.08, 0.08, 0.14)],
    (r, i) => (r === 2 ? { color: scale(C.capLight, 1.05) } : r >= 4 ? { color: scale(C.capLight, 0.75 + 0.3 * dice(r, i, 82)) } : black(r, i)));
  // The peak: from the band forward and a little down, with a turned edge.
  const back = [-0.105, -0.07, 0, 0.07, 0.105].map((x, i): Vec3 => [x, [2.066, 2.078, 2.085, 2.078, 2.066][i]!, [0.075, 0.11, 0.127, 0.11, 0.075][i]!]);
  const front = [-0.095, -0.06, 0, 0.06, 0.095].map((x, i): Vec3 => [x, [2.05, 2.05, 2.054, 2.05, 2.05][i]!, [0.135, 0.205, 0.231, 0.205, 0.135][i]!]);
  const peak = new PaintMesh();
  sheet(peak, [back, front], 0.012, (r, c) => ({ color: scale(C.capLight, c === 1 || c === 2 ? 1.1 : 0.7 + 0.1 * r) }), { color: scale(C.cap, 0.6) });
  mesh.take(peak);
  // A brass wheel for a badge.
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2];
    facet(mesh, [0, 2.123, 0.162], [Math.cos(a) * 0.02, 2.123 + Math.sin(a) * 0.02, 0.157 + Math.sin(a) * 0.012], [Math.cos(b) * 0.02, 2.123 + Math.sin(b) * 0.02, 0.157 + Math.sin(b) * 0.012], { color: i % 2 ? C.brass : C.brassLight });
  }
  return { bone: "cap", mesh };
}

function watch(): Part[] {
  const [, y, z] = DIAL;
  const round = (r: number, at: number, n = 12): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => [Math.cos(((i + 0.5) / n) * Math.PI * 2) * r, y + Math.sin(((i + 0.5) / n) * Math.PI * 2) * r, at]);
  const rim = facets(C.rim, 91, C.rimLight, 0.4);
  const metal = drawn((mesh) => {
    loft(mesh, [round(0.09, 0.128), round(0.105, 0.145), round(0.105, 0.178), round(0.094, 0.2), round(0.084, z)], (r, i) => (r === 3 ? { color: scale(C.rim, 0.55) } : r === 2 ? { color: scale(C.rimLight, 0.85 + 0.35 * dice(r, i, 4)) } : rim(r, i)), "first");
    limb(mesh, [[1.515, 0, 0.165, 0.014, 0.014], [1.535, 0, 0.165, 0.02, 0.016], [1.545, 0, 0.165, 0.012, 0.012]], rim, "both", 6);
    const loop = Array.from({ length: 9 }, (_, i): Vec3 => [Math.sin((i / 8) * Math.PI * 2) * 0.026, 1.565 - Math.cos((i / 8) * Math.PI * 2) * 0.024, 0.165]);
    mesh.wire(loop, 0.0085, { color: C.rimLight }, 5);
    // Twelve strokes and the small dial of the seconds.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const [r0, r1, w] = [i % 3 ? 0.068 : 0.06, 0.077, i % 3 ? 0.0025 : 0.0045];
      const p = (r: number, k: number): Vec3 => [s * r + c * w * k, y + c * r - s * w * k, z + 0.002];
      facet(mesh, p(r0, -1), p(r0, 1), p(r1, 1), { color: C.ink });
      facet(mesh, p(r0, -1), p(r1, 1), p(r1, -1), { color: C.ink });
    }
    const small = (r: number): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => [Math.cos((i / 8) * Math.PI * 2) * r, y - 0.042 + Math.sin((i / 8) * Math.PI * 2) * r, z + 0.002]);
    const [outer, inner] = [small(0.021), small(0.0165)];
    for (let i = 0; i < 8; i++) {
      facet(mesh, outer[i]!, outer[(i + 1) % 8]!, inner[(i + 1) % 8]!, { color: C.rim });
      facet(mesh, outer[i]!, inner[(i + 1) % 8]!, inner[i]!, { color: C.rim });
    }
  });
  const face = drawn((mesh) => {
    const [edge, inner] = [round(0.0865, z), round(0.045, z)];
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      const warm: Look = { color: scale(C.amber, 0.88 + 0.2 * dice(i, 1, 3)) };
      facet(mesh, edge[i]!, edge[j]!, inner[j]!, warm);
      facet(mesh, edge[i]!, inner[j]!, inner[i]!, warm);
      facet(mesh, inner[i]!, inner[j]!, [0, y, z], { color: scale(C.amberLight, 0.92 + 0.15 * dice(i, 2, 3)) });
    }
  });
  const hand = (long: number, wide: number, out: number): PaintMesh => drawn((mesh) => {
    const [a, b, c, d]: Vec3[] = [[-wide, y, z + out], [0, y - long * 0.22, z + out], [wide, y, z + out], [0, y + long, z + out]];
    facet(mesh, a!, b!, c!, { color: C.ink });
    facet(mesh, a!, c!, d!, { color: C.ink });
  });
  return [{ bone: "watch", mesh: metal }, { bone: "watch", lit: "weak", mesh: face }, { bone: "hour", mesh: hand(0.043, 0.008, 0.006) }, { bone: "minute", mesh: hand(0.066, 0.0055, 0.01) }];
}

export const conductorParts = (): Part[] => [...bodice(), collar(), ...skirt(), ...legs(), ...sleeves(), ...fan(), ...punch(), ...lantern(), cap(), ...watch()];
