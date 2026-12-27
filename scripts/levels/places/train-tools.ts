import * as THREE from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene, Thing } from "../things";
import type { Brush } from "./train-brush";
import type { World } from "../../../src/levels/world";
import type { TrainOwn } from "../../../src/levels/places/train";

/** What the moving pictures of the night train share. */
export interface Tools {
  kit: Kit;
  /** A model with a dark line around it, and one without, for what is large or what the camera may stand in. Both are cleared and shown by whoever owns the tools. */
  thing(build: (b: Brush) => void, most?: number): Thing;
  far(build: (b: Brush) => void, most?: number): Thing;
}
/** What is known in one picture. */
export interface Now {
  w: World<TrainOwn>;
  hero: Scene["hero"];
  eye: Vec3;
  clock: number;
  dream: number;
  dt: number;
  mover: Scene["mover"];
  /** How far the halves of the dark train have fallen behind. */
  rear: number;
  front: number;
}
const [quaternion, spin, at, size] = [new THREE.Quaternion(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Vector3(), new THREE.Vector3()];
/** A place for `Thing.put`, good until the next call. */
const held = new THREE.Matrix4();
export const set = (x: number, y: number, z: number, turn = 0, nod = 0, roll = 0, scale: number | readonly [number, number, number] = 1): THREE.Matrix4 =>
  held.compose(at.set(x, y, z), quaternion.setFromEuler(spin.set(nod, turn, roll)), typeof scale === "number" ? size.set(scale, scale, scale) : size.set(...scale));
export const fract = (v: number): number => v - Math.floor(v);
export const hash = (i: number): number => fract(Math.sin(i * 91.7 + 3.1) * 43758.5453);
/** The first place of something that comes every `each` metres, at or after `from`. */
export const firstAfter = (from: number, each: number, phase: number): number => from + ((((phase - from) % each) + each) % each);
