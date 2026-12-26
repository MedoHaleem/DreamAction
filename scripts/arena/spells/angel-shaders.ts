import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";

/** How the Guardian Angel and her light are painted. Every fragment writes its colour and, for the painter, its normal and height. */

const PLACE = /* glsl */ `
uniform mat4 uVP;uniform vec3 uAt;uniform vec2 uTurn;
vec3 way(vec3 p){return vec3(p.x*uTurn.x+p.z*uTurn.y,p.y,p.z*uTurn.x-p.x*uTurn.y);}
`;

/** Gold that is only made brighter turns lemon: it keeps its hue, and what is hot goes towards cream. */
const WARM = /* glsl */ `
vec3 warm(vec3 c){float top=max(c.r,max(c.g,c.b));return top>1.45?c*1.45/top:c;}
`;

export const STROKE_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 s0,s1,s2,s3,s4;
uniform vec3 uEye;uniform int uShape;${PLACE}
out vec3 vP,vN;out vec2 vQ;flat out vec4 vC;flat out vec3 vS;
void main(){float u=position.x,v=position.y,w=s0.w;
  vec3 a=way(s0.xyz)+uAt,b=way(s1.xyz)+uAt,c=way(s2.xyz)+uAt;
  vec3 p=mix(mix(a,b,u),mix(b,c,u),u),t=mix(b-a,c-b,u);t=dot(t,t)>1e-10?normalize(t):vec3(0.,1.,0.);
  vec3 V=uEye-p,n=way(s3.xyz),side=cross(dot(n,n)>.01&&uShape!=2?n:uShape==2?(abs(t.y)<.9?vec3(0.,1.,0.):vec3(0.,0.,1.)):V,t);
  side=dot(side,side)>1e-10?normalize(side):vec3(1.,0.,0.);vec3 N=cross(t,side);
  if(uShape==2){ // round limbs, closed at both ends
    float x=u*2.-1.,r=w*mix(1.,s4.w,u)*sqrt(max(0.,1.-pow(abs(x),s3.w>0.?2.:5.)));vN=side*cos(v)+N*sin(v);p+=vN*r;
  }else if(uShape==1){ // a feather: thin at its root, widest before the middle, pointed, with a rib
    float x=max(0.,u-.38)/.62,r=w*mix(s4.w,1.,smoothstep(0.,.42,u))*pow(max(0.,1.-x*x),.72);
    p+=side*v*r+N*(1.-abs(v))*r*.2;vN=normalize(N+side*v*.6);
  }else{w=max(w*mix(1.,s4.w,u),length(V)*.0011*step(.004,w));p+=side*v*w;vN=N;}
  vP=p;vQ=vec2(u,v);vC=vec4(s4.xyz,s1.w);vS=vec3(s2.w,s3.w,length(c-a)/max(w,.001));gl_Position=uVP*vec4(p,1.);}
