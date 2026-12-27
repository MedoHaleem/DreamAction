import { hex, type Look, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Frame, fine, frameAt, mixTone, ROOM, scale, type Site, Skin, TONE, vary } from "./shuttered-kit";

/** Doors of all sorts, and the furniture that several rooms of the Shuttered House have in common. */

const { PI, sin, cos } = Math;
/** The blue of the coat which the house has made for him. */
export const COAT = hex("#3a5f8c");
const PALE = scale(TONE.bone, 0.92);
/** The leaf of every door that one might knock at: the same blue as that of the Doorway, or it would not be one of them. */
const LEAF = hex("#24425c");

/** The pale pointed frame of a room door, and nothing behind it but the dark. */
function framed(f: Frame, wide: number, tall: number, look: Look): void {
  const [half, tip] = [wide / 2 + 0.07, 0.46];
  const slant = Math.atan2(tip, half);
  f.sheet([[-wide / 2, 0, 0.012], [wide / 2, 0, 0.012], [wide / 2, tall, 0.012], [-wide / 2, tall, 0.012]], [0, 0, 1], { color: scale(TONE.soot, 0.6) });
  f.sheet([[-wide / 2, tall, 0.012], [wide / 2, tall, 0.012], [0, tall + tip, 0.012], [0, tall + tip, 0.012]], [0, 0, 1], { color: scale(TONE.soot, 0.6) });
  for (const s of [-1, 1]) {
    f.box(s * half, 0, 0.07, 0.15, tall + 0.05, 0.14, look, { bevel: 0.02 });
    f.box((s * half) / 2, tall + tip / 2 - 0.04, 0.07, Math.hypot(half, tip) + 0.1, 0.14, 0.14, look, { tilt: -s * slant, bevel: 0.02 });
    f.box(s * half, 0, 0.09, 0.21, 0.24, 0.18, look);
  }
  f.box(0, tall + tip - 0.03, 0.09, 0.12, 0.22, 0.17, look, { bevel: 0.02 });
}
/** Its leaf, from the hinge at x 0: two long panels and a plate. */
function leafOf(f: Frame, x: number, wide: number, tall: number, color: Look["color"], both = false): void {
  const mid = x + wide / 2;
  f.box(mid, 0.02, 0.045, wide, tall - 0.02, 0.05, fine(color));
  f.sheet([[x, tall, 0.07], [x + wide, tall, 0.07], [mid, tall + 0.42, 0.07], [mid, tall + 0.42, 0.07]], [0, 0, 1], fine(color));
  if (both) {
    f.sheet([[x, tall, 0.02], [x + wide, tall, 0.02], [mid, tall + 0.42, 0.02], [mid, tall + 0.42, 0.02]], [0, 0, -1], fine(color));
    for (const s of [-1, 1]) f.sheet([[mid + (s * wide) / 2, tall, 0.02], [mid + (s * wide) / 2, tall, 0.07], [mid, tall + 0.42, 0.07], [mid, tall + 0.42, 0.02]], [s, 1, 0], fine(scale(color, 1.2)));
  }
  for (const side of both ? [1, -1] : [1]) for (const [y, h] of [[0.16, 0.72], [1.04, 0.84]] as const) for (const s of [-1, 1]) f.box(mid + s * wide * 0.22, y, 0.045 + side * 0.032, wide * 0.32, h, 0.025, fine(scale(color, s < 0 ? 1.32 : 1.2)), { bevel: 0.012 });
}
/** A door in a wall, seen from the room: tall, narrow, pale. `ajar` leaves it open by a hand. */
export function roomDoor(site: Site, x: number, y: number, z: number, turn: number, { ajar = false, number = 0, handle = true, leaf = LEAF as Look["color"] } = {}): void {
  const { mesh, next } = site;
  const f = frameAt(mesh, x, y, z, turn);
  framed(f, 0.96, 2.05, fine(vary(next, PALE, 0.06), { id: mesh.freshId() }));
  const wide = ajar ? 0.8 : 0.96;
  leafOf(f, -0.48, wide, 2.05, vary(next, leaf, 0.12));
  if (handle) mesh.lathe(...f.at(-0.48 + wide - 0.12, 0.98, 0.12), [[0, 0], [0.035, 0.015], [0.04, 0.045], [0.02, 0.07], [0, 0.075]], fine(TONE.brass), 7);
  // The number: strokes of brass, not to be read from afar.
  if (number) {
    f.box(-0.48 + wide / 2, 1.62, 0.085, 0.24, 0.15, 0.02, fine(TONE.brass), { bevel: 0.008 });
    for (let i = 0; i < 1 + (number % 3); i++) f.box(-0.48 + wide / 2 - 0.05 + i * 0.05, 1.65, 0.1, 0.014, 0.09, 0.012, { color: TONE.soot });
  }
}
/** The same without a leaf: that one is hung in it by whoever moves it. */
export function openDoor(site: Site, x: number, y: number, z: number, turn: number): void {
  framed(frameAt(site.mesh, x, y, z, turn), 1.7, 2.3, fine(PALE, { id: site.mesh.freshId() }));
}
/** The leaf of one that slams: its zero is the hinge. */
export function slammer({ mesh }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  leafOf(f, 0, 1.68, 2.3, LEAF, true);
  for (const z of [0.12, -0.03]) mesh.lathe(...f.at(1.5, 1.0, z), [[0, 0], [0.04, 0.02], [0.045, 0.05], [0.02, 0.08], [0, 0.085]], fine(TONE.brass), 7);
  for (const y of [0.3, 1.9]) f.box(0.02, y, 0.05, 0.1, 0.16, 0.08, fine(TONE.iron));
}
/** A handle, its zero where it is fixed: it lies to the left and turns about z. */
export function lever({ mesh }: Site): void {
  mesh.lathe(0, -0.05, 0.02, [[0, 0], [0.045, 0.02], [0.045, 0.08], [0, 0.1]], fine(TONE.brass), 8);
  mesh.bar([0, 0, 0.05], [-0.17, 0, 0.06], 0.017, fine(TONE.brass, { glow: 0.12 }), 6);
}

