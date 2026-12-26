import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/fight";
import { CRAB, crab, type CrabOwn } from "../../../src/levels/foes/crab";
import { castRay, footing } from "../../../src/levels/ground";
import { ahead, type Foe, smooth, type Spot, type World } from "../../../src/levels/world";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { stage } from "./crab-acts";
import { lampOf } from "./crab-car";
import { C } from "./crab-paint";

/** What the Crab leaves in the air and on the ground: the lane that its headlights mark, sparks, glass, skid marks, a hubcap that rolls away. */

const DUST = hex("#8d8577");
const SPARK = hex("#ffe2b0");
const SOOT = hex("#2b2745");
const TAU = Math.PI * 2;
const { ram, snap, rise, flip } = CRAB;

type Cue = readonly [second: number, sound: string, loud: number, pace: number];
const STAND_UP: readonly Cue[] = [[0.92, "boss-tangled", 0.6, 1.5], [1.15, "stone", 0.9, 1.3], [1.23, "stone", 0.8, 1.5], [1.3, "stone", 0.9, 1.2], [1.38, "stone", 0.8, 1.4], [1.52, "boss-creak", 1.4, 0.85], [1.95, "teeth-bite", 0.9, 0.7], [2.08, "stone", 0.8, 1.2]];
/** Heard as its acts reach these seconds. */
const CUES: Readonly<Record<string, readonly Cue[]>> = {
  rise: [[0.02, "boss-whirl", 0.8, 0.8], [0.42, "pursuer-slam", 1.3, 0.8], [0.43, "boss-snap", 0.9, 1.3], [0.63, "stone", 1, 0.7], ...STAND_UP],
  wake: STAND_UP.map(([second, ...rest]): Cue => [second - rise.wakes, ...rest]),
  windup: [[0.05, "boss-creak", 1.1, 1.4], [0.3, "teeth-chatter", 0.7, 0.75]],
  snap: [[0, "slash", 1.2, 0.7]],
  rest: [[0.62, "boss-creak", 0.6, 1.7]],
  // Its lights come on three times, and each time something in the car clicks; then it revs without having an engine.
  draw: [[0.1, "clock-tick", 1.2, 1.3], [0.2, "boss-creak", 1.1, 1.1], [0.32, "clock-tick", 1.3, 1.1], [0.36, "stone", 1.1, 0.8], [0.6, "clock-tick", 1.6, 0.9], [0.6, "pursuer-charge", 0.6, 0.65]],
  charge: [[0, "pursuer-charge", 1.5, 0.85]],
  skid: [[0.02, "boss-sweep", 1.4, 1.4], [0.36, "stone", 1, 0.8], [0.8, "boss-creak", 0.7, 1.4]],
  flip: [[1.2, "teeth-chatter", 0.6, 1.1], [2.3, "boss-creak", 0.8, 1.5], [3.25, "boss-creak", 1, 1.2], [flip.lands + flip.lies + 0.1, "boss-up", 0.9, 1.1], [flip.lands + flip.lies + 0.42, "stone", 1.1, 0.7]],
  flinch: [[0.01, "boss-creak", 0.6, 2.1]],
  stagger: [[0.01, "boss-creak", 1.2, 1.7], [0.12, "teeth-chatter", 0.6, 1.2], [0.34, "stone", 0.9, 0.9]],
};

/** A hubcap: a shallow dish of steel with a dent, lying in the plane of x and y. */
function hubcap(): PaintMesh {
  const mesh = new PaintMesh();
  const at = (i: number, r: number, z: number): Vec3 => [Math.cos((i / 10) * TAU) * r, Math.sin((i / 10) * TAU) * r, z];
  for (let i = 0; i < 10; i++) {
    const shine = { color: i % 3 ? C.steel : C.dull };
    const [a, b, c, d] = [at(i, 0.17, 0), at(i + 1, 0.17, 0), at(i, 0.08, 0.05), at(i + 1, 0.08, 0.05)];
    for (const [p, q, r] of [[a, b, d], [a, d, c], [c, d, [0, 0, 0.035] as Vec3]] as const) {
      facet(mesh, p, q, r, shine);
      facet(mesh, q, p, r, { color: i % 4 ? C.dull : C.rust });
    }
  }
  return mesh;
}

