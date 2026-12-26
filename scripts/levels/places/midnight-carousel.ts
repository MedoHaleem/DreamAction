import { PIER, POLES, RING, Y } from "../../../src/levels/places/midnight-plan";
import { around, boards, cord, fine, keel, L, light, type Look, orb, rail, type Site, T, tint, type Vec3 } from "./midnight-kit";
import { dressDrum } from "./midnight-drum";
import { disc } from "./stairwell-kit";

/** The carousel: boards in rays, a drum full of music, a striped roof with its lamps, and the pier where the hand waits. */

const { sin, cos, PI } = Math;
export const ROOF = { low: Y.carousel + 5.7, high: Y.carousel + 10.4 } as const;

export function buildCarousel(site: Site): void {
  const { mesh: m } = site;
  const y = Y.carousel;
  const { x: cx, z: cz, r, drum, track } = RING;
  const p = (a: number, far: number, up: number): Vec3 => [cx + sin(a) * far, up, cz + cos(a) * far];
  // The floor: rose and cream by turns, the horses' track dark between two rings of brass.
  const rays = 40;
  const bands: readonly (readonly [number, number, readonly [Look, Look]])[] = [
    [0, track - 1.15, [T.candy, T.sugar]], [track - 1.15, track + 1.15, [L.navy, tint(L.navy, 1.3)]], [track + 1.15, r, [T.sugar, T.candy]],
  ];
  for (const [near, far, looks] of bands) {
    const ids = [m.freshId(), m.freshId()];
    for (let i = 0; i < rays; i++) {
      const [a, b] = [(i / rays) * PI * 2, ((i + 1) / rays) * PI * 2];
      m.quad(p(a, far, y), p(b, far, y), p(b, near, y), p(a, near, y), { ...looks[i % 2]!, id: ids[i % 2]! }, [0, 1, 0]);
    }
  }
  for (const far of [track - 1.15, track + 1.15, r - 0.3]) for (let i = 0; i < 60; i++) {
    const [a, b] = [(i / 60) * PI * 2, ((i + 1) / 60) * PI * 2];
    m.quad(p(a, far + 0.09, y + 0.012), p(b, far + 0.09, y + 0.012), p(b, far - 0.09, y + 0.012), p(a, far - 0.09, y + 0.012), L.brass, [0, 1, 0]);
  }
  // Its body: a drum of painted panels, seen from the quay and from the walk.
  const n = 40;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    const out: Vec3 = [sin((a + b) / 2), 0, cos((a + b) / 2)];
    const panel = (low: number, high: number, look: Look, r0: number = r, r1: number = r): void => m.quad(p(a, r0, low), p(b, r0, low), p(b, r1, high), p(a, r1, high), look, out);
    panel(y - 1.4, y, i % 2 ? T.candy : T.cream);
    panel(y - 0.24, y - 0.02, L.gilt, r + 0.07, r + 0.07);
    panel(y - 1.55, y - 1.36, L.gilt, r + 0.07, r + 0.07);
    m.quad(p(b, r * 0.2, y - 4.6), p(a, r * 0.2, y - 4.6), p(a, r, y - 1.5), p(b, r, y - 1.5), T.under, [out[0], -0.8, out[2]]);
    if (i % 2 === 0) orb(m, ...p((a + b) / 2, r + 0.1, y - 0.7), 0.13, L.lamp, 6);
  }
  m.lathe(cx, y - 7.6, cz, [[0, 0], [0.5, 0.4], [0.9, 1.6], [2.8, 3]], L.brass, 14);

  // The middle: mirrors around the works of a music box, a cylinder with its pins, and painted night scenes.
  m.lathe(cx, y, cz, [[drum + 0.14, 0], [drum + 0.14, 0.5], [drum, 0.62]], fine(L.plum), 16);
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * PI * 2, ((i + 1) / 8) * PI * 2];
    const mid = (a + b) / 2;
    const flat = drum * 0.99;
    const quad = (k0: number, k1: number, low: number, high: number, look: Look, out = 0): void => {
      const q = (k: number, up: number): Vec3 => {
        const [q0, q1] = [p(a, flat, up), p(b, flat, up)];
        return [q0[0] + (q1[0] - q0[0]) * k + sin(mid) * out, up, q0[2] + (q1[2] - q0[2]) * k + cos(mid) * out];
      };
      m.quad(q(k0, y + low), q(k1, y + low), q(k1, y + high), q(k0, y + high), look, [sin(mid), 0, cos(mid)]);
    };
    quad(0, 1, 0.5, 7, i % 2 ? T.berry : T.candy);
    m.bar(p(a, drum, y + 0.5), p(a, drum, y + 7), 0.13, L.gilt, 6);
    for (const h of [0.72, 3.25, 5.4]) m.bar(p(a, drum, y + h), p(b, drum, y + h), 0.08, L.gilt, 5);
    orb(m, ...p(a, drum + 0.12, y + 5.4), 0.17, L.lamp, 7);
  }
  dressDrum(site);
  m.lathe(cx, y + 7, cz, [[drum + 0.2, 0], [drum + 0.3, 0.2], [drum, 0.4], [1.4, 0.6], [1.4, 3.4], [0, 3.6]], L.gilt, 18);
  around(26, (a, i) => orb(m, ...p(a * 3.3, 1.44, y + 7.8 + (i % 13) * 0.18), 0.05, L.brass, 4));

  // Poles, the roof in stripes, its scalloped brim, and a lamp in every bow.
  POLES.forEach(({ x, z }) => {
    m.lathe(x, y, z, [[0.34, 0], [0.34, 0.2], [0.16, 0.4], [0.13, 5.4], [0.26, 5.6]], L.brass, 9);
    m.wire(Array.from({ length: 24 }, (_, i): Vec3 => [x + sin(i * 0.8) * 0.17, y + 0.5 + i * 0.21, z + cos(i * 0.8) * 0.17]), 0.035, T.candy, 3);
  });
  const stripes = 30;
  const rim = RING.poles + 0.7;
  const ids = [m.freshId(), m.freshId(), m.freshId(), m.freshId()];
  for (let i = 0; i < stripes; i++) {
    const [a, b] = [(i / stripes) * PI * 2, ((i + 1) / stripes) * PI * 2];
    const mid = (a + b) / 2;
    const look = { ...(i % 2 ? T.paperNight : T.sugar), id: ids[i % 2]! };
    const under = { ...tint(i % 2 ? T.paperNight : T.sugar, 0.8), id: ids[2 + (i % 2)]! };
    const rows = [[rim, ROOF.low], [rim * 0.62, ROOF.low + 1.7], [rim * 0.24, ROOF.low + 3.7], [0.5, ROOF.high]] as const;
    for (let k = 0; k < 3; k++) {
      const [[r0, h0], [r1, h1]] = [rows[k]!, rows[k + 1]!];
      m.quad(p(a, r0, h0), p(b, r0, h0), p(b, r1, h1), p(a, r1, h1), look, [sin(mid) * 0.5, 0.86, cos(mid) * 0.5]);
      m.quad(p(b, r0, h0 - 0.05), p(a, r0, h0 - 0.05), p(a, r1, h1 - 0.05), p(b, r1, h1 - 0.05), under, [-sin(mid) * 0.4, -0.9, -cos(mid) * 0.4]);
    }
    // A brim of cloth in bows.
    const bow = (k: number): number => ROOF.low - 0.55 - 0.32 * sin(k * PI);
    for (let k = 0; k < 4; k++) {
      const [a0, a1] = [a + ((b - a) * k) / 4, a + ((b - a) * (k + 1)) / 4];
      m.twoSided(p(a0, rim, bow(k / 4)), p(a1, rim, bow((k + 1) / 4)), p(a1, rim, ROOF.low + 0.05), p(a0, rim, ROOF.low + 0.05), i % 2 ? T.candy : L.gilt);
    }
    orb(m, ...p(a, rim + 0.05, ROOF.low - 0.5), 0.15, L.lamp, 6);
    m.bar(p(a, rim, ROOF.low + 0.04), p(b, rim, ROOF.low + 0.04), 0.13, L.gilt, 5);
  }
  m.lathe(cx, ROOF.high - 0.2, cz, [[0.7, 0], [0.9, 0.3], [0.4, 0.7], [0.62, 1.1], [0.3, 1.5], [0.07, 1.7], [0.05, 3.2], [0, 3.3]], L.gilt, 12);
  m.twoSided([cx, ROOF.high + 2.3, cz], [cx + 1.7, ROOF.high + 2.5, cz + 0.3], [cx + 1.6, ROOF.high + 2.75, cz + 0.2], [cx, ROOF.high + 3, cz], T.candy);
  disc(m, { o: [cx, y + 0.014, cz], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] }, drum + 0.7, drum + 0.9, 0, L.gilt, 30);

  // Moonlight from outside, warm light from the brim.
  around(10, (a, i) => light(site, ...p(a + 0.3, 11.4, y + 4.4), i % 2 ? "#ffd6a2" : "#ffb8bd", 1.15, 9));
  around(5, (a) => light(site, ...p(a, 5, y + 4.6), "#ffe1b4", 1.1, 8));

  // A fence of toy lances where nobody comes or goes.
  const edge = (from: number, to: number): Vec3[] => Array.from({ length: Math.round((to - from) / 9) + 1 }, (_, i) => p(((from + i * 9) * PI) / 180, r - 0.22, y));
  rail(m, edge(18, 234), { each: 1.5, body: L.crimson, knob: L.gilt });
  rail(m, edge(264, 342), { each: 1.5, body: L.crimson, knob: L.gilt });

  // The pier: boards, two bollards, a bell to call the hand with, and a notice that shows how to stand on it.
  boards(site, PIER, y, [T.honey, T.amberwood], { along: "x", each: 0.9 });
  keel(m, PIER, y, T.umber, L.brass);
  for (const s of [-1, 1]) {
    rail(m, [[PIER.x + s * 3.4, y, -52], [PIER.x + s * 3.4, y, -48.6]], { body: L.crimson });
    m.lathe(PIER.x + s * 3, y, -48.3, [[0.34, 0], [0.24, 0.2], [0.24, 0.7], [0.38, 0.8], [0.3, 1], [0, 1.05]], L.iron, 10);
    cord(m, PIER.x + s * 3.5, y, -48.1);
  }
  m.box(PIER.x + 3, y, -50.4, 0.14, 3.2, 0.14, T.umber);
  m.box(PIER.x + 2.7, y + 3.1, -50.4, 0.9, 0.12, 0.14, T.umber);
  m.lathe(PIER.x + 2.4, y + 2.4, -50.4, [[0.3, 0], [0.32, 0.06], [0.2, 0.3], [0.14, 0.48], [0.04, 0.62]], L.brass, 10);
  // Chevrons of gold: his way goes on where the boards end.
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) m.turnedBox(PIER.x + s * 0.55, y + 0.006, -50.4 + i * 0.8, 1.3, 0.014, 0.16, s * 0.5, { ...L.gilt, glow: 0.9 });
  light(site, PIER.x, y + 3, -50, "#ffd79a", 1.3, 8);
}