/** A double door, 4 m wide, in a wall half a metre thick: everything but its leaves. */
export function portal(site: Site, x: number, y: number, z: number, turn: number, deep = 0.74): void {
  const { mesh } = site;
  const f = frameAt(mesh, x, y, z, turn);
  const pale = fine(PALE, { id: mesh.freshId() });
  for (const s of [-1, 1]) {
    f.box(s * 1.96, 0, 0, 0.16, 3.05, deep, pale, { bevel: 0.025 });
    f.box(s * 1.96, 0, 0, 0.24, 0.32, deep + 0.08, pale);
  }
  f.box(0, 3.02, 0, 4.24, 0.26, deep + 0.06, pale, { bevel: 0.03 });
  f.box(0, 3.28, 0, 4.0, ROOM - 3.28, deep - 0.24, { color: TONE.ink, skin: Skin.plaster });
  for (const side of [1, -1]) for (const s of [-1, 0, 1]) f.box(s * 1.2, 3.42, side * (deep / 2 - 0.1), 0.9, 0.66, 0.05, fine(TONE.inkLit), { bevel: 0.015 });
}
/** One of its two leaves; the zero is the hinge, and it is seen from both sides. */
export function halfDoor({ mesh, next }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const wood = fine(TONE.wood, { id: mesh.freshId() });
  f.box(0.94, 0.02, 0, 1.86, 2.98, 0.07, wood);
  for (const side of [1, -1]) {
    for (const [y, h] of [[0.2, 0.78], [1.16, 1.0], [2.34, 0.46]] as const) for (const s of [-1, 1]) f.box(0.94 + s * 0.44, y, side * 0.045, 0.68, h, 0.03, fine(vary(next, scale(TONE.wood, 1.35), 0.1)), { bevel: 0.015 });
    mesh.lathe(...f.at(1.72, 1.02, side * 0.09), [[0, 0], [0.05, 0.02], [0.055, 0.06], [0.02, 0.1], [0, 0.11]], fine(TONE.brass), 8);
    f.box(1.72, 0.86, side * 0.045, 0.11, 0.36, 0.02, fine(TONE.brass));
  }
}

