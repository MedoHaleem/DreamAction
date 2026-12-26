import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";

/**
 * GLSL3 shaders for Collapse (Reshape), writing to the arena's painted G-buffer:
 * `o0` = squashed & distance-misted linear RGB, `o1` = oct-encoded normal, 1.0 (pre-painted flag), impasto height.
 */

const PLACE = /* glsl */ `
uniform mat4 uVP;uniform vec3 uAt;uniform vec2 uTurn;
vec3 way(vec3 p){return vec3(p.x*uTurn.x+p.z*uTurn.y,p.y,p.z*uTurn.x-p.x*uTurn.y);}
`;

const WARM = /* glsl */ `
vec3 warm(vec3 c){float top=max(c.r,max(c.g,c.b));return top>1.5?c*1.5/top:c;}
`;

/** Curved quadratic-Bezier oil brushstrokes (ribbons, spiral arcs, upward plumes, stardust). */
export const STROKE_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 s0,s1,s2,s3,s4;
uniform vec3 uEye;${PLACE}
out vec3 vP,vN;out vec2 vQ;flat out vec4 vC;flat out vec3 vS;
void main(){
  float u=position.x,v=position.y,w=s0.w;
  vec3 a=way(s0.xyz)+uAt,b=way(s1.xyz)+uAt,c=way(s2.xyz)+uAt;
  vec3 p=mix(mix(a,b,u),mix(b,c,u),u);
  vec3 t=mix(b-a,c-b,u);t=dot(t,t)>1e-10?normalize(t):vec3(0.,1.,0.);
  vec3 V=uEye-p,n=way(s3.xyz);
  vec3 side=cross(dot(n,n)>.01?n:V,t);
  side=dot(side,side)>1e-10?normalize(side):vec3(1.,0.,0.);
  vec3 N=cross(t,side);
  w=max(w*mix(1.,s4.w,u),length(V)*.0011*step(.003,w));
  // A stroke right before the lens would be a bar across the picture.
  w*=smoothstep(.9,3.,length(V));
  p+=side*v*w;
  p.y=max(.015,p.y);
  vP=p;vN=N;vQ=vec2(u,v);vC=vec4(s4.xyz,s1.w);vS=vec3(s2.w,s3.w,length(c-a)/max(w,.001));
  gl_Position=uVP*vec4(p,1.);
}
`;

export const STROKE_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP,vN;in vec2 vQ;flat in vec4 vC;flat in vec3 vS;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float u=vQ.x,v=vQ.y,k=h1(vec2(vS.x,3.));
  vec3 N=normalize(vN),V=normalize(uEye-vP);
  if(dot(N,V)<0.)N=-N;
  float x=u*2.-1.,hairs=clamp(vS.z*.12,1.,5.);
  float bristle=vn(vec2(u*hairs*2.2+vS.x*7.,v*4.8+vS.x));
  float e=pow(abs(x),2.4)*.92+v*v*.78+(bristle-.5)*.72;
  if(e>.86)discard;
  vec3 c=vC.rgb*(.32+.54*vC.a)*(.52+.92*bristle)*(.85+.35*k);
  c=mix(c,vec3(1.44,1.22,.70),smoothstep(.52,.04,e)*smoothstep(.44,.78,bristle)*.72*smoothstep(1.3,2.5,vC.a));
  c=warm(c);
  float high=(.38+.58*bristle)*(1.-smoothstep(.55,.88,e));
  o0=vec4(squash(distant(max(c,0.),vP)),1.);
  o1=vec4(octE(N),1.,high);
}
`;

