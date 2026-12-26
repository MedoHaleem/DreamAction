import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";

/**
 * GLSL3 painterly Van Gogh shaders for Weighted Blanket:
 * - twilight-indigo quilted wool & starlit periwinkle strokes paired with warm amber / stitched gold
 * - MRT outputs (o0 linear squashed colour, o1 encoded normal + paint height) matching TownView
 * - translucency achieved via spaced impasto strokes & organic discard gaps (NoBlending)
 */

const HEAD = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
`;

/**
 * Two-family palette so strokes never pass through muddy mid-tones:
 * - tone < 0 : deep twilight indigo (-1.0) -> royal midnight (-0.5) -> moonlit periwinkle (-0.1)
 * - tone >= 0: warm amber (0.2) -> stitched honey gold (0.6) -> pale starlight gold (1.0)
 */
export const PALETTE = /* glsl */ `
vec3 goldTone(float t){t=clamp(t,0.,1.);
  vec3 c=mix(vec3(.780,.340,.065),vec3(1.360,.740,.150),smoothstep(0.,.40,t));
  c=mix(c,vec3(1.740,1.180,.340),smoothstep(.35,.75,t));
  return mix(c,vec3(2.150,1.860,1.120),smoothstep(.70,1.,t));}
vec3 indigoTone(float k){k=clamp(k,0.,1.);
  vec3 c=mix(vec3(.042,.058,.205),vec3(.105,.155,.430),smoothstep(0.,.42,k));
  c=mix(c,vec3(.235,.285,.690),smoothstep(.38,.78,k));
  return mix(c,vec3(.560,.590,1.080),smoothstep(.74,1.,k));}
vec3 blanketPaint(float tone,float shift,float hair){
  return tone>=0.?goldTone(tone+shift):indigoTone(1.+tone+shift*.65+(hair-.5)*.22);}
