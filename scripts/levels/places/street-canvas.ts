import * as THREE from "three";
import { ALLEY, DOGS, type Frame, PAILS, PAVING, put, ROUND, STAIR, STEPS, STOOP, STREET, STROKES, TERRACE, TERRACE_LONG, YARD, YARD_ENDS } from "../../../src/levels/places/street-plan";
import { SCHOOL } from "../../../src/levels/places/street-school-plan";
import { HOUSE, WEST } from "../../../src/levels/places/street-west-plan";
import { LEADS, SOLE_R, SOLES } from "../../../src/levels/places/street-yard";
import type { Pose } from "../../../src/levels/world";
import { STRIDE, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { AIR, BREEZE, HALO_FRAGMENT, HALO_VERTEX, LIGHT, NOISE, SIGN_FRAGMENT, SIGN_VERTEX, TOWN_FRAGMENT, TOWN_VERTEX } from "../../../src/ui/campaign/town/shaders";
import { drawSigns } from "../../../src/ui/campaign/town/signs";
import type { Halo, Sign } from "../../../src/ui/campaign/town/kit";
import type { TownView } from "../../../src/ui/campaign/town/view";

/**
 * The bare canvas, and how the street comes out of it and goes back into it. Every surface asks the same question, `inkOf`:
 * is this place painted? If not, it is white cloth with a pencil drawing on it. The edges are the ends of brush strokes.
 */

/** What the canvas is told in every picture. */
export interface Canvas {
  readonly uniforms: Record<string, THREE.IUniform>;
  /** The edge that follows him, and the one up to which the street is drawn. */
  front(at: Pose): void;
  /** The same behind the houses, where the white follows a way of its own; and the edge that the sky ends at. */
  west(at: Pose): void;
  sky(at: Pose | null): void;
  ahead(at: Pose): void;
}

const pose = ({ x, z, turn }: { x: number; z: number; turn: number }): THREE.Vector4 => new THREE.Vector4(x, z, Math.sin(turn), Math.cos(turn));

export function canvasOf(view: TownView): Canvas {
  const band = put(STREET, 0, 77);
  const uniforms: Canvas["uniforms"] = {
    uFront: { value: pose({ x: 0, z: -60, turn: 0 }) }, uAhead: { value: pose({ x: 0, z: 900, turn: 0 }) },
    uBand: { value: pose({ ...band, turn: STREET.turn }) }, uTerrace: { value: pose(TERRACE) }, uRound: { value: new THREE.Vector2(ROUND.x, ROUND.z) },
    /** Slabs that are back, and how far each stroke of the first metres is laid. */
    uSlabs: { value: new THREE.Vector4(0, 0, 0, 0) }, uStrokes: { value: STROKES.map(() => 0) },
    /** How far the white stands off on the terrace, on the round square, how much of that is painted, and how hot its edge is. */
    uClose: { value: new THREE.Vector4(60, 13.4, 0, 0) },
    /** How far the white runs ahead of itself along the house fronts, and how much of the world around the last square is gone. */
    uRun: { value: 0 }, uEnd: { value: 0 },
    /** From how far along the yard the white of the terrace is seen: from its back wall, until he has left it. */
    uYardEnds: { value: YARD_ENDS },
    /** The front behind the houses. What lies there and in the school is left alone by the town's own once `uApart` is 1. */
    uWest: { value: pose({ x: 0, z: -60, turn: 0 }) }, uSky: { value: pose({ x: 0, z: -60, turn: 0 }) }, uApart: { value: 0 },
    /** How much is bare of the small square (all of it, up its fronts), of the yard, and of the plan of the house. */
    uBares: { value: new THREE.Vector3(0, 0, 0) },
    /** The leads that are the ground of the bare yard: from, to; and how many soles are drawn. */
    uLeads: { value: Array.from({ length: DOGS.length }, () => new THREE.Vector4(0, 0, 0, 0)) }, uSoles: { value: 0 },
    uSplats: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    /** Ground that a bucket has given back while the white closes: where, how wide, and which paint. */
    uIslands: { value: Array.from({ length: PAILS.length }, () => new THREE.Vector4(0, 0, 0, 0)) },
    /** How much of the sky is painted. */
    uSkyInk: { value: 1 },
    uGone: { value: 0 }, uGoneAt: { value: new THREE.Vector4(0, 0, 1, 1) },
    /** Only as he meets the boss: the place into which all paint runs, and how far around it some is left on the ground and on the walls; the last is 0 when it does not count. */
    uDrain: { value: new THREE.Vector4(0, 0, 99, 0) },
    /** And how far the pencil is rubbed out as well, until there is nothing but white: 1. */
    uVoid: { value: 0 },
    /** How many edges there are, and 1: told and not written into the shader, or Windows writes out every turn of its loops, which takes seconds. */
    uMany: { value: new THREE.Vector2(16, 1) },
  };
  for (const [name, uniform] of Object.entries(uniforms)) view.shared[name] = uniform;
  const move = (name: string) => ({ x, z, turn }: Pose): void => void (uniforms[name]!.value as THREE.Vector4).set(x, z, Math.sin(turn), Math.cos(turn));
  return { uniforms, front: move("uFront"), ahead: move("uAhead"), west: move("uWest"), sky: (at) => (at ? move("uSky")(at) : void (uniforms.uSky!.value as THREE.Vector4).set(0, 0, 0, 0)) };
}

const f = (value: number): string => value.toFixed(3);
const frameOf = ({ x, z, turn }: Frame): string => [x, z, Math.sin(turn), Math.cos(turn)].map(f).join(",");
/** `gHot` is how far a place lies from the nearest edge that hurts; it holds after a call of `inkOf`. */
export const INK = /* glsl */ `
uniform vec4 uIslands[${PAILS.length}];uniform vec4 uFront,uAhead,uBand,uTerrace,uSlabs,uClose,uDrain;uniform float uVoid;uniform vec2 uRound;uniform vec4 uWest,uLeads[${DOGS.length}];uniform vec3 uBares;uniform float uApart,uSoles;uniform vec2 uMany;
const vec2 SOLES[${SOLES.length}]=vec2[${SOLES.length}](${SOLES.map(({ x, z }) => `vec2(${f(x)},${f(z)})`).join(",")});uniform float uRun,uEnd,uYardEnds,uStrokes[${STROKES.length}];
const float AT[${STROKES.length}]=float[${STROKES.length}](${STROKES.map(({ side }) => f(side)).join(",")});
float gHot=99.;
vec2 seen(vec4 f,vec2 p){vec2 d=p-f.xy;return vec2(d.x*f.w-d.y*f.z,d.x*f.z+d.y*f.w);}
// Where the strokes of a brush end: each lane a little further or less far, with the marks of its bristles.
float strokes(float across,float along,float seed){
  float a=across*1.55+seed*5.3+.35*sin(along*.5+seed),lane=floor(a),e=abs(fract(a)-.5)*2.;
  return (h1(vec2(lane,seed))-.5)*1.7-e*e*e*e*.5+(vn(vec2(across*21.+seed,along*.6))-.5)*.8;}
float edge(float to,float across,float along,float seed,float rough){
  if(to>3.*rough)return to;if(to<-3.*rough)return to;
  float m=to+strokes(across/rough,along,seed)*rough;
  return min(m,.30+m*.62/rough-vn(vec2(across*31.+seed*3.,along*1.3)));} // a dry brush leaves streaks bare
// A shader is compiled with every call written out, and noise is long: thirty edges took Windows ten seconds. So the edges are only
// noted down, each under its number, and their strokes are drawn in one place. One that is not asked for is far away: 99.
float T[16];vec4 W[16];
void ask(int k,float to,float across,float along,float seed,float rough){T[k]=to;W[k]=vec4(across,along,seed,rough);}
void none(){for(int i=0;i<int(uMany.x);i++){T[i]=99.;W[i]=vec4(0.);}}
void brush(){for(int i=0;i<int(uMany.x);i++){vec4 w=W[i];if(abs(T[i])<=3.*w.w)T[i]=edge(T[i],w.x,w.y,w.z,w.w);}}
// The stoop in the yard and the stair in the alley are ground as well, though they lie higher than the rest.
bool raised(vec3 P){if(P.y>1.95)return false;vec2 a=seen(vec4(${[YARD.x, YARD.z, Math.sin(YARD.turn), Math.cos(YARD.turn)].map(f).join(",")}),P.xz);
  if(a.x>${f(STOOP.inner - 0.1)}&&a.x<${f(STOOP.outer + 0.1)}&&a.y>${f(STEPS[0]!.from - 0.1)}&&a.y<${f(STEPS.at(-1)!.to + 0.1)})return true;
  a=seen(vec4(${[ALLEY.x, ALLEY.z, Math.sin(ALLEY.turn), Math.cos(ALLEY.turn)].map(f).join(",")}),P.xz);return a.x>${f(STAIR.drop - 0.1)}&&a.x<${f(STAIR.outer + 0.2)}&&a.y>7.9&&a.y<${f(STAIR.ends + 0.1)};}
const vec4 WESTF=vec4(${frameOf(WEST)}),SCHOOLF=vec4(${frameOf(SCHOOL)}),STREETF=vec4(${frameOf(STREET)}),YARDF=vec4(${frameOf(YARD)});
// How deep a place lies within a rectangle that somebody wipes from its near end on, or paints again: above 0 it is bare.
float wiped(vec2 a,vec4 box,float share){return min(min(min(a.x-box.x,box.y-a.x),min(a.y-box.z,box.w-a.y)),share*(box.w-box.z+5.)-2.5-(a.y-box.z));}
// In the scene with the boss everything runs out towards him.
void drainInk(vec3 P,bool flat_){
  if(uDrain.w<=0.)return;
  vec2 d=P.xz-uDrain.xy;float r=length(d);
  ask(14,flat_?uDrain.z-r:uDrain.w-r-P.y*.5,flat_?atan(d.x,d.y)*9.:P.y*1.1+r*.2,r,91.,1.3);}
// What may still befall the places behind the houses: that scene, and the end, in which only the coffee house is left.
void lateInk(vec3 P,bool flat_){
  drainInk(P,flat_);
  if(uEnd>0.&&uClose.y<13.){vec2 a=seen(uTerrace,P.xz);float r=length(P.xz-uRound);
    ask(15,(mix(3.6,.43,uEnd)-abs(atan(a.x,a.y-28.)))*min(r,22.),P.y*1.1+r*.2,r,79.,1.1);}}
float inkOf(vec3 P,bool flat_){
  none();vec2 a;bool behind=false;
  if(uApart>0.){
    vec2 w=seen(WESTF,P.xz);
    if(w.y>3.05&&w.y<71.&&w.x>-41.&&w.x<15.4){
      behind=true;a=seen(uWest,P.xz);if(w.x>-1.)ask(0,a.y,flat_?a.x:P.y*1.1+a.y*.25,a.y,3.,1.05);
      if(uBares.z>0.&&P.y<3.3)ask(1,-wiped(w,vec4(${[HOUSE.right + 0.35, HOUSE.left - 0.35, HOUSE.from + 0.35, HOUSE.to + 0.4].map(f).join(",")}),uBares.z),flat_?w.x:P.y,w.y,17.,.9);
    }else{w=seen(SCHOOLF,P.xz);behind=(w.y>.28&&w.x>-6.6&&w.x<34.2&&w.y<73.)||(w.y>8.&&w.x>27.&&w.x<54.6&&w.y<41.);}
  }
  // What is laid in single pieces: the first strokes, the slabs, the leads and soles, the islands.
  float first=-99.,slab=-99.,isle=-99.,drawn=99.;
  if(behind)lateInk(P,flat_);
  else{
  a=seen(uFront,P.xz);
  // It is quicker along the houses than on the road, and quickest at their roofs.
  if(uRun>0.&&!flat_){float beside=abs(seen(uBand,P.xz).x);if(beside>4.7&&beside<16.)a.y-=uRun*(8.+.75*min(P.y,12.)+2.4*sin(P.z*.7+P.y*.4));}
  ask(0,a.y,flat_?a.x:P.y*1.1+a.y*.25+a.x*.06,a.y,3.,flat_?1.:1.15);
  a=seen(uAhead,P.xz);if(a.y>-5.)ask(1,-a.y,flat_?a.x:P.y*1.1-a.y*.3+a.x*.06,a.y,7.,1.35);
  if(P.z<21.){
    // The first metres: single strokes, laid one after another.
    ask(2,P.z-18.5,flat_?P.x:P.y,P.z,11.,1.);
    if(flat_&&abs(P.x)<4.)for(int i=0;i<int(${STROKES.length}.*uMany.y);i++){
      float p=uStrokes[i];if(p<=0.)continue;
      vec2 d=P.xz-vec2(AT[i],4.9+float(i)*2.2);
      float lane=strokes(d.x,d.y,float(i)+20.),rag=(vn(vec2(d.y*7.,float(i)))-.5)*.5;
      float one=min(min(1.75+lane*.62-d.y,d.y+1.62+lane*.45),min(2.02+rag-abs(d.x),p*4.6-1.9+lane*.6-d.y));
      first=max(first,min(one,.36+one*.8-vn(vec2(d.x*30.+float(i),d.y*1.2))));}}
  a=seen(uBand,P.xz);
  if(a.y>-3.&&a.y<11.&&a.x>mix(-34.,-12.4,uApart)&&a.x<30.){
    // A swath that somebody has wiped right through the street, and the slabs that come back.
    float c=flat_?a.x:P.y;ask(3,-a.y-.1,c,a.y,31.,.8);ask(4,a.y-7.6,c,a.y,33.,.8);
    if(flat_&&abs(a.x+4.)<2.4)for(int i=0;i<int(${PAVING.length}.*uMany.y);i++){
      float p=uSlabs[i];if(p<=0.)continue;
      vec2 d=a-vec2(-4.,.9+float(i)*2.);float r=(vn(d*6.+float(i)*9.)-.5)*.16;
      slab=max(slab,min(min(.99-abs(d.y),1.72-abs(d.x))+r,p*4.2-1.9-d.x+strokes(d.y*1.6,d.x,float(i)+40.)*.5));}}
  if(uBares.x>0.){a=seen(STREETF,P.xz);ask(5,-wiped(a,vec4(-14.,14.,52.4,86.),uBares.x),flat_?a.x:P.y,a.y,37.,1.);}
  if(uBares.y>0.){a=seen(YARDF,P.xz);
    float b=-wiped(a,vec4(-12.4,12.4,-1.,33.2),uBares.y);
    if(flat_&&b<0.){
      // Only what was drawn has stayed: the leads of the dogs are ground, and so is each sole.
      if(P.y>.06&&a.x>${f(STOOP.inner - 0.1)})b=3.;
      for(int i=0;i<int(${DOGS.length}.*uMany.y);i++){vec4 l=uLeads[i];vec2 d=l.zw-l.xy,o=P.xz-l.xy;float k=clamp(dot(o,d)/dot(d,d),0.,1.);b=max(b,edge(${f(LEADS.half + 0.12)}-length(o-d*k),k*17.,length(o-d*k),41.+float(i),.3));}
      for(int i=0;i<int(${SOLES.length}.*uMany.y);i++){if(float(i)>=uSoles)break;vec2 o=P.xz-SOLES[i];b=max(b,edge(${f(SOLE_R)}-length(o),atan(o.x,o.y)*2.,length(o),47.+float(i),.3));}
      drawn=b;}
    ask(6,b,flat_?a.x:P.y,a.y,43.,.6);}
  a=seen(uTerrace,P.xz);
  if(uClose.x<30.&&a.y>-6.&&a.y<${f(TERRACE_LONG + 4)}&&seen(vec4(${[YARD.x, YARD.z, Math.sin(YARD.turn), Math.cos(YARD.turn)].map(f).join(",")}),P.xz).y>uYardEnds){
    // It stands on both sides of the terrace only: it ends in strokes at the gate of the yard and before the round square.
    ask(7,uClose.x-abs(a.x),flat_?a.y:P.y+a.y*.3,a.x,51.+sign(a.x),.7);ask(8,-1.4-a.y,flat_?a.x:P.y,a.y,53.,.7);ask(9,a.y-${f(TERRACE_LONG + 0.2)},flat_?a.x:P.y,a.y,55.,.7);}
  if(flat_&&uClose.z<1.&&a.y>${f(TERRACE_LONG - 2)}){vec2 d=P.xz-uRound;float r=length(d);
    if(r<15.){ask(10,${f(TERRACE_LONG + 0.25)}+uClose.z*34.-a.y,a.x,a.y,67.,1.1);ask(11,r-12.6,atan(d.x,d.y)*9.,r,71.,.5);}}
  if(uClose.y<13.){
    // In the end there is nothing left but the ground under him and the coffee house. It goes from behind him, round both sides.
    vec2 d=P.xz-uRound;float r=length(d),gone=uEnd*70.;
    if(flat_){ask(12,uClose.y-r,atan(d.x,d.y)*9.,r,61.,.6);ask(13,r-12.9-gone,atan(d.x,d.y)*9.,r,73.,.5);}
    else if(r>uClose.y&&uEnd>0.)ask(12,(mix(3.6,.43,uEnd)-abs(atan(a.x,a.y-28.)))*min(r,22.),P.y*1.1+r*.2,r,79.,1.1);
    if(flat_)for(int i=0;i<int(${PAILS.length}.*uMany.y);i++){vec4 s=uIslands[i];if(s.z<=0.)continue;vec2 o=P.xz-s.xy;isle=max(isle,edge(s.z-length(o),atan(o.x,o.y)*3.5,length(o),81.+float(i),.45));}}
  drainInk(P,flat_);}
  brush();
  float walls=max(T[7],max(T[8],T[9])),close=max(flat_?max(T[12],T[13]):T[12],isle);
  gHot=behind?T[0]:min(min(T[0],drawn),min(walls,close));
  float m=min(min(min(T[0],T[1]),max(T[2],first)),min(max(max(T[3],T[4]),slab),min(T[5],T[6])));
  return min(min(min(m,walls),min(max(T[10],T[11]),close)),min(T[14],T[15]));}
`;

/** White cloth in the light of nowhere: only the weave, the faces of things and whoever stands on it can be told. */
export const PAPER = /* glsl */ `
const vec3 EMPTY=vec3(1.02,.99,.925);
vec3 paper(vec3 P,vec3 N,float shadow){
  vec2 q=abs(N.y)>.6?P.xz:abs(N.x)>.6?P.zy:P.xy;
  float face=N.y>.6?1.:N.y<-.6?.66:.80+.13*dot(N,normalize(vec3(-.55,.1,-.8)));
  float hand=.965+.05*vn(q*.45+3.)+.03*vn(q*vec2(.9,5.)); // where it was wiped, faintly
  return mix(vec3(.80,.835,.84)*face,EMPTY,uVoid)*hand*mix(vec3(.50,.56,.62),vec3(1.),shadow);}
float weave(vec3 P,vec3 N){vec2 q=abs(N.y)>.6?P.xz:abs(N.x)>.6?P.zy:P.xy;return .42+.20*vn(q*vec2(150.,38.))+.20*vn(q*vec2(38.,150.)+7.);}
`;

const swap = (text: string, from: string, to: string): string => {
  if (!text.includes(from)) throw new Error(`The town's shader has changed: ${from.slice(0, 60)}`);
  return text.replace(from, () => to);
};
const SPLATS = /* glsl */ `
uniform vec4 uSplats[4];
const vec3 PAINTS[4]=vec3[4](vec3(.62,.055,.030),vec3(.70,.36,.035),vec3(.035,.20,.55),vec3(.06,.34,.13));
vec3 splattered(vec3 alb,vec3 P){
  for(int i=0;i<4;i++){vec4 s=uSplats[i];if(s.z<=0.)continue;vec2 d=P.xz-s.xy;float r=length(d);if(r>s.z*2.)continue;
    float a=atan(d.y,d.x),k=float(i)*7.,rim=s.z*(.55+.42*vn(vec2(a*2.6+k,k))+.24*vn(vec2(a*9.+k,3.)));
    vec2 cell=floor(d*3.2+k);float drop=length(fract(d*3.2+k)-.5-(h2(cell)-.5)*.5)-.30*h1(cell+k)*smoothstep(2.,1.,r/s.z);
    if(r<rim||drop<0.)alb=mix(alb,PAINTS[i]*(.8+.5*vn(d*5.)),.9);}
  return alb;}
// Fresh paint, laid round in broad strokes, thick and shiny at its rim.
const vec3 FRESH[3]=vec3[3](vec3(.035,.20,.55),vec3(.05,.36,.20),vec3(.11,.09,.34));
vec3 repainted(vec3 alb,vec3 P){
  for(int i=0;i<${PAILS.length};i++){vec4 s=uIslands[i];if(s.z<=0.)continue;vec2 d=P.xz-s.xy;float r=length(d);if(r>s.z+.6)continue;
    float a=atan(d.y,d.x),turns=vn(vec2(r*4.2+float(i)*5.,a*1.4)),fine=vn(vec2(r*19.,a*2.2+float(i))),rim=smoothstep(s.z-.9,s.z-.1,r);
    alb=mix(alb,FRESH[i]*(.55+.75*turns+.5*fine),(.62+.3*rim)*smoothstep(s.z+.5,s.z+.1,r));}
  return alb;}
`;

/** The town's painter for a place that may be bare. `uGone` wipes a single thing away: a white stroke runs over it, and takes it along. */
export const STREET_FRAGMENT = ((): string => {
  let text = swap(TOWN_FRAGMENT, "void main(){\n  vec3 N=normalize(vN)", `${INK}${PAPER}${SPLATS}uniform float uGone;uniform vec4 uGoneAt;
void main(){
  vec3 N=normalize(vN)`);
  text = swap(text, "if(skin==7){", /* glsl */ `
  bool flat_=N.y>.6&&(vP.y<.6||raised(vP));float ink=inkOf(vP,flat_);
  if(uGone>0.){float s=(uGoneAt.z==0.&&uGoneAt.w==0.?2.9-vP.y:0.)/2.9+dot(vP.xz-uGoneAt.xy,uGoneAt.zw)+strokes(vP.y*1.6,vP.x+vP.z,5.)*.16;
    if(uGone*2.7-1.7>s)discard;if(uGone*2.7-1.>s)ink=-1.;}
  if(ink<0.){if(uVoid>.99&&!flat_)discard;float near=smoothstep(-.9,0.,ink)*(1.-uVoid);
    o0=vec4(squash(paper(vP,N,flat_?feet(vP):1.)*(1.-.10*near)),1.);o1=vec4(octE(N),1.,weave(vP,N));return;}
  if(skin==7){`);
  text = swap(text, "vec3 c;\n  if(vI.z>0.)", "if(flat_)alb=repainted(splattered(alb,vP),vP);\n  vec3 c;\n  if(vI.z>0.)");
  // The town's roads lean to blue; these are of the grey-green of old asphalt, and light enough for his coat to stand out.
  text = swap(text, "alb*=mix(vec3(.66,.80,1.16),vec3(1.30,1.06,.90),mid);alb*=.86+.50*big;}", /* glsl */ `alb*=mix(vec3(.90,.94,.90),vec3(1.24,1.06,.90),mid);alb*=1.02+.42*big;
    // Drawn along the road, as a broad brush would do it.
    float way=vP.z<36.?0.:vP.z<131.?.6:.2;vec2 run=vec2(cos(way)*vP.x-sin(way)*vP.z,sin(way)*vP.x+cos(way)*vP.z);
    alb*=.80+.40*vn(vec2(run.x*3.4,run.y*.22))*(.6+.8*vn(vec2(run.x*11.,run.y*.5)));}`);
  text = swap(text, "alb*=mix(vec3(.58,.72,1.08),vec3(1.38,1.12,.88),h1(t));alb*=.74+.5*big;}", "alb*=mix(vec3(.84,.90,.88),vec3(1.28,1.10,.90),h1(t));alb*=.92+.42*big;}");
  return swap(text, "c=distant(c,vP);\n  o0=vec4(squash(c),vBlown)", /* glsl */ `// Under the green lamps the ground keeps some of its grey; the warm light of a door stays as it is.
  if(flat_)c=mix(c,vec3(dot(c,vec3(.32,.56,.12)))*vec3(.92,1.,1.03),.42*smoothstep(-.02,.12,(c.g-c.r)/max(c.g,.01)));
  c=distant(c,vP);
  if(uClose.w>0.&&gHot<.34){float k=smoothstep(.34,.04,gHot)*uClose.w;c=mix(c,vec3(1.9,.17,.035)*(.45+.8*vn(vP.xz*9.+vP.y*5.+uTime*2.2)),min(1.,k*(.55+.6*vn(vP.xz*3.-uTime))));}
  o0=vec4(squash(c),vBlown)`);
})();

/** Everything of the town's kind in the scene takes the street's painter. */
export function takeCanvas(view: TownView): void {
  view.scene.traverse((thing) => {
    if (!(thing instanceof THREE.Mesh)) return;
    const material = thing.material as THREE.RawShaderMaterial;
    if (material.fragmentShader !== TOWN_FRAGMENT) return;
    material.fragmentShader = STREET_FRAGMENT;
    material.needsUpdate = true;
  });
}

const raw = (view: TownView, vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform> = {}, side: THREE.Side = THREE.FrontSide): THREE.RawShaderMaterial =>
  new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...view.shared, ...own }, side, blending: THREE.NoBlending });
