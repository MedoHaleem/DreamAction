import{Kt as e,R as t,Xt as n,an as r,cn as i,d as a,en as o,in as s,vn as c,yr as l}from"./shaders-DpYS_Inp.js";var u=Math.PI*2,d=(e,t,n=1)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],f=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n];function p(e,t=0){let n=Math.imul(e+1,0x9e3779b1)^Math.imul(t+1,0x85ebca6b);return n=Math.imul(n^n>>>15,739982445),(((n=Math.imul(n^n>>>12,695872825))^n>>>15)>>>0)/4294967296}var m={gold:t(`#ffd75e`),honey:t(`#ffae34`),pale:t(`#fff0c2`),ember:t(`#ff4a22`),hot:t(`#ff8a5c`),crimson:t(`#d01030`),blood:t(`#8c0a24`),dust:t(`#9a92b8`),ash:t(`#5e5a80`),wind:t(`#a9b6e6`),lilac:t(`#8d7fc0`),rose:t(`#a8455c`),bronze:t(`#b07a34`),umber:t(`#b8701c`),shade:t(`#15112e`),dusk:t(`#2b2560`),slate:t(`#45519a`),haze:t(`#d8c4d4`)},[h,g,_]=[0,1,2],v=20,y=.05,b=class{data=new Float32Array(1100*v);count=0;thins=null;add(e,t,n,r,i,a,o,s=h,c=1,l=!1){if(this.thins){let e=Math.hypot(t[0]-this.thins[0],t[1]-this.thins[1],t[2]-this.thins[2]);r*=.15+.85*Math.max(0,Math.min(1,(e-3)/6))**1.5}if(!(this.count>=1100||!(r>.004))){if(r<y&&s!==g){let i=[e[0]/4+t[0]/2+n[0]/4,e[1]/4+t[1]/2+n[1]/4,e[2]/4+t[2]/2+n[2]/4],a=r/y;[e,t,n]=[f(i,e,a),f(i,t,a),f(i,n,a)]}this.data.set([...e,r,...t,a,...n,o,0,+!!l,c,s,...i,0],this.count++*v)}}clear(){this.count=0}},x=`
precision highp float;precision highp int;
in vec3 position;in vec4 s0,s1,s2,s3,s4;uniform mat4 uVP;uniform vec3 uEye;
out vec3 vN;out vec2 vQ;flat out vec4 vC,vS;
void main(){float u=position.x,v=position.y;vec3 a=s0.xyz,b=s1.xyz,c=s2.xyz;
  // What comes close to the lens draws in, or it would lie across the whole picture.
  if(s3.w!=1.&&s3.y<.5){float close=smoothstep(1.2,3.4,distance(uEye,b));a=mix(b,a,close);c=mix(b,c,close);}
  vec3 p=mix(mix(a,b,u),mix(b,c,u),u),t=mix(b-a,c-b,u);
  t=dot(t,t)>1e-10?normalize(t):vec3(0.,1.,0.);vec3 V=uEye-p;float far=length(V),w=s0.w*mix(1.,s3.z,u);
  vec3 side=cross(s3.y>.5?vec3(0.,1.,0.):V,t);side=dot(side,side)>1e-10?normalize(side):vec3(1.,0.,0.);
  // A string is never thinner than a pixel or two; nothing hangs right before the lens.
  if(s3.w==1.)w=max(w,min(far*.0008,w*3.));w*=smoothstep(.5,s3.y>.5?1.2:s3.w==1.?2.:4.,far);
  p+=side*v*w;vN=normalize(cross(t,side));if(dot(vN,V)<0.)vN=-vN;vQ=vec2(u,v);vC=vec4(s4.xyz,s1.w);vS=vec4(s2.w,s3.w,length(c-a)/max(w,.001),0.);
  gl_Position=uVP*vec4(p,1.);}
`,S=`
precision highp float;precision highp int;
${a}
in vec3 vN;in vec2 vQ;flat in vec4 vC,vS;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float u=vQ.x,v=vQ.y,seed=vS.x,k=h1(vec2(seed,3.)),high;vec3 c;
  if(vS.y==1.){ // wet red cord, twisted, with a light along one side
    float n=sqrt(max(0.,1.-v*v)),twist=.5+.5*sin(u*min(vS.z,400.)*.9+v*2.4+seed),worn=vn(vec2(u*vS.z*.06+seed,seed*3.));
    c=vC.rgb*(.35+vC.a)*(.25+.75*n)*(.6+.55*twist)*(.7+.5*worn)+vec3(1.,.42,.36)*smoothstep(.5,.95,1.-abs(v+.3))*(.05+.35*vC.a)*twist;high=.35+.5*n;
  }else{
    float x=u*2.-1.,belly=(.55+.45*smoothstep(0.,.3,u))*(1.-.35*smoothstep(.5,1.,u));
    float hairs=clamp(vS.z*.12,1.,7.),q=v/belly,bristle=vn(vec2(u*hairs*2.+seed*7.,q*4.5+seed)),hair=vn(vec2(u*hairs*.8+seed*3.,q*9.+seed*5.)),e=pow(abs(x),2.8)*.9+q*q*.78+(bristle-.5)*.6;
    if(e>.86||hair<.48*smoothstep(.45,1.,u))discard;
    float wet=bristle*.55+hair*.45;high=(.25+.75*wet)*(1.-smoothstep(.55,.88,e));
    float load=.5+.42*q*(k>.5?1.:-1.)+1.05*(wet-.5)+.3*(.42-u);
    if(vS.y==2.)c=vC.rgb*mix(.16,.95,smoothstep(.15,.95,load))*(.7+.5*k);
    else{vec3 dark=vC.rgb*vec3(.34,.16,.12),pale=mix(vC.rgb,vec3(1.,.90,.66),.45);load+=.35*(vC.a-1.);
      c=mix(dark,vC.rgb,smoothstep(.12,.5,load));c=mix(c,pale*1.25,smoothstep(.72,1.05,load));c*=vC.a*(.85+.3*k);}
  }
  c=max(c,0.);o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(normalize(vN)),1.,high);}
`;function C(t){let a=new b,u=new s;u.setAttribute(`position`,new n(Array.from({length:7},(e,t)=>[t/6,-1,0,t/6,1,0]).flat(),3)),u.setIndex(Array.from({length:6},(e,t)=>[0,1,2,1,3,2].map(e=>e+t*2)).flat());let d=new r(a.data,v).setUsage(e);for(let e=0;e<v/4;e++)u.setAttribute(`s${e}`,new i(d,4,e*4));u.instanceCount=1;let f=new l({glslVersion:o,vertexShader:x,fragmentShader:S,blending:0,side:2,uniforms:{...t.shared}}),p=new c(u,f);return p.frustumCulled=!1,p.visible=!1,t.scene.add(p),{strokes:a,show(){p.visible=a.count>0,u.instanceCount=Math.max(1,a.count),p.visible&&(d.clearUpdateRanges(),d.addUpdateRange(0,a.count*v),d.needsUpdate=!0)},dispose(){t.scene.remove(p),u.dispose(),f.dispose()}}}export{u as a,C as c,g as i,p as l,h as n,d as o,m as r,f as s,_ as t};