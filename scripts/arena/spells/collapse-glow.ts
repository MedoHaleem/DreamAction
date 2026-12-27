import * as THREE from "three";
import { POSTS } from "../../../src/arena/place";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { held, LASTS, mix, odd, PULLS, pulseAt, RADIUS, SHOCK_REACHED, shockAt, smooth } from "./collapse-pose";

/**
 * Dynamic arena lighting and subtle screen-edge implosion pulse for Collapse.
 * Safely degrades to a no-op light controller when `view.shared` has no baked lamp textures (e.g. unit tests).
 */

export interface CollapseGlow {
  /** Central singularity light strength and half-distance in metres. */
  power: number;
  half: number;
  high: number;
  /** Outward shock-ring light strength and radius. */
  ring: number;
  far: number;
  /** 0 = cobalt-indigo pull glow, 1 = molten golden eruption. */
  gold: number;
}

export function glowAt(t: number): CollapseGlow {
  if (t < 0 || t >= LASTS) {
    return { power: 0, half: 2.2, high: 1.2, ring: 0, far: 0, gold: 0 };
  }
  if (t < PULLS) {
    const p = held(t / PULLS);
    const open = smooth(0, 0.35, t);
    const pinch = smooth(PULLS - 0.35, PULLS, t);
    return {
      power: (1.2 + 2.4 * p * p + 1.1 * pinch) * open,
      half: mix(3.2, 2.0, p),
      high: mix(0.8, 1.3, open),
      ring: 0.75 * open * (1 - 0.5 * pinch),
      far: mix(RADIUS * 0.9, 1.4, p ** 1.5),
      gold: mix(0.28, 0.88, p ** 1.4),
    };
  }
  const since = t - PULLS;
  const goes = 1 - smooth(0.35, LASTS - PULLS - 0.04, since);
  const flash = 4.8 * Math.max(0, 1 - since / 0.45) ** 1.3 + 1.2 * goes;
  const ringFade = 1 - smooth(SHOCK_REACHED - PULLS - 0.05, SHOCK_REACHED - PULLS + 0.32, since);
  return {
    power: flash * goes,
    half: mix(2.2, 3.6, smooth(0, 0.25, since)),
    high: mix(1.2, 2.4, smooth(0, 0.65, since)),
    ring: 2.6 * smooth(0, 0.05, since) * ringFade,
    far: shockAt(t),
    gold: mix(1.0, 0.35, smooth(0.08, 0.85, since)),
  };
}

const REACH = 10.6;
const { toHalfFloat, fromHalfFloat } = THREE.DataUtils;

export interface CollapseLights {
  show(t: number | null, x?: number, z?: number): void;
  dispose(): void;
}

