import * as THREE from "three";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { LIGHT, NOISE, SKY, TALK, TILE } from "../../../src/ui/campaign/town/shaders";
import { Rig } from "../../arena/creatures/rig";
import { pose } from "../creatures/cistern-acts";
import { BONES } from "../creatures/cistern-shape";
import type { P3 } from "./camera";
import { holdMirror } from "./rooftops-mirror";

/** The eye of the Cistern as only this scene has it: two iron lids that shut it, and a pupil that looks for him, finds him, and has him in it. */

const rig = new Rig(BONES);
/** A place on its hatch at that second of the scene, in the world: aside, up and before the middle of the glass. */
export function onEye(t: number, aside: number, up: number, out: number): P3 {
  rig.reset();
  pose(rig, "meet", t, { act: "meet", t, time: 0, seed: -1, way: 0, speed: { ahead: 0, left: 0 } });
  const [x, y, z] = rig.point("hatch", [aside, 3.57 + up, 1.43 + out]);
  // It stands at (13.7, 4.4, 177) and faces him.
  return [13.7 - x, 4.4 + y, 177 - z];
}

export interface Eye {
  /** How far the lids are shut, 0..1. */
  shut: number;
  /** How much of the glass is this eye, and not the one that it has in the fight. */
  much: number;
  /** Where it looks, -1..1 aside and up; how narrow the pupil is; and how much of him is in it. */
  looks: readonly [number, number];
  narrow: number;
  man: number;
}
const VERTEX = /* glsl */ `
precision highp float;in vec2 corner;uniform mat4 uVP;uniform vec3 uAt,uSide,uTop;out vec2 vQ;out vec3 vP;
void main(){vQ=corner;vP=uAt+uSide*corner.x+uTop*corner.y;gl_Position=uVP*vec4(vP,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${TALK}${SKY}
in vec2 vQ;uniform sampler2D tSeen,tDeep,tTurned;uniform vec3 uWay,uAcross,uOver;const float FAR=6.4,DOWN=.45;in vec3 vP;uniform sampler2D tRound;uniform float uStroke;uniform vec3 uSide,uTop;uniform vec4 uLid,uMan;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
/** The world before the eye, as a ball of wet glass has it: large in the middle, bent and pressed together towards the rim. */
vec2 bent(vec2 m){return m*vec2(-1.5,1.)*(.60+.42*dot(m,m))*.632-vec2(0.,.35);}
/** And what is far behind him is drawn down, so that the horizon, the lamps and the sky come together about his hat. */
vec2 down(vec2 m){vec2 u=bent(m);return vec2(u.x*1.2,u.y*1.1+DOWN+.10*m.x*m.x);}
float far(vec2 u){return .12/max(1.-textureLod(tDeep,clamp(u*.5+.5,.002,.998),0.).r,1e-4);}
vec3 look(vec2 u){vec2 v=clamp(u*.5+.5,.002,.998);
  if(textureLod(tDeep,v,0.).r>=1.)return textureLod(tSky,skyUv(skyAt(normalize(uWay+uAcross*u.x+uOver*u.y))),0.).rgb*1.5+vec3(.02,.05,.12);
  vec3 c=textureLod(tSeen,v,0.).rgb;return c/(1.-.35*min(c,vec3(2.2)));}
/** Him alone, at one place: his colour under a light that comes from the stars on one side; nothing where he is not. */
vec4 him(vec2 u){if(far(u)>FAR)return vec4(0.);vec3 N=octD(textureLod(tTurned,clamp(u*.5+.5,.002,.998),0.).xy);
  return vec4(look(u)*mix(.80,2.20,smoothstep(-.8,.9,dot(N,normalize(uAcross))*.85+dot(N,normalize(uOver))*.45)),1.);}
/** He is painted with a fine brush, finest in his face, and all that is behind him with a broader one. Towards the rim of the pupil he sinks into its dark. */
vec3 seen(vec2 q,vec2 m,float px,float slit){
  Stroke s=strokeAt(tRound,q,px*.17,3.),b=strokeAt(tRound,q,px*.30,9.);
  vec2 on=s.hit?(s.centre-q)*mix(.55,.12,smoothstep(.36,.44,m.y))/.70:vec2(0.),broad=down(m+(b.hit?(b.centre-q)/.70:vec2(0.)));
  float gap=1.;for(int i=0;i<3&&far(broad)<FAR;i++){broad.x+=broad.x<0.?-.12:.12;gap=.4;} // between his arm and his coat it is dark
  vec3 c=look(broad)*(.74+.52*b.rnd)*.95*gap;
  // Five looks for every dot, or his outline would be a stair. No stroke of him takes its colour from beside him.
  vec4 sum=vec4(0.);vec2 dx=dFdx(m)*.5,dy=dFdy(m)*.5;
  for(int i=0;i<5;i++){vec2 e=m+(i==1?dx+dy*.4:i==2?-dx-dy*.4:i==3?dy-dx*.4:i==4?dx*.4-dy:vec2(0.));vec4 h=him(bent(e));if(h.a>0.){vec4 t=him(bent(e+on));sum+=t.a>0.?t:h;}}
  if(sum.a>0.)c=mix(c,sum.rgb/sum.a*(.88+.26*s.rnd),sum.a*.2);
  float deep=smoothstep(.0,-.17,slit+.03*(b.rnd-.5))*mix(.55,1.,smoothstep(-.85,.05,m.y+.1*(b.rnd-.5)));return c*mix(vec3(.10,.05,.12),vec3(1.),deep);}
/** The film of water over the whole eye: the bent sky and what stands under it lie faintly on the iris too, and one long window of light crosses both. */
vec3 wet(vec3 c,vec2 q,vec2 m,float px,float slit){
  Stroke b=strokeAt(tRound,q,px*.36,9.);vec2 at=m+(b.hit?(b.centre-q)/.70:vec2(0.));float out_=smoothstep(.0,.05,slit);
  if(out_>0.){vec3 there=look(clamp(down(at*vec2(.62,.80)),-.98,.98));
    c=mix(c,c*(.42+1.5*there)+there*.10,out_*.75*smoothstep(1.32,.75,length(at)));}
  float r=length(at-vec2(.52,-.10)),bow=smoothstep(.93,.98,r)*smoothstep(1.13,1.06,r)*smoothstep(-.15,.30,at.y)*smoothstep(1.05,.80,length(at));
  return mix(c,vec3(.80,.86,.95)*(.75+.5*b.rnd),.50*bow);}
void main(){vec2 q=vQ;float r=length(q);if(r>1.)discard;vec3 N=normalize(cross(uSide,uTop));if(dot(N,uEye-vP)<0.)N=-N;
  float px=uStroke*length(uEye-vP)/length(uSide);Stroke s=strokeAt(tRound,q,px*.7,7.);vec2 p=s.hit?s.centre:q;float k=s.rnd;vec3 c;
  float open=(1.-uLid.x)*1.12*(1.-.30*q.x*q.x);
  if(abs(q.y)>open){ // iron, with a row of rivets, and dark where the lids meet
    vec3 alb=mix(vec3(.17,.085,.060),vec3(.30,.16,.11),k)*(.72+.35*vn(p*vec2(9.,3.)));c=shade(alb,N,vP);
    c+=alb*vec3(.215,.22,.262)*.9;c*=1.-.8*smoothstep(.09,.015,abs(q.y)-open);
    vec2 v=vec2(fract(q.x*4.+.5)-.5,(abs(q.y)-.55)*4.);c*=1.+.9*smoothstep(.17,.10,length(v))*(v.y>0.?1.:-.4);c*=1.-.6*smoothstep(.9,1.,r);
    c*=dim(vP);
  }else{
    if(k>uLid.y)discard;
    vec2 e=p-uMan.xy*.26,w=q-uMan.xy*.26;float n=length(e),a=atan(e.x,e.y),f=vn(vec2(a*9.,n*2.4))*.7+k*.3;
    c=mix(vec3(2.1,.95,.20),vec3(1.5,.20,.04),smoothstep(.18,.52,n+.22*(f-.5)));c=mix(c,vec3(.42,.012,.02),smoothstep(.55,.98,r+.18*(f-.5)));c*=.72+.6*f;
    float wide=mix(.60,.31,uLid.z),tall=.70,y=w.y/tall,slit=abs(w.x)-wide*(1.-y*y)-mix(.02,.006,uMan.z)*(k-.5);
    if(abs(y)<1.&&slit<0.){c=mix(vec3(.012,.006,.022),vec3(.05,.012,.03),k);
      if(uMan.z>0.)c=mix(c,seen(q,w/tall,px,slit),uMan.z*smoothstep(0.,-.05,slit));
    }else c*=1.-.55*smoothstep(.07,.0,slit)*step(abs(y),1.);
    if(uMan.z>0.)c=mix(c,wet(c,q,w/tall,px,slit),uMan.z);
    c+=vec3(1.5,1.35,1.2)*smoothstep(.13,.09,length((q-vec2(-.42,.46))*vec2(1.,1.3)));
    c*=1.-.5*smoothstep(.12,.0,open-abs(q.y))*step(.01,uLid.x);}
  o0=vec4(squash(max(c,0.)),1.);o1=vec4(octE(N),1.,s.height);}
`;