/** Van Gogh spiral whirls & blazing singularity halo discs. */
export const DISC_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 d0,d1,d2,d3;uniform vec3 uEye;${PLACE}
out vec2 vQ;out vec3 vP;flat out vec4 vA,vB;
void main(){
  vec3 C=way(d0.xyz)+uAt,V=normalize(uEye-C+vec3(0.,1e-5,0.));
  vec3 N=dot(d1.xyz,d1.xyz)>.01?normalize(way(d1.xyz)):V;
  C-=V*d1.w;
  vec3 R=normalize(cross(abs(N.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.),N));
  vec3 U=cross(N,R);
  vQ=position.xy;
  vP=C+(R*vQ.x+U*vQ.y)*d0.w;
  vP.y=max(.02,vP.y);
  vA=d2;vB=d3;
  gl_Position=uVP*vec4(vP,1.);
}
`;

export const DISC_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec2 vQ;in vec3 vP;flat in vec4 vA,vB; // hole,fill,heat,rings; spin,seed,look,swirl
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const vec3 CREAM=vec3(1.46,1.28,.78),YELLOW=vec3(1.38,.88,.18),GOLD=vec3(1.26,.54,.05),CERULEAN=vec3(.24,.64,.96),COBALT=vec3(.08,.26,.74),INDIGO=vec3(.04,.10,.38);
void main(){
  float r=length(vQ),rings=vA.w,seed=vB.y;
  float r1=r*(1.+.09*(vn(normalize(vQ+1e-5)*2.5+seed)-.5));
  if(r1>=1.||r1<vA.x)discard;
  float turn=atan(vQ.y,vQ.x+1e-6)/6.2831853;
  bool whirl=vB.z<.5;
  float n0,ring,a,o;vec2 id;
  if(whirl){
    float arms=5.,hand=sign(rings),many=abs(rings);
    n0=pow(r1,.78)*many+arms*(hand*turn+vB.x*hand)+(vn(vQ*3.2+seed*4.)-.5)*.6;
    ring=floor(n0);
    float arm=mod(ring,arms);
    a=r1*r1*many*2.4+h1(vec2(arm,seed))*7.+(fract(n0)-.5)*.5-vB.x*1.8;
    id=vec2(floor(a)+arm*37.,seed*7.);
    o=r1;
  }else{
    n0=r1*abs(rings)+(vn(vQ*3.0+seed*4.)-.5)*.65;
    ring=floor(n0);
    float dir=mod(ring,2.)*2.-1.,n=5.+floor(ring*2.4);
    a=fract(turn+h1(vec2(ring,seed))+dir*vB.x)*n+(.5+fract(n0)*vB.w);
    id=vec2(mod(floor(a),n)+ring*37.,seed*7.);
    o=(ring+.5)/abs(rings);
  }
  float k=h1(id+17.);
  float there=step(k,vA.y*(1.45-o*.9));
  float x=(fract(a)-.5)*2.,y=(fract(n0)-.5+(h1(id+3.)-.5)*.3)*2.;
  float bristle=vn(vec2(a*2.5,n0*7.)+id);
  float e=pow(abs(x),2.3)*(.85+.4*h1(id+2.))+y*y*(.85+.75*o)+(bristle-.5)*.7;
  bool ground=e>mix(.12,.88,min(1.,vA.y*1.4))||there<.5;
  float solid=whirl?0.:vB.z>1.5?.52*min(1.,vA.y):.38;
  if(ground&&o>solid)discard;
  float m=o+(k-.5)*.22+(1.-vA.z)*.32;
  vec3 c;
  if(whirl){
    c=m<.22?CREAM:m<.38?YELLOW:m<.54?GOLD:m<.72?CERULEAN:m<.88?COBALT:INDIGO;
    if(k>.82)c=k>.92?CREAM:YELLOW;
  }else if(vB.z<1.5){
    c=m<.34?CREAM:m<.56?YELLOW:m<.76?GOLD:m<.90?CERULEAN:COBALT;
  }else{
    c=m<.42?CREAM:m<.62?YELLOW:m<.80?GOLD:CERULEAN;
    if(k>.78&&m>.45)c=CREAM;
  }
  c=mix(c*vec3(.76,.64,.58),c,smoothstep(.2,.5,bristle))*(.58+.78*bristle);
  if(ground)c*=vec3(.45,.42,.62);
  o0=vec4(squash(distant(warm(c),vP)),1.);
  o1=vec4(.5,.5,1.,ground?.12:(.38+.58*bristle)*(1.-smoothstep(.55,.95,e)));
}
`;

