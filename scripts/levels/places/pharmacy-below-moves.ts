import * as THREE from "three";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { BREAKS } from "../../../src/levels/foes/wrongname";
import { CALLS, CELLAR, PASSAGE, type PharmacyOwn, RELAYS, ROUND, SHAFT } from "../../../src/levels/places/pharmacy-rules";
import type { Kit, Scene } from "../things";
import { CELLAR_TUBES, relayTurn, slopeAt, TUBES_AT, WAY } from "./pharmacy-below";
import type { Spark } from "./pharmacy-paint";
import { AMBER, coldTube, counterFloor, relay, relayCover, segment, slat, steelShutter } from "./pharmacy-things";

/** What moves below the round counter, from the fall of its floor on; and the relays of the boards that call. */

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const soft = (v: number): number => clamp(v) ** 2 * (3 - 2 * clamp(v));
const fract = (v: number): number => v - Math.floor(v);
const chanceOf = (i: number, n = 0): number => fract(Math.sin(i * 127.1 + n * 311.7) * 43758.5453);
/** Of so many pieces the floor inside the counter is made. */
const PIECES = 8;
/** Seconds for which each piece falls. */
const FALLS = 0.62;

export function below(kit: Kit): (scene: Scene, own: PharmacyOwn) => void {
  const { quick } = kit;
  const { belts } = CELLAR;
  const floor = kit.thing(counterFloor(PIECES), PIECES);
  const [shut, slats] = [kit.thing(steelShutter()), kit.thing(slat(belts.to - belts.from), 68)];
  const [lit, unlit] = [kit.thing(coldTube(true), CELLAR_TUBES.length), kit.thing(coldTube(false), CELLAR_TUBES.length)];
  const all = [floor, shut, slats, lit, unlit];
  const [at, turn, middle] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  return ({ eye, clock, hero }, own) => {
    for (const one of all) one.clear();
    const { caves } = own;
    const deep = eye[1] < 0.6 && eye[2] > SHAFT.z0;
    if (eye[2] > 146 && !(deep && eye[2] > PASSAGE.foot)) {
      for (let i = 0; i < PIECES; i++) {
        const a = ((i + 0.5) / PIECES) * TAU;
        const t = caves === null ? -1 : caves - BREAKS.falls - 0.16 * chanceOf(i, 2);
        // It sags and shivers as soon as the counter goes, and then it falls piece by piece onto the slope.
        const sag = caves === null ? 0 : soft(caves / BREAKS.falls) * 0.07 + (t < 0 ? 0.012 * Math.sin(clock * 63 + i * 2) : 0);
        if (t > FALLS) continue;
        const k = clamp(t / FALLS) ** 2;
        const [x, z] = [Math.sin(a) * SHAFT.r * 0.6, Math.cos(a) * SHAFT.r * 0.6];
        const down = slopeAt(z + SHAFT.half) * k - sag * (1 - k);
        const tilt = k * (0.4 + 0.9 * (chanceOf(i, 3) - 0.5)) + sag * 0.9;
        // Each piece turns about its own middle, inwards.
        middle.makeTranslation(-0, 0, -SHAFT.r * 0.6);
        at.makeRotationY(a).setPosition(x, 0.002 + down, ROUND.z + z).multiply(turn.makeRotationX(-tilt)).multiply(turn.makeRotationZ((chanceOf(i, 4) - 0.5) * k)).multiply(middle);
        floor.put(at);
      }
    }
    if (caves !== null && caves > BREAKS.falls + 0.35 && own.shutter === null) {
      // Gold on the edge, and three chevrons before it: this is the way on.
      const beat = 1.1 + 0.7 * Math.sin(clock * 5);
      const comes = soft((caves - BREAKS.falls - 0.35) / 0.5);
      if (eye[2] < PASSAGE.z0 + 9) quick.hoop([0, 0.02, ROUND.z], SHAFT.r + 0.32, 0.1 * comes, WAY, beat, 32);
      if (hero.y > -0.6) for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const r = SHAFT.r + 1.5 - fract(clock * 0.8) * 0.9;
        const p = (t: number, out: number): [number, number, number] => [Math.sin(t) * out, 0.02, ROUND.z + Math.cos(t) * out];
        for (const s of [-1, 1]) quick.beam(p(a + s * 0.09, r + 0.24), p(a, r), 0.07 * comes, WAY, beat);
      }
      // Lamps no larger than a finger lead down through the passage.
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
        const z = PASSAGE.z0 + 0.7 + i * 1.95;
        const y = z < PASSAGE.foot ? -SHAFT.deep + ((CELLAR.y + SHAFT.deep) * (z - PASSAGE.z0)) / (PASSAGE.foot - PASSAGE.z0) : CELLAR.y;
        quick.box([s * (PASSAGE.half - 0.05), y + 0.3, z], [0.07, 0.07, 0.42], WAY, 0.7 + 1.5 * soft(1 - Math.abs(fract(clock * 0.9 - i / 6) - 0.5) * 4));
      }
    }
    if (eye[2] > PASSAGE.z0 - 4 && eye[1] < 1.9 && (caves !== null || eye[2] > CELLAR.z0)) {
      const fallen = own.shutter === null ? 0 : clamp(own.shutter / CELLAR.shuts) ** 2;
      shut.at(0, CELLAR.y + (PASSAGE.high - 0.12) * (1 - fallen), CELLAR.z0 - 0.15);
      const step = 0.5;
      const count = Math.round((belts.z1 - belts.z0) / step);
      for (const s of [-1, 1] as const) for (let i = 0; i < count; i++) {
        const run = ((i + fract((own.clock * belts.speed) / step)) * step) % (belts.z1 - belts.z0);
        slats.put(at.makeRotationY(s > 0 ? 0 : Math.PI).setPosition((s * (belts.from + belts.to)) / 2, CELLAR.y + belts.up, s > 0 ? belts.z0 + run : belts.z1 - run));
      }
      for (const { x, z } of CELLAR_TUBES) (own.cellar > 0.5 ? lit : unlit).at(x, TUBES_AT, z);
    }
    for (const one of all) one.show();
  };
}