function add(view: TownView, geometry: THREE.BufferGeometry, material: THREE.RawShaderMaterial): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  view.scene.add(mesh);
  return mesh;
}

/** Packs a mesh as the town's painter takes it: colours as square roots, glow in fiftieths, sway in millimetres. */
function pack({ data }: PaintMesh): THREE.BufferGeometry {
  const count = data.length / STRIDE;
  const [position, normal, color, info] = [new Float32Array(count * 3), new Int8Array(count * 4), new Uint8Array(count * 4), new Uint8Array(count * 4)];
  for (let v = 0; v < count; v++) {
    const at = v * STRIDE;
    for (let k = 0; k < 3; k++) {
      position[v * 3 + k] = data[at + k]!;
      normal[v * 4 + k] = Math.round(data[at + 3 + k]! * 127);
      color[v * 4 + k] = Math.round(Math.sqrt(Math.min(1, data[at + 6 + k]!)) * 255);
    }
    normal[v * 4 + 3] = Math.max(-127, Math.min(127, Math.round(data[at + 13]! * 1000)));
    info.set([data[at + 9]!, data[at + 10]!, Math.min(255, Math.round(data[at + 11]! * 50)), data[at + 12]!], v * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 4, true));
  geometry.setAttribute("info", new THREE.BufferAttribute(info, 4));
  return geometry;
}

