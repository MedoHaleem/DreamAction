import { blend, cross, hex, norm, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { curve } from "./sculpt";
import { mix, SIDES, TURN } from "./terror-kit";
import { folds, sleeve } from "./wheezer-folds";
import { add, bony, brassy, hull, leather, lightOn, type Paint, pipe, piped, plate, rivet, rod, shaded, spots } from "./wheezer-kit";

/** Arms, hands of bone, crutches of brass pipe, legs and boots of the Mouth-Bellows. Sleeves and trousers are one skin each that bends at the joint. */

// ---------- Joints ----------

/** Boots and crutches stand on the floor by themselves; the limbs reach for them. His right foot drags behind. */
export const FOOT = (s: number): Vec3 => [s * 0.31, 0, s < 0 ? -0.09 : 0.005];
export const HIP = (s: number): Vec3 => [s * 0.165, 0.86, -0.075];
export const KNEE = (s: number): Vec3 => [s * 0.33, 0.6, s < 0 ? 0.13 : 0.165];
export const CUFF = (s: number): Vec3 => [s * 0.31, 0.36, FOOT(s)[2] - 0.01];
export const SHOULDER = (s: number): Vec3 => [s * 0.415, 1.63, 0.02], ELBOW = (s: number): Vec3 => [s * 0.635, 1.35, -0.215], WRIST = (s: number): Vec3 => [s * 0.645, 0.975, -0.09];
export const TIP = (s: number): Vec3 => [s * 0.745, 0, 0.095];
/** Where the pad of a crutch sits, under the arm. */
export const PAD = (s: number): Vec3 => [s * 0.51, 1.35, -0.055];

/** How much of a point follows the lower bone: all beyond the joint, half of it at the joint, along the limb. */
const bends = (a: Vec3, joint: Vec3, b: Vec3, bone: string, soft: number): NonNullable<Part["bend"]> => {
  const [p, q] = [norm(add(joint, a, -1)), norm(add(b, joint, -1))];
  const way = norm(add(p, q));
  return (at) => ({ bone, share: smooth(-soft, soft, (at[0] - joint[0]) * way[0] + (at[1] - joint[1]) * way[1] + (at[2] - joint[2]) * way[2]) });
};
function arm(list: Part[], s: number): void {
  const [a, e, w] = [SHOULDER(s), ELBOW(s), WRIST(s)];
  const cloth = piece(list, `arm${s}`, "plain", bends(a, e, w, `fore${s}`, 0.075));
  // Leather that bunches at the elbow and above the wrist; the iron cuff sits between the two.
  sleeve(cloth, curve([a, mix(a, e, 0.55), e, mix(e, w, 0.45), w], 8) as unknown as Vec3[], [
    [0, 0.07, "smooth"], [0.12, 0.1, "smooth"], [0.25, 0.108, "smooth"], ...folds(0.33, 0.65, 4, 0.103, 0.098), [0.7, 0.094, "smooth"], ...folds(0.77, 0.95, 4, 0.088, 0.077, 0.01), [0.99, 0.07, "dark"],
  ]);
  const fore = piece(list, `fore${s}`);
  // An iron cuff and one of leather, each with an edge that is worn bright.
  const band = (from: number, to: number, r: number, look: Paint): void => rod(fore, [[from - 0.01, 0.84], [from, 1], [from + 0.02, 1.03], [to - 0.02, 1], [to, 0.97], [to + 0.01, 0.8]].map(([k, far]) => [...mix(e, w, k!), r * far!]), (p, n, along, round) => { const row = Math.round(along * 5); return row === 0 || row === 5 ? hex("#0b0909") : look(p, n, row === 2 || row === 3 ? 0 : 1, round); }, 8, { planes: 0.75 });
  band(0.28, 0.5, 0.112, (p, n, edge, round) => plate(edge ? 0.62 : 0.03)(p, n, 0, round));
  rod(fore, [[...mix(e, w, 0.88), 0.072], [...mix(e, w, 0.89), 0.088], [...mix(e, w, 1.03), 0.082]], (p, n, along, round) => leather(along > 0.3 && along < 0.7 ? 0.6 : 0.04)(p, n, along, round), 8);
  const buckle = add(mix(e, w, 0.39), [s * 0.105, 0, 0.04]);
  rivet(fore, buckle, [s, 0, 0.35], 0.022, brassy(0.3));

  // The shoulder plates: a riveted dome over a second plate.
  const pad = piece(list, `pad${s}`);
  const out = norm([s * 0.9, 0.42, 0.05]);
  const [u, v]: [Vec3, Vec3] = [norm(cross(out, [0, 0, 1])), norm(cross(out, norm(cross(out, [0, 0, 1]))))];
  const middle: Vec3 = [s * 0.382, 1.63, 0.03];
  const dish = (far: number, r: number, n: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const t = (i / n) * TURN; return add(add(add(middle, out, far), u, Math.cos(t) * r * 1.02), v, Math.sin(t) * r * 1.06); });
  const rounds = [[-0.03, 0.172], [0.008, 0.189], [0.018, 0.168], [0.07, 0.149], [0.116, 0.1], [0.143, 0.035]] as const;
  // A round cap: black iron with a rim that is rubbed bright, a dark groove behind it, and one soft light where the lamp meets it.
  const cap: Paint = (p, n, along, round) => {
    const row = Math.round(along * 5);
    if (row === 1) return plate(0.5 * lightOn(n))(p, n, along, round);
    if (row === 0 || row === 2) return hex("#0d0a09");
    return plate(0.04 + 0.6 * smooth(1.2, 1.47, lightOn(n)))(p, n, along, round);
  };
  hull(pad, rounds.map(([far, r]) => dish(far, r, 12)), cap, { ends: "last" });
  for (let i = 0; i < 9; i++) { const p = dish(0.052, 0.156, 9)[i]!; if (p[1] > 1.51) rivet(pad, p, add(out, add(p, middle, -1), 5), 0.0125, plate(0.75)); }
}