/** Swirling Starry-Night cobalt-indigo & molten-gold gravity rift on the arena floor. */
export const VORTEX_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;uniform vec4 uVortex;${PLACE}
out vec2 vQ;out vec3 vP;
void main(){
  vQ=position.xy;
  vec2 p=vQ*uVortex.x;
  vP=way(vec3(p.x,.032,p.y))+uAt;
  gl_Position=uVP*vec4(vP,1.);
}
`;

export const VORTEX_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec2 vQ;in vec3 vP;
uniform vec4 uVortex; // radius, spin, pull, rupture
uniform vec2 uVortexMood; // fill, heat
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const vec3 CREAM=vec3(1.46,1.26,.74),GOLD=vec3(1.32,.74,.10),AMBER=vec3(1.16,.40,.04);
const vec3 CERULEAN=vec3(.22,.60,.94),COBALT=vec3(.07,.24,.68),INDIGO=vec3(.028,.065,.26),VOID=vec3(.014,.020,.095);
void main(){
  float r=length(vQ);
  float r1=r*(1.+.07*(vn(normalize(vQ+1e-5)*3.1+uVortex.y*.5)-.5));
  if(r1>=1.||uVortexMood.x<=.01)discard;
  float ang=atan(vQ.y,vQ.x+1e-6)/6.2831853;
  // Tightening logarithmic spiral arms painted with curved Van Gogh brushstrokes.
  float arms=6.;
  float spiral=pow(max(r1,.01),.62)*11.+arms*(ang+uVortex.y)+2.2*uVortex.z*(1.-r1)+(vn(vQ*3.6+uVortex.y)-.5)*.7;
  float band=floor(spiral),arm=mod(band,arms);
  float along=r1*18.+h1(vec2(arm,5.))*9.-uVortex.y*4.5;
  vec2 id=vec2(floor(along)+arm*43.,band*1.3);
  float k=h1(id+11.);
  float x=(fract(along)-.5)*2.,y=(fract(spiral)-.5+(h1(id+3.)-.5)*.28)*2.;
  float bristle=vn(vec2(along*2.6,spiral*6.5)+id);
  float e=pow(abs(x),2.3)*.86+y*y*(.88+.6*r1)+(bristle-.5)*.7;
  // Dissolve outward in patches during rupture and softly feather the outer rim.
  float edgeFade=1.-smoothstep(.68,1.,r1);
  float ruptureCut=uVortex.w*1.15*(.45+.55*vn(vQ*4.5+9.));
  float keep=uVortexMood.x*(1.35-.75*r1)-ruptureCut;
  bool stroke=e<.84&&k<keep;
  bool corePool=r1<.28*(1.-.6*uVortex.w)*uVortexMood.x;
  if(!stroke&&!corePool)discard;
  // Gold veins run along two of the six spiral arms and surge around the singularity eye.
  float goldVein=step(3.5,arm)*smoothstep(.15,.85,uVortexMood.y+.35*(1.-r1));
  float innerGlow=smoothstep(.46,.04,r1)*(.55+.45*uVortexMood.y);
  vec3 c;
  if(!stroke){
    c=mix(VOID,mix(INDIGO,GOLD,innerGlow),smoothstep(.28,.03,r1));
  }else if(innerGlow>.55||(goldVein>.5&&k>.32)){
    float m=r1+(k-.5)*.25;
    c=m<.26?CREAM:m<.58?GOLD:AMBER;
  }else{
    c=k>.72?CERULEAN:k>.32?COBALT:INDIGO;
    if(k>.88&&r1>.55)c=GOLD;
  }
  c=mix(c*vec3(.72,.68,.84),c,smoothstep(.2,.55,bristle))*(.55+.85*bristle);
  c*=mix(.55,1.15,edgeFade+.3*innerGlow);
  o0=vec4(squash(distant(warm(c),vP)),1.);
  o1=vec4(.5,.5,1.,stroke?(.35+.6*bristle)*(1.-smoothstep(.55,.88,e)):.14);
}
`;

