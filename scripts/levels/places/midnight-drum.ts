import { RING, Y } from "../../../src/levels/places/midnight-plan";
import { fine, frameAt, L, type Look, orb, type Site, T, tint, type Vec3 } from "./midnight-kit";

/** The middle of the carousel: on each of its eight sides a mirror that shows the ride, a painting of a far country above it, and a gilt shell on top. */

const { sin, cos, PI, max } = Math;
const [HALF, FAR] = [RING.drum * 0.99 * sin(PI / 8), RING.drum * 0.99 * cos(PI / 8)];

export function dressDrum({ mesh: m }: Site): void {
  for (let i = 0; i < 8; i++) {
    const mid = ((i + 0.5) * PI) / 4;
    const f = frameAt(m, RING.x + sin(mid) * FAR, Y.carousel, RING.z + cos(mid) * FAR, mid);
    let layer = 0;
    /** The next sheet lies a little before the last, and is an object of its own: no stroke runs from one into the other. */
    const on = (look: Look): { one: Look; z: number } => ({ one: { ...look, map: fine(look).map!, id: m.freshId() }, z: 0.02 + ++layer * 0.006 });
    const shape = (points: readonly (readonly [number, number])[], look: Look): void => {
      const { one, z } = on(look);
      const [cx, cy] = [points.reduce((sum, p) => sum + p[0], 0) / points.length, points.reduce((sum, p) => sum + p[1], 0) / points.length];
      points.forEach((p, k) => {
        const q = points[(k + 1) % points.length]!;
        f.sheet([[cx, cy, z], [p[0], p[1], z], [q[0], q[1], z], [cx, cy, z]], [0, 0, 1], one);
      });
    };
    const round = (cx: number, cy: number, r: number, look: Look, n = 14, tall = 1): void => shape(Array.from({ length: n }, (_, k) => [cx + sin((k * PI * 2) / n) * r, cy + cos((k * PI * 2) / n) * r * tall] as const), look);

    // The mirror, under a round arch: night above, the striped floor below, two horses that are not where they should be.
    const [w, low, high] = [0.6, 0.98, 2.38];
    const arch = (r: number): [number, number][] => Array.from({ length: 13 }, (_, k) => [-cos((k * PI) / 12) * r, high + sin((k * PI) / 12) * r * 0.86]);
    shape([[-w, low], [w, low], ...arch(w).reverse()], { ...tint(T.paperBlue, 0.62), glow: 0.16 });
    shape([[-w, 1.62], [w, 1.62], [w, 2.36], [0.4, 2.74], [-0.4, 2.74], [-w, 2.36]], { ...tint(T.paperNight, 1.5), glow: 0.14 });
    for (let k = 0; k < 7; k++) {
      const [a, b] = [-w + (k * w * 2) / 7, -w + ((k + 1) * w * 2) / 7];
      shape([[a, low], [b, low], [b * 0.42, 1.6], [a * 0.42, 1.6]], { ...tint(k % 2 ? T.sugar : T.candy, 0.78), glow: 0.1 });
    }
    const ride = (cx: number, cy: number, k: number, look: Look): void => {
      shape([[-0.2, 0.05], [0.1, 0.02], [0.17, 0.2], [0.26, 0.17], [0.29, 0.23], [0.2, 0.33], [0.11, 0.29], [0.02, 0.14], [-0.17, 0.15], [-0.28, 0.05]].map(([a, b]) => [cx + a! * k, cy + b! * k] as const), look);
      for (const [a, lean] of [[-0.17, -0.07], [-0.09, 0.05], [0.05, -0.05], [0.09, 0.09]] as const) shape([[cx + a * k, cy + 0.07 * k], [cx + (a + 0.035) * k, cy + 0.07 * k], [cx + (a + lean + 0.02) * k, cy - 0.17 * k], [cx + (a + lean) * k, cy - 0.17 * k]], look);
      shape([[cx - 0.02 * k, cy - 0.2 * k], [cx + 0.0 * k, cy - 0.2 * k], [cx + 0.0 * k, cy + 0.62 * k], [cx - 0.02 * k, cy + 0.62 * k]], L.gilt);
    };
    ride(-0.22, 1.66, 0.85, { ...T.candy, glow: 0.34 });
    ride(0.27, 1.82, 0.6, { ...tint(T.sugar, 0.8), glow: 0.24 });
    for (const [x0, wide] of [[-0.42, 0.16], [-0.16, 0.05]] as const) shape([[x0, low + 0.05], [x0 + wide, low + 0.05], [x0 + wide + 0.42, high + 0.2], [x0 + 0.42, high + 0.2]], { ...tint(L.sky, 1.05), glow: 0.3 });
    // Its frame, with bulbs all the way round.
    const rim: Vec3[] = [[-w - 0.05, low - 0.05, 0.12], [-w - 0.05, high, 0.12], ...arch(w + 0.05).slice(1, -1).map(([x, y]): Vec3 => [x, y, 0.12]), [w + 0.05, high, 0.12], [w + 0.05, low - 0.05, 0.12], [-w - 0.05, low - 0.05, 0.12]];
    for (let k = 0; k < rim.length - 1; k++) f.bar(rim[k]!, rim[k + 1]!, 0.055, L.gilt, 6);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) orb(m, ...f.at(s * (w + 0.05), low + 0.08 + k * 0.33, 0.19), 0.045, L.lamp, 6);
    for (let k = 1; k < 6; k++) orb(m, ...f.at(-cos((k * PI) / 6) * (w + 0.05), high + sin((k * PI) / 6) * (w + 0.05) * 0.86, 0.19), 0.045, L.lamp, 6);

    // The far country: four of them, each twice.
    const [bottom, top, side] = [3.5, 5.24, 0.7];
    const kind = i % 4;
    const [sky, low2] = ([[T.paperNight, tint(T.paperBlue, 0.7)], [tint(T.berry, 1.05), tint(T.candy, 0.9)], [tint(T.mint, 0.75), T.mint], [tint(T.paperBlue, 0.8), T.sugar]] as const)[kind]!;
    shape([[-side, bottom], [side, bottom], [side, top], [-side, top]], sky);
    shape([[-side, bottom], [side, bottom], [side, bottom + 0.72], [0, bottom + 0.86], [-side, bottom + 0.66]], low2);
    const star = (x: number, y: number, r: number): void => shape(Array.from({ length: 8 }, (_, k) => [x + sin((k * PI) / 4) * r * (k % 2 ? 0.4 : 1), y + cos((k * PI) / 4) * r * (k % 2 ? 0.4 : 1)] as const), { ...T.paper, glow: 0.7 });
    if (kind === 0) {
      // A ship under the moon.
      round(-0.32, 4.86, 0.2, { ...T.tape, glow: 0.5 });
      round(-0.24, 4.9, 0.17, T.paperNight);
      shape([[-0.26, 4.06], [0.42, 4.06], [0.32, 3.86], [-0.16, 3.86]], T.umber);
      shape([[0.04, 4.12], [0.42, 4.14], [0.06, 4.78]], T.cream);
      shape([[-0.02, 4.12], [-0.24, 4.16], [-0.02, 4.64]], T.sugar);
      for (const [y, look] of [[3.8, T.paperBlue], [3.66, tint(T.paperBlue, 0.8)], [3.52, T.paperNight]] as const) shape(Array.from({ length: 11 }, (_, k): [number, number] => [-side + k * 0.14, y + (k % 2 ? 0.08 : 0)]).concat([[side, y - 0.05], [-side, y - 0.05]]), look);
      for (const [x, y, r] of [[0.2, 5.02, 0.07], [0.5, 4.8, 0.05], [-0.56, 4.5, 0.05]] as const) star(x, y, r);
    } else if (kind === 1) {
      // A castle at dusk.
      round(0.3, 4.62, 0.24, { ...T.tape, glow: 0.4 });
      shape([[-side, bottom], [side, bottom], [side, 3.86], [0.2, 4.1], [-0.3, 4.12], [-side, 3.9]], T.berry);
      for (const [x, wide, h] of [[-0.3, 0.16, 0.66], [0, 0.22, 0.9], [0.28, 0.14, 0.52]] as const) {
        shape([[x - wide / 2, 4.02], [x + wide / 2, 4.02], [x + wide / 2, 4.02 + h * 0.66], [x - wide / 2, 4.02 + h * 0.66]], T.jet);
        shape([[x - wide * 0.68, 4 + h * 0.66], [x + wide * 0.68, 4 + h * 0.66], [x, 4.1 + h]], T.candy);
        shape([[x - 0.022, 4.16], [x + 0.022, 4.16], [x + 0.022, 4.27], [x - 0.022, 4.27]], L.lamp);
      }
      for (const [x, y, r] of [[-0.5, 5.02, 0.06], [-0.1, 5.12, 0.05], [0.56, 5.06, 0.06]] as const) star(x, y, r);
    } else if (kind === 2) {
      // A balloon over hills.
      shape([[-side, bottom], [side, bottom], [side, 3.82], [0.3, 4.06], [-0.2, 3.84], [-side, 4.0]], tint(T.mint, 1.3));
      round(0.05, 4.78, 0.32, T.candy, 16, 1.08);
      for (const x of [-0.09, 0.19]) shape([[x, 5.08], [x + 0.06, 5.05], [x + 0.045, 4.47], [x + 0.005, 4.49]], T.sugar);
      shape([[-0.06, 4.46], [0.16, 4.46], [0.11, 4.36], [-0.01, 4.36]], L.gilt);
      shape([[-0.03, 4.26], [0.13, 4.26], [0.11, 4.14], [-0.01, 4.14]], T.umber);
      for (const [x, y] of [[-0.46, 4.6], [0.5, 4.36]] as const) shape(Array.from({ length: 12 }, (_, k) => [x + sin((k * PI) / 6) * 0.16, y + max(-0.02, cos((k * PI) / 6) * 0.08)] as const), T.sugar);
    } else {
      // A swan on a lake.
      round(0.36, 4.88, 0.19, T.cream);
      shape([[-side, bottom], [side, bottom], [side, 4.06], [-side, 4.06]], T.paperBlue);
      for (const [x, s] of [[-0.6, 1], [0.62, -1]] as const) for (let k = 0; k < 4; k++) shape([[x + s * k * 0.05, bottom], [x + s * (k * 0.05 + 0.03), bottom], [x + s * (k * 0.08 + 0.05), 4.3 - k * 0.08]], tint(L.moss, 1.2));
      shape([[-0.3, 4.0], [0.24, 4.0], [0.4, 4.3], [0.1, 4.22], [-0.2, 4.2]], T.paper);
      shape([[-0.3, 4.02], [-0.2, 4.02], [-0.22, 4.36], [-0.12, 4.54], [-0.2, 4.64], [-0.34, 4.56], [-0.24, 4.5], [-0.34, 4.34]], T.paper);
      shape([[-0.34, 4.6], [-0.34, 4.53], [-0.46, 4.52]], T.tapeRed);
      for (let k = 0; k < 3; k++) shape([[-0.4 + k * 0.1, 3.84 - k * 0.1], [0.3 + k * 0.08, 3.84 - k * 0.1], [0.26, 3.87 - k * 0.1], [-0.34, 3.87 - k * 0.1]], T.sugar);
    }
    for (const s of [-1, 1]) {
      f.box(s * (side + 0.03), bottom - 0.05, 0.11, 0.07, top - bottom + 0.1, 0.1, L.gilt, { bevel: 0.02 });
      f.box(0, s < 0 ? bottom - 0.06 : top, 0.11, side * 2 + 0.12, 0.07, 0.1, L.gilt, { bevel: 0.02 });
      for (const y of [bottom, top]) f.box(s * (side + 0.03), y - 0.045, 0.17, 0.13, 0.13, 0.05, L.brass, { tilt: 0.785 });
    }

    // On top a shell with a pearl, and scrolls that run out from it.
    for (let k = 0; k < 9; k++) {
      const [a, b] = [-1.3 + k * 0.289, -1.3 + (k + 0.92) * 0.289];
      const r = 0.94 - 0.24 * Math.abs((k - 4) / 4);
      const { one } = on(tint(k % 2 ? L.gilt : L.brass, 1));
      f.sheet([[0, 5.62, 0.1], [sin(a) * r, 5.62 + cos(a) * r, 0.2], [sin((a + b) / 2) * r * 1.08, 5.62 + cos((a + b) / 2) * r * 1.08, 0.24], [sin(b) * r, 5.62 + cos(b) * r, 0.2]], [0, 0.2, 1], one);
    }
    orb(m, ...f.at(0, 5.72, 0.22), 0.13, T.sugar, 9);
    for (const s of [-1, 1]) {
      const curl = Array.from({ length: 12 }, (_, k): Vec3 => {
        const r = 0.24 * (1 - k / 14);
        return f.at(s * (0.62 - cos(k * 0.62) * r), 5.86 + sin(k * 0.62) * r, 0.14);
      });
      m.wire(curl, 0.035, L.gilt, 5);
    }
    // The foot: a field of brass with a rosette on every side.
    const [fx, fy, fz] = [0, 0.26, RING.drum + 0.14 - FAR];
    f.box(fx, 0.1, fz - 0.03, HALF * 1.5, 0.32, 0.06, tint(T.candy, 0.8), { bevel: 0.02 });
    for (let k = 0; k < 8; k++) f.box(fx + sin((k * PI) / 4) * 0.075, fy - 0.03 + cos((k * PI) / 4) * 0.075, fz + 0.015, 0.06, 0.06, 0.03, L.gilt, { tilt: 0.785 });
    orb(m, ...f.at(fx, fy, fz + 0.03), 0.045, L.brass, 6);
    for (const s of [-1, 1]) f.box(s * 0.44, 0.24, fz + 0.01, 0.5, 0.04, 0.03, L.gilt);
  }
}
