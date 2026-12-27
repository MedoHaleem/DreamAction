import { cross, FINE_STROKES, hex, type Look, norm, PaintMesh, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, loft, type Lit, type Part, ring, smooth } from "../../arena/creatures/rig";
import { ANKLE, CROWN, ELBOW, EYE, GRIP, HOSE, KNEE, LINE, type Side, SIDES } from "./diver-rig";
import { hand, knob, mix, type Place, place, T, tube, TURN } from "./terror-kit";

/** The Diver as he stands on his sheet: wet canvas, brass, lead, a hook, and what has grown on him since. */

const random = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** A colour in many shades: `n` chooses one, `light` makes it lighter. */
const shades = (color: string, spread: number) => {
  const [r, g, b] = hex(color);
  return (n: number, light = 1): Look => {
    const k = light * (1 + spread * (random(n) * 2 - 1));
    return { color: [r * k, g * k, b * k], skin: Skin.plaster, map: FINE_STROKES };
  };
};
const CANVAS = shades("#2d5557", 0.18), FOLD = shades("#1b383c", 0.14), PATCH = shades("#55614a", 0.14), THREAD = shades("#a3a488", 0.1);
const BRASS = shades("#9c8049", 0.16), GOLD = shades("#b89a5c", 0.1), WORN = shades("#786039", 0.16), PATINA = shades("#667a60", 0.14), DARK = shades("#161a1e", 0.1);
const GLOVE = shades("#6d7159", 0.12), CUFF = shades("#7d8068", 0.1), LEAD = shades("#62696f", 0.12), RUBBER = shades("#454c42", 0.14), RUST = shades("#7a5038", 0.14), BELT = shades("#54412f", 0.12);
const IRON = shades("#6a5148", 0.14), STEEL = shades("#8d8480", 0.12), ROPE = shades("#a98658", 0.08), HEMP = shades("#7c5e3c", 0.08), HOSED = shades("#26333c", 0.14);
const WEED = shades("#44662f", 0.2), KELP = shades("#2c5530", 0.16), SHELL = shades("#aba0a8", 0.1);

const bits = (list: Part[], bone: string, lit: Lit = "plain"): PaintMesh => {
  const mesh = new PaintMesh();
  list.push({ bone, lit, mesh });
  return mesh;
};

/** Brass that has lain in the sea: some of it has gone green, some brown, none of it quite. */
const stained = (n: number, brass: Look, rusty = 0.2): Look => {
  const what = random(n);
  const other = what > 0.88 ? PATINA(n) : what < rusty ? RUST(n) : null;
  return other ? { ...brass, color: [0, 1, 2].map((k) => lerp(brass.color[k]!, other.color[k]!, 0.55)) as unknown as Look["color"] } : brass;
};

// ---------- Canvas ----------

type Row = readonly [y: number, wide: number, deep: number, ahead?: number, aside?: number];
/** Rings of canvas, lowest first, with creases: every other corner of a row that is drawn in lies deeper, and is darker. */
function canvas(mesh: PaintMesh, rows: readonly Row[], sides: number, seed: number, creases = 0.022): void {
  loft(mesh, rows.map(([y, w, d, z = 0, x = 0], r) => ring([x, y, z], w, d, sides, (r % 2) * (Math.PI / sides)).map(([px, , pz], i): Vec3 => {
    const k = 1 + creases * 2 * (random(seed + r * 31 + i * 7) - 0.5) * 2;
    return [x + (px - x) * k, y + 0.028 * (random(seed + r * 17 + i * 3) - 0.5), z + (pz - z) * k];
  })), (r, i) => {
    const deep = random(seed * 3 + r * 13 + i * 5);
    return deep > 0.86 ? FOLD(seed + r * 40 + i) : CANVAS(seed + r * 40 + i, 0.8 + 0.35 * smooth(0, rows.length, r) + (deep < 0.1 ? 0.3 : 0));
  });
}
/** A patch sewn on: a crooked piece of other cloth, and stitches over its edge. `at` looks out along +z. */
function sewn(mesh: PaintMesh, on: Place, size: number, seed: number, bulge = 0.16): void {
  // It lies round whatever it is sewn on, `bulge` its radius.
  const at: Place = (x, y, z) => on(x, y, z - (x * x) / (2 * bulge));
  const corner = [0.4, 1.35, 2.4, 3.5, 4.4, 5.5].map((a, i): [number, number] => [Math.cos(a) * size * (0.8 + 0.3 * random(seed + i)), Math.sin(a) * size * (0.95 + 0.3 * random(seed + i + 9))]);
  corner.forEach(([x, y], i) => {
    const [u, w] = corner[(i + 1) % corner.length]!;
    facet(mesh, at(0, 0, 0.012), at(x, y, 0), at(u, w, 0), PATCH(seed + i));
    const [mx, my] = [(x + u) / 2, (y + w) / 2];
    facet(mesh, at(mx * 0.8 - 0.004, my * 0.8, 0.014), at(mx * 1.16, my * 1.16, 0.008), at(mx * 0.8 + 0.006, my * 0.8 + 0.006, 0.014), THREAD(i));
    facet(mesh, at(mx * 0.8 + 0.006, my * 0.8 + 0.006, 0.014), at(mx * 1.16, my * 1.16, 0.008), at(mx * 0.8 - 0.004, my * 0.8, 0.014), THREAD(i));
  });
}

