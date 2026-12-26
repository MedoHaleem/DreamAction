import { AIR, NOISE, TILE } from "../../../src/ui/campaign/town/shaders";

/** How the great clock is painted. Every fragment writes its colour and, for the painter, its normal and height. */

const HEAD = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${AIR}
vec3 squash(vec3 c){return c/(1.+.35*c);}
// Red that is only made brighter would turn orange and then white: it keeps its hue.
vec3 keep(vec3 c){float top=max(c.r,max(c.g,c.b));return top>1.7?c*1.7/top:c;}
// It hangs in the night behind the arena: far, but never so pale that it is lost; darker while others fight before it.
vec3 far(vec3 c,float shade){return mix(c*shade,vec3(.030,.030,.095),.13+.2*(1.-shade));}
// The lower a thing is, the more of the night's haze lies before it: so one sees how far off it is, and how tall.
uniform vec4 uHaze;
vec3 hazy(vec3 c,vec3 p){float low=smoothstep(17.,-7.,p.y+3.*(vn(p.xy*vec2(.07,.22))-.5));return mix(c,uHaze.rgb*(.8+.4*vn(p.xy*vec2(.5,1.6))),uHaze.a*low);}
`;

export const BODY_VERTEX = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
in vec3 position,normal,soft,color;in vec2 joint;
uniform mat4 uVP;uniform vec3 uEye;uniform float uContour;uniform sampler2D tBones;
out vec3 vQ,vP,vN,vC;flat out vec3 vR;flat out vec3 vLit;
void main(){int b=int(joint.x+.5);
  mat4 m=transpose(mat4(texelFetch(tBones,ivec2(0,b),0),texelFetch(tBones,ivec2(1,b),0),texelFetch(tBones,ivec2(2,b),0),vec4(0.,0.,0.,1.)));
  vec4 own=texelFetch(tBones,ivec2(3,b),0);vec3 p=(m*vec4(position,1.)).xyz;
  vN=normalize(mat3(m)*normal);if(uContour>0.)p+=normalize(mat3(m)*soft)*uContour*length(p-uEye);
  vR=normal;vQ=position;vP=p;vC=color;vLit=vec3(joint.y,own.xy);gl_Position=uVP*vec4(p,1.);}
`;

