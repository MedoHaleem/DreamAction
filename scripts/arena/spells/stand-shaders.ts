import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";

/**
 * Painted Van Gogh oil-brushstroke shaders for Stand Tall:
 * warm luminous gold & cream crests over starry indigo/violet and cerulean night shadows.
 * Every fragment writes squashed linear colour to o0 and packed normal + impasto height (z = 1) to o1.
 */

const HEAD = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
`;

/** Gold starlight ramp: deep midnight indigo -> warm burnt amber -> sunlit gold -> cream-white. */
const WARMTH = /* glsl */ `
vec3 warmth(float t){t=clamp(t,0.,1.);
  vec3 c=mix(vec3(.055,.028,.175),vec3(.240,.095,.420),smoothstep(0.,.20,t));
  c=mix(c,vec3(.880,.310,.048),smoothstep(.16,.36,t));
  c=mix(c,vec3(1.48,.700,.095),smoothstep(.34,.58,t));
  c=mix(c,vec3(1.82,1.22,.320),smoothstep(.60,.82,t));
  return mix(c,vec3(2.20,1.92,1.18),smoothstep(.80,1.,t));}
// Beside gold: -1 starry lavender, -2 cerulean-teal night sky.
vec3 paint(float heat,float t,float hair){return heat>=0.?warmth(t):heat>-1.5?mix(vec3(.36,.22,.92),vec3(.96,.84,1.52),hair):mix(vec3(.04,.22,.38),vec3(.24,.70,.72),hair);}
`;

/**
 * Expanding curved shockwave dome & gilded shield-wall sheets.
 * `position` is (u around 0..1, v height 0..1, layer 0 outer / 1 inner).
 * `uOuter` & `uInner` hold (radius, height, spent, time).
 */
export const DOME_VERTEX = /* glsl */ `${HEAD}
${NOISE}
in vec3 position;
uniform mat4 uVP,uPlace;
uniform vec4 uOuter,uInner;
uniform float uMaxR;
out vec3 vP;out vec3 vQ;
void main(){
  float u=position.x,v=position.y,layer=position.z;
  vec4 W=layer>.5?uInner:uOuter;
  float turn=u*6.2831853;vec2 d=vec2(sin(turn),cos(turn));
  float shieldBias=.84+.24*(.5+.5*d.y);
  float rip=(vn(d*4.2+layer*7.+W.w*1.8)-.5)*.08*sin(v*3.14159);
  float high=W.y*shieldBias*(1.+rip);
  float bow=1.+.14*sin(v*3.14159)-.20*v*v;
  float r=clamp(W.x*bow,.08,max(6.5,uMaxR));
  float y=max(.04,.04+high*sin(v*1.69646));
  vec3 local=vec3(d.x*r,y,d.y*r);
  vP=(uPlace*vec4(local,1.)).xyz;
  vQ=position;
  gl_Position=W.y>.01&&W.z<.995?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);
}
`;

export const DOME_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}
in vec3 vP,vQ;
uniform vec4 uOuter,uInner;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float u=vQ.x,v=vQ.y,layer=vQ.z;
  vec4 W=layer>.5?uInner:uOuter;
  if(W.z>=.995)discard;
  // Bold curved Van Gogh brushstrokes sweeping diagonally up the shield-wall.
  float dir=layer>.5?-1.:1.;
  float many=layer>.5?96.:132.;
  float slant=(v*3.2+v*v*4.8)*dir+(vn(vec2(u*28.,v*3.+layer*5.))-.5)*2.4;
  float q=mod(u*many+slant,many),lane=floor(q),k0=h1(vec2(lane,layer+5.));
  float a=v*(3.2+2.2*k0)+k0*6.-W.w*3.8,cell=floor(a);
  vec2 id=vec2(lane+layer*160.,cell);float k=h1(id+17.);
  // Torn impasto crown at the top and airy base near the floor so it reads as painted arcs, never a plastic dome.
  float topEdge=.68+.32*vn(vec2(lane*.37,layer*9.))*(.45+.55*h1(vec2(lane,11.)))*(1.-W.z*.65);
  float botEdge=.05+.14*h1(vec2(lane,19.))+.16*W.z;
  if(v>topEdge||v<botEdge)discard;
  // Stroke-by-stroke breakup as the shockwave dissipates.
  float keep=1.08-W.z*1.28-.22*smoothstep(.55,1.,v);
  if(k>keep)discard;
  float x=(fract(a)-.5)*2.,y=(fract(q)-.5+(h1(id+3.)-.5)*.35)*2.;
  float br=vn(vec2(q*3.8,a*2.4)+id),hair=vn(vec2(q*7.5,a*1.7)+id);
  float e=pow(abs(x),2.4)*.82+y*y*.85+(br-.5)*.72;
  bool gap=e>.74;
  // Leave small breathing gaps between brush dabs so the dark night arena shows through the shield.
  if(gap&&(W.z>.18||v<.26||v>.74||h1(id+29.)<.68))discard;
  vec3 rawN=cross(dFdx(vP),dFdy(vP));
  vec3 N=dot(rawN,rawN)>1e-10?normalize(rawN):vec3(0.,1.,0.);
  vec3 V=normalize(uEye-vP);
  if(dot(N,V)<0.)N=-N;
  float rim=pow(1.-max(dot(N,V),0.),2.2);
  float crest=smoothstep(.45,.92,v);
  float t=.28+.48*crest+.26*rim+(k-.5)*.26+(hair-.5)*.16-W.z*.22;
  if(layer>.5)t-=.08;
  float heat=t;
  // Starry-night indigo & cerulean brush flecks tucked into the lower shield shadows.
  if(v<.42&&k>.80)heat=k>.91?-2.:-1.;
  vec3 c=paint(heat,t,hair)*(.64+.62*br);
  // Bright gilded-cream crest rim on the upper shield lip.
  c=mix(c,vec3(2.15,1.88,1.12),crest*step(.58,k)*.55*(1.-W.z*.5));
  if(gap)c*=vec3(.45,.28,.22);
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.38)),1.);
  o1=vec4(octE(N),1.,gap?.10:(.34+.60*br)*(1.-smoothstep(.48,.78,e)));
}
`;