function suit(list: Part[]): void {
  const trunk = new PaintMesh();
  canvas(trunk, [
    [0.72, 0.2, 0.15], [0.775, 0.335, 0.235], [0.85, 0.375, 0.262], [0.915, 0.36, 0.255], [0.975, 0.372, 0.268], [1.03, 0.392, 0.292, 0.01], [1.13, 0.385, 0.288, 0.01], [1.24, 0.372, 0.276, 0.005],
    [1.35, 0.365, 0.262], [1.45, 0.34, 0.24], [1.54, 0.26, 0.21],
  ], 12, 3);
  // The seam down his front, and the belt with its loops.
  for (const [y, z] of [[1.21, 0.292], [1.1, 0.305], [0.99, 0.298]] as const) facet(trunk, [-0.008, y, z], [0.008, y, z], [0, y - 0.12, z + 0.002], FOLD(9, 0.6));
  loft(trunk, [ring([0, 0.885, 0], 0.374, 0.272, 12), ring([0, 0.895, 0], 0.386, 0.283, 12), ring([0, 0.945, 0], 0.384, 0.283, 12), ring([0, 0.953, 0], 0.366, 0.268, 12)], (_, i) => BELT(i), "none");
  for (const a of [0.75, -0.75, 2.4, -2.4]) trunk.turnedBox(Math.sin(a) * 0.38, 0.868, Math.cos(a) * 0.284, 0.05, 0.11, 0.022, a, CANVAS(a, 1.15));
  sewn(trunk, place([0.225, 1.12, 0.262], [-0.02, 0.62, 0.12]), 0.082, 5, 0.3);
  sewn(trunk, place([0.352, 0.8, 0.12], [0.1, 1.2, 0]), 0.075, 25);
  sewn(trunk, place([-0.2, 1.13, -0.265], [0, Math.PI + 0.5, 0.1]), 0.07, 35);
  list.push({ bone: "hips", mesh: trunk, bend: ([, y]) => ({ bone: "chest", share: smooth(0.9, 1.12, y) }) });

  for (const [side, s] of SIDES) {
    const arm = new PaintMesh();
    canvas(arm, [
      [0.95, 0.09, 0.095, 0.012, s * 0.56], [0.98, 0.125, 0.12, 0.005, s * 0.553], [1.03, 0.152, 0.142, -0.005, s * 0.54], [1.09, 0.15, 0.144, -0.018, s * 0.518], [1.15, 0.137, 0.135, -0.03, s * 0.502], [1.22, 0.14, 0.138, -0.026, s * 0.482],
      [1.31, 0.142, 0.143, -0.012, s * 0.447], [1.39, 0.136, 0.142, 0, s * 0.415], [1.47, 0.118, 0.125, 0, s * 0.385], [1.535, 0.07, 0.08, 0, s * 0.36],
    ], 9, 50 + s * 11);
    sewn(arm, place([s * 0.6, 1.23, 0.045], [0, s * 1.15, 0]), 0.062, 60 + s);
    if (s > 0) sewn(arm, place([0.565, 1.36, 0.02], [-0.25, 1.4, 0]), 0.06, 71);
    list.push({ bone: `arm${side}`, mesh: arm, bend: ([, y]) => ({ bone: `fore${side}`, share: smooth(ELBOW[1] + 0.09, ELBOW[1] - 0.09, y) }) });

    const leg = new PaintMesh();
    canvas(leg, [
      [0.215, 0.09, 0.09, -0.02, s * 0.222], [0.262, 0.135, 0.135, -0.015, s * 0.222], [0.325, 0.18, 0.172, -0.005, s * 0.222], [0.395, 0.187, 0.178, 0.005, s * 0.222], [0.47, 0.174, 0.17, 0.012, s * 0.22], [0.56, 0.177, 0.18, 0.008, s * 0.213],
      [0.66, 0.18, 0.19, 0, s * 0.203], [0.75, 0.175, 0.19, 0, s * 0.195], [0.83, 0.12, 0.14, 0, s * 0.18],
    ], 9, 90 + s * 13);
    if (s < 0) sewn(leg, place([-0.255, 0.5, 0.182], [0.04, -0.2, -0.1]), 0.085, 81);
    else sewn(leg, place([0.375, 0.65, 0.09], [0, 1.15, 0.2]), 0.085, 91);
    list.push({ bone: `thigh${side}`, mesh: leg, bend: ([, y]) => ({ bone: `shin${side}`, share: smooth(KNEE[1] + 0.09, KNEE[1] - 0.09, y) }) });
    glove(list, side, s);
    boot(list, side, s);
  }
}

