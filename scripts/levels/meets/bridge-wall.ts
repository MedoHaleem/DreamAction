import * as THREE from "three";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { LIGHT, NOISE, TILE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";

/** The river as a wall: it stands across the whole basin, black at its foot, bottle green where light comes through it, white at its lip, and something swims in it. */

const vec = (color: string): string => `vec3(${hex(color).map((v) => v.toFixed(4)).join()})`;
const [X0, X1] = [2, 172];

const SHAPE = /* glsl */ `
uniform vec4 uWall,uSwims;uniform float uTime;
float crest(float x){return .74+.30*vn(vec2(x*.055,uWall.w*.35))+.16*vn(vec2(x*.21+7.,uWall.w*.8))+.05*vn(vec2(x*.9,uWall.w*2.));}
`;
const VERTEX = /* glsl */ `
precision highp float;
${NOISE}${SHAPE}
in vec3 position;uniform mat4 uVP;out vec3 vP;out vec2 vU;
void main(){float x=mix(${X0.toFixed(1)},${X1.toFixed(1)},position.x),u=position.y,high=uWall.y*crest(x);
  // From its foot up the hollow face, over the lip that hangs forward, and down its long back.
  float z,y;if(u<.7){float k=u/.7;y=pow(k,.92);z=-.34*sin(k*2.6)*(1.-.35*k)+uWall.z*.62*pow(k,5.);}
  else{float k=(u-.7)/.3;y=1.+.07*sin(k*3.1416)-k*k*.95;z=mix(uWall.z*.62-.075,-2.6,k);if(k<.12)y=1.-k*.3;}
  float front=uWall.x+3.4*(vn(vec2(x*.045+3.,uWall.w*.3))-.5)+1.*sin(x*.33);
  vP=vec3(x,-2.6+y*high,front+z*high*.8);vU=vec2(u,high);gl_Position=uVP*vec4(vP,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${SHAPE}
in vec3 vP;in vec2 vU;uniform sampler2D tWall;uniform float uStroke,uGleam;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float dist=length(vP-uEye),up=clamp((vP.y+2.6)/max(vU.y,.01),0.,1.2),back=smoothstep(.7,.76,vU.x);
  // Its strokes climb with the water.
  vec2 q=vec2(vP.x,vP.y-uTime*3.2+vP.z*.5),e;Stroke s=strokeAt(tWall,q.yx*vec2(.62,1.25),uStroke*dist*1.25,5.);
  float r=s.rnd,n=vn(vec2(vP.x*.5,q.y*.16)),m=vn(vec2(vP.x*1.7,q.y*.4+9.)),l=clamp(up+(r-.5)*.17+(n-.5)*.3,0.,1.2);
  vec3 c=mix(${vec("#03191c")},${vec("#07383a")},smoothstep(.05,.38,l));
  c=mix(c,${vec("#12695f")},smoothstep(.46,.8,l+.25*(m-.5)));c=mix(c,${vec("#3fae93")},smoothstep(.76,1.02,l+.3*(m-.5)));
  // Light stands behind it: the thinner the water, the more comes through.
  c*=.5+uGleam*(.2+1.05*smoothstep(.35,1.,up));
  // What swims in it, nose first: a dark bow after bow, with its fins alight.
  if(uSwims.y>0.&&back<.5){float x=vP.x-uSwims.x,y=vP.y-uSwims.z-uSwims.w*.34*sin(x*.16+uTime*1.1),wide=uSwims.w*(.115+.02*sin(x*.9))*smoothstep(0.,14.,x);
    float in_=x<0.?0.:smoothstep(wide*1.25+.2,wide*.8,abs(y)+(r-.5)*.8);
    float comb=x<0.?0.:step(0.,y-wide*.7)*smoothstep(wide*(1.35+.75*abs(sin(x*.55))),wide*1.15,y);
    c=mix(c,${vec("#010a0d")},in_*.86*uSwims.y);c=mix(c,${vec("#ff4a22")}*(.5+.5*r),comb*.62*uSwims.y*(1.-in_));}
  float streak=smoothstep(.66,.84,vn(vec2(vP.x*1.1+.6*sin(q.y*.3),q.y*.22)))*smoothstep(.25,.85,up);
  float foam=smoothstep(.80,1.02,up+.32*(m-.45)+.10*(r-.5))+streak*.55+back*smoothstep(.3,.7,m+n*.4)*.7+smoothstep(.10,.0,up-.06*m)*.8;
  c=mix(c,mix(${vec("#7fc4b4")},${vec("#eefcf2")},smoothstep(.3,.9,r))*(.42+.62*uGleam),clamp(foam,0.,1.));
  vec3 k=h3(r)-.5;c*=1.+(r-.5)*.6;c+=k*vec3(.10,.22,.22)*(.02+.4*lum(c));
  o0=vec4(squash(mix(max(c,0.),HORIZON,air(vP)*.35)),1.);o1=vec4(octE(vec3(0.,.3,.95)),1.,s.height);}
`;

interface Wall {
  /** Where its foot is (z), its height, how far its lip hangs over (0..1), a clock of its own; how much light comes through; what swims in it: nose (x), how plain, how high, how big. */
  show(at: { front: number; high: number; hangs: number; clock: number; gleam: number; swims?: readonly [x: number, plain: number, y: number, big: number] } | null): void;
}
export function createWall(view: TownView): Wall {
  const [columns, rows] = [150, 26];
  const points: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) points.push(i / columns, j / rows, 0);
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * (columns + 1) + i;
    index.push(a, a + 1, a + columns + 2, a, a + columns + 2, a + columns + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  const own = { uWall: { value: new THREE.Vector4() }, uSwims: { value: new THREE.Vector4() }, uGleam: { value: 1 } };
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...view.shared, ...own }, side: THREE.DoubleSide, blending: THREE.NoBlending }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    show(at) {
      mesh.visible = at !== null && at.high > 0.3;
      if (!at) return;
      own.uWall.value.set(at.front, at.high, at.hangs, at.clock);
      own.uGleam.value = at.gleam;
      own.uSwims.value.set(...(at.swims ?? [0, 0, 0, 0]));
    },
  };
}
