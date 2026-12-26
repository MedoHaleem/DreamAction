import { SPAN, WINCHES } from "../../../src/levels/places/bridge-plan";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { TownScene } from "../../../src/ui/campaign/town/kit";
import { car } from "../../../src/ui/campaign/town/vehicles";
import { girder, laced, lampPost, lanternHead, P, planks, railing, strut, stuffOf, tones } from "./bridge-iron";
import { FAR, GATE } from "./bridge-water-side";

/** What moves on the Storm Bridge, each piece modelled around its own origin. */

const made = (build: (mesh: PaintMesh) => void): PaintMesh => {
  const mesh = new PaintMesh();
  build(mesh);
  return mesh;
};

/** The middle span: a round drum, two arms with rounded ends, their railings, and the frame from which they hang. */
export const spanMesh = (): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  const { drum, rim, wide } = SPAN;
  const plateTone = tones(mesh, hex("#64797c"), { map: 0 }, 0.13);
  const n = 32;
  const ring = (r0: number, r1: number, look: (i: number) => Look, y = 0): void => {
    for (let i = 0; i < n; i++) {
      const at = (k: number, r: number): Vec3 => [Math.sin((k / n) * Math.PI * 2) * r, y, Math.cos((k / n) * Math.PI * 2) * r];
      mesh.quad(at(i, r1), at(i + 1, r1), at(i + 1, r0), at(i, r0), look(i), [0, 1, 0]);
    }
  };
  ring(1.2, 6.72, () => ({ color: hex("#1f2b2e"), id: 201 }));
  // Boards lie across from beam to beam, like the threads of a web; the wet lies on some, and some are new.
  const next = random(1907);
  for (let i = 0; i < 16; i++) for (const [r0, r1, rows] of [[1.32, 3.88, 10], [4.22, 6.7, 9]] as const) for (let k = 0; k < rows; k++) {
    const [a, b] = [(i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2];
    const [p, q] = [r0 + ((r1 - r0) * k) / rows + 0.013, r0 + ((r1 - r0) * (k + 1)) / rows - 0.013];
    const at = (t: number, r: number, off: number): Vec3 => [Math.sin(t) * r + Math.cos(t) * off, 0.006, Math.cos(t) * r - Math.sin(t) * off];
    const kind = next();
    const tone = kind < 0.12 ? hex("#8b7d6a") : kind < 0.4 ? hex("#53676a") : kind < 0.5 ? hex("#4b443c") : hex("#6b5e50");
    const board: Look = { color: scale(tone, 0.8 + next() * 0.36), skin: Skin.wood, map: LONG_STROKES, id: 1 + ((i * 47 + k * 29 + rows) % 253) };
    mesh.quad(at(a, q, 0.07), at(b, q, -0.07), at(b, p, -0.07), at(a, p, 0.07), board, [0, 1, 0]);
    for (const [t, off] of [[a, 0.2], [b, -0.2]] as const) {
      const [x, , z] = at(t, (p + q) / 2, off);
      mesh.turnedBox(x, 0.006, z, 0.035, 0.006, 0.035, t, { color: hex("#2b3436"), id: 202, map: FINE_STROKES });
    }
  }
  const worn = (i: number): Look => ({ color: scale(hex("#5b6f70"), 0.86 + ((i * 7) % 5) * 0.07), skin: Skin.stone, map: FINE_STROKES, id: 203 + (i % 3) });
  ring(3.88, 4.22, (i) => worn(i), 0.012);
  ring(6.52, 6.76, (i) => worn(i + 2), 0.013);
  ring(4.02, 4.08, () => ({ color: hex("#25343a"), id: 206, map: FINE_STROKES }), 0.016);
  ring(6.7, drum, (i) => plateTone(i));
  ring(0.9, 1.34, (i) => worn(i + 1), 0.012);
  ring(0, 0.92, () => ({ color: hex("#33474c"), id: 207, map: FINE_STROKES }), 0.016);
  // On the cap over its axle a rose of the winds is cast, and bolts hold it.
  for (let i = 0; i < 8; i++) {
    const [t, far] = [(i / 8) * Math.PI * 2, i % 2 ? 0.5 : 0.78];
    const at = (turn: number, r: number): Vec3 => [Math.sin(turn) * r, 0.02, Math.cos(turn) * r];
    for (const s of [-1, 1]) {
      const [p, q, r] = [at(0, 0), at(t, far), at(t + s * 0.39, 0.2)];
      const look: Look = { color: hex(s > 0 ? "#9db0a8" : "#5f7a7c"), id: 208 + (s > 0 ? 1 : 0), map: FINE_STROKES };
      mesh.tri(p, s > 0 ? q : r, s > 0 ? r : q, [0, 1, 0], [0, 1, 0], [0, 1, 0], look);
    }
    mesh.lathe(Math.sin(t + 0.39) * 1.12, 0.012, Math.cos(t + 0.39) * 1.12, [[0.05, 0], [0.04, 0.014], [0, 0.018]], { color: hex("#8fa39f"), id: 210, map: FINE_STROKES }, 7);
  }
  // The iron plates around it: seams with bolts, and ridges that keep feet from slipping.
  for (let i = 0; i < 32; i++) {
    const t = (i / 32) * Math.PI * 2;
    const at = (r: number, off: number, up = 0.006): Vec3 => [Math.sin(t) * r + Math.cos(t) * off, up, Math.cos(t) * r - Math.sin(t) * off];
    mesh.quad(at(drum - 0.02, -0.014), at(drum - 0.02, 0.014), at(6.72, 0.014), at(6.72, -0.014), { color: hex("#26363b"), id: 211, map: FINE_STROKES }, [0, 1, 0]);
    for (const r of [6.82, 7.36]) for (const off of [-0.08, 0.08]) {
      const [x, , z] = at(r, off);
      mesh.turnedBox(x, 0.002, z, 0.045, 0.012, 0.045, t, { color: hex("#8fa39f"), id: 212, map: FINE_STROKES });
    }
  }
  // Where nobody should stand while it turns: worn stripes along its edge, except where the arms go on.
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    if (Math.abs(Math.sin(a + 0.04)) * 7 < wide + 0.1 || i % 11 === 4) continue;
    const at = (b: number, r: number): Vec3 => [Math.sin(b) * r, 0.013, Math.cos(b) * r];
    mesh.quad(at(a, 7.3), at(a + 0.044, 7.3), at(a + 0.084, 6.85), at(a + 0.04, 6.85), { color: hex(i % 3 ? "#a8a07e" : "#8f8a70"), id: mesh.freshId(), map: FINE_STROKES }, [0, 1, 0]);
  }
  // Its winches, on brackets over the water. Their great wheels turn with it, and are drawn by what moves.
  for (const [i, { a, r }] of WINCHES.entries()) {
    const at = (out: number, t: number, y: number): Vec3 => [Math.sin(a) * (r + out) + Math.cos(a) * t, y, Math.cos(a) * (r + out) - Math.sin(a) * t];
    strut(mesh, at(-1, 0, -0.32), at(0.85, 0, -0.32), 1.9, 0.18, stuff.iron(i));
    for (const t of [-0.7, 0.7]) strut(mesh, at(-0.9, t, -0.95), at(0.7, t, -0.45), 0.13, 0.16, stuff.lit(i + t));
    for (const out of [-0.3, 0.45]) {
      for (const s of [-1, 1]) strut(mesh, at(out, s * 0.62, -0.23), at(out, s * 0.06, 1.05), 0.09, 0.15, stuff.lit(i + s), [Math.sin(a), 0, Math.cos(a)]);
      strut(mesh, at(out, -0.42, 0.3), at(out, 0.42, 0.3), 0.07, 0.1, stuff.iron(i + 2));
      mesh.bar(at(out - 0.07, 0, 0.92), at(out + 0.07, 0, 0.92), 0.13, stuff.dark(1), 8);
    }
    // The drum, its rope, and where that goes up to the frame.
    mesh.bar(at(-0.24, 0, 0.92), at(0.4, 0, 0.92), 0.24, stuff.plank(i), 12);
    for (let k = 0; k < 8; k++) mesh.bar(at(-0.21 + k * 0.074, 0, 0.92), at(-0.15 + k * 0.074, 0, 0.92), 0.285 + (k % 2) * 0.012, { color: hex(k % 2 ? "#9d8d63" : "#7f7150"), id: mesh.freshId(), map: FINE_STROKES }, 12);
    mesh.wire([at(0.1, 0.28, 0.95), [Math.sign(Math.sin(a)) * 6.1, 5.3, Math.sign(Math.cos(a)) * 0.2]], 0.03, stuff.dark(3), 5);
    // A crank, and a lantern on a hook over it.
    strut(mesh, at(0.62, 0, 0.92), at(0.62, 0.34, 1.12), 0.04, 0.07, stuff.dark(2));
    mesh.bar(at(0.6, 0.34, 1.12), at(0.84, 0.34, 1.12), 0.035, stuff.plank(5), 6);
    mesh.wire([at(0.45, -0.1, 1), at(0.45, -0.12, 1.9), at(0.3, -0.1, 2.02), at(0.12, -0.06, 1.94)], 0.022, stuff.dark(1), 4);
    lanternHead(mesh, ...at(0.12, -0.06, 1.74), 0.3, 2.8);
  }
  // Spokes over the boards, and bolts on them.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const at = (r: number, s: number): Vec3 => [Math.sin(a) * r + Math.cos(a) * s, 0.014, Math.cos(a) * r - Math.sin(a) * s];
    mesh.quad(at(1.25, -0.06), at(1.25, 0.06), at(6.75, 0.13), at(6.75, -0.13), stuff.iron(i), [0, 1, 0]);
    for (const r of [2, 3, 5, 6]) mesh.box(Math.sin(a) * r, 0.014, Math.cos(a) * r, 0.07, 0.02, 0.07, stuff.lit(i), "b");
  }
  mesh.lathe(0, -1, 0, [[drum - 0.5, 0], [drum, 0.12], [drum, 0.99], [drum - 0.1, 0.995]], stuff.iron(1), 40);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    mesh.turnedBox(Math.sin(a) * drum, -0.86, Math.cos(a) * drum, 0.09, 0.8, 0.12, a, stuff.lit(i));
    // A kerb where no arm goes on.
    const side = Math.abs(Math.sin(a + Math.PI / 40)) * drum;
    if (side > wide + 0.2) {
      const [p, q] = [a, a + Math.PI / 20].map((b): Vec3 => [Math.sin(b) * (drum + 0.07), 0.14, Math.cos(b) * (drum + 0.07)]) as [Vec3, Vec3];
      strut(mesh, p, q, 0.16, 0.3, stuff.lit(i));
      if (i % 3 === 0) strut(mesh, [p[0], 0.2, p[2]], [p[0] * 1.01, 1, p[2] * 1.01], 0.08, 0.08, stuff.iron(i));
    }
  }
  const [inner, outer] = [(x: number): number => Math.sqrt(drum ** 2 - x ** 2) - 0.02, (x: number): number => Math.sqrt(rim ** 2 - x ** 2)];
  const strips = 10;
  for (const s of [1, -1]) {
    for (let i = 0; i < strips; i++) {
      const [a, b] = [-wide + (2 * wide * i) / strips, -wide + (2 * wide * (i + 1)) / strips];
      for (let k = 0; k < 5; k++) {
        const z = (x: number, m: number): number => s * (inner(x) + (outer(x) - inner(x)) * m);
        const [p, q, r, t]: [Vec3, Vec3, Vec3, Vec3] = [[a, 0, z(a, k / 5)], [b, 0, z(b, k / 5)], [b, 0, z(b, (k + 1) / 5)], [a, 0, z(a, (k + 1) / 5)]];
        const look = k === 4 ? stuff.lit(i) : i === 0 || i === strips - 1 ? plateTone(k + i) : stuff.plank(k * 2 + (i % 2) + 1);
        if (s > 0) mesh.quad(t, r, q, p, look, [0, 1, 0]);
        else mesh.quad(p, q, r, t, look, [0, 1, 0]);
      }
      const [e, f]: [Vec3, Vec3] = [[a, 0, s * outer(a)], [b, 0, s * outer(b)]];
      const down = (v: Vec3): Vec3 => [v[0], -0.8, v[2]];
      if (s > 0) mesh.quad(down(e), down(f), f, e, stuff.iron(i));
      else mesh.quad(down(f), down(e), e, f, stuff.iron(i));
    }
    for (const x of [-1, 1]) {
      girder(mesh, [x * (wide + 0.1), -0.5, s * 6.2], [x * (wide + 0.1), -0.5, s * 11.9], 0.3, 0.92, stuff.iron, s + x);
      for (let z = 7; z < 11.8; z += 0.8) mesh.box(x * (wide + 0.22), -0.9, s * z, 0.05, 0.8, 0.07, stuff.lit(z * 3), "b");
      railing(mesh, stuff, [x * wide, 0, s * 6.3], [x * wide, 0, s * 12], { seed: 80 + s * 2 + x });
      // The post of its gate.
      mesh.box(x * (wide + 0.02), 0, s * 11.7, 0.26, 1.5, 0.26, stuff.iron(2), "b");
      mesh.box(x * (wide + 0.02), 1.5, s * 11.7, 0.34, 0.1, 0.34, stuff.lit(1), "");
    }
    for (let z = 7.9; z < 11.2; z += 1.7) mesh.quad([-0.08, 0.014, s > 0 ? z + 1 : -z], [0.08, 0.014, s > 0 ? z + 1 : -z], [0.08, 0.014, s > 0 ? z : -z - 1], [-0.08, 0.014, s > 0 ? z : -z - 1], { color: P.mark, id: mesh.freshId(), map: FINE_STROKES }, [0, 1, 0]);
  }
  mesh.quad([-wide, -0.82, -11.9], [wide, -0.82, -11.9], [wide, -0.82, 11.9], [-wide, -0.82, 11.9], stuff.dark(1), [0, -1, 0]);

  // The frame over the drum, whose floor it leaves free: two legs that stand on brackets outside it and lean in above his head,
  // their ties, and long rods down to the ends of the arms.
  const top = 9.6;
  for (const s of [-1, 1]) {
    const knee: Vec3 = [s * 8.6, 3.3, 0];
    strut(mesh, [s * 7.2, -0.62, 0], [s * 9.7, -0.62, 0], 1.5, 0.3, stuff.iron(1));
    for (const e of [-1, 1]) {
      strut(mesh, [s * 7.3, -0.92, e * 0.6], [s * 9.5, -0.72, e * 0.6], 0.14, 0.2, stuff.lit(e + 1));
      mesh.box(s * 9.2, -0.47, e * 0.55, 0.5, 0.06, 0.24, stuff.dark(1), "b");
    }
    laced(mesh, [s * 9.2, -0.5, 0], knee, 0.5, 0.62, stuff.lit, s + 1, [0, 0, 1]);
    laced(mesh, [s * 8.68, 3.05, 0], [s * 1.5, top, 0], 0.5, 0.62, stuff.lit, s + 1, [0, 0, 1]);
    // The plate over its knee, with rivets.
    for (const e of [-1, 1]) {
      mesh.box(s * 8.62, 2.95, e * 0.27, 0.62, 0.66, 0.05, stuff.iron(2), "");
      for (const dx of [-0.22, 0, 0.22]) for (const y of [3.02, 3.48]) mesh.box(s * 8.62 + dx, y, e * 0.3, 0.07, 0.07, 0.04, stuff.lit(dx * 9), "");
    }
    for (const e of [-1, 1]) {
      strut(mesh, [s * 9.2, -0.4, e * 0.6], [s * 8.8, 2.4, e * 0.2], 0.12, 0.14, stuff.iron(e + 2), [1, 0, 0]);
      mesh.wire([[s * 1.4, top - 0.1, 0], [s * 4.35, 1.1, e * 10.9]], 0.045, stuff.dark(e + 2), 5);
      mesh.wire([[s * 1.4, top - 0.4, 0], [s * 4.35, 1.1, e * 7.4]], 0.035, stuff.dark(e + 1), 5);
      mesh.box(s * 4.35, 0.75, e * 10.9, 0.2, 0.4, 0.3, stuff.lit(2), "");
      mesh.box(s * 4.35, 0.75, e * 7.4, 0.2, 0.4, 0.3, stuff.lit(3), "");
    }
  }
  laced(mesh, [-6.3, 5.4, 0], [6.3, 5.4, 0], 0.36, 0.6, stuff.iron, 1);
  laced(mesh, [-1.7, top, 0], [1.7, top, 0], 0.5, 0.7, stuff.lit, 1);
  strut(mesh, [-1.9, top + 0.42, 0], [1.9, top + 0.42, 0], 0.9, 0.12, stuff.iron(2));
  mesh.lathe(0, top + 0.48, 0, [[0.5, 0], [0.42, 0.3], [0.2, 0.42], [0.16, 0.8]], stuff.dark(1), 10);
  mesh.lathe(0, top + 1.28, 0, [[0.1, 0], [0.5, 0.2], [0.58, 0.62], [0.38, 1.05], [0, 1.2]], { color: P.lampHot, glow: 2.8, id: mesh.freshId(), map: FINE_STROKES }, 12);
  // The working lamp, low over the drum.
  mesh.wire([[0, 5.1, 0], [0, 4.55, 0]], 0.02, stuff.dark(1), 4);
  mesh.lathe(0, 4.25, 0, [[0.42, 0], [0.36, 0.12], [0.1, 0.32], [0, 0.34]], stuff.dark(2), 10);
  mesh.lathe(0, 4.16, 0, [[0, 0], [0.24, 0.02], [0.32, 0.1]], { color: P.lampHot, glow: 2.8, id: mesh.freshId(), map: FINE_STROKES }, 10);
});

