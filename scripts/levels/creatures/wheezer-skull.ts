import { blend, cross, FINE_STROKES, hex, norm, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { place, TURN } from "./terror-kit";
import { black, bone, boneDeep, boneLight, boneShade, bony, hull, lightOn, type Paint, rod, spots } from "./wheezer-kit";

/** The parchment skull of the Mouth-Bellows, cut in planes, in centimetres with 0, 0, 0 between its ears at the height of its eyes; it looks a little past him, and is hung a little askew. */
export const SKULL: Vec3 = [-0.27, 1.715, 0.62];
export const HINGE: Vec3 = [-0.27, 1.65, 0.585];
const lies = place(SKULL, [0.03, -0.2, -0.07], 0.01);
const turns = place([0, 0, 0], [0.03, -0.2, -0.07], 1);

const EYE: Vec3 = [7.5, -0.2, 18];
const RIM = 12;
/** A ring about the socket, `k` times as wide as its edge, from its top outwards. It hangs at its outer end. */
const about = (k: number, z: (x: number, y: number) => number): Vec3[] => Array.from({ length: RIM }, (_, i): Vec3 => {
  const a = (i / RIM) * TURN, x = EYE[0] + Math.sin(a) * 5.1 * k;
  const y = EYE[1] + Math.cos(a) * 4.9 * k - 0.16 * (x - EYE[0]);
  return [x, y, z(x, y)];
});
const face = (x: number, y: number): number => 18.4 - 0.034 * x * x + 0.1 * y;

/** What lies about the ring of the socket, from its top outwards: brow, temple, cheekbone, nose, and up the middle again. */
const AROUND: readonly Vec3[] = [
  [7.6, 9.4, 19], [11.4, 8.7, 17], [14.6, 6.6, 13.2], [16.2, 1.4, 10.6], [16.6, -3.6, 11.2], [14.4, -7.6, 13.4],
  [9.2, -9.4, 16.6], [2.2, -6.8, 19], [0, -4.4, 20.8], [0, -0.6, 18.8], [0, 2.4, 18.6], [0, 6.2, 20],
];
/** The widest line of the brain-case, from the middle of the forehead round to the middle of its back. */
const WIDEST: readonly Vec3[] = [[0, 9.8, 19.9], AROUND[0]!, AROUND[1]!, [14.9, 9, 12], [17.2, 7.6, 5], [18.2, 6, -2], [17, 4, -9], [12.6, 2.4, -15.4], [6.6, 1.4, -19], [0, 1, -20.2]];
const DOME = { at: [0, 9, -0.5] as Vec3, r: [18.4, 19, 20.3] as Vec3 };
const dome = (column: number, up: number): Vec3 => {
  const [x, , z] = WIDEST[column]!, a = Math.atan2(x / DOME.r[0], (z - DOME.at[2]) / DOME.r[2]);
  return [Math.sin(a) * Math.cos(up) * DOME.r[0], DOME.at[1] + Math.sin(up) * DOME.r[1], DOME.at[2] + Math.cos(a) * Math.cos(up) * DOME.r[2]];
};

/** Old paper: light above, brown at the temples and below, dirty in patches, with rings that damp has left. */
const aged = (p: Vec3, n: Vec3): Rgb => {
  const [x, y, z] = [Math.abs(p[0]), p[1], p[2]];
  const at: Vec3 = [p[0] * 0.01, y * 0.01, z * 0.01];
  let c = blend(bone, boneLight, 0.6 * smooth(0.1, 0.9, n[1]) + 0.35 * smooth(12, 2, x) * smooth(5, 12, y) * smooth(4, 14, z));
  c = blend(c, boneShade, Math.min(1, 0.5 * smooth(0.62, 0.9, spots(at, 0.8)) + 0.7 * smooth(13, 17, x) * smooth(9, 1, y) + 0.6 * smooth(2, -14, z) + 0.5 * smooth(-6, -13, y)));
  const ring = (cx: number, cy: number, r: number): number => Math.exp(-(((Math.hypot(p[0] - cx, y - cy) + 0.9 * Math.sin(p[0] * 0.9 + y * 0.7) - r) / 1.2) ** 2)) * smooth(-4, 6, z);
  return blend(c, hex("#6b4c26"), 0.5 * Math.max(ring(-7, 20, 6), ring(11, 14, 4.4)));
};

type Colour = (p: Vec3, n: Vec3, corner: number) => Rgb;
/** A plane on both sides of the face. It is turned so that it looks away from `from`, or towards it with `inwards`. */
function plane(mesh: PaintMesh, points: readonly Vec3[], colour: Colour = aged, from: Vec3 = [0, 4, 0], inwards = false): void {
  for (const s of [1, -1]) {
    const ring = points.map(([x, y, z]): Vec3 => [x * s, y, z]);
    for (let i = 1; i + 1 < ring.length; i++) {
      const three = [0, i, i + 1], [a, b, c] = three.map((k) => ring[k]!) as [Vec3, Vec3, Vec3];
      let n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      if (Math.hypot(...n) < 1e-6) continue;
      n = norm(n);
      const away = n[0] * (a[0] - from[0] * s) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]);
      if (away < 0 !== inwards) [n, three[1], three[2]] = [[-n[0], -n[1], -n[2]], i + 1, i];
      for (const k of three) mesh.vertex(lies(...ring[k]!), turns(...n), { color: scale(colour(ring[k]!, n, k), 0.45 + 0.55 * lightOn(n)), skin: Skin.plaster, map: FINE_STROKES });
    }
  }
}

