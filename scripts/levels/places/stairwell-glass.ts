import * as THREE from "three";
import { Y } from "../../../src/levels/places/stairwell-plan";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { AIR, HALO_FRAGMENT, HALO_VERTEX, NOISE, TILE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { type Lights, P } from "./stairwell-kit";

/** What flows and shines by itself in the clock tower: the glass of the dial, the river outside, purple smoke, and the halos of the lights. */

const HEAD = "precision highp float;precision highp int;precision highp sampler2D;\n";

function add(view: TownView, geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform> = {}, side: THREE.Side = THREE.FrontSide): THREE.Mesh {
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...view.shared, ...own }, side, blending: THREE.NoBlending });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  view.scene.add(mesh);
  return mesh;
}

const FLAT_VERTEX = `${HEAD}in vec3 position;uniform mat4 uVP;out vec3 vP;void main(){vP=position;gl_Position=uVP*vec4(position,1.);}`;
function sheet(corners: readonly Vec3[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(corners.flat(), 3));
  return geometry;
}

/** What a scene does to the dial: a round shadow so many metres wide, the long one of a man with a hat, cracks that reach so far and shine so much, and a ring of light that runs out. */
export interface Borne { shade?: readonly [r: number, much: number]; cracks?: readonly [reach: number, shine: number, white: number]; ring?: readonly [r: number, shine: number]; man?: readonly [x: number, z: number, turn: number, long: number] }
const MAN = /* glsl */ `
float man(vec2 p,vec4 m){vec2 d=p-m.xy,w=vec2(sin(m.z),cos(m.z));float u=dot(d,w)/m.w,v=abs(d.x*w.y-d.y*w.x),e=.05+.12*max(u,0.);
  float legs=smoothstep(e,-e,v-.22-.25*u)*smoothstep(-.06,-.02,u)*smoothstep(.45,.40,u),coat=smoothstep(e,-e,v-mix(.46,.34,smoothstep(.32,.74,u)))*smoothstep(.30,.36,u)*smoothstep(.80,.75,u);
  float head=smoothstep(e,-e,v-.20)*smoothstep(.76,.79,u)*smoothstep(1.,.96,u),brim=smoothstep(e,-e,v-.56)*smoothstep(.85,.88,u)*smoothstep(.925,.91,u);
  return max(max(legs,coat),max(head,brim));}
`;
const CRACKS = /* glsl */ `
vec4 cracks(vec2 p,float reach){float r=length(p),turn=atan(p.x,p.y)/6.2831853,line=0.,halo=0.;
  for(int j=0;j<2;j++){float n=j==0?11.:19.,s=turn*n+(vn(vec2(r*1.7+float(j)*9.,3.5))-.5)*.62*smoothstep(0.,2.5,r),id=mod(floor(s),n)+float(j)*40.,x=fract(s)-.5-(h1(vec2(id,2.))-.5)*.55;
    float d=abs(x)*6.2831853/n*r,far=reach*(.42+.58*h1(vec2(id,7.)))*(j==0?1.:.5),k=max(0.,1.-r/max(far,.01)),w=.02+.3*k*k;
    line=max(line,smoothstep(w,w*.35,d)*step(.001,k));halo=max(halo,exp(-d*4.2)*k);
    for(int q=0;q<3;q++){float web=1.7+float(q)*1.75+h1(vec2(float(q),float(j)))*.8,near=abs(r*(1.+.16*abs(x))-web-(h1(vec2(id,float(q)+20.))-.5)*.7);
      if(h1(vec2(id,float(q)+11.))>.45&&web<reach*.8)line=max(line,smoothstep(.055,.02,near)*.8);}}
  return vec4(line,halo,r,turn);}
`;

