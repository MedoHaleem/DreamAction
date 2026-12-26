import * as THREE from "three";
import { MIDNIGHT } from "../../../src/arena/waves";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { mix, smooth } from "./scene-cameras";

/**
 * The sky of midnight, painted where the blue night was: great violet curls that come out from behind the clock with every
 * stroke of the bell, until they stand all around. It is as far off as the sky, so only the way one looks matters. One box.
 */

const VIOLET = ["#080516", "#1a1240", "#37266f", "#6b54a8", "#ab99d6"];
const CRIMSON = ["#14040e", "#430a1f", "#8a1428", "#d63a30", "#ff9560"];

export interface Dome {
  /** How far they have come round from behind the clock, 0..1; how far they have turned; how red the clock lights them; how much of them the landing has blown away. */
  much: number;
  turned: number;
  red: number;
  blown: number;
  /** The last two strokes of the bell run over them as rings of light: how far, in half turns from the clock, and how bright. */
  rings: readonly [number, number, number, number];
  /** Everything is darker while it falls, so that it shows. */
  dark: number;
  /** In the held breath the night closes in around the clock, 0..1. */
  closes: number;
}
const { strikes: S, opens, rises, lands, ends } = MIDNIGHT;
/** The night closes in after the eleventh stroke, and the twelfth tears it open. */
export const closesAt = (t: number): number => (t < opens ? smooth(S[10] + 0.08, opens - 0.12, t) : 0);
export function domeAt(t: number): Dome {
  // Each stroke pushes them on; by the sixth they have closed behind whoever looks at the clock.
  const pushed = [0.26, 0.24, 0.18, 0.14, 0.1, 0.08].reduce((sum, far, i) => sum + far * smooth(S[i]! - 0.05, S[i]! + 0.45, t), 0);
  const struck = S.map((when, i) => ({ since: t - when, loud: i === 11 ? 1.2 : 0.62 + 0.03 * i })).filter(({ since }) => since >= 0).slice(-2);
  const ring = (i: number): [number, number] => {
    const one = struck[struck.length - 1 - i];
    return one ? [one.since * 1.15, one.loud * Math.exp(-one.since * 2.6)] : [0, 0];
  };
  const breath = smooth(S[10] + 0.05, S[10] + 0.45, t) * (1 - smooth(opens, opens + 0.1, t));
  const still = Math.max(0, Math.min(t, opens) - S[10]);
  const blown = t < lands ? 0 : smooth(ends - 0.66, ends - 0.05, t);
  return {
    much: blown >= 1 ? 0 : 1.04 * mix(0.27, 1, pushed) * smooth(0.5, S[0], t),
    turned: 0.05 * t - 0.05 * still + 0.16 * Math.max(0, t - opens) ** 1.2,
    red: (0.3 + 0.4 * smooth(S[2], S[9], t)) * (1 - 0.55 * breath) + 0.5 * smooth(opens, opens + 0.12, t) * (1 - 0.5 * smooth(rises, lands, t)),
    blown, rings: [...ring(0), ...ring(1)], dark: 1 - 0.3 * breath - 0.35 * smooth(rises - 0.1, rises + 0.4, t), closes: closesAt(t),
  };
}

