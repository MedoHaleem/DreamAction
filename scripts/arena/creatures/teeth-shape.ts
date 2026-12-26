import { blend, cross, hex, norm, PaintMesh, random, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, loft, type Part } from "./rig";

/**
 * The Teeth as they are modelled: jaws nearly shut, six legs straight below. The numbers are centimetres off the model
 * sheet, kept in docs/arena/reference/views/teeth/parts.json: across, up from the ground, and ahead of the hinge.
 */

/** The sheet's jaws are 41 cm wide where the game wants 61: everything is spread across by this much. */
const WIDE = 1.5;
const HINGE = { up: 56.6, back: 21 };
const at = (x: number, up: number, ahead: number): Vec3 => [x / 100, up / 100, (ahead - HINGE.back) / 100];

const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------- Colours ----------

const IVORY = hex("#d3c294");
const IVORY_LIGHT = hex("#e6d8ae");
const IVORY_DARK = hex("#ac986c");
const TOOTH = hex("#e2d5ac");
const TOOTH_DARK = hex("#bda97a");
const GUM = hex("#98223a");
const GUM_DARK = hex("#68182c");
const MOUTH = hex("#8c1420");
const MOUTH_DARK = hex("#3f0e1d");
const THROAT = [hex("#ff5a2a"), hex("#ac1519")] as const;
const CORE = [hex("#ffc04a"), hex("#ff9c26")] as const;
const SHELL = [hex("#5d5fa6"), hex("#6c4f93"), hex("#4b6a9e"), hex("#77588f"), hex("#4d4684")] as const;
const BELLY = [hex("#453f7c"), hex("#5b3f78"), hex("#3c5184"), hex("#4c3768")] as const;
/** Old gilding gone brown: bright gold is the player's own. */
const WOOD = { light: hex("#a0712f"), plain: hex("#7d5527"), dark: hex("#553621") } as const;
const CRACK = hex("#33242e");

/** The same facet has the same shade in every run. */
const shades = random(7);
const near = (colour: Rgb, by = 0.12): Look => {
  const k = 1 + (shades() - 0.5) * 2 * by;
  return { color: [colour[0] * k, colour[1] * k, colour[2] * k] };
};
const oneOf = (list: readonly Rgb[]): Look => near(list[Math.floor(shades() * list.length)]!, 0.1);

// ---------- Jaws ----------

/** Half the outline from the middle of the front round its left side to the middle of the back: across, ahead. */
const HALF = [[0, 50.5], [7.5, 49], [14.5, 42], [19.8, 28], [18.6, 13], [14.8, 3], [8, -1.5], [0, -2.5]] as const;
const SIDES = 14;
/** The rings shrink towards here. */
const HEART = 22;

interface Jaw {
  long: number;
  /** Shares of `HALF`, across like ahead: the lower jaw is the smaller one. */
  wide: number;
  /** Rings as [size, height at each point of `HALF`], heights from the ground. */
  rim: readonly number[];
}
const UPPER: Jaw = { long: 1, wide: 1, rim: [65.6, 65.2, 63.4, 59.9, 56.3, 55.8, 56.2, 56.2] };
const LOWER: Jaw = { long: 0.9, wide: 0.93, rim: [37.6, 38.2, 40, 43.8, 49.5, 54, 56, 56] };

const corner = (jaw: Jaw, i: number, size: number, up: number): Vec3 => {
  const n = ((i % SIDES) + SIDES) % SIDES;
  const [x, ahead] = HALF[Math.min(n, SIDES - n)]!;
  const f = ahead > 0 ? ahead * jaw.long : ahead;
  return at((n > SIDES / 2 ? -x : x) * size * jaw.wide * WIDE, up, HEART + (f - HEART) * size);
};
const ringOf = (jaw: Jaw, size: number, ups: readonly number[]): Vec3[] =>
  Array.from({ length: SIDES }, (_, i) => corner(jaw, i, size, ups[Math.min(i, SIDES - i)]!));

