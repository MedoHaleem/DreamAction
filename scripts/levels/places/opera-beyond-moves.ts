import { Matrix4 } from "three";
import { BEAM, GLASS_DOOR, LOADS, OVERHEAD, REVUE, ROOF, SHIP, STACKS, WAVES } from "../../../src/levels/places/opera-beyond";
import { beamAt, crestsAt } from "../../../src/levels/places/opera-beyond-play";
import { S, THUNDER } from "../../../src/levels/places/opera-plan";
import { ballAt } from "../../../src/levels/places/opera-thunder";
import { fallOf } from "../../../src/levels/places/opera-tools";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit } from "../things";
import type { Make, Moves } from "./opera-below-moves";
import { mass } from "./opera-chamber";
import { shelves } from "./opera-dress";
import { turntable } from "./opera-dance";
import { sweep } from "./opera-ground";
import { around, fine, frameAt, L, orb, siteOf, tint } from "./opera-kit";

/** What moves in the second detour: a mirror that is a door, stacks on rails, waves of board, a deck that tips, leaping planks, and the ballroom that hangs from its own floor. */

const { sin, cos, PI, min, abs } = Math;
const [EMBER, AMBER, GOLD, MOON] = [hex("#ff4a22"), hex("#ffb02e"), hex("#ffd75e"), hex("#cfe2ff")];

/** Her aria, in half tones. */
const TUNE = [0, 4, 7, 12, 11, 7, 9, 5, 4, 2, 11] as const;

