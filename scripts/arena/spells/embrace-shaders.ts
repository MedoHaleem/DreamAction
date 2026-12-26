import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";

/** What Embrace is painted with: strokes of light, bright and apart, in gold over violet as on the card. */

const HEAD = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
`;
/** From violet shade over orange and gold to white. */
const WARMTH = /* glsl */ `
vec3 warmth(float t){t=clamp(t,0.,1.);
  vec3 c=mix(vec3(.050,.022,.150),vec3(.230,.080,.400),smoothstep(0.,.22,t));
  c=mix(c,vec3(.800,.270,.050),smoothstep(.18,.36,t));
  c=mix(c,vec3(1.40,.610,.085),smoothstep(.36,.58,t));
  c=mix(c,vec3(1.72,1.05,.260),smoothstep(.64,.82,t));
  return mix(c,vec3(2.10,1.78,1.05),smoothstep(.80,1.,t));}
// Beside the gold: lavender for -1 and the green of the night sky for -2.
vec3 paint(float heat,float t,float hair){return heat>=0.?warmth(t):heat>-1.5?mix(vec3(.34,.20,.90),vec3(.92,.78,1.50),hair):mix(vec3(.02,.15,.24),vec3(.16,.62,.62),hair);}
`;

export const ARM_VERTEX = (bones: number): string => /* glsl */ `${HEAD}
in vec3 position,normal;in vec4 brush,joint;
uniform mat4 uVP;uniform vec3 uEye;uniform float uContour;uniform vec4 uBones[${bones * 3}];
out vec3 vP,vN;out vec3 vB;flat out vec2 vS;
mat4 bone(float i){int k=int(i+.5)*3;return transpose(mat4(uBones[k],uBones[k+1],uBones[k+2],vec4(0.,0.,0.,1.)));}
void main(){mat4 m=bone(joint.x)*(1.-joint.z)+bone(joint.y)*joint.z;vec3 p=(m*vec4(position,1.)).xyz;
  vN=normalize(transpose(inverse(mat3(m)))*normal);p+=vN*uContour*length(p-uEye);vP=p;vB=vec3(brush.xy,joint.w);vS=brush.zw;gl_Position=uVP*vec4(p,1.);}
`;

/** Long strokes that run along the limb and wind around it a little. */
const LIMB = /* glsl */ `
in vec3 vP,vN;in vec3 vB;flat in vec2 vS;
uniform float uGone,uSize,uSide,uTime;
struct Lick{float rnd,edge,bristle,keep,own;}; // own: how much of its own colour shows, which runs out at its ends
Lick lick(){float digit=step(2.5,vS.y),side=fract(vB.y+(1.-digit)*(vB.x*.16+.03*sin(vB.x*6.)))*vS.x,col=floor(side),a=vB.x*(2.6+digit*1.2+1.5*h1(vec2(col,vS.y+9.)))+h1(vec2(col,vS.y+uSide*7.))*3.;
  vec2 id=vec2(floor(a)+vS.y*13.,col+uSide*31.);float u=(fract(a)-.5)*2.,v=(fract(side)-.5)*2.+(h1(id+3.)-.5)*.5+u*u*.4;
  float br=vn(vec2(a*2.6,side*6.)+id);return Lick(h1(id+17.),u*u*.6+v*v*.8+(br-.5)*.6,br,h1(id+41.),1.-smoothstep(.45,.98,abs(u)+(br-.5)*.7));}
// Down by the floor, and when it goes, the arm is made of loose strokes; it goes from the shoulder up, the fingertips last.
bool lost(Lick s){float low=1.-smoothstep(0.,.5*uSize,vP.y),gone=clamp(uGone*1.9-vB.x*.34,0.,1.)*1.12,loose=max(low*.5,gone);
  return vP.y<.015||(s.keep<loose&&(s.keep<loose-.12||s.edge>.25))||(s.edge>.95&&s.rnd<max(low*.9,gone*2.5));}
