import * as THREE from "three";
import { breathOf, draughtAt, fullAt } from "../../../src/levels/breath";
import { BIG_LAMP, LAMP_TOP, DRAIN, LUNG_WHEELS, NEEDLES, PIT, PLUNGE, POOL_FLOOR, TUBS, VALVES } from "../../../src/levels/places/shuttered-bath";
import { BOXES, KEYS, PANE, PLATES, RAIL, STILL_KEY } from "../../../src/levels/places/shuttered-keys";
import { ringOf } from "../../../src/levels/places/shuttered-night-2-rules";
import { BED, RAMP, ROOM, S, Y } from "../../../src/levels/places/shuttered-plan";
import type { House } from "../../../src/levels/places/shuttered-rules";
import type { Happening } from "../../../src/levels/world";
import { hex, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene, Thing } from "../things";
import { AMBER, drape, EMBER, face, fine, frameAt, GOLD, knob, scale, type Site, Skin, TONE, vary } from "./shuttered-kit";
import { longKey } from "./shuttered-keys-rooms";
import { embers, type NightMoves } from "./shuttered-night-1-moves";
import { handWheel } from "./shuttered-works";
import { disc, hoop, planeOf } from "./stairwell-kit";

/** What moves in the second night: light on a rail and on a chain, keys, panes, water, and things that have turned when he looks again. */

const { PI, sin, cos, min, max, abs } = Math;
const clamp = (v: number, low = 0, high = 1): number => max(low, min(high, v));
const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const HANGING = 210;
const BOOTS = 40;
/** Where the empty chair comes from and stops, and where the sheet stands, how near he may come, and how steep the stair is there. */
const CHAIR = { x: 32.25, from: 9.5, to: 0.8 } as const;
const SHEET = { x: -20, z: 40, y: Y.ward - ((40 - RAMP.from) / (RAMP.to - RAMP.from)) * (Y.ward - Y.flue), falls: 4.4, lean: Math.atan2(Y.ward - Y.flue, RAMP.to - RAMP.from) } as const;

