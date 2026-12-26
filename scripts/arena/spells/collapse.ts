import * as THREE from "three";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { createCollapseLights, createCollapsePulse } from "./collapse-glow";
import { coreAt, LASTS, PULLS, smooth, supernovaWaveAt, vortexAt, WAVE_LAG, waveAt } from "./collapse-pose";
import {
  ACCRETION_FRAGMENT,
  ACCRETION_VERTEX,
  CORE_FRAGMENT,
  CORE_VERTEX,
  DISC_FRAGMENT,
  DISC_VERTEX,
  SHARD_FRAGMENT,
  SHARD_VERTEX,
  SHOCK_FRAGMENT,
  SHOCK_VERTEX,
  STROKE_FRAGMENT,
  STROKE_VERTEX,
  VORTEX_FRAGMENT,
  VORTEX_VERTEX,
} from "./collapse-shaders";
import { createCanvas, DISC, paintCollapse, SHARD_STRIDE, SIZE } from "./collapse-strokes";
import type { SpellView } from "./spell";

export { COLLAPSE_SPEC } from "./collapse-pose";

/**
 * Draws Collapse (Reshape): a starlit Van Gogh gravity rift on the arena floor that
 * pulls dream-stone shards and painted ribbons inward toward a glowing singularity core
 * (0..2.2 s), pinches tight, and erupts outward in a golden-and-cobalt shock-ring and
 * upward sweeping brushstroke plumes that dissolve into star-dust by 3.2 s.
 */

function strip(long: number, across: readonly number[]): { position: THREE.BufferAttribute; index: THREE.BufferAttribute } {
  const points: number[] = [];
  const index: number[] = [];
  const wide = across.length;
  for (let i = 0; i <= long; i++) for (const v of across) points.push(i / long, v, 0);
  for (let i = 0; i < long; i++) {
    for (let j = 0; j < wide - 1; j++) {
      const at = i * wide + j;
      index.push(at, at + 1, at + wide, at + 1, at + wide + 1, at + wide);
    }
  }
  return {
    position: new THREE.BufferAttribute(new Float32Array(points), 3),
    index: new THREE.BufferAttribute(new Uint16Array(index), 1),
  };
}

function quad(): { position: THREE.BufferAttribute; index: THREE.BufferAttribute } {
  return {
    position: new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3),
    index: new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 1, 3, 2]), 1),
  };
}

/**
 * Faceted low-poly dream-stone crystal (asymmetric pentagonal bipyramid, 10 triangles).
 * Every vertex sits within radius 1.0 even at max aspect scaling (1.4x radial).
 */
export function buildShardGeometry(): {
  position: THREE.BufferAttribute;
  normal: THREE.BufferAttribute;
  index: THREE.BufferAttribute;
} {
  const sides = 5;
  const top: [number, number, number] = [0, 1.0, 0];
  const bot: [number, number, number] = [0, -0.92, 0];
  const ring: [number, number, number][] = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2 + (i % 2 ? 0.14 : -0.1);
    const r = i % 2 ? 0.52 : 0.44;
    const y = i % 2 ? 0.12 : -0.06;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const pushFace = (a: [number, number, number], b: [number, number, number], c: [number, number, number]): void => {
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
    let nx = aby * acz - abz * acy;
    let ny = abz * acx - abx * acz;
    let nz = abx * acy - aby * acx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    const base = positions.length / 3;
    positions.push(...a, ...b, ...c);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    indices.push(base, base + 1, base + 2);
  };
  for (let i = 0; i < sides; i++) {
    const p0 = ring[i]!;
    const p1 = ring[(i + 1) % sides]!;
    pushFace(top, p1, p0);
    pushFace(bot, p0, p1);
  }
  return {
    position: new THREE.BufferAttribute(new Float32Array(positions), 3),
    normal: new THREE.BufferAttribute(new Float32Array(normals), 3),
    index: new THREE.BufferAttribute(new Uint16Array(indices), 1),
  };
}

