import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";

/** How the Marionette's strokes are painted. Every fragment writes its colour and, for the painter, its normal and height. */

export const VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec3 position;in vec4 s0,s1,s2,s3,s4;
uniform mat4 uVP;uniform vec3 uEye;
out vec3 vP,vN;out vec2 vQ;flat out vec4 vC;flat out vec4 vS;
void main(){float u=position.x,v=position.y,w=s0.w*mix(1.,s4.w,u);
  vec3 a=s0.xyz,b=s1.xyz,c=s2.xyz,p=mix(mix(a,b,u),mix(b,c,u),u),t=mix(b-a,c-b,u);t=dot(t,t)>1e-10?normalize(t):vec3(0.,1.,0.);
  vec3 V=uEye-p;float far=length(V);bool lies=dot(s3.xyz,s3.xyz)>.01;
  vec3 side=cross(lies?s3.xyz:V,t);side=dot(side,side)>1e-10?normalize(side):vec3(1.,0.,0.);
  // Hardly ever thinner than two pixels, and gone right before the lens.
  w=max(w,min(far*(s3.w==1.?.00115:.0009),w*2.));if(!lies)w*=s3.w>3.5?1.:smoothstep(1.2,s3.w<.5?4.2:3.4,far);
  p+=side*v*w;vP=p;vN=normalize(cross(t,side));vQ=vec2(u,v);vC=vec4(s4.xyz,s1.w);
  vS=vec4(s2.w,s3.w,length(c-a)/max(w,.001),lies?1.:0.);gl_Position=uVP*vec4(p,1.);}
