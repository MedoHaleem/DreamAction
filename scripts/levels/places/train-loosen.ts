import * as THREE from "three";
import { TANKS } from "../../../src/levels/places/train-line";
import { CARS } from "../../../src/levels/places/train-plan";
import type { Kit } from "../things";

/** Pieces of the still mesh that do not stay where they were: the tail of his own train, both halves of the dark one, and a carriage that burns out. */

/** What stands behind this place, the whole train up to the goods wagon, rolls away once the last coupling is gone. */
const TAIL = 150;
/** Everything further to the right than this is the dark train: its rear half before the first of these places along the train, its front half beyond it. */
const [SIDE, HALVES] = [-7, 150];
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
/** The pieces that vanish whole: the passenger carriage with its stairs once it has burnt, and the tanks with the crew car. From where to where along the train. */
const VANISH = { burnt: [CARS.passengers[0] - 0.12, CARS.stairsUp[1] - 0.05], aside: [TANKS.top[0] - 1.5, CARS.tender[0] - 0.12] } as const;
export const PIECE = { none: 0, burnt: 1, aside: 2 } as const;
/**
 * To which piece each corner belongs. A triangle goes or stays as a whole, by its middle: if each corner went by its own place, one that lies
 * across the end of a piece would be drawn out into a curtain, as the bellows before the burnt carriage once were, right across the way.
 */
export function piecesOf(position: ArrayLike<number>): Uint8Array<ArrayBuffer> {
  const pieces = new Uint8Array(position.length / 3);
  for (let v = 0; v < pieces.length; v += 3) {
    const middle = (k: number): number => (position[v * 3 + k]! + position[v * 3 + 3 + k]! + position[v * 3 + 6 + k]!) / 3;
    const [x, z] = [middle(0), middle(2)];
    if (Math.abs(x) >= 5.5) continue;
    const isIn = ([from, to]: readonly [number, number]): boolean => z > from && z < to;
    pieces.fill(isIn(VANISH.burnt) ? PIECE.burnt : isIn(VANISH.aside) ? PIECE.aside : PIECE.none, v, v + 3);
  }
  return pieces;
}
/** Which part of the train that moves as one a place in the still mesh belongs to. */
export const partOf = (x: number, z: number): "rear" | "front" | "tail" | "stays" => (x < SIDE ? (z < HALVES ? "rear" : "front") : z < TAIL ? "tail" : "stays");

/** Patches the still mesh; its paint and light stay as they were, only the haze takes it. The answer moves the pieces. */
export function loosen(view: Kit["view"]): (how: Loose) => void {
  const [uLoose, uGone] = [{ value: new THREE.Vector3() }, { value: new THREE.Vector3() }];
  const [z0, z1] = [(CARS.tender[0] - 0.1).toFixed(2), (CARS.tender[1] - 0.02).toFixed(2)];
  const slid = `uniform vec3 uLoose;float slid(vec3 p){return p.x<${SIDE.toFixed(1)}?(p.z<${HALVES.toFixed(1)}?uLoose.y:uLoose.z):(p.z<${TAIL.toFixed(1)}?uLoose.x:0.);}`;
  const folds = `${slid}uniform vec3 uGone;in float piece;
vec3 folded(vec3 p){float x=abs(position.x);
  if(uGone.x>.5&&position.z>${z0}&&position.z<${z1}&&position.y<1.6&&(x>5.2||(x>4.45&&position.y>.02)))p=vec3(sign(position.x)*4.5,-.34,position.z);
  int its=int(piece+.5);
  if((uGone.y>.5&&its==${PIECE.burnt})||(uGone.z>.5&&its==${PIECE.aside}))p=vec3(0.,-400.,40.);
  return p;}`;
  const seen = new Set<THREE.RawShaderMaterial>();
  // The blocks of the still mesh share their corners.
  const pieces = new Map<unknown, THREE.BufferAttribute>();
  const from = "gl_Position=uVP*vec4(vP+WIND*vBlown,1.);";
  view.scene.traverse((one) => {
    if (!(one instanceof THREE.Mesh) || Array.isArray(one.material)) return;
    const material = one.material as THREE.RawShaderMaterial;
    if (!seen.has(material) && !material.vertexShader?.includes(from)) return;
    // It is not where its bounds say.
    one.frustumCulled = false;
    const { position } = one.geometry.attributes;
    if (!position?.array.length) throw new Error("The still mesh has already gone to the graphics card: its pieces can no longer be told apart");
    if (!pieces.has(position)) pieces.set(position, new THREE.BufferAttribute(piecesOf(position.array), 1));
    one.geometry.setAttribute("piece", pieces.get(position)!);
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
