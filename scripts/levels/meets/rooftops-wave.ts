import * as THREE from "three";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { LIGHT, NOISE, TALK, TILE } from "../../../src/ui/campaign/town/shaders";

/** The water of the roof where both forefeet have come down: one wall of it that runs outwards in a ring, leans over and tears along its crest. */

export interface Wave {
  /** Metres from the middle to its foot, how high it stands, and how far it has broken, 0..1. */
  wide: number;
  high: number;
  torn: number;
}
/** Around the forefeet, on the roof. */
const MIDDLE = "vec3(13.7,4.42,174.9)";
const [AROUND, UP] = [160, 10];
const VERTEX = /* glsl */ `
precision highp float;in vec2 corner;uniform mat4 uVP;uniform vec4 uWave;out vec2 vQ;out vec3 vP,vN;
void main(){float a=corner.x*6.2831853,v=corner.y,far=uWave.x*(1.+.035*sin(a*5.+2.)+.02*sin(a*11.));vec3 way=vec3(sin(a),0.,cos(a));
  float high=uWave.y*(.82+.18*sin(a*7.+uWave.x)+.12*sin(a*17.-uWave.x*2.)),lean=high*(.95*v*v-.35*(1.-v)*(1.-v));
  vP=${MIDDLE}+way*(far+lean)+vec3(0.,high*sin(v*1.75)*1.02,0.);vN=normalize(way*-1.+vec3(0.,.4+v,0.));vQ=vec2(a*uWave.x,v);gl_Position=uVP*vec4(vP,1.);}
`;
const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}${TILE}${TALK}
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
`;

export function raiseWave(view: TownView): { show(wave: Wave | null): void } {
  const [corners, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= AROUND; i++) for (let j = 0; j <= UP; j++) {
    corners.push(i / AROUND, j / UP);
    const at = i * (UP + 1) + j;
    if (i < AROUND && j < UP) index.push(at, at + UP + 1, at + 1, at + 1, at + UP + 1, at + UP + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute(corners, 2));
  geometry.setIndex(index);
  const own = { uWave: { value: new THREE.Vector4() } };
  const mesh = new THREE.Mesh(geometry, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared, ...own } }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);
  return {
    show(wave) {
      mesh.visible = wave !== null;
      if (wave) own.uWave.value.set(wave.wide, wave.high, wave.torn, 0);
    },
  };
}