// ---------- Crutches ----------

/** The two pipes of a crutch meet below; between them is the bar that he holds. */
const INNER = (s: number): Vec3 => [s * 0.598, 0.875, 0.012], OUTER = (s: number): Vec3 => [s * 0.7, 0.875, -0.135];
function crutch(list: Part[], s: number): void {
  const [mesh, round] = [piece(list, `crutch${s}`), piece(list, `crutch${s}`, "sculpt")];
  const p = PAD(s);
  // Round pipes, dark but for a line of light; darker towards the floor and where one goes into another.
  const look: Paint = (q, n, a, r) => piped((0.66 + 0.34 * smooth(0, 0.7, q[1])) * (0.45 + 0.55 * smooth(0.012, 0.06, Math.min(Math.abs(q[1] - 0.52), Math.abs(q[1] - 0.315)))))(q, n, a, r);
  pipe(round, [[s * 0.515, 1.33, -0.052], [s * 0.548, 1.12, -0.03], INNER(s), [s * 0.628, 0.7, 0.028], [s * 0.66, 0.55, 0.026], [s * 0.668, 0.33, 0.045]], 0.019, look, { sides: 5, steps: 1, soft: true });
  pipe(round, [[s * 0.695, 0.965, -0.155], OUTER(s), [s * 0.703, 0.73, -0.1], [s * 0.694, 0.56, -0.006], [s * 0.697, 0.33, 0.035]], 0.0175, look, { sides: 5, steps: 1, ends: "first", soft: true });
  rod(round, [[...mix(TIP(s), PAD(s), 0.36), 0.021], [s * 0.683, 0.4, 0.04, 0.021], [s * 0.738, 0.06, 0.088, 0.021]], look, 6, { soft: true });
  for (const [y, x] of [[0.52, 0.677], [0.315, 0.69]] as const) hull(mesh, [[-0.019, 1], [0.019, 1]].map(([h, k]) => Array.from({ length: 5 }, (_, i): Vec3 => { const a = (i / 5) * TURN; return [s * x + Math.sin(a) * 0.048 * k!, y + h!, 0.02 + (0.52 - y) * 0.09 + Math.cos(a) * 0.034 * k!]; })), plate(0.2), { ends: "both", planes: 0.8 });
  // The rubber foot, trodden wide, and the pad, wound with rag.
  hull(mesh, ([[0, 0.044, 0.745, 0.095], [0.028, 0.042, 0.742, 0.093], [0.085, 0.031, 0.733, 0.084]] as const).map(([y, r, x, z]) => Array.from({ length: 6 }, (_, i): Vec3 => [s * x + Math.sin((i / 6) * TURN) * r, y, z + Math.cos((i / 6) * TURN) * r])), shaded(brassy(0), (_, a) => 0.35 + 0.4 * a), { ends: "both", planes: 0.8 });
  rod(mesh, [[-0.076, 0.62], [-0.056, 1], [0, 0.93], [0.056, 1], [0.076, 0.62]].map(([k, r]) => [p[0] + s * k! * 0.75, p[1] + 0.012 - k! * 0.32, p[2] - k! * 0.4, 0.034 * r!, 0.03 * r!]), (_, n, along) => blend(hex(Math.round(along * 4) % 2 ? "#281a12" : "#4c3524"), hex("#8f7355"), 0.5 * Math.max(0, n[1])), 6, { ends: "both", skin: Skin.awning, planes: 0.5 });
  rod(mesh, [[...INNER(s), 0.016], [...OUTER(s), 0.016]], leather(0.1), 5);
  grip(list, s);
}