/** A great cogwheel, turning about its z. */
export const cogMesh = (): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  const teeth = 20;
  const at = (a: number, r: number): Vec3 => [Math.cos(a) * r, Math.sin(a) * r, 0];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    strut(mesh, at(a, 0.6), at(a + (Math.PI * 2) / teeth, 0.6), 0.1, 0.13, stuff.iron(i % 4), [0, 0, 1]);
    strut(mesh, at(a, 0.62), at(a, 0.76), 0.1, 0.11, stuff.lit(i % 3), [0, 0, 1]);
  }
  for (let i = 0; i < 5; i++) strut(mesh, at((i / 5) * Math.PI * 2, 0.08), at((i / 5) * Math.PI * 2, 0.58), 0.06, 0.13, stuff.rust(i), [0, 0, 1]);
  mesh.bar([0, 0, -0.08], [0, 0, 0.08], 0.14, stuff.lit(2), 10);
});

/** The far door of the hut, from its hinge along +z, as wide as the doorway. */
export const doorMesh = (): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  const boards = tones(mesh, hex("#4d8a86"), { map: FINE_STROKES }, 0.14);
  for (let i = 0; i < 7; i++) mesh.box(0, 0.05, 0.13 + i * 0.24, 0.05, i > 1 && i < 5 ? 1.25 : 2.03, 0.225, boards(i), "");
  // A pane through which one sees where the way goes on.
  mesh.box(0, 1.3, 0.85, 0.045, 0.5, 0.68, { color: hex("#5f9d9b"), glow: 0.35, id: mesh.freshId(), map: FINE_STROKES }, "");
  for (const y of [1.27, 1.52, 1.8]) mesh.box(0, y, 0.85, 0.08, 0.05, 0.74, stuff.kerb(1), "");
  mesh.box(0, 1.8, 0.85, 0.05, 0.28, 0.7, boards(3), "");
  for (const z of [0.5, 0.85, 1.2]) mesh.box(0, 1.27, z, 0.08, 0.56, 0.05, stuff.kerb(1), "");
  for (const s of [-1, 1]) {
    for (const y of [0.3, 1.05]) mesh.box(s * 0.04, y, 0.85, 0.035, 0.13, 1.56, boards(6), "");
    strut(mesh, [s * 0.045, 0.4, 0.2], [s * 0.045, 1.08, 1.5], 0.03, 0.12, boards(5), [1, 0, 0]);
    for (const y of [0.36, 1.11]) mesh.box(s * 0.062, y - 0.02, 0.35, 0.015, 0.05, 0.66, stuff.dark(1), "");
    mesh.bar([s * 0.05, 1.02, 1.56], [s * 0.13, 1.02, 1.56], 0.035, stuff.lit(1), 7);
  }
});
/** The lantern in the hut, hanging from its nail. */
export const swingMesh = (): PaintMesh => made((mesh) => {
  mesh.wire([[0, 0, 0], [0, -0.28, 0]], 0.012, { color: P.ironDark, id: 7 }, 3);
  lanternHead(mesh, 0, -0.42, 0, 0.36, 2.8);
});
/** The light of a lamp on the bridge, and of one on a tower: put over their dark glass. */
export const roadGlow = (s: number): PaintMesh => made((mesh) => strut(mesh, [-s * -0.28, 0.12, 0], [s * -0.3, 0.06, 0], 0.235, 0.075, { color: P.lampHot, glow: 2.6, map: FINE_STROKES, id: mesh.freshId() }));
export const towerGlow = (): PaintMesh => made((mesh) => mesh.lathe(0, -0.37, 0, [[0.06, 0], [0.32, 0.16], [0.38, 0.38], [0.28, 0.63], [0, 0.74]], { color: P.lampHot, glow: 2.6, map: FINE_STROKES, id: mesh.freshId() }, 10));

