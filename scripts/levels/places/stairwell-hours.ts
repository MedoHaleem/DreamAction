import { DEG, Y } from "../../../src/levels/places/stairwell-plan";
import { FINE_STROKES, hex, type Look, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { candles, disc, type Frame, frameAt, hoop, numerals, on, P, type Plane, planeOf, type Site, solid, stoneTone, stroke, throwLight, TONE, wallPlane } from "./stairwell-kit";

/** Around the room of the dial: the face that the tower shows to the town, seen from behind with the moon in it, and twelve hooded figures, one for each hour. */

/** Across from where he comes down. Its hands are moved by `stairwell-moves.ts`. */
export const FACE = { deg: -312, r: 15.62, y: Y.dial + 5.75, size: 2.3 } as const;

function moonface(site: Site): void {
  const { mesh, next } = site;
  const { size } = FACE;
  const wall = wallPlane(FACE.r, FACE.deg, FACE.y);
  // From within, the hours run the wrong way round.
  const back: Plane = { ...wall, u: [-wall.u[0], -wall.u[1], -wall.u[2]] };
  const iron: Look = { color: hex("#241f33"), map: FINE_STROKES };
  hoop(mesh, wall, size, size + 0.42, -0.4, 0.2, { color: TONE.step, skin: Skin.stone }, 40, { bevel: 0.07 });
  hoop(mesh, wall, size - 0.09, size + 0.05, -0.1, 0.27, { color: TONE.brassDark, map: FINE_STROKES }, 40, { bevel: 0.03 });
  // Panes of milky glass, each a little different, and the moon behind some of them.
  const [cold, pale, warm] = [hex("#6f8fd0"), hex("#a9c0ea"), hex("#ffe2a0")];
  const moon = 1.05;
  for (const [ring, [r0, r1, n]] of ([[0, 0.62, 12], [0.62, 1.38, 12], [1.38, size, 24]] as const).entries()) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const mid: readonly [number, number] = [Math.sin((a + b) / 2) * (r0 + r1) * 0.5, Math.cos((a + b) / 2) * (r0 + r1) * 0.5];
      const lit = Math.max(0, 1 - Math.hypot(mid[0] + 0.75, mid[1] - moon) / 1.25);
      const base = [0, 1, 2].map((k) => cold[k]! + (pale[k]! - cold[k]!) * (0.25 + next() * 0.5)) as unknown as Vec3;
      const color = [0, 1, 2].map((k) => base[k]! + (warm[k]! - base[k]!) * Math.min(1, lit * 1.5)) as unknown as Vec3;
      disc(mesh, wall, r0, r1, 0.02 + ring * 0.001, { color, glow: 0.72 + lit * 0.7 + next() * 0.12, id: mesh.freshId() }, Math.max(1, Math.round(48 / n / 2)), a, b);
      if (ring === 2) stroke(mesh, wall, Math.sin(a) * r0, Math.cos(a) * r0, Math.sin(a) * r1, Math.cos(a) * r1, i % 2 ? 0.035 : 0.06, 0.05, iron);
      else if (ring) stroke(mesh, wall, Math.sin(a) * r0, Math.cos(a) * r0, Math.sin(a) * r1, Math.cos(a) * r1, 0.05, 0.05, iron);
    }
  }
  for (const r of [0.62, 1.38]) disc(mesh, wall, r - 0.03, r + 0.03, 0.055, iron, 36);
  numerals(mesh, back, 1.83, 0.62, 0.06, { ...iron, color: hex("#19142a") }, 1.2);
  // The rod from the works comes in at its middle.
  hoop(mesh, wall, 0, 0.17, 0.05, 0.34, { color: TONE.brass, map: FINE_STROKES }, 14, { bevel: 0.04 });
  throwLight(site, on(wall, 0, -0.4, 1.7), "#9db9ff", 1.5, 8.5, 5);
  throwLight(site, on(wall, 0, -2.4, 4), "#8fabf5", 0.9, 7.5, 4);
}

