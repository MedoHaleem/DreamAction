import { cross, norm, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { across, add, ball, blotch, body, rings, stroke, tone, turned, WOOD } from "./clacker-paint";
import { ANKLE, ELBOW, FINGERS, HIP, KNEE, SHOULDER, WRIST } from "./clacker-rig";
import { piece } from "./opera-chamber";
import { mix, SIDES, TURN } from "./terror-kit";

/** The body of the dummy: a chest and hips carved from two blocks, limbs turned on the lathe, and hands with a joint in every finger. */

/** A ring as a block with round corners has it: half its width, how far it comes in front and behind. `square` 1 is an ellipse, less is boxier. */
const block = (y: number, w: number, front: number, back: number, square = 0.72, sides = 14): Vec3[] => Array.from({ length: sides }, (_, i): Vec3 => {
  const a = (i / sides) * TURN;
  const pull = (v: number): number => Math.sign(v) * Math.abs(v) ** square;
  const [s, c] = [pull(Math.sin(a)), pull(Math.cos(a))];
  return [s * w, y, (front + back) / 2 + (c * (front - back)) / 2];
});

const CHEST = [[1.508, 0.135, 0.085, -0.115, 0.1], [1.513, 0.154, 0.1, -0.13, 0.8], [1.56, 0.163, 0.112, -0.137, 0.62], [1.65, 0.174, 0.126, -0.143, 0.66], [1.765, 0.176, 0.118, -0.138, 0.76], [1.83, 0.138, 0.08, -0.108, 0.84], [1.842, 0.075, 0.04, -0.075, 0.6]] as const;
const HIPS = [[1.235, 0.045, 0.05, -0.08, 0.3], [1.262, 0.085, 0.088, -0.115, 0.42], [1.325, 0.144, 0.107, -0.133, 0.55], [1.415, 0.162, 0.11, -0.135, 0.68], [1.444, 0.155, 0.105, -0.13, 0.84], [1.449, 0.13, 0.085, -0.11, 0.12]] as const;
/** Strokes of the grain down the front and the back of a block. */
function grained(mesh: PaintMesh, rows: readonly (readonly [number, number, number, number, number])[], from: number, to: number, places: readonly number[]): void {
  const point = (x: number, y: number, s: number): [Vec3, Vec3] => {
    let r = rows.findIndex(([at]) => at > y);
    if (r < 1) r = rows.length - 1;
    const [a, b] = [rows[r - 1]!, rows[r]!];
    const k = (y - a[0]) / (b[0] - a[0]);
    const [w, front, back] = [1, 2, 3].map((n) => a[n]! + (b[n]! - a[n]!) * k) as [number, number, number];
    const c = (1 - Math.min(0.98, Math.abs(x) / w) ** (2 / 0.72)) ** 0.36;
    const z = (front + back) / 2 + (s * c * (front - back)) / 2;
    return [[x, y, z + s * 0.0022], norm([x * 2, 0, s * 0.12])];
  };
  places.forEach((x, i) => {
    const [low, high] = [from + (to - from) * (0.03 + (i % 3 === 1 ? 0.35 : 0.05) * Math.abs(Math.sin(i * 5.1))), to - (to - from) * (0.04 + (i % 3 === 2 ? 0.45 : 0.1) * Math.abs(Math.sin(i * 3.7 + 1)))];
    for (const s of [1, -1]) if (s > 0 || i % 3 === 0) stroke(mesh, [0, 0.5, 1].map((k) => point(x + 0.005 * Math.sin(k * 4 + i * 2), low + (high - low) * k, s)), (k) => (0.0013 + 0.0007 * Math.sin(i * 4.4)) * Math.sin(Math.PI * (0.1 + 0.8 * k)), tone(WOOD, 0.34 + 0.12 * Math.sin(i * 2.2)));
  });
}

function trunk(list: Part[]): void {
  const [chest, hips] = [piece(list, "torso"), piece(list, "seat")];
  body(chest, CHEST.map(([y, w, front, back]) => block(y, w, front, back)), (p, r, i) => tone(WOOD, CHEST[r]![4] + 0.07 * Math.sin(i * 2.9 + 1) + 0.07 * blotch(p) - 0.2 * smooth(0.03, -0.1, p[2]) - 0.1 * smooth(0.13, 0.17, Math.abs(p[0]))), "first");
  grained(chest, CHEST, 1.515, 1.81, [-0.138, -0.117, -0.096, -0.071, -0.052, -0.03, -0.008, 0.012, 0.035, 0.06, 0.079, 0.104, 0.127]);
  // The waist is the spindle between the two blocks.
  body(piece(list, "torso", "plain", ([, y]) => ({ bone: "seat", share: smooth(1.52, 1.44, y) })), [[1.42, 0.108, 0.32], [1.46, 0.112, 0.36], [1.525, 0.116, 0.14]].map(([y, r]) => block(y!, r!, r! * 0.72, -r! * 1.02, 0.95, 12)), (_, r, i) => tone(WOOD, [0.2, 0.46, 0.16][r]! + 0.05 * Math.sin(i * 2)));
  body(hips, HIPS.map(([y, w, front, back]) => block(y, w, front, back)), (p, r, i) => tone(WOOD, HIPS[r]![4] + 0.06 * Math.sin(i * 2.3) + 0.07 * blotch(p) - 0.18 * smooth(0.03, -0.1, p[2])));
  grained(hips, HIPS, 1.3, 1.44, [-0.12, -0.09, -0.058, -0.022, 0.012, 0.045, 0.078, 0.108]);
  // On a dowel that goes down into the coat.
  body(hips, rings([[0, 0.7, -0.04], [0, 1.27, -0.03]], [[0.028, 0.028], [0.028, 0.028]], 7), (_, r) => tone(WOOD, r ? 0.04 : 0.2), "first");
  const neck = piece(list, "torso");
  body(neck, [[1.815, 0.076, 0.1], [1.84, 0.068, 0.34], [1.9, 0.062, 0.2]].map(([y, r]) => block(y!, r!, r! - 0.03, -r! - 0.03, 1, 10)), (_, r) => tone(WOOD, [0.12, 0.42, 0.14][r]!), "none");
}

/** A hand with its palm to whoever stands before it: thumb towards the head, two joints cut into every finger. */
function hand(list: Part[], s: number): void {
  const wrist = WRIST(s);
  const long = norm(FINGERS(s));
  const [face] = across(long, [s * -0.12, 0, 1]);
  const side = cross(long, face);
  // Everything below is in metres of a hand 18 cm long; this one is a seventh larger, as on the sheet.
  const LARGE = 1.15;
  const at = (x: number, y: number, z: number): Vec3 => add(add(add(wrist, side, x * LARGE), long, y * LARGE), face, z * LARGE);
  // `side` runs to its left for both hands, so the thumb of its left hand lies at x below 0.
  const t = -s;
  const palm = piece(list, `palm${s}`), tips = piece(list, `palm${s}`, "plain", (p) => ({ bone: `tips${s}`, share: smooth(0.086, 0.115, (p[0] - wrist[0]) * long[0] + (p[1] - wrist[1]) * long[1] + (p[2] - wrist[2]) * long[2]) }));
  const oval = (y: number, w: number, d: number, shift: number, z = 0): Vec3[] => Array.from({ length: 8 }, (_, i) => at(shift + Math.sin((i / 8) * TURN) * w, y, z + Math.cos((i / 8) * TURN) * d));
  body(palm, [oval(0.012, 0.022, 0.016, 0), oval(0.03, 0.033, 0.02, t * 0.004), oval(0.066, 0.045, 0.019, 0), oval(0.092, 0.044, 0.014, 0), oval(0.1, 0.038, 0.007, 0)].map((ring) => ring), (p, r, i) => tone(WOOD, [0.16, 0.62, 0.76, 0.7, 0.4][r]! + (i > 2 && i < 6 ? -0.12 : 0) + 0.06 * blotch(p)));
  const digit = (mesh: PaintMesh, from: Vec3, lean: number, length: number, r: number, curl: number): void => {
    let [x, y, z] = from;
    const line: Vec3[] = [at(x, y, z)];
    const thick: [number, number][] = [[r * 0.82, r * 0.82]];
    const shade = [0.24];
    [0.42, 0.32, 0.26].forEach((part, i) => {
      const c = curl * (i + 0.5);
      const step = (k: number): void => { [x, y, z] = [x + Math.sin(lean) * length * part * k * Math.cos(c), y + Math.cos(lean) * length * part * k * Math.cos(c), z + Math.sin(c) * length * part * k]; };
      step(0.5);
      if (i < 2) { line.push(at(x, y, z)); thick.push([r * (1.06 - i * 0.1), r * (1.06 - i * 0.1)]); shade.push(0.74); }
      step(0.5);
      const end = i === 2 ? 0.45 : 0.84 - i * 0.08;
      line.push(at(x, y, z)); thick.push([r * end, r * end]); shade.push(i === 2 ? 0.7 : 0.2);
    });
    body(mesh, rings(line, thick.map(([a, b]) => [a * LARGE, b * LARGE]), 5, face), (p, n, i) => tone(WOOD, shade[n]! + (i === 0 || i === 1 || i === 4 ? 0.05 : -0.08) + 0.04 * blotch(p)), "last");
  };
  [0.084, 0.094, 0.088, 0.07].forEach((length, i) => digit(tips, [t * (0.0335 - i * 0.0222), 0.094 - Math.abs(i - 1.3) * 0.0035, 0], t * (0.2 - i * 0.165), length, 0.0108 - (i === 3 ? 0.0012 : 0), 0.13));
  digit(palm, [t * 0.034, 0.036, 0.006], t * 0.88, 0.085, 0.0118, 0.2);
  // Lines across the palm.
  stroke(palm, [at(t * 0.012, 0.03, 0.0215), at(t * 0.026, 0.05, 0.0205), at(t * 0.022, 0.078, 0.019)].map((p) => [p, face] as const), 0.0018, tone(WOOD, 0.2));
}

function veins(mesh: PaintMesh, a: Vec3, b: Vec3, r: number, count: number, seed: number): void {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const [u, v] = across(d, [0, 0.3, 1]);
  for (let i = 0; i < count; i++) {
    const angle = seed + i * 2.1;
    const up = add([u[0] * Math.cos(angle), u[1] * Math.cos(angle), u[2] * Math.cos(angle)], v, Math.sin(angle));
    const from = 0.2 + 0.12 * Math.abs(Math.sin(i * 3 + seed));
    stroke(mesh, [0, 0.5, 1].map((k) => [add(mix(a, b, from + k * 0.42), up, r), up] as const), 0.0015, tone(WOOD, 0.33));
  }
}

export function dummy(list: Part[]): void {
  trunk(list);
  for (const s of SIDES) {
    const [arm, fore, palm, leg, calf, shoe] = ["arm", "fore", "palm", "leg", "calf", "shoe"].map((name) => piece(list, `${name}${s}`)) as [PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh, PaintMesh];
    const [sh, el, wr, hip, kn, an] = [SHOULDER(s), ELBOW(s), WRIST(s), HIP(s), KNEE(s), ANKLE(s)];
    ball(arm, sh, 0.05, 8, norm([s, 0.25, 0]));
    turned(arm, sh, el, [0.042, 0.048, 0.04], [0.032, 0.026], 9);
    veins(arm, sh, el, 0.0475, 3, 0.3);
    ball(fore, el, 0.041, 8);
    turned(fore, el, wr, [0.039, 0.044, 0.029], [0.026, 0.013], 9);
    veins(fore, el, wr, 0.0405, 3, 1.1);
    ball(palm, wr, 0.027, 7);
    hand(list, s);
    ball(leg, hip, 0.064, 8, norm([s, 0.1, 0]));
    turned(leg, hip, kn, [0.061, 0.068, 0.053], [0.042, 0.034], 10);
    veins(leg, hip, kn, 0.0645, 4, 0.7);
    ball(calf, kn, 0.054, 8, [s, 0, 0]);
    turned(calf, kn, an, [0.055, 0.061, 0.041], [0.033, 0.013], 10);
    veins(calf, kn, an, 0.056, 4, 0.2);
    ball(shoe, an, 0.035, 7);
    // A carved shoe, toes a little out, with the line of its cap.
    const out = 0.14 * s;
    const sole = (z: number, w: number, top: number, low: number): Vec3[] => {
      const x = an[0] + Math.sin(out) * z;
      return [[1, -0.4], [0.85, 0.3], [0.45, 0.95], [-0.45, 0.95], [-0.85, 0.3], [-1, -0.4], [-0.8, -1], [0.8, -1]].map(([a, b]): Vec3 => [x + a! * w, (top + low) / 2 + (b! * (top - low)) / 2 - 0.16 * Math.max(0, z), an[2] + z]);
    };
    const shape = [[-0.052, 0.024, 0.795, 0.752, 0.3], [-0.045, 0.036, 0.808, 0.742, 0.6], [0.02, 0.045, 0.813, 0.738, 0.68], [0.1, 0.049, 0.79, 0.74, 0.74], [0.145, 0.043, 0.776, 0.744, 0.8], [0.168, 0.026, 0.766, 0.75, 0.7]] as const;
    body(shoe, shape.map(([z, w, top, low]) => sole(z, w, top, low)), (p, r, i) => tone(WOOD, shape[r]![4] - (i > 5 ? 0.3 : 0) + 0.06 * blotch(p)));
    stroke(shoe, sole(0.103, 0.0505, 0.7925, 0.739).slice(0, 6).map((p, i) => [p, norm([[1, 0.9, 0.4, -0.4, -0.9, -1][i]!, [0, 0.5, 1, 1, 0.5, 0][i]!, 0.1])] as const), 0.0028, tone(WOOD, 0.08));
  }
}
