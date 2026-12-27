import * as THREE from "three";
import { DOCK, SCOW } from "../../../src/levels/places/bridge-dock";
import { STAIR_UP } from "../../../src/levels/places/bridge-sluices";
import { STAIR_DOWN } from "../../../src/levels/places/bridge-tram";
import { HUB, WATER, WAVES } from "../../../src/levels/places/bridge-plan";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { LIGHT, NOISE, SKY, TILE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";

/**
 * The river in the storm, as far as one can see, and the wave that comes over the deck. Its strokes drift with the stream; each
 * takes one colour, from how high the water stands under it, how it is torn by foam, and what it mirrors.
 */

const vec = (color: string): string => `vec3(${hex(color).map((v) => v.toFixed(4)).join()})`;
const num = (v: number): string => v.toFixed(3);
/** What stands in the water has foam round it: so many places, the last of which move. */
export const FOAMS = 48;
const LEES = 9;

/** The dock with its walls. No water is drawn inside of it, and none runs high beside it. */
const DOCK_AT = `vec2(${num((DOCK.x0 + DOCK.x1) / 2)},${num((DOCK.z0 + DOCK.z1) / 2)}),vec2(${num((DOCK.x1 - DOCK.x0) / 2 + 0.3)},${num((DOCK.z1 - DOCK.z0) / 2 + 0.3)})`;

/** The two stairs that lead down below the river, as far as they are open above. */
const shaft = (x0: number, x1: number, z0: number, z1: number): string => `(abs(vP.x-${num((x0 + x1) / 2)})<${num((x1 - x0) / 2 + 0.15)}&&abs(vP.z-${num((z0 + z1) / 2)})<${num((z1 - z0) / 2)})`;
const SHAFTS = `${shaft(STAIR_DOWN.x0, STAIR_DOWN.x1, STAIR_DOWN.z0, 132.4)}||${shaft(STAIR_UP.x0, 35, STAIR_UP.z0, STAIR_UP.z1)}`;
const SWELL = /* glsl */ `
uniform float uTime;uniform vec4 uSurge,uDrawn;uniform vec2 uRise;
float wv(vec2 p,vec2 d,float k,float w,float sharp){return pow(.5+.5*sin(dot(p,d)*k+uTime*w),sharp);}
float away(vec2 p,vec2 c,vec2 h){vec2 d=max(abs(p-c)-h,0.);return length(d);}
float calm(vec2 p){float d=min(away(p,vec2(0.,50.),vec2(7.,66.)),away(p,vec2(48.,${num(HUB.z)}),vec2(52.,7.5)));
  float a=mix(.46,1.15,smoothstep(2.,24.,d));
  a=min(a,mix(.34,1.15,smoothstep(1.,14.,away(p,vec2(72.,${num(HUB.z)}),vec2(22.,7.)))));
  a=min(a,mix(.3,1.15,smoothstep(1.,14.,away(p,${DOCK_AT}))));
  // The scow lies low: no wave runs over its planks.
  a=min(a,mix(.05,1.15,smoothstep(.4,8.,away(p,vec2(${num(SCOW.x)},${num(SCOW.z)}),vec2(${num(SCOW.hw)},${num(SCOW.hd)})))));
  // In the crook, behind the bridge, it is quieter: over the mud hardly a ripple goes.
  a=min(a,mix(.13,1.15,smoothstep(1.,20.,away(p,vec2(35.,14.),vec2(29.,28.)))));
  a=min(a,mix(.26,1.15,smoothstep(1.,16.,away(p,vec2(34.,52.),vec2(24.,24.)))));
  return min(a,mix(.05,1.15,smoothstep(.2,9.,away(p,vec2(37.5,${num(HUB.z)}),vec2(12.5,5.)))));}
float swell(vec2 p){vec2 q=p+1.7*vec2(vn(p*.13+uTime*.05),vn(p.yx*.15-uTime*.06));
  return .95*wv(q,vec2(.97,-.24),.36,1.05,2.2)+.55*wv(q,vec2(.62,.78),.62,1.35,1.7)+.32*wv(q,vec2(.88,-.47),1.35,2.1,1.5)-.72;}
/** The river draws back from the left rail and stands up behind, before it comes. */
float surge(vec2 p){float on=smoothstep(28.,38.,p.y)*smoothstep(80.,70.,p.y);if(uSurge.y+uSurge.z<=0.||on<=0.)return 0.;
  float x=p.x-uSurge.x-1.1*sin(p.y*.35);
  return on*(uSurge.y*exp(-x*x/(x<0.?1.6:9.))-uSurge.z*smoothstep(uSurge.x,uSurge.x-3.,p.x)*smoothstep(1.,5.,p.x));}
/** In a scene all of it draws back towards -z, as before a great wave: metres it has sunk, how far that has come, how much more it heaves. */
float edge(vec2 p){return p.y-uDrawn.y+1.9*sin(p.x*.19)+.8*sin(p.x*.57+1.);}
/** Between the steamer and the lighthouse the river goes out and bares its bed; what has gone stands at its far side. */
float bared(vec2 p){return uRise.y*smoothstep(3.6,.4,away(p,vec2(58.6,20.),vec2(7.4,18.4))+.5*sin(p.y*.9)*sin(p.x*.7));}
float heap(vec2 p){return uRise.y*exp(-pow((p.x-73.5)/2.6,2.))*smoothstep(-4.,5.,p.y)*smoothstep(44.,34.,p.y);}
float water(vec2 p){float b=bared(p);return ((swell(p)*calm(p)+surge(p))*(1.+uDrawn.z))*(1.-.9*b)-1.75*b+(1.7+.5*sin(p.y*.8+uTime*2.))*heap(p)+uRise.x-uDrawn.x*smoothstep(-6.,3.,edge(p));}
`;
const VERTEX = /* glsl */ `
precision highp float;
${NOISE}${SWELL}
in vec3 position;uniform mat4 uVP;uniform vec3 uEye;out vec3 vP;out float vU;
void main(){vec2 p=floor(uEye.xz)+position.xz;vP=vec3(p.x,${num(WATER)}+water(p),p.y);vU=0.;gl_Position=uVP*vec4(vP,1.);}
`;
/** `position.x` runs along its section, from its foot over the lip and down its back to the rail it came over; `position.z` along the bridge. */
const BREAKER_VERTEX = /* glsl */ `
precision highp float;
${NOISE}${SWELL}
in vec3 position;uniform mat4 uVP;uniform vec4 uBreak,uLee[${LEES}];out vec3 vP;out float vU;
float shelter(vec2 p){float k=1.;for(int i=0;i<${LEES};i++){vec4 c=uLee[i];if(c.z<=0.)continue;
  k*=1.-.94*smoothstep(c.w+.25,c.w-.25,abs(p.y-c.y))*smoothstep(c.x+c.z+.3,c.x+c.z-.5,p.x)*smoothstep(c.x-c.z-${num(WAVES.lee + 0.6)},c.x-c.z-${num(WAVES.lee)},p.x);}return k;}
void main(){float u=position.x,z=mix(${num(WAVES.from - 0.6)},${num(WAVES.to)},position.z);
  float ragged=vn(vec2(z*.55,uBreak.w*2.)),front=uBreak.x+(ragged-.5)*1.5+.35*sin(z*1.7+uBreak.w*6.);
  float high=uBreak.y*(.58+.7*vn(vec2(z*.8+9.,uBreak.w*3.))+.26*vn(vec2(z*3.3,uBreak.w*7.)))*smoothstep(0.,.05,position.z)*smoothstep(1.,.95,position.z);
  float k=min(u/.62,1.),x,y;
  if(k<.25){float a=k/.25;x=mix(.12,-.55,a*a);y=mix(0.,.82,a);}
  else if(k<.45){float a=(k-.25)/.2;x=mix(-.55,.12,a);y=.82+.18*sin(a*1.6);}
  else{float a=(k-.45)/.55;x=mix(.12,2.5,a);y=mix(1.,.05,smoothstep(0.,1.,a));}
  float keep=shelter(vec2(front+x*high,z));high*=keep;x=front+x*mix(.4,1.,uBreak.y);y=y*high;
  // Its foot runs ahead in tongues.
  x-=(.2+.45*high)*smoothstep(.3,.75,vn(vec2(z*1.9,uBreak.w*5.)))*(1.-smoothstep(0.,.22,k))*.9;
  if(u>.62)x=mix(x,${num(WAVES.half + 0.35)},(u-.62)/.38);
  x=clamp(x,${num(-WAVES.half - 0.5)},${num(WAVES.half + 0.35)});
  vP=vec3(x,.03+y+.03*vn(vec2(x,z)*2.),z);vU=u;gl_Position=uVP*vec4(vP,1.);}
`;
const fragment = (breaks: boolean): string => /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${SKY.replace("uniform float uTime;", "")}${SWELL}
in vec3 vP;in float vU;uniform sampler2D tGround;uniform float uStroke;uniform vec4 uFoam[${FOAMS}];${breaks ? "uniform vec4 uBreak;" : ""}
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const vec2 DRIFT=vec2(-.75,.28);
void main(){if(away(vP.xz,${DOCK_AT})<=0.||${SHAFTS})discard;float dist=length(vP-uEye);vec3 V=(vP-uEye)/dist;
  float slope=sqrt(clamp(abs(V.y),.1,1.));vec2 go=${breaks ? "vec2(uBreak.x*1.1,0.)" : "DRIFT*uTime"};
  ${breaks ? `// On its steep front the strokes hang from the lip.
  bool front=vU<.26&&uBreak.y>.06;vec2 q=front?vec2(vP.z,vP.y*1.3+uTime*.9):vP.xz-go;
  Stroke s=strokeAt(tGround,q,uStroke*dist*(front?.8:.95/slope),3.);
  vec2 c=front?vP.xz:s.centre+go,hung=s.centre;if(length(c-vP.xz)>dist*.2+3.)c=vP.xz;` : `Stroke s=strokeAt(tGround,vP.xz-go,uStroke*dist*.95/slope,3.);
  vec2 c=s.centre+go;if(length(c-vP.xz)>dist*.2+3.)c=vP.xz;`}
  float a=calm(c),h=${breaks ? "vP.y" : "water(c)"},e=.35+dist*.012;
  vec3 N=${breaks ? "normalize(vec3(-.55+vU,.8,.2))" : "normalize(vec3(water(c)-water(c+vec2(e,0.)),e,water(c)-water(c+vec2(0.,e))))"};
  float level=clamp(h/max(a,.25)*.62+.45,0.,1.);
  // Long torn bands that lie across the wind, bent by whirls.
  vec2 w=c*vec2(.34,.2)+1.5*vec2(vn(c*.17+uTime*.04),vn(c.yx*.19-uTime*.05));
  float n=vn(w*2.1+vec2(uTime*.10,0.)),m=vn(w*5.3-vec2(uTime*.16,3.)),band=1.-abs(2.*n-1.);
  float curl=0.;
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec2 id=floor(c/9.-.5)+vec2(i,j),r2=h2(id+4.);if(h1(id+8.)<.42)continue;
    vec2 d=c-(id+.25+.5*r2)*9.;float r=length(d),big=1.5+1.5*r2.x;
    curl=max(curl,smoothstep(.45,.95,.5+.5*sin(r*5.2/big*1.6-atan(d.y,d.x)+uTime*.9))*exp(-r*r/(big*big)));}
  vec3 col=mix(${vec("#061e25")},${vec("#0d383d")},smoothstep(.05,.6,level));
  col=mix(col,${vec("#1b565a")},smoothstep(.45,.95,level+.35*(m-.5)));
  col=mix(col,${vec("#4a9086")},smoothstep(.70,.95,band)*smoothstep(.25,.75,level)*.8);
  col=mix(col,${vec("#3a827c")},curl*.55);
  float foam=smoothstep(.86,.985,band)*smoothstep(.5,.95,level+.25*m)*.9+smoothstep(.84,1.,level)*smoothstep(.45,.75,m)*.8+curl*curl*.35*smoothstep(.3,.7,m);
  float near=9.,drowned=0.;for(int i=0;i<${FOAMS};i++){vec4 f=uFoam[i];if(f.z<=0.)continue;float d=away(c,f.xy,f.zw);near=min(near,d);}
  if(uDrawn.x>0.)foam+=smoothstep(2.4,.2,abs(edge(c)+3.4+5.*(n-.5)))*smoothstep(.35,.75,m+.2*band)*min(uDrawn.x,1.);
  foam+=smoothstep(1.7+.9*m,.1,near+.9*(n-.5))*smoothstep(.28,.74,m*.75+.3*band)*1.05;
  ${breaks ? `bool lies=vU>.62||uBreak.y<.06;
  if(lies){
    // What it leaves: lace of foam on thin water, with holes in which the deck shows, and nowhere a straight edge.
    vec2 l=c+.5*vec2(vn(c*.9+uTime*.3),vn(c.yx*.9-uTime*.25));float v1=vn(l*1.15),v2=vn(l*2.7+7.),open=vn(c*.55+3.),left=uBreak.z;
    float rim=min(min(c.y-${num(WAVES.from - 0.6)},${num(WAVES.to)}-c.y)*.8,(${num(WAVES.half + 0.2)}-abs(c.x))*2.2);
    foam=max(1.-smoothstep(.02,.13,abs(v1-.5)),.75*(1.-smoothstep(.02,.12,abs(v2-.5))))*smoothstep(.12,.5,left);
    foam=max(foam,.9*smoothstep(3.2,.6,c.x-uBreak.x)*smoothstep(.3,.6,m)*step(.06,uBreak.y));
    if(rim<1.5*n+.6*m||(foam<.45&&open>mix(.12,.60,left))||m*.7+n*.4>left*1.15)discard;
    col=mix(${vec("#12383f")},${vec("#2f7f7d")},smoothstep(.3,.8,open+.3*(m-.5)));
  }else if(front){
    // Dark and hollow below, green where light comes through under the lip, and torn white at the lip and at the foot.
    float up=clamp(vU/.26,0.,1.),run=vn(vec2(hung.x*2.6,hung.y*.55)),thin=vn(vec2(hung.x*6.,hung.y*1.3+4.));
    col=mix(${vec("#0b3038")},${vec("#1f6d70")},smoothstep(.1,.6,up));col=mix(col,${vec("#5fc0a6")},smoothstep(.45,.85,up+.25*(run-.5)));
    foam=max(smoothstep(.74,.98,up+.45*(run-.5)),smoothstep(.62,.80,run)*smoothstep(.2,.6,up)*.8);
    foam=max(foam,smoothstep(.30,.04,up+.3*(thin-.5)));foam=max(foam,.7*smoothstep(.68,.8,thin));
    // Its foot is torn, not cut.
    if(up<.42&&vn(vP.xz*2.6+uTime)*.6+vn(vP.xz*7.)*.4>.30+up*1.5)discard;
  }else{foam=mix(.06,1.,smoothstep(.44,.72,m*.75+.35*n+.22*(vU-.3)));foam=max(foam,smoothstep(.40,.27,vU+.12*(n-.5))*smoothstep(.22,.5,m));col=mix(col,${vec("#2d8580")},.6);}` : `
  // The drowned deck shows through: planks, and the line that led along it.
  float deep=away(c,vec2(37.6,${num(HUB.z)}),vec2(10.4,4.9));if(deep<=0.){vec2 r=c+.12*vec2(sin(c.y*3.+uTime*1.4),sin(c.x*2.3-uTime*1.2));
    vec3 under=mix(${vec("#0a2329")},${vec("#163a3d")},.6*h1(vec2(floor(r.x/1.1),4.))+.4*n)*(.6+.4*smoothstep(.02,.12,.5-abs(fract(r.x/1.1)-.5)));
    under=mix(under,${vec("#7d9a80")},.7*step(abs(r.y-${num(HUB.z)}),.15)*step(fract(r.x/3.),.55));
    drowned=1.;float rim=min(4.9-abs(c.y-${num(HUB.z)}),10.4-abs(c.x-37.6));
    col=mix(col,under+${vec("#082124")}*m,.9*smoothstep(0.,.5,rim));foam=foam*.34+.8*smoothstep(.965,.995,band)*smoothstep(.5,.62,m)+.9*smoothstep(.46,.1,near+.4*(n-.5))*smoothstep(.34,.6,m*.8+.3*band);}`}
  foam*=1.-uDrawn.w;
  // What it mirrors: the sky along flat water, never its darkest strokes.
  vec3 R=reflect(V,N);R.y=abs(R.y)+.04;float mirror=pow(1.-clamp(dot(-V,N),0.,1.),3.);
  vec3 sky=textureLod(tSky,skyUv(skyAt(normalize(R))),0.).rgb;
  vec3 light=uBelowWater*(.75+.5*max(N.y,0.))+.55*max(dot(N,normalize(vec3(.45,.7,.35))),0.);
  col=mix(col,mix(${vec("#d3ece0")},${vec("#a9cdc2")},drowned),clamp(foam,0.,1.));
  vec3 lit=col*light*(1.-.34*drowned)+lamps(mix(col,vec3(.35),.35*(1.-.8*drowned)),N,vP,.55)*(.9-.72*drowned);
  lit=mix(lit,sky*.8,(.42-.33*drowned)*mirror*(1.-clamp(foam,0.,1.)));
  vec3 k=h3(s.rnd)-.5;float L=lum(lit);lit*=1.+(s.rnd-.5)*.55;lit+=k*vec3(.18,.24,.30)*(.01+.45*L);
  o0=vec4(squash(distant(max(lit,0.),vP)),1.);o1=vec4(octE(N),1.,s.height);}
