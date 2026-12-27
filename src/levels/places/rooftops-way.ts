import type { Spot } from "../ground";

/** The way over the Loose Rooftops, from the washing to the water tower; and its metres, told by its corners. */

const C = (x: number, y: number, z: number): Spot => ({ x, y, z });
/** The dovecote, round the outside of which a stair winds: its middle, the radius of its wall and of the stair's edge, and how high it goes. */
export const DOVECOTE = { x: -12, z: 64, r0: 5.5, r1: 8.5, walks: 7, y: 2.2, rise: 6, from: Math.PI / 2, to: Math.PI * 2 } as const;
/** The crane, which was there from the start: where it stands, how far out its hook hangs, and by which headings it carries him. */
export const HOOK = { x: 34, z: 160, r: 20.8, y: 12, from: Math.PI / 4, to: Math.atan2(13.7 - 34, 155.3 - 160) } as const;
export const onHook = (heading: number): { x: number; z: number } => ({ x: HOOK.x + Math.sin(heading) * HOOK.r, z: HOOK.z + Math.cos(heading) * HOOK.r });

const stair = Array.from({ length: 13 }, (_, i): Spot => {
  const a = DOVECOTE.from + ((DOVECOTE.to - DOVECOTE.from) * i) / 12;
  return C(DOVECOTE.x + Math.sin(a) * DOVECOTE.walks, DOVECOTE.y + (DOVECOTE.rise * i) / 12, DOVECOTE.z + Math.cos(a) * DOVECOTE.walks);
});
const ride = Array.from({ length: 13 }, (_, i): Spot => ({ ...onHook(HOOK.from + ((HOOK.to - HOOK.from) * i) / 12), y: HOOK.y }));

export const path: readonly Spot[] = [
  C(2, 0, -2), C(0, 0, 3), C(0, 0, 13), C(0, 0.4, 17.4), C(0, 0.4, 25), C(2, 0.4, 29.6),
  C(2, 0.9, 34.4), C(3.6, 0.9, 38.6), C(4.6, 0.9, 43.6), C(8.4, 0.9, 47.5), C(13, 0.9, 47.5),
  C(22, 1.4, 47.5), C(26.5, 1.4, 49), C(26.5, 1.4, 51.8), C(26.5, 2.6, 55.8), C(26, 2.6, 60.4),
  // Out by the west, over the aerial, and up round the dovecote.
  C(21.6, 2.6, 58.2), C(18.5, 2.6, 58.6), C(12.6, 2.2, 58.6), C(7, 2.2, 61.4), C(0.6, 2.2, 64),
  ...stair,
  C(-12, 8.2, 77.6), C(-12, 8.2, 96), C(-12, 8.4, 102), C(-10, 8.6, 109), C(-4.4, 8.6, 109), C(11.5, 8.6, 109),
  C(11.5, 6.5, 98), C(8.4, 6.5, 91), C(12.6, 6.5, 82.6), C(15.4, 4.1, 70.6),
  // Down to the loft again, and through it.
  C(19.8, 2.6, 66.8), C(26, 2.6, 66.6), C(26, 2.6, 69.5),
  C(26, 3.2, 74.5), C(28.3, 3.2, 76.8), C(26, 3.2, 79.4), C(26, 3.2, 103.5), C(21, 3.3, 114), C(21, 3.6, 129.2), C(21, 3.6, 134.2),
  C(25.2, 3.6, 134.2), C(25.2, 3.4, 141.4), C(29.4, 3.4, 141.4),
  // The house that turns over: round its hut, in by the north, out by the south.
  C(37, 3, 141.4), C(39.4, 3, 146.3), C(43, 3, 146.3), C(43, 3, 141.4), C(43, 3, 136.6), C(48.2, 3, 137.2), C(50, 3, 141.4),
  C(61.5, 0, 141.4), C(66, 0, 137.4), C(72.6, 0, 144.6), C(77.2, 0, 141.4),
  C(84.7, -1.2, 139), C(94, -2.2, 137), C(104, -3.2, 139.4), C(102.6, -3.6, 149.6), C(101, -4, 157.6), C(101, -4, 171.8), C(101, -4, 178),
  C(101, 11, 178), C(72.6, 11, 178), C(65, 11, 181), C(61, 11, 177), C(56.6, 11, 174.7),
  ...ride,
  C(13.7, 3.8, 155.3), C(13.7, 3.8, 159.7), C(13.7, 4.4, 163.6), C(13.7, 4.4, 168.4),
];

const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** Metres along the way as far as one of its corners, told by where that is, and some more. */
export function upTo(x: number, y: number, z: number, more = 0): number {
  const corner = path.findIndex((one) => far(one, { x, y, z }) < 0.02);
  if (corner < 0) throw new Error(`The way has no corner at ${x}, ${y}, ${z}`);
  return path.slice(1, corner + 1).reduce((s, to, i) => s + far(path[i]!, to), 0) + more;
}

/** Pigeon holes in the wall of the dovecote, by heading, in which the wind does not find him. */
export const NICHES = [1.12, 1.36, 1.6].map((k) => k * Math.PI);
export function inNiche({ x, z }: { x: number; z: number }): boolean {
  const [dx, dz] = [x - DOVECOTE.x, z - DOVECOTE.z];
  const a = (Math.atan2(dx, dz) + Math.PI * 2) % (Math.PI * 2);
  return Math.hypot(dx, dz) < DOVECOTE.r0 + 1.1 && NICHES.some((niche) => Math.abs(a - niche) < 0.13);
}