export const BODY = /* glsl */ `
${HEAD}${TILE}
in vec3 vQ,vP,vN,vC;flat in vec3 vR;flat in vec3 vLit;
uniform sampler2D tRound;uniform float uStroke;uniform vec3 uRight,uUp;uniform vec4 uHeart,uWaves[4];uniform vec2 uMood,uPulse;uniform vec3 uGlow;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
// Where the glass has burst: distance to the nearest crack, and how deep that one goes. Some have not opened yet.
vec2 crack(vec2 p){p+=vec2(vn(p*1.3+4.),vn(p*1.3+9.))*.9;vec2 n=floor(p),f=fract(p),mg,mr;float md=8.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h2(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
  float e=8.,o=0.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+h2(n+g)-f;if(dot(mr-r,mr-r)>1e-5){float w=dot(.5*(mr+r),normalize(r-mr));if(w<e){e=w;o=h1(n+n+mg+g+.5);}}}
  return vec2(e,o);}
// The hands have to be read at any time.
float shadeOf(){return mix(uMood.y,1.,.25);}
// A line cut into metal, d metres from here: dark in the cut, and its far lip takes the light.
vec2 cut(float d,float w,float lit){return vec2(smoothstep(w,w*.35,abs(d)),smoothstep(w,w*.3,abs(d-w*1.7*sign(lit+.001)))*abs(lit));}
// The front of a ring: grooves turned into it, a pattern between them, and edges worn bright.
vec3 engraved(vec3 c,vec3 alb,int ring,float l,float rnd){
  float r=length(vQ.xy),a=atan(vQ.x,vQ.y);vec2 e=ring==0?vec2(13.,17.5):ring==1?vec2(17.65,18.75):ring==2?vec2(8.7,10.4):vec2(5.6,6.9);
  float wide=e.y-e.x,t=(r-e.x)/wide,sheen=smoothstep(.62,1.,abs(l))*(l>0.?1.:.4);
  if(ring==0&&r>13.66&&r<16.94){ // the band of the hours: fine circles of gold and rays that all run from the heart
    float rays=.5+.5*cos(a*240.);c*=.78+.34*rays;vec2 g=cut(r-13.86,.05,l)+cut(r-16.76,.05,l);c+=vec3(.42,.27,.09)*g.x*.42*uMood.x;
  }else if(ring==0)c*=.85+.5*sheen;
  else{c*=.72+.62*sheen;
    vec2 g=cut(t-.30,.045,l)+cut(t-.80,.045,l);float n=ring==1?120.:ring==2?48.:36.,u=(fract(a*n/6.2831853)-.5)*2.,v=(t-.55)/.17;
    // Chevrons on the rim, beads on the middle ring, bars on the inner one.
    float mark=ring==1?abs(abs(u)-.5-.35*v):ring==2?abs(length(vec2(u*.9,v))-.55):abs(abs(u)-.55);
    if(abs(v)<1.)g+=vec2(smoothstep(.20,.06,mark)*.75,smoothstep(.10,.0,abs(mark-.24))*.35);
    c=mix(c,alb*vec3(.10,.08,.14),min(g.x,1.)*.8);c+=alb*vec3(1.5,1.25,.8)*g.y*uMood.x*.8;}
  float worn=smoothstep(.17,.03,min(r-e.x-.45,e.y-.35-r))*smoothstep(.35,.7,vn(vec2(a*r*.7,r*2.))+.3*rnd);
  c+=alb*vec3(1.35,1.15,.75)*worn*(.35+.65*max(l,0.))*uMood.x;return c;}
void main(){vec3 V=normalize(uEye-vP),N=normalize(vN),a=abs(vR);float dist=length(uEye-vP);int kind=int(vLit.x+.5);
  vec2 q=a.y>max(a.x,a.z)?vQ.xz:a.x>a.z?vQ.zy:vQ.xy;
  Stroke s=strokeAt(tRound,q,uStroke*dist*(kind==0||kind>4?.75:.5),floor(a.x*17.+a.y*31.+a.z*47.)+13.);
  float r=s.rnd,high=s.height;vec3 k=h3(r)-.5,alb=vC,c;
  vec3 key=normalize(uUp*.8-uRight*.55+V*.6);float lit=pow(.5+.5*dot(N,key),2.2);
  // The night from above, and what burns in its middle.
  c=alb*(vec3(.11,.12,.22)+vec3(.74,.66,.68)*lit*uMood.x);
  vec3 to=uHeart.xyz-vP;float d2=dot(to,to),face=dot(N,to)/sqrt(d2+.01);
  c+=(alb*.8+.015)*vec3(2.3,.26,.13)*uHeart.w*(.12+.78*max(face,0.))*13000./((55.+d2)*(90.+d2))*(1.+1.5*uGlow.x);
  c+=vec3(.16,.05,.13)*pow(1.-max(dot(N,V),0.),3.)*(.35+.65*max(N.y+.3,0.));
  c*=1.+(r-.5)*.6;c+=k*vec3(.34,.22,.34)*(lum(c)+.01);
  // Which way out from the middle of the dial, against the light that comes from the upper left.
  vec2 from=vec2(dot(vP-uHeart.xyz,uRight),dot(vP-uHeart.xyz,uUp));float l=dot(from/max(length(from),.01),vec2(-.62,.785));
  bool metal=kind==0||kind>4;
  // Every stroke, and faintly every beat of the heart, sends light out over the brass: it catches on what faces the heart.
  float R=length(from),run=uPulse.y*exp(-pow((R-uPulse.x)/3.2,2.));for(int i=0;i<4;i++)run+=1.5*uWaves[i].y*exp(-pow((R-uWaves[i].x)/2.4,2.));
  if(kind!=2&&kind!=3)c+=(alb*1.5+.02)*vec3(1.75,.36,.13)*run*(.22+1.2*max(face,0.)+.5*smoothstep(.55,1.,r));
  // Behind the inner rings it is never quite dark, and less so with every hour.
  if(metal)c+=(alb*.9+vec3(.05,.004,.01))*vec3(1.5,.13,.10)*uGlow.y*exp(-R*R/95.)*(.5+.8*r);
  // Before the open fire the rings stand dark, and burn along their edges.
  if(metal)c=mix(c,c*vec3(.62,.50,.60),uGlow.x*smoothstep(.75,.95,vR.z));
  if(kind==0&&vLit.z>0.){ // a blade of the iris: dark while it is shut, and lit from its glowing edge inwards once it opens
    float open=smoothstep(.2,1.1,vLit.z);c=c*mix(.62,.5,open)+(alb+.02)*vec3(1.5,.16,.10)*open*(.25+.6*vn(vec2(length(vQ.xy)*2.6,atan(vQ.x,vQ.y)*5.)))*(.4+.6*r);}
  if(metal){ // old brass: a cold patina in patches, and light only where an edge faces up and to the left
    c=mix(c,vec3(.05,.085,.095)*(.5+lit),smoothstep(.56,.78,vn(vQ.xy*.55+3.)+.22*(r-.5))*.34);
    if(kind>4&&vR.z>.93)c=engraved(c,alb,kind-5,l,r);
    float glint=pow(max(dot(N,key),0.),14.);c+=(alb*2.2+vec3(.10,.07,.02))*vec3(1.05,.86,.5)*glint*(.55+.7*r)*uMood.x;
  }
  if(metal){ // hot metal glows from its edges inwards, stroke by stroke
    float hot=vLit.y,x=.55*max(face,0.)+.30*vn(q*.30)+.25*r;c+=mix(vec3(.75,.035,.03),vec3(1.4,.24,.06),smoothstep(.75,1.15,x*(.6+.6*hot)))*smoothstep(1.02-hot*.75,1.30-hot*.55,x)*hot;
  }else if(kind==1){ // an hour
    float on=vLit.z;c=mix(c*1.25+alb*.10*uMood.x,vec3(1.25,.30,.13)*(.75+.5*r)*(.35+on),smoothstep(0.,.55,on)*(a.z>.5?1.:.55));
    c+=vec3(.9,.55,.38)*smoothstep(1.,2.2,on)*(.5+r);
  }else if(kind==4){ // the edge of an iris blade
    c=mix(c*1.6,vec3(1.35,.17,.05)*(.6+.7*r)*(.4+.5*vLit.z),smoothstep(.02,.7,vLit.z));
  }else if(kind==2){ // the heart: a black stone, cut and cracked
    float hot=vLit.y;vec2 e=crack(vQ.xy*.62+vec2(0.,vQ.z*.10));float w=mix(.045,.17,smoothstep(.2,4.4,hot))*(smoothstep(.25,.9,e.y)+smoothstep(1.4,3.4,hot)*.16+.35*smoothstep(4.,0.,length(vQ.xy)));
    float in_=smoothstep(w,w*.35-.001,e.x),halo=exp(-e.x*mix(9.,5.5,smoothstep(.3,4.,hot)))*min(1.,w*14.);
    c*=.35+1.15*lit;c+=vec3(.40,.27,.36)*pow(max(dot(N,key),0.),9.)*(.25+.5*r)*uMood.x;
    c+=vec3(.85,.035,.045)*(halo*.26+.02*lit)*min(hot,2.2);
    float core=smoothstep(4.6,.8,length(vQ.xy))*smoothstep(.45,1.,in_)*smoothstep(1.2,3.8,hot);c=mix(c,mix(vec3(1.15,.085,.035),vec3(1.75,.46,.15),core)*(.55+.30*min(hot,2.2))*(.70+.5*r)*(.55+.75*lit),in_*smoothstep(.0,.3,hot));
  }else{ // steel, with an ember along the ridge that only midnight kindles
    c=alb*(vec3(.24,.27,.40)+vec3(1.05)*lit)*mix(.80,1.,uMood.x)*(1.+(r-.5)*.22)+vec3(.55,.60,.72)*pow(max(dot(N,key),0.),20.)*alb+alb*vec3(1.1,.13,.07)*uHeart.w*18./(40.+d2)*max(face+.3,0.);
    float along=vQ.y,x=abs(vQ.x),blade=step(3.4,along);
    // Engraved along both sides of the ridge, and feathers across them near the shoulders.
    float feather=smoothstep(.16,.05,abs(fract(along*.9-x*.9)-.5))*smoothstep(4.6,5.2,along)*smoothstep(9.6,8.2,along)*smoothstep(.17,.24,x)*smoothstep(.86,.7,x);
    c*=1.-.55*blade*max(feather,smoothstep(.05,.02,abs(x-.24))*smoothstep(12.,9.,along));
    float groove=smoothstep(.12,.05,x)*blade*step(.5,abs(vR.z)+abs(vR.x));c=mix(c,mix(vec3(.10,.03,.06),vec3(1.4,.30,.10),smoothstep(.1,.8,vLit.y)),groove*.85);
  }
  if(uGlow.z>0.&&kind!=2){ // dawn comes from behind it: rose on every edge, and a little warmth on its face
    c+=(alb+.05)*vec3(1.35,.80,.62)*uGlow.z*(.10+1.1*pow(1.-max(dot(N,V),0.),2.)+.55*max(dot(N,uUp),0.));}
  o0=vec4(squash(hazy(far(keep(max(c,0.)),kind==3?shadeOf():uMood.y),vP)),1.);o1=vec4(octE(N),1.,high);}
`;

