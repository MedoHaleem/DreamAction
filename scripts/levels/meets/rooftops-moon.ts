import * as THREE from "three";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { BONES } from "../creatures/cistern-shape";

/**
 * The one picture that is not of this town: the red moon as a long lens sees it, huge, in rings of short strokes, and nothing before
 * it but the edge of the roof, the tower and him. It is laid over all that the place has drawn, and those who count are drawn after it.
 */

const VERTEX = /* glsl */ `
precision highp float;in vec2 corner;uniform mat4 uVP;uniform vec3 uEye,uWay;uniform float uWide;out vec2 vQ;out vec3 vD;
void main(){vec3 side=normalize(cross(uWay,vec3(0.,1.,0.))),up=cross(side,uWay);vQ=corner*REACH;
  vD=uWay+(side*vQ.x+up*vQ.y)*tan(uWide);gl_Position=uVP*vec4(uEye+vD*90.,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec2 vQ;in vec3 vD;uniform vec3 uInk[7],uWay,uEye;uniform float uTime,uOut;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const float CELL=.062;
// Colour of the paint at a place, in half widths of the moon.
vec3 paint(vec2 p,float k){float r=length(p),ring=.5+.5*cos((r-1.)*15.+k*1.6);vec3 c;
  if(r<1.){
    float light=1.-smoothstep(.0,1.05,length(p-vec2(-.22,.16)));
    c=mix(uInk[1],uInk[2],smoothstep(.02,.34,light+(k-.5)*.22));c=mix(c,uInk[3],smoothstep(.30,.72,light+(k-.5)*.3));
    c=mix(c,uInk[1],.75*smoothstep(.55,.78,vn(p*3.1+4.)+(k-.5)*.12));
    float bite=length(p-vec2(.26,-.10));c=mix(c,uInk[4],smoothstep(.94,1.05,bite));c=mix(c,uInk[5],smoothstep(1.10,1.2,bite));
    // Put out: its middle is dark blood, and what is left of it burns along the rim.
    float ring=smoothstep(.60,.80,r+(k-.5)*.10);vec3 fire=mix(uInk[3],uInk[5],smoothstep(.72,1.,r+(k-.5)*.35))*1.35;
    return mix(c,mix(mix(uInk[1]*.55,uInk[2]*.5,k*smoothstep(.1,.6,r)),fire,ring),uOut);}
  float off=r-1.;c=mix(uInk[2],uInk[6],smoothstep(.0,.5,off+(k-.5)*.25));c=mix(c,uInk[0],smoothstep(.45,1.3,off+(k-.5)*.4));
  return mix(c*.55,c*1.15,ring)+uInk[3]*.7*uOut*exp(-off*7.);}
void main(){gl_FragDepth=.99999;float over=uEye.y+vD.y/vD.z*(163.4-uEye.z)-4.9;
  // The roof itself is ink, with a little of the fire along its edge.
  if(over<.05*vn(vec2(vD.x/vD.z*160.,3.))){o0=vec4(vec3(1.1,.16,.04)*smoothstep(-.10,-.02,over)*smoothstep(1.7,.2,length(vec2(vQ.x,vQ.y+1.)))+vec3(.02,.02,.05),1.);o1=vec4(.5,.5,1.,.3);return;}
  vec2 q=vQ,cell=floor(q/CELL-1.5);
  float bz=-1.,bh=0.,bk=0.,rise=0.;vec2 at=q;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 c=cell+vec2(i,j);float z=h1(c+31.7);if(z<=bz)continue;
    vec2 ctr=(c+h2(c))*CELL,d=q-ctr;float r=length(ctr);
    float t=(h1(c+5.3)-.5)*.3;vec2 F=vec2(-ctr.y,ctr.x)/max(r,.01);F=mat2(cos(t),sin(t),-sin(t),cos(t))*F;
    float u=dot(d,F),v=dot(d,vec2(-F.y,F.x));v+=u*u*.5/max(r,.15);
    float L=CELL*(1.35+.8*h1(c+9.1)),B=CELL*(.36+.2*h1(c+2.9)),e=u*u/(L*L)+v*v/(B*B)-.2;if(e>=1.)continue;
    float br=vn(vec2(u/CELL*1.6,v/CELL*12.)+c*17.);e+=br*.42;if(e>=1.)continue;
    bz=z;bk=h1(c+7.7);at=ctr;rise=v/B;bh=(.35+.65*br)*(1.-smoothstep(.72,1.,e));}
  if(bz<0.){bk=.35;bh=.1;}
  vec3 c=paint(at,bk)*(.82+.3*bk+.14*rise);
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(-uWay),1.,bh);}
`;
const INK = ["#150a34", "#7a0a16", "#c8180f", "#ff5a24", "#ff8a3a", "#ffd58a", "#7d1650"];

