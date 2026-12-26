import * as THREE from "three";
import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";
import { PALETTE } from "./blanket-shaders";

/**
 * The blanket itself: one piece of quilted cloth over his shoulders, open in front so that his arms and his aim stay free.
 * `corner` runs along the cloth: x from his one front edge around his back to the other, y from the collar to the hem.
 */

const [ACROSS, DOWN] = [56, 18];

/** Cloth of ACROSS by DOWN squares; its shape is made in the vertex shader. */
export function cloakGeometry(): THREE.BufferGeometry {
  const corners: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= DOWN; j++) for (let i = 0; i <= ACROSS; i++) corners.push(i / ACROSS, j / DOWN);
  for (let j = 0; j < DOWN; j++) {
    for (let i = 0; i < ACROSS; i++) {
      const a = j * (ACROSS + 1) + i;
      index.push(a, a + 1, a + ACROSS + 1, a + ACROSS + 1, a + 1, a + ACROSS + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("corner", new THREE.BufferAttribute(new Float32Array(corners), 2));
  geometry.setIndex(index);
  return geometry;
}

export const CLOAK_VERTEX = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
in vec2 corner;
uniform mat4 uVP;
uniform mat4 uChest; // from him standing at 0, 0 and facing +z to where his chest has taken him
uniform vec4 uWho;   // the wind of his own running (x, z), 0, how far it has come down 0..1
uniform vec3 uCloth; // phase, breath, 1 when upgraded
out vec2 vQ;out vec3 vP;out vec3 vN;out vec3 vT;out vec3 vB;
vec3 cloth(vec2 q){
  float v=q.y,s=q.x*2.-1.,up=uCloth.z,ph=uCloth.x;
  float gap=mix(1.3,.98,smoothstep(0.,.9,v)),a=3.14159265+s*(3.14159265-gap);
  float shoulder=smoothstep(0.,.17,v),fall=clamp((v-.12)/.88,0.,1.)*mix(.30,1.,uWho.w);
  float back=.5-.5*cos(a);
  // Down from the collar at 1.57 m; the upgraded one is longer and trails behind him.
  float y=1.572-.075*shoulder-mix(1.15,1.30,up)*fall;
  float wide=mix(.135,.335,shoulder)+mix(.20,.30,up)*pow(fall,.8);
  float deep=mix(.125,.250,shoulder)+(.20+up*(.10+.26*back))*pow(fall,.95);
  // Folds run down from the shoulders and swing slowly; it opens like a bell while it falls into place.
  float fold=sin(s*17.+sin(ph*.9+s*3.)*.5)*.034+sin(s*7.6-ph*1.5+v*2.2)*.030;
  float r=fold*fall*(1.+.35*up)+.012*uCloth.y*fall+.30*(1.-uWho.w)*fall;
  y+=sin(s*17.+1.1+ph*.4)*.022*smoothstep(.55,1.,v)+.16*(1.-uWho.w)*fall;
  float side=sin(a)*(wide+r),ahead=cos(a)*(deep+r)-.015;
  // It hangs from his chest: it leans with him, and lies over him when he throws himself down.
  vec3 p=(uChest*vec4(side,y,ahead,1.)).xyz;
  p.xz+=uWho.xy*fall*fall*(1.+.16*sin(ph*9.+s*6.));
  p.y+=length(uWho.xy)*.42*fall*fall*back;
  return vec3(p.x,max(p.y,.05+.02*v),p.z);
}
void main(){
  vQ=corner;vP=cloth(corner);
  float e=.006;
  vT=cloth(corner+vec2(e,0.))-cloth(corner-vec2(e,0.));
  vB=cloth(corner+vec2(0.,e))-cloth(corner-vec2(0.,e));
  vN=cross(vB,vT);
  gl_Position=uVP*vec4(vP,1.);
}
`;

export const CLOAK_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${PALETTE}
in vec2 vQ;in vec3 vP;in vec3 vN;in vec3 vT;in vec3 vB;
uniform vec4 uWho;uniform vec3 uCloth;
uniform float uWorn; // 1 whole, 0 gone
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float up=uCloth.z,s=vQ.x*2.-1.,v=vQ.y;
  vec2 m=vec2(s*1.62,v*mix(1.32,1.46,up)); // about metres along the cloth
  // It goes in patches the size of a brush, and its hem is painted, not cut.
  float thin=vn(m*17.)*.65+vn(m*43.)*.35;
  if(thin>uWorn*1.15-.02)discard;
  float rag=(vn(vec2(m.x*46.,3.))-.5)*.030;
  if(v>.985+rag||abs(s)>.988+(vn(vec2(m.y*40.,9.))-.5)*.02)discard;

  // Diamonds of padded cloth, each painted along its own length.
  vec2 g=vec2(m.x+m.y,m.x-m.y)/.262;
  vec2 cell=floor(g),f=fract(g)-.5;
  float k=h1(cell+17.),k2=h1(cell+53.);
  vec2 along=mod(cell.x+cell.y,2.)<.5?f:f.yx;
  float hair=vn(vec2(along.x*2.6+k*31.,along.y*19.+k2*17.)),br=vn(vec2(along.x*5.+k2*23.,along.y*9.+k*7.));
  float seam=.5-max(abs(f.x),abs(f.y))+(br-.5)*.035;
  float puff=(1.-pow(abs(f.x)*2.,3.))*(1.-pow(abs(f.y)*2.,3.));

  float shift=(hair-.5)*.42;
  vec3 c;
  if(k<.13)c=goldTone(.22+.34*k2+shift*.7)*.58;
  else if(k<.29)c=mix(vec3(.030,.140,.215),vec3(.110,.430,.530),clamp(.25+.5*k2+shift,0.,1.));
  else if(k<.36)c=mix(vec3(.50,.47,.52),vec3(1.02,.92,.72),clamp(.25+.4*k2+shift,0.,1.))*.74;
  else c=indigoTone(.10+.62*k2+shift*.8);
  c*=.78+.40*br;

  // Two rows of thread along every seam.
  float ditch=1.-smoothstep(.0,.045,seam);
  c*=1.-.62*ditch;
  vec2 run=abs(f.x)>abs(f.y)?vec2(f.y,cell.x):vec2(f.x,cell.y);
  float stitch=step(abs(seam-.075),.017)*step(fract(run.x*7.+run.y*.5),.60);
  c=mix(c,goldTone(.62+.25*hair),stitch);

  // The upgrade: a star sewn into every second diamond, and it glimmers.
  vec2 d=vec2(f.x+f.y,f.x-f.y);
  float star=sqrt(abs(d.x))+sqrt(abs(d.y));
  float lit=up*step(.40,k2)*(1.-smoothstep(.56,.62,star+(br-.5)*.10));
  float glim=.74+.26*sin(uCloth.x*3.1+k*40.);
  c=mix(c,vec3(2.05,1.66,.78)*glim,lit);

  // A broad golden border along the hem and both front edges.
  float rim=min((.985-v)*1.36,(.985-abs(s))*1.62*mix(.35,1.,smoothstep(0.,.4,v)));
  float border=1.-smoothstep(.052,.060,rim+(br-.5)*.012);
  float rope=vn(vec2((v>.93?m.x:m.y)*30.,rim*90.));
  c=mix(c,goldTone(.30+.62*rope)*(.80+.25*up),border);
  c*=1.-.55*(1.-smoothstep(0.,.010,abs(rim-.062)));
  c=mix(c,goldTone(.35+.5*hair),1.-smoothstep(.020,.030,v));

  vec3 N=normalize(vN),T=normalize(vT),B=normalize(vB);
  bool lining=dot(N,uEye-vP)<0.;
  if(lining){N=-N;c=mix(indigoTone(.12+.30*hair),c,border)*.62;}
  // Every diamond is thick in the middle: tilt the normal away from there.
  vec2 lean=vec2(f.x+f.y,f.x-f.y)*(1.-border)*(lining?.0:1.);
  vec3 n=normalize(N+(T*lean.x+B*lean.y)*.85);
  float key=max(dot(n,normalize(vec3(-.42,.80,.42))),0.),face=max(dot(n,normalize(uEye-vP)),0.);
  c*=.46+.52*key+.36*face*face+.16*puff;
  c+=lit*vec3(.42,.32,.10)*glim;
  o0=vec4(squash(mix(c,HORIZON,air(vP)*.36)),1.);
  o1=vec4(octE(n),1.,.25+.60*hair*(1.-ditch));
}
`;