export function nightTwo(kit: Kit, thing: (build: (site: Site) => void, most?: number) => Thing): NightMoves {
  const { quick } = kit;
  const next = random(77);
  const pane = thing(shard, 12);
  const shown = thing(photograph, 1);
  const railLamp = thing(lantern);
  const keys = [hex("#c49a44"), hex("#8f6f36"), hex("#7a8290")].map((color) => thing(({ mesh }) => longKey(mesh, fine(color, { glow: 0.12 })), HANGING));
  const still = thing(({ mesh }) => longKey(mesh, fine(AMBER, { glow: 1.6 }), 1.25));
  const bigLamp = thing(surgical);
  const pool = thing(poolOf);
  const heads = thing(headOf, TUBS.length);
  const curtains = thing(curtainOf, BOXES.length);
  const wheels = [thing((site) => handWheel(site, false), 5), thing((site) => handWheel(site, true), 5)] as const;
  const boots = thing(pairOf, BOOTS);
  const flood = thing(floodOf);
  const bare = thing(emptyBed);
  const chair = thing(wheelchair);
  const sheet = thing(standing);
  const flat = thing(fallen);
  const things = [pane, shown, railLamp, ...keys, still, bigLamp, pool, heads, curtains, ...wheels, boots, flood, bare, chair, sheet, flat];
  const warns = embers(quick);
  const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];
  // Threads from the vault, everywhere but where he walks into them: they end above his hat.
  const threads = Array.from({ length: HANGING }, (_, i) => ({ x: 43 + next() * 26, z: -36 + next() * 17.4, low: 2.75 + next() * 1.1, turn: next() * PI, tone: i % 3, own: next() * 7 })).filter(({ x, z }) => Math.hypot(x - STILL_KEY.x, z - STILL_KEY.z) > 1.1);
  const stands = Array.from({ length: BOOTS }, (_, i) => (i < 22 ? { x: -66.6 + i * 0.7, z: -22.2, out: PI } : i < 32 ? { x: -67.2, z: -21 + (i - 22) * 0.62, out: -PI / 2 } : { x: -56.4 + (i - 32) * 0.62, z: -4.9, out: 0 }));
  const turned = stands.map(() => false);
  let rolls = false;
  let falls = false;
  /** The chair comes through the door of the ward, and then looks after him; the sheet stands on the wet stair until he is there. */
  function waiting({ w, hero, dream }: Scene): void {
    const { begun } = w.beats["empty-chair"]!;
    if (begun !== null && near(hero, 32, 0, 30)) {
      const k = smooth(0, 1, (w.time - begun) / 2.8);
      const [x, z] = [CHAIR.x, CHAIR.from + (CHAIR.to - CHAIR.from) * k];
      const looks = Math.atan2(hero.x - x, hero.z - z);
      const turns = smooth(0.85, 1, k);
      chair.at(x, Y.ward, z, PI + Math.atan2(sin(looks - PI), cos(looks - PI)) * turns);
      if (!rolls && k < 0.5) kit.sound("boss-creak-2", { x, y: Y.ward + 0.5, z }, 0.9, 1.8);
      rolls = true;
    } else rolls = false;
    if (w.s < S.still || !near(hero, SHEET.x, SHEET.z, 36)) return;
    const stands = w.beats["standing-sheet"]!.done === null ? smooth(SHEET.falls, SHEET.falls + 1.1, SHEET.z - hero.z) : 0;
    if (stands < 0.5 && !falls && hero.z > SHEET.z - 8 && hero.z < SHEET.z + 2) kit.sound("wave", { x: SHEET.x, y: hero.y, z: SHEET.z }, 0.8, 1.7);
    falls = stands < 0.5;
    if (stands > 0.05) sheet.put(m.makeRotationY(PI + 0.1 * sin(dream * 0.8)).multiply(n.makeScale(1.35 - 0.35 * stands, stands * (0.95 + 0.07 * fullAt(breathOf(w))), 1.35 - 0.35 * stands)).setPosition(SHEET.x, SHEET.y, SHEET.z));
    else flat.put(m.makeRotationX(SHEET.lean).setPosition(SHEET.x, SHEET.y + 0.05, SHEET.z));
  }
  const near = (hero: { x: number; z: number }, x: number, z: number, far: number): boolean => Math.hypot(hero.x - x, hero.z - z) < far;

  function palms({ w }: Scene, { two }: House): void {
    for (const { x, y, z } of two.rung) {
      const shiver = sin(w.dream * 38) * 0.05;
      quick.hoop([x + shiver, y + ROOM - 0.5, z], PANE.r * 0.8, 0.07, GOLD, 1.1, 4);
      quick.hoop([x, y + 0.05, z], PANE.r, 0.03, GOLD, 0.35, 16);
    }
    for (const { at, left } of two.panes) {
      if (left > 0) {
        const fall = clamp(1 - left / 0.55);
        pane.at(at.x, at.y + (ROOM - 0.4) * (1 - fall * fall), at.z, left * 3, 1);
      }
    }
  }

  function chapel({ w, hero, dream }: Scene, { two }: House): void {
    const t = breathOf(w);
    if (near(hero, 74, -14, 34) && w.s > S.snuff - 12 && w.s < S.keys + 8) {
      const at = ringOf(w, two);
      const lean = draughtAt(t) * 0.12;
      railLamp.put(m.makeRotationX(-lean).setPosition(at.x, at.y + RAIL.high + 0.7, at.z));
      quick.hoop([at.x, at.y + 0.05, at.z], RAIL.r, 0.07, GOLD, 0.55, 30);
      quick.hoop([at.x, at.y + 0.05, at.z], RAIL.r * 0.55, 0.3, hex("#ffd9a0"), 0.16, 26);
      quick.hoop([at.x, at.y + 0.05, at.z], RAIL.r * 0.82, 0.4, hex("#ffd9a0"), 0.09, 28);
    }
    if (!near(hero, 56, -27, 30)) return;
    const pull = draughtAt(t);
    for (const { x, z, low, turn, tone, own } of threads) {
      const sway = pull * 0.17 + sin(dream * 1.3 + own) * 0.045;
      const top = KEYS + ROOM - 0.1;
      const long = ROOM - 0.1 - low - 0.27;
      const [dx, dy] = [sin(sway) * long, cos(sway) * long];
      keys[tone]!.put(m.makeRotationZ(sway).multiply(n.makeRotationY(turn + sin(dream * 0.6 + own) * 0.5)).setPosition(x + dx, top - dy, z));
      if (near(hero, x, z, 13)) quick.beam([x, top, z], [x + dx, top - dy + 0.27, z], 0.008, hex("#7f8fb8"), 0.35);
    }
    if (two.key.gone !== null) return;
    still.at(STILL_KEY.x, STILL_KEY.y + 0.1, STILL_KEY.z, 0.3);
    quick.beam([STILL_KEY.x, KEYS + ROOM, STILL_KEY.z], [STILL_KEY.x, STILL_KEY.y + 0.42, STILL_KEY.z], 0.012, AMBER, 0.8);
  }

  function theatre({ w, hero }: Scene, { two }: House): void {
    if (w.s < S.empty - 6 || w.s > S.jars + 14 || !near(hero, 0, 73.5, 34)) return;
    const { x, z } = two.lamp;
    const top: Vec3 = [0, PIT + LAMP_TOP, 73.5];
    const long = LAMP_TOP - BIG_LAMP.high;
    const way = new THREE.Vector3(x - top[0], -LAMP_TOP, z - top[2]).normalize();
    const at: Vec3 = [top[0] + way.x * long, top[1] + way.y * long, top[2] + way.z * long];
    m.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), way)).setPosition(...at);
    bigLamp.put(m);
    quick.beam(top, at, 0.05, TONE.ironLit, 1);
    const cold = hex("#cfe8ff");
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2;
      quick.beam([at[0] + sin(a) * 0.8, at[1] - 0.2, at[2] + cos(a) * 0.8], [x + sin(a) * BIG_LAMP.r, PIT + 0.05, z + cos(a) * BIG_LAMP.r], 0.022, cold, 0.28);
    }
    quick.hoop([x, PIT + 0.05, z], BIG_LAMP.r, 0.1, cold, 1, 36);
    for (const [r, wide, strong] of [[3.5, 0.65, 0.2], [2.5, 0.65, 0.28], [1.4, 0.7, 0.36]] as const) quick.hoop([x, PIT + 0.045, z], r, wide, cold, strong, 28);
  }

  function baths(scene: Scene, { two }: House): void {
    const { w, hero, dream } = scene;
    const t = breathOf(w);
    if (near(hero, 26, 95, 34)) TUBS.forEach(({ x, z }, i) => {
      // Every third breathes against the house.
      const full = i % 3 === 1 ? 1 - fullAt(t) : fullAt(t);
      heads.put(m.makeRotationY(PI / 2).multiply(n.makeScale(1, 0.92 + 0.16 * full, 1)).setPosition(x - 0.9, Y.ward + 0.7 + full * 0.05, z));
    });
    if (near(hero, -8, 95, 34)) pool.at(0, POOL_FLOOR - 0.03 + two.water * 0.5, 0, 0);
    for (const zone of w.zones) {
      if (zone.kind === "house-pane") warns(zone);
      if (zone.kind !== "house-jet") continue;
      const fades = warns(zone);
      const { from } = NEEDLES.find(({ x }) => x === zone.x)!;
      if (zone.t < zone.warn) continue;
      for (let i = 0; i < 22; i++) {
        const [a, b] = [(i * 0.618 * PI * 2) % (PI * 2), dream * 3 + i * 1.7 + from];
        const p: Vec3 = [zone.x + ((i % 2) - 0.5) * 0.9, zone.y + 2.25 + cos(a) * 2.0, zone.z + sin(a) * 4.5];
        const reach = clamp((zone.t - zone.warn) * 5) * (0.8 + 0.2 * sin(b));
        quick.beam(p, [p[0], p[1] + (zone.y + 1.2 - p[1]) * reach, p[2] + (zone.z - p[2]) * reach], 0.02, hex("#d8f4ff"), 0.8 * fades);
      }
    }
    if (near(hero, DRAIN.x, DRAIN.z, 30) && two.drains > 0) {
      const strong = min(1, two.drains, DRAIN.lasts - two.drains + 0.2);
      for (let i = 0; i < 9; i++) {
        const k = 1 - ((dream * 0.55 + i / 9) % 1);
        const [a, r] = [i * 2.4 - k * 5, 0.5 + k * 9];
        const p = (d: number): Vec3 => [DRAIN.x + sin(a + d) * r * (1 - d * 0.12), Y.ward + 0.06, DRAIN.z + cos(a + d) * r * (1 - d * 0.12)];
        for (let j = 0; j < 4; j++) quick.beam(p(j * 0.16), p((j + 1) * 0.16), 0.07, hex("#7fe8cc"), strong * (1 - k * 0.6));
      }
      quick.hoop([DRAIN.x, Y.ward + 0.05, DRAIN.z], DRAIN.bites, 0.1, EMBER, strong, 24);
    }
    const wheel = (at: Vec3, heading: number, live: boolean, gone: number | null): void => void wheels[live ? 1 : 0].put(m.makeRotationY(heading).multiply(n.makeRotationZ(gone === null ? 0 : min(gone, 1.2) * 5)).setPosition(...at));
    if (near(hero, DRAIN.x, DRAIN.z, 34)) VALVES.forEach(({ at, heading }, i) => wheel([at.x + sin(heading) * 0.05, at.y, at.z + cos(heading) * 0.05], heading, two.valves[i]!.bolt !== null, two.valves[i]!.gone));
    if (near(hero, -60, 9, 30)) LUNG_WHEELS.forEach(({ at, heading }, i) => wheel([at.x, at.y, at.z], heading, two.lung[i]!.bolt !== null, two.lung[i]!.gone));
  }

  function rest({ w, hero }: Scene, { two }: House): void {
    const t = breathOf(w);
    if (near(hero, -2, -28, 32)) BOXES.forEach(({ x, z, heading }, i) => {
      // Where somebody sits it is sucked in; from an empty one it is blown out.
      const blows = i % 4 === 1 ? 0.12 : -draughtAt(t) * 0.34;
      curtains.put(m.makeRotationY(heading).multiply(n.makeRotationX(-blows)).setPosition(x + sin(heading) * 0.5, Y.ward + 2.45, z + cos(heading) * 0.5));
    });
    if (w.s < S.lung) turned.fill(false);
    if (near(hero, -59, -14, 30)) stands.forEach(({ x, z, out }, i) => {
      const off = Math.atan2(x - hero.x, z - hero.z) - hero.yaw;
      if (!turned[i] && w.s > S.boots + 9 && abs(Math.atan2(sin(off), cos(off))) > 1.2) turned[i] = true;
      boots.put(m.makeRotationY(turned[i] ? Math.atan2(hero.x - x, hero.z - z) : out).setPosition(x, Y.ward, z));
    });
    if (w.s > S.nursery - 20 && two.dry < 1) flood.at(0, Y.ward - 0.12 - smooth(0, 1, two.dry) * 7.9, 0, 0);
    if (isAway(w.s)) bare.at(BED.x, BED.y, BED.z, BED.heading);
  }

  return {
    things,
    draws: ["house-pane", "house-jet", "still-key", "drain-wheel"],
    show(scene, house) {
      const { w } = scene;
      if (w.s < S.ward - 6 || w.s > S.ramp3 + 30) return;
      palms(scene, house);
      chapel(scene, house);
      theatre(scene, house);
      baths(scene, house);
      rest(scene, house);
      waiting(scene);
      const { plate, shows } = house.two;
      if (plate !== null) {
        const { plate: at, turn } = PLATES[plate]!;
        shown.at(at.x, at.y, at.z, turn, 0.9 + 0.1 * smooth(0, 0.4, shows));
        quick.hoop([PLATES[plate]!.at.x, Y.ward + 0.05, PLATES[plate]!.at.z], 0.8, 0.07, EMBER, 0.8 * smooth(0, 0.5, shows), 18);
      }
    },
    happen(event: Happening): boolean | void {
      if (event.kind !== "own") return;
      const at = { x: event.x, y: event.y, z: event.z };
      const play = (sound: string, loud: number, pace = 1): true => {
        kit.sound(sound, at, loud, pace);
        return true;
      };
      const flies = (count: number, color: string, fast = 3, size = 0.08): void => kit.burst([at.x, at.y + 0.3, at.z], count, hex(color), fast, size);
      switch (event.what) {
        case "pane-rings": return play("clock-bell", 0.35, 2.4);
        case "pane-falls":
          flies(26, "#c8f0f4", 5, 0.09);
          return play("boss-snap", 0.9, 1.8);
        case "plate-shows": return play("clock-tick", 1.2, 0.5);
        case "still-key-breaks":
          flies(18, "#ffb02e");
          return play("clock-bell", 1, 1.5);
        case "jet": return play("wave", 0.7, 2.2);
        case "drain-wheel-breaks":
          flies(14, "#ffb02e");
          return play("boss-creak-2", 1.1, 0.9);
        case "drain-opens":
          kit.shake(0.2);
          return play("wave", 1.3, 0.45);
        case "drain-bites":
          flies(24, "#7fe8cc", 5, 0.1);
          return play("teeth-bite", 1.2, 0.7);
      }
    },
  };
}

