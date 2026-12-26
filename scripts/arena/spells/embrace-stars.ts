import type { V3 } from "../../../src/arena/banisher";
import { lerp, smooth } from "../creatures/rig";
import { type Body, chance, END, LEAVES, poolAt, sizeFor, starWay, wayHome } from "./embrace-pose";

/** The little stars of Embrace: they drift up out of the pool, fly as a ribbon behind the great one into his palm, and glow there. */

const COUNT = { ribbon: 56, drift: 22, palm: 9, heal: 18, chorus: 72 } as const;
export const MOST_STARS = COUNT.ribbon + COUNT.drift + COUNT.palm + COUNT.heal + COUNT.chorus;
/** Where, how far from its middle to its points, 0.35 orange to 1 white or under 0 lavender, and how far it is turned. */
export type Spark = (x: number, y: number, z: number, size: number, heat: number, turn: number) => void;

/** How long one of the ribbon is on its way, and when it leaves. */
const FLIES = 0.4;
export const leavesAt = (i: number): number => LEAVES - 0.1 + (i / COUNT.ribbon) * (END - 0.12 - FLIES - LEAVES + 0.1);

export function drawStars(t: number, body: Body, home: V3, palm: V3, spark: Spark, upgraded = false): void {
  if (t <= 0 || t >= END) return;
  const s = sizeFor(body);
  const fades = 1 - smooth(END - 0.12, END, t);
  for (let i = 0; i < COUNT.ribbon; i++) {
    const starts = leavesAt(i);
    const k = (t - starts) / FLIES;
    if (k <= 0 || k >= 1) continue;
    const from = starWay(Math.min(starts, LEAVES), body, palm);
    // They leave from all around it, and draw together into one band that winds about the way.
    const a = i * 2.4;
    const r = 0.5 * s * (1 - smooth(0, 0.45, k)) * (0.4 + 0.6 * chance(i, 82)) + 0.13 * Math.sin(k * Math.PI);
    const [x, y, z] = wayHome(from, palm, k * k * (3 - 2 * k));
    const turn = a + k * 5;
    spark(x + Math.cos(turn) * r, Math.max(0.12, y + Math.sin(turn) * r), z, (0.09 + 0.09 * chance(i, 83)) * (1 - 0.45 * k) * Math.sin(k * Math.PI) ** 0.6 * (0.8 + 0.2 * Math.sin(t * 30 + i)), i % 5 === 0 ? -1 : 0.45 + 0.5 * chance(i, 84), i + t * 3);
  }
  for (let i = 0; i < COUNT.drift; i++) {
    const k = (t * 0.75 + chance(i, 85)) % 1;
    const size = Math.sin(k * Math.PI) * smooth(0.2, 0.45, t) * (1 - smooth(1.55, 1.9, t));
    if (size < 0.05) continue;
    const a = i * 2.4 + k * 1.4;
    const r = s * (0.5 + 0.55 * chance(i, 86)) * Math.min(1, poolAt(t)) * (1 - 0.25 * k);
    spark(Math.cos(a) * r, 0.12 + s * 1.7 * k, Math.sin(a) * r * 0.7, 0.085 * size * (0.7 + 0.6 * chance(i, 87)), i % 4 === 0 ? -1 : 0.4 + 0.5 * chance(i, 88), a);
  }
  // And some rise about him, while his wounds close.
  for (let i = 0; i < COUNT.heal; i++) {
    const k = (t - 1.8 - 0.1 * chance(i, 89)) / (END - 1.9);
    if (k <= 0 || k >= 1) continue;
    const a = i * 2.4 + k * 1.2;
    const r = 0.5 + 0.2 * chance(i, 90);
    spark(home[0] + Math.cos(a) * r, 0.15 + 1.2 * chance(i, 91) + 0.6 * k, home[2] + Math.sin(a) * r, 0.06 * Math.sin(k * Math.PI), i % 4 === 0 ? -1 : 0.5 + 0.4 * chance(i, 92), a);
  }
  // Those that have come in circle above his palm until he closes his hand.
  const here = smooth(1.84, 2, t) * fades;
  if (here > 0.02) for (let i = 0; i < COUNT.palm; i++) {
    const a = (i / COUNT.palm) * Math.PI * 2 + t * 5;
    const r = 0.17 * lerp(1.6, 1, here);
    spark(palm[0] + Math.cos(a) * r, Math.max(0.1, palm[1] + 0.1 + 0.05 * Math.sin(a * 2 + t * 4)), palm[2] + Math.sin(a) * r, 0.06 * here, i % 3 === 0 ? -1 : 0.8, a);
  }
  if (!upgraded) return;
  // Upgraded Astral Chorus: constellation star-nodes & supernova star-petal shower on burst!
  const haloEnv = smooth(0.2, 0.6, t) * (1 - smooth(1.65, END, t));
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + t * 0.9;
    const r = s * (0.95 + 0.65 * chance(i, 101));
    const y = 0.35 + (body.height + 1.3 * s) * chance(i, 102) + 0.18 * Math.sin(t * 4 + i);
    const twinkle = 0.7 + 0.45 * Math.sin(t * 9 + i * 2.1);
    spark(Math.sin(a) * r, y, Math.cos(a) * r, (0.095 + 0.065 * chance(i, 103)) * haloEnv * twinkle, i % 3 === 0 ? -1 : 0.92, a);
  }
  const novaK = (t - 1.25) / 0.8;
  if (novaK > 0 && novaK < 1) {
    const out = 1 - (1 - novaK) ** 2.2;
    const env = Math.sin(novaK * Math.PI);
    for (let i = 0; i < 40; i++) {
      const a = i * 2.399 + novaK * 1.4;
      const r = 0.5 + 5.2 * out * (0.45 + 0.55 * chance(i, 111));
      const y = Math.max(0.18, 0.4 + 3.2 * chance(i, 112) * (0.5 + 0.5 * out));
      spark(Math.sin(a) * r, y, Math.cos(a) * r, (0.11 + 0.08 * chance(i, 113)) * env, i % 4 === 0 ? -1 : 0.96, a * 2);
    }
  }
}