`;

export const STROKE_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP,vN;in vec2 vQ;flat in vec4 vC;flat in vec3 vS;
uniform int uShape;uniform vec3 uRight,uUp;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float u=vQ.x,v=vQ.y,k=h1(vec2(vS.x,3.));vec3 c,V=normalize(uEye-vP),N=normalize(vN);float high;
  if(vS.y>.5){ // light: one loaded stroke, dry at its ends, with the hairs of the brush in it
    float x=u*2.-1.,hairs=clamp(vS.z*.12,1.,5.),bristle=vn(vec2(u*hairs*2.+vS.x*7.,v*4.5+vS.x)),e=pow(abs(x),2.6)*.95+v*v*.75+(bristle-.5)*.7;
    if(e>.86)discard;
    c=vC.rgb*(.28+.55*vC.a)*(.5+.95*bristle)*(.85+.35*k);
    c=mix(c,vec3(1.42,1.16,.62),smoothstep(.55,.05,e)*smoothstep(.45,.75,bristle)*.75*smoothstep(1.1,2.4,vC.a));c=warm(c);
    high=(.35+.6*bristle)*(1.-smoothstep(.55,.88,e));
  }else{
    if(dot(N,V)<0.)N=-N;
    vec3 alb=vC.rgb;float dark=1.,rib=0.,brush;
    if(uShape==1){
      // Not one blade of one colour but a few strokes side by side: loaded cream on the ridge, thin umber between them.
      brush=vn(vec2(u*2.6-abs(v)*1.4+vS.x*3.,v*3.6+vS.x));float fine=vn(vec2(u*13.-abs(v)*5.,v*10.+vS.x*5.));
      if(u>.80+.32*vn(vec2(v*5.+vS.x,vS.x*3.))||abs(v)>.84+.32*fine)discard;
      rib=smoothstep(.2,.03,abs(v+.25*(k-.5)))*(1.-u);
      dark=mix(.22,1.,smoothstep(.0,.38,u))*(1.-.7*smoothstep(.5,.95,abs(v)+.3*(fine-.5)));
      float wet=brush*.7+fine*.3;
      alb=mix(alb*vec3(.42,.34,.36),alb,smoothstep(.22,.46,wet));
      alb=mix(alb,mix(alb*1.5,vec3(1.,.82,.45),.5),smoothstep(.55,.74,wet)*.8);
    }else{brush=vn(vec2(u*7.+vS.x,v*2.2+u*2.));dark=smoothstep(.12,.42,dot(N,V))*.85+.15;alb*=.7+.6*brush;}
    vec3 key=normalize(uUp*.75-uRight*.55+V*.65);float form=pow(.5+.5*dot(N,key),1.7);
    // The light she sheds on the stones lies on her too, but must not wash her out.
    c=min(shade(alb,N,vP)*.8,alb*.5+.02)+alb*(.10+1.05*form)*vC.a*1.25+alb*vec3(.21,.22,.26)*form;
    c+=vec3(1.,.82,.45)*alb*rib*.7*vC.a;
    c=warm(c*dark)+vec3(.030,.026,.060)*(1.-dark);high=.3+.6*brush;
  }
  o0=vec4(squash(distant(max(c,0.),vP)),1.);o1=vec4(octE(N),1.,high);}
`;

export const SUN_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 d0,d1,d2,d3;uniform vec3 uEye;${PLACE}
out vec2 vQ;out vec3 vP;flat out vec4 vA,vB;
void main(){vec3 C=way(d0.xyz)+uAt,V=normalize(uEye-C),N=dot(d1.xyz,d1.xyz)>.01?normalize(way(d1.xyz)):V;C-=V*d1.w;
  vec3 R=normalize(cross(abs(N.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.),N)),U=cross(N,R);
  vQ=position.xy;vP=C+(R*vQ.x+U*vQ.y)*d0.w;vA=d2;vB=d3;gl_Position=uVP*vec4(vP,1.);}