const VERTEX = /* glsl */ `
precision highp float;in vec3 position;uniform mat4 uVP;uniform vec3 uEye;out vec3 vD;
void main(){vD=position;gl_Position=uVP*vec4(uEye+position*330.,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;
${NOISE}
in vec3 vD;uniform vec4 uStorm,uRings;uniform float uDark,uCloses,uTime;uniform vec3 uViolet[5],uCrimson[5];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const float CELL=.0185,TURN=6.2831853;
// The sky laid flat: straight up is 0, the horizon is the circle at 1, and what lies below it goes on outside.
vec2 flat_(vec3 D){vec2 m=D.xz/(1.+abs(D.y));float l=length(m);return D.y<0.?m*(2.-l)/max(l,1e-4):m;}
vec3 round_(vec2 q){float r=length(q),l=r>1.?2.-r:r;vec2 m=q*(l/max(r,1e-4));float k=1.+l*l;return vec3(2.*m.x/k,(r>1.?-1.:1.)*(1.-l*l)/k,2.*m.y/k);}
// The nearest whorl of one ring of them: how far off it is in its own size (x), which way it turns (y), and the way to it (zw).
vec4 whorl(vec2 p,float a,float ring,float many,float far,float size){float sector=TURN/many,n=floor(a/sector+.5),k=mod(n,many)+ring*17.;
  float at=n*sector+uStorm.y*(1.-.3*ring)+(h1(vec2(k,2.))-.5)*sector*.45,s=size*(.75+.5*h1(vec2(k,8.)));
  vec2 d=p-(far+size*.7*(h1(vec2(k,5.))-.5))*vec2(sin(at),cos(at));return vec4(length(d)/s,mod(k,2.)*2.-1.,d);}
// The way the paint flows (xy), how light it is (z), and how much of the light of the clock lies on it (w).
vec4 cloud(vec2 p){float r=length(p),b=atan(p.x,p.y);
  vec4 w=whorl(p,b-uStorm.y,0.,9.,.80,.20),o=r<.72?whorl(p,b-uStorm.y*.7,1.,6.,.46,.19):whorl(p,b-uStorm.y*.4,2.,10.,1.17,.19);if(o.x<w.x)w=o;
  vec2 d=normalize(w.zw+1e-5),out_=p/max(r,.01);float in_=1.-smoothstep(.85,1.5,w.x),way=w.y;
  float wave=vn(p*8.+3.)*2.-1.;vec2 f=normalize(mix(vec2(out_.y,-out_.x)+out_*wave*.8,vec2(-d.y,d.x)*way-d*.3,in_)+1e-4);
  float arm=.5+.5*sin(atan(d.y,d.x)*way*2.+log(w.x+.1)*4.6-uTime*.35*way);
  float light=mix(vn(p*vec2(9.)+11.)*.62+.02,arm*(.42+.55*smoothstep(1.3,.15,w.x)),in_);
  // Its round back is lit from where the clock is.
  float back=smoothstep(.6,1.,w.x)*(1.-smoothstep(1.05,1.5,w.x))*smoothstep(-.1,.8,dot(d,normalize(vec2(0.,.86)-p+1e-4)));
  return vec4(f,light+.35*back,back);}
const vec3 CLOCK=vec3(0.,.17,.985);
float away(vec2 p){return acos(clamp(dot(round_(p),CLOCK),-1.,1.))/3.14159;}
float there(vec2 p,float off){float n=vn(p*7.+5.)-.5,comes=smoothstep(.0,.10,uStorm.x*1.22-off-.10-.22*n);
  return comes*(1.-smoothstep(-.12,.10,uStorm.w*1.3-.16-.85*min(length(p),1.2)-.2*n));}
void main(){vec2 q=flat_(normalize(vD));float here=there(q,away(q));if(here<=0.)discard;
  vec2 cell=floor(q/CELL-1.5);float bz=-1.,bh=0.,bk=0.,over=0.;vec4 bf=vec4(0.);vec2 at=q;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 c=cell+vec2(i,j);float z=h1(c+31.7);if(z<=bz)continue;
    vec2 ctr=(c+h2(c))*CELL,d=q-ctr;if(dot(d,d)>4.2*CELL*CELL||h1(c+13.1)>here*1.02)continue;
    vec4 f=cloud(ctr);float t=(h1(c+5.3)-.5)*.35;vec2 F=mat2(cos(t),sin(t),-sin(t),cos(t))*f.xy;
    float u=dot(d,F),v=dot(d,vec2(-F.y,F.x));u+=v*v*.3/CELL;
    float grown=mix(.35,1.,smoothstep(.1,.95,here)),L=grown*CELL*(1.3+.75*h1(c+9.1)),B=grown*CELL*(.38+.17*h1(c+2.9)),e=u*u/(L*L)+v*v/(B*B)-.22;if(e>=1.)continue;
    float br=vn(vec2(u/CELL*1.6,v/CELL*12.)+c*17.);e+=br*.44;if(e>=1.)continue;
    bz=z;bf=f;bk=h1(c+7.7);at=ctr;over=v/B;bh=(.35+.65*br)*(1.-smoothstep(.72,1.,e));}
  // Between two strokes the ground is dark, and never the blue behind it.
  if(bz<0.){if(here<.97)discard;bf=vec4(0.,1.,.12,0.);bk=.5;bh=.1;}
  float off=away(at),x=clamp(bf.z*.9+(bk-.5)*.2,0.,1.);
  vec3 c=mix(uViolet[0],uViolet[1],smoothstep(.03,.28,x));c=mix(c,uViolet[2],smoothstep(.26,.50,x));c=mix(c,uViolet[3],smoothstep(.52,.78,x));c=mix(c,uViolet[4],smoothstep(.84,1.05,x));
  vec3 h=mix(uCrimson[0],uCrimson[1],smoothstep(.03,.25,x));h=mix(h,uCrimson[2],smoothstep(.24,.50,x));h=mix(h,uCrimson[3],smoothstep(.54,.86,x));h=mix(h,uCrimson[4],smoothstep(.92,1.15,x));
  float hot=uStorm.z*(.22+1.0*exp(-off*3.4)+.75*bf.w);c=mix(c,h,smoothstep(bk*.75,bk*.75+.3,hot));
  float bell=uRings.y*exp(-pow((off-uRings.x)*12.,2.))+uRings.w*exp(-pow((off-uRings.z)*12.,2.));
  c=mix(c,mix(uCrimson[2],uCrimson[4],smoothstep(.15,.95,x))*(.22+1.3*x),min(.88,bell*(.45+.8*bk)));
  c*=uDark*(.86+.26*bk+.16*over)*(1.-.93*uCloses*smoothstep(mix(.6,.055,uCloses),mix(.9,.125,uCloses),off+.04*(bk-.5)));
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(-normalize(vD)),1.,bh);}
`;