/**
 * Ground starlight sunburst ring & inner swirl (`y > 0.03` strictly).
 * `spot`: (x, z, radius, open 0..1), `mood`: (coreFlag, spin, seed, yHeight).
 */
export const SUNBURST_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;in vec4 spot;in vec4 mood;
uniform mat4 uVP;
out vec2 vQ;out vec3 vP;flat out vec4 vSpot;flat out vec4 vMood;
void main(){
  vQ=corner;vSpot=spot;vMood=mood;
  float y=max(.035,mood.w);
  vP=vec3(spot.x+corner.x*spot.z,y,spot.y+corner.y*spot.z);
  gl_Position=spot.w>.005?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);
}
`;

export const SUNBURST_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}
in vec2 vQ;in vec3 vP;flat in vec4 vSpot;flat in vec4 vMood;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float r=length(vQ);
  if(r>=1.||r<.04||vSpot.w<=.005)discard;
  bool core=vMood.x>.5;
  float ang=atan(vQ.y,vQ.x)/6.2831853;
  float wob=(vn(vQ*3.4+vMood.z)-.5)*.14;
  float r1=r+wob*.22;
  if(r1>=1.)discard;
  if(core){
    // Inner counter-swirl anchoring the banisher's feet.
    if(r1<.08)discard;
    float swirl=ang+vMood.y-log(r1+.10)*.48+wob*.25;
    float lanes=12.,n0=swirl*lanes,lane=floor(n0),own=mod(lane,lanes);
    float a=r1*5.5+h1(vec2(own,vMood.z))*4.-vMood.y*2.2;
    vec2 id=vec2(floor(a)+own*19.,vMood.z*13.);float k=h1(id+17.);
    if(k>vSpot.w*(1.12-.72*r1))discard;
    float u=(fract(a)-.5)*2.,v=(fract(n0)-.5+(h1(id+3.)-.5)*.3)*2.;
    float br=vn(vec2(a*2.6,n0*6.)+id),hair=vn(vec2(a*1.5,n0*9.)+id);
    float e=u*u*.88+v*v*1.05+(br-.5)*.72;if(e>.84)discard;
    float heat=k>.82?-1.:(.42+.45*(1.-r1)+(hair-.5)*.22);
    vec3 c=paint(heat,heat,hair)*(.70+.54*br);
    o0=vec4(squash(mix(c,HORIZON,air(vP)*.45)),1.);
    o1=vec4(octE(vec3(0.,1.,0.)),1.,(.32+.58*br)*(1.-smoothstep(.52,.84,e)));
    return;
  }
  // Outer ground sunburst ring: strong radiating sunburst spokes + sweeping perimeter ring.
  float ringBand=smoothstep(.52,.78,r1)*(1.-smoothstep(.90,1.,r1));
  float rays=16.;
  float spoke=ang*rays+vMood.y*.45+wob*.55;
  float rayLane=floor(spoke),rayOwn=mod(rayLane,rays);
  float dash=r1*7.5-vMood.y*3.4+h1(vec2(rayOwn,vMood.z))*5.;
  vec2 id=vec2(floor(dash)*23.+rayOwn,vMood.z*11.);float k=h1(id+17.);
  // Keep both the outer ring crest and radiating sunburst strokes, fading out cleanly with open.
  float density=(.36+.78*ringBand)*vSpot.w*(1.-.45*smoothstep(.88,1.,r1));
  if(r1<.18||k>density)discard;
  float u=(fract(dash)-.5)*2.,v=(fract(spoke)-.5+(h1(id+5.)-.5)*.32)*2.;
  float br=vn(vec2(dash*2.5,spoke*5.5)+id),hair=vn(vec2(dash*1.8,spoke*8.5)+id);
  float e=u*u*.82+v*v*(1.25-.45*ringBand)+(br-.5)*.68;if(e>.82)discard;
  float heat=ringBand>.38?(.62+.34*ringBand+(hair-.5)*.20):(k>.74?-1.:k>.58?-2.:.44+.32*(1.-r1));
  vec3 c=paint(heat,heat,hair)*(.68+.56*br);
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.48)),1.);
  o1=vec4(octE(vec3(0.,1.,0.)),1.,(.30+.62*br)*(1.-smoothstep(.48,.82,e)));
}
`;