export const LINE = /* glsl */ `
${HEAD}
in vec3 vQ,vP;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float n=vn(vQ.xy*4.6+vQ.z*2.);if(n<.14)discard;o0=vec4(hazy(vec3(.012,.006,.024)*(.8+.9*n),vP),1.);o1=vec4(.5,.5,1.,.35+.5*n);}
`;

export const CLOTH_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position,normal;in vec4 cloth;uniform mat4 uVP,uPlace;uniform vec3 uWind;uniform vec4 uWhip;
out vec3 vP,vN;out vec4 vS;
void main(){float s=cloth.x,far=cloth.w,seed=cloth.z,t=uWind.x,g=uWind.y;vec3 p=position;
  float a=s*7.-t*1.5+seed,b=s*4.3-t*.93+seed*2.1;
  p.z+=far*.55*sin(a);p.xy+=normal.xy*far*(.62*sin(b)+.38*sin(a*.7+1.))*g;
  // A blow runs along it like along a rope that is cracked, a moment late.
  float lash=uWhip.y*exp(-pow((s-uWhip.x*1.15+.12)/.15,2.))+uWhip.w*exp(-pow((s-uWhip.z*1.15+.12)/.15,2.));p.xy+=normal.xy*lash*(.6+far)*1.5;
  // As the rings go apart they push the cloth away with them.
  p.xy*=1.+.26*uWind.z*smoothstep(8.,22.,length(position.xy));p.z-=3.*uWind.z;
  vN=mat3(uPlace)*normalize(vec3(normal.xy*(.5*cos(a)+cloth.y*.45),1.));vP=(uPlace*vec4(p,1.)).xyz;vS=vec4(s,cloth.y,seed,length(position.xy));gl_Position=uVP*vec4(vP,1.);}