const HOURS = [-137.5, -160.5, -182, -202.5, -224, -282.5, -289.5, -339, -352, -366, -380, -394] as const;
const LARGE = 1.32;
/** The same place, with everything in it so much larger. */
const larger = (f: Frame): Frame => ({
  ...f, at: (x, y, z) => f.at(x * LARGE, y * LARGE, z * LARGE),
  box: (x, y, z, w, h, d, look, how) => f.box(x * LARGE, y * LARGE, z * LARGE, w * LARGE, h * LARGE, d * LARGE, look, how),
});
const grown = (rows: readonly (readonly [number, number])[]): [number, number][] => rows.map(([r, y]) => [r * LARGE, y * LARGE]);
/** A hooded one in stone, on an arm out of the wall; the little dial in its hands tells which hour it is. */
function hour(site: Site, index: number, deg: number): void {
  const { mesh, next } = site;
  const f = larger(frameAt(mesh, ...P(15.42, deg, Y.dial + 3.4), deg * DEG));
  const tone = stoneTone(next, scale(TONE.step, 1.12), 0.4);
  const cut: Look = { color: tone, skin: Skin.stone };
  f.box(0, -0.2, 0.02, 0.95, 0.2, 0.86, { ...cut, color: scale(TONE.edge, 0.9) }, { bevel: 0.05 });
  f.box(0, -0.48, 0.12, 0.7, 0.28, 0.64, cut, { bevel: 0.06 });
  f.box(0, -0.8, 0.24, 0.42, 0.32, 0.4, cut, { bevel: 0.06 });
  const robe: Look = { color: tone, map: FINE_STROKES, id: mesh.freshId() };
  const [x, y, z] = f.at(0, 0, 0.02);
  const tall = 0.94 + next() * 0.14;
  mesh.lathe(x, y, z, grown([[0.33, 0], [0.35, 0.06], [0.27, 0.5 * tall], [0.24, 1 * tall], [0.28, 1.2 * tall], [0.2, 1.33 * tall], [0.1, 1.38 * tall]]), robe, 8);
  const [hx, hy, hz] = f.at(0, 1.27 * tall, -0.03);
  mesh.lathe(hx, hy, hz, grown([[0.15, 0], [0.19, 0.1], [0.18, 0.24], [0.1, 0.37], [0.02, 0.45], [0, 0.46]]), { ...robe, color: scale(tone, 1.12) }, 8);
  // Nothing is under the hood.
  const face = planeOf(f.at(0, 1.27 * tall + 0.16, -0.225), f.way(-1, 0, 0), f.way(0, 0.98, 0.18));
  stroke(mesh, face, 0, -0.14, 0, 0.18, 0.27, 0.01, { color: hex("#140f1b") }, 0.12);
  const at = 0.86 * tall;
  for (const s of [-1, 1]) {
    solid(mesh, [f.at(s * 0.17, at + 0.02, -0.02), f.at(s * 0.33, at + 0.05, 0.02), f.at(s * 0.21, at - 0.17, -0.36), f.at(s * 0.09, at - 0.15, -0.33)],
      [f.at(s * 0.17, at + 0.3, -0.02), f.at(s * 0.3, at + 0.27, 0.02), f.at(s * 0.17, at + 0.02, -0.38), f.at(s * 0.09, at + 0.02, -0.35)], { ...robe, color: scale(tone, 1.05) });
  }
  const dial = planeOf(f.at(0, at + 0.02, -0.4), f.way(-1, 0, 0), f.way(0, 0.97, 0.24));
  hoop(mesh, dial, 0.225, 0.29, -0.05, 0.03, { color: TONE.brass, map: FINE_STROKES }, 14, { bevel: 0.015 });
  disc(mesh, dial, 0, 0.235, 0.005, { color: scale(TONE.cream, 0.9), map: FINE_STROKES }, 14);
  const turn = ((index + 1) / 12) * Math.PI * 2;
  stroke(mesh, dial, 0, 0, Math.sin(turn) * 0.15, Math.cos(turn) * 0.15, 0.05, 0.012, { color: TONE.ink });
  stroke(mesh, dial, 0, 0, 0, 0.205, 0.028, 0.012, { color: TONE.ink });
  if (index % 2) candles(site, f.at(0.33, 0, -0.24), 2, 0.45, 5);
}

export function hours(site: Site): void {
  moonface(site);
  for (const [i, deg] of HOURS.entries()) hour(site, i, deg);
}