/**
 * Instanced 4-point cubic spline oil-brushstroke ribbons.
 * `soul` is (halfWidth, heat, flatFlag, seed).
 */
export const STROKE_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;in vec3 pa,pb,pc,pd;in vec4 soul;
uniform mat4 uVP;uniform vec3 uEye;
out vec2 vQ;out vec3 vP;flat out vec3 vH;
vec3 run(float u){float x=u*3.;return pa*(1.-x)*(2.-x)*(3.-x)/6.+pb*x*(2.-x)*(3.-x)/2.+pc*x*(x-1.)*(3.-x)/2.+pd*x*(x-1.)*(x-2.)/6.;}
void main(){
  float u=corner.x;
  vec3 p=run(u),way=run(u+.02)-run(u-.02);
  vec3 viewVec=uEye-p;
  vec3 to=soul.z>.5?vec3(0.,1.,0.):viewVec/max(length(viewVec),1e-5);
  vec3 over=cross(way,to);
  float len=length(over);
  over=len>1e-5?over/len:vec3(1.,0.,0.);
  float wide=soul.x*pow(max(sin(3.14159*pow(u,.70)),0.),.52);
  vP=p+over*wide*corner.y;
  // Guard floor clearance on flat ribbons as well.
  if(soul.z>.5)vP.y=max(vP.y,.035);
  vQ=vec2(u,corner.y);
  float far=length(pb-pa)+length(pc-pb)+length(pd-pc);
  vH=vec3(soul.y,soul.w,far/max(soul.x,1e-4));
  gl_Position=uVP*vec4(vP,1.);
}
`;

export const STROKE_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}
in vec2 vQ;in vec3 vP;flat in vec3 vH;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float n=vH.y;
  float br=vn(vec2(vQ.x*vH.z*.18+n,vQ.y*3.2+n*1.7));
  float hair=vn(vec2(vQ.x*vH.z*.07+n*3.,vQ.y*6.5+n));
  float grain=vn(vec2(vQ.x*vH.z*.55-n,vQ.y*2.2+n*5.));
  float e=vQ.y*vQ.y*.70+(br-.5)*.62+(grain-.5)*.40+smoothstep(.50,1.,vQ.x)*(hair*1.8-.42)+pow(max(0.,1.-vQ.x*9.),2.)*(.2+.9*vQ.y*vQ.y);
  if(e>.70)discard;
  float side=mod(floor(n*7.),2.)*2.-1.;
  float t=vH.x+(hair-.5)*.38+.14*vQ.y*side-.14*smoothstep(.35,1.,vQ.x)+.06;
  vec3 c=paint(vH.x,t,clamp(hair*1.2-.1+.2*vQ.y*side,0.,1.));
  o0=vec4(squash(mix(c*(.68+.60*br),HORIZON,air(vP)*.4)),1.);
  o1=vec4(.5,.5,1.,(.28+.72*hair)*(1.-smoothstep(.35,.70,e)));
}
`;