const UPPER_OUTSIDE = [
  ringOf(UPPER, 0.92, UPPER.rim), ringOf(UPPER, 1, UPPER.rim),
  ringOf(UPPER, 0.97, [73.4, 73.2, 71.8, 70.4, 66.8, 64.4, 63.6, 63.6]),
  ringOf(UPPER, 0.8, [74.8, 74.6, 73.8, 72.6, 69.4, 66.8, 66, 66]),
  ringOf(UPPER, 0.42, [75, 75, 75, 74.4, 72.6, 70.6, 70, 70]),
];
const UPPER_LINING = [
  ringOf(UPPER, 0.45, [68.5, 68.5, 68.5, 67.6, 64.2, 61.5, 60.8, 60.8]),
  ringOf(UPPER, 0.76, [66, 66, 65, 62.5, 59.5, 58, 57.6, 57.6]), UPPER_OUTSIDE[0]!,
];
const LOWER_OUTSIDE = [
  ringOf(LOWER, 0.54, [28.2, 28.2, 28.2, 28.4, 29.4, 31, 31.8, 31.8]),
  ringOf(LOWER, 0.95, [30.2, 30.8, 32.2, 35.4, 39.2, 41.4, 41, 41]),
  ringOf(LOWER, 1, LOWER.rim), ringOf(LOWER, 0.92, LOWER.rim),
];
const LOWER_LINING = [
  LOWER_OUTSIDE[3]!, ringOf(LOWER, 0.76, [38, 38.4, 39.5, 42, 46.5, 50, 51.5, 51.5]), ringOf(LOWER, 0.42, [37, 37, 37.5, 39, 42, 45, 46, 46]),
];

/** Ivory goes round the front and the sides, and gives way to the painted shell towards the hinge. */
const banded = (side: number, painted: readonly Rgb[], bright: Rgb): Look => {
  const from = Math.min(side, SIDES - 1 - side);
  if (from < 3) return near(from === 1 ? IVORY_LIGHT : bright, 0.09);
  const paint = oneOf(painted).color;
  return { color: from === 3 ? blend(paint, IVORY_DARK, 0.6) : paint };
};

/** The mouth is dark behind the front teeth and glows towards the throat, so that its facets stay apart when it is lit. */
const flesh = (side: number): Look => near(blend(MOUTH_DARK, MOUTH, Math.min(side, SIDES - 1 - side) / 6), 0.24);
/** One shade for both halves of a plane: whole planes catch the light, single triangles look like patchwork. */
const planes = (look: (ring: number, side: number) => Look): ((ring: number, side: number) => Look) => {
  const known = new Map<number, Look>();
  return (ring, side) => {
    const key = ring * SIDES + side;
    if (!known.has(key)) known.set(key, look(ring, side));
    return known.get(key)!;
  };
};

/** The upper jaw comes apart in three: its left, its right and its back. Together they look like one. */
export const PIECES = [["capL", 0, 5], ["capB", 5, 9], ["capR", 9, 14]] as const;

function skin(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], from: number, to: number, look: (ring: number, side: number) => Look): void {
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = from; i < to; i++) {
      const [a, b, j] = [rings[r]!, rings[r + 1]!, (i + 1) % SIDES];
      facet(mesh, a[i]!, a[j]!, b[j]!, look(r, i));
      facet(mesh, a[i]!, b[j]!, b[i]!, look(r, i));
    }
  }
}

