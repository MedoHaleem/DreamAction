import * as THREE from "three";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { MOST, paintAir, SIZE, Strokes, WAVES, wavesOf } from "./clock-air";
import { corner, poseOf } from "./clock-pose";
import { AIR_STROKE, AIR_VERTEX, BODY, BODY_VERTEX, CLOTH, CLOTH_VERTEX, LINE, RINGS, RINGS_VERTEX, STORM, STORM_VERTEX } from "./clock-shaders";
import { BODY as WHOLE, BONES, buildCloth, buildClock, CORE, HEART, type Shape } from "./clock-shape";
import { advance, type ClockScene, createMachine, GREAT, type Machine, mix } from "./clock-state";
import { FLAT, bankOf, BEFORE, BEHIND, stormOf, sunOf, WHORLS, wideAt } from "./clock-storm";

/** The great clock that stands in the sky behind the arena. */

export { GREAT, type ClockScene } from "./clock-state";
export { handTip, heartAt, tipAt } from "./clock-pose";
export { heartLight, openAt, rushAt, SLAM } from "./clock-state";

export interface GreatClock {
  show(scene: ClockScene): void;
  dispose(): void;
}

/** Everything of the clock but its strokes of light: triangles as they are drawn, outlines included. */
export const TRIANGLES = { most: 26_000, strokeParts: 3 } as const;

/** The storm's crimson and its violet, from dark to light, and the colours of dawn. The darkest is the same for both. */
const PAINT = ["#0c0716", "#2c0a1c", "#5e1020", "#9a1b2a", "#cf5148", "#1a1034", "#352558", "#5d4488", "#9a80be", "#4a3a66", "#8d5672", "#cc7f78", "#efab80", "#ffd9a0"];
/** The haze before its feet: the blue of the night, the red of midnight and the rose of dawn. */
const HAZE = { night: hex("#3d5f96"), red: hex("#5a1230"), dawn: hex("#c98f94") } as const;