function glove(list: Part[], side: "L" | "R", s: Side): void {
  const cuff = bits(list, `fore${side}`);
  loft(cuff, [ring([s * 0.566, 0.9, 0.018], 0.1, 0.098, 9), ring([s * 0.566, 0.91, 0.018], 0.117, 0.113, 9), ring([s * 0.56, 0.965, 0.012], 0.122, 0.117, 9), ring([s * 0.557, 0.985, 0.01], 0.108, 0.104, 9)], (r, i) => CUFF(i + r * 9, r === 1 ? 1 : 0.8));
  const mesh = bits(list, `hand${side}`);
  if (s > 0) {
    loft(mesh, [ring([0.572, 0.8, 0.03], 0.066, 0.05, 8), ring([0.566, 0.86, 0.022], 0.074, 0.062, 8), ring([0.566, 0.925, 0.018], 0.088, 0.084, 8)], (r, i) => GLOVE(i + r * 8));
    const open = new PaintMesh();
    hand(open, place([0.572, 0.86, 0.03], [0.12, -0.55, 0.04]), -1, GLOVE(3, 1.05), { palm: 0.13, long: 0.135, r: 0.024, spread: 0.1, curl: 0.62, claw: 0.016 });
    list.push({ bone: "handL", mesh: part(open, ([, y]) => y >= 0.732) }, { bone: "fingersL", mesh: part(open, ([, y]) => y < 0.732) });
    return;
  }
  // A fist about the shank.
  loft(mesh, [ring([-0.553, 0.655, 0.07], 0.04, 0.045, 8), ring([-0.553, 0.69, 0.068], 0.074, 0.074, 8), ring([-0.556, 0.76, 0.058], 0.082, 0.078, 8), ring([-0.561, 0.83, 0.04], 0.08, 0.074, 8), ring([-0.566, 0.925, 0.018], 0.088, 0.084, 8)], (r, i) => GLOVE(i + r * 8 + 60, 0.92));
  for (let i = 0; i < 4; i++) {
    const y = 0.812 - i * 0.041;
    tube(mesh, [[-0.632, y, 0.045], [-0.622, y - 0.006, 0.112], [-0.562, y - 0.012, 0.148], [-0.497, y - 0.014, 0.128], [-0.478, y - 0.012, 0.082]], [0.021, 0.026, 0.026, 0.024, 0.014], GLOVE(i * 3, 1.08), 5);
  }
  tube(mesh, [[-0.5, 0.86, 0.045], [-0.478, 0.822, 0.1], [-0.512, 0.795, 0.152], [-0.553, 0.785, 0.168]], [0.024, 0.028, 0.026, 0.016], GLOVE(40, 1.12), 5);
}

function boot(list: Part[], side: "L" | "R", s: Side): void {
  const mesh = bits(list, `foot${side}`);
  const at = place([s * ANKLE[0], 0, ANKLE[2]], [0, s * 0.16, 0]);
  /** Half of its outline from the heel to the toe, at a height. */
  const last = (y: number, wide: number, from: number, to: number, round = 1): Vec3[] => {
    const line: [number, number][] = [[0.6 * round, from], [0.92, from + 0.05], [0.88, lerp(from, to, 0.4)], [1.04, lerp(from, to, 0.68)], [0.93, to - 0.055], [0.5 * round, to]];
    return [...line.map(([x, z]): Vec3 => at(x * wide, y, z)), ...line.reverse().map(([x, z]): Vec3 => at(-x * wide, y, z))].reverse();
  };
  loft(mesh, [last(0, 0.156, -0.145, 0.3), last(0.045, 0.16, -0.15, 0.305), last(0.05, 0.146, -0.138, 0.29)], (r, i) => (r === 0 ? LEAD(i, 0.62) : RUST(i, 0.8)));
  loft(mesh, [last(0.045, 0.14, -0.13, 0.2), last(0.1, 0.136, -0.128, 0.17), last(0.15, 0.118, -0.122, 0.1), last(0.215, 0.106, -0.118, 0.085)], (r, i) => RUBBER(i + r * 12 + s));
  // The cap over his toes is lead.
  const cap = (y: number, wide: number, from: number, to: number): Vec3[] => ([[-0.62, to], [-1, to - 0.07], [-1, from], [1, from], [1, to - 0.07], [0.62, to]] as const).map(([x, z]) => at(-x * wide, y, z));
  loft(mesh, [cap(0.045, 0.158, 0.06, 0.303), cap(0.098, 0.154, 0.065, 0.296), cap(0.142, 0.13, 0.075, 0.245), cap(0.158, 0.088, 0.085, 0.19)], (r, i) => (random(i * 5 + r * 3 + s) > 0.82 ? RUST(i) : LEAD(i + r * 6 + s, 0.8 + 0.16 * r)));
  loft(mesh, [ring([s * 0.222, 0.198, -0.02], 0.112, 0.112, 9), ring([s * 0.222, 0.206, -0.02], 0.134, 0.134, 9), ring([s * 0.222, 0.262, -0.02], 0.137, 0.137, 9), ring([s * 0.222, 0.27, -0.02], 0.115, 0.115, 9)], (r, i) => CUFF(i + r * 9 + 30, r === 1 ? 0.86 : 0.6));
}