/** From the gallery the bed is empty, and it stays so until he has gone down the stair. */
export const isAway = (s: number): boolean => s > S.flood && s < S.ramp3 - 4;

// ---------- Pieces ----------

/** It looks along z, with its wheels as high as its arms. */
function wheelchair({ mesh }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  const iron = fine(hex("#c8ccd0"), { id: mesh.freshId() });
  const leather = { color: hex("#7a2430") };
  for (const s of [-1, 1]) {
    const side = planeOf([s * 0.36, 0.34, -0.12], [0, 0, 1], [0, 1, 0]);
    hoop(mesh, side, 0.29, 0.34, -0.025, 0.025, iron, 22);
    for (let i = 0; i < 8; i++) f.bar([s * 0.36, 0.34, -0.12], [s * 0.36, 0.34 + cos(i * 0.785) * 0.3, -0.12 + sin(i * 0.785) * 0.3], 0.01, iron, 3);
    hoop(mesh, planeOf([s * 0.3, 0.1, 0.46], [0, 0, 1], [0, 1, 0]), 0.06, 0.1, -0.02, 0.02, iron, 12);
    f.bar([s * 0.3, 0.5, -0.32], [s * 0.3, 1.18, -0.42], 0.026, iron, 5);
    f.bar([s * 0.3, 1.18, -0.42], [s * 0.3, 1.16, -0.62], 0.032, fine(TONE.wood), 5);
    f.bar([s * 0.3, 0.76, -0.36], [s * 0.3, 0.76, 0.24], 0.036, fine(TONE.wood), 5);
    f.bar([s * 0.3, 0.76, 0.24], [s * 0.3, 0.12, 0.46], 0.024, iron, 5);
    f.box(s * 0.15, 0.14, 0.58, 0.2, 0.03, 0.24, iron);
  }
  f.box(0, 0.48, -0.04, 0.58, 0.07, 0.56, leather, { bevel: 0.02 });
  for (let i = 0; i < 4; i++) f.box(0, 0.6 + i * 0.145, -0.335 - i * 0.02, 0.58, 0.135, 0.05, { color: scale(hex("#7a2430"), 0.9 + (i % 2) * 0.15) });
  // Straps lie open over its arms.
  for (const s of [-1, 1]) f.box(s * 0.33, 0.6, 0.06, 0.03, 0.2, 0.07, fine(hex("#c89a44")));
}
/** A sheet that somebody seems to stand under, with folds down to the floor. */
function standing({ mesh, next }: Site): void {
  const rows: readonly (readonly [number, number, number])[] = [[0, 0.62, 0.52], [0.5, 0.47, 0.36], [1.05, 0.43, 0.3], [1.42, 0.42, 0.24], [1.56, 0.26, 0.2], [1.72, 0.16, 0.17], [1.88, 0.13, 0.14], [1.97, 0.02, 0.02]];
  const n = 18;
  const tones = [0, 1, 2].map((i) => vary(next, scale(TONE.linen, 1.02 - i * 0.12), 0.03));
  const p = ([up, w, d]: readonly [number, number, number], i: number): Vec3 => {
    const a = (i / n) * PI * 2;
    const fold = 1 + (up < 1.3 ? 0.15 * (1 - up / 1.5) * cos(a * 6) : 0);
    return [sin(a) * w * fold, up, cos(a) * d * fold];
  };
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) {
    const mid = ((i + 0.5) / n) * PI * 2;
    face(mesh, [p(rows[r]!, i), p(rows[r]!, i + 1), p(rows[r + 1]!, i + 1), p(rows[r + 1]!, i)], [sin(mid), 0.25, cos(mid)], { color: tones[i % 3]!, glow: 0.3, id: 57 });
  }
  // Where eyes would be it lies a little deeper.
  for (const s of [-1, 1]) mesh.box(s * 0.055, 1.78, 0.158, 0.05, 0.06, 0.03, { color: hex("#6a6c78") }, "");
}
/** The same sheet, with nobody in it. */
function fallen({ mesh, next }: Site): void {
  for (let i = 0; i < 9; i++) mesh.turnedBox((next() - 0.5) * 0.7, i * 0.008, (next() - 0.5) * 0.7, 0.9 + next() * 0.5, 0.05, 0.5 + next() * 0.4, next() * PI, { color: vary(next, TONE.linen, 0.09), glow: 0.2, id: 57 + (i % 2) });
}

