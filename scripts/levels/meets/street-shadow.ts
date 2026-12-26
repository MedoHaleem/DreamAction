import * as THREE from "three";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { mix, smooth, soft } from "./camera";
import { CHAIR as T, HIM, leapt, SEAT } from "./street-way";

/** The shadows on the white: his own, and that of the chair, which is the shadow of somebody who sits in it. Laid with a broad brush. */

const VERTEX = /* glsl */ `
precision highp float;precision highp int;in vec3 position;uniform mat4 uVP;uniform vec4 uFrom,uShape;uniform float uBehind;out vec2 vAt;
// It lies on the ground; or so far behind the chair it stands, and faces whoever looks from the side.
void main(){bool up=uBehind>0.;vec2 q=vec2(position.x*(up?6.4:3.4),mix(uShape.w,uShape.x*1.22,position.z));vAt=q;
  vec3 way=vec3(uFrom.z,0.,uFrom.w),side=vec3(uFrom.w,0.,-uFrom.z);
  gl_Position=uVP*vec4(vec3(uFrom.x,.045,uFrom.y)+(up?way:side)*q.x+(up?vec3(0.,1.,0.):way)*q.y+side*uBehind,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec2 vAt;uniform vec4 uShape,uSitter;uniform vec2 uInk;uniform float uKind,uMuch,uTime;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
float line(vec2 p,vec2 a,vec2 b,float r0,float r1_){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-mix(r0,r1_,t);}
float slab(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return max(d.x,d.y);}
float chair(vec2 q){vec2 m=vec2(abs(q.x),q.y);
  float d=line(m,vec2(.27,-.12),vec2(.24,.5),.03,.034);d=min(d,line(m,vec2(.2,.02),vec2(.23,1.2),.028,.034));
  d=min(d,slab(q,vec2(0.,.5),vec2(.28,.035)));d=min(d,min(slab(q,vec2(0.,.2),vec2(.25,.012)),slab(q,vec2(0.,.33),vec2(.25,.012))));
  return min(d,min(slab(q,vec2(0.,.7),vec2(.23,.04)),min(slab(q,vec2(0.,.87),vec2(.23,.042)),slab(q,vec2(0.,1.05),vec2(.23,.048)))));}
// An old man in a hat, his hands on his knees; uSitter: how much of him is there, his nod, his arm, and what grows out of him.
float sitter(vec2 q){float n=uSitter.y,s=uSitter.z,h=q.y;
  float d=line(q,vec2(0.,.55),vec2(n*.05,1.12),.19,.17);d=min(d,line(vec2(abs(q.x),q.y),vec2(.0,1.14),vec2(.22,1.06),.09,.075));
  vec2 c=vec2(n*.13,1.38);d=min(d,length((q-c)*vec2(1.,.86))-.105);
  vec2 r=q-c-vec2(0.,.085);r=mat2(cos(n*.4),-sin(n*.4),sin(n*.4),cos(n*.4))*r;
  d=min(d,length(r*vec2(1.,5.4))-.245);d=min(d,slab(r,vec2(0.,.09),vec2(.115-.12*max(r.y-.05,0.),.085)));
  d=min(d,line(q,vec2(-.26,1.04),vec2(-.33,.78),.06,.05));d=min(d,line(q,vec2(-.33,.78),vec2(-.2,.56),.05,.045));
  // His other arm: on his knee, or stretched out past his own head.
  vec2 e=mix(vec2(.33,.78),vec2(.43,1.42),s),w=mix(vec2(.2,.56),vec2(.03,1.72),s);
  d=min(d,line(q,vec2(.26,1.04),e,.06,.048));d=min(d,line(q,e,w,.048,.035));
  if(s>.05)for(int i=0;i<4;i++){float a=(float(i)-1.5)*.36-.12;d=min(d,line(q,w,w+vec2(sin(a)*.62,cos(a))*(.25-.03*abs(float(i)-1.3))*s,.021,.007));}
  return d;}
float legs(vec2 q){float g=uSitter.w,d=9.;vec2 m=vec2(abs(q.x),q.y);
  vec2 k=mix(vec2(.2,.5),vec2(.95,1.15),g),f=mix(vec2(.24,.3),vec2(1.35,.1),g);d=line(m,vec2(.15,.55),k,.05,.045);d=min(d,line(m,k,f,.045,.012));
  k=mix(vec2(.2,.7),vec2(.8,1.75),g);f=mix(vec2(.24,.6),vec2(1.3,2.1),g);d=min(d,line(m,vec2(.15,.7),k,.05,.045));return min(d,line(m,k,f,.045,.012));}
float man(vec2 q){vec2 m=vec2(abs(q.x),q.y);float d=line(m,vec2(.1,0.),vec2(.1,.8),.075,.1);
  d=min(d,line(q,vec2(0.,.45),vec2(0.,1.35),.27,.2));d=min(d,line(m,vec2(.2,1.38),vec2(.33,.85),.075,.06));
  d=min(d,length(q-vec2(0.,1.62))-.12);d=min(d,length((q-vec2(0.,1.72))*vec2(1.,5.))-.25);return min(d,slab(q,vec2(0.,1.79),vec2(.13,.075)));}
// A hand on a long arm: uSitter.x, how far it has come; uSitter.y, how far its fingers have closed around both his boots, which stand at 0.
float bent(vec2 q,vec2 a,vec2 b,vec2 c,float r){return min(line(q,a,b,r,r*.82),line(q,b,c,r*.86,r*.3));}
float hand(vec2 q){float s=uSitter.y;q.y+=(1.-uSitter.x)*2.6;vec2 w=vec2(.10,-1.02);
  float d=line(q,vec2(.62,-3.6),w,.13,.07);d=min(d,line(q,w,vec2(.05,-.72),.085,.15));d=min(d,length((q-vec2(.04,-.70))*vec2(.9,1.))-.16);
  d=min(d,bent(q,vec2(-.10,-.64),mix(vec2(-.30,-.24),vec2(-.41,-.18),s),mix(vec2(-.46,.16),vec2(-.24,.34),s),.047));
  d=min(d,bent(q,vec2(.0,-.60),mix(vec2(-.09,-.10),vec2(-.33,-.06),s),mix(vec2(-.16,.34),vec2(-.10,.44),s),.044));
  d=min(d,bent(q,vec2(.09,-.60),mix(vec2(.12,-.10),vec2(.35,-.10),s),mix(vec2(.14,.36),vec2(.12,.42),s),.045));
  d=min(d,bent(q,vec2(.17,-.66),mix(vec2(.33,-.24),vec2(.45,-.22),s),mix(vec2(.46,.10),vec2(.32,.30),s),.044));
  return min(d,bent(q,vec2(-.10,-.80),vec2(-.40,-.66),mix(vec2(-.62,-.44),vec2(-.52,-.36),s),.05));}
// uInk: by how many metres it has slid back into where it comes from, and how high it has climbed.
void main(){float tall=uKind>.5?1.9:1.62,h=(vAt.y+uInk.x)/uShape.x*tall,wide=1.+uShape.z+uShape.y*max(h,0.)/tall;vec2 q=vec2(vAt.x/wide,h);
  float d;if(uKind>1.5)d=hand(vAt)/wide;else if(uKind>.5)d=man(q);else{d=chair(q);
    float there=uSitter.x*1.9-h+(vn(vec2(vAt.x*5.,2.))-.5)*.25;d=min(d,max(sitter(q),-there*.6+.02));if(uSitter.w>0.)d=min(d,legs(q));}
  // The hairs of the brush run along it, and leave its edges ragged.
  float hair=vn(vec2(vAt.x*26.,vAt.y*1.6)),swath=vn(vec2(vAt.x*5.5+3.,vAt.y*.7)),rag=(hair-.5)*.035+(swath-.5)*.03;
  // It climbs in runs, some of them ahead, and is thick and wet where it has just come to.
  float left=uInk.y+((vn(vec2(vAt.x*3.1,7.))-.5)*1.5+(vn(vec2(vAt.x*11.,3.))-.5)*.8)*min(1.,uInk.y*.35)-vAt.y,wet=smoothstep(.9,0.,left);if(left<0.)discard;
  d=d*wide+rag-.05*wet;if(d>0.||hair*.7+swath*.45<.17+.75*(1.-uMuch))discard;
  float deep=.35*swath+.65*hair;vec3 c=mix(vec3(.022,.026,.115),vec3(.075,.105,.36),smoothstep(.2,.85,deep));
  c=mix(c,vec3(.16,.24,.55),.55*smoothstep(-.035,.0,d)*swath);
  c*=1.-.5*wet;o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,1.,1.,.35+.5*hair);}
`;

