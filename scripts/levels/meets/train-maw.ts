import * as THREE from "three";
import { FURNACE as T, HIMSELF } from "../../../src/levels/meets/train";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { Rig, strike } from "../../arena/creatures/rig";
import { LIGHT, odd, type Strokes } from "../../arena/midnight/scene-strokes";
import { shine } from "../places/train-brush";
import { backdrop } from "../places/train-outside";
import type { Kit } from "../things";
import { held, mix, smooth } from "./camera";
import { EMBER, ORANGE, WHITE, YELLOW } from "./train-air";
import { arriving, momentAt, placeAt } from "./train-stoker";

/** What one sees when his belly opens: not a stove, but a furnace. A shaft of rings, each deeper and hotter than the one before it, and a storm of fire that turns in it. */

/** The middle of his mouth, just before the iron, as he is modelled. */
const MOUTH = [0, 1.5, 0.875] as const;
/** From the melting rim inwards: how wide, how deep it seems to lie, and its light. */
const SHAFT = [[0.64, 0, "#c8320f", 1.2], [0.585, 0.02, "#2c0605", 0.9], [0.53, 0.12, "#5a0e08", 1], [0.46, 0.24, "#9a200c", 1.1], [0.385, 0.38, "#d84414", 1.35], [0.3, 0.53, "#ff7e24", 1.7], [0.215, 0.68, "#ffbe52", 2.2], [0.13, 0.82, "#fff2cc", 3.2]] as const;
const SIDES = 22;

/** As wide as the hole in his iron: so it is found when the door flies open, and so it is left when the door comes back. */
const FITS = 0.55;
/** 0 shut, 1 wide open and a little over. It melts the iron round the hole, and is gone when nobody can see it any more. */
const wideAt = (t: number): number =>
  t < T.roars + 0.012 ? 0 : mix(FITS, 1, smooth(T.roars, T.roars + 0.11, t) * (1 - smooth(T.roars + 0.7, T.roars + 0.86, t))) * (1 + 0.14 * Math.exp(-Math.max(0, t - T.roars - 0.1) * 7) * Math.cos((t - T.roars - 0.1) * 22) * smooth(T.roars + 0.05, T.roars + 0.1, t)) * (1 - smooth(T.roars + 1, T.roars + 1.05, t));

export function createMaw(kit: Kit): { show(s: Strokes, t: number, clock: number): void; hide(): void } {
  const rings = SHAFT.map(([r, , color, glow], n) => backdrop(kit, (b) => {
    const at = (i: number): Vec3 => {
      const a = (i / SIDES) * Math.PI * 2;
      const wild = r * (0.95 + (n < 2 ? 0.12 : 0.07) * odd(i % SIDES, 200 + n));
      return [Math.sin(a) * wild, Math.cos(a) * wild, 0];
    };
    for (let i = 0; i < SIDES; i++) b.tri([0, 0, 0], at(i + 1), at(i), shine(color, glow));
  }));
  const all = rings;
  const rig = new Rig(arriving.bones);
  const [his, own, m, point] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];
  const clear = (): void => all.forEach((one) => one.clear());
  const done = (): void => all.forEach((one) => one.show());
  return {
    show(s, t, clock) {
      clear();
      const wide = t < HIMSELF ? wideAt(t) : 0;
      if (wide > 0.02) {
        strike(arriving, rig, momentAt(t, clock));
        // His mouth is where his belly is, however he bends.
        const [x, y, z] = rig.point("belly", [...MOUTH]);
        his.copy(placeAt(t)).multiply(own.extractRotation(rig.world("belly")).setPosition(x, y, z));
        // Whoever looks up into it sees the far end higher than the rim, and it sways as the heat does.
        const sway = 0.03 * Math.sin(clock * 2.3);
        SHAFT.forEach(([, deep], n) => {
          const beats = 1 + (n ? 0.035 * Math.sin(clock * (17 + 3 * n) + n) : 0.02 * Math.sin(clock * 23));
          rings[n]!.put(m.copy(his).multiply(own.makeScale(wide * beats, wide * beats, 1).setPosition((0.05 + sway) * deep * wide, 0.17 * deep * wide, 0.006 * n)));
        });
        // The fire turns on its way out, as in the throat of a storm: what comes from the far end is white, and dark at the rim.
        const place = (r: number, a: number): [number, number, number] => {
          const deep = 0.85 * (1 - held(r / 0.6)) ** 1.1;
          point.set((Math.sin(a) * r + (0.05 + sway) * deep) * wide, (Math.cos(a) * r + 0.17 * deep) * wide, 0.06 + 0.03 * r).applyMatrix4(his);
          return [point.x, point.y, point.z];
        };
        for (let i = 0; i < 95; i++) {
          const age = (odd(i, 221) + clock * (0.9 + 0.5 * odd(i, 222))) % 1;
          const r = 0.07 + 0.5 * age ** 0.9;
          const a = odd(i, 223) * Math.PI * 2 + age * 2.4 + clock * 0.8;
          const long = 0.32 + 0.3 * odd(i, 224);
          s.add(place(r - 0.03, a - long), place(r, a), place(r + 0.05, a + long), (0.016 + 0.034 * odd(i, 225)) * wide * Math.min(1, age * 6, (1 - age) * 4), age < 0.25 ? WHITE : age < 0.5 ? YELLOW : age < 0.78 ? ORANGE : EMBER, mix(1.7, 1, age), i + 4000, LIGHT, 0.25);
        }
      }
      done();
    },
    hide() {
      clear();
      done();
    },
  };
}
