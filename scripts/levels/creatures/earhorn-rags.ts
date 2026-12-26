import { blend, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part, smooth } from "../../arena/creatures/rig";
import { among, blot, luck, net, tatters, type Tone, tones } from "./earhorn-rig";
import { piece } from "./opera-chamber";
import { mix, TURN } from "./terror-kit";

/** What all rags of the Eavesdropper are made of: their colours, and how a torn edge looks. Folds are lines of the net: a ridge is light all along, a valley dark. */

export const dun = tones("#18160f", "#2f2a20", "#464033", "#5a5243", "#726855");
export const coal = tones("#0f0e0b", "#1c1a15", "#2a2620", "#3a342b", "#4d4538");
const rust = tones("#4a3524")[0]!;
export const [dark, darker] = tones("#15130f", "#0a0907") as [Rgb, Rgb];
/** Cloth: light on the ridge of a fold, dark in its valley, with a few warm stains. `fold` is -1 to 1. */
export const rag = (colors: readonly Rgb[], p: Vec3, fold: number, seed = 0): Rgb => blend(among(colors, 0.5 + 0.5 * fold + 0.07 * blot(p, 0.5, seed)), rust, 0.6 * smooth(0.42, 0.8, blot(p, 0.9, seed + 1)) * smooth(-0.9, 0, fold));
export const inside: Tone = (p) => blend(darker, dark, 0.5 + 0.5 * blot(p, 0.4));
/** A cloth and its lining, on the same bones. */
export const lined = (list: Part[], bone: string, bend: Part["bend"]): [PaintMesh, readonly [PaintMesh, Tone]] => [piece(list, bone, "plain", bend), [piece(list, bone, "plain", bend), inside]];

/** The cloth is cut for a straighter back, two metres tall. Here it is let down over a hump that stays below the rim of the horn: what lies above the hips sinks together and is drawn in. */
const HIPS = 1.02, SINKS = 0.745;
export function letDown(list: readonly Part[]): void {
  const sunk = (y: number): number => (y > HIPS ? HIPS + (y - HIPS) * SINKS : y), narrow = (y: number): number => 1 - 0.1 * smooth(1, 1.4, y);
  for (const part of list) {
    const { mesh: { data }, bend } = part;
    for (let i = 0; i < data.length; i += 14) [data[i], data[i + 1]] = [data[i]! * narrow(data[i + 1]!), sunk(data[i + 1]!)];
    // Which bone a place follows was said of the cloth as it was cut.
    if (bend) part.bend = ([x, y, z]) => { const cut = y > HIPS ? HIPS + (y - HIPS) / SINKS : y; return bend([x / narrow(cut), cut, z]); };
  }
}

/** What makes an edge look torn: it is as thick as felt, points of every length hang from it, and here and there a thread. */
export function torn(mesh: PaintMesh, hem: readonly Vec3[], back: readonly [PaintMesh, Tone], { colors, seed, long, open, flip, threads = 0.12, thick }: { colors: readonly Rgb[]; seed: number; long: number; open?: boolean; flip?: boolean; threads?: number; thick?: boolean }): void {
  const edge: Tone = (p, r) => rag(colors, p, r ? -0.95 : 0.35, seed);
  if (thick) net(mesh, [hem, hem.map(([x, y, z]): Vec3 => { const far = Math.hypot(x, z + 0.08) || 1; return [x - (x / far) * 0.022, y - 0.012, z - ((z + 0.08) / far) * 0.022]; })], edge, { open, flip });
  const tone: Tone = (p, r) => rag(colors, p, r ? -0.75 : -0.05, seed);
  tatters(mesh, hem, (i) => long * (0.12 + 1.35 * luck(i, seed + 40) ** 2), tone, back, { open, flip });
  // A thread is one long thin splinter, seen from both sides.
  for (let i = 0; i < hem.length - 1; i++) if (luck(i, seed + 60) < threads) {
    const a = mix(hem[i]!, hem[i + 1]!, 0.25 + 0.5 * luck(i, seed + 61)), far = long * (0.8 + 0.7 * luck(i, seed + 62)), w = 0.0045;
    const tip: Vec3 = [a[0] + 0.03 * (luck(i, seed + 63) - 0.5), a[1] - far, a[2]];
    for (const turned of [false, true]) net(mesh, [[[a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2] + w]], [tip, tip]], (p) => rag(colors, p, -0.2, seed), { open: true, flip: turned });
  }
}

/** How much of a fold is there at a place along it, 0 to 1: it swells, runs thin and is lost, as no two do alike. */
export const swells = (n: number, along: number, seed: number): number => 0.5 + 0.5 * Math.sin(along * (3.5 + 2.5 * luck(n, seed)) + TURN * luck(n, seed + 1));

/** One upright fold of three lines, close together where it breaks off into its valley, wide where it runs out: where they lie in it, how far each stands out, and how light it is. */
const LINES = [[0, -1, -0.95], [0.27, 0.95, 0.6], [0.66, 0.3, -0.05]] as const;
/** `count` upright folds round a skirt, or across a tail: where line `i` lies, 0 to 1, and what it is `k` of the way down. */
export const upright = (i: number, k: number, count: number, seed: number): { at: number; out: number; light: number } => {
  const n = Math.floor(i / 3), [lies, out, light] = LINES[i % 3]!, from = 0.45 * luck(n, seed) - 0.15;
  // One is three times as wide as another.
  const begins = (m: number): number => (m <= 0 || m >= count ? m : m + 0.62 * (luck(m, seed + 5) - 0.5));
  const deep = smooth(from, from + 0.4, k) * (0.4 + 0.6 * swells(n, k * 1.6, seed + 2));
  return { at: lerp(begins(n), begins(n + 1), lies) / count, out: out * deep, light: light * (0.25 + 0.75 * deep) };
};