`;
export const CLOTH = /* glsl */ `
${HEAD}
in vec3 vP,vN;in vec4 vS;uniform vec3 uRight,uUp,uWind;uniform vec4 uHeart;uniform vec2 uMood;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float s=vS.x,v=vS.y,seed=vS.z,rag=vn(vec2(s*13.+seed,seed*3.+step(0.,v)*7.)),torn=vn(vec2(v*3.4+seed,s*5.+seed));
  // Its hems are torn, and towards its end it comes apart along the threads.
  if(abs(v)>.74+.34*rag||s>1.-.24*vn(vec2(v*2.6+seed*5.,seed))||torn<smoothstep(.45,1.15,s)*.62)discard;
  vec3 N=normalize(vN),V=normalize(uEye-vP);if(dot(N,V)<0.)N=-N;
  float hair=vn(vec2(s*9.+seed,v*9.+seed*3.)),broad=vn(vec2(s*22.+seed*2.,v*2.6+seed)),fold=smoothstep(-.5,.5,sin(v*4.4+s*7.+seed+.8*sin(s*11.-uWind.x*.9+seed)));
  vec3 alb=mix(vec3(.085,.006,.036),vec3(.40,.018,.055),smoothstep(.22,.78,.30*hair+.25*broad+.52*fold));alb=mix(alb,vec3(.38,.075,.16),smoothstep(.70,.88,hair)*.5);
  vec3 key=normalize(uUp*.8-uRight*.55+V*.5);vec3 c=alb*(vec3(.24,.22,.34)+vec3(1.0,.86,.92)*pow(.5+.5*dot(N,key),2.)*uMood.x);
  vec3 to=uHeart.xyz-vP;c+=(alb+.02)*vec3(2.,.25,.15)*uHeart.w*120./(70.+dot(to,to));
  c*=.72+.5*hair;if(abs(v)>.66+.30*rag)c*=.35;
  o0=vec4(squash(hazy(far(keep(c),uMood.y),vP)),1.);o1=vec4(octE(N),1.,.2+.65*hair);}
