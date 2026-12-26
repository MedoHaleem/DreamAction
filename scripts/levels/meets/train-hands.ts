import * as THREE from "three";
import { FURNACE as T } from "../../../src/levels/meets/train";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { block, type Coat, hull, iron, rod, tube } from "../creatures/stoker-forge";
import { shine } from "../places/train-brush";
import { backdrop } from "../places/train-outside";
import type { Kit, Thing } from "../things";
import { held, mix, smooth } from "./camera";
import { asideAt } from "./train-cameras";
import { FRONT, gripAt } from "./train-door";

/** The hands in the crack of the furnace door: black fingers of iron that creep round its edge, a thumb, and the metal that goes soft under their claws. */

/** The heat in a claw: black iron, red, orange, and white at the very end. */
const heated = (cold: Coat): Coat => (at, facing) => {
  const k = held((at[1] - 0.24) / 0.68);
  const base = cold(at, facing);
  return k <= 0 ? base : { color: [mix(base.color[0], 1, held(k * 2.2)), mix(base.color[1], 0.1 + 0.8 * k * k, held(k * 2.2)), mix(base.color[2], 0.02 + 0.62 * k ** 4, held(k * 2.2))], glow: 0.5 + 2.4 * k };
};
const [CORE, PLATE, BAND, PIN, HEAD] = [[-0.36, 2], [-0.16, 4], [-0.24, 7], [-0.3, 3], [0.28, 5]].map(([light, seed]) => iron({ light: light!, rust: 0, worn: 1, seed: seed! })) as [Coat, Coat, Coat, Coat, Coat];
/** An edge that the fire catches. */
const EDGE: Coat = () => ({ color: hex("#e87a30"), glow: 0.95 });
/** The section of a plate: a ridge on the back of the finger, sharp shoulders, a flat belly. */
const RIDGE = [[0, 1.16], [0.96, 0.42], [0.74, -0.55], [0, -0.8], [-0.74, -0.55], [-0.96, 0.42]] as const;
const section = (k: number, r: number, aside = 0, back = 0): Vec3[] => RIDGE.map(([x, z]) => [x * r + aside, k, z * r + back]);

/** One bone along +y, 1 m long and 1 thick at its root: a dark core under a plate that ends in a lip, and a riveted band. */
function bone(): PaintMesh {
  const mesh = new PaintMesh();
  tube(mesh, [0, 0, 0], [0, 1, 0], [{ k: 0, w: 0.5 }, { k: 1, w: 0.42 }], CORE, { sides: 6 });
  hull(mesh, ([[0.13, 0.86], [0.2, 1], [0.6, 0.86], [0.8, 0.84], [0.9, 0.93]] as const).map(([k, r]) => section(k, r)), PLATE);
  hull(mesh, ([[0.2, 1.04], [0.22, 1.13], [0.32, 1.1], [0.34, 1]] as const).map(([k, r]) => section(k, r)), BAND);
  // The firelight runs along the shoulders of the plate, and along its lip.
  for (const s of [1, -1]) {
    rod(mesh, [s * 0.92, 0.36, 0.42], [s * 0.83, 0.78, 0.37], 0.05, EDGE, 4);
    // Its length is stretched later, about five times: what is thin or round then is flat now.
    const lip = (k: number, more: number): [Vec3, Vec3] => [[s * (0.9 + more), k, 0.4], [0, k, 1.09 + more]];
    block(mesh, [...lip(0.9, 0), ...lip(0.9, 0.07).reverse()], [...lip(0.915, 0), ...lip(0.915, 0.07).reverse()], EDGE);
    for (const across of [0.25, 0.72]) {
      const at: Vec3 = [s * 1.05 * across, 0.27, 1.28 - 0.8 * across];
      const turns = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2);
      hull(mesh, [[0.1, -0.04], [0.09, 0.05], [0.04, 0.08]].map(([r, high]) => turns.map((turn): Vec3 => [at[0] + Math.cos(turn) * r!, at[1] - Math.sin(turn) * r! * 0.22, at[2] + high!])), HEAD, "last");
    }
  }
  return mesh;
}
/** The last bone runs out into a claw. It is hooked towards the door, and `side` ways, so that one sees the hook from the front as well. */
function claw(side: 1 | -1): PaintMesh {
  const mesh = new PaintMesh();
  const rings = Array.from({ length: 13 }, (_, i) => i / 12).map((k) => section(0.08 + 0.92 * k, k < 0.12 ? 0.8 + 1.6 * k : 0.99 * (1 - (k - 0.12) / 0.9) ** 0.85, side * (0.5 * Math.sin(k * 2.2) - 1.1 * k ** 2.6), 0.6 * Math.sin(k * Math.PI) - 1.1 * k ** 3));
  hull(mesh, rings, heated(PLATE));
  return mesh;
}
/** The hinge between two bones: a barrel across the finger, with a pin that stands out on both sides. */
function hinge(): PaintMesh {
  const mesh = new PaintMesh();
  tube(mesh, [-0.98, 0, 0], [0.98, 0, 0], [{ k: 0, w: 0.62 }, { k: 0.08, w: 0.74 }, { k: 0.92, w: 0.74 }, { k: 1, w: 0.62 }], PIN, { sides: 10, hint: [0, 0, 1] });
  tube(mesh, [-1.18, 0, 0], [1.18, 0, 0], [{ k: 0, w: 0.26 }, { k: 0.06, w: 0.36 }, { k: 0.94, w: 0.36 }, { k: 1, w: 0.26 }], HEAD, { sides: 8, hint: [0, 0, 1] });
  return mesh;
}

