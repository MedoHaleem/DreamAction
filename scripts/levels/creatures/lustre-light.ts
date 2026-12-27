import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";

/**
 * The light of the Lustres, which really lies on the floor: a round pool of candlelight, broken by the crystals, laid over every step
 * and edge below it, and a thin shaft of it from the amber down to there. It is added to whatever has been painted.
 */

const [ROUND, RINGS, MOST] = [20, [0, 0.3, 0.55, 0.78, 0.92, 1.06, 1.3], 6] as const;
const CORNERS = 1 + ROUND * (RINGS.length - 1);
const SHAFT = (ROUND + 1) * 2;
const EACH = CORNERS + SHAFT;

const VERTEX = /* glsl */ `
precision highp float;in vec3 position;in vec4 lies;in vec3 looks;uniform mat4 uVP;out vec3 vP;out vec4 vLies;out vec3 vN;
void main(){vP=position;vLies=lies;vN=looks;gl_Position=uVP*vec4(position,1.);}
`;
/** `lies`: how far out it is in the pool, or how far up in the shaft; how bright; how gathered; and 1 in the shaft. */
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec3 vP;in vec4 vLies;in vec3 vN;uniform vec3 uEye;uniform float uTime;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float k=vLies.x,much=vLies.y,near=vLies.z,a;vec3 warm=mix(vec3(1.,.66,.34),vec3(1.,.76,.46),near);
  if(vLies.w>.5){float edge=abs(dot(normalize(vN),normalize(uEye-vP)));
    a=much*pow(edge,1.6)*k*k*(.7+.6*vn(vec2(vP.x*5.+vP.z*4.,vP.y*1.4-uTime*.7)));}
  else{
    // Strokes that lie round about its middle, and the glitter that the crystals throw.
    float strokes=.62+.55*vn(vP.xz*vec2(5.5,3.2)+vec2(uTime*.05,0.))+.25*vn(vP.xz*17.);
    float soft=1.-smoothstep(.1,1.25,k),clear=(1.-smoothstep(.96,1.04,k))*(.42+.75*smoothstep(.72,.97,k));
    float glints=smoothstep(.80,.93,vn(vP.xz*6.+vec2(uTime*.35,-uTime*.22)))*(1.-smoothstep(.8,1.2,k));
    a=much*strokes*mix(soft*soft,clear,near)+much*glints*.5;}
  vec3 c=warm*a;o0=vec4(c/(1.+.5*c),0.);o1=vec4(0.);}
`;

export interface Shine {
  /** Where its light comes from, and where it lies. */
  from: V3;
  at: V3;
  r: number;
  /** How bright, and from 0, a soft pool, to 1, a clear ring. */
  much: number;
  gathered: number;
  /** How bright the shaft is. */
  shaft: number;
  /** The floor at a place, or null where there is none. */
  floor(x: number, z: number): number | null;
}

export function createShine(view: TownView): { show(all: readonly Shine[]): void } {
  const [places, lies, looks] = [new Float32Array(MOST * EACH * 3), new Float32Array(MOST * EACH * 4), new Float32Array(MOST * EACH * 3)];
  const index: number[] = [];
  for (let n = 0; n < MOST; n++) {
    const from = n * EACH;
    const at = (ring: number, i: number): number => (ring === 0 ? from : from + 1 + (ring - 1) * ROUND + (i % ROUND));
    for (let i = 0; i < ROUND; i++) {
      index.push(at(0, 0), at(1, i), at(1, i + 1));
      for (let ring = 1; ring + 1 < RINGS.length; ring++) index.push(at(ring, i), at(ring + 1, i), at(ring + 1, i + 1), at(ring, i), at(ring + 1, i + 1), at(ring, i + 1));
      const p = from + CORNERS + i * 2;
      index.push(p, p + 1, p + 3, p, p + 3, p + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  const fields = ([["position", places, 3], ["lies", lies, 4], ["looks", looks, 3]] as const).map(([name, data, wide]) => {
    const field = new THREE.BufferAttribute(data, wide).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, field);
    return field;
  });
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...view.shared }, side: THREE.DoubleSide, depthWrite: false, transparent: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  mesh.frustumCulled = false;
  // After the town, whose blocks are ordered by how far off they are.
  mesh.renderOrder = 3e5;
  geometry.setDrawRange(0, 0);
  view.scene.add(mesh);

  return {
    show(all) {
      const seen = all.filter(({ much, shaft }) => much > 0.005 || shaft > 0.005).slice(0, MOST);
      mesh.visible = seen.length > 0;
      geometry.setDrawRange(0, (seen.length * index.length) / MOST);
      if (seen.length === 0) return;
      seen.forEach(({ from, at: [x, y, z], r, much, gathered, shaft, floor }, n) => {
        let next = n * EACH;
        const put = (p: V3, l: readonly [number, number, number, number], look: V3 = [0, 1, 0]): void => {
          places.set(p, next * 3);
          lies.set(l, next * 4);
          looks.set(look, next * 3);
          next++;
        };
        RINGS.forEach((k, ring) => {
          for (let i = 0; i < (ring === 0 ? 1 : ROUND); i++) {
            const a = (i / ROUND) * Math.PI * 2;
            const [px, pz] = [x + Math.sin(a) * k * r, z + Math.cos(a) * k * r];
            const on = floor(px, pz);
            put([px, (on ?? y) + 0.035, pz], [k, on === null || Math.abs(on - y) > 1.2 ? 0 : much, gathered, 0]);
          }
        });
        for (let i = 0; i <= ROUND; i++) {
          const a = (i / ROUND) * Math.PI * 2;
          const [s, c] = [Math.sin(a), Math.cos(a)];
          put([x + s * r * 0.94, y + 0.05, z + c * r * 0.94], [0, shaft * 0.5, 1, 1], [s, 0.3, c]);
          put([from[0] + s * 0.1, from[1], from[2] + c * 0.1], [1, shaft, 1, 1], [s, 0.3, c]);
        }
      });
      for (const field of fields) field.needsUpdate = true;
    },
  };
}