/** The dial: fire behind painted glass. `heat` is 1 as one sees it from above, and sinks as he comes near, so that whoever fights on it sees what burns and what only glows. */
export function dialGlass(view: TownView, r: number): { heat(k: number): void; bears(what?: Borne): void } {
  const n = 72;
  const corners = Array.from({ length: n }, (_, i) => [P(r, (i * 360) / n, Y.dial + 0.002), P(r, ((i + 1) * 360) / n, Y.dial + 0.002), [0, Y.dial + 0.002, 0] as Vec3]).flat();
  const uHeat = { value: 1 };
  const uMan = { value: new THREE.Vector4() };
  const [uShade, uCracks, uRing] = [{ value: new THREE.Vector2() }, { value: new THREE.Vector3() }, { value: new THREE.Vector2() }];
  add(view, sheet(corners), FLAT_VERTEX, `${HEAD}${NOISE}${AIR}${CRACKS}${MAN}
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
  o0=vec4(c/(1.+.35*c),0.);o1=vec4(octE(vec3(0.,1.,0.)),19./255.,0.);}`, { uHeat, uShade, uCracks, uRing, uMan });
  return {
    heat: (k) => void (uHeat.value = k),
    bears({ shade: [wide, dark] = [0, 0], cracks: [reach, shine, white] = [0, 0, 0], ring: [far, light] = [0, 0], man: [x, z, turn, long] = [0, 0, 0, 0] }: Borne = {}) {
      uShade.value.set(wide, dark);
      uCracks.value.set(reach, shine, white);
      uRing.value.set(far, light);
      uMan.value.set(x, z, turn, long);
    },
  };
}

/** The shadow of the Toll as the fire throws it: feet, clapper, the bell with its flared lip, and the yoke on top. `p` is across and up in metres, `s` its beats: it steps on each, leans over to that side, and the clapper swings after it. */
const TOLL = /* glsl */ `
float toll(vec2 p,float s){float beat=floor(s),k=smoothstep(0.,.35,s-beat),to=mod(beat,2.)*2.-1.,lean=mix(-to,to,k),t=.17*lean,e=.13;
  float legs=0.;for(int i=0;i<2;i++){float side=float(i)*2.-1.,up=side==to?.7*sin(min(1.,(s-beat)/.35)*3.1416):0.;legs=max(legs,smoothstep(e,-e,abs(p.x-side*.95)-.42)*smoothstep(up-e,up+e,p.y)*smoothstep(2.6,2.2,p.y));}
  vec2 q=p-vec2(0.,1.6);q=vec2(q.x*cos(t)-q.y*sin(t),q.x*sin(t)+q.y*cos(t));
  float wide=q.y<3.7?1.3+1.45*exp(-max(q.y,0.)*1.15):1.32*sqrt(max(0.,1.-pow((q.y-3.7)/.95,2.)));
  float body=smoothstep(e,-e,abs(q.x)-wide)*smoothstep(-e,e,q.y)*smoothstep(4.75,4.6,q.y);
  float yoke=smoothstep(e,-e,abs(q.x)-2.1)*smoothstep(e,-e,abs(q.y-5.)-.32),ball=smoothstep(.5+e,.5-e,length(q-vec2(-lean*.75,-.55)))+smoothstep(e,-e,abs(q.x+lean*.75*(1.-q.y*.5)*.8)-.12)*smoothstep(-.6,-.5,q.y)*smoothstep(.2,0.,q.y);
  return clamp(max(max(legs,body),max(yoke,ball)),0.,1.);}
`;
/** The same glass from below: milk with the fire of the wreath on it, the numerals the wrong way round, and the shadow of somebody heavy who walks about on it, black and sharp enough to tell what it is. */
export function glassBelow(view: TownView, r: number): { walks(x: number, z: number, turn: number, beats: number): void } {
  const n = 72;
  const y = Y.dial - 0.04;
  const corners = Array.from({ length: n }, (_, i) => [P(r, ((i + 1) * 360) / n, y), P(r, (i * 360) / n, y), [0, y, 0] as Vec3]).flat();
  const uBell = { value: new THREE.Vector4() };
  add(view, sheet(corners), FLAT_VERTEX, `${HEAD}${NOISE}${AIR}${TOLL}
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
  c=mix(c,HORIZON,air(vP)*.5);c=mix(c,vec3(.010,.005,.014),dark);o0=vec4(c/(1.+.35*c),0.);o1=vec4(octE(vec3(0.,-1.,0.)),20./255.,0.);}`, { uBell });
  return { walks: (x, z, turn, beats) => void uBell.value.set(x, z, turn, beats) };
}