`;

export const ARM_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}${LIMB}
uniform vec4 uStar;uniform vec3 uRight,uUp;uniform vec2 uWave;uniform float uRadiant;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){Lick s=lick();if(lost(s))discard;
  if(uRadiant>1.5&&s.edge>.64&&s.rnd<.48)discard;
  vec3 N=normalize(vN),V=normalize(uEye-vP),to=uStar.xyz-vP;float gap=length(to);
  // The light comes from above and grazes: what looks up is gold, what looks down is violet, and the edge glows.
  float key=smoothstep(-.35,1.,dot(N,normalize(uUp-uRight*.30+V*.10))),rim=pow(1.-max(dot(N,V),0.),3.);
  float star=uStar.w*max(dot(N,to/gap),0.)/(1.+7.*gap*gap/(uSize*uSize));
  float wave=pow(.5+.5*sin(vB.x*5.-uTime*7.),8.),front=(vB.x-uWave.x)/.3;
  float t=.10+.52*key+.30*rim*(.35+.65*key)+.34*star+.07*wave+(s.rnd-.5)*.22*s.own+vB.z*.70-smoothstep(.55,1.05,s.edge)*.15;
  t+=.20*(1.-smoothstep(0.,.45*uSize,vP.y))+.35*uGone+.45*uWave.y*exp(-front*front);
  if(uRadiant>.5)t+=.14+.22*rim+.08*wave;
  // Bristles drag through every stroke.
  float hair=vn(vec2(vB.x*3.+s.rnd*40.,vB.y*vS.x*4.5));t+=(hair-.5)*.13;
  vec3 c=warmth(t)*(.62+.40*s.bristle+.36*hair);
  if(uRadiant>1.5){
    // The second pair of arms is of the night: deep blue in the shade, starlight on top, and gold along the edge.
    vec3 shadowCol=vec3(.07,.09,.50);
    vec3 midCol=vec3(.20,.52,1.22);
    vec3 goldRim=vec3(1.65,1.25,.52);
    vec3 ghost=mix(shadowCol,midCol,smoothstep(.15,.72,t));
    ghost=mix(ghost,vec3(.85,1.12,1.45),smoothstep(.62,.95,t)*.8);
    ghost=mix(ghost,goldRim,smoothstep(.38,.72,rim+t*.22));
    c=ghost*(.62+.54*s.bristle+.28*hair);
  }else if(uRadiant>.5){
    c=mix(c,vec3(1.95,1.62,.88),rim*.32);
  }
  if(vS.y>2.5){float len=vS.y<3.5?.36:vS.y<4.5?.40:vS.y<5.5?.37:vS.y<6.5?.29:.38;
    vec2 n=vec2((vB.x-2.3)/len-.34-.905,fract(vB.y)-.75)/vec2(.062,.125);float r=dot(n,n)+.35*n.x*n.x*step(n.x,0.);
    if(r<1.)c=mix(c,warmth(.62+.36*key)*vec3(1.,.92,1.05),.85);else if(r<1.5)c*=.55;}
  // Moonlight and the green of the night sky in the shade, as on the card.
  if(t<.30&&s.rnd>.72)c=mix(c,s.rnd>.88?vec3(.36,.30,.95):vec3(.05,.24,.40),.66*s.own);
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.4)),1.);o1=vec4(octE(N),1.,(.3+.6*s.bristle)*(1.-smoothstep(.7,1.1,s.edge)));}
`;
export const ARM_LINE = /* glsl */ `${HEAD}
${NOISE}${LIMB}
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){Lick s=lick();if(vP.y<.3*uSize||uGone>.12||lost(s))discard;
  o0=vec4(vec3(.050,.018,.120)*(.7+.8*s.bristle),1.);o1=vec4(.5,.5,1.,.3+.4*s.bristle);}
`;