const MINT: Rgb = hex("#a8ffd2");
/** The small boards: what number they call, the cover before the relay, and the amber behind it. */
export function relays(kit: Kit): (scene: Scene, own: PharmacyOwn, sparks: Spark[]) => void {
  const { quick } = kit;
  const [bare, covers, lit] = [kit.thing(relay(), RELAYS.length), kit.thing(relayCover(), RELAYS.length * 2), kit.thing(segment(true), 40)];
  const open = RELAYS.map(() => 0);
  const dead = RELAYS.map(() => -9);
  const [at, own_] = [new THREE.Matrix4(), new THREE.Matrix4()];
  return ({ w, eye, clock, dt }, { relays: all, board }, sparks) => {
    for (const one of [bare, covers, lit]) one.clear();
    if (eye[2] > 4 && eye[2] < 50) RELAYS.forEach(({ x, y, z }, i) => {
      const { bolt, shorted } = all[i]!;
      const wants = bolt !== null || shorted ? 1 : 0;
      open[i] = clamp(open[i]! + Math.sign(wants - open[i]!) * dt * 7);
      if (!shorted) dead[i] = w.time;
      const since = w.time - dead[i]!;
      const turn = relayTurn(x);
      /** So far aside on the board, and so far behind its relay. */
      const on = (aside: number, high: number, behind: number): [number, number, number] => [x + aside * Math.cos(turn) + behind * Math.sin(turn), high, z - aside * Math.sin(turn) + behind * Math.cos(turn)];
      for (const s of [-1, 1] as const) covers.put(at.makeRotationY(Math.PI + turn).setPosition(...on(s * (0.17 + open[i]! * 0.36), y, 0.08)));
      if (!shorted) {
        bare.at(...on(0, y, 0.1), Math.PI + turn, 0.9 + 0.1 * open[i]! + (bolt === null ? 0 : 0.06 * Math.sin(clock * 11)));
        if (bolt !== null) sparks.push({ x, z: z - 1.6, radius: 3.6, power: 1.5 + 0.3 * Math.sin(clock * 11), color: AMBER });
      } else if (since < 5) {
        // It spits, less and less, and smokes.
        for (let n = 0; n < 6; n++) {
          const t = fract(clock * 1.7 + n / 6);
          if (chanceOf(n, Math.floor(clock * 1.7 + n / 6)) > 1.1 - since * 0.18) continue;
          quick.box([x + (chanceOf(n, 1) - 0.5) * 0.9 * t, y - 1.6 * t * t + 0.1, z - 0.15 - t * 0.5 * chanceOf(n, 2)], [0.035 * (1 - t), 0.035 * (1 - t) + 0.02, 0.03], MINT, 2.4);
        }
      }
      if (x === 0 || shorted || board.t === null || board.t < CALLS.from) return;
      // The number it calls, 47, while its relay is bare; two strokes else.
      const show = bolt === null ? ["g", "g"] : ["bcfg", "abc"];
      show.forEach((strokes, n) => {
        for (const [name, u, v, up] of SMALL) {
          if (!strokes.includes(name)) continue;
          at.makeRotationY(Math.PI + turn).setPosition(...on(n === 0 ? 0.24 : -0.24, y + 0.75, 0.1)).multiply(own_.makeTranslation(u * 0.24, v * 0.23, 0));
          if (up) at.multiply(own_.makeRotationZ(Math.PI / 2));
          lit.put(at.multiply(own_.makeScale(0.22, 0.4, 1)));
        }
      });
    });
    for (const one of [bare, covers, lit]) one.show();
  };
}
const SMALL = [["a", 0, 1, false], ["b", 0.5, 0.5, true], ["c", 0.5, -0.5, true], ["d", 0, -1, false], ["e", -0.5, -0.5, true], ["f", -0.5, 0.5, true], ["g", 0, 0, false]] as const;