/** One arm of a gate, from its hinge along +x: red and pale, with a skirt of rods. */
export const armMesh = (long: number): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  const parts = Math.round(long / 0.55);
  for (let i = 0; i < parts; i++) {
    const [a, b] = [(long * i) / parts, (long * (i + 1)) / parts];
    strut(mesh, [a, 0, 0], [b, 0, 0], 0.09, 0.17 - i * 0.006, { color: i % 2 ? P.cream : P.warn, id: mesh.freshId(), glow: i % 2 ? 0.34 : 0.62 });
    if (i > 0) strut(mesh, [a, -0.05, 0], [a, -0.72, 0], 0.03, 0.03, stuff.iron(i), [1, 0, 0]);
  }
  strut(mesh, [0.4, -0.7, 0], [long - 0.1, -0.7, 0], 0.035, 0.05, stuff.lit(1));
  // The weight behind its hinge.
  strut(mesh, [-0.75, 0, 0], [0, 0, 0], 0.12, 0.16, stuff.dark(1));
  mesh.box(-0.72, -0.24, 0, 0.36, 0.46, 0.26, stuff.rust(1), "");
});

/** A length of the old deck that hangs on four cables; its floor is 3 × 4.9 m. */
export const hangerMesh = (): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  planks(mesh, stuff, -1.42, 1.42, -2.45, 2.45, 0.016, "x", { wide: 0.31, thick: 0.08, seed: 4, ragged: 0.12 });
  for (const s of [-1, 1]) {
    girder(mesh, [s * 1.44, -0.27, -2.6], [s * 1.44, -0.27, 2.6], 0.24, 0.5, stuff.iron, s + 1);
    laced(mesh, [s * 1.2, -0.85, -2.2], [s * 1.2, -0.85, 2.2], 0.16, 0.7, stuff.rust, s);
    for (const e of [-1, 1]) {
      mesh.box(s * 1.44, -0.06, e * 2.2, 0.3, 0.12, 0.34, stuff.dark(1), "b");
      mesh.lathe(s * 1.44, 0.03, e * 2.2, [[0.1, 0], [0.1, 0.12], [0.04, 0.2]], stuff.lit(1), 8);
    }
  }
  for (const z of [-2.5, -0.8, 0.8, 2.5]) girder(mesh, [-1.4, -0.3, z], [1.4, -0.3, z], 0.2, 0.34, stuff.iron, Math.round(z));
  // It was a road once.
  mesh.box(0.2, -0.02, -1.2, 0.17, 0.05, 1.3, { color: P.mark, id: mesh.freshId(), map: FINE_STROKES }, "b");
});