/** Rings of light that turn on the floor. `spot` is x, z, radius and how open it is; `mood` is violet to gold, its turn and its own number. */
export const POOL_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;in vec4 spot;in vec3 mood;
uniform mat4 uVP;out vec2 vQ;out vec3 vP;flat out vec4 vSpot;flat out vec3 vMood;
void main(){vQ=corner;vSpot=spot;vMood=mood;vP=vec3(spot.x+corner.x*spot.z,.018+.012*mood.x,spot.y+corner.y*spot.z);gl_Position=uVP*vec4(vP,1.);}
`;
export const POOL_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}
in vec2 vQ;in vec3 vP;flat in vec4 vSpot;flat in vec3 vMood;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
// Three arms of a whirl like those of the night sky: gold on the crest, violet and green behind it, and dark floor between them.
void main(){float r=length(vQ);if(r>=1.||r>vSpot.w)discard;
  float hand=sign(vMood.y),wind=atan(vQ.y,vQ.x)/6.2831853*hand+abs(vMood.y),out_=log(r+.07);
  float wob=(vn(vQ*3.+vMood.z)-.5)*.16,fine=max(1.,floor(vSpot.z/.5+.5));
  float zone=r<.2?1.:r<.46?2.:4.,lanes=3.*max(1.,floor(zone*min(fine,3.)+.5));
  float swirl=wind-out_*.52+wob*.3,n0=swirl*lanes,lane=floor(n0),own=mod(lane,lanes);
  float a=out_*(zone<1.5?2.4:zone<2.5?4.2:7.)+h1(vec2(own,vMood.z))*3.-abs(vMood.y)*1.5;vec2 id=vec2(floor(a)+zone*37.,own+vMood.z*17.);float k=h1(id+17.);
  float crest=fract(swirl*3.+(k-.5)*.16);
  if(k>(crest<.62?1.02:.34)-.5*smoothstep(.72,1.,r)-(1.-min(vSpot.w,1.))*.5)discard;
  float u=(fract(a)-.5)*2.,v=(fract(n0)-.5)*2.+(h1(id+3.)-.5)*.3+u*u*.25,br=vn(vec2(a*2.4,n0*7.)+id),hair=vn(vec2(a*1.6,n0*9.)+id);
  float e=u*u*.9+v*v*1.15+(br-.5)*.75;if(e>.88)discard;
  float heat=crest<.12?.42:crest<.28?.80:crest<.40?.52:crest<.50?.22:crest<.60?-1.:h1(id+5.)>.5?-2.:.14;
  if(vMood.x>.5&&heat<.3)heat=k>.5?.36:.62;
  vec3 c=paint(heat,heat+(hair-.5)*.30-.12*r,hair)*(.7+.5*br);
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.5)),1.);o1=vec4(octE(vec3(0.,1.,0.)),1.,(.3+.6*br)*(1.-smoothstep(.55,.88,e)));}
`;

/** Long loose strokes, each a curve through four points; `soul` is half its width, its heat, whether it lies flat, and a number of its own. */
export const STROKE_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;in vec3 pa,pb,pc,pd;in vec4 soul;
uniform mat4 uVP;uniform vec3 uEye;out vec2 vQ;out vec3 vP;flat out vec3 vH;
// Through all four, evenly.
vec3 run(float u){float x=u*3.;return pa*(1.-x)*(2.-x)*(3.-x)/6.+pb*x*(2.-x)*(3.-x)/2.+pc*x*(x-1.)*(3.-x)/2.+pd*x*(x-1.)*(x-2.)/6.;}
void main(){float u=corner.x;vec3 p=run(u),way=run(u+.02)-run(u-.02),to=soul.z>.5?vec3(0.,1.,0.):normalize(uEye-p),over=cross(way,to);
  over/=max(length(over),1e-5);
  // Laid on thick, drawn out thin.
  float wide=soul.x*pow(max(sin(3.14159*pow(u,.72)),0.),.55);
  vP=p+over*wide*corner.y;vQ=vec2(u,corner.y);float far=length(pb-pa)+length(pc-pb)+length(pd-pc);vH=vec3(soul.y,soul.w,far/max(soul.x,1e-4));gl_Position=uVP*vec4(vP,1.);}
