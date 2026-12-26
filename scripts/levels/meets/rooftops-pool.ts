import * as THREE from "three";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { LIGHT, NOISE, SKY, TILE } from "../../../src/ui/campaign/town/shaders";

/**
 * The water on the last roof. It lies there as a puddle that mirrors the sky, the red moon and the tower, but the tower in it does
 * as it likes; and seen from above all the water of the roof runs to the tower and makes an eye of it.
 */

/** One drop that fell into it: where, how long ago, and how hard; below 0 its rings run inwards. */
export type Ring = readonly [x: number, z: number, since: number, much: number];
export interface Pool {
  /** How far the puddle has spread, 0..1. */
  much: number;
  /** How far the tower in the mirror has stood up, in metres from where it really sits, and how wide its eye is open there. */
  stands: number;
  sees: number;
  rings: readonly Ring[];
  /** The eye on the roof: how far its water has run, how much of its iris there is, and the beat that runs through it. */
  runs: number;
  iris: number;
  beat: number;
}
const RINGS = 8;
const VERTEX = /* glsl */ `
precision highp float;in vec2 corner;uniform mat4 uVP;out vec3 vP;
void main(){vP=vec3(13.7+corner.x*10.95,4.43,174.4+corner.y*10.95);gl_Position=uVP*vec4(vP,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${SKY}
in vec3 vP;uniform sampler2D tRound,tLong;uniform float uStroke;uniform vec4 uPool,uEyeOn,uRings[${RINGS}];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const vec2 TOWER=vec2(13.7,177.);
// Below 1 inside the puddle, which lies along the way from the lens to the tower.
float shore(vec2 p){vec2 d=p-vec2(15.05,170.6);d=vec2(d.x*.982+d.y*.19,d.y*.982-d.x*.19);
  float n=vn(p*.9+2.)*.55+vn(p*2.3+7.)*.22;return length(d/vec2(1.75,4.5))+n-.36;}
float bar(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a,e=p-a;return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.))-r;}
// The tower as the water has it: ink, with its eye. x: how far outside its outline, y: how much light of its eye is there.
vec2 tower(vec2 p,float up){p.x=abs(p.x);vec2 q=p-vec2(0.,up);
  float d=max(abs(q.y-3.5)-.92,q.x-1.27);
  d=min(d,max(abs(q.y-4.72)-.36,q.x-1.38*(1.-smoothstep(4.36,5.25,q.y)*.92)));
  d=min(d,max(abs(q.y-2.6)-.07,q.x-1.68));d=min(d,max(abs(q.y-2.15)-.45,q.x-1.2*sqrt(clamp((q.y-1.68)/.92,0.,1.))));
  d=min(d,bar(q,vec2(1.2,4.15),vec2(2.05,4.15),.13));d=min(d,bar(q,vec2(2.05,4.15),vec2(2.12,3.),.14));
  vec2 hip=vec2(1.,up+2.5),foot=vec2(1.72,.1),knee=vec2(2.15,max(.5,(hip.y+.1)*.56));
  d=min(d,min(bar(p,hip,knee,.15),bar(p,knee,foot,.12)));
  return vec2(d,1.-smoothstep(.2,.36,length(q-vec2(0.,3.57))));}
void main(){vec3 V=vP-uEye;float far=length(V);V/=far;
  float ideal=uStroke*far/sqrt(clamp(abs(V.y),.10,1.));
  Stroke s=strokeAt(tLong,vP.xz,ideal*mix(.62,.3,smoothstep(-1.68,-1.2,uPool.y)),5.);vec2 p=s.hit?s.centre:vP.xz;float k=s.rnd;vec3 c=vec3(0.);float there=0.;
  vec2 bend=vec2(0.);float crest=0.;
  for(int i=0;i<${RINGS};i++){vec4 g=uRings[i];if(g.w==0.)continue;vec2 d=p-g.xy;float r=length(d),in_=g.w<0.?1.:0.,run=in_>.5?max(0.,1.9-g.z*2.1):g.z*1.5,x=(r-run)/.16;
    float w=abs(g.w)*exp(-g.z*1.5)*exp(-x*x*.28)*smoothstep(.0,.12,r)/(1.+r*.9);bend+=d/max(r,.01)*cos(x*2.6)*w;crest+=max(0.,sin(x*2.6+.8))*w;}
  if(uEyeOn.x>0.){ // the eye of the roof
    vec2 d=p-TOWER;float r=length(d),a=atan(d.x,d.y);
    float wide=1.-pow(abs(d.x)/10.8,2.),lid=abs(d.y)-7.9*max(wide,0.);
    // Streams, as veins first: from the rim to the tower, on ever more ways.
    float vein=vn(vec2(a*5.2+.5*sin(r*.7+a*3.),r*.18))*.7+vn(vec2(a*17.+sin(r*1.1),r*.34+3.))*.3,front=mix(12.5,1.4,smoothstep(0.,.55,uEyeOn.x));
    float flows=vn(vec2(a*24.,r*1.1+uTime*3.4)),wet=smoothstep(.62-.62*smoothstep(.25,1.,uEyeOn.x),.72-.62*smoothstep(.25,1.,uEyeOn.x),vein+.1*(k-.5))*smoothstep(front-.4,front+.8,r+vein*2.);
    if(lid<.0&&wet>.5){there=1.;
      vec3 white=mix(vec3(.05,.09,.27),vec3(.30,.42,.68),smoothstep(.25,.85,flows*.6+k*.5))*(1.-.55*smoothstep(-2.6,0.,lid));
      white=mix(white,vec3(.50,.03,.05),smoothstep(.60,.72,vn(vec2(a*13.+sin(r*2.),r*.5)))*.8*smoothstep(4.6,9.,r));
      float fibre=vn(vec2(a*21.,r*.9+uTime*1.6))*.65+k*.35;
      vec3 iris=mix(vec3(.30,.012,.03),vec3(1.05,.12,.05),smoothstep(.25,.7,fibre));iris=mix(iris,vec3(1.7,.78,.18),smoothstep(3.6,2.1,r+1.6*(fibre-.5)));
      iris=mix(iris,vec3(.05,.01,.05),smoothstep(4.5,5.25,r));iris*=.75+.75*uEyeOn.z*exp(-pow(r-mix(5.4,1.6,smoothstep(1.,0.,uEyeOn.z)),2.)*.5);
      float edge=5.4*uEyeOn.y+.25*(k-.5);c=r<edge?iris:white;c=mix(c,vec3(.012,.008,.03),smoothstep(2.0,1.7,r)*step(.01,uEyeOn.y));
      c*=1.+.35*uEyeOn.z;
    }else if(lid<.55+.25*(k-.5)&&lid>-.2&&uEyeOn.x>.45+.4*abs(d.x)/10.8){there=1.;c=mix(vec3(.014,.012,.045),vec3(.42,.50,.72),step(.86,k));}
  }
  if(there<.5){
    float in_=shore(p)-1.15*uPool.x+.12*(k-.5);if(uPool.x<=0.||in_>0.)discard;
    vec2 calm=(vec2(vn(p*1.7+uTime*.25),vn(p*1.7-uTime*.2+9.))-.5)*.012;vec2 N=bend*.17+calm;
    vec3 r=reflect(normalize(vec3(p.x,4.43,p.y)-uEye),normalize(vec3(-N.x,1.,-N.y)));r.y=abs(r.y);
    c=textureLod(tSky,skyUv(skyAt(normalize(r))),0.).rgb*(.80+.35*k);
    // The moon burns in it, brighter than above.
    c+=c*smoothstep(.25,.8,c.r-c.b)*1.1;
    // In the water it is as big as it feels.
    if(uPool.z>0.||uPool.y>-1.68){float m=length(vec3(-.1905,.316,.9295)-normalize(r))/.215;float a=smoothstep(-1.68,-1.2,uPool.y);
      vec3 disc=mix(vec3(1.5,.24,.06),vec3(.75,.05,.04),smoothstep(.2,.95,m+.3*(k-.5)));disc=mix(disc,vec3(1.9,1.1,.45),smoothstep(.86,.92,m)*step(.3,k));
      c*=1.-.45*a;c=mix(c,disc,a*(1.-smoothstep(.98,1.02,m)));}
    if(r.z>.02){float go=(TOWER.y-p.y)/r.z;vec2 h=vec2(p.x+r.x*go-TOWER.x,r.y*go);vec2 w=tower(h,uPool.y);
      if(w.x<.03){vec3 ink=mix(vec3(.010,.008,.035),vec3(.040,.022,.070),k);ink=mix(ink,vec3(.95,.16,.07),smoothstep(-.09,-.01,w.x)*step(.62,k)*.6);
        c=mix(ink,vec3(2.3,.34,.10)*(.8+.5*k),w.y*uPool.z);}}
    c+=vec3(.75,.62,.72)*crest*.55;c=mix(c,vec3(.02,.025,.08),smoothstep(-.16,-.02,in_)*.75);
    c+=vec3(.5,.42,.55)*smoothstep(.10,.0,abs(in_+.16))*step(.72,k)*.5;}
  o0=vec4(squash(max(c,0.)),1.);o1=vec4(.5,1.,1.,s.height);}
`;

export function layPool(view: TownView): { show(pool: Pool | null): void } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  const own = { uPool: { value: new THREE.Vector4() }, uEyeOn: { value: new THREE.Vector4() }, uRings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4()) } };
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared, ...own } }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    show(pool) {
      mesh.visible = pool !== null && (pool.much > 0 || pool.runs > 0);
      if (!pool) return;
      own.uPool.value.set(pool.much, pool.stands, pool.sees, 0);
      own.uEyeOn.value.set(pool.runs, pool.iris, pool.beat, 0);
      own.uRings.value.forEach((ring, i) => ring.set(...(pool.rings[i] ?? [0, 0, 0, 0])));
    },
  };
}
