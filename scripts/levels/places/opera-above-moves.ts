import { Matrix4 } from "three";
import { BREATH, BRIDGE, CHANGES, CLOTHS, LEAP, PLATE, RIM, TOP, TRUMPETS, TURRET } from "../../../src/levels/places/opera-above";
import { holdOf } from "../../../src/levels/places/opera-above-play";
import { S } from "../../../src/levels/places/opera-plan";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit } from "../things";
import { framed, type Make, type Moves } from "./opera-below-moves";
import { frameAt, L, orb, silk, tint } from "./opera-kit";
import { curl, spot } from "./opera-ground";

/** What moves in the third detour: mouths of pipes, trumpets, backcloths, planks on ropes, and the plate of the great curtain. */

const { sin, cos, PI, max, min } = Math;
const DEG = PI / 180;
const [EMBER, GOLD, BREATHES] = [hex("#ff4a22"), hex("#ffd75e"), hex("#cdb2ff")];

export function aboveMoves(kit: Kit, make: Make): Moves {
  const { quick } = kit;
  // A forest, a sea and a palace, each on its pole, with a weight in its hem.
  const cloths = CLOTHS.map(({ hw }, i) => make((m) => {
    for (const s of [1, -1]) {
      const f = frameAt(m, 0, 0, 0, s > 0 ? 0 : PI);
      const n = 14;
      const p = (k: number, y: number, out = 0): Vec3 => [-hw + (k * hw * 2) / n, y, 0.05 + 0.05 * sin(k * 1.7) + out];
      const [low, high] = [[tint(L.moss, 0.62), tint(L.navy, 1.1)], [tint(L.teal, 0.85), tint(L.violet, 0.95)], [tint(L.wine, 1.1), tint(L.rose, 0.92)]][i]! as [typeof L.moss, typeof L.moss];
      const ids = [m.freshId(), m.freshId()];
      for (let k = 0; k < n; k++) {
        f.sheet([p(k, 0.1), p(k + 1, 0.1), p(k + 1, 2.4), p(k, 2.4)], [0, 0, 1], { ...low, id: ids[0]! });
        f.sheet([p(k, 2.4), p(k + 1, 2.4), p(k + 1, 5.4), p(k, 5.4)], [0, 0, 1], { ...high, id: ids[1]! });
      }
      if (i === 0) for (let t = 0; t < 6; t++) {
        const x = -hw + 0.6 + t * 1;
        f.box(x, 0.1, 0.12, 0.22, 3, 0.03, tint(L.walnut, 0.95));
        for (let r = 0; r < 3; r++) spot(f, x + 0.16 * (r - 1), 2.7 + r * 0.62, 0.14 + r * 0.008, 0.72 - r * 0.12, tint(L.moss, 0.85 + 0.35 * ((t + r) % 3)), 9);
      } else if (i === 1) {
        for (let r = 0; r < 3; r++) for (let t = 0; t < 4; t++) curl(f, -hw + 0.8 + t * 1.5 + (r % 2) * 0.4, 0.8 + r * 0.72, 0.13 + r * 0.004, 0.55, [L.sky, L.ivory, L.lilac][r]!, 0.12, 1.4);
        spot(f, 1.2, 4.3, 0.13, 0.62, { ...L.lamp, glow: 0.7 }, 14);
      } else for (let t = 0; t < 4; t++) {
        const x = -hw + 0.85 + t * 1.5;
        f.box(x, 0.4, 0.12, 0.9, 2.4, 0.03, tint(L.ink, 1.3));
        spot(f, x, 2.8, 0.137, 0.45, tint(L.ink, 1.3), 12);
        for (const e of [-1, 1]) f.box(x + e * 0.62, 0.2, 0.14, 0.16, 3.6, 0.05, L.marble);
      }
    }
    for (const y of [0, 5.36]) m.bar([-hw - 0.1, y + 0.06, 0], [hw + 0.1, y + 0.06, 0], 0.09, y ? L.walnut : L.iron, 6);
  }));
  const plank = make((m) => {
    for (let i = 0; i < 6; i++) m.box(-1.5 + i * 0.6, -0.12, 0, 0.55, 0.12, BRIDGE.hw * 2, tint(L.pine, 0.8 + 0.12 * (i % 2)), "");
    for (const s of [-1, 1]) m.bar([-1.8, -0.14, s * 1.5], [1.8, -0.14, s * 1.5], 0.07, L.rope, 5);
  }, BRIDGE.planks.length);
  const plate = make((m) => {
    for (let i = 0; i < 10; i++) m.box(0, -0.12, -PLATE.hd + 0.32 + i * 0.64, PLATE.hw * 2, 0.12, 0.6, tint(L.steel, 0.86 + 0.12 * (i % 2)), "");
    for (const s of [-1, 1]) {
      m.box(s * (PLATE.hw - 0.08), -0.5, 0, 0.16, 0.5, PLATE.hd * 2, L.iron, "");
      m.box(0, -0.5, s * (PLATE.hd - 0.08), PLATE.hw * 2, 0.5, 0.16, L.iron, "");
      for (let i = 0; i < 4; i++) m.box(1.9, i * 0.2, s * 2.3, 0.9, 0.18, 0.6, i % 2 ? L.steel : L.iron, "");
    }
    for (const [a, b] of [[-1, 1], [1, 1]] as const) m.bar([a * 1.4, 0.015, -b * 1.4], [-a * 1.4, 0.015, b * 1.4], 0.05, L.brass, 3);
  });
  const curtain = make((m) => {
    silk(m, 1, 12, 13, [L.wine, L.crimson, tint(L.scarlet, 0.92)], { stretch: 3.4, swell: 0.2 });
    orb(m, 0, 0.2, 0.2, 0.05, L.gilt, 5);
  });
  const [m1, m2] = [new Matrix4(), new Matrix4()];
  let creaks = 0;

  return {
    show({ w, dream, mover }, own) {
      const mine = own.above;
      if (w.s > S.turret && w.s < S.east) {
        const { change, changes } = mine;
        const on = w.beats["scene-change"]!;
        CLOTHS.forEach(({ id, x, z, hw }, i) => {
          const down = !w.off.has(id);
          const k = changes ? min(1, change / 0.5) : 1;
          const y = 6.6 * (down ? 1 - k * k : k * k);
          cloths[i]!.at(x, TOP + y, z);
          for (const s of [-1, 1]) quick.beam([x + s * hw * 0.8, TOP + y + 5.4, z], [x + s * hw * 0.8, TOP + 14, z], 0.035, L.rope.color);
          // Where one comes down next, the floor says so.
          const soon = CHANGES.every - change;
          if (on.begun !== null && on.done === null && !down && soon < CHANGES.warn) quick.box([x, TOP + 0.06, z], [hw * 2, 0.05, 0.12], EMBER, 0.6 + 0.6 * (1 - soon / CHANGES.warn));
        });
      }
      if (w.s > S.turret && w.s < S.weight + 14) {
        BRIDGE.planks.forEach((x, i) => {
          const state = mine.planks[i]!;
          const hold = state.left === null ? 1 : holdOf(state);
          const shakes = (1 - hold) * 0.09;
          const fell = state.gone === null ? 0 : state.gone;
          const y = TOP - 0.01 - 4.9 * fell * fell;
          if (y > -4) plank.put(m1.makeRotationZ(shakes * sin(dream * 41 + i) + fell * 1.1 * (i % 2 ? 1 : -1)).setPosition(x, y + shakes * 0.4 * sin(dream * 53), BRIDGE.z));
          if (fell) return;
          for (const s of [-1, 1]) {
            const [az, hot] = [BRIDGE.z + s * 1.75, hold < 1];
            quick.beam([x - 1.8, TOP + 1.05, az], [x + 1.8, TOP + 1.05, az], 0.05, hot ? EMBER : L.rope.color, hot ? 1 : 0);
            quick.beam([x - 1.7, TOP, az], [x - 1.7, TOP + 1.05, az], 0.035, L.rope.color);
            quick.beam([x, TOP + 1.05, az], [x * 0.96, TOP + 11, az], 0.03, L.rope.color);
          }
          if (hold < 1) for (const s of [-1, 1]) quick.box([x, TOP + 0.04, BRIDGE.z + s * 1.72], [3.4, 0.04, 0.07], EMBER, 0.7 + 0.6 * (1 - hold));
        });
        // From where he leaps, and to where.
        for (const at of [LEAP.from, LEAP.to]) for (let i = 0; i < 3; i++) quick.box([at.x + (at === LEAP.from ? 0.42 : -0.42) + (i - 2) * 0.26, TOP + 0.03, BRIDGE.z], [0.08, 0.03, 3.1], GOLD, 0.7 + 0.5 * sin(dream * 5 - i * 1.4));
      }
      if (w.s < S.bridge || w.s > S.stage) return;
      const at = mover("plate");
      plate.at(at.x, at.y, at.z);
      for (const s of [-1, 1]) for (const t of [-1, 1]) quick.beam([at.x + s * 2.6, at.y, at.z + t * 3], [at.x + s * 0.4, at.y + 3.4, at.z + t * 3], 0.05, L.steel.color);
      for (const t of [-1, 1]) quick.beam([at.x, at.y + 3.4, at.z + t * 3], [at.x, TOP + 7, at.z + t * 3], 0.07, L.steel.color);
      // As he goes down the great curtain goes up beside him.
      curtain.put(m1.makeRotationY(PI / 2).multiply(m2.makeScale(3.4, 1, 1)).setPosition(20.9, (TOP - at.y) * 1.15 - 1, PLATE.z - 0.4));
      const { sinks } = mine;
      if (sinks === null || sinks >= PLATE.seconds) return;
      if (w.time - creaks > 1.8) {
        creaks = w.time;
        kit.sound("boss-creak-2", at, 0.6, 0.62);
        kit.shake(0.04);
      }
      if (sin(dream * 6) > 0.6) for (const s of [-1, 1]) quick.beam([at.x + s * 2.9, at.y + 0.2, at.z + 3.2 * s], [at.x + s * 2.5, at.y + 1.1 + 0.4 * sin(dream * 23), at.z + 3.2 * s], 0.03, GOLD, 1.6);
    },
    danger(zone) {
      const on = zone.t >= zone.warn;
      const warm = min(1, zone.t / zone.warn);
      if (zone.kind === "scale") {
        framed(kit, zone, zone.hw!, zone.hd!);
        const a = Math.atan2(zone.x - TURRET.x, zone.z - TURRET.z);
        const p = (r: number, up: number, side = 0): Vec3 => [TURRET.x + sin(a) * r + cos(a) * side, zone.y + up, TURRET.z + cos(a) * r - sin(a) * side];
        // The collar on the wall glows before the mouth sings.
        for (let i = 0; i < 12; i++) {
          const [b, c] = [(i * PI) / 6, ((i + 1) * PI) / 6];
          quick.beam(p(9.3, 1.15 + 0.84 * cos(b), 0.84 * sin(b)), p(9.3, 1.15 + 0.84 * cos(c), 0.84 * sin(c)), 0.09, EMBER, 0.3 + warm);
        }
        if (!on) return;
        const k = (zone.t - zone.warn) / zone.lasts;
        for (let i = 0; i < 16; i++) {
          const r = 9.2 - 4.8 * min(1, k * 1.8 + ((i * 0.37) % 1) * 0.5);
          quick.beam(p(r, 0.4 + ((i * 0.61) % 1) * 1.6, sin(i * 2.7) * 0.7), p(r + 1.1, 0.5 + ((i * 0.61) % 1) * 1.5, sin(i * 2.7) * 0.62), 0.05, i % 3 ? BREATHES : EMBER, 1.3 * (1 - k * 0.6));
        }
      } else if (zone.kind === "trumpet") {
        const deg = TRUMPETS[zone.by + 10]!;
        const p = (d: number, r: number, up = 0.06): Vec3 => [RIM.x + sin((deg + d) * DEG) * r, TOP + up, RIM.z + cos((deg + d) * DEG) * r];
        const hot = on ? 1.3 : 0.5 + 0.6 * warm;
        for (const s of [-1, 1]) quick.beam(p(s * BREATH.half, RIM.r0 + 0.2), p(s * BREATH.half, RIM.r1 - 0.2), 0.08, EMBER, hot);
        for (const r of [RIM.r0 + 0.2, RIM.r1 - 0.2]) quick.beam(p(-BREATH.half, r), p(BREATH.half, r), 0.08, EMBER, hot);
        for (let i = 0; i < 10; i++) {
          const [b, c] = [(i * PI) / 5, ((i + 1) * PI) / 5];
          const q = 0.9;
          quick.beam(p((q * sin(b)) / 0.44, 25.2, 1.85 + q * cos(b)), p((q * sin(c)) / 0.44, 25.2, 1.85 + q * cos(c)), 0.09, EMBER, hot);
        }
        if (!on) {
          // It draws breath: streaks run back into its bell.
          for (let i = 0; i < 7; i++) {
            const k = (i / 7 + zone.t * (0.5 + warm)) % 1;
            quick.beam(p(sin(i * 2.4) * 4 * (1 - k), 20 + 5 * k, 0.4 + 1.3 * k), p(sin(i * 2.4) * 4 * (1 - k), 20.8 + 5 * k, 0.5 + 1.3 * k), 0.045, BREATHES, 0.8 * warm);
          }
          return;
        }
        const k = (zone.t - zone.warn) / zone.lasts;
        for (let i = 0; i < 26; i++) {
          const r = max(8, 25 - 15 * min(1, k * 1.5 + ((i * 0.37) % 1) * 0.4));
          const [d, up] = [sin(i * 2.7) * 5, 0.4 + ((i * 0.61) % 1) * 2];
          quick.beam(p(d, r, up), p(d, r + 1.7, up), 0.05, i % 3 ? BREATHES : EMBER, 1.3 * (1 - k * 0.7));
        }
      }
    },
    happen(event) {
      const at: Vec3 = [event.x, event.y, event.z];
      switch (event.what) {
        // A scale of nine notes: the higher the mouth, the higher its bell.
        case "scale-warn": return kit.sound("clock-bell", event, 0.7, 0.75 * 2 ** (max(0, event.y - 6) / 12)), true;
        case "chord": return kit.sound("rise", event, 1.2, 0.5), kit.shake(0.06), true;
        case "trumpet-warn": return kit.sound("rise", event, 0.9, 0.7), true;
        case "change-warn": return kit.sound("clock-bell", event, 1.1, 1.5), true;
        case "change": return kit.sound("dodge", event, 1.4, 0.4), kit.sound("boss-snap", event, 0.7, 0.7), kit.shake(0.08), true;
        case "bridge-whole": return kit.sound("boss-creak-1", event, 0.8, 1.2), true;
        case "plank": {
          kit.sound("boss-snap", event, 1.2, 0.9);
          kit.shake(0.14);
          kit.burst(at, 12, L.rope.color, 3, 0.09, 8);
          return true;
        }
        case "plate": return kit.sound("boss-creak-3", event, 1, 0.7), kit.shake(0.2), true;
      }
      return false;
    },
  };
}
