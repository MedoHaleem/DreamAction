import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/fight";
import { bladeAt, BLOWS, reachAt, WINDER, type Winder, winder } from "../../../src/levels/foes/winder";
import { ahead, type Foe, type World } from "../../../src/levels/world";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { edgeAt, PULLS, STRIDES, whirlAt } from "./winder-acts";

/** The dial on the floor that warns of the Winder's cuts, the ways of his blade, sparks, and everything of him that is heard. */

const [EMBER, AMBER, STEEL, BRASS, DUST] = ["#ff4a22", "#ffb02e", "#dfe6ff", "#c9a45a", "#aab2cc"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3];
const { slower: [, SECOND, THIRD], thrust: THRUST, wild: WILD } = WINDER;
const SLOW: Readonly<Record<string, number>> = { windup: 1, thrust: 1, draw: SECOND, cut: SECOND, coil: THIRD, back: THIRD };

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
/** The spring under strain: the slower it goes, the deeper. */
const strains = (slow: number): Cue[] => [[0.03 * slow, "boss-creak", 0.6, 1.6 / slow], [0.38 * slow, "clock-tick", 0.9, 1.5 / slow], [0.47 * slow, "clock-tick", 1, 1.5 / slow], [0.56 * slow, "clock-tick", 1.1, 1.5 / slow]];
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.06, "stone", 0.9, 0.7], [0.12, "boss-creak", 0.9, 1.5], [0.4, "boss-creak", 0.8, 1.6], [0.68, "boss-creak", 0.6, 1.6], [0.98, "step", 1.4, 0.7], [1.2, "weapon-switch", 0.8, 1.5], [1.36, "slash", 0.9, 1.35]],
  windup: strains(1), draw: strains(SECOND), coil: strains(THIRD),
  thrust: [[0.03, "slash", 1.4, 1.45], [0.09, "step", 1.3, 0.8]],
  cut: [[0.03, "slash", 1.5, 1.1], [0.14, "step", 1.2, 0.8]],
  back: [[0.03, "slash", 1.6, 0.8], [0.2, "pursuer-step", 0.9, 1.3]],
  stop: [[0.1, "clock-tick", 1.1, 0.8], [0.17, "stone", 0.7, 1.4], [0.49, "clock-tick", 1.1, 0.62], [0.6, "boss-creak", 0.7, 1.1]],
  turn: [[0.24, "step", 0.8, 0.8], [0.47, "step", 0.8, 0.9]],
  wind: PULLS.flatMap(([from, until], n): Cue[] => [[from, "weapon-switch", 0.5, 1.4], ...[0, 1, 2, 3, 4].map((i): Cue => [from + 0.03 + ((until - from) * i) / 5, "clock-tick", 1.1, 0.95 + n * 0.12 + i * 0.03])]),
  ready: [[0.02, "clock-bell", 0.7, 1.45], [0.18, "slash", 0.8, 1.5], [0.38, "step", 1.3, 0.8]],
  wild: [[0.01, "boss-strings", 1.2, 1.5], ...Array.from({ length: 11 }, (_, i): Cue => [0.04 + 0.5 * (i / 11) ** 0.8, "clock-tick", 1.1, Math.min(1.6, 0.9 + i * 0.07)]), [WILD.warn, "boss-whirl", 1.1, 1.4], [WILD.warn + 0.3, "slash", 1, 1.3], [WILD.warn + 0.58, "slash", 1, 1.1], [WILD.warn + 0.92, "slash", 0.8, 0.85]],
  daze: [[0.15, "boss-slump", 0.9, 1.4], [0.33, "boss-strings", 0.5, 1.6], [1.06, "weapon-switch", 0.9, 1.2], [1.32, "step", 0.8, 0.9]],
  stagger: [[0.01, "teeth-bite", 0.8, 1.2], [0.24, "step", 1.2, 0.7], [0.45, "clock-tick", 1, 0.8]],
  flinch: [[0.01, "clock-tick", 1, 0.8]],
  death: [...Array.from({ length: 9 }, (_, i): Cue => [0.08 + 0.076 * i, "clock-tick", 1.1, 0.9 + i * 0.07]), [0.8, "clock-bell", 1.4, 0.75], [0.88, "boss-strings", 1, 1.4], [1.08, "boss-slump", 1.2, 1.2], [1.22, "stone", 0.8, 1.3]],
};
/** Seconds between two ticks as he goes after somebody: with a whole spring, after one blow, and after two. */
const TICKS = [0.25, 0.34, 0.46] as const;

