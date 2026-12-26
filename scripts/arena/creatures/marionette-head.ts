import { blend, hex, type Look, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { along, minus } from "./marionette-bones";
import { cracks } from "./marionette-cracks";
import { C, CHINA, dice, type Flat, glazed, line, limb, patch, type Row, share, soften, surfaceOf, tone, WORLD } from "./marionette-forms";
import { facet, lerp, loft, type Part } from "./rig";

/** The Marionette's head: a porcelain face over wood, broken open above its right eye, with the jaw of a talking doll. */

const SKULL = [
  [3.39, 0.04, 0.33, 0.28], [3.42, 0.09, 0.362, 0.255], [3.46, 0.13, 0.377, 0.19], [3.5, 0.155, 0.385, 0.12], [3.53, 0.168, 0.385, 0.0], [3.6, 0.187, 0.385, -0.077],
  [3.68, 0.203, 0.375, -0.118], [3.75, 0.208, 0.39, -0.125], [3.8, 0.207, 0.39, -0.12], [3.86, 0.195, 0.37, -0.1], [3.905, 0.173, 0.34, -0.074], [3.95, 0.135, 0.3, -0.035], [3.982, 0.08, 0.235, 0.025], [4, 0.012, 0.145, 0.12],
] as const;
/** Heights of the rings and turns of the columns, close together where the face is. */
const UPS = [3.39, 3.425, 3.46, 3.493, 3.512, 3.532, 3.556, 3.582, 3.62, 3.655, 3.682, 3.71, 3.74, 3.785, 3.825, 3.865, 3.905, 3.945, 3.98, 4];
const HALF = [0, 8, 16, 25, 36, 50, 70, 98, 135];
const TURNS = [...HALF, 180, ...HALF.slice(1).reverse().map((a) => 360 - a)];

const near = (d: number, wide: number): number => Math.exp(-((d / wide) ** 2));
/** How far the face stands out from a plain egg: brow, sockets, nose, cheekbones, lips. */
function carved(x: number, y: number): number {
  const a = Math.abs(x);
  const nose = near(x, lerp(0.017, 0.027, share(3.68, 3.58, y))) * (y > 3.582 ? lerp(0.047, 0.012, share(3.582, 3.72, y)) : 0.047 * share(3.552, 3.582, y));
  return nose - 0.03 * near(a - 0.096, 0.044) * near(y - 3.688, 0.026) + 0.012 * near(a - 0.09, 0.07) * near(y - 3.742, 0.02) + 0.012 * near(a - 0.115, 0.04) * near(y - 3.622, 0.028)
    - 0.016 * near(a - 0.118, 0.035) * near(y - 3.54, 0.034) + 0.012 * near(x, 0.05) * near(y - 3.512, 0.018) - 0.006 * near(x, 0.05) * near(y - 3.54, 0.01);
}
/** The shadows that are painted on: smoky sockets, rouge on the cheeks, cold behind the ears. */
function made([x, y, z]: Vec3, c: Rgb): Rgb {
  const a = Math.abs(x);
  if (z < 0.12) return blend(c, C.shade, 0.35);
  const smoke = Math.min(0.8, 0.95 * near(a - 0.098, 0.052) * near(y - 3.693, 0.026));
  const rouge = 0.55 * near(a - 0.125, 0.036) * near(y - 3.603, 0.03);
  const under = 0.4 * near(a - 0.13, 0.04) * near(y - 3.53, 0.03) + 0.45 * near(x, 0.035) * near(y - 3.55, 0.01) + 0.7 * near(a - 0.033, 0.013) * near(y - 3.62, 0.045);
  const beside = 0.4 * near(a - 0.031, 0.011) * near(y - 3.615, 0.045);
  return blend(blend(blend(c, C.rose, rouge), C.shade, Math.min(1, under)), C.hollow, Math.max(smoke, beside));
}

export function head(): Part[] {
  const power = (v: number, k: number): number => Math.sign(v) * Math.abs(v) ** k;
  const rings = UPS.map((y, r) => {
    const n = Math.min(SKULL.length - 2, SKULL.findIndex(([, ], i) => y <= SKULL[Math.min(i + 1, SKULL.length - 1)]![0]));
    const [w, front, back] = [1, 2, 3].map((c) => lerp(SKULL[n]![c]!, SKULL[n + 1]![c]!, share(SKULL[n]![0], SKULL[n + 1]![0], y))) as [number, number, number];
    return TURNS.map((turn, i): Vec3 => {
      // Every other ring is turned by half a facet, so that what breaks out of it breaks out jagged.
      const next = TURNS[i + 1] ?? 360;
      const a = ((r > 13 && r % 2 ? (turn + next) / 2 : turn) * Math.PI) / 180;
      const mid = (front + back) / 2;
      const x = power(Math.sin(a), 0.92) * w;
      return [x, y, mid + power(Math.cos(a), 0.85) * (front - mid) + (Math.cos(a) > 0.3 ? carved(x, y) : 0)];
    });
  });
  const [solid, skull, inner, hole, thick] = [new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh(), new PaintMesh()];
  loft(solid, rings, CHINA);
  const on = surfaceOf(solid);
  const { data } = solid;
  const out: Vec3[][] = [];
  for (let t = 0; t < data.length / 42; t++) {
    const [a, b, c] = [0, 14, 28].map((o): Vec3 => [data[t * 42 + o]!, data[t * 42 + o + 1]!, data[t * 42 + o + 2]!]) as [Vec3, Vec3, Vec3];
    const m: Vec3 = [0, 1, 2].map((k) => (a[k]! + b[k]! + c[k]!) / 3) as unknown as Vec3;
    if (((m[0] + 0.09) / 0.165) ** 2 + ((m[1] - 3.862) / 0.118) ** 2 < 1 && m[2] > 0.12) {
      out.push([a, b, c]);
      continue;
    }
    // Where the glaze has come off at the temple, and in the slots beside the jaw, the wood shows.
    if (m[0] < -0.13 && m[1] > 3.7 && m[1] < 3.9 && m[2] < 0.24 && m[2] > 0) facet(inner, a, b, c, { color: scale(C.wood, 0.6 + dice(t, 1, 4) * 0.5) });
    else if (Math.abs(m[0]) < 0.088 && m[1] < 3.503 && m[2] > 0.25) facet(inner, a, b, c, { color: C.dark });
    else facet(skull, a, b, c, CHINA);
  }
  soften(tone(tone(skull, glazed), made), 75);
  // The broken edge: a band of bare porcelain as thick as a plate, wood behind it, and the light behind that.
  const deep = ([x, y, z]: Vec3, k: number): Vec3 => along([x, y, z], norm(minus([-0.03, 3.8, 0.12], [x, y, z])), k);
  const key = (p: Vec3): string => p.map((v) => Math.round(v * 1e4)).join();
  const edges = new Map<string, readonly [Vec3, Vec3]>(out.flatMap((tri) => tri.map((p, i) => [`${key(p)}|${key(tri[(i + 1) % 3]!)}`, [p, tri[(i + 1) % 3]!]] as const)));
  const lip = new Set<string>();
  const [china, timber] = [0.026, 0.062];
  let n = 0;
  for (const [name, [p, q]] of edges) {
    if (edges.has(name.split("|").reverse().join("|"))) continue;
    lip.add(key(p)).add(key(q));
    n++;
    const bare: Look = { color: scale(C.shade, 1.25) };
    const bark: Look = { color: n % 2 ? C.grain : scale(C.wood, 0.75) };
    // It gets narrower as it goes in, so that both bands are seen from the front.
    const narrow = (v: Vec3, k: number): Vec3 => {
      const [x, y, z] = deep(v, k);
      return [lerp(x, -0.09, k * 2.6), lerp(y, 3.862, k * 2.6), z];
    };
    facet(thick, p, q, narrow(q, china), bare);
    facet(thick, p, narrow(q, china), narrow(p, china), bare);
    facet(thick, narrow(p, china), narrow(q, china), narrow(q, timber), bark);
    facet(thick, narrow(p, china), narrow(q, timber), narrow(p, timber), bark);
    // Splinters that stand into the light.
    if (n % 3 === 0) facet(thick, narrow(p, china * 1.2), narrow(q, china * 1.2), narrow([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], timber * 2.1), { color: C.wood });
  }
  out.forEach((tri, t) => {
    const [a, b, c] = tri.map((p) => deep(p, lip.has(key(p)) ? timber : 0.045)) as [Vec3, Vec3, Vec3];
    facet(hole, a, b, c, { color: tri.some((p) => lip.has(key(p))) ? blend(C.amber, C.ember, dice(t, 2, 1) * 0.3) : C.core });
  });

  const [marks, eyes] = [new PaintMesh(), new PaintMesh()];
  /** A crack: a dark groove with a chipped edge below it that catches the light. */
  const groove = (points: readonly Flat[], wide = 0.0056): void => {
    line(marks, on, points.map(([x, y]): Flat => [x + 0.0045, y - 0.0045]), wide * 1.05, 0.004, { color: hex("#ffffff") });
    line(marks, on, points, wide, 0.007, { color: C.crack });
  };
  for (const w of [1, -1]) {
    const round = (list: readonly Flat[]): Flat[] => (w > 0 ? [...list] : list.map(([x, y]): Flat => [-x, y]).reverse());
    const run = (list: readonly Flat[]): Flat[] => list.map(([x, y]) => [w * x, y]);
    // Narrowed eyes: the lid lies straight across them and falls towards the nose.
    patch(marks, on, round([[0.044, 3.671], [0.07, 3.659], [0.104, 3.655], [0.138, 3.665], [0.162, 3.69], [0.128, 3.695], [0.085, 3.687]]), 0.008, { color: C.dark });
    patch(eyes, on, round([[0.082, 3.67], [0.1, 3.662], [0.118, 3.67], [0.117, 3.688], [0.101, 3.69], [0.084, 3.684]]), 0.013, { color: C.ember });
    line(marks, on, run([[0.036, 3.671], [0.08, 3.689], [0.128, 3.699], [0.176, 3.7]]), 0.0075, 0.016, { color: C.crack });
    line(marks, on, run([[0.03, 3.712], [0.07, 3.744], [0.12, 3.758], [0.172, 3.738]]), 0.0062, 0.006, { color: C.hollow });
    line(marks, on, run([[0.052, 3.7], [0.1, 3.72], [0.15, 3.716]]), 0.0035, 0.006, { color: C.hollow });
    patch(marks, on, round([[0.008, 3.561], [0.024, 3.563], [0.027, 3.57], [0.014, 3.57]]), 0.005, { color: C.hollow });
  }
  // Thin lips, painted long ago.
  patch(marks, on, [[-0.074, 3.503], [0, 3.496], [0.074, 3.503], [0.03, 3.521], [0, 3.514], [-0.03, 3.521]], 0.007, { color: C.lip });
  line(marks, on, [[-0.09, 3.51], [-0.05, 3.501], [0, 3.496], [0.05, 3.501], [0.09, 3.51]], 0.0045, 0.011, { color: C.crack });
  for (const crack of [
    [[0.06, 3.893], [0.095, 3.88], [0.13, 3.886], [0.172, 3.852]], [[0.058, 3.9], [0.048, 3.935], [0.056, 3.968]], [[0.075, 3.885], [0.076, 3.835], [0.092, 3.79], [0.1, 3.765]],
    [[-0.045, 3.772], [-0.066, 3.745], [-0.046, 3.724], [-0.012, 3.73]], [[-0.1, 3.654], [-0.1, 3.622], [-0.128, 3.6]], [[-0.128, 3.588], [-0.1, 3.56], [-0.088, 3.512]], [[0.104, 3.653], [0.114, 3.614], [0.126, 3.578], [0.1, 3.53]], [[0.126, 3.578], [0.152, 3.612]],
  ] as const) groove(crack);
  patch(marks, on, [[-0.152, 3.606], [-0.14, 3.578], [-0.128, 3.55], [-0.118, 3.592], [-0.135, 3.6]], 0.008, { color: C.crack });
  // What breaks open later: out of the hole down past the nose to the jaw; and with the last part all over the face.
  const later = cracks(on, [
    { way: [[0.06, 3.84], [0.03, 3.785], [0.052, 3.735], [0.03, 3.69], [0.052, 3.63], [0.04, 3.575], [0.085, 3.525], [0.07, 3.47]], wide: 0.0085, opens: [0.15, 0.85] },
    { way: [[-0.14, 3.8], [-0.172, 3.745], [-0.155, 3.69], [-0.172, 3.63], [-0.14, 3.56]], wide: 0.0075, opens: [0.4, 0.9] },
    { way: [[0.052, 3.735], [0.03, 3.69], [0.052, 3.63], [0.04, 3.575], [0.085, 3.525], [0.075, 3.47]], wide: 0.0115, opens: [1.1, 1.5] },
    { way: [[0.07, 3.87], [0.115, 3.835], [0.125, 3.78], [0.165, 3.75], [0.175, 3.69]], wide: 0.0085, opens: [1.15, 1.6] },
    { way: [[0.052, 3.625], [0.1, 3.612], [0.125, 3.575], [0.165, 3.58]], wide: 0.0075, opens: [1.4, 1.75] },
    { way: [[-0.045, 3.775], [-0.03, 3.72], [-0.055, 3.65], [-0.04, 3.6], [-0.09, 3.545], [-0.1, 3.47]], wide: 0.0085, opens: [1.3, 1.85] },
  ], 0.012);
  const ears = new PaintMesh();
  for (const w of [1, -1]) limb(ears, WORLD, [[3.585, w * 0.198, 0.075, 0.012, 0.025], [3.63, w * 0.21, 0.065, 0.018, 0.04], [3.69, w * 0.217, 0.06, 0.018, 0.045], [3.73, w * 0.21, 0.065, 0.012, 0.03]] satisfies Row[], { color: scale(C.shade, 1.35) }, { sides: 5 });

  const jaw = new PaintMesh();
  loft(jaw, [3.385, 3.41, 3.45, 3.49].map((y, r) => {
    const [w, z] = [[0.05, 0.064, 0.072, 0.074][r]!, (x: number): number => (r ? on(x * 0.95, Math.max(3.4, y)) : 0.335) + 0.012];
    return [[0, z(0) + (r === 1 ? 0.01 : 0)], [w * 0.55, z(w * 0.55)], [w, z(w) - 0.006], [w, 0.27], [-w, 0.27], [-w, z(w) - 0.006], [-w * 0.55, z(w * 0.55)]].map(([x, d]): Vec3 => [x!, y, d!]);
  }), CHINA);
  const jawOn = surfaceOf(jaw);
  soften(tone(jaw, ([x, y, z], c) => blend(c, C.shade, z < 0.3 ? 0.8 : 0.45 * near(y - 3.462, 0.008) + 0.25 * near(Math.abs(x) - 0.07, 0.015))));
  const mouth = new PaintMesh();
  patch(mouth, jawOn, [[-0.045, 3.475], [0, 3.467], [0.045, 3.475], [0.062, 3.488], [-0.062, 3.488]], 0.005, { color: C.lip });
  line(mouth, jawOn, [[0.02, 3.462], [0.028, 3.44], [0.02, 3.415]], 0.0055, 0.005, { color: C.crack });
  return [
    { bone: "head", mesh: skull }, { bone: "head", mesh: inner }, { bone: "head", mesh: thick }, { bone: "head", mesh: marks }, { bone: "head", mesh: soften(ears, 80) },
    { bone: "head", lit: "weak", mesh: hole }, { bone: "head", lit: "threat", mesh: eyes }, { bone: "head", lit: "crack", mesh: later }, { bone: "jaw", mesh: jaw }, { bone: "jaw", mesh: mouth },
  ];
}