`;

export const STORM_VERTEX = /* glsl */ `
precision highp float;in vec3 position;uniform mat4 uVP;uniform vec4 uMiddle;out vec3 vP;out vec2 vQ;
void main(){vQ=position.xy;vP=uMiddle.xyz+vec3(-position.x,position.y,0.);gl_Position=uVP*vec4(vP,1.);}
`;
export const STORM = /* glsl */ `
${HEAD}
in vec3 vP;in vec2 vQ;uniform vec4 uWhorls[24],uStorm,uSun,uFlare;uniform float uFlat;uniform vec2 uMood;uniform vec3 uPaint[14];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
float wayOf(float seed){return fract(seed*7.31)>.36?1.:-1.;}
// Strokes that wind into a whorl: x how light this one is, y its hairs, z 0 on its edges. m is 1 at the rim of the whorl.
vec3 wind(vec2 d,float m,float seed,float arms,float turned){
  float a=atan(d.y,d.x)*wayOf(seed),l=log(m+.10),ph=a/6.2831853*arms-l*.52*arms-turned,B=ph*4.,n=mod(floor(B),arms*4.),f=fract(B);
  float s=l*3.4+h1(vec2(n,seed*91.))*9.+.30*cos((f-.5)*2.6),k=h1(vec2(n+floor(s)*8.1,seed*57.)),e=fract(s);
  float hair=.65*vn(vec2(s*2.2,mod(B,arms*4.)*4.+seed*50.))+.35*vn(vec2(s*6.,mod(B,arms*4.)*11.+seed*20.));
  float rim=smoothstep(.0,.16,f)*smoothstep(1.,.86,f)*smoothstep(.0,.10,e)*smoothstep(1.,.93,e);
  return vec3((.5+.5*cos(6.2831853*(ph-.12)))*.74+.26*k,hair,rim);}