`;

export const SUN_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec2 vQ;in vec3 vP;flat in vec4 vA,vB; // hole, fill, heat, rings; spin, seed, look, swirl
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const vec3 CREAM=vec3(1.42,1.20,.66),YELLOW=vec3(1.35,.80,.13),GOLD=vec3(1.25,.52,.045),ORANGE=vec3(1.18,.37,.02),EMBER=vec3(.95,.20,.012),LIME=vec3(.62,.66,.24),TEAL=vec3(.10,.42,.44),BLUE=vec3(.04,.16,.40);
void main(){float r=length(vQ),rings=vA.w,seed=vB.y;
  // The rings are drawn by hand: not quite round, and torn at the edge.
  float r1=r*(1.+.10*(vn(normalize(vQ+1e-5)*2.3+seed)-.5));
  if(r1>=1.||r1<vA.x)discard;
  float turn=atan(vQ.y,vQ.x)/6.2831853,n0,ring,a,o;vec2 id;bool wound=vB.z>1.5;
  if(wound){
    // One of his whirls: a few arms that run out from the middle, painted in strokes along each arm.
    float arms=vB.z<2.5?5.:4.,hand=sign(rings),many=abs(rings);
    n0=pow(r1,.8)*many+arms*(hand*turn+vB.x*hand)+(vn(vQ*3.1+seed*4.)-.5)*.6;ring=floor(n0);
    float arm=mod(ring,arms);a=r1*r1*many*(vB.z<2.5?2.6:2.1)+h1(vec2(arm,seed))*7.+(fract(n0)-.5)*.5-vB.x*1.5;
    id=vec2(floor(a)+arm*37.,seed*7.);o=r1;
  }else{
    n0=r1*rings+(vn(vQ*3.1+seed*4.)-.5)*.7;ring=floor(n0);
    // Before the strokes are counted the whole is wound up like one of his whirls.
    float way=mod(ring,2.)*2.-1.,n=4.+floor(ring*(vB.z<.5?1.45:2.5));
    a=fract(turn+h1(vec2(ring,seed))+way*vB.x)*n+(.5+fract(n0)*vB.w);a+=.28*sin(a/n*37.7+ring*2.)*step(.5,vB.z);
    id=vec2(mod(floor(a),n)+ring*37.,seed*7.);o=(ring+.5)/rings;
  }
  float k=h1(id+17.);
  // Light on the floor goes out in patches and not ring by ring.
  float there=step(k,vA.y*(1.5-o*.95)-(wound&&vB.z<2.5?.75*(1.-min(1.,vA.y))*vn(vQ*4.3+seed):0.));
  float x=(fract(a)-.5)*2.,y=(fract(n0)-.5+(h1(id+3.)-.5)*.3)*2.,bristle=vn(vec2(a*2.4,n0*7.)+id);
  float e=pow(abs(x),2.4)*(.85+.4*h1(id+2.))+y*y*(.85+.8*o)+(bristle-.5)*.7;
  // Within, the strokes lie on a ground of their own colour; further out the night shows between them.
  bool ground=e>mix(.1,.9,min(1.,vA.y*1.5))||there<.5; // what goes out grows thin first
  float solid=vB.z>1.5?0.:vA.y>1.2?.68*min(1.,vA.y-1.):vB.z<.5?.62:0.;
  if(ground&&o>solid)discard;
  float m=o+(k-.5)*(vB.z<.5?.12:.24);vec3 c;
  if(vB.z<.5){ // as on the card: a sun round her head that cools into the sky
    c=m<.30?ORANGE:m<.44?YELLOW:m<.56?GOLD:m<.68?mix(YELLOW,CREAM,.5):m<.79?LIME:m<.9?TEAL:(k>.6?GOLD:BLUE*1.6);
  }else if(vB.z<1.5){
    m+=(1.-vA.z)*.55;c=m<.42?CREAM:m<.56?mix(CREAM,YELLOW,(m-.42)/.14):m<.72?mix(YELLOW,GOLD,(m-.56)/.16):m<.9?mix(GOLD,ORANGE,.55):ORANGE;
    if(k>.86&&m>.5)c=CREAM;
  }else if(vB.z>2.5){ // a whirl in the air: gold in its eye, and out there the pale blues of his sky
    m+=(1.-vA.z)*.25;c=m<.24?CREAM:m<.40?YELLOW:m<.52?GOLD:m<.72?vec3(1.05,1.12,.78):m<.88?vec3(.42,.78,.86):vec3(.16,.42,.66);
    if(k>.8)c=k>.9?CREAM:YELLOW;
  }else{
    m+=(1.-vA.z)*.6;c=m<.22?CREAM:m<.42?YELLOW:m<.66?GOLD:m<1.05?ORANGE:EMBER;
    // Two tones in every stroke, as from a brush that was not cleaned.
    c=mix(c,m<.66?CREAM:YELLOW,step(.52,fract(n0)+.35*(bristle-.5))*step(.35,k)*.75*vA.z);
    c*=mix(.66,1.,vA.z);
  }
  c=mix(c*vec3(.8,.62,.5),c,smoothstep(.2,.5,bristle));c=mix(c,c*1.1+vec3(.12,.12,.05),smoothstep(.55,.8,bristle));c*=.55+.8*bristle;if(ground)c*=vB.z<.5?vec3(.62,.46,.35):mix(vec3(.95,.88,.75),vec3(.55,.4,.3),smoothstep(.25,.75,o));
  c=warm(c);
  o0=vec4(squash(distant(c,vP)),1.);o1=vec4(.5,.5,1.,ground?.12:(.35+.6*bristle)*(1.-smoothstep(.55,.95,e)));}
`;