// ---------- Brass ----------

/** Rings about the +z of a place: `rows` of a radius and how far out. */
const turned = (mesh: PaintMesh, at: Place, rows: readonly (readonly [r: number, out: number])[], sides: number, look: (row: number, side: number) => Look, ends: "both" | "none" | "last" = "none"): void =>
  loft(mesh, rows.map(([r, z]) => Array.from({ length: sides }, (_, i) => { const a = ((i + 0.5) / sides) * TURN; return at(Math.cos(a) * r, Math.sin(a) * r, z); })), look, ends);
const bolt = (mesh: PaintMesh, p: Vec3, out: Vec3, r: number, n: number): void => {
  const z = norm(out);
  const x = norm(cross(Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], z));
  const y = cross(z, x);
  const at: Place = (a, b, c) => [0, 1, 2].map((k) => p[k]! + x[k]! * a + y[k]! * b + z[k]! * c) as unknown as Vec3;
  turned(mesh, at, [[r, -0.004], [r * 0.82, r * 0.72]], 6, (row, i) => GOLD(n + i + row * 6, row ? 1.1 : 0.72), "last");
};

function plate(list: Part[]): void {
  const mesh = bits(list, "chest");
  const N = 16;
  const at = (a: number, u: number, out = 0): Vec3 => {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const rim: Vec3 = [s * 0.36, 1.545 - 0.285 * Math.abs(c) ** 1.25, c * (c > 0 ? 0.302 : 0.292)];
    const neck: Vec3 = [s * 0.232, 1.6, c * 0.232];
    const swells = 0.045 * Math.sin(u * Math.PI) * (0.35 + 0.65 * Math.abs(c));
    return [lerp(neck[0], rim[0], u) + s * (out + swells), lerp(neck[1], rim[1], u) + out * 0.5 + swells * 0.6, lerp(neck[2], rim[2], u) + c * (out + swells)];
  };
  const row = (u: number, out: number): Vec3[] => Array.from({ length: N }, (_, i) => at((i / N) * TURN, u, out));
  loft(mesh, [row(1.07, -0.035), row(1.09, 0), row(1.02, 0.012)], (_, i) => DARK(i, 1.6), "none");
  loft(mesh, [row(1.02, -0.01), row(1.01, 0.024), row(0.83, 0.024), row(0.82, 0.002)], (r, i) => (r === 1 ? GOLD(i + 20, random(i * 3) > 0.8 ? 0.7 : 1) : WORN(i)), "none");
  loft(mesh, [row(0.83, 0), row(0.55, 0), row(0.26, 0), row(-0.05, 0)], (r, i) => stained(i * 7 + r * 5, BRASS(i + r * 16, 0.95)), "none");
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TURN;
    if (Math.abs(Math.cos(a)) < 0.2) continue;
    bolt(mesh, at(a, 0.92, 0.025), [Math.sin(a), 0.5, Math.cos(a)], 0.024, i * 7);
  }
  for (const z of [1, -1]) {
    bolt(mesh, at(z > 0 ? 0 : Math.PI, 0.92, 0.025), [0, 0.5, z], 0.024, 90);
    for (const s of [1, -1]) bolt(mesh, at(z > 0 ? s * 0.46 : Math.PI - s * 0.46, 0.4, 0), [s * 0.4, 0.45, z], 0.034, 100 + s);
  }
}