function shard({ mesh }: Site): void {
  const look = fine(hex("#cdeef2"), { glow: 0.9 });
  for (const [x, z, w, d, turn] of [[0, 0, 0.9, 0.7, 0.2], [0.6, 0.4, 0.5, 0.4, 0.9], [-0.6, 0.3, 0.6, 0.35, -0.6], [-0.2, -0.6, 0.55, 0.5, 1.4]] as const) mesh.turnedBox(x, x * 0.2, z, w, 0.03, d, turn, look);
}

/** The room, as it will be, with somebody in the middle of it. */
function photograph({ mesh }: Site): void {
  const f = frameAt(mesh, 0, 0, 0, 0);
  for (const s of [-1, 1]) {
    f.box(0, -0.52, s * 0.05, 1.3, 1.36, 0.012, fine(hex("#ffd8c4"), { glow: 1.3 }));
    f.box(0, -0.42, s * 0.06, 1.14, 0.4, 0.006, fine(hex("#8a4a44"), { glow: 0.3 }));
    f.box(0.12, -0.3, s * 0.068, 0.24, 0.72, 0.006, fine(hex("#12080c")));
    f.box(0.12, 0.42, s * 0.068, 0.16, 0.18, 0.006, fine(hex("#12080c")));
    for (const a of [-1, 1]) f.box(0.12 + a * 0.2, 0.02, s * 0.068, 0.08, 0.42, 0.006, fine(hex("#12080c")), { tilt: a * 0.4 });
  }
}