/** The wave: two sheets of paint that run outward one after the other, stand up and curl over at the lip. `uWave`, `uBack`: how far it has run, its height, how much of it is spent, seconds. */
export const WAVE_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;uniform vec4 uWave,uBack;${PLACE}${NOISE}
out vec3 vP;out vec3 vQ;
void main(){float turn=position.x*6.2831853,v=position.y,row=position.z;vec4 W=row>.5?uBack:uWave;
  vec2 d=vec2(sin(turn),cos(turn));
  // Here it stands higher and there it has broken already.
  float lump=vn(d*3.4+row*9.+4.)*.55+vn(d*9.+row*5.+uWave.w*2.)*.45,high=W.y*(.34+1.15*lump*lump+.22*vn(d*17.+row*7.));
  float lip=max(.05,W.x-.2*vn(d*6.+row*3.)*min(1.,W.x)),curl=high*(.30+.12*lump);
  float back=min(lip*.8,.3+high*1.1),x,y;
  if(v<.6){float s=v/.6;x=-curl-back*(1.-s);y=high*pow(s,1.7);}
  else{float s=(v-.6)/.4*4.3;x=-curl+sin(s)*curl;y=high-curl+cos(s)*curl;}
  vec2 p=d*max(.04,lip+x);vP=way(vec3(p.x,max(.025,y),p.y))+uAt;vQ=vec3(position.x,v,row);
  gl_Position=W.y>0.?uVP*vec4(vP,1.):vec4(2.,2.,2.,1.);}
`;
export const WAVE_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP,vQ;uniform vec4 uWave,uBack;uniform float uUpgraded;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float v=vQ.y,row=vQ.z,turn=vQ.x*6.2831853;vec2 d=vec2(sin(turn),cos(turn));vec4 W=row>.5?uBack:uWave;
  // Short strokes climb it aslant, bend and turn over with the lip: never one smooth cloth.
  float way=row>.5?-1.:1.,foam=smoothstep(.56,.70,v);
  float slant=(v*4.+v*v*7.)*way+(vn(vec2(vQ.x*60.,v*2.+row*4.))-.5)*4.;
  float many=row>.5?200.:260.,q=vQ.x*many+slant;q=mod(q,many);
  float lane=floor(q),k0=h1(vec2(lane,row+3.)),a=v*(3.6+2.4*k0)+k0*7.-uWave.w*5.,cell=floor(a);
  vec2 id=vec2(lane+row*200.,cell);float k=h1(id+5.);
  float x=(fract(a)-.5)*2.,y=(fract(q)-.5+(h1(id+3.)-.5)*.4)*2.,bristle=vn(vec2(q*4.,a*2.2)+id);
  float e=pow(abs(x),2.6)*.8+y*y*.8+(bristle-.5)*.75;bool ground=e>.74;
  // Its edge is torn into fingers, and spent it comes apart stroke by stroke.
  float torn=.60+.40*vn(vec2(lane*.31,row*8.))*(.4+.6*h1(vec2(lane,7.)))*(1.-W.z);
  if(v>torn||k<W.z*1.25-.12||(ground&&(v<.30||W.z>.15||h1(id+9.)<.6))||(v<.16&&k<.55))discard;
  vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,uEye-vP)<0.)N=-N;
  float m=v+(k-.5)*.36;
  vec3 c=m<.12?vec3(.70,.16,.015):m<.28?vec3(1.10,.32,.02):m<.48?vec3(1.22,.48,.04):m<.68?vec3(1.32,.72,.10):vec3(1.42,1.10,.46);
  // Some of the night is carried along in it.
  if(k>.86&&v<.62)c=k>.94?vec3(.50,.80,.74):vec3(.10,.38,.50);
  if(uUpgraded>.5&&k>.72&&v>.45)c=mix(c,vec3(.45,1.18,1.72),.65);
  c=mix(c,vec3(1.42,1.20,.66),foam*step(.62,k)*.85);
  // Under the lip it is in its own shadow, deep gold.
  float under=smoothstep(.74,.86,v+(k-.5)*.12);c=mix(c,k>.5?vec3(1.25,.52,.05):vec3(1.00,.30,.02),under);
  c=mix(c*vec3(.72,.50,.40),c,smoothstep(.2,.5,bristle));c*=(.6+.7*bristle)*(.66+.46*N.y*N.y);if(ground)c*=vec3(.42,.26,.22);
  o0=vec4(squash(distant(warm(c),vP)),1.);o1=vec4(octE(N),1.,ground?.08:.35+.6*bristle);}
`;

