import{P as e}from"./stairwell-plan-a9qgp2E2.js";import{At as t,Et as n,Qr as r,Xr as i,Xt as a,Zr as o,c as s,d as c,en as l,in as u,l as d,rn as f,t as p,v as m,vn as h,yr as g}from"./shaders-DpYS_Inp.js";import{t as _}from"./stairwell-kit-D44qPc-I.js";var v=`precision highp float;precision highp int;precision highp sampler2D;
`;function y(e,t,n,r,i={},a=0){let o=new g({glslVersion:l,vertexShader:n,fragmentShader:r,uniforms:{...e.shared,...i},side:a,blending:0}),s=new h(t,o);return s.frustumCulled=!1,e.scene.add(s),s}var b=`${v}in vec3 position;uniform mat4 uVP;out vec3 vP;void main(){vP=position;gl_Position=uVP*vec4(position,1.);}`;function x(e){let t=new n;return t.setAttribute(`position`,new a(e.flat(),3)),t}var S=`
float man(vec2 p,vec4 m){vec2 d=p-m.xy,w=vec2(sin(m.z),cos(m.z));float u=dot(d,w)/m.w,v=abs(d.x*w.y-d.y*w.x),e=.05+.12*max(u,0.);
  float legs=smoothstep(e,-e,v-.22-.25*u)*smoothstep(-.06,-.02,u)*smoothstep(.45,.40,u),coat=smoothstep(e,-e,v-mix(.46,.34,smoothstep(.32,.74,u)))*smoothstep(.30,.36,u)*smoothstep(.80,.75,u);
  float head=smoothstep(e,-e,v-.20)*smoothstep(.76,.79,u)*smoothstep(1.,.96,u),brim=smoothstep(e,-e,v-.56)*smoothstep(.85,.88,u)*smoothstep(.925,.91,u);
  return max(max(legs,coat),max(head,brim));}
`,C=`
vec4 cracks(vec2 p,float reach){float r=length(p),turn=atan(p.x,p.y)/6.2831853,line=0.,halo=0.;
  for(int j=0;j<2;j++){float n=j==0?11.:19.,s=turn*n+(vn(vec2(r*1.7+float(j)*9.,3.5))-.5)*.62*smoothstep(0.,2.5,r),id=mod(floor(s),n)+float(j)*40.,x=fract(s)-.5-(h1(vec2(id,2.))-.5)*.55;
    float d=abs(x)*6.2831853/n*r,far=reach*(.42+.58*h1(vec2(id,7.)))*(j==0?1.:.5),k=max(0.,1.-r/max(far,.01)),w=.02+.3*k*k;
    line=max(line,smoothstep(w,w*.35,d)*step(.001,k));halo=max(halo,exp(-d*4.2)*k);
    for(int q=0;q<3;q++){float web=1.7+float(q)*1.75+h1(vec2(float(q),float(j)))*.8,near=abs(r*(1.+.16*abs(x))-web-(h1(vec2(id,float(q)+20.))-.5)*.7);
      if(h1(vec2(id,float(q)+11.))>.45&&web<reach*.8)line=max(line,smoothstep(.055,.02,near)*.8);}}
  return vec4(line,halo,r,turn);}
`;function w(t,n){let a=Array.from({length:72},(t,r)=>[_(n,r*360/72,e.dial+.002),_(n,(r+1)*360/72,e.dial+.002),[0,e.dial+.002,0]]).flat(),s={value:1},l={value:new r},[u,d,f]=[{value:new i},{value:new o},{value:new i}];return y(t,x(a),b,`${v}${c}${p}${C}${S}
in vec3 vP;uniform float uTime,uHeat;uniform vec4 uFeet[8];uniform vec2 uShade,uRing;uniform vec3 uCracks;uniform vec4 uMan;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float r=length(vP.xz),a=atan(vP.x,vP.z);
  // Whirls that turn around the middle, as in the sky.
  vec2 q=vP.xz*.30;float t=uTime*.07;
  float w=vn(q+vec2(t,-t*.7))*2.4+vn(q*2.3-vec2(t*1.3,t))*1.1;
  float band=.5+.5*sin(r*1.55+a*2.-uTime*.22+w*2.6),fine=vn(vec2(a*7.+r*.8,r*2.2-uTime*.18)+w);
  float hot=smoothstep(.25,.95,band*.72+fine*.42);
  vec3 c=mix(vec3(.52,.055,.016),vec3(1.65,.36,.045),hot);
  c=mix(c,vec3(2.3,1.02,.17),smoothstep(.72,1.,hot)*.75+exp(-r*r*.05)*.35);
  c*=mix(.62,1.,smoothstep(13.,8.5,r));
  // Dark as wine to whoever stands on it, so that ember is the brightest thing there; only the brim still burns.
  vec3 calm=mix(vec3(.05,.012,.022),vec3(.13,.024,.028),hot);calm=mix(calm,vec3(.20,.05,.03),smoothstep(.8,1.,hot)*.3);calm=mix(calm,vec3(.62,.13,.03)*(.6+hot*.7),smoothstep(12.36,12.5,r));
  c=mix(calm,c,uHeat);
  float k=1.;for(int i=0;i<8;i++){vec4 s=uFeet[i];if(s.w<-30.)continue;vec2 d=vP.xz-s.xy;float e=dot(d,d),z=s.z*s.z;k*=1.-.7*exp(-e/z*2.2)*smoothstep(1.6,0.,abs(vP.y-s.w));}
  c*=k;
  if(uMan.w>0.)c*=1.-.93*man(vP.xz,uMan);
  if(uShade.y>0.){float front=r+(vn(vP.xz*.9)-.5)*1.3+(vn(vP.xz*3.1)-.5)*.5-uShade.x;c*=1.-uShade.y*smoothstep(.5,-.7,front);c+=vec3(.20,.05,.30)*uShade.y*exp(-front*front*3.);}
  if(uRing.y>0.){float d=r-uRing.x,back=smoothstep(-2.6,0.,d)*step(d,0.);c+=vec3(.55,.75,1.35)*uRing.y*(exp(-d*d*9.)*1.6+back*back*.55*(.4+fine));}
  if(uCracks.x>0.){vec4 e=cracks(vP.xz,uCracks.x);vec3 fire=mix(vec3(1.7,.30,.05),vec3(3.4,2.9,2.3),uCracks.z);c+=(fire*e.x*1.7+mix(vec3(.9,.13,.04),vec3(.75,.55,.95),uCracks.z)*e.y*.5)*uCracks.y;}
  c=mix(c,HORIZON,air(vP)*.5);
  o0=vec4(c/(1.+.35*c),0.);o1=vec4(octE(vec3(0.,1.,0.)),19./255.,0.);}`,{uHeat:s,uShade:u,uCracks:d,uRing:f,uMan:l}),{heat:e=>void(s.value=e),bears({shade:[e,t]=[0,0],cracks:[n,r,i]=[0,0,0],ring:[a,o]=[0,0],man:[s,c,p,m]=[0,0,0,0]}={}){u.value.set(e,t),d.value.set(n,r,i),f.value.set(a,o),l.value.set(s,c,p,m)}}}var T=`
float toll(vec2 p,float s){float beat=floor(s),k=smoothstep(0.,.35,s-beat),to=mod(beat,2.)*2.-1.,lean=mix(-to,to,k),t=.17*lean,e=.13;
  float legs=0.;for(int i=0;i<2;i++){float side=float(i)*2.-1.,up=side==to?.7*sin(min(1.,(s-beat)/.35)*3.1416):0.;legs=max(legs,smoothstep(e,-e,abs(p.x-side*.95)-.42)*smoothstep(up-e,up+e,p.y)*smoothstep(2.6,2.2,p.y));}
  vec2 q=p-vec2(0.,1.6);q=vec2(q.x*cos(t)-q.y*sin(t),q.x*sin(t)+q.y*cos(t));
  float wide=q.y<3.7?1.3+1.45*exp(-max(q.y,0.)*1.15):1.32*sqrt(max(0.,1.-pow((q.y-3.7)/.95,2.)));
  float body=smoothstep(e,-e,abs(q.x)-wide)*smoothstep(-e,e,q.y)*smoothstep(4.75,4.6,q.y);
  float yoke=smoothstep(e,-e,abs(q.x)-2.1)*smoothstep(e,-e,abs(q.y-5.)-.32),ball=smoothstep(.5+e,.5-e,length(q-vec2(-lean*.75,-.55)))+smoothstep(e,-e,abs(q.x+lean*.75*(1.-q.y*.5)*.8)-.12)*smoothstep(-.6,-.5,q.y)*smoothstep(.2,0.,q.y);
  return clamp(max(max(legs,body),max(yoke,ball)),0.,1.);}
`;function E(t,n){let i=e.dial-.04,a=Array.from({length:72},(e,t)=>[_(n,(t+1)*360/72,i),_(n,t*360/72,i),[0,i,0]]).flat(),o={value:new r};return y(t,x(a),b,`${v}${c}${p}${T}
in vec3 vP;uniform float uTime;uniform vec4 uBell;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float r=length(vP.xz),a=atan(vP.x,vP.z),t=uTime*.07;
  vec2 q=vP.xz*.3;float w=vn(q+vec2(t,-t*.7))*2.4+vn(q*2.3-vec2(t*1.3,t))*1.1;
  float band=.5+.5*sin(r*1.55+a*2.-uTime*.22+w*2.6);
  vec3 c=mix(vec3(.30,.070,.030),vec3(.78,.25,.075),band*.75+.25*vn(vP.xz*1.9));
  // Brightest over the wreath.
  c+=vec3(.85,.36,.09)*exp(-(r-6.)*(r-6.)*.16);
  // Panes, and the strokes of the sixty minutes through them.
  float hour=abs(fract(a/6.2831853*12.+.5)-.5),minute=abs(fract(a/6.2831853*60.+.5)-.5);
  c*=1.-.6*smoothstep(.016,.008,hour*r*.13)*step(2.4,r);
  c*=1.-.75*smoothstep(.10,.06,minute)*smoothstep(12.0,12.1,r)*smoothstep(12.8,12.7,r)-.8*smoothstep(.16,.12,hour*6.2831853/12.*r*.30)*smoothstep(9.7,9.8,r)*smoothstep(11.6,11.5,r);
  // The bell stands with its feet at uBell.xy by the rim and its crown towards him: so he sees it upright.
  vec2 d=vP.xz-uBell.xy;float s=sin(uBell.z),o=cos(uBell.z);float dark=toll(vec2(d.x*o-d.y*s,d.x*s+d.y*o)/1.4,uBell.w);
  // The glass is brighter around it, most of all on the beat.
  c*=1.+(.3+.35*exp(-fract(uBell.w)*4.))*smoothstep(9.,3.,length(d-vec2(s,o)*5.));
  c=mix(c,HORIZON,air(vP)*.5);c=mix(c,vec3(.010,.005,.014),dark);o0=vec4(c/(1.+.35*c),0.);o1=vec4(octE(vec3(0.,-1.,0.)),20./255.,0.);}`,{uBell:o}),{walks:(e,t,n,r)=>void o.value.set(e,t,n,r)}}function D(e,t,n,i){let o=t.flatMap(([e,t,n,r])=>[e,t,n,e,n,r]),s=x(o);s.setAttribute(`normal`,new a(o.flatMap(n),3));let l={value:Array.from({length:4},(e,t)=>new r(...i[t]??[0,-999,0,0]))},u=y(e,s,`${v}in vec3 position,normal;uniform mat4 uVP;out vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=uVP*vec4(position,1.);}`,`${v}${c}${p}
in vec3 vP,vN;uniform vec4 uHole[4];
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){for(int i=0;i<4;i++)if(distance(vP,uHole[i].xyz)<uHole[i].w)discard;
  vec3 V=normalize(vP-uEye),N=normalize(vN);if(dot(N,V)>0.)N=-N;
  float edge=1.-abs(dot(N,V));vec3 R=reflect(V,N);float turn=atan(R.x,R.z),up=R.y;
  // Tall windows of moonlight and a few warm lamps, bent in the pane as in a bottle; their borders are strokes and not lines.
  float fray=(vn(vec2(atan(vN.x,vN.z)*34.,vP.y*.9))-.5),row=fract(turn*2.2+.13*fray)-.5;
  float window=smoothstep(.17,.09,abs(row))*smoothstep(-.42,-.25,up+fray*.12)*smoothstep(.52,.34,up+fray*.12)*(1.-.55*smoothstep(.022,.012,abs(row)));
  float lamp=smoothstep(.055,.012,length(vec2(fract(turn*.48+.37)-.5,(up+.06)*.9)));
  // Old glass is not even: pale streaks run down it.
  float streak=smoothstep(.62,.95,vn(vec2(atan(vN.x,vN.z)*22.,vP.y*.35)))*.5+smoothstep(.75,1.,vn(vec2(atan(vN.x,vN.z)*70.,vP.y*.22)))*.35;
  float a=.07+.07*streak+.34*pow(edge,2.2)+.30*window*(.45+edge)+.55*lamp;
  vec3 c=mix(vec3(.20,.42,.58),vec3(.62,.86,1.),clamp(window+streak*.6+edge*.35,0.,1.));c=mix(c,vec3(1.5,.86,.34),lamp);
  o0=vec4(c/(1.+.35*c),clamp(a,0.,.72)*(1.-air(vP)*.6));o1=vec4(0.);}`,{uHole:l},2);Object.assign(u.material,{transparent:!0,depthWrite:!1,blending:5,blendSrc:204,blendDst:205,blendSrcAlpha:200,blendDstAlpha:201})}function O(e,t,n,r){let i=[];for(let e=0;e<t.length-1;e++){let[r,a]=[t[e],t[e+1]],o=e=>{let[r,i]=[t[Math.max(0,e-1)],t[Math.min(t.length-1,e+1)]],a=Math.hypot(i[0]-r[0],i[2]-r[2]);return[(i[2]-r[2])/a*n*.5,-(i[0]-r[0])/a*n*.5]},[[s,c],[l,u]]=[o(e),o(e+1)],[d,f,p,m]=[[r[0]+s,r[1],r[2]+c],[r[0]-s,r[1],r[2]-c],[a[0]+l,a[1],a[2]+u],[a[0]-l,a[1],a[2]-u]];i.push(d,m,p,d,f,m)}let a={value:Array.from({length:16},(e,t)=>new o(...r[t]??[0,-999,0]))};y(e,x(i),b,`${v}${c}${p}
in vec3 vP;uniform float uTime;uniform vec3 uLamp[16];uniform vec3 uMoonFrom;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec2 p=vP.xz;float wave=vn(vec2(p.x*.16+uTime*.18,p.y*.5-uTime*.12)),fine=vn(vec2(p.x*.5-uTime*.4,p.y*1.4)+wave*2.);
  vec3 c=mix(vec3(.018,.05,.17),vec3(.07,.16,.38),wave);c=mix(c,vec3(.20,.34,.56),smoothstep(.6,.95,fine)*.7);
  vec2 eye=uEye.xz;
  // The moon lies on it as a broken road towards the eye.
  vec2 way=normalize(uMoonFrom.xz),rel=p-eye;float off=abs(rel.x*way.y-rel.y*way.x);
  c+=vec3(.95,.72,.25)*smoothstep(13.,1.,off+wave*7.)*smoothstep(.35,.75,fine);
  for(int i=0;i<16;i++){vec3 l=uLamp[i];vec2 to=l.xz-eye;float far=length(to);vec2 d=to/far;float along=dot(p-l.xz,-d),side=dot(p-l.xz,vec2(-d.y,d.x))+(wave-.5)*2.;
    c+=vec3(1.7,.95,.24)*exp(-side*side*.55)*smoothstep(-1.,2.,along)*exp(-max(along,0.)*.085)*smoothstep(.25,.7,fine)*step(-900.,l.y);}
  c=mix(c,HORIZON,air(vP));o0=vec4(c/(1.+.35*c),0.);o1=vec4(octE(vec3(0.,1.,0.)),33./255.,202./255.);}`,{uLamp:a})}function k(e,r){let[i,s,l,u]=[[],[],[],[]],d=0;r.flatMap(({points:e,wide:t,curl:n,face:r},i)=>[0,1,2,3].map(a=>({wide:t*[.48,.27,.2,.15][a],curl:n*[1,-.8,1.15,-1.3][a],face:r+a*22,points:(a===1?e.slice(0,-1):e).map(([e,n,r],o)=>{let[s,c]=[o*1.9+i*2.3+a*2.4,a?t*(.48+.18*a)*Math.min(1,o*.8+.15):0];return[e+Math.cos(s)*c*.5,n+Math.sin(s)*c,r+Math.sin(s*.7)*c*.5]})}))).forEach(({points:e,wide:n,curl:r,face:a},c)=>{let f=new t(e.map(e=>new o(...e))),p=f.getLength(),m=f.getSpacedPoints(Math.max(12,Math.round(p/.4))),h=a*Math.PI/180,[g,_]=[new o(Math.cos(h),0,-Math.sin(h)),new o(0,1,0)],v=m.at(-1),y=v.clone().sub(m.at(-2)).normalize(),b=Math.atan2(y.dot(_),y.dot(g)),x=n*1.25,S=Math.sign(r)||1,C=v.clone().addScaledVector(g,Math.cos(b+S*Math.PI/2)*x).addScaledVector(_,Math.sin(b+S*Math.PI/2)*x),w=Math.round(Math.abs(r)*22);for(let e=1;e<=w;e++){let t=e/w,n=b-S*Math.PI/2+S*t*Math.abs(r)*Math.PI*2,i=x*(1-t*.86);m.push(C.clone().addScaledVector(g,Math.cos(n)*i).addScaledVector(_,Math.sin(n)*i))}let T=0;for(let e=0;e<m.length;e++){let t=m[e];e&&(T+=t.distanceTo(m[e-1]));let r=(m[e+1]??t).clone().sub(m[e-1]??t).normalize(),a=new o(Math.sin(h),0,Math.cos(h));a.addScaledVector(r,-a.dot(r)).normalize();let f=new o().crossVectors(r,a).normalize(),p=e/(m.length-1),g=n*.5*Math.sin(Math.min(1,p*3.4+.04)*(Math.PI/2))*(1-.72*p**1.5)*(.82+.3*Math.sin(T*.9+c*2));for(let e=0;e<=7;e++){let n=e/7*Math.PI*2,r=t.clone().addScaledVector(f,Math.cos(n)*g).addScaledVector(a,Math.sin(n)*g*.42);i.push(r.x,r.y,r.z);let o=f.clone().multiplyScalar(Math.cos(n)*.42).addScaledVector(a,Math.sin(n)).normalize();s.push(T,e/7,g,c),l.push(o.x,o.y,o.z)}if(e!==0)for(let t=0;t<7;t++){let[n,r]=[d+(e-1)*8+t,d+e*8+t];u.push(n,r,r+1,n,r+1,n+1)}}d+=m.length*8});let f=new n;return f.setAttribute(`position`,new a(i,3)),f.setAttribute(`along`,new a(s,4)),f.setAttribute(`normal`,new a(l,3)),f.setIndex(u),y(e,f,`${v}in vec3 position,normal;in vec4 along;uniform mat4 uVP;uniform float uTime;out vec3 vP,vN;out vec4 vS;
void main(){float t=uTime*.4+along.w*1.7;vec3 p=position+normal*sin(along.x*1.3-t*1.6)*along.z*.22+vec3(sin(t*.6+along.x*.35)*.28,sin(t*.5+along.x*.5)*.2,cos(t*.55+along.x*.3)*.28);
  vP=p;vN=normal;vS=along;gl_Position=uVP*vec4(p,1.);}`,`${v}${c}${p}${m}
in vec3 vP,vN;in vec4 vS;uniform float uTime,uStroke;uniform sampler2D tLong;uniform vec3 uMoonFrom;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
  // Strokes run along it and drift on.
  vec2 q=vec2(vS.x-uTime*.22,vS.y*max(vS.z,.1)*5.);float dist=length(uEye-vP);
  Stroke s=strokeAt(tLong,q,uStroke*dist*.8,vS.w*7.+3.);vec2 c0=s.hit?s.centre:q;
  float band=vn(vec2(c0.x*.55,c0.y*3.4+sin(c0.x*.8)*1.2)+vS.w*5.),light=.5+.5*N.y;
  // Frayed at the tips, torn into holes along the drift, and kept out of the lens.
  float side=abs(cos(vS.y*6.2832)),rim=vn(vec2(q.x*1.1,q.y*5.)+vS.w*9.),tear=vn(vec2(vS.x*1.7+vS.w*6.,vS.y*7.+sin(vS.x*.6)));
  if(rim<.72*smoothstep(1.7,.0,vS.x)||rim<.82*smoothstep(.80,1.,side)||rim<1.15*smoothstep(2.8,1.4,dist)||tear<.34+.12*sin(vS.x*1.9+vS.w*3.))discard;
  vec3 deep=vec3(.016,.010,.032),mid=vec3(.060,.038,.100),pale=vec3(.19,.14,.28);
  vec3 c=mix(deep,mid,smoothstep(.15,.65,band*.6+light*.5));c=mix(c,pale,smoothstep(.62,.95,band*.55+light*.55));
  c*=.78+.55*s.rnd;
  // The fire below shows on its underside.
  c+=vec3(.50,.10,.03)*smoothstep(-9.,-20.,vP.y)*(1.-light)*.8;
  c=mix(c,HORIZON,air(vP)*.7);o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(N),1.,s.height);}`,{},2)}function A(e,t){let n=new u;return n.setAttribute(`corner`,new a([-1,-1,1,-1,1,1,-1,1],2)),n.setIndex([0,1,2,0,2,3]),n.setAttribute(`centre`,new f(new Float32Array(t.flatMap(e=>[...e.at,e.size])),4)),n.setAttribute(`tint`,new f(new Float32Array(t.flatMap(e=>[...e.color])),3)),n.setAttribute(`sway`,new f(new Float32Array(t.length),1)),n.instanceCount=t.length,y(e,n,d,s,{},2)}export{O as a,A as i,w as n,k as o,E as r,D as t};