function bones(mesh: PaintMesh): void {
  // The sockets: a thick edge that stands out over the eye, a sharp rim, and a deep hole.
  const [edge, rim, deep] = [about(1.24, (x, y) => face(x, y) + 0.7 * smooth(-3, 4, y) + 0.3), about(1, (x, y) => face(x, y) - 0.5), about(0.74, () => 10.5)];
  const eye: Vec3 = [EYE[0], EYE[1], 30];
  for (let i = 0; i < RIM; i++) {
    const j = (i + 1) % RIM;
    plane(mesh, [edge[i]!, edge[j]!, AROUND[j]!, AROUND[i]!]);
    plane(mesh, [rim[i]!, rim[j]!, edge[j]!, edge[i]!], (p, n, k) => scale(aged(p, n), k < 2 ? 0.6 : 0.95));
    plane(mesh, [deep[i]!, deep[j]!, rim[j]!, rim[i]!], (_, __, k) => (k < 2 ? black : boneDeep), eye, true);
  }
  plane(mesh, [...deep], () => black, eye, true);
  // Between the sockets, and the hole of the nose: a heart that stands on its head.
  const [tip, wing, foot, root, spine]: Vec3[] = [AROUND[8]!, AROUND[7]!, [3.1, -9.6, 18], [1.5, -11, 18.2], [0, -10.2, 18.9]] as Vec3[];
  const hole: Vec3 = [0.6, -8, 13];
  for (const [a, b] of [[tip, wing], [wing, foot], [foot, root], [root, spine]] as const) plane(mesh, [hole, a!, b!], (_, __, k) => (k ? hex("#1d1209") : black), [0, -8, 30], true);
  plane(mesh, [WIDEST[0]!, AROUND[0]!, AROUND[11]!]);
  // Cheekbone, upper jaw and the hollow between them.
  const [cheek, under]: Vec3[] = [AROUND[5]!, [13, -9, 9]] as Vec3[];
  const [m0, m1, m2, m3]: Vec3[] = [[0, -12.6, 18.7], [3.8, -12.6, 18], [7.4, -12.4, 15], [8.6, -12.2, 9]] as Vec3[];
  const [t0, t1, t2, t3]: Vec3[] = [[0, -15, 18.7], [4, -14.9, 17.9], [7.4, -14.8, 14.6], [8.4, -14.6, 9]] as Vec3[];
  const front = AROUND[6]!;
  plane(mesh, [wing!, front, foot!]);
  plane(mesh, [foot!, front, m2!, m1!]);
  plane(mesh, [root!, foot!, m1!]);
  plane(mesh, [spine!, root!, m1!, m0!]);
  for (const [a, b, c, d] of [[m0, m1, t1, t0], [m1, m2, t2, t1], [m2, m3, t3, t2]] as const) plane(mesh, [a!, b!, c!, d!], (p, n, k) => (k < 2 ? aged(p, n) : boneShade), [0, -13, 4]);
  const hollow: Colour = (p, _, __) => blend(boneShade, boneDeep, smooth(16, 11, p[2]));
  plane(mesh, [front, cheek!, under!], hollow, [10, 4, 10]);
  plane(mesh, [front, under!, m3!, m2!], hollow, [0, -8, 4]);
  // Behind the cheekbone the temple is sunk in; the bridge of the cheek runs free to the ear.
  const [corner, w1, w2, w3]: Vec3[] = [AROUND[3]!, [11.6, 1, 6], [11, -7, 5], [13.6, -6, -3]] as Vec3[];
  const dark: Colour = (p, n) => blend(aged(p, n), boneDeep, 0.8 * smooth(6, -2, p[1]));
  plane(mesh, [AROUND[1]!, AROUND[2]!, WIDEST[3]!]);
  plane(mesh, [AROUND[2]!, corner!, WIDEST[3]!]);
  plane(mesh, [corner!, w1!, WIDEST[3]!], dark, [0, 4, 6]);
  plane(mesh, [corner!, AROUND[4]!, cheek!, under!, w2!, w1!], dark, [8, -2, 16]);
  plane(mesh, [WIDEST[3]!, w1!, WIDEST[4]!], dark);
  plane(mesh, [w1!, w2!, w3!, WIDEST[5]!, WIDEST[4]!], dark, [0, 0, 0]);
  // The brain-case, and its underside with the dark of the neck.
  const ups = [0.36, 0.76, 1.16];
  const rows = [WIDEST, ...ups.map((up) => WIDEST.map((_, i) => dome(i, up)))];
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < WIDEST.length; i++) plane(mesh, [rows[r]![i]!, rows[r]![i + 1]!, rows[r + 1]![i + 1]!, rows[r + 1]![i]!]);
  for (let i = 0; i + 1 < WIDEST.length; i++) plane(mesh, [rows.at(-1)![i]!, rows.at(-1)![i + 1]!, [0, 28, -0.5]]);
  const below: Vec3[] = [w3!, [15.6, -4.6, -6], [12.6, -6.4, -11.6], [7, -7.6, -15.4], [0, -8, -16.8]];
  const over = [WIDEST[5]!, WIDEST[6]!, WIDEST[7]!, WIDEST[8]!, WIDEST[9]!];
  for (let i = 0; i < 4; i++) {
    plane(mesh, [over[i]!, over[i + 1]!, below[i + 1]!, below[i]!]);
    plane(mesh, [below[i]!, below[i + 1]!, [0, -7, 2]], () => black, [0, 6, -4]);
  }
  plane(mesh, [t0!, t1!, t2!, t3!, [0, -14, 6]], () => black, [0, 0, 10]);
}

