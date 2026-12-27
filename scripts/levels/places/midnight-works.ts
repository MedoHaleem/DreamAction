import { Matrix4 } from "three";
import { BARREL, BRIDGE, KEY, LINK, RIBBON } from "../../../src/levels/places/midnight-west-plan";
import type { PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { around, cord, fine, type Look, frameAt, L, light, orb, paperLamp, placed, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";
import { cog } from "./stairwell-kit";

/** The music box that plays the whole night: a ruler for a bridge, the band of brass with its pins, the great key, and the punched ribbon of its tune. */

const { sin, cos, PI } = Math;
const TOP = 7.6;
/** Where the ribbon is punched: along its two pieces, metres to the side. They light up in time while the tune runs. */
export const HOLES: readonly { x: number; y: number; z: number; turn: number; nth: number }[] = RIBBON.flatMap(({ x, z, hw, hd, turn, y, rise }, piece) =>
  Array.from({ length: 26 }, (_, i) => {
    const long = -hd + 0.6 + Math.floor(i / 2) * ((hd * 2 - 1.2) / 12.5);
    const side = [-1.7, 0.3, 1.1, -0.6, 1.8, -1.2, 0.9][(i * 3 + piece) % 7]! * (hw / 2.6);
    return { x: x + side * cos(turn) + long * sin(turn), y: y + (rise * (long + hd)) / (2 * hd) + 0.012, z: z - side * sin(turn) + long * cos(turn), turn, nth: piece * 26 + i };
  }));

/** A wheel that stands upright, its axle along z or along a heading. */
const wheel = (m: PaintMesh, x: number, y: number, z: number, r: number, turn: number, look: Look, thick = 0.5): void => {
  const [s, c] = [sin(turn), cos(turn)];
  for (const w of [1, -1]) cog(m, { o: [x + s * (thick / 2) * w, y, z + c * (thick / 2) * w], u: [c * w, 0, -s * w], v: [0, 1, 0], n: [s * w, 0, c * w] }, { teeth: Math.round(r * 6), r, tall: 0.34, rim: r * 0.72, thick: w > 0 ? thick : 0.02, spokes: 5, hub: r * 0.2, tone: look.color });
};

function ruler(site: Site): void {
  const { mesh: m } = site;
  const { x, z, hw, hd } = BRIDGE;
  m.box(x, TOP - 0.3, z, hw * 2, 0.3, hd * 2, T.tape, "");
  m.box(x - hw + 0.12, TOP + 0.002, z, 0.24, 0.02, hd * 2, L.brass, "");
  for (let i = 0; i <= 52; i++) m.box(x + hw - (i % 10 ? (i % 5 ? 0.24 : 0.4) : 0.62), TOP + 0.002, z - hd + 0.1 + i * 0.195, i % 10 ? (i % 5 ? 0.48 : 0.8) : 1.24, 0.012, i % 10 ? 0.035 : 0.06, L.ink, "");
  for (const s of [-1, 1]) rail(m, [[x + s * (hw - 0.08), TOP, z - hd + 0.5], [x + s * (hw - 0.08), TOP, z + hd - 0.6]], { body: T.candy, each: 1.5 });
  m.lathe(x, TOP - 0.31, z + hd - 0.7, [[0.3, 0.29], [0.3, 0.325], [0, 0.33]], L.ink, 12);
  paperLamp(site, x - hw - 0.6, TOP + 3.2, z, T.candy, 0.8, "#ffc08c", 1.3);
}

/** The band runs over two drums; its slats and pins are drawn by the moves. Here: drums, frames, combs and what drives them. */
function barrel(site: Site): void {
  const { mesh: m } = site;
  const { x, z, hw, hd } = BARREL;
  const r = 2.3;
  for (const s of [-1, 1]) {
    const cx = x + s * (hw - r - 0.1);
    placed(m, new Matrix4().makeRotationX(PI / 2).setPosition(cx, TOP - r - 0.12, z), (p) => p.lathe(0, 0, 0, [[0, -hd + 0.1], [r - 0.1, -hd + 0.1], [r - 0.1, hd - 0.1], [0, hd - 0.1]], tint(L.bronze, 0.9), 20));
    for (const e of [-1, 1]) wheel(m, cx, TOP - r - 0.12, z + e * (hd + 0.1), r + 0.1, 0, L.brass, 0.3);
  }
  // Two cheeks of dark wood carry it, with a brass edge that is seen from afar.
  for (const e of [-1, 1]) {
    m.box(x, TOP - 1.2, z + e * (hd - 0.12), hw * 2 - 1, 0.95, 0.24, T.umber, "");
    m.box(x, TOP - 0.22, z + e * (hd - 0.1), hw * 2, 0.24, 0.26, L.gilt, "");
    m.box(x, TOP - 4.6, z + e * (hd - 0.12), hw * 2 - 1, 0.5, 0.3, T.umber, "");
    for (let i = 0; i < 8; i++) m.box(x - hw + 1.6 + i * 3.4, TOP - 4.6, z + e * (hd - 0.12), 0.3, 4, 0.34, T.pitch, "");
    for (let i = 0; i < 14; i++) orb(m, x - hw + 1 + i * 1.9, TOP - 0.7, z + e * (hd + 0.03), 0.1, L.gilt, 5);
  }
  // The lower run of the band.
  m.box(x, TOP - 2 * r - 0.32, z, hw * 2 - r * 2, 0.18, hd * 2 - 0.6, L.brass, "");
  // The comb: steel teeth, long for the deep notes, that hang from a bridge high enough to walk under.
  const comb = 95.4;
  for (const e of [-1, 1]) m.lathe(comb, TOP - 0.1, z + e * (hd + 0.3), [[0.4, 0], [0.4, 0.3], [0.2, 0.6], [0.2, 4.2], [0.36, 4.5], [0.36, 4.9], [0, 5.1]], L.iron, 10);
  m.box(comb, TOP + 4.1, z, 0.8, 0.5, hd * 2 + 1, L.brass, "");
  for (let i = 0; i < 24; i++) {
    const long = 0.7 + (i / 23) * 1.1;
    m.box(comb, TOP + 4.1 - long, z - hd + 0.3 + (i * (hd * 2 - 0.6)) / 23, 0.09, long, 0.3, L.steel, "");
  }
  for (const e of [-1, 1]) light(site, comb, TOP + 3.4, z + e * 3.4, "#ffd08c", 1.5, 10);
  for (const px of [77, 86]) for (const e of [-1, 1]) {
    m.lathe(px, TOP - 0.2, z + e * (hd + 0.24), [[0.16, 0], [0.07, 0.3], [0.06, 2.6], [0.14, 2.7]], L.iron, 8);
    orb(m, px, TOP + 2.8, z + e * (hd + 0.24), 0.26, L.lamp, 8);
    light(site, px, TOP + 2.8, z + e * (hd - 0.3), "#ffcf90", 1.25, 9);
  }
  // What turns it: wheels in each other below, down into the dark.
  for (const [wx, wy, wr, look] of [[82, 1.4, 3.2, L.bronze], [88.4, -0.6, 3.6, L.brass], [94.2, 1.6, 2.6, L.bronze], [84.6, -5.4, 3, L.brass]] as const) wheel(m, wx, wy, z, wr, 0, look, 0.7);
  for (const [px, pz] of [[x - hw, z - hd], [x + hw, z - hd], [x - hw, z + hd], [x + hw, z + hd]] as const) cord(m, px, TOP - 0.2, pz);
  m.box(LINK.x, TOP - 0.24, LINK.z, LINK.hw * 2 + 0.1, 0.24, LINK.hd * 2, L.steel, "");
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) orb(m, LINK.x - 1.4 + i * 0.7, TOP, LINK.z + s * (LINK.hd - 0.2), 0.08, L.gilt, 5);
}

/** The plate under the great key: rings of brass and wood, twelve bolts, and the shaft that goes up to its wings. */
function plate(site: Site): void {
  const { mesh: m } = site;
  const { x, z, r } = KEY;
  const rings = [[r, 7.6, T.umber], [7.6, 7.2, L.gilt], [7.2, KEY.plate + 0.3, T.amberwood], [KEY.plate + 0.3, KEY.plate - 0.1, L.gilt], [KEY.plate - 0.1, 2.2, T.honey], [2.2, 1.8, L.brass], [1.8, 0, L.bronze]] as const;
  const n = 48;
  for (const [out, into, look] of rings) {
    const ids = [m.freshId(), m.freshId()];
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i * PI * 2) / n, ((i + 1) * PI * 2) / n];
      const p = (t: number, q: number): Vec3 => [x + sin(t) * q, TOP, z + cos(t) * q];
      const wood = look.map === undefined;
      m.quad(p(a, out), p(b, out), p(b, into), p(a, into), { ...(wood ? tint(look, i % 4 < 2 ? 1 : 0.84) : look), id: ids[wood && i % 4 < 2 ? 0 : 1]! }, [0, 1, 0]);
    }
  }
  m.lathe(x, TOP - 1.5, z, [[0, 0], [r - 1.6, 0], [r - 0.3, 0.7], [r, 0.8], [r + 0.12, 0.9], [r + 0.12, 1.3], [r, 1.49]], fine(T.umber), 40);
  m.lathe(x, TOP - 0.62, z, [[r + 0.1, 0], [r + 0.2, 0.06], [r + 0.2, 0.26], [r + 0.1, 0.32]], L.gilt, 40);
  around(12, (a) => m.lathe(x + sin(a) * 8.2, TOP, z + cos(a) * 8.2, [[0.24, 0], [0.24, 0.06], [0.14, 0.13], [0, 0.14]], L.brass, 6));
  // Under it a spring barrel, coil in coil, and a wheel that goes down.
  m.lathe(x, TOP - 6.5, z, [[0, 0], [2.4, 0.2], [5.4, 0.6], [5.6, 1], [5.6, 4.6], [5.2, 5]], tint(L.bronze, 0.8), 28);
  for (let i = 0; i < 4; i++) m.lathe(x, TOP - 5.4 + i * 1, z, [[5.6, 0], [5.76, 0.08], [5.76, 0.26], [5.6, 0.34]], L.gilt, 28);
  // The shaft, and pegs to stand behind.
  m.lathe(x, TOP, z, [[0.96, 0], [0.96, 0.4], [0.74, 0.7], [0.74, 4.6], [0.9, 4.8], [0.9, 5.2], [0.6, 5.4]], L.brass, 14);
  for (const h of [1.3, 2.2, 3.1]) m.lathe(x, TOP + h, z, [[0.75, 0], [0.86, 0.07], [0.86, 0.2], [0.75, 0.27]], L.gilt, 14);
  for (const [px, pz] of [[66.5, -46.6], [56.8, -34.4]] as const) {
    m.lathe(px, TOP, pz, [[0.8, 0], [0.8, 0.24], [0.6, 0.34], [0.6, 1.7], [0.74, 1.9], [0.5, 2.6], [0, 2.7]], fine(T.candy), 12);
    m.wire(Array.from({ length: 40 }, (_, i): Vec3 => [px + sin(i * 0.8) * 0.66, TOP + 0.5 + i * 0.028, pz + cos(i * 0.8) * 0.66]), 0.06, L.gilt, 4);
  }
  // Lamps round the rim, on bent necks, with the light on the plate.
  for (const deg of [25, 95, 160, 215, 330]) {
    const a = (deg * PI) / 180;
    const [px, pz] = [x + sin(a) * 8.7, z + cos(a) * 8.7];
    m.wire([[px, TOP - 0.2, pz], [px + sin(a) * 0.4, TOP + 2.4, pz + cos(a) * 0.4], [px, TOP + 3.6, pz], [px - sin(a) * 1.1, TOP + 3.7, pz - cos(a) * 1.1]], 0.07, L.iron, 5);
    m.lathe(px - sin(a) * 1.1, TOP + 3.2, pz - cos(a) * 1.1, [[0.4, 0], [0.34, 0.08], [0.12, 0.4], [0, 0.44]], fine(T.mint), 10);
    orb(m, px - sin(a) * 1.1, TOP + 3.2, pz - cos(a) * 1.1, 0.16, L.lamp, 7);
    light(site, px - sin(a) * 1.4, TOP + 3.1, pz - cos(a) * 1.4, "#ffcb84", 1.45, 9);
  }
  // The string of the hand is wound on here and runs away over the void.
  m.wire(Array.from({ length: 30 }, (_, i): Vec3 => [x + sin(i * 0.7) * 0.8, TOP + 3.6 + i * 0.03, z + cos(i * 0.7) * 0.8]), 0.05, T.string, 4);
  m.bar([x - 0.7, TOP + 4.4, z], [4, 27, -48], 0.035, T.string, 4);
  for (const deg of [0, 90, 180, 270]) cord(m, x + sin((deg * PI) / 180) * 8.9, TOP - 0.4, z + cos((deg * PI) / 180) * 8.9);
}