/** Swirling golden four-point star-motes, half light and half shade. */
export const SPARK_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;in vec4 at;in vec2 soul;
uniform mat4 uVP;uniform vec3 uRight,uUp;
out vec2 vQ;flat out vec2 vH;
void main(){
  float c=cos(soul.y),s=sin(soul.y);
  vQ=corner;vH=soul;
  vec2 q=mat2(c,s,-s,c)*corner;
  vec3 p=at.xyz+(uRight*q.x+uUp*q.y)*at.w;
  p.y=max(p.y,.035);
  gl_Position=uVP*vec4(p,1.);
}
`;

export const SPARK_FRAGMENT = /* glsl */ `${HEAD}
${WARMTH}
in vec2 vQ;flat in vec2 vH;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  vec2 a=abs(vQ);if(a.y>a.x)a=a.yx;
  float edge=.30*(1.-a.x)*(1.-a.x)+.02*(1.-a.x);
  if(a.y>edge&&length(vQ)>.24)discard;
  float half_=sign(vQ.x*vQ.y)*(abs(vQ.y)>abs(vQ.x)?-1.:1.);
  float hot=1.-smoothstep(.04,.40,length(vQ));
  vec3 c=paint(vH.x,vH.x+.14*half_,.5+.4*half_);
  c=mix(c*1.18,vec3(2.35,2.15,1.55),hot);
  o0=vec4(c/(1.+.35*c),1.);
  o1=vec4(.5,.5,1.,.52);
}
`;

/**
 * Flames of the sanctuary (upgraded Stand Tall), painted like his cypresses: every one a bundle of strokes that winds upwards.
 * `at`: (x, y of its foot, z, height), `soul`: (half its width, seconds, how much of it is left 0..1, seed). They turn to the eye about the upright.
 */
export const FLAME_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;in vec4 at,soul;
uniform mat4 uVP;uniform vec3 uEye;
out vec2 vQ;out vec3 vP;flat out vec3 vSoul;
void main(){
  vec2 to=uEye.xz-at.xz;to/=max(length(to),1e-4);
  float y=corner.y*.5+.5,side=corner.x*1.7*soul.x;
  vQ=vec2(corner.x*1.7,y);vSoul=soul.yzw;
  vP=vec3(at.x+to.y*side,max(.04,at.y+y*at.w),at.z-to.x*side);
  // None stands right before the lens.
  float room=smoothstep(.9,1.7,length(uEye.xz-at.xz));
  gl_Position=soul.z*room>.02&&at.w>.03?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);
}
`;

