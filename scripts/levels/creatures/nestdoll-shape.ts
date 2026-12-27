import { DOLL } from "../../../src/levels/foes/nestdoll-stance";
import { hex, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "../../arena/creatures/rig";
import { type Corner, lay, oval, type Patch, type Stencil, stencil, within } from "./nestdoll-paint";
import { paint, tube, TURN } from "./terror-kit";

/** The body of the Nesting Doll in the metres of the largest: `parts.json` beside its views has the numbers. */

const SIDES = 16;
const { seam: SEAM, hinge: HINGE, rows: ROWS, knob: KNOB } = DOLL;
/** What it breaks into: the front with the face, its left, its right; by side of the body, counted from the front to its left. */
const SHARDS = ["front", "left", "right"] as const;
const shardOf = (side: number): (typeof SHARDS)[number] => (side < 3 || side > 12 ? "front" : side < 8 ? "left" : "right");
/** Corners of its outer skin by which one can tell where a piece touches the floor. */
export const rimOf = (half: "low" | "head", shard: (typeof SHARDS)[number]): Vec3[] =>
  Array.from({ length: SIDES }, (_, side) => side).filter((side) => shardOf(side) === shard).flatMap((side) => [side, side + 1]).flatMap((side) => ROWS.filter(([h]) => (half === "low" ? h <= SEAM : h >= SEAM)).map(([h]) => corner(side, [h]).p));
export { SHARDS };
export const BONES: readonly Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "low", parent: "root", at: [0, 0.4, 0] },
  { name: "low-front", parent: "low", at: [0, 0.3, 0.45] },
  { name: "low-left", parent: "low", at: [0.42, 0.3, -0.2] },
  { name: "low-right", parent: "low", at: [-0.42, 0.3, -0.2] },
  { name: "throat", parent: "low", at: [0, 0.72, 0] },
  { name: "core", parent: "low", at: [0, 0.3, 0] },
  { name: "peeps", parent: "core", at: [0, 1.02, 0.3] },
  { name: "eyes", parent: "peeps", at: [0, 1.085, 0.37] },
  { name: "lid", parent: "root", at: [0, SEAM, HINGE] },
  { name: "head", parent: "lid", at: [0, 1.3, 0] },
  { name: "head-front", parent: "head", at: [0, 1.3, 0.4] },
  { name: "head-left", parent: "head", at: [0.42, 1.3, -0.2] },
  { name: "head-right", parent: "head", at: [-0.42, 1.3, -0.2] },
];

const C = {
  wood: hex("#94805f"), base: hex("#75654c"), rim: hex("#a08b69"), crack: hex("#241612"), inner: hex("#2b1a16"), pit: hex("#150c0d"),
  scarf: hex("#7c231e"), scarfDark: hex("#5c1819"), gold: hex("#9a7234"), violet: hex("#3a1d3f"), petal: hex("#432352"),
  face: hex("#cfc0a6"), shade: hex("#85766a"), rose: hex("#b98877"), chip: hex("#97866f"), hair: hex("#74301a"), hairLight: hex("#93502a"), black: hex("#050304"),
  tooth: hex("#a18c6d"), amber: hex("#ffb02e"), ember: hex("#ff4a22"),
} as const;

const luck = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Every facet is a little lighter or darker than the next. */
const tone = (colour: Rgb, side: number, row: number, much = 0.24): Rgb => scale(colour, 1 + much * (luck(side + 1, row + 3) - 0.5));
const mixed = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * k) as unknown as Rgb;
const angle = (side: number): number => (side / SIDES) * TURN;
const signed = (a: number): number => (a > Math.PI ? a - TURN : a);