`;

export interface River {
  /** Foam round something that moves: one of the last eight places. Without a size there is none. */
  foam(which: number, x: number, z: number, hw: number, hd: number): void;
  /** The heap of water left of the deck: where, how high, and how far the river has gone back before it. */
  surge(x: number, high: number, back: number): void;
  /** Draws the whole river back; (0, 0, 0, 0) is its usual place. */
  draws(low: number, front: number, swell: number, still: number): void;
  /** The whole river higher by so many metres, and how far it has gone out between the steamer and the lighthouse, 0 to 1. */
  rise(flood: number, bared: number): void;
  /** The wave on the deck: its front, its height, and how much of its film still lies there, 0 to 1. `t` lets it change. */
  breaker(front: number, high: number, film: number, t: number): void;
  /** Where a wave cannot come. */
  lees(all: readonly { x: number; z: number; hw: number; hd: number }[]): void;
  /** How high the water stands somewhere, as it is drawn. */
  at(x: number, z: number, time: number): number;
}
export const MOVING_FOAM = FOAMS - 8;

export function createRiver(view: TownView, still: readonly (readonly [x: number, z: number, hw: number, hd: number])[]): River {
  if (still.length > MOVING_FOAM) throw new Error("Too many places with foam");
  const own = {
    uFoam: { value: Array.from({ length: FOAMS }, (_, i) => new THREE.Vector4(...(still[i] ?? [0, 0, -1, -1]))) },
    uSurge: { value: new THREE.Vector4(16, 0, 0, 0) }, uDrawn: { value: new THREE.Vector4() }, uRise: { value: new THREE.Vector2() }, uBreak: { value: new THREE.Vector4(WAVES.half, 0, 0, 0) },
    uLee: { value: Array.from({ length: LEES }, () => new THREE.Vector4(0, 0, -1, -1)) }, uBelowWater: { value: new THREE.Vector3(0.62, 0.72, 0.7) },
  };
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string): THREE.Mesh => {
    const shader = fragmentShader.replace("const vec2 DRIFT", "uniform vec3 uBelowWater;\nconst vec2 DRIFT");
    const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader: shader, uniforms: { ...view.shared, ...own }, side: THREE.DoubleSide, blending: THREE.NoBlending }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 1e6;
    view.scene.add(mesh);
    return mesh;
  };
  const grid = (columns: number, rows: number, at: (i: number, j: number) => Vec3, closed: boolean): THREE.BufferGeometry => {
    const geometry = new THREE.BufferGeometry();
    const points: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) points.push(...at(i, j));
    const wide = columns + 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      const [a, b, c, d] = [j * wide + i, j * wide + i + 1, (j + 1) * wide + i + 1, (j + 1) * wide + i];
      index.push(a, b, c, a, c, d);
    }
    if (closed) geometry.name = "round";
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    geometry.setIndex(index);
    return geometry;
  };
  const far = (j: number): number => (j <= 44 ? j * 0.6 : 26.4 * 1.105 ** (j - 44));
  add(grid(112, 76, (i, j) => [Math.sin((i / 112) * Math.PI * 2) * far(j), 0, Math.cos((i / 112) * Math.PI * 2) * far(j)], true), VERTEX, fragment(false));
  const breaker = add(grid(34, 210, (i, j) => [i / 34, 0, j / 210], false), BREAKER_VERTEX, fragment(true));
  const wave = (x: number, z: number, dx: number, dz: number, k: number, w: number, sharp: number, time: number): number => (0.5 + 0.5 * Math.sin((x * dx + z * dz) * k + time * w)) ** sharp;
  return {
    foam: (which, x, z, hw, hd) => void own.uFoam.value[MOVING_FOAM + which]!.set(x, z, hw, hd),
    surge: (x, high, back) => void own.uSurge.value.set(x, high, back, 0),
    draws: (low, front, swell, still) => void own.uDrawn.value.set(low, front, swell, still),
    rise: (flood, bared) => void own.uRise.value.set(flood, bared),
    breaker(front, high, film, t) {
      own.uBreak.value.set(front, high, film, t);
      breaker.visible = high > 0.02 || film > 0.02;
    },
    lees: (all) => own.uLee.value.forEach((one, i) => {
      const lee = all[i];
      if (lee) one.set(lee.x, lee.z, lee.hw, lee.hd);
      else one.set(0, 0, -1, -1);
    }),
    // Near enough for foam and splashes: without the bend that the noise gives it.
    at: (x, z, time) => WATER + own.uRise.value.x + 0.46 * (0.95 * wave(x + 0.85, z + 0.85, 0.97, -0.24, 0.36, 1.05, 2.2, time) + 0.55 * wave(x + 0.85, z + 0.85, 0.62, 0.78, 0.62, 1.35, 1.7, time) - 0.6),
  };
}