export function setEye(view: TownView): { show(t: number, eye: Eye | null): void } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const [at, side, top, lid, man] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector4(), new THREE.Vector4()];
  const own = { uAt: { value: at }, uSide: { value: side }, uTop: { value: top }, uLid: { value: lid }, uMan: { value: man } };
  const mirror = holdMirror(view);
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared, ...own, ...mirror.uniforms } }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  let ready = false;
  mesh.onBeforeRender = (renderer) => {
    if (!ready) mirror.ready(renderer);
    ready = true;
    if (man.z <= 0) return;
    // The eye does not see itself.
    mesh.visible = false;
    mirror.draw(renderer);
    mesh.visible = true;
  };
  view.scene.add(mesh);
  return {
    show(t, eye) {
      mesh.visible = eye !== null && (eye.shut > 0 || eye.much > 0);
      if (!eye || !mesh.visible) return;
      const wide = 0.315;
      at.set(...onEye(t, 0, 0, 0.03));
      // As whoever stands before it sees it: aside is to the right of the picture.
      side.set(...onEye(t, wide, 0, 0.03)).sub(at);
      top.set(...onEye(t, 0, wide, 0.03)).sub(at);
      lid.set(eye.shut, eye.much, eye.narrow, 0);
      man.set(eye.looks[0], eye.looks[1], eye.man, 0);
    },
  };
}