function lantern({ mesh }: Site): void {
  mesh.bar([0, 0, 0], [0, -0.35, 0], 0.03, fine(TONE.brass), 5);
  mesh.lathe(0, -0.5, 0, [[0.28, 0], [0.2, 0.1], [0.05, 0.18]], fine(TONE.brass), 14);
  mesh.lathe(0, -0.98, 0, [[0, 0], [0.18, 0.05], [0.26, 0.24], [0.2, 0.48]], fine(hex("#ffe9b8"), { glow: 2.1 }), 14);
  for (let i = 0; i < 6; i++) mesh.bar([sin(i * 1.047) * 0.27, -0.5, cos(i * 1.047) * 0.27], [sin(i * 1.047) * 0.1, -1.02, cos(i * 1.047) * 0.1], 0.014, fine(TONE.iron), 3);
}

/** A lamp of many lamps, as surgeons have it. */
function surgical({ mesh }: Site): void {
  mesh.lathe(0, 0, 0, [[1.35, 0], [1.42, 0.12], [1.2, 0.5], [0.45, 0.86], [0.12, 0.95], [0, 0.95]], fine(hex("#b8c8d0"), { id: mesh.freshId() }), 28);
  const flat = { ...planeOf([0, -0.02, 0], [1, 0, 0], [0, 0, 1]), n: [0, -1, 0] as Vec3 };
  disc(mesh, flat, 0, 1.33, 0, { color: hex("#5a7486"), glow: 0.4 }, 28);
  for (let i = 0; i < 7; i++) {
    const [x, y] = i ? [sin(i * 1.047) * 0.85, cos(i * 1.047) * 0.85] : [0, 0];
    disc(mesh, flat, 0, 0.36, 0.03, { color: hex("#f4fcff"), glow: 2.3 }, 14, 0, PI * 2, x, y);
    hoop(mesh, flat, 0.34, 0.42, 0, 0.08, fine(TONE.brass), 14);
    if (i) hoop(mesh, planeOf([x, -0.02, y], [1, 0, 0], [0, 0, 1]), 0.34, 0.42, -0.06, 0, fine(TONE.brass), 14);
  }
}

