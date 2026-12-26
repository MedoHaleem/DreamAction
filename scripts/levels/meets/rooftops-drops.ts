import * as THREE from "three";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { NOISE, SKY } from "../../../src/ui/campaign/town/shaders";
import type { P3 } from "./camera";

/** Drops of water, as many as `MOST`: each is a small lens that has the whole night in it, upside down, and the red moon as its spark. */

const MOST = 420;
const SIZE = 8;
const VERTEX = /* glsl */ `
precision highp float;in vec2 corner;in vec4 d0,d1;uniform mat4 uVP;uniform vec3 uEye;out vec2 vQ;out vec3 vV,vX,vY;flat out vec2 vS;
void main(){vec3 V=normalize(d0.xyz-uEye),way=d1.xyz;float drawn=length(way);
  vec3 up=drawn>1e-4?way/drawn:vec3(0.,1.,0.);vec3 side=normalize(cross(V,up)+vec3(1e-5,0.,0.));up=normalize(cross(side,V));
  float r=max(d0.w,length(d0.xyz-uEye)*.0011);
  vQ=corner;vV=V;vX=side;vY=up;vS=vec2(d1.w,1.+drawn);gl_Position=uVP*vec4(d0.xyz+(side*corner.x+up*corner.y*(1.+drawn))*r-V*r,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${SKY}
in vec2 vQ;in vec3 vV,vX,vY;flat in vec2 vS;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec2 q=vQ;
  // The longer it is, the thinner behind: the way it goes is up.
  float tail=smoothstep(1.,2.6,vS.y);q.x/=mix(1.,sqrt(max(.02,(1.-q.y)*.5))*1.15,tail);
  float r=dot(q,q);if(r>1.)discard;float z=sqrt(1.-r);
  float a=vn(q*3.+vS.x*9.),line=smoothstep(.70,.96,r);
  vec3 N=normalize(vX*q.x+vY*q.y-vV*z),R=refract(vV,N,.72);R=normalize(mix(vV,vec3(-R.x,-R.y,R.z),.9)-N*.9);R.y=abs(R.y+.12);
  vec3 c=textureLod(tSky,skyUv(skyAt(normalize(R))),1.).rgb*(.75+.6*a);
  // Below its middle the light gathers; along its edge it is ink. The moon stands in it.
  c*=.75+1.1*smoothstep(.2,-.9,q.y);float far=length(q-vec2(.22,-.34));c=mix(c,vec3(1.5,.13,.05)*(.7+.6*a),smoothstep(.27,.21,far)*vS.x);c+=vec3(.9,.10,.12)*smoothstep(.55,.2,far)*vS.x*.5;
  c=mix(c,vec3(.02,.025,.10),line*.75);c+=vec3(1.7,1.6,1.4)*smoothstep(.2,.1,length((q-vec2(-.36,.42))*vec2(1.,1.4)));
  c=max(c,0.);o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(N),1.,.5+.4*z);}
`;

export interface Drops {
  clear(): void;
  /** `r` metres wide to either side; `way` is where it goes, as long as it is drawn out; `red` how much of the moon is in it. */
  add(at: P3, r: number, way?: P3, red?: number): void;
  show(): void;
}
export function createDrops(view: TownView): Drops {
  const data = new Float32Array(MOST * SIZE);
  let count = 0;
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const buffer = new THREE.InstancedInterleavedBuffer(data, SIZE).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("d0", new THREE.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute("d1", new THREE.InterleavedBufferAttribute(buffer, 4, 4));
  geometry.instanceCount = 1;
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared } }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    clear() {
      count = 0;
    },
    add([x, y, z], r, [a, b, c] = [0, 0, 0], red = 0.6) {
      if (count < MOST && r > 0.001) data.set([x, y, z, r, a, b, c, red], count++ * SIZE);
    },
    show() {
      mesh.visible = count > 0;
      geometry.instanceCount = Math.max(1, count);
      if (!mesh.visible) return;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * SIZE);
      buffer.needsUpdate = true;
    },
  };
}
