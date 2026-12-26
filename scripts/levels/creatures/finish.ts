import { cross, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Creature, Part } from "../../arena/creatures/rig";

/**
 * The last coat for a Night Terror. Its body is built of plain facets; here round forms get soft normals while hard edges stay hard,
 * hollows and places where parts meet grow dark and cool, and edges that stand out are worn light. The shape and the number of
 * triangles stay as they are. It is worked out once, on the creature as it is modelled.
 */
export interface Finish {
  /** Facets that meet at less than this many degrees flow into one another. A tube of six sides needs 62, a box keeps its edges below 88. By bone, where one number is not enough. */
  crease?: number | ((bone: string) => number);
  /** How different two shades of one colour may be, 0 to 1, that still run into one another where their facets do. 0 keeps every facet its own shade. */
  melt?: number;
  /** How dark hollows get, 0 to 1, and how far around itself a point looks for what shades it, in metres. */
  hollow?: number;
  around?: number;
  /** How much lighter edges are that stand out, and how uneven its colours are, both 0 to 1. */
  wear?: number;
  grain?: number;
  /** How much darker its lowest point is than its highest, 0 to 1. */
  ground?: number;
  /** How bright the moon draws its edge against the night. */
  rim?: number;
  /** Bones whose parts keep the flat facets and coarse strokes they were built with. */
  flat?: RegExp;
}
const USUAL = { crease: 66, melt: 0.55, hollow: 0.62, around: 0.34, wear: 0.3, grain: 0.09, ground: 0.16, rim: 0.42 } as const;
const STEP = 14;
const CELL = 0.022;

const DIRECTIONS: readonly Vec3[] = Array.from({ length: 26 }, (_, i): Vec3 => {
  const y = 1 - (2 * (i + 0.5)) / 26;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r];
});
const noise = (x: number, y: number, z: number): number => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
/** Smooth patches a hand wide, -1 to 1. */
const patches = ([x, y, z]: Vec3): number => (Math.sin(x * 17 + y * 9.3 + 1.7) + Math.sin(y * 21 - z * 14.1) + Math.sin(z * 19 + x * 11.7 + 4.1)) / 3;

/** Two shades of one colour, not two things. */
const akin = (a: Rgb, b: Rgb, most: number): boolean => {
  const [p, q] = [Math.hypot(...a) || 1e-6, Math.hypot(...b) || 1e-6];
  return Math.abs(p - q) <= most * Math.max(p, q) && (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (p * q) > 0.988;
};

/** Which small cubes of space its skin passes through. */
function filled(parts: readonly Part[]): Set<number> {
  const cubes = new Set<number>();
  for (const { mesh: { data } } of parts) for (let i = 0; i < data.length; i += STEP * 3) {
    const [a, b, c] = [0, 1, 2].map((n) => [data[i + n * STEP]!, data[i + n * STEP + 1]!, data[i + n * STEP + 2]!] as Vec3) as [Vec3, Vec3, Vec3];
    const long = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
    const n = Math.min(60, Math.ceil(long / CELL));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
      const [p, q] = [u / n, v / n];
      cubes.add(cube(a[0] + (b[0] - a[0]) * p + (c[0] - a[0]) * q, a[1] + (b[1] - a[1]) * p + (c[1] - a[1]) * q, a[2] + (b[2] - a[2]) * p + (c[2] - a[2]) * q));
    }
  }
  return cubes;
}
const cube = (x: number, y: number, z: number): number => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;