/** Instanced low-poly faceted dream-stone shards with painted stone normals and molten-gold ridges. */
export const SHARD_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position,normal;
in vec4 sh0,sh1,sh2; // (x,y,z,scale), (rx,ry,rz,heat), (seed,aspect,0,0)
${PLACE}
out vec3 vP,vN,vLocal;flat out vec2 vMeta;
mat3 euler(vec3 r){
  float cx=cos(r.x),sx=sin(r.x),cy=cos(r.y),sy=sin(r.y),cz=cos(r.z),sz=sin(r.z);
  return mat3(
    cy*cz,cy*sz,-sy,
    sx*sy*cz-cx*sz,sx*sy*sz+cx*cz,sx*cy,
    cx*sy*cz+sx*sz,cx*sy*sz-sx*cz,cx*cy
  );
}
void main(){
  mat3 R=euler(sh1.xyz);
  vec3 scaled=vec3(position.x*sh2.y,position.y,position.z*sh2.y)*sh0.w;
  vec3 wp=way(sh0.xyz+R*scaled)+uAt;
  wp.y=max(.015,wp.y);
  vP=wp;
  vN=normalize(way(R*normalize(vec3(normal.x/max(sh2.y,.3),normal.y,normal.z/max(sh2.y,.3)))));
  vLocal=position;
  vMeta=vec2(sh1.w,sh2.x);
  gl_Position=uVP*vec4(wp,1.);
}
`;

export const SHARD_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP,vN,vLocal;flat in vec2 vMeta; // heat, seed
uniform vec3 uRight,uUp;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP);
  if(dot(N,V)<0.)N=-N;
  float heat=vMeta.x,seed=vMeta.y;
  float brush=vn(vec2(vLocal.x*5.5+seed*3.,vLocal.y*8.5-vLocal.z*4.));
  vec3 stone=mix(vec3(.07,.15,.44),vec3(.24,.48,.84),smoothstep(.2,.8,brush));
  vec3 key=normalize(uUp*.75-uRight*.45+V*.6);
  float form=.25+.75*pow(.5+.5*dot(N,key),1.4);
  float rim=pow(1.-max(dot(N,V),0.),2.1);
  vec3 lit=shade(stone,N,vP)*.75+stone*form*.95;
  // Faceted dream-stones glow molten gold along their edges and tips as they accelerate into the singularity.
  float tip=smoothstep(.35,.95,abs(vLocal.y));
  vec3 molten=mix(vec3(1.26,.58,.08),vec3(1.46,1.24,.68),clamp(heat*.85+rim*.5,0.,1.));
  vec3 c=mix(lit,molten,clamp(heat*(.38+.58*rim+.35*tip),0.,.92));
  c*=.72+.52*brush;
  o0=vec4(squash(distant(warm(c),vP)),1.);
  o1=vec4(octE(N),1.,.35+.55*brush);
}
`;

/** Hovering golden-white singularity core with swirling painted impasto crust. */
export const CORE_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;
uniform vec4 uCore; // y, radius, spin, heat
uniform vec3 uCoreMood; // pinch, flash, fill
${PLACE}${NOISE}
out vec3 vP,vN,vL;
void main(){
  float spin=uCore.z*6.2831853;
  float cs=cos(spin),sn=sin(spin);
  vec3 p=vec3(position.x*cs+position.z*sn,position.y,position.z*cs-position.x*sn);
  float rip=vn(vec2(atan(p.z,p.x+1e-6)*3.+uCore.z*4.,p.y*5.-uCore.z*3.));
  float disp=1.+(rip-.5)*.22*(1.-.6*uCoreMood.x)+.12*uCoreMood.y;
  vec3 wp=way(vec3(0.,uCore.x,0.)+p*uCore.y*disp)+uAt;
  wp.y=max(.05,wp.y);
  vP=wp;vN=normalize(way(p));vL=p;
  gl_Position=uCore.y>0.&&uCoreMood.z>.01?uVP*vec4(wp,1.):vec4(2.,2.,2.,1.);
}
`;

export const CORE_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP,vN,vL;
uniform vec4 uCore;
uniform vec3 uCoreMood; // pinch, flash, fill
uniform float uUpgraded;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP);
  float nv=max(dot(N,V),0.);
  float ang=atan(vL.z,vL.x+1e-6);
  float swirl=vn(vec2(ang*4.+vL.y*6.+uCore.z*5.,vL.y*9.-uCore.z*4.));
  if(swirl>uCoreMood.z*1.35)discard;
  vec3 c;
  if(uUpgraded>.5){
    // Event Horizon: pitch-black gravitational void core rimmed by a searing white-gold & amber photon ring!
    float photonRing=smoothstep(.66,.26,nv)*smoothstep(.02,.28,nv);
    float voidMask=smoothstep(.34,.58,nv);
    vec3 abyss=vec3(.004,.002,.014);
    vec3 violetRim=vec3(.48,.18,1.15);
    vec3 goldPhoton=vec3(2.35,1.72,.45);
    vec3 hotWhite=vec3(2.65,2.40,1.65);
    c=mix(violetRim,goldPhoton,smoothstep(.08,.48,photonRing+swirl*.35+uCoreMood.y*.5));
    c=mix(c,hotWhite,smoothstep(.48,.92,photonRing+uCoreMood.x*.45+uCoreMood.y*.95));
    // During supernova rupture, flash intensely molten gold-white instead of muddy purple!
    c=mix(c,abyss,voidMask*(1.-uCoreMood.y*.95));
    if(uCoreMood.y>.15)c=mix(c,mix(goldPhoton,hotWhite,smoothstep(.2,.85,nv)),uCoreMood.y*.78);
    c*=.78+.48*swirl;
  }else{
    vec3 inner=vec3(1.50,1.38,.96);
    vec3 gold=vec3(1.36,.82,.14);
    vec3 cobalt=vec3(.18,.48,.96);
    c=mix(cobalt,gold,smoothstep(.12,.68,nv+uCore.w*.25));
    c=mix(c,inner,smoothstep(.45,.92,nv+uCoreMood.x*.45+uCoreMood.y*.65));
    c*=.74+.48*swirl;
  }
  o0=vec4(squash(distant(warm(c),vP)),1.);
  o1=vec4(octE(N),1.,.42+.52*swirl);
}
`;

