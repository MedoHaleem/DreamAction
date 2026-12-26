import { blend, FINE_STROKES, hex, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, loft, type Part, smooth } from "../../arena/creatures/rig";
import { ELBOW, lashAt, lashNames, polar, ROOT, trailAt, trails, WICK, WRIST } from "./wellwalker-rig";
import { mix, paint, SIDES, TURN } from "./terror-kit";
import { dice } from "./wellwalker-stone";
import { twine } from "./wellwalker-twine";

/** All that is rope: what drags it, what it strikes with, and the arm that has wound itself out of them; and the lantern in its hand. */

const [LIGHT, DARK, WET, WET_DARK] = [hex("#94794f"), hex("#33251a"), hex("#6f5a3e"), hex("#241b13")];
const [GLOWN, GLOWN_DARK] = [hex("#ab824c"), hex("#432c18")];
/** Black out of the shaft, dry over the rim, wet where it drags over the ground. */
const wetness = (y: number, r: number): number => Math.max(smooth(0.4, 0.04, y), r < 0.95 ? smooth(0.95, 0.4, y) : 0);
const tones = (_: number, p: Vec3): readonly [Rgb, Rgb] => {
  const [r, wet] = [Math.hypot(p[0], p[2]), wetness(p[1], Math.hypot(p[0], p[2]))];
  const deep = r < 0.92 ? 1 - 0.85 * smooth(0.85, 0.25, p[1]) : 1;
  return [scale(blend(LIGHT, WET, wet), deep), scale(blend(DARK, WET_DARK, wet), deep)];
};

export function ropes(list: Part[]): void {
  for (const [n, trail] of trails.entries()) {
    const { a, s } = trail;
    // `aside` runs round the collar.
    const at = (r: number, y: number, aside: number, thick: number): number[] => { const [x, , z] = polar(a, r, 0); return [x + Math.cos(a) * aside * s, y, z - Math.sin(a) * aside * s, thick]; };
    const bow = n % 2 ? 1 : -1;
    const [over, wall, foot, run, end] = trailAt(trail).map(([x, y, z]) => [Math.hypot(x, z), y] as const) as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]];
    const line = [
      at(0.6, 0.3, 0.12, 0.036), at(0.79, 0.62, 0.05, 0.042), at(0.87, 0.9, 0.01, 0.045), at(...over, 0, 0.047), at(1.2, 0.965, 0, 0.047), at(1.262, 0.84, 0.004 * bow, 0.046), at(1.262, 0.64, 0.028 * bow, 0.046),
      at(...wall, 0, 0.045), at(1.252, 0.24, -0.024 * bow, 0.045), at(...foot, 0, 0.044), at(1.45, 0.045, 0.085 * bow, 0.042), at(1.56, 0.075, 0.06 * bow, 0.04),
      at(...run, 0, 0.037), at(1.73, 0.038, -0.075 * bow, 0.033), at(1.84, 0.034, -0.045 * bow, 0.026), at(...end, 0, 0.015), at(2.03, 0.014, 0.01 * bow, 0.004),
    ];
    twine(list, trail.names[0]!, line, [LIGHT, DARK], { gap: [0.24, 0.1, 0.085, 0.082, 0.075, 0.08, 0.1], lay: 1.05, tone: tones, on: trail.names.map((bone, i) => ({ bone, point: [3, 7, 9, 12, 15][i]! })) });
  }
  for (const s of SIDES) {
    const nodes = lashAt(s);
    const thick = [0.046, 0.05, 0.052, 0.052, 0.05, 0.047, 0.041, 0.02];
    const line = nodes.map((p, i) => [...p, thick[i]!]);
    line.push([...mix(nodes[6]!, nodes[7]!, 1.16), 0.005]);
    // Over the edge of the stone, not through it.
    line.splice(6, 0, [...polar(s * 0.19, 1.225, 0.955), 0.046], [...polar(s * 0.18, 1.262, 0.83), 0.044]);
    twine(list, lashNames(s)[0]!, line, [LIGHT, DARK], { gap: [0.26, 0.2, 0.2, 0.17, 0.12, 0.1, 0.09], lay: 1.1, tone(along, p) {
        // These two come up out of the water: darker than those that are dragged over dry stone.
        const [light, dark] = tones(along, [p[0], Math.max(p[1], 0.62), p[2]]);
        return [blend(light, DARK, 0.42), dark];
      }, on: lashNames(s).map((bone, i) => ({ bone, point: i > 5 ? i + 2 : i })) });
  }
}