export const FLAME_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}
in vec2 vQ;in vec3 vP;flat in vec3 vSoul;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float y=vQ.y,t=vSoul.x,left=vSoul.y,n=vSoul.z;
  // It sways, and the more the higher up.
  float x=vQ.x-(sin(y*3.6-t*3.1+n*2.)*.42+sin(y*8.-t*5.3+n)*.13)*y;
  // One long tongue and a shorter one at each side of it; they part from each other above the foot.
  float body=1.,reach=1.;
  for(int i=0;i<3;i++){
    float k=float(i)-1.,tall=i==1?1.:.56+.18*sin(t*2.3+n*3.+k*2.);
    float h=y/tall;if(h>=1.)continue;
    float mid=k*(.34+.62*y)+(i==1?0.:sin(h*5.-t*4.+k+n)*.10*h);
    float broad=(i==1?.86:.60)*pow(h+.04,.38)*pow(1.-h,.95)*1.5;
    float d=abs(x-mid)/max(broad,.001);
    if(d<body){body=d;reach=h;}
  }
  float core=1.-body;
  // Long bristle strokes run up it.
  float lane=x*5.5+(vn(vec2(x*2.+n,y*5.-t*1.6))-.5)*1.6,row=floor(lane);
  float along=y*2.6-t*1.9+h1(vec2(row,n))*7.;
  vec2 id=vec2(row+n*13.,floor(along));float k=h1(id+17.);
  float u=(fract(along)-.5)*2.,v=(fract(lane)-.5)*2.;
  float br=vn(vec2(along*2.6,lane*6.)+id),hair=vn(vec2(along*1.1,lane*10.)+id);
  float e=u*u*.45+v*v*.70+(br-.5)*.70;
  // They tear its edge and its tips, and in the end the whole of it.
  if(core<max(.02,(br-.5)*.5+.06)||k>left*1.3+.02)discard;
  float heat=.10+.72*smoothstep(.05,.85,core)*(1.-.55*reach)+(k-.5)*.26+(hair-.5)*.22;
  vec3 c=paint(heat,heat,hair);
  if(core<.40&&k>.80)c=paint(-1.,0.,hair)*.8;
  c*=mix(1.,.62,smoothstep(.55,.95,e))*(.80+.36*hair);
  bool gap=e>.95;float s=clamp(x,-1.,1.);
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.32)),1.);
  o1=vec4(.5+.16*s,.5,1.,gap?.12:(.34+.58*hair)*(1.-smoothstep(.45,.74,e)));
}
`;

/** Lingering golden sanctuary sigil ring on the arena floor (`uSanctuary`: x, z, radius, open; `uSancMood`: time, fade, 0, 0). */
export const SANCTUARY_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;
uniform mat4 uVP;
uniform vec4 uSanctuary;
uniform vec2 uSancMood;
out vec2 vQ;out vec3 vP;
void main(){
  vQ=corner;
  vP=vec3(uSanctuary.x+corner.x*uSanctuary.z,.048,uSanctuary.y+corner.y*uSanctuary.z);
  gl_Position=uSanctuary.w>.01?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);
}
`;

export const SANCTUARY_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}
in vec2 vQ;in vec3 vP;
uniform vec4 uSanctuary;
uniform vec2 uSancMood;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float r=length(vQ),open=uSanctuary.w,t=uSancMood.x;
  if(r>=1.||r<.06||open<=.01)discard;
  float ang=atan(vQ.y,vQ.x);
  // Hand-painted brushstroke wobble so the sanctuary sigil looks painted in oils, never vector-sharp!
  float wob=(vn(vQ*5.5+t*.3)-.5)*.075;
  float r1=r+wob*.35;
  float outerRim=smoothstep(.86,.94,r1)*(1.-smoothstep(.975,1.,r1));
  float innerRim=smoothstep(.72,.78,r1)*(1.-smoothstep(.82,.87,r1));
  // Within them a wreath of eight petals turns the other way.
  float starPoly=abs(r1-.55-.055*cos(8.*(ang+t*.22))+wob*.4);
  float sigilLine=1.-smoothstep(.012,.052,starPoly);
  // Painterly curved brush cells along concentric rings
  float segs=floor(14.+r1*26.);
  float cellA=fract(ang/6.2831853+t*.03)*segs;
  float cellR=r1*14.;
  vec2 id=vec2(floor(cellA),floor(cellR));
  float br=vn(vec2(cellA*2.4,cellR*5.5)+id);
  float hair=vn(vec2(cellA*4.5,cellR*8.5)+id);
  float u=(fract(cellA)-.5)*2.,v=(fract(cellR)-.5)*2.;
  float dab=u*u*.72+v*v*.92+(br-.5)*.65;
  float pattern=max(max(outerRim*1.25,innerRim*.92),sigilLine*.95);
  if(pattern<.12||dab>.88)discard;
  if(h1(id+7.)>pattern*open*1.35)discard;
  float pulse=.88+.14*sin(t*4.2-r1*5.);
  float heat=.52+.42*outerRim+.24*sigilLine+(hair-.5)*.24;
  vec3 c=warmth(heat)*(.66+.64*br)*pulse;
  if(innerRim>.38&&h1(id+13.)>.55)c=mix(c,vec3(.42,.66,1.38),.52);
  c*=open;
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.38)),1.);
  o1=vec4(octE(vec3(0.,1.,0.)),1.,(.34+.58*hair)*(1.-smoothstep(.52,.88,dab)));
}
`;