/** The girder that tips, about its middle: one big beam with a plank walk. Half of it, for when it has been bitten through. */
export const tipMesh = (from: number, to: number): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  for (const x of [-0.72, 0.72]) girder(mesh, [x, -0.3, from], [x, -0.3, to], 0.34, 0.56, stuff.rust, Math.round(x));
  planks(mesh, stuff, -0.88, 0.88, from + 0.05, to - 0.05, 0.016, "x", { wide: 0.36, thick: 0.05, seed: 6, ragged: 0.1 });
  for (let z = from + 0.3; z < to; z += 1.2) girder(mesh, [-0.7, -0.32, z], [0.7, -0.32, z], 0.14, 0.3, stuff.iron, Math.round(z));
  for (const x of [-0.89, 0.89]) for (let z = from + 0.3; z < to; z += 0.6) mesh.box(x, -0.32, z, 0.05, 0.06, 0.06, stuff.lit(z * 2), "");
});

/** A third of the timber bridge behind the gate, about its middle; 1.14 m of it. */
export const neckMesh = (seed: number): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  planks(mesh, stuff, -0.565, 0.565, -3.5, 3.5, 0.016, "z", { wide: 0.28, thick: 0.1, seed: 30 + seed, ragged: 0.12 });
  for (const z of [-3.1, -1.1, 1.1, 3.1]) girder(mesh, [-0.57, -0.3, z], [0.57, -0.3, z], 0.24, 0.36, stuff.iron, seed);
  for (const s of [-1, 1]) {
    strut(mesh, [-0.57, 0.98, s * 3.52], [0.57, 0.98, s * 3.52], 0.1, 0.1, stuff.plank(seed));
    strut(mesh, [0, 0, s * 3.52], [0, 1, s * 3.52], 0.11, 0.11, stuff.plank(seed + 2), [0, 0, 1]);
    mesh.wire([[-0.57, 0.5, s * 3.52], [0, 0.42, s * 3.52], [0.57, 0.5, s * 3.52]], 0.025, { color: P.rope, id: mesh.freshId() }, 4);
  }
});