/** Something that stands where it is until a stroke takes it. */
export interface Piece {
  /** 0 is whole, 1 is gone; `way` is the direction in which the brush runs over it, or `down` for something tall. */
  wipe(gone: number, way?: number | "down"): void;
}
export function createPiece(view: TownView, mesh: PaintMesh, at: { x: number; z: number }, reach: number): Piece {
  const [uGone, uGoneAt] = [{ value: 0 }, { value: new THREE.Vector4(at.x, at.z, 0, 1 / reach) }];
  const body = add(view, pack(mesh), raw(view, TOWN_VERTEX, STREET_FRAGMENT, { uGone, uGoneAt }));
  return {
    wipe(gone, way) {
      uGone.value = gone;
      body.visible = gone < 1;
      if (way === "down") uGoneAt.value.set(at.x, at.z, 0, 0);
      else if (way !== undefined) uGoneAt.value.set(at.x, at.z, Math.sin(way) / reach, Math.cos(way) / reach);
    },
  };
}

// ---------- Pencil and chalk ----------

/** A line somebody drew: on the ground or not, how thick, and its colour if it is chalk. */
export interface Line {
  a: Vec3;
  b: Vec3;
  flat?: boolean;
  wide?: number;
  color?: readonly [number, number, number];
}
/** One text for pencil and chalk: each more would cost the opening another second. */
const LINE_VERTEX = /* glsl */ `
precision highp float;precision highp int;
layout(location=0) in vec2 corner;layout(location=1) in vec3 from;layout(location=2) in vec3 to;layout(location=3) in vec3 how;layout(location=4) in vec3 tint;
uniform mat4 uVP;uniform vec3 uEye;uniform float uStroke,uTime,uShown,uChalk;out vec3 vP;out vec2 vAt;flat out vec2 vHow;flat out vec3 vTint;
float r1(float n){return fract(sin(n*91.7)*43758.5);}
void main(){vec3 P=mix(from,to,corner.x),d=normalize(to-from+vec3(1e-5)),eye=normalize(uEye-P);float far=length(uEye-P),seed=how.z,len=length(to-from);
  bool chalk=uChalk>.5;vec3 side=normalize(cross(d,chalk?vec3(0.,1.,0.):eye));float w=how.y;
  if(chalk)seed+=floor(uTime*5.+how.z)*.37;else w*=max(uStroke*far*.080,.0035);
  // Nobody draws a straight line by hand.
  float bend=(r1(seed)-.5)*sin(corner.x*3.14159)+(r1(seed+3.)-.5)*.6*sin(corner.x*6.2832+seed);
  P+=side*(corner.y*w+bend*min(.05,len*.012)*(chalk?1.6:1.));P+=eye*(.010+far*.0011);
  vP=P;vAt=vec2(corner.x*len,corner.y);vHow=vec2(how.x,seed);vTint=tint;gl_Position=uShown>r1(how.z+.5)?uVP*vec4(P,1.):vec4(0.,0.,-9.,1.);}
`;
const LINE_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${AIR}${INK}
in vec3 vP;in vec2 vAt;flat in vec2 vHow;flat in vec3 vTint;uniform float uBare,uChalk;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float ink=inkOf(vP,vHow.x>.5);
  bool chalk=uChalk>.5;vec3 c;
  float grain=vn(vec2(vAt.x*(chalk?34.:46.),vAt.y*(chalk?2.6:1.1)+vHow.y*17.)),press=.72+.5*vn(vec2(vAt.x*1.4,vHow.y*5.));
  if(chalk){if(ink<0.||grain*1.25>press*(1.1-.35*abs(vAt.y)))discard;c=distant(vTint*(.75+.5*grain),vP);}
  else{if((uBare<.5&&ink>-.02)||grain>press*1.05||grain*.6+.4*h1(vec2(vHow.y,8.))<uVoid*1.05)discard;c=mix(vec3(.62,.66,.68),vec3(.115,.125,.15),min(1.,press*.85))*(.9+.3*grain);}
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,1.,1.,.42);}
`;

export interface Lines {
  /** Puts them anew; for those that move. */
  set(lines: readonly Line[]): void;
  /** What share of them is drawn, 0 to 1. */
  shown(share: number): void;
}
function lineShape(most: number) {
  const geometry = new THREE.InstancedBufferGeometry();
  const steps = 5;
  const corners: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) corners.push(i / steps, -1, i / steps, 1);
  for (let i = 0; i < steps; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute(corners, 2));
  geometry.setIndex(index);
  const add = (name: string): THREE.InstancedBufferAttribute => {
    const made = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, most) * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, made);
    return made;
  };
  const field = { from: add("from"), to: add("to"), how: add("how"), tint: add("tint") };
  geometry.instanceCount = 0;
  return { geometry, field };
}
/** The two shaders that take longest, for the graphics card to begin with while the street is still being built. */
export function heavyOnes(view: TownView): THREE.Mesh[] {
  const found: THREE.Mesh[] = [];
  view.scene.traverse((thing) => {
    if (found.length === 0 && thing instanceof THREE.Mesh && (thing.material as THREE.RawShaderMaterial).fragmentShader === TOWN_FRAGMENT) found.push(new THREE.Mesh(thing.geometry, raw(view, TOWN_VERTEX, STREET_FRAGMENT)));
  });
  return [...found, new THREE.Mesh(lineShape(1).geometry, raw(view, LINE_VERTEX, LINE_FRAGMENT))];
}
/** Pencil shows where the canvas is bare (or, with `bare`, anywhere); chalk only where it is painted, and it never lies quite still. */
export function createLines(view: TownView, most: number, { chalk = false, bare = false } = {}): Lines {
  const { geometry, field } = lineShape(most);
  const { from, to, how, tint } = field;
  const uShown = { value: 1 };
  const mesh = add(view, geometry, raw(view, LINE_VERTEX, LINE_FRAGMENT, { uBare: { value: bare ? 1 : 0 }, uChalk: { value: chalk ? 1 : 0 }, uShown }, THREE.DoubleSide));
  return {
    set(lines) {
      const count = Math.min(most, lines.length);
      for (let i = 0; i < count; i++) {
        const { a, b, flat = false, wide = chalk ? 0.022 : 1, color = [0.8, 0.86, 0.84] } = lines[i]!;
        from.setXYZ(i, ...a);
        to.setXYZ(i, ...b);
        how.setXYZ(i, flat ? 1 : 0, wide, (i * 0.618) % 7);
        tint.setXYZ(i, ...color);
      }
      for (const one of [from, to, how, tint]) one.needsUpdate = true;
      geometry.instanceCount = count;
      mesh.visible = count > 0;
    },
    shown(share) {
      uShown.value = share;
      mesh.visible = share > 0 && geometry.instanceCount > 0;
    },
  };
}

// ---------- The sky where nothing is painted ----------

const DOME_VERTEX = /* glsl */ `
precision highp float;layout(location=0) in vec3 position;uniform mat4 uVP;uniform vec3 uEye;out vec3 vP;
void main(){vP=uEye+position*480.;gl_Position=uVP*vec4(vP,1.);}
`;
const DOME_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${INK}${PAPER}
uniform vec3 uEye;uniform vec4 uSky;uniform float uSkyInk;in vec3 vP;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec3 d=normalize(vP-uEye);float up=asin(clamp(d.y,-1.,1.)),on=atan(d.x,d.z);vec2 h=normalize(d.xz+1e-5);
  // Far off, the edge stands as if some eleven metres away: about where the houses beside him are.
  float off=seen(uSky,uEye.xz).y,wide=max(11.,off*1.32);
  float m=edge(dot(h,uSky.zw)*wide+off,up*13.+h.x*2.,on*3.,3.,1.25);
  if(uSky.z==0.&&uSky.w==0.)m=99.; // No edge at all: all of it is painted.
  if(uSkyInk<1.){
    // It is painted from the horizon upwards, in long slanting strokes.
    float across=up*9.+on*2.2+.5*sin(on*3.),k=h1(vec2(floor(across),4.)),e=abs(fract(across)-.5)*2.;
    float s=uSkyInk*3.4-max(up,0.)*1.25-k*.7-.35*e*e*e-abs(on-.3)*.28-(vn(vec2(across*13.,on*4.))-.5)*.5;
    m=min(m,min(s,.25+s*3.-vn(vec2(across*17.,on*7.))));}
  if(m>0.)discard;
  vec3 c=mix(vec3(.80,.835,.84),EMPTY*1.02,uVoid)*(.955+.05*vn(vec2(on*5.,up*7.))+.03*vn(vec2(on*3.,up*40.)));
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,.5,1.,.42+.2*vn(vec2(on*420.,up*110.))+.2*vn(vec2(on*110.,up*420.)));}
`;
export function createBareSky(view: TownView): void {
  const dome = add(view, new THREE.SphereGeometry(1, 40, 24), raw(view, DOME_VERTEX, DOME_FRAGMENT, {}, THREE.BackSide));
  dome.renderOrder = 1e7;
}