function upperPiece(bone: string, from: number, to: number): Part[] {
  const [shell, lining, broken] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const [top, roof] = [at(0, 75, HEART), at(0, 69.5, HEART)];
  skin(shell, UPPER_OUTSIDE, from, to, planes((r, i) => (r < 2 ? banded(i, SHELL, IVORY) : r === 2 ? banded(i, SHELL, IVORY_LIGHT) : oneOf(SHELL))));
  skin(lining, UPPER_LINING, from, to, (_r, i) => flesh(i));
  const crown = planes(() => oneOf(SHELL));
  for (let i = from; i < to; i++) {
    const j = (i + 1) % SIDES;
    facet(shell, UPPER_OUTSIDE[4]![i]!, UPPER_OUTSIDE[4]![j]!, top, crown(0, i >> 1));
    facet(lining, UPPER_LINING[0]![j]!, UPPER_LINING[0]![i]!, roof, flesh(i));
  }
  // The broken edges, seen only once it has come apart. They stay a little inside, or their outline would show as a seam.
  const within = (p: Vec3): Vec3 => mix(p, at(0, 69, HEART), 0.03);
  for (const [i, flip] of [[from, false], [to % SIDES, true]] as const) {
    const outside = [...UPPER_OUTSIDE.slice(1).map((r) => r[i]!), top].map(within);
    const inside = [UPPER_OUTSIDE[0]![i]!, UPPER_LINING[1]![i]!, UPPER_LINING[0]![i]!, roof, roof].map(within);
    for (let k = 0; k < outside.length - 1; k++) {
      const [a, b, c, d] = [inside[k]!, outside[k]!, outside[k + 1]!, inside[k + 1]!];
      for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) facet(broken, p, flip ? r : q, flip ? q : r, near(GUM_DARK));
    }
  }
  return [{ bone, mesh: shell }, { bone, lit: "threat", mesh: lining }, { bone, mesh: broken }];
}

/** A dark zigzag on the ivory between two rings: [corner of the outline, share of the way up]. */
function crack(mesh: PaintMesh, low: readonly Vec3[], high: readonly Vec3[], line: readonly (readonly [number, number])[], wide: number): void {
  const on = ([i, k]: readonly [number, number]): Vec3 => {
    const [n, part] = [Math.floor(i), i - Math.floor(i)];
    const p = mix(mix(low[n]!, low[(n + 1) % SIDES]!, part), mix(high[n]!, high[(n + 1) % SIDES]!, part), k);
    const out = norm([p[0], 0, p[2] - 0.01]);
    return plus(p, out, 0.005);
  };
  const points = line.map(on);
  points.slice(1).forEach((b, i) => {
    const a = points[i]!;
    const way = norm(plus(b, a, -1));
    const across = norm(cross(way, norm([a[0], 0, a[2] - 0.01])));
    const [w0, w1] = [wide * (1 - i / line.length), wide * (1 - (i + 1) / line.length)];
    const [p, q, r, s] = [plus(a, across, w0), plus(b, across, w1), plus(b, across, -w1), plus(a, across, -w0)];
    facet(mesh, p, r, q, { color: CRACK });
    facet(mesh, p, s, r, { color: CRACK });
    facet(mesh, p, q, r, { color: CRACK });
    facet(mesh, p, r, s, { color: CRACK });
  });
}

// ---------- Teeth and gum ----------

/** Where the row of teeth runs: `s` is 0 in the middle of the front, 1 at the last tooth on the left, -1 on the right. */
function arch(jaw: Jaw, s: number, size: number): { p: Vec3; out: Vec3; along: Vec3; rim: number } {
  const points = [0, 1, 2, 3, 4].map((i) => corner(jaw, i, 1, 0));
  const gaps = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i]![0], p[2] - points[i]![2]));
  let left = Math.min(0.9999, Math.abs(s)) * gaps.reduce((a, b) => a + b, 0);
  let i = 0;
  while (left > gaps[i]!) left -= gaps[i++]!;
  const k = left / gaps[i]!;
  const [a, b] = [corner(jaw, i, size, 0), corner(jaw, i + 1, size, 0)];
  // The way it runs turns evenly from one corner to the next, so that no tooth stands crooked.
  const angle = (n: number): number => {
    const [c, d] = [corner(jaw, Math.max(0, n) - (n <= 0 ? 1 : 0), 1, 0), corner(jaw, n <= 0 ? 1 : n + 1, 1, 0)];
    return Math.atan2(d[2] - c[2], d[0] - c[0]);
  };
  const turn = k < 0.5 ? (angle(i - 1) + angle(i)) / 2 * (1 - 2 * k) + angle(i) * 2 * k : angle(i) * (2 - 2 * k) + ((angle(i) + angle(i + 1)) / 2) * (2 * k - 1);
  const side = s < 0 ? -1 : 1;
  const along: Vec3 = [Math.cos(turn), 0, Math.sin(turn) * side];
  const p = mix(a, b, k);
  return { p: [p[0] * side, 0, p[2]], along, out: [-along[2], 0, along[0]], rim: jaw.rim[i]! + (jaw.rim[i + 1]! - jaw.rim[i]!) * k };
}