export function createGreatClock(view: TownView): GreatClock {
  const trash: { dispose(): void }[] = [];
  const meshes: THREE.Mesh[] = [];
  const keep = <T extends { dispose(): void }>(thing: T): T => {
    trash.push(thing);
    return thing;
  };
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>, side: THREE.Side, order: number): THREE.Mesh => {
    const material = keep(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, blending: THREE.NoBlending, side, uniforms: { ...view.shared, ...own } }));
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.frustumCulled = false;
    // What is nearer goes first, so that nothing is painted that nobody sees.
    mesh.renderOrder = order;
    view.scene.add(mesh);
    meshes.push(mesh);
    return mesh;
  };

  const { main, fine } = buildClock();
  const fields = pack([main, fine]);
  const body = (count: number): THREE.BufferGeometry => {
    const geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(fields)) geometry.setAttribute(name, attribute);
    geometry.setDrawRange(0, count * 3);
    return geometry;
  };
  const bones = keep(new THREE.DataTexture(new Float32Array(BONES * 16), 4, BONES, THREE.RGBAFormat, THREE.FloatType));
  const rings = { uWaves: { value: Array.from({ length: WAVES }, () => new THREE.Vector4()) } };
  const shine = {
    uHeart: { value: new THREE.Vector4() }, uMood: { value: new THREE.Vector2(1, 0) }, uHaze: { value: new THREE.Vector4() },
    // The pulse that runs out from the heart: how far it is and how strong; then how far it is open, how light it is behind the inner rings, and how much of dawn there is.
    uPulse: { value: new THREE.Vector2() }, uGlow: { value: new THREE.Vector3() }, ...rings,
  };
  const contour = (wide: number): Record<string, THREE.IUniform> => ({ tBones: { value: bones }, uContour: { value: wide }, ...shine });
  add(body(main.triangles + fine.triangles), BODY_VERTEX, BODY, contour(0), THREE.FrontSide, 1);
  add(body(main.triangles), BODY_VERTEX, LINE, contour(0.0016), THREE.BackSide, 2);

  const cloth = new THREE.BufferGeometry();
  const woven = new THREE.InterleavedBuffer(buildCloth(), 10);
  for (const [name, size, from] of [["position", 3, 0], ["normal", 3, 3], ["cloth", 4, 6]] as const) cloth.setAttribute(name, new THREE.InterleavedBufferAttribute(woven, size, from));
  const wind = { uPlace: { value: new THREE.Matrix4() }, uWind: { value: new THREE.Vector3() }, uWhip: { value: new THREE.Vector4() } };
  add(cloth, CLOTH_VERTEX, CLOTH, { ...wind, ...shine }, THREE.DoubleSide, 3);

  /** Clouds: a sheet of them behind the dial, and a low bank before its feet. */
  const paint = { uPaint: { value: PAINT.map((color) => new THREE.Vector3(...hex(color))) } };
  const clouds = (z: number): { uWhorls: { value: Float32Array } } & Record<"uMiddle" | "uStorm" | "uSun" | "uFlare", { value: THREE.Vector4 }> => ({
    uMiddle: { value: new THREE.Vector4(GREAT.x, GREAT.y, z, 0) }, uWhorls: { value: new Float32Array(WHORLS * 4) },
    // How thick it is, its own seconds, how wide, the heart's light; the sun; a flash, how far open, how blue the night is, how light it all is.
    uStorm: { value: new THREE.Vector4() }, uSun: { value: new THREE.Vector4() }, uFlare: { value: new THREE.Vector4(0, 0, 1, 1) },
  });
  const [storm, bank] = [clouds(GREAT.z + BEHIND), clouds(GREAT.z - BEFORE)];
  add(new THREE.PlaneGeometry(132, 116), STORM_VERTEX, STORM, { ...storm, uFlat: { value: 1 }, ...shine, ...paint }, THREE.DoubleSide, 1e5);
  add(new THREE.PlaneGeometry(210, 26).translate(0, -21, 0), STORM_VERTEX, STORM, { ...bank, uFlat: { value: FLAT }, ...shine, ...paint }, THREE.DoubleSide, 0);

  const waves = { uMiddle: { value: new THREE.Vector4(GREAT.x, GREAT.y, GREAT.z - 9.2, 0) }, ...rings };
  // Of no size while there is no ring, but drawn: so its shader is finished before the first stroke.
  add(new THREE.PlaneGeometry(2, 2), RINGS_VERTEX, RINGS, waves, THREE.DoubleSide, 0);

  const strokes = new Strokes(MOST);
  const buffer = new THREE.InstancedInterleavedBuffer(strokes.data, SIZE).setUsage(THREE.DynamicDrawUsage);
  const dab = new THREE.InstancedBufferGeometry();
  const parts = TRIANGLES.strokeParts;
  dab.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: parts + 1 }, (_, i) => [i / parts, -1, 0, i / parts, 1, 0]).flat(), 3));
  dab.setIndex(Array.from({ length: parts }, (_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 2 + k)).flat());
  ["s0", "s1", "s2", "s3"].forEach((name, i) => dab.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4)));
  // One empty instance: without any, the warm-up leaves the shader unfinished and the first use halts the picture.
  dab.instanceCount = 1;
  add(dab, AIR_VERTEX, AIR_STROKE, {}, THREE.DoubleSide, 0);

  const m: Machine = createMachine();
  let [blue, red] = [1, 0];
  return {
    show(scene) {
      advance(m, scene);
      const matrices = poseOf(m, bones.image.data as Float32Array);
      bones.needsUpdate = true;
      const heart = corner(matrices, CORE, [0, 0, HEART.z + 1]);
      const flare = m.strokes.reduce((sum, { t, loud }) => sum + loud * Math.exp(-t * 5), 0);
      shine.uHeart.value.set(...heart, 0.42 * m.heart * m.heart ** 0.35 + 0.5 * flare);
      // While others fight it keeps in the dark; the fight with the Marionette darkens it further.
      shine.uMood.value.set(0.62 + 0.28 * m.open * Math.min(1, m.heart / 3) + 0.25 * flare + 0.2 * m.dawn, m.shade);
      const eased = (from: number, to: number, rate: number): number => to + (from - to) * Math.exp(-rate * scene.dt);
      const midnight = m.mode === "midnight" && scene.midnight! > 1.2;
      // Its rim melts into the blue sky, but not into the red one that midnight brings.
      blue = eased(blue, midnight ? 0 : m.mode === "boss" ? 0.75 : 1, 3);
      red = m.mode === "hours" ? 0 : eased(red, midnight ? 1 : m.mode === "boss" ? 0.45 : 0, 3);
      const haze = [0, 1, 2].map((k) => mix(mix(HAZE.night[k]!, HAZE.red[k]!, red), HAZE.dawn[k]!, m.dawn * 0.8) * mix(1, 0.75, red)) as [number, number, number];
      shine.uHaze.value.set(...haze, mix(0.38, 0.34, red));
      const beat = m.beat % 1;
      shine.uPulse.value.set(3 + 24 * beat, 0.3 * Math.min(1, m.heart / 2.4) * (1 - beat) * Math.min(1, beat * 8));
      shine.uGlow.value.set(m.opened * Math.min(1, m.heart), 0.55 * Math.min(1.6, m.heart) * (1 - m.open), m.dawn);
      const at = WHOLE * 16;
      wind.uPlace.value.set(...([0, 1, 2].flatMap((row) => [...matrices.subarray(at + row * 4, at + row * 4 + 4)]) as [number, number, number, number, number, number, number, number, number, number, number, number]), 0, 0, 0, 1);
      wind.uWind.value.set(m.air, 0.8 + 0.5 * m.heat, m.open);
      const [last, before] = [m.kicks.at(-1), m.kicks.at(-2)];
      wind.uWhip.value.set(last?.t ?? 9, last?.amp ?? 0, before?.t ?? 9, before?.amp ?? 0);
      stormOf(m, storm.uWhorls.value);
      storm.uStorm.value.set(m.storm, m.air * (0.7 + 0.3 * m.storm), wideAt(m.storm), m.heart);
      storm.uSun.value.set(...sunOf(m));
      storm.uFlare.value.set(flare, m.open, blue, 0.84 + 0.26 * m.storm);
      bankOf(m, bank.uWhorls.value);
      // The bank has no sun of its own, and its middle is always the crimson one: out there it is as blue as the night.
      bank.uStorm.value.set(m.storm, m.air * 0.8, 46, m.heart * 0.8);
      bank.uSun.value.set(0, 0, 0, m.dawn);
      bank.uFlare.value.set(flare * 0.7, 0, blue, 0.92);
      const lights = wavesOf(m);
      waves.uMiddle.value.w = Math.max(0, ...lights.map(({ r }) => r + 1.5));
      rings.uWaves.value.forEach((wave, i) => {
        const ring = lights[i];
        wave.set(ring?.r ?? 0, ring?.strong ?? 0, ring?.free ?? -1, ring?.seed ?? 0);
      });
      paintAir(m, strokes, matrices);
      dab.instanceCount = strokes.count;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, strokes.count * SIZE);
      buffer.needsUpdate = true;
    },
    dispose() {
      view.scene.remove(...meshes);
      for (const thing of trash) thing.dispose();
    },
  };
}