/** A crack: a dark ribbon on the forehead, wide in its middle and gone at its ends. */
function crack(mesh: PaintMesh, line: readonly (readonly [number, number])[], wide: number): void {
  const color = hex("#1d120a");
  const on = (x: number, y: number): Vec3 => [x, y, DOME.at[2] + 0.2 + DOME.r[2] * Math.sqrt(Math.max(0, 1 - (x / DOME.r[0]) ** 2 - ((y - DOME.at[1]) / DOME.r[1]) ** 2))];
  const rows = line.map(([x, y], i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), w = wide * Math.sin(Math.PI * (0.06 + 0.86 * (i / (line.length - 1))));
    const [u, v] = [(-(b[1] - a[1]) / long) * w, ((b[0] - a[0]) / long) * w];
    return [on(x + u, y + v), on(x - u, y - v)] as const;
  });
  for (let i = 0; i + 1 < rows.length; i++) {
    const [[a, b], [d, c]] = [rows[i]!, rows[i + 1]!];
    for (const p of [a, b, c, a, c, d]) mesh.vertex(lies(...p), turns(...norm([a[0], a[1] - 8, a[2]])), { color, skin: Skin.plaster, map: FINE_STROKES });
  }
}

/** Teeth on an arch: straight and long, brown at the root, one missing. */
function teeth(mesh: PaintMesh, gone: number, count: number, y: number, [w, d, back]: Vec3, way: number): void {
  for (let i = 0; i < count; i++) {
    if (i === gone) continue;
    const a = (i - (count - 1) / 2) * (2.36 / count), k = Math.abs(a) / 1.18;
    const long = (3.1 - 0.7 * k + 0.3 * Math.sin(i * 4.1)) * way, r = (1.16 - 0.2 * k) * (w / 7);
    const [x, z] = [Math.sin(a) * w, back + Math.cos(a) * d];
    const ivory: Paint = (p, n, t) => scale(blend(bony(0.35 - 0.3 * k)(p, n, t, 0), hex("#7a5a2c"), t < 0.5 ? 0.75 : 0.12 + 0.2 * Math.abs(Math.sin(i * 5.3))), t < 0.5 ? 0.55 : 1);
    rod(mesh, [[0, 0.86], [0.35, 1], [1, 0.8]].map(([t, s]) => [...lies(x, y + long * t!, z), r * s! * 0.0072, 0.8 * s! * 0.0072]), ivory, 4, { ends: "last", up: () => turns(Math.sin(a), 0, Math.cos(a)) });
  }
}