export function createCollapseLights({ shared }: TownView): CollapseLights {
  const lamp = shared?.tLamp;
  const toward = shared?.tLampDir;
  const field = shared?.uField;
  if (!lamp?.value || !toward?.value || !field?.value) {
    return { show() {}, dispose() {} };
  }
  const [ownLamp, ownToward] = [lamp.value, toward.value] as [THREE.DataTexture, THREE.DataTexture];
  const { width, height } = ownLamp.image;
  const { x: x0, y: z0, z: perX, w: perZ } = field.value as THREE.Vector4;
  const [cellX, cellZ] = [1 / perX / width, 1 / perZ / height];
  const copy = (from: THREE.DataTexture): [THREE.DataTexture, Uint16Array, Uint16Array] => {
    const own = from.image.data as unknown as Uint16Array;
    const packed = own.slice();
    const texture = new THREE.DataTexture(packed, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return [texture, packed, own];
  };
  const [light, lit, plain] = copy(ownLamp);
  const [ways, led, straight] = copy(ownToward);
  let [on, atX, atZ] = [false, NaN, NaN];
  let [i0, i1, j0, j1] = [0, 0, 0, 0];
  let open = new Float32Array(0);

  const place = (x: number, z: number): void => {
    [atX, atZ] = [x, z];
    const cell = (v: number, from: number, size: number, most: number): number =>
      Math.max(0, Math.min(most - 1, Math.floor((v - from) / size)));
    [i0, i1] = [cell(x - REACH, x0, cellX, width), cell(x + REACH, x0, cellX, width)];
    [j0, j1] = [cell(z - REACH, z0, cellZ, height), cell(z + REACH, z0, cellZ, height)];
    open = new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1)).fill(1);
    let n = 0;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++, n++) {
        const [dx, dz] = [x0 + (i + 0.5) * cellX - x, z0 + (j + 0.5) * cellZ - z];
        const far = Math.hypot(dx, dz) || 1;
        for (const post of POSTS) {
          const [px, pz] = [post.x - x, post.z - z];
          const along = (px * dx + pz * dz) / far;
          if (along < post.r + 0.3 || far < along + post.r * 0.6) continue;
          const beside = Math.abs(px * dz - pz * dx) / far;
          const edge = 0.12 + 0.1 * (far - along);
          const dark =
            (1 - smooth(post.r - edge, post.r + edge, beside)) *
            (1 - smooth(post.h * 1.5, post.h * 3.5, far - along));
          open[n]! *= 1 - 0.85 * dark;
        }
      }
    }
  };

  const whole = new Set([light, ways]);
  for (const texture of [light, ways]) texture.onUpdate = () => void whole.delete(texture);
  const send = (texture: THREE.DataTexture): void => {
    texture.clearUpdateRanges();
    if (!whole.has(texture)) {
      for (let j = j0; j <= j1; j++) texture.addUpdateRange((j * width + i0) * 4, (i1 - i0 + 1) * 4);
    }
    texture.needsUpdate = true;
  };
  const off = (): void => {
    if (!on) return;
    on = false;
    [lamp.value, toward.value] = [ownLamp, ownToward];
    for (let j = j0; j <= j1; j++) {
      const [from, to] = [(j * width + i0) * 4, (j * width + i1 + 1) * 4];
      for (let at = from; at < to; at++) {
        [lit[at], led[at]] = [plain[at]!, straight[at]!];
      }
    }
    whole.add(light).add(ways);
  };

  return {
    show(t, x = 0, z = 0) {
      if (t === null || t < 0 || t >= LASTS) return off();
      if (on && (x !== atX || z !== atZ)) off();
      if (!on) {
        place(x, z);
        on = true;
        [lamp.value, toward.value] = [light, ways];
      }
      const { power, half, high, ring, far, gold } = glowAt(t);
      const near = 1 / (half * half);
      // Mix between Starry-Night cerulean-cobalt and molten gold.
      const [rCol, gCol, bCol] = [mix(0.24, 1.0, gold), mix(0.46, 0.58, gold), mix(0.95, 0.14, gold)];
      let n = 0;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++, n++) {
          const at = (j * width + i) * 4;
          const [dx, dz] = [x0 + (i + 0.5) * cellX - x, z0 + (j + 0.5) * cellZ - z];
          const d2 = dx * dx + dz * dz;
          const edge = Math.max(0, 1 - d2 / (REACH * REACH));
          let mine = (power * edge * edge * open[n]!) / (1 + d2 * near);
          const d = Math.sqrt(d2);
          if (ring > 0 && d < RADIUS + 2.5) {
            mine += ring * Math.exp(-(((d - far) / 0.85) ** 2)) * (0.55 + 0.45 * open[n]!);
          }
          const base = (fromHalfFloat(plain[at]!) + fromHalfFloat(plain[at + 1]!) + fromHalfFloat(plain[at + 2]!)) * 1.6;
          const share = mine / (mine + base + 1e-4);
          const add = mine * 0.24;
          lit[at] = toHalfFloat(fromHalfFloat(plain[at]!) + add * rCol);
          lit[at + 1] = toHalfFloat(fromHalfFloat(plain[at + 1]!) + add * gCol);
          lit[at + 2] = toHalfFloat(fromHalfFloat(plain[at + 2]!) * (1 - 0.55 * share * gold) + add * bCol);
          lit[at + 3] = toHalfFloat(mix(fromHalfFloat(plain[at + 3]!), high / 8, share));
          led[at] = toHalfFloat(mix(fromHalfFloat(straight[at]!), held(-dx / 24 + 0.5), share));
          led[at + 1] = toHalfFloat(mix(fromHalfFloat(straight[at + 1]!), held(-dz / 24 + 0.5), share));
        }
      }
      send(light);
      send(ways);
    },
    dispose() {
      off();
      light.dispose();
      ways.dispose();
    },
  };
}

/** Subtle painted screen-edge pulse right at the 2.2 s implosion rupture (hidden otherwise). */
export interface CollapsePulse {
  show(t: number | null): void;
  dispose(): void;
}

const EDGE_STROKES = 56;

export function createCollapsePulse(root: HTMLElement): CollapsePulse {
  const doc = root.ownerDocument ?? document;
  const layer = doc.createElement("div");
  layer.dataset.part = "collapse";
  layer.style.cssText =
    "position:fixed;inset:0;pointer-events:none;opacity:0;visibility:hidden;" +
    "background:radial-gradient(ellipse at 50% 52%,transparent 48%,rgba(36,82,181,.28) 78%,rgba(255,196,72,.54) 100%)";

  const paths = Array.from({ length: EDGE_STROKES }, (_, i) => {
    const turn = ((i + odd(i, 71)) / EDGE_STROKES) * Math.PI * 2;
    const [s, c] = [Math.sin(turn), -Math.cos(turn)];
    const r = (1 / (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** 0.25) * (0.94 + 0.1 * odd(i, 72));
    const [x, y] = [800 + s * r * 800, 450 + c * r * 450];
    const len = 55 + 85 * odd(i, 73);
    const [tx, ty] = [-c * len, s * len];
    const color = i % 3 === 0 ? "#ffd466" : i % 3 === 1 ? "#4c94db" : "#ffeaa6";
    return `<path d="M${(x - tx / 2).toFixed(0)} ${(y - ty / 2).toFixed(0)}q${(tx / 2 - s * 16).toFixed(0)} ${(ty / 2 - c * 16).toFixed(0)} ${(tx + s * 12).toFixed(0)} ${(ty + c * 12).toFixed(0)}" stroke="${color}" stroke-width="${(4 + 7 * odd(i, 74)).toFixed(0)}"/>`;
  }).join("");
  layer.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" style="width:100%;height:100%" fill="none" stroke-linecap="round" stroke-opacity=".55">${paths}</svg>`;

  root.prepend(layer);
  let last = -1;
  return {
    show(t) {
      const much = t === null ? 0 : pulseAt(t);
      if (much === last) return;
      last = much;
      layer.style.visibility = much > 0 ? "visible" : "hidden";
      layer.style.opacity = much > 0 ? much.toFixed(3) : "0";
      layer.style.transform = `scale(${(1.08 - 0.08 * much).toFixed(3)})`;
    },
    dispose() {
      layer.remove();
    },
  };
}
