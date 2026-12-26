import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import type { Block } from "../../../src/arena/fight";
import type { Boss } from "../../../src/arena/marionette";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { Brush, SIZE, type Strokes } from "./brush";
import { createGlow } from "./glow";
import { brew, dimmed, paint, remember, shines } from "./picture";
import { FRAGMENT, VERTEX } from "./shaders";
import { CLEAR, createStorm, DOME } from "./storm";

/** What may be known when the Marionette's warnings, strings and blows are drawn. Seconds are the nightmares' own: Lucid Sight slows them. */
export interface BossScene {
  boss: Boss;
  /** Null once it has fallen. Between two steps of the fight it stands at `at`. */
  block: Block | null;
  at: { x: number; z: number };
  hero: { x: number; z: number; tangled: number; bound: number };
  /** Its left hand flies, not the right one; and how high and how far ahead its weak spot is, where the arena's own numbers do not say it. */
  left?: boolean;
  weak?: readonly [up: number, out: number];
  /** Its left palm, which the noose hangs from. */
  palm: V3;
  /** How far the picture lies between two steps, 0..1. */
  k: number;
  eye: V3;
  /** Seconds on the nightmares' clock, and since the last picture. */
  clock: number;
  dt: number;
}

export interface BossEffects {
  /** Called for every picture; null while there is no boss. */
  show(scene: BossScene | null): void;
  dispose(): void;
}

/** Pieces that a short dab and a long stroke are bent from. */
const [SHORT, LONG] = [4, 9];
/** The most triangles there can ever be. */
export const trianglesOf = ({ dabs, longs }: Brush): number => dabs.most * SHORT * 2 + longs.most * LONG * 2 + DOME;

/** Draws what `picture.ts` lays down: every warning, string and blow is brush strokes, in two calls. `storm.ts` paints the clouds above it, `glow.ts` lights the arena. */
export function createBossEffects(view: TownView, _root: HTMLElement): BossEffects {
  const brush = new Brush();
  let memory = remember();
  const clear = { value: 0 };
  const layer = (strokes: Strokes, pieces: number) => {
    const geometry = new THREE.InstancedBufferGeometry();
    const points = Array.from({ length: pieces + 1 }, (_, i) => [i / pieces, -1, 0, i / pieces, 1, 0]).flat();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points), 3));
    geometry.setIndex(Array.from({ length: pieces }, (_, i) => [0, 1, 2, 1, 3, 2].map((at) => at + i * 2)).flat());
    const buffer = new THREE.InstancedInterleavedBuffer(strokes.data, SIZE).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < SIZE / 4; i++) geometry.setAttribute(`s${i}`, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4));
    geometry.instanceCount = 0;
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...view.shared, uClear: clear },
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    view.scene.add(mesh);
    return {
      mesh, material, geometry,
      show(warm: boolean): void {
        // The stroke that is drawn to warm up has no width.
        geometry.instanceCount = Math.max(strokes.count, warm ? 1 : 0);
        mesh.visible = geometry.instanceCount > 0;
        if (!mesh.visible) return;
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, geometry.instanceCount * SIZE);
        buffer.needsUpdate = true;
      },
    };
  };
  const storm = createStorm(view);
  const glow = createGlow(view);
  const layers = [layer(brush.dabs, SHORT), layer(brush.longs, LONG)];
  // Each is drawn unseen in the first pictures: the first drawing takes a fifth of a second, which must not fall into the first attack.
  let warming = 3;
  return {
    show(scene) {
      const warm = warming > 0 && warming-- > 0;
      brush.clear();
      if (scene) {
        paint(brush, scene, memory);
        const clouds = brew(scene, memory);
        storm.show(clouds, scene.at);
        glow.show(shines(scene), dimmed(clouds));
        // Up to where it stands nothing in the air may lie under the crosshair.
        clear.value = scene.block ? Math.hypot(scene.at.x - scene.eye[0], scene.at.z - scene.eye[2]) - 0.5 : 0;
      } else {
        memory = remember();
        storm.show(warm ? CLEAR : null, { x: 0, z: 0 }, warm);
        glow.show(null, 0);
      }
      for (const one of layers) one.show(warm);
    },
    dispose() {
      storm.dispose();
      glow.dispose();
      for (const { mesh, material, geometry } of layers) {
        view.scene.remove(mesh);
        geometry.dispose();
        material.dispose();
      }
    },
  };
}
