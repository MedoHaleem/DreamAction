import * as THREE from "three";
import { CALL } from "../../../src/levels/meets/pharmacy";
import type { Foe } from "../../../src/levels/world";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { createHerd } from "../../arena/creatures/herd";
import type { Creature, Moment, Rig } from "../../arena/creatures/rig";
import { creature, veil } from "../creatures/wrongname";
import { pose } from "../creatures/wrongname-acts";
import { misread, wrongnameParts } from "../creatures/wrongname-shape";
import { mix, smooth } from "./camera";
import { JAW, jawParts } from "./pharmacy-jaw";

/**
 * He as the scene shows him: the same body in the same act, but a dark mass, lit by the red dome behind him and by the
 * bottle in his chest. Only the paper on his face is bright. The level's own is not drawn meanwhile; as the light comes
 * back this one becomes like it, to the last stroke.
 */

/** Where he is lit from: his back and top by the dome, what is near the bottle by that, his underside by the embers in the counter. */
const LIGHTS = /* glsl */ `
  if(vLit.y<.5){vec3 F=uFire.xyz-vP;float far=dot(F,F),side=1.-max(dot(N,V),0.);
    float red=smoothstep(.5,.95,dot(N,normalize(vec3(0.,1.05,0.)-V*.7))),warm=max(dot(N,normalize(F)),0.)/(1.+2.*far+.9*far*far),low=smoothstep(.45,1.,-N.y)*exp(-max(vP.y-1.3,0.)*.9);
    // The card is painted pink where embers shine on it; in the dark it is only pale.
    vec3 d=mix(alb,vec3(lum(alb)),.85)*(vec3(.006,.036,.050)+vec3(1.3,.10,.04)*red+vec3(.8,.06,.04)*side*side*side*side+vec3(5.2,2.1,.36)*warm*uFire.w+vec3(.5,.05,.012)*low);
    c=mix(c,d*(.72+.56*r),uDark*(1.-smoothstep(.94,1.,vLit.x)));if(vLit.x>1.3)c*=mix(.75,1.,uDark);}
`;
const BEFORE = "  c=mix(c,vec3(1.5,1.35,1.0),vState.z);";

/** How dark he is: until the lamps over him are back. */
const darkAt = (t: number): number => 1 - smooth(CALL.back + 0.3, CALL.ends - 0.06, t);

export interface Dark {
  show(t: number, boss: Foe | null, k: number, dream: number): void;
  hide(): void;
}
export function createDark(view: TownView): Dark {
  /** Where the bottle is, in his own metres. */
  const seat = new THREE.Matrix4();
  const labelBone = creature.bones.find(({ name }) => name === "label")!;
  const own: Creature = {
    ...creature,
    // What scratches the name out lies on whichever paper is there.
    bones: [...creature.bones.map((bone) => (bone.parent === "label" ? { ...bone, parent: labelBone.parent! } : bone)), { ...labelBone, name: "misread" }, ...JAW],
    parts: () => [...wrongnameParts(), { bone: "misread", mesh: misread() }, ...jawParts()],
    pose(rig: Rig, act: string, t: number, moment: Moment) {
      pose(rig, act, t, moment);
      const before = t < CALL.back - CALL.bursts - 1e-4;
      rig.size("label", 0.001);
      // It opens once he hangs over the man, a little too far, and trembles.
      const second = t + CALL.bursts;
      const opens = before ? smooth(CALL.over - 0.1, CALL.over + 0.16, second) : 0;
      rig.size("jaw", before && second >= CALL.leans ? 1 : 0.001);
      rig.size("maw", opens > 0 ? 1 : 0.001);
      rig.turn("jaw", opens * (0.8 + 0.2 * Math.exp(-Math.max(0, second - CALL.over - 0.16) * 6) + 0.012 * Math.sin(second * 31)));
      rig.world("bottle", seat);
    },
  };
  const { glow } = creature;
  own.glow = (act, t, moment) => {
    const now = glow(act, t, moment);
    return { ...now, weak: now.weak * pulseAt(t + CALL.bursts) };
  };
  const herd = createHerd(view, own, 1);
  const [uDark, uFire] = [{ value: 0 }, { value: new THREE.Vector4() }];
  const paint = herd.meshes[0]!.material as THREE.RawShaderMaterial;
  if (!paint.fragmentShader.includes(BEFORE)) throw new Error("The paint of the creatures has changed: the Wrong Name cannot be darkened");
  paint.fragmentShader = paint.fragmentShader.replace("uniform float uStroke;", "uniform float uStroke,uDark;uniform vec4 uFire;").replace(BEFORE, LIGHTS + BEFORE).replace("air(vP)*.6)*dim(vP)", "air(vP)*.6)");
  Object.assign(paint.uniforms, { uDark, uFire });
  const [place, fire] = [new THREE.Matrix4(), new THREE.Vector3()];
  return {
    show(t, boss, k, dream) {
      veil.on = true;
      herd.clear();
      if (boss && t >= CALL.bursts) {
        place.makeRotationY(boss.heading).setPosition(mix(boss.was.x, boss.x, k), mix(boss.was.y, boss.y, k), mix(boss.was.z, boss.z, k));
        herd.put(place, { act: "meet", t: t - CALL.bursts, time: dream, seed: boss.id, way: boss.way, speed: boss.pace, phase: 0 });
        fire.setFromMatrixPosition(seat.premultiply(place));
        uDark.value = darkAt(t);
        uFire.value.set(fire.x, fire.y, fire.z, bottleAt(t));
      }
      herd.show();
    },
    hide() {
      veil.on = false;
      herd.clear();
      herd.show();
    },
  };
}
/** Two beats of a heart, and a rest. */
const pulseAt = (t: number): number => {
  const k = (t - CALL.over) / 0.62;
  return k < 0 || t >= CALL.back ? 1 : 0.8 + 0.75 * (Math.exp(-(k - Math.floor(k)) * 6) + 0.6 * Math.exp(-((k + 0.7) - Math.floor(k + 0.7)) * 7));
};
/** How much of him the bottle lights: as soon as it is in his chest, and in the pulse of a heart when he stands over the man. */
const bottleAt = (t: number): number => smooth(CALL.bottle - 0.02, CALL.bottle + 0.1, t) * (1 + 0.9 * Math.exp(-Math.max(0, t - CALL.bottle) * 5)) * pulseAt(t);