export function wide(h: number): number {
  const i = Math.max(1, ROWS.findIndex(([up]) => up >= h));
  const [[h0, r0], [h1, r1]] = [ROWS[i - 1]!, ROWS[i]!];
  return r0 + (r1 - r0) * Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
}
type Row = readonly [h: number | ((a: number) => number), out?: number];
const corner = (side: number, [h, out = 0]: Row): Corner => {
  const a = angle(side);
  const up = typeof h === "number" ? h : h(signed(a % TURN));
  const r = Math.max(0.01, wide(up) + out);
  return { p: [Math.sin(a) * r, up, Math.cos(a) * r], a, h: up };
};
/** A skin over rows of heights, sixteen flat sides round. */
const skinOf = (rows: readonly Row[], colour: (side: number, row: number) => Rgb): Patch[] =>
  rows.slice(1).flatMap((row, r) => Array.from({ length: SIDES }, (_, side): Patch => {
    const own = colour(side, r);
    return { corners: [corner(side, rows[r]!), corner(side + 1, rows[r]!), corner(side + 1, row), corner(side, row)], colour: own, bare: own, side, facet: r * SIDES + side };
  }));

/** How a stencil is laid on: from in front, from behind, or rolled round the body about a place on it. */
const front: Stencil["on"] = ({ p }) => [p[0], p[1]];
const behind: Stencil["on"] = ({ p }) => [-p[0], p[1]];
const facesFront = (side: number): boolean => side < 4 || side > 11;
const facesBack = (side: number): boolean => side > 3 && side < 12;
const round = (a0: number, h0: number): Pick<Stencil, "on" | "sides"> => {
  const r = wide(h0);
  const off = (a: number): number => Math.atan2(Math.sin(a - a0), Math.cos(a - a0));
  return { on: ({ a, h }) => [off(a) * r, h - h0], sides: (side) => Math.abs(off(angle(side + 0.5))) < 0.85 };
};
const mirrored = (outline: Stencil["outline"]): Stencil["outline"] => outline.map(([x, y]) => [-x, y] as const).reverse();

/** Flowers and leaves, gold round violet on the scarf, gold alone on the band. */
function flower(patches: Patch[], a: number, h: number, size: number): Patch[] {
  const at = round(a, h);
  const petals = Array.from({ length: 5 }, (_, i) => Math.PI / 2 + (i / 5) * TURN);
  let out = patches;
  const put = (outline: Stencil["outline"], colour: Rgb): void => void (out = stencil(out, { ...at, outline, paint: colour }));
  for (const turn of petals) put(oval(Math.cos(turn) * size * 0.56, Math.sin(turn) * size * 0.56, size * 0.47, size * 0.33, turn, 8), C.gold);
  for (const turn of petals) put(oval(Math.cos(turn) * size * 0.57, Math.sin(turn) * size * 0.57, size * 0.39, size * 0.25, turn, 8), C.petal);
  put(oval(0, 0, size * 0.2, size * 0.2, 0, 7), C.gold);
  for (const s of [-1, 1]) put(oval(s * size * 0.62, -size * 0.92, size * 0.22, size * 0.055, s * 0.45, 5), C.gold);
  return out;
}
function blossom(patches: Patch[], a: number, h: number, size: number, turn0 = 0): Patch[] {
  const at = round(a, h);
  let out = patches;
  for (let i = 0; i < 5; i++) {
    const turn = turn0 + Math.PI / 2 + (i / 5) * TURN;
    out = stencil(out, { ...at, outline: oval(Math.cos(turn) * size * 0.58, Math.sin(turn) * size * 0.58, size * 0.42, size * 0.33, turn, 5), paint: C.gold });
  }
  return stencil(out, { ...at, outline: oval(0, 0, size * 0.24, size * 0.24, 0.4, 5), paint: C.rim });
}
const leaf = (patches: Patch[], a: number, h: number, long: number, turn: number): Patch[] => stencil(patches, { ...round(a, h), outline: oval(0, 0, long, long * 0.24, turn, 5), paint: C.gold });
/** A crack that runs down the grain, never straight: wedges that begin where the last one ends, the other way each time. */
function crack(patches: Patch[], a: number, h: number, long: number, wideAt: number, drift: number): Patch[] {
  const at = round(a, h);
  const line = [[0, 0, 0.5], [drift * 0.9 + 0.012, -long * 0.3, 0.42], [drift * 0.35 - 0.008, -long * 0.62, 0.26], [drift, -long, 0]].map(([x, y, w]) => [x!, y!, w! * wideAt] as const);
  return line.slice(1).reduce((out, [x1, y1, w1], i) => {
    const [x0, y0, w0] = line[i]!;
    const outline = w1 > 0 ? [[x0 - w0, y0], [x1 - w1, y1], [x1 + w1, y1], [x0 + w0, y0]] as const : [[x0 - w0, y0], [x1, y1], [x0 + w0, y0]] as const;
    return stencil(out, { ...at, outline, paint: C.crack });
  }, patches);
}
/** Where hands have worn it, or damp has got in: patches a little lighter or darker than the rest. */
function worn(patches: Patch[], count: number, from: number, to: number, seed: number): Patch[] {
  return Array.from({ length: count }, (_, i) => i).reduce((out, i) => {
    const [a, h] = [((i + luck(i, seed)) / count) * TURN, from + (to - from) * luck(i + 7, seed)];
    const size = 0.05 + 0.06 * luck(i, seed + 5);
    const outline = oval(0, 0, size * 1.5, size * 0.55, Math.PI / 2 + 0.5 * (luck(i, seed + 9) - 0.5), 5);
    return stencil(out, { ...round(a, h), outline, paint: luck(i, seed + 2) < 0.55 ? 0.74 : 1.2 });
  }, patches);
}

