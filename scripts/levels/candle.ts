import * as THREE from "three";
import { hex, type Look, PaintMesh, type Vec3 } from "../../src/ui/campaign/town/mesh";
import type { Kit } from "./things";

/**
 * The candle that waits on the way and lights one of his. Its sizes are read off the painted chamberstick on the glass
 * (`scripts/arena/hud/art/candle-1.webp`), 52 cm from the foot to the tip of the wick: radius and height, in metres.
 */
const SAUCER = [[0, 0], [0.042, 0], [0.08, 0.019], [0.11, 0.052], [0.106, 0.066], [0.09, 0.058], [0.06, 0.05], [0.03, 0.075], [0.019, 0.101], [0.033, 0.118], [0.04, 0.134], [0.033, 0.151], [0.045, 0.165], [0.06, 0.176], [0.062, 0.2], [0.046, 0.206]] as const;
const WAX = [[0.045, 0.2], [0.043, 0.25], [0.04, 0.28], [0.042, 0.33], [0.043, 0.365], [0.049, 0.381], [0.051, 0.4], [0.046, 0.43], [0.048, 0.464], [0.046, 0.485], [0.032, 0.492], [0, 0.478]] as const;
/** The flame in three heights, from its white heart up to the amber tip. */
const FLAME = [
  { color: "#fff0b8", glow: 2.3, rows: [[0, 0], [0.026, 0.02], [0.037, 0.05], [0.037, 0.07]] },
  { color: "#ffb838", glow: 1.45, rows: [[0.037, 0.07], [0.033, 0.095], [0.024, 0.125]] },
  { color: "#ff7d1c", glow: 1.4, rows: [[0.024, 0.125], [0.011, 0.17], [0, 0.21]] },
] as const;
const HIGH = 0.52;

function stick(): PaintMesh {
  const mesh = new PaintMesh();
  const gold: Look = { color: hex("#d8a23c"), glow: 0.55, id: mesh.freshId() };
  // It is lit from within, so that it is seen from far away in the dark.
  const wax: Look = { color: hex("#ffdf9e"), glow: 1.1, id: mesh.freshId() };
  mesh.lathe(0, 0, 0, SAUCER, gold, 14);
  mesh.lathe(0, 0, 0, WAX, wax, 12);
  // Wax that ran down and stayed.
  for (const [a, from, to] of [[0.4, 0.45, 0.33], [1.9, 0.44, 0.38], [3.1, 0.47, 0.27], [4.3, 0.45, 0.36], [5.4, 0.43, 0.3]] as const) {
    mesh.bar([Math.cos(a) * 0.046, from, Math.sin(a) * 0.046], [Math.cos(a) * 0.047, to, Math.sin(a) * 0.047], 0.009, wax, 5);
  }
  // The ring for a finger: its middle 9.5 cm out and 13.5 cm up.
  const ring: Vec3[] = Array.from({ length: 13 }, (_, i) => [0.095 + Math.cos((i / 12) * Math.PI * 2) * 0.03, 0.135 + Math.sin((i / 12) * Math.PI * 2) * 0.034, 0]);
  mesh.wire(ring, 0.007, gold, 5);
  mesh.bar([0, 0.475, 0], [0.004, HIGH, 0], 0.005, { color: hex("#1c1428"), id: mesh.freshId() }, 4);
  return mesh;
}
function fire(): PaintMesh {
  const mesh = new PaintMesh();
  // One id for all three, so that no outline parts them.
  const id = mesh.freshId();
  for (const { color, glow, rows } of FLAME) mesh.lathe(0, 0, 0, rows, { color: hex(color), glow, id }, 10);
  return mesh;
}

export interface Candles {
  clear(): void;
  /** One of them with its foot at (x, y, z). `seed` keeps two from flickering alike. */
  put(x: number, y: number, z: number, heading: number, clock: number, seed: number): void;
  show(): void;
}
export function createGiftCandles(kit: Pick<Kit, "thing">, most: number): Candles {
  const [sticks, flames] = [kit.thing(stick(), most), kit.thing(fire(), most)];
  const [place, spin, turn, size, pos] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    clear() {
      sticks.clear();
      flames.clear();
    },
    put(x, y, z, heading, clock, seed) {
      sticks.at(x, y, z, heading);
      const [a, b] = [Math.sin(clock * 7.3 + seed * 2.1), Math.sin(clock * 16.1 + seed * 5.7)];
      turn.set(0.1 * a + 0.05 * b, heading, 0.1 * Math.sin(clock * 5.9 + seed) + 0.04 * b);
      flames.put(place.compose(pos.set(x, y + HIGH - 0.02, z), spin.setFromEuler(turn), size.set(1 - 0.07 * b, 1 + 0.1 * a + 0.07 * b, 1 - 0.07 * b)));
    },
    show() {
      sticks.show();
      flames.show();
    },
  };
}