/** A chair with a high back; its zero is on the floor, and it looks along z. */
export function chair({ mesh, next }: Site, f: Frame = frameAt(mesh, 0, 0, 0, 0)): void {
  const wood = fine(vary(next, TONE.woodLit, 0.12), { id: mesh.freshId() });
  f.box(0, 0.42, 0, 0.5, 0.06, 0.48, fine(TONE.plum), { bevel: 0.015 });
  for (const s of [-1, 1]) {
    f.bar([s * 0.21, 0, 0.2], [s * 0.21, 0.42, 0.2], 0.026, wood, 5);
    f.bar([s * 0.21, 0, -0.24], [s * 0.21, 1.22, -0.27], 0.026, wood, 5);
    f.bar([s * 0.07, 0.5, -0.24], [s * 0.07, 1.1, -0.27], 0.014, wood, 4);
  }
  f.box(0, 1.08, -0.27, 0.54, 0.17, 0.05, wood, { bevel: 0.02 });
  f.box(0, 0.56, -0.24, 0.42, 0.05, 0.03, wood);
}
/** A hat of somebody who came to stay: `i` tells which. */
export function hat(site: Site, x: number, y: number, z: number, i: number): void {
  const { mesh, next } = site;
  const look = fine(vary(next, [TONE.mourning, TONE.plum, TONE.linenDark, TONE.wood, TONE.soot][i % 5]!, 0.2), { id: mesh.freshId() });
  const band = { ...look, color: scale(look.color, 1.7) };
  if (i % 4 === 0) mesh.lathe(x, y, z, [[0.19, 0], [0.2, 0.012], [0.11, 0.02], [0.105, 0.24], [0.115, 0.26], [0, 0.262]], look, 9);
  else if (i % 4 === 1) mesh.lathe(x, y, z, [[0.18, 0.01], [0.19, 0.025], [0.115, 0.022], [0.11, 0.09], [0.07, 0.15], [0, 0.165]], look, 9);
  else if (i % 4 === 2) mesh.lathe(x, y, z, [[0.24, 0.03], [0.25, 0.04], [0.12, 0.02], [0.1, 0.1], [0, 0.12]], look, 10);
  else mesh.lathe(x, y, z, [[0.13, 0], [0.145, 0.06], [0.12, 0.13], [0.03, 0.16], [0.03, 0.19], [0, 0.195]], look, 9);
  mesh.lathe(x, y + 0.03, z, [[0.122, 0], [0.12, 0.03]], band, 9);
}
/** A coat on a hanger, its zero at the hook. Its sleeves hang; nobody is in it. */
export function coat({ mesh, next }: Site, f: Frame = frameAt(mesh, 0, 0, 0, 0), color = vary(next, TONE.mourning, 0.2), long = 1.25): void {
  const id = mesh.freshId();
  const tone = (k: number): Look => fine(scale(color, k), { id });
  f.bar([0, 0, 0], [0, -0.1, 0], 0.012, fine(TONE.brass), 4);
  // Two boards of cloth with a fold down the front.
  const cut: readonly (readonly [number, number, number])[] = [[0.08, -0.08, 0.05], [0.23, -0.15, 0.09], [0.2, -0.6, 0.1], [0.27, -0.15 - long, 0.13]];
  for (const side of [1, -1]) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const [[w0, y0, d0], [w1, y1, d1]] = [cut[i]!, cut[i + 1]!];
    f.sheet([[0, y0, side * d0], [s * w0, y0, side * 0.02], [s * w1, y1, side * 0.03], [0, y1, side * d1]], [s * 0.3, 0.1, side], tone(s < 0 ? 1.15 : 0.88));
  }
  for (const s of [-1, 1]) {
    f.bar([s * 0.2, -0.17, 0], [s * 0.28, -0.52, 0.02], 0.062, tone(1.05), 6);
    f.bar([s * 0.28, -0.5, 0.02], [s * 0.27, -0.86, 0.05], 0.05, tone(0.95), 6);
  }
  for (const y of [-0.3, -0.5, -0.7]) mesh.lathe(...f.at(0.03, y, 0.115), [[0, 0], [0.018, 0.01], [0, 0.02]], fine(TONE.brass), 5);
}