/** Clear glass: one looks through it, sees it by its edge, by a cold sheen and by the windows and lamps that slide over it as he walks. Round holes are left for doors. */
export function clearGlass(view: TownView, sheets: readonly (readonly [Vec3, Vec3, Vec3, Vec3])[], normalAt: (p: Vec3) => Vec3, holes: readonly (readonly [x: number, y: number, z: number, r: number])[]): void {
  const corners = sheets.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]);
  const geometry = sheet(corners);
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(corners.flatMap(normalAt), 3));
  const uHole = { value: Array.from({ length: 4 }, (_, i) => new THREE.Vector4(...(holes[i] ?? [0, -999, 0, 0]))) };
  const mesh = add(view, geometry, `${HEAD}in vec3 position,normal;uniform mat4 uVP;out vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=uVP*vec4(position,1.);}`, `${HEAD}${NOISE}${AIR}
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
  o0=vec4(c/(1.+.35*c),clamp(a,0.,.72)*(1.-air(vP)*.6));o1=vec4(0.);}`, { uHole }, THREE.DoubleSide);
  // What the first picture keeps beside its colour, and the whole of the second one, stay those of what lies behind.
  Object.assign(mesh.material, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
}

/** The river far below, with the lamps of its banks drawn out on it. `line` is its middle, from one bank to the other `wide`. */
export function river(view: TownView, line: readonly Vec3[], wide: number, lamps: readonly Vec3[]): void {
  const corners: Vec3[] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const side = (k: number): [number, number] => {
      const [p, q] = [line[Math.max(0, k - 1)]!, line[Math.min(line.length - 1, k + 1)]!];
      const long = Math.hypot(q[0] - p[0], q[2] - p[2]);
      return [((q[2] - p[2]) / long) * wide * 0.5, (-(q[0] - p[0]) / long) * wide * 0.5];
    };
    const [[ax, az], [bx, bz]] = [side(i), side(i + 1)];
    const [a0, a1, b0, b1]: Vec3[] = [[a[0] + ax, a[1], a[2] + az], [a[0] - ax, a[1], a[2] - az], [b[0] + bx, b[1], b[2] + bz], [b[0] - bx, b[1], b[2] - bz]];
    corners.push(a0!, b1!, b0!, a0!, a1!, b1!);
  }
  const uLamp = { value: Array.from({ length: 16 }, (_, i) => new THREE.Vector3(...(lamps[i] ?? [0, -999, 0]))) };
  add(view, sheet(corners), FLAT_VERTEX, `${HEAD}${NOISE}${AIR}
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
  c=mix(c,HORIZON,air(vP));o0=vec4(c/(1.+.35*c),0.);o1=vec4(octE(vec3(0.,1.,0.)),33./255.,202./255.);}`, { uLamp });
}

