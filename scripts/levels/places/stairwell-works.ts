import { HANDS, LAST, PENDULUM } from "../../../src/levels/places/stairwell-plan";
import { FINE_STROKES, hex, type Look, PaintMesh, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chain, cog, face, floorPlane, frameAt, hoop, planeOf, solid, stone, stroke, TONE } from "./stairwell-kit";

/** The models of what moves in the tower and is neither floor nor door: the pendulum, the hands, birds, bars and wheels. */

const EMBER = hex("#ff4a22");
const AMBER = hex("#ffb02e");
const STEEL = hex("#8b95b4");
const made = (build: (mesh: PaintMesh) => void): PaintMesh => {
  const mesh = new PaintMesh();
  build(mesh);
  return mesh;
};

/** The pendulum hangs from 0 down along y and swings along z: a scythe on a chain. `burns` on the side where it hurts. */
/** `size` is that of its blade: the little sister, under the dial, has a smaller one. */
export const pendulum = (burns: boolean, long: number = PENDULUM.long, size = 1): PaintMesh => made((mesh) => {
  const low = -long;
  chain(mesh, [0, -0.35, 0], [0, low + 2.05, 0], 0.34, { color: scale(TONE.ironLit, 0.95) });
  // The blade, as two sides that meet in an edge: from its back over a shoulder to where it cuts.
  const n = 26;
  interface Cut { back: Vec3; mid: Vec3; edge: Vec3; hot: Vec3 }
  const at = (k: number): Cut => {
    // k from -1, the long point, to 1, the short one.
    const turn = k * 1.72;
    const reach = k < 0 ? 1.62 + 0.5 * k ** 4 : 1.62 - 0.1 * k * k;
    const broad = 0.98 * (1 - Math.abs(k) ** 1.7) + 0.02;
    const p = (r: number): Vec3 => [0, low + 0.1 - Math.cos(turn) * r * 0.98 * size, Math.sin(turn) * r * size];
    return { back: p(reach - broad), mid: p(reach - broad * 0.45), hot: p(reach - Math.min(0.13, broad * 0.4)), edge: p(reach) };
  };
  const push = ([, y, z]: Vec3, x: number): Vec3 => [x, y, z];
  const steel: Look = { color: scale(STEEL, 0.6), map: FINE_STROKES, id: mesh.freshId() };
  const bright: Look = { color: hex("#c6d0ea"), map: FINE_STROKES, id: mesh.freshId() };
  const hot: Look = burns ? { color: EMBER, glow: 2, id: mesh.freshId() } : { color: hex("#e8eefc"), map: FINE_STROKES, id: mesh.freshId() };
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(-1 + (2 * i) / n), at(-1 + (2 * (i + 1)) / n)];
    for (const s of [-1, 1]) {
      const side: Vec3 = [s, 0, 0];
      face(mesh, [push(a.back, s * 0.09), push(b.back, s * 0.09), push(b.mid, s * 0.11), push(a.mid, s * 0.11)], side, steel);
      face(mesh, [push(a.mid, s * 0.11), push(b.mid, s * 0.11), push(b.hot, s * 0.045), push(a.hot, s * 0.045)], side, bright);
      face(mesh, [push(a.hot, s * 0.05), push(b.hot, s * 0.05), push(b.edge, 0), push(a.edge, 0)], side, hot);
    }
    const up: Vec3 = [0, low - a.back[1], -a.back[2]];
    face(mesh, [push(a.back, -0.09), push(b.back, -0.09), push(b.back, 0.09), push(a.back, 0.09)], up, { ...steel, color: scale(STEEL, 0.9) });
  }
  // Where it is held: a claw of black iron with cracks in which it glows.
  const f = frameAt(mesh, 0, low, 0, 0);
  const iron: Look = { color: scale(TONE.iron, 1.2), map: FINE_STROKES };
  f.box(0, -0.75, 0, 0.32, 1.15, 0.5, iron, { bevel: 0.05 });
  f.box(0, 0.35, 0, 0.42, 0.42, 0.78, iron, { bevel: 0.08 });
  f.box(0, 0.75, 0, 0.3, 1.1, 0.34, iron, { bevel: 0.06 });
  for (const s of [-1, 1]) {
    solid(mesh, [f.at(-0.13, 0.35, s * 0.3), f.at(0.13, 0.35, s * 0.3), f.at(0.13, 0.5, s * 0.36), f.at(-0.13, 0.5, s * 0.36)], [f.at(-0.03, 0.95, s * 0.78), f.at(0.03, 0.95, s * 0.78), f.at(0.03, 1, s * 0.8), f.at(-0.03, 1, s * 0.8)], iron);
    for (const [y0, y1, z0, z1] of [[-0.6, 0.1, -0.1, 0.12], [-0.25, 0.3, 0.13, -0.02], [0.85, 1.5, 0.06, -0.05]] as const) f.sheet([[s * 0.165, y0, z0], [s * 0.165, y0 + 0.06, z0 + 0.06], [s * 0.165, y1, z1 + 0.03], [s * 0.165, y1, z1]], [s, 0, 0], burns ? { color: EMBER, glow: 1.7, id: 99 } : { color: hex("#4a2630"), id: 99 });
  }
  hoop(mesh, planeOf([0, low + 1.95, 0], [0, 0, 1], [0, 1, 0]), 0.14, 0.28, -0.07, 0.07, iron, 12, { bevel: 0.03 });
});

