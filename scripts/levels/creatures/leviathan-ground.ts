import type { Leviathan } from "../../../src/levels/foes/leviathan";
import { crawlDoing, crawlers, crawlOf, FLOOD, lyingOf } from "../../../src/levels/foes/leviathan-beached";
import { bodyOf, CRAWL_WHEN, LANTERNS, LONG } from "../../../src/levels/foes/leviathan-crawl";
import { byHead, HEAD, type Spine } from "../../../src/levels/foes/leviathan-curve";
import { ahead, type Happening, type Spot, type World, type Zone } from "../../../src/levels/world";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Kit, Thing } from "../things";
import { choosesFall, fallAt } from "./leviathan-fall";
import { SURF } from "./leviathan-effects";

/** The Leviathan on dry ground: the outlines of its dangers there, the flood, and what its body does to the stones and to the ear. */

const [EMBER, HOT, DULL, AMBER, FOAM, PALE, IRON, STONE] = ["#ff4a22", "#ff8a4a", "#8a2412", "#ffb02e", "#d6ebe4", "#8fc4be", "#4a5750", "#8a8fa0"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];

export interface Tools {
  put(thing: Thing, x: number, y: number, z: number, turn: number, wide: number, high?: number, deep?: number): void;
  splash(at: Spot, wide: number, high: number, lasts?: number): void;
  frame(zone: Zone, glow: number, wide?: number): (left: number, front: number, up?: number) => [number, number, number];
  surf: Thing;
}

