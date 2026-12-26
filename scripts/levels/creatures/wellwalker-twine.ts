import { blend, cross, FINE_STROKES, norm, PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Part } from "../../arena/creatures/rig";
import { curve } from "./sculpt";

/** Rope: three strands laid round each other, light where they stand out and dark where they meet, and a skin that bends with the bones along it. */

export interface Twine {
  /** Metres from one ring of corners to the next, for each piece between two bones where they differ; and how far the strands turn from one to the next. */
  gap?: number | readonly number[];
  lay?: number;
  strands?: number;
  /** Colours of a strand's back and of the groove between two, at a point `along` it, 0..1. */
  tone?(along: number, p: Vec3): readonly [Rgb, Rgb];
  /** Pieces of bones it hangs on: at which of its points each bone sits. Without them it is one piece of `bone`. */
  on?: readonly { bone: string; point: number }[];
  /** Closed at its first end, and at its last. */
  ends?: readonly [boolean, boolean];
}
interface Ring { points: Vec3[]; middle: Vec3; along: number; node: number }

/** A rope through points of [x, y, z, how thick]. */
export function twine(list: Part[], bone: string, line: readonly (readonly number[])[], tones: readonly [Rgb, Rgb], { gap = 0.08, lay = 1.12, strands = 3, tone, on = [], ends = [false, true] }: Twine = {}): void {
  const FINE = 8;
  const fine = curve(line, FINE);
  const sides = strands * 2;
  // Rings fall on the bones, so that no piece ends between two of them.
  const stops = [...new Set([0, ...on.map(({ point }) => point * FINE), fine.length - 1])].sort((a, b) => a - b);
  const at: number[] = [0];
  for (let i = 1; i < stops.length; i++) {
    const [from, to] = [stops[i - 1]!, stops[i]!];
    const far = [0];
    for (let k = from + 1; k <= to; k++) far.push(far[far.length - 1]! + Math.hypot(...[0, 1, 2].map((c) => fine[k]![c]! - fine[k - 1]![c]!)));
    const n = Math.max(1, Math.round(far[far.length - 1]! / (typeof gap === "number" ? gap : gap[Math.min(i, gap.length) - 1]!)));
    for (let k = 1; k <= n; k++) {
      const want = (far[far.length - 1]! * k) / n;
      const next = Math.max(1, far.findIndex((v) => v >= want - 1e-9));
      at.push(from + next - 1 + (want - far[next - 1]!) / (far[next]! - far[next - 1]! || 1));
    }
  }
  const read = (k: number): number[] => {
    const i = Math.min(fine.length - 2, Math.floor(k));
    return fine[i]!.map((v, c) => v + (fine[i + 1]![c]! - v) * (k - i));
  };
  let side: Vec3 | null = null;
  const rings = at.map((k, j): Ring => {
    const p = read(k);
    const [a, b] = [read(Math.max(0, k - 1)), read(Math.min(fine.length - 1, k + 1))];
    const way = norm([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]);
    const v = norm(cross(way, side ?? (Math.abs(way[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0])));
    side = cross(v, way);
    const u = side;
    const points = Array.from({ length: sides }, (_, s): Vec3 => {
      const angle = (s / sides) * Math.PI * 2 + j * lay;
      const r = p[3]! * (s % 2 ? 0.88 : 1.07);
      return [0, 1, 2].map((c) => p[c]! + (u[c]! * Math.cos(angle) + v[c]! * Math.sin(angle)) * r) as unknown as Vec3;
    });
    // Between which two bones it lies, and how far from the first to the second.
    let node = 0;
    if (on.length > 1) {
      const n = Math.max(0, on.filter(({ point }) => point * FINE <= k + 1e-6).length - 1);
      const next = on[n + 1];
      node = next && on[n]!.point * FINE <= k ? n + Math.min(1, (k - on[n]!.point * FINE) / ((next.point - on[n]!.point) * FINE)) : n;
    }
    return { points, middle: [p[0]!, p[1]!, p[2]!], along: k / (fine.length - 1), node };
  });
  const pieces = new Map<string, PaintMesh>();
  const shares = new Map<string, number>();
  const key = (n: number, p: Vec3): string => `${n}|${p.map((v) => Math.round(v * 5000)).join()}`;
  const meshOf = (n: number): PaintMesh => {
    const name = on[n]?.bone ?? bone;
    const known = pieces.get(name);
    if (known) return known;
    const mesh = new PaintMesh();
    pieces.set(name, mesh);
    const next = on[n + 1]?.bone;
    list.push({ bone: name, mesh, lit: "plain", ...(next && { bend: (p: Vec3) => ({ bone: next, share: shares.get(key(n, p)) ?? 0 }) }) });
    return mesh;
  };
  const lookOf = (color: Rgb) => ({ color, skin: Skin.wood, map: FINE_STROKES });
  const paintOf = (ring: Ring, s: number): Rgb => {
    const [light, dark] = tone?.(ring.along, ring.points[s]!) ?? tones;
    return s % 2 ? dark : light;
  };
  for (let j = 0; j + 1 < rings.length; j++) {
    const [a, b] = [rings[j]!, rings[j + 1]!];
    const n = Math.min(Math.max(0, on.length - 1), Math.floor((a.node + b.node) / 2 + 1e-6));
    const mesh = meshOf(n);
    for (const ring of [a, b]) for (const p of [...ring.points, ring.middle]) shares.set(key(n, p), Math.min(1, Math.max(0, ring.node - n)));
    const corner = (ring: Ring, s: number): void => mesh.vertex(ring.points[s % sides]!, norm([0, 1, 2].map((c) => ring.points[s % sides]![c]! - ring.middle[c]!) as unknown as Vec3), lookOf(paintOf(ring, s % sides)));
    for (let s = 0; s < sides; s++) {
      // Cut along the strands, so that they run round it as ridges and not as teeth.
      for (const [ring, k] of [[a, s], [a, s + 1], [b, s], [a, s + 1], [b, s + 1], [b, s]] as const) corner(ring, k);
      if (j === 0 && ends[0]) [[a.middle, 1], [a.points[(s + 1) % sides]!, 0], [a.points[s]!, 0]].forEach(([p]) => mesh.vertex(p as Vec3, [0, 1, 0], lookOf(paintOf(a, 1))));
      if (j === rings.length - 2 && ends[1]) [b.points[s]!, b.points[(s + 1) % sides]!, b.middle].forEach((p) => mesh.vertex(p, [0, 1, 0], lookOf(blend(paintOf(b, 0), paintOf(b, 1), 0.5))));
    }
  }
}
