import type * as THREE from "three";
import type { Pose } from "../../src/levels/world";

export type { Floor, Level, Wall } from "../../src/levels/world";
/** A mover's place as a matrix. */
export const outOfPose = ({ x, y, z, turn }: Pose, out: THREE.Matrix4): THREE.Matrix4 => out.makeRotationY(turn).setPosition(x, y, z);