export function finish(parts: readonly Part[], options: Finish = {}): Part[] {
  const { crease, melt, hollow, around, wear, grain, ground } = { ...USUAL, ...options };
  const cubes = hollow > 0 ? filled(parts) : new Set<number>();
  const heights = parts.flatMap(({ mesh: { data } }) => data.filter((_, i) => i % STEP === 1));
  const [low, high] = heights.reduce(([from, to], y) => [Math.min(from, y), Math.max(to, y)], [Infinity, -Infinity]);
  const open = (p: Vec3, n: Vec3): number => {
    let [free, all] = [0, 0];
    for (const d of DIRECTIONS) {
      const up = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
      if (up < 0.18) continue;
      all += up;
      let clear = 1;
      for (let far = CELL * 1.7; far < around; far += CELL * 1.25) {
        const lift = CELL * 1.3;
        if (!cubes.has(cube(p[0] + n[0] * lift + d[0] * far, p[1] + n[1] * lift + d[1] * far, p[2] + n[2] * lift + d[2] * far))) continue;
        clear = far / around;
        break;
      }
      free += up * clear;
    }
    return all ? free / all : 1;
  };

  return parts.map((part) => {
    const { bone, lit = "plain", mesh } = part;
    if ((lit !== "plain" && lit !== "weak" && lit !== "threat") || options.flat?.test(bone) || mesh.data.length === 0) return part;
    const { data } = mesh;
    const limit = Math.cos(((typeof crease === "function" ? crease(bone) : crease) * Math.PI) / 180);
    const corners = data.length / STEP;
    const key = (i: number): string => `${Math.round(data[i]! * 2500)},${Math.round(data[i + 1]! * 2500)},${Math.round(data[i + 2]! * 2500)}`;
    // Every facet's own way and size, and which facets meet at a point.
    const faces: { n: Vec3; area: number; middle: Vec3; color: Rgb }[] = [];
    const meet = new Map<string, number[]>();
    for (let f = 0; f < corners / 3; f++) {
      const [a, b, c] = [0, 1, 2].map((n) => [0, 1, 2].map((k) => data[(f * 3 + n) * STEP + k]!) as unknown as Vec3) as [Vec3, Vec3, Vec3];
      const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      const area = Math.hypot(...n);
      faces.push({ n: area > 1e-12 ? [n[0] / area, n[1] / area, n[2] / area] : [0, 1, 0], area, middle: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], color: [data[f * 3 * STEP + 6]!, data[f * 3 * STEP + 7]!, data[f * 3 * STEP + 8]!] });
      for (let k = 0; k < 3; k++) {
        const at = key((f * 3 + k) * STEP);
        const list = meet.get(at);
        if (list) list.push(f);
        else meet.set(at, [f]);
      }
    }
    const made = new PaintMesh();
    const known = new Map<string, number>();
    for (let v = 0; v < corners; v++) {
      const i = v * STEP;
      const own = faces[Math.floor(v / 3)]!;
      const p: Vec3 = [data[i]!, data[i + 1]!, data[i + 2]!];
      const at = key(i);
      const sum = [0, 0, 0];
      const mixed = [0, 0, 0];
      let shared = 0;
      let [stands, weight] = [0, 0];
      for (const f of meet.get(at)!) {
        const { n, area, middle, color } = faces[f]!;
        const same = n[0] * own.n[0] + n[1] * own.n[1] + n[2] * own.n[2];
        if (same > limit) {
          for (let k = 0; k < 3; k++) sum[k]! += n[k]! * area;
          if (akin(own.color, color, melt)) {
            for (let k = 0; k < 3; k++) mixed[k]! += color[k]! * area;
            shared += area;
          }
        }
        // The back of a cloth is not an edge of it.
        if (same < -0.95) continue;
        const to = [middle[0] - p[0], middle[1] - p[1], middle[2] - p[2]];
        stands -= (to[0]! * own.n[0] + to[1]! * own.n[1] + to[2]! * own.n[2]) / (Math.hypot(...to) || 1);
        weight++;
      }
      const long = Math.hypot(...sum);
      const n: Vec3 = long > 1e-12 ? [sum[0]! / long, sum[1]! / long, sum[2]! / long] : own.n;
      const [red, green, blue] = [data[i + 6]!, data[i + 7]!, data[i + 8]!];
      // Whoever gave every corner a colour of its own meant it so.
      const even = red === own.color[0] && green === own.color[1] && blue === own.color[2] && shared > 0;
      let color: Rgb = even ? [mixed[0]! / shared, mixed[1]! / shared, mixed[2]! / shared] : [red, green, blue];
      if (lit === "plain" && !data[i + 11]) {
        const place = `${at}|${n.map((x) => Math.round(x * 5)).join()}`;
        const free = known.get(place) ?? open(p, n);
        known.set(place, free);
        const shade = 1 - hollow * (1 - free) ** 1.1;
        const edge = 1 + wear * Math.max(-0.35, Math.min(1, (stands / Math.max(1, weight)) * 2.2)) * (0.6 + 0.4 * free);
        const uneven = 1 + grain * (patches(p) + (noise(Math.round(p[0] * 90), Math.round(p[1] * 90), Math.round(p[2] * 90)) - 0.5) * 0.8);
        const foot = 1 - ground * (1 - (p[1] - low) / Math.max(0.01, high - low));
        const k = edge * uneven * foot;
        // Shade is not black: it keeps some of the blue of the night.
        color = [color[0] * k * shade, color[1] * k * (shade * 0.94 + 0.06 * shade ** 0.5), color[2] * k * (shade * 0.8 + 0.2 * shade ** 0.5)];
      }
      made.data.push(p[0], p[1], p[2], n[0], n[1], n[2], color[0], color[1], color[2], data[i + 9]!, data[i + 10]!, data[i + 11]!, data[i + 12]!, data[i + 13]!);
    }
    return { ...part, lit: lit === "plain" ? "sculpt" : lit, mesh: made };
  });
}

/** Long where it calms down, short where he must see an answer or a blow at once. */
const blendOf = (act: string): number => (act === "rest" ? 0.2 : act === "windup" ? 0.18 : /^(flinch|stagger|broken|death)$/.test(act) ? 0.1 : /^(idle|walk|crawl|scuttle|skitter|slide|drift|stalk|rock)$/.test(act) ? 0.3 : 0.08);

/** The same creature with its last coat, and led softly from act to act. */
export const finished = (creature: Creature, options: Finish = {}): Creature => {
  let made: Part[] | undefined;
  return { ...creature, blend: creature.blend ?? blendOf, rim: options.rim ?? creature.rim ?? USUAL.rim, parts: () => (made ??= finish(creature.parts(), options)) };
};
