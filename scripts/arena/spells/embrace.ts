import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import type { Cast } from "../../../src/arena/cards";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { Rig } from "../creatures/rig";
import { ARM_FRAGMENT, ARM_LINE, ARM_VERTEX, POOL_FRAGMENT, POOL_VERTEX, SPARK_FRAGMENT, SPARK_VERTEX, STAR_FRAGMENT, STAR_VERTEX, STROKE_FRAGMENT, STROKE_VERTEX } from "./embrace-shaders";
import { createWarmth } from "./embrace-glow";
import { beatAt, type Body, BONES, END, goneAt, homeAt, lifts, mouthOf, poolAt, poseArm, sizeFor, starAt, warmthAt, waveAt } from "./embrace-pose";
import { armShape } from "./embrace-shape";
import { drawStars, MOST_STARS } from "./embrace-stars";
import { MOST_STROKES, Strokes } from "./embrace-strokes";
import type { SpellView } from "./spell";

/** Embrace: two arms of starlight come up out of the floor, close around one nightmare, and it is gone in gold. */

const CONTOUR = 0.0024;
const CORNERS = new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]);
/** Without an index three.js draws nothing that has no `position`. */
const QUAD = [0, 1, 2, 0, 2, 3];
const SIDES = [1, -1] as const;
/** Pieces along one loose stroke. */
const PIECES = 8;

