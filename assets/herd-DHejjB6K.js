import{Bn as e,Bt as t,Ir as n,Kt as r,Or as i,Tt as a,Zr as o,Zt as s,_ as c,_n as l,d as u,en as d,in as f,rn as p,u as m,v as h,vn as g,yr as _}from"./shaders-DpYS_Inp.js";import{d as v,n as y,r as b}from"./rig-mI_mOHhO.js";var x={strokes:`  vec2 q=a.y>max(a.x,a.z)?vQ.xz:a.x>a.z?vQ.zy:vQ.xy;
  Stroke s=strokeAt(tRound,q,uStroke*dist,floor(a.x*17.+a.y*31.+a.z*47.)+13.);
  float r=s.rnd;vec3 k=h3(r)-.5,alb=vC,c;
`,thin:``,grow:``,paint:``,threads:``,cracks:``,edge:``,line:``},S=({thin:e,grow:t},n)=>`
precision highp float;precision highp int;precision highp sampler2D;
in vec3 position,normal,soft;in vec4 color,joint;in vec4 state,burn;${n?`in vec2 spot;out vec2 vT;`:``}
uniform mat4 uVP;uniform vec3 uEye;uniform float uContour;uniform sampler2D tBones;
out vec3 vQ,vP,vN,vC;${e?`out vec3 vM;`:``}flat out vec3 vR;flat out vec4 vState,vBurn;flat out vec2 vLit;
mat4 bone(float i){int x=int(i+.5)*3,y=gl_InstanceID;return transpose(mat4(texelFetch(tBones,ivec2(x,y),0),texelFetch(tBones,ivec2(x+1,y),0),texelFetch(tBones,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));}
void main(){mat4 m=bone(joint.x);if(joint.z>0.)m=m*(1.-joint.z)+bone(joint.y)*joint.z;
  vec3 p=(m*vec4(position,1.)).xyz;mat3 r=transpose(inverse(mat3(m)));
${n?`  vT=spot;
`:``}${e}  vN=normalize(r*normal);vR=normal;if(uContour>0.)p+=normalize(r*soft)*uContour*length(p-uEye)${t};
  vQ=position;vP=p;vC=color.rgb;vLit=vec2(color.a,joint.w);vState=state;vBurn=burn;gl_Position=uVP*vec4(p,1.);}
`,C=`
float left(vec3 q,vec4 state,vec4 burn){float h=(q.y-burn.x)/(burn.y-burn.x);
  return state.w<=0.?1.:h*.75+.25*vn(vec2(q.x*7.+q.z*5.,q.y*16.))-state.w*1.05;}
`,w=({strokes:e,paint:t,threads:n,cracks:r,edge:i},a)=>`
precision highp float;precision highp int;precision highp sampler2D;
${u}${m}${h}${c}${C}
in vec3 vQ,vP,vN,vC;flat in vec3 vR;flat in vec4 vState,vBurn;flat in vec2 vLit;
uniform sampler2D tRound;uniform float uStroke;uniform vec3 uRight,uUp;${i?`uniform float uRim;in vec3 vM;`:``}${a?`
in vec2 vT;uniform sampler2D tSkin;uniform float uGain;`:``}
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float rest=left(vQ,vState,vBurn);if(rest<0.)discard;
${t}  vec3 V=normalize(uEye-vP),N=normalize(vN)${a?`*(gl_FrontFacing?1.:-1.)`:``},a=abs(vR);float dist=length(uEye-vP);
${a?e.replace(`alb=vC`,`alb=min(texture(tSkin,vT).rgb*uGain,vec3(.95))`):e}${n}  c=shade(alb,N,vP)*feet(vP+vec3(0.,.35,0.));
  vec3 key=normalize(uUp*.75-uRight*.55+V*.65);
  c+=alb*vec3(.215,.220,.262)*1.5*pow(.5+.5*dot(N,key),1.6);
  c+=vec3(.085,.150,.330)*pow(1.-max(dot(N,V),0.),3.)*(.35+.65*max(N.y+.3,0.));
  // Near-black cloth needs strokes of its own colours, or it would be a hole in the picture.
  c*=1.+(r-.5)*.62;c+=k*vec3(.30,.22,.42)*(lum(c)+.012)*1.1;
  float lit=vLit.x+(vLit.y>1.5?vState.y:vLit.y>.5?vState.x:0.);
  if(vLit.x+vLit.y>0.)c=mix(c*.6,alb*(.9+.5*r)*lit,smoothstep(0.,.35,lit));
${r}${i}  c=mix(c,vec3(1.5,1.35,1.0),vState.z);
  if(vState.w>0.)c=mix(vec3(1.7,.88,.16)*(.55+.9*r),c,smoothstep(.03,.09,rest));
  c=mix(max(c,0.),HORIZON,air(vP)*.6)*dim(vP);
  o0=vec4(squash(c),1.);o1=vec4(octE(N),1.,s.height);}
`,T=({line:e})=>`
precision highp float;precision highp int;
${u}${C}
in vec3 vQ;flat in vec4 vState,vBurn;
${e?`in vec3 vN;flat in vec2 vLit;uniform vec3 uRight,uUp;uniform float uRim;
`:``}layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){float n=vn(vQ.xy*38.+vQ.z*20.);if(n<.16||left(vQ,vState,vBurn)<.06)discard;
  o0=vec4(vec3(.010,.016,.052)*(.8+.9*n),1.);o1=vec4(.5,.5,1.,.35+.5*n);${e}}
`,E={strokes:`  bool sculpt=vLit.y<-.5;if(sculpt)a=abs(vM)*vec3(1.,1.,1.5);
  vec2 q=a.y>max(a.x,a.z)?vQ.xz:a.x>a.z?vQ.zy:vQ.xy;
  Stroke s=strokeAt(tRound,q,uStroke*dist*(sculpt?.62:1.),sculpt?(a.y>max(a.x,a.z)?19.:a.x>a.z?31.:47.):floor(a.x*17.+a.y*31.+a.z*47.)+13.);
  float r=s.rnd;vec3 k=h3(r)-.5,alb=vC,c;
  if(sculpt){r=mix(.5,r,.42);k*=.4;s.height=mix(.5,s.height,.35);}
`,thin:`  if(joint.w>3.5)p-=mat3(m)*soft*(joint.w>4.5?mix(.72,0.,smoothstep(3.5,9.,length(p-uEye))):mix(.36,0.,smoothstep(2.6,3.4,p.y)));
  vM=normal;
`,grow:`*(joint.w>3.5||joint.w<-.5?.5:1.)`,paint:`  if(vLit.y>2.5&&vLit.y<3.5&&vBurn.z<vLit.x)discard;
`,threads:`  if(vLit.y>3.5&&vLit.y<4.5)alb*=mix(vec3(.42,.3,.62),vec3(1.12),step(.5,fract(vQ.y*8.+(vQ.x+vQ.z)*28.)));
`,cracks:`  if(vLit.y>2.5&&vLit.y<3.5)c=alb*(.85+.4*r)*mix(.6,1.7,smoothstep(1.,2.,vBurn.z));
  if(vLit.y>3.5&&vLit.y<4.5)c=alb*(.9+.5*r)*vLit.x;
`,edge:`  c+=vec3(.50,.72,1.15)*uRim*pow(1.-max(dot(N,V),0.),3.5)*smoothstep(-.75,.35,dot(N,uUp));
  if(sculpt){float near=max(dot(N,V),0.);c+=alb*vec3(.30,.11,.17)*pow(1.-near,2.);
    c+=vec3(1.,.95,1.08)*(.12+lum(alb))*(.11*pow(max(dot(N,normalize(key+V)),0.),42.)+.05*pow(max(dot(N,normalize(key+V)),0.),9.));
    c=mix(alb*.3,c,smoothstep(.002,.021,lum(alb)));} // a throat is black, whatever light grazes it
`,line:`
  if(vLit.y>2.5&&vLit.y<3.5)discard;
  float moon=uRim*(vLit.y>3.5?.3:1.)*smoothstep(-.15,.55,dot(normalize(vN),normalize(uUp+uRight*.35)));
  o0.rgb=mix(o0.rgb,vec3(.42,.58,.88)*(.75+.35*n),clamp(moon,0.,1.));`},D=.0019;function O(n,i,c=16){let u=new y(i.bones),m=new f,{skin:h}=i,b=h?N(h.corners()):A(i,u,i.parts()),C=h&&M(h);for(let[e,[t,n]]of Object.entries(b.fields))m.setAttribute(e,new a(t,n));let O=new p(new Float32Array(c*4),4).setUsage(r),k=new p(new Float32Array(c*4),4),[j,P]=i.burns??[0,i.height];for(let e=0;e<c;e++)k.setXYZW(e,j,P,0,0);m.setAttribute(`state`,O),m.setAttribute(`burn`,k);let F=i.bones.length*3,I=new t(new Float32Array(F*c*4),F,c,e,s);I.needsUpdate=!0;let L=i.rim===void 0?x:E,R=[0,D].map(e=>{let t=new _({glslVersion:d,vertexShader:S(L,!!h),fragmentShader:e?T(L):w(L,!!h),blending:0,side:e?1:h?2:0,uniforms:{...n.shared,tBones:{value:I},uContour:{value:e},...h&&{tSkin:{value:C},uGain:{value:h.gain}},...i.rim!==void 0&&{uRim:{value:i.rim}}}}),r=new g(m,t);return r.frustumCulled=!1,r.visible=!1,n.scene.add(r),{mesh:r,material:t}}),z=0,B=2,V=new l,H=(e,t,n=0)=>{if(z>=c)return;v(i,u,t),u.write(I.image.data,z*F*4,e);let{weak:r,threat:a,gone:o,cracks:s}=i.glow(t.act,t.t,t);O.setXYZW(z,r,a,n,o),s!==void 0&&k.getZ(z)!==s&&(k.setZ(z,s),k.needsUpdate=!0),z++};return{meshes:R.map(({mesh:e})=>e),triangles:b.corners/3,clear:()=>z=0,put:H,add({x:e,y:t=0,z:n,heading:r,scale:i=1},a,s){H(V.makeRotationY(r).scale(new o(i,i,i)).setPosition(e,t,n),a,s)},show(){let e=B>0&&z===0?1:z;e>z&&I.image.data.fill(0,0,F*4),B--,m.instanceCount=e,I.needsUpdate=!0,O.needsUpdate=!0;for(let{mesh:t}of R)t.visible=e>0},dispose(){for(let{mesh:e,material:t}of R)n.scene.remove(e),t.dispose();m.dispose(),I.dispose()}}}var k={plain:0,weak:1,sculpt:-1,threat:2,crack:3,thread:4,cord:5};function A(e,t,n){let r=n.reduce((e,{mesh:t})=>e+t.data.length/14,0);if(r===0)throw Error(`${e.name} has no shape`);let i=e=>[new Float32Array(r*e),e],a={position:i(3),normal:i(3),soft:i(3),color:i(4),joint:i(4)},o=0;for(let{bone:e,lit:r=`plain`,mesh:i,bend:s,thick:c}of n){let{data:n}=i,l=new Map,u=e=>b(n[e],n[e+1],n[e+2],2e3);for(let e=0;e<n.length;e+=14){let t=l.get(u(e))??[0,0,0];for(let r=0;r<3;r++)t[r]+=n[e+3+r];l.set(u(e),t)}for(let i=0;i<n.length;i+=14,o++){let d=[n[i],n[i+1],n[i+2]],f=[n[i+3],n[i+4],n[i+5]],p=l.get(u(i)),m=Math.hypot(...p),h=s?.(d);a.position[0].set(d,o*3),a.normal[0].set(f,o*3),a.soft[0].set(m>.01?p.map(e=>e/m*(c??1)):f,o*3),a.color[0].set([n[i+6],n[i+7],n[i+8],n[i+11]],o*4),a.joint[0].set([t.at(e),t.at(h?.bone??e),h?.share??0,k[r]],o*4)}}return{corners:r,fields:a}}var j=new Map;function M(e){let t=j.get(e);if(t)return t;let r=new n(e.picture());return j.set(e,r),r.flipY=!1,r.colorSpace=i,r.anisotropy=8,r.needsUpdate=!0,r}function N(e){let t=e.length/15,n=e=>[new Float32Array(t*e),e],r={position:n(3),normal:n(3),soft:n(3),color:n(4),joint:n(4),spot:n(2)};for(let n=0;n<t;n++){let t=n*15,i=(n,r)=>e.subarray(t+n,t+n+r);r.position[0].set(i(0,3),n*3),r.normal[0].set(i(3,3),n*3),r.soft[0].set(i(6,3),n*3),r.spot[0].set(i(9,2),n*2),r.joint[0].set([...i(11,3),e[t+14]>.5?k.weak:k.sculpt],n*4)}return{corners:t,fields:r}}export{O as t};