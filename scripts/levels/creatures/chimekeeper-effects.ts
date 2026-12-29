import "../../../src/levels/foes";
import { Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/banisher";
import { CHIME, type ChimeKeeper, chimekeeper, isFast } from "../../../src/levels/foes/chimekeeper";
import { ahead, type Bolt, flatGap, type Foe, type World } from "../../../src/levels/world";
import { FINE_STROKES, hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, loft, type Moment, ring, Rig, smooth } from "../../arena/creatures/rig";
import { createActs, type Cues, stretchOf } from "../cues";
import type { Effects } from "../things";
import { CLAW, DIES, pose, RISES } from "./chimekeeper-acts";
import { BONES } from "./chimekeeper-body";

/** What the Chime-Keeper throws, what he strikes out of the floor, where his blows will fall, and everything of him that is heard. */

const [EMBER, AMBER, BRASS, DUST, WOOD] = ["#ff4a22", "#ffb02e", "#d8ac5c", "#9aa0bb", "#6b4030"].map(hex) as [Vec3, Vec3, Vec3, Vec3, Vec3];
const { cleave, sweep, stomp, bash, cogs } = CHIME;
const TURN = Math.PI * 2;
/** Seconds that the ring of his hoof takes to run out. */
const TOLLS = 0.4;

const CUES: Cues = {
  idle: [[0.31, "clock-tick", 0.5, 0.8], [0.94, "clock-tick", 0.45, 0.7]],
  rise: [[0.02, "boss-creak", 0.9, 0.8], ...RISES.map((on, i) => [on, "clock-tick", 1.3, 0.55 + 0.1 * i] as const), [1.12, "clock-bell", 1.1, 0.75]],
  windup: [[0.03, "weapon-switch", 0.8, 0.7], [0.2, "clock-tick", 1.2, 0.8], [0.32, "clock-tick", 1.2, 0.95], [0.44, "clock-tick", 1.2, 1.1], [0.56, "clock-tick", 1.3, 1.25], [0.66, "boss-strings", 0.7, 1.4]],
  throw: [[cogs.leaves - 0.05, "boss-snap", 0.9, 1.3], [cogs.leaves, "clock-scythe", 1.1, 1.4]],
  volley: [[cogs.leaves - 0.05, "boss-snap", 0.9, 1.3], [cogs.leaves, "clock-scythe", 1.1, 1.4], [cogs.again - 0.2, "clock-tick", 1.3, 1.5], [cogs.again, "clock-scythe", 1.1, 1.6]],
  cleave: [[0.05, "boss-creak", 1, 1.1], [0.55, "clock-tick", 1.2, 0.9], [cleave.warn - 0.02, "clock-scythe", 1.2, 0.9]],
  sweep: [[0.08, "boss-creak", 0.9, 1.35], [0.4, "clock-tick", 1, 1.1], [0.55, "clock-tick", 1.1, 1.2], [sweep.warn, "boss-sweep", 1.1, 1.15]],
  // The bell in him strikes as he lifts the hoof: this one is a ring.
  stomp: [[0.06, "clock-tick", 1.2, 0.6], [0.3, "clock-bell", 0.8, 1.3], [0.62, "clock-bell", 0.9, 1.5]],
  bash: [[0.03, "pursuer-charge", 0.7, 1.2], [0.2, "stone", 0.8, 1.2], [0.48, "stone", 0.9, 1.3], [0.56, "clock-bell", 0.7, 0.9]],
  bashed: [[0, "slash", 0.8, 0.7], [0.75, "boss-creak", 0.7, 1.2]],
  stagger: [[0.01, "boss-snap", 1.2, 0.8], [0.06, "clock-bell", 1, 0.5], [0.3, "stone", 0.8, 0.8], [0.7, "clock-tick", 1, 0.5], [0.95, "clock-tick", 1, 0.45], [1.3, "clock-tick", 1.1, 0.7], [1.45, "clock-tick", 1.2, 0.9]],
  death: [[0.02, "hour", 1.1, 1.3], [0.1, "boss-creak", 1, 0.8], [DIES.gives, "boss-snap", 1, 0.7], [DIES.lands, "boss-land", 1.2, 0.9], [DIES.lands + 0.02, "clock-bell", 1.2, 0.5], [DIES.lands + 0.26, "stone", 0.9, 0.7]],
};

/** A wheel out of his works: eleven teeth that glow at their ends, four spokes, a hub. It stands upright and turns about z. */
function cogMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const [brass, dark, hot] = [{ color: BRASS, map: FINE_STROKES }, { color: hex("#8a6430"), map: FINE_STROKES }, { color: EMBER, glow: 1.6, map: FINE_STROKES }];
  const on = (a: number, r: number, z: number): Vec3 => [Math.sin(a) * r, Math.cos(a) * r, z];
  const slab = (a: number, wide: number, from: number, to: number, thick: number, look: typeof brass, end = wide): void => {
    const corner = (r: number, side: number, z: number): Vec3 => { const w = (r === from ? wide : end) / 2 / r; return on(a + side * w, r, z); };
    const rings = [from, to].map((r) => [corner(r, -1, thick), corner(r, 1, thick), corner(r, 1, -thick), corner(r, -1, -thick)]);
    loft(mesh, rings, look);
  };
  const teeth = 11;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TURN;
    slab(a, 0.075, 0.2, 0.27, 0.024, hot, 0.035);
    const b = a + TURN / teeth;
    // The rim, two faces and two edges to a tooth.
    for (const [r0, r1, z, face] of [[0.145, 0.205, 0.03, 1], [0.145, 0.205, -0.03, -1]] as const) {
      const [p, q, r, s] = [on(a, r0, z), on(b, r0, z), on(b, r1, z), on(a, r1, z)];
      if (face > 0) { facet(mesh, p, s, r, brass); facet(mesh, p, r, q, brass); } else { facet(mesh, p, r, s, dark); facet(mesh, p, q, r, dark); }
    }
    facet(mesh, on(a, 0.205, 0.03), on(a, 0.205, -0.03), on(b, 0.205, -0.03), brass);
    facet(mesh, on(a, 0.205, 0.03), on(b, 0.205, -0.03), on(b, 0.205, 0.03), brass);
    facet(mesh, on(a, 0.145, 0.03), on(b, 0.145, -0.03), on(a, 0.145, -0.03), dark);
    facet(mesh, on(a, 0.145, 0.03), on(b, 0.145, 0.03), on(b, 0.145, -0.03), dark);
  }
  for (let i = 0; i < 4; i++) slab((i / 4) * TURN + 0.3, 0.036, 0.03, 0.15, 0.014, dark);
  const hub = [-0.045, 0.045].map((z) => ring([0, 0, 0], 0.05, 0.05, 6).map(([x, , y]): Vec3 => [x, y, z]));
  loft(mesh, [...hub].reverse(), hot);
  return mesh;
}

