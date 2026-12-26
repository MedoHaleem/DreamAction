import * as THREE from "three";
import { hex, type Rgb } from "../../src/ui/campaign/town/mesh";
import { ease, turnTo } from "../../src/ui/campaign/town/motion";
import { addPerson } from "../../src/ui/campaign/town/people-view";
import type { HandPlace } from "../../src/ui/campaign/town/pose";
import { BONES, type Bone } from "../../src/ui/campaign/town/skeleton";
import { strideLength } from "../../src/ui/campaign/town/steps";
import type { TownView } from "../../src/ui/campaign/town/view";
import type { Boxes } from "./boxes";
import type { Hero, V3 } from "../../src/arena/fight";

/** The banisher with a revolver: his legs go where he walks while the rest of him keeps to the aim. */

const UPPER: readonly Bone[] = ["chest", "head", "armL", "foreL", "handL", "heldL", "armR", "foreR", "handR", "heldR"];
/** How far his hips may turn away from the aim, in radians; beyond it he walks backwards. */
const TWIST = 1.05;

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const mixed = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const between = (a: HandPlace, b: HandPlace, k: number): HandPlace => ({ at: mixed(a.at, b.at, k), fingers: mixed(a.fingers, b.fingers, k), palm: mixed(a.palm, b.palm, k) });

/** Turns the upper half of a posed body about the line through his hips. */
export function twist(bones: Float32Array, x: number, z: number, turn: number): void {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (const bone of UPPER) {
    const from = BONES.indexOf(bone) * 16;
    for (let col = 0; col < 4; col++) {
      const i = from + col * 4;
      const [px, pz] = col === 3 ? [x, z] : [0, 0];
      const [dx, dz] = [bones[i]! - px, bones[i + 2]! - pz];
      bones[i] = px + dx * c + dz * s;
      bones[i + 2] = pz - dx * s + dz * c;
    }
  }
}

/** Which way his hips point for a way of walking, both relative to the aim, and whether his feet go backwards. */
export function hipsFor(way: number): { turn: number; back: boolean } {
  const back = Math.abs(way) > 1.9;
  const turn = back ? turnTo(0, way + Math.PI) : way;
  return { turn: Math.max(-TWIST, Math.min(TWIST, turn)), back };
}

const STEEL = hex("#31406f");
const BRASS = hex("#d9a441");
const WALNUT = hex("#6b4430");
const LIGHT: Rgb = hex("#ffd27a");
/** The revolver in its grip's own metres: up, along the barrel, to the left; then the sizes and the colour. */
const GUN: readonly (readonly [at: V3, size: V3, color: Rgb, glow?: number])[] = [
  [[-0.02, -0.052, -0.012], [0.12, 0.042, 0.032], WALNUT],
  [[0.055, -0.005, -0.012], [0.05, 0.13, 0.036], BRASS],
  [[0.056, 0.022, -0.012], [0.062, 0.07, 0.062], LIGHT, 1.7],
  [[0.056, -0.018, -0.012], [0.068, 0.012, 0.068], STEEL],
  [[0.056, 0.062, -0.012], [0.068, 0.012, 0.068], STEEL],
  [[0.066, 0.165, -0.012], [0.03, 0.2, 0.03], STEEL],
  [[0.04, 0.115, -0.012], [0.018, 0.1, 0.02], BRASS],
  [[0.088, 0.252, -0.012], [0.02, 0.014, 0.008], BRASS],
  [[0.088, -0.066, -0.012], [0.032, 0.018, 0.012], BRASS],
];

export interface Gunman {
  /** `at` is where he is drawn, `kick` how much of the last recoil is left, 0..1. Adds the revolver to the boxes. */
  show(hero: Hero, at: { x: number; z: number }, kick: number, time: number, dt: number, boxes: Boxes): void;
  setVisible(visible: boolean): void;
  /** Where the barrel ends, as last shown. */
  muzzle(): V3;
  dispose(): void;
}