/** A picture in a square frame. `paint` draws into it, in shares of its half size. */
export function picture(site: Site, f: Frame, x: number, y: number, w: number, h: number, ground: Look["color"], paint: (put: (x0: number, y0: number, x1: number, y1: number, color: Look["color"], out?: number, glow?: number) => void) => void): void {
  const wood = fine(vary(site.next, TONE.woodLit, 0.15), { id: site.mesh.freshId() });
  f.box(x, y - h / 2 - 0.09, 0.05, w + 0.2, 0.1, 0.1, wood, { bevel: 0.02 });
  f.box(x, y + h / 2 - 0.01, 0.05, w + 0.2, 0.1, 0.1, wood, { bevel: 0.02 });
  for (const s of [-1, 1]) f.box(x + s * (w / 2 + 0.045), y - h / 2, 0.05, 0.1, h, 0.1, wood, { bevel: 0.02 });
  let layer = 0.02;
  const put = (x0: number, y0: number, x1: number, y1: number, color: Look["color"], out = 0, glow = 0): void => {
    layer += 0.0055;
    const [a, b, c, d] = [x + (x0 * w) / 2, x + (x1 * w) / 2, y + (y0 * h) / 2, y + (y1 * h) / 2];
    f.sheet([[a, c, layer + out], [b, c, layer + out], [b, d, layer + out], [a, d, layer + out]], [0, 0, 1], { color, id: 14, ...(glow && { glow }) });
  };
  put(-1, -1, 1, 1, ground);
  paint(put);
}
/** A corridor with a lamp at its end, painted: what hangs in the corridor itself. */
export function painted(site: Site, f: Frame, x: number, y: number, size: number, behind: boolean): void {
  picture(site, f, x, y, size, size * 1.35, TONE.inkLit, (put) => {
    const floor = scale(TONE.boardDark, 0.9);
    for (let i = 0; i < 6; i++) put(-1 + i * 0.13, -1 + i * 0.12, 1 - i * 0.13, -0.88 + i * 0.12, scale(floor, 0.8 + i * 0.12));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const [a, b] = [s * (0.92 - i * 0.22), s * (0.76 - i * 0.2)];
      put(Math.min(a, b), -0.72 + i * 0.16, Math.max(a, b), 0.5 - i * 0.12, scale(PALE, 0.7 - i * 0.1));
    }
    put(-0.2, -0.3, 0.2, 0.32, mixTone(TONE.flame, TONE.woodLit, 0.35), 0, 0.5);
    put(-0.07, 0.02, 0.07, 0.2, TONE.flame, 0, 1.2);
    // He, from behind, in the coat.
    put(-0.17, -0.72, 0.17, 0.0, COAT);
    put(-0.26, -0.62, -0.15, -0.1, scale(COAT, 0.75));
    put(0.15, -0.62, 0.26, -0.1, scale(COAT, 0.75));
    put(-0.09, 0.0, 0.09, 0.17, TONE.wood);
    if (!behind) return;
    // What stands behind him is nearer, and has no edge.
    for (let i = 0; i < 7; i++) put(0.3 + 0.03 * sin(i * 2), -1 + i * 0.2, 0.72 - i * 0.035 + 0.04 * cos(i * 3), -0.76 + i * 0.2, scale(TONE.soot, 0.75 + (i % 2) * 0.2));
    for (const e of [0.42, 0.53]) put(e, 0.22, e + 0.045, 0.27, TONE.bone, 0, 0.6);
    for (let i = 0; i < 4; i++) put(0.02 + i * 0.075, -0.05 - i * 0.012, 0.06 + i * 0.075, 0.02 - i * 0.012, scale(TONE.skin, 0.75));
  });
}

/** Marks scratched into a wall: four and one across. */
export function tally(f: Frame, x: number, y: number, count: number, next: () => number): void {
  for (let i = 0; i < count; i++) {
    const [cx, cy] = [x + (i % 9) * 0.34, y - Math.floor(i / 9) * 0.3];
    const look: Look = { color: scale(TONE.bone, 0.72 + next() * 0.3) };
    for (let k = 0; k < 4; k++) f.sheet([[cx + k * 0.05, cy, 0.008], [cx + k * 0.05 + 0.012, cy, 0.008], [cx + k * 0.05 + 0.018, cy + 0.17 + next() * 0.03, 0.008], [cx + k * 0.05 + 0.006, cy + 0.17, 0.008]], [0, 0, 1], look);
    f.sheet([[cx - 0.03, cy + 0.03, 0.009], [cx - 0.03, cy + 0.045, 0.009], [cx + 0.2, cy + 0.15, 0.009], [cx + 0.2, cy + 0.135, 0.009]], [0, 0, 1], look);
  }
}
/** A line that sags between two hooks. */
export const sags = (a: Vec3, b: Vec3, by: number, n = 7): Vec3[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n - by * sin((i / n) * PI), a[2] + ((b[2] - a[2]) * i) / n]);
