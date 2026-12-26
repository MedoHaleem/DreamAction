import * as THREE from "three";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import type { P3 } from "./camera";

/** Fog that lies in banks on the floor, moonlight that stands in it, and the old film that all of it seems to be shot on. */

const [BANKS, SHAFTS] = [44, 5];
const VERTEX = /* glsl */ `
precision highp float;precision highp int;in vec3 position;uniform mat4 uVP;uniform vec3 uEye,uAt,uTop;uniform vec2 uWide;uniform float uSecond;
out vec3 vP;out vec2 vQ;flat out float vI;out float vFar;
float od(float v){return fract(sin(v*127.1)*43758.5453);}
void main(){float i=float(gl_InstanceID);vec3 p;vQ=position.xy;vI=i;
  if(i<${BANKS}.){ // upright, turned to whoever looks; they fade out before they touch anything
    float a=od(i+.1)*6.2832+uSecond*.05*(od(i)-.5),r=uWide.x*sqrt(od(i+.6)),w=2.2+2.6*od(i+.3);
    vec3 at=uAt+vec3(sin(a)*r,0.,cos(a)*r);vec2 to=uEye.xz-at.xz;vec2 side=normalize(vec2(to.y,-to.x)+vec2(1e-4,0.));
    p=at+vec3(side.x,0.,side.y)*vQ.x*w+vec3(0.,(vQ.y*.5+.5)*uWide.y*(.55+.6*od(i+.8)),0.);
  }else{
    float k=i-${BANKS}.;vec3 foot=uAt+vec3((k-2.)*.55,0.,(od(k+.4)-.5)*1.6);foot.xz+=uTop.xz;vec3 along=normalize(vec3(.13,1.,-.17));
    float u=vQ.y*.5+.5;p=foot+along*u*20.;p+=normalize(cross(uEye-p,along))*vQ.x*(.55+.5*od(k+.7))*(1.+.35*(1.-u));
  }
  vP=p;vFar=distance(uEye,p);gl_Position=uVP*vec4(p,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec3 vP;in vec2 vQ;flat in float vI;in float vFar;uniform vec3 uFog,uMoon,uAt;uniform vec2 uWide;uniform float uMuch,uBeam,uSecond;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float a;vec3 c;
  if(vI<${BANKS}.){
    float u=vQ.y*.5+.5,n=vn(vec2(vQ.x*1.7+vI*7.+uSecond*.13,u*2.1+vI*3.-uSecond*.07)),m=vn(vec2(vQ.x*4.3-uSecond*.21+vI,u*4.7+vI*5.));
    float e=(1.-vQ.x*vQ.x);a=e*e*smoothstep(0.,.3,u)*(1.-smoothstep(.35,1.,u))*smoothstep(.2,.8,n*.7+m*.3)*.62*uMuch;
    a*=smoothstep(.7,3.2,vFar);c=uFog*(.7+.6*m);
  }else{
    float u=vQ.y*.5+.5,e=1.-vQ.x*vQ.x;a=e*e*(.55+.45*vn(vec2(vQ.x*2.+vI*9.,uSecond*.25+vI)))*smoothstep(0.,.05,u)*(1.-.6*u)*.2*uBeam;
    a*=.6+.6*vn(vec2(vP.y*.5-uSecond*.35,vQ.x*1.5+vI*4.));a*=smoothstep(.8,4.,vFar);c=uMoon;
  }
  if(a<.004)discard;o0=vec4(c/(1.+.35*c),a);o1=vec4(.5,.5,1.,a*.2);}
`;

export interface Fog {
  show(look: { at: P3; r: number; high: number; color: string; much: number; beam?: number; bed?: P3 }, t: number): void;
  hide(): void;
}
export function createFog(view: TownView): Fog {
  const geometry = new THREE.InstancedBufferGeometry();
  const rows = 8;
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: rows + 1 }, (_, i) => [-1, (i / rows) * 2 - 1, 0, 0, (i / rows) * 2 - 1, 0, 1, (i / rows) * 2 - 1, 0]).flat(), 3));
  geometry.setIndex(Array.from({ length: rows * 2 }, (_, i) => [0, 1, 3, 1, 4, 3].map((at) => at + Math.floor(i / 2) * 3 + (i % 2))).flat());
  geometry.instanceCount = BANKS + SHAFTS;
  const own = {
    uAt: { value: new THREE.Vector3() }, uTop: { value: new THREE.Vector3() }, uWide: { value: new THREE.Vector2(9, 1.5) }, uFog: { value: new THREE.Color() }, uMoon: { value: new THREE.Color(...hex("#aebccb")) },
    uMuch: { value: 0 }, uBeam: { value: 0 }, uSecond: { value: 0 },
  };
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...view.shared, ...own }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 2e6;
  view.scene.add(mesh);
  return {
    show({ at, r, high, color, much, beam = 0, bed = at }, t) {
      mesh.visible = much > 0.01 || beam > 0.01;
      own.uAt.value.set(...at);
      own.uTop.value.set(bed[0] - at[0], 0, bed[2] - at[2]);
      own.uWide.value.set(r, high);
      own.uFog.value.setRGB(...hex(color));
      own.uMuch.value = much;
      own.uBeam.value = beam;
      own.uSecond.value = t;
    },
    hide() {
      mesh.visible = false;
    },
  };
}

/** Grain, dark corners, and colour that has drained out of the picture. */
export function createFilm(root: HTMLElement, canvas: HTMLCanvasElement): { show(t: number, much: number): void; hide(): void } {
  const [size, tile] = [192, document.createElement("canvas")];
  tile.width = tile.height = size;
  const pen = tile.getContext("2d")!;
  const dots = pen.createImageData(size, size);
  for (let i = 0; i < dots.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 230;
    dots.data.set([v, v, v, 255], i);
  }
  pen.putImageData(dots, 0, 0);
  const box = document.createElement("div");
  box.ariaHidden = "true";
  box.style.cssText = "position:fixed;inset:0;overflow:hidden;pointer-events:none;opacity:0";
  const [grain, corners] = [0, 1].map(() => box.appendChild(document.createElement("div"))) as [HTMLDivElement, HTMLDivElement];
  grain.style.cssText = `position:absolute;inset:-${size}px;background:url(${tile.toDataURL()});opacity:.11;mix-blend-mode:overlay;will-change:transform`;
  corners.style.cssText = "position:absolute;inset:0;background:radial-gradient(ellipse 72% 78% at 50% 50%,#0000 38%,#020204b8 88%,#020204ee)";
  root.prepend(box);
  return {
    show(t, much) {
      box.style.opacity = much.toFixed(3);
      canvas.style.filter = much > 0.01 ? `saturate(${(1 - 0.52 * much).toFixed(3)}) contrast(${(1 + 0.14 * much).toFixed(3)}) sepia(${(0.12 * much).toFixed(3)})` : "";
      // Eighteen pictures a second, as an old camera takes them.
      const n = Math.floor(t * 18);
      grain.style.transform = `translate(${(n * 71) % size}px, ${(n * 113) % size}px)`;
    },
    hide() {
      box.style.opacity = "0";
      canvas.style.filter = "";
    },
  };
}