// ---------- The lower half ----------

/** Outlines of the band that hangs round the belly like a bib, as seen from in front: its outer and its inner edge. */
const BAND = {
  outer: [[-0.56, 0.9], [-0.55, 0.64], [-0.485, 0.45], [-0.37, 0.3], [-0.2, 0.19], [0, 0.155], [0.2, 0.19], [0.37, 0.3], [0.485, 0.45], [0.55, 0.64], [0.56, 0.9]],
  inner: [[-0.42, 0.9], [-0.405, 0.66], [-0.355, 0.51], [-0.265, 0.395], [-0.14, 0.315], [0, 0.292], [0.14, 0.315], [0.265, 0.395], [0.355, 0.51], [0.405, 0.66], [0.42, 0.9]],
} as const;
const grown = (outline: Stencil["outline"], by: number): Stencil["outline"] => outline.map(([x, y]) => {
  const [dx, dy] = [x, y - 0.75];
  const long = Math.hypot(dx, dy) || 1;
  return [x + (dx / long) * by, y + (dy / long) * by];
});
/** Where the band runs, for what is painted on it: how far aside, how high. */
const ALONG = [[0.478, 0.74], [0.4, 0.42], [0, 0.224]] as const;

function low(): Patch[] {
  let out = worn(skinOf([[0.143], [0.357], [0.568], [SEAM]], (side, row) => tone(C.wood, side, row)), 15, 0.25, 0.76, 1);
  for (const [on, sides, a0] of [[front, facesFront, 0], [behind, facesBack, Math.PI]] as const) {
    for (const [outline, colour] of [[BAND.outer, C.gold], [grown(BAND.outer, -0.014), C.violet], [grown(BAND.inner, 0.014), C.gold], [BAND.inner, "bare"]] as const) out = stencil(out, { outline, on, sides, paint: colour });
    ALONG.forEach(([x, h], i) => {
      const a = Math.asin(x / (wide(h) * 0.99));
      for (const s of x === 0 ? [1] : [1, -1]) {
        out = blossom(out, a0 + s * a, h, 0.058, i * 0.3);
        if (i === 0) for (const [da, dh, turn] of [[-0.03, -0.095, 1.9], [0.045, -0.13, 1.25], [-0.02, -0.17, 1.8]] as const) out = leaf(out, a0 + s * (a + da), h + dh, 0.036, s * turn + (s < 0 ? Math.PI : 0));
        if (i === 1) for (const [da, dh, turn] of [[-0.2, -0.075, -0.6], [-0.32, -0.12, -0.35], [-0.42, -0.165, -0.75], [0.06, 0.1, 1.1]] as const) out = leaf(out, a0 + s * (a + da), h + dh, 0.04, s > 0 ? Math.PI - turn : turn);
      }
    });
  }
  for (const [a, h, long, thick, drift] of [[-0.3, 0.83, 0.34, 0.026, 0.035], [0.42, 0.83, 0.42, 0.03, -0.03], [0.14, 0.5, 0.13, 0.014, -0.04], [-1.45, 0.83, 0.5, 0.022, -0.05], [1.3, 0.8, 0.36, 0.02, 0.05], [1.62, 0.55, 0.3, 0.02, -0.03], [2.7, 0.83, 0.36, 0.028, 0.04], [-2.75, 0.83, 0.4, 0.028, -0.05], [3.05, 0.55, 0.16, 0.014, 0.04], [-1.9, 0.6, 0.35, 0.02, 0.03]] as const) out = crack(out, a, h, long, thick, drift);
  // The socket of the knob.
  return stencil(out, { outline: oval(0, KNOB.up, 0.112, 0.112, 0.2, 9), on: front, sides: facesFront, paint: C.crack });
}

