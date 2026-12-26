import { blend, cross, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, lerp, loft, type Part } from "./rig";

/** The Pursuer's bones and shape. The left half is written down and mirrored; numbers are in docs/arena/reference/views/pursuer/parts.json. */

/** Where a limb ends as modelled, on his left: what `Rig.reach` takes. */
export const ANKLE: Vec3 = [0.275, 0.13, -0.07];
export const WRIST: Vec3 = [0.585, 1.28, 0.01];
/** The sole's ends, straight below the ankle's line. */
export const HEEL = -0.21;
export const TOE = 0.25;

const left: Bone[] = [
  { name: "thigh", parent: "hips", at: [0.19, 1.22, 0] },
  { name: "shin", parent: "thigh", at: [0.24, 0.62, 0.02] },
  { name: "foot", parent: "shin", at: ANKLE },
  { name: "arm", parent: "chest", at: [0.38, 2.03, -0.02] },
  { name: "fore", parent: "arm", at: [0.5, 1.68, -0.07] },
  { name: "hand", parent: "fore", at: WRIST },
  { name: "cape", parent: "chest", at: [0.3, 2.2, -0.02] },
  { name: "front1", parent: "hips", at: [0.41, 1.22, -0.08] },
  { name: "front2", parent: "front1", at: [0.45, 0.9, 0.05] },
  { name: "front3", parent: "front2", at: [0.5, 0.58, 0.05] },
  { name: "back1", parent: "hips", at: [0.18, 1.22, -0.27] },
  { name: "back2", parent: "back1", at: [0.22, 0.9, -0.33] },
  { name: "back3", parent: "back2", at: [0.27, 0.58, -0.41] },
];
const middle = new Set(["hips", "chest", "head"]);
const named = (name: string, side: string): string => (middle.has(name) ? name : name + side);

export const BONES: readonly Bone[] = [
  { name: "hips", at: [0, 1.22, 0] },
  { name: "chest", parent: "hips", at: [0, 1.45, -0.02] },
  { name: "head", parent: "chest", at: [0, 2.24, 0] },
  { name: "crack", parent: "chest", at: [0, 1.95, -0.3] },
  { name: "flap", parent: "hips", at: [0, 1.24, 0.24] },
  ...["L", "R"].flatMap((side) => left.map(({ name, parent, at }): Bone => ({
    name: name + side, parent: named(parent!, side), at: side === "L" ? at : [-at[0], at[1], at[2]],
  }))),
];

// ---------- Paint ----------

/** Brighter than on the sheet: he walks at night, and black cloth would be a hole in the picture. */
const C = {
  coat: hex("#432b47"), red: hex("#75343e"), lining: hex("#2c1b35"), sleeve: hex("#452a4b"), vest: hex("#4d3548"), trousers: hex("#402b52"),
  boot: hex("#4b303f"), sole: hex("#2a1c2b"), glove: hex("#573a58"), iron: hex("#6b5e74"), rim: hex("#887b8c"), strap: hex("#653440"),
  hood: hex("#4c2f47"), dark: hex("#120b18"), amber: hex("#ff6a06"), core: hex("#ff8a1a"), ember: hex("#ff4a1c"),
};

