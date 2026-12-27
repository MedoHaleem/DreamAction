import { Matrix4, Vector3 } from "three";
import { RING } from "../../../src/levels/places/midnight-plan";
import { P } from "../../../src/levels/places/midnight-way";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene } from "../things";
import { ROOF } from "./midnight-carousel";
import { around, at, fine, frameAt, L, type Look, orb, placed, type Site, T, tint } from "./midnight-kit";

/** What only passes by, or has changed when he comes back: an eye outside the doll's house, a shadow over the dial, the carousel in rags, and dolls on a shelf. */

const { sin, cos, PI, max, min } = Math;

/** A nesting doll of wood that does nothing. Its face looks along +z. */
function sleeping(m: PaintMesh, coat: Look): void {
  m.lathe(0, 0, 0, [[0.34, 0], [0.42, 0.05], [0.47, 0.35], [0.4, 0.66], [0.3, 0.8], [0.33, 0.98], [0.28, 1.2], [0.12, 1.34], [0, 1.37]], fine(coat), 12);
  m.lathe(0, 0.5, 0, [[0.46, 0], [0.475, 0.02], [0.45, 0.06]], L.gilt, 12);
  placed(m, new Matrix4().makeRotationX(PI / 2).setPosition(0, 1.02, 0.23), (p) => p.lathe(0, 0, 0, [[0.2, 0], [0.19, 0.08], [0, 0.11]], fine(T.bone), 12));
  for (const s of [-1, 1]) orb(m, s * 0.08, 1.05, 0.335, 0.035, L.ink, 6);
}
/** On top of the shelf over the bench: all of them look at the wall, but one. */
export function buildDolls(site: Site): void {
  const { mesh: m } = site;
  for (let i = 0; i < 7; i++) placed(m, at(-46.25, 9.72, -84.6 + i * 1.7 - i * i * 0.06, i === 3 ? PI / 2 : -PI / 2, 1.5 - i * 0.14), (p) => sleeping(p, i % 2 ? L.crimson : tint(T.berry, 1.1)));
}

