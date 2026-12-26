import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import type { Cast } from "../../../src/arena/cards";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { smooth } from "../creatures/rig";
import { createStandPulse } from "./stand-glow";
import { clampOrigin, innerWave, outerWave, pulseAt, STAND_SPEC, sunburstAt } from "./stand-pose";
import {
  DOME_FRAGMENT,
  DOME_VERTEX,
  FLAME_FRAGMENT,
  FLAME_VERTEX,
  SANCTUARY_FRAGMENT,
  SANCTUARY_VERTEX,
  SPARK_FRAGMENT,
  SPARK_VERTEX,
  STROKE_FRAGMENT,
  STROKE_VERTEX,
  SUNBURST_FRAGMENT,
  SUNBURST_VERTEX,
} from "./stand-shaders";
import {
  domeShape,
  drawFlames,
  drawSanctuaryStrokes,
  drawStandSparks,
  drawStandStrokes,
  FLAMES,
  MOST_STARS,
  MOST_STROKES,
} from "./stand-strokes";
import type { SpellView } from "./spell";

/** Stand Tall: an expanding golden starlight shockwave & gilded shield-wall bursting outward from the banisher. */

const CORNERS = new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]);
/** Without an index three.js draws nothing that has no `position`. */
const QUAD = [0, 1, 2, 0, 2, 3];
/** Segments along each loose painted brushstroke ribbon. */
const PIECES = 8;