/** From the front to the back of one half: where a tooth ends along the arch, its gum line and its tip. */
const ROWS = {
  upper: [[0.225, 59.6, 49.4], [0.42, 58.6, 45.8], [0.63, 56.6, 50], [0.81, 54.8, 49.4], [0.97, 53.6, 50.6]],
  lower: [[0.19, 42.6, 49.4], [0.4, 43.4, 51.6], [0.6, 45.6, 51], [0.79, 48.2, 52], [0.95, 51, 53]],
} as const;
export type Row = keyof typeof ROWS;
const TOOTH_BONES = [0, 1, 2, 3, 3] as const;
const toothBone = (row: Row, n: number, side: number): string => `${row}${side > 0 ? "L" : "R"}${TOOTH_BONES[n]!}`;

function tooth(mesh: PaintMesh, row: Row, n: number, side: number): void {
  const jaw = row === "upper" ? UPPER : LOWER;
  const [end, gum, tip] = ROWS[row][n]!;
  const start = n === 0 ? 0 : ROWS[row][n - 1]![0];
  const { p, out, along } = arch(jaw, ((start + end) / 2) * side, row === "upper" ? 0.86 : 0.85);
  const long = [1, 2, 3, 4].map((i) => Math.hypot(...plus(corner(jaw, i, 1, 0), corner(jaw, i - 1, 1, 0), -1))).reduce((a, b) => a + b, 0);
  const wide = (end - start) * long * (0.85 + shades() * 0.09);
  const deep = n < 2 ? 0.062 : 0.07;
  const way = Math.sign(tip - gum);
  // One long tooth on each side above; all the others are blocks that end flat.
  const fang = row === "upper" && n === 1;
  const [tilt, lean] = [(shades() - 0.5) * 0.24, n < 2 ? 0.012 : 0.004];
  const section = (up: number, w: number, d: number, forward: number, slope: number): Vec3[] =>
    ([[0.35, 0.5], [0.5, 0.1], [0.36, -0.5], [-0.36, -0.5], [-0.5, 0.1], [-0.35, 0.5]] as const).map(([a, b]) => {
      const flat = plus(plus(p, along, a * wide * w), out, b * deep * d + forward);
      return [flat[0], up / 100 + a * wide * slope, flat[2]] as const;
    });
  const rings = [
    section(gum - way * 2.4, 0.74, 0.5, -0.004, 0), section(gum + (tip - gum) * 0.36, 1, 1, lean * 0.4, 0),
    section(gum + (tip - gum) * 0.88, fang ? 0.76 : 0.95, 0.88, lean, tilt), section(tip, fang ? 0.5 : 0.84, 0.62, lean, tilt),
  ];
  const light = near(TOOTH, 0.07).color;
  const look = (_ring: number, i: number): Look => ({ color: i === 5 ? light : i === 0 || i === 4 ? blend(light, TOOTH_DARK, 0.5) : blend(light, TOOTH_DARK, 0.9) });
  loft(mesh, way < 0 ? rings.reverse() : rings, look);
}

