import * as THREE from "three";
import { meeting } from "../../../src/levels/meets/rooftops";
import type { TownView } from "../../../src/ui/campaign/town/view";
import type { P3 } from "./camera";

/**
 * What the wet eye of the Cistern sees, and shows: him as he really stands there at that second, the roof and the lamps behind him.
 * It is drawn small and from the front, just before the eye itself is painted, and only while he is in the pupil.
 */

const { hero: HIM } = meeting;
/** From where, at what, and how wide: from a little under the eye itself, into which he looks up. He stands in the lower part of it, with the sky over him. */
const [FROM, AT, WIDE]: [P3, P3, number] = [[13.8, 6.9, 173.4], [HIM.x, HIM.y + 1.93, HIM.z], 46];
const [ACROSS, HIGH] = [768, 1152];

export interface Mirror {
  /** For the shader of whoever shows it. */
  uniforms: Record<string, THREE.IUniform>;
  /** Draws it now, in the middle of the picture that `renderer` is at. Whoever calls hides himself first. */
  draw(renderer: THREE.WebGLRenderer): void;
  /** Gets its place in the memory of the graphics card ready, so that no picture has to wait for it later. */
  ready(renderer: THREE.WebGLRenderer): void;
}
export function holdMirror(view: TownView): Mirror {
  // Nothing is blended in it: colour and depth of a dot belong together, or he would have a pale edge.
  const target = new THREE.WebGLRenderTarget(ACROSS, HIGH, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const info = target.textures[1]!;
  info.type = THREE.UnsignedByteType;
  target.depthTexture = new THREE.DepthTexture(ACROSS, HIGH, THREE.UnsignedIntType);
  const camera = new THREE.PerspectiveCamera(WIDE, ACROSS / HIGH, 0.12, 700);
  camera.position.set(...FROM);
  camera.lookAt(...AT);
  camera.updateMatrixWorld();
  const [right, up, back] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  camera.matrixWorld.extractBasis(right, up, back);
  const toScreen = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const half = Math.tan((WIDE * Math.PI) / 360);
  /** How the town is seen from there. For the time of this one small picture it takes the place of the player's own view. */
  const seen: Record<string, unknown> = {
    uVP: toScreen, uInvVP: toScreen.clone().invert(), uEye: camera.position, uRight: right, uUp: up,
    // As fine as its few dots can show it, and a painter's lamp on his face.
    uStroke: (2 * half) / 140, uTalk: new THREE.Vector4(HIM.x, HIM.y + 1.7, HIM.z, 0.7),
  };
  return {
    uniforms: {
      tSeen: { value: target.texture }, tDeep: { value: target.depthTexture }, tTurned: { value: info },
      uWay: { value: back.clone().negate() }, uAcross: { value: right.clone().multiplyScalar((half * ACROSS) / HIGH) }, uOver: { value: up.clone().multiplyScalar(half) },
    },
    ready: (renderer) => renderer.initRenderTarget(target),
    draw(renderer) {
      const { shared } = view;
      const was = Object.keys(seen).map((name) => [name, shared[name]!.value as unknown] as const);
      const drawing = renderer.getRenderTarget();
      for (const name in seen) shared[name]!.value = seen[name];
      renderer.setRenderTarget(target);
      renderer.clear(true, true, false);
      renderer.render(view.scene, camera);
      for (const [name, value] of was) shared[name]!.value = value;
      renderer.setRenderTarget(drawing);
    },
  };
}