/** The middle of the arm from the dark up to its wrist, and how thick it is wound there. */
const SPINE: readonly (readonly number[])[] = [[0.2, 0.12, -0.36, 0.05], [...ROOT, 0.055], [0.5, 0.88, -0.55, 0.036], [...ELBOW, 0.056], [0.5, 1.62, -0.45, 0.058], [0.3, 1.83, -0.34, 0.036], [...WRIST, 0.022]];
/** How much of a point above or below a joint goes with the bone beyond it. */
const share = (p: Vec3, from: number, to: number): number => smooth(from, to, p[1]);

export function arm(list: Part[]): void {
  const warm = (along: number, p: Vec3): readonly [Rgb, Rgb] => {
    // The lantern has dried and browned the side that it hangs on.
    const near = smooth(1.05, 0.35, Math.hypot(p[0], p[1] - 1.35, p[2]));
    const deep = 1 - 0.8 * smooth(0.95, 0.3, p[1]);
    return [scale(blend(LIGHT, GLOWN, near), deep), scale(blend(DARK, GLOWN_DARK, near), deep * (0.95 + 0.1 * along))];
  };
  const wound = (turns: number, start: number, r: number, wide: number, tail = 1): number[][] => Array.from({ length: 15 }, (_, i) => {
    const at = (i / 14) * (SPINE.length - 1) * tail;
    const j = Math.min(SPINE.length - 2, Math.floor(at));
    const p = SPINE[j]!.map((v, k) => lerp(v, SPINE[j + 1]![k]!, at - j));
    const a = start + (i / 14) * turns * TURN;
    return [p[0]! + Math.cos(a) * p[3]! * wide, p[1]! + Math.sin(a) * p[3]! * 0.35, p[2]! + Math.sin(a) * p[3]! * wide, r * (1.1 - 0.22 * (i / 14))];
  });
  const from = list.length;
  for (const [k, r] of [[0, 0.056], [1, 0.05], [2, 0.034]] as const) twine(list, "arm", wound(1.9, (k / 3) * TURN + 0.4, r, 1.05), [LIGHT, DARK], { gap: 0.135, lay: 1.1, tone: warm });
  // The loop it has let slip, and three roots that never found the wall.
  twine(list, "fore", [[0.2, 1.86, -0.27, 0.026], [0.2, 1.66, -0.2, 0.028], [0.24, 1.42, -0.17, 0.028], [0.35, 1.3, -0.23, 0.028], [0.47, 1.36, -0.36, 0.028], [0.52, 1.5, -0.46, 0.026]], [LIGHT, DARK], { gap: 0.13, strands: 2, lay: 1.2, tone: warm });
  for (const [x, y, long, lean] of [[0.5, 1.0, 0.34, -0.14], [0.47, 0.95, 0.46, -0.02], [0.53, 1.05, 0.26, 0.09]] as const) twine(list, "arm", [[x, y, -0.5, 0.022], [x + lean * 0.5, y - long * 0.35, -0.41, 0.017], [x + lean * 0.7, y - long * 0.7, -0.4, 0.012], [x + lean * 1.2, y - long, -0.36, 0.003]], [GLOWN, GLOWN_DARK], { gap: 0.13, strands: 2, tone: warm });
  // Bent softly at elbow and wrist: each piece is cut there, and follows both bones around the cut.
  const whole = list.splice(from);
  for (const part of whole) {
    const [upper, lower] = [new PaintMesh(), new PaintMesh()];
    const { data } = part.mesh;
    for (let i = 0; i < data.length; i += 42) (part.bone === "arm" && data[i + 1]! + data[i + 15]! + data[i + 29]! < ELBOW[1] * 3 ? upper : lower).data.push(...data.slice(i, i + 42));
    if (upper.data.length) list.push({ bone: "arm", lit: "plain", mesh: upper, bend: (p) => ({ bone: "fore", share: share(p, ELBOW[1] - 0.24, ELBOW[1] + 0.24) }) });
    if (lower.data.length) list.push({ bone: "fore", lit: "plain", mesh: lower, bend: (p) => (p[1] < ELBOW[1] + 0.24 ? { bone: "arm", share: 1 - share(p, ELBOW[1] - 0.24, ELBOW[1] + 0.24) } : { bone: "fist", share: smooth(0.42, 0.12, Math.hypot(p[0], p[2])) }) });
  }
  fist(list);
}