/** The gum that holds one half of a row: it climbs between the teeth and falls back at each. */
function gum(mesh: PaintMesh, row: Row, side: number): void {
  const jaw = row === "upper" ? UPPER : LOWER;
  const way = row === "upper" ? -1 : 1;
  const stops: [number, number][] = [[0, ROWS[row][0]![1] + way * 1.4]];
  ROWS[row].forEach(([end, line], n) => {
    const start = n === 0 ? 0 : ROWS[row][n - 1]![0];
    stops.push([(start + end) / 2, line - way * 0.8], [end, (line + (ROWS[row][n + 1]?.[1] ?? line)) / 2 + way * 1.5]);
  });
  stops.push([0.9999, arch(jaw, 1, 1).rim]);
  if (side < 0) stops.reverse();
  const sections = stops.map(([s, line]) => {
    const [a, b, c, d] = [0.94, 0.955, 0.75, 0.7].map((size) => arch(jaw, s * side, size));
    const up = (p: Vec3, v: number): Vec3 => [p[0], v / 100, p[2]];
    const points = [up(a!.p, a!.rim - way * 0.4), up(b!.p, line - way * 1.6), up(mix(b!.p, c!.p, 0.2), line), up(c!.p, line - way), up(d!.p, a!.rim - way)];
    return way < 0 ? points.reverse() : points;
  });
  sections.slice(1).forEach((b, i) => {
    const a = sections[i]!;
    for (let k = 0; k < a.length - 1; k++) {
      const look = near((way < 0 ? k < 1 : k > 2) ? GUM_DARK : GUM, 0.14);
      facet(mesh, a[k]!, b[k]!, b[k + 1]!, look);
      facet(mesh, a[k]!, b[k + 1]!, a[k + 1]!, look);
    }
  });
}

// ---------- Legs ----------

export interface Leg {
  name: string;
  hip: Vec3;
  knee: Vec3;
  /** Where its tip stands. */
  foot: Vec3;
  /** Away from the body, level. */
  out: Vec3;
  side: 1 | -1;
  /** 0 front, 1 middle, 2 back. */
  row: 0 | 1 | 2;
}

const legOf = (row: 0 | 1 | 2, side: 1 | -1): Leg => {
  const [hip, knee, foot] = ([
    [[17.5, 34.5, 33], [24, 19.8, 38.5], [20.5, 0, 36.5]], [[24.5, 35, 22], [32, 19.6, 22.3], [29, 0, 22.7]], [[17.5, 35.5, 9.2], [24, 19.8, 4.5], [20.5, 0, 7]],
  ] as const)[row].map(([x, up, ahead]) => at(x * side, up, ahead)) as [Vec3, Vec3, Vec3];
  return { name: `${side > 0 ? "L" : "R"}${row}`, hip, knee, foot, out: norm([knee[0] - hip[0], 0, knee[2] - hip[2]]), side, row };
};
export const LEGS: readonly Leg[] = ([1, -1] as const).flatMap((side) => ([0, 1, 2] as const).map((row) => legOf(row, side)));

function beam(mesh: PaintMesh, out: Vec3, stops: readonly (readonly [p: Vec3, wide: number, deep: number])[], ends: "both" | "first" | "last"): void {
  const way = norm(plus(stops[stops.length - 1]![0], stops[0]![0], -1));
  const lift = way[0] * out[0] + way[1] * out[1] + way[2] * out[2];
  const front = norm(plus(out, way, -lift));
  const across = cross(way, front);
  const rings = stops.map(([p, wide, deep]) =>
    ([[0, 0.6], [0.5, 0.22], [0.4, -0.5], [-0.4, -0.5], [-0.5, 0.22]] as const).map(([a, b]) => plus(plus(p, across, a * wide), front, b * deep)));
  loft(mesh, rings, (_r, i) => near(i === 0 || i === 4 ? WOOD.light : i === 2 ? WOOD.dark : WOOD.plain, 0.13), ends);
}

/** A raised point with four sides, for carving. Corners counter-clockwise as seen from outside. */
const stud = (mesh: PaintMesh, corners: readonly Vec3[], peak: Vec3): void =>
  corners.forEach((p, i) => facet(mesh, p, corners[(i + 1) % corners.length]!, peak, near(i % 2 ? WOOD.plain : WOOD.light, 0.16)));