/** The water of the plunge, in strokes of three blues, with light on it. */
function poolOf({ mesh, next }: Site): void {
  const { x0, x1, z0, z1 } = PLUNGE;
  const [nx, nz] = [14, 20];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b, c, d] = [x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx, z0 + ((z1 - z0) * j) / nz, z0 + ((z1 - z0) * (j + 1)) / nz];
    face(mesh, [[a, 0, c], [b, 0, c], [b, 0, d], [a, 0, d]], [0, 1, 0], { color: vary(next, [hex("#0f4f86"), hex("#14629c"), hex("#0c3f70")][(i + j * 2) % 3]!, 0.12), glow: 0.22, id: 51 + ((i + j) % 2) });
  }
  for (let i = 0; i < 60; i++) {
    const [x, z, w] = [x0 + 1 + next() * (x1 - x0 - 3), z0 + 1 + next() * (z1 - z0 - 2), 0.5 + next() * 1.3];
    face(mesh, [[x, 0.006, z], [x + w, 0.006, z + 0.06], [x + w, 0.006, z + 0.13], [x, 0.006, z + 0.1]], [0, 1, 0], { color: hex("#8fe0ff"), glow: 0.8, id: 53 });
  }
}

/** A head over the edge of the canvas: a cap, shut eyes, an open mouth. */
function headOf({ mesh }: Site): void {
  const skin = { color: hex("#c9b8a0") };
  mesh.lathe(0, 0, 0, [[0.1, 0], [0.17, 0.08], [0.18, 0.2], [0.11, 0.32], [0, 0.35]], skin, 10);
  mesh.lathe(0, 0.17, -0.02, [[0.19, 0], [0.2, 0.05], [0.14, 0.18], [0, 0.22]], fine(hex("#7fa0a4")), 10);
  for (const s of [-1, 1]) mesh.box(s * 0.07, 0.16, 0.165, 0.06, 0.02, 0.02, { color: hex("#3a2a28") }, "");
  mesh.box(0, 0.05, 0.155, 0.07, 0.06, 0.03, { color: hex("#1c0c10") }, "");
}

