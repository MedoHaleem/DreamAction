import { blend, cross, FINE_STROKES, hex, type Look, norm, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { FACE, HANDS, MOUTH } from "./tucked-body";
import { netOver } from "./tucked-net";
import { flatAt, HALF, hangs, inTear, LONG, PAN, TEAR } from "./tucked-lay";
import { between, cloth, COLS, flatOf, nodeAt, ROWS } from "./tucked-sheet";
import { TURN } from "./terror-kit";

/** The sheet as triangles, cut into what each bone pulls at. */

const MOST = 2930;
/** What pulls at the sheet beside the bed itself: how near on the flat sheet a point goes along fully, and where that ends. */
type Pull = "face" | "hand-1" | "hand1" | "pan" | "rim";
const near = ([a, b]: readonly [number, number], [x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number]): number => {
  const [u, v] = [x1 - x0, y1 - y0];
  const k = Math.min(1, Math.max(0, ((a - x0) * u + (b - y0) * v) / (u * u + v * v || 1)));
  return Math.hypot(a - x0 - u * k, b - y0 - v * k);
};
const spots = (() => {
  const [f0, f1] = [flatAt(FACE.at[0] - 0.03, 0.62), flatAt(FACE.at[0] + 0.01, 0.4)];
  const palm = (s: -1 | 1): [[number, number], [number, number]] => [flatAt(HANDS[s].at[0], HANDS[s].at[1] + 0.09), flatAt(HANDS[s].at[0] + s * 0.02, HANDS[s].at[1] - 0.07)];
  const pan = flatAt(PAN[0], PAN[1]);
  return [["face", f0, f1, 0.13, 0.21], ["hand-1", ...palm(-1), 0.085, 0.155], ["hand1", ...palm(1), 0.085, 0.155], ["pan", pan, pan, 0.12, 0.19]] as const;
})();
/** Who pulls at a place, and how much. The one that is nearest has it alone, and all let go where two meet. */
function pullAt(at: readonly [number, number], y: number): [Pull, number] {
  const far = spots.map(([name, p, q, full, none]) => ({ name, d: near(at, p, q) / none, share: 1 - smooth(full, none, near(at, p, q)) })).sort((a, b) => a.d - b.d);
  const [one, two] = [far[0]!, far[1]!];
  if (one.d < 1) return [one.name, one.share * smooth(0.02, 0.3, two.d - one.d)];
  const edge = Math.max(smooth(0.9, 1.035, y), smooth(HALF - 0.14, HALF - 0.01, Math.abs(at[0])));
  return ["rim", edge];
}

interface Corner { p: Vec3; n: Vec3; look: Look; pull: Pull; share: number; jaw: number }
export function sheet(list: Part[]): void {
  const { places, normals, colours, flesh } = cloth();
  const size = COLS * ROWS;
  const extra = TEAR.length;
  const wide = 6;
  const [flat, is, matters] = [new Float64Array((size + extra) * 2), new Float64Array((size + extra) * wide), new Float64Array(size + extra)];
  const [p, n, c]: [Vec3[], Vec3[], Rgb[]] = [[...places], [...normals], [...colours]];
  // The edge of the tear lies between the points that are known.
  for (const at of TEAR) {
    p.push(between(places, at));
    n.push(between(normals, at));
    c.push(blend(hex("#17100f"), between(colours, at), 0.15));
  }
  const flats = p.map((_, i): readonly [number, number] => (i < size ? flatOf(i) : TEAR[i - size]!));
  flats.forEach(([a, b], i) => {
    // A hair's breadth off the grid, so that no four of them lie on one circle.
    const jog = i < size && Math.abs(a) < HALF - 1e-6 && b > 1e-6 && b < LONG - 1e-6 ? 2e-4 : 0;
    // Along the sides and behind, the folds run one way: there the net is laid out shorter along them, so that its triangles are long.
    const aside = Math.max(0, Math.abs(a) - 0.3);
    flat.set([Math.sign(a) * (Math.min(0.3, Math.abs(a)) + aside * (1 - 0.6 * smooth(0.35, 0.8, b))) + jog * Math.sin(i * 12.9), Math.min(b, 1.8) + Math.max(0, b - 1.8) * 0.55 + jog * Math.sin(i * 7.7)], i * 2);
    is.set([...p[i]!, ...c[i]!.map((v) => Math.sqrt(v) * 0.06)], i * wide);
    // Nobody sees the middle of it from below for longer than a blink.
    const under = smooth(0.5, 0.25, Math.abs(a)) * smooth(0.82, 1, b) * smooth(1.6, 1.35, b);
    matters[i] = i < size && inTear(a, b) ? 0 : (0.75 + 0.25 * smooth(1.1, 0.8, b)) * (1 - 0.7 * under) * (1 + 3 * (i < size ? flesh[i]! : 0));
  });
  const keep = [nodeAt(0, 0), nodeAt(COLS - 1, 0), nodeAt(COLS - 1, ROWS - 1), nodeAt(0, ROWS - 1)];
  for (let i = 9; i < COLS - 5; i += 9) keep.push(nodeAt(i, 0), nodeAt(i, ROWS - 1));
  for (let j = 9; j < ROWS - 5; j += 9) keep.push(nodeAt(0, j), nodeAt(COLS - 1, j));
  for (let i = 0; i < extra; i++) keep.push(size + i);
  // Lines of the face that must be clean: round the hollows of the eyes, the mouth, and where his skin ends.
  const rings = [[3.25, 0, 2.5, 2, 9], [-3.25, 0, 2.5, 2, 9], [3.25, 0, 3.9, 3.1, 9], [-3.25, 0, 3.9, 3.1, 9], [0, MOUTH[1], 2.4, 3.1, 10], [0, MOUTH[1], 3.8, 4.6, 12], [0, -1.6, 7.3, 11.4, 22], [0, -1.6, 8.6, 13, 22]] as const;
  const nearby = places.flatMap((at, i) => { const [x, y, z] = FACE.into(at); return flats[i]![1] < 0.95 && z > -3 && Math.hypot(x, y) < 18 && !inTear(...flats[i]!) ? [[i, x, y] as const] : []; });
  for (const [x, y, wide, long, count] of rings) for (let n = 0; n < count; n++) {
    const [u, v] = [x + Math.sin((n / count) * TURN) * wide, y + Math.cos((n / count) * TURN) * long];
    const [best] = nearby.reduce((one, two) => (Math.hypot(two[1] - u, two[2] - v) < Math.hypot(one[1] - u, one[2] - v) ? two : one));
    if (!keep.includes(best)) keep.push(best);
  }
  const net = netOver({ flat, is, wide, matters }, keep, MOST).filter((tri) => {
    const [a, b] = [0, 1].map((k) => tri.reduce((sum, i) => sum + flats[i]![k]!, 0) / 3) as [number, number];
    // Along the rails the outline bends inwards, and the net would span the bend.
    return !inTear(a, b) && !tri.every((i) => Math.abs(flats[i]![0]) > HALF - 1e-6);
  }).map(([i, j, k]): [number, number, number] => [i, k, j]);
  // Light falls on it as the net lies and not as the finest wrinkle of the cloth below would have it, or it would be all specks.
  const lie = new Map<number, Vec3>();
  for (const tri of net) {
    const [u, v, w] = tri.map((i) => p[i]!) as [Vec3, Vec3, Vec3];
    const way = cross([v[0] - u[0], v[1] - u[1], v[2] - u[2]], [w[0] - u[0], w[1] - u[1], w[2] - u[2]]);
    for (const i of tri) { const was = lie.get(i) ?? [0, 0, 0]; lie.set(i, [was[0] + way[0], was[1] + way[1], was[2] + way[2]]); }
  }
  for (const [i, way] of lie) n[i] = norm(way);
  const corners = new Map<number, Corner>();
  for (const i of net.flat()) if (!corners.has(i)) {
    const [pull, share] = pullAt(flats[i]!, hangs(...flats[i]!)[1]);
    const [x, y] = FACE.into(p[i]!);
    corners.set(i, { p: p[i]!, n: n[i]!, look: { color: c[i]!, skin: Skin.awning, map: FINE_STROKES }, pull, share, jaw: smooth(-5, -10, y) * smooth(-17, -13.5, y) * smooth(10, 6, Math.abs(x)) });
  }
  // A triangle follows two bones at most: where two pulls would meet in one, the weaker lets go.
  for (let turn = 0; turn < 3; turn++) for (const tri of net) {
    const held = tri.map((i) => corners.get(i)!).filter(({ share }) => share > 0).sort((a, b) => b.share - a.share);
    for (const other of held) if (other.pull !== held[0]!.pull) other.share = 0;
  }
  const own = (tri: readonly number[]): "core" | Pull => {
    const all = tri.map((i) => corners.get(i)!);
    if (all.every(({ pull, share }) => pull === "face" && share > 0.999)) return "core";
    return all.find(({ share }) => share > 0)?.pull ?? "rim";
  };
  const kinds = net.map(own);
  net.forEach((tri, i) => { if (kinds[i] !== "core") for (const k of tri) corners.get(k)!.jaw = 0; });
  const key = (at: Vec3): string => at.map((v) => v.toFixed(5)).join();
  const shares = new Map([...corners.values()].map((corner) => [key(corner.p), corner]));
  for (const kind of ["rim", "face", "hand-1", "hand1", "pan", "core"] as const) {
    const mesh = piece(list, kind === "core" ? "face" : "belly", "sculpt", (at) => {
      const corner = shares.get(key(at))!;
      return kind === "core" ? { bone: "jaw", share: corner.jaw } : { bone: kind === "rim" ? "bed" : kind, share: corner.pull === kind ? corner.share : 0 };
    });
    net.forEach((tri, i) => {
      if (kinds[i] === kind) for (const k of tri) { const { p: at, n: way, look } = corners.get(k)!; mesh.vertex(at, way, look); }
    });
  }
  dark(list);
}

/** Behind the gaps at the rails there is nothing but night: no mattress, and no inside to look into. */
function dark(list: Part[]): void {
  const mesh = piece(list, "bed", "sculpt");
  const black: Look = { color: hex("#0b080d"), skin: Skin.plain, map: FINE_STROKES };
  const rim = Array.from({ length: 24 }, (_, i): Vec3 => {
    const w = (i / 24) * TURN;
    return [Math.max(-1, Math.min(1, 1.4 * Math.sin(w))) * 0.525, 0, Math.max(-1, Math.min(1, 1.4 * Math.cos(w))) * 0.87];
  });
  const [high, low] = [1.09, 0.86].map((y) => rim.map(([x, , z]): Vec3 => [x * (z > 0.7 ? (y < 1 ? 0.88 : 1) : 0.86), y, z * (y > 1 ? 1 : z > 0 ? 0.88 : 0.6)]));
  rim.forEach((_, i) => {
    const j = (i + 1) % rim.length;
    facet(mesh, low![i]!, low![j]!, high![j]!, black);
    facet(mesh, low![i]!, high![j]!, high![i]!, black);
  });
}