/** The shaft of light out of the sky: one sheet that turns to whoever looks, behind the place. `uShaft`: half its width, fill, foot, top; `uGlare`: heat, seconds, how far behind. */
export const SHAFT_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;uniform vec3 uEye,uGlare;uniform vec4 uShaft;${PLACE}
out vec3 vP;out vec2 vQ;
void main(){vec2 to=normalize(uAt.xz-uEye.xz+vec2(1e-4,0.)),side=vec2(-to.y,to.x);float y=mix(.03,uShaft.w,position.y);
  // It leans and bends a little on its way, and is wider where it stands on the floor.
  float w=uShaft.x*(1.+.45*exp(-y*.9)+.018*y),bend=.10*y+.32*sin(y*.42+uGlare.y*1.7)*smoothstep(0.,4.,y);
  vec2 p=uAt.xz+to*uGlare.z+side*(position.x*w*1.5+bend);vP=vec3(p.x,y,p.y);vQ=vec2(position.x*1.5,y);
  gl_Position=uVP*vec4(vP,1.);}
`;
export const SHAFT_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP;in vec2 vQ;uniform vec4 uShaft;uniform vec3 uGlare;uniform float uUpgraded;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float y=vQ.y,t=uGlare.y,wob=(vn(vec2(vQ.x*2.,y*.55-t*2.))-.5)*.9;
  // Long strokes side by side, each at its own height, that pour down.
  float lanes=4.+floor(uShaft.x*4.),q=vQ.x*lanes+wob*1.2,lane=floor(q),k0=h1(vec2(lane,5.)),a=y*(.34+.26*k0)+k0*9.+t*(5.+3.*k0),cell=floor(a);
  vec2 id=vec2(lane,cell);float k=h1(id+17.),o=abs(lane+.5)/lanes;
  if(y<uShaft.z+(k0-.3)*1.6*step(.1,uShaft.z)||o>1.25*(.6+.55*k))discard;
  float there=uShaft.y*(1.28-.95*o)-.22*smoothstep(5.,16.,y);if(k>there)discard;
  float x=(fract(a)-.5)*2.,v=(fract(q)-.5+(h1(id+3.)-.5)*.35)*2.,bristle=vn(vec2(q*6.5,a*2.)+id);
  float e=pow(abs(x),3.)*.9+v*v*(.45+1.1*o)+(bristle-.5)*.8;if(e>.84)discard;
  float m=o+(k-.5)*.35+(1.-uGlare.x)*.5;
  vec3 c=m<.34?vec3(1.42,1.20,.66):m<.62?vec3(1.40,.92,.24):m<.92?vec3(1.28,.60,.07):vec3(1.18,.40,.02);
  if(uUpgraded>.5&&o>.46&&k>.42)c=mix(vec3(.24,.68,1.55),vec3(.55,1.25,1.85),bristle);
  else if(k*7.-floor(k*7.)>.9)c=vec3(.62,.92,.80);
  c=mix(c*vec3(.75,.58,.45),c,smoothstep(.2,.5,bristle))*(.6+.75*bristle);
  o0=vec4(squash(distant(warm(c),vP)),1.);o1=vec4(.5,.5,1.,(.35+.6*bristle)*(1.-smoothstep(.5,.9,e)));}
`;