/** A fist of rope: four fingers over the bail, a knuckle each, and the thumb below. */
function fist(list: Part[]): void {
  const tone = (along: number): readonly [Rgb, Rgb] => [blend(GLOWN, hex("#b3976a"), 0.5 + 0.3 * along), GLOWN_DARK];
  const start = list.length;
  twine(list, "fist", [[0.13, 1.875, -0.25, 0.05], [0.08, 1.908, -0.17, 0.062], [0.035, 1.915, -0.1, 0.078], [0, 1.905, -0.045, 0.07]], [LIGHT, DARK], { gap: 0.06, strands: 4, lay: 0.5, tone, ends: [true, true] });
  for (const [i, x] of [-0.078, -0.027, 0.026, 0.076].entries()) {
    const [r, high] = [[0.026, 0.029, 0.029, 0.025][i]!, [-0.012, 0.004, 0.002, -0.01][i]!];
    twine(list, "fist", [[x * 0.72, 1.905 + high, -0.075, r * 0.9], [x, 1.93 + high, -0.012, r], [x * 1.05, 1.9 + high, 0.052, r * 1.05], [x * 1.05, 1.835 + high * 2, 0.062, r], [x * 0.96, 1.795, 0.018, r * 0.86], [x * 0.9, 1.8, -0.022, r * 0.5]], [LIGHT, DARK], { gap: 0.066, strands: 2, lay: 0.9, tone });
  }
  twine(list, "fist", [[0.1, 1.885, -0.15, 0.036], [0.125, 1.82, -0.085, 0.034], [0.085, 1.775, -0.02, 0.03], [0.015, 1.765, 0.02, 0.022], [-0.03, 1.768, 0.035, 0.012]], [LIGHT, DARK], { gap: 0.06, strands: 2, lay: 0.9, tone });
  const mesh = new PaintMesh();
  for (const part of list.splice(start)) mesh.take(part.mesh);
  list.push({ bone: "fist", mesh, lit: "plain" });
}

const IRON = { dark: hex("#211a19"), mid: hex("#3c2e28"), light: hex("#8f7763"), rust: hex("#65381f") };
const iron = (color: Rgb) => ({ color, skin: Skin.plaster, map: FINE_STROKES });