/** A place on a finger that holds: how far along the door from its edge, and how far before it. */
type Spot = readonly [along: number, out: number];
/** From behind its own leaf, close round the edge, over the knuckles, down to the claw. None reaches across the crack. */
const HOLDS: readonly Spot[] = [[0.05, -0.36], [-0.1, -0.12], [-0.05, 0.21], [0.33, 0.35], [0.58, 0.25], [0.88, 0.16]];
/** How far its knuckles stand up over the line from the edge to the claw. */
const ARCH = [0, 0, 0, 0.1, 0.09, 0.01] as const;
/** How thick it is at each of these. */
const THICK = [0.07, 0.078, 0.08, 0.064, 0.058, 0.05] as const;
interface Finger {
  hand: 1 | -1;
  /** When its claw comes down. */
  at: number;
  /** How high it crosses the edge, how long and thick it is, and how it is spread. */
  y: number;
  size: number;
  slant: number;
}
/** From the forefinger down: the middle one is the longest, and the last is small. */
const SHAPES = [[1.66, 0.96, 0.12], [1.42, 1.08, 0.02], [1.18, 1, -0.08], [0.96, 0.8, -0.2]] as const;
const FINGERS: readonly Finger[] = ([1, -1] as const).flatMap((hand) => SHAPES.map(([y, size, slant], i): Finger => ({ hand, at: hand > 0 ? T.fingers[i]! : T.other + 0.014 * i, y: y + (hand < 0 ? 0.1 : 0), size, slant })));

/** The first finger lifts, and comes down on the iron, twice. */
const tapsAt = (t: number): number => Math.max(...T.taps.map((at) => (t < at ? smooth(at - 0.1, at - 0.035, t) * (1 - held((t - at + 0.035) / 0.035) ** 2) : 0)));

/** The way that a finger takes round the edge: from deep inside to where it holds. */
const FROM: Spot = [0.04, -1.4];
const WAY = [FROM, ...HOLDS];
const FAR = WAY.map((_, i) => WAY.slice(1, i + 1).reduce((sum, [u, w], n) => sum + Math.hypot(u - WAY[n]![0], w - WAY[n]![1]), 0));
function onWay(far: number): Spot {
  const i = Math.max(1, FAR.findIndex((v) => v >= far));
  const k = held((far - FAR[i - 1]!) / (FAR[i]! - FAR[i - 1]!));
  return [mix(WAY[i - 1]![0], WAY[i]![0], k), mix(WAY[i - 1]![1], WAY[i]![1], k)];
}
/** The joints of a finger, from within the door to its claw. Null before it comes. */
function jointsAt({ hand, y, at, size, slant }: Finger, t: number): Vec3[] | null {
  const comes = held((t - at + 0.19) / 0.19);
  if (comes <= 0) return null;
  // It slides round the edge like a snake, claw first, and one always sees it from the side.
  const back = 0.98 * (1 - comes * (1.6 - 0.6 * comes));
  const lifts = y === FINGERS[0]!.y && hand > 0 ? tapsAt(t) : 0;
  const digs = smooth(at, at + 0.1, t) * 0.03 + 0.07 * smooth(T.draws - 0.1, T.bursts, t);
  const [x, out] = gripAt(hand, y, t);
  return HOLDS.map((_, n) => {
    const [u, w] = onWay(FAR[n + 1]! - back);
    // The claw bites, and the knuckles over it rise.
    const high = w + (n === 3 || n === 4 ? digs : 0) + lifts * [0, 0, 0, 0.05, 0.17, 0.26][n]! + (n === 3 ? 0.008 * Math.sin(t * 7 + y * 9) : 0);
    return [x + hand * (u - (n > 3 ? 0.4 * digs : 0)) * size, y + (slant * Math.max(0, u) + ARCH[n]! * comes) * size, FRONT - out - high];
  });
}
/** The thumb stands apart from them: it comes up out of the crack, and presses. */
function thumbAt(hand: 1 | -1, t: number): Vec3[] | null {
  const at = hand > 0 ? T.thumb : T.other + 0.07;
  const comes = smooth(at - 0.17, at, t);
  if (comes <= 0) return null;
  const y = 1.84 + (hand < 0 ? 0.1 : 0);
  const [x, out] = gripAt(hand, y, t);
  const spot = (u: number, up: number, w: number): Vec3 => [x + hand * (u - 0.1 * (1 - comes)), y + up - 0.3 * (1 - comes), FRONT - out - w + 0.55 * (1 - comes)];
  return [spot(0.14, -0.2, -0.34), spot(-0.1, -0.08, -0.12), spot(-0.06, 0.02, 0.2), spot(0.15, 0.17, 0.3), spot(0.44, 0.27, 0.15)];
}