/** The tune: a long strip of punched paper that runs from the plate down to the carousel. */
function ribbon(site: Site): void {
  const { mesh: m } = site;
  for (const { x, z, hw, hd, turn, y, rise } of RIBBON) {
    const at = (a: number, b: number, up: number): Vec3 => [x + a * cos(turn) + b * sin(turn), y + (rise * (b + hd)) / (2 * hd) + up, z - a * sin(turn) + b * cos(turn)];
    const strips = 12;
    const ids = [m.freshId(), m.freshId()];
    for (let i = 0; i < strips; i++) {
      const [a, b] = [-hd + (i * hd * 2) / strips, -hd + ((i + 1) * hd * 2) / strips];
      m.quad(at(-hw, b, 0), at(hw, b, 0), at(hw, a, 0), at(-hw, a, 0), { ...tint(T.paper, i % 2 ? 0.95 : 1.04), id: ids[i % 2]! });
      m.quad(at(-hw, a, -0.14), at(hw, a, -0.14), at(hw, b, -0.14), at(-hw, b, -0.14), tint(T.paper, 0.6));
      for (const s of [-1, 1]) {
        m.twoSided(at(s * hw, a, -0.14), at(s * hw, b, -0.14), at(s * hw, b, 0.02), at(s * hw, a, 0.02), L.crimson);
        // The holes along both edges, by which it is drawn.
        for (const k of [0.25, 0.75]) m.lathe(...at(s * (hw - 0.28), a + (b - a) * k, 0), [[0.11, 0.006], [0, 0.008]], L.ink, 6);
      }
    }
    for (const s of [-1, 1]) m.wire([at(s * (hw - 0.55), -hd, 0.01), at(s * (hw - 0.55), hd, 0.01)], 0.025, L.crimson, 3);
    // It hangs in loops from rollers.
    for (const b of [-hd + 0.3, 0, hd - 0.3]) {
      m.bar(at(-hw - 0.4, b, -0.32), at(hw + 0.4, b, -0.32), 0.18, L.brass, 8);
      for (const s of [-1, 1]) m.bar(at(s * (hw + 0.4), b, -0.3), at(s * (hw + 0.4), b, 30), 0.025, T.string, 3);
    }
    const [lx, ly, lz] = at(-hw - 0.5, 0, 2.9);
    paperLamp(site, lx, ly, lz, T.tape, 0.8, "#ffcf90", 1.4);
  }
  for (const { x, y, z, turn } of HOLES) m.turnedBox(x, y - 0.01, z, 0.3, 0.012, 0.56, turn, L.ink);
}