vec3 five(vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,float x){vec3 q=mix(a,b,smoothstep(.06,.24,x));q=mix(q,c,smoothstep(.25,.46,x));q=mix(q,d,smoothstep(.50,.72,x));return mix(q,e,smoothstep(.78,1.,x));}
void main(){vec4 w=vec4(0.);vec2 D=vec2(0.);float M=2.,over=0.;
  // Which whorl lies on top here, and how deep it is in the shadow of those before it.
  for(int i=23;i>=0;i--){vec4 b=uWhorls[i];if(b.z<.5)continue;vec2 d=(vQ-b.xy)*vec2(uFlat,1.);float q=dot(d,d)/(b.z*b.z);if(q>1.9)continue;
    float a=atan(d.y,d.x),m=sqrt(q);vec2 u=d/max(length(d),.01);// Its outline is made of the ends of the strokes that wind out of it, some longer and some shorter.
    float B=(a/6.2831853*2.*wayOf(b.w)-log(m+.10)*1.04-uStorm.y*.05*(1.+b.w))*4.,f=fract(B)*2.-1.,end=.80+.20*h1(vec2(mod(floor(B),8.),b.w*33.))-.09*f*f+.10*(vn(u*2.2+b.w*31.)-.5);
    if(m<end){w=b;D=d;M=m;break;}
    over=max(over,smoothstep(1.32,1.,m)*(.55+.45*dot(u,vec2(.45,-.89))));}
  vec2 sd=vQ-uSun.xy;bool dark=false;float sr=length(sd),sm=uSun.z>.3?sr/uSun.z:9.;sm+=sm>1.?.16*(vn(vec2(sd/sr*3.+uStorm.y*.2))-.5):0.;
  if(w.z<=0.&&sm>1.9)discard;
  float size=uStorm.z,far_=length(vQ),x,bh;vec3 c;
  vec3 s=wind(D,M,w.w,2.,uStorm.y*.05*(1.+w.w));vec2 u=D/max(length(D),.01);
  float top=dot(u,vec2(-.47,.88)),out_=smoothstep(.45,1.,M);
  x=-.02+.74*s.x+.36*(s.y-.5)+.26*top*out_+.08*(w.w-.5);x=mix(x*.62,x,s.z)-.36*over;x*=uFlare.w;bh=(.25+.75*s.y)*s.z;
  // Crimson around the clock, violet out in the night; every whorl is of one colour, and only strokes of the other run into it.
  float cool=smoothstep(.58,.92,length(w.xy)/size+.42*(w.w-.5)+.34*step(.86,h1(floor(vec2(s.x,s.y)*7.)+w.w))-.22*uFlare.z);
  vec3 red=five(uPaint[0],uPaint[1],uPaint[2],uPaint[3],uPaint[4],x),blue=five(uPaint[0],uPaint[5],uPaint[6],uPaint[7],uPaint[8],x)*(1.-.32*uFlare.z);
  c=mix(red,blue,cool);
  // What looks towards the heart takes its light, most of all when it has just been struck.
  float to=dot(u,-vQ/max(far_,.01))*out_,near=exp(-far_*far_/620.);
  c+=vec3(.62,.028,.026)*(near*(uStorm.w*.20+uFlare.x)*(.15+1.1*x)+exp(-far_*far_/1500.)*(uStorm.w*(.10+.45*uFlare.y)+uFlare.x*.8)*max(to,0.)*(.3+x)*s.z);
  if(uFlare.y>.003){ // the throat behind the open rings: fire that is drawn into its middle
    float wide=20.*uFlare.y,m=far_/max(wide,.1)+.16*(s.y-.5);vec3 g=wind(vQ,far_/17.,.29,3.,-uStorm.y*.42);
    float hot=clamp((uStorm.w-.6)/2.2,.18,1.),y=(1.30*exp(-far_*far_/150.)+.62*(g.x-.45)+.45*(g.y-.5))*mix(.45,1.,hot);y=mix(y*.7,y,g.z);
    vec3 fire=mix(vec3(.030,.003,.014),vec3(.30,.010,.022),smoothstep(.05,.26,y));fire=mix(fire,vec3(.92,.050,.025),smoothstep(.28,.52,y));fire=mix(fire,vec3(1.55,.33,.07),smoothstep(.60,.86,y));fire=mix(fire,vec3(1.85,.86,.34),smoothstep(1.0,1.22,y));
    if(m<1.){c=fire;bh=(.2+.8*g.y)*g.z;}}
  if(uFlare.z>0.){ // its rim melts into the blue of the night
    float thin=smoothstep(size*.66,size*1.04,far_);c=mix(c,vec3(.050,.075,.235)*(.8+1.1*x+.3*s.y),thin*.78*uFlare.z);}
  if(uSun.w>0.){ // dawn: rose out there, and gold where the sun comes back
    float y=clamp(x*.75+.52*exp(-far_*far_/900.)+.42*exp(-sr*sr/260.),0.,1.2);vec3 rose=five(uPaint[9],uPaint[10],uPaint[11],uPaint[12],uPaint[13],y);
    float thin=smoothstep(size*.52,size*1.0,far_)*.55;rose=mix(rose,vec3(.13,.22,.42)*(.6+.9*x),thin);
    c=mix(c,rose,smoothstep(0.,.55,uSun.w*1.5-far_/size*.6+.25*(s.y-.5)));}
  if(sm<1.9){ // the black sun, and the red that runs around it
    vec3 g=wind(sd,sm*.8,.71,3.,uStorm.y*.10);float ring=smoothstep(1.9,1.02,sm);
    float y=1.25*ring*ring+.6*(g.x-.5)+.5*(g.y-.5);vec3 halo=mix(uPaint[0],vec3(.34,.012,.03),smoothstep(.05,.32,y));halo=mix(halo,vec3(.86,.045,.03),smoothstep(.42,.75,y));halo=mix(halo,vec3(1.35,.26,.08),smoothstep(1.02,1.3,y));
    vec3 day=five(uPaint[10],uPaint[11],uPaint[12],uPaint[13],vec3(1.35,1.02,.58),y);
    if(sm<1.){ // an eclipse: once it is over, the black moon slides off the sun
      float gone=smoothstep(.04,.72,uSun.w);dark=length(sd-vec2(1.55,.75)*gone*1.25*uSun.z)<uSun.z*(1.+.06*(g.y-.5))&&gone<1.;halo=vec3(.006,.002,.008)*(.6+g.y);day=mix(vec3(1.30,.86,.46),vec3(1.55,1.32,.86),smoothstep(.95,.2,sm)*.8+.4*(g.y-.5));}
    if(sm<1.||ring>.62-.7*g.y*g.z||w.z<=0.){if(w.z<=0.&&ring<.75-.7*g.y)discard;c=dark?halo:mix(halo,day,sm<1.?1.:smoothstep(.1,.7,uSun.w+.2*(g.y-.5)));bh=(.2+.8*g.y)*g.z;}}
  o0=vec4(dark?c:squash(hazy(far(keep(max(c,0.)),uMood.y),vP)),1.);o1=vec4(.5,.5,1.,bh);}