function legParts({ name, hip, knee, foot, out }: Leg): Part[] {
  const [thigh, shin] = [new PaintMesh(), new PaintMesh()];
  const down = norm(plus(knee, hip, -1));
  const front = norm(plus(out, down, -(out[0] * down[0] + out[1] * down[1] + out[2] * down[2])));
  const across = cross(front, down);
  const on = (k: number, a: number, b: number): Vec3 => plus(plus(mix(hip, knee, k), across, a), front, b);
  beam(thigh, out, [[on(1.06, 0, 0), 0.044, 0.044], [on(0.85, 0, 0), 0.062, 0.062], [on(0.3, 0, 0), 0.07, 0.066], [on(-0.02, 0, 0.002), 0.062, 0.06], [on(-0.26, 0, 0.016), 0.006, 0.006]], "both");
  // Two curls of the frame's carving, one above the other.
  for (const [k, turn] of [[0.2, 1], [0.58, -1]] as const) {
    stud(thigh, [on(k - 0.19, turn * 0.006, 0.036), on(k, -0.021, 0.028), on(k + 0.19, -turn * 0.006, 0.036), on(k, 0.021, 0.028)], on(k + 0.05, turn * 0.004, 0.056));
  }
  const low = (k: number, a: number, b: number): Vec3 => plus(plus(mix(knee, foot, k), across, a), out, b);
  beam(shin, out, [[foot, 0.004, 0.004], [low(0.7, 0, 0), 0.042, 0.038], [low(0.3, 0, 0.001), 0.056, 0.052], [low(-0.03, 0, 0), 0.058, 0.056]], "both");
  stud(shin, [low(-0.2, 0, 0.022), low(0.08, -0.034, 0.014), low(0.42, 0, 0.022), low(0.08, 0.034, 0.014)], low(-0.03, 0, 0.064));
  return [{ bone: `hip${name}`, mesh: thigh }, { bone: `knee${name}`, mesh: shin }];
}

// ---------- All of it ----------

const hinge = at(0, HINGE.up, 0);

function throat(): Part[] {
  const [red, back, core] = [new PaintMesh(), new PaintMesh(), new PaintMesh()];
  const around = (wide: number, high: number, ahead: number, up = 0): Vec3[] =>
    Array.from({ length: 8 }, (_, i) => at(Math.sin(((i + 0.5) / 8) * Math.PI * 2) * wide, HINGE.up + up + Math.cos(((i + 0.5) / 8) * Math.PI * 2) * high, ahead));
  const rings = [around(8, 3.2, 5), around(15.5, 6.4, 9.5)];
  rings.forEach((r, n) => r.forEach((p, i) => {
    const q = r[(i + 1) % 8]!;
    const look = near(n === 0 ? THROAT[0] : THROAT[1], 0.18);
    const inner = n === 0 ? undefined : rings[0]!;
    if (!inner) return facet(red, q, p, at(0, HINGE.up, 4), look);
    facet(red, inner[i]!, inner[(i + 1) % 8]!, q, look);
    facet(red, inner[i]!, q, p, look);
    return facet(back, p, q, at(0, HINGE.up, 0), near(GUM_DARK));
  }));
  // Coals, and not one round spot: that would be an eye.
  for (const [x, up, wide, high] of [[1, -0.6, 4.6, 3.3], [-6.2, -1.6, 3, 2.1], [7.4, -1.2, 2.6, 2.4]] as const) {
    const belt = Array.from({ length: 5 }, (_, i) => at(x + Math.sin((i / 5) * Math.PI * 2 + x) * wide, HINGE.up + up + Math.cos((i / 5) * Math.PI * 2 + x) * high, 7.5));
    belt.forEach((p, i) => facet(core, belt[(i + 1) % 5]!, p, at(x + 0.6, HINGE.up + up + 0.4, 10.5), near(CORE[i % 2]!, 0.1)));
  }
  return [{ bone: "throat", lit: "threat", mesh: red }, { bone: "throat", mesh: back }, { bone: "throat", lit: "weak", mesh: core }];
}