const dice = (a: number, b: number, c: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Lighter and darker facets of one colour, some of them leaning to another, as a painter lays them. */
const facets = (base: Rgb, seed: number, other: Rgb = base, much = 0.4) => (r: number, i: number): Look => {
  const [a, b] = [dice(r, i, seed), dice(i, r, seed + 3)];
  return { color: scale(blend(base, other, b < much ? 0.75 : b * 0.2), 0.72 + a * 0.6) };
};
type Paint = ReturnType<typeof facets>;
/** The same for hanging cloth, where light and colour run down a fold instead of from facet to facet. */
const folds = (base: Rgb, seed: number, other: Rgb, much = 0.3): Paint => (r, c) => {
  const [a, b] = [dice(c, 1, seed), dice(c, 2, seed)];
  return { color: scale(blend(base, other, b < much ? 0.15 + r * 0.22 : 0.03 + r * 0.09), 0.74 + a * 0.42 + dice(r, c, seed) * 0.14) };
};

// ---------- Forms ----------

/** A limb: rows of [up, middle x, middle z, half width, half depth], lowest first, with eight flat sides. */
function limb(mesh: PaintMesh, rows: readonly (readonly [number, number, number, number, number])[], look: Paint | Look, ends: "both" | "none" = "both"): void {
  const grow = 1 / Math.cos(Math.PI / 8);
  loft(mesh, rows.map(([y, x, z, w, d]) => Array.from({ length: 8 }, (_, i): Vec3 => {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    return [x + Math.sin(a) * w * grow, y, z + Math.cos(a) * d * grow];
  })), look, ends);
}

/** A flat-sided block between two four-cornered ends; corners run round as seen from the second end. */
const block = (mesh: PaintMesh, from: readonly Vec3[], to: readonly Vec3[], look: Look | Paint): void => loft(mesh, [from, to], look);

/**
 * Cloth or plate with a thickness, from a grid whose rows run downwards and whose columns run from the front over the
 * left to the back. Gives one mesh for each row of fields, so that each can hang on a bone of its own. `bare` leaves
 * out the inside of the first rows, where nobody can see it.
 */
function sheet(grid: readonly (readonly Vec3[])[], thick: number, look: Paint, inside: Paint | Look, bare = 0): PaintMesh[] {
  const [rows, cols] = [grid.length, grid[0]!.length];
  const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const inner = grid.map((row, r) => row.map((p, c): Vec3 => {
    const across = minus(row[Math.min(c + 1, cols - 1)]!, row[Math.max(c - 1, 0)]!);
    const down = minus(grid[Math.min(r + 1, rows - 1)]![c]!, grid[Math.max(r - 1, 0)]![c]!);
    const n = norm(cross(down, across));
    return [p[0] - n[0] * thick, p[1] - n[1] * thick, p[2] - n[2] * thick];
  }));
  const under = typeof inside === "function" ? inside : () => inside;
  return Array.from({ length: rows - 1 }, (_, r) => {
    const mesh = new PaintMesh();
    const four = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, paint: Look): void => {
      facet(mesh, a, b, c, paint);
      facet(mesh, a, c, d, paint);
    };
    for (let c = 0; c < cols - 1; c++) {
      four(grid[r + 1]![c]!, grid[r + 1]![c + 1]!, grid[r]![c + 1]!, grid[r]![c]!, look(r, c));
      if (r >= bare) four(inner[r + 1]![c + 1]!, inner[r + 1]![c]!, inner[r]![c]!, inner[r]![c + 1]!, under(r, c));
      if (r === 0) four(grid[0]![c]!, grid[0]![c + 1]!, inner[0]![c + 1]!, inner[0]![c]!, look(r, c));
      if (r === rows - 2) four(inner[r + 1]![c]!, inner[r + 1]![c + 1]!, grid[r + 1]![c + 1]!, grid[r + 1]![c]!, look(r, c));
    }
    four(inner[r + 1]![0]!, grid[r + 1]![0]!, grid[r]![0]!, inner[r]![0]!, look(r, 0));
    const e = cols - 1;
    four(grid[r + 1]![e]!, inner[r + 1]![e]!, inner[r]![e]!, grid[r]![e]!, look(r, e));
    return mesh;
  });
}
const whole = (pieces: readonly PaintMesh[]): PaintMesh => {
  const mesh = new PaintMesh();
  for (const piece of pieces) mesh.take(piece);
  return mesh;
};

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

const share = (from: number, to: number, x: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)));

// ---------- The body ----------