function helmet(list: Part[]): void {
  const mesh = bits(list, "helmet");
  loft(mesh, [[1.592, 0.225], [1.598, 0.25], [1.624, 0.256], [1.631, 0.24], [1.642, 0.24], [1.65, 0.256], [1.676, 0.25], [1.684, 0.226]].map(([y, r]) => ring([0, y!, 0], r!, r!, 14)), (r, i) => (r === 3 ? DARK(i, 2) : GOLD(i + r * 14, r === 1 || r === 5 ? 1.05 : 0.75)), "none");
  const rows = [[1.67, 0.222], [1.715, 0.25], [1.79, 0.272], [1.88, 0.277], [1.97, 0.26], [2.05, 0.217], [2.115, 0.155], [2.15, 0.08]] as const;
  loft(mesh, rows.map(([y, r], k) => ring([0, y, 0], r, r * 1.02, 14, (k % 2) * (Math.PI / 14))), (r, i) => {
    const n = random(i * 11 + r * 23);
    return n < 0.12 ? GOLD(i, 1.12) : stained(i * 5 + r * 9, BRASS(i * 3 + r * 14, 0.82 + 0.05 * r), r < 2 ? 0.45 : 0.12);
  });
  // The seam behind, with its rivets.
  const over = (y: number, a: number, out: number): Vec3 => {
    const r = [...rows].reduce((best, [h, w], k) => (h <= y && rows[k + 1] ? lerp(w, rows[k + 1]![1], (y - h) / (rows[k + 1]![0] - h)) : best), 0.222) + out;
    return [Math.sin(a) * r, y, Math.cos(a) * r * 1.02];
  };
  const seam = [1.7, 1.78, 1.87, 1.96, 2.04, 2.1].map((y) => over(y, Math.PI + 0.42, 0.004));
  mesh.wire(seam, 0.011, GOLD(4, 0.9), 4);
  for (const y of [1.74, 1.82, 1.91, 2.0, 2.07]) bolt(mesh, over(y, Math.PI + 0.58, 0), [-0.5, 0.1, -0.85], 0.013, y * 50);

  const front = place([0, 1.862, 0]);
  turned(mesh, front, [[0.176, 0.19], [0.184, 0.262], [0.184, 0.296], [0.168, 0.314], [0.128, 0.318], [0.112, 0.3], [0.112, 0.27]], 12, (r, i) => (r > 3 ? WORN(i, 0.6) : stained(i + r * 3, GOLD(i + r * 12, r === 3 ? 1.14 : r === 2 ? 0.98 : 0.74))));
  // Its hinge, and the nut on the other side.
  mesh.box(0.19, 1.815, 0.272, 0.05, 0.1, 0.045, BRASS(1, 0.8), "");
  for (const y of [1.822, 1.878]) mesh.box(0.195, y, 0.29, 0.058, 0.03, 0.036, GOLD(2, 1.05), "");
  mesh.box(-0.19, 1.842, 0.275, 0.045, 0.045, 0.04, GOLD(3, 0.95), "");
  const [glass, deep] = [bits(list, "helmet", "weak"), front];
  const amber = (light: number, red = 0): Look => { const [r, g, b] = hex("#ffb02e"); return { color: [r * light, g * light * (1 - red), b * light * (1 - red)], skin: Skin.plaster, map: FINE_STROKES }; };
  turned(glass, deep, [[0.113, 0.292], [0.096, 0.316], [0.066, 0.334], [0.03, 0.342]], 12, (r, i) => (r === 0 ? amber(0.42, 0.45) : r === 1 ? amber(0.72, 0.22) : amber(i < 5 && i > 1 ? 1.35 : 1)), "last");

  const grate = (at: Place, r: number, out: number, bars: readonly number[], both: boolean, n: number): void => {
    turned(mesh, at, [[r * 1.1, 0], [r * 1.1, out * 0.72], [r, out], [r * 0.8, out], [r * 0.76, out * 0.7]], 8, (row, i) => (row > 2 ? WORN(i, 0.5) : GOLD(i + row * 8 + n, row === 2 ? 1.1 : 0.78)));
    turned(mesh, at, [[r * 0.78, out * 0.7], [0.001, out * 0.62]], 8, (_, i) => DARK(i));
    for (const k of bars) {
      const long = Math.sqrt(Math.max(0, 0.66 - k * k)) * r;
      mesh.bar(at(k * r, -long, out * 0.92), at(k * r, long, out * 0.92), 0.0085, BRASS(n + k, 1), 4);
      if (both) mesh.bar(at(-long, k * r, out * 0.9), at(long, k * r, out * 0.9), 0.0085, BRASS(n + k, 0.9), 4);
    }
  };
  for (const s of [1, -1]) grate(place([s * 0.238, 1.866, 0], [0, (s * Math.PI) / 2, 0]), 0.112, 0.09, [-0.32, 0.32], true, s * 30);
  grate(place([0, 2.118, 0.03], [-Math.PI / 2 + 0.24, 0, 0]), 0.1, 0.082, [-0.35, 0.35], false, 77);
  // A valve above, two wing nuts below.
  turned(mesh, place([0.172, 2.005, 0.142], [-0.55, 0.85, 0]), [[0.05, -0.02], [0.05, 0.03], [0.04, 0.045]], 7, (r, i) => GOLD(i + 50, r ? 1.1 : 0.85), "last");
  for (const s of [1, -1]) {
    mesh.bar([s * 0.165, 1.722, 0.17], [s * 0.225, 1.722, 0.245], 0.02, BRASS(5), 6);
    knob(mesh, [s * 0.225, 1.725, 0.248], [0.028, 0.036, 0.026], GOLD(6), 6);
    mesh.bar([s * 0.2, 1.752, 0.25], [s * 0.255, 1.752, 0.235], 0.015, GOLD(7, 1.1), 4);
  }
  // Where the air came in.
  const [a, b] = [HOSE[0]!, HOSE[1]!];
  tube(mesh, [mix(a, b, -0.25), mix(a, b, 0.12)], [0.062, 0.062], GOLD(8, 0.8), 6);
  tube(mesh, [mix(a, b, 0.1), mix(a, b, 0.42)], [0.045, 0.042], LEAD(8, 0.9), 7);
}