/** The web behind the last teeth, lit like the throat: from the side and from behind it is what glows. Dark, so that it does so only as a warning. Its lower edge goes with the lower jaw and its upper edge with the upper one. */
function web(): Part {
  const mesh = new PaintMesh();
  const stops = [3.5, 4, 5, 6, 7, 8, 9, 10, 10.5];
  const edge = (jaw: Jaw, size: number, lift: number): Vec3[] => stops.map((s) => {
    const [i, k] = [Math.floor(s), s % 1];
    const up = (n: number): number => jaw.rim[Math.min(n, SIDES - n)]! + lift;
    return mix(corner(jaw, i, size, up(i)), corner(jaw, i + 1, size, up(i + 1)), k);
  });
  const [low, high] = [edge(LOWER, 0.9, -1), edge(UPPER, 0.88, 1)];
  const folded = low.map((p, i) => mix(mix(p, high[i]!, 0.5), at(0, 56, HEART), 0.1));
  const rows = [low, folded, high];
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < stops.length - 1; i++) {
      const [a, b, c, d] = [rows[r]![i]!, rows[r]![i + 1]!, rows[r + 1]![i + 1]!, rows[r + 1]![i]!];
      const look = near(blend(MOUTH_DARK, THROAT[1], r ? 0.65 : 0.4), 0.18);
      for (const [p, q, t] of [[a, b, c], [a, c, d], [a, c, b], [a, d, c]] as const) facet(mesh, p, q, t, look);
    }
  }
  const shares = new Map(rows.flatMap((row, r) => row.map((p) => [p.join(), r / 2] as const)));
  return { bone: "lower", lit: "threat", mesh, bend: (p) => ({ bone: "upper", share: shares.get(p.join())! }) };
}

/** Splinters wait inside the lower jaw, where nobody sees them, until it breaks. */
const CHIPS = [[-14, 34.5, 26], [10, 33.6, 30], [-7, 33.5, 15], [16, 35.5, 20], [2, 33.4, 24]] as const;
const chip = (n: number): PaintMesh => {
  const mesh = new PaintMesh();
  const [x, up, ahead] = CHIPS[n]!;
  const long = 2.6 + shades() * 1.6;
  const belt = [0, 1, 2, 3].map((i) => at(x + Math.sin(i * 1.57) * long, up + (shades() - 0.5), ahead + Math.cos(i * 1.57) * 2.4));
  loft(mesh, [belt.map((p) => mix(p, at(x, up - 2.4, ahead), 0.55)), belt, belt.map((p) => mix(p, at(x + 1, up + 1.6, ahead), 0.6))], () => near(n % 2 ? IVORY : SHELL[n % 5]!, 0.15));
  return mesh;
};
export const CHIP_COUNT = CHIPS.length;

const middleOf = (meshes: readonly PaintMesh[]): Vec3 => {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const { data } of meshes) {
    for (let i = 0; i < data.length; i += 14) for (let k = 0; k < 3; k++) [low[k], high[k]] = [Math.min(low[k]!, data[i + k]!), Math.max(high[k]!, data[i + k]!)];
  }
  return [(low[0]! + high[0]!) / 2, (low[1]! + high[1]!) / 2, (low[2]! + high[2]!) / 2];
};