export function skull(list: Part[]): void {
  const mesh = piece(list, "skull");
  bones(mesh);
  // The bridges from the cheekbones to the ears.
  for (const s of [1, -1]) rod(mesh, [[16.2, -4, 10.6, 1.9, 0.9], [17.6, -4.4, 3, 1.4, 0.8], [15.6, -3.4, -4.6, 1.6, 0.8]].map(([x, y, z, wide, thick]) => [...lies(s * x!, y!, z!), wide! * 0.0072, thick! * 0.0072]), (p, n, a, r) => blend(bony(0)(p, n, a, r), boneShade, 0.7 * a), 4, { up: () => [s, 0, 0], planes: 0.6 });
  const marks = piece(list, "skull", "sculpt");
  crack(marks, [[5.5, 22.5], [6.8, 20], [5.4, 17.8], [7.6, 15], [6.6, 12.6], [8.2, 10.4]], 0.42);
  crack(marks, [[5.6, 17.7], [2.4, 16.4], [1.4, 13.8]], 0.3);
  crack(marks, [[-12.4, 17], [-10.2, 15], [-11, 12.4], [-8.6, 10.6]], 0.34);
  teeth(mesh, 6, 8, -14.6, [7, 8, 10], -1);

  // The lower jaw: up behind the cheekbone, down to its corner, and round a broad chin.
  const jaw = piece(list, "jaw");
  const half = [[14.6, -5, -2.6, 1.5, 0.9], [14.8, -12, -2.4, 3.2, 1.1], [13.6, -19.6, -0.4, 3.8, 1.3], [11.4, -23.4, 5.4, 3.3, 1.4], [7.6, -26.2, 12, 3.5, 1.5], [3.6, -27.4, 15.8, 4.1, 1.8]];
  const line = [...half.map(([x, ...rest]) => [-x!, ...rest]), ...half.slice().reverse()];
  const jawed: Paint = (p, n, along, round) => {
    const middle = 1 - Math.abs(along * 2 - 1);
    return blend(blend(bony(0.2 * middle)(p, n, along, round), boneShade, 0.8 * smooth(0.75, 0.3, middle)), boneDeep, 0.5 * smooth(0.35, 0, middle));
  };
  rod(jaw, line.map(([x, y, z, wide, thick]) => [...lies(x!, y!, z!), wide! * 0.0076, thick! * 0.0076]), jawed, 4, { up: (p) => [p[0] - SKULL[0], 0, p[2] - SKULL[2] + 0.05], ends: "both", planes: 0.6 });
  teeth(jaw, 2, 7, -24.6, [6.6, 7.6, 7.6], 0.92);
  // Nothing behind the teeth: a black throat that opens with the jaw.
  const throat = piece(list, "skull", "sculpt", (p) => ({ bone: "jaw", share: smooth(SKULL[1] - 0.15, SKULL[1] - 0.22, p[1]) }));
  hull(throat, ([[-27, 8, 11], [-20, 11.6, 5], [-13, 10.4, 4]] as const).map(([y, w, z]) => [[w, z], [w * 0.7, z - 7], [-w * 0.7, z - 7], [-w, z], [-w * 0.5, z - 5], [w * 0.5, z - 5]].map(([x, d]) => lies(x!, y, d!))), () => black, { ends: "first" });
}
