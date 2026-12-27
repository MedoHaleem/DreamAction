import { Matrix4 } from "three";
import type { House } from "../../../src/levels/places/opera";
import { BARGES, BOLTS, CLAPS, HALL, LOCKS, PIVOTS, QUARTERS, RISE, STALLS, SWEEPS, WATER } from "../../../src/levels/places/opera-below";
import { glassTurns, WINCH } from "../../../src/levels/places/opera-below-play";
import { BURST, HOUSE, S } from "../../../src/levels/places/opera-plan";
import type { Opera } from "../../../src/levels/places/opera-tools";
import { type Happening, turnTo, type Zone } from "../../../src/levels/world";
import { hex, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene, Thing } from "../things";
import { barge, drowned, NICHES } from "./opera-below";
import { fine, frameAt, L, mask, tint } from "./opera-kit";

/** What moves in the first detour: the wall that bursts, mirrors on pivots, barges, candelabra that bow, locks, and hands that clap. */

const { sin, cos, PI, min, abs, floor } = Math;
const [EMBER, GOLD, WET] = [hex("#ff4a22"), hex("#ffd75e"), hex("#8fd8d6")];
export type Make = (build: (m: PaintMesh) => void, most?: number) => Thing;
/** One detour's moving part: what it shows in each picture, which warnings are its own, and what it answers to. */
export interface Moves {
  show(scene: Scene, own: House): void;
  danger(zone: Zone): void;
  happen(event: Happening & { kind: "own" }): boolean;
}
/** A frame of ember on the floor around a danger that is turned: it fills as its time comes. */
export function framed({ quick }: Kit, zone: Zone, wide: number, deep: number): void {
  const warm = min(1, zone.t / zone.warn);
  const hot = zone.t < zone.warn ? 0.55 + warm * 0.45 : 1.25;
  const turn = zone.turn ?? 0;
  const at = (x: number, z: number): Vec3 => [zone.x + x * cos(turn) + z * sin(turn), zone.y + 0.06, zone.z - x * sin(turn) + z * cos(turn)];
  for (const s of [-1, 1]) {
    quick.box(at(s * wide, 0), [0.07, 0.05, deep * 2], EMBER, hot, [0, turn, 0]);
    quick.box(at(0, s * deep), [wide * 2, 0.05, 0.07], EMBER, hot, [0, turn, 0]);
  }
  if (zone.t < zone.warn) for (const s of [-1, 1]) quick.box(at(0, s * deep * (1 - warm)), [wide * 1.9, 0.04, 0.06], EMBER, 0.3 + warm * 0.4, [0, turn, 0]);
}