`;
export const STROKE_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}${LIGHT}${WARMTH}
in vec2 vQ;in vec3 vP;flat in vec3 vH;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float n=vH.y,br=vn(vec2(vQ.x*vH.z*.18+n,vQ.y*3.2+n*1.7)),hair=vn(vec2(vQ.x*vH.z*.07+n*3.,vQ.y*6.5+n)),grain=vn(vec2(vQ.x*vH.z*.55-n,vQ.y*2.2+n*5.));
  // Ragged at the sides, broken where the paint ran thin, and split into hairs where it runs out.
  float e=vQ.y*vQ.y*.70+(br-.5)*.62+(grain-.5)*.40+smoothstep(.50,1.,vQ.x)*(hair*1.8-.42)+pow(max(0.,1.-vQ.x*9.),2.)*(.2+.9*vQ.y*vQ.y);if(e>.70)discard;
  // Two colours were on the brush: one side is warmer, and it cools as it goes.
  float side=mod(floor(n*7.),2.)*2.-1.,t=vH.x+(hair-.5)*.42+.13*vQ.y*side-.16*smoothstep(.35,1.,vQ.x)+.05;
  vec3 c=paint(vH.x,t,clamp(hair*1.2-.1+.2*vQ.y*side,0.,1.));
  o0=vec4(squash(mix(c*(.66+.62*br),HORIZON,air(vP)*.4)),1.);o1=vec4(.5,.5,1.,(.25+.75*hair)*(1.-smoothstep(.35,.70,e)));}
`;

/** Little stars of four points, half light and half shade. `at` is where and how big, `soul` its heat and how far it is turned. */
export const SPARK_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;in vec4 at;in vec2 soul;uniform mat4 uVP;uniform vec3 uRight,uUp;out vec2 vQ;flat out vec2 vH;
void main(){float c=cos(soul.y),s=sin(soul.y);vQ=corner;vH=soul;vec2 q=mat2(c,s,-s,c)*corner;gl_Position=uVP*vec4(at.xyz+(uRight*q.x+uUp*q.y)*at.w,1.);}
`;
export const SPARK_FRAGMENT = /* glsl */ `${HEAD}
${WARMTH}
in vec2 vQ;flat in vec2 vH;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec2 a=abs(vQ);if(a.y>a.x)a=a.yx;float edge=.30*(1.-a.x)*(1.-a.x)+.02*(1.-a.x);if(a.y>edge&&length(vQ)>.24)discard;
  float half_=sign(vQ.x*vQ.y)*(abs(vQ.y)>abs(vQ.x)?-1.:1.),hot=1.-smoothstep(.05,.4,length(vQ));
  vec3 c=paint(vH.x,vH.x+.14*half_,.5+.4*half_);c=mix(c*1.15,vec3(2.3,2.1,1.5),hot);o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,.5,1.,.5);}
`;

/** The star of the card: eight points, each half light and half shade, in a ring of pale strokes, and long painted rays that grow with every beat. */
export const STAR_VERTEX = /* glsl */ `${HEAD}
in vec2 corner;uniform mat4 uVP;uniform vec3 uEye,uRight,uUp;uniform vec4 uStar;uniform float uWide;out vec2 vQ;
void main(){vQ=corner*3.6;vec3 to=normalize(uEye-uStar.xyz);
  gl_Position=uVP*vec4(uStar.xyz+to*uWide*.25+(uRight*corner.x+uUp*corner.y)*uWide*3.6,1.);}
