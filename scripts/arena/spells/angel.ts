import * as THREE from "three";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { air, crackAt, shaftAt, STRUCK } from "./angel-air";
import { figure } from "./angel-figure";
import { createLights } from "./angel-glow";
import { BEHIND, lights, waveAt } from "./angel-light";
import { createAngelLightning } from "./angel-lightning";
import { fit, LANDS } from "./angel-pose";
import {
  CRACK_FRAGMENT, CRACK_VERTEX, SHAFT_FRAGMENT, SHAFT_VERTEX, STROKE_FRAGMENT, STROKE_VERTEX, SUN_FRAGMENT, SUN_VERTEX, WAVE_FRAGMENT, WAVE_VERTEX,
} from "./angel-shaders";
import { canvas, DISC, SIZE } from "./angel-strokes";
import type { SpellView } from "./spell";

/** Draws the Guardian Angel. All of her, and all of her light, is brush strokes: `angel-figure.ts`, `angel-light.ts` and `angel-air.ts` say where, `angel-shaders.ts` paints them, and `angel-glow.ts` lights the arena. */

/** A strip along u with v across it; a round one for limbs, where v is an angle. */
function strip(long: number, across: readonly number[]): { position: THREE.BufferAttribute; index: THREE.BufferAttribute } {
  const points: number[] = [];
  const index: number[] = [];
  const wide = across.length;
  for (let i = 0; i <= long; i++) for (const v of across) points.push(i / long, v, 0);
  for (let i = 0; i < long; i++) for (let j = 0; j < wide - 1; j++) {
    const at = i * wide + j;
    index.push(at, at + 1, at + wide, at + 1, at + wide + 1, at + wide);
  }
  return { position: new THREE.BufferAttribute(new Float32Array(points), 3), index: new THREE.BufferAttribute(new Uint16Array(index), 1) };
}
const AROUND = Array.from({ length: 11 }, (_, i) => (i / 10) * Math.PI * 2);

/** The light on his eyes when she strikes: strong at the edges, never where he aims. */
const DAZZLE = "position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 55%,transparent 32%,rgba(255,178,48,.3) 72%,rgba(255,206,96,.62) 100%)";

/** The sheet of the wave: round the ring, up its back and over its lip, in two rows, one behind the other. */
const [ROUND, OVER] = [150, 18];
function sheet(): { position: THREE.BufferAttribute; index: THREE.BufferAttribute } {
  const points: number[] = [];
  const index: number[] = [];
  for (const row of [0, 1]) for (let i = 0; i <= ROUND; i++) for (let j = 0; j <= OVER; j++) {
    if (i < ROUND && j < OVER) {
      const at = points.length / 3;
      index.push(at, at + 1, at + OVER + 1, at + 1, at + OVER + 2, at + OVER + 1);
    }
    points.push(i / ROUND, j / OVER, row);
  }
  return { position: new THREE.BufferAttribute(new Float32Array(points), 3), index: new THREE.BufferAttribute(new Uint16Array(index), 1) };
}