function build(): { bones: Bone[]; parts: Part[] } {
  const parts: Part[] = PIECES.flatMap(([bone, from, to]) => upperPiece(bone, from, to));
  const [left, right] = (["capL", "capR"] as const).map((name) => parts.find(({ bone }) => bone === name)!.mesh) as [PaintMesh, PaintMesh];
  crack(left, UPPER_OUTSIDE[1]!, UPPER_OUTSIDE[2]!, [[2.55, 0.98], [2.45, 0.7], [2.62, 0.5], [2.4, 0.3], [2.5, 0]], 0.007);
  crack(left, UPPER_OUTSIDE[1]!, UPPER_OUTSIDE[2]!, [[2.62, 0.5], [2.78, 0.62], [2.95, 0.5]], 0.005);
  crack(left, UPPER_OUTSIDE[1]!, UPPER_OUTSIDE[2]!, [[1.3, 0], [1.42, 0.35], [1.3, 0.55], [1.38, 0.85]], 0.007);
  crack(right, UPPER_OUTSIDE[1]!, UPPER_OUTSIDE[2]!, [[11.5, 0.98], [11.62, 0.65], [11.45, 0.45], [11.6, 0.1]], 0.007);

  const [shell, lining] = [new PaintMesh(), new PaintMesh()];
  loft(shell, LOWER_OUTSIDE, planes((r, i) => (r === 0 ? oneOf(BELLY) : banded(i, BELLY, r === 1 ? IVORY : IVORY_LIGHT))), "first");
  loft(lining, LOWER_LINING, (_r, i) => flesh(i), "last");
  crack(shell, LOWER_OUTSIDE[1]!, LOWER_OUTSIDE[2]!, [[2.5, 1], [2.42, 0.6], [2.6, 0.45], [2.5, 0.1]], 0.007);
  crack(shell, LOWER_OUTSIDE[1]!, LOWER_OUTSIDE[2]!, [[1.5, 1], [1.4, 0.6], [1.55, 0.4], [1.45, 0]], 0.007);
  crack(shell, LOWER_OUTSIDE[1]!, LOWER_OUTSIDE[2]!, [[11.4, 1], [11.55, 0.55], [11.4, 0.35], [11.5, 0]], 0.007);
  parts.push({ bone: "lower", mesh: shell }, { bone: "lower", lit: "threat", mesh: lining }, ...throat(), web());

  const loose: Bone[] = [];
  for (const row of ["upper", "lower"] as const) {
    for (const side of [1, -1] as const) {
      const flesh = new PaintMesh();
      gum(flesh, row, side);
      parts.push({ bone: row === "lower" ? "lower" : side > 0 ? "capL" : "capR", mesh: flesh });
      const own = new Map<string, PaintMesh>();
      ROWS[row].forEach((_, n) => {
        const bone = toothBone(row, n, side);
        const mesh = own.get(bone) ?? new PaintMesh();
        tooth(mesh, row, n, side);
        own.set(bone, mesh);
      });
      for (const [name, mesh] of own) {
        parts.push({ bone: name, mesh });
        loose.push({ name, parent: row, at: middleOf([mesh]) });
      }
    }
  }
  CHIPS.forEach(([x, up, ahead], n) => {
    parts.push({ bone: `chip${n}`, mesh: chip(n) });
    loose.push({ name: `chip${n}`, parent: "lower", at: at(x, up, ahead) });
  });
  for (const leg of LEGS) parts.push(...legParts(leg));
  return {
    parts,
    bones: [
      { name: "body", at: at(0, 42, HINGE.back) },
      { name: "lower", parent: "body", at: hinge }, { name: "upper", parent: "body", at: hinge }, { name: "throat", parent: "lower", at: hinge },
      ...PIECES.map(([name]) => ({ name, parent: "upper", at: middleOf(parts.filter(({ bone }) => bone === name).map(({ mesh }) => mesh)) })),
      ...loose,
      ...LEGS.flatMap(({ name, hip, knee }) => [{ name: `hip${name}`, parent: "body", at: hip }, { name: `knee${name}`, parent: `hip${name}`, at: knee }]),
    ],
  };
}

export const { bones: BONES, parts: PARTS } = build();

const GRID = [-3, -2, -1, 0, 1, 2, 3];
/** The outermost points of what hangs on each bone, for keeping it above the floor. */
export const EDGES: ReadonlyMap<string, readonly Vec3[]> = (() => {
  const ways = GRID.flatMap((x) => GRID.flatMap((y) => GRID.map((z): Vec3 => [x, y, z]))).filter((w) => w.some(Boolean));
  const best = new Map<string, { p: Vec3; far: number }[]>();
  for (const { bone, mesh: { data } } of PARTS) {
    const own = best.get(bone) ?? ways.map(() => ({ p: [0, 0, 0] as Vec3, far: -Infinity }));
    best.set(bone, own);
    for (let i = 0; i < data.length; i += 14) {
      ways.forEach((w, n) => {
        const far = data[i]! * w[0] + data[i + 1]! * w[1] + data[i + 2]! * w[2];
        if (far > own[n]!.far + 1e-6) own[n] = { p: [data[i]!, data[i + 1]!, data[i + 2]!], far };
      });
    }
  }
  return new Map([...best].map(([bone, own]) => [bone, [...new Map(own.map(({ p }) => [p.join(), p])).values()]]));
})();