export function createStand(view: TownView, root: HTMLElement): SpellView {
  const trash: { dispose(): void }[] = [];
  const meshes: THREE.Mesh[] = [];
  const add = (
    geometry: THREE.BufferGeometry,
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, THREE.IUniform>,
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

  const many = (
    corners: Float32Array,
    index: number[],
    fields: Record<string, number>,
    most: number,
  ): { geometry: THREE.InstancedBufferGeometry; data: Record<string, THREE.InstancedBufferAttribute> } => {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute("corner", new THREE.BufferAttribute(corners, 2));
    geometry.setIndex(index);
    // One empty instance so shader warm-up completes before first cast.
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

  // 1. Expanding gilded shockwave dome & trailing shield-wall sheet.
  const shape = domeShape();
  const domeGeo = new THREE.BufferGeometry();
  domeGeo.setAttribute("position", new THREE.Float32BufferAttribute(shape.position, 3));
  domeGeo.setIndex(new THREE.BufferAttribute(shape.index, 1));
  trash.push(domeGeo);
  const place = new THREE.Matrix4();
  const uPlace = { value: place };
  const uOuter = { value: new THREE.Vector4() };
  const uInner = { value: new THREE.Vector4() };
  const uMaxR = { value: STAND_SPEC.radius as number };
  const domeMesh = add(domeGeo, DOME_VERTEX, DOME_FRAGMENT, { uPlace, uOuter, uInner, uMaxR });

  // 2. Ground starlight sunburst ring & inner counter-swirl (y > 0.03).
  const sunburst = many(CORNERS, QUAD, { spot: 4, mood: 4 }, 2);
  const sunburstMesh = add(sunburst.geometry, SUNBURST_VERTEX, SUNBURST_FRAGMENT, {});

  // 3. Radiating painted brushstroke ribbons & shield arcs.
  const strip = new Float32Array(Array.from({ length: PIECES + 1 }, (_, i) => [i / PIECES, -1, i / PIECES, 1]).flat());
  const stripIndex = Array.from({ length: PIECES }, (_, i) => [0, 1, 2, 2, 1, 3].map((n) => n + i * 2)).flat();
  const loose = many(strip, stripIndex, { pa: 3, pb: 3, pc: 3, pd: 3, soul: 4 }, MOST_STROKES);
  const points = [loose.data.pa!, loose.data.pb!, loose.data.pc!, loose.data.pd!];
  const strokeMesh = add(loose.geometry, STROKE_VERTEX, STROKE_FRAGMENT, {});

  // 4. Swirling golden star-motes.
  const sparks = many(CORNERS, QUAD, { at: 4, soul: 2 }, MOST_STARS);
  const sparkMesh = add(sparks.geometry, SPARK_VERTEX, SPARK_FRAGMENT, {});

  // 5. Upgraded Sovereign Bastion: a ring of flames that shoots up with the burst and burns on around the sanctuary.
  const flames = many(CORNERS, QUAD, { at: 4, soul: 4 }, FLAMES.tall + FLAMES.low);
  const flameMesh = add(flames.geometry, FLAME_VERTEX, FLAME_FRAGMENT, {});

  // 6. Lingering golden sanctuary sigil floor ring.
  const sancGeo = new THREE.BufferGeometry();
  sancGeo.setAttribute("corner", new THREE.BufferAttribute(CORNERS, 2));
  sancGeo.setIndex(QUAD);
  trash.push(sancGeo);
  const uSanctuary = { value: new THREE.Vector4() };
  const uSancMood = { value: new THREE.Vector2() };
  const sancMesh = add(sancGeo, SANCTUARY_VERTEX, SANCTUARY_FRAGMENT, { uSanctuary, uSancMood });

  // 7. Subtle screen-edge golden pulse layer.
  const pulse = createStandPulse(root);

  const back = new THREE.Matrix4();
  const way = new THREE.Vector3();

  return {
    show(cast: Cast | null, { hero, palm, upgraded = false, sanctuary = null }) {
      const castOn = cast !== null && cast.t >= 0 && cast.t < STAND_SPEC.lasts;
      // Preview fallback: if upgraded during cast without explicit sanctuary prop, synthesize the 5m sanctuary around cast!
      const activeSanctuary = sanctuary && sanctuary.t >= 0 && sanctuary.t < sanctuary.lasts
        ? sanctuary
        : upgraded && castOn
          ? { x: cast.x, z: cast.z, t: cast.t, lasts: 4, radius: 5 }
          : null;

      if (!castOn && !activeSanctuary) {
        for (const mesh of meshes) mesh.visible = false;
        pulse.show(0);
        return;
      }

      let count = 0;
      let few = 0;

      if (castOn && cast) {
        const { t, x, z, heading } = cast;
        place.makeRotationY(heading).setPosition(x, 0, z);
        back.copy(place).invert();

        const localPalm = clampOrigin(way.set(palm[0], palm[1], palm[2]).applyMatrix4(back).toArray() as V3, 1.25);
        const localChest = clampOrigin(way.set(hero.x, 1.15, hero.z).applyMatrix4(back).toArray() as V3, 1.15);

        // Update shockwave dome sheets.
        uMaxR.value = upgraded ? STAND_SPEC.upgradedRadius : STAND_SPEC.radius;
        const out = outerWave(t, upgraded);
        const inn = innerWave(t, upgraded);
        uOuter.value.set(out.radius, out.height, out.spent, t);
        uInner.value.set(inn.radius, inn.height, inn.spent, t);
        domeMesh.visible = out.spent < 0.995 || inn.spent < 0.995;

        // Update floor sunburst ring & core whirl (strictly y > 0.03).
        const sb = sunburstAt(t, upgraded);
        sunburst.data.spot!.setXYZW(0, x, z, sb.radius, sb.open);
        sunburst.data.mood!.setXYZW(0, 0, sb.spin, 7, 0.038);
        sunburst.data.spot!.setXYZW(1, x, z, sb.coreRadius, sb.coreOpen);
        sunburst.data.mood!.setXYZW(1, 1, sb.spin * 1.35, 13, 0.044);
        sunburst.geometry.instanceCount = 2;
        sunburstMesh.visible = sb.open > 0.005 || sb.coreOpen > 0.005;

        // Update painted brushstroke ribbons.
        const m = place.elements;
        drawStandStrokes(t, localPalm, localChest, (p, broad, heat, flat) => {
          if (count >= MOST_STROKES) return;
          points.forEach((field, i) => {
            const [px, py, pz] = [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
            field.setXYZ(count, m[0]! * px + m[8]! * pz + m[12]!, py, m[2]! * px + m[10]! * pz + m[14]!);
          });
          loose.data.soul!.setXYZW(count, broad, heat, Number(flat), (count * 3.7) % 61);
          count++;
        }, upgraded);

        // Update swirling golden star-motes.
        drawStandSparks(t, localPalm, localChest, (sx, sy, sz, big, heat, turn) => {
          if (few >= MOST_STARS) return;
          sparks.data.at!.setXYZW(few, m[0]! * sx + m[8]! * sz + m[12]!, sy, m[2]! * sx + m[10]! * sz + m[14]!, big);
          sparks.data.soul!.setXY(few++, heat, turn);
        }, upgraded);

        pulse.show(pulseAt(t));
      } else {
        domeMesh.visible = false;
        sunburstMesh.visible = false;
        pulse.show(0);
      }

      // The flames leap up with the burst, twice as high as they burn afterwards.
      if (activeSanctuary) {
        const { x, z, t, lasts, radius } = activeSanctuary;
        const left = 1 - smooth(lasts - 0.6, lasts, t);
        const grown = smooth(0.03, 0.2, t) * (1 + 0.9 * (1 - smooth(0.2, 0.85, t))) * (0.35 + 0.65 * left);
        let lit = 0;
        drawFlames(t, radius, grown, (angle, far, high, wide, seed) => {
          flames.data.at!.setXYZW(lit, x + Math.sin(angle) * far, 0.04, z + Math.cos(angle) * far, high);
          flames.data.soul!.setXYZW(lit++, wide, t, left, seed);
        });
        flames.geometry.instanceCount = lit;
        flameMesh.visible = grown > 0.02;
      } else {
        flameMesh.visible = false;
      }

      // Lingering golden sanctuary sigil ring + protective ward rim brushstrokes & motes!
      if (activeSanctuary) {
        const { x, z, t, lasts, radius } = activeSanctuary;
        const env = smooth(0, 0.22, t) * (1 - smooth(lasts - 0.55, lasts, t));
        uSanctuary.value.set(x, z, radius, env);
        uSancMood.value.set(t, env);
        sancMesh.visible = env > 0.01;
        drawSanctuaryStrokes(activeSanctuary, (p, broad, heat, flat) => {
          if (count >= MOST_STROKES) return;
          points.forEach((field, i) => {
            field.setXYZ(count, p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!);
          });
          loose.data.soul!.setXYZW(count, broad, heat, Number(flat), (count * 3.7) % 61);
          count++;
        });
        // Rising golden sanctuary ward sparks around the 5m perimeter
        for (let i = 0; i < 32 && few < MOST_STARS; i++) {
          const phase = (t * 0.55 + (i * 0.618) % 1) % 1;
          const a = (i / 32) * Math.PI * 2 + t * 0.22;
          const size = (0.045 + 0.04 * (i % 3 === 0 ? 1 : 0.4)) * Math.sin(phase * Math.PI) * env;
          if (size < 0.004) continue;
          const y = Math.max(size + 0.06, 0.18 + phase * 1.9);
          sparks.data.at!.setXYZW(few, x + Math.sin(a) * radius, y, z + Math.cos(a) * radius, size);
          sparks.data.soul!.setXY(few++, i % 4 === 0 ? -1 : 0.88, a + t * 2);
        }
      } else {
        sancMesh.visible = false;
      }

      loose.geometry.instanceCount = count;
      strokeMesh.visible = count > 0;
      sparks.geometry.instanceCount = few;
      sparkMesh.visible = few > 0;

      for (const { data } of [sunburst, loose, sparks, flames]) {
        for (const field of Object.values(data)) field.needsUpdate = true;
      }
    },
    dispose() {
      pulse.dispose();
      for (const mesh of meshes) view.scene.remove(mesh);
      for (const thing of trash) thing.dispose();
    },
  };
}