export function createAngel(view: TownView, root: HTMLElement): SpellView {
  const paint = canvas();
  const own = { ...view.shared, uAt: { value: new THREE.Vector3() }, uTurn: { value: new THREE.Vector2(1, 0) }, uWave: { value: new THREE.Vector4() }, uBack: { value: new THREE.Vector4() } };
  const stand = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, more = {}): THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial> => {
    const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { ...own, ...more } });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    view.scene.add(mesh);
    return mesh;
  };
  /** Many of one shape, each with its own numbers. */
  const many = ({ position, index }: ReturnType<typeof strip>, data: Float32Array, size: number, name: string): [THREE.InstancedBufferGeometry, THREE.InstancedInterleavedBuffer] => {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setIndex(index);
    const buffer = new THREE.InstancedInterleavedBuffer(data, size).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < size / 4; i++) geometry.setAttribute(`${name}${i}`, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4));
    // One that is nothing, for the warm-up: a shader is only finished once something is drawn with it.
    geometry.instanceCount = 1;
    return [geometry, buffer];
  };
  const made = ([[paint.dabs, 0, strip(6, [-1, 1])], [paint.feathers, 1, strip(6, [-1, 0, 1])], [paint.limbs, 2, strip(8, AROUND)]] as const).map(([strokes, shape, form]) => {
    const [geometry, buffer] = many(form, strokes.data, SIZE, "s");
    return { of: strokes as { count: number; clear(): void }, size: SIZE, geometry, buffer, mesh: stand(geometry, STROKE_VERTEX, STROKE_FRAGMENT, { uShape: { value: shape } }) };
  });
  const square = { position: new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3), index: new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 1, 3, 2]), 1) };
  const [suns, sunny] = many(square, paint.suns.data, DISC, "d");
  made.push({ of: paint.suns, size: DISC, geometry: suns, buffer: sunny, mesh: stand(suns, SUN_VERTEX, SUN_FRAGMENT) });
  const water = new THREE.BufferGeometry();
  const { position, index } = sheet();
  water.setAttribute("position", position);
  water.setIndex(index);
  const uUpgraded = { value: 0 };
  const wave = stand(water, WAVE_VERTEX, WAVE_FRAGMENT, { uUpgraded });
  const plane = (from: number, rows: number): THREE.BufferGeometry => {
    const geometry = new THREE.BufferGeometry();
    const form = strip(rows, [-1, 1]);
    // `strip` runs along x; here that is the height, from `from` to 1.
    const points = form.position.array as Float32Array;
    for (let i = 0; i < points.length; i += 3) [points[i], points[i + 1]] = [points[i + 1]!, from + (1 - from) * points[i]!];
    return geometry.setAttribute("position", form.position).setIndex(form.index);
  };
  const [uShaft, uGlare, uCrack] = [{ value: new THREE.Vector4() }, { value: new THREE.Vector3() }, { value: new THREE.Vector4() }];
  const shaft = stand(plane(0, 24), SHAFT_VERTEX, SHAFT_FRAGMENT, { uShaft, uGlare, uUpgraded });
  const cracks = stand(plane(-1, 1), CRACK_VERTEX, CRACK_FRAGMENT, { uCrack, uStruck: { value: new THREE.Vector3(...STRUCK) } });
  const lightning = createAngelLightning(view);
  const glow = createLights(view);

  const dazzle = document.createElement("div");
  dazzle.style.cssText = DAZZLE;
  // The canvas is put before it later, so it lies above the picture and under what he reads.
  root.prepend(dazzle);
  let shown = false;
  return {
    show(cast, scene) {
      if (!cast) {
        if (shown) for (const { mesh } of made) mesh.visible = false;
        if (shown) dazzle.style.opacity = "0";
        if (shown) glow.show(null);
        lightning.show(-1, 0, 0, 0, false);
        wave.visible = shaft.visible = cracks.visible = shown = false;
        return;
      }
      // Once a call: her way through the sky must not change under her.
      if (!shown) fit(view.canvas.width / view.canvas.height || 1.6);
      shown = true;
      const upgraded = Boolean(scene.upgraded);
      uUpgraded.value = upgraded ? 1 : 0;
      const { t, x, z, heading } = cast;
      own.uAt.value.set(x, 0, z);
      // She comes down out of the sky in front of him and looks his way, a little to one side.
      const towards = heading + Math.PI - 0.4;
      own.uTurn.value.set(Math.cos(towards), Math.sin(towards));
      for (const { of } of made) of.clear();
      figure(paint, t, upgraded);
      lights(paint, t, upgraded);
      air(paint, t, upgraded);
      for (const { of, size, geometry, buffer, mesh } of made) {
        geometry.instanceCount = of.count;
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, of.count * size);
        buffer.needsUpdate = true;
        mesh.visible = of.count > 0;
      }
      const runs = waveAt(t, upgraded);
      if (runs) own.uWave.value.set(runs.far, runs.high, runs.spent, t - LANDS);
      else own.uWave.value.set(0, 0, 1, t - LANDS);
      const next = waveAt(t - BEHIND, upgraded);
      if (next) own.uBack.value.set(next.far, next.high * 0.72, next.spent, t - LANDS);
      else own.uBack.value.set(0, 0, 1, 0);
      wave.visible = runs !== null || next !== null;
      const pours = shaftAt(t, upgraded);
      shaft.visible = pours !== null;
      if (pours) {
        uShaft.value.set(pours.wide, pours.fill, pours.low, pours.high);
        uGlare.value.set(pours.heat, t, t < LANDS ? 1.1 : upgraded ? 2.85 : 2.3);
      }
      const broken = crackAt(t, upgraded);
      cracks.visible = broken !== null;
      if (broken) uCrack.value.set(t - LANDS, broken.far, broken.wide, broken.most);
      lightning.show(t, x, z, heading, upgraded, scene.chains);
      glow.show(t, x, z, own.uTurn.value);
      const since = t - LANDS;
      dazzle.style.opacity = since < 0 ? "0" : String(Math.max(0, 1 - since / 0.4) ** 2 * (upgraded ? 0.96 : 0.9));
    },
    dispose() {
      for (const mesh of [...made.map((one) => one.mesh), wave, shaft, cracks]) {
        view.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      lightning.dispose();
      glow.dispose();
      dazzle.remove();
    },
  };
}