`;

export const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}
in vec3 vP,vN;in vec2 vQ;flat in vec4 vC;flat in vec4 vS;
uniform vec3 uRight,uUp;uniform vec2 uSize;uniform float uClear;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
// Red that is only made brighter would turn orange and then white: it keeps its hue.
vec3 keep(vec3 c){float top=max(c.r,max(c.g,c.b));return top>1.45?c*1.45/top:c;}
void main(){float u=vQ.x,v=vQ.y,seed=vS.x,k=h1(vec2(seed,3.)),high;vec3 c,V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;
  // Nothing in the air may hide what he aims at.
  if(vS.w<.5&&length(vP-uEye)<uClear){vec2 q=(gl_FragCoord.xy-uSize*.5)/uSize.y;if(length(q)<.034+.022*h1(vec2(floor(u*24.),seed)))discard;}
  if(vS.y==1.){ // a string: round, twisted, worn dark in places, with a wet light along it
    float worn=vn(vec2(vP.y*2.3+seed*3.,seed+dot(vP.xz,vec2(1.7,1.3)))),n=sqrt(max(0.,1.-v*v)),twist=.5+.5*sin(u*vS.z*1.1+v*2.4+seed);
    if(abs(v)>.62+.5*worn)discard;
    float shine=smoothstep(.45,.95,1.-abs(v+.3))*smoothstep(.45,.8,worn);
    c=mix(vec3(.050,.006,.030),vC.rgb*(.4+vC.a),smoothstep(.12,.62,worn+.25*(vC.a-1.)))*(.2+.8*n*n)*(.55+.6*twist);
    c+=vec3(1.,.46,.42)*shine*(.05+.30*vC.a)*(.4+.8*twist);high=.35+.5*n;
  }else if(vS.y==3.){ // a splinter: straight edges, broken ends, the grain along it
    float torn=vn(vec2(v*3.+seed,seed*3.)),grain=vn(vec2(u*2.+seed,v*7.+seed*5.));
    if(u<.16*torn||u>1.-.22*vn(vec2(v*4.+seed*2.,seed)))discard;
    vec3 alb=vC.rgb*(.35+1.15*grain);alb=mix(alb,vC.rgb*1.9+.06,smoothstep(.72,.95,abs(v))*step(.5,k));
    vec3 key=normalize(uUp*.75-uRight*.55+V*.65);
    c=shade(alb,normalize(N+vec3(0.,.5,0.)),vP)+alb*vec3(.30,.27,.32)*(.55+.6*max(dot(N,key),0.));high=.3+.6*grain;
  }else if(vS.y==4.){ // a cloud of dust: short strokes that curl about its middle, pale above and dark below, ragged at the rim
    vec2 p=vec2(v,u*2.-1.);float r=length(p)*(1.2+.35*(vn(p*2.2+seed*3.)-.5)),turn=atan(p.y,p.x)+r*1.7*(k>.5?1.:-1.)+seed;
    float n0=r*4.2+(vn(p*3.+seed)-.5)*.7,ring=floor(n0),n=4.+floor(ring*3.4),a=fract(turn/6.2831853+h1(vec2(ring,seed)))*n;vec2 id=vec2(floor(a)+ring*31.,seed);
    float out_=(ring+.5)/4.2;if(out_>1.||h1(id+17.)<vC.a*(.6+.9*out_)-.1||h1(id+5.)>1.5-out_*1.1)discard;
    float along=(fract(a)-.5)*2.,across=(fract(n0)-.5+along*along*.1)*2.,bristle=vn(vec2(a*2.2,n0*8.)+id),e=along*along*.9+across*across*.95+(bristle-.5)*.6;
    if(e>1.15+(out_<.7?.6*(1.-vC.a):0.))discard;
    float lit=clamp(.5+.55*p.y+(h1(id+3.)-.5)*.45,0.,1.);vec3 alb=vC.rgb*mix(.22,.95,lit*lit*(3.-2.*lit))*(.8+.4*bristle);
    c=shade(alb,normalize(vec3(0.,1.,0.)+V*.5),vP)+alb*vec3(.20,.20,.27);high=.25+.6*bristle;
  }else{
    // Its belly is before the middle; behind it the hairs part and the paint runs dry.
    float x=u*2.-1.,hairs=clamp(vS.z*.12,1.,6.),belly=(.62+.38*smoothstep(0.,.3,u))*(1.-.38*smoothstep(.45,1.,u))*(.84+.32*vn(vec2(u*3.+seed*2.,seed)));
    float q=v/belly,bristle=vn(vec2(u*hairs*2.+seed*7.,q*4.5+seed)),hair=vn(vec2(u*hairs*.8+seed*3.,q*9.+seed*5.)),e=pow(abs(x),2.8)*.9+q*q*.78+(bristle-.5)*.6;
    if(e>.86||hair<.46*smoothstep(.5,1.,u))discard;
    float wet=bristle*.55+hair*.45;high=(.25+.75*wet)*(1.-smoothstep(.55,.88,e));
    if(vS.y>1.5){
      float lit=smoothstep(.2,.8,.5+.4*q*(k>.5?1.:-1.)+.7*(wet-.5));vec3 alb=vC.rgb*mix(.42,1.5,lit),key=normalize(uUp*.75-uRight*.55+V*.65);
      c=shade(alb,normalize(N+vec3(0.,.6,0.)),vP)+alb*vec3(.24,.24,.32)*(.6+.8*k);
    }else{
      // One brush loaded with three paints: plum at one edge, its own colour, and what is hottest on the ridge. It cools towards its end.
      float heat=vC.a,load=.5+.42*q*(k>.5?1.:-1.)+1.05*(wet-.5)+.30*(.42-u)+.34*(heat-1.35);
      vec3 dark=vC.rgb*.11+vec3(.034,.005,.050),pale=mix(vC.rgb,vec3(1.,.42,.22),.5)*(.80+.40*heat);
      c=mix(dark,vC.rgb*(.34+.52*heat),smoothstep(.16,.46,load));
      c=mix(c,pale,smoothstep(.80,1.02,load)*smoothstep(.95,1.7,heat));
      c*=.85+.3*k;
    }
  }
  o0=vec4(squash(distant(keep(max(c,0.)),vP)),1.);o1=vec4(octE(N),1.,high);}
`;
