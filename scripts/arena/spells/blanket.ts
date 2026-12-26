import * as THREE from "three";
import type { Cast } from "../../../src/arena/spells";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { CLOAK_FRAGMENT, CLOAK_VERTEX, cloakGeometry } from "./blanket-cloak";
import { createBlanketFrame } from "./blanket-frame";
import { activeAt, BLANKET_SPEC, breatheAt, clamp, enterAt, envelopeAt, leaveAt, phaseAt, pulseAgeAt, radiusAt, ringSpinAt, smooth, warmthAt } from "./blanket-pose";
import { FLOOR_FRAGMENT, FLOOR_VERTEX, MOTE_FRAGMENT, MOTE_VERTEX, STROKE_FRAGMENT, STROKE_VERTEX } from "./blanket-shaders";
import { BlanketStrokes, MOST_MOTES, MOST_STROKES, RIBBON_PIECES } from "./blanket-strokes";
import type { SpellView } from "./spell";

/**
 * Weighted Blanket: a patchwork quilt over the banisher's shoulders, padded and stitched in gold, anchored by a rotating 3.5 m quilted-star floor
 * circle that moves with him while keeping the crosshair center unobstructed.
 */

export { BLANKET_SPEC };

const CORNERS = new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]);
const QUAD = [0, 1, 2, 0, 2, 3];