export function belowMoves(kit: Kit, make: Make): Moves {
  const { quick } = kit;
  const wall = make((m) => {
    const [a, b] = [216, 225].map((deg): Vec3 => [HOUSE.x + sin((deg * PI) / 180) * 31.3, 6, HOUSE.z + cos((deg * PI) / 180) * 31.3]) as [Vec3, Vec3];
    const f = frameAt(m, (a[0] + b[0]) / 2, 6, (a[2] + b[2]) / 2, Math.atan2(a[2] - b[2], b[0] - a[0]));
    f.box(0, 0, 0, 5.1, 7, 0.56, L.navy);
    for (const s of [-1, 1]) for (const x of [-1.6, 0, 1.6]) {
      f.box(x, 0.4, s * 0.31, 1.3, 2.9, 0.06, tint(L.blue, 0.86), { bevel: 0.03 });
      f.box(x, 3.95, s * 0.33, 1.66, 0.3, 0.2, L.gilt, { bevel: 0.05 });
      f.box(x + 0.8, 0.3, s * 0.32, 0.2, 3.6, 0.12, tint(L.navy, 1.3));
    }
  });
  const glass = make((m) => {
    for (const s of [1, -1]) {
      const f = frameAt(m, 0, 0, 0, s > 0 ? 0 : PI);
      f.box(0, 0.12, 0.02, 3.6, 3.2, 0.05, tint(L.violet, 0.86));
      f.sheet([[-1.3, 0.2, 0.08], [-0.6, 0.2, 0.08], [1.1, 3.2, 0.08], [0.4, 3.2, 0.08]], [0, 0, 1], { ...L.sky, glow: 0.3 });
      f.sheet([[-0.2, 0.2, 0.08], [0.02, 0.2, 0.08], [1.6, 3, 0.08], [1.4, 3, 0.08]], [0, 0, 1], { ...L.moonlit, glow: 0.25 });
      for (const e of [-1, 1]) f.box(e * 1.82, 0, 0.04, 0.16, 3.5, 0.13, L.gilt, { bevel: 0.04 });
      for (const y of [0, 3.34]) f.box(0, y, 0.04, 3.8, 0.16, 0.13, L.gilt, { bevel: 0.04 });
    }
    m.lathe(0, 0, 0, [[0.1, 0], [0.1, 3.7], [0.17, 3.74], [0, 3.86]], L.brass, 9);
  }, PIVOTS.length);
  const boats = { barge: make((m) => barge(m, BARGES.barge.hw, BARGES.barge.hd, "x")), ferry: make((m) => barge(m, BARGES.ferry.hw, BARGES.ferry.hd, "z")) };
  const red = make((m) => drowned(m, 0, 0, 0, PI / 2, { color: EMBER, glow: 2.2, map: L.flame.map! }), SWEEPS.length);
  // Its zero is the knot by which it hangs.
  const grate = make((m) => {
    for (let i = 0; i < 9; i++) m.box(-2.8 + i * 0.7, -2.5, 0, 0.13, 1.9, 0.13, L.iron, "");
    for (const y of [-2.4, -1.6, -0.75]) m.box(0, y, 0, 6.2, 0.2, 0.22, L.steel, "");
    for (let i = 0; i < 9; i++) m.lathe(-2.8 + i * 0.7, -2.95, 0, [[0, 0], [0.1, 0.24], [0.07, 0.46]], L.brass, 5);
  }, LOCKS.length);
  const gloves = make((m) => {
    for (const s of [-1, 1]) {
      m.bar([s * 0.34, -0.5, 0.1], [s * 0.13, 0.5, 0], 0.075, L.ink, 6);
      m.box(s * 0.1, 0.5, 0, 0.07, 0.26, 0.2, fine(L.ivory), "");
      for (let i = 0; i < 4; i++) m.bar([s * 0.1, 0.74, -0.08 + i * 0.055], [s * (0.1 + 0.03 * i), 0.94, -0.1 + i * 0.07], 0.024, fine(L.ivory), 4);
      m.bar([s * 0.1, 0.56, 0.1], [s * 0.12, 0.72, 0.2], 0.028, fine(L.ivory), 4);
    }
  }, 40);
  // A head on a long neck of lace, and a hand beside its mouth: it lives in a niche of the stair. Its zero is at the back of the niche.
  const prompter = make((m) => {
    const f = frameAt(m, 0, 0, 0, 0);
    f.bar([0, -0.12, -1.1], [0, -0.05, -0.1], 0.1, L.ink, 7);
    for (let i = 0; i < 9; i++) {
      const a = (i * PI * 2) / 9;
      f.box(0.24 * sin(a), -0.16 + 0.2 * cos(a), -0.12, 0.2, 0.2, 0.05, fine(L.ivory), { tilt: a });
    }
    mask(m, f, 0, 0.05, 0, 2, 1.25);
    f.box(0, -0.2, 0.17, 0.12, 0.09, 0.03, tint(L.ink, 0.6));
    f.bar([0.62, -0.62, -0.3], [0.34, -0.2, 0.2], 0.06, L.wine, 6);
    for (let i = 0; i < 4; i++) f.bar([0.33 - i * 0.02, -0.2 + i * 0.07, 0.2], [0.2, -0.16 + i * 0.085, 0.36], 0.026, fine(L.ivory), 4);
  }, NICHES.length);
  const leans = NICHES.map(() => 0);
  let whispered = 0;
  const [m1, m2] = [new Matrix4(), new Matrix4()];
  let creaks = 0;

  function hall({ w, dream }: Scene, own: House): void {
    if (w.s < S.salon || w.s > S.dock) return;
    const { ticks, quarters } = own.below;
    const left = QUARTERS.every - ticks;
    const lives = ticks > 0 && glassTurns(w as Opera);
    for (const { id, x, z, hw } of PIVOTS) {
      const { turn } = w.movers[id]!.now;
      glass.at(x, HALL.y, z, turn);
      if (lives && left < QUARTERS.ticks[0]) quick.hoop([x, HALL.y + 0.05, z], hw + 0.1, 0.09, EMBER, 0.5 + 0.8 * (1 - left / QUARTERS.ticks[0]), 28);
      if (lives && quarters > 0 && ticks < QUARTERS.takes) quick.hoop([x, HALL.y + 0.05, z], hw + 0.1, 0.12, EMBER, 1.3, 28);
    }
    // The hand of the clock over the way out jumps from third to third.
    const third = left < 0.8 ? 2 : left < 1.6 ? 1 : 0;
    const a = -(lives ? third : 0) * ((PI * 2) / 3) + 0.05 * sin(dream * 9) * (lives ? 1 : 0);
    const [cx, cy, cz] = [-55.3, HALL.y + 5.9, 260.12];
    quick.beam([cx, cy, cz], [cx - 1.15 * sin(a), cy + 1.15 * cos(a), cz], 0.1, third === 2 && lives ? EMBER : L.ink.color, third === 2 && lives ? 1.2 : 0);
  }
  /** They lean out as he comes past, look at him, and draw back behind him. */
  function prompt({ w, dream, hero, dt }: Scene): void {
    if (w.s < S.prompt || w.s > S.barge) return;
    const on = w.beats.prompters!.begun !== null;
    NICHES.forEach(({ x, y, z, a }, i) => {
      const near = on && Math.hypot(hero.x - x, (hero.y + 1.4 - y) * 1.3, hero.z - z) < 4.6;
      const was = leans[i]!;
      leans[i] = was + ((near ? 1 : 0) - was) * (1 - Math.exp(-dt / (near ? 0.16 : 0.5)));
      if (was < 0.35 && leans[i]! >= 0.35) {
        kit.sound("sight-in", { x, y, z }, 0.9, 1.5 + 0.13 * ((i * 5) % 7));
        if (whispered++ % 3 === 0) kit.sound("teeth-chatter", { x, y, z }, 0.35, 0.6);
      }
      const k = leans[i]!;
      const looks = Math.atan2(hero.x - x, hero.z - z);
      prompter.put(m1.makeRotationY(a + turnTo(a, looks) * 0.7 * k).multiply(m2.makeRotationZ(0.16 * sin(dream * 2.1 + i))).setPosition(x + sin(a) * (0.12 + 0.95 * k), y + 0.05 * sin(dream * 5 + i), z + cos(a) * (0.12 + 0.95 * k)));
    });
  }
  function canal({ w, dream, mover, clock }: Scene, own: House): void {
    if (w.s < S.prompt || w.s > S.well) return;
    for (const name of ["barge", "ferry"] as const) {
      const at = mover(name);
      boats[name].at(at.x, at.y + 0.02 * sin(clock * 1.3), at.z);
      const t = own.below[name];
      if (t === null || t >= BARGES[name].seconds) continue;
      // Its wake: strokes of light that spread behind it.
      const [dx, dz, back] = name === "barge" ? [-1, 0, 3.1] : [0, -1, 3.1];
      for (let i = 0; i < 8; i++) {
        const k = (i / 8 + clock * 0.35) % 1;
        for (const s of [-1, 1]) {
          const [along, off] = [back + k * 4, s * (1 + k * 1.6)];
          quick.box([at.x + dx * along + dz * off, WATER + 0.06, at.z + dz * along + dx * off], name === "barge" ? [0.7, 0.02, 0.09] : [0.09, 0.02, 0.7], WET, 0.5 * (1 - k));
        }
      }
      if (w.time - creaks > 2.4) {
        creaks = w.time;
        kit.sound("boss-creak-2", at, 0.35, 0.8);
      }
    }
    SWEEPS.forEach(({ x, side }, i) => {
      const zone = own.below.swept === i + 1 ? w.zones.find(({ kind }) => kind === "sweep") : undefined;
      // Straight until its turn; then it leans back, and falls over the deck.
      const lean = !zone ? 0 : zone.t < zone.warn ? -0.28 * sin((zone.t / zone.warn) * PI * 0.5) : 1.35 * sin(min(1, (zone.t - zone.warn) / 0.2) * PI * 0.5);
      red.put(m1.makeRotationX(-side * lean).setPosition(x, WATER, 248.5 + side * 3.9));
    });
    LOCKS.forEach(({ x, y, z }, i) => {
      const knot = own.below.locks[i] ?? null;
      const fell = knot && "fell" in knot ? knot.fell : null;
      const down = fell === null ? 0 : min(6, 4.9 * fell * fell);
      if (down < 6) grate.put(m1.makeRotationZ(fell === null ? 0.02 * sin(dream * 1.4 + i) : 0.05).setPosition(-4 + (x + 4) * 0.25, y - down, z));
      if (fell === null) quick.beam([x, y, z], [x, -3.2, z], 0.06, L.rope.color);
    });
    const winch = own.below.winch[0] ?? null;
    if (!(winch && "fell" in winch)) {
      const at = mover("ferry");
      quick.beam([WINCH.x, WINCH.y, WINCH.z], [at.x - 1.9, at.y + 0.4, at.z - 2.4], 0.09, L.steel.color);
    }
  }
  function stalls({ w, dream, mover }: Scene, own: House): void {
    if (w.s < S.landing2 || w.s > S.caught + 12) return;
    const at = mover("crown");
    const { rises } = own.below;
    // Four ropes from its rim up into the dark; they pull tight as the bolts go.
    const free = own.below.bolts.filter((knot) => knot && "fell" in knot).length;
    if (own.chandelier !== null && w.beats.applause!.done !== null) BOLTS.forEach((bolt, i) => {
      const [dx, dz] = [bolt.x - RISE.x, bolt.z - RISE.z];
      const slack = rises === null ? (4 - free) * 0.12 * sin(dream * 2 + i) : 0;
      const [x, y, z] = [at.x + dx * 1.05, at.y + 0.7, at.z + dz * 1.05];
      quick.beam([x, y, z], [x + dx * 0.2 + slack, y + 6, z + dz * 0.2], 0.06, L.rope.color, free > i ? 0.25 : 0);
      quick.beam([x + dx * 0.2 + slack, y + 6, z + dz * 0.2], [x, 24, z], 0.06, L.rope.color, free > i ? 0.25 : 0);
      const knot = own.below.bolts[i] ?? null;
      if (!(knot && "fell" in knot) && rises === null) quick.beam([bolt.x, STALLS + 0.3, bolt.z], [bolt.x, bolt.y, bolt.z], 0.08, L.iron.color);
    });
    if (rises !== null && rises < RISE.seconds) {
      for (const s of [-1, 1]) quick.beam([at.x + s * 2.6, at.y - 0.1, at.z], [at.x + s * (2.6 + 0.4 * sin(dream * 29)), at.y - 1.4 - 0.5 * abs(sin(dream * 23)), at.z + 0.3 * cos(dream * 31)], 0.03, GOLD, 1.6);
      if (w.time - creaks > 1.6) {
        creaks = w.time;
        kit.sound("boss-creak-2", at, 0.9, 0.7);
        kit.shake(0.05);
      }
    }
  }

  return {
    show(scene, own) {
      if (!scene.w.off.has(BURST) && scene.w.s < S.salon) wall.put(m2.identity());
      hall(scene, own);
      prompt(scene);
      canal(scene, own);
      stalls(scene, own);
    },
    danger(zone) {
      if (zone.kind === "sweep") framed(kit, zone, zone.hw!, zone.hd!);
      else if (zone.kind === "claps") {
        const { x, hw, from, to } = CLAPS;
        const hot = zone.t < zone.warn ? 0.5 + 0.5 * (zone.t / zone.warn) : 1.25;
        for (const s of [-1, 1]) quick.box([x, STALLS + 0.06, zone.z + s * zone.hd!], [hw * 2, 0.05, 0.07], EMBER, hot);
        // Hands come up through the floor where the wave is now, and where it goes next.
        for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) {
          const z = zone.z - row * 1.42;
          if (z < to - 0.5 || z > from + 0.5) continue;
          const px = x - hw + 0.8 + i * 2 + (row % 2) * 0.9;
          if (px * px + (z - HOUSE.z) ** 2 > 22 ** 2) continue;
          const up = row ? 0.35 - row * 0.12 : zone.t < zone.warn ? 0.4 + 0.5 * (zone.t / zone.warn) : 1;
          gloves.at(px, STALLS - 0.62 + up * 0.9 + 0.06 * sin(zone.t * 26 + i), z, 0, 1);
        }
        for (let i = 0; i < 5; i++) quick.box([x + (i - 2) * 4.6, STALLS + 0.06, zone.z - 1.2 - 0.5 * floor((zone.t * 4) % 3)], [0.9, 0.04, 0.07], EMBER, hot * 0.6);
      }
    },
    happen(event) {
      const at: Vec3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "tick": return kit.sound("clock-tick", event, 1.5, 0.8), true;
        case "quarter": {
          kit.sound("stone", event, 1.1, 0.8);
          kit.sound("clock-tick", event, 1.6, 1.3);
          kit.shake(0.08);
          return true;
        }
        case "casts-off": return kit.sound("boss-creak-1", event, 0.8, 1.1), kit.sound("wave", event, 0.5, 0.6), true;
        case "lands": return kit.sound("pursuer-slam", event, 0.6, 0.8), kit.shake(0.15), true;
        case "sweep-warn": return kit.sound("sight-in", event, 1.1, 0.8), true;
        case "lock-hits": {
          kit.sound("strike", event, 1.2, 0.6);
          kit.shake(0.3);
          kit.burst(at, 18, GOLD, 5, 0.06, 8);
          return true;
        }
        case "claps-warn": return kit.sound("rise", event, 0.9, 0.8), true;
        case "crown-rises": {
          kit.sound("boss-creak-3", event, 1.3, 0.7);
          kit.shake(0.3);
          kit.burst([RISE.x, STALLS + 0.4, RISE.z], 30, L.glass.color, 5, 0.09, 9);
          return true;
        }
        case "crown-up": return kit.sound("clock-bell", event, 1.2, 0.84), kit.shake(0.12), true;
      }
      return false;
    },
  };
}