function torso(): Part {
  const mesh = new PaintMesh();
  // Up, half width, how far back and how far forward. The neck closes the collar when he bows his head.
  const rows = [[1.16, 0.405, 0.3, 0.24], [1.36, 0.385, 0.28, 0.255], [1.6, 0.325, 0.275, 0.26], [1.83, 0.36, 0.3, 0.275], [2.0, 0.4, 0.315, 0.275], [2.14, 0.4, 0.3, 0.25], [2.25, 0.24, 0.22, 0.2], [2.34, 0.13, 0.13, 0.13], [2.43, 0.1, 0.12, 0.08]] as const;
  const power = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.75;
  const cloth = facets(C.coat, 1, C.red, 0.16);
  const vest = facets(C.vest, 2);
  loft(mesh, rows.map(([y, w, back, front]) => Array.from({ length: 12 }, (_, i): Vec3 => {
    const [s, c] = [power(Math.sin((i / 12) * Math.PI * 2)), power(Math.cos((i / 12) * Math.PI * 2))];
    return [s * w, y, c * (c > 0 ? front : back)];
  })), (r, i) => (r > 6 ? { color: C.lining } : i === 0 || i === 11 ? vest(r, i) : cloth(r, i)), "last");
  // Two strips of cloth crossed over the chest, and the sash below them.
  const strip = (a: Vec3, b: Vec3, wide: number, paint: Paint, seed: number): void => {
    const d = norm([b[0] - a[0], b[1] - a[1], 0]);
    const side: Vec3 = [-d[1] * wide, d[0] * wide, 0];
    const at = (p: Vec3, k: number, z: number): Vec3 => [p[0] + side[0] * k, p[1] + side[1] * k, p[2] + z];
    const s = seed;
    const low = [a, b].map((p) => [at(p, 1, 0), at(p, -1, 0), at(p, -1, -0.05), at(p, 1, -0.05)]);
    loft(mesh, low, (r, i) => paint(r + s, i), "none");
  };
  strip([0.1, 2.13, 0.262], [-0.12, 1.88, 0.3], 0.036, facets(C.glove, 5), 1);
  strip([-0.1, 2.13, 0.265], [0.13, 1.86, 0.305], 0.036, facets(C.vest, 6, C.red), 2);
  strip([-0.13, 1.76, 0.293], [0.14, 1.4, 0.285], 0.045, facets(C.vest, 7, C.red), 3);
  return { bone: "hips", mesh, bend: ([, y]) => ({ bone: "chest", share: share(1.3, 1.62, y) }) };
}

/** The tunic below the coat's opening: short, torn, pushed forward by the knees. */
function flap(): Part {
  const grid: Vec3[][] = [
    [[-0.2, 1.42, 0.262], [-0.07, 1.42, 0.285], [0.07, 1.42, 0.285], [0.2, 1.42, 0.262]],
    [[-0.22, 1.24, 0.262], [-0.075, 1.24, 0.29], [0.08, 1.24, 0.29], [0.22, 1.24, 0.262]],
    [[-0.17, 1.08, 0.27], [-0.06, 1.17, 0.29], [0.1, 1.06, 0.29], [0.215, 0.98, 0.262]],
  ];
  return { bone: "hips", mesh: whole(sheet(grid, 0.022, facets(C.vest, 9, C.red, 0.25), { color: C.lining })), bend: ([, y]) => ({ bone: "flap", share: share(1.3, 1.12, y) }) };
}

