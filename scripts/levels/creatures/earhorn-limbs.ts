import { blend, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { among, ANKLE, blot, cap, ELBOW, FINGERS, GRIP, HIP, KNEE, net, palm, rings, TIP, type Tone, tones, WRIST } from "./earhorn-rig";
import { piece } from "./opera-chamber";
import { mix, SIDES, TURN } from "./terror-kit";

/** What is bare of the Eavesdropper: grey skin over long bones. Two hands, one on its cane, and two feet that have walked far. */

const grey = tones("#35322c", "#57534a", "#736e64", "#8c877b", "#a8a396");
const sore = tones("#6b5148")[0]!, nail = tones("#2c2722")[0]!;
/** Skin: light where bone pushes it up, dark between the sinews, a little sore at the joints. */
const hide = (p: Vec3, up: number, joint = 0): Rgb => blend(among(grey, 0.46 + 0.34 * up + 0.08 * blot(p, 0.22, 3)), sore, 0.32 * joint);
type Line = readonly (readonly [x: number, y: number, z: number, r: number, flat?: number])[];

/** One finger or toe through its joints: thick at the knuckles, thin between them, with a dark nail. */
function digit(mesh: PaintMesh, [a, b, c, d]: readonly [Vec3, Vec3, Vec3, Vec3], r: number, up: Vec3): void {
  const line: Line = [[...a, r * 1.12], [...mix(a, b, 0.5), r * 0.76], [...b, r], [...mix(b, c, 0.5), r * 0.68], [...c, r * 0.8], [...mix(c, d, 0.6), r * 0.52]] as unknown as Line;
  const skin = rings(line, 5, up);
  net(mesh, skin, (p, n, i) => hide(p, (n % 2 ? -0.35 : 0.5) + (i === 0 ? 0.35 : i === 2 || i === 3 ? -0.5 : 0), n % 2 ? 0 : 1));
  cap(mesh, skin[5]!, d, () => nail);
}
const sinew: (n: number, a: number) => number = (n, a) => 1 + (n > 0 && n < 5 ? 0.1 * Math.cos(a * 4) : 0);

export function hands(list: Part[]): void {
  // The left one hangs, and all of its fingers move.
  const left = piece(list, "hand1");
  const back: Vec3 = [palm(0, 0, -1)[0] - palm(0, 0, 0)[0], palm(0, 0, -1)[1] - palm(0, 0, 0)[1], palm(0, 0, -1)[2] - palm(0, 0, 0)[2]];
  const plate = ([[0.03, 0.0285, 0.95], [-0.022, 0.026, 0.72], [-0.055, 0.041, 0.42], [-0.092, 0.049, 0.32], [-0.122, 0.047, 0.28], [-0.134, 0.036, 0.25]] as const).map(([y, r, flat]) => [...palm(0, y, -0.002), r, flat]) as unknown as Line;
  const skin = rings(plate, 10, back, (n, a) => 1 + (n > 1 && Math.cos(a) > 0.2 ? 0.16 * Math.cos(a * 7) : 0));
  net(left, skin, (p, n, i) => hide(p, (i < 3 || i > 7 ? 0.15 + (i % 2 ? 0.45 : -0.35) * (n > 1 ? 1 : 0.3) : -0.4), n > 3 ? 0.6 : 0));
  cap(left, skin[5]!, palm(0, -0.138, 0), (p) => hide(p, 0));
  FINGERS.forEach((joints, i) => digit(piece(list, `finger${i}`, "plain", (p) => {
    const [, b, c] = joints, far = [0, 1, 2].reduce((sum, k) => sum + (p[k]! - b[k]!) * (c[k]! - b[k]!), 0) / Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    return { bone: `tip${i}`, share: smooth(-0.014, 0.014, far) };
  }), joints, [0.0145, 0.0155, 0.015, 0.013][i]!, back));
  digit(left, [palm(0.026, -0.03, 0.008), palm(0.074, -0.082, 0.028), palm(0.082, -0.135, 0.05), palm(0.07, -0.178, 0.07)], 0.0165, back);

  // The right one is closed over the knob: its back lies on top, the fingers go round in front, the thumb behind.
  const right = piece(list, "hand-1");
  const [x, y, z] = GRIP, w = WRIST(-1);
  const top = ([[...w, 0.027, 0.8], [x + 0.002, y + 0.066, z - 0.066, 0.029, 0.72], [x, y + 0.066, z - 0.03, 0.043, 0.46], [x - 0.002, y + 0.055, z + 0.012, 0.05, 0.42], [x - 0.004, y + 0.032, z + 0.044, 0.047, 0.4]] as const) as unknown as Line;
  const fist = rings(top, 10, [0, 1, 0.3], (n, a) => 1 + (n > 1 && Math.cos(a) > 0.2 ? 0.16 * Math.cos(a * 7) : 0));
  net(right, fist, (p, n, i) => hide(p, (i < 3 || i > 7 ? 0.15 + (i % 2 ? 0.45 : -0.35) * (n > 1 ? 1 : 0.3) : -0.4), n > 3 ? 0.7 : 0));
  cap(right, fist[4]!, [x - 0.004, y + 0.02, z + 0.05], (p) => hide(p, 0));
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 0.025, long = [0.86, 1, 0.98, 0.82][3 - i]!;
    digit(right, [[x + u, y + 0.034, z + 0.044], [x + u * 1.25, y - 0.016 * long, z + 0.068], [x + u * 1.05, y - 0.068 * long, z + 0.05], [x + u * 0.8, y - 0.092 * long, z + 0.018]], 0.0148, [0, 0.4, 1]);
  }
  digit(right, [[x + 0.034, y + 0.05, z - 0.03], [x + 0.058, y + 0.004, z - 0.014], [x + 0.046, y - 0.044, z + 0.008], [x + 0.026, y - 0.076, z + 0.024]], 0.0162, [1, 0, 0]);

  for (const s of SIDES) {
    const [e, h] = [ELBOW(s), WRIST(s)];
    const line = ([[0, 0.045], [0.3, 0.043], [0.52, 0.038], [0.72, 0.029], [0.9, 0.025], [1, 0.029]] as const).map(([k, r]) => [...mix(e, h, k), r, k > 0.6 ? 0.8 : 1]) as unknown as Line;
    net(piece(list, `fore${s}`), rings(line, 8, [0, 0.3, 1], sinew), (p, n, i) => hide(p, (i % 2 ? -0.45 : 0.4) + (n > 4 ? 0.2 : 0)));
  }
}