// ---------- Flakes of paint ----------

const FLAKE_VERTEX = /* glsl */ `
precision highp float;precision highp int;layout(location=0) in vec2 corner;layout(location=1) in vec4 seed;
uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uSky;uniform float uTime,uFlakes,uRun,uVoid;flat out vec3 vTint;out vec2 vQ;
void main(){float t=fract(uTime*(.10+.12*seed.x)+seed.y),k=floor(uTime*(.10+.12*seed.x)+seed.y);vec4 r=fract(seed.wxyz*vec4(17.3,31.7,7.1,3.3)+k*.618);
  // While it runs, they tear off the houses on both sides before him too, and fly past him.
  float side=(r.x-.5)*17.,back=t*t*5.5+t*1.2;bool past=uRun>0.&&seed.y<.72;
  if(past){side=(r.x<.5?-1.:1.)*(5.3-3.4*t*r.y);back=back*2.6-(6.+11.*r.w)*uRun;}
  vec3 at=vec3(uSky.x+side*uSky.w-back*uSky.z,.05+r.y*r.y*5.+t*(1.1+2.2*r.z)+.25*sin(t*9.+seed.x*20.),uSky.y-side*uSky.z-back*uSky.w);
  float a=t*(9.+8.*r.w)+seed.y*6.,size=(.035+.075*r.w)*(past?1.5:1.)*(1.-t)*smoothstep(0.,.08,t)*step(seed.z,uFlakes)*step(uVoid,.2);
  vec3 u=vec3(cos(a),sin(a)*.7,sin(a)*.7),v=vec3(-sin(a)*.4,cos(a),cos(a*.7)*.6);
  vec3 c=vec3(.05,.13,.14);if(seed.z>.35)c=vec3(.13,.24,.24);if(seed.x>.62)c=vec3(.16,.06,.05);if(seed.y>.8)c=vec3(.30,.27,.18);if(past&&seed.x<.55)c=vec3(.60,.64,.63);if(past&&seed.x>.93)c=vec3(1.5,.16,.03);
  vTint=c;vQ=corner;gl_Position=uVP*vec4(at+(u*corner.x*1.7+v*corner.y)*size,1.);}
`;
const FLAKE_FRAGMENT = /* glsl */ `
precision highp float;flat in vec3 vTint;in vec2 vQ;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){if(dot(vQ,vQ)*(1.+.4*sin(vQ.x*5.+vQ.y*3.))>1.)discard;o0=vec4(vTint*(1.+.4*vQ.y),1.);o1=vec4(.5,.5,1.,.7);}
`;
/** The paint comes off at the edge that follows him, and flies into the white. The answer says how much of it does, 0 to 1. */
export function createFlakes(view: TownView, count = 420): (share: number) => void {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => (Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1).map(Math.abs), 4));
  geometry.instanceCount = count;
  const uFlakes = { value: 0 };
  const mesh = add(view, geometry, raw(view, FLAKE_VERTEX, FLAKE_FRAGMENT, { uFlakes }, THREE.DoubleSide));
  return (share) => {
    uFlakes.value = share;
    mesh.visible = share > 0.01;
  };
}