function hood(): Part[] {
  const mesh = new PaintMesh();
  // Lines from the opening to the back, the ridge first.
  const lines: Vec3[][] = [
    [[0, 2.55, 0.33], [0, 2.67, 0.2], [0, 2.7, 0.05], [0, 2.635, -0.06], [0, 2.635, -0.06]],
    [[0.07, 2.49, 0.305], [0.09, 2.635, 0.16], [0.098, 2.65, 0.03], [0.06, 2.61, -0.055], [0, 2.635, -0.06]],
    [[0.13, 2.425, 0.262], [0.152, 2.5, 0.14], [0.15, 2.5, 0], [0.09, 2.49, -0.09], [0, 2.5, -0.105]],
    [[0.16, 2.33, 0.212], [0.172, 2.33, 0.12], [0.168, 2.33, -0.02], [0.1, 2.32, -0.125], [0, 2.32, -0.145]],
    [[0.055, 2.15, 0.262], [0.13, 2.13, 0.16], [0.15, 2.15, 0], [0.1, 2.15, -0.12], [0, 2.15, -0.15]],
  ];
  const paint = facets(C.hood, 11, C.red, 0.22);
  const half = new PaintMesh();
  for (let r = 0; r < lines.length - 1; r++) {
    for (let c = 0; c < 4; c++) {
      const [a, b, d, e] = [lines[r + 1]![c]!, lines[r + 1]![c + 1]!, lines[r]![c + 1]!, lines[r]![c]!];
      facet(half, a, b, d, paint(r, c));
      facet(half, a, d, e, paint(r + 7, c));
    }
  }
  // The rim turns inwards, and behind it there is nobody.
  const rim = lines.map(([p]) => p!);
  const inner: Vec3[] = [[0, 2.515, 0.31], [0.052, 2.465, 0.29], [0.105, 2.412, 0.25], [0.132, 2.33, 0.205], [0.032, 2.17, 0.25]];
  const deep: Vec3[] = [[0, 2.5, 0.2], [0.05, 2.46, 0.2], [0.1, 2.41, 0.18], [0.125, 2.33, 0.16], [0.03, 2.17, 0.2]];
  const edge = facets(scale(C.hood, 1.5), 12, C.red, 0.3);
  for (let r = 0; r < rim.length - 1; r++) {
    facet(half, rim[r + 1]!, rim[r]!, inner[r]!, edge(r, 0));
    facet(half, rim[r + 1]!, inner[r]!, inner[r + 1]!, edge(r, 1));
    facet(half, inner[r + 1]!, inner[r]!, deep[r]!, { color: C.dark });
    facet(half, inner[r + 1]!, deep[r]!, deep[r + 1]!, { color: C.dark });
    facet(half, deep[r + 1]!, deep[r]!, [0, 2.35, 0.17], { color: C.dark });
  }
  facet(half, [0, 2.17, 0.2], deep[4]!, [0, 2.35, 0.17], { color: C.dark });
  mesh.take(half);
  mesh.take(mirrored(half));
  const eye = new PaintMesh();
  const [a, b, c, d]: Vec3[] = [[0.02, 2.43, 0.25], [0.062, 2.415, 0.247], [0.102, 2.47, 0.228], [0.046, 2.462, 0.254]];
  facet(eye, a!, b!, d!, { color: C.ember });
  facet(eye, b!, c!, d!, { color: C.ember });
  eye.take(mirrored(eye));
  return [{ bone: "head", mesh }, { bone: "head", lit: "threat", mesh: eye }];
}

/** The amber star between his shoulder blades, over the dark of the torn coat; `x` runs to his left. */
function crack(): Part[] {
  // How far back the coat is there: the torso's own rows, a little flatter to the sides.
  const at = (x: number, y: number, proud: number): Vec3 => {
    const back = y < 1.83 ? lerp(0.275, 0.3, share(1.6, 1.83, y)) : y < 2 ? lerp(0.3, 0.315, share(1.83, 2, y)) : y < 2.14 ? lerp(0.315, 0.3, share(2, 2.14, y)) : lerp(0.3, 0.22, share(2.14, 2.25, y));
    return [x, y, -back * (1 - 0.45 * Math.abs(x)) - proud];
  };
  // A line that is wide in the middle and runs out in points: [x, up, half its width].
  const vein = (mesh: PaintMesh, line: readonly (readonly [number, number, number])[], proud: number, more: number, bulge: number, look: (i: number) => Look): void => {
    const edges = line.map(([x, y, w], i) => {
      const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [sx, sy] = [(-(b[1] - a[1]) / long) * (w + more), ((b[0] - a[0]) / long) * (w + more)];
      return [at(x + sx, y + sy, proud), at(x, y, proud + w * bulge), at(x - sx, y - sy, proud)] as const;
    });
    for (let i = 0; i < edges.length - 1; i++) {
      for (const k of [0, 1] as const) {
        const [p, q, s, u] = [edges[i]![k], edges[i]![k + 1]!, edges[i + 1]![k + 1]!, edges[i + 1]![k]];
        facet(mesh, q, p, u!, look(i + k));
        facet(mesh, q, u!, s, look(i + k));
      }
    }
  };
  const [glow, dark, armGlow, armDark] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const lines = [
    [[0.008, 2.24, 0.002], [-0.002, 2.14, 0.024], [0, 2.05, 0.05], [-0.006, 1.96, 0.032], [-0.006, 1.88, 0.038], [0.01, 1.78, 0.017], [0.02, 1.72, 0.011], [0.002, 1.64, 0.001]],
    [[0.02, 2.0, 0.02], [0.085, 2.02, 0.014], [0.185, 2.075, 0.002]],
    [[-0.02, 1.99, 0.02], [-0.09, 2.0, 0.015], [-0.15, 2.05, 0.01], [-0.205, 2.06, 0.001]],
    [[0.01, 1.9, 0.02], [0.075, 1.885, 0.014], [0.13, 1.81, 0.001]],
    [[-0.02, 1.88, 0.02], [-0.095, 1.865, 0.014], [-0.115, 1.83, 0.01], [-0.145, 1.75, 0.001]],
  ] as const;
  lines.forEach((line, n) => {
    vein(n ? armGlow : glow, line, n ? 0.02 : 0.013, 0, 0.2, (i) => ({ color: (i + n) % 3 ? C.amber : C.core }));
    vein(n ? armDark : dark, line, n ? 0.005 : 0.007, n ? 0.014 : 0.03, 0, () => ({ color: scale(C.lining, 0.5) }));
  });
  // Only the middle gapes: its arms would be pushed off his back. They lie over its dark edge when it does.
  return [{ bone: "crack", mesh: dark }, { bone: "crack", lit: "weak", mesh: glow }, { bone: "chest", mesh: armDark }, { bone: "chest", lit: "weak", mesh: armGlow }];
}

