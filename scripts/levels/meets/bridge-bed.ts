import * as THREE from "three";
import { blend, hex, type Look, PaintMesh, random, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { away } from "../creatures/leviathan-body";
import { type Carried, createCarried } from "../places/bridge-paint";
import { hullMesh } from "../places/bridge-pieces";
import type { Kit } from "../things";
import { smooth } from "./camera";

/** What lies bare when the river has gone: mud in long ripples, stones, three boats, an anchor on its chain, and lamps without a light. */

const [X0, X1, Z0, Z1] = [8, 104, 52, 168];
export const BED = -3.75;
/** How high the ground of the river is somewhere: ripples along the stream, and a channel under the landing. */
export function bedAt(x: number, z: number): number {
  const ripple = 0.16 * Math.sin(z * 1.15 + 1.6 * Math.sin(x * 0.17)) + 0.1 * Math.sin(z * 2.3 + x * 0.4);
  return BED + ripple + 0.42 * Math.sin(x * 0.13 + 1) * Math.sin(z * 0.11) - 0.35 * Math.exp(-(((z - 104) / 7) ** 2));
}

const [MUD, SILT, WEED, DEEP, STONE]: Rgb[] = [hex("#2f4a50"), hex("#4c6a6c"), hex("#23403f"), hex("#142a31"), hex("#4a6469")];
function ground(): PaintMesh {
  const mesh = new PaintMesh();
  const next = random(77);
  // Fine near the landing, coarse far out.
  const lines = (from: number, to: number, middle: number): number[] => {
    const out = [middle];
    for (let step = 1.35, at = middle; at < to; step *= 1.045) out.push((at = Math.min(to, at + step)));
    for (let step = 1.35, at = middle; at > from; step *= 1.045) out.unshift((at = Math.max(from, at - step)));
    return out;
  };
  const [xs, zs] = [lines(X0, X1, 84), lines(Z0, Z1, 108)];
  const at = (i: number, j: number): Vec3 => [xs[i]!, bedAt(xs[i]!, zs[j]!), zs[j]!];
  const below: Vec3 = [84, -90, 110];
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const [x, z] = [xs[i]!, zs[j]!];
    const high = Math.max(0, Math.min(1, (bedAt(x, z) - BED) * 1.4 + 0.5));
    const tone = blend(blend(DEEP!, MUD!, high), high > 0.6 ? SILT! : WEED!, 0.3 + 0.12 * next());
    const look: Look = { color: tone, id: 1 };
    away(mesh, below, at(i, j), at(i + 1, j), at(i + 1, j + 1), look);
    away(mesh, below, at(i, j), at(i + 1, j + 1), at(i, j + 1), { ...look, color: blend(tone, SILT!, 0.05) });
  }
  for (let i = 0; i < 90; i++) {
    const [x, z, r] = [58 + next() * 44, 84 + next() * 52, 0.18 + next() ** 3 * 0.9];
    mesh.lathe(x, bedAt(x, z) - 0.1, z, [[r, 0], [r * 0.95, r * 0.4], [r * 0.5, r * 0.8], [0, r * 0.9]], { color: blend(STONE!, DEEP!, next() * 0.7), id: 30 + i }, 6);
  }
  // An anchor, and its chain up to the landing.
  const iron: Look = { color: hex("#5b4a3c"), id: 140 };
  const [ax, az] = [79.5, 103.2];
  const y = bedAt(ax, az);
  mesh.bar([ax - 1.3, y + 0.1, az], [ax + 1.2, y + 1.5, az + 0.3], 0.13, iron, 6);
  mesh.wire([[ax - 1.5, y + 1, az - 1], [ax - 1.75, y + 0.3, az - 0.5], [ax - 1.4, y + 0.05, az], [ax - 1.75, y + 0.2, az + 0.6], [ax - 1.5, y + 0.8, az + 1.1]], 0.12, iron, 6);
  for (let i = 0; i < 16; i++) {
    const k = i / 16;
    const p = (u: number): Vec3 => [ax + 1.2 + (81.5 - ax - 1.2) * u, y + 1.5 + (-1.3 - y - 1.5) * u - Math.sin(Math.PI * u) * 1.2, az + 0.3 + (108.4 - az - 0.3) * u];
    mesh.bar(p(k), p(k + 0.045), 0.085, iron, 4);
  }
  return mesh;
}

/** Boats: where they swim, how they turn, and how they lie once the water has gone. */
const BOATS = [
  { x: 77.2, z: 100.4, turn: 0.9, lies: [0.1, 0.5], size: 1.5 }, { x: 98.6, z: 107, turn: 2.2, lies: [-0.12, -0.6], size: 1.5 }, { x: 68.6, z: 94, turn: -0.4, lies: [0.08, -0.42], size: 1.7 },
] as const;

interface Bed {
  /** `level` is the height of the water at a place; null puts all of it away. */
  show(t: number, level: ((x: number, z: number) => number) | null, burns: (x: number, z: number) => number, wave: number): void;
}
/** The lanterns of the landing, and the lamps over the yard: where their glass is, and how big. */
const GLASSES = [...[70.6, 91.6].flatMap((x) => [-1, 1].map((s) => ({ x, y: 3.68, z: 116 + s * 7.7, size: 0.52 }))), ...[-1, 1].map((s) => ({ x: 84, y: 0.24, z: 116 + s * 7.3, size: 0.46 }))] as const;
export function createBed(kit: Kit): Bed {
  const land = createCarried(kit.view, ground());
  land.put(null);
  const boats: Carried[] = BOATS.map(() => createCarried(kit.view, hullMesh()));
  boats.forEach((boat) => boat.put(null));
  const sooty = new PaintMesh();
  sooty.lathe(0, -0.36, 0, [[0.27, 0], [0.4, 0.74]], { color: hex("#274248"), id: 1 }, 6);
  const shells = kit.thing(sooty, GLASSES.length);
  const strip = new PaintMesh();
  strip.box(0, -0.1, 0, 0.4, 0.12, 0.8, { color: hex("#274248"), id: 1 }, "");
  const covers = kit.thing(strip, 2);
  const [place, turn, spin, size, at] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    show(t, level, burns, wave) {
      shells.clear();
      covers.clear();
      land.put(level && level(86, 112) < -2.4 ? place.identity() : null);
      if (level) {
        for (const { x, y, z, size: big } of GLASSES) if (burns(x, z) <= 0) shells.at(x, y, z, 0, big);
        for (const s of [-1, 1]) if (burns(57.6, 116 + s * 4.15) <= 0) covers.at(57.6, 4.48, 116 + s * 4.17);
      }
      shells.show();
      covers.show();
      BOATS.forEach(({ x, z, turn: way, lies: [nod, tip], size: big }, i) => {
        // The wave takes with it the one that lay where the head comes up.
        if (!level || (i === 1 && wave > 0)) return boats[i]!.put(null);
        const [ground_, water] = [bedAt(x, z) + 0.1, level(x, z) - 0.25];
        const aground = 1 - smooth(-0.1, 0.9, water - ground_);
        const rocks = (1 - aground) * (0.1 + 0.25 * wave) * Math.sin(t * 2.2 + i * 2);
        turn.set(nod * aground + rocks, way + 0.12 * Math.sin(t * 0.6 + i), tip * aground + rocks * 0.6);
        boats[i]!.put(place.compose(at.set(x, Math.max(ground_, water), z), spin.setFromEuler(turn), size.set(big, big, big)));
      });
    },
  };
}