// ---------- The upper half ----------

/** Its lower edge: a mouth in front, a smaller gap behind, and hardly any at its sides. */
const edgeOf = (a: number): number => SEAM + 0.012 + (Math.cos(a) > 0 ? 0.098 : 0.05) * Math.cos(a) ** 4;
/** Where the scarf ends. */
const hem = (a: number): number => {
  const k = Math.abs(a) / Math.PI;
  const [from, to, x] = k < 0.35 ? [1.205, 1.1, k / 0.35] : [1.1, 1.035, (k - 0.35) / 0.65];
  return from + (to - from) * x;
};
const FACE = { up: 1.555, wide: 0.292, high: 0.285 } as const;
const faceOval = (more = 0): Stencil["outline"] => oval(0, FACE.up, FACE.wide + more, FACE.high + more, 0, 16);

function bodice(): Patch[] {
  let out = skinOf([[edgeOf], [0.995], [(a) => hem(a) + 0.02, -0.014]], (side, row) => tone(C.wood, side, row + 5));
  out = worn(out, 7, 1, 1.1, 3);
  for (const [on, sides, a0] of [[front, facesFront, 0], [behind, facesBack, Math.PI]] as const) {
    for (const s of [1, -1]) {
      const strip = (inner: number, outer: number): Stencil["outline"] => {
        const right = [[inner, 0.8], [outer, 0.8], [outer - 0.075, 1.24], [inner - 0.065, 1.24]] as const;
        return s > 0 ? right : mirrored(right);
      };
      out = stencil(out, { outline: strip(0.408, 0.556), on, sides, paint: C.gold });
      out = stencil(out, { outline: strip(0.422, 0.542), on, sides, paint: C.violet });
      const a = Math.asin(0.455 / wide(1.02));
      out = blossom(out, a0 + s * a, 1.025, 0.052, 0.4);
      for (const [da, dh, turn] of [[-0.05, -0.085, 1.9], [0.04, -0.1, 1.3]] as const) out = leaf(out, a0 + s * (a + da), 1.02 + dh, 0.034, s * turn + (s < 0 ? Math.PI : 0));
    }
  }
  for (const [a, h, long, thick, drift] of [[-0.33, 1.13, 0.17, 0.018, -0.02], [0.36, 1.12, 0.17, 0.02, 0.02], [0.08, 1.06, 0.07, 0.012, 0.01], [1.5, 1.05, 0.15, 0.016, 0.03], [-1.6, 1.05, 0.14, 0.016, -0.02], [2.6, 1.04, 0.12, 0.016, 0.02], [-2.75, 1.04, 0.13, 0.02, 0.02]] as const) out = crack(out, a, h, long, thick, drift);
  return out;
}
function scarf(): Patch[] {
  const rows: Row[] = [[hem], [(a) => hem(a) + 0.022], [1.273], [1.56], [1.744], [1.883], [1.97], [2], [2, -1]];
  let out = skinOf(rows, (side, row) => (row === 0 ? C.gold : tone(row === 1 ? C.scarfDark : C.scarf, side, row + 9, 0.34)));
  out = worn(out, 10, 1.35, 1.85, 4);
  for (const s of [1, -1]) out = flower(out, s * 1.33, 1.42, 0.185);
  out = flower(out, Math.PI, 1.32, 0.17);
  // On top of the head, seen from in front and from behind.
  for (const [on, sides] of [[front, facesFront], [behind, facesBack]] as const) for (const x of [-0.105, 0, 0.105]) {
    const lift = 1.945 - Math.abs(x) * 0.12;
    out = stencil(out, { outline: oval(x, lift, 0.062, 0.03, x * 3, 7), on, sides, paint: C.gold });
    out = stencil(out, { outline: oval(x, lift, 0.05, 0.02, x * 3, 7), on, sides, paint: C.petal });
  }
  for (const s of [1, -1]) for (const [a, h, turn, long] of [[0.62, 1.22, -0.3, 0.06], [0.82, 1.25, 0.5, 0.045], [2.45, 1.2, -0.4, 0.06], [2.2, 1.17, 0.3, 0.05]] as const) out = leaf(out, s * a, h, long, s * turn);
  for (const [a, h, long, thick, drift] of [[-0.85, 1.83, 0.24, 0.014, -0.05], [0.95, 1.8, 0.26, 0.016, 0.03], [2.2, 1.82, 0.32, 0.018, -0.03], [-2.55, 1.75, 0.4, 0.018, -0.05], [2.75, 1.9, 0.2, 0.014, 0.05], [1.9, 1.28, 0.15, 0.02, 0.03], [-2.1, 1.24, 0.12, 0.018, -0.02]] as const) out = crack(out, a, h, long, thick, drift);
  out = stencil(out, { outline: faceOval(0.034), on: front, sides: facesFront, paint: C.scarfDark });
  out = stencil(out, { outline: faceOval(0.022), on: front, sides: facesFront, paint: C.gold });
  return stencil(out, { outline: faceOval(), on: front, sides: facesFront, paint: null });
}