function hose(list: Part[]): void {
  const mesh = new PaintMesh();
  const line = [mix(HOSE[0]!, HOSE[1]!, 0.3), HOSE[1]!, mix(HOSE[1]!, HOSE[2]!, 0.5), HOSE[2]!, mix(HOSE[2]!, HOSE[3]!, 0.5), HOSE[3]!, mix(HOSE[3]!, HOSE[4]!, 0.5), HOSE[4]!, mix(HOSE[4]!, HOSE[5]!, 0.6)];
  tube(mesh, line, [0.034, 0.036, 0.037, 0.036, 0.034, 0.038, 0.035, 0.034, 0.026], (r, i) => HOSED(i + r * 7, r === 4 && i < 2 ? 0.4 : 1 + 0.25 * (r % 2)), 7);
  const end = HOSE[5]!;
  // Torn: strands of its lining stand out.
  for (const [x, y, z] of [[0.045, 0.035, -0.02], [0.03, -0.045, -0.045], [-0.03, -0.075, 0.0], [0.055, -0.01, -0.05]] as const) tube(mesh, [mix(HOSE[4]!, end, 0.55), end, [end[0] + x, end[1] + y, end[2] + z]], [0.013, 0.012, 0.002], HOSED(x * 99, 1.2), 4);
  list.push({ bone: "hose1", mesh: part(mesh, ([x]) => x < 0.5), bend: ([x]) => ({ bone: "hose2", share: smooth(0.38, 0.5, x) }) }, { bone: "hose2", mesh: part(mesh, ([x]) => x >= 0.5), bend: ([x]) => ({ bone: "hose3", share: smooth(0.55, 0.64, x) }) });
}
/** Those of its triangles whose middle passes. */
function part(mesh: PaintMesh, keep: (middle: Vec3) => boolean): PaintMesh {
  const out = new PaintMesh();
  const { data } = mesh;
  for (let i = 0; i < data.length; i += 42) {
    const [x, y, z] = [0, 1, 2].map((k) => (data[i + k]! + data[i + 14 + k]! + data[i + 28 + k]!) / 3) as unknown as Vec3;
    if (keep([x, y, z])) for (let k = 0; k < 42; k++) out.data.push(data[i + k]!);
  }
  return out;
}

// ---------- The hook and its rope ----------

/** A grappling hook of four prongs, its eye at the origin and its shank down to -y; `point` is what its barbs look like when they are not of steel. */
export function grapnel(iron: PaintMesh, tips: PaintMesh, at: Place, long: number, turn = 0.5, point?: Look): void {
  iron.wire(Array.from({ length: 8 }, (_, i) => at(Math.sin((i / 7) * TURN) * 0.036, 0.02 + Math.cos((i / 7) * TURN) * 0.036, 0)), 0.011, RUST(1), 4);
  tube(iron, [at(0, 0, 0), at(0, -long * 0.5, 0), at(0, -long, 0)], [0.019, 0.022, 0.03], (r, i) => (random(i + r * 5) > 0.5 ? RUST(i + r) : IRON(i + r)), 6);
  knob(iron, at(0, -long, 0), [0.042, 0.036, 0.042], IRON(5), 6);
  for (let n = 0; n < 4; n++) {
    const a = turn + (n / 4) * TURN;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const p = (r: number, y: number, side = 0): Vec3 => at(c * r - s * side, -long + y, s * r + c * side);
    tube(iron, [p(0.01, -0.004), p(0.1, -0.012), p(0.186, 0.035), p(0.232, 0.12), p(0.238, 0.19)], [0.026, 0.025, 0.021, 0.017, 0.013], (r, i) => (random(n * 9 + i + r * 3) > 0.7 ? RUST(i) : STEEL(n * 7 + r + i, 0.72 + 0.1 * r)), 5);
    // The fluke: a barb with its point outwards.
    const [tip, back, out] = [p(0.243, 0.285), p(0.192, 0.15), p(0.292, 0.155)];
    for (const side of [1, -1] as const) {
      const [u, w, m] = [side > 0 ? back : out, side > 0 ? out : back, p(0.24, 0.17, side * 0.017)];
      facet(tips, u, m, tip, point ?? STEEL(n + 3, 1.15));
      facet(tips, m, w, tip, point ?? STEEL(n + 4, 0.95));
      facet(tips, w, m, u, STEEL(n + 5, 0.7));
    }
  }
}
/** A stretch of rope, light and dark in turn as its strands go round. */
export function rope(mesh: PaintMesh, line: readonly Vec3[], r: number, sides = 5, glow = 0): void {
  tube(mesh, line, line.map(() => r), (k, i) => ({ ...((k + i) % 3 === 0 ? HEMP(k + i) : ROPE(k * 3 + i)), ...(glow && { glow }) }), sides);
}