export function omens(kit: Kit): (scene: Scene) => void {
  const of = (build: (m: PaintMesh) => void): ReturnType<Kit["thing"]> => {
    const mesh = new PaintMesh();
    build(mesh);
    return kit.thing(mesh, 1);
  };
  // Painted on a board twice as high as a door; it looks along +x.
  const eye = of((m) => {
    const f = frameAt(m, 0, 0, 0, PI / 2);
    const lid = (k: number, up: number): Vec3 => [-3.4 + k * 6.8, up * 1.75 * sin(k * PI), 0];
    const [white, edge] = [{ ...fine(T.cream), glow: 0.35, id: m.freshId() }, { ...L.ink, id: m.freshId() }];
    for (let i = 0; i < 20; i++) {
      const [a, b] = [i / 20, (i + 1) / 20];
      f.sheet([lid(a, -1), lid(b, -1), lid(b, 1), lid(a, 1)], [0, 0, 1], white);
      f.sheet([lid(a, -1), lid(b, -1), lid(b, 1), lid(a, 1)].map(([x, y]) => [x, y, -0.08]) as unknown as [Vec3, Vec3, Vec3, Vec3], [0, 0, -1], edge);
      for (const s of [-1, 1]) f.bar(lid(a, s), lid(b, s), 0.14, edge, 5);
    }
    const ring = (r: number, out: number, look: Look): void => placed(m, new Matrix4().makeRotationZ(-PI / 2).setPosition(out, 0, 0), (p) => p.lathe(0, 0, 0, [[r, 0], [r * 0.97, 0.04], [0, 0.05]], look, 22));
    ring(1.45, 0.04, fine(T.paperBlue));
    ring(1.1, 0.1, fine(L.navy));
    ring(0.62, 0.16, fine(L.ink));
    orb(m, 0.24, 0.5, 0.42, 0.2, { ...L.lamp, glow: 1.2 }, 8);
    for (let i = 1; i < 8; i++) f.bar(lid(i / 8, 1), [lid(i / 8, 1)[0] * 1.16, lid(i / 8, 1)[1] + 0.75, 0], 0.09, L.ink, 4);
    for (const s of [-2, 2]) m.bar([0, 1.2, s], [0, 32, s], 0.04, T.string, 3);
  });
  // Something large on strings, dark against the dial: hat, arms, coat, and nothing below.
  const shadow = of((m) => {
    const dark: Look = { color: hex("#08060f"), id: m.freshId() };
    const flat = (points: readonly (readonly [number, number])[]): void => {
      for (let i = 1; i < points.length - 1; i++) m.twoSided([...points[0]!, 0], [...points[i]!, 0], [...points[i + 1]!, 0], [...points[0]!, 0], dark);
    };
    flat([[-2.6, -8], [2.8, -8.6], [2, 2], [-2, 2]]);
    flat(Array.from({ length: 14 }, (_, i) => [sin((i * PI) / 7) * 1.5, 4 + cos((i * PI) / 7) * 1.8] as const));
    flat([[-2.6, 5], [2.6, 5], [1.5, 5.5], [-1.5, 5.5]]);
    flat([[-1.4, 5.4], [1.4, 5.4], [1.1, 8.4], [-1.1, 8.4]]);
    for (const s of [-1, 1]) {
      flat([[s * 1.8, 1.8], [s * 1.8, 0.6], [s * 6, 2.6], [s * 6, 3.4]]);
      flat([[s * 6, 3.4], [s * 5.2, 2.8], [s * 6.6, -2.6], [s * 7.2, -2.4]]);
      for (const k of [-0.5, 0, 0.5]) m.bar([s * 6.9 + k * 0.5, -2.4, 0], [s * 7 + k * 1.6, -4.4, 0], 0.12, dark, 4);
      m.bar([s * 6.2, 3.2, 0], [s * 4.6, 40, 0], 0.08, dark, 4);
      m.bar([s * 1, 7, 0], [s * 1.4, 40, 0], 0.08, dark, 4);
    }
  });
  // The roof of the carousel in rags, and all its lamps red.
  const rags = of((m) => {
    const rim = RING.poles + 0.75;
    around(30, (a, i) => {
      orb(m, sin(a) * (rim + 0.06), -0.5, cos(a) * (rim + 0.06), 0.2, { color: [0.95, 0.05, 0.04], glow: 0.7 }, 6);
      if (i % 3 === 1) return;
      const long = 1 + ((i * 7) % 5) * 0.32;
      const look: Look = { ...[T.sugar, L.wine, T.paperNight, L.crimson][i % 4]!, id: m.freshId() };
      const p = (k: number, down: number): Vec3 => [sin(a + k) * (rim + 0.05), -down, cos(a + k) * (rim + 0.05)];
      m.twoSided(p(0.14, long * 0.9), p(0.05, long * 1.35), p(0.05, 0.2), p(0.14, 0.2), look);
      m.twoSided(p(0.05, long * 1.1), p(-0.03, long * 0.75), p(-0.03, 0.2), p(0.05, 0.2), look);
    });
  });
  const place = new Matrix4();
  const large = new Vector3(2.3, 2.3, 2.3);
  return ({ w, dream }) => {
    for (const thing of [eye, shadow, rags]) thing.clear();
    const home = w.beats["b-at-home"]!.begun;
    if (w.part === P.house && home !== null) {
      // From the front of the house to the back, looking in, in half a minute.
      const k = (w.time - home - 1) / 32;
      if (k > 0 && k < 1) eye.put(place.makeRotationZ(0.05 * sin(dream * 0.8)).setPosition(88.4 - 1.5 * sin(k * PI), 4.8 + 0.3 * sin(dream * 0.6), -92 + k * 40));
    }
    const face = w.beats["b-face"]!.begun;
    if (w.part === P.backwards && face !== null) {
      const k = min(1, max(0, (w.time - face) / 7));
      // Higher than the middle of the dial, or the fingers of the hand that carries him would hide it.
      if (k < 1) shadow.put(place.makeRotationZ(0.06 * sin(dream * 1.3)).scale(large).setPosition(-32 + k * 64, 40 + 1.2 * sin(dream * 0.9), 58));
    }
    if (w.part >= P.backwards) rags.put(place.makeRotationY(0.01 * sin(dream * 1.4)).setPosition(RING.x, ROOF.low, RING.z));
    for (const thing of [eye, shadow, rags]) thing.show();
  };
}