/** One hand of the dial along z; `hot` once it moves. */
export const hand = (name: keyof typeof HANDS, hot: boolean): PaintMesh => made((mesh) => {
  const { long, wide } = HANDS[name];
  const plane = floorPlane([0, 0, 0], 0);
  const iron: Look = { color: hex("#2a2336"), map: FINE_STROKES };
  const [low, high] = [0.05, 0.31];
  /** A long piece from one place along it to another, with its own width at each end. */
  const piece = (z0: number, z1: number, w0: number, w1: number, look: Look, top = high): void =>
    stone(mesh, [[-w0, low, z0], [w0, low, z0], [w1, low, z1], [-w1, low, z1]], [[-w0, top, z0], [w0, top, z0], [w1, top, z1], [-w1, top, z1]], look, { bevel: 0.05, edge: 1.7 });
  piece(-1.5, -0.4, wide * 0.5, wide * 0.8, iron);
  hoop(mesh, planeOf([0, 0, -1.75], plane.u, plane.v), 0.14, 0.36, low, high, iron, 14, { bevel: 0.05 });
  const eye = long * 0.68;
  for (let i = 0; i < 6; i++) piece(0.4 + ((eye - 0.8) * i) / 6, 0.4 + ((eye - 0.8) * (i + 1)) / 6, wide * (0.95 - i * 0.05), wide * (0.95 - (i + 1) * 0.05), iron);
  hoop(mesh, planeOf([0, 0, eye], plane.u, plane.v), wide * 1.1, wide * 2.4, low, high, iron, 16, { bevel: 0.05 });
  piece(eye + wide * 2.2, long - 0.9, wide * 0.6, wide, iron);
  piece(long - 0.9, long, wide, 0.03, iron);
  // A spine of brass, and fire along both edges as soon as it goes.
  for (let i = 0; i < 6; i++) stroke(mesh, plane, 0, 0.7 + ((eye - 1.2) * i) / 6, 0, 0.6 + ((eye - 1.2) * (i + 1)) / 6, 0.07, high + 0.006, { color: TONE.brassLit, map: FINE_STROKES });
  if (!hot) return;
  const fire: Look = { color: EMBER, glow: 2.1, id: 88 };
  for (const s of [-1, 1]) {
    const line = [[0.5, wide], [eye - wide * 2.4, wide * 0.72], [eye, wide * 2.5], [eye + wide * 2.4, wide * 0.66], [long - 0.9, wide * 1.04], [long, 0.05]] as const;
    for (let i = 0; i < line.length - 1; i++) {
      const [[z0, x0], [z1, x1]] = [line[i]!, line[i + 1]!];
      solid(mesh, [[s * x0, 0.1, z0], [s * (x0 + 0.055), 0.1, z0], [s * (x1 + 0.055), 0.1, z1], [s * x1, 0.1, z1]], [[s * x0, 0.24, z0], [s * (x0 + 0.055), 0.2, z0], [s * (x1 + 0.055), 0.2, z1], [s * x1, 0.24, z1]], fire);
    }
  }
});
/** What both hands turn on, low enough to be no hindrance. */
export const pivot = (): PaintMesh => made((mesh) => {
  const plane = floorPlane([0, 0, 0], 0);
  hoop(mesh, plane, 0, 0.62, 0, 0.33, { color: TONE.brass, map: FINE_STROKES }, 20, { bevel: 0.07 });
  hoop(mesh, plane, 0, 0.34, 0.33, 0.37, { color: TONE.brassDark, map: FINE_STROKES }, 14, { bevel: 0.03 });
});