/** How far out the face lies: nearly flat, and drawn back a little towards its edge. */
const faceAt = (x: number, h: number): number => 0.424 - 0.07 * (x / FACE.wide) ** 2 - 0.072 * Math.max(0, (h - 1.58) / 0.26) ** 2 - 0.012 * Math.max(0, (1.5 - h) / 0.23) ** 2;
const EYES = [-0.15, 0.15] as const;
const EYE = { up: 1.572, r: 0.062 } as const;
function face(): Patch[] {
  const [xs, hs] = [[-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3], [1.26, 1.36, 1.46, 1.56, 1.66, 1.76, 1.85]];
  const at = (x: number, h: number): Corner => ({ p: [x, h, faceAt(x, h)], a: 0, h });
  let out: Patch[] = hs.slice(1).flatMap((h, r) => xs.slice(1).map((x, c): Patch => {
    const colour = tone(C.face, c, r + 20, 0.14);
    return { corners: [at(xs[c]!, hs[r]!), at(x, hs[r]!), at(x, h), at(xs[c]!, h)], colour, bare: colour, side: 0, facet: r * 8 + c };
  }));
  out = within(out, faceOval(0.004), front);
  const put = (outline: Stencil["outline"], colour: Rgb | null): void => void (out = stencil(out, { outline, on: front, paint: colour }));
  // Where the paint has come off, and what is left of its cheeks.
  put([[-0.255, 1.47], [-0.19, 1.39], [-0.13, 1.42], [-0.15, 1.485], [-0.2, 1.5]], C.rose);
  put([[0.15, 1.38], [0.2, 1.37], [0.24, 1.43], [0.27, 1.5], [0.2, 1.475]], C.rose);
  put([[0.175, 1.43], [0.19, 1.4], [0.225, 1.44], [0.262, 1.52], [0.21, 1.49]], C.chip);
  put([[0.075, 1.665], [0.14, 1.665], [0.17, 1.71], [0.1, 1.705]], C.chip);
  for (const x of EYES) {
    const s = Math.sign(x);
    put(oval(x + s * 0.004, EYE.up + 0.016, 0.106, 0.09, s * 0.25, 9), mixed(C.face, C.shade, 0.45));
    put(oval(x, EYE.up + 0.01, 0.084, 0.08, s * 0.4, 8), C.shade);
    put(oval(x, EYE.up, EYE.r, EYE.r * 1.02, 0.2, 9), null);
  }
  for (const [x, h, x1, h1] of [[-0.14, 1.72, -0.152, 1.64], [0.045, 1.76, 0.075, 1.67], [-0.2, 1.51, -0.215, 1.43], [0.2, 1.5, 0.165, 1.39]] as const) put([[x - 0.006, h], [x1, h1], [x + 0.006, h]], C.crack);
  // Its hair, parted in the middle.
  for (const s of [1, -1]) {
    const half = (outline: Stencil["outline"]): Stencil["outline"] => (s < 0 ? outline : mirrored(outline));
    put(half([[-0.32, 1.9], [-0.32, 1.6], [-0.276, 1.605], [-0.17, 1.665], [-0.085, 1.735], [0, 1.835], [0, 1.9]]), C.hair);
    put(half([[-0.24, 1.665], [-0.13, 1.725], [-0.045, 1.81], [-0.13, 1.76]]), C.hairLight);
  }
  return out;
}