/** What he has twice, as it is on his left. Bones without a side are the middle ones. */
function leftParts(): Part[] {
  const parts: Part[] = [];
  const add = (bone: string, draw: (mesh: PaintMesh) => void, bend?: Part["bend"]): void => {
    const mesh = new PaintMesh();
    draw(mesh);
    parts.push({ bone, mesh, ...(bend && { bend }) });
  };

  // Leg: trousers over the knee, a boot with a lip, a cuff above the ankle.
  add("thigh", (mesh) => limb(mesh, [[0.53, 0.245, 0.0, 0.1, 0.11], [0.62, 0.24, 0.02, 0.125, 0.14], [0.7, 0.232, 0.025, 0.142, 0.15], [0.95, 0.205, 0.0, 0.165, 0.18], [1.14, 0.19, 0.0, 0.17, 0.2], [1.26, 0.18, 0, 0.13, 0.17]], facets(C.trousers, 21, C.coat, 0.3), "none"),
    ([, y]) => ({ bone: "shin", share: share(0.74, 0.54, y) }));
  add("shin", (mesh) => {
    limb(mesh, [[0.27, 0.262, -0.065, 0.1, 0.12], [0.44, 0.252, -0.04, 0.112, 0.125], [0.55, 0.245, -0.01, 0.125, 0.14]], facets(C.boot, 22, C.trousers, 0.3), "none");
    limb(mesh, [[0.53, 0.246, -0.012, 0.135, 0.15], [0.59, 0.242, 0.004, 0.142, 0.158]], facets(scale(C.boot, 1.25), 23));
    limb(mesh, [[0.145, 0.275, -0.068, 0.118, 0.135], [0.2, 0.275, -0.07, 0.122, 0.142], [0.29, 0.264, -0.066, 0.106, 0.126]], facets(scale(C.boot, 1.15), 24, C.glove, 0.3));
  });
  add("foot", (mesh) => {
    // The sole seen from above, from the toe over the outside to the heel and back.
    const sole = [[0.345, 0.25], [0.43, 0.2], [0.455, 0.08], [0.41, -0.06], [0.385, -0.19], [0.31, -0.21], [0.215, -0.19], [0.19, -0.05], [0.185, 0.1], [0.235, 0.22]] as const;
    const at = (y: number, cx: number, cz: number, k: number, long: number): Vec3[] => sole.map(([x, z]): Vec3 => [cx + (x - 0.315) * k, y, cz + (z - 0.02) * long]);
    // The sole is lifted a little at the toe.
    const flat = at(0, 0.315, 0.02, 1, 1).map(([x, y, z]): Vec3 => [x, z > 0.19 ? y + 0.012 : y, z]);
    loft(mesh, [flat, at(0.035, 0.315, 0.02, 1.02, 1.02)], { color: C.sole });
    loft(mesh, [at(0.035, 0.314, 0.018, 0.96, 0.97), at(0.09, 0.31, 0.01, 0.9, 0.92), at(0.145, 0.29, -0.045, 0.72, 0.6), at(0.19, 0.277, -0.07, 0.62, 0.46)], facets(C.boot, 25, C.strap, 0.25));
  });

  // Arm: a wide sleeve, a cuff, wrappings at the wrist.
  add("arm", (mesh) => limb(mesh, [[1.5, 0.51, -0.065, 0.1, 0.11], [1.6, 0.498, -0.085, 0.122, 0.15], [1.7, 0.487, -0.09, 0.125, 0.165], [1.88, 0.44, -0.065, 0.128, 0.165], [1.98, 0.41, -0.04, 0.125, 0.165], [2.09, 0.37, -0.02, 0.13, 0.15], [2.18, 0.32, -0.02, 0.09, 0.1]], facets(C.sleeve, 31, C.red, 0.12), "none"),
    ([, y]) => ({ bone: "fore", share: share(1.78, 1.6, y) }));
  add("fore", (mesh) => {
    limb(mesh, [[1.45, 0.535, -0.05, 0.115, 0.13], [1.5, 0.53, -0.06, 0.128, 0.15], [1.56, 0.52, -0.072, 0.12, 0.148]], facets(C.strap, 32, C.red, 0.3));
    limb(mesh, [[1.24, 0.59, 0.015, 0.068, 0.08], [1.31, 0.578, 0.005, 0.07, 0.085], [1.4, 0.545, -0.02, 0.088, 0.105], [1.47, 0.522, -0.045, 0.11, 0.125]], facets(C.sleeve, 33, C.glove, 0.4), "none");
    limb(mesh, [[1.31, 0.58, 0.005, 0.082, 0.096], [1.355, 0.567, -0.006, 0.09, 0.104]], facets(C.strap, 34));
    // The plate runs from the front edge over the outside to the back edge.
    const plate: Vec3[][] = [
      [[0.545, 1.66, 0.075], [0.65, 1.71, -0.01], [0.685, 1.75, -0.107], [0.645, 1.69, -0.195], [0.535, 1.6, -0.25]],
      [[0.575, 1.55, 0.092], [0.69, 1.585, 0.005], [0.722, 1.6, -0.085], [0.685, 1.57, -0.175], [0.56, 1.51, -0.235]],
      [[0.61, 1.31, 0.132], [0.71, 1.29, 0.075], [0.745, 1.27, 0.005], [0.7, 1.26, -0.065], [0.605, 1.26, -0.1]],
    ];
    mesh.take(whole(sheet(plate, 0.035, facets(C.iron, 35), { color: scale(C.iron, 0.35) })));
    const ridge = (row: readonly Vec3[], up: number, down: number, out: number, seed: number): void => {
      const grown = (d: number): Vec3[] => row.map(([x, y, z], i): Vec3 => [x + out * (i % 4 ? 1 : 0.3), y + d, z + out * [0.9, 0.5, 0, -0.5, -0.9][i]!]);
      mesh.take(whole(sheet([grown(up), grown(-down)], 0.05, facets(C.rim, seed), { color: scale(C.iron, 0.35) }, 1)));
    };
    ridge(plate[1]!, 0.02, 0.035, 0.022, 36);
    ridge(plate[2]!, 0.025, 0.02, 0.018, 37);
    ridge(plate[0]!, 0.006, 0.04, 0.012, 38);
  });
  add("hand", (mesh) => {
    const glove = facets(C.glove, 41, C.strap, 0.2);
    limb(mesh, [[1.05, 0.675, 0.055, 0.075, 0.115], [1.12, 0.668, 0.055, 0.082, 0.125], [1.2, 0.645, 0.04, 0.082, 0.11], [1.29, 0.59, 0.015, 0.062, 0.078]], glove);
    // Four fingers, bent in and up again. One piece with grooves: apart, their outlines would cover one another.
    const joints = [[0.765, 1.1, 0.68, 1.12], [0.75, 0.99, 0.68, 1.05], [0.61, 0.968, 0.63, 1.045], [0.525, 1.05, 0.585, 1.085]] as const;
    const fingers = joints.map(([x0, y0, x1, y1]): Vec3[] => {
      const line = Array.from({ length: 9 }, (_, i): Vec3 => {
        const deep = i % 2 ? 0 : 0.22;
        return [lerp(x0, x1, deep), lerp(y0, y1, deep), -0.062 + i * 0.029];
      });
      return [...line, [x1, y1, 0.163], [x1, y1, -0.055]];
    });
    loft(mesh, fingers, (r, i) => ({ color: scale(C.glove, 0.85 + 0.3 * (i % 2) + 0.12 * r) }));
    block(mesh, [[0.56, 1.05, 0.1], [0.51, 1.075, 0.1], [0.505, 1.075, 0.165], [0.565, 1.05, 0.17]], [[0.64, 1.23, 0.06], [0.52, 1.2, 0.07], [0.53, 1.2, 0.15], [0.63, 1.23, 0.15]], glove);
  });

  // Coat: a torn cape over the shoulder, a high collar, the lapel, and two tails that each hang on three bones.
  const cape: Vec3[][] = [
    [[0.13, 2.24, 0.2], [0.19, 2.26, 0.13], [0.22, 2.28, 0.05], [0.22, 2.3, -0.03], [0.2, 2.31, -0.09], [0.15, 2.32, -0.13], [0.08, 2.33, -0.15], [0.01, 2.33, -0.16]],
    [[0.2, 2.19, 0.262], [0.33, 2.215, 0.2], [0.43, 2.225, 0.08], [0.445, 2.23, -0.02], [0.42, 2.235, -0.12], [0.33, 2.24, -0.21], [0.18, 2.25, -0.26], [0.02, 2.28, -0.235]],
    [[0.21, 2.03, 0.298], [0.36, 2.06, 0.25], [0.49, 2.1, 0.14], [0.53, 2.1, 0.02], [0.515, 2.12, -0.11], [0.4, 2.13, -0.265], [0.21, 2.17, -0.315], [0.055, 2.23, -0.28]],
    [[0.19, 1.87, 0.305], [0.345, 1.93, 0.275], [0.53, 1.9, 0.18], [0.63, 1.965, 0.04], [0.575, 2.03, -0.13], [0.45, 1.98, -0.3], [0.24, 2.09, -0.36], [0.085, 2.18, -0.32]],
  ];
  const torn = folds(C.coat, 51, C.red, 0.2);
  const hem = folds(blend(C.coat, C.red, 0.15), 52, C.red, 0.5);
  parts.push({ bone: "chest", mesh: whole(sheet(cape, 0.022, (r, c) => (r === 2 ? hem(r, c) : torn(r, c)), { color: C.lining }, 1)), bend: ([x, y]) => ({ bone: "cape", share: share(0.18, 0.44, x) * share(2.3, 2.2, y) }) });
  const collar: Vec3[][] = [
    [[0.175, 2.2, 0.27], [0.26, 2.28, 0.17], [0.335, 2.33, 0.03], [0.265, 2.42, -0.1], [0.16, 2.485, -0.16], [0, 2.51, -0.175]],
    [[0.15, 2.15, 0.25], [0.21, 2.19, 0.15], [0.24, 2.24, 0.03], [0.2, 2.28, -0.1], [0.13, 2.31, -0.16], [0, 2.31, -0.185]],
  ];
  add("chest", (mesh) => mesh.take(whole(sheet(collar, 0.025, facets(C.coat, 53), facets(C.red, 54, C.coat, 0.4)))));
  const lapel: Vec3[][] = [
    [[0.125, 2.2, 0.255], [0.2, 2.2, 0.275]],
    [[0.1, 2.08, 0.302], [0.285, 2.1, 0.312]],
    [[0.09, 1.9, 0.318], [0.2, 1.88, 0.322]],
    [[0.085, 1.62, 0.3], [0.165, 1.62, 0.292]],
    [[0.1, 1.24, 0.302], [0.18, 1.24, 0.29]],
  ];
  parts.push({ bone: "hips", mesh: whole(sheet(lapel, 0.08, folds(blend(C.coat, C.red, 0.5), 55, C.red), { color: C.lining }, 4)), bend: ([, y]) => ({ bone: "chest", share: share(1.3, 1.62, y) }) });
  add("hips", (mesh) => block(mesh, [[0.41, 1.37, 0.21], [0.44, 1.37, 0.055], [0.33, 1.37, 0.06], [0.34, 1.37, 0.21]], [[0.36, 1.5, 0.2], [0.378, 1.5, 0.06], [0.29, 1.5, 0.06], [0.3, 1.5, 0.2]], facets(C.strap, 56)));
  tail(parts, "front", FRONT, 61);
  tail(parts, "back", BACK, 62);
  return parts;
}

