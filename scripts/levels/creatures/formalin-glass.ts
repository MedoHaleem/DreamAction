import { blend, type PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { about, blot, C, limb, near, rounds, skinned } from "./formalin-paint";
import { BASE, bones, EDGE, FIRST, JAR, JARS, LEVELS, MURK, SECOND, VIAL, WIDE } from "./formalin-rig";
import { SIDES, T, TURN } from "./terror-kit";

/**
 * The jars of the Formalin-Totem. Everything here that is lit as `crack` shines by itself in the colours it was given and has no dark
 * line around it; and it is painted on the inside of the glass alone, so that the half nearer the eye is left out and one looks in.
 */

const SIDED = 18;
const FLOORS = [BASE + 0.012, FIRST + 0.034, SECOND + 0.034] as const;
const ROOFS = [FIRST - 0.008, SECOND - 0.008] as const;
/** The dome from the murk to its neck, as [height, radius]. */
const DOME = [[SECOND + 0.02, WIDE], [2.172, WIDE], [2.224, 0.317], [2.29, 0.262], [2.345, 0.184], [2.384, 0.118], [2.456, 0.107]] as const;
const domeAt = (y: number): number => {
  const i = Math.max(0, DOME.findIndex(([h], n) => n > 0 && h >= y) - 1);
  const [[y0, r0], [y1, r1]] = [DOME[i]!, DOME[i + 1]!];
  return lerp(r0, r1, (y - y0) / (y1 - y0));
};

/** The murk as it is seen against the far wall: long strokes from top to bottom, dark below, and brown where the flame is behind it. */
export function murk(n: number, a: number, y: number): Rgb {
  const [low, high] = [FLOORS[n]!, LEVELS[n]!];
  const up = (y - low) / (high - low);
  const streak = blot(a * 0.55, y * 0.1, n, 0.17, n + 1);
  const cloud = blot(a * 0.33, y, n, 0.13, n + 4);
  // Pale in the middle, where the light comes through behind whoever floats there, and dark towards both collars.
  const own = blend(blend(C.deep, C.murk, 0.3 + 0.85 * smooth(0, 0.5, up) - 0.25 * smooth(0.8, 1, up)), C.clear, near(up - 0.58, 0.5) * (0.1 + 0.75 * smooth(0.35, 0.8, streak)));
  const dim = blend(own, C.deep, 0.55 * smooth(0.5, 0.15, cloud));
  if (n === 2) return blend(dim, C.warm, 0.16 * smooth(0.3, 1, up));
  if (n === 1) return blend(dim, C.warm, 0.3 * smooth(0.45, 0, up));
  return blend(blend(dim, C.warm, 0.88 * near(y - 0.88, 0.33)), C.hot, 0.35 * near(y - 0.86, 0.15));
}
/** Light that lies on the outside of the glass: a stroke with a bright middle that runs out into what is behind it. */
function gleam(mesh: PaintMesh, n: number, a: number, [y0, y1]: readonly [number, number], half: number, bright: number): void {
  const steps = 4;
  const at = (k: number, o: number): Vec3 => {
    const y = lerp(y0, y1, k);
    const r = (n === 2 ? domeAt(y) : WIDE) + 0.004;
    const wide = half * (0.6 + 0.4 * Math.sin(Math.PI * k + a * 0.4)) * (WIDE / r) ** 0.6;
    const b = a + o * wide;
    return [Math.sin(b) * r, y, Math.cos(b) * r];
  };
  const rows = Array.from({ length: steps + 1 }, (_, r) => [at(r / steps, -1), at(r / steps, -0.2), at(r / steps, 1)]);
  skinned(mesh, rows, (r, i, [, y]) => {
    const under = y > LEVELS[2] ? C.glassDark : murk(n, a + Math.PI, Math.min(y, LEVELS[n]!));
    const strong = bright * Math.sin(Math.PI * (0.03 + 0.94 * (r / steps))) ** 0.8 * (0.75 + 0.25 * Math.sin(r * 2.3 + a * 5));
    return blend(under, C.shine, strong * (i === 1 ? 0.8 : i ? 0.12 : 0.3));
  }, { closed: false, down: true });
}
/** A disc of `sides`, seen from above, below or both. */
function disc(mesh: PaintMesh, y: number, r: number, colour: (share: number, a: number) => Rgb, ways: "up" | "both", sides = SIDED): void {
  const rows = [[y, r], [y, r * 0.72], [y, 0]] as const;
  const paint = (row: number, _: number, p: Vec3): Rgb => colour([1, 0.72, 0][row]!, about(p));
  skinned(mesh, rounds(ways === "up" ? [rows[0], rows[2]] : rows, sides), (row, i, p) => paint(ways === "up" && row === 1 ? 2 : row, i, p), { down: true });
  if (ways === "both") skinned(mesh, rounds([rows[0], rows[2]], sides), (_, __, p) => scale(colour(0.4, about(p)), 0.7), { down: true, inside: true });
}
/** Splinters that stand in a collar once its jar is gone, and what is left of the murk between them. */
function shards(mesh: PaintMesh, y: number, n: number): void {
  const count = 17;
  const tall = Array.from({ length: count }, (_, i) => (i % 2 ? 0.035 + 0.04 * Math.abs(Math.sin(i * 5.1 + n)) : 0.1 + 0.19 * Math.abs(Math.sin(i * 1.7 + n)) * (0.55 + 0.45 * Math.abs(Math.sin((i / count) * Math.PI)))));
  const rows = [0, 1].map((r) => Array.from({ length: count }, (_, i): Vec3 => { const a = (i / count) * TURN + r * 0.06 * Math.sin(i * 2.3); return [Math.sin(a) * WIDE, y + r * tall[i]!, Math.cos(a) * WIDE]; }));
  const paint = (r: number, i: number): Rgb => (r ? blend(C.glass, C.shine, i % 2 ? 0.1 : 0.8) : blend(C.glassDark, C.murk, 0.4));
  skinned(mesh, rows, paint, { down: true });
  skinned(mesh, rows, (r, i) => scale(paint(r, i), 0.62), { down: true, inside: true });
  disc(mesh, y + 0.012, WIDE, (r, a) => blend(C.deep, C.film, 0.25 * r * blot(a, r, n, 0.4)), "up", count);
}

export function jars(list: Part[]): void {
  for (const n of JARS) {
    const jar = JAR[n], tide = `tide${n}`, [low, high] = [FLOORS[n], LEVELS[n]];
    // The uppermost round of the murk goes with its surface as that slops to and fro.
    const wet = piece(list, jar, "crack", ([, y]) => ({ bone: tide, share: y > high - 1e-3 ? 1 : 0 }));
    skinned(wet, rounds([0, 0.3, 0.7, 1].map((k) => [lerp(low, high, k), MURK]), SIDED), (_, i, [, y]) => murk(n, (i / SIDED) * TURN, y), { inside: true, down: true });
    disc(piece(list, jar, "crack"), low, WIDE, (r, a) => (n ? blend(C.deep, C.murk, 0.4 * (1 - r) + 0.15 * Math.sin(a * 3)) : blend(C.hot, C.deep, 0.2 + 0.75 * r + 0.1 * Math.sin(a * 5))), "up");
    const top = piece(list, tide, "crack");
    disc(top, high, MURK, (r, a) => blend(blend(C.murk, C.film, 0.2 + 0.5 * r), C.shine, 0.35 * near(Math.cos(a * 2 + 0.7) - 0.7, 0.6) * r), n === 2 ? "both" : "up");
    // Where the murk climbs the glass: a line that goes all round, in front of what floats as well.
    const line = rounds([[high - 0.011, MURK + 0.003], [high + 0.004, MURK + 0.004]], SIDED);
    for (const inside of [true, false]) skinned(top, line, (r, i) => (n === 2 ? blend(C.film, C.shine, r * 0.55 * (0.5 + 0.5 * Math.sin(i * 1.3))) : blend(C.deep, C.teal, 0.3 + r * 0.7)), { inside, down: true });
    // The thickness of the glass, bright where one looks along it, and its dark edge: two jars, each a little wider than the last. Under a collar it is as dark as the teal line there, for all of it shows when the murk is thrown to one side.
    const next = n < 2 ? `col${n + 1}` : jar;
    const wall = piece(list, jar, "crack", n < 2 ? ([, y]) => ({ bone: next, share: (y - FLOORS[n]!) / (ROOFS[n as 0 | 1] - FLOORS[n]!) }) : undefined);
    const shape = n < 2 ? [low - 0.03, high - 0.13, high - 0.01, ROOFS[n as 0 | 1]].map((y) => [y, WIDE] as const) : DOME;
    skinned(wall, rounds(shape, SIDED), (r, i) => (n < 2 && r > 1 ? scale(C.teal, r > 2 ? 0.45 : 0.6) : n < 2 || r < 1 ? blend(C.glass, C.shine, 0.35 * (i % 3 === 0 ? 1 : 0.2)) : blend(C.glass, C.shine, 0.25 + 0.3 * (r / 7))), { inside: true, down: true });
    skinned(wall, rounds((n < 2 ? [shape[0]!, shape[3]!] : shape).map(([y, r]) => [y + (r < 0.3 ? 0.005 : 0), r + EDGE - WIDE] as const), SIDED), () => C.line, { inside: true, down: true });
    if (n === 2) {
      // The far side of the dome, as dark as the night behind it, with the sky in its crown.
      const air = DOME.slice(1).map(([y, r]) => [y - 0.003, r - 0.013] as const);
      skinned(wall, rounds([[high - 0.09, MURK], ...air], SIDED), (r, i) => blend(C.glassDark, C.glass, 0.12 + 0.09 * r + 0.3 * smooth(0.5, 0.9, blot(i * 0.09, r * 0.08, 2, 0.2))), { inside: true, down: true });
    }
    // The lid of the jar, for whoever looks up into it.
    if (n < 2) skinned(wall, rounds([[ROOFS[n as 0 | 1], WIDE], [ROOFS[n as 0 | 1], 0]], SIDED), () => scale(C.deep, 0.7), { inside: true, down: true });
    const lights = piece(list, jar, "crack", n < 2 ? ([, y]) => ({ bone: next, share: (y - FLOORS[n]!) / (ROOFS[n as 0 | 1] - FLOORS[n]!) }) : undefined);
    const [from, to] = [low + 0.03, (n < 2 ? ROOFS[n as 0 | 1] : 2.15) - 0.025];
    for (const [a, half, bright, y0, y1] of [[-0.55, 0.12, 0.7, from, to], [0.62, 0.055, 0.6, from + 0.1, to], [1.95, 0.08, 0.48, from + 0.06, to], [-2.5, 0.09, 0.5, from + 0.04, to], [-1.6, 0.05, 0.4, from + 0.1, to]] as const) gleam(lights, n, a + (n === 0 && half < 0.06 && a > 0 ? 0.26 : 0.05 * n), [y0, y1], half, bright);
    if (n === 2) for (const [a, half, bright, y0, y1] of [[-0.62, 0.21, 0.95, 2.2, 2.325], [0.72, 0.1, 0.65, 2.19, 2.31], [2.2, 0.2, 0.85, 2.2, 2.32], [-2.3, 0.14, 0.7, 2.2, 2.32]] as const) gleam(lights, n, a, [y0, y1], half, bright);
  }
  // The lip is thick enough to be seen as a thing of its own; the cork sits in it.
  skinned(piece(list, "full2"), rounds([[2.447, 0.106], [2.453, 0.13], [2.472, 0.139], [2.489, 0.13], [2.491, 0.098]], 12), (r, i) => (r === 3 ? C.shine : blend(C.glassDark, C.glass, 0.3 + 0.2 * r + 0.3 * Math.sin(i * 1.9))));
  skinned(piece(list, "cork"), rounds([[2.4, 0], [2.4, 0.081], [2.49, 0.093], [2.585, 0.106], [2.6, 0.099], [2.594, 0]], 10), (r, _, [x, y, z]) => {
    const pit = blot(x, y, z, 0.022, 3);
    return blend(blend(C.cork, C.corkLight, r > 2 ? 0.55 : 0.15), C.corkDark, smooth(0.5, 0.25, pit) * 0.85 + (r < 2 ? 0.4 : 0));
  });
  for (const [n, y] of [[1, FIRST], [2, SECOND]] as const) shards(piece(list, `shard${n}`, "crack"), y + 0.026, n);
}

/** Bubbles, three on each of their bones; they rise with it and are nothing below and above. */
export function bubbles(list: Part[]): void {
  for (const n of JARS) for (const i of [0, 1]) {
    const mesh = piece(list, `bubbles${n}${i}`, "crack");
    const [, y] = bones.find(({ name }) => name === `bubbles${n}${i}`)!.at;
    for (let k = 0; k < 3; k++) {
      const a = k * 2.3 + i * 1.4 + n;
      const [x, h, z, r] = [Math.sin(a) * (0.09 + 0.06 * k), y + 0.07 * (k - 1), Math.cos(a) * (0.12 + 0.05 * k), 0.013 + 0.005 * ((k + i) % 3)];
      skinned(mesh, rounds([[-r, 0], [0, r], [r, 0]], 4).map((row) => row.map(([p, q, s]): Vec3 => [p + x, q + h, s + z])), (row) => (row === 0 ? C.murk : row === 1 ? C.film : C.shine), { down: true });
    }
  }
}

/** Two ampoules on copper spouts, one on each side of the upper collar. What stings fills them from below. */
export function ampoules(list: Part[]): void {
  const [out, up, on] = VIAL;
  for (const s of SIDES) {
    const [x, bone] = [s * out, `ampoule${s}`];
    const glass = piece(list, bone);
    limb(glass, [[s * 0.4, 1.8, 0.06, 0.03], [s * 0.45, 1.82, 0.066, 0.024], [x, up - 0.035, on, 0.022], [x, up, on, 0.05]], (k, m) => blend(C.copperDark, C.copperLight, 0.3 + 0.35 * m[1] + 0.3 * k), { sides: 5, steps: 1 });
    const tip = rounds([[up + 0.118, 0.063], [up + 0.15, 0.05], [up + 0.176, 0.02], [up + 0.25, 0.009], [up + 0.256, 0]], 7).map((row) => row.map(([p, q, r]): Vec3 => [p + x, q, r + on]));
    skinned(glass, tip, (r, i) => (i === 1 || i === 6 ? C.shine : r > 1 ? C.glass : C.glassDark));
    const hot = rounds([[up, 0], [up + 0.004, 0.043], [up + 0.045, 0.066], [up + 0.09, 0.07], [up + 0.12, 0.062], [up + 0.121, 0]], 7).map((row) => row.map(([p, q, r]): Vec3 => [p + x, q, r + on]));
    skinned(piece(list, bone, "threat"), hot, (r, i) => (i % 4 === 1 && r > 1 && r < 5 ? blend(T.ember.color, C.shine, 0.35) : r < 2 ? scale(T.ember.color, 0.6) : T.ember.color));
  }
}