// ---------- Lights and letters ----------

export interface Halos {
  /** Those of lamps that are gone, or not yet painted, do not shine. */
  show(there: (at: Vec3, i: number) => boolean): void;
  /** One of them hangs elsewhere from now on. */
  move(i: number, at: Vec3): void;
}
export function createHalos(view: TownView, halos: readonly Halo[]): Halos {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const centre = new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(({ at, size }) => [...at, size])), 4);
  geometry.setAttribute("centre", centre);
  geometry.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(({ color }) => [...color])), 3));
  geometry.setAttribute("sway", new THREE.InstancedBufferAttribute(new Float32Array(halos.length), 1));
  geometry.instanceCount = halos.length;
  // The town's lamps are all golden; here a ring takes the colour of its lamp.
  const tinted = [["vec3(2.1,1.72,.86)", "(vT*1.5+vec3(.45))"], ["vT*vec3(1.75,1.35,.42)", "vT*1.15"], ["vec3(.42,.44,.16)", "vT*vec3(.26,.32,.36)"]].reduce((text, [a, b]) => swap(text, a!, b!), HALO_FRAGMENT);
  // A lamp whose paint has run away does not shine either.
  const stays = swap(HALO_VERTEX, "void main(){vec3 at=centre.xyz;", "uniform vec4 uDrain;\nvoid main(){if(uDrain.w>0.&&length(centre.xz-uDrain.xy)+centre.y*.5>uDrain.w){gl_Position=vec4(0.,0.,-9.,1.);return;}vec3 at=centre.xyz;");
  add(view, geometry, raw(view, stays, tinted, {}, THREE.DoubleSide));
  return {
    show(there) {
      halos.forEach(({ at, size }, i) => centre.setW(i, there(at, i) ? size : 0));
      centre.needsUpdate = true;
    },
    move: (i, at) => void centre.setXYZ(i, ...at),
  };
}