const FRONT: readonly (readonly Vec3[])[] = [
  [[0.11, 1.3, 0.262], [0.25, 1.3, 0.25], [0.345, 1.3, 0.18], [0.392, 1.3, 0.04], [0.385, 1.3, -0.1]],
  [[0.215, 1.06, 0.28], [0.33, 1.06, 0.25], [0.42, 1.06, 0.155], [0.468, 1.06, 0.02], [0.465, 1.06, -0.13]],
  [[0.33, 0.74, 0.26], [0.42, 0.74, 0.22], [0.495, 0.74, 0.13], [0.54, 0.74, 0], [0.525, 0.74, -0.2]],
  [[0.37, 0.56, 0.24], [0.445, 0.56, 0.2], [0.505, 0.57, 0.12], [0.585, 0.56, -0.01], [0.555, 0.56, -0.22]],
  [[0.385, 0.32, 0.215], [0.475, 0.4, 0.18], [0.5, 0.52, 0.12], [0.62, 0.45, -0.03], [0.555, 0.5, -0.2]],
];
const BACK: readonly (readonly Vec3[])[] = [
  [[0.38, 1.3, -0.09], [0.33, 1.3, -0.2], [0.2, 1.3, -0.285], [0.1, 1.3, -0.296], [0.001, 1.3, -0.298]],
  [[0.445, 1.06, -0.13], [0.38, 1.06, -0.26], [0.24, 1.06, -0.335], [0.11, 1.06, -0.35], [0.003, 1.06, -0.352]],
  [[0.49, 0.74, -0.25], [0.41, 0.74, -0.31], [0.28, 0.74, -0.385], [0.16, 0.74, -0.4], [0.04, 0.74, -0.4]],
  [[0.49, 0.57, -0.32], [0.42, 0.56, -0.36], [0.305, 0.56, -0.44], [0.19, 0.56, -0.45], [0.085, 0.56, -0.44]],
  [[0.485, 0.44, -0.36], [0.41, 0.52, -0.39], [0.33, 0.23, -0.53], [0.21, 0.48, -0.48], [0.135, 0.29, -0.5]],
];
/** The lowest corners of each tail, which must stay above the floor. */
export const HEMS = { front: FRONT[4]!, back: BACK[4]! } as const;