// ---------- All of it ----------

const dark = (colour: Rgb) => ({ ...paint("#000000"), color: colour });

export function parts(): Part[] {
  const meshes = new Map<string, PaintMesh>();
  const on = (bone: string): PaintMesh => {
    const known = meshes.get(bone) ?? new PaintMesh();
    meshes.set(bone, known);
    return known;
  };
  const shards = (half: "low" | "head", patches: readonly Patch[]): void => {
    for (const shard of SHARDS) lay(on(`${half}-${shard}`), patches.filter(({ side }) => shardOf(side) === shard));
  };
  /** The other way round, for what is seen from within and from below. */
  const inside = (patches: readonly Patch[]): Patch[] => patches.map((patch) => ({ ...patch, corners: [...patch.corners].reverse() }));

  shards("low", low());
  // The round foot, its floor, and the hollow with a rim as thick as the wood.
  shards("low", skinOf([[0], [0.03], [0.075], [0.143]], (side, row) => tone(row === 2 ? scale(C.base, 1.18) : C.base, side, row + 14)));
  shards("low", skinOf([[0, -0.417], [0, 0]], () => C.crack));
  shards("low", skinOf([[SEAM], [SEAM, -0.05]], (side) => tone(C.rim, side, 30)));
  shards("low", inside(skinOf([[0.22, -0.06], [0.5, -0.05], [SEAM, -0.05]], (side, row) => tone(row === 0 ? C.pit : C.inner, side, row))));
  shards("low", skinOf([[0.22, -0.06], [0.22, -0.44]], () => C.pit));

  shards("head", bodice());
  shards("head", scarf());
  shards("head", skinOf([[hem, -0.02], [hem]], () => C.scarfDark));
  shards("head", skinOf([[edgeOf, -0.05], [edgeOf]], (side) => tone(C.rim, side, 31)));
  shards("head", inside(skinOf([[edgeOf, -0.05], [1.15, -0.07], [1.27, -0.17], [1.6, -0.19], [1.8, -0.3]], (side, row) => tone(row === 0 ? C.inner : C.pit, side, row))));

  const front_ = on("head-front");
  lay(front_, face());
  // From the edge of the scarf down to the face.
  const ovalAt = (r: number, i: number): readonly [number, number] => faceOval(r)[i % 16]!;
  const skinAt = (x: number, h: number): number => {
    const r = wide(h);
    const side = Math.floor((Math.atan2(Math.abs(x), Math.sqrt(Math.max(0, r * r - x * x))) / TURN) * SIDES);
    const [a, b] = [angle(side), angle(side + 1)];
    const k = (Math.abs(x) - Math.sin(a) * r) / ((Math.sin(b) - Math.sin(a)) * r);
    return (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * k) * r;
  };
  for (let i = 0; i < 16; i++) {
    const [[x0, h0], [x1, h1]] = [ovalAt(0, i), ovalAt(0, i + 1)];
    const [a, b]: [Vec3, Vec3] = [[x0, h0, skinAt(x0, h0) + 0.004], [x1, h1, skinAt(x1, h1) + 0.004]];
    const [c, d]: [Vec3, Vec3] = [[x0, h0, Math.min(faceAt(x0, h0), a[2]) - 0.004], [x1, h1, Math.min(faceAt(x1, h1), b[2]) - 0.004]];
    facet(front_, a, b, d, dark(C.scarfDark));
    facet(front_, a, d, c, dark(C.scarfDark));
  }
  tube(front_, Array.from({ length: 17 }, (_, i): Vec3 => {
    const [x, h] = ovalAt(0.012, i);
    return [x, h, skinAt(x, h) + 0.004];
  }), Array.from({ length: 17 }, () => 0.015), dark(C.gold), 4);
  // Eyes: holes as deep as the head.
  for (const x of EYES) {
    const ring = oval(x, EYE.up, EYE.r, EYE.r * 1.02, 0.2, 9);
    ring.forEach(([x0, h0], i) => {
      const [x1, h1] = ring[(i + 1) % ring.length]!;
      const [a, b]: [Vec3, Vec3] = [[x0, h0, faceAt(x0, h0)], [x1, h1, faceAt(x1, h1)]];
      const [c, d] = [a, b].map((p): Vec3 => [x + (p[0] - x) * 0.8, EYE.up + (p[1] - EYE.up) * 0.8, p[2] - 0.06]) as [Vec3, Vec3];
      facet(front_, a, b, d, dark(C.pit));
      facet(front_, a, d, c, dark(C.pit));
      facet(front_, c, d, [x, EYE.up, faceAt(x, EYE.up) - 0.07], dark(C.black));
    });
  }
  // A nose like a wedge.
  const [bridge, tip, foot] = [[0, 1.6, faceAt(0, 1.6) - 0.003], [0, 1.482, 0.46], [0, 1.462, faceAt(0, 1.462) - 0.003]] as const satisfies readonly Vec3[];
  for (const s of [-1, 1]) {
    const wing: Vec3 = [s * 0.034, 1.474, faceAt(0.034, 1.474) - 0.003];
    const [a, b] = s > 0 ? [tip, wing] : [wing, tip];
    facet(front_, bridge, a, b, dark(tone(C.face, s, 3, 0.1)));
    facet(front_, foot, b, a, dark(C.shade));
  }
  knot(front_);
  for (const [bone, list] of [["low-front", [-0.86, -0.6, -0.33, -0.1, 0.12, 0.36, 0.62, 0.88]], ["head-front", [-0.94, -0.72, -0.48, -0.24, 0.02, 0.26, 0.5, 0.74, 0.96]]] as const) {
    list.forEach((a, i) => tooth(on(bone), a, bone === "low-front" ? SEAM - 0.012 : edgeOf(a) + 0.012, bone === "low-front" ? 1 : -1, luck(i, bone === "low-front" ? 4 : 7)));
  }

  // The socket's rim, and the knob in it.
  const socket = (z: number, r: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => [Math.sin((i / 10) * TURN) * r, KNOB.up - Math.cos((i / 10) * TURN) * r, z]);
  loft(on("low-front"), [socket(0.565, 0.116), socket(0.607, 0.11), socket(0.607, 0.088), socket(0.575, 0.084)], (row) => dark(row === 1 ? C.base : C.crack), "none");
  const amber = new PaintMesh();
  loft(amber, [socket(0.58, 0.086), socket(0.612, 0.085), socket(0.64, 0.066), socket(0.655, 0.034)], (row, side) => paint(row === 0 ? "#c4640f" : row === 1 ? (side > 3 && side < 7 ? "#ffd27a" : "#ee8f1c") : "#ffb02e"), "last");

  // The next one, waiting in the dark; the smallest has nobody, and no face in there.
  const waiting = [[0.3, 0.3], [0.6, 0.4], [0.86, 0.41], [1.02, 0.35], [1.2, 0.31], [1.33, 0.2], [1.38, 0.05]] as const;
  loft(on("core"), waiting.map(([h, r]) => Array.from({ length: 10 }, (_, i): Vec3 => [Math.sin((i / 10) * TURN) * r, h, Math.cos((i / 10) * TURN) * r])), (row) => dark(row < 2 ? C.inner : scale(C.scarfDark, 0.42)), "last");
  const peeps = on("peeps");
  const small = (x: number, y: number, w: number, h: number, z: number, colour: Rgb): void => {
    const edge = oval(x, y, w, h, 0, 9).map(([u, v]): Vec3 => [u, v, z - (u * u) * 1.2]);
    edge.forEach((p, i) => facet(peeps, [x, y, z - x * x * 1.2], p, edge[(i + 1) % 9]!, dark(colour)));
  };
  small(0, 1.075, 0.165, 0.15, 0.365, scale(C.face, 0.5));
  for (const s of [-1, 1]) small(s * 0.07, 1.085, 0.036, 0.038, 0.372, C.black);

  const eyes = new PaintMesh();
  for (const s of [-1, 1]) {
    const edge = oval(s * 0.07, 1.085, 0.026, 0.028, 0, 7).map(([u, v]): Vec3 => [u, v, 0.374]);
    edge.forEach((p, i) => facet(eyes, [s * 0.07, 1.085, 0.38], p, edge[(i + 1) % 7]!, paint("#ff4a22")));
  }
  const throat = new PaintMesh();
  const glow = (row: Row): Vec3[] => Array.from({ length: SIDES }, (_, side) => corner(side, row).p);
  loft(throat, [glow([0.79, -0.062]), glow([0.775, -0.2])], paint("#ff4a22"), "none");
  return [
    ...[...meshes].map(([bone, mesh]): Part => ({ bone, mesh })),
    { bone: "low-front", lit: "weak", mesh: amber },
    { bone: "throat", lit: "threat", mesh: throat },
    { bone: "eyes", lit: "threat", mesh: eyes },
  ];
}

