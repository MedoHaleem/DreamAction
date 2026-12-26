import { hex, type Look, PaintMesh, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part } from "../../arena/creatures/rig";
import { away, BELLY, C, girth, layNeck, NECK, ROUND } from "./leviathan-body";

/**
 * Where the Leviathan has lost its scales: three places after the first mark on its bar and three more after the second. Each is a
 * long tear with a torn rim, dark flesh, and a crack of ember at its bottom. Every one hangs on a rib of its own and is
 * shut to nothing until its time comes.
 */

interface Wound {
  /** After which mark: 0 the first, 1 the second. */
  from: number;
  rib: number;
  at: Vec3;
  /** Metres down from the head, and around it: 0 its back, 1 the left edge of its belly, 1.5 the middle of the belly. */
  down: number;
  turn: number;
  long: number;
  slant: number;
}
const RIBS = 12;
/** So small they are built, to lie hidden in the flesh until a rig draws them out by the same measure. */
export const FOLDED = 0.02;
/** Half a section from the ridge of its back to the middle of its belly, as the hide and the plates go. */
const AROUND: readonly (readonly [x: number, z: number])[] = [...ROUND, ...BELLY.filter(([x]) => x >= 0 && x < 0.6).reverse()].map(([x, z]) => [x, z]);
const EDGE = ROUND.length - 1;
/** A place on the skin, `high` metres above it. */
function on(down: number, turn: number, high: number): Vec3 {
  const [wide, deep] = girth(down);
  const across = Math.abs(turn) > 1.5 ? 3 - Math.abs(turn) : Math.abs(turn);
  const side = (Math.sign(turn) || 1) * (Math.abs(turn) > 1.5 ? -1 : 1);
  const k = across <= 1 ? across * EDGE : EDGE + (across - 1) * 2 * (AROUND.length - 1 - EDGE);
  const i = Math.min(AROUND.length - 2, Math.floor(k));
  const [a, b] = [AROUND[i]!, AROUND[i + 1]!];
  const [x, z] = [lerp(a[0], b[0], k - i) * wide, lerp(a[1], b[1], k - i) * deep];
  const out = high / Math.hypot(x, z);
  return layNeck(down, side * x * (1 + out), z * (1 + out));
}
export const WOUNDS: readonly Wound[] = ([
  [0, 0.95, 0.72, 0.62, 0.16], [0, 1.95, -0.74, 0.74, -0.14], [0, 3.35, 0.7, 0.82, 0.14],
  [1, 1.5, 1.34, 0.56, -0.3], [1, 2.75, -0.7, 0.78, -0.2], [1, 1.1, -0.68, 0.6, 0.16],
] as const).map(([from, down, turn, long, slant]) => ({ from, down, turn, long, slant, rib: Math.round((down / NECK) * RIBS), at: on(down, turn, 0) }));

export function wound({ down, turn, long, slant }: Wound, n: number): Part[] {
  const [flesh, ember] = [new PaintMesh(), new PaintMesh()];
  const chance = random(n * 17 + 5);
  const steps = 7;
  const middle = on(down, turn, 0);
  const folded = (p: Vec3): Vec3 => [lerp(middle[0], p[0], FOLDED), lerp(middle[1], p[1], FOLDED), lerp(middle[2], p[2], FOLDED)];
  const heart = folded(on(down, turn, -0.6));
  // Rows run along the tear: k from its one end to the other, m from one lip to the other.
  const at = (k: number, m: number, high: number): Vec3 => folded(on(down + (k - 0.5) * long, turn + (k - 0.5) * slant + m, high));
  const open = Array.from({ length: steps + 1 }, (_, i) => Math.sin((i / steps) * Math.PI) ** 0.7 * (0.8 + chance() * 0.4));
  const [rim, meat, deep]: Look[] = [{ color: C.deep, id: 50 }, { color: hex("#5a1a22"), id: 51 }, { color: hex("#35101a"), id: 52 }] as Look[];
  const jag = Array.from({ length: (steps + 1) * 2 }, () => 0.8 + chance() * 0.45);
  for (let i = 0; i < steps; i++) {
    const [k0, k1] = [i / steps, (i + 1) / steps];
    for (const side of [1, -1]) {
      const lip = (j: number, wide: number, high: number): Vec3 => at(j / steps, side * open[j]! * wide * jag[j * 2 + (side > 0 ? 0 : 1)]!, high);
      const rows = [[0.21, 0], [0.125, 0.1], [0.08, 0.08], [0.03, 0.066]] as const;
      rows.slice(0, -1).forEach(([w0, h0], r) => {
        const [w1, h1] = rows[r + 1]!;
        const [a, b, c, d] = [lip(i, w0, h0), lip(i + 1, w0, h0), lip(i + 1, w1, h1), lip(i, w1, h1)];
        const tone = r === 0 ? (i % 2 ? rim! : { color: C.scale[1]!, id: 50 }) : r === 1 ? meat! : deep!;
        away(flesh, heart, a, b, c, tone);
        away(flesh, heart, a, c, d, tone);
      });
    }
    const [a, b, c, d] = [at(k0, open[i]! * 0.034, 0.07), at(k1, open[i + 1]! * 0.034, 0.07), at(k1, open[i + 1]! * -0.034, 0.07), at(k0, open[i]! * -0.034, 0.07)];
    const glow: Look = { color: hex(i % 2 ? "#ff4a22" : "#d92d12"), id: 53 };
    away(ember, heart, a, b, c, glow);
    away(ember, heart, a, c, d, glow);
  }
  return [{ bone: `wound ${n}`, mesh: flesh }, { bone: `wound ${n}`, lit: "threat", mesh: ember }];
}