export function createEmbrace(view: TownView, root: HTMLElement): SpellView {
  const trash: { dispose(): void }[] = [];
  const meshes: THREE.Mesh[] = [];
  const add = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, side: THREE.Side): THREE.Mesh => {
    const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...view.shared, ...uniforms }, side, blending: THREE.NoBlending });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    view.scene.add(mesh);
    meshes.push(mesh);
    trash.push(material);
    return mesh;
  };
  const star = { value: new THREE.Vector4() };
  const size = { value: 1 };
  const gone = { value: 0 };
  const wave = { value: new THREE.Vector2() };
  const beat = { value: 0 };

  const shape = armShape();
  const arm = new THREE.BufferGeometry();
  arm.setAttribute("position", new THREE.Float32BufferAttribute(shape.position, 3));
  arm.setAttribute("normal", new THREE.Float32BufferAttribute(shape.normal, 3));
  arm.setAttribute("brush", new THREE.Float32BufferAttribute(shape.brush, 4));
  arm.setAttribute("joint", new THREE.Float32BufferAttribute(shape.joint, 4));
  arm.setIndex(shape.index);
  trash.push(arm);
  const radiant = { value: 0 };
  const arms = SIDES.map((side) => {
    const bones = new Float32Array(BONES.length * 12);
    const uniforms = { uBones: { value: bones }, uStar: star, uSize: size, uGone: gone, uWave: wave, uSide: { value: side }, uRadiant: radiant };
    // The right arm is mirrored, which turns its skin inside out.
    const [outside, inside] = side > 0 ? [THREE.FrontSide, THREE.BackSide] : [THREE.BackSide, THREE.FrontSide];
    add(arm, ARM_VERTEX(BONES.length), ARM_FRAGMENT, { ...uniforms, uContour: { value: 0 } }, outside);
    add(arm, ARM_VERTEX(BONES.length), ARM_LINE, { ...uniforms, uContour: { value: CONTOUR } }, inside);
    return { side, bones, rig: new Rig(BONES) };
  });

  // Ghostly twin pair of starlight arms for Upgraded Embrace's secondary target (`scene.extraHeld`).
  // Lazily added to `view.scene` on first upgraded cast (reuses the already-warmed ARM_VERTEX/ARM_FRAGMENT shaders).
  const extraSize = { value: 1 };
  const extraRadiant = { value: 2 };
  const extraMeshes: THREE.Mesh[] = [];
  let extraAttached = false;
  const extraArms = SIDES.map((side) => {
    const bones = new Float32Array(BONES.length * 12);
    const uniforms = { uBones: { value: bones }, uStar: star, uSize: extraSize, uGone: gone, uWave: wave, uSide: { value: side }, uRadiant: extraRadiant };
    const outside = side > 0 ? THREE.FrontSide : THREE.BackSide;
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: ARM_VERTEX(BONES.length),
      fragmentShader: ARM_FRAGMENT,
      uniforms: { ...view.shared, ...uniforms, uContour: { value: 0 } },
      side: outside,
      blending: THREE.NoBlending,
    });
    const mesh = new THREE.Mesh(arm, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    extraMeshes.push(mesh);
    trash.push(material);
    return { side, bones, rig: new Rig(BONES) };
  });

  const many = (corners: Float32Array, index: number[], fields: Record<string, number>, most: number): { geometry: THREE.InstancedBufferGeometry; data: Record<string, THREE.InstancedBufferAttribute> } => {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute("corner", new THREE.BufferAttribute(corners, 2));
    geometry.setIndex(index);
    // One empty instance: without any, the warm-up leaves the shader unfinished and the first use halts the picture.
    geometry.instanceCount = 1;
    const data = Object.fromEntries(Object.entries(fields).map(([name, wide]) => [name, new THREE.InstancedBufferAttribute(new Float32Array(most * wide), wide).setUsage(THREE.DynamicDrawUsage)]));
    for (const [name, field] of Object.entries(data)) geometry.setAttribute(name, field);
    trash.push(geometry);
    return { geometry, data };
  };
  const pool = many(CORNERS, QUAD, { spot: 4, mood: 3 }, 7);
  add(pool.geometry, POOL_VERTEX, POOL_FRAGMENT, {}, THREE.DoubleSide);
  const strip = new Float32Array(Array.from({ length: PIECES + 1 }, (_, i) => [i / PIECES, -1, i / PIECES, 1]).flat());
  const loose = many(strip, Array.from({ length: PIECES }, (_, i) => [0, 1, 2, 2, 1, 3].map((n) => n + i * 2)).flat(), { pa: 3, pb: 3, pc: 3, pd: 3, soul: 4 }, MOST_STROKES);
  const points = [loose.data.pa!, loose.data.pb!, loose.data.pc!, loose.data.pd!];
  add(loose.geometry, STROKE_VERTEX, STROKE_FRAGMENT, {}, THREE.DoubleSide);
  const sparks = many(CORNERS, QUAD, { at: 4, soul: 2 }, MOST_STARS);
  add(sparks.geometry, SPARK_VERTEX, SPARK_FRAGMENT, {}, THREE.DoubleSide);
  const strokes = new Strokes();
  const warmth = createWarmth(root);
  const quad = new THREE.BufferGeometry();
  quad.setAttribute("corner", new THREE.BufferAttribute(CORNERS, 2));
  quad.setIndex(QUAD);
  trash.push(quad);
  const wide = { value: 0 };
  const shining = add(quad, STAR_VERTEX, STAR_FRAGMENT, { uStar: star, uWide: wide, uBeat: beat }, THREE.DoubleSide);

  /** What it holds is no longer told once it has burst. */
  let body: Body = { height: 1.7, radius: 0.32 };
  let extraSnap: { x: number; z: number; body: Body } | null = null;
  let lastT = -1;
  const [place, mirror, back, way, extraPlace, extraMirror] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Matrix4()];

  return {
    lifts,
    show(cast: Cast | null, { held, hero, palm, upgraded = false, extraHeld = null }) {
      const on = cast !== null && cast.t < END;
      for (const mesh of meshes) mesh.visible = on;
      warmth.show(on ? warmthAt(cast.t) : 0);
      if (!on) {
        for (const m of extraMeshes) m.visible = false;
        extraSnap = null;
        lastT = -1;
        return;
      }
      const { t, x, z, heading } = cast;
      if (t < lastT) extraSnap = null;
      lastT = t;
      if (held) body = { height: held.height, radius: held.radius };
      if (upgraded && extraHeld) {
        extraSnap = { x: extraHeld.x, z: extraHeld.z, body: { height: extraHeld.height, radius: extraHeld.radius } };
      } else if (!upgraded) {
        extraSnap = null;
      }
      const s = sizeFor(body);
      const scaleMul = upgraded ? 1.16 : 1;
      radiant.value = upgraded ? 1 : 0;
      place.makeRotationY(heading + Math.PI).setPosition(x, 0, z);
      back.copy(place).invert();
      const home = way.set(hero.x, 1.15, hero.z).applyMatrix4(back).toArray() as V3;
      const hand = way.set(...palm).applyMatrix4(back).toArray() as V3;

      const armPlace = upgraded ? mirror.copy(place).scale(way.set(scaleMul, scaleMul, scaleMul)) : place;
      for (const { side, bones, rig } of arms) {
        poseArm(rig, side, t, body);
        rig.write(bones, 0, side > 0 ? armPlace : extraMirror.copy(armPlace).scale(way.set(-1, 1, 1)));
      }
      size.value = s * scaleMul;
      gone.value = goneAt(t);
      wave.value.set(...waveAt(t));
      beat.value = beatAt(t);

      // Pose & show ghostly second pair of arms around `extraHeld` when present!
      const showExtra = upgraded && extraSnap !== null;
      if (showExtra && !extraAttached) {
        for (const m of extraMeshes) view.scene.add(m);
        extraAttached = true;
      }
      for (const m of extraMeshes) m.visible = showExtra;
      let extraLocal: { x: number; z: number; body: Body } | null = null;
      if (showExtra && extraSnap) {
        const es = sizeFor(extraSnap.body);
        extraSize.value = es * 1.08;
        const extraHeading = Math.atan2(hero.x - extraSnap.x, hero.z - extraSnap.z);
        extraPlace.makeRotationY(extraHeading).setPosition(extraSnap.x, 0, extraSnap.z).scale(way.set(1.08, 1.08, 1.08));
        for (const { side, bones, rig } of extraArms) {
          poseArm(rig, side, t, extraSnap.body);
          rig.write(bones, 0, side > 0 ? extraPlace : extraMirror.copy(extraPlace).scale(way.set(-1, 1, 1)));
        }
        const loc = way.set(extraSnap.x, 0, extraSnap.z).applyMatrix4(back);
        extraLocal = { x: loc.x, z: loc.z, body: extraSnap.body };
      }

      const light = starAt(t, body, hand);
      way.set(...light.at).applyMatrix4(place);
      star.value.set(way.x, way.y, way.z, light.bright * (upgraded ? 1.25 : 1));
      wide.value = light.size * (upgraded ? 1.28 : 1);
      shining.visible = light.size > 0.01;

      const open = poolAt(t);
      const mouth = mouthOf(body);
      const spots: [number, number, number, number, number, number][] = [[0, 0, (mouth.x + 0.95 * s) * (upgraded ? 1.28 : 1), 0, -0.05 - t * 0.16, 5], ...SIDES.map((side): [number, number, number, number, number, number] => [mouth.x * side, mouth.z, 0.42 * s, 1, side * (0.2 + t * 0.6), side + 2])];
      spots.forEach(([sx, sz, radius, gold, turn, seed], i) => {
        way.set(sx, 0, sz).applyMatrix4(place);
        pool.data.spot!.setXYZW(i, way.x, way.z, radius, open);
        pool.data.mood!.setXYZ(i, gold, turn, seed);
      });
      pool.data.spot!.setXYZW(3, hero.x, hero.z, upgraded ? 1.25 : 0.95, homeAt(t));
      pool.data.mood!.setXYZ(3, 1, t * 0.8, 8);
      let poolCount = 4;
      if (showExtra && extraSnap) {
        const es = sizeFor(extraSnap.body);
        const em = mouthOf(extraSnap.body);
        pool.data.spot!.setXYZW(poolCount, extraSnap.x, extraSnap.z, em.x + 0.9 * es, open);
        pool.data.mood!.setXYZ(poolCount++, 1, 0.1 + t * 0.24, 11);
      }
      pool.geometry.instanceCount = poolCount;

      let count = 0;
      const m = place.elements;
      strokes.draw(t, body, home, hand, (p, broad, heat, flat) => {
        if (count >= MOST_STROKES) return;
        points.forEach((field, i) => {
          const [px, py, pz] = [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
          field.setXYZ(count, m[0]! * px + m[8]! * pz + m[12]!, py, m[2]! * px + m[10]! * pz + m[14]!);
        });
        loose.data.soul!.setXYZW(count, broad, heat, Number(flat), (count * 3.7) % 61);
        count++;
      }, upgraded, extraLocal);
      loose.geometry.instanceCount = count;
      let few = 0;
      drawStars(t, body, home, hand, (sx, sy, sz, big, heat, turn) => {
        if (few >= MOST_STARS) return;
        sparks.data.at!.setXYZW(few, m[0]! * sx + m[8]! * sz + m[12]!, sy, m[2]! * sx + m[10]! * sz + m[14]!, big);
        sparks.data.soul!.setXY(few++, heat, turn);
      }, upgraded);
      sparks.geometry.instanceCount = few;
      for (const { data } of [pool, loose, sparks]) for (const field of Object.values(data)) field.needsUpdate = true;
    },
    dispose() {
      warmth.dispose();
      for (const mesh of meshes) view.scene.remove(mesh);
      if (extraAttached) for (const mesh of extraMeshes) view.scene.remove(mesh);
      for (const thing of trash) thing.dispose();
    },
  };
}