export function legs(list: Part[]): void {
  for (const s of SIDES) {
    const [hip, knee, ankle] = [HIP(s), KNEE(s), ANKLE(s)];
    const thigh = piece(list, `thigh${s}`);
    net(thigh, rings(([[0, 0.075], [0.4, 0.072], [0.8, 0.052], [1.02, 0.05]] as const).map(([k, r]) => [...mix(hip, knee, k), r]) as unknown as Line, 5), (p) => hide(p, -0.4));
    // A knee like a knot, a thin calf set far back, and the shin as a sharp line in front.
    const shin = piece(list, `shin${s}`);
    const calf = ([[-0.06, 0.044, 0.012], [0, 0.057, 0.012], [0.09, 0.048, 0], [0.24, 0.053, -0.018], [0.42, 0.046, -0.014], [0.62, 0.034, -0.004], [0.8, 0.029, 0], [0.93, 0.035, 0], [1.03, 0.038, 0]] as const).map(([k, r, z]) => { const [x, y, d] = mix(knee, ankle, k); return [x, y, d + z, r]; }) as unknown as Line;
    net(shin, rings(calf, 9, [0, 0, 1], (n, a) => (n > 1 && n < 7 && Math.cos(a) > 0.9 ? 1.16 : 1) * (n === 7 && Math.abs(Math.sin(a)) > 0.8 ? 1.25 : 1)), (p, n, i) => hide(p, i === 0 ? 0.75 : i === 1 || i === 8 ? -0.25 : i > 3 && i < 6 ? -0.45 : 0.05, n === 1 ? 0.8 : 0));
    foot(list, s, ankle);
  }
}
/** From the heel over the instep to the ball, with sinews to every toe. It is turned outwards a little. */
function foot(list: Part[], s: number, [ax, , az]: Vec3): void {
  const mesh = piece(list, `foot${s}`);
  const out = 0.5 * s, [c, n] = [Math.cos(out), Math.sin(out)];
  const at = (x: number, y: number, z: number): Vec3 => [ax + x * c + z * n, y, az + z * c - x * n];
  // Cross sections from behind to the front: half its breadth, its top, and how far its middle lies inwards.
  const cuts = [[-0.088, 0.018, 0.05, 0.02], [-0.076, 0.034, 0.072, 0.004], [-0.045, 0.039, 0.118, 0], [0, 0.041, 0.132, 0], [0.045, 0.042, 0.104, 0], [0.1, 0.05, 0.066, 0], [0.145, 0.056, 0.046, 0], [0.172, 0.05, 0.032, 0.004]] as const;
  const rows = cuts.map(([z, w, top, low], r) => Array.from({ length: 11 }, (_, i): Vec3 => {
    const a = (i / 11) * TURN, up = Math.cos(a), ridge = r > 3 && up > 0.3 ? 0.005 * Math.cos(a * 6) : 0;
    const arch = r > 2 && r < 6 && Math.sin(a) * s < 0 ? 0.012 : 0;
    return at(-Math.sin(a) * w * (up < -0.3 ? 0.9 : 1), up > 0 ? low + (top - low) * (0.42 + 0.58 * up ** 0.8) + ridge : low + arch + (top - low) * 0.42 * (1 + up) ** 1.6, z);
  }));
  const tone: Tone = (p, r, i) => hide(p, i > 2 && i < 9 ? -0.55 : r > 3 ? (i % 2 ? -0.4 : 0.5) : 0.1, r < 2 || r > 5 ? 0.6 : 0);
  // The rows run forwards, and go round from the top towards its right.
  net(mesh, rows, tone, { flip: true });
  cap(mesh, rows[0]!, at(0, 0.034, -0.093), (p) => hide(p, -0.1, 0.8));
  cap(mesh, rows[7]!, at(0, 0.018, 0.176), (p) => hide(p, -0.7), true);
  for (let i = 0; i < 5; i++) {
    const big = i === 0 ? 1 : 0, x = -s * (0.036 - i * 0.0185), long = [0.066, 0.06, 0.054, 0.046, 0.036][i]!, z = 0.158 - 0.006 * i ** 1.4;
    const line = [[...at(x, 0.022, z), 0.012 + 0.005 * big], [...at(x * 1.08, 0.026, z + long * 0.45), 0.0115 + 0.004 * big], [...at(x * 1.12, 0.0135, z + long * 0.85), 0.0095 + 0.004 * big]] as unknown as Line;
    const skin = rings(line, 5, [0, 1, 0]);
    net(mesh, skin, (p, r, k) => hide(p, k === 0 ? 0.6 : -0.2, r === 1 ? 0.8 : 0));
    cap(mesh, skin[2]!, at(x * 1.13, 0.009, z + long * 1.08), () => nail);
  }
}

