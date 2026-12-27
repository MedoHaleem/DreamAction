import "../../../src/levels/foes"; // first, because the kinds and what they share need one another
import * as THREE from "three";
import { FURNACE as T } from "../../../src/levels/meets/train";
import type { Creature, Moment, Rig } from "../../arena/creatures/rig";
import { BLADE } from "../creatures/stoker-body";
import { creature } from "../creatures/stoker";
import { between, type Keys, type Posture, posture, take, type Three } from "../creatures/stoker-rig";
import { held, mix, smooth, soft, track } from "./camera";

/** How the Stoker arrives: a body of its own for the scene, with his bones and his iron, in an act that the fight does not know. It is told in seconds of the scene. */

/** Where he is along the train. He faces its tail. */
const STOOD = 278.75;
const wayAt = (t: number): number => track(t, [T.comes, STOOD], [T.lands + 0.06, 277.7], [T.lands + 0.4, 277.35], [T.steps[0], 276], [T.steps[1] + 0.08, 274.5]);
/** Before the hole in the wall he is as tall as his fire makes him. Nobody sees him shrink: it happens between two shots. */
export const tallAt = (t: number): number => (t < T.comes ? 1.42 : 1);
/** Where he stands and what he does, for whoever draws him or something on him. */
export const placeAt = (t: number): THREE.Matrix4 => new THREE.Matrix4().makeRotationY(Math.PI).scale(new THREE.Vector3(1, 1, 1).multiplyScalar(tallAt(t))).setPosition(0, 0, wayAt(t));
export const momentAt = (t: number, clock: number): Moment => ({ act: "meet", t, time: clock, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
/** From when to when each foot is in the air, and where on the line it comes down. */
const STEPS = { R: [[T.comes - 0.02, T.lands, 277.45], [T.steps[0] - 0.3, T.steps[0], 275.35]], L: [[T.lands + 0.3, T.lands + 0.62, 276.95], [T.steps[0] + 0.1, T.steps[1], 274.38]] } as const;
function footAt(side: "L" | "R", t: number, z: number): Posture["footL"] {
  let [at, up, roll]: [number, number, number] = [STOOD + (side === "L" ? -0.12 : 0.1), 0, 0];
  for (const [leaves, lands, to] of STEPS[side]) {
    if (t < leaves) break;
    const k = held((t - leaves) / (lands - leaves));
    // Slowly off the ground, and down without a brake.
    up = 0.5 * Math.sin(Math.PI * k ** 0.75);
    roll = k < 1 ? 0.35 * Math.sin(Math.PI * k) : 0;
    at = mix(at, to, k * k * (3 - 2 * k));
    if (k >= 1) up = 0;
  }
  return [0.05, z - at, up, roll];
}

/** As he stands when the fight begins. */
const UP: Posture = {
  hips: [0, -0.1, 0], lean: [0.02, 0, 0], belly: [0, 0, 0], chest: [0.07, 0, 0], head: [0.02, 0, 0], footL: [0.04, 0.12, 0, 0], footR: [0.05, -0.1, 0, 0],
  grip: [-1.41, 1.6, 0.72], tip: [-1.5, 0.01, 0.8], pan: [0, 0, 1], hold: [BLADE], both: [0, 1.2], handL: [1.4, 0.88, 0.14], fistL: [0, 0, 0], elbowL: [2.2, 1.6, -1.6], elbowR: [-1.75, 1.25, -1.4], ground: [0, 1], box: [0, 0], neck: [0], swell: [1],
};
/** Black in the fire, his arms stand off from his body, and the shovel stands beside him like a staff. */
const LOOMS: Posture = posture(UP, { hips: [0, 0, 0], lean: [0, 0, 0], chest: [-0.04, 0, 0], head: [0.1, 0, 0], footL: [0.3, 0.12, 0, 0], footR: [0.3, -0.1, 0, 0], handL: [1.75, 0.95, 0.1], elbowL: [2.6, 1.8, -0.5], grip: [-1.95, 1.75, 0.15], tip: [-2.0, 0.01, 0.15], elbowR: [-2.5, 1.7, -0.6] });
const KEYS: Keys = [
  // He crouches with an upright back, his head drawn in between his shoulders. They rise first, wide as a gate, and his head comes up last.
  [T.looms, posture(LOOMS, { hips: [0, -0.62, -0.05], lean: [0.05, 0, 0], belly: [0.05, 0, 0], chest: [0.12, 0, 0], head: [0.6, 0, 0], handL: [1.5, 0.3, 0.35], neck: [0.34], box: [-0.1, 0] })],
  [T.looms + 0.16, posture(LOOMS, { hips: [0, -0.6, -0.05], lean: [0.06, 0, 0], belly: [0.05, 0, 0], chest: [0.14, 0, 0], head: [0.6, 0, 0], handL: [1.5, 0.34, 0.35], neck: [0.34], box: [-0.1, 0] })],
  [T.stood - 0.14, posture(LOOMS, { hips: [0, 0.02, 0.02], chest: [-0.02, 0, 0], head: [0.6, 0, 0], handL: [1.85, 1.1, 0.1], neck: [0.32], box: [-0.12, 0], swell: [1.05] })],
  [T.stood + 0.06, posture(LOOMS, { hips: [0, -0.03, 0], chest: [-0.05, 0, 0], head: [0.5, 0, 0], neck: [0.24], box: [0.04, 0], swell: [1.02] })],
  [T.opens, posture(LOOMS, { chest: [-0.08, 0, 0], head: [-0.04, 0, 0], neck: [-0.04], swell: [1.03] })],
  [T.opens + 0.45, LOOMS],
  // He breathes, and tips forward into his step.
  [T.comes - 0.35, posture(LOOMS, { hips: [0, 0.03, -0.03], chest: [-0.09, 0, 0], swell: [1.04] })],
  [T.comes, posture(LOOMS, { hips: [0, -0.04, 0.12], lean: [0.1, 0, 0], chest: [0.05, 0, 0] })],
  // The foot comes down, and all his weight after it; the box on his back last.
  [T.lands + 0.05, posture(UP, { hips: [0, -0.24, 0.06], lean: [0.14, 0, 0], belly: [0.06, 0, 0], chest: [0.3, 0.08, 0], head: [0.1, 0, 0], handL: [1.6, 0.8, 0.3], grip: [-1.6, 1.7, 0.6], tip: [-1.8, 0.35, 0.9], box: [-0.1, 0], neck: [0.08], swell: [1.03] })],
  [T.lands + 0.16, posture(UP, { hips: [0, -0.2, 0.05], lean: [0.13, 0, 0], belly: [0.05, 0, 0], chest: [0.34, 0.06, 0], head: [0.2, 0, 0], handL: [1.6, 0.75, 0.3], grip: [-1.6, 1.65, 0.6], tip: [-1.8, 0.3, 0.9], box: [0.4, 0.05], neck: [0.1] })],
  [T.lands + 0.6, posture(UP, { hips: [0, 0, -0.03], lean: [0, 0, 0], belly: [-0.06, 0, 0], chest: [-0.02, 0, 0], head: [0.3, 0, 0], handL: [1.55, 0.95, 0.1], grip: [-1.55, 1.75, 0.6], tip: [-1.75, 0.35, 0.8], box: [-0.12, 0], swell: [1.04] })],
  [T.steps[0], posture(UP, { hips: [-0.1, -0.3, 0.05], lean: [0.12, 0, 0.05], chest: [0.24, 0.1, 0.04], head: [0.05, 0, 0], grip: [-1.55, 1.75, 0.6], tip: [-1.75, 0.35, 0.9], box: [0.25, 0.08] })],
  [T.steps[0] + 0.16, posture(UP, { hips: [-0.04, -0.12, 0.05], lean: [0.08, 0, 0.03], chest: [0.06, 0, 0.02], head: [0.08, 0, 0], grip: [-1.55, 1.75, 0.6], tip: [-1.75, 0.35, 0.7], box: [-0.1, 0] })],
  [T.steps[1], posture(UP, { hips: [0.1, -0.28, 0.05], lean: [0.1, 0, -0.05], chest: [0.2, -0.1, -0.04], head: [0, 0, 0], box: [0.22, -0.06] })],
  [T.faces, posture(UP, { hips: [0, -0.12, 0], chest: [0.12, 0, 0], head: [0.12, 0, 0] })],
  // He draws breath: everything closes over the fire, and sinks.
  [T.roars - 0.08, posture(UP, { hips: [0, -0.34, -0.12], lean: [0.06, 0, 0], belly: [0.06, 0, 0], chest: [0.2, 0, 0], head: [0.42, 0, 0], footL: [0.12, 0.16, 0, 0], footR: [0.13, -0.12, 0, 0], handL: [1.25, 1.1, 0.75], elbowL: [2.4, 1.6, -0.4], grip: [-1.45, 1.75, 0.7], swell: [1.13], neck: [0.16], box: [-0.05, 0] })],
  // And lets it go: belly first, then the chest, the arms, the head.
  [T.roars + 0.1, posture(UP, { hips: [0, -0.16, 0.1], lean: [-0.12, 0, 0], belly: [-0.16, 0, 0], chest: [-0.14, 0, 0], head: [0.2, 0, 0], footL: [0.12, 0.16, 0, 0], footR: [0.13, -0.12, 0, 0], handL: [2.2, 1.6, 0.5], elbowL: [2.5, 1.6, -0.6], grip: [-1.75, 1.85, 0.5], tip: [-1.85, 0.01, 0.6], swell: [1.04], box: [-0.3, 0] })],
  [T.roars + 0.24, posture(UP, { hips: [0, -0.12, 0.06], lean: [-0.13, 0, 0], belly: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [0.14, 0, 0], footL: [0.12, 0.16, 0, 0], footR: [0.13, -0.12, 0, 0], handL: [2.4, 2.15, 0.35], elbowL: [2.5, 1.6, -0.8], grip: [-1.8, 1.85, 0.5], tip: [-1.9, 0.01, 0.55], box: [0.2, 0], neck: [-0.07] })],
  [T.roars + 0.75, posture(UP, { hips: [0, -0.14, 0.05], lean: [-0.1, 0, 0], belly: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [0.2, 0, 0], footL: [0.12, 0.16, 0, 0], footR: [0.13, -0.12, 0, 0], handL: [2.35, 2.0, 0.4], elbowL: [2.5, 1.6, -0.8], grip: [-1.78, 1.82, 0.5], tip: [-1.88, 0.01, 0.55], neck: [-0.05] })],
  // He looks down at him over it.
  [T.ends - 0.62, posture(UP, { hips: [0, -0.16, 0.02], chest: [0.16, 0, 0], head: [0.14, 0, 0], box: [0.08, 0] })],
  [T.ends - 0.44, UP],
];
/** How wide the door of his belly stands, in radians; ajar at the end, as in the fight. */
const doorOf = (t: number): number => track(t, [T.looms, 0.04], [T.lands, 0.04], [T.lands + 0.12, 0.3], [T.lands + 0.5, 0.3], [T.steps[1], 0.5], [T.roars - 0.15, 0.03]) + 2.25 * smooth(T.roars - 0.02, T.roars + 0.09, t) - 0.28 * smooth(T.roars + 0.09, T.roars + 0.24, t) - 1.55 * soft(T.roars + 0.8, T.ends - 0.46, t);

function pose(rig: Rig, _act: string, t: number, { time, seed }: Moment): void {
  const z = wayAt(t);
  let p = between(KEYS, t);
  if (t < T.steps[1]) p = posture(p, { footL: t < T.comes - 0.03 ? p.footL : footAt("L", t, z), footR: t < T.comes - 0.03 ? p.footR : footAt("R", t, z) });
  // His arm swings against his legs.
  const swing = Math.sin(((t - T.lands) / (T.steps[1] - T.lands)) * Math.PI * 2) * smooth(T.lands + 0.3, T.lands + 0.6, t) * (1 - smooth(T.steps[1] - 0.1, T.faces, t));
  const roars = smooth(T.roars, T.roars + 0.08, t) * (1 - smooth(T.roars + 0.7, T.roars + 1, t));
  const shakes = 0.02 * roars + 0.016 * smooth(T.roars - 0.3, T.roars, t) * (1 - roars) * (t < T.roars ? 1 : 0);
  const on = (at: Three, much: number): Three => [at[0] + much * Math.sin(time * 61), at[1], at[2] + much * Math.sin(time * 73)];
  p = posture(p, { handL: [p.handL[0], p.handL[1], p.handL[2] - 0.35 * swing], chest: on(p.chest, shakes), belly: on(p.belly, shakes * 0.7), head: on(p.head, shakes * 1.6) });
  take(rig, p, {
    twist: 0, door: doorOf(t), valve: 0.6 * (t > T.lands ? Math.exp(-(t - T.lands) * 5) : 0) + 0.9 * roars, time: time + seed,
    fire: track(t, [T.looms, 0.7], [T.lands, 0.8], [T.lands + 0.12, 1.4], [T.steps[1], 1], [T.roars - 0.1, 0.4], [T.roars + 0.06, 2.3], [T.roars + 0.75, 1.9], [T.ends - 0.45, 0.86]),
  });
}

/** He, as the scene draws him. */
export const arriving: Creature = {
  ...creature, acts: { meet: { seconds: T.ends, loops: false } }, pose,
  glow: (_act, t, { time }) => {
    const flickers = 0.1 * Math.sin(time * 13) + 0.06 * Math.sin(time * 29);
    const wakes = (at: number): number => smooth(at, at + 0.1, t) * (1 - 0.45 * smooth(at + 0.1, at + 0.25, t)) + 0.45 * smooth(at + 0.3, at + 0.5, t);
    // In the fire he is black, and all light but the fire's is turned down. First his eyes catch, then his belly.
    const weak = t < T.comes ? 16 * wakes(T.opens + 0.25) : track(t, [T.comes, 1.6], [T.lands, 1.5], [T.lands + 0.1, 2.1], [T.faces, 1.4], [T.roars - 0.1, 0.8], [T.roars + 0.06, 2.6], [T.roars + 0.8, 2], [T.ends - 0.45, 1.25]);
    const threat = t < T.comes ? 21 * wakes(T.opens) : track(t, [T.comes, 2.4], [T.faces, 1.7], [T.roars - 0.1, 2.4], [T.roars + 0.8, 2.2], [T.ends - 0.45, 0.85]);
    return { weak: weak + flickers * Math.min(1, weak), threat: threat + flickers * Math.min(1, threat), gone: 0 };
  },
};

/** How much of his iron is lost in the dark, and how much fire runs along its edges from behind him. */
const nightAt = (t: number): readonly [night: number, edge: number] =>
  t < T.comes ? [1, 1.6 * smooth(T.opens, T.opens + 0.5, t) + 0.3] : [track(t, [T.comes, 0.6], [T.lands + 0.3, 0.45], [T.over, 0.3], [T.faces, 0.5], [T.roars - 0.05, 0.62], [T.roars + 0.08, 0], [T.roars + 0.75, 0], [T.ends - 0.75, 0.55], [T.ends - 0.44, 0]), track(t, [T.comes, 1], [T.over, 0.8], [T.faces, 1], [T.roars, 1.1], [T.roars + 0.5, 0.6], [T.ends - 0.75, 2], [T.ends - 0.44, 0.1])];
/** Gives the two materials of his herd a light behind him, before they are compiled. */
export function lightsBehind(meshes: readonly THREE.Mesh[]): (t: number) => void {
  const [uNight, uEdge] = [{ value: 0 }, { value: 0 }];
  meshes.forEach((mesh, line) => {
    const material = mesh.material as THREE.RawShaderMaterial;
    const [from, to] = line
      ? ["o0=vec4(vec3(.010,.016,.052)*(.8+.9*n),1.);", "o0=vec4(vec3(.010,.016,.052)*(.8+.9*n)*(1.-.9*uNight),1.);"]
      : ["  // Near-black cloth", "  c*=1.-.93*uNight;c+=vec3(1.5,.46,.10)*uEdge*pow(1.-max(dot(N,V),0.),4.);\n  // Near-black cloth"];
    if (!material.fragmentShader.includes(from)) throw new Error("The Stoker's paint has changed: his light from behind finds no place in it");
    material.fragmentShader = material.fragmentShader.replace(from, to).replace("void main(){", "uniform float uNight,uEdge;\nvoid main(){");
    Object.assign(material.uniforms, { uNight, uEdge });
  });
  return (t) => void ([uNight.value, uEdge.value] = nightAt(t));
}