export function buildWorks(site: Site): void {
  for (const put of [ruler, barrel, plate, ribbon]) put(site);
}

/** A slat of the band, across the way. */
export function slat(m: PaintMesh, wide: number): void {
  m.box(0, -0.16, 0, wide - 0.05, 0.16, BARREL.hd * 2 - 0.4, L.brass, "");
  for (const z of [-4.6, -2.8, -1, 0.8, 2.6, 4.4]) m.lathe(0, 0, z, [[0.09, 0], [0.06, 0.014], [0, 0.015]], L.bronze, 6);
}
/** One brass pin, with its tip dulled by the comb. */
export function pin(m: PaintMesh, high: number): void {
  m.lathe(0, 0, 0, [[0.2, 0], [0.16, 0.08], [0.13, high * 0.7], [0.17, high * 0.78], [0.1, high], [0, high + 0.03]], L.gilt, 7);
}
/** The wings of the great key; its zero is the end of the shaft. */
export function keyWings(m: PaintMesh): void {
  m.lathe(0, -0.7, 0, [[0.66, 0], [0.7, 0.2], [0.5, 1.3], [0, 1.5]], L.gilt, 14);
  for (const s of [-1, 1]) {
    const oval = (k: number): Vec3 => [s * (2.9 + 2.1 * cos(k)), 1.5 + 1.9 * sin(k) + 0.24 * cos(k), 0];
    m.wire(Array.from({ length: 21 }, (_, i) => oval((i * PI) / 10)), 0.36, L.gilt, 8);
    m.bar([0, 0.3, 0], [s * 1.2, 1, 0], 0.42, L.gilt, 8);
    around(8, (a) => orb(m, ...oval(a), 0.42, L.brass, 7));
  }
  const f = frameAt(m, 0, 0.3, 0, 0);
  f.box(0, 0, 0, 0.9, 1.3, 0.7, L.brass, { bevel: 0.1 });
}