interface Heard { act: string; t: number; slid: (Spot & { heading: number }) | null }
interface Scar { t: number; lasts: number; from: V3; to: V3; wide: number }

export const effects: Effects = ({ thing, quick, burst, sound, shake }) => {
  const caps = thing(hubcap(), 8);
  const heard = new Map<number, Heard>();
  let scars: Scar[] = [];
  let rolls: { t: number; x: number; y: number; z: number; way: number }[] = [];
  let clangs = 0;
  const [place, turn, spin, spot, size] = [new Matrix4(), new Euler(), new Quaternion(), new Vector3(), new Vector3(1, 1, 1)];

  const listen = (foe: Foe, act: string, t: number | null, dt: number): number => {
    const last = heard.get(foe.id);
    const same = last?.act === act && (t === null || t >= last.t - 0.05);
    const from = same ? last.t : -1e-3;
    const now = t ?? Math.max(0, from) + dt;
    for (const [when, name, loud, pace] of CUES[act] ?? []) if (from < when && now >= when) sound(name, foe, loud, pace);
    if (from < 0.42 && now >= 0.42 && act === "rise") crash(foe, 1);
    heard.set(foe.id, { act, t: now, slid: same ? last.slid : null });
    return now;
  };
  /** A car comes down on the ground: dust all round, glass, and cracks in the paving. */
  const crash = (at: Spot, much: number): void => {
    for (let i = 0; i < 10; i++) {
      const [a, long] = [(i / 10) * TAU + at.x, 1.3 + 0.7 * ((i * 7) % 5) / 5];
      burst([at.x + Math.sin(a) * 1.05, at.y + 0.1, at.z + Math.cos(a) * 1.05], 2, DUST, 3.6 * much, 0.11);
      // A crack bends once and gets thinner.
      const on = (far: number, aside: number): V3 => [at.x + Math.sin(a + aside) * far, at.y + 0.012, at.z + Math.cos(a + aside) * far];
      scars.push({ t: 0, lasts: 5, from: on(0.75, 0), to: on(long * 0.8, 0.12), wide: 0.03 }, { t: 0, lasts: 5, from: on(long * 0.8, 0.12), to: on(long * 1.15, i % 2 ? 0.3 : -0.04), wide: 0.017 });
    }
    burst([at.x, at.y + 0.9, at.z], 14, C.pane, 5 * much, 0.07);
    shake(1.1 * much);
  };

  /** Where it will run: from its headlights to where ten metres end, or a wall, or the floor. */
  const lane = (w: World, foe: Foe, k: number, bright: number, metres: number): void => {
    const way: V3 = [Math.sin(foe.heading), 0, Math.cos(foe.heading)];
    const free = Math.min(metres, castRay(w, [foe.x, foe.y + 0.5, foe.z], way, metres + 1, { solid: true, floors: false }).far);
    const [near, pieces] = [1.5, 7];
    const on = (side: number, i: number): V3 | null => {
      const at = ahead(foe, near + ((free - near) * i) / pieces, side * ram.half);
      const floor = footing(w, { x: at.x, y: foe.y + 0.4, z: at.z }, 1.2);
      return floor && [at.x, floor.y + 0.03, at.z];
    };
    if (free < near + 0.3) return;
    for (const side of [-1, 1] as const) {
      const [x, , z] = lampOf(side);
      const lamp = ahead(foe, z, x, 0.85);
      let last = on(side, 0);
      if (last) quick.beam([lamp.x, lamp.y, lamp.z], last, 0.035, C.ember, bright * 1.2);
      for (let i = 1; i <= pieces && last; i++) {
        const next = on(side, i);
        if (next) quick.beam(last, next, 0.075, C.ember, bright * ((i - 0.5) / pieces < k ? 1.7 : 0.55));
        last = next;
      }
    }
    // Arrows run along it, and it fills up to its end in the time that he has left.
    for (let i = 0; i < pieces; i++) {
      if ((i + 0.5) / pieces > k) break;
      const [a, b] = [on(-0.55, i), on(0.55, i)];
      const tip = on(0, i + 0.6);
      if (!a || !b || !tip) break;
      quick.beam(a, tip, 0.06, C.ember, bright * 1.1);
      quick.beam(b, tip, 0.06, C.ember, bright * 1.1);
    }
    const [endL, endR] = [on(1, pieces), on(-1, pieces)];
    if (endL && endR) quick.beam(endL, endR, 0.075, C.ember, bright * (k >= 0.98 ? 1.7 : 0.8));
  };

  /** How far the big claw comes, and how much of the warning has gone. */
  const sweep = (foe: Foe, k: number, bright: number): void => {
    const far = snap.reach + 0.24;
    const [from, to] = [foe.heading + snap.right, foe.heading + snap.left];
    const at: V3 = [foe.x, foe.y + 0.03, foe.z];
    quick.hoop(at, far, 0.08, C.ember, bright, 12, from, to);
    // The claw is on its right and closes towards its left, and so does this.
    quick.hoop(at, far - 0.2, 0.18, C.ember, bright * 0.9, 9, from, from + (to - from) * k);
    for (const way of [from, to]) quick.beam([foe.x + Math.sin(way) * 1.15, foe.y + 0.03, foe.z + Math.cos(way) * 1.15], [foe.x + Math.sin(way) * far, foe.y + 0.03, foe.z + Math.cos(way) * far], 0.06, C.ember, bright * 0.8);
  };

  /** Where its feet are dragged over the ground, they leave soot. */
  const drag = (foe: Foe, dt: number): void => {
    const last = heard.get(foe.id)!;
    const gone = last.slid ? Math.hypot(foe.x - last.slid.x, foe.z - last.slid.z) : 0;
    if (last.slid && gone < 0.3) return;
    if (last.slid) for (const left of [-0.95, -0.72, 0.72, 0.95]) {
      const [a, b] = [ahead(last.slid, -0.1, left), ahead(foe, -0.1, left)];
      if (gone < 1.5) scars.push({ t: 0, lasts: 6, from: [a.x, foe.y + 0.015, a.z], to: [b.x, foe.y + 0.015, b.z], wide: 0.045 });
      burst([b.x, foe.y + 0.08, b.z], 1, DUST, 2.2, 0.1, 4);
    }
    if (dt > 0) last.slid = { x: foe.x, y: foe.y, z: foe.z, heading: foe.heading };
  };

  return {
    show({ w, k, dt }) {
      [stage.w, stage.k] = [w, k];
      clangs -= dt;
      const mine = w.foes.filter(({ who }) => who === "crab") as Foe<CrabOwn>[];
      for (const id of heard.keys()) if (!mine.some((foe) => foe.id === id)) heard.delete(id);
      for (const foe of mine) {
        const { act, t } = crab.doing(foe, w);
        const now = listen(foe, act, t, dt);
        const seen: Foe = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        if (act === "draw") lane(w, seen, smooth(0.1, ram.warns, now), now > ram.locks ? 1.25 : 0.8, ram.far);
        else if (act === "charge") {
          lane(w, seen, 1, 1, Math.max(0, ram.far - foe.own.ran));
          if (dt > 0) for (const side of [-1, 1]) {
            // The sills scrape: sparks fly backwards from both of them.
            const at = ahead(seen, -0.75 + Math.random() * 1.2, side * 0.72, 0.42);
            burst([at.x, at.y, at.z], 1, Math.random() < 0.5 ? SPARK : C.core, 3.2, 0.045, 11);
            if (Math.random() < 0.5) burst([at.x, seen.y + 0.08, at.z], 1, DUST, 1.8, 0.12, 3);
          }
          for (const side of [-1, 1] as const) {
            const [x, , z] = lampOf(side);
            const [front, back] = [ahead(seen, z - 0.2, x * 1.12, 0.78), ahead(seen, z - 1.5 * smooth(0, 0.25, now), x * 1.2, 0.8)];
            quick.beam([back.x, back.y, back.z], [front.x, front.y, front.z], 0.05, C.ember, 1.3);
          }
        } else if (act === "skid" && now < CRAB.skid.brakes) drag(foe, dt);
        else if (act === "windup") sweep(seen, smooth(0.05, snap.warns, now), 0.7 + 0.7 * (now / snap.warns));
        else if (act === "snap" && now < snap.at + 0.06) sweep(seen, 1, 1.8);
      }
      for (const one of [...scars, ...rolls]) one.t += dt;
      scars = scars.filter(({ t, lasts }) => t < lasts).slice(-90);
      for (const { t, lasts, from, to, wide } of scars) quick.beam(from, to, wide * smooth(lasts, lasts * 0.6, t), SOOT, 0.15);
      caps.clear();
      rolls = rolls.filter(({ t }) => t < 3.4);
      for (const { t, x, y, z, way } of rolls) {
        // It rolls away in a bow, then falls over and rings on its edge.
        const [far, lies] = [3.2 * (1 - Math.exp(-1.5 * t)), smooth(1.35, 1.75, t)];
        const bow = way + far * 0.28;
        const rings = lies * Math.max(0, 1 - (t - 1.75) / 0.9) * 0.16;
        turn.set((Math.PI / 2 - rings) * lies, bow + Math.PI / 2 + t * lies * 4, (1 - lies) * far * -5.8, "YXZ");
        size.setScalar(smooth(3.4, 3.1, t));
        caps.put(place.compose(spot.set(x + Math.sin(bow) * far, y + 0.17 * (1 - lies) + 0.02 + 0.09 * rings + 0.3 * Math.max(0, Math.sin(t * 7)) * Math.max(0, 1 - t * 2), z + Math.cos(bow) * far), spin.setFromEuler(turn), size));
      }
      caps.show();
    },
    happen(event, w) {
      if (event.kind === "shot") {
        const [x, y, z] = event.to;
        if (event.hit !== "stone" || clangs > 0 || !w.foes.some((foe) => foe.who === "crab" && Math.hypot(foe.x - x, foe.z - z) < 1.7 && y - foe.y < 1.9)) return;
        // Off the bodywork it rings, and the paint flies.
        clangs = 0.05;
        burst([x, y, z], 7, SPARK, 4.6, 0.045);
        burst([x, y, z], 3, C.light, 2.6, 0.06);
        sound("clock-tick", { x, y, z }, 1.1, 0.75);
        return;
      }
      if (event.kind === "rise" && event.who === "crab") return true;
      if (event.kind === "windup" && event.who === "crab") {
        const foe = w.foes.find(({ id }) => id === event.id) as Foe<CrabOwn> | undefined;
        sound("windup", event, 1.3, foe?.own.ram ? 0.62 : 0.9);
        return true;
      }
      if (event.kind === "lunge" && event.who === "crab") return true;
      if (event.kind === "fall" && event.who === "crab") {
        sound("boss-slump", event, 1.1, 1.2);
        burst([event.x, event.y + 0.9, event.z], 14, C.pane, 4, 0.07);
        rolls.push({ t: 0, x: event.x, y: event.y, z: event.z, way: event.heading + 1.9 });
        return;
      }
      if (event.kind !== "own" || !event.what.startsWith("crab-")) return;
      const at: V3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "crab-foot":
          sound("stone", event, 0.32 * (event.loud ?? 1), 1.7 + Math.random() * 0.3);
          burst([at[0], at[1] + 0.04, at[2]], 1, DUST, 1, 0.06);
          break;
        case "crab-snaps":
          sound("teeth-bite", event, 1.7, 0.55);
          sound("strike", event, 0.7, 0.8);
          burst(at, 9, SPARK, 4, 0.05);
          burst([at[0], w.hero.y + 0.05, at[2]], 5, DUST, 2.6, 0.08);
          shake(0.45);
          break;
        case "crab-hits":
          sound("pursuer-slam", event, 1.5, 0.95);
          sound("boss-snap", event, 1.2, 0.8);
          sound("stone", event, 1.4, 0.6);
          burst(at, 22, C.pane, 6.5, 0.08);
          burst(at, 16, SPARK, 7.5, 0.05);
          burst(at, 8, C.light, 5, 0.09);
          rolls.push({ t: 0, x: event.x, y: event.y - 0.6, z: event.z, way: (event.x * 3.7 + event.z * 2.3) % TAU });
          shake(1.5);
          break;
        case "crab-lands":
          sound("boss-land", event, 1.5, 0.9);
          sound("stone", event, 1.2, 0.55);
          crash(event as Spot, 1);
          break;
        case "crab-up":
          sound("pursuer-step", event, 1.2, 0.9);
          sound("stone", event, 0.9, 1.1);
          burst([at[0], at[1] + 0.1, at[2]], 12, DUST, 3, 0.1);
          shake(0.5);
          break;
      }
      return true;
    },
  };
};