export function createHands(kit: Kit): { show(t: number): void; clear(): void; all: readonly Thing[] } {
  const [bones, hinges, right, left] = [kit.thing(bone(), 40), kit.thing(hinge(), 40), kit.thing(claw(1), 5), kit.thing(claw(-1), 5)];
  // Where they press, the door smoulders: darker than the claw, so that its white end is seen.
  const marks = backdrop(kit, (b) => {
    const at = (r: number, i: number): Vec3 => [Math.sin((i / 9) * Math.PI * 2) * r * (0.8 + 0.3 * ((i * 5) % 3)), Math.cos((i / 9) * Math.PI * 2) * r * (0.75 + 0.2 * ((i * 7) % 4)), 0];
    for (const [r, z, one] of [[0.085, 0, shine("#7a1c12", 0.9)], [0.05, 0.01, shine("#e0501c", 1.2)]] as const) for (let i = 0; i < 9; i++) b.tri([0, 0, -z], [at(r, i)[0], at(r, i)[1], -z], [at(r, i + 1)[0], at(r, i + 1)[1], -z], one);
  }, 10);
  // And behind them the fire fills the crack from top to bottom: before it their iron is black.
  const blade = backdrop(kit, (b) => {
    for (const [wide, z, one] of [[1, 0, shine("#ffb04a", 2)], [0.8, -0.03, shine("#ffe2a0", 2.3)]] as const) b.quad([wide, 0.25, z], [-wide, 0.25, z], [-wide, 2.9, z], [wide, 2.9, z], one);
  });
  const all = [bones, hinges, right, left, marks, blade];
  const [m, turn, up, way, side, basis] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
  const lay = (joints: readonly Vec3[], size: number, hand: 1 | -1): void => {
    const first = THICK.length - joints.length;
    for (let n = 0; n < joints.length - 1; n++) {
      const [a, b] = [joints[n]!, joints[n + 1]!];
      const thick = THICK[first + n]! * size;
      way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const long = way.length();
      way.divideScalar(long);
      // The back of a finger looks away from the door.
      up.set(0, 0, -1).addScaledVector(way, way.z).normalize();
      side.crossVectors(way, up);
      turn.setFromRotationMatrix(basis.makeBasis(side, way, up));
      const at = new THREE.Vector3(...a);
      (n < joints.length - 2 ? bones : hand > 0 ? right : left).put(m.compose(at, turn, new THREE.Vector3(thick, long, thick)));
      if (n > 0) hinges.put(m.compose(at, turn, new THREE.Vector3(thick, thick, thick)));
    }
  };
  return {
    all,
    show(t) {
      if (t < T.grips || t >= T.bursts) return;
      // As wide as the crack, and where the camera looks through it.
      blade.put(m.makeScale(gripAt(1, 1.4, t)[0] * 1.18 + 0.05, 1, 1).setPosition(-0.2 * asideAt(t), 0, FRONT + 0.4));
      for (const finger of FINGERS) {
        const joints = jointsAt(finger, t);
        if (!joints) continue;
        lay(joints, finger.size, finger.hand);
        const heat = smooth(finger.at, finger.at + 0.45, t);
        const tip = joints.at(-1)!;
        if (heat > 0) marks.put(m.makeRotationZ(finger.y * 9 + finger.hand).scale(new THREE.Vector3(heat, heat, 1)).setPosition(tip[0], tip[1] - 0.04, FRONT - 0.11));
      }
      for (const hand of [1, -1] as const) {
        const thumb = thumbAt(hand, t);
        if (thumb) lay(thumb, 1.3, hand);
      }
    },
    clear() {
      for (const one of all) one.clear();
    },
  };
}