/** Gold in the broken stone. `uCrack`: seconds since the blow, how far the cracks have run, how wide they still are, how far they may run. */
export const CRACK_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;uniform vec4 uCrack;uniform vec3 uStruck;${PLACE}
out vec3 vP;out vec2 vQ;
void main(){vQ=position.xy*uCrack.w;vP=way(vec3(uStruck.x+vQ.x,.026,uStruck.z+vQ.y))+uAt;gl_Position=uVP*vec4(vP,1.);}
`;
export const CRACK_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${WARM}
in vec3 vP;in vec2 vQ;uniform vec4 uCrack;uniform float uStroke;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const float ROUND=11.;
vec2 seed(vec2 c){return h2(vec2(c.x,mod(c.y,ROUND))+3.7);}
void main(){float r=length(vQ);if(r>uCrack.y||r<.05)discard;
  // Shards that grow with the distance from the fist: cells in the logarithm of it.
  vec2 bent=vQ+(vec2(vn(vQ*2.7),vn(vQ*2.7+9.))-.5)*.34*min(1.,r);
  float size=6.2831853/ROUND;vec2 q=vec2(log(max(length(bent),.03))/size*.8,atan(bent.y,bent.x)/size),g=floor(q),f=q-g;
  vec2 near=vec2(0.),mine=vec2(0.);float best=9.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=vec2(i,j),d=c+seed(g+c)-f;float l=dot(d,d);if(l<best){best=l;near=d;mine=c;}}
  float edge=9.;vec2 other=vec2(0.);
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 c=mine+vec2(i,j),d=c+seed(g+c)-f;vec2 w=d-near;if(dot(w,w)<1e-5)continue;
    float l=dot(.5*(near+d),normalize(w));if(l<edge){edge=l;other=c;}}
  vec2 A=g+mine,B=g+other;A.y=mod(A.y,ROUND);B.y=mod(B.y,ROUND);
  float k=h1(A+B+vec2(A.x*B.x,A.y*B.y)*.37),share=r/uCrack.w;
  // Fewer and fewer of them run on; the last ones reach the rim.
  if(k<smoothstep(.22,.92,share)*.95)discard;
  float metres=edge*size*r,far=length(vP-uEye),least=uStroke*far*.11/sqrt(max(.1,(uEye.y-vP.y)/far));
  float ragged=.65+.7*vn(vQ*11.),wide=max(least,(.105-.068*share)*ragged*(.6+.7*k))*uCrack.z;
  float hot=clamp(1.25-(uCrack.x-.10*share)*(.42+.34*h1(A+B+5.))-.30*share+.22*(vn(vQ*5.+uCrack.x*.8)-.5),0.,1.2);
  if(metres>wide*1.9)discard;
  float bristle=vn(vQ*vec2(17.,23.));vec3 c;
  if(metres>wide)c=mix(vec3(.030,.026,.075),vec3(.42,.10,.015),smoothstep(.25,.95,hot)); // the broken rim
  else{float m=hot-.35*metres/wide;c=m>.78?vec3(1.42,1.20,.66):m>.58?vec3(1.38,.86,.18):m>.38?vec3(1.25,.52,.05):m>.18?vec3(1.02,.27,.015):vec3(.42,.075,.012);}
  c*=.72+.55*bristle;
  o0=vec4(squash(distant(warm(c),vP)),1.);o1=vec4(.5,.5,1.,metres>wide?.75*bristle:.2);}
`;