/** Parts as the graphics card takes them. Corners of one bone that lie together share the way their outline grows. */
function pack(shapes: readonly Shape[]): Record<"position" | "normal" | "soft" | "color" | "joint", THREE.BufferAttribute> {
  const data = shapes.flatMap((shape) => shape.data);
  const corners = data.length / 11;
  const field = (size: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(corners * size), size);
  const fields = { position: field(3), normal: field(3), soft: field(3), color: field(3), joint: field(2) };
  const sums = new Map<string, [number, number, number]>();
  const key = (i: number): string => [0, 1, 2, 9].map((k) => Math.round(data[i + k]! * 500)).join();
  for (let i = 0; i < data.length; i += 11) {
    const sum = sums.get(key(i)) ?? [0, 0, 0];
    for (let k = 0; k < 3; k++) sum[k]! += data[i + 3 + k]!;
    sums.set(key(i), sum);
  }
  for (let i = 0, n = 0; i < data.length; i += 11, n++) {
    const sum = sums.get(key(i))!;
    const long = Math.hypot(...sum);
    fields.position.setXYZ(n, data[i]!, data[i + 1]!, data[i + 2]!);
    fields.normal.setXYZ(n, data[i + 3]!, data[i + 4]!, data[i + 5]!);
    fields.soft.setXYZ(n, ...(long > 0.01 ? (sum.map((v) => v / long) as [number, number, number]) : ([data[i + 3]!, data[i + 4]!, data[i + 5]!] as const)));
    fields.color.setXYZ(n, data[i + 6]!, data[i + 7]!, data[i + 8]!);
    fields.joint.setXY(n, data[i + 9]!, data[i + 10]!);
  }
  return fields;
}
