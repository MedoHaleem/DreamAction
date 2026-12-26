import { Matrix4, Vector3 } from "three";
import { FINE_STROKES, hex, type Look, PaintMesh, scale, Skin, type SkinId, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { around, fine, L, light, orb, type Site, siteOf, tint } from "./opera-kit";
import { frameAt } from "./stairwell-kit";

/** What the toy theatre in the night is built from. Colours, cloth, lamps and frames are the opera's; the rest is here. */

export { around, fine, frameAt, L, light, type Look, orb, type Site, siteOf, tint, type Vec3 };
const { sin, cos, PI, hypot, max, round } = Math;

const paint = (color: string, skin: SkinId = Skin.wood): Look => ({ color: hex(color), skin });
export const T = {
  // The bench and the stage are wood, warm and worn; the tape is oilcloth; paper and card are pale.
  honey: paint("#a8713f"), amberwood: paint("#8a5733"), umber: paint("#5b3828"), pitch: paint("#33222a"),
  tape: paint("#d9b95c", Skin.plaster), tapeInk: paint("#332a35", Skin.plaster), tapeRed: paint("#a63a3a", Skin.plaster),
  paper: paint("#e8d9b8", Skin.plaster), paperBlue: paint("#6d86bd", Skin.plaster), paperNight: paint("#27356a", Skin.plaster),
  mint: paint("#4f8f85", Skin.plaster), cream: paint("#e4d4b0", Skin.stone), candy: paint("#bf4660", Skin.plaster), sugar: paint("#ecd9d0", Skin.plaster), berry: paint("#6b3a78", Skin.plaster),
  bone: paint("#e9dfc6", Skin.stone), jet: paint("#262338", Skin.stone), slab: paint("#7c8097", Skin.stone), slabDark: paint("#555b78", Skin.stone), under: paint("#2d3350", Skin.stone),
  limewood: paint("#c79a63"), limewoodDark: paint("#8f6339"), string: { color: hex("#d8c8a8"), glow: 0.16, map: FINE_STROKES } as Look,
  horse: paint("#2b3560", Skin.plaster), horseDark: paint("#1b2242", Skin.plaster), leather: paint("#a3292f", Skin.plaster), leatherLit: paint("#c2403c", Skin.plaster),
} as const;

/** Draws something built around its own zero anywhere, in any position. Round things in it need `map: FINE_STROKES`. */
export function placed(mesh: PaintMesh, place: Matrix4, draw: (piece: PaintMesh) => void): void {
  const piece = mesh.apart();
  draw(piece);
  const [p, n] = [new Vector3(), new Vector3()];
  const { data } = piece;
  for (let i = 0; i < data.length; i += STRIDE) {
    p.set(data[i]!, data[i + 1]!, data[i + 2]!).applyMatrix4(place);
    n.set(data[i + 3]!, data[i + 4]!, data[i + 5]!).transformDirection(place);
    [data[i], data[i + 1], data[i + 2], data[i + 3], data[i + 4], data[i + 5]] = [p.x, p.y, p.z, n.x, n.y, n.z];
  }
  mesh.take(piece);
}
export const at = (x: number, y: number, z: number, turn = 0, size = 1): Matrix4 => new Matrix4().makeRotationY(turn).scale(new Vector3(size, size, size)).setPosition(x, y, z);

/** A body through rings: each has a middle, half its width across x, and half its height across its way in the y-z plane. With an `arc` below PI it is a cloth over the top, open below. */
export interface Ring {
  z: number;
  y: number;
  x?: number;
  w: number;
  h: number;
}
export function tube(m: PaintMesh, rings: readonly Ring[], look: Look, n = 10, arc = PI): void {
  const named = { ...fine(look), id: look.id ?? m.freshId() };
  const turns = rings.map((_, i) => {
    const [a, b] = [rings[max(0, i - 1)]!, rings[Math.min(rings.length - 1, i + 1)]!];
    const long = hypot(b.z - a.z, b.y - a.y) || 1;
    return [(b.z - a.z) / long, (b.y - a.y) / long] as const;
  });
  const point = (i: number, k: number): [Vec3, Vec3] => {
    const { x = 0, y, z, w, h } = rings[i]!;
    const [tz, ty] = turns[i]!;
    const a = ((k * 2) / n - 1) * arc;
    const [s, c] = [sin(a), cos(a)];
    const long = hypot(s / max(w, 0.01), c / max(h, 0.01)) || 1;
    const [nx, nu] = [s / max(w, 0.01) / long, c / max(h, 0.01) / long];
    return [[x + s * w, y + c * h * tz, z - c * h * ty], [nx, nu * tz, -nu * ty]];
  };
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const [[a, na], [b, nb], [c, nc], [d, nd]] = [point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k)];
      m.tri(a, d, c, na, nd, nc, named);
      m.tri(a, c, b, na, nc, nb, named);
    }
  }
  if (arc < PI) return;
  for (const end of [0, rings.length - 1]) {
    const [tz, ty] = turns[end]!;
    const way = end ? 1 : -1;
    const normal: Vec3 = [0, ty * way, tz * way];
    const { x = 0, y, z } = rings[end]!;
    for (let k = 0; k < n; k++) {
      const [p, q] = [point(end, k)[0], point(end, k + 1)[0]];
      if (end) m.tri([x, y, z], q, p, normal, normal, normal, named);
      else m.tri([x, y, z], p, q, normal, normal, normal, named);
    }
  }
}