export const effects: Effects = ({ thing, quick, burst, sound, shake }) => {
  const acts = createActs<{ steps: number }>(sound, CUES);
  const wheels = thing(cogMesh(), 24);
  const rig = new Rig(BONES);
  const place = new Matrix4();
  const [spin, upright, axis, size, spot] = [new Quaternion(), new Quaternion(), new Vector3(0, 0, 1), new Vector3(), new Vector3()];
  const up = new Vector3(0, 1, 0);
  /** Where his hoof has struck the hour: the ring runs out over the floor. */
  let tolls: { at: V3; t: number }[] = [];
  let falls: { x: number; y: number; z: number; heading: number; t: number }[] = [];

  /** A wheel at a place, facing along `heading`, turned by so much about its own axle. */
  const wheel = (at: V3, heading: number, turned: number, scale = 1, lies = 0): void => {
    upright.setFromAxisAngle(up, heading).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lies)).multiply(spin.setFromAxisAngle(axis, turned));
    wheels.put(place.compose(spot.set(...at), upright, size.set(scale, scale, scale)));
  };
  /** Where his claw is just now, in the world. */
  const clawOf = (foe: Foe, act: string, t: number, clock: number): V3 => {
    const moment: Moment = { act, t, time: clock, seed: foe.id, way: foe.way, speed: foe.pace };
    rig.reset();
    pose(rig, act, t, moment);
    const [x, y, z] = rig.point("hand", CLAW);
    const at = ahead(foe, z, x, y);
    return [at.x, at.y, at.z];
  };

  /** The floor that a blow will cover: its edge is there at once, and it fills until the blow falls. */
  const warns = (foe: Foe<ChimeKeeper>, clock: number): void => {
    const { does, at } = foe.own;
    if (foe.mood !== "windup" && !(foe.mood === "lunge" && !foe.struck)) return;
    const y = foe.y + 0.035;
    if (does === "stomp") {
      const k = Math.min(1, at / stomp.hits);
      quick.hoop([foe.x, y, foe.z], stomp.r, 0.08, EMBER, 0.9 + k, 34);
      quick.hoop([foe.x, y, foe.z], Math.max(0.3, stomp.r * k), 0.05, EMBER, 1.3 + 0.3 * Math.sin(clock * 30), 26);
    } else if (does === "cleave" || does === "sweep") {
      const { hits, reach, half } = CHIME[does];
      const k = Math.min(1, at / hits);
      const [from, to] = [foe.heading - half, foe.heading + half];
      const r = reach + (does === "cleave" ? cleave.steps : 0) * (at < cleave.warn ? 1 : 0);
      quick.hoop([foe.x, y, foe.z], r, 0.08, EMBER, 0.9 + k, does === "cleave" ? 9 : 18, from, to);
      quick.hoop([foe.x, y, foe.z], 0.6 + (r - 0.6) * k, 0.05, EMBER, 1.2, does === "cleave" ? 7 : 14, from, to);
      for (const a of [from, to]) quick.beam([foe.x + Math.sin(a) * 0.7, y, foe.z + Math.cos(a) * 0.7], [foe.x + Math.sin(a) * r, y, foe.z + Math.cos(a) * r], 0.04, EMBER, 0.8 + k);
    } else if (does === "bash" && foe.own.thrown === null) {
      // Marks that run away from him along his way, faster as he is about to go.
      const k = Math.min(1, at / bash.warn);
      const long = bash.speed * bash.runs;
      for (let i = 0; i < 7; i++) {
        const on = ((i + clock * (2 + 4 * k)) % 7) / 7;
        const [a, b] = [ahead(foe, 0.8 + on * long, 0.36), ahead(foe, 0.8 + on * long, -0.36)];
        const tip = ahead(foe, 1.15 + on * long);
        for (const side of [a, b]) quick.beam([side.x, y, side.z], [tip.x, y, tip.z], 0.06, EMBER, (0.7 + k) * (1 - 0.6 * on));
      }
    }
  };

  const listen = (foe: Foe<ChimeKeeper>, w: World, dt: number, clock: number): void => {
    const { act, t } = chimekeeper.doing(foe, w);
    const heard = acts.hear(foe, act, t, dt, { round: act === "idle" ? 1.25 : undefined, pace: () => (isFast(foe) ? CHIME.fast : 1) });
    const { now, passes, own } = heard;
    if (act === "walk" || act === "charge") {
      // Two hooves to a round; every other tick is higher, as clocks have it.
      const steps = Math.floor((foe.way / (act === "walk" ? 1.75 : 2.3)) * 2);
      if (own.steps !== undefined && steps !== own.steps) {
        sound("pursuer-step", foe, act === "walk" ? 0.75 : 1, act === "walk" ? 1.25 : 1.4);
        sound("clock-tick", foe, 0.9, steps % 2 ? 0.75 : 0.95);
        burst([foe.x, foe.y + 0.05, foe.z], act === "walk" ? 2 : 6, DUST, 2, 0.05);
      }
      own.steps = steps;
    }
    if (act === "rise") for (const on of RISES) if (passes(on)) burst([foe.x, foe.y + 0.1, foe.z], 5, DUST, 2.2, 0.06);
    if (act === "windup" && now > 0.24) {
      const claw = clawOf(foe, act, now, clock);
      const grown = smooth(0.24, 0.42, now);
      [0, 1, 2].forEach((i) => {
        const a = clock * 9 + (i / 3) * TURN;
        wheel([claw[0] + Math.sin(a) * 0.13 * Math.cos(foe.heading), claw[1] + Math.cos(a) * 0.13, claw[2] - Math.sin(a) * 0.13 * Math.sin(foe.heading)], foe.heading + (i - 1) * 0.5, clock * 16 + i, 0.8 * grown);
      });
      if (Math.random() < dt * 26) burst(claw, 1, Math.random() < 0.5 ? EMBER : AMBER, 2.4, 0.035);
    }
    if (act === "volley" && now > 0.3 && now < cogs.again) {
      const claw = clawOf(foe, act, now, clock);
      for (const i of [0, 1]) wheel([claw[0], claw[1] + (i - 0.5) * 0.24, claw[2]], foe.heading + (i - 0.5), clock * 16 + i, 0.8 * smooth(0.3, 0.42, now));
    }
    if (act === "stagger" && now < 1.3) {
      const chest = ahead(foe, 0.45, 0.05, 0.95);
      if (passes(0.01)) burst([chest.x, chest.y, chest.z], 20, AMBER, 5, 0.05);
      if (Math.random() < dt * 22) burst([chest.x, chest.y, chest.z], 1, Math.random() < 0.4 ? BRASS : AMBER, 3, 0.045);
    }
    if (isFast(foe) && foe.mood !== "stagger" && Math.random() < dt * 9) {
      const chest = ahead(foe, 0.3, 0.05, 1.3);
      burst([chest.x, chest.y, chest.z], 1, AMBER, 1.6, 0.03);
    }
    warns(foe, clock);
  };

  const flies = (bolt: Bolt, k: number, clock: number, dt: number): void => {
    const at: V3 = [bolt.was.x + (bolt.x - bolt.was.x) * k, bolt.was.y + (bolt.y - bolt.was.y) * k, bolt.was.z + (bolt.z - bolt.was.z) * k];
    const heading = Math.atan2(bolt.vx, bolt.vz);
    // They fly edge on, like a saw: seen from where they go, a bright upright line with teeth.
    wheel(at, heading + Math.PI / 2 - 0.55, -clock * 26 - bolt.id, 1.12);
    const back = 0.055;
    quick.beam(at, [at[0] - bolt.vx * back, at[1] - bolt.vy * back, at[2] - bolt.vz * back], 0.05, EMBER, 1.7);
    if (Math.random() < dt * 22) burst(at, 1, EMBER, 1.2, 0.035);
  };

  return {
    draws: ["chime cog"],
    show({ w, k, clock, dt }) {
      acts.keep(w.foes);
      wheels.clear();
      for (const bolt of w.bolts) if (bolt.kind === "chime cog") flies(bolt, k, clock, dt);
      for (const foe of w.foes) if (foe.who === "chimekeeper") listen(foe as Foe<ChimeKeeper>, w, dt, clock);
      for (const toll of tolls) {
        const out = 1 - (1 - toll.t / TOLLS) ** 2;
        for (const share of [1, 0.72]) quick.hoop(toll.at, stomp.r * out * share, 0.16 * (1 - out) + 0.03, EMBER, 2.4 * (1 - toll.t / TOLLS) * share, 34);
        toll.t += dt;
      }
      tolls = tolls.filter(({ t }) => t < TOLLS);
      for (const fallen of falls) {
        const stretch = stretchOf(fallen.t, (fallen.t += dt));
        acts.play("death", fallen, stretch);
        if (stretch.passes(0.01) || stretch.passes(0.3)) {
          const chest = ahead(fallen, 0.4, 0, 1.2);
          burst([chest.x, chest.y, chest.z], 18, BRASS, 5.5, 0.06);
          burst([chest.x, chest.y, chest.z], 10, AMBER, 4.5, 0.04);
        }
        if (!stretch.passes(DIES.lands)) continue;
        for (const on of [0.5, 1.2]) {
          const at = ahead(fallen, on, 0, 0.12);
          burst([at.x, at.y, at.z], 12, on < 1 ? BRASS : WOOD, 4, 0.07);
          burst([at.x, at.y, at.z], 8, DUST, 3, 0.09);
        }
        shake(0.5);
      }
      falls = falls.filter(({ t }) => t < DIES.seconds);
      wheels.show();
    },
    happen(event, w) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "chimekeeper";
      if (event.kind === "attack") return event.who === "chimekeeper";
      if (event.kind === "fall" && event.who === "chimekeeper" && event.by !== "away") {
        falls.push({ x: event.x, y: event.y, z: event.z, heading: event.heading, t: 0 });
        return false;
      }
      if (event.kind === "bolt" && event.bolt === "chime cog") {
        const at: V3 = [event.x, event.y, event.z];
        if (event.what === "thrown") return true;
        burst(at, 9, BRASS, 4, 0.045);
        burst(at, 5, EMBER, 3.4, 0.035);
        sound(event.what === "broken" ? "mirror-bounce" : "stone", event, 0.8, event.what === "broken" ? 1.3 : 1.5);
        return event.what !== "broken";
      }
      if (event.kind !== "own" || !event.what.startsWith("chimekeeper ")) return false;
      const [does, at] = [event.what.slice("chimekeeper ".length), [event.x, event.y, event.z] as V3];
      if (does === "stomp") {
        // It hurts all round him, not all round his hoof.
        const him = w.foes.filter(({ who }) => who === "chimekeeper").sort((one, other) => flatGap(one, event) - flatGap(other, event))[0] ?? event;
        tolls.push({ at: [him.x, him.y + 0.05, him.z], t: 0 });
        burst([at[0], at[1] + 0.05, at[2]], 26, DUST, 5.5, 0.09);
        burst([at[0], at[1] + 0.05, at[2]], 14, EMBER, 6, 0.05);
        sound("clock-bell", event, 1.4, 0.55);
        sound("sleeper-slam", event, 1, 1.2);
        shake(0.6);
      } else if (does === "cleave") {
        burst([at[0], at[1] - 0.3, at[2]], 16, DUST, 4, 0.08);
        burst([at[0], at[1] - 0.2, at[2]], 8, EMBER, 4.4, 0.045);
        sound("pursuer-slam", event, 0.9, 1.15);
        shake(0.4);
      } else if (does === "bash") {
        burst(at, 14, BRASS, 4.5, 0.05);
        sound("clock-bell", event, 1.3, 0.8);
        sound("boss-land", event, 0.9, 1.3);
        shake(0.45);
      } else if (does === "sweep") burst(at, 6, EMBER, 4, 0.04);
      return true;
    },
  };
};