/** Bars across the last stair, with points below; from 0 up to 3 m. */
export const bars = (deg: number): PaintMesh => made((mesh) => {
  const f = frameAt(mesh, 0, 0, 0, (deg * Math.PI) / 180);
  const iron: Look = { color: scale(TONE.ironLit, 0.9), map: FINE_STROKES };
  const [r0, r1] = [LAST.r0 + 0.12, LAST.r1 - 0.06];
  for (let r = r0; r <= r1 + 0.01; r += (r1 - r0) / 7) {
    f.bar([0, 0.18, r], [0, 3, r], 0.038, iron, 6);
    const [x, y, z] = f.at(0, 0.0, r);
    mesh.lathe(x, y, z, [[0, 0], [0.06, 0.2], [0, 0.3]], { ...iron, color: TONE.edge }, 5);
  }
  for (const y of [0.4, 1.6, 2.86]) f.box(0, y, (r0 + r1) / 2, 0.09, 0.12, r1 - r0 + 0.16, { ...iron, color: TONE.iron }, { bevel: 0.02 });
});

/** A bird of the clocks, no bigger than two fists; it looks along z. Its breast is where to shoot, and burns once it is thrown. */
export const clockBird = (thrown: boolean): PaintMesh => made((mesh) => {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const plume: Look = { color: scale(TONE.teal, 1.5), map: FINE_STROKES };
  const light: Look = { color: thrown ? EMBER : AMBER, glow: thrown ? 2.1 : 1.45, id: 90 };
  // Body, tail and head from cut wood.
  stone(mesh, [[-0.05, -0.1, -0.2], [0.05, -0.1, -0.2], [0.13, -0.15, 0.1], [-0.13, -0.15, 0.1]], [[-0.05, 0.02, -0.24], [0.05, 0.02, -0.24], [0.12, 0.12, 0.08], [-0.12, 0.12, 0.08]], plume, { bevel: 0.03 });
  solid(mesh, [[-0.03, -0.02, -0.2], [0.03, -0.02, -0.2], [0.09, 0.02, -0.44], [-0.09, 0.02, -0.44]], [[-0.03, 0.02, -0.2], [0.03, 0.02, -0.2], [0.09, 0.05, -0.44], [-0.09, 0.05, -0.44]], { ...plume, color: TONE.teal });
  f.box(0, 0.08, 0.1, 0.19, 0.19, 0.2, plume, { bevel: 0.05 });
  solid(mesh, [[-0.05, 0.12, 0.2], [0.05, 0.12, 0.2], [0.05, 0.16, 0.2], [-0.05, 0.16, 0.2]], [[-0.012, 0.13, 0.36], [0.012, 0.13, 0.36], [0.012, 0.15, 0.36], [-0.012, 0.15, 0.36]], { color: TONE.brassLit });
  f.sheet([[-0.1, -0.13, 0.115], [0.1, -0.13, 0.115], [0.1, 0.07, 0.115], [-0.1, 0.07, 0.115]], [0, 0, 1], light);
  for (const s of [-1, 1]) {
    f.box(s * 0.1, 0.2, 0.14, 0.02, 0.05, 0.05, { color: TONE.ink });
    solid(mesh, [[s * 0.1, 0.05, -0.1], [s * 0.1, 0.05, 0.08], [s * 0.36, 0.2, -0.02], [s * 0.36, 0.2, -0.12]], [[s * 0.1, 0.09, -0.1], [s * 0.1, 0.09, 0.08], [s * 0.36, 0.23, -0.02], [s * 0.36, 0.23, -0.12]], { ...plume, color: scale(TONE.brass, 1.1) });
  }
});
/** The ring around the face of a clock that leads, which looks along z: of amber, or burst and dark once it is silent. */
export const clockHeart = (r0: number, r1: number, lives: boolean): PaintMesh => made((mesh) => {
  const plane = planeOf([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const look: Look = lives ? { color: hex("#ff9a1c"), glow: 1, id: 95 } : { color: hex("#241a22"), map: FINE_STROKES, id: 96 };
  for (let i = 0; i < 6; i++) {
    const from = (i * Math.PI) / 3;
    if (!lives && i % 3 === 1) continue;
    hoop(mesh, plane, r0, r1, 0, lives ? 0.06 : 0.03, look, 5, { bevel: 0.015, from: from + 0.06, to: from + Math.PI / 3 - 0.06 });
  }
});
/** The spring it sits on, a metre long along z, to be drawn out. */
export const spring = (): PaintMesh => made((mesh) => {
  const look: Look = { color: scale(TONE.brass, 0.85), map: FINE_STROKES, id: 91 };
  const n = 8;
  const p = (i: number, s: number): Vec3 => [s * (i % 2 ? 0.075 : -0.075), 0, i / n];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) mesh.bar(p(i, s), p(i + 1, s), 0.016, look, 3);
});

/** The edge of a strip of floor that a bird will strike, and what fills it. */
export const patchEdge = (hw: number, hd: number): PaintMesh => made((mesh) => {
  const look: Look = { color: EMBER, glow: 1.5, id: 92 };
  const plane = floorPlane([0, 0, 0], 0);
  const [x, y, w] = [hw - 0.07, hd - 0.07, 0.07];
  stroke(mesh, plane, -x, -y, x, -y, w, 0, look);
  stroke(mesh, plane, -x, y, x, y, w, 0, look);
  stroke(mesh, plane, -x, -y, -x, y, w, 0, look);
  stroke(mesh, plane, x, -y, x, y, w, 0, look);
});
export const patchFill = (hw: number, hd: number): PaintMesh => made((mesh) => face(mesh, [[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]], [0, 1, 0], { color: hex("#8a2614"), glow: 0.75, id: 93 }));

/** A clock hand of 1 m, upwards from 0, that looks along z. */
export const clockHand = (wide: number): PaintMesh => made((mesh) => {
  const plane = planeOf([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const ink: Look = { color: hex("#1f1722"), id: 94 };
  stroke(mesh, plane, 0, -0.16, 0, 0.62, wide, 0, ink);
  stroke(mesh, plane, 0, 0.58, 0, 1, wide * 2.4, 0, ink, 0.01);
});

/** A wheel of 1 m that lies flat, for all that turns for nobody. */
export const idleWheel = (): PaintMesh => made((mesh) => {
  cog(mesh, floorPlane([0, 0, 0], 0), { teeth: 20, r: 0.94, tall: 0.13, rim: 0.7, thick: 0.13, spokes: 6, hub: 0.2 });
  mesh.lathe(0, -0.9, 0, [[0.05, 0], [0.05, 1.05], [0, 1.06]], { color: TONE.brassDark, map: FINE_STROKES }, 8);
});

/** A chain of the hanging stair, downwards from 0. */
export const hanger = (long: number): PaintMesh => made((mesh) => {
  chain(mesh, [0, 0, 0], [0, -long, 0], 0.22, { color: TONE.ironLit });
  hoop(mesh, planeOf([0, -long + 0.06, 0], [1, 0, 0], [0, 1, 0]), 0.1, 0.2, -0.05, 0.05, { color: TONE.iron, map: FINE_STROKES }, 10, { bevel: 0.02 });
});