/** The lamp that is none, as like the others as it could be made. */
export const falseLampMesh = (): PaintMesh => made((mesh) => {
  lampPost(mesh, 0, 0, 0, 2.9);
  lanternHead(mesh, 0, 2.76, 0, 0.58, 2.8);
});
export const headMesh = (lit: boolean): PaintMesh => made((mesh) => lanternHead(mesh, 0, 0, 0, 0.62, lit ? 2.8 : 0));

/** A car that has stood in the river's spray for years: no wheels, no glass, much rust. `bent` is how much it has been crushed. */
export const wreckMesh = (paint: string, seed: number, bent = 0): PaintMesh => {
  const whole = new PaintMesh();
  car({ mesh: whole } as TownScene, { x: 0, z: 0, heading: 0 }, paint, false);
  const [out, next] = [new PaintMesh(), random(seed * 13 + 3)];
  const [rust, coat] = [P.rust, hex(paint)];
  const { data } = whole;
  for (let i = 0; i < data.length; i += 42) {
    const corner = (k: number): Vec3 => [data[i + k * 14]!, data[i + k * 14 + 1]!, data[i + k * 14 + 2]!];
    // Its wheels are gone, and it sits on its sills.
    const wheel = [0, 1, 2].every((k) => corner(k)[1] < 0.63 && Math.abs(Math.abs(corner(k)[2]) - 1.29) < 0.33 && Math.abs(corner(k)[0]) > 0.6 && Math.abs(corner(k)[0]) < 0.8601);
    if (wheel && [0, 1, 2].some((k) => corner(k)[1] < 0.34)) continue;
    const near = Math.abs(data[i + 6]! - coat[0]) + Math.abs(data[i + 7]! - coat[1]) + Math.abs(data[i + 8]! - coat[2]) < 0.06;
    const k = near && next() < 0.3 ? 0.25 + next() * 0.6 : next() * 0.12;
    for (let c = 0; c < 3; c++) {
      const [x, y, z] = corner(c);
      const dent = bent * (Math.sin(z * 2.7 + seed) * 0.16 + Math.sin(x * 4 + z * 1.3 + seed) * 0.08) * Math.max(0, y - 0.3);
      const color = blend([data[i + 6]!, data[i + 7]!, data[i + 8]!], rust, k);
      const glow = data[i + 11]!;
      out.data.push(x + dent * 0.4, Math.max(0, (y - 0.2) * (1 - bent * 0.22) - dent), z, ...data.slice(i + c * 14 + 3, i + c * 14 + 6), ...color, ...data.slice(i + c * 14 + 9, i + c * 14 + 11), glow > 0 ? 0.2 : 0, ...data.slice(i + c * 14 + 12, i + c * 14 + 14));
    }
  }
  const hole: Look = { color: scale(P.hole, 0.7), id: 3 };
  for (const s of [-1, 1]) for (const [a, b] of [[0.62, -0.12], [-0.28, -1.05]] as const) {
    // Broken panes.
    const p = (u: number, v: number): Vec3 => [s * (0.765 - v * 0.14 - bent * 0.05), 0.72 + v * 0.4 * (1 - bent * 0.3), a + (b - a) * u];
    out.twoSided(p(0.08, 0.1), p(0.9, 0.05), p(0.84, 0.86), p(0.3, 0.9), hole);
  }
  return out;
};
/** Ends of beams, a door, a hull's side: what lies between the wrecks in the gate. */
export const beamMesh = (long: number, seed: number): PaintMesh => made((mesh) => girder(mesh, [0, 0, -long / 2], [0, 0, long / 2], 0.3, 0.42, seed % 2 ? stuffOf(mesh).rust : stuffOf(mesh).iron, seed));
export const hullMesh = (): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  const rows = [[-1.7, 0.05], [-1.1, 0.6], [0, 0.85], [1, 0.75], [1.7, 0.5]] as const;
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const at = (n: number, m: number): Vec3 => [s * rows[n]![1] * (0.45 + m * 0.2), m * 0.24, rows[n]![0]];
    mesh.twoSided(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), k === 1 ? { color: hex("#3f8a86"), id: 5 } : stuff.plank(i + k));
  }
  for (const z of [-0.6, 0.4, 1.2]) mesh.box(0, 0.5, z, 1.3, 0.05, 0.22, stuff.plank(Math.round(z * 3)), "");
});
export const cableMesh = (): PaintMesh => made((mesh) => mesh.bar([0, 0, 0], [0, 1, 0], 0.032, { color: P.ironDark, id: 7 }, 5));
/** One leaf of the great gate, from its hinge along +x. */
export const leafMesh = (): PaintMesh => made((mesh) => {
  const stuff = stuffOf(mesh);
  for (let i = 0; i <= 8; i++) {
    const x = 0.08 + i * 0.39;
    const high = 6.2 + Math.sqrt(Math.max(0, 1 - ((GATE.wide - x) / 3.36) ** 2)) * 2.4;
    strut(mesh, [x, 0, 0], [x, high, 0], i % 8 ? 0.09 : 0.15, i % 8 ? 0.09 : 0.15, stuff.dark(i), [0, 0, 1], false);
    mesh.lathe(x, high, 0, [[0.09, 0], [0.02, 0.3], [0, 0.34]], stuff.dark(1), 5);
  }
  for (const y of [0.7, 3.2, 6]) strut(mesh, [0, y, 0], [GATE.wide - 0.08, y, 0], 0.12, 0.16, stuff.dark(2));
  strut(mesh, [0.1, 0.8, 0], [GATE.wide - 0.15, 3.1, 0], 0.05, 0.1, stuff.iron(1));
});
export { FAR, GATE };