/** Boards side by side over a floor of the plan, a hand thick, each of its own tone. `along` is the way they run. */
export function boards(site: Site, { x, z, hw, hd }: { x: number; z: number; hw: number; hd: number }, y: number, looks: readonly Look[], { along = "z" as "x" | "z", each = 1.3, thick = 0.26, joints = true } = {}): void {
  const { mesh: m, next } = site;
  const [wide, long] = along === "z" ? [hw * 2, hd * 2] : [hd * 2, hw * 2];
  const n = max(1, round(wide / each));
  const ids = [m.freshId(), m.freshId(), m.freshId()];
  for (let i = 0; i < n; i++) {
    const off = -wide / 2 + ((i + 0.5) * wide) / n;
    const cuts = joints ? [0, 0.25 + next() * 0.5, 1] : [0, 1];
    for (let j = 0; j < cuts.length - 1; j++) {
      const [a, b] = [cuts[j]! * long - long / 2, cuts[j + 1]! * long - long / 2];
      const look = { ...tint(looks[(i + j) % looks.length]!, 0.9 + next() * 0.24), id: ids[(i + j) % 3]! };
      const [w, d] = [wide / n - 0.035, b - a - 0.03];
      if (along === "z") m.box(x + off, y - thick, z + (a + b) / 2, w, thick, d, look, "");
      else m.box(x + (a + b) / 2, y - thick, z + off, d, thick, w, look, "");
    }
  }
}
/** A skirt around a floor and beams under it, so that it has a body as seen from far away. */
export function keel(m: PaintMesh, { x, z, hw, hd }: { x: number; z: number; hw: number; hd: number }, y: number, look: Look, trim: Look, deep = 0.9): void {
  for (const s of [-1, 1]) {
    m.box(x + s * (hw - 0.02), y - deep, z, 0.24, deep - 0.02, hd * 2 + 0.2, look, "");
    m.box(x, y - deep, z + s * (hd - 0.02), hw * 2 + 0.2, deep - 0.02, 0.24, look, "");
    m.box(x + s * (hw + 0.12), y - 0.34, z, 0.08, 0.16, hd * 2 + 0.3, trim, "");
    m.box(x, y - 0.34, z + s * (hd + 0.12), hw * 2 + 0.3, 0.16, 0.08, trim, "");
  }
  const n = max(2, round(hw / 1.6));
  for (let i = 0; i <= n; i++) m.box(x - hw + 0.4 + (i * (hw * 2 - 0.8)) / n, y - deep - 0.35, z, 0.3, 0.5, hd * 2 - 0.6, look, "");
}
/** Everything here hangs: a cord from a floor's edge up into the night, with a brass ring at its foot. */
export function cord(m: PaintMesh, x: number, y: number, z: number, lean: readonly [number, number] = [0, 0], high = 46): void {
  m.lathe(x, y, z, [[0.2, 0], [0.2, 0.1], [0.09, 0.2], [0.09, 0.42], [0.16, 0.5], [0, 0.62]], L.brass, 8);
  m.bar([x, y + 0.5, z], [x + lean[0], y + high, z + lean[1]], 0.035, T.string, 4);
}
/** A low rail of turned pegs with a cord through them. */
export function rail(m: PaintMesh, points: readonly Vec3[], { each = 1.7, body = T.umber as Look, knob = L.brass as Look, rope = L.rope as Look, high = 0.86 } = {}): void {
  const [a, b] = [{ ...fine(body), id: m.freshId() }, { ...fine(knob), id: m.freshId() }];
  for (let i = 0; i < points.length - 1; i++) {
    const [p, q] = [points[i]!, points[i + 1]!];
    const n = max(1, round(hypot(q[0] - p[0], q[2] - p[2]) / each));
    const spot = (k: number): Vec3 => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, p[2] + ((q[2] - p[2]) * k) / n];
    for (let k = 0; k <= n; k++) {
      const [x, y, z] = spot(k);
      m.lathe(x, y, z, [[0.13, 0], [0.13, 0.08], [0.06, 0.16], [0.085, high * 0.5], [0.05, high - 0.12]], a, 7);
      m.lathe(x, y + high - 0.12, z, [[0.05, 0], [0.11, 0.08], [0.08, 0.18], [0, 0.22]], b, 7);
      if (k === n) continue;
      const [x1, y1, z1] = spot(k + 1);
      for (const h of [high - 0.16, high * 0.45]) m.wire([[x, y + h, z], [(x + x1) / 2, (y + y1) / 2 + h - 0.09, (z + z1) / 2], [x1, y1 + h, z1]], 0.03, rope);
    }
  }
}
/** A lantern of paper on a bent wire, that hangs from nothing one can see. */
export function paperLamp(site: Site, x: number, y: number, z: number, look: Look, k = 1, color = "#ffd08c", power = 1.1): void {
  const { mesh: m } = site;
  const shine = { ...fine(look), glow: 0.95 };
  m.lathe(x, y, z, ([[0.12, 0], [0.34, 0.12], [0.44, 0.34], [0.34, 0.58], [0.12, 0.7]] as const).map(([r, h]) => [r * k, h * k]), shine, 10);
  for (const h of [0.1, 0.34, 0.58]) m.lathe(x, y + h * k, z, ([[0.02, 0], [h === 0.34 ? 0.455 : 0.35, 0.01], [h === 0.34 ? 0.455 : 0.35, 0.03]] as const).map(([r, q]) => [r * k, q * k]), T.umber.map ? T.umber : fine(T.umber), 10);
  m.bar([x, y - 0.3 * k, z], [x, y, z], 0.03 * k, L.scarlet, 4);
  m.bar([x, y + 0.7 * k, z], [x, y + 9, z], 0.02, T.string, 3);
  light(site, x, y, z, color, power, 9);
}
/** A flat star, moon or cloud of card on a cord: scenery that hangs far out in the night. */
export function cutout(m: PaintMesh, x: number, y: number, z: number, turn: number, kind: "cloud" | "star" | "moon", k: number, look: Look): void {
  const f = frameAt(m, x, y, z, turn);
  const named = { ...look, id: m.freshId() };
  const fan = (cx: number, cy: number, points: readonly (readonly [number, number])[], out: number): void => {
    for (let i = 0; i < points.length; i++) {
      const [p, q] = [points[i]!, points[(i + 1) % points.length]!];
      for (const s of [1, -1]) f.sheet([[cx, cy, s * out], [p[0], p[1], s * out], [q[0], q[1], s * out], [cx, cy, s * out]], [0, 0, s], named);
    }
  };
  if (kind === "star") fan(0, 0, Array.from({ length: 10 }, (_, i) => [sin((i * PI) / 5) * k * (i % 2 ? 0.45 : 1), cos((i * PI) / 5) * k * (i % 2 ? 0.45 : 1)] as const), 0.06);
  if (kind === "cloud") for (const [cx, cy, r] of [[-1, 0, 0.62], [-0.2, 0.32, 0.8], [0.75, 0.1, 0.68], [1.4, -0.08, 0.42]] as const) fan(cx * k, cy * k, Array.from({ length: 14 }, (_, i) => [(cx + sin((i * PI) / 7) * r) * k, (cy + max(-0.35, cos((i * PI) / 7) * r)) * k] as const), 0.05 + r * 0.05);
  if (kind === "moon") {
    const arc = (r: number, off: number, i: number): readonly [number, number] => [sin((i / 12) * PI) * r * k + off * k, cos((i / 12) * PI) * k];
    for (let i = 0; i < 12; i++) for (const s of [1, -1]) f.sheet([[...arc(1, 0, i), s * 0.06], [...arc(1, 0, i + 1), s * 0.06], [...arc(0.42, 0, i + 1), s * 0.06], [...arc(0.42, 0, i), s * 0.06]], [0, 0, s], named);
  }
  f.bar([0, k * 0.8, 0], [0, 30, 0], 0.03, T.string, 3);
}
/** Checks of two colours over a box of the plan. */
export function checks(m: PaintMesh, { x, z, hw, hd }: { x: number; z: number; hw: number; hd: number }, y: number, looks: readonly [Look, Look], each: number, thick = 0.26): void {
  const [nx, nz] = [round((hw * 2) / each), round((hd * 2) / each)];
  const ids = [m.freshId(), m.freshId()];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const k = (i + j) % 2;
    m.box(x - hw + ((i + 0.5) * hw * 2) / nx, y - thick, z - hd + ((j + 0.5) * hd * 2) / nz, (hw * 2) / nx - 0.02, thick, (hd * 2) / nz - 0.02, { ...tint(looks[k]!, 0.92 + ((i * 7 + j * 3) % 5) * 0.035), id: ids[k]! }, "");
  }
}
/** Light and dark of one colour. */
export const lit = (look: Look, k: number): Look => ({ ...look, color: scale(look.color, k) });