/** A bundle of smoke wisps along a line of points; it is `wide` in its middle and rolls up at its end. */
export interface Smoke {
  points: readonly Vec3[];
  wide: number;
  /** Turns by which its end rolls up; below 0 the other way round. */
  curl: number;
  /** In which upright direction it rolls, in degrees. */
  face: number;
}
export function smoke(view: TownView, all: readonly Smoke[]): THREE.Mesh {
  const [position, along, tint, order]: [number[], number[], number[], number[]] = [[], [], [], []];
  let base = 0;
  // Every smoke has four thin wisps beside it, which wind around it and leave it sooner or later.
  const strands = all.flatMap(({ points, wide, curl, face }, n) => [0, 1, 2, 3].map((k) => ({
    wide: wide * [0.48, 0.27, 0.2, 0.15][k]!, curl: curl * [1, -0.8, 1.15, -1.3][k]!, face: face + k * 22,
    points: (k === 1 ? points.slice(0, -1) : points).map(([x, y, z], i): Vec3 => {
      const [turn, far] = [i * 1.9 + n * 2.3 + k * 2.4, k ? wide * (0.48 + 0.18 * k) * Math.min(1, i * 0.8 + 0.15) : 0];
      return [x + Math.cos(turn) * far * 0.5, y + Math.sin(turn) * far, z + Math.sin(turn * 0.7) * far * 0.5];
    }),
  })));
  strands.forEach(({ points, wide, curl, face }, n) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const long = curve.getLength();
    const line = curve.getSpacedPoints(Math.max(12, Math.round(long / 0.4)));
    const turnAt = (face * Math.PI) / 180;
    const [side, up] = [new THREE.Vector3(Math.cos(turnAt), 0, -Math.sin(turnAt)), new THREE.Vector3(0, 1, 0)];
    // Its end winds inwards, as a snail's shell does.
    const last = line.at(-1)!;
    const ahead = last.clone().sub(line.at(-2)!).normalize();
    const from = Math.atan2(ahead.dot(up), ahead.dot(side));
    const size = wide * 1.25;
    const spin = Math.sign(curl) || 1;
    const middle = last.clone().addScaledVector(side, Math.cos(from + (spin * Math.PI) / 2) * size).addScaledVector(up, Math.sin(from + (spin * Math.PI) / 2) * size);
    const rolls = Math.round(Math.abs(curl) * 22);
    for (let i = 1; i <= rolls; i++) {
      const t = i / rolls;
      const a = from - (spin * Math.PI) / 2 + spin * t * Math.abs(curl) * Math.PI * 2;
      const r = size * (1 - t * 0.86);
      line.push(middle.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r));
    }
    const SIDES = 7;
    let s = 0;
    for (let i = 0; i < line.length; i++) {
      const at = line[i]!;
      if (i) s += at.distanceTo(line[i - 1]!);
      const way = (line[i + 1] ?? at).clone().sub(line[i - 1] ?? at).normalize();
      const flat = new THREE.Vector3(Math.sin(turnAt), 0, Math.cos(turnAt));
      flat.addScaledVector(way, -flat.dot(way)).normalize();
      const broad = new THREE.Vector3().crossVectors(way, flat).normalize();
      const k = i / (line.length - 1);
      const half = wide * 0.5 * Math.sin(Math.min(1, k * 3.4 + 0.04) * (Math.PI / 2)) * (1 - 0.72 * k ** 1.5) * (0.82 + 0.3 * Math.sin(s * 0.9 + n * 2));
      for (let j = 0; j <= SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const p = at.clone().addScaledVector(broad, Math.cos(a) * half).addScaledVector(flat, Math.sin(a) * half * 0.42);
        position.push(p.x, p.y, p.z);
        const normal = broad.clone().multiplyScalar(Math.cos(a) * 0.42).addScaledVector(flat, Math.sin(a)).normalize();
        along.push(s, j / SIDES, half, n);
        tint.push(normal.x, normal.y, normal.z);
      }
      if (i === 0) continue;
      const row = SIDES + 1;
      for (let j = 0; j < SIDES; j++) {
        const [a, b] = [base + (i - 1) * row + j, base + i * row + j];
        order.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    base += line.length * (SIDES + 1);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 4));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(tint, 3));
  geometry.setIndex(order);
  return add(view, geometry, `${HEAD}in vec3 position,normal;in vec4 along;uniform mat4 uVP;uniform float uTime;out vec3 vP,vN;out vec4 vS;
void main(){float t=uTime*.4+along.w*1.7;vec3 p=position+normal*sin(along.x*1.3-t*1.6)*along.z*.22+vec3(sin(t*.6+along.x*.35)*.28,sin(t*.5+along.x*.5)*.2,cos(t*.55+along.x*.3)*.28);
  vP=p;vN=normal;vS=along;gl_Position=uVP*vec4(p,1.);}`, `${HEAD}${NOISE}${AIR}${TILE}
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
  c=mix(c,HORIZON,air(vP)*.7);o0=vec4(c/(1.+.35*c),1.);o1=vec4(octE(N),1.,s.height);}`, {}, THREE.DoubleSide);
}

/** Rings of loose strokes around every light, as the town has them. */
export function halos(view: TownView, all: Lights["halos"]): THREE.Mesh {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("centre", new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((h) => [...h.at, h.size])), 4));
  geometry.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((h) => [...h.color])), 3));
  geometry.setAttribute("sway", new THREE.InstancedBufferAttribute(new Float32Array(all.length), 1));
  geometry.instanceCount = all.length;
  return add(view, geometry, HALO_VERTEX, HALO_FRAGMENT, {}, THREE.DoubleSide);
}