/** His hand about the bar: bones that have closed for good. */
function grip(list: Part[], s: number): void {
  const mesh = piece(list, `crutch${s}`);
  const along = norm(add(INNER(s), OUTER(s), -1)), m = mix(INNER(s), OUTER(s), 0.5);
  const out = norm([s * 0.86, 0, 0.5]);
  const w = WRIST(s);
  hull(mesh, [-0.034, -0.01, 0.03].map((h, r) => Array.from({ length: 6 }, (_, i): Vec3 => { const a = (i / 6) * TURN; return [w[0] + Math.sin(a) * [0.03, 0.038, 0.032][r]!, w[1] + h, w[2] + Math.cos(a) * [0.03, 0.036, 0.03][r]!]; })), bony(-0.1), { ends: "both" });
  const on = (k: number, a: number, r: number): Vec3 => add(add(add(m, along, k), [0, 1, 0], Math.cos(a) * r), out, Math.sin(a) * r);
  for (let i = 0; i < 4; i++) {
    const k = 0.045 - i * 0.03;
    const knuckle = on(k, 0.75, 0.056);
    rod(mesh, [[...add(mix(w, knuckle, 0.12), along, k * 0.35), 0.0085], [...knuckle, 0.0145], [...on(k, 2, 0.045), 0.0115], [...on(k, 3.5, 0.032), 0.006]], shaded(bony(0.1), (_, t) => (Math.round(t * 3) === 2 ? 0.45 : 1 - 0.45 * t)), 3, { ends: "last", planes: 0.5 });
  }
  rod(mesh, [[...add(w, along, 0.02), 0.01], [...on(0.068, -0.5, 0.05), 0.0125], [...on(0.07, -1.5, 0.036), 0.011], [...on(0.05, -2.6, 0.032), 0.006]], bony(0), 4, { ends: "last" });
}

// ---------- Legs ----------

