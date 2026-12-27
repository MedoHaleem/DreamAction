import * as THREE from "three";
import { TANKS } from "../../../src/levels/places/train-line";
import { CARS } from "../../../src/levels/places/train-plan";
import type { Kit } from "../things";

/** Pieces of the still mesh that do not stay where they were: the tail of his own train, both halves of the dark one, and a carriage that burns out. */

/** What stands behind this place, the whole train up to the goods wagon, rolls away once the last coupling is gone. */
const TAIL = 150;
/** Everything further to the right than this is the dark train: its rear half before the first of these places along the train, its front half beyond it. */
const [SIDE, HALVES] = [-7.3, 150];
/** Far out of sight. */
export const GONE = 1e5;

export interface Loose {
  /** Metres by which the tail and the halves of the dark train have fallen behind. */
  tail: number;
  rear: number;
  front: number;
  /** Whether the bunkers of the tender have folded away under its floor, and whether the passenger carriage and its stairs are gone. */
  folded: boolean;
  burnt: boolean;
  /** Whether the tanks and the crew car are out of the way: the scene with the Stoker looks at him from where they stand. */
  aside: boolean;
}
/** Patches the still mesh; its paint and light stay as they were, only the haze takes it. The answer moves the pieces. */
export function loosen(view: Kit["view"]): (how: Loose) => void {
  const [uLoose, uGone] = [{ value: new THREE.Vector3() }, { value: new THREE.Vector3() }];
  const [z0, z1] = [(CARS.tender[0] - 0.1).toFixed(2), (CARS.tender[1] - 0.02).toFixed(2)];
  const [c0, c1] = [(CARS.passengers[0] - 0.12).toFixed(2), (CARS.stairsUp[1] - 0.05).toFixed(2)];
  const [a0, a1] = [(TANKS.top[0] - 1.5).toFixed(2), (CARS.tender[0] - 0.12).toFixed(2)];
  const slid = `uniform vec3 uLoose;float slid(vec3 p){return p.x<${SIDE.toFixed(1)}?(p.z<${HALVES.toFixed(1)}?uLoose.y:uLoose.z):(p.z<${TAIL.toFixed(1)}?uLoose.x:0.);}`;
  const folds = `${slid}uniform vec3 uGone;
vec3 folded(vec3 p){float x=abs(position.x);
  if(uGone.x>.5&&position.z>${z0}&&position.z<${z1}&&position.y<1.6&&(x>5.2||(x>4.45&&position.y>.02)))p=vec3(sign(position.x)*4.5,-.34,position.z);
  if(uGone.y>.5&&x<5.5&&position.z>${c0}&&position.z<${c1})p=vec3(0.,-400.,40.);
  if(uGone.z>.5&&x<5.5&&position.z>${a0}&&position.z<${a1})p=vec3(0.,-400.,40.);
  return p;}`;
  const seen = new Set<THREE.RawShaderMaterial>();
  const from = "gl_Position=uVP*vec4(vP+WIND*vBlown,1.);";
  view.scene.traverse((one) => {
    if (!(one instanceof THREE.Mesh) || Array.isArray(one.material)) return;
    const material = one.material as THREE.RawShaderMaterial;
    if (!seen.has(material) && !material.vertexShader?.includes(from)) return;
    // It is not where its bounds say.
    one.frustumCulled = false;
    if (seen.has(material)) return;
    seen.add(material);
    material.uniforms = { ...material.uniforms, uLoose, uGone };
    material.vertexShader = material.vertexShader.replace("void main(){", `${folds}\nvoid main(){`).replace(from, "gl_Position=uVP*vec4(folded(vP)+WIND*vBlown-vec3(0.,0.,slid(position)),1.);");
    material.fragmentShader = material.fragmentShader.replace("void main(){", `${slid}\nvoid main(){`).replace("c=distant(c,vP);", "c=distant(c,vP-vec3(0.,0.,slid(vP)));");
  });
  return ({ tail, rear, front, folded, burnt, aside }) => {
    uLoose.value.set(tail, rear, front);
    uGone.value.set(folded ? 1 : 0, burnt ? 1 : 0, aside ? 1 : 0);
  };
}