/** Another scene may have it in its own colours, from dark to pale, and around another place than the clock. */
export interface DomeLook {
  cold?: readonly string[];
  hot?: readonly string[];
  /** The way to its middle, in radians: heading from +z towards +x, and how high over the horizon. */
  heading?: number;
  up?: number;
}
export function createDome(view: TownView, { cold = VIOLET, hot = CRIMSON, heading, up = 0.171 }: DomeLook = {}): { show(dome: Dome | null): void; dispose(): void } {
  const geometry = new THREE.BoxGeometry(2, 2, 2);
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  const paint = (colors: readonly string[]): THREE.Vector3[] => colors.map((color) => new THREE.Vector3(...hex(color)));
  const own = { uStorm: { value: new THREE.Vector4() }, uRings: { value: new THREE.Vector4() }, uDark: { value: 1 }, uCloses: { value: 0 }, uViolet: { value: paint(cold) }, uCrimson: { value: paint(hot) } };
  const [x, y, z] = [Math.sin(heading ?? 0) * Math.cos(up), Math.sin(up), Math.cos(heading ?? 0) * Math.cos(up)];
  const number = (v: number): string => v.toFixed(5);
  const fragment = heading === undefined ? FRAGMENT : FRAGMENT
    .replace("CLOCK=vec3(0.,.17,.985)", `CLOCK=vec3(${number(x)},${number(y)},${number(z)})`)
    .replace("vec2(0.,.86)-p", `vec2(${number(x / (1 + Math.abs(y)))},${number(z / (1 + Math.abs(y)))})-p`);
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: fragment, blending: THREE.NoBlending, side: THREE.BackSide, uniforms: { ...view.shared, ...own } });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  // Behind everything, so nothing of it is worked out that something hides.
  mesh.renderOrder = 2e6;
  view.scene.add(mesh);
  return {
    show(dome) {
      mesh.visible = dome !== null && dome.much > 0;
      if (!dome) return;
      own.uStorm.value.set(dome.much, dome.turned, dome.red, dome.blown);
      own.uRings.value.set(...dome.rings);
      own.uDark.value = dome.dark;
      own.uCloses.value = dome.closes;
    },
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