export function beyondMoves(kit: Kit, make: Make): Moves {
  const { quick } = kit;
  /** The lamps on the rail of the golden stair that its notes have lit. */
  const lamps = sweep(REVUE, REVUE.r1 - 0.1, 290, 628, 26, 0.2, 9).filter((_, i) => i % 2 === 0);
  const lit = new Set<Vec3>();
  let notes = 0;
  // Its zero is its hinge.
  const door = make((m) => {
    for (const s of [1, -1]) {
      const f = frameAt(m, 2.1, 0, 0, s > 0 ? 0 : PI);
      f.box(0, 0.1, 0.03, 3.9, 5.4, 0.05, s > 0 ? L.oak : tint(L.violet, 0.8));
      if (s < 0) f.sheet([[-1.3, 0.3, 0.08], [-0.5, 0.3, 0.08], [1.2, 5.2, 0.08], [0.4, 5.2, 0.08]], [0, 0, 1], { ...L.sky, glow: 0.3 });
      for (const e of [-1, 1]) f.box(e * 2, 0, 0.05, 0.2, 5.6, 0.14, L.gilt, { bevel: 0.04 });
      for (const y of [0, 5.42]) f.box(0, y, 0.05, 4.2, 0.18, 0.14, L.gilt, { bevel: 0.04 });
    }
  });
  const stacks = STACKS.map(({ hw, hd, high }, i) => make((m) => {
    const site = { ...siteOf(90 + i), mesh: m };
    m.box(0, 0.08, 0, hw * 2, high - 0.08, hd * 2 - 0.44, tint(L.walnut, 0.8));
    for (const s of [1, -1]) shelves(site, frameAt(m, 0, 0.06, s * (hd - 0.24), s > 0 ? 0 : PI), hw * 2 - 0.1, high - 0.12, i);
    for (const s of [-1, 1]) m.box(s * hw, 0.05, 0, 0.12, high, hd * 2, L.walnut, "");
    m.box(0, high - 0.06, 0, hw * 2 + 0.2, 0.14, hd * 2 + 0.16, L.brass, "");
    for (const x of [-hw + 0.5, hw - 0.5]) for (const z of [-0.32, 0.32]) m.lathe(x, 0, z, [[0.12, 0], [0.12, 0.1], [0, 0.1]], L.iron, 8);
    m.bar([0, high, 0], [0, high + 0.35, 0], 0.06, L.iron, 6);
  }));
  // One crest: three boards cut like a wave, one behind the other, that lean the way they roll.
  const crest = make((m) => {
    for (const [z, look, k] of [[-0.42, L.navy, 1], [0, L.teal, 1.12], [0.42, L.blue, 0.94]] as const) {
      const f = frameAt(m, 0, 0, z, 0);
      const n = 12;
      const top = (i: number): Vec3 => {
        const u = i / n;
        return [-1.7 + u * 3.2 + 0.5 * sin(u * PI), 1.42 * k * sin(u * PI) ** 1.5 + 0.12, 0];
      };
      for (let i = 0; i < n; i++) {
        const [a, b] = [top(i), top(i + 1)];
        m.twoSided(f.at(a[0], 0, 0), f.at(b[0], 0, 0), f.at(...b), f.at(...a), look);
        f.bar([a[0], a[1], 0], [b[0], b[1], 0], 0.055, fine(L.ivory), 5);
      }
      // It curls over at its front.
      f.bar([0.62, 1.4 * k, 0], [1.05, 1.22 * k, 0], 0.075, fine(L.ivory), 5);
      f.bar([1.05, 1.22 * k, 0], [1.02, 0.96 * k, 0], 0.06, fine(L.ivory), 5);
    }
  }, WAVES.length * 2);
  const deck = make((m) => {
    const ids = [m.freshId(), m.freshId()];
    for (let i = 0; i < 20; i++) m.box(-SHIP.hw + ((i + 0.5) * SHIP.hw) / 10, -0.16, 0, SHIP.hw / 10 - 0.025, 0.16, SHIP.hd * 2 - 0.1, { ...tint(L.pine, 0.76 + 0.1 * (i % 2)), id: ids[i % 2]! }, "");
    for (const z of [-4.4, 4.4]) m.box(0, 0.001, z, 3, 0.05, 0.12, L.brass, "");
    for (const s of [-1, 1]) m.lathe(s * 3.9, 0, -4.9, [[0.36, 0], [0.42, 0.34], [0.36, 0.7], [0, 0.7]], fine(L.oak), 10);
  });
  const wind = make((m) => {
    for (const z of [-0.95, 0.95]) m.wire(Array.from({ length: 17 }, (_, i): Vec3 => [1.2 * sin((i * PI) / 8), 1.2 * cos((i * PI) / 8), z]), 0.08, L.walnut, 6);
    around(14, (a) => m.bar([1.2 * sin(a), 1.2 * cos(a), -1], [1.2 * sin(a), 1.2 * cos(a), 1], 0.07, L.pine, 5));
    around(4, (a) => m.bar([0, 0, 0.95], [1.2 * sin(a), 1.2 * cos(a), 0.95], 0.05, L.walnut, 4));
    m.bar([0, 0, -1.3], [0, 0, 1.3], 0.08, L.iron, 6);
  });
  const rain = make((m) => {
    m.bar([0, 0, -1.42], [0, 0, 1.42], 0.72, tint(L.teal, 1.1), 12);
    for (const z of [-1.3, -0.45, 0.45, 1.3]) m.wire(Array.from({ length: 13 }, (_, i): Vec3 => [0.76 * sin((i * PI) / 6), 0.76 * cos((i * PI) / 6), z]), 0.05, L.brass, 5);
  });
  const plank = make((m) => m.box(0, -0.09, 0, 0.84, 0.12, 1.86, tint(L.pine, 1.05), ""), 8);
  const load = make(mass, LOADS.length);
  const ceiling = make((m) => {
    turntable(m);
    // Chairs and small tables that nobody took away when the room was turned over.
    for (let i = 0; i < 13; i++) {
      const [a, r] = [i * 2.4, 5 + (i % 3) * 2.4];
      const f = frameAt(m, sin(a) * r, 0, cos(a) * r, a * 1.7);
      if (i % 4 === 0) {
        m.lathe(...f.at(0, 0, 0), [[0.3, 0], [0.05, 0.1], [0.05, 0.8], [0.6, 0.86], [0.6, 0.92], [0, 0.92]], fine(L.ivory), 12);
        continue;
      }
      f.box(0, 0.44, 0, 0.46, 0.08, 0.46, L.scarlet);
      for (const s of [-1, 1]) for (const t of [-1, 1]) f.bar([s * 0.2, 0, t * 0.2], [s * 0.2, 0.44, t * 0.2], 0.026, L.gilt, 4);
      f.box(0, 0.5, -0.22, 0.44, 0.6, 0.05, L.gilt);
    }
  });
  const rim = make((m) => {
    for (let i = 0; i < 48; i++) {
      const [a, b] = [i, i + 1].map((k) => (k * PI) / 24) as [number, number];
      for (const [r0, r1, look] of [[10.6, 13.4, tint(L.oak, 1.1)], [13.4, 16.6, tint(L.walnut, 1.25)]] as const) m.quad([sin(a) * r1, 0, cos(a) * r1], [sin(b) * r1, 0, cos(b) * r1], [sin(b) * r0, 0, cos(b) * r0], [sin(a) * r0, 0, cos(a) * r0], i % 2 ? look : tint(look, 0.86), [0, 1, 0]);
    }
  });
  // The pool of the limelight: strokes that lie in a round, and a lamp on a bracket from which it comes.
  const pool = make((m) => {
    for (const [r, n, look, wide] of [[3.3, 34, { ...L.lamp, glow: 1.1 }, 0.09], [2.7, 24, { ...L.ivory, glow: 0.55 }, 0.13], [1.9, 18, { ...L.ivory, glow: 0.6 }, 0.14], [1.0, 11, { ...L.lamp, glow: 0.7 }, 0.14]] as const) around(n, (a, i) => {
      const long = ((PI * 2 * r) / n) * (0.36 + 0.1 * (i % 3));
      m.turnedBox(sin(a) * r, 0.012, cos(a) * r, long * 2, 0.012, wide * 2, a, look);
    });
  });
  // What lies below each of the last lamps: candlelight in loose strokes, thickest in the middle.
  const candlelight = make((m) => {
    for (const [r, n, glow, wide] of [[3.4, 26, 0.16, 0.07], [2.7, 24, 0.26, 0.11], [2, 20, 0.36, 0.14], [1.3, 14, 0.5, 0.16], [0.6, 7, 0.62, 0.17]] as const) around(n, (a, i) => {
      const long = ((PI * 2 * r) / n) * (0.3 + 0.12 * (i % 3));
      const q = r + 0.16 * sin(i * 2.4);
      m.turnedBox(sin(a) * q, 0.01, cos(a) * q, long * 2, 0.01, wide * 2, a, { ...L.ivory, color: hex("#e8b27a"), glow });
    });
  }, 3);
  const limelight = make((m) => {
    m.lathe(0, 0, 0, [[0.12, 0.7], [0.4, 0.5], [0.46, 0], [0.4, -0.06]], L.brass, 12);
    orb(m, 0, 0.04, 0, 0.3, L.lamp, 9);
  });
  const [m1, m2, m3] = [new Matrix4(), new Matrix4(), new Matrix4()];
  let [spoke, was] = [0, -1];

  return {
    show({ w, dream, mover, clock, hero }, own) {
      const mine = own.beyond;
      if (w.s > S.wardrobe && w.s < S.quay) {
        // Shut it is one mirror among sixteen; open it stands back against the boards of the passage.
        const at = w.beats.canon!.done;
        const open = w.off.has(GLASS_DOOR.id) ? min(1, at === null || at === 0 ? 1 : (w.time - at) / 1.4) : 0;
        door.put(m1.makeRotationY(-1.62 * open).setPosition(-GLASS_DOOR.hw, 0, GLASS_DOOR.z));
      }
      if (w.s > S.dance && w.s < S.dummies) STACKS.forEach(({ id, z, hw, x, to }, i) => {
        const at = mover(id);
        stacks[i]!.at(at.x, 0, z);
        const brake = mine.brakes[i] ?? null;
        if (!(brake && "fell" in brake) || brake.fell > STACKS[i]!.seconds) return;
        // While it runs its front burns, and so does the way it has before it.
        const way = Math.sign(mine.at[i] ? to - x : x - to);
        quick.box([at.x + way * (hw + 0.08), 1.7, z], [0.07, 3.2, 1.06], EMBER, 1.1);
        for (const s of [-1, 1]) quick.box([at.x + way * (hw + 2.2), 0.06, z + s * 0.55], [4.2, 0.05, 0.07], EMBER, 1.2);
      });
      if (w.s > S.dummies && w.s < S.over) {
        WAVES.forEach(({ z, way, r }, i) => {
          for (const at of crestsAt(i, dream)) {
            // It rises out of the boards at one side and goes down into them at the other.
            const k = min(1, (8.2 - abs(at.x + 50)) / 1.3);
            if (k <= 0) continue;
            crest.put(m1.makeRotationY(way > 0 ? 0 : PI).multiply(m2.makeScale(0.92, k, 0.92)).setPosition(at.x, 0.03 * sin(dream * 5), z));
            if (abs(z - hero.z) < 4.5) {
              quick.box([at.x + way * (r + 0.5), 0.05, z], [0.07, 0.05, 1.7], EMBER, 1.1);
              for (const s of [-1, 1]) quick.box([at.x + way * 0.35, 0.05, z + s * 0.86], [1.7, 0.05, 0.07], EMBER, 0.85);
            }
          }
        });
        const { rise = 0 } = mine.deck;
        deck.put(m1.makeRotationX(-Math.atan(rise / (SHIP.hd * 2))).setPosition(SHIP.x, SHIP.y, SHIP.z));
      }
      if (w.s > S.sea && w.s < S.store) {
        const near = w.s > S.ashore ? 1 : 0.3;
        wind.put(m1.makeRotationY(PI / 2).multiply(m2.makeRotationZ(-clock * 1.4 * near)).setPosition(-54, 1.6, 395.6));
        rain.put(m1.makeRotationZ(0).multiply(m2.makeRotationZ(clock * 0.9 * near)).setPosition(-45, 1.1, 390));
        if (near === 1) {
          for (let i = 0; i < 4; i++) quick.beam([-55 + 0.98, 1.6, 385.8 + i * 0.46], [-54.8 + 0.98, 1.75 + 0.3 * abs(sin(clock * 5 + i * 1.6)), 385.8 + i * 0.46], 0.12, L.pine.color);
          const beat = Math.floor(clock / 1.9);
          if (beat !== was && w.s > S.noises - 4 && w.s < S.over) {
            was = beat;
            const [name, x, z, loud, pace] = ([["wave", -54, 395.6, 0.7, 0.45], ["wave", -45, 390, 0.45, 1.8], ["stone", -55, 386.6, 0.5, 1.7]] as const)[beat % 3]!;
            kit.sound(name, { x, y: 1.5, z }, loud, pace);
          }
        }
      }
      if (w.s > S.noises && w.s < S.revue) THUNDER.lanes.forEach((z, lane) => {
        const { at, in: soon } = ballAt(lane, dream);
        const hot = at ? 1.2 : soon < THUNDER.warn ? 0.4 + 0.7 * (1 - soon / THUNDER.warn) : 0;
        if (hot) for (const s of [-1, 1]) quick.box([ROOF.x, ROOF.y + 0.06, z + s * 0.98], [18.8, 0.05, 0.08], EMBER, hot);
        if (!at) return;
        // The boards over the ball leap up one after another, highest where it is.
        for (let i = -1; i <= 1; i++) plank.put(m1.makeRotationZ(-i * 0.34).setPosition(at.x + i * 0.88, ROOF.y + 0.14 + 0.42 * (1 - abs(i) * 0.62), z));
        quick.hoop([at.x, ROOF.y + 0.05, z], 0.95, 0.07, EMBER, 1.3, 16);
        if (w.time - spoke > 1.1 && w.hero.on?.tag === "roof") {
          spoke = w.time;
          kit.sound("pursuer-charge", { x: at.x, y: ROOF.y, z }, 0.7, 0.55);
        }
      });
      if (w.s > S.over && w.s < S.round) LOADS.forEach(({ x, z, up, knot, r }, i) => {
        const { bolt, fell } = mine.loads[i]!;
        const lands = fallOf(up);
        const y = fell === null ? up : up * (1 - min(1, fell / lands) ** 2);
        load.put(m1.makeRotationY(0.3 * i).multiply(m2.makeScale(1, fell !== null && fell >= lands ? 0.55 : 1, 1)).setPosition(x, y, z));
        quick.beam([x, fell === null ? y + knot : up + knot + 1, z], [x, 13, z], 0.06, L.rope.color);
        if (bolt !== null) quick.hoop([x, 0.05, z], r, 0.06, AMBER, 0.6 + 0.3 * sin(dream * 4), 30);
      });
      for (const [x, y, z] of lit) for (let i = 0; i < 3; i++) {
        const [a, r] = [dream * 0.7 + (i * PI) / 3, 0.36 + 0.05 * sin(dream * 7 + x)];
        quick.beam([x - sin(a) * r, y + 1.12 - cos(a) * r, z], [x + sin(a) * r, y + 1.12 + cos(a) * r, z], 0.045, GOLD, 2.2);
      }
      if (w.s < S.overhead - 14 || w.s > S.round + 6) return;
      // The dancing floor is over him now, and still it turns.
      m3.makeRotationX(PI);
      ceiling.put(m1.makeRotationY(dream * 0.09).multiply(m3).setPosition(OVERHEAD.x, 16.2, OVERHEAD.z));
      rim.put(m1.copy(m3).setPosition(OVERHEAD.x, 16.2, OVERHEAD.z));
      if (w.beats["last-lamps"]!.begun !== null && w.beats["last-lamps"]!.done === null) {
        for (const foe of w.foes) if (foe.who === "lustre") candlelight.at(foe.x, OVERHEAD.y + 0.03, foe.z, dream * 0.3 + foe.id);
      }
      if (w.beats.limelight!.begun === null || w.beats.limelight!.done !== null) return;
      const beam = beamAt(dream);
      const lamp: Vec3 = [OVERHEAD.x - 0.4 * (beam.x - OVERHEAD.x), 15.2, OVERHEAD.z - 0.4 * (beam.z - OVERHEAD.z)];
      limelight.at(...lamp);
      pool.at(beam.x, beam.y + 0.03, beam.z, dream * 0.4);
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6 + dream * 0.15;
        quick.beam(lamp, [beam.x + sin(a) * BEAM.r, beam.y + 0.05, beam.z + cos(a) * BEAM.r], 0.035, i % 3 ? MOON : GOLD, 0.5);
      }
      quick.hoop([beam.x, beam.y + 0.06, beam.z], BEAM.r, 0.08, GOLD, 0.9, 30);
    },
    danger: () => {},
    happen(event) {
      switch (event.what) {
        case "note": {
          // A bell in the stair, and the lamp beside him lights up.
          const gap = ([x, y, z]: Vec3): number => Math.hypot(x - event.x, (y - event.y) * 2, z - event.z);
          const lamp = lamps.reduce((best, one) => (gap(one) < gap(best) ? one : best));
          kit.sound("clock-bell", event, 0.95, 0.9 * 2 ** (TUNE[notes++ % TUNE.length]! / 12));
          kit.burst([lamp[0], lamp[1] + 1.12, lamp[2]], 9, GOLD, 2, 0.06, 4);
          lit.add(lamp);
          return true;
        }
        case "no-note": return kit.sound("fizzle", event, 0.6, 0.6), lit.clear(), (notes = 0), true;
        case "stack-runs": {
          kit.sound("stone", event, 1.2, 0.7);
          kit.sound("boss-sweep", event, 0.9, 0.8);
          kit.burst([event.x, 0.4, event.z], 12, L.ivory.color, 3, 0.12, 5);
          return true;
        }
      }
      return false;
    },
  };
}