export function createBlanket(view: TownView, root: HTMLElement): SpellView {
  const trash: { dispose(): void }[] = [];
  const meshes: THREE.Mesh[] = [];

  const add = (
    geometry: THREE.BufferGeometry,
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, THREE.IUniform> = {},
  ): THREE.Mesh => {
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader,
      fragmentShader,
      uniforms: { ...view.shared, ...uniforms },
      side: THREE.DoubleSide,
      blending: THREE.NoBlending,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    view.scene.add(mesh);
    meshes.push(mesh);
    trash.push(material);
    return mesh;
  };

  const instanced = (
    corners: Float32Array,
    index: number[],
    fields: Record<string, number>,
    most: number,
  ): { geometry: THREE.InstancedBufferGeometry; data: Record<string, THREE.InstancedBufferAttribute> } => {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute("corner", new THREE.BufferAttribute(corners, 2));
    geometry.setIndex(index);
    // Keep one instance initially so shader warm-up compiles cleanly without halting the first cast.
    geometry.instanceCount = 1;
    const data = Object.fromEntries(
      Object.entries(fields).map(([name, wide]) => [
        name,
        new THREE.InstancedBufferAttribute(new Float32Array(most * wide), wide).setUsage(THREE.DynamicDrawUsage),
      ]),
    );
    for (const [name, field] of Object.entries(data)) geometry.setAttribute(name, field);
    trash.push(geometry);
    return { geometry, data };
  };

  // 1. Quilted sanctuary floor anchor disc (2 triangles).
  const floor = instanced(CORNERS, QUAD, { spot: 4, mood: 3 }, 1);
  const uPulse = { value: new THREE.Vector2(0, 0) };
  const floorMesh = add(floor.geometry, FLOOR_VERTEX, FLOOR_FRAGMENT, { uPulse });

  // 2. Curved Van Gogh brushstroke ribbons: floor rings, the curls on the rim and what unfurls.
  const strip = new Float32Array(Array.from({ length: RIBBON_PIECES + 1 }, (_, i) => [i / RIBBON_PIECES, -1, i / RIBBON_PIECES, 1]).flat());
  const stripIndex = Array.from({ length: RIBBON_PIECES }, (_, i) => [0, 1, 2, 2, 1, 3].map((n) => n + i * 2)).flat();
  const ribbons = instanced(strip, stripIndex, { pa: 3, pb: 3, pc: 3, pd: 3, soul: 4 }, MOST_STROKES);
  const points = [ribbons.data.pa!, ribbons.data.pb!, ribbons.data.pc!, ribbons.data.pd!];
  const ribbonMesh = add(ribbons.geometry, STROKE_VERTEX, STROKE_FRAGMENT);

  // 3. Rising warm amber star-motes & constellation knots (2 triangles each).
  const motes = instanced(CORNERS, QUAD, { at: 4, soul: 2 }, MOST_MOTES);
  const moteMesh = add(motes.geometry, MOTE_VERTEX, MOTE_FRAGMENT);

  // 4. The quilt on his shoulders.
  const cloth = cloakGeometry();
  trash.push(cloth);
  const uChest = { value: new THREE.Matrix4() };
  const [was, wind] = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
  const [uWho, uCloth, uWorn] = [{ value: new THREE.Vector4() }, { value: new THREE.Vector3() }, { value: 1 }];
  const cloakMesh = add(cloth, CLOAK_VERTEX, CLOAK_FRAGMENT, { uChest, uWho, uCloth, uWorn });

  const painter = new BlanketStrokes();
  const frame = createBlanketFrame(root);

  return {
    show(cast: Cast | null, scene) {
      const upgraded = Boolean(scene.upgraded);
      const lasts = scene.duration ?? (upgraded ? BLANKET_SPEC.upgradedLasts : BLANKET_SPEC.lasts);
      const maxR = upgraded ? BLANKET_SPEC.upgradedRadius : BLANKET_SPEC.radius;
      const on = cast !== null && activeAt(cast.t, lasts);
      if (!on) {
        for (const mesh of meshes) mesh.visible = false;
        frame.show(0);
        return;
      }

      const { t } = cast;
      const { hero, clock } = scene;
      const env = envelopeAt(t, lasts);
      const radius = radiusAt(t, lasts, maxR);
      const spin = ringSpinAt(t, clock);
      const breath = breatheAt(t, clock);

      if (upgraded) {
        const pAge = pulseAgeAt(t, clock, scene.pulseAt);
        if (pAge >= 0) {
          const pk = clamp(pAge / 0.85, 0, 1);
          const out = 1 - (1 - pk) ** 2.1;
          const strength = smooth(0, 0.08, pk) * (1 - smooth(0.45, 1, pk));
          uPulse.value.set(0.14 + 0.86 * out, strength);
        } else {
          uPulse.value.set(0, 0);
        }
      } else {
        uPulse.value.set(0, 0);
      }

      // Floor anchor disc always centers on `scene.hero` (not static `cast.x, cast.z`).
      floor.data.spot!.setXYZW(0, hero.x, hero.z, radius, env);
      floor.data.mood!.setXYZ(0, spin, breath, 7.3);
      floor.geometry.instanceCount = 1;
      floorMesh.visible = true;

      if (scene.chest) uChest.value.fromArray(scene.chest);
      else uChest.value.makeRotationY(hero.yaw).setPosition(hero.x, 0, hero.z);
      // The hem trails behind him, up to 40 cm at a run.
      if (scene.dt > 0) {
        const [dx, dz] = [(was.x - hero.x) / scene.dt, (was.z - hero.z) / scene.dt];
        const far = Math.hypot(dx, dz);
        const pull = far > 20 ? 0 : 0.062 * Math.min(1, 6.5 / (far || 1));
        const k = 1 - Math.exp(-scene.dt / 0.11);
        wind.x += (dx * pull - wind.x) * k;
        wind.z += (dz * pull - wind.z) * k;
      }
      [was.x, was.z] = [hero.x, hero.z];
      uWho.value.set(wind.x, wind.z, 0, enterAt(t));
      uCloth.value.set(phaseAt(t, clock), breath, Number(upgraded));
      uWorn.value = smooth(0, 0.12, t) * (1 - leaveAt(t, lasts));
      cloakMesh.visible = uWorn.value > 0.02;

      let strokeCount = 0;
      painter.drawStrokes(t, scene, (p, halfWidth, tone, flat, seed) => {
        if (strokeCount >= MOST_STROKES) return;
        for (let i = 0; i < 4; i++) {
          points[i]!.setXYZ(strokeCount, p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!);
        }
        ribbons.data.soul!.setXYZW(strokeCount, halfWidth, tone, Number(flat), seed);
        strokeCount++;
      });
      ribbons.geometry.instanceCount = strokeCount;
      ribbonMesh.visible = strokeCount > 0;

      let moteCount = 0;
      painter.drawMotes(t, scene, (x, y, z, size, tone, turn) => {
        if (moteCount >= MOST_MOTES) return;
        motes.data.at!.setXYZW(moteCount, x, y, z, size);
        motes.data.soul!.setXY(moteCount, tone, turn);
        moteCount++;
      });
      motes.geometry.instanceCount = moteCount;
      moteMesh.visible = moteCount > 0;

      for (const { data } of [floor, ribbons, motes]) {
        for (const field of Object.values(data)) field.needsUpdate = true;
      }
      frame.show(warmthAt(t, clock, lasts));
    },
    dispose() {
      frame.dispose();
      for (const mesh of meshes) view.scene.remove(mesh);
      for (const thing of trash) thing.dispose();
    },
  };
}