interface Heard { act: string; t: number; feet: number; ticks: number }
interface Stood { x: number; y: number; z: number; heading: number }

export const effects: Effects = ({ quick, burst, sound, shake }) => {
  const heard = new Map<number, Heard>();
  /** Where he stood as he struck: from then on his marks do not move with him. */
  const stood = new Map<number, Stood>();
  /** Those who have fallen, for as long as they are heard. */
  const falls: { x: number; y: number; z: number; t: number }[] = [];

  const plays = (act: string, at: { x: number; y: number; z: number }, from: number, now: number): void => {
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when) sound(name, at, loud, pace);
  };
  const listen = (foe: Foe<Winder>, act: string, t: number | null, dt: number, dream: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act && (t === null || t >= last.t);
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    plays(act, foe, from, now);
    const passes = (when: number): boolean => from < when && now >= when;
    if (act === "rise" && now < 0.95 && Math.random() < 0.55) {
      // What a screw throws out of its hole.
      const a = Math.random() * Math.PI * 2;
      burst([foe.x + Math.sin(a) * 0.4, foe.y + 0.05, foe.z + Math.cos(a) * 0.4], 2, DUST, 2.6, 0.07);
    }
    if (act === "rise" && passes(0.98)) burst([foe.x, foe.y + 0.05, foe.z], 14, DUST, 3.2, 0.08);
    if (act === "thrust" && passes(0.02)) {
      const heel = ahead(foe, -0.3, 0.2, 0.05);
      burst([heel.x, heel.y, heel.z], 7, DUST, 2.6, 0.07);
    }
    if (act === "wind") for (const [, until] of PULLS) if (passes(until)) {
      const key = ahead(foe, -0.5, 0, 1.4);
      burst([key.x, key.y, key.z], 5, AMBER, 1.8, 0.04);
    }
    if (act === "daze" && passes(0.15)) burst([foe.x, foe.y + 0.05, foe.z], 10, DUST, 2.8, 0.08);
    const feet = act === "walk" ? Math.floor((foe.way / STRIDES.walk) * 2) : act === "trudge" || ((act === "draw" || act === "coil") && foe.pace.ahead > 0.5) ? Math.floor((foe.way / STRIDES.trudge) * 2)
      : act === "sidewalk" ? Math.floor((now * WINDER.aside * 2) / STRIDES.sidewalk) : 0;
    if (same && feet !== last.feet) sound("step", foe, act === "walk" ? 0.8 : 0.6, (act === "walk" ? 1.15 : 0.9) + 0.12 * (feet % 2));
    // How much spring is left can be heard.
    const ticks = foe.mood === "chase" ? Math.floor(dream / TICKS[Math.min(2, foe.own.done)]!) : -1;
    if (ticks >= 0 && last && last.ticks !== ticks) sound("clock-tick", foe, 0.35, (ticks % 2 ? 1.25 : 1.4) - 0.2 * Math.min(2, foe.own.done));
    heard.set(foe.id, { act, t: now, feet, ticks });
    return now;
  };

  /** What is about to be cut or pierced, on the floor: a line that runs out, and a dial whose strokes light up as the time runs out. */
  const warns = (foe: Foe<Winder>, act: string, t: number, clock: number): void => {
    const slow = SLOW[act];
    if (!slow) return;
    const strikes = foe.mood === "lunge";
    if (!strikes) stood.set(foe.id, { x: foe.x, y: foe.y, z: foe.z, heading: foe.heading });
    const from = stood.get(foe.id);
    if (!from) return;
    const s = t / slow;
    const at = (forth: number, aside: number): V3 => {
      const place = ahead(from, forth, aside, 0.035);
      return [place.x, place.y, place.z];
    };
    const share = strikes ? 1 : smooth(0.1, WINDER.windup, s);
    const burns = strikes || s > WINDER.windup * WINDER.aims ? 1.5 + 0.35 * Math.sin(clock * 40) : 0.8;
    const kind = BLOWS[Math.min(2, foe.own.done)]!;
    if (kind === "thrust") {
      if (share <= 0 || (strikes && s > THRUST.hits)) return;
      const far = THRUST.speed * THRUST.hits + THRUST.reach;
      const head = 0.5 + (far - 0.5) * share;
      for (const side of [-1, 1]) {
        quick.beam(at(0.5, side * THRUST.wide), at(head, side * THRUST.wide), 0.05, EMBER, burns);
        quick.beam(at(head, side * THRUST.wide), at(head + 0.32, 0), 0.07, EMBER, burns);
      }
      return;
    }
    const cut = WINDER[kind];
    if (share <= 0 || (strikes && s > cut.to)) return;
    // The middle of the dial lies where he will be in the middle of his blow.
    const middle = at(cut.speed * (cut.from + cut.to) * 0.5, 0);
    const [a, b] = cut.turns;
    const count = 16;
    const lit = strikes ? count : Math.ceil(share * count);
    const passed = strikes ? Math.floor(((bladeAt(cut, s) - a) / (b - a)) * count) : 0;
    for (let i = passed; i < count; i++) {
      const way = from.heading + a + ((b - a) * (i + 0.5)) / count;
      const on = i < lit;
      const out = reachAt(cut, way - from.heading) + 0.12;
      const inside = out - (i % 5 === 0 ? 0.77 : 0.42);
      const spot = (r: number): V3 => [middle[0] + Math.sin(way) * r, middle[1], middle[2] + Math.cos(way) * r];
      quick.beam(spot(on ? inside : out - 0.12), spot(out), on ? (i % 5 === 0 ? 0.075 : 0.05) : 0.03, EMBER, on ? burns : 0.35);
    }
    // Its rim is as far away as he reaches, and he reaches less far across his own case.
    let last: V3 | null = null;
    for (let i = 0; i <= 22; i++) {
      const turn = a + ((b - a) * i) / 22;
      const [r, way] = [reachAt(cut, turn) + 0.16, from.heading + turn];
      const spot: V3 = [middle[0] + Math.sin(way) * r, middle[1], middle[2] + Math.cos(way) * r];
      if (last) quick.beam(last, spot, 0.04, EMBER, burns * 0.8);
      last = spot;
    }
  };

  /** What the long hand leaves in the air. */
  const trails = (foe: Foe<Winder>, act: string, t: number): void => {
    const s = t / (SLOW[act] ?? 1);
    if (act === "thrust" && s > 0.03 && s < 0.2) {
      const k = 1 - smooth(0.1, 0.2, s);
      // Along the blade, up to its very point.
      const [heel, tip] = [ahead(foe, 1, 0, 1.3), ahead(foe, 1.9, 0, 1.22)];
      const fades = 1 - smooth(0.1, 0.16, s);
      if (s > 0.05 && fades > 0) quick.beam([heel.x, heel.y, heel.z], [tip.x, tip.y, tip.z], 0.06 * fades, EMBER, 1.1);
      for (const [aside, up, long] of [[-0.09, 0.05, 1.5], [0.09, 0.02, 1.2], [0, -0.09, 0.9]] as const) {
        const [a, b] = [ahead(foe, 1.75, aside, 1.24 + up), ahead(foe, 1.75 - long * k, aside, 1.26 + up)];
        quick.beam([a.x, a.y, a.z], [b.x, b.y, b.z], 0.028 * k, STEEL, 0.8);
      }
      return;
    }
    if (act !== "cut" && act !== "back") return;
    const own = WINDER[act];
    if (s < own.from || s > own.to + 0.09) return;
    const [head, tail] = [Math.min(s, own.to), Math.max(own.from, s - 0.055)];
    if (tail >= head) return;
    const pieces = 12;
    let last: V3[] | null = null;
    for (let i = 0; i <= pieces; i++) {
      const when = tail + ((head - tail) * i) / pieces;
      const way = foe.heading + bladeAt(own, when);
      const high = foe.y + edgeAt(act, when);
      const far = reachAt(own, bladeAt(own, when)) - 0.08;
      const now = [0, 0.22, 0.5].map((less): V3 => [foe.x + Math.sin(way) * (far - less), high + less * 0.2, foe.z + Math.cos(way) * (far - less)]);
      if (last) for (const [n, p] of now.entries()) quick.beam(last[n]!, p, [0.05, 0.035, 0.02][n]! * (i / pieces), n ? STEEL : EMBER, n ? 0.6 : 1.2);
      last = now;
    }
  };

  const whirls = (foe: Foe<Winder>, t: number, clock: number): void => {
    const { warn, lasts, reach } = WILD;
    const floor: V3 = [foe.x, foe.y + 0.035, foe.z];
    if (t < warn) {
      // As far as he will reach, closing in on him: whoever let the key go has this long to leave.
      quick.hoop(floor, reach, 0.05, EMBER, 1.3 + 0.4 * Math.sin(clock * 40), 30);
      quick.hoop(floor, reach * (1 - smooth(0, warn, t)) + 0.2, 0.035, EMBER, 1.1, 22);
      if (Math.random() < 0.6) {
        const key = ahead(foe, -0.5, (Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 0.5);
        burst([key.x, key.y, key.z], 1, AMBER, 3.4, 0.045);
      }
      return;
    }
    const left = 1 - smooth(lasts - 0.35, lasts, t);
    quick.hoop(floor, reach, 0.05, EMBER, 1.5 * left, 30);
    for (const [side, r, high] of [[-1, 1.52, 1.5], [1, 0.98, 1.5]] as const) {
      let last: V3 | null = null;
      for (let i = 0; i <= 14; i++) {
        const when = Math.max(warn, t - 0.11 * (1 - i / 14));
        const way = foe.heading + whirlAt(when) + (side * Math.PI) / 2;
        const now: V3 = [foe.x + Math.sin(way) * r, foe.y + high, foe.z + Math.cos(way) * r];
        if (last) quick.beam(last, now, 0.045 * (i / 14) * left, side < 0 ? EMBER : STEEL, 1.1);
        last = now;
      }
    }
    if (Math.random() < 0.5) burst([foe.x, foe.y + 0.03, foe.z], 1, Math.random() < 0.5 ? BRASS : DUST, 2.4, 0.05);
  };

  return {
    show({ w, clock, dream, dt }) {
      for (const id of heard.keys()) if (!w.foes.some((foe) => foe.id === id)) {
        heard.delete(id);
        stood.delete(id);
      }
      for (const fallen of [...falls]) {
        const from = fallen.t;
        fallen.t += dt;
        plays("death", fallen, from, fallen.t);
        if (from < 1.08 && fallen.t >= 1.08) {
          burst([fallen.x, fallen.y + 0.5, fallen.z], 10, BRASS, 3.6, 0.06);
          burst([fallen.x, fallen.y + 0.05, fallen.z], 10, DUST, 2.8, 0.08);
        }
        if (fallen.t > 2) falls.splice(falls.indexOf(fallen), 1);
      }
      for (const one of w.foes) {
        if (one.who !== "winder") continue;
        const foe = one as Foe<Winder>;
        const { act, t } = winder.doing(foe, w);
        const now = listen(foe, act, t, dt, dream);
        warns(foe, act, now, clock);
        trails(foe, act, now);
        if (act === "wild") whirls(foe, now, clock);
      }
    },
    happen(event, w: World) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "winder";
      if (event.kind === "fall" && event.who === "winder" && event.by !== "away") {
        falls.push({ x: event.x, y: event.y, z: event.z, t: 0 });
        return false;
      }
      if (event.kind === "attack" && event.who === "winder") {
        const met = w.foes.some(({ id, struck }) => id === event.id && struck);
        if (met) burst([event.x, event.y, event.z], 6, EMBER, 3.4, 0.05);
        shake(met ? 0.8 : 0.25);
        return true;
      }
      if (event.kind !== "own" || !event.what.startsWith("winder ")) return false;
      const at: V3 = [event.x, event.y, event.z];
      if (event.what === "winder parries") {
        // Off his blade, towards whoever shot.
        const [x, z] = [w.hero.x - event.x, w.hero.z - event.z];
        const far = Math.hypot(x, z) || 1;
        burst([at[0] + (x / far) * 0.6, at[1], at[2] + (z / far) * 0.6], 6, STEEL, 4.2, 0.035);
        sound("weapon-switch", event, 0.8, 1.45 + 0.15 * Math.random());
        sound("clock-bell", event, 0.22, 1.6);
      } else if (event.what === "winder rings") {
        // Off his case, like a pan: this is not where to shoot.
        burst(at, 4, STEEL, 2.8, 0.035);
        sound("clock-bell", event, 0.35, 0.7);
      } else if (event.what === "winder wild") {
        burst(at, 22, AMBER, 5, 0.06);
        burst(at, 8, BRASS, 3.6, 0.06);
        sound("weak", event, 1.3, 0.8);
        shake(0.5);
      } else burst(at, 8, AMBER, 2.6, 0.045);
      return true;
    },
  };
};
