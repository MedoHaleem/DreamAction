import * as THREE from "three";
import { AIR, NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import type { EyePose } from "./sight-pose";
import { IRIS, LID } from "./sight-shape";

/**
 * The eyeball of Lucid Sight between its lids, painted by one shader: cream strokes for the white, golden fibres for the iris,
 * and in the pupil a galaxy that lies deeper than the rest, so that it shifts when he walks.
 */

/** Metres in front of the plane of the eye, and how far the galaxy lies behind the iris. */
const FRONT = -0.45;
const DEEP = 1.2;
const f = (v: number): string => v.toFixed(4);

const VERTEX = /* glsl */ `
precision highp float;
in vec3 position;uniform mat4 uVP,uPlace;out vec2 vIn;out vec3 vP;
void main(){vIn=position.xy;vec4 w=uPlace*vec4(position,1.);vP=w.xyz;gl_Position=uVP*w;}
`;

/** `brush` lays one stroke in every cell of a wall of bricks: how much paint, its own number, its hairs, its row. `wrap` closes a circle of rows. */
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}${AIR}
in vec2 vIn;in vec3 vP;uniform float uLids,uSpin,uPupil,uGlow,uAir,uUpgraded;uniform vec2 uGaze;uniform vec3 uLook;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const float TAU=6.28318,R=${f(IRIS)};
const vec3 PALE=vec3(1.85,1.5,.76),GOLD=vec3(1.5,.96,.24),AMBER=vec3(1.05,.48,.06),UMBER=vec3(.34,.12,.05),NIGHT=vec3(.006,.002,.018);
vec4 brush(vec2 q,float seed,float wrap){float row=floor(q.y);float id=mod(row,wrap);
  float x=q.x+h1(vec2(id,seed))*9.,col=floor(x);vec2 l=vec2(x-col,q.y-row)*2.-1.;
  float rnd=h1(vec2(col*1.31+seed*7.,id*2.17+seed)),hair=vn(vec2(x*1.4+seed*5.,(id+l.y*.5)*7.));
  l.y+=(rnd-.5)*.35;float e=pow(abs(l.x),2.6)*.8+l.y*l.y*.8+(hair-.5)*.7;
  return vec4(smoothstep(.98,.78,e),rnd,hair,id);}
