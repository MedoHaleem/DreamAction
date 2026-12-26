import * as THREE from "three";
import { NOISE, LIGHT } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { held, smooth } from "./brush";

/**
 * The storm of its card: clouds that gather above it the angrier it is. They are painted on the inside of a flat dome that
 * goes with it, so they are always behind it and never before it; what is pulled up out of sight goes into them.
 */

export interface Storm {
  /** How much of the sky they fill, 0..1; how far they have turned; how red they flare. */
  much: number;
  turned: number;
  flare: number;
}
/** How thick they are when nothing happens, by the part of the fight; how thick while it comes; and how fast they gather and thin out. */
const CALM = [0.34, 0.66, 1] as const;
export function gatherTo({ phase, rises, slack }: { phase: 0 | 1 | 2; rises: number | null; slack: boolean }): number {
  // Until it is out of them, the red throat of the midnight scene is what is seen up there.
  if (rises !== null) return 0.5 * smooth(1.1, 1.6, rises);
  return CALM[phase] * (slack ? 0.8 : 1);
}
/** One picture on: they gather within a second or so, and drift apart more slowly. */
export function drift(storm: Storm, goal: number, blow: number, phase: number, dt: number): Storm {
  const much = storm.much + (goal - storm.much) * (1 - Math.exp(-dt * (goal > storm.much ? 2.2 : 0.9)));
  return { much, turned: storm.turned + dt * (0.05 + 0.05 * phase + 0.1 * storm.flare), flare: Math.max(held(blow), storm.flare * Math.exp(-dt * 3.2)) };
}
export const CLEAR: Storm = { much: 0, turned: 0, flare: 0 };