export function createSigns(view: TownView, signs: readonly Sign[]): void {
  const sheet = drawSigns(signs);
  if (!sheet || signs.length === 0) return;
  const texture = new THREE.CanvasTexture(sheet.canvas);
  texture.anisotropy = 8;
  const [position, normal, uvGlow]: [number[], number[], number[]] = [[], [], []];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  signs.forEach(({ corners, glow }, i) => {
    const [u0, v0, u1, v1] = sheet.areas[i]!;
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const;
    a.set(...corners[0]);
    b.set(...corners[1]).sub(a);
    c.set(...corners[3]).sub(a);
    b.cross(c).normalize();
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[k]!);
      normal.push(b.x, b.y, b.z);
      uvGlow.push(...uv[k]!, glow);
    }
  });
  const geometry = new THREE.BufferGeometry();
  for (const [name, data] of [["position", position], ["normal", normal], ["uvGlow", uvGlow]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
  const text = swap(SIGN_FRAGMENT, "void main(){vec3 N=normalize(vN);", `${INK}\nvoid main(){vec3 N=normalize(vN);if(inkOf(vP,false)<0.)discard;`);
  add(view, geometry, raw(view, SIGN_VERTEX, text, { tSigns: { value: texture } }));
}

// ---------- Washing ----------

const SHEET_VERTEX = /* glsl */ `
precision highp float;layout(location=0) in vec2 at;uniform mat4 uVP;uniform vec4 uWhere;uniform vec4 uCloth;uniform vec3 uFall;out vec3 vP,vN;out vec2 vAt;
${BREEZE}
// at.x runs across it, -1 to 1, and at.y from its lower edge to the line. It comes down from where it was hit.
vec3 hang(vec2 q){
  float x=q.x*uCloth.x,t=clamp(uFall.x*1.5-.35*abs(q.x-uFall.y),0.,1.);t=t*t*(3.-2.*t);
  float air=(1.-q.y)*(.10+.07*sin(uTime*1.3+x*1.1))*sin(uTime*1.9-x*1.6+uCloth.w)+.045*sin(x*5.2+uCloth.w*3.)*(1.-.5*q.y);
  float y=mix(uCloth.y,uCloth.z,q.y)-.07*(1.-q.x*q.x)*q.y;
  float heap=.035+.07*abs(sin(x*4.7+q.y*6.))*abs(cos(x*2.3-q.y*9.));
  float out_=air+t*((q.y-.4)*1.5+.25*sin(x*3.1+q.y*5.));
  return vec3(x*(1.-.10*t)+.12*t*sin(q.y*9.+x),mix(y,heap,t),out_*mix(1.,uFall.z,t));}
void main(){vec3 p=hang(at),u=hang(at+vec2(.02,0.))-hang(at-vec2(.02,0.)),v=hang(at+vec2(0.,.02))-hang(at-vec2(0.,.02)),n=normalize(cross(u,v));
  vAt=vec2(p.x,p.y);vP=vec3(uWhere.x+p.x*uWhere.w+p.z*uWhere.z,p.y,uWhere.y-p.x*uWhere.z+p.z*uWhere.w);
  vN=vec3(n.x*uWhere.w+n.z*uWhere.z,n.y,-n.x*uWhere.z+n.z*uWhere.w);gl_Position=uVP*vec4(vP,1.);}
`;
const SHEET_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${INK}
in vec3 vP,vN;in vec2 vAt;uniform vec4 uCloth;uniform vec3 uFall;uniform vec4 uWho[4];uniform vec3 uHoles[3];uniform vec3 uDye;uniform float uTime,uId,uStripes;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
float line(vec2 p,vec2 a,vec2 b,float r0,float r1_){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-mix(r0,r1_,t);}
// Who stands behind it: a Blank with its brush, or an Intruder in his hood. In his own metres, his feet at 0.
float figure(vec2 q,float kind,float t){float s=sin(t*3.),d=0.;
  if(kind<1.5){d=line(q,vec2(0.,1.35),vec2(.02*s,.72),.21,.15);
    vec2 h=q-vec2(.05+.03*s,1.70);h=mat2(.94,-.34,.34,.94)*h;d=min(d,length(h*vec2(1.,.74))-.135);
    d=min(d,line(q,vec2(-.18,1.42),vec2(-.40,.92+.05*s),.065,.05));d=min(d,line(q,vec2(.18,1.42),vec2(.52,1.02-.08*s),.065,.05));
    d=min(d,line(q,vec2(.52,1.02-.08*s),vec2(.86,.52-.12*s),.03,.03));d=min(d,line(q,vec2(.86,.52-.12*s),vec2(1.,.34-.13*s),.075,.02));
    d=min(d,line(q,vec2(-.09,.75),vec2(-.13-.09*s,0.),.095,.06));d=min(d,line(q,vec2(.09,.75),vec2(.13+.09*s,0.),.095,.06));}
  else{
  d=length((q-vec2(0.,1.62))*vec2(1.,.8))-.17;d=min(d,line(q,vec2(0.,1.72),vec2(.02,1.96),.09,.01));
  d=min(d,line(q,vec2(0.,1.36),vec2(.04*s,.35),.24,.38+.05*sin(q.x*30.)));
  d=min(d,min(line(q,vec2(-.2,1.36),vec2(-.55,.95+.06*s),.08,.03),line(q,vec2(.2,1.36),vec2(.55,.95-.06*s),.08,.03)));}
  return d;}
void main(){if(inkOf(vP,false)<0.)discard;
  if(uFall.x>1.&&vn(vAt*vec2(5.,5.)+vP.xz)<(uFall.x-1.)*1.1)discard;
  vec3 N=normalize(vN);if(dot(N,uEye-vP)<0.)N=-N;
  // One line, several cloths, each with its own width, hem and colour.
  float each=uCloth.x*2./floor(uCloth.x*2./1.9),at=(vAt.x+uCloth.x)/each,cell=floor(at),in_=(at-cell)*each,seed=h1(vec2(cell+uCloth.w*7.,3.)),lift=vAt.y-uCloth.y;
  if(uFall.x<=0.&&(min(in_,each-in_)<.025+.03*vn(vec2(vAt.y*2.,cell))||lift<.05+.22*seed+.03*sin(in_*7.+cell)))discard;
  // A hole that a shot has left, with threads at its edge.
  float burnt=0.;for(int i=0;i<3;i++){if(uHoles[i].z<=0.)continue;vec2 q=vAt-uHoles[i].xy;float a=atan(q.y,q.x),r=length(q)/uHoles[i].z;
    float rim=.62+.34*vn(vec2(a*3.+float(i)*5.,2.))+.22*vn(vec2(a*11.,float(i)));if(r<rim)discard;burnt=max(burnt,smoothstep(rim+.55,rim,r));}
  float hem=smoothstep(.09,.05,min(min(in_,each-in_)-.03,lift-.05-.22*seed));
  vec3 alb=uDye*(.9+.14*vn(vAt*vec2(3.,1.2)+uId));
  if(seed>.72)alb*=vec3(.62,.86,.92);else if(seed<.22)alb*=vec3(1.05,.80,.70);
  if(uStripes>0.&&fract(cell*.5)<.3&&fract(vAt.x*uStripes)<.36)alb*=vec3(.42,.60,.70);
  if(fract(cell*.5+uCloth.w*.5)>.3&&abs(lift-.62)<.09)alb*=vec3(.55,.42,.50);
  alb*=1.-.34*hem;
  float fold=.70+.30*sin(vAt.x*7.1+uCloth.w*3.+sin(vAt.y*2.)*.8)+.16*sin(vAt.x*17.+uId+vAt.y);
  // The lamp at the end of the alley shines through it.
  float glow=(.34+.66*exp(-dot((vAt-vec2(0.,1.9))*vec2(.30,.55),(vAt-vec2(0.,1.9))*vec2(.30,.55))))*(1.-uFall.x*.85);
  float dark=0.;for(int i=0;i<4;i++){vec4 who=uWho[i];if(who.w<=0.)continue;vec2 q=vec2(vAt.x-who.x,(vAt.y-3.2)/who.y+3.2);q.x/=who.y;
    float soft=.03+.16*(who.y-1.);dark=max(dark,who.w*smoothstep(soft,-soft*.4,figure(q,who.z,uTime+float(i)*1.7)));}
  alb*=1.-.6*burnt;
  vec3 c=shade(alb,N,vP)*.55+alb*vec3(.40,.98,.88)*glow*fold*.86;c=mix(c,vec3(.010,.030,.045),dark*.93);
  o0=vec4(squash(distant(c,vP)),0.);o1=vec4(octE(N),uId/255.,201./255.);}
`;
export interface Sheet {
  /** `fall` from 0 to 1 it comes down, from 1 to 2 it goes; `hit` is where across it, -1 to 1, and `way` which way it falls. */
  show(fall: number, hit: number, way: number): void;
  /** Who is seen through it, up to four: how far across, how much larger than he is, which kind, how clear. */
  readonly who: THREE.Vector4[];
  /** Holes in it: how far across, how high, and how large; 0 is none. */
  readonly holes: THREE.Vector3[];
}
export function createSheet(view: TownView, at: { x: number; z: number; turn: number }, half: number, low: number, high: number, seed: number, dye: Vec3, stripes = 0): Sheet {
  const [across, up] = [Math.round(half * 9), 12];
  const geometry = new THREE.PlaneGeometry(2, 1, across, up);
  const flat = geometry.getAttribute("position") as THREE.BufferAttribute;
  geometry.setAttribute("at", new THREE.Float32BufferAttribute(Array.from({ length: flat.count }, (_, i) => [flat.getX(i), flat.getY(i) + 0.5]).flat(), 2));
  const who = Array.from({ length: 4 }, () => new THREE.Vector4());
  const holes = Array.from({ length: 3 }, () => new THREE.Vector3());
  const uFall = { value: new THREE.Vector3(0, 0, 1) };
  const mesh = add(view, geometry, raw(view, SHEET_VERTEX, SHEET_FRAGMENT, {
    uWhere: { value: pose(at) }, uCloth: { value: new THREE.Vector4(half, low, high, seed) }, uFall, uWho: { value: who }, uHoles: { value: holes }, uDye: { value: new THREE.Vector3(...dye) }, uId: { value: 30 + seed * 40 }, uStripes: { value: stripes },
  }, THREE.DoubleSide));
  return {
    who,
    holes,
    show(fall, hit, way) {
      mesh.visible = fall < 2;
      uFall.value.set(fall, hit, way);
    },
  };
}