/** Indexed unit sphere (80 triangles) for the hovering singularity core. */
function buildCoreGeometry(): THREE.BufferGeometry {
  const phi = (1 + Math.sqrt(5)) / 2;
  const verts: [number, number, number][] = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map(([x, y, z]) => {
    const len = Math.hypot(x!, y!, z!);
    return [x! / len, y! / len, z! / len];
  });
  let faces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  // One subdivision step: 20 -> 80 crisp triangles.
  const cache = new Map<string, number>();
  const midpoint = (a: number, b: number): number => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const va = verts[a]!;
    const vb = verts[b]!;
    const mx = va[0] + vb[0], my = va[1] + vb[1], mz = va[2] + vb[2];
    const len = Math.hypot(mx, my, mz) || 1;
    const idx = verts.length;
    verts.push([mx / len, my / len, mz / len]);
    cache.set(key, idx);
    return idx;
  };
  const next: [number, number, number][] = [];
  for (const [a, b, c] of faces) {
    const ab = midpoint(a, b);
    const bc = midpoint(b, c);
    const ca = midpoint(c, a);
    next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  faces = next;
  const flat = new Float32Array(verts.flat());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(flat, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(flat.slice(), 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(faces.flat()), 1));
  return geometry;
}

/** Two-row curling shock-ring sheet (`96 * 12 * 4 = 4,608` triangles). */
const [SHOCK_ROUND, SHOCK_OVER] = [96, 12];
function buildShockSheet(): THREE.BufferGeometry {
  const points: number[] = [];
  const index: number[] = [];
  for (const row of [0, 1]) {
    for (let i = 0; i <= SHOCK_ROUND; i++) {
      for (let j = 0; j <= SHOCK_OVER; j++) {
        if (i < SHOCK_ROUND && j < SHOCK_OVER) {
          const at = points.length / 3;
          index.push(at, at + 1, at + SHOCK_OVER + 1, at + 1, at + SHOCK_OVER + 2, at + SHOCK_OVER + 1);
        }
        points.push(i / SHOCK_ROUND, j / SHOCK_OVER, row);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points), 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1));
  return geometry;
}

