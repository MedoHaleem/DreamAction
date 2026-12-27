import * as THREE from "three";
import { CISTERN, UNDER, Y } from "../../../src/levels/places/shuttered-plan";
import { AIR, NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import type { Glim } from "../mood";

/** The water on the floor of the cistern: a hand of it, black, with the gaslight drawn out on it. It lies so low that every mark on the floor stays above it. */
export function water(view: TownView, lamps: readonly Glim[]): { breathes(k: number): void } {
  const y = Y.cistern + 0.012;
  const { x0, x1, z0, z1 } = CISTERN;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z0, x1, y, z1, x1, y, z0, x0, y, z0, x0, y, z1, x1, y, z1], 3));
  // The lamps of the cistern come once for every storey of light that they reach: each is wanted once.
  const own = lamps.filter((lamp, i) => lamp.y < Y.cistern + 6 && lamps.findIndex((other) => other.x === lamp.x && other.z === lamp.z && other.y < Y.cistern + 6) === i).slice(0, 12);
  const uLamp = { value: Array.from({ length: 12 }, (_, i) => new THREE.Vector3(own[i]?.x ?? 0, own[i] ? Y.cistern + 2.5 : -999, own[i]?.z ?? 0)) };
  const uFull = { value: 0 };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, blending: THREE.NoBlending, uniforms: { ...view.shared, uLamp, uFull },
    vertexShader: "precision highp float;in vec3 position;uniform mat4 uVP;out vec3 vP;void main(){vP=position;gl_Position=uVP*vec4(position,1.);}",
    fragmentShader: `precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${AIR}
in vec3 vP;uniform float uTime,uFull;uniform vec3 uLamp[12];uniform vec4 uFeet[8];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec2 p=vP.xz;float slow=uTime*.16;
  float wave=vn(p*.55+vec2(slow,-slow*.6)),fine=vn(vec2(p.x*2.1-slow*2.,p.y*2.6)+wave*2.4);
  // Rings run out from the middle with every breath of what lies there.
  float r=length(p-vec2(0.,${UNDER.z.toFixed(1)})),ring=.5+.5*sin(r*2.6-uFull*7.+wave*2.);
  vec3 c=mix(vec3(.012,.026,.050),vec3(.040,.074,.115),wave*.6+fine*.4);
  c=mix(c,vec3(.10,.155,.205),smoothstep(.72,1.,ring*.7+fine*.42)*.55);
  // The moon falls through the hole of the grate, down the spillway and a little way in.
  c+=vec3(.17,.23,.32)*exp(-pow(p.x*.34,2.))*smoothstep(${(CISTERN.z0 + 18).toFixed(1)},${(CISTERN.z0 - 2).toFixed(1)},p.y)*(.35+.65*smoothstep(.35,.8,fine));
  for(int i=0;i<12;i++){vec3 l=uLamp[i];if(l.y<-900.)continue;vec2 to=l.xz-uEye.xz;float far=length(to);vec2 d=to/far;
    float along=dot(p-l.xz,-d),side=dot(p-l.xz,vec2(-d.y,d.x))+(wave-.5)*.9;
    c+=vec3(1.15,.66,.24)*exp(-side*side*3.2)*smoothstep(-.3,.6,along)*exp(-max(along,0.)*.34)*smoothstep(.30,.72,fine);}
  float k=1.;for(int i=0;i<8;i++){vec4 s=uFeet[i];if(s.w<${(Y.cistern - 4).toFixed(1)})continue;vec2 d=p-s.xy;float e=dot(d,d),z=s.z*s.z;k*=1.-.6*exp(-e/z*2.2)*smoothstep(1.6,0.,abs(vP.y-s.w));}
  c*=k;c=mix(c,HORIZON*.35,air(vP)*.45);
  o0=vec4(c/(1.+.35*c),0.);o1=vec4(octE(vec3(0.,1.,0.)),41./255.,0.);}`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  view.scene.add(mesh);
  return { breathes: (k) => void (uFull.value = k) };
}