export async function createGunman(view: TownView): Promise<Gunman> {
  const known = new Set(view.scene.children);
  const figure = await addPerson(view, "banisher", 0);
  const mesh = view.scene.children.find((thing): thing is THREE.Mesh => !known.has(thing) && thing instanceof THREE.Mesh)!;
  const { uniforms } = [mesh.material].flat()[0] as THREE.RawShaderMaterial;
  const bones = uniforms.uBones!.value as Float32Array;
  let hips = 0;
  let stride = 0;
  /** How far the gun is up at the eye, how far it is tipped for loading, and how far he ducks. */
  let [raised, loading, ducking] = [1, 0, 0];
  const [grip, part, all] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  const end = new THREE.Vector3();
  return {
    setVisible: (visible) => figure.setVisible(visible),
    muzzle: () => [end.x, end.y, end.z],
    dispose: () => figure.dispose(),
    show(hero, { x, z }, kick, time, dt, boxes) {
      const speed = Math.hypot(hero.vx, hero.vz);
      const way = speed > 0.3 ? turnTo(hero.yaw, Math.atan2(hero.vx, hero.vz)) : 0;
      const dodging = hero.dodging !== null;
      const { turn, back } = hipsFor(way);
      hips += (turn - hips) * (1 - Math.exp((-0.693147 * dt) / 0.06));
      stride = (((stride + ((back ? -1 : 1) * Math.min(speed, 7) * dt) / strideLength(Math.min(speed, 7))) % 1) + 1) % 1;
      raised = ease(raised, dodging ? 0 : 1, 0.05, dt);
      loading = ease(loading, hero.reloading > 0.12 ? 1 : 0, 0.07, dt);
      ducking = ease(ducking, dodging ? 1 : 0, 0.035, dt);

      const pitch = hero.pitch - kick * 0.22;
      const [up, on] = [-Math.sin(pitch), Math.cos(pitch)];
      const reach = (from: V3, far: number): V3 => [from[0], from[1] + up * far, from[2] + on * far];
      const near = 0.45 - kick * 0.05;
      const aim: Record<1 | -1, HandPlace> = {
        [-1]: { at: reach([-0.06, 1.42, 0.02], near), fingers: [0, up, on], palm: [1, 0, 0] },
        1: { at: reach([0.045, 1.375, 0.03], near - 0.01), fingers: [-0.45, up * 0.9, on * 0.9], palm: [-0.9, -0.1, -0.42] },
      };
      const load: Record<1 | -1, HandPlace> = {
        [-1]: { at: [-0.1, 1.2, 0.33], fingers: [0.25, 0.55, 0.8], palm: [0.95, 0, -0.3] },
        1: { at: [0.1, 1.21 + 0.03 * Math.sin(time * 16), 0.38], fingers: [-0.7, -0.1, 0.6], palm: [-0.5, -0.5, -0.6] },
      };
      const low: Record<1 | -1, HandPlace> = {
        [-1]: { at: [-0.3, 1.05, 0.22], fingers: [-0.1, -0.5, 0.85], palm: [1, 0, 0] },
        1: { at: [0.34, 1.1, 0.2], fingers: [0, -0.4, 0.9], palm: [-1, 0, 0] },
      };
      const placed = (side: 1 | -1): HandPlace => between(low[side], between(aim[side], load[side], loading), raised);

      const trail = Math.min(0.13, speed * 0.026) / (speed || 1);
      figure.show(
        { x, y: 0, z, heading: hero.yaw + hips, scale: 1 },
        {
          time, speed: Math.min(speed, 5.2), stride, surge: ducking, rest: "act", hands: { 1: placed(1), [-1]: placed(-1) },
          look: { yaw: 0, nod: hero.pitch * 0.55 + loading * 0.3 }, talking: 0, bow: ducking * 0.55 - kick * 0.04 - (back ? 0.12 : 0.04),
        },
        { blink: Math.sin(time * 1.7) > 0.997 ? 1 : 0, mouth: 0, browLift: -0.3, gaze: { x: 0, y: 0 }, ease: 0 },
        { x: -hero.vx * trail, z: -hero.vz * trail },
      );
      // The pose knows nothing of a waist that turns, nor of a hand that is closed while he stands.
      twist(bones, x, z, -hips);
      uniforms.uFist!.value = 1;

      grip.fromArray(bones, BONES.indexOf("heldR") * 16);
      for (const [at, size, color, glow] of GUN) boxes.add(all.multiplyMatrices(grip, part.makeScale(...size).setPosition(...at)), color, glow ?? 0);
      end.set(0.066, 0.275, -0.012).applyMatrix4(grip);
    },
  };
}