function gear(list: Part[]): void {
  const [iron, tips] = [bits(list, "hook"), bits(list, "hook", "threat")];
  const long = Math.hypot(...[0, 1, 2].map((k) => CROWN[k]! - EYE[k]!));
  const down = norm([CROWN[0] - EYE[0], CROWN[1] - EYE[1], CROWN[2] - EYE[2]]);
  const x = norm(cross([0, 0, 1], down));
  const z = cross(x, [-down[0], -down[1], -down[2]]);
  grapnel(iron, tips, (a, b, c) => [0, 1, 2].map((k) => EYE[k]! + x[k]! * a - down[k]! * b + z[k]! * c) as unknown as Vec3, long, 0.5, T.ember);
  const coil = bits(list, "coil");
  for (const [n, [cx, w, h, z0]] of ([[-0.545, 0.082, 0.152, 0.13], [-0.522, 0.066, 0.128, 0.155], [-0.56, 0.064, 0.112, 0.1]] as const).entries()) {
    rope(coil, Array.from({ length: 13 }, (_, i): Vec3 => { const a = (i / 12) * TURN; return [cx + Math.sin(a) * w, 0.74 - h + Math.cos(a) * h, z0 + 0.012 * Math.sin(a + n)]; }), 0.0125, 4);
  }
  rope(coil, [[-0.5, 0.8, 0.11], [-0.462, 0.74, 0.13], [-0.452, 0.62, 0.135], [-0.456, 0.48, 0.13], [-0.45, 0.35, 0.128]], 0.012);
  rope(coil, [EYE, [-0.462, 0.9, 0.05], [-0.44, 0.84, 0.085], [-0.478, 0.77, 0.12]], 0.012);
  const line = bits(list, "line");
  rope(line, [[GRIP[0], GRIP[1], GRIP[2]], [GRIP[0], GRIP[1] + LINE, GRIP[2]]], 0.013);
}

// ---------- What has grown on him ----------