/** Tilted swirling Van Gogh starry accretion disk around Upgraded Collapse's black-gold event horizon. */
export const ACCRETION_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;
uniform vec4 uAccretion; // (yCenter, outerRadius, spin, fill)
${PLACE}
out vec2 vQ;out vec3 vP;
void main(){
  vQ=position.xy;
  vec2 flatP=position.xy*uAccretion.y;
  // The same tilt as that of the loose strokes over it (tilted, in collapse-strokes.ts).
  float tiltX=.3,tiltZ=.14;
  float y0=flatP.y*sin(tiltX)+flatP.x*sin(tiltZ);
  float z0=flatP.y*cos(tiltX);
  float x0=flatP.x*cos(tiltZ);
  vec3 local=vec3(x0,max(.08,uAccretion.x+y0),z0);
  vP=way(local)+uAt;
  gl_Position=uAccretion.w>.01?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);
}
`;

export const ACCRETION_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec2 vQ;in vec3 vP;
uniform vec4 uAccretion; // yCenter, outerRadius, spin, fill
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float r=length(vQ);
  if(r>=1.||r<.14||uAccretion.w<=.01)discard;
  float ang=atan(vQ.y,vQ.x+1e-6)/6.2831853;
  // Tight starry Van Gogh logarithmic orbital brush strokes pulling inward!
  float arms=7.;
  float spiral=pow(max(r,.02),.55)*14.+arms*(ang+uAccretion.z*.45)+(vn(vQ*4.2+uAccretion.z*.6)-.5)*.7;
  float band=floor(spiral),arm=mod(band,arms);
  float along=r*22.+h1(vec2(arm,9.))*7.-uAccretion.z*5.2;
  vec2 id=vec2(floor(along)+arm*47.,band*1.7);
  float k=h1(id+13.);
  float x=(fract(along)-.5)*2.,y=(fract(spiral)-.5+(h1(id+3.)-.5)*.26)*2.;
  float br=vn(vec2(along*2.8,spiral*6.5)+id);
  float e=pow(abs(x),2.2)*.82+y*y*(.84+.55*r)+(br-.5)*.68;
  float edgeFade=smoothstep(.14,.26,r)*(1.-smoothstep(.76,1.,r));
  float innerPhoton=smoothstep(.34,.15,r);
  if(e>.84||k>uAccretion.w*(1.25-.62*r)*edgeFade+.32*innerPhoton)discard;
  // The nearer to the hole, the hotter: white, gold, ember, violet, and the blue of the night at its edge.
  float m=smoothstep(.2,.95,r)+(k-.5)*.24;
  vec3 c=m<.12?vec3(2.35,2.08,1.35):m<.30?vec3(1.62,1.05,.22):m<.44?vec3(1.40,.52,.05):m<.62?vec3(.62,.22,1.05):m<.82?vec3(.12,.26,.86):vec3(.05,.10,.40);
  c*=(.64+.72*br)*(.78+.42*innerPhoton);
  o0=vec4(squash(distant(warm(c),vP)),1.);
  o1=vec4(.5,.5,1.,(.35+.58*br)*(1.-smoothstep(.55,.88,e)));
}
`;