float arm(float d,float wide){d=abs(mod(d+3.14159,TAU)-3.14159);return exp(-d*d/(wide*wide));}
void main(){
  float u=vIn.x/${f(LID.half)},bow=max(0.,1.-u*u),mid=${f(LID.slant)}*u;
  float top=mid+bow*mix(-${f(LID.shut)},${f(LID.up)},uLids),low=mid+bow*mix(-${f(LID.shut)},-${f(LID.low)},uLids);
  if(abs(u)>1.||vIn.y>top||vIn.y<low)discard;
  float hang=top-vIn.y,h=.35;
  vec2 q=vIn-uGaze;q.x/=1.-.03*uGaze.x*uGaze.x;float r=length(q),a=atan(q.y,q.x);
  // The white: strokes that follow the lids, warm in the corners, violet where the ball turns away.
  float v=(vIn.y-mid+bow*${f(LID.low)})/max(bow*${f(LID.up + LID.low)},.01);
  vec4 b1=brush(vec2(vIn.x*1.05,v*9.),3.,99.),b2=brush(vec2(vIn.x*1.5+.4,v*13.+.5),11.,99.);
  float side=abs(u);
  vec3 white=mix(vec3(2.1,1.6,.72),vec3(1.35,.6,.12),smoothstep(.45,1.,side+.25*(b1.y-.5)));
  vec3 c=white*(.42+.5*b1.y+.35*b1.z)*mix(.55,1.,b1.x);h=.3+.4*b1.z*b1.x;
  if(b2.x>.5&&b2.y>.45){c=mix(white,b2.y>.8?vec3(.62,.3,.5):PALE,.7)*(.6+.55*b2.z);h=.4+.5*b2.z;}
  // Threads of gold that run from the iris to the corners.
  vec4 vein=brush(vec2(r*.9,a/TAU*46.+.35*sin(r*2.)),21.,46.);
  if(vein.y>.62&&vein.x>.6&&r<R*1.95&&vein.z>.4)c=mix(AMBER,GOLD,vein.z)*.95;
  c*=mix(1.,.4,smoothstep(1.35,1.,r/R));
  c*=mix(.42,1.,smoothstep(0.,.75,hang))*mix(.72,1.,smoothstep(0.,.25,vIn.y-low));
  float edge=R*(1.+.03*(vn(vec2(a*6.,2.))-.5));
  if(uUpgraded>.5&&r>=edge&&r<edge*1.32){
    // A thin corona around the iris: long strokes of pale gold that lie along its edge.
    float ringK=(r-edge)/(edge*.32);
    vec4 cr=brush(vec2((a-uSpin*.12)/TAU*15.+floor(ringK*3.)*.37,ringK*3.),53.,99.);
    if(cr.x>.42&&cr.y>.22+.45*ringK){c=mix(GOLD,PALE,cr.y)*(.62+.6*cr.z);h=.5+.4*cr.z;}
  }
  if(r<edge){float k=r/R,pupil=uPupil*(1.+.16*(vn(vec2(a*5.+7.,uSpin*.3))-.5));
    // The iris: two layers of fibres that lean over a little, amber below, gold and pale on top.
    float lean=a+.35*(k-.6);
    vec4 f1=brush(vec2(k*3.2,lean/TAU*44.),5.,44.),f2=brush(vec2(k*4.1+.3,lean/TAU*64.+.5),8.,64.);
    vec3 iris=mix(UMBER,AMBER,f1.x*(.35+.65*f1.y))*(.55+.7*f1.z);h=.35+.4*f1.z;
    if(f2.x>.45&&f2.y>.3){iris=mix(AMBER,f2.y>.72?PALE:GOLD,smoothstep(.3,.6,f2.y))*(.45+.8*f2.z);h=.45+.5*f2.z;}
    iris*=mix(1.25,.62,smoothstep(pupil,1.,k));
    // The dark rim is drawn with a brush too: now thick, now thin, with gaps where fibres run over it.
    vec2 round=q/max(r,.001);float gaps=vn(round*2.6+4.),ink=.82+.13*vn(round*3.7+9.);
    vec4 rim=brush(vec2(a/TAU*13.,k*13.),14.,99.);
    iris=mix(iris,vec3(.02,.007,.035)*(1.+2.*rim.y),smoothstep(ink,ink+.07,k+.05*(f2.z-.5))*smoothstep(.2,.42,gaps+.25*rim.z-.12));
    if(f2.y>.55&&f2.x>.4&&gaps<.62)iris=mix(iris,mix(AMBER,PALE,f2.z),.85*smoothstep(.78,.86,k));
    c=iris;
    // The galaxy, seen through the pupil at its depth, and thrown over the fibres where an arm runs out.
    vec2 to=(uLook.xy-vIn)/max(uLook.z+${f(-FRONT)},1.);float hole=smoothstep(pupil+.03,pupil-.04,k);
    vec2 p=q-to*${f(DEEP)}*hole;float d=length(p),lr=log(max(d,.03)/R),ph=atan(p.y,p.x)+1.75*lr-uSpin;
    const float LANES=26.;vec4 g=brush(vec2(lr*2.6+uSpin*.16,ph/TAU*LANES),31.,LANES),g2=brush(vec2(lr*3.4+uSpin*.23+.5,ph/TAU*LANES+.5),37.,LANES);
    float s1=(g.w+.5)/LANES*TAU,s2=g2.w/LANES*TAU;
    float strong=max(max(arm(s1,.3),arm(s1-2.15,.28)),arm(s1-4.1,.3)),faint=max(arm(s1-1.1,.24),arm(s1-5.2,.24));
    float bright=max(max(arm(s2,.2),arm(s2-2.15,.18)),arm(s2-4.1,.2));
    float heat=exp(-d*d/(R*R)*7.);
    if(k<pupil+.02){
      vec3 deep=NIGHT*(.7+1.2*g.y);deep=mix(deep,vec3(.05,.014,.08),g.x*step(.6,g.y));
      deep=mix(deep,UMBER*1.5,g.x*faint*.9);if(g.y>.88&&g.x>.5)deep=AMBER*(.35+.5*g.z);
      deep=mix(deep,mix(AMBER,GOLD,g.z*.6+heat)*(.6+.6*g.z),g.x*smoothstep(.25,.7,strong));
      if(g2.x>.5&&bright*(.45+.8*g2.y)>.42)deep=mix(GOLD,PALE,clamp(heat*1.6+g2.y*.35,0.,1.))*(.7+.55*g2.z);
      // The heart beats.
      float core=.17*(1.+.16*sin(uSpin*4.))*(1.+.5*(vn(vec2(ph*2.,3.))-.5));
      deep=mix(deep,PALE*1.45,smoothstep(core*1.5,core*.7,d));
      deep+=vec3(.5,.26,.05)*heat*.3;
      deep*=mix(1.,.3,smoothstep(pupil-.13,pupil,k)*(1.-bright*.7));
      c=deep;h=.3+.5*g2.z;
    }else if(k<.93){vec4 o=brush(vec2(lr*2.6+uSpin*.16,ph/TAU*LANES),41.,LANES);float so=(o.w+.5)/LANES*TAU;
      float run=max(max(arm(so,.34),arm(so-2.15,.32)),arm(so-4.1,.34))*(1.15-.9*(k-pupil)/(1.-pupil));
      if(o.x>.5&&run*(.5+.7*o.y)>.5){c=mix(GOLD,PALE,o.y)*(.7+.6*o.z);h=.5+.45*o.z;}
      else if(o.x>.5&&run<.2&&o.y>.35)c*=.45;}
    c*=mix(.45,1.,smoothstep(0.,.7,hang));
  }
  c*=1.+uGlow;c=mix(max(c,0.),HORIZON,air(vP)*uAir);
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,.5,1.,h);}
`;

export interface Ball {
  /** `look` is the camera in the eye's own metres. */
  show(place: THREE.Matrix4, pose: EyePose, look: readonly [number, number, number]): void;
  hide(): void;
  dispose(): void;
}

export function createBall(view: TownView): Ball {
  const [x, y] = [LID.half, LID.up + 0.3];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-x, -y, FRONT, x, -y, FRONT, -x, y, FRONT, x, y, FRONT]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const own = { uPlace: { value: new THREE.Matrix4() }, uLids: { value: 1 }, uSpin: { value: 0 }, uPupil: { value: 0.6 }, uGlow: { value: 0 }, uAir: { value: 0.12 }, uUpgraded: { value: 0 }, uGaze: { value: new THREE.Vector2() }, uLook: { value: new THREE.Vector3(0, 0, 9) } };
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared, ...own } });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    show(place, { lids, spin, pupil, gaze, push, upgraded }, look) {
      own.uPlace.value.copy(place);
      own.uLids.value = lids;
      own.uSpin.value = spin;
      own.uPupil.value = pupil;
      own.uGlow.value = 0.5 * Math.max(0, push) + (upgraded ? 0.16 : 0);
      own.uUpgraded.value = upgraded ? 1 : 0;
      own.uGaze.value.set(...gaze);
      own.uLook.value.set(...look);
      mesh.visible = lids > 0.005;
    },
    hide: () => void (mesh.visible = false),
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