export interface Moon {
  /** The way to it, and half its width, in radians. */
  heading: number;
  up: number;
  wide: number;
  /** How far it has been put out, 0..1. */
  out: number;
}
export function hangMoon(view: TownView): { show(moon: Moon | null): void } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const own = { uWay: { value: new THREE.Vector3(0, 0, 1) }, uWide: { value: 0.1 }, uOut: { value: 0 }, uInk: { value: INK.map((color) => new THREE.Vector3(...hex(color))) } };
  const reach = (text: string): string => text.replaceAll("REACH", "5.");
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: reach(VERTEX), fragmentShader: reach(FRAGMENT), blending: THREE.NoBlending, side: THREE.DoubleSide, depthFunc: THREE.AlwaysDepth, uniforms: { ...view.shared, ...own } }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  // After the town, whose blocks are ordered by how far off they are.
  mesh.renderOrder = 2e5;
  view.scene.add(mesh);
  // The darkest paint of the town is a deep blue. Here it is black: a little is taken from everything, and nothing goes below none.
  const inks = ([[THREE.ReverseSubtractEquation, ".022,.026,.060"], [THREE.MaxEquation, ".001,.001,.002"]] as const).map(([blendEquation, color], i) => {
    const ink = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: "in vec2 corner;void main(){gl_Position=vec4(corner,0.,1.);}", side: THREE.DoubleSide, depthTest: false, depthWrite: false,
      fragmentShader: `precision highp float;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){o0=vec4(${color},0.);o1=vec4(0.);}`,
      blending: THREE.CustomBlending, blendEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: false,
    }));
    ink.frustumCulled = false;
    ink.visible = false;
    ink.renderOrder = 4e5 + i;
    view.scene.add(ink);
    return ink;
  });
  // He, the tower with its eye, and the water.
  const isActor = (thing: THREE.Object3D): thing is THREE.Mesh => {
    if (!(thing instanceof THREE.Mesh) || !(thing.material instanceof THREE.RawShaderMaterial)) return false;
    const { uLegs, uLid, tBones } = thing.material.uniforms;
    const { attributes } = thing.geometry as THREE.BufferGeometry;
    return Boolean(uLegs ?? uLid ?? attributes.d0 ?? attributes.s0) || (tBones?.value as THREE.DataTexture | undefined)?.image.width === BONES.length * 3;
  };
  /** Drawn later, and with a line round it that is as thin through the long lens as it is through any other. */
  const inked = (one: THREE.Mesh, later: number, line: number): void => {
    one.renderOrder += later;
    const { uContour } = (one.material as THREE.RawShaderMaterial).uniforms;
    if (uContour) uContour.value *= line;
  };
  let actors: THREE.Mesh[] | null = null;
  return {
    show(moon) {
      if (moon && !actors) for (const one of (actors = view.scene.children.filter(isActor))) inked(one, 3e5, 0.34);
      if (!moon && actors) {
        for (const one of actors) inked(one, -3e5, 1 / 0.34);
        actors = null;
      }
      for (const one of [mesh, ...inks]) one.visible = moon !== null;
      if (!moon) return;
      const flat = Math.cos(moon.up);
      own.uWay.value.set(Math.sin(moon.heading) * flat, Math.sin(moon.up), Math.cos(moon.heading) * flat);
      own.uWide.value = moon.wide;
      own.uOut.value = moon.out;
    },
  };
}
