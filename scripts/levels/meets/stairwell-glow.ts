import * as THREE from "three";
import { HOUR, meeting } from "../../../src/levels/meets/stairwell";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { blows, held, mix, smooth, track } from "./camera";
import { byBell, CUT, FLOOR, LARGE, lipAt } from "./stairwell-fall";
import { ringAt } from "./stairwell-strokes";

/** Down the shaft the fire at its foot shines up at the bell; and from the blow to the hour all lamps of the tower are out, and what is broken is the only light: it comes up out of the glass. */

/** His coat is blue: only a pale light lifts it out of the dark. */
const [WHITE, GOLD, EMBER, COLD] = ["#fff0d8", "#ff9f3e", "#ff5e20", "#b4ccff"].map((color) => new THREE.Color(...hex(color))) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
const falls = (t: number): boolean => t >= CUT.ride && t < CUT.shade;
/** Whether the lamps are out. They all come back with the hour that it strikes. */
const isOut = (t: number): boolean => falls(t) || (t >= CUT.blow && t < HOUR.peals);
/** From which height upwards its light is laid: as it falls it goes down with it. */
const footAt = (t: number): number => (falls(t) ? lipAt(t) - 0.4 : FLOOR);

/** How much light the broken glass gives: it sinks to a glow in the cracks, and the fists strike it up again. */
export const glowAt = (t: number): number =>
  falls(t) ? mix(0.7, 1.2, smooth(CUT.ride, CUT.shade, t))
  : t < HOUR.lands ? 0.55
  : t < CUT.still ? mix(0.95, 2.1, Math.exp(-(t - HOUR.lands) * 5))
  : t < CUT.wakes ? track(t, [CUT.still, 0.6], [HOUR.fist - 0.5, 0.2], [HOUR.fist + 0.5, 0.6], [HOUR.stands, 1.35]) + blows(t, [[HOUR.fist, 1.3], [HOUR.fist + 0.42, 0.8]], 4.5)
  // Its own crack takes the light over.
  : track(t, [CUT.wakes, 0.75], [HOUR.cracks, 0.3], [HOUR.kindles, 0.22], [HOUR.kindles + 0.2, 0.6], [HOUR.peals, 0.5]);
/** From white over gold to ember, 0..2. */
const burnt = (t: number): number => (t < HOUR.lands ? 1 : t < CUT.still ? track(t, [HOUR.lands + 0.05, 0], [HOUR.lands + 0.9, 1]) : track(t, [CUT.still, 1.1], [HOUR.fist - 0.4, 1.8]) * (1 - 0.65 * Math.max(blows(t, [[HOUR.fist, 1]], 2), smooth(HOUR.fist + 0.4, HOUR.stands, t))));

