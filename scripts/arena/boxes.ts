import * as THREE from "three";
import type { Rgb } from "../../src/ui/campaign/town/mesh";
import { LIGHT, NOISE } from "../../src/ui/campaign/town/shaders";
import type { TownView } from "../../src/ui/campaign/town/view";

/**
 * Everything in the arena that moves, drawn as boxes in a single call. The town fixes its strokes to places in the world,
 * and they would slide over a thing that moves; these are painted like the people instead, with strokes that stay on the thing.
 */

const VERTEX = /* glsl */ `
precision highp float;
in vec3 position,normal;in vec4 m0,m1,m2,m3,tint;
uniform mat4 uVP;out vec3 vQ,vP,vN;flat out vec4 vTint;
void main(){mat4 m=mat4(m0,m1,m2,m3);vec3 size=vec3(length(m0.xyz),length(m1.xyz),length(m2.xyz));
  vQ=position*size;vP=(m*vec4(position,1.)).xyz;vN=mat3(m)*(normal/max(size*size,1e-6));vTint=tint;gl_Position=uVP*vec4(vP,1.);}
`;

const FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}
in vec3 vQ,vP,vN;flat in vec4 vTint;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec3 N=normalize(vN),a=abs(vQ);
  vec2 q=vQ.xy*1.+vec2(vQ.z*.7,vQ.z*.4);float bend=vn(q*3.)*1.4;
  float brush=vn(vec2(q.x*9.+bend,q.y*46.+bend*4.)),broad=vn(q*7.+9.);
  vec3 alb=vTint.rgb*(.72+.36*brush+.22*broad);
  vec3 c=vTint.a>0.?alb*vTint.a:shade(alb,N,vP);
  o0=vec4(squash(distant(c,vP)),0.);o1=vec4(.5,.5,1.,.25+.6*brush);}
`;

export interface Boxes {
  /** Forgets the boxes of the last frame. */
  clear(): void;
  /** A unit cube around the origin, put in place by `matrix`; with `glow` above 0 it shines by itself. */
  add(matrix: THREE.Matrix4, color: Rgb, glow?: number): void;
  /** Hands the boxes over; call it after the last one. */
  show(): void;
  readonly meshes: readonly THREE.Mesh[];
  dispose(): void;
}

const MOST = 512;

export function createBoxes(view: TownView): Boxes {
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = cube.index;
  geometry.setAttribute("position", cube.getAttribute("position"));
  geometry.setAttribute("normal", cube.getAttribute("normal"));
  const buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * 20), 20);
  buffer.setUsage(THREE.DynamicDrawUsage);
  ["m0", "m1", "m2", "m3", "tint"].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4)));
  // One empty instance: without any, the warm-up leaves the shader unfinished and the first use halts the picture.
  geometry.instanceCount = 1;
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: view.shared, blending: THREE.NoBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  view.scene.add(mesh);
  let count = 0;
  return {
    meshes: [mesh],
    clear: () => (count = 0),
    add(matrix, color, glow = 0) {
      if (count >= MOST) return;
      const { array } = buffer;
      array.set(matrix.elements, count * 20);
      array.set([...color, glow], count * 20 + 16);
      count++;
    },
    show() {
      geometry.instanceCount = count;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * 20);
      buffer.needsUpdate = true;
      mesh.visible = count > 0;
    },
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      cube.dispose();
      material.dispose();
    },
  };
}
