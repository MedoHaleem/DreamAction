import * as THREE from "three";
import { KEPT, SLEPT } from "../../../src/levels/meets/shuttered";
import { CISTERN, SHAFT, UNDER, Y } from "../../../src/levels/places/shuttered-plan";
import { hex, PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { creature } from "../creatures/shuttered-sleeper";
import type { Kit } from "../things";
import { smooth } from "./camera";

/** What only the scenes of the Kept Bed show: iron shutters, ash that falls, and a bed that something wears on its back. */

const [IRON, EDGE, ASH, DROP] = [hex("#2b2c36"), hex("#4b4652"), hex("#9aa0ab"), hex("#8fa3b8")];
const odd = (v: number): number => Math.abs(Math.sin(v * 127.1) * 43758.5) % 1;

/** One of them, 2.6 m wide, hanging down from its zero. */
const LEAF = { wide: 2.6, high: 4.3 } as const;
function leaf(): PaintMesh {
  const mesh = new PaintMesh();
  const [plate, rib] = [{ color: IRON, id: mesh.freshId() }, { color: EDGE, id: mesh.freshId() }];
  mesh.box(0, -LEAF.high, 0, LEAF.wide - 0.06, LEAF.high, 0.05, plate, "");
  for (let i = 0; i < 13; i++) mesh.box(0, -LEAF.high + 0.12 + i * 0.32, 0, LEAF.wide - 0.2, 0.07, 0.12, rib, "");
  for (const s of [-1, 1]) mesh.box(s * (LEAF.wide / 2 - 0.08), -LEAF.high, 0, 0.1, LEAF.high, 0.14, rib, "");
  return mesh;
}
/** The five floors, from the roof down, in the order of `KEPT.slams`: how high their shutters hang. */
const FLOORS = [Y.top, Y.paper, Y.ward, Y.flue, Y.court].map((y) => y + LEAF.high + 0.1);
const SPOTS = [0, 1, 2, 3].flatMap((side) => Array.from({ length: 10 }, (_, i) => {
  const [turn, along] = [(side * Math.PI) / 2, (i - 4.5) * LEAF.wide];
  const out = SHAFT.half - 0.12;
  return { x: SHAFT.x + Math.sin(turn) * out + Math.cos(turn) * along, z: SHAFT.z + Math.cos(turn) * out - Math.sin(turn) * along, turn, own: odd(side * 10 + i) };
}));

export function createShutters(kit: Kit): { show(t: number): void; hide(): void } {
  const leaves = kit.thing(leaf(), FLOORS.length * SPOTS.length);
  const [m, size] = [new THREE.Matrix4(), new THREE.Vector3()];
  return {
    show(t) {
      leaves.clear();
      FLOORS.forEach((y, f) => {
        const at = KEPT.slams[f]!;
        for (const { x, z, turn, own } of SPOTS) {
          // They let go one after the other, and all land in the same moment.
          const fall = smooth(0, 1, (t - at + 0.3 - own * 0.1) / (0.3 - own * 0.1)) ** 2;
          if (fall <= 0) continue;
          const jumps = t > at ? 0.05 * Math.exp(-(t - at) * 14) * Math.abs(Math.sin((t - at) * 40 + own * 6)) : 0;
          leaves.put(m.makeRotationY(turn).scale(size.set(1, Math.max(0.02, fall - jumps), 1)).setPosition(x, y, z));
        }
      });
      leaves.show();
    },
    hide() {
      leaves.clear();
      leaves.show();
    },
  };
}

/** Ash comes down the shaft in flakes, and never lands anywhere; below, water drips from the vault. */
export function ash({ quick }: Kit, t: number, [x, y, z]: readonly number[], much: number): void {
  for (let i = 0; i < 90 * much; i++) {
    const [a, r] = [odd(i) * Math.PI * 2, 1.2 + 9 * odd(i + 0.31) ** 0.7];
    const falls = ((odd(i + 0.7) * 7 - t * (0.32 + 0.3 * odd(i + 0.9))) % 7 + 7) % 7;
    const size = 0.012 + 0.022 * odd(i + 0.17);
    quick.box([x! + Math.sin(a) * r + 0.25 * Math.sin(t * 0.9 + i), y! - 2.4 + falls, z! + Math.cos(a) * r + 0.25 * Math.cos(t * 0.7 + i * 1.7)], [size, size * 0.25, size * 0.8], ASH, 0.16, [t * 0.8 + i, i, t * 0.6 + i * 2]);
  }
}
export function drips({ quick }: Kit, t: number): void {
  const hit = Math.sqrt((CISTERN.high - 0.1) / 4.9);
  for (let i = 0; i < 9; i++) {
    const [every, own] = [1.3 + 1.5 * odd(i + 0.4), odd(i + 0.2)];
    const k = ((t / every + own) % 1) * every;
    const [x, z] = [(odd(i + 0.6) - 0.5) * 11, CISTERN.z0 + 5 + odd(i + 0.8) * 16];
    const fall = 4.9 * k * k;
    if (fall < CISTERN.high - 0.1) quick.box([x, Y.cistern + CISTERN.high - fall, z], [0.014, 0.1 + fall * 0.05, 0.014], DROP, 0.5);
    else if (k < hit + 0.76) quick.hoop([x, Y.cistern + 0.03, z], (k - hit) * 0.8, 0.02, DROP, 0.5 * (1 - (k - hit) / 0.76), 16);
  }
}

/** What is left of the bed. It rests upon the back of what lay under it, like a shell; later it lies where that has thrown it. */
export function createWreck(kit: Kit): { show(t: number): void; hide(): void } {
  const herd = createHerd(kit.view, creature, 1);
  const [m, turn, place, spot, one] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  return {
    show(t) {
      herd.clear();
      if (t < SLEPT.shrieks) {
        const pulled = smooth(SLEPT.pulls, SLEPT.him, t);
        const stirs = 0.02 * Math.sin(t * 1.9) + 0.09 * SLEPT.lays.reduce((sum, at) => sum + (t > at ? Math.exp(-(t - at) * 5) : 0), 0);
        const thrown = t >= SLEPT.rears;
        place.set(thrown ? 0.5 : -0.1 + 0.08 * pulled, Math.PI + 0.12, thrown ? 0.7 : 0.1 + stirs, "YXZ");
        spot.set(UNDER.x + (thrown ? 1.6 : 0), UNDER.y + (thrown ? 1.1 : 0.42 - 0.1 * pulled + stirs), UNDER.z + (thrown ? 5.2 : 0.35 + 0.3 * pulled));
        herd.put(m.compose(spot, turn.setFromEuler(place), one), { act: "kept-wakes", t: 0.1, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 }, broken: ["latchL", "latchR", "latchF"] });
      }
      herd.show();
    },
    hide() {
      herd.clear();
      herd.show();
    },
  };
}