const VERTEX = /* glsl */ `
precision highp float;in vec3 position;uniform mat4 uVP;uniform vec4 uPlace;out vec3 vP,vD;
void main(){vD=position;vP=vec3(uPlace.x,0.,uPlace.y)+vec3(position.x*13.5,.8+position.y*10.5,position.z*13.5);gl_Position=uVP*vec4(vP,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}
in vec3 vP,vD;uniform vec4 uStorm;uniform float uTime;uniform vec3 uPaint[6];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const float CELL=.0165,SECTOR=6.2831853/7.;
// Seven whorls stand round it and turn against each other. Gives the way the paint flows (xy), how light it is (z) and how deep in a whorl (w).
vec4 cloud(vec2 p){float r=length(p),a=atan(p.y,p.x)-uStorm.y,n=floor(a/SECTOR+.5),k=mod(n,7.);
  float at=n*SECTOR+uStorm.y+(h1(vec2(k,2.))-.5)*.36,far=.42+.09*(h1(vec2(k,5.))-.5),size=.13+.05*h1(vec2(k,8.)),way=mod(k,2.)*2.-1.;
  vec2 d=p-far*vec2(cos(at),sin(at));d*=vec2(1.);float m=length(d)/size,in_=1.-smoothstep(.75,1.5,m);
  vec2 round_=vec2(-p.y,p.x)/max(r,.01),whorl=vec2(-d.y,d.x)*way/max(length(d),.001)-d/max(length(d),.001)*.28;
  float wave=vn(p*11.+k)*2.-1.;vec2 f=normalize(mix(round_+vec2(-round_.y,round_.x)*wave*.75,whorl,in_)+1e-4);
  float arm=.5+.5*sin(atan(d.y,d.x)*way*2.+log(m+.12)*4.2-uTime*.5*way);
  float light=mix(vn(p*vec2(17.)+3.)*.75+.1,arm*(.55+.6*smoothstep(1.4,.2,m)),in_);
  return vec4(f,light,in_);}
void main(){vec3 D=normalize(vD);vec2 q=D.xz/(1.+D.y);float r=length(q);
  // They hang down in rags; where it is thin only the whorls are left.
  float low=mix(.40,.60,uStorm.x)+.07*(vn(vec2(atan(q.y,q.x)*3.,uTime*.05)+7.)-.5);if(r>low+.09)discard;
  vec2 cell=floor(q/CELL-1.5);float bz=-1.,bh=0.,bk=0.,over=0.;vec4 bf=vec4(0.);
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 c=cell+vec2(i,j);float z=h1(c+31.7);if(z<=bz)continue;
    vec2 ctr=(c+h2(c))*CELL,d=q-ctr;if(dot(d,d)>4.2*CELL*CELL)continue;
    vec4 f=cloud(ctr);float t=(h1(c+5.3)-.5)*.35;vec2 F=mat2(cos(t),sin(t),-sin(t),cos(t))*f.xy;
    float u=dot(d,F),v=dot(d,vec2(-F.y,F.x));u+=v*v*.3/CELL;
    float L=CELL*(1.25+.75*h1(c+9.1)),B=CELL*(.36+.17*h1(c+2.9)),e=u*u/(L*L)+v*v/(B*B)-.22;if(e>=1.)continue;
    float br=vn(vec2(u/CELL*1.6,v/CELL*12.)+c*17.);e+=br*.44;if(e>=1.)continue;
    // Towards their rim they thin out stroke by stroke.
    float far=length(ctr),there=(1.-smoothstep(low-.09,low+.03,far+.10*(vn(ctr*13.)-.5)))*mix(.12+.95*f.w*smoothstep(.0,.3,uStorm.x),1.,smoothstep(.35,.95,uStorm.x))*smoothstep(0.,.25,uStorm.x);
    // Whole patches of them go, not one here and one there.
    if(h1(c+13.1)*.45+vn(ctr*30.)*.55>there*1.02)continue;
    bz=z;bf=f;bk=h1(c+7.7);over=v/B;bh=(.35+.65*br)*(1.-smoothstep(.72,1.,e));}
  if(bz<0.)discard;
  float x=clamp(bf.z*.92+(bk-.5)*.24,0.,1.);
  vec3 c=mix(uPaint[0],uPaint[1],smoothstep(.05,.32,x));c=mix(c,uPaint[2],smoothstep(.30,.55,x));c=mix(c,uPaint[3],smoothstep(.58,.80,x));c=mix(c,uPaint[4],smoothstep(.84,1.,x));
  // Here and there a stroke of the red of its strings.
  if(bk>.97)c=mix(c,uPaint[5]*(.5+1.1*uStorm.z),.35+.4*uStorm.x);
  c=mix(c,c*vec3(1.7,.75,.8)+uPaint[5]*.32*x,uStorm.z*.75);
  c*=.86+.3*bk+.16*over;
  o0=vec4(squash(c),1.);o1=vec4(octE(-D),1.,bh);}
`;

/** Triangles of the dome. */
export const DOME = 28 * 9 * 2;
export function createStorm(view: TownView): { show(storm: Storm | null, at: { x: number; z: number }, warm?: boolean): void; dispose(): void } {
  // From a hand above the floor's edge up to the top.
  const geometry = new THREE.SphereGeometry(1, 28, 9, 0, Math.PI * 2, 0, Math.PI * 0.44);
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  const own = { uPlace: { value: new THREE.Vector4() }, uStorm: { value: new THREE.Vector4() }, uPaint: { value: ["#17123a", "#2b2160", "#4b3c86", "#7466ab", "#a799cf", "#b0142e"].map((color) => new THREE.Vector3(...hex(color))) } };
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.BackSide, uniforms: { ...view.shared, ...own } });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  // After everything that may hide it.
  mesh.renderOrder = 5;
  view.scene.add(mesh);
  return {
    show(storm, { x, z }, warm = false) {
      mesh.visible = storm !== null && (warm || storm.much > 0.01);
      if (!storm) return;
      own.uPlace.value.set(x, z, 0, 0);
      own.uStorm.value.set(storm.much, storm.turned, storm.flare, 0);
    },
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