/** A lump of wet moss: a crooked crown with a leaf hanging out at every other corner. */
function tuft(mesh: PaintMesh, [x, y, z]: Vec3, r: number, n: number): void {
  const rim = Array.from({ length: 6 }, (_, i): Vec3 => {
    const a = (i / 6) * TURN + n;
    const out = r * (i % 2 ? 0.82 : 1.45 + 0.4 * random(n + i));
    return [x + Math.sin(a) * out, y - r * (i % 2 ? 0.1 : 0.75 + 0.4 * random(n + i * 3)), z + Math.cos(a) * out];
  });
  const [top, low]: [Vec3, Vec3] = [[x + r * 0.2, y + r * 0.8, z], [x, y - r * 0.8, z]];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 6]!;
    facet(mesh, p, q, top, WEED(n + i, 0.75 + 0.6 * random(n + i * 7)));
    facet(mesh, q, p, low, WEED(n + i, 0.5));
  });
}
function moss(mesh: PaintMesh, from: Vec3, to: Vec3, count: number, size: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    const p = mix(from, to, i / Math.max(1, count - 1));
    const r = size * (0.55 + 0.5 * random(seed + i));
    tuft(mesh, [p[0] + (random(seed + i * 3) - 0.5) * size, p[1] + (random(seed + i * 5) - 0.6) * size, p[2] + (random(seed + i * 7) - 0.5) * size * 1.6], r, seed + i * 13);
  }
}
/** What hangs down from it. */
function drips(mesh: PaintMesh, at: Vec3, long: number, n: number): void {
  tube(mesh, [at, [at[0] + 0.006, at[1] - long * 0.5, at[2] + 0.004], [at[0] - 0.004, at[1] - long, at[2] + 0.002]], [0.016, 0.013, 0.003], WEED(n, 0.8), 4);
}
function blade(mesh: PaintMesh, from: Vec3, to: Vec3, wide: number, bends: number, n: number): void {
  const steps = 4;
  const rows = Array.from({ length: steps + 1 }, (_, i): [Vec3, Vec3, Vec3] => {
    const k = i / steps;
    const p = mix(from, to, k);
    const x = p[0] + bends * Math.sin(k * 5.2 + n);
    const w = wide * (i === steps ? 0.03 : 1 - 0.55 * k + 0.25 * (i % 2));
    return [[x - w, p[1], p[2] - 0.4 * w], [x, p[1], p[2] + 0.55 * w], [x + w, p[1], p[2] - 0.4 * w]];
  });
  for (let i = 0; i < steps; i++) {
    const [[a, b, c], [d, e, f]] = [rows[i]!, rows[i + 1]!];
    for (const [p, q, s, light] of [[a, b, e, 1.15], [a, e, d, 1.1], [b, c, f, 0.8], [b, f, e, 0.8], [a, d, c, 0.6], [d, f, c, 0.6]] as const) facet(mesh, p, q, s, KELP(n + i, light * (0.9 + 0.12 * i)));
  }
}
function barnacle(mesh: PaintMesh, p: Vec3, out: Vec3, r: number, n: number): void {
  const z = norm(out);
  const q: Vec3 = [p[0] + z[0] * r * 1.25, p[1] + z[1] * r * 1.25, p[2] + z[2] * r * 1.25];
  tube(mesh, [p, q], [r, r * 0.66], (_, i) => SHELL(n + i, 0.75 + 0.35 * random(n + i * 3)), 6);
  tube(mesh, [mix(p, q, 0.9), mix(p, q, 1.04)], [r * 0.42, r * 0.38], DARK(n, 1.5), 4);
}
function growth(list: Part[]): void {
  const [chest, head] = [bits(list, "chest"), bits(list, "helmet")];
  const [left, right, top] = [bits(list, "weedL"), bits(list, "weedR"), bits(list, "weedT")];
  moss(chest, [-0.24, 1.6, 0.13], [-0.49, 1.49, 0.06], 8, 0.052, 1);
  moss(chest, [-0.27, 1.585, -0.1], [-0.47, 1.5, -0.08], 5, 0.05, 21);
  moss(chest, [0.25, 1.6, 0.13], [0.46, 1.5, 0.07], 7, 0.05, 41);
  moss(chest, [0.27, 1.585, -0.1], [0.42, 1.52, -0.12], 5, 0.052, 61);
  moss(chest, [0.12, 1.5, -0.31], [0.2, 1.38, -0.33], 4, 0.036, 71);
  for (const [x, y, z, l] of [[-0.47, 1.49, 0.1, 0.08], [-0.41, 1.5, 0.14, 0.06], [0.46, 1.49, 0.09, 0.07], [0.36, 1.53, 0.16, 0.06], [0.16, 1.37, -0.34, 0.1]] as const) drips(chest, [x, y, z], l, x * 50);
  for (const [x, y, z, r, n] of [[-0.375, 1.615, 0.14, 0.03, 1], [-0.43, 1.565, 0.13, 0.024, 2], [-0.475, 1.545, 0.1, 0.022, 3], [-0.42, 1.61, -0.05, 0.028, 4], [0.38, 1.59, 0.12, 0.022, 5], [0.43, 1.56, -0.03, 0.024, 6]] as const) barnacle(chest, [x, y, z], [x * 0.9, 0.65, z > 0 ? 0.75 : -0.6], r, n * 11);
  tube(chest, [[-0.44, 1.58, 0.06], [-0.465, 1.65, 0.08]], [0.034, 0.015], SHELL(77, 0.65), 5);
  blade(right, [-0.36, 1.56, 0.03], [-0.462, 1.93, 0.02], 0.026, 0.02, 1);
  blade(right, [-0.33, 1.57, 0.05], [-0.366, 1.88, 0.06], 0.024, -0.014, 4);
  blade(right, [-0.41, 1.54, 0.0], [-0.493, 1.775, -0.03], 0.024, 0.012, 2);
  blade(right, [-0.29, 1.58, -0.05], [-0.31, 1.78, -0.08], 0.022, 0.012, 6);
  blade(left, [0.33, 1.57, 0.03], [0.368, 1.87, 0.02], 0.024, 0.014, 3);
  blade(left, [0.29, 1.58, -0.03], [0.3, 1.74, -0.06], 0.022, -0.012, 5);
  blade(left, [0.39, 1.55, -0.02], [0.415, 1.7, -0.05], 0.022, 0.012, 8);
  tube(left, [[0.38, 1.56, 0.04], [0.43, 1.585, 0.03], [0.475, 1.62, 0.01]], [0.009, 0.008, 0.003], RUST(3), 4);
  moss(head, [0.12, 2.09, 0.1], [0.262, 1.96, 0.04], 6, 0.04, 81);
  moss(head, [0.14, 2.09, -0.04], [0.25, 1.99, -0.1], 5, 0.04, 91);
  for (const [x, y, z, l] of [[0.27, 1.95, 0.05, 0.08], [0.235, 1.99, 0.13, 0.05], [0.262, 1.97, -0.09, 0.09]] as const) drips(head, [x, y, z], l, x * 70);
  for (const [x, y, z, r, n] of [[0.155, 2.09, 0.11, 0.024, 7], [0.2, 2.07, 0.1, 0.026, 8], [0.245, 2.035, 0.08, 0.022, 9], [0.2, 2.075, -0.09, 0.024, 10], [0.25, 2.02, -0.04, 0.022, 12]] as const) barnacle(head, [x, y, z], [x, 0.7 * (y - 1.7), z], r, n * 11);
  blade(top, [0.19, 2.08, 0.03], [0.19, 2.3, 0.02], 0.024, 0.014, 3);
  blade(top, [0.17, 2.09, 0.0], [0.132, 2.2, 0], 0.018, 0.008, 1);
  blade(top, [0.21, 2.07, 0.02], [0.238, 2.2, 0.03], 0.018, -0.008, 5);
}

export function diverParts(): Part[] {
  const list: Part[] = [];
  suit(list);
  plate(list);
  helmet(list);
  hose(list);
  gear(list);
  growth(list);
  return list;
}