`;

/**
 * Quilted floor anchor disc centered on hero: `spot` is (x, z, radius, open),
 * `mood` is (spin, breath, seed). Keeps the interior airy and highlights the 3.5 m slowing boundary.
 */
export const FLOOR_VERTEX = /* glsl */ `
${HEAD}
in vec2 corner;in vec4 spot;in vec3 mood;
uniform mat4 uVP;
out vec2 vQ;out vec3 vP;flat out vec4 vSpot;flat out vec3 vMood;
void main(){
  vQ=corner;vSpot=spot;vMood=mood;
  vP=vec3(spot.x+corner.x*spot.z,.040,spot.y+corner.y*spot.z);
  gl_Position=uVP*vec4(vP,1.);
}
`;

export const FLOOR_FRAGMENT = /* glsl */ `
${HEAD}
${NOISE}${LIGHT}${PALETTE}
in vec2 vQ;in vec3 vP;flat in vec4 vSpot;flat in vec3 vMood;
uniform vec2 uPulse; // (pulseRadiusFrac 0..1, pulseStrength 0..1)
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float r=length(vQ),open=clamp(vSpot.w,0.,1.);
  if(r>=1.||open<=.002)discard;
  float reach=smoothstep(0.,1.,open);
  if(r>mix(.25,1.,reach))discard;
  float c0=cos(vMood.x),s0=sin(vMood.x);
  vec2 q=mat2(c0,-s0,s0,c0)*vQ;
  float ang=atan(q.y,q.x)/6.2831853+.5;
  float rim=smoothstep(.82,.96,r)*(1.-smoothstep(.975,1.,r));
  float band=smoothstep(.87,.95,r);
  // The pulse is a ripple: a few rows of long strokes, one behind the other, pale gold in front and dusk at the back.
  float behind=(uPulse.x-r)/.030+(vn(q*5.+vMood.z)-.5)*1.9;
  if(uPulse.y>.02&&behind>0.&&behind<5.){
    float row=floor(behind),many=17.+row*3.;
    float along=fract(ang+row*.137+h1(vec2(row,5.))+(mod(row,2.)*2.-1.)*uPulse.x*.05)*many;
    vec2 at=vec2(floor(along)+row*83.,3.);float pick=h1(at+23.);
    float pu=(fract(along)-.5)*2.,pv=(fract(behind)-.5)*2.+(h1(at+7.)-.5)*.6+pu*.55;
    float pb=vn(vec2(along*5.,behind*5.)+at),ph=vn(vec2(along*2.2,behind*9.)+at);
    float pe=pow(abs(pu),2.2)*.70+pv*pv*(1.05+.12*row)+(pb-.5)*.75;
    if(pe<.80&&pick<uPulse.y*(1.05-row*.14)){
      float tone=row<.5?.90:row<1.5?.66:row<2.5?.40:row<3.5?-.10:-.42;
      if(pick*7.>6.*uPulse.y)tone=-.16;
      vec3 c=blanketPaint(tone,(ph-.5)*.34,ph)*(.62+.62*pb);
      o0=vec4(squash(mix(c,HORIZON,air(vP)*.42)),1.);
      o1=vec4(octE(vec3(0.,1.,0.)),1.,(.30+.62*ph)*(1.-smoothstep(.45,.80,pe)));
      return;
    }
  }
  // Concentric woven indigo brushstrokes around the perimeter and airy quilt strokes inside.
  float rings=16.,rn=r*rings+(vn(q*4.5+vMood.z)-.5)*.32;
  float ring=floor(rn),seg=max(10.,floor(14.+ring*5.2));
  float sn=fract(ang+h1(vec2(ring,vMood.z))*1.7+(mod(ring,2.)*2.-1.)*vMood.x*.08)*seg;
  vec2 id=vec2(floor(sn)+ring*41.,vMood.z*19.);
  float k=h1(id+11.);
  // Quilted diamond grid lines softly woven across the interior.
  vec2 dg=mat2(.7071,.7071,-.7071,.7071)*q*4.6;
  vec2 df=abs(fract(dg)-.5);
  float seam=1.-smoothstep(.02,.08,min(df.x,df.y));
  float keep=mix(.14,.94,band)+seam*.20*(1.-band);
  float u=(fract(sn)-.5)*2.,v=(fract(rn)-.5)*2.+(h1(id+3.)-.5)*.28;
  float br=vn(vec2(sn*2.6,rn*8.5)+id),hair=vn(vec2(sn*2.0,rn*10.5)+id);
  float e=u*u*.78+v*v*1.08+(br-.5)*.64;
  if(k>keep*open||e>.86)discard;
  bool isGold=(band>.55&&k<.34)||(seam>.5&&k<.42&&r>.30);
  float tone=isGold?(.42+.38*k+.12*vMood.y):(-.92+.54*k+.18*rim);
  vec3 c=blanketPaint(tone,(hair-.5)*.24,hair)*(.70+.50*br);
  c*=mix(.74,1.18,rim+seam*.22)*(.90+.16*vMood.y);
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.42)),1.);
  o1=vec4(octE(vec3(0.,1.,0.)),1.,(.30+.60*br)*(1.-smoothstep(.52,.86,e)));
}
`;

/**
 * 4-point Lagrange cubic curved oil-brushstroke ribbon.
 * `soul` = (halfWidth, tone, flatFlag, seed).
 */
export const STROKE_VERTEX = /* glsl */ `
${HEAD}
in vec2 corner;in vec3 pa,pb,pc,pd;in vec4 soul;
uniform mat4 uVP;uniform vec3 uEye;
out vec2 vQ;out vec3 vP;flat out vec3 vH;flat out float vFlat;
vec3 run(float u){
  float x=u*3.;
  return pa*(1.-x)*(2.-x)*(3.-x)/6.+pb*x*(2.-x)*(3.-x)/2.+pc*x*(x-1.)*(3.-x)/2.+pd*x*(x-1.)*(x-2.)/6.;
}
void main(){
  float u=corner.x;
  vec3 p=run(u),way=run(u+.02)-run(u-.02);
  vec3 to=soul.z>.5?vec3(0.,1.,0.):normalize(uEye-p);
  vec3 over=cross(way,to);
  over/=max(length(over),1e-5);
  float wide=soul.x*pow(max(sin(3.14159265*pow(u,.76)),0.),.52);
  vP=p+over*wide*corner.y;
  vP.y=max(vP.y,.015);
  vQ=vec2(u,corner.y);
  float far=length(pb-pa)+length(pc-pb)+length(pd-pc);
  vH=vec3(soul.y,soul.w,far/max(soul.x,1e-4));
  vFlat=soul.z;
  gl_Position=uVP*vec4(vP,1.);
}
`;

export const STROKE_FRAGMENT = /* glsl */ `
${HEAD}
${NOISE}${LIGHT}${PALETTE}
in vec2 vQ;in vec3 vP;flat in vec3 vH;flat in float vFlat;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float n=vH.y;
  float span=min(vH.z,45.);
  float br=vn(vec2(vQ.x*span*.20+n,vQ.y*3.4+n*1.7));
  float hair=vn(vec2(vQ.x*span*.09+n*3.1,vQ.y*6.8+n));
  float grain=vn(vec2(vQ.x*span*.52-n,vQ.y*2.3+n*4.7));
  // Tapered oil-brush edges with dry bristle split at the lifted tip.
  float e=vQ.y*vQ.y*.72+(br-.5)*.56+(grain-.5)*.34+smoothstep(.54,1.,vQ.x)*(hair*1.55-.36)+pow(max(0.,1.-vQ.x*9.5),2.)*(.18+.85*vQ.y*vQ.y);
  if(e>.72)discard;
  float side=mod(floor(n*7.),2.)*2.-1.;
  float shift=(hair-.5)*.36+.12*vQ.y*side-.10*smoothstep(.45,1.,vQ.x);
  vec3 c=blanketPaint(vH.x,shift,clamp(hair*1.15-.08+.18*vQ.y*side,0.,1.));
  c*=.68+.58*br;
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.36)),1.);
  vec3 N=vFlat>.5?vec3(0.,1.,0.):normalize(uEye-vP);
  o1=vec4(octE(N),1.,(.28+.70*hair)*(1.-smoothstep(.38,.72,e)));
}
`;

/**
 * Painted 4-point warm amber & starlit-gold motes and constellation knots.
 * `at` = (x, y, z, size), `soul` = (tone, turn).
 */
export const MOTE_VERTEX = /* glsl */ `
${HEAD}
in vec2 corner;in vec4 at;in vec2 soul;
uniform mat4 uVP;uniform vec3 uRight,uUp;
out vec2 vQ;flat out vec2 vH;
void main(){
  float c=cos(soul.y),s=sin(soul.y);
  vQ=corner;vH=soul;
  vec2 q=mat2(c,s,-s,c)*corner;
  vec3 p=at.xyz+(uRight*q.x+uUp*q.y)*at.w;
  p.y=max(p.y,.015);
  gl_Position=uVP*vec4(p,1.);
}
`;

export const MOTE_FRAGMENT = /* glsl */ `
${HEAD}
${PALETTE}
in vec2 vQ;flat in vec2 vH;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  vec2 a=abs(vQ);if(a.y>a.x)a=a.yx;
  float edge=.30*(1.-a.x)*(1.-a.x)+.02*(1.-a.x);
  if(a.y>edge&&length(vQ)>.23)discard;
  float facet=sign(vQ.x*vQ.y)*(abs(vQ.y)>abs(vQ.x)?-1.:1.);
  float hot=1.-smoothstep(.05,.42,length(vQ));
  vec3 c=blanketPaint(vH.x,.14*facet,.5+.38*facet);
  c=mix(c*1.15,vec3(2.35,2.08,1.42),hot);
  o0=vec4(c/(1.+.35*c),1.);
  o1=vec4(.5,.5,1.,.55);
}
`;
