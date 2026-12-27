import * as THREE from "three";
import { POSTS } from "../../../src/arena/place";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { REACHED, shockAt } from "./angel-light";
import { bodyAt, FALLS, held, LANDS, LASTS, LEAPS, mix, RADIUS, smooth } from "./angel-pose";

/**
 * Her light on everything around her. Whatever stands in the arena looks up its lamp light in a map seen from above, so
 * for as long as she is there that map is a copy of the arena's own with her light painted into it.
 */

export interface Glow {
  /** Round the place where she lands: strength, and at how many metres it has halved. */
  power: number;
  half: number;
  /** How high above the floor it shines from. */
  high: number;
  /** The light under the crest of the wave: strength and how far it has run. */
  crest: number;
  far: number;
  /** The light she sheds while she flies: strength. */
  flies: number;
  /** 1 is cream, 0 is ember. */
  heat: number;
}
export function glowAt(t: number): Glow {
  const since = t - LANDS;
  const struck = since >= 0;
  // The light comes down before her, is all there when she strikes, and stays on the stones for a while.
  const before = 0.8 * smooth(0.06, 0.3, t) + 0.8 * smooth(0.5, LANDS, t);
  const blow = 5.4 * (1 - smooth(0, 0.62, since) ** 0.6) + 1.25 * (1 - smooth(0.4, 1.35, since)) + 0.8;
  const goes = 1 - smooth(LEAPS + 0.25, LASTS - 0.04, t);
  return {
    power: (struck ? blow : before) * goes + 0.5 * smooth(LEAPS + 0.2, LEAPS + 0.5, t) * goes,
    half: struck ? mix(2.3, 3.3, smooth(0, 0.16, since)) : 1.5,
    high: struck ? mix(1.1, 2.4, smooth(0.3, 1.1, since)) : 2.6,
    crest: struck ? 2.8 * smooth(0, 0.06, since) * (1 - smooth(REACHED - LANDS - 0.06, REACHED - LANDS + 0.3, since)) : 0,
    far: shockAt(t),
    flies: struck ? 0 : 1.5 * smooth(FALLS, FALLS + 0.3, t),
    heat: struck ? 1 - smooth(0.1, 1.5, since) : 0.8,
  };
}

/** Beyond this none of it arrives. */
const REACH = 10.4;
const { toHalfFloat, fromHalfFloat } = THREE.DataUtils;

export interface Lights {
  /** `x`, `z` and `turn` are her place and the way she faces; null puts the arena's own light back. */
  show(t: number | null, x?: number, z?: number, turn?: { x: number; y: number }): void;
  dispose(): void;
}