const [WIDE, CELL] = [36, 0.92];
/** Its light is laid in thin storeys, so that it sinks quickly with the height: the bell is dark over a burning lip. */
const [EACH, STOREYS] = [0.45, 13];
/** Lamplight for the foot of the tower alone, a map as `bakeField` makes it; its colours are worked out for every picture. */
export function createGlow({ shared }: TownView): { show(t: number): void; hide(): void } {
  const floor = WIDE * WIDE;
  const cells = floor * STOREYS;
  const from = -WIDE * CELL * 0.5;
  const [radii, low, high, struck, his, under, beneath] = [0, 1, 2, 3, 4, 5, 6].map(() => new Float32Array(cells)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
  const [fx, , fz] = byBell(0.7 * LARGE, 2 * LARGE, 0);
  const [light, toward] = [0, 1].map(() => {
    const made = new THREE.DataTexture(new Uint16Array(cells * 4), WIDE, WIDE * STOREYS, THREE.RGBAFormat, THREE.HalfFloatType);
    made.minFilter = made.magFilter = THREE.LinearFilter;
    return made;
  }) as [THREE.DataTexture, THREE.DataTexture];
  const [half, colors, ways] = [THREE.DataUtils.toHalfFloat, light.image.data as unknown as Uint16Array, toward.image.data as unknown as Uint16Array];
  for (let k = 0; k < cells; k++) {
    const own = k % floor;
    const [x, z, y] = [from + ((own % WIDE) + 0.5) * CELL, from + (Math.floor(own / WIDE) + 0.5) * CELL, Math.floor(k / floor) * EACH];
    const r = Math.hypot(x, z) || 0.01;
    radii[k] = r;
    // As far as the cracks run; hardly any of it comes to the walls, and what stands close to it stands before it.
    const share = (1 - 0.93 * smooth(7.5, 12.5, r)) * (1 - 0.6 * smooth(2.9, 3.4, r) * (1 - smooth(4.4, 5.6, r)));
    low[k] = share * (0.05 + mix(9, 1.3, smooth(3, 7, r)) * Math.exp(-y / mix(0.42, 1.5, smooth(4, 7, r))));
    high[k] = share * (0.25 + 0.75 * Math.exp(-y / 2.6));
    under[k] = (1 - 0.94 * smooth(2.7, 3.6, r)) * 9 * Math.exp(-y / 0.8);
    struck[k] = Math.exp(-((x - fx) ** 2 + (z - fz) ** 2) / 5 - y / 0.4);
    his[k] = Math.exp(-((x - meeting.hero.x) ** 2 + (z - meeting.hero.z) ** 2) / 1.6 - y / 2.4);
    // The bell stands in the middle of it and has it all around; everybody else has it before him.
    const out = mix(1.3, -Math.min(4, r * 0.5), smooth(2.3, 3.1, r));
    ways[k * 4] = half(held(((x / r) * out) / 24 + 0.5));
    ways[k * 4 + 1] = half(held(((z / r) * out) / 24 + 0.5));
    ways[k * 4 + 2] = ways[k * 4 + 3] = half(1);
    beneath[k] = y - mix(1.4, 0.6, smooth(2.5, 5, r));
  }
  toward.needsUpdate = true;
  const tint = new THREE.Color();
  const lay = (t: number): void => {
    const [much, k] = [glowAt(t), burnt(t)];
    tint.copy(k < 1 ? WHITE : GOLD).lerp(k < 1 ? GOLD : EMBER, k < 1 ? k : Math.min(1, k - 1));
    // The ring of sound shines on whatever it goes through.
    const [ring, rings] = [ringAt(t), t < HOUR.lands ? 0 : 1.5 * (1 - smooth(HOUR.meets + 0.2, CUT.still, t))];
    const hit = blows(t, [[HOUR.fist, 0.35]], 4);
    // At the blow he is black before the light; afterwards the cracks that have run up to his boots light him.
    const [black, him] = [t < HOUR.lands ? 0 : 0.97 * Math.exp(-Math.max(0, t - CUT.star + 0.04) * 30), t < CUT.star || t >= CUT.wakes ? 0 : t < CUT.wave ? 4.2 : t < CUT.still ? 0.4 : 1.9];
    const [near, foot] = [falls(t) ? under : t < CUT.wakes ? low : high, footAt(t)];
    for (let i = 0; i < cells; i++) {
      const r = radii[i]!;
      const own = near[i]! * much * (r > 5 ? 1 - black : 1) + struck[i]! * hit;
      const cold = his[i]! * him + (rings > 0 ? rings * (r > 5 ? 1 - black : 1) * Math.exp(-((r - ring) ** 2) * 1.1) : 0);
      colors[i * 4 + 3] = half((foot + beneath[i]!) / 8);
      colors[i * 4] = half((tint.r * own + COLD.r * cold) / 4);
      colors[i * 4 + 1] = half((tint.g * own + COLD.g * cold) / 4);
      colors[i * 4 + 2] = half((tint.b * own + COLD.b * cold) / 4);
    }
    light.needsUpdate = true;
  };
  const [field, storey] = [new THREE.Vector4(from, from, 1 / (WIDE * CELL), 1 / (WIDE * CELL)), new THREE.Vector4(FLOOR, EACH, STOREYS, 0)];
  const [uField, uStorey] = [shared.uField!.value as THREE.Vector4, shared.uStorey!.value as THREE.Vector4];
  let was: { lamp: unknown; toward: unknown; field: THREE.Vector4; storey: THREE.Vector4 } | null = null;
  const hide = (): void => {
    if (!was) return;
    shared.tLamp!.value = was.lamp;
    shared.tLampDir!.value = was.toward;
    uField.copy(was.field);
    uStorey.copy(was.storey);
    was = null;
  };
  return {
    show(t) {
      if (!isOut(t)) return hide();
      was ??= { lamp: shared.tLamp!.value, toward: shared.tLampDir!.value, field: uField.clone(), storey: uStorey.clone() };
      lay(t);
      shared.tLamp!.value = light;
      shared.tLampDir!.value = toward;
      uField.copy(field);
      uStorey.copy(storey).setX(footAt(t));
    },
    hide,
  };
}