export function lantern(list: Part[]): void {
  const body = new PaintMesh();
  list.push({ bone: "lantern", mesh: body, lit: "plain" });
  // Every edge that stands out is worn bright, every one that lies in is dark, and rust sits between them.
  const turned = (rows: readonly (readonly [y: number, r: number])[], sides = 10): void => {
    const paintOf = (n: number, i: number): Rgb => {
      const [r, below, above] = [rows[n]![1], rows[Math.max(0, n - 1)]![1], rows[Math.min(rows.length - 1, n + 1)]![1]];
      const out = Math.max(-1, Math.min(1, (r * 2 - below - above) * 22));
      const base = blend(IRON.mid, IRON.rust, smooth(0.45, 0.9, dice(i % sides, n, 7)) * 0.8);
      return out > 0 ? blend(base, IRON.light, out * (0.45 + 0.5 * dice(n, i % sides, 9))) : blend(base, IRON.dark, -out);
    };
    for (let n = 0; n + 1 < rows.length; n++) for (let i = 0; i < sides; i++) {
      const at = (m: number, k: number): readonly [Vec3, Rgb] => [polar((k / sides) * TURN, rows[m]![1], rows[m]![0]), paintOf(m, k)];
      const [a, b, c, d] = [at(n, i), at(n, i + 1), at(n + 1, i + 1), at(n + 1, i)];
      for (const three of [[a, b, c], [a, c, d]]) {
        const [p, q, s] = three.map(([v]) => v) as [Vec3, Vec3, Vec3];
        if (Math.hypot(p[0] - q[0], p[2] - q[2]) + Math.abs(p[1] - q[1]) > 1e-6 && Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]) > 1e-6 && Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) > 1e-6) for (const [v, color] of three) body.vertex(v, [0, 1, 0], iron(color));
      }
    }
  };
  // Tank with its foot and its shoulder, burner, collar, chimney with its slots, and hat.
  turned([[0.985, 0], [0.985, 0.19], [1.008, 0.2], [1.03, 0.186], [1.035, 0.172], [1.088, 0.168], [1.1, 0.158], [1.132, 0.09], [1.138, 0.07], [1.165, 0.066], [1.172, 0.1], [1.186, 0.092]]);
  turned([[1.488, 0.088], [1.498, 0.13], [1.512, 0.13], [1.522, 0.104], [1.6, 0.098], [1.612, 0.07]]);
  turned([[1.612, 0.062], [1.655, 0.062]], 8);
  turned([[1.65, 0.05], [1.652, 0.122], [1.664, 0.12], [1.712, 0.03], [1.73, 0.018], [1.735, 0]], 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TURN;
    const slot = (d: number, y: number): Vec3 => polar(a + d, 0.0655, y);
    body.quad(slot(-0.3, 1.618), slot(0.3, 1.618), slot(0.3, 1.648), slot(-0.3, 1.648), iron(hex("#0d0a0c")));
  }
  body.bar([0.075, 1.112, 0.095], [0.092, 1.14, 0.118], 0.026, iron(IRON.light), 7);
  // The frame, flat bars that stand off from the glass and carry the bail.
  for (const s of SIDES) {
    const line: readonly (readonly [number, number])[] = [[0.1, 1.555], [0.158, 1.572], [0.196, 1.52], [0.208, 1.33], [0.226, 1.19], [0.205, 1.1], [0.15, 1.062]];
    loft(body, line.map(([x, y], i) => {
      const [p, q] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const l = Math.hypot(dx, dy);
      const [nx, ny] = [(-dy / l) * 0.013, (dx / l) * 0.013];
      const four: Vec3[] = [[s * (x - nx), y - ny, -0.021], [s * (x + nx), y + ny, -0.021], [s * (x + nx), y + ny, 0.021], [s * (x - nx), y - ny, 0.021]];
      return s > 0 ? four.reverse() : four;
    }), (_, i) => iron(i % 2 ? IRON.mid : i === 0 ? IRON.light : IRON.rust), "both");
    body.bar([s * 0.19, 1.565, 0], [s * 0.226, 1.565, 0], 0.02, iron(IRON.light), 6);
  }
  body.wire([[-0.208, 1.565, 0], [-0.198, 1.7, 0], [-0.15, 1.8, 0], [-0.075, 1.842, 0], [0.075, 1.842, 0], [0.15, 1.8, 0], [0.198, 1.7, 0], [0.208, 1.565, 0]], 0.0095, iron(IRON.mid), 4);
  const glass = new PaintMesh();
  list.push({ bone: "lantern", mesh: glass, lit: "weak" });
  globe(glass);
  // Two wires crossed over the glass, in front and behind.
  for (const z of SIDES) for (const s of SIDES) body.wire([1.45, 1.38, 1.315, 1.25, 1.2].map((y, i): Vec3 => { const a = s * z * lerp(-0.95, 0.95, i / 4); return [Math.sin(a) * (GLASS(y) + 0.006), y, z * Math.cos(a) * (GLASS(y) + 0.006)]; }), 0.0065, paint("#4a3320"), 3);
}

/** How wide the glass is at a height. */
const GLASS = (y: number): number => { const k = (y - 1.18) / 0.31; return 0.085 + 0.062 * Math.sin(Math.PI * Math.min(1, Math.max(0, 0.06 + k * 0.9))) + 0.012 * (1 - k); };
/** Warm smoke-stained glass with a flame behind it: brightest low in the middle, brown where it curves away. */
function globe(mesh: PaintMesh): void {
  const [core, amber, brown] = [hex("#fff0bd"), hex("#ffb02e"), hex("#8a4d16")];
  const [rows, sides] = [7, 12];
  const point = (r: number, i: number): { p: Vec3; look: ReturnType<typeof iron> } => {
    const y = 1.18 + (r / rows) * 0.31;
    const a = (i / sides) * TURN;
    const p = polar(a, GLASS(y), y);
    // It shines through in front and behind, where he may see it.
    const off = Math.abs(Math.sin(a)) * 1.25;
    const flame = Math.max(0, 1 - Math.hypot(off * 1.25, (y - WICK[1] - 0.07) * (y > WICK[1] + 0.07 ? 5 : 9)));
    return { p, look: iron(flame > 0.35 ? blend(amber, core, (flame - 0.35) * 1.5) : blend(brown, amber, Math.min(1, 0.12 + flame * 2.6))) };
  };
  for (let r = 0; r < rows; r++) for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [point(r, i), point(r, i + 1), point(r + 1, i + 1), point(r + 1, i)];
    for (const v of [a, b, c, a, c, d]) mesh.vertex(v.p, polar((i / sides) * TURN, 1, 0), v.look);
  }
}
