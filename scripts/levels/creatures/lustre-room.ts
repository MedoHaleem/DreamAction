import * as THREE from "three";
import type { TownView } from "../../../src/ui/campaign/town/view";

/**
 * The light of the Lustres on the room about them. Everything in a level looks up its lamplight in a map seen from above, storey by
 * storey; for as long as a Lustre hangs there that map is a copy of the level's own with its candles painted into it. The arena's
 * spells lend out maps of their own now and then: while one of those is up, this one waits.
 */
export interface Candles {
  /** Where they burn. */
  x: number;
  y: number;
  z: number;
  /** The floor that they light. */
  floor: number;
  power: number;
  /** How far the walls let their light go, all the way round, from the north and by way of the east. */
  free: readonly number[];
}
/** Beyond this none of it arrives. */
export const GOES = 11;
const COLOR = [1, 0.62, 0.27] as const;
const { toHalfFloat: pack, fromHalfFloat: open } = THREE.DataUtils;
type Patch = readonly [i0: number, i1: number, j0: number, j1: number];

export function createRoomLight({ shared }: TownView): { show(all: readonly Candles[]): void } {
  const [lamp, toward] = [shared.tLamp!, shared.tLampDir!];
  const [lampBase, towardBase] = [lamp.value, toward.value] as [THREE.DataTexture, THREE.DataTexture];
  const storeys = shared.uStorey?.value as THREE.Vector4 | undefined;
  let mine: { texture: THREE.DataTexture; data: Uint16Array; base: Uint16Array; whole: boolean }[] | null = null;
  let painted: Patch[] = [];

  const copy = (from: THREE.DataTexture): { texture: THREE.DataTexture; data: Uint16Array; base: Uint16Array; whole: boolean } => {
    const base = from.image.data as unknown as Uint16Array;
    const data = base.slice();
    const texture = new THREE.DataTexture(data, from.image.width, from.image.height, THREE.RGBAFormat, THREE.HalfFloatType);
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    const one = { texture, data, base, whole: true };
    // The first time all of it goes to the graphics card, and then only the rows that have changed.
    texture.onUpdate = () => void (one.whole = false);
    return one;
  };

  return {
    show(all) {
      if (!lampBase?.image?.data || (!all.length && !painted.length)) return;
      const [light, ways] = (mine ??= [copy(lampBase), copy(towardBase)]) as [ReturnType<typeof copy>, ReturnType<typeof copy>];
      const { width, height } = lampBase.image;
      const { x: x0, y: z0, z: perX, w: perZ } = shared.uField!.value as THREE.Vector4;
      const [from, each, count] = storeys ? [storeys.x, storeys.y, storeys.z] : [0, 1000, 1];
      const deep = height / count;
      const [cellX, cellZ] = [1 / perX / width, 1 / perZ / deep];
      const stale = painted;
      for (const [i0, i1, j0, j1] of stale) for (let j = j0; j <= j1; j++) {
        const [a, b] = [(j * width + i0) * 4, (j * width + i1 + 1) * 4];
        for (const { data, base } of [light, ways]) data.set(base.subarray(a, b), a);
      }
      painted = [];
      for (const { x, y, z, floor, power, free } of all) {
        if (power < 0.01) continue;
        const storey = Math.max(0, Math.min(count - 1, Math.floor((floor + 0.3 - from) / each)));
        const cell = (v: number, start: number, size: number, most: number): number => Math.max(0, Math.min(most - 1, Math.floor((v - start) / size)));
        const [i0, i1] = [cell(x - GOES, x0, cellX, width), cell(x + GOES, x0, cellX, width)];
        const [j0, j1] = [cell(z - GOES, z0, cellZ, deep), cell(z + GOES, z0, cellZ, deep)];
        painted.push([i0, i1, j0 + storey * deep, j1 + storey * deep]);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const [dx, dz] = [x0 + (i + 0.5) * cellX - x, z0 + (j + 0.5) * cellZ - z];
          const far = Math.hypot(dx, dz);
          const edge = 1 - (far * far) / (GOES * GOES);
          if (edge <= 0) continue;
          const way = ((Math.atan2(dx, dz) / (Math.PI * 2) + 1) % 1) * free.length;
          const [one, next] = [free[Math.floor(way) % free.length]!, free[(Math.floor(way) + 1) % free.length]!];
          const wall = one + (next - one) * (way % 1);
          // Right behind a wall it is dark.
          const lets = Math.max(0, Math.min(1, (wall + 0.7 - far) / 0.7));
          const more = (power * edge * edge * lets) / (1 + far * far * 0.09);
          if (more < 0.002) continue;
          const at = ((j + storey * deep) * width + i) * 4;
          const [r, g, b, high] = [open(light.data[at]!), open(light.data[at + 1]!), open(light.data[at + 2]!), open(light.data[at + 3]!)];
          const share = more / (more + (r + g + b) * 2.2);
          light.data[at] = pack(r + (COLOR[0] * more) / 4);
          light.data[at + 1] = pack(g + (COLOR[1] * more) / 4);
          light.data[at + 2] = pack(b + (COLOR[2] * more) / 4);
          light.data[at + 3] = pack(high + (y / 8 - high) * share);
          for (const [n, d] of [[0, -dx], [1, -dz]] as const) {
            const was = open(ways.data[at + n]!);
            ways.data[at + n] = pack(was + (Math.max(0, Math.min(1, d / 24 + 0.5)) - was) * share);
          }
        }
      }
      for (const one of [light, ways]) {
        one.texture.clearUpdateRanges();
        if (!one.whole) for (const [i0, i1, j0, j1] of [...stale, ...painted]) for (let j = j0; j <= j1; j++) one.texture.addUpdateRange((j * width + i0) * 4, (i1 - i0 + 1) * 4);
        one.texture.needsUpdate = true;
      }
      const [up, back] = [lamp.value === light.texture, lamp.value === lampBase];
      if (painted.length && back) [lamp.value, toward.value] = [light.texture, ways.texture];
      if (!painted.length && up) [lamp.value, toward.value] = [lampBase, towardBase];
    },
  };
}