`;

/** Rings of light in one sheet before the dial. */
export const RINGS_VERTEX = /* glsl */ `
precision highp float;in vec3 position;uniform mat4 uVP;uniform vec4 uMiddle;out vec3 vP;out vec2 vQ;
void main(){vQ=position.xy*uMiddle.w;vP=uMiddle.xyz+vec3(-vQ.x,vQ.y,0.);gl_Position=uVP*vec4(vP,1.);}
`;
export const RINGS = /* glsl */ `
${HEAD}
in vec3 vP;in vec2 vQ;uniform vec4 uWaves[4];layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
// A brush full of light, drawn once around: a hard front, and hairs that trail behind it and run dry.
void main(){float r=length(vQ),a=atan(vQ.x,vQ.y),best=0.,wet=0.;
  for(int i=0;i<4;i++){vec4 w=uWaves[i];if(w.y<=0.)continue;
    // Three long pulls of the brush, each a little out of the round; one of them ends below, where the angle starts anew.
    float seed=w.w+float(i)*5.,pull=a*3./6.2831853+.5,nth=floor(pull),in_=fract(pull),load=sin(3.14159*pow(in_,.6));
    float R=w.x+(h1(vec2(nth,seed))-.5)*.05*w.x+.35*sin(a*2.+seed),d=R-r+.5*(vn(vec2(a*R*.22,seed))-.5),W=(1.6+.12*w.x)*(.06+.94*load)*(.45+.55*w.y);
    // Over the band of the hours it is thin, and it leaves the one free that has just been lit.
    float band=smoothstep(12.6,13.6,r)*smoothstep(18.2,17.2,r);W*=1.-.5*band;
    if(w.z>=0.){float off=abs(mod(a-w.z+3.14159,6.2831853)-3.14159);W*=1.-band*smoothstep(.27,.19,off);}
    if(d<-.12||d>W||W<.05)continue;
    float s=a*R,hair=vn(vec2(s*.11+seed,d*5.+seed*3.)),fine=vn(vec2(s*.35,d*13.+seed)),k=.62*hair+.38*fine,x=d/W;
    float dry=.27+.42*x+.22*(1.-w.y)*(.4+x)+.35*smoothstep(.35,0.,load);if(k<dry)continue;
    float now=w.y*(1.15-.85*x)*(.30+1.25*k);if(now>best){best=now;wet=k;}}
  if(best<=0.)discard;
  vec3 c=mix(vec3(.42,.012,.035),vec3(1.10,.085,.045),smoothstep(.10,.45,best));c=mix(c,vec3(1.62,.50,.20),smoothstep(.62,1.05,best));
  o0=vec4(squash(far(keep(c),1.)),1.);o1=vec4(.5,.5,1.,.3+.7*wet);}