function curtainOf({ mesh, next }: Site): void {
  for (const s of [-0.74, 0, 0.74]) drape(mesh, frameAt(mesh, s, 0, 0, 0), -0.36, 0.36, 0, s ? -1.15 : -2.0, { color: vary(next, s ? hex("#5a2478") : hex("#7a2a9a"), 0.08) }, { folds: 4, deep: 0.06, next, rows: 3 });
}

function pairOf({ mesh }: Site): void {
  const rubber = fine(hex("#20242c"), { id: mesh.freshId() });
  for (const s of [-1, 1]) {
    mesh.box(s * 0.13, 0, 0.06, 0.17, 0.11, 0.42, rubber, "");
    mesh.lathe(s * 0.13, 0.08, -0.05, [[0.1, 0], [0.085, 0.16], [0.11, 0.42], [0.12, 0.44], [0.09, 0.44], [0.08, 0.2]], rubber, 8);
    mesh.box(s * 0.13, 0.46, -0.05, 0.23, 0.03, 0.23, fine(hex("#c8a030")), "13");
  }
}

function floodOf({ mesh, next }: Site): void {
  const [x0, x1, z0, z1] = [-24.6, -15.4, RAMP.from - 0.1, RAMP.to + 0.4];
  const [nx, nz] = [6, 16];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b, c, d] = [x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx, z0 + ((z1 - z0) * j) / nz, z0 + ((z1 - z0) * (j + 1)) / nz];
    face(mesh, [[a, 0, c], [b, 0, c], [b, 0, d], [a, 0, d]], [0, 1, 0], { color: vary(next, (i + j) % 2 ? hex("#0c1a22") : hex("#122833"), 0.15), id: 55 });
  }
  // A sheet lies on it, spread out as if somebody were under it.
  for (let i = 0; i < 7; i++) face(mesh, [[-21.3 + sin(i) * 0.2, 0.02, z0 + 1 + i * 0.4], [-18.8 + sin(i * 2) * 0.2, 0.02, z0 + 1 + i * 0.4], [-18.8 + sin(i * 2 + 2) * 0.2, 0.02, z0 + 1.4 + i * 0.4], [-21.3 + sin(i + 1) * 0.2, 0.02, z0 + 1.4 + i * 0.4]], [0, 1, 0], { color: scale(TONE.linen, i % 2 ? 0.95 : 0.8), glow: 0.1, id: 56 });
}

