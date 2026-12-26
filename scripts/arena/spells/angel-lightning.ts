import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { LIGHT, NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { held, LANDS, LASTS, odd, smooth } from "./angel-pose";

/**
 * Chain Lightning Rays for Upgraded Guardian Angel ("Seraph of the Tempest").
 * Every bolt is a thin white-gold zigzag that leaps through the air, with loose dabs of cobalt and cyan beside its
 * legs, forks that thin out to nothing, and a broken ring of strokes on the floor under everyone it strikes.
 */

export interface ChainArc {
  from: V3;
  to: V3;
  hop: number;
}

/** Floats per lightning segment instance: (ax, ay, az, width), (bx, by, bz, energy), (mode, seed, push, taper). */
const STRIDE = 12;
const MAX_SEGMENTS = 1800;

const BOLT_VERTEX = /* glsl */ `
precision highp float;precision highp int;
in vec2 corner;
in vec4 l0,l1,l2;
uniform mat4 uVP;uniform vec3 uEye;
out vec2 vQ;out vec3 vP;flat out vec4 vMeta;
void main(){
  vec3 a=l0.xyz,b=l1.xyz;
  float w=l0.w,energy=l1.w,mode=l2.x,seed=l2.y,push=l2.z,taper=l2.w;
  vec3 dir=b-a;
  float len=length(dir);
  vec3 t=len>1e-5?dir/len:vec3(0.,1.,0.);
  // Extend ends slightly so adjacent jagged segments knit cleanly at corners.
  float ext=mode<.5?min(w*.5,len*.2):0.;
  vec3 p=mix(a-t*ext,b+t*ext,corner.x);
  vec3 V=uEye-p;
  float dist=length(V);
  vec3 vDir=dist>1e-5?V/dist:vec3(0.,0.,1.);
  vec3 side=cross(vDir,t);
  float sLen=length(side);
  side=sLen>1e-5?side/sLen:vec3(1.,0.,0.);
  float width=max(w*mix(1.,taper,corner.x),dist*.0012*step(.003,w))*smoothstep(.4,2.6,dist);
  p+=side*corner.y*width+vDir*push;
  p.y=max(.04,p.y);
  vP=p;
  vQ=vec2(corner.x,corner.y);
  vMeta=vec4(energy,mode,seed,len/max(width,.005));
  gl_Position=energy>.01?uVP*vec4(p,1.):vec4(2.,2.,2.,1.);
}
`;

const BOLT_FRAGMENT = /* glsl */ `
precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${LIGHT}
in vec2 vQ;in vec3 vP;flat in vec4 vMeta;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){
  float energy=vMeta.x,mode=vMeta.y,seed=vMeta.z,aspect=clamp(vMeta.w,1.,12.);
  float u=vQ.x,v=abs(vQ.y);
  float hair=vn(vec2(u*aspect*.7+seed*13.,vQ.y*5.5+seed*7.));
  float bristle=vn(vec2(u*aspect*2.4+seed*9.,vQ.y*3.+seed*3.));
  vec3 c;float edge;
  if(mode<.5){
    // The bolt itself: white in its middle, and gold where it meets the night.
    edge=v+(bristle-.5)*.35;
    if(edge>.92)discard;
    c=mix(vec3(2.5,1.42,.20),vec3(2.9,2.6,1.7),smoothstep(.75,.25,edge));
  }else{
    // A dab beside it (1), a fork (2) or a stroke on the floor (3): each a brush put down and lifted again.
    float body=mode>1.5&&mode<2.5?1.:pow(max(4.*u*(1.-u),0.),.55);
    edge=v/max(body,.02)+(hair-.5)*.75+(bristle-.5)*.35;
    if(edge>.86)discard;
    float pick=h1(vec2(seed*3.7,seed));
    c=mode<1.5?mix(vec3(.05,.20,1.25),vec3(.30,1.15,2.10),clamp(pick*.75+hair*.5-.1,0.,1.))
      :mode<2.5?mix(vec3(.55,1.45,2.2),vec3(2.7,2.4,1.6),smoothstep(.8,.2,edge))
      :mix(vec3(1.9,.85,.10),vec3(2.7,2.1,.75),clamp(pick*.6+hair*.5,0.,1.));
    c*=.70+.60*hair;
  }
  c*=mix(.65,1.25,clamp(energy,0.,1.));
  vec3 N=normalize(uEye-vP);
  float high=(.35+.60*hair)*(1.-smoothstep(.45,.9,edge));
  o0=vec4(squash(distant(max(c,0.),vP)),1.);
  o1=vec4(octE(N),1.,high);
}
`;

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** Builds fallback dramatic storm-chain arcs radiating OUTSIDE the 6.5 m slam radius for standalone previews. */
function fallbackStormChains(x: number, z: number, heading: number): ChainArc[] {
  const origin: V3 = [x, 0.55, z];
  const arcs: ChainArc[] = [];
  const targets: V3[] = [];
  const count = 6;
  for (let i = 0; i < count; i++) {
    // Spread across the arena outside the 6.5 m slam circle, biasing forward/sides so player sees them clearly.
    const a = heading + ((i - 2.5) / 3.1) * Math.PI * 0.85 + (i % 2 ? 0.14 : -0.14);
    const r = 8.4 + (i % 3) * 1.45;
    const tx = x + Math.sin(a) * r;
    const tz = z + Math.cos(a) * r;
    const ty = 1.05 + (i % 2) * 0.3;
    const target: V3 = [tx, ty, tz];
    targets.push(target);
    if (i < 4) {
      arcs.push({ from: origin, to: target, hop: 0 });
    } else {
      // Secondary foe-to-foe chain hops!
      arcs.push({ from: targets[i - 2]!, to: target, hop: 1 });
    }
  }
  // One dramatic extra chain hop linking two struck outer points.
  if (targets.length >= 4) {
    arcs.push({ from: targets[1]!, to: targets[2]!, hop: 1 });
    arcs.push({ from: targets[2]!, to: targets[5]!, hop: 2 });
  }
  return arcs;
}

export interface AngelLightning {
  show(
    t: number,
    x: number,
    z: number,
    heading: number,
    upgraded: boolean,
    chains?: readonly ChainArc[],
  ): void;
  dispose(): void;
}

export function createAngelLightning(view: TownView): AngelLightning {
  const data = new Float32Array(MAX_SEGMENTS * STRIDE);
  const corners = new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]);
  const index = new Uint16Array([0, 1, 2, 1, 3, 2]);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("corner", new THREE.BufferAttribute(corners, 2));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const buffer = new THREE.InstancedInterleavedBuffer(data, STRIDE).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("l0", new THREE.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute("l1", new THREE.InterleavedBufferAttribute(buffer, 4, 4));
  geometry.setAttribute("l2", new THREE.InterleavedBufferAttribute(buffer, 4, 8));
  geometry.instanceCount = 1;

  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: BOLT_VERTEX,
    fragmentShader: BOLT_FRAGMENT,
    blending: THREE.NoBlending,
    side: THREE.DoubleSide,
    uniforms: { ...view.shared },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  view.scene.add(mesh);

  let count = 0;
  const pushSeg = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    width: number, energy: number, mode: number, seed: number, push = 0, taper = 1,
  ): void => {
    if (count >= MAX_SEGMENTS || width < 0.002 || energy <= 0.01) return;
    let i = count++ * STRIDE;
    data[i++] = ax; data[i++] = Math.max(0.05, ay); data[i++] = az; data[i++] = width;
    data[i++] = bx; data[i++] = Math.max(0.05, by); data[i++] = bz; data[i++] = energy;
    data[i++] = mode; data[i++] = seed; data[i++] = push; data[i] = taper;
  };

  /**
   * A bolt from one point to another. It is broken in the middle again and again, each time by about half as much,
   * which gives the long straight legs and hard corners of real lightning.
   */
  const emitBolt = (
    from: V3,
    to: V3,
    energy: number,
    widthScale: number,
    seedBase: number,
    tick: number,
    isFork = false,
  ): void => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.08) return;

    // Build orthonormal transverse basis (rx,ry,rz) and (ux,uy,uz) around bolt direction.
    const tx = dx / dist, ty = dy / dist, tz = dz / dist;
    let rx = -tz, ry = 0, rz = tx;
    const rLen = Math.hypot(rx, ry, rz);
    if (rLen > 1e-4) {
      rx /= rLen; rz /= rLen;
    } else {
      rx = 1; ry = 0; rz = 0;
    }
    // Upwards, as seen from the bolt.
    const ux = tz * ry - ty * rz;
    const uy = tx * rz - tz * rx;
    const uz = ty * rx - tx * ry;

    const arch = isFork ? 0 : Math.min(1.1, 0.2 + dist * 0.06);
    let pts: V3[] = [from, to];
    let throwBy = dist * (isFork ? 0.2 : 0.18);
    for (let round = 0; round < (isFork ? 2 : 4); round++) {
      const next: V3[] = [pts[0]!];
      for (let s = 1; s < pts.length; s++) {
        const a = pts[s - 1]!;
        const b = pts[s]!;
        const key = seedBase * 31 + round * 101 + s * 7;
        // Never by next to nothing: a leg that stays straight reads as a pipe.
        const cast = odd(key, tick) - 0.5;
        const offR = throwBy * (Math.sign(cast) * 0.35 + cast * 1.5);
        const offU = throwBy * (odd(key + 3, tick + 1) - 0.5) * 1.3 + (round === 0 ? arch : 0);
        const k = 0.5 + (odd(key + 5, tick + 2) - 0.5) * 0.3;
        next.push(
          [
            lerp(a[0], b[0], k) + rx * offR + ux * offU,
            Math.max(0.12, lerp(a[1], b[1], k) + ry * offR + uy * offU),
            lerp(a[2], b[2], k) + rz * offR + uz * offU,
          ],
          b,
        );
      }
      pts = next;
      throwBy *= 0.52;
    }
    const steps = pts.length - 1;
    const coreW = 0.05 * widthScale;

    for (let s = 0; s < steps; s++) {
      const a = pts[s]!;
      const b = pts[s + 1]!;
      const seed = seedBase + s * 0.37 + tick * 0.11;
      if (isFork) {
        const thick = coreW * 0.8 * (1 - s / steps);
        pushSeg(a[0], a[1], a[2], b[0], b[1], b[2], thick, energy * 1.1, 2, seed, 0.02, 1 - 1 / (steps - s + 0.02));
        continue;
      }
      pushSeg(a[0], a[1], a[2], b[0], b[1], b[2], coreW * (1.15 - 0.45 * (s / steps)), energy * 1.15, 0, seed + 0.5, 0.025);
      // The dabs lie beside the leg, now on this side of it and now on that, and shoot past its corner.
      for (let d = 0; d < 2; d++) {
        const away = (d ? -1 : 1) * (0.05 + 0.09 * odd(seedBase + s * 3 + d, tick)) * widthScale;
        const lift = (odd(seedBase + s * 5 + d, tick) - 0.5) * 0.14 * widthScale;
        const start = -0.25 + 0.4 * odd(seedBase + s * 11 + d, tick);
        const end = 0.95 + 0.45 * odd(seedBase + s * 13 + d, tick);
        const ox = rx * away + ux * lift;
        const oy = ry * away + uy * lift;
        const oz = rz * away + uz * lift;
        pushSeg(
          lerp(a[0], b[0], start) + ox, lerp(a[1], b[1], start) + oy, lerp(a[2], b[2], start) + oz,
          lerp(a[0], b[0], end) + ox, lerp(a[1], b[1], end) + oy, lerp(a[2], b[2], end) + oz,
          (0.05 + 0.04 * odd(seedBase + s * 17 + d, tick)) * widthScale, energy * 0.95, 1, seed + d * 0.7, -0.06,
        );
      }
    }

    // Spawn 2..3 branching side-forks snapping off main bolts!
    if (!isFork) {
      const forkCount = dist > 5.5 ? 3 : 2;
      for (let f = 0; f < forkCount; f++) {
        const idx = Math.max(2, Math.min(steps - 2, Math.floor((0.25 + f * 0.24 + odd(seedBase + f, tick) * 0.12) * steps)));
        const root = pts[idx]!;
        const sideSign = f % 2 === 0 ? 1 : -1;
        const forkLen = Math.min(2.8, 0.9 + dist * 0.22) * (0.75 + 0.5 * odd(seedBase + f * 9, tick + 2));
        const forward = 0.55 + 0.35 * odd(seedBase + f * 5, tick + 4);
        const lateral = sideSign * (0.55 + 0.55 * odd(seedBase + f * 13, tick + 6));
        const upBias = (odd(seedBase + f * 17, tick + 8) - 0.35) * 0.8;
        const tip: V3 = [
          root[0] + (tx * forward + rx * lateral + ux * upBias) * forkLen,
          Math.max(0.1, root[1] + (ty * forward + ry * lateral + uy * upBias) * forkLen),
          root[2] + (tz * forward + rz * lateral + uz * upBias) * forkLen,
        ];
        emitBolt(root, tip, energy * 0.85, widthScale * 0.85, seedBase + 100 + f * 29, tick, true);
      }
    }
  };

  /** Emits sizzling electrified ground shock-rings and radial floor-sparks around a struck nightmare target (no teepee tents!). */
  const emitImpact = (at: V3, age: number, energy: number, seedBase: number, tick: number): void => {
    const expand = 1 - (1 - held(age / 0.24)) ** 2.4;
    const rOuter = 0.42 + 1.05 * expand;
    const rInner = 0.22 + 0.48 * expand;
    const segs = 16;
    const baseY = 0.1;

    // 1. Two broken rings of strokes on the floor.
    for (const [rad, wide, yOff, dir] of [[rOuter, 1, 0, 1], [rInner, 0.8, 0.04, -1.5]] as const) {
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * TAU + age * 2.2 * dir + seedBase;
        const a1 = a0 + (TAU / segs) * (1 + 0.7 * odd(seedBase + k, 1));
        const far = rad + (odd(seedBase + k + yOff * 50, 2) - 0.5) * 0.2;
        pushSeg(
          at[0] + Math.sin(a0) * far, baseY + yOff, at[2] + Math.cos(a0) * far,
          at[0] + Math.sin(a1) * far, baseY + yOff, at[2] + Math.cos(a1) * far,
          0.06 * wide * energy, energy, k % 3 === 0 ? 3 : 1, seedBase + k * 0.3, 0.02 * (k % 2),
        );
      }
    }

    // 2. 5 jagged radial ground-skimming crackle-arcs snapping outward across the stone floor from the struck target!
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + odd(seedBase + k, tick) * 0.85;
      const len = (0.85 + 0.95 * odd(seedBase + k * 7, tick)) * (0.45 + 0.55 * expand);
      const root: V3 = [at[0] + Math.sin(a) * 0.18, 0.14, at[2] + Math.cos(a) * 0.18];
      const tip: V3 = [at[0] + Math.sin(a + 0.25) * (rOuter + len), 0.12, at[2] + Math.cos(a + 0.25) * (rOuter + len)];
      emitBolt(root, tip, energy * 0.88, 0.65, seedBase + 140 + k * 19, tick, true);
    }

    // 3. Compact blazing electric impact star-flash right at the struck nightmare's chest!
    const bodyY = Math.max(0.75, at[1]);
    const flash = Math.max(0, 1 - age / 0.38) * energy;
    if (flash > 0.08) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + tick * 0.7;
        const r = (0.35 + 0.35 * odd(seedBase + k, tick)) * flash;
        pushSeg(at[0], bodyY, at[2], at[0] + Math.sin(a) * r, bodyY + Math.cos(a * 2) * r * 0.55, at[2] + Math.cos(a) * r, 0.068 * flash, flash * 1.3, 0, seedBase + 220 + k, 0.03, 0.15);
      }
    }
  };

  return {
    show(t, x, z, heading, upgraded, chains) {
      const since = t - LANDS;
      if (!upgraded || since < 0 || t >= LASTS || since > 1.25) {
        mesh.visible = false;
        return;
      }
      count = 0;
      const activeChains = chains && chains.length > 0 ? chains : fallbackStormChains(x, z, heading);
      // Re-seed jagged kinks at 18 Hz so arcs snap and dance electrically!
      const tick = Math.floor(t * 18);

      // Deduplicate struck endpoints for electrified impact rings.
      const struck: { at: V3; age: number; energy: number; seed: number }[] = [];

      for (let i = 0; i < activeChains.length; i++) {
        const arc = activeChains[i]!;
        const delay = Math.max(0, arc.hop) * 0.045;
        const age = since - delay;
        if (age < 0 || age > 1.05) continue;
        const rise = smooth(0, 0.04, age);
        const fade = 1 - smooth(0.42, 1.02, age);
        // Electric strobe flicker while fading out
        const flicker = age > 0.35 ? 0.65 + 0.35 * Math.sin(t * 68 + i * 2.9) : 1;
        const energy = rise * fade * flicker;
        if (energy <= 0.02) continue;
        // Hop 0 bolts are thickest; successive chain hops stay vivid and fierce.
        const widthScale = Math.max(0.72, 1.08 - arc.hop * 0.08) * (0.55 + 0.45 * fade);
        emitBolt(arc.from, arc.to, energy, widthScale, i * 17 + 3, tick, false);

        // Emit a lively secondary parallel storm tendril on primary hops for thick layered electricity!
        if (arc.hop <= 1 && energy > 0.25) {
          emitBolt(arc.from, arc.to, energy * 0.72, widthScale * 0.5, i * 17 + 71, tick + 3, false);
        }

        const keyMatch = struck.find((s) => Math.hypot(s.at[0] - arc.to[0], s.at[2] - arc.to[2]) < 0.35);
        if (!keyMatch) {
          struck.push({ at: arc.to, age, energy, seed: i * 23 + 11 });
        }
      }

      for (const s of struck) {
        emitImpact(s.at, s.age, s.energy, s.seed, tick);
      }

      // Also emit crackling electric storm-arcs snapping right off her slam crater!
      const craterEnergy = smooth(0, 0.03, since) * (1 - smooth(0.32, 0.85, since));
      if (craterEnergy > 0.04) {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU + heading + odd(k, tick) * 0.4;
          const rOut = 2.4 + 3.2 * odd(k + 5, tick);
          const from: V3 = [x + Math.sin(a) * 0.4, 0.35, z + Math.cos(a) * 0.4];
          const to: V3 = [x + Math.sin(a + 0.22) * rOut, 0.18 + 0.65 * odd(k + 9, tick), z + Math.cos(a + 0.22) * rOut];
          emitBolt(from, to, craterEnergy * 0.9, 0.78, 400 + k * 19, tick, true);
        }
      }

      geometry.instanceCount = count;
      if (count > 0) {
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, count * STRIDE);
        buffer.needsUpdate = true;
      }
      mesh.visible = count > 0;
    },
    dispose() {
      view.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