function leg(list: Part[], s: number): void {
  const [h, k, c] = [HIP(s), KNEE(s), CUFF(s)];
  const cloth = piece(list, `thigh${s}`, "plain", bends(h, k, c, `shin${s}`, 0.07));
  // Two plates of leather over the thigh, one under the other, each with a worn brown edge; folds under the knee and above the boot.
  sleeve(cloth, curve([h, mix(h, k, 0.55), k, mix(k, c, 0.45), [c[0], c[1] - 0.02, c[2]]], 8) as unknown as Vec3[], [
    [0, 0.1, "smooth"], [0.08, 0.122, "smooth"], [0.183, 0.132, "smooth"], [0.2, 0.134, "edge"], [0.206, 0.117, "dark"], [0.363, 0.125, "smooth"], [0.38, 0.127, "edge"], [0.386, 0.11, "dark"],
    ...folds(0.42, 0.66, 4, 0.113, 0.1), ...folds(0.68, 0.94, 4, 0.096, 0.086, 0.011), [0.99, 0.074, "dark"],
  ]);
  const cap = piece(list, `shin${s}`, "plain", (p) => ({ bone: `thigh${s}`, share: 0.5 * smooth(k[1] - 0.03, k[1] + 0.07, p[1]) }));
  const face = norm([s * 0.16, 0.12, 1]);
  const [u, v] = [norm(cross([0, 1, 0], face)), norm(cross(face, norm(cross([0, 1, 0], face))))];
  const dome = (r: number, out: number): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => { const a = ((i + 0.5) / 8) * TURN; return add(add(add(add(k, face, 0.085 + out), [0, -0.005, 0]), u, Math.cos(a) * r * 0.9), v, Math.sin(a) * r * 1.14); });
  // A cap of brass hammered into planes, in a dark rim.
  hull(cap, [dome(0.084, 0), dome(0.086, 0.014), dome(0.078, 0.02), dome(0.062, 0.046), dome(0.028, 0.066)], (p, n, along, round) => (along < 0.3 ? hex("#1c1309") : brassy(along > 0.7 ? 0.3 : 0.08)(p, n, along, round)), { ends: "last", planes: 1 });
  const boot = piece(list, `boot${s}`);
  const [x, , z] = FOOT(s);
  // Height, half its width, how far it reaches forward and back, how far it leans out; and how light it is, below 0 the black of a crease.
  const rows = [
    [0, 0.119, 0.248, 0.166, -0.012, -1], [0.032, 0.12, 0.25, 0.168, -0.012, 0.6], [0.036, 0.108, 0.236, 0.156, -0.012, -1], [0.085, 0.099, 0.226, 0.15, -0.022, 0.16], [0.124, 0.086, 0.165, 0.142, -0.018, 0.4],
    [0.134, 0.078, 0.12, 0.134, -0.014, -1], [0.156, 0.085, 0.108, 0.138, -0.01, 0.45], [0.166, 0.077, 0.09, 0.13, -0.008, -1], [0.194, 0.087, 0.104, 0.139, -0.004, 0.42], [0.205, 0.081, 0.092, 0.132, 0, -1], [0.24, 0.092, 0.107, 0.14, 0, 0.3],
    [0.35, 0.106, 0.122, 0.146, 0.004, 0.06], [0.405, 0.121, 0.144, 0.155, 0.006, 0.12], [0.42, 0.122, 0.146, 0.156, 0.006, 0.6], [0.424, 0.104, 0.128, 0.138, 0.006, 0.1], [0.33, 0.092, 0.104, 0.128, 0.006, -1],
  ] as const;
  hull(boot, rows.map(([y, w, front, back, lean], r) => Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = (i / 9) * TURN, [n, d] = [Math.sin(a), Math.cos(a)], foot = r < 5;
    // The toe is round and broad, the creases sink towards the front, and the rim of the shaft is worn down there.
    const wide = foot && d > 0 ? w * (1 + 0.16 * d) : w;
    return [x + s * lean + n * wide - s * 0.012 * Math.max(0, d) * (foot ? 1 : 0), y - (r > 11 ? 0.022 * d : r > 4 && r < 11 ? 0.016 * d + 0.006 * Math.sin(a + r) : 0), z + d * (d > 0 ? front : back)];
  })), (p, n, along, round) => {
    const light = rows[Math.round(along * (rows.length - 1))]![5];
    if (light < 0) return hex("#080607");
    // Scuffed brown where he drags it.
    return blend(leather(light * smooth(0.5, 1.3, lightOn(n)))(p, n, along, round), hex("#4a3a2c"), 0.55 * smooth(0.6, 0.9, spots(p, 0.6)));
  }, { ends: "last", planes: 0.45 });
}

export function limbs(list: Part[]): void {
  for (const s of SIDES) {
    arm(list, s);
    crutch(list, s);
    leg(list, s);
  }
}