export const DRAWN = ["leviathan-thrash", "leviathan-whip", "leviathan-flood"] as const;
export function createGround({ quick, burst, sound, shake }: Kit, { put, splash, frame, surf }: Tools) {
  let [spray, trod, heard] = [0, 0, 0];
  let dying: { foe: Leviathan; t: number } | null = null;
  const placeOf = (foe: Leviathan, spine: Spine, down: number): Spot => {
    const { p } = spine.at(down);
    return ahead(foe, p[2], p[0], p[1]);
  };
  const spineNow = (foe: Leviathan): Spine => bodyOf(lyingOf(foe), crawlOf(foe));
  /** Chevrons that point the way something will go. */
  const points = (at: ReturnType<Tools["frame"]>, left: number, front: number, turn: number, glow: number, size = 0.75): void => {
    for (const side of [-1, 1]) quick.box(at(left + side * size * 0.36, front - size * 0.3), [size, 0.02, 0.12], EMBER, glow, [0, turn + side * 0.75, 0]);
  };

  return {
    /** Answers whether it is one of its own. */
    showZone(zone: Zone): boolean {
      const near = Math.min(1, zone.t / zone.warn);
      const on = zone.t >= zone.warn;
      const glow = on ? 2 : 0.7 + near * 0.9;
      const [hw, hd, turn] = [zone.hw ?? 1, zone.hd ?? 1, zone.turn ?? 0];
      switch (zone.kind) {
        case "leviathan-thrash": {
          const at = frame(zone, glow, 0.1);
          // The lane fills up from its chest to the end as the time runs out.
          quick.box(at(0, -hd + hd * near, 0.025), [hw * 1.86, 0.015, hd * 2 * near], DULL, 0.45, [0, turn, 0]);
          for (let front = -hd + 1.1; front < hd - 0.2; front += 1.7) points(at, 0, front, turn, glow * (0.45 + 0.75 * Math.max(0, Math.sin(zone.t * 13 - front * 1.4))), 1.15);
          return true;
        }
        case "leviathan-whip": {
          const at = frame(zone, glow, 0.09);
          // The tail comes round from behind: arcs run forwards, and the last of them outermost.
          for (const [n, far] of [0.3, 0.62, 0.94].entries()) for (let i = 0; i < 9; i++) {
            const front = -hd + ((i + 0.5) / 9) * hd * 2;
            const lit = Math.max(0, 1 - Math.abs((zone.t * 1.6 + n * 0.12) % 1.2 - (i + 0.5) / 9) * 4);
            quick.box(at((far * 2 - 1) * hw * 0.92, front), [0.12, 0.02, hd * 0.16], EMBER, glow * (0.25 + lit), [0, turn, 0]);
          }
          return true;
        }
        case "leviathan-flood": {
          if (!on) {
            const at = frame(zone, glow, 0.08);
            const many = Math.max(1, Math.round(hw / 1.1));
            for (let i = 0; i < many; i++) points(at, -hw + ((i + 0.5) / many) * hw * 2, 0.8 + near * 1.2, turn, glow * 0.8);
            // It already trickles down the wall.
            if (Math.random() < 0.25) burst(at((Math.random() - 0.5) * hw * 2, -0.4, 0.8 + near), 2, Math.random() < 0.5 ? FOAM : PALE, 0.8, 0.09);
            return true;
          }
          const run = zone.t - zone.warn;
          const high = smooth(0, 0.18, run) * (1 - smooth(zone.lasts - 0.25, zone.lasts, run));
          const many = Math.max(1, Math.round((hw * 2) / SURF));
          for (let i = 0; i < many; i++) {
            const p = ahead({ ...zone, heading: turn }, -0.1, -hw + ((i + 0.5) / many) * hw * 2, -0.03);
            put(surf, p.x, p.y, p.z, turn, (hw * 2) / many / SURF, 0.03 + high * FLOOD.tall * (0.88 + 0.12 * Math.sin(i * 2.3 + run * 8)), 0.72);
          }
          const at = (left: number, front: number, up: number): [number, number, number] => { const p = ahead({ ...zone, heading: turn }, front, left, up); return [p.x, p.y, p.z]; };
          if (high > 0.4 && Math.random() < 0.4) burst(at((Math.random() - 0.5) * hw * 2, 0.6, 0.5), 2, FOAM, 2, 0.08);
          quick.box(at(0, hd + 0.05, 0.05), [hw * 2, 0.04, 0.1], EMBER, 1.6, [0, turn, 0]);
          return true;
        }
      }
      return false;
    },

    show(foe: Leviathan, dt: number, dream: number): void {
      const { own, attack, at } = foe;
      dying = null;
      const spine = spineNow(foe);
      const { act, t } = crawlDoing(foe);
      const fast = Math.hypot(foe.vx, foe.vz);
      const rushes = attack === "thrash" && at > CRAWL_WHEN.thrash.goes && at < CRAWL_WHEN.thrash.stops;
      spray += dt;
      if (spray > 0.05) {
        spray = 0;
        const moves = act === "pours" || fast > 1;
        // Water is pressed out from under its bends, more the faster it goes.
        for (let i = 0; moves && i < (rushes || act === "pours" ? 7 : 2); i++) {
          const down = 2 + Math.random() * 13.5;
          const { p, left } = spine.at(down);
          const side = Math.random() < 0.5 ? -1 : 1;
          const from = ahead(foe, p[2] + left[2] * 0.6 * side, p[0] + left[0] * 0.6 * side, 0.08);
          burst([from.x, act === "pours" ? foe.y + p[1] - 0.4 : from.y, from.z], rushes ? 3 : 2, Math.random() < 0.5 ? PALE : FOAM, rushes ? 3.4 : 1.3, 0.08);
        }
        if (rushes) {
          const head = placeOf(foe, spine, 0.2);
          burst([head.x, foe.y + 0.15, head.z], 5, Math.random() < 0.6 ? STONE : HOT, 4.5, 0.11);
        }
        // The end of its tail cuts the air, and then the water on the stones.
        if (attack === "thrash" && at > CRAWL_WHEN.thrash.whips - 0.05 && at < CRAWL_WHEN.thrash.whipped + 0.1) for (const down of [LONG - 0.5, LONG - 3, LONG - 6]) {
          const p = placeOf(foe, spine, down);
          burst([p.x, foe.y + 0.2, p.z], 4, down > LONG - 1 ? FOAM : PALE, 3.8, 0.1);
        }
        // Torn, it leaks oil from between its scales, and its lanterns drip.
        if (own.phase > 0 && Math.random() < 0.35) {
          const p = placeOf(foe, spine, Math.random() < 0.5 ? LANTERNS[Math.floor(Math.random() * 3)]!.down : Math.random() * 4);
          burst([p.x, p.y + 0.5, p.z], 1, EMBER, 0.9, 0.09);
        }
      }
      // Its belly grates over the stones, once for every bend of it.
      const tread = Math.floor(own.come / 2.7);
      if (tread !== trod) {
        const from = placeOf(foe, spine, 4);
        if (own.come > 0.5 && act !== "shows") sound(tread % 2 ? "boss-slump" : "boss-creak", from, rushes ? 1.5 : 0.8, 0.55 + (tread % 3) * 0.06);
        trod = tread;
      }
      const seconds = t ?? 0;
      if (act === "shows" && heard < CRAWL_WHEN.shows.roars && seconds >= CRAWL_WHEN.shows.roars) {
        const mouth = placeOf(foe, spine, -0.6);
        sound("boss-up", mouth, 2.6, 0.66);
        sound("pursuer-charge", mouth, 2.6, 0.5);
        for (const { down } of LANTERNS) { const p = placeOf(foe, spine, down); burst([p.x, p.y + 0.8, p.z], 12, AMBER, 3.4, 0.11); }
        shake(1.8);
      }
      heard = act === "shows" ? seconds : 0;
      if (act === "stunned" && seconds > 0.6 && seconds < 2.4) {
        // Sparks of amber go round above its head for as long as it is down.
        const { knots } = crawlOf(foe);
        const head = ahead(foe, knots[6][2], knots[6][0], knots[6][1] + 0.95);
        for (let i = 0; i < 5; i++) { const a = dream * 4.2 + (i / 5) * Math.PI * 2; quick.box([head.x + Math.sin(a) * 0.7, head.y + 0.08 * Math.sin(a * 2), head.z + Math.cos(a) * 0.7], [0.09, 0.09, 0.09], AMBER, 1.4, [a, a, 0]); }
      }
    },

    happen(event: Happening, w: World, foe: Leviathan): boolean {
      if (event.kind === "own" && event.what === "leviathan-hooked") {
        sound("pursuer-slam", event, 2.8, 0.55);
        sound("boss-snap", event, 2.4, 0.6);
        sound("boss-land", event, 2, 0.5);
        burst([event.x, event.y, event.z], 34, STONE, 7, 0.16);
        burst([event.x, event.y + 0.3, event.z], 22, IRON, 5, 0.13);
        burst([event.x, event.y + 0.5, event.z], 16, AMBER, 5, 0.12);
        shake(3);
        return true;
      }
      if (event.kind === "own" && event.what === "leviathan-torn") {
        const spine = spineNow(foe);
        for (let down = 0.5; down < 14; down += 1.3) { const p = placeOf(foe, spine, down); burst([p.x, p.y + 0.4, p.z], 6, down % 2 < 1 ? EMBER : IRON, 4.5, 0.12); }
        sound("boss-snap", event, 2.4, 0.55);
        sound("boss-up", event, 2.4, 0.75);
        shake(1.8);
        return true;
      }
      if (event.kind !== "attack") return false;
      const { attack, blow } = event;
      if (!blow) {
        sound(attack === "snaps" ? "windup" : "boss-creak", event, 2, attack === "flood" ? 0.5 : 0.68);
        if (attack === "thrash") sound("boss-tangled", event, 1.6, 0.6);
        return true;
      }
      if (attack === "thrash" && foe.at < CRAWL_WHEN.thrash.whips - 0.2) {
        sound("pursuer-charge", event, 2.8, 0.55);
        sound("boss-sweep", event, 1.8, 0.6);
        shake(1.6);
      } else if (attack === "thrash") {
        sound("boss-sweep", event, 2.6, 0.75);
        sound("angel-land", event, 1.8, 0.7);
        shake(1.6);
      } else if (attack === "flood") {
        const p = placeOf(foe, spineNow(foe), LONG - 0.4);
        splash({ ...p, y: foe.y }, 1.5, 1.1);
        burst([p.x, foe.y + 0.3, p.z], 26, STONE, 6, 0.14);
        for (const zone of w.zones) if (zone.kind === "leviathan-flood") sound("angel-land", zone, 1.4, 0.55);
        sound("pursuer-slam", p, 2.6, 0.5);
        shake(2.6);
      } else {
        sound("teeth-bite", event, 2.4, 0.6);
        sound("pursuer-slam", event, 1.8, 0.85);
        burst([event.x, event.y + 0.2, event.z], 24, STONE, 5.5, 0.13);
        shake(1.5);
      }
      return true;
    },

    /** The rules know it no longer: here it still falls. */
    falls(id: number, w: World): boolean {
      const foe = crawlers.get(id);
      if (foe) {
        choosesFall(w, foe);
        dying = { foe, t: 0 };
      }
      return foe !== undefined;
    },
    showDying(dt: number): void {
      if (!dying) return;
      const { foe, t: was } = dying;
      const t = (dying.t += dt);
      const s = fallAt(foe, t);
      const at = (when: number): boolean => was < when && t >= when;
      const [px, py, pz] = byHead(s.head, HEAD.pouch);
      const [x, y, z] = s.knots[6];
      const head = ahead(foe, z + pz, x + px, y + py);
      if (at(0.86)) {
        burst([head.x, head.y, head.z], 70, AMBER, 9, 0.17);
        burst([head.x, head.y, head.z], 40, EMBER, 6, 0.14);
        sound("weak", head, 2.6, 0.5);
        sound("phone-blast", head, 2.2, 0.6);
        shake(1.6);
      }
      if (at(1.5)) sound("boss-creak", head, 2.4, 0.45);
      if (at(CRAWL_WHEN.dies.falls)) {
        const spine = bodyOf(lyingOf(foe), s);
        for (let i = 0; i < 9; i++) { const p = placeOf(foe, spine, i * 0.6); burst([p.x, foe.y + 0.15, p.z], 8, i % 2 ? PALE : STONE, 4.8, 0.14); }
        sound("boss-fall", head, 2.6, 0.7);
        sound("pursuer-slam", head, 2.6, 0.45);
        shake(3.2);
      }
      // One lantern after another goes out.
      LANTERNS.forEach(({ down }, i) => {
        if (!at(3 + i * 0.4)) return;
        const p = placeOf(foe, bodyOf(lyingOf(foe), s), down);
        burst([p.x, p.y + 0.9, p.z], 14, AMBER, 2.6, 0.1);
        sound("weak", p, 1, 0.45);
      });
      if (t > 7) dying = null;
    },
  };
}