function tail(parts: Part[], name: "front" | "back", grid: readonly (readonly Vec3[])[], seed: number): void {
  const bands = sheet(grid, 0.022, folds(C.coat, seed, C.red, 0.35), facets(C.lining, seed + 9), 1);
  // Each band goes over from one bone to the next, so that neighbours agree where they meet.
  parts.push({ bone: "hips", mesh: bands[0]!, bend: ([, y]) => ({ bone: `${name}1`, share: share(1.29, 1.07, y) }) });
  parts.push({ bone: `${name}1`, mesh: bands[1]!, bend: ([, y]) => ({ bone: `${name}2`, share: share(1.05, 0.75, y) }) });
  parts.push({ bone: `${name}2`, mesh: whole(bands.slice(2)), bend: ([, y]) => ({ bone: `${name}3`, share: share(0.73, 0.42, y) }) });
}

export function pursuerParts(): Part[] {
  const both = leftParts().flatMap((part) => ["L", "R"].map((side): Part => {
    const { bend } = part;
    const flip = side === "R" ? -1 : 1;
    return {
      ...part, bone: named(part.bone, side), mesh: side === "R" ? mirrored(part.mesh) : part.mesh,
      ...(bend && { bend: ([x, y, z]: Vec3) => {
        const second = bend([x * flip, y, z]);
        return { bone: named(second.bone, side), share: second.share };
      } }),
    };
  }));
  return [torso(), flap(), ...hood(), ...crack(), ...both];
}