export function createCollapse(view: TownView, root: HTMLElement): SpellView {
  const paint = createCanvas();
  const own = {
    ...view.shared,
    uAt: { value: new THREE.Vector3() },
    uTurn: { value: new THREE.Vector2(1, 0) },
    uVortex: { value: new THREE.Vector4() },
    uVortexMood: { value: new THREE.Vector2() },
    uCore: { value: new THREE.Vector4() },
    uCoreMood: { value: new THREE.Vector3() },
    uWave: { value: new THREE.Vector4() },
    uBack: { value: new THREE.Vector4() },
    uAccretion: { value: new THREE.Vector4() },
    uUpgraded: { value: 0 },
  };

  const stand = (
    geometry: THREE.BufferGeometry,
    vertexShader: string,
    fragmentShader: string,
    side: THREE.Side = THREE.DoubleSide,
  ): THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial> => {
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader,
      fragmentShader,
      blending: THREE.NoBlending,
      side,
      uniforms: own,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    view.scene.add(mesh);
    return mesh;
  };

  const makeInstanced = (
    base: { position: THREE.BufferAttribute; index: THREE.BufferAttribute; normal?: THREE.BufferAttribute },
    data: Float32Array,
    stride: number,
    prefix: string,
  ): [THREE.InstancedBufferGeometry, THREE.InstancedInterleavedBuffer] => {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute("position", base.position);
    if (base.normal) geometry.setAttribute("normal", base.normal);
    geometry.setIndex(base.index);
    const buffer = new THREE.InstancedInterleavedBuffer(data, stride).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < stride / 4; i++) {
      geometry.setAttribute(`${prefix}${i}`, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4));
    }
    // One zeroed instance for warm-up compilation, hidden until active.
    geometry.instanceCount = 1;
    return [geometry, buffer];
  };

  const [ribbonGeo, ribbonBuf] = makeInstanced(strip(6, [-1, 1]), paint.ribbons.data, SIZE, "s");
  const [plumeGeo, plumeBuf] = makeInstanced(strip(5, [-1, 1]), paint.plumes.data, SIZE, "s");
  const [discGeo, discBuf] = makeInstanced(quad(), paint.discs.data, DISC, "d");
  const [shardGeo, shardBuf] = makeInstanced(buildShardGeometry(), paint.shards.data, SHARD_STRIDE, "sh");

  const instanced = [
    { of: paint.ribbons, stride: SIZE, geometry: ribbonGeo, buffer: ribbonBuf, mesh: stand(ribbonGeo, STROKE_VERTEX, STROKE_FRAGMENT) },
    { of: paint.plumes, stride: SIZE, geometry: plumeGeo, buffer: plumeBuf, mesh: stand(plumeGeo, STROKE_VERTEX, STROKE_FRAGMENT) },
    { of: paint.discs, stride: DISC, geometry: discGeo, buffer: discBuf, mesh: stand(discGeo, DISC_VERTEX, DISC_FRAGMENT) },
    { of: paint.shards, stride: SHARD_STRIDE, geometry: shardGeo, buffer: shardBuf, mesh: stand(shardGeo, SHARD_VERTEX, SHARD_FRAGMENT, THREE.FrontSide) },
  ] as const;

  const floorQuad = quad();
  const vortexGeo = new THREE.BufferGeometry();
  vortexGeo.setAttribute("position", floorQuad.position);
  vortexGeo.setIndex(floorQuad.index);
  const vortexMesh = stand(vortexGeo, VORTEX_VERTEX, VORTEX_FRAGMENT);

  const coreMesh = stand(buildCoreGeometry(), CORE_VERTEX, CORE_FRAGMENT, THREE.FrontSide);
  const shockMesh = stand(buildShockSheet(), SHOCK_VERTEX, SHOCK_FRAGMENT);

  const accQuad = quad();
  const accGeo = new THREE.BufferGeometry();
  accGeo.setAttribute("position", accQuad.position);
  accGeo.setIndex(accQuad.index);
  const accretionMesh = stand(accGeo, ACCRETION_VERTEX, ACCRETION_FRAGMENT);

  const allMeshes = [...instanced.map((item) => item.mesh), vortexMesh, coreMesh, shockMesh, accretionMesh];
  const lights = createCollapseLights(view);
  const pulse = createCollapsePulse(root);

  let shown = false;

  const hideAll = (): void => {
    if (!shown) {
      pulse.show(null);
      return;
    }
    for (const mesh of allMeshes) mesh.visible = false;
    lights.show(null);
    pulse.show(null);
    shown = false;
  };

  return {
    show(cast, scene) {
      const upgraded = Boolean(scene.upgraded);
      const end = scene.duration ?? (upgraded ? LASTS + 0.35 : LASTS);
      if (!cast || !Number.isFinite(cast.t) || cast.t < 0 || cast.t >= end) {
        hideAll();
        return;
      }
      shown = true;
      own.uUpgraded.value = upgraded ? 1 : 0;
      const { t, x, z, heading } = cast;
      own.uAt.value.set(x, 0, z);
      const yaw = Number.isFinite(heading) ? heading : 0;
      own.uTurn.value.set(Math.cos(yaw), Math.sin(yaw));

      paintCollapse(paint, t, upgraded);
      for (const { of, stride, geometry, buffer, mesh } of instanced) {
        geometry.instanceCount = of.count;
        buffer.clearUpdateRanges();
        if (of.count > 0) buffer.addUpdateRange(0, of.count * stride);
        buffer.needsUpdate = true;
        mesh.visible = of.count > 0;
      }

      const vortex = vortexAt(t, upgraded);
      vortexMesh.visible = vortex !== null;
      if (vortex) {
        own.uVortex.value.set(vortex.radius, vortex.spin, vortex.pull, vortex.rupture);
        own.uVortexMood.value.set(vortex.fill, vortex.heat);
      }

      const core = coreAt(t, upgraded);
      coreMesh.visible = core !== null;
      if (core) {
        own.uCore.value.set(core.y, core.radius, core.spin, core.heat);
        own.uCoreMood.value.set(core.pinch, core.flash, core.fill);
      }

      // Tilted starry accretion disk around the black-gold event horizon (Upgraded Collapse).
      if (upgraded && core && t < PULLS + 0.45) {
        const diskFill = smooth(0, 0.32, t) * (1 - smooth(PULLS + 0.05, PULLS + 0.42, t));
        const diskR = 3.9 * smooth(0, 0.35, t) * (1 - 0.16 * core.pinch);
        own.uAccretion.value.set(core.y, diskR, core.spin, diskFill);
        accretionMesh.visible = diskFill > 0.01;
      } else {
        accretionMesh.visible = false;
      }

      const wave = waveAt(t, upgraded);
      const back = upgraded ? supernovaWaveAt(t) : waveAt(t - WAVE_LAG, false);
      if (wave) own.uWave.value.set(wave.far, wave.high, wave.spent, wave.age);
      else own.uWave.value.set(0, 0, 1, 0);
      if (back) own.uBack.value.set(back.far, upgraded ? back.high : back.high * 0.72, back.spent, back.age);
      else own.uBack.value.set(0, 0, 1, 0);
      shockMesh.visible = wave !== null || back !== null;

      lights.show(t, x, z);
      pulse.show(t);
    },
    dispose() {
      hideAll();
      for (const mesh of allMeshes) {
        view.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      lights.dispose();
      pulse.dispose();
    },
  };
}
