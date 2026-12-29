import{n as e,t}from"./rooftops-DfCtxmHR.js";import{a as n,c as r,l as i,n as a,t as o}from"./scene-strokes-DbVs_30W.js";import{a as s,c,l,n as u,o as d,r as f,s as p,t as m}from"./hero-CzP0ujZR.js";import{En as h,Et as g,H as _,Hr as v,Kr as ee,Kt as te,Qr as y,R as b,Wt as ne,Xt as x,Zr as S,_ as re,_n as ie,an as ae,cn as oe,d as C,ei as se,en as w,g as ce,in as le,jn as ue,tn as de,u as T,v as et,vn as E,yr as D}from"./shaders-DpYS_Inp.js";import{n as tt}from"./rig-mI_mOHhO.js";import{c as O,d as k,f as nt,l as A}from"./scene-hero-C7IhkDob.js";import{d as rt,o as it,s as at,u as ot}from"./cistern-acts-DGHnyLmc.js";var{hero:j}=e,[st,ct,lt]=[[13.8,6.9,173.4],[j.x,j.y+1.93,j.z],46],[M,N]=[768,1152];function ut(e){let t=new se(M,N,{count:2,type:de,minFilter:h,magFilter:h}),n=t.textures[1];n.type=v,t.depthTexture=new ne(M,N,ee);let r=new ue(lt,M/N,.12,700);r.position.set(...st),r.lookAt(...ct),r.updateMatrixWorld();let[i,a,o]=[new S,new S,new S];r.matrixWorld.extractBasis(i,a,o);let s=new ie().multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),c=Math.tan(lt*Math.PI/360),l={uVP:s,uInvVP:s.clone().invert(),uEye:r.position,uRight:i,uUp:a,uStroke:2*c/140,uTalk:new y(j.x,j.y+1.7,j.z,.7)};return{uniforms:{tSeen:{value:t.texture},tDeep:{value:t.depthTexture},tTurned:{value:n},uWay:{value:o.clone().negate()},uAcross:{value:i.clone().multiplyScalar(c*M/N)},uOver:{value:a.clone().multiplyScalar(c)}},ready:e=>e.initRenderTarget(t),draw(n){let{shared:i}=e,a=Object.keys(l).map(e=>[e,i[e].value]),o=n.getRenderTarget();for(let e in l)i[e].value=l[e];n.setRenderTarget(t),n.clear(!0,!0,!1),n.render(e.scene,r);for(let[e,t]of a)i[e].value=t;n.setRenderTarget(o)}}}var P=new tt(at);function F(e,t,n,r){P.reset(),it(P,`meet`,e,{act:`meet`,t:e,time:0,seed:-1,way:0,speed:{ahead:0,left:0}});let[i,a,o]=P.point(`hatch`,[t,3.57+n,1.43+r]);return[13.7-i,4.4+a,177-o]}var dt=`
precision highp float;in vec2 corner;uniform mat4 uVP;uniform vec3 uAt,uSide,uTop;out vec2 vQ;out vec3 vP;
void main(){vQ=corner;vP=uAt+uSide*corner.x+uTop*corner.y;gl_Position=uVP*vec4(vP,1.);}
`,en=`
precision highp float;precision highp int;precision highp sampler2D;
${C}${T}${et}${re}${ce}
in vec2 vQ;uniform sampler2D tSeen,tDeep,tTurned;uniform vec3 uWay,uAcross,uOver;const float FAR=6.4,DOWN=.45;in vec3 vP;uniform sampler2D tRound;uniform float uStroke;uniform vec3 uSide,uTop;uniform vec4 uLid,uMan;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
/** The world before the eye, as a ball of wet glass has it: large in the middle, bent and pressed together towards the rim. */
vec2 bent(vec2 m){return m*vec2(-1.5,1.)*(.60+.42*dot(m,m))*.632-vec2(0.,.35);}
/** And what is far behind him is drawn down, so that the horizon, the lamps and the sky come together about his hat. */
vec2 down(vec2 m){vec2 u=bent(m);return vec2(u.x*1.2,u.y*1.1+DOWN+.10*m.x*m.x);}
float far(vec2 u){return .12/max(1.-textureLod(tDeep,clamp(u*.5+.5,.002,.998),0.).r,1e-4);}
vec3 look(vec2 u){vec2 v=clamp(u*.5+.5,.002,.998);
  if(textureLod(tDeep,v,0.).r>=1.)return textureLod(tSky,skyUv(skyAt(normalize(uWay+uAcross*u.x+uOver*u.y))),0.).rgb*1.5+vec3(.02,.05,.12);
  vec3 c=textureLod(tSeen,v,0.).rgb;return c/(1.-.35*min(c,vec3(2.2)));}
/** Him alone, at one place: his colour under a light that comes from the stars on one side; nothing where he is not. */
vec4 him(vec2 u){if(far(u)>FAR)return vec4(0.);vec3 N=octD(textureLod(tTurned,clamp(u*.5+.5,.002,.998),0.).xy);
  return vec4(look(u)*mix(.80,2.20,smoothstep(-.8,.9,dot(N,normalize(uAcross))*.85+dot(N,normalize(uOver))*.45)),1.);}
/** He is painted with a fine brush, finest in his face, and all that is behind him with a broader one. Towards the rim of the pupil he sinks into its dark. */
vec3 seen(vec2 q,vec2 m,float px,float slit){
  Stroke s=strokeAt(tRound,q,px*.17,3.),b=strokeAt(tRound,q,px*.30,9.);
  vec2 on=s.hit?(s.centre-q)*mix(.55,.12,smoothstep(.36,.44,m.y))/.70:vec2(0.),broad=down(m+(b.hit?(b.centre-q)/.70:vec2(0.)));
  float gap=1.;for(int i=0;i<3&&far(broad)<FAR;i++){broad.x+=broad.x<0.?-.12:.12;gap=.4;} // between his arm and his coat it is dark
  vec3 c=look(broad)*(.74+.52*b.rnd)*.95*gap;
  // Five looks for every dot, or his outline would be a stair. No stroke of him takes its colour from beside him.
  vec4 sum=vec4(0.);vec2 dx=dFdx(m)*.5,dy=dFdy(m)*.5;
  for(int i=0;i<5;i++){vec2 e=m+(i==1?dx+dy*.4:i==2?-dx-dy*.4:i==3?dy-dx*.4:i==4?dx*.4-dy:vec2(0.));vec4 h=him(bent(e));if(h.a>0.){vec4 t=him(bent(e+on));sum+=t.a>0.?t:h;}}
  if(sum.a>0.)c=mix(c,sum.rgb/sum.a*(.88+.26*s.rnd),sum.a*.2);
  float deep=smoothstep(.0,-.17,slit+.03*(b.rnd-.5))*mix(.55,1.,smoothstep(-.85,.05,m.y+.1*(b.rnd-.5)));return c*mix(vec3(.10,.05,.12),vec3(1.),deep);}
/** The film of water over the whole eye: the bent sky and what stands under it lie faintly on the iris too, and one long window of light crosses both. */
vec3 wet(vec3 c,vec2 q,vec2 m,float px,float slit){
  Stroke b=strokeAt(tRound,q,px*.36,9.);vec2 at=m+(b.hit?(b.centre-q)/.70:vec2(0.));float out_=smoothstep(.0,.05,slit);
  if(out_>0.){vec3 there=look(clamp(down(at*vec2(.62,.80)),-.98,.98));
    c=mix(c,c*(.42+1.5*there)+there*.10,out_*.75*smoothstep(1.32,.75,length(at)));}
  float r=length(at-vec2(.52,-.10)),bow=smoothstep(.93,.98,r)*smoothstep(1.13,1.06,r)*smoothstep(-.15,.30,at.y)*smoothstep(1.05,.80,length(at));
  return mix(c,vec3(.80,.86,.95)*(.75+.5*b.rnd),.50*bow);}
void main(){vec2 q=vQ;float r=length(q);if(r>1.)discard;vec3 N=normalize(cross(uSide,uTop));if(dot(N,uEye-vP)<0.)N=-N;
  float px=uStroke*length(uEye-vP)/length(uSide);Stroke s=strokeAt(tRound,q,px*.7,7.);vec2 p=s.hit?s.centre:q;float k=s.rnd;vec3 c;
  float open=(1.-uLid.x)*1.12*(1.-.30*q.x*q.x);
  if(abs(q.y)>open){ // iron, with a row of rivets, and dark where the lids meet
    vec3 alb=mix(vec3(.17,.085,.060),vec3(.30,.16,.11),k)*(.72+.35*vn(p*vec2(9.,3.)));c=shade(alb,N,vP);
    c+=alb*vec3(.215,.22,.262)*.9;c*=1.-.8*smoothstep(.09,.015,abs(q.y)-open);
    vec2 v=vec2(fract(q.x*4.+.5)-.5,(abs(q.y)-.55)*4.);c*=1.+.9*smoothstep(.17,.10,length(v))*(v.y>0.?1.:-.4);c*=1.-.6*smoothstep(.9,1.,r);
    c*=dim(vP);
  }else{
    if(k>uLid.y)discard;
    vec2 e=p-uMan.xy*.26,w=q-uMan.xy*.26;float n=length(e),a=atan(e.x,e.y),f=vn(vec2(a*9.,n*2.4))*.7+k*.3;
    c=mix(vec3(2.1,.95,.20),vec3(1.5,.20,.04),smoothstep(.18,.52,n+.22*(f-.5)));c=mix(c,vec3(.42,.012,.02),smoothstep(.55,.98,r+.18*(f-.5)));c*=.72+.6*f;
    float wide=mix(.60,.31,uLid.z),tall=.70,y=w.y/tall,slit=abs(w.x)-wide*(1.-y*y)-mix(.02,.006,uMan.z)*(k-.5);
    if(abs(y)<1.&&slit<0.){c=mix(vec3(.012,.006,.022),vec3(.05,.012,.03),k);
      if(uMan.z>0.)c=mix(c,seen(q,w/tall,px,slit),uMan.z*smoothstep(0.,-.05,slit));
    }else c*=1.-.55*smoothstep(.07,.0,slit)*step(abs(y),1.);
    if(uMan.z>0.)c=mix(c,wet(c,q,w/tall,px,slit),uMan.z);
    c+=vec3(1.5,1.35,1.2)*smoothstep(.13,.09,length((q-vec2(-.42,.46))*vec2(1.,1.3)));
    c*=1.-.5*smoothstep(.12,.0,open-abs(q.y))*step(.01,uLid.x);}
  o0=vec4(squash(max(c,0.)),1.);o1=vec4(octE(N),1.,s.height);}
`;function tn(e){let t=new g;t.setAttribute(`corner`,new x([-1,-1,1,-1,1,1,-1,1],2)),t.setIndex([0,1,2,0,2,3]);let[n,r,i,a,o]=[new S,new S,new S,new y,new y],s={uAt:{value:n},uSide:{value:r},uTop:{value:i},uLid:{value:a},uMan:{value:o}},c=ut(e),l=new E(t,new D({glslVersion:w,vertexShader:dt,fragmentShader:en,blending:0,side:2,uniforms:{...e.shared,...s,...c.uniforms}}));l.frustumCulled=!1,l.visible=!1;let u=!1;return l.onBeforeRender=e=>{u||c.ready(e),u=!0,o.z<=0||(l.visible=!1,c.draw(e),l.visible=!0)},e.scene.add(l),{show(e,t){if(l.visible=t!==null&&(t.shut>0||t.much>0),!t||!l.visible)return;let s=.315;n.set(...F(e,0,0,.03)),r.set(...F(e,s,0,.03)).sub(n),i.set(...F(e,0,s,.03)).sub(n),a.set(t.shut,t.much,t.narrow,0),o.set(t.looks[0],t.looks[1],t.man,0)}}}var{stages:I,lasts:nn}=e,L={puddle:t.drops[0],him:t.hat-.28,above:t.beats[0],hangs:t.hangs,mirror:t.mirror-.35,first:t.wakes,second:t.feet[1]-.05,third:t.feet[2]-.05,fourth:t.feet[3]-.05,moon:t.moon,stamps:t.stamps-.32,stays:t.stays,face:t.face},R=L,{feet:z}=t,B=[13.7,4.4,168.86],rn=[{eye:[10.4,4.7,176.6],at:[13.05,5.75,170],fov:40},{eye:[17.7,4.62,177.6],at:[13.4,5.9,170.6],fov:46},{eye:[17.4,4.7,165.2],at:[14,6.5,172.5],fov:54},{eye:[13.3,4.7,183.6],at:[13.7,7.4,172],fov:46}],V=[-6,6,131.5],H=[13.96,6,169.8],an=e=>e<t.lifts?0:2.6*(e-t.lifts)**2,on=e=>e<R.second?0:e<R.third?1:e<R.fourth?2:3,sn=e=>e>=R.first&&e<R.moon?rn[on(e)].eye:null;function cn(e){if(e<R.him)return c(e,d([15.45,5.5,168.1],[15.25,4.98,168.9],R.puddle,R.him,e),d([14.72,4.4,171.2],[14.62,4.42,171.7],R.puddle,R.him,e),44,{seed:2,roll:-.05});if(e<R.above)return c(e,d([14.75,5.3,170.5],[14.55,5.42,170.2],R.him,R.above,e),[13.8,6.1+.05*k(R.him,R.above,e),168.86],36,{seed:3,roll:.05,light:[14,6,169.5],lit:.8});if(e<R.hangs){let[n,r]=[A(.34,-.06,k(R.above-.4,R.hangs,e)),f(e,t.beats.map(e=>[e,1]),8)];return{...c(e,d([13.7,34,174.3],[13.7,29.5,174.3],R.above,R.hangs,e),[13.7,4.4,174.5],46-1.6*r,{seed:4,sway:.001}),up:[Math.sin(n),0,Math.cos(n)]}}if(e<R.mirror)return c(0,[13.86,5.93,170.42],[13.78,6.05,168.86],28,{sway:0,light:[13.7,6.1,169.1],lit:.75});if(e<R.first)return c(e,d([16.3,5.1,164.5],[16.1,4.95,165],R.mirror,R.first,e),[13.6,A(4.35,4.25,k(R.mirror,R.first,e)),177],66,{seed:6,sway:.0015});if(e<R.moon){let t=on(e),{eye:n,at:r,fov:i}=rn[t];return c(e,[n[0],n[1],n[2]+(t===2?-.5:.5)*(e-z[t])],r,i,{seed:7+t,shake:f(e,[[z[t],.7+.1*t]],8),roll:t%2?-.05:.05,light:[B[0],5.6,B[2]+.6],lit:.75})}if(e<R.stamps)return c(e,V,d([13.9,7.5,177],[13.9,7.95,177],R.moon,t.top,e),11.5,{seed:8,sway:6e-4,light:[13.7,-40,170],lit:.95});if(e<R.stays){let n=f(e,[[t.stamps,1]],5)+.35*k(t.roars,t.roars+.08,e);return c(e,d([18.8,9.6,181.6],[18.6,9.9,180.9],R.stamps,R.stays,e),[14.6,5.9,170.2],54,{seed:9,shake:Math.min(1,n),roll:-.05,light:[13.7,5.6,169.6],lit:.5})}if(e<R.face)return c(e,d([15.3,4.75,171.2],[15.05,4.85,170.75],R.stays,R.face,e),[13.62,5.8,168.5],46,{seed:11,shake:.4*(1-k(R.stays,R.face,e)),roll:-.09,light:[13.9,5.9,169.4],lit:.65});let n=k(R.face,t.finds+.25,e),r=F(e,0,0,0),i=F(e,.25,-.35,2.1);return c(e,u([14.75,4.72,172.5],i,n),u([13.6,7.4,175.6],r,k(R.face,t.finds-.1,e)),A(62,27,n),{seed:10,roll:.05,sway:.003})}var ln=420,U=8,un=`
precision highp float;in vec2 corner;in vec4 d0,d1;uniform mat4 uVP;uniform vec3 uEye;out vec2 vQ;out vec3 vV,vX,vY;flat out vec2 vS;
void main(){vec3 V=normalize(d0.xyz-uEye),way=d1.xyz;float drawn=length(way);
  vec3 up=drawn>1e-4?way/drawn:vec3(0.,1.,0.);vec3 side=normalize(cross(V,up)+vec3(1e-5,0.,0.));up=normalize(cross(side,V));
  float r=max(d0.w,length(d0.xyz-uEye)*.0011);
  vQ=corner;vV=V;vX=side;vY=up;vS=vec2(d1.w,1.+drawn);gl_Position=uVP*vec4(d0.xyz+(side*corner.x+up*corner.y*(1.+drawn))*r-V*r,1.);}
`,dn=`
precision highp float;precision highp int;precision highp sampler2D;
${C}${ce}
in vec2 vQ;in vec3 vV,vX,vY;flat in vec2 vS;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec2 q=vQ;
  // The longer it is, the thinner behind: the way it goes is up.
  float tail=smoothstep(1.,2.6,vS.y);q.x/=mix(1.,sqrt(max(.02,(1.-q.y)*.5))*1.15,tail);
  float r=dot(q,q);if(r>1.)discard;float z=sqrt(1.-r);
  float a=vn(q*3.+vS.x*9.),line=smoothstep(.70,.96,r);
  vec3 N=normalize(vX*q.x+vY*q.y-vV*z),R=refract(vV,N,.72);R=normalize(mix(vV,vec3(-R.x,-R.y,R.z),.9)-N*.9);R.y=abs(R.y+.12);
  vec3 c=textureLod(tSky,skyUv(skyAt(normalize(R))),1.).rgb*(.75+.6*a);
  // Below its middle the light gathers; along its edge it is ink. The moon stands in it.
  c*=.75+1.1*smoothstep(.2,-.9,q.y);float far=length(q-vec2(.22,-.34));c=mix(c,vec3(1.5,.13,.05)*(.7+.6*a),smoothstep(.27,.21,far)*vS.x);c+=vec3(.9,.10,.12)*smoothstep(.55,.2,far)*vS.x*.5;
  c=mix(c,vec3(.02,.025,.10),line*.75);c+=vec3(1.7,1.6,1.4)*smoothstep(.2,.1,length((q-vec2(-.36,.42))*vec2(1.,1.4)));
  c=max(c,0.);o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(N),1.,.5+.4*z);}
`;function er(e){let t=new Float32Array(ln*U),n=0,r=new le;r.setAttribute(`corner`,new x([-1,-1,1,-1,1,1,-1,1],2)),r.setIndex([0,1,2,0,2,3]);let i=new ae(t,U).setUsage(te);r.setAttribute(`d0`,new oe(i,4,0)),r.setAttribute(`d1`,new oe(i,4,4)),r.instanceCount=1;let a=new E(r,new D({glslVersion:w,vertexShader:un,fragmentShader:dn,blending:0,side:2,uniforms:{...e.shared}}));return a.frustumCulled=!1,a.visible=!1,e.scene.add(a),{clear(){n=0},add([e,r,i],a,[o,s,c]=[0,0,0],l=.6){n<ln&&a>.001&&t.set([e,r,i,a,o,s,c,l],n++*U)},show(){a.visible=n>0,r.instanceCount=Math.max(1,n),a.visible&&(i.clearUpdateRanges(),i.addUpdateRange(0,n*U),i.needsUpdate=!0)}}}var tr=`
precision highp float;in vec2 corner;uniform mat4 uVP;uniform vec3 uEye,uWay;uniform float uWide;out vec2 vQ;out vec3 vD;
void main(){vec3 side=normalize(cross(uWay,vec3(0.,1.,0.))),up=cross(side,uWay);vQ=corner*REACH;
  vD=uWay+(side*vQ.x+up*vQ.y)*tan(uWide);gl_Position=uVP*vec4(uEye+vD*90.,1.);}
`,nr=`
precision highp float;precision highp int;
${C}
in vec2 vQ;in vec3 vD;uniform vec3 uInk[7],uWay,uEye;uniform float uTime,uOut;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const float CELL=.062;
// Colour of the paint at a place, in half widths of the moon.
vec3 paint(vec2 p,float k){float r=length(p),ring=.5+.5*cos((r-1.)*15.+k*1.6);vec3 c;
  if(r<1.){
    float light=1.-smoothstep(.0,1.05,length(p-vec2(-.22,.16)));
    c=mix(uInk[1],uInk[2],smoothstep(.02,.34,light+(k-.5)*.22));c=mix(c,uInk[3],smoothstep(.30,.72,light+(k-.5)*.3));
    c=mix(c,uInk[1],.75*smoothstep(.55,.78,vn(p*3.1+4.)+(k-.5)*.12));
    float bite=length(p-vec2(.26,-.10));c=mix(c,uInk[4],smoothstep(.94,1.05,bite));c=mix(c,uInk[5],smoothstep(1.10,1.2,bite));
    // Put out: its middle is dark blood, and what is left of it burns along the rim.
    float ring=smoothstep(.60,.80,r+(k-.5)*.10);vec3 fire=mix(uInk[3],uInk[5],smoothstep(.72,1.,r+(k-.5)*.35))*1.35;
    return mix(c,mix(mix(uInk[1]*.55,uInk[2]*.5,k*smoothstep(.1,.6,r)),fire,ring),uOut);}
  float off=r-1.;c=mix(uInk[2],uInk[6],smoothstep(.0,.5,off+(k-.5)*.25));c=mix(c,uInk[0],smoothstep(.45,1.3,off+(k-.5)*.4));
  return mix(c*.55,c*1.15,ring)+uInk[3]*.7*uOut*exp(-off*7.);}
void main(){gl_FragDepth=.99999;float over=uEye.y+vD.y/vD.z*(163.4-uEye.z)-4.9;
  // The roof itself is ink, with a little of the fire along its edge.
  if(over<.05*vn(vec2(vD.x/vD.z*160.,3.))){o0=vec4(vec3(1.1,.16,.04)*smoothstep(-.10,-.02,over)*smoothstep(1.7,.2,length(vec2(vQ.x,vQ.y+1.)))+vec3(.02,.02,.05),1.);o1=vec4(.5,.5,1.,.3);return;}
  vec2 q=vQ,cell=floor(q/CELL-1.5);
  float bz=-1.,bh=0.,bk=0.,rise=0.;vec2 at=q;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 c=cell+vec2(i,j);float z=h1(c+31.7);if(z<=bz)continue;
    vec2 ctr=(c+h2(c))*CELL,d=q-ctr;float r=length(ctr);
    float t=(h1(c+5.3)-.5)*.3;vec2 F=vec2(-ctr.y,ctr.x)/max(r,.01);F=mat2(cos(t),sin(t),-sin(t),cos(t))*F;
    float u=dot(d,F),v=dot(d,vec2(-F.y,F.x));v+=u*u*.5/max(r,.15);
    float L=CELL*(1.35+.8*h1(c+9.1)),B=CELL*(.36+.2*h1(c+2.9)),e=u*u/(L*L)+v*v/(B*B)-.2;if(e>=1.)continue;
    float br=vn(vec2(u/CELL*1.6,v/CELL*12.)+c*17.);e+=br*.42;if(e>=1.)continue;
    bz=z;bk=h1(c+7.7);at=ctr;rise=v/B;bh=(.35+.65*br)*(1.-smoothstep(.72,1.,e));}
  if(bz<0.){bk=.35;bh=.1;}
  vec3 c=paint(at,bk)*(.82+.3*bk+.14*rise);
  o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(-uWay),1.,bh);}
`,rr=[`#150a34`,`#7a0a16`,`#c8180f`,`#ff5a24`,`#ff8a3a`,`#ffd58a`,`#7d1650`];function ir(e){let t=new g;t.setAttribute(`corner`,new x([-1,-1,1,-1,1,1,-1,1],2)),t.setIndex([0,1,2,0,2,3]);let n={uWay:{value:new S(0,0,1)},uWide:{value:.1},uOut:{value:0},uInk:{value:rr.map(e=>new S(...b(e)))}},r=e=>e.replaceAll(`REACH`,`5.`),i=new E(t,new D({glslVersion:w,vertexShader:r(tr),fragmentShader:r(nr),blending:0,side:2,depthFunc:1,uniforms:{...e.shared,...n}}));i.frustumCulled=!1,i.visible=!1,i.renderOrder=2e5,e.scene.add(i);let a=[[102,`.022,.026,.060`],[104,`.001,.001,.002`]].map(([n,r],i)=>{let a=new E(t,new D({glslVersion:w,vertexShader:`in vec2 corner;void main(){gl_Position=vec4(corner,0.,1.);}`,side:2,depthTest:!1,depthWrite:!1,fragmentShader:`precision highp float;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){o0=vec4(${r},0.);o1=vec4(0.);}`,blending:5,blendEquation:n,blendSrc:201,blendDst:201,transparent:!1}));return a.frustumCulled=!1,a.visible=!1,a.renderOrder=4e5+i,e.scene.add(a),a}),o=e=>{if(!(e instanceof E)||!(e.material instanceof D))return!1;let{uLegs:t,uLid:n,tBones:r}=e.material.uniforms,{attributes:i}=e.geometry;return!!(t??n??i.d0??i.s0)||(r?.value)?.image.width===at.length*3},s=(e,t,n)=>{e.renderOrder+=t;let{uContour:r}=e.material.uniforms;r&&(r.value*=n)},c=null;return{show(t){if(t&&!c)for(let t of c=e.scene.children.filter(o))s(t,3e5,.34);if(!t&&c){for(let e of c)s(e,-3e5,1/.34);c=null}for(let e of[i,...a])e.visible=t!==null;if(!t)return;let r=Math.cos(t.up);n.uWay.value.set(Math.sin(t.heading)*r,Math.sin(t.up),Math.cos(t.heading)*r),n.uWide.value=t.wide,n.uOut.value=t.out}}}var ar=8,or=`
precision highp float;in vec2 corner;uniform mat4 uVP;out vec3 vP;
void main(){vP=vec3(13.7+corner.x*10.95,4.43,174.4+corner.y*10.95);gl_Position=uVP*vec4(vP,1.);}
`,sr=`
precision highp float;precision highp int;precision highp sampler2D;
${C}${T}${et}${ce}
in vec3 vP;uniform sampler2D tRound,tLong;uniform float uStroke;uniform vec4 uPool,uEyeOn,uRings[${ar}];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
const vec2 TOWER=vec2(13.7,177.);
// Below 1 inside the puddle, which lies along the way from the lens to the tower.
float shore(vec2 p){vec2 d=p-vec2(15.05,170.6);d=vec2(d.x*.982+d.y*.19,d.y*.982-d.x*.19);
  float n=vn(p*.9+2.)*.55+vn(p*2.3+7.)*.22;return length(d/vec2(1.75,4.5))+n-.36;}
float bar(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a,e=p-a;return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.))-r;}
// The tower as the water has it: ink, with its eye. x: how far outside its outline, y: how much light of its eye is there.
vec2 tower(vec2 p,float up){p.x=abs(p.x);vec2 q=p-vec2(0.,up);
  float d=max(abs(q.y-3.5)-.92,q.x-1.27);
  d=min(d,max(abs(q.y-4.72)-.36,q.x-1.38*(1.-smoothstep(4.36,5.25,q.y)*.92)));
  d=min(d,max(abs(q.y-2.6)-.07,q.x-1.68));d=min(d,max(abs(q.y-2.15)-.45,q.x-1.2*sqrt(clamp((q.y-1.68)/.92,0.,1.))));
  d=min(d,bar(q,vec2(1.2,4.15),vec2(2.05,4.15),.13));d=min(d,bar(q,vec2(2.05,4.15),vec2(2.12,3.),.14));
  vec2 hip=vec2(1.,up+2.5),foot=vec2(1.72,.1),knee=vec2(2.15,max(.5,(hip.y+.1)*.56));
  d=min(d,min(bar(p,hip,knee,.15),bar(p,knee,foot,.12)));
  return vec2(d,1.-smoothstep(.2,.36,length(q-vec2(0.,3.57))));}
void main(){vec3 V=vP-uEye;float far=length(V);V/=far;
  float ideal=uStroke*far/sqrt(clamp(abs(V.y),.10,1.));
  Stroke s=strokeAt(tLong,vP.xz,ideal*mix(.62,.3,smoothstep(-1.68,-1.2,uPool.y)),5.);vec2 p=s.hit?s.centre:vP.xz;float k=s.rnd;vec3 c=vec3(0.);float there=0.;
  vec2 bend=vec2(0.);float crest=0.;
  for(int i=0;i<${ar};i++){vec4 g=uRings[i];if(g.w==0.)continue;vec2 d=p-g.xy;float r=length(d),in_=g.w<0.?1.:0.,run=in_>.5?max(0.,1.9-g.z*2.1):g.z*1.5,x=(r-run)/.16;
    float w=abs(g.w)*exp(-g.z*1.5)*exp(-x*x*.28)*smoothstep(.0,.12,r)/(1.+r*.9);bend+=d/max(r,.01)*cos(x*2.6)*w;crest+=max(0.,sin(x*2.6+.8))*w;}
  if(uEyeOn.x>0.){ // the eye of the roof
    vec2 d=p-TOWER;float r=length(d),a=atan(d.x,d.y);
    float wide=1.-pow(abs(d.x)/10.8,2.),lid=abs(d.y)-7.9*max(wide,0.);
    // Streams, as veins first: from the rim to the tower, on ever more ways.
    float vein=vn(vec2(a*5.2+.5*sin(r*.7+a*3.),r*.18))*.7+vn(vec2(a*17.+sin(r*1.1),r*.34+3.))*.3,front=mix(12.5,1.4,smoothstep(0.,.55,uEyeOn.x));
    float flows=vn(vec2(a*24.,r*1.1+uTime*3.4)),wet=smoothstep(.62-.62*smoothstep(.25,1.,uEyeOn.x),.72-.62*smoothstep(.25,1.,uEyeOn.x),vein+.1*(k-.5))*smoothstep(front-.4,front+.8,r+vein*2.);
    if(lid<.0&&wet>.5){there=1.;
      vec3 white=mix(vec3(.05,.09,.27),vec3(.30,.42,.68),smoothstep(.25,.85,flows*.6+k*.5))*(1.-.55*smoothstep(-2.6,0.,lid));
      white=mix(white,vec3(.50,.03,.05),smoothstep(.60,.72,vn(vec2(a*13.+sin(r*2.),r*.5)))*.8*smoothstep(4.6,9.,r));
      float fibre=vn(vec2(a*21.,r*.9+uTime*1.6))*.65+k*.35;
      vec3 iris=mix(vec3(.30,.012,.03),vec3(1.05,.12,.05),smoothstep(.25,.7,fibre));iris=mix(iris,vec3(1.7,.78,.18),smoothstep(3.6,2.1,r+1.6*(fibre-.5)));
      iris=mix(iris,vec3(.05,.01,.05),smoothstep(4.5,5.25,r));iris*=.75+.75*uEyeOn.z*exp(-pow(r-mix(5.4,1.6,smoothstep(1.,0.,uEyeOn.z)),2.)*.5);
      float edge=5.4*uEyeOn.y+.25*(k-.5);c=r<edge?iris:white;c=mix(c,vec3(.012,.008,.03),smoothstep(2.0,1.7,r)*step(.01,uEyeOn.y));
      c*=1.+.35*uEyeOn.z;
    }else if(lid<.55+.25*(k-.5)&&lid>-.2&&uEyeOn.x>.45+.4*abs(d.x)/10.8){there=1.;c=mix(vec3(.014,.012,.045),vec3(.42,.50,.72),step(.86,k));}
  }
  if(there<.5){
    float in_=shore(p)-1.15*uPool.x+.12*(k-.5);if(uPool.x<=0.||in_>0.)discard;
    vec2 calm=(vec2(vn(p*1.7+uTime*.25),vn(p*1.7-uTime*.2+9.))-.5)*.012;vec2 N=bend*.17+calm;
    vec3 r=reflect(normalize(vec3(p.x,4.43,p.y)-uEye),normalize(vec3(-N.x,1.,-N.y)));r.y=abs(r.y);
    c=textureLod(tSky,skyUv(skyAt(normalize(r))),0.).rgb*(.80+.35*k);
    // The moon burns in it, brighter than above.
    c+=c*smoothstep(.25,.8,c.r-c.b)*1.1;
    // In the water it is as big as it feels.
    if(uPool.z>0.||uPool.y>-1.68){float m=length(vec3(-.1905,.316,.9295)-normalize(r))/.215;float a=smoothstep(-1.68,-1.2,uPool.y);
      vec3 disc=mix(vec3(1.5,.24,.06),vec3(.75,.05,.04),smoothstep(.2,.95,m+.3*(k-.5)));disc=mix(disc,vec3(1.9,1.1,.45),smoothstep(.86,.92,m)*step(.3,k));
      c*=1.-.45*a;c=mix(c,disc,a*(1.-smoothstep(.98,1.02,m)));}
    if(r.z>.02){float go=(TOWER.y-p.y)/r.z;vec2 h=vec2(p.x+r.x*go-TOWER.x,r.y*go);vec2 w=tower(h,uPool.y);
      if(w.x<.03){vec3 ink=mix(vec3(.010,.008,.035),vec3(.040,.022,.070),k);ink=mix(ink,vec3(.95,.16,.07),smoothstep(-.09,-.01,w.x)*step(.62,k)*.6);
        c=mix(ink,vec3(2.3,.34,.10)*(.8+.5*k),w.y*uPool.z);}}
    c+=vec3(.75,.62,.72)*crest*.55;c=mix(c,vec3(.02,.025,.08),smoothstep(-.16,-.02,in_)*.75);
    c+=vec3(.5,.42,.55)*smoothstep(.10,.0,abs(in_+.16))*step(.72,k)*.5;}
  o0=vec4(squash(max(c,0.)),1.);o1=vec4(.5,1.,1.,s.height);}
`;function cr(e){let t=new g;t.setAttribute(`corner`,new x([-1,-1,1,-1,1,1,-1,1],2)),t.setIndex([0,2,1,0,3,2]);let n={uPool:{value:new y},uEyeOn:{value:new y},uRings:{value:Array.from({length:ar},()=>new y)}},r=new E(t,new D({glslVersion:w,vertexShader:or,fragmentShader:sr,blending:0,side:2,uniforms:{...e.shared,...n}}));return r.frustumCulled=!1,r.visible=!1,e.scene.add(r),{show(e){r.visible=e!==null&&(e.much>0||e.runs>0),e&&(n.uPool.value.set(e.much,e.stands,e.sees,0),n.uEyeOn.value.set(e.runs,e.iris,e.beat,0),n.uRings.value.forEach((t,n)=>t.set(...e.rings[n]??[0,0,0,0])))}}}var W=4.43,G=9.8,[K,q]=[13.7,177],J={pale:b(`#dbe6ff`),blue:b(`#6f93e0`),deep:b(`#3a5cc4`),blood:b(`#ff4a2a`),gold:b(`#ffc061`)};function Y(e,t,n,r,i,o,s,c,l,u){let d=e=>[t[0]+n[0]*e,t[1]+n[1]*e-.5*G*e*e,t[2]+n[2]*e],[f,p,m]=[d(r),d(i),(i-r)/2];e.add(f,[f[0]+n[0]*m,f[1]+(n[1]-G*r)*m,f[2]+n[2]*m],p,o,s,c,l,a,u)}var lr=(e,t)=>(t[1]+Math.sqrt(t[1]**2+2*G*Math.max(.01,e[1]-W)))/G;function ur({strokes:e,drops:t},n,r,a,o,s,c,l=!1){let[u,d]=l?[1,1.25]:[.4,.85],f=lr(n,r);if(a<0)return;if(a<f+.16){let[t,u]=[Math.max(0,a-.24),Math.min(f,a)],p=O(a/Math.max(.3,f));u>t+.01&&(Y(e,n,r,t,u,o*(1.15-.75*p),s,d,c,.75),Y(e,n,[r[0]*1.16+.25*(i(c,1)-.5),r[1]*.92,r[2]*1.16+.25*(i(c,2)-.5)],Math.max(0,t-.05),Math.max(.02,u-.07),o*.45,l||i(c,3)>.5?s:J.pale,d,c+1,.6))}if(!l)for(let e=0;e<3;e++){let o=a-.03-.05*e;if(o<.2||o>f)continue;let s=1+.35*(i(c,5+e)-.4);t.add([n[0]+r[0]*o*s,n[1]+r[1]*o-.5*G*o*o,n[2]+r[2]*o*s],.02+.035*i(c,8+e),[r[0]*.12,.25+.05*o*G,r[2]*.12],u)}let p=a-f;p>0&&p<.42&&dr({t:0,strokes:e,drops:t},[n[0]+r[0]*f,W,n[2]+r[2]*f],p/.42,.35+o*1.6,s,c,d)}function dr({strokes:e,drops:t},[r,o,s],c,l,u,d,f=.9){for(let p=0;p<5;p++){let[m,h]=[(p+i(d,20))/5*n,l*(.25+.75*c)],g=(e,t,n)=>[r+Math.sin(m+e)*t,o+n,s+Math.cos(m+e)*t];e.add(g(-.5,h,.01),g(0,h*1.15,l*.7*Math.sin(Math.PI*Math.min(1,c+.15))),g(.5,h*1.1,.01),.075*l*(1-c)*2,u,f,d*3+p,a,.7);let _=c*.42,v=(1.4+1.6*i(d,24+p))*_-.5*G*_*_;v>0&&t.add(g(.3,h*1.5,v),.018+.02*i(d,30+p),[0,.3,0])}}function ei(e){let{t:r}=e,a=k(t.feet[1],t.feet[3],r)*(1-.55*k(t.stamps,t.face,r))*(1-k(t.face,t.ends-.7,r));if(a<=0)return;let o=r>=L.moon&&r<L.stamps;if(!(r>=L.stamps&&r<L.stays))for(let t=0;t<34;t++){let s=t/34*n+.1*Math.sin(t*7);if(i(t,11)>.35+.65*a)continue;let c=t%3==0;if(Math.cos(s)<(r>L.face?-.2:-.6)&&(c||r>L.face)||r<L.moon&&Math.abs(Math.sin(s))<.6)continue;let l=.75+.5*i(t,12);for(let n=0;n<2;n++){let u=r/l+i(t,13)+n/2,d=u%1*l,f=r-d,[p,m]=[c?1.4:1.68,4.4+rt(f)+(c?4.34:2.62)],[h,g]=[(.5+1.5*i(t,14))*(.8+.4*i(t+Math.floor(u)*40,15)),.7+1.1*i(t,16)],_=o?i(t,17)>.4?J.blood:J.gold:i(t,17)>.62?J.pale:i(t,17)>.2?J.blue:J.deep;ur(e,[K+Math.sin(s)*p,m,q+Math.cos(s)*p],[Math.sin(s)*h,g,Math.cos(s)*h],d,(o?.085:.07+.09*i(t,18))*a,_,t*9+n*4,o)}}}var ti=1.3;function ni(e){let n=(e-t.stamps)/ti;return n<=0||n>=1?null:{wide:1.1+9.2*(1-(1-n)**1.5),high:1.75*k(0,.16,n)*(1-k(.55,1.05,n)),torn:k(.2,.75,n)}}function ri({t:e,strokes:r,drops:a}){if(e<t.stamps||e>t.face)return;for(let o=0;o<230;o++){let s=t.stamps+.04+.8*i(o,40),c=e-s,l=c>0&&c<.75?ni(s):null;if(!l)continue;let u=Math.PI+(i(o,41)-.5)*(o%4?2.4:n),[d,f]=[Math.sin(u),Math.cos(u)],[p,m]=[3.2+3*i(o,42),.8+3*i(o,43)],h=[K+d*(l.wide+.5),W+l.high*.95,174.9+f*(l.wide+.5)],g=[d*p+i(o,44)-.5,m,f*p];c>lr(h,g)||e>=L.stays&&h[2]+g[2]*c>168||(o%3==0?Y(r,h,g,Math.max(0,c-.05),c,.02+.03*i(o,45),i(o,46)>.4?J.pale:J.blue,.95,1700+o,.6):a.add([h[0]+g[0]*c,h[1]+g[1]*c-.5*G*c*c,h[2]+g[2]*c],.012+.022*i(o,47),[g[0]*.08,.3,g[2]*.08],.2))}let o=t.stamps+.6;if(e>o)for(let t=0;t<120;t++){let n=e-o-.22*i(t,48),s=(i(t,49)-.5)*2,c=[13.7+s*1.1,4.7299999999999995,167.6-.5*i(t,50)],l=[s*2.6,3.2+3.2*i(t,51)*(1-.4*Math.abs(s)),-.8*i(t,52)];n<=0||n>lr(c,l)||(n<.22?Y(r,c,l,Math.max(0,n-.14),n,.045*(1-2*n),i(t,53)>.45?J.pale:i(t,53)>.15?J.blue:J.deep,.95,1950+t,.7):a.add([c[0]+l[0]*n,c[1]+l[1]*n-.5*G*n*n,c[2]+l[2]*n],.012+.024*i(t,54),[0,.35,0],.15))}}function ii(e){let{t:r,strokes:a,drops:o}=e;if(r<t.roars)return;let s=[K,8.7+rt(r),q];for(let e=0;e<120;e++){let c=r-t.roars-.45*i(e,50);if(c<0||c>1.5)continue;let[l,u]=[i(e,51)*n,1+2.6*i(e,52)],d=[Math.sin(l)*u,6.6-.9*u+1.3*i(e,53),Math.cos(l)*u],f=[s[0]+Math.sin(l)*.5*i(e,54),s[1],s[2]+Math.cos(l)*.5*i(e,54)],p=O(c/1.1),m=f[1]+d[1]*c-.5*G*c*c,h=r>=L.face&&Math.cos(l)<.3?k(s[1]-.1,s[1]+.7,m+ +(c<.3)):1;h<=0||(c<1.15&&Y(a,f,d,Math.max(0,c-.36),c,h*A(.065,.028,p),i(e,55)>.55?J.pale:i(e,55)>.2?J.blue:J.deep,1,2e3+e,.6),m>4.43&&(r<L.stays||r>=L.face)&&o.add([f[0]+d[0]*c,m,f[2]+d[2]*c],h*(.03+.05*i(e,56)),[d[0]*.15,.5+.08*Math.abs(d[1]-G*c),d[2]*.15],i(e,57)))}}var X={dust:b(`#6d5a86`),tile:b(`#7a5a5c`),brick:b(`#a34a34`),lamp:b(`#ffe0a0`),gold:b(`#ffc24a`),amber:b(`#c98a3a`),shade:b(`#24123a`)},ai=[[14.75,170.8],[14.6,171.4],[14.95,170.5],[14.62,171]],oi=[t.first,...t.drops].map((e,t)=>[e,...ai[t]]);function si(e){let[n,r]=[k(t.stamps,t.stamps+.3,e),k(t.face,t.ends-.9,e)],i=oi.filter(([t])=>e>=t&&e<t+2.4).map(([t,n,r])=>[n,r,e-t,1]);if(e>=L.mirror&&e<t.moon)for(let[n,r,a]of[[L.mirror-.25,15.35,168.4],[t.mirror-.1,15.2,169.3],[t.mirror+.35,15,170.4]])e>=n&&i.push([r,a,e-n,-1.1]);if(e>=t.wakes)for(let n of t.feet)e>=n&&i.push([14.6,173.6,e-n,1.2]);let a=t.beats.reduce((t,n)=>e<n?t:Math.max(t,Math.exp(-(e-n)*4.2)),0),o=e>=L.above&&e<L.hangs;return{much:o?0:k(.15,1.6,e)*(1-.45*n)*(1-r),stands:e<L.mirror?-1.69:e<t.wakes?A(-1.69,.55,k(t.mirror,t.mirror+.62,e)):rt(e),sees:e<t.mirror?0:k(t.sees,t.sees+.12,e),rings:i.slice(-8),runs:o?.34+.66*k(L.above,t.beats[2]+.1,e):0,iris:o?k(t.beats[1],t.beats[1]+.3,e)*.8+.2*k(t.beats[2],t.beats[2]+.15,e):0,beat:a}}function Z({t:e,drops:t,strokes:r},o,s,c,l,u,d){let f=e-o;if(f<0&&f>-.75){let e=1.2*-f+.5*G*f*f;return t.add([s,c+e,l],u,[0,.55,0])}if(f<0||f>.7)return;for(let e=0;e<11;e++){let[r,a]=[(e+.6*i(d,e))/11*n,.45+.5*i(d+3,e)],[o,p]=[(1.2+1.3*i(d+5,e))*f-.5*G*f*f,a*f];o>0&&t.add([s+Math.sin(r)*p,c+o,l+Math.cos(r)*p],u*(.25+.4*i(d+7,e)),[0,.2,0])}let p=f/.3;if(p<1)for(let e=0;e<9;e++){let t=(e+.5)/9*n,[i,o]=[.05+.2*p,u*5.5*Math.sin(Math.PI*p**.6)],f=(e,n,r)=>[s+Math.sin(t+e)*n,c+r,l+Math.cos(t+e)*n];r.add(f(-.35,i,.01),f(0,i*1.25,o),f(.35,i*1.1,.01),u*.7*(1-p),J.pale,1.1,d*13+e,a,.6)}}function ci(e){let{t:n,drops:r}=e;if(n<L.hangs||n>=L.first)return;let a=an(n);if(n<L.mirror){let e=.0035*k(t.lifts-.3,t.lifts,n)*Math.sin(n*70);r.add([H[0]+e,H[1]+a,H[2]],.043,[0,Math.min(1.6,a*7),0],1);for(let e=0;e<110;e++){let a=Math.max(0,n-t.lifts-.12*i(e,4)),o=4.75+3.6*i(e,2)+2.6*a*a,[s,c]=[12.1+3.4*i(e),164.6+4.9*i(e,1)**.8];c>168.5&&Math.abs(s-13.8)<.34||r.add([s,o,c],.014+.02*i(e,3),[0,Math.min(2,a*5),0],i(e,5))}}else for(let e=0;e<150;e++){let[t,a]=[1.1+.5*i(e,6),1.3*i(e,7)],o=(n-L.mirror+1.6+a)%t/t,[s,c]=[13.4+3*(i(e)-.5)+1.1*i(e,8),168+8*i(e,1)];r.add([s,W+6*o*o,c],.013+.022*i(e,3),[0,.4+2.2*o,0],.3+.7*i(e,5))}}function li({t:e,strokes:t,quick:r},a,s,c,l,u=1,d=1){let f=e-a;if(f<0||f>1.6)return;for(let e=0;e<24*u;e++){let[t,a]=[i(l,e)*n,1.2+3.4*i(l+1,e)*u],[o,p]=[(2.6+3.8*i(l+2,e))*f-.5*G*f*f,.05+.13*i(l+3,e)];if(o<-.1)continue;let m=f*(4+9*i(l+4,e));r.box([s+Math.sin(t)*a*f,W+o,c+Math.cos(t)*a*f],[p*1.5*d,.05,p*d],_(i(l+5,e)>.5?X.tile:X.brick,.7+.6*i(l+6,e)),0,[m,t,m*.7])}let p=f/1.5;if(p<1)for(let e=0;e<12;e++){let[r,a]=[(e+i(l+8,e))/12*n,.35+(1.9*u+1.2*i(l+9,e))*(1-(1-p)**3)],d=W+.06+(.08+.2*i(l+10,e))*p,f=(e,t)=>[s+Math.sin(r+e)*a,d+t,c+Math.cos(r+e)*a];t.add(f(-.3,0),f(0,.14),f(.32,.03),.09*u*Math.sin(Math.PI*Math.min(1,p*1.3+.12)),X.dust,.8,l*31+e,o,.7)}}function ui({t:e,strokes:r}){e<L.above||e>=L.hangs||t.beats.forEach((t,o)=>{let s=(e-t)/.6;if(s<0||s>=1)return;let c=A(9.6,2.2,s**.8);for(let e=0;e<90;e++){let t=i(e,60+o)*n,l=Math.max(0,Math.sin(t*3+o*2)*.5+i(e,64)-.25),[u,d]=[c*(1+.16*(i(e,65)-.5)),.05+.1*i(e,66)],f=e=>[K+Math.sin(t+e)*u,W+.12,q+Math.cos(t+e)*u*.94];r.add(f(-d),f(0),f(d),.22*Math.sin(Math.PI*s)*l,o>1&&e%3?J.blood:e%2?J.pale:J.blue,.85,1400+o*100+e,a,.7,!0)}})}function di({t:e,strokes:t}){let r=sn(e);if(!r)return;let[o,s]=[B[0]-r[0],B[2]-r[2]],c=Math.hypot(o,s),[l,u]=[o/c,s/c],d=.8+.03*c;for(let r=0;r<5;r++){let[o,s]=[(.16+.16*r)*d,7+4*r];for(let c=0;c<s;c++){let f=(c+.5*i(r,c))/s*n+(r%2?.25:-.25)*e,p=e=>{let t=Math.sin(f+e)*o;return[B[0]+l*.9-u*t,5.75+Math.cos(f+e)*o,B[2]+u*.9+l*t]};if(p(0)[1]<4.5)continue;let m=.085*d/o;t.add(p(-m),p(0),p(m),(.115-.017*r)*d,r<2?X.lamp:r<4?X.gold:X.amber,1.1-.1*r,3e3+r*40+c,a,.5)}}}function ea({t:e,strokes:n}){if(e<L.stamps||e>t.stamps+.03)return;let r=k(L.stamps-.1,t.stamps,e);for(let e=0;e<46;e++){let[t,a]=[i(e,95),i(e,96)*2-1],[s,c]=[A(174,174-6.6*r,t),A(.5,1.25,t)];n.add([14+a*c-.3,W+.02,s+.3],[14+a*c,W+.02,s],[14+a*c+.3,W+.02,s-.3],.34,X.shade,.7,3200+e,o,.8,!0)}}function ta(e){let{t:n}=e;if(oi.forEach(([t,n,r],i)=>Z(e,t,n,W,r,.04,60+i)),n>=L.him-.4&&n<L.above){Z(e,t.hat,13.9,6.02,169.03,.04,71);for(let n=0;n<26;n++)Z(e,t.hat+.15+1.4*i(n,70)**.7,12.4+2.4*i(n,71),W,167+3*i(n,72),.02,80+n)}if(n>=L.stays&&n<L.face)for(let t=0;t<16;t++){let r=(n*(1.9+.5*i(t,74))+i(t,75))%1,[a,o]=t%2?[13.7+.36*(i(t,76)-.5),6.05]:[13.7+(t%4?.36:-.36),5.3];e.drops.add([a,o-.5*G*(.45*r)**2,168.58+.1*i(t,77)],.011+.006*i(t,78),[0,.5+r,0],.3)}if(ui(e),ci(e),t.feet.forEach((t,n)=>{let r=[0,1,3,2][n],[i,,a]=ot(r,t);li(e,t,K-i,q-a,200+n*12,1,r<2?1:.55)}),n>=t.stamps&&n<L.face)for(let n of[-1,1])li(e,t.stamps,K+n*2,q-2.2,260+n*6,1.3);di(e),ea(e),ei(e),ri(e),ii(e)}var[na,Q]=[160,10],ra=`
precision highp float;in vec2 corner;uniform mat4 uVP;uniform vec4 uWave;out vec2 vQ;out vec3 vP,vN;
void main(){float a=corner.x*6.2831853,v=corner.y,far=uWave.x*(1.+.035*sin(a*5.+2.)+.02*sin(a*11.));vec3 way=vec3(sin(a),0.,cos(a));
  float high=uWave.y*(.82+.18*sin(a*7.+uWave.x)+.12*sin(a*17.-uWave.x*2.)),lean=high*(.95*v*v-.35*(1.-v)*(1.-v));
  vP=vec3(13.7,4.42,174.9)+way*(far+lean)+vec3(0.,high*sin(v*1.75)*1.02,0.);vN=normalize(way*-1.+vec3(0.,.4+v,0.));vQ=vec2(a*uWave.x,v);gl_Position=uVP*vec4(vP,1.);}
`,ia=`
precision highp float;precision highp int;precision highp sampler2D;
${C}${T}${et}${re}
in vec2 vQ;in vec3 vP,vN;uniform sampler2D tRound;uniform float uStroke;uniform vec4 uWave;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float far=length(uEye-vP);if(far<.9)discard;
  // The strokes go up it and over, as the water does.
  vec2 q=vec2(vQ.x+vQ.y*vQ.y*.5,vQ.y*uWave.y*.55);Stroke s=strokeAt(tRound,q.yx,max(.012,uStroke*far),3.);vec2 p=(s.hit?s.centre:q.yx).yx;float k=s.rnd,v=p.y/max(uWave.y*.55,.01);
  float edge=vn(vec2(p.x*2.3,uWave.x*1.4))*.55+vn(vec2(p.x*7.,uWave.x*2.6+4.))*.45,crest=1.02-(.30+.55*uWave.z)*edge;if(v>crest)discard;
  // Holes behind the crest once it breaks.
  if(uWave.z>.3&&v>.45&&vn(vec2(p.x*5.,p.y*9.-uWave.x*3.))>1.12-.5*uWave.z)discard;
  float run=vn(vec2(p.x*3.4+v*.8,v*2.2-uWave.x*1.3))*.7+k*.3,foam=smoothstep(.34,.05,crest-v+.22*(run-.5));
  vec3 c=mix(vec3(.018,.040,.19),vec3(.07,.20,.62),smoothstep(.1,.75,v+.5*(run-.5)));c=mix(c,vec3(.22,.46,.95),smoothstep(.58,.80,run)*smoothstep(.15,.6,v));
  c=mix(c,vec3(.92,.98,1.12)*(.75+.4*k),foam);c=mix(c,vec3(.55,.66,.92),smoothstep(.16,.04,v+.12*(run-.5))*.8);
  o0=vec4(squash(c),1.);o1=vec4(octE(normalize(vN)),1.,s.height);}
`;function aa(e){let[t,n]=[[],[]];for(let e=0;e<=na;e++)for(let r=0;r<=Q;r++){t.push(e/na,r/Q);let i=e*(Q+1)+r;e<na&&r<Q&&n.push(i,i+Q+1,i+1,i+1,i+Q+1,i+Q+2)}let r=new g;r.setAttribute(`corner`,new x(t,2)),r.setIndex(n);let i={uWave:{value:new y}},a=new E(r,new D({glslVersion:w,vertexShader:ra,fragmentShader:ia,blending:0,side:2,uniforms:{...e.shared,...i}}));return a.frustumCulled=!1,a.visible=!1,e.scene.add(a),{show(e){a.visible=e!==null,e&&i.uWave.value.set(e.wide,e.high,e.torn,0)}}}var $=L;function oa(e){if(e<t.first)return null;let n=k(t.finds-.12,t.finds+.06,e),[r,i]=[l(e,[$.face,0],[$.face+.16,.95],[$.face+.3,.95],[$.face+.42,-.9]),l(e,[$.face,.5],[$.face+.3,-.2],[t.finds-.12,.3])],a=.8*k(t.ends-.72,t.ends-.6,e)*(1-k(t.ends-.52,t.ends-.38,e));return{shut:Math.max(k(t.first+.05,t.first+.4,e)*(1-k(t.top-.12,t.top+.06,e)),a),much:k($.stamps-.01,$.stamps,e)*(1-k(t.ends-.55,t.ends-.1,e)),looks:[r*(1-n)+.1*n,i*(1-n)-.22*n],narrow:.25+.75*n-.5*k(t.finds+.25,t.finds+.6,e),man:k(t.finds,t.finds+.14,e)*(1-k(t.ends-.74,t.ends-.64,e))}}function sa(e){if(e<$.moon||e>=$.stamps)return null;let[n,r,i]=[14.6-V[0],8.3-V[1],177-V[2]],[a,o]=[Math.hypot(n,i),Math.hypot(n,r,i)];return{heading:Math.atan2(n,i),up:Math.atan2(r,a),wide:Math.atan(4.3/o),out:k(t.moon+.25,t.top,e)}}function ca(e,n){let r=(e.length-1)/2;e.forEach((e,i)=>{let a=n-t.name-.1-.018*Math.abs(i-r),o=100*l(a,[0,0],[.5,.86],[.75,.74],[1,1.2]),s=13*Math.sin(a*11+i*.7)*Math.exp(-O(a)*2.2)*k(0,.1,a);e.style.backgroundImage=`linear-gradient(${s.toFixed(1)}deg, #b3142c 0%, #ff5a34 ${(o*.55).toFixed(1)}%, #ffd9a8 ${(o-5).toFixed(1)}%, #fff ${o.toFixed(1)}%, #1a0a2a55 ${(o+1).toFixed(1)}%)`})}var la={plan:{cuts:Object.values(L),shot:function(e,t){return e<I?s(e,t,c(e,d([15.95,5.55,163.7],[15.75,5.35,164.4],0,I,e),[13.6,6.35,177],46,{seed:1}),1.5):p(e,cn(Math.min(e,nn)),t,nn,.72,{bow:1.1,over:.5})},stare:function(e,n,r){let i=[13.7,l(e,[0,6.4],[t.wakes,6.2],[t.top,9],[t.stamps,8.4]),175.6],a=[14.6,4.4,171],o=e<I?0:1-nt(4.15,4.65,e),s=e>=R.hangs&&e<R.mirror?[H[0],H[1]+an(e),H[2]]:[A(i[0],a[0],o),A(i[1],a[1],o),A(i[2],a[2],o)],c=k(t.roars,t.roars+.12,e)*(1-k(t.face,t.face+.7,e)),u=e>=R.moon&&e<R.stamps;return m(e,n,r,{stages:I,ends:nn},{looks:s,wind:.22+.25*f(e,[[z[0],1],[z[2],1]],3)+1.1*c+(u?.75:0),blows:u?1.9:Math.PI,hat:Math.max(k(t.hat+.05,t.hat+.4,e)*(1-k(5.2,5.5,e)),k(t.stamps+.02,t.stamps+.28,e)*(1-k(t.stays+.22,t.stays+.5,e))),bow:.16*c+.16*k(t.stays+.1,t.stays+.4,e)*(1-k(t.face+.3,t.ends-.8,e)),shies:t.stamps})},score:`meet-cistern`,title:{word:`THE CISTERN`,from:t.name,color:`#0000`,shine:`#c01a34`,line:`#ff5a34`,waits:.018,takes:.22,flash:`radial-gradient(ellipse at 50% 40%, #ffe3c0 0 8%, #ff4a26 38%, #5a0a2a88 75%, #0000)`,letter:e=>({opacity:k(0,.6,e),transform:`translateY(${(.35*(1-e)**3).toFixed(3)}em)`})},curtain:{flash:e=>Math.max(.42*f(e,[[t.stamps,1]],13),.5*f(e,[[t.sees,.7],[t.feet[3],.5]],10)),squeeze:e=>.32*k(t.hangs,t.hangs+.3,e)*(1-k(t.wakes,t.wakes+.1,e)),black:e=>.55*f(e,[[t.wakes,1]],9)}},create(e){let{view:n,root:i,quick:a}=e,{strokes:o,show:s}=r(n),[c,l,u,d,f]=[er(n),ir(n),cr(n),tn(n),aa(n)],p=null,m=()=>{let e=i.querySelector(`[data-meet] > b`);Object.assign(e.style,{textShadow:`none`,filter:`drop-shadow(0 0 9px #a01030) drop-shadow(0 3px 2px #05040d)`});let t=[...e.querySelectorAll(`span`)];for(let{style:e}of t)Object.assign(e,{backgroundClip:`text`,webkitBackgroundClip:`text`,webkitTextStroke:`0.022em #ffb08a`});return t};return{show({t:n}){if(ca(p??=m(),n),o.clear(),c.clear(),ta({t:n,strokes:o,drops:c,quick:a}),s(),c.show(),u.show(si(n)),l.show(sa(n)),d.show(n,oa(n)),f.show(ni(n)),sa(n))return e.mood?.({air:`#1c0614`,above:`#050209`,below:`#050209`,moon:`#050209`},1);let[r,i]=[k(1,6,n)*(1-k(t.mirror,t.mirror+.5,n)),k(t.mirror,t.mirror+.5,n)*(1-k(t.ends-.9,t.ends-.1,n))];r>0&&e.mood?.({air:`#0f2a5c`,above:`#33508e`,below:`#26346a`,moon:`#7fa4e6`},.8*r),i>0&&e.mood?.({air:`#4a1038`,above:`#5a3266`,below:`#6a2440`,moon:`#ff7a5a`,from:[.2,.55,.8]},.85*i)},hide(){o.clear(),c.clear(),s(),c.show(),u.show(null),l.show(null),d.show(0,null),f.show(null)}}}};export{la as meet};