/** The bed with nobody in it: sheets turned back, straps that hang open. */
function emptyBed({ mesh, next }: Site): void {
  const iron = fine(hex("#3a4456"), { id: mesh.freshId() });
  const f = frameAt(mesh, 0, 0, 0, 0);
  for (const [z, h] of [[-3.4, 4.6], [3.4, 3.2]] as const) {
    for (const x of [-2, 2]) {
      f.bar([x, 0, z], [x, h, z], 0.14, iron, 8);
      knob(mesh, [x, h + 0.15, z], 0.24, fine(TONE.brass));
    }
    for (const k of [0.55, 0.96]) f.bar([-2, h * k, z], [2, h * k, z], 0.09, iron, 6);
    for (let i = 1; i < 6; i++) f.bar([-2 + (i * 4) / 6, h * 0.55, z], [-2 + (i * 4) / 6, h * 0.96, z], 0.05, iron, 5);
  }
  f.box(0, 1.1, 0, 4, 0.2, 6.8, iron);
  f.box(0, 1.3, 0, 3.8, 0.6, 6.5, { color: hex("#d8d4c6"), skin: Skin.plain }, { bevel: 0.12 });
  f.box(0, 1.9, -2.5, 2.6, 0.4, 1.1, { color: hex("#eeeade") }, { bevel: 0.16 });
  f.box(0.3, 1.9, 1.6, 3.9, 0.22, 2.9, { color: vary(next, hex("#b8b4aa"), 0.05) }, { bevel: 0.09 });
  f.box(0.3, 2.08, 0.1, 3.9, 0.3, 0.6, { color: hex("#f2eee2") }, { bevel: 0.12, tilt: 0.04 });
  for (const z of [-1.4, 0.4, 2.2]) for (const s of [-1, 1]) {
    f.box(s * 1.98, 0.35, z, 0.06, 1.3, 0.34, fine(hex("#6a4028")));
    f.box(s * 2.02, 0.4, z, 0.06, 0.2, 0.42, fine(TONE.brass));
  }
}