export interface Shadows {
  show(t: number, ahead: number): void;
  hide(): void;
}
/** How long the shadow of the chair is; at first only as long as any other. */
const longAt = (t: number): number => mix(1.3, 6.7, soft(T.empty + 0.3, T.seat - 0.15, t));
/** The hand of it comes to his boots, closes around them, and is drawn back as it stands up. */
const handAt = (t: number): number => soft(T.boots - 0.1, T.takes - 0.16, t) * (1 - smooth(T.wakes - 0.34, T.wakes - 0.02, t));
/** It opens a little wider first, and then it snaps. */
const closedAt = (t: number): number => (leapt(t - T.takes + 0.04) - 0.22 * soft(T.takes - 0.26, T.takes - 0.09, t) * (t < T.takes - 0.04 ? 1 : 0)) * (1 - smooth(T.wakes - 0.44, T.wakes - 0.2, t));
/** It slides back to the feet of the chair, ever faster, and climbs up behind it, like ink that is drawn up by a wall; then what the chair becomes drinks it. */
const slidAt = (t: number): number => 7.4 * Math.min(1, Math.max(0, (t - T.wakes + 0.06) / 0.3)) ** 1.9;
const climbedAt = (t: number): number => 8.6 * soft(T.wakes + 0.14, T.drives[0] - 0.01, t) * (1 - smooth(T.drives[1] + 0.02, T.drives[2] - 0.1, t));
export function createShadows(view: TownView): Shadows {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const make = (kind: number) => {
    const own = { uFrom: { value: new THREE.Vector4() }, uShape: { value: new THREE.Vector4(1, 0, 0, 0) }, uSitter: { value: new THREE.Vector4() }, uKind: { value: kind }, uMuch: { value: 1 }, uBehind: { value: 0 }, uInk: { value: new THREE.Vector2(0, 99) } };
    const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...view.shared, ...own }, blending: THREE.NoBlending, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.visible = false;
    view.scene.add(mesh);
    return { mesh, own };
  };
  const [its, his, hand, standing] = [make(0), make(1), make(2), make(0)];
  standing.own.uBehind.value = 1.1;
  standing.own.uShape.value.set(5.8, 0.7, 1.9, 0);
  const back = HIM.heading + Math.PI;
  return {
    show(t, ahead) {
      its.mesh.visible = t > 0.35 && slidAt(t) < 7.4;
      its.own.uFrom.value.set(SEAT.x, SEAT.z, Math.sin(back), Math.cos(back));
      its.own.uShape.value.set(longAt(t), 2.1 * smooth(T.empty + 0.35, T.seat, t), 0, -0.7 * (1 - smooth(T.wakes - 0.06, T.wakes + 0.05, t)));
      its.own.uInk.value.x = slidAt(t);
      its.own.uSitter.value.set(
        soft(T.empty + 0.5, T.seat - 0.1, t),
        // He raises his head.
        -0.55 + 0.75 * soft(T.seat - 0.5, T.seat, t) + 0.05 * Math.sin(t * 1.4), 0, 0,
      );
      its.own.uMuch.value = smooth(0.35, 0.8, t);
      standing.mesh.visible = climbedAt(t) > 0 && t < T.drives[2];
      standing.own.uFrom.value.copy(its.own.uFrom.value);
      // As he stands he looks down on whoever is there; then his arms and legs grow out of him, and the chair fills them.
      standing.own.uSitter.value.set(1, 0.2 + 1.2 * soft(T.wakes + 0.3, T.drives[0] + 0.05, t), 0, soft(T.drives[0] - 0.05, T.drives[1] - 0.04, t));
      standing.own.uInk.value.y = climbedAt(t);
      // His own shadow is his until the hand has closed: then it is pulled from under him.
      const taken = smooth(T.takes + 0.02, T.takes + 0.3, t);
      const much = smooth(T.near + 0.2, T.near + 1, t);
      his.mesh.visible = much > 0 && taken < 1;
      his.own.uFrom.value.set(HIM.x + Math.sin(HIM.heading) * ahead, HIM.z + Math.cos(HIM.heading) * ahead, Math.sin(back), Math.cos(back));
      his.own.uShape.value.set(2.7 * (1 - 0.97 * taken), 0.25, 0, -0.7);
      his.own.uMuch.value = much;
      hand.mesh.visible = handAt(t) > 0.01;
      hand.own.uFrom.value.copy(his.own.uFrom.value);
      hand.own.uShape.value.set(0.7, 0, 0, -4.4);
      hand.own.uSitter.value.set(handAt(t), closedAt(t), 0, 0);
    },
    hide() {
      its.mesh.visible = false;
      his.mesh.visible = false;
      hand.mesh.visible = false;
      standing.mesh.visible = false;
    },
  };
}