/** 3D curling painted golden-and-cobalt shock-ring wave erupting outward to radius = 5.5 m after t = 2.2 s. */
export const SHOCK_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;uniform vec4 uWave,uBack;${PLACE}${NOISE}
out vec3 vP,vQ;
void main(){
  float turn=position.x*6.2831853,v=position.y,row=position.z;
  vec4 W=row>.5?uBack:uWave; // far, high, spent, age
  vec2 d=vec2(sin(turn),cos(turn));
  float lump=vn(d*3.6+row*7.+2.)*.55+vn(d*9.5+row*4.+W.w*2.5)*.45;
  float high=W.y*(.38+1.1*lump*lump+.2*vn(d*15.+row*6.));
  float lip=max(.06,W.x-.18*vn(d*6.+row*3.)*min(1.,W.x));
  float curl=high*(.28+.12*lump);
  float back=min(lip*.78,.28+high*1.05),x,y;
  if(v<.6){float s=v/.6;x=-curl-back*(1.-s);y=high*pow(s,1.65);}
  else{float s=(v-.6)/.4*4.1;x=-curl+sin(s)*curl;y=high-curl+cos(s)*curl;}
  vec2 p=d*max(.05,lip+x);
  vP=way(vec3(p.x,max(.025,y),p.y))+uAt;
  vQ=vec3(position.x,v,row);
  gl_Position=W.y>.005?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);
}
`;

export const SHOCK_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP,vQ;uniform vec4 uWave,uBack;uniform float uUpgraded;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float v=vQ.y,row=vQ.z;vec4 W=row>.5?uBack:uWave;
  float dir=row>.5?-1.:1.,crest=smoothstep(.55,.72,v);
  float slant=(v*4.5+v*v*6.5)*dir+(vn(vec2(vQ.x*52.,v*2.2+row*4.))-.5)*3.5;
  float many=row>.5?160.:220.,q=mod(vQ.x*many+slant,many);
  float lane=floor(q),k0=h1(vec2(lane,row+5.)),a=v*(3.4+2.2*k0)+k0*7.-W.w*5.2,cell=floor(a);
  vec2 id=vec2(lane+row*200.,cell);float k=h1(id+7.);
  float x=(fract(a)-.5)*2.,y=(fract(q)-.5+(h1(id+3.)-.5)*.38)*2.;
  float bristle=vn(vec2(q*4.,a*2.2)+id);
  float e=pow(abs(x),2.5)*.82+y*y*.82+(bristle-.5)*.72;
  bool ground=e>.74;
  float torn=.62+.38*vn(vec2(lane*.33,row*8.))*(.45+.55*h1(vec2(lane,9.)))*(1.-W.z);
  if(v>torn||k<W.z*1.25-.12||(ground&&(v<.28||W.z>.18||h1(id+9.)<.6))||(v<.15&&k<.52))discard;
  vec3 rawN=cross(dFdx(vP),dFdy(vP));vec3 N=dot(rawN,rawN)>1e-10?normalize(rawN):vec3(0.,1.,0.);if(dot(N,uEye-vP)<0.)N=-N;
  float m=v+(k-.5)*.32;
  // Golden-and-cobalt painted shock-ring: deep indigo foot, cerulean body, molten gold & cream crest!
  vec3 c;
  if(uUpgraded>.5){
    if(row>.5){
      // Wave 2 (+0.35s): HUGE blazing golden supernova expansion ring!
      c=m<.22?vec3(1.18,.48,.06):m<.48?vec3(1.48,.92,.16):m<.76?vec3(1.88,1.42,.48):vec3(2.35,2.10,1.38);
    }else{
      // Wave 1 (t=2.2s): Violet-gold implosion shockwave!
      c=m<.22?vec3(.22,.08,.62):m<.46?vec3(.64,.26,1.28):m<.72?vec3(1.42,.82,.18):vec3(2.15,1.88,1.15);
    }
  }else if(row>.5){
    c=m<.25?vec3(.06,.16,.52):m<.52?vec3(.18,.48,.88):m<.76?vec3(1.26,.68,.12):vec3(1.44,1.22,.68);
  }else{
    c=m<.18?vec3(.08,.22,.64):m<.40?vec3(.24,.58,.92):m<.64?vec3(1.30,.72,.10):vec3(1.46,1.24,.68);
    if(k>.76&&v<.58)c=vec3(1.26,.54,.06);
  }
  c=mix(c,vec3(1.48,1.30,.76),crest*step(.55,k)*.85);
  c=mix(c*vec3(.68,.58,.72),c,smoothstep(.2,.5,bristle))*(.62+.72*bristle)*(.68+.42*N.y*N.y);
  if(ground)c*=vec3(.28,.30,.52);
  o0=vec4(squash(distant(warm(c),vP)),1.);
  o1=vec4(octE(N),1.,ground?.10:.38+.58*bristle);
}
`;