`;

export const AIR_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 s0,s1,s2,s3;uniform mat4 uVP;uniform vec3 uEye;out vec3 vP;out vec2 vQ;flat out vec4 vC;flat out vec3 vS;
void main(){float u=position.x,v=position.y;vec3 a=s0.xyz,b=s1.xyz,c=s2.xyz,p=mix(mix(a,b,u),mix(b,c,u),u),t=mix(b-a,c-b,u);t=dot(t,t)>1e-10?normalize(t):vec3(0.,1.,0.);
  vec3 side=cross(uEye-p,t);side=dot(side,side)>1e-10?normalize(side):vec3(1.,0.,0.);p+=side*v*s0.w;vP=p;vQ=vec2(u,v);vC=vec4(s3.xyz,s1.w);
  vS=vec3(s2.w,s3.w,length(c-a)/max(s0.w,.001));gl_Position=uVP*vec4(p,1.);}
`;
export const AIR_STROKE = /* glsl */ `
${HEAD}
in vec3 vP;in vec2 vQ;flat in vec4 vC;flat in vec3 vS;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float u=vQ.x,v=vQ.y,seed=vS.x,x=u*2.-1.,hairs=clamp(vS.z*.12,1.,6.),k=h1(vec2(seed,3.));
  float belly=(.6+.4*smoothstep(0.,.3,u))*(1.-.42*smoothstep(.45,1.,u)),q=v/belly,bristle=vn(vec2(u*hairs*2.+seed*7.,q*4.5+seed)),hair=vn(vec2(u*hairs*.8+seed*3.,q*9.+seed*5.)),e=pow(abs(x),2.8)*.9+q*q*.78+(bristle-.5)*.6;
  if(e>.86||hair<.46*smoothstep(.5,1.,u))discard;
  float wet=bristle*.55+hair*.45;vec3 c;
  if(vS.y>.5)c=vC.rgb*mix(.35,1.1,wet)*(.7+.5*k);
  else{float load=.5+.42*q*(k>.5?1.:-1.)+1.05*(wet-.5)+.3*(.42-u)+.34*(vC.a-1.35);
    c=mix(vC.rgb*.14+vec3(.03,.004,.03),vC.rgb*(.4+.6*vC.a),smoothstep(.12,.42,load));c=mix(c,mix(vC.rgb,vec3(1.,.55,.32),.5)*vC.a,smoothstep(.80,1.02,load)*smoothstep(1.1,2.,vC.a));}
  o0=vec4(squash(far(keep(c),1.)),1.);o1=vec4(.5,.5,1.,(.25+.75*wet)*(1.-smoothstep(.55,.88,e)));}
`;