`;
export const STAR_FRAGMENT = /* glsl */ `${HEAD}
${NOISE}
in vec2 vQ;uniform vec4 uStar;uniform float uTime,uBeat;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
// How far inside a star of four points; the second value tells the two halves of a point apart.
vec2 points(vec2 p,float tip,float waist){vec2 a=abs(p);if(a.y>a.x)a=a.yx;float edge=a.y-waist*(1.-a.x/tip)*1.;
  return vec2(-edge-max(a.x-tip,0.)*9.,sign(p.x*p.y)*(abs(p.y)>abs(p.x)?-1.:1.));}
void main(){float r=length(vQ),br=vn(vQ*vec2(9.,9.)+uTime*.5);vec3 c;float high;
  // One brush stroke after the other along sixteen rays: gold near the star, orange and violet far out.
  float turn=atan(vQ.y,vQ.x)/6.2831853*16.+.5,ray=mod(floor(turn),16.),of=mod(ray,4.)<.5?1.:mod(ray,2.)<.5?.72:.5;
  float reach=(1.5+1.9*of*(.62+.38*uBeat))*(.92+.16*h1(vec2(ray,3.))),aside=(fract(turn)-.5)*6.2831853/16.*r+(vn(vec2(r*4.,ray*5.))-.5)*.03;
  float dash=r*1.05-uTime*.9+ray*.37,du=(fract(dash)-.5)*2.,thick=(.036+.044*of)*(1.-.75*r/reach);
  float re=aside*aside/(thick*thick)+pow(abs(du),6.)*.8+(vn(vec2(dash*3.,aside*60.))-.5)*.7;
  const float D=.70710678;vec2 q=mat2(D,D,-D,D)*vQ;
  vec2 big=points(vQ,1.,.20),small=points(q,.60,.24);
  if(big.x>0.||small.x>0.){float half_=big.x>0.?big.y:small.y,hot=1.-smoothstep(.02,.40,r);
    c=mix(half_>0.?vec3(1.75,1.20,.38):vec3(1.05,.52,.10),vec3(2.5,2.25,1.5),hot);if(big.x<=0.)c*=.86;c*=.85+.3*br;high=.3+.5*br;}
  else if(r>.55&&r<reach&&re<.8){float g=r/reach;c=mix(mix(vec3(1.9,1.5,.72),vec3(1.35,.62,.10),smoothstep(.25,.6,g)),vec3(.55,.30,1.05),smoothstep(.62,.95,g));c*=.75+.5*br;high=(.4+.5*br)*(1.-smoothstep(.5,.8,re));}
  else{if(r>2.05)discard;float spin=uTime*.05;
    if(r<.22)discard;
    float rings=8.,n0=r*rings+(vn(vQ*2.5)-.5)*.5,ring=floor(n0),n=5.+floor(ring*2.3);
    float a=fract(atan(vQ.y,vQ.x)/6.2831853+h1(vec2(ring,4.))+(mod(ring,2.)*2.-1.)*spin)*n;vec2 id=vec2(floor(a)+ring*31.,9.);
    bool halo=ring>5.5&&ring<7.5;float keep=ring<6.?.03:halo?(ring<6.5?.85:.60):ring<10.?.10:.03;
    if(h1(id+17.)>keep*uStar.w)discard;
    float u=(fract(a)-.5)*2.,v=(fract(n0)-.5)*2.+u*u*.2;float b=vn(vec2(a*2.2,n0*7.)+id),e=u*u*1.1+v*v*(halo?2.6:1.9)+(b-.5)*.55;if(e>.9)discard;
    c=ring<6.?vec3(1.45,.92,.26):halo?mix(vec3(.62,.50,1.30),vec3(1.25,1.10,1.50),h1(id+5.)):h1(id+6.)>.4?vec3(1.3,.78,.18):vec3(.42,.24,.95);
    c*=.8+.45*b;high=(.35+.5*b)*(1.-smoothstep(.6,.9,e));}
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(.5,.5,1.,high);}
`;
