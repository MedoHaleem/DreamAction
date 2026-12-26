import * as THREE from "three";
import { TUNE } from "../../../src/arena/fight";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { held, mix } from "./brush";
import type { Shine } from "./lights";

/**
 * Whatever stands in the arena looks up its lamp light in a map seen from above. While the Marionette is there that map is a
 * copy of the arena's own, darker under its storm, with the light of its strings painted into it. When the Guardian Angel
 * puts up a map of hers, this one steps back until she has gone.
 */
const EDGE = TUNE.floor + 0.8;
const { toHalfFloat, fromHalfFloat } = THREE.DataUtils;

export interface Glow {
  /** `dim` is how much of the lamps' light the storm takes, 0..1. */
  show(shines: readonly Shine[] | null, dim: number): void;
  dispose(): void;
}

export function createGlow({ shared }: TownView): Glow {
  const [lamp, toward] = [shared.tLamp!, shared.tLampDir!];
  const [ownLamp, ownToward] = [lamp.value, toward.value] as [THREE.DataTexture, THREE.DataTexture];
  const { width, height } = ownLamp.image;
  const { x: x0, y: z0, z: perX, w: perZ } = shared.uField!.value as THREE.Vector4;
  const [cellX, cellZ] = [1 / perX / width, 1 / perZ / height];
  const copy = (from: THREE.DataTexture): [THREE.DataTexture, Uint16Array, Float32Array] => {
    const packed = (from.image.data as unknown as Uint16Array).slice();
    const texture = new THREE.DataTexture(packed, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return [texture, packed, Float32Array.from(packed, fromHalfFloat)];
  };
  const [light, lit, plain] = copy(ownLamp);
  const [ways, led, straight] = copy(ownToward);
  const cell = (v: number, from: number, size: number, most: number): number => Math.max(0, Math.min(most - 1, Math.floor((v - from) / size)));
  const [i0, i1, j0, j1] = [cell(-EDGE, x0, cellX, width), cell(EDGE, x0, cellX, width), cell(-EDGE, z0, cellZ, height), cell(EDGE, z0, cellZ, height)];
  /** What is not yet with the graphics card goes over as a whole, and then only the rows of the arena. */
  const whole = new Set([light, ways]);
  for (const texture of [light, ways]) texture.onUpdate = () => void whole.delete(texture);
  const send = (texture: THREE.DataTexture): void => {
    texture.clearUpdateRanges();
    if (!whole.has(texture)) for (let j = j0; j <= j1; j++) texture.addUpdateRange((j * width + i0) * 4, (i1 - i0 + 1) * 4);
    texture.needsUpdate = true;
  };
  let still = -1;
  let rest = false;
  return {
    show(shines, dim) {
      const mine = lamp.value === light;
      if (!shines) {
        if (mine) [lamp.value, toward.value] = [ownLamp, ownToward];
        return;
      }
      if (!mine && lamp.value !== ownLamp) return;
      const list = shines.filter(({ power }) => Math.abs(power) > 0.004);
      const before = still;
      // Nothing shines and the storm stands still: the map is as it should be.
      still = list.length ? -1 : Math.round(dim * 100);
      if (!mine) [lamp.value, toward.value] = [light, ways];
      if (still >= 0 && before === still) return;
      // While something shines, every other picture will do.
      rest = still < 0 && before < 0 && !rest;
      if (rest) return;
      const rays = list.map(({ x, z, x2, z2, power, half, color }) => {
        const [dx, dz] = [x2 - x, z2 - z];
        return { x, z, dx, dz, per: 1 / Math.max(1e-6, dx * dx + dz * dz), power, near: 1 / (half * half), out: 1 / (half * 4 + 0.6) ** 2, color };
      });
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const at = (j * width + i) * 4;
        const [px, pz] = [x0 + (i + 0.5) * cellX, z0 + (j + 0.5) * cellZ];
        let [red, green, blue, all, eats, wx, wz] = [0, 0, 0, 0, 0, 0, 0];
        for (const { x, z, dx, dz, per, power, near, out, color } of rays) {
          const k = held(((px - x) * dx + (pz - z) * dz) * per);
          const [fx, fz] = [x + dx * k - px, z + dz * k - pz];
          const d2 = fx * fx + fz * fz;
          const edge = 1 - d2 * out;
          if (edge <= 0) continue;
          const much = (Math.abs(power) * edge * edge) / (1 + d2 * near);
          if (power < 0) {
            eats = Math.max(eats, much);
            continue;
          }
          red += much * color[0];
          green += much * color[1];
          blue += much * color[2];
          all += much;
          wx += fx * much;
          wz += fz * much;
        }
        const stays = (1 - dim) * (1 - eats);
        const base = (plain[at]! + plain[at + 1]! + plain[at + 2]!) * stays;
        const share = all / (all + base + 1e-4);
        // Under the storm the lamps burn violet, and where its strings shine their blue gives way.
        lit[at] = toHalfFloat(plain[at]! * stays + red);
        lit[at + 1] = toHalfFloat(plain[at + 1]! * stays * (1 - 0.35 * dim) * (1 - 0.6 * share) + green);
        lit[at + 2] = toHalfFloat(plain[at + 2]! * stays * (1 + 1.6 * dim) * (1 - 0.7 * share) + blue);
        lit[at + 3] = toHalfFloat(mix(plain[at + 3]!, 0.16, share));
        led[at] = toHalfFloat(mix(straight[at]!, all > 0 ? held(wx / all / 24 + 0.5) : 0.5, share));
        led[at + 1] = toHalfFloat(mix(straight[at + 1]!, all > 0 ? held(wz / all / 24 + 0.5) : 0.5, share));
      }
      send(light);
      send(ways);
    },
    dispose() {
      if (lamp.value === light) [lamp.value, toward.value] = [ownLamp, ownToward];
      light.dispose();
      ways.dispose();
    },
  };
}
