import{t as e}from"./waves-2zb2yuaV.js";import{Qr as t,R as n,Zr as r,d as i,en as a,vn as o,wt as s,yr as c}from"./shaders-DpYS_Inp.js";import{d as l,l as u}from"./scene-hero-C7IhkDob.js";var d=[`#080516`,`#1a1240`,`#37266f`,`#6b54a8`,`#ab99d6`],f=[`#14040e`,`#430a1f`,`#8a1428`,`#d63a30`,`#ff9560`],{strikes:p,opens:m,rises:h,lands:g,ends:_}=e,v=e=>e<m?l(p[10]+.08,m-.12,e):0;function y(e){let t=[.26,.24,.18,.14,.1,.08].reduce((t,n,r)=>t+n*l(p[r]-.05,p[r]+.45,e),0),n=p.map((t,n)=>({since:e-t,loud:n===11?1.2:.62+.03*n})).filter(({since:e})=>e>=0).slice(-2),r=e=>{let t=n[n.length-1-e];return t?[t.since*1.15,t.loud*Math.exp(-t.since*2.6)]:[0,0]},i=l(p[10]+.05,p[10]+.45,e)*(1-l(m,m+.1,e)),a=Math.max(0,Math.min(e,m)-p[10]),o=e<g?0:l(_-.66,_-.05,e);return{much:o>=1?0:1.04*u(.27,1,t)*l(.5,p[0],e),turned:.05*e-.05*a+.16*Math.max(0,e-m)**1.2,red:(.3+.4*l(p[2],p[9],e))*(1-.55*i)+.5*l(m,m+.12,e)*(1-.5*l(h,g,e)),blown:o,rings:[...r(0),...r(1)],dark:1-.3*i-.35*l(h-.1,h+.4,e),closes:v(e)}}var b=`
precision highp float;in vec3 position;uniform mat4 uVP;uniform vec3 uEye;out vec3 vD;
void main(){vD=position;gl_Position=uVP*vec4(uEye+position*330.,1.);}
`,x=`
precision highp float;precision highp int;
${i}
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
`;function S(e,{cold:i=d,hot:l=f,heading:u,up:p=.171}={}){let m=new s(2,2,2);m.deleteAttribute(`normal`),m.deleteAttribute(`uv`);let h=e=>e.map(e=>new r(...n(e))),g={uStorm:{value:new t},uRings:{value:new t},uDark:{value:1},uCloses:{value:0},uViolet:{value:h(i)},uCrimson:{value:h(l)}},[_,v,y]=[Math.sin(u??0)*Math.cos(p),Math.sin(p),Math.cos(u??0)*Math.cos(p)],S=e=>e.toFixed(5),C=u===void 0?x:x.replace(`CLOCK=vec3(0.,.17,.985)`,`CLOCK=vec3(${S(_)},${S(v)},${S(y)})`).replace(`vec2(0.,.86)-p`,`vec2(${S(_/(1+Math.abs(v)))},${S(y/(1+Math.abs(v)))})-p`),w=new c({glslVersion:a,vertexShader:b,fragmentShader:C,blending:0,side:1,uniforms:{...e.shared,...g}}),T=new o(m,w);return T.frustumCulled=!1,T.visible=!1,T.renderOrder=2e6,e.scene.add(T),{show(e){T.visible=e!==null&&e.much>0,e&&(g.uStorm.value.set(e.much,e.turned,e.red,e.blown),g.uRings.value.set(...e.rings),g.uDark.value=e.dark,g.uCloses.value=e.closes)},dispose(){e.scene.remove(T),m.dispose(),w.dispose()}}}export{S as n,y as r,v as t};