export function createLights({ shared }: TownView): Lights {
  const [lamp, toward] = [shared.tLamp!, shared.tLampDir!];
  const [ownLamp, ownToward] = [lamp.value, toward.value] as [THREE.DataTexture, THREE.DataTexture];
  const { width, height } = ownLamp.image;
  const { x: x0, y: z0, z: perX, w: perZ } = shared.uField!.value as THREE.Vector4;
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
  /** The cells she lights, and how much of her light the posts let through to each. */
  let [i0, i1, j0, j1] = [0, 0, 0, 0];
  let open = new Float32Array(0);

  const place = (x: number, z: number): void => {
    [atX, atZ] = [x, z];
    const cell = (v: number, from: number, size: number, most: number): number => Math.max(0, Math.min(most - 1, Math.floor((v - from) / size)));
    [i0, i1] = [cell(x - REACH, x0, cellX, width), cell(x + REACH, x0, cellX, width)];
    [j0, j1] = [cell(z - REACH, z0, cellZ, height), cell(z + REACH, z0, cellZ, height)];
    open = new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1)).fill(1);
    let n = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++, n++) {
      const [dx, dz] = [x0 + (i + 0.5) * cellX - x, z0 + (j + 0.5) * cellZ - z];
      const far = Math.hypot(dx, dz) || 1;
      for (const post of POSTS) {
        const [px, pz] = [post.x - x, post.z - z];
        const along = (px * dx + pz * dz) / far;
        // Right in front of a post, or on it, there is no shadow of it.
        if (along < post.r + 0.3 || far < along + post.r * 0.6) continue;
        const beside = Math.abs(px * dz - pz * dx) / far;
        const edge = 0.12 + 0.1 * (far - along);
        const dark = (1 - smooth(post.r - edge, post.r + edge, beside)) * (1 - smooth(post.h * 1.5, post.h * 3.5, far - along));
        open[n]! *= 1 - 0.88 * dark;
      }
    }
  };
  /** Not yet with the graphics card as a whole, or wiped since: then all of it goes over, and otherwise the rows that changed. */
  const whole = new Set([light, ways]);
  for (const texture of [light, ways]) texture.onUpdate = () => void whole.delete(texture);
  const send = (texture: THREE.DataTexture): void => {
    texture.clearUpdateRanges();
    if (!whole.has(texture)) for (let j = j0; j <= j1; j++) texture.addUpdateRange((j * width + i0) * 4, (i1 - i0 + 1) * 4);
    texture.needsUpdate = true;
  };
  const off = (): void => {
    if (!on) return;
    on = false;
    [lamp.value, toward.value] = [ownLamp, ownToward];
    // What she painted is wiped, so that the next time begins with the arena's own light.
    for (let j = j0; j <= j1; j++) {
      const [from, to] = [(j * width + i0) * 4, (j * width + i1 + 1) * 4];
      for (let at = from; at < to; at++) [lit[at], led[at]] = [plain[at]!, straight[at]!];
    }
    whole.add(light).add(ways);
  };

  return {
    show(t, x = 0, z = 0, turn = { x: 1, y: 0 }) {
      if (t === null) return off();
      if (on && (x !== atX || z !== atZ)) off();
      if (!on) {
        place(x, z);
        on = true;
        [lamp.value, toward.value] = [light, ways];
      }
      const { power, half, high, crest, far, flies, heat } = glowAt(t);
      const [hx, , hz] = flies > 0 ? bodyAt(t).chest : [0, 0, 0];
      const [sx, sz] = [hx * turn.x + hz * turn.y, hz * turn.x - hx * turn.y];
      const [green, blue] = [mix(0.36, 0.49, heat), mix(0.01, 0.05, heat)];
      const near = 1 / (half * half);
      let n = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++, n++) {
        const at = (j * width + i) * 4;
        const [dx, dz] = [x0 + (i + 0.5) * cellX - x, z0 + (j + 0.5) * cellZ - z];
        const d2 = dx * dx + dz * dz;
        const edge = Math.max(0, 1 - d2 / (REACH * REACH));
        let mine = (power * edge * edge * open[n]!) / (1 + d2 * near);
        const d = Math.sqrt(d2);
        // The crest shines down on the floor before it and behind it.
        if (crest > 0 && d < RADIUS + 3) mine += crest * Math.exp(-(((d - far) / 0.75) ** 2)) * (0.55 + 0.45 * open[n]!);
        if (flies > 0) mine += (flies * edge) / (1 + ((dx - sx) ** 2 + (dz - sz) ** 2) * 0.12);
        const base = (fromHalfFloat(plain[at]!) + fromHalfFloat(plain[at + 1]!) + fromHalfFloat(plain[at + 2]!)) * 1.6;
        const share = mine / (mine + base + 1e-4);
        const add = mine * 0.25;
        lit[at] = toHalfFloat(fromHalfFloat(plain[at]!) + add);
        lit[at + 1] = toHalfFloat(fromHalfFloat(plain[at + 1]!) + add * green);
        // Gold on these stones only reads as gold when the blue of the lamps gives way.
        lit[at + 2] = toHalfFloat(fromHalfFloat(plain[at + 2]!) * (1 - 0.8 * share) + add * blue);
        lit[at + 3] = toHalfFloat(mix(fromHalfFloat(plain[at + 3]!), high / 8, share));
        led[at] = toHalfFloat(mix(fromHalfFloat(straight[at]!), held(-dx / 24 + 0.5), share));
        led[at + 1] = toHalfFloat(mix(fromHalfFloat(straight[at + 1]!), held(-dz / 24 + 0.5), share));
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