const bark = tones("#1b1410", "#32271d", "#4c3c2e", "#6b5641"), iron = tones("#17161a", "#39363a", "#66615f");
/** A stick, a little crooked, worn light below the hand; an iron shoe, and a knob. */
export function cane(list: Part[]): void {
  const mesh = piece(list, "cane");
  const [x, , z] = TIP;
  const stick = ([[0.92, 0.021, 0], [0.86, 0.018, 0.001], [0.72, 0.0195, 0.006], [0.66, 0.0215, 0.007], [0.62, 0.019, 0.006], [0.36, 0.019, -0.005], [0.31, 0.022, -0.006], [0.27, 0.0185, -0.005], [0.07, 0.0175, 0]] as const).map(([y, r, off]) => [x + off, y, z + off * 0.6, r]) as unknown as Line;
  net(mesh, rings(stick, 7, [0, 0, 1]), (p, r, i) => among(bark, 0.45 + (i % 3 === 0 ? 0.25 : -0.2) + (r === 3 || r === 6 ? 0.25 : 0) + 0.12 * blot(p, 0.3)), { skin: Skin.wood });
  const shoe = rings([[x, 0.095, z, 0.0215], [x, 0.082, z, 0.024], [x, 0.03, z, 0.0245], [x, 0.004, z, 0.03]], 8);
  net(mesh, shoe, (_, r, i) => among(iron, (r === 1 ? 0.8 : 0.35) + (i % 4 ? 0 : 0.2)));
  cap(mesh, shoe[3]!, [x, 0, z], () => iron[0]!);
  const knob = rings([[x, GRIP[1] + 0.037, z, 0.012], [x, GRIP[1] + 0.028, z, 0.028], [x, GRIP[1] + 0.004, z, 0.037], [x, GRIP[1] - 0.02, z, 0.03], [x, GRIP[1] - 0.034, z, 0.02]], 9);
  net(mesh, knob, (p, r) => among(bark, 0.75 - 0.12 * r + 0.1 * blot(p, 0.1)), { skin: Skin.wood });
}