/** A peg of wood, broader at its root, that stands on a rim: `up` 1, or hangs from one, -1. */
function tooth(mesh: PaintMesh, a: number, h: number, up: 1 | -1, own: number): void {
  const r = wide(SEAM) * 0.985 - 0.036 - (up < 0 ? 0.004 : 0);
  const long = (0.05 + 0.024 * own) * up;
  const ring = (y: number, w: number, d: number): Vec3[] => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]): Vec3 => {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    return [s * (r + z!) + c * x!, y, c * (r + z!) - s * x!];
  });
  const rings = [ring(h, 0.037, 0.019), ring(h + long, 0.022 + 0.008 * own, 0.011)];
  // Rings run counter-clockwise as seen from the last one.
  loft(mesh, up > 0 ? rings.map((one) => [...one].reverse()) : rings, dark(scale(C.tooth, 0.8 + 0.4 * own)), "last");
}

/** The scarf is tied under its chin: a knot and two ends, carved in one with the rest. */
function knot(mesh: PaintMesh): void {
  const knob = (r: number, y: number): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => [Math.sin((i / 8) * TURN) * r * 1.2, 1.222 + y, 0.475 + Math.cos((i / 8) * TURN) * r]);
  loft(mesh, [knob(0.024, -0.052), knob(0.058, -0.026), knob(0.062, 0.018), knob(0.028, 0.048)], (row, side) => dark(tone(C.scarf, side, row + 40)));
  for (const s of [-1, 1]) {
    const line: Vec3[] = [[s * 0.03, 1.215, 0.5], [s * 0.095, 1.17, 0.525], [s * 0.165, 1.095, 0.543], [s * 0.232, 1.04, 0.538]];
    const breadth = [0.028, 0.062, 0.066, 0.004];
    const outer = line.map((p, i): Vec3 => [p[0] + s * breadth[i]! * 0.75, p[1] + breadth[i]! * 0.62, p[2] - 0.012 - Math.abs(p[0]) * 0.12]);
    const inner = line.map((p, i): Vec3 => [p[0] - s * breadth[i]! * 0.72, p[1] - breadth[i]! * 0.55, p[2] - 0.004]);
    const back = (p: Vec3): Vec3 => [p[0], p[1], p[2] - 0.045];
    for (let i = 0; i < 3; i++) {
      const strip = (a: readonly Vec3[], b: readonly Vec3[], colour: Rgb): void => {
        const [p, q, r, t] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
        if (s > 0) for (const [u, v, x] of [[p, r, q], [p, t, r]] as const) facet(mesh, u, x, v, dark(colour));
        else for (const [u, v, x] of [[p, r, q], [p, t, r]] as const) facet(mesh, u, v, x, dark(colour));
      };
      strip(line, outer, tone(C.scarf, i, 50 + s, 0.3));
      strip(inner, line, tone(C.scarfDark, i, 53 + s, 0.3));
      strip(outer, outer.map(back), C.gold);
      strip(inner.map(back), inner, C.scarfDark);
    }
  }